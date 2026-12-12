/* ועדה · מנוע הוועדה המשותף (טופס, איתותים, תרחישי לייב) */
/* ===== מנוע הוועדה (משותף לטופס, לאיתותים ולתרחישי לייב) ===== */
const CMT={W:{trend4:14,trend1:7,e200:9,rsi:8,obs:5,clear:6,prot:6,noprot:5,fib:4,macro:4,event:10,calm:3,scen:.4,morning:4,rrBad:22,rrLow:9,rrOk:5,rrGood:12,rrFar:3,tight:12,okStop:6,wide:5,size:15,sizeOk:4,stop:20}};
/* אירועים בעלי השפעה גבוהה לנכס: לוח האירועים של המערכת + אירועי ניתוח הבוקר */
function cmtEvents(a){const cat=(ASSET_PROFILES[a]||{}).cat,o=[];try{allEvents().forEach(e=>{if(e.aff&&e.aff[cat]==='high')o.push({ts:e.ts,e:e.name});});}catch(x){}
 ((AG.d&&AG.d.events)||[]).forEach(e=>{if(e.imp==='גבוה'){const ts=+new Date(e.t);if(!o.some(z=>Math.abs(z.ts-ts)<20*6e4))o.push({ts,e:e.e});}});return o.sort((x,y)=>x.ts-y.ts);}
/* חלון חסימה סביב אירוע: 60 דק׳ לפני עד 60 דק׳ אחרי */
const EVWIN={pre:60*6e4,post:60*6e4};
function evBlockAt(a,t){return cmtEvents(a).find(e=>t>=e.ts-EVWIN.pre&&t<=e.ts+EVWIN.post)||null;}
/* הקשר שוק לוועדה מתוך נרות שכבר נטענו, חתוך עד רגע מסוים כדי שלא "יציץ לעתיד" */
async function cmtCtxFetch(a){const [k1,k4]=await Promise.all([getKlines(a,'1h',500),getKlines(a,'4h',500)]);if(!k1||!k4)return null;
 const h1=analyze(k1.data),h4=analyze(k4.data),X4=mkX(k4.data,240);return {h1,h4,e200:gEMA(X4,200)[X4.n-1],live:h1.price};}
/* הליבה: מקבלת עסקה והקשר, מחזירה פרוטוקול מלא */
function cmtCore(inp,ctx,opt){opt=opt||{};const W=CMT.W,a=inp.a,L=inp.dir==='long'?1:-1,e=inp.e,s=inp.s,t=inp.t,q=inp.q,now=opt.at||Date.now();
 const {h1,h4,e200,live}=ctx,A=AG.d&&AG.d.assets&&AG.d.assets[a],R=[],veto=[],fix=[];let sc=50;
 let ak=0;const add=(rd,side,w,txt,id)=>{const k=ak++;if(opt.skip&&opt.skip.has(k))return false;R.push({k,id:id||'',rd,side,w:Math.round(w),txt});sc+=w;return true;}; /* k = מספר הגורם (יציב בין הרצות), opt.skip = גורמים לשליפה (ג׳נגה באנטומיה) */
 const atr=h1.atr,atr4=h4.atr,risk=Math.abs(e-s),rew=Math.abs(t-e),rr=risk?rew/risk:0,aR=opt.atrRef||atr,aLab=opt.atrLab||'שעתי',dA=risk/aR;
 const tw=v=>L>0?v==='עולה':v==='יורד',ta=v=>L>0?v==='יורד':v==='עולה';
 if(ctx.ma){const k=maStackScore(ctx.ma.h1,L),k4=maStackScore(ctx.ma.h4,L),pt=(k.pts*.4+k4.pts*.6);if(pt>=.4)add(1,'pro',8,`ממוצעים 7/13/50/200/400/800: המחיר ובסדר הממוצעים בכיוון העסקה (ציון ${pt.toFixed(2)}).`,'ma');else if(pt<=-.4)add(1,'con',-8,`ממוצעים 7/13/50/200/400/800: המחיר ובסדר הממוצעים נגד העסקה (ציון ${pt.toFixed(2)}).`,'ma');
  const e50=ctx.ma.h1.rows[2];if(e50&&e50.ok&&Math.abs(h1.price-e50.v)>3*atr&&L*(h1.price-e50.v)>0)add(1,'con',-4,`המחיר מתוח ${(Math.abs(h1.price-e50.v)/atr).toFixed(1)} ATR מעל EMA50 השעתי. כניסה כאן רודפת אחרי המהלך.`,'stretch');}
 // סבב 1 · טכני
 if(tw(h4.trend))add(1,'pro',W.trend4,`המגמה ב-4 שעות ${h4.trend}, בכיוון העסקה. אתה שוחה עם הזרם.`,'trend4');else if(ta(h4.trend))add(1,'con',-W.trend4,`המגמה ב-4 שעות ${h4.trend}, נגד העסקה. זה מסחר נגד הזרם.`,'trend4');else add(1,'neu',0,'ב-4 שעות המחיר מדשדש, בלי מגמה ברורה.','trend4');
 if(tw(h1.trend))add(1,'pro',W.trend1,`גם בשעתי המגמה ${h1.trend}.`,'trend1');else if(ta(h1.trend))add(1,'con',-W.trend1,`בשעתי המגמה ${h1.trend}, כלומר הטיימינג עוד לא שם.`,'trend1');
 if(e200){const ab=live>e200;if((L>0)===ab)add(1,'pro',W.e200,`המחיר ${ab?'מעל':'מתחת'} לממוצע 200 ב-4 שעות (${fmtP(e200)}). הצד הנכון של המגמה הארוכה.`,'e200');else add(1,'con',-W.e200,`המחיר ${ab?'מעל':'מתחת'} לממוצע 200 ב-4 שעות (${fmtP(e200)}). הצד הלא נכון של המגמה הארוכה.`,'e200');}
 const r1=h1.rsi;if(L>0&&r1>70)add(1,'con',-W.rsi,`RSI שעתי ${r1.toFixed(0)}: קנוי-יתר. קנייה כאן היא רדיפה אחרי המחיר.`,'rsi');else if(L<0&&r1<30)add(1,'con',-W.rsi,`RSI שעתי ${r1.toFixed(0)}: מכור-יתר. מכירה כאן היא רדיפה אחרי המחיר.`,'rsi');else if((L>0&&r1<38)||(L<0&&r1>62))add(1,'pro',5,`RSI שעתי ${r1.toFixed(0)}: יש מקום לתנועה בכיוון שלך.`,'rsi');else add(1,'neu',0,`RSI שעתי ${r1.toFixed(0)}: ניטרלי.`,'rsi');
 const lvAll=[...h1.res,...h1.sup,...h4.res,...h4.sup].map(x=>x.p).concat(opt.noAna?[]:pvAnaLevels(A));
 const lo=Math.min(e,t),hi=Math.max(e,t),obs=[...new Set(lvAll.filter(v=>v>lo+atr*.3&&v<hi-atr*.3).map(v=>Math.round(v)))].sort((x,y)=>L>0?x-y:y-x);
 if(obs.length){add(1,'con',-Math.min(12,obs.length*W.obs),`יש ${obs.length>1?obs.length+' רמות':'רמה'} בדרך ליעד: ${obs.slice(0,3).map(fmtP).join(', ')}. המחיר עלול להיעצר שם.`,'obs');fix.push(`שקול לקחת חלק מהרווח ב-${fmtP(obs[0])}, הרמה הראשונה בדרך.`);}else add(1,'pro',W.clear,'הדרך מהכניסה ליעד פנויה מרמות משמעותיות.','obs');
 const prot=lvAll.filter(v=>L>0?(v<e&&v>s+atr*.15):(v>e&&v<s-atr*.15));
 if(prot.length)add(1,'pro',W.prot,`הסטופ מוגן מאחורי רמה (${fmtP(L>0?Math.max(...prot):Math.min(...prot))}). כדי להגיע אליו המחיר צריך לשבור אותה קודם.`,'prot');else{add(1,'con',-W.noprot,'אין רמה שמגינה על הסטופ. הוא יושב "באוויר".','prot');const cand=lvAll.filter(v=>L>0?v<e:v>e).sort((x,y)=>L>0?y-x:x-y)[0];if(cand)fix.push(`הזז את הסטופ אל מעבר לרמה ${fmtP(cand)}: ${fmtP(cand-L*atr*.4)}.`);}
 const fibs=(h4.fib.lv||[]).concat(!opt.noAna&&A&&A.technical.fib?A.technical.fib.levels.map(l=>+l[1]):[]);if(pvNear(fibs,e,atr4*.3))add(1,'pro',W.fib,'הכניסה יושבת על רמת פיבונאצ׳י. יש לה היגיון טכני.','fib');
 // סבב 2 · מאקרו
 if(A&&!opt.noAna){let m=0;A.macro.drivers.forEach(d=>{m+=d.impact==='חיובי'?L:d.impact==='שלילי'?-L:0;});m=Math.max(-3,Math.min(3,m));
  if(m>0)add(2,'pro',m*W.macro,`הרקע הכלכלי תומך בכיוון שלך: ${A.macro.drivers.filter(d=>d.impact===(L>0?'חיובי':'שלילי')).map(d=>d.n).join(', ')}.`,'macro');
  else if(m<0)add(2,'con',m*W.macro,`הרקע הכלכלי נגדך: ${A.macro.drivers.filter(d=>d.impact===(L>0?'שלילי':'חיובי')).map(d=>d.n).join(', ')}.`,'macro');
  else add(2,'neu',0,'הגורמים הכלכליים מאוזנים.','macro');
 }else add(2,'neu',0,'אין ניתוח מאקרו עדכני לנכס הזה. השיקול הזה לא נספר.','macro');
 const evH=opt.evH||24,evs=cmtEvents(a).filter(x=>x.ts>now-36e5&&x.ts<now+evH*36e5);
 if(evs.length){const ev=evs[0],dm=Math.round((ev.ts-now)/6e4),when=dm<0?'לפני '+(-dm)+' דק׳':dm<60?'בעוד '+dm+' דק׳':'בעוד '+Math.round(dm/60)+' שע׳';add(2,'con',-W.event,`אירוע בעל השפעה גבוהה: ${ev.e} (${when}). זה מגדיל את הסיכון לקפיצה מעל הסטופ.`,'event');fix.push(`חכה עד אחרי "${ev.e}" ולסגירת נר 4 שעות אחריו.`);}else add(2,'pro',W.calm,`אין אירוע כלכלי גדול ב-${evH} השעות הקרובות.`,'event');
 // סבב 3 · תרחישים
 if(A&&!opt.noAna){const me=A.scenarios.find(x=>x.n===(L>0?'שורי':'דובי')),op=A.scenarios.find(x=>x.n===(L>0?'דובי':'שורי'));const d=(me.p-op.p);
  if(d>0)add(3,'pro',d*W.scen,`התרחיש בכיוון שלך (${me.n}, ${me.p}%) סביר יותר מההפוך (${op.p}%). יעד התרחיש: ${me.target}.`,'scen');
  else if(d<0)add(3,'con',d*W.scen,`התרחיש בכיוון שלך (${me.n}, ${me.p}%) פחות סביר מההפוך (${op.n}, ${op.p}%).`,'scen');
  else add(3,'neu',0,`התרחישים שקולים (${me.p}% מול ${op.p}%).`,'scen');
  if(A.risk.verdict==='לחכות')add(3,'con',-W.morning,`פסק הדין של ניתוח הבוקר הוא "לחכות": ${A.risk.verdict_why.split('.')[0]}.`,'morning');
 }else add(3,'neu',0,'אין תרחישים עדכניים לנכס הזה.','scen');
 // סבב 4 · סיכונים
 if(L>0?!(s<e&&e<t):!(s>e&&e>t)){if(add(4,'con',-30,'הסטופ או היעד בצד הלא נכון של הכניסה. העסקה לא תקינה.','side'))veto.push('הסטופ או היעד בצד הלא נכון של הכניסה.');}
 if(rr<1){if(add(4,'con',-W.rrBad,`יחס סיכון/סיכוי ${rr.toFixed(2)}: אתה מסכן יותר ממה שאתה יכול להרוויח.`,'rr'))veto.push('יחס סיכון/סיכוי מתחת ל-1.');}
 else if(rr<1.5)add(4,'con',-W.rrLow,`יחס סיכון/סיכוי ${rr.toFixed(2)}: נמוך. צריך אחוז הצלחה גבוה מאוד כדי להרוויח לאורך זמן.`,'rr');
 else if(rr<=5)add(4,'pro',rr>=2?W.rrGood:W.rrOk,`יחס סיכון/סיכוי ${rr.toFixed(2)}: ${rr>=2?'מצוין':'סביר'}.`,'rr');
 else add(4,'con',-W.rrFar,`יחס סיכון/סיכוי ${rr.toFixed(2)}: היעד שאפתני מאוד, הסיכוי להגיע אליו נמוך.`,'rr');
 if(rr<1.5&&rr>0){const nt=e+L*risk*2;fix.push(`ליחס של 1:2 היעד צריך להיות ${fmtP(nt)}${obs.length&&(L>0?obs[0]<nt:obs[0]>nt)?' (שים לב לרמה '+fmtP(obs[0])+' בדרך)':''}.`);}
 if(dA<.8){add(4,'con',-W.tight,`הסטופ צמוד מדי: ${dA.toFixed(1)} ATR ${aLab}. תנודה רגילה יכולה להוציא אותך.`,'stop');fix.push(`סטופ מינימלי מומלץ: ${fmtP(e-L*aR*1.2)} (1.2 ATR).`);}
 else if(dA<=4)add(4,'pro',W.okStop,`מרחק הסטופ ${dA.toFixed(1)} ATR ${aLab}: מאפשר למחיר לנשום.`,'stop');
 else add(4,'con',-W.wide,`הסטופ רחוק (${dA.toFixed(1)} ATR). הגודל חייב להיות קטן בהתאם.`,'stop');
 const dist=Math.abs(e-live)/atr;if(dist>3)add(4,'neu',0,`הכניסה רחוקה מהמחיר הנוכחי (${fmtP(live)}). זו פקודה ממתינה, והתנאים עשויים להשתנות עד שתתמלא.`,'dist');
 const rk=appData.risk||{};let rec=null,rp=null;if(rk.capital>0&&risk>0){rec=rk.capital*(rk.riskPct||1)/100/risk;if(q>0){rp=q*risk/rk.capital*100;if(rp>2){add(4,'con',-W.size,`בכמות שהזנת אתה מסכן ${rp.toFixed(1)}% מהחשבון. מעל 2% זה מסוכן.`,'size');fix.push(`כמות מומלצת לפי הכללים שלך: ${rec.toFixed(rec<10?3:1)} יחידות.`);}else add(4,'pro',W.sizeOk,`בכמות שהזנת אתה מסכן ${rp.toFixed(1)}% מהחשבון. בטווח הבטוח.`,'size');}}
 if(!opt.noRiskState){try{if(riskState().lvl==='stop'){if(add(4,'con',-W.stop,'כללי "הגנה על ההון" שלך במצב עצירה להיום.','riskstate'))veto.push('כללי ההגנה שלך אומרים לעצור היום.');}}catch(x){}}
 sc=Math.max(0,Math.min(100,Math.round(sc)));const v=veto.length?'לוותר':sc>=68?'לבצע':sc>=45?'לחכות':'לוותר';
 const pros=R.filter(x=>x.w>0).sort((x,y)=>y.w-x.w),cons=R.filter(x=>x.w<0).sort((x,y)=>x.w-y.w);
 const why=veto.length?'וטו: '+veto.join(' '):v==='לבצע'?`הטיעונים בעד חזקים יותר. החזק ביותר: ${pros[0]?pros[0].txt:''}`:v==='לחכות'?`העסקה לא גרועה, אבל לא בשלה. החסם העיקרי: ${cons[0]?cons[0].txt:''}`:`יותר מדי נגד. החסם העיקרי: ${cons[0]?cons[0].txt:''}`;
 return {t:now,a,dir:inp.dir,e,s,t2:t,q:q>0?q:null,live,score:sc,v,why,R,fix,rr,dA,rec,rp,veto:veto.length>0};}
async function pvRun(){pvKeep();const a=PV.form.a;PV.err='';PV.busy=true;agRender();
 try{
  if(!AG.d){try{AG.d=await hj('analyses.json?t='+Date.now());AG.t=Date.now();}catch(e){}}
  const ctx=await cmtCtxFetch(a);if(!ctx)throw 'לא הצלחתי למשוך נרות חיים לנכס הזה. נסה שוב בעוד רגע.';
  let e=pvNum('pvE');if(!(e>0))e=ctx.live;const s=pvNum('pvS'),t=pvNum('pvT'),q=pvNum('pvQ');
  if(!(s>0)||!(t>0))throw 'צריך להזין סטופ ויעד.';
  PV.cur=cmtCore({a,dir:PV.dir,e,s,t,q},ctx);PV.cur.why_in=PV.form.w||'';
  appData.posReviews=appData.posReviews||[];appData.posReviews.unshift(PV.cur);appData.posReviews=appData.posReviews.slice(0,50);saveData();
 }catch(err){PV.err=typeof err==='string'?err:'משהו השתבש בבדיקה. נסה שוב.';}
 PV.busy=false;agRender();}
function pvResult(P){const RD={1:['סבב I','האנליסט הטכני'],2:['סבב II','האנליסט הכלכלי (מאקרו)'],3:['סבב III','מנהל התרחישים'],4:['סבב IV','מנהל הסיכונים']},cls=P.v==='לבצע'?'go':P.v==='לוותר'?'no':'wait',nm=ASSET_PROFILES[P.a]?ASSET_PROFILES[P.a].short:P.a;
 let h=`<div class="lx-verdict"><div class="lx-orn">◆ פסק הדין ◆</div><div class="lx-seal"><b>${P.score}</b><span>מתוך 100</span></div><div class="lx-vtxt ${cls}">${esc(P.v)}</div><p class="muted" style="margin-top:4px">${esc(nm)} · ${P.dir==='long'?'▲ קנייה':'▼ מכירה'} · כניסה ${fmtP(P.e)}</p>
 <div class="lx-meter"><i style="right:calc(${P.score}% - 2px)"></i></div><div style="display:flex;justify-content:space-between" class="small muted"><span>לוותר</span><span>לחכות</span><span>לבצע</span></div>
 <p class="doc" style="margin-top:10px">${esc(P.why)}</p>
 <div class="lx-kpis"><div><span>סיכון/סיכוי</span><b>1:${P.rr.toFixed(2)}</b></div><div><span>סטופ (ATR)</span><b>${P.dA.toFixed(1)}</b></div><div><span>סטופ</span><b>${fmtP(P.s)}</b></div><div><span>יעד</span><b>${fmtP(P.t2)}</b></div><div><span>מחיר בבדיקה</span><b>${fmtP(P.live)}</b></div>${P.rec?`<div><span>כמות מומלצת</span><b>${P.rec.toFixed(P.rec<10?3:1)}</b></div>`:''}</div></div>`;
 h+=`<div class="card"><h3 style="margin-bottom:4px">פרוטוקול הדיון</h3><p class="muted small">ירוק = הסנגור (בעד העסקה) · אדום = הקטגור (נגד) · זהב = הערה ניטרלית</p>`;
 [1,2,3,4].forEach(n=>{const it=P.R.filter(x=>x.rd===n);if(!it.length)return;const net=it.reduce((a,x)=>a+x.w,0);
  h+=`<div class="lx-round"><div class="lx-rh"><span>${RD[n][0]} · ${RD[n][1]}</span><span class="small" style="color:${net>0?'#5fe0a6':net<0?'#ff8a94':'#e8d3a0'}">${net>0?'+':''}${net}</span></div>${it.map(x=>`<div class="lx-say"><div class="lx-av ${x.side}">${x.side==='pro'?'🐂':x.side==='con'?'🐻':'⚖️'}</div><div><div class="who">${x.side==='pro'?'הסנגור':x.side==='con'?'הקטגור':'הערת הוועדה'}</div><div class="txt">${esc(x.txt)}</div></div></div>`).join('')}</div>`;});
 h+=`</div>`;
 if(P.fix.length)h+=`<div class="card"><h3 style="margin-bottom:6px">איך לשפר את העסקה</h3><ul class="lx-fix doc">${P.fix.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`;
 if(P.why_in)h+=`<div class="card"><h3 style="margin-bottom:6px">הנימוק שלך</h3><p class="doc">${esc(P.why_in)}</p></div>`;
 return h;}
