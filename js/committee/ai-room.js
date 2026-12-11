/* ועדה · חדר ניתוחים AI ובדיקת פוזיציה */
// ===== חדר ניתוחים AI (סקילים: טכני, מאקרו, תרחישים, סיכון ושור מול דוב) =====
const AG={d:null,a:'XAUUSD',tab:'sum',err:'',t:0,view:'live'};
async function agLoad(force){if(!force&&AG.d&&Date.now()-AG.t<3e5){agRender();return;}
 const r=$('agRoot');if(r&&!AG.d)r.innerHTML='<div class="card muted">טוען ניתוחים…</div>';
 try{AG.d=await hj('analyses.json?t='+Date.now());AG.t=Date.now();AG.err='';}catch(e){AG.err='לא הצלחתי לטעון את קובץ הניתוחים';}
 try{if(!HM.t||Date.now()-HM.t>6e4)homeLoad().then(()=>{if(currentSector==='agents')agRender();});}catch(e){}
 agRender();}
function agAgo(t){const m=Math.round((Date.now()-new Date(t))/6e4);if(m<1)return 'הרגע';if(m<60)return 'לפני '+m+' דק׳';const h=Math.round(m/60);return h<48?'לפני '+h+' שע׳':'לפני '+Math.round(h/24)+' ימים';}
function agWhen(t){const d=new Date(t);return d.toLocaleString('he-IL',{weekday:'short',day:'numeric',month:'numeric',hour:'2-digit',minute:'2-digit'});}
function agLeft(t){const m=Math.round((new Date(t)-Date.now())/6e4);if(m<0)return '';if(m<60)return 'בעוד '+m+' דק׳';const h=Math.floor(m/60);return 'בעוד '+(h<48?h+' שע׳':Math.round(h/24)+' ימים');}
function agVb(v){return v==='לבצע'?'b-w':v==='לוותר'?'b-hi':'b-md';}
function agImp(i){return i==='חיובי'?'b-w':i==='שלילי'?'b-hi':'b-lo';}
function agLive(k){const q=HM.q&&HM.q[k];return q?q.p:null;}
function agMkt(){const D=AG.d;
 if(!D)return `<div class="card"><p>${esc(AG.err||'טוען ניתוחים…')}</p><button class="action-btn" onclick="agLoad(1)">נסה שוב</button></div>`;
 const A=D.assets[AG.a]||D.assets[Object.keys(D.assets)[0]],live=agLive(AG.a),dp=live?((live-A.price)/A.price*100):null;
 const ev=(D.events||[]).filter(e=>new Date(e.t)>Date.now()-36e5);
 const TABS=[['sum','סיכום'],['tech','ניתוח טכני'],['macro','מאקרו'],['scen','תרחישים'],['risk','שור מול דוב']];
 let h=`<div class="card"><div class="card-header"><h3>הניתוח האחרון</h3><span class="muted small">עודכן ${esc(agWhen(D.updated))} · ${esc(agAgo(D.updated))}</span></div>
 <div class="ac-tabs">${Object.keys(D.assets).map(k=>`<button class="tf-btn ${k===AG.a?'active':''}" onclick="AG.a='${k}';agRender()">${esc(D.assets[k].name)}</button>`).join('')}</div>
 <div class="grid-auto"><div class="g-box"><div class="muted small">פסק דין מנהל הסיכונים</div><div style="font-size:1.5rem;font-weight:800;margin:4px 0"><span class="badge ${agVb(A.risk.verdict)}" style="font-size:1.1rem">${esc(A.risk.verdict)}</span></div><div class="muted small">רמת סיכון: <b>${esc(A.risk.risk_level)}</b></div></div>
 <div class="g-box"><div class="muted small">מחיר בזמן הניתוח ← עכשיו</div><div style="font-size:1.25rem;font-weight:800;margin:4px 0">${fmtP(A.price)} ← ${live?fmtP(live):'—'}</div><div class="small ${dp==null?'muted':dp>=0?'up':'dn'}" style="color:${dp==null?'':dp>=0?'var(--green)':'var(--red)'}">${dp==null?'מחיר חי נטען…':(dp>=0?'+':'')+dp.toFixed(2)+'% מאז הניתוח'}</div></div></div></div>`;
 h+=`<div class="ac-tabs">${TABS.map(t=>`<button class="tf-btn ${AG.tab===t[0]?'active':''}" onclick="AG.tab='${t[0]}';agRender()">${t[1]}</button>`).join('')}</div>`;
 const T=A.technical,M=A.macro,R=A.risk;
 if(AG.tab==='sum'){h+=`<div class="card"><h3 style="margin-bottom:8px">בשורה אחת</h3><p class="doc">${esc(R.verdict_why)}</p><p class="doc"><b class="ac">התוכנית:</b> ${esc(R.plan)}</p></div>
 <div class="card"><h3 style="margin-bottom:8px">אירועים קרובים</h3>${ev.length?ev.map(e=>`<div style="display:flex;justify-content:space-between;gap:8px;padding:7px 0;border-bottom:1px solid var(--border)"><span>${esc(e.e)}</span><span class="small muted" style="white-space:nowrap">${esc(agWhen(e.t))} ${agLeft(e.t)?'· <b>'+esc(agLeft(e.t))+'</b>':''}</span></div>`).join(''):'<p class="muted small">אין אירועים קרובים ברשימה</p>'}</div>
 <div class="card"><h3 style="margin-bottom:8px">תרחישים בקצרה</h3>${A.scenarios.map(s=>`<div style="margin:6px 0"><div style="display:flex;justify-content:space-between" class="small"><b>${esc(s.n)}</b><span>${s.p}%</span></div><div style="height:8px;background:var(--bg-input);border-radius:6px;overflow:hidden"><div style="height:100%;width:${s.p}%;background:${s.n==='שורי'?'var(--green)':s.n==='דובי'?'var(--red)':'var(--accent)'}"></div></div></div>`).join('')}<p class="muted small" style="margin-top:6px">ההסתברויות הן הערכה של הניתוח, לא חישוב סטטיסטי.</p></div>`;}
 if(AG.tab==='tech'){h+=`<div class="card"><div class="card-header"><h3>ניתוח טכני</h3><span class="badge b-lo">${esc(T.trend)}</span></div><p class="doc">${esc(T.summary)}</p></div>
 <div class="two-col"><div class="card"><h3 style="margin-bottom:8px;color:var(--red)">התנגדויות (תקרות)</h3>${T.resistance.map(x=>`<div class="g-box" style="margin:5px 0">${esc(x)}</div>`).join('')}</div><div class="card"><h3 style="margin-bottom:8px;color:var(--green)">תמיכות (רצפות)</h3>${T.support.map(x=>`<div class="g-box" style="margin:5px 0">${esc(x)}</div>`).join('')}</div></div>
 <div class="card"><h3 style="margin-bottom:8px">אינדיקטורים</h3>${T.indicators.map(i=>`<div class="g-box" style="margin:6px 0"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(i.n)}</b><span class="ac">${esc(i.v)}</span></div><div class="muted small" style="margin-top:4px">${esc(i.what)}</div></div>`).join('')}</div>
 <div class="card"><h3 style="margin-bottom:4px">פיבונאצ׳י</h3><p class="muted small" style="margin-bottom:8px">${esc(T.fib.from)}. רמות תיקון שבהן המחיר נוטה לעצור.</p><div class="grid-auto" style="grid-template-columns:repeat(auto-fit,minmax(110px,1fr))">${T.fib.levels.map(l=>`<div class="g-box" style="text-align:center"><div class="muted small">${esc(l[0])}</div><b>${fmtP(l[1])}</b></div>`).join('')}</div></div>
 <div class="card"><h3 style="margin-bottom:8px">מבט אסטרטגיית CEO</h3><p class="doc">${esc(T.ceo)}</p></div>`;}
 if(AG.tab==='macro'){h+=`<div class="card"><h3 style="margin-bottom:8px">התמונה הגדולה</h3><p class="doc">${esc(M.summary)}</p></div>
 <div class="card"><h3 style="margin-bottom:8px">מה מזיז את המחיר</h3>${M.drivers.map(d=>`<div class="g-box" style="margin:6px 0"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(d.n)}</b><span class="badge ${agImp(d.impact)}">${esc(d.impact)}</span></div><div class="muted small" style="margin-top:4px">${esc(d.why)}</div></div>`).join('')}</div>
 <div class="card"><h3 style="margin-bottom:8px">הנקודה המרכזית</h3><p class="doc">${esc(M.key)}</p></div>`;}
 if(AG.tab==='scen'){h+=A.scenarios.map(s=>`<div class="card"><div class="card-header"><h3>${esc(s.n)}</h3><span class="badge ${s.n==='שורי'?'b-w':s.n==='דובי'?'b-hi':'b-md'}">${s.p}%</span></div><div class="doc"><p><b class="ac">מה יגרום לזה:</b> ${esc(s.trigger)}</p><p><b class="ac">איך זה ייראה:</b> ${esc(s.path)}</p><p><b class="ac">יעד:</b> ${esc(s.target)}</p><p><b class="ac">התרחיש מתבטל אם:</b> ${esc(s.invalid)}</p></div></div>`).join('');}
 if(AG.tab==='risk'){h+=`<div class="two-col"><div class="card"><h3 style="margin-bottom:8px;color:var(--green)">🐂 השור טוען</h3>${R.bull.map(x=>`<div class="g-box" style="margin:5px 0">${esc(x)}</div>`).join('')}</div><div class="card"><h3 style="margin-bottom:8px;color:var(--red)">🐻 הדוב טוען</h3>${R.bear.map(x=>`<div class="g-box" style="margin:5px 0">${esc(x)}</div>`).join('')}</div></div>
 <div class="card"><div class="card-header"><h3>⚖️ מנהל הסיכונים מכריע</h3><span class="badge ${agVb(R.verdict)}">${esc(R.verdict)}</span></div><p class="doc">${esc(R.verdict_why)}</p><p class="doc"><b class="ac">התוכנית:</b> ${esc(R.plan)}</p></div>`;}
 const H=(D.history||[]).slice().reverse();
 h+=`<div class="card"><div class="card-header"><h3>היסטוריית פסקי דין</h3><span class="muted small">למדידה: האם הניתוחים עוזרים?</span></div><div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse" class="small"><tr class="muted"><th style="text-align:right;padding:5px">תאריך</th><th style="text-align:right">נכס</th><th style="text-align:right">מחיר</th><th style="text-align:right">פסק דין</th><th style="text-align:right">מאז</th></tr>${H.map(x=>{const lv=agLive(x.a),c=lv?((lv-x.p)/x.p*100):null;return `<tr style="border-top:1px solid var(--border)"><td style="padding:5px">${esc(x.d)}</td><td>${esc((D.assets[x.a]||{}).name||x.a)}</td><td>${fmtP(x.p)}</td><td><span class="badge ${agVb(x.v)}">${esc(x.v)}</span> <span class="muted">${esc(x.bias||'')}</span></td><td style="color:${c==null?'':c>=0?'var(--green)':'var(--red)'}">${c==null?'—':(c>=0?'+':'')+c.toFixed(2)+'%'}</td></tr>`;}).join('')}</table></div></div>
 <div class="card"><h3 style="margin-bottom:6px">ניתוח חדש</h3><p class="doc">הניתוח מתעדכן אוטומטית כל בוקר. לניתוח עכשיו, כתוב לClaude בצ׳אט: <b>"הרץ ניתוח על זהב"</b> (או ביטקוין).</p><button class="mini-btn" onclick="agLoad(1)">רענן</button></div>
 <details class="card"><summary>מקורות (${(D.sources||[]).length})</summary><div class="doc">${(D.sources||[]).filter(s=>/^https:\/\//.test(s.u)).map(s=>`<div><a href="${esc(s.u)}" target="_blank" rel="noopener" class="ac">${esc(s.t)}</a></div>`).join('')}</div></details>
 <p class="muted small" style="text-align:center">${esc(D.note||'')}</p>`;
 return h;}
// ===== בדיקת פוזיציה: הסוכנים מתווכחים, מנהל הסיכונים מכריע =====
const PV={dir:'long',busy:false,cur:null};
function agRender(){const r=$('agRoot');if(!r)return;
 r.innerHTML=agTabs()+agBody();}
function pvNum(id){const v=parseFloat(String(($(id)||{}).value||'').replace(/,/g,''));return isFinite(v)?v:NaN;}
function pvHtml(){const keys=Object.keys(ASSET_PROFILES),P=PV.cur,rk=appData.risk||{};const hist=(appData.posReviews||[]).slice(0,12);
 const f=PV.form||{a:currentAsset in ASSET_PROFILES?currentAsset:'XAUUSD'};
 let h=`<div class="lx-hero"><div class="lx-orn">◆ ◆ ◆</div><div class="lx-title">הוועדה לבחינת עסקאות</div><p>מזינים עסקה. האנליסטים בודקים אותה על נתונים חיים, הסנגור והקטגור מתווכחים, ומנהל הסיכונים מכריע.</p></div>
 <div class="card"><h3 style="margin-bottom:12px">העסקה שלך</h3>
 <div class="lx-form">
  <label>נכס<select id="pvA">${keys.map(k=>`<option value="${k}" ${k===f.a?'selected':''}>${esc(ASSET_PROFILES[k].short||k)} · ${k}</option>`).join('')}</select></label>
  <label>כיוון<div class="lx-dir"><button type="button" class="L ${PV.dir==='long'?'on':''}" onclick="PV.dir='long';pvKeep();agRender()">▲ קנייה</button><button type="button" class="S ${PV.dir==='short'?'on':''}" onclick="PV.dir='short';pvKeep();agRender()">▼ מכירה</button></div></label>
  <label>כניסה<input id="pvE" inputmode="decimal" value="${esc(f.e||'')}" placeholder="ריק = מחיר נוכחי"></label>
  <label>סטופ<input id="pvS" inputmode="decimal" value="${esc(f.s||'')}" placeholder="חובה"></label>
  <label>יעד<input id="pvT" inputmode="decimal" value="${esc(f.t||'')}" placeholder="חובה"></label>
  <label>כמות (יחידות, לא חובה)<input id="pvQ" inputmode="decimal" value="${esc(f.q||'')}" placeholder="זהב: לוט 1 = 100 אונקיות"></label>
 </div>
 <label class="lx-form" style="display:block;margin-top:10px"><span class="small" style="color:#bfb8a8">למה אתה רוצה להיכנס? (לא חובה)</span><textarea id="pvW" rows="2" style="width:100%;margin-top:5px">${esc(f.w||'')}</textarea></label>
 <button class="lx-go" ${PV.busy?'disabled':''} onclick="pvRun()">${PV.busy?'הוועדה מתכנסת…':'⚖️ הגש לוועדה'}</button>
 <p class="muted small" style="margin-top:8px">${rk.capital>0?`חשבון $${fmtP(rk.capital)} · סיכון לעסקה ${rk.riskPct}% (מתוך "הגנה על ההון")`:'טיפ: הגדר גודל חשבון ב"הגנה על ההון" כדי לקבל גודל פוזיציה מומלץ.'}</p></div>`;
 if(PV.err)h+=`<div class="card" style="border-color:#f0616d"><p>${esc(PV.err)}</p></div>`;
 if(P)h+=pvResult(P);
 if(hist.length)h+=`<div class="card"><h3 style="margin-bottom:6px">פרוטוקולים קודמים</h3>${hist.map((x,i)=>`<div class="lx-row" onclick="PV.cur=appData.posReviews[${i}];agRender();window.scrollTo({top:0,behavior:'smooth'})"><span>${esc(ASSET_PROFILES[x.a]?ASSET_PROFILES[x.a].short:x.a)} ${x.dir==='long'?'▲ קנייה':'▼ מכירה'} @ ${fmtP(x.e)}</span><span class="small muted">${new Date(x.t).toLocaleDateString('he-IL')} · <span class="badge ${x.v==='לבצע'?'b-w':x.v==='לוותר'?'b-hi':'b-md'}">${esc(x.v)}</span> ${x.score}</span></div>`).join('')}</div>`;
 h+=`<p class="muted small" style="text-align:center;margin:10px 0">הוועדה היא מנוע חוקים שקוף על נתונים חיים, לא ייעוץ השקעות. לבדיקת עומק כתוב לClaude בצ׳אט: "בדוק פוזיציה…".</p>`;
 return h;}
function pvKeep(){PV.form={a:($('pvA')||{}).value,e:($('pvE')||{}).value,s:($('pvS')||{}).value,t:($('pvT')||{}).value,q:($('pvQ')||{}).value,w:($('pvW')||{}).value};}
function pvNear(lv,x,tol){return lv.some(v=>Math.abs(v-x)<=tol);}
function pvAnaLevels(A){const out=[];if(!A)return out;[...(A.technical.support||[]),...(A.technical.resistance||[])].forEach(t=>{(String(t).match(/\d[\d,]*(\.\d+)?/g)||[]).forEach(n=>{const v=+n.replace(/,/g,'');if(v>10)out.push(v);});});(A.technical.fib&&A.technical.fib.levels||[]).forEach(l=>out.push(+l[1]));return out;}
