import { Game } from './game';
const g = new Game(); void g.boot();
// read-only handle for the automated tests and the console
(window as unknown as { fifthLaw: Game }).fifthLaw = g;
if ('serviceWorker' in navigator && import.meta.env.PROD && location.protocol === 'https:') addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => {}));
