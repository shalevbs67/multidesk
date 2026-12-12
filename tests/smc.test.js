// בדיקות SMC (js/signals/smc-checks.js + smc-ui.js): כל כלל על נרות בנויים ידנית עם תוצאה צפויה מדויקת,
// שוויון פלט של Market Structure לפני ואחרי החילוץ ל-msAt, ובדיקת התצוגה עם המתגים דלוקים וכבויים.
const test = require('node:test');
const assert = require('node:assert');
const { openApp, shutdown, goSector } = require('./helpers/page');

let app;
test.before(async () => { app = await openApp(); });
test.after(async () => { await app.close(); await shutdown(); });
const ev = (fn, arg) => app.page.evaluate(fn, arg);

// נר שטוח: גוף 100, טווח 99-101
const FLAT = `const flat=(t,o)=>Object.assign({t:t*3e5,o:100,h:101,l:99,c:100},o||{});`;

test('נזילות: שני שיאים בטווח 0.1×ATR = EQH; שיא רחוק לא מצטרף; סוויפ ושבירה', async () => {
  const r = await ev(FLAT + `;(${() => {
    const mk = extra => { const B = []; for (let i = 0; i < 60; i++) B.push(flat(i)); B[20].h = 110; B[35].h = 110.15; B[48].h = 105; Object.assign(B, extra || {}); return smcEqual(smcX(B), 2); };
    const base = mk();
    const swept = mk({ 58: flat(58, { h: 111, c: 100 }) });       // עבר את הרמה וסגר חזרה מתחתיה
    const broken = mk({ 57: flat(57, { h: 111, c: 110.5 }) });    // נסגר מעל הרמה
    const wide = (() => { const B = []; for (let i = 0; i < 60; i++) B.push(flat(i)); B[20].h = 110; B[35].h = 110.25; return smcEqual(smcX(B), 2); })();
    return { base, swept, broken, wide };
  }})()`.replace(/^/, ''));
  assert.strictEqual(r.base.length, 1);
  assert.deepStrictEqual({ type: r.base[0].type, level: r.base[0].level, n: r.base[0].n, idx: r.base[0].idx, status: r.base[0].status }, { type: 'eqh', level: 110.15, n: 2, idx: [20, 35], status: 'active' });
  assert.strictEqual(r.swept[0].status, 'swept'); assert.strictEqual(r.swept[0].sweptT, 58 * 3e5);
  assert.strictEqual(r.broken[0].status, 'broken');
  assert.deepStrictEqual(r.wide, [], 'הפרש 0.25 גדול מ-0.1×ATR(2)=0.2: לא שווים');
});

test('FVG: פער שורי 101-102 פתוח, מולא חלקית, מולא; פער קטן מ-0.25×ATR נפסל', async () => {
  const r = await ev(FLAT + `;(${() => {
    const mk = (after, small) => { const B = []; for (let i = 0; i < 29; i++) B.push(flat(i));
      B.push({ t: 29 * 3e5, o: 100, h: 106.5, l: 99.5, c: 106 });
      B.push({ t: 30 * 3e5, o: 106, h: 107.5, l: small ? 101.1 : 102, c: 107 });
      for (let i = 31; i < 40; i++) B.push({ t: i * 3e5, o: 107, h: 108, l: 106, c: 107 });
      if (after) B.push({ t: 40 * 3e5, o: 107, h: 108, l: after, c: 107 });
      return smcFvg(smcX(B)).map(z => ({ type: z.type, lo: z.lo, hi: z.hi, status: z.status, i: z.i })); };
    return { open: mk(), partial: mk(101.5), filled: mk(100.9), small: mk(null, true) };
  }})()`);
  assert.deepStrictEqual(r.open, [{ type: 'bull', lo: 101, hi: 102, status: 'open', i: 30 }]);
  assert.strictEqual(r.partial[0].status, 'partial');
  assert.strictEqual(r.filled[0].status, 'filled');
  assert.deepStrictEqual(r.small, [], 'פער 0.1 קטן מ-0.25×ATR');
});

test('Market Structure: הפלט זהה לפני ואחרי החילוץ ל-msAt, ו-BOS/CHoCH האחרון תואם לאסטרטגיה', async () => {
  const r = await ev(() => {
    let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
    const B = []; let p = 100; for (let i = 0; i < 700; i++) { const o = p; p = p * (1 + (rnd() - 0.5) * 0.02 + Math.sin(i / 40) * 0.002); const h = Math.max(o, p) * (1 + rnd() * 0.004), l = Math.min(o, p) * (1 - rnd() * 0.004); B.push({ t: i * 36e5, o, h, l, c: p, v: 1 }); }
    const X = mkX(B, 36e5);
    // העותק המקורי (לפני החילוץ), מילה במילה
    const orig = k => (X, i) => { const p = gPIV(X), C = X.C, up = p.ph1P[i] > p.ph2P[i] && p.pl1P[i] > p.pl2P[i], dn = p.ph1P[i] < p.ph2P[i] && p.pl1P[i] < p.pl2P[i], bu = C[i] > p.ph1P[i] && C[i - 1] <= p.ph1P[i - 1], bs = C[i] < p.pl1P[i] && C[i - 1] >= p.pl1P[i - 1]; if (k === 'CHoCH') return dn && bu ? 1 : up && bs ? -1 : 0; const e = gEMA(X, 200)[i]; if (up && bu && (k === 'BOS' || C[i] > e)) return 1; if (dn && bs && (k === 'BOS' || C[i] < e)) return -1; return 0; };
    const S = STR.filter(x => x.fam === 'Market Structure'); let diff = 0, fires = 0;
    S.forEach(st => { const k = st.name.split(' · ')[1], f = orig(k); for (let i = 1; i < X.n; i++) { const a = st.f(X, i), b = f(X, i); if (a !== b) diff++; if (a) fires++; } });
    const Y = smcX(B), ms = smcStructure(Y), bos = S.find(x => x.name.endsWith('· BOS')), ch = S.find(x => x.name.endsWith('· CHoCH'));
    let last = null; for (let i = Y.n - 1; i >= Y.n - 100 && !last; i--) { const b = bos.f(Y, i), c = ch.f(Y, i); if (b) last = { kind: 'BOS', d: b, i }; else if (c) last = { kind: 'CHoCH', d: c, i }; }
    return { n: S.length, diff, fires, ms: ms.last && { kind: ms.last.kind, d: ms.last.d, i: ms.last.i }, last };
  });
  assert.strictEqual(r.n, 3); assert.strictEqual(r.diff, 0, 'פלט האסטרטגיה השתנה');
  assert.ok(r.fires > 10, 'הבדיקה ריקה: האסטרטגיה לא ירתה');
  assert.deepStrictEqual(r.ms, r.last);
});

test('פיבונאצ׳י: 0.382/0.5/0.618/0.786 מהגל של analyze(), ו-3 הראשונות זהות לשלו', async () => {
  const r = await ev(() => {
    const up = smcFib({ dir: 'up', hi: 200, lo: 100 }).lv.map(x => +x.p.toFixed(6)), dn = smcFib({ dir: 'down', hi: 200, lo: 100 }).lv.map(x => +x.p.toFixed(6));
    const B = []; for (let i = 0; i < 200; i++) { const c = 100 + Math.sin(i / 15) * 10 + i * 0.05; B.push({ t: i * 36e5, o: c - 0.3, h: c + 1, l: c - 1, c, v: 1 }); }
    const a = analyze(B).fib, s = smcFib(a).lv.map(x => x.p);
    return { up, dn, same: a.lv.every((v, i) => Math.abs(v - s[i]) < 1e-9), none: smcFib(null) };
  });
  assert.deepStrictEqual(r.up, [161.8, 150, 138.2, 121.4]);
  assert.deepStrictEqual(r.dn, [138.2, 150, 161.8, 178.6]);
  assert.ok(r.same); assert.strictEqual(r.none, null);
});

test('PDH/PDL מהיום הקודם (UTC), PWH/PWL מהשבוע השלם הקודם (שני-ראשון UTC)', async () => {
  const r = await ev(() => {
    const D = (s, h, l) => ({ t: Date.parse(s + 'T00:00:00Z'), o: (h + l) / 2, h, l, c: (h + l) / 2 });
    const daily = [D('2026-11-29', 999, 1), D('2026-11-30', 120, 100), D('2026-12-03', 130, 95), D('2026-12-06', 125, 97), D('2026-12-07', 500, 2), D('2026-12-08', 140, 90)];
    const pw = smcPrevWeek(daily, Date.parse('2026-12-09T15:00:00Z'));
    const intr = []; const d0 = Date.parse('2026-12-08T00:00:00Z');
    for (let i = 0; i < 288 * 2; i++) { const day = i < 288 ? 0 : 1, c = day ? 50 : 60 + (i % 7); intr.push({ t: d0 + i * 3e5, o: c, h: c + (i === 100 ? 9 : 1), l: c - (i === 200 ? 9 : 1), c }); }
    return { pw: { h: pw.h, l: pw.l, n: pw.n, from: new Date(pw.from).toISOString(), to: new Date(pw.to).toISOString() }, pd: smcPrevDay(smcX(intr)), none: smcPrevWeek([], Date.now()), daily: smcDaily(intr).length };
  });
  assert.deepStrictEqual(r.pw, { h: 130, l: 95, n: 3, from: '2026-11-30T00:00:00.000Z', to: '2026-12-06T23:59:59.999Z' });
  assert.strictEqual(r.pd.h, 60 + (100 % 7) + 9); assert.strictEqual(r.pd.l, 60 + (200 % 7) - 9);
  assert.strictEqual(r.none, null); assert.strictEqual(r.daily, 2);
});

test('רמות פסיכולוגיות: לפי הטבלה, רק בטווח 3×ATR, ראשית מסומנת', async () => {
  const r = await ev(() => ({ x: smcPsych('XAUUSD', 3647, 5), s: smcPsych('XAGUSD', 42.3, 0.2), b: smcPsych('BTCUSD', 47000, 400), n: smcPsych('NAS100', 20480, 200), e: smcPsych('EURUSD', 1.1, 0.01), cfg: SMC_PSYCH }));
  assert.deepStrictEqual(r.x, [{ p: 3640, major: false }, { p: 3650, major: true }, { p: 3660, major: false }]);
  assert.deepStrictEqual(r.s, [{ p: 42, major: true }, { p: 42.5, major: false }]);
  assert.deepStrictEqual(r.b, [{ p: 46000, major: false }, { p: 47000, major: false }, { p: 48000, major: false }]);
  assert.deepStrictEqual(r.n, [{ p: 20000, major: true }, { p: 20500, major: false }, { p: 21000, major: true }]);
  assert.deepStrictEqual(r.e, []);
  assert.deepStrictEqual(r.cfg, { XAUUSD: [50, 10], XAGUSD: [1, 0.5], BTCUSD: [5000, 1000], ETHUSD: [500, 100], NAS100: [1000, 500], US500: [100, 50] });
});

test('הערה לאיתות: ⚠ רמה מתנגדת, ✓ רמה תומכת, ○ אחרת, בגבול 0.5×ATR, לונג ושורט', async () => {
  const r = await ev(() => {
    const L = { atr: 10, eq: [{ type: 'eqh', level: 105, status: 'active' }, { type: 'eql', level: 99, status: 'swept' }], fvg: [{ type: 'bull', lo: 92, hi: 97, status: 'open' }, { type: 'bear', lo: 101.5, hi: 102, status: 'filled' }],
      ms: { ph: 130, pl: 80 }, pd: { h: 103, l: 50 }, pw: null, psych: [{ p: 100, major: true }, { p: 101.2, major: false }], fib: { dir: 'up', lv: [{ r: .5, p: 98 }] } };
    const s = N => Object.fromEntries(Object.entries(N).map(([k, v]) => [k, v.s]));
    return { L: s(smcNote(L, 1, 101, 10)), S: s(smcNote(L, -1, 101, 10)), edge: smcNote({ ...L, eq: [{ type: 'eqh', level: 106, status: 'active' }] }, 1, 101, 10).liquidity.s, none: s(smcNote(null, 1, 1, 1)) };
  });
  assert.deepStrictEqual(r.L, { liquidity: '⚠', fvg: '✓', bos: '○', fib: '✓', psych: '✓', pdhl: '⚠', pwhl: '○' });
  assert.deepStrictEqual(r.S, { liquidity: '✓', fvg: '⚠', bos: '○', fib: '○', psych: '⚠', pdhl: '✓', pwhl: '○' });
  assert.strictEqual(r.edge, '○', 'בדיוק 0.5×ATR: לא "קרוב"');
  assert.ok(Object.values(r.none).every(v => v === '○'));
});

test('תצוגה: מתגים דלוקים מציגים הערה וגרף; כבויים = אין כלום; ציונים ואיתותים זהים בשני המצבים', async () => {
  const p = app.page;
  await goSector(p, 'signals');
  await p.waitForFunction(() => SIG[currentAsset] && SIG[currentAsset].tfs && !SIG._busy, null, { timeout: 30000 });
  const snap = () => ev(() => ({ list: liveList(currentAsset, 0, true).map(x => [x.key || x.c && x.c.t, x.c ? x.c.score : x.score]), sigs: appData.signals.map(s => [s.key, s.score, s.grade]) }));
  const on = await snap();
  await ev(() => { const s = appData.signals.find(z => z.asset === currentAsset && SIG[currentAsset].tfs[z.tf]); if (s) openSig(s.key); });
  const modal = await p.$eval('#sigModal', e => e.innerText).catch(() => '');
  await ev(() => closeSig());
  await goSector(p, 'analysis');
  await p.waitForSelector('#smcSvg', { timeout: 15000 });
  const cardOn = await p.$eval('#smcCard', e => e.style.display !== 'none' && e.innerText);
  await ev(() => { SMC_KEYS.forEach(k => appData.flags.smcChecks[k] = false); saveData(); renderSmcChart(); });
  const cardOff = await p.$eval('#smcCard', e => e.style.display === 'none' && e.innerHTML === '');
  await goSector(p, 'signals'); await ev(() => renderSignalsUI());
  const off = await snap(), sigOff = await p.$eval('#sigRoot', e => e.innerText);
  await ev(() => { SMC_KEYS.forEach(k => appData.flags.smcChecks[k] = true); saveData(); });
  assert.match(modal, /בדיקות SMC/);
  assert.match(cardOn, /רמות SMC על הגרף/);
  assert.ok(cardOff, 'הגרף לא הוסתר כשכל המתגים כבויים');
  assert.doesNotMatch(sigOff, /SMC:/);
  assert.deepStrictEqual(off.list, on.list, 'המתגים שינו את רשימת האיתותים החיים או ציונים');
  // השולחן היומי יכול לרשום איתותים חדשים בין שתי התמונות: משווים כל איתות שהיה קיים
  const offMap = new Map(off.sigs.map(x => [x[0], x]));
  on.sigs.forEach(x => assert.deepStrictEqual(offMap.get(x[0]), x, 'ציון/דרגה השתנו: ' + x[0]));
  assert.deepStrictEqual(app.errors, [], app.errors.join('\n'));
});
