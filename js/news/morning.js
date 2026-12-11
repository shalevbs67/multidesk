/* חדשות · ניתוח וחדשות הבוקר (מתוך analyses.json) */
/* ===== ניתוח וחדשות הבוקר (מתוך analyses.json) בסקטור מרכז ובסקטור חדשות ===== */
function mbVC(v){return v==='לבצע'?'b-w':v==='לוותר'?'b-hi':'b-md';}
function mbT(t){try{return new Date(t).toLocaleString('he-IL',{timeZone:'Asia/Jerusalem',weekday:'short',day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'});}catch(e){return '';}}
function mbOpen(a){AG.a=a;switchSector('agents',document.querySelector('[data-sec=agents]'));}
function morningHTML(full){const d=AG.d;if(!d||!d.assets)return '';const now=Date.now(),up=d.updated?+new Date(d.updated):0,old=!up||now-up>30*36e5;
 const A=['XAUUSD','BTCUSD'].filter(k=>d.assets[k]).map(k=>{const x=d.assets[k],r=x.risk||{},m=x.macro||{},t=x.technical||{};
  return `<div class="card" style="margin:0"><div class="card-header"><h3>${esc(x.name||k)} · ${fmtP(+x.price)}</h3><span class="badge ${mbVC(r.verdict)}">${esc(r.verdict||'-')}</span></div>
  <p class="muted small" style="margin-bottom:6px">מגמה: ${esc(t.trend||'')} · סיכון ${esc(r.risk_level||'')}</p>
  <div class="doc"><p>${esc(full?(t.summary||''):(m.key||''))}</p>${full?`<p><b class="ac">מאקרו:</b> ${esc(m.key||'')}</p><p><b class="ac">התוכנית:</b> ${esc(r.plan||'')}</p>`:''}</div>
  <div class="hero-cta" style="margin-top:8px"><button class="mini-btn" onclick="mbOpen('${k}')">לניתוח המלא בחדר הניתוחים</button></div></div>`;}).join('');
 const ev=(d.events||[]).filter(e=>+new Date(e.t)>now-3*36e5).slice(0,full?8:3).map(e=>`<div class="srow" style="cursor:default"><span class="badge ${e.imp==='גבוה'?'b-hi':'b-md'}">${esc(e.imp||'')}</span><span class="muted small" style="min-width:92px">${esc(mbT(e.t))}</span><span class="small">${esc(e.e||'')}</span></div>`).join('');
 const N=(Array.isArray(d.news)&&d.news.length?d.news:(d.sources||[]).map(x=>({h:x.t,u:x.u}))).slice(0,full?12:5);
 const nw=N.map(x=>`<div class="srow" style="cursor:default"><span class="small">📰 ${x.u?`<a href="${esc(x.u)}" target="_blank" rel="noopener" style="color:inherit">${esc(x.h||'')}</a>`:esc(x.h||'')}</span>${x.s?`<span class="muted small" style="margin-inline-start:auto">${esc(x.s)}</span>`:''}</div>`).join('');
 return `<div class="card" id="mbCard"><div class="card-header"><h3>☀️ ניתוח וחדשות הבוקר</h3><span class="muted small">עודכן ${esc(mbT(d.updated))}${old?' · <span class="badge b-hi">ישן, ממתין לעדכון</span>':''}</span></div>
 <div class="two-col">${A}</div>
 ${ev?`<h4 style="margin:12px 0 4px">אירועים קרובים</h4>${ev}`:''}
 ${nw?`<h4 style="margin:12px 0 4px">חדשות הבוקר</h4>${nw}`:''}
 ${full&&d.note?`<p class="muted small" style="margin-top:10px">${esc(d.note)}</p>`:''}
 <p class="muted small" style="margin-top:8px">ניתוח לימודי על נתונים מהרשת. לא ייעוץ השקעות.</p></div>`;}
function mbPaint(){const b=$('mbNews');if(!b)return;if(!AG.d){b.innerHTML='';hj('analyses.json?t='+Date.now()).then(d=>{AG.d=d;AG.t=Date.now();if($('mbNews'))$('mbNews').innerHTML=morningHTML(true);if(currentSector==='home')homePaint();}).catch(()=>{});return;}b.innerHTML=morningHTML(true);}
/* האם מותר להשתמש בניתוח הבוקר עבור רגע מסוים: רק אם הניתוח כבר היה קיים אז */
function cmtAnaOk(t){return !!(AG.d&&AG.d.updated&&t>=+new Date(AG.d.updated)-36e5&&t<=+new Date(AG.d.updated)+30*36e5);}
