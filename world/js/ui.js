// ממשק: חלונות שנפתחים בלחיצה (מחשב של סוכן, לוח, מסך, שולחן הדיונים, לוח מודעות, השוואה) וחלון הדיון החי.
import { AGENTS, agentById, agentsIn, viewOf, stanceHe, G, nextEvent, PRICE_LENSES } from './agents.js';
import { ASSETS, byId, market, morning, setReplay, exitReplay, realOf, inReplay } from './data.js';
import { DEF as SPEC_DEF, SOURCES as SPEC_SRC, spec, userSpec, saveSpec, account, saveAccount, row as specRow, money, lotsFor, moneyFor } from './specs.js';
import { think, recallText, cautionRules, complexity, torchList, weightNow } from './mind.js';
import { ROOMS, roomById } from './scene.js';
import { feed, ASKS } from './talk.js';
import { lessons, setLesson, trades, openTrade, closeTrade, updateTrade, tradeStatus, league, verdictStats, H as HIST } from './learn.js';
import { evoState, evoBest, FAMS } from './evo.js';
import { Debate, agentName } from './debate.js';
import { notes, addNote, archiveNote, FACTS } from './knowledge.js';
import { fmt } from './ta.js';
import * as D from './draw.js';

const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const stCls = s => s === 'long' ? 'long' : s === 'short' ? 'short' : 'neu';
const KIND = { reinforce: '＋ חיזוק', request: 'מבקש חיזוק', split: 'פיצול חקירה', synth: 'סיכום משוקלל', torch: 'העברת לפיד', memory: 'זיכרון אפיזודי', caution: 'כלל זהירות', regime: 'משטר שוק', remote: 'מרחוק', lesson: 'מה לומדים', share: 'משתף', add: 'מוסיף', critique: 'ביקורת בונה', conclude: 'מסקנה', delegate: 'מעביר למומחה', ask: 'שאלה', report: 'דיווח', open: 'פתיחה', argue: 'טיעון', support: 'חיזוק', challenge: 'התנגדות', reply: 'תשובה', concede: 'שינוי עמדה', evidence: 'ראיה מהעבר', constraint: 'תנאי סיכון', note: 'מהלוח שלך', question: 'שאלה', answer: 'תשובה', vote: 'הצבעה', summary: 'סיכום', system: '' };

export class UI {
  constructor(S, hooks) {
    this.S = S; this.h = hooks; this.panel = $('#panel'); this.body = $('#pbody'); this.title = $('#ptitle'); this.live = null; this.debate = null;
    $('#pclose').onclick = () => this.close();
    addEventListener('keydown', e => { if (e.key === 'Escape') this.close(); });
  }
  open(title, html, cls = '') {
    this.panel.className = 'panel ' + cls; this.panel.hidden = false; this.title.textContent = title; this.body.innerHTML = html; this.live = null;
    document.body.classList.add('panel-open'); this.body.scrollTop = 0;
  }
  close() { this.panel.hidden = true; this.live = null; document.body.classList.remove('panel-open'); if (this.h.onClose) this.h.onClose(); }
  assetSel(id, cur) { return `<select id="${id}">${ASSETS.map(a => `<option value="${a.id}"${a.id === cur ? ' selected' : ''}>${a.name}</option>`).join('')}</select>`; }
  agentSel(id, cur, skip) { return `<select id="${id}">${AGENTS.filter(a => a.id !== skip).map(a => `<option value="${a.id}"${a.id === cur ? ' selected' : ''}>${a.name} · ${a.short}</option>`).join('')}</select>`; }
  canvasLive(sel, draw, every = 1000) { const c = this.body.querySelector(sel); const go = () => { if (!c.isConnected) return; draw(c.getContext('2d'), c.width, c.height); }; go(); this.live = { go, every, t: 0 }; }
  tick(dt) { if (this.live) { this.live.t += dt * 1000; if (this.live.t >= this.live.every) { this.live.t = 0; this.live.go(); } } }

  // ---------- המחשב של סוכן ----------
  agent(id, assetId) {
    const ag = agentById(id), S = this.S; assetId = assetId || S.focus;
    const v = viewOf(id, assetId, ag.lens === 'devil' ? agentsIn(ag.room).filter(a => a.id !== id).map(a => viewOf(a.id, assetId)) : undefined);
    this.open(`${ag.name} · ${ag.role}`, `
      <div class="ag-head" style="--c:${ag.color}"><div class="av">${ag.name[0]}</div><div><b>${ag.name}</b> · ${ag.role}<p>${esc(ag.desc)}</p></div></div>
      <div class="row">${this.assetSel('agAsset', assetId)}<button class="b" id="agAsk">שאל ${G(ag, 'אותו', 'אותה')}</button><button class="b" id="agTable">דיון בחדר ${G(ag, 'שלו', 'שלה')}</button>${ASKS.some(a => a[0] === id) ? `<button class="b" id="agWalk">${G(ag, 'שלח אותו', 'שלח אותה')} לשאול מומחה</button>` : ''}</div>
      <canvas id="agCv" width="1600" height="1000" class="cv"></canvas>
      <div class="stance ${stCls(v.stance)}"><span>${stanceHe(v.stance)} · ביטחון ${v.conf}%</span><b>${esc(v.headline)}</b></div>
      <div class="cards">
        <div class="card"><h4>הטיעון</h4><ul>${v.args.map(a => `<li>${esc(a)}</li>`).join('')}</ul></div>
        <div class="card"><h4>החיזוק</h4><p>${esc(v.reinforce || '—')}</p></div>
        <div class="card"><h4>מה ${G(ag, 'הוא', 'היא')} ${G(ag, 'רואה', 'רואה')} אחרת</h4><p>${esc(v.different || '—')}</p></div>
        <div class="card"><h4>מה יבטל את זה</h4><p>${esc(v.invalid || '—')}</p></div>
        ${v.note ? `<div class="card note"><h4>מההערה שלך</h4><p>${esc(v.note)}</p></div>` : ''}
      </div>
      <h4 class="sec">מנוע החשיבה</h4><div class="cards" id="agMind"></div>
      <div class="row"><span>השווה עם</span>${this.agentSel('cmpWith', id === 'risk' ? 'devil' : 'risk', id)}<button class="b" id="cmpGo">השווה</button><button class="b" id="conGo">חבר לוויכוח</button></div>
      <h4 class="sec">יומן סריקה (חי)</h4><ol class="log" id="agLog"></ol>
      <p class="src">מקור: ${esc(v.src || 'אין מקור')}. מנוע חוקים, לא בינה מלאכותית. כל מספר מחושב מהנרות.</p>`, 'wide');
    const draw = () => { const vv = viewOf(id, $('#agAsset').value, ag.lens === 'devil' ? agentsIn(ag.room).filter(a => a.id !== id).map(a => viewOf(a.id, $('#agAsset').value)) : undefined); D.agentScreen($('#agCv').getContext('2d'), 1600, 1000, ag, vv, S.logs[id] || []); $('#agLog').innerHTML = (S.logs[id] || []).slice(-12).reverse().map(l => `<li><time>${new Date(l.t).toLocaleTimeString('he-IL')}</time> <i class="${stCls(l.stance)}"></i>${esc(l.text)}</li>`).join(''); };
    const mind = () => { const as = $('#agAsset').value, T = think(id, as); if (!T) return; const rules = cautionRules(id), cx = complexity(ag.room, as), mem = recallText(as), tor = torchList(ag.room).filter(t => t.id === as);
      $('#agMind').innerHTML = `<div class="card"><h4>מוניטין ומשקל</h4><p>${esc(T.rep.text)}</p><p class="muted">משקל בדיון: ×${weightNow(id, as).toFixed(2)} (דיוק × התאמה למשטר)</p></div>
        <div class="card"><h4>ביטחון אחרי התאמות</h4><p><b>${T.conf}%</b> (גולמי ${T.conf0}%)</p>${T.notes.length ? `<ul>${T.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : '<p class="muted">בלי התאמות כרגע</p>'}</div>
        <div class="card"><h4>איכות נתונים: ${T.dq.score}/100 (${T.dq.label})</h4><ul>${T.dq.why.map(n => `<li>${esc(n)}</li>`).join('')}</ul></div>
        <div class="card"><h4>כללי זהירות שנלמדו</h4>${rules.length ? `<ul>${rules.map(r => `<li>${esc(r.text)} → מינוס ${r.cut}</li>`).join('')}</ul>` : '<p class="muted">אין: אין תנאי שבו הדיוק נמוך משמעותית (או שהמדגם קטן)</p>'}<p class="muted">כלל זהירות מוריד ביטחון. הוא לא הופך כיוון.</p></div>
        <div class="card"><h4>זיכרון אפיזודי</h4><p>${esc(mem || 'אין מספיק היסטוריה להשוואה')}</p></div>
        <div class="card"><h4>עומק חשיבה בחדר</h4><p>רמה ${cx.depth} מתוך 3${cx.why.length ? ': ' + esc(cx.why.join(', ')) : ''}</p>${tor.length ? `<p class="muted">נקודות פתוחות: ${tor.map(t => esc(t.q)).join(' · ')}</p>` : ''}</div>`; };
    mind(); draw(); this.live = { go: draw, every: 1500, t: 0 };
    $('#agAsset').onchange = () => this.agent(id, $('#agAsset').value);
    $('#agAsk').onclick = () => this.askBox(id, $('#agAsset').value);
    $('#agTable').onclick = () => this.startDebate($('#agAsset').value, agentsIn(ag.room).map(a => a.id));
    if ($('#agWalk')) $('#agWalk').onclick = () => { const w = this.h.walk(id); this.close(); if (!w) this.toast('הסוכן עסוק כרגע'); };
    $('#cmpGo').onclick = () => this.compare($('#agAsset').value, id, $('#cmpWith').value);
    $('#conGo').onclick = () => this.startDebate($('#agAsset').value, [id, $('#cmpWith').value], { duel: true });
    this.h.focusAgent && this.h.focusAgent(id);
  }

  askBox(id, assetId) {
    const ag = agentById(id), Q = ['למה?', 'מה יבטל את זה?', 'מה ההיסטוריה אומרת?', 'איפה הסטופ והיעדים?', 'מה אתה רואה אחרת?', 'מה עם החדשות?', 'מה המבנה אומר?'];
    const box = document.createElement('div'); box.className = 'ask';
    box.innerHTML = `<div class="qs">${Q.map(q => `<button class="chip">${q}</button>`).join('')}</div><div class="row"><input id="askT" placeholder="שאלה חופשית (מילות מפתח: סטופ, היסטוריה, חדשות, מבנה, כניסה, סיכון, RSI, ממוצעים…)"><button class="b" id="askGo">שאל</button></div><div id="askA"></div>`;
    this.body.prepend(box);
    const d = new Debate(assetId, [id]);
    const ans = q => { const v = viewOf(id, assetId); const t = d.answer(ag, v, q); box.querySelector('#askA').innerHTML = `<div class="msg"><b style="color:${ag.color}">${ag.name}:</b> ${esc(t)}</div>` + box.querySelector('#askA').innerHTML; };
    box.querySelectorAll('.qs button').forEach(b => b.onclick = () => ans(b.textContent));
    box.querySelector('#askGo').onclick = () => { const q = box.querySelector('#askT').value.trim(); if (q) ans(q); };
  }

  compare(assetId, x, y) {
    const [a, b] = [viewOf(x, assetId), viewOf(y, assetId)], A = agentById(x), B = agentById(y);
    const row = (l, fa, fb) => `<tr><th>${l}</th><td>${fa}</td><td>${fb}</td></tr>`;
    const same = a.stance === b.stance;
    this.open(`השוואה · ${A.name} מול ${B.name} · ${byId(assetId).name}`, `
      <table class="cmp"><thead><tr><th></th><th style="color:${A.color}">${A.name} · ${A.short}</th><th style="color:${B.color}">${B.name} · ${B.short}</th></tr></thead><tbody>
      ${row('עמדה', `<span class="pill ${stCls(a.stance)}">${stanceHe(a.stance)} ${a.conf}%</span>`, `<span class="pill ${stCls(b.stance)}">${stanceHe(b.stance)} ${b.conf}%</span>`)}
      ${row('כותרת', esc(a.headline), esc(b.headline))}
      ${row('טיעונים', a.args.map(esc).join('<br>'), b.args.map(esc).join('<br>'))}
      ${row('חיזוק', esc(a.reinforce), esc(b.reinforce))}
      ${row('רואה אחרת', esc(a.different), esc(b.different))}
      ${row('יבטל', esc(a.invalid), esc(b.invalid))}
      </tbody></table>
      <div class="verdict ${same ? 'ok' : 'warn'}">${same ? `שניהם ב${stanceHe(a.stance)}: נקודת חיבור. ${A.name} מביא${A.g === 'f' ? 'ה' : ''} את ה${A.short}, ${B.name} את ה${B.short}.` : `מחלוקת: ${A.name} ב${stanceHe(a.stance)}, ${B.name} ב${stanceHe(b.stance)}. פער ביטחון ${Math.abs(a.conf - b.conf)}%.`}</div>
      <div class="row"><button class="b" id="duel">תנו להם להתווכח בשולחן</button></div>`, 'wide');
    $('#duel').onclick = () => this.startDebate(assetId, [x, y], { duel: true });
  }

  // ---------- שולחן הדיונים ----------
  table(room = 'trade') {
    if (typeof room === 'object') room = room.room || 'trade';
    const S = this.S, here = agentsIn(room), others = AGENTS.filter(a => a.room !== room), r = roomById(room);
    this.open('שולחן הדיונים · ' + r.name, `
      <p>בחר נכס ומי משתתף. המטרה היא ללמוד, לא לנצח: כל סוכן מציג זווית, מחזקים כשמסכימים, מבקרים בצורה בונה כשלא, משנים עמדה מול ראיה, ומצביעים. ההצבעה משוקללת לפי הדיוק של כל סוכן בעבר. בסוף: מה לומדים מהדיון. אפשר להתערב בכל רגע.</p>
      <div class="row"><span>נכס</span>${this.assetSel('dAsset', S.focus)}<span>מהירות</span><select id="dSpeed"><option value="0.7">רגועה</option><option value="1" selected>רגילה</option><option value="1.8">מהירה</option></select></div>
      <div class="who">${[...here, ...others].map(a => `<label style="--c:${a.color}"><input type="checkbox" value="${a.id}" ${a.room === room ? 'checked' : ''}><b>${a.name}</b><small>${a.short}${a.room !== room ? ' · ' + roomById(a.room).name : ''}</small></label>`).join('')}</div>
      <div class="row"><button class="b big" id="dGo">התחל דיון</button>${room === 'trade' ? '<button class="b" id="dSit">שב בראש השולחן</button>' : ''}</div>`);
    $('#dGo').onclick = () => { const ids = [...this.body.querySelectorAll('.who input:checked')].map(i => i.value); if (ids.length) this.startDebate($('#dAsset').value, ids, { speed: +$('#dSpeed').value }); };
    if ($('#dSit')) $('#dSit').onclick = () => { this.close(); this.h.sit(); };
  }

  startDebate(assetId, ids, o = {}) {
    if (this.debate) this.debate.done = true;
    const d = this.debate = o.duel ? new Debate(assetId, ids, { speed: o.speed || 1 }) : new Debate(assetId, ids, { speed: o.speed || 1 });
    if (o.duel) { const hdr = d.queue.filter(m => m.kind === 'system'); d.queue = []; d.connect(ids[0], ids[1]); d.queue.unshift(...hdr); d.say('system', 'vote', ''); d.say(ids[0], 'summary', ''); }
    this.h.onDebate && this.h.onDebate(d);
    const a = byId(assetId);
    this.open(`דיון חי · ${a.name}`, `
      <div class="dbar"><button class="b" id="dPause">השהה</button><button class="b" id="dSkip">דלג לסוף</button><select id="dSp"><option value="0.7">רגועה</option><option value="1" selected>רגילה</option><option value="1.8">מהירה</option></select><button class="b" id="dSitB">שב בשולחן</button></div>
      <div class="seats" id="dSeats">${ids.map(id => { const g = agentById(id); return `<div class="seat" data-id="${id}" style="--c:${g.color}"><b>${g.name}</b><small>${g.short}</small><span class="pill neu">…</span></div>`; }).join('')}</div>
      <div class="feed" id="dFeed"></div>
      <div class="intervene">
        <div class="row"><span>שאל את</span>${`<select id="iWho">${ids.map(i => `<option value="${i}">${agentName(i)}</option>`).join('')}</select>`}<input id="iQ" placeholder="שאלה (למשל: מה יבטל את זה? / איפה הסטופ? / מה ההיסטוריה אומרת?)"><button class="b" id="iAsk">שאל</button></div>
        <div class="qs">${['למה?', 'מה יבטל את זה?', 'מה ההיסטוריה אומרת?', 'איפה הסטופ והיעדים?', 'מה אתה רואה אחרת?'].map(q => `<button class="chip">${q}</button>`).join('')}</div>
        <div class="row"><span>חבר</span>${this.agentSel('iA', ids[0])}<span>עם</span>${this.agentSel('iB', ids[1] || 'devil')}<button class="b" id="iCon">חבר לוויכוח</button><button class="b" id="iCmp">השווה</button></div>
      </div>`, 'debate');
    const feed = $('#dFeed');
    const seatUpd = () => ids.forEach(id => { const s = d.stances[id], el = this.body.querySelector(`.seat[data-id="${id}"] .pill`); if (s && el) { el.className = 'pill ' + stCls(s.stance); el.textContent = `${stanceHe(s.stance)} ${s.conf}%`; } });
    d.on(m => {
      if (!feed.isConnected) return;
      if (m.kind === 'end') { feed.insertAdjacentHTML('beforeend', `<div class="msg sys">הדיון הסתיים. אפשר להמשיך לשאול ולחבר.</div>`); return; }
      seatUpd();
      this.body.querySelectorAll('.seat').forEach(e => e.classList.toggle('talk', e.dataset.id === m.who));
      let html;
      if (m.kind === 'vote') html = `<div class="msg sys"><b>הצבעה</b><div class="votes">${(m.votes || []).map(v => `<span class="pill ${stCls(v.stance)}">${agentName(v.id)}: ${stanceHe(v.stance)} ${v.conf}%${v.w && Math.abs(v.w - 1) > 0.05 ? ' ×' + v.w.toFixed(2) : ''}${v.changed ? ' ↺' : ''}</span>`).join('')}</div></div>`;
      else if (m.kind === 'summary') { const r = m.result; html = `<div class="msg summary"><div class="vd ${r.v === 'לבצע' ? 'go' : r.v === 'לחכות' ? 'wait' : 'no'}">${r.v}</div><p>${esc(m.text)}</p><div class="bar"><i class="l" style="width:${r.L / (r.L + r.S + r.N || 1) * 100}%"></i><i class="n" style="width:${r.N / (r.L + r.S + r.N || 1) * 100}%"></i><i class="s" style="width:${r.S / (r.L + r.S + r.N || 1) * 100}%"></i></div></div>`; }
      else if (m.who === 'system') html = `<div class="msg sys">${esc(m.text)}</div>`;
      else if (m.kind === 'lesson') { const g = agentById(m.who) || { name: '', color: '#d4a64a' }; html = `<div class="msg k-lesson" style="--c:#d4a64a"><div class="who"><b>${g.name}</b><em>מה לומדים</em></div><p>${esc(m.text)}</p></div>`; }
      else { const g = m.who === 'you' ? { name: 'אתה', color: '#fff', short: '' } : agentById(m.who); html = `<div class="msg ${m.who === 'you' ? 'me' : ''} k-${m.kind}" style="--c:${g.color}"><div class="who"><b>${g.name}</b>${g.short ? `<small>${g.short}</small>` : ''}${KIND[m.kind] ? `<em>${KIND[m.kind]}</em>` : ''}${m.to ? `<small>→ ${agentName(m.to)}</small>` : ''}${m.stance ? `<span class="pill ${stCls(m.stance)}">${stanceHe(m.stance)} ${m.conf}%</span>` : ''}${m.stanceChange ? `<span class="pill neu">עבר ל${stanceHe(m.stanceChange)}</span>` : ''}</div><p>${esc(m.text)}</p></div>`; }
      feed.insertAdjacentHTML('beforeend', html); feed.scrollTop = feed.scrollHeight;
    });
    $('#dPause').onclick = e => { d.paused = !d.paused; e.target.textContent = d.paused ? 'המשך' : 'השהה'; };
    $('#dSkip').onclick = () => d.skip();
    $('#dSp').onchange = e => d.speed = +e.target.value;
    $('#dSitB').onclick = () => this.h.sit(true);
    const ask = q => { d.ask($('#iWho').value, q); };
    $('#iAsk').onclick = () => { const q = $('#iQ').value.trim(); if (q) { ask(q); $('#iQ').value = ''; } };
    $('#iQ').onkeydown = e => { if (e.key === 'Enter') $('#iAsk').click(); };
    this.body.querySelectorAll('.intervene .qs button').forEach(b => b.onclick = () => ask(b.textContent));
    $('#iCon').onclick = () => { const x = $('#iA').value, y = $('#iB').value; if (x !== y) { if (!d.ids.includes(x)) d.ids.push(x); if (!d.ids.includes(y)) d.ids.push(y); d.connect(x, y); } };
    $('#iCmp').onclick = () => { const x = $('#iA').value, y = $('#iB').value; const keep = this.debate; this.compare(d.asset, x, y); this.debate = keep; };
  }

  // ---------- לוחות ומסכים ----------
  surface(sf) {
    const extra = sf.id === 'heads' && morning ? `<ul class="links">${(morning.news || []).map(n => `<li><a href="${esc(n.u)}" target="_blank" rel="noopener">${esc(n.h)}</a> <small>${esc(n.s || '')}</small></li>`).join('')}</ul>` : '';
    const showAsset = !/^(cork|heads|events|macro|sessions|ctx|bEvents|lFeed|tFeed|memFeed|dir|bLessons|ticker|strip|art_)/.test(sf.id);
    this.open(sf.title || 'מסך', `${showAsset ? `<div class="row"><span>נכס</span>${this.assetSel('sfAsset', this.S.focus)}<span class="muted">החלפת נכס משנה את כל המסכים והלוחות במתחם</span></div>` : ''}
      <canvas id="sfCv" width="${sf.pxW}" height="${sf.pxH}" class="cv"></canvas>${extra}${this.explain(sf.id)}`, 'wide');
    this.canvasLive('#sfCv', (c, w, h) => sf.draw(c, w, h), 2000);
    if (showAsset) $('#sfAsset').onchange = e => { this.h.setFocus(e.target.value); this.surface(sf); };
  }
  explain(id) {
    const T = {
      wall: 'נרות שעה, ממוצעים 7 (צהוב) / 13 (כתום) / 50 (תכלת) / 200 (סגול), התנגדות ותמיכה מאשכולות של נקודות קיצון, פיבונאצ׳י 38.2/50/61.8, FVG (אזורים צבועים) ותוויות מבנה HH/HL/LH/LL.',
      m5: 'נרות 5 דקות עם VWAP (קו ורוד מקווקו): המחיר הממוצע של היום משוקלל בנפח. מעליו הקונים שולטים ביום, מתחתיו המוכרים.',
      bScen: 'ארבעה תרחישים. ההסתברות היא הערכה יחסית מגורמים גלויים (כל גורם והמשקל שלו כתובים), לא סטטיסטיקה.',
      bBT: 'בדיקת עבר על נרות שעה: סטופ 1.2 ATR, יעד 2R, יציאה בזמן אחרי 40 נרות, עלות 0.05R לעסקה. בצד שמאל: מה קרה ב-24 השעות אחרי מצבים דומים בעבר (RSI, מתיחה מ-EMA50, שיפוע).',
      bBT2: 'אותה בדיקת עבר כמו בחדר המסחר. האנלוגים מחושבים לפי מרחק בין שלושה מאפיינים: RSI, מתיחה מ-EMA50 ושיפוע EMA50.',
      cone: 'הקונוס: אחוזונים 10/50/90 של התנועה ב-ATR אחרי מצבים דומים. הקווים הדקים הם המקרים עצמם.',
      riskDash: 'מגמת 4 שעות קובעת איזה כיוון "מותר" (לקח מהביצועים: שורטים נגד המגמה הגבוהה). יחס ATR מעל 1.6 = תנודתיות גבוהה. מתיחה מעל 3 ATR מ-EMA50 = אזהרה.',
      bPos: 'כללי ניהול העסקה שלך: ב-1R סטופ לכניסה, ב-1.5R מימוש חלקי, סטופ נגרר EMA13 פחות 0.25 ATR.',
      ctx: 'VIX ו-DXY: הקשר בלבד. אין למתחם מקור חי ל-DXY, ולכן מוצג רק הערך מניתוח הבוקר עם הסימון "לא חי".',
    };
    return T[id] ? `<p class="explain">${T[id]}</p>` : '';
  }

  cork() {
    const list = notes();
    this.open('לוח מודעות · הערות לסוכנים', `
      <p>הערה שתכתוב כאן נשמרת בדפדפן שלך. הסוכנים קוראים אותה: אם יש בה מחיר, הם יבדקו כמה הוא רחוק מהמחיר הנוכחי, ויזכירו אותה בדיונים על אותו נכס.</p>
      <div class="row"><textarea id="nT" rows="3" placeholder="למשל: זהב: לשים לב ל-3,760, שם קו המגמה היורד"></textarea></div>
      <div class="row"><span>נכס</span><select id="nA"><option value="">כללי</option>${ASSETS.map(a => `<option value="${a.id}">${a.name}</option>`).join('')}</select><button class="b" id="nAdd">הצמד ללוח</button></div>
      <ul class="notes">${list.map(n => `<li><p>${esc(n.text)}</p><small>${n.asset ? byId(n.asset).name + ' · ' : ''}${new Date(n.t).toLocaleString('he-IL')}</small><button class="b sm" data-id="${n.id}">הסר (לארכיון)</button></li>`).join('') || '<li class="muted">אין עדיין הערות</li>'}</ul>
      <h4 class="sec">מה הסוכנים כבר יודעים (מהמידע שאספת)</h4><ul class="facts">${FACTS.map(f => `<li>${esc(f.text)}</li>`).join('')}</ul>`);
    $('#nAdd').onclick = () => { const t = $('#nT').value.trim(); if (!t) return; addNote(t, $('#nA').value || null); this.h.notesChanged(); this.cork(); };
    this.body.querySelectorAll('.notes button').forEach(b => b.onclick = () => { archiveNote(+b.dataset.id); this.h.notesChanged(); this.cork(); });
  }
  poster(a) { this.open(a.title, `<ul class="facts">${a.lines.map(l => `<li>${esc(l)}</li>`).join('')}</ul>`); }

  toast(t) { const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = `<b>${esc(t)}</b>`; document.getElementById('toasts').prepend(el); setTimeout(() => el.remove(), 4000); }

  // ---------- שיחות חיות ----------
  feed(o = {}) {
    this.h.feedSeen && this.h.feedSeen();
    const room = o.room || '', kinds = o.kinds;
    this.open('שיחות חיות', `<p>מה הסוכנים אומרים זה לזה עכשיו, בכל החדרים. צהוב = מסקנה או לקח.</p>
      <div class="row"><span>חדר</span><select id="fRoom"><option value="">כל המתחם</option>${ROOMS.filter(r => agentsIn(r.id).length).map(r => `<option value="${r.id}"${r.id === room ? ' selected' : ''}>${r.name}</option>`).join('')}</select><label><input type="checkbox" id="fLes"${kinds ? ' checked' : ''}> רק מסקנות ולקחים</label></div>
      <div class="feedlist" id="fList"></div>`, 'wide');
    const draw = () => { const R = $('#fRoom').value, L = $('#fLes').checked; $('#fList').innerHTML = feed.filter(m => (!R || m.room === R) && (!L || ['lesson', 'conclude'].includes(m.kind))).slice(-80).reverse().map(m => { const g = agentById(m.who); if (!g) return ''; return `<div class="m" style="--c:${m.kind === 'lesson' ? '#d4a64a' : g.color}"><b>${g.name}</b><small>${g.short} · ${(roomById(m.room) || {}).name}${m.to ? ' → ' + agentName(m.to) : ''} · ${new Date(m.t).toLocaleTimeString('he-IL')}${KIND[m.kind] ? ' · ' + KIND[m.kind] : ''}</small>${m.reinf ? '<span class="pill long">＋ חיזוק</span>' : ''}${m.dq != null ? `<span class="pill dq ${m.dq >= 85 ? 'hi' : m.dq >= 65 ? 'mid' : 'lo'}">נתונים ${m.dq}</span>` : ''}${m.rep != null ? `<span class="pill">מוניטין ${m.rep}</span>` : ''}<div>${esc(m.text)}</div></div>`; }).join('') || '<p class="muted">עוד אין שיחות. הן מתחילות כמה שניות אחרי הכניסה.</p>'; };
    draw(); this.live = { go: draw, every: 2000, t: 0 };
    $('#fRoom').onchange = draw; $('#fLes').onchange = draw;
  }
  map() {
    this.open('מפת המתחם', `<p>לחץ על חדר כדי ללכת אליו. הנקודות הצבעוניות: סוכנים שבדרך לחדר אחר.</p><div class="who">${ROOMS.map(r => `<label style="--c:${r.color}" data-room="${r.id}"><b>${r.name}</b><small>${r.sub} · ${agentsIn(r.id).length} סוכנים</small></label>`).join('')}</div>`);
    this.body.querySelectorAll('[data-room]').forEach(el => el.onclick = () => this.h.goto(el.dataset.room));
  }
  settings() {
    const A = this.h.audio, on = k => localStorage.getItem(k) !== '0';
    this.open('הגדרות', `
      <label class="tog"><input type="checkbox" id="sSound"${A.on ? ' checked' : ''}><div><b>צליל ואווירה</b><p>רחש משרד, הקלדה בחדר שאתה בו, וצליל בהתראה.</p></div></label>
      <label class="tog"><input type="checkbox" id="sVoice"${A.voice ? ' checked' : ''}><div><b>קול לסוכנים (עברית)</b><p>הסוכנים בחדר שלך מקריאים את מה שהם אומרים. ${window.speechSynthesis ? (A.heVoice ? 'נמצא קול עברי במכשיר.' : 'לא נמצא קול עברי במכשיר, ייתכן שיוקרא במבטא זר.') : 'הדפדפן לא תומך בהקראה.'}</p></div></label>
      <label class="tog"><input type="checkbox" id="sFeed"${on('mdw.feed') ? ' checked' : ''}><div><b>הזנה חיה בפינה</b><p>חמש ההודעות האחרונות מכל המתחם.</p></div></label>
      <label class="tog"><input type="checkbox" id="sAlerts"${on('mdw.alerts') ? ' checked' : ''}><div><b>התראות</b><p>נורה מעל הדלת, הודעה קופצת: אירוע מתקרב, אזהרה בעסקה, גרסה מוכחת, לקח חדש.</p></div></label>
      <label class="tog"><input type="checkbox" id="sNotify"${localStorage.getItem('mdw.notify') === '1' ? ' checked' : ''}><div><b>התראות מערכת</b><p>גם כשהלשונית ברקע (מבקש הרשאה מהדפדפן).</p></div></label>
      <div class="row"><button class="b" id="sCine">🎬 מצלמה קולנועית</button><span class="muted">המצלמה עוברת בין מי שמדבר. הקשה במסך חוזרת אליך.</span></div>`);
    $('#sSound').onchange = e => A.setSound(e.target.checked);
    $('#sVoice').onchange = e => { A.setVoice(e.target.checked); if (e.target.checked) A.speak('שלום, אני מדבר עברית', 'm'); };
    $('#sFeed').onchange = e => { localStorage.setItem('mdw.feed', e.target.checked ? '1' : '0'); document.getElementById('lfeed').classList.toggle('off', !e.target.checked); };
    $('#sAlerts').onchange = e => localStorage.setItem('mdw.alerts', e.target.checked ? '1' : '0');
    $('#sNotify').onchange = async e => { if (e.target.checked && 'Notification' in window) { const p = await Notification.requestPermission(); e.target.checked = p === 'granted'; } localStorage.setItem('mdw.notify', e.target.checked ? '1' : '0'); };
    $('#sCine').onclick = () => { this.close(); this.h.toggleCine(); };
  }

  // ---------- מפרט חוזים MT5 ----------
  specs() {
    const S = this.S;
    this.open('מפרט חוזים MT5: כמה שווה כל תנועה', `
      <p><b>לוט</b> = יחידת הגודל של עסקה ב-MT5. <b>גודל חוזה</b> = כמה יחידות של הנכס יש בלוט אחד (בזהב 100 אונקיות, ולכן 0.01 לוט = אונקייה אחת: כל 1$ במחיר = 1$ רווח או הפסד).
      <b>מרווח (margin)</b> = הסכום שהברוקר "נועל" כדי לפתוח את העסקה. הוא לא הסיכון: הסיכון נקבע לפי המרחק לסטופ.</p>
      <p class="muted">ברירות המחדל הן המפרט הנפוץ אצל ברוקרים, לא בהכרח שלך. מעדכנים ב-MT5: Market Watch ← קליק ימני על הסימבול ← Specification ← Contract size. מרווח: מה שאמרת (זהב 10$, ביטקוין 50$ ל-0.01). לנכס בלי ערך מוצגת הערכה מנכס דומה, מסומנת ~.</p>
      <div class="row"><span>גודל החשבון ($)</span><input id="spAcct" type="number" min="0" step="100" value="${account() || ''}" placeholder="אין מקור: הזן"><span class="muted">לחישוב לוטים ל-1% סיכון</span></div>
      <table class="evo-tbl spec-tbl"><thead><tr><th>נכס</th><th>סימבול</th><th>גודל חוזה</th><th>0.01 לוט =</th><th>תנועה</th><th>רווח/הפסד ל-0.01</th><th>1 ATR שעה</th><th>מרווח ל-0.01 ($)</th><th>לוטים ל-1%</th></tr></thead><tbody id="spBody"></tbody></table>
      <h4 class="sec">מחשבון</h4>
      <div class="row">${this.assetSel('spA', S.focus)}<span>סיכון $</span><input id="spRisk" type="number" value="100" min="1" style="width:80px"><span>מרחק סטופ (במחיר)</span><input id="spStop" type="number" step="any" style="width:100px"><b id="spOut"></b></div>
      <p class="muted">מקורות המחקר: ${SPEC_SRC.join(' · ')}. ערכים שעדכנת נשמרים בדפדפן (mdw.specs), וגם הערכים הקודמים נשמרים בהיסטוריה.</p>`, 'wide');
    const draw = () => {
      $('#spBody').innerHTML = ASSETS.filter(a => SPEC_DEF[a.id]).map(a => { const r = specRow(a.id), u = userSpec(a.id);
        return `<tr data-id="${a.id}"><td style="color:${a.color}"><b>${a.name}</b></td><td><input class="spSym" value="${esc(r.s.sym)}" style="width:80px"></td><td><input class="spSize" type="number" step="any" value="${r.s.size}" style="width:90px"></td><td>${esc(r.lotTxt)}</td><td>${esc(r.moveTxt)}</td><td><b>${r.perMove != null ? money(r.perMove) : 'אין מחיר'}</b></td><td>${r.perAtr != null ? money(r.perAtr) : 'אין מקור'}</td>
        <td><input class="spMargin" type="number" step="any" value="${u.margin != null ? u.margin : SPEC_DEF[a.id].margin != null ? SPEC_DEF[a.id].margin : ''}" placeholder="${r.margin ? '~' + r.margin.v.toFixed(1) : 'אין מקור'}" style="width:80px"></td><td>${r.lots ? (r.lots.lots >= 0.01 ? r.lots.lots.toFixed(2) : 'פחות מ-0.01') : '—'}</td></tr><tr class="note"><td colspan="9" class="muted">${esc(SPEC_DEF[a.id].note)}${r.margin && r.notional ? ` · שווי 0.01 לוט: ${money(r.notional)} · מינוף ${r.margin.est ? 'משוער' : 'משתמע'} 1:${Math.round(r.margin.lev)}` : ''}</td></tr>`; }).join('');
      $('#spBody').querySelectorAll('tr[data-id]').forEach(tr => { const id = tr.dataset.id;
        tr.querySelector('.spSym').onchange = e => { saveSpec(id, { sym: e.target.value.trim() || null }); draw(); };
        tr.querySelector('.spSize').onchange = e => { const v = +e.target.value; if (v > 0) saveSpec(id, { size: v }); draw(); };
        tr.querySelector('.spMargin').onchange = e => { const v = e.target.value === '' ? null : +e.target.value; saveSpec(id, { margin: v > 0 ? v : null }); draw(); }; });
      calc(); this.h.specsChanged && this.h.specsChanged();
    };
    const calc = () => { const id = $('#spA').value, m = market[id], st = $('#spStop'); if (!st.value && m && m.rep1h) st.value = +(m.rep1h.atr * 1.8).toPrecision(4);
      const r = lotsFor(id, +$('#spRisk').value, +st.value); $('#spOut').textContent = r ? `${r.lots >= 0.01 ? r.lots.toFixed(2) + ' לוט' : 'פחות מ-0.01 לוט: הסטופ רחב מדי לסיכון הזה'} · כל 0.01 לוט מסכן ${money(r.per)}` : 'אין מחיר לנכס'; };
    $('#spAcct').onchange = e => { saveAccount(+e.target.value); draw(); };
    $('#spA').onchange = () => { $('#spStop').value = ''; calc(); }; $('#spRisk').oninput = calc; $('#spStop').oninput = calc;
    draw();
  }

  // ---------- מעבדת האבולוציה ----------
  evo() {
    const S = this.S;
    this.open('מעבדת האבולוציה', `<p>כל כמה שניות נוצרת גרסה חדשה של אסטרטגיה: שינוי של פרמטר אחד (מוטציה) או שילוב של שתיים (הכלאה). כל גרסה נבדקת על 65% הראשונים של ההיסטוריה (אימון), ואז על 35% האחרונים שהיא לא ראתה (בדיקה). <b>מוכחת</b> = רווח בבדיקה מעל 0.05R עם 10 עסקאות לפחות. <b>התאמת-יתר</b> = נראית טוב באימון ונכשלת בבדיקה. עלות 0.05R לכל עסקה כלולה.</p>
      <div class="row"><span>נכס</span>${this.assetSel('eAsset', S.focus)}</div><div id="eBody"></div>`, 'wide');
    const draw = () => { const id = $('#eAsset').value, st = evoState(id), best = evoBest(id);
      $('#eBody').innerHTML = `<div class="stance ${best && best.proven ? 'long' : 'neu'}"><span>דור ${st.gen} · ${st.hall.length} מוכחות</span><b>${best ? esc(best.desc) : 'עוד אין'}</b></div>
      <table class="evo-tbl"><thead><tr><th>#</th><th>גרסה</th><th>אימון</th><th>בדיקה</th><th>עסקאות</th><th>מצב</th><th>איך נוצרה</th></tr></thead><tbody>${st.pop.map(x => `<tr><td>${x.id}</td><td>${esc(x.desc)}</td><td>${x.train.avgR.toFixed(2)}R</td><td class="${x.test.avgR > 0 ? 'ok' : 'bad'}">${x.test.avgR.toFixed(2)}R</td><td>${x.test.n}</td><td class="${x.proven ? 'ok' : x.overfit ? 'bad' : 'mid'}">${x.proven ? 'מוכחת' : x.overfit ? 'התאמת-יתר' : 'לא מוכחת'}</td><td>${esc(x.how)}</td></tr>`).join('')}</tbody></table>
      <h4 class="sec">יומן</h4><ol class="log">${st.log.slice(-15).reverse().map(l => `<li><time>${new Date(l.t).toLocaleTimeString('he-IL')}</time> #${l.id} ${esc(l.how)} → ${l.verdict} (${l.test.toFixed(2)}R/${l.n})</li>`).join('')}</ol>
      <p class="muted">גרסה מוכחת היא רק מועמדת: היא עברה מבחן אחד על נתונים שלא ראתה. לפני שימוש אמיתי צריך עוד תקופה ועוד נכסים.</p>`; };
    draw(); this.live = { go: draw, every: 3000, t: 0 }; $('#eAsset').onchange = draw;
  }

  // ---------- זיכרון: לקחים לאישור ----------
  memory() {
    const draw = () => { const L = lessons().slice().reverse();
      this.body.querySelector('#mList').innerHTML = L.map(l => `<div class="lesson-row ${l.status}"><p>${esc(l.text)}<small>${agentName(l.by)} · ${esc(l.src || '')} · ${new Date(l.t).toLocaleString('he-IL')}${l.evidence ? ' · ראיה: ' + esc(l.evidence) : ''}</small></p>${l.status === 'candidate' ? `<button class="b sm" data-ok="${l.id}">אשר</button><button class="b sm" data-no="${l.id}">דחה</button>` : `<small>${l.status === 'approved' ? 'מאושר' : 'נדחה (נשמר)'}</small>`}</div>`).join('') || '<p class="muted">עוד אין לקחים. הם מגיעים מהשיחות בחדרים ומהדיונים.</p>';
      this.body.querySelectorAll('[data-ok]').forEach(b => b.onclick = () => { setLesson(b.dataset.ok, 'approved'); draw(); });
      this.body.querySelectorAll('[data-no]').forEach(b => b.onclick = () => { setLesson(b.dataset.no, 'rejected'); draw(); }); };
    this.open('חדר הזיכרון · לקחים', `<p>כל מסקנה שמגובה בנתונים נכנסת לכאן כ"מועמדת". אתה מחליט: לאשר או לדחות. שום לקח לא נמחק: גם מה שנדחה נשמר עם תאריך ומקור.</p><div id="mList"></div>
      <h4 class="sec">מה המערכת כבר יודעת</h4><ul class="facts">${FACTS.map(f => `<li>${esc(f.text)}</li>`).join('')}</ul>`, 'wide');
    draw();
  }

  // ---------- עסקה חיה ----------
  trade() {
    const S = this.S, T = trades(), s = market[S.focus], h = s && s.rep1h;
    this.open('עסקה חיה במעקב', `<p>הזן עסקה אמיתית שאתה בה. שישה סוכנים בחדר "הגנה על ההון" יעקבו: R נוכחי, סטופ לכניסה ב-1R, מימוש חלקי ב-1.5R, סטופ נגרר (EMA13 − 0.25 ATR), אזהרה שעתיים לפני אירוע, וחציית EMA50 נגדך. הנתונים נשמרים רק בדפדפן שלך.</p>
      <div id="tOpen">${T.open.map(t => { const st = tradeStatus(t, nextEvent()), a = byId(t.asset); return `<div class="card"><h4 style="color:${a.color}">${a.name} · ${stanceHe(t.dir)} מ-${fmt(t.entry)} · סטופ ${fmt(t.stop)}</h4><div class="stance ${st.r >= 0 ? 'long' : 'short'}"><span>${st.r != null ? (st.r >= 0 ? '+' : '') + st.r.toFixed(2) + 'R' : 'אין מקור'}</span><b>מחיר ${fmt(st.price)} · ${st.dStop != null ? st.dStop.toFixed(2) + ' ATR מהסטופ' : ''}</b></div><ul>${[...st.warn.map(x => '⚠️ ' + x), ...st.rules.map(x => '✅ ' + x)].map(x => `<li>${esc(x)}</li>`).join('') || '<li>הכל לפי התוכנית</li>'}</ul><div class="row"><input id="ns_${t.id}" placeholder="סטופ חדש" inputmode="decimal"><button class="b sm" data-stop="${t.id}">עדכן סטופ</button><input id="cx_${t.id}" placeholder="מחיר יציאה" inputmode="decimal" value="${st.price ? +st.price.toFixed(4) : ''}"><button class="b sm" data-close="${t.id}">סגור עסקה</button></div></div>`; }).join('') || '<p class="muted">אין עסקה פתוחה.</p>'}</div>
      <h4 class="sec">עסקה חדשה</h4>
      <div class="row"><span>נכס</span>${this.assetSel('tA', S.focus)}<select id="tD"><option value="long">לונג</option><option value="short">שורט</option></select><input id="tE" placeholder="כניסה" inputmode="decimal" value="${h ? +h.price.toFixed(4) : ''}"><input id="tS" placeholder="סטופ" inputmode="decimal"><input id="tQ" placeholder="כמות (לא חובה)" inputmode="decimal"><button class="b" id="tGo">התחל מעקב</button></div>
      <h4 class="sec">עסקאות שנסגרו (${T.closed.length})</h4><ol class="log">${T.closed.slice(-10).reverse().map(t => `<li>${byId(t.asset).name} ${stanceHe(t.dir)} ${fmt(t.entry)} → ${fmt(t.exit)}: ${(t.r >= 0 ? '+' : '') + t.r.toFixed(2)}R</li>`).join('')}</ol>`, 'wide');
    $('#tGo').onclick = () => { const e = +$('#tE').value, st = +$('#tS').value, d = $('#tD').value; if (!e || !st || (d === 'long' ? st >= e : st <= e)) { this.toast('סטופ לא תקין: בלונג מתחת לכניסה, בשורט מעליה'); return; } openTrade({ asset: $('#tA').value, dir: d, entry: e, stop: st, size: +$('#tQ').value || null }); this.trade(); };
    this.body.querySelectorAll('[data-stop]').forEach(b => b.onclick = () => { const v = +$('#ns_' + b.dataset.stop).value; if (v) { updateTrade(b.dataset.stop, { stop: v }); this.trade(); } });
    this.body.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { const v = +$('#cx_' + b.dataset.close).value; if (v) { closeTrade(b.dataset.close, v, 'ידני'); this.trade(); } });
  }

  // ---------- ביצועים ----------
  perf() {
    const S = this.S;
    this.open('ביצועים ודיוק', `<p>כל סוכן שנותן כיוון נבדק על העבר: חוזרים לנקודות בעבר, שואלים אותו מה הוא אומר, ובודקים מה קרה 24 שעות אחר כך. "צדק" = המחיר זז יותר מרבע ATR בכיוון שאמר. בנוסף נשמרת תחזית חיה כל שעה ונבדקת אחרי 24 שעות. הדיוק הופך למשקל בהצבעה (0.5 עד 1.5), מכווץ לכיוון 1 כשהמדגם קטן.</p>
      <div class="row"><span>נכס</span><select id="pA"><option value="">כל הנכסים</option>${ASSETS.map(a => `<option value="${a.id}"${a.id === S.focus ? ' selected' : ''}>${a.name}</option>`).join('')}</select><span class="muted" id="pProg"></span></div>
      <table class="evo-tbl" id="pT"></table><div id="pV"></div>`, 'wide');
    const draw = () => { const id = $('#pA').value || undefined, lg = league(id), vs = verdictStats();
      $('#pProg').textContent = HIST.ready ? 'דיוק היסטורי: מוכן' : `מחשב דיוק היסטורי: ${HIST.done}/${HIST.total || '?'}`;
      $('#pT').innerHTML = `<thead><tr><th>#</th><th>סוכן</th><th>חדר</th><th>צדק</th><th>מדגם</th><th>משקל</th></tr></thead><tbody>${lg.map((x, i) => { const g = agentById(x.id); return `<tr><td>${i + 1}</td><td style="color:${g.color}">${g.name} · ${g.short}</td><td>${roomById(g.room).name}</td><td class="${x.p > 0.5 ? 'ok' : 'bad'}">${Math.round(x.p * 100)}%</td><td>${x.n}</td><td>×${x.w.toFixed(2)}</td></tr>`; }).join('')}</tbody>`;
      $('#pV').innerHTML = `<div class="card"><h4>פסקי הוועדה</h4><p>${vs.n ? `${vs.h}/${vs.n} צדקו (${Math.round(vs.h / vs.n * 100)}%). ${Object.entries(vs.byV).map(([k, x]) => `${k}: ${x.h}/${x.n}`).join(' · ')}` : 'עוד אין פסקים שנבדקו.'} ${vs.pending} ממתינים ל-24 שעות.</p></div><p class="muted">50% זה מטבע. מדגם מתחת ל-30 הוא רמז, לא הוכחה.</p>`; };
    draw(); this.live = { go: draw, every: 3000, t: 0 }; $('#pA').onchange = draw;
  }

  // ---------- פרסום ----------
  publish() {
    const id = this.S.focus, a = byId(id), s = market[id], h = s && s.rep1h;
    if (!h) { this.open('ניתוח לפרסום', '<p>אין מקור.</p>'); return; }
    const vs = AGENTS.filter(x => PRICE_LENSES.has(x.lens)).map(x => viewOf(x.id, id)), L = vs.filter(v => v.stance === 'long').length, Sh = vs.filter(v => v.stance === 'short').length;
    const ex = viewOf('exit', id), sig = viewOf('sig', id), q = viewOf('qual', id), tm = viewOf('tm', id);
    const text = [`${a.name} · ${new Date().toLocaleString('he-IL')}`, `מחיר ${fmt(h.price)} (מקור: ${s.src})`, `מגמה בשעה: ${h.trend === 'up' ? 'עולה' : h.trend === 'down' ? 'יורדת' : 'דשדוש'}, RSI ${h.rsi.toFixed(0)}, ATR ${fmt(h.atr)}`, `תמיכה ${fmt(h.lv.sup[0] && h.lv.sup[0].p)} · התנגדות ${fmt(h.lv.res[0] && h.lv.res[0].p)}`, `עמדות ${vs.length} סוכנים: ${L} לונג, ${Sh} שורט`, sig.headline, q.headline, tm.headline, `תוכנית לדוגמה: ${ex.headline}`, 'ניתוח לימודי ממנוע חוקים. לא ייעוץ השקעות.'].join('\n');
    this.open('ניתוח לפרסום · ' + a.name, `<p>טקסט מוכן להעתקה. כל מספר מגיע מהנרות ומהמקור שמצוין.</p><textarea id="pubT" rows="12" style="width:100%">${esc(text)}</textarea><div class="row"><button class="b" id="pubC">העתק</button>${navigator.share ? '<button class="b" id="pubS">שתף</button>' : ''}</div>`);
    $('#pubC').onclick = async () => { try { await navigator.clipboard.writeText($('#pubT').value); this.toast('הועתק'); } catch (e) { $('#pubT').select(); document.execCommand('copy'); } };
    if ($('#pubS')) $('#pubS').onclick = () => navigator.share({ title: 'MultiDesk · ' + a.name, text: $('#pubT').value }).catch(() => {});
  }

  // ---------- שחזור ----------
  replay() {
    const S = this.S, id = S.focus, real = realOf(id), info = S.replayInfo;
    if (!real || !real.k1h) { this.open('מצב שחזור', '<p>אין נתונים.</p>'); return; }
    const n = real.k1h.length;
    this.open('מצב שחזור', `<p>מחזירים את ${byId(id).name} לנקודה בעבר. כל הסוכנים מנתחים רק את מה שהיה ידוע אז, ואתה רואה את העמדות שלהם. אחר כך חושפים מה קרה ב-24 השעות הבאות ובודקים מי צדק. ההתראות והתחזיות לא נשמרות בזמן שחזור.</p>
      <div class="row"><span>נכס</span>${this.assetSel('rA', id)}<span>כמה שעות אחורה</span><input id="rH" type="range" min="25" max="${Math.max(30, n - 130)}" value="${info && info.asset === id ? n - 1 - info.idx : 72}"><b id="rHv"></b></div>
      <div class="row"><button class="b big" id="rGo">${inReplay(id) ? 'שחזר לנקודה הזו' : 'התחל שחזור'}</button><button class="b" id="rRev"${info && info.asset === id && !info.revealed ? '' : ' disabled'}>חשוף מה קרה</button><button class="b" id="rEnd"${inReplay(id) ? '' : ' disabled'}>חזרה להווה</button></div><div id="rOut"></div>`, 'wide');
    const upd = () => { const hrs = +$('#rH').value; $('#rHv').textContent = `${hrs} שעות · ${new Date(real.k1h[n - 1 - hrs].t).toLocaleString('he-IL', { weekday: 'short', day: 'numeric', month: 'numeric', hour: '2-digit' })}`; };
    $('#rH').oninput = upd; upd(); $('#rA').onchange = e => { this.h.setFocus(e.target.value); this.replay(); };
    const show = () => { const inf = S.replayInfo; if (!inf || inf.asset !== id) return; $('#rOut').innerHTML = `<div class="stance ${inf.revealed ? (inf.move > 0 ? 'long' : 'short') : 'neu'}"><span>${inf.revealed ? 'אחרי 24 שעות: ' + (inf.move >= 0 ? '+' : '') + inf.move.toFixed(2) + ' ATR' : 'העתיד מוסתר'}</span><b>${inf.revealed ? `${inf.right}/${inf.total} סוכנים צדקו` : `${inf.views.filter(v => v.stance === 'long').length} לונג · ${inf.views.filter(v => v.stance === 'short').length} שורט`}</b></div><table class="evo-tbl"><tbody>${inf.views.filter(v => v.stance !== 'neutral').map(v => { const g = agentById(v.agent), ok = inf.revealed ? (Math.abs(inf.move) > 0.25 && Math.sign(inf.move) === (v.stance === 'long' ? 1 : -1)) : null; return `<tr><td style="color:${g.color}">${g.name} · ${g.short}</td><td>${stanceHe(v.stance)} ${v.conf}%</td><td>${esc(v.headline)}</td><td class="${ok == null ? 'mid' : ok ? 'ok' : 'bad'}">${ok == null ? '?' : ok ? 'צדק' : 'טעה'}</td></tr>`; }).join('')}</tbody></table>`; };
    $('#rGo').onclick = () => { const idx = n - 1 - +$('#rH').value; setReplay(id, idx); const views = AGENTS.filter(x => PRICE_LENSES.has(x.lens)).map(x => viewOf(x.id, id)); const inf = { asset: id, idx, at: real.k1h[idx].t, views, revealed: false }; this.h.onReplay(inf); this.replay(); show(); };
    $('#rRev').onclick = () => { const inf = S.replayInfo, k = realOf(inf.asset).k1h, p0 = k[inf.idx].c, p1 = (k[inf.idx + 24] || k[k.length - 1]).c, a = market[inf.asset].rep1h.atr; inf.move = (p1 - p0) / a; inf.revealed = true; inf.total = inf.views.filter(v => v.stance !== 'neutral').length; inf.right = inf.views.filter(v => v.stance !== 'neutral' && Math.abs(inf.move) > 0.25 && Math.sign(inf.move) === (v.stance === 'long' ? 1 : -1)).length; this.h.onReplay(inf); this.replay(); show(); };
    $('#rEnd').onclick = () => { exitReplay(id); this.h.onReplay(null); this.replay(); };
    show();
  }

  help() {
    this.open('איך משחקים', `
      <ul class="facts">
        <li><b>הסתכלות:</b> גרירה עם האצבע או העכבר.</li>
        <li><b>הליכה:</b> הקשה על הרצפה, הג׳ויסטיק בפינה (מגע), או WASD / חיצים במקלדת. Shift = ריצה.</li>
        <li><b>💲 מפרט חוזים:</b> כמה שווה 0.01 לוט בכל נכס ב-MT5, כמה כסף זז על כל תנועה, מרווח, וכמה לוטים לסכן 1%. הלוח תלוי בלובי ובכל חדר. מעדכנים לפי הברוקר שלך.</li>
        <li><b>מעבר בין חדרים:</b> הכפתורים למטה, או הקשה על השלט מעל דלת.</li>
        <li><b>מחשב של סוכן:</b> הקשה על הסוכן או על המחשב שלו פותחת את המסך שלו: מה הוא מנתח, על מה הוא מסתכל, הטיעון, החיזוק, מה הוא רואה אחרת ויומן הסריקה החי.</li>
        <li><b>דיון:</b> הקשה על השולחן בכל חדר. אפשר לשאול כל סוכן, לחבר שניים לוויכוח, או להשוות ביניהם. ההצבעה משוקללת לפי דיוק בעבר.</li>
        <li><b>שיחות חיות:</b> הסוכנים מדברים כל הזמן: מחזקים, מבקרים בצורה בונה ומסיקים מסקנות. 💬 למעלה מציג הכל. לפעמים סוכן קם והולך לשאול מומחה בחדר אחר.</li>
        <li><b>לקחים:</b> מסקנה שמגובה בנתונים מגיעה לחדר הזיכרון ומחכה לאישור שלך.</li>
        <li><b>12 חדרים:</b> מסחר, חדשות, מכונת הזמן, סיכונים, איתותים, אבולוציה, זיכרון, הגנה על ההון, אקדמיה, ביצועים, זירה, ולובי. 🗺️ מפה, 🎬 מצלמה קולנועית, ⚙️ צליל וקול.</li>
        <li><b>לוחות ומסכים:</b> הקשה פותחת אותם בגדול. בחירת נכס בראש המסך משנה את כל המסכים במתחם.</li>
        <li><b>לוח מודעות (לובי):</b> הערות שלך שהסוכנים קוראים ומזכירים.</li>
      </ul>
      <p class="muted">הנתונים: Binance / Bybit לקריפטו, לזהב ולכסף, ו-Yahoo דרך פרוקסי למדדים. אם אין מקור חי, קובץ הנרות באתר (מתעדכן אוטומטית, באיחור). אין מקור = "אין מקור".</p>`);
  }
}
void fmt; void market; void FAMS; void ASKS;
