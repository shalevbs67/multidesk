// חלונות נוספים: צ׳אט פרטי עם סוכן, הזרקת שאלה, דוח סבב, סיכום לפי בקשה, עמדה רוחבית, חיפוש,
// כרטיס סוכן, שיחות חיות עם מסננים, לוח המודעות לסוכנים ועזרה לפי נושאים. מתווספים למחלקה UI.
import { UI, KIND, esc } from './ui.js';
import { AGENTS, agentById, agentsIn, stanceHe, G, consensus } from './agents.js';
import { ASSETS, byId, market } from './data.js';
import { ROOMS, roomById } from './scene.js';
import { feed } from './talk.js';
import { think, weightNow } from './mind.js';
import { answer } from './chat.js';
import { status, heat, roundReport, rounds, closeRound, summarize, FOCUS, councilLog, state as CST, diversity } from './council.js';
import { notes, addNote, archiveNote, updateNote, NOTE_TYPES, putImage, getImage, shrinkImage, learned, learn, FACTS } from './knowledge.js';
import { agentName } from './debate.js';
import { hypotheses, allHypotheses, changes } from './hypo.js';
import { classic, stats as cStats, openSignals, CLASSIC_ID } from './classic.js';
import { hasBook, bookSummary } from './live.js';
import { lsSet, archAppend } from './store.js';

const $ = s => document.querySelector(s);
const stCls = s => s === 'long' ? 'long' : s === 'short' ? 'short' : 'neu';
const tm = t => new Date(t).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' });
const roomOpts = (cur, all = true) => (all ? `<option value="all"${cur === 'all' ? ' selected' : ''}>כל המתחם</option>` : '') + ROOMS.filter(r => agentsIn(r.id).length >= 2).map(r => `<option value="${r.id}"${r.id === cur ? ' selected' : ''}>${r.name}</option>`).join('');
const who = id => id === 'you' ? { name: 'אתה', color: '#ffffff', short: 'הוראה או שאלה' } : agentById(id);
// החדר שבו הכי מדברים עכשיו על נכס (לקפיצה לנקודה חמה)
export function hotspot(asset, mins = 10) {
  const t0 = Date.now() - mins * 6e4, c = {}; for (let i = feed.length - 1; i >= 0 && feed[i].t > t0; i--) { const m = feed[i]; if (m.asset === asset) c[m.room] = (c[m.room] || 0) + 1 + (m.kind === 'critique' ? 1 : 0); }
  return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, n }));
}

// היסטוריית הצ׳אט הפרטי: עד 80 הודעות לכל סוכן. הישנות עוברות לארכיון (mdw.chat.archive), לא נמחקות
const CK = 'mdw.chat';
const chatAll = () => { try { return JSON.parse(localStorage.getItem(CK)) || {}; } catch (e) { return {}; } };
function chatPush(id, m) {
  const all = chatAll(), L = all[id] = all[id] || []; L.push(m);
  if (L.length > 80) { const old = L.splice(0, L.length - 80); archAppend(CK, old.map(x => ({ ...x, agent: id }))); }
  lsSet(CK, JSON.stringify(all));
}

Object.assign(UI.prototype, {
  // ---------- כרטיס סוכן קטן, ליד הלחיצה ----------
  card(id, x, y) {
    const ag = agentById(id), el = $('#card'); if (!ag || !el) return this.agent(id);
    const T = think(id, this.S.focus), st = status(ag.room), r = roomById(ag.room);
    el.style.setProperty('--c', ag.color);
    el.innerHTML = `<button class="x" aria-label="סגור">✕</button><div class="ag-head"><div class="av">${ag.name[0]}</div><div><b>${ag.name}</b><p>${esc(ag.role)} · ${r.name} ${st.icon}</p></div></div>
      <p class="d">${esc(ag.desc)}</p>
      ${T ? `<div class="stance ${stCls(T.v.stance)}"><span>${byId(this.S.focus).name}: ${stanceHe(T.v.stance)} · ${T.conf}%</span><small>${esc(T.v.headline)}</small></div><p class="muted">${esc(T.rep.text)} · משקל ×${weightNow(id, this.S.focus).toFixed(2)}</p>` : '<p class="muted">אין עדיין נתונים</p>'}
      <div class="row"><button class="b sm" data-a="pc">💻 המחשב</button><button class="b sm" data-a="chat">💬 צ׳אט פרטי</button><button class="b sm" data-a="room">🗣️ דיון בחדר</button><button class="b sm" data-a="go">📍 לך אליו</button></div>`;
    el.hidden = false;
    const W2 = innerWidth, H2 = innerHeight, cw = Math.min(330, W2 - 20); el.style.width = cw + 'px';
    const left = x == null ? (W2 - cw) / 2 : Math.max(10, Math.min(W2 - cw - 10, x - cw / 2)), top = y == null ? H2 * 0.25 : Math.max(70, Math.min(H2 - 330, y + 20));
    el.style.left = left + 'px'; el.style.top = top + 'px';
    el.querySelector('.x').onclick = () => el.hidden = true;
    el.querySelectorAll('[data-a]').forEach(b => b.onclick = () => { el.hidden = true; const a = b.dataset.a; if (a === 'pc') this.agent(id); else if (a === 'chat') this.chat(id); else if (a === 'room') this.startDebate(this.S.focus, agentsIn(ag.room).map(x => x.id)); else this.h.gotoAgent(id); });
  },

  // ---------- צ׳אט פרטי 1:1 ----------
  chat(id, assetId) {
    id = typeof id === 'string' ? id : (this.lastChat || 'scanner'); this.lastChat = id;
    const ag = agentById(id), S = this.S; assetId = assetId || S.focus;
    const Q = ['מה דעתך עכשיו?', 'למה?', 'מה יבטל את זה?', 'איפה הסטופ והיעדים?', 'מה ההיסטוריה אומרת?', 'מה אם יורד 2%?', 'כמה לוטים לסכן 1%?'];
    this.open(`צ׳אט פרטי · ${ag.name}`, `
      <div class="row">${this.agentSel('chAg', id)}${this.assetSel('chAs', assetId)}</div>
      <p class="muted">${ag.name} ${G(ag, 'בודק', 'בודקת')} נתונים, דיוק בעבר, זיכרון ומה שנלמד מהלוח לפני כל תשובה. מנוע חוקים, לא בינה מלאכותית.</p>
      <div class="feed chatlog" id="chLog"></div>
      <div class="qs">${Q.map(q => `<button class="chip">${q}</button>`).join('')}</div>
      <div class="row"><input id="chT" placeholder="כתוב שאלה, תרחיש או הוראה"><button class="b big" id="chGo">שלח</button></div>
      <div class="row"><button class="b" id="chRoom">📤 שלח את המסקנה האחרונה לחדר ${G(ag, 'שלו', 'שלה')}</button><button class="b" id="chOrder">📣 שלח את מה שכתבתי כהוראה לחדר</button></div>`, 'chat');
    const draw = () => { const L = chatAll()[id] || []; $('#chLog').innerHTML = L.slice(-40).map(m => m.me ? `<div class="msg me" style="--c:#9d7bff"><div class="who"><b>אתה</b><small>${tm(m.t)}</small></div><p>${esc(m.text)}</p></div>` : `<div class="msg" style="--c:${ag.color}"><div class="who"><b>${ag.name}</b><small>${tm(m.t)}${m.asset ? ' · ' + byId(m.asset).name : ''}</small></div>${m.checks ? `<ul class="checks">${m.checks.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}<p>${esc(m.text)}</p></div>`).join('') || `<p class="muted">עוד לא דיברתם. שאל משהו או בחר שאלה מוכנה.</p>`; const f = $('#chLog'); f.scrollTop = f.scrollHeight; };
    const ask = q => { q = q.trim(); if (!q) return; const as = $('#chAs').value; chatPush(id, { me: 1, text: q, t: Date.now() }); const x = answer(id, as, q); chatPush(id, { text: x.text, checks: x.checks, line: x.line, asset: x.asset, t: Date.now() }); $('#chT').value = ''; draw(); };
    draw();
    $('#chGo').onclick = () => ask($('#chT').value); $('#chT').onkeydown = e => { if (e.key === 'Enter') ask($('#chT').value); };
    this.body.querySelectorAll('.qs .chip').forEach(b => b.onclick = () => ask(b.textContent));
    $('#chAg').onchange = () => this.chat($('#chAg').value, $('#chAs').value);
    $('#chRoom').onclick = () => { const L = (chatAll()[id] || []).filter(m => !m.me), m = L[L.length - 1]; if (!m) return this.toast('אין עדיין מסקנה לשלוח'); this.h.inject(ag.room, `מסקנה מהשיחה שלי עם ${ag.name}: ${m.line || m.text}`, m.asset || $('#chAs').value, { order: false }); this.toast(`נשלח ל${roomById(ag.room).name}`); };
    $('#chOrder').onclick = () => { const t = $('#chT').value.trim(); if (!t) return this.toast('כתוב קודם את ההוראה'); this.h.inject(ag.room, t, $('#chAs').value, { order: true }); chatPush(id, { me: 1, text: '📣 ' + t, t: Date.now() }); $('#chT').value = ''; draw(); this.toast(`ההוראה נשלחה ל${roomById(ag.room).name}`); };
  },

  // ---------- הזרקת שאלה או תרחיש ----------
  inject(o = {}) {
    const S = this.S, r = typeof o.room === 'string' ? o.room : ((this.h.curRoom && this.h.curRoom()) || 'all');
    this.open('הזרקת שאלה או תרחיש', `
      <p>השאלה נכנסת לשיחה כמו הודעה שלך. הסוכנים המתאימים בחדר עונים מהנתונים, ומסכמים אם יש ביניהם הסכמה.</p>
      <div class="row"><span>לאן</span><select id="ijR">${roomOpts(agentsIn(r).length >= 2 ? r : 'all')}</select><span>נכס</span>${this.assetSel('ijA', S.focus)}</div>
      <div class="row"><textarea id="ijT" rows="3" placeholder="למשל: מה אם זהב יורד 2% עד הערב? או: האם 3,760 תחזיק?"></textarea></div>
      <div class="qs">${['מה אם יורד 2%?', 'מה אם עולה 1.5%?', 'מה הסיכון הכי גדול עכשיו?', 'איפה הסטופ ההגיוני?', 'מה ההיסטוריה אומרת על מצב כזה?'].map(q => `<button class="chip">${q}</button>`).join('')}</div>
      <div class="row"><button class="b big" id="ijGo">הזרק</button><label><input type="checkbox" id="ijO"> זו הוראה, לא שאלה</label></div>`);
    this.body.querySelectorAll('.qs .chip').forEach(b => b.onclick = () => { $('#ijT').value = b.textContent; });
    $('#ijGo').onclick = () => { const t = $('#ijT').value.trim(); if (!t) return; const to = $('#ijR').value; this.h.inject(to, t, $('#ijA').value, { order: $('#ijO').checked }); this.feed({ room: to === 'all' ? '' : to }); };
  },

  // ---------- דוח סוף סבב ----------
  report() {
    const r = roundReport(), P = rounds();
    const asl = r.assets.map(a => `<tr><th>${a.name}</th><td>${a.c.label}</td><td>${a.c.L}/${a.c.N}/${a.c.S}</td><td>${hotspot(a.id)[0] ? `<button class="b sm" data-go="${hotspot(a.id)[0].id}">${roomById(hotspot(a.id)[0].id).name}</button>` : '—'}</td></tr>`).join('');
    this.open(`דוח סבב ${r.n}`, `
      <p class="muted">מ-${tm(r.since)} עד עכשיו. סבב נסגר אוטומטית כל 10 דקות ונשמר בהיסטוריה.</p>
      <div class="cards">
        <div class="card"><h4>פעילות</h4><p>${r.msgs} הודעות · ${r.lessons} לקחים · ${r.council.length} כינוסי מועצה · ${r.sup.length} ביקורי מפקח${r.users ? ` · ${r.users} שאלות שלך` : ''}</p></div>
        <div class="card"><h4>החדרים הפעילים</h4>${r.rooms.length ? `<ul>${r.rooms.slice(0, 5).map(x => `<li>${x.name}: ${x.n} הודעות${x.crit ? `, ${x.crit} ביקורות` : ''}${x.reinf ? `, ${x.reinf} חיזוקים` : ''}</li>`).join('')}</ul>` : '<p class="muted">עוד אין הודעות בסבב</p>'}</div>
        <div class="card"><h4>מה צריך ממך</h4><p>${r.pending ? `${r.pending} לקחים מחכים לאישור בחדר הזיכרון` : 'אין לקחים ממתינים'}</p></div>
        ${r.council.length ? `<div class="card"><h4>החלטות המועצה</h4><ul>${r.council.map(x => `<li>${byId(x.asset).name}: ${esc(x.res)}</li>`).join('')}</ul></div>` : ''}
      </div>
      <h4 class="sec">עמדה לכל נכס, ספירת לונג/ניטרלי/שורט, ונקודה חמה</h4><table class="cmp"><tbody>${asl || '<tr><td class="muted">אין נתונים</td></tr>'}</tbody></table>
      <div class="row"><button class="b" id="rpClose">סגור סבב עכשיו ושמור</button></div>
      <h4 class="sec">סבבים קודמים</h4>${P.length ? `<ul class="log">${P.slice(0, 12).map(x => `<li><time>${tm(x.until)}</time>סבב ${x.n}: ${x.msgs} הודעות${x.council ? `, ${x.council} מועצות` : ''}${x.lessons ? `, ${x.lessons} לקחים` : ''}. ${x.assets.filter(a => /חלוק/.test(a.label)).map(a => byId(a.id).name).join(', ') ? 'חלוקים: ' + x.assets.filter(a => /חלוק/.test(a.label)).map(a => byId(a.id).name).join(', ') : ''}</li>`).join('')}</ul>` : '<p class="muted">עוד לא נסגר סבב</p>'}`, 'wide');
    this.body.querySelectorAll('[data-go]').forEach(b => b.onclick = () => this.h.goto(b.dataset.go));
    $('#rpClose').onclick = () => { closeRound(); this.report(); };
  },

  // ---------- סיכום לפי בקשה ----------
  summary(o = {}) {
    const f = typeof o === 'string' ? o : o.focus;
    this.open('סיכום לפי בקשה', `
      <div class="qs">${Object.entries(FOCUS).map(([k, v]) => `<button class="chip${k === f ? ' on' : ''}" data-f="${k}">${v}</button>`).join('')}</div>
      <div class="row"><input id="smT" placeholder="בקשה חופשית: למשל ׳מחלוקת על ביטקוין׳ או ׳מה קרה בחדר הסיכונים׳"><select id="smM"><option value="10">10 דקות</option><option value="20" selected>20 דקות</option><option value="60">שעה</option></select><button class="b" id="smGo">סכם</button></div>
      <div id="smOut" class="sumout"></div>`);
    const run = (fc, q) => { const L = summarize(fc, q, +$('#smM').value); $('#smOut').innerHTML = `<h4>${esc(L[0])}</h4><ul class="facts">${L.slice(1).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`; };
    this.body.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { this.body.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', x === b)); run(b.dataset.f, ''); });
    $('#smGo').onclick = () => run(null, $('#smT').value.trim()); $('#smT').onkeydown = e => { if (e.key === 'Enter') run(null, $('#smT').value.trim()); };
    run(f || 'now', '');
  },

  // ---------- עמדה רוחבית: הסכמה ומחלוקת לכל נכס, עם קפיצה לנקודות חמות ----------
  consensus() {
    const rows = ASSETS.map(a => { const ok = market[a.id] && market[a.id].rep1h, c = ok ? consensus(a.id) : null, hs = ok ? hotspot(a.id).slice(0, 2) : [];
      return `<div class="cons ${c && c.split >= 0.5 ? 'split' : ''}" style="--c:${a.color}"><b>${a.name}</b>${c && c.n ? `<span class="bar"><i class="l" style="width:${c.L / c.n * 100}%"></i><i class="n" style="width:${c.N / c.n * 100}%"></i><i class="s" style="width:${c.S / c.n * 100}%"></i></span><small>${c.split >= 0.5 ? '⚡ ' : ''}${c.label} · ${c.L}/${c.N}/${c.S}</small>` : '<small class="muted">אין מקור</small>'}
        <span class="go">${hs.map(h => `<button class="b sm" data-go="${h.id}" data-as="${a.id}">${roomById(h.id).name}</button>`).join('') || (c ? '<small class="muted">אין דיון עכשיו</small>' : '')}<button class="b sm" data-feed="${a.id}">שיחות</button></span></div>`; }).join('');
    this.open('עמדה רוחבית: הסכמה ומחלוקת', `<p>כל העדשות שקוראות מחיר, משוקללות לפי הדיוק שלהן. ⚡ = מחלוקת. הכפתורים קופצים לחדר שבו הכי מדברים עכשיו על הנכס.</p>${rows}
      <p class="muted">זו הערכה של מנוע חוקים, לא הסתברות סטטיסטית.</p>`, 'wide');
    this.body.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { this.h.setFocus(b.dataset.as); this.h.goto(b.dataset.go); });
    this.body.querySelectorAll('[data-feed]').forEach(b => b.onclick = () => this.feed({ asset: b.dataset.feed }));
  },

  // ---------- שיחות חיות עם מסננים רחבים ----------
  feed(o = {}) {
    this.h.feedSeen && this.h.feedSeen();
    const K = [['', 'כל הסוגים'], ['reinforce', 'חיזוק'], ['critique', 'ביקורת'], ['conclude', 'מסקנה'], ['lesson', 'לקח'], ['synth', 'סיכום משוקלל'], ['split', 'פיצול חקירה'], ['torch', 'העברת לפיד'], ['caution', 'כלל זהירות'], ['council', 'מועצה'], ['supervise', 'מפקח'], ['user', 'שאלות שלך'], ['answer', 'תשובות'], ['investigate', 'פריט מהלוח'], ['learned', 'נלמד מהלוח']];
    this.open('שיחות חיות', `
      <div class="filters">
        <select id="fRoom"><option value="">כל החדרים</option>${ROOMS.filter(r => agentsIn(r.id).length).map(r => `<option value="${r.id}"${r.id === o.room ? ' selected' : ''}>${r.name}</option>`).join('')}</select>
        <select id="fAsset"><option value="">כל הנכסים</option>${ASSETS.map(a => `<option value="${a.id}"${a.id === o.asset ? ' selected' : ''}>${a.name}</option>`).join('')}</select>
        <select id="fAg"><option value="">כל הסוכנים</option>${AGENTS.map(a => `<option value="${a.id}"${a.id === o.agent ? ' selected' : ''}>${a.name} · ${a.short}</option>`).join('')}</select>
        <select id="fKind">${K.map(([k, v]) => `<option value="${k}"${(o.kinds && o.kinds[0] === k) || o.kind === k ? ' selected' : ''}>${v}</option>`).join('')}</select>
        <label>ביטחון מ-<input type="range" id="fConf" min="0" max="90" step="10" value="0"><b id="fConfV">0</b>%</label>
        <label>נתונים מ-<input type="range" id="fDq" min="0" max="90" step="10" value="0"><b id="fDqV">0</b></label>
        <button class="b sm" id="fClr">נקה</button>
      </div>
      <p class="muted" id="fN"></p><div class="feedlist" id="fList"></div>`, 'wide');
    const draw = () => {
      const R = $('#fRoom').value, A = $('#fAsset').value, G2 = $('#fAg').value, Kd = $('#fKind').value, C = +$('#fConf').value, Q = +$('#fDq').value;
      $('#fConfV').textContent = C; $('#fDqV').textContent = Q;
      const L = feed.filter(m => (!R || m.room === R) && (!A || m.asset === A) && (!G2 || m.who === G2 || m.to === G2) && (!Kd || m.kind === Kd || (Kd === 'reinforce' && m.reinf) || (Kd === 'conclude' && m.kind === 'lesson')) && (!C || (m.conf || 0) >= C) && (!Q || (m.dq != null && m.dq >= Q)));
      $('#fN').textContent = `${L.length} הודעות מתוך ${feed.length}`;
      $('#fList').innerHTML = L.slice(-90).reverse().map(m => { const g = who(m.who); if (!g) return ''; return `<div class="m${m.who === 'you' ? ' me' : ''}" style="--c:${m.kind === 'lesson' ? '#ffc23d' : g.color}"><b>${g.name}</b><small>${g.short} · ${(roomById(m.room) || {}).name}${m.asset ? ' · ' + byId(m.asset).name : ''}${m.to ? ' → ' + (m.to === 'you' ? 'אליך' : agentName(m.to)) : ''} · ${tm(m.t)}${KIND[m.kind] ? ' · ' + KIND[m.kind] : ''}</small>${m.reinf ? '<span class="pill long">＋ חיזוק</span>' : ''}${m.conf ? `<span class="pill ${stCls(m.stance)}">${m.stance ? stanceHe(m.stance) + ' ' : ''}${m.conf}%</span>` : ''}${m.dq != null ? `<span class="pill dq ${m.dq >= 85 ? 'hi' : m.dq >= 65 ? 'mid' : 'lo'}">נתונים ${m.dq}</span>` : ''}<div>${esc(m.text)}</div></div>`; }).join('') || '<p class="muted">אין הודעות שמתאימות למסנן. נסה להרחיב, או חכה כמה שניות.</p>';
    };
    draw(); this.live = { go: draw, every: 2000, t: 0 };
    this.body.querySelectorAll('.filters select, .filters input').forEach(x => x.oninput = draw);
    $('#fClr').onclick = () => { this.body.querySelectorAll('.filters select').forEach(x => x.value = ''); $('#fConf').value = 0; $('#fDq').value = 0; draw(); };
  },

  // ---------- חיפוש: סוכנים, חדרים, נכסים ולוחות ----------
  search(q = '') {
    this.open('חיפוש במתחם', `<div class="row"><input id="sQ" placeholder="שם, תפקיד, התמחות, חדר, נכס או לוח" value="${esc(q)}" autocomplete="off"></div><div id="sRes" class="sres"></div>`);
    const W = this.h.W, items = [
      ...AGENTS.map(a => ({ k: 'agent', id: a.id, t: `${a.name} · ${a.role}`, s: `${roomById(a.room).name} · ${a.short}`, c: a.color, hay: [a.name, a.role, a.short, a.desc, a.lens, a.topic || ''].join(' ') })),
      ...ROOMS.map(r => ({ k: 'room', id: r.id, t: r.name, s: r.sub, c: r.color, hay: r.name + ' ' + r.sub })),
      ...ASSETS.map(a => ({ k: 'asset', id: a.id, t: a.name, s: a.en, c: a.color, hay: a.name + ' ' + a.en + ' ' + a.id })),
      ...Object.entries((W && W.byKind) || {}).filter(([id, sf]) => sf.title && !/^art_/.test(id)).map(([id, sf]) => ({ k: 'board', id, t: sf.title, s: (roomById(sf.room) || {}).name || '', c: (roomById(sf.room) || {}).color || '#3aa0ff', hay: sf.title + ' ' + ((roomById(sf.room) || {}).name || '') })),
    ];
    const LBL = { agent: 'סוכן', room: 'חדר', asset: 'נכס', board: 'לוח' };
    const draw = () => { const t = $('#sQ').value.trim().toLowerCase(), words = t.split(/\s+/).filter(Boolean);
      const R = words.length ? items.filter(x => words.every(w => x.hay.toLowerCase().includes(w))).slice(0, 40) : items.filter(x => x.k === 'room');
      $('#sRes').innerHTML = R.map((x, i) => `<button class="hit" data-i="${items.indexOf(x)}" style="--c:${x.c}"><em>${LBL[x.k]}</em><b>${esc(x.t)}</b><small>${esc(x.s)}</small></button>`).join('') || '<p class="muted">לא נמצא. נסה מילה אחרת, למשל ׳סטופ׳, ׳מבנה׳ או שם של סוכן.</p>'; };
    draw(); $('#sQ').oninput = draw; setTimeout(() => $('#sQ') && $('#sQ').focus(), 50);
    $('#sRes').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const x = items[+b.dataset.i];
      if (x.k === 'agent') { this.close(); this.h.gotoAgent(x.id); }
      else if (x.k === 'room') this.h.goto(x.id);
      else if (x.k === 'asset') { this.h.setFocus(x.id); this.consensus(); }
      else { const sf = W.byKind[x.id]; this.h.goto(sf.room); setTimeout(() => this.surface(sf), 300); } };
  },

  // ---------- לוח המודעות לסוכנים ----------
  cork() {
    const list = notes(), L = learned();
    this.open('לוח מודעות לסוכנים', `
      <p>הערות, הוראות ונקודות לבדיקה. כל פריט אפשר לפתוח לדיון: הסוכנים בודקים אותו מול הנתונים ומסיקים מסקנה. "למד" שומר את המסקנה בזיכרון שלהם, והם משתמשים בה בשיחות, בניתוח ובצ׳אט.</p>
      <div class="ask">
        <div class="row"><select id="nY">${Object.entries(NOTE_TYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select><select id="nA"><option value="">כללי</option>${ASSETS.map(a => `<option value="${a.id}">${a.name}</option>`).join('')}</select></div>
        <div class="row"><textarea id="nT" rows="2" placeholder="למשל: זהב: לבדוק אם 3,760 מחזיק כתמיכה"></textarea></div>
        <div class="row"><label class="b" for="nI">🖼️ צרף תמונה מהגלריה</label><input type="file" id="nI" accept="image/*" hidden><span id="nIs" class="muted">אין תמונה</span></div>
        <div class="row" id="nDr" hidden><textarea id="nD" rows="2" placeholder="תאר מה יש בתמונה: הסוכנים עובדים מהתיאור, אין ניתוח תמונה אוטומטי"></textarea></div>
        <div class="row"><button class="b big" id="nAdd">הצמד ללוח</button></div>
      </div>
      <div class="notes2">${list.map(n => `<div class="nt t-${n.type || 'note'}" data-id="${n.id}">
          <div class="nh"><em>${NOTE_TYPES[n.type] || NOTE_TYPES.note}</em><small>${n.asset ? byId(n.asset).name + ' · ' : ''}${new Date(n.t).toLocaleString('he-IL')}</small></div>
          <p>${esc(n.text)}</p>
          ${n.img ? `<div class="img"><img alt="" data-img="${n.id}"><span class="imgflag">${n.img === 'failed' ? '⚠️ התמונה לא נשמרה, התיאור כן' : '🖼️ אין ניתוח תמונה אוטומטי: הסוכנים עובדים מהתיאור'}</span></div>` : ''}
          ${n.desc ? `<p class="desc">תיאור: ${esc(n.desc)}</p>` : ''}
          ${(n.concl || []).length ? `<ul class="concl">${n.concl.map(c => `<li>${esc(c.text)} <small>${(agentById(c.by) || {}).name || ''} · ${(roomById(c.room) || {}).name || ''}</small></li>`).join('')}</ul>` : ''}
          <div class="row"><button class="b sm" data-a="talk">🗣️ ${n.status === 'discussed' ? 'דיון נוסף' : 'פתח לדיון'}</button>${(n.concl || []).length ? `<button class="b sm${n.learned ? ' on' : ''}" data-a="learn">${n.learned ? '✓ נלמד' : '🧠 למד'}</button>` : ''}${n.room ? `<button class="b sm" data-a="go">לחדר הדיון</button>` : ''}<button class="b sm" data-a="arch">הסר לארכיון</button></div>
        </div>`).join('') || '<p class="muted">הלוח ריק. הצמד הערה, הוראה או משהו לבדיקה.</p>'}</div>
      <h4 class="sec">מה הסוכנים למדו מהלוח, ${L.length}</h4>${L.length ? `<ul class="facts">${L.slice(0, 12).map(x => `<li>${esc(x.text)} <small class="muted">${(x.tags || []).join(', ')}${x.uses ? ` · שימשו ${x.uses} פעמים` : ''}</small></li>`).join('')}</ul>` : '<p class="muted">עדיין כלום. פתח פריט לדיון ואז לחץ "למד".</p>'}
      <h4 class="sec">מה הסוכנים יודעים מהמידע שאספת</h4><ul class="facts">${FACTS.map(f => `<li>${esc(f.text)}</li>`).join('')}</ul>`, 'wide');
    let file = null;
    $('#nI').onchange = e => { file = e.target.files[0] || null; $('#nIs').textContent = file ? `${file.name} · ${Math.round(file.size / 1024)}KB` : 'אין תמונה'; $('#nDr').hidden = !file; };
    $('#nAdd').onclick = async () => {
      const t = $('#nT').value.trim(), d = file ? $('#nD').value.trim() : ''; if (!t && !file) return this.toast('כתוב משהו או צרף תמונה');
      const it = addNote(t || 'תמונה מצורפת', $('#nA').value || null, { type: $('#nY').value, desc: d, img: file ? 'pending' : null });
      if (file) { try { await putImage('n' + it.id, await shrinkImage(file)); updateNote(it.id, { img: 'ok' }); } catch (e) { updateNote(it.id, { img: 'failed' }); this.toast('התמונה לא נשמרה בדפדפן. התיאור נשמר'); } }
      this.h.notesChanged(); this.cork();
    };
    this.body.querySelectorAll('img[data-img]').forEach(im => getImage('n' + im.dataset.img).then(b => { if (b) { im.src = URL.createObjectURL(b); im.onload = () => URL.revokeObjectURL(im.src); } else im.parentNode.querySelector('.imgflag').textContent = '⚠️ התמונה לא נמצאה בדפדפן הזה. התיאור נשמר'; }).catch(() => { im.parentNode.querySelector('.imgflag').textContent = '⚠️ אין גישה לאחסון התמונות. התיאור נשמר'; }));
    this.body.querySelectorAll('.nt [data-a]').forEach(b => b.onclick = () => {
      const id = +b.closest('.nt').dataset.id, n = notes().find(x => x.id === id), a = b.dataset.a; if (!n) return;
      if (a === 'talk') { const r = this.h.investigate(n); this.toast(`הפריט נפתח לדיון ב${roomById(r.room).name}`); this.cork(); }
      else if (a === 'learn') { let k = 0; for (const c of n.concl || []) if (learn({ text: c.text, tags: c.tags, asset: c.asset, from: n.id, src: 'לוח המודעות' })) k++; if (n.type === 'order' && learn({ text: n.text, tags: ['order'], asset: n.asset, from: n.id, src: 'הוראה מהלוח' })) k++; updateNote(id, { learned: true }); this.h.learned && this.h.learned(n); this.toast(k ? `הסוכנים זוכרים ${k} פריטים חדשים` : 'כבר נלמד'); this.cork(); }
      else if (a === 'go') this.h.goto(n.room);
      else if (a === 'arch') { archiveNote(id); this.h.notesChanged(); this.cork(); }
    });
  },

  // ---------- עזרה לפי נושאים ----------
  help() {
    const T = [
      ['🚶 תנועה ומצלמה', ['גרירה = הסתכלות. הקשה על הרצפה = הליכה. במקלדת WASD או חיצים, Shift לריצה. במגע: הג׳ויסטיק בפינה.', 'הכפתורים למטה מעבירים בין חדרים. 🎬 מצלמה קולנועית שעוברת בין הדיונים.']],
      ['🔎 חיפוש ומפה', ['לחיצה על המפה הקטנה פותחת חיפוש: סוכן לפי שם או התמחות, חדר, נכס או לוח. בחירת סוכן לוקחת אותך עד אליו.', 'במפה: נקודה = סוכן בדרך לחדר אחר, נקודה סגולה = המפקח. צבע החדר מתחמם כשמתווכחים בו. הסמל ליד שם החדר הוא המצב שלו.']],
      ['🧑‍💼 סוכנים', ['הקשה על סוכן פותחת כרטיס: עמדה, מוניטין, משקל. משם: המחשב שלו, צ׳אט פרטי, דיון בחדר שלו.', 'בצ׳אט הפרטי הסוכן בודק נתונים, דיוק, זיכרון ומה שנלמד מהלוח לפני שהוא עונה. אפשר לשלוח את המסקנה או הוראה לחדר שלו.']],
      ['🎛️ סרגל השליטה', ['⏸ עוצר ומחדש את השיחות. ❓ מזריק שאלה או תרחיש לחדר או לכל המתחם. 💬 צ׳אט פרטי. 🏛️ מכנס את המועצה. 📊 דוח סבב. 🧾 סיכום לפי בקשה. ⚖️ עמדה רוחבית.']],
      ['🏛️ המועצה והמפקח', ['המועצה מתכנסת כשיש מחלוקת גדולה בין העדשות או לפני אירוע מאקרו. נציג מכל חדר הולך לאולם, מדווח, והיו״ר מסכמת משוקלל.', 'המפקח אלי עובר בין החדרים ובודק שהדיון מגוון. אם כולם על אותו נכס או אותה זווית, הוא מבקש להחליף.']],
      ['🧠 החשיבה', ['כל סוכן מקבל משקל לפי הדיוק שלו בעבר ולפי המשטר. טעויות חוזרות הופכות לכללי זהירות שמורידים ביטחון, לא הופכים כיוון.', 'מצב מורכב מפעיל בקשת חיזוק או פיצול חקירה. נקודה פתוחה עוברת כלפיד לסוכן אחר.', 'אסטרטגיה "מוכחת" רק אם החזיקה מחוץ למדגם.']],
      ['📌 לוח המודעות', ['הערה, הוראה או נקודה לבדיקה, עם תמונה ותיאור. "פתח לדיון" שולח את הפריט לחדר המתאים. "למד" שומר את המסקנות בזיכרון הסוכנים.', 'אין ניתוח תמונה אוטומטי: הסוכנים עובדים מהתיאור שלך.']],
      ['🧪 המעבדה', ['מעל כל שולחן מרחף מוח הולוגרפי. ככל שהדיון בחדר חם יותר, הוא מסתובב ומאיר יותר, וגם פס האור בתקרה.', 'המסכים השקופים סביב המוח הם מרכז השולחן: ההשערות בחדר, ההודעות האחרונות ומי בדרך לחדר או ממנו. לחיצה מקפלת ופותחת אותם.', 'קו אור עם נקודה נעה מחבר בין מי שמדברים, מסוכן שהולך לחדר היעד שלו, ובהעברת לפיד.']],
      ['🧩 השערות וראיות', ['כל חדר מנהל השערות מתחרות: נכס וכיוון. כל הודעה עם עמדה מוסיפה ראיה בעד, או נגד אם היא בכיוון ההפוך.', 'עומק ראיות 0 עד 100: כמה עדשות שונות תומכות, חיזוקים, חיזוק מחדר אחר, ותרחיש נגדי. זו הערכה של עומק הבדיקה, לא הסתברות.', 'כשהשערה צוברת עומק בלי שמישהו בדק מה יפיל אותה, סוכן שלא תמך בה מריץ בדיקת תרחיש נגדי מול המחיר.']],
      ['🔗 מהמערכת הקלאסית', ['לוח האיתותים והיסטוריית האיתותים נקראים מהמערכת הקלאסית בקריאה בלבד: המתחם לא כותב לשם כלום.', 'נזילות, מפת ליקווידציות ומפת חום מחושבות במתחם עצמו מאותם מקורות, כי הקלאסית לא שומרת אותן. נזילות חיה יש רק לזהב, כסף, ביטקוין ואת׳ריום.']],
      ['🧭 ניווט וטלמטריה', ['🧭 פותח סרגל ניווט מהיר: חדרים, נכסים, החדר הכי חם והשינוי האחרון. במקלדת: 1 עד 9 מחליפים נכס, [ ו-] עוברים בין חדרים.', '📡 טלמטריה: קצב פריימים, מקורות נתונים, הודעות בדקה, מי בתנועה, השערות ומצב הגשר לקלאסית.', 'השינוי המשמעותי האחרון מופיע למעלה. לחיצה עליו קופצת לחדר ולנכס.']],
      ['💲 מפרט ונתונים', ['💲 מפרט החוזים של MT5: שווי 0.01 לוט, שווי תנועה, מרווח ולוטים לסכן 1%. מעדכנים לפי הברוקר שלך.', 'נתונים: Binance ו-Bybit, Yahoo דרך פרוקסי, ואם אין מקור חי, קובץ הנרות באתר. אין מקור = "אין מקור".']],
    ];
    this.open('עזרה', `${T.map(([h, L], i) => `<details class="hq"${i < 2 ? ' open' : ''}><summary>${h}</summary><ul class="facts">${L.map(l => `<li>${esc(l)}</li>`).join('')}</ul></details>`).join('')}<div class="row"><button class="b" id="tourAgain">▶ סיור של 20 שניות</button></div>`);
    $('#tourAgain').onclick = () => { this.close(); this.h.tour && this.h.tour(); };
  },
});
void councilLog; void CST; void diversity; void heat; void answer;

const ago = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? 'עכשיו' : m < 60 ? `לפני ${m} דק'` : `לפני ${Math.round(m / 60)} שע'`; };
const hypRow = x => `<li><b class="${stCls(x.stance)}">${byId(x.asset).name} ${stanceHe(x.stance)}</b> <span class="dbar"><i style="width:${x.depth}%"></i></span> עומק ${x.depth}, ${x.label} · ${x.lenses} עדשות · ${x.reinf} חיזוקים${x.against ? ` · ${x.against} נגד` : ''}${x.tested ? x.tested.held ? ' · עבר תרחיש נגדי' : ' · נחלש בתרחיש נגדי' : ''}</li>`;

Object.assign(UI.prototype, {
  // ---------- טלמטריה חיה ----------
  telemetry() {
    const go = () => {
      const T = this.h.telemetry(), C = classic(), H = allHypotheses().slice(0, 5), mpm = feed.filter(m => m.t > Date.now() - 6e4).length;
      this.body.innerHTML = `
        <div class="tele">
          <div><small>קצב פריימים</small><b>${T.fps}</b><i>${T.quality} · רזולוציה ${Math.round(T.dyn * 100)}%</i></div>
          <div><small>הודעות בדקה</small><b>${mpm}</b><i>${feed.length} בזיכרון</i></div>
          <div><small>בתנועה</small><b>${T.walkers.length}</b><i>${T.paused ? 'מושהה' : 'פעיל'}</i></div>
          <div><small>השערות</small><b>${allHypotheses().length}</b><i>${H[0] ? 'הכי עמוקה ' + H[0].depth : 'אין עדיין'}</i></div>
        </div>
        <h4 class="sec">מקורות נתונים</h4><table class="cmp"><tbody>${ASSETS.map(a => { const s = market[a.id]; const bs = hasBook(a.id) ? bookSummary(a.id) : null;
          return `<tr><th style="color:${a.color}">${a.name}</th><td>${s && s.k5 ? (s.live ? '● חי' : '○ באיחור') : 'אין מקור'}</td><td class="muted">${s ? esc(s.src || '') : ''}</td><td>${s && s.updated ? ago(s.updated) : '—'}</td><td>${hasBook(a.id) ? bs ? 'ספר פקודות ' + ago(bs.t) : 'ספר פקודות: נמשך כשהנכס נבחר' : 'אין ספר פקודות'}</td></tr>`; }).join('')}</tbody></table>
        <h4 class="sec">בתנועה עכשיו</h4>${T.walkers.length ? `<ul class="facts">${T.walkers.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : '<p class="muted">אף סוכן לא בדרך כרגע</p>'}
        <h4 class="sec">עומס דיון בכל חדר</h4><div class="heatrows">${ROOMS.filter(r => agentsIn(r.id).length).map(r => `<button class="hr" data-go="${r.id}"><span>${status(r.id).icon} ${r.name}</span><i style="width:${Math.round(heat(r.id) * 100)}%;background:${r.color}"></i></button>`).join('')}</div>
        <h4 class="sec">ההשערות העמוקות במתחם</h4>${H.length ? `<ul class="facts hyp">${H.map(x => hypRow(x).replace('</li>', ` · ${roomById(x.room).name}</li>`)).join('')}</ul>` : '<p class="muted">עוד אין השערות עם ראיות</p>'}
        <h4 class="sec">שינויים משמעותיים</h4>${changes.length ? `<ul class="log">${changes.slice(0, 6).map(c => `<li><time>${ago(c.t)}</time>${esc(c.text)}</li>`).join('')}</ul>` : '<p class="muted">אין עדיין</p>'}
        <h4 class="sec">זיכרון ואחסון</h4><p>מסכים חיים: ${T.mem} מגה בזיכרון, רזולוציית מסכים ${Math.round(T.scale * 100)}%. אחסון בדפדפן: המתחם ${T.store.world} ק״ב, הקלאסית ${T.store.classic} ק״ב, סך הכל ${T.store.total} ק״ב מתוך כ-5,000. ארכיונים ישנים של המתחם עוברים למסד מקומי נפרד, לא נמחקים.</p>
        <h4 class="sec">גשר למערכת הקלאסית</h4><p>${C.ok ? `קריאה בלבד מ-${C.from}${C.backup ? ', גיבוי' : ''}: ${C.signals.length} איתותים, ${openSignals().length} פתוחים, נקרא ${ago(C.at)}` : esc(C.why)}</p>`;
      this.body.querySelectorAll('[data-go]').forEach(b => b.onclick = () => this.h.goto(b.dataset.go));
    };
    this.open('📡 טלמטריה חיה', '', 'wide'); go(); this.live = { t: 0, every: 1500, go };
  },

  // ---------- השערות בחדר ----------
  hypos(room) {
    room = room || this.h.curRoom(); const L = hypotheses(room), r = roomById(room);
    this.open('השערות מתחרות · ' + r.name, `<p>נכס וכיוון שהחדר בודק, עם עומק הראיות. עומק הוא הערכה של כמה הבדיקה רחבה, לא הסתברות שההשערה נכונה.</p>
      ${L.length ? `<ul class="facts hyp">${L.map(hypRow).join('')}</ul>` : '<p class="muted">עוד אין השערות עם ראיות בחדר הזה</p>'}`);
  },

  // ---------- לוח האיתותים מהמערכת הקלאסית ----------
  classicSignals() {
    const C = classic(true);
    if (!C.ok) { this.open('איתותים מהמערכת הקלאסית', `<p>${esc(C.why)}</p><p class="muted">פתח את המערכת הקלאסית באותו דפדפן והפעל את סקטור האיתותים. המתחם רק קורא, לא משנה כלום.</p>`); return; }
    const O = openSignals(), st = cStats(C.signals), row = s => `<tr><td>${new Date(s.t).toLocaleString('he-IL', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })}</td><td>${s.asset ? byId(s.asset).name : esc(s.raw)}</td><td>${esc(s.tf)}</td><td class="${s.d > 0 ? 'long' : 'short'}">${s.d > 0 ? 'לונג' : 'שורט'}</td><td>${s.e}</td><td>${s.sl}</td><td>${esc(s.st)}</td><td>${s.done ? (s.R >= 0 ? '+' : '') + s.R + 'R' : ''}</td></tr>`;
    this.open('איתותים מהמערכת הקלאסית', `<p class="muted">קריאה בלבד. ${C.signals.length} איתותים, ${st.done} סגורים, הצלחה ${st.wr != null ? st.wr.toFixed(0) + '%' : 'אין'}, סך ${st.sumR >= 0 ? '+' : ''}${st.sumR.toFixed(1)}R. נפט ודולר/שקל לא קיימים במערכת הקלאסית.</p>
      <h4 class="sec">פתוחים</h4><table class="cmp"><tbody>${O.slice(0, 20).map(row).join('') || '<tr><td class="muted">אין</td></tr>'}</tbody></table>
      <h4 class="sec">היסטוריה אחרונה</h4><table class="cmp"><tbody>${C.signals.filter(s => s.done).slice(0, 30).map(row).join('') || '<tr><td class="muted">אין</td></tr>'}</tbody></table>`, 'wide');
  },
});
void CLASSIC_ID;
