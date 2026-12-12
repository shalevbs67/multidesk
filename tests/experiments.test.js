// ניסויי סידור המסך (js/workspace/exp-layout.js): כל ניסוי נבדק כבוי (אפס שינוי) ודלוק, וסתירה בין ניסויים.
const test = require('node:test');
const assert = require('node:assert');
const { openApp, shutdown, goSector, SECTORS } = require('./helpers/page');

test.after(shutdown);
const ALL = ['exp1', 'exp2', 'exp3', 'exp10', 'exp12', 'exp14', 'exp15'];
const SAMPLE = { key: 'X|t', asset: 'BTCUSD', tf: 'H1', d: 1, t: Date.UTC(2026, 11, 11, 9), e: 1000, sl: 980, tp: [1030, 1050, 1080], rs: [1.5, 2.5, 4], score: 70, grade: 'B', st: 'open', nf: 3, fam: 2, R: 0, log: [{ t: Date.UTC(2026, 11, 11, 9), to: 'open', by: 'בדיקה' }] };

test('כל המתגים כבויים (ברירת מחדל): אין שום סימן לניסויים במסכים', async () => {
  const { page, errors, close } = await openApp();
  try {
    for (const s of ['home', 'signals', 'analysis', 'academy', 'agents']) await goSector(page, s);
    const r = await page.evaluate(s => ({
      cls: ['exp1', 'exp2', 'exp3', 'exp10', 'exp12', 'exp14', 'exp15', 'focus'].filter(c => document.body.classList.contains(c)),
      els: ['#exp10Row', '#exp15Btn', '.exp1-card', '.exp3-x', '.exp12-sec'].filter(q => document.querySelector(q)),
      tabs: [...document.querySelectorAll('.ac-tabs button')].map(b => b.textContent).filter(t => t.includes('הכול במקום אחד')).length,
      card: sigCard(s).includes('exp3-x')
    }), SAMPLE);
    assert.deepStrictEqual(r, { cls: [], els: [], tabs: 0, card: false });
    assert.deepStrictEqual(errors, []);
  } finally { await close(); }
});

test('כל ניסוי לבד: דלוק משנה את המסך שלו, וכיבוי מחזיר בדיוק למצב הקודם', async () => {
  const { page, errors, close } = await openApp();
  try {
    const on = (k, v) => page.evaluate(([k, v]) => setFlag(k, v), [k, v]);
    // 1: דף הבית מציג רק את שני הכרטיסים
    await goSector(page, 'home');
    await page.evaluate(() => homeLoad()); await page.waitForTimeout(1500);   // הבית טוען כרטיסים ברקע: מחכים שיתייצב
    const before1 = await page.evaluate(() => { homePaint(); return [...$('homeRoot').children].map(e => e.className).join('|'); });
    await on('exp1', true); await page.evaluate(() => homePaint());
    const r1 = await page.evaluate(() => ({ card: !!document.querySelector('#homeRoot .exp1-card'), heroHidden: getComputedStyle(document.querySelector('#homeRoot .hero')).display === 'none', txt: document.querySelector('.exp1-card').textContent }));
    assert.ok(r1.card && r1.heroHidden && /מה מצב השוק/.test(r1.txt) && /מה מצבי/.test(r1.txt));
    await on('exp1', false); await page.evaluate(() => homePaint());
    assert.strictEqual(await page.evaluate(() => [...$('homeRoot').children].map(e => e.className).join('|')), before1);
    // 2: כרטיס עם כותרת מציג רק את הכותרת, הקשה פותחת
    await goSector(page, 'exp');
    await on('exp2', true);
    const r2 = await page.evaluate(() => {
      const c = document.createElement('div'); c.className = 'card'; c.id = 'xpT'; c.innerHTML = '<div class="card-header"><h3>בדיקה</h3></div><p id="xpB">גוף</p>'; $('sector-exp').appendChild(c);
      const hid = getComputedStyle($('xpB')).display === 'none'; c.querySelector('.card-header').click(); const shown = getComputedStyle($('xpB')).display !== 'none';
      c.remove(); return [hid, shown];
    });
    assert.deepStrictEqual(r2, [true, true]);
    await on('exp2', false);
    assert.strictEqual(await page.evaluate(() => document.body.classList.contains('exp2')), false);
    // 3: כרטיס איתות אחד עם TP2, מרחק לסטופ, יומן ובדיקות SMC
    await on('exp3', true);
    const c3 = await page.evaluate(s => sigCard(s), SAMPLE);
    assert.ok(c3.includes('exp3-x') && c3.includes('TP2 (2.5R)') && c3.includes('מרחק לסטופ') && c3.includes('יומן:'));
    await on('exp3', false);
    assert.ok(!(await page.evaluate(s => sigCard(s), SAMPLE)).includes('exp3-x'));
    // 10: שורת גרפונים לכל הנכסים בסקטור הגרף
    await on('exp10', true); await goSector(page, 'analysis');
    const n10 = await page.evaluate(() => [document.querySelectorAll('#exp10Row .exp10-t').length, Object.keys(ASSET_PROFILES).length, document.querySelector('#exp10Row .exp10-t.on b').textContent === ASSET_PROFILES[currentAsset].short]);
    assert.strictEqual(n10[0], n10[1]); assert.ok(n10[2]);
    await on('exp10', false);
    assert.strictEqual(await page.evaluate(() => !!$('exp10Row')), false);
    // 12: לשונית אחת עם שיעורים, מילון ומשחק שחזור
    await on('exp12', true); await goSector(page, 'academy');
    await page.evaluate(() => acGo('one'));
    const r12 = await page.evaluate(() => ({ secs: [...document.querySelectorAll('.exp12-sec h2')].map(h => h.textContent), gloss: !!document.querySelector('#acSec-gloss #glQ'), oneBody: document.querySelectorAll('#acBody').length }));
    assert.deepStrictEqual(r12, { secs: ['שיעורים', 'מילון', 'משחק שחזור עסקה'], gloss: true, oneBody: 1 });
    await on('exp12', false); await page.evaluate(() => renderAcademy());
    assert.strictEqual(await page.evaluate(() => AC.tab), 'home');
    // 14: צבע דקורטיבי הופך לניטרלי
    await goSector(page, 'signals');
    const col = () => page.evaluate(() => { const b = document.createElement('span'); b.className = 'badge b-pu'; document.body.appendChild(b); const c = getComputedStyle(b).backgroundColor; b.remove(); return c; });
    const c0 = await col(); await on('exp14', true); const c1 = await col(); await on('exp14', false); const c2 = await col();
    assert.notStrictEqual(c0, c1); assert.strictEqual(c0, c2);
    // 15: כפתור מצב פוקוס, ובמצב פוקוס פרטים משניים מוסתרים
    await on('exp15', true);
    await page.click('#exp15Btn');
    const r15 = await page.evaluate(() => [document.body.classList.contains('focus'), getComputedStyle($('tickerTape')).display, appData.flags.focusMode]);
    assert.deepStrictEqual(r15, [true, 'none', true]);
    await on('exp15', false);
    const r15b = await page.evaluate(() => [document.body.classList.contains('focus'), !!$('exp15Btn'), getComputedStyle($('tickerTape')).display !== 'none']);
    assert.deepStrictEqual(r15b, [false, false, true]);
    assert.deepStrictEqual(errors, []);
  } finally { await close(); }
});

test('סתירה: כששני ניסויים סותרים דולקים, רק הנמוך פעיל ודף הניסויים מציג הערה', async () => {
  const { page, errors, close } = await openApp();
  try {
    await goSector(page, 'exp');
    await page.evaluate(() => { setFlag('exp2', true); setFlag('exp15', true); });
    const r = await page.evaluate(() => ({ e2: flagOn('exp2'), e15: flagOn('exp15'), btn: !!$('exp15Btn'), note: $('expRoot').textContent.includes('ניסויים 2 ו-15 סותרים') }));
    assert.deepStrictEqual(r, { e2: true, e15: false, btn: false, note: true });
    assert.deepStrictEqual(errors, []);
  } finally { await close(); }
});

test('כל הניסויים דלוקים: כל סקטור נפתח בלי שגיאות JS', async () => {
  const flags = Object.fromEntries(ALL.map(k => [k, true]));
  const { page, errors, close } = await openApp({ storage: JSON.stringify({ flags }) });
  try {
    for (const s of SECTORS) { await goSector(page, s); await page.waitForTimeout(150); }
    await page.evaluate(() => { switchSector('academy', null); acGo('one'); });
    assert.deepStrictEqual(errors, []);
  } finally { await close(); }
});
