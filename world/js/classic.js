// גשר קריאה בלבד מהמערכת הקלאסית. חוק ברזל: המתחם לא כותב לשם כלום ולא מריץ את הקוד שלה.
// קוראים את מה שהמערכת הקלאסית שמרה בדפדפן (אותו אתר, אותו דפדפן): localStorage, המפתח multiDeskV31.
// לא פותחים את IndexedDB של הקלאסית, כי פתיחה של מסד שלא קיים יוצרת אותו, וזו כבר כתיבה.
const KEY = 'multiDeskV31', BACKUPS = ['multiDeskV31_b1', 'multiDeskV31_b2'];
// מזהי הנכסים במערכת הקלאסית. נפט ודולר/שקל לא קיימים שם, ולכן מוצג "אין מקור"
export const CLASSIC_ID = { XAU: 'XAUUSD', XAG: 'XAGUSD', BTC: 'BTCUSD', ETH: 'ETHUSD', SPX: 'US500', NQ: 'NAS100', EUR: 'EURUSD' };
const FROM = Object.fromEntries(Object.entries(CLASSIC_ID).map(([a, b]) => [b, a]));
export const fromClassic = id => FROM[id] || null;

let cache = null, at = 0;
function readRaw() {
  for (const k of [KEY, ...BACKUPS]) { try { const v = localStorage.getItem(k); if (v) return { v, k }; } catch (e) { /* חסום */ } }
  return null;
}
// עותק מצומצם בלבד: רק השדות שהמתחם מציג. שום הפניה לאובייקט המקורי
const pickSig = s => ({ key: String(s.key || ''), asset: fromClassic(s.asset), raw: s.asset, t: +s.t || 0, tf: s.tf || '', d: s.d > 0 ? 1 : -1, e: +s.e, sl: +s.sl, tp: Array.isArray(s.tp) ? s.tp.map(Number) : [], score: +s.score || 0, grade: s.grade || '', st: s.st || 'open', R: +s.R || 0, done: !!(s.done || (s.st && s.st !== 'open')), watch: !!s.watch, taken: !!s.taken, src: String(s.src || ''), htf: s.parts && isFinite(+s.parts.htf) ? +s.parts.htf : null });
export function classic(force) {
  if (cache && !force && Date.now() - at < 15000) return cache;
  at = Date.now(); const r = readRaw();
  if (!r) return (cache = { ok: false, why: 'אין נתונים שמורים מהמערכת הקלאסית בדפדפן הזה', signals: [], at });
  try {
    const d = JSON.parse(r.v), sig = Array.isArray(d.signals) ? d.signals.filter(s => s && s.t).map(pickSig) : [];
    sig.sort((a, b) => b.t - a.t);
    return (cache = { ok: true, from: r.k, backup: r.k !== KEY, signals: sig, lessons: Array.isArray(d.lessons) ? d.lessons.length : 0, journal: Array.isArray(d.trades) ? d.trades.length : 0, bytes: r.v.length, at });
  } catch (e) { return (cache = { ok: false, why: 'הנתונים השמורים לא נקראו: ' + e.message, signals: [], at }); }
}
export const isDone = s => s.done;
export function stats(list) {
  const done = list.filter(isDone), w = done.filter(s => s.R > 0), sum = done.reduce((a, s) => a + s.R, 0);
  return { n: list.length, open: list.length - done.length, done: done.length, wins: w.length, wr: done.length ? w.length / done.length * 100 : null, sumR: sum, avgR: done.length ? sum / done.length : null };
}
// איתותים פתוחים: לוח האיתותים. הכל: היסטוריה
export function openSignals(asset) { return classic().signals.filter(s => !s.done && !s.watch && (!asset || s.asset === asset)); }
export function history(asset, n = 200) { return classic().signals.filter(s => s.done && (!asset || s.asset === asset)).slice(0, n); }
// עקומת הון מצטברת ב-R, מהישן לחדש
export function equity(asset) { let c = 0; return history(asset, 500).slice().reverse().map(s => (c += s.R)); }
