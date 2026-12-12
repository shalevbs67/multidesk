/* איתותים · ניהול עסקאות לייב: לכל איתות פתוח (משני המנועים) מחיר עדכני, רווח/הפסד, R נוכחי, מרחקים וסטטוס.
   מחיר: WebSocket של בינאנס (miniTicker) כשיש, והתצוגה מתעדכנת כל 5 שניות. אחרת, כל 30 שניות ממקור חלופי:
   בינאנס REST, אחר כך Bybit/OKX (altTicker), ולמדדים הנר האחרון של נרות 5 הדקות (ddBars: Yahoo דרך פרוקסי או קובץ באתר).
   לכל מחיר נשמרים זמן ומקור, ומוצג "נתון בן X שניות". הסטטוס הרשמי נקבע בסגירת נר ע"י המנועים. כאן רק מציגים,
   ונגיעה חיה ברמה נרשמת ביומן כ"נגיעה" (לפני סגירת נר). הסטופ לא זז אף פעם. הטיימר נמצא ב-main.js. */
const LT={px:{},poll:{},ws:{},lim:8,all:false};
const LT_WS_FRESH=15e3,LT_POLL=3e4;
function ltOpen(){return (appData.signals||[]).filter(s=>!s.done&&s.st==='open'&&s.src!=='backfill').sort((a,b)=>b.t-a.t);}
function ltBn(asset){const p=ASSET_PROFILES[asset];const s=p&&(p.src||[]).find(x=>x.api==='fut'||x.api==='spot');return s?{api:s.api,sym:s.sym}:null;}

/* חישוב טהור: מצב עסקה במחיר P */
function ltMetrics(s,P){const d=s.d,pts=d*(P-s.e),R=x=>+x.toFixed(3);
 const toStop=d*(P-s.sl),tp=s.tp.map((t,i)=>({i:i+1,left:d*(t-P),hit:d*(P-t)>=0}));
 const touch=toStop<=0?'sl':(tp.filter(x=>x.hit).pop()||{}).i?'tp'+tp.filter(x=>x.hit).pop().i:null;
 return {P,pts,pct:pts/s.e*100,R:R(pts/s.risk),toStop,toStopR:R(toStop/s.risk),toStopPct:toStop/P*100,tp:tp.map(x=>Object.assign(x,{leftR:R(x.left/s.risk),leftPct:x.left/P*100})),touch};}

/* ---------- מקורות מחיר ---------- */
function ltWsSync(need){Object.keys(LT.ws).forEach(api=>{const w=LT.ws[api],key=(need[api]||[]).sort().join(',');if(w.key!==key){try{w.sock.close();}catch(e){}delete LT.ws[api];}});
 Object.entries(need).forEach(([api,list])=>{if(!list.length||LT.ws[api])return;const key=list.sort().join(','),streams=list.map(x=>x.toLowerCase()+'@miniTicker').join('/');
  const url=(api==='fut'?'wss://fstream.binance.com/stream?streams=':'wss://data-stream.binance.vision/stream?streams=')+streams;let sock;
  try{sock=new WebSocket(url);}catch(e){return;}const w={key,sock,ok:false};LT.ws[api]=w;
  sock.onopen=()=>{w.ok=true;};sock.onclose=()=>{w.ok=false;if(LT.ws[api]===w)delete LT.ws[api];};sock.onerror=()=>{w.ok=false;};
  sock.onmessage=ev=>{try{const m=JSON.parse(ev.data),d=m.data||m,a=Object.keys(ASSET_PROFILES).find(k=>{const b=ltBn(k);return b&&b.api===api&&b.sym===d.s;});
   if(a&&+d.c>0)LT.px[a]={p:+d.c,t:+d.E||Date.now(),src:'Binance WebSocket',ws:true};}catch(e){}};});}
function ltWsStop(){Object.values(LT.ws).forEach(w=>{try{w.sock.close();}catch(e){}});Object.keys(LT.ws).forEach(k=>delete LT.ws[k]);}
async function ltPoll(asset){const b=ltBn(asset);
 if(b){try{const u=(b.api==='fut'?'https://fapi.binance.com/fapi/v1':'https://data-api.binance.vision/api/v3')+'/ticker/24hr?symbol='+b.sym,j=await hj(u);if(+j.lastPrice>0)return {p:+j.lastPrice,t:Date.now(),src:'Binance REST (כל 30 שניות)'};}catch(e){}}
 try{const t=await altTicker(asset);if(t&&t.p>0)return {p:t.p,t:t.t,src:t.lab+' (כל 30 שניות)'};}catch(e){}
 if(DD_ASSETS[asset]){try{const r=await ddBars(asset,false);const k=r&&r.bars[r.bars.length-1];if(k)return {p:k.c,t:k.t+DD_STEP,src:r.src+' · נר 5 דק׳ אחרון'};}catch(e){}}
 return null;}
/* נקרא מ-main.js כל 5 שניות (כשהלשונית פעילה) */
async function ltTick(){const open=ltOpen(),now=Date.now(),need={fut:[],spot:[]},assets=[...new Set(open.map(s=>s.asset))];
 assets.forEach(a=>{const b=ltBn(a);if(b&&!need[b.api].includes(b.sym))need[b.api].push(b.sym);});ltWsSync(need);
 await Promise.all(assets.map(async a=>{const x=LT.px[a];if(x&&x.ws&&now-x.t<LT_WS_FRESH)return;if(LT.poll[a]&&now-LT.poll[a]<LT_POLL)return;LT.poll[a]=now;
  const r=await ltPoll(a);if(r)LT.px[a]=r;}));
 ltTouches(open);if(currentSector==='signals')ltRender();}
/* נגיעה חיה ברמה: נרשמת פעם אחת ביומן, בלי לשנות את הסטטוס הרשמי */
function ltTouches(open){let ch=false;open.forEach(s=>{const x=LT.px[s.asset];if(!x)return;const m=ltMetrics(s,x.p);if(!m.touch)return;s.lt=s.lt||{};if(s.lt[m.touch])return;
  s.lt[m.touch]=x.t;(s.log=s.log||[]).push({t:x.t,from:s.st,to:'touch_'+m.touch,stage:s.stage,by:'מחיר חי, לפני סגירת נר · '+x.src});ch=true;});
 if(ch){try{localStorage.setItem(MD_KEY,JSON.stringify(appData));}catch(e){}idbSave();}}

/* ---------- תצוגה ---------- */
function ltAge(t){const s=Math.max(0,Math.round((Date.now()-t)/1e3));return s<120?s+' שניות':Math.round(s/60)+' דקות';}
function ltRow(s){const p=ASSET_PROFILES[s.asset]||{short:s.asset},x=LT.px[s.asset],eng=s.eng==='DD'?'שולחן יומי':'מנוע '+s.tf,rs=s.rs||[1.5,2.5,4];
 const head=`<div class="top"><b>${s.d>0?'🟢 לונג':'🔴 שורט'} ${esc(p.short||s.asset)} · <span class="badge b-pu">${eng}</span></b><span class="badge ${s.stage?'b-w':'b-md'}">${s.stage?'פתוח · הגיע ל-TP'+s.stage:'פתוח'}</span></div>`;
 if(!x)return `<div class="sig ${s.d<0?'short':''}">${head}<div class="muted small">מחיר: לא זמין כרגע מאף מקור.</div></div>`;
 const m=ltMetrics(s,x.p),c=v=>v>=0?'g':'r',sg=v=>(v>=0?'+':'')+v;
 return `<div class="sig ${s.d<0?'short':''}" onclick="openSig('${s.key}')">${head}
  <div class="small"><b>${fmtP(x.p)}</b> <span class="muted">· נתון בן ${ltAge(x.t)} · ${esc(x.src)}</span></div>
  <div class="kv"><div><span>רווח/הפסד</span><b class="${c(m.pts)}" dir="ltr">${sg(+m.pts.toPrecision(6))} נק׳ (${sg(m.pct.toFixed(2))}%)</b></div><div><span>R נוכחי</span><b class="${c(m.R)}" dir="ltr">${sg(m.R.toFixed(2))}R</b></div>
  <div><span>עד הסטופ ${fmtP(s.sl)}</span>${m.toStop>0?`${fmtP(m.toStop)} (${m.toStopPct.toFixed(2)}%)`:'<b class="r">⚠ המחיר מעבר לסטופ</b>'}</div>
  ${m.tp.map(t=>`<div><span>עד TP${t.i} (${rs[t.i-1]}R) ${fmtP(s.tp[t.i-1])}</span>${t.hit?'<b class="g">✓ הושג במחיר החי</b>':`${fmtP(t.left)} (${t.leftPct.toFixed(2)}%)`}</div>`).join('')}</div>
  ${m.touch?`<div class="small muted">נגיעה חיה ב-${m.touch==='sl'?'סטופ':m.touch.toUpperCase()}: הסטטוס הרשמי יתעדכן בסגירת הנר.</div>`:''}${s.eng!=='DD'&&s.stage?'<div class="small muted">המנוע הרב-אסטרטגי מחשב R בהנחה שהסטופ עובר לכניסה אחרי TP1 (כמו תמיד). כאן הסטופ המקורי מוצג ולא זז.</div>':''}</div>`;}
function ltRender(){const box=$('ltRoot');if(!box)return;const L=ltOpen(),show=LT.all?L:L.slice(0,LT.lim),wsOn=Object.values(LT.ws).some(w=>w.ok);
 box.innerHTML=`<div class="card"><div class="card-header"><h3><span class="live-dot"></span>עסקאות פתוחות · לייב</h3><span class="muted small">${L.length?L.length+' פתוחות · ':''}${wsOn?'WebSocket מחובר: עדכון כל 5 שניות':'בלי WebSocket: עדכון כל 30 שניות'}</span></div>
 ${L.length?`<div class="grid-auto">${show.map(ltRow).join('')}</div>${L.length>show.length?`<button class="mini-btn" style="margin-top:8px" onclick="LT.all=true;ltRender()">הצג הכל (${L.length})</button>`:''}`:'<p class="muted small">אין עסקאות פתוחות כרגע.</p>'}
 <p class="muted small" style="margin-top:6px">מידע בלבד. הסטופ לא זז אוטומטית. מקור ההחלטה על סטטוס: סגירת נר במנוע שיצר את האיתות.</p></div>`;}
