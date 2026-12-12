// שיחות חיות בכל חדר: הסוכנים מדברים כל הזמן, מחזקים כשמסכימים, מבקרים בצורה בונה כשלא,
// ומסיקים מסקנות. מסקנות שמגובות בנתונים נשלחות לחדר הזיכרון כ"לקח מועמד" (אתה מאשר או דוחה).
// סוכן שצריך משהו ממומחה בחדר אחר קם, הולך אליו, שואל, וחוזר (המנגנון כאן, ההליכה ב-main.js).
import { AGENTS, agentById, agentsIn, viewOf, G, stanceHe, PRICE_LENSES } from './agents.js';
import { ASSETS, market, byId } from './data.js';
import { addLesson } from './learn.js';
import { evoState } from './evo.js';

export const feed = [];
const subs = new Set();
export const onTalk = f => (subs.add(f), () => subs.delete(f));
const push = m => { m.t = Date.now(); feed.push(m); if (feed.length > 300) feed.shift(); subs.forEach(f => { try { f(m); } catch (e) { console.warn(e); } }); };
const pick = a => a[Math.floor(Math.random() * a.length)];
const clean = s => String(s || '').trim().replace(/[.:]+$/, '');
const j = (...p) => { let o = ''; for (let x of p) { if (x == null || !String(x).trim()) continue; x = String(x).trim(); if (!o) { o = x; continue; } if (/[:,]$/.test(o)) o += ' ' + x; else { o = o.replace(/\.+$/, ''); if (!/[?!…]$/.test(o)) o += '.'; o += ' ' + x; } } o = o.replace(/[.:,]+$/, ''); return o ? (/[?!…]$/.test(o) ? o : o + '.') : ''; };
const isDir = v => v && v.stance !== 'neutral' && !(v.tags || []).includes('meta');
const nm = id => (agentById(id) || {}).name || '';

// מי שואל את מי (סוכן → מומחה בחדר אחר), ומה
const ASKS = [
  ['risk', 'judge', a => `איזו גרסה של אסטרטגיה עברה את המבחן מחוץ למדגם על ${a.name}?`],
  ['entry', 'season', a => `האם השעה הזו טובה לכניסה ב${a.name}?`],
  ['anchor', 'tm', a => `מה קרה בעבר במצבים כמו עכשיו ב${a.name}?`],
  ['quant', 'evo', a => `מה הדור האחרון באבולוציה הראה על ${a.name}?`],
  ['size', 'exit', a => `איפה הסטופ ההגיוני ב${a.name}? אני צריך אותו לגודל הפוזיציה.`],
  ['qual', 'cal', a => `יש אירוע בשעות הקרובות? זה סעיף ברשימה שלי.`],
  ['judge', 'stat', a => `כמה עסקאות צריך כדי לסמוך על תוצאה ב${a.name}?`],
  ['evo', 'regime', a => `באיזה משטר ${a.name} עכשיו? זה משנה איזו משפחת אסטרטגיות לגדל.`],
  ['confirm', 'quant', a => `תריצי לי בדיקת עבר על ${a.name}: אני רוצה לאמת לקח.`],
  ['tmgr', 'evr', a => `מתי החלון האסור הבא? יש לנו עסקה במעקב.`],
  ['t_struct', 'smc', a => `אפשר דוגמה חיה למבנה שוק ב${a.name} לשיעור?`],
  ['accu', 'replay', a => `אפשר לשחזר נקודה בעבר כדי לבדוק דיוק?`],
  ['edit', 'heads', a => `לכל כותרת בניתוח יש מקור?`],
  ['scen', 'analog', a => `מה האנלוגים אומרים ל-48 שעות ב${a.name}? אני רוצה לבדוק את התרחיש המוביל.`],
  ['mist', 'bias', a => `האם יש עכשיו נטייה חריגה לשורט ב${a.name}?`],
  ['volr', 'regime', a => `התנודתיות הזו היא משטר חדש או רגע חולף?`],
  ['ref', 'rep', a => `כמה פסקי ועדה כבר נבדקו?`],
  ['scanner', 'corr2', a => `אם ניכנס ל${a.name}, זה כפילות עם עסקה אחרת?`],
].filter(([x, y]) => agentById(x) && agentById(y) && agentById(x).room !== agentById(y).room);

export class Talk {
  constructor(getFocus, isNear) {
    this.getFocus = getFocus; this.isNear = isNear || (() => true);
    this.rooms = {}; this.walkT = 25; this.onWalk = null; this.busy = new Set(); this.n = 0;
    for (const id of new Set(AGENTS.map(a => a.room))) this.rooms[id] = { q: [], t: 2 + Math.random() * 6, i: 0, hold: 0 };
  }
  assetFor(room) { const r = this.rooms[room]; r.i++; return r.i % 3 === 0 ? ASSETS[(r.i / 3 | 0) % ASSETS.length].id : this.getFocus(); }
  update(dt) {
    for (const [id, r] of Object.entries(this.rooms)) {
      r.t -= dt; if (r.t > 0) continue;
      const m = r.q.shift();
      if (m) { push(m); r.t = Math.min(7, 1.8 + m.text.length / 42); continue; }
      if (r.hold > 0) { r.hold -= 1; r.t = 3; continue; }
      try { this.converse(id); } catch (e) { console.warn('talk', id, e); }
      r.t = this.isNear(id) ? 3 + Math.random() * 4 : 14 + Math.random() * 10;
    }
    this.walkT -= dt;
    if (this.walkT <= 0) { this.walkT = 35 + Math.random() * 30; this.maybeWalk(); }
  }
  say(room, who, kind, text, extra = {}) { if (text) this.rooms[room].q.push({ room, who, kind, text, ...extra }); }

  converse(room) {
    const ags = agentsIn(room).filter(a => !this.busy.has(a.id)); if (ags.length < 2) return;
    const asset = this.assetFor(room), a = byId(asset); if (!market[asset] || !market[asset].rep1h) return;
    this.n++;
    // פעם בכמה שיחות: מסקנה מגובה בנתונים מהחדר
    if (this.n % 4 === 0 && this.dataLesson(room, asset)) return;
    const A = ags[this.n % ags.length], B = pick(ags.filter(x => x !== A)), vA = viewOf(A.id, asset), vB = viewOf(B.id, asset);
    if (!vA || !vB) return;
    const meta = !isDir(vA) && !isDir(vB);
    this.say(room, A.id, 'share', meta ? j(vA.headline, vA.args[0]) : j(`${a.name}: ${vA.point}`), { to: B.id, asset, stance: vA.stance });
    if (meta) {
      this.say(room, B.id, 'add', j(pick([`${G(B, 'מוסיף', 'מוסיפה')} מהזווית שלי:`, 'ובהקשר הזה,', 'זה מתחבר למה שאני רואה:']), vB.headline), { to: A.id, asset });
      const tk = vA.reinforce || vB.reinforce || vA.different;
      if (tk) this.say(room, A.id, 'conclude', j('מה שאני לוקח מזה:', tk), { to: B.id, asset });
      return;
    }
    if (isDir(vA) && isDir(vB) && vA.stance === vB.stance) {
      this.say(room, B.id, 'support', j(pick([`${G(B, 'מחזק', 'מחזקת')} מזווית אחרת:`, `${G(B, 'מסכים', 'מסכימה')}, ואצלי:`, 'גם אני שם:']), vB.point), { to: A.id, asset, stance: vB.stance });
      this.say(room, A.id, 'conclude', j(`אז שתי זוויות שונות מסכימות על ${stanceHe(vA.stance)} ב${a.name}`, `זה מחזק, אבל לא מחליף תוכנית: ${vA.invalid ? 'מבטלים אם ' + clean(vA.invalid).replace(/^אם /,'') : 'צריך סטופ ויעד לפני כניסה'}`), { to: B.id, asset });
    } else if (isDir(vA) && isDir(vB)) {
      this.say(room, B.id, 'critique', j(pick(['לא כדי להתווכח, כדי שנלמד. אצלי זה הפוך:', `${G(B, 'רואה', 'רואה')} את זה אחרת, ושווה להבין למה:`, 'שאלה בונה:']), `${stanceHe(vB.stance)}, כי ${clean(vB.point)}`), { to: A.id, asset, stance: vB.stance });
      this.say(room, A.id, 'reply', j(`הוגן. מה שיכריע בינינו: ${clean(vA.invalid || vB.invalid || 'סגירת שעה מעבר לרמה הקרובה')}`, `עד אז ${G(A, 'אני מוריד', 'אני מורידה')} ביטחון ל-${Math.max(10, vA.conf - 12)}%`), { to: B.id, asset });
      this.say(room, B.id, 'conclude', j('מסקנה משותפת:', `כששתי עדשות חלוקות על ${a.name}, אין יתרון ברור`, 'מחכים לאישור, לא מנחשים'), { to: A.id, asset });
    } else {
      const d = isDir(vA) ? vA : vB, n = d === vA ? vB : vA, D = d === vA ? A : B, N = d === vA ? B : A;
      this.say(room, B.id, B === N ? 'critique' : 'add', B === N ? j(`${G(N, 'אני לא רואה', 'אני לא רואה')} עדיין כיוון:`, n.headline) : j(`${G(D, 'אני דווקא רואה', 'אני דווקא רואה')} ${stanceHe(d.stance)}:`, d.point), { to: A.id, asset });
      this.say(room, A.id, 'conclude', j(`אז ${nm(D.id)} ${G(D, 'רואה', 'רואה')} ${stanceHe(d.stance)} ו${nm(N.id)} עוד לא`, `זה סימן לחכות לאישור${d.invalid ? '. מה יבטל: ' + clean(d.invalid) : ''}`), { to: B.id, asset });
    }
  }

  // מסקנות שנשענות על מספרים, ונכנסות לזיכרון כלקח מועמד
  dataLesson(room, asset) {
    const a = byId(asset), ags = agentsIn(room), L = (by, key, text, evidence) => {
      const l = addLesson({ key, text, src: 'שיחה ב' + room, room, by, evidence });
      this.say(room, by, 'lesson', j(text, evidence ? '(' + evidence + ')' : ''), { asset, lesson: !!l });
      if (l) { const ar = agentsIn('memory')[0]; if (ar) this.say('memory', ar.id, 'lesson', j(`לקח חדש הגיע מ${nm(by)}:`, text, 'מחכה לאישור שלך'), { asset }); }
      return true;
    };
    const has = l => ags.find(x => x.lens === l);
    if (has('stats')) { const v = viewOf(has('stats').id, asset), m = v.headline.match(/(\d+)%/), n = +((v.headline.match(/ב-(\d+)/) || [])[1] || 0); if (m && n >= 100 && Math.abs(+m[1] - 50) >= 5) return L(has('stats').id, 'nature|' + asset, `${a.name} נוטה ${+m[1] > 50 ? 'להמשיך מגמה' : 'לחזור לממוצע'} בטווח של 12 שעות`, `${m[1]}% ב-${n} בדיקות`); }
    if (has('confirmer')) { const v = viewOf(has('confirmer').id, asset), m = v.headline.match(/עם המגמה ([+-][\d.]+)R, נגדה ([+-][\d.]+)R/); if (m && (+m[1] || +m[2])) return L(has('confirmer').id, 'htf|' + asset, +m[1] > +m[2] ? `על ${a.name}: עסקאות עם המגמה הגבוהה עבדו טוב יותר מאשר נגדה` : `על ${a.name}: הלקח "לא נגד המגמה הגבוהה" לא אושר בנתונים. צריך עוד בדיקה`, `עם ${m[1]}R, נגד ${m[2]}R`); }
    if (has('validator') || has('evo')) { const S = evoState(asset), h = S.hall[0]; if (h) return L((has('validator') || has('evo')).id, 'evo|' + asset + '|' + h.desc, `על ${a.name} נמצאה גרסה שהחזיקה גם מחוץ למדגם: ${h.desc}`, `בדיקה ${h.test.avgR >= 0 ? '+' : ''}${h.test.avgR.toFixed(2)}R ב-${h.test.n} עסקאות`); }
    if (has('walkfwd')) { const v = viewOf(has('walkfwd').id, asset); this.say(room, has('walkfwd').id, 'lesson', j(v.headline, v.args[0]), { asset }); return true; }
    if (has('regime')) { const v = viewOf(has('regime').id, asset); this.say(room, has('regime').id, 'lesson', j(v.headline, v.args[2]), { asset }); return true; }
    return false;
  }

  // סוכן קם והולך לשאול מומחה בחדר אחר. main.js מזיז את הדמות וקורא ל-arrive כשהגיע
  maybeWalk(force) {
    const opts = ASKS.filter(([x, y]) => !this.busy.has(x) && !this.busy.has(y)); if (!opts.length || !this.onWalk) return null;
    const [from, to, q] = force ? opts.find(o => o[0] === force) || pick(opts) : pick(opts), asset = this.getFocus(), a = byId(asset);
    const F = agentById(from), T = agentById(to);
    this.busy.add(from);
    const w = { from, to, asset, q: q(a), fromRoom: F.room, toRoom: T.room };
    this.say(F.room, from, 'delegate', j(`יש לי שאלה ש${nm(to)} מחדר אחר ${G(T, 'יודע', 'יודעת')} לענות עליה יותר טוב ממני.`, `${G(F, 'קופץ', 'קופצת')} ${G(T, 'אליו', 'אליה')}`), { asset });
    this.onWalk(w);
    return w;
  }
  arrive(w) {
    const v = viewOf(w.to, w.asset), F = agentById(w.from), T = agentById(w.to), room = w.toRoom;
    this.rooms[room].hold = 1;
    this.say(room, w.from, 'ask', j(`${nm(w.to)}, ${w.q}`), { to: w.to, asset: w.asset, visitor: true });
    this.say(room, w.to, 'answer', j(v.headline, v.args[0]), { to: w.from, asset: w.asset });
    const mine = viewOf(w.from, w.asset);
    this.say(room, w.from, 'conclude', j(`תודה. ${G(F, 'לוקח', 'לוקחת')} את זה בחזרה ל${(roomName(w.fromRoom))}`, mine && mine.reinforce ? 'זה משתלב עם מה שאני בודק: ' + clean(mine.reinforce) : ''), { to: w.to, asset: w.asset, visitor: true });
    void T;
  }
  back(w) {
    this.busy.delete(w.from);
    const v = viewOf(w.to, w.asset);
    this.say(w.fromRoom, w.from, 'report', j(`חזרתי מ${roomName(w.toRoom)}. ${nm(w.to)} אומר${agentById(w.to).g === 'f' ? 'ת' : ''}:`, v.headline), { asset: w.asset });
  }
}
let ROOMNAMES = {};
export const setRoomNames = m => { ROOMNAMES = m; };
const roomName = id => ROOMNAMES[id] || id;
export { ASKS };
void PRICE_LENSES;
