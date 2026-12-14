// מאגר הידע של המייסד. ידע מהמייסד הוא מקור להשערות, לא אמת שאין לערער עליה:
// שום פריט לא משנה אוטומטית מנגנון החלטה. הוא עובר תהליך גלוי, וכל מעבר שלב נרשם.
// לא מוחקים: עריכה יוצרת גרסה חדשה (הקודמות נשמרות), והסרה היא העברה לארכיון.
import { ROOMS } from './scene.js';
import { AGENTS, agentById, agentsIn, G } from './agents.js';
import { lsSet, archAppend } from './store.js';
import { putImage, FACTS, learned } from './knowledge.js';
import { feed } from './talk.js';
import { audit } from './insight.js';
import { startResearch, ruleText, validRule } from './research.js';

const LS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const K = 'mdw.fkb';
export const CATS = ['פילוסופיית שוק', 'מבנה שוק', 'פיבונאצ׳י', 'ויליאם גאן', 'דוגמאות היסטוריות', 'תצפיות', 'משוב וביקורת', 'טעויות נפוצות', 'תמונות', 'השערות', 'מחקר', 'שאלות מחקר', 'סתירות', 'אימות', 'רמות', 'ניתוח עומק', 'ניתוחים', 'הערות', 'שאלות'];
export const STATUS = { received: 'התקבל', read: 'נקרא', testing: 'בבדיקה', partial: 'נתמך חלקית', supported: 'נתמך בראיות', refuted: 'הופרך' };
export const STAGES = ['נוסף', 'סווג', 'נבדק מקור והקשר', 'הופץ למחלקות', 'נקרא והובן', 'נבדק מחקרית', 'ביקורת בלתי תלויה', 'תועדו מסקנות ומגבלות', 'המאגר עודכן'];
// שיוך ראשוני למחלקות לפי נושא. המייסד יכול לשנות
const ROUTE = [
  [/פיבונא|fib|תיקון/i, ['lab', 'academy', 'trade']], [/גאן|gann/i, ['lab', 'academy', 'evo']], [/מבנה|שבירה|bos|choch|שיא|שפל/i, ['trade', 'signals']],
  [/סיכון|סטופ|לוט|גודל/i, ['risk', 'protect']], [/חדשות|ריבית|אירוע|מאקרו|fomc|cpi/i, ['news', 'council']], [/טעות|טעויות|לקח/i, ['memory', 'perf']],
  [/רמה|רמות|תמיכה|התנגדות/i, ['trade', 'signals']], [/זמן|סשן|שעה/i, ['news', 'lab']], [/היסטור|דוגמ/i, ['lab', 'memory']], [/פילוסופ|פסיכולוג|משמעת/i, ['academy', 'memory']],
];
const CAT_ROUTE = { 'פיבונאצ׳י': ['lab', 'academy', 'trade'], 'ויליאם גאן': ['lab', 'academy', 'evo'], 'מבנה שוק': ['trade', 'signals'], 'רמות': ['trade', 'signals'], 'טעויות נפוצות': ['memory', 'perf'], 'משוב וביקורת': ['memory', 'perf'], 'פילוסופיית שוק': ['academy', 'memory'], 'דוגמאות היסטוריות': ['lab', 'memory'], 'מחקר': ['lab', 'evo'], 'שאלות מחקר': ['lab', 'evo'], 'סתירות': ['council', 'perf'], 'אימות': ['perf', 'lab'] };
export function classify(text, cat) {
  const rooms = new Set(CAT_ROUTE[cat] || []); for (const [re, rs] of ROUTE) if (re.test(text)) rs.forEach(r => rooms.add(r));
  if (!rooms.size) rooms.add('academy');
  const guess = cat || (/פיבונא|fib/i.test(text) ? 'פיבונאצ׳י' : /גאן|gann/i.test(text) ? 'ויליאם גאן' : /מבנה/i.test(text) ? 'מבנה שוק' : /טעות/i.test(text) ? 'טעויות נפוצות' : /\?$/.test(text.trim()) ? 'שאלות' : 'הערות');
  return { cat: guess, rooms: [...rooms].slice(0, 4) };
}

export const items = () => LS(K, []);
const save = L => lsSet(K, JSON.stringify(L));
export const itemById = id => items().find(x => x.id === id) || null;
export function list({ q = '', cat = '', status = '', archived = false } = {}) {
  return items().filter(x => !!x.archived === !!archived && (!cat || x.cat === cat) && (!status || x.status === status) && (!q || [x.title, x.content, x.source, (x.tags || []).join(' ')].join(' ').includes(q))).sort((a, b) => b.updated - a.updated);
}
const log = (x, text) => { (x.log = x.log || []).push({ t: Date.now(), text }); if (x.log.length > 60) x.log.splice(0, x.log.length - 60); };

// הוספה: שלבים 1-4 קורים כאן בגלוי. סיווג מוצע, בדיקת מקור והקשר (מה חסר), והפצה למחלקות
export function add({ title, content, source = '', cat = '', tags = [], rooms = null, agents = [], rule = null, limits = '' }) {
  title = String(title || '').trim(); content = String(content || '').trim(); if (!title && !content) return null;
  const c = classify(title + ' ' + content, cat), now = Date.now();
  const x = { id: 'kb' + now.toString(36) + Math.random().toString(36).slice(2, 5), title: title || content.slice(0, 60), content, source: String(source || '').trim(), date: now, updated: now, cat: c.cat, tags: (Array.isArray(tags) ? tags : String(tags).split(/[,،\s]+/)).map(s => String(s).trim()).filter(Boolean),
    v: 1, versions: [], rooms: rooms && rooms.length ? rooms : c.rooms, agents, status: 'received', stage: 0, sup: [], con: [], limits: String(limits || ''), reads: {}, understood: {}, tests: [], critique: [], rule: validRule(rule) ? rule : null, archived: false, img: null, log: [] };
  log(x, 'נוסף למאגר'); x.stage = 1; log(x, `סווג: ${x.cat} · מחלקות: ${x.rooms.map(rn).join(', ')}`);
  const ctx = contextCheck(x); x.stage = 2; log(x, ctx);
  x.stage = 3; log(x, 'הופץ למחלקות, ממתין לקריאה');
  const L = items(); L.unshift(x); save(L); audit('kb', `ידע חדש מהמייסד: ${x.title}`, x.id); return x;
}
export function contextCheck(x) {
  const miss = [];
  if (!x.source) miss.push('אין מקור: יסומן "אין מקור" עד שתוסיף');
  if (!x.rule) miss.push('אין כלל מנוסח שאפשר לבדוק, אז אפשר לקרוא ולדון אבל לא לאמת');
  if (x.content.length < 40) miss.push('התוכן קצר, אולי חסר הקשר');
  return miss.length ? 'בדיקת מקור והקשר: ' + miss.join(' · ') : 'בדיקת מקור והקשר: יש מקור וכלל לבדיקה';
}
// עריכה: הגרסה הקודמת נשמרת בתוך הפריט
export function edit(id, patch, note = '') {
  const L = items(), x = L.find(y => y.id === id); if (!x) return null;
  x.versions.push({ v: x.v, t: x.updated, title: x.title, content: x.content, source: x.source, cat: x.cat, tags: x.tags, rule: x.rule, limits: x.limits, note });
  if (x.versions.length > 30) { const old = x.versions.splice(0, x.versions.length - 30); archAppend('mdw.fkb.versions', old.map(o => ({ id, ...o }))); }
  for (const k of ['title', 'content', 'source', 'cat', 'tags', 'rooms', 'agents', 'limits']) if (patch[k] != null) x[k] = patch[k];
  if (patch.rule !== undefined) x.rule = validRule(patch.rule) ? patch.rule : null;
  x.v++; x.updated = Date.now(); log(x, `גרסה ${x.v}${note ? ': ' + note : ''}`);
  // תוכן או כלל השתנו: הקריאות וההבנה של הגרסה הקודמת כבר לא תקפות
  if (patch.content != null || patch.rule !== undefined) { x.understood = {}; if (x.stage > 3) x.stage = 3; if (x.status !== 'received') { x.status = 'read'; log(x, 'התוכן השתנה: ההבנה תיבדק מחדש'); } }
  save(L); audit('kb', `עריכה, גרסה ${x.v}: ${x.title}`, id); return x;
}
// ארכיון, לא מחיקה. עותק נשמר ב-IndexedDB ורק אז מסומן, והפריט נשאר זמין לשחזור
export async function archive(id, on = true) {
  const L = items(), x = L.find(y => y.id === id); if (!x) return null;
  if (on) { const ok = await archAppend('mdw.fkb.archive', [{ ...x, archivedAt: Date.now() }]); if (ok === false) return null; }
  x.archived = !!on; x.updated = Date.now(); log(x, on ? 'הועבר לארכיון' : 'שוחזר מהארכיון'); save(L); audit('kb', `${on ? 'ארכיון' : 'שחזור'}: ${x.title}`, id); return x;
}
export async function attachImage(id, blob) {
  const key = 'fkb:' + id + ':' + Date.now(); await putImage(key, blob);
  const L = items(), x = L.find(y => y.id === id); if (!x) return null; x.img = key; log(x, 'צורפה תמונה. אין ניתוח תמונה אוטומטי: עובדים מהתיאור'); save(L); return x;
}
export function addEvidence(id, side, text, src = 'המייסד') {
  const L = items(), x = L.find(y => y.id === id); if (!x || !text) return null;
  (side === 'con' ? x.con : x.sup).push({ t: Date.now(), text, src }); log(x, (side === 'con' ? 'ראיה סותרת: ' : 'ראיה תומכת: ') + text); save(L); return x;
}

// ---------- קריאה והבנה במחלקות ----------
// "נקרא" = סוכן במחלקה הציג את הפריט בחדר. "הובן" = הסוכן ניסח מחדש את הכלל במילים של הפרמטרים (תנאי, כיוון, אופק),
// כך שאפשר לבדוק שהוא הבין מה לבדוק. בלי כלל מנוסח אין בדיקת הבנה, והפריט נשאר "נקרא" בלבד. גישה לפריט היא לא למידה.
export function pendingRead() {
  for (const x of items()) { if (x.archived) continue; const r = x.rooms.find(r => !x.reads[r]); if (r) return { x, room: r }; }
  return null;
}
export function present(talk) {
  const p = pendingRead(); if (!p) return false;
  const { x, room } = p, A = (x.agents.map(agentById).find(a => a && a.room === room)) || agentsIn(room)[0]; if (!A) return false;
  const L = items(), y = L.find(z => z.id === x.id), now = Date.now();
  y.reads[room] = { t: now, by: A.id };
  let text = `פריט מהמייסד, ${y.cat}: "${cut(y.title, 70)}". ${G(A, 'קראתי', 'קראתי')}.`;
  if (y.rule) { y.understood[room] = { t: now, by: A.id, text: ruleText(y.rule) }; text += ` מה שאני מבין שצריך לבדוק: ${ruleText(y.rule)}. זה עדיין השערה, לא כלל עבודה`; }
  else text += ' אין כלל מנוסח, אז אני לא יכול לבדוק אותו מול הנתונים. נשאר כהקשר לדיון';
  if (!y.source) text += '. אין מקור';
  if (y.status === 'received') y.status = 'read';
  if (y.rooms.every(r => y.reads[r])) { y.stage = Math.max(y.stage, 4); log(y, `נקרא בכל ${y.rooms.length} המחלקות${y.rule ? ', ההבנה נבדקה מול הכלל' : ', בלי בדיקת הבנה כי אין כלל'}`); }
  save(L); talk.say(room, A.id, 'kb', text, {}); return true;
}
const cut = (s, n) => (s = String(s || ''), s.length > n ? s.slice(0, n - 1) + '…' : s);
const rn = id => (ROOMS.find(r => r.id === id) || {}).name || id;

// ---------- בדיקה מחקרית וביקורת בלתי תלויה ----------
export function test(id) {
  const x = itemById(id); if (!x || !x.rule) return null;
  const L = items(), y = L.find(z => z.id === id); y.status = 'testing'; log(y, 'נשלח לבדיקה מחקרית: ' + ruleText(y.rule)); save(L);
  return startResearch(y.rule, 'kb', id, rec => onTested(id, rec));
}
function onTested(id, rec) {
  const L = items(), y = L.find(z => z.id === id); if (!y) return;
  y.tests.unshift({ t: rec.t, study: rec.id, v: rec.v.k, he: rec.v.he, why: rec.v.why, n: rec.T.n }); y.stage = Math.max(y.stage, 5);
  // ביקורת בלתי תלויה: סוכן ממחלקה שלא קיבלה את הפריט (ביצועים ודיוק או הסיכונים), מנסח מה הבדיקה לא מוכיחה
  const critic = AGENTS.find(a => (a.room === 'perf' || a.room === 'risk') && !y.rooms.includes(a.room)) || AGENTS.find(a => !y.rooms.includes(a.room));
  const c = [];
  if (rec.T.n < 40) c.push(`${rec.T.n} אירועים זה מעט. תוצאה כזו יכולה להיות מקרית`);
  if (rec.T.te.n < 10) c.push('בחלק שלא שימש לבדיקה יש פחות מ-10 אירועים, אז אין אימות אמיתי מחוץ למדגם');
  else if (Math.sign(rec.T.tr.edge || 0) !== Math.sign(rec.T.te.edge || 0)) c.push('החלק הראשון והחלק השני של הנתונים לא מסכימים: סימן להתאמת יתר');
  const skip = rec.per.filter(p => p.skip).length; if (skip) c.push(`${skip} נכסים לא נבדקו בכלל`);
  const mixed = rec.per.filter(p => !p.skip && p.n >= 5); const pos = mixed.filter(p => p.p > p.p0).length;
  if (mixed.length >= 3 && pos / mixed.length < 0.6 && rec.v.k !== 'refuted') c.push(`רק ${pos} מתוך ${mixed.length} נכסים מראים יתרון: התוצאה נשענת על מעט נכסים`);
  if (rec.T.avgAtr != null && Math.abs(rec.T.avgAtr) < 0.15) c.push(`התנועה הממוצעת ${rec.T.avgAtr.toFixed(2)} ATR: גם אם הכיוון נכון, אחרי עלויות ייתכן שלא נשאר כלום`);
  if (!c.length) c.push('לא מצאתי חולשה בולטת בבדיקה, אבל זה מדגם של שבועות ספורים');
  y.critique.unshift({ t: Date.now(), by: critic ? critic.id : '', text: c.join(' · ') }); y.stage = Math.max(y.stage, 6);
  // סטטוס לפי הראיות, אחרי הביקורת. "נתמך בראיות" רק אם הביקורת לא מצאה בעיית אימות מחוץ למדגם
  const oosBad = c.some(s => s.includes('מחוץ למדגם') || s.includes('לא מסכימים'));
  y.status = rec.v.k === 'supported' ? (oosBad ? 'partial' : 'supported') : rec.v.k === 'partial' ? 'partial' : rec.v.k === 'refuted' ? 'refuted' : 'read';
  y.limits = [...new Set([...(y.limits ? [y.limits] : []), ...rec.limits])].join(' · ');
  y.stage = 7; log(y, `מסקנה: ${STATUS[y.status]}. ${rec.v.why}`);
  y.stage = 8; y.updated = Date.now(); log(y, 'המאגר עודכן. שום מנגנון החלטה לא השתנה אוטומטית');
  save(L); audit('kb', `נבדק: ${y.title} · ${STATUS[y.status]}`, id);
}
export const presentable = () => !!pendingRead();

// ---------- מוניטור כיסוי הידע באקדמיה ----------
// מודדים כל שלב בנפרד. גישה לפריט היא לא למידה, ותוכן שנכנס לאקדמיה הוא לא אמין רק בגלל זה.
// זמין: כל סוכן יכול לגשת. משויך: מחלקות או סוכנים שהפריט נשלח אליהם. נקרא: הוצג או צוטט בשיחה מתועדת.
// הובן: יש בדיקת הבנה (ניסוח מחדש של כלל בדיק). יושם: נבדק במחקר. אומת: נתמך בראיות. בסתירה: יש ראיה סותרת או הופרך.
export function coverage() {
  const now = Date.now(), cited = t => feed.filter(m => m.text && t && m.text.includes(t.slice(0, 40))).length;
  const fk = items().filter(x => !x.archived).map(x => ({ kind: 'fkb', id: x.id, title: x.title, src: x.source || 'אין מקור', noSrc: !x.source, assigned: x.rooms.length, read: Object.keys(x.reads).length, understood: Object.keys(x.understood).length, applied: x.tests.length, validated: x.status === 'supported', partial: x.status === 'partial', conflict: x.status === 'refuted' || x.con.length > 0, age: (now - x.updated) / 864e5, status: STATUS[x.status], rule: !!x.rule }));
  const ac = FACTS.map(f => { const c = cited(f.text); return { kind: 'academy', id: f.id, title: f.text, src: 'ניתוח הייצוא והמערכת', noSrc: false, assigned: AGENTS.filter(a => f.who.includes(a.lens)).length, assignedUnit: 'סוכנים', read: c ? 1 : 0, cites: c, understood: 0, applied: 0, validated: false, conflict: false, age: null, status: c ? 'צוטט בשיחה' : 'זמין, לא צוטט', rule: false }; });
  const le = learned().map(l => ({ kind: 'learned', id: String(l.id), title: l.text, src: l.src || 'לוח המודעות', noSrc: !l.src && !l.from, assigned: AGENTS.length, assignedUnit: 'סוכנים', read: l.uses ? 1 : 0, cites: l.uses || 0, understood: 0, applied: 0, validated: false, conflict: false, age: l.t ? (now - new Date(l.t).getTime()) / 864e5 : null, status: l.uses ? `שימש ${l.uses} פעמים בשיחה` : 'עוד לא שימש', rule: false }));
  const all = [...fk, ...ac, ...le], cnt = f => all.filter(f).length;
  const funnel = { available: all.length, assigned: cnt(x => x.assigned > 0), read: cnt(x => x.read > 0), understood: cnt(x => x.understood > 0), applied: cnt(x => x.applied > 0), validated: cnt(x => x.validated), conflict: cnt(x => x.conflict), noSrc: cnt(x => x.noSrc), stale: cnt(x => x.age != null && x.age > 30) };
  const byRoom = ROOMS.filter(r => r.id !== 'lobby').map(r => { const mine = items().filter(x => !x.archived && x.rooms.includes(r.id)); return { id: r.id, name: r.name, assigned: mine.length, read: mine.filter(x => x.reads[r.id]).length, understood: mine.filter(x => x.understood[r.id]).length, applied: mine.filter(x => x.tests.length).length, validated: mine.filter(x => x.status === 'supported').length }; });
  return { all, fk, ac, le, funnel, byRoom };
}
