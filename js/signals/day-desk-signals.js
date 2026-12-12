/* איתותים · רישום כניסות השולחן היומי כאיתותים בהיסטוריה (eng:'DD'), לצד המנוע הרב-אסטרטגי.
   ציון = אחוז ההרצות ב-Time Machine (ddSimulate, 10,000) שהגיעו ל-TP1 לפני הסטופ. דרגה: A מ-60%, B מ-50%, C מתחת.
   בלי Time Machine (פחות מ-15 סשנים קודמים): "לא דורג" (grade N, בלי ציון).
   תוצאה (R): שליש מהפוזיציה בכל יעד (1R/2R/3R), הסטופ לא זז אף פעם. בסוף חלון הסשן: השאר לפי מחיר הסגירה האחרון (פג).
   כל שינוי סטטוס נרשם ביומן של האיתות (s.log). */
const DDS_SRC_LIVE=15*6e4; /* כניסה שנרשמה עד 15 דק' אחרי שקרתה = חיה. מאוחר יותר = backfill (לא נספרת בסטטיסטיקה החיה) */
function ddScore(sim){return sim&&sim.pTP?Math.round(sim.pTP[0]*100):null;}
function ddGrade(sc){return sc==null?'N':sc>=60?'A':sc>=50?'B':'C';}
/* מצב העסקה: walk = ddWalk על הנרות הסגורים מאז הכניסה; over = חלון הסשן נגמר */
function ddOutcome(pl,walk,over){const k=walk?walk.reached:0,stopped=!!(walk&&walk.stopped),got=pl.rs.slice(0,k).reduce((a,r)=>a+r,0)/3,mtm=walk?pl.d*(walk.last-pl.e)/pl.risk:0,R=x=>+x.toFixed(2);
 if(stopped)return {st:k?'tp'+k:'sl',stage:k,R:R(got-(3-k)/3),done:true};
 if(k===3)return {st:'tp3',stage:3,R:R(got),done:true};
 return {st:over?'exp':'open',stage:k,R:R(got+(3-k)/3*mtm),done:!!over};}
function sigLog(s,to,stage,by,now){(s.log=s.log||[]).push({t:now,from:s.log.length?s.st:null,to,stage,by});}
/* רישום/עדכון לנכס אחד אחרי ddAnalyze. מחזיר את האיתותים החדשים */
function ddRegister(asset,res,now){const S=appData.signals,fresh=[];let changed=false;if(!res||!res.anchors||!res.scan)return fresh;
 Object.entries(res.anchors).forEach(([an,ses])=>{if(ses.status!=='triggered'||!ses.plan||!ses.plan.ok)return;const pl=ses.plan,key=['DD',asset,an,ses.t0].join('|');
  const over=now>=ses.t0+DD_CFG.window*DD_STEP,o=ddOutcome(pl,ses.walk,over),ex=S.find(z=>z.key===key);
  if(!ex){const sc=ddScore(ses.sim),s={key,id:key,eng:'DD',asset,tf:'M5',anchor:an,t0:ses.t0,d:pl.d,t:ses.trig.t,tc:ses.trig.t,price:pl.e,e:pl.e,sl:pl.stop,tp:pl.tp.slice(),rs:pl.rs.slice(),risk:pl.risk,atr:res.scan.atr,
    score:sc,grade:ddGrade(sc),sim:ses.sim?{pTP:ses.sim.pTP,pStop:ses.sim.pStop,replays:ses.sim.replays,sessions:ses.sessions}:null,fams:[],bias:{},nf:0,fam:0,st:o.st,stage:o.stage,R:o.R,done:o.done,
    src:now-ses.trig.t<=DDS_SRC_LIVE?'live':'backfill',born:now};
   sigLog(s,o.st,o.stage,'רישום',now);S.unshift(s);changed=true;if(s.src==='live')fresh.push(s);return;}
  if(ex.done)return;if(ex.st!==o.st||ex.stage!==o.stage){sigLog(ex,o.st,o.stage,'נר 5 דק׳ סגור',now);changed=true;}
  if(ex.R!==o.R||ex.done!==o.done)changed=true;Object.assign(ex,{st:o.st,stage:o.stage,R:o.R,done:o.done});});
 if(changed){try{localStorage.setItem(MD_KEY,JSON.stringify(appData));localStorage.setItem(MD_KEY+'_savedAt',new Date().toISOString());}catch(e){}idbSave();}
 return fresh;}
/* יומן הסטטוסים של איתות (משותף לשני המנועים) */
const LOG_ST={open:'פתוח',tp1:'TP1',tp2:'TP2',tp3:'TP3',sl:'סטופ',exp:'פג',touch_sl:'נגיעה חיה בסטופ',touch_tp1:'נגיעה חיה ב-TP1',touch_tp2:'נגיעה חיה ב-TP2',touch_tp3:'נגיעה חיה ב-TP3'};
function sigLogHtml(s){if(!s.log||!s.log.length)return '';
 return `<h4 style="margin:14px 0 4px" class="ac">יומן סטטוס</h4><div class="small">${s.log.map(l=>`<div>${fmtT(l.t)} · ${l.from?esc(LOG_ST[l.from]||l.from)+' ← ':''}<b>${esc(LOG_ST[l.to]||l.to)}</b>${l.stage&&l.to==='open'?' (הגיע ל-TP'+l.stage+')':''} <span class="muted">· ${esc(l.by)}</span></div>`).join('')}</div>`;}
/* חלון איתות של השולחן היומי */
function ddOpenSig(s){const p=ASSET_PROFILES[s.asset]||{name:s.asset},A=DD_ANCHORS[s.anchor]||{name:''};
 $('sigBody').innerHTML=`<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><h3 class="${s.d>0?'g':'r'}">${s.d>0?'🟢 לונג':'🔴 שורט'} · ${esc(p.name)} · שולחן יומי</h3><span class="score ${s.grade}" style="font-size:1.05rem">${s.score==null?'לא דורג':'ציון '+s.score+' · '+GR[s.grade]}</span></div>
 <div class="muted small" style="margin:4px 0 10px">פריצת טווח הפתיחה אחרי ${esc(A.name)} · כניסה ${fmtT(s.t)} · ${CST[s.st]||s.st}${s.stage&&s.st==='open'?' · הגיע ל-TP'+s.stage:''} (${s.R>=0?'+':''}${s.R}R)${s.src==='backfill'?' · נרשם באיחור (לא נספר בסטטיסטיקה החיה)':''}</div>
 <div class="kv"><div><span>כניסה</span>${fmtP(s.e)}</div><div><span>סטופ (אמצע הטווח)</span><b class="r">${fmtP(s.sl)}</b></div>${s.tp.map((v,i)=>`<div><span>TP${i+1} · ${s.rs[i]}R</span><b class="g">${fmtP(v)}</b></div>`).join('')}</div>
 <p class="small" style="margin-top:8px">${s.sim?`<b>הציון:</b> ${s.score}% מתוך ${s.sim.replays.toLocaleString('he-IL')} הרצות של Time Machine הגיעו ל-TP1 לפני הסטופ (על בסיס ${s.sim.sessions} סשנים קודמים). A מ-60%, B מ-50%, C מתחת.`:'<b>לא דורג:</b> פחות מ-15 סשנים קודמים, ולכן Time Machine לא רץ.'}</p>
 <p class="muted small">R מחושב כשליש מהפוזיציה בכל יעד. הסטופ לא זז.</p>${sigLogHtml(s)}`;
 $('sigActs').innerHTML=`<button class="action-btn btn-accent" onclick="closeSig()">סגור</button>`;$('sigModal').classList.add('open');}
