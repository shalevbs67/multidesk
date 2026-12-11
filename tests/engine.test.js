// בדיקות למנוע החישובים (אינדיקטורים, אסטרטגיות, בדיקת עבר), מורצות בתוך הדף.
const test = require('node:test');
const assert = require('node:assert');
const { openApp, shutdown } = require('./helpers/page');
const { klines } = require('./helpers/mock-network');

let app;
test.before(async () => { app = await openApp(); });
test.after(async () => { await app.close(); await shutdown(); });

const ev = (fn, arg) => app.page.evaluate(fn, arg);
const close = (a, b, eps = 1e-9) => Math.abs(a - b) < eps;

test('esc מנטרל HTML', async () => {
  assert.strictEqual(await ev(() => esc('<b a="1">&\'')), '&lt;b a=&quot;1&quot;&gt;&amp;&#39;');
});

test('ממוצעים: SMA ו-EMA', async () => {
  const r = await ev(() => ({ s: sma([1, 2, 3, 4, 5], 3), e: ema([1, 2, 3], 3) }));
  assert.ok(Number.isNaN(r.s[0]) || r.s[0] === null);
  assert.deepStrictEqual(r.s.slice(2), [2, 3, 4]);
  // EMA עם k=0.5 שמתחיל מהערך הראשון: 1, 1.5, 2.25
  assert.ok(close(r.e[1], 1.5) && close(r.e[2], 2.25), JSON.stringify(r.e));
});

test('RSI: עלייה רציפה = 100, ירידה רציפה = 0', async () => {
  const r = await ev(() => { const up = Array.from({ length: 40 }, (_, i) => 100 + i), dn = up.slice().reverse(); return [rsiA(up, 14).at(-1), rsiA(dn, 14).at(-1)]; });
  assert.ok(close(r[0], 100), 'RSI עולה ' + r[0]);
  assert.ok(close(r[1], 0), 'RSI יורד ' + r[1]);
});

test('קטלוג האסטרטגיות מכיל 200+ וריאציות עם משפחה וקטגוריה', async () => {
  const r = await ev(() => ({ n: STR.length, bad: STR.filter(s => typeof s.f !== 'function' || !FAMD[s.fam]).length }));
  assert.ok(r.n >= 200, 'נמצאו רק ' + r.n);
  assert.strictEqual(r.bad, 0);
});

test('בדיקת עבר רצה על כל האסטרטגיות ומוצאת כניסות', async () => {
  const raw = klines('BTCUSDT', '1h', 600).map(k => ({ t: k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5], tc: k[6], tb: +k[9] }));
  const r = await ev(raw => {
    const X = mkX(raw, 'H1');
    const res = backtest(X);
    return { n: X.n, fires: (res.fires || []).length };
  }, raw);
  assert.strictEqual(r.n, 600);
  assert.ok(r.fires > 0, 'אף אסטרטגיה לא ירתה על 600 נרות');
});

test('ניתוח אוטומטי של נכס מחזיר מגמה, רמות ופיבונאצ׳י', async () => {
  const raw = klines('XAUUSDT', '4h', 400).map(k => ({ t: k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5] }));
  const r = await ev(raw => { const a = analyze(raw); return { price: a.price, trend: a.trend, rsi: a.rsi, fib: a.fib.lv.length, res: a.res.length + a.sup.length }; }, raw);
  assert.ok(r.price > 0 && r.rsi >= 0 && r.rsi <= 100);
  assert.ok(['עולה', 'יורד', 'דשדוש'].includes(r.trend));
  assert.strictEqual(r.fib, 3);
});
