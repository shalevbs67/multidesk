// שכבות חיות שהמערכת הקלאסית מחשבת רק כשהיא פתוחה, ולכן המתחם מחשב אותן בעצמו מאותם מקורות ציבוריים:
// 1. נזילות: ספר הפקודות של בינאנס, תמונת מצב כל 20 שניות, ומפת חום של הספר לאורך זמן (כמו Bookmap).
//    יש ספר פקודות ציבורי רק לזהב, כסף, ביטקוין ואת׳ריום. לשאר: "אין מקור".
// 2. מפת ליקווידציות משוערת: אותו מודל כמו במערכת הקלאסית (מינופים 10/25/50/100, רמות שעוד לא נגעו),
//    על נרות השעה של המתחם. בלי נתון קונה אגרסיבי, הנפח מתחלק לפי כיוון הנר. זה מודל, לא נתון אמיתי.
// 3. מפת חום של תשעת הנכסים: שינוי באחוזים ובמונחי ATR על כמה טווחים.
import { ASSETS, market } from './data.js';
import { atr as atrSeries } from './ta.js';

const BOOK = { BTC: ['spot', 'BTCUSDT'], ETH: ['spot', 'ETHUSDT'], XAU: ['fut', 'XAUUSDT'], XAG: ['fut', 'XAGUSDT'] };
export const hasBook = id => !!BOOK[id];
const depth = {};             // id -> {snaps:[{t,price,bids,asks}], err, src, t}
export const book = id => depth[id] || null;
const TIMEOUT = 6000;
async function getJSON(url) { const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), TIMEOUT); try { const r = await fetch(url, { signal: ctl.signal, cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return await r.json(); } finally { clearTimeout(to); } }
const URLS = { spot: s => [`https://api.binance.com/api/v3/depth?symbol=${s}&limit=500`, `https://data-api.binance.vision/api/v3/depth?symbol=${s}&limit=500`], fut: s => [`https://fapi.binance.com/fapi/v1/depth?symbol=${s}&limit=500`] };
const busy = {};
export async function pollBook(id) {
  const b = BOOK[id]; if (!b || busy[id]) return book(id); busy[id] = true;
  const d = depth[id] = depth[id] || { snaps: [], err: null, src: null, t: 0 };
  try {
    let j = null, src = null;
    for (const u of URLS[b[0]](b[1])) { try { const x = await getJSON(u); if (x && Array.isArray(x.bids) && Array.isArray(x.asks) && x.bids.length) { j = x; src = new URL(u).host; break; } } catch (e) { d.err = e.message || 'נכשל'; } }
    if (!j) { d.err = d.err || 'אין ספר פקודות'; return d; }
    const bids = j.bids.map(x => [+x[0], +x[1]]), asks = j.asks.map(x => [+x[0], +x[1]]), price = (bids[0][0] + asks[0][0]) / 2;
    d.snaps.push({ t: Date.now(), price, bids, asks }); if (d.snaps.length > 90) d.snaps.shift();
    d.src = 'Binance ' + b[1] + ' · ' + src; d.err = null; d.t = Date.now();
  } finally { busy[id] = false; }
  return d;
}
// סיכום הספר האחרון: קירות קנייה ומכירה, חוסר איזון בטווח 1% מהמחיר
export function bookSummary(id) {
  const d = book(id), s = d && d.snaps[d.snaps.length - 1]; if (!s) return null;
  const band = s.price * 0.01, inB = (L, f) => L.filter(([p]) => f(p)).reduce((a, [p, q]) => a + p * q, 0);
  const bidV = inB(s.bids, p => p >= s.price - band), askV = inB(s.asks, p => p <= s.price + band);
  const wall = L => L.reduce((m, x) => x[1] * x[0] > (m ? m[1] * m[0] : 0) ? x : m, null);
  const bw = wall(s.bids), aw = wall(s.asks);
  return { price: s.price, bidV, askV, imb: (bidV - askV) / ((bidV + askV) || 1), bidWall: bw && { p: bw[0], usd: bw[0] * bw[1] }, askWall: aw && { p: aw[0], usd: aw[0] * aw[1] }, t: s.t, n: d.snaps.length, src: d.src };
}

// ---------- מודל ליקווידציות (כמו computeLiq בקלאסית, על נרות השעה) ----------
const LEV = [[10, 0.34], [25, 0.30], [50, 0.22], [100, 0.14]], MMR = 0.005;
const liqCache = {};
export function liqModel(id) {
  const s = market[id], K = s && s.k1h; if (!K || K.length < 60) return null;
  const key = K.length + ':' + K[K.length - 1].t + ':' + K[K.length - 1].c; if (liqCache[id] && liqCache[id].key === key) return liqCache[id];
  const n = K.length, win = Math.min(n, 240), st = n - win; let lo = Infinity, hi = -Infinity;
  for (let i = st; i < n; i++) { lo = Math.min(lo, K[i].l); hi = Math.max(hi, K[i].h); }
  const pad = (hi - lo) * 0.06; lo -= pad; hi += pad; const rows = 120, rh = (hi - lo) / rows, G = new Float32Array(win * rows);
  const hasV = K.some(k => k.v > 0);
  for (let i = Math.max(0, st - 120); i < n; i++) {
    const k = K[i], P = k.c, notional = hasV ? k.v * P : P, upShare = k.c >= k.o ? 0.6 : 0.4, ub = notional * upShare, us = notional * (1 - upShare);
    for (const [L, w] of LEV) {
      const lp = P * (1 - 1 / L + MMR), sp = P * (1 + 1 / L - MMR);
      if (lp >= lo && lp < hi) { let e = n - 1; for (let j = i + 1; j < n; j++) if (K[j].l <= lp) { e = j; break; } const r = Math.floor((lp - lo) / rh); for (let c = Math.max(i, st); c <= e; c++) G[r * win + (c - st)] += ub * w; }
      if (sp >= lo && sp < hi) { let e = n - 1; for (let j = i + 1; j < n; j++) if (K[j].h >= sp) { e = j; break; } const r = Math.floor((sp - lo) / rh); for (let c = Math.max(i, st); c <= e; c++) G[r * win + (c - st)] += us * w; }
    }
  }
  const hist = new Float32Array(rows); for (let r = 0; r < rows; r++) hist[r] = G[r * win + win - 1];
  const price = K[n - 1].c, pr = Math.floor((price - lo) / rh);
  const top = (from, to, step) => { let best = null; for (let r = from; r !== to; r += step) if (hist[r] > 0 && (!best || hist[r] > best.v)) best = { p: lo + (r + 0.5) * rh, v: hist[r] }; return best; };
  return (liqCache[id] = { key, win, st, lo, hi, rows, rh, G, hist, price, K: K.slice(st), up: top(Math.min(rows - 1, pr + 1), rows, 1), dn: top(Math.max(0, pr - 1), -1, -1), hasV });
}

// ---------- מפת חום: 9 נכסים על כמה טווחים ----------
export const HEAT_TF = [['שעה', 1], ['4 שעות', 4], ['יום', 24], ['שבוע', 120]];
export function heatGrid() {
  return ASSETS.map(a => {
    const s = market[a.id], K = s && s.k1h; if (!K || K.length < 30) return { a, cells: null };
    const p = K[K.length - 1].c, atr = s.rep1h ? s.rep1h.atr : null;
    return { a, cells: HEAT_TF.map(([lab, h]) => { const b = K[Math.max(0, K.length - 1 - h)].c, pct = (p - b) / b * 100; return { lab, pct, atrs: atr ? (p - b) / atr : null }; }) };
  });
}

// ---------- אזורי היצע וביקוש (זיהוי אוטומטי על נרות השעה) ----------
// אזור ביקוש: בסיס של 1 עד 4 נרות שקטים, ומיד אחריו תנועה חדה למעלה של יותר מ-1.5 ATR ב-1 עד 3 נרות.
// אזור היצע: אותו דבר כלפי מטה. גבול קרוב = גוף הנר הקיצוני בבסיס, גבול רחוק = הפתיל.
// אזור "טרי" = המחיר עוד לא חזר אליו. סגירה מעבר לגבול הרחוק = האזור נשבר ויורד מהמפה.
// זה זיהוי לפי כלל, הערכה ולא נתון מהבורסה.
const sdCache = {};
export function sdZones(id) {
  const s = market[id], K0 = s && s.k1h; if (!K0 || K0.length < 80) return null;
  const key = K0.length + ':' + K0[K0.length - 1].t + ':' + K0[K0.length - 1].c; if (sdCache[id] && sdCache[id].key === key) return sdCache[id];
  const K = K0.slice(-400), A = atrSeries(K), n = K.length, Z = [];
  const body = k => Math.abs(k.c - k.o), rng = k => k.h - k.l;
  for (let i = 16; i < n - 1; i++) {
    const a = A[i]; if (!a) continue;
    // תנועה חדה: 1 עד 3 נרות מ-i
    let best = null;
    for (let m = 1; m <= 3 && i + m - 1 < n; m++) { const mv = K[i + m - 1].c - K[i].o; if (Math.abs(mv) > 1.5 * a && (!best || Math.abs(mv) > Math.abs(best.mv))) best = { mv, m }; }
    if (!best || body(K[i]) < 0.6 * a) continue;
    // בסיס: נרות שקטים לפני
    let b0 = i - 1; while (b0 > i - 4 && b0 > 0 && body(K[b0 - 1]) < 0.5 * a && rng(K[b0 - 1]) < 1.2 * a) b0--;
    const base = K.slice(b0, i); if (!base.length || base.some(k => body(k) > 0.6 * a)) continue;
    const up = best.mv > 0;
    const prox = up ? Math.max(...base.map(k => Math.max(k.o, k.c))) : Math.min(...base.map(k => Math.min(k.o, k.c)));
    const dist = up ? Math.min(...base.map(k => k.l)) : Math.max(...base.map(k => k.h));
    if (Math.abs(prox - dist) > 2 * a) continue;
    // מה קרה אחר כך: נגיעות ושבירה
    let tests = 0, broken = false, inZ = false;
    for (let j = i + best.m; j < n; j++) {
      const k = K[j], touch = up ? k.l <= prox : k.h >= prox;
      if (up ? k.c < dist : k.c > dist) { broken = true; break; }
      if (touch && !inZ) { tests++; inZ = true; } else if (!touch) inZ = false;
    }
    if (broken) continue;
    Z.push({ type: up ? 'demand' : 'supply', lo: Math.min(prox, dist), hi: Math.max(prox, dist), prox, dist, i: b0, t: K[b0].t, str: Math.abs(best.mv) / a, tests });
    i += best.m;
  }
  const price = K[n - 1].c, atrNow = A[n - 1] || 1;
  // אזורים חופפים מאותו סוג: נשאר החזק
  const out = [];
  for (const z of Z.sort((p, q) => q.str - p.str)) if (!out.some(o => o.type === z.type && o.lo < z.hi && z.lo < o.hi)) out.push(z);
  out.forEach(z => { z.dAtr = (z.type === 'demand' ? price - z.prox : z.prox - price) / atrNow; z.fresh = z.tests === 0; });
  const rel = out.filter(z => z.dAtr > -0.5 && z.dAtr < 12).sort((p, q) => Math.abs(p.dAtr) - Math.abs(q.dAtr));
  return (sdCache[id] = { key, K, price, atr: atrNow, zones: rel.slice(0, 8), all: out.length, near: { demand: rel.find(z => z.type === 'demand') || null, supply: rel.find(z => z.type === 'supply') || null } });
}
