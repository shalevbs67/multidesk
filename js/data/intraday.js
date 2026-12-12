/* נתונים · נרות 5 דקות לשולחן היומי (6 נכסים), ממקורות חינמיים עם גיבוי:
   1. בינאנס (קריפטו, זהב, כסף): חי, עם CORS, בלי מפתח.
   2. Yahoo דרך פרוקסי ציבורי (מדדים, וגיבוי לשאר): חי, לפעמים נופל.
   3. קובץ data/market/*.json באתר עצמו, שמתעדכן ע"י GitHub Actions (גיבוי אחרון, באיחור של עד ~20 דק').
   כל נר: {t (ms, פתיחת הנר), o, h, l, c, v} */
const DD_ASSETS={
 XAUUSD:{yh:'GC=F',bn:{api:'fut',sym:'XAUUSDT'},anchors:['london','ny']},
 XAGUSD:{yh:'SI=F',bn:{api:'fut',sym:'XAGUSDT'},anchors:['london','ny']},
 BTCUSD:{yh:'BTC-USD',bn:{api:'spot',sym:'BTCUSDT'},anchors:['london','ny']},
 ETHUSD:{yh:'ETH-USD',bn:{api:'spot',sym:'ETHUSDT'},anchors:['london','ny']},
 NAS100:{yh:'^NDX',bn:null,anchors:['ny']},   /* המדד נסחר רק בשעות הבורסה, לכן רק עוגן ניו יורק */
 US500:{yh:'^GSPC',bn:null,anchors:['ny']}
};
const DD_STEP=3e5,DD_DAYS=30;
const DDD={cache:{},busy:{}};
function ddFile(sym){return 'data/market/'+sym.replace(/[^A-Za-z0-9]/g,'_')+'.json';}

async function ddBinance(src,days){const base=src.api==='fut'?'https://fapi.binance.com/fapi/v1/klines':'https://data-api.binance.vision/api/v3/klines',lim=src.api==='fut'?1500:1000;
 const need=Math.ceil(days*864e5/DD_STEP),out=new Map();let end=null;
 for(let k=0;k<12&&out.size<need;k++){const u=`${base}?symbol=${src.sym}&interval=5m&limit=${lim}`+(end?`&endTime=${end}`:'');
  const r=await fetchT(u,12000);if(!r.ok)throw new Error('binance '+r.status);const j=await r.json();if(!Array.isArray(j)||!j.length)break;
  const before=out.size;j.forEach(x=>out.set(x[0],{t:x[0],o:+x[1],h:+x[2],l:+x[3],c:+x[4],v:+x[5]}));if(out.size===before)break;end=j[0][0]-1;}
 return [...out.values()].sort((a,b)=>a.t-b.t);}
function ddFromYahoo(j){const r=j&&j.chart&&j.chart.result&&j.chart.result[0];if(!r||!r.timestamp)return null;const q=r.indicators.quote[0],o=[];
 r.timestamp.forEach((t,i)=>{const ts=t*1000;if(ts%DD_STEP)return;if(q.close[i]==null||q.open[i]==null)return;o.push({t:ts,o:q.open[i],h:q.high[i],l:q.low[i],c:q.close[i],v:q.volume[i]||0});});return o;}
async function ddYahoo(sym){const u=`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?range=60d&interval=5m`;
 for(const px of YH_PX){try{const o=ddFromYahoo(await hj(px+encodeURIComponent(u)));if(o&&o.length>200)return o;}catch(e){}}return null;}
async function ddRepoFile(sym){try{const j=await hj(ddFile(sym)+'?t='+Math.floor(Date.now()/6e4));if(!j||!j.t)return null;return {bars:j.t.map((t,i)=>({t,o:j.o[i],h:j.h[i],l:j.l[i],c:j.c[i],v:j.v[i]||0})),at:j.at};}catch(e){return null;}}

/* מחזיר {bars, src, at} או null. מטמון של 2 דקות לנכס */
async function ddBars(asset,force){const A=DD_ASSETS[asset];if(!A)return null;const c=DDD.cache[asset];if(!force&&c&&Date.now()-c.ts<12e4)return c;
 if(DDD.busy[asset])return DDD.busy[asset];
 DDD.busy[asset]=(async()=>{let bars=null,src='';
  if(A.bn){try{bars=await ddBinance(A.bn,DD_DAYS);src='Binance '+A.bn.sym;}catch(e){bars=null;}}
  if(!bars||bars.length<500){const y=await ddYahoo(A.yh);if(y){bars=y;src='Yahoo '+A.yh+' (פרוקסי)';}}
  if(!bars||bars.length<500){const f=await ddRepoFile(A.yh);if(f&&f.bars.length>200){bars=f.bars;src='Yahoo '+A.yh+' (קובץ, עודכן '+new Date(f.at).toLocaleTimeString('he-IL',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jerusalem'})+')';}}
  const out=bars&&bars.length?{bars,src,ts:Date.now()}:null;if(out)DDD.cache[asset]=out;return out||c||null;})();
 try{return await DDD.busy[asset];}finally{DDD.busy[asset]=null;}}
