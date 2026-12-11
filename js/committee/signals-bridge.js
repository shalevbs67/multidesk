/* ועדה · חיבור הוועדה לאיתותים: חותמת, חסימת אירועים, ביקורת איתותים. שים לב: עוטף את qGate, liveList ו-renderSignalsUI */
/* ===== הוועדה ⇄ האיתותים: חותמת, חסימת אירועים, תרחישי לייב, ביקורת ===== */
const TFMS={M15:9e5,H1:36e5,H4:144e5,Daily:864e5},CMT_EVH={M15:3,H1:8,H4:24,Daily:72};
const CMTC={ctx:{},rev:{}};
function cmtCtxAt(a,upto){const k=a+'|'+Math.floor(upto/36e5);const c=CMTC.ctx[k];if(c&&c.n===(SIG[a]&&SIG[a].tfs&&SIG[a].tfs.H1?SIG[a].tfs.H1.X.n:0))return c.v;
 const s=SIG[a];if(!s||!s.tfs||!s.tfs.H1||!s.tfs.H4)return null;const cut=r=>r.filter(k=>(k.tc?k.tc:k.t)<=upto);
 const r1=cut(s.tfs.H1.X.raw),r4=cut(s.tfs.H4.X.raw);if(r1.length<120||r4.length<210)return null;
 const h1=analyze(r1),h4=analyze(r4),X4=mkX(r4,240),v={h1,h4,e200:gEMA(X4,200)[X4.n-1],live:h1.price};
 const ks=Object.keys(CMTC.ctx);if(ks.length>60)delete CMTC.ctx[ks[0]];CMTC.ctx[k]={n:s.tfs.H1.X.n,v};return v;}
/* בדיקת הוועדה לאיתות. היעד המייצג הוא TP2 (2.5R), כי האיתות יוצא בשלישים ב-1.5R, 2.5R ו-4R */
function cmtFor(s){if(!s||!s.asset||!(s.e>0)||!(s.sl>0)||!s.tp)return null;const k=s.key+'|'+(SIG[s.asset]&&SIG[s.asset].tfs&&SIG[s.asset].tfs.H1?SIG[s.asset].tfs.H1.X.n:0)+'|'+(AG.t||0);
 if(CMTC.rev[k])return CMTC.rev[k];const upto=Math.min(Date.now(),(s.t||Date.now())+(TFMS[s.tf]||36e5));const ctx=cmtCtxAt(s.asset,upto);if(!ctx)return null;
 const r=cmtCore({a:s.asset,dir:s.d>0?'long':'short',e:s.e,s:s.sl,t:s.tp[1]},ctx,{at:upto,noAna:!cmtAnaOk(upto),noRiskState:true,atrRef:s.atr>0?s.atr:null,atrLab:'ב-'+s.tf,evH:CMT_EVH[s.tf]||24});r.src='signal';r.key=s.key;r.tf=s.tf;
 const ks=Object.keys(CMTC.rev);if(ks.length>300)delete CMTC.rev[ks[0]];CMTC.rev[k]=r;return r;}
function cmtVb(v){return v==='לבצע'?'b-w':v==='לוותר'?'b-hi':'b-md';}
function cmtChip(s){let r=null;try{r=s.cm?{score:s.cm.sc,v:s.cm.v}:cmtFor(s);}catch(e){}if(!r)return '';
 return `<div class="cmt-chip" onclick="event.stopPropagation();cmtOpen('${s.key}')"><span class="cmt-seal">${r.score}</span><span>הוועדה: <b class="${cmtVb(r.v)==='b-w'?'g':cmtVb(r.v)==='b-hi'?'r':''}">${esc(r.v)}</b></span><span class="muted small">פרוטוקול ›</span></div>`;}
function cmtOpen(key){const s=SIGIDX[key]||(appData.signals||[]).find(z=>z.key===key);if(!s)return;const r=cmtFor(s);if(!r){toast('אין מספיק נתונים לפרוטוקול');return;}
 PV.cur=r;PV.err='';AG.view='pos';try{closeModal&&closeModal();}catch(e){}switchSector('agents',document.querySelector('[data-sec=agents]'));setTimeout(()=>window.scrollTo({top:0,behavior:'smooth'}),60);}
/* חסימת אירועים במסנן האיכות */
const _qGate0=qGate;
qGate=function(asset,tf,c){try{const ev=evBlockAt(asset,c.t||0);if(ev){c.evb=ev.e;return false;}}catch(e){}return _qGate0(asset,tf,c);};
/* הסתרת איתותים שהוועדה פוסלת (כבוי כברירת מחדל: קודם מודדים) */
const _liveList0=liveList;
liveList=function(asset,min,withWatch){const L=_liveList0(asset,min,withWatch);if(!appData.cmtHide)return L;return L.filter(s=>{try{const r=cmtFor(s);return !r||r.v!=='לוותר';}catch(e){return true;}});};
/* באנר חסימה באיתותים */
function cmtBanner(a){const now=Date.now(),ev=evBlockAt(a,now);if(ev)return `<div class="banner warn">⏸️ איתותים חדשים מושהים: <b>${esc(ev.e)}</b> ${ev.ts>now?'בעוד '+Math.round((ev.ts-now)/6e4)+' דק׳':'התרחש לפני '+Math.round((now-ev.ts)/6e4)+' דק׳'}. חוזרים שעה אחרי האירוע.</div>`;
 const nx=cmtEvents(a).find(e=>e.ts>now&&e.ts-now<6*36e5);return nx?`<div class="banner">🗓️ ${esc(nx.e)} בעוד ${Math.round((nx.ts-now)/6e4)} דק׳. איתותים יושהו מ-${new Date(nx.ts-EVWIN.pre).toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jerusalem'})}.</div>`:'';}
const _rsu0=renderSignalsUI;
renderSignalsUI=function(){_rsu0.apply(this,arguments);try{const r=$('sigRoot');if(r){const b=cmtBanner(currentAsset);let d=$('cmtBan');if(!d){d=document.createElement('div');d.id='cmtBan';r.insertBefore(d,r.firstChild);}d.innerHTML=b;}}catch(e){}};
/* רמות ניתוח הבוקר בתרחישי הלייב */
function lsAiLv(a,r,px){if(!AG.d||!AG.d.assets||!AG.d.assets[a])return [];const L=pvAnaLevels(AG.d.assets[a]);return L.filter(v=>r==='res'?v>px:v<px);}
/* בדיקת הוועדה לתרחיש לייב */
function cmtScen(asset,x,px){if(x.st==='hit'||x.st==='failed')return null;if(x.kind==='swp'&&x.st!=='fired'&&x.st!=='armed')return null;
 const k='S|'+x.key+'|'+x.st+'|'+(SIG[asset]&&SIG[asset].tfs&&SIG[asset].tfs.H1?SIG[asset].tfs.H1.X.n:0);if(CMTC.rev[k])return CMTC.rev[k];
 const ctx=cmtCtxAt(asset,Date.now());if(!ctx)return null;const e=x.st==='fired'?px:x.lv;
 const r=cmtCore({a:asset,dir:x.d>0?'long':'short',e,s:x.inv,t:x.tgt},ctx,{noAna:!cmtAnaOk(Date.now()),noRiskState:true,evH:8});r.src='scen';r.name=x.name;CMTC.rev[k]=r;
 if(x.st==='fired'){appData.scenCm=appData.scenCm||{};if(!appData.scenCm[x.key]){appData.scenCm[x.key]={sc:r.score,v:r.v,t:Date.now()};const ks=Object.keys(appData.scenCm);if(ks.length>120)delete appData.scenCm[ks[0]];}}
 return r;}
function cmtScenOpen(k){const r=CMTC.rev[k];if(!r)return;PV.cur=r;AG.view='pos';switchSector('agents',document.querySelector('[data-sec=agents]'));setTimeout(()=>window.scrollTo({top:0,behavior:'smooth'}),60);}
/* ===== לשונית ביקורת איתותים ===== */
function cmtStats(L){const g={};L.forEach(x=>{const k=x.v;const o=g[k]||(g[k]={n:0,w:0,R:0});o.n++;if(x.win)o.w++;o.R+=x.R||0;});return g;}
/* מבחן מובהקות פשוט: האם "לבצע" באמת עדיף על השאר, או שזה רעש */
function cmtSig(done){const A=done.filter(s=>s.cm.v==='לבצע').map(s=>s.R),B=done.filter(s=>s.cm.v!=='לבצע').map(s=>s.R);
 if(A.length<10||B.length<10)return {ok:false,msg:`צריך לפחות 10 סגורים בכל צד (יש ${A.length} "לבצע" ו-${B.length} אחרים).`};
 const m=x=>x.reduce((a,b)=>a+b,0)/x.length,v=x=>{const mm=m(x);return x.reduce((a,b)=>a+(b-mm)**2,0)/(x.length-1);},d=m(A)-m(B),se=Math.sqrt(v(A)/A.length+v(B)/B.length),t=se?d/se:0;
 return {ok:true,d,t,msg:Math.abs(t)>=2?(d>0?`✅ מובהק: "לבצע" עדיף ב-${d.toFixed(2)}R לעסקה (t=${t.toFixed(1)}). אפשר לשקול להפעיל את ההסתרה.`:`⚠️ מובהק בכיוון ההפוך: "לבצע" גרוע יותר (t=${t.toFixed(1)}). הוועדה מזיקה, לא להפעיל הסתרה.`):`⏳ עדיין לא מובהק: הפרש ${d>=0?'+':''}${d.toFixed(2)}R (t=${t.toFixed(1)}, צריך 2 ומעלה). זה יכול להיות רעש.`};}
function revHtml(){const S=(appData.signals||[]).filter(s=>s.src==='live'&&s.cm),done=S.filter(s=>s.done||s.st!=='open');
 const sg=cmtStats(done.map(s=>({v:s.cm.v,win:s.R>0,R:s.R}))),SL=(appData.scenLog||[]).filter(l=>l.cm),sc=cmtStats(SL.map(l=>({v:l.cm.v,win:!!l.r,R:0})));
 const row=(g,v,showR)=>{const o=g[v];return `<div class="cmt-row"><span class="badge ${cmtVb(v)}">${v}</span><span><small>סגורים</small>${o?o.n:0}</span><span><small>הצלחה</small>${o&&o.n?Math.round(o.w/o.n*100)+'%':'—'}</span>${showR?`<span><small>תוחלת</small><b dir="ltr">${o&&o.n?(o.R/o.n>=0?'+':'')+(o.R/o.n).toFixed(2)+'R':'—'}</b></span>`:''}</div>`;};
 const nx=cmtEvents(currentAsset).filter(e=>e.ts>Date.now()-EVWIN.post).slice(0,4);
 let h=`<div class="lx-hero"><div class="lx-orn">◆ ◆ ◆</div><div class="lx-title">ביקורת איתותים</div><p>כל איתות חי ותרחיש לייב עוברים בוועדה. כאן בודקים אם פסקי הדין באמת מנבאים תוצאה.</p></div>
 <div class="card"><div class="card-header"><h3>הגדרות</h3></div>
 <label style="display:flex;gap:10px;align-items:center;cursor:pointer"><input type="checkbox" style="width:20px;height:20px" ${appData.cmtHide?'checked':''} onchange="appData.cmtHide=this.checked;saveData();agRender()"> <span>הסתר איתותים שהוועדה פוסלת ("לוותר")</span></label>
 <p class="muted small" style="margin-top:6px">מומלץ להשאיר כבוי עד שיש לפחות 30 איתותים סגורים בכל פסק דין, ורק אז להחליט לפי הטבלה למטה.</p>
 <div style="margin-top:10px"><b class="ac">חסימת אירועים (פעילה תמיד):</b> <span class="small">אין איתותים חדשים משעה לפני ועד שעה אחרי אירוע בעל השפעה גבוהה.</span></div>
 ${nx.length?`<div class="small" style="margin-top:6px">${nx.map(e=>`<div>• ${esc(e.e)} · ${new Date(e.ts).toLocaleString('he-IL',{weekday:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jerusalem'})}</div>`).join('')}</div>`:''}</div>
 <div class="card"><div class="card-header"><h3>איתותים: פסק דין מול תוצאה</h3><span class="muted small">${done.length} סגורים · ${S.length-done.length} פתוחים</span></div>
 ${['לבצע','לחכות','לוותר'].map(v=>row(sg,v,true)).join('')}
 <div class="g-box" style="margin-top:8px"><b class="ac">מבחן מובהקות:</b> <span class="small">${esc(cmtSig(done).msg)}</span></div><p class="muted small" style="margin-top:6px">t הוא מדד שאומר כמה ההפרש גדול ביחס לרעש. מתחת ל-2, הפרש כזה יכול לצאת במקרה. נספרים רק איתותים שנולדו אחרי החיבור לוועדה, עם הנתונים שהיו ידועים ברגע האיתות.</p></div>
 <div class="card"><div class="card-header"><h3>תרחישי לייב: פסק דין מול תוצאה</h3><span class="muted small">${SL.length} הסתיימו</span></div>
 ${['לבצע','לחכות','לוותר'].map(v=>row(sc,v,false)).join('')}</div>`;
 const rec=(appData.signals||[]).filter(s=>s.src==='live'&&s.cm).slice(0,15);
 h+=`<div class="card"><h3 style="margin-bottom:6px">איתותים אחרונים שעברו בוועדה</h3>${rec.length?rec.map(s=>`<div class="lx-row" onclick="cmtOpen('${s.key}')"><span>${esc(ASSET_PROFILES[s.asset]?ASSET_PROFILES[s.asset].short:s.asset)} ${s.d>0?'▲':'▼'} ${s.tf} · ${fmtT(s.t)}</span><span class="small"><span class="badge ${cmtVb(s.cm.v)}">${esc(s.cm.v)} ${s.cm.sc}</span> ${s.done||s.st!=='open'?`<b class="${s.R>0?'g':'r'}" dir="ltr">${s.R>=0?'+':''}${s.R}R</b>`:'<span class="muted">פתוח</span>'}</span></div>`).join(''):'<p class="muted small">עוד אין. איתותים חדשים יקבלו חותמת מרגע זה.</p>'}</div>`;
 return h;}
