/* סביבת עבודה · דף הניסויים: כל המתגים (appData.flags) במקום אחד, עם תיאור, סטטוס ושמירה.
   כלל: מתג כבוי = המערכת מתנהגת בדיוק כמו בלעדיו. ברירות המחדל נמצאות ב-mergeDefaults (js/core/storage.js).
   built: האם הקוד שמאחורי המתג כבר קיים. מתג שעוד לא נבנה נשמר, אבל לא משפיע על כלום. */
const SMC_FLAGS=[
 ['liquidity','נזילות: שיאים ושפלים שווים (EQH/EQL) וסוויפ','לפחות 2 שיאים (או שפלים) קרובים זה לזה, שהשוק נוטה "לצוד" את הפקודות שמעליהם/מתחתם.',true],
 ['fvg','FVG: פער ערך הוגן','פער בין נר 1 לנר 3 במהלך חד, ומצבו: פתוח, מולא חלקית או מולא.',true],
 ['bos','BOS / CHoCH: מבנה שוק','שבירת מבנה (המשך) או שינוי אופי (היפוך), מאותה לוגיקה של אסטרטגיית Market Structure.',true],
 ['fib','פיבונאצ׳י','רמות 0.382 / 0.5 / 0.618 / 0.786 של הגל האחרון.',true],
 ['psych','רמות פסיכולוגיות','מספרים עגולים קבועים לכל נכס (למשל זהב: כל 50 ו-10).',true],
 ['pdhl','PDH / PDL: שיא ושפל של אתמול','הטווח של היום הקודם.',true],
 ['pwhl','PWH / PWL: שיא ושפל של שבוע שעבר','שבוע שלם, שני 00:00 עד ראשון 23:59 (UTC).',true]
];
const EXPS=[
 ['exp1',1,'מסך ראשי: מה מצב השוק ומה מצבי','מסך פתיחה שעונה על שתי שאלות בלבד.',true],
 ['exp2',2,'גילוי הדרגתי','תקציר קודם, פירוט רק בהקשה.',true],
 ['exp3',3,'איתות = כרטיס אחד','כל מה שצריך על איתות בכרטיס אחד.',true],
 ['exp10',10,'נכס בפוקוס + שורת גרפונים','נכס אחד גדול, ושאר הנכסים כגרפונים קטנים בשורה.',true],
 ['exp12',12,'אקדמיה, מילון ומשחק שחזור בלשונית אחת','כל הלמידה במקום אחד.',true],
 ['exp14',14,'צבע רק למשמעות','צבע מופיע רק כשהוא אומר משהו (עלייה, ירידה, אזהרה).',true],
 ['exp15',15,'מצב פוקוס מול מצב ניתוח','מתג בין מסך מצומצם למסך עם כל הפרטים.',true]
];
/* סתירות בין ניסויים: [ניסוי, ניסוי, תיאור]. אם שניהם דולקים, פועל רק זה שמספרו נמוך */
const EXP_CONFLICTS=[
 ['exp1','exp15','שניהם קובעים מה מוצג בדף הבית'],
 ['exp2','exp3','שניהם קובעים כמה פרטים יש בכרטיס איתות'],
 ['exp2','exp15','שניהם קובעים כמה פרטים מוצגים במסך']];
function flagOn(k){const f=appData.flags||{};if(!f[k])return false;
 const c=EXP_CONFLICTS.find(x=>x[1]===k&&f[x[0]]);return !c;}
function smcOn(k){const s=(appData.flags||{}).smcChecks||{};return s[k]!==false;}
function setFlag(k,v,smc){if(smc)appData.flags.smcChecks[k]=!!v;else appData.flags[k]=!!v;saveData();try{applyExps();}catch(e){}renderExperiments();}
function renderExperiments(){const box=$('expRoot');if(!box)return;const f=appData.flags,st=b=>b?'<span class="badge b-w">פעיל בקוד</span>':'<span class="badge b-lo">טרם נבנה: המתג נשמר אבל לא משפיע</span>';
 const row=(id,title,desc,built,on,smc,num)=>`<div class="g-box" style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:8px"><div><b>${num!=null?num+'. ':''}${esc(title)}</b><div class="muted small">${esc(desc)}</div><div style="margin-top:4px">${st(built)}</div></div>
  <label class="small" style="display:flex;align-items:center;gap:6px;min-height:44px;cursor:pointer"><input type="checkbox" id="fl-${id}" ${on?'checked':''} onchange="setFlag('${id}',this.checked,${smc})" style="width:22px;height:22px">${on?'דולק':'כבוי'}</label></div>`;
 const notes=EXP_CONFLICTS.filter(x=>f[x[0]]&&f[x[1]]).map(x=>`<div class="banner warn">ניסויים ${x[0].slice(3)} ו-${x[1].slice(3)} סותרים: ${esc(x[2])}. פועל רק ${x[0].slice(3)}.</div>`).join('');
 box.innerHTML=`<div class="card"><h3>בדיקות SMC ליד איתות</h3><p class="muted small" style="margin-bottom:8px">מציגות רק הערה קטנה (✓ תומך, ⚠ מתנגש, ○ ניטרלי). לא חוסמות איתות ולא משנות ציון. דולקות כברירת מחדל.</p>
  ${SMC_FLAGS.map(([k,t,d,b])=>row(k,t,d,b,smcOn(k),true)).join('')}</div>
 <div class="card"><h3>ניסויי סידור המסך</h3><p class="muted small" style="margin-bottom:8px">כבויים כברירת מחדל. כשמתג כבוי, המערכת נראית ועובדת בדיוק כמו בלעדיו. ניסויים שסותרים זה את זה: ${EXP_CONFLICTS.map(x=>x[0].slice(3)+' ו-'+x[1].slice(3)).join(', ')}. כשהם דלוקים יחד, פועל רק זה שמספרו נמוך.</p>${notes}
  ${EXPS.map(([k,n,t,d,b])=>row(k,t,d,b,!!f[k],false,n)).join('')}</div>`;}
