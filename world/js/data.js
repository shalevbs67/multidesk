// נתוני שוק למתחם: נרות 5 דק' ושעה לתשעת הנכסים, מחיר חי, וניתוח הבוקר (analyses.json).
// שרשרת מקורות לכל נכס. אין מקור = "אין מקור" (לא ממציאים מחיר). כל מקור מסומן בשמו.
import { aggregate, analyze, last } from './ta.js';

export const ASSETS = [
  { id: 'XAU', name: 'זהב', en: 'XAU/USD', color: '#d9b45a', key: 'XAUUSD', file: 'GC_F', src: [['fut', 'XAUUSDT', 'Binance XAUUSDT'], ['spot', 'PAXGUSDT', 'PAXG, קירוב']] },
  { id: 'XAG', name: 'כסף', en: 'XAG/USD', color: '#b9c2cc', key: 'XAGUSD', file: 'SI_F', src: [['fut', 'XAGUSDT', 'Binance XAGUSDT']] },
  { id: 'BTC', name: 'ביטקוין', en: 'BTC/USD', color: '#e09a45', key: 'BTCUSDT', file: 'BTC_USD', src: [['spot', 'BTCUSDT', 'Binance BTCUSDT'], ['bybit', 'BTCUSDT', 'Bybit']] },
  { id: 'ETH', name: 'את׳ריום', en: 'ETH/USD', color: '#8f9bd6', key: 'ETHUSDT', file: 'ETH_USD', src: [['spot', 'ETHUSDT', 'Binance ETHUSDT'], ['bybit', 'ETHUSDT', 'Bybit']] },
  { id: 'NQ', name: 'נאסד״ק 100', en: 'NQ100', color: '#5fb3c0', key: 'NAS100', file: '_NDX', src: [['yahoo', '^NDX', 'Yahoo, פרוקסי ציבורי']] },
  { id: 'SPX', name: 'S&P 500', en: 'SPX', color: '#7fae86', key: 'US500', file: '_GSPC', src: [['yahoo', '^GSPC', 'Yahoo, פרוקסי ציבורי']] },
  { id: 'OIL', name: 'נפט WTI', en: 'USOIL', color: '#a38f86', key: 'USOIL', file: 'CL_F', src: [['yahoo', 'CL=F', 'Yahoo חוזה WTI, פרוקסי ציבורי']] },
  { id: 'EUR', name: 'יורו/דולר', en: 'EUR/USD', color: '#7aa6cc', key: 'EURUSD', file: 'EURUSD_X', src: [['spot', 'EURUSDT', 'Binance EURUSDT, קירוב: USDT≈דולר'], ['yahoo', 'EURUSD=X', 'Yahoo, פרוקסי ציבורי']] },
  { id: 'ILS', name: 'דולר/שקל', en: 'USD/ILS', color: '#93b4cf', key: 'USDILS', file: 'ILS_X', src: [['yahoo', 'ILS=X', 'Yahoo, פרוקסי ציבורי']] },
];
export const byId = id => ASSETS.find(a => a.id === id);

const state = {};              // id -> {k5,k1h,src,live,price,chg,rep5,rep1h,updated,err}
export const market = state;
export let morning = null;     // analyses.json
// טקסטים מניתוח הבוקר מוצגים בהודעות הסוכנים: בלי סוגריים מיותרים. רק העתק בזיכרון, הקובץ לא משתנה
const unparenDeep = v => typeof v === 'string' ? v.replace(/\s*\(([^)]*)\)/g, ' $1') : Array.isArray(v) ? v.map(unparenDeep) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, unparenDeep(x)])) : v;
const listeners = new Set();
export const onMarket = f => listeners.add(f);
const emit = id => listeners.forEach(f => { try { f(id); } catch (e) { console.error(e); } });

const TIMEOUT = 7000;
async function getJSON(url) {
  const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), TIMEOUT);
  try { const r = await fetch(url, { signal: ctl.signal, cache: 'no-store' }); if (!r.ok) throw new Error(r.status); return await r.json(); }
  finally { clearTimeout(to); }
}
const bin = x => ({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[5] });

async function fetchSrc([api, sym], iv, limit) {
  if (api === 'spot') return (await getJSON(`https://api.binance.com/api/v3/klines?symbol=${sym}&interval=${iv}&limit=${limit}`)).map(bin);
  if (api === 'fut') return (await getJSON(`https://fapi.binance.com/fapi/v1/klines?symbol=${sym}&interval=${iv}&limit=${limit}`)).map(bin);
  if (api === 'bybit') {
    const j = await getJSON(`https://api.bybit.com/v5/market/kline?category=spot&symbol=${sym}&interval=${iv === '1h' ? 60 : 5}&limit=${Math.min(limit, 1000)}`);
    return j.result.list.map(x => ({ t: +x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[5] })).reverse();
  }
  if (api === 'yahoo') {
    const u = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=${iv === '1h' ? '60m' : '5m'}&range=${iv === '1h' ? '60d' : '5d'}`;
    const j = await getJSON('https://corsproxy.io/?' + encodeURIComponent(u)), r = j.chart.result[0], q = r.indicators.quote[0];
    return r.timestamp.map((t, i) => ({ t: t * 1000, o: q.open[i], h: q.high[i], l: q.low[i], c: q.close[i], v: q.volume[i] || 0 })).filter(x => x.c != null && x.h != null);
  }
  throw new Error('no api');
}

async function fromFile(a) {
  const j = await getJSON(`../data/market/${a.file}.json?ts=${Math.floor(Date.now() / 6e4)}`);
  const k = j.t.map((t, i) => ({ t, o: j.o[i], h: j.h[i], l: j.l[i], c: j.c[i], v: j.v[i] || 0 })).filter(x => x.c != null);
  return { k5: k, at: j.at };
}

async function loadAsset(a) {
  const s = state[a.id] = state[a.id] || { id: a.id };
  for (const src of a.src) {
    try {
      const [k1h, k5] = await Promise.all([fetchSrc(src, '1h', 500), fetchSrc(src, '5m', 288)]);
      if (k1h.length > 50 && k5.length > 30) { Object.assign(s, { k1h, k5, src: src[2], live: true, err: null }); break; }
    } catch (e) { s.err = src[2] + ': ' + (e.message || 'נכשל'); }
  }
  if (!s.live) {
    try {
      const f = await fromFile(a);
      Object.assign(s, { k5: f.k5.slice(-600), k1h: aggregate(f.k5, 36e5), src: 'קובץ Yahoo באתר (GitHub Actions, באיחור)', live: false, fileAt: f.at });
    } catch (e) { s.src = 'אין מקור'; }
  }
  recompute(a.id);
}

function recompute(id) {
  const s = state[id];
  if (!s || !s.k5) { emit(id); return; }
  s.price = last(s.k5).c;
  const dayAgo = s.k5.find(x => x.t >= last(s.k5).t - 864e5) || s.k5[0];
  s.chg = (s.price - dayAgo.c) / dayAgo.c * 100;
  s.rep5 = analyze(s.k5);
  s.rep1h = analyze(s.k1h);
  s.rep4h = analyze(aggregate(s.k1h, 4 * 36e5));
  s.updated = Date.now();
  emit(id);
}

// מחיר חי: מעדכן את הנר האחרון (רק לנכסים עם מקור חי)
async function tick(a) {
  const s = state[a.id];
  if (!s || !s.live) return;
  try {
    const src = a.src.find(x => x[2] === s.src) || a.src[0];
    const k = await fetchSrc(src, '5m', 3);
    for (const x of k) { const i = s.k5.findIndex(y => y.t === x.t); if (i >= 0) s.k5[i] = x; else if (x.t > last(s.k5).t) s.k5.push(x); }
    const h = last(s.k1h), lx = last(k), hb = Math.floor(lx.t / 36e5) * 36e5;
    if (h.t === hb) { h.h = Math.max(h.h, lx.h); h.l = Math.min(h.l, lx.l); h.c = lx.c; } else if (hb > h.t) s.k1h.push({ t: hb, o: lx.o, h: lx.h, l: lx.l, c: lx.c, v: lx.v });
    recompute(a.id);
  } catch (e) { /* שקט: המחיר האחרון נשאר, והתצוגה מציינת את זמן העדכון */ }
}

export async function loadMorning() {
  try { morning = unparenDeep(await getJSON('../analyses.json?ts=' + Math.floor(Date.now() / 6e4))); } catch (e) { morning = null; }
  return morning;
}

export async function loadAll() {
  await Promise.all([loadMorning(), ...ASSETS.map(loadAsset)]);
}
let ti = 0;
export function tickNext() { const a = ASSETS[ti++ % ASSETS.length]; return tick(a); }
export function reloadAsset(id) { const a = byId(id); state[id] = { id }; return loadAsset(a); }

// ---------- מצב שחזור: מחזירים נכס לנקודה בעבר. הסוכנים רואים רק את מה שהיה ידוע אז ----------
const saved = {};
export const realOf = id => saved[id] || state[id];
export function setReplay(id, idx) {
  const s = saved[id] || state[id]; if (!s || !s.k1h || idx < 120 || idx >= s.k1h.length) return null;
  saved[id] = s;
  const k1h = s.k1h.slice(0, idx + 1), r = analyze(k1h);
  state[id] = { id, k1h, k5: k1h.slice(-288), src: 'שחזור · ' + s.src, live: false, replay: k1h[idx].t, replayIdx: idx, hist: true, price: k1h[idx].c, chg: (k1h[idx].c - k1h[Math.max(0, idx - 24)].c) / k1h[Math.max(0, idx - 24)].c * 100, rep1h: r, rep5: r, rep4h: analyze(aggregate(k1h, 4 * 36e5)), updated: Date.now() };
  emit(id); return state[id];
}
export function exitReplay(id) { if (saved[id]) { state[id] = saved[id]; delete saved[id]; emit(id); } }
export const inReplay = id => !!saved[id];
