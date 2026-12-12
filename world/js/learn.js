// למידה: דיוק היסטורי של כל סוכן (מה היה אומר בעבר מול מה שקרה), תחזיות חיות שנבדקות אחרי 24 שעות,
// משקלים בדיונים לפי דיוק, לקחים (מועמד / מאושר / נדחה) ועסקה חיה במעקב.
// כל נתון משתמש נשמר ב-localStorage, ושום דבר לא נמחק: ישן עובר לארכיון.
import { market, ASSETS, byId } from './data.js';
import { analyze, aggregate, fmt } from './ta.js';
import { AGENTS, agentById } from './roster.js';
import { viewOf, PRICE_LENSES } from './agents.js';

const LS = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
const SV = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
const archive = (k, items) => { if (!items.length) return; const a = LS(k + '.archive', []); SV(k + '.archive', a.concat(items)); };

// ================= דיוק היסטורי =================
export const H = { done: 0, total: 0, acc: {}, byAsset: {}, cal: {}, reg: {}, cond: {}, at: 0, ready: false };
const HV = 2; // גרסת מבנה המטמון: 2 = כולל דיוק לפי משטר ולפי תנאי
// משטר שוק: תנודתיות חריגה / מגמה בטווח הגבוה / דשדוש
export function regimeOf(r1, r4) { if (!r1) return null; if (r1.atrRatio > 1.6) return 'hivol'; const t = (r4 || r1).trend; return t === 'up' || t === 'down' ? 'trend' : 'range'; }
export const REG_HE = { hivol: 'תנודתיות חריגה', trend: 'מגמה', range: 'דשדוש' };
// תנאים שבהם עמדה עלולה להיות חלשה יותר (נבדק על העבר לכל סוכן בנפרד)
export function condsOf(stance, r1, r4) {
  if (!r1 || stance === 'neutral') return []; const L = stance === 'long', out = [], t4 = (r4 || r1).trend;
  if ((L && t4 === 'down') || (!L && t4 === 'up')) out.push('against4h');
  if ((L && r1.stretch > 3) || (!L && r1.stretch < -3)) out.push('chase');
  if ((L && r1.rsi > 70) || (!L && r1.rsi < 30)) out.push('rsiChase');
  if (r1.atrRatio < 0.7) out.push('lowvol');
  return out;
}
export const COND_HE = { against4h: 'העמדה נגד מגמת 4 שעות', chase: 'המחיר מתוח מעל 3 ATR מהממוצע בכיוון העמדה', rsiChase: 'RSI קיצוני בכיוון העמדה', lowvol: 'תנודתיות נמוכה מאוד' };
let jobs = null;
const cached = LS('mdw.hist', null);
if (cached && cached.v === HV && Date.now() - cached.at < 12 * 36e5) Object.assign(H, cached, { ready: true });
function rec(ag, asset, ok, conf, reg, conds) {
  const bump = (o, k) => { const x = o[k] = o[k] || { h: 0, n: 0 }; x.n++; if (ok) x.h++; };
  if (reg) bump(H.reg[ag] = H.reg[ag] || {}, reg); for (const c of conds || []) bump(H.cond[ag] = H.cond[ag] || {}, c);
  const a = H.acc[ag] = H.acc[ag] || { h: 0, n: 0 }; a.n++; if (ok) a.h++;
  const b = (H.byAsset[ag] = H.byAsset[ag] || {})[asset] = (H.byAsset[ag] || {})[asset] || { h: 0, n: 0 }; b.n++; if (ok) b.h++;
  const k = Math.min(4, Math.floor(conf / 20)), c = (H.cal[ag] = H.cal[ag] || [0, 0, 0, 0, 0].map(() => ({ h: 0, n: 0 })))[k]; c.n++; if (ok) c.h++;
}
function buildJobs() {
  jobs = [];
  for (const a of ASSETS) { const s = market[a.id]; if (!s || !s.k1h || s.k1h.length < 200) continue; for (let i = 150; i < s.k1h.length - 24; i += 9) jobs.push([a.id, i]); }
  H.total = jobs.length; H.done = 0; H.acc = {}; H.byAsset = {}; H.cal = {}; H.reg = {}; H.cond = {};
}
export const histRunning = () => !!jobs && jobs.length > 0;
// צעד אחד ברקע: נקודת זמן אחת בעבר, כל הסוכנים שעדשתם מבוססת מחיר
export function histStep() {
  if (!jobs) { if (H.ready) return false; buildJobs(); }
  if (!jobs.length) return false;
  const [id, i] = jobs.shift(), s = market[id];
  if (s && s.k1h && s.k1h.length > i + 24) {
    const k1h = s.k1h.slice(0, i + 1), r1 = analyze(k1h);
    if (r1) {
      const fake = { id, k1h, k5: k1h, price: k1h[i].c, rep1h: r1, rep5: r1, rep4h: analyze(aggregate(k1h, 4 * 36e5)), chg: 0, src: 'היסטוריה', hist: true };
      const move = (s.k1h[i + 24].c - k1h[i].c) / r1.atr, saved = market[id], reg = regimeOf(r1, fake.rep4h); market[id] = fake;
      try { for (const ag of AGENTS) { if (!PRICE_LENSES.has(ag.lens)) continue; const v = viewOf(ag.id, id); if (v.stance === 'neutral') continue; rec(ag.id, id, Math.abs(move) > 0.25 && Math.sign(move) === (v.stance === 'long' ? 1 : -1), v.conf, reg, condsOf(v.stance, r1, fake.rep4h)); } }
      finally { market[id] = saved; }
    }
  }
  H.done++;
  if (!jobs.length) { H.ready = true; H.at = Date.now(); SV('mdw.hist', { v: HV, acc: H.acc, byAsset: H.byAsset, cal: H.cal, reg: H.reg, cond: H.cond, at: H.at, done: H.done, total: H.total }); }
  return true;
}
export function restartHist() { jobs = null; H.ready = false; }

export function accOf(agentId, assetId) {
  const a = assetId ? (H.byAsset[agentId] || {})[assetId] : H.acc[agentId];
  const l = live()[agentId];
  const h = (a ? a.h : 0) + (l ? l.h : 0), n = (a ? a.n : 0) + (l ? l.n : 0);
  return { h, n, p: n ? h / n : null };
}
// משקל בדיון: 1 = רגיל. מכווץ לכיוון 1 כשהמדגם קטן (כדי לא ללמוד מרעש)
export function weight(agentId, assetId) {
  const { h, n } = accOf(agentId, assetId); if (!n) return 1;
  const p = (h + 5) / (n + 10); return Math.max(0.5, Math.min(1.5, 1 + (p - 0.5) * 2));
}
export function league(assetId) {
  return AGENTS.map(a => ({ id: a.id, ...accOf(a.id, assetId), w: weight(a.id, assetId) })).filter(x => x.n >= 5).sort((x, y) => (y.h + 5) / (y.n + 10) - (x.h + 5) / (x.n + 10));
}

// ================= תחזיות חיות =================
const PK = 'mdw.preds';
export const preds = () => LS(PK, []);
export function savePrediction(o) {
  const p = preds(); p.push({ id: Date.now() + Math.random().toString(36).slice(2, 6), t: Date.now(), ...o, res: null });
  if (p.length > 600) { archive(PK, p.slice(0, p.length - 600)); SV(PK, p.slice(-600)); } else SV(PK, p);
}
// צילום עמדות כל הסוכנים על כל הנכסים (פעם בשעה כשהאפליקציה פתוחה)
export function snapshot() {
  const last = preds().filter(p => p.src === 'snapshot').pop(); if (last && Date.now() - last.t < 55 * 6e4) return false;
  for (const a of ASSETS) {
    const s = market[a.id]; if (!s || !s.rep1h || s.hist) continue;
    const agents = {}; for (const ag of AGENTS) { if (!PRICE_LENSES.has(ag.lens)) continue; const v = viewOf(ag.id, a.id); if (v.stance !== 'neutral') agents[ag.id] = [v.stance === 'long' ? 1 : -1, v.conf]; }
    savePrediction({ src: 'snapshot', asset: a.id, price: s.price, atr: s.rep1h.atr, agents });
  }
  return true;
}
export function evalPreds() {
  const p = preds(); let changed = 0;
  for (const x of p) {
    if (x.res || Date.now() < x.t + 24 * 36e5) continue;
    const s = market[x.asset]; if (!s || !s.k1h || s.hist) continue;
    const c = s.k1h.find(k => k.t >= x.t + 24 * 36e5); if (!c) continue;
    const move = (c.c - x.price) / (x.atr || 1), ok = {};
    for (const [id, [d]] of Object.entries(x.agents || {})) ok[id] = Math.abs(move) > 0.25 && Math.sign(move) === d;
    x.res = { move, ok, dirOk: x.dir ? Math.abs(move) > 0.25 && Math.sign(move) === (x.dir === 'long' ? 1 : -1) : null }; changed++;
  }
  if (changed) SV(PK, p);
  return changed;
}
export function live() {
  const out = {};
  for (const x of preds()) if (x.res) for (const [id, ok] of Object.entries(x.res.ok || {})) { const o = out[id] = out[id] || { h: 0, n: 0 }; o.n++; if (ok) o.h++; }
  return out;
}
export function verdictStats() {
  const d = preds().filter(p => p.src === 'debate' && p.res && p.res.dirOk != null);
  const byV = {}; d.forEach(p => { const o = byV[p.v] = byV[p.v] || { h: 0, n: 0 }; o.n++; if (p.res.dirOk) o.h++; });
  let streak = 0, best = 0, cur = 0; d.forEach(p => { cur = p.res.dirOk ? (cur >= 0 ? cur + 1 : 1) : (cur <= 0 ? cur - 1 : -1); best = Math.max(best, cur); }); streak = cur;
  return { n: d.length, h: d.filter(p => p.res.dirOk).length, byV, streak, best, pending: preds().filter(p => p.src === 'debate' && !p.res).length };
}

// ================= לקחים =================
const LK = 'mdw.lessons';
export const lessons = st => LS(LK, []).filter(l => !st || l.status === st);
export function addLesson({ key, text, src, room, by, evidence }) {
  const L = LS(LK, []); if (L.some(l => l.key === key)) return null;
  const l = { id: Date.now() + Math.random().toString(36).slice(2, 5), key, text, src, room, by, evidence, t: Date.now(), status: 'candidate' };
  L.push(l); if (L.length > 300) { const old = L.filter(x => x.status !== 'approved').slice(0, L.length - 300); archive(LK, old); SV(LK, L.filter(x => !old.includes(x))); } else SV(LK, L);
  return l;
}
export function setLesson(id, status) { const L = LS(LK, []), l = L.find(x => x.id === id); if (l) { l.status = status; l.decided = Date.now(); SV(LK, L); } return l; }

// ================= עסקה חיה =================
const TK = 'mdw.trades';
export const trades = () => LS(TK, { open: [], closed: [] });
export function openTrade({ asset, dir, entry, stop, size }) {
  const T = trades(); const t = { id: Date.now().toString(36), asset, dir, entry: +entry, stop: +stop, stop0: +stop, size: +size || null, t: Date.now() };
  T.open.push(t); SV(TK, T); return t;
}
export function updateTrade(id, patch) { const T = trades(), t = T.open.find(x => x.id === id); if (t) { Object.assign(t, patch); SV(TK, T); } return t; }
export function closeTrade(id, price, reason) {
  const T = trades(), t = T.open.find(x => x.id === id); if (!t) return null;
  const r = (price - t.entry) / Math.abs(t.entry - t.stop0) * (t.dir === 'long' ? 1 : -1);
  T.open = T.open.filter(x => x !== t); T.closed.push({ ...t, exit: +price, r, closedAt: Date.now(), reason }); SV(TK, T); return r;
}
export function tradeStatus(t, nextEv) {
  const s = market[t.asset]; if (!s || !s.rep1h) return { price: null, notes: ['אין מקור למחיר'] };
  const h = s.rep1h, p = s.price, risk0 = Math.abs(t.entry - t.stop0), sgn = t.dir === 'long' ? 1 : -1, r = (p - t.entry) / risk0 * sgn;
  const dStop = (p - t.stop) * sgn / h.atr, trail = h.ma.e13 - sgn * 0.25 * h.atr, rules = [], warn = [];
  if (r >= 1 && (t.stop - t.entry) * sgn < 0) rules.push('הגעת ל-1R: להזיז סטופ לכניסה (' + fmt(t.entry) + ')');
  if (r >= 1.5) rules.push('הגעת ל-1.5R: מימוש חלקי');
  if ((trail - t.stop) * sgn > 0 && r > 0.5) rules.push('סטופ נגרר מציע ' + fmt(trail));
  if (dStop < 0.3) warn.push('המחיר במרחק ' + dStop.toFixed(2) + ' ATR מהסטופ');
  if (nextEv && nextEv.ts - Date.now() < 2 * 36e5 && nextEv.ts > Date.now()) warn.push('אירוע בעוד ' + ((nextEv.ts - Date.now()) / 6e4).toFixed(0) + ' דקות: ' + nextEv.e.slice(0, 50));
  if ((p - h.ma.e50) * sgn < 0) warn.push('המחיר חצה את EMA50 נגד העסקה');
  const h4 = s.rep4h; if (h4 && ((h4.trend === 'up' && sgn < 0) || (h4.trend === 'down' && sgn > 0))) warn.push('מגמת 4 שעות נגד העסקה');
  return { price: p, r, dStop, trail, rules, warn, atr: h.atr };
}
void byId; void agentById;
