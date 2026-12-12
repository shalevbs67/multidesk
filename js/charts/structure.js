/* גרפים · מבנה שוק: חישובים טהורים על נרות אמיתיים (5 דק'), בלי ממשק.
   משמש את ועדת 6 התפקידים (בדיקות אופציונליות) ובהמשך את "קריאת שוק".
   כל פונקציה מקבלת מערך נרות {t,o,h,l,c} ומחזירה רמות. אין ערכים מומצאים: אם אין מספיק נרות מחזירים null. */

/* צבירה לנרות גדולים יותר. ms = אורך הנר (36e5 שעה, 864e5 יום). שבוע: מתחיל ביום שני UTC */
function sxAgg(bars,ms,upto){const M=new Map(),wk=ms===6048e5;
 bars.forEach(b=>{if(upto&&b.t>=upto)return;const k=wk?Math.floor((b.t-3*864e5)/ms)*ms+3*864e5:Math.floor(b.t/ms)*ms,x=M.get(k);
  if(!x)M.set(k,{t:k,o:b.o,h:b.h,l:b.l,c:b.c});else{x.h=Math.max(x.h,b.h);x.l=Math.min(x.l,b.l);x.c=b.c;}});
 return [...M.values()].sort((a,b)=>a.t-b.t);}
/* ATR פשוט (ממוצע טווח אמיתי) על n הנרות האחרונים */
function sxAtr(B,n){if(!B||B.length<n+1)return null;let s=0;for(let i=B.length-n;i<B.length;i++){const b=B[i],pc=B[i-1].c;s+=Math.max(b.h-b.l,Math.abs(b.h-pc),Math.abs(b.l-pc));}return s/n;}
/* נקודות סווינג (פיבוט): נר שהגבוה/נמוך שלו קיצוני מול k נרות מכל צד */
function sxSwings(B,k){k=k||3;const hi=[],lo=[];for(let i=k;i<B.length-k;i++){let H=true,L=true;
  for(let j=i-k;j<=i+k;j++){if(j===i)continue;if(B[j].h>=B[i].h)H=false;if(B[j].l<=B[i].l)L=false;}
  if(H)hi.push({i,t:B[i].t,p:B[i].h});if(L)lo.push({i,t:B[i].t,p:B[i].l});}
 return {hi,lo};}
/* שבירת מבנה (BOS): הסגירה האחרונה ששברה את הסווינג האחרון. מחזיר כיוון (+1/-1) ורמה */
function sxBos(B,k){if(!B||B.length<20)return null;const S=sxSwings(B,k||3);let out=null;
 for(let i=1;i<B.length;i++){const c=B[i].c,pc=B[i-1].c;
  const h=S.hi.filter(s=>s.i+(k||3)<i).pop(),l=S.lo.filter(s=>s.i+(k||3)<i).pop();
  if(h&&c>h.p&&pc<=h.p)out={d:1,p:h.p,t:B[i].t};if(l&&c<l.p&&pc>=l.p)out={d:-1,p:l.p,t:B[i].t};}
 return out;}
/* Fair Value Gap: פער בין נר i-2 לנר i שעדיין לא נסגר. d=+1 פער עולה (תמיכה), d=-1 פער יורד (התנגדות) */
function sxFvg(B,max){const out=[];if(!B||B.length<3)return out;
 for(let i=2;i<B.length;i++){const a=B[i-2],c=B[i];
  if(c.l>a.h)out.push({d:1,lo:a.h,hi:c.l,t:B[i-1].t,i});else if(c.h<a.l)out.push({d:-1,lo:c.h,hi:a.l,t:B[i-1].t,i});}
 return out.filter(g=>{for(let j=g.i+1;j<B.length;j++){if(g.d>0?B[j].l<=g.lo:B[j].h>=g.hi)return false;}return true;}).slice(-(max||8));}
/* נזילות: גבוהים/נמוכים שווים (סווינגים במרחק עד tol זה מזה) = מקום שבו יושבים סטופים */
function sxLiquidity(B,tol){const S=sxSwings(B,3),grp=(L,side)=>{const out=[];L.forEach(s=>{const g=out.find(x=>Math.abs(x.p-s.p)<=tol);if(g){g.n++;g.p=(g.p*(g.n-1)+s.p)/g.n;}else out.push({p:s.p,n:1,side});});return out.filter(g=>g.n>=2);};
 return [...grp(S.hi,'hi'),...grp(S.lo,'lo')];}
/* פיבונאצ'י: הסווינג הגדול האחרון (גבוה/נמוך של n הנרות) ורמות התיקון */
function sxFib(B,n){if(!B||B.length<10)return null;const W=B.slice(-(n||120));let hi=W[0],lo=W[0];W.forEach(b=>{if(b.h>hi.h)hi=b;if(b.l<lo.l)lo=b;});
 const up=lo.t<hi.t,R=hi.h-lo.l;if(!(R>0))return null;
 const lv=[0.382,0.5,0.618,0.786].map(f=>({f,p:up?hi.h-R*f:lo.l+R*f}));return {up,hi:hi.h,lo:lo.l,lv};}
/* רמות פסיכולוגיות: מספרים עגולים לפי גודל המחיר (זהב 4,200 → כל 50, ביטקוין 90,000 → כל 500) */
function sxRoundStep(p){const m=Math.pow(10,Math.floor(Math.log10(Math.abs(p)))-2);return m*5;}
function sxRounds(p,span){const st=sxRoundStep(p),out=[];for(let x=Math.ceil((p-span)/st)*st;x<=p+span;x+=st)out.push({p:+x.toFixed(10),major:Math.abs(Math.round(x/(st*2))*(st*2)-x)<st*1e-6});return out;}
/* גבוה/נמוך של היום הקודם והשבוע הקודם (UTC), לפי הנרות שלפני upto */
function sxPrevRange(bars,ms,upto){const A=sxAgg(bars,ms,upto+ms),cur=ms===6048e5?Math.floor((upto-3*864e5)/ms)*ms+3*864e5:Math.floor(upto/ms)*ms;const p=A.filter(x=>x.t<cur).pop();return p?{h:p.h,l:p.l,t:p.t}:null;}
