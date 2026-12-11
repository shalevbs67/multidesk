/* חדשות · DNA הנכס, לוח סשנים, אירועים כלכליים והמלצות חמות */
/* ===== DNA וסשנים ===== */
let dnaOpen=false;
function toggleDna(){dnaOpen=!dnaOpen;const d=$('dnaDet');if(d)d.classList.toggle('open',dnaOpen);const b=$('dnaBtn');if(b)b.textContent=dnaOpen?'פחות ▴':'פרטים ▾';}
function renderDnaStatic(){const p=ASSET_PROFILES[currentAsset];$('assetDnaCard').innerHTML=`<div class="dna-row"><strong>${p.emoji} ${p.name}</strong><span class="muted">${p.catName}</span><span id="dnaLive" class="g" style="font-weight:700"></span><button class="dna-more" id="dnaBtn" onclick="toggleDna()">${dnaOpen?'פחות ▴':'פרטים ▾'}</button></div><div class="dna-det${dnaOpen?' open':''}" id="dnaDet"><div class="dna-item"><span>אופי תנועה</span><strong>${p.behavior}</strong></div><div class="dna-item"><span>שעות סשנים (שעון ישראל)</span><div id="dnaTimes" class="muted small" style="line-height:1.6"></div></div><div class="dna-item"><span>כלל ניהול סיכונים</span><strong class="ac">${p.risk}</strong></div></div>`;renderDnaLive();}
function renderDnaLive(){const el=$('dnaLive');if(!el)return;const p=ASSET_PROFILES[currentAsset],now=Date.now(),rel=p.sessions.map(k=>({s:SESS[k],st:sessionState(SESS[k],now)})),open=rel.filter(x=>x.st.open);let main;
 if(p.cat==='crypto')main='🟢 שוק פתוח 24/7'+(open.length?' · פעיל כעת: '+open.map(x=>x.s.emoji+' '+x.s.short).join(' + '):' · שעות שקטות יחסית');
 else if(open.length)main=open.map(x=>`🟢 ${x.s.emoji} ${x.s.name} פתוח · נסגר ב-${ilTime(x.st.cur.c)} (בעוד ${dur(x.st.cur.c-now)})`).join('<br>');
 else{const nx=rel.filter(x=>x.st.next).sort((a,b)=>a.st.next.o-b.st.next.o)[0];main='⚪ אין סשן מרכזי פתוח'+(nx?` · הבא: ${nx.s.emoji} ${nx.s.short} ב-${ilTime(nx.st.next.o)} (בעוד ${dur(nx.st.next.o-now)})`:'');}
 const times=rel.map(x=>{const w=x.st.cur||x.st.next;return w?`${x.s.emoji} ${x.s.short}: ${ilTime(w.o)} ← ${ilTime(w.c)}`:'';}).join('<br>');
 el.innerHTML=main.replace(/<br>/g,' · ');const tm=$('dnaTimes');if(tm)tm.innerHTML=times;}
function renderSessBoard(){const now=Date.now();$('sessBoard').innerHTML=Object.values(SESS).map(s=>{const st=sessionState(s,now),w=st.cur||st.next;if(!w)return '';const pct=st.open?Math.round((now-w.o)/(w.c-w.o)*100):0;
 return `<div class="sess-card ${st.open?'open':''}"><b>${s.emoji} ${s.name}</b><div class="bar"><i style="width:${pct}%"></i></div><div class="${st.open?'g':'muted'}" style="font-weight:700">${st.open?'🟢 פתוח · נסגר בעוד '+dur(w.c-now):'⚪ סגור · נפתח בעוד '+dur(w.o-now)}</div><div class="muted small" style="margin-top:4px">${ilTime(w.o)} ← ${ilTime(w.c)}</div></div>`;}).join('');}
/* ===== אירועים והמלצות חמות ===== */
const nyTs=(y,m,d,h,mi)=>localToUtc(y,m,d,h,mi,'America/New_York'),ALLH={metals:'high',indices:'high',crypto:'high',forex:'high'};
const BASE_EVENTS=[
 {name:'החלטת ריבית: הפד (FOMC)',ts:nyTs(2026,12,9,14,0),aff:ALLH,note:'כולל תחזיות (SEP) ומסיבת עיתונאים שמייצרת תנודה נוספת.'},
 {name:'החלטת ריבית: SNB (שוויץ)',ts:Date.UTC(2026,11,10,8,30),aff:{forex:'med',metals:'low'}},
 {name:'החלטת ריבית: BoE (בריטניה)',ts:Date.UTC(2026,11,17,12,0),aff:{forex:'high',indices:'med',metals:'med'},note:'"Super Thursday": BoE ו-ECB באותו יום.'},
 {name:'החלטת ריבית: ECB',ts:Date.UTC(2026,11,17,13,15),aff:{forex:'high',indices:'med',metals:'med',crypto:'low'},note:'כולל תחזיות חדשות. אמת שעה בלוח החי.'},
 {name:'החלטת ריבית: BoJ (יפן)',ts:Date.UTC(2026,11,18,3,0),aff:{forex:'med',indices:'low',crypto:'low'}}];
[[2027,1,27],[2027,3,17],[2027,4,28],[2027,6,9],[2027,7,28],[2027,9,15],[2027,10,27],[2027,12,8]].forEach(([y,m,d])=>BASE_EVENTS.push({name:'החלטת ריבית: הפד (FOMC)',ts:nyTs(y,m,d,14,0),aff:ALLH,note:'כולל מסיבת עיתונאים.'}));
function nfpEvents(){const o=[],n=new Date();for(let k=0;k<=3;k++){const y=n.getUTCFullYear(),m=n.getUTCMonth()+k,f=new Date(Date.UTC(y,m,1)),day=1+(5-f.getUTCDay()+7)%7,dt=new Date(Date.UTC(y,m,day));o.push({name:'דו״ח תעסוקה אמריקאי NFP (משוער)',ts:nyTs(dt.getUTCFullYear(),dt.getUTCMonth()+1,dt.getUTCDate(),8,30),aff:ALLH,note:'התאריך משוער (שישי הראשון). אמת בלוח החי.'});}return o;}
const allEvents=()=>[...BASE_EVENTS,...nfpEvents()].sort((a,b)=>a.ts-b.ts);
function renderEvents(){const cat=ASSET_PROFILES[currentAsset].cat,now=Date.now(),L=allEvents().filter(e=>e.ts>now-18*36e5&&e.ts<now+75*864e5).slice(0,9);
 $('evList').innerHTML=L.map(e=>{const lv=e.aff[cat],d=e.ts-now,b=lv?`<span class="badge ${lv==='high'?'b-hi':lv==='med'?'b-md':'b-lo'}">${lv==='high'?'השפעה גבוהה':lv==='med'?'בינונית':'נמוכה'}</span>`:'<span class="badge muted">לא רלוונטי</span>';
  return `<div class="ev-row ${d<0?'past':''}"><div><strong>${esc(e.name)}</strong><div class="muted small">${ilTime(e.ts)} · ${d>0?'בעוד '+dur(d):'לפני '+dur(d)}</div>${e.note?`<div class="muted small">${esc(e.note)}</div>`:''}</div>${b}</div>`;}).join('')||'<p class="muted">אין אירועים ברשימה.</p>';}
function hotRecs(){const p=ASSET_PROFILES[currentAsset],cat=p.cat,now=Date.now(),out=[];
 const adv={metals:'זהב וכסף רגישים לריבית ולדולר: הקטן פוזיציה, הרחק סטופים מהרעש והימנע מכניסה חדשה 15 דקות לפני ואחרי.',indices:'מדדי המניות מגיבים לריבית ולתשואות: צפה לתנודה חדה בהודעה ובמסיבת העיתונאים.',crypto:'קריפטו מושפע מנזילות הדולר: מהלכי שווא תכופים סביב ההודעה. חכה לנר סגירה.',forex:'הדולר והאירו מגיבים מיד לריבית; ה-Spread מתרחב לרגע.'};
 allEvents().forEach(e=>{const lv=e.aff[cat];if(!lv)return;const d=e.ts-now;if(d>0&&d<72*36e5)out.push({lv,icon:'🔥',t:`${e.name} בעוד ${dur(d)}`,x:adv[cat]+(e.note?' '+e.note:'')});else if(d<=0&&d>-18*36e5)out.push({lv:'med',icon:'🧭',t:`קרה: ${e.name} (לפני ${dur(d)})`,x:'אחרי אירוע גדול השוק נוטה לרטסט (חזרה לרמה שנפרצה). חכה לנר סגירה לפני כניסה.'});});
 const dt=new Date(now),wd=dt.getUTCDay(),h=dt.getUTCHours();
 if(cat!=='crypto'&&((wd===5&&h>=22)||wd===6||(wd===0&&h<22)))out.push({lv:'low',icon:'🌙',t:'השוק סגור לסופ״ש',x:'תכנן רמות לשבוע הבא וקח בחשבון גאפ בפתיחה.'});
 if(cat==='crypto'&&(wd===6||wd===0))out.push({lv:'med',icon:'⚠️',t:'סוף שבוע בקריפטו',x:'נזילות נמוכה ופריצות שווא תכופות. הקטן פוזיציה.'});
 p.sessions.forEach(k=>{const s=SESS[k],st=sessionState(s,now);if(st.open&&st.cur.c-now<45*60000)out.push({lv:'med',icon:'⏰',t:`${s.emoji} ${s.short} נסגר בעוד ${dur(st.cur.c-now)}`,x:'הנזילות יורדת לקראת הסגירה. הימנע מעסקאות חדשות ארוכות.'});else if(!st.open&&st.next&&st.next.o-now<30*60000)out.push({lv:'med',icon:'🔔',t:`${s.emoji} ${s.short} נפתח בעוד ${dur(st.next.o-now)}`,x:'בפתיחה נפוצים מהלכי שווא (Judas Swing). חכה לאישור.'});});
 const an=AN[currentAsset],b=an&&an.tf&&(an.tf.H4||an.tf.H1);
 if(b){const r0=b.res[0],s0=b.sup[0],pr=b.price;
  if(r0&&r0.p-pr<0.6*b.atr)out.push({lv:'med',icon:'🧱',t:`המחיר צמוד להתנגדות ${fmtP(r0.p)}`,x:'סיכוי לדחייה או פריצה. נר סגירה מעל = פריצה, נר דחייה = שורט.'});
  if(s0&&pr-s0.p<0.6*b.atr)out.push({lv:'med',icon:'🛟',t:`המחיר צמוד לתמיכה ${fmtP(s0.p)}`,x:'אזור שבו קונים נכנסים. חפש נר היפוך עם אישור וסטופ מתחת לרמה.'});
  if(b.rsi>70)out.push({lv:'low',icon:'📈',t:`RSI גבוה (${b.rsi.toFixed(0)})`,x:'קניית יתר: לא רודפים, ממתינים לתיקון.'});if(b.rsi<30)out.push({lv:'low',icon:'📉',t:`RSI נמוך (${b.rsi.toFixed(0)})`,x:'מכירת יתר: זהירות משורט מאוחר.'});}
 const sg=SIG[currentAsset];if(sg&&sg.tfs){const best=liveList(currentAsset,60)[0];if(best)out.push({lv:best.grade==='A'?'high':'med',icon:'🎯',t:`איתות ${best.d>0?'לונג':'שורט'} פעיל ב-${best.tf} (ציון ${best.score})`,x:'לחץ על "איתותים" לראות את הניתוח המלא ותוכנית הסיכון.'});}
 if(cat==='crypto'&&FNG){const v=+FNG.value;if(v<=25||v>=75)out.push({lv:'low',icon:'🧠',t:`פחד וחמדנות: ${v} (${FNG.cls})`,x:v<=25?'פחד קיצוני מסמן לעיתים אזור הזדמנות, אך לא סיגנל לבד.':'חמדנות קיצונית: הדק סטופים ואל תרדוף.'});}
 const o={high:0,med:1,low:2};return out.sort((a,b)=>o[a.lv]-o[b.lv]).slice(0,6);}
function renderHot(){const L=hotRecs();$('hotGrid').innerHTML=L.length?L.map(x=>`<div class="hot-card ${x.lv}"><b>${x.icon} ${esc(x.t)}</b><p>${esc(x.x)}</p></div>`).join(''):'<div class="hot-card"><b>✅ אין התראות חמות כרגע</b><p>אין אירוע גדול קרוב. זמן טוב להכנה ולניתוח.</p></div>';$('hotMeta').textContent='עודכן '+new Date().toLocaleTimeString('he-IL',{timeZone:'Asia/Jerusalem',hour:'2-digit',minute:'2-digit'});}
