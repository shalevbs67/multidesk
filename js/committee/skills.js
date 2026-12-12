/* ועדה · כלים משותפים: בדיקות השערים הישנים (משמשות כיועצים בוועדת 6 התפקידים), נגזרות, VIX ו"מה השתנה" */
/* ועדת הסקילים הישנה (שערים חוסמים, committee, cmBadge) הוסרה בשלב 2 והוחלפה ב-js/committee/six.js */
const GRP={XAUUSD:'metals',XAGUSD:'metals',US500:'idx',NAS100:'idx',BTCUSD:'crypto',ETHUSD:'crypto'};
/* ----- אירועים (עם מטמון) ----- */
let _evc={t:0,v:[]};
function skEvents(){if(Date.now()-_evc.t>6e4)_evc={t:Date.now(),v:allEvents()};return _evc.v;}
function skNextEvent(asset,hrs){const cat=ASSET_PROFILES[asset].cat,now=Date.now();return skEvents().find(e=>e.aff[cat]==='high'&&e.ts>now-30*6e4&&e.ts<now+hrs*36e5);}
/* ----- שערים ----- */
function skHtf(asset,tf,c){const s=SIG[asset];if(!s||!s.tfs)return {ok:true,m:0,hb:[]};
 const hb=TFORD.slice(TFORD.indexOf(tf)+1).map(k=>s.tfs[k]?s.tfs[k].bias:null).filter(v=>v!=null);
 if(!hb.length){const b=s.tfs[tf]?s.tfs[tf].bias:0;return {ok:c.d*b>-0.34,m:c.d*b,hb:[b]};}
 const al=hb.map(v=>v*c.d),m=al.reduce((a,b)=>a+b,0)/al.length;return {ok:m>=0.17&&Math.min(...al)>-0.5,m,hb};}
function skEvt(asset,tf,c){if(typeof evBlockAt==='function'){const e=evBlockAt(asset,c.t+(TFMS[tf]||36e5));return e?{ok:false,ev:{name:e.e,ts:e.ts}}:{ok:true};}const cat=ASSET_PROFILES[asset].cat,st=c.t+(TFMS[tf]||36e5),now=Date.now(),w=t=>t>=0&&t<=50*6e4;
 const ev=skEvents().find(e=>e.aff[cat]==='high'&&(w(st-(e.ts-20*6e4))||((now-st)<90*6e4&&w(now-(e.ts-20*6e4)))));return ev?{ok:false,ev}:{ok:true};}
function skTyp(c){const n=(c.cats||[]).length;return {ok:n>=2,n};}
function skBase(asset,tf,c){if(c.score<68||tf==='M15')return false;if(c.parts&&c.parts.htf<0)return false;return !realBlock(asset,tf,c.d);}
function skDup(asset,tf,c){const g=GRP[asset];if(!g)return false;const sT=c.t+(TFMS[tf]||36e5);
 for(const a of Object.keys(GRP)){if(a===asset||GRP[a]!==g)continue;const s=SIG[a];if(!s||!s.tfs)continue;
  for(const k of TFORD){const o=s.tfs[k];if(!o||!o.cl)continue;
   for(const x of o.cl){if(x.d!==c.d||Math.abs(x.t+(TFMS[k]||36e5)-sT)>3*36e5)continue;
    if(!skBase(a,k,x)||!skHtf(a,k,x).ok||!skTyp(x).ok)continue;
    if(x.score>c.score||(x.score===c.score&&a<asset))return a;}}}
 return false;}
/* ----- נתוני יועצים: נגזרות ו-VIX ----- */
const DER={},VX={t:0};
async function skDerive(){const out=[];for(const a of Object.keys(ASSET_PROFILES)){const p=ASSET_PROFILES[a];if(!p.bm||(p.cat!=='crypto'&&p.cat!=='metals'))continue;out.push(a);}
 await Promise.all(out.map(async a=>{const s=ASSET_PROFILES[a].bm;try{const pi=await hj('https://fapi.binance.com/fapi/v1/premiumIndex?symbol='+s);if(!pi||!pi.lastFundingRate)throw 0;let oc=null;try{const oh=await hj('https://fapi.binance.com/futures/data/openInterestHist?symbol='+s+'&period=1h&limit=25');if(oh&&oh.length>1)oc=(+oh[oh.length-1].sumOpenInterestValue/+oh[0].sumOpenInterestValue-1)*100;}catch(e){}
  DER[a]={t:Date.now(),fr:+pi.lastFundingRate,oi:oc};}catch(e){}if(!DER[a]||Date.now()-DER[a].t>6e5){try{const d=await altDeriv(a);if(d)DER[a]=d;}catch(e){}}}));}
async function skVix(){if(Date.now()-VX.t<9e5&&VX.v!=null)return;
 try{const j=await hj('https://cdn.cboe.com/api/global/delayed_quotes/quotes/_VIX.json');const v=j&&j.data&&+j.data.current_price;if(v>5&&v<100){Object.assign(VX,{t:Date.now(),v,src:'VIX (CBOE, מושהה)',lvl:v>=25?'high':v>=20?'mid':v<15?'low':'norm',approx:false});return;}}catch(e){}
 try{const k=await hj('https://fapi.binance.com/fapi/v1/klines?symbol=SPYUSDT&interval=1h&limit=500');if(Array.isArray(k)&&k.length>200){const c=k.map(x=>+x[4]),r=[];for(let i=1;i<c.length;i++)r.push(Math.log(c[i]/c[i-1]));const sd=a=>{const m=a.reduce((x,y)=>x+y,0)/a.length;return Math.sqrt(a.reduce((x,y)=>x+(y-m)*(y-m),0)/a.length);};
  const rec=sd(r.slice(-120)),all=sd(r),ratio=rec/all;Object.assign(VX,{t:Date.now(),v:rec*Math.sqrt(8760)*100,ratio,src:'קירוב: תנודתיות ממומשת של SPY (לא VIX)',lvl:ratio>=1.5?'high':ratio>=1.2?'mid':ratio<.8?'low':'norm',approx:true});return;}}catch(e){}
 VX.t=Date.now();VX.v=null;}
const VXL={high:'גבוהה',mid:'מוגברת',norm:'רגילה',low:'נמוכה'};
function skRefresh(){skDerive().catch(()=>{});skVix().catch(()=>{});}
/* ----- דעות הוועדה על איתות ----- */
/* ----- מה השתנה ----- */
const CHG={prev:null,init:false};
function chgSnapNow(){const seen={};appData.signals.filter(s=>s.src!=='backfill').slice(0,200).forEach(s=>{seen[s.key]=(s.done||s.st!=='open')?'c':'o';});const bias={},scen={};
 Object.keys(SIG).forEach(a=>{const s=SIG[a];if(!s||!s.tfs)return;bias[a]={H4:s.tfs.H4?+s.tfs.H4.bias.toFixed(2):null,Daily:s.tfs.Daily?+s.tfs.Daily.bias.toFixed(2):null};try{const B=lsBuild(a);if(B&&B.list)B.list.forEach(x=>{scen[x.key]=x.st;});}catch(e){}});
 return {t:Date.now(),seen,bias,scen,nsig:Object.keys(SIG).filter(a=>SIG[a]&&SIG[a].tfs).length};}
function chgInit(){if(CHG.init)return;CHG.init=true;CHG.prev=appData.lastVisit||null;}
function chgSave(){chgInit();const n=chgSnapNow();if(!n.nsig)return;appData.lastVisit=n;try{saveData();}catch(e){}}
function chgDiff(){chgInit();const p=CHG.prev;if(!p)return {first:true};const now=chgSnapNow(),o={t:p.t,newS:[],closed:[],flips:[],scen:[]};
 appData.signals.filter(s=>s.src!=='backfill').forEach(s=>{const was=p.seen[s.key],is=(s.done||s.st!=='open')?'c':'o';if(!was&&is==='o')o.newS.push(s);else if(!was&&is==='c')o.closed.push(s);else if(was==='o'&&is==='c')o.closed.push(s);});
 Object.keys(now.bias).forEach(a=>{['H4','Daily'].forEach(k=>{const b0=p.bias&&p.bias[a]?p.bias[a][k]:null,b1=now.bias[a][k];if(b0!=null&&b1!=null&&Math.sign(b0)!==Math.sign(b1)&&Math.abs(b1-b0)>=.17)o.flips.push({a,k,b0,b1});});});
 Object.keys(now.scen).forEach(k=>{const a=p.scen&&p.scen[k],b=now.scen[k];if(a&&a!==b&&(b==='fired'||b==='hit'||b==='failed'||b==='armed'))o.scen.push({k,a,b});});
 o.past=skEvents().filter(e=>e.ts>p.t&&e.ts<Date.now()&&Object.values(e.aff).includes('high'));return o;}
function chgHTML(){const o=chgDiff();if(o.first)return '<p class="muted small">זו הפעם הראשונה שנשמרת תמונת מצב. בביקור הבא תראה כאן מה השתנה.</p>';
 const nm=a=>(ASSET_PROFILES[a]||{short:a}).short,L=[];
 if(o.newS.length)L.push(`<b>${o.newS.length}</b> איתותים חדשים: ${o.newS.slice(0,4).map(s=>nm(s.asset)+' '+s.tf+' '+(s.d>0?'לונג':'שורט')).join(', ')}`);
 if(o.closed.length){const r=o.closed.reduce((a,s)=>a+(+s.R||0),0);L.push(`<b>${o.closed.length}</b> איתותים נסגרו, סך הכול <b class="${r>=0?'g':'r'}" dir="ltr">${r>=0?'+':''}${r.toFixed(1)}R</b>`);}
 o.flips.forEach(f=>L.push(`הטיית ${f.k} ב${nm(f.a)} התהפכה (${f.b0>0?'עולה':'יורדת'} ← ${f.b1>0?'עולה':'יורדת'})`));
 if(o.scen.length)L.push(`<b>${o.scen.length}</b> תרחישי לייב השתנו: ${o.scen.slice(0,3).map(x=>{const q=x.k.split('|');return nm(q[0])+' '+(LSS[x.b]||[x.b])[0];}).join(', ')}`);
 if(o.past.length)L.push('אירועי מאקרו שעברו: '+o.past.slice(0,2).map(e=>esc(e.name)).join(', '));
 return `<div class="muted small" style="margin-bottom:6px">מאז ${ilTime(o.t)} (לפני ${dur(Date.now()-o.t)})</div>`+(L.length?'<ul class="doc" style="padding-right:18px">'+L.map(x=>'<li>'+x+'</li>').join('')+'</ul>':'<p class="muted small">אין שינוי משמעותי.</p>')+`<button class="mini-btn" onclick="CHG.prev=chgSnapNow();appData.lastVisit=CHG.prev;saveData();renderSignalsUI();if(currentSector==='home')homePaint();">סמן כנקרא</button>`;}
