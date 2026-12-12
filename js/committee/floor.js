/* ועדה · הזירה (פיילוט): עולם חי שבו 6 סוכני הוועדה מסתובבים בין תחנות. הקובץ הזה = לוגיקת העולם והממשק.
   הציור עצמו נמצא ב-floor-theme.js (ערכות עיצוב), ומנוע ההבחנות ב-floor-engine.js. בלי ספריות, Canvas2D.
   העדפות: appData.floor.cfg. כיבוי הניסוי מסתיר את הלשונית ולא מוחק נתונים. */
const FL_W={L:26,D:7,H:5,U:34};
FL_W.Y0=5.3*FL_W.U+10;FL_W.SW=FL_W.L*FL_W.U+FL_W.D*FL_W.U*.5+4;FL_W.SH=FL_W.Y0+FL_W.D*FL_W.U*.42+FL_W.U*.6;
/* התחנות (סדר מימין לשמאל, כמו קריאה בעברית) והסוכן שאחראי על כל אחת */
const FL_ST=[
 {id:'news',n:'שולחן חדשות',kind:'news',x:22.6,y:1.1,ag:'news',d:'אירועי מאקרו קרובים, Funding ו-Open Interest.'},
 {id:'chart',n:'שולחן גרף',kind:'chart',x:18.4,y:1.1,ag:'scan',d:'רמות, ממוצעים נעים (EMA50/200), מרחק במונחי ATR.'},
 {id:'timing',n:'לוח תזמון',kind:'board',x:14.1,y:1.1,ag:'time',d:'סשנים פתוחים, טריגרים ושינויי פסק בוועדה.'},
 {id:'exits',n:'שולחן שרטוט יציאות',kind:'draft',x:9.9,y:1.1,ag:'exit',d:'יעדים (TP1/TP2/TP3) וסטופ של פוזיציות פתוחות.'},
 {id:'tm',n:'מכונת זמן',kind:'machine',x:5.7,y:1.1,ag:'tm',d:'מקרים היסטוריים אמיתיים, חידת ניחוש ובריאות מקורות.'},
 {id:'risk',n:'כספת סיכונים',kind:'vault',x:1.3,y:1.0,ag:'risk',d:'ATR, משטר תנודתיות, חשיפה ועסקאות שנחסמו בשער.'}];
/* הסוכנים: שם, תפקיד ובית. הצורה והצבע שייכים לעיצוב (FLT_CAST) */
const FL_AGD=[
 {id:'news',n:'כתב החדשות',role:'עוקב אחרי לוח האירועים ונתוני הנגזרות.'},
 {id:'scan',n:'סורק הגרפים',role:'מודד מרחק מרמות ומממוצעים במונחי ATR.'},
 {id:'time',n:'איש התזמון',role:'יודע איזה סשן פתוח ומתי פסק הוועדה השתנה.'},
 {id:'exit',n:'מתכנן היציאות',role:'עוקב אחרי R (רווח/הפסד ביחידות סיכון) של פוזיציות פתוחות.'},
 {id:'tm',n:'מכונאי הזמן',role:'מחפש מקרים דומים בהיסטוריה ובודק שמקורות הנתונים חיים.'},
 {id:'risk',n:'מנהל הסיכונים',role:'בודק תנודתיות, עלות וחשיפה, ושואל "מה אם זה ייכשל".'}];
const FL={a:null,raf:0,last:0,t0:0,cv:null,cx:null,cam:{x:null,y:0,z:1,tx:null,ty:0,tz:1},ag:[],sel:null,drag:null,W:null,panel:''};
function flCfg(){const F=appData.floor||(appData.floor={});F.cfg=Object.assign({mode:'normal',save:0,theme:'clean',budget:3},F.cfg||{});return F.cfg;}
function flTheme(){return FLT[flCfg().theme]||FLT.clean;}
const flRM=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}};
const flStatic=()=>!!flCfg().save||flRM();
/* ---------- הדמויות: מצב ותנועה ---------- */
function flHomeSpot(st,i){return [st.x+1.4+((i||0)%2?.5:-.3),st.y+2.75];}
function flAgInit(){if(FL.ag.length)return;FL.ag=FL_AGD.map((d,i)=>{const st=FL_ST.find(s=>s.ag===d.id),h=flHomeSpot(st,i);
 return Object.assign({},d,{x:h[0],y:h[1],tx:h[0],ty:h[1],walk:false,ph:0,face:i%2?1:-1,look:0,point:null,alert:0,until:0,at:st.id,goal:null});});}
/* בחירת יעד: אם יש סיבה מהנתונים (flAgWant מהמנוע), אליה. אחרת סיור רגוע בין תחנות */
function flPlan(ag,now){const want=typeof flAgWant==='function'?flAgWant(ag):null;let st;
 if(want){st=FL_ST.find(s=>s.id===want.st);ag.alert=want.alert?1:0;ag.why=want.why||'';}
 else{ag.alert=0;ag.why='';const r=Math.random();st=r<.55?FL_ST.find(s=>s.ag===ag.id):FL_ST[Math.floor(Math.random()*FL_ST.length)];}
 const i=FL_AGD.findIndex(d=>d.id===ag.id),h=flHomeSpot(st,i);ag.goal=st.id;
 if(Math.random()<.35&&!want){ag.tx=2+Math.random()*(FL_W.L-4);ag.ty=3.6+Math.random()*2.6;ag.goal=null;}else{ag.tx=h[0];ag.ty=h[1]+(Math.random()-.5)*.4;}
 ag.walk=Math.hypot(ag.tx-ag.x,ag.ty-ag.y)>.05;ag.point=null;ag.until=now+(want?6+Math.random()*4:3+Math.random()*5);}
function flStep(dt,now){FL.ag.forEach(ag=>{
 if(ag.pop)return; /* דמות שקפצה עם הבחנה נשארת במקומה עד שהבועה נסגרת */
 if(ag.walk){const dx=ag.tx-ag.x,dy=ag.ty-ag.y,l=Math.hypot(dx,dy),v=1.8*dt;if(Math.abs(dx)>.02)ag.face=dx>0?1:-1;ag.ph+=dt;
  if(l<=v){ag.x=ag.tx;ag.y=ag.ty;ag.walk=false;ag.at=ag.goal;const st=FL_ST.find(s=>s.id===ag.goal);if(st&&Math.random()<.7){ag.point=[st.x+1.4,st.y+.4,1.6];ag.face=st.x+1.4>ag.x?1:-1;}ag.look=0;}
  else{ag.x+=dx/l*v;ag.y+=dy/l*v;}}
 else{ag.look=Math.sin(now*.7+ag.x)*1.2;if(now>ag.until)flPlan(ag,now);}});}
/* ---------- תצוגה ומצלמה ---------- */
function flView(t){const U=FL_W.U;return {s:U,t,p:(x,y,z)=>[x*U+y*U*.5,FL_W.Y0+y*U*.42-(z||0)*U]};}
function flScale(){return FL.k||1;}
function flCamClamp(c){const k=flScale()*c.z,vw=FL.cv.clientWidth/k,vh=FL.cv.clientHeight/k;c.x=Math.max(-20,Math.min(FL_W.SW-vw+20,c.x));c.y=Math.max(0,Math.min(FL_W.SH-vh,c.y));}
function flFocus(x,y,z){const V=flView(0),s=V.p(x,y,z||1),c=FL.cam;c.tz=1.75;const k=flScale()*c.tz;c.tx=s[0]-FL.cv.clientWidth/k/2;c.ty=s[1]-FL.cv.clientHeight/k/2;flKick();}
function flUnfocus(){const c=FL.cam;c.tz=1;c.ty=0;c.tx=c.x;FL.sel=null;FL.panel='';flSide();flKick();}
/* מצב העולם לציור: מה העיצוב צריך לדעת. הנתונים עצמם מגיעים מהמנוע (flWorldData), בשלב 1 העולם בלי נתונים */
function flWorld(){const bd=FL_ST.find(s=>s.kind==='board'),W={L:FL_W.L,D:FL_W.D,H:FL_W.H,sel:FL.sel,sky:null,wx:null,wins:[],tide:null,clock:{x:bd.x+1.3,lab:''}};
 /* חלון לכל נכס, מימין לשמאל, בשני קטעי הקיר שמשני צדי לוח התזמון */
 const keys=Object.keys(ASSET_PROFILES),seg=[[bd.x+2.9,FL_W.L-.1,3],[1.05,bd.x-.2,keys.length-3]];let i=0;
 seg.forEach(([a,b,n])=>{const g=(b-a)/n;for(let j=n-1;j>=0;j--){const k=keys[i++];if(k)W.wins.push({a:k,x:a+g*j+(g-1.9)/2,lab:ASSET_PROFILES[k].short,lit:false});}});
 W.tide={x:.3,lvl:null,lab:'Funding'};
 if(typeof flWorldData==='function')try{flWorldData(W);}catch(e){}
 return W;}
function flDraw(now){const cv=FL.cv,c=FL.cx;if(!cv||!c)return;const dpr=Math.min(2,window.devicePixelRatio||1),k=flScale(),cm=FL.cam,T=flTheme(),V=flView(now);
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);c.setTransform(dpr*k*cm.z,0,0,dpr*k*cm.z,-cm.x*dpr*k*cm.z,-cm.y*dpr*k*cm.z);
 const W=FL.W=flWorld();T.room(c,V,W);
 const items=FL_ST.map(s=>({y:s.y+1.4,f:()=>T.station(c,V,Object.assign({},s,FL.stx&&FL.stx[s.id]||{}),W)})).concat(FL.ag.map(a=>({y:a.y,f:()=>T.agent(c,V,a,W)})));
 items.sort((p,q)=>p.y-q.y).forEach(o=>o.f());}
/* ---------- לולאה: 30 פריימים בשנייה, עוצרת כשהמסך מוסתר או כשהלשונית סגורה ---------- */
function flAlive(){return FL.cv&&FL.cv.isConnected&&!document.hidden;}
function flLoop(ts){FL.raf=0;if(!flAlive())return;const now=ts/1000;if(ts-FL.last<32){FL.raf=requestAnimationFrame(flLoop);return;}
 const dt=Math.min(.1,FL.last?(ts-FL.last)/1000:0);FL.last=ts;
 const c=FL.cam;if(c.tx!=null){c.x+=(c.tx-c.x)*.15;c.y+=(c.ty-c.y)*.15;c.z+=(c.tz-c.z)*.15;flCamClamp(c);}
 if(!flStatic())flStep(dt,now);flDraw(now);
 if(!flStatic()||Math.abs(c.tz-c.z)>.002||(c.tx!=null&&Math.abs(c.tx-c.x)>.5))FL.raf=requestAnimationFrame(flLoop);}
function flKick(){if(!FL.raf&&flAlive())FL.raf=requestAnimationFrame(flLoop);}
function flWake(){if(AG.view==='floor'&&FL.cv&&FL.cv.isConnected){FL.last=0;flKick();}}
/* ---------- קלט: גרירה = גלילה לצדדים, צביטה/גלגלת, לחיצה = דמות או תחנה ---------- */
function flPt(e){const r=FL.cv.getBoundingClientRect(),k=flScale()*FL.cam.z;return [FL.cam.x+(e.clientX-r.left)/k,FL.cam.y+(e.clientY-r.top)/k,e.clientX,e.clientY];}
function flDown(e){FL.drag={x:e.clientX,y:e.clientY,cx:FL.cam.x,moved:0};try{FL.cv.setPointerCapture(e.pointerId);}catch(x){}}
function flMove(e){const d=FL.drag;if(!d)return;const dx=e.clientX-d.x;d.moved=Math.max(d.moved,Math.abs(dx)+Math.abs(e.clientY-d.y));if(d.moved<6)return;
 const k=flScale()*FL.cam.z;FL.cam.x=d.cx-dx/k;flCamClamp(FL.cam);FL.cam.tx=FL.cam.x;flKick();}
function flUp(e){const d=FL.drag;FL.drag=null;if(!d||d.moved>=6)return;flHit(flPt(e));}
function flWheel(e){e.preventDefault();FL.cam.x+=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)/flScale();flCamClamp(FL.cam);FL.cam.tx=FL.cam.x;flKick();}
function flHit(p){const V=flView(0),U=FL_W.U;
 const ag=FL.ag.slice().sort((a,b)=>b.y-a.y).find(a=>{const s=V.p(a.x,a.y,0);return Math.abs(p[0]-s[0])<U*.5&&p[1]<s[1]+6&&p[1]>s[1]-U*1.9;});
 if(ag)return flSelect('ag',ag.id);
 const st=FL_ST.find(s=>{const a=V.p(s.x,s.y,0),b=V.p(s.x+2.9,s.y+2.2,0);return p[0]>a[0]-6&&p[0]<b[0]+6&&p[1]>a[1]-U*2.6&&p[1]<b[1]+8;});
 if(st)return flSelect('st',st.id);
 if(FL.sel)flUnfocus();}
function flSelect(kind,id){const ag=kind==='ag'?FL.ag.find(a=>a.id===id):FL.ag.find(a=>a.id===FL_ST.find(s=>s.id===id).ag);const st=FL_ST.find(s=>s.id===(kind==='st'?id:FL_ST.find(z=>z.ag===id).id));
 FL.sel=kind==='ag'?id:st.id;FL.panel=kind+':'+id;
 if(kind==='ag')flFocus(ag.x,ag.y,1);else flFocus(st.x+1.4,st.y+.6,1.2);flSide();}
/* ---------- לוח ההסבר בצד ---------- */
function flSide(){const el=$('flSide');if(!el)return;if(!FL.panel){el.innerHTML=`<div class="fl-hint">לחץ על דמות או על תחנה כדי לראות מה הסוכן רואה עכשיו, ולמה.</div>`;return;}
 const [kind,id]=FL.panel.split(':'),ag=kind==='ag'?FL.ag.find(a=>a.id===id):FL.ag.find(a=>a.id===FL_ST.find(s=>s.id===id).ag),st=FL_ST.find(s=>s.ag===ag.id);
 const body=typeof flSeeHtml==='function'?flSeeHtml(ag.id):'<p class="muted small">אין מקור: מנוע ההבחנות עוד לא מחובר.</p>';
 el.innerHTML=`<div class="fl-side-h"><span class="fl-dot fl-c-${ag.id}"></span><b>${esc(ag.n)}</b><span class="muted small">· ${esc(st.n)}</span><button class="mini-btn" onclick="flUnfocus()">✕ סגור</button></div>
 <div class="muted small">${esc(ag.role)} ${esc(st.d)}</div>${ag.why?`<div class="fl-why">עכשיו כאן כי: ${esc(ag.why)}</div>`:''}${body}`;}
/* ---------- המסך ---------- */
function flPrefT(k){const c=flCfg();c[k]=c[k]?0:1;saveData();agRender();}
function flSetTheme(id){flCfg().theme=id;saveData();agRender();}
function flHtml(){const c=flCfg(),T=flTheme();
 return `<div class="fl-root ${T.id==='night'?'fl-dark':''}">
 <div class="fl-bar"><b>🎬 הזירה</b><span class="muted small">העולם הוא לוח מחוונים: שעה = סשן, מזג אוויר = תנודתיות, חלון מואר = איתות פתוח, מד המים = Funding.</span>
  <span class="fl-sp"></span>
  ${Object.values(FLT).map(t=>`<button class="mini-btn ${t.id===T.id?'on':''}" onclick="flSetTheme('${t.id}')">${esc(t.n)}</button>`).join('')}
  <button class="mini-btn ${c.save?'on':''}" onclick="flPrefT('save')" title="מקפיא את העולם לתמונה סטטית">🔋 חסוך סוללה</button></div>
 ${flRM()?'<div class="fl-note">המכשיר מבקש פחות תנועה (prefers-reduced-motion): העולם סטטי וההבחנות מוצגות כטקסט בלבד.</div>':''}
 <div class="fl-stage" id="flStage"><canvas id="flCv"></canvas><div class="fl-ov" id="flOv"></div></div>
 <div class="fl-side" id="flSide"></div>
 ${typeof flPanelsHtml==='function'?flPanelsHtml():''}</div>`;}
/* אחרי שה-HTML נכנס לדף: חיבור הקנבס, גודל לפי המסך, אירועים והפעלת הלולאה */
function flAfter(){const cv=$('flCv');if(!cv)return;FL.cv=cv;FL.cx=cv.getContext('2d');flAgInit();
 /* קנה מידה: כל החדר ברוחב המסך כשאפשר (מבט אחד), ובטלפון צר לא קטן מ-0.7: אז גוללים לצדדים */
 const st=$('flStage');FL.k=Math.max(.7,Math.min(1.6,st.clientWidth/FL_W.SW));st.style.height=Math.round(FL_W.SH*FL.k)+'px';
 const dpr=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(cv.clientWidth*dpr);cv.height=Math.round(cv.clientHeight*dpr);
 if(FL.cam.x==null){FL.cam.x=FL_W.SW;flCamClamp(FL.cam);FL.cam.tx=FL.cam.x;}else flCamClamp(FL.cam);
 cv.onpointerdown=flDown;cv.onpointermove=flMove;cv.onpointerup=flUp;cv.onpointercancel=()=>{FL.drag=null;};cv.onwheel=flWheel;
 if(flStatic())FL.ag.forEach((a,i)=>{const h=flHomeSpot(FL_ST.find(s=>s.ag===a.id),i);a.x=a.tx=h[0];a.y=a.ty=h[1];a.walk=false;});
 flSide();if(typeof flEngineAfter==='function')try{flEngineAfter();}catch(e){}
 FL.last=0;if(FL.raf){cancelAnimationFrame(FL.raf);FL.raf=0;}flDraw(performance.now()/1000);flKick();}
