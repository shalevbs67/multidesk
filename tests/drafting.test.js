// בדיקות ל"שולחן שרטוט" (js/charts/drafting.js) ולעמוד הניסויים (js/workspace/experiments.js).
const test = require('node:test');
const assert = require('node:assert');
const { openApp, shutdown, goSector } = require('./helpers/page');

let app;
test.before(async () => { app = await openApp(); });
test.after(async () => { await app.close(); await shutdown(); });
const ev = (fn, arg) => app.page.evaluate(fn, arg);

test('רעש ידני דטרמיניסטי ובטווח', async () => {
  const r = await ev(() => ({ a: dtN(5, 3), b: dtN(5, 3), all: Array.from({ length: 500 }, (_, i) => dtN(i, 9)).every(v => v >= -1 && v <= 1), line: dtLine(0, 0, 10, 10, 4) === dtLine(0, 0, 10, 10, 4) }));
  assert.strictEqual(r.a, r.b); assert.ok(r.all); assert.ok(r.line);
});

test('בדפדפן: גרף שרטוט בחדר הניתוחים, דפים, הערות שוליים ומתג ניסוי', async () => {
  await goSector(app.page, 'agents');
  await ev(async () => { AG.view = 'live'; LV.a = 'XAUUSD'; await lvRun(); });
  await app.page.waitForSelector('.dt-desk', { timeout: 30000 });
  const r = await ev(() => ({ sheets: [...document.querySelectorAll('.dt-sheet')].map(g => g.dataset.k), notes: Object.keys(DT.notes).length, candles: document.querySelectorAll('.dt-candle').length }));
  assert.deepStrictEqual(r.sheets, ['scan', 'exit']);
  assert.strictEqual(r.candles, 90);
  assert.ok(r.notes > 90, 'לכל נר וקו יש הערת שוליים');
  // הערת שוליים בלחיצה על נר
  await app.page.click('.dt-candle >> nth=10');
  assert.match(await app.page.$eval('#dtNote', e => e.innerText), /פתיחה .* סגירה/);
  // מצב שרטוט כחול, הרמת דף ושקיפות נשמרים בהעדפות
  await ev(() => { dtMode('bp'); dtLift('scan'); dtOp('exit', 40, 1); });
  const p = await ev(() => ({ bp: document.querySelector('.dt-desk').classList.contains('dt-bp'), lifted: document.querySelector('.dt-sheet[data-k=scan]').classList.contains('dt-lifted'), pref: appData.dt }));
  assert.ok(p.bp && p.lifted);
  assert.strictEqual(p.pref.mode, 'bp'); assert.strictEqual(p.pref.sheets.exit.op, 40);
  await ev(() => { dtLift('scan'); dtMode('paper'); dtFocus(); dtFocus(); dtSave(); dtSave(); });
  // מתג הניסוי מחזיר את הגרף הקלאסי בלי לגעת בנתונים
  const before = await ev(() => JSON.stringify(appData.signals));
  await goSector(app.page, 'lab');
  await app.page.waitForSelector('#expRoot table');
  await ev(() => expToggle('drafting'));
  await goSector(app.page, 'agents');
  await ev(() => agRender());
  assert.strictEqual(await app.page.$$eval('.dt-desk', e => e.length), 0, 'במצב קלאסי אין שולחן שרטוט');
  assert.strictEqual(await ev(() => JSON.stringify(appData.signals)), before);
  assert.strictEqual(await ev(() => appData.expLog[0].on), 0);
  await ev(() => { expToggle('drafting'); agRender(); });
  assert.strictEqual(await app.page.$$eval('.dt-desk', e => e.length), 1);
  assert.deepStrictEqual(app.errors, [], app.errors.join('\n'));
});
