// מרכז המחקר: בדיקה של כלל מנוסח על נרות השעה של 9 הנכסים. זה הכלי שהופך ידע (מהמייסד, מהאקדמיה, מלקח) לראיה.
// עקרונות: בלי הצצה לעתיד (כל תנאי מחושב רק מנרות שכבר נסגרו), אירועים חופפים נספרים פעם אחת,
// השוואה לשיעור הבסיס של אותו כיוון ואותו אופק, וחלוקה בזמן 65/35: "נתמך" רק אם גם החלק שלא שימש לבדיקה מסכים.
// התוצאה היא הערכה סטטיסטית על מדגם מוגבל, לא הוכחה. היא לא משנה שום מנגנון החלטה אוטומטית.
import { ASSETS, byId, market } from './data.js';
import { ema, rsi, atr } from './ta.js';
import { lsSet, archAppend } from './store.js';

const LS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const RK = 'mdw.research';
// תנאים. f(x, i) מקבל את הסדרות המחושבות מראש ומחזיר אמת/שקר על נר שנסגר
const near = (p, lv, a) => lv != null && a > 0 && Math.abs(p - lv) <= 0.25 * a;
export const CONDS = {
  aboveEma200: { he: 'מעל ממוצע 200', f: (x, i) => x.e200[i] != null && x.c[i] > x.e200[i] },
  belowEma200: { he: 'מתחת לממוצע 200', f: (x, i) => x.e200[i] != null && x.c[i] < x.e200[i] },
  rsiLow: { he: 'RSI מתחת ל-30', f: (x, i) => x.r[i] != null && x.r[i] < 30 },
  rsiHigh: { he: 'RSI מעל 70', f: (x, i) => x.r[i] != null && x.r[i] > 70 },
  stretchUp: { he: 'מתוח 3 ATR מעל ממוצע 50', f: (x, i) => x.e50[i] != null && x.a[i] && x.c[i] - x.e50[i] > 3 * x.a[i] },
  stretchDn: { he: 'מתוח 3 ATR מתחת לממוצע 50', f: (x, i) => x.e50[i] != null && x.a[i] && x.e50[i] - x.c[i] > 3 * x.a[i] },
  fib382: { he: 'ליד תיקון פיבונאצ׳י 38.2%', f: (x, i) => fibNear(x, i, 0.382) },
  fib50: { he: 'ליד תיקון 50%', f: (x, i) => fibNear(x, i, 0.5) },
  fib618: { he: 'ליד תיקון פיבונאצ׳י 61.8%', f: (x, i) => fibNear(x, i, 0.618) },
  nearSupport: { he: 'ליד שפל מאושר אחרון', f: (x, i) => near(x.c[i], x.sl[i], x.a[i]) },
  nearResist: { he: 'ליד שיא מאושר אחרון', f: (x, i) => near(x.c[i], x.sh[i], x.a[i]) },
  fibTime: { he: 'זמן פיבונאצ׳י: 21/34/55/89 נרות מהקיצון', f: (x, i) => [21, 34, 55, 89].some(n => Math.abs(x.since[i] - n) <= 1) },
  gannTime: { he: 'זמן גאן: 45/90/180 נרות מהקיצון', f: (x, i) => [45, 90, 180].some(n => Math.abs(x.since[i] - n) <= 1) },
  asia: { he: 'סשן אסיה', f: (x, i) => x.hr[i] < 7 },
  london: { he: 'סשן לונדון', f: (x, i) => x.hr[i] >= 7 && x.hr[i] < 13 },
  ny: { he: 'סשן ניו יורק', f: (x, i) => x.hr[i] >= 13 && x.hr[i] < 21 },
};
export const HORIZONS = [4, 12, 24];
// תיקון פיבונאצ׳י מהגל של 100 הנרות הקודמים, בלי הנר הנוכחי
function fibNear(x, i, r) { const w = x.win[i]; if (!w) return false; const p = w.down ? w.lo + (w.hi - w.lo) * r : w.hi - (w.hi - w.lo) * r; return near(x.c[i], p, x.a[i]); }

function prep(k) {
  const c = k.map(b => b.c), n = k.length, x = { k, c, n, e200: ema(c, 200), e50: ema(c, 50), r: rsi(c), a: atr(k), hr: k.map(b => new Date(b.t).getUTCHours()), win: new Array(n).fill(null), since: new Array(n).fill(-1), sh: new Array(n).fill(null), sl: new Array(n).fill(null) };
  const W = 3; let lastH = null, lastL = null;
  for (let i = 0; i < n; i++) {
    // שיא/שפל מאושר: נקודה j=i-W שגבוהה/נמוכה מ-W נרות בכל צד, כולם כבר סגורים בנר i
    const j = i - W;
    if (j >= W) { let hi = true, lo = true; for (let q = j - W; q <= j + W; q++) { if (q === j) continue; if (k[q].h >= k[j].h) hi = false; if (k[q].l <= k[j].l) lo = false; } if (hi) lastH = k[j].h; if (lo) lastL = k[j].l; }
    x.sh[i] = lastH; x.sl[i] = lastL;
    if (i >= 100) {
      let hi = -Infinity, lo = Infinity, hiI = 0, loI = 0;
      for (let q = i - 100; q < i; q++) { if (k[q].h > hi) { hi = k[q].h; hiI = q; } if (k[q].l < lo) { lo = k[q].l; loI = q; } }
      x.win[i] = { hi, lo, down: hiI < loI }; x.since[i] = i - Math.max(hiI, loI);
    }
  }
  return x;
}

// בודק כלל על נכס אחד. מחזיר אירועים (לא חופפים) וקו בסיס
function runAsset(k, rule) {
  const x = prep(k), h = rule.h, sgn = rule.dir === 'short' ? -1 : 1, start = 120, end = x.n - h, split = Math.floor(start + (end - start) * 0.65);
  const base = { tr: [0, 0], te: [0, 0] }, ev = { tr: [0, 0, 0], te: [0, 0, 0] }; let lastI = -1e9;
  for (let i = start; i < end; i++) {
    const win = sgn * (x.c[i + h] - x.c[i]) > 0, part = i < split ? 'tr' : 'te';
    base[part][0] += win; base[part][1]++;
    if (i - lastI < h) continue;
    if (!rule.conds.every(cd => CONDS[cd] && CONDS[cd].f(x, i))) continue;
    lastI = i; const mv = x.a[i] ? sgn * (x.c[i + h] - x.c[i]) / x.a[i] : 0;
    ev[part][0] += win; ev[part][1]++; ev[part][2] += mv;
  }
  return { base, ev, bars: end - start };
}
const z = (h, n, p) => n && p > 0 && p < 1 ? (h - n * p) / Math.sqrt(n * p * (1 - p)) : 0;
export function verdictOf(T) {
  const n = T.n, oos = T.te.n >= 10 && Math.sign(T.tr.edge || 0) === Math.sign(T.te.edge || 0) && Math.abs(T.te.edge) >= 0.02;
  if (n < 20) return { k: 'insufficient', he: 'מדגם לא מספיק', why: `רק ${n} אירועים. צריך לפחות 20 כדי לומר משהו` };
  if (T.z >= 2 && n >= 40 && oos) return { k: 'supported', he: 'נתמך בראיות', why: `${n} אירועים, ${pc(T.p)} מול בסיס ${pc(T.p0)}, z ${T.z.toFixed(1)}, והחלק שלא שימש לבדיקה מסכים` };
  if (T.z <= -1 && n >= 40) return { k: 'refuted', he: 'הופרך', why: `${n} אירועים, ${pc(T.p)} מול בסיס ${pc(T.p0)}: פחות טוב מכניסה אקראית באותו כיוון` };
  if (T.z >= 1) return { k: 'partial', he: 'נתמך חלקית', why: `${pc(T.p)} מול בסיס ${pc(T.p0)}, z ${T.z.toFixed(1)}${oos ? '' : '. החלק שלא שימש לבדיקה לא מאשר'}${n < 40 ? '. מדגם קטן' : ''}` };
  return { k: 'undecided', he: 'לא הוכרע', why: `${pc(T.p)} מול בסיס ${pc(T.p0)}: אין הבדל מובהק` };
}
const pc = p => p == null ? 'אין מקור' : Math.round(p * 100) + '%';

// ---------- תור מחקרים: נכס אחד בכל צעד, כדי לא לתקוע את התמונה ולהראות התקדמות אמיתית ----------
const queue = [];
export const running = () => queue.map(j => ({ id: j.id, title: j.title, done: j.done, total: j.assets.length, by: j.by }));
export function ruleText(r) { return `${r.dir === 'short' ? 'שורט' : 'לונג'} כש${r.conds.map(c => (CONDS[c] || { he: c }).he).join(' וגם ')}, אופק ${r.h} שעות, ${r.asset === 'all' ? 'כל הנכסים' : (byId(r.asset) || {}).name}`; }
export function validRule(r) { return r && (r.dir === 'long' || r.dir === 'short') && HORIZONS.includes(+r.h) && Array.isArray(r.conds) && r.conds.length >= 1 && r.conds.length <= 3 && r.conds.every(c => CONDS[c]) && (r.asset === 'all' || byId(r.asset)); }
export function startResearch(rule, by = 'founder', ref = null, onDone = null) {
  if (!validRule(rule)) return null;
  const id = 'rs' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const assets = rule.asset === 'all' ? ASSETS.map(a => a.id) : [rule.asset];
  queue.push({ id, rule: { ...rule, h: +rule.h }, title: ruleText(rule), by, ref, assets, done: 0, per: [], onDone, t: Date.now() });
  return id;
}
export function researchStep() {
  const j = queue[0]; if (!j) return false;
  const id = j.assets[j.done], s = market[id], k = s && !s.hist && s.k1h;
  if (k && k.length >= 220) { const r = runAsset(k, j.rule); j.per.push({ id, name: byId(id).name, src: s.src, ...r }); }
  else j.per.push({ id, name: byId(id).name, src: s ? s.src || 'אין מקור' : 'אין מקור', skip: k ? `רק ${k.length} נרות` : 'אין נתונים' });
  if (++j.done >= j.assets.length) { queue.shift(); finish(j); }
  return true;
}
function finish(j) {
  const agg = { tr: { h: 0, n: 0, mv: 0, bh: 0, bn: 0 }, te: { h: 0, n: 0, mv: 0, bh: 0, bn: 0 } };
  for (const p of j.per) if (!p.skip) for (const part of ['tr', 'te']) { const A = agg[part]; A.h += p.ev[part][0]; A.n += p.ev[part][1]; A.mv += p.ev[part][2]; A.bh += p.base[part][0]; A.bn += p.base[part][1]; }
  const side = A => ({ n: A.n, p: A.n ? A.h / A.n : null, p0: A.bn ? A.bh / A.bn : null, edge: A.n && A.bn ? A.h / A.n - A.bh / A.bn : null, avgAtr: A.n ? A.mv / A.n : null });
  const n = agg.tr.n + agg.te.n, h = agg.tr.h + agg.te.h, p0 = (agg.tr.bh + agg.te.bh) / Math.max(1, agg.tr.bn + agg.te.bn);
  const T = { n, p: n ? h / n : null, p0, z: z(h, n, p0), avgAtr: n ? (agg.tr.mv + agg.te.mv) / n : null, tr: side(agg.tr), te: side(agg.te) };
  const v = verdictOf(T);
  const per = j.per.map(p => p.skip ? { id: p.id, name: p.name, skip: p.skip, src: p.src } : { id: p.id, name: p.name, src: p.src, n: p.ev.tr[1] + p.ev.te[1], p: (p.ev.tr[1] + p.ev.te[1]) ? (p.ev.tr[0] + p.ev.te[0]) / (p.ev.tr[1] + p.ev.te[1]) : null, p0: (p.base.tr[0] + p.base.te[0]) / Math.max(1, p.base.tr[1] + p.base.te[1]) });
  const limits = ['נרות שעה בלבד, בערך 500 נרות לנכס, כ-3 שבועות: תקופה קצרה ומשטר שוק אחד או שניים', 'בלי עלויות, מרווח והחלקה', 'אירועים חופפים נספרים פעם אחת'];
  if (per.some(p => p.skip)) limits.push(`${per.filter(p => p.skip).length} נכסים בלי מספיק נתונים`);
  if (j.rule.conds.some(c => c.startsWith('fib') || c === 'gannTime')) limits.push('הגל לפיבונאצ׳י וזמן נמדד על 100 נרות אחורה. הגדרה אחרת של גל יכולה לתת תוצאה אחרת');
  const rec = { id: j.id, t: Date.now(), started: j.t, rule: j.rule, title: j.title, by: j.by, ref: j.ref, T, v, per, limits };
  const L = LS(RK, []); L.unshift(rec);
  if (L.length > 120) { const old = L.splice(120); archAppend(RK, old); }
  lsSet(RK, JSON.stringify(L));
  if (j.onDone) try { j.onDone(rec); } catch (e) { console.warn(e); }
}
export const studies = (q = '') => LS(RK, []).filter(r => !q || (r.title + ' ' + r.v.he).includes(q));
export const studyById = id => LS(RK, []).find(r => r.id === id) || null;
