// יומן append-only ומקור האמת היחיד לתוצאות מחקר.
// כל רשומה מקבלת מספר רץ ו-hash שמשורשר לרשומה הקודמת: שינוי או מחיקה של רשומה ישנה נחשפים בבדיקת השרשרת.
// אין פונקציית עדכון או מחיקה. תיקון = רשומה חדשה שמפנה לקודמת (supersedes).
// שני מתאמים: IndexedDB (מסד mdc-core) בדפדפן, וזיכרון לבדיקות ב-Node.
import { sha256, stableJSON } from '../util.js';

export const JOURNAL_SCHEMA = 'mdc-journal/1';
const DB = 'mdc-core', VER = 1;

export function memoryAdapter() {
  const rows = [], kv = new Map();
  return {
    kind: 'memory',
    async last() { return rows[rows.length - 1] || null; },
    async add(r) { rows.push(structuredClone(r)); return r.seq; },
    async all() { return rows.map(r => structuredClone(r)); },
    async getKV(k) { return kv.has(k) ? structuredClone(kv.get(k)) : null; },
    async setKV(k, v) { kv.set(k, structuredClone(v)); },
    _rows: rows,
  };
}

export function idbAdapter(idb = globalThis.indexedDB) {
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    const r = idb.open(DB, VER);
    r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains('journal')) db.createObjectStore('journal', { keyPath: 'seq' }); if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv'); };
    r.onsuccess = () => res(r.result); r.onerror = () => { dbp = null; rej(r.error); };
  }));
  const tx = async (store, mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction(store, mode), s = t.objectStore(store); let out; const rq = fn(s); if (rq) rq.onsuccess = () => { out = rq.result; }; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); };
  return {
    kind: 'indexeddb',
    async last() { const db = await open(); return new Promise((res, rej) => { const c = db.transaction('journal').objectStore('journal').openCursor(null, 'prev'); c.onsuccess = () => res(c.result ? c.result.value : null); c.onerror = () => rej(c.error); }); },
    add: r => tx('journal', 'readwrite', s => s.add(r)),
    all: () => tx('journal', 'readonly', s => s.getAll()),
    getKV: k => tx('kv', 'readonly', s => s.get(k)).then(v => v ?? null),
    setKV: (k, v) => tx('kv', 'readwrite', s => s.put(v, k)),
  };
}

export function createJournal(adapter = memoryAdapter()) {
  let chain = Promise.resolve();
  // רשומות נכתבות בטור, כדי שהשרשור יהיה עקבי גם בקריאות מקבילות
  function append(type, body, meta = {}) {
    const run = chain.then(async () => {
      const prev = await adapter.last();
      const seq = prev ? prev.seq + 1 : 1, at = meta.at ?? Date.now();
      const core = { schema: JOURNAL_SCHEMA, seq, type, at, body, provenance: meta.provenance || null, supersedes: meta.supersedes ?? null, prevHash: prev ? prev.hash : null };
      const rec = { ...core, hash: await sha256(stableJSON(core)) };
      await adapter.add(rec);
      return rec;
    });
    chain = run.catch(() => {});
    return run;
  }
  async function list(filter = {}) {
    const rows = await adapter.all();
    return rows.filter(r => (!filter.type || r.type === filter.type) && (!filter.since || r.at >= filter.since));
  }
  // בדיקת שלמות: כל hash מחושב מחדש, וכל prevHash תואם לקודמת
  async function verify() {
    const rows = (await adapter.all()).sort((a, b) => a.seq - b.seq); let prev = null;
    for (const r of rows) {
      const { hash, ...core } = r;
      if (r.prevHash !== (prev ? prev.hash : null)) return { ok: false, at: r.seq, why: 'שרשרת שבורה' };
      if (hash !== await sha256(stableJSON(core))) return { ok: false, at: r.seq, why: 'תוכן שונה מה-hash' };
      prev = r;
    }
    return { ok: true, n: rows.length };
  }
  return { append, list, verify, getKV: adapter.getKV, setKV: adapter.setKV, kind: adapter.kind };
}
