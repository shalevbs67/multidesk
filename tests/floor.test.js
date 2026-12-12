// בדיקות ל"הזירה" (js/committee/floor*.js): העולם, הדמויות, הלולאה, ומתג הניסוי.
const test = require('node:test');
const assert = require('node:assert');
const { openApp, shutdown, goSector } = require('./helpers/page');

let app;
test.before(async () => { app = await openApp(); });
test.after(async () => { await app.close(); await shutdown(); });
const ev = (fn, arg) => app.page.evaluate(fn, arg);

test('העולם: 6 תחנות, 6 דמויות שזזות, לחיצה פותחת הסבר', async () => {
  await goSector(app.page, 'agents');
  await ev(() => { AG.view = 'floor'; agRender(); });
  await app.page.waitForSelector('#flCv');
  const a = await ev(() => FL.ag.map(g => [g.x, g.y]));
  assert.strictEqual(a.length, 6);
  assert.strictEqual(await ev(() => FL_ST.length), 6);
  await app.page.waitForTimeout(1500);
  const b = await ev(() => FL.ag.map(g => [g.x, g.y]));
  assert.ok(b.some((p, i) => Math.hypot(p[0] - a[i][0], p[1] - a[i][1]) > 0.05), 'לפחות דמות אחת זזה');
  await ev(() => flSelect('ag', 'risk'));
  assert.match(await app.page.$eval('#flSide', e => e.innerText), /מנהל הסיכונים/);
  // לחיצה אמיתית על תחנה בקנבס
  await ev(() => flUnfocus());
  await app.page.waitForTimeout(600);
  const pt = await ev(() => { const V = flView(0), st = FL_ST.find(s => s.id === 'tm'), s = V.p(st.x + 1, st.y + .8, 1.2), r = FL.cv.getBoundingClientRect(), k = flScale() * FL.cam.z; return [r.left + (s[0] - FL.cam.x) * k, r.top + (s[1] - FL.cam.y) * k]; });
  await app.page.mouse.click(pt[0], pt[1]);
  assert.match(await app.page.$eval('#flSide', e => e.innerText), /מכונאי הזמן/);
  assert.deepStrictEqual(app.errors, []);
});

test('חסוך סוללה: תמונה סטטית, הלולאה נעצרת', async () => {
  await ev(() => { flCfg().save = 1; agRender(); });
  await app.page.waitForTimeout(400);
  const a = await ev(() => FL.ag.map(g => g.x).join());
  await app.page.waitForTimeout(800);
  assert.strictEqual(await ev(() => FL.ag.map(g => g.x).join()), a);
  assert.strictEqual(await ev(() => FL.raf), 0);
  await ev(() => { flCfg().save = 0; agRender(); });
});

test('מתג ניסוי: כיבוי מסתיר את הלשונית', async () => {
  await ev(() => expToggle('floor'));
  assert.ok(!(await app.page.$('#flCv')));
  assert.ok(!(await ev(() => agTabs().includes('הזירה'))));
  await ev(() => expToggle('floor'));
  assert.ok(await ev(() => agTabs().includes('הזירה')));
});
