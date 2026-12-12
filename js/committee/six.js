/* ועדה · ועדת 6 התפקידים: הוועדה היחידה במערכת. מחליפה את ועדת הסקילים ואת פרוטוקול הוועדה הישן.
   בודקת עסקה אחת רק כשהמשתמש לוחץ "בדוק איתות זה". לא חוסמת ולא מסננת שום איתות.
   שפה אחת: לבצע / לחכות / לוותר, ציון באחוזים ודרגה A/B/C.

   התפקידים והמשקל שלהם בציון:
   1. סורק גרפים      20  מגמת H1 (EMA20/50) + בדיקות מבנה אופציונליות (נזילות, FVG, BOS, פיבו, מספרים עגולים, יום/שבוע קודם)
   2. חדשות           15  אירועי מאקרו בהשפעה גבוהה בחלון העסקה + כותרות (מידע)
   3. תזמון כניסה      15  איפה המחיר עכשיו ביחס לכניסה (ביחידות R) וכמה זמן עבר מהאיתות
   4. תכנון יציאה      15  כמה רחוק TP1/TP2/TP3 ביחס לתנועה הרגילה (ATR של H1) בחלון הזמן
   5. Time Machine    25  10,000 הרצות של המשך המחיר מנרות 5 דק' של הנכס באותה שעה ביום + בדיקת עבר
   6. מנהל סיכונים     10  סטופ מול ATR, עסקאות פתוחות קשורות (זהב/כסף, מדדים, קריפטו). בלי מגבלות הפסד.
   השערים הישנים (מגמה גבוהה, אירוע, כפילות, סוג תנאי יחיד) מוצגים כיועצים בלבד ולא משפיעים על ההחלטה. */

const CM6_W={scan:20,news:15,time:15,exit:15,tm:25,risk:10};
const CM6_N={scan:'סורק גרפים',news:'חדשות',time:'תזמון כניסה',exit:'תכנון יציאה (TP1/TP2/TP3)',tm:'Time Machine',risk:'מנהל סיכונים'};
const CM6_OPT=[{id:'liq',n:'נזילות',d:'גבוהים/נמוכים שווים: שם יושבים סטופים'},{id:'fvg',n:'FVG',d:'פער מחיר שלא נסגר'},{id:'bos',n:'BOS',d:'שבירת המבנה האחרונה ב-H1'},
 {id:'fib',n:'פיבונאצ׳י',d:'כניסה באזור תיקון 0.5–0.618'},{id:'psy',n:'רמות פסיכולוגיות',d:'מספר עגול בדרך ליעד'},{id:'pd',n:'גבוה/נמוך יום קודם',d:'PDH/PDL'},{id:'pw',n:'גבוה/נמוך שבוע קודם',d:'PWH/PWL'}];
const CM6_H={M5:36,M15:48,H1:144,H4:288,Daily:432};   /* חלון ה-Time Machine בנרות של 5 דק' */
const CM6={cur:null,busy:'',err:'',live:{}};
const CM6_V={go:'לבצע',wait:'לחכות',no:'לוותר'};

function cm6Data(){const d=appData.cm6||(appData.cm6={});d.opt=d.opt||{};d.rev=Array.isArray(d.rev)?d.rev:[];return d;}
function cm6OptOn(id){return cm6Data().opt[id]!==0;}
function cm6OptToggle(id){const o=cm6Data().opt;o[id]=cm6OptOn(id)?0:1;saveData();if(CM6.cur&&CM6.cur.tr)cm6Run(CM6.cur.tr,true);else cm6Render();}

/* ---------- העסקה הנבדקת: מבנה אחיד לאיתות קלאסי ולשולחן היומי ---------- */
function cm6FromSig(s){if(!s||!(s.e>0)||!(s.sl>0)||!s.tp)return null;
 const fam=(s.fams||[]).reduce((a,f)=>{a.n+=+f[3]||0;a.w+=+f[4]||0;a.R+=+f[5]||0;return a;},{n:0,w:0,R:0});
 return {src:'sig',key:s.key,asset:s.asset,d:s.d,e:s.e,sl:s.sl,tp:s.tp.slice(0,3),rs:[1.5,2.5,4],tf:s.tf,ct:s.t,t:s.tc||s.t+(TFMS[s.tf]||36e5),
  score:s.score,cats:s.cats||[],grade0:s.grade,fam,label:'מנוע האסטרטגיות · '+s.tf};}
function cm6FromDD(asset,an){const r=DDUI.res[asset],s=r&&r.anchors&&r.anchors[an];if(!s||!s.plan||!s.plan.ok||!s.trig)return null;const pl=s.plan;
 return {src:'dd',key:'dd|'+asset+'|'+an+'|'+s.t0,asset,d:pl.d,e:pl.e,sl:pl.stop,tp:pl.tp.slice(0,3),rs:pl.rs.slice(0,3),tf:'M5',ct:s.trig.t-DD_STEP,t:s.trig.t,
  win:Math.max(12,DD_CFG.window-1-s.trig.i),hist:s.hist?{n:s.hist.trig,tp1:s.hist.tp[0],stop:s.hist.stop}:null,label:'שולחן יומי · '+DD_ANCHORS[an].name};}

/* ---------- Time Machine כללי: מאגר לפי שעה ביום (288 סלוטים של 5 דק') ---------- */
function cm6Pool(bars){const P=Array.from({length:288},()=>[]);
 for(let i=1;i<bars.length;i++){const a=bars[i-1],b=bars[i];if(b.t-a.t!==DD_STEP||!(a.c>0))continue;P[Math.floor((b.t%864e5)/DD_STEP)].push([b.h/a.c,b.l/a.c,b.c/a.c]);}
 return P;}
/* מריץ N המשכים מהמחיר p0, מהסלוט שאחרי now, H נרות עם נתונים (סלוטים ריקים, כמו לילה במדדים, מדולגים) */
function cm6Sim(pool,tr,p0,now,H,N,seed){N=N||DD_CFG.replays;const rnd=ddRng(seed==null?DD_CFG.seed:seed),J=DD_CFG.jitter,d=tr.d,cnt=[0,0,0,0];let stops=0,neither=0,steps=0;
 const s0=Math.floor((now%864e5)/DD_STEP)+1;
 for(let n=0;n<N;n++){let p=p0,reached=0,stopped=false,k=0;
  for(let i=0;k<H&&i<H*4;i++){const sl=(s0+i)%288;if(!pool[sl].length)continue;k++;
   const j=((sl+Math.floor(rnd()*(2*J+1))-J)%288+288)%288,P=pool[j].length?pool[j]:pool[sl],r=P[Math.floor(rnd()*P.length)],hi=p*r[0],lo=p*r[1];
   if(!stopped&&reached<3){if(d>0?lo<=tr.sl:hi>=tr.sl)stopped=true;else while(reached<3&&(d>0?hi>=tr.tp[reached]:lo<=tr.tp[reached]))reached++;}
   p=p*r[2];if(stopped||reached===3)break;}
  if(!n)steps=k;cnt[reached]++;if(stopped&&!reached)stops++;if(!stopped&&!reached)neither++;}
 const at=j=>cnt.slice(j).reduce((a,b)=>a+b,0)/N;
 return {replays:N,bars:steps,pTP:[at(1),at(2),at(3)],pStop:stops/N,pNeither:neither/N};}
/* מה קרה לעסקה מאז הכניסה, על נרות 5 דק' סגורים */
function cm6Walk(tr,bars,now){const B=bars.filter(b=>b.t>=tr.t&&b.t+DD_STEP<=now);let reached=0,stopped=false,stopAt=0;
 for(const b of B){const sl=reached>=2?tr.tp[0]:reached>=1?tr.e:tr.sl;   /* ניהול: אחרי TP1 הסטופ לכניסה, אחרי TP2 ל-TP1 */
  if(tr.d>0?b.l<=sl:b.h>=sl){stopped=true;stopAt=reached;break;}
  while(reached<3&&(tr.d>0?b.h>=tr.tp[reached]:b.l<=tr.tp[reached]))reached++;if(reached===3)break;}
 return {reached,stopped,stopAt,n:B.length};}

const cm6Clamp=x=>Math.max(0,Math.min(100,Math.round(x)));
function cm6Grade(x){return x>=75?'A':x>=60?'B':'C';}
function cm6Verdict(x){return x>=65?'go':x>=45?'wait':'no';}

/* ---------- בדיקות אופציונליות (מבנה). כל בדיקה: סימן +1/0/-1 וטקסט ---------- */
function cm6Opts(tr,bars,now,px,atr){const H1=sxAgg(bars,36e5,now).slice(-240),d=tr.d,out=[],inPath=p=>d>0?p>px&&p<tr.tp[0]:p<px&&p>tr.tp[0],tol=atr*0.1;
 const add=(id,sg,t)=>out.push({id,n:(CM6_OPT.find(o=>o.id===id)||{}).n,sg,t});
 if(cm6OptOn('liq')){const L=sxLiquidity(H1,atr*0.15),mag=L.filter(g=>inPath(g.p)&&(d>0?g.side==='hi':g.side==='lo')),hunt=L.filter(g=>(d>0?g.side==='lo'&&g.p<tr.sl+0.3*atr&&g.p>tr.sl-0.5*atr:g.side==='hi'&&g.p>tr.sl-0.3*atr&&g.p<tr.sl+0.5*atr));
  if(hunt.length)add('liq',-1,'הסטופ יושב ליד '+(d>0?'נמוכים':'גבוהים')+' שווים ('+fmtP(hunt[0].p)+'): מקום שבו השוק "צד" סטופים');
  else if(mag.length)add('liq',1,(d>0?'גבוהים':'נמוכים')+' שווים בדרך ליעד ('+fmtP(mag[0].p)+'): נזילות שמושכת את המחיר');
  else add('liq',0,L.length?'יש אזורי נזילות, לא בדרך ולא ליד הסטופ':'לא נמצאו גבוהים/נמוכים שווים ב-H1');}
 if(cm6OptOn('fvg')){const G=sxFvg(H1,12),sup=G.filter(g=>g.d===d&&(d>0?g.hi<=px&&px-g.hi<1.5*atr:g.lo>=px&&g.lo-px<1.5*atr)),opp=G.filter(g=>g.d===-d&&inPath(d>0?g.lo:g.hi));
  if(opp.length)add('fvg',-1,'FVG נגדי בדרך ל-TP1 ('+fmtP(opp[0].lo)+'–'+fmtP(opp[0].hi)+')');
  else if(sup.length)add('fvg',1,'FVG תומך מאחורי הכניסה ('+fmtP(sup[0].lo)+'–'+fmtP(sup[0].hi)+')');
  else add('fvg',0,G.length?'אין FVG רלוונטי ליד העסקה':'אין FVG פתוח ב-H1');}
 if(cm6OptOn('bos')){const b=sxBos(H1,3);if(!b)add('bos',0,'אין מספיק נרות לזיהוי שבירת מבנה');
  else add('bos',b.d===d?1:-1,'שבירת המבנה האחרונה '+(b.d>0?'כלפי מעלה':'כלפי מטה')+' ב-'+fmtP(b.p)+(b.d===d?' (בכיוון העסקה)':' (נגד העסקה)'));}
 if(cm6OptOn('fib')){const f=sxFib(H1,120);if(!f)add('fib',0,'אין סווינג ברור');else{const z=f.lv.filter(l=>l.f===0.5||l.f===0.618),lo=Math.min(...z.map(l=>l.p)),hi=Math.max(...z.map(l=>l.p)),inZ=tr.e>=lo-0.25*atr&&tr.e<=hi+0.25*atr;
  add('fib',f.up===(d>0)&&inZ?1:0,(f.up===(d>0)?'תיקון בתוך מגמה בכיוון העסקה':'הסווינג האחרון נגד כיוון העסקה')+'. אזור 0.5–0.618: '+fmtP(lo)+'–'+fmtP(hi)+(inZ?' (הכניסה בתוכו)':''));}}
 if(cm6OptOn('psy')){const R=sxRounds(px,Math.abs(tr.tp[0]-px)+atr).filter(r=>inPath(r.p)&&Math.abs(r.p-px)>tol),mj=R.filter(r=>r.major);
  add('psy',mj.length?-1:0,mj.length?'מספר עגול חזק בדרך ל-TP1: '+fmtP(mj[0].p):R.length?'מספר עגול קטן בדרך ('+fmtP(R[0].p)+')':'אין מספר עגול בדרך ל-TP1');}
 const pr=(id,ms,nm)=>{if(!cm6OptOn(id))return;const P=sxPrevRange(bars,ms,now);if(!P){add(id,0,'אין נתונים ל'+nm);return;}const lv=d>0?P.h:P.l,tag=d>0?(id==='pd'?'PDH':'PWH'):(id==='pd'?'PDL':'PWL');
  if(d>0?px>P.h:px<P.l)add(id,1,'המחיר '+(d>0?'מעל':'מתחת ל')+tag+' ('+fmtP(lv)+'): פריצה של '+nm);
  else if(inPath(lv))add(id,-1,tag+' ('+fmtP(lv)+') בדרך ל-TP1: התנגדות סבירה');else add(id,0,tag+' '+fmtP(lv)+', לא בדרך ל-TP1');};
 pr('pd',864e5,'היום הקודם');pr('pw',6048e5,'השבוע הקודם');
 return out;}

/* ---------- יועצים: השערים הישנים, דעה בלבד ---------- */
function cm6Advisors(tr){const out=[],c={d:tr.d,t:tr.ct,score:tr.score||0,cats:tr.cats||[]},tf=tr.src==='sig'?tr.tf:'H1';
 try{const h=skHtf(tr.asset,tf,c);out.push({n:'מגמה גבוהה (H4/Daily)',ok:h.ok,t:h.hb&&h.hb.length?'יישור '+(h.m>=0?'+':'')+h.m.toFixed(2):'אין נתוני טיים-פריים גבוה'});}catch(e){}
 try{const e=evBlockAt(tr.asset,tr.t);out.push({n:'חלון אירוע מאקרו',ok:!e,t:e?esc(e.e)+' ('+ddHm(e.ts)+')':'אין אירוע גדול סביב הכניסה'});}catch(e){}
 if(tr.src==='sig'){try{const y=skTyp(c);out.push({n:'סוגי תנאים',ok:y.ok,t:y.n+' סוגי תנאים מסכימים'});}catch(e){}
  try{const u=skDup(tr.asset,tr.tf,c);out.push({n:'כפילות עם נכס קשור',ok:!u,t:u?'איתות חזק יותר ב-'+esc((ASSET_PROFILES[u]||{}).short||u):'אין כפילות'});}catch(e){}}
 return out;}

/* ---------- עסקאות פתוחות קשורות (לניהול סיכונים) ---------- */
function cm6OpenTrades(){const out=[];(appData.signals||[]).forEach(s=>{if(s.taken&&!s.done&&s.st==='open')out.push({key:s.key,asset:s.asset,d:s.d});});
 cm6Data().rev.forEach(r=>{if(!r.closed&&r.tr&&Date.now()-r.at<3*864e5&&r.v==='go')out.push({key:r.tr.key,asset:r.tr.asset,d:r.tr.d});});
 return out.filter((x,i,L)=>L.findIndex(y=>y.key===x.key)===i);}

/* ---------- הבדיקה עצמה: פונקציה טהורה על נרות אמיתיים ---------- */
function cm6Review(tr,bars,now,ctx){ctx=ctx||{};const d=tr.d,R={},why=[];if(!bars||bars.length<300)return {ok:false,why:'אין מספיק נרות 5 דקות לנכס'};
 const B=bars.filter(b=>b.t<now),px=B[B.length-1].c,H1=sxAgg(B,36e5,now),atr=sxAtr(H1,14)||Math.abs(tr.e-tr.sl),risk=Math.abs(tr.e-tr.sl),m=(px-tr.e)*d/risk,H=tr.win||CM6_H[tr.tf]||144,hrs=H*5/60;
 const w=cm6Walk(tr,B,now),stopNow=d>0?px<=tr.sl:px>=tr.sl;
 /* 1. סורק */
 const S=ddScan(B,now),al=S.trend===0?0:S.trend===d?1:-1,opts=cm6Opts(tr,B,now,px,atr),os=opts.reduce((a,o)=>a+o.sg,0);
 R.scan={sc:cm6Clamp((al>0?75:al<0?25:50)+Math.max(-20,Math.min(20,os*5))),t:['מגמת H1: '+(S.trend>0?'עולה':S.trend<0?'יורדת':'אין מגמה ברורה')+(al>0?' (בכיוון העסקה)':al<0?' (נגד העסקה)':''),
  opts.length?'בדיקות מבנה: '+opts.filter(o=>o.sg>0).length+' בעד, '+opts.filter(o=>o.sg<0).length+' נגד':'כל בדיקות המבנה כבויות']};
 /* 2. חדשות */
 const evs=[];try{cmtEvents(tr.asset).forEach(e=>evs.push(e));}catch(e){}try{ddMacroEvents(tr.asset,now).filter(e=>e.imp==='high').forEach(e=>evs.push({ts:e.ts,e:e.e}));}catch(e){}
 const win=evs.filter(e=>e.ts>now-30*6e4&&e.ts<now+hrs*36e5).sort((a,b)=>Math.abs(a.ts-now)-Math.abs(b.ts-now)),ne=win[0],near=ne&&Math.abs(ne.ts-now)<=36e5;
 const hl=ctx.headlines;R.news={sc:near?15:ne?45:80,t:[ne?(near?'⚠️ ':'')+esc(ne.e)+' '+(ne.ts>now?'בעוד '+dur(ne.ts-now):'לפני '+dur(now-ne.ts)):'אין אירוע מאקרו בהשפעה גבוהה בחלון העסקה ('+Math.round(hrs)+' שעות)',
  hl==null?'כותרות: אין מקור זמין כרגע':'כותרות ב-24 שעות: '+hl+' (מידע בלבד, בלי ניתוח רגש)']};
 /* 3. תזמון */
 const age=now-tr.t,tfms=tr.src==='dd'?DD_STEP*6:(TFMS[tr.tf]||36e5)*2;let ts=m<=-1?0:Math.abs(m)<=0.25?85:m>0.25&&m<=0.6?60:m>0.6?30:m>=-0.6?55:30;if(age>tfms&&ts>20)ts-=15;
 R.time={sc:ts,t:['המחיר עכשיו '+fmtP(px)+': '+(m>=0?'+':'')+m.toFixed(2)+'R מהכניסה'+(m>0.6?' (מאוחר, רודף אחרי המחיר)':m<-0.6?' (קרוב לסטופ)':''),'עברו '+dur(age)+' מהאיתות'+(age>tfms?' (ישן ביחס לטיים-פריים)':'')]};
 /* 4. יציאה */
 const exp=atr*Math.sqrt(hrs),k=tr.tp.map(t=>Math.abs(t-px)/exp);
 R.exit={sc:k[0]<=0.7?85:k[0]<=1.2?65:k[0]<=2?45:25,t:tr.tp.map((t,i)=>'TP'+(i+1)+' ('+tr.rs[i]+'R) '+fmtP(t)+': '+k[i].toFixed(1)+'× התנועה הרגילה ב-'+Math.round(hrs)+' שעות'),plan:['אחרי TP1: סטופ לכניסה (BE)','אחרי TP2: סטופ ל-TP1','TP3: יציאה מלאה']};
 /* 5. Time Machine */
 const past1=w.reached>=1||m>=tr.rs[0]||w.stopped||stopNow,sim=cm6Sim(cm6Pool(B),tr,px,now,H),a=sim.pTP[0],b=sim.pStop,be=1/(1+tr.rs[0]),edge=a+b>0?a/(a+b)-be:0;let tm=past1?50:cm6Clamp(50+edge*250);const ht=[];
 if(past1)ht.push('המחיר כבר עבר את TP1 או את הסטופ: ההרצות מתחילות מעבר לרמות ולכן לא נכללות בציון');
 if(tr.fam&&tr.fam.n>=20){const hs=cm6Clamp(50+tr.fam.R/tr.fam.n*100);tm=cm6Clamp(tm*0.75+hs*0.25);ht.push('בדיקת עבר של המשפחות: '+tr.fam.n+' עסקאות, '+(tr.fam.w/tr.fam.n*100).toFixed(0)+'% הצלחה, נטו '+(tr.fam.R>=0?'+':'')+tr.fam.R.toFixed(1)+'R');}
 else if(tr.hist&&tr.hist.n>=8){const g=tr.hist.tp1+tr.hist.stop,hs=g?cm6Clamp(50+(tr.hist.tp1/g-0.5)*250):50;tm=cm6Clamp(tm*0.75+hs*0.25);ht.push('אותה תבנית בעבר: '+tr.hist.n+' פעמים, TP1 '+tr.hist.tp1+', סטופ '+tr.hist.stop);}
 else ht.push('בדיקת עבר: מדגם קטן מדי, לא נכלל');
 R.tm={sc:tm,sim,t:[...(past1?ht.splice(0,1):[]),'TP1 לפני הסטופ: '+ddPct(a)+' · סטופ קודם: '+ddPct(b)+' · אף אחד: '+ddPct(sim.pNeither),'נקודת איזון ל-TP1 ב-'+tr.rs[0]+'R: '+ddPct(a+b>0?be*(a+b):0)+' ('+(edge>=0?'יתרון':'חיסרון')+' '+Math.abs(edge*100).toFixed(1)+' נק׳)',...ht]};
 /* 6. סיכונים */
 const sa=risk/atr,rel=cm6OpenTrades().filter(x=>x.key!==tr.key&&x.asset!==tr.asset&&GRP[x.asset]&&GRP[x.asset]===GRP[tr.asset]),same=rel.filter(x=>x.d===d);
 let rs=80;if(sa<0.3)rs-=25;else if(sa>4)rs-=10;rs-=15*same.length;
 R.risk={sc:cm6Clamp(rs),t:['סטופ '+(risk/tr.e*100).toFixed(2)+'% מהמחיר, '+sa.toFixed(2)+'× ATR של H1'+(sa<0.3?' (צפוף: רעש רגיל יוציא)':sa>4?' (רחב)':''),'יחס סיכוי-סיכון: '+tr.rs.map(r=>'1:'+r).join(' · '),
  same.length?'⚠️ כבר פתוחה עסקה באותו כיוון בנכס קשור: '+same.map(x=>esc((ASSET_PROFILES[x.asset]||{}).short||x.asset)).join(', '):'אין עסקה פתוחה קשורה','בלי מגבלת הפסד יומית או לעסקה (בוטלו)']};
 /* סיכום */
 let total=0;Object.keys(CM6_W).forEach(k=>total+=R[k].sc*CM6_W[k]/100);total=Math.round(total);let v=cm6Verdict(total);
 if(stopNow||(w.stopped&&!w.reached)){v='no';why.push('המחיר כבר נגע בסטופ');}
 else if(w.stopped){v='no';why.push('העסקה כבר נסגרה ('+(w.stopAt>=2?'ב-TP1 אחרי TP2':'באיזון אחרי TP1')+')');}
 else if(w.reached>=3||m>=tr.rs[2]){v='no';why.push('המחיר כבר הגיע ל-TP3: העסקה מוצתה');}
 else if(w.reached>=1||m>=tr.rs[0]){if(v==='go')v='wait';why.push('המחיר כבר הגיע ל-TP1: כניסה עכשיו היא רדיפה');}
 if(near&&v==='go'){v='wait';why.push('אירוע מאקרו בתוך שעה');}
 return {ok:true,at:now,tr,px,atr,roles:R,opts,adv:cm6Advisors(tr),total,grade:cm6Grade(total),v,why,walk:w};}

/* ---------- הפעלה מהממשק ---------- */
async function cm6Run(tr,quiet){if(!tr)return toast('אין מספיק נתונים לבדיקה');if(!DD_ASSETS[tr.asset]){CM6.err='הוועדה עובדת על 6 הנכסים: זהב, כסף, ביטקוין, אית׳ריום, נאסד״ק 100, S&P 500.';cm6Render();return;}
 CM6.busy=tr.key;CM6.err='';cm6Render();if(!quiet)cm6Scroll();
 try{const bd=await ddBars(tr.asset,false);if(!bd||!bd.bars||bd.bars.length<300){CM6.err='לא הצלחתי לטעון נרות 5 דקות ל-'+((ASSET_PROFILES[tr.asset]||{}).name||tr.asset)+'. אין מקור זמין כרגע.';return;}
  let hl=null;try{const L=await ddHeadlines(DD_NEWSQ[tr.asset]);hl=L&&L.length?L.length:(DDUI.news['q:'+DD_NEWSQ[tr.asset]]?0:null);}catch(e){}
  const r=cm6Review(tr,bd.bars,Date.now(),{headlines:hl});if(!r.ok){CM6.err=r.why;return;}r.src=bd.src;CM6.cur=r;cm6Save(r);}
 catch(e){CM6.err='הבדיקה נכשלה: '+esc(String(e&&e.message||e));}
 finally{CM6.busy='';cm6Render();}try{await cm6Live();}catch(e){}}
function cm6Check(key){const s=SIGIDX[key]||(appData.signals||[]).find(z=>z.key===key);try{closeSig();}catch(e){}if(currentSector!=='signals')switchSector('signals',document.querySelector('[data-sec=signals]'));cm6Run(cm6FromSig(s));}
function cm6CheckDD(asset,an){cm6Run(cm6FromDD(asset,an));}
function cm6Scroll(){const el=$('cm6Root');if(el&&el.scrollIntoView)setTimeout(()=>el.scrollIntoView({behavior:'smooth',block:'start'}),30);}
/* שמירת הבדיקה (תקציר בלבד). מעבר ל-40 בדיקות: הישנות עוברות לארכיון ורק אחרי שהשמירה הצליחה יוצאות מהרשימה */
function cm6Save(r){const D=cm6Data(),row={id:r.tr.key+'|'+r.at,at:r.at,tr:r.tr,total:r.total,g:r.grade,v:r.v,px:r.px,sc:Object.keys(CM6_W).map(k=>r.roles[k].sc)};
 D.rev=D.rev.filter(x=>!(x.tr&&x.tr.key===r.tr.key&&!x.closed));D.rev.unshift(row);
 if(D.rev.length>40){const old=D.rev.slice(40);archAppend('cm6-overflow','ועדת 6 התפקידים: בדיקות ישנות',old).then(()=>{const ids=new Set(old.map(x=>x.id));D.rev=D.rev.filter(x=>!ids.has(x.id));saveData();}).catch(()=>{});}
 saveData();}

/* ---------- ניהול עסקה פתוחה: חי, מתעדכן כל דקה ---------- */
function cm6Manage(tr,bars,now){const B=bars.filter(b=>b.t<now);if(!B.length)return null;const px=B[B.length-1].c,risk=Math.abs(tr.e-tr.sl),R=(px-tr.e)*tr.d/risk,w=cm6Walk(tr,B,now);
 let st,tip,cls;
 if(w.stopped){st=w.stopAt>=2?'נסגר ב-TP1 (אחרי TP2)':w.stopAt>=1?'נסגר באיזון (אחרי TP1)':'נסגר בסטופ';cls=w.stopAt?'b-md':'b-hi';tip='העסקה הסתיימה.';}
 else if(w.reached>=3){st='הגיע ל-TP3';cls='b-w';tip='יציאה מלאה.';}
 else if(w.reached===2){st='הגיע ל-TP2';cls='b-w';tip='להזיז סטופ ל-TP1 ('+fmtP(tr.tp[0])+'). היעד הבא TP3 '+fmtP(tr.tp[2])+'.';}
 else if(w.reached===1){st='הגיע ל-TP1';cls='b-w';tip='להזיז סטופ לכניסה ('+fmtP(tr.e)+'). היעד הבא TP2 '+fmtP(tr.tp[1])+'.';}
 else{st='פתוח';cls='b-lo';tip=R<-0.7?'קרוב לסטופ ('+fmtP(tr.sl)+'). לא מזיזים סטופ אחורה.':'ממתין ל-TP1 '+fmtP(tr.tp[0])+'.';}
 let ev=null;try{ev=cmtEvents(tr.asset).find(e=>e.ts>now&&e.ts-now<=36e5);}catch(e){}
 if(ev&&!w.stopped&&w.reached<3)tip+=' ⚠️ '+esc(ev.e)+' בעוד '+dur(ev.ts-now)+': לשקול לצמצם או לסגור חלק.';
 return {px,R,w,st,cls,tip,done:w.stopped||w.reached>=3};}
async function cm6Live(){const D=cm6Data(),L=D.rev.filter(r=>!r.closed&&r.tr&&Date.now()-r.at<7*864e5).slice(0,12),now=Date.now();let ch=false;
 const assets=[...new Set(L.map(r=>r.tr.asset))];
 for(const a of assets){let bd=null;try{bd=await ddBars(a,false);}catch(e){}if(!bd||!bd.bars)continue;
  L.filter(r=>r.tr.asset===a).forEach(r=>{const m=cm6Manage(r.tr,bd.bars,now);if(!m)return;CM6.live[r.id]=m;if(m.done&&!r.closed){r.closed=m.st;ch=true;}});}
 if(ch)saveData();if(currentSector==='signals')cm6Render();}

/* ---------- ממשק ---------- */
function cm6Pill(v){return `<span class="cm6-v cm6-${v}">${CM6_V[v]}</span>`;}
function cm6Bar(sc){return `<div class="bar" style="margin:4px 0"><i style="width:${sc}%;background:${sc>=65?'var(--green)':sc>=45?'#e0a84a':'var(--red)'}"></i></div>`;}
function cm6Html(r){const tr=r.tr,p=ASSET_PROFILES[tr.asset]||{name:tr.asset};
 const roles=Object.keys(CM6_W).map((k,i)=>{const x=r.roles[k];return `<div class="g-box"><div class="muted small">תפקיד ${i+1} · משקל ${CM6_W[k]}%</div><div style="display:flex;justify-content:space-between"><b>${CM6_N[k]}</b><b>${x.sc}</b></div>${cm6Bar(x.sc)}<ul class="doc small" style="padding-right:16px;margin:4px 0">${x.t.map(t=>`<li>${t}</li>`).join('')}${x.plan?x.plan.map(t=>`<li class="muted">${t}</li>`).join(''):''}</ul></div>`;}).join('');
 const opts=CM6_OPT.map(o=>{const on=cm6OptOn(o.id),x=r.opts.find(y=>y.id===o.id);return `<div class="cm6-opt"><button class="mini-btn ${on?'on':''}" onclick="cm6OptToggle('${o.id}')" title="${esc(o.d)}">${on?'✓':'○'} ${o.n}</button>${on&&x?`<span class="small ${x.sg>0?'g':x.sg<0?'r':'muted'}">${x.sg>0?'▲':x.sg<0?'▼':'●'} ${x.t}</span>`:'<span class="muted small">כבוי</span>'}</div>`;}).join('');
 const adv=r.adv.length?r.adv.map(a=>`<div class="small">${a.ok?'<span class="g">✓</span>':'<span style="color:#e0a84a">⚠</span>'} <b>${a.n}</b>: ${a.t}</div>`).join(''):'<span class="muted small">אין יועצים זמינים לעסקה הזו</span>';
 return `<div class="cm6-head"><div><h3 class="${tr.d>0?'g':'r'}">${tr.d>0?'🟢 לונג':'🔴 שורט'} · ${esc(p.name)}</h3><div class="muted small">${esc(tr.label)} · נבדק ${fmtT(r.at)} · מחיר ${fmtP(r.px)}${r.src?' · '+esc(r.src):''}</div></div>
  <div class="cm6-score">${cm6Pill(r.v)}<span class="score ${r.grade}">${r.total}% · ${r.grade}</span></div></div>
  ${r.why.length?`<div class="banner warn small" style="margin:8px 0">${r.why.join(' · ')}</div>`:''}
  <div class="kv" style="margin:8px 0"><div><span>כניסה</span>${fmtP(tr.e)}</div><div><span>סטופ</span><b class="r">${fmtP(tr.sl)}</b></div>${tr.tp.map((t,i)=>`<div><span>TP${i+1} (${tr.rs[i]}R)</span><b class="g">${fmtP(t)}</b></div>`).join('')}</div>
  <div class="grid-auto">${roles}</div>
  <h4 class="ac" style="margin:12px 0 4px">בדיקות נוספות (אפשר לכבות כל אחת)</h4><div class="cm6-opts">${opts}</div>
  <h4 class="ac" style="margin:12px 0 4px">יועצים (השערים הישנים, דעה בלבד, לא משפיעים)</h4>${adv}
  <p class="muted small" style="margin-top:8px">ציון = ממוצע משוקלל של 6 התפקידים. 65% ומעלה: לבצע · 45%–64%: לחכות · מתחת: לוותר. דרגה: A מ-75%, B מ-60%. הסיכויים מתארים את החודש האחרון של הנכס, לא מבטיחים את העתיד.</p>`;}
function cm6Render(){const box=$('cm6Root');if(!box)return;const D=cm6Data(),r=CM6.cur;
 const live=D.rev.filter(x=>!x.closed&&x.tr&&Date.now()-x.at<7*864e5).slice(0,12);
 const liveH=live.length?live.map(x=>{const m=CM6.live[x.id],tr=x.tr,p=ASSET_PROFILES[tr.asset]||{};return `<div class="g-box cm6-live"><div style="display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap"><b>${tr.d>0?'🟢':'🔴'} ${esc(p.short||tr.asset)} · ${esc(tr.label)}</b><span>${cm6Pill(x.v)} <span class="badge ${m?m.cls:'b-lo'}">${m?m.st:'טוען…'}</span></span></div>
   ${m?`<div class="small">מחיר ${fmtP(m.px)} · <b class="${m.R>=0?'g':'r'}">${m.R>=0?'+':''}${m.R.toFixed(2)}R</b> · ${m.tip}</div>`:''}</div>`;}).join(''):'<p class="muted small">אין עסקה פתוחה שנבדקה. עסקה שהוועדה בדקה מופיעה כאן ומתעדכנת כל דקה: TP שהושג, איפה הסטופ צריך להיות, אירוע מתקרב.</p>';
 const hist=D.rev.slice(0,8).map(x=>`<tr class="click" onclick="cm6Again('${esc(x.id)}')"><td>${fmtT(x.at)}</td><td>${x.tr.d>0?'🟢':'🔴'} ${esc((ASSET_PROFILES[x.tr.asset]||{}).short||x.tr.asset)}</td><td class="small">${esc(x.tr.label)}</td><td>${cm6Pill(x.v)}</td><td>${x.total}% · ${x.g}</td><td class="small">${x.closed?esc(x.closed):'פתוח'}</td></tr>`).join('');
 box.innerHTML=`<div class="card" id="cm6Card"><div class="card-header"><div><h3>⚖️ ועדת 6 התפקידים</h3><div class="muted small">בודקת עסקה רק כשלוחצים "בדוק איתות זה" על איתות או על כניסה בשולחן היומי. לא חוסמת ולא מסננת איתותים.</div></div></div>
  ${CM6.busy?'<div class="banner small">⏳ הוועדה בודקת: טוענת נרות 5 דקות ומריצה 10,000 הרצות…</div>':''}${CM6.err?`<div class="banner warn small">${CM6.err}</div>`:''}
  ${r?cm6Html(r):'<p class="muted small">עוד לא נבדקה עסקה בביקור הזה.</p>'}
  <h4 class="ac" style="margin:14px 0 6px"><span class="live-dot"></span>ניהול עסקאות פתוחות (חי)</h4>${liveH}
  ${hist?`<details style="margin-top:10px"><summary class="small">בדיקות אחרונות (${D.rev.length})</summary><div class="table-wrapper"><table style="min-width:0"><thead><tr><th>מתי</th><th>נכס</th><th>מקור</th><th>החלטה</th><th>ציון</th><th>מצב</th></tr></thead><tbody>${hist}</tbody></table></div></details>`:''}</div>`;}
function cm6Again(id){const x=cm6Data().rev.find(r=>r.id===id);if(x&&x.tr)cm6Run(x.tr);}
function cm6Btn(onclick){return `<button class="mini-btn cm6-btn" onclick="event.stopPropagation();${onclick}">⚖️ בדוק איתות זה</button>`;}
