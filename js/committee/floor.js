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
const FL={a:null,k:1,raf:0,last:0,t0:0,cv:null,cx:null,cam:{x:null,y:0,z:1,tx:null,ty:0,tz:1},ag:[],sel:null,drag:null,W:null,panel:''};
function flCfg(){const F=appData.floor||(appData.floor={}),c=F.cfg||(F.cfg={});[['mode','normal'],['save',0],['theme','clean'],['budget',3]].forEach(([k,v])=>{if(c[k]==null)c[k]=v;});return c;}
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
 if(ag.pop&&!ag.walk){if(ag.debFace&&FL.deb){ag.face=ag.debFace;ag.look=Math.sin(now*3)*.8;}return;} /* דמות שקפצה עם הבחנה (או מתווכחת) נשארת במקומה עד שהבועה נסגרת */
 if(ag.walk){if(!ag.pop)ag.debFace=0;const dx=ag.tx-ag.x,dy=ag.ty-ag.y,l=Math.hypot(dx,dy),v=1.8*dt;if(Math.abs(dx)>.02)ag.face=dx>0?1:-1;ag.ph+=dt;
  if(l<=v){ag.x=ag.tx;ag.y=ag.ty;ag.walk=false;if(ag.pop&&ag.debFace){ag.face=ag.debFace;return;}ag.at=ag.goal;const st=FL_ST.find(s=>s.id===ag.goal);if(st&&Math.random()<.7){ag.point=[st.x+1.4,st.y+.4,1.6];ag.face=st.x+1.4>ag.x?1:-1;}ag.look=0;}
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
 const c=FL.cam;if(c.tx!=null){const T={x:c.tx,y:c.ty,z:c.tz};flCamClamp(T);c.tx=T.x;c.ty=T.y;const f=flStatic()?1:.15;c.x+=(c.tx-c.x)*f;c.y+=(c.ty-c.y)*f;c.z+=(c.tz-c.z)*f;flCamClamp(c);}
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
 if(FL.panel==='deb'){el.innerHTML=flDebSide();return;}
 if(FL.panel.startsWith('obs:')){const id=FL.panel.slice(4),o=flObsById(id)||(FLE.last||[]).find(x=>x.id===id),ag=FL_AGD.find(g=>g.id===(o&&o.ag))||FL_AGD[0];
  el.innerHTML=`<div class="fl-side-h"><span class="fl-dot fl-c-${ag.id}"></span><b>${esc(o?o.title:'')}</b><span class="muted small">· ${esc(ag.n)}</span><button class="mini-btn" onclick="flUnfocus()">✕ סגור</button></div>${flObsHtml(id)}`;return;}
 const [kind,id]=FL.panel.split(':'),ag=kind==='ag'?FL.ag.find(a=>a.id===id):FL.ag.find(a=>a.id===FL_ST.find(s=>s.id===id).ag),st=FL_ST.find(s=>s.ag===ag.id);
 const body=flSeeHtml(ag.id);
 el.innerHTML=`<div class="fl-side-h"><span class="fl-dot fl-c-${ag.id}"></span><b>${esc(ag.n)}</b><span class="muted small">· ${esc(st.n)}</span><button class="mini-btn" onclick="flUnfocus()">✕ סגור</button></div>
 <div class="muted small">${esc(ag.role)} ${esc(st.d)}</div>${ag.why?`<div class="fl-why">עכשיו כאן כי: ${esc(ag.why)}</div>`:''}${body}`;}
/* ---------- המסך ---------- */
const flA=()=>FL.a||(FL.a=currentAsset);
function flSetMode(m){flCfg().mode=m;if(m!=='normal'&&FLE.cur){const o=flObsById(FLE.cur);if(o&&!(m==='focus'&&o.exc))flPopClose();}FLE.queue=m==='off'||m==='quiet'?[]:FLE.queue;saveData();agRender();}
function flPrefT(k){const c=flCfg();c[k]=c[k]?0:1;saveData();agRender();}
function flSetTheme(id){flCfg().theme=id;saveData();agRender();}
function flHtml(){const c=flCfg(),T=flTheme();
 return `<div class="fl-root ${T.id==='night'?'fl-dark':''}">
 <div class="fl-bar"><b>🎬 הזירה</b><select class="mini-btn" onchange="FL.a=this.value;flSide();flKick()">${Object.keys(ASSET_PROFILES).map(k=>`<option value="${k}" ${k===flA()?'selected':''}>${esc(ASSET_PROFILES[k].short)}</option>`).join('')}</select><span class="muted small">העולם הוא לוח מחוונים: שעה = סשן, מזג אוויר = תנודתיות, חלון מואר = איתות פתוח, מד המים = Funding.</span>
  <span class="fl-sp"></span>
  ${Object.values(FLT).map(t=>`<button class="mini-btn ${t.id===T.id?'on':''}" onclick="flSetTheme('${t.id}')">${esc(t.n)}</button>`).join('')}
  <button class="mini-btn ${c.save?'on':''}" onclick="flPrefT('save')" title="מקפיא את העולם לתמונה סטטית">🔋 חסוך סוללה</button></div>
 <div class="fl-bar"><span class="small">קשב:</span>${[['normal','רגיל','עד '+c.budget+' קפיצות בשעה. חריגים תמיד עוברים'],['quiet','שקט','בלי קפיצות. הכול נאסף במגש'],['focus','פוקוס','רק חריגים: סטופ קרוב, אירוע בתוך 30 דק׳'],['off','כבוי','המנוע לא סורק בכלל']].map(([k,l,t])=>`<button class="mini-btn ${c.mode===k?'on':''}" title="${t}" onclick="flSetMode('${k}')">${l}</button>`).join('')}
  <label class="small">תקציב <select class="mini-btn" onchange="flCfg().budget=+this.value;saveData()">${[1,2,3,4,6].map(n=>`<option ${n===c.budget?'selected':''}>${n}</option>`).join('')}</select> בשעה</label>
  ${flOpenPos().length?'<span class="small fl-tag">פוזיציה פתוחה: רק חריגים</span>':''}</div>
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
/* ---------- "שים לב": קפיצת דמות עם בועת דיבור ---------- */
function flEngineAfter(){flPopPaint();flTray();if(flCfg().mode==='off')return;flFetchAll(false).then(()=>{flScan();flPopNext();flSide();flTray();flKick();}).catch(()=>{});}
/* נקרא כל דקה מ-main.js כשהזירה פתוחה */
function flTickEngine(){if(AG.view!=='floor'||currentSector!=='agents'||document.hidden||!FL.cv||!FL.cv.isConnected)return;
 if(FLE.cur){const o=flObsById(FLE.cur);if(o&&Date.now()-(o.popT||0)>60e3){flMark(o.id,'ignored');flPopClose();}}
 flEngineAfter();}
function flPopNext(){if(FLE.cur||FL.deb||!FLE.queue.length)return;const id=FLE.queue.shift(),o=flObsById(id);if(!o)return flPopNext();
 FLE.cur=id;o.pop=1;o.popT=Date.now();const ag=FL.ag.find(g=>g.id===o.ag);
 if(ag&&!flStatic()&&FL.cv){const k=flScale()*FL.cam.z,U=FL_W.U,y=6.1,sx=FL.cam.x+FL.cv.clientWidth/k,wx=Math.min(FL_W.L-.5,(sx-y*U*.5)/U);
  ag.pop=true;ag.x=wx+1;ag.y=y;ag.tx=wx-2.2;ag.ty=y;ag.walk=true;ag.point=null;ag.face=-1;ag.alert=o.exc?1:0;}
 flPopPaint();flKick();}
function flPopClose(){FLE.cur=null;FL.ag.forEach(g=>{if(g.pop){g.pop=false;g.until=0;}});flPopPaint();flTray();flPopNext();}
function flAct(id,act){flMark(id,act);flPopClose();
 if(act==='show'){const o=flObsById(id),st=FL_ST.find(s=>s.ag===o.ag);FL.a=o.a;FL.panel='obs:'+id;FL.sel=st.id;flFocus(st.x+1.4,st.y+.6,1.2);flSide();}
 else toast(act==='later'?'אזכיר בעוד 30 דקות':act==='irr'?'נרשם. 3 פעמים "לא רלוונטי" לאותו גלאי מנמיכות אותו':'');}
/* טקסט עברי עם מספרים: כל מספר (עם ATR/R/% שאחריו) באי משמאל-לימין, כדי שהסדר לא יתהפך */
function flTx(s){s=String(s==null?'':s);let o='',i=0;s.replace(/[A-Za-z]*\d(?:[\d,.:]*\d)?(?:\s?(?:ATR|R\b|%))?/g,(m,off)=>{o+=esc(s.slice(i,off))+'<bdi dir="ltr">'+esc(m)+'</bdi>';i=off+m.length;return m;});return o+esc(s.slice(i));}
function flEvHtml(ev){return `<table class="fl-ev">${(ev||[]).map(([k,v])=>`<tr><td>${esc(k)}</td><td><span class="fl-m">${esc(v)}</span></td></tr>`).join('')}</table>`;}
function flPopPaint(){const ov=$('flOv');if(!ov)return;if(FL.deb){ov.innerHTML=flDebOv();return;}const o=FLE.cur&&flObsById(FLE.cur);if(!o){ov.innerHTML='';return;}const ag=FL_AGD.find(g=>g.id===o.ag)||{n:''},D=FL_DET[o.det]||{n:o.det};
 ov.innerHTML=`<div class="fl-pop ${o.exc?'fl-exc':''} ${flStatic()?'':'fl-pop-in'}" role="alert"><div class="fl-pop-h"><span class="fl-dot fl-c-${o.ag}"></span><b>${esc(ag.n)}</b><span class="muted small">${esc(D.n)}${o.exc?' · חריג':''}</span></div>
 <div class="fl-say">${flTx(o.say)}</div><details><summary class="small">ראיות (${(o.ev||[]).length})</summary>${flEvHtml(o.ev)}</details>
 <div class="fl-pop-b"><button class="mini-btn on" onclick="flAct('${esc(o.id)}','show')">הראה לי</button><button class="mini-btn" onclick="flAct('${esc(o.id)}','later')">הזכר אחר כך</button><button class="mini-btn" onclick="flAct('${esc(o.id)}','irr')">לא רלוונטי</button><button class="mini-btn" onclick="flClaude('${esc(o.id)}')" title="מעתיק את ההבחנה עם הנתונים ופותח שיחה">שלח ל-Claude</button></div></div>`;}
/* ---------- מיני-גרף: 60 נרות שעה אמיתיים + קווים (רמה, ממוצע) ---------- */
function flMini(a,lines,n){const k=FLE.k[a];if(!k||k.fail)return '<div class="muted small">אין מקור: אין נרות לנכס הזה.</div>';n=n||60;const B=k.data.slice(-n),vals=B.flatMap(b=>[b.h,b.l]).concat((lines||[]).map(l=>l.v).filter(v=>isFinite(v)));
 let lo=Math.min(...vals),hi=Math.max(...vals);const pad=(hi-lo)*.06||1;lo-=pad;hi+=pad;const W=360,H=130,x=i=>4+i*(W-60)/n,y=v=>H-4-(v-lo)/(hi-lo)*(H-8),w=Math.max(1.5,(W-60)/n*.6);
 return `<svg class="fl-mini" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${B.map((b,i)=>`<line x1="${x(i)+w/2}" x2="${x(i)+w/2}" y1="${y(b.h)}" y2="${y(b.l)}" stroke="${b.c>=b.o?'#2f8f5b':'#c0463a'}"/><rect x="${x(i)}" y="${y(Math.max(b.o,b.c))}" width="${w}" height="${Math.max(1,Math.abs(y(b.o)-y(b.c)))}" fill="${b.c>=b.o?'#2f8f5b':'#c0463a'}"/>`).join('')}
 ${(lines||[]).filter(l=>isFinite(l.v)).map(l=>`<line x1="0" x2="${W-56}" y1="${y(l.v)}" y2="${y(l.v)}" stroke="${l.col}" stroke-width="1.5" ${l.dash?'stroke-dasharray="5 3"':''}/><text x="${W-2}" y="${y(l.v)+4}" font-size="10" fill="${l.col}" text-anchor="end">${esc(l.lab)}</text>`).join('')}</svg>`;}
/* ---------- מה הסוכן רואה עכשיו (לנכס שנבחר) ---------- */
function flSeeHtml(id){const a=flA(),I=flIndA(a),now=Date.now(),no='<p class="muted small">אין מקור: עוד אין נתונים לנכס הזה. הנתונים נמשכים כשהזירה פתוחה.</p>',mine=(FLE.last||[]).filter(o=>o.ag===id);
 const obs=mine.length?`<h4 class="fl-h4">הבחנות שלו עכשיו</h4>${mine.map(o=>`<div class="fl-li" onclick="FL.panel='obs:${esc(o.id)}';flSide()">• ${flTx(o.title)}</div>`).join('')}`:'<p class="muted small">אין לו הבחנה פתוחה כרגע.</p>';
 let b='';
 if(id==='scan'){if(!I)return no+obs;const L=[...I.an.res.map(x=>['התנגדות',x.p]),...I.an.sup.map(x=>['תמיכה',x.p])];
  b=flEvHtml([['מחיר',fmtP(I.px)],['EMA50 / EMA200',fmtP(I.e50[I.n-1])+' / '+fmtP(I.e200[I.n-1])],['ATR(14)',fmtP(I.atr)]].concat(L.map(([k,p])=>[k,`${fmtP(p)} · |${fmtP(I.px)} − ${fmtP(p)}| ÷ ${fmtP(I.atr)} = ${flF(Math.abs(I.px-p)/I.atr)} ATR`])))
   +flMini(a,L.map(([k,p])=>({v:p,col:k==='תמיכה'?'#2f8f5b':'#c0463a',lab:k})).concat([{v:I.e50[I.n-1],col:'#c39a2e',lab:'EMA50',dash:1}]));}
 else if(id==='news'){let E=[];try{E=cmtEvents(a).filter(e=>e.ts>now-36e5).slice(0,4);}catch(e){}const D=typeof DER!=='undefined'&&DER[a];
  b=flEvHtml(E.map(e=>[e.e,`${ilTime(e.ts)} · ${e.ts>now?'בעוד '+dur(e.ts-now):'לפני '+dur(now-e.ts)}`]).concat([['Funding',D&&D.fr!=null?(D.fr*100).toFixed(4)+'%'+(D.alt?' ('+D.alt+')':''):'אין מקור'],['OI 24 שעות',D&&D.oi!=null?flF(D.oi,1)+'%':'אין מקור']]))+(E.length?'':'<p class="muted small">אין אירועי השפעה גבוהה ברשימה לנכס הזה.</p>');}
 else if(id==='time'){const R=LV.res&&LV.res[a];b=flEvHtml(['asia','london','ny','wall'].map(k=>{const st=sessionState(SESS[k],now),w=st.cur||st.next;return [SESS[k].short,st.open?`פתוח · נסגר ${ilTime(w.c)}`:w?`סגור · נפתח ${ilTime(w.o)}`:'-'];}))
  +(R&&R.SC?`<h4 class="fl-h4">פסקי הוועדה (cmtCore) לתרחישים</h4>`+flEvHtml(R.SC.filter(s=>s.P).map(s=>[s.name,`${s.P.v} · ${s.P.score}/100`])):`<p class="muted small">אין תרחישי ועדה לנכס הזה. <button class="mini-btn" onclick="flRunLv()">🔄 הרץ תרחישים</button></p>`);}
 else if(id==='exit'){const P=flOpenPos();b=P.length?flEvHtml(P.map(s=>{const k=FLE.k[s.asset],px=k&&!k.fail?k.data[k.data.length-1].c:null,r=Math.abs(s.e-s.sl);return [`${flNm(s.asset)} ${s.d>0?'לונג':'שורט'} ${s.tf}`,px!=null&&r?`R = (${fmtP(px)} − ${fmtP(s.e)}) × ${s.d} ÷ ${fmtP(r)} = ${flF((px-s.e)*s.d/r)}`:'אין מקור למחיר'];})):'<p class="muted small">אין פוזיציה פתוחה (איתות שסימנת כעסקה שלך).</p>';}
 else if(id==='tm'){b=flEvHtml(Object.keys(ASSET_PROFILES).map(k=>{const c=FLE.k[k];return [flNm(k),!c?'עוד לא נבדק':c.fail?'❌ נפל ('+ilTime(c.t)+')':'✅ '+(c.src||'')+' · '+c.data.length+' נרות'];}));}
 else if(id==='risk'){if(!I)return no+obs;const r=I.atr/I.atrAvg;b=flEvHtml([['ATR(14) עכשיו',fmtP(I.atr)],['ממוצע ATR ב-50 נרות',fmtP(I.atrAvg)],['יחס',`${fmtP(I.atr)} ÷ ${fmtP(I.atrAvg)} = ${flF(r)} (${r>=1.4?'גבוה':r<=.7?'נמוך':'רגיל'})`],['VIX',VX&&VX.v!=null?flF(VX.v,1)+' · '+VX.src:'אין מקור'],['פוזיציות פתוחות',String(flOpenPos().length)]]);}
 return b+obs;}
function flRunLv(){LV.a=flA();lvRun();}
/* פירוט הבחנה בלוח הצד ("הראה לי") */
function flObsHtml(id){const o=flObsById(id)||(FLE.last||[]).find(x=>x.id===id);if(!o)return '<p class="muted small">ההבחנה כבר לא קיימת.</p>';const I=flIndA(o.a);
 return `<div class="fl-say">${flTx(o.say)}</div>${flEvHtml(o.ev)}<div class="fl-why">מה לעשות: ${esc(o.act||'')}</div>
 ${flMini(o.a,(o.lv?[{v:o.lv,col:'#c39a2e',lab:'רמה'}]:[]).concat(I?[{v:I.e50[I.n-1],col:'#7d8590',lab:'EMA50',dash:1}]:[]))}
 <div class="fl-pop-b"><button class="mini-btn" onclick="flClaude('${esc(o.id)}')">שלח ל-Claude</button>${o.out?`<span class="muted small">תוצאה: תוך ${FL_EVAL.bars} נרות זז ${o.out.mv} ATR (${o.out.ok?'היה למה לשים לב':'לא זז מספיק'})</span>`:''}</div>`;}
function flObsText(o){return `הבחנה מ"הזירה" ב-MultiDesk (${new Date(o.t).toLocaleString('he-IL',{timeZone:'Asia/Jerusalem'})}):\n${o.title}\n${o.say}\n\nראיות:\n${(o.ev||[]).map(([k,v])=>'- '+k+': '+v).join('\n')}\n\nפעולה מוצעת במערכת: ${o.act||'-'}\n\nנתח לעומק: האם ההבחנה נכונה, מה חסר, ומה היית עושה. ענה בעברית, קצר, והסבר כל מונח.`;}
function flClaude(id){const o=typeof id==='string'?(flObsById(id)||(FLE.last||[]).find(x=>x.id===id)):id;if(!o)return;const t=(o.text||flObsText(o)).slice(0,6000);try{navigator.clipboard.writeText(t);}catch(e){}
 window.open('https://claude.ai/new?q='+encodeURIComponent(t),'_blank','noopener');toast('ההודעה הועתקה ונפתחה ב-Claude');}
/* ---------- מגש: ההבחנות האחרונות (גם אלה שלא קפצו) ---------- */
const FL_RE={show:'נפתחה',later:'נדחתה ל-30 דק׳',irr:'לא רלוונטי',ignored:'התעלמת'};
function flTray(){const ce=$('flCert');if(ce)ce.innerHTML=flCertHtml();const el=$('flTray');if(!el)return;const now=Date.now(),L=flData().log.filter(x=>now-x.t<48*36e5).slice(0,12);
 el.innerHTML=`<h4 class="fl-h4">📥 הבחנות אחרונות (48 שעות)</h4>${L.length?L.map(x=>`<div class="fl-li" onclick="FL.panel='obs:${esc(x.id)}';${ASSET_PROFILES[x.a]?`FL.a='${x.a}';`:''}flSide()"><span class="fl-dot fl-c-${x.ag}"></span> <span class="muted small">${ilTime(x.t)}</span> ${flTx(x.title)} <span class="muted small">${x.re?'· '+FL_RE[x.re]:x.pop?'· הוצגה':''}${flDetState(x.det).muted?' · גלאי מושתק':''}</span></div>`).join(''):'<p class="muted small">עוד אין הבחנות. המנוע סורק כל דקה כשהזירה פתוחה.</p>'}`;}
function flPanelsHtml(){return `<div class="fl-side" id="flDeb">${flDebPanel()}</div><div class="fl-side" id="flTray"></div><div class="fl-side" id="flCert">${flCertHtml()}</div>`;}
/* ---------- תעודת גלאים: כמה כל גלאי היה מועיל, עם גודל המדגם ---------- */
function flCertHtml(){const ST={'':'אוטומטי',on:'הופעל ידנית',off:'מושתק ידנית'};
 return `<h4 class="fl-h4">🎓 תעודת גלאים</h4><div class="muted small">מדד: הבחנה "מועילה" אם תוך ${FL_EVAL.bars} נרות שעה המחיר זז לפחות ${FL_EVAL.mv} ATR מהנקודה שבה נאמרה (כלומר היה למה לשים לב). מתחת ל-10 דגימות אין ציון. אחרי 30 דגימות, גלאי עם פחות מ-35% מושתק אוטומטית (ממשיך למדוד בשקט). 3 פעמים "לא רלוונטי" מנמיכות גלאי: הוא נכנס למגש ולא קופץ.</div>
 <div class="table-wrapper"><table class="fl-ev fl-cert"><tr><td>גלאי</td><td>סוכן</td><td>מדגם</td><td>מועיל</td><td>"לא רלוונטי"</td><td>מצב</td></tr>
 ${Object.keys(FL_DET).map(k=>{const D=FL_DET[k],S=flDetState(k),s=S.s,ag=FL_AGD.find(g=>g.id===D.ag);
  const st=S.muted?(S.man==='off'?'מושתק ידנית':'מושתק אוטומטית'):S.low?'מונמך (רק במגש)':'פעיל';
  return `<tr><td><b>${esc(D.n)}</b><div class="muted small">${esc(D.d)}</div></td><td><span class="fl-dot fl-c-${D.ag}"></span> ${esc(ag.n)}</td><td><span class="fl-m">${s.n}</span>${s.all>s.n?`<div class="muted small">${s.all-s.n} ממתינות למדידה</div>`:''}</td>
  <td>${s.n<10?'<span class="muted small">אין מספיק נתונים</span>':`<span class="fl-m">${Math.round(s.rate*100)}%</span> <span class="muted small">(${s.ok}/${s.n})</span>`}</td><td><span class="fl-m">${s.irr}</span></td>
  <td class="${S.muted?'r':S.low?'muted':'g'}">${st}<div><button class="mini-btn" onclick="flMuteCycle('${k}');$('flCert').innerHTML=flCertHtml()" title="אוטומטי ← הפעל ידנית ← השתק ידנית">${ST[S.man]}</button></div></td></tr>`;}).join('')}</table></div>`;}
/* ---------- שלב 4: דיון בין סוכנים, ואני השופט ---------- */
const flAgN=id=>(FL_AGD.find(g=>g.id===id)||{n:id}).n;
function flDebOpen(a,si){const D=flDebate(a,si);if(!D)return toast('אין מחלוקת בתרחיש הזה');if(FLE.cur)flPopClose();FL.deb=D;FL.debMe=null;
 const pos={[D.pro.ag]:[14.7,5.0,-1],[D.con.ag]:[12.0,5.0,1]};
 FL.ag.forEach(g=>{const p=pos[g.id];if(!p)return;g.pop=true;g.point=null;g.alert=0;if(flStatic()){g.x=g.tx=p[0];g.y=g.ty=p[1];g.walk=false;}else{g.tx=p[0];g.ty=p[1];g.walk=true;}g.face=p[2];g.debFace=p[2];});
 FL.panel='deb';FL.sel=null;flFocus(13.4,5,1.1);FL.cam.tz=1.35;flSide();flPopPaint();}
function flDebClose(){FL.deb=null;FL.ag.forEach(g=>{if(g.pop){g.pop=false;g.until=0;}});FL.panel='';flUnfocus();flPopPaint();const d=$('flDeb');if(d)d.innerHTML=flDebPanel();flPopNext();}
function flDebPick(me){const D=FL.deb;if(!D)return;flJudge(D,me);FL.debMe=me;flSide();const d=$('flDeb');if(d)d.innerHTML=flDebPanel();}
function flDebOv(){const D=FL.deb,b=(k,cls)=>{const S=D[k];return `<div class="fl-bub ${cls}"><div class="fl-pop-h"><span class="fl-dot fl-c-${S.ag}"></span><b>${esc(flAgN(S.ag))}</b><span class="${k==='pro'?'g':'r'} small">${k==='pro'?'בעד':'נגד'} · <bdi dir="ltr">${S.sum>0?'+':''}${S.sum}</bdi></span></div><div class="small">${flTx(S.ev[0][0])}</div></div>`;};
 return `<div class="fl-deb">${b('pro','fl-bub-pro')}${b('con','fl-bub-con')}</div>`;}
function flDebSide(){const D=FL.deb;if(!D)return '';const side=(k)=>{const S=D[k];return `<div class="fl-dside ${k==='pro'?'fl-dpro':'fl-dcon'}"><div class="fl-pop-h"><span class="fl-dot fl-c-${S.ag}"></span><b>${esc(flAgN(S.ag))}</b><span class="small ${k==='pro'?'g':'r'}">${k==='pro'?'בעד לבצע':'נגד'} · סכום <bdi dir="ltr">${S.sum>0?'+':''}${S.sum}</bdi></span></div>
  ${S.ev.map(([t,w])=>`<div class="small">${w>0?'▲':'▼'} ${flTx(t)} <bdi dir="ltr" class="${w>0?'g':'r'}">${w>0?'+':''}${w}</bdi></div>`).join('')}</div>`;};
 return `<div class="fl-side-h"><b>⚖️ דיון: ${esc(D.name)} · ${esc(flNm(D.a))} ${D.d>0?'לונג':'שורט'}</b><button class="mini-btn" onclick="flDebClose()">✕ סגור</button></div>
 ${flEvHtml([['כניסה',fmtP(D.e)],['סטופ',fmtP(D.s)],['יעד 1',fmtP(D.tp)]])}<div class="fl-dgrid">${side('pro')}${side('con')}</div>
 ${FL.debMe?`<div class="fl-why">בחרת: ${FL.debMe==='pro'?'לבצע':'לא לבצע'}. הוועדה (cmtCore) אמרה: <b>${esc(D.cmV)}</b> (<bdi dir="ltr">${D.score}/100</bdi>). נשמר. זה ייפתר בנרות הבאים: מילוי בכניסה ואז יעד 1 או סטופ, מה שקודם.</div>`
  :`<div class="fl-pop-b"><b class="small">אתה השופט:</b><button class="mini-btn" onclick="flDebPick('pro')">אני עם ${esc(flAgN(D.pro.ag))}: לבצע</button><button class="mini-btn" onclick="flDebPick('con')">אני עם ${esc(flAgN(D.con.ag))}: לא לבצע</button></div><div class="muted small">פסק הוועדה יוצג אחרי שתבחר, כדי שלא ישפיע עליך.</div>`}
 <div class="fl-pop-b"><button class="mini-btn" onclick="flClaude({text:flDebText()})">שלח ל-Claude</button>${typeof flPmBtn==='function'?flPmBtn(D.a,D.si):''}</div>`;}
function flDebText(){const D=FL.deb;return `דיון מ"הזירה" ב-MultiDesk: תרחיש "${D.name}" ב-${flNm(D.a)} ${D.d>0?'לונג':'שורט'}. כניסה ${fmtP(D.e)}, סטופ ${fmtP(D.s)}, יעד 1 ${fmtP(D.tp)}.\nבעד (${flAgN(D.pro.ag)}, סכום ${D.pro.sum}):\n${D.pro.ev.map(([t,w])=>'- '+t+' ('+w+')').join('\n')}\nנגד (${flAgN(D.con.ag)}, סכום ${D.con.sum}):\n${D.con.ev.map(([t,w])=>'- '+t+' ('+w+')').join('\n')}\nפסק הוועדה: ${D.cmV} (${D.score}/100).\n\nמי צודק לדעתך ולמה? ענה בעברית, קצר, והסבר כל מונח.`;}
/* רשימת הדיונים הפתוחים + כרטיס השופט */
function flDebPanel(){const L=flDebates(),a=flA(),has=LV.res&&Object.keys(LV.res).length;
 const list=!has?`<p class="muted small">אין תרחישי ועדה טעונים. <button class="mini-btn" onclick="flRunLv()">🔄 הרץ תרחישים ל${esc(flNm(a))}</button></p>`
  :L.length?L.slice(0,5).map(D=>`<div class="fl-li"><span class="fl-dot fl-c-${D.pro.ag}"></span><span class="fl-dot fl-c-${D.con.ag}"></span> <b>${esc(flNm(D.a))}</b> · ${esc(D.name)} <span class="small"><bdi dir="ltr" class="g">+${D.pro.sum}</bdi> מול <bdi dir="ltr" class="r">${D.con.sum}</bdi></span>
   <button class="mini-btn" onclick="flDebOpen('${D.a}',${D.si})">פתח דיון</button>${typeof flPmBtn==='function'?flPmBtn(D.a,D.si):''}</div>`).join('')+(L.length>5?`<div class="muted small">ועוד ${L.length-5} דיונים בתרחישים אחרים.</div>`:'')
  :`<p class="muted small">בתרחישים שטעונים אין מחלוקת (צד אחד חלש מ-8 נקודות). <button class="mini-btn" onclick="flRunLv()">🔄 הרץ תרחישים ל${esc(flNm(a))}</button></p>`;
 return `<h4 class="fl-h4">⚖️ דיונים (מחלוקת בין סוכני הוועדה)</h4>${list}${flJudgeCard()}`;}
function flJudgeCard(){const S=flJudgeStats(),J=(flData().judge||[]).slice(0,6),pc=(a,b)=>b?Math.round(a/b*100)+'%':'-',R={tp:'יעד 1 ✅',sl:'סטופ ❌',nofill:'לא הופעל'};
 return `<h4 class="fl-h4">🧑‍⚖️ כרטיס השופט</h4><div class="muted small">כלי כיול, לא גאווה: האם כשאתה חולק על הוועדה אתה צודק יותר ממנה. "צודק" = בעד אם הגיע ליעד 1 לפני הסטופ, נגד אם הסטופ קודם.</div>
 ${flEvHtml([['החלטות',`${S.n} (פתוחות ${S.open}, לא הופעלו ${S.nofill})`],['נפתרו',String(S.res)],['אתה צדקת',S.res?`${S.me}/${S.res} = ${pc(S.me,S.res)}`:'-'],['הוועדה צדקה',S.res?`${S.cm}/${S.res} = ${pc(S.cm,S.res)}`:'-'],
  ['החלטת נגד הוועדה',`${S.against} פעמים`],['מתוכן נפתרו',S.dis?`${S.dis}: אתה צדקת ${S.disMe}, הוועדה ${S.disCm}`:'-']])}
 ${S.res<10?'<div class="muted small">פחות מ-10 החלטות שנפתרו: אין מספיק נתונים לכיול.</div>':''}
 ${J.length?J.map(j=>`<div class="fl-li small">${ilTime(j.t)} · ${esc(flNm(j.a))} ${esc(j.name)} · אתה: ${j.me==='pro'?'לבצע':'לא'} · ועדה: ${esc(j.cmV)} · ${j.res?R[j.res.r]+(j.res.right?' · '+(j.res.right===j.me?'צדקת':'טעית'):''):'ממתין'}</div>`).join(''):''}`;}
