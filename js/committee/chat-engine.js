/* חדר ניתוחים AI · מנוע "שיחה": שאלה בעברית → תשובה. בלי AI, בלי שרת ובלי עלות.
   פונקציה טהורה: chatAnswer(שאלה, הקשר) → {text, marks, asOf, src, sugg, mem...}. אין כאן DOM, appData או רשת,
   ואין שימוש בשמות גלובליים של המערכת: כל הנתונים מגיעים בתוך ctx (המתאם ב-chat-ui.js אוסף אותם),
   כך שאפשר להעתיק את הקובץ כמו שהוא למערכת אחרת.
   זיהוי: מילות מפתח בעברית (כוונה) + ישויות (נכס, טיים-פריים) + זיכרון של השאלה הקודמת ("ומה בשעתי?").
   ניסוח: בתשובות על השוק משתמשים ב"אזור", "רמה", "פער". לא משתמשים במילים של הוראות מסחר
   (הבדיקה tests/chat.test.js עוברת על כל תשובות השוק). מותר: "יש/אין איתות פעיל". תוכן האקדמיה מוצג כמו שהוא. */

/* ---------- נרמול טקסט ---------- */
function chNorm(s){return String(s||'').toLowerCase().replace(/[֑-ׇ]/g,'').replace(/[׳״'"`’‘“”]/g,'').replace(/[?!.,:;()\[\]{}]/g,' ').replace(/\s+/g,' ').trim();}

/* ---------- ישויות ---------- */
const CH_ASSETS={
 XAUUSD:{n:'הזהב',s:'זהב',k:['זהב','gold','xau','גולד']},
 XAGUSD:{n:'הכסף',s:'כסף',k:['כסף','silver','xag','סילבר']},
 BTCUSD:{n:'הביטקוין',s:'ביטקוין',k:['ביטקוין','ביטקויין','bitcoin','btc']},
 ETHUSD:{n:'האתריום',s:'אתריום',k:['אתריום','איתריום','ethereum','eth']},
 NAS100:{n:'הנאסדק 100',s:'נאסדק',k:['נאסדק','נסדק','nasdaq','nas100','ndx','נאסד']},
 US500:{n:'ה-S&P 500',s:'S&P 500',k:['sp500','s&p','s p 500','אס אנד פי','us500','spx','אסנדפי']},
 EURUSD:{n:'היורו/דולר',s:'יורו/דולר',k:['יורו','eurusd','eur']}};
const CH_TFS=[['M15',['15 דק','רבע שעה','רבעשעתי','m15','15m']],['H4',['4 שעות','ארבע שעות','ארבעשעתי','h4','4h']],['H1',['שעתי','שעה','h1','1h']],['Daily',['יומי','דיילי','daily','d1','גרף יום']]];
const CH_TFN={M15:'15 דקות',H1:'שעה',H4:'4 שעות',Daily:'יומי'};

/* ---------- כוונות (מילות מפתח, אחרי נרמול) ---------- */
const CH_INT=[
 ['quiz',['תשאל אותי','שאל אותי','חידון','בחן אותי','תבחן אותי','עוד שאלה']],
 ['help',['עזרה','מה אתה יודע','מה אפשר לשאול','מה אתה יכול','איך משתמשים']],
 ['signal',['איתות','איתותים','סיגנל','signal']],
 ['committee',['ועדה','הוועדה','פסק דין','פסק הדין','ניתוח הבוקר','מנהל הסיכונים']],
 ['fng',['פחד','חמדנות','fear','greed','סנטימנט']],
 ['ctx',['vix','ויקס','מדד הדולר','dxy','הדולר','דולר']],
 ['heat',['מפת חום','מפות חום','מפת','heatmap','עומק','ספר הפקודות','ספר פקודות','קירות','ליקווידציה','ליקווידציות','פרופיל נפח','volume profile','poc']],
 ['news',['חדשות','כותרות','כותרת','מה כתוב']],
 ['sess',['סשן','סשנים','שעות מסחר','שעות פתיחה','שעות הפתיחה','נפתח','נסגר','פתוח עכשיו','לונדון','ניו יורק','אסיה','טוקיו','וול סטריט','בורסה']],
 ['fvg',['fvg','פער','פערים','גאפ','gap','חוסר איזון']],
 ['bos',['bos','choch','שבירת מבנה','שינוי אופי','מבנה שוק','מבנה','שבירה']],
 ['liq',['נזילות','eqh','eql','pdh','pdl','pwh','pwl','שיא אתמול','גבוה אתמול','שפל אתמול','נמוך אתמול','שבוע שעבר','שבוע הקודם','שיאים שווים','שפלים שווים','liquidity']],
 ['fib',['פיבו','פיבונאצי','פיבונצי','fib']],
 ['psych',['עגול','עגולה','עגולות','פסיכולוגי','פסיכולוגית']],
 ['sr',['תמיכה','תמיכות','התנגדות','התנגדויות','רמות מפתח','רמות חשובות','support','resistance']],
 ['trend',['מגמה','טרנד','trend','כיוון','עולה או יורד','ממוצע נע','ema']],
 ['price',['מחיר','כמה עולה','כמה זה','כמה שווה','עומד על','שער','price','כמה הוא','כמה היא']]];
/* כוונות שדורשות נתוני שוק לנכס/טיים-פריים */
const CH_MKT=['trend','sr','bos','fvg','liq','fib','psych'];
/* כוונות שאפשר לנעוץ ככרטיס מתעדכן */
const CH_PIN=['price','trend','sr','bos','fvg','liq','fib','psych','sess','fng','ctx','heat','signal','news','committee'];
const CH_EXAMPLES=['מה המחיר של הזהב?','מה המגמה בביטקוין?','איפה התמיכות וההתנגדויות?','מה שבירת המבנה האחרונה?','יש FVG פתוח?','איפה הנזילות?','מה רמות הפיבו?','איפה המספרים העגולים?','אילו סשנים פתוחים עכשיו?','מה החדשות?','מה מדד הפחד והחמדנות?','מה ה-VIX והדולר?','מה רואים במפת החום?','מה אומרת הוועדה?','יש איתות פעיל?','מה זה ATR?','מה זה פטיש?','תשאל אותי'];
const CH_ACAD_RE=/^(מה זה|מה זאת|מה זו|מה פירוש|מה הפירוש של|מה המשמעות של|מה ההגדרה של|הסבר על|הסבר לי על|הסבר לי|הסבר|תסביר לי מה זה|תסביר לי על|תסביר לי|תסביר|ספר לי על|איך עובד|איך עובדת|מי זה)\s+/;

/* ---------- עזרי פורמט (בלי תלות במערכת) ---------- */
function chFmt(p){if(p==null||!isFinite(p))return '—';const a=Math.abs(p),d=a>=1000?2:a>=10?2:a>=1?4:6;return (+p).toLocaleString('en-US',{minimumFractionDigits:a>=1000?0:Math.min(2,d),maximumFractionDigits:d});}
/* מספר עם סימן עטוף בבידוד LTR כדי שלא יתהפך בטקסט עברי */
function chPct(x,d){return '\u2066'+(x>=0?'+':'')+x.toFixed(d==null?2:d)+'%\u2069';}
function chHms(t,tz){return new Date(t).toLocaleTimeString('en-GB',{timeZone:tz||'Asia/Jerusalem',hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'});}
function chHm(t,tz){return new Date(t).toLocaleTimeString('en-GB',{timeZone:tz||'Asia/Jerusalem',hour12:false,hour:'2-digit',minute:'2-digit'});}
function chDayHm(t,tz){return '\u2066'+chDayHm0(t,tz)+'\u2069';}
function chDayHm0(t,tz){return new Date(t).toLocaleString('en-GB',{timeZone:tz||'Asia/Jerusalem',hour12:false,day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});}
function chAgo(ms){const s=Math.max(0,Math.round(ms/1000));return s<90?s+' שניות':s<5400?Math.round(s/60)+' דקות':Math.round(s/3600)+' שעות';}
/* טווח מחירים בבידוד LTR */
function chRange(a,b){return '\u2066'+chFmt(a)+'–'+chFmt(b)+'\u2069';}
function chDist(p,price){return price>0?chPct((p/price-1)*100):'';}

/* שם הנכס בעברית: n = עם ה' הידיעה, b = "ב...", l = "ל..." (בלי ה' כפולה: "בביטקוין", "ב-S&P 500") */
function chNm(a){const x=CH_ASSETS[a]||{n:a,s:a},lat=/^[a-z0-9]/i.test(x.s),he=x.n.replace(/^ה-?/,'');return {n:x.n,s:x.s,b:lat?'ב-'+x.s:'ב'+he,l:lat?'ל-'+x.s:'ל'+he};}
/* ---------- ניתוח השאלה ---------- */
function chFindAsset(t){let best=null,pos=1e9;for(const a in CH_ASSETS){for(const k of CH_ASSETS[a].k){const i=t.indexOf(k);if(i>=0&&i<pos){pos=i;best=a;}}}return best;}
function chFindTf(t){for(const [tf,ks] of CH_TFS)if(ks.some(k=>t.includes(k)))return tf;return null;}
function chFindIntent(t){let best=null,sc=0;
 /* "בדולר" כמטבע (מחיר הזהב בדולר) הוא לא שאלה על מדד הדולר */
 const u=t.replace(/(ב|של )דולרים?/g,' ');
 CH_INT.forEach(([id,ks],ord)=>{let s=0;ks.forEach(k=>{if(u.includes(k))s+=k.length;});if(s>sc){sc=s;best=id;}});return best;}
/* מחזיר {intent, asset, tf, term} מתוך השאלה בלבד (בלי זיכרון) */
function chatParse(q){const t=chNorm(q),m=t.match(CH_ACAD_RE);
 return {t,intent:chFindIntent(t),asset:chFindAsset(t),tf:chFindTf(t),term:m?t.slice(m[0].length).trim():null};}

/* ---------- אקדמיה ---------- */
function chAcadIndex(A){const ix=[],add=(kind,where,name,text,extra)=>{if(!name)return;const nn=chNorm(name),al=[nn];
  const pm=String(name).match(/^(.*?)\s*\((.*?)\)\s*$/);if(pm){al.push(chNorm(pm[1]),chNorm(pm[2]));}if(extra)al.push(chNorm(extra));ix.push({kind,where,name,text,al:al.filter(x=>x.length>=2)});};
 (A.GLOSS||[]).forEach(g=>add('gloss','מילון המונחים',g[0],`${g[0]} (${g[1]}): ${g[2]}\nבשימוש: ${g[3]}`));
 (A.LESSONS||[]).forEach(l=>add('lesson','שיעורי האקדמיה',l.t,`${l.t} (${l.lv}, ${l.min} דק׳)\n`+(l.b||[]).slice(0,3).map(b=>`• ${b[0]}: ${b[1]}`).join('\n')+((l.b||[]).length>3?'\nהשיעור המלא באקדמיה.':'')));
 (A.CANDLES||[]).forEach(c=>add('candle','ספריית הנרות',c.n,`${c.n} (${c.e}): ${c.see}\nמה הוא אומר: ${c.says}\nאיפה הוא חשוב: ${c.where}`,c.e));
 (A.PL||[]).forEach(p=>add('pl','תבניות נרות',p.n,`${p.n}: ${p.say}\nמה עושים: ${p.go}\nמלכודת: ${p.trap}`));
 (A.PATS||[]).forEach(p=>add('pat','תבניות גרף',p.n,`${p.n}: ${p.say}\nמה עושים: ${p.go}\nמלכודת: ${p.trap}`));
 (A.PX||[]).forEach(p=>add('px','תרחישים מונפשים',p.n,`${p.n}: ${p.say}\nמה עושים: ${p.go}\nמלכודת: ${p.trap}`));
 Object.keys(A.IND||{}).forEach(k=>{const d=A.IND[k];add('ind','מעבדת האינדיקטורים',d.n,`${d.n}: ${d.type}. אפשר לשחק בהגדרות שלו במעבדת האינדיקטורים באקדמיה.`,k);});
 (A.KNOW||[]).forEach(k=>add('know','הידעת',k[0],`${k[0]}: ${k[1]}`));
 (A.WEEK||[]).forEach(w=>add('week','שיעור השבוע',w.t,`${w.t}\n${w.i}\n`+(w.f||[]).slice(0,3).map(x=>'• '+x).join('\n')));
 (A.MICRO||[]).forEach(m=>add('micro','שיעורים קצרים',m.t,`${m.t}\n${m.b}`));
 return ix;}
function chAcadFind(A,term){const q=chNorm(term).replace(/^(ה|ב|ל)(?=[א-ת]{3})/,'');if(q.length<2)return [];const ix=chAcadIndex(A),pri={gloss:0,candle:1,pl:2,pat:3,px:4,ind:5,lesson:6,micro:7,know:8,week:9};
 const sc=it=>{let s=0;it.al.forEach(a=>{if(a===q||a==='ה'+q)s=Math.max(s,4);else if(a.startsWith(q+' ')||a.startsWith(q))s=Math.max(s,3);else if(a.includes(q))s=Math.max(s,2);else if(a.length>=3&&q.includes(a))s=Math.max(s,1);});return s;};
 return ix.map(it=>({it,s:sc(it)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s||pri[a.it.kind]-pri[b.it.kind]).map(x=>x.it);}

/* ---------- דמיון לשאלות לדוגמה ("לא הבנתי" + 3 הצעות) ---------- */
function chBigr(s){const t=chNorm(s).replace(/\s/g,''),o=new Set();for(let i=0;i<t.length-1;i++)o.add(t.slice(i,i+2));return o;}
function chSimilar(q,n){const A=chBigr(q);return CH_EXAMPLES.map((e,i)=>{const B=chBigr(e);let k=0;A.forEach(x=>{if(B.has(x))k++;});return {e,i,s:k/Math.sqrt((A.size||1)*(B.size||1))};}).sort((a,b)=>b.s-a.s||a.i-b.i).slice(0,n||3).map(x=>x.e);}

/* ---------- תשובות לפי כוונה ---------- */
function chNoData(nm,why){return {text:`אין לי כרגע נתונים ${typeof nm==='string'?'ל'+nm:nm.l}${why?' ('+why+')':''}. לא מציג הערכה.`,na:true};}
const CH_FNG={'extreme fear':'פחד קיצוני','fear':'פחד','neutral':'ניטרלי','greed':'חמדנות','extreme greed':'חמדנות קיצונית'};

function chAnsPrice(c,a,nm){const x=c.px;if(!x||!(x.p>0))return chNoData(nm,'מחיר חי');
 return {text:`המחיר של ${nm.n} עכשיו: ${chFmt(x.p)}.\nנתון בן ${chAgo(c.now-x.t)}.`,asOf:x.t,src:x.src,marks:[{p:x.p,label:'מחיר'}]};}
function chAnsTrend(c,a,nm,tf){const m=c.m,an=m.an,e=m.ema||{};const why=an.trend==='עולה'?`המחיר (${chFmt(an.price)}) מעל EMA20 (${chFmt(e.e20)}), ו-EMA20 מעל EMA50 (${chFmt(e.e50)})`:an.trend==='יורד'?`המחיר (${chFmt(an.price)}) מתחת ל-EMA20 (${chFmt(e.e20)}), ו-EMA20 מתחת ל-EMA50 (${chFmt(e.e50)})`:`הממוצעים לא מסודרים: מחיר ${chFmt(an.price)}, EMA20 ${chFmt(e.e20)}, EMA50 ${chFmt(e.e50)}`;
 const st=m.L&&m.L.ms?m.L.ms.trend:0;
 return {text:`המגמה של ${nm.n} בגרף ${CH_TFN[tf]}: ${an.trend==='דשדוש'?'דשדוש (אין מגמה ברורה)':an.trend}.\n${why}.\nRSI 14: ${an.rsi!=null&&isFinite(an.rsi)?an.rsi.toFixed(0):'—'}. מבנה השוק (שיאים ושפלים): ${st>0?'שיאים ושפלים עולים':st<0?'שיאים ושפלים יורדים':'מעורב'}.`,
  marks:[e.e20>0&&{p:e.e20,label:'EMA20'},e.e50>0&&{p:e.e50,label:'EMA50'}].filter(Boolean)};}
function chAnsSR(c,a,nm,tf){const an=c.m.an,P=an.price,fm=z=>`${chFmt(z.p)} (${z.n} ${z.n===1?'נגיעה':'נגיעות'}, ${chDist(z.p,P)})`;
 const r=an.res||[],s=an.sup||[];if(!r.length&&!s.length)return {text:`לא מצאתי רמות תמיכה או התנגדות ברורות ${nm.l} בגרף ${CH_TFN[tf]}.`,marks:[]};
 return {text:`רמות ${nm.b}, גרף ${CH_TFN[tf]} (מחיר ${chFmt(P)}):\nהתנגדות מעל: ${r.length?r.map(fm).join(', '):'אין בחלון'}.\nתמיכה מתחת: ${s.length?s.map(fm).join(', '):'אין בחלון'}.\nנגיעה = סווינג (שיא או שפל מקומי) שנמצא באזור הרמה, מתוך 80 הסווינגים האחרונים.`,
  marks:[...r.map((z,i)=>({p:z.p,label:'התנגדות '+(i+1)})),...s.map((z,i)=>({p:z.p,label:'תמיכה '+(i+1)}))]};}
function chAnsBos(c,a,nm,tf,tz){const L=c.m.L;if(!L)return chNoData(nm,'מבנה');const ms=L.ms,l=ms.last;
 const tr=ms.trend>0?'שיאים ושפלים עולים':ms.trend<0?'שיאים ושפלים יורדים':'מעורב';
 if(!l)return {text:`אין BOS או CHoCH ב-${100} הנרות האחרונים של ${nm.n} (גרף ${CH_TFN[tf]}). מבנה נוכחי: ${tr}.`,marks:[ms.ph&&{p:ms.ph,label:'שיא סווינג'},ms.pl&&{p:ms.pl,label:'שפל סווינג'}].filter(Boolean)};
 const what=l.kind==='BOS'?'שבירת מבנה (BOS), המשך':'שינוי אופי (CHoCH), שבירה נגד המבנה';
 return {text:`האירוע האחרון במבנה של ${nm.n} (גרף ${CH_TFN[tf]}): ${what} ${l.d>0?'כלפי מעלה':'כלפי מטה'}, ברמה ${chFmt(l.level)}, בנר של ${chDayHm(l.t,tz)}.\nמבנה נוכחי: ${tr}. שיא הסווינג האחרון ${chFmt(ms.ph)}, שפל הסווינג האחרון ${chFmt(ms.pl)}.`,
  marks:[{p:l.level,label:l.kind+(l.d>0?' ▲':' ▼')}]};}
function chAnsFvg(c,a,nm,tf,tz){const L=c.m.L;if(!L)return chNoData(nm,'FVG');const P=L.price,op=L.fvg.filter(z=>z.status!=='filled').sort((x,y)=>Math.abs((x.lo+x.hi)/2-P)-Math.abs((y.lo+y.hi)/2-P));
 if(!op.length)return {text:`אין כרגע FVG פתוח ${nm.b} (גרף ${CH_TFN[tf]}, ${100} הנרות האחרונים). כל הפערים שנמצאו כבר התמלאו.`,marks:[]};
 const sh=op.slice(0,4);return {text:`פערי FVG פתוחים ${nm.b}, גרף ${CH_TFN[tf]} (${op.length} סה״כ, הקרובים למחיר ${chFmt(P)}):\n`+sh.map(z=>`• ${z.type==='bull'?'פער עולה ▲':'פער יורד ▼'}: אזור ${chRange(z.lo,z.hi)}${z.status==='partial'?' (התמלא חלקית)':''}, נוצר ב-${chDayHm(z.t,tz)}`).join('\n')+'\nהפער מחושב לפי הזנבות (שיא/שפל), והתמלאות = המחיר חזר לתוך האזור.',
  marks:sh.map(z=>({lo:z.lo,hi:z.hi,label:'FVG '+(z.type==='bull'?'▲':'▼')}))};}
function chAnsLiq(c,a,nm,tf,tz){const L=c.m.L;if(!L)return chNoData(nm,'נזילות');const P=L.price,mk=[],ln=[];
 const eq=L.eq.filter(z=>z.status!=='broken');
 if(eq.length){ln.push('רמות שיאים/שפלים שווים (שם מצטברות הוראות):');eq.sort((x,y)=>Math.abs(x.level-P)-Math.abs(y.level-P)).slice(0,4).forEach(z=>{ln.push(`• ${z.type==='eqh'?'EQH (שיאים שווים)':'EQL (שפלים שווים)'} ${chFmt(z.level)} (${z.n} נגיעות, ${chDist(z.level,P)})${z.status==='swept'?', כבר נסחפה ב-'+chDayHm(z.sweptT,tz):', פעילה'}`);mk.push({p:z.level,label:z.type==='eqh'?'EQH':'EQL'});});}
 else ln.push('אין רמות שיאים/שפלים שווים פעילות בחלון.');
 if(L.pd){ln.push(`שיא אתמול (PDH): ${chFmt(L.pd.h)} (${chDist(L.pd.h,P)}). שפל אתמול (PDL): ${chFmt(L.pd.l)} (${chDist(L.pd.l,P)}).`);mk.push({p:L.pd.h,label:'PDH'},{p:L.pd.l,label:'PDL'});}else ln.push('PDH/PDL: לא זמין.');
 if(L.pw){ln.push(`שיא שבוע שעבר (PWH): ${chFmt(L.pw.h)} (${chDist(L.pw.h,P)}). שפל שבוע שעבר (PWL): ${chFmt(L.pw.l)} (${chDist(L.pw.l,P)}).`);mk.push({p:L.pw.h,label:'PWH'},{p:L.pw.l,label:'PWL'});}else ln.push('PWH/PWL: לא זמין (אין נרות לשבוע שעבר).');
 return {text:`נזילות ${nm.b}, גרף ${CH_TFN[tf]} (מחיר ${chFmt(P)}):\n`+ln.join('\n'),marks:mk};}
function chAnsFib(c,a,nm,tf){const L=c.m.L,f=L&&L.fib;if(!f)return chNoData(nm,'פיבונאצ׳י');const P=L.price;
 return {text:`פיבונאצ׳י ${nm.b}, גרף ${CH_TFN[tf]}: הגל האחרון (120 נרות) ${f.dir==='up'?'עלה':'ירד'} מ-${chFmt(f.dir==='up'?f.lo:f.hi)} ל-${chFmt(f.dir==='up'?f.hi:f.lo)}.\nרמות תיקון: `+f.lv.map(z=>`${(z.r*100).toFixed(1)}% = ${chFmt(z.p)}`).join(', ')+`.\nהמחיר עכשיו ${chFmt(P)}.`,
  marks:f.lv.map(z=>({p:z.p,label:'פיבו '+(z.r*100).toFixed(1)+'%'}))};}
function chAnsPsych(c,a,nm,tf){const L=c.m.L;if(!L)return chNoData(nm,'רמות עגולות');const P=L.price,z=L.psych.slice().sort((x,y)=>(y.major-x.major)||Math.abs(x.p-P)-Math.abs(y.p-P)).slice(0,5).sort((x,y)=>y.p-x.p);
 if(!z.length)return {text:`אין טבלת רמות עגולות ${nm.l}.`,marks:[]};
 return {text:`רמות עגולות (פסיכולוגיות) קרובות ${nm.l} (מחיר ${chFmt(P)}, בטווח של 3 ATR בגרף ${CH_TFN[tf]}):\n`+z.map(x=>`• ${chFmt(x.p)}${x.major?' (רמה ראשית)':''}, ${chDist(x.p,P)}`).join('\n'),marks:z.map(x=>({p:x.p,label:'עגול'}))};}
function chAnsSess(c,q){const S=c.sess;if(!S||!S.length)return chNoData('הסשנים');const tz=c.tz,t=chNorm(q);
 const want=S.filter(s=>(s.k||[]).some(k=>t.includes(k)));const list=want.length?want:S;
 const ln=list.map(s=>s.open?`• ${s.name}: פתוח עכשיו, נסגר ב-${chHm(s.cur.c,tz)} (עוד ${chAgo(s.cur.c-c.now)}).`:s.next?`• ${s.name}: סגור. נפתח ב-${chDayHm(s.next.o,tz)} (בעוד ${chAgo(s.next.o-c.now)}).`:`• ${s.name}: סגור.`);
 const open=S.filter(s=>s.open).map(s=>s.short);
 return {text:`סשנים (שעון ישראל):\n${ln.join('\n')}\n${open.length>1?'חפיפה עכשיו: '+open.join(' + ')+'.':open.length?'':'אין סשן ראשי פתוח עכשיו.'}`.trim(),asOf:c.now,src:'שעון המערכת, שעות הסשנים בהגדרות המערכת',marks:[]};}
function chAnsNews(c,nm){const N=c.news;if(!N||!N.items||!N.items.length)return chNoData('כותרות',N&&N.err?N.err:'לא נטענו');
 return {text:`כותרות אחרונות${nm?' על '+nm.n:''} (24 שעות, באנגלית כמו במקור):\n`+N.items.slice(0,5).map(i=>`• ${i.h}${i.t?` (לפני ${chAgo(c.now-i.t)})`:''}`).join('\n'),links:N.items.slice(0,5).map(i=>({t:i.h,u:i.u})),asOf:N.ts,src:N.src,marks:[]};}
function chAnsFng(c){const f=c.fng;if(!f||f.v==null)return chNoData('מדד הפחד והחמדנות');const he=CH_FNG[String(f.l||'').toLowerCase()]||f.l;
 return {text:`מדד הפחד והחמדנות (של שוק הקריפטו): ${f.v} מתוך 100, "${he}".\n0 = פחד קיצוני, 100 = חמדנות קיצונית. המדד מתעדכן פעם ביום.`,asOf:f.t,src:f.src,marks:[]};}
function chAnsCtx(c,q){const X=c.cx||{};if(!['vix','dxy'].some(k=>X[k]&&X[k].v!=null))return chNoData('מדדי ההקשר (VIX ודולר)','הקבצים לא נטענו');const t=chNorm(q),wantV=/vix|ויקס/.test(t),wantD=/דולר|dxy/.test(t),keys=wantV&&!wantD?['vix']:wantD&&!wantV?['dxy']:['vix','dxy'];
 const nm={vix:'VIX (מדד הפחד של וול סטריט)',dxy:'מדד הדולר (DXY)'};let at=null;
 const ln=keys.map(k=>{const d=X[k];if(!d||d.v==null)return `• ${nm[k]}: לא זמין.`;at=Math.max(at||0,d.at||0);return `• ${nm[k]}: ${chFmt(d.v)}${d.ch!=null?` (\u2066${d.ch>=0?'+':''}${chFmt(d.ch)}\u2069 מהסגירה הקודמת)`:''}, נר אחרון ${chDayHm(d.t,c.tz)}.`;});
 return {text:`מדדי הקשר (מידע בלבד, לא משפיעים על איתותים):\n${ln.join('\n')}\nהנתונים מ-Yahoo דרך קובץ שמתעדכן באתר, באיחור של עד כ-20 דקות ("כמעט חי").`,asOf:at,src:X.src||'Yahoo (קובץ באתר)',marks:[]};}
function chAnsHeat(c,a,nm,q){const H=c.heat;if(!H)return chNoData('מפת החום');const P=H.price;
 if(H.kind==='vp'){if(H.na)return {text:`פרופיל נפח ${nm.l}: לא זמין כרגע${H.why?' ('+H.why+')':''}.`,marks:[],na:true};
  return {text:`${nm.l} אין מפת עומק חיה (מדד). במקום זה, פרופיל נפח מחושב מנרות 5 דקות (${H.days} ימי מסחר אחרונים):\nPOC (הרמה עם הכי הרבה נפח): ${chFmt(H.poc)}${P?' ('+chDist(H.poc,P)+')':''}.\nאזורי נפח גבוה: `+H.nodes.map(z=>`${chRange(z.lo,z.hi)}`).join(', ')+`.\nמחושב, לא נתון ישיר מהבורסה.`,asOf:H.t,src:H.src,
  marks:[{p:H.poc,label:'POC'},...H.nodes.map(z=>({lo:z.lo,hi:z.hi,label:'נפח גבוה'}))]};}
 if(H.kind==='liq'){if(H.na)return {text:`מפת הליקווידציה ${nm.l}: לא זמין כרגע${H.why?' ('+H.why+')':''}.`,marks:[],na:true};
  const fm=z=>`${chFmt(z.p)} (${chDist(z.p,P)})`;return {text:`מפת הליקווידציה (מודל מנרות Binance Futures, ${H.iv}) ${nm.l}, מחיר ${chFmt(P)}:\nאשכולות מעל המחיר: ${H.up.length?H.up.map(fm).join(', '):'אין'}.\nאשכולות מתחת למחיר: ${H.dn.length?H.dn.map(fm).join(', '):'אין'}.\nזה מודל (מינוף משוער לפי נפח), לא רשימת פוזיציות אמיתית.`,asOf:H.t,src:H.src,
  marks:[...H.up.map(z=>({p:z.p,label:'ליקווידציות ▲'})),...H.dn.map(z=>({p:z.p,label:'ליקווידציות ▼'}))]};}
 if(H.na)return {text:`מפת העומק (ספר הפקודות) ${nm.l}: לא זמין כרגע${H.why?' ('+H.why+')':''}.`,marks:[],na:true};
 const fw=w=>`${chFmt(w.p)} (${chDist(w.p,P)}, ${chMoney(w.usd)})`;
 return {text:`ספר הפקודות של ${nm.n} (${H.sym}), אמצע ${chFmt(P)}, טווח ±${H.cover.toFixed(2)}%:\nקירות קונים (Bid) גדולים: ${H.bids.length?H.bids.map(fw).join(', '):'אין'}.\nקירות מוכרים (Ask) גדולים: ${H.asks.length?H.asks.map(fw).join(', '):'אין'}.\nיחס Bid/Ask בטווח: ${H.imb>=0?'+':''}${(H.imb*100).toFixed(0)}%.`,asOf:H.t,src:H.src,
  marks:[...H.bids.map(w=>({p:w.p,label:'קיר Bid'})),...H.asks.map(w=>({p:w.p,label:'קיר Ask'}))]};}
function chMoney(v){return '$'+(v>=1e9?(v/1e9).toFixed(2)+'B':v>=1e6?(v/1e6).toFixed(2)+'M':v>=1e3?(v/1e3).toFixed(0)+'K':Math.round(v));}
const CH_BAD=/כניסה|סטופ|יעד|קנה|מכור|תקנה|תמכור|לקנות|למכור/;
function chAnsCommittee(c,a,nm){const D=c.com;if(!D)return chNoData('ניתוח הבוקר','הקובץ לא נטען');const A=D.assets&&D.assets[a];
 if(!A){const has=Object.keys(D.assets||{}).map(k=>(CH_ASSETS[k]||{s:k}).s).join(', ');return {text:`אין ניתוח בוקר ${nm.l}. יש ניתוח רק ל: ${has||'אף נכס'}.`,asOf:D.updated?Date.parse(D.updated):null,src:'analyses.json',marks:[]};}
 const R=A.risk||{},v=String(R.verdict||'—'),T=A.technical||{};
 const vTxt=CH_BAD.test(v)?'פסק הדין כולל ניסוח פעולה; הנוסח המלא בלשונית "ניתוח השוק"':`"${v}"`;
 return {text:`ניתוח הבוקר של הוועדה ${nm.l} (מידע בלבד, לא מסנן איתותים):\nפסק דין: ${vTxt}. רמת סיכון: ${R.risk_level||'—'}.\nמחיר בזמן הניתוח: ${chFmt(A.price)}${A.price_time?' ('+chDayHm(Date.parse(A.price_time),c.tz)+')':''}.\nהנימוק המלא, התרחישים ורמות הניתוח בלשונית "ניתוח השוק".`,asOf:D.updated?Date.parse(D.updated):null,src:'analyses.json (ניתוח הבוקר)',marks:[]};}
function chAnsSignal(c,a,nm){const L=c.sigs||[];
 if(!L.length)return {text:`אין איתות פעיל ${nm.b} כרגע (בשני המנועים).`,asOf:c.now,src:'רשימת האיתותים במכשיר',marks:[]};
 return {text:`יש איתות פעיל ${nm.b} (${L.length}):\n`+L.map(s=>`• ${s.eng==='DD'?'השולחן היומי':'מנוע '+s.tf}: כיוון ${s.d>0?'עולה ▲':'יורד ▼'}, ציון ${s.score==null?'לא דורג':s.score+'%'}${s.grade&&s.grade!=='N'?' (דרגה '+s.grade+')':''}, נפתח ב-${chDayHm(s.t,c.tz)}`).join('\n')+'\nהפרטים המלאים וניהול העסקה בסקטור האיתותים.',asOf:c.now,src:'רשימת האיתותים במכשיר',marks:[]};}
function chAnsHelp(){return {text:'אני עונה על שאלות על השוק מנתונים חיים, ועל תוכן האקדמיה. בלי AI ובלי שרת: הכול מחושב כאן במכשיר.\nאפשר לשאול על: מחיר, מגמה, תמיכה והתנגדות, שבירת מבנה (BOS/CHoCH), FVG, נזילות (EQH/EQL, PDH/PDL, PWH/PWL), פיבונאצ׳י, רמות עגולות, סשנים, חדשות, פחד וחמדנות, VIX ודולר, מפות חום, ניתוח הוועדה, איתות פעיל.\nנכסים: זהב, כסף, ביטקוין, אתריום, נאסדק, S&P 500. טיים-פריים: 15 דק׳, שעתי, 4 שעות, יומי.\nשאלות המשך עובדות: "ומה בשעתי?", "ובביטקוין?".\nאקדמיה: "מה זה FVG?", "מה זה פטיש?", או "תשאל אותי" לחידון.',marks:[]};}

/* ---------- חידון ---------- */
function chQuizAsk(A,mem){const Q=A.QUIZ||[];if(!Q.length)return {text:'אין שאלות חידון.',marks:[]};const n=(mem.qn||0),i=(n*7+3)%Q.length,x=Q[i];
 return {text:`שאלה ${n+1}: ${x[0]}\n`+x[1].map((o,k)=>`${k+1}. ${o}`).join('\n')+'\nענה במספר או בטקסט.',quiz:{i},qn:n+1,marks:[],sugg:x[1].map((o,k)=>String(k+1))};}
function chQuizCheck(A,i,q){const x=(A.QUIZ||[])[i];if(!x)return null;const t=chNorm(q);let k=-1;const num=t.match(/^\s*([1-9])\s*$/);
 if(num)k=+num[1]-1;else x[1].forEach((o,j)=>{const o2=chNorm(o);if(k<0&&o2&&(t===o2||(t.length>=3&&o2.includes(t))||(o2.length>=3&&t.includes(o2))))k=j;});
 if(k<0||k>=x[1].length)return null;const ok=k===x[2];
 return {text:`${ok?'✓ נכון!':'✗ לא נכון. התשובה הנכונה: '+(x[2]+1)+'. '+x[1][x[2]]}\n${x[3]}`,marks:[],sugg:['עוד שאלה','מה זה '+String(x[1][x[2]]).split(' ')[0]]};}

/* ---------- הצעות המשך ---------- */
function chFollow(intent,a,tf){const nm=(CH_ASSETS[a]||{s:''}).s,o=[];
 if(CH_MKT.includes(intent)){o.push(tf==='H1'?'ומה ב-4 שעות?':'ומה בשעתי?');o.push(intent==='sr'?'ומה ה-FVG?':'איפה התמיכות?');o.push(a==='BTCUSD'?'ובזהב?':'ובביטקוין?');}
 else if(intent==='price')o.push('מה המגמה?','איפה הנזילות?','יש איתות פעיל?');
 else if(intent==='heat')o.push('ומה במפת הליקווידציה?','מה המחיר?','איפה התמיכות?');
 else o.push('מה המחיר של '+(nm||'הזהב')+'?','אילו סשנים פתוחים עכשיו?','תשאל אותי');
 return o.slice(0,3);}

/* ---------- הפונקציה הראשית ----------
   q: השאלה. ctx: {now, tz, def (נכס ברירת מחדל), mem (זיכרון מהשאלה הקודמת), force ({intent,asset,tf} לכרטיס נעוץ),
   px, m {an, ema, L, ts, src, lastT}, sess, news, fng, cx, heat, com, sigs, acad}
   מחזיר {text, intent, asset, tf, marks, asOf, src, sugg, links, mem, pin, na, unknown} */
function chatAnswer(q,ctx){ctx=ctx||{};const mem=ctx.mem||{},P=ctx.force?{t:chNorm(q),intent:ctx.force.intent,asset:ctx.force.asset,tf:ctx.force.tf,term:null}:chatParse(q),tz=ctx.tz||'Asia/Jerusalem';
 const A=ctx.acad||{},now=ctx.now||0;const out=(r,intent,asset,tf,extra)=>{const nm=Object.assign({},mem,{intent,asset:asset||mem.asset,tf:tf||mem.tf},extra||{});if(!r.quiz)delete nm.quiz;else nm.quiz=r.quiz;if(r.qn)nm.qn=r.qn;
  return {text:r.text,intent,asset:asset||null,tf:tf||null,marks:r.marks||[],asOf:r.asOf!=null?r.asOf:(ctx.m&&CH_MKT.includes(intent)?ctx.m.ts:null),src:r.src||(ctx.m&&CH_MKT.includes(intent)?ctx.m.src:null),
   sugg:r.sugg||chFollow(intent,asset,tf),links:r.links||[],mem:nm,pin:CH_PIN.includes(intent)&&!r.na,na:!!r.na,unknown:!!r.unknown,tz};};
 /* 1. תשובה לשאלת חידון פתוחה */
 if(!ctx.force&&mem.quiz){const r=chQuizCheck(A,mem.quiz.i,q);if(r)return out(r,'quiz_ans',null,null);}
 /* 2. "מה זה X" → אקדמיה */
 if(P.term&&!(P.intent==='price'&&P.asset)){const f=chAcadFind(A,P.term);if(f.length){const it=f[0],more=f.slice(1,3).map(x=>x.name);
  return out({text:`${it.text}\n(מקור: ${it.where}${more.length?'. עוד באקדמיה: '+more.join(', '):''})`,src:'אקדמיה: '+it.where,marks:[],sugg:more.length?more.map(m=>'מה זה '+m+'?'):['תשאל אותי','מה זה ATR?','מה זה FVG?']},'academy',null,null);}}
 /* 3. כוונה + ישויות + זיכרון */
 let intent=P.intent,asset=P.asset,tf=P.tf;const follow=!intent&&(asset||tf)&&mem.intent&&!['quiz','quiz_ans','academy','help','unknown'].includes(mem.intent);
 if(follow)intent=mem.intent;
 if(!intent){/* אולי שם מונח בלי "מה זה" */const f=chAcadFind(A,P.t);if(f.length&&P.t.length>=2&&f[0].al.some(a=>a===P.t||a==='ה'+P.t)){const it=f[0];return out({text:`${it.text}\n(מקור: ${it.where})`,src:'אקדמיה: '+it.where,marks:[],sugg:['תשאל אותי','מה זה ATR?']},'academy',null,null);}
  const sg=chSimilar(q,3);return out({text:'לא הבנתי. אולי התכוונת ל:\n'+sg.map(s=>'• '+s).join('\n'),marks:[],sugg:sg,unknown:true},'unknown',null,null);}
 asset=asset||mem.asset||ctx.def||'XAUUSD';tf=tf||(follow||CH_MKT.includes(mem.intent)?mem.tf:null)||'H1';
 const nm=chNm(asset);
 if(intent==='help')return out(chAnsHelp(),intent,null,null);
 if(intent==='quiz')return out(chQuizAsk(A,mem),intent,null,null);
 if(intent==='price')return out(chAnsPrice(ctx,asset,nm),intent,asset,tf);
 if(CH_MKT.includes(intent)){if(!ctx.m||!ctx.m.an)return out(chNoData(nm,ctx.mErr||'נרות '+CH_TFN[tf]),intent,asset,tf);
  const f={trend:chAnsTrend,sr:chAnsSR,bos:chAnsBos,fvg:chAnsFvg,liq:chAnsLiq,fib:chAnsFib,psych:chAnsPsych}[intent];return out(f(ctx,asset,nm,tf,tz),intent,asset,tf);}
 if(intent==='sess')return out(chAnsSess(ctx,q),intent,asset,tf);
 if(intent==='news')return out(chAnsNews(ctx,P.asset||mem.asset?nm:''),intent,asset,tf);
 if(intent==='fng')return out(chAnsFng(ctx),intent,asset,tf);
 if(intent==='ctx')return out(chAnsCtx(ctx,q),intent,asset,tf);
 if(intent==='heat')return out(chAnsHeat(ctx,asset,nm,q),intent,asset,tf);
 if(intent==='committee')return out(chAnsCommittee(ctx,asset,nm),intent,asset,tf);
 if(intent==='signal')return out(chAnsSignal(ctx,asset,nm),intent,asset,tf);
 return out(chAnsHelp(),'help',null,null);}
/* איזה סוג מפה השאלה מבקשת: liq / vp / depth */
function chatHeatKind(q,asset){const t=chNorm(q);if(/ליקווידציה|ליקווידציות|liquidation/.test(t))return 'liq';if(/פרופיל נפח|volume profile|poc/.test(t)||asset==='NAS100'||asset==='US500')return 'vp';return 'depth';}

/* ---------- חישובים טהורים לנתוני מפות (המתאם מביא את הנתונים הגולמיים) ---------- */
/* צעד "עגול" (1/2/5 × חזקת 10) */
function chNiceStep(x){if(!(x>0))return 1;const e=Math.pow(10,Math.floor(Math.log10(x))),f=x/e;return (f<1.5?1:f<3.5?2:f<7.5?5:10)*e;}
/* קירות בספר הפקודות: bids/asks = [[מחיר, כמות], ...] כמו שבינאנס/Bybit מחזירים. סכום בדולרים לכל תא של ~0.05% */
function chWalls(bids,asks){const bb=+bids[0][0],ba=+asks[0][0],mid=(bb+ba)/2,bin=chNiceStep(mid*0.0005);
 const agg=arr=>{const m=new Map();arr.forEach(([ps,qs])=>{const p=+ps,k=Math.floor(p/bin);m.set(k,(m.get(k)||0)+p*+qs);});return [...m].map(([k,usd])=>({p:(k+.5)*bin,usd}));};
 const B=agg(bids),A=agg(asks),bt=B.reduce((s,x)=>s+x.usd,0),at=A.reduce((s,x)=>s+x.usd,0);
 const cover=Math.min(mid-(+bids[bids.length-1][0]),(+asks[asks.length-1][0])-mid)/mid*100;
 return {price:mid,bin,cover,imb:(bt-at)/(bt+at||1),bids:B.sort((x,y)=>y.usd-x.usd).slice(0,3).sort((x,y)=>y.p-x.p),asks:A.sort((x,y)=>y.usd-x.usd).slice(0,3).sort((x,y)=>x.p-y.p)};}
/* פרופיל נפח מנרות (5 דק'): נפח כל נר מתחלק שווה על התאים שבטווח שלו. days = ימי מסחר אחרונים (UTC). 40 תאים */
function chVolProfile(bars,days){const ds=[...new Set(bars.map(b=>Math.floor(b.t/864e5)))].slice(-(days||5));if(!ds.length)return null;const from=ds[0]*864e5,B=bars.filter(b=>b.t>=from&&b.v>0);if(B.length<20)return null;
 let lo=Infinity,hi=-Infinity;B.forEach(b=>{if(b.l<lo)lo=b.l;if(b.h>hi)hi=b.h;});const N=40,rh=(hi-lo)/N;if(!(rh>0))return null;const V=new Array(N).fill(0);
 B.forEach(b=>{const r0=Math.max(0,Math.min(N-1,Math.floor((b.l-lo)/rh))),r1=Math.max(0,Math.min(N-1,Math.floor((b.h-lo)/rh))),k=r1-r0+1;for(let r=r0;r<=r1;r++)V[r]+=b.v/k;});
 let pi=0;V.forEach((v,i)=>{if(v>V[pi])pi=i;});const used=new Set([pi-1,pi,pi+1]),nodes=[];
 V.map((v,i)=>({v,i})).sort((a,b)=>b.v-a.v).forEach(o=>{if(nodes.length>=3||used.has(o.i))return;nodes.push({lo:lo+o.i*rh,hi:lo+(o.i+1)*rh,v:o.v});used.add(o.i-1);used.add(o.i);used.add(o.i+1);});
 return {poc:lo+(pi+.5)*rh,nodes:nodes.sort((a,b)=>b.lo-a.lo),days:ds.length,lo,hi,V,t:B[B.length-1].t};}
