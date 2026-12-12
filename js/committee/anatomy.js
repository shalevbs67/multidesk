/* ועדה · "אנטומיה": תצוגה תלת-ממדית מפורקת (exploded view) של תרחיש מסחר, עד הנתון הגולמי.
   שני חלקים:
   1. רכיב גנרי (anx*): מקבל עץ של צמתים {id, name, w, tone, kind, text, key, badge, proof, raw, children} ומצייר אותו.
      tone: 'core' | 'pro' | 'con' | 'neu'. w = משקל (עובי הלוח). key = מזהה לשליפה בג׳נגה (אם הצומת נשלף).
      kind = "מה זה?" (משפט אחד). proof = {inputs:[[שם,ערך]], formula, numbers, chart}. raw = {cols, rows}.
      בהמשך אפשר להזין אותו בכל אובייקט במערכת (איתות, עסקה סגורה, אירוע) בלי לשנות את הרכיב.
   2. בונה העץ לתרחיש (anxScenTree): מתוך lvBuild (נרות והקשר) ו-cmtCore (הגורמים R עם rd, w, side).
      ג׳נגה = הרצה מחדש של cmtCore עם opt.skip, כלומר חישוב אמיתי ולא אנימציה.
   CSS 3D בלבד, בלי ספריות. מתג בעמוד הניסויים: expOn('anatomy'). */

const ANX={path:['root'],sel:null,rx:-14,ry:22,zoom:1,ex:.75,pulled:[],forKey:'',ptr:new Map(),g:null,raf:0,what:false,cache:{}};
function anxPref(){const p=appData.anx||(appData.anx={});return p;}
const anxReduced=()=>!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);

/* ===================== 1. הרכיב הגנרי ===================== */
function anxFind(T,path){let n=T;const out=[n];for(let i=1;i<path.length;i++){const c=(n.children||[]).find(x=>x.id===path[i]);if(!c)break;n=c;out.push(n);}return out;}
function anxToneTxt(t){return t==='pro'?'בעד':t==='con'?'נגד':t==='neu'?'נייטרלי':'';}
function anxW(w){return w==null?'':(w>0?'+':'')+w;}
/* לוח אחד. i=0 הגוף המרכזי, i>0 ילד. עובי = |w| (פיקסלים, עד 22) */
function anxSlab(n,i,cnt,core,hasKids,pulled,wc){const th=Math.max(2,Math.min(22,Math.abs(n.w||0)+2)),wide=!!(core&&(n.proof||n.raw));
 const cx=hasKids?(wc?50:170):0,c=(cnt+1)/2,step=cnt>5?54:cnt>3?96:110,cmp=!core&&cnt>5;
 const tx=core?cx:(wc?-230:-170),ty=core?0:(i-c)*step,tz=core?50:-i*26;
 const body=core&&n.proof?anxProofHtml(n.proof):core&&n.raw?anxRawHtml(n.raw):`<div class="anx-tx">${esc(n.text||'')}</div>`;
 return `<div class="anx-slab anx-t-${n.tone||'neu'} ${core?'anx-core':''} ${cmp?'anx-compact':''} ${wide?'anx-wide':''} ${pulled?'anx-pulled':''}" data-id="${esc(n.id)}" ${n.key!=null?`data-key="${n.key}"`:''}
  style="--cx:${cx};--tx:${tx};--ty:${ty};--tz:${tz};--th:${th}">
  <div class="anx-face"><div class="anx-h"><b>${esc(n.name)}</b>${n.w!=null&&!(core&&n.tone==='core')?`<span class="anx-w">${anxW(n.w)}</span>`:''}${n.badge?anxBadge(n.badge):''}</div>${body}${pulled?'<div class="anx-tag">נשלף</div>':''}</div>
  <div class="anx-edge" style="height:${th}px"></div></div>`;}
function anxBadge(b){return `<span class="anx-badge anx-v-${b.v==='לבצע'?'go':b.v==='לוותר'?'no':'wait'}">${esc(b.v)} · ${b.score}</span>`;}
function anxProofHtml(p){return `<div class="anx-proof">${p.chart?anxMini(p.chart):''}
 ${p.inputs&&p.inputs.length?`<div class="anx-kv">${p.inputs.map(([k,v])=>`<div><span>${esc(k)}</span><b dir="ltr">${v}</b></div>`).join('')}</div>`:''}
 ${p.formula?`<div class="anx-f"><span>נוסחה</span> ${p.formula}</div>`:''}${p.numbers?`<div class="anx-f"><span>במספרים</span> <span dir="ltr">${p.numbers}</span></div>`:''}</div>`;}
function anxRawHtml(r){return `<div class="anx-raw"><table><thead><tr>${r.cols.map(c=>`<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${r.rows.map(row=>`<tr>${row.map(v=>`<td dir="ltr">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>${r.note?`<div class="anx-note">${esc(r.note)}</div>`:''}</div>`;}
/* מיני-גרף SVG: נרות אמיתיים באפור, מה שרלוונטי בזהב */
function anxMini(C){const B=C.bars.slice(-48),W=400,H=140,pd=8,off=C.bars.length-B.length;let hi=-Infinity,lo=Infinity;B.forEach(b=>{hi=Math.max(hi,b.h);lo=Math.min(lo,b.l);});
 (C.lines||[]).forEach(l=>{if(l.v>0&&Math.abs(l.v-(hi+lo)/2)<(hi-lo)*1.5){hi=Math.max(hi,l.v);lo=Math.min(lo,l.v);}});(C.series||[]).forEach(s=>s.a.slice(off).forEach(v=>{if(v!=null&&isFinite(v)&&Math.abs(v-(hi+lo)/2)<(hi-lo)*1.5){hi=Math.max(hi,v);lo=Math.min(lo,v);}}));
 const sp=(hi-lo)||1;hi+=sp*.06;lo-=sp*.06;const y=v=>pd+(hi-v)/(hi-lo)*(H-2*pd),cw=(W-60)/B.length,x=i=>4+i*cw+cw/2;let g='';
 B.forEach((b,i)=>{const up=b.c>=b.o;g+=`<line x1="${x(i).toFixed(1)}" x2="${x(i).toFixed(1)}" y1="${y(b.h).toFixed(1)}" y2="${y(b.l).toFixed(1)}" class="anx-wk"/><rect x="${(x(i)-cw*.32).toFixed(1)}" y="${Math.min(y(b.o),y(b.c)).toFixed(1)}" width="${(cw*.64).toFixed(1)}" height="${Math.max(1,Math.abs(y(b.o)-y(b.c))).toFixed(1)}" class="${up?'anx-up':'anx-dn'}"/>`;});
 (C.series||[]).forEach(s=>{let d='';s.a.slice(off).forEach((v,i)=>{if(v==null||!isFinite(v)||v<lo||v>hi)return;d+=(d?'L':'M')+x(i).toFixed(1)+' '+y(v).toFixed(1)+' ';});if(d)g+=`<path d="${d}" class="${s.hl?'anx-gold':'anx-ser'}"/>`+(s.label?`<text x="${W-54}" y="${(y(s.a[s.a.length-1])+3).toFixed(1)}" class="anx-lt ${s.hl?'anx-gt':''}">${esc(s.label)}</text>`:'');});
 (C.lines||[]).forEach(l=>{if(!(l.v>lo&&l.v<hi))return;g+=`<line x1="4" x2="${W-58}" y1="${y(l.v).toFixed(1)}" y2="${y(l.v).toFixed(1)}" class="${l.hl?'anx-gold':'anx-lvl'}" ${l.hl?'':'stroke-dasharray="4 3"'}/><text x="${W-54}" y="${(y(l.v)+3).toFixed(1)}" class="anx-lt ${l.hl?'anx-gt':''}">${esc(l.label||fmtP(l.v))}</text>`;});
 return `<svg viewBox="0 0 ${W} ${H}" class="anx-mini" role="img" aria-label="מיני גרף">${g}</svg>`;}

/* הבמה: ענף פעיל בלבד (גוף + ילדים), לכל היותר כ-30 אלמנטים תלת-ממדיים */
function anxStage(T,opts){opts=opts||{};const chain=anxFind(T,ANX.path),N=chain[chain.length-1],kids=N.children||[],P=new Set(ANX.pulled.map(String));
 const crumbs=chain.map((n,i)=>`<button class="anx-crumb ${i===chain.length-1?'on':''}" onclick="anxGo(${i})">${esc(n.short||n.name)}</button>`).join('<span class="anx-sep">›</span>');
 const wc=!!(N.proof||N.raw),slabs=anxSlab(N,0,kids.length,true,kids.length>0,false,wc)+kids.map((k,i)=>anxSlab(k,i+1,kids.length,false,true,k.key!=null&&P.has(String(k.key)),wc)).join('');
 const sel=ANX.sel&&kids.find(k=>k.id===ANX.sel)||N,pf=anxPref();
 return `<div class="anx-bar"><div class="anx-crumbs">${crumbs}</div>
  <div class="anx-ctl"><label class="small">מידת פירוק <input type="range" min="0" max="1" step="0.05" value="${ANX.ex}" oninput="anxEx(this.value)"></label>
  <button class="mini-btn" onclick="anxImplode()">⤺ הרכב מחדש</button><button class="mini-btn ${pf.dark?'on':''}" onclick="anxPrefT('dark')">🌙 מצב כהה</button><button class="mini-btn ${pf.save?'on':''}" onclick="anxPrefT('save')">🔋 חסוך סוללה</button></div></div>
  ${opts.jenga||''}
  <div class="anx-stage" id="anxStage" onpointerdown="anxDown(event)" onpointermove="anxMove(event)" onpointerup="anxUp(event)" onpointercancel="anxUp(event)" onwheel="anxWheel(event)">
   <div class="anx-rig" id="anxRig" style="--rx:${ANX.rx}deg;--ry:${ANX.ry}deg;--zoom:${ANX.zoom};--ex:${ANX.ex}">${slabs}</div></div>
  <div class="anx-hint muted small">גרירה = סיבוב · צביטה או גלגלת = זום · לחיצה = בחירה, לחיצה שנייה = פירוק${kids.some(k=>k.key!=null)?' · גרירת גורם הצידה = שליפה (ג׳נגה)':''}</div>
  ${anxDetail(sel,sel!==N,P)}`;}
function anxDetail(n,isKid,P){const pf=anxPref(),pulled=n.key!=null&&P.has(String(n.key));
 return `<div class="anx-detail"><div class="anx-h"><b>${esc(n.name)}</b>${n.w!=null?`<span class="anx-w">${anxW(n.w)} נק׳</span>`:''}${n.tone&&n.tone!=='core'?`<span class="anx-tone anx-${n.tone}">${anxToneTxt(n.tone)}</span>`:''}</div>
  ${n.text&&!n.proof&&!n.raw?`<p>${esc(n.text)}</p>`:''}${ANX.what&&n.kind?`<p class="anx-what">💡 ${esc(n.kind)}</p>`:''}
  <div class="anx-acts"><button class="mini-btn ${ANX.what?'on':''}" onclick="anxWhat()">מה זה?</button>
   ${isKid&&(n.children||[]).length?`<button class="mini-btn" onclick="anxDrill('${esc(n.id)}')">פרק ↓</button>`:''}
   ${n.key!=null?`<button class="mini-btn" onclick="anxPull(${n.key})">${pulled?'הדק חזרה':'שלוף (ג׳נגה)'}</button>`:''}
   ${pf.mute?'':`<button class="mini-btn ${pf.speak?'on':''}" onclick="anxPrefT('speak')" title="הקראה בעברית">🔈 ${pf.speak?'הקראה פועלת':'הקראה'}</button>`}
   <button class="mini-btn" onclick="anxPrefT('mute')">${pf.mute?'החזר כפתור הקראה':'כבה הקראה לגמרי'}</button></div></div>`;}

/* ----- אינטראקציה: סיבוב, זום, בחירה, פירוק, שליפה ----- */
function anxRig(){const r=$('anxRig');if(!r)return;if(ANX.raf)return;ANX.raf=requestAnimationFrame(()=>{ANX.raf=0;r.style.setProperty('--rx',ANX.rx+'deg');r.style.setProperty('--ry',ANX.ry+'deg');r.style.setProperty('--zoom',ANX.zoom);r.style.setProperty('--ex',ANX.ex);});}
function anxEx(v){ANX.ex=Math.max(0,Math.min(1,+v));anxRig();}
function anxImplode(){ANX.path=['root'];ANX.sel=null;ANX.ex=0;agRender();}
function anxGo(i){ANX.path=ANX.path.slice(0,i+1);ANX.sel=null;if(ANX.path.length<4){ANX.rx=-14;ANX.ry=22;}agRender();}
function anxWhat(){ANX.what=!ANX.what;agRender();if(ANX.what)anxSay();}
function anxDrill(id){ANX.path.push(id);ANX.sel=null;if(ANX.ex<.3)ANX.ex=.75;if(ANX.path.length>=4){ANX.rx=-4;ANX.ry=8;}agRender();anxSay();}
function anxPrefT(k){const p=anxPref();p[k]=p[k]?0:1;if(k==='mute'&&p.mute)p.speak=0;if(k==='speak'&&!p.speak)try{speechSynthesis.cancel();}catch(e){}saveData();agRender();if(k==='speak'&&p.speak)anxSay();}
function anxSel(id){ANX.sel=ANX.sel===id?null:id;const st=$('anxStage');if(st)st.querySelectorAll('.anx-slab').forEach(s=>{const me=s.dataset.id===ANX.sel;s.classList.toggle('anx-focus',me);s.classList.toggle('anx-dim',!!ANX.sel&&!me&&!s.classList.contains('anx-core'));});
 const T=ANX.tree;if(!T)return;const chain=anxFind(T,ANX.path),N=chain[chain.length-1],n=ANX.sel&&(N.children||[]).find(k=>k.id===ANX.sel)||N,d=document.querySelector('.anx-detail');if(d)d.outerHTML=anxDetail(n,n!==N,new Set(ANX.pulled.map(String)));anxSay();}
function anxPull(key){const k=String(key),i=ANX.pulled.map(String).indexOf(k);if(i>=0)ANX.pulled.splice(i,1);else ANX.pulled.push(+key);agRender();}
function anxDown(e){const st=e.currentTarget;try{st.setPointerCapture(e.pointerId);}catch(x){}ANX.ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});
 const slab=e.target.closest&&e.target.closest('.anx-slab');
 if(ANX.ptr.size===2){const [a,b]=[...ANX.ptr.values()];ANX.g={mode:'pinch',d:Math.hypot(a.x-b.x,a.y-b.y),z:ANX.zoom};return;}
 ANX.g={mode:slab?'slab':'rot',slab,x:e.clientX,y:e.clientY,rx:ANX.rx,ry:ANX.ry,moved:0};}
function anxMove(e){if(!ANX.ptr.has(e.pointerId)||!ANX.g)return;ANX.ptr.set(e.pointerId,{x:e.clientX,y:e.clientY});const g=ANX.g;
 if(g.mode==='pinch'&&ANX.ptr.size===2){const [a,b]=[...ANX.ptr.values()];ANX.zoom=Math.max(.5,Math.min(2,g.z*Math.hypot(a.x-b.x,a.y-b.y)/(g.d||1)));anxRig();return;}
 const dx=e.clientX-g.x,dy=e.clientY-g.y;g.moved=Math.max(g.moved,Math.hypot(dx,dy));
 if(g.mode==='slab'&&g.slab&&g.slab.dataset.key!=null&&Math.abs(dx)>Math.abs(dy)){g.slab.style.setProperty('--drag',dx);g.slab.classList.add('anx-dragging');return;}
 if(g.mode==='rot'||(g.mode==='slab'&&g.moved>12)){ANX.rx=Math.max(-70,Math.min(70,g.rx-dy*.35));ANX.ry=g.ry+dx*.35;anxRig();}}
function anxUp(e){ANX.ptr.delete(e.pointerId);const g=ANX.g;if(!g)return;if(ANX.ptr.size)return;ANX.g=null;
 if(g.mode==='slab'&&g.slab){const dx=+(g.slab.style.getPropertyValue('--drag')||0);g.slab.style.removeProperty('--drag');g.slab.classList.remove('anx-dragging');
  if(g.slab.dataset.key!=null&&Math.abs(dx)>70){anxPull(g.slab.dataset.key);return;}
  if(g.moved<10){const id=g.slab.dataset.id;if(g.slab.classList.contains('anx-core'))return;if(ANX.sel===id)anxDrill(id);else anxSel(id);}}}
function anxWheel(e){e.preventDefault();ANX.zoom=Math.max(.5,Math.min(2,ANX.zoom*(e.deltaY>0?.92:1.08)));anxRig();}
/* התאמה לרוחב המסך: מחושב אחרי הציור */
function anxAfter(){const st=$('anxStage'),r=$('anxRig');if(!st||!r)return;r.style.setProperty('--fit',Math.max(.48,Math.min(1.15,st.clientWidth/640)).toFixed(3));
 const pf=anxPref();st.closest('.anx-root').classList.toggle('anx-still',!!pf.save||anxReduced());}
/* הקראה: speechSynthesis של הדפדפן, בעברית, בלי שרת. כבויה כברירת מחדל */
function anxSay(){const pf=anxPref();if(!pf.speak||pf.mute||typeof speechSynthesis==='undefined'||!ANX.tree)return;
 const chain=anxFind(ANX.tree,ANX.path),N=chain[chain.length-1],n=ANX.sel&&(N.children||[]).find(k=>k.id===ANX.sel)||N;
 const t=[n.name,n.w!=null?'משקל '+n.w+' נקודות':'',n.text&&!n.proof?n.text:'',ANX.what?n.kind:'',n.proof&&n.proof.formula?String(n.proof.formula).replace(/<[^>]+>/g,''):''].filter(Boolean).join('. ');
 try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='he-IL';const v=speechSynthesis.getVoices().find(v=>/^he/i.test(v.lang));if(v)u.voice=v;speechSynthesis.speak(u);}catch(e){}}

/* ===================== 2. התרחיש כעץ ===================== */
const ANX_RD={1:['טכני','שיטת ניתוח: בדיקה טכנית של הגרף עצמו (מגמות, ממוצעים, RSI, רמות). שואלת אם המחיר תומך בעסקה.'],
 2:['מאקרו ואירועים','שיטת ניתוח: הרקע הכלכלי מניתוח הבוקר (ריבית, דולר, תשואות) ואירועים מתוזמנים שיכולים להקפיץ את המחיר.'],
 3:['תרחישי הבוקר','הערכה: משווה לתרחישים של ניתוח הבוקר, איזה כיוון סביר יותר לפי הניתוח היומי.'],
 4:['סיכון וגיאומטריה','ניהול סיכונים: בודק את מבנה העסקה עצמה: יחס סיכון/סיכוי, מרחק הסטופ ומרחק הכניסה מהמחיר.']};
const ANX_F={ma:['סדר הממוצעים','אינדיקטור: ממוצעים נעים 7/13/50/200/400/800. בודק אם המחיר והממוצעים מסודרים בכיוון העסקה.'],
 stretch:['מתיחה מ-EMA50','מדד: כמה רחוק המחיר מהממוצע, ביחידות ATR (התנודה הממוצעת לנר). רחוק מדי = רדיפה אחרי המחיר.'],
 trend4:['מגמה ב-4 שעות','שיטת ניתוח: כיוון המגמה לפי המחיר מול הממוצעים 20 ו-50 בנרות של 4 שעות.'],
 trend1:['מגמה בשעתי','שיטת ניתוח: כיוון המגמה לפי המחיר מול הממוצעים 20 ו-50 בנרות של שעה.'],
 e200:['ממוצע 200 (4 שעות)','אינדיקטור: ממוצע נע של 200 נרות 4 שעות, קו המגמה הארוכה.'],
 rsi:['RSI שעתי','אינדיקטור מומנטום (0 עד 100): מעל 70 קנוי-יתר, מתחת ל-30 מכור-יתר.'],
 obs:['רמות בדרך ליעד','שיטת ניתוח: תמיכות והתנגדויות בין הכניסה ליעד, שבהן המחיר עלול להיעצר.'],
 prot:['הגנה על הסטופ','שיטת ניתוח: האם יש רמה בין הכניסה לסטופ שמגינה עליו.'],
 fib:['פיבונאצ׳י','שיטת ניתוח: רמות תיקון (38.2%, 50%, 61.8%) של המהלך האחרון.'],
 macro:['רקע כלכלי','מדד איכותי מניתוח הבוקר: גורמים כלכליים והשפעתם על הנכס.'],
 event:['אירועים קרובים','לוח אירועים: הודעות כלכליות מתוזמנות (ריבית, אינפלציה, תעסוקה) שמזיזות שווקים.'],
 scen:['תרחיש הבוקר','הערכה של ניתוח הבוקר: סיכוי לתרחיש השורי מול הדובי.'],
 morning:['פסק ניתוח הבוקר','הערכה: ההמלצה הכללית של ניתוח הבוקר לנכס (לבצע / לחכות / לוותר).'],
 side:['תקינות העסקה','בדיקה: הסטופ והיעד בצדדים הנכונים של הכניסה.'],
 rr:['יחס סיכון/סיכוי','מדד: כמה אפשר להרוויח ביחס למה שמסכנים (מרחק ליעד ÷ מרחק לסטופ).'],
 stop:['מרחק הסטופ','מדד: מרחק הסטופ ביחידות ATR. צמוד מדי = תנודה רגילה מוציאה מהעסקה.'],
 dist:['מרחק הכניסה','מדד: כמה רחוקה הכניסה מהמחיר הנוכחי, ביחידות ATR.'],
 size:['גודל פוזיציה','מדד: כמה אחוז מהחשבון בסיכון בכמות שהוזנה.'],riskstate:['כללי ההגנה','בדיקה: האם כללי "הגנה על ההון" במצב עצירה.']};
function anxBarsT(raw,n,extra){return raw.slice(-n).map((b,i,A)=>[new Date(b.t).toLocaleString('he-IL',{timeZone:'Asia/Jerusalem',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}),fmtP(b.o),fmtP(b.h),fmtP(b.l),fmtP(b.c),...(extra||[]).map(a=>{const v=a[a.length-A.length+i];return v==null||!isFinite(v)?'-':fmtP(v);})]);}
const ANX_BC=['זמן','פתיחה','גבוה','נמוך','סגירה'];
const anxM=t=>`<span dir="ltr" class="anx-m">${t}</span>`; /* ביטוי מתמטי משמאל לימין, כדי שהסימנים לא יתהפכו בעברית */
/* הוכחה + נתון גולמי לכל גורם, מאותם נתונים ש-cmtCore קיבל */
function anxProof(f,s,R){const ctx=R.ctx,h1=ctx.h1,h4=ctx.h4,inp=s.Pin,L=inp.dir==='long'?1:-1,atr=h1.atr,A=AG.d&&AG.d.assets&&AG.d.assets[R.a],noAna=!!R.cmOpt.noAna,C1=h1.raw.map(b=>b.c),C4=h4.raw.map(b=>b.c),src=esc(R.src);
 const lvAll=()=>[...h1.res.map(x=>[x.p,'H1']),...h1.sup.map(x=>[x.p,'H1']),...h4.res.map(x=>[x.p,'H4']),...h4.sup.map(x=>[x.p,'H4'])].concat(noAna?[]:pvAnaLevels(A).map(v=>[v,'ניתוח הבוקר']));
 const EST=[['E',inp.e],['SL',inp.s],['T',inp.t]].map(([l,v])=>({v,label:l+' '+fmtP(v),hl:true}));
 switch(f.id){
 case 'trend4':case 'trend1':{const H=f.id==='trend4'?h4:h1,C=f.id==='trend4'?C4:C1,e20=ema(C,20),e50=ema(C,50),n=C.length-1,tf=f.id==='trend4'?'4 שעות':'שעה';
  return {p:{inputs:[['מחיר',fmtP(H.price)],['EMA20',fmtP(e20[n])],['EMA50',fmtP(e50[n])],['מגמה',esc(H.trend)]],formula:`עולה אם ${anxM('מחיר &gt; EMA20 &gt; EMA50')} · יורד אם ${anxM('מחיר &lt; EMA20 &lt; EMA50')} · אחרת דשדוש (נרות ${tf})`,
   numbers:`${fmtP(H.price)} ${H.price>e20[n]?'>':'<'} ${fmtP(e20[n])} ${e20[n]>e50[n]?'>':'<'} ${fmtP(e50[n])}`,chart:{bars:H.raw,series:[{a:e20,label:'EMA20',hl:true},{a:e50,label:'EMA50',hl:true}]}},raw:{cols:[...ANX_BC,'EMA20','EMA50'],rows:anxBarsT(H.raw,10,[e20,e50]),note:'מקור: '+src}};}
 case 'e200':{const e=ema(C4,200);return {p:{inputs:[['מחיר',fmtP(ctx.live)],['EMA200 (4 שעות)',fmtP(ctx.e200)]],formula:'המחיר בצד של ממוצע 200 שמתאים לכיוון העסקה = בעד (+9), אחרת נגד (−9)',numbers:`${fmtP(ctx.live)} ${ctx.live>ctx.e200?'>':'<'} ${fmtP(ctx.e200)}`,chart:{bars:h4.raw,series:[{a:e,label:'EMA200',hl:true}]}},raw:{cols:[...ANX_BC,'EMA200'],rows:anxBarsT(h4.raw,10,[e]),note:'מקור: '+src}};}
 case 'rsi':{const r=rsiA(C1,14);return {p:{inputs:[['RSI(14) שעתי',h1.rsi.toFixed(1)],['כיוון',L>0?'לונג':'שורט']],formula:anxM('RSI = 100 − 100 ÷ (1 + RS)')+', כאשר RS = ממוצע עליות ÷ ממוצע ירידות ב-14 נרות (החלקת וויילדר). לונג: מעל 70 נגד (−8), מתחת ל-38 בעד (+5). שורט: הפוך',numbers:`RSI = ${h1.rsi.toFixed(1)}`,chart:{bars:h1.raw}},raw:{cols:[...ANX_BC,'RSI'],rows:anxBarsT(h1.raw,10,[r]).map(row=>{row[5]=row[5]==='-'?'-':(+String(row[5]).replace(/,/g,'')).toFixed(1);return row;}),note:'מקור: '+src}};}
 case 'ma':{const M=ctx.ma,k1=maStackScore(M.h1,L),k4=maStackScore(M.h4,L),pt=k1.pts*.4+k4.pts*.6;
  return {p:{inputs:[['H1: ממוצעים בצד העסקה',`${k1.ab}/${k1.n}`],['H1: זוגות בסדר',`${k1.o}/${k1.tot}`],['H4: ממוצעים בצד העסקה',`${k4.ab}/${k4.n}`],['H4: זוגות בסדר',`${k4.o}/${k4.tot}`]],
   formula:'ציון לטיים-פריים = '+anxM('((בצד העסקה ÷ כולם − 0.5) × 2 + (זוגות בסדר ÷ כל הזוגות − 0.5) × 2) ÷ 2')+' · כולל = '+anxM('0.4 × H1 + 0.6 × H4')+' · בעד מ-0.4, נגד עד −0.4',numbers:`0.4 × ${k1.pts.toFixed(2)} + 0.6 × ${k4.pts.toFixed(2)} = ${pt.toFixed(2)}`,
   chart:{bars:h1.raw,series:M.h1.rows.filter(r=>r.ok).map(r=>({a:r.a,label:'EMA'+r.p,hl:r.p===50||r.p===200}))}},raw:{cols:['ממוצע','H1','H4'],rows:M.h1.rows.map((r,i)=>['EMA'+r.p,r.ok?fmtP(r.v):'-',M.h4.rows[i].ok?fmtP(M.h4.rows[i].v):'-']),note:'מקור: '+src}};}
 case 'stretch':{const e50=ctx.ma.h1.rows[2];return {p:{inputs:[['מחיר',fmtP(h1.price)],['EMA50 שעתי',fmtP(e50.v)],['ATR שעתי',fmtP(atr)]],formula:anxM('|מחיר − EMA50| ÷ ATR')+' · מעל 3 בכיוון העסקה = רדיפה (−4)',numbers:`|${fmtP(h1.price)} − ${fmtP(e50.v)}| ÷ ${fmtP(atr)} = ${(Math.abs(h1.price-e50.v)/atr).toFixed(2)}`,chart:{bars:h1.raw,series:[{a:e50.a,label:'EMA50',hl:true}]}},raw:{cols:[...ANX_BC,'EMA50'],rows:anxBarsT(h1.raw,10,[e50.a]),note:'מקור: '+src}};}
 case 'obs':{const lo=Math.min(inp.e,inp.t),hi=Math.max(inp.e,inp.t),all=lvAll(),ob=all.filter(([v])=>v>lo+atr*.3&&v<hi-atr*.3);
  return {p:{inputs:[['כניסה',fmtP(inp.e)],['יעד',fmtP(inp.t)],['ATR שעתי',fmtP(atr)],['רמות בדרך',ob.length]],formula:'רמה היא מכשול אם היא בין הכניסה ליעד, במרחק של יותר מ-0.3 ATR משניהם · כל רמה −5, עד −12 · אין רמות = +6',numbers:ob.length?ob.slice(0,4).map(x=>fmtP(x[0])).join(', '):'אין',
   chart:{bars:h1.raw,lines:[...EST.filter(x=>x.label[0]!=='S'),...ob.slice(0,4).map(([v])=>({v,label:fmtP(v)}))]}},raw:{cols:['רמה','מקור','בדרך ליעד?'],rows:all.map(([v,sr])=>[fmtP(v),sr,v>lo+atr*.3&&v<hi-atr*.3?'כן':'לא']),note:'רמות H1/H4 = נקודות מפנה מקובצות (analyze)'}};}
 case 'prot':{const all=lvAll(),pr=all.filter(([v])=>L>0?(v<inp.e&&v>inp.s+atr*.15):(v>inp.e&&v<inp.s-atr*.15));
  return {p:{inputs:[['כניסה',fmtP(inp.e)],['סטופ',fmtP(inp.s)],['רמות מגינות',pr.length]],formula:'רמה מגינה אם היא בין הכניסה לסטופ ורחוקה מהסטופ יותר מ-0.15 ATR · יש = +6, אין = −5',numbers:pr.length?pr.map(x=>fmtP(x[0])).join(', '):'אין',
   chart:{bars:h1.raw,lines:[...EST.filter(x=>x.label[0]!=='T'),...pr.slice(0,4).map(([v])=>({v,label:fmtP(v)}))]}},raw:{cols:['רמה','מקור','מגינה?'],rows:all.map(([v,sr])=>[fmtP(v),sr,pr.some(x=>x[0]===v)?'כן':'לא'])}};}
 case 'fib':{const fl=h4.fib.lv,a4=h4.atr;return {p:{inputs:[['כניסה',fmtP(inp.e)],['ATR של 4 שעות',fmtP(a4)],['טווח',`${fmtP(h4.fib.lo)} – ${fmtP(h4.fib.hi)}`]],formula:anxM('|כניסה − רמת פיבו| ≤ 0.3 × ATR(4h)')+' = בעד (+4)',numbers:fl.map(v=>fmtP(v)).join(' · '),chart:{bars:h4.raw,lines:[{v:inp.e,label:'E',hl:true},...fl.map((v,i)=>({v,label:['38.2%','50%','61.8%'][i]}))]}},raw:{cols:['רמה','מחיר','מרחק מהכניסה (ATR)'],rows:fl.map((v,i)=>[['38.2%','50%','61.8%'][i],fmtP(v),(Math.abs(v-inp.e)/a4).toFixed(2)])}};}
 case 'macro':{const D=A&&!noAna?A.macro.drivers:[];return {p:{inputs:[['גורמים',D.length]],formula:'כל גורם חיובי = +1 ללונג (−1 לשורט), שלילי הפוך · הסכום מוגבל ל-±3 ומוכפל ב-4',numbers:D.length?D.map(d=>(d.impact==='חיובי'?'+':d.impact==='שלילי'?'−':'0')).join(' '):'אין ניתוח מאקרו'},raw:{cols:['גורם','השפעה'],rows:D.map(d=>[esc(d.n),esc(d.impact)]),note:'מקור: analyses.json (ניתוח הבוקר)'}};}
 case 'event':{const now=s.P.t,ev=cmtEvents(R.a).filter(x=>x.ts>now-36e5&&x.ts<now+(R.cmOpt.evH||24)*36e5);return {p:{inputs:[['חלון',(R.cmOpt.evH||24)+' שעות'],['אירועים בחלון',ev.length]],formula:'אירוע בהשפעה גבוהה בחלון = −10 · אין = +3',numbers:ev.length?esc(ev[0].e):'אין'},raw:{cols:['מתי','אירוע'],rows:cmtEvents(R.a).filter(x=>x.ts>now-864e5&&x.ts<now+3*864e5).map(x=>[fmtT(x.ts),esc(x.e)]),note:'לוח האירועים של המערכת + ניתוח הבוקר'}};}
 case 'scen':case 'morning':{const S=A&&!noAna?A.scenarios:[];return {p:{inputs:[['פסק הבוקר',A&&!noAna?esc(A.risk.verdict):'-']],formula:f.id==='scen'?'(סיכוי התרחיש בכיוון שלך − סיכוי ההפוך) × 0.4':'פסק "לחכות" בניתוח הבוקר = −4',numbers:S.map(x=>esc(x.n)+' '+x.p+'%').join(' · ')||'אין'},raw:{cols:['תרחיש','סיכוי','יעד'],rows:S.map(x=>[esc(x.n),x.p+'%',esc(x.target||'')]),note:'מקור: analyses.json'}};}
 case 'side':case 'rr':{const risk=Math.abs(inp.e-inp.s),rew=Math.abs(inp.t-inp.e);return {p:{inputs:[['כניסה',fmtP(inp.e)],['סטופ',fmtP(inp.s)],['יעד (TP2)',fmtP(inp.t)]],formula:'יחס = '+anxM('|יעד − כניסה| ÷ |כניסה − סטופ|')+' · מתחת ל-1: וטו · 1 עד 1.5: −9 · 1.5 עד 2: +5 · 2 עד 5: +12 · מעל 5: −3',numbers:`${fmtP(rew)} ÷ ${fmtP(risk)} = ${(rew/risk).toFixed(2)}`,chart:{bars:h1.raw,lines:EST}},raw:{cols:['','מחיר'],rows:[['כניסה',fmtP(inp.e)],['סטופ',fmtP(inp.s)],['יעד',fmtP(inp.t)],['סיכון',fmtP(risk)],['רווח אפשרי',fmtP(rew)]]}};}
 case 'stop':{const risk=Math.abs(inp.e-inp.s);return {p:{inputs:[['מרחק הסטופ',fmtP(risk)],['ATR שעתי',fmtP(atr)]],formula:anxM('מרחק ÷ ATR')+' · מתחת ל-0.8: צמוד (−12) · 0.8 עד 4: תקין (+6) · מעל 4: רחוק (−5)',numbers:`${fmtP(risk)} ÷ ${fmtP(atr)} = ${(risk/atr).toFixed(2)}`,chart:{bars:h1.raw,lines:EST.filter(x=>x.label[0]!=='T')}},raw:{cols:[...ANX_BC],rows:anxBarsT(h1.raw,10),note:'ATR = ממוצע הטווח האמיתי של 14 נרות'}};}
 case 'dist':return {p:{inputs:[['כניסה',fmtP(inp.e)],['מחיר',fmtP(ctx.live)],['ATR',fmtP(atr)]],formula:anxM('|כניסה − מחיר| ÷ ATR')+' · מעל 3 = פקודה ממתינה (0)',numbers:(Math.abs(inp.e-ctx.live)/atr).toFixed(2),chart:{bars:h1.raw,lines:[EST[0]]}},raw:{cols:['','ערך'],rows:[['כניסה',fmtP(inp.e)],['מחיר',fmtP(ctx.live)]]}};
 default:return {p:{inputs:[],formula:esc(f.txt)},raw:{cols:['פריט','ערך'],rows:[['משקל',f.w]]}};}}
function anxScenTree(R,si,P){const s=R.SC[si],rds=[1,2,3,4].map(rd=>{const F=P.R.filter(x=>x.rd===rd),sum=F.reduce((a,x)=>a+x.w,0);
  return {id:'rd'+rd,name:ANX_RD[rd][0],kind:ANX_RD[rd][1],w:sum,tone:sum>0?'pro':sum<0?'con':'neu',text:`${F.length} גורמים · סך הכול ${anxW(sum)} נקודות`,
   children:F.map(f=>{const nm=ANX_F[f.id]||[f.id||'גורם','גורם בוועדה'],pf=anxProof(f,s,R);
    return {id:'f'+f.k,key:f.k,name:nm[0],kind:nm[1],w:f.w,tone:f.side,text:f.txt,
     children:[{id:'p'+f.k,name:'חישוב',text:'הקלטים, הנוסחה והמספרים, עם מיני-גרף של נרות אמיתיים',kind:'הוכחה: הקלטים, הנוסחה והמספרים שמהם יצא הגורם, על נרות אמיתיים.',proof:pf.p,tone:'core',
      children:[{id:'r'+f.k,name:'נתון גולמי',text:'טבלת הערכים כפי שנמשכו מהמקור',kind:'הנתונים עצמם כפי שנמשכו מהמקור, בלי עיבוד.',raw:pf.raw,tone:'core'}]}]};})};});
 return {id:'root',name:'תרחיש: '+s.name,short:'תרחיש',kind:'תרחיש מסחר: תוכנית אפשרית לעסקה (כיוון, כניסה, סטופ, יעד) שהוועדה בודקת. ציון = 50 + סכום הגורמים, בין 0 ל-100. מ-68 לבצע, 45 עד 67 לחכות, מתחת לוותר. וטו = לוותר.',
  tone:'core',badge:{v:P.v,score:P.score},text:`${s.d>0?'לונג':'שורט'} · כניסה ${fmtP(s.e)} · סטופ ${fmtP(s.s)} · יעד ${fmtP(s.tp[1])} · ${esc(P.why)}`,children:rds};}
/* ג׳נגה: הרצה מחדש של cmtCore בלי הגורמים שנשלפו, באותו רגע ובאותם נתונים */
function anxRecalc(R,si){const s=R.SC[si],k=ANX.pulled.slice().sort((a,b)=>a-b).join(',');if(!k)return s.P;const ck=R.t+'|'+si+'|'+k;
 if(!ANX.cache[ck])ANX.cache[ck]=cmtCore(s.Pin,R.ctx,Object.assign({},R.cmOpt,{at:s.P.t,skip:new Set(ANX.pulled)}));return ANX.cache[ck];}
function anxJenga(R,si){if(!ANX.pulled.length)return '';const b=R.SC[si].P,a=anxRecalc(R,si),flip=a.v!==b.v;
 const names=ANX.pulled.map(k=>{const f=b.R.find(x=>x.k===+k);return f?(ANX_F[f.id]||[f.id])[0]+' ('+anxW(f.w)+')':k;});
 return `<div class="anx-jenga ${flip?'anx-flip':''}"><div><b>ג׳נגה</b> · נשלפו: ${names.map(esc).join(', ')}</div>
  <div class="anx-ba">${anxBadge({v:b.v,score:b.score})}<span class="anx-arrow">←</span>${anxBadge({v:a.v,score:a.score})}</div>
  ${flip?'<div class="anx-flipmsg">⚠ בלי הגורם הזה ההחלטה הייתה אחרת</div>':''}<button class="mini-btn" onclick="ANX.pulled=[];agRender()">הדק הכול חזרה</button></div>`;}

/* ----- הלשונית בחדר הניתוחים ----- */
function anxHtml(){const keys=Object.keys(ASSET_PROFILES).filter(k=>(ASSET_PROFILES[k].src||[]).length),a=LV.a&&keys.includes(LV.a)?LV.a:(keys.includes(currentAsset)?currentAsset:keys[0]);LV.a=a;
 const R=LV.res[a],si=LV.sel[a]||0,pf=anxPref();
 let h=`<div class="anx-root ${pf.dark?'anx-dark':''}"><div class="anx-head"><div><h3>🧩 אנטומיה של תרחיש</h3><div class="small anx-sub">תרחיש אחד מהוועדה, מפורק לחלקים עד הנתון הגולמי. כל חלק הוא חישוב אמיתי של מנוע הוועדה.</div></div>
  <div class="anx-pick"><select onchange="LV.a=this.value;agRender()">${keys.map(k=>`<option value="${k}" ${k===a?'selected':''}>${esc(ASSET_PROFILES[k].short||k)}</option>`).join('')}</select>
  <button class="mini-btn" ${LV.busy?'disabled':''} onclick="lvRun()">${LV.busy?'מושך נרות…':'🔄 הרץ תרחישים'}</button></div></div>`;
 if(!R||!R.ctx){return h+`<div class="anx-empty">${LV.busy?'הוועדה מנתחת…':LV.err?'אין מקור: '+esc(LV.err):'אין מקור: עוד לא הורץ תרחיש לנכס הזה. לחץ "הרץ תרחישים" כדי למשוך נרות חיים.'}</div></div>`;}
 const s=R.SC[si];if(!s||!s.P||!s.Pin)return h+'<div class="anx-empty">אין מקור: הוועדה לא הצליחה לחשב את התרחיש הזה.</div></div>';
 const key=R.t+'|'+si;if(ANX.forKey!==key){ANX.forKey=key;ANX.path=['root'];ANX.sel=null;ANX.pulled=[];}
 ANX.tree=anxScenTree(R,si,s.P);
 h+=`<div class="anx-scs">${R.SC.map((x,i)=>`<button class="mini-btn ${i===si?'on':''}" onclick="LV.sel['${a}']=${i};agRender()">${x.d>0?'▲':'▼'} ${esc(x.name)} · ${x.p}%</button>`).join('')}</div>
  <div class="small anx-sub">מחיר ${fmtP(R.px)} · הורץ ${fmtT(R.t)} · מקור ${esc(R.src)} · ההסתברויות של 4 התרחישים הן הערכה יחסית של המנוע, לא סטטיסטיקה.</div>`;
 return h+anxStage(ANX.tree,{jenga:anxJenga(R,si)})+'</div>';}
