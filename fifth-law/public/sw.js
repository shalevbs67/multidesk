// Offline shell for The Fifth Law. Touches only its own caches: other apps on this origin keep theirs.
const PREFIX = 'fifth-law-', CACHE = PREFIX + 'v12';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(PREFIX) && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
// the page reports what it loaded before this worker took control, so one visit is enough to play offline
self.addEventListener('message', e => { const list = e.data?.keep; if (!Array.isArray(list)) return; e.waitUntil(caches.open(CACHE).then(async c => { for (const u of list) { const url = new URL(u, location.href); if (url.origin === location.origin && !(await c.match(url.href))) await c.add(url.href).catch(() => {}); } })); });
const put = async (req, res) => { if (res.ok && res.type === 'basic') await (await caches.open(CACHE)).put(req, res.clone()).catch(() => {}); return res; };
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url); if (req.method !== 'GET' || url.origin !== location.origin || req.headers.has('range')) return;
  const hashed = /\/assets\/[^/]+-[\w-]{8}\.(js|css|woff2?)$/.test(url.pathname), find = () => caches.open(CACHE).then(c => c.match(req, { ignoreSearch: req.mode === 'navigate' }));
  if (hashed) { e.respondWith(find().then(hit => hit ?? fetch(req).then(r => put(req, r)))); return; }
  // pages, models and textures: newest from the network, cache when offline. "no-cache" revalidates, so unchanged art costs one small request
  e.respondWith(fetch(req, req.mode === 'navigate' ? undefined : { cache: 'no-cache' }).then(r => put(req, r)).catch(() => find().then(hit => hit ?? Response.error())));
});
