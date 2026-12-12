// השערות מתחרות בכל חדר, מדד עומק ראיות, ובדיקת תרחיש נגדי אוטומטית.
// השערה = נכס + כיוון בחדר מסוים. כל הודעה עם עמדה מוסיפה ראיה בעד, או נגד אם היא בכיוון ההפוך.
// עומק ראיות 0-100: כמה עדשות שונות תומכות, כמה חיזוקים, חיזוק מחדר אחר, האם עברה תרחיש נגדי, כפול איכות הנתונים.
// זו הערכה היוריסטית של עומק הבדיקה, לא הסתברות שההשערה נכונה.
import { agentById, agentsIn, stanceHe } from './agents.js';
import { byId, market } from './data.js';
import { onTalk } from './talk.js';
import { ROOMS } from './scene.js';
import { scenarios, fmt } from './ta.js';

const H = {};                 // room -> Map(key -> hyp)
ROOMS.forEach(r => H[r.id] = new Map());
const TTL = 20 * 6e4;         // השערה בלי ראיה חדשה 20 דקות נשכחת
const opp = s => s === 'long' ? 'short' : s === 'short' ? 'long' : null;
let lastChange = null;
export const changes = [];    // שינויים משמעותיים אחרונים (לסימון בממשק)
function sig(room, text, asset, kind = 'hypo') { const c = { t: Date.now(), room, text, asset, kind }; changes.unshift(c); if (changes.length > 30) changes.pop(); lastChange = c; }
export const lastSignificant = () => lastChange;
export function noteChange(room, text, asset, kind) { sig(room, text, asset, kind); }

function hyp(room, asset, stance) {
  const m = H[room]; if (!m) return null; const k = asset + '|' + stance;
  if (!m.has(k)) m.set(k, { room, asset, stance, born: Date.now(), t: Date.now(), lenses: new Set(), who: new Set(), reinf: 0, remote: 0, against: 0, againstLens: new Set(), dq: [], tested: null, conf: [] });
  return m.get(k);
}
onTalk(m => {
  if (!m.asset || !H[m.room] || m.who === 'you') return;
  if (m.kind === 'counter') return;
  const st = m.stance; if (st !== 'long' && st !== 'short') return;
  const ag = agentById(m.who); if (!ag) return;
  const before = leader(m.room);
  const h = hyp(m.room, m.asset, st); h.t = Date.now(); h.lenses.add(ag.lens); h.who.add(ag.id); if (m.reinf) h.reinf++; if (m.remote) h.remote++;
  if (m.dq != null) { h.dq.push(m.dq); if (h.dq.length > 12) h.dq.shift(); }
  if (m.conf != null) { h.conf.push(m.conf); if (h.conf.length > 12) h.conf.shift(); }
  const o = H[m.room].get(m.asset + '|' + opp(st)); if (o) { o.against++; o.againstLens.add(ag.lens); }
  const after = leader(m.room);
  if (after && before && (after.asset !== before.asset || after.stance !== before.stance) && after.depth >= 40) sig(m.room, `השערה מובילה חדשה: ${byId(after.asset).name} ${stanceHe(after.stance)}, עומק ראיות ${after.depth}`, after.asset);
});

// עומק ראיות: עדשות שונות שוות יותר מחזרה של אותה עדשה
export function depth(h) {
  const dq = h.dq.length ? h.dq.reduce((s, x) => s + x, 0) / h.dq.length : 80;
  const raw = Math.min(5, h.lenses.size) * 14 + Math.min(4, h.reinf) * 6 + Math.min(2, h.remote) * 8 + (h.tested ? (h.tested.held ? 12 : -10) : 0) - Math.min(3, h.againstLens.size) * 6;
  return Math.max(0, Math.min(100, Math.round(raw * dq / 100)));
}
const depthLabel = d => d >= 70 ? 'עמוק' : d >= 45 ? 'בינוני' : d >= 20 ? 'רדוד' : 'ראשוני';
function view(h) { const d = depth(h); return { ...h, lenses: h.lenses.size, who: [...h.who], depth: d, label: depthLabel(d), avgConf: h.conf.length ? Math.round(h.conf.reduce((s, x) => s + x, 0) / h.conf.length) : null }; }
function prune(room) { const m = H[room], now = Date.now(); if (!m) return; for (const [k, h] of m) if (now - h.t > TTL) m.delete(k); }

// השערות החדר, מהחזקה לחלשה
export function hypotheses(room) { prune(room); return [...(H[room] || new Map()).values()].map(view).sort((a, b) => b.depth - a.depth || b.who.length - a.who.length); }
export function leader(room) { const L = hypotheses(room); return L[0] || null; }
// מחלוקת בתוך החדר: שתי השערות מנוגדות על אותו נכס, שתיהן עם עומק
export function rivalry(room) {
  const L = hypotheses(room);
  for (const a of L) { const b = L.find(x => x.asset === a.asset && x.stance === opp(a.stance)); if (b && b.depth >= 20) return [a, b]; }
  return null;
}
export function allHypotheses() { return ROOMS.flatMap(r => hypotheses(r.id)); }

// ---------- תרחיש נגדי אוטומטי ----------
// השערה שצברה עומק בלי שאף אחד בדק מה יפיל אותה: בוחרים סוכן בחדר שלא תמך בה, ובודקים את התרחיש ההפוך מול המחיר.
const lastCounter = {};
export function needCounter(room) {
  if (Date.now() - (lastCounter[room] || 0) < 3 * 6e4) return null;
  const L = hypotheses(room).filter(h => !h.tested && h.depth >= 35 && h.who.length >= 2);
  return L[0] || null;
}
export function counterCheck(room, h) {
  lastCounter[room] = Date.now();
  const s = market[h.asset], rep = s && s.rep1h, a = byId(h.asset); if (!rep) return null;
  const ags = agentsIn(room), by = ags.find(x => x.lens === 'devil' && !h.who.includes(x.id)) || ags.find(x => !h.who.includes(x.id)) || ags[0]; if (!by) return null;
  const sc = scenarios(rep), mine = sc.filter(x => x.dir === h.stance).sort((p, q) => q.w - p.w)[0], vs = sc.filter(x => x.dir !== h.stance).sort((p, q) => q.w - p.w)[0];
  const lvl = h.stance === 'long' ? rep.lv.sup[0] : rep.lv.res[0], dist = lvl ? Math.abs(rep.price - lvl.p) / rep.atr : null;
  const held = !vs || !mine || mine.w >= vs.w * 1.15;
  const live = H[room].get(h.asset + '|' + h.stance); if (live) live.tested = { held, t: Date.now(), by: by.id, vs: vs ? vs.name : null };
  const text = [
    `בדיקת תרחיש נגדי להשערה ${a.name} ${stanceHe(h.stance)}:`,
    vs ? `התרחיש ההפוך החזק ביותר הוא ${vs.name}, ${vs.desc}. משקל ${Math.round(vs.w)} מול ${mine ? Math.round(mine.w) : '?'} לתרחיש שלנו` : 'אין תרחיש הפוך עם משקל',
    lvl ? `ההשערה נופלת אם המחיר ${h.stance === 'long' ? 'נסגר מתחת ל' : 'נסגר מעל '}${fmt(lvl.p)}, ${dist.toFixed(1)} ATR מכאן` : 'אין רמה ברורה שמבטלת, אז צריך סטופ לפי ATR',
    held ? 'ההשערה עומדת בבדיקה, אבל זו הערכה ולא ודאות' : 'התרחיש הנגדי לא חלש ממנה. מורידים עומק ראיות עד שיהיה אישור',
  ].join('. ').replace(/:\./, ':');
  if (!held) sig(room, `תרחיש נגדי החליש את ${a.name} ${stanceHe(h.stance)}`, h.asset, 'counter');
  return { by: by.id, text, held, asset: h.asset, stance: h.stance };
}
