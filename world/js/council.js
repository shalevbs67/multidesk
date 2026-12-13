// אולם המועצה והמפקח: אנרגיית דיון לכל חדר (מפת חום), סמל מצב לכל חדר, בדיקת גיוון של המפקח,
// כינוס מועצה ברגעי הכרעה או מחלוקת גדולה, דוח סוף סבב וסיכום לפי בקשה.
import { AGENTS, agentById, agentsIn, consensus, EXT, stanceHe, PRICE_LENSES, nextEvent, hoursTo } from './agents.js';
import { ASSETS, byId, market } from './data.js';
import { feed, onTalk } from './talk.js';
import { ROOMS, roomById } from './scene.js';
import { think, weightNow, reputation } from './mind.js';
import { lessons } from './learn.js';
import { learned } from './knowledge.js';
import { lsSet } from './store.js';

const nm = id => (agentById(id) || {}).name || (id === 'you' ? 'אתה' : '');
const rn = id => (roomById(id) || {}).name || id;
const recent = (room, mins = 6, n = 16) => { const t0 = Date.now() - mins * 6e4, out = []; for (let i = feed.length - 1; i >= 0 && out.length < n; i--) { const m = feed[i]; if (m.t < t0) break; if (!room || m.room === room) out.push(m); } return out; };
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };

// ---------- אנרגיית דיון: כל הודעה מוסיפה, ויכוח מוסיף יותר, והכל דועך עם הזמן ----------
const E = {}; ROOMS.forEach(r => E[r.id] = 0);
const KW = { critique: 3, split: 3, synth: 2.5, council: 3, user: 3, reinforce: 1.6, request: 1.6, torch: 1.4, supervise: 2, investigate: 2.5 };
onTalk(m => { E[m.room] = Math.min(30, (E[m.room] || 0) + (KW[m.kind] || 1)); });
export function decay(dt) { const k = Math.exp(-dt / 90); for (const id in E) E[id] *= k; }
export const heat = id => Math.min(1, (E[id] || 0) / 16);

// ---------- סמל מצב לכל חדר ----------
export const state = { paused: false, council: null, invest: {} };
export function status(id) {
  if (state.paused) return { icon: '⏸', label: 'מושהה' };
  if (id === 'council' && state.council) return { icon: '🏛️', label: 'המועצה מתכנסת' };
  if (state.invest[id] && Date.now() < state.invest[id]) return { icon: '📌', label: 'בודקים פריט מהלוח' };
  const R = recent(id, 3), k = x => R.filter(m => m.kind === x).length;
  if (k('user')) return { icon: '❓', label: 'עונים לשאלה שלך' };
  if (k('critique') + k('split') >= 2) return { icon: '⚡', label: 'מחלוקת' };
  if (k('lesson')) return { icon: '💡', label: 'מסקנה חדשה' };
  if (k('reinforce') >= 2) return { icon: '🤝', label: 'מתחזקת הסכמה' };
  if (heat(id) < 0.08) return { icon: '💤', label: 'שקט' };
  return { icon: '💬', label: 'דיון פעיל' };
}

// ---------- המפקח: האם הדיון בחדר מגוון ----------
export function diversity(room) {
  const R = recent(room, 8, 14).filter(m => agentById(m.who)); if (R.length < 6) return null;
  const cnt = f => { const o = {}; R.forEach(m => { const k = f(m); if (k) o[k] = (o[k] || 0) + 1; }); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
  const assets = cnt(m => m.asset), lens = cnt(m => agentById(m.who).short), who = cnt(m => m.who), kinds = cnt(m => m.kind);
  const issues = [], n = R.length;
  if (assets[0] && assets[0][1] / n >= 0.75 && ASSETS.length > 1) issues.push(`כמעט כל השיחה על ${byId(assets[0][0]).name}`);
  if (lens[0] && lens[0][1] / n >= 0.55) issues.push(`רוב ההודעות מהזווית של ${lens[0][0]}`);
  if (who.length <= 2 && agentsIn(room).length > 2) issues.push(`רק ${who.map(([id]) => nm(id)).join(' ו')} מדברים`);
  const k = x => (kinds.find(y => y[0] === x) || [0, 0])[1];
  if (k('reinforce') >= 4 && !k('critique')) issues.push('רק מחזקים זה את זה, בלי ביקורת');
  const silent = agentsIn(room).filter(a => !who.some(([id]) => id === a.id));
  const talked = new Set(assets.map(x => x[0]));
  const alt = ASSETS.filter(a => market[a.id] && market[a.id].rep1h && !talked.has(a.id)).map(a => [a.id, consensus(a.id).split]).sort((x, y) => y[1] - x[1])[0];
  const score = Math.round(100 * Math.min(1, (assets.length / 3 + lens.length / 4 + Math.min(1, who.length / 4) + (k('critique') ? 1 : 0.4)) / 4));
  return { score, issues, silent, alt: alt ? alt[0] : null, top: assets[0] ? assets[0][0] : null, n };
}
// סבב של המפקח: איזה חדר צריך ביקור (גיוון נמוך קודם)
export function supervisorPlan(k = 3) {
  return ROOMS.filter(r => r.id !== 'council' && r.id !== 'lobby' && agentsIn(r.id).length).map(r => [r.id, diversity(r.id)]).sort((a, b) => (a[1] ? a[1].score : 101) - (b[1] ? b[1].score : 101)).slice(0, k).map(x => x[0]);
}
export const supLog = [];
// מה המפקח אומר בחדר, ומה הוא מבקש לשנות
export function supervise(talk, room) {
  const d = diversity(room), r = talk.rooms[room]; if (!r) return null;
  if (!d) { talk.say(room, 'super', 'supervise', `עברתי ב${rn(room)}. עוד מוקדם לשפוט גיוון, יש פחות מ-6 הודעות ב-8 הדקות האחרונות`); return null; }
  if (!d.issues.length) { talk.say(room, 'super', 'supervise', `${rn(room)}: הדיון מגוון, ציון ${d.score}/100. ממשיכים`); supLog.unshift({ t: Date.now(), room, score: d.score, ok: true }); return d; }
  const ask = [d.alt ? `לעבור ל${byId(d.alt).name}, שם יש מחלוקת שלא נדונה כאן` : '', d.silent[0] ? `לשמוע את ${nm(d.silent[0].id)}, הזווית של ${d.silent[0].short}` : ''].filter(Boolean);
  talk.say(room, 'super', 'supervise', `${rn(room)}, ציון גיוון ${d.score}/100: ${d.issues.join(', ')}. ${ask.length ? 'מבקש ' + ask.join(', וגם ') : 'מבקש זווית אחרת'}`);
  r.avoid = d.top && d.issues[0] && d.issues[0].startsWith('כמעט') ? { asset: d.top, until: Date.now() + 4 * 6e4 } : null;
  r.prefer = d.silent.slice(0, 2).map(a => a.id); r.preferAsset = d.alt;
  supLog.unshift({ t: Date.now(), room, score: d.score, issues: d.issues }); if (supLog.length > 60) supLog.pop();
  return d;
}
EXT.supervisor = a => {
  const all = ROOMS.map(r => [r, diversity(r.id)]).filter(x => x[1]);
  if (!all.length) return ['המפקח מתחיל סבב', ['עוד אין מספיק שיחות לבדוק גיוון']];
  all.sort((x, y) => x[1].score - y[1].score); const [w, d] = all[0];
  return [`הכי פחות מגוון עכשיו: ${w.name}, ${d.score}/100`, [d.issues[0] || 'אין בעיה בולטת', `ממוצע גיוון: ${Math.round(all.reduce((s, x) => s + x[1].score, 0) / all.length)}/100 ב-${all.length} חדרים`, supLog[0] ? `ביקור אחרון: ${rn(supLog[0].room)}` : '', `נכס שכדאי לבדוק: ${a.name}, ${consensus(a.id).label}`]];
};

// ---------- המועצה ----------
const COOL = {};
// מתי לכנס: מחלוקת גדולה בין העדשות, או אירוע מאקרו קרוב (רגע הכרעה)
export function needCouncil(focus) {
  if (state.council) return null;
  const ok = id => market[id] && market[id].rep1h && !market[id].hist && Date.now() - (COOL[id] || 0) > 8 * 6e4;
  const e = nextEvent(); if (e && hoursTo(e) < 2 && hoursTo(e) > 0 && ok(focus) && !COOL['evt' + e.t]) { COOL['evt' + e.t] = 1; return { asset: focus, why: `רגע הכרעה: ${e.e} בעוד ${Math.round(hoursTo(e) * 60)} דקות` }; }
  const c = ASSETS.filter(a => ok(a.id)).map(a => [a.id, consensus(a.id)]).filter(([, x]) => x.split >= 0.5 && x.L >= 3 && x.S >= 3).sort((x, y) => y[1].split - x[1].split)[0];
  return c ? { asset: c[0], why: `מחלוקת גדולה: ${c[1].L} לונג מול ${c[1].S} שורט` } : null;
}
// נציג מכל חדר: העדשה עם הכיוון והמוניטין הגבוהים ביותר בחדר
export function delegates(asset, k = 5) {
  const out = [];
  for (const r of ROOMS) {
    if (r.id === 'council') continue;
    const best = agentsIn(r.id).map(a => [a, think(a.id, asset)]).filter(([, t]) => t && t.v.stance !== 'neutral' && !(t.v.tags || []).includes('meta')).sort((x, y) => (reputation(y[0].id, asset).score || 50) - (reputation(x[0].id, asset).score || 50))[0];
    if (best) out.push(best[0].id);
  }
  return out.slice(0, k);
}
export function councilLog() { return load('mdw.council', []); }
// פתיחה: היו״ר מכנסת. main.js מזיז את הנציגים לאולם, וכל נציג שמגיע מדווח (councilReport)
export function openCouncil(talk, c, ids) {
  state.council = { asset: c.asset, why: c.why, ids, came: [], t: Date.now() }; COOL[c.asset] = Date.now();
  talk.say('council', 'chair', 'council', `מכנסת את המועצה על ${byId(c.asset).name}. ${c.why}. ${ids.length ? 'מזמינה נציגים: ' + ids.map(id => `${nm(id)} מ${rn(agentById(id).room)}`).join(', ') : 'אין נציגים פנויים'}`, { asset: c.asset });
  return state.council;
}
export function councilReport(talk, id) {
  const S = state.council; if (!S || S.came.includes(id)) return;
  S.came.push(id); const T = think(id, S.asset), ag = agentById(id); if (!T) return;
  const cr = consensus(S.asset).rooms.find(r => r.id === ag.room);
  talk.say('council', id, 'council', `מ${rn(ag.room)}: ${stanceHe(T.v.stance)}, ביטחון ${T.conf}%. ${T.v.point || T.v.headline}${cr ? `. החדר שלי: ${cr.label}` : ''}`, { asset: S.asset, stance: T.v.stance, conf: T.conf });
}
export function closeCouncil(talk) {
  const S = state.council; if (!S) return null;
  let L = 0, Sh = 0; const votes = [];
  for (const id of S.came) { const T = think(id, S.asset); if (!T || T.v.stance === 'neutral') continue; const w = weightNow(id, S.asset) * T.conf; if (T.v.stance === 'long') L += w; else Sh += w; votes.push([id, T.v.stance, T.conf]); }
  const c = consensus(S.asset), tot = L + Sh, share = tot ? Math.max(L, Sh) / tot : 0, lead = L >= Sh ? 'long' : 'short';
  const res = !votes.length ? 'אין הכרעה: אף נציג לא הגיע עם כיוון' : share >= 0.65 ? `נטייה ל${stanceHe(lead)}, ${Math.round(share * 100)}% מהמשקל` : `אין הכרעה: ${Math.round(share * 100)}% בלבד לצד המוביל`;
  const text = `החלטת המועצה על ${byId(S.asset).name}: ${res}. בכל המתחם: ${c.L} לונג, ${c.S} שורט. ${share >= 0.65 ? 'זו הערכה משוקללת, לא הוראה. התוכנית צריכה סטופ ויעד' : 'ממתינים לאישור מהמחיר לפני כניסה'}`;
  talk.say('council', 'chair', 'council', text, { asset: S.asset, synth: true });
  const log = councilLog(); log.unshift({ t: new Date().toISOString(), asset: S.asset, why: S.why, res, votes }); lsSet('mdw.council', JSON.stringify(log.slice(0, 100)));
  state.council = null; return text;
}

// ---------- דוח סוף סבב ----------
export const round = { start: Date.now(), n: 1 };
export function roundReport(since = round.start) {
  const F = feed.filter(m => m.t >= since), per = {};
  for (const m of F) { const p = per[m.room] = per[m.room] || { n: 0, crit: 0, reinf: 0, les: 0 }; p.n++; if (m.kind === 'critique') p.crit++; if (m.reinf) p.reinf++; if (m.kind === 'lesson') p.les++; }
  const rooms = Object.entries(per).sort((a, b) => b[1].n - a[1].n).map(([id, p]) => ({ id, name: rn(id), ...p }));
  const assets = ASSETS.filter(a => market[a.id] && market[a.id].rep1h).map(a => ({ id: a.id, name: a.name, c: consensus(a.id) }));
  const cl = councilLog().filter(x => new Date(x.t).getTime() >= since), sv = supLog.filter(x => x.t >= since);
  return { n: round.n, since, until: Date.now(), msgs: F.length, rooms, assets, council: cl, sup: sv, lessons: F.filter(m => m.kind === 'lesson').length, pending: lessons('candidate').length, users: F.filter(m => m.kind === 'user').length };
}
export function closeRound() {
  const r = roundReport(); const L = load('mdw.rounds', []);
  L.unshift({ n: r.n, since: r.since, until: r.until, msgs: r.msgs, rooms: r.rooms.slice(0, 6), assets: r.assets.map(a => ({ id: a.id, label: a.c.label, L: a.c.L, S: a.c.S })), council: r.council.length, sup: r.sup.length, lessons: r.lessons });
  lsSet('mdw.rounds', JSON.stringify(L.slice(0, 50)));
  round.start = Date.now(); round.n++; return r;
}
export const rounds = () => load('mdw.rounds', []);

// ---------- סיכום לפי בקשה ----------
export const FOCUS = { now: 'מה קורה עכשיו', split: 'איפה יש מחלוקת', agree: 'איפה יש הסכמה', lessons: 'מה למדנו', risk: 'מה מסוכן', council: 'מה המועצה החליטה' };
export function summarize(focus, q = '', mins = 20) {
  const F = recent(null, mins, 400), out = [];
  const asset = ASSETS.find(a => q && (q.includes(a.name) || q.toLowerCase().includes(a.id.toLowerCase())));
  const room = ROOMS.find(r => q && (q.includes(r.name) || q.includes(r.name.replace('חדר ', ''))));
  if (!focus && q) focus = /מחלוק|ויכוח|חלוק/.test(q) ? 'split' : /הסכמ|מסכימ/.test(q) ? 'agree' : /לקח|למד|מסקנ/.test(q) ? 'lessons' : /סיכון|מסוכן|אירוע|סטופ/.test(q) ? 'risk' : /מועצ|החלט/.test(q) ? 'council' : 'now';
  focus = focus || 'now';
  const M = F.filter(m => (!asset || m.asset === asset.id) && (!room || m.room === room.id));
  out.push(`${FOCUS[focus]}${asset ? ' · ' + asset.name : ''}${room ? ' · ' + room.name : ''}: ${M.length} הודעות ב-${mins} הדקות האחרונות`);
  const AS = (asset ? [asset] : ASSETS).filter(a => market[a.id] && market[a.id].rep1h).map(a => [a, consensus(a.id)]);
  if (focus === 'now') {
    const hot = ROOMS.map(r => [r, heat(r.id)]).sort((a, b) => b[1] - a[1]).slice(0, 3).filter(x => x[1] > 0.05);
    if (hot.length) out.push('החדרים החמים: ' + hot.map(([r, h]) => `${r.name} ${Math.round(h * 100)}%`).join(', '));
    const syn = M.filter(m => m.kind === 'synth' || m.kind === 'conclude').slice(0, 3); syn.forEach(m => out.push(`${nm(m.who)}: ${m.text}`));
  }
  if (focus === 'split' || focus === 'now') AS.filter(([, c]) => c.split >= 0.5 && c.n).sort((a, b) => b[1].split - a[1].split).slice(0, 4).forEach(([a, c]) => out.push(`${a.name}: חלוק, ${c.L} לונג מול ${c.S} שורט`));
  if (focus === 'agree') AS.filter(([, c]) => c.split < 0.35 && c.n).forEach(([a, c]) => out.push(`${a.name}: ${c.label}, ${Math.round(c.share * 100)}% מהמשקל`));
  if (focus === 'lessons') { M.filter(m => m.kind === 'lesson').slice(0, 5).forEach(m => out.push(`💡 ${m.text}`)); const L = learned().slice(0, 3); L.forEach(x => out.push(`נלמד מהלוח: ${x.text}`)); out.push(`${lessons('candidate').length} לקחים ממתינים לאישור שלך בחדר הזיכרון`); }
  if (focus === 'risk') { const e = nextEvent(); out.push(e ? `האירוע הבא: ${e.e}, בעוד ${hoursTo(e).toFixed(1)} שעות` : 'אין אירוע ידוע ביומן'); M.filter(m => m.kind === 'caution' || (m.room === 'risk' || m.room === 'protect')).slice(0, 4).forEach(m => out.push(`${nm(m.who)}: ${m.text}`)); }
  if (focus === 'council') { const L = councilLog().slice(0, 4); if (!L.length) out.push('המועצה עוד לא התכנסה'); L.forEach(x => out.push(`${new Date(x.t).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })} ${byId(x.asset).name}: ${x.res}`)); }
  if (out.length === 1) out.push(M.length ? 'אין משהו בולט בפוקוס הזה כרגע' : 'אין עדיין הודעות בטווח הזה');
  return out;
}
void AGENTS;
