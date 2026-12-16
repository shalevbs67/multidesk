// המתחם התלת-ממדי (world/): עולה בדפדפן, כל הסוכנים והמסכים נפתחים, דיון מלא מגיע להצבעה ולסיכום.
// הרשת החיצונית חסומה ומוחלפת בנתונים סינתטיים (tests/helpers/mock-network.js).
const test = require('node:test');
const assert = require('node:assert');
const { openApp, shutdown } = require('./helpers/page');

test.after(shutdown);
const noErrors = (errors, where) => assert.deepStrictEqual(errors.filter(e => !/WebGL|GL Driver|GPU stall/.test(e)), [], `שגיאות JS ב${where}:\n` + errors.join('\n'));

async function openWorld() {
  const app = await openApp({ query: 'world/legacy.html' });
  await app.page.evaluate(() => { localStorage.setItem('mdw.q', 'low'); localStorage.setItem('mdw.seenHelp', '1'); localStorage.setItem('mdw.tour', '1'); });
  await app.page.reload({ waitUntil: 'load' });
  await app.page.waitForFunction(() => window.__world && window.__world.ready, null, { timeout: 60000 });
  return app;
}

test('המתחם עולה: נתונים לתשעת הנכסים (כולל נפט, יורו/דולר, דולר/שקל), 13 חדרים, 76 סוכנים (6+ בכל חדר רגיל, 2 קבועים באולם המועצה), מסכים ולוחות, בלי שגיאות', async () => {
  const { page, errors, close } = await openWorld();
  try {
    const info = await page.evaluate(() => { const w = window.__world, per = {}; w.W.agents.forEach(r => per[r.room] = (per[r.room] || 0) + 1); return { assets: Object.values(w.market).map(s => [s.id, s.src, !!s.rep1h]), agents: w.W.agents.length, per, rooms: Object.keys(w.W.roomGroups).length, surfaces: w.W.surfaces.length, errs: w.errors }; });
    assert.strictEqual(info.assets.length, 9);
    for (const id of ['OIL', 'EUR', 'ILS']) assert.ok(info.assets.some(a => a[0] === id), 'חסר ' + id);
    for (const [id, src, ok] of info.assets) { assert.ok(ok, `אין ניתוח ל-${id} (${src})`); assert.notStrictEqual(src, 'אין מקור', id); }
    assert.strictEqual(info.agents, 76);
    assert.strictEqual(info.rooms, 13);
    for (const [room, n] of Object.entries(info.per)) assert.ok(room === 'council' ? n === 2 : n >= 6, `בחדר ${room} רק ${n} סוכנים`);
    assert.strictEqual(info.per.trade, 14);
    assert.ok(info.surfaces >= 60, 'מעט מדי מסכים: ' + info.surfaces);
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
      for (const room of Object.keys(w.W.tables)) { w.ui.table(room); out.push(['table ' + room, document.querySelectorAll('#pbody .who input:checked').length]); }
      for (const k of ['feed', 'map', 'settings', 'evo', 'memory', 'trade', 'perf', 'publish', 'replay', 'help', 'cork', 'chat', 'inject', 'report', 'summary', 'consensus', 'search']) { w.ui[k]({}); out.push([k, document.getElementById('pbody').textContent.length]); }
      w.ui.close();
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
      const w = window.__world, ids = w.W.agents.filter(r => r.room === 'trade').map(r => r.ag.id);
      w.ui.startDebate('BTC', ids); const d = w.ui.debate; d.skip();
      const spoke = new Set(d.msgs.map(m => m.who)), kinds = new Set(d.msgs.map(m => m.kind)), sum = d.msgs.find(m => m.kind === 'summary');
      d.ask('exit', 'איפה הסטופ?'); d.connect('smc', 'devil'); d.skip();
      const ans = d.msgs.find(m => m.kind === 'answer'), feed = document.querySelectorAll('#dFeed .msg').length;
      return { nIds: ids.length, rows: sum && sum.result.rows.length, wOk: sum && sum.result.rows.every(x => x.w >= 0.5 && x.w <= 1.6), pred: JSON.parse(localStorage.getItem('mdw.preds') || '[]').some(p => p.src === 'debate' && p.asset === 'BTC'), missing: ids.filter(i => !spoke.has(i)), kinds: [...kinds], verdict: sum && sum.result.v, sumText: sum && sum.text, ans: ans && ans.text, n: d.msgs.length, feed, dbl: d.msgs.filter(m => /\.\.(?!\.)/.test(m.text || '')).map(m => m.text) };
    });
    assert.strictEqual(r.nIds, 14);
    assert.deepStrictEqual(r.missing, [], 'סוכנים שלא דיברו');
    assert.ok(r.rows >= 10 && r.wOk, 'הצבעה משוקללת לא תקינה');
    assert.ok(r.pred, 'הפסק לא נשמר כתחזית לבדיקה אחרי 24 שעות');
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
      w.ui.cork(); document.querySelector('.nt [data-a="arch"]').click();
      return { cited, left: JSON.parse(localStorage.getItem('mdw.notes')).length, arch: JSON.parse(localStorage.getItem('mdw.notes.archive') || '[]').length };
    });
    assert.ok(r.cited, 'הסורקת לא ציטטה את ההערה');
    assert.strictEqual(r.left, 0); assert.strictEqual(r.arch, 1);
    noErrors(errors, 'לוח מודעות');
  } finally { await close(); }
});

test('שיחות ולמידה: הסוכנים מדברים בכל חדר, לקח עובר לאישור, סוכן הולך למומחה, אבולוציה ודיוק היסטורי', async () => {
  const { page, errors, close } = await openWorld();
  try {
    const r = await page.evaluate(() => {
      const w = window.__world, t = w.talk, rooms = Object.keys(t.rooms), out = {};
      for (const room of rooms) { for (let i = 0; i < 4; i++) t.converse(room); out[room] = t.rooms[room].q.length; for (let k = 0; k < 40; k++) { t.rooms[room].t = 0; t.update(0.01); } }
      const texts = w.feed.map(m => m.text), bad = texts.filter(x => /undefined|NaN|\.\.(?!\.)|[:,]\./.test(x));
      // לקח: מגיע מהשיחה, מחכה לאישור, ואישור לא מוחק כלום
      for (const room of ['trade', 'memory', 'evo', 'lab']) for (let i = 0; i < 3; i++) t.dataLesson(room, 'BTC');
      const L = JSON.parse(localStorage.getItem('mdw.lessons') || '[]');
      w.ui.memory(); const btn = document.querySelector('[data-ok]'); if (btn) btn.click();
      const L2 = JSON.parse(localStorage.getItem('mdw.lessons') || '[]');
      // סוכן קם והולך לחדר אחר
      const walk = t.maybeWalk('risk'), rec = walk && w.walkers.find(x => x.ag.id === walk.from), last = rec && rec.walking.path[rec.walking.path.length - 1];
      const target = w.W.agents.find(a => a.ag.id === walk.to);
      return { rooms: rooms.length, out, n: w.feed.length, bad: bad.slice(0, 5), lessons: L.length, approved: L2.filter(l => l.status === 'approved').length, kept: L2.length === L.length, walk: !!walk, walking: w.walkers.length, lastRoom: last && w.roomAt(last[0], last[1]).id, toRoom: target && target.room, parent: rec && rec.person.parent.type };
    });
    assert.strictEqual(r.rooms, 12);
    for (const [room, n] of Object.entries(r.out)) assert.ok(n >= 2, `אין שיחה בחדר ${room}`);
    assert.ok(r.n >= 30, 'מעט הודעות: ' + r.n);
    assert.deepStrictEqual(r.bad, [], 'טקסט פגום');
    assert.ok(r.lessons >= 1, 'לא נוצר לקח');
    assert.strictEqual(r.approved, 1); assert.ok(r.kept, 'לקחים נמחקו');
    assert.ok(r.walk && r.walking >= 1, 'סוכן לא יצא לדרך: ' + JSON.stringify([r.walk, r.walking]));
    assert.strictEqual(r.lastRoom, r.toRoom, 'המסלול לא מגיע לחדר של המומחה');
    assert.strictEqual(r.parent, 'Scene');
    const L = await page.evaluate(async () => {
      const w = window.__world; const learn = await import('./js/learn.js'), evo = await import('./js/evo.js');
      let n = 0; while (learn.histStep() && n < 4000) n++;
      for (let i = 0; i < 30; i++) evo.evoStep('BTC');
      const st = evo.evoState('BTC'), lg = learn.league();
      return { hist: learn.H.ready, league: lg.length, wOk: lg.every(x => x.w >= 0.5 && x.w <= 1.5), gen: st.gen, split: st.pop.every(x => x.train && x.test && typeof x.proven === 'boolean'), provenOk: st.pop.filter(x => x.proven).every(x => x.test.n >= 10 && x.test.avgR > 0.05), errs: w.errors };
    });
    assert.ok(L.hist && L.league >= 5 && L.wOk, 'דיוק היסטורי: ' + JSON.stringify(L));
    assert.ok(L.gen >= 30 && L.split && L.provenOk, 'אבולוציה: ' + JSON.stringify(L));
    assert.deepStrictEqual(L.errs, []);
    noErrors(errors, 'שיחות ולמידה');
  } finally { await close(); }
});

test('עסקה חיה ושחזור: מעקב לפי הכללים, סגירה ב-R, חזרה לעבר וחשיפה', async () => {
  const { page, errors, close } = await openWorld();
  try {
    const r = await page.evaluate(() => {
      const w = window.__world, $ = s => document.querySelector(s), p = w.market.BTC.price, atr = w.market.BTC.rep1h.atr;
      w.setFocus('BTC'); w.ui.trade();
      $('#tA').value = 'BTC'; $('#tD').value = 'long'; $('#tE').value = String(p - atr); $('#tS').value = String(p - 2 * atr); $('#tGo').click();
      const T = JSON.parse(localStorage.getItem('mdw.trades')), shown = document.getElementById('tOpen').textContent;
      document.querySelector('[data-close]').click();
      const T2 = JSON.parse(localStorage.getItem('mdw.trades'));
      w.ui.replay(); $('#rGo').click(); const rep = !!w.market.BTC.replay, src = w.market.BTC.src;
      $('#rRev').click(); const info = w.S.replayInfo;
      $('#rEnd').click();
      return { open: T.open.length, shown: /1R|R/.test(shown), closed: T2.closed.length, r: T2.closed[0] && T2.closed[0].r, rep, src, revealed: info && info.revealed, total: info && info.total, back: !w.market.BTC.replay, errs: w.errors };
    });
    assert.strictEqual(r.open, 1); assert.ok(r.shown);
    assert.strictEqual(r.closed, 1); assert.ok(Math.abs(r.r - 1) < 0.05, 'R לא נכון: ' + r.r);
    assert.ok(r.rep && /שחזור/.test(r.src), 'השחזור לא הופעל');
    assert.ok(r.revealed && r.total > 0, 'החשיפה לא עבדה');
    assert.ok(r.back, 'לא חזר להווה');
    assert.deepStrictEqual(r.errs, []);
    noErrors(errors, 'עסקה ושחזור');
  } finally { await close(); }
});

test('מפרט חוזים MT5: שווי לוט ותנועה לכל נכס, לוח בכל חדר ובלובי, עריכה נשמרת בלי מחיקה', async () => {
  const { page, errors, close } = await openWorld();
  try {
    const r = await page.evaluate(async () => {
      const w = window.__world, sp = await import('./js/specs.js'), $ = s => document.querySelector(s);
      const boards = Object.keys(w.W.byKind).filter(k => /spec$/i.test(k)), rooms = new Set(boards.map(k => w.W.byKind[k].room));
      const m = { xau: sp.moneyFor('XAU', 1), xag: sp.moneyFor('XAG', 0.1), btc: sp.moneyFor('BTC', 100), oil: sp.moneyFor('OIL', 0.1), eur: sp.moneyFor('EUR', 0.001), ils: sp.moneyFor('ILS', 0.01), ilsPx: w.market.ILS.price };
      const mg = { xau: sp.margin('XAU'), btc: sp.margin('BTC'), xag: sp.margin('XAG'), nq: sp.margin('NQ') };
      const lots = sp.lotsFor('XAU', 100, 10);
      w.ui.specs(); const rows = document.querySelectorAll('#spBody tr[data-id]').length;
      const inp = document.querySelector('#spBody tr[data-id="NQ"] .spSize'); inp.value = '10'; inp.dispatchEvent(new Event('change'));
      const nq10 = sp.moneyFor('NQ', 10), saved = JSON.parse(localStorage.getItem('mdw.specs'));
      const v = (await import('./js/agents.js')).viewOf('size', 'XAU');
      return { boards: boards.length, rooms: [...rooms], m, mg, lots, rows, nq10, saved: saved.NQ && saved.NQ.size, hist: (saved.history || []).length, sizing: v.headline, errs: w.errors };
    });
    assert.ok(r.boards >= 12, 'לוחות מפרט: ' + r.boards);
    for (const room of ['lobby', 'trade', 'news', 'lab', 'risk', 'signals', 'evo', 'memory', 'protect', 'academy', 'perf', 'arena']) assert.ok(r.rooms.includes(room), 'אין לוח מפרט ב-' + room);
    assert.ok(Math.abs(r.m.xau - 1) < 1e-9, 'זהב: 0.01 לוט, 1$ במחיר = 1$');
    assert.ok(Math.abs(r.m.xag - 5) < 1e-9, 'כסף: 10 סנט = 5$');
    assert.ok(Math.abs(r.m.btc - 1) < 1e-9, 'ביטקוין: 100$ = 1$');
    assert.ok(Math.abs(r.m.oil - 1) < 1e-9, 'נפט: 10 סנט = 1$');
    assert.ok(Math.abs(r.m.eur - 1) < 1e-9, 'יורו: 10 פיפס = 1$');
    assert.ok(Math.abs(r.m.ils - 10 / r.m.ilsPx) < 1e-9, 'שקל: אגורה = 10 ש"ח מומר לדולר');
    assert.strictEqual(r.mg.xau.v, 10); assert.strictEqual(r.mg.xau.est, false);
    assert.strictEqual(r.mg.btc.v, 50);
    assert.ok(r.mg.xag && r.mg.xag.est, 'כסף: הערכה מזהב, מסומנת');
    assert.strictEqual(r.mg.nq, null, 'נאסד"ק: אין מקור, לא ממציאים');
    assert.strictEqual(r.lots.lots, 0.1, 'סיכון 100$ עם סטופ 10$ בזהב = 0.10 לוט');
    assert.strictEqual(r.rows, 9);
    assert.ok(Math.abs(r.nq10 - 1) < 1e-9 && r.saved === 10 && r.hist >= 1, 'עריכה: ' + JSON.stringify(r));
    assert.ok(/לוט/.test(r.sizing), 'סוכן גודל הפוזיציה מדבר בלוטים: ' + r.sizing);
    assert.deepStrictEqual(r.errs, []);
    noErrors(errors, 'מפרט חוזים');
  } finally { await close(); }
});

test('כניסה נסתרת: אין קישור גלוי למתחם, לחיצה כפולה על "פח מיחזור" בהגנה על ההון נכנסת', async () => {
  const { page, close } = await openApp({});
  try {
    const visible = await page.evaluate(() => [...document.querySelectorAll('a[href*="world"]')].length);
    assert.strictEqual(visible, 0, 'יש קישור גלוי למתחם');
    await page.evaluate(() => { const b = document.querySelector('button[onclick*="\'protect\'"]'); switchSector('protect', b); });
    await Promise.all([page.waitForURL(/world\/index\.html/, { timeout: 15000 }), page.dblclick('#trashTitle')]);
  } finally { await close(); }
});

test('מנוע החשיבה: איכות נתונים, מוניטין, משטר, כללי זהירות, זיכרון אפיזודי, חיזוק יזום, פיצול, לפיד ובלי חזרות', async () => {
  const { page, errors, close } = await openWorld();
  try {
    const r = await page.evaluate(async () => {
      const w = window.__world, M = await import('./js/mind.js'), learn = await import('./js/learn.js'), agents = await import('./js/agents.js'), t = w.talk;
      let n = 0; while (learn.histStep() && n < 6000) n++;
      const dq = w.S && ['XAU', 'XAG', 'BTC', 'ETH', 'NQ', 'SPX', 'OIL', 'EUR', 'ILS'].map(id => M.dataQuality(id));
      const thinks = agents.AGENTS.map(a => [a.id, M.think(a.id, 'BTC')]).filter(([, x]) => x);
      const noFlip = thinks.every(([id, x]) => x.v.stance === agents.viewOf(id, 'BTC').stance);
      const confOk = thinks.filter(([, x]) => M.isDirView(x.v)).every(([, x]) => x.conf >= 10 && x.conf <= 95);
      const rep = M.reputation('scanner', 'BTC'), mem = M.recall('BTC'), cx = M.complexity('trade', 'BTC');
      const rules = agents.AGENTS.map(a => M.cautionRules(a.id)).flat();
      const reg = M.regimeFit('scanner', 'BTC');
      // חיזוק יזום
      const A = agents.agentById('mom'), TA = M.think('mom', 'BTC'); const before = w.feed.length;
      t.reinforce('trade', A, 'BTC', TA, { depth: 2, why: ['בדיקה'] }, 'פתיחת בדיקה ' + Date.now());
      for (let k = 0; k < 30; k++) { t.rooms.trade.t = 0; t.update(0.01); }
      const msgs = w.feed.slice(before), req = msgs.some(m => m.kind === 'request'), reinfMarked = msgs.filter(m => m.kind === 'reinforce').every(m => m.reinf);
      // פיצול חקירה
      const S = agents.agentById('scanner'), sp = t.split('trade', S, 'BTC', M.think('scanner', 'BTC'), { depth: 3, why: ['בדיקה'] }, agents.agentsIn('trade'), 'פתיחת פיצול ' + Date.now());
      for (let k = 0; k < 40; k++) { t.rooms.trade.t = 0; t.update(0.01); }
      const kinds = new Set(w.feed.slice(before).map(m => m.kind));
      // לפיד
      M.leaveTorch('risk', 'vol', 'BTC', 'סגירת שעה מעל ' + Math.round(w.market.BTC.price * 1.01));
      const tt = M.takeTorch('risk', 'x'); const ok = tt && t.torchTurn('risk', tt, agents.agentsIn('risk'));
      for (let k = 0; k < 10; k++) { t.rooms.risk.t = 0; t.update(0.01); }
      const torchMsg = w.feed.filter(m => m.kind === 'torch').pop();
      // בלי חזרות
      M.mark('lab', 'משפט לבדיקה 123'); const fr = M.fresh('lab', 'משפט לבדיקה 456');
      const bad = w.feed.map(m => m.text).filter(x => /undefined|NaN|\.\.(?!\.)|[:,]\./.test(x));
      return { dq, noFlip, confOk, rep, mem: mem && { n: mem.n, up: mem.up, dn: mem.dn, assets: mem.assets.length }, depth: cx.depth, rulesOk: rules.every(x => x.cut > 0 && x.cut <= 20 && x.n >= 15), reg: reg.f, req, reinfMarked, sp, kinds: [...kinds], torch: !!ok, torchText: torchMsg && torchMsg.text, fr, bad: bad.slice(0, 3), errs: w.errors };
    });
    for (const q of r.dq) { assert.ok(q.score >= 0 && q.score <= 100 && q.label && q.why.length, 'איכות נתונים: ' + JSON.stringify(q)); }
    assert.ok(r.noFlip, 'מנוע החשיבה הפך כיוון');
    assert.ok(r.confOk, 'ביטחון מחוץ לטווח');
    assert.ok(r.rep.score >= 5 && r.rep.score <= 95 && r.rep.n > 0, 'מוניטין: ' + JSON.stringify(r.rep));
    assert.ok(r.mem && r.mem.n >= 5 && r.mem.up + r.mem.dn <= 1 && r.mem.assets >= 1, 'זיכרון אפיזודי: ' + JSON.stringify(r.mem));
    assert.ok([1, 2, 3].includes(r.depth));
    assert.ok(r.rulesOk, 'כללי זהירות');
    assert.ok(r.reg >= 0.8 && r.reg <= 1.2);
    assert.ok(r.req, 'אין בקשת חיזוק'); assert.ok(r.reinfMarked, 'חיזוק לא מסומן');
    assert.ok(r.sp && r.kinds.includes('split') && r.kinds.includes('synth'), 'פיצול: ' + r.kinds);
    assert.ok(r.torch && /הנקודה הפתוחה/.test(r.torchText) && /ATR|על הרמה/.test(r.torchText), 'לפיד: ' + r.torchText);
    assert.strictEqual(r.fr, false, 'אותו משפט עם מספר אחר נחשב חדש');
    assert.deepStrictEqual(r.bad, []);
    assert.deepStrictEqual(r.errs, []);
    noErrors(errors, 'מנוע החשיבה');
  } finally { await close(); }
});

test('מועצה, מפקח, הזרקה, צ׳אט פרטי, לוח מודעות עם תמונה ולמידה, חיפוש וקפיצה לסוכן, מסננים, השהיה', async () => {
  const { page, errors, close } = await openWorld();
  try {
    const r = await page.evaluate(async () => {
      const w = window.__world, t = w.talk, C = await import('./js/council.js'), K = await import('./js/knowledge.js'), A = await import('./js/agents.js');
      const flush = (room, n = 30) => { for (let k = 0; k < n; k++) { t.rooms[room].t = 0; t.update(0.01); } };
      const out = {};
      // מועצה: כינוס, דיווח של כל נציג, החלטה נשמרת
      w.convene({ asset: 'BTC', why: 'בדיקה' }); const ids = w.council.council ? w.council.council.ids.slice() : [];
      ids.forEach(id => t.onArrive({ kind: 'council', from: id })); flush('council');
      out.council = { ids: ids.length, open: !!w.council.council, log: C.councilLog().length, msgs: w.feed.filter(m => m.kind === 'council').length };
      // המפקח: אחרי שיחה בחדר המסחר, ביקור מוסיף הודעת פיקוח
      for (let k = 0; k < 12; k++) { t.converse('trade'); flush('trade', 8); }
      C.supervise(t, 'trade'); flush('trade');
      out.sup = w.feed.filter(m => m.kind === 'supervise').map(m => m.text);
      out.status = w.roomsStatus ? 1 : C.status('trade').icon; out.heat = C.heat('trade');
      // הזרקת תרחיש: כל עונה מזווית אחרת
      const before = w.feed.length; t.inject('risk', 'מה אם ביטקוין יורד 3%?', 'BTC'); flush('risk');
      const inj = w.feed.slice(before).filter(m => m.room === 'risk');
      out.inj = { user: inj.some(m => m.kind === 'user'), answers: inj.filter(m => m.kind === 'answer').map(m => m.text) };
      // צ׳אט פרטי: בדיקות לפני תשובה, ושמירה
      const ch = w.chatAnswer('exit', 'XAU', 'איפה הסטופ?'); w.ui.chat('exit'); document.querySelector('#pbody .qs .chip').click();
      out.chat = { checks: ch.checks.length, stop: /סטופ/.test(ch.text), log: document.querySelectorAll('#chLog .msg').length, saved: (JSON.parse(localStorage.getItem('mdw.chat')) || {}).exit.length };
      // לוח מודעות: פריט לבדיקה עם תמונה, דיון, למידה, שימוש בצ׳אט
      const p = Math.round(w.market.XAU.price * 0.99);
      const n = K.addNote(`זהב: לבדוק אם ${p} מחזיק`, 'XAU', { type: 'check', desc: 'צילום גרף שעה', img: 'pending' });
      const cv = document.createElement('canvas'); cv.width = 64; cv.height = 48; const blob = await new Promise(res => cv.toBlob(res));
      await K.putImage('n' + n.id, await K.shrinkImage(blob)); K.updateNote(n.id, { img: 'ok' }); const back = await K.getImage('n' + n.id);
      K.addNote('תמונה שלא נשמרה', null, { img: 'failed', desc: 'תיאור' });
      w.ui.cork(); const flag = document.querySelector('#pbody .imgflag') && [...document.querySelectorAll('#pbody .imgflag')].map(x => x.textContent).join('|');
      const inv = w.ui.h.investigate(K.notes().find(x => x.id === n.id)); flush(inv.room);
      w.ui.cork(); const lb = document.querySelector(`.nt[data-id="${n.id}"] [data-a="learn"]`); lb && lb.click();
      const L = K.learned(), ch2 = w.chatAnswer('scanner', 'XAU', 'מה דעתך?'), lt = t.learnedTurn('trade', A.agentsIn('trade'), 'XAU');
      K.archiveNote(K.notes()[0].id);
      out.board = { img: !!back, flag, concl: inv.concl.length, status: K.notes().find(x => x.id === n.id).status, learned: L.length, inChat: /מה שלמדנו מהלוח/.test(ch2.text), lt, arch: JSON.parse(localStorage.getItem('mdw.notes.archive') || '[]').length };
      // מסננים
      w.ui.feed({ asset: 'BTC' }); const fn = document.querySelector('#fN').textContent; document.querySelector('#fKind').value = 'user'; document.querySelector('#fKind').dispatchEvent(new Event('input'));
      out.filter = { fn, users: document.querySelectorAll('#fList .m').length, allBtc: [...document.querySelectorAll('#fList .m small')].every(x => x.textContent.includes('ביטקוין')) };
      // חיפוש וקפיצה לסוכן
      w.ui.search('מבנה'); const hits = document.querySelectorAll('#sRes .hit').length; const ag = [...document.querySelectorAll('#sRes .hit')].find(b => b.textContent.includes('שירה')); ag.click();
      await new Promise(res => setTimeout(res, 500));
      const rec = w.W.agents.find(x => x.ag.id === 'smc'); out.jump = { hits, dist: Math.hypot(w.player.pos.x - rec.headPos.x, w.player.pos.z - rec.headPos.z), card: !document.getElementById('card').hidden, room: w.roomAt(w.player.pos.x, w.player.pos.z).id };
      // השהיה
      w.setPaused(true); const f0 = w.feed.length; t.rooms.news.t = 0; t.converse('news'); t.update(5); const f1 = w.feed.length; w.setPaused(false);
      out.pause = f1 === f0;
      // דוחות וסיכום
      w.ui.report(); out.report = document.getElementById('ptitle').textContent; out.sum = C.summarize('split', '', 30).length; out.sumFree = C.summarize(null, 'מחלוקת על ביטקוין').length;
      w.ui.consensus(); out.cons = document.querySelectorAll('#pbody .cons').length;
      out.bad = w.feed.map(m => m.text).filter(x => /undefined|NaN|\[object/.test(x));
      out.errs = w.errors; return out;
    });
    assert.ok(r.council.ids >= 1 && !r.council.open && r.council.log >= 1 && r.council.msgs >= r.council.ids + 2, 'מועצה: ' + JSON.stringify(r.council));
    assert.ok(r.sup.length >= 1 && /גיוון|מגוון|מוקדם/.test(r.sup[0]), 'מפקח: ' + r.sup);
    assert.ok(r.heat > 0, 'אין אנרגיית דיון');
    assert.ok(r.inj.user && r.inj.answers.length >= 2 && new Set(r.inj.answers).size === r.inj.answers.length && /תרחיש/.test(r.inj.answers[0]), 'הזרקה: ' + JSON.stringify(r.inj));
    assert.ok(r.chat.checks === 5 && r.chat.stop && r.chat.log === 2 && r.chat.saved === 2, 'צ׳אט: ' + JSON.stringify(r.chat));
    assert.ok(r.board.img && /אין ניתוח תמונה אוטומטי/.test(r.board.flag) && /לא נשמרה/.test(r.board.flag), 'תמונה: ' + JSON.stringify(r.board));
    assert.ok(r.board.concl >= 1 && r.board.status === 'discussed' && r.board.learned >= 1 && r.board.inChat && r.board.lt && r.board.arch >= 1, 'לוח: ' + JSON.stringify(r.board));
    assert.ok(r.filter.allBtc && r.filter.users >= 1, 'מסננים: ' + JSON.stringify(r.filter));
    assert.ok(r.jump.hits >= 1 && r.jump.dist < 2.2 && r.jump.card && r.jump.room === 'trade', 'קפיצה לסוכן: ' + JSON.stringify(r.jump));
    assert.ok(r.pause, 'השהיה לא עצרה שיחות');
    assert.ok(/דוח סבב/.test(r.report) && r.sum >= 1 && r.sumFree >= 1 && r.cons === 9);
    assert.deepStrictEqual(r.bad, []);
    assert.deepStrictEqual(r.errs, []);
    noErrors(errors, 'כלי השליטה');
  } finally { await close(); }
});

test('מעבדה וגשר לקלאסית: רובוטים, מוח ומסכי מרכז השולחן, קיפול, קווי חיבור, השערות ותרחיש נגדי, איתותים בקריאה בלבד, טלמטריה וניווט', async () => {
  const app = await openApp({ query: 'world/legacy.html' });
  const { page, errors, close } = app;
  try {
    // נתונים "קלאסיים" לדוגמה: המתחם רק קורא אותם, והם חייבים להישאר זהים בדיוק
    await page.evaluate(() => {
      const now = Date.now(), S = [], A = ['XAUUSD', 'BTCUSD', 'ETHUSD', 'US500'];
      for (let i = 0; i < 12; i++) S.push({ key: 'k' + i, asset: A[i % 4], t: now - i * 36e5, tf: '1h', d: i % 2 ? 1 : -1, e: 100 + i, sl: 99, tp: [101, 102, 103], score: 70, grade: 'A', st: i > 3 ? (i % 3 ? 'tp2' : 'sl') : 'open', R: i > 3 ? (i % 3 ? 2.5 : -1) : 0, done: i > 3 });
      localStorage.setItem('multiDeskV31', JSON.stringify({ signals: S, lessons: [], trades: [] }));
      localStorage.setItem('mdw.q', 'low'); localStorage.setItem('mdw.seenHelp', '1'); localStorage.setItem('mdw.tour', '1');
    });
    const before = await page.evaluate(() => localStorage.getItem('multiDeskV31'));
    await page.reload({ waitUntil: 'load' });
    await page.waitForFunction(() => window.__world && window.__world.ready, null, { timeout: 60000 });
    const r = await page.evaluate(async () => {
      const w = window.__world, out = {};
      out.robots = w.W.agents.every(a => a.person.userData.parts.mouth && a.person.userData.parts.head);
      out.fxRooms = Object.keys(w.fx.rooms).length;
      out.fold1 = w.fx.toggleFold('risk'); out.foldSaved = JSON.parse(localStorage.getItem('mdw.fold') || '{}').risk === 1; w.fx.toggleFold('risk');
      const A = w.W.agents.find(a => a.room === 'risk'), B = w.W.agents.find(a => a.room === 'risk' && a !== A);
      out.link = !!w.fx.link(() => A.headPos, () => B.headPos, '#4fd0ff', 2);
      // השערות: שלוש עדשות שונות על זהב לונג בחדר הסיכונים
      const ags = w.W.agents.filter(a => a.room === 'risk').slice(0, 4);
      w.setPaused(false); w.talk.rooms.risk.q.length = 0; w.talk.rooms.risk.t = 0;
      ags.slice(0, 3).forEach((a, i) => w.talk.say('risk', a.ag.id, 'share', ['זהב מעל הממוצע', 'מומנטום חיובי בזהב', 'נפח תומך בעלייה'][i], { asset: 'XAU', stance: 'long', conf: 60, dq: 95, reinf: !!i }));
      w.talk.say('risk', ags[3].ag.id, 'share', 'אני רואה דווקא ירידה בזהב', { asset: 'XAU', stance: 'short', conf: 50, dq: 95 });
      const longH = () => w.hypotheses('risk').find(x => x.asset === 'XAU' && x.stance === 'long');
      for (let i = 0; i < 60 && !(longH() && longH().who.length >= 3 && w.hypotheses('risk').length >= 2); i++) await new Promise(r => setTimeout(r, 500));
      const H = w.hypotheses('risk'), L = longH(); out.hyps = H.length; out.top = L && { asset: L.asset, stance: L.stance, depth: L.depth, lenses: L.lenses, who: L.who.length };
      const c = w.counterStep(); out.counter = c && c.text; await new Promise(r => setTimeout(r, 300));
      out.tested = (w.hypotheses('risk').find(x => x.stance === 'long' && x.asset === 'XAU') || {}).tested;
      out.info = w.tableInfo('risk');
      // גשר לקלאסית
      const C = w.classic(true); out.cls = { ok: C.ok, n: C.signals.length, gold: C.signals.filter(s => s.asset === 'XAU').length };
      out.boards = ['cSigMain', 'cHistMain'].map(k => !!w.W.byKind[k]);
      w.ui.classicSignals(); out.clsPanel = document.querySelector('#pbody').textContent.includes('קריאה בלבד');
      out.live = w.W.liveIds.length;
      w.W.liveIds.concat(['cSigMain', 'cHistMain']).forEach(k => { const s = w.W.byKind[k]; s.ensure(); s.render(); });
      w.ui.telemetry(); out.tele = document.querySelectorAll('#pbody .tele > div').length;
      w.toggleQnav(true); out.qnav = document.querySelectorAll('#qnav .qb').length; w.toggleQnav(false);
      out.feedParens = w.feed.filter(m => /\([^)]*[א-ת][^)]*\)/.test(m.text)).map(m => m.text).slice(0, 3);
      out.errs = w.errors;
      return out;
    });
    const after = await page.evaluate(() => localStorage.getItem('multiDeskV31'));
    assert.strictEqual(after, before, 'המתחם שינה את נתוני המערכת הקלאסית');
    assert.ok(r.robots, 'סוכן בלי חלקי רובוט');
    assert.ok(r.fxRooms >= 12, 'מוח ומסכי מרכז שולחן רק ב-' + r.fxRooms + ' חדרים');
    assert.ok(r.fold1 && r.foldSaved, 'קיפול מסכי מרכז השולחן לא נשמר');
    assert.ok(r.link, 'קו חיבור');
    assert.ok(r.hyps >= 2, 'השערות מתחרות: ' + JSON.stringify(r.top));
    assert.ok(r.top && r.top.depth > 0 && r.top.lenses >= 2, 'עומק ראיות: ' + JSON.stringify(r.top));
    assert.ok(r.counter && /תרחיש נגדי/.test(r.counter), 'תרחיש נגדי: ' + r.counter);
    assert.ok(r.tested, 'ההשערה לא סומנה כנבדקה');
    assert.ok(r.info && r.info.hyps.length && 'moves' in r.info, 'מרכז השולחן');
    assert.deepStrictEqual(r.cls, { ok: true, n: 12, gold: 3 });
    assert.deepStrictEqual(r.boards, [true, true]);
    assert.ok(r.clsPanel, 'חלון האיתותים מהקלאסית');
    assert.ok(r.live >= 20, 'מעט מסכים חיים: ' + r.live);
    assert.strictEqual(r.tele, 4);
    assert.ok(r.qnav >= 13 + 9, 'סרגל ניווט מהיר: ' + r.qnav);
    assert.deepStrictEqual(r.feedParens, [], 'סוגריים מיותרים בהודעות');
    assert.deepStrictEqual(r.errs, []);
    noErrors(errors, 'מעבדה וגשר');
  } finally { await close(); }
});

test('יציבות ועיצוב: אחסון מלא לא מפיל, ארכיון עובר למסד מקומי, הלולאה שורדת שגיאה, מסכים חסכוניים, קירות זכוכית, דמויות אנושיות, מפות בחדר המסחר', async () => {
  const { page, errors, close } = await openWorld();
  try {
    const r = await page.evaluate(async () => {
      const w = window.__world, out = {}, S = await import('/world/js/store.js');
      localStorage.setItem('multiDeskV31', JSON.stringify({ signals: [{ key: 'a', asset: 'XAUUSD', t: 1, d: 1 }] }));
      const cls = localStorage.getItem('multiDeskV31');
      // ארכיון ישן ב-localStorage, ואז ממלאים את האחסון עד הסוף
      localStorage.setItem('mdw.test.archive', JSON.stringify([{ a: 1 }, { a: 2 }]));
      const big = 'x'.repeat(256 * 1024); let k = 0;
      try { for (; k < 200; k++) localStorage.setItem('zz.fill' + k, big); } catch (e) { out.full = true; }
      const small = 'y'.repeat(1024); try { for (let j = 0; j < 400; j++) localStorage.setItem('zz.small' + j, small); } catch (e) { }
      let threw = false; try { out.saved = S.lsSet('mdw.test.big', 'z'.repeat(64 * 1024)); } catch (e) { threw = true; }
      out.threw = threw;
      await S.offload(); out.moved = localStorage.getItem('mdw.test.archive') === null;
      out.idb = (await S.archRead('mdw.test')).length;
      const n0 = w.fps.n + w.fps.v; await new Promise(r => setTimeout(r, 1500)); out.alive = w.fps.n + w.fps.v !== n0;
      for (const key of Object.keys(localStorage)) if (key.startsWith('zz.')) localStorage.removeItem(key);
      localStorage.removeItem('mdw.test.big');
      out.cls = localStorage.getItem('multiDeskV31') === cls;
      // שגיאה בתוך הלולאה: נרשמת פעם אחת, והלולאה ממשיכה
      const orig = w.talk.update; let once = true; w.talk.update = function (...a) { if (once) { once = false; throw new Error('בדיקה'); } return orig.apply(this, a); };
      const t0 = w.fps.n + w.fps.v; await new Promise(r => setTimeout(r, 1500)); out.survive = w.fps.n + w.fps.v !== t0 && w.errors.some(e => /frame: בדיקה/.test(e)); w.talk.update = orig;
      w.errors.length = 0;
      // מסכים: רזולוציה לפי איכות, ותקציב זיכרון
      out.scale = w.surf.scale; out.mem = w.surf.alive > 0 && w.surf.alive < 400 * 1048576;
      const sf = w.W.surfaces.find(s => s.alive && !s.keep && s.draw); out.px = sf ? sf.canvas.width === Math.round(sf.pxW * sf.k) : false;
      if (sf) { sf.release(); out.rel = !sf.alive; sf.ensure(); }
      out.tele = w.telemetry().store.classic >= 0;
      // עיצוב
      // כיתות זכוכית שקופות לאורך החלונות, ולמשרד המייסד קירות זכוכית שקופים
      { let panes = 0; w.W.openGroup.traverse(o => { if (o.isMesh && o.renderOrder === 3 && o.material.transparent && o.material.opacity < 0.2) panes++; }); out.glass = !!w.W.glass && w.W.glass.material.transparent && w.W.glass.material.opacity < 0.2 && panes >= 3; }
      // דמויות אנושיות (לא רובוטים): ראש ופה לכל סוכן, בלי גימור רובוטי
      out.dark = w.W.agents.every(a => a.person.userData.parts.head && a.person.userData.parts.mouth && !a.person.userData.finish);
      // מפות בחדר המסחר
      out.maps = ['tLiq', 'tSD', 'tHeat', 'tDepth'].map(k => w.W.byKind[k] && w.W.byKind[k].room === 'trade');
      ['tLiq', 'tSD', 'tHeat'].forEach(k => { const s = w.W.byKind[k]; s.ensure(); s.render(); });
      const L = await import('/world/js/live.js'); const q = L.sdZones('XAU'); out.sd = q && Array.isArray(q.zones) && q.zones.every(z => z.hi >= z.lo && (z.type === 'demand' || z.type === 'supply'));
      out.errs = w.errors;
      return out;
    });
    assert.ok(r.full, 'האחסון לא התמלא בבדיקה');
    assert.strictEqual(r.threw, false, 'כתיבה כשהאחסון מלא זרקה שגיאה');
    assert.ok(r.moved && r.idb === 2, 'הארכיון לא עבר למסד המקומי: ' + JSON.stringify(r));
    assert.ok(r.alive, 'הלולאה עצרה כשהאחסון מלא');
    assert.ok(r.cls, 'נתוני הקלאסית השתנו');
    assert.ok(r.survive, 'הלולאה לא שרדה שגיאה');
    assert.ok(r.scale > 0 && r.scale <= 1 && r.mem && r.px && r.rel, 'מסכים: ' + JSON.stringify(r));
    assert.ok(r.tele);
    assert.ok(r.glass, 'כיתות זכוכית שקופות, ולמשרד קירות זכוכית');
    assert.ok(r.dark, 'דמויות אנושיות לכל הסוכנים');
    assert.deepStrictEqual(r.maps, [true, true, true, true]);
    assert.ok(r.sd, 'אזורי היצע וביקוש');
    assert.deepStrictEqual(r.errs, []);
    noErrors(errors, 'יציבות ועיצוב');
  } finally { await close(); }
});

test('משרד המייסד: חדר, מסך פנורמי ומסך קיר, לוחות מחלקה, מרכז הפיקוד עם 12 לשוניות, מאגר ידע עם גרסאות וארכיון, מחקר, פגישת הנהלה ואבחון איתותים', async () => {
  const { page, errors, close } = await openWorld();
  try {
    const r = await page.evaluate(async () => {
      const w = window.__world, out = {};
      out.office = !!w.office && w.office.spots.length === 8;
      out.desk = !!w.W.byKind.officeDesk && !!w.W.byKind.officeWall;
      out.depts = w.W.open.depts.length;
      // הלוחות והמסכים מציירים בלי שגיאה
      for (const id of ['officeDesk', 'officeWall', ...w.W.open.depts]) { const s = w.W.byKind[id]; s.ensure(); s.render(); }
      // מרכז הפיקוד: כל לשונית נפתחת בלי שגיאת הצגה
      w.openCommand('overview'); out.tabs = [];
      for (const b of document.querySelectorAll('#cmd [data-tab]')) { b.click(); out.tabs.push([b.dataset.tab, !document.querySelector('#cmdBody').textContent.includes('שגיאה בהצגה'), document.querySelector('#cmdBody').textContent.length]); }
      // מאגר ידע: הוספה, קריאה במחלקות, גרסה, ראיה, בדיקה מחקרית, ארכיון בלי מחיקה
      const K = w.kb, x = K.add({ title: 'תיקון 61.8 במגמה עולה', content: 'במגמה עולה מעל ממוצע 200, תיקון ל-61.8% נוטה להחזיק', cat: 'פיבונאצ׳י', rule: { dir: 'long', h: 12, asset: 'all', conds: ['aboveEma200', 'fib618'] } });
      const y = K.add({ title: 'גאן: 90 נרות', content: 'שינוי כיוון אחרי 90 נרות מקיצון' });
      out.added = [x.status, x.stage, x.rooms.length > 0, /אין מקור/.test(x.log.map(l => l.text).join(' '))];
      for (let i = 0; i < 12; i++) K.present(w.talk);
      const x1 = K.itemById(x.id), y1 = K.itemById(y.id);
      out.read = [Object.keys(x1.reads).length === x1.rooms.length, Object.keys(x1.understood).length === x1.rooms.length, Object.keys(y1.understood).length === 0, x1.status];
      out.kbMsg = [...w.feed, ...Object.values(w.talk.rooms).flatMap(r => r.q || [])].some(m => m.kind === 'kb' && /מהמייסד/.test(m.text));
      K.edit(y.id, { content: 'שינוי כיוון נוטה להופיע 90 נרות אחרי קיצון, בעיקר בזהב' }, 'דיוק');
      const y2 = K.itemById(y.id); out.ver = [y2.v, y2.versions.length, y2.versions[0].content.includes('מקיצון')];
      K.addEvidence(y.id, 'con', 'בכסף זה לא עבד בחודש שעבר');
      K.test(x.id); let n = 0; while (w.researchRunning().length && n++ < 40) w.researchStep();
      const x2 = K.itemById(x.id); out.tested = [x2.tests.length, x2.critique.length, ['partial', 'supported', 'refuted', 'read'].includes(x2.status), x2.stage, w.studies().length];
      await K.archive(y.id, true); const y3 = K.itemById(y.id); out.arch = [!!y3, y3.archived, K.list().some(q => q.id === y.id), K.list({ archived: true }).some(q => q.id === y.id)];
      out.cov = K.coverage().funnel;
      // פגישת הנהלה: כל ראשי המחלקות, דוחות מיידיים, פרוטוקול נשמר ונמצא בחיפוש
      const m = w.meet('all', 'זהב');
      out.meet = [m.reports.length, m.reports.every(q => q.status && q.work && Array.isArray(q.findings) && q.topic), m.walk.filter(q => q.ok).length, JSON.parse(localStorage.getItem('mdw.meetings')).length, (await import('./js/meetings.js')).meetings('זהב').length];
      out.walk = w.walkers.filter(q => q.walking.w.kind === 'meeting').length;
      // אבחון: שרשרת של 5 שלבים, סיבות, קלאסית בלי נתונים = אין מקור
      const D = w.worldDiag('BTC'); out.diag = [D.ok, D.steps.length, D.why.length > 0, D.rows.length > 10, typeof D.sim.text];
      out.gate = w.classicGate(); out.checks = w.learningChecks().length;
      out.conv = w.insight.conversations({ span: 'hour' }).n; out.audit = w.insight.auditLog().length;
      out.bad = [...document.querySelectorAll('#cmdBody')].map(e => e.textContent).filter(t => /undefined|NaN|\[object/.test(t));
      w.openCommand('overview'); out.bad2 = /undefined|NaN|\[object/.test(document.querySelector('#cmdBody').textContent);
      out.errs = w.errors; return out;
    });
    assert.ok(r.office && r.desk, 'המשרד או המסכים חסרים');
    assert.ok(r.depts >= 12, 'לוחות מחלקה: ' + r.depts);
    assert.strictEqual(r.tabs.length, 12); for (const [t, ok, len] of r.tabs) assert.ok(ok && len > 40, 'לשונית ' + t);
    assert.deepStrictEqual(r.added, ['received', 3, true, true]);
    assert.deepStrictEqual(r.read, [true, true, true, 'read'], 'קריאה והבנה: ' + JSON.stringify(r.read));
    assert.ok(r.kbMsg, 'אין הודעת ידע מהמייסד בחדר');
    assert.deepStrictEqual(r.ver, [2, 1, true]);
    assert.ok(r.tested[0] === 1 && r.tested[1] === 1 && r.tested[2] && r.tested[3] === 8 && r.tested[4] >= 1, 'מחקר: ' + JSON.stringify(r.tested));
    assert.deepStrictEqual(r.arch, [true, true, false, true], 'ארכיון בלי מחיקה');
    assert.ok(r.cov.available >= 17 && r.cov.understood >= 1 && r.cov.validated <= r.cov.applied, 'כיסוי: ' + JSON.stringify(r.cov));
    assert.ok(r.meet[0] >= 12 && r.meet[1] && r.meet[3] >= 1 && r.meet[4] >= 1, 'פגישה: ' + JSON.stringify(r.meet));
    assert.ok(r.meet[2] >= 1 && r.walk >= 1, 'אף נציג לא יצא למשרד');
    assert.deepStrictEqual(r.diag, [true, 5, true, true, 'string']);
    assert.ok(!r.gate.ok && /אין/.test(r.gate.why), 'קלאסית בלי נתונים');
    assert.strictEqual(r.checks, 3);
    assert.ok(r.conv > 0 && r.audit > 0);
    assert.deepStrictEqual(r.bad, []); assert.ok(!r.bad2);
    assert.deepStrictEqual(r.errs, []);
    noErrors(errors, 'משרד המייסד');
  } finally { await close(); }
});
