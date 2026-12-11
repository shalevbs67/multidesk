/* איתותים · דוח אסטרטגיות וחסימת משפחות לפי תוצאות אמיתיות */
/* ===== MultiDesk Pro | דוח אסטרטגיות, סינון הולכים-קדימה, בלימה לפי תוצאות אמיתיות ===== */
let _rf={k:'',v:{}};
function realFam(){
  const S=(typeof appData!=='undefined'&&appData.signals)||[];const k=S.length+'|'+S.filter(s=>s.done||s.st!=='open').length;if(_rf.k===k)return _rf.v;
  const m={};S.forEach(s=>{if(s.src==='backfill'||s.eng==='CEO'||!(s.done||s.st!=='open')||!isFinite(s.R))return;(s.fams||[]).forEach(f=>{const g=m[f[0]]||(m[f[0]]={n:0,w:0,sr:0});g.n++;g.sr+=s.R;if(s.R>0)g.w++;});});
  _rf={k,v:m};return m;
}
/* משפחה נחסמת אם יש לה לפחות 10 איתותים אמיתיים שנסגרו והתוחלת שלהם שלילית בבירור */
function famBlocked(f){const r=realFam()[f];return !!(r&&r.n>=10&&r.sr/(r.n+6)<-0.1);}
function ceoToggle(){appData.ceoOn=!appData.ceoOn;try{localStorage.setItem(MD_KEY,JSON.stringify(appData));}catch(e){}if(typeof idbSave==='function')try{idbSave();}catch(e){}toast(appData.ceoOn?'CEO הופעל (ניסיוני). טוען מחדש...':'CEO כובה. טוען מחדש...');setTimeout(()=>location.reload(),600);}
function stratAgg(){
  const F={};
  Object.keys(SIG||{}).forEach(a=>{const s=SIG[a];if(!s||!s.tfs)return;TFORD.forEach(tf=>{const o=s.tfs[tf];if(!o||!o.bt||!o.bt.q)return;STR.forEach(st=>{const p=o.bt.per[st.id];if(!p)return;const g=F[st.fam]||(F[st.fam]={fam:st.fam,cat:st.cat,k:0,q:0,n:0,w:0,sr:0,nq:0,srq:0});g.k++;g.n+=p.n;g.w+=p.w;g.sr+=p.sr;if(o.bt.q[st.id]){g.q++;g.nq+=p.n;g.srq+=p.sr;}});});});
  return Object.values(F);
}
function stratCard(){
  const A=stratAgg();if(!A.length)return '';const R=realFam();
  const tot=A.reduce((a,g)=>(a.k+=g.k,a.q+=g.q,a),{k:0,q:0});
  const rows=A.map(g=>({g,r:R[g.fam]})).sort((x,y)=>(y.g.q/Math.max(1,y.g.k))-(x.g.q/Math.max(1,x.g.k)));
  const S=(appData.signals||[]).filter(s=>s.src!=='backfill'&&(s.done||s.st!=='open')&&isFinite(s.R));
  const sp=(L)=>{const n=L.length,w=L.filter(s=>s.R>0).length,sr=L.reduce((a,s)=>a+s.R,0);return {n,w,sr};};
  const cl=sp(S.filter(s=>s.eng!=='CEO')),ce=sp(S.filter(s=>s.eng==='CEO'));
  const fmt=x=>x.n?`${x.n} איתותים · ${Math.round(x.w/x.n*100)}% הצלחה · <span dir="ltr">${x.sr>=0?'+':''}${x.sr.toFixed(1)}R</span> (תוחלת <span dir="ltr">${(x.sr/x.n>=0?'+':'')+(x.sr/x.n).toFixed(2)}R</span>)`:'אין עדיין איתותים אמיתיים שנסגרו';
  return `<div class="card"><div class="card-header"><h3>דוח אסטרטגיות ומסנן איכות</h3><button class="mini-btn" onclick="exportReportCopy()">העתק דוח לשליחה</button> <button class="mini-btn" onclick="exportReportFile()">הורד דוח</button> <button class="mini-btn" onclick="ceoToggle()">CEO: ${appData.ceoOn?'פועל (ניסיוני)':'כבוי'}</button></div>
  <p class="doc">המערכת מריצה ${STR.length} וריאציות של ${Object.keys(FAMD).length} אסטרטגיות. כדי שלא ניפול על "מזל היסטורי", כל וריאציה נבדקת בנפרד בכל נכס וטיים-פריים, ונשארת <b>רק אם הרוויחה גם בחלק המוקדם של ההיסטוריה וגם במאוחר</b> (בדיקה בסגנון הולכים-קדימה, Walk-Forward). כרגע כשירות: <b class="ac">${tot.q}</b> מתוך ${tot.k} שילובים. משפחה שנכשלת באיתותים אמיתיים (10 ומעלה, תוחלת שלילית) נחסמת אוטומטית.</p>
  <div class="grid-auto" style="margin:8px 0"><div class="g-box"><b>מנוע רב-אסטרטגיות (ראשי)</b><div class="muted small">${fmt(cl)}</div></div><div class="g-box"><b>CEO (ניסיוני)</b><div class="muted small">${fmt(ce)}</div></div></div>
  <details><summary class="mini-btn" style="display:inline-block;cursor:pointer">פירוט לפי אסטרטגיה (${rows.length})</summary><div class="table-wrapper" style="margin-top:8px"><table><thead><tr><th>אסטרטגיה</th><th>כשירות</th><th>בדיקה היסטורית</th><th>תוצאה אמיתית</th><th>סטטוס</th></tr></thead><tbody>${rows.map(({g,r})=>{const bn=g.nq?g.srq/(g.nq+8):0,blk=famBlocked(g.fam);return `<tr><td>${esc(g.fam)}</td><td>${g.q}/${g.k}</td><td>${g.nq?g.nq+' עסקאות · <span dir="ltr">'+(bn>=0?'+':'')+bn.toFixed(2)+'R</span>':'-'}</td><td>${r?r.n+' · <span dir="ltr">'+(r.sr>=0?'+':'')+r.sr.toFixed(1)+'R</span>':'-'}</td><td>${blk?'<span class="badge b-hi">נחסמה</span>':g.q?'<span class="badge b-w">פעילה</span>':'<span class="badge b-lo">לא כשירה</span>'}</td></tr>`;}).join('')}</tbody></table></div></details>
  <p class="muted small" style="margin-top:8px">הבדיקה ההיסטורית היא סימולציה על נרות עבר ולא הבטחה. התוחלת במספרים: R הוא גודל הסיכון (הסטופ). תוחלת +0.1R אומרת שבממוצע כל עסקה מרוויחה עשירית מהסיכון.</p></div>`;
}
