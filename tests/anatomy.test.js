// בדיקות ל"אנטומיה" (js/committee/anatomy.js): עץ מנתוני אמת, ג׳נגה שמחשבת מחדש עם cmtCore, ומתג ניסוי.
const test = require('node:test');
const assert = require('node:assert');
const { openApp, shutdown, goSector } = require('./helpers/page');

let app;
test.before(async () => { app = await openApp(); });
test.after(async () => { await app.close(); await shutdown(); });
const ev = (fn, arg) => app.page.evaluate(fn, arg);

test('בלי תרחיש: "אין מקור" ולא מצייר', async () => {
  await goSector(app.page, 'agents');
  await ev(() => { LV.res = {}; AG.view = 'anat'; agRender(); });
  assert.match(await app.page.$eval('.anx-root', e => e.innerText), /אין מקור/);
  assert.strictEqual(await app.page.$$eval('.anx-slab', e => e.length), 0);
});

test('עץ התרחיש, פירוק עד נתון גולמי, וג׳נגה אמיתית', async () => {
  await ev(async () => { LV.a = 'XAUUSD'; await lvRun(); });
  await app.page.waitForSelector('#anxStage .anx-core');
  const r = await ev(() => {
    const R = LV.res.XAUUSD, s = R.SC[0], T = ANX.tree;
    const same = cmtCore(s.Pin, R.ctx, Object.assign({}, R.cmOpt, { at: s.P.t })).score === s.P.score;
    const factors = T.children.flatMap(m => m.children);
    return { same, rounds: T.children.map(m => m.name), nF: factors.length, nR: s.P.R.length, sumW: T.children.reduce((a, m) => a + m.w, 0), allW: s.P.R.reduce((a, x) => a + x.w, 0),
      deep: factors.every(f => f.children[0].proof && f.children[0].children[0].raw), slabs: document.querySelectorAll('.anx-slab').length };
  });
  assert.ok(r.same, 'הרצה חוזרת של cmtCore בלי שליפה נותנת אותו ציון');
  assert.deepStrictEqual(r.rounds, ['טכני', 'מאקרו ואירועים', 'תרחישי הבוקר', 'סיכון וגיאומטריה']);
  assert.strictEqual(r.nF, r.nR, 'כל גורם של cmtCore מופיע פעם אחת');
  assert.strictEqual(r.sumW, r.allW);
  assert.ok(r.deep, 'לכל גורם יש חישוב ונתון גולמי');
  assert.strictEqual(r.slabs, 5, 'גוף + 4 מודולים');
  // ירידה ברמות דרך לחיצות: בחירה ואז פירוק
  const f = await ev(() => { const F = ANX.tree.children.flatMap(m => m.children).sort((a, b) => Math.abs(b.w) - Math.abs(a.w))[0]; return { rd: ANX.tree.children.find(m => m.children.includes(F)).id, id: F.id, k: F.key, w: F.w }; });
  await ev(f => { anxDrill(f.rd); anxDrill(f.id); anxDrill('p' + f.k); }, f);
  assert.match(await app.page.$eval('.anx-core', e => e.innerText), /נוסחה/);
  assert.ok(await app.page.$('.anx-core .anx-mini'), 'מיני-גרף בהוכחה');
  await ev(f => anxDrill('r' + f.k), f);
  assert.ok(await app.page.$('.anx-core .anx-raw table'));
  assert.match(await app.page.$eval('.anx-crumbs', e => e.innerText), /תרחיש.*›.*›.*חישוב.*›.*נתון גולמי/s);
  // ג׳נגה: שליפה מחשבת מחדש = 50 + סכום שאר הגורמים
  await ev(() => anxGo(0));
  const j = await ev(f => { anxPull(f.k); const R = LV.res.XAUUSD, s = R.SC[0], a = anxRecalc(R, 0);
    return { a: a.score, exp: Math.max(0, Math.min(100, Math.round(50 + s.P.R.filter(x => x.k !== f.k).reduce((p, x) => p + x.w, 0)))), still: a.R.some(x => x.k === f.k), box: !!document.querySelector('.anx-jenga') }; }, f);
  assert.ok(Math.abs(j.a - j.exp) <= 1, `ציון אחרי שליפה ${j.a}, צפוי ${j.exp}`);
  assert.ok(!j.still && j.box);
  await ev(f => anxPull(f.k), f);
  assert.strictEqual(await app.page.$$eval('.anx-jenga', e => e.length), 0, 'הדק חזרה מבטל את הג׳נגה');
  // פירוק, מצב כהה, חסוך סוללה, הקראה כבויה כברירת מחדל
  await ev(() => { anxEx(0.2); anxPrefT('dark'); anxPrefT('save'); });
  assert.ok(await ev(() => document.querySelector('.anx-root').classList.contains('anx-dark') && document.querySelector('.anx-root').classList.contains('anx-still')));
  assert.ok(!(await ev(() => !!appData.anx.speak)));
  await ev(() => { anxPrefT('dark'); anxPrefT('save'); });
  assert.deepStrictEqual(app.errors, [], app.errors.join('\n'));
});

test('מתג ניסוי מסתיר את הלשונית', async () => {
  await ev(() => { expToggle('anatomy'); agRender(); });
  assert.doesNotMatch(await app.page.$eval('#agRoot', e => e.innerText), /🧩 אנטומיה/);
  assert.strictEqual(await ev(() => AG.view), 'live');
  await ev(() => { expToggle('anatomy'); agRender(); });
  assert.match(await app.page.$eval('#agRoot', e => e.innerText), /🧩 אנטומיה/);
  assert.deepStrictEqual(app.errors, [], app.errors.join('\n'));
});
