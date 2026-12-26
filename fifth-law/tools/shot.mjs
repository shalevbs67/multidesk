// node tools/shot.mjs out.png "url?query" [w h] ; several jobs: out1 url1 -- out2 url2. Needs `npx vite --port 5199` running.
import { chromium } from 'playwright';
const jobs = process.argv.slice(2).join('\u0001').split('\u0001--\u0001').map(s => s.split('\u0001'));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
await Promise.all(jobs.map(async ([out, url, w = 1000, h = 620]) => {
  const p = await b.newPage({ viewport: { width: +w, height: +h } }); const log = []; p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') log.push(m.text().slice(0, 900)); }); let fail; const failed = new Promise(r => fail = r); p.on('pageerror', e => { log.push('ERR ' + e.message); fail(); });
  await p.goto('http://localhost:5199/' + url); await Promise.race([failed, p.waitForFunction('window.__ready', null, { timeout: 50000 }).catch(() => log.push('not ready'))]);
  await p.screenshot({ path: out, timeout: 30000 }).catch(e => log.push('shot failed')); console.log(out.split('/').pop(), log.filter(l => !/GL Driver|swiftshader|GPU stall/i.test(l)).slice(0, 6).join('\n')); }));
await b.close();
