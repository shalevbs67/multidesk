// מכונת הזמן: שחזור היסטורי סדרתי. לכל נקודת חיתוך:
//   1. snapshot קפוא של מה שהיה ידוע עד החיתוך (בלי נר שנסגר אחריו), ובדיקת דליפה.
//   2. המנוע רץ על ה-snapshot בלבד ומחזיר דוח.
//   3. רישום מראש ביומן (replay.prereg): hash של ה-snapshot, גרסת מנוע, אופק, ראיות, עמדות ומדיניות מדידה.
//   4. רק אחרי הרישום נקראים הנתונים שאחרי החיתוך, והתוצאה נרשמת (replay.outcome) עם הפניה לרישום.
// זה שחזור משוחזר (reconstructed), לא יומן של מה שנאמר בזמן אמת. לא משנה מצב גלובלי ולא רץ בלי בקשה.
import { TF, closedBy } from '../data/candles.js';
import { makeSnapshot, leakCheck } from '../data/snapshot.js';
import { sha256, stableJSON } from '../util.js';

export const REPLAY_SCHEMA = 'mdc-replay/1';
// מדיניות מדידה קבועה מראש. שינוי שלה = גרסה חדשה, לא כיוונון על תוצאות
export const POLICY = Object.freeze({ id: 'move-h1-atr/1', tf: 'H1', horizonBars: 4, band: 0.25, atrLen: 14, warmupH1: 120, step: 4, note: 'תזוזת מחיר סגירה אחרי 4 נרות שעה, ביחידות ATR(14) שנמדד לפני החיתוך. |תזוזה| < 0.25 ATR = ללא תזוזה' });

export function atr(bars, n = 14) {
  if (bars.length < n + 1) return null;
  let s = 0; for (let i = bars.length - n; i < bars.length; i++) { const b = bars[i], p = bars[i - 1].c; s += Math.max(b.h - b.l, Math.abs(b.h - p), Math.abs(b.l - p)); }
  return s / n;
}

// נקודות חיתוך: סופי נרות שעה שלמים, אחרי warmup, בצעדים של step (בלי חפיפה בין אופקי תוצאה), ורק כשיש אופק מלא אחריהן
export function cutoffs(series, policy = POLICY) {
  const h1 = series?.series?.H1 || [], out = [];
  for (let i = policy.warmupH1; i + policy.horizonBars < h1.length; i += policy.step) out.push(h1[i - 1].t + TF.H1);
  return out;
}

// תוצאה: נקראת רק אחרי רישום מראש. הנר שנסגר בדיוק ב-cutoff + אופק חייב להתקיים; אחרת "לא ניתן למדוד" (סוף שבוע, פער)
export function measureOutcome(series, cutoff, policy = POLICY) {
  const h1 = series.series.H1, before = closedBy(h1, TF.H1, cutoff), last = before[before.length - 1];
  if (!last || last.t + TF.H1 !== cutoff) return { measurable: false, why: 'אין נר שעה שנסגר בדיוק בזמן החיתוך' };
  const a = atr(before, policy.atrLen); if (!a) return { measurable: false, why: 'אין מספיק נרות ל-ATR' };
  const endT = cutoff + (policy.horizonBars - 1) * TF.H1, end = h1.find(b => b.t === endT);
  if (!end) return { measurable: false, why: 'הנר בסוף האופק חסר (פער או שוק סגור)' };
  const move = (end.c - last.c) / a;
  return { measurable: true, c0: last.c, c1: end.c, atr: a, moveAtr: +move.toFixed(4), label: Math.abs(move) < policy.band ? 0 : Math.sign(move), endClose: endT + TF.H1 };
}

// הרצה סדרתית. engine(snapshot, asset) → דוח עם id, engineVersion, direction (+1/-1/0=נמנע), lead, evidence, stances.
// ctl: { stopped } לעצירה. onStep לכל צעד. מחזיר סיכום. הכול נכתב ליומן כשהוא קורה, כך שעצירה לא מאבדת תוצאות.
export async function runReplay({ all, asset, engine, engineVersion, journal, policy = POLICY, ctl = {}, onStep, at = () => Date.now(), pause = () => new Promise(r => setTimeout(r, 0)), limit = Infinity }) {
  const series = all[asset]; if (!series) throw new Error('אין סדרה לנכס ' + asset);
  const cs = cutoffs(series, policy).slice(0, limit);
  const config = { schema: REPLAY_SCHEMA, asset, engineVersion, policy, cutoffs: cs.length, first: cs[0] ?? null, last: cs[cs.length - 1] ?? null };
  const runId = 'run_' + (await sha256(stableJSON(config))).slice(0, 12);
  await journal.append('replay.run', { runId, ...config }, { at: at() });
  const sum = { runId, total: cs.length, done: 0, abstained: 0, unmeasurable: 0, leaks: 0, stopped: false };
  for (const cutoff of cs) {
    if (ctl.stopped) { sum.stopped = true; break; }
    const snap = await makeSnapshot(all, cutoff);
    const leak = leakCheck(snap); if (leak.length) { sum.leaks++; await journal.append('replay.error', { runId, cutoff, why: 'דליפה: ' + leak.join(',') }, { at: at() }); continue; }
    const rep = await engine(snap, asset);
    const pre = await journal.append('replay.prereg', {
      runId, mode: 'reconstructed', asset, cutoff, snapshotId: snap.id, engineVersion, policy: policy.id, horizonBars: policy.horizonBars,
      reportId: rep.id, direction: rep.direction, lead: rep.lead, scores: rep.scores || null, evidence: (rep.evidence || []).map(e => ({ id: e.id, role: e.role, direction: e.direction, value: e.value })), stances: rep.stances || null, abstainWhy: rep.abstainWhy || null, regime: rep.regime || null, baseline: rep.baseline ?? null,
    }, { at: at() });
    if (!rep.direction) sum.abstained++;
    // רק עכשיו, אחרי הרישום, נקראים נתוני העתיד
    const out = measureOutcome(series, cutoff, policy);
    if (!out.measurable) sum.unmeasurable++;
    await journal.append('replay.outcome', { runId, preregSeq: pre.seq, preregHash: pre.hash, asset, cutoff, ...out }, { at: at() });
    sum.done++; onStep && onStep({ ...sum, cutoff, report: rep, outcome: out });
    await pause();
  }
  await journal.append('replay.end', sum, { at: at() });
  return sum;
}

// איסוף זוגות רישום→תוצאה מהיומן, עם אימות שהתוצאה נרשמה אחרי הרישום ומפנה ל-hash הנכון
export async function collect(journal, filter = {}) {
  const rows = await journal.list(); const pre = new Map(), pairs = [], bad = [];
  for (const r of rows) {
    if (r.type === 'replay.prereg' && (!filter.runId || r.body.runId === filter.runId)) pre.set(r.seq, r);
    if (r.type === 'replay.outcome' && (!filter.runId || r.body.runId === filter.runId)) {
      const p = pre.get(r.body.preregSeq);
      if (!p || p.hash !== r.body.preregHash || r.seq <= p.seq) { bad.push(r.seq); continue; }
      pairs.push({ pre: p.body, out: r.body, preSeq: p.seq });
    }
  }
  return { pairs, bad };
}
