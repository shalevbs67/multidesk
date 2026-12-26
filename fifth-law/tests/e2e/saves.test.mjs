// Saves, summoning and settings, driven through the real windows.
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { open } from './kit.mjs';
let G; before(async () => { G = await open(); await G.begin(); }); after(() => G?.close());
const tab = n => G.page.evaluate(n => window.fifthLaw.menu(n), n), state = () => G.run(() => { const g = window.fifthLaw; return { step: g.log.state.step, pos: g.player.pos.asArray().map(v => Math.round(v)), hour: Math.round(g.stage.hour ?? 0) }; });
test('manual save, progress loss, load', async () => {
  await G.run(() => { const g = window.fifthLaw; g.log.state.step = 3; kit.put(-60, 12, -40); kit.wait(1); g.menu('saves'); });
  await G.page.locator('.acts .btn.main').click(); await G.page.waitForFunction(() => document.querySelectorAll('.slotrow button:not([disabled])').length >= 1);
  const was = await state(); await G.run(() => { const g = window.fifthLaw; g.close(); g.log.state.step = 0; kit.put(0, 12, -20); kit.wait(0.5); g.menu('saves'); });
  await G.page.locator('.slotrow').nth(1).locator('button:not([disabled])').click(); await G.page.waitForFunction(() => window.fifthLaw.log.state.step === 3 && !window.fifthLaw.ui.tab); await G.page.waitForTimeout(1200); await G.run(() => kit.wait(0.2)); assert.deepEqual((await state()).pos, was.pos);
});
let file; test('export gives a file that imports back; a damaged file changes nothing', async () => {
  await tab('saves'); const [dl] = await Promise.all([G.page.waitForEvent('download'), G.page.locator('.acts .btn').nth(1).click()]); file = await dl.path(); const text = await readFile(file, 'utf8'); assert.equal(JSON.parse(text).app, 'fifth-law');
  const dir = await mkdtemp(join(tmpdir(), 'fl-')), bad = join(dir, 'bad.json'), good = join(dir, 'good.json'); await writeFile(bad, text.replace(/"step":\s*3/, '"step":5')); await writeFile(good, text);
  await G.page.setInputFiles('input[type=file]', bad); await G.page.waitForTimeout(500); assert.equal((await state()).step, 3);
  await G.run(() => { window.fifthLaw.log.state.step = 1; }); await G.page.setInputFiles('input[type=file]', good); await G.page.waitForFunction(() => window.fifthLaw.log.state.step === 3); await G.page.waitForTimeout(1200);
});
test('a corrupted automatic save falls back to the good one after reload', async () => {
  await G.run(async () => { const g = window.fifthLaw; g.ui.tab && g.close(); await g.saveTo('manual', true); await g.saveTo('auto', true); await new Promise((ok, no) => { const r = indexedDB.open('the-fifth-law'); r.onerror = no; r.onsuccess = () => { const tx = r.result.transaction('slots', 'readwrite'), s = tx.objectStore('slots'), q = s.get('auto'); q.onsuccess = () => { q.result.data.quest.step = 6; s.put(q.result, 'auto'); }; tx.oncomplete = () => { r.result.close(); ok(); }; }; }); });
  await G.page.reload(); await G.boot(); const r = await G.run(async () => { const l = await window.fifthLaw.store.latest(); return [l.recovered, l.data.quest.step]; }); assert.deepEqual(r, [true, 3]); await G.page.locator('.title nav .btn').first().waitFor(); assert.equal(await G.page.locator('.title nav .btn').count(), 3);
});
test('summon: refused before the bond, lands beside the player after it', async () => {
  await G.begin(); await G.run(() => { const g = window.fifthLaw; kit.put(-20, 12, -8); kit.wait(0.6); kit.tap('summon'); kit.wait(0.3); }); assert.notEqual(await G.run(() => window.fifthLaw.dragon.mode), 'follow');
  const r = await G.run(() => { const g = window.fifthLaw; g.trust = 1; kit.tap('summon'); const t = kit.until(() => g.dragon.mode === 'follow' && Math.hypot(g.dragon.pos.x - g.player.pos.x, g.dragon.pos.z - g.player.pos.z) < 16, 40); return [t, g.dragon.mode]; }); assert.ok(r[0] > 0, JSON.stringify(r));
});
test('settings apply at once and survive a reload', async () => {
  await tab('settings'); await G.page.locator('select').last().selectOption('l'); await G.run(() => { for (const i of document.querySelectorAll('.set input[type=checkbox]')) if (!i.checked) i.click(); }); assert.equal(await G.run(() => document.documentElement.dataset.text + document.documentElement.classList.contains('calm')), 'ltrue');
  await G.page.reload(); await G.boot(); assert.equal(await G.run(() => document.documentElement.dataset.text + document.documentElement.classList.contains('calm')), 'ltrue');
});
test('no script errors', () => assert.deepEqual(G.errors, []));
