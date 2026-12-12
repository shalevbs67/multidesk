/* איתותים · השולחן היומי: מנוע של 6 תפקידים על נרות 5 דקות.
   בהשראת השיטה של day-trader-skill (Jake Schincariol, רישיון MIT, github.com/Jakeschincariol/day-trader-skill).
   נכתב מחדש ב-JS לדפדפן; לא הועתק קוד. ההבדלים מהמקור: שני כיוונים (לונג ושורט), עוגנים של פתיחת לונדון וניו יורק
   במקום פתיחת וול סטריט בלבד, ושלושה יעדים (TP1/TP2/TP3) במקום יעד אחד.

   התפקידים:
   1. סורק גרפים   ddScan       מגמה (EMA20/50 על H1), טווח אתמול, ATR
   2. חדשות        ddNewsInfo   כותרות לנכס + אירועי מאקרו (ריבית, אינפלציה, תעסוקה)
   3. תזמון כניסה   ddSession    פריצת טווח הפתיחה (15 דק') של העוגן, בנר סגור בלבד
   4. תכנון יציאה   ddPlan       סטופ באמצע הטווח, TP1/TP2/TP3 ב-1R/2R/3R, נקבע לפני הכניסה
   5. Time Machine  ddSimulate   10,000 הרצות מהנרות של הנכס עצמו + ddHistory: אותה תבנית בכל יום עבר
   6. מנהל סיכונים  ddRisk       מידע בלבד: מרחק לסטופ באחוזים, R של כל יעד, גודל טווח הפתיחה */

const DD_ANCHORS={
 london:{name:'פתיחת לונדון',tz:'Europe/London',h:8,m:0},
 ny:{name:'פתיחת ניו יורק',tz:'America/New_York',h:9,m:30}
};
const DD_CFG={orBars:3,window:48,cutoff:36,tps:[1,2,3],minRiskPct:0.05,replays:10000,seed:19,jitter:2,minSessions:15};

/* זמן העוגן (UTC ms) ביום מסוים בלוח השנה של אזור הזמן שלו */
function ddAnchorAt(anchor,y,m,d){const A=DD_ANCHORS[anchor];return localToUtc(y,m,d,A.h,A.m,A.tz);}
/* כל זמני העוגן מ-n ימים אחורה ועד היום (כולל), לפי לוח השנה של העוגן */
function ddAnchorTimes(anchor,now,days){const A=DD_ANCHORS[anchor],out=[];for(let k=days;k>=0;k--){const p=tzParts(now-k*864e5,A.tz);const t=ddAnchorAt(anchor,+p.year,+p.month,+p.day);if(!out.includes(t))out.push(t);}return out;}

/* חיתוך סשן: מערך באורך window, null בסלוט שאין לו נר */
function ddSlice(byT,t0,W){const s=[];for(let i=0;i<W;i++)s.push(byT.get(t0+i*DD_STEP)||null);return s;}
function ddIndex(bars){const m=new Map();bars.forEach(b=>m.set(b.t,b));return m;}

/* תכנון יציאה: סטופ באמצע טווח הפתיחה (ברירת המחדל של המקור), יעדים ב-1R, 2R, 3R */
function ddPlan(d,e,orh,orl){const stop=(orh+orl)/2,risk=d>0?e-stop:stop-e;if(!(risk>0))return {ok:false,why:'הסטופ לא בצד הנכון של הכניסה'};
 if(risk<e*DD_CFG.minRiskPct/100)return {ok:false,why:`הסטופ קרוב מדי (פחות מ-${DD_CFG.minRiskPct}% מהמחיר): רעש רגיל יוציא אותך`};
 return {ok:true,d,e,stop,risk,tp:DD_CFG.tps.map(r=>e+d*r*risk),rs:DD_CFG.tps.slice()};}

/* תוצאה של תוכנית על רצף נרות: הסטופ נבדק לפני היעדים בכל נר (שמרני) */
function ddWalk(pl,bars){let reached=0,stopped=false,last=pl.e;for(const b of bars){if(!b)continue;last=b.c;
  if(pl.d>0?b.l<=pl.stop:b.h>=pl.stop){stopped=true;break;}
  while(reached<pl.tp.length&&(pl.d>0?b.h>=pl.tp[reached]:b.l<=pl.tp[reached]))reached++;if(reached===pl.tp.length)break;}
 return {reached,stopped,last};}

/* תזמון כניסה: מצב העוגן ברגע now. סשן = window נרות מהעוגן; טווח = orBars הראשונים; כניסה בנר הראשון שנסגר מחוץ לטווח */
function ddSession(byT,t0,now){const W=DD_CFG.window,n=DD_CFG.orBars,S=ddSlice(byT,t0,W),closed=i=>t0+(i+1)*DD_STEP<=now;
 const res={t0,status:'',or:null,trig:null,plan:null,walk:null};
 if(now<t0){res.status='pre';return res;}
 const orB=S.slice(0,n);if(now<t0+n*DD_STEP){res.status='forming';return res;}
 if(orB.some(b=>!b)){res.status='nodata';return res;}
 const orh=Math.max(...orB.map(b=>b.h)),orl=Math.min(...orB.map(b=>b.l));res.or={h:orh,l:orl};
 for(let i=n;i<DD_CFG.cutoff;i++){const b=S[i];if(!b||!closed(i))continue;const d=b.c>orh?1:b.c<orl?-1:0;if(!d)continue;
  res.trig={i,d,t:b.t+DD_STEP,price:b.c};res.plan=ddPlan(d,b.c,orh,orl);
  if(res.plan.ok)res.walk=ddWalk(res.plan,S.slice(i+1).filter((b2,k)=>b2&&closed(i+1+k)));
  res.status='triggered';return res;}
 const lastClosed=S.reduce((a,b,i)=>b&&closed(i)?i:a,-1);
 res.status=lastClosed>=DD_CFG.cutoff-1||now>=t0+DD_CFG.cutoff*DD_STEP?'expired':(lastClosed<n?'nodata':'waiting');return res;}

/* מאגר ה-Time Machine: לכל סלוט בסשן, היחסים (o,h,l,c)/סגירה קודמת מכל סשן עבר מלא */
function ddPool(sessions){const W=DD_CFG.window,pool=Array.from({length:W},()=>[]);
 sessions.forEach(S=>{for(let i=1;i<W;i++){const pc=S[i-1].c,b=S[i];pool[i].push([b.o/pc,b.h/pc,b.l/pc,b.c/pc]);}});return pool;}
function ddRng(seed){let s=seed>>>0;return ()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}

/* Time Machine: replays הרצות של המשך הסשן מנר הכניסה k, בדגימה מהנרות של אותו סלוט (±jitter) בימים קודמים */
function ddSimulate(pool,pl,k,opt){const o=Object.assign({},DD_CFG,opt||{}),W=o.window,rnd=ddRng(o.seed),N=o.replays,cnt=[0,0,0,0],closes=new Float64Array(N);let stops=0,neither=0;
 for(let n=0;n<N;n++){let p=pl.e,reached=0,stopped=false;
  for(let i=k+1;i<W;i++){const j=Math.min(W-1,Math.max(1,i+Math.floor(rnd()*(2*o.jitter+1))-o.jitter)),P=pool[j];if(!P.length)continue;const r=P[Math.floor(rnd()*P.length)];
   const hi=p*r[1],lo=p*r[2];
   if(!stopped&&reached<3){if(pl.d>0?lo<=pl.stop:hi>=pl.stop)stopped=true;else while(reached<3&&(pl.d>0?hi>=pl.tp[reached]:lo<=pl.tp[reached]))reached++;}
   p=p*r[3];}
  cnt[reached]++;if(stopped&&reached===0)stops++;if(!stopped&&reached===0)neither++;closes[n]=p;}
 const srt=Array.from(closes).sort((a,b)=>a-b),pc=q=>srt[Math.min(N-1,Math.floor(q*N))];
 const atLeast=j=>cnt.slice(j).reduce((a,b)=>a+b,0)/N;
 return {replays:N,seed:o.seed,bars:W-1-k,pTP:[atLeast(1),atLeast(2),atLeast(3)],pStop:stops/N,pNeither:neither/N,p5:pc(.05),med:pc(.5),p95:pc(.95)};}

/* היסטוריה: אותה תבנית (אותו עוגן, אותו כיוון) על כל סשן עבר מלא */
function ddHistory(sessions,d){const n=DD_CFG.orBars,out={sessions:sessions.length,trig:0,tp:[0,0,0],stop:0,neither:0,list:[]};
 sessions.forEach(S=>{const orB=S.slice(0,n),orh=Math.max(...orB.map(b=>b.h)),orl=Math.min(...orB.map(b=>b.l));
  for(let i=n;i<DD_CFG.cutoff;i++){const b=S[i],dd=b.c>orh?1:b.c<orl?-1:0;if(!dd)continue;if(dd!==d)break;
   const pl=ddPlan(dd,b.c,orh,orl);if(!pl.ok)break;const w=ddWalk(pl,S.slice(i+1));out.trig++;
   for(let j=0;j<w.reached;j++)out.tp[j]++;if(w.stopped&&!w.reached)out.stop++;if(!w.stopped&&!w.reached)out.neither++;
   out.list.push({t:S[0].t,reached:w.reached,stopped:w.stopped});break;}});
 return out;}

/* הכרעה במילים, לפי TP1 (1R): נקודת האיזון היא 50% מההרצות שפגעו באחד הצדדים */
function ddVerdict(sim){const a=sim.pTP[0],b=sim.pStop;if(a+b<=0)return {k:'flat',t:'אף הרצה לא הגיעה ל-TP1 או לסטופ עד סוף החלון'};
 const gap=(a/(a+b)-0.5)*100,ab=Math.abs(gap);
 const t=ab<5?'קרוב להטלת מטבע':ab<15?(gap>0?'נוטה ל-TP1':'נוטה לסטופ'):(gap>0?'נוטה בבירור ל-TP1':'נוטה בבירור לסטופ');
 return {k:ab<5?'flat':gap>0?'up':'down',t,gap};}

/* סורק גרפים: מגמה על H1 שנבנה מנרות ה-5 דק', טווח היום הקודם, ATR */
function ddScan(bars,now){const H=new Map();bars.forEach(b=>{if(b.t+DD_STEP>now)return;const h=Math.floor(b.t/36e5)*36e5,x=H.get(h);if(!x)H.set(h,{t:h,o:b.o,h:b.h,l:b.l,c:b.c});else{x.h=Math.max(x.h,b.h);x.l=Math.min(x.l,b.l);x.c=b.c;}});
 const h1=[...H.values()].sort((a,b)=>a.t-b.t),C=h1.map(x=>x.c),e20=ema(C,20),e50=ema(C,50),n=C.length-1,px=bars[bars.length-1].c;
 const trend=n<50?0:(px>e20[n]&&e20[n]>e50[n]?1:px<e20[n]&&e20[n]<e50[n]?-1:0);
 const day0=Math.floor(now/864e5)*864e5,prev=bars.filter(b=>b.t>=day0-864e5&&b.t<day0);
 const pdh=prev.length?Math.max(...prev.map(b=>b.h)):null,pdl=prev.length?Math.min(...prev.map(b=>b.l)):null;
 const X={H:bars.map(b=>b.h),L:bars.map(b=>b.l),C:bars.map(b=>b.c)},at=atrA(X,14),atr=at[at.length-1];
 return {px,trend,e20:e20[n],e50:e50[n],pdh,pdl,atr,last:bars[bars.length-1].t};}

/* מנהל סיכונים: מידע בלבד, בלי חישוב בדולרים. מרחק לסטופ באחוזים, R לכל יעד, וגודל טווח הפתיחה (במחיר ובאחוזים) */
function ddRisk(pl,or){if(!pl||!pl.ok)return null;const o={riskPct:pl.risk/pl.e*100,rr:pl.rs.map(r=>'1:'+r),tpR:pl.rs.slice()};
 if(or&&or.h>or.l){o.orSize=or.h-or.l;o.orPct=(or.h-or.l)/pl.e*100;}return o;}

/* הרכבה: כל התפקידים לנכס אחד. מחזיר אובייקט אחד שהממשק מציג */
function ddAnalyze(asset,bars,now){const A=DD_ASSETS[asset],byT=ddIndex(bars),out={asset,now,scan:null,anchors:{}};if(!bars||bars.length<100)return out;
 out.scan=ddScan(bars,now);
 for(const an of A.anchors){const times=ddAnchorTimes(an,now,DD_DAYS+1),cur=times.filter(t=>t<=now).pop(),next=times.find(t=>t>now)||null;
  const past=times.filter(t=>t<cur).map(t=>ddSlice(byT,t,DD_CFG.window)).filter(S=>S.every(Boolean));
  const ses=cur?ddSession(byT,cur,now):{status:'pre'};ses.next=next||ddAnchorTimes(an,now+864e5,0)[0];ses.sessions=past.length;
  if(ses.status==='triggered'&&ses.plan&&ses.plan.ok){
   if(past.length>=DD_CFG.minSessions){ses.sim=ddSimulate(ddPool(past),ses.plan,ses.trig.i);ses.verdict=ddVerdict(ses.sim);}
   ses.hist=ddHistory(past,ses.trig.d);ses.risk=ddRisk(ses.plan,ses.or);ses.align=out.scan.trend===0?0:out.scan.trend===ses.trig.d?1:-1;}
  out.anchors[an]=ses;}
 return out;}
