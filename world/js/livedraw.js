// ציורי המסכים של השכבות החיות: מפת חום של הנכסים, נזילות מספר הפקודות, מפת ליקווידציות משוערת,
// ולוח האיתותים והיסטוריית האיתותים שנקראים מהמערכת הקלאסית בקריאה בלבד.
import * as D from './draw.js';
import { ASSETS, byId, market } from './data.js';
import { fmt } from './ta.js';
import { heatGrid, HEAT_TF, book, bookSummary, hasBook, liqModel, sdZones } from './live.js';
import { classic, openSignals, history, stats, equity } from './classic.js';

const T = D.T;
const money = v => v >= 1e9 ? (v / 1e9).toFixed(1) + 'B' : v >= 1e6 ? (v / 1e6).toFixed(1) + 'M' : v >= 1e3 ? (v / 1e3).toFixed(0) + 'K' : v.toFixed(0);
const ago = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'עכשיו' : m < 60 ? `לפני ${m} דק'` : m < 1440 ? `לפני ${Math.round(m / 60)} שע'` : `לפני ${Math.round(m / 1440)} ימים`; };
// סולם מתפצל: שלילי אדום, חיובי ירוק, אפס כהה
function div(v, max) { const k = Math.max(-1, Math.min(1, v / max)), a = Math.abs(k); return k >= 0 ? `rgba(34,211,154,${0.12 + a * 0.75})` : `rgba(255,77,106,${0.12 + a * 0.75})`; }
// סולם חום לנזילות: כחול כהה, טורקיז, סגול, לבן
function ramp(k) { k = Math.max(0, Math.min(1, k)); const S = [[8, 14, 32], [25, 90, 200], [25, 211, 197], [157, 123, 255], [240, 240, 255]]; const x = k * (S.length - 1), i = Math.min(S.length - 2, Math.floor(x)), f = x - i, A = S[i], B = S[i + 1]; return `rgb(${A.map((v, j) => Math.round(v + (B[j] - v) * f)).join(',')})`; }

export function heatScreen(c, w, h) {
  D.bg(c, w, h, '#19d3c5'); D.header(c, w, 'מפת חום · 9 הנכסים', 'שינוי באחוזים, הצבע לפי ATR', '#19d3c5');
  const G = heatGrid(), top = 104, lw = 210, cw = (w - lw - 40) / HEAT_TF.length, rh = (h - top - 20) / G.length;
  HEAT_TF.forEach(([lab], i) => D.txt(c, lab, w - lw - 20 - cw * i - cw / 2, top - 10, { align: 'center', size: 20, color: T.muted, weight: 700 }));
  G.forEach((r, j) => {
    const y = top + j * rh; D.txt(c, r.a.name, w - 20, y + rh * 0.64, { size: 24, weight: 800, color: r.a.color });
    if (!r.cells) { D.txt(c, 'אין מקור', w - lw - 20, y + rh * 0.64, { size: 20, color: T.muted }); return; }
    r.cells.forEach((x, i) => { const cx = w - lw - 20 - cw * (i + 1); c.fillStyle = x.atrs != null ? div(x.atrs, 3) : div(x.pct, 2); D.rr(c, cx + 4, y + 4, cw - 8, rh - 8, 8); c.fill();
      D.txt(c, (x.pct >= 0 ? '+' : '') + x.pct.toFixed(2) + '%', cx + cw / 2, y + rh * 0.52, { align: 'center', size: 22, weight: 800, color: '#fff' });
      if (x.atrs != null) D.txt(c, (x.atrs >= 0 ? '+' : '') + x.atrs.toFixed(1) + ' ATR', cx + cw / 2, y + rh * 0.82, { align: 'center', size: 15, color: 'rgba(255,255,255,.75)' }); });
  });
}

export function depthScreen(c, w, h, id) {
  const a = byId(id); D.bg(c, w, h, '#3aa0ff'); D.header(c, w, 'נזילות · ספר הפקודות · ' + a.name, hasBook(id) ? 'מפת חום של הספר לאורך זמן' : 'אין מקור', '#3aa0ff');
  if (!hasBook(id)) { D.wrap(c, `אין ספר פקודות ציבורי ל${a.name}. יש נזילות חיה רק לזהב, כסף, ביטקוין ואת׳ריום. החלף נכס כדי לראות.`, w - 40, h / 2 - 20, w - 80, 36, { size: 28, color: T.muted, lines: 3 }); return; }
  const d = book(id), S = d ? d.snaps : [];
  if (!S.length) { D.txt(c, d && d.err ? 'אין מקור: ' + d.err : 'מושך את ספר הפקודות…', w / 2, h / 2, { align: 'center', size: 28, color: T.muted }); return; }
  const last = S[S.length - 1], band = last.price * 0.012, lo = last.price - band, hi = last.price + band, top = 96, H2 = h - top - 70, PW = w - 260, rows = 90, rh = H2 / rows, cw = PW / 90;
  const Y = p => top + (hi - p) / (hi - lo) * H2; let mx = 1; const cells = S.map(s => { const R = new Float32Array(rows); for (const [p, q] of [...s.bids, ...s.asks]) { if (p < lo || p > hi) continue; const r = Math.min(rows - 1, Math.floor((hi - p) / (hi - lo) * rows)); R[r] += p * q; } R.forEach(v => mx = Math.max(mx, v)); return R; });
  cells.forEach((R, i) => { const x = PW - (cells.length - i) * cw; for (let r = 0; r < rows; r++) { if (!R[r]) continue; c.fillStyle = ramp(Math.pow(R[r] / mx, 0.45)); c.fillRect(x, top + r * rh, cw + 0.5, rh + 0.5); } });
  c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); S.forEach((s, i) => { const x = PW - (S.length - i) * cw + cw / 2; i ? c.lineTo(x, Y(s.price)) : c.moveTo(x, Y(s.price)); }); c.stroke();
  // עמודות עומק נוכחי בצד
  const bm = Math.max(1, ...cells[cells.length - 1]); cells[cells.length - 1].forEach((v, r) => { if (!v) return; const p = hi - (r + 0.5) * (hi - lo) / rows; c.fillStyle = p < last.price ? 'rgba(34,211,154,.8)' : 'rgba(255,77,106,.8)'; c.fillRect(PW + 8, top + r * rh, (v / bm) * 140, Math.max(1, rh - 1)); });
  const sm = bookSummary(id); if (sm) {
    D.txt(c, `קנייה ±1%: ${money(sm.bidV)}$ · מכירה: ${money(sm.askV)}$ · ${sm.imb > 0.15 ? 'צד הקנייה כבד' : sm.imb < -0.15 ? 'צד המכירה כבד' : 'מאוזן'}`, w - 24, h - 40, { size: 20, weight: 700 });
    D.txt(c, `קיר קנייה ${fmt(sm.bidWall.p)} · קיר מכירה ${fmt(sm.askWall.p)} · ${sm.src} · ${S.length} תמונות`, w - 24, h - 14, { size: 15, color: T.muted });
  }
}

export function liqScreen(c, w, h, id) {
  const a = byId(id), q = liqModel(id); D.bg(c, w, h, '#9d7bff'); D.header(c, w, 'מפת ליקווידציות משוערת · ' + a.name, 'מודל, לא נתון אמיתי', '#9d7bff');
  if (!q) { D.txt(c, 'אין מקור: אין מספיק נרות שעה', w / 2, h / 2, { align: 'center', size: 28, color: T.muted }); return; }
  const top = 96, H2 = h - top - 64, PW = w - 220, Y = p => top + (q.hi - p) / (q.hi - q.lo) * H2, cw = PW / q.win, rh = H2 / q.rows;
  let mx = 0; for (let i = 0; i < q.G.length; i += 7) mx = Math.max(mx, q.G[i]); mx = mx || 1;
  for (let r = 0; r < q.rows; r++) for (let x = 0; x < q.win; x += 2) { const v = q.G[r * q.win + x]; if (v <= 0) continue; c.fillStyle = ramp(Math.pow(v / mx, 0.5)); c.fillRect(x * cw, top + (q.rows - 1 - r) * rh, cw * 2 + 0.5, rh + 0.5); }
  c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.beginPath(); q.K.forEach((k, i) => i ? c.lineTo(i * cw, Y(k.c)) : c.moveTo(0, Y(k.c))); c.stroke();
  const hm = Math.max(1, ...q.hist); for (let r = 0; r < q.rows; r++) { const v = q.hist[r]; if (!v) continue; const p = q.lo + (r + 0.5) * q.rh; c.fillStyle = p < q.price ? 'rgba(255,77,106,.85)' : 'rgba(34,211,154,.85)'; c.fillRect(PW + 6, Y(p) - rh / 2, v / hm * 120, Math.max(1, rh - 0.5)); }
  const pc = x => ((x / q.price - 1) * 100).toFixed(2) + '%';
  D.txt(c, `אשכול שורט מעל: ${q.up ? fmt(q.up.p) + ', ' + pc(q.up.p) : 'אין'} · אשכול לונג מתחת: ${q.dn ? fmt(q.dn.p) + ', ' + pc(q.dn.p) : 'אין'}`, w - 24, h - 36, { size: 20, weight: 700 });
  D.txt(c, `מינופים 10 עד 100, רמות שעוד לא נגעו. ${q.hasV ? 'הנפח מחולק לפי כיוון הנר' : 'אין נפח במקור הזה: כל נר שווה משקל'}. הערכה`, w - 24, h - 12, { size: 15, color: T.muted });
}

// אזורי היצע וביקוש: נרות שעה + מלבנים מהבסיס ועד היום. טרי = מלא יותר, נבדק = שקוף יותר
export function sdScreen(c, w, h, id) {
  const a = byId(id), q = sdZones(id); D.bg(c, w, h, '#2ee6d6'); D.header(c, w, 'היצע וביקוש · ' + a.name, 'זיהוי אוטומטי על נרות שעה, הערכה', '#2ee6d6');
  if (!q) { D.txt(c, 'אין מקור: אין מספיק נרות שעה', w / 2, h / 2, { align: 'center', size: 28, color: T.muted }); return; }
  const N = Math.min(160, q.K.length), K = q.K.slice(-N), off = q.K.length - N, top = 100, H2 = h - top - 70, PW = w - 300;
  let lo = Math.min(...K.map(k => k.l)), hi = Math.max(...K.map(k => k.h)); const span = hi - lo; q.zones.forEach(z => { if (z.hi > lo - span * 0.35 && z.lo < hi + span * 0.35) { lo = Math.min(lo, z.lo); hi = Math.max(hi, z.hi); } });
  const pad = (hi - lo) * 0.04; lo -= pad; hi += pad; const Y = p => top + (hi - p) / (hi - lo) * H2, cw = PW / N;
  c.strokeStyle = T.line; c.lineWidth = 1; for (let i = 0; i <= 4; i++) { const y = top + H2 * i / 4; c.beginPath(); c.moveTo(0, y); c.lineTo(PW, y); c.stroke(); }
  q.zones.forEach(z => {
    const x0 = Math.max(0, (z.i - off) * cw), dm = z.type === 'demand', col = dm ? '34,211,154' : '255,77,106';
    c.fillStyle = `rgba(${col},${z.fresh ? 0.26 : 0.12})`; c.fillRect(x0, Y(z.hi), PW - x0, Math.max(3, Y(z.lo) - Y(z.hi)));
    c.strokeStyle = `rgba(${col},${z.fresh ? 0.95 : 0.5})`; c.lineWidth = 2; c.setLineDash(z.fresh ? [] : [8, 6]); c.beginPath(); c.moveTo(x0, Y(z.prox)); c.lineTo(PW, Y(z.prox)); c.stroke(); c.setLineDash([]);
  });
  K.forEach((k, i) => { const x = i * cw + cw / 2, upC = k.c >= k.o; c.strokeStyle = c.fillStyle = upC ? T.up : T.dn; c.lineWidth = 1; c.beginPath(); c.moveTo(x, Y(k.h)); c.lineTo(x, Y(k.l)); c.stroke(); const y1 = Y(Math.max(k.o, k.c)), y2 = Y(Math.min(k.o, k.c)); c.fillRect(x - cw * 0.35, y1, cw * 0.7, Math.max(1, y2 - y1)); });
  c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.setLineDash([4, 4]); c.beginPath(); c.moveTo(0, Y(q.price)); c.lineTo(PW, Y(q.price)); c.stroke(); c.setLineDash([]);
  // רשימה בצד: עד 6 אזורים, הקרוב ראשון
  const lx = w - 20; D.txt(c, 'אזורים קרובים', lx, top + 4, { size: 20, weight: 800, color: '#2ee6d6' });
  if (!q.zones.length) D.txt(c, 'אין אזור פעיל בטווח', lx, top + 40, { size: 18, color: T.muted });
  q.zones.slice(0, 6).forEach((z, j) => { const y = top + 44 + j * 62, dm = z.type === 'demand';
    c.fillStyle = 'rgba(7,11,22,.85)'; D.rr(c, PW + 16, y - 24, w - PW - 28, 56, 8); c.fill(); c.fillStyle = dm ? T.up : T.dn; c.fillRect(w - 16, y - 24, 4, 56);
    D.txt(c, `${dm ? 'ביקוש' : 'היצע'} ${fmt(z.lo)}–${fmt(z.hi)}`, lx - 10, y, { size: 18, weight: 800, color: dm ? T.up : T.dn });
    D.txt(c, `${z.fresh ? 'טרי' : 'נבדק ' + z.tests + ' פעמים'} · עוצמה ${z.str.toFixed(1)} ATR · ${Math.abs(z.dAtr).toFixed(1)} ATR מהמחיר`, lx - 10, y + 22, { size: 14, color: T.txt }); });
  const nd = q.near.demand, ns = q.near.supply;
  D.txt(c, `ביקוש קרוב: ${nd ? fmt(nd.prox) : 'אין'} · היצע קרוב: ${ns ? fmt(ns.prox) : 'אין'} · ${q.all} אזורים שלא נשברו`, w - 24, h - 36, { size: 20, weight: 700 });
  D.txt(c, 'בסיס שקט לפני תנועה של יותר מ-1.5 ATR. קו מלא = טרי, מקווקו = נבדק. כלל זיהוי, לא נתון מהבורסה', w - 24, h - 12, { size: 15, color: T.muted });
}

const ST = { open: 'פתוח', tp1: 'יעד 1', tp2: 'יעד 2', tp3: 'יעד 3', sl: 'סטופ', be: 'איזון', exp: 'פג תוקף', closed: 'נסגר' };
function noClassic(c, w, h, why) { D.wrap(c, why, w - 40, h / 2 - 30, w - 80, 36, { size: 28, color: T.muted, lines: 2 }); D.wrap(c, 'פתח את המערכת הקלאסית באותו דפדפן, הפעל את סקטור האיתותים, והאיתותים יופיעו כאן. המתחם רק קורא, לא משנה כלום.', w - 40, h / 2 + 60, w - 80, 30, { size: 22, color: T.muted, lines: 3 }); }
export function classicSigBoard(c, w, h) {
  const C = classic(); D.bg(c, w, h, '#2ee6d6'); D.header(c, w, 'לוח האיתותים · מהמערכת הקלאסית', C.ok ? `קריאה בלבד · ${C.signals.length} איתותים שמורים${C.backup ? ' · מגיבוי' : ''}` : 'קריאה בלבד', '#2ee6d6');
  if (!C.ok) return noClassic(c, w, h, C.why);
  const L = openSignals().slice(0, 9);
  if (!L.length) { D.txt(c, 'אין איתותים פתוחים כרגע במערכת הקלאסית', w / 2, h / 2 - 20, { align: 'center', size: 30, color: T.muted }); const s = stats(C.signals); D.txt(c, `בהיסטוריה: ${s.done} סגורים, הצלחה ${s.wr != null ? s.wr.toFixed(0) + '%' : 'אין'}`, w / 2, h / 2 + 30, { align: 'center', size: 24, color: T.muted }); return; }
  const cols = ['זמן', 'נכס', 'טווח', 'כיוון', 'כניסה', 'סטופ', 'יעד 2', 'ציון'], X = i => w - 30 - i * ((w - 60) / cols.length), rh = (h - 150) / 9;
  cols.forEach((t, i) => D.txt(c, t, X(i), 116, { size: 20, color: T.muted, weight: 700 }));
  L.forEach((s, j) => { const y = 160 + j * rh, a = s.asset && byId(s.asset); const col = s.d > 0 ? T.up : T.dn;
    if (j % 2) { c.fillStyle = 'rgba(130,170,255,.05)'; c.fillRect(20, y - rh * 0.62, w - 40, rh); }
    [[ago(s.t)], [a ? a.name : s.raw, a ? a.color : T.txt], [s.tf], [s.d > 0 ? 'לונג' : 'שורט', col], [fmt(s.e)], [fmt(s.sl), T.dn], [s.tp[1] != null ? fmt(s.tp[1]) : '-', T.up], [s.grade + ' ' + s.score]].forEach(([v, cl], i) => D.txt(c, String(v), X(i), y, { size: 22, weight: i === 3 ? 800 : 600, color: cl || T.txt })); });
}
export function classicHistBoard(c, w, h, id) {
  const C = classic(); D.bg(c, w, h, '#9d7bff'); D.header(c, w, 'היסטוריית איתותים · מהמערכת הקלאסית', id ? byId(id).name + ' · קריאה בלבד' : 'כל הנכסים · קריאה בלבד', '#9d7bff');
  if (!C.ok) return noClassic(c, w, h, C.why);
  const H2 = history(id), s = stats(H2);
  if (!H2.length) { D.txt(c, id ? `אין איתותים סגורים על ${byId(id).name} במערכת הקלאסית` : 'אין איתותים סגורים במערכת הקלאסית', w / 2, h / 2, { align: 'center', size: 28, color: T.muted }); return; }
  const k = [[`${s.done}`, 'סגורים'], [s.wr != null ? s.wr.toFixed(0) + '%' : '-', 'הצלחה'], [(s.sumR >= 0 ? '+' : '') + s.sumR.toFixed(1) + 'R', 'סך הכל'], [(s.avgR >= 0 ? '+' : '') + s.avgR.toFixed(2) + 'R', 'ממוצע']];
  k.forEach(([v, l], i) => { const x = w - 30 - i * 200; D.txt(c, v, x, 140, { size: 34, weight: 900, color: i >= 2 ? (parseFloat(v) >= 0 ? T.up : T.dn) : T.txt }); D.txt(c, l, x, 168, { size: 18, color: T.muted }); });
  const E = equity(id), gx = 30, gy = 200, gw = w * 0.5 - 50, gh = h - gy - 30;
  if (E.length > 1) { const mx = Math.max(0, ...E), mn = Math.min(0, ...E), Yp = v => gy + (mx - v) / ((mx - mn) || 1) * gh; c.strokeStyle = T.line2; c.beginPath(); c.moveTo(gx, Yp(0)); c.lineTo(gx + gw, Yp(0)); c.stroke();
    c.strokeStyle = E[E.length - 1] >= 0 ? T.up : T.dn; c.lineWidth = 3; c.shadowColor = c.strokeStyle; c.shadowBlur = 10; c.beginPath(); E.forEach((v, i) => { const x = gx + i / (E.length - 1) * gw; i ? c.lineTo(x, Yp(v)) : c.moveTo(x, Yp(v)); }); c.stroke(); c.shadowBlur = 0; D.txt(c, 'עקומת הון ב-R', gx + gw, gy - 8, { size: 16, color: T.muted }); }
  H2.slice(0, 8).forEach((x, j) => { const y = 220 + j * ((h - 240) / 8), a = x.asset && byId(x.asset); D.txt(c, `${a ? a.name : x.raw} · ${x.tf} · ${x.d > 0 ? 'לונג' : 'שורט'} · ${ST[x.st] || x.st}`, w - 30, y, { size: 20, color: T.txt }); D.txt(c, (x.R >= 0 ? '+' : '') + x.R + 'R', w * 0.5 + 20, y, { size: 22, weight: 800, color: x.R > 0 ? T.up : x.R < 0 ? T.dn : T.muted, align: 'left' }); });
}
