/* אפליקציה · התקנה כאפליקציה (PWA) */
/* ===== התקנה כאפליקציה (PWA) ===== */
let deferredInstall=null;
function initPWA(){try{
 if(typeof navigator==='undefined'||typeof window==='undefined'||!window.addEventListener)return;
 if(navigator.serviceWorker&&/^https?:$/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstall=e;showInstallBar();});
 const standalone=(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone;
 const ios=/iphone|ipad|ipod/i.test(navigator.userAgent||'');
 if(!standalone&&ios)showInstallBar(true);}catch(e){}}
function showInstallBar(ios){let dis=false;try{dis=localStorage.getItem('mdInstallDismissed')==='1';}catch(e){}if(dis||$('installBar'))return;
 const d=document.createElement('div');d.id='installBar';d.className='install-bar';
 d.innerHTML=(ios?'📲 להתקנה כאפליקציה: לחץ על כפתור השיתוף <b>⬆︎</b> בדפדפן ואז <b>"הוסף למסך הבית"</b>':'📲 אפשר להתקין את המערכת כאפליקציה <button class="mini-btn" onclick="doInstall()">התקן</button>')+' <button class="mini-btn" onclick="try{localStorage.setItem(\'mdInstallDismissed\',\'1\')}catch(e){}this.parentNode.remove()">✕</button>';
 const mn=document.querySelector('.main');if(mn)mn.insertBefore(d,mn.firstChild);}
function doInstall(){if(deferredInstall){deferredInstall.prompt();deferredInstall=null;const b=$('installBar');if(b)b.remove();}}
