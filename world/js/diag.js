// אבחון איתותים לצורכי מחקר וסימולציה. לא משנה שום מנגנון: לא מחליש הגנות, לא מוריד ספים ולא כופה איתות.
// שני חלקים:
// 1. המתחם: שרשרת ההחלטה לנכס, שלב אחרי שלב (קול שווה → ביטחון → משקל דיוק → התאמה למשטר → כללי זהירות ואיכות נתונים),
//    כדי לראות איזה מנגנון הזיז את ההחלטה, ואילו התנגדויות נשענות על אותה משפחת ראיות.
// 2. המערכת הקלאסית, קריאה בלבד: שער האיכות (qGate) והבלימה לפי תוצאות (realBlock), מחושבים מחדש מהאיתותים השמורים.
import { AGENTS, agentById, cachedView, viewOf, PRICE_LENSES, stanceHe } from './agents.js';
import { byId, market } from './data.js';
import { think, weightNow, regimeFit, cautionRules, isDirView } from './mind.js';
import { weight, accOf, H as HIST } from './learn.js';
import { classic } from './classic.js';
import { learned, notes } from './knowledge.js';

const pc = x => Math.round(x * 100);
function tally(rows, wf) {
  let L = 0, S = 0, nL = 0, nS = 0, nN = 0;
  for (const r of rows) { if (r.stance === 'long') { L += wf(r); nL++; } else if (r.stance === 'short') { S += wf(r); nS++; } else nN++; }
  const tot = L + S, lead = !tot ? 'neutral' : L >= S ? 'long' : 'short', share = tot ? Math.max(L, S) / tot : 0;
  return { L, S, nL, nS, nN, lead, share, decided: tot > 0 && share >= 0.65 };
}
const leadHe = t => t.lead === 'neutral' ? 'אין כיוון' : `${stanceHe(t.lead)} ${pc(t.share)}%`;
// משפחת ראיות: התגיות שהעדשה מצהירה עליהן (מגמה וממוצעים, מבנה, מומנטום...). שתי עדשות עם אותן תגיות נשענות על אותה ראיה
const fam = v => (v.tags || []).filter(t => t !== 'meta').sort().join('+') || v.lens || 'כללי';
const FAM_HE = { trend: 'מגמה', ma: 'ממוצעים', risk: 'סיכון', stats: 'סטטיסטיקה', exit: 'יציאה', history: 'היסטוריה', short: 'שורט', levels: 'רמות', vol: 'תנודתיות', structure: 'מבנה', fib: 'פיבונאצ׳י', momentum: 'מומנטום', volume: 'נפח', pattern: 'תבנית', time: 'זמן', correlation: 'מתאם', cost: 'עלות', crowd: 'סנטימנט', macro: 'מאקרו', scenario: 'תרחישים', entry: 'כניסה', regime: 'משטר' };
export const famHe = f => f.split('+').map(x => FAM_HE[x] || x).join(' + ');

export function worldDiag(assetId) {
  const a = byId(assetId), s = market[assetId];
  if (!s || !s.rep1h) return { ok: false, why: `אין נתונים על ${a.name}: ${s ? s.src || 'אין מקור' : 'טוען'}` };
  const rows = AGENTS.filter(g => PRICE_LENSES.has(g.lens)).map(g => {
    const v = cachedView(g.id, assetId) || viewOf(g.id, assetId); if (!v) return null;
    const T = think(g.id, assetId) || { conf: v.conf || 0, rules: [], reg: { f: 1 }, dq: { score: 100 } };
    const acc = accOf(g.id, assetId);
    return { id: g.id, name: g.name, room: g.room, lens: g.lens, short: g.short, stance: v.stance, dir: isDirView(v), conf0: v.conf || 0, conf: T.conf, w: weight(g.id, assetId), rf: (T.reg && T.reg.f) || 1, wNow: weightNow(g.id, assetId), rules: T.rules || [], dq: T.dq ? T.dq.score : null, n: acc.n, fam: fam(v), headline: v.headline, invalid: v.invalid };
  }).filter(Boolean);
  // שלבי השרשרת. כל שלב מוסיף מנגנון אחד, כדי לראות מי הזיז את ההחלטה
  const steps = [
    { k: 'vote', name: 'קול שווה לכל עדשה', t: tally(rows, () => 1), why: 'רק הכיוון של כל סוכן, בלי ביטחון ובלי משקל' },
    { k: 'conf', name: '+ ביטחון גולמי', t: tally(rows, r => r.conf0), why: 'הביטחון שכל עדשה מחשבת מהגרף' },
    { k: 'weight', name: '+ משקל דיוק היסטורי', t: tally(rows, r => r.conf0 * r.w), why: 'learn.weight: דיוק בבדיקות עבר, מכווץ במדגם קטן, בין 0.5 ל-1.5. זו העמדה הרוחבית במתחם' },
    { k: 'regime', name: '+ התאמה למשטר השוק', t: tally(rows, r => r.conf0 * r.wNow), why: 'weightNow: הדיוק במשטר הנוכחי לעומת הדיוק הכללי, ×0.8 עד ×1.2' },
    { k: 'caution', name: '+ כללי זהירות ואיכות נתונים', t: tally(rows, r => r.conf * r.wNow), why: 'think: כללי זהירות מורידים ביטחון בתנאים שבהם הסוכן טעה, איכות נתונים נמוכה ×0.8. הכיוון לא מתהפך. כך שוקלת המועצה' },
  ];
  steps.forEach((st, i) => { const p = i ? steps[i - 1].t : null; st.change = !p ? null : p.lead !== st.t.lead ? `הפך את המוביל מ${leadHe(p)} ל${leadHe(st.t)}` : Math.abs(p.share - st.t.share) >= 0.03 ? `${pc(p.share)}% ← ${pc(st.t.share)}% לצד המוביל` : 'כמעט בלי שינוי'; st.decided = st.t.decided; });
  const fin = steps[steps.length - 1].t;
  // התנגדויות על אותה ראיה: סוכנים נגד המוביל שנשענים על אותה משפחת ראיות
  const opp = rows.filter(r => fin.lead !== 'neutral' && r.dir && r.stance !== fin.lead), groups = {};
  opp.forEach(r => (groups[r.fam] = groups[r.fam] || []).push(r));
  const dups = Object.entries(groups).filter(([, L]) => L.length >= 2).map(([f, L]) => ({ fam: f, famHe: famHe(f), agents: L, w: L.reduce((s, r) => s + r.conf * r.wNow, 0) }));
  // סימולציה בלבד: אם כל משפחת ראיות נספרת פעם אחת (ממוצע המשפחה), האם ההחלטה משתנה?
  const famRows = {}; rows.filter(r => r.dir).forEach(r => { const k = r.fam + '|' + r.stance; (famRows[k] = famRows[k] || []).push(r); });
  let L = 0, S = 0; for (const [k, list] of Object.entries(famRows)) { const w = list.reduce((s, r) => s + r.conf * r.wNow, 0) / list.length; if (k.endsWith('|long')) L += w; else S += w; }
  const tot = L + S, simLead = !tot ? 'neutral' : L >= S ? 'long' : 'short', simShare = tot ? Math.max(L, S) / tot : 0;
  const sim = { lead: simLead, share: simShare, decided: tot > 0 && simShare >= 0.65, text: `אם כל משפחת ראיות נספרת פעם אחת: ${simLead === 'neutral' ? 'אין כיוון' : stanceHe(simLead) + ' ' + pc(simShare) + '%'}${(tot > 0 && simShare >= 0.65) !== fin.decided ? '. ההכרעה הייתה משתנה' : '. ההכרעה לא משתנה'}` };
  // סיבות להימנעות
  const why = [];
  const neutral = rows.filter(r => !r.dir);
  if (!fin.decided) why.push(fin.lead === 'neutral' ? 'אף עדשה לא נתנה כיוון' : `הצד המוביל קיבל ${pc(fin.share)}% מהמשקל, פחות מ-65% שנדרשים להכרעה במועצה`);
  if (neutral.length >= rows.length / 2) why.push(`${neutral.length} מתוך ${rows.length} עדשות ניטרליות: אין להן אות בתנאים של עכשיו`);
  const cut = rows.filter(r => r.rules.length); if (cut.length) why.push(`כללי זהירות הורידו ביטחון ל-${cut.length} סוכנים: ${cut.slice(0, 3).map(r => r.name + ' ' + r.rules.map(x => '-' + x.cut).join(',')).join(' · ')}`);
  const lowDq = rows.find(r => r.dq != null && r.dq < 65); if (lowDq) why.push(`איכות נתונים ${lowDq.dq}/100: ביטחון ×0.8 לכל העדשות`);
  const flip = steps.find(st => st.change && st.change.startsWith('הפך')); if (flip) why.push(`השלב "${flip.name}" ${flip.change}`);
  if (dups.length) why.push(`${dups.reduce((s, d) => s + d.agents.length, 0)} התנגדויות נשענות על ${dups.length} משפחות ראיות משותפות. ${sim.text}`);
  if (fin.decided) why.unshift(`יש הכרעה: ${stanceHe(fin.lead)} עם ${pc(fin.share)}% מהמשקל`);
  return { ok: true, asset: assetId, name: a.name, rows, steps, fin, dups, sim, why };
}

// ---------- בדיקות למידה: האם ביקורת או תוצאות עבר משנות התנהגות בלי הצדקה ----------
export function learningChecks() {
  const out = [];
  // 1. משוב מילולי: הערות, הוראות ולקחים לא נכנסים לחישוב העמדה או הביטחון. הם מוצגים בטקסט בלבד
  out.push({ k: 'feedback', title: 'האם ביקורת מילולית משנה את ההחלטות?', verdict: 'לא ישירות', ok: true,
    text: `הערות ולוח המודעות (${notes().length} פריטים) ופריטים שנלמדו (${learned().length}) מופיעים בדיונים ובצ׳אט כטקסט, ולא נכנסים לחישוב הכיוון או הביטחון (viewOf, think). מה שמשנה ביטחון הוא רק דיוק מדוד: learn.weight, התאמה למשטר וכללי זהירות` });
  // 2. כללי זהירות: נוצרים רק מנתונים (15+ בדיקות בתנאי, 10 נקודות פער), מורידים ביטחון עד 20 נקודות, לא הופכים כיוון
  const rules = AGENTS.map(a => [a, cautionRules(a.id)]).filter(([, r]) => r.length);
  out.push({ k: 'rules', title: 'כללי זהירות מטעויות', verdict: rules.length ? `${rules.length} סוכנים עם כללים` : 'אין כללים פעילים', ok: true,
    text: rules.length ? rules.slice(0, 6).map(([a, r]) => `${a.name}: ${r.map(x => x.text + ' (−' + x.cut + ')').join('; ')}`).join(' · ').replace(/[()]/g, '') : 'כלל נוצר רק כשבתנאי מסוים הסוכן צדק פחות ב-10 נקודות לפחות על 15+ בדיקות. כרגע אין כאלה' });
  // 3. משקלים: האם תוצאות עבר נעלו סוכנים בתחתית? בדיוק המתחם כל עדשה נבדקת על כל הנרות, גם כשלא השפיעה, אז אין מעגל סגור
  const ws = AGENTS.filter(a => PRICE_LENSES.has(a.lens)).map(a => ({ a, w: weight(a.id), n: accOf(a.id).n })), floor = ws.filter(x => x.w <= 0.55 && x.n);
  out.push({ k: 'weights', title: 'האם תוצאות עבר מונעות למידה?', verdict: floor.length ? `${floor.length} עדשות במשקל רצפה` : 'אין נעילה', ok: !floor.length,
    text: `${HIST.ready ? 'הדיוק נבדק על כל נר בהיסטוריה לכל עדשה, גם כשהעדשה לא השפיעה על ההחלטה. לכן משקל נמוך לא מונע מהעדשה להמשיך להיבדק ולהשתפר' : 'הדיוק ההיסטורי עדיין בחישוב'}. ${floor.length ? 'במשקל רצפה 0.5: ' + floor.map(x => x.a.name).join(', ') : ''}` });
  return out;
}

// ---------- המערכת הקלאסית, קריאה בלבד ----------
// qGate: ציון מתחת ל-68, טיים-פריים M15, או נגד הטיים-פריים הגבוה = נחסם. realBlock: 8+ איתותים אמיתיים שנסגרו בנכס/טיים-פריים/כיוון
// עם ממוצע R מכווץ, סכום חלקי n+8, מתחת ל-0.05- = נחסם. בדיקה: האם הבלימה סוגרת מעגל, כלומר אין איתותים חדשים שיכולים לשחרר אותה
export function classicGate() {
  const C = classic(true);
  if (!C.ok) return { ok: false, why: C.why || 'אין נתונים מהמערכת הקלאסית בדפדפן הזה' };
  const live = C.signals.filter(s => s.src !== 'backfill' && s.done), buckets = {};
  for (const s of live) { const k = [s.raw, s.tf, s.d].join('|'); const b = buckets[k] = buckets[k] || { asset: s.asset, raw: s.raw, tf: s.tf, d: s.d, n: 0, R: 0, last: 0 }; b.n++; b.R += s.R; b.last = Math.max(b.last, s.t); }
  const B = Object.values(buckets).map(b => { const shrunk = b.R / (b.n + 8), blocked = b.n >= 8 && shrunk < -0.05; return { ...b, avg: b.R / b.n, shrunk, blocked, days: b.last ? (Date.now() - b.last) / 864e5 : null }; }).sort((a, b) => (b.blocked - a.blocked) || b.n - a.n);
  const blocked = B.filter(b => b.blocked);
  // מעגל סגור: בדלי חסום לא נוצרים איתותים חדשים, ולכן הממוצע שלו לא יכול להשתפר. הסימן: אין איתות חדש מאז שהדלי נחסם
  const locked = blocked.filter(b => b.days != null && b.days > 3);
  // האם הציון מנבא תוצאה? כל האיתותים השמורים עברו את הסף 68, אז בודקים בתוך הטווח שעבר
  const bands = [[68, 75], [75, 85], [85, 101]].map(([lo, hi]) => { const L = live.filter(s => s.score >= lo && s.score < hi); const R = L.reduce((a, s) => a + s.R, 0); return { lo, hi, n: L.length, avg: L.length ? R / L.length : null, wr: L.length ? L.filter(s => s.R > 0).length / L.length : null }; });
  const htfKnown = live.filter(s => s.htf != null).length;
  return {
    ok: true, from: C.from, backup: C.backup, total: C.signals.length, closed: live.length, B, blocked, locked, bands, htfKnown,
    m15: C.signals.filter(s => s.tf === 'M15').length,
    notes: [
      'כל האיתותים השמורים בקלאסית כבר עברו את שער האיכות, ולכן אין כאן רשומות של מועמדים שנחסמו. כדי לדעת אם השער עוזר צריך מעקב צל אחרי מועמדים חסומים',
      blocked.length ? `${blocked.length} שילובים של נכס, טיים-פריים וכיוון חסומים כרגע לפי תוצאות` : 'אין כרגע שילוב שחסום לפי תוצאות',
      locked.length ? `${locked.length} מהם בלי איתות חדש יותר מ-3 ימים: הבלימה לא יכולה להשתחרר מעצמה, כי חסימה מונעת את האיתותים שהיו משפרים את הממוצע` : '',
      htfKnown ? '' : 'לא נשמר באיתותים רכיב הטיים-פריים הגבוה, אז אי אפשר לבדוק כמה נחסמו בגללו: אין מקור',
    ].filter(Boolean),
  };
}
