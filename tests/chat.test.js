// בדיקות לצ'אט הפנימי (js/app/chat.js): עונה מנתוני המערכת, "אין מקור" כשאין, בלי היסטוריה שמורה.
const test = require('node:test');
const assert = require('node:assert');
const { openApp, shutdown, goSector } = require('./helpers/page');

let app;
test.before(async () => { app = await openApp(); });
test.after(async () => { await app.close(); await shutdown(); });
const ev = (fn, arg) => app.page.evaluate(fn, arg);

test('זיהוי נכס מהשאלה', async () => {
  const r = await ev(() => ['נתח זהב', 'מה עם ביטקוין', 'eth', 'נאסד"ק', 'S&P', 'כסף', 'שלום'].map(cxAssetOf));
  assert.deepStrictEqual(r, ['XAUUSD', 'BTCUSD', 'ETHUSD', 'NAS100', 'US500', 'XAGUSD', null]);
});

test('שיחה: פתיחה, שאלות, שיחה חדשה בלי היסטוריה, ובלי שגיאות', async () => {
  await goSector(app.page, 'signals');
  await app.page.click('.cx-fab');
  assert.ok(await ev(() => document.getElementById('cxPanel').classList.contains('open')));
  for (const q of ['נתח זהב', 'אירועים קרובים', 'ביצועים', 'VIX', 'מה האיתותים בביטקוין', 'שולחן יומי', 'עסקאות פתוחות', 'משהו לא ברור בכלל']) {
    await app.page.fill('#cxIn', q); await app.page.press('#cxIn', 'Enter');
  }
  await app.page.waitForFunction(() => CX.msgs.filter(m => m.who === 'bot').length >= 9, null, { timeout: 20000 });
  const txt = await app.page.$eval('#cxLog', e => e.innerText);
  assert.match(txt, /זהב/);
  assert.match(txt, /לא הבנתי/);
  const brief = await ev(() => cxBrief());
  assert.match(brief, /נתונים מהמערכת/);
  // שיחה חדשה מוחקת את ההודעות מהזיכרון, ושום דבר לא נשמר
  await ev(() => cxOpen());
  assert.strictEqual(await ev(() => CX.msgs.length), 1);
  assert.doesNotMatch(await ev(() => localStorage.getItem('multiDeskV31') || ''), /cxLog|"CX"/);
  await ev(() => cxClose());
  assert.deepStrictEqual(app.errors, [], app.errors.join('\n'));
});
