// אולם המחקר (world/index.html, world/core): מבנה, גרף ייבוא, טעינה בדפדפן, לחיצה על מסך, מגע, 2D חלופי,
// אובדן הקשר גרפי, שינוי גודל, RTL, מחשב המייסד, גיבוי ושחזור, ושער האיכות של הקלאסית לא השתנה.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { openApp, shutdown } = require('./helpers/page');

const ROOT = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const Q_GATE_SHA = '6b777165f6788daa22e0f3754be72407a511714560deab4cfb141e5e88c062f3';

// כל הקבצים שהאולם טוען, בהליכה על ה-import-ים מ-boot.js
function importGraph(entry) {
  const seen = new Set(), stack = [entry];
  while (stack.length) {
    const f = stack.pop(); if (seen.has(f)) continue; seen.add(f);
    const src = rd(f);
    for (const m of src.matchAll(/(?:^|\n)\s*(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|(?:^|\n)\s*import\s*['"]([^'"]+)['"]/g)) {
      const spec = m[1] || m[2]; if (!spec.startsWith('.')) continue;
      stack.push(path.posix.normalize(path.posix.join(path.posix.dirname(f), spec)));
    }
  }
  return [...seen];
}

test('שער האיכות של הקלאסית לא השתנה', () => {
  assert.strictEqual(crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'js/signals/quality-gate.js'))).digest('hex'), Q_GATE_SHA);
});

test('גרף הייבוא של האולם: רק הליבה, כלי ריהוט/חומרים, store ו-Three.js. בלי main.js והסוכנים הישנים', () => {
  const g = importGraph('world/core/boot.js');
  for (const f of g) assert.ok(fs.existsSync(path.join(ROOT, f)), 'ייבוא לקובץ חסר: ' + f);
  const allowedLegacy = new Set(['world/js/architecture/kit.js', 'world/js/architecture/furniture.js', 'world/js/architecture/trees.js', 'world/js/rendering/palette.js', 'world/js/rendering/renderer.js', 'world/js/store.js']);
  const legacy = g.filter(f => f.startsWith('world/js/') && !allowedLegacy.has(f));
  assert.deepStrictEqual(legacy, [], 'האולם מייבא קוד ישן: ' + legacy.join(', '));
  const html = rd('world/index.html');
  assert.ok(!/js\/main\.js/.test(html), 'world/index.html לא טוען את main.js הישן');
  assert.ok(/<html lang="he" dir="rtl">/.test(html));
  const sw = rd('sw.js');
  for (const f of g.filter(f => f.startsWith('world/'))) assert.ok(sw.includes(`'${f}'`), 'חסר ב-sw.js: ' + f);
  assert.ok(sw.includes("'world/core/core.css'") && sw.includes("'world/legacy.html'"));
});

test('המתחם הישן נשאר נתיב נפרד, לא מקושר מדף האולם', () => {
  assert.ok(fs.existsSync(path.join(ROOT, 'world/legacy.html')));
  assert.ok(!rd('world/index.html').includes('legacy.html'));
});

const ready = page => page.waitForFunction(() => window.__core && window.__core.ready, null, { timeout: 90000 });

test('האולם עולה בתלת-ממד, לולאה אחת, 9 מקורות, בלי שגיאות JS', async () => {
  const { page, errors, close } = await openApp({ query: 'world/index.html' });
  try {
    await ready(page);
    const st = await page.evaluate(() => ({ mode: __core.mode, loops: __core.loops, ok: __core.S.status.filter(s => s.ok).length, n: __core.S.status.length, dir: document.documentElement.dir, err: __core.health.errors }));
    assert.strictEqual(st.mode, '3d'); assert.strictEqual(st.loops, 1); assert.strictEqual(st.n, 9); assert.strictEqual(st.ok, 9); assert.strictEqual(st.dir, 'rtl');
    assert.deepStrictEqual(st.err, []);
    // לחיצה אמיתית על מסך תלוי פותחת תצוגה דו-ממדית קריאה
    const p = await page.evaluate(() => __core.projectScreen('chart'));
    assert.ok(p.visible, 'מסך הגרף נראה במבט הפתיחה');
    await page.mouse.click(p.x, p.y);
    await page.waitForFunction(() => __core.panel === 'chart');
    assert.ok(await page.isVisible('#panel .pcanvas'));
    await page.keyboard.press('Escape');
    assert.strictEqual(await page.evaluate(() => __core.panel), null);
    // מחשב המייסד: F פותח, כל 12 הלשוניות נפתחות בלי שגיאה
    await page.keyboard.press('KeyF');
    await page.waitForFunction(() => __core.founderTab === 'overview');
    const tabs = await page.$$eval('#founder nav button', b => b.map(x => x.dataset.tab));
    assert.strictEqual(tabs.length, 12);
    for (const t of tabs) { await page.click(`#founder nav button[data-tab=${t}]`); await page.waitForFunction(t => __core.founderTab === t, t); }
    await page.keyboard.press('Escape');
    // שינוי איכות לא מוסיף לולאה
    await page.click('[data-q=low]'); await page.click('[data-q=medium]');
    assert.strictEqual(await page.evaluate(() => __core.loops), 1);
    assert.strictEqual(await page.evaluate(() => localStorage.getItem('mdc.q')), 'medium');
    // שינוי גודל לאייפד לאורך
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.waitForTimeout(300);
    const cv = await page.evaluate(() => { const c = document.getElementById('gl'); return { w: c.clientWidth, h: c.clientHeight }; });
    assert.deepStrictEqual(cv, { w: 820, h: 1180 });
    assert.deepStrictEqual(errors, []);
  } finally { await close(); }
});

test('מגע: הקשה על מסך פותחת אותו (אייפד לרוחב)', async () => {
  const { page, errors, close } = await openApp({ query: 'world/index.html', context: { hasTouch: true, isMobile: true, viewport: { width: 1180, height: 820 } } });
  try {
    await ready(page);
    const p = await page.evaluate(() => __core.projectScreen('heat'));
    assert.ok(p.visible);
    await page.touchscreen.tap(p.x, p.y);
    await page.waitForFunction(() => __core.panel === 'heat', null, { timeout: 10000 });
    assert.deepStrictEqual(errors, []);
  } finally { await close(); }
});

test('תצוגת 2D חלופית: 8 מסכים לחיצים, אותם נתונים', async () => {
  const { page, errors, close } = await openApp({ query: 'world/index.html?2d=1' });
  try {
    await ready(page);
    assert.strictEqual(await page.evaluate(() => __core.mode), '2d');
    assert.strictEqual(await page.locator('#grid2d .tile').count(), 8);
    await page.click('#grid2d .tile[data-screen=news]');
    await page.waitForFunction(() => __core.panel === 'news');
    assert.deepStrictEqual(errors, []);
  } finally { await close(); }
});

test('אובדן הקשר גרפי עובר ל-2D בלי לקרוס', async () => {
  const { page, errors, close } = await openApp({ query: 'world/index.html' });
  try {
    await ready(page);
    await page.evaluate(() => document.getElementById('gl').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
    await page.waitForFunction(() => __core.mode === '2d', null, { timeout: 10000 });
    assert.strictEqual(await page.locator('#grid2d .tile').count(), 8);
    assert.deepStrictEqual(errors, []);
  } finally { await close(); }
});

test('בלי קובצי נתונים: "אין נתון", לא ערכים מומצאים', async () => {
  const { page, errors, close } = await openApp({ query: 'world/index.html?2d=1', context: {} });
  try {
    await page.context().route(/\/data\/(history|market)\//, r => r.fulfill({ status: 404, body: '' }));
    await page.reload(); await ready(page);
    const st = await page.evaluate(() => ({ ok: __core.S.status.filter(s => s.ok).length, series: Object.keys(__core.S.series).length }));
    assert.strictEqual(st.ok, 0); assert.strictEqual(st.series, 0);
    // הטקסט שצויר על המסך: בודקים דרך ציור עם canvas מתועד
    const said = await page.evaluate(async () => {
      const { drawScreen } = await import('./core/ui/draw.js'); const out = [];
      const fake = new Proxy(document.createElement('canvas').getContext('2d'), { get(t, k) { if (k === 'fillText') return s => out.push(String(s)); const v = t[k]; return typeof v === 'function' ? v.bind(t) : v; }, set(t, k, v) { t[k] = v; return true; } });
      for (const id of ['heat', 'chart', 'liquidity', 'evidence', 'research']) drawScreen(id, fake, 1024, 576, __core.S);
      return out;
    });
    assert.ok(said.includes('אין נתון'), 'מסך בלי נתונים אומר "אין נתון"');
    assert.ok(!said.some(s => /\d+\.\d+%/.test(s)), 'אין אחוזים מומצאים כשאין נתונים: ' + said.filter(s => /%/.test(s)).join(' | '));
    assert.deepStrictEqual(errors.filter(e => !/404/.test(e)), []);
  } finally { await close(); }
});

test('גיבוי: ייצוא ושחזור בהקשר נקי, בלי לכתוב לנתוני הקלאסית', async () => {
  const a = await openApp({ query: 'world/index.html?2d=1' });
  let backup;
  try {
    await ready(a.page);
    backup = await a.page.evaluate(async () => {
      localStorage.setItem('mdw.notes', JSON.stringify([{ id: 1, t: 'בדיקה' }])); localStorage.setItem('multiDeskV31', '{"signals":[]}');
      await __core.journal.append('test', { x: 1 });
      const { exportAll } = await import('./core/storage/backup.js'); return exportAll();
    });
  } finally { await a.close(); }
  assert.strictEqual(backup.schema, 'multidesk-backup/1');
  assert.ok(backup.localStorage.own['mdw.notes']);
  assert.ok(backup.indexedDB.some(d => d.name === 'mdc-core'), 'יומן המחקר נכלל בגיבוי');
  const b = await openApp({ query: 'world/index.html?2d=1' });
  try {
    await ready(b.page);
    const r = await b.page.evaluate(async bk => {
      const { importAll } = await import('./core/storage/backup.js'); const rep = await importAll(bk);
      return { rep, notes: localStorage.getItem('mdw.notes'), classic: localStorage.getItem('multiDeskV31'), n: (await __core.journal.list()).length, v: await __core.journal.verify() };
    }, backup);
    assert.ok(r.rep.ok); assert.strictEqual(r.notes, backup.localStorage.own['mdw.notes']);
    assert.strictEqual(r.classic, null, 'השחזור לא כותב לנתוני הקלאסית');
    assert.ok(r.n >= 1); assert.ok(r.v.ok, 'שרשרת היומן תקינה אחרי שחזור');
  } finally { await b.close(); }
});

test.after(shutdown);
