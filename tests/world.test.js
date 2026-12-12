// המתחם התלת-ממדי (world/): עולה בדפדפן, כל הסוכנים והמסכים נפתחים, דיון מלא מגיע להצבעה ולסיכום.
// הרשת החיצונית חסומה ומוחלפת בנתונים סינתטיים (tests/helpers/mock-network.js).
const test = require('node:test');
const assert = require('node:assert');
const { openApp, shutdown } = require('./helpers/page');

test.after(shutdown);
const noErrors = (errors, where) => assert.deepStrictEqual(errors.filter(e => !/WebGL|GL Driver|GPU stall/.test(e)), [], `שגיאות JS ב${where}:\n` + errors.join('\n'));

async function openWorld() {
  const app = await openApp({ query: 'world/index.html' });
  await app.page.evaluate(() => { localStorage.setItem('mdw.q', 'low'); localStorage.setItem('mdw.seenHelp', '1'); });
  await app.page.reload({ waitUntil: 'load' });
  await app.page.waitForFunction(() => window.__world && window.__world.ready, null, { timeout: 60000 });
  return app;
}

test('המתחם עולה: נתונים לששת הנכסים, 11 סוכנים, מסכים ולוחות, בלי שגיאות', async () => {
  const { page, errors, close } = await openWorld();
  try {
    const info = await page.evaluate(() => { const w = window.__world; return { assets: Object.values(w.market).map(s => [s.id, s.src, !!s.rep1h]), agents: w.W.agents.length, surfaces: w.W.surfaces.length, errs: w.errors }; });
    assert.strictEqual(info.assets.length, 6);
    for (const [id, src, ok] of info.assets) { assert.ok(ok, `אין ניתוח ל-${id} (${src})`); assert.notStrictEqual(src, 'אין מקור', id); }
    assert.strictEqual(info.agents, 11);
    assert.ok(info.surfaces >= 20, 'מעט מדי מסכים: ' + info.surfaces);
    assert.deepStrictEqual(info.errs, []);
    noErrors(errors, 'טעינת המתחם');
  } finally { await close(); }
});

test('כל מחשב של סוכן, כל מסך וכל לוח נפתחים', async () => {
  const { page, errors, close } = await openWorld();
  try {
    const res = await page.evaluate(() => {
      const w = window.__world, out = [];
      for (const r of w.W.agents) { w.ui.agent(r.ag.id); out.push([r.ag.id, document.querySelector('#pbody .stance b').textContent.length]); }
      for (const [id, sf] of Object.entries(w.W.byKind)) { w.ui.surface(sf); out.push([id, document.querySelector('#sfCv') ? 1 : 0]); }
      w.ui.table(); out.push(['table', document.querySelectorAll('#pbody .who input').length]);
      w.ui.help(); w.ui.close();
      return { out, errs: w.errors };
    });
    for (const [id, n] of res.out) assert.ok(n > 0, 'לא נפתח: ' + id);
    assert.deepStrictEqual(res.errs, []);
    noErrors(errors, 'פתיחת חלונות');
  } finally { await close(); }
});

test('דיון מלא: טיעונים, התנגדויות, הצבעה וסיכום; שאלה וחיבור בין סוכנים', async () => {
  const { page, errors, close } = await openWorld();
  try {
    const r = await page.evaluate(() => {
      const w = window.__world, ids = ['scanner', 'smc', 'entry', 'exit', 'tm', 'news', 'risk', 'devil'];
      w.ui.startDebate('BTC', ids); const d = w.ui.debate; d.skip();
      const spoke = new Set(d.msgs.map(m => m.who)), kinds = new Set(d.msgs.map(m => m.kind)), sum = d.msgs.find(m => m.kind === 'summary');
      d.ask('exit', 'איפה הסטופ?'); d.connect('smc', 'devil'); d.skip();
      const ans = d.msgs.find(m => m.kind === 'answer'), feed = document.querySelectorAll('#dFeed .msg').length;
      return { missing: ids.filter(i => !spoke.has(i)), kinds: [...kinds], verdict: sum && sum.result.v, sumText: sum && sum.text, ans: ans && ans.text, n: d.msgs.length, feed, dbl: d.msgs.filter(m => /\.\.(?!\.)/.test(m.text || '')).map(m => m.text) };
    });
    assert.deepStrictEqual(r.missing, [], 'סוכנים שלא דיברו');
    for (const k of ['argue', 'vote', 'summary']) assert.ok(r.kinds.includes(k), 'חסר שלב בדיון: ' + k);
    assert.ok(['לבצע', 'לחכות', 'לוותר'].includes(r.verdict), 'פסק לא תקין: ' + r.verdict);
    assert.match(r.sumText, /ההחלטה שלך/);
    assert.match(r.ans, /סטופ/);
    assert.ok(r.feed >= r.n * 0.8, 'הודעות לא הוצגו בחלון');
    assert.deepStrictEqual(r.dbl, [], 'נקודות כפולות בטקסט');
    noErrors(errors, 'דיון');
  } finally { await close(); }
});

test('לוח המודעות: הערה נשמרת, הסוכנים מצטטים אותה, והסרה עוברת לארכיון', async () => {
  const { page, errors, close } = await openWorld();
  try {
    const r = await page.evaluate(() => {
      const w = window.__world; w.ui.cork();
      document.getElementById('nT').value = 'ביטקוין: לשים לב לרמה 50,000'; document.getElementById('nA').value = 'BTC'; document.getElementById('nAdd').click();
      w.ui.startDebate('BTC', ['scanner', 'risk']); const d = w.ui.debate; d.skip();
      const cited = d.msgs.some(m => m.kind === 'note' && /50,000/.test(m.text));
      w.ui.cork(); document.querySelector('.notes button').click();
      return { cited, left: JSON.parse(localStorage.getItem('mdw.notes')).length, arch: JSON.parse(localStorage.getItem('mdw.notes.archive') || '[]').length };
    });
    assert.ok(r.cited, 'הסורקת לא ציטטה את ההערה');
    assert.strictEqual(r.left, 0); assert.strictEqual(r.arch, 1);
    noErrors(errors, 'לוח מודעות');
  } finally { await close(); }
});
