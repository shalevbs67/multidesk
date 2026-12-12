// בסיס הידע של המתחם: מה שנאסף עד היום על המערכת ועל המסחר של המשתמש, ועוד הערות שהמשתמש מוסיף.
// הסוכנים מצטטים מכאן בדיונים. הערות המשתמש נשמרות בדפדפן בלבד (localStorage), לא בשרת.

export const FACTS = [
  { id: 'shorts', tags: ['short', 'risk', 'history'], who: ['risk', 'devil', 'tm'], text: 'בייצוא של 9.12: 28 עסקאות ב-4 ימים, 82% מהן שורטים, ואחוז הצלחה של כ-25% מול נקודת איזון של כ-42%.' },
  { id: 'htf', tags: ['short', 'trend', 'htf'], who: ['risk', 'smc', 'scanner'], text: 'הסיבה הראשונה להפסדים: שורטים נגד המגמה בטווח הגבוה.' },
  { id: 'dup', tags: ['correlation', 'risk'], who: ['risk'], text: 'איתותים כפולים ומתואמים, כמו זהב וכסף או ביטקוין ואת׳ריום, הכפילו את אותו הימור.' },
  { id: 'score', tags: ['score', 'stats'], who: ['tm', 'devil'], text: 'הציון לא ניבא תוצאה, והסף 68 מעולם לא נבדק סטטיסטית.' },
  { id: 'sample', tags: ['stats'], who: ['tm', 'devil'], text: 'המדגם קטן מדי לכיוונון: 28 עסקאות לא מספיקות כדי לשנות כללים.' },
  { id: 'cost', tags: ['cost', 'risk'], who: ['risk', 'exit'], text: 'איתותים מלפני תיקון העלויות היו אופטימיים מדי ב-R. עלות מסחר נספרת בכל חישוב.' },
  { id: 'event60', tags: ['event', 'news'], who: ['news', 'risk'], text: 'כלל הוועדה: לא נכנסים בחלון של 60 דקות לפני ואחרי אירוע מאקרו חשוב.' },
  { id: 'nob', tags: ['committee'], who: ['scanner'], text: 'הוועדה לא חוסמת ולא מסננת איתותים. היא מייעצת, וההחלטה שלך.' },
  { id: 'nosrc', tags: ['data'], who: ['news', 'devil'], text: 'מדיניות הנתונים: אין מקור = "אין מקור". DXY עדיין בלי מקור חי, ומקורות Bybit/OKX לא נבדקו אמיתית.' },
  { id: 'mas', tags: ['trend', 'ma'], who: ['entry', 'scanner', 'smc'], text: 'הממוצעים שלך: 7/13/50/200/400/800. אזהרת מתיחה מעל 3 ATR מ-EMA50.' },
  { id: 'tp', tags: ['exit'], who: ['exit'], text: 'היעדים הקבועים: TP1 ב-1.5R, TP2 ב-2.5R, TP3 ב-4R. ב-1R מזיזים סטופ לכניסה, ב-1.5R מימוש חלקי.' },
  { id: 'trail', tags: ['exit'], who: ['exit', 'risk'], text: 'סטופ נגרר: EMA13 פחות 0.25 ATR.' },
  { id: 'atrx', tags: ['exit', 'vol'], who: ['exit', 'risk'], text: 'כשה-ATR גבוה פי 1.6 מהממוצע, היעדים מתרחבים פי 1.15.' },
  { id: 'shadow', tags: ['stats', 'committee'], who: ['tm'], text: 'המלצה פתוחה: מעקב צל אחרי איתותים שהשערים חסמו, כדי לדעת אם השערים בכלל עוזרים.' },
  { id: 'heur', tags: ['stats', 'scenario'], who: ['tm', 'devil'], text: 'ההסתברויות בתרחישים הן הערכה מהיוריסטיקה, לא סטטיסטיקה.' },
  { id: 'psy', tags: ['levels'], who: ['exit', 'smc'], text: 'בדיקות לפני איתות: נזילות, FVG, BOS, פיבונאצ׳י, רמות פסיכולוגיות, גבוה/נמוך של אתמול ושל השבוע שעבר.' },
];

const KEY = 'mdw.notes';
export function notes() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } }
const saveNotes = n => localStorage.setItem(KEY, JSON.stringify(n));
// פריט בלוח: הערה, הוראה או נקודה לבדיקה. אפשר לצרף תמונה ותיאור שלה.
export const NOTE_TYPES = { note: '📝 הערה', order: '📣 הוראה', check: '🔍 לבדיקה' };
export function addNote(text, asset, o = {}) {
  const n = notes(); const it = { id: Math.max(Date.now(), ...n.map(x => x.id + 1)), text: String(text).slice(0, 600), asset: asset || null, t: new Date().toISOString(), type: NOTE_TYPES[o.type] ? o.type : 'note', desc: o.desc ? String(o.desc).slice(0, 600) : '', img: o.img || null, concl: [] };
  n.unshift(it);
  // הלוח מחזיק עד 60 פריטים פעילים. פריט שנדחק עובר לארכיון, לא נמחק
  while (n.length > 60) { const x = n.pop(); archPush(x); }
  saveNotes(n); return it;
}
export function updateNote(id, patch) { const n = notes(), x = n.find(y => y.id === id); if (!x) return null; Object.assign(x, patch); saveNotes(n); return x; }
function archPush(x) { const arch = JSON.parse(localStorage.getItem(KEY + '.archive') || '[]'); arch.unshift({ ...x, archived: new Date().toISOString() }); localStorage.setItem(KEY + '.archive', JSON.stringify(arch)); }

// ---------- תמונות מצורפות: נשמרות ב-IndexedDB של הדפדפן (מסד mdw-world, מאגר images) ----------
let dbp = null;
function db() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => { if (!('indexedDB' in self)) return rej(new Error('אין IndexedDB')); const r = indexedDB.open('mdw-world', 1); r.onupgradeneeded = () => r.result.createObjectStore('images'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  dbp.catch(() => { dbp = null; }); return dbp;
}
export async function putImage(key, blob) { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('images', 'readwrite'); t.objectStore('images').put(blob, key); t.oncomplete = () => res(true); t.onerror = () => rej(t.error); }); }
export async function getImage(key) { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('images'); const q = t.objectStore('images').get(key); q.onsuccess = () => res(q.result || null); q.onerror = () => rej(q.error); }); }
// הקטנת תמונה לפני שמירה (צד ארוך עד 1280 פיקסלים, JPEG): חוסך מקום ונשאר קריא
export async function shrinkImage(file, max = 1280) {
  const bmp = await createImageBitmap(file); const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(res => c.toBlob(b => res(b || file), 'image/jpeg', 0.84));
}

// ---------- מה שהסוכנים למדו מהלוח (פקודת "למד"): נשמר ב-mdw.learned ומשמש בשיחות, בניתוח ובצ׳אט ----------
const LKEY = 'mdw.learned';
export function learned() { try { return JSON.parse(localStorage.getItem(LKEY)) || []; } catch (e) { return []; } }
export function learn(item) {
  const L = learned(); if (L.some(x => x.text === item.text)) return null;
  const it = { id: Date.now() + Math.random(), t: new Date().toISOString(), tags: [], asset: null, uses: 0, ...item };
  L.unshift(it); while (L.length > 120) { const x = L.pop(); const a = JSON.parse(localStorage.getItem(LKEY + '.archive') || '[]'); a.unshift(x); localStorage.setItem(LKEY + '.archive', JSON.stringify(a)); }
  localStorage.setItem(LKEY, JSON.stringify(L)); return it;
}
// פריטי למידה רלוונטיים לנכס/תגיות. סוכן "משתמש" בפריט: נספר כדי לגוון
export function learnedFor(asset, tags = [], k = 3) {
  const L = learned(); const sc = x => (x.asset === asset ? 3 : !x.asset ? 1 : 0) + (x.tags || []).filter(t => tags.includes(t)).length;
  return L.map(x => [sc(x), x]).filter(([v]) => v > 0).sort((a, b) => b[0] - a[0] || (a[1].uses || 0) - (b[1].uses || 0)).slice(0, k).map(([, x]) => x);
}
export function usedLearned(id) { const L = learned(), x = L.find(y => y.id === id); if (x) { x.uses = (x.uses || 0) + 1; localStorage.setItem(LKEY, JSON.stringify(L)); } }
// תגיות מתוך טקסט חופשי
const TAGW = { stop: /סטופ|stop/i, entry: /כניסה|entry/i, exit: /יציאה|יעד|tp/i, risk: /סיכון|לוט|גודל|risk/i, trend: /מגמה|trend/i, level: /רמה|תמיכה|התנגדות|\d{2,}/, news: /חדשות|אירוע|ריבית|נתון|fomc|cpi/i, short: /שורט|short|ירידה/i, long: /לונג|long|עלייה/i, vol: /תנודתיות|atr/i, time: /שעה|סשן|לונדון|ניו יורק|אסיה/i };
export const tagsOf = s => Object.entries(TAGW).filter(([, r]) => r.test(s || '')).map(([k]) => k);
// הסרת הערה: לא מוחקים לגמרי. ההערה עוברת ל"ארכיון הערות" באותו אחסון (כלל: לא מוחקים נתוני משתמש)
export function archiveNote(id) {
  const n = notes(), x = n.find(y => y.id === id); if (!x) return n;
  archPush(x);
  const rest = n.filter(y => y.id !== id); localStorage.setItem(KEY, JSON.stringify(rest));
  return rest;
}

// בחירת עובדה רלוונטית לסוכן ולנושא
export function factFor(role, tags = [], used = new Set()) {
  const pool = FACTS.filter(f => !used.has(f.id) && f.who.includes(role) && (!tags.length || f.tags.some(t => tags.includes(t))));
  const f = pool[0] || FACTS.find(f => !used.has(f.id) && f.who.includes(role));
  if (f) used.add(f.id);
  return f || null;
}
export function noteFor(assetId) {
  const n = notes();
  return n.find(x => x.asset === assetId) || n.find(x => !x.asset) || null;
}
