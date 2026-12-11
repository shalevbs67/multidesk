/* איתותים · אסטרטגיית CEO (רמות וקונפלואנס), שער איכות, כרטיס וגרף */
/* ===== MultiDesk Pro | CEO: אסטרטגיית רמות וקונפלואנס + שער איכות ===== */
/* כל החישובים סיבתיים: בכל נר משתמשים רק במידע שהיה ידוע בסגירתו. */
const CEO_FIB=[0.236,0.382,0.5,0.618,0.705,0.786],CEO_EXT=[1.272,1.618];
const CEOL={ob:1,vw:1,ma:1,vp:1,fib:1,lv:1};
const CEO_COL={pd:'#d9b45f',pv:'#9b8cff',as:'#c9a26b',vw:'#5aa9e6',ma:'#7f8ea3',vp:'#3fb6a8',psy:'#8c98a9',sw:'#b6bfcc',fib:'#e08a5a'};
const CEO_TN={pd:'יום/שבוע קודם',pv:'פיבוט',as:'סשן אסיה',vw:'VWAP',ma:'ממוצעים',vp:'פרופיל נפח',psy:'מספר עגול',sw:'סווינג',sweep:'סוויפ נזילות',ob:'אורדר בלוק',fib:'פיבונאצי'};
CATN.ceo='CEO · רמות וקונפלואנס';
function ceoPrep(X){return I(X,'ceo',()=>{
 const n=X.n,H=X.H,L=X.L,C=X.C,O=X.O,T=X.T,V=X.V,atr=gATR(X),P={};
 const anc=t=>X.tf<=36e5?Math.floor(t/864e5):X.tf<864e5?Math.floor((t/864e5+3)/7):new Date(t).getUTCFullYear()*12+new Date(t).getUTCMonth();
 const vw=new Array(n),sd=new Array(n);let key=null,sv=0,sp=0,sp2=0,cnt=0;
 for(let i=0;i<n;i++){const k=anc(T[i]);if(k!==key){key=k;sv=sp=sp2=cnt=0;}const tp=(H[i]+L[i]+C[i])/3,v=V[i]||1;sv+=v;sp+=tp*v;sp2+=tp*tp*v;cnt++;vw[i]=sp/sv;let s=Math.sqrt(Math.max(0,sp2/sv-vw[i]*vw[i]));if(cnt<4)s=Math.max(s,0.5*(atr[i]||0));sd[i]=s;}
 P.vw=vw;P.sd=sd;
 const pdh=[],pdl=[],pdc=[],pwh=[],pwl=[],asH=[],asL=[],dk=t=>Math.floor(t/864e5),wk=t=>Math.floor((t/864e5+3)/7);
 let cd=null,dH=0,dL=0,dC=0,pH=NaN,pL=NaN,pC=NaN,cw=null,wH=0,wL=0,qH=NaN,qL=NaN,aH=NaN,aL=NaN,aDay=null,aH0=0,aL0=1e99;
 for(let i=0;i<n;i++){const d=dk(T[i]),w=wk(T[i]);
  if(d!==cd){if(cd!==null){pH=dH;pL=dL;pC=dC;}cd=d;dH=H[i];dL=L[i];}else{dH=Math.max(dH,H[i]);dL=Math.min(dL,L[i]);}dC=C[i];
  if(w!==cw){if(cw!==null){qH=wH;qL=wL;}cw=w;wH=H[i];wL=L[i];}else{wH=Math.max(wH,H[i]);wL=Math.min(wL,L[i]);}
  if(X.tf<=36e5){const hr=new Date(T[i]).getUTCHours();if(aDay!==d){aDay=d;aH0=0;aL0=1e99;aH=NaN;aL=NaN;}if(hr<8){aH0=Math.max(aH0,H[i]);aL0=Math.min(aL0,L[i]);aH=NaN;aL=NaN;}else if(aL0<1e98){aH=aH0;aL=aL0;}}
  pdh[i]=pH;pdl[i]=pL;pdc[i]=pC;pwh[i]=qH;pwl[i]=qL;asH[i]=aH;asL[i]=aL;}
 P.pdh=pdh;P.pdl=pdl;P.pdc=pdc;P.pwh=pwh;P.pwl=pwl;P.asH=asH;P.asL=asL;
 const k=X.tf>=864e5?2:3,shI=[],slI=[];
 for(let j=k;j<n-k;j++){let hh=true,ll=true;for(let q=1;q<=k;q++){if(H[j]<=H[j-q]||H[j]<H[j+q])hh=false;if(L[j]>=L[j-q]||L[j]>L[j+q])ll=false;}if(hh)shI.push(j);if(ll)slI.push(j);}
 P.k=k;P.shI=shI;P.slI=slI;
 const obs=[],seen=new Set();
 for(let j=8;j<n-1;j++){const a0=atr[j-1];if(!(a0>0))continue;const body=Math.abs(C[j]-O[j]);if(body<1.3*a0)continue;const dir=C[j]>O[j]?1:-1;
  if(body<1.8*a0){let ref=dir>0?-1e99:1e99;for(let q=j-6;q<j;q++)ref=dir>0?Math.max(ref,H[q]):Math.min(ref,L[q]);if(dir>0?C[j]<=ref:C[j]>=ref)continue;}
  let q=j-1;const lim=j-6;while(q>=lim&&q>=0&&((C[q]>O[q])===(dir>0)))q--;if(q<lim||q<0||seen.has(q))continue;seen.add(q);
  const lo=L[q],hi=H[q],fvg=dir>0?L[j+1]>H[j-1]:H[j+1]<L[j-1],reg=j+1;let mit=null,brk=null;
  for(let m=reg+1;m<n;m++){if(mit===null&&(dir>0?L[m]<=hi:H[m]>=lo))mit=m;if(dir>0?C[m]<lo:C[m]>hi){brk=m;break;}}
  obs.push({j,q,d:dir,lo,hi,fvg,reg,mit,brk});}
 P.obs=obs;return P;});}
function ceoVP(X,i,len,nb){const s=Math.max(0,i-len+1);let lo=1e99,hi=-1e99;for(let j=s;j<=i;j++){lo=Math.min(lo,X.L[j]);hi=Math.max(hi,X.H[j]);}
 const st=(hi-lo)/nb||1e-9,b=new Array(nb).fill(0);
 for(let j=s;j<=i;j++){const v=X.V[j]||1,a=Math.max(0,Math.min(nb-1,Math.floor((X.L[j]-lo)/st))),z=Math.max(a,Math.min(nb-1,Math.floor((X.H[j]-lo)/st))),w=v/(z-a+1);for(let k=a;k<=z;k++)b[k]+=w;}
 let poc=0,tot=0;b.forEach((v,k)=>{tot+=v;if(v>b[poc])poc=k;});let l=poc,r=poc,acc=b[poc];
 while(acc<0.7*tot&&(l>0||r<nb-1)){const dn=l>0?b[l-1]:-1,up=r<nb-1?b[r+1]:-1;if(up>=dn){r++;acc+=b[r];}else{l--;acc+=b[l];}}
 return {poc:lo+(poc+0.5)*st,vah:lo+(r+1)*st,val:lo+l*st,bins:b,lo,hi,st};}
function ceoPsy(px){const mag=Math.pow(10,Math.floor(Math.log10(px))),step=px<5?0.01:mag/10,b=Math.round(px/step),o=[];for(let k=b-3;k<=b+3;k++)o.push(+(k*step).toFixed(6));return {step,lv:o};}
function ceoLeg(X,P,i,d,a){const lim=i-P.k;let jh=-1,jl=-1;
 if(d>0){for(let q=P.shI.length-1;q>=0;q--)if(P.shI[q]<=lim){jh=P.shI[q];break;}if(jh<0)return null;for(let q=P.slI.length-1;q>=0;q--)if(P.slI[q]<jh){jl=P.slI[q];break;}if(jl<0)return null;
  const A=X.L[jl],B=X.H[jh],R=B-A;if(R<1.5*a||i-jh>120||X.C[i]<=A)return null;return {d,A,B,R,jA:jl,jB:jh,lv:CEO_FIB.map(r=>[r,B-R*r]),ext:CEO_EXT.map(r=>[r,B+R*(r-1)])};}
 for(let q=P.slI.length-1;q>=0;q--)if(P.slI[q]<=lim){jl=P.slI[q];break;}if(jl<0)return null;for(let q=P.shI.length-1;q>=0;q--)if(P.shI[q]<jl){jh=P.shI[q];break;}if(jh<0)return null;
 const A=X.H[jh],B=X.L[jl],R=A-B;if(R<1.5*a||i-jl>120||X.C[i]>=A)return null;return {d,A,B,R,jA:jh,jB:jl,lv:CEO_FIB.map(r=>[r,B+R*r]),ext:CEO_EXT.map(r=>[r,B-R*(r-1)])};}
function ceoLevels(X,P,i,vp){const lv=[],add=(p,t,l,extra)=>{if(p!=null&&isFinite(p))lv.push(Object.assign({p,t,l},extra||{}));};
 add(P.pdh[i],'pd','PDH');add(P.pdl[i],'pd','PDL');add(P.pwh[i],'pd','PWH');add(P.pwl[i],'pd','PWL');add(P.asH[i],'as','Asia H');add(P.asL[i],'as','Asia L');
 const h=P.pdh[i],l=P.pdl[i],c=P.pdc[i];if(isFinite(h)&&isFinite(l)&&isFinite(c)){const pp=(h+l+c)/3;add(pp,'pv','Pivot');add(2*pp-l,'pv','R1');add(2*pp-h,'pv','S1');add(pp+(h-l),'pv','R2');add(pp-(h-l),'pv','S2');}
 const v=P.vw[i],s=P.sd[i];add(v,'vw','VWAP');[1,2,3].forEach(k=>{add(v+k*s,'vw','+'+k+'σ');add(v-k*s,'vw','-'+k+'σ');});
 [7,13,50,200,800].forEach(p=>{const e=gEMA(X,p)[i];if(e>0&&i>=p)add(e,'ma','EMA'+p);});[20,50,100,200].forEach(p=>{const e=gSMA(X,p)[i];if(e>0&&i>=p)add(e,'ma','SMA'+p);});
 if(i>=20){const m=gSMA(X,20)[i];let q=0;for(let k=i-19;k<=i;k++)q+=(X.C[k]-m)*(X.C[k]-m);q=Math.sqrt(q/20);add(m+2*q,'ma','BB↑');add(m-2*q,'ma','BB↓');}
 if(vp){add(vp.poc,'vp','POC');add(vp.vah,'vp','VAH');add(vp.val,'vp','VAL');}
 ceoPsy(X.C[i]).lv.forEach(p=>add(p,'psy','M '+fmtP(p)));
 const lim=i-P.k,hs=P.shI.filter(j=>j<=lim).slice(-3),ls=P.slI.filter(j=>j<=lim).slice(-3);hs.forEach(j=>add(X.H[j],'sw','Swing H',{j}));ls.forEach(j=>add(X.L[j],'sw','Swing L',{j}));
 return lv;}
function ceoHtf(out,tf,X,i){const hs=TFORD.slice(TFORD.indexOf(tf)+1);if(!hs.length)return biasAt(X,i);let s=0,c=0;const tc=X.T[i]+X.tf;
 hs.forEach(h=>{const o2=out.tfs[h];if(!o2)return;const X2=o2.X,T=X2.T;let lo=0,hi=X2.n-1,j=-1;while(lo<=hi){const m=(lo+hi)>>1;if(T[m]+X2.tf<=tc){j=m;lo=m+1;}else hi=m-1;}if(j>=205){s+=biasAt(X2,j);c++;}});
 return c?s/c:biasAt(X,i);}
/* ניסיון לבנות איתות CEO בנר i לכיוון d. מחזיר null אם אחד מהתנאים נכשל. */
function ceoTry(X,P,i,d,hb,vpc){
 const a=gATR(X)[i],C=X.C[i],Hh=X.H[i],Ll=X.L[i],Oo=X.O[i],rg=Hh-Ll,e50=gEMA(X,50)[i],e200=gEMA(X,200)[i],vma=gVMA(X)[i];
 if(!(a>0)||rg<=0||!(e200>0))return null;
 if(hb*d<-0.15)return null;
 const trendOK=d>0?(C>e200&&e50>=e200*0.998):(C<e200&&e50<=e200*1.002);
 const wick=d>0?Math.min(Oo,C)-Ll:Hh-Math.max(Oo,C),pos=d>0?(C-Ll)/rg:(Hh-C)/rg,body=Math.abs(C-Oo),prevX=d>0?X.H[i-1]:X.L[i-1];
 const rej=(wick>=0.35*rg&&pos>=0.55)||(body>=0.6*rg&&(d>0?C>Oo&&C>prevX:C<Oo&&C<prevX));
 if(!rej)return null;if(X.V[i]<0.6*vma)return null;
 const trig=[];
 P.obs.forEach(o=>{if(o.d!==d||o.reg>=i||i-o.j>150)return;if(o.mit!==null&&o.mit<i)return;if(o.brk!==null&&o.brk<=i)return;
  if(d>0?(Ll<=o.hi&&C>o.lo):(Hh>=o.lo&&C<o.hi))trig.push({t:'ob',lo:o.lo,hi:o.hi,pts:3+(o.fvg?1:0),l:'אורדר בלוק '+(d>0?'ביקוש':'היצע')+(o.fvg?' + FVG':''),ob:o});});
 const leg=ceoLeg(X,P,i,d,a);let pocket=null;
 if(leg){const hi=d>0?leg.B-0.5*leg.R:leg.B+0.786*leg.R,lo=d>0?leg.B-0.786*leg.R:leg.B+0.5*leg.R;pocket={lo,hi};
  if(trendOK&&(d>0?(Ll<=hi&&C>lo):(Hh>=lo&&C<hi)))trig.push({t:'fib',lo,hi,pts:2,l:'פיבונאצי 0.5–0.786 (Golden Pocket)'});}
 const sw=[];if(d>0){if(isFinite(P.pdl[i]))sw.push([P.pdl[i],2.5,'סוויפ PDL']);if(isFinite(P.pwl[i]))sw.push([P.pwl[i],3,'סוויפ PWL']);if(isFinite(P.asL[i]))sw.push([P.asL[i],2,'סוויפ שפל אסיה']);}
 else{if(isFinite(P.pdh[i]))sw.push([P.pdh[i],2.5,'סוויפ PDH']);if(isFinite(P.pwh[i]))sw.push([P.pwh[i],3,'סוויפ PWH']);if(isFinite(P.asH[i]))sw.push([P.asH[i],2,'סוויפ גבוה אסיה']);}
 sw.forEach(([p,pts,l])=>{if(d>0?(Ll<p&&C>p):(Hh>p&&C<p))trig.push({t:'sweep',lo:d>0?Ll:p,hi:d>0?p:Hh,pts,l});});
 if(!trig.length)return null;
 const sweepOnly=trig.every(z=>z.t==='sweep');if(!trendOK&&!(sweepOnly&&hb*d>=0))return null;
 trig.sort((x,y)=>y.pts-x.pts);const pr=trig[0],tol=0.3*a,zlo=pr.lo-tol,zhi=pr.hi+tol,conf=[],types=new Set([pr.t]);let S=pr.pts;conf.push([pr.l,pr.pts]);
 trig.slice(1).forEach(z=>{if(z.hi>=zlo&&z.lo<=zhi){const p=+(z.pts*0.7).toFixed(1);S+=p;conf.push([z.l+' (חופף)',p]);types.add(z.t);}});
 if(pr.t!=='fib'&&pocket&&pocket.hi>=zlo&&pocket.lo<=zhi){S+=1.5;conf.push(['חפיפה ל-Golden Pocket של הלג האחרון',1.5]);types.add('fib');}
 const vp=vpc||ceoVP(X,i,150,40),lv=ceoLevels(X,P,i,vp),inZ=x=>x.p>=zlo&&x.p<=zhi;let maPts=0,seen={};
 lv.forEach(x=>{if(!inZ(x))return;
  if(x.t==='vw'){if(seen.vw)return;seen.vw=1;const pt=x.l==='VWAP'?1.5:/2σ|3σ/.test(x.l)?2:1.5;S+=pt;conf.push([x.l+' (ערך הוגן/סטייה)',pt]);types.add('vw');}
  else if(x.t==='ma'){if(maPts>=2)return;maPts+=1;S+=1;conf.push([x.l+' (ממוצע נע)',1]);types.add('ma');}
  else if(x.t==='vp'){if(seen.vp)return;seen.vp=1;const pt=x.l==='POC'?2:1.5;S+=pt;conf.push([x.l+' (FRVP)',pt]);types.add('vp');}
  else if(x.t==='psy'){if(seen.psy)return;seen.psy=1;S+=1;conf.push(['מספר עגול '+fmtP(x.p),1]);types.add('psy');}
  else if(x.t==='pd'||x.t==='as'){if(seen.pd||(pr.t==='sweep'&&pr.l.includes(x.l.replace('Asia L','אסיה').replace('Asia H','אסיה'))))return;seen.pd=1;S+=1;conf.push([x.l+' באזור',1]);types.add('pd');}
  else if(x.t==='pv'){if(seen.pv)return;seen.pv=1;S+=1;conf.push([x.l+' (פיבוט יומי)',1]);types.add('pv');}
  else if(x.t==='sw'){if(seen.sw)return;seen.sw=1;S+=1;conf.push(['סווינג קודם באזור',1]);types.add('sw');}});
 if(types.size<3||S<6)return null;
 let sl=d>0?Math.min(Ll,pr.lo)-0.2*a:Math.max(Hh,pr.hi)+0.2*a,risk=Math.abs(C-sl);if(risk<0.7*a){risk=0.7*a;sl=d>0?C-risk:C+risk;}if(risk>3*a)return null;
 const hard=lv.filter(x=>x.t==='pd'||x.t==='sw'||x.t==='vp'||x.t==='pv'||x.t==='as').map(x=>({p:x.p,l:x.l})).concat(P.obs.filter(o=>o.d===-d&&o.reg<i&&(o.mit===null||o.mit>=i)&&(o.brk===null||o.brk>i)).map(o=>({p:d>0?o.lo:o.hi,l:'אורדר בלוק '+(d>0?'היצע':'ביקוש')})));
 const ahead=hard.filter(x=>d>0?x.p>C+0.15*risk:x.p<C-0.15*risk).sort((x,y)=>d>0?x.p-y.p:y.p-x.p),room=ahead.length?Math.abs(ahead[0].p-C)/risk:9;
 if(room<1.5)return null;
 const htfP=Math.max(-2,Math.min(10,hb*d*10)),volP=X.V[i]>1.3*vma?3:0,spP=room>=3?4:room>=2?2:0,trP=trendOK?3:0;
 const score=Math.max(0,Math.min(95,Math.round(40+S*4+htfP+volP+spP+trP)));
 const plan={e:C,risk,atr:a,sl,tp:[1.5,2.5,4].map(r=>d>0?C+r*risk:C-r*risk)};
 return {i,d,plan,score,S:+S.toFixed(1),conf,types:[...types],zone:[pr.lo,pr.hi],pr,room:+room.toFixed(1),tgt:ahead.slice(0,4).map(x=>[x.p,x.l]),leg,vp,lv,
  parts:{base:40,conf:Math.round(S*4),htf:Math.round(htfP),space:spP,vol:volP,trend:trP},hb};}
function ceoScan(asset,tf,out){const o=out.tfs[tf],X=o.X,P=ceoPrep(X),lc=X.lc,sigs=[],last={1:-99,'-1':-99},bias=[];
 for(let i=210;i<=lc;i++){const hb=ceoHtf(out,tf,X,i);for(const d of [1,-1]){if(i-last[d]<6)continue;const s=ceoTry(X,P,i,d,hb,null);if(!s)continue;last[d]=i;
  s.res=sim(X,i,d,s.plan,X.maxB);sigs.push(s);}}
 const stat={1:{n:0,w:0,sr:0,gp:0,gl:0},'-1':{n:0,w:0,sr:0,gp:0,gl:0}};
 sigs.forEach(s=>{if(s.res.done){const q=stat[s.d];q.n++;q.sr+=s.res.R;if(s.res.R>0){q.w++;q.gp+=s.res.R;}else q.gl-=s.res.R;}});
 const off={};[1,-1].forEach(d=>{const q=stat[d];q.eg=q.sr/(q.n+6);off[d]=q.n>=10&&q.eg<-0.05;});
 sigs.forEach(s=>{const q=stat[s.d];s.eg=q.eg;const adj=Math.max(-10,Math.min(6,q.eg*20));s.parts.edge=Math.round(adj);s.score=Math.max(0,Math.min(97,Math.round(s.score+adj)));s.grade=s.score>=78?'A':s.score>=64?'B':s.score>=50?'C':'W';s.t=X.T[s.i];s.price=X.C[s.i];});
 return {sigs,stat,off};}
function ceoAttach(asset,out){TFORD.forEach(tf=>{const o=out.tfs[tf];if(!o)return;let r;try{r=ceoScan(asset,tf,out);}catch(e){o.ceo={sigs:[],stat:{1:{n:0,w:0,sr:0,gp:0,gl:0,eg:0},'-1':{n:0,w:0,sr:0,gp:0,gl:0,eg:0}},off:{},err:String(e&&e.message||e)};return;}
 o.ceo=r;const minI=Math.max(210,o.X.n-1-Math.ceil(864e5*2/o.X.tf));
 r.sigs.forEach(s=>{if(!appData.ceoOn||s.i<minI||r.off[s.d])return;o.cl.push({i:s.i,d:s.d,pre:false,fs:[],score:s.score,grade:s.grade,parts:s.parts,fam:s.types.length,cats:['ceo'],eg:s.eg,plan:s.plan,t:s.t,price:s.price,res:s.res,tf,asset,ceo:s});});});}
/* ===== בניית רשומת איתות CEO (מה שנשמר ומוצג) ===== */
function mkSigCEO(asset,tf,o,c){const X=o.X,P=ceoPrep(X),k=c.ceo,st=Math.max(0,c.i-45),en=Math.min(X.n-1,c.i+35),m=[],r5=v=>+(+v).toPrecision(6);
 for(let j=st;j<=en;j++)m.push([X.O[j],X.H[j],X.L[j],X.C[j]].map(r5));
 const ser={vw:[],u1:[],d1:[],u2:[],d2:[],e50:[],e200:[]},e50=gEMA(X,50),e200=gEMA(X,200);
 for(let j=st;j<=en;j++){ser.vw.push(r5(P.vw[j]));ser.u1.push(r5(P.vw[j]+P.sd[j]));ser.d1.push(r5(P.vw[j]-P.sd[j]));ser.u2.push(r5(P.vw[j]+2*P.sd[j]));ser.d2.push(r5(P.vw[j]-2*P.sd[j]));ser.e50.push(r5(e50[j]));ser.e200.push(r5(e200[j]));}
 const bias={};TFORD.forEach(q=>{const z=SIG[asset].tfs[q];if(z)bias[q]=+z.bias.toFixed(2);});const an=AN[asset]&&AN[asset].tf&&AN[asset].tf[tf],adx=gADX(X).adx[Math.min(c.i,X.n-1)];
 const key=[asset,tf,c.t,c.d].join('|'),pl=c.plan,E=X.C[c.i],ref=Math.abs(X.H[st]-X.L[st])*6+8*k.plan.atr;
 const lvs=k.lv.filter(x=>Math.abs(x.p-E)<=Math.max(6*k.plan.atr,ref*0.5)).sort((a,b)=>Math.abs(a.p-E)-Math.abs(b.p-E)).slice(0,26).map(x=>[r5(x.p),x.l,x.t]);
 const obs=P.obs.filter(q=>q.reg<=c.i&&c.i-q.j<=150&&(q.mit===null||q.mit>=c.i)&&(q.brk===null||q.brk>c.i)&&q.j>=st-40).map(q=>[r5(q.lo),r5(q.hi),q.j-st,q.d,q.fvg?1:0]).slice(-8);
 const vb=k.vp.bins,vmx=Math.max.apply(null,vb)||1,stt=((o.ceo&&o.ceo.stat)||{})[c.d]||{n:0,w:0,sr:0,gp:0,gl:0};
 const ceo={S:k.S,room:k.room,types:k.types,conf:k.conf.map(x=>[x[0],x[1]]),zone:[r5(k.zone[0]),r5(k.zone[1])],lv:lvs,obs,tgt:k.tgt.map(x=>[r5(x[0]),x[1]]),
  fib:k.leg?{d:k.leg.d,lv:k.leg.lv.map(x=>[x[0],r5(x[1])]),ext:k.leg.ext.map(x=>[x[0],r5(x[1])]),A:r5(k.leg.A),B:r5(k.leg.B),jA:k.leg.jA-st,jB:k.leg.jB-st}:null,
  vp:{poc:r5(k.vp.poc),vah:r5(k.vp.vah),val:r5(k.vp.val),lo:r5(k.vp.lo),st:r5(k.vp.st),b:vb.map(v=>Math.round(v/vmx*100))},ser,
  st:{n:stt.n,w:stt.w,sr:+stt.sr.toFixed(2),pf:stt.gl>0?+(stt.gp/stt.gl).toFixed(2):(stt.gp>0?99:0)},hb:+k.hb.toFixed(2)};
 return {key,id:key,asset,tf,d:c.d,t:c.t,tc:c.t+X.tf,price:c.price,e:pl.e,sl:pl.sl,tp:pl.tp,risk:pl.risk,atr:pl.atr,score:c.score,grade:c.grade,parts:c.parts,nf:k.conf.length,fam:k.types.length,cats:['ceo'],pre:false,
  st:c.res.st,R:+c.res.R.toFixed(2),done:!!c.res.done,stage:c.res.stage,fams:[['CEO','ceo',k.types.length,stt.n,stt.w,+stt.sr.toFixed(2)]],bias,adx:+(adx||0).toFixed(0),rsi:an?+an.rsi.toFixed(0):null,trend:an?an.trend:null,res:[],sup:[],mini:m,mi:c.i-st,eg:+(c.eg||0).toFixed(3),eng:'CEO',ceo};}
/* ===== שער איכות למנוע הקלאסי: לומד מהתוצאות האמיתיות שנרשמו אצלך ===== */
function realBlock(asset,tf,d){const L=appData.signals.filter(s=>s.asset===asset&&s.tf===tf&&s.d===d&&s.src!=='backfill'&&s.eng!=='CEO'&&(s.done||s.st!=='open'));if(L.length<8)return false;return L.reduce((a,s)=>a+s.R,0)/(L.length+8)<-0.05;}
function qGate(asset,tf,c){if(c.ceo)return true;if(c.score<68)return false;if(tf==='M15')return false;if(c.parts&&c.parts.htf<0)return false;if(realBlock(asset,tf,c.d))return false;if(typeof skillGate==='function'&&!skillGate(asset,tf,c).ok)return false;return true;}
function gateOldRule(s){return s.eng==='CEO'||(s.score>=68&&s.tf!=='M15'&&(!s.parts||s.parts.htf>=0));}
/* ===== ממשק: כרטיס CEO וחלון הפירוט ===== */
function ceoStatRows(asset){const s=SIG[asset];if(!s||!s.tfs)return '';return TFORD.map(tf=>{const o=s.tfs[tf];if(!o||!o.ceo)return '';return [1,-1].map(d=>{const q=o.ceo.stat[d],off=o.ceo.off[d],pf=q.gl>0?q.gp/q.gl:(q.gp>0?99:0);
  return `<tr><td><span class="badge b-pu">${tf}</span></td><td class="${d>0?'g':'r'}" style="font-weight:700">${d>0?'לונג':'שורט'}</td><td>${q.n}</td><td>${q.n?(q.w/q.n*100).toFixed(0)+'%':'-'}</td><td class="${q.sr>0?'g':q.sr<0?'r':''}">${q.n?(q.sr>=0?'+':'')+q.sr.toFixed(1)+'R':'-'}</td><td>${q.n?pf.toFixed(2):'-'}</td><td>${q.n<10?'<span class="muted">מעט נתונים</span>':off?'<span class="r">מושבת אוטומטית</span>':'<span class="g">פעיל</span>'}</td></tr>`;}).join('');}).join('');}
function ceoCard(asset){const s=SIG[asset];if(!s||!s.tfs)return '';
 const cur=[];TFORD.forEach(tf=>{const o=s.tfs[tf];if(!o||!o.ceo)return;o.cl.filter(c=>c.ceo).forEach(c=>cur.push({tf,c,o}));});
 const mine=appData.signals.filter(z=>z.asset===asset&&z.src!=='backfill'&&(z.done||z.st!=='open')),cl=mine.filter(z=>z.eng!=='CEO'),ce=mine.filter(z=>z.eng==='CEO'),ca=sigStats(cl),cf=sigStats(cl.filter(gateOldRule)),cc=sigStats(ce);
 const row=(n,q)=>`<tr><td>${n}</td><td>${q.n}</td><td>${q.n?q.wr.toFixed(0)+'%':'-'}</td><td class="${q.sr>0?'g':q.sr<0?'r':''}">${q.n?(q.sr>=0?'+':'')+q.sr.toFixed(1)+'R':'-'}</td><td>${q.n?q.pf.toFixed(2):'-'}</td></tr>`;
 return `<div class="card"><div class="card-header"><div><h3>CEO · אסטרטגיית רמות וקונפלואנס</h3><div class="muted small">איתות נולד רק כשמספר רמות עצמאיות נפגשות באותו אזור ונר דחייה סוגר אותו. כל חישוב משתמש רק במידע שהיה ידוע בנר.</div></div><span class="badge b-pu">${cur.length} פעילים כעת</span></div>
 <div class="table-wrapper"><table style="min-width:520px"><thead><tr><th>TF</th><th>כיוון</th><th>עסקאות בהיסטוריה</th><th>הצלחה</th><th>נטו</th><th>PF</th><th>סטטוס</th></tr></thead><tbody>${ceoStatRows(asset)}</tbody></table></div>
 <p class="muted small" style="margin:8px 0">בדיקה אחורה על כ-1000 נרות אמיתיים לכל טיים-פריים, באותה סימולציה כמו שאר האיתותים (3 יעדים, סטופ ל-BE אחרי TP1). צירוף כיוון+TF עם 10 עסקאות ומעלה ותוחלת שלילית מושבת אוטומטית ולא נשלח. ההיסטוריה נבדקה על אותם נתונים שהכללים הותאמו אליהם, ולכן היא אופטימית יותר מהעתיד: הנתון האמיתי הוא מה שנרשם בהמשך.</p>
 <details><summary class="ac" style="cursor:pointer">מה עשיתי לא נכון עד עכשיו, ואיך זה מסונן (נתוני אמת שנרשמו אצלך)</summary>
 <div class="table-wrapper" style="margin-top:8px"><table style="min-width:420px"><thead><tr><th>קבוצה (ללא נתוני backfill)</th><th>נסגרו</th><th>הצלחה</th><th>נטו</th><th>PF</th></tr></thead><tbody>${row('מנוע קלאסי · כל האיתותים',ca)}${row('מנוע קלאסי · רק מה שעובר את השער החדש',cf)}${row('CEO · מה שנרשם בזמן אמת',cc)}</tbody></table></div>
 <ul class="doc" style="padding-right:22px;margin-top:8px"><li>השער החדש במנוע הקלאסי: ציון 68 ומעלה, בלי M15 (רעש), בלי איתות נגד הטיית הטיים-פריים הגבוהים, וחסימה של טיים-פריים+כיוון שהפסידו בפועל אצלך (8 עסקאות ומעלה, תוחלת שלילית).</li><li>הציון הקלאסי נבנה מאינדיקטורים כלליים שמסכימים זה עם זה, ובדרך כלל הם כולם נגזרים מאותו מחיר. לכן ציון גבוה לא הבטיח הצלחה (בביטקוין ציון B יצא גרוע מ-C). ב-CEO הציון נבנה מרמות עצמאיות במחיר.</li><li>עסקאות backfill נוצרו בטעינה ראשונה מהיסטוריה ולא נשלחו בזמן אמת, לכן אינן נספרות כאן.</li></ul></details></div>`;}
function ceoDetail(s){const k=s.ceo,P=s.parts;
 const chips=[['ob','אורדר בלוקים'],['lv','רמות'],['vw','VWAP'],['ma','ממוצעים'],['vp','FRVP'],['fib','פיבונאצי']].map(([x,l])=>`<button class="tf-btn ${CEOL[x]?'active':''}" onclick="CEOL.${x}=CEOL.${x}?0:1;ceoRedraw('${s.key}')">${l}</button>`).join('');
 const tb=(a)=>a.map(x=>`<tr><td>${esc(x[0])}</td><td class="g">+${x[1]}</td></tr>`).join('');
 const lvT=k.lv.slice(0,14).map(x=>`<tr><td>${CEO_TN[x[2]]||x[2]}</td><td>${esc(x[1])}</td><td>${fmtP(x[0])}</td><td class="${x[0]>s.e?'g':'r'}">${((x[0]-s.e)/s.atr).toFixed(1)} ATR</td></tr>`).join('');
 const stt=k.st;
 return `<h4 style="margin:16px 0 6px" class="ac">גרף עם כל הרמות</h4><div class="tf-bar" style="margin-bottom:6px">${chips}</div><div class="muted small" style="margin-bottom:6px">הדלק וכבה שכבות כדי לראות כל כלי בנפרד. מלבן חום = אורדר בלוק שעוד לא נבדק, רצועה כחולה = אזור העסקה.</div>
 <h4 style="margin:16px 0 6px" class="ac">למה דווקא כאן: ${k.conf.length} רמות נפגשות (סה"כ ${k.S} נק׳)</h4><div class="table-wrapper"><table style="min-width:340px"><thead><tr><th>רמה / כלי</th><th>נקודות</th></tr></thead><tbody>${tb(k.conf)}</tbody></table></div>
 <p class="muted small" style="margin-top:6px">סוגי כלים שונים שנפגשו: ${k.types.map(t=>CEO_TN[t]||t).join(', ')}. כלל המערכת: לפחות 3 סוגים שונים ו-6 נקודות, בתוספת נר דחייה, נפח לא מת, מגמה (EMA50/200) והטיית טיים-פריים גבוהים.</p>
 <h4 style="margin:14px 0 4px" class="ac">הציון</h4><div class="kv"><div><span>בסיס</span>${P.base}</div><div><span>קונפלואנס</span>+${P.conf}</div><div><span>טיים-פריים גבוהים</span>${P.htf>=0?'+':''}${P.htf}</div><div><span>מרחב ליעד</span>+${P.space}</div><div><span>מגמה</span>+${P.trend||0}</div><div><span>נפח</span>+${P.vol}</div><div><span>תיקון מהיסטוריה</span>${P.edge>=0?'+':''}${P.edge||0}</div></div>
 <h4 style="margin:14px 0 4px" class="ac">יעדים לפי רמות (מה עומד בדרך)</h4>${k.tgt.length?`<div class="table-wrapper"><table style="min-width:340px"><thead><tr><th>רמה</th><th>מחיר</th><th>מרחק ב-R</th></tr></thead><tbody>${k.tgt.map(x=>`<tr><td>${esc(x[1])}</td><td>${fmtP(x[0])}</td><td>${(Math.abs(x[0]-s.e)/s.risk).toFixed(1)}R</td></tr>`).join('')}</tbody></table></div>`:'<div class="muted small">אין רמה קשיחה קרובה בכיוון העסקה.</div>'}
 <p class="muted small" style="margin-top:6px">הרמה הקרובה ביותר רחוקה ${k.room>=9?'יותר מ-9':k.room}R. איתות שבו רמה קשיחה קרובה פחות מ-1.5R מסונן החוצה, כדי לא לקנות ישר לתוך התנגדות. יעדי הסימולציה הם 1.5R / 2.5R / 4R.</p>
 <h4 style="margin:14px 0 4px" class="ac">כל הרמות הקרובות למחיר</h4><div class="table-wrapper"><table style="min-width:420px"><thead><tr><th>סוג</th><th>רמה</th><th>מחיר</th><th>מרחק</th></tr></thead><tbody>${lvT}</tbody></table></div>
 <h4 style="margin:14px 0 4px" class="ac">ביצועי CEO על ${ASSET_PROFILES[s.asset].short} ${s.tf} ${s.d>0?'לונג':'שורט'}</h4><div class="kv"><div><span>עסקאות</span>${stt.n}</div><div><span>הצלחה</span>${stt.n?(stt.w/stt.n*100).toFixed(0)+'%':'-'}</div><div><span>נטו</span><b class="${stt.sr>=0?'g':'r'}">${stt.sr>=0?'+':''}${stt.sr}R</b></div><div><span>PF</span>${stt.pf}</div></div>
 <h4 style="margin:14px 0 4px" class="ac">איך לקרוא את זה</h4><ul class="doc" style="padding-right:22px"><li><b>אורדר בלוק</b>: הנר האחרון בצבע ההפוך לפני תנועה חזקה. כסף גדול נכנס שם, ובדרך כלל נשאר "חוב" שהמחיר חוזר לבדוק פעם אחת (מיטיגציה). בלוק שכבר נבדק או נשבר נחשב שרוף ולא נכלל.</li><li><b>סוויפ</b>: המחיר חודר מתחת/מעל שיא או שפל של אתמול/שבוע, מפעיל סטופים, וחוזר בנר אחד. זו דחייה, לא פריצה.</li><li><b>VWAP וסטיות</b>: ממוצע משוקלל נפח מתחילת היום (או השבוע ב-H4, החודש ב-Daily). ±2σ הוא קצה סטטיסטי שהמחיר נוטה לחזור ממנו.</li><li><b>FRVP</b>: איפה נסחר הכי הרבה נפח ב-150 נרות. POC הוא המחיר הסחור ביותר, VAH/VAL גבולות 70% מהנפח.</li><li><b>מה מבטל</b>: סגירת נר מעבר לסטופ, או סגירה דרך האזור (בלוק שנשבר הופך לצד השני).</li></ul>`;}
function ceoRedraw(key){const s=SIGIDX[key]||appData.signals.find(z=>z.key===key);if(s&&$('sigCv'))drawCEO($('sigCv'),s);
 document.querySelectorAll&&0;}
/* ===== ציור הגרף עם כל הרמות ===== */
function drawCEO(cv,s){const m=s.mini,k=s.ceo;if(!m||!m.length||!k)return;const dpr=window.devicePixelRatio||1,W=cv.clientWidth||640,H=400;cv.width=W*dpr;cv.height=H*dpr;cv.style.height=H+'px';const g=cv.getContext('2d');g.scale(dpr,dpr);
 g.fillStyle='#0d1219';g.fillRect(0,0,W,H);
 let hi=-1e18,lo=1e18;m.forEach(c=>{hi=Math.max(hi,c[1]);lo=Math.min(lo,c[2]);});[s.sl,s.tp[0],s.tp[1]].forEach(v=>{hi=Math.max(hi,v);lo=Math.min(lo,v);});k.zone.forEach(v=>{hi=Math.max(hi,v);lo=Math.min(lo,v);});
 const pad=(hi-lo)*0.07;hi+=pad;lo-=pad;const pw=W-118,cw=pw/m.length,y=v=>H-8-(v-lo)/(hi-lo)*(H-16),x=j=>j*cw+cw/2,inR=v=>v>=lo&&v<=hi,lab=[];
 g.font='10.5px system-ui,sans-serif';
 if(CEOL.vp&&k.vp){const b=k.vp.b,mw=pw*0.2;g.fillStyle='rgba(63,182,168,.16)';b.forEach((v,q)=>{const p0=k.vp.lo+q*k.vp.st,p1=p0+k.vp.st;if(p1<lo||p0>hi)return;g.fillRect(pw-v/100*mw,y(Math.min(hi,p1)),v/100*mw,Math.max(1,y(Math.max(lo,p0))-y(Math.min(hi,p1))-1));});
  [['POC',k.vp.poc,'#3fb6a8'],['VAH',k.vp.vah,'#3fb6a899'],['VAL',k.vp.val,'#3fb6a899']].forEach(([l,p,c])=>{if(!inR(p))return;g.strokeStyle=c;g.setLineDash(l==='POC'?[]:[2,3]);g.beginPath();g.moveTo(pw-mw,y(p));g.lineTo(pw,y(p));g.stroke();g.setLineDash([]);lab.push([y(p),l+' '+fmtP(p),'#3fb6a8']);});}
 g.fillStyle='rgba(91,141,239,.13)';const z0=Math.max(lo,k.zone[0]),z1=Math.min(hi,k.zone[1]);if(z1>z0){g.fillRect(x(Math.max(0,s.mi-12)),y(z1),pw-x(Math.max(0,s.mi-12)),Math.max(2,y(z0)-y(z1)));}
 if(CEOL.ob)k.obs.forEach(o=>{const a=Math.max(lo,o[0]),b=Math.min(hi,o[1]);if(b<=a)return;const x0=Math.max(0,x(Math.max(0,o[2])));g.fillStyle='rgba(176,112,64,.30)';g.fillRect(x0,y(b),pw-x0,Math.max(2,y(a)-y(b)));g.strokeStyle='rgba(205,140,86,.8)';g.lineWidth=1;g.strokeRect(x0,y(b),pw-x0,Math.max(2,y(a)-y(b)));g.fillStyle='#d9a06c';g.fillText('OB'+(o[4]?'+FVG':'')+(o[3]>0?' ↑':' ↓'),x0+4,y(b)+11);});
 const poly=(arr,col,dash,w)=>{g.strokeStyle=col;g.lineWidth=w||1.2;g.setLineDash(dash||[]);g.beginPath();let on=0;arr.forEach((v,j)=>{if(v==null||!isFinite(v)){on=0;return;}if(!on){g.moveTo(x(j),y(v));on=1;}else g.lineTo(x(j),y(v));});g.stroke();g.setLineDash([]);g.lineWidth=1;};
 if(CEOL.vw){poly(k.ser.u2,'rgba(90,169,230,.35)',[3,3]);poly(k.ser.d2,'rgba(90,169,230,.35)',[3,3]);poly(k.ser.u1,'rgba(90,169,230,.5)',[2,3]);poly(k.ser.d1,'rgba(90,169,230,.5)',[2,3]);poly(k.ser.vw,'#5aa9e6',[],1.6);const lv=k.ser.vw[k.ser.vw.length-1];if(inR(lv))lab.push([y(lv),'VWAP '+fmtP(lv),'#5aa9e6']);}
 if(CEOL.ma){poly(k.ser.e50,'#9b8cff',[],1.2);poly(k.ser.e200,'#e08a5a',[],1.4);[['EMA50',k.ser.e50,'#9b8cff'],['EMA200',k.ser.e200,'#e08a5a']].forEach(([l,a,c])=>{const v=a[a.length-1];if(inR(v))lab.push([y(v),l,c]);});}
 if(CEOL.fib&&k.fib){const f=k.fib;f.lv.forEach(([r,p])=>{if(!inR(p))return;const gold=r===0.618||r===0.705||r===0.786||r===0.5;g.strokeStyle=gold?'rgba(224,138,90,.75)':'rgba(224,138,90,.35)';g.setLineDash([6,3]);g.beginPath();g.moveTo(x(Math.max(0,f.jB)),y(p));g.lineTo(pw,y(p));g.stroke();g.setLineDash([]);lab.push([y(p),'Fib '+r+' '+fmtP(p),'#e08a5a']);});
  f.ext.forEach(([r,p])=>{if(!inR(p))return;g.strokeStyle='rgba(224,138,90,.3)';g.setLineDash([1,4]);g.beginPath();g.moveTo(x(Math.max(0,f.jB)),y(p));g.lineTo(pw,y(p));g.stroke();g.setLineDash([]);lab.push([y(p),'Ext '+r+' '+fmtP(p),'#e08a5a']);});
  if(f.jA>=0&&f.jB>=0&&f.jA<m.length&&f.jB<m.length){g.strokeStyle='rgba(224,138,90,.5)';g.beginPath();g.moveTo(x(f.jA),y(f.A));g.lineTo(x(f.jB),y(f.B));g.stroke();}}
 if(CEOL.lv)k.lv.forEach(q=>{if(!inR(q[0])||q[2]==='vw'||q[2]==='ma'||q[2]==='vp')return;const c=CEO_COL[q[2]]||'#8c98a9';g.strokeStyle=c+'88';g.setLineDash([4,4]);g.beginPath();g.moveTo(0,y(q[0]));g.lineTo(pw,y(q[0]));g.stroke();g.setLineDash([]);lab.push([y(q[0]),q[1]+' '+fmtP(q[0]),c]);});
 m.forEach((c,j)=>{const xx=x(j),up=c[3]>=c[0],col=up?'#3ecf8e':'#f0616d';g.strokeStyle=g.fillStyle=col;g.beginPath();g.moveTo(xx,y(c[1]));g.lineTo(xx,y(c[2]));g.stroke();g.fillRect(xx-cw*0.34,Math.min(y(c[0]),y(c[3])),cw*0.68,Math.max(1,Math.abs(y(c[0])-y(c[3]))));});
 const tl=(v,col,l)=>{g.strokeStyle=col;g.lineWidth=1.4;g.beginPath();g.moveTo(0,y(v));g.lineTo(pw,y(v));g.stroke();g.lineWidth=1;lab.push([y(v),l+' '+fmtP(v),col,1]);};
 tl(s.e,'#e7ecf3','כניסה');tl(s.sl,'#f0616d','SL');s.tp.forEach((v,i)=>tl(v,'#3ecf8e','TP'+(i+1)));
 const sx=x(s.mi);g.fillStyle='#5b8def';g.beginPath();const sy=s.d>0?y(m[s.mi][2])+16:y(m[s.mi][1])-16,dr=s.d>0?9:-9;g.moveTo(sx,sy);g.lineTo(sx-6,sy+dr);g.lineTo(sx+6,sy+dr);g.fill();
 const pri=l=>l[3]?0:/^POC/.test(l[1])?1:/^(VWAP|EMA)/.test(l[1])?2:/^(PD|PW|Fib|Pivot|R1|S1|Asia)/.test(l[1])?3:4;
 lab.sort((a,b)=>pri(a)-pri(b)||a[0]-b[0]);const placed=[];
 g.textAlign='left';lab.forEach(l=>{const yy=l[0];if(yy<6||yy>H-4)return;if(!l[3]&&placed.some(p=>Math.abs(p-yy)<12))return;placed.push(yy);g.fillStyle=l[2];g.font=(l[3]?'600 ':'')+'10.5px system-ui,sans-serif';g.fillText(l[1],pw+4,yy+3);});}
function ceoExplain(s){const k=s.ceo,L=[],hb=k.hb;
 L.push(`נר ה-${s.tf} שנסגר ב-${fmtT(s.tc)} ${s.d>0?'דחה מלמטה':'נדחה מלמעלה'} אזור שבו נפגשות ${k.conf.length} רמות מ-${k.types.length} סוגי כלים שונים. זה הליבה של האסטרטגיה: לא אינדיקטור אחד, אלא מקום שבו כמה כלים עצמאיים מצביעים על אותו מחיר.`);
 L.push(`אזור העסקה: ${fmtP(k.zone[0])} עד ${fmtP(k.zone[1])}. הטריגר הראשי: ${esc(k.conf[0][0])}.`);
 L.push(`הטיית הטיים-פריים הגבוהים ${hb>=0?'+':''}${hb} ${hb*s.d>0.3?'<b class="g">תומכת</b> בכיוון':hb*s.d<-0.1?'<b class="r">חלשה נגד הכיוון</b>':'ניטרלית'}. מגמה לפי EMA50/200 ${s.trend?'· '+esc(String(s.trend)):''}.`);
 L.push(`הסטופ ${s.d>0?'מתחת':'מעל'} לקצה האזור ולפתיל הנר עם מרווח של 0.2 ATR (סיכון ${(s.risk/s.e*100).toFixed(2)}% מהמחיר). אם המחיר חוזר לשם, הרמות שהחזיקו את האיתות נשברו.`);
 L.push(k.room>=9?'אין רמה קשיחה קרובה בכיוון העסקה, המרחב פתוח.':`הרמה הקשיחה הקרובה בדרך (${esc(k.tgt[0]?k.tgt[0][1]:'')}) נמצאת ${k.room}R מהכניסה, כלומר מעבר לגבול 1.5R שמעליו לא מסננים.`);
 return L;}
