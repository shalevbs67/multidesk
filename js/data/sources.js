/* נתונים · מקורות חלופיים כשבינאנס לא נגיש (Bybit, OKX, Yahoo דרך פרוקסי) ובריאות מקורות */
/* ===== MultiDesk Pro | מקורות חלופיים כשבינאנס לא נגיש (Bybit, OKX, Yahoo דרך פרוקסי) + בריאות מקורות ===== */
const SRCH={};
function srcMark(n,ok){SRCH[n]={ok,t:Date.now()};}
/* מיפוי נכס לסימבולים בבורסות חלופיות. נכס שלא רשום כאן אין לו חלופה בבורסות קריפטו */
const ALT={
 BTCUSD:{bybit:'BTCUSDT',okx:'BTC-USDT-SWAP'},ETHUSD:{bybit:'ETHUSDT',okx:'ETH-USDT-SWAP'},
 XAUUSD:{bybit:'XAUTUSDT',okx:'XAU-USDT-SWAP'},XAGUSD:{okx:'XAG-USDT-SWAP'},
 EURUSD:{},US500:{},NAS100:{}};
const ALTIV={'15m':{by:'15',ok:'15m',ms:9e5},'1h':{by:'60',ok:'1H',ms:36e5},'4h':{by:'240',ok:'4H',ms:144e5},'1d':{by:'D',ok:'1D',ms:864e5}};
async function altBybit(a,iv,lim){const m=ALT[a]&&ALT[a].bybit,q=ALTIV[iv];if(!m||!q)return null;
 const j=await hj(`https://api.bybit.com/v5/market/kline?category=linear&symbol=${m}&interval=${q.by}&limit=${Math.min(lim,1000)}`);
 const L=j&&j.result&&j.result.list;if(!Array.isArray(L)||L.length<261)return null;
 return {src:{api:'alt',sym:m,label:'Bybit '+m+' (חלופה)'},data:L.slice().reverse().map(k=>({t:+k[0],o:+k[1],h:+k[2],l:+k[3],c:+k[4],v:+k[5],tc:+k[0]+q.ms-1}))};}
async function altOkx(a,iv,lim){const m=ALT[a]&&ALT[a].okx,q=ALTIV[iv];if(!m||!q)return null;
 const B='https://www.okx.com/api/v5/market/';let rows=[];const j=await hj(`${B}candles?instId=${m}&bar=${q.ok}&limit=300`);
 if(!j||!Array.isArray(j.data)||!j.data.length)return null;rows=j.data.slice();
 for(let p=0;p<4&&rows.length<Math.min(lim,700);p++){try{const h=await hj(`${B}history-candles?instId=${m}&bar=${q.ok}&limit=100&after=${rows[rows.length-1][0]}`);if(!h||!h.data||!h.data.length)break;rows=rows.concat(h.data);}catch(e){break;}}
 if(rows.length<261)return null;
 return {src:{api:'alt',sym:m,label:'OKX '+m+' (חלופה)'},data:[...new Map(rows.map(k=>[k[0],k])).values()].reverse().filter(k=>k[8]==null||k[8]==='1').map(k=>({t:+k[0],o:+k[1],h:+k[2],l:+k[3],c:+k[4],v:+k[5],tc:+k[0]+q.ms-1}))};}
/* אינדקסים ויורו: Yahoo אינו שולח כותרות CORS, לכן רק דרך פרוקסי ציבורי. לא אמין, ומסומן ככזה */
const YH_PX=['https://corsproxy.io/?','https://api.allorigins.win/raw?url='];
async function altYahoo(a,iv,lim){const p=ASSET_PROFILES[a],q=ALTIV[iv];if(!p||!p.yh||!q||iv==='4h')return null;
 const rg=iv==='15m'?'60d':iv==='1h'?'730d':'10y',yi=iv==='15m'?'15m':iv==='1h'?'60m':'1d',u=`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(p.yh)}?range=${rg}&interval=${yi}`;
 for(const px of YH_PX){try{const j=await hj(px+encodeURIComponent(u));const r=j&&j.chart&&j.chart.result&&j.chart.result[0];if(!r||!r.timestamp)continue;const Q=r.indicators.quote[0],o=[];
  r.timestamp.forEach((t,i)=>{if(Q.close[i]!=null&&Q.open[i]!=null)o.push({t:t*1000,o:Q.open[i],h:Q.high[i],l:Q.low[i],c:Q.close[i],v:Q.volume[i]||0,tc:t*1000+q.ms-1});});
  if(o.length>=261)return {src:{api:'alt',sym:p.yh,label:'Yahoo '+p.yh+' (פרוקסי ציבורי, לא אמין)'},data:o.slice(-lim)};}catch(e){}}return null;}
async function altKlines(asset,iv,lim){
 for(const [n,f] of [['Bybit',altBybit],['OKX',altOkx],['Yahoo',altYahoo]]){try{const r=await f(asset,iv,lim);if(r){srcMark(n,true);return r;}srcMark(n,false);}catch(e){srcMark(n,false);}}
 return null;}
/* מחיר וסטטיסטיקה ל-24 שעות לדף הבית, כשהמקור הראשי נכשל */
async function altTicker(a){const A=ALT[a]||{};
 if(A.bybit){try{const j=await hj('https://api.bybit.com/v5/market/tickers?category=linear&symbol='+A.bybit),t=j&&j.result&&j.result.list&&j.result.list[0];if(t&&t.lastPrice){srcMark('Bybit',true);return {p:+t.lastPrice,ch:+t.price24hPcnt*100,hi:+t.highPrice24h,lo:+t.lowPrice24h,v:+t.turnover24h,t:Date.now(),lab:'Bybit (חלופה)'};}}catch(e){srcMark('Bybit',false);}}
 if(A.okx){try{const j=await hj('https://www.okx.com/api/v5/market/ticker?instId='+A.okx),t=j&&j.data&&j.data[0];if(t&&t.last){srcMark('OKX',true);return {p:+t.last,ch:(+t.last/+t.open24h-1)*100,hi:+t.high24h,lo:+t.low24h,v:+t.volCcy24h,t:Date.now(),lab:'OKX (חלופה)'};}}catch(e){srcMark('OKX',false);}}
 return null;}
/* נגזרות חלופיות */
async function altDeriv(a){const A=ALT[a]||{};
 if(A.okx){try{const f=await hj('https://www.okx.com/api/v5/public/funding-rate?instId='+A.okx),r=f&&f.data&&f.data[0];if(r&&r.fundingRate!=null){srcMark('OKX',true);return {t:Date.now(),fr:+r.fundingRate,oi:null,alt:'OKX'};}}catch(e){}}
 if(A.bybit){try{const j=await hj('https://api.bybit.com/v5/market/tickers?category=linear&symbol='+A.bybit),t=j&&j.result&&j.result.list&&j.result.list[0];if(t&&t.fundingRate!=null){srcMark('Bybit',true);return {t:Date.now(),fr:+t.fundingRate,oi:null,alt:'Bybit'};}}catch(e){}}
 return null;}
/* כרטיס בריאות מקורות */
function srcCard(){const rows=Object.entries(SRCH);if(!rows.length)return '';
 return `<h4 style="margin:12px 0 6px">מקורות נתונים חלופיים</h4><p class="muted small">כשבינאנס לא נגיש, המערכת מנסה אוטומטית את Bybit, אחר כך OKX, ולנכסים בלי בורסת קריפטו גם Yahoo דרך פרוקסי ציבורי. נתונים מחלופה לא כוללים נפח קנייה/מכירה אגרסיבי, ולכן אסטרטגיות Taker מנוטרלות שם.</p><div>${rows.map(([n,s])=>`<span class="badge ${s.ok?'b-w':'b-hi'}">${n}: ${s.ok?'עבד':'נכשל'} · ${new Date(s.t).toLocaleTimeString('he-IL',{timeZone:'Asia/Jerusalem',hour:'2-digit',minute:'2-digit'})}</span> `).join('')}</div>`;}
