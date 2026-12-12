// בדיקות לשולחן היומי (6 התפקידים): לוגיקה טהורה על נרות בנויים ידנית, ואז הרצה מלאה בדפדפן.
const test = require('node:test');
const assert = require('node:assert');
const { openApp, shutdown, goSector } = require('./helpers/page');

let app;
test.before(async () => { app = await openApp(); });
test.after(async () => { await app.close(); await shutdown(); });
const ev = (fn, arg) => app.page.evaluate(fn, arg);

test('תכנון יציאה: סטופ באמצע הטווח, TP1/2/3 ב-1R/2R/3R, לשני הכיוונים', async () => {
  const r = await ev(() => ({ L: ddPlan(1, 110, 108, 100), S: ddPlan(-1, 98, 108, 100), tight: ddPlan(1, 100.01, 100.02, 100) }));
  assert.strictEqual(r.L.stop, 104); assert.deepStrictEqual(r.L.tp, [116, 122, 128]);
  assert.strictEqual(r.S.stop, 104); assert.deepStrictEqual(r.S.tp, [92, 86, 80]);
  assert.strictEqual(r.tight.ok, false, 'סטופ צמוד מדי חייב להיפסל');
});

test('מנהל סיכונים: מידע בלבד (מרחק לסטופ, R לכל יעד, גודל טווח הפתיחה), בלי כלל $5 ובלי דולרים', async () => {
  const r = await ev(() => ({ k: ddRisk(ddPlan(1, 110, 108, 100), { h: 108, l: 100 }), none: ddRisk({ ok: false }), noOr: ddRisk(ddPlan(1, 110, 108, 100)) }));
  assert.deepStrictEqual(Object.keys(r.k).sort(), ['orPct', 'orSize', 'riskPct', 'rr', 'tpR']);
  assert.strictEqual(+r.k.riskPct.toFixed(6), +(6 / 110 * 100).toFixed(6));
  assert.deepStrictEqual(r.k.rr, ['1:1', '1:2', '1:3']); assert.deepStrictEqual(r.k.tpR, [1, 2, 3]);
  assert.strictEqual(r.k.orSize, 8); assert.strictEqual(+r.k.orPct.toFixed(6), +(8 / 110 * 100).toFixed(6));
  assert.strictEqual(r.none, null); assert.ok(!('orSize' in r.noOr));
});

test('הליכה על נרות: הסטופ נבדק לפני היעד באותו נר (שמרני)', async () => {
  const r = await ev(() => { const pl = ddPlan(1, 110, 108, 100); return [
    ddWalk(pl, [{ h: 130, l: 103, c: 110 }]),          // נוגע בשניהם: נספר כסטופ
    ddWalk(pl, [{ h: 117, l: 109, c: 116 }, { h: 123, l: 115, c: 122 }]),
    ddWalk(pl, [{ h: 117, l: 109, c: 116 }, { h: 117, l: 103, c: 104 }])]; });
  assert.deepStrictEqual([r[0].reached, r[0].stopped], [0, true]);
  assert.deepStrictEqual([r[1].reached, r[1].stopped], [2, false]);
  assert.deepStrictEqual([r[2].reached, r[2].stopped], [1, true]);
});

test('תזמון כניסה: טווח 15 דק\', כניסה רק בנר שנסגר מחוץ לטווח, ומצבים לפי השעה', async () => {
  const r = await ev(() => {
    const t0 = Date.UTC(2026, 11, 10, 8), B = [];
    const px = [100, 101, 100.5, 101.5, 101.2, 103, 104, 105, 106];
    px.forEach((c, i) => B.push({ t: t0 + i * DD_STEP, o: c, h: i < 3 ? 102 : c + 0.2, l: i < 3 ? 99 : c - 0.2, c }));
    const m = ddIndex(B), at = k => ddSession(m, t0, t0 + k * DD_STEP);
    return { pre: at(-1).status, forming: at(2).status, waiting: at(5).status, trig: at(7), wick: ddSession(m, t0, t0 + 6 * DD_STEP - 1).status };
  });
  assert.strictEqual(r.pre, 'pre'); assert.strictEqual(r.forming, 'forming'); assert.strictEqual(r.waiting, 'waiting');
  assert.strictEqual(r.trig.status, 'triggered');
  assert.strictEqual(r.trig.trig.i, 5, 'הכניסה בנר הראשון שנסגר מעל 102');
  assert.deepStrictEqual(r.trig.or, { h: 102, l: 99 });
  assert.strictEqual(r.wick, 'waiting', 'נר שעוד לא נסגר לא נחשב כניסה');
});

test('Time Machine: 10,000 הרצות, דטרמיניסטי, והסיכויים עקביים', async () => {
  const r = await ev(() => {
    const S = []; for (let d = 0; d < 20; d++) { const s = []; let p = 100; for (let i = 0; i < DD_CFG.window; i++) { const c = p * (1 + Math.sin(d * 7 + i) * 0.002); s.push({ t: i, o: p, h: Math.max(p, c) * 1.001, l: Math.min(p, c) * 0.999, c }); p = c; } S.push(s); }
    const pool = ddPool(S), pl = ddPlan(1, 100.3, 100.4, 100), a = ddSimulate(pool, pl, 5), b = ddSimulate(pool, pl, 5);
    return { a, same: JSON.stringify(a) === JSON.stringify(b), v: ddVerdict(a) };
  });
  assert.strictEqual(r.a.replays, 10000);
  assert.ok(r.same, 'אותו seed חייב לתת אותן תוצאות');
  const [t1, t2, t3] = r.a.pTP;
  assert.ok(t1 >= t2 && t2 >= t3, 'TP2 לא יכול להיות סביר יותר מ-TP1');
  assert.ok(Math.abs(t1 + r.a.pStop + r.a.pNeither - 1) < 1e-9, 'TP1 + סטופ + אף אחד = 100%');
  assert.ok(typeof r.v.t === 'string' && r.v.t.length);
});

test('בדפדפן: השולחן היומי טוען 6 נכסים, מריץ Time Machine ובלי שגיאות', async () => {
  await goSector(app.page, 'signals');
  await app.page.waitForFunction(() => Object.keys(DDUI.res).length === 6 && !DDUI.busy, null, { timeout: 60000 });
  const r = await ev(() => Object.values(DDUI.res).map(x => ({ a: x.asset, fail: !!x.fail, an: Object.keys(x.anchors || {}), sim: Object.values(x.anchors || {}).some(s => s.sim && s.sim.replays === 10000) })));
  assert.deepStrictEqual(r.map(x => x.a).sort(), ['BTCUSD', 'ETHUSD', 'NAS100', 'US500', 'XAGUSD', 'XAUUSD']);
  assert.ok(r.every(x => !x.fail), 'נכס בלי מקור: ' + JSON.stringify(r));
  assert.deepStrictEqual(r.find(x => x.a === 'NAS100').an, ['ny'], 'למדד יש רק עוגן ניו יורק');
  assert.ok(r.some(x => x.sim), 'אף Time Machine לא רץ');
  for (const a of ['XAUUSD', 'NAS100']) await ev(a => ddPick(a), a);
  assert.match(await app.page.$eval('#ddRoot', e => e.innerText), /מנהל סיכונים/);
  assert.doesNotMatch(await app.page.$eval('#ddRoot', e => e.innerText), /\$5|מושהה|לוט/, 'שארית של כלל ה-$5');
  assert.deepStrictEqual(app.errors, [], app.errors.join('\n'));
});

test('מדדי הקשר (VIX, דולר): ערך ושינוי מהקובץ; קובץ חסר = "לא זמין", בלי אומדן', async () => {
  const d0 = Date.parse('2026-12-10T14:30:00Z'), d1 = Date.parse('2026-12-11T14:30:00Z');
  const vix = { sym: '^VIX', iv: '5m', at: d1 + 6e5, t: [d0, d0 + 3e5, d1, d1 + 3e5], o: [17, 17, 18, 18], h: [17, 17, 18, 18], l: [17, 17, 18, 18], c: [16.5, 17.2, 18.1, 18.4], v: [0, 0, 0, 0] };
  await app.page.route(/data\/market\/VIX\.json/, r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(vix) }));
  await app.page.route(/data\/market\/DXY\.json/, r => r.fulfill({ status: 404, body: 'nope' }));
  const r = await ev(async () => { await ctxLoad(true); ddRender(); return { vix: CTX.d.vix, dxy: CTX.d.dxy, txt: document.getElementById('ddRoot').innerText, bad: ctxParse({ t: [1], c: [null] }) }; });
  assert.strictEqual(r.vix.v, 18.4); assert.strictEqual(r.vix.prev, 17.2); assert.strictEqual(+r.vix.ch.toFixed(6), 1.2); assert.strictEqual(r.vix.t, d1 + 3e5);
  assert.strictEqual(r.dxy, null); assert.strictEqual(r.bad, null);
  assert.match(r.txt, /הקשר בלבד \(לא משפיע על איתותים\)/);
  assert.match(r.txt, /מדד הדולר: לא זמין/);
  await app.page.unroute(/data\/market\/VIX\.json/); await app.page.unroute(/data\/market\/DXY\.json/);
});

test('איתות שולחן: ציון Time Machine ודרגה, R בשלישים בלי הזזת סטופ, יומן סטטוס', async () => {
  const r = await ev(() => {
    const g = [ddScore({ pTP: [0.6049] }), ddScore(null), ddGrade(60), ddGrade(59), ddGrade(50), ddGrade(49), ddGrade(null)];
    const pl = ddPlan(1, 110, 108, 100); // סיכון 6, יעדים 116/122/128
    const o = [ddOutcome(pl, { reached: 0, stopped: true, last: 104 }, false), ddOutcome(pl, { reached: 1, stopped: true, last: 104 }, false), ddOutcome(pl, { reached: 3, stopped: false, last: 128 }, false),
      ddOutcome(pl, { reached: 1, stopped: false, last: 119 }, false), ddOutcome(pl, { reached: 1, stopped: false, last: 119 }, true), ddOutcome(pl, null, false)];
    const t0 = Date.parse('2026-11-02T08:00:00Z'), now = t0 + 40 * 6e4, before = appData.signals.length;
    const res = w => ({ scan: { atr: 1.5 }, anchors: { london: { status: 'triggered', t0, plan: pl, trig: { t: t0 + 30 * 6e4, d: 1 }, walk: w, sim: { pTP: [0.62, 0.4, 0.2], pStop: 0.3, replays: 10000 }, sessions: 20 }, ny: { status: 'pre' } } });
    const fresh = ddRegister('XAUUSD', res({ reached: 1, stopped: false, last: 119 }), now);
    ddRegister('XAUUSD', res({ reached: 1, stopped: false, last: 119 }), now + 6e4);  // בלי שינוי: אין רשומה חדשה ביומן
    ddRegister('XAUUSD', res({ reached: 1, stopped: true, last: 104 }), now + 12e4);
    const s = appData.signals.find(z => z.key === 'DD|XAUUSD|london|' + t0);
    const late = ddRegister('XAUUSD', { scan: { atr: 1 }, anchors: { ny: { status: 'triggered', t0: t0 - 864e5, plan: pl, trig: { t: t0 - 864e5 }, walk: null, sim: null, sessions: 3 } } }, now);
    const s2 = appData.signals.find(z => z.key === 'DD|XAUUSD|ny|' + (t0 - 864e5));
    return { g, o, fresh: fresh.length, added: appData.signals.length - before, s: { score: s.score, grade: s.grade, st: s.st, stage: s.stage, R: s.R, done: s.done, src: s.src, log: s.log.map(l => [l.from, l.to, l.stage]) },
      s2: { score: s2.score, grade: s2.grade, src: s2.src, st: s2.st }, late: late.length, saved: JSON.parse(localStorage.getItem('multiDeskV31')).signals.some(z => z.key === s.key) };
  });
  assert.deepStrictEqual(r.g, [60, null, 'A', 'B', 'B', 'C', 'N']);
  assert.deepStrictEqual(r.o.map(x => [x.st, x.stage, x.R, x.done]), [['sl', 0, -1, true], ['tp1', 1, -0.33, true], ['tp3', 3, 2, true], ['open', 1, 1.33, false], ['exp', 1, 1.33, true], ['open', 0, 0, false]]);
  assert.strictEqual(r.fresh, 1); assert.strictEqual(r.added, 2);
  assert.deepStrictEqual(r.s, { score: 62, grade: 'A', st: 'tp1', stage: 1, R: -0.33, done: true, src: 'live', log: [[null, 'open', 1], ['open', 'tp1', 1]] });
  assert.deepStrictEqual(r.s2, { score: null, grade: 'N', src: 'backfill', st: 'exp' }); assert.strictEqual(r.late, 0);
  assert.ok(r.saved, 'האיתות לא נשמר');
  // כל הסקטורים וחלון האיתות עובדים עם איתות שולחן בהיסטוריה
  for (const id of ['signals', 'performance', 'arena', 'lab', 'achieve', 'home', 'agents', 'protect']) { await goSector(app.page, id); await app.page.waitForTimeout(200); }
  await ev(() => { SF.hAll = true; renderSignalsUI(); openSig(appData.signals.find(z => z.eng === 'DD' && z.log && z.log.length === 2).key); });
  assert.match(await app.page.$eval('#sigBody', e => e.innerText), /יומן סטטוס[\s\S]*TP1/);
  await ev(() => closeSig());
  assert.deepStrictEqual(app.errors, [], app.errors.join('\n'));
});
