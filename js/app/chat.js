/* אפליקציה · צ'אט פנימי: מנוע חוקים בלי שרת. עונה רק מנתוני המערכת (ניתוח הבוקר, מנוע האסטרטגיות,
   השולחן היומי, ועדת 6 התפקידים, לוח האירועים, VIX, היסטוריית האיתותים). כשאין נתון: "אין מקור".
   אין היסטוריה שמורה: כל פתיחה של החלון = שיחה חדשה. כפתור "שלח ל-Claude" בונה הודעה עם הנתונים הרלוונטיים. */

const CX={msgs:[],asset:null,lastQ:''};
const CX_ASSETS=[['XAUUSD',/זהב|gold|xau/i],['XAGUSD',/כסף|silver|xag/i],['BTCUSD',/ביטקוין|ביטכוין|bitcoin|btc/i],['ETHUSD',/את'?ריום|אית'?ריום|אית׳ריום|את׳ריום|ethereum|eth/i],
 ['NAS100',/נאסד|נסדק|nasdaq|ndx|nas100/i],['US500',/s&p|אס אנד פי|spx|us500|500/i]];
const CX_HELP=['נתח זהב','מה האיתותים בביטקוין','אירועים קרובים','בדוק איתות זהב','עסקאות פתוחות','ביצועים','VIX','שולחן יומי'];

function cxOpen(){CX.msgs=[];CX.asset=null;CX.lastQ='';cxSay('bot','שלום. אני עונה רק מהנתונים שבמערכת, בלי ניחושים. נסה למשל:<div class="cx-sug">'+CX_HELP.map(q=>`<button class="mini-btn" onclick="cxAsk('${q}')">${q}</button>`).join('')+'</div>');
 $('cxPanel').classList.add('open');cxPaint();setTimeout(()=>{const i=$('cxIn');if(i)i.focus();},50);}
function cxClose(){$('cxPanel').classList.remove('open');CX.msgs=[];}
function cxSay(who,html){CX.msgs.push({who,html});}
function cxPaint(){const b=$('cxLog');if(!b)return;b.innerHTML=CX.msgs.map(m=>`<div class="cx-m cx-${m.who}">${m.html}</div>`).join('');b.scrollTop=b.scrollHeight;}
function cxSend(){const i=$('cxIn');if(!i)return;const q=i.value.trim();if(!q)return;i.value='';cxAsk(q);}
async function cxAsk(q){CX.lastQ=q;cxSay('me',esc(q));cxPaint();let a;try{a=await cxAnswer(q);}catch(e){a='משהו נכשל בזמן החישוב: '+esc(String(e&&e.message||e));}cxSay('bot',a);cxPaint();}

function cxAssetOf(q){for(const [k,re] of CX_ASSETS)if(re.test(q))return k;return null;}
const cxNm=a=>esc((ASSET_PROFILES[a]||{}).short||a);
const cxNo='<span class="muted">אין מקור</span>';

/* ---------- פיסות מידע. כל אחת מחזירה HTML או null כשאין נתון ---------- */
function cxMorning(a){const d=typeof AG!=='undefined'&&AG.d,x=d&&d.assets&&d.assets[a];if(!x)return null;const T=x.technical||{},Rk=x.risk||{};
 return `<b>ניתוח הבוקר</b> <span class="muted small">(עודכן ${esc(fmtT(+new Date(d.updated)))})</span><br>${T.trend?'מגמה: '+esc(T.trend)+'<br>':''}${T.summary?esc(T.summary)+'<br>':''}`+
  (T.support&&T.support.length?'תמיכות: '+T.support.slice(0,3).map(esc).join(' · ')+'<br>':'')+(T.resistance&&T.resistance.length?'התנגדויות: '+T.resistance.slice(0,3).map(esc).join(' · ')+'<br>':'')+
  (Rk.verdict?`המלצת הבוקר: <b>${esc(Rk.verdict)}</b>${Rk.verdict_why?' · '+esc(Rk.verdict_why):''}`:'');}
function cxEngine(a){let E=null;try{E=expectations(a);}catch(e){}if(!E)return null;const s=SIG[a];
 return `<b>מנוע האסטרטגיות</b>: הטיה משוקללת <b class="${E.sc>=0?'g':'r'}" dir="ltr">${E.sc>=0?'+':''}${E.sc.toFixed(2)}</b> (נוטה ${E.pUp>=.5?'לעלייה':'לירידה'}, ${(Math.max(E.pUp,1-E.pUp)*100).toFixed(0)}% לפי המודל)`+
  (s&&s.tfs?'<br>'+E.rows.map(r=>`${r.k}: ${r.b>=0?'+':''}${(+r.b).toFixed(2)}`).join(' · '):'');}
function cxDesk(a){const r=typeof DDUI!=='undefined'&&DDUI.res[a];if(!r||!r.scan)return null;const L=Object.keys(r.anchors||{}).map(an=>{const s=r.anchors[an],st=(DD_ST[s.status]||[s.status])[0];
  return `${DD_ANCHORS[an].name}: ${esc(st)}${s.trig?' · '+(s.trig.d>0?'לונג':'שורט')+' מ-'+fmtP(s.trig.price):''}${s.verdict?' · Time Machine: '+esc(s.verdict.t):''}`;});
 return `<b>שולחן יומי</b>: מחיר ${fmtP(r.scan.px)}, מגמת H1 ${r.scan.trend>0?'עולה':r.scan.trend<0?'יורדת':'לא ברורה'}<br>${L.join('<br>')}`;}
function cxCm6(a){const D=cm6Data(),x=D.rev.find(r=>r.tr&&r.tr.asset===a);if(!x)return null;
 return `<b>ועדת 6 התפקידים</b> (בדיקה אחרונה ${fmtT(x.at)}): ${cm6Pill(x.v)} ${x.total}% · ${x.g} · ${x.tr.d>0?'לונג':'שורט'} ${esc(x.tr.label)}`;}
function cxEvents(a,hrs){const cat=a?(ASSET_PROFILES[a]||{}).cat:null,now=Date.now(),L=[];
 try{allEvents().forEach(e=>{if(e.ts>now-36e5&&e.ts<now+hrs*36e5&&(!cat||e.aff[cat]))L.push({ts:e.ts,n:e.name,imp:cat?e.aff[cat]:'high'});});}catch(e){}
 try{if(AG.d&&Array.isArray(AG.d.events))AG.d.events.forEach(e=>{const ts=+new Date(e.t);if(ts>now-36e5&&ts<now+hrs*36e5)L.push({ts,n:e.e,imp:e.imp});});}catch(e){}
 L.sort((x,y)=>x.ts-y.ts);return L.filter((e,i)=>!i||e.n!==L[i-1].n);}
function cxEvHtml(L){return L.length?L.slice(0,6).map(e=>`${ddDay(e.ts)} ${ddHm(e.ts)} · ${esc(e.n)}${e.imp==='high'||e.imp==='גבוה'?' <span class="r">(השפעה גבוהה)</span>':''}`).join('<br>'):null;}
function cxSignals(a){const s=SIG[a];if(!s||!s.tfs)return null;let L=[];try{L=liveList(a,SF.min,false);}catch(e){}
 if(!L.length)return `<b>איתותים חיים</b>: אין כרגע איתות שעובר ציון ${SF.min}.`;
 return '<b>איתותים חיים</b>:<br>'+L.slice(0,5).map(x=>`${x.d>0?'🟢 לונג':'🔴 שורט'} ${x.tf} · ציון ${x.score} · כניסה ${fmtP(x.e)} · סטופ ${fmtP(x.sl)} · TP1 ${fmtP(x.tp[0])}`).join('<br>');}

/* ---------- זיהוי כוונה ---------- */
async function cxAnswer(q){const a=cxAssetOf(q)||CX.asset||currentAsset;CX.asset=a;const has=k=>k.test(q);
 if(has(/^(עזרה|help|\?)$|מה אתה יודע|מה אפשר/i))return 'אפשר לשאול על: '+CX_HELP.map(esc).join(' · ')+'. אפשר לציין נכס: זהב, כסף, ביטקוין, אית׳ריום, נאסד״ק, S&P.';
 if(has(/בדוק/)&&has(/איתות|עסקה/)){const s=SIG[a];let L=[];try{L=s&&s.tfs?liveList(a,SF.min,false):[];}catch(e){}
  if(!L.length)return `אין כרגע איתות חי ב${cxNm(a)} לבדיקה.`;const top=L.sort((x,y)=>y.score-x.score)[0];await cm6Run(cm6FromSig(top),true);const r=CM6.cur;
  return r&&r.tr.key===top.key?`הוועדה בדקה ${top.d>0?'לונג':'שורט'} ${top.tf} ב${cxNm(a)}: ${cm6Pill(r.v)} ${r.total}% · ${r.grade}${r.why.length?'<br>'+r.why.join(' · '):''}<br><a onclick="cxClose();switchSector('signals',document.querySelector('[data-sec=signals]'));cm6Scroll()">פתח את הפירוט ←</a>`:(CM6.err||'הבדיקה לא הצליחה');}
 if(has(/vix|תנודתיות|פחד/i))return typeof VX!=='undefined'&&VX.v!=null?`VIX: <b>${(+VX.v).toFixed(1)}</b> · תנודתיות ${VXL[VX.lvl]||''}${VX.approx?' (קירוב מתנודתיות SPY)':''} · מקור: ${esc(VX.src||'')}`:'VIX: '+cxNo;
 if(has(/funding|פאנדינג|נגזרות|open interest|\boi\b/i)){const D=DER[a];return D&&Date.now()-D.t<6e5?`${cxNm(a)}: Funding ${(D.fr*100).toFixed(3)}%${D.oi!=null?' · OI 24ש׳ '+(D.oi>=0?'+':'')+D.oi.toFixed(1)+'%':''}`:`נגזרות ל${cxNm(a)}: `+cxNo;}
 if(has(/אירוע|חדשות|לוח|מאקרו|ריבית|אינפלציה/)){const L=cxEvents(cxAssetOf(q),72);return '<b>אירועים ב-72 השעות הקרובות</b>'+(cxAssetOf(q)?' ('+cxNm(a)+')':'')+':<br>'+(cxEvHtml(L)||'אין אירועים בלוח.');}
 if(has(/פתוח|ניהול|עסקאות/)){const D=cm6Data(),L=D.rev.filter(x=>!x.closed&&x.tr&&Date.now()-x.at<7*864e5);
  if(!L.length)return 'אין עסקה פתוחה שנבדקה בוועדה. סמן איתות ב"בדוק איתות זה" והוא יופיע בניהול החי.';
  return '<b>עסקאות פתוחות</b>:<br>'+L.slice(0,6).map(x=>{const m=CM6.live[x.id];return `${x.tr.d>0?'🟢':'🔴'} ${cxNm(x.tr.asset)} · ${esc(x.tr.label)} · ${m?esc(m.st)+' · '+(m.R>=0?'+':'')+m.R.toFixed(2)+'R · '+m.tip:'עדיין לא חושב (פתח את סקטור האיתותים)'}`;}).join('<br>');}
 if(has(/ביצוע|סטטיסט|תוצאות|הצלחה|רווח/)){const S=sigStats((appData.signals||[]).filter(s=>s.src!=='backfill'));
  return S.n?`<b>איתותים שנסגרו</b>: ${S.n} · הצלחה ${S.wr.toFixed(0)}% · סה״כ ${S.sr>=0?'+':''}${S.sr.toFixed(1)}R · ממוצע ${S.avg>=0?'+':''}${S.avg.toFixed(2)}R · ירידה מקסימלית ${S.dd.toFixed(1)}R · פקטור רווח ${S.pf.toFixed(2)}${S.n<30?'<br><span class="muted">מדגם קטן, זהירות במסקנות.</span>':''}`:'עוד אין איתותים שנסגרו.';}
 if(has(/שולחן|פתיחה|לונדון|ניו יורק/))return cxDesk(a)||`שולחן יומי ל${cxNm(a)}: אין נתונים טעונים. פתח את סקטור האיתותים כדי לטעון.`;
 if(has(/איתות/))return cxSignals(a)||`איתותים ל${cxNm(a)}: המנוע עוד לא טען נתונים לנכס הזה.`;
 if(has(/נתח|ניתוח|מצב|מה קורה|תמונה|מגמה|תמיכ|התנגד|לקנות|למכור|לונג|שורט/)||cxAssetOf(q)){
  const P=[cxMorning(a),cxEngine(a),cxDesk(a),cxCm6(a),(()=>{const h=cxEvHtml(cxEvents(a,24));return h?'<b>אירועים ב-24 שעות</b>:<br>'+h:null;})()].filter(Boolean);
  return `<b>${cxNm(a)}</b><br>`+(P.length?P.join('<hr class="cx-hr">'):cxNo+' (אין ניתוח בוקר לנכס הזה, והמנועים עוד לא טענו נתונים)')+'<br><span class="muted small">זה סיכום של מה שהמערכת יודעת, לא המלצת השקעה.</span>';}
 return 'לא הבנתי. נסה: '+CX_HELP.slice(0,4).map(q=>`<button class="mini-btn" onclick="cxAsk('${q}')">${q}</button>`).join(' ');}

/* ---------- שלח ל-Claude: הודעה עם הנתונים, בלי מידע אישי ---------- */
function cxText(h){const d=document.createElement('div');d.innerHTML=String(h||'').replace(/<br\s*\/?>/g,'\n').replace(/<hr[^>]*>/g,'\n');return d.textContent.replace(/\n{3,}/g,'\n\n').trim();}
function cxBrief(){const a=CX.asset||currentAsset,P=[cxMorning(a),cxEngine(a),cxDesk(a),cxSignals(a),cxCm6(a),cxEvHtml(cxEvents(a,48))].filter(Boolean).map(cxText);
 return `שאלה: ${CX.lastQ||'מה דעתך על '+((ASSET_PROFILES[a]||{}).name||a)+' עכשיו?'}\n\nנתונים מהמערכת שלי (MultiDesk) על ${(ASSET_PROFILES[a]||{}).name||a}, ${new Date().toLocaleString('he-IL',{timeZone:'Asia/Jerusalem'})}:\n\n${P.join('\n\n')||'אין נתונים טעונים.'}\n\nענה בעברית, קצר, והסבר כל מונח.`;}
function cxClaude(){const t=cxBrief().slice(0,6000);try{navigator.clipboard.writeText(t);}catch(e){}
 window.open('https://claude.ai/new?q='+encodeURIComponent(t),'_blank','noopener');toast('ההודעה הועתקה ונפתחה ב-Claude');}
