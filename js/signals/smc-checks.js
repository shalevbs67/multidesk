/* איתותים · בדיקות SMC: רמות ואזורים לקריאה בלבד, והערה ליד איתות (✓ תומך · ⚠ מתנגש · ○ ניטרלי).
   קובץ טהור: בלי DOM, בלי appData ובלי SIG. מקבל נרות ({t,o,h,l,c}) ומחזיר נתונים. התצוגה והמתגים ב-smc-ui.js.
   לא חוסם איתות ולא משנה ציון. זמין לאסטרטגיות ולניתוחים כקלט לקריאה בלבד (smcLevels).
   שימוש חוזר בקוד קיים: מבנה שוק = msAt (indicators.js, אותה לוגיקה של אסטרטגיית Market Structure),
   נקודות סווינג = pivA, ATR = atrA, שיא/שפל אתמול = dayA, גל הפיבונאצ׳י = analyze() (market.js). */

/* כללי ברירת המחדל. כל מספר כאן מתועד ונבדק ב-tests/smc.test.js */
const SMC_CFG={
 atrP:14,       /* ATR(14) של הטיים-פריים */
 win:100,       /* חלון החיפוש: 100 הנרות האחרונים של הטיים-פריים */
 eqTol:0.1,     /* EQH/EQL: לפחות 2 שיאים (או שפלים) שהמרחק בין הגבוה לנמוך שבהם עד 0.1×ATR */
 fvgMin:0.25,   /* FVG: גודל מינימלי 0.25×ATR (ה-ATR של נר 3) */
 fvgBody:false, /* false: הפער בין הצללים (שיא נר 1 מול שפל נר 3), כמו באסטרטגיית FVG Retest. true: בין הגופים */
 psychRange:3,  /* רמות פסיכולוגיות: רק בטווח 3×ATR מהמחיר */
 near:0.5,      /* ✓/⚠: רמה במרחק קטן מ-0.5×ATR מהכניסה */
 fib:[.382,.5,.618,.786]
};
/* רמות פסיכולוגיות לכל נכס: [ראשית, משנית]. ניתן לעריכה כאן */
const SMC_PSYCH={XAUUSD:[50,10],XAGUSD:[1,0.5],BTCUSD:[5000,1000],ETHUSD:[500,100],NAS100:[1000,500],US500:[100,50]};
const SMC_KEYS=['liquidity','fvg','bos','fib','psych','pdhl','pwhl'];
const SMC_NAMES={liquidity:'נזילות',fvg:'FVG',bos:'מבנה',fib:'פיבו',psych:'עגול',pdhl:'אתמול',pwhl:'שבוע'};

/* סדרת נרות במבנה שהאינדיקטורים מכירים (H/L/C/T + מטמון). נרות סגורים בלבד: את הנר הפתוח מסיר הקורא */
function smcX(bars){return {raw:bars,n:bars.length,O:bars.map(b=>b.o),H:bars.map(b=>b.h),L:bars.map(b=>b.l),C:bars.map(b=>b.c),T:bars.map(b=>b.t),V:bars.map(b=>b.v||0),cache:{}};}
function smcAtr(X){const a=gATR(X,SMC_CFG.atrP);return a[X.n-1];}

/* כל נקודות הסווינג (מתוך pivA: בכל פעם שמזוהה סווינג חדש הוא נכנס ל-ph1/pl1) */
function smcSwings(X){const p=gPIV(X),hi=[],lo=[];let a=NaN,b=NaN;
 for(let i=0;i<X.n;i++){if(p.ph1I[i]===p.ph1I[i]&&p.ph1I[i]!==a){a=p.ph1I[i];hi.push({i:a,p:p.ph1P[i],t:X.T[a]});}
  if(p.pl1I[i]===p.pl1I[i]&&p.pl1I[i]!==b){b=p.pl1I[i];lo.push({i:b,p:p.pl1P[i],t:X.T[b]});}}
 return {hi,lo};}

/* נזילות: EQH/EQL בחלון. מצב: active (עדיין מעל/מתחת), swept (נר עבר את הרמה וסגר חזרה), broken (נר נסגר מעבר לרמה) */
function smcEqual(X,atr){const out=[],from=Math.max(0,X.n-SMC_CFG.win),tol=SMC_CFG.eqTol*atr,S=smcSwings(X);if(!(atr>0))return out;
 [['eqh',S.hi],['eql',S.lo]].forEach(([type,list])=>{const L=list.filter(s=>s.i>=from).sort((a,b)=>a.p-b.p);let g=[];
  const flush=()=>{if(g.length<2)return;const up=type==='eqh',level=up?Math.max(...g.map(s=>s.p)):Math.min(...g.map(s=>s.p)),last=Math.max(...g.map(s=>s.i));
   let status='active',sweptT=null;for(let j=last+1;j<X.n;j++){if(up?X.C[j]>level:X.C[j]<level){status='broken';break;}if(up?X.H[j]>level:X.L[j]<level){if(status==='active'){status='swept';sweptT=X.T[j];}}}
   out.push({type,level,n:g.length,idx:g.map(s=>s.i).sort((a,b)=>a-b),t:X.T[last],status,sweptT});};
  L.forEach(s=>{if(g.length&&s.p-g[0].p>tol){flush();g=[];}g.push(s);});flush();});
 return out;}

/* FVG: פער של 3 נרות בחלון. bull: שפל נר 3 מעל שיא נר 1. bear: שיא נר 3 מתחת לשפל נר 1.
   מצב לפי הנרות שאחרי נר 3: open (לא נגעו), partial (נכנסו לפער), filled (חצו את כולו) */
function smcFvg(X){const out=[],A=gATR(X,SMC_CFG.atrP),B=SMC_CFG.fvgBody,top=i=>B?Math.max(X.O[i],X.C[i]):X.H[i],bot=i=>B?Math.min(X.O[i],X.C[i]):X.L[i];
 for(let i=Math.max(2,X.n-SMC_CFG.win);i<X.n;i++){const a=A[i];if(!(a>0))continue;let z=null;
  if(bot(i)>top(i-2))z={type:'bull',lo:top(i-2),hi:bot(i)};else if(top(i)<bot(i-2))z={type:'bear',lo:top(i),hi:bot(i-2)};
  if(!z||z.hi-z.lo<SMC_CFG.fvgMin*a)continue;let ext=z.type==='bull'?Infinity:-Infinity;
  for(let j=i+1;j<X.n;j++)ext=z.type==='bull'?Math.min(ext,X.L[j]):Math.max(ext,X.H[j]);
  z.status=z.type==='bull'?(ext<=z.lo?'filled':ext<z.hi?'partial':'open'):(ext>=z.hi?'filled':ext>z.lo?'partial':'open');
  z.i=i;z.t=X.T[i];z.size=z.hi-z.lo;out.push(z);}
 return out;}

/* מבנה שוק: BOS/CHoCH האחרון בחלון (אותה הגדרה של אסטרטגיית Market Structure), ומצב המבנה עכשיו */
function smcStructure(X){const n=X.n,now=msAt(X,n-1);let last=null;
 for(let i=n-1;i>=Math.max(1,n-SMC_CFG.win)&&!last;i--){const m=msAt(X,i);
  if(m.bu&&(m.up||m.dn))last={kind:m.up?'BOS':'CHoCH',d:1,level:m.ph,i,t:X.T[i]};
  else if(m.bs&&(m.up||m.dn))last={kind:m.dn?'BOS':'CHoCH',d:-1,level:m.pl,i,t:X.T[i]};}
 return {last,trend:now.up?1:now.dn?-1:0,ph:now.ph===now.ph?now.ph:null,pl:now.pl===now.pl?now.pl:null};}

/* פיבונאצ׳י: הגל של analyze() (שיא ושפל ב-120 הנרות האחרונים) עם 0.382/0.5/0.618/0.786 */
function smcFib(fib){if(!fib||!(fib.hi>fib.lo))return null;const rg=fib.hi-fib.lo;
 return {dir:fib.dir,hi:fib.hi,lo:fib.lo,lv:SMC_CFG.fib.map(r=>({r,p:fib.dir==='up'?fib.hi-rg*r:fib.lo+rg*r}))};}

/* שיא/שפל של היום הקודם (UTC), מ-dayA הקיים */
function smcPrevDay(X){const D=gDAY(X),i=X.n-1,h=D.pdh[i],l=D.pdl[i];return h===h&&l===l?{h,l}:null;}

/* נרות יומיים (UTC) מנרות תוך-יומיים */
function smcDaily(bars){const M=new Map();bars.forEach(b=>{const d=Math.floor(b.t/864e5)*864e5,x=M.get(d);if(!x)M.set(d,{t:d,o:b.o,h:b.h,l:b.l,c:b.c});else{x.h=Math.max(x.h,b.h);x.l=Math.min(x.l,b.l);x.c=b.c;}});return [...M.values()].sort((a,b)=>a.t-b.t);}
/* שיא/שפל של השבוע השלם הקודם: שני 00:00 UTC עד ראשון 23:59 UTC, מנרות יומיים */
function smcPrevWeek(daily,now){const d=new Date(now),dow=(d.getUTCDay()+6)%7,ws=Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-dow*864e5,from=ws-7*864e5;
 const B=(daily||[]).filter(b=>b.t>=from&&b.t<ws);if(!B.length)return null;
 return {h:Math.max(...B.map(b=>b.h)),l:Math.min(...B.map(b=>b.l)),from,to:ws-1,n:B.length};}

/* רמות פסיכולוגיות בטווח psychRange×ATR מהמחיר. major = כפולה של הרמה הראשית */
function smcPsych(asset,price,atr){const S=SMC_PSYCH[asset];if(!S||!(atr>0))return [];const r=SMC_CFG.psychRange*atr,M=new Map(),eps=1e-9;
 S.forEach(step=>{for(let k=Math.ceil((price-r)/step-eps);k*step<=price+r+eps;k++){const p=+(k*step).toFixed(8);if(Math.abs(p-price)>r+eps)continue;const q=p/S[0],major=Math.abs(q-Math.round(q))<1e-7;if(!M.has(p))M.set(p,{p,major});}});
 return [...M.values()].sort((a,b)=>a.p-b.p);}

/* כל הרמות לנכס אחד בטיים-פריים אחד. bars = נרות סגורים; opt.daily = נרות יומיים; opt.fib = fib של analyze(); opt.now */
function smcLevels(asset,bars,opt){opt=opt||{};if(!bars||bars.length<30)return null;const X=smcX(bars),atr=smcAtr(X),price=X.C[X.n-1];if(!(atr>0))return null;
 return {asset,price,atr,t:X.T[X.n-1],eq:smcEqual(X,atr),fvg:smcFvg(X),ms:smcStructure(X),fib:smcFib(opt.fib),pd:smcPrevDay(X),pw:smcPrevWeek(opt.daily,opt.now||X.T[X.n-1]),psych:smcPsych(asset,price,atr)};}

/* הערה לאיתות: d = כיוון (1 לונג, -1 שורט), e = כניסה, atr = ATR של האיתות (אם אין, של הרמות).
   ⚠ = רמה מתנגדת קרובה מ-near×ATR בכיוון העסקה (שיא/EQH/PDH/PWH/FVG נגדי פתוח/עגולה ראשית; בשורט: הצד ההפוך).
   ✓ = רמה תומכת קרובה מ-near×ATR מהצד השני של הכניסה. ⚠ קודם ל-✓. אחרת ○. מחזיר לכל אחת מ-7 הבדיקות {s, why} */
function smcNote(L,d,e,atr){const out={};SMC_KEYS.forEach(k=>out[k]={s:'○',why:'אין רמה קרובה'});if(!L)return out;const A=atr>0?atr:L.atr,lim=SMC_CFG.near*A;
 /* כל רמה: [בדיקה, מחיר תחתון, מחיר עליון, סוג: 'hi' (מעל = התנגדות) / 'lo' (מתחת = תמיכה) / 'both', שם] */
 const lv=[];
 L.eq.filter(z=>z.status==='active').forEach(z=>lv.push(['liquidity',z.level,z.level,z.type==='eqh'?'hi':'lo',z.type==='eqh'?'EQH':'EQL']));
 L.fvg.filter(z=>z.status==='open').forEach(z=>lv.push(['fvg',z.lo,z.hi,z.type==='bear'?'hi':'lo',z.type==='bear'?'FVG דובי פתוח':'FVG שורי פתוח']));
 if(L.ms.ph!=null)lv.push(['bos',L.ms.ph,L.ms.ph,'hi','שיא אחרון']);if(L.ms.pl!=null)lv.push(['bos',L.ms.pl,L.ms.pl,'lo','שפל אחרון']);
 if(L.pd){lv.push(['pdhl',L.pd.h,L.pd.h,'hi','PDH']);lv.push(['pdhl',L.pd.l,L.pd.l,'lo','PDL']);}
 if(L.pw){lv.push(['pwhl',L.pw.h,L.pw.h,'hi','PWH']);lv.push(['pwhl',L.pw.l,L.pw.l,'lo','PWL']);}
 L.psych.filter(x=>x.major).forEach(x=>lv.push(['psych',x.p,x.p,'both','רמה עגולה']));
 /* פיבו: אין "מתנגד". ✓ אם הגל בכיוון העסקה ורמה שלו קרובה מהצד התומך */
 if(L.fib&&(L.fib.dir==='up')===(d>0))L.fib.lv.forEach(x=>lv.push(['fib',x.p,x.p,d>0?'lo':'hi','פיבו '+x.r]));
 const dist=(lo,hi)=>e>=lo&&e<=hi?0:e<lo?lo-e:e-hi,above=(lo,hi)=>hi>=e,below=(lo,hi)=>lo<=e;
 const best={};lv.forEach(([k,lo,hi,side,name])=>{const g=dist(lo,hi);if(!(g<lim))return;
  const isHi=side==='hi'||side==='both',isLo=side==='lo'||side==='both',up=above(lo,hi),dn=below(lo,hi);
  const opp=k!=='fib'&&(d>0?isHi&&up:isLo&&dn),sup=d>0?isLo&&dn:isHi&&up,r=opp?'⚠':sup?'✓':null;if(!r)return;const c=best[k];
  if(!c||(r==='⚠'&&c.s!=='⚠')||(r===c.s&&g<c.g))best[k]={s:r,g,why:`${name} · ${(g/A).toFixed(2)} ATR מהכניסה`,p:lo===hi?lo:[lo,hi]};});
 Object.keys(best).forEach(k=>out[k]=best[k]);return out;}
