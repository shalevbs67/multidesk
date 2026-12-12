/* גרפים · "שולחן שרטוט": שכבת תצוגה (Skin) לגרף התרחישים בחדר הניתוחים. המפרט: docs/drafting-table.md
   לא מחשב שום דבר חדש: מקבל את התוצאה של lvBuild (נרות, ממוצעים, רמות, תרחישים) ומצייר אותה בדיו.
   שכבה 0 = נרות אמיתיים על נייר מילימטרי. מעליה דף שקוף לכל תפקיד בוועדה, בעט בצבע משלו.
   כל משיכה היא אובייקט: לחיצה פותחת הערת שוליים (מה זה, למה כאן, איך חושב). קו בלי נתון אמיתי לא מצויר.
   SVG בלבד, בלי ספריות. מתג בעמוד הניסויים (expOn('drafting')). */

/* הדפים לפי סדר הערימה. ready=false: ייכנס בשלבים הבאים של הפרויקט */
const DT_SHEETS=[
 {k:'scan',n:'סורק',pen:'כחול דיו',ready:true},
 {k:'news',n:'חדשות',pen:'ירוק עמוק',ready:false},
 {k:'time',n:'תזמון כניסה',pen:'סגול',ready:false},
 {k:'exit',n:'תכנון יציאה',pen:'שחור גרפיט',ready:true},
 {k:'tm',n:'מכונת זמן',pen:'אפור-כסף',ready:false},
 {k:'risk',n:'מנהל סיכונים',pen:'אדום',ready:false}];
const DT={notes:{},focus:false,tilt:false,drag:null,raf:0,tv:{x:0,y:0}};

function dtPref(){const d=appData.dt||(appData.dt={});d.mode=d.mode==='bp'?'bp':'paper';d.sheets=d.sheets||{};DT_SHEETS.forEach(s=>{if(!d.sheets[s.k])d.sheets[s.k]={on:1,op:100};});return d;}
const dtReduced=()=>!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);

/* ---------- רעש "ידני": פונקציה דטרמיניסטית, אותו גרף נראה אותו דבר בכל ציור ---------- */
function dtN(i,s){const x=Math.sin(i*12.9898+(s||0)*78.233)*43758.5453;return (x-Math.floor(x))*2-1;}
const dtF=v=>v.toFixed(1);
/* קו "ביד": נקודת אמצע מוסטת מעט, עקומה ריבועית */
function dtLine(x1,y1,x2,y2,seed,amp){amp=amp==null?1.2:amp;const mx=(x1+x2)/2+dtN(seed,1)*amp,my=(y1+y2)/2+dtN(seed,2)*amp;
 return `M${dtF(x1+dtN(seed,3)*amp*.4)} ${dtF(y1+dtN(seed,4)*amp*.4)} Q${dtF(mx)} ${dtF(my)} ${dtF(x2+dtN(seed,5)*amp*.4)} ${dtF(y2+dtN(seed,6)*amp*.4)}`;}
/* קו שבור ביד: כל נקודה רועדת מעט */
function dtPoly(P,seed,amp){amp=amp==null?.5:amp;return P.map((p,i)=>(i?'L':'M')+dtF(p[0]+dtN(i,seed)*amp*.3)+' '+dtF(p[1]+dtN(i,seed+7)*amp)).join(' ');}
/* מלבן ביד: ארבע פינות מוסטות */
function dtRect(x,y,w,h,seed){const j=k=>dtN(seed,k)*.7;return `M${dtF(x+j(1))} ${dtF(y+j(2))} L${dtF(x+w+j(3))} ${dtF(y+j(4))} L${dtF(x+w+j(5))} ${dtF(y+h+j(6))} L${dtF(x+j(7))} ${dtF(y+h+j(8))} Z`;}

/* משיכה לחיצה: הקו עצמו + קו שקוף רחב ללחיצה באצבע */
function dtStroke(d,cls,nk,extra){return `<path d="${d}" class="${cls}" ${extra||''}/><path d="${d}" class="dt-hit" onclick="dtNote('${nk}')"/>`;}

function dtChart(R,si){const P=dtPref(),s=R.SC[si],N=90,r=R.r1.slice(-N),W=880,H=440,pt=18,pb=26,x1=W-190,cw=(x1-10)/r.length;DT.notes={};let nid=0;
 const note=o=>{const k='n'+(nid++);DT.notes[k]=o;return k;};
 let hi=Math.max(...r.map(x=>x.h)),lo=Math.min(...r.map(x=>x.l));[s.e,s.s,s.tp[0],s.tp[1]].forEach(v=>{if(v>hi)hi=v;if(v<lo)lo=v;});const sp=(hi-lo)||1;hi+=sp*.05;lo-=sp*.05;
 const y=v=>pt+(hi-v)/(hi-lo)*(H-pt-pb),xi=i=>10+i*cw+cw/2,inY=v=>v>lo&&v<hi,lx=xi(r.length-1);
 /* ----- שכבה 0: נייר מילימטרי, ציר מחירים, נרות בדיו ----- */
 let base=`<rect x="0" y="0" width="${W}" height="${H}" fill="url(#dtMm)"/>`;
 const step=sxRoundStep((hi+lo)/2)*(sp>sxRoundStep((hi+lo)/2)*16?4:sp>sxRoundStep((hi+lo)/2)*6?2:1);
 for(let v=Math.ceil(lo/step)*step;v<hi;v+=step)base+=`<text x="${W-6}" y="${dtF(y(v)+3)}" class="dt-ax" text-anchor="end">${fmtP(v)}</text><path d="M${x1+4} ${dtF(y(v))} L${x1+14} ${dtF(y(v))}" class="dt-tick"/>`;
 r.forEach((c,i)=>{const up=c.c>=c.o,x=xi(i),bt=Math.min(y(c.o),y(c.c)),bh=Math.max(1.2,Math.abs(y(c.o)-y(c.c))),bw=Math.max(2,cw*.62);
  const nk=note({pen:'base',t:'נר שעה'+(c.t?' · '+fmtT(c.t):''),what:`פתיחה ${fmtP(c.o)} · גבוה ${fmtP(c.h)} · נמוך ${fmtP(c.l)} · סגירה ${fmtP(c.c)}`,why:up?'נר חלול = הסגירה מעל הפתיחה (עלה).':'נר מלא = הסגירה מתחת לפתיחה (ירד).',how:`הקו הדק הוא הטווח המלא (גבוה עד נמוך), הגוף הוא פתיחה עד סגירה. מקור: ${esc(R.src)}.`});
  base+=`<g class="dt-candle" onclick="dtNote('${nk}')"><path d="${dtLine(x,y(c.h),x,y(c.l),i+1,.6)}" class="dt-ink dt-wick"/><path d="${dtRect(x-bw/2,bt,bw,bh,i+1)}" class="dt-ink ${up?'dt-up':'dt-dn'}"/><rect x="${dtF(x-cw/2)}" y="${dtF(y(c.h)-3)}" width="${dtF(cw)}" height="${dtF(y(c.l)-y(c.h)+6)}" class="dt-hitbox"/></g>`;});
 const pn=note({pen:'base',t:'המחיר עכשיו',what:fmtP(R.px),why:'סגירת הנר האחרון שנטען.',how:`הורץ ${fmtT(R.t)} · ${R.nb.h1} נרות שעה, ${R.nb.h4} נרות 4 שעות${R.nb.d?', '+R.nb.d+' נרות יומיים':''}.`});
 base+=`<circle cx="${dtF(lx)}" cy="${dtF(y(R.px))}" r="3.5" class="dt-now" onclick="dtNote('${pn}')"/>`;
 /* ----- דף הסורק: ממוצעים נעים ורמות תמיכה/התנגדות ----- */
 let scan='';const off=R.M.h1.n-r.length,dash={7:'',13:'',50:'5 3',200:'8 4',400:'2 3',800:'1 4'},wid={7:.8,13:.9,50:1.3,200:1.5,400:1.2,800:1.2};
 R.M.h1.rows.forEach((m,mi)=>{if(!m.ok)return;const pts=[];for(let i=0;i<r.length;i++){const v=m.a[off+i];if(v!=null&&inY(v))pts.push([xi(i),y(v)]);}if(pts.length<2)return;
  const k=2/(m.p+1),nk=note({pen:'scan',t:'EMA'+m.p+' (שעה)',what:`ממוצע נע מעריכי של ${m.p} נרות שעה. ערך אחרון ${fmtP(m.v)}.`,why:'הסורק מצייר את ששת הממוצעים כדי לראות אם הם מסודרים לפי הסדר (מגמה) או מעורבבים (אין מגמה).',
   how:`EMA = מחיר × k + EMA הקודם × (1 − k), כאשר k = 2/(${m.p}+1) = ${k.toFixed(4)}. המחיר ${m.d>=0?'מעל':'מתחת'} לממוצע ב-${Math.abs(m.d).toFixed(2)}%${m.sl!=null?', שיפוע 5 נרות '+(m.sl>=0?'+':'')+m.sl.toFixed(2)+'%':''}.`});
  const L=pts[pts.length-1];scan+=dtStroke(dtPoly(pts,40+mi,.45),'dt-pen pen-scan',nk,`stroke-width="${wid[m.p]}" ${dash[m.p]?`stroke-dasharray="${dash[m.p]}"`:''}`)+`<text x="${dtF(L[0]+4)}" y="${dtF(L[1]+3)}" class="dt-lab pen-scan-t">${m.p}</text>`;});
 const real=R.lvReal||{};[['R1','התנגדות ראשונה'],['R2','התנגדות שנייה'],['S1','תמיכה ראשונה'],['S2','תמיכה שנייה']].forEach(([k,nm],i)=>{const v=R.lv[k];if(!real[k]||!inY(v))return;
  const nk=note({pen:'scan',t:nm+' ('+k+') · '+fmtP(v),what:nm+' ביחס למחיר הנוכחי.',why:`הרמה ה${i%2?'שנייה':'ראשונה'} ${k[0]==='R'?'מעל':'מתחת ל'}מחיר מתוך הרמות שזוהו בגרף השעתי ובגרף 4 השעות.`,how:`מרחק ${(Math.abs(v-R.px)/R.atr).toFixed(2)} ATR מהמחיר (ATR שעתי ${fmtP(R.atr)}). רמות שקרובות זו לזו פחות מ-0.3 ATR אוחדו לרמה אחת.`});
  scan+=dtStroke(dtLine(10,y(v),x1,y(v),70+i,1.4),'dt-pen pen-scan',nk,'stroke-width=".9" stroke-dasharray="10 5" opacity=".75"')+`<text x="14" y="${dtF(y(v)-4)}" class="dt-lab pen-scan-t">${k} ${fmtP(v)}</text>`;});
 /* ----- דף תכנון יציאה: כניסה, סטופ, TP1-3 של התרחיש הנבחר, ומסלולי התכנון ----- */
 let ex='';const R1=Math.abs(s.e-s.s),xs=lx+14,xe=W-104;
 const lvl=(v,lab,cls,seed,o)=>{if(!inY(v))return;const nk=note(o);ex+=dtStroke(dtLine(xs,y(v),xe,y(v),seed,.9),'dt-pen '+cls,nk,'stroke-width="1.5"')+`<text x="${dtF(xe+4)}" y="${dtF(y(v)+3)}" class="dt-lab ${cls}-t">${lab}</text>`;};
 lvl(s.e,'E','pen-exit',90,{pen:'exit',t:'כניסה · '+fmtP(s.e),what:esc(s.trig),why:esc(s.why),how:`${s.e===R.px?'כניסה במחיר השוק.':'מרחק '+(Math.abs(s.e-R.px)/R.atr).toFixed(2)+' ATR מהמחיר הנוכחי.'}`});
 lvl(s.s,'SL','pen-exit',91,{pen:'exit',t:'סטופ · '+fmtP(s.s),what:'ביטול: '+esc(s.inval),why:'הסטופ הוא הנקודה שבה התרחיש כבר לא נכון.',how:`סיכון (R) = |כניסה − סטופ| = ${fmtP(R1)} = ${s.atrR.toFixed(2)} ATR = ${(R1/s.e*100).toFixed(2)}% מהמחיר. סטופ מינימלי: 0.8 ATR או פי 8 מעלות המסחר.`});
 s.tp.forEach((v,i)=>lvl(v,'TP'+(i+1),'pen-exit',92+i,{pen:'exit',t:'TP'+(i+1)+' · '+fmtP(v),what:`יעד ${i+1}: ${[1.5,2.5,4][i]}R מהכניסה.`,why:'סולם יציאה קבוע מראש: יציאה חלקית בכל יעד.',
  how:`TP${i+1} = כניסה ${s.d>0?'+':'−'} ${[1.5,2.5,4][i]} × R = ${fmtP(s.e)} ${s.d>0?'+':'−'} ${[1.5,2.5,4][i]} × ${fmtP(R1)}. עלות מסחר ≈ ${s.cr.toFixed(2)}R, כלומר נטו ≈ ${([1.5,2.5,4][i]-s.cr).toFixed(2)}R.`}));
 if(inY(s.e)){const ok=[[lx,y(R.px)],[xs+10,y(s.e)],[xs+60,inY(s.tp[0])?y(s.tp[0]):y(s.e)],[xe-10,inY(s.tp[1])?y(s.tp[1]):y(s.e)]],bad=[[xs+10,y(s.e)],[xs+48,inY(s.s)?y(s.s):y(s.e)]];
  const pk=note({pen:'exit',t:'מסלול הצלחה',what:'כניסה ואז TP1 ו-TP2.',why:'מראה את הדרך שהתרחיש צריך לעבור, לא תחזית מחיר.',how:`הערכת המנוע לתרחיש הזה: ${s.p}% מתוך 4 התרחישים (הערכה יחסית, לא סטטיסטיקה).`});
  const fk=note({pen:'exit',t:'מסלול כישלון',what:'כניסה ואז הסטופ.',why:'מה קורה אם התרחיש לא מתממש.',how:`הפסד בסטופ ≈ −${(1+s.cr).toFixed(2)}R כולל עלות מסחר.`});
  ex+=dtStroke(dtPoly(ok,95,.8),'dt-pen pen-exit',pk,'stroke-width="1.8" stroke-dasharray="7 5" fill="none"')+dtStroke(dtPoly(bad,96,.8),'dt-pen pen-exit dt-fail',fk,'stroke-width="1.8" stroke-dasharray="2 5" fill="none"');}
 /* ----- הרכבה: נייר בסיס + דפים שקופים ----- */
 const sheet=(k,body,depth)=>{const tx=W-70-(depth-1)*92;const st=P.sheets[k],d=DT_SHEETS.find(x=>x.k===k);return `<g class="dt-sheet ${st.on?'':'dt-lifted'}" data-k="${k}" style="--d:${depth};opacity:${st.op/100}"><rect x="2" y="2" width="${W-4}" height="${H-4}" rx="3" class="dt-trace"/><path d="${dtRect(tx-84,3,88,15,depth*13)}" class="dt-tabbox"/><text x="${tx}" y="14" class="dt-tab pen-${k}-t" text-anchor="end">${d.n}</text>${body}</g>`;};
 const defs=`<defs><pattern id="dtMm1" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M5 0 L0 0 0 5" class="dt-mm1"/></pattern><pattern id="dtMm" width="25" height="25" patternUnits="userSpaceOnUse"><rect width="25" height="25" fill="url(#dtMm1)"/><path d="M25 0 L0 0 0 25" class="dt-mm5"/></pattern></defs>`;
 const ready=DT_SHEETS.filter(x=>x.ready),body={scan,exit:ex};
 const svg=`<svg viewBox="0 0 ${W} ${H}" class="dt-svg" role="img" aria-label="גרף שעה בסגנון שולחן שרטוט">${defs}<g class="dt-base">${base}</g>${ready.map((x,i)=>sheet(x.k,body[x.k]||'',i+1)).join('')}</svg>`;
 const bar=`<div class="dt-bar"><div class="dt-seg"><button class="${P.mode==='paper'?'on':''}" onclick="dtMode('paper')">נייר</button><button class="${P.mode==='bp'?'on':''}" onclick="dtMode('bp')">שרטוט כחול</button></div>
  <button class="mini-btn ${DT.focus?'on':''}" onclick="dtFocus()" title="מסתיר את כל הדפים ומשאיר רק נרות">🎯 פוקוס</button><button class="mini-btn ${P.save?'on':''}" onclick="dtSave()" title="מכבה הנפשות ופרלקסה">🔋 חסוך סוללה</button>
  ${typeof DeviceOrientationEvent!=='undefined'&&typeof DeviceOrientationEvent.requestPermission==='function'&&!DT.tilt?'<button class="mini-btn" onclick="dtTilt()">📐 הפעל הטיה</button>':''}</div>
  <div class="dt-sheets">${ready.map(x=>{const st=P.sheets[x.k];return `<div class="dt-sh" data-k="${x.k}"><span class="dt-dot pen-${x.k}-bg"></span><b>${x.n}</b><span class="muted small">${x.pen}</span><button class="mini-btn" onclick="dtLift('${x.k}')">${st.on?'הרם את הדף':'הנח את הדף'}</button><input type="range" min="15" max="100" value="${st.op}" aria-label="שקיפות ${x.n}" oninput="dtOp('${x.k}',this.value,0)" onchange="dtOp('${x.k}',this.value,1)"></div>`;}).join('')}
  <div class="muted small">בשלבים הבאים: ${DT_SHEETS.filter(x=>!x.ready).map(x=>x.n).join(', ')}.</div></div>`;
 return `<div class="dt-desk dt-${P.mode} ${DT.focus?'dt-focus':''} ${P.save||dtReduced()?'dt-still':''}">${bar}
  <div class="dt-stage" onpointerdown="dtDrag(event,1)" onpointermove="dtDrag(event,0)" onpointerup="dtDrag(event,2)" onpointerleave="dtDrag(event,2)">${svg}</div>
  <div class="dt-note" id="dtNote"><i>לחץ על כל נר, קו או רמה כדי לראות מה הוא, למה צויר שם ואיך חושב.</i></div>
  <div class="dt-legend"><i>נר חלול = עלה, נר מלא = ירד. כחול דיו = סורק (ממוצעים ${MAP.join('/')} ורמות). גרפיט = תכנון יציאה. הקווים הם תכנון ולא תחזית מחיר.</i></div></div>`;}

/* ---------- פעולות. משנות את ה-DOM ישירות (בלי לצייר מחדש) ושומרות העדפה ---------- */
function dtDesks(){return document.querySelectorAll('.dt-desk');}
function dtMode(m){const P=dtPref();P.mode=m==='bp'?'bp':'paper';saveData();dtDesks().forEach(d=>{d.classList.toggle('dt-bp',P.mode==='bp');d.classList.toggle('dt-paper',P.mode==='paper');d.querySelectorAll('.dt-seg button').forEach((b,i)=>b.classList.toggle('on',(i===1)===(P.mode==='bp')));});}
function dtLift(k){const st=dtPref().sheets[k];st.on=st.on?0:1;saveData();document.querySelectorAll(`.dt-sheet[data-k="${k}"]`).forEach(g=>g.classList.toggle('dt-lifted',!st.on));document.querySelectorAll(`.dt-sh[data-k="${k}"] button`).forEach(b=>b.textContent=st.on?'הרם את הדף':'הנח את הדף');}
function dtOp(k,v,save){const st=dtPref().sheets[k];st.op=Math.max(15,Math.min(100,+v||100));document.querySelectorAll(`.dt-sheet[data-k="${k}"]`).forEach(g=>g.style.opacity=st.op/100);if(save)saveData();}
function dtFocus(){DT.focus=!DT.focus;dtDesks().forEach(d=>d.classList.toggle('dt-focus',DT.focus));document.querySelectorAll('.dt-bar button[onclick="dtFocus()"]').forEach(b=>b.classList.toggle('on',DT.focus));}
function dtSave(){const P=dtPref();P.save=P.save?0:1;saveData();dtDesks().forEach(d=>{d.classList.toggle('dt-still',!!P.save||dtReduced());dtPar(d,0,0);});document.querySelectorAll('.dt-bar button[onclick="dtSave()"]').forEach(b=>b.classList.toggle('on',!!P.save));toast(P.save?'חסוך סוללה: הנפשות ופרלקסה כבויות':'הנפשות ופרלקסה פועלות');}
function dtNote(k){const n=DT.notes[k],b=$('dtNote');if(!n||!b)return;const sh=DT_SHEETS.find(x=>x.k===n.pen);
 b.innerHTML=`<div class="dt-nt"><span class="dt-dot pen-${n.pen}-bg"></span><b>${n.t}</b>${sh?` <span class="muted small">· ${sh.n}</span>`:''}</div><div><b>מה זה:</b> <i>${n.what}</i></div><div><b>למה כאן:</b> <i>${n.why}</i></div><div><b>איך חושב:</b> <i>${n.how}</i></div>`;}
/* ---------- פרלקסה: הטיית המכשיר, ובלי חיישן גרירה באצבע ---------- */
function dtPar(d,x,y){d.style.setProperty('--dx',x.toFixed(3));d.style.setProperty('--dy',y.toFixed(3));}
function dtParOk(){return !dtPref().save&&!dtReduced();}
function dtOrient(e){if(!dtParOk()||e.gamma==null)return;DT.tilt=true;DT.tv={x:Math.max(-1,Math.min(1,e.gamma/20)),y:Math.max(-1,Math.min(1,((e.beta||45)-45)/20))};
 if(!DT.raf)DT.raf=requestAnimationFrame(()=>{DT.raf=0;dtDesks().forEach(d=>dtPar(d,DT.tv.x,DT.tv.y));});}
function dtTilt(){try{DeviceOrientationEvent.requestPermission().then(r=>{if(r==='granted'){DT.tilt=true;toast('הטיה פועלת');}else toast('בלי הרשאה: אפשר לגרור באצבע על הגרף');}).catch(()=>toast('ההטיה לא זמינה: אפשר לגרור באצבע על הגרף'));}catch(e){}}
function dtDrag(e,ph){if(DT.tilt||!dtParOk())return;const d=e.currentTarget.closest('.dt-desk');if(!d)return;
 if(ph===1){DT.drag={x:e.clientX,y:e.clientY};return;}if(!DT.drag)return;
 if(ph===2){DT.drag=null;dtPar(d,0,0);return;}dtPar(d,Math.max(-1,Math.min(1,(e.clientX-DT.drag.x)/60)),Math.max(-1,Math.min(1,(e.clientY-DT.drag.y)/60)));}
function dtInit(){if(typeof window!=='undefined'&&'DeviceOrientationEvent' in window)window.addEventListener('deviceorientation',dtOrient);}
