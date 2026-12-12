// שיחה בחדר הניתוחים AI: מנוע השאלות הטהור (js/committee/chat-engine.js) והתצוגה (js/committee/chat-ui.js).
// זיהוי כוונה/נכס/טיים-פריים, שאלות המשך, "לא הבנתי" + 3 הצעות, ניסוח בלי מילים של הוראות מסחר,
// חותמת זמן ומקור, סימון רמות, אקדמיה וחידון, כרטיס נעוץ והסרה דרך הארכיון.
const test = require('node:test');
const assert = require('node:assert');
const { openApp, shutdown, goSector } = require('./helpers/page');

test.after(shutdown);
const BAD = /כניסה|סטופ|יעד|קנה|מכור/;

test('זיהוי: כוונה, נכס וטיים-פריים מתוך השאלה', async () => {
  const { page, close } = await openApp();
  try {
    const r = await page.evaluate(() => [
      'מה המחיר של הזהב?', 'מה המגמה בביטקוין בגרף 4 שעות?', 'איפה התמיכות בכסף?', 'יש FVG פתוח באתריום?', 'מה ה-BOS האחרון בנאסדק ברבע שעה?',
      'איפה הנזילות ב-S&P 500?', 'רמות פיבו יומי', 'מספרים עגולים', 'מתי נפתח לונדון?', 'מה החדשות?', 'מדד הפחד והחמדנות', 'מה ה-VIX?',
      'מה מראה מפת החום?', 'מה אומרת הוועדה?', 'יש איתות פעיל בזהב?', 'תשאל אותי', 'כמה עולה זהב בדולרים?'
    ].map(q => { const p = chatParse(q); return [p.intent, p.asset, p.tf]; }));
    assert.deepStrictEqual(r, [
      ['price', 'XAUUSD', null], ['trend', 'BTCUSD', 'H4'], ['sr', 'XAGUSD', null], ['fvg', 'ETHUSD', null], ['bos', 'NAS100', 'M15'],
      ['liq', 'US500', null], ['fib', null, 'Daily'], ['psych', null, null], ['sess', null, null], ['news', null, null], ['fng', null, null], ['ctx', null, null],
      ['heat', null, null], ['committee', null, null], ['signal', 'XAUUSD', null], ['quiz', null, null], ['price', 'XAUUSD', null]]);
  } finally { await close(); }
});

test('שאלות המשך: "ומה בשעתי?" ו"ובביטקוין?" ממשיכים את הנושא הקודם; לא מובן = "לא הבנתי" + 3 הצעות', async () => {
  const { page, close } = await openApp();
  try {
    const r = await page.evaluate(() => {
      const base = { now: Date.now(), def: 'XAUUSD', acad: chatAcad() };
      const a1 = chatAnswer('מה המגמה בזהב ב-4 שעות?', Object.assign({}, base, { mem: {} }));
      const a2 = chatAnswer('ומה בשעתי?', Object.assign({}, base, { mem: a1.mem }));
      const a3 = chatAnswer('ובביטקוין?', Object.assign({}, base, { mem: a2.mem }));
      const u = chatAnswer('בננה ירוקה', Object.assign({}, base, { mem: a3.mem }));
      return { s: [a1, a2, a3].map(a => [a.intent, a.asset, a.tf]), u: [u.intent, u.unknown, u.text.split('\n')[0], u.sugg.length, u.sugg.every(s => CH_EXAMPLES.includes(s))] };
    });
    assert.deepStrictEqual(r.s, [['trend', 'XAUUSD', 'H4'], ['trend', 'XAUUSD', 'H1'], ['trend', 'BTCUSD', 'H1']]);
    assert.deepStrictEqual(r.u, ['unknown', true, 'לא הבנתי. אולי התכוונת ל:', 3, true]);
  } finally { await close(); }
});

test('תשובות שוק מנתונים חיים: חותמת "נכון ל" + מקור, סימון רמות על הגרף, ובלי מילים של הוראות מסחר', async () => {
  const { page, errors, close } = await openApp();
  try {
    // VIX מקובץ באתר (כמו בבדיקת השולחן היומי); DXY חסר = "לא זמין"
    const d1 = Date.UTC(2026, 11, 11, 9, 0), vix = { sym: '^VIX', iv: '5m', at: d1 + 6e5, t: [d1 - 864e5, d1], o: [17, 18], h: [17, 18], l: [17, 18], c: [17.2, 18.4], v: [0, 0] };
    await page.route(/data\/market\/VIX\.json/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(vix) }));
    await goSector(page, 'agents');
    await page.evaluate(() => { AG.view = 'chat'; agRender(); });
    const Q = ['מה המחיר של הביטקוין?', 'מה המגמה?', 'ומה בשעתי?', 'איפה התמיכות וההתנגדויות?', 'יש FVG פתוח?', 'מה שבירת המבנה האחרונה?', 'איפה הנזילות?',
      'רמות פיבו', 'מספרים עגולים', 'אילו סשנים פתוחים?', 'פחד וחמדנות', 'VIX ודולר', 'מפת חום', 'מפת ליקווידציה', 'פרופיל נפח בנאסדק', 'מה אומרת הוועדה על זהב?', 'יש איתות פעיל?', 'מה החדשות?'];
    const out = [];
    for (const q of Q) {
      out.push(await page.evaluate(async q => {
        await chatQ(q); const a = CHAT.msgs[CHAT.msgs.length - 1].a, el = document.querySelectorAll('#chLog .ch-b.bot'), last = el[el.length - 1];
        return { q, intent: a.intent, text: a.text, asOf: a.asOf, src: a.src, marks: a.marks.length, na: a.na, stamp: last.querySelector('.ch-meta') ? last.querySelector('.ch-meta').textContent : '', smc: SMCV.marks.length };
      }, q));
    }
    for (const o of out) {
      assert.ok(!BAD.test(o.text), 'מילה אסורה בתשובה ל"' + o.q + '": ' + o.text);
      if (!o.na) {
        assert.ok(o.src, 'אין מקור: ' + o.q);
        assert.match(o.stamp, /נכון ל-\d\d:\d\d:\d\d, מקור: /, 'חותמת: ' + o.q);
      }
    }
    const by = Object.fromEntries(out.map(o => [o.q, o]));
    // רמות ואזורים מסומנים על הגרף
    for (const q of ['איפה התמיכות וההתנגדויות?', 'מה שבירת המבנה האחרונה?', 'איפה הנזילות?', 'רמות פיבו', 'מספרים עגולים', 'מפת ליקווידציה'])
      assert.ok(by[q].marks > 0 && by[q].smc > 0, 'אין סימון: ' + q);
    assert.strictEqual(by['ומה בשעתי?'].intent, 'trend');
    assert.match(by['פחד וחמדנות'].text, /55 מתוך 100, "חמדנות"/);       // מהמוק של alternative.me
    assert.match(by['מפת חום'].text, /לא זמין כרגע/);                     // עומק חסום בבדיקות: אין הערכה
    assert.match(by['פרופיל נפח בנאסדק'].text, /מחושב/);
    assert.match(by['VIX ודולר'].text, /VIX \(מדד הפחד של וול סטריט\): 18\.40 \(\u2066\+1\.20\u2069 מהסגירה הקודמת\)[\s\S]*מדד הדולר \(DXY\): לא זמין/);
    assert.match(by['מה אומרת הוועדה על זהב?'].text, /פסק דין: "לחכות"/);   // analyses.json
    assert.match(by['יש איתות פעיל?'].text, /^(יש|אין) איתות פעיל/);
    // המחיר זהה למחיר שמנהל העסקאות מחזיק (אותו מקור)
    const px = await page.evaluate(() => LT.px.BTCUSD && LT.px.BTCUSD.p);
    assert.ok(by['מה המחיר של הביטקוין?'].text.includes(px.toLocaleString('en-US', { maximumFractionDigits: 2 })));
    assert.deepStrictEqual(errors, []);
  } finally { await close(); }
});

test('פסק דין שכולל מילת פעולה לא מוצג כלשונו', async () => {
  const { page, close } = await openApp();
  try {
    const t = await page.evaluate(() => chatAnswer('מה אומרת הוועדה על זהב?', { now: Date.now(), acad: chatAcad(), com: { updated: '2026-12-11T07:00:00+02:00', assets: { XAUUSD: { price: 1, risk: { verdict: 'לקנות', risk_level: 'גבוה' } } } } }).text);
    assert.ok(!/לקנות/.test(t) && /לשונית "ניתוח השוק"/.test(t));
  } finally { await close(); }
});

test('אקדמיה: "מה זה" מוצא מונח, נר ותבנית; חידון "תשאל אותי" בודק תשובה', async () => {
  const { page, close } = await openApp();
  try {
    const r = await page.evaluate(() => {
      const base = { now: Date.now(), acad: chatAcad() }, ask = (q, mem) => chatAnswer(q, Object.assign({}, base, { mem: mem || {} }));
      const atr = ask('מה זה ATR?'), ham = ask('מה זה פטיש?'), dbl = ask('הסבר על תחתית כפולה'), bare = ask('פטיש');
      const q1 = ask('תשאל אותי'), Q = QUIZ[q1.mem.quiz.i], good = ask(String(Q[2] + 1), q1.mem), bad = ask(String((Q[2] + 1) % Q[1].length + 1), q1.mem);
      const q2 = ask('עוד שאלה', good.mem);
      return { atr: [atr.intent, atr.text.startsWith('ATR (')], ham: [ham.intent, /^פטיש \(Hammer\)/.test(ham.text)], dbl: [dbl.intent, dbl.text.startsWith('תחתית כפולה')], bare: bare.intent,
        quiz: [q1.intent, q1.text.includes(Q[0]), good.intent, good.text.startsWith('✓ נכון'), bad.text.startsWith('✗ לא נכון'), !good.mem.quiz, q2.intent, q2.mem.quiz.i !== q1.mem.quiz.i] };
    });
    assert.deepStrictEqual(r, { atr: ['academy', true], ham: ['academy', true], dbl: ['academy', true], bare: 'academy', quiz: ['quiz', true, 'quiz_ans', true, true, true, 'quiz', true] });
  } finally { await close(); }
});

test('ממשק: שליחה במקלדת, בועות, כרטיס נעוץ מתעדכן, והסרה עוברת קודם לארכיון', async () => {
  const { page, errors, close } = await openApp();
  try {
    await goSector(page, 'agents');
    await page.click('button:has-text("💬 שיחה")');
    await page.fill('#chIn', 'מה המחיר של הזהב?');
    await page.press('#chIn', 'Enter');
    await page.waitForFunction(() => !CHAT.busy && CHAT.msgs.length === 2, null, { timeout: 15000 });
    assert.strictEqual(await page.locator('#chLog .ch-b.me').count(), 1);
    assert.match(await page.locator('#chLog .ch-b.bot .ch-meta').last().textContent(), /נכון ל-\d\d:\d\d:\d\d, מקור: /);
    // חץ למעלה מחזיר את השאלה הקודמת
    await page.press('#chIn', 'ArrowUp');
    assert.strictEqual(await page.inputValue('#chIn'), 'מה המחיר של הזהב?');
    // נעיצה
    await page.click('#chLog button:has-text("נעץ")');
    assert.strictEqual(await page.evaluate(() => appData.chatPins.length), 1);
    await page.evaluate(() => { CHAT.pinRes = {}; return chatPinTick(); });
    assert.match(await page.locator('#chPins .ch-pin').first().textContent(), /המחיר של הזהב עכשיו: .*נכון ל-/s);
    // נשמר אחרי טעינה מחדש
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem(MD_KEY)).chatPins.length);
    assert.strictEqual(saved, 1);
    // הסרה: קודם לארכיון
    await page.click('#chPins button[aria-label="הסר כרטיס"]');
    await page.waitForFunction(() => appData.chatPins.length === 0, null, { timeout: 5000 });
    const arch = await page.evaluate(async () => { const r = await archGet('chatPins'); return r && r.data.map(p => p.q); });
    assert.deepStrictEqual(arch, ['מה המחיר של הזהב?']);
    assert.deepStrictEqual(errors, []);
  } finally { await close(); }
});

test('המנוע טהור: בלי DOM, רשת, אחסון או שמות גלובליים של המערכת (אפשר להעתיק כמו שהוא)', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'js/committee/chat-engine.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  // שם גלובלי = לא אחרי נקודה (A.GLOSS מתוך ctx מותר)
  for (const w of ['document', 'window', 'appData', 'localStorage', 'indexedDB', 'fetch', 'fetchT', 'hj', 'SIG', 'AN', 'LT', 'MP', 'ASSET_PROFILES', 'GLOSS', 'QUIZ', 'LESSONS', 'smcLevels', 'analyze', 'setInterval', 'setTimeout'])
    assert.ok(!new RegExp('(^|[^.\\w$])' + w + '\\b').test(src), 'נמצא במנוע: ' + w);
  assert.ok(!/\$\(/.test(src.replace(/\$\{/g, '')), 'נמצא במנוע: $(');
});
