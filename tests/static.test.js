// בדיקות מבנה מהירות (בלי דפדפן): קבצים, מטמון ה-service worker, ותקינות קבצי הנתונים.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { ROOT, scriptOrder, styleOrder, parseFile } = require('./helpers/analyze');

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const listDir = dir => fs.existsSync(path.join(ROOT, dir)) ? fs.readdirSync(path.join(ROOT, dir), { recursive: true }).map(f => path.posix.join(dir, f.split(path.sep).join('/'))).filter(f => fs.statSync(path.join(ROOT, f)).isFile()) : [];

test('index.html טוען רק קבצים שקיימים', () => {
  for (const f of [...scriptOrder(html), ...styleOrder(html)]) assert.ok(fs.existsSync(path.join(ROOT, f)), `חסר קובץ: ${f}`);
});

test('כל קובץ ב-js/ וב-css/ נטען ב-index.html (אין קבצים יתומים)', () => {
  const loaded = new Set([...scriptOrder(html), ...styleOrder(html)]);
  const orphans = [...listDir('js').filter(f => f.endsWith('.js')), ...listDir('css').filter(f => f.endsWith('.css'))].filter(f => !loaded.has(f));
  assert.deepStrictEqual(orphans, [], 'קבצים שלא נטענים: ' + orphans.join(', '));
});

test('אין קוד JS או CSS גדול בתוך index.html (הקוד שייך לקבצים)', () => {
  const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1].trim()).filter(Boolean);
  assert.deepStrictEqual(inline, [], 'נמצא <script> פנימי');
  assert.ok(!/<style[\s>]/.test(html), 'נמצא <style> פנימי. CSS שייך לתיקיית css/');
});

test('main.js נטען אחרון (האתחול רץ רק אחרי שכל הקוד נטען)', () => {
  const order = scriptOrder(html);
  assert.strictEqual(order[order.length - 1], 'js/app/main.js');
});

test('כל קובצי ה-JS תקינים תחבירית', () => {
  for (const f of scriptOrder(html)) assert.doesNotThrow(() => parseFile(f), `שגיאת תחביר ב-${f}`);
});

test('ה-service worker שומר במטמון בדיוק את הקבצים שהאתר טוען', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const list = JSON.parse(sw.match(/F=(\[[\s\S]*?\]);/)[1].replace(/'/g, '"'));
  const need = [...styleOrder(html), ...scriptOrder(html)];
  const missing = need.filter(f => !list.includes(f));
  assert.deepStrictEqual(missing, [], 'חסרים ב-sw.js: ' + missing.join(', '));
  const extra = list.filter(f => f !== './' && !fs.existsSync(path.join(ROOT, f)));
  assert.deepStrictEqual(extra, [], 'קבצים ב-sw.js שלא קיימים: ' + extra.join(', '));
  assert.match(sw, /const C='md-shell-v\d+'/);
});

test('manifest.json תקין', () => {
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.json'), 'utf8'));
  assert.ok(m.name && m.start_url && Array.isArray(m.icons));
  for (const i of m.icons) assert.ok(fs.existsSync(path.join(ROOT, i.src)), 'אייקון חסר: ' + i.src);
});

test('analyses.json (ניתוח הבוקר) במבנה שהאתר מצפה לו', () => {
  const j = JSON.parse(fs.readFileSync(path.join(ROOT, 'analyses.json'), 'utf8'));
  const isDate = s => typeof s === 'string' && !isNaN(new Date(s));
  assert.ok(isDate(j.updated), 'updated חייב להיות תאריך');
  const assetsSrc = fs.readFileSync(path.join(ROOT, 'js/data/assets.js'), 'utf8');
  assert.ok(j.assets && typeof j.assets === 'object' && !Array.isArray(j.assets), 'assets חייב להיות אובייקט לפי קוד נכס');
  for (const [k, a] of Object.entries(j.assets)) {
    assert.ok(new RegExp('\\b' + k + ':\\{').test(assetsSrc), `נכס לא מוכר ב-ASSET_PROFILES: ${k}`);
    assert.strictEqual(typeof a.price, 'number', `${k}.price חייב להיות מספר`);
    assert.ok(a.technical && typeof a.technical === 'object', `${k}.technical חסר`);
  }
  for (const e of j.events || []) { assert.ok(isDate(e.t), 'אירוע עם תאריך לא תקין: ' + JSON.stringify(e)); assert.ok(e.e); }
  for (const n of j.news || []) assert.ok(n.h && n.u, 'חדשה חייבת כותרת (h) וקישור (u)');
  for (const h of j.history || []) assert.ok(h.d && h.a && typeof h.p === 'number', 'רשומת היסטוריה חייבת d, a, p');
});
