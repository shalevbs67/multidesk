// בסיס הידע של המתחם: מה שנאסף עד היום על המערכת ועל המסחר של המשתמש, ועוד הערות שהמשתמש מוסיף.
// הסוכנים מצטטים מכאן בדיונים. הערות המשתמש נשמרות בדפדפן בלבד (localStorage), לא בשרת.

export const FACTS = [
  { id: 'shorts', tags: ['short', 'risk', 'history'], who: ['risk', 'devil', 'tm'], text: 'בייצוא של 9.12: 28 עסקאות ב-4 ימים, 82% מהן שורטים, ואחוז הצלחה של כ-25% מול נקודת איזון של כ-42%.' },
  { id: 'htf', tags: ['short', 'trend', 'htf'], who: ['risk', 'smc', 'scanner'], text: 'הסיבה הראשונה להפסדים: שורטים נגד המגמה בטווח הגבוה.' },
  { id: 'dup', tags: ['correlation', 'risk'], who: ['risk'], text: 'איתותים כפולים ומתואמים (זהב וכסף, ביטקוין ואת׳ריום) הכפילו את אותו הימור.' },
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
export function addNote(text, asset) {
  const n = notes(); n.unshift({ id: Date.now(), text: String(text).slice(0, 400), asset: asset || null, t: new Date().toISOString() });
  localStorage.setItem(KEY, JSON.stringify(n.slice(0, 60)));
  return n;
}
// הסרת הערה: לא מוחקים לגמרי. ההערה עוברת ל"ארכיון הערות" באותו אחסון (כלל: לא מוחקים נתוני משתמש)
export function archiveNote(id) {
  const n = notes(), x = n.find(y => y.id === id); if (!x) return n;
  const arch = JSON.parse(localStorage.getItem(KEY + '.archive') || '[]'); arch.unshift({ ...x, archived: new Date().toISOString() });
  localStorage.setItem(KEY + '.archive', JSON.stringify(arch));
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
