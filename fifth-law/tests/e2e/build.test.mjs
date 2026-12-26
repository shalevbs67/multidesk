// The committed Pages build: starts from a sub-path, installs, and starts again with the network off.
import assert from 'node:assert/strict';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { open } from './kit.mjs';
const root = fileURLToPath(new URL('../..', import.meta.url)), T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
let srv, G, up = true; const missing = [];
before(async () => { srv = createServer((q, s) => { if (!up) return s.destroy(); const p = decodeURIComponent(q.url.split('?')[0]).replace(/^\/site\//, ''), f = normalize(join(root, p.endsWith('/') ? p + 'index.html' : p)); if (!f.startsWith(root) || !existsSync(f) || !statSync(f).isFile()) { missing.push(q.url); s.writeHead(404).end(); return; } s.writeHead(200, { 'content-type': T[extname(f)] ?? 'application/octet-stream' }); createReadStream(f).pipe(s); }); await new Promise(r => srv.listen(0, r)); process.env.URL = `http://localhost:${srv.address().port}/site/play/`; G = await open(); });
after(async () => { await G?.close(); srv?.closeAllConnections(); srv?.close(); });
test('starts under a sub-path with every file present', async () => { assert.equal(await G.page.title(), 'החוק החמישי'); assert.deepEqual(missing, []); assert.deepEqual(G.errors, []); });
test('can be installed to a home screen', async () => { const c = await G.page.context().newCDPSession(G.page), { installabilityErrors: e } = await c.send('Page.getInstallabilityErrors'); assert.deepEqual(e.filter(x => x.errorId !== 'in-incognito'), []); for (const h of await G.run(() => [...document.querySelectorAll('link[rel~=icon],link[rel=apple-touch-icon],link[rel=manifest]')].map(l => l.href))) assert.equal((await G.page.request.get(h)).status(), 200, h); });
test('starts again without a network', async () => { await G.page.waitForFunction(async () => { const c = await caches.open('fifth-law-v2'), k = await c.keys(); return k.some(r => r.url.endsWith('aetherion.glb')) && k.some(r => r.url.endsWith('/play/')); }, null, { timeout: 40000, polling: 500 }); await G.page.waitForTimeout(1500); up = false; srv.closeAllConnections(); await G.boot(); await G.begin(); assert.equal(await G.run(() => window.fifthLaw.mode), 'play'); });
