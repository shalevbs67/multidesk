// חסימת רשת חיצונית בבדיקות, עם נתוני נרות סינתטיים ודטרמיניסטיים לבינאנס.
// כך הבדיקות לא תלויות באינטרנט, והמנוע מקבל נתונים אמיתיים בצורתם.

const STEP = { '1m': 6e4, '5m': 3e5, '15m': 9e5, '1h': 36e5, '4h': 144e5, '1d': 864e5 };

// מחולל פסאודו-אקראי קבוע (mulberry32) כדי שכל ריצה תקבל אותם נרות
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function hash(s) { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }

function basePrice(sym) {
  if (/BTC/.test(sym)) return 60000; if (/ETH/.test(sym)) return 3000; if (/XAU|PAXG/.test(sym)) return 2400;
  if (/XAG/.test(sym)) return 30; if (/EUR/.test(sym)) return 1.08; if (/SPY/.test(sym)) return 550; if (/QQQ/.test(sym)) return 480; return 100;
}

function klines(sym, interval, limit, now = Date.UTC(2026, 11, 11, 12)) {
  const step = STEP[interval] || 36e5, r = rng(hash(sym + interval)), out = [];
  let p = basePrice(sym), start = Math.floor(now / step) * step - (limit - 1) * step;
  for (let i = 0; i < limit; i++) {
    const t = start + i * step, drift = Math.sin(i / 37) * 0.004 + (r() - 0.5) * 0.012;
    const o = p, c = p * (1 + drift), h = Math.max(o, c) * (1 + r() * 0.004), l = Math.min(o, c) * (1 - r() * 0.004), v = 100 + r() * 900;
    out.push([t, o.toFixed(6), h.toFixed(6), l.toFixed(6), c.toFixed(6), v.toFixed(3), t + step - 1, (v * c).toFixed(2), 100, (v * (0.3 + r() * 0.4)).toFixed(3), '0', '0']);
    p = c;
  }
  return out;
}

function ticker(sym) {
  const k = klines(sym, '1h', 30), last = k[k.length - 1], first = k[0];
  const c = +last[4], o = +first[1];
  return { symbol: sym, lastPrice: String(c), priceChangePercent: String(((c - o) / o * 100).toFixed(2)), highPrice: String(c * 1.01), lowPrice: String(c * 0.99), volume: '1000', quoteVolume: String(1000 * c), openPrice: String(o) };
}

// מתקין ניתוב על הקונטקסט של Playwright. מחזיר רשימת בקשות חיצוניות שנחסמו (לצורך אבחון)
async function mockNetwork(context, localOrigin) {
  const blocked = [];
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === localOrigin) return route.continue();
    const json = body => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
    if (/binance/.test(url.host)) {
      const sym = url.searchParams.get('symbol') || 'BTCUSDT';
      if (url.pathname.endsWith('/klines')) return json(klines(sym, url.searchParams.get('interval') || '1h', Math.min(+url.searchParams.get('limit') || 500, 1500)));
      if (url.pathname.endsWith('/ticker/24hr')) return json(ticker(sym));
    }
    if (url.host === 'api.alternative.me') return json({ data: [{ value: '55', value_classification: 'Greed' }] });
    blocked.push(url.href);
    return route.abort();
  });
  return blocked;
}

module.exports = { mockNetwork, klines };
