/* אפליקציה · אתחול. נטען אחרון: כל הטיימרים וההפעלה הראשונית נמצאים כאן, כדי שירוצו רק אחרי שכל הקבצים נטענו */
setInterval(()=>{if(currentSector==='home'&&!document.hidden)homeLoad();},20000);
buildNav();
decorateSectors();
setTimeout(()=>{if(currentSector==='home')renderHome();},1200);
/* ---------- רינדור כללי ואתחול ---------- */
function renderAll(){try{renderAssetPick('');}catch(e){}try{if(currentSector==='home')homePaint();secChips();}catch(e){}renderEvents();renderHot();renderAnalyses();renderChecklist();renderPublished();renderProtect();renderTrash();if(currentSector==='performance')renderPerf();if(currentSector==='lab'&&!document.activeElement.matches('select'))renderLab();if(currentSector==='analysis'){renderZones();renderWhy();renderScen();renderSmcChart();}if(currentSector==='achieve')renderAchieve();if(currentSector==='signals'&&SIG[currentAsset]&&SIG[currentAsset].tfs&&!SIG._busy&&!document.activeElement.matches('input,textarea'))renderSignalsUI();if(currentSector==='protect'&&!document.activeElement.matches('input'))setRiskInputs();}
function tick(){const c=$('clockChip');if(c)c.textContent='🕒 '+new Date().toLocaleTimeString('he-IL',{timeZone:'Asia/Jerusalem'})+' · ישראל';}
(async function init(){
 const par=new URLSearchParams(location.search);
 buildStatic();registerCustom();
 if(!appData.signals.length&&!appData.analyses.length&&!appData.published.length&&!appData.srLevels.length){const d=await idbLoad();if(d)appData=mergeDefaults(d);registerCustom();}
 await archMigrateV15(); /* גיבוי לארכיון לפני הסרת CEO (פעם אחת) */
 applyExps(); /* ניסויי סידור המסך לפי המתגים (כבויים = אין שינוי) */
 rollChecklist();renderDnaStatic();renderAll();renderSessBoard();setPubTab('live');tick();setInterval(tick,1000);
 tvWidget('tickerTape','ticker-tape',{symbols:[{proName:'OANDA:XAUUSD',title:'זהב'},{proName:'BINANCE:BTCUSDT',title:'BTC'},{proName:'BINANCE:ETHUSDT',title:'ETH'},{proName:'FOREXCOM:SPXUSD',title:'S&P 500'},{proName:'FOREXCOM:NSXUSD',title:'NAS100'},{proName:'OANDA:EURUSD',title:'EUR/USD'},{proName:'TVC:DXY',title:'DXY'}],showSymbolLogo:true,displayMode:'adaptive'},78);
 onShow('news');loadPulse();refreshAsset(true);
 if(appData.arena.room)arConnect();
 try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist();}catch(e){}
 setInterval(()=>{if(document.hidden)return;renderDnaLive();if(currentSector==='news'){renderSessBoard();}renderHot();renderEvents();if(currentSector==='routine')renderSessClock();if(currentSector==='analysis'){}},30000);
 setInterval(()=>{if(!document.hidden)refreshAsset(false);},90000);setInterval(()=>{if(!document.hidden)loadPulse();},300000);
 window.addEventListener('beforeunload',()=>{try{localStorage.setItem(MD_KEY,JSON.stringify(appData));}catch(e){}});
 window.addEventListener('resize',()=>{if(currentSector==='performance')drawEquityCurve();});
 initPWA();
 if(par.get('view'))showView(par.get('view'));
 if(par.get('room')&&!appData.arena.room){const b=document.querySelector('button[onclick*="\'arena\'"]');switchSector('arena',b);}
})();
setInterval(()=>{if(document.hidden)return;if($('lsCard')||$('lsSig')){try{renderLS();}catch(e){}}},15000);
setTimeout(skRefresh,6000);
setInterval(()=>{if(!document.hidden)skRefresh();},300000);
setInterval(()=>{if(!document.hidden)chgSave();},60000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)chgSave();});
setTimeout(()=>{if(!AG.d)hj('analyses.json?t='+Date.now()).then(d=>{AG.d=d;AG.t=Date.now();mbPaint();if(currentSector==='home')homePaint();}).catch(()=>{});},400);
/* ניהול עסקאות לייב: כל 5 שניות כשהלשונית פעילה (מחיר מ-WebSocket, או חלופה כל 30 שניות). בלשונית מוסתרת: סוגרים את הסוקטים */
setInterval(()=>{if(!document.hidden)ltTick();},5000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)ltWsStop();});
/* שיחה: כרטיסים נעוצים מתרעננים כל 15 שניות, רק כשלשונית השיחה בחדר הניתוחים פתוחה */
setInterval(()=>{if(!document.hidden&&currentSector==='agents'&&AG.view==='chat')chatPinTick();},15000);
/* השולחן היומי: רענון כל דקה כשסקטור האיתותים פתוח */
setInterval(()=>{if(currentSector==='signals'&&!document.hidden)ddRefresh(false);},60000);
/* ניסוי 2 (גילוי הדרגתי): הקשה על כותרת כרטיס פותחת/סוגרת, וכרטיס שנפתח נשאר פתוח גם אחרי רינדור מחדש */
document.addEventListener('click',exp2Click);
try{new MutationObserver(()=>{if(document.body.classList.contains('exp2'))exp2Restore();}).observe(document.querySelector('main')||document.body,{childList:true,subtree:true});}catch(e){}
