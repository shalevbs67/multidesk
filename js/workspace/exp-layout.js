/* סביבת עבודה · ניסויי סידור המסך (1, 2, 3, 10, 12, 14, 15). כל ניסוי מאחורי מתג משלו ב-appData.flags, כבוי כברירת מחדל.
   כלל: מתג כבוי = אפס שינוי. כל ניסוי נבדק בשני המצבים (tests/experiments.test.js).
   הניסויים רק מסדרים מחדש ומציגים נתונים שכבר קיימים במערכת. אין כאן חישוב חדש של נתוני שוק.
   סתירות: EXP_CONFLICTS ב-experiments.js. כשיש סתירה, רק הניסוי עם המספר הנמוך פעיל, ודף הניסויים מציג הערה. */
const EXP_KEYS=['exp1','exp2','exp3','exp10','exp12','exp14','exp15'];
const EXP2_OPEN=new Set();

/* מחלקות על body לפי המתגים. נקרא באתחול (main.js) ובכל שינוי מתג */
function applyExps(){const b=document.body;if(!b)return;EXP_KEYS.forEach(k=>b.classList.toggle(k,flagOn(k)));
 b.classList.toggle('focus',flagOn('exp15')&&!!appData.flags.focusMode);exp15Btn();exp10Paint();}

/* ---------- 1. מסך ראשי: מה מצב השוק ומה מצבי ---------- */
function exp1Html(mood){const now=Date.now(),open=Object.keys(SESS).filter(k=>sessionState(SESS[k],now).open).map(k=>SESS[k].short);
 const D=AG.d&&AG.d.assets,com=D?Object.keys(D).map(a=>`${esc((ASSET_PROFILES[a]||{short:a}).short)}: ${esc((D[a].risk&&D[a].risk.verdict)||'—')}`).join(' · '):'לא נטען';
 const lt=ltOpen(),mine=appData.signals.filter(s=>s.src!=='backfill'&&(s.done||s.st!=='open')),st=sigStats(mine);
 const rows=lt.slice(0,5).map(s=>{const x=LT.px[s.asset],m=x?ltMetrics(s,x.p):null,p=ASSET_PROFILES[s.asset]||{short:s.asset};
  return `<div class="srow" onclick="openSig('${s.key}')"><b>${esc(p.short)}</b><span class="badge b-pu">${s.eng==='DD'?'יומי':s.tf}</span><span>${s.d>0?'▲':'▼'}</span><span class="${m?(m.R>=0?'g':'r'):'muted'}" style="margin-inline-start:auto">${m?(m.R>=0?'+':'')+m.R.toFixed(2)+'R':'ממתין למחיר'}</span></div>`;}).join('');
 return `<div class="exp1-card two-col"><div class="card"><div class="card-header"><h3>מה מצב השוק</h3></div><p style="font-size:1.15rem;font-weight:700;margin-bottom:8px">${esc(mood)}</p>
  <div class="kv"><div><span>פחד וחמדנות</span>${HM.fg?HM.fg.v+' · '+esc(CH_FNG[String(HM.fg.l).toLowerCase()]||HM.fg.l):'—'}</div><div><span>סשנים פתוחים</span>${open.length?esc(open.join(' + ')):'אין'}</div><div><span>ניתוח הבוקר</span>${com}</div></div></div>
 <div class="card"><div class="card-header"><h3>מה מצבי</h3><button class="mini-btn" onclick="switchSector('signals',document.querySelector('[data-sec=signals]'))">לאיתותים</button></div>
  <div class="kv"><div><span>עסקאות פתוחות</span>${lt.length}</div><div><span>נסגרו</span>${st.n}</div><div><span>נטו</span><b class="${st.sr>=0?'g':'r'}">${st.n?(st.sr>=0?'+':'')+st.sr.toFixed(1)+'R':'-'}</b></div></div>${rows||'<p class="muted small" style="margin-top:6px">אין עסקה פתוחה.</p>'}</div>
 <div class="exp1-more" style="grid-column:1/-1;text-align:center"><button class="mini-btn" onclick="$('homeRoot').classList.toggle('exp1-all')">הצג/הסתר את שאר דף הבית</button></div></div>`;}
function exp1Apply(box,mood){if(!box)return;if(flagOn('exp1')){box.insertAdjacentHTML('afterbegin',exp1Html(mood));box.classList.add('exp1-on');}else box.classList.remove('exp1-on','exp1-all');}

/* ---------- 2. גילוי הדרגתי: בכרטיס רואים רק את הכותרת, הפירוט בהקשה ---------- */
function exp2Key(card){const h=card.querySelector(':scope>.card-header h3');return h?h.textContent.trim():'';}
function exp2Click(e){if(!document.body.classList.contains('exp2'))return;const h=e.target.closest('.card>.card-header');if(!h||e.target.closest('button,a,input,select,label,textarea'))return;
 const c=h.parentElement,k=exp2Key(c);c.classList.toggle('xp-open');if(k){if(c.classList.contains('xp-open'))EXP2_OPEN.add(k);else EXP2_OPEN.delete(k);}}
/* אחרי רינדור מחדש: מחזיר את הכרטיסים שהמשתמש פתח (נקרא מ-MutationObserver ב-main.js) */
function exp2Restore(){if(!document.body.classList.contains('exp2')||!EXP2_OPEN.size)return;document.querySelectorAll('.sector .card:not(.xp-open)').forEach(c=>{if(EXP2_OPEN.has(exp2Key(c)))c.classList.add('xp-open');});}

/* ---------- 3. איתות = כרטיס אחד: כל מה שצריך על האיתות בתוך הכרטיס ---------- */
function exp3Extra(s){if(!flagOn('exp3')||s.pre||s.watch)return '';const rs=s.rs||[1.5,2.5,4],x=LT.px[s.asset],open=!s.done&&s.st==='open',m=open&&x?ltMetrics(s,x.p):null;
 const last=(s.log||[]).slice(-1)[0];
 return `<div class="exp3-x"><div class="kv"><div><span>TP2 (${rs[1]}R)</span>${fmtP(s.tp[1])}</div><div><span>מרחק לסטופ</span>${s.e?(Math.abs(s.e-s.sl)/s.e*100).toFixed(2)+'%':'—'}</div>
  ${m?`<div><span>מחיר עכשיו</span>${fmtP(m.P)}</div><div><span>R נוכחי</span><b class="${m.R>=0?'g':'r'}">${m.R>=0?'+':''}${m.R.toFixed(2)}R</b></div>`:''}</div>
  ${m?`<div class="muted small">מחיר: ${esc(x.src)} · נתון בן ${Math.max(0,Math.round((Date.now()-x.t)/1000))} שניות</div>`:''}
  ${last?`<div class="muted small">יומן: ${esc(fmtT(last.t))} · ${esc(LOG_ST[last.to]||last.to)}</div>`:''}${smcSigBlock(s)}</div>`;}

/* ---------- 10. נכס בפוקוס + שורת גרפונים של שאר הנכסים (סקטור הגרף) ---------- */
function exp10Paint(){const sec=$('sector-analysis');if(!sec)return;let r=$('exp10Row');
 if(!flagOn('exp10')){if(r)r.remove();return;}
 if(!r){r=document.createElement('div');r.id='exp10Row';r.className='exp10-row';sec.insertBefore(r,sec.firstChild);}
 const keys=Object.keys(ASSET_PROFILES);if(!keys.some(k=>HM.q[k])&&!HM.busy)homeLoad().then(()=>{if(flagOn('exp10'))exp10Paint();});
 r.innerHTML=keys.map(k=>{const q=HM.q[k],p=ASSET_PROFILES[k],s=HM.sp[k],up=q?q.ch>=0:true;
  return `<button type="button" class="exp10-t ${k===currentAsset?'on':''}" onclick="selectAsset('${k}')" aria-label="${esc(p.short)}"><b>${esc(p.short)}</b><span dir="ltr" style="text-align:right" class="${q?(up?'g':'r'):'muted'}">${q?fmtP(q.p)+' '+(q.ch>=0?'+':'')+q.ch.toFixed(1)+'%':'—'}</span>${s?spark(s.c,up):''}</button>`;}).join('')+`<span class="muted small exp10-src">${HM.t?'עודכן '+new Date(HM.t).toLocaleTimeString('he-IL',{timeZone:'Asia/Jerusalem'}):''}</span>`;}

/* ---------- 12. אקדמיה, מילון ומשחק שחזור בלשונית אחת ---------- */
const EXP12_PARTS=[['lessons','שיעורים',()=>acLessons()],['gloss','מילון',()=>acGloss()],['replay','משחק שחזור עסקה',()=>acReplay()]];
function exp12Tabs(T){return flagOn('exp12')?[['one','📚 הכול במקום אחד'],...T]:T;}
/* כל חלק מרונדר ע"י הפונקציה הקיימת שלו לתוך מקטע משלו (החלפה זמנית של id="acBody") */
function acOne(){const b=$('acBody');if(!b)return;b.innerHTML=`<div class="exp12-nav">${EXP12_PARTS.map(([k,t])=>`<a href="#acSec-${k}" class="tf-btn">${t}</a>`).join('')}</div>`+EXP12_PARTS.map(([k,t])=>`<section id="acSec-${k}" class="exp12-sec"><h2>${t}</h2><div id="acPart-${k}"></div></section>`).join('');
 b.id='acBodyOne';try{EXP12_PARTS.forEach(([k,,fn])=>{const p=$('acPart-'+k);p.id='acBody';try{fn();}finally{p.id='acPart-'+k;}});}finally{b.id='acBody';}}

/* ---------- 15. מצב פוקוס מול מצב ניתוח ---------- */
function exp15Btn(){let e=$('exp15Btn');if(!flagOn('exp15')){if(e)e.remove();return;}
 if(!e){e=document.createElement('button');e.id='exp15Btn';e.type='button';e.className='exp15-btn';e.onclick=exp15Toggle;document.body.appendChild(e);}
 const f=!!appData.flags.focusMode;e.textContent=f?'🔬 מצב ניתוח':'🎯 מצב פוקוס';e.setAttribute('aria-pressed',f?'true':'false');e.title=f?'הצג את כל הפרטים':'הסתר פרטים משניים';}
function exp15Toggle(){appData.flags.focusMode=!appData.flags.focusMode;saveData();applyExps();}
