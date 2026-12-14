// מרכז הפיקוד של המייסד: חלון מלא בערכה בהירה, 11 לשוניות. כל מה שמוצג נגזר משירותי המידע המשותפים:
// insight.js (פעילות, שיחות, מחלקות, מקורות, בריאות, יומן), diag.js (אבחון איתותים), fkb.js (מאגר הידע וכיסוי),
// research.js (מחקר), meetings.js (פגישות הנהלה). אין כאן מספר אקראי ואין ערך מומצא: אין נתון = "אין מקור".
import { ROOMS } from './scene.js';
import { AGENTS, agentById, stanceHe } from './agents.js';
import { ASSETS, byId } from './data.js';
import * as I from './insight.js';
import { worldDiag, learningChecks, classicGate } from './diag.js';
import * as KB from './fkb.js';
import { CONDS, HORIZONS, startResearch, running, studies, ruleText, validRule } from './research.js';
import { DEPTS, convene, meetings, noteMeeting, headOf, report } from './meetings.js';

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pc = x => x == null ? 'אין מקור' : Math.round(x * 100) + '%';
const ago = t => { if (!t) return 'אין מקור'; const s = (Date.now() - t) / 1000; return s < 60 ? 'עכשיו' : s < 3600 ? `לפני ${Math.round(s / 60)} דק׳` : s < 86400 ? `לפני ${Math.round(s / 3600)} שע׳` : `לפני ${Math.round(s / 86400)} ימים`; };
const when = t => t ? new Date(t).toLocaleString('he-IL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'אין מקור';
const pill = (t, k = '') => `<span class="pill ${k}">${esc(t)}</span>`;
const bar = (v, max, col = 'var(--c-teal)') => `<span class="bar"><i style="width:${max ? Math.max(2, Math.min(100, v / max * 100)) : 0}%;background:${col}"></i></span>`;
const ST_K = { received: '', read: 'info', testing: 'warn', partial: 'warn', supported: 'ok', refuted: 'err' };
const STATE_HE = { active: 'פעיל', research: 'במחקר', waiting: 'ממתין', moving: 'בתנועה' };

export const TABS = [
  ['overview', 'סקירה', '◧'], ['classic', 'המערכת הקלאסית', '▣'], ['live', 'פעילות חיה', '◉'], ['diag', 'אבחון איתותים', '⌁'], ['depts', 'מחלקות', '▦'], ['conv', 'שיחות', '⇄'], ['kb', 'מאגר ידע', '❖'],
  ['academy', 'כיסוי אקדמיה', '◔'], ['research', 'מחקר', '⚗'], ['meet', 'פגישות הנהלה', '◎'], ['health', 'בריאות', '♥'], ['audit', 'יומן ביקורת', '☰'],
];
// לשוניות שמתעדכנות לבד. לשוניות עם טפסים מתעדכנות רק בפעולה, כדי לא למחוק מה שהמייסד מקליד
const AUTO = new Set(['overview', 'live', 'depts', 'conv', 'health', 'academy']);

let root, ctx = {}, cur = 'overview', t0 = 0, st = { span: 'day', room: '', agent: '', asset: null, kbq: '', kbcat: '', kbst: '', kbarch: false, kbsel: null, rs: null, mtsel: null, mtq: '', aq: '' };

export function initCommand(o) {
  ctx = o; st.asset = o.S.focus;
  root = document.createElement('div'); root.id = 'cmd'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'מרכז הפיקוד');
  root.innerHTML = `<aside class="cside"><div class="cbrand"><b>מרכז הפיקוד</b><small>משרד המייסד</small></div><nav>${TABS.map(([id, he, ic]) => `<button data-tab="${id}"><i>${ic}</i>${he}</button>`).join('')}</nav>
    <div class="cfoot"><button id="cmdGo">🚪 ללכת למשרד</button><button id="cmdSit">🪑 לשבת ליד השולחן</button></div></aside>
    <main class="cmain"><header class="chead"><h1 id="cmdTitle"></h1><span id="cmdUpd" class="cupd"></span><button id="cmdClose" aria-label="סגור">✕</button></header><div id="cmdBody" class="cbody"></div></main>`;
  document.body.appendChild(root);
  root.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { if (b.dataset.tab === cur) { st.kbsel = null; st.mtsel = null; } show(b.dataset.tab); });
  root.querySelector('#cmdClose').onclick = close;
  root.querySelector('#cmdGo').onclick = () => { close(); ctx.gotoOffice && ctx.gotoOffice(); };
  root.querySelector('#cmdSit').onclick = () => { close(); ctx.sitOffice && ctx.sitOffice(); };
  addEventListener('keydown', e => { if (!root.hidden && e.key === 'Escape') close(); });
  root.addEventListener('click', onClick); root.addEventListener('change', onChange); root.addEventListener('submit', e => { e.preventDefault(); onSubmit(e.target); });
}
export function openCommand(tab) { root.hidden = false; document.body.classList.add('cmd-open'); show(tab || cur); }
export function close() { root.hidden = true; document.body.classList.remove('cmd-open'); }
export const isOpen = () => root && !root.hidden;
export function tick() { if (!isOpen() || !AUTO.has(cur)) return; if (Date.now() - t0 > 4000) render(); else upd(); }
function upd() { const el = root.querySelector('#cmdUpd'); if (el) el.textContent = `עודכן ${ago(t0)}${AUTO.has(cur) ? ' · מתעדכן לבד' : ' · מתעדכן בפעולה'}`; }
function show(tab) { cur = tab; root.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); root.querySelector('#cmdTitle').textContent = TABS.find(t => t[0] === tab)[1]; render(); root.querySelector('#cmdBody').scrollTop = 0; }
function render() {
  t0 = Date.now(); const body = root.querySelector('#cmdBody'), y = body.scrollTop;
  try { body.innerHTML = VIEWS[cur](); } catch (e) { body.innerHTML = `<div class="ccard"><h3>שגיאה בהצגה</h3><p>${esc(e.message)}</p></div>`; console.warn(e); }
  body.scrollTop = y; upd(); if (cur === 'conv') drawHeat(); if (cur === 'live') drawMap();
}
const card = (title, inner, o = {}) => `<section class="ccard ${o.cls || ''}"${o.span ? ` style="grid-column:span ${o.span}"` : ''}><header><h3>${title}</h3>${o.sub ? `<small>${o.sub}</small>` : ''}</header>${inner}</section>`;
const kpi = (t, v, s, col) => `<div class="kpi" style="--k:${col}"><small>${esc(t)}</small><b>${esc(v)}</b><span>${esc(s)}</span></div>`;
const empty = t => `<p class="cempty">${esc(t)}</p>`;
const table = (head, rows) => rows.length ? `<table class="ctab"><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>` : empty('אין נתונים');
const roomSel = (id, cur, all = 'כל החדרים') => `<select id="${id}"><option value="">${all}</option>${ROOMS.filter(r => r.id !== 'lobby').map(r => `<option value="${r.id}"${r.id === cur ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</select>`;
const agentSel = (id, cur) => `<select id="${id}"><option value="">כל הסוכנים</option>${AGENTS.map(a => `<option value="${a.id}"${a.id === cur ? ' selected' : ''}>${esc(a.name)} · ${esc(a.short)}</option>`).join('')}</select>`;
const assetSel = (id, cur, all) => `<select id="${id}">${all ? `<option value="all">כל 9 הנכסים</option>` : ''}${ASSETS.map(a => `<option value="${a.id}"${a.id === cur ? ' selected' : ''}>${esc(a.name)}</option>`).join('')}</select>`;

const VIEWS = {
  classic() { return card('המערכת הקלאסית', '<p>פתיחה נפרדת של הממשק המקורי, ללא שינוי בקוד או בנתונים שלו.</p><a href="../index.html" target="_blank" rel="noopener noreferrer">פתיחת המערכת הקלאסית</a>'); },
  // ---------- סקירה ----------
  overview() {
    const O = I.overview(), A = O.A, kb = KB.items().filter(x => !x.archived), run = running(), cov = KB.coverage().funnel;
    const conv = O.D.reduce((s, d) => s + d.m60, 0);
    return `<div class="kpis">${[
      kpi('סוכנים פעילים', A.active.length + A.research.length, `${A.research.length} במחקר · ${A.moving.length} בתנועה · ${A.waiting.length} ממתינים`, 'var(--c-teal)'),
      kpi('הודעות בשעה', conv, `${A.talks.length} שיחות פעילות`, 'var(--c-navy)'),
      kpi('השערות פתוחות', O.hyps.length, `${O.hyps.filter(h => h.tested).length} נבדקו מול תרחיש נגדי`, 'var(--c-gold)'),
      kpi('סתירות', O.conflicts.length, O.conflicts.length ? 'בין השערות עם עומק' : 'אין', O.conflicts.length ? 'var(--c-warn)' : 'var(--c-ok)'),
      kpi('מאגר הידע', kb.length, `${cov.understood} עם בדיקת הבנה · ${cov.validated} אומתו`, 'var(--c-teal)'),
      kpi('מחקרים', run.length + ' רצים', `${studies().length} הושלמו`, 'var(--c-navy)'),
      kpi('בריאות', `${O.Hh.ok}/${O.Hh.items.length}`, O.Hh.err ? (O.Hh.err === 1 ? 'בעיה אחת' : `${O.Hh.err} בעיות`) : O.Hh.warn ? (O.Hh.warn === 1 ? 'אזהרה אחת' : `${O.Hh.warn} אזהרות`) : 'תקין', O.Hh.err ? 'var(--c-err)' : O.Hh.warn ? 'var(--c-warn)' : 'var(--c-ok)'),
    ].join('')}</div><div class="cgrid">
    ${card('עמדה רוחבית לפי נכס', table(['נכס', 'מוביל', 'משקל', 'לונג/שורט/ניטרלי', ''], O.cons.map(c => [esc(c.name), c.lead === 'neutral' ? 'אין כיוון' : stanceHe(c.lead), pc(c.share), `${c.L}/${c.S}/${c.N}`, `<button class="lnk" data-diag="${c.id}">למה?</button>`])), { sub: 'משוקלל לפי דיוק היסטורי. "למה?" פותח את האבחון', span: 2 })}
    ${card('סתירות', O.conflicts.length ? `<ul class="clist">${O.conflicts.slice(0, 8).map(x => `<li>${pill(x.cross ? 'בין חדרים' : 'בתוך חדר', 'warn')} <b>${esc(byId(x.asset).name)}</b>: ${stanceHe(x.a.stance)} עומק ${x.a.depth} מול ${stanceHe(x.b.stance)} עומק ${x.b.depth} <small>${esc(x.roomName)}</small></li>`).join('')}</ul>` : empty('אין סתירה בין השערות עם עומק ראיות'))}
    ${card('שינויים משמעותיים אחרונים', O.changes.length ? `<ul class="clist">${O.changes.map(c => `<li><small>${ago(c.t)} · ${esc(I.rn(c.room))}</small> ${esc(c.text)}</li>`).join('')}</ul>` : empty('אין שינוי משמעותי מאז הטעינה'))}
    ${card('מחלקות: פעילות לעומת איכות', deptTable(O.D.filter(d => d.agents)), { span: 2, sub: 'כמות שיחות היא לא מדד איכות' })}
    ${card('לטיפול שלך', `<ul class="clist">${[O.pendingLessons ? `<li>${O.pendingLessons} לקחים מחכים לאישור בחדר הזיכרון</li>` : '', ...kb.filter(x => x.rule && !x.tests.length && x.status !== 'testing').slice(0, 3).map(x => `<li>פריט ידע עם כלל שעוד לא נבדק: <button class="lnk" data-kb="${x.id}">${esc(x.title)}</button></li>`), ...kb.filter(x => !x.source).slice(0, 2).map(x => `<li>אין מקור: <button class="lnk" data-kb="${x.id}">${esc(x.title)}</button></li>`), ...O.Hh.items.filter(i => i.s !== 'ok').map(i => `<li>${pill(i.s === 'err' ? 'בעיה' : 'אזהרה', i.s === 'err' ? 'err' : 'warn')} ${esc(i.k)}: ${esc(i.v)}</li>`)].join('') || '<li>אין דבר שמחכה לך</li>'}</ul>`)}
    </div>`;
  },
  // ---------- פעילות חיה ----------
  live() {
    const A = I.activity(), O = I.overview(), run = running(), kb = KB.items().filter(x => !x.archived).slice(0, 6);
    const grp = (k, list) => `<details ${k !== 'waiting' ? 'open' : ''}><summary>${STATE_HE[k]} · ${list.length}</summary>${list.length ? `<ul class="agl">${list.map(a => `<li><i class="dot" style="background:${a.color}"></i><b>${esc(a.name)}</b> <small>${esc(a.roomName)}</small><span>${esc(a.task)}</span></li>`).join('')}</ul>` : empty('אין')}</details>`;
    const torches = ROOMS.flatMap(r => (ctx.torches ? ctx.torches(r.id) : []).map(t => ({ ...t, room: r.id })));
    return `<div class="cgrid">
    ${card('סוכנים', ['research', 'active', 'moving', 'waiting'].map(k => grp(k, A[k])).join(''), { sub: 'פעיל: דיבר ב-2 דקות · במחקר: חקירה, תרחיש נגדי, פיצול או בקשת חיזוק ב-5 דקות · ממתין: בלי הודעה ב-5 דקות' })}
    ${card('מפת פעילות', `<canvas id="cmdMap" width="720" height="560"></canvas><p class="cnote">צבע לפי עוצמת השיחה בחדר. נקודות: סוכנים בתנועה. אולם המועצה והמשרד מסומנים</p>`)}
    ${card('שיחות פעילות', A.talks.length ? `<ul class="clist">${A.talks.map(t => `<li><b>${esc(t.roomName)}</b>${t.topic ? ' · ' + esc(t.topic) : ''}<br><small>${t.who.map(I.an).map(esc).join(', ')}</small><br>${esc(t.text.slice(0, 160))}</li>`).join('')}</ul>` : empty('אין שיחה ב-3 הדקות האחרונות'))}
    ${card('מחקר פתוח', `${run.length ? `<ul class="clist">${run.map(j => `<li><b>${esc(j.title)}</b> ${bar(j.done, j.total)} ${j.done}/${j.total} נכסים</li>`).join('')}</ul>` : ''}
      ${torches.length ? `<h4>שאלות פתוחות שעוברות בין סוכנים</h4><ul class="clist">${torches.map(t => `<li><small>${esc(I.rn(t.room))} · ${ago(t.t)}</small> ${esc(byId(t.id).name)}: ${esc(t.q)}</li>`).join('')}</ul>` : ''}
      <h4>השערות שמחכות לבדיקה נגדית</h4>${(() => { const L = O.hyps.filter(h => !h.tested && h.depth >= 25); return L.length ? `<ul class="clist">${L.slice(0, 6).map(h => `<li>${esc(I.rn(h.room))}: ${esc(byId(h.asset).name)} ${stanceHe(h.stance)} · עומק ${h.depth}</li>`).join('')}</ul>` : empty('אין'); })()}`)}
    ${card('סתירות', O.conflicts.length ? `<ul class="clist">${O.conflicts.map(x => `<li><b>${esc(byId(x.asset).name)}</b> ${stanceHe(x.a.stance)} ${x.a.depth} מול ${stanceHe(x.b.stance)} ${x.b.depth} <small>${esc(x.roomName)}</small></li>`).join('')}</ul>` : empty('אין'))}
    ${card('מקורות ועדכניות', table(['נכס', 'מקור', 'איכות', 'נר אחרון'], O.src.map(s => [esc(s.name), `${s.live ? pill('לייב', 'ok') : pill('באיחור', 'warn')} <small>${esc(s.src)}</small>`, `${s.dq.score}/100 ${esc(s.dq.label)}`, s.age == null ? 'אין מקור' : s.age < 1 ? 'פחות משעה' : `${s.age.toFixed(1)} שע׳`])))}
    ${card('ידע חדש וסטטוס האימות', kb.length ? `<ul class="clist">${kb.map(x => `<li>${pill(KB.STATUS[x.status], ST_K[x.status])} <button class="lnk" data-kb="${x.id}">${esc(x.title)}</button> <small>${esc(KB.STAGES[x.stage])} · ${ago(x.updated)}</small></li>`).join('')}</ul>` : empty('עוד אין פריטים מהמייסד. מוסיפים בלשונית מאגר ידע'))}
    </div>`;
  },
  // ---------- אבחון איתותים ----------
  diag() {
    const a = st.asset || ctx.S.focus, D = worldDiag(a), C = classicGate(), LC = learningChecks();
    const all = ASSETS.map(x => worldDiag(x.id)).filter(x => x.ok);
    const top = D.ok ? D.steps : [];
    return `<div class="cbar"><label>נכס ${assetSel('dgAsset', a)}</label><p class="cnote">האבחון לא משנה שום מנגנון, לא מוריד ספים ולא כופה איתות. הוא מראה למה ההחלטה יצאה כמו שיצאה.</p></div>
    <div class="cgrid">
    ${card('תמונת מצב: כמה נכסים מוכרעים ולמה', table(['נכס', 'הכרעה', 'משקל למוביל', 'סיבה עיקרית'], all.map(x => [esc(x.name), x.fin.decided ? pill(stanceHe(x.fin.lead), 'ok') : pill('נמנע', ''), pc(x.fin.share), esc(x.fin.decided ? (x.why[1] || 'כל השלבים הסכימו') : (x.why[0] || ''))])), { span: 2, sub: 'הכרעה במועצה דורשת 65% מהמשקל לצד אחד' })}
    ${D.ok ? card(`שרשרת ההחלטה: ${esc(D.name)}`, `<ol class="chain">${top.map(s => `<li class="${s.decided ? 'dec' : ''}"><b>${esc(s.name)}</b><span>${s.t.lead === 'neutral' ? 'אין כיוון' : stanceHe(s.t.lead) + ' ' + pc(s.t.share)}</span>${bar(s.t.share, 1, s.t.lead === 'long' ? 'var(--c-ok)' : s.t.lead === 'short' ? 'var(--c-err)' : 'var(--c-mute)')}<small>${esc(s.why)}${s.change ? ' · ' + esc(s.change) : ''}</small></li>`).join('')}</ol>
      <h4>למה ${D.fin.decided ? 'יש הכרעה' : 'אין הכרעה'}</h4><ul class="clist">${D.why.map(w => `<li>${esc(w)}</li>`).join('') || '<li>אין סיבה בולטת</li>'}</ul>`, { span: 2 }) : card('שרשרת ההחלטה', empty(D.why), { span: 2 })}
    ${D.ok ? card('התנגדויות שנשענות על אותה ראיה', D.dups.length ? `<ul class="clist">${D.dups.map(d => `<li><b>${esc(d.famHe)}</b>: ${d.agents.map(r => esc(r.name)).join(', ')} <small>${d.agents.length} קולות ממשפחת ראיות אחת</small></li>`).join('')}</ul><p class="cnote">סימולציה בלבד: ${esc(D.sim.text)}</p>` : empty('אין שתי התנגדויות או יותר מאותה משפחת ראיות')) : ''}
    ${D.ok ? card('עדשות: כיוון, ביטחון ומשקלים', table(['סוכן', 'עמדה', 'ביטחון גולמי', 'אחרי התאמות', 'משקל דיוק', 'משטר', 'כללי זהירות', 'בדיקות'], D.rows.filter(r => r.dir).sort((x, y) => y.conf * y.wNow - x.conf * x.wNow).map(r => [`${esc(r.name)} <small>${esc(r.short)}</small>`, stanceHe(r.stance), r.conf0, r.conf, r.w.toFixed(2), '×' + r.rf.toFixed(2), r.rules.length ? r.rules.map(x => '-' + x.cut).join(' ') : '', r.n])) + `<p class="cnote">${D.rows.filter(r => !r.dir).length} עדשות ניטרליות לא מוצגות</p>`, { span: 2 }) : ''}
    ${card('בדיקות למידה', `<ul class="clist">${LC.map(x => `<li>${pill(x.verdict, x.ok ? 'ok' : 'warn')} <b>${esc(x.title)}</b><br><small>${esc(x.text)}</small></li>`).join('')}</ul>`)}
    ${card('המערכת הקלאסית: שער האיכות והבלימה לפי תוצאות', C.ok ? `<p class="cnote">קריאה בלבד מ-${esc(C.from)}${C.backup ? ', גיבוי' : ''}. ${C.total} איתותים, ${C.closed} אמיתיים שנסגרו. M15: ${C.m15}</p>
      ${table(['נכס', 'טיים-פריים', 'כיוון', 'סגורים', 'R ממוצע', 'מכווץ', 'מצב', 'אחרון'], C.B.slice(0, 14).map(b => [esc(b.asset ? byId(b.asset).name : b.raw), esc(b.tf), b.d > 0 ? 'לונג' : 'שורט', b.n, b.avg.toFixed(2), b.shrunk.toFixed(3), b.blocked ? pill(b.days > 3 ? 'חסום, נעול' : 'חסום', 'err') : b.n >= 8 ? pill('פתוח', 'ok') : pill('מדגם קטן', ''), b.days == null ? 'אין מקור' : `${b.days.toFixed(0)} ימים`]))}
      <h4>האם הציון מנבא תוצאה? רק איתותים שעברו את הסף 68</h4>${table(['ציון', 'סגורים', 'R ממוצע', 'אחוז הצלחה'], C.bands.map(b => [`${b.lo}-${b.hi === 101 ? 100 : b.hi - 1}`, b.n, b.avg == null ? 'אין מקור' : b.avg.toFixed(2), pc(b.wr)]))}
      <ul class="clist">${C.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : empty(C.why), { span: 2 })}
    </div>`;
  },
  // ---------- מחלקות ----------
  depts() {
    const D = I.departments().filter(d => d.agents);
    return `<div class="cgrid">${card('כל המחלקות', deptTable(D), { span: 2, sub: 'לחיצה על שם מחלקה מציגה את הדוח שלה' })}
      ${D.map(d => card(`${d.status.icon} ${esc(d.name)}`, `<p class="cnote">${esc(d.sub)} · ${d.agents} סוכנים · ${esc(d.status.label)}</p>
        <div class="mini"><span>10 דק׳ <b>${d.m10}</b></span><span>שעה <b>${d.m60}</b></span><span>גיוון <b>${d.qual.diversity ?? '—'}</b></span><span>ביקורת <b>${d.qual.critique == null ? '—' : d.qual.critique + '%'}</b></span><span>נבדקו <b>${d.qual.tested == null ? '—' : d.qual.tested + '%'}</b></span></div>
        ${d.hyps.length ? `<ul class="clist">${d.hyps.slice(0, 3).map(h => `<li>${esc(byId(h.asset).name)} ${stanceHe(h.stance)} · עומק ${h.depth} ${h.tested ? pill(h.tested.held ? 'עמדה בבדיקה' : 'נפלה בבדיקה', h.tested.held ? 'ok' : 'err') : pill('לא נבדקה', '')}</li>`).join('')}</ul>` : empty('אין השערה פתוחה')}
        ${d.issues.length ? `<p class="cnote">המפקח: ${esc(d.issues.join(' · '))}</p>` : ''}<button class="cbtn sm" data-report="${d.id}">דוח מלא</button>`)).join('')}</div>`;
  },
  // ---------- שיחות ----------
  conv() {
    const C = I.conversations({ span: st.span, room: st.room, agent: st.agent }), mx = Math.max(1, ...C.rooms.map(r => r.n));
    return `<div class="cbar"><label>טווח <select id="cvSpan">${Object.entries(I.SPANS).map(([k, v]) => `<option value="${k}"${k === st.span ? ' selected' : ''}>${v}</option>`).join('')}</select></label><label>מחלקה ${roomSel('cvRoom', st.room)}</label><label>סוכן ${agentSel('cvAgent', st.agent)}</label>
      <p class="cnote">${C.n} הודעות בטווח${C.from ? ' מאז ' + when(C.from) : ''}. כמות היא מדד פעילות, לא איכות.</p></div>
    <div class="cgrid">
    ${card('מי מדבר עם מי: בין מחלקות', `<canvas id="cmdHeat" width="760" height="640"></canvas>`, { span: 2, sub: 'כהה יותר = יותר שיחות בין שתי המחלקות' })}
    ${card('מחלקות: שיחה, השערות, בדיקות', table(['מחלקה', 'הודעות', '', 'עם כיוון', 'תרחיש נגדי', 'מחקר'], C.rooms.filter(r => r.n || !st.room).map(r => [esc(r.name), r.n, bar(r.n, mx, r.color), r.hyp, r.tested, r.research])))}
    ${card('מחלקות שכמעט לא משתפות', C.isolated.length ? `<ul class="clist">${C.isolated.map(r => `<li><b>${esc(r.name)}</b>: ${pc(r.share)} מהשיחה עם מחלקות אחרות, מתוך ${r.n} הודעות</li>`).join('')}</ul>` : empty('אין מחלקה פעילה שמתחת ל-4% שיחה בין-מחלקתית'))}
    ${card('צמדים', table(['מ', 'אל', 'הודעות'], C.pairs.slice(0, 14).map(p => [esc(I.an(p.a)), esc(I.an(p.b)), p.n])))}
    ${card('נושאים חוזרים', C.topics.length ? `<div class="tags">${C.topics.map(([k, n]) => `<span>${esc(TOPIC_HE[k] || k)} <b>${n}</b></span>`).join('')}</div>` : empty('אין'))}
    ${card('שיחות שהובילו להשערות', C.hyps.length ? table(['מחלקה', 'השערה', 'עומק', 'בדיקה נגדית'], C.hyps.slice(0, 14).map(h => [esc(h.roomName), `${esc(byId(h.asset).name)} ${stanceHe(h.stance)}`, h.depth, h.tested ? (h.tested.held ? pill('עמדה', 'ok') : pill('נפלה', 'err')) : pill('לא נבדקה', '')])) : empty('אין השערה פתוחה בסינון הזה'), { span: 2 })}
    ${card('הודעות אחרונות בסינון', C.recent.length ? `<ul class="clist feed">${C.recent.slice(0, 30).map(m => `<li><small>${ago(m.t)} · ${esc(I.rn(m.room))} · ${esc(I.KIND_HE[m.kind] || m.kind)}</small> <b>${esc(I.an(m.who))}</b>${m.to ? ' ← ' + esc(I.an(m.to)) : ''}: ${esc(m.text.slice(0, 220))}</li>`).join('')}</ul>` : empty('אין הודעות בזיכרון בסינון הזה'), { span: 2 })}
    </div>`;
  },
  // ---------- מאגר ידע ----------
  kb() {
    if (st.kbsel) { const x = KB.itemById(st.kbsel); if (x) return kbItem(x); st.kbsel = null; }
    const L = KB.list({ q: st.kbq, cat: st.kbcat, status: st.kbst, archived: st.kbarch });
    return `<div class="cgrid">${card('הוספת ידע', kbForm(), { sub: 'ידע מהמייסד הוא מקור להשערות, לא אמת שאין לערער עליה. שום פריט לא משנה מנגנון החלטה אוטומטית' })}
      ${card('הפריטים', `<div class="cbar"><input id="kbQ" placeholder="חיפוש" value="${esc(st.kbq)}"><select id="kbCat"><option value="">כל הקטגוריות</option>${KB.CATS.map(c => `<option${c === st.kbcat ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select><select id="kbSt"><option value="">כל הסטטוסים</option>${Object.entries(KB.STATUS).map(([k, v]) => `<option value="${k}"${k === st.kbst ? ' selected' : ''}>${v}</option>`).join('')}</select><label class="chk"><input type="checkbox" id="kbArch"${st.kbarch ? ' checked' : ''}> ארכיון</label></div>
      ${L.length ? `<ul class="kbl">${L.map(x => `<li><button class="lnk" data-kb="${x.id}">${esc(x.title)}</button> ${pill(KB.STATUS[x.status], ST_K[x.status])}<small>${esc(x.cat)} · גרסה ${x.v} · ${esc(KB.STAGES[x.stage])} · ${x.source ? esc(x.source) : 'אין מקור'} · ${ago(x.updated)}</small></li>`).join('')}</ul>` : empty(st.kbarch ? 'הארכיון ריק' : 'אין פריטים. הוסף את הראשון מימין')}`, { cls: 'tall' })}</div>`;
  },
  // ---------- כיסוי אקדמיה ----------
  academy() {
    const C = KB.coverage(), F = C.funnel, steps = [['זמין', F.available], ['משויך', F.assigned], ['נקרא', F.read], ['הובן ונבדק', F.understood], ['יושם במחקר', F.applied], ['אומת', F.validated]];
    return `<p class="cnote">גישה לפריט היא לא למידה. "נקרא" = הוצג או צוטט בשיחה מתועדת. "הובן" = הסוכן ניסח מחדש כלל בדיק. "אומת" = נתמך בראיות במחקר, כולל בדיקה מחוץ למדגם. תוכן שנכנס לאקדמיה לא נחשב אמין רק בגלל זה.</p>
    <div class="cgrid">${card('משפך הידע', `<ol class="funnel">${steps.map(([t, v]) => `<li><span>${t}</span>${bar(v, F.available || 1)}<b>${v}</b></li>`).join('')}</ol><div class="mini"><span>בסתירה <b>${F.conflict}</b></span><span>אין מקור <b>${F.noSrc}</b></span><span>ישן מ-30 יום <b>${F.stale}</b></span></div>`)}
    ${card('לפי מחלקה: ידע מהמייסד', table(['מחלקה', 'משויך', 'נקרא', 'הובן', 'יושם', 'אומת'], C.byRoom.filter(r => r.assigned).map(r => [esc(r.name), r.assigned, r.read, r.understood, r.applied, r.validated])) || empty('אין'))}
    ${card('כל הפריטים', table(['פריט', 'מקור', 'משויך', 'נקרא', 'הובן', 'יושם', 'מצב'], C.all.map(x => [`${pill(x.kind === 'fkb' ? 'מהמייסד' : x.kind === 'academy' ? 'אקדמיה' : 'נלמד מהלוח', x.kind === 'fkb' ? 'info' : '')} ${esc(x.title.slice(0, 90))}`, x.noSrc ? pill('אין מקור', 'warn') : `<small>${esc(x.src)}</small>`, `${x.assigned}${x.assignedUnit ? ' ' + x.assignedUnit : ' מחלקות'}`, x.cites != null ? (x.cites ? `צוטט ${x.cites}` : 'לא') : x.read, x.rule || x.kind === 'fkb' ? x.understood : pill('אין בדיקת הבנה', ''), x.applied, `${x.conflict ? pill('בסתירה', 'err') + ' ' : ''}${esc(x.status)}`])), { span: 2, sub: 'עובדות האקדמיה ופריטים שנלמדו מהלוח מצוטטים בשיחה, אבל אין להם כלל בדיק ולכן אין בדיקת הבנה או אימות' })}</div>`;
  },
  // ---------- מחקר ----------
  research() {
    const S = studies(), run = running(), sel = st.rs ? S.find(s => s.id === st.rs) : null;
    return `<div class="cgrid">${card('בדיקת כלל על הנתונים', `<form data-form="rs" class="cform">${ruleBuilder('rs')}<button class="cbtn">הרץ בדיקה</button></form><p class="cnote">בלי הצצה לעתיד, אירועים חופפים נספרים פעם אחת, השוואה לשיעור הבסיס באותו כיוון ואופק, וחלוקה בזמן 65/35. "נתמך" רק אם גם החלק השני מסכים. התוצאה לא משנה שום מנגנון.</p>`)}
    ${card('רצים עכשיו', run.length ? `<ul class="clist">${run.map(j => `<li><b>${esc(j.title)}</b> ${bar(j.done, j.total)} ${j.done}/${j.total}</li>`).join('')}</ul>` : empty('אין מחקר שרץ'))}
    ${sel ? card(`תוצאה: ${esc(sel.title)}`, studyView(sel), { span: 2 }) : ''}
    ${card('מחקרים שהושלמו', S.length ? table(['כלל', 'מקור', 'אירועים', 'פגיעה', 'בסיס', 'z', 'מסקנה', ''], S.slice(0, 40).map(s => [esc(s.title), s.by === 'kb' ? 'מאגר הידע' : 'המייסד', s.T.n, pc(s.T.p), pc(s.T.p0), s.T.z.toFixed(1), pill(s.v.he, s.v.k === 'supported' ? 'ok' : s.v.k === 'refuted' ? 'err' : s.v.k === 'partial' ? 'warn' : ''), `<button class="lnk" data-rs="${s.id}">פרטים</button>`])) : empty('עוד לא הורץ מחקר'), { span: 2 })}</div>`;
  },
  // ---------- פגישות הנהלה ----------
  meet() {
    const M = meetings(st.mtq), sel = st.mtsel ? M.find(m => m.id === st.mtsel) || meetings().find(m => m.id === st.mtsel) : null;
    return `<div class="cgrid">${card('זימון', `<form data-form="meet" class="cform"><div class="chks"><label class="chk all"><input type="checkbox" name="all"> כל ראשי המחלקות</label>${DEPTS.map(r => `<label class="chk"><input type="checkbox" name="r" value="${r.id}"> ${esc(r.name)} <small>${esc((headOf(r.id) || {}).name || '')}</small></label>`).join('')}</div>
      <input name="topic" placeholder="נושא, למשל זהב או תיקון פיבונאצ׳י. לא חובה"><button class="cbtn">זמן פגישה</button></form><p class="cnote">הדוחות נבנים מיד מנתוני המחלקה. הנציגים הולכים למשרד כשהניווט מאפשר, ואין צורך לחכות להם.</p>`)}
      ${card('פרוטוקולים', `<div class="cbar"><input id="mtQ" placeholder="חיפוש בפרוטוקולים" value="${esc(st.mtq)}"></div>${M.length ? `<ul class="clist mtl">${M.map(m => `<li><button class="lnk" data-mt="${m.id}">${when(m.t)}${m.topic ? ' · ' + esc(m.topic) : ''}</button><small>${m.reports.map(r => esc(r.roomName)).join(', ')}</small></li>`).join('')}</ul>` : empty('אין פגישות')}`)}
      ${sel ? card(`פרוטוקול ${when(sel.t)}${sel.topic ? ' · ' + esc(sel.topic) : ''}`, protocol(sel), { span: 2 }) : ''}</div>`;
  },
  // ---------- בריאות ----------
  health() {
    const H = I.health();
    return `<div class="cgrid">${card('מצב המערכת', `<ul class="hl">${H.items.map(i => `<li class="${i.s}"><i></i><b>${esc(i.k)}</b><span>${esc(i.v)}</span></li>`).join('')}</ul>`)}
      ${card('מקורות נתונים', table(['נכס', 'מקור', 'לייב', 'נרות', 'נר אחרון', 'איכות', 'שגיאה'], H.src.map(s => [esc(s.name), `<small>${esc(s.src)}</small>`, s.live ? pill('כן', 'ok') : pill('לא', 'warn'), s.candles, s.age == null ? 'אין מקור' : `${s.age.toFixed(1)} שע׳`, `${s.dq.score}/100`, s.err ? `<small>${esc(s.err)}</small>` : ''])), { span: 2 })}</div>`;
  },
  // ---------- יומן ביקורת ----------
  audit() {
    const L = I.auditLog(st.aq).slice(0, 200);
    return `<div class="cbar"><input id="auQ" placeholder="חיפוש ביומן" value="${esc(st.aq)}"><p class="cnote">פעולות במשרד, החלטות מועצה, לקחים שהוחלטו ודוחות סבב. קריאה בלבד</p></div>
      ${card(`${L.length} רשומות`, L.length ? `<ul class="clist audit">${L.map(x => `<li><small>${when(x.t)} · ${esc(x.src)}</small> ${esc(x.text)}</li>`).join('')}</ul>` : empty('אין רשומות'))}`;
  },
};
const TOPIC_HE = { stop: 'סטופ', entry: 'כניסה', exit: 'יציאה ויעדים', risk: 'סיכון וגודל', trend: 'מגמה', level: 'רמות', news: 'חדשות ואירועים', short: 'שורט', long: 'לונג', vol: 'תנודתיות', time: 'זמן וסשנים' };
function deptTable(D) {
  const mx = Math.max(10, ...D.map(d => d.m60)), q = v => v == null ? '<small>—</small>' : `<b class="${v >= 60 ? 'tok' : v >= 35 ? 'twarn' : 'terr'}">${v}</b>`;
  return table(['מחלקה', 'מצב', 'פעילות בשעה', '', 'גיוון', 'ביקורת', 'השערות שנבדקו', 'עומק ממוצע', 'לקחים'], D.map(d => [`<button class="lnk" data-report="${d.id}">${esc(d.name)}</button>`, `${d.status.icon} <small>${esc(d.status.label)}</small>`, d.m60, bar(d.m60, mx, d.color), q(d.qual.diversity), d.qual.critique == null ? '—' : d.qual.critique + '%', d.qual.tested == null ? '—' : d.qual.tested + '%', d.qual.depth ?? '—', d.lessons || '']));
}
function ruleBuilder(p, r = {}) {
  const conds = r.conds || [];
  return `<div class="rb"><label>כיוון <select name="dir"><option value="long"${r.dir === 'short' ? '' : ' selected'}>לונג</option><option value="short"${r.dir === 'short' ? ' selected' : ''}>שורט</option></select></label>
    <label>אופק <select name="h">${HORIZONS.map(h => `<option value="${h}"${+r.h === h ? ' selected' : ''}>${h} שעות</option>`).join('')}</select></label><label>נכס ${assetSel(p + 'A', r.asset || 'all', true).replace('<select', '<select name="asset"')}</label>
    ${[0, 1, 2].map(i => `<label>תנאי ${i + 1} <select name="c${i}"><option value="">${i ? 'בלי' : 'בחר תנאי'}</option>${Object.entries(CONDS).map(([k, v]) => `<option value="${k}"${conds[i] === k ? ' selected' : ''}>${esc(v.he)}</option>`).join('')}</select></label>`).join('')}</div>`;
}
const ruleFrom = f => { const d = new FormData(f), conds = [d.get('c0'), d.get('c1'), d.get('c2')].filter(Boolean); return conds.length ? { dir: d.get('dir'), h: +d.get('h'), asset: d.get('asset') || 'all', conds } : null; };
function kbForm(x) {
  return `<form data-form="${x ? 'kbEdit' : 'kbAdd'}" class="cform">${x ? `<input type="hidden" name="id" value="${x.id}">` : ''}
    <input name="title" placeholder="כותרת" value="${esc(x ? x.title : '')}" required><textarea name="content" rows="4" placeholder="התוכן: מה אתה יודע, איך זה נראה בגרף, מתי זה לא עובד">${esc(x ? x.content : '')}</textarea>
    <div class="row"><input name="source" placeholder="מקור: ספר, אדם, ניסיון, קישור" value="${esc(x ? x.source : '')}"><select name="cat"><option value="">סיווג אוטומטי</option>${KB.CATS.map(c => `<option${x && x.cat === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
    <input name="tags" placeholder="תגיות, מופרדות בפסיק" value="${esc(x ? x.tags.join(', ') : '')}">
    <details${x && x.rule ? ' open' : ''}><summary>כלל בדיק, כדי שאפשר יהיה לבדוק ולאמת</summary>${ruleBuilder('kb', x && x.rule || {})}</details>
    <details${x ? ' open' : ''}><summary>מחלקות רלוונטיות</summary><div class="chks">${DEPTS.map(r => `<label class="chk"><input type="checkbox" name="rooms" value="${r.id}"${x && x.rooms.includes(r.id) ? ' checked' : ''}> ${esc(r.name)}</label>`).join('')}</div><small>בלי סימון: לפי הסיווג</small></details>
    <input name="limits" placeholder="מגבלות ידועות" value="${esc(x ? x.limits : '')}">${x ? '<input name="note" placeholder="מה השתנה בגרסה הזו">' : ''}
    ${x ? '' : '<label class="file">תמונה <input type="file" name="img" accept="image/*"></label>'}<button class="cbtn">${x ? 'שמור גרסה חדשה' : 'הוסף למאגר'}</button></form>`;
}
function kbItem(x) {
  const ev = (L, k) => L.length ? `<ul class="clist">${L.map(e => `<li><small>${when(e.t)} · ${esc(e.src)}</small> ${esc(e.text)}</li>`).join('')}</ul>` : empty(k);
  return `<div class="cbar"><button class="cbtn sm ghost" data-kbback="1">→ לכל הפריטים</button>${x.rule && x.status !== 'testing' ? `<button class="cbtn sm" data-kbtest="${x.id}">שלח לבדיקה מחקרית</button>` : ''}<button class="cbtn sm ghost" data-kbarch="${x.id}">${x.archived ? 'שחזר מהארכיון' : 'העבר לארכיון'}</button></div>
  <div class="cgrid">${card(esc(x.title), `<p class="kbmeta">${pill(KB.STATUS[x.status], ST_K[x.status])} ${esc(x.cat)} · גרסה ${x.v} · ${when(x.date)} · ${x.source ? 'מקור: ' + esc(x.source) : pill('אין מקור', 'warn')}</p>
    <p class="kbtext">${esc(x.content)}</p>${x.tags.length ? `<div class="tags">${x.tags.map(t => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
    <p class="cnote">מחלקות: ${x.rooms.map(r => esc(I.rn(r))).join(', ')}${x.agents.length ? ' · סוכנים: ' + x.agents.map(I.an).map(esc).join(', ') : ''}</p>
    ${x.rule ? `<p><b>כלל לבדיקה:</b> ${esc(ruleText(x.rule))}</p>` : '<p class="cnote">אין כלל בדיק. אפשר לקרוא ולדון, לא לאמת</p>'}${x.limits ? `<p><b>מגבלות:</b> ${esc(x.limits)}</p>` : ''}${x.img ? '<p class="cnote">צורפה תמונה. אין ניתוח תמונה אוטומטי: עובדים מהתיאור</p>' : ''}`, { span: 2 })}
  ${card('תהליך', `<ol class="pipe">${KB.STAGES.map((s, i) => `<li class="${i <= x.stage ? 'done' : ''}">${esc(s)}</li>`).join('')}</ol>`)}
  ${card('קריאה והבנה במחלקות', table(['מחלקה', 'נקרא', 'הבנה'], x.rooms.map(r => [esc(I.rn(r)), x.reads[r] ? `${esc(I.an(x.reads[r].by))} · ${ago(x.reads[r].t)}` : 'עוד לא', x.understood[r] ? `<small>${esc(x.understood[r].text)}</small>` : x.rule ? 'עוד לא' : 'אין כלל לבדוק'])))}
  ${card('בדיקות מחקריות', x.tests.length ? `<ul class="clist">${x.tests.map(t => `<li>${pill(t.he, t.v === 'supported' ? 'ok' : t.v === 'refuted' ? 'err' : 'warn')} <small>${when(t.t)} · ${t.n} אירועים</small> ${esc(t.why)} <button class="lnk" data-rs="${t.study}">פרטים</button></li>`).join('')}</ul>` : empty(x.rule ? 'עוד לא נבדק' : 'צריך כלל בדיק כדי לבדוק'))}
  ${card('ביקורת בלתי תלויה', x.critique.length ? `<ul class="clist">${x.critique.map(c => `<li><small>${when(c.t)} · ${esc(I.an(c.by))}</small> ${esc(c.text)}</li>`).join('')}</ul>` : empty('עוד אין'))}
  ${card('ראיות', `<h4>תומכות</h4>${ev(x.sup, 'אין')}<h4>סותרות</h4>${ev(x.con, 'אין')}<form data-form="ev" class="cform row"><input type="hidden" name="id" value="${x.id}"><select name="side"><option value="sup">תומכת</option><option value="con">סותרת</option></select><input name="text" placeholder="ראיה" required><button class="cbtn sm">הוסף</button></form>`)}
  ${card('עריכה: גרסה חדשה', kbForm(x))}
  ${card('גרסאות ויומן', `${x.versions.length ? `<ul class="clist">${x.versions.slice().reverse().map(v => `<li><small>גרסה ${v.v} · ${when(v.t)}</small> ${esc(v.title)}${v.note ? ' · ' + esc(v.note) : ''}</li>`).join('')}</ul>` : empty('זו הגרסה הראשונה')}<h4>יומן</h4><ul class="clist">${x.log.slice().reverse().map(l => `<li><small>${when(l.t)}</small> ${esc(l.text)}</li>`).join('')}</ul>`)}</div>`;
}
function studyView(s) {
  return `<div class="mini"><span>אירועים <b>${s.T.n}</b></span><span>פגיעה <b>${pc(s.T.p)}</b></span><span>בסיס <b>${pc(s.T.p0)}</b></span><span>z <b>${s.T.z.toFixed(2)}</b></span><span>תנועה ממוצעת <b>${s.T.avgAtr == null ? 'אין מקור' : s.T.avgAtr.toFixed(2) + ' ATR'}</b></span></div>
    <p>${pill(s.v.he, s.v.k === 'supported' ? 'ok' : s.v.k === 'refuted' ? 'err' : s.v.k === 'partial' ? 'warn' : '')} ${esc(s.v.why)}</p>
    ${table(['חלק', 'אירועים', 'פגיעה', 'בסיס', 'יתרון'], [['בדיקה 65%', s.T.tr.n, pc(s.T.tr.p), pc(s.T.tr.p0), s.T.tr.edge == null ? 'אין מקור' : (s.T.tr.edge * 100).toFixed(1) + ' נק׳'], ['מחוץ למדגם 35%', s.T.te.n, pc(s.T.te.p), pc(s.T.te.p0), s.T.te.edge == null ? 'אין מקור' : (s.T.te.edge * 100).toFixed(1) + ' נק׳']])}
    ${table(['נכס', 'אירועים', 'פגיעה', 'בסיס', 'מקור'], s.per.map(p => p.skip ? [esc(p.name), '—', '—', '—', `${pill(p.skip, 'warn')} <small>${esc(p.src)}</small>`] : [esc(p.name), p.n, pc(p.p), pc(p.p0), `<small>${esc(p.src)}</small>`]))}
    <h4>מגבלות</h4><ul class="clist">${s.limits.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`;
}
function protocol(m) {
  const sec = (t, L) => L && L.length ? `<h5>${t}</h5><ul>${L.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
  return `<p class="cnote">${esc(m.summary.line)}${m.walk.some(w => w.ok) ? ` · ${m.walk.filter(w => w.ok).length} נציגים יצאו למשרד` : ' · הנציגים לא יצאו: הדוחות מבוססים על הנתונים'}</p>
    ${m.summary.decide.length ? `<div class="decide"><b>להחלטה שלך</b><ul>${m.summary.decide.map(d => `<li>${esc(d)}</li>`).join('')}</ul></div>` : ''}
    ${m.summary.shared.length ? `<p><b>משותף לכמה מחלקות:</b> ${esc(m.summary.shared.join(' · '))}</p>` : ''}
    <div class="reports">${m.reports.map(r => `<article><header><b>${esc(r.roomName)}</b><small>${esc(r.headName)} · ${esc(r.role)}</small></header>
      <p>${esc(r.status)}</p>${r.topic ? `<p class="topic">${esc(r.topic)}</p>` : ''}${sec('עבודה שנעשתה', [r.work])}${sec('ממצאים', r.findings)}${sec('ראיות', r.evidence)}${sec('טעויות וכללי זהירות', r.mistakes)}${sec('ידע חדש שנבדק', r.knowledge)}${sec('מחקר פתוח', r.research)}${sec('מגבלות', r.limits)}${sec('דורש החלטה', r.decide)}${sec('הצעות למחקר', r.suggest)}</article>`).join('')}</div>
    <form data-form="mnote" class="cform"><input type="hidden" name="id" value="${m.id}"><textarea name="text" rows="2" placeholder="הערות לפרוטוקול">${esc(m.notes || '')}</textarea><button class="cbtn sm">שמור הערה</button></form>`;
}
function reportView(id) {
  return { id: 'tmp', t: Date.now(), topic: '', reports: [report(id)].filter(Boolean), walk: [], summary: { line: 'דוח מחלקה מנתוני השעה האחרונה. לא נשמר כפרוטוקול', decide: [], shared: [] } };
}

// ---------- אירועים ----------
function onClick(e) {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.diag) { st.asset = d.diag; show('diag'); }
  else if (d.kb) { st.kbsel = d.kb; show('kb'); }
  else if (d.kbback) { st.kbsel = null; render(); }
  else if (d.kbtest) { const id = KB.test(d.kbtest); toast(id ? 'נשלח למחקר. ההתקדמות בלשונית מחקר' : 'אין כלל בדיק'); render(); }
  else if (d.kbarch) { const x = KB.itemById(d.kbarch); KB.archive(d.kbarch, !x.archived).then(r => { toast(r ? (r.archived ? 'הועבר לארכיון. אפשר לשחזר' : 'שוחזר') : 'השמירה לארכיון נכשלה, הפריט לא הוסר'); if (r && r.archived) st.kbsel = null; render(); }); }
  else if (d.rs) { st.rs = d.rs; show('research'); }
  else if (d.mt) { st.mtsel = d.mt; render(); }
  else if (d.report) { const m = reportView(d.report); if (!m.reports.length) return; const body = root.querySelector('#cmdBody'); t0 = Date.now() + 6e4; body.innerHTML = `<div class="cbar"><button class="cbtn sm ghost" data-back="${cur}">→ חזרה</button></div>` + card(`דוח: ${esc(m.reports[0].roomName)}`, protocol(m).replace(/<form[\s\S]*<\/form>/, ''), { span: 2 }); body.scrollTop = 0; }
  else if (d.back) show(d.back);
}
function onChange(e) {
  const t = e.target, id = t.id;
  if (id === 'dgAsset') { st.asset = t.value; render(); }
  else if (id === 'cvSpan') { st.span = t.value; render(); } else if (id === 'cvRoom') { st.room = t.value; render(); } else if (id === 'cvAgent') { st.agent = t.value; render(); }
  else if (id === 'kbCat') { st.kbcat = t.value; render(); } else if (id === 'kbSt') { st.kbst = t.value; render(); } else if (id === 'kbArch') { st.kbarch = t.checked; render(); }
  else if (id === 'kbQ') { st.kbq = t.value; render(); } else if (id === 'mtQ') { st.mtq = t.value; render(); } else if (id === 'auQ') { st.aq = t.value; render(); }
  else if (t.name === 'all') t.form.querySelectorAll('input[name=r]').forEach(x => x.checked = t.checked);
}
async function onSubmit(f) {
  const k = f.dataset.form, d = new FormData(f);
  if (k === 'kbAdd' || k === 'kbEdit') {
    const rule = ruleFrom(f), rooms = d.getAll('rooms'), o = { title: d.get('title'), content: d.get('content'), source: d.get('source'), cat: d.get('cat'), tags: String(d.get('tags') || '').split(',').map(s => s.trim()).filter(Boolean), limits: d.get('limits') || '', rule: rule && validRule(rule) ? rule : null };
    if (k === 'kbAdd') { const x = KB.add({ ...o, rooms: rooms.length ? rooms : null }); if (!x) return toast('צריך כותרת או תוכן'); const img = d.get('img'); if (img && img.size) { try { await KB.attachImage(x.id, img); } catch (e) { toast('התמונה לא נשמרה: ' + e.message); } } st.kbsel = x.id; toast('נוסף למאגר והופץ למחלקות'); }
    else { if (rooms.length) o.rooms = rooms; KB.edit(d.get('id'), o, d.get('note') || ''); toast('נשמרה גרסה חדשה. הגרסה הקודמת נשמרה'); }
    render();
  } else if (k === 'ev') { KB.addEvidence(d.get('id'), d.get('side'), d.get('text')); render(); }
  else if (k === 'rs') { const r = ruleFrom(f); if (!r) return toast('בחר לפחות תנאי אחד'); const id = startResearch(r, 'founder'); if (id) { I.audit('research', 'מחקר חדש: ' + ruleText(r), id); st.rs = null; toast('המחקר רץ, נכס אחד בכל צעד'); render(); } }
  else if (k === 'meet') { const rooms = d.get('all') ? 'all' : d.getAll('r'); if (rooms !== 'all' && !rooms.length) return toast('בחר מחלקה אחת לפחות'); const m = convene(rooms, String(d.get('topic') || '').trim()); if (m) { st.mtsel = m.id; toast(`${m.reports.length} דוחות מוכנים`); render(); } }
  else if (k === 'mnote') { noteMeeting(d.get('id'), d.get('text')); toast('ההערה נשמרה'); }
}
const toast = t => ctx.toast ? ctx.toast(t) : console.log(t);

// ---------- ציורים בתוך הלשוניות ----------
function drawHeat() {
  const c = root.querySelector('#cmdHeat'); if (!c) return; const x = c.getContext('2d'), w = c.width, h = c.height, C = I.conversations({ span: st.span, room: st.room, agent: st.agent });
  const R = ROOMS.filter(r => r.id !== 'lobby'), n = R.length, lab = 150, cell = Math.min((w - lab - 10) / n, (h - lab - 10) / n), M = {}; let mx = 1;
  for (const k of C.cross) { M[k.a + '|' + k.b] = M[k.b + '|' + k.a] = k.n; mx = Math.max(mx, k.n); }
  x.clearRect(0, 0, w, h); x.font = '600 13px Heebo, Arial'; x.direction = 'rtl';
  R.forEach((r, i) => { x.fillStyle = '#18232D'; x.textAlign = 'right'; x.fillText(r.name, w - 6, lab + i * cell + cell * 0.62); x.save(); x.translate(w - lab - i * cell - cell * 0.4, lab - 6); x.rotate(-Math.PI / 3); x.textAlign = 'left'; x.fillText(r.name, 0, 0); x.restore(); });
  R.forEach((a, i) => R.forEach((b, j) => { const v = i === j ? C.rooms.find(r => r.id === a.id).n : M[a.id + '|' + b.id] || 0, X = w - lab - (j + 1) * cell, Y = lab + i * cell;
    x.fillStyle = i === j ? '#EEF2F5' : v ? `rgba(36,70,94,${0.12 + 0.88 * v / mx})` : '#F7F8FA'; x.fillRect(X + 1, Y + 1, cell - 2, cell - 2);
    if (v) { x.fillStyle = i === j ? '#52616C' : v / mx > 0.5 ? '#fff' : '#18232D'; x.textAlign = 'center'; x.font = `${i === j ? 500 : 700} 12px Heebo, Arial`; x.fillText(v, X + cell / 2, Y + cell * 0.62); } }));
  x.textAlign = 'right'; x.fillStyle = '#8A96A0'; x.font = '12px Heebo, Arial'; x.fillText('באלכסון: כל ההודעות בחדר. מחוץ לאלכסון: שיחות בין שתי המחלקות', w - 6, h - 6);
}
function drawMap() {
  const c = root.querySelector('#cmdMap'); if (!c) return; const x = c.getContext('2d'), w = c.width, h = c.height, D = I.departments(), A = I.activity();
  const X0 = -37, X1 = 45, Z0 = -39, Z1 = 45, sx = w / (X1 - X0), sz = h / (Z1 - Z0), M = (px, pz) => [w - (px - X0) * sx, (pz - Z0) * sz];
  x.fillStyle = '#F4F5F7'; x.fillRect(0, 0, w, h); x.strokeStyle = '#DDE3E8'; x.strokeRect(0.5, 0.5, w - 1, h - 1);
  for (const r of ROOMS) { const d = D.find(q => q.id === r.id), [a, b] = M(r.x2, r.z1), [a2, b2] = M(r.x1, r.z2), ht = d ? d.heat : 0;
    x.fillStyle = `rgba(36,70,94,${0.06 + ht * 0.6})`; x.fillRect(a, b, a2 - a, b2 - b); x.strokeStyle = r.color; x.lineWidth = 2; x.strokeRect(a, b, a2 - a, b2 - b);
    x.fillStyle = ht > 0.5 ? '#fff' : '#18232D'; x.font = '700 12px Heebo, Arial'; x.textAlign = 'center'; x.direction = 'rtl'; x.fillText(r.name, (a + a2) / 2, (b + b2) / 2); if (d) { x.font = '11px Heebo, Arial'; x.fillText(`${d.status.icon} ${d.m10}`, (a + a2) / 2, (b + b2) / 2 + 15); } }
  { const [a, b] = M(45, 31), [a2, b2] = M(31, 45); x.fillStyle = 'rgba(182,154,101,.25)'; x.fillRect(a, b, a2 - a, b2 - b); x.strokeStyle = '#B69A65'; x.strokeRect(a, b, a2 - a, b2 - b); x.fillStyle = '#66503E'; x.font = '700 12px Heebo, Arial'; x.fillText('משרד המייסד', (a + a2) / 2, (b + b2) / 2); }
  for (const r of (ctx.walkers ? ctx.walkers() : [])) { const p = r.person.position, [a, b] = M(p.x, p.z); x.fillStyle = r.ag.color; x.beginPath(); x.arc(a, b, 5, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.stroke(); }
  x.fillStyle = '#52616C'; x.textAlign = 'right'; x.font = '12px Heebo, Arial'; x.fillText(`${A.moving.length} בתנועה · ${A.active.length + A.research.length} פעילים`, w - 8, h - 8);
}
