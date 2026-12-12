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

// ---------- שלב 2: מנוע "שים לב" ----------
test('גלאים: כל הבחנה עם ראיות מספריות, ובלי נתונים אין הבחנה', async () => {
  const r = await ev(() => {
    const N = 400, flat = Array(N).fill(95), mk = (o) => Object.assign({ px: 100, atr: 1, atrAvg: 1, n: N, X: { H: flat, L: flat, C: flat, T: flat.map((_, i) => i * 36e5) }, an: { res: [{ p: 100.2, n: 2 }], sup: [] }, e50: Array(N).fill(99), e200: Array(N).fill(98) }, o);
    const now = Date.now(), lv = flDetLevel('XAUUSD', mk({}), now), far = flDetLevel('XAUUSD', mk({ an: { res: [{ p: 101, n: 2 }], sup: [] } }), now);
    delete flData().st.BTCUSD;
    const v1 = flDetVol('BTCUSD', mk({ atr: 2, atrAvg: 1 }), now), v2 = flDetVol('BTCUSD', mk({ atr: 2, atrAvg: 1 }), now);
    const st = flDetEma('ETHUSD', mk({ px: 104, e50: Array(N).fill(100) }), now);
    const e2 = Array(N).fill(98); e2[N - 1] = 100.5; const cross = flDetEma('ETHUSD', mk({ e200: e2, e50: Array(N).fill(99), px: 99 }), now);
    return { lv: lv && { title: lv.title, ev: lv.ev.length, d: lv.ev.find(e => e[0] === 'מרחק')[1], ag: lv.ag }, far, none: flDetLevel('XAUUSD', null, now), v1: v1 && v1.title, v2,
      st: st && st.title, cross: cross && cross.title };
  });
  assert.ok(r.lv, 'מחיר 0.2 ATR מהתנגדות = הבחנה');
  assert.match(r.lv.d, /= 0\.20 ATR/);
  assert.ok(r.lv.ev >= 4); assert.strictEqual(r.lv.ag, 'scan');
  assert.strictEqual(r.far, null, '1 ATR מהרמה: אין הבחנה');
  assert.strictEqual(r.none, null, 'בלי נתונים: אין הבחנה');
  assert.match(r.v1, /גבוהה פי 2\.00/);
  assert.strictEqual(r.v2, null, 'אותו משטר פעמיים: רק הבחנה אחת');
  assert.match(r.st, /מתוח 4\.0 ATR/);
  assert.match(r.cross, /צלב מוות/);
});

test('אירוע מאקרו: חריג בתוך 30 דקות; שינוי פסק ועדה', async () => {
  const r = await ev(() => {
    const E = BASE_EVENTS[0], o = flDetEvents(E.ts - 20 * 6e4), o2 = flDetEvents(E.ts - 100 * 6e4), o3 = flDetEvents(E.ts - 3 * 36e5);
    const keep = LV.res; flData().seenV = {};
    LV.res = { XAUUSD: { t: 1, SC: [{ id: 1, name: 'המשך מגמה', P: { v: 'לבצע', score: 70, R: [{ id: 'e200', w: 9, txt: 'מעל EMA200' }] } }] } };
    const a = flDetVerdict(Date.now()); LV.res.XAUUSD.t = 2; LV.res.XAUUSD.SC[0].P = { v: 'לוותר', score: 40, R: [{ id: 'rr', w: -22, txt: 'R:R גרוע' }] };
    const b = flDetVerdict(Date.now()); LV.res = keep;
    return { n: o.length, exc: o[0] && o[0].exc, ag: o[0] && o[0].ag, exc2: o2[0] && o2[0].exc, n3: o3.length, a: a.length, b: b[0] && b[0].title, bag: b[0] && b[0].ag };
  });
  assert.strictEqual(r.n, 1, 'אירוע אחד שמשפיע על כמה נכסים = הבחנה אחת');
  assert.ok(r.exc); assert.strictEqual(r.ag, 'news');
  assert.strictEqual(r.exc2, false); assert.strictEqual(r.n3, 0, '3 שעות לפני: עוד לא');
  assert.strictEqual(r.a, 0, 'בפעם הראשונה רק נרשם מה ראית');
  assert.match(r.b, /לבצע ← לוותר/); assert.strictEqual(r.bag, 'exit', 'הגורם החזק (R:R) שייך למתכנן היציאות');
});

test('קפיצת דמות עם בועה, ו"לא רלוונטי" נרשם', async () => {
  await ev(() => { AG.view = 'floor'; flCfg().mode = 'normal'; FLE.cur = null; FLE.queue = []; flData().log = []; agRender(); });
  await app.page.waitForFunction(() => FLE.k.XAUUSD && !FLE.busy, null, { timeout: 15000 });
  await ev(() => { if (!FLE.cur) { flScan(); flPopNext(); } });
  const has = await ev(() => !!FLE.cur);
  if (has) {
    await app.page.waitForSelector('.fl-pop');
    const det = await ev(() => flObsById(FLE.cur).det), before = await ev(d => flData().irr[d] || 0, det);
    await app.page.click('.fl-pop button:nth-child(3)');
    assert.strictEqual(await ev(d => flData().irr[d], det), before + 1);
  }
  assert.ok((await ev(() => flData().log.length)) > 0, 'הסריקה מצאה הבחנות בנתוני הבדיקה');
  assert.deepStrictEqual(app.errors, []);
});
