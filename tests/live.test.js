// ניהול עסקאות לייב (js/signals/live-trades.js): חישוב, מקור מחיר (WebSocket / חלופה), גיל הנתון, ונגיעה חיה ביומן.
const test = require('node:test');
const assert = require('node:assert');
const { openApp, shutdown, goSector } = require('./helpers/page');

test.after(shutdown);

test('ltMetrics: רווח/הפסד בנקודות ובאחוזים, R, מרחק לסטופ וליעדים, נגיעה', async () => {
  const { page, close } = await openApp();
  try {
    const r = await page.evaluate(() => {
      const L = { d: 1, e: 100, sl: 95, risk: 5, tp: [105, 110, 115] }, S = { d: -1, e: 100, sl: 105, risk: 5, tp: [95, 90, 85] };
      const pick = m => ({ pts: m.pts, pct: m.pct, R: m.R, toStop: m.toStop, toStopR: m.toStopR, tp: m.tp.map(t => [t.i, t.left, t.leftR, t.hit]), touch: m.touch });
      return { a: pick(ltMetrics(L, 106)), b: pick(ltMetrics(L, 94)), c: pick(ltMetrics(S, 92)) };
    });
    assert.deepStrictEqual(r.a, { pts: 6, pct: 6, R: 1.2, toStop: 11, toStopR: 2.2, tp: [[1, -1, -0.2, true], [2, 4, 0.8, false], [3, 9, 1.8, false]], touch: 'tp1' });
    assert.deepStrictEqual(r.b, { pts: -6, pct: -6, R: -1.2, toStop: -1, toStopR: -0.2, tp: [[1, 11, 2.2, false], [2, 16, 3.2, false], [3, 21, 4.2, false]], touch: 'sl' });
    assert.deepStrictEqual(r.c, { pts: 8, pct: 8, R: 1.6, toStop: 13, toStopR: 2.6, tp: [[1, -3, -0.6, true], [2, 2, 0.4, false], [3, 7, 1.4, false]], touch: 'tp1' });
  } finally { await close(); }
});

const OPEN = (asset, e, d) => ({ key: 'T|' + asset, id: 'T|' + asset, eng: 'DD', asset, tf: 'M5', d, t: Date.now() - 6e5, e, sl: e * (1 - d * 0.5), tp: [1, 2, 3].map(k => e * (1 + d * 0.5 * k)), rs: [1, 2, 3], risk: e * 0.5, score: 55, grade: 'B', st: 'open', stage: 0, R: 0, done: false, src: 'live', fams: [], bias: {}, log: [] });

test('בלי הודעות WebSocket: מחיר מבינאנס REST, "נתון בן X שניות" ומקור מוצגים', async () => {
  const { page, errors, close } = await openApp();
  try {
    await page.evaluate(o => { appData.signals.unshift(o); }, OPEN('BTCUSD', 1000, 1));
    await goSector(page, 'signals');
    await page.evaluate(() => ltTick());
    await page.waitForFunction(() => LT.px.BTCUSD, null, { timeout: 10000 });
    const r = await page.evaluate(() => ({ src: LT.px.BTCUSD.src, txt: document.getElementById('ltRoot').innerText }));
    assert.match(r.src, /Binance REST/);
    assert.match(r.txt, /עסקאות פתוחות · לייב/); assert.match(r.txt, /נתון בן \d+ שניות/); assert.match(r.txt, /Binance REST/);
    assert.match(r.txt, /R נוכחי/); assert.match(r.txt, /עד TP3/);
    assert.deepStrictEqual(errors, [], errors.join('\n'));
  } finally { await close(); }
});

test('הודעת WebSocket מעדכנת מחיר; נגיעה בסטופ נרשמת ביומן בלי לשנות סטטוס ובלי להזיז סטופ', async () => {
  const { page, errors, close } = await openApp();
  try {
    const now = await page.evaluate(() => Date.now());
    await page.routeWebSocket(/data-stream\.binance\.vision/, ws => { setTimeout(() => ws.send(JSON.stringify({ stream: 'ethusdt@miniTicker', data: { e: '24hrMiniTicker', E: now, s: 'ETHUSDT', c: '400' } })), 50); });
    await page.route(/ticker\/24hr\?symbol=ETHUSDT/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ lastPrice: '1000' }) }));
    await page.evaluate(o => { appData.signals.unshift(o); }, OPEN('ETHUSD', 1000, 1)); // סטופ 500, המחיר 400
    await goSector(page, 'signals');
    await page.evaluate(() => ltTick());
    await page.waitForFunction(() => LT.px.ETHUSD && LT.px.ETHUSD.ws, null, { timeout: 10000 });
    await page.evaluate(() => ltTick());
    const r = await page.evaluate(() => { const s = appData.signals.find(z => z.key === 'T|ETHUSD'); return { px: LT.px.ETHUSD, st: s.st, sl: s.sl, done: s.done, log: s.log.map(l => l.to), txt: document.getElementById('ltRoot').innerText }; });
    assert.strictEqual(r.px.p, 400); assert.strictEqual(r.px.src, 'Binance WebSocket');
    assert.deepStrictEqual([r.st, r.sl, r.done], ['open', 500, false]);
    assert.deepStrictEqual(r.log, ['touch_sl'], 'נגיעה נרשמת פעם אחת בלבד');
    assert.match(r.txt, /WebSocket מחובר/); assert.match(r.txt, /המחיר מעבר לסטופ/);
    assert.deepStrictEqual(errors, [], errors.join('\n'));
  } finally { await close(); }
});
