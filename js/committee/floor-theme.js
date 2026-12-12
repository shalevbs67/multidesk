/* ועדה · הזירה: ערכות עיצוב (theme). כאן רק ציור: צבעים, חדר, תחנות, דמויות, מזג אוויר וחלונות.
   בלי לוגיקה ובלי נתונים. הלוגיקה (floor.js, floor-engine.js) מחשבת את מצב העולם W ומעבירה אותו לכאן.
   החלפת סגנון = רשומה חדשה ב-FLT עם אותן פונקציות (room, station, agent). V = תצוגה: V.p(x,y,z) ממיר נקודה בעולם לפיקסל. */
const FLT={};
/* הליהוק: צורה, צבע וסימן לכל דמות. שייך לעיצוב, לכן כאן ולא בלוגיקה */
const FLT_CAST={news:{shape:'square',col:'#c8553d',mark:'ח'},scan:{shape:'circle',col:'#3d6fb6',mark:'ג'},time:{shape:'tri',col:'#7b5ea7',mark:'ז'},
 exit:{shape:'diamond',col:'#2f8f5b',mark:'י'},tm:{shape:'hex',col:'#2a9d9a',mark:'מ'},risk:{shape:'pent',col:'#9c7a22',mark:'ס'}};
/* ---------- כלי ציור משותפים ---------- */
function fltPoly(c,V,pts,fill,stroke){c.beginPath();pts.forEach((q,i)=>{const s=V.p(q[0],q[1],q[2]||0);i?c.lineTo(s[0],s[1]):c.moveTo(s[0],s[1]);});c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=1;c.stroke();}}
/* קופסה: x,y פינה אחורית-שמאלית, w רוחב, d עומק, h גובה. שלוש פאות נראות: עליונה, קדמית, ימנית */
function fltBox(c,V,x,y,z,w,d,h,col){const T=col.top,F=col.front,S=col.side;
 fltPoly(c,V,[[x,y+d,z],[x+w,y+d,z],[x+w,y+d,z+h],[x,y+d,z+h]],F,col.line);
 fltPoly(c,V,[[x+w,y,z],[x+w,y+d,z],[x+w,y+d,z+h],[x+w,y,z+h]],S,col.line);
 fltPoly(c,V,[[x,y,z+h],[x+w,y,z+h],[x+w,y+d,z+h],[x,y+d,z+h]],T,col.line);}
function fltText(c,V,x,y,z,txt,font,col,al){const s=V.p(x,y,z);c.save();c.font=font;c.fillStyle=col;c.textAlign=al||'center';c.direction='rtl';c.fillText(txt,s[0],s[1]);c.restore();}
function fltShape(c,kind,r){c.beginPath();
 if(kind==='circle')c.arc(0,0,r,0,7);
 else if(kind==='square')c.rect(-r*.85,-r*.85,r*1.7,r*1.7);
 else{const n={tri:3,diamond:4,hex:6,pent:5}[kind]||6,o=kind==='diamond'?0:-Math.PI/2;for(let i=0;i<n;i++){const a=o+i*2*Math.PI/n;c[i?'lineTo':'moveTo'](Math.cos(a)*r*(kind==='tri'?1.15:1),Math.sin(a)*r*(kind==='tri'?1.15:1)+(kind==='tri'?r*.15:0));}c.closePath();}}
const fltMix=(a,b,t)=>{const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),A=p(a),B=p(b);return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('');};

/* ---------- ערכת "נקי": וקטורי, אפור-בהיר טכני, הדגשה זהובה אחת ---------- */
function fltMake(id,n,pal,cast){return {id,n,pal,cast:cast||FLT_CAST,
 /* רצפה, קיר אחורי, חלונות (שעה=סשן, מזג אוויר=תנודתיות, אור=איתות פתוח), מד גאות (Funding) */
 room(c,V,W){const P=pal,L=W.L,D=W.D,H=W.H;
  c.fillStyle=P.bg;c.fillRect(-2000,-2000,6000,6000);
  fltPoly(c,V,[[0,D,-.5],[L,D,-.5],[L,D,0],[0,D,0]],P.slabF);fltPoly(c,V,[[L,0,-.5],[L,D,-.5],[L,D,0],[L,0,0]],P.slabS);
  fltPoly(c,V,[[0,0,0],[L,0,0],[L,D,0],[0,D,0]],P.floor);
  c.strokeStyle=P.grid;c.lineWidth=1;for(let x=1;x<L;x++){const a=V.p(x,0,0),b=V.p(x,D,0);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();}
  for(let y=1;y<D;y++){const a=V.p(0,y,0),b=V.p(L,y,0);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();}
  fltPoly(c,V,[[0,0,0],[L,0,0],[L,0,H],[0,0,H]],P.wall,P.line);
  fltPoly(c,V,[[0,0,0],[L,0,0],[L,0,.25],[0,0,.25]],P.base);
  fltPoly(c,V,[[0,0,0],[0,D,0],[0,D,.25],[0,0,.25]],P.wallS,P.line);
  (W.wins||[]).forEach(w=>this.window(c,V,w,W));
  if(W.tide)this.tide(c,V,W.tide,W);
  if(W.clock)this.clock(c,V,W.clock,W);
  if(W.wxNo&&W.clock)fltText(c,V,W.clock.x,0,1.05,'מזג אוויר (תנודתיות): אין מקור','600 9px system-ui',P.muted);},
 window(c,V,w,W){const P=pal,x=w.x,z0=2.3,z1=4.3,ww=1.9;
  const a=V.p(x,0,z1),b=V.p(x+ww,0,z0),g=c.createLinearGradient(0,a[1],0,b[1]);
  if(W.sky){g.addColorStop(0,W.sky[0]);g.addColorStop(1,W.sky[1]);}else{g.addColorStop(0,P.noSrc);g.addColorStop(1,P.noSrc);}
  c.fillStyle=g;c.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);
  const wx=W.wx;if(wx&&wx.lvl>=1&&W.sky){c.save();c.beginPath();c.rect(a[0],a[1],b[0]-a[0],b[1]-a[1]);c.clip();
   const n=wx.lvl*2,t=V.t;c.fillStyle=wx.lvl>=3?'rgba(70,78,92,.75)':'rgba(255,255,255,.75)';
   for(let i=0;i<n;i++){const cx=a[0]+((i*37+t*6*(1+i%2))%(b[0]-a[0]+40))-20,cy=a[1]+8+(i%3)*9;c.beginPath();c.ellipse(cx,cy,14,6,0,0,7);c.fill();}
   if(wx.lvl>=2){c.strokeStyle='rgba(120,150,190,.7)';c.lineWidth=1;for(let i=0;i<10*(wx.lvl-1);i++){const rx=a[0]+((i*13.7+t*40)%(b[0]-a[0])),ry=a[1]+((i*29+t*90)%(b[1]-a[1]));c.beginPath();c.moveTo(rx,ry);c.lineTo(rx-2,ry+6);c.stroke();}}
   if(wx.lvl>=3&&Math.floor(t*1.3)%7===0){c.fillStyle='rgba(255,255,255,.35)';c.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);}
   c.restore();}
  if(!W.sky){c.save();c.font='10px system-ui';c.fillStyle=P.muted;c.textAlign='center';c.fillText('אין מקור',(a[0]+b[0])/2,(a[1]+b[1])/2+3);c.restore();}
  c.lineWidth=w.lit?3:2;c.strokeStyle=w.lit?P.gold:P.frame;c.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);
  c.beginPath();c.moveTo((a[0]+b[0])/2,a[1]);c.lineTo((a[0]+b[0])/2,b[1]);c.lineWidth=1;c.stroke();
  if(w.lit){c.save();c.globalAlpha=.18+.08*Math.sin(V.t*2);c.fillStyle=P.gold;c.fillRect(a[0]-4,a[1]-4,b[0]-a[0]+8,b[1]-a[1]+8);c.restore();}
  fltText(c,V,x+ww/2,0,z0-.38,w.lab,'600 10px system-ui',w.lit?P.goldD:P.muted);},
 tide(c,V,t,W){const P=pal,x=t.x,a=V.p(x,0,4.4),b=V.p(x+.55,0,1.0);c.fillStyle=P.tube;c.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);
  if(t.lvl!=null){const h=(b[1]-a[1])*t.lvl,wv=2*Math.sin(V.t*2);c.fillStyle=t.neg?P.con:P.water;c.fillRect(a[0],b[1]-h+wv,b[0]-a[0],h-wv);
   const m=a[1]+(b[1]-a[1])*.5;c.strokeStyle=P.ink;c.beginPath();c.moveTo(a[0]-4,m);c.lineTo(b[0]+4,m);c.stroke();}
  else{c.save();c.font='9px system-ui';c.fillStyle=P.muted;c.textAlign='center';c.translate((a[0]+b[0])/2,(a[1]+b[1])/2);c.rotate(-Math.PI/2);c.fillText('אין מקור',0,3);c.restore();}
  c.strokeStyle=P.frame;c.lineWidth=2;c.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);fltText(c,V,x+.27,0,.62,t.lab,'600 9px system-ui',P.muted);},
 clock(c,V,k,W){const P=pal,s=V.p(k.x,0,4.7),r=V.s*.42;c.fillStyle=P.panel;c.beginPath();c.arc(s[0],s[1],r,0,7);c.fill();c.strokeStyle=P.ink;c.lineWidth=1.5;c.stroke();
  const d=new Date(),h=(d.getHours()%12+d.getMinutes()/60)/12*2*Math.PI,m=d.getMinutes()/60*2*Math.PI;
  [[h,.55],[m,.82]].forEach(([a,l])=>{c.beginPath();c.moveTo(s[0],s[1]);c.lineTo(s[0]+Math.sin(a)*r*l,s[1]-Math.cos(a)*r*l);c.stroke();});
  if(k.lab)fltText(c,V,k.x,0,4.05,k.lab,'600 10px system-ui',k.col||P.ink);},
 /* תחנה: קופסת שולחן + אביזר שמזהה אותה */
 station(c,V,st,W){const P=pal,x=st.x,y=st.y,col=st.alert?{top:fltMix(P.deskT,P.gold,.35),front:P.deskF,side:P.deskS,line:P.line}:{top:P.deskT,front:P.deskF,side:P.deskS,line:P.line};
  const sel=W.sel===st.id;
  if(st.kind==='vault'){fltBox(c,V,x,y,0,2.4,1.6,2.1,{top:P.steelT,front:P.steelF,side:P.steelS,line:P.line});const s=V.p(x+1.2,y+1.6,1.05),r=V.s*.62;
   c.strokeStyle=P.ink;c.lineWidth=2;c.beginPath();c.arc(s[0],s[1],r,0,7);c.stroke();const a=V.t*(st.alert?3:.4);for(let i=0;i<3;i++){const q=a+i*2.09;c.beginPath();c.moveTo(s[0],s[1]);c.lineTo(s[0]+Math.cos(q)*r*.8,s[1]+Math.sin(q)*r*.8);c.stroke();}
   c.fillStyle=st.alert?P.con:P.muted;c.beginPath();c.arc(s[0]+r*1.25,s[1]-r*1.1,4,0,7);c.fill();}
  else if(st.kind==='machine'){fltBox(c,V,x+.2,y+.2,0,1.6,1.2,1.4,{top:P.deskT,front:P.deskF,side:P.deskS,line:P.line});const s=V.p(x+1,y+.8,2.15),r=V.s*.72;
   c.lineWidth=3;c.strokeStyle=P.acc;c.beginPath();c.ellipse(s[0],s[1],r,r*.42,0,0,7);c.stroke();c.save();c.translate(s[0],s[1]);c.rotate(V.t*.8);c.strokeStyle=P.ink;c.lineWidth=1.5;c.beginPath();c.ellipse(0,0,r*.7,r*.7,0,0,5.2);c.stroke();c.restore();
   c.fillStyle=P.gold;c.beginPath();c.arc(s[0]+Math.cos(V.t*1.7)*r,s[1]+Math.sin(V.t*1.7)*r*.42,3.5,0,7);c.fill();}
  else if(st.kind==='board'){const a=V.p(x,0,3.95),b=V.p(x+2.6,0,1.35);c.fillStyle=P.panel;c.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);c.strokeStyle=P.ink;c.lineWidth=1.5;c.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);
   (st.lamps||[0,0,0]).forEach((on,i)=>{c.fillStyle=on===2?P.gold:on?P.pro:P.off;c.beginPath();c.arc(a[0]+(b[0]-a[0])*(.2+i*.3),b[1]-14,6,0,7);c.fill();});
   c.fillStyle=P.ink;c.font='600 10px system-ui';c.textAlign='center';c.fillText(st.boardTxt||'טריגרים',(a[0]+b[0])/2,a[1]+16);
   fltBox(c,V,x+.7,y+.4,0,1.2,.7,1.0,{top:P.deskT,front:P.deskF,side:P.deskS,line:P.line});}
  else if(st.kind==='draft'){fltBox(c,V,x+.3,y+.5,0,.25,.25,1.0,{top:P.deskS,front:P.deskF,side:P.deskS});fltBox(c,V,x+2.2,y+.5,0,.25,.25,1.0,{top:P.deskS,front:P.deskF,side:P.deskS});
   fltPoly(c,V,[[x,y+1.3,1.0],[x+2.8,y+1.3,1.0],[x+2.8,y+.1,1.75],[x,y+.1,1.75]],P.paper,P.line);
   [[.25,P.pro],[.45,P.pro],[.65,P.pro],[.88,P.con]].forEach(([f,cl],i)=>{const yy=y+.1+1.2*f,zz=1.75-.75*f;const a=V.p(x+.25,yy,zz),b=V.p(x+2.55,yy,zz);c.strokeStyle=cl;c.lineWidth=i===3?2:1.5;c.setLineDash(i===3?[4,3]:[]);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke();c.setLineDash([]);});}
  else{fltBox(c,V,x,y,0,2.8,1.3,1.0,col);
   const a=V.p(x+.45,y+.35,2.25),b=V.p(x+2.35,y+.35,1.1);c.fillStyle=P.screen;c.fillRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);c.strokeStyle=P.ink;c.lineWidth=1.5;c.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);
   if(st.kind==='chart'){const n=12,w=(b[0]-a[0])/n;for(let i=0;i<n;i++){const up=(i*7+3)%5<3,mid=a[1]+(b[1]-a[1])*(.65-.4*i/n+.08*Math.sin(i*1.7)),h=8+(i*5%9);c.fillStyle=up?P.pro:P.con;c.fillRect(a[0]+i*w+w*.25,mid-h/2,w*.5,h);}
    c.strokeStyle=P.gold;c.setLineDash([5,3]);c.beginPath();c.moveTo(a[0]+3,a[1]+(b[1]-a[1])*.3);c.lineTo(b[0]-3,a[1]+(b[1]-a[1])*.3);c.stroke();c.setLineDash([]);}
   else{c.fillStyle=P.screenTxt;for(let i=0;i<4;i++)c.fillRect(a[0]+6,a[1]+7+i*8,(b[0]-a[0]-12)*(.4+.6*((i*3+Math.floor(V.t))%5)/5),3);
    const on=st.alert?Math.floor(V.t*2)%2:0;c.fillStyle=on?P.con:P.off;c.beginPath();c.arc(b[0]-6,a[1]-6,4,0,7);c.fill();}}
  const lp=V.p(x+1.4,y+2.05,0);c.save();c.font=(sel?'700 ':'600 ')+'11px system-ui';c.textAlign='center';c.direction='rtl';const tw=c.measureText(st.n).width+14;
  c.fillStyle=sel?P.gold:P.plate;c.fillRect(lp[0]-tw/2,lp[1]-9,tw,17);c.fillStyle=sel?'#fff':P.ink;c.fillText(st.n,lp[0],lp[1]+4);c.restore();},
 /* דמות: צל, רגליים, גוף בצורה הייחודית שלה, ראש עם עיניים שמסתכלות, יד מצביעה, טבעת כוננות */
 agent(c,V,ag,W){const P=pal,K=this.cast[ag.id]||{shape:'circle',col:'#888',mark:'?'},s=V.p(ag.x,ag.y,0),k=V.s,ph=ag.walk?Math.sin(ag.ph*9):0,bob=ag.walk?Math.abs(Math.sin(ag.ph*9))*2:0;
  c.fillStyle='rgba(0,0,0,.14)';c.beginPath();c.ellipse(s[0],s[1],k*.42,k*.15,0,0,7);c.fill();
  if(ag.alert){c.strokeStyle=P.con;c.lineWidth=2;c.globalAlpha=.5+.5*Math.sin(V.t*5);c.beginPath();c.ellipse(s[0],s[1],k*.6,k*.22,0,0,7);c.stroke();c.globalAlpha=1;}
  if(W.sel===ag.id){c.strokeStyle=P.gold;c.lineWidth=3;c.beginPath();c.ellipse(s[0],s[1],k*.62,k*.24,0,0,7);c.stroke();}
  c.strokeStyle=P.ink;c.lineWidth=3;c.lineCap='round';[-1,1].forEach(sd=>{c.beginPath();c.moveTo(s[0]+sd*k*.1,s[1]-k*.5);c.lineTo(s[0]+sd*k*.12+ph*sd*k*.12,s[1]-2);c.stroke();});
  const by=s[1]-k*.95-bob;c.save();c.translate(s[0],by);c.fillStyle=K.col;c.strokeStyle=P.ink;c.lineWidth=1.5;fltShape(c,K.shape,k*.38);c.fill();c.stroke();
  c.fillStyle='rgba(255,255,255,.85)';c.font='700 '+Math.round(k*.3)+'px system-ui';c.textAlign='center';c.fillText(K.mark,0,k*.11);c.restore();
  if(ag.point){const t=V.p(ag.point[0],ag.point[1],ag.point[2]),dx=t[0]-s[0],dy=t[1]-by,l=Math.hypot(dx,dy)||1;c.strokeStyle=K.col;c.lineWidth=3.5;c.beginPath();c.moveTo(s[0]+dx/l*k*.25,by+dy/l*k*.1);c.lineTo(s[0]+dx/l*k*.75,by+dy/l*k*.55);c.stroke();}
  const hy=by-k*.62;c.fillStyle=P.head;c.strokeStyle=P.ink;c.lineWidth=1.5;c.beginPath();c.arc(s[0],hy,k*.22,0,7);c.fill();c.stroke();
  const ex=ag.face*k*.08,ey=ag.look||0;c.fillStyle=P.ink;[-1,1].forEach(sd=>{c.beginPath();c.arc(s[0]+ex+sd*k*.07,hy-k*.02+ey,k*.035,0,7);c.fill();});
  if(W.sel===ag.id||ag.tag){c.save();c.font='700 11px system-ui';c.textAlign='center';c.direction='rtl';const tw=c.measureText(ag.n).width+12;c.fillStyle=P.plate;c.fillRect(s[0]-tw/2,hy-k*.55-14,tw,16);c.fillStyle=P.ink;c.fillText(ag.n,s[0],hy-k*.55-2);c.restore();}}
 };}
FLT.clean=fltMake('clean','נקי (בהיר)',{bg:'#e9ecef',floor:'#dfe3e7',grid:'rgba(60,70,85,.07)',slabF:'#c9ced4',slabS:'#bfc5cc',wall:'#f4f5f7',wallS:'#e2e5e9',base:'#cfd4da',line:'rgba(40,48,60,.22)',
 deskT:'#fbfbfc',deskF:'#d6dadf',deskS:'#c6ccd2',steelT:'#e6e9ec',steelF:'#b9c0c8',steelS:'#a9b1ba',paper:'#fffdf6',panel:'#ffffff',screen:'#253041',screenTxt:'rgba(170,200,235,.55)',
 ink:'#2b3340',muted:'#7d8590',gold:'#c39a2e',goldD:'#8d6c16',pro:'#2f8f5b',con:'#c0463a',off:'#cfd4da',acc:'#2a9d9a',plate:'rgba(255,255,255,.92)',head:'#f6f1ea',
 frame:'#9aa3ad',tube:'rgba(200,215,230,.45)',water:'#4f8fd0',noSrc:'#d3d7dc'});
FLT.night=fltMake('night','לילה (כהה)',Object.assign({},FLT.clean.pal,{bg:'#141a22',floor:'#1d252f',grid:'rgba(200,215,235,.05)',slabF:'#10151b',slabS:'#0c1015',wall:'#222b36',wallS:'#1a222c',base:'#2a3441',line:'rgba(200,215,235,.14)',
 deskT:'#2c3846',deskF:'#222c37',deskS:'#1b232c',steelT:'#38414c',steelF:'#2a323c',steelS:'#222930',paper:'#2b3644',panel:'#2a3542',ink:'#dfe5ec',muted:'#8c96a3',plate:'rgba(30,38,48,.92)',head:'#d9d2c8',frame:'#4d5866',noSrc:'#2b333d',off:'#3a4450'}));
