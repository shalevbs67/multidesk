import { Game } from './game';
const g = new Game(); void g.boot();
// read-only handle for the automated tests and the console
(window as unknown as { fifthLaw: Game }).fifthLaw = g;
if ('serviceWorker' in navigator && import.meta.env.PROD && (location.protocol === 'https:' || location.hostname === 'localhost')) addEventListener('load', () => void (async () => {
  try {
    await navigator.serviceWorker.register('./sw.js'); const reg = await navigator.serviceWorker.ready; while (g.mode === 'load') await new Promise(r => setTimeout(r, 500));
    reg.active?.postMessage({ keep: [location.href.split(/[?#]/)[0], ...performance.getEntriesByType('resource').map(e => e.name)].filter(u => u.startsWith(location.origin)) });
  } catch { /* offline play is an extra; the game runs without it */ }
})());
