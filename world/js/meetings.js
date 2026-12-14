// פגישות הנהלה במשרד המייסד. המייסד מזמן מחלקה אחת, כמה או את כל ראשי המחלקות, עם נושא.
// כל דוח נבנה מיד מנתונים אמיתיים של המחלקה (שיחות, השערות, בדיקות נגדיות, לקחים, ידע, מקורות), ולא מחכה לאנימציה.
// הדמויות הולכות למשרד כשהניווט מאפשר, וזה לא משפיע על תוכן הדוח. הפרוטוקול נשמר (mdw.meetings) ואפשר לחפש בו.
import { ROOMS } from './scene.js';
import { agentsIn, agentById, stanceHe } from './agents.js';
import { byId, market } from './data.js';
import { feed } from './talk.js';
import { hypotheses, rivalry } from './hypo.js';
import { status, diversity } from './council.js';
import { lessons } from './learn.js';
import { cautionRules, dataQuality, torchList } from './mind.js';
import { items as kbItems, STATUS as KB_ST } from './fkb.js';
import { running, studies } from './research.js';
import { lsSet, archAppend } from './store.js';
import { audit, KIND_HE } from './insight.js';

const LS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
const MK = 'mdw.meetings';
export const DEPTS = ROOMS.filter(r => r.id !== 'lobby' && agentsIn(r.id).length);
// ראש מחלקה: הסוכן הראשון בחדר. באולם המועצה: היו״ר
export const headOf = room => agentsIn(room)[0] || null;

export function report(room, topic = '') {
  const r = ROOMS.find(x => x.id === room), head = headOf(room); if (!r || !head) return null;
  const now = Date.now(), M = feed.filter(m => m.room === room && now - m.t < 60 * 6e4), kinds = {};
  M.forEach(m => kinds[m.kind] = (kinds[m.kind] || 0) + 1);
  const H = hypotheses(room), ags = agentsIn(room), dv = diversity(room), st = status(room), riv = rivalry(room);
  const topicHit = topic ? M.filter(m => m.text.includes(topic) || (m.asset && byId(m.asset).name.includes(topic))) : [];
  const assets = [...new Set(M.map(m => m.asset).filter(Boolean))];
  const kb = kbItems().filter(x => !x.archived && x.rooms.includes(room));
  const rules = ags.flatMap(a => cautionRules(a.id).map(c => ({ a, c })));
  const torches = torchList(room);
  const myStudies = studies().filter(s => (s.ref && kb.some(x => x.id === s.ref))).slice(0, 3);
  const pend = lessons('candidate').filter(l => l.room === room);
  const dq = assets.map(id => ({ id, q: dataQuality(id) })).filter(x => x.q.score < 65);
  const out = {
    room, roomName: r.name, head: head.id, headName: head.name, role: head.role, t: now,
    status: `${st.label}. ${M.length} הודעות בשעה האחרונה מ-${new Set(M.map(m => m.who)).size} מתוך ${ags.length} סוכנים`,
    work: M.length ? Object.entries(kinds).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => `${KIND_HE[k] || k} ${n}`).join(' · ') + (assets.length ? `. נכסים: ${assets.map(a => byId(a).name).join(', ')}` : '') : 'אין פעילות מתועדת בשעה האחרונה',
    findings: H.slice(0, 3).map(h => `${byId(h.asset).name} ${stanceHe(h.stance)}: עומק ראיות ${h.depth}, ${h.label}, ${h.lenses} זוויות, ${h.who.length} סוכנים${h.tested ? h.tested.held ? ', עמדה בתרחיש נגדי' : ', לא עמדה בתרחיש נגדי' : ', לא נבדקה מול תרחיש נגדי'}`),
    evidence: H.slice(0, 2).map(h => `${byId(h.asset).name}: ${h.reinf} חיזוקים, ${h.remote} מחדרים אחרים, ${h.against} נגד${h.avgConf != null ? `, ביטחון ממוצע ${h.avgConf}%` : ''}`),
    mistakes: rules.slice(0, 3).map(({ a, c }) => `${a.name}: ${c.text}`),
    knowledge: kb.slice(0, 4).map(x => `${x.title}: ${KB_ST[x.status]}${x.reads[room] ? ', נקרא' : ', טרם נקרא'}${x.understood[room] ? ', ההבנה נבדקה' : x.rule ? '' : ', אין כלל לבדיקה'}`).concat(myStudies.map(s => `מחקר: ${s.title}. ${s.v.he}`)),
    research: torches.map(t => `שאלה פתוחה על ${byId(t.id).name}: ${t.q}`).concat(running().filter(j => kb.some(x => x.id === j.ref)).map(j => `${j.title}: ${j.done}/${j.total} נכסים`)),
    limits: [...dq.map(x => `${byId(x.id).name}: איכות נתונים ${x.q.score}/100, ${x.q.label}`), ...(dv && dv.issues.length ? dv.issues : []), ...(M.length < 6 ? ['מעט הודעות: הדוח מבוסס על מדגם קטן'] : [])],
    decide: [...pend.map(l => `לקח מחכה לאישור שלך: ${l.text}`), ...(riv ? [`מחלוקת על ${byId(riv[0].asset).name}: ${stanceHe(riv[0].stance)} עומק ${riv[0].depth} מול ${stanceHe(riv[1].stance)} עומק ${riv[1].depth}`] : [])],
    suggest: [
      ...H.filter(h => !h.tested && h.depth >= 25).slice(0, 2).map(h => `לבדוק את ${byId(h.asset).name} ${stanceHe(h.stance)} מול תרחיש נגדי`),
      ...kb.filter(x => x.rule && !x.tests.length).slice(0, 2).map(x => `להריץ מחקר על "${x.title}"`),
      ...kb.filter(x => !x.rule).slice(0, 1).map(x => `לנסח כלל בדיק ל"${x.title}" כדי שאפשר יהיה לבדוק אותו`),
      ...(dv && dv.silent && dv.silent.length ? [`לשמוע את ${dv.silent.slice(0, 2).map(a => a.name).join(' ו')}, שלא דיברו לאחרונה`] : []),
    ],
    topic: topic ? (topicHit.length ? `על "${topic}": ${topicHit.length} הודעות. אחרונה: ${topicHit[topicHit.length - 1].text.slice(0, 160)}` : `על "${topic}": אין הודעות בשעה האחרונה במחלקה. אין מקור לדיווח על הנושא`) : '',
  };
  return out;
}

// מזמן פגישה: הדוחות נוצרים מיד. summon(agentId) מבקש מהעולם להוליך את הנציג למשרד (אם יש ניווט)
let summonFn = null;
export const bindSummon = f => { summonFn = f; };
export function convene(rooms, topic = '') {
  const list = (rooms === 'all' ? DEPTS.map(r => r.id) : rooms).filter(id => DEPTS.some(r => r.id === id));
  if (!list.length) return null;
  const reports = list.map(id => report(id, topic)).filter(Boolean);
  const walk = reports.map(rp => ({ id: rp.head, ok: summonFn ? !!summonFn(rp.head) : false }));
  const m = { id: 'mt' + Date.now().toString(36), t: Date.now(), topic, rooms: list, reports, walk, notes: '', summary: summarize(reports) };
  const L = LS(MK, []); L.unshift(m); if (L.length > 60) archAppend(MK, L.splice(60)); lsSet(MK, JSON.stringify(L));
  audit('meeting', `פגישת הנהלה${topic ? ' על ' + topic : ''}: ${reports.map(r => r.roomName).join(', ')}`, m.id);
  return m;
}
function summarize(R) {
  const dec = R.flatMap(r => r.decide.map(d => `${r.roomName}: ${d}`)), lim = R.filter(r => r.limits.length).length, act = R.flatMap(r => r.suggest.slice(0, 1).map(s => `${r.roomName}: ${s}`));
  const leads = {}; R.forEach(r => { const f = r.findings[0]; if (f) { const k = f.split(':')[0]; (leads[k] = leads[k] || []).push(r.roomName); } });
  const shared = Object.entries(leads).filter(([, v]) => v.length >= 2).map(([k, v]) => `${k} מוביל ב${v.join(', ')}`);
  return { decide: dec, actions: act, shared, limitsIn: lim, line: `${R.length} דוחות. ${dec.length} נושאים להחלטה שלך. ${lim} מחלקות עם מגבלות שצריך לקחת בחשבון` };
}
export const meetings = (q = '') => LS(MK, []).filter(m => !q || JSON.stringify(m).includes(q));
export function noteMeeting(id, text) { const L = LS(MK, []), m = L.find(x => x.id === id); if (!m) return null; m.notes = text; lsSet(MK, JSON.stringify(L)); audit('meeting', 'הערת פרוטוקול נשמרה', id); return m; }
export const headName = id => (agentById(id) || {}).name || '';
void market;
