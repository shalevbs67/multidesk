/* איתותים · בדיקת עבר וסימולציה: עלויות מסחר, סינון הולכים-קדימה, ציון אשכולות */
/* ===== ליבת הניתוח ===== */
function mkX(raw,tf){const X={raw,n:raw.length,tf,cache:{}};X.O=raw.map(x=>x.o);X.H=raw.map(x=>x.h);X.L=raw.map(x=>x.l);X.C=raw.map(x=>x.c);X.V=raw.map(x=>x.v||0);X.TB=raw.map(x=>x.tb==null?(x.v||0)/2:x.tb);X.T=raw.map(x=>x.t);const last=raw[raw.length-1];X.closedLast=last.tc?last.tc<Date.now():true;X.lc=X.closedLast?X.n-1:X.n-2;X.maxB=Math.max(24,Math.min(60,Math.round(864e5*2/tf)));return X;}
function planFor(X,i,d){const a=gATR(X)[i],e=X.C[i],st=d>0?Math.min(X.L[i],X.L[i-1])-0.25*a:Math.max(X.H[i],X.H[i-1])+0.25*a;let dist=Math.max(a,Math.min(3*a,Math.abs(e-st)));const AA=gATR(X);let av=0,nn=0;for(let k=Math.max(0,i-50);k<i;k++){av+=AA[k];nn++;}if(nn&&a>1.6*av/nn)dist*=1.15;dist=Math.max(dist,8*(X.cost==null?.001:X.cost)*e);return {e,risk:dist,atr:a,sl:d>0?e-dist:e+dist,tp:[1.5,2.5,4].map(r=>d>0?e+r*dist:e-r*dist)};}
/* עלות מסחר (עמלה + החלקה) כשבר ממחיר הכניסה, מופחתת מכל תוצאה. הנחה שמרנית, ניתן לשנות ב-COSTP */
const COSTP={crypto:.0010,metals:.0008,forex:.0006,indices:.0008};
function sim(X,i,d,pl,maxB){let stop=pl.sl,stage=0,R=0;const e=pl.e,rk=pl.risk,cr=(X.cost==null?.001:X.cost)*e/rk,end=Math.min(X.n-1,i+maxB),M=[1.5,2.5,4];for(let j=i+1;j<=end;j++){const lo=X.L[j],hi=X.H[j];if(d>0?lo<=stop:hi>=stop){R+=(3-stage)*((d>0?stop-e:e-stop)/rk)/3;return {st:stage?'tp'+stage:'sl',stage,R:R-cr,j,done:1};}while(stage<3&&(d>0?hi>=pl.tp[stage]:lo<=pl.tp[stage])){R+=M[stage]/3;stage++;if(stage===1)stop=e;}if(stage===3)return {st:'tp3',stage,R:R-cr,j,done:1};}const exp=i+maxB<=X.n-1,mtm=(d>0?X.C[end]-e:e-X.C[end])/rk;return {st:exp?'exp':'open',stage,R:R+(3-stage)*mtm/3-cr,j:end,done:exp?1:0};}
function backtest(X,list){const per=STR.map(()=>({n:0,w:0,sr:0,n1:0,sr1:0,n2:0,sr2:0})),fires=[],n=X.n,lc=X.lc,split=210+Math.floor((lc-210)*.6);for(const s of (list||STR)){const st=per[s.id];for(let i=210;i<n;i++){let d=0;try{d=s.f(X,i);}catch(e){d=0;}if(!d)continue;const pre=i>lc;fires.push({s:s.id,i,d,pre});if(!pre){const r=sim(X,i,d,planFor(X,i,d),X.maxB);if(r.done){st.n++;st.sr+=r.R;if(r.R>0)st.w++;if(i<split){st.n1++;st.sr1+=r.R;}else{st.n2++;st.sr2+=r.R;}}}}}const q=per.map(stratQual);return {per,fires,q};}
/* סינון הולכים-קדימה: אסטרטגיה נשארת רק אם הרוויחה גם בחלק המוקדם וגם במאוחר של ההיסטוריה (ולא רק בסך הכול) */
function stratQual(s){return s.n>=18&&s.sr/(s.n+8)>0.06&&s.n1>=4&&s.n2>=6&&s.sr1/(s.n1+4)>0.03&&s.sr2/(s.n2+4)>0.03;}
function biasAt(X,i){const C=X.C[i],e20=gEMA(X,20)[i],e50=gEMA(X,50)[i],e200=gEMA(X,200)[i];let s=(C>e20?1:-1)+(e20>e50?1:-1)+(e50>e200?1:-1)+gST(X,10,3)[i]+(gMACD(X,12,26,9).h[i]>0?1:-1)+(gRSI(X,14)[i]>50?1:-1);return s/6;}
const TFORD=['M15','H1','H4','Daily'];
function scoreCluster(X,bt,c,htfBias,STRL){
 const fams=new Set(c.fs.map(id=>STRL[id].fam)),cats=new Set(c.fs.map(id=>STRL[id].cat));
 let eg=0;c.fs.forEach(id=>{const s=bt.per[id];eg+=s.sr/(s.n+8);});eg/=c.fs.length;
 const conf=Math.min(fams.size,6)/6*35,edge=Math.max(0,Math.min(1,eg/0.25))*25;
 const al=htfBias.length?htfBias.reduce((a,b)=>a+b,0)/htfBias.length*c.d:0,htf=al>=0?al*20:al*10;
 const pl=planFor(X,c.i,c.d),pv=gPIV(X);let space=4;const lv=c.d>0?[pv.ph1P[c.i],pv.ph2P[c.i]].filter(v=>v>pl.e):[pv.pl1P[c.i],pv.pl2P[c.i]].filter(v=>v<pl.e);if(lv.length){const dd=Math.abs((c.d>0?Math.min(...lv):Math.max(...lv))-pl.e)/pl.risk;space=dd>=2?10:dd>=1?4:-6;}
 const vol=X.V[c.i]>1.2*gVMA(X)[c.i]?5:0,sc=Math.max(0,Math.min(100,Math.round(10+conf+edge+htf+space+vol)));
 c.score=sc;c.parts={conf:Math.round(conf),edge:Math.round(edge),htf:Math.round(htf),space,vol,base:10};c.fam=fams.size;c.cats=[...cats];c.eg=eg;c.plan=pl;c.grade=sc>=78?'A':sc>=64?'B':sc>=50?'C':'W';c.t=X.T[c.i];c.price=X.C[c.i];c.res=sim(X,c.i,c.d,pl,X.maxB);return c;}
function clustersFor(X,bt,htfBias,STRL,minI){const m=new Map();bt.fires.forEach(f=>{if(f.i<minI)return;if(bt.q&&!bt.q[f.s])return;if(typeof famBlocked==='function'&&famBlocked(STRL[f.s].fam))return;const k=f.i+'|'+f.d;let c=m.get(k);if(!c){c={i:f.i,d:f.d,pre:f.pre,fs:[]};m.set(k,c);}c.fs.push(f.s);});return [...m.values()].map(c=>scoreCluster(X,bt,c,htfBias,STRL));}
