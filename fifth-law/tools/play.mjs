// Drives the real game headlessly. node tools/play.mjs script.mjs outDir [w h q]. The script exports default async ({page, shot, run, step}).
import { chromium } from 'playwright'; import { pathToFileURL } from 'node:url';
const [script, out, w = 1120, h = 630, q = 'medium'] = process.argv.slice(2), b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await b.newPage({ viewport: { width: +w, height: +h } }); page.on('pageerror', e => console.log('PAGE ERROR', e.stack?.slice(0, 600))); page.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text()))) console.log(m.type(), m.text().slice(0, 500)); });
const run = (f, a) => page.evaluate(f, a), t0 = Date.now(), log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1), ...a);
await page.goto((process.env.URL ?? 'http://localhost:5199/') + '?q=' + q); await page.waitForFunction('window.fifthLaw?.mode==="title"||document.querySelector("[role=alert]")', null, { timeout: 30000 }); log('title');
const step = (s, dt = 1 / 30) => run(([s, dt]) => window.fifthLaw.advance(s, dt), [s, dt]);
const shot = async n => { await run(() => { const g = window.fifthLaw; g.stage.scene.render(); }); await page.screenshot({ path: `${out}/${n}.png`, timeout: 60000 }); log('shot', n); };
/** Start a fresh journey without waiting for real-time fades. */
const start = async () => { await run(() => { const g = window.fifthLaw; g.stepping = true; g.restore(null); g.mode = 'play'; g.ui.play(); g.ui.fadeEl.style.opacity = '0'; g.ui.fadeEl.style.transition = 'none'; }); };
try { await (await import(pathToFileURL(script).href)).default({ page, shot, run, step, start, log }); } catch (e) { console.log('FAIL', e.message.slice(0, 800)); } await b.close();
