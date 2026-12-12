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

// ---------- שלב 3: שאר הגלאים, תקציב קשב, למידה ותעודה ----------
test('תקציב קשב: 3 בשעה, חריג תמיד עובר, שקט/פוקוס/פוזיציה פתוחה', async () => {
  const r = await ev(() => {
    const F = flData(), now = Date.now(), keepS = appData.signals; FLE.queue = []; F.irr = {}; F.mute = {};
    F.log = [1, 2, 3].map(i => ({ id: 'x' + i, det: 'level', pop: 1, popT: now - i * 6e5, exc: false }));
    const n = { det: 'level', exc: false }, x = { det: 'event', exc: true }, c = flCfg(); c.mode = 'normal'; c.budget = 3;
    const full = flAttend(n, now), exc = flAttend(x, now); F.log = []; const free = flAttend(n, now);
    c.mode = 'quiet'; const q = [flAttend(n, now), flAttend(x, now)]; c.mode = 'focus'; const f = [flAttend(n, now), flAttend(x, now)]; c.mode = 'normal';
    appData.signals = [{ key: 'k1', asset: 'XAUUSD', taken: true, done: false, st: 'open', e: 100, sl: 99, d: 1, tf: 'H1' }];
    const pos = [flAttend(n, now), flAttend(x, now)]; appData.signals = keepS;
    return { full, exc, free, q, f, pos };
  });
  assert.strictEqual(r.full, false, 'כבר 3 קפיצות בשעה האחרונה');
  assert.strictEqual(r.exc, true); assert.strictEqual(r.free, true);
  assert.deepStrictEqual(r.q, [false, false]); assert.deepStrictEqual(r.f, [false, true]); assert.deepStrictEqual(r.pos, [false, true]);
});

test('למידה: מדידה אחרי 6 נרות, הנמכה, השתקה אוטומטית ותעודה', async () => {
  const r = await ev(() => {
    const F = flData(), now = Date.now(), t0 = Math.floor(now / 36e5) * 36e5 - 10 * 36e5, keep = FLE.k.XAUUSD;
    const bars = []; for (let i = 0; i < 300; i++) { const t = t0 - (290 - i) * 36e5, c = 100 + (i > 290 ? (i - 290) * .5 : 0); bars.push({ t, tc: t + 36e5 - 1, o: c, h: c + .1, l: c - .1, c, v: 1 }); }
    FLE.k.XAUUSD = { t: now, data: bars };
    F.log = [{ id: 'm1', det: 'level', a: 'XAUUSD', t: t0 + 1, px: 100, atr: 1, out: null }, { id: 'm2', det: 'level', a: 'XAUUSD', t: now - 36e5, px: 100, atr: 1, out: null }];
    flEval(now); const o1 = F.log[0].out, o2 = F.log[1].out; FLE.k.XAUUSD = keep;
    F.irr = { vol: 3 }; F.mute = {};
    F.log = Array.from({ length: 30 }, (_, i) => ({ id: 's' + i, det: 'ema', out: { mv: .2, ok: i < 5 ? 1 : 0 } })).concat(Array.from({ length: 4 }, (_, i) => ({ id: 'q' + i, det: 'sess', out: { mv: 2, ok: 1 } })));
    const low = flDetState('vol').low, auto = flDetState('ema').muted, sess = flDetState('sess');
    flMuteCycle('ema'); const forced = flDetState('ema').muted; flMuteCycle('ema'); flMuteCycle('ema');
    AG.view = 'floor'; agRender(); const cert = $('flCert').innerText;
    return { o1, o2, low, auto, forced, sessMuted: sess.muted, cert };
  });
  assert.ok(r.o1 && r.o1.ok === 1 && r.o1.mv >= 1, 'המחיר זז 3 ATR בנרות שאחרי: מועיל');
  assert.strictEqual(r.o2, null, 'עוד לא עברו 6 נרות: לא נמדד');
  assert.ok(r.low, '3 "לא רלוונטי" מנמיכים');
  assert.ok(r.auto, '30 דגימות ו-17% מועיל: מושתק אוטומטית');
  assert.strictEqual(r.forced, false, 'הפעלה ידנית גוברת');
  assert.strictEqual(r.sessMuted, false);
  assert.match(r.cert, /אין מספיק נתונים/);
  assert.match(r.cert, /17%/);
  assert.match(r.cert, /מושתק אוטומטית/);
  await ev(() => { flData().log = []; flData().irr = {}; flData().mute = {}; });
});

test('פוזיציה פתוחה ליד הסטופ = חריג; מקור שנפל = הבחנה בלי מחיר', async () => {
  const r = await ev(() => {
    const keepS = appData.signals, keepK = FLE.k.XAUUSD, now = Date.now(), I = flIndA('XAUUSD');
    if (!I) return { skip: true };
    appData.signals = [{ key: 'kp', asset: 'XAUUSD', taken: true, done: false, st: 'open', e: I.px + I.atr * 0.8, sl: I.px - I.atr * 0.2, d: 1, tf: 'H1' }];
    const p = flDetPos(now); appData.signals = keepS;
    FLE.k.ZZ = { t: now, fail: true }; ASSET_PROFILES.ZZ = { short: 'בדיקה', src: [{ label: 'X' }] };
    const s = flDetSrc(now); delete FLE.k.ZZ; delete ASSET_PROFILES.ZZ;
    return { p: p[0] && { exc: p[0].exc, ag: p[0].ag, t: p[0].title }, s: s.find(o => o.a === 'ZZ') };
  });
  if (r.skip) return;
  assert.ok(r.p && r.p.exc, 'R = -0.8: חריג'); assert.strictEqual(r.p.ag, 'risk'); assert.match(r.p.t, /-0\.80R/);
  assert.ok(r.s && r.s.px === null && /אין נתונים/.test(r.s.title));
});

// ---------- שלב 4: דיון ושופט ----------
test('דיון: שני צדדים מגורמי cmtCore, בחירה נשמרת ונפתרת ביעד/סטופ', async () => {
  const r = await ev(() => {
    const keepR = LV.res, keepK = FLE.k.XAUUSD, F = flData(); F.judge = [];
    const mkP = (v, R) => ({ v, score: 60, R });
    LV.res = { XAUUSD: { t: 5, SC: [
      { id: 1, name: 'א', d: 1, e: 100, s: 99, tp: [101.5], P: mkP('לחכות', [{ id: 'rr', w: 12, txt: 'R:R טוב' }, { id: 'trend4', w: 4, txt: 'מגמה' }, { id: 'event', w: -10, txt: 'אירוע' }, { id: 'rsi', w: -3, txt: 'RSI' }]) },
      { id: 2, name: 'ב', d: 1, e: 100, s: 99, tp: [101.5], P: mkP('לבצע', [{ id: 'rr', w: 12, txt: 'R:R' }, { id: 'rsi', w: -3, txt: 'RSI' }]) }] } };
    const D = flDebate('XAUUSD', 0), none = flDebate('XAUUSD', 1);
    const t0 = Date.now() - 20 * 36e5, bars = [];
    [[100.5, 100.8, 100.3], [100.2, 100.4, 99.9], [100.4, 101.0, 100.2], [101.2, 101.7, 101.0]].forEach(([c, h, l], i) => { const t = Math.floor(t0 / 36e5) * 36e5 + (i + 1) * 36e5; bars.push({ t, tc: t + 36e5 - 1, o: c, h, l, c }); });
    flJudge(D, 'con'); const dup = flJudge(D, 'pro'); F.judge[0].t = t0;
    FLE.k.XAUUSD = { t: Date.now(), data: bars }; flJudgeEval(Date.now());
    const j = F.judge[0], S = flJudgeStats();
    FLE.cur = null; flDebOpen('XAUUSD', 0); const side = $('flSide').innerText, before = /הוועדה \(cmtCore\) אמרה/.test(side);
    flDebPick('pro'); const after = $('flSide').innerText; flDebClose();
    LV.res = keepR; FLE.k.XAUUSD = keepK; F.judge = [];
    return { pro: D && D.pro.ag, con: D && D.con.ag, sums: D && [D.pro.sum, D.con.sum], cm: D && D.cm, none, dup, res: j.res, S, before, after };
  });
  assert.strictEqual(r.pro, 'exit'); assert.strictEqual(r.con, 'news'); assert.deepStrictEqual(r.sums, [16, -13]);
  assert.strictEqual(r.cm, 'con', '"לחכות" נספר כנגד');
  assert.strictEqual(r.none, null, 'צד נגד חלש מ-8: אין דיון');
  assert.strictEqual(r.dup, false, 'אותה החלטה לא נשמרת פעמיים');
  assert.deepStrictEqual([r.res.r, r.res.right], ['tp', 'pro'], 'מילוי ב-100 ואז 101.7 ≥ יעד 101.5');
  assert.deepStrictEqual([r.S.res, r.S.me, r.S.cm, r.S.dis], [1, 0, 0, 0], 'שנינו אמרנו נגד, והיעד הושג: שנינו טעינו, אין מחלוקת');
  assert.ok(!r.before, 'פסק הוועדה מוסתר לפני הבחירה');
  assert.match(r.after, /הוועדה \(cmtCore\) אמרה: לחכות/);
});
