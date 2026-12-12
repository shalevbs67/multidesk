// בדיקות עשן בדפדפן: האתר עולה, כל סקטור מוצג, ואין שגיאות JS.
// הרשת החיצונית חסומה ומוחלפת בנתונים סינתטיים (tests/helpers/mock-network.js).
const test = require('node:test');
const assert = require('node:assert');
const { openApp, shutdown, goSector, SECTORS, STORAGE_KEY } = require('./helpers/page');

test.after(shutdown);

const noErrors = (errors, where) => assert.deepStrictEqual(errors, [], `שגיאות JS ב${where}:\n` + errors.join('\n'));

let savedData = null; // הנתונים שנשמרו בביקור הראשון, לבדיקת משתמש חוזר

test('משתמש חדש: האתר עולה וכל הסקטורים מוצגים בלי שגיאות', async () => {
  const { page, errors, close } = await openApp();
  try {
    await page.waitForFunction(() => document.querySelectorAll('.nav-btn[data-sec]').length > 5, null, { timeout: 10000 });
    await page.waitForFunction(() => /מקור/.test(document.getElementById('anMeta')?.textContent || ''), null, { timeout: 20000 });
    for (const id of SECTORS) {
      await goSector(page, id);
      await page.waitForTimeout(300);
      const visible = await page.$eval('#sector-' + id, e => e.classList.contains('active') && e.innerText.trim().length);
      assert.ok(visible > 100, `הסקטור ${id} ריק או לא מוצג`);
      noErrors(errors, `סקטור ${id}`);
    }
    savedData = await page.evaluate(k => { saveData(); return localStorage.getItem(k); }, STORAGE_KEY);
  } finally { await close(); }
});

test('משתמש חוזר (עם נתונים שמורים): האתחול מסתיים והניתוח נטען', async () => {
  assert.ok(savedData, 'לא נשמרו נתונים בבדיקה הקודמת');
  const { page, errors, close } = await openApp({ storage: savedData });
  try {
    // בעבר האתחול קרס כאן (AG לפני הגדרה) והניתוח נשאר "טוען נתונים…"
    await page.waitForFunction(() => /מקור/.test(document.getElementById('anMeta')?.textContent || ''), null, { timeout: 20000 });
    const clock = await page.$eval('#clockChip', e => e.textContent).catch(() => '');
    assert.match(clock, /ישראל/, 'השעון לא הופעל: האתחול לא הסתיים');
    noErrors(errors, 'טעינה עם נתונים שמורים');
  } finally { await close(); }
});

test('אקדמיה: כל הטאבים נפתחים', async () => {
  const { page, errors, close } = await openApp();
  try {
    await goSector(page, 'academy');
    const tabs = await page.evaluate(() => ACT.map(t => t[0]));
    assert.ok(tabs.length >= 10);
    for (const t of tabs) {
      await page.evaluate(t => acGo(t), t);
      const len = await page.$eval('#academyBox', e => e.innerText.trim().length);
      assert.ok(len > 50, `טאב האקדמיה ${t} ריק`);
      noErrors(errors, `טאב אקדמיה ${t}`);
    }
  } finally { await close(); }
});

test('חדר ניתוחים AI: כל הטאבים נפתחים', async () => {
  const { page, errors, close } = await openApp();
  try {
    await goSector(page, 'agents');
    const views = await page.evaluate(() => AGV.map(v => v[0]));
    for (const v of views) {
      await page.evaluate(v => { AG.view = v; agRender(); }, v);
      noErrors(errors, `טאב ${v} בחדר הניתוחים`);
    }
  } finally { await close(); }
});

test('איתותים: המנוע מייצר רשימה וחלון איתות נפתח', async () => {
  const { page, errors, close } = await openApp();
  try {
    await goSector(page, 'signals');
    await page.waitForFunction(() => SIG[currentAsset] && SIG[currentAsset].tfs, null, { timeout: 30000 });
    const key = await page.evaluate(() => { const s = appData.signals[0]; return s && s.key; });
    if (key) {
      await page.evaluate(k => openSig(k), key);
      assert.ok(await page.$eval('#sigModal', e => e.classList.contains('open')), 'חלון האיתות לא נפתח');
    }
    noErrors(errors, 'סקטור האיתותים');
  } finally { await close(); }
});

test('מעבר בין נכסים עובד', async () => {
  const { page, errors, close } = await openApp();
  try {
    const assets = await page.evaluate(() => Object.keys(ASSET_PROFILES));
    for (const a of assets) {
      await page.evaluate(a => selectAsset(a), a);
      assert.strictEqual(await page.evaluate(() => currentAsset), a);
    }
    await page.waitForTimeout(1500);
    noErrors(errors, 'מעבר נכסים');
  } finally { await close(); }
});

test('פלטת פקודות נפתחת ב-Ctrl+K', async () => {
  const { page, errors, close } = await openApp();
  try {
    await page.keyboard.press('Control+k');
    await page.waitForSelector('#cmdK.open');
    await page.keyboard.type('זהב');
    assert.ok((await page.$$('#cmdL .cmd-r')).length > 0, 'אין תוצאות חיפוש');
    await page.keyboard.press('Escape');
    noErrors(errors, 'פלטת פקודות');
  } finally { await close(); }
});

test('מיגרציה v17: היסטוריית CEO נמחקת מהנתונים ומהארכיון, ושאר הנתונים לא נפגעים', async () => {
  const ceo = { key: 'BTCUSD|H1|1|1', asset: 'BTCUSD', tf: 'H1', d: 1, t: Date.UTC(2026, 11, 1), e: 100, sl: 95, tp: [105, 110, 115], score: 70, st: 'tp1', R: 1, done: true, eng: 'CEO', ceo: { x: 1 }, src: 'live' };
  const reg = { key: 'BTCUSD|H1|2|1', asset: 'BTCUSD', tf: 'H1', d: 1, t: Date.UTC(2026, 11, 2), e: 100, sl: 95, tp: [105, 110, 115], score: 70, st: 'sl', R: -1, done: true, src: 'live', fams: [] };
  const seed = JSON.stringify({ signals: [ceo, reg], analyses: [{ id: 1, note: 'יומן שרטוטים שלי' }], ceoOn: true });
  const { page, errors, close } = await openApp({ storage: seed });
  try {
    await page.waitForFunction(() => appData.mig17, null, { timeout: 15000 });
    // ארכיון ישן מגרסה 15, כמו שקיים בטאבלט: רשומת CEO וצילום מלא שכולל CEO
    const r = await page.evaluate(async ([ceo, reg]) => {
      await archPut('ceo-signals', 'איתותי CEO', [ceo]);
      await archPut('pre-v15-full', 'גיבוי מלא', { signals: [ceo, reg], analyses: [{ id: 1 }], ceoOn: true });
      delete appData.mig17; await archMigrateV17();
      return { keys: appData.signals.map(s => s.key), ceoOn: 'ceoOn' in appData, journal: appData.analyses.length,
        ceoRec: await archGet('ceo-signals'), full: await archGet('pre-v15-full') };
    }, [ceo, reg]);
    assert.ok(!r.keys.includes('BTCUSD|H1|1|1'), 'איתות CEO נשאר בנתונים');
    assert.ok(r.keys.includes('BTCUSD|H1|2|1'), 'איתות רגיל נמחק!');
    assert.strictEqual(r.ceoOn, false);
    assert.strictEqual(r.journal, 1, 'היומן נפגע');
    assert.strictEqual(r.ceoRec, undefined, 'רשומת ה-CEO בארכיון לא נמחקה');
    assert.deepStrictEqual(r.full.data.signals.map(s => s.key), ['BTCUSD|H1|2|1'], 'CEO נשאר בצילום המלא, או שהצילום נפגע');
    assert.strictEqual(r.full.data.analyses.length, 1);
    assert.deepStrictEqual(errors, [], errors.join('\n'));
  } finally { await close(); }
});

test('סקטור האיתותים: אין CEO ואין ועדה', async () => {
  const { page, errors, close } = await openApp();
  try {
    await goSector(page, 'signals');
    await page.waitForFunction(() => SIG[currentAsset] && SIG[currentAsset].tfs, null, { timeout: 30000 });
    const t = await page.$eval('#sigRoot', e => e.innerText);
    assert.ok(!/CEO/.test(t), 'נמצא CEO בסקטור האיתותים');
    assert.ok(!/הוועדה|ועדת הסקילים/.test(t), 'נמצאה הוועדה בסקטור האיתותים');
    assert.strictEqual(await page.$('#sigRoot .cmt-chip'), null);
    assert.deepStrictEqual(errors, [], errors.join('\n'));
  } finally { await close(); }
});
