// בדיקה עצמאית של כלל מבסיס הידע על נרות שעה מהארכיון. אותו פורמט כלל כמו במאגר הידע הישן (dir, h, conds, asset),
// אבל מימוש נפרד: תנאים מחושבים רק מנרות שנסגרו, אירועים חופפים נספרים פעם אחת, השוואה לשיעור הבסיס של אותו כיוון ואופק,
// ופיצול כרונולוגי 60/40 עם embargo של האופק. "נתמך" רק אם גם החלק שמחוץ למדגם מעל הבסיס ברווח סמך.
// התוצאה לא משנה שום מנגנון לבד. כלל נכנס לתפקיד הידע רק אחרי אישור מפורש של המייסד.
import * as K from './tools.js';
import { wilson } from '../util.js';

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
export const validRule = r => !!r && (r.dir === 'long' || r.dir === 'short') && HORIZONS.includes(+r.h) && Array.isArray(r.conds) && r.conds.length >= 1 && r.conds.length <= 3 && r.conds.every(c => CONDS[c]);
export const ruleText = r => `${r.dir === 'short' ? 'ירידה' : 'עלייה'} כש${r.conds.map(c => (CONDS[c] || { he: c }).he).join(' וגם ')}, אופק ${r.h} שעות`;
function fibNear(x, i, r) { const w = x.win[i]; if (!w) return false; const p = w.down ? w.lo + (w.hi - w.lo) * r : w.hi - (w.hi - w.lo) * r; return near(x.c[i], p, x.a[i]); }

// סדרות מחושבות מראש. כל ערך במקום i משתמש רק בנרות 0..i
export function prep(k) {
  const n = k.length, c = k.map(b => b.c), x = { c, n, e200: new Array(n).fill(null), e50: new Array(n).fill(null), r: new Array(n).fill(null), a: new Array(n).fill(null), hr: k.map(b => new Date(b.t).getUTCHours()), win: new Array(n).fill(null), since: new Array(n).fill(-1), sh: new Array(n).fill(null), sl: new Array(n).fill(null) };
  const em = (len, out) => { if (n < len) return; const kk = 2 / (len + 1); let e = c.slice(0, len).reduce((s, v) => s + v, 0) / len; out[len - 1] = e; for (let i = len; i < n; i++) { e = c[i] * kk + e * (1 - kk); out[i] = e; } };
  em(200, x.e200); em(50, x.e50);
  for (let i = 15; i < n; i++) { x.r[i] = K.rsi(c.slice(i - 15, i + 1), 14); x.a[i] = K.atr(k.slice(i - 15, i + 1), 14); }
  const W = 3; let lastH = null, lastL = null;
  for (let i = 0; i < n; i++) {
    const j = i - W;
    if (j >= W) { let hi = true, lo = true; for (let q = j - W; q <= j + W; q++) { if (q === j) continue; if (k[q].h >= k[j].h) hi = false; if (k[q].l <= k[j].l) lo = false; } if (hi) lastH = k[j].h; if (lo) lastL = k[j].l; }
    x.sh[i] = lastH; x.sl[i] = lastL;
    if (i >= 100) { let hi = -Infinity, lo = Infinity, hiI = 0, loI = 0; for (let q = i - 100; q < i; q++) { if (k[q].h > hi) { hi = k[q].h; hiI = q; } if (k[q].l < lo) { lo = k[q].l; loI = q; } } x.win[i] = { hi, lo, down: hiI < loI }; x.since[i] = i - Math.max(hiI, loI); }
  }
  return x;
}
export const holdsAt = (x, i, rule) => rule.conds.every(cd => CONDS[cd].f(x, i));

// בדיקה על כל הנכסים (או אחד). האופק נמדד רק כשהנר שבסופו קיים ברצף (בלי פער)
export function testRule(all, rule, { assets } = {}) {
  if (!validRule(rule)) return { ok: false, why: 'כלל לא תקין או לא ניתן לבדיקה' };
  const H = 3600000, sgn = rule.dir === 'short' ? -1 : 1, h = +rule.h;
  const ids = assets || (rule.asset && rule.asset !== 'all' ? [rule.asset] : Object.keys(all));
  const ev = { tr: { n: 0, k: 0 }, te: { n: 0, k: 0 } }, base = { tr: { n: 0, k: 0 }, te: { n: 0, k: 0 } }, per = [];
  for (const id of ids) {
    const k = all[id]?.series?.H1; if (!k || k.length < 200) { per.push({ asset: id, skipped: 'פחות מ-200 נרות שעה' }); continue; }
    const x = prep(k), start = 120, end = k.length - h, split = Math.floor(start + (end - start) * 0.6); let lastI = -1e9, cnt = 0;
    for (let i = start; i < end; i++) {
      if (k[i + h].t - k[i].t !== h * H) continue; // אופק עם פער: לא נמדד
      const part = i < split ? 'tr' : i >= split + h ? 'te' : null; if (!part) continue; // embargo
      const win = sgn * (k[i + h].c - k[i].c) > 0 ? 1 : 0;
      base[part].n++; base[part].k += win;
      if (i - lastI < h || !holdsAt(x, i, rule)) continue;
      lastI = i; ev[part].n++; ev[part].k += win; cnt++;
    }
    per.push({ asset: id, events: cnt });
  }
  const rate = p => p.n ? p.k / p.n : null, ciTe = wilson(ev.te.k, ev.te.n), ciTr = wilson(ev.tr.k, ev.tr.n);
  const n = ev.tr.n + ev.te.n;
  let status, why;
  if (n < 20 || ev.te.n < 10) { status = 'לא מספיק'; why = `${n} אירועים (${ev.te.n} מחוץ למדגם). נדרשים לפחות 20, מהם 10 מחוץ למדגם`; }
  else if (ciTe.lo > rate(base.te) && rate(ev.tr) > rate(base.tr)) { status = 'נתמך'; why = `מחוץ למדגם ${pc(rate(ev.te))} (רווח סמך \u2066${pc(ciTe.lo)}–${pc(ciTe.hi)}\u2069) מול בסיס ${pc(rate(base.te))}, והחלק הראשון מסכים`; }
  else if (ciTe.hi < rate(base.te)) { status = 'נדחה'; why = `מחוץ למדגם ${pc(rate(ev.te))} מתחת לבסיס ${pc(rate(base.te))} גם בגבול העליון של רווח הסמך`; }
  else { status = 'לא הוכרע'; why = `מחוץ למדגם ${pc(rate(ev.te))} מול בסיס ${pc(rate(base.te))}: רווח הסמך חופף`; }
  return { ok: true, rule, text: ruleText(rule), events: { train: ev.tr, test: ev.te }, base: { train: rate(base.tr), test: rate(base.te) }, rate: { train: rate(ev.tr), test: rate(ev.te) }, ci: { train: ciTr, test: ciTe }, per, status, why };
}
const pc = p => p == null ? 'אין' : (p * 100).toFixed(1) + '%';
