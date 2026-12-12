/* סביבת עבודה · עמוד הניסויים: מתג לכל פיצ'ר ניסיוני, כמה ימים הוא פעיל, ויומן שינויים.
   הנתונים: appData.exp = {id:{on,since}} ו-appData.expLog = [{t,id,on}]. כיבוי ניסוי לא מוחק שום נתון. */

const EXP=[
 {id:'anatomy',n:'אנטומיה',d:'לשונית "🧩 אנטומיה" בחדר הניתוחים: תרחיש מסחר כאובייקט תלת-ממדי מפורק, עד הנתון הגולמי, עם משחק ג׳נגה שמחשב מחדש את פסק הוועדה.',def:1,pl:false},
 {id:'floor',n:'הזירה',d:'לשונית "🎬 הזירה" בחדר הניתוחים: עולם מונפש שבו 6 סוכני הוועדה מסתובבים בין תחנות, מביאים "שים לב" מנתונים אמיתיים, מתווכחים ומלמדים.',def:1,pl:false}
];
function expState(id){const E=appData.exp||(appData.exp={});if(!E[id]){const d=EXP.find(x=>x.id===id);E[id]={on:d&&d.def?1:0,since:Date.now()};}return E[id];}
function expOn(id){return !!expState(id).on;}
function expToggle(id){const s=expState(id);s.on=s.on?0:1;s.since=Date.now();(appData.expLog=appData.expLog||[]).unshift({t:Date.now(),id,on:s.on});if(appData.expLog.length>200)appData.expLog.length=200;saveData();
 toast((EXP.find(x=>x.id===id)||{}).n+': '+(s.on?'פועל':'כבוי'));renderExperiments();try{if(currentSector==='agents')agRender();}catch(e){}}
function renderExperiments(){const box=$('expRoot');if(!box)return;const log=(appData.expLog||[]).slice(0,15);
 box.innerHTML=`<div class="card"><div class="card-header"><div><h3>🧪 ניסויים</h3><div class="muted small">כל פיצ'ר ניסיוני עם מתג. כיבוי מחזיר את המצב הקודם ולא מוחק נתונים.</div></div></div>
 <div class="table-wrapper"><table style="min-width:0"><thead><tr><th>ניסוי</th><th>מצב</th><th>ימים במצב הנוכחי</th><th>רווח/הפסד</th></tr></thead><tbody>
 ${EXP.map(x=>{const s=expState(x.id);return `<tr><td><b>${x.n}</b><div class="muted small">${x.d}</div></td><td><button class="mini-btn ${s.on?'on':''}" onclick="expToggle('${x.id}')">${s.on?'פועל':'כבוי'}</button></td><td>${Math.floor((Date.now()-s.since)/864e5)}</td><td class="muted small">${x.pl?'':'לא רלוונטי (תצוגה בלבד)'}</td></tr>`;}).join('')}</tbody></table></div>
 <h4 style="margin:12px 0 6px">יומן שינויים</h4>${log.length?log.map(l=>`<div class="small">${fmtT(l.t)} · ${esc((EXP.find(x=>x.id===l.id)||{n:l.id==='drafting'?'שולחן שרטוט (בוטל)':l.id}).n)}: ${l.on?'הופעל':'כובה'}</div>`).join(''):'<p class="muted small">עוד לא שונה אף מתג.</p>'}</div>`;}
