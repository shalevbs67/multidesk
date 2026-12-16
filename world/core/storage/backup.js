// גיבוי גרסאי מפורש של כל הנתונים הנגישים לליבה, ושחזור ממנו.
// מה נכלל: מפתחות localStorage של המתחם (mdw.*, mdc.*), עותק קריאה של מפתחות הקלאסית (multiDesk*),
// ומסדי IndexedDB של המתחם בלבד (mdw-world, mdw-store, mdc-core), עם סכמת המאגרים וספירות.
// מה לא נכלל, ונכתב במפורש בקובץ: IndexedDB של הקלאסית (אסור לפתוח אותו, פתיחה יוצרת מסד), sessionStorage, מטמון ה-service worker.
// שחזור כותב רק מפתחות ומסדים של המתחם. לעולם לא כותב לקלאסית, ולא דורס ערך קיים שונה בלי overwrite מפורש.

export const BACKUP_SCHEMA = 'multidesk-backup/1';
export const OWN_DBS = ['mdw-world', 'mdw-store', 'mdc-core'];
export const isOwnKey = k => k.startsWith('mdw.') || k.startsWith('mdc.');
export const isClassicKey = k => k.startsWith('multiDesk');
export const NOT_INCLUDED = [
  'IndexedDB של המערכת הקלאסית: לא נפתח לפי מדיניות קריאה בלבד',
  'sessionStorage ומטמון ה-service worker: לא נתוני משתמש',
];

const blobToData = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
const dataToBlob = async d => (await fetch(d)).blob();
async function enc(v) {
  if (typeof Blob !== 'undefined' && v instanceof Blob) return { __blob: await blobToData(v), type: v.type };
  if (Array.isArray(v)) return Promise.all(v.map(enc));
  if (v && typeof v === 'object' && v.constructor === Object) { const o = {}; for (const k of Object.keys(v)) o[k] = await enc(v[k]); return o; }
  return v;
}
async function dec(v) {
  if (v && typeof v === 'object' && v.__blob) return dataToBlob(v.__blob);
  if (Array.isArray(v)) return Promise.all(v.map(dec));
  if (v && typeof v === 'object' && v.constructor === Object) { const o = {}; for (const k of Object.keys(v)) o[k] = await dec(v[k]); return o; }
  return v;
}
const p = r => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });

// אילו מסדים קיימים. בלי indexedDB.databases אי אפשר לדעת בלי לפתוח (= ליצור), ולכן מדלגים ומדווחים
async function existingDbs(idb) {
  if (!idb || typeof idb.databases !== 'function') return null;
  try { return (await idb.databases()).map(d => d.name); } catch (e) { return null; }
}

async function dumpDb(idb, name) {
  const db = await p(idb.open(name));
  try {
    const stores = [];
    for (const sn of db.objectStoreNames) {
      const tx = db.transaction(sn, 'readonly'), st = tx.objectStore(sn);
      const [keys, vals] = await Promise.all([p(st.getAllKeys()), p(st.getAll())]);
      stores.push({ name: sn, keyPath: st.keyPath, autoIncrement: st.autoIncrement, indexes: [...st.indexNames].map(n => { const ix = st.index(n); return { name: n, keyPath: ix.keyPath, unique: ix.unique }; }), count: keys.length, keys, values: await enc(vals) });
    }
    return { name, version: db.version, stores };
  } finally { db.close(); }
}

export async function exportAll({ ls = globalThis.localStorage, idb = globalThis.indexedDB, now = Date.now() } = {}) {
  const out = { schema: BACKUP_SCHEMA, createdAt: new Date(now).toISOString(), origin: globalThis.location ? location.origin + location.pathname : null,
    localStorage: { own: {}, classicReadOnly: {} }, indexedDB: [], counts: {}, notIncluded: [...NOT_INCLUDED], warnings: [] };
  if (ls) for (let i = 0; i < ls.length; i++) { const k = ls.key(i); if (isOwnKey(k)) out.localStorage.own[k] = ls.getItem(k); else if (isClassicKey(k)) out.localStorage.classicReadOnly[k] = ls.getItem(k); }
  const have = await existingDbs(idb);
  if (have == null) out.warnings.push('הדפדפן לא מאפשר לרשום מסדים בלי לפתוח אותם. מסדי IndexedDB לא נכללו');
  else for (const n of OWN_DBS) if (have.includes(n)) { try { out.indexedDB.push(await dumpDb(idb, n)); } catch (e) { out.warnings.push(`${n}: ${e.message}`); } }
  out.counts = {
    lsOwn: Object.keys(out.localStorage.own).length, lsClassic: Object.keys(out.localStorage.classicReadOnly).length,
    lsOwnChars: Object.values(out.localStorage.own).reduce((a, v) => a + (v || '').length, 0),
    dbs: out.indexedDB.length, records: out.indexedDB.reduce((a, d) => a + d.stores.reduce((b, s) => b + s.count, 0), 0),
  };
  return out;
}

export function validateBackup(b) {
  const err = [];
  if (!b || b.schema !== BACKUP_SCHEMA) err.push('סכמה לא מוכרת');
  if (!b?.localStorage || typeof b.localStorage.own !== 'object') err.push('חסר localStorage.own');
  if (!Array.isArray(b?.indexedDB)) err.push('חסר indexedDB');
  for (const k of Object.keys(b?.localStorage?.own || {})) if (!isOwnKey(k)) err.push('מפתח זר: ' + k);
  for (const d of b?.indexedDB || []) if (!OWN_DBS.includes(d.name)) err.push('מסד זר: ' + d.name);
  return err;
}

// שחזור. ברירת מחדל: לא דורס ערך קיים שונה, ומדווח עליו כהתנגשות
export async function importAll(b, { ls = globalThis.localStorage, idb = globalThis.indexedDB, overwrite = false } = {}) {
  const errors = validateBackup(b); if (errors.length) return { ok: false, errors };
  const rep = { ok: true, written: 0, same: 0, conflicts: [], dbRecords: 0, classicTouched: 0 };
  for (const [k, v] of Object.entries(b.localStorage.own)) {
    const cur = ls.getItem(k);
    if (cur === v) { rep.same++; continue; }
    if (cur != null && !overwrite) { rep.conflicts.push(k); continue; }
    ls.setItem(k, v); rep.written++;
  }
  for (const d of b.indexedDB) {
    const req = idb.open(d.name, d.version);
    req.onupgradeneeded = () => { const db = req.result; for (const s of d.stores) if (!db.objectStoreNames.contains(s.name)) { const st = db.createObjectStore(s.name, { keyPath: s.keyPath ?? undefined, autoIncrement: s.autoIncrement }); for (const ix of s.indexes || []) st.createIndex(ix.name, ix.keyPath, { unique: ix.unique }); } };
    const db = await p(req);
    try {
      for (const s of d.stores) {
        if (!db.objectStoreNames.contains(s.name)) { rep.conflicts.push(`${d.name}/${s.name}: מאגר חסר בגרסה הקיימת`); continue; }
        const vals = await dec(s.values);
        const tx = db.transaction(s.name, 'readwrite'), st = tx.objectStore(s.name);
        for (let i = 0; i < vals.length; i++) {
          const key = s.keys[i], exists = await p(st.count(key));
          if (exists && !overwrite) continue;
          s.keyPath != null ? st.put(vals[i]) : st.put(vals[i], key); rep.dbRecords++;
        }
        await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
      }
    } finally { db.close(); }
  }
  return rep;
}
