// בדיקות לוועדת 6 התפקידים (js/committee/six.js) ולחישובי המבנה (js/charts/structure.js).
const test = require('node:test');
const assert = require('node:assert');
const { openApp, shutdown, goSector } = require('./helpers/page');

let app;
test.before(async () => { app = await openApp(); });
test.after(async () => { await app.close(); await shutdown(); });
const ev = (fn, arg) => app.page.evaluate(fn, arg);

test('מבנה: FVG, BOS, נזילות, פיבו ומספרים עגולים על נרות ידניים', async () => {
  const r = await ev(() => {
    const B = [{ t: 0, o: 100, h: 101, l: 99, c: 100 }, { t: 1, o: 100, h: 106, l: 100, c: 105 }, { t: 2, o: 105, h: 108, l: 103, c: 107 }, { t: 3, o: 107, h: 109, l: 104, c: 108 }];
    const up = sxFvg(B);
    const Z = []; const px = [100, 102, 104, 103, 101, 99, 101, 103, 105, 104, 102, 100, 102, 104, 106, 108, 110, 109, 107, 106, 108, 111, 113];
    px.forEach((c, i) => Z.push({ t: i * 36e5, o: c, h: c + 0.5, l: c - 0.5, c }));
    return { up, bos: sxBos(Z, 2), fib: sxFib(Z, 20), step: [sxRoundStep(4210), sxRoundStep(91000), sxRoundStep(52.3)],
      liq: sxLiquidity([{ h: 1, l: 0 }, { h: 1, l: 0 }, { h: 2, l: 1 }, { h: 5, l: 4 }, { h: 2, l: 1 }, { h: 1, l: 0 }, { h: 1, l: 0 }, { h: 2, l: 1 }, { h: 5.01, l: 4 }, { h: 2, l: 1 }, { h: 1, l: 0 }, { h: 1, l: 0 }].map((b, i) => ({ t: i, o: b.l, c: b.h, ...b })), 0.1) };
  });
  assert.strictEqual(r.up.length, 1); assert.strictEqual(r.up[0].d, 1); assert.deepStrictEqual([r.up[0].lo, r.up[0].hi], [101, 103]);
  assert.ok(r.bos && r.bos.d === 1, 'שבירה כלפי מעלה: ' + JSON.stringify(r.bos));
  assert.ok(r.fib && r.fib.lv.length === 4);
  assert.deepStrictEqual(r.step, [50, 500, 0.5]);
  assert.ok(r.liq.some(g => g.side === 'hi' && g.n === 2), 'שני גבוהים שווים = נזילות');
});

test('Time Machine של הוועדה: דטרמיניסטי וסכומים עקביים', async () => {
  const r = await ev(() => {
    const bars = []; let p = 100; const t0 = Date.UTC(2026, 10, 1);
    for (let i = 0; i < 288 * 10; i++) { const c = p * (1 + Math.sin(i * 1.7) * 0.002); bars.push({ t: t0 + i * DD_STEP, o: p, h: Math.max(p, c) * 1.001, l: Math.min(p, c) * 0.999, c }); p = c; }
    const pool = cm6Pool(bars), tr = { d: 1, e: p, sl: p * 0.99, tp: [p * 1.01, p * 1.02, p * 1.03] }, now = bars[bars.length - 1].t + DD_STEP;
    const a = cm6Sim(pool, tr, p, now, 48), b = cm6Sim(pool, tr, p, now, 48);
    return { a, same: JSON.stringify(a) === JSON.stringify(b) };
  });
  assert.ok(r.same);
  assert.strictEqual(r.a.replays, 10000);
  assert.ok(r.a.pTP[0] >= r.a.pTP[1] && r.a.pTP[1] >= r.a.pTP[2]);
  assert.ok(Math.abs(r.a.pTP[0] + r.a.pStop + r.a.pNeither - 1) < 1e-9);
});

test('ניהול עסקה: אחרי TP1 הסטופ עובר לכניסה', async () => {
  const r = await ev(() => {
    const tr = { d: 1, e: 100, sl: 98, tp: [102, 104, 106], t: 0 }, b = (t, h, l, c) => ({ t: t * DD_STEP, o: c, h, l, c });
    return [cm6Walk(tr, [b(0, 102.5, 99, 102), b(1, 101, 99.9, 100)], 1e9), cm6Walk(tr, [b(0, 101, 97, 98)], 1e9), cm6Walk(tr, [b(0, 104.2, 99, 104), b(1, 104, 101.9, 102)], 1e9)];
  });
  assert.deepStrictEqual([r[0].reached, r[0].stopped, r[0].stopAt], [1, true, 1], 'TP1 ואז חזרה לכניסה = איזון');
  assert.deepStrictEqual([r[1].reached, r[1].stopped], [0, true]);
  assert.deepStrictEqual([r[2].reached, r[2].stopped, r[2].stopAt], [2, true, 2], 'אחרי TP2 הסטופ ב-TP1');
});

test('בדפדפן: "בדוק איתות זה" מריץ את הוועדה, בלי חסימה ובלי שגיאות', async () => {
  await goSector(app.page, 'signals');
  await app.page.waitForFunction(() => document.querySelector('#cm6Root .card'), null, { timeout: 30000 });
  // עסקה מהשולחן היומי או בנויה ידנית מהמחיר האחרון (לא תלוי בכך שיש איתות חי כרגע)
  const r = await ev(async () => {
    const bd = await ddBars('XAUUSD', false), px = bd.bars[bd.bars.length - 1].c, rk = px * 0.004;
    const tr = { src: 'dd', key: 'test|XAUUSD', asset: 'XAUUSD', d: 1, e: px, sl: px - rk, tp: [px + rk, px + 2 * rk, px + 3 * rk], rs: [1, 2, 3], tf: 'M5', ct: Date.now() - 6e5, t: Date.now() - 3e5, label: 'בדיקה' };
    await cm6Run(tr, true);
    const c = CM6.cur;
    return { err: CM6.err, ok: !!c, v: c && c.v, total: c && c.total, g: c && c.grade, roles: c && Object.keys(c.roles), opts: c && c.opts.length, rev: cm6Data().rev.length,
      html: document.getElementById('cm6Root').innerText };
  });
  assert.strictEqual(r.err, '');
  assert.ok(r.ok, 'הוועדה לא החזירה תוצאה');
  assert.ok(['go', 'wait', 'no'].includes(r.v));
  assert.ok(r.total >= 0 && r.total <= 100);
  assert.ok(['A', 'B', 'C'].includes(r.g));
  assert.deepStrictEqual(r.roles, ['scan', 'news', 'time', 'exit', 'tm', 'risk']);
  assert.strictEqual(r.opts, 7, 'כל 7 הבדיקות האופציונליות פעילות כברירת מחדל');
  assert.ok(r.rev >= 1);
  assert.match(r.html, /ועדת 6 התפקידים/);
  assert.match(r.html, /לבצע|לחכות|לוותר/);
  // כיבוי בדיקה אופציונלית
  const off = await ev(async () => { cm6OptToggle('fib'); await new Promise(res => { const w = () => CM6.busy ? setTimeout(w, 50) : res(); setTimeout(w, 50); }); return CM6.cur.opts.map(o => o.id); });
  assert.ok(!off.includes('fib'));
  await ev(() => cm6OptToggle('fib'));
  // ניהול חי
  await ev(() => cm6Live());
  assert.match(await app.page.$eval('#cm6Root', e => e.innerText), /ניהול עסקאות פתוחות/);
  // הכפתור מופיע על כרטיסי איתות (אם יש איתות חי) ולא נשאר שום "חסימה" של הוועדה הישנה
  const blocked = await ev(() => typeof skillGate + typeof skBlocked + typeof cmBadge + typeof committee);
  assert.strictEqual(blocked, 'undefinedundefinedundefinedundefined');
  const home = await (async () => { await goSector(app.page, 'home'); return app.page.$eval('#sector-home', e => e.innerText); })();
  assert.doesNotMatch(home, /הוועדה חסמה/);
  assert.deepStrictEqual(app.errors, [], app.errors.join('\n'));
});
