// העברת זיכרונות והיסטוריה מהמתחם הישן ליומן המחקר, עם מקור (provenance). העתקה בלבד: המפתחות המקוריים לא נמחקים ולא משתנים.
// אידמפוטנטי: לכל מפתח נשמר ה-hash של הערך שהועבר; ריצה חוזרת על אותו ערך לא מוסיפה רשומה, ערך שהשתנה נוסף כגרסה חדשה.
import { sha256 } from '../util.js';

export const MIGRATION_VERSION = 'mig/1';
// מה עובר ולמה. שאר מפתחות mdw.* נשארים במקומם ובגיבוי
export const MEMORY_KEYS = [
  ['mdw.hist', 'דיוק היסטורי של הסוכנים הישנים לפי משטר ותנאי'],
  ['mdw.preds', 'תחזיות הדיונים הישנים ותוצאותיהן'],
  ['mdw.lessons', 'לקחים שהוצעו/אושרו במתחם הישן'],
  ['mdw.learned', 'פריטים שסומנו "למד" בלוח המודעות'],
  ['mdw.fkb', 'מאגר הידע של המייסד'],
  ['mdw.fkb.versions', 'גרסאות מאגר הידע'],
  ['mdw.fkb.archive', 'ארכיון מאגר הידע'],
  ['mdw.notes', 'לוח המודעות'],
  ['mdw.notes.archive', 'ארכיון לוח המודעות'],
  ['mdw.research', 'בדיקות כללים מהמתחם הישן'],
  ['mdw.council', 'החלטות אולם המועצה הישן'],
  ['mdw.meetings', 'פגישות הנהלה'],
  ['mdw.rounds', 'דוחות סבב'],
  ['mdw.audit', 'יומן ביקורת ישן'],
];

export async function migrateMemories({ ls = globalThis.localStorage, journal, at = Date.now() }) {
  const rep = { imported: [], unchanged: [], missing: [], bad: [] };
  for (const [key, what] of MEMORY_KEYS) {
    const raw = ls.getItem(key);
    if (raw == null) { rep.missing.push(key); continue; }
    let value; try { value = JSON.parse(raw); } catch (e) { rep.bad.push(key); value = null; }
    const h = await sha256(raw), mark = await journal.getKV('mig:' + key);
    if (mark && mark.hash === h) { rep.unchanged.push(key); continue; }
    const rec = await journal.append('migration.import', { key, what, value, raw: value == null ? raw : undefined, chars: raw.length }, { at, provenance: { sourceKey: key, sourceHash: h, from: 'world/legacy (localStorage)', version: MIGRATION_VERSION, copiedNotMoved: true }, supersedes: mark?.seq ?? null });
    await journal.setKV('mig:' + key, { hash: h, seq: rec.seq, at });
    rep.imported.push(key);
  }
  return rep;
}
