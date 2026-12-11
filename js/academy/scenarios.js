/* אקדמיה · תרחישים מונפשים: 60 תבניות מחיר ותרחישי נרות */
/* ===== MultiDesk Pro | תרחישים מונפשים: 60 תבניות מחיר חדשות + נרות ===== */
/* כל תבנית: p = מסלול הנקודות (x 0-80, y 0-50, y למטה). המסלול נגמר בנקודת הכניסה.
   t: rev/cont/rng. sh/th: סטופ ויעד כחלק מגובה התבנית. bo: כיוון לתבנית ניטרלית. cat: קטגוריה. */
const PCAT={all:'הכל',rev:'היפוך',cont:'המשך',harm:'הרמוניות',smc:'Smart Money',wy:'ויקוף',vol:'תנודתיות ופערים'};
const PX=[
/* ---- היפוך ---- */
{n:'תחתית משולשת',cat:'rev',t:'rev',kind:'bull',p:'4,8 14,38 24,18 34,38 44,18 54,38 66,16 74,6',say:'המחיר יורד ונוגע שלוש פעמים באותה תמיכה ולא שובר אותה. בכל ניסיון המוכרים מתעייפים.',go:'כניסה בפריצה מעל ההתנגדות שבין הפסגות הקטנות (קו הצוואר). סטופ מתחת לתמיכה. יעד: גובה התבנית.',trap:'אם המחיר נסגר מתחת לתמיכה המשותפת, התבנית בוטלה. פריצה בלי נפח חשודה.'},
{n:'תחתית מעוגלת (קערה)',cat:'rev',t:'rev',kind:'bull',p:'4,8 14,22 24,36 38,42 52,36 62,22 72,10 78,5',say:'ירידה איטית שנעצרת ומתהפכת בהדרגה לצורת קערה. המוכרים נעלמים בלי דרמה והקונים נכנסים בשקט.',go:'כניסה כשהמחיר חוזר מעל השפל הקודם של הקערה עם נפח עולה. סטופ מתחת לצד הימני של הקערה.',trap:'קערה ארוכה מדי נותנת הרבה זמן לטעות. חכה לנפח, לא רק לצורה.'},
{n:'תחתית V (היפוך חד)',cat:'rev',t:'rev',kind:'bull',p:'4,6 20,30 30,46 40,28 54,14 66,8',say:'ירידה חדה, נר היפוך גדול ועלייה מהירה באותה חדות. בדרך כלל אחרי חדשות או פאניקה.',go:'לא נכנסים בתחתית עצמה. מחכים לסגירה מעל אמצע הנר הגדול ונכנסים בנסיגה הראשונה. סטופ מתחת לשפל.',trap:'תחתית V מתגלה רק בדיעבד. קל לנסות לתפוס סכין נופלת. בלי אישור זה הימור.'},
{n:'אדם וחוה (תחתית)',cat:'rev',t:'rev',kind:'bull',p:'4,8 12,40 20,16 32,38 42,44 52,38 60,16 72,6',say:'שפל ראשון חד ("אדם"), עלייה, ואז שפל שני רחב ומעוגל ("חוה") באותה רמה. הלחץ הקודם נחלש.',go:'פריצה מעל השיא שביניהם. סטופ מתחת לשפל של חוה. יעד: גובה התבנית.',trap:'אם השפל השני נמוך הרבה מהראשון, זו המשך ירידה ולא תחתית.'},
{n:'פסגה מעוגלת',cat:'rev',t:'rev',kind:'bear',p:'4,44 14,30 24,14 38,8 52,14 62,30 72,42 78,46',say:'עלייה שמתמתנת, נעצרת ונהפכת בהדרגה לירידה. הקונים מתעייפים לאט.',go:'כניסה בשבירה של השפל האחרון בצד היורד. סטופ מעל הפסגה. יעד: גובה התבנית.',trap:'בשוק עם מגמה שורית חזקה אפשר לראות פסגה מעוגלת שמתבררת כדשדוש. חכה לשבירה.'},
{n:'פסגת ספייק (V הפוכה)',cat:'rev',t:'rev',kind:'bear',p:'4,44 20,18 30,4 40,20 54,36 66,42',say:'עלייה מהירה וקיצונית, נר דחייה גדול למעלה וירידה חדה. אופוריה שנגמרה פתאום.',go:'כניסה אחרי שבירת הנר האדום הגדול, בנסיגה הראשונה. סטופ מעל הפסגה.',trap:'לא להתנגד לעלייה חזקה לפני שיש נר היפוך וסגירה מתחת לאמצע הנר הגדול.'},
{n:'אדם וחוה (פסגה)',cat:'rev',t:'rev',kind:'bear',p:'4,44 12,12 20,34 32,12 42,8 52,12 60,34 72,44',say:'פסגה חדה, ירידה, ואז פסגה שנייה רחבה ומעוגלת באותו גובה. הקונים לא מצליחים להתקדם.',go:'שבירה מתחת לשפל שביניהם. סטופ מעל הפסגה השנייה.',trap:'פריצה למעלה מהפסגה השנייה מבטלת את התבנית.'},
{n:'יהלום פסגה',cat:'rev',t:'rev',kind:'bear',p:'4,28 14,20 22,10 30,24 38,6 46,26 54,14 62,24 68,34 76,44',say:'התנודות גדלות ואז מצטמצמות, ומקבלים צורת יהלום. תבנית נדירה שמסמנת פסגה אחרי תנודתיות גבוהה.',go:'שבירה של הקו הימני התחתון. סטופ מעל הפסגה האחרונה בתוך היהלום.',trap:'נדירה וקשה לזיהוי בזמן אמת. אל תכריח אותה.'},
{n:'פער אי תחתון (Island Reversal)',cat:'rev',t:'rev',kind:'bull',p:'4,10 14,18 22,28 30,38 34,46 42,44 50,46 56,30 64,22 72,12',say:'פער למטה, כמה נרות באזור קטן שנראה כ"אי", ופער למעלה באותה רמה. הכסף שנכנס בפער הראשון נתקע.',go:'כניסה אחרי הפער העליון, ביום הראשון שנסגר מעליו. סטופ מתחת לאי.',trap:'ב-24/7 (קריפטו) כמעט ואין פערים. רלוונטי בעיקר למדדים ומניות.'},
{n:'פער אי עליון',cat:'rev',t:'rev',kind:'bear',p:'4,44 14,34 22,24 30,14 34,4 42,6 50,4 56,20 64,30 72,40',say:'פער למעלה, אזור קטן שנראה כאי, ופער למטה. מי שקנה בפער הראשון תקוע בראש.',go:'כניסה אחרי הפער היורד. סטופ מעל האי.',trap:'ללא פערים אמיתיים זה לא אי. בשוק של 24 שעות השתמש באזורי FVG במקום.'},
{n:'ראש וכתפיים מורכב',cat:'rev',t:'rev',kind:'bear',p:'3,40 12,22 20,34 32,6 44,34 52,20 58,30 64,20 70,32 78,44',say:'ראש עם שתי כתפיים ימניות. סיפור אותו דבר כמו ראש וכתפיים רגיל, אבל עם עוד ניסיון כושל להתקדם.',go:'שבירת קו הצוואר (קו שמחבר את השפלים). סטופ מעל הכתף הימנית.',trap:'אל תכניס לפני השבירה. בלי שבירה זה סתם דשדוש.'},
{n:'תחתית מורחבת',cat:'rev',t:'rev',kind:'bull',p:'4,24 12,30 20,18 30,38 38,12 48,46 56,18 64,6',say:'שיאים גבוהים יותר ושפלים נמוכים יותר: התנודות גדלות. שוק עצבני שבסוף מחליט.',go:'כניסה רק אחרי פריצה ברורה ונר סגירה. סטופ מתחת לשפל האחרון.',trap:'התבנית נחשבת ממושכת ולא יציבה, ופריצות שווא נפוצות בה.'},
{n:'שבירת ערוץ עולה',cat:'rev',t:'rev',kind:'bear',p:'4,44 14,34 22,38 34,26 42,30 54,18 62,22 68,34 74,40',say:'ערוץ עולה מסודר שהקו התחתון שלו נשבר. הקונים איבדו את השליטה.',go:'כניסה בנסיגה לקו השבור מלמטה (הוא הופך להתנגדות). סטופ מעליו.',trap:'שבירה ללא נר סגירה מלא היא לעיתים סוויפ בלבד.'},
{n:'שבירת קו מגמה ובדיקה חוזרת',cat:'rev',t:'rev',kind:'bull',p:'4,4 14,16 22,10 32,26 40,18 48,34 56,24 64,10 70,16',say:'קו מגמה יורד נשבר למעלה, והמחיר חוזר לבדוק אותו מלמעלה. הקו שהיה התנגדות הופך לתמיכה.',go:'כניסה בבדיקה החוזרת (Retest) עם נר דחייה. סטופ מתחת לבדיקה.',trap:'אם הבדיקה נסגרת מתחת לקו, זו הייתה פריצת שווא.'},
{n:'דיברגנס שורי (מחיר)',cat:'rev',t:'rev',kind:'bull',p:'4,6 14,26 22,16 32,40 40,30 50,44 58,30 64,24',say:'המחיר יוצר שפל נמוך יותר, אבל האינדיקטור (RSI) שפל גבוה יותר. הלחץ המוכר נחלש למרות שהמחיר ירד.',go:'מחכים שהמחיר ישבור את השיא הקטן שבין השפלים. סטופ מתחת לשפל האחרון.',trap:'דיברגנס לבדו יכול להמשיך זמן רב. הוא סימן אזהרה, לא כניסה.'},
{n:'דיברגנס דובי (מחיר)',cat:'rev',t:'rev',kind:'bear',p:'4,44 14,24 22,34 32,10 40,20 50,6 58,20 64,26',say:'המחיר יוצר שיא גבוה יותר, אבל ה-RSI שיא נמוך יותר. העלייה מתחלשת.',go:'מחכים לשבירת השפל הקטן שבין השיאים. סטופ מעל השיא האחרון.',trap:'במגמה חזקה דיברגנס דובי יכול להישאר שבועות. בלי שבירה אל תיכנס.'},
{n:'שיא קיצוני (Climax Top)',cat:'rev',t:'rev',kind:'bear',p:'4,44 14,34 22,26 30,16 36,4 42,18 50,16',say:'מהלך שורי מואץ, נר ענק עם נפח חריג ואז דחייה. כל מי שרצה לקנות כבר קנה.',go:'כניסה בשיא נמוך יותר אחרי הנר הקיצוני. סטופ מעל הנר הקיצוני.',trap:'אל תמכור את הנר החזק עצמו. חכה לשיא נמוך יותר.'},
/* ---- המשך ---- */
{n:'מלבן שורי',cat:'cont',t:'cont',kind:'bull',p:'4,44 10,20 20,36 30,20 40,36 50,20 60,36 68,12 76,6',say:'אחרי עלייה, המחיר נח בין תמיכה והתנגדות אופקיות ואז ממשיך. הקונים רק אוספים כוח.',go:'פריצה מעל הקצה העליון בנר סגירה ונפח. סטופ מתחת לקצה התחתון. יעד: גובה המלבן.',trap:'פריצה כוזבת נפוצה. סגירה בלבד מעל הקו, לא רק פתיל.'},
{n:'מלבן דובי',cat:'cont',t:'cont',kind:'bear',p:'4,6 10,30 20,14 30,30 40,14 50,30 60,14 68,38 76,44',say:'אחרי ירידה, דשדוש בין שני קווים אופקיים ואז שבירה למטה.',go:'שבירה מתחת לתמיכה בנר סגירה. סטופ מעל הקצה העליון.',trap:'שבירה כוזבת (ספרינג) היא תרחיש נפוץ בקצה התחתון.'},
{n:'ערוץ יורד',cat:'cont',t:'cont',kind:'bear',p:'4,6 14,16 22,12 34,24 42,20 54,34 62,30 74,44',say:'שיאים ושפלים יורדים בין שני קווים מקבילים. מגמת ירידה מסודרת.',go:'מוכרים ליד הקו העליון עם אישור. שבירה למעלה של הערוץ היא אזהרה.',trap:'קונים ליד הקו התחתון הם הימור נגד המגמה.'},
{n:'משולש סימטרי שורי',cat:'cont',t:'cont',kind:'bull',p:'4,44 12,14 22,38 32,20 42,34 52,24 60,30 66,28 76,10',say:'שיאים נמוכים ושפלים גבוהים: התנודות מצטמצמות. השוק נדחס לפני פריצה בכיוון המגמה הקודמת.',go:'פריצה למעלה (רצוי בין חצי לשלושת רבעי הדרך לקודקוד). סטופ מתחת לשפל האחרון.',trap:'פריצה קרובה מדי לקודקוד חלשה ונוטה להיכשל.'},
{n:'משולש סימטרי דובי',cat:'cont',t:'cont',kind:'bear',p:'4,6 12,36 22,12 32,30 42,16 52,26 60,20 66,22 76,42',say:'הדחיסה מתרחשת אחרי ירידה. בדרך כלל ממשיכה הירידה.',go:'שבירה מתחת לקו התחתון. סטופ מעל השיא האחרון.',trap:'לפעמים נשבר למעלה. אל תנחש כיוון, חכה לסגירה.'},
{n:'פנאנט דובי',cat:'cont',t:'cont',kind:'bear',p:'4,4 16,42 26,28 34,36 42,30 50,34 62,46',say:'ירידה חדה, התכנסות קטנה בצורת משולש ואז המשך.',go:'שבירה מתחת לקו התחתון של הפנאנט. יעד: אורך המוט.',trap:'פנאנט שנמשך הרבה זמן מאבד כוח.'},
{n:'דגל גבוה וצפוף (High Tight Flag)',cat:'cont',t:'cont',kind:'bull',p:'4,46 14,28 22,8 28,12 34,9 40,13 46,10 52,14 62,4',say:'מהלך חזק מאוד (כפול בזמן קצר), ואז דשדוש קטן וצפוף. המוכרים לא מצליחים למכור.',go:'פריצה מעל הדגל. סטופ מתחת לדגל.',trap:'נדיר ומסוכן. המחירים כבר גבוהים, ופריצה שנכשלת יכולה להיות חדה.'},
{n:'כוס וידית הפוכה',cat:'cont',t:'cont',kind:'bear',p:'3,40 12,22 24,8 36,8 48,22 56,40 62,32 68,30 76,46',say:'צורת קערה הפוכה על ירידה, ואחריה תיקון קטן (הידית) ואז ירידה.',go:'שבירה מתחת לשפל של הידית. סטופ מעליה.',trap:'צורה לא סימטרית או חדה מדי אינה כוס.'},
{n:'כוס ללא ידית',cat:'cont',t:'cont',kind:'bull',p:'3,8 12,26 24,40 36,40 48,26 58,10 66,5',say:'ירידה מעוגלת ועלייה חזרה אל השיא, בלי הפסקה לפני הפריצה.',go:'פריצה מעל שיא הכוס. סטופ מתחת לצד הימני.',trap:'ללא הידית אין מבחן ללחץ המוכרים, ולכן אישור נפח חשוב יותר.'},
{n:'שלוש דחיפות (Three Drives)',cat:'cont',t:'rev',kind:'bear',p:'4,44 12,32 18,38 26,24 32,30 40,14 46,20 54,6 60,18 70,36',say:'שלושה גלי עלייה, כל אחד מעט גבוה מקודמו ועם תיקונים דומים. מהלך שמתחיל להתעייף בדחיפה השלישית.',go:'כניסה אחרי שבירה של השפל האחרון. סטופ מעל הדחיפה השלישית.',trap:'דחיפה רביעית אפשרית. תמיד עם סטופ.'},
{n:'דחף ותיקון ABC',cat:'cont',t:'cont',kind:'bull',p:'4,46 12,34 18,38 28,20 34,26 44,8 52,26 58,20 66,34 74,12',say:'דחף חזק (5 גלים בפירוט), ואז תיקון של שלושה גלים A-B-C נגד המגמה, ואז דחף חדש.',go:'כניסה בסיום גל C, בדרך כלל באזור פיבונאצי 0.5-0.786. סטופ מתחת לשפל של C.',trap:'ספירת גלים סובייקטיבית. השתמש בה כהקשר, לא כאות.'},
{n:'תיקון שטוח',cat:'cont',t:'cont',kind:'bull',p:'4,46 14,10 22,18 32,12 40,20 50,14 58,22 68,6',say:'במקום תיקון עמוק, המחיר נח במקום וחוזר. סימן לגמרי חזק ומתמיד של מגמה.',go:'פריצה מעל הקצה העליון של הדשדוש. סטופ מתחת לתחתון.',trap:'אם הקצה התחתון נשבר, התבנית נכשלה.'},
{n:'נסיגה לממוצע נע',cat:'cont',t:'cont',kind:'bull',p:'4,40 14,24 22,30 30,16 38,24 48,8 56,16 64,6',say:'במגמה עולה, המחיר חוזר מדי פעם לממוצע (EMA 20 או 50) ופוגש שם קונים.',go:'כניסה כשהמחיר נוגע בממוצע ונר דחייה נסגר מעליו. סטופ מתחת לממוצע.',trap:'כשהממוצע מתחיל להתיישר, הנסיגה מתחילה להיות שינוי מגמה.'},
{n:'פריצה ובדיקה חוזרת',cat:'cont',t:'cont',kind:'bull',p:'4,36 12,14 22,34 32,14 42,32 52,6 58,4 66,13',say:'המחיר פורץ התנגדות, חוזר לבדוק אותה מלמעלה, והיא מחזיקה כתמיכה.',go:'כניסה בבדיקה עם נר דחייה. סטופ מתחת לרמה.',trap:'אם בדיקה נסגרת מתחת לרמה, הפריצה הייתה כוזבת.'},
{n:'היפוך תפקיד (תמיכה להתנגדות)',cat:'cont',t:'cont',kind:'bear',p:'4,10 14,30 24,14 34,30 44,40 52,32 56,30',say:'תמיכה ישנה שנשברה חוזרת לשמש התנגדות. מי שקנה שם מחכה לצאת בלי הפסד.',go:'מוכרים בנגיעה חוזרת מלמטה עם נר דחייה. סטופ מעל הרמה.',trap:'סגירה חזרה מעל הרמה מבטלת.'},
/* ---- הרמוניות ---- */
{n:'גרטלי שורי',cat:'harm',t:'rev',kind:'bull',sh:.22,th:.5,p:'4,44 22,6 34,30 46,16 62,36',say:'דפוס XABCD: B נסוג 0.618 מ-XA ו-D מגיע ל-0.786 מ-XA. אזור היפוך מדויק בנקודה D.',go:'כניסה ב-D עם נר דחייה. סטופ מתחת ל-X. יעד: חזרה ל-C ואז ל-A.',trap:'צריך כמה יחסים נכונים בו זמנית. גרסה "בערך" היא לא התבנית.'},
{n:'עטלף שורי (Bat)',cat:'harm',t:'rev',kind:'bull',sh:.15,th:.5,p:'4,44 20,8 32,24 46,12 62,40',say:'B נסוג עד 0.5 מ-XA ו-D מגיע ל-0.886. נסיגה עמוקה יותר מגרטלי.',go:'כניסה ב-D עם אישור. סטופ מתחת ל-X.',trap:'אם D עובר את X התבנית בוטלה.'},
{n:'פרפר שורי (Butterfly)',cat:'harm',t:'rev',kind:'bull',sh:.2,th:.6,p:'4,36 20,6 32,30 46,12 62,44',say:'D חורג מ-X (הרחבה 1.272 מ-XA). התבנית מתפרסת מעבר לנקודת ההתחלה.',go:'כניסה ב-D עם נר דחייה. סטופ קצר מתחת ל-D.',trap:'חריגה גדולה מדי מ-1.618 אינה פרפר.'},
{n:'סרטן שורי (Crab)',cat:'harm',t:'rev',kind:'bull',sh:.2,th:.6,p:'4,30 18,6 28,18 40,8 60,45',say:'D מרחיב ל-1.618 מ-XA: הקיצוני ביותר במשפחה. תנועה חדה לפני היפוך.',go:'כניסה ב-D עם נר היפוך. סטופ צמוד מתחת ל-D.',trap:'מסוכן. סטופ קצר אבל החלקה אפשרית.'},
{n:'ABCD שורי',cat:'harm',t:'rev',kind:'bull',sh:.2,th:.5,p:'4,6 20,26 32,14 50,38',say:'תנועה AB, תיקון BC, ואז CD שווה בגודלה ל-AB. הסימטריה נותנת נקודת היפוך.',go:'כניסה ב-D עם נר דחייה. סטופ מתחת ל-D.',trap:'אם CD חורג בהרבה מ-AB, הסימטריה לא מתקיימת.'},
{n:'ABCD דובי',cat:'harm',t:'rev',kind:'bear',sh:.2,th:.5,p:'4,44 20,24 32,36 50,12',say:'אותו רעיון בכיוון הפוך: AB למעלה, תיקון BC, וCD שווה ל-AB.',go:'מכירה ב-D עם דחייה. סטופ מעליו.',trap:'כמו בשורי: בלי סימטריה אין תבנית.'},
/* ---- Smart Money ---- */
{n:'סוויפ נזילות (שורי)',cat:'smc',t:'rev',kind:'bull',p:'4,12 14,28 24,16 34,28 44,16 52,28 58,40 64,26',say:'שפלים שווים מצטברים סטופים מתחתיהם. המחיר יורד לרגע מתחתם (כדי "לאסוף" אותם) וחוזר מיד.',go:'כניסה אחרי הסגירה חזרה מעל השפלים. סטופ מתחת לנר הסוויפ.',trap:'סגירה מתחת לשפלים (ולא רק פתיל) אומרת שזו שבירה אמיתית.'},
{n:'סוויפ נזילות (דובי)',cat:'smc',t:'rev',kind:'bear',p:'4,38 14,22 24,34 34,22 44,34 52,22 58,10 64,24',say:'שיאים שווים מושכים קונים וסטופים מעליהם. המחיר גולש מעליהם ונופל חזרה.',go:'כניסה אחרי סגירה חזרה מתחתם. סטופ מעל הנר.',trap:'סגירה מעל השיאים היא פריצה אמיתית.'},
{n:'שבירת מבנה (BOS שורי)',cat:'smc',t:'cont',kind:'bull',p:'4,36 14,22 22,30 32,12 40,24 48,20 56,8',say:'BOS = Break of Structure: המחיר סוגר מעל שיא קודם. מבנה השוק ממשיך במגמה עולה.',go:'כניסה בנסיגה לאזור ה-BOS או לאורדר בלוק. סטופ מתחת לשפל הקודם.',trap:'שבירה בפתיל בלי סגירה אינה BOS.'},
{n:'שינוי אופי (CHoCH שורי)',cat:'smc',t:'rev',kind:'bull',p:'4,4 12,16 20,10 30,26 38,20 48,38 56,28 64,18',say:'CHoCH = Change of Character: אחרי שיאים ושפלים יורדים, המחיר שובר שיא קודם למעלה. סימן ראשון שהמגמה משתנה.',go:'כניסה בנסיגה לאזור ה-CHoCH או לאורדר בלוק שיצר אותו. סטופ מתחת לשפל האחרון.',trap:'CHoCH בטיים-פריים קטן בתוך מגמה גדולה יורדת הוא רק תיקון.'},
{n:'חזרה לאורדר בלוק',cat:'smc',t:'cont',kind:'bull',p:'4,30 12,36 18,32 28,8 36,14 44,26 52,34',say:'אחרי מהלך חזק, המחיר חוזר לאזור שממנו יצא (הנר האדום האחרון לפני העלייה).',go:'כניסה כשנר דחייה נוצר בתוך האזור. סטופ מתחת לבלוק.',trap:'בדיקה שנייה חלשה מהראשונה. אחרי שנסגר נר דרכו הבלוק שרוף.'},
{n:'מילוי FVG',cat:'smc',t:'cont',kind:'bull',p:'4,40 12,34 16,16 22,12 30,16 38,26 44,28',say:'FVG = Fair Value Gap: אזור שהמחיר עבר בו מהר מדי. לעיתים חוזרים אליו למלא אותו לפני ההמשך.',go:'כניסה בתוך הפער, לרוב ב-50% שלו. סטופ מתחת לפער.',trap:'כשהמחיר סוגר מתחת לפער הוא כבר לא תמיכה.'},
{n:'ברייקר בלוק',cat:'smc',t:'cont',kind:'bear',p:'4,40 14,22 22,32 32,8 40,30 48,38 56,26',say:'אורדר בלוק שנכשל: נשבר, ואז משמש להתנגדות מהצד השני.',go:'מכירה בחזרה לאזור הבלוק השבור. סטופ מעליו.',trap:'דורש שבירה אמיתית (סגירה), לא פתיל.'},
{n:'אזור OTE (כניסה אופטימלית)',cat:'smc',t:'cont',kind:'bull',p:'4,44 22,6 28,16 34,24 38,32',say:'OTE = Optimal Trade Entry: נסיגה של 62%-79% ממהלך. אזור שבו רוב הסוחרים המקצועיים מחפשים כניסה.',go:'כניסה בטווח הזה עם אישור ברמה נמוכה. סטופ מתחת ל-100% (התחלת המהלך).',trap:'נסיגה מעבר ל-79% מחלישה את התרחיש.'},
{n:'פריצת שווא (Turtle Soup)',cat:'smc',t:'rev',kind:'bear',p:'4,40 14,24 22,32 32,18 42,26 52,12 58,6 64,18',say:'הפריצה של שיא ה-20 נרות נכשלת מיד. מי שנכנס בפריצה נלכד.',go:'כניסה כשהמחיר נסגר חזרה מתחת לרמה. סטופ מעל הפתיל.',trap:'אם יש סגירה נקייה מעל הרמה, זו פריצה אמיתית.'},
{n:'קוואזימודו (QM)',cat:'smc',t:'rev',kind:'bear',p:'4,44 12,28 18,34 28,16 36,28 46,6 54,34 64,18',say:'אחרי שיא חדש, המחיר שובר את השפל הגבוה הקודם ואז חוזר לאזור הכתף השמאלית. משנה את אופי השוק.',go:'מכירה בחזרה לאזור הכתף השמאלית. סטופ מעל הראש.',trap:'רמה בלי נר דחייה בתוכה לא מספיקה.'},
{n:'מלכודת ג׳ודס (Judas Swing)',cat:'smc',t:'rev',kind:'bear',p:'4,30 10,24 16,28 22,22 28,26 34,14 40,24',say:'בפתיחת מושב המסחר, המחיר מזנק מעל טווח הלילה כדי לתפוס קונים, ואז חוזר ויורד.',go:'כניסה כשהמחיר חוזר לתוך הטווח. סטופ מעל הפתיל.',trap:'ביום עם חדשות חזקות הפריצה עשויה להימשך.'},
/* ---- ויקוף ---- */
{n:'ספרינג (Spring)',cat:'wy',t:'rev',kind:'bull',p:'4,6 10,30 18,16 26,30 34,16 42,30 48,44 54,28',say:'ירידה קצרה מתחת לתמיכה של הדשדוש והחזרה מיד פנימה. מנקה סטופים של קונים וקונה בזול.',go:'כניסה כשהמחיר חוזר מעל התמיכה, עם נפח. סטופ מתחת לנמוך של הספרינג.',trap:'אם אין חזרה מהירה לתוך הטווח, זו שבירה אמיתית.'},
{n:'אפת׳ראסט (Upthrust)',cat:'wy',t:'rev',kind:'bear',p:'4,44 10,20 18,34 26,20 34,34 42,20 48,6 54,22',say:'יציאה קצרה מעל ההתנגדות של הדשדוש וחזרה פנימה. מנקה סטופים של מוכרים ומוכר ביוקר.',go:'כניסה כשהמחיר חוזר מתחת להתנגדות. סטופ מעל הפתיל.',trap:'סגירה חיזוקית מעל היא פריצה אמיתית.'},
{n:'צבירה (Accumulation)',cat:'wy',t:'rev',kind:'bull',sh:.25,p:'4,10 12,42 20,22 28,38 34,26 40,46 46,28 52,12 60,22',say:'אחרי ירידה: שיא מכירות (SC), תגובה (AR), בדיקה (ST), ספרינג, ואז SOS = סימן חוזק. כסף גדול אוסף בשקט.',go:'כניסה ב-LPS (נקודת התמיכה האחרונה) אחרי ה-SOS. סטופ מתחת לספרינג.',trap:'ציפייה לספרינג בכל צבירה. לא תמיד יש.'},
{n:'הפצה (Distribution)',cat:'wy',t:'rev',kind:'bear',sh:.25,p:'4,44 12,8 20,28 28,12 34,24 40,6 46,24 52,40 60,30',say:'אחרי עלייה: שיא קניות (BC), תגובה (AR), בדיקה, UTAD (פריצה כוזבת), ואז SOW = סימן חולשה. כסף גדול מוכר בשקט.',go:'כניסה ב-LPSY (נקודת ההתנגדות האחרונה) אחרי ה-SOW. סטופ מעל ה-UTAD.',trap:'הפצה ארוכה יכולה להיגמר בפריצה למעלה.'},
{n:'צבירה מחדש (Re-accumulation)',cat:'wy',t:'cont',kind:'bull',p:'4,44 14,26 22,32 30,26 38,30 46,12 54,18',say:'באמצע מגמה עולה, המחיר נח ברמה חדשה, ושוב ממשיך. כסף גדול מחזיק ומוסיף.',go:'כניסה אחרי שהמחיר חוזר מעל קצה הדשדוש. סטופ מתחת לדשדוש.',trap:'קשה להבדיל מהפצה בזמן אמת. נפח וחוזק עוזרים.'},
{n:'שיא מכירות (Selling Climax)',cat:'wy',t:'rev',kind:'bull',p:'4,6 14,16 22,26 30,36 34,48 40,28 46,24 54,40',say:'פאניקה: נר גדול עם נפח חריג, אחריו קפיצה מהירה. המוכרים נגמרו, קונים גדולים קונים.',go:'כניסה בבדיקה שנייה (ST) שאינה יורדת מתחת לשפל. סטופ מתחת לשפל.',trap:'שיא מכירות אחד אינו תחתית. לפעמים יש עוד.'},
/* ---- תנודתיות ופערים ---- */
{n:'דחיסת תנודתיות (VCP)',cat:'vol',t:'cont',kind:'bull',p:'4,44 10,8 20,34 28,14 36,30 44,18 50,26 56,20 66,4',say:'VCP = Volatility Contraction Pattern: כל תיקון קטן מקודמו, והנפח מצטמצם. הצעקה השקטה לפני פריצה.',go:'פריצה מעל השיא האחרון עם נפח. סטופ מתחת לשפל האחרון.',trap:'אם התיקונים לא מצטמצמים, אין דחיסה.'},
{n:'סקוויז (NR7 וסקוויז בולינגר)',cat:'vol',t:'rng',kind:'neutral',bo:1,p:'4,30 12,10 20,40 28,16 36,34 44,22 52,30 58,26 64,28 70,6',say:'תנודתיות שנעלמת: נרות קטנים וצרים (NR7 = הנר הצר מבין 7). אחריה כמעט תמיד תנועה חדה בכיוון לא ידוע.',go:'כניסה רק אחרי פריצה בנר גדול. סטופ בצד הנגדי של הדחיסה.',trap:'פריצה ראשונה כוזבת ב-1/3 מהמקרים. סבלנות.'},
{n:'פער פריצה (Breakaway Gap)',cat:'vol',t:'cont',kind:'bull',p:'4,34 12,30 20,34 28,30 34,32 42,12',say:'פער למעלה אחרי דשדוש ארוך. מסמן ששחקן גדול נכנס בכוח.',go:'כניסה בנסיגה לקצה הפער (אם יש) או בפריצה עם נפח. סטופ מתחת לפער.',trap:'פער שנסגר מיד הוא סימן כשלון ולא פריצה.'},
{n:'מילוי פער (Gap Fill)',cat:'vol',t:'cont',kind:'bear',p:'4,40 12,38 20,10 28,6 36,12 44,10',say:'פער למעלה בלי הצדקה, והמחיר בקושי ממשיך. השוק נוטה לחזור "לסגור" את הפער.',go:'מוכרים כשהמחיר נכשל להתקדם. יעד: סגירת הפער. סטופ מעל השיא.',trap:'פער שנתמך בנפח וחדשות לא נסגר מהר.'},
{n:'פריצת טווח פתיחה (ORB)',cat:'vol',t:'rng',kind:'neutral',bo:1,p:'4,30 10,22 16,34 22,24 28,30 34,26 40,28 48,10',say:'ORB = Opening Range Breakout: הטווח של 15-60 הדקות הראשונות במושב. פריצה ממנו קובעת לעיתים את כיוון היום.',go:'כניסה בסגירה מחוץ לטווח. סטופ בצד הנגדי של הטווח.',trap:'פריצות ללא נפח או נגד הטרנד היומי נוטות להיכשל.'},
{n:'נר פנימי (Inside Bar) ופריצה',cat:'vol',t:'cont',kind:'bull',p:'4,44 14,12 20,20 26,16 30,17 36,6',say:'נר שכולו בתוך טווח הנר הקודם: השוק מתלבט ומתכווץ. פריצה בכיוון הטרנד נחשבת.',go:'כניסה בפריצה מעל השיא של נר האם. סטופ מתחת לנמוך של נר האם.',trap:'ללא טרנד ברור הנר הפנימי הוא סתם רעש.'},
{n:'טווח אחרי תנועה גדולה',cat:'vol',t:'rng',kind:'neutral',bo:1,p:'4,40 14,16 24,36 34,16 44,36 54,16 62,34 68,24 76,6',say:'אחרי תנועה גדולה, השוק מתיישב בטווח צר. בדוק את הטיים-פריים הגדול כדי לדעת את כיוון הפריצה.',go:'כניסה בפריצה עם אישור HTF. סטופ בצד הנגדי.',trap:'אל תנחש את כיוון הפריצה. תן לשוק להחליט.'}
];
/* סיווג התבניות הקיימות (16) */
const PCAT_OLD={'טריז עולה':['rev','bear'],'טריז יורד':['rev','bull'],'דגל דובי':['cont','bear'],'פנאנט (דגלון)':['cont','bull'],'כוס וידית':['cont','bull'],'שלוש פסגות':['rev','bear'],'ערוץ עולה':['cont','neutral'],'משולש מתרחב':['rev','neutral'],'תחתית כפולה':['rev','bull'],'פסגה כפולה':['rev','bear'],'ראש וכתפיים':['rev','bear'],'ראש וכתפיים הפוך':['rev','bull'],'משולש עולה':['cont','bull'],'משולש יורד':['cont','bear'],'דגל שורי':['cont','bull'],'טווח (דשדוש)':['rng','neutral']};
PATS.forEach(p=>{const c=PCAT_OLD[p.n];p.cat=p.cat||(c?(c[0]==='rng'?'vol':c[0]):'cont');p.t=p.t||(c?c[0]:'cont');if(c&&c[0]==='rng')p.bo=p.bo||1;});
PX.forEach(p=>PATS.push(p));
/* ===== מנוע התרחיש ===== */
const SC={mode:'ok',n:1,play:false,tm:0,B:null,build:null,tx:null};
function scRng(seed){let s=(seed|0)||1;return()=>{s=(Math.imul(s,1664525)+1013904223)|0;return((s>>>8)&0xffff)/0xffff;};}
function scHash(str){let h=7;for(let i=0;i<str.length;i++)h=(Math.imul(h,31)+str.charCodeAt(i))|0;return h;}
function scAfter(E,dir,D,T,mode,rnd,ref,vol){
  /* ref: מחיר סגירה אחרון. מחזיר נרות המשך. הצלחה: מגיע ליעד. כישלון: נשבר הסטופ */
  const out=[];let c=ref;const pts=mode==='ok'?[[0,0],[2,.28],[4,.12],[8,.66],[12,1.04]]:[[0,0],[2,.22],[3,-.05],[6,-.8],[8,-1.15],[10,-1.2]];
  const N=pts[pts.length-1][0];
  const tgt=i=>{let k=0;while(k<pts.length-2&&i>pts[k+1][0])k++;const a=pts[k],b=pts[k+1],u=(i-a[0])/(b[0]-a[0]);const f=a[1]+(b[1]-a[1])*Math.max(0,Math.min(1,u));return E+dir*f*(f>=0?T:D);};
  for(let i=1;i<=N;i++){const o=c;let cl=tgt(i)+(rnd()-.5)*vol*.8;if(mode==='ok'&&i<N){if(dir>0)cl=Math.max(cl,E-D*.3);else cl=Math.min(cl,E+D*.3);}if(i===N&&mode==='ok')cl=E+dir*T*1.03;
    const hi=Math.max(o,cl)+rnd()*vol*.7,lo=Math.min(o,cl)-rnd()*vol*.7;out.push([o,hi,lo,cl]);c=cl;}
  return out;
}
function scMark(B){
  /* אינדקס פגיעה: יעד או סטופ */
  B.hit=-1;B.res='';if(!B.dir)return;
  for(let i=B.ei+1;i<B.bars.length;i++){const b=B.bars[i];
    if(B.dir>0){if(b[2]<=B.sl){B.hit=i;B.res='sl';break;}if(b[1]>=B.tp){B.hit=i;B.res='tp';break;}}
    else{if(b[1]>=B.sl){B.hit=i;B.res='sl';break;}if(b[2]<=B.tp){B.hit=i;B.res='tp';break;}}}
}
function pcBuild(p,mode){
  const rnd=scRng(scHash(p.n)),pts=p.p.split(' ').map(s=>s.split(',').map(Number));
  const pr=y=>100+(25-y)*.8,P=pts.map(q=>[q[0],pr(q[1])]);
  const hi=Math.max(...P.map(q=>q[1])),lo=Math.min(...P.map(q=>q[1])),H=hi-lo||1,vol=H*.045+.05;
  const kind=p.kind,dir=kind==='bull'?1:kind==='bear'?-1:(p.bo||1);
  const F=36,L=8,bars=[];
  const x0=P[0][0],x1=P[P.length-1][0];
  const at=x=>{for(let k=0;k<P.length-1;k++)if(x<=P[k+1][0]+1e-9){const a=P[k],b=P[k+1],u=(x-a[0])/((b[0]-a[0])||1);return a[1]+(b[1]-a[1])*u;}return P[P.length-1][1];};
  /* הקשר */
  const ld=p.t==='rev'?(kind==='bull'?-1:kind==='bear'?1:0):(p.t==='cont'?0:0);
  const startP=P[0][1];
  const sP=ld===0?startP:(ld<0?startP+H*.5:startP-H*.5);
  let c=sP;
  for(let i=0;i<L;i++){const o=c;const f=(i+1)/L;let cl=sP+(startP-sP)*f+(rnd()-.5)*vol*1.6;if(i===L-1)cl=startP;bars.push([o,Math.max(o,cl)+rnd()*vol*.7,Math.min(o,cl)-rnd()*vol*.7,cl]);c=cl;}
  /* תבנית */
  for(let i=0;i<F;i++){const x=x0+(x1-x0)*((i+1)/F);const o=c;let cl=at(x)+(rnd()-.5)*vol*1.5;if(i===F-1)cl=P[P.length-1][1];bars.push([o,Math.max(o,cl)+rnd()*vol*.7,Math.min(o,cl)-rnd()*vol*.7,cl]);c=cl;}
  const ei=bars.length-1,E=c,D=(p.sh||.4)*H,T=(p.th||.8)*H;
  const ra=scRng(scHash(p.n)+(mode==='ok'?11:29));
  scAfter(E,dir,D,T,mode,ra,c,vol).forEach(b=>bars.push(b));
  const B={bars,L,ei,ent:ei,E,dir,sl:E-dir*D,tp:E+dir*T,D,T,F,mode,ph:[{a:0,b:L-1,k:'ctx'},{a:L,b:ei-1,k:'pat'},{a:ei,b:ei+2,k:'brk'},{a:ei+3,b:bars.length-1,k:'res'}]};
  scMark(B);return B;
}
function pcTexts(p){
  const rev=p.t==='rev',bull=p.kind==='bull';
  const ctx=rev?(bull?'הקשר: מגמת ירידה. המוכרים שולטים וכולם מצפים להמשך. כאן מתחילים לחפש סימני חולשה.':'הקשר: מגמת עלייה. הקונים שולטים וכולם מצפים להמשך. כאן מתחילים לחפש סימני עייפות.'):(p.t==='cont'?'הקשר: מגמה קיימת בכיוון התבנית. השוק לוקח נשימה לפני המשך.':'הקשר: שוק בלי כיוון ברור. התבנית אומרת מה קורה בפנים.');
  return {ctx,say:p.say,go:p.go,trap:p.trap};
}
/* ציור */
function scDraw(){
  const cv=$('scCv');if(!cv||!SC.B)return;const B=SC.B,n=Math.min(SC.n,B.bars.length),bars=B.bars,dpr=window.devicePixelRatio||1,W=cv.clientWidth||640,H=320;
  cv.width=W*dpr;cv.height=H*dpr;cv.style.height=H+'px';const g=cv.getContext('2d');if(!g)return;g.scale(dpr,dpr);g.fillStyle='#0d1219';g.fillRect(0,0,W,H);
  let hi=-1e9,lo=1e9;bars.forEach(b=>{hi=Math.max(hi,b[1]);lo=Math.min(lo,b[2]);});if(B.dir){hi=Math.max(hi,B.tp,B.sl);lo=Math.min(lo,B.tp,B.sl);}
  const pad=(hi-lo)*.1;hi+=pad;lo-=pad;const pw=W-64,cw=pw/bars.length,y=v=>H-8-(v-lo)/(hi-lo)*(H-34)-18,x=i=>i*cw+cw/2;
  g.strokeStyle='rgba(255,255,255,.04)';for(let k=1;k<5;k++){g.beginPath();g.moveTo(0,H*k/5);g.lineTo(pw,H*k/5);g.stroke();}
  const PHC={ctx:['rgba(140,152,169,.07)','#8c98a9','ההקשר'],pat:['rgba(91,141,239,.13)','#8fb2ff','התבנית נבנית'],brk:['rgba(255,196,64,.14)','#ffc440','כניסה'],res:['rgba(62,207,142,.07)','#9fe3c6','התוצאה']};
  B.ph.forEach(ph=>{if(ph.a>=n)return;const e=Math.min(ph.b,n-1);const key=ph.k==='res'?'res':ph.k;const c=PHC[key].slice();if(ph.k==='res'&&B.res==='sl')c[0]='rgba(240,97,109,.08)',c[1]='#f0a0a8';
    g.fillStyle=c[0];g.fillRect(ph.a*cw,0,(e-ph.a+1)*cw,H);g.fillStyle=c[1];g.font='600 11px system-ui,sans-serif';g.textAlign='center';const wpx=(e-ph.a+1)*cw;let lab=ph.k==='res'?(B.res==='sl'?'כישלון':'הצלחה'):c[2];if(wpx<62&&ph.k!=='brk')lab=ph.k==='pat'?'תבנית':ph.k==='ctx'?'':lab;if(wpx<34)lab='';g.fillText(lab,(ph.a+e+1)/2*cw,14);});
  if(B.dir&&n>B.ent){const ln=(v,c,l)=>{g.strokeStyle=c;g.setLineDash([5,4]);g.beginPath();g.moveTo(x(B.ei),y(v));g.lineTo(pw,y(v));g.stroke();g.setLineDash([]);g.fillStyle=c;g.textAlign='left';g.font='600 10.5px system-ui,sans-serif';g.fillText(l,pw+4,y(v)+4);};ln(B.E,'#e7ecf3','כניסה');ln(B.sl,'#f0616d','סטופ');ln(B.tp,'#3ecf8e','יעד');}
  for(let i=0;i<n;i++){const b=bars[i],xx=x(i),up=b[3]>=b[0],c=up?'#3ecf8e':'#f0616d';g.strokeStyle=g.fillStyle=c;g.beginPath();g.moveTo(xx,y(b[1]));g.lineTo(xx,y(b[2]));g.stroke();g.fillRect(xx-cw*.32,Math.min(y(b[0]),y(b[3])),cw*.64,Math.max(1.2,Math.abs(y(b[0])-y(b[3]))));}
  if(n>B.ent&&B.dir){const xx=x(B.ei),yy=y(B.E);g.fillStyle='#ffc440';g.beginPath();g.arc(xx,yy,4.5,0,7);g.fill();}
  if(B.hit>=0&&n>B.hit){const b=bars[B.hit],xx=x(B.hit),yy=y(B.res==='tp'?B.tp:B.sl);g.fillStyle=B.res==='tp'?'#3ecf8e':'#f0616d';g.beginPath();g.arc(xx,yy,6,0,7);g.fill();g.fillStyle='#0d1219';g.font='700 10px system-ui,sans-serif';g.textAlign='center';g.fillText(B.res==='tp'?'✓':'✗',xx,yy+3.5);}
  scCap();
  const sl=$('scSl');if(sl)sl.value=n;
}
function scCap(){
  const el=$('scCap');if(!el||!SC.B||!SC.tx)return;const B=SC.B,n=Math.min(SC.n,B.bars.length),i=n-1,t=SC.tx;let ttl,txt,cls='ac';
  if(i<B.L){ttl='1. הקשר';txt=t.ctx;}
  else if(i<B.ent){ttl='2. התבנית נבנית';txt=t.say;}
  else if(B.hit<0||i<B.hit){ttl='3. הכניסה';txt=t.go+(B.dir?' כאן נכנסים: הנקודה הצהובה.':'');cls='ac';}
  else if(B.res==='tp'){ttl='4. הצלחה';txt='המחיר הגיע ליעד. כך נראה תרחיש שעבד: רווח של '+(B.T/B.D).toFixed(1)+'R (R = גודל הסיכון שלקחת). זה לא מובטח: בתרחיש הכישלון רואים מה קורה אחרת.';cls='g';}
  else{ttl='4. כישלון';txt=t.trap+' הסטופ נפגע: הפסד של 1R. זה בדיוק הסיבה שתמיד נכנסים עם סטופ.';cls='r';}
  el.innerHTML=`<p><b class="${cls}">${ttl}</b></p><p>${esc(txt)}</p>`;
}
function scStep(){SC.tm=0;if(!SC.play||!$('scCv')||!SC.B){SC.play=false;return;}if(SC.n>=SC.B.bars.length){SC.play=false;scBtn();return;}SC.n++;scDraw();SC.tm=setTimeout(scStep,SC.n===SC.B.ent+1||SC.n===SC.B.L+1?650:(SC.n>SC.B.ent?420:230));}
function scBtn(){const b=$('scPlay');if(b)b.textContent=SC.play?'עצור':(SC.n>=(SC.B?SC.B.bars.length:0)?'הפעל שוב':'הפעל');}
function scToggle(){if(!SC.B)return;if(SC.n>=SC.B.bars.length)SC.n=1;SC.play=!SC.play;scBtn();clearTimeout(SC.tm);if(SC.play)SC.tm=setTimeout(scStep,200);}
function scRestart(){clearTimeout(SC.tm);SC.n=1;SC.play=true;scBtn();scDraw();SC.tm=setTimeout(scStep,300);}
function scSeek(v){SC.play=false;clearTimeout(SC.tm);SC.n=+v;scBtn();scDraw();}
function scMode(m){if(!SC.build)return;const keep=SC.B?SC.B.ent+1:1;SC.mode=m;SC.B=SC.build(m);SC.n=Math.min(keep,SC.B.bars.length);document.querySelectorAll&&['scOk','scFail'].forEach(id=>{const e=$(id);if(e)e.classList.toggle('active',(id==='scOk')===(m==='ok'));});const sl=$('scSl');if(sl)sl.max=SC.B.bars.length;clearTimeout(SC.tm);SC.play=true;scBtn();scDraw();SC.tm=setTimeout(scStep,500);}
function scGo(){requestAnimationFrame(()=>{const c=$('scCv');if(c&&c.scrollIntoView)c.scrollIntoView({behavior:'smooth',block:'center'});});}
function scUI(){return `<canvas id="scCv" style="width:100%;border-radius:10px;border:1px solid var(--border)"></canvas>
 <div class="tf-bar" style="margin:8px 0;align-items:center;flex-wrap:wrap"><button class="action-btn btn-accent" id="scPlay" onclick="scToggle()">הפעל</button><button class="action-btn" onclick="scRestart()">מההתחלה</button><button class="tf-btn ${SC.mode==='ok'?'active':''}" id="scOk" onclick="scMode('ok')">תרחיש הצלחה</button><button class="tf-btn ${SC.mode==='fail'?'active':''}" id="scFail" onclick="scMode('fail')">תרחיש כישלון</button><input type="range" id="scSl" min="1" max="60" value="1" style="flex:1;min-width:120px" oninput="scSeek(this.value)"></div>
 <div class="doc" id="scCap" style="min-height:64px"></div>`;}
function scMount(build,tx){clearTimeout(SC.tm);SC.build=build;SC.tx=tx;SC.mode='ok';SC.B=build('ok');SC.n=1;SC.play=true;requestAnimationFrame(()=>{const sl=$('scSl');if(sl)sl.max=SC.B.bars.length;scDraw();scBtn();SC.tm=setTimeout(scStep,600);});}
/* ===== טאב תבניות מחיר מחודש ===== */
AC.pcat=AC.pcat||'all';
AC.pkind=AC.pkind||'all';
function acPats(){
  const L=PATS.map((p,i)=>[p,i]).filter(([p])=>(AC.pcat==='all'||p.cat===AC.pcat)&&(AC.pkind==='all'||p.kind===AC.pkind));
  if(AC.pat!=null&&!L.find(([,i])=>i===AC.pat))AC.pat=null;
  const cats=Object.keys(PCAT).map(k=>`<button class="tf-btn ${AC.pcat===k?'active':''}" onclick="AC.pcat='${k}';acPats()">${PCAT[k]}</button>`).join('');
  const kinds=[['all','הכל'],['bull','שוריות'],['bear','דוביות'],['neutral','ניטרליות']].map(([k,l])=>`<button class="tf-btn ${AC.pkind===k?'active':''}" onclick="AC.pkind='${k}';acPats()">${l}</button>`).join('');
  const p=AC.pat!=null?PATS[AC.pat]:null;
  $('acBody').innerHTML=`<div class="card"><h3>תבניות מחיר (${PATS.length})</h3><p class="muted small" style="margin:4px 0 8px">תבנית היא צורה שנוצרת מכמה נרות ומספרת איפה הקונים והמוכרים נלחמו. לחץ על תבנית כדי לראות תרחיש מונפש: איך היא נבנית, איפה נכנסים, ומה קורה כשהיא מצליחה וכשהיא נכשלת. הגרפים הם דוגמאות סכמטיות ולא נתוני שוק. אף תבנית לא עובדת תמיד.</p><div class="tf-bar" style="margin-bottom:6px">${cats}</div><div class="tf-bar" style="margin-bottom:10px">${kinds}</div>
  <div class="grid-auto">${L.map(([q,i])=>`<div class="g-box click ${AC.pat===i?'sel':''}" onclick="AC.pat=AC.pat===${i}?null:${i};acPats();scGo()"><div style="text-align:center">${patSVG(q.p,q.kind)}</div><div style="text-align:center"><b>${q.n}</b></div></div>`).join('')||'<span class="muted">אין תבניות לסינון.</span>'}</div></div>
  ${p?`<div class="card" style="border-color:var(--accent)"><div class="card-header"><h3>${p.n}</h3><div><span class="badge ${p.kind==='bull'?'b-w':p.kind==='bear'?'b-hi':'b-md'}">${p.kind==='bull'?'שורית':p.kind==='bear'?'דובית':'ניטרלית'}</span> <span class="badge b-pu">${PCAT[p.cat]||''}</span></div></div>${scUI()}
  <div class="doc" style="margin-top:12px"><p><b class="ac">מה זה אומר:</b> ${esc(p.say)}</p><p><b class="g">איך סוחרים:</b> ${esc(p.go)}</p><p><b class="r">מלכודת:</b> ${esc(p.trap)}</p><p><b>כלל ברזל:</b> תבנית היא רק תנאי אחד. מוסיפים רמה, מגמה בטיים-פריים גבוה ונר אישור.</p></div></div>`:''}`;
  if(p)scMount(m=>pcBuild(p,m),pcTexts(p));else{clearTimeout(SC.tm);SC.play=false;}
}
/* ===== נרות: תרחיש הצלחה וכישלון ===== */
function plScen(p,mode){
  const B0=plBuild(p),n0=B0.N+p.bars.length,bars=B0.bars.slice(0,n0).map(b=>b.slice());
  const dir=p.kind==='bull'?1:p.kind==='bear'?-1:0;const last=p.bars[p.bars.length-1][3];
  const pl=Math.min(...p.bars.map(b=>b[2])),ph=Math.max(...p.bars.map(b=>b[1])),risk=Math.max(1.3,dir>0?last-pl+.3:dir<0?ph+.3-last:1);
  const rnd=scRng(scHash(p.n)+(mode==='ok'?5:17));const ei=n0-1;
  const aft=dir?scAfter(last,dir,risk,2*risk,mode,rnd,last,.55):(()=>{const o=[];let c=last;for(let i=0;i<8;i++){const x=c;c=x+(rnd()-.5)*.8;o.push([x,Math.max(x,c)+.2,Math.min(x,c)-.2,c]);}return o;})();
  aft.forEach(b=>bars.push(b));
  const B={bars,L:B0.N-3,ei:ei-3,ent:ei-3+1,E:last,dir,sl:last-dir*risk,tp:last+dir*2*risk,D:risk,T:2*risk,mode,ph:[{a:0,b:B0.N-4,k:'ctx'},{a:B0.N-3,b:ei-3,k:'pat'},{a:ei-2,b:ei-1,k:'brk'},{a:ei,b:bars.length-4,k:'res'}]};bars.splice(0,3);
  scMark(B);return B;
}
function plTexts(p){const down=p.ctx==='down',up=p.ctx==='up';return {ctx:down?'הקשר: מגמת ירידה. נרות אדומים ושפלים נמוכים יותר. בדיוק הסיטואציה שבה התבנית הזו מופיעה.':up?'הקשר: מגמת עלייה. נרות ירוקים ושיאים גבוהים יותר. בדיוק הסיטואציה שבה התבנית הזו מופיעה.':'הקשר: שוק בדשדוש. התבנית אומרת מה קורה בתוך הטווח.',say:p.say,go:p.go,trap:p.trap};}
function acPlib(){const L=PL.filter(p=>(PLS.f==='all'||p.kind===PLS.f)&&(!PLS.g||p.g===PLS.g));if(PLS.i>=L.length)PLS.i=0;const p=L[PLS.i];
 const fb=[['all','הכל'],['bull','שוריות'],['bear','דוביות'],['neutral','ניטרליות']].map(([k,l])=>`<button class="tf-btn ${PLS.f===k?'active':''}" onclick="PLS.f='${k}';PLS.i=0;acPlib()">${l}</button>`).join(''),gb=[[0,'כל הגדלים'],[1,'נר אחד'],[2,'שני נרות'],[3,'שלושה'],[5,'חמישה']].map(([k,l])=>`<button class="tf-btn ${PLS.g===k?'active':''}" onclick="PLS.g=${k};PLS.i=0;acPlib()">${l}</button>`).join('');
 const ctxT={down:'אחרי מגמת ירידה',up:'אחרי מגמת עלייה',range:'בתוך דשדוש'}[p?p.ctx:'range'];
 $('acBody').innerHTML=`<div class="card"><h3>ספריית תבניות נרות (${PL.length})</h3><p class="muted small" style="margin:4px 0 8px">לחץ על תבנית כדי לראות תרחיש מונפש: ההקשר, הנר שנוצר, הכניסה, ומה קורה כשהיא עובדת וכשהיא נכשלת. הגרף סכמטי ולא נתוני שוק. חוקרים כמו Bulkowski בדקו תבניות נרות על מיליוני נרות, והתוצאות תלויות מאוד בהקשר ולא בצורה לבדה.</p><div class="tf-bar" style="margin-bottom:6px">${fb}</div><div class="tf-bar" style="margin-bottom:10px">${gb}</div>
 <div class="plgrid">${L.map((q,i)=>`<button class="pl-item ${i===PLS.i?'sel':''}" onclick="PLS.i=${i};acPlib();scGo()"><span class="pl-dot ${q.kind}"></span>${q.n}</button>`).join('')||'<span class="muted">אין תבניות לסינון.</span>'}</div></div>
 ${p?`<div class="card" style="border-color:var(--accent)"><div class="card-header"><h3>${p.n}</h3><div><span class="badge ${p.kind==='bull'?'b-w':p.kind==='bear'?'b-hi':'b-md'}">${p.kind==='bull'?'שורית':p.kind==='bear'?'דובית':'ניטרלית'}</span> <span class="badge b-pu">${PLG[p.g]}</span> <span class="badge b-lo">${ctxT}</span></div></div>${scUI()}
 <div class="doc" style="margin-top:12px"><p><b class="ac">מה רואים:</b> ${esc(p.say)}</p><p><b class="g">איך סוחרים:</b> ${esc(p.go)}</p><p><b class="r">מתי נכשלת:</b> ${esc(p.trap)}</p><p><b>כלל ברזל:</b> תבנית היא רק אחד מהתנאים. מוסיפים רמה (תמיכה/התנגדות/אורדר בלוק), מגמה בטיים-פריים גבוה, ונר אישור. בלי זה היא רעש.</p></div>
 <div style="display:flex;gap:8px;margin-top:10px"><button class="action-btn" onclick="PLS.i=(PLS.i+${L.length}-1)%${L.length};acPlib()">הקודמת</button><button class="action-btn btn-accent" onclick="PLS.i=(PLS.i+1)%${L.length};acPlib()">הבאה</button></div></div>`:''}`;
 if(p)scMount(m=>plScen(p,m),plTexts(p));else{clearTimeout(SC.tm);SC.play=false;}}
