// אחסון בטוח למתחם. localStorage משותף לכל האתר (כ-5MB), והמערכת הקלאסית מחזיקה בו 3 עותקים של הנתונים שלה.
// כשהמקום נגמר, כתיבה זורקת שגיאה, ושגיאה בתוך לולאת הציור עוצרת את המתחם. לכן:
// 1. כל כתיבה של המתחם עוברת כאן ולא זורקת.
// 2. ארכיונים (תחזיות ישנות, צ׳אט ישן, לקחים שנדחקו) נכתבים ל-IndexedDB של המתחם (מסד mdw-store), לא ל-localStorage.
// 3. כשהמקום נגמר: מעבירים ארכיונים ישנים מ-localStorage ל-IndexedDB (קודם שמירה, ורק אחרי הצלחה הסרה) ומנסים שוב.
// לא נוגעים במפתחות של המערכת הקלאסית.
const DB = 'mdw-store', ST = 'arch';
let dbp = null;
function db() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => { if (!('indexedDB' in self)) return rej(new Error('אין IndexedDB')); const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  dbp.catch(() => { dbp = null; }); return dbp;
}
const req = (store, fn) => new Promise((res, rej) => { const t = store.transaction(ST, 'readwrite'), s = t.objectStore(ST); let out; fn(s, v => out = v); t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); });
// הוספה לארכיון: אף פעם לא דורסים, רק מוסיפים
export async function archAppend(key, items) {
  if (!items || !items.length) return true;
  try { const d = await db(); await req(d, (s) => { const g = s.get(key); g.onsuccess = () => s.put((g.result || []).concat(items), key); }); return true; }
  catch (e) { // בלי IndexedDB: נשארים ב-localStorage כמו קודם
    try { const a = JSON.parse(localStorage.getItem(key + '.archive') || '[]'); localStorage.setItem(key + '.archive', JSON.stringify(a.concat(items))); return true; } catch (e2) { return false; }
  }
}
export async function archRead(key) { try { const d = await db(); return await req(d, (s, out) => { const g = s.get(key); g.onsuccess = () => out(g.result || []); }); } catch (e) { return []; } }

// ארכיונים ישנים ב-localStorage עוברים ל-IndexedDB. לוח המודעות נשאר במקום (קטן, ומוצג בממשק)
const KEEP = new Set(['mdw.notes.archive']);
let moving = null;
export function offload() {
  if (moving) return moving;
  moving = (async () => {
    let freed = 0;
    for (const k of Object.keys(localStorage)) {
      if (!k.startsWith('mdw.') || !k.endsWith('.archive') || KEEP.has(k)) continue;
      let v; try { v = JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { continue; }
      const ok = await archAppend(k.slice(0, -8), Array.isArray(v) ? v : [v]);
      if (ok && dbp) { freed += (localStorage.getItem(k) || '').length; localStorage.removeItem(k); }
    }
    return freed;
  })().finally(() => { moving = null; });
  return moving;
}
const pending = new Map(); let warned = false; const warnSubs = new Set();
export const onStorageWarn = f => warnSubs.add(f);
// כתיבה בטוחה: מחזירה true אם נשמר. אם אין מקום, מפנה ארכיונים ומנסה שוב ברקע
export function lsSet(k, v) {
  try { localStorage.setItem(k, v); pending.delete(k); return true; }
  catch (e) {
    pending.set(k, v);
    offload().then(() => { for (const [pk, pv] of pending) { try { localStorage.setItem(pk, pv); pending.delete(pk); } catch (e2) { if (!warned) { warned = true; warnSubs.forEach(f => f(usage())); } } } });
    return false;
  }
}
// כמה מקום תופס כל חלק: המתחם, המערכת הקלאסית, אחר. בתווים (בערך בתים × 2 בדפדפן)
export function usage() {
  let world = 0, classic = 0, other = 0;
  for (const k of Object.keys(localStorage)) { const n = (localStorage.getItem(k) || '').length + k.length; if (k.startsWith('mdw.')) world += n; else if (k.startsWith('multiDesk')) classic += n; else other += n; }
  return { world, classic, other, total: world + classic + other };
}
