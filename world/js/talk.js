// שיחות חיות בכל חדר: הסוכנים מדברים כל הזמן, מחזקים כשמסכימים, מבקרים בצורה בונה כשלא,
// ומסיקים מסקנות. מסקנות שמגובות בנתונים נשלחות לחדר הזיכרון כ"לקח מועמד" (אתה מאשר או דוחה).
// סוכן שצריך משהו ממומחה בחדר אחר קם, הולך אליו, שואל, וחוזר (המנגנון כאן, ההליכה ב-main.js).
import { AGENTS, agentById, agentsIn, viewOf, G, stanceHe, PRICE_LENSES } from './agents.js';
import { ASSETS, market, byId } from './data.js';
import { addLesson } from './learn.js';
import { evoState } from './evo.js';
import { answer, bestFor, pricesIn, priceCheck, assetIn } from './chat.js';
import { fmt as fmtP } from './ta.js';
import { learnedFor, usedLearned, tagsOf, updateNote, NOTE_TYPES } from './knowledge.js';
import { nextEvent, hoursTo, consensus } from './agents.js';
import { think, isDirView, dataQuality, complexity, reinforcer, recall, recallText, leaveTorch, takeTorch, torchStatus, fresh, mark, pickTopic, weightNow, reputation } from './mind.js';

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

const ECHO = new Set(['add', 'reinforce', 'critique', 'conclude', 'reply', 'report']); // תגובות: אם כבר נאמרו, לא חוזרים

export class Talk {
  constructor(getFocus, isNear) {
    this.getFocus = getFocus; this.isNear = isNear || (() => true);
    this.rooms = {}; this.walkT = 25; this.paused = false; this.seenT = {}; this.onWalk = null; this.busy = new Set(); this.n = 0;
    for (const id of new Set(AGENTS.map(a => a.room))) this.rooms[id] = { q: [], t: 2 + Math.random() * 6, i: 0, hold: 0 };
  }
  assetFor(room) { const r = this.rooms[room]; r.i++; return r.i % 3 === 0 ? ASSETS[(r.i / 3 | 0) % ASSETS.length].id : this.getFocus(); }
  update(dt) {
    if (this.paused) return;
    for (const [id, r] of Object.entries(this.rooms)) {
      r.t -= dt; if (r.t > 0) continue;
      const m = r.q.shift();
      if (m) { push(m); r.t = Math.min(7, 1.8 + m.text.length / 42); continue; }
      if (r.hold > 0) { r.hold -= 1; r.t = 3; continue; }
      try { this.converse(id); } catch (e) { console.warn('talk', id, e); }
      r.t = this.isNear(id) ? 3 + Math.random() * 4 : 14 + Math.random() * 10;
    }
    this.walkT -= dt;
    if (this.walkT <= 0) { this.walkT = 30 + Math.random() * 25; this.triggerWalk() || (Math.random() < 0.35 && this.maybeWalk()); }
  }
  setPaused(p) { this.paused = !!p; }
  say(room, who, kind, text, extra = {}) { if (!text) return; if (ECHO.has(kind) && !fresh(room, text)) return; mark(room, text); this.rooms[room].q.push({ room, who, kind, text, ...extra }); }
  tag(T) { return { dq: T.dq.score, rep: T.rep.score }; }
  // הניסוח הראשון שעוד לא נאמר בחדר. אם הכל כבר נאמר: שותקים (עדיף על חזרה)
  alt(room, ...c) { return c.flat().filter(Boolean).find(x => fresh(room, x)) || null; }
  opener(A, asset, T) {
    const a = byId(asset), v = T.v, k = this.n % Math.max(1, v.args.length);
    if (!isDirView(v)) return j(v.headline, v.args[k]);
    return j(`${a.name}: ${v.point}`, `ביטחון ${T.conf}%${T.conf !== T.conf0 ? `, היה ${T.conf0}% לפני התאמות` : ''}`, T.dq.score < 85 ? `${'איכות נתונים'} ${T.dq.score}/100` : '');
  }

  // שיחה אחת בחדר. עומק החשיבה לפי מורכבות: 1 = החלפת דעות, 2 = בקשת חיזוק יזומה, 3 = פיצול חקירה וסיכום משוקלל
  converse(room) {
    const ags = agentsIn(room).filter(a => !this.busy.has(a.id)); if (ags.length < 2) return;
    this.n++; const r = this.rooms[room]; r.i++;
    if (this.n % 3 === 0) { const t = takeTorch(room); if (t && this.torchTurn(room, t, ags)) return; }
    const focus = this.getFocus(), ok = id => market[id] && market[id].rep1h;
    if (this.n % 4 === 0 && this.dataLesson(room, r.i % 2 ? focus : ASSETS[(r.i >> 1) % ASSETS.length].id)) return;
    if (this.n % 5 === 0 && this.learnedTurn(room, ags, focus)) return;
    let pool = r.preferAsset && ok(r.preferAsset) ? [r.preferAsset] : r.i % 2 && ok(focus) ? [focus] : ASSETS.map(x => x.id).filter(ok);
    r.preferAsset = null;
    if (r.avoid && Date.now() < r.avoid.until) { const p2 = (pool.length > 1 ? pool : ASSETS.map(x => x.id).filter(ok)).filter(x => x !== r.avoid.asset); if (p2.length) pool = p2; }
    let who = ags; if (r.prefer && r.prefer.length) { const pf = ags.filter(a => r.prefer.includes(a.id)); if (pf.length) who = pf; r.prefer = null; }
    for (let tries = 0; tries < 5; tries++) {
      const top = pickTopic(room, tries ? ags : who, pool); if (!top) return; const [A, asset] = top;
      const T = think(A.id, asset); if (!T) continue;
      const open = this.opener(A, asset, T); if (!fresh(room, open)) continue;
      const cx = isDirView(T.v) ? complexity(room, asset) : { depth: 1, why: [] };
      if (cx.depth === 3 && this.split(room, A, asset, T, cx, ags, open)) return;
      if (cx.depth >= 2) { this.reinforce(room, A, asset, T, cx, open); return; }
      this.simple(room, A, asset, T, ags, open); return;
    }
  }

  // עומק 1
  simple(room, A, asset, T, ags, open) {
    const a = byId(asset), B = pick(ags.filter(x => x !== A)), TB = think(B.id, asset); if (!TB) return;
    const vA = T.v, vB = TB.v;
    this.say(room, A.id, 'share', open, { to: B.id, asset, stance: isDirView(vA) ? vA.stance : null, conf: T.conf, ...this.tag(T) });
    if (!isDirView(vA) && !isDirView(vB)) {
      const k = this.n % Math.max(1, vB.args.length);
      const add = this.alt(room, [vB.headline, vB.args[k], ...vB.args].map(x => x && j(pick([`${G(B, 'מוסיף', 'מוסיפה')} מהזווית שלי:`, 'ובהקשר הזה,', 'זה מתחבר למה שאני רואה:']), x)));
      if (add) this.say(room, B.id, 'add', add, { to: A.id, asset, ...this.tag(TB) });
      const tk = this.alt(room, [vA.reinforce, vB.reinforce, vA.different, vB.different].map(x => x && j('מה שאני לוקח מזה:', x)));
      if (tk) this.say(room, A.id, 'conclude', tk, { to: B.id, asset });
      return;
    }
    if (isDirView(vA) && isDirView(vB) && vA.stance === vB.stance) {
      this.say(room, B.id, 'reinforce', j(pick([`${G(B, 'מחזק', 'מחזקת')} מזווית אחרת:`, `${G(B, 'מסכים', 'מסכימה')}, ואצלי:`, 'גם אני שם:']), vB.point), { to: A.id, asset, stance: vB.stance, conf: TB.conf, reinf: true, ...this.tag(TB) });
      this.say(room, A.id, 'conclude', j(`אז שתי זוויות שונות מסכימות על ${stanceHe(vA.stance)} ב${a.name}`, `זה מחזק, אבל לא מחליף תוכנית: ${vA.invalid ? 'מבטלים אם ' + clean(vA.invalid).replace(/^אם /, '') : 'צריך סטופ ויעד לפני כניסה'}`), { to: B.id, asset });
      leaveTorch(room, A.id, asset, vA.invalid);
    } else if (isDirView(vA) && isDirView(vB)) {
      this.say(room, B.id, 'critique', j(pick(['לא כדי להתווכח, כדי שנלמד. אצלי זה הפוך:', `${G(B, 'רואה', 'רואה')} את זה אחרת, ושווה להבין למה:`, 'שאלה בונה:']), `${stanceHe(vB.stance)}, כי ${clean(vB.point)}`), { to: A.id, asset, stance: vB.stance, conf: TB.conf, ...this.tag(TB) });
      const dec = clean(vA.invalid || vB.invalid || 'סגירת שעה מעבר לרמה הקרובה');
      this.say(room, A.id, 'reply', j(`הוגן. מה שיכריע בינינו: ${dec}`, `עד אז ${G(A, 'אני מוריד', 'אני מורידה')} ביטחון ל-${Math.max(10, T.conf - 12)}%`), { to: B.id, asset });
      this.say(room, B.id, 'conclude', j('מסקנה משותפת:', `כששתי עדשות חלוקות על ${a.name}, אין יתרון ברור`, 'מחכים לאישור, לא מנחשים'), { to: A.id, asset });
      leaveTorch(room, A.id, asset, dec);
    } else {
      const d = isDirView(vA) ? vA : vB, n = d === vA ? vB : vA, D = d === vA ? A : B, N = d === vA ? B : A;
      this.say(room, B.id, B === N ? 'critique' : 'add', B === N ? j('אני לא רואה עדיין כיוון:', n.headline) : j(`${G(D, 'אני דווקא רואה', 'אני דווקא רואה')} ${stanceHe(d.stance)}:`, d.point), { to: A.id, asset });
      this.say(room, A.id, 'conclude', j(`אז ${nm(D.id)} ${G(D, 'רואה', 'רואה')} ${stanceHe(d.stance)} ו${nm(N.id)} עוד לא`, `זה סימן לחכות לאישור${d.invalid ? '. מה יבטל: ' + clean(d.invalid) : ''}`), { to: B.id, asset });
      leaveTorch(room, D.id, asset, d.invalid);
    }
  }

  // הערות של מנוע החשיבה: כלל זהירות שנלמד מטעויות, התאמה למשטר
  selfNotes(room, A, asset, T) {
    const rule = T.rules[0];
    if (rule) {
      this.say(room, A.id, 'caution', j(`כלל זהירות שלמדתי מטעויות עבר: ${rule.text}`, `אז ${G(A, 'אני מוריד', 'אני מורידה')} ${rule.cut} נקודות ביטחון. לא מבטל את הכיוון`), { asset });
      const l = addLesson({ key: `caution|${A.id}|${rule.c}`, text: `${nm(A.id)}, ${agentById(A.id).short}: ${rule.text}. מוריד ביטחון ב-${rule.cut} נקודות בתנאי הזה`, src: 'כלל זהירות', room, by: A.id, evidence: `${rule.n} בדיקות עבר` });
      if (l) { const ar = agentsIn('memory')[0]; if (ar) this.say('memory', ar.id, 'lesson', j(`כלל זהירות חדש מ${nm(A.id)}:`, rule.text, 'מחכה לאישור שלך'), { asset }); }
    } else if (Math.abs(T.reg.f - 1) >= 0.05 && T.reg.text && fresh(room, T.reg.text, 60)) this.say(room, A.id, 'regime', T.reg.text, { asset });
  }

  // עומק 2: בקשת חיזוק יזומה מסוכן עם עדשה משלימה
  reinforce(room, A, asset, T, cx, open) {
    const a = byId(asset), R = reinforcer(A.id, asset, room); if (!R) return this.simple(room, A, asset, T, agentsIn(room), open);
    const TR = think(R.id, asset), far = R.room !== room;
    // צורך: חיזוק מחדר אחר במצב מורכב → לפעמים הולכים לשאול פנים אל פנים
    if (far && cx.depth >= 2 && Math.random() < 0.3 && this.walkTo(A.id, R.id, asset, `${G(A, 'אני צריך', 'אני צריכה')} חיזוק או הפרכה מהזווית שלך על ${a.name}: האם זה ${stanceHe(T.v.stance)} גם אצלך?`, 'צורך', `${cx.why[0] || 'מצב מורכב'}`)) return;
    this.say(room, A.id, 'share', j(open, cx.why.length ? `זה לא פשוט: ${cx.why.join(', ')}` : ''), { asset, stance: T.v.stance, conf: T.conf, ...this.tag(T) });
    this.selfNotes(room, A, asset, T);
    this.say(room, A.id, 'request', j(`${nm(R.id)}${far ? ` מ${roomName(R.room)}` : ''}, ${G(A, 'מבקש', 'מבקשת')} חיזוק או הפרכה מהזווית של ${R.short}:`, `האם זה ${stanceHe(T.v.stance)} גם אצלך ב${a.name}?`), { to: R.id, asset });
    let conf = T.conf, n = 0;
    if (TR && isDirView(TR.v) && TR.v.stance === T.v.stance) {
      const up = Math.round(6 * weightNow(R.id, asset)); conf = Math.min(95, conf + up); n++;
      this.say(room, R.id, 'reinforce', j('חיזוק:', TR.v.point, `ביטחון ${TR.conf}%, ${reputation(R.id, asset).text}`), { to: A.id, asset, stance: TR.v.stance, conf: TR.conf, reinf: true, remote: far, ...this.tag(TR) });
    } else if (TR && isDirView(TR.v)) {
      conf = Math.max(10, conf - 10);
      this.say(room, R.id, 'critique', j(`לא מחזק, ${G(R, 'אני רואה', 'אני רואה')} ${stanceHe(TR.v.stance)}:`, TR.v.point), { to: A.id, asset, stance: TR.v.stance, conf: TR.conf, remote: far, ...this.tag(TR) });
    } else if (TR) this.say(room, R.id, 'add', j('אין לי כיוון ברור כאן:', TR.v.headline), { to: A.id, asset, remote: far });
    const mem = (this.n % 2 === 0) && recall(asset) && fresh(room, recallText(asset), 60) ? recall(asset) : null;
    if (mem) { const agree = mem.stance === T.v.stance; if (agree) { conf = Math.min(95, conf + 4); n++; } this.say(room, A.id, agree ? 'reinforce' : 'memory', recallText(asset), { asset, reinf: agree }); }
    this.say(room, A.id, 'conclude', j(conf >= T.conf ? `ביטחון ${conf > T.conf ? `עולה מ-${T.conf}% ל-${conf}%` : `נשאר ${conf}%`}${n ? ` בזכות ${n} חיזוקים` : ''}` : `ביטחון יורד מ-${T.conf}% ל-${conf}%`, T.v.invalid ? `מה יבטל: ${clean(T.v.invalid)}` : ''), { asset, conf, reinfN: n });
    leaveTorch(room, A.id, asset, T.v.invalid);
  }

  // עומק 3: פיצול חקירה בין סוכנים וסיכום משוקלל
  split(room, A, asset, T, cx, ags, open) {
    const a = byId(asset), used = new Set([A.lens]), team = [];
    for (const x of ags) { if (x === A || used.has(x.lens) || team.length >= 3) continue; const t = think(x.id, asset); if (t && isDirView(t.v)) { team.push([x, t]); used.add(x.lens); } }
    if (team.length < 2) { const R = reinforcer(A.id, asset, room, team.map(t => t[0].id)); if (R && R.room === room) { const t = think(R.id, asset); if (t && isDirView(t.v)) team.push([R, t]); } }
    if (team.length < 2) return false;
    this.say(room, A.id, 'split', j(`${a.name} מורכב עכשיו: ${cx.why.join(', ')}`, `${G(A, 'מפצל', 'מפצלת')} את הבדיקה: ${team.map(([x]) => `${nm(x.id)} ${G(x, 'בודק', 'בודקת')} ${x.short}`).join(', ')}, ואני על ${A.short}`), { asset, ...this.tag(T) });
    this.say(room, A.id, 'report', open, { asset, stance: T.v.stance, conf: T.conf, ...this.tag(T) });
    this.selfNotes(room, A, asset, T);
    const votes = [[A, T]];
    for (const [x, t] of team) { const same = t.v.stance === T.v.stance; this.say(room, x.id, same ? 'reinforce' : 'report', j(`${x.short}:`, `${stanceHe(t.v.stance)}. ${clean(t.v.point)}`, `ביטחון ${t.conf}%`), { to: A.id, asset, stance: t.v.stance, conf: t.conf, reinf: same, ...this.tag(t) }); votes.push([x, t]); }
    const mem = recall(asset); if (mem && fresh(room, recallText(asset), 60)) this.say(room, A.id, mem.stance === T.v.stance ? 'reinforce' : 'memory', recallText(asset), { asset, reinf: mem.stance === T.v.stance });
    let L = 0, S = 0; for (const [x, t] of votes) { const w = weightNow(x.id, asset) * t.conf; if (t.v.stance === 'long') L += w; else S += w; }
    if (mem && mem.stance !== 'neutral') { const w = 30 * (mem.sim === 'גבוה' ? 1 : 0.6); if (mem.stance === 'long') L += w; else S += w; }
    const tot = L + S || 1, lead = L >= S ? 'long' : 'short', share = Math.max(L, S) / tot, reinfN = votes.filter(([, t]) => t.v.stance === T.v.stance).length - 1 + (mem && mem.stance === T.v.stance ? 1 : 0);
    const dq = dataQuality(asset);
    this.say(room, A.id, 'synth', j(`סיכום משוקלל לפי מוניטין, משטר וביטחון: ${share < 0.6 ? 'אין הכרעה' : 'נטייה ל' + stanceHe(lead)}, ${Math.round(share * 100)}% מהמשקל`, reinfN ? `${reinfN} חיזוקים לעמדה שלי` : 'בלי חיזוקים לעמדה שלי', `איכות נתונים ${dq.score}/100, ${dq.label}`), { asset, stance: share >= 0.6 ? lead : null, conf: Math.round(share * 100), reinfN });
    const q = T.v.invalid || team.map(([, t]) => t.v.invalid).find(Boolean), next = team[team.length - 1][0];
    if (q) { this.say(room, A.id, 'torch', j(`הנקודה הפתוחה: ${clean(q)}`, `${nm(next.id)}, ${G(next, 'תמשיך', 'תמשיכי')} איתה ותעדכן${next.g === 'f' ? 'י' : ''} כשתהיה תשובה`), { to: next.id, asset }); const t = leaveTorch(room, A.id, asset, q); if (t) t.to = next.id; }
    return true;
  }

  // העברת לפיד: סוכן אחר ממשיך נקודה פתוחה ובודק אותה מול המחיר עכשיו
  torchTurn(room, t, ags) {
    const C = (t.to && ags.find(x => x.id === t.to)) || ags.filter(x => x.id !== t.from).sort((x, y) => (reputation(y.id, t.id).score || 50) - (reputation(x.id, t.id).score || 50))[0];
    if (!C || !market[t.id] || !market[t.id].rep1h) return false;
    const a = byId(t.id), TC = think(C.id, t.id), st = torchStatus(t), text = j(`${G(C, 'ממשיך', 'ממשיכה')} את הנקודה הפתוחה של ${nm(t.from)} על ${a.name}: "${t.q}"`, st, TC && isDirView(TC.v) ? `מהזווית של ${C.short}: ${TC.v.point}` : TC ? TC.v.headline : '');
    if (!fresh(room, text)) return false;
    this.say(room, C.id, 'torch', text, { to: t.from, asset: t.id, ...(TC ? this.tag(TC) : {}) });
    if ((t.hops || 0) < 1 && st && !/ממש על הרמה/.test(st)) { const n2 = leaveTorch(room, C.id, t.id, t.q); if (n2) n2.hops = (t.hops || 0) + 1; }
    return true;
  }

  // מה שלמדנו מהלוח: סוכן מזכיר פריט רלוונטי ובודק אותו מול המחיר עכשיו
  learnedTurn(room, ags, asset) {
    const A = ags[this.n % ags.length], L = learnedFor(asset, [A.lens, ...(A.topic ? [A.topic] : [])], 3).find(x => fresh(room, x.text, 45)); if (!L) return false;
    const ps = pricesIn(L.text, L.asset || asset), pc = ps[0] ? priceCheck(L.asset || asset, ps[0]) : null;
    this.say(room, A.id, 'learned', j(`מה שלמדנו מהלוח שלך: ${clean(L.text)}`, pc ? `עכשיו ${pc.text}` : ''), { asset: L.asset || asset });
    usedLearned(L.id); mark(room, L.text); return true;
  }
  // שאלה או תרחיש שהמשתמש מזריק לחדר או לכל המתחם
  inject(target, text, asset, o = {}) {
    asset = assetIn(text, asset) || asset;
    const rooms = target === 'all' ? Object.keys(this.rooms).filter(id => agentsIn(id).length >= 2) : [target];
    for (const room of rooms) {
      const r = this.rooms[room]; if (!r) continue;
      this.say(room, 'you', 'user', (o.order ? '📣 ' : '') + text, { asset });
      const ags = bestFor(agentsIn(room).filter(a => !this.busy.has(a.id)), text).slice(0, target === 'all' ? 1 : 3);
      const res = ags.map((A, i) => [A, answer(A.id, asset, text, { angle: i > 0 })]);
      res.forEach(([A, x]) => this.say(room, A.id, 'answer', x.text, { to: 'you', asset: x.asset, stance: x.stance, conf: x.conf }));
      if (res.length > 1) { const L = res.filter(([, x]) => x.stance === 'long').length, S = res.filter(([, x]) => x.stance === 'short').length; this.say(room, res[0][0].id, 'conclude', j(o.order ? 'ההוראה שלך נרשמה בחדר' : 'בשורה התחתונה', !L && !S ? 'אף אחד מאיתנו לא רואה כיוון ברור כרגע' : `${L} מאיתנו בלונג, ${S} בשורט, ${res.length - L - S} בלי כיוון`, L && S ? 'אין הסכמה, וזו תשובה בפני עצמה' : ''), { asset }); }
      r.t = Math.min(r.t, 0.5);
    }
    return rooms;
  }
  // פריט מלוח המודעות הופך לנושא לדיון ולבדיקה. המסקנות נשמרות על הפריט ומחכות ל"למד"
  investigate(note, focus) {
    const tags = tagsOf(note.text + ' ' + (note.desc || '')), asset = note.asset || assetIn(note.text + ' ' + (note.desc || ''), focus) || focus, a = byId(asset);
    const room = tags.includes('stop') || tags.includes('exit') ? 'protect' : tags.includes('risk') || tags.includes('vol') ? 'risk' : tags.includes('news') ? 'news' : note.type === 'note' && !note.asset && !tags.length ? 'memory' : 'trade';
    const ags = bestFor(agentsIn(room), note.text), A = ags[0], B = ags.find(x => x !== A), txt = note.text + (note.desc ? '. ' + note.desc : '');
    this.say(room, A.id, 'investigate', j(`פריט מהלוח, ${NOTE_TYPES[note.type] || 'הערה'}: "${clean(note.text)}"`, note.img ? (note.desc ? `יש תמונה מצורפת. אין ניתוח תמונה אוטומטי, אז אני עובד מהתיאור שלך: ${clean(note.desc)}` : 'יש תמונה מצורפת בלי תיאור. אין ניתוח תמונה אוטומטי, אז אני לא יודע מה יש בה') : ''), { asset });
    const concl = [], add = (by, text, extra = []) => { concl.push({ text, by, room, asset, tags: [...new Set([...tags, ...extra])], t: new Date().toISOString() }); };
    const s = market[asset];
    if (!s || !s.rep1h) { this.say(room, A.id, 'answer', `אין לי נתונים על ${a.name} כרגע, אז אני לא יכול לבדוק את הפריט מול המחיר`, { asset }); add(A.id, `${a.name}: ${clean(note.text)}. לא נבדק מול המחיר, אין מקור`); }
    else {
      const lv = pricesIn(txt, asset).slice(0, 2).map(p => { const c = priceCheck(asset, p), held = p < s.price; return { p, c, text: `${fmtP(p)} ${held ? 'מתחת למחיר: עדיין מחזיק כתמיכה' : 'מעל המחיר: עדיין התנגדות'}, ${Math.abs(c.pct).toFixed(2)}% ו-${Math.abs(c.d).toFixed(1)} ATR מהמחיר${c.near ? `, חופף ל${c.near}` : ''}` }; });
      lv.forEach(x => this.say(room, A.id, 'answer', `בדקתי: ${x.text}`, { asset }));
      const xa = answer(A.id, asset, txt, { angle: true }); this.say(room, A.id, 'answer', xa.text, { asset, stance: xa.stance, conf: xa.conf });
      if (B) { const xb = answer(B.id, asset, txt, { angle: true }); this.say(room, B.id, xb.stance === xa.stance ? 'reinforce' : 'critique', xb.text, { to: A.id, asset, stance: xb.stance, conf: xb.conf, reinf: xb.stance === xa.stance && xa.stance !== 'neutral' }); }
      const c = consensus(asset), body = clean(note.text).replace(new RegExp('^' + a.name + '\\s*:\\s*'), '');
      const pos = `עמדה רוחבית בזמן הבדיקה: ${c.label}`;
      if (note.type === 'order') add(A.id, `הוראה על ${a.name}: ${body}. הסוכנים יזכירו אותה בכל דיון על ${a.name}`, ['order']);
      else if (lv.length) add(A.id, `${a.name}, ${lv.map(x => x.text).join('; ')}. נבדק ב-${fmtP(s.price)}. ${pos}`, ['level']);
      else add(A.id, `${a.name}: ${body}. ${pos}. ${G(A, 'הזווית של', 'הזווית של')} ${A.short}: ${clean(xa.text.split('. ')[0]).replace(/^מהזווית של [^:]+: /, '')}`);
    }
    const sum = concl.map(x => x.text).join(' · ');
    this.say(room, A.id, 'conclude', j('מסקנה מהבדיקה:', concl[concl.length - 1].text, 'אם תלחץ "למד", כל הסוכנים יזכרו את זה'), { asset });
    updateNote(note.id, { concl, status: 'discussed', room, at: new Date().toISOString() });
    void sum; return { room, concl };
  }

  // מסקנות שנשענות על מספרים, ונכנסות לזיכרון כלקח מועמד
  dataLesson(room, asset) {
    const a = byId(asset), ags = agentsIn(room), L = (by, key, text, evidence) => {
      if (!fresh(room, text, 90)) return false;
      const l = addLesson({ key, text, src: 'שיחה ב' + room, room, by, evidence });
      this.say(room, by, 'lesson', j(text, evidence ? 'ראיה: ' + evidence : ''), { asset, lesson: !!l });
      if (l) { const ar = agentsIn('memory')[0]; if (ar) this.say('memory', ar.id, 'lesson', j(`לקח חדש הגיע מ${nm(by)}:`, text, 'מחכה לאישור שלך'), { asset }); }
      return true;
    };
    const has = l => ags.find(x => x.lens === l);
    if (has('stats')) { const v = viewOf(has('stats').id, asset), m = v.headline.match(/(\d+)%/), n = +((v.headline.match(/ב-(\d+)/) || [])[1] || 0); if (m && n >= 100 && Math.abs(+m[1] - 50) >= 5) if (L(has('stats').id, 'nature|' + asset, `${a.name} נוטה ${+m[1] > 50 ? 'להמשיך מגמה' : 'לחזור לממוצע'} בטווח של 12 שעות`, `${m[1]}% ב-${n} בדיקות`)) return true; }
    if (has('confirmer')) { const v = viewOf(has('confirmer').id, asset), m = v.headline.match(/עם המגמה ([+-][\d.]+)R, נגדה ([+-][\d.]+)R/); if (m && (+m[1] || +m[2])) if (L(has('confirmer').id, 'htf|' + asset, +m[1] > +m[2] ? `על ${a.name}: עסקאות עם המגמה הגבוהה עבדו טוב יותר מאשר נגדה` : `על ${a.name}: הלקח "לא נגד המגמה הגבוהה" לא אושר בנתונים. צריך עוד בדיקה`, `עם ${m[1]}R, נגד ${m[2]}R`)) return true; }
    if (has('validator') || has('evo')) { const S = evoState(asset), h = S.hall[0]; if (h) if (L((has('validator') || has('evo')).id, 'evo|' + asset + '|' + h.desc, `על ${a.name} נמצאה גרסה שהחזיקה גם מחוץ למדגם: ${h.desc}`, `בדיקה ${h.test.avgR >= 0 ? '+' : ''}${h.test.avgR.toFixed(2)}R ב-${h.test.n} עסקאות`)) return true; }
    if (has('walkfwd')) { const v = viewOf(has('walkfwd').id, asset), x = j(v.headline, v.args[0]); if (fresh(room, x, 90)) { this.say(room, has('walkfwd').id, 'lesson', x, { asset }); return true; } }
    if (has('regime')) { const v = viewOf(has('regime').id, asset), x = j(v.headline, v.args[2]); if (fresh(room, x, 90)) { this.say(room, has('regime').id, 'lesson', x, { asset }); return true; } }
    return false;
  }

  // סוכן קם והולך לסוכן בחדר אחר. main.js מזיז את הדמות וקורא ל-arrive כשהגיע ול-back כשחזר
  // סיבה: אירוע (יומן המאקרו), נתונים (קפיצת תנודתיות), צורך (חיזוק במצב מורכב), שאלה (מומחיות)
  walkTo(from, to, asset, q, why = 'שאלה', detail = '') {
    const F = agentById(from), T = agentById(to); if (!F || !T || !this.onWalk || this.busy.has(from) || this.busy.has(to) || F.room === T.room) return null;
    this.busy.add(from);
    const w = { from, to, asset, q, why, fromRoom: F.room, toRoom: T.room };
    this.say(F.room, from, 'delegate', j(`${why === 'אירוע' ? 'בגלל אירוע קרוב' : why === 'נתונים' ? 'בגלל מה שהנתונים מראים' : why === 'צורך' ? 'אני צריך עוד זווית' : 'יש לי שאלה'}${detail ? ': ' + detail : ''}`, `${G(F, 'קופץ', 'קופצת')} ל${nm(to)} ב${roomName(T.room)}`), { asset, walk: why });
    this.onWalk(w); return w;
  }
  triggerWalk() {
    const once = (k, mins) => { if (Date.now() - (this.seenT[k] || 0) < mins * 6e4) return false; this.seenT[k] = Date.now(); return true; };
    const e = nextEvent(), focus = this.getFocus();
    if (e && hoursTo(e) > 0 && hoursTo(e) < 3 && once('evt' + e.t, 600)) { const w = this.walkTo('cal', 'tmgr', focus, `${e.e} בעוד ${hoursTo(e).toFixed(1)} שעות. יש עסקה פתוחה שצריך להגן עליה?`, 'אירוע', e.e); if (w) return w; }
    for (const a of ASSETS) { const h = market[a.id] && market[a.id].rep1h; if (h && h.atrRatio > 1.6 && !market[a.id].hist && once('vol' + a.id, 40)) { const w = this.walkTo('volr', 'risk', a.id, `התנודתיות ב${a.name} פי ${h.atrRatio.toFixed(1)} מהרגיל. כדאי להקטין גודל או להרחיב סטופ?`, 'נתונים', `תנודתיות ${a.name} פי ${h.atrRatio.toFixed(1)}`); if (w) return w; } }
    for (const a of ASSETS) { const c = market[a.id] && market[a.id].rep1h ? consensus(a.id) : null; if (c && c.split >= 0.6 && c.n >= 8 && once('split' + a.id, 30)) { const w = this.walkTo('devil', 'stat', a.id, `על ${a.name} יש ${c.L} לונג מול ${c.S} שורט. מה הסטטיסטיקה אומרת על מצב כזה?`, 'נתונים', `מחלוקת על ${a.name}`); if (w) return w; } }
    return null;
  }
  maybeWalk(force) {
    const opts = ASKS.filter(([x, y]) => !this.busy.has(x) && !this.busy.has(y)); if (!opts.length || !this.onWalk) return null;
    const [from, to, q] = force ? opts.find(o => o[0] === force) || pick(opts) : pick(opts), asset = this.getFocus(), a = byId(asset);
    return this.walkTo(from, to, asset, q(a), 'שאלה', `${nm(to)} ${G(agentById(to), 'יודע', 'יודעת')} את זה יותר טוב ממני`);
  }
  arrive(w) {
    if (w.kind === 'council' || w.kind === 'supervise' || w.kind === 'meeting') { if (this.onArrive) this.onArrive(w); return; }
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
    if (w.kind === 'council' || w.kind === 'supervise' || w.kind === 'meeting') return;
    const v = viewOf(w.to, w.asset);
    this.say(w.fromRoom, w.from, 'report', j(`חזרתי מ${roomName(w.toRoom)}. ${nm(w.to)} אומר${agentById(w.to).g === 'f' ? 'ת' : ''}:`, v.headline), { asset: w.asset });
  }
}
let ROOMNAMES = {};
export const setRoomNames = m => { ROOMNAMES = m; };
const roomName = id => ROOMNAMES[id] || id;
export { ASKS };
void PRICE_LENSES;
