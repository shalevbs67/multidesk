/* ועדה · טאבי חדר הניתוחים: תרחישים חיים, ניהול פוזיציה, המלצות, מחקר שוק */
/* ----- מטריצת ממוצעים ----- */
function maTable(R){const rows=[['H1',R.M.h1],['H4',R.M.h4],['Daily',R.M.d]].filter(x=>x[1]);
 return `<div class="table-wrapper"><table style="min-width:0"><thead><tr><th>טיים-פריים</th>${MAP.map(p=>`<th style="color:${MAC[p]}">EMA${p}</th>`).join('')}</tr></thead><tbody>${rows.map(([n,M])=>`<tr><td><b>${n}</b></td>${M.rows.map(m=>m.ok?`<td dir="ltr" class="${m.d>=0?'g':'r'}">${fmtP(m.v)}<div class="small">${m.d>=0?'+':''}${m.d.toFixed(2)}%</div></td>`:'<td class="muted">אין נרות</td>').join('')}</tr>`).join('')}</tbody></table></div><div class="muted small">אחוז = מרחק המחיר מהממוצע (ירוק: המחיר מעליו). EMA = ממוצע נע אקספוננציאלי, נותן משקל גדול יותר לנרות האחרונים. ממוצע 400 ו-800 דורש מאות נרות, ולכן בטיים-פריים גבוה לא תמיד יש מספיק נתונים.</div>`;}
/* ----- תצוגת התרחישים החיים ----- */
function liveHtml(){const keys=Object.keys(ASSET_PROFILES).filter(k=>(ASSET_PROFILES[k].src||[]).length),a=LV.a&&keys.includes(LV.a)?LV.a:(keys.includes(currentAsset)?currentAsset:keys[0]);LV.a=a;const R=LV.res[a],si=LV.sel[a]||0;
 let h=`<div class="lx-hero"><div class="lx-orn">◆ ◆ ◆</div><div class="lx-title">תרחישים חיים מהוועדה</div><p>בחר נכס ולחץ הרץ. הוועדה מושכת נרות חיים, מחשבת ממוצעים ורמות, ומציגה 4 תרחישים על הגרף עם החישוב המלא ופרוטוקול ועדה לכל אחד.</p></div>
 <div class="card"><div class="lx-form"><label>נכס<select onchange="LV.a=this.value;agRender()">${keys.map(k=>`<option value="${k}" ${k===a?'selected':''}>${esc(ASSET_PROFILES[k].short||k)} · ${k}</option>`).join('')}</select></label></div>
 <button class="lx-go" ${LV.busy?'disabled':''} onclick="lvRun()">${LV.busy?'הוועדה מנתחת…':'🎬 הרץ תרחישים חיים'}</button>${LV.err?`<p class="r small" style="margin-top:8px">${esc(LV.err)}</p>`:''}
 <p class="muted small" style="margin-top:8px">הרצה ידנית בלבד, בכל לחיצה נמשכים נרות חדשים (עד 1000 לכל טיים-פריים). ההסתברויות הן הערכה יחסית של מנוע חוקים בין 4 התרחישים, לא סיכוי סטטיסטי מוכח.</p></div>`;
 if(!R)return h+'<div class="card"><p class="muted">עדיין לא הורצה ניתוח לנכס הזה.</p></div>';
 const s=R.SC[si],age=Math.round((Date.now()-R.t)/6e4);
 h+=`<div class="card"><div class="card-header"><h3>${esc(ASSET_PROFILES[a].short)} · מחיר ${fmtP(R.px)}</h3><span class="muted small">הורץ לפני ${age} דק׳ · מקור: ${esc(R.src)} · ATR שעתי ${fmtP(R.atr)}</span></div>
 ${R.ev?`<div class="banner warn">אירוע בעל השפעה גבוהה: <b>${esc(R.ev.e)}</b> ${R.ev.ts>Date.now()?'בעוד '+dur(R.ev.ts-Date.now()):'לפני '+dur(Date.now()-R.ev.ts)}. תרחישים קרובים לאירוע פחות אמינים.</div>`:''}
 <div class="small" style="margin-bottom:8px">מגמה גבוהה משוקללת: <b class="${R.T>=0?'g':'r'}" dir="ltr">${R.T>=0?'+':''}${R.T.toFixed(2)}</b> (${R.dir>0?'עולה':'יורדת'}, עוצמה ${Math.round(R.str*100)}%) · רמות: <span dir="ltr">S ${fmtP(R.lv.S1)} / R ${fmtP(R.lv.R1)}</span></div>
 <div style="display:grid;gap:6px;margin-bottom:10px">${R.SC.map((x,i)=>`<div onclick="lvPick(${i})" style="cursor:pointer;border:1px solid ${i===si?'#c9a45c':'rgba(201,164,92,.2)'};border-radius:10px;padding:8px 10px;background:${i===si?'rgba(201,164,92,.1)':'transparent'}"><div style="display:flex;justify-content:space-between;gap:8px"><span><b>${i+1}. ${x.name}</b> <span class="badge ${x.d>0?'b-w':'b-hi'}">${x.d>0?'לונג':'שורט'}</span></span><span><b>${x.p}%</b> ${x.P?`<span class="badge ${cmtVb(x.P.v)}">${esc(x.P.v)} ${x.P.score}</span>`:''}</span></div><div style="height:5px;border-radius:3px;background:rgba(255,255,255,.08);margin-top:6px"><div style="height:5px;border-radius:3px;width:${x.p}%;background:${x.d>0?'#3ecf8e':'#f0616d'}"></div></div></div>`).join('')}</div>
 ${lvChart(R,si)}</div>`;
 const cr=s.cr,r2=2.5-cr;
 h+=`<div class="card"><div class="card-header"><h3>החישוב: ${s.name}</h3><button class="mini-btn" onclick="lvOpen(${si})">פרוטוקול מלא של הוועדה</button></div>
 <p class="doc"><b>למה:</b> ${esc(s.why)}</p><p class="doc"><b class="ac">טריגר:</b> ${esc(s.trig)}<br><b class="r">ביטול:</b> ${esc(s.inval)}</p>
 <div class="table-wrapper"><table style="min-width:0"><tbody>
 <tr><td>כניסה</td><td dir="ltr">${fmtP(s.e)}</td><td class="muted small">${s.e===R.px?'מחיר שוק':Math.abs(s.e-R.px)>=0?'מרחק מהמחיר '+(Math.abs(s.e-R.px)/R.atr).toFixed(1)+' ATR':''}</td></tr>
 <tr><td>סטופ</td><td dir="ltr" class="r">${fmtP(s.s)}</td><td class="muted small">סיכון ${s.atrR.toFixed(2)} ATR (${(s.risk/s.e*100).toFixed(2)}%)</td></tr>
 ${s.tp.map((v,i)=>`<tr><td>יעד ${i+1}</td><td dir="ltr" class="g">${fmtP(v)}</td><td class="muted small">${[1.5,2.5,4][i]}R · ${((Math.abs(v-s.e))/s.e*100).toFixed(2)}%</td></tr>`).join('')}
 <tr><td>עלות מסחר</td><td dir="ltr">${cr.toFixed(2)}R</td><td class="muted small">מנוכה מכל רווח (${(((typeof COSTP!=='undefined'&&COSTP[ASSET_PROFILES[a].cat])||.001)*100).toFixed(2)}% מהמחיר)</td></tr>
 <tr><td>יעד 2 נטו</td><td dir="ltr" class="g">+${r2.toFixed(2)}R</td><td class="muted small">הפסד בסטופ נטו: <span dir="ltr">-${(1+cr).toFixed(2)}R</span></td></tr></tbody></table></div>
 <h4 style="margin:10px 0 4px">איך חושבה ההסתברות (${s.p}%)</h4><div class="small">${s.B.filter(b=>b[1]!==0).map(b=>`<div style="display:flex;justify-content:space-between;border-top:1px solid rgba(255,255,255,.06);padding:3px 0"><span>${esc(b[0])}</span><span dir="ltr">+${b[1]}</span></div>`).join('')}<div class="muted" style="margin-top:4px">הנקודות של כל תרחיש מנורמלות כך שסכום ארבעת התרחישים הוא 100%.</div></div>
 ${s.P?`<h4 style="margin:10px 0 4px">דעת הוועדה: ${esc(s.P.v)} (${s.P.score}/100)</h4><div class="small">${s.P.R.filter(x=>x.w!==0).sort((x,y)=>Math.abs(y.w)-Math.abs(x.w)).slice(0,5).map(x=>`<div class="${x.w>0?'g':'r'}">${x.w>0?'▲':'▼'} ${esc(x.txt)}</div>`).join('')}</div>`:''}</div>
 <div class="card"><div class="card-header"><h3>ממוצעים נעים (EMA 7, 13, 50, 200, 400, 800)</h3></div>${maTable(R)}</div>`;
 const lg=(appData.lvLog||[]).filter(x=>x.a===a).slice(0,5);if(lg.length)h+=`<div class="card"><h4 style="margin-bottom:6px">הרצות אחרונות</h4>${lg.map(x=>`<div class="small muted">${fmtT(x.t)} · מחיר ${fmtP(x.px)} · הסתברויות ${x.p.join('% / ')}%</div>`).join('')}</div>`;
 return h;}
/* ----- ניהול פוזיציה ----- */
const MG={f:{},busy:false,res:null,err:''};
function mgKeep(){MG.f={a:($('mgA')||{}).value,e:($('mgE')||{}).value,s:($('mgS')||{}).value,t:($('mgT')||{}).value,d:MG.f.d||'long'};}
function mgFromSig(k){const s=(appData.signals||[]).find(z=>z.key===k);if(!s)return;MG.f={a:s.asset,d:s.d>0?'long':'short',e:String(s.e),s:String(s.sl),t:String(s.tp&&s.tp[1]||'')};MG.res=null;agRender();}
function mgHtml(){const keys=Object.keys(ASSET_PROFILES).filter(k=>(ASSET_PROFILES[k].src||[]).length),f=MG.f,a=f.a&&keys.includes(f.a)?f.a:(keys.includes(currentAsset)?currentAsset:keys[0]),open=(appData.signals||[]).filter(s=>!s.done&&s.st==='open'&&s.src!=='backfill').slice(0,6);
 let h=`<div class="lx-hero"><div class="lx-orn">◆ ◆ ◆</div><div class="lx-title">ניהול פוזיציה</div><p>יש לך עסקה פתוחה? הוועדה בודקת איפה המחיר עכשיו ביחס לסטופ, ליעדים ולממוצעים, ומציעה מה לעשות עם הסטופ והיעד.</p></div>
 ${open.length?`<div class="card"><h4 style="margin-bottom:6px">איתותים פתוחים שלך (לחץ לטעינה)</h4>${open.map(s=>`<div class="lx-row" onclick="mgFromSig('${s.key}')"><span>${esc(ASSET_PROFILES[s.asset]?ASSET_PROFILES[s.asset].short:s.asset)} ${s.d>0?'▲ לונג':'▼ שורט'} ${s.tf} @ ${fmtP(s.e)}</span><span class="small muted">${fmtT(s.t)}</span></div>`).join('')}</div>`:''}
 <div class="card"><div class="lx-form"><label>נכס<select id="mgA">${keys.map(k=>`<option value="${k}" ${k===a?'selected':''}>${esc(ASSET_PROFILES[k].short||k)} · ${k}</option>`).join('')}</select></label>
 <label>כיוון<div class="lx-dir"><button type="button" class="L ${f.d!=='short'?'on':''}" onclick="mgKeep();MG.f.d='long';agRender()">▲ קנייה</button><button type="button" class="S ${f.d==='short'?'on':''}" onclick="mgKeep();MG.f.d='short';agRender()">▼ מכירה</button></div></label>
 <label>כניסה<input id="mgE" inputmode="decimal" value="${esc(f.e||'')}"></label><label>סטופ נוכחי<input id="mgS" inputmode="decimal" value="${esc(f.s||'')}"></label><label>יעד<input id="mgT" inputmode="decimal" value="${esc(f.t||'')}"></label></div>
 <button class="lx-go" ${MG.busy?'disabled':''} onclick="mgRun()">${MG.busy?'הוועדה בודקת…':'🧭 בדוק את הפוזיציה'}</button>${MG.err?`<p class="r small" style="margin-top:8px">${esc(MG.err)}</p>`:''}</div>`;
 const R=MG.res;if(R)h+=`<div class="card"><div class="card-header"><h3>${esc(ASSET_PROFILES[R.a].short)} ${R.d>0?'לונג':'שורט'} · מחיר עכשיו ${fmtP(R.px)}</h3><span class="muted small">${fmtT(R.t)}</span></div>
 <div class="stats-grid"><div class="stat-card"><span>רווח/הפסד נוכחי</span><h2 class="${R.rn>=0?'g':'r'}" dir="ltr">${R.rn>=0?'+':''}${R.rn.toFixed(2)}R</h2></div><div class="stat-card"><span>מרחק מהסטופ</span><h2>${R.ds.toFixed(1)} ATR</h2></div><div class="stat-card"><span>סטופ נגרר מוצע (EMA13)</span><h2 dir="ltr">${R.trail?fmtP(R.trail):'-'}</h2></div></div>
 <h4 style="margin:10px 0 6px">המלצות הוועדה</h4>${R.recs.map(x=>`<div class="g-box" style="margin-bottom:6px"><span class="${x[0]==='g'?'g':x[0]==='r'?'r':'ac'}">${x[0]==='g'?'▲':x[0]==='r'?'▼':'●'}</span> ${esc(x[1])}</div>`).join('')}
 <p class="muted small">חוקי ניהול סטנדרטיים מבוססי R (יחידת סיכון) וממוצעים, לא ייעוץ אישי. אתה מחליט.</p></div>`;
 return h;}
async function mgRun(){mgKeep();const f=MG.f,a=f.a,d=f.d==='short'?-1:1,e=parseFloat(String(f.e).replace(/,/g,'')),sl=parseFloat(String(f.s).replace(/,/g,'')),tg=parseFloat(String(f.t).replace(/,/g,''));
 MG.err='';if(!(e>0)||!(sl>0)){MG.err='צריך להזין כניסה וסטופ.';agRender();return;}if(d>0?!(sl<e):!(sl>e)){MG.err='הסטופ בצד הלא נכון של הכניסה.';agRender();return;}
 MG.busy=true;agRender();
 try{const D=await lvFetch(a);if(!D)throw 'לא הצלחתי למשוך נרות לנכס הזה.';const h1=analyze(D.k1.data),h4=analyze(D.k4.data),M1=maCalc(D.k1.data.map(x=>x.c)),px=h1.price,atr=h1.atr,risk=Math.abs(e-sl),rn=d*(px-e)/risk,ds=d*(px-sl)/atr,e13=M1.rows[1].v,e50=M1.rows[2].v,rc=[];
  const trail=e13!=null?(d>0?e13-.25*atr:e13+.25*atr):null,tgR=tg>0?Math.abs(tg-e)/risk:null;
  if(d*(px-sl)<=0)rc.push(['r','המחיר כבר מעבר לסטופ. אם הפוזיציה עדיין פתוחה, זה הזמן לסגור אותה ולא להזיז את הסטופ.']);
  else if(rn<=-.7)rc.push(['r','הפסד של '+rn.toFixed(2)+'R, קרוב לסטופ. אל תרחיק את הסטופ ואל תוסיף לפוזיציה.']);
  else if(rn<.5)rc.push(['m','עדיין אין רווח משמעותי ('+rn.toFixed(2)+'R). השאר את הסטופ במקומו ובדוק שהמבנה לא נשבר.']);
  if(rn>=1&&rn<1.5)rc.push(['g','הרווח '+rn.toFixed(2)+'R. אפשר להעביר את הסטופ לכניסה ('+fmtP(e)+') כדי שהעסקה לא תהפוך להפסד.']);
  if(rn>=1.5&&rn<2.5)rc.push(['g','הרווח '+rn.toFixed(2)+'R, מעל יעד 1. שקול לסגור שליש מהפוזיציה ולהעביר את הסטופ לכניסה.']);
  if(rn>=2.5&&rn<4)rc.push(['g','הרווח '+rn.toFixed(2)+'R. שקול לסגור שליש נוסף ולהצמיד את הסטופ ל-'+(trail?fmtP(trail):'EMA13 שעתי')+' (EMA13 פחות רבע ATR).']);
  if(rn>=4)rc.push(['g','הרווח '+rn.toFixed(2)+'R, יעד 3. סגור את רוב הפוזיציה או הדק את הסטופ מאוד.']);
  if(tgR!=null&&tgR<1)rc.push(['r','היעד שהזנת קרוב מדי: יחס '+tgR.toFixed(2)+'R לעומת הסיכון. עם עלויות זה כמעט לא משתלם.']);
  const near=(d>0?[...h1.res,...h4.res].map(x=>x.p).filter(v=>v>px):[...h1.sup,...h4.sup].map(x=>x.p).filter(v=>v<px)).sort((x,y)=>d>0?x-y:y-x)[0];
  if(near&&Math.abs(near-px)<.6*atr&&rn>.3)rc.push(['m','יש רמה קרובה בדרך ב-'+fmtP(near)+' (פחות מ-0.6 ATR). שם המחיר עלול להיעצר, שקול לממש חלק.']);
  if((d>0&&h4.trend==='יורד')||(d<0&&h4.trend==='עולה'))rc.push(['r','המגמה ב-4 שעות היא '+h4.trend+', נגד הפוזיציה. שקול לצאת או לצמצם.']);
  if(e50!=null&&d*(px-e50)<0)rc.push(['r','המחיר חצה את EMA50 השעתי ('+fmtP(e50)+') נגד הפוזיציה. זה סימן חולשה במבנה.']);else if(trail&&rn>=.8)rc.push(['m','סטופ נגרר אפשרי: '+fmtP(trail)+' (מתחת ל-EMA13 שעתי). הוא ירוץ עם המחיר בלי להכביד.']);
  const ev=(cmtEvents(a)||[]).find(x=>x.ts>Date.now()-36e5&&x.ts<Date.now()+2*36e5);if(ev)rc.push(['r','אירוע בעל השפעה גבוהה: '+ev.e+' בעוד '+dur(Math.max(0,ev.ts-Date.now()))+'. שקול להקטין או לסגור לפניו, כי הסטופ עלול לדלג.']);
  if(!rc.length)rc.push(['m','אין שינוי נדרש כרגע.']);
  MG.res={a,d,px,t:Date.now(),rn,ds,trail,recs:rc};}
 catch(x){MG.err=typeof x==='string'?x:'שגיאה: '+(x&&x.message||x);}
 MG.busy=false;agRender();}
/* ----- המלצות ופספוסים ----- */
function missedHtml(){const S=(appData.signals||[]).filter(s=>s.src==='live'&&s.cm&&(s.done||s.st!=='open')&&isFinite(s.R));if(!S.length)return '<p class="muted small">עדיין אין איתותים חיים שנסגרו עם פסק דין של הוועדה.</p>';
 const w=S.filter(s=>s.R>0),l=S.filter(s=>s.R<=0),wv=v=>w.filter(s=>s.cm.v===v).length,lv=v=>l.filter(s=>s.cm.v===v).length,miss=w.filter(s=>s.cm.v!=='לבצע').sort((a,b)=>b.R-a.R);
 return `<div class="table-wrapper"><table style="min-width:0"><thead><tr><th>פסק דין</th><th>מנצחים</th><th>מפסידים</th></tr></thead><tbody>${['לבצע','לחכות','לוותר'].map(v=>`<tr><td>${v}</td><td class="g">${wv(v)}</td><td class="r">${lv(v)}</td></tr>`).join('')}</tbody></table></div>
 <p class="small">${miss.length?`<b>${miss.length}</b> מנצחים לא קיבלו "לבצע" (סה״כ <span dir="ltr">+${miss.reduce((a,s)=>a+s.R,0).toFixed(1)}R</span>). הכי גדולים: ${miss.slice(0,3).map(s=>esc(ASSET_PROFILES[s.asset].short)+' '+s.tf+' '+s.R.toFixed(1)+'R ('+s.cm.v+')').join(', ')}.`:'כל המנצחים קיבלו "לבצע".'}</p><p class="muted small">אם יש הרבה מנצחים תחת "לחכות" או "לוותר", הסף של הוועדה (68 ל"לבצע") גבוה מדי. מפסידים תחת "לבצע" אומרים שהמנוע נותן אישור בקלות. מדגם קטן, אל תכוונן לפי כמה עסקאות.</p>`;}
function recsHtml(){let sc=[];try{sc=homeScen().slice(0,6);}catch(e){}
 let h=`<div class="lx-hero"><div class="lx-orn">◆ ◆ ◆</div><div class="lx-title">המלצות הוועדה</div><p>מה שווה תשומת לב עכשיו, ומה כדאי לתקן במערכת. ההמלצות נשענות על הנתונים שנטענו ועל התוצאות האמיתיות שלך.</p></div>
 <div class="card"><div class="card-header"><h3>מה לשקול עכשיו</h3></div>${sc.length?sc.map(({a,x})=>{let r=null;try{const px=SIG[a].tfs.H1.X.C[SIG[a].tfs.H1.X.n-1];r=cmtScen(a,x,px);}catch(e){}return `<div class="srow" onclick="LV.a='${a}';AG.view='live';agRender()"><span class="badge ${x.d>0?'b-w':'b-hi'}">${x.d>0?'לונג':'שורט'}</span><b>${esc(ASSET_PROFILES[a].short)}</b><span class="muted small">${esc(x.name)}</span><span style="margin-inline-start:auto">${r?`<span class="badge ${cmtVb(r.v)}">${esc(r.v)} ${r.score}</span> `:''}<span class="badge ${LSS[x.st][1]}">${LSS[x.st][0]}</span></span></div>`;}).join(''):'<p class="muted small">אין כרגע תרחיש קרוב או פעיל בנכסים שנטענו. אפשר להריץ "תרחישים חיים" לנכס ספציפי.</p>'}
 <div style="margin-top:8px">${Object.keys(ASSET_PROFILES).filter(k=>(ASSET_PROFILES[k].src||[]).length).map(k=>`<button class="mini-btn" onclick="LV.a='${k}';AG.view='live';agRender();lvRun()">🎬 ${esc(ASSET_PROFILES[k].short)}</button>`).join(' ')}</div></div>`;
 let rr=[];try{const D=rpData(),t=rpAgg(D.cur);rr=rpRecs(D.cur,t).slice(0,5);}catch(e){}
 h+=`<div class="card"><div class="card-header"><h3>המלצות למערכת (מהדוח האמיתי)</h3></div>${rr.length?'<ul class="doc" style="padding-right:18px">'+rr.map(r=>`<li class="${r[0]==='g'?'g':r[0]==='r'?'r':'muted'}">${esc(r[1])}</li>`).join('')+'</ul>':'<p class="muted small">אין עדיין מספיק נתונים.</p>'}</div>
 <div class="card"><div class="card-header"><h3>מנצחים שהוועדה לא אישרה</h3></div>${missedHtml()}</div>`;return h;}
/* ----- מחקר שוק ותרחישים (תצוגות) ----- */
function researchHtml(){const a=LV.a||currentAsset,R=LV.res[a];
 return `<div class="card"><div class="card-header"><h3>ממוצעים נעים: ${esc(ASSET_PROFILES[a].short)}</h3><button class="mini-btn" onclick="lvRun()">${LV.busy?'טוען…':'טען נתונים'}</button></div>${R?maTable(R):'<p class="muted small">לחץ "טען נתונים" כדי לחשב EMA 7, 13, 50, 200, 400, 800 על נרות חיים.</p>'}</div>`+agMkt();}
function scenTabHtml(){return `<div class="lx-hero"><div class="lx-orn">◆ ◆ ◆</div><div class="lx-title">תרחישי לייב: מה מחכים לראות</div><p>התנאים שממתינים להתממש בגרף (פריצה, שבירה, סוויפ), עם פסק דין הוועדה לכל אחד. לניתוח עומק כל פעם שתרצה, עבור ל"תרחישים חיים".</p></div><div class="card"><div class="card-header"><h3>${esc(ASSET_PROFILES[currentAsset].short)}</h3><button class="mini-btn" onclick="AG.view='live';LV.a=currentAsset;agRender()">🎬 תרחישים חיים</button></div>${lsHTML(currentAsset)}</div>`;}
const AGV=[['live','🎬 תרחישים חיים'],['res','🔬 מחקר שוק'],['pos','⚖️ בדיקת פוזיציה'],['mgr','🧭 ניהול פוזיציה'],['recs','💡 המלצות'],['rev','🔎 ביקורות'],['scn','🗺️ תרחישים']];
function agTabs(){return `<div class="lx-switch" style="max-width:none;flex-wrap:wrap">${AGV.concat(expOn('anatomy')?[['anat','🧩 אנטומיה']]:[],expOn('floor')?[['floor','🎬 הזירה']]:[]).map(([k,l])=>`<button class="${AG.view===k?'on':''}" onclick="AG.view='${k}';agRender()">${l}</button>`).join('')}</div>`;}
function agBody(){const v=(AG.view==='anat'&&!expOn('anatomy'))||(AG.view==='floor'&&!expOn('floor'))?(AG.view='live'):AG.view;return v==='floor'?flHtml():v==='anat'?anxHtml():v==='live'?liveHtml():v==='res'?researchHtml():v==='mgr'?mgHtml():v==='recs'?recsHtml():v==='rev'?revHtml():v==='scn'?scenTabHtml():v==='mkt'?agMkt():pvHtml();}
