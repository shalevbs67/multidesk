/* ועדה · ועדת סקילים: שערים, יועצים, 'מה השתנה', כרטיס הוועדה */
/* ===== MultiDesk Pro | ועדת סקילים: שערים, יועצים, "מה השתנה" ===== */
const GRP={XAUUSD:'metals',XAGUSD:'metals',US500:'idx',NAS100:'idx',BTCUSD:'crypto',ETHUSD:'crypto'};
const SKILLS=[
 {id:'htf',n:'שער מגמה גבוהה',k:'gate',d:'חוסם איתות נגד הכיוון של H4 ו-Daily. לא נכנסים נגד הזרם.'},
 {id:'evt',n:'חוסם אירועי מאקרו',k:'gate',d:'אין איתותים חדשים שעה לפני ושעה אחרי אירוע בהשפעה גבוהה (ריבית, NFP). החלון מוגדר בוועדה של חדר הניתוחים.'},
 {id:'dup',n:'מונע כפילויות בין נכסים קשורים',k:'gate',d:'זהב וכסף, S&P ונאסד״ק, ביטקוין ואית׳ריום נעים יחד. נשאר רק האיתות החזק מביניהם באותו כיוון.'},
 {id:'typ',n:'איכות לפי סוגי תנאים',k:'gate',d:'דורש הסכמה של לפחות שני סוגי תנאים שונים (מגמה, מומנטום, נפח, פרייס אקשן...) ולא רק כמה שמות של אותו סוג.'},
 {id:'cost',n:'סטופ ועלות',k:'advice',d:'מוודא שהסטופ מספיק רחוק ביחס לעלות המסחר, ומרחיב אותו כשהתנודתיות קופצת.'},
 {id:'real',n:'ביטחון לפי תוצאות אמיתיות',k:'advice',d:'דעה מבוססת רק על העסקאות האמיתיות שנסגרו. נחלשת כשיש מעט עסקאות.'},
 {id:'der',n:'נגזרות: Funding ו-Open Interest',k:'advice',d:'מזהה צד צפוף בשוק החוזים (ייעוץ בלבד, לא חוסם). זמין לביטקוין, אית׳ריום, זהב וכסף.'},
 {id:'vix',n:'תנודתיות שוק (VIX או קירוב)',k:'advice',d:'מדד פחד כללי (ייעוץ בלבד, לא חוסם). אם אין מקור ל-VIX, מוצג קירוב מתנודתיות SPY ומסומן ככזה.'},
 {id:'chg',n:'מה השתנה',k:'info',d:'משווה את המצב עכשיו למצב בביקור הקודם: איתותים, תרחישים והטיות.'}];
const SKK={gate:['חוסם','b-hi'],advice:['יועץ','b-md'],info:['מידע','b-lo']};
const skOn=id=>!(appData.skillOff&&appData.skillOff[id]);
function skToggle(id){appData.skillOff=appData.skillOff||{};appData.skillOff[id]=skOn(id)?1:0;if(!appData.skillOff[id])delete appData.skillOff[id];saveData();toast(SKILLS.find(s=>s.id===id).n+': '+(skOn(id)?'פועל':'כבוי')+'. הרענון הבא יחיל את השינוי.');try{refreshAsset(true);}catch(e){}if(currentSector==='signals')renderSignalsUI();}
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
function skillGate(asset,tf,c){const why=[];
 if(skOn('htf')&&!skHtf(asset,tf,c).ok)why.push('htf');
 if(skOn('evt')&&!skEvt(asset,tf,c).ok)why.push('evt');
 if(skOn('typ')&&!skTyp(c).ok)why.push('typ');
 if(!why.length&&skOn('dup')&&skDup(asset,tf,c))why.push('dup');
 return {ok:!why.length,why};}
const WHYN={htf:'נגד מגמה גבוהה',evt:'סמוך לאירוע מאקרו',typ:'סוג תנאי יחיד',dup:'כפילות עם נכס קשור'};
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
function skReal(s){const R=realFam(),fs=[...new Set((s.fams||[]).map(f=>f[0]))];let nn=0,es=[];fs.forEach(f=>{const r=R[f];if(r&&r.n>=3){nn+=r.n;es.push(r.sr/(r.n+6));}});
 const e=es.length?es.reduce((a,b)=>a+b,0)/es.length:null;return {e,n:nn};}
function committee(s){const V=[],cat=(ASSET_PROFILES[s.asset]||{}).cat,d=s.d;
 {const hb=TFORD.slice(TFORD.indexOf(s.tf)+1).map(k=>s.bias&&s.bias[k]).filter(v=>v!=null),m=hb.length?hb.reduce((a,b)=>a+b,0)/hb.length*d:null;
  V.push(['htf',m==null?0:m>=.5?1:m>=.17?0:-1,m==null?'אין טיים-פריים גבוה לבדיקה':m>=.5?'H4/Daily חזקים עם הכיוון':m>=.17?'H4/Daily מיושרים קלות עם הכיוון':'H4/Daily נגד או ניטרליים']);}
 {const ev=skNextEvent(s.asset,6);V.push(['evt',ev?-1:0,ev?esc(ev.name)+' בעוד '+dur(ev.ts-Date.now()):'אין אירוע גדול ב-6 שעות הקרובות']);}
 {const n=(s.cats||[]).length;V.push(['typ',n>=3?1:n===2?0:-1,n+' סוגי תנאים מסכימים']);}
 {const ce=((typeof COSTP!=='undefined'&&COSTP[cat])||.001)*s.e/Math.max(s.risk,1e-9);V.push(['cost',ce<=.08?1:ce<=.15?0:-1,'עלות מסחר ≈ '+ce.toFixed(2)+'R מהסיכון']);}
 {const r=skReal(s);V.push(['real',r.e==null||r.n<10?0:r.e>.12?1:r.e<-.12?-1:0,r.e==null||r.n<10?'מדגם קטן ('+r.n+' עסקאות אמיתיות), אין דעה':'תוחלת אמיתית '+(r.e>=0?'+':'')+r.e.toFixed(2)+'R לעסקה ('+r.n+')']);}
 {const D=DER[s.asset];if(D&&Date.now()-D.t<6e5){const f=D.fr,crowdL=f>.0003,crowdS=f<-.0001;V.push(['der',crowdL?(d>0?-1:1):crowdS?(d<0?-1:1):0,'Funding '+(f*100).toFixed(3)+'%'+(crowdL?' (עומס לונגים)':crowdS?' (עומס שורטים)':' (מאוזן)')+(D.oi!=null?' · OI 24ש׳ '+(D.oi>=0?'+':'')+D.oi.toFixed(1)+'%':'')]);}}
 if(VX.lvl&&VX.v!=null&&(cat==='indices'||cat==='crypto')){V.push(['vix',VX.lvl==='high'&&d>0?-1:0,'תנודתיות '+VXL[VX.lvl]+(VX.approx?' (קירוב)':'')]);}
 const sum=V.reduce((a,v)=>a+v[1],0);return {V,sum,verdict:sum>=2?'הוועדה בעד':sum>=0?'הוועדה מסתייגת':'הוועדה נגד'};}
function cmBadge(s){if(s.eng==='CEO')return '';try{const c=committee(s);return `<span class="badge ${c.sum>=2?'b-w':c.sum>=0?'b-md':'b-hi'}" title="${c.V.map(v=>(v[1]>0?'+ ':v[1]<0?'- ':'· ')+(SKILLS.find(k=>k.id===v[0])||{}).n).join('\n')}">ועדה ${c.sum>0?'+':''}${c.sum}</span>`;}catch(e){return '';}}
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
/* ----- כרטיס הוועדה ----- */
function skStatus(id,asset){const s=SIG[asset];try{
 if(id==='htf'){const o=s&&s.tfs;if(!o)return 'ממתין לנתונים';return ['H4','Daily'].map(k=>o[k]?k+' '+(o[k].bias>=0?'+':'')+o[k].bias.toFixed(2):'').filter(Boolean).join(' · ');}
 if(id==='evt'){const e=skNextEvent(asset,48);return e?esc(e.name)+' בעוד '+dur(e.ts-Date.now()):'אין אירוע גדול ב-48 שעות';}
 if(id==='dup'){const g=GRP[asset];return g?'קבוצה: '+Object.keys(GRP).filter(a=>GRP[a]===g).map(a=>ASSET_PROFILES[a].short).join(' + '):'לנכס אין קבוצה';}
 if(id==='typ')return 'נדרשים לפחות 2 סוגי תנאים';
 if(id==='cost')return 'עלות '+(((typeof COSTP!=='undefined'&&COSTP[ASSET_PROFILES[asset].cat])||.001)*100).toFixed(2)+'%, סטופ מינימלי פי 8 מהעלות';
 if(id==='real'){const R=realFam(),n=Object.values(R).reduce((a,r)=>a+r.n,0);return 'מבוסס על '+n+' תוצאות משפחה אמיתיות';}
 if(id==='der'){const D=DER[asset];return D&&Date.now()-D.t<6e5?'Funding '+(D.fr*100).toFixed(3)+'%'+(D.oi!=null?' · OI '+(D.oi>=0?'+':'')+D.oi.toFixed(1)+'%':''):'אין נתונים לנכס הזה (או שהחיבור ל-Binance Futures נכשל)';}
 if(id==='vix')return VX.v!=null&&VX.lvl?'תנודתיות '+VXL[VX.lvl]+' · '+esc(VX.src):'אין מקור זמין כרגע';
 if(id==='chg')return 'מאז הביקור הקודם';
 }catch(e){}return '';}
function skBlocked(asset){const now=Date.now(),out=[];allClusters(asset).forEach(({tf,c})=>{if(c.pre||c.res&&c.res.done&&0)return;if(c.t<now-24*36e5||!skBase(asset,tf,c)||c.ceo)return;const g=skillGate(asset,tf,c);if(!g.ok)out.push({tf,c,why:g.why});});return out.sort((a,b)=>b.c.t-a.c.t);}
function skillsCard(asset){
 const rows=SKILLS.map(k=>{const on=skOn(k.id),b=SKK[k.k];return `<tr><td><b>${k.n}</b> <span class="badge ${b[1]}">${b[0]}</span><div class="muted small">${k.d}</div></td><td class="small">${skStatus(k.id,asset)}</td><td>${k.k==='gate'?`<button class="mini-btn" onclick="skToggle('${k.id}')">${on?'פועל':'כבוי'}</button>`:'<span class="muted small">תמיד</span>'}</td></tr>`;}).join('');
 let live=[];try{live=liveList(asset,SF.min,false);}catch(e){}
 const vt=live.length?live.map(s=>{const c=committee(s);return `<div class="g-box" style="margin-bottom:6px"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><div><span class="badge ${s.d>0?'b-w':'b-hi'}">${s.d>0?'לונג':'שורט'}</span> <b>${s.tf}</b> · ציון ${s.score}</div><span class="badge ${c.sum>=2?'b-w':c.sum>=0?'b-md':'b-hi'}">${c.verdict} (${c.sum>0?'+':''}${c.sum})</span></div><div class="small" style="margin-top:4px">${c.V.map(v=>`<span class="${v[1]>0?'g':v[1]<0?'r':'muted'}">${v[1]>0?'▲':v[1]<0?'▼':'●'} ${(SKILLS.find(k=>k.id===v[0])||{}).n}: ${v[2]}</span>`).join('<br>')}</div></div>`;}).join(''):'<p class="muted small">אין כרגע איתות חי שעבר את כל השערים. זה לגיטימי: "אין איתות" הוא תוצאה.</p>';
 const bl=skBlocked(asset),bh=bl.length?'<ul class="doc" style="padding-right:18px">'+bl.slice(0,8).map(x=>`<li>${x.c.d>0?'לונג':'שורט'} ${x.tf} (${fmtT(x.c.t)}, ציון ${x.c.score}): ${x.why.map(w=>WHYN[w]).join(', ')}</li>`).join('')+'</ul>':'<p class="muted small">לא נחסם אף איתות ב-24 השעות האחרונות.</p>';
 return `<div class="card"><div class="card-header"><h3>ועדת סקילים</h3><span class="muted small">חוקים שמסננים ומחוות דעה, לא מודל שפה</span></div>
 <p class="doc" style="margin-bottom:8px">כל סקיל בודק היבט אחד באיתות. <b>חוסם</b> מוריד איתות לפני שהוא מופיע. <b>יועץ</b> רק נותן דעה (בעד, נגד או ניטרלי) ולא חוסם. אפשר לכבות כל חוסם. ההגדרות והספים הם הערכה שלי ולא הוכחה, והם יכוילו לפי הדוח האמיתי שלך.</p>
 <div class="table-wrapper"><table style="min-width:0"><thead><tr><th>סקיל</th><th>מצב עכשיו (${esc(ASSET_PROFILES[asset].short)})</th><th>חוסם?</th></tr></thead><tbody>${rows}</tbody></table></div>
 <h4 style="margin:12px 0 6px">דעת הוועדה על האיתותים החיים</h4>${vt}
 <h4 style="margin:12px 0 6px">נחסמו ב-24 השעות האחרונות</h4>${bh}
 <h4 style="margin:12px 0 6px">מה השתנה</h4>${chgHTML()}${typeof srcCard==='function'?srcCard():''}</div>`;}
