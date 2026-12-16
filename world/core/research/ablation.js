// בדיקת השמטה (ablation): לכל תפקיד, האם הסרתו משנה את התוצאה ההיסטורית. אותם snapshots בדיוק לכל הגרסאות,
// הראיות מחושבות פעם אחת, וכל גרסה מקבצת אותן בלי התפקיד המושמט. לכל נקודת חיתוך נרשמים מראש הכיוונים של כל הגרסאות,
// ורק אחר כך נמדדת התוצאה. ההכרעה רק על החלק שמחוץ למדגם (40% האחרונים בזמן לכל נכס, אחרי embargo).
// מדגם קטן או פער לא מובהק = "לא הוכרע". שום תפקיד לא נמחק לפי התוצאה: היא רק מסמנת סטטוס.
import { TF } from '../data/candles.js';
import { makeSnapshot, leakCheck } from '../data/snapshot.js';
import { sha256, stableJSON } from '../util.js';
import { ROLES } from './roles.js';
import { collectEvidence, aggregate, ENGINE_VERSION } from './engine.js';
import { cutoffs, measureOutcome, POLICY } from './replay.js';

export const ABLATION_SCHEMA = 'mdc-ablation/1';
export const MIN_CHANGED = 20;
const tested = () => ROLES.filter(r => !['integrity', 'auditor'].includes(r.id));

// מבחן סימן דו-צדדי מדויק (בינומי, p=0.5)
export function signTest(k, n) {
  if (!n) return 1; const lg = x => { let s = 0; for (let i = 2; i <= x; i++) s += Math.log(i); return s; };
  const pmf = i => Math.exp(lg(n) - lg(i) - lg(n - i) - n * Math.LN2), m = Math.min(k, n - k); let p = 0;
  for (let i = 0; i <= m; i++) p += pmf(i); return Math.min(1, 2 * p);
}
const pts = (dir, out) => !out.measurable || !dir || out.label === 0 ? 0 : dir === out.label ? 1 : -1;

export async function runAblation({ all, assets, journal, policy = POLICY, ctl = {}, onStep, at = () => Date.now(), pause = () => new Promise(r => setTimeout(r, 0)), oos = 0.4 }) {
  const roles = tested().map(r => r.id);
  const plan = assets.filter(a => all[a]).map(a => ({ asset: a, cs: cutoffs(all[a], policy) }));
  const total = plan.reduce((s, p) => s + p.cs.length, 0);
  const config = { schema: ABLATION_SCHEMA, engineVersion: ENGINE_VERSION, policy: policy.id, roles, assets: plan.map(p => [p.asset, p.cs.length]), oos };
  const runId = 'abl_' + (await sha256(stableJSON(config))).slice(0, 12);
  await journal.append('ablation.run', { runId, ...config }, { at: at() });
  const rows = []; let done = 0, stopped = false;
  for (const { asset, cs } of plan) {
    const cutOos = cs[Math.floor(cs.length * (1 - oos))] ?? Infinity, embargo = policy.horizonBars * TF.H1;
    for (const cutoff of cs) {
      if (ctl.stopped) { stopped = true; break; }
      const snap = await makeSnapshot(all, cutoff);
      if (leakCheck(snap).length) continue;
      const pre = collectEvidence(snap, asset);
      const dirs = { full: aggregate(pre.ctx, pre.evidence).direction };
      for (const r of roles) dirs[r] = aggregate(pre.ctx, pre.evidence, { exclude: [r] }).direction;
      const solo = {}; for (const r of roles) { const mine = pre.evidence.filter(e => e.role === r && !e.empty); solo[r] = mine.length > 0; }
      const p = await journal.append('ablation.prereg', { runId, asset, cutoff, snapshotId: snap.id, dirs, has: solo }, { at: at() });
      const out = measureOutcome(all[asset], cutoff, policy);
      await journal.append('ablation.outcome', { runId, preregSeq: p.seq, preregHash: p.hash, asset, cutoff, measurable: out.measurable, label: out.label ?? null, moveAtr: out.moveAtr ?? null }, { at: at() });
      rows.push({ asset, cutoff, dirs, has: solo, cost: pre.cost, out, oos: cutoff >= cutOos + embargo });
      done++; onStep && onStep({ done, total, asset, cutoff }); await pause();
    }
    if (stopped) break;
  }
  const result = summarize(rows, roles);
  await journal.append('ablation.result', { runId, engineVersion: ENGINE_VERSION, policy: policy.id, total, done, stopped, ...result }, { at: at() });
  return { runId, total, done, stopped, ...result };
}

export function summarize(rows, roles) {
  const O = rows.filter(r => r.oos), M = O.filter(r => r.out.measurable);
  const fullCalled = M.filter(r => r.dirs.full).length, fullHits = M.filter(r => r.dirs.full && r.dirs.full === r.out.label).length;
  const per = {};
  for (const id of roles) {
    const diffs = O.map(r => pts(r.dirs.full, r.out) - pts(r.dirs[id], r.out)).filter(d => d !== 0);
    const k = diffs.filter(d => d > 0).length, n = diffs.length, p = signTest(k, n);
    const changed = O.filter(r => r.dirs.full !== r.dirs[id]).length;
    const called = M.filter(r => r.dirs[id]).length, hits = M.filter(r => r.dirs[id] && r.dirs[id] === r.out.label).length;
    const present = rows.filter(r => r.has[id]).length;
    const cost = rows.length ? rows.reduce((a, r) => a + (r.cost[id] || 0), 0) / rows.length : null;
    let status;
    if (!present) status = 'לא הפיק ראיות';
    else if (!changed) status = 'לא משנה אף מסקנה';
    else if (n < MIN_CHANGED) status = `לא הוכרע: רק ${n} מקרים שבהם ההשמטה שינתה תוצאה מדידה (נדרשים ${MIN_CHANGED})`;
    else if (p < 0.05) status = k > n / 2 ? 'תרומה חיובית מחוץ למדגם' : 'ההשמטה משפרת: מועמד לפרישה';
    else status = 'לא הוכרע: הפער לא מובהק';
    per[id] = { present, changed, decisive: n, fullBetter: k, p: +p.toFixed(4), withoutHit: called ? hits / called : null, withoutCalled: called, costMs: cost == null ? null : +cost.toFixed(3), status };
  }
  return { sample: { rows: rows.length, oos: O.length, measurable: M.length }, full: { called: fullCalled, hits: fullHits, hit: fullCalled ? fullHits / fullCalled : null }, roles: per };
}
