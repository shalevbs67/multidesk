/* ועדה · הזירה: מנוע "שים לב". סורק נתונים אמיתיים ומייצר הבחנות (observation). בלי DOM ובלי ציור.
   הבחנה = {id, det (גלאי), sev (חומרה), a (נכס), title, say (משפט הבועה), ev (ראיות [שם, ערך]), act (מה לעשות), ag (סוכן), t, px, atr, exc (חריג)}.
   כלל ברזל: בלי ראיה מספרית אין הבחנה, ובלי מקור נתונים אין ציור. נשמר ב-appData.floor (log, irr, st, seenV). */
const FLE={k:{},busy:false,t:0,queue:[],cur:null,last:[]};
/* הגלאים: שם, סוכן אחראי, ושעות צינון (אותה הבחנה לא חוזרת לפני כן) */
const FL_DET={
 level:{n:'קרבה לרמה מרכזית',ag:'scan',cool:6,d:'מחיר במרחק של פחות מ-0.3 ATR מרמת תמיכה/התנגדות'},
 vol:{n:'שינוי משטר תנודתיות',ag:'risk',cool:12,d:'ATR מול הממוצע שלו ב-50 הנרות האחרונים'},
 ema:{n:'חציית EMA50/200 או מתיחה',ag:'scan',cool:12,d:'חציה ב-3 הנרות האחרונים, או מחיר רחוק יותר מ-3 ATR מ-EMA50'},
 event:{n:'אירוע מאקרו מתקרב',ag:'news',cool:24,d:'אירוע בהשפעה גבוהה בשעתיים הקרובות'},
 verdict:{n:'פסק הוועדה השתנה',ag:'time',cool:2,d:'פסק תרחיש ב-cmtCore שונה מהפעם הקודמת שהסתכלת'}};
const FL_EVAL={bars:6,mv:1}; /* מדד תועלת: האם תוך 6 נרות שעה המחיר זז לפחות 1 ATR מנקודת ההבחנה */
function flData(){const F=appData.floor||(appData.floor={});F.log=F.log||[];F.irr=F.irr||{};F.st=F.st||{};F.seenV=F.seenV||{};F.later=F.later||{};return F;}
const flNm=a=>(ASSET_PROFILES[a]||{}).short||a;
const flF=(v,d)=>v==null||!isFinite(v)?'-':(+v).toFixed(d==null?2:d);
/* ---------- נתונים: נרות שעה אמיתיים לכל נכס (מטמון 5 דקות) ---------- */
async function flFetchAll(force){if(FLE.busy)return;FLE.busy=true;const now=Date.now();
 try{await Promise.all(Object.keys(ASSET_PROFILES).map(async a=>{const c=FLE.k[a];if(!force&&c&&now-c.t<3e5)return;
  try{const r=await getKlines(a,'1h',500);FLE.k[a]=r&&r.data&&r.data.length>260?{t:Date.now(),data:r.data,src:(r.src&&r.src.label)||''}:{t:Date.now(),fail:true};}catch(e){FLE.k[a]={t:Date.now(),fail:true};}}));}
 finally{FLE.busy=false;}}
/* מדדים מנרות: מחיר, ATR וממוצע שלו, EMA50/200, רמות (analyze) */
function flInd(bars){if(!bars||bars.length<260)return null;const X=mkX(bars,36e5),A=gATR(X,14),e50=gEMA(X,50),e200=gEMA(X,200),n=X.n,an=analyze(bars);
 const aw=A.slice(-50).filter(v=>isFinite(v)),avg=aw.reduce((p,q)=>p+q,0)/(aw.length||1);
 return {X,n,px:X.C[n-1],atr:A[n-1],atrAvg:avg,A,e50,e200,an,t:X.T[n-1]};}
function flIndA(a){const k=FLE.k[a];if(!k||k.fail)return null;if(k.I&&k.It===k.t)return k.I;k.I=flInd(k.data);k.It=k.t;return k.I;}
/* ---------- הגלאים: כל אחד מחזיר הבחנה עם ראיות, או null ---------- */
function flObs(det,a,key,o,I,now){return Object.assign({id:det+'|'+a+'|'+key,det,a,t:now,px:I?I.px:null,atr:I?I.atr:null,ag:FL_DET[det].ag,sev:1,exc:false},o);}
function flDetLevel(a,I,now){if(!I||!(I.atr>0))return null;const L=[...I.an.res.map(x=>({p:x.p,n:x.n,k:'התנגדות'})),...I.an.sup.map(x=>({p:x.p,n:x.n,k:'תמיכה'}))];if(!L.length)return null;
 const z=L.sort((p,q)=>Math.abs(I.px-p.p)-Math.abs(I.px-q.p))[0],d=Math.abs(I.px-z.p)/I.atr;if(d>=.3)return null;
 /* נגיעות קודמות ב-300 הנרות האחרונים: קבוצת נרות שנגעה באזור (±0.3 ATR), ואיפה נסגר הנר 5 נרות אחרי */
 const X=I.X,tol=.3*I.atr,T=[];let lastJ=-99;for(let j=Math.max(1,I.n-300);j<I.n-6;j++){if(X.H[j]>=z.p-tol&&X.L[j]<=z.p+tol){if(j-lastJ>=5)T.push(j);lastJ=j;}}
 const tch=T.slice(-5).map(j=>{const c=X.C[j+5],above=z.k==='התנגדות';return above?(c<z.p-tol?'rej':c>z.p+tol?'brk':'mid'):(c>z.p+tol?'rej':c<z.p-tol?'brk':'mid');});
 const rej=tch.filter(x=>x==='rej').length,brk=tch.filter(x=>x==='brk').length;
 return flObs('level',a,z.k+'|'+(+z.p).toPrecision(5),{sev:2,lv:z.p,title:`${flNm(a)}: ${flF(d)} ATR מה${z.k} ב-${fmtP(z.p)}`,
  say:`שים לב: ${flNm(a)} ${flF(d,1)} ATR מה${z.k} ב-${fmtP(z.p)}.`+(tch.length?` ב-${tch.length} הנגיעות האחרונות: ${rej} נדחו, ${brk} נפרצו.`:' אין נגיעות קודמות ב-300 הנרות האחרונים.'),
  ev:[['מחיר (H1)',fmtP(I.px)],['רמה',`${fmtP(z.p)} (${z.k}, ${z.n} נקודות מפנה)`],['ATR(14) שעתי',fmtP(I.atr)],['מרחק',`|${fmtP(I.px)} − ${fmtP(z.p)}| ÷ ${fmtP(I.atr)} = ${flF(d)} ATR`],['נגיעות קודמות (300 נרות)',tch.length?`${tch.length}: נדחו ${rej}, נפרצו ${brk}, לא הוכרע ${tch.length-rej-brk}`:'אין']],
  act:'לא נכנסים לפני תגובה ברורה ברמה: סגירת נר מעבר לרמה = פריצה, פתיל וחזרה = דחייה.'},I,now);}
function flDetVol(a,I,now){if(!I||!(I.atr>0&&I.atrAvg>0))return null;const F=flData(),S=F.st[a]||(F.st[a]={}),r=I.atr/I.atrAvg,cls=r>=1.4?'high':r<=.7?'low':'norm',prev=S.vc;S.vc=cls;S.vr=+r.toFixed(3);
 if(cls==='norm'||cls===prev)return null;
 return flObs('vol',a,cls+'|'+new Date(now).toISOString().slice(0,10),{sev:cls==='high'?2:1,title:`${flNm(a)}: תנודתיות ${cls==='high'?'גבוהה':'נמוכה'} פי ${flF(r)} מהרגיל`,
  say:`שים לב: ה-ATR של ${flNm(a)} ${cls==='high'?'גבוה':'נמוך'} פי ${flF(r,1)} מהממוצע שלו. ${cls==='high'?'סטופים צפופים ייפגעו מרעש.':'שוק רדום: פריצות חלשות, יעדים רחוקים פחות סבירים.'}`,
  ev:[['ATR(14) עכשיו',fmtP(I.atr)],['ממוצע ATR ב-50 נרות',fmtP(I.atrAvg)],['יחס',`${fmtP(I.atr)} ÷ ${fmtP(I.atrAvg)} = ${flF(r)}`],['סף',cls==='high'?'≥ 1.40':'≤ 0.70'],['משטר קודם',prev?({high:'גבוה',low:'נמוך',norm:'רגיל'})[prev]:'לא נמדד']],
  act:cls==='high'?'הקטן גודל פוזיציה או הרחק סטופ (ביחידות ATR), לא שניהם.':'אל תצפה ליעדים רחוקים. עדיף לחכות לפריצה עם נפח.'},I,now);}
function flDetEma(a,I,now){if(!I||!(I.atr>0))return null;const n=I.n,E5=I.e50,E2=I.e200,sg=j=>Math.sign(E5[j]-E2[j]);
 for(let j=n-1;j>=n-3;j--){if(isFinite(E2[j-1])&&sg(j)!==sg(j-1)&&sg(j)!==0){const up=sg(j)>0;
  return flObs('ema',a,'x|'+I.X.T[j],{sev:2,title:`${flNm(a)}: ${up?'צלב זהב':'צלב מוות'} (EMA50 ${up?'מעל ':'מתחת ל-'}EMA200)`,say:`שים לב: ב-${flNm(a)} ה-EMA50 חצה ${up?'מעל ':'מתחת ל-'}EMA200 לפני ${n-1-j} נרות שעה. זה שינוי מגמה ארוך, לא טריגר כניסה.`,
   ev:[['EMA50 עכשיו',fmtP(E5[n-1])],['EMA200 עכשיו',fmtP(E2[n-1])],['לפני החציה',`EMA50 ${fmtP(E5[j-1])} מול EMA200 ${fmtP(E2[j-1])}`],['מתי',ilTime(I.X.T[j])]],
   act:'חפש עסקאות בכיוון החציה רק אחרי נסיגה, לא ברדיפה.'},I,now);}}
 const s=(I.px-E5[n-1])/I.atr;if(Math.abs(s)<=3)return null;
 return flObs('ema',a,'s|'+Math.sign(s)+'|'+Math.floor(now/216e5),{sev:1,title:`${flNm(a)}: מתוח ${flF(Math.abs(s),1)} ATR ${s>0?'מעל ':'מתחת ל-'}EMA50`,
  say:`שים לב: ${flNm(a)} רחוק ${flF(Math.abs(s),1)} ATR ${s>0?'מעל ':'מתחת ל-'}EMA50. כניסה ${s>0?'בלונג':'בשורט'} עכשיו היא רדיפה.`,
  ev:[['מחיר',fmtP(I.px)],['EMA50',fmtP(E5[n-1])],['ATR(14)',fmtP(I.atr)],['מתיחה',`(${fmtP(I.px)} − ${fmtP(E5[n-1])}) ÷ ${fmtP(I.atr)} = ${flF(s)} ATR`],['סף','3 ATR']],
  act:'לא רודפים. מחכים לנסיגה לממוצע או לנר היפוך עם אישור.'},I,now);}
function flDetEvents(now){const by={};Object.keys(ASSET_PROFILES).forEach(a=>{try{cmtEvents(a).forEach(e=>{if(e.ts>now&&e.ts-now<=2*36e5){const k=e.e+'|'+e.ts;(by[k]=by[k]||{e,as:[]}).as.push(a);}});}catch(x){}});
 return Object.values(by).map(({e,as})=>{const m=Math.round((e.ts-now)/6e4),a=as.includes(currentAsset)?currentAsset:as[0],exc=m<=30;
  return flObs('event',a,e.e+'|'+e.ts,{sev:exc?3:2,exc,title:`${e.e} בעוד ${m} דק׳`,say:`שים לב: ${e.e} בעוד ${m} דקות (${ilTime(e.ts)}). השפעה גבוהה על ${as.map(flNm).join(', ')}.`,
   ev:[['אירוע',e.e],['שעה',ilTime(e.ts)],['בעוד',`${m} דק׳`],['נכסים בהשפעה גבוהה',as.map(flNm).join(', ')],['חלון חסימה בוועדה',`${EVWIN.pre/6e4} דק׳ לפני עד ${EVWIN.post/6e4} דק׳ אחרי`]],
   act:exc?'לא פותחים עסקה חדשה עכשיו. בפוזיציה פתוחה: שקול הקטנה או סטופ לנקודת הכניסה.':'תכנן מראש: אין כניסה חדשה 60 דק׳ לפני האירוע.'},flIndA(a),now);});}
/* מיפוי גורמי cmtCore לסוכנים: מי "אחראי" על כל גורם */
const FL_FAG={ma:'scan',stretch:'scan',trend4:'scan',trend1:'scan',e200:'scan',rsi:'scan',obs:'scan',prot:'scan',fib:'scan',macro:'news',event:'news',scen:'time',morning:'time',side:'time',rr:'exit',stop:'risk',dist:'risk',size:'risk',riskstate:'risk'};
function flDetVerdict(now){const F=flData(),out=[];Object.keys(LV.res||{}).forEach(a=>{const R=LV.res[a];if(!R||!R.SC)return;
 R.SC.forEach(s=>{if(!s.P)return;const k=a+'|'+s.id,prev=F.seenV[k],cur={v:s.P.v,sc:s.P.score,t:R.t};F.seenV[k]=cur;if(!prev||prev.v===cur.v)return;
  const top=s.P.R.slice().sort((x,y)=>Math.abs(y.w)-Math.abs(x.w))[0]||{};
  out.push(flObs('verdict',a,s.id+'|'+R.t,{sev:2,ag:FL_FAG[top.id]||'time',title:`${flNm(a)} · ${s.name}: ${prev.v} ← ${cur.v}`,
   say:`שים לב: פסק הוועדה לתרחיש "${s.name}" ב-${flNm(a)} השתנה מ"${prev.v}" (${prev.sc}) ל"${cur.v}" (${cur.sc}).`,
   ev:[['קודם',`${prev.v} · ציון ${prev.sc} · ${ilTime(prev.t)}`],['עכשיו',`${cur.v} · ציון ${cur.sc} · ${ilTime(cur.t)}`],['הגורם החזק ביותר עכשיו',top.txt?`${top.txt} (${top.w>0?'+':''}${top.w})`:'-'],['ספי פסק','≥68 לבצע · ≥45 לחכות · אחרת לוותר']],
   act:'פתח את התרחיש בחדר הניתוחים וראה איזה גורם השתנה לפני שאתה פועל.'},flIndA(a),now));});});return out;}
/* ---------- סריקה: כל הגלאים, צינון, רישום ביומן ---------- */
function flScanList(now){const L=[];Object.keys(ASSET_PROFILES).forEach(a=>{const I=flIndA(a);if(!I)return;[flDetLevel,flDetVol,flDetEma].forEach(f=>{try{const o=f(a,I,now);if(o)L.push(o);}catch(e){}});});
 try{L.push(...flDetEvents(now));}catch(e){}try{L.push(...flDetVerdict(now));}catch(e){}
 if(typeof flDetMore==='function')try{L.push(...flDetMore(now));}catch(e){}
 return L;}
function flLogPut(o){const F=flData();F.log.unshift({id:o.id,det:o.det,a:o.a,t:o.t,px:o.px,atr:o.atr,ag:o.ag,sev:o.sev,exc:o.exc,title:o.title,say:o.say,ev:o.ev,act:o.act,lv:o.lv,pop:0,re:null,out:null});
 if(F.log.length>300){const old=F.log.splice(300);try{archAppend('floor-log','הבחנות ישנות מהזירה',old);}catch(e){}}}
function flScan(now){now=now||Date.now();const F=flData(),L=flScanList(now),fresh=[];
 L.forEach(o=>{const c=(FL_DET[o.det]||{cool:6}).cool*36e5;if(F.log.some(x=>x.id===o.id&&now-x.t<c))return;flLogPut(o);fresh.push(o);});
 FLE.last=L;FLE.t=now;try{flEval(now);}catch(e){}
 const gate=typeof flAttend==='function'?flAttend:(o=>true);fresh.sort((p,q)=>q.sev-p.sev).forEach(o=>{if(gate(o,now))FLE.queue.push(o.id);});
 Object.keys(F.later).forEach(id=>{if(F.later[id]<=now){delete F.later[id];if(!FLE.queue.includes(id))FLE.queue.push(id);}});
 saveData();return fresh;}
/* מדד תועלת לכל הבחנה: מה עשה המחיר ב-6 נרות השעה שאחריה */
function flEval(now){const F=flData();F.log.forEach(x=>{if(x.out||x.px==null||!(x.atr>0))return;if(now-x.t<(FL_EVAL.bars+1)*36e5)return;const k=FLE.k[x.a];if(!k||k.fail)return;
 const B=k.data.filter(b=>b.t>=x.t-36e5&&b.tc<now).filter(b=>b.t+36e5>x.t).slice(0,FL_EVAL.bars);if(B.length<FL_EVAL.bars)return;
 const mv=Math.max(...B.map(b=>Math.max(b.h-x.px,x.px-b.l)))/x.atr;x.out={mv:+mv.toFixed(2),ok:mv>=FL_EVAL.mv?1:0};});}
/* ---------- פעולות המשתמש על הבחנה ---------- */
function flObsById(id){return flData().log.find(x=>x.id===id)||null;}
function flMark(id,act){const x=flObsById(id);if(!x)return;x.re=act;x.reT=Date.now();const F=flData();
 if(act==='irr')F.irr[x.det]=(F.irr[x.det]||0)+1;if(act==='later')F.later[id]=Date.now()+30*6e4;saveData();}
/* ---------- מה כל סוכן רואה עכשיו: יעד בעולם לפי הנתונים ---------- */
function flAgWant(ag){const now=Date.now(),a=FL.a||currentAsset,I=flIndA(a);
 if(ag.id==='news'){let e=null;try{e=Object.keys(ASSET_PROFILES).flatMap(k=>cmtEvents(k)).filter(z=>z.ts>now&&z.ts-now<=2*36e5).sort((p,q)=>p.ts-q.ts)[0];}catch(x){}
  if(e)return {st:'news',alert:e.ts-now<=30*6e4,why:`"${e.e}" בעוד ${Math.round((e.ts-now)/6e4)} דק׳`};}
 if(ag.id==='risk'&&I&&I.atrAvg>0&&I.atr/I.atrAvg>=1.4)return {st:'risk',alert:1,why:`ATR של ${flNm(a)} פי ${flF(I.atr/I.atrAvg)} מהממוצע`};
 if(ag.id==='scan'&&I){const o=flDetLevelPeek(a,I);if(o)return {st:'chart',why:o};}
 if(ag.id==='time'){const s=flSessOpen(now);if(s)return {st:'timing',why:`${s.s.short} נפתח לפני ${Math.round((now-s.o)/6e4)} דק׳`};}
 if(ag.id==='exit'&&flOpenPos().length)return {st:'exits',why:`${flOpenPos().length} פוזיציות פתוחות במעקב`};
 if(ag.id==='tm'){const bad=Object.keys(FLE.k).filter(k=>FLE.k[k].fail);if(bad.length)return {st:'tm',alert:1,why:`אין נתונים ל-${bad.map(flNm).join(', ')}`};}
 return null;}
function flDetLevelPeek(a,I){const L=[...I.an.res,...I.an.sup];if(!L.length||!(I.atr>0))return '';const z=L.sort((p,q)=>Math.abs(I.px-p.p)-Math.abs(I.px-q.p))[0],d=Math.abs(I.px-z.p)/I.atr;return d<.6?`${flNm(a)} ${flF(d)} ATR מרמה ${fmtP(z.p)}`:'';}
function flSessOpen(now){for(const k of ['london','ny','wall']){const s=SESS[k],st=sessionState(s,now);if(st.open&&now-st.cur.o<=20*6e4)return {s,o:st.cur.o,k};}return null;}
function flOpenPos(){return (appData.signals||[]).filter(s=>s.taken&&!s.done&&s.st==='open');}
/* ---------- העולם כלוח מחוונים: שעה=סשן, מזג אוויר=תנודתיות, חלון מואר=איתות פתוח, מים=Funding ---------- */
const FL_SKY={ny:['#7fb0e6','#f0d9b5'],wall:['#7fb0e6','#f0d9b5'],london:['#a9cdf0','#eef5fb'],asia:['#3b4a7a','#8c86b8'],none:['#1c2540','#3e4a6e']};
function flSkyNow(now){const op=['wall','ny','london','asia'].filter(k=>sessionState(SESS[k],now).open);return {k:op[0]||'none',open:op};}
function flVolLvl(){const a=FL.a||currentAsset,I=flIndA(a);
 if(VX&&VX.v!=null)return {lvl:{high:3,mid:2,norm:1,low:0}[VX.lvl]||0,src:VX.src+': '+flF(VX.v,1)};
 if(I&&I.atrAvg>0){const r=I.atr/I.atrAvg;return {lvl:r>=1.4?3:r>=1.15?2:r>=.85?1:0,src:`ATR ${flNm(a)} פי ${flF(r)} מהממוצע`};}return null;}
function flWorldData(W){const now=Date.now(),sk=flSkyNow(now),SN={wall:'וול סטריט',ny:'ניו יורק',london:'לונדון',asia:'אסיה',none:'אין סשן פתוח'};
 W.sky=FL_SKY[sk.k];W.clock.lab=SN[sk.k];W.wx=flVolLvl();if(!W.wx)W.wxNo=1;
 const open=new Set(flOpenSig().map(s=>s.asset));W.wins.forEach(w=>{w.lit=open.has(w.a);});
 const D=typeof DER!=='undefined'&&DER.BTCUSD;if(D&&now-D.t<36e5&&D.fr!=null){W.tide.lvl=Math.max(.05,Math.min(.95,.5+D.fr/.0012));W.tide.neg=D.fr<0;W.tide.lab='Funding '+(D.fr*100).toFixed(3)+'%';}
 const s=flSessOpen(now),vr=FLE.last.some(o=>o.det==='verdict');
 FL.stx={timing:{lamps:[sessionState(SESS.london,now).open?1:0,sessionState(SESS.ny,now).open?1:0,vr?2:0],boardTxt:s?s.s.short+' נפתח':'טריגרים'},
  news:{alert:FL.ag.some(g=>g.id==='news'&&g.alert)},risk:{alert:FL.ag.some(g=>g.id==='risk'&&g.alert)}};}
function flOpenSig(){return (appData.signals||[]).filter(s=>!s.done&&s.st==='open'&&s.src!=='backfill');}
