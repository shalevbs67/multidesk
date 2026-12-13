// מפרט חוזים ב-MT5: כמה שווה כל לוט וכמה כסף זז על כל תנועה במחיר.
// ברירות המחדל הן המפרט הנפוץ אצל ברוקרים (IG, BlackBull, Blueberry, Capital.com). כל ברוקר קובע מפרט משלו,
// ולכן המשתמש מעדכן לפי חלון "מפרט" ב-MT5 (קליק ימני על הסימבול ב-Market Watch → Specification).
// מרווח (margin) לא ממציאים: יש רק מה שהמשתמש הזין. לנכס בלי ערך מוצגת הערכה מנכס מאותה משפחה, מסומנת "הערכה".
import { market, byId } from './data.js';
import { lsSet } from './store.js';

export const DEF = {
  XAU: { sym: 'XAUUSD', size: 100, unit: 'אונקיות', one: 'אונקייה אחת', q: 'USD', move: 1, moveTxt: '1$ במחיר', margin: 10, fam: 'metal', note: '0.01 לוט = אונקייה אחת' },
  XAG: { sym: 'XAGUSD', size: 5000, unit: 'אונקיות', q: 'USD', move: 0.1, moveTxt: '10 סנט במחיר', fam: 'metal', note: '0.01 לוט = 50 אונקיות. כסף "כבד" פי 50 מזהב לכל לוט' },
  BTC: { sym: 'BTCUSD', size: 1, unit: 'ביטקוין', q: 'USD', move: 100, moveTxt: '100$ במחיר', margin: 50, fam: 'crypto', note: '0.01 לוט = 0.01 ביטקוין' },
  ETH: { sym: 'ETHUSD', size: 1, unit: 'את׳ריום', q: 'USD', move: 10, moveTxt: '10$ במחיר', fam: 'crypto', note: 'יש ברוקרים עם חוזה של 10 ETH' },
  NQ: { sym: 'NAS100', size: 1, unit: 'יחידות מדד', q: 'USD', move: 10, moveTxt: '10 נקודות', fam: 'index', note: 'כאן ההבדל הכי גדול בין ברוקרים: חוזה 1, 10 או 20' },
  SPX: { sym: 'US500', size: 1, unit: 'יחידות מדד', q: 'USD', move: 10, moveTxt: '10 נקודות', fam: 'index', note: 'יש ברוקרים עם חוזה 10 או 50' },
  OIL: { sym: 'USOIL', size: 1000, unit: 'חביות', q: 'USD', move: 0.1, moveTxt: '10 סנט במחיר', fam: 'energy', note: '0.01 לוט = 10 חביות. יש ברוקרים עם חוזה 100 חביות' },
  EUR: { sym: 'EURUSD', size: 100000, unit: 'יורו', q: 'USD', move: 0.001, moveTxt: '10 פיפס', fam: 'fx', note: 'פיפ = 0.0001. 0.01 לוט: כל פיפ = 0.10$' },
  ILS: { sym: 'USDILS', size: 100000, unit: 'דולר', q: 'ILS', move: 0.01, moveTxt: 'אגורה, 100 פיפס', fam: 'fx', note: 'הרווח נקבע בשקלים ומומר לדולר לפי השער' },
};
export const SOURCES = ['IG: מפרט סחורות ב-MT5', 'BlackBull: Contract Specifications', 'Blueberry Markets: Top traded products', 'Capital.com: MT5 contract specification', 'IG: USD/ILS'];

const KEY = 'mdw.specs';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { return {}; } };
let user = load();
// שמירה: ערכים קודמים נשמרים ב-history (לא נמחקים)
export function saveSpec(id, patch) {
  const prev = user[id] || {}, next = { ...prev, ...patch, at: Date.now() };
  user[id] = next; user.history = (user.history || []).concat({ id, prev, next }).slice(-200);
  lsSet(KEY, JSON.stringify(user));
}
export const userSpec = id => user[id] || {};
export const account = () => user.account || null;          // גודל החשבון: רק אם הוזן
export function saveAccount(v) { user.account = v > 0 ? v : null; lsSet(KEY, JSON.stringify(user)); }

export function spec(id) {
  const d = DEF[id]; if (!d) return null;
  const u = user[id] || {}, s = { ...d, ...Object.fromEntries(Object.entries(u).filter(([k, v]) => v != null && v !== '' && k !== 'at')) };
  s.custom = Object.keys(u).some(k => k !== 'at');
  s.marginBy = u.margin != null ? 'אתה' : d.margin != null ? 'אתה, מהשיחה' : null;
  return s;
}
const price = id => { const m = market[id]; return m && m.price ? m.price : null; };
// המרה לדולר של סכום במטבע הציטוט
const toUSD = (id, x, q) => q === 'USD' ? x : q === 'ILS' && price(id) ? x / price(id) : null;

// כמה דולר זזים כשהמחיר זז ב-d, בגודל lots
export function moneyFor(id, d, lots = 0.01) { const s = spec(id); return s ? toUSD(id, s.size * lots * d, s.q) : null; }
// שווי הפוזיציה בדולר
export function notional(id, lots = 0.01) {
  const s = spec(id), p = price(id); if (!s) return null;
  if (id === 'ILS') return s.size * lots;                           // הבסיס הוא דולר
  return p ? s.size * lots * p : null;
}
// מרווח ל-0.01 לוט: מה שהוזן, אחרת הערכה לפי מינוף של נכס מאותה משפחה
export function margin(id) {
  const s = spec(id); if (!s) return null;
  if (s.margin != null) return { v: +s.margin, est: false, lev: notional(id) ? notional(id) / s.margin : null };
  const sib = Object.keys(DEF).find(k => k !== id && DEF[k].fam === s.fam && spec(k).margin != null);
  if (!sib || !notional(sib) || !notional(id)) return null;
  const lev = notional(sib) / spec(sib).margin;
  return { v: notional(id) / lev, est: true, lev, from: sib };
}
// כמה לוטים כדי לסכן risk$ עם סטופ במרחק dist (בעיגול מטה ל-0.01)
export function lotsFor(id, risk, dist) {
  const per = moneyFor(id, dist, 0.01); if (!per) return null;
  return { lots: Math.floor(risk / per) / 100, per, raw: risk / per / 100 };
}
const $ = x => x == null ? '—' : Math.abs(x) >= 100 ? '$' + x.toFixed(0) : Math.abs(x) >= 0.1 ? '$' + x.toFixed(2) : '$' + x.toFixed(3);
export const money = $;

// שורת סיכום לנכס (לתצוגה בלוחות ובחלונות)
export function row(id) {
  const s = spec(id), a = byId(id), m = market[id], atr = m && m.rep1h ? m.rep1h.atr : null, mg = margin(id);
  const lotUnits = s.size * 0.01, eq = account() || 10000;
  const stop = atr ? atr * 1.8 : null, lf = stop ? lotsFor(id, eq * 0.01, stop) : null;
  return {
    id, a, s, lotTxt: lotUnits === 1 && s.one ? s.one : `${(+lotUnits.toPrecision(6)).toLocaleString('en-US')} ${s.unit}`,
    perMove: moneyFor(id, s.move), moveTxt: s.moveTxt, perAtr: atr ? moneyFor(id, atr) : null,
    notional: notional(id), margin: mg, lots: lf, eq, acct: !!account(),
  };
}
