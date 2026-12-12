/* חדר ניתוחים AI · לשונית "שיחה": המתאם שאוסף נתונים חיים למנוע הטהור (chat-engine.js), והתצוגה.
   זרימה: שאלה → chatAnswer בלי נתונים (רק כדי לדעת כוונה/נכס/טיים-פריים) → איסוף רק מה שצריך → chatAnswer עם הנתונים.
   מקורות: מחיר (LT.px מ-WebSocket אם טרי, אחרת ltPoll), נרות (SIG אם טרי, אחרת getKlines, ולמדדים נרות 5 הדק' של ddBars),
   רמות (analyze + smcLevels), סשנים (SESS), כותרות (ddHeadlines), פחד וחמדנות (alternative.me), VIX/דולר (ctxLoad),
   מפות (עומק: Binance, ואם אין חיבור Bybit; ליקווידציה: Binance Futures בלבד, liqModel; מדדים: פרופיל נפח מחושב),
   הוועדה (analyses.json), איתותים (appData.signals), האקדמיה.
   כרטיסים נעוצים נשמרים ב-appData.chatPins ומתרעננים כל 15 שניות (הטיימר ב-main.js, רק כשהלשונית פתוחה). */
const CHAT={msgs:[],mem:{},busy:false,mk:{},hist:[],hi:-1,pinRes:{},pinBusy:false};
const CH_IV={M15:'15m',H1:'1h',H4:'4h',Daily:'1d'},CH_MS={M15:9e5,H1:36e5,H4:144e5,Daily:864e5};
const CH_SKEY={asia:['אסיה','טוקיו'],london:['לונדון'],ny:['ניו יורק'],wall:['וול סטריט','בורסה']};

/* ---------- איסוף נתונים ---------- */
function chAgg(bars,ms){const M=new Map();bars.forEach(b=>{const k=Math.floor(b.t/ms)*ms,x=M.get(k);if(!x)M.set(k,{t:k,o:b.o,h:b.h,l:b.l,c:b.c,v:b.v||0});else{x.h=Math.max(x.h,b.h);x.l=Math.min(x.l,b.l);x.c=b.c;x.v+=b.v||0;}});return [...M.values()].sort((a,b)=>a.t-b.t);}
/* נרות סגורים + ניתוח + רמות SMC לנכס/טיים-פריים. מטמון של דקה */
async function chatMarket(a,tf){const k=a+'|'+tf,c=CHAT.mk[k],now=Date.now();if(c&&now-c.ts<6e4)return c;
 let bars=null,src='',daily=null,ts=now;const s=SIG[a];
 if(s&&s.tfs&&s.tfs[tf]&&now-s.ts<3e5){const X=s.tfs[tf].X;bars=X.raw.slice(0,X.lc+1);src=s.src?s.src.label:'';ts=s.ts;const D=s.tfs.Daily;daily=D?D.X.raw.slice(0,D.X.lc+1):null;}
 if(!bars){try{const r=await getKlines(a,CH_IV[tf],1000);if(r&&r.data&&r.data.length>60){bars=r.data.filter(b=>b.t+CH_MS[tf]<=now);src=(r.src&&r.src.label)||'';}}catch(e){bars=null;}
  if(bars&&tf!=='Daily'){try{const r=await getKlines(a,'1d',400);if(r&&r.data)daily=r.data.filter(b=>b.t+864e5<=now);}catch(e){}}}
 if(!bars&&DD_ASSETS[a]){try{const d=await ddBars(a,false);if(d&&d.bars.length>200){const b5=d.bars.filter(b=>b.t+DD_STEP<=now);bars=tf==='Daily'?smcDaily(b5):chAgg(b5,CH_MS[tf]).filter(b=>b.t+CH_MS[tf]<=now);daily=smcDaily(b5);src=d.src+' · נרות 5 דק׳ מקובצים ל-'+tf;}}catch(e){}}
 if(!bars||bars.length<60){const o={ts:now,err:'אין מספיק נרות '+tf};CHAT.mk[k]=o;return o;}
 if(tf==='Daily')daily=bars;
 const an=analyze(bars),X=mkX(bars,1),L=smcLevels(a,bars,{daily:daily||smcDaily(bars),fib:an.fib,now});
 const o={ts,src,an,ema:{e20:gEMA(X,20)[X.n-1],e50:gEMA(X,50)[X.n-1]},L,bars:bars.slice(-90),lastT:bars[bars.length-1].t};CHAT.mk[k]=o;return o;}
async function chatPrice(a){const x=LT.px[a];if(x&&Date.now()-x.t<3e4)return x;try{const r=await ltPoll(a);if(r)LT.px[a]=LT.px[a]&&LT.px[a].t>r.t?LT.px[a]:r;return r;}catch(e){return null;}}
function chatSess(now){return Object.keys(SESS).map(k=>{const s=SESS[k],st=sessionState(s,now);return {key:k,name:s.name,short:s.short,k:CH_SKEY[k]||[],open:st.open,cur:st.cur,next:st.next};});}
async function chatNews(a,own){const q=own&&DD_NEWSQ[a]?DD_NEWSQ[a]:DD_MACROQ,items=await ddHeadlines(q),c=DDUI.news['q:'+q];return {items:items||[],ts:c?c.ts:Date.now(),src:'Google News (דרך rss2json)',err:items&&items.length?'':'המקור לא החזיר כותרות'};}
async function chatFng(){if(!HM.fg||Date.now()-HM.fg.t>6e5){try{const f=await hj('https://api.alternative.me/fng/?limit=1');HM.fg={v:+f.data[0].value,l:f.data[0].value_classification,t:Date.now()};}catch(e){}}
 return HM.fg?{v:HM.fg.v,l:HM.fg.l,t:HM.fg.t,src:'alternative.me'}:null;}
async function chatCtxIdx(){try{await ctxLoad(false);}catch(e){}return {vix:CTX.d.vix,dxy:CTX.d.dxy,src:'Yahoo ^VIX / DX-Y.NYB (קובץ באתר)'};}
async function chatDepth(a){const sym=(ASSET_PROFILES[a]||{}).bm;let j=null,src='';
 if(sym){try{j=await hj('https://fapi.binance.com/fapi/v1/depth?symbol='+sym+'&limit=1000');src='Binance Futures '+sym;}catch(e){j=null;}}
 if((!j||!j.bids||!j.bids.length)&&sym){try{j=await hj('https://data-api.binance.vision/api/v3/depth?symbol='+sym+'&limit=1000');src='Binance Spot '+sym;}catch(e){j=null;}}
 const by=ALT[a]&&ALT[a].bybit;
 if((!j||!j.bids||!j.bids.length)&&by){try{const r=await hj('https://api.bybit.com/v5/market/orderbook?category=linear&symbol='+by+'&limit=500'),R=r&&r.result;j=R&&R.b&&R.b.length&&R.a&&R.a.length?{bids:R.b,asks:R.a}:null;src='Bybit '+by+' (חלופה)';}catch(e){j=null;}}
 if(!j||!j.bids||!j.bids.length||!j.asks||!j.asks.length)return {kind:'depth',na:true,why:sym?'אין חיבור לבינאנס'+(by?' או ל-Bybit':'')+' כרגע':'אין לנכס ספר פקודות זמין'};
 return Object.assign({kind:'depth',t:Date.now(),src,sym:src.split(' ').slice(-1)[0]==='(חלופה)'?by:sym},chWalls(j.bids,j.asks));}
async function chatLiq(a){const sym=(ASSET_PROFILES[a]||{}).bm;if(!sym)return {kind:'liq',na:true,why:'מפת ליקווידציה קיימת רק לנכסים של Binance Futures'};
 try{const j=await hj(`https://fapi.binance.com/fapi/v1/klines?symbol=${sym}&interval=1h&limit=1000`);if(!Array.isArray(j)||j.length<50)throw new Error('short');
  const q=liqModel(j.map(k=>({t:k[0],o:+k[1],h:+k[2],l:+k[3],c:+k[4],v:+k[5],tb:+k[9]})),'1h');return {kind:'liq',t:Date.now(),src:'Binance Futures '+sym+' (מודל)',iv:'1h',price:q.price,up:q.cl.up,dn:q.cl.dn};}
 catch(e){return {kind:'liq',na:true,why:'אין חיבור ל-Binance Futures'};}}
async function chatVP(a){if(!DD_ASSETS[a])return {kind:'vp',na:true,why:'אין נרות 5 דקות לנכס'};let d=null;try{d=await ddBars(a,false);}catch(e){d=null;}if(!d||!d.bars.length)return {kind:'vp',na:true,why:'אין נרות 5 דקות'};
 const r=chVolProfile(d.bars,5);if(!r)return {kind:'vp',na:true,why:'אין נפח בנרות'};return Object.assign({kind:'vp',src:d.src+' · מחושב',price:d.bars[d.bars.length-1].c},r,{t:r.t+DD_STEP});}
function chatSigs(a){return (appData.signals||[]).filter(s=>s.asset===a&&!s.done&&s.st==='open'&&s.src!=='backfill').map(s=>({d:s.d,tf:s.tf,score:s.score,grade:s.grade,eng:s.eng,t:s.t}));}
async function chatCom(){if(!AG.d){try{AG.d=await hj('analyses.json?t='+Date.now());AG.t=Date.now();}catch(e){}}return AG.d||null;}
function chatAcad(){return {GLOSS,LESSONS,CANDLES,PL,PATS,PX,IND,KNOW,WEEK,QUIZ,MICRO};}
function chatDef(){return CH_ASSETS[currentAsset]?currentAsset:'XAUUSD';}

/* שאלה → תשובה. force = {intent,asset,tf} לכרטיס נעוץ */
async function chatAsk(q,force){const now=Date.now(),mem=force?{}:CHAT.mem,base={now,tz:'Asia/Jerusalem',def:chatDef(),mem,force,acad:chatAcad()};
 const probe=chatAnswer(q,base),I=probe.intent,a=probe.asset,tf=probe.tf,ctx=Object.assign({},base);if(!a)return probe;
 const own=!!(chatParse(q).asset||mem.asset||force);const jobs=[];
 if(I==='price')jobs.push(chatPrice(a).then(x=>{ctx.px=x;}));
 if(CH_MKT.includes(I)||I==='price'||I==='heat')jobs.push(chatMarket(a,CH_MKT.includes(I)?tf:'H1').then(m=>{if(m&&m.an)ctx.m=m;else ctx.mErr=m&&m.err;}));
 if(I==='sess')ctx.sess=chatSess(now);
 if(I==='news')jobs.push(chatNews(a,own).then(x=>{ctx.news=x;}));
 if(I==='fng')jobs.push(chatFng().then(x=>{ctx.fng=x;}));
 if(I==='ctx')jobs.push(chatCtxIdx().then(x=>{ctx.cx=x;}));
 if(I==='heat'){const k=chatHeatKind(q,a);jobs.push((k==='liq'?chatLiq(a):k==='vp'?chatVP(a):chatDepth(a)).then(x=>{ctx.heat=x;}));}
 if(I==='committee')jobs.push(chatCom().then(x=>{ctx.com=x;}));
 if(I==='signal')ctx.sigs=chatSigs(a);
 await Promise.all(jobs);
 const r=chatAnswer(q,ctx);
 /* הגרף הקטן בתשובה: 90 הנרות הסגורים האחרונים + הסימונים של התשובה */
 if(r.marks.length&&ctx.m&&ctx.m.bars)r.chart={bars:ctx.m.bars,tf:CH_MKT.includes(I)?tf:'H1'};
 return r;}

/* ---------- תצוגה ---------- */
const CH_CHIPS=['מה המחיר?','מה המגמה בשעתי?','איפה התמיכות וההתנגדויות?','יש FVG פתוח?','מה שבירת המבנה האחרונה?','איפה הנזילות?','רמות פיבו','מספרים עגולים','אילו סשנים פתוחים?','מה החדשות?','פחד וחמדנות','VIX ודולר','מפת חום','מפת ליקווידציה','מה אומרת הוועדה?','יש איתות פעיל?','תשאל אותי','עזרה'];
function chTxt(t){return esc(t).replace(/\n/g,'<br>');}
function chStamp(r){if(!r||(r.asOf==null&&!r.src))return '';return `<div class="ch-meta">${r.asOf!=null?'נכון ל-'+chHms(r.asOf,r.tz)+(r.src?', ':''):''}${r.src?'מקור: '+esc(r.src):''}</div>`;}
function chSvg(r){if(!r.chart)return '';try{return smcChartSvg(r.chart.bars,null,560,230,r.marks).replace('id="smcSvg"','class="ch-svg"').replace('aria-label="גרף נרות עם רמות SMC"',`aria-label="גרף ${esc(r.chart.tf)} עם הרמות מהתשובה"`);}catch(e){return '';}}
function chMsgHtml(m,i){if(m.who==='me')return `<div class="ch-row me"><div class="ch-b me">${chTxt(m.q)}</div></div>`;
 if(m.wait)return `<div class="ch-row bot"><div class="ch-b bot ch-wait" aria-label="מחשב תשובה">מחשב…</div></div>`;const r=m.a;
 const links=(r.links||[]).length?`<div class="ch-links">${r.links.filter(l=>/^https?:\/\//.test(l.u)).map(l=>`<a href="${esc(l.u)}" target="_blank" rel="noopener">${esc(l.t)}</a>`).join('')}</div>`:'';
 const acts=[r.pin?`<button class="mini-btn" onclick="chatPin(${i})">📌 נעץ ככרטיס מתעדכן</button>`:'',r.marks&&r.marks.length&&r.asset?`<button class="mini-btn" onclick="chatShowMarks(${i})">◆ הצג בגרף הניתוח</button>`:''].filter(Boolean).join(' ');
 return `<div class="ch-row bot"><div class="ch-b bot${r.unknown?' ch-unk':''}">${chTxt(r.text)}${links}${chSvg(r)}${chStamp(r)}${acts?`<div class="ch-acts">${acts}</div>`:''}</div></div>`;}
function chWelcome(){return `<div class="ch-row bot"><div class="ch-b bot">שלום! אפשר לשאול אותי על השוק (מחיר, מגמה, רמות, FVG, נזילות, סשנים, חדשות, מפות) ועל תוכן האקדמיה. התשובות מחושבות עכשיו מנתונים חיים, בלי AI ובלי שרת.<br>למשל: "איפה התמיכות בזהב?" ואחר כך "ומה בשעתי?".</div></div>`;}
function chChipsHtml(){const last=[...CHAT.msgs].reverse().find(m=>m.who==='bot'&&m.a),s=last&&last.a.sugg&&last.a.sugg.length?last.a.sugg:[];
 return [...s.map(x=>[x,1]),...CH_CHIPS.filter(x=>!s.includes(x)).map(x=>[x,0])].map(([x,f])=>`<button type="button" class="ch-chip${f?' f':''}" data-q="${esc(x)}" onclick="chatQ(this.dataset.q)">${esc(x)}</button>`).join('');}
function chatHtml(){return `<div class="lx-hero"><div class="lx-orn">◆ ◆ ◆</div><div class="lx-title">שיחה</div><p>שאלות בעברית על השוק ועל האקדמיה. הכול מחושב כאן במכשיר מנתונים חיים, עם שעה ומקור לכל תשובה. בלי AI, בלי שרת ובלי עלות.</p></div>
 <div class="card ch-card"><div id="chLog" class="ch-log" role="log" aria-live="polite" aria-label="השיחה">${CHAT.msgs.length?CHAT.msgs.map(chMsgHtml).join(''):chWelcome()}</div>
 <div class="ch-chips" id="chChips" aria-label="שאלות מהירות">${chChipsHtml()}</div>
 <form class="ch-form" onsubmit="chatSend();return false"><input id="chIn" type="text" dir="rtl" autocomplete="off" enterkeyhint="send" maxlength="300" placeholder="שאל שאלה, למשל: איפה התמיכות בזהב?" aria-label="השאלה שלך" onkeydown="chatKey(event)"><button type="submit" class="btn btn-accent" id="chBtn">שלח</button>${CHAT.msgs.length?'<button type="button" class="mini-btn" onclick="chatClear()">נקה</button>':''}</form></div>
 <div id="chPins">${chPinsHtml()}</div>`;}
function chPaint(){const l=$('chLog');if(l){l.innerHTML=CHAT.msgs.length?CHAT.msgs.map(chMsgHtml).join(''):chWelcome();l.scrollTop=l.scrollHeight;}const c=$('chChips');if(c)c.innerHTML=chChipsHtml();const b=$('chBtn');if(b)b.disabled=CHAT.busy;}
async function chatQ(q){q=String(q||'').trim();if(!q||CHAT.busy)return;CHAT.busy=true;CHAT.hist.push(q);CHAT.hi=-1;
 CHAT.msgs.push({who:'me',q},{who:'bot',wait:true});if(CHAT.msgs.length>60)CHAT.msgs.splice(0,CHAT.msgs.length-60);chPaint();
 let r;try{r=await chatAsk(q);}catch(e){r={text:'שגיאה בחישוב התשובה. נסה שוב.',marks:[],sugg:[],mem:CHAT.mem};}
 CHAT.msgs[CHAT.msgs.length-1]={who:'bot',a:r};CHAT.mem=r.mem||{};CHAT.busy=false;
 if(r.marks&&r.marks.length&&r.asset){SMCV.marks=r.marks;SMCV.markAsset=r.asset;SMCV.markNote=q;try{renderSmcChart();}catch(e){}}
 chPaint();const i=$('chIn');if(i)i.focus();}
function chatSend(){const i=$('chIn');if(!i)return;const q=i.value;i.value='';chatQ(q);}
function chatKey(e){const i=e.target,H=CHAT.hist;if(e.key==='ArrowUp'&&H.length){e.preventDefault();CHAT.hi=CHAT.hi<0?H.length-1:Math.max(0,CHAT.hi-1);i.value=H[CHAT.hi];}
 else if(e.key==='ArrowDown'&&CHAT.hi>=0){e.preventDefault();CHAT.hi++;if(CHAT.hi>=H.length){CHAT.hi=-1;i.value='';}else i.value=H[CHAT.hi];}
 else if(e.key==='Escape')i.value='';}
function chatClear(){CHAT.msgs=[];CHAT.mem={};agRender();}
function chatShowMarks(i){const m=CHAT.msgs[i];if(!m||!m.a)return;const r=m.a,q=(CHAT.msgs[i-1]||{}).q||'';SMCV.marks=r.marks;SMCV.markAsset=r.asset;SMCV.markNote=q;
 if(currentAsset!==r.asset)selectAsset(r.asset);const b=document.querySelector('button[onclick*="\'analysis\'"]');switchSector('analysis',b);setTimeout(()=>{try{renderSmcChart();const c=$('smcCard');if(c)c.scrollIntoView({behavior:'smooth',block:'center'});}catch(e){}},300);}

/* ---------- כרטיסים נעוצים (מתרעננים כל 15 שניות) ---------- */
const CH_INAME={price:'מחיר',trend:'מגמה',sr:'תמיכה והתנגדות',bos:'מבנה (BOS/CHoCH)',fvg:'FVG פתוחים',liq:'נזילות',fib:'פיבונאצ׳י',psych:'רמות עגולות',sess:'סשנים',news:'כותרות',fng:'פחד וחמדנות',ctx:'VIX ודולר',heat:'מפת חום',committee:'ניתוח הוועדה',signal:'איתות פעיל'};
function chPinTitle(p){const g=['sess','fng','ctx'].includes(p.intent),mk=CH_MKT.includes(p.intent);return (CH_INAME[p.intent]||p.intent)+(g?'':' · '+chNm(p.asset).s)+(mk?' · '+CH_TFN[p.tf]:'');}
function chPins(){if(!Array.isArray(appData.chatPins))appData.chatPins=[];return appData.chatPins;}
function chatPin(i){const m=CHAT.msgs[i];if(!m||!m.a||!m.a.pin)return;const r=m.a,q=(CHAT.msgs[i-1]||{}).q||'',P=chPins();
 if(P.some(p=>p.intent===r.intent&&p.asset===r.asset&&p.tf===r.tf&&p.q===q)){toast('הכרטיס כבר נעוץ');return;}
 if(P.length>=6){toast('אפשר לנעוץ עד 6 כרטיסים');return;}
 P.push({q,intent:r.intent,asset:r.asset,tf:r.tf,t:Date.now()});CHAT.pinRes[P.length-1]=r;saveData();chPaintPins();toast('📌 נעוץ. מתעדכן כל 15 שניות כשהלשונית פתוחה');}
/* הסרה = קודם לארכיון, ורק אחרי שהשמירה הצליחה מסירים */
async function chatUnpin(i){const P=chPins(),p=P[i];if(!p)return;let ok=false;try{await archAppend('chatPins','כרטיסי שיחה נעוצים שהוסרו',[p]);ok=true;}catch(e){ok=false;}
 if(!ok){toast('לא הצלחתי לשמור בארכיון, הכרטיס לא הוסר');return;}P.splice(i,1);CHAT.pinRes={};saveData();chPaintPins();chatPinTick();}
function chPinsHtml(){const P=chPins();if(!P.length)return '';
 return `<div class="card"><div class="card-header"><h3>📌 כרטיסים נעוצים</h3><span class="muted small">מתעדכנים כל 15 שניות כשהלשונית פתוחה</span></div><div class="ch-pins">${P.map((p,i)=>{const r=CHAT.pinRes[i];
  return `<div class="ch-pin"><div class="ch-pin-h"><b>${esc(chPinTitle(p))}</b><button class="mini-btn" aria-label="הסר כרטיס" onclick="chatUnpin(${i})">✕</button></div>${r?`<div class="small">${chTxt(r.text)}</div>${chStamp(r)}`:'<div class="muted small">טוען…</div>'}</div>`;}).join('')}</div></div>`;}
function chPaintPins(){const e=$('chPins');if(e)e.innerHTML=chPinsHtml();}
/* נקרא מ-main.js כל 15 שניות, וגם כשהלשונית נפתחת */
async function chatPinTick(){const P=chPins();if(!P.length||CHAT.pinBusy)return;CHAT.pinBusy=true;
 try{const R=await Promise.all(P.map(p=>chatAsk(p.q||'',{intent:p.intent,asset:p.asset,tf:p.tf}).catch(()=>null)));R.forEach((r,i)=>{if(r)CHAT.pinRes[i]=r;});}finally{CHAT.pinBusy=false;}chPaintPins();}
