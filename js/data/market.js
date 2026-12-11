/* נתונים · משיכת נרות מבינאנס (getKlines) וניתוח אוטומטי של הנכס (analyze, refreshAsset) */
/* ===== נתוני שוק וניתוח אוטומטי ===== */
const TFD=[['M15','15m',9e5],['H1','1h',36e5],['H4','4h',144e5],['Daily','1d',864e5]];
async function getKlines(asset,interval,limit){const p=ASSET_PROFILES[asset];for(const s of p.src){if(s.api==='alt')continue;const urls=s.api==='fut'?['https://fapi.binance.com/fapi/v1/klines']:['https://data-api.binance.vision/api/v3/klines','https://api.binance.com/api/v3/klines'];
 for(const u of urls){try{const r=await fetchT(`${u}?symbol=${s.sym}&interval=${interval}&limit=${limit}`,12000),j=await r.json();if(Array.isArray(j)&&j.length>260)return {src:s,data:j.map(k=>({t:k[0],o:+k[1],h:+k[2],l:+k[3],c:+k[4],v:+k[5],tc:k[6],tb:+k[9]}))};}catch(e){}}}return (typeof altKlines==='function')?await altKlines(asset,interval,limit):null;}
function cluster(vals,tol){vals=[...vals].sort((a,b)=>a-b);const out=[];vals.forEach(v=>{const g=out[out.length-1];if(g&&v-g.max<=tol){g.sum+=v;g.n++;g.max=v;}else out.push({sum:v,n:1,max:v});});return out.map(g=>({p:g.sum/g.n,n:g.n}));}
function analyze(c){const X=mkX(c,1),cl=X.C,price=cl[cl.length-1],e20=gEMA(X,20)[X.n-1],e50=gEMA(X,50)[X.n-1],atr=gATR(X)[X.n-1],rsi=gRSI(X,14)[X.n-1];let trend='דשדוש';if(price>e20&&e20>e50)trend='עולה';else if(price<e20&&e20<e50)trend='יורד';
 const L=3,pts=[];for(let i=L;i<c.length-L;i++){let H=true,Lo=true;for(let j=1;j<=L;j++){if(c[i].h<=c[i-j].h||c[i].h<=c[i+j].h)H=false;if(c[i].l>=c[i-j].l||c[i].l>=c[i+j].l)Lo=false;}if(H)pts.push(c[i].h);if(Lo)pts.push(c[i].l);}
 const lv=cluster(pts.slice(-80),atr*0.35),res=lv.filter(x=>x.p>price).sort((a,b)=>a.p-b.p).slice(0,2),sup=lv.filter(x=>x.p<price).sort((a,b)=>b.p-a.p).slice(0,2);
 const w=c.slice(-120);let hi=-Infinity,lo=Infinity,hiI=0,loI=0;w.forEach((x,i)=>{if(x.h>hi){hi=x.h;hiI=i;}if(x.l<lo){lo=x.l;loI=i;}});const dir=loI<hiI?'up':'down',rg2=hi-lo;
 return {price,trend,rsi,atr,res,sup,fib:{dir,hi,lo,lv:[.382,.5,.618].map(r=>dir==='up'?hi-rg2*r:lo+rg2*r)},raw:c};}
async function refreshAsset(force){
 const asset=currentAsset,c=SIG[asset];
 if(!force&&c&&Date.now()-c.ts<80000){renderSignalsUI();return;}
 if(SIG._busy===asset)return;SIG._busy=asset;setNet(null);
 try{const p=ASSET_PROFILES[asset];
  if(!p.src.length){SIG[asset]={ts:Date.now(),none:true};AN[asset]={ts:Date.now(),none:true};setNet(true);return;}
  const res=await Promise.all(TFD.map(t=>getKlines(asset,t[1],1000))),out={ts:Date.now(),tfs:{},src:null};
  TFD.forEach((t,i)=>{const r=res[i];if(r){out.src=out.src||r.src;const X=mkX(r.data,t[2]);X.name=t[0];X.cost=COSTP[p.cat];out.tfs[t[0]]={X};}});
  if(!Object.keys(out.tfs).length){out.fail=true;setNet(false);}
  else{setNet(true);TFORD.forEach(k=>{const o=out.tfs[k];if(o)o.bias=biasAt(o.X,o.X.lc);});
   TFORD.forEach(k=>{const o=out.tfs[k];if(!o)return;o.bt=backtest(o.X);const hb=TFORD.slice(TFORD.indexOf(k)+1).map(h=>out.tfs[h]?out.tfs[h].bias:null).filter(v=>v!=null);
    o.cl=clustersFor(o.X,o.bt,hb.length?hb:[o.bias],STR,Math.max(210,o.X.n-1-Math.ceil(864e5*2/o.X.tf)));o.cl.forEach(x=>{x.tf=k;x.asset=asset;});});
   try{ceoAttach(asset,out);}catch(e){}
   const an={ts:Date.now(),src:out.src,tf:{}};TFORD.forEach(k=>{if(out.tfs[k])an.tf[k]=analyze(out.tfs[k].X.raw);});AN[asset]=an;}
  SIG[asset]=out;if(!out.fail)trackAndRegister(asset,out);
 }catch(e){setNet(false);}finally{SIG._busy=null;}
 renderAnalysis();renderHot();if(currentSector==='signals')renderSignalsUI();
}
