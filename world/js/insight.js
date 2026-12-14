// שירותי מידע משותפים למשרד המייסד: לא מחלקה ולא סוכנים חדשים. כל מה שכאן נגזר מאירועים אמיתיים של המתחם:
// הודעות שיחה (onTalk), מצב הסוכנים בעולם (יושב, הולך, מדבר), השערות, לקחים, מקורות נתונים ובריאות המערכת.
// יומן שיחות מצטבר: דליים של שעה (48 שעות) ושל יום (35 ימים), כדי לסנן לפי שעה, יום ושבוע אחרי טעינה מחדש.
// כמות שיחות היא מדד פעילות, לא מדד איכות: איכות נמדדת בנפרד (גיוון, ביקורת, בדיקה נגדית, עומק ראיות).
import { AGENTS, agentById, agentsIn, consensus, stanceHe } from './agents.js';
import { ASSETS, byId, market } from './data.js';
import { feed, onTalk } from './talk.js';
import { ROOMS, roomById } from './scene.js';
import { heat, status, diversity, councilLog, rounds } from './council.js';
import { hypotheses, changes } from './hypo.js';
import { lessons, H as HIST } from './learn.js';
import { dataQuality } from './mind.js';
import { tagsOf } from './knowledge.js';
import { lsSet, archAppend } from './store.js';

const LS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
export const rn = id => (roomById(id) || {}).name || (id === 'office' ? 'משרד המייסד' : id || '');
export const an = id => (agentById(id) || {}).name || (id === 'you' ? 'אתה' : id || '');
// שמות סוגי הודעות בממשק
export const KIND_HE = { add: 'תוספת', answer: 'תשובה', ask: 'שאלה', caution: 'זהירות', conclude: 'מסקנה', counter: 'תרחיש נגדי', critique: 'ביקורת', delegate: 'האצלה', investigate: 'חקירה', learned: 'נלמד', lesson: 'לקח', regime: 'משטר שוק', reinforce: 'חיזוק', reply: 'תגובה', report: 'דיווח', request: 'בקשת חיזוק', share: 'שיתוף', split: 'פיצול חקירה', synth: 'סיכום משוקלל', torch: 'העברת לפיד', user: 'שאלה ממך', council: 'מועצה', supervise: 'המפקח', kb: 'ידע מהמייסד', meeting: 'פגישת הנהלה', good: 'הערה', view: 'עמדה' };
// סוגי הודעות שהן עבודת מחקר (לא רק דיבור)
const RESEARCH = new Set(['investigate', 'counter', 'split', 'synth', 'request', 'torch', 'kb']);

// ---------- חיבור לעולם (main.js מעביר מצב חי: סוכנים, הליכות, טלמטריה) ----------
let WORLD = { agents: () => [], walkers: () => [], busy: () => new Set(), tele: () => ({}), errors: () => [] };
export function bindWorld(o) { WORLD = { ...WORLD, ...o }; }

// ---------- יומן שיחות מצטבר ----------
const HK = 'mdw.convH', DK = 'mdw.convD', HOUR = 36e5, DAY = 864e5;
let HB = LS(HK, []), DB = LS(DK, []), dirty = false;
const bucket = (arr, t0) => { let b = arr[arr.length - 1]; if (!b || b.t !== t0) { b = { t: t0, n: 0, rooms: {}, kinds: {}, agents: {}, pairs: {}, cross: {}, topics: {}, assets: {}, hyp: {}, tested: {}, research: {} }; arr.push(b); } return b; };
const inc = (o, k, v = 1) => { if (k != null && k !== '') o[k] = (o[k] || 0) + v; };
// דלי שומר רק את 40 הצמדים הגדולים, כדי שהאחסון לא יגדל בלי סוף
const trim = (o, k) => { const e = Object.entries(o); if (e.length <= k) return o; return Object.fromEntries(e.sort((a, b) => b[1] - a[1]).slice(0, k)); };
onTalk(m => {
  if (!m || !m.room) return;
  const t = m.t || Date.now(), add = b => {
    b.n++; inc(b.rooms, m.room); inc(b.kinds, m.kind); if (agentById(m.who)) inc(b.agents, m.who); inc(b.assets, m.asset);
    const to = m.to && agentById(m.to);
    if (to && agentById(m.who)) { inc(b.pairs, m.who + '>' + m.to); const r1 = agentById(m.who).room, r2 = to.room; if (r1 !== r2) inc(b.cross, [r1, r2].sort().join('|')); }
    if (m.visitor || m.remote) { const r1 = agentById(m.who) && agentById(m.who).room; if (r1 && r1 !== m.room) inc(b.cross, [r1, m.room].sort().join('|')); }
    for (const tg of tagsOf(m.text)) inc(b.topics, tg);
    if (m.stance === 'long' || m.stance === 'short') inc(b.hyp, m.room);
    if (m.kind === 'counter') inc(b.tested, m.room);
    if (RESEARCH.has(m.kind)) inc(b.research, m.room);
  };
  add(bucket(HB, Math.floor(t / HOUR) * HOUR)); add(bucket(DB, Math.floor(t / DAY) * DAY)); dirty = true;
});
// שמירה מבוקרת (נקרא מהלולאה, לא בכל הודעה)
export function flushLog() {
  if (!dirty) return; dirty = false;
  const cut = Date.now() - 48 * HOUR; HB = HB.filter(b => b.t >= cut); DB = DB.filter(b => b.t >= Date.now() - 35 * DAY);
  for (const b of [...HB.slice(-2), ...DB.slice(-1)]) { b.pairs = trim(b.pairs, 40); b.agents = trim(b.agents, 60); }
  lsSet(HK, JSON.stringify(HB)); lsSet(DK, JSON.stringify(DB));
}
// מיזוג דליים לפי טווח
function merge(list) {
  const o = { n: 0, rooms: {}, kinds: {}, agents: {}, pairs: {}, cross: {}, topics: {}, assets: {}, hyp: {}, tested: {}, research: {}, from: list.length ? list[0].t : null, buckets: list.length };
  for (const b of list) { o.n += b.n; for (const k of ['rooms', 'kinds', 'agents', 'pairs', 'cross', 'topics', 'assets', 'hyp', 'tested', 'research']) for (const [x, v] of Object.entries(b[k] || {})) inc(o[k], x, v); }
  return o;
}
export const SPANS = { hour: 'שעה אחרונה', day: '24 שעות', week: '7 ימים' };
// שיחות לפי טווח וסינון חדר/סוכן. הסינון לפי סוכן או חדר נעשה על ההודעות האחרונות בזיכרון (עד 300), כי הדליים לא שומרים כל הודעה
export function conversations({ span = 'day', room = '', agent = '' } = {}) {
  const now = Date.now(), list = span === 'hour' ? HB.filter(b => b.t >= Math.floor(now / HOUR) * HOUR - 0) : span === 'day' ? HB.filter(b => b.t >= now - 24 * HOUR) : DB.filter(b => b.t >= now - 7 * DAY);
  const agg = merge(list);
  const recent = feed.filter(m => (!room || m.room === room) && (!agent || m.who === agent || m.to === agent)).slice(-60).reverse();
  const rooms = ROOMS.map(r => ({ id: r.id, name: r.name, color: r.color, n: agg.rooms[r.id] || 0, hyp: agg.hyp[r.id] || 0, tested: agg.tested[r.id] || 0, research: agg.research[r.id] || 0 }));
  const cross = Object.entries(agg.cross).map(([k, n]) => { const [a, b] = k.split('|'); return { a, b, n }; }).sort((x, y) => y.n - x.n);
  const crossBy = {}; cross.forEach(c => { inc(crossBy, c.a, c.n); inc(crossBy, c.b, c.n); });
  // מחלקות שכמעט לא משתפות ידע: מעט שיחות בין-מחלקתיות ביחס לכמות השיחה שלהן
  const isolated = rooms.filter(r => r.n >= 10).map(r => ({ ...r, share: (crossBy[r.id] || 0) / r.n })).filter(r => r.share < 0.04).sort((a, b) => a.share - b.share);
  const pairs = Object.entries(agg.pairs).map(([k, n]) => { const [a, b] = k.split('>'); return { a, b, n }; }).filter(p => (!agent || p.a === agent || p.b === agent) && (!room || (agentById(p.a) || {}).room === room || (agentById(p.b) || {}).room === room)).sort((x, y) => y.n - x.n);
  const topics = Object.entries(agg.topics).sort((a, b) => b[1] - a[1]);
  return { span, n: agg.n, from: agg.from, rooms, cross, isolated, pairs, topics, kinds: agg.kinds, assets: agg.assets, agents: agg.agents, recent, hyps: ROOMS.flatMap(r => hypotheses(r.id).map(h => ({ ...h, roomName: r.name }))).filter(h => !room || h.room === room).filter(h => !agent || h.who.includes(agent)) };
}

// ---------- פעילות הסוכנים בזמן אמת ----------
// פעיל = דיבר ב-2 הדקות האחרונות. במחקר = השתתף בחקירה, תרחיש נגדי, פיצול או בקשת חיזוק ב-5 הדקות האחרונות.
// ממתין = יושב בלי הודעה ב-5 הדקות האחרונות. בתנועה = הולך לחדר אחר או למשרד.
export function activity() {
  const now = Date.now(), last = {}, lastR = {};
  for (let i = feed.length - 1; i >= 0; i--) { const m = feed[i]; if (now - m.t > 10 * 6e4) break; if (!last[m.who]) last[m.who] = m; if (RESEARCH.has(m.kind) && !lastR[m.who]) lastR[m.who] = m; }
  const walking = new Map(WORLD.walkers().map(r => [r.ag.id, r])), busy = WORLD.busy();
  const list = AGENTS.map(a => {
    const m = last[a.id], w = walking.get(a.id), r = lastR[a.id];
    const state = w ? 'moving' : r && now - r.t < 5 * 6e4 ? 'research' : m && now - m.t < 2 * 6e4 ? 'active' : 'waiting';
    const task = w ? `${w.walking.phase === 'back' ? 'חוזר ל' + rn(a.room) : w.walking.phase === 'talk' ? 'נמצא ב' + rn(w.walking.w.toRoom) : 'בדרך ל' + rn(w.walking.w.toRoom)}${w.walking.w.kind === 'meeting' ? ', לפגישה במשרד' : w.walking.w.kind === 'council' ? ', נציג למועצה' : ''}`
      : r && state === 'research' ? `${KIND_HE[r.kind] || r.kind}${r.asset ? ' · ' + byId(r.asset).name : ''}` : m ? `${KIND_HE[m.kind] || m.kind}${m.asset ? ' · ' + byId(m.asset).name : ''}` : 'אין הודעה ב-10 הדקות האחרונות';
    return { id: a.id, name: a.name, role: a.role, room: a.room, roomName: rn(a.room), color: a.color, state, task, last: m ? m.t : null, busy: busy.has(a.id) };
  });
  const by = k => list.filter(x => x.state === k);
  const talks = []; const seen = new Set();
  for (let i = feed.length - 1; i >= 0 && talks.length < 8; i--) { const m = feed[i]; if (now - m.t > 3 * 6e4) break; if (seen.has(m.room)) continue; seen.add(m.room); const ppl = [...new Set(feed.filter(x => x.room === m.room && now - x.t < 3 * 6e4 && agentById(x.who)).map(x => x.who))]; talks.push({ room: m.room, roomName: rn(m.room), who: ppl, asset: m.asset, topic: m.asset ? byId(m.asset).name : (tagsOf(m.text)[0] || ''), text: m.text }); }
  return { list, active: by('active'), waiting: by('waiting'), research: by('research'), moving: by('moving'), talks };
}

// ---------- מחלקות ----------
// פעילות (כמות) ואיכות נמדדות בנפרד. איכות: גיוון הדיון, יחס ביקורת, השערות שנבדקו מול תרחיש נגדי, עומק ראיות ממוצע
export function departments() {
  const now = Date.now(), t10 = now - 10 * 6e4, t60 = now - 60 * 6e4;
  return ROOMS.map(r => {
    const M = feed.filter(m => m.room === r.id), m10 = M.filter(m => m.t >= t10), m60 = M.filter(m => m.t >= t60);
    const H = hypotheses(r.id), tested = H.filter(h => h.tested), dv = diversity(r.id), crit = m60.filter(m => m.kind === 'critique' || m.kind === 'counter' || m.kind === 'split').length;
    const st = status(r.id), ags = agentsIn(r.id);
    const qual = { diversity: dv ? dv.score : null, critique: m60.length ? Math.round(crit / m60.length * 100) : null, tested: H.length ? Math.round(tested.length / H.length * 100) : null, depth: H.length ? Math.round(H.reduce((s, h) => s + h.depth, 0) / H.length) : null };
    return { id: r.id, name: r.name, sub: r.sub, color: r.color, agents: ags.length, status: st, heat: heat(r.id), m10: m10.length, m60: m60.length, hyps: H, lead: H[0] || null, qual, issues: dv ? dv.issues : [], lessons: lessons('candidate').filter(l => l.room === r.id).length };
  });
}

// ---------- מקורות מידע ----------
export function sources() {
  return ASSETS.map(a => { const s = market[a.id] || {}, q = dataQuality(a.id), k = s.k1h, lastT = k && k.length ? k[k.length - 1].t : null; return { id: a.id, name: a.name, src: s.src || 'אין מקור', live: !!s.live, err: s.err || null, candles: k ? k.length : 0, age: lastT ? (Date.now() - lastT) / 36e5 : null, dq: q }; });
}

// ---------- בריאות המערכת ----------
export function health() {
  const t = WORLD.tele() || {}, errs = WORLD.errors() || [], src = sources(), bad = src.filter(s => s.dq.score < 65);
  const st = (ok, warn) => ok ? 'ok' : warn ? 'warn' : 'err';
  const items = [
    { k: 'מנוע הגרפיקה', v: t.lost ? 'ההקשר הגרפי אבד' : `${t.fps || 0} פריימים בשנייה · ${t.quality || ''}`, s: st(!t.lost && (t.fps || 0) >= 28, !t.lost) },
    { k: 'זיכרון מסכים', v: `${t.mem || 0} מגה`, s: st((t.mem || 0) < 240, (t.mem || 0) < 320) },
    { k: 'אחסון בדפדפן', v: t.store ? `המתחם ${t.store.world} ק״ב · הקלאסית ${t.store.classic} ק״ב` : 'אין מקור', s: st(!t.store || t.store.total < 4200, !t.store || t.store.total < 4800) },
    { k: 'מקורות נתונים', v: `${src.length - bad.length} מתוך ${src.length} באיכות בינונית ומעלה`, s: st(!bad.length, bad.length <= 3) },
    { k: 'דיוק היסטורי', v: HIST.ready ? `מוכן · ${HIST.done} בדיקות` : `בחישוב · ${HIST.done}/${HIST.total || '?'}`, s: st(HIST.ready, true) },
    { k: 'שיחות', v: t.paused ? 'מושהות' : `${feed.length} הודעות בזיכרון`, s: st(!t.paused, true) },
    { k: 'שגיאות', v: errs.length ? `${errs.length} · אחרונה: ${String(errs[errs.length - 1]).slice(0, 80)}` : 'אין', s: st(!errs.length, errs.length < 5) },
  ];
  return { items, src, ok: items.filter(i => i.s === 'ok').length, warn: items.filter(i => i.s === 'warn').length, err: items.filter(i => i.s === 'err').length };
}

// ---------- יומן ביקורת: החלטות ושינויים ----------
const AK = 'mdw.audit';
export function audit(kind, text, ref = null) {
  const L = LS(AK, []); L.unshift({ t: Date.now(), kind, text, ref });
  if (L.length > 400) archAppend(AK, L.splice(400));
  lsSet(AK, JSON.stringify(L));
}
// יומן מאוחד: פעולות במשרד + החלטות מועצה + לקחים שהוחלטו + דוחות סבב. קריאה בלבד מהמקורות האחרים
export function auditLog(q = '') {
  const own = LS(AK, []).map(x => ({ ...x, src: 'משרד המייסד' }));
  const cou = (councilLog() || []).map(c => ({ t: new Date(c.t).getTime() || 0, kind: 'council', text: `החלטת מועצה${c.asset ? ' על ' + byId(c.asset).name : ''}: ${c.res || ''}${c.why ? '. סיבת הכינוס: ' + c.why : ''}`, src: 'אולם המועצה' }));
  const les = lessons().filter(l => l.decided).map(l => ({ t: l.decided, kind: 'lesson', text: `לקח ${l.status === 'approved' ? 'אושר' : l.status === 'rejected' ? 'נדחה' : l.status}: ${l.text}`, src: 'חדר הזיכרון' }));
  const rds = (rounds() || []).map(r => ({ t: r.until || 0, kind: 'round', text: `דוח סבב ${r.n}: ${r.msgs} הודעות, ${r.council || 0} כינוסי מועצה, ${r.lessons || 0} לקחים`, src: 'דוחות סבב' }));
  const all = [...own, ...cou, ...les, ...rds].filter(x => x.t).sort((a, b) => b.t - a.t);
  const s = q.trim(); return s ? all.filter(x => (x.text + ' ' + x.src).includes(s)) : all;
}

// ---------- תמונת מצב כללית ----------
export function overview() {
  const A = activity(), D = departments(), src = sources(), Hh = health();
  const hyps = D.flatMap(d => d.hyps), conflicts = [];
  for (const d of D) for (const h of d.hyps) { const o = d.hyps.find(x => x.asset === h.asset && x.stance !== h.stance && x.depth >= 20); if (o && h.stance === 'long' && h.depth >= 20) conflicts.push({ room: d.id, roomName: d.name, asset: h.asset, a: h, b: o }); }
  // סתירות בין חדרים: חדר אחד מוביל לונג ואחר שורט על אותו נכס
  const leads = D.filter(d => d.lead && d.lead.depth >= 30).map(d => ({ room: d.id, roomName: d.name, ...d.lead }));
  for (const a of leads) for (const b of leads) if (a.room < b.room && a.asset === b.asset && a.stance !== b.stance) conflicts.push({ cross: true, asset: a.asset, a, b, roomName: a.roomName + ' מול ' + b.roomName });
  const cons = ASSETS.filter(a => market[a.id] && market[a.id].rep1h).map(a => ({ id: a.id, name: a.name, ...consensus(a.id) }));
  return { A, D, src, Hh, hyps, conflicts, cons, changes: changes.slice(0, 8), pendingLessons: lessons('candidate').length };
}
export { stanceHe };
