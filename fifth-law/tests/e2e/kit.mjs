// Shared browser harness. The game runs on its own deterministic stepper, so results do not depend on the test machine's GPU.
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
export async function open({ w = 480, h = 300, q = 'low', ctx = {}, init } = {}) {
  const root = fileURLToPath(new URL('../..', import.meta.url)), server = process.env.URL ? null : await createServer({ root, server: { port: 0, hmr: false, watch: null }, logLevel: 'error' }); if (server) await server.listen(); const url = process.env.URL ?? server.resolvedUrls.local[0];
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), context = await browser.newContext({ viewport: { width: w, height: h }, ...ctx }), page = await context.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/504|Outdated/.test(m.text())) errors.push(m.text()); }); if (init) await page.addInitScript(init);
  const boot = async () => { await page.goto(`${url}?q=${q}`); await page.waitForFunction('window.fifthLaw?.mode==="title"&&document.querySelector(".title nav .btn")', null, { timeout: 90000 }); await page.evaluate(() => {
    const g = window.fifthLaw; g.stepping = true; const H = g.input.held, K = window.kit = { g, dt: 1 / 30,
      keys(...k) { H.clear(); k.forEach(x => H.add(x)); }, tap(a) { g.input.press(a); },
      /** Step the simulation until fn returns true; fn plays the part of the person holding the controls. */
      until(fn, max = 30) { for (let t = 0; t < max; t += this.dt) { if (fn(t)) { H.clear(); return +t.toFixed(2); } g.simulate(this.dt, true); } H.clear(); return -1; },
      wait(s) { return this.until(t => t >= s, s + 1); }, face(x, z) { const p = g.player.state === 'riding' ? g.dragon.pos : g.player.pos; return (g.cam.yaw = Math.atan2(x - p.x, z - p.z)); }, put(x, y, z) { g.player.teleport(g.player.pos.clone().set(x, y, z)); },
      walk(x, z, r = 0.6, max = 60) { return this.until(() => { const p = g.player.pos; if (Math.hypot(x - p.x, z - p.z) < r) return true; this.face(x, z); this.keys('KeyW', 'ShiftLeft'); return false; }, max); } }; }); };
  await boot();
  return { page, errors, boot, run: (f, a) => page.evaluate(f, a), begin: () => page.evaluate(() => { const g = window.fifthLaw; g.restore(null); g.mode = 'play'; g.ui.play(); g.ui.fadeEl.style.transition = 'none'; g.ui.fadeEl.style.opacity = '0'; window.kit.wait(0.3); }), shot: async f => { await page.evaluate(() => window.fifthLaw.stage.scene.render()); await page.screenshot({ path: f }); }, close: async () => { await browser.close(); await server?.close(); } };
}
