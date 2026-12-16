// פתיחת האתר בדפדפן אמיתי (Chromium) בלי רשת חיצונית, עם איסוף שגיאות JS
const { chromium } = require('playwright');
const { startServer } = require('./server');
const { mockNetwork } = require('./mock-network');

const STORAGE_KEY = 'multiDeskV31'; // MD_KEY ב-js/core/storage.js
const FIXED_NOW = new Date('2026-12-11T10:00:00Z');

let shared = null;
async function getBrowser() {
  if (!shared) shared = { browser: await chromium.launch(), ...(await startServer()) };
  return shared;
}
async function shutdown() { if (shared) { await shared.browser.close(); shared.server.close(); shared = null; } }

// storage: מחרוזת JSON של appData לשתילה ב-localStorage (משתמש חוזר)
async function openApp({ query = '', storage = null, context: ctxOpt = {} } = {}) {
  const { browser, url } = await getBrowser();
  const context = await browser.newContext({ serviceWorkers: 'block', locale: 'he-IL', timezoneId: 'Asia/Jerusalem', viewport: { width: 1400, height: 900 }, ...ctxOpt });
  const blocked = await mockNetwork(context, new URL(url).origin);
  await context.routeWebSocket(/.*/, () => {}); // סוקטים של בינאנס וזירת המסחר: מחוברים ושקטים
  if (storage) await context.addInitScript(([k, v]) => localStorage.setItem(k, v), [STORAGE_KEY, storage]);
  const page = await context.newPage();
  await page.clock.setFixedTime(FIXED_NOW);
  const errors = [];
  page.on('pageerror', e => errors.push(String(e && e.stack || e)));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push('console: ' + m.text()); });
  await page.goto(url + query, { waitUntil: 'load' });
  return { page, errors, blocked, close: () => context.close() };
}

const SECTORS = ['home', 'news', 'analysis', 'signals', 'agents', 'routine', 'performance', 'arena', 'publish', 'achieve', 'academy', 'lab', 'protect'];

async function goSector(page, id) {
  await page.evaluate(id => switchSector(id, document.querySelector('[data-sec=' + id + ']')), id);
}

module.exports = { openApp, shutdown, goSector, SECTORS, STORAGE_KEY };
