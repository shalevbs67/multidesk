/* איתותים · ממשק השולחן היומי + תפקיד החדשות. מוצג בראש סקטור האיתותים, מעל המנוע הרב-אסטרטגי */
const DDUI={sel:null,res:{},news:{},busy:false,err:''};
const DD_NEWSQ={XAUUSD:'gold price',XAGUSD:'silver price',BTCUSD:'bitcoin',ETHUSD:'ethereum',NAS100:'nasdaq 100',US500:'S&P 500 index'};
const DD_MACROQ='Federal Reserve interest rates OR inflation CPI OR jobs report payrolls';
const DD_MACRO_RE=/ריבית|FOMC|הפד|פד |ECB|BoE|אינפלציה|CPI|PPI|PCE|מחירים לצרכן|תעסוקה|NFP|אבטלה|שכר|payroll|interest rate|inflation|jobs|employment/i;

/* ---------- תפקיד 2: חדשות ---------- */
async function ddHeadlines(q){const k='q:'+q,c=DDUI.news[k];if(c&&Date.now()-c.ts<9e5)return c.items;
 const rss='https://news.google.com/rss/search?q='+encodeURIComponent(q+' when:1d')+'&hl=en-US&gl=US&ceid=US:en';
 try{const r=await fetchT('https://api.rss2json.com/v1/api.json?rss_url='+encodeURIComponent(rss),12000),j=await r.json();
  const items=(j.items||[]).map(i=>({h:String(i.title||''),u:String(i.link||''),t:Date.parse(String(i.pubDate||'').replace(' ','T')+'Z')})).filter(i=>/^https?:/.test(i.u)).slice(0,6);
  DDUI.news[k]={ts:Date.now(),items};return items;}catch(e){return c?c.items:[];}}
/* אירועי מאקרו רחבים: לוח האירועים של המערכת + אירועי ניתוח הבוקר. מחזיר מ-2 שעות אחורה עד 24 שעות קדימה */
function ddMacroEvents(asset,now){const cat=(ASSET_PROFILES[asset]||{}).cat,out=[];
 try{allEvents().forEach(e=>{if(e.aff&&cat&&!e.aff[cat])return;out.push({ts:e.ts,e:e.name,imp:e.aff&&cat?e.aff[cat]:''});});}catch(e){}
 try{if(typeof AG!=='undefined'&&AG.d&&Array.isArray(AG.d.events))AG.d.events.forEach(e=>{const ts=+new Date(e.t);if(ts)out.push({ts,e:e.e,imp:e.imp||''});});}catch(e){}
 return out.filter(e=>DD_MACRO_RE.test(e.e)&&e.ts>now-2*36e5&&e.ts<now+24*36e5).sort((a,b)=>a.ts-b.ts).filter((e,i,L)=>!i||e.e!==L[i-1].e||e.ts!==L[i-1].ts);}
function ddNewsInfo(asset,now){const ev=ddMacroEvents(asset,now),near=ev.find(e=>Math.abs(e.ts-now)<=36e5);return {ev,near,asset:(DDUI.news['q:'+DD_NEWSQ[asset]]||{}).items||[],macro:(DDUI.news['q:'+DD_MACROQ]||{}).items||[]};}

/* ---------- טעינה ---------- */
async function ddRefresh(force){if(DDUI.busy)return;DDUI.busy=true;DDUI.err='';ddRender();
 try{await Promise.all(Object.keys(DD_ASSETS).map(async a=>{try{const d=await ddBars(a,force);DDUI.res[a]=d?Object.assign(ddAnalyze(a,d.bars,Date.now()),{src:d.src}):{asset:a,fail:true};
  if(d)ddRegister(a,DDUI.res[a],Date.now()).forEach(s=>{toast(`🎯 שולחן יומי: ${s.d>0?'לונג':'שורט'} ${(ASSET_PROFILES[a]||{short:a}).short} · ${s.score==null?'לא דורג':'ציון '+s.score+' ('+s.grade+')'}`);if(appData.sound)beep();});}catch(e){DDUI.res[a]={asset:a,fail:true,err:String(e&&e.message||e)};}}));
  const sel=ddSel();await Promise.all([ddHeadlines(DD_NEWSQ[sel]),ddHeadlines(DD_MACROQ),ctxLoad(force)]);}
 finally{DDUI.busy=false;}ddRender();}
function ddSel(){return DDUI.sel&&DD_ASSETS[DDUI.sel]?DDUI.sel:(DD_ASSETS[currentAsset]?currentAsset:'XAUUSD');}
function ddPick(a){DDUI.sel=a;ddRender();Promise.all([ddHeadlines(DD_NEWSQ[a]),ddHeadlines(DD_MACROQ)]).then(()=>{if(DDUI.sel===a)ddRender();});}

/* ---------- תצוגה ---------- */
const DD_ST={pre:['לפני העוגן','b-lo'],forming:['טווח בבנייה','b-md'],waiting:['ממתין לפריצה','b-md'],triggered:['נכנס','b-w'],expired:['אין כניסה היום','b-lo'],nodata:['אין נתונים','b-lo']};
function ddHm(ts){return new Date(ts).toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jerusalem'});}
function ddDay(ts){return new Date(ts).toLocaleDateString('he-IL',{weekday:'short',day:'numeric',month:'numeric',timeZone:'Asia/Jerusalem'});}
function ddPct(x){return (x*100).toFixed(1)+'%';}
function ddChip(s){if(!s)return '<span class="muted small">—</span>';const st=DD_ST[s.status]||['?','b-lo'];const dir=s.trig?(s.trig.d>0?' 🟢 לונג':' 🔴 שורט'):'';const old=s.t0&&s.status!=='pre'&&Date.now()-s.t0>DD_CFG.window*DD_STEP;
 return `<span class="badge ${old?'b-lo':st[1]}">${old?'סשן קודם ('+ddDay(s.t0)+'): ':''}${st[0]}${dir}</span>`;}
function ddRow(a){const r=DDUI.res[a],p=ASSET_PROFILES[a]||{short:a};const cell=an=>DD_ASSETS[a].anchors.includes(an)?(r&&r.anchors?ddChip(r.anchors[an]):'<span class="muted small">טוען…</span>'):'<span class="muted small">לא רלוונטי</span>';
 return `<tr style="cursor:pointer" class="${ddSel()===a?'sel':''}" onclick="ddPick('${a}')"><td><b>${esc(p.short||a)}</b></td><td>${r&&r.scan?fmtP(r.scan.px):'—'}</td><td>${cell('london')}</td><td>${cell('ny')}</td><td class="muted small">${r?(r.fail?'אין מקור זמין':esc(r.src||'')):''}</td></tr>`;}

function ddRoleBox(n,title,body){return `<div class="g-box"><div class="muted small">תפקיד ${n}</div><b>${title}</b><div style="margin-top:6px">${body}</div></div>`;}
function ddAnchorDetail(a,an,s,scan){const A=DD_ANCHORS[an];if(!s)return '';
 const old=s.t0&&Date.now()-s.t0>DD_CFG.window*DD_STEP;
 let h=`<div class="card"><div class="card-header"><h3>${A.name} · ${ddDay(s.t0||s.next)} ${ddHm(s.t0||s.next)} שעון ישראל${old?` <span class="muted small">(הסשן האחרון שהסתיים. הבא: ${ddDay(s.next)} ${ddHm(s.next)})</span>`:''}</h3><span>${ddChip(s)}</span></div>`;
 /* 3. תזמון כניסה */
 let entry='';if(s.status==='pre')entry=`העוגן הבא: <b>${ddDay(s.next)} ${ddHm(s.next)}</b>. טווח הפתיחה = 15 הדקות הראשונות.`;
 else if(s.status==='forming')entry='טווח הפתיחה עדיין נבנה (15 דקות מהעוגן).';
 else if(s.status==='nodata')entry='אין נרות לסשן הזה (שוק סגור או מקור לא זמין).';
 else{entry=`טווח פתיחה: <b>${fmtP(s.or.l)}</b> – <b>${fmtP(s.or.h)}</b>.`;
  if(s.status==='waiting')entry+=' ממתין לנר 5 דקות שייסגר מעל או מתחת לטווח.';
  if(s.status==='expired')entry+=` לא הייתה סגירה מחוץ לטווח עד ${ddHm(s.t0+DD_CFG.cutoff*DD_STEP)}. אין כניסה בסשן הזה.`;
  if(s.trig)entry+=` <b>${s.trig.d>0?'לונג':'שורט'}</b>: נר נסגר ${s.trig.d>0?'מעל':'מתחת'} לטווח ב-${ddHm(s.trig.t)} (${ddDay(s.trig.t)}), מחיר ${fmtP(s.trig.price)}.`;}
 /* 4. תכנון יציאה */
 let exit='<span class="muted small">נקבע ברגע הכניסה.</span>';const pl=s.plan;
 if(pl&&!pl.ok)exit=`<span class="r">${esc(pl.why)}</span>`;
 else if(pl){const w=s.walk;exit=`<div class="kv"><div><span>כניסה</span>${fmtP(pl.e)}</div><div><span>סטופ (אמצע הטווח)</span><b class="r">${fmtP(pl.stop)}</b></div>${pl.tp.map((t,i)=>`<div><span>TP${i+1} (${pl.rs[i]}R)</span><b class="g">${fmtP(t)}</b></div>`).join('')}</div>`+
  (w?`<p class="small" style="margin-top:6px">מה קרה מאז: ${w.stopped?(w.reached?`הגיע ל-TP${w.reached} ואז חזר לסטופ`:'<b class="r">נגע בסטופ</b>'):w.reached?`<b class="g">הגיע ל-TP${w.reached}</b>`:'פתוח, עוד לא נגע בסטופ או ב-TP1'}.</p>`:'');}
 exit+=smcDeskBlock(a,s);
 /* 5. Time Machine */
 let tm='<span class="muted small">רץ ברגע שיש כניסה.</span>';
 if(s.sim){const v=s.verdict;tm=`<div><b class="${v.k==='up'?'g':v.k==='down'?'r':''}">${esc(v.t)}</b></div>
  <div class="kv" style="margin-top:6px">${s.sim.pTP.map((p,i)=>`<div><span>TP${i+1} לפני הסטופ</span>${ddPct(p)}</div>`).join('')}<div><span>סטופ לפני TP1</span>${ddPct(s.sim.pStop)}</div><div><span>אף אחד עד סוף החלון</span>${ddPct(s.sim.pNeither)}</div></div>
  <p class="muted small" style="margin-top:6px">${s.sim.replays.toLocaleString('he-IL')} הרצות של ${s.sim.bars} הנרות הבאים, מנרות של ${s.sessions} סשנים קודמים באותה שעה. טווח מחיר בסוף החלון (5%–95%): ${fmtP(s.sim.p5)} – ${fmtP(s.sim.p95)}.</p>`;}
 else if(s.status==='triggered'&&s.sessions<DD_CFG.minSessions)tm=`<span class="muted small">צריך לפחות ${DD_CFG.minSessions} סשנים מלאים קודמים (יש ${s.sessions}).</span>`;
 if(s.hist){const H=s.hist,n=H.trig;tm+=`<p class="small" style="margin-top:6px"><b>אותה תבנית בעבר</b> (${s.trig.d>0?'לונג':'שורט'} אחרי ${A.name}): ${n} פעמים ב-${H.sessions} סשנים.${n?` TP1: ${H.tp[0]} (${ddPct(H.tp[0]/n)}) · TP2: ${H.tp[1]} · TP3: ${H.tp[2]} · סטופ קודם: ${H.stop} · אף אחד: ${H.neither}.`:''}${n&&n<20?' <span class="muted">מדגם קטן, זהירות במסקנות.</span>':''}</p>`;}
 /* 6. מנהל סיכונים */
 let risk='<span class="muted small">יוצג עם התוכנית.</span>';if(s.risk)risk=`<div class="kv"><div><span>מרחק לסטופ</span>${s.risk.riskPct.toFixed(2)}%</div><div><span>יחס סיכוי-סיכון</span>${s.risk.rr.join(' · ')}</div>${s.risk.orSize!=null?`<div><span>גודל טווח הפתיחה</span>${fmtP(s.risk.orSize)} (${s.risk.orPct.toFixed(2)}%)</div>`:''}</div><p class="muted small" style="margin-top:6px">מידע בלבד.</p>`;
 const al=s.align==null?'':s.align>0?'<p class="small g">הכניסה בכיוון המגמה של H1.</p>':s.align<0?'<p class="small r">הכניסה נגד המגמה של H1.</p>':'<p class="small muted">אין מגמה ברורה ב-H1.</p>';
 h+=`<div class="grid-auto">${ddRoleBox(3,'תזמון כניסה',entry+al)}${ddRoleBox(4,'תכנון יציאה',exit)}${ddRoleBox(5,'Time Machine',tm)}${ddRoleBox(6,'מנהל סיכונים',risk)}</div></div>`;return h;}

function ddRender(){const box=$('ddRoot');if(!box)return;const a=ddSel(),r=DDUI.res[a],p=ASSET_PROFILES[a]||{name:a},now=Date.now();
 let h=`<div class="card"><div class="card-header"><div><h3>שולחן יומי · 6 תפקידים</h3><div class="muted small">פריצת טווח הפתיחה (15 דק') אחרי פתיחת לונדון וניו יורק, על נרות 5 דקות. לחץ על נכס לפירוט.</div></div><button class="mini-btn" onclick="ddRefresh(true)" ${DDUI.busy?'disabled':''}>${DDUI.busy?'טוען…':'🔄 רענן'}</button></div>
 <div class="table-wrapper"><table><thead><tr><th>נכס</th><th>מחיר</th><th>לונדון ${ddHm(ddAnchorTimes('london',now,0)[0])}</th><th>ניו יורק ${ddHm(ddAnchorTimes('ny',now,0)[0])}</th><th>מקור</th></tr></thead><tbody>${Object.keys(DD_ASSETS).map(ddRow).join('')}</tbody></table></div>
 <p class="muted small" style="margin-top:8px">הסיכויים מחושבים מהנרות של הנכס עצמו בחודש האחרון. הם תיאור של העבר, לא תחזית: חדשות ואירועים יכולים לעשות מה שהחודש האחרון לא עשה.</p>${CTX.ts?ctxHtml():''}</div>`;
 if(r&&r.scan){const S=r.scan,N=ddNewsInfo(a,now);
  const scan=`מחיר ${fmtP(S.px)} · מגמת H1: <b class="${S.trend>0?'g':S.trend<0?'r':''}">${S.trend>0?'עולה':S.trend<0?'יורדת':'אין מגמה ברורה'}</b> <span dir="ltr">(EMA20 ${fmtP(S.e20)} / EMA50 ${fmtP(S.e50)})</span><br>טווח אתמול: ${S.pdl!=null?fmtP(S.pdl)+' – '+fmtP(S.pdh):'—'} · ATR(5 דק'): ${fmtP(S.atr)}`;
  const nl=L=>L.length?'<ul class="doc" style="padding-right:16px;margin:4px 0">'+L.slice(0,4).map(i=>`<li><a href="${esc(i.u)}" target="_blank" rel="noopener noreferrer">${esc(i.h)}</a></li>`).join('')+'</ul>':'<span class="muted small">אין כותרות זמינות כרגע.</span>';
  const news=(N.near?`<div class="banner warn">⚠️ אירוע מאקרו ${N.near.ts>now?'בעוד '+Math.round((N.near.ts-now)/6e4)+' דק׳':'לפני '+Math.round((now-N.near.ts)/6e4)+' דק׳'}: <b>${esc(N.near.e)}</b>. תנודה חריגה אפשרית.</div>`:'')+
   `<b class="small">אירועי מאקרו (24 שעות):</b> ${N.ev.length?N.ev.slice(0,4).map(e=>`<div class="small">${ddDay(e.ts)} ${ddHm(e.ts)} · ${esc(e.e)}</div>`).join(''):'<span class="muted small">אין אירועי ריבית/אינפלציה/תעסוקה ב-24 השעות הקרובות.</span>'}
   <div class="small" style="margin-top:6px"><b>כותרות ${esc(p.short||a)}:</b></div>${nl(N.asset)}<div class="small"><b>מאקרו:</b></div>${nl(N.macro)}`;
  h+=`<div class="card"><div class="card-header"><h3>${esc(p.name||a)}</h3><span class="muted small">${esc(r.src||'')}</span></div><div class="two-col">${ddRoleBox(1,'סורק גרפים',scan)}${ddRoleBox(2,'חדשות',news)}</div></div>`;
  DD_ASSETS[a].anchors.forEach(an=>{h+=ddAnchorDetail(a,an,r.anchors[an],S);});}
 else if(r&&r.fail)h+=`<div class="card"><div class="banner warn">לא הצלחתי לטעון נרות 5 דקות ל-${esc(p.name||a)} מאף מקור. נסה לרענן מאוחר יותר.</div></div>`;
 box.innerHTML=h;}
