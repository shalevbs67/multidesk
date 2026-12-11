/* איתותים · ממוצעים 7/13/50/200/400/800 וציון יישור */
/* ===== MultiDesk Pro | ממוצעים 7/13/50/200/400/800, תרחישים חיים מהוועדה, ניהול פוזיציה, המלצות ===== */
const MAP=[7,13,50,200,400,800],MAC={7:'#4cc9f0',13:'#2ec4b6',50:'#f4a261',200:'#e76f8b',400:'#9b8cff',800:'#e9e4d6'};
function emaA(C,p){const n=C.length,o=new Array(n).fill(null);if(n<p)return o;let s=0;for(let i=0;i<p;i++)s+=C[i];let e=s/p;o[p-1]=e;const k=2/(p+1);for(let i=p;i<n;i++){e=C[i]*k+e*(1-k);o[i]=e;}return o;}
function maCalc(C){const n=C.length-1,px=C[n],rows=MAP.map(p=>{const a=emaA(C,p),v=a[n];return {p,a,v,ok:v!=null,d:v!=null?(px/v-1)*100:null,sl:v!=null&&a[n-5]!=null?(v/a[n-5]-1)*100:null};});return {px,rows,n:C.length};}
/* ציון יישור: ‎+1 כל הממוצעים מתחת למחיר ובסדר עולה, ‎-1 ההפך. d=1 לבדיקת לונג */
function maStackScore(M,d){const R=M.rows.filter(r=>r.ok);if(R.length<3)return {n:R.length,pts:0};const ab=R.filter(r=>d*(M.px-r.v)>0).length;let o=0;for(let i=0;i<R.length-1;i++)if(d*(R[i].v-R[i+1].v)>0)o++;return {n:R.length,ab,o,tot:R.length-1,pts:((ab/R.length-.5)*2+(o/(R.length-1)-.5)*2)/2};}
function maCtxRaw(r1,r4){try{return {h1:maCalc(r1.map(x=>x.c)),h4:maCalc(r4.map(x=>x.c))};}catch(e){return null;}}
function maVoteSig(s){try{const X=SIG[s.asset].tfs[s.tf].X,M=maCalc(X.C),k=maStackScore(M,s.d);return {v:k.pts>=.4?1:k.pts<=-.4?-1:0,t:'יישור ממוצעים '+(k.pts>=0?'+':'')+k.pts.toFixed(2)+' ('+k.n+' ממוצעים זמינים)'};}catch(e){return null;}}
