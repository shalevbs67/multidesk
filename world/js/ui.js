// ממשק: חלונות שנפתחים בלחיצה (מחשב של סוכן, לוח, מסך, שולחן הדיונים, לוח מודעות, השוואה) וחלון הדיון החי.
import { AGENTS, agentById, viewOf, stanceHe, G } from './agents.js';
import { ASSETS, byId, market, morning } from './data.js';
import { Debate, agentName } from './debate.js';
import { notes, addNote, archiveNote, FACTS } from './knowledge.js';
import { fmt } from './ta.js';
import * as D from './draw.js';

const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const stCls = s => s === 'long' ? 'long' : s === 'short' ? 'short' : 'neu';
const KIND = { open: 'פתיחה', argue: 'טיעון', support: 'חיזוק', challenge: 'התנגדות', reply: 'תשובה', concede: 'שינוי עמדה', evidence: 'ראיה מהעבר', constraint: 'תנאי סיכון', note: 'מהלוח שלך', question: 'שאלה', answer: 'תשובה', vote: 'הצבעה', summary: 'סיכום', system: '' };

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
    const v = viewOf(id, assetId, id === 'devil' ? AGENTS.filter(a => a.room === 'trade' && a.id !== 'devil').map(a => viewOf(a.id, assetId)) : undefined);
    this.open(`${ag.name} · ${ag.role}`, `
      <div class="ag-head" style="--c:${ag.color}"><div class="av">${ag.name[0]}</div><div><b>${ag.name}</b> · ${ag.role}<p>${esc(ag.desc)}</p></div></div>
      <div class="row">${this.assetSel('agAsset', assetId)}<button class="b" id="agAsk">שאל ${G(ag, 'אותו', 'אותה')}</button><button class="b" id="agTable">קרא לשולחן</button></div>
      <canvas id="agCv" width="1600" height="1000" class="cv"></canvas>
      <div class="stance ${stCls(v.stance)}"><span>${stanceHe(v.stance)} · ביטחון ${v.conf}%</span><b>${esc(v.headline)}</b></div>
      <div class="cards">
        <div class="card"><h4>הטיעון</h4><ul>${v.args.map(a => `<li>${esc(a)}</li>`).join('')}</ul></div>
        <div class="card"><h4>החיזוק</h4><p>${esc(v.reinforce || '—')}</p></div>
        <div class="card"><h4>מה ${G(ag, 'הוא', 'היא')} ${G(ag, 'רואה', 'רואה')} אחרת</h4><p>${esc(v.different || '—')}</p></div>
        <div class="card"><h4>מה יבטל את זה</h4><p>${esc(v.invalid || '—')}</p></div>
        ${v.note ? `<div class="card note"><h4>מההערה שלך</h4><p>${esc(v.note)}</p></div>` : ''}
      </div>
      <div class="row"><span>השווה עם</span>${this.agentSel('cmpWith', id === 'risk' ? 'devil' : 'risk', id)}<button class="b" id="cmpGo">השווה</button><button class="b" id="conGo">חבר לוויכוח</button></div>
      <h4 class="sec">יומן סריקה (חי)</h4><ol class="log" id="agLog"></ol>
      <p class="src">מקור: ${esc(v.src || 'אין מקור')}. מנוע חוקים, לא בינה מלאכותית. כל מספר מחושב מהנרות.</p>`, 'wide');
    const draw = () => { const vv = viewOf(id, $('#agAsset').value, id === 'devil' ? AGENTS.filter(a => a.room === 'trade' && a.id !== 'devil').map(a => viewOf(a.id, $('#agAsset').value)) : undefined); D.agentScreen($('#agCv').getContext('2d'), 1600, 1000, ag, vv, S.logs[id] || []); $('#agLog').innerHTML = (S.logs[id] || []).slice(-12).reverse().map(l => `<li><time>${new Date(l.t).toLocaleTimeString('he-IL')}</time> <i class="${stCls(l.stance)}"></i>${esc(l.text)}</li>`).join(''); };
    draw(); this.live = { go: draw, every: 1500, t: 0 };
    $('#agAsset').onchange = () => this.agent(id, $('#agAsset').value);
    $('#agAsk').onclick = () => this.askBox(id, $('#agAsset').value);
    $('#agTable').onclick = () => this.startDebate($('#agAsset').value, AGENTS.filter(a => a.room === 'trade').map(a => a.id).concat(ag.room !== 'trade' ? [id] : []));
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
  table() {
    const S = this.S, trade = AGENTS.filter(a => a.room === 'trade'), others = AGENTS.filter(a => a.room !== 'trade');
    this.open('שולחן הדיונים', `
      <p>בחר נכס ומי משתתף. הסוכנים יציגו עמדה, יתווכחו, יחזקו זה את זה, ישנו עמדה כשמשכנעים אותם, ויצביעו. אפשר להתערב בכל רגע.</p>
      <div class="row"><span>נכס</span>${this.assetSel('dAsset', S.focus)}<span>מהירות</span><select id="dSpeed"><option value="0.7">רגועה</option><option value="1" selected>רגילה</option><option value="1.8">מהירה</option></select></div>
      <div class="who">${[...trade, ...others].map(a => `<label style="--c:${a.color}"><input type="checkbox" value="${a.id}" ${a.room === 'trade' ? 'checked' : ''}><b>${a.name}</b><small>${a.short}${a.room !== 'trade' ? ' · מוזמן' : ''}</small></label>`).join('')}</div>
      <div class="row"><button class="b big" id="dGo">התחל דיון</button><button class="b" id="dSit">שב בראש השולחן</button></div>`);
    $('#dGo').onclick = () => { const ids = [...this.body.querySelectorAll('.who input:checked')].map(i => i.value); if (ids.length) this.startDebate($('#dAsset').value, ids, { speed: +$('#dSpeed').value }); };
    $('#dSit').onclick = () => { this.close(); this.h.sit(); };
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
      if (m.kind === 'vote') html = `<div class="msg sys"><b>הצבעה</b><div class="votes">${(m.votes || []).map(v => `<span class="pill ${stCls(v.stance)}">${agentName(v.id)}: ${stanceHe(v.stance)} ${v.conf}%${v.changed ? ' ↺' : ''}</span>`).join('')}</div></div>`;
      else if (m.kind === 'summary') { const r = m.result; html = `<div class="msg summary"><div class="vd ${r.v === 'לבצע' ? 'go' : r.v === 'לחכות' ? 'wait' : 'no'}">${r.v}</div><p>${esc(m.text)}</p><div class="bar"><i class="l" style="width:${r.L / (r.L + r.S + r.N || 1) * 100}%"></i><i class="n" style="width:${r.N / (r.L + r.S + r.N || 1) * 100}%"></i><i class="s" style="width:${r.S / (r.L + r.S + r.N || 1) * 100}%"></i></div></div>`; }
      else if (m.who === 'system') html = `<div class="msg sys">${esc(m.text)}</div>`;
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
    const showAsset = ['wall', 'm5', 'bLevels', 'bScen', 'bBT', 'bBT2', 'cone', 'bPos', 'tiles'].includes(sf.id);
    this.open(sf.title || 'מסך', `${showAsset ? `<div class="row"><span>נכס</span>${this.assetSel('sfAsset', this.S.focus)}<span class="muted">החלפת נכס משנה את כל המסכים והלוחות במתחם</span></div>` : ''}
      <canvas id="sfCv" width="${sf.canvas.width}" height="${sf.canvas.height}" class="cv"></canvas>${extra}${this.explain(sf.id)}`, 'wide');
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

  help() {
    this.open('איך משחקים', `
      <ul class="facts">
        <li><b>הסתכלות:</b> גרירה עם האצבע או העכבר.</li>
        <li><b>הליכה:</b> הקשה על הרצפה, הג׳ויסטיק בפינה (מגע), או WASD / חיצים במקלדת. Shift = ריצה.</li>
        <li><b>מעבר בין חדרים:</b> הכפתורים למטה, או הקשה על השלט מעל דלת.</li>
        <li><b>מחשב של סוכן:</b> הקשה על הסוכן או על המחשב שלו פותחת את המסך שלו: מה הוא מנתח, על מה הוא מסתכל, הטיעון, החיזוק, מה הוא רואה אחרת ויומן הסריקה החי.</li>
        <li><b>דיון:</b> הקשה על השולחן בחדר המסחר. אפשר לשאול כל סוכן, לחבר שניים לוויכוח, או להשוות ביניהם.</li>
        <li><b>לוחות ומסכים:</b> הקשה פותחת אותם בגדול. בחירת נכס בראש המסך משנה את כל המסכים במתחם.</li>
        <li><b>לוח מודעות (לובי):</b> הערות שלך שהסוכנים קוראים ומזכירים.</li>
      </ul>
      <p class="muted">הנתונים: Binance / Bybit לקריפטו, לזהב ולכסף, ו-Yahoo דרך פרוקסי למדדים. אם אין מקור חי, קובץ הנרות באתר (מתעדכן אוטומטית, באיחור). אין מקור = "אין מקור".</p>`);
  }
}
void fmt; void market;
