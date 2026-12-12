/* גרפים · שלוש מפות בזמן אמת: Bookmap, Liquidity, Liquidation (כולל הסברי המפות) */
/* ===== הסברי המפות ===== */
const MAPDOC={
book:`<h4>מה זה?</h4><p>Bookmap הוא "מפת חום" של ספר הפקודות לאורך זמן. הציר האנכי הוא מחיר, האופקי הוא זמן, והצבע מראה כמה פקודות לימיט עומדות בכל מחיר בכל רגע. הנקודות הן עסקאות שבוצעו בפועל.</p>
<h4>מה רואים?</h4><ul><li><b>צבעים חמים (צהוב/אדום):</b> נזילות עומדת גדולה, ה"קירות".</li><li><b>קו לבן:</b> מחיר האמצע (Mid).</li><li><b>נקודות ירוקות:</b> קנייה אגרסיבית (Market Buy). <b>אדומות:</b> מכירה אגרסיבית. גודל הנקודה = נפח.</li><li><b>אזור כהה:</b> אין עניין, המחיר יכול לנוע בו מהר.</li></ul>
<h4>איך משתמשים?</h4><ol><li><b>זיהוי קירות:</b> קיר שמחזיק לאורך זמן הוא תמיכה/התנגדות פוטנציאלית.</li><li><b>ספיגה (Absorption):</b> הרבה נקודות פוגעות ברמה והמחיר לא נשבר = הלימיט סופג. אפשרות להיפוך.</li><li><b>פריצה אמיתית:</b> קיר "נאכל" ונעלם עם נקודות גדולות, והמחיר ממשיך.</li><li><b>אזורי ריק:</b> המחיר נע מהר דרך אזורים ללא נזילות.</li><li><b>Spoofing:</b> קיר גדול שנעלם כשהמחיר מתקרב הוא כנראה לא אמיתי.</li></ol>
<h4>מלכודות</h4><ul><li>פקודות יכולות להתבטל בכל רגע. נזילות היא רמז ולא ערובה.</li><li>הנתונים כאן מ-Binance Futures בלבד, לא מכל השוק.</li><li>אל תסחור רק לפי המפה: חבר לגרף ולרמות.</li></ul>
<p class="muted small">המפה כאן נבנית בזמן אמת מספר הפקודות הציבורי של Binance (דגימה כל כ-2.5 שניות), בהשראת Bookmap. אינה זהה לרגישות של Bookmap המקצועי (שרואה כל שינוי).</p>`,
prof:`<h4>מה זה?</h4><p>Liquidity Heatmap כאן מציג את עומק הנזילות בכל רמת מחיר: כמה כסף עומד בקנייה (Bid) מתחת למחיר וכמה מוכרים (Ask) מעליו. מבט "חתך" על הספר.</p>
<h4>מה רואים?</h4><ul><li><b>עמודות ירוקות:</b> נזילות קנייה. <b>אדומות:</b> נזילות מכירה.</li><li><b>קו לבן:</b> ממוצע נזילות עומדת בדקות האחרונות (מסנן Spoofing).</li><li><b>קירות (Walls):</b> רמות חריגות מהממוצע.</li><li><b>Imbalance:</b> היחס בין סך ה-Bid לסך ה-Ask בטווח.</li></ul>
<h4>איך משתמשים?</h4><ol><li>קיר מתחת למחיר הוא תמיכה פוטנציאלית. מעליו: התנגדות.</li><li>Imbalance חיובי חזק מעיד על לחץ קנייה בספר, אבל בדוק אם הקירות עומדים לאורך זמן.</li><li>מחפשים רמות שבהן קיר + רמת טכנית (תמיכה/Fib) נפגשים (קונפלואנס).</li><li>המחיר נוטה "לטעום" את הקיר: חכה לתגובה (דחייה או נקיבה).</li></ol>
<h4>מלכודות</h4><ul><li>קיר גדול ויחיד עלול להיות Spoof. האמן לקירות שחוזרים בעמודים עוקבים.</li><li>בשוק ממונף, חלק גדול מהנזילות נמצא בבורסות אחרות.</li></ul>`,
liq:`<h4>מה זה?</h4><p>Liquidation Heatmap מעריכה באילו מחירים פוזיציות ממונפות ייסגרו בכוח (ליקווידציה). הרעיון: סוחרים נכנסים במינוף x10/x25/x50/x100, ולכל כניסה יש מחיר מחיקה מחושב. כשהרבה פוזיציות כאלה נערמות סביב מחיר, נוצר "אשכול".</p>
<h4>איך המפה הזו נבנית?</h4><p>זה <b>מודל הערכה</b> ולא נתון מדויק מהבורסה: לכל נר נלקח נפח הקנייה האגרסיבית (כניסות לונג) והמכירה (שורט), ולכל אחד מוקרנים מחירי ליקווידציה לפי מינופים נפוצים. קו נמשך עד שהמחיר נוגע בו (ואז הליקווידציה "נוצלה"). בנוסף מוצגות ליקווידציות <b>אמיתיות בזמן אמת</b> מ-Binance.</p>
<h4>מה רואים?</h4><ul><li><b>צהוב/בהיר:</b> אשכול צפוף. כהה: מעט.</li><li><b>מתחת למחיר:</b> ליקווידציות לונג. <b>מעליו:</b> שורט.</li><li><b>עיגולים בקצה:</b> ליקווידציות שהתרחשו (אדום = לונג נסגר, ירוק = שורט נסגר).</li></ul>
<h4>איך משתמשים?</h4><ol><li>אשכולות נוטים להיות "מגנט" למחיר לטווח קצר.</li><li>אחרי "ניקוי" האשכול, לעיתים יש היפוך או המשך חזק: חכה לאישור בגרף.</li><li>שלב עם Funding ו-OI: Funding קיצוני + אשכול קרוב = סיכון גבוה.</li><li>מקם סטופ לא בתוך אשכול נראה לעין, אלא מעבר לו.</li></ol>
<h4>מלכודות</h4><ul><li>מודל. לא כל אשכול נוגעים בו.</li><li>ליקווידציות אמיתיות יכולות להיות במינופים וברמות שונות מההנחות.</li><li>לנתון בורסתי מלא פתח את Coinglass (כפתור למעלה).</li></ul>`};
/* ===== MultiDesk Pro v5 | חלק 6: שלוש מפות בזמן אמת (Bookmap, Liquidity, Liquidation) ===== */
const MSYM=['BTCUSDT','ETHUSDT','SOLUSDT','XRPUSDT','BNBUSDT','DOGEUSDT','XAUUSDT','XAGUSDT'];
const MP={sym:'BTCUSDT',on:false,paused:false,zoom:1,H:[],bin:0,cover:0,avg:{},snap:null,acc:{bu:0,bq:0,su:0,sq:0},cvd:0,liqs:[],ws:null,wsOk:false,tD:null,tL:null,built:false,kl:null,lint:'1h',lq:null,lastOk:0,symUser:false,err:''};
const nice=x=>{if(!(x>0))return 1;const e=Math.pow(10,Math.floor(Math.log10(x))),m=x/e;return (m<1.5?1:m<3.5?2:m<7.5?5:10)*e;};
const fmtM=v=>v>=1e9?(v/1e9).toFixed(2)+'B':v>=1e6?(v/1e6).toFixed(2)+'M':v>=1e3?(v/1e3).toFixed(0)+'K':v.toFixed(0);
function ramp(stops,v){v=Math.max(0,Math.min(1,v));for(let i=1;i<stops.length;i++){if(v<=stops[i][0]){const a=stops[i-1],b=stops[i],t=(v-a[0])/(b[0]-a[0]||1);return [a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,a[3]+(b[3]-a[3])*t];}}const l=stops[stops.length-1];return [l[1],l[2],l[3]];}
const RBOOK=[[0,6,9,18],[.12,16,34,96],[.35,24,120,150],[.6,240,200,40],[.82,240,80,40],[1,255,245,235]],RLIQ=[[0,6,8,20],[.15,36,28,110],[.4,120,40,160],[.65,250,130,30],[.85,255,225,80],[1,255,255,230]];
function sizeCv(cv,h){const dpr=Math.min(2,window.devicePixelRatio||1),W=Math.max(300,cv.parentElement.clientWidth);cv.width=Math.round(W*dpr);cv.height=Math.round(h*dpr);cv.style.height=h+'px';const g=cv.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);return {g,W,H:h};}
const mapH=(id,d)=>document.fullscreenElement&&document.fullscreenElement.id===id?window.innerHeight:d;
function mapFull(id){const e=$(id);if(!e)return;if(document.fullscreenElement)document.exitFullscreen();else if(e.requestFullscreen)e.requestFullscreen();}
function img2canvas(w,h,data){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h);im.data.set(data);x.putImageData(im,0,0);return c;}
function axisLabels(g,W,H,lo,hi,AX,mid){g.fillStyle='rgba(5,8,15,.88)';g.fillRect(W-AX,0,AX,H);g.font='11px sans-serif';g.textAlign='left';g.fillStyle='#8c98a9';for(let k=0;k<=7;k++){const p=lo+(hi-lo)*k/7,y=H-(p-lo)/(hi-lo)*H;g.fillText(fmtP(p),W-AX+4,Math.max(11,Math.min(H-3,y+4)));}
 if(mid!=null){const y=H-(mid-lo)/(hi-lo)*H;g.fillStyle='#5b8def';g.fillRect(W-AX,y-8,AX,16);g.fillStyle='#000';g.font='bold 11px sans-serif';g.fillText(fmtP(mid),W-AX+4,y+4);}}
function hoverTip(cv,key){cv.onmousemove=e=>{const v=cv._v;if(!v)return;const r=cv.getBoundingClientRect(),y=e.clientY-r.top;cv.title=fmtP(v.lo+(1-y/r.height)*(v.hi-v.lo));};}
/* ===== בניית הממשק ===== */
function buildMaps(){const c=$('mapCard');if(!c||MP.built)return;MP.built=true;
 const blk=(id,title,sub,h,doc)=>`<div style="border-top:1px solid var(--border);padding-top:14px;margin-top:14px"><div class="card-header"><div><h4 class="ac">${title}</h4><div class="muted small">${sub}</div></div><button class="mini-btn" onclick="mapFull('mb${id}')">⛶ מסך מלא</button></div><div class="mapbox" id="mb${id}"><canvas id="cv${id}" height="${h}"></canvas></div><div class="kv" id="st${id}" style="margin-top:10px"></div><div class="legend" id="lg${id}"></div><details style="margin-top:8px"><summary>📖 מה זה, מה רואים ואיך משתמשים</summary><div class="doc">${doc}</div></details></div>`;
 c.innerHTML=`<div class="card-header"><div><h3><span class="live-dot"></span>שלוש מפות נזילות בזמן אמת</h3><div class="muted small" id="mapStatus">מתחבר…</div></div>
 <div class="tf-bar"><select id="mapSym" style="width:auto" onchange="mapSetSym(this.value)">${MSYM.map(s=>`<option>${s}</option>`).join('')}</select><button class="tf-btn" id="mapPause" onclick="mapTogglePause()">⏸ השהה</button><span class="small muted">זום:</span><input type="range" id="mapZoom" min="15" max="100" value="100" style="width:110px" oninput="MP.zoom=this.value/100;drawBook();drawProf()"></div></div>
 <div class="tf-bar"><a class="mini-btn" target="_blank" rel="noopener" href="https://www.coinglass.com/pro/futures/LiquidationHeatMap">↗ Coinglass: Liquidation Heatmap (מלא)</a><a class="mini-btn" target="_blank" rel="noopener" href="https://bookmap.com/">↗ Bookmap המקצועי</a><a class="mini-btn" target="_blank" rel="noopener" id="mapBinLink" href="https://www.binance.com/en/futures/BTCUSDT">↗ Binance Futures</a></div>
 ${blk('Book','1️⃣ Bookmap — מפת חום של ספר הפקודות לאורך זמן','ציר אופקי: זמן (ימינה = עכשיו) · אנכי: מחיר · צבע: נזילות עומדת · נקודות: עסקאות שבוצעו (ירוק קנייה, אדום מכירה)',460,MAPDOC.book)}
 ${blk('Prof','2️⃣ Liquidity Heatmap — עומק הנזילות בכל מחיר (קירות ואי-איזון)','עמודות ירוקות: קנייה (Bid) · אדומות: מכירה (Ask) · קו לבן: ממוצע דקות אחרונות · קו מקווקו: מחיר נוכחי',430,MAPDOC.prof)}
 ${blk('Liq','3️⃣ Liquidation Heatmap — היכן יימחקו פוזיציות ממונפות','מודל הערכה מנרות אמיתיים (x10/x25/x50/x100) + ליקווידציות אמיתיות חיות מ-Binance (עיגולים)',480,MAPDOC.liq)}`;
 $('lgBook').innerHTML='<span>🟦 נזילות נמוכה</span><span>🟨 גבוהה</span><span>🟥 קיר חזק</span><span>⚪ קו מחיר</span><span style="color:#3ecf8e">● קנייה אגרסיבית</span><span style="color:#f0616d">● מכירה אגרסיבית</span>';
 $('lgProf').innerHTML='<span style="color:#3ecf8e">■ Bid</span><span style="color:#f0616d">■ Ask</span><span>⚪ ממוצע עומד (מסנן Spoofing)</span><span>קווים דקים: נזילות מצטברת</span>';
 $('lgLiq').innerHTML='<span>🟪 דליל</span><span>🟧 צפוף</span><span>🟨 אשכול חזק</span><span style="color:#f0616d">● ליקווידציית Long אמיתית</span><span style="color:#3ecf8e">● ליקווידציית Short אמיתית</span>';
 ['Book','Prof','Liq'].forEach(k=>hoverTip($('cv'+k)));
 const lt=document.createElement('div');lt.className='tf-bar';lt.style.margin='10px 0 0';lt.id='liqTf';$('stLiq').parentElement.insertBefore(lt,$('stLiq'));renderLiqTf();
 window.addEventListener('resize',()=>{if(MP.on)mapDrawAll();});document.addEventListener('fullscreenchange',()=>setTimeout(mapDrawAll,120));}
function renderLiqTf(){const e=$('liqTf');if(e)e.innerHTML='<span class="small muted">טיים-פריים נרות המודל:</span>'+['15m','1h','4h'].map(k=>`<button class="tf-btn ${MP.lint===k?'active':''}" onclick="MP.lint='${k}';MP.kl=null;MP.lq=null;renderLiqTf();pollLiq()">${k}</button>`).join('');}
function mapSetSym(s){MP.sym=s;MP.symUser=true;mapReset();$('mapBinLink').href='https://www.binance.com/en/futures/'+s;mapConnect();pollDepth();pollLiq();}
function mapReset(){MP.H=[];MP.bin=0;MP.avg={};MP.snap=null;MP.liqs=[];MP.cvd=0;MP.kl=null;MP.lq=null;MP.acc={bu:0,bq:0,su:0,sq:0};MP.err='';}
function mapTogglePause(){MP.paused=!MP.paused;$('mapPause').textContent=MP.paused?'▶ המשך':'⏸ השהה';$('mapPause').classList.toggle('active',MP.paused);}
function mapStart(){buildMaps();const p=ASSET_PROFILES[currentAsset],want=MSYM.includes(p.bm)?p.bm:null;if(want&&!MP.symUser&&want!==MP.sym){MP.sym=want;mapReset();if(MP.on){mapConnect();pollDepth();pollLiq();}}
 if($('mapSym'))$('mapSym').value=MP.sym;if($('mapBinLink'))$('mapBinLink').href='https://www.binance.com/en/futures/'+MP.sym;
 if(MP.on)return;MP.on=true;mapConnect();pollDepth();pollLiq();MP.tD=setInterval(pollDepth,2500);MP.tL=setInterval(pollLiq,30000);}
function mapStop(){MP.on=false;clearInterval(MP.tD);clearInterval(MP.tL);if(MP.ws){try{MP.ws.onclose=null;MP.ws.close();}catch(e){}MP.ws=null;}MP.wsOk=false;}
function mapConnect(){if(MP.ws){try{MP.ws.onclose=null;MP.ws.close();}catch(e){}}const s=MP.sym.toLowerCase();let ws;try{ws=new WebSocket(`wss://fstream.binance.com/stream?streams=${s}@aggTrade/${s}@forceOrder`);}catch(e){MP.wsOk=false;return;}MP.ws=ws;
 ws.onopen=()=>{MP.wsOk=true;mapStatus();};
 ws.onmessage=ev=>{try{const j=JSON.parse(ev.data),d=j.data;if(!d||MP.paused)return;if(d.e==='aggTrade'){const p=+d.p,u=p*+d.q;if(d.m){MP.acc.su+=u;MP.acc.sq+=u*p;}else{MP.acc.bu+=u;MP.acc.bq+=u*p;}}else if(d.e==='forceOrder'){const o=d.o,p=+o.ap||+o.p;MP.liqs.push({t:o.T,p,usd:p*+o.q,long:o.S==='SELL'});if(MP.liqs.length>400)MP.liqs.shift();}}catch(e){}};
 ws.onclose=()=>{MP.wsOk=false;if(MP.on)setTimeout(()=>{if(MP.on)mapConnect();},3000);mapStatus();};ws.onerror=()=>{MP.wsOk=false;};}
function mapStatus(){const e=$('mapStatus');if(!e)return;const ago=MP.lastOk?Math.round((Date.now()-MP.lastOk)/1000):null;e.innerHTML=MP.err?`<span class="r">🔴 ${esc(MP.err)}</span>`:`<span class="g">🟢 ${MP.paused?'מושהה':'חי'}</span> · ${MP.sym} · Binance Futures · עדכון עומק לפני ${ago==null?'-':ago+' ש׳'} · זרם עסקאות וליקווידציות: ${MP.wsOk?'מחובר':'מנותק'} · טווח עומק: ±${MP.cover&&MP.snap?(MP.cover/MP.snap.mid*100).toFixed(2):'?'}%`;}
/* ===== עומק ===== */
async function pollDepth(){if(!MP.on||MP.paused||document.hidden)return;const s=MP.sym;let j=null;
 try{const r=await fetchT('https://fapi.binance.com/fapi/v1/depth?symbol='+s+'&limit=1000',6000);j=await r.json();}catch(e){}
 if(!j||!j.bids){try{const r=await fetchT('https://data-api.binance.vision/api/v3/depth?symbol='+s+'&limit=1000',6000);j=await r.json();}catch(e){}}
 if(s!==MP.sym)return;if(!j||!j.bids||!j.bids.length){MP.err='אין חיבור לנתוני עומק של Binance (ייתכן חסימת רשת או סמל לא נתמך)';mapStatus();return;}MP.err='';
 const bb=+j.bids[0][0],ba=+j.asks[0][0],mid=(bb+ba)/2;if(!MP.bin)MP.bin=nice(mid*0.00004);const bin=MP.bin,m=new Map();
 const add=(arr,side)=>{for(const [ps,qs] of arr){const p=+ps,i=Math.floor(p/bin),u=p*+qs;m.set(i,(m.get(i)||0)+u);}};add(j.bids,0);add(j.asks,1);
 const ids=new Int32Array(m.size),qs=new Float32Array(m.size);let k=0;m.forEach((v,i)=>{ids[k]=i;qs[k]=v;k++;});
 const a=MP.acc;MP.acc={bu:0,bq:0,su:0,sq:0};MP.cvd+=a.bu-a.su;
 const sn={t:Date.now(),mid,bb,ba,i:ids,q:qs,bu:a.bu,bp:a.bu?a.bq/a.bu:0,su:a.su,sp:a.su?a.sq/a.su:0};
 MP.cover=Math.min(mid-(+j.bids[j.bids.length-1][0]),(+j.asks[j.asks.length-1][0])-mid);
 const av={};m.forEach((v,i)=>{av[i]=(MP.avg[i]||v)*0.92+v*0.08;});for(const i in MP.avg){if(!(i in av)){const v=MP.avg[i]*0.92;if(v>1)av[i]=v;}}MP.avg=av;
 MP.snap=sn;MP.H.push(sn);if(MP.H.length>700)MP.H.shift();MP.lastOk=Date.now();mapStatus();drawBook();drawProf();}
function mapDrawAll(){drawBook();drawProf();drawLiq();}
/* ===== 1) Bookmap ===== */
function drawBook(){const cv=$('cvBook');if(!cv||!MP.on&&!MP.H.length)return;const {g,W,H}=sizeCv(cv,mapH('mbBook',460));g.fillStyle='#0d1219';g.fillRect(0,0,W,H);
 if(MP.H.length<3){g.fillStyle='#8c98a9';g.font='14px sans-serif';g.textAlign='center';g.fillText(MP.err||'אוסף נתוני עומק… המפה נבנית בזמן אמת (כ-2.5 שניות לעמודה).',W/2,H/2);return;}
 const AX=64,PW=W-AX,cw=3,maxC=Math.floor(PW/cw),sl=MP.H.slice(-maxC),cols=sl.length,last=sl[cols-1],bin=MP.bin;
 let R=Math.max(MP.cover*MP.zoom,bin*20);const lo=last.mid-R,hi=last.mid+R,rows=Math.max(40,Math.min(240,Math.round(2*R/bin))),rh=(hi-lo)/rows;
 const V=new Float32Array(cols*rows),samp=[];
 for(let k=0;k<cols;k++){const s=sl[k];for(let j=0;j<s.i.length;j++){const pc=(s.i[j]+.5)*bin,r=Math.floor((pc-lo)/rh);if(r<0||r>=rows)continue;V[(rows-1-r)*cols+k]+=s.q[j];}}
 for(let x=0;x<V.length;x+=Math.max(1,Math.floor(V.length/4000)))if(V[x]>0)samp.push(V[x]);samp.sort((a,b)=>a-b);const q95=samp.length?samp[Math.floor(samp.length*0.95)]:1,px=new Uint8ClampedArray(cols*rows*4);
 for(let x=0;x<V.length;x++){const v=Math.sqrt(Math.min(1.35,V[x]/q95)/1.35),c=ramp(RBOOK,v);px[x*4]=c[0];px[x*4+1]=c[1];px[x*4+2]=c[2];px[x*4+3]=255;}
 g.imageSmoothingEnabled=false;const x0=PW-cols*cw;g.drawImage(img2canvas(cols,rows,px),0,0,cols,rows,x0,0,cols*cw,H);
 const Y=p=>H-(p-lo)/(hi-lo)*H,X=k=>x0+k*cw+cw/2;
 g.setLineDash([4,4]);const walls=[];const sn=last,bw=[],aw=[];for(let j=0;j<sn.i.length;j++){const pc=(sn.i[j]+.5)*bin;(pc<sn.mid?bw:aw).push([pc,sn.q[j]]);}bw.sort((a,b)=>b[1]-a[1]);aw.sort((a,b)=>b[1]-a[1]);
 [...bw.slice(0,2),...aw.slice(0,2)].forEach(([p,u])=>{if(p<lo||p>hi)return;g.strokeStyle='rgba(255,255,255,.35)';g.beginPath();g.moveTo(x0,Y(p));g.lineTo(PW,Y(p));g.stroke();g.fillStyle='#fff';g.font='10px sans-serif';g.textAlign='left';g.fillText('🧱 $'+fmtM(u),x0+4,Y(p)-3);});g.setLineDash([]);
 const avgT=sl.reduce((a,s)=>a+s.bu+s.su,0)/Math.max(1,sl.filter(s=>s.bu+s.su>0).length*2)||1;
 sl.forEach((s,k)=>{[[s.bu,s.bp,'rgba(62,207,142,.8)'],[s.su,s.sp,'rgba(240,97,109,.8)']].forEach(([u,p,col])=>{if(!u||p<lo||p>hi)return;g.fillStyle=col;g.beginPath();g.arc(X(k),Y(p),1.3+Math.min(8,Math.sqrt(u/avgT)*1.7),0,6.283);g.fill();});});
 g.strokeStyle='#fff';g.lineWidth=1.4;g.beginPath();sl.forEach((s,k)=>{const y=Y(s.mid);k?g.lineTo(X(k),y):g.moveTo(X(k),y);});g.stroke();g.lineWidth=1;
 axisLabels(g,W,H,lo,hi,AX,last.mid);g.fillStyle='#8c98a9';g.font='10px sans-serif';g.textAlign='left';g.fillText('◀ לפני '+dur((cols-1)*2500)+'  ·  עכשיו ▶',4,H-5);cv._v={lo,hi};
 let bs=0,as=0;for(let j=0;j<sn.i.length;j++){const pc=(sn.i[j]+.5)*bin;if(pc<lo||pc>hi)continue;pc<sn.mid?bs+=sn.q[j]:as+=sn.q[j];}const im=(bs-as)/(bs+as||1),tb=bw[0],ta=aw[0],sess=sl.reduce((a,s)=>a+s.bu-s.su,0);
 $('stBook').innerHTML=`<div><span>מחיר אמצע</span>${fmtP(last.mid)}</div><div><span>Spread</span>${((last.ba-last.bb)/last.mid*1e4).toFixed(2)} bps</div><div><span>נזילות Bid בטווח</span><b class="g">$${fmtM(bs)}</b></div><div><span>נזילות Ask בטווח</span><b class="r">$${fmtM(as)}</b></div><div><span>Imbalance</span><b class="${im>0?'g':'r'}">${im>=0?'+':''}${(im*100).toFixed(0)}%</b></div><div><span>קיר Bid גדול</span>${tb?fmtP(tb[0])+' · $'+fmtM(tb[1]):'-'}</div><div><span>קיר Ask גדול</span>${ta?fmtP(ta[0])+' · $'+fmtM(ta[1]):'-'}</div><div><span>Delta עסקאות בחלון</span><b class="${sess>=0?'g':'r'}">${sess>=0?'+':'-'}$${fmtM(Math.abs(sess))}</b></div>`;}
/* ===== 2) Liquidity ===== */
function drawProf(){const cv=$('cvProf');if(!cv||!MP.snap)return;const {g,W,H}=sizeCv(cv,mapH('mbProf',430)),sn=MP.snap,bin=MP.bin;g.fillStyle='#0d1219';g.fillRect(0,0,W,H);
 const AX=64,PW=W-AX;let R=Math.max(MP.cover*MP.zoom,bin*20);const lo=sn.mid-R,hi=sn.mid+R,rows=Math.max(40,Math.min(200,Math.round(2*R/bin))),rh=(hi-lo)/rows,B=new Float32Array(rows),A=new Float32Array(rows),G=new Float32Array(rows);
 for(let j=0;j<sn.i.length;j++){const pc=(sn.i[j]+.5)*bin,r=Math.floor((pc-lo)/rh);if(r<0||r>=rows)continue;pc<sn.mid?B[r]+=sn.q[j]:A[r]+=sn.q[j];}
 for(const i in MP.avg){const r=Math.floor(((+i+.5)*bin-lo)/rh);if(r>=0&&r<rows)G[r]+=MP.avg[i];}
 const all=[...B,...A].filter(v=>v>0).sort((a,b)=>a-b),mx=(all[Math.floor(all.length*.985)]||1)*1.1,Y=r=>H-(r+.5)/rows*H,bh=Math.max(1,H/rows-.5),L=PW-4;
 for(let r=0;r<rows;r++){const v=B[r]||A[r],w=Math.min(1,v/mx)*L;if(!v)continue;g.fillStyle=B[r]?'rgba(62,207,142,.85)':'rgba(240,97,109,.85)';g.fillRect(L-w,Y(r)-bh/2,w,bh);}
 g.strokeStyle='#fff';g.lineWidth=1.3;g.beginPath();let st=false;for(let r=0;r<rows;r++){if(!G[r])continue;const x=L-Math.min(1,G[r]/mx)*L;st?g.lineTo(x,Y(r)):g.moveTo(x,Y(r));st=true;}g.stroke();g.lineWidth=1;
 const mr=(sn.mid-lo)/rh,cb=[],ca=[];let sb=0,sa=0;for(let r=Math.floor(mr)-1;r>=0;r--){sb+=B[r];cb.push([r,sb]);}for(let r=Math.floor(mr)+1;r<rows;r++){sa+=A[r];ca.push([r,sa]);}const cm=Math.max(sb,sa,1);
 [[cb,'rgba(62,207,142,.55)'],[ca,'rgba(240,97,109,.55)']].forEach(([c,col])=>{g.strokeStyle=col;g.beginPath();c.forEach(([r,s],k)=>{const x=L-s/cm*L*.9;k?g.lineTo(x,Y(r)):g.moveTo(x,Y(r));});g.stroke();});
 const vals=[...B,...A].filter(v=>v>0),mean=vals.reduce((a,b)=>a+b,0)/(vals.length||1),sd=Math.sqrt(vals.reduce((a,b)=>a+(b-mean)*(b-mean),0)/(vals.length||1)),thr=mean+2.5*sd,wl=[];
 for(let r=0;r<rows;r++){const v=B[r]||A[r];if(v>thr&&v>(G[r]||0)*1.3+1)wl.push({r,v,bid:!!B[r],p:lo+(r+.5)*rh});}
 const topB=wl.filter(w=>w.bid).sort((a,b)=>b.v-a.v).slice(0,3),topA=wl.filter(w=>!w.bid).sort((a,b)=>b.v-a.v).slice(0,3);g.font='11px sans-serif';g.textAlign='left';
 [...topB,...topA].forEach(w=>{const x=L-Math.min(1,w.v/mx)*L;g.fillStyle='#fff';g.fillText(`🧱 $${fmtM(w.v)} · ×${(w.v/(mean||1)).toFixed(1)}`,Math.max(4,x+6),Y(w.r)+4);});
 g.setLineDash([5,4]);g.strokeStyle='#5b8def';g.beginPath();g.moveTo(0,Y(mr-.5));g.lineTo(PW,Y(mr-.5));g.stroke();g.setLineDash([]);axisLabels(g,W,H,lo,hi,AX,sn.mid);cv._v={lo,hi};
 const bt=B.reduce((a,b)=>a+b,0),at=A.reduce((a,b)=>a+b,0),im=(bt-at)/(bt+at||1),dist=w=>((w.p/sn.mid-1)*100).toFixed(2)+'%';
 $('stProf').innerHTML=`<div><span>סה״כ Bid בטווח</span><b class="g">$${fmtM(bt)}</b></div><div><span>סה״כ Ask בטווח</span><b class="r">$${fmtM(at)}</b></div><div><span>Imbalance (Bid-Ask)</span><b class="${im>0?'g':'r'}">${im>=0?'+':''}${(im*100).toFixed(0)}%</b></div><div><span>קיר Bid ראשי</span>${topB[0]?fmtP(topB[0].p)+' ('+dist(topB[0])+') · $'+fmtM(topB[0].v):'אין חריג'}</div><div><span>קיר Ask ראשי</span>${topA[0]?fmtP(topA[0].p)+' (+'+dist(topA[0])+') · $'+fmtM(topA[0].v):'אין חריג'}</div><div><span>קירות חריגים</span>${wl.length}</div><div><span>קריאה</span>${im>0.15?'לחץ קנייה בספר':im<-0.15?'לחץ מכירה בספר':'ספר מאוזן'}</div>`;}
/* ===== 3) Liquidation ===== */
async function pollLiq(){if(!MP.on||document.hidden)return;const s=MP.sym,iv=MP.lint;let j=null;try{const r=await fetchT(`https://fapi.binance.com/fapi/v1/klines?symbol=${s}&interval=${iv}&limit=1000`,12000);j=await r.json();}catch(e){}
 if(s!==MP.sym||iv!==MP.lint)return;if(!Array.isArray(j)||j.length<50){MP.lq={err:'לא ניתן לטעון נרות לחישוב מפת הליקווידציה.'};drawLiq();return;}
 MP.kl=j.map(k=>({t:k[0],o:+k[1],h:+k[2],l:+k[3],c:+k[4],v:+k[5],tb:+k[9]}));computeLiq();drawLiq();}
const LEV=[[10,.34],[25,.30],[50,.22],[100,.14]],MMR=0.005,IVMS={'15m':9e5,'1h':36e5,'4h':144e5};
/* מודל הליקווידציה כפונקציה (גם שיחה בחדר הניתוחים משתמשת בו). iv = '15m'/'1h'/'4h' */
function computeLiq(){const K=MP.kl;if(!K)return;MP.lq=liqModel(K,MP.lint);}
function liqModel(K,iv){const n=K.length,win=Math.min(n,520),st=n-win;let lo=1e18,hi=-1e18;for(let i=st;i<n;i++){lo=Math.min(lo,K[i].l);hi=Math.max(hi,K[i].h);}const pad=(hi-lo)*.06;lo-=pad;hi+=pad;const rows=210,rh=(hi-lo)/rows,G=new Float32Array(win*rows);
 for(let i=0;i<n;i++){const P=K[i].c,ub=K[i].tb*P,us=Math.max(0,K[i].v-K[i].tb)*P;for(const [L,w] of LEV){
  const lp=P*(1-1/L+MMR),sp=P*(1+1/L-MMR);
  if(lp>=lo&&lp<hi){let e=n-1;for(let j=i+1;j<n;j++)if(K[j].l<=lp){e=j;break;}const r=Math.floor((lp-lo)/rh),v=ub*w;for(let c=Math.max(i,st);c<=e;c++)G[r*win+(c-st)]+=v;}
  if(sp>=lo&&sp<hi){let e=n-1;for(let j=i+1;j<n;j++)if(K[j].h>=sp){e=j;break;}const r=Math.floor((sp-lo)/rh),v=us*w;for(let c=Math.max(i,st);c<=e;c++)G[r*win+(c-st)]+=v;}}}
 const hist=new Float32Array(rows);for(let r=0;r<rows;r++)hist[r]=G[r*win+win-1];const price=K[n-1].c,pr=Math.floor((price-lo)/rh);
 const mk=(from,to,step)=>{const o=[];for(let r=from;r!==to;r+=step){if(hist[r]>0&&Math.abs(lo+(r+.5)*rh-price)<=price*0.15)o.push({r,v:hist[r]});}return o;};
 const grp=a=>{const used=new Set(),o=[];a.sort((x,y)=>y.v-x.v).forEach(c=>{if(used.has(c.r))return;let s=0;for(let d=-3;d<=3;d++){const q=a.find(z=>z.r===c.r+d);if(q&&!used.has(q.r)){s+=q.v;used.add(q.r);}}o.push({p:lo+(c.r+.5)*rh,v:s});});return o.sort((x,y)=>y.v-x.v);};
 return {win,st,lo,hi,rows,rh,G,hist,price,iv:IVMS[iv],cl:{up:grp(mk(pr+1,rows,1)).slice(0,3),dn:grp(mk(pr-1,-1,-1)).slice(0,3)}};}
function drawLiq(){const cv=$('cvLiq');if(!cv)return;const {g,W,H}=sizeCv(cv,mapH('mbLiq',480));g.fillStyle='#0d1219';g.fillRect(0,0,W,H);const q=MP.lq;
 if(!q||q.err){g.fillStyle='#8c98a9';g.font='14px sans-serif';g.textAlign='center';g.fillText(q&&q.err?q.err:'מחשב מודל ליקווידציות מ-1000 נרות…',W/2,H/2);return;}
 const AX=96,PW=W-AX,{win,lo,hi,rows,rh,G,hist}=q,K=MP.kl,n=K.length,samp=[];for(let x=0;x<G.length;x+=Math.max(1,Math.floor(G.length/5000)))if(G[x]>0)samp.push(G[x]);samp.sort((a,b)=>a-b);const p97=samp.length?samp[Math.floor(samp.length*.97)]:1,px=new Uint8ClampedArray(win*rows*4);
 for(let r=0;r<rows;r++)for(let c=0;c<win;c++){const v=G[r*win+c],o=((rows-1-r)*win+c)*4,col=v>0?ramp(RLIQ,Math.pow(Math.min(1,v/p97),.55)):[6,8,20];px[o]=col[0];px[o+1]=col[1];px[o+2]=col[2];px[o+3]=255;}
 g.imageSmoothingEnabled=false;g.drawImage(img2canvas(win,rows,px),0,0,win,rows,0,0,PW,H);const Y=p=>H-(p-lo)/(hi-lo)*H,cwid=PW/win;
 g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=1.2;g.beginPath();for(let c=0;c<win;c++){const k=K[n-win+c],x=c*cwid+cwid/2;c?g.lineTo(x,Y(k.c)):g.moveTo(x,Y(k.c));}g.stroke();g.lineWidth=1;
 const hm=Math.max(...hist,1),pr=q.price;for(let r=0;r<rows;r++){const v=hist[r];if(!v)continue;const p=lo+(r+.5)*rh,w=Math.min(1,v/hm)*(AX-14);g.fillStyle=p<pr?'rgba(240,97,109,.85)':'rgba(62,207,142,.85)';g.fillRect(PW+2,Y(p)-1,w,Math.max(1.5,H/rows-.5));}
 g.fillStyle='rgba(5,8,15,.0)';const lt=K[n-1].t;MP.liqs.forEach(l=>{if(l.p<lo||l.p>hi)return;const back=Math.max(0,Math.floor((lt-l.t)/q.iv)),c=win-1-back;if(c<0)return;g.fillStyle=l.long?'rgba(240,97,109,.9)':'rgba(62,207,142,.9)';g.strokeStyle='#fff';g.beginPath();g.arc(c*cwid+cwid/2,Y(l.p),2.5+Math.min(8,Math.sqrt(l.usd/20000)),0,6.283);g.fill();g.stroke();});
 g.setLineDash([5,4]);g.strokeStyle='#5b8def';g.beginPath();g.moveTo(0,Y(pr));g.lineTo(PW,Y(pr));g.stroke();g.setLineDash([]);
 g.fillStyle='rgba(5,8,15,.85)';g.fillRect(PW,0,2,H);g.font='11px sans-serif';g.textAlign='left';g.fillStyle='#8c98a9';for(let k=0;k<=7;k++){const p=lo+(hi-lo)*k/7;g.fillText(fmtP(p),PW+AX-60,Math.max(11,Math.min(H-3,Y(p)+4)));}
 g.fillStyle='#5b8def';g.fillRect(PW+AX-62,Y(pr)-8,60,16);g.fillStyle='#000';g.font='bold 11px sans-serif';g.fillText(fmtP(pr),PW+AX-60,Y(pr)+4);g.fillStyle='#8c98a9';g.font='10px sans-serif';g.fillText('◀ '+win+' נרות '+MP.lint+' · עכשיו ▶',4,H-5);cv._v={lo,hi};
 const L=MP.liqs,lL=L.filter(x=>x.long).reduce((a,b)=>a+b.usd,0),sL=L.filter(x=>!x.long).reduce((a,b)=>a+b.usd,0),u=q.cl.up[0],d=q.cl.dn[0];
 $('stLiq').innerHTML=`<div><span>מחיר</span>${fmtP(pr)}</div><div><span>אשכול Short מעל (מודל)</span>${u?'<b class="g">'+fmtP(u.p)+'</b> · +'+((u.p/pr-1)*100).toFixed(2)+'% · $'+fmtM(u.v):'-'}</div><div><span>אשכול Long מתחת (מודל)</span>${d?'<b class="r">'+fmtP(d.p)+'</b> · '+((d.p/pr-1)*100).toFixed(2)+'% · $'+fmtM(d.v):'-'}</div><div><span>אשכולות נוספים מעל</span>${q.cl.up.slice(1).map(c=>fmtP(c.p)).join(' · ')||'-'}</div><div><span>אשכולות נוספים מתחת</span>${q.cl.dn.slice(1).map(c=>fmtP(c.p)).join(' · ')||'-'}</div><div><span>ליקווידציות Long אמיתיות (מאז הפתיחה)</span><b class="r">$${fmtM(lL)}</b></div><div><span>ליקווידציות Short אמיתיות (מאז הפתיחה)</span><b class="g">$${fmtM(sL)}</b></div>`;}
