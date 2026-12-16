// מנגנוני המחקר של האולם, ב-Node בלי דפדפן: נרות, M15, snapshot, אי-דליפה, אי-תלות בעתיד, דטרמיניזם,
// רישום מראש לפני חשיפת תוצאה, שלמות היומן, פיצול כרונולוגי עם embargo.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const ROOT = path.join(__dirname, '..');
const imp = f => import(pathToFileURL(path.join(ROOT, 'world/core', f)).href);
const M5 = 300000, H1 = 3600000;

// סדרה סינתטית דטרמיניסטית של נרות 5 דקות, בפורמט העמודות של data/market
function synth(n, { start = Date.UTC(2026, 10, 2), seed = 7, skip = new Set() } = {}) {
  const d = { t: [], o: [], h: [], l: [], c: [], v: [] }; let p = 100, s = seed;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    const o = p; p = Math.max(1, p + (r() - 0.5) * 0.6);
    if (skip.has(i)) continue;
    d.t.push(start + i * M5); d.o.push(o); d.c.push(p); d.h.push(Math.max(o, p) + r() * 0.2); d.l.push(Math.min(o, p) - r() * 0.2); d.v.push(Math.round(r() * 1000));
  }
  return d;
}
// מנוע בדיקה: קורא רק מה-snapshot. כיוון = סימן ממוצע 20 נרות שעה מול האחרון, נמנע כשההפרש קטן
async function stubEngine(snap, asset) {
  const h = snap.data[asset].tfs.H1, last = h[h.length - 1].c, avg = h.slice(-20).reduce((a, b) => a + b.c, 0) / 20, d = (last - avg) / last;
  const base = Math.sign(last - h[h.length - 5].c);
  return { id: 'rep_' + snap.id.slice(5) + asset, direction: Math.abs(d) < 0.001 ? 0 : Math.sign(d), lead: null, evidence: [{ id: 'e1', role: 'test', direction: Math.sign(d), value: +d.toFixed(6) }], baseline: base, regime: Math.abs(d) > 0.004 ? 'מגמה' : 'טווח' };
}

test('M15 נבנה רק מקבוצות שלמות של 3 נרות 5 דקות, ואף פעם לא מ-H1', async () => {
  const { buildSeries, aggregate, TF } = await imp('data/candles.js');
  const full = buildSeries(synth(3000)), holed = buildSeries(synth(3000, { skip: new Set([31, 32, 100, 1500]) }));
  assert.strictEqual(full.quality.incomplete.M15, 0);
  assert.ok(holed.quality.incomplete.M15 >= 3, 'קבוצות חסרות מסומנות');
  assert.strictEqual(full.series.M15.length - holed.series.M15.length, holed.quality.incomplete.M15);
  const m5t = new Set(holed.series.M5.map(b => b.t));
  for (const b of holed.series.M15) for (const k of [0, 1, 2]) assert.ok(m5t.has(b.t + k * M5), 'כל נר M15 מבוסס על 3 נרות 5 דקות קיימים');
  assert.throws(() => aggregate(full.series.H1, TF.H1, TF.M15), 'אגרגציה מ-H1 ל-M15 אסורה');
  // H1 עם חור לא נבנה (אין נר שעה חלקי)
  const hT = new Set(holed.series.H1.map(b => b.t)); assert.ok(!hT.has(Math.floor((Date.UTC(2026, 10, 2) + 31 * M5) / H1) * H1));
});

test('ניקוי: כפילויות, סתירות, נרות לא מיושרים ולא תקינים', async () => {
  const { fromColumns } = await imp('data/candles.js');
  const d = { t: [0, M5, M5, 2 * M5, 2 * M5, 3 * M5 + 7, 4 * M5], o: [1, 1, 1, 1, 1, 1, 1], h: [2, 2, 2, 2, 3, 2, 0.5], l: [0.5, 0.5, 0.5, 0.5, 0.5, 0.5, 0.4], c: [1.5, 1.5, 1.5, 1.5, 1.6, 1.5, 1], v: [1, 1, 1, 1, 1, 1, 1] };
  const { bars, report } = fromColumns(d);
  assert.deepStrictEqual(report, { input: 7, misaligned: 1, invalid: 1, duplicates: 1, conflicts: 1, unsorted: 0 });
  assert.deepStrictEqual(bars.map(b => b.t), [0, M5, 2 * M5]);
  assert.strictEqual(bars[2].c, 1.6, 'בסתירה נשמר הערך האחרון ונספר');
});

test('נר פתוח לא נכנס: closedBy לפי זמן סגירה', async () => {
  const { closedBy, TF } = await imp('data/candles.js');
  const bars = [0, 1, 2, 3].map(i => ({ t: i * H1 }));
  assert.strictEqual(closedBy(bars, TF.H1, 2 * H1).length, 2);
  assert.strictEqual(closedBy(bars, TF.H1, 2 * H1 + 1).length, 2);
  assert.strictEqual(closedBy(bars, TF.H1, 3 * H1).length, 3);
});

test('אי-תלות בעתיד: שינוי כל הנתונים אחרי החיתוך לא משנה את ה-snapshot ולא את המסקנה', async () => {
  const { buildSeries } = await imp('data/candles.js');
  const { makeSnapshot, leakCheck } = await imp('data/snapshot.js');
  const raw = synth(4000), cutoff = Date.UTC(2026, 10, 2) + 2000 * M5;
  const evil = JSON.parse(JSON.stringify(raw));
  for (let i = 0; i < evil.t.length; i++) if (evil.t[i] + M5 > cutoff) { for (const k of ['o', 'h', 'l', 'c']) evil[k][i] *= 3; evil.v[i] = 9e9; }
  const A = { XAU: buildSeries(raw) }, B = { XAU: buildSeries(evil) };
  const sa = await makeSnapshot(A, cutoff, { assets: ['XAU'] }), sb = await makeSnapshot(B, cutoff, { assets: ['XAU'] });
  assert.deepStrictEqual(leakCheck(sa), []);
  assert.strictEqual(sa.id, sb.id, 'אותו snapshot');
  assert.deepStrictEqual(await stubEngine(sa, 'XAU'), await stubEngine(sb, 'XAU'), 'אותה מסקנה');
});

test('snapshot קפוא ונפרד: מחקר לא יכול לשנות את הנתונים החיים', async () => {
  const { buildSeries } = await imp('data/candles.js');
  const { makeSnapshot } = await imp('data/snapshot.js');
  const live = { XAU: buildSeries(synth(3000)) }, before = JSON.stringify(live);
  const s = await makeSnapshot(live, Date.UTC(2026, 10, 2) + 1500 * M5, { assets: ['XAU'] });
  assert.throws(() => { 'use strict'; s.data.XAU.tfs.H1[0].c = 0; });
  assert.throws(() => { 'use strict'; s.data.XAU.tfs.H1.push({}); });
  assert.strictEqual(JSON.stringify(live), before, 'הסדרה החיה לא השתנתה');
});

test('שחזור: רישום מראש לפני תוצאה, דטרמיניסטי, עצירה שומרת תוצאות, יומן שלם', async () => {
  const { buildSeries } = await imp('data/candles.js');
  const { runReplay, collect, cutoffs, POLICY } = await imp('research/replay.js');
  const { createJournal, memoryAdapter } = await imp('storage/journal.js');
  const all = { XAU: buildSeries(synth(6000)) };
  const run = async (ctl = {}, onStep) => { const ad = memoryAdapter(), j = createJournal(ad); const sum = await runReplay({ all, asset: 'XAU', engine: stubEngine, engineVersion: 'test-1', journal: j, ctl, onStep, at: () => 0, pause: async () => {} }); return { sum, j, ad }; };
  const a = await run(), b = await run();
  assert.ok(a.sum.total > 20, 'יש מספיק נקודות חיתוך: ' + a.sum.total);
  assert.strictEqual(a.sum.total, cutoffs(all.XAU).length);
  assert.deepStrictEqual(a.ad._rows.map(r => r.hash), b.ad._rows.map(r => r.hash), 'שתי הרצות זהות עד ה-hash');
  const { pairs, bad } = await collect(a.j);
  assert.deepStrictEqual(bad, []); assert.strictEqual(pairs.length, a.sum.done);
  for (const r of a.ad._rows.filter(r => r.type === 'replay.outcome')) { const p = a.ad._rows.find(x => x.seq === r.body.preregSeq); assert.ok(p && p.seq < r.seq && p.type === 'replay.prereg'); }
  // כל רישום מראש מכיל את מה שהמפרט דורש
  const pre = a.ad._rows.find(r => r.type === 'replay.prereg').body;
  for (const k of ['snapshotId', 'engineVersion', 'horizonBars', 'evidence', 'policy', 'direction', 'cutoff']) assert.ok(k in pre, 'חסר ברישום: ' + k);
  assert.strictEqual(pre.mode, 'reconstructed');
  // עצירה באמצע: מה שנעשה נשמר
  const ctl = {}; const c = await run(ctl, s => { if (s.done === 5) ctl.stopped = true; });
  assert.ok(c.sum.stopped); assert.strictEqual(c.sum.done, 5); assert.strictEqual((await collect(c.j)).pairs.length, 5);
  // יומן: שינוי רשומה ישנה נחשף
  assert.ok((await a.j.verify()).ok);
  a.ad._rows[3].body.direction = 99; assert.strictEqual((await a.j.verify()).ok, false);
  assert.strictEqual(POLICY.horizonBars, 4);
});

test('תוצאה: אופק עם פער = "לא ניתן למדוד", לא ערך מומצא', async () => {
  const { buildSeries } = await imp('data/candles.js');
  const { measureOutcome } = await imp('research/replay.js');
  const start = Date.UTC(2026, 10, 2), skip = new Set(); for (let i = 1800; i < 1900; i++) skip.add(i);
  const s = buildSeries(synth(3000, { skip }));
  const cutoff = Math.floor((start + 1790 * M5) / H1) * H1; // ממש לפני הפער
  const o = measureOutcome(s, cutoff);
  assert.strictEqual(o.measurable, false); assert.ok(!('moveAtr' in o));
  const ok = measureOutcome(s, Math.floor((start + 1000 * M5) / H1) * H1);
  assert.strictEqual(ok.measurable, true); assert.ok([-1, 0, 1].includes(ok.label));
});

test('פיצול כרונולוגי עם embargo והערכה מול קו בסיס; מדגם קטן = לא הוכרע', async () => {
  const { chronoSplit, evaluate } = await imp('research/evaluate.js');
  const pairs = Array.from({ length: 100 }, (_, i) => ({ pre: { direction: i % 3 ? 1 : -1, baseline: 1, regime: i % 2 ? 'מגמה' : 'טווח' }, out: { cutoff: i * H1, measurable: true, label: i % 2 ? 1 : -1, moveAtr: i % 2 ? 0.5 : -0.5 } }));
  const sp = chronoSplit(pairs, 4 * H1);
  assert.strictEqual(sp.train.length, 60); assert.ok(sp.dropped > 0);
  const lastTrain = sp.train[sp.train.length - 1].out.cutoff;
  assert.ok(sp.validation.every(p => p.out.cutoff - lastTrain > 4 * H1), 'embargo');
  assert.ok(sp.train.every(p => sp.test.every(q => q.out.cutoff > p.out.cutoff)), 'הסדר הכרונולוגי נשמר');
  const ev = evaluate(pairs, { embargoMs: 4 * H1 });
  assert.match(ev.verdict, /^לא הוכרע/); assert.strictEqual(ev.decided, false);
  assert.ok(ev.byRegime['מגמה'] && ev.byRegime['טווח']);
});

test('נתונים אמיתיים (data/history): נקיים, מיושרים, בלי נר פתוח, ואי-תלות בעתיד', async () => {
  const { buildSeries, TF } = await imp('data/candles.js');
  const { makeSnapshot, leakCheck } = await imp('data/snapshot.js');
  const idx = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/history/index.json'), 'utf8'));
  assert.strictEqual(idx.schema, 'mdc-history/1'); assert.strictEqual(idx.files.length, 9);
  const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/history/GC_F.json'), 'utf8'));
  const s = buildSeries(raw);
  assert.strictEqual(s.quality.clean.duplicates + s.quality.clean.misaligned + s.quality.clean.invalid, 0);
  for (let i = 1; i < s.series.M5.length; i++) assert.ok(s.series.M5[i].t > s.series.M5[i - 1].t);
  assert.ok(s.series.M5.every(b => b.t + TF.M5 <= raw.built), 'אין נר שנסגר אחרי זמן הבנייה');
  const cut = s.series.H1[200].t + TF.H1, evil = JSON.parse(JSON.stringify(raw));
  for (let i = 0; i < evil.t.length; i++) if (evil.t[i] + TF.M5 > cut) evil.c[i] = evil.h[i];
  const a = await makeSnapshot({ XAU: s }, cut, { assets: ['XAU'] }), b = await makeSnapshot({ XAU: buildSeries(evil) }, cut, { assets: ['XAU'] });
  assert.deepStrictEqual(leakCheck(a), []); assert.strictEqual(a.id, b.id);
});
