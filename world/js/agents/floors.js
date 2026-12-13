// מבנה הסוכנים לפי קומות (מפרט, סעיף הסוכנים): 53 סוכנים ב-7 קומות. מזהים קיימים לא משתנים.
// 28 סוכנים ממוזגים לסוכן שנשאר או לשירות, וההיסטוריה שלהם עוברת לבעלים החדש בלי מחיקה (המיגרציה עצמה בשלב 2).
// יואב (anchor) ממוזג לאיתי (news), באישור המשתמש.
export const FLOORS = [
  { n: 0, key: 'exchange', name: 'אולם המסחר', en: 'Exchange Hall', dept: 'ניתוח שוק', agents: ['scanner', 'smc', 'mom', 'vol', 'fib', 'regime', 'mtf', 'scen', 'stat', 'devil'] },
  { n: 1, key: 'intel', name: 'מודיעין שוק', en: 'Market Intelligence', dept: 'חדשות, מאקרו ולוח אירועים', agents: ['news', 'macro', 'sess', 'cal', 'senti', 'heads'] },
  { n: 2, key: 'risk', name: 'תיקים וסיכונים', en: 'Portfolio & Risk', dept: 'סיכון, גודל פוזיציה וניהול עסקאות', agents: ['risk', 'volr', 'tail', 'cost', 'corr2', 'cap', 'tmgr', 'pfdiv', 'stress'] },
  { n: 3, key: 'academy', name: 'האקדמיה', en: 'Academy', dept: 'לימוד שיטתי של ניתוח שוק', agents: ['t_ind', 't_struct', 't_risk', 't_quiz'] },
  { n: 4, key: 'quant', name: 'מחקר כמותי', en: 'Quant Research', dept: 'בדיקות עבר, אבולוציה ושחזור ניסויים', agents: ['tm', 'quant', 'analog', 'replay', 'wf', 'dd', 'evo', 'judge', 'overfit', 'replic'] },
  { n: 5, key: 'memory', name: 'זיכרון וביצועים', en: 'Intelligence & Performance', dept: 'ארכיון, לקחים, דיוק ובקרת איכות', agents: ['arch', 'lessons', 'mist', 'confirm', 'journal', 'accu', 'wts', 'bias', 'calib', 'edit', 'health'] },
  { n: 6, key: 'council', name: 'המועצה', en: 'Executive Council', dept: 'החלטות על בסיס ראיות', agents: ['chair', 'super', 'auditor'] },
];

// סוכנים חדשים: [id, שם, מין, תפקיד, תיאור]
export const NEW_AGENTS = [
  ['pfdiv', 'אורנה', 'f', 'פיזור תיק', 'בודקת חשיפה כוללת ומתאמים בין הפוזיציות, כדי ששתי עסקאות לא יהיו בפועל אותו הימור.'],
  ['stress', 'בועז', 'm', 'מבחני לחץ', 'מריץ תרחישי קיצון על התיק: פער פתיחה, קפיצת תנודתיות, ניתוק מקור נתונים.'],
  ['replic', 'מעיין', 'f', 'שחזור ניסויים', 'מריצה מחדש כל ממצא עם אותה גרסת נתונים, אותו זרע ואותם פרמטרים. ממצא שלא משתחזר לא מתקבל.'],
  ['health', 'עמרי', 'm', 'בריאות מערכת', 'עוקב אחרי מקורות הנתונים, זמני עדכון, שגיאות ואחסון. מדווח מה חי, מה היסטורי ומה בלי מקור.'],
  ['auditor', 'נורית', 'f', 'מבקרת מועצה עצמאית', 'בודקת שכל החלטה נשענת על ראיות עצמאיות ומתעדת התנגדויות. לא מצביעה.'],
];

// מיזוג: מזהה ישן → בעלים חדש. העדשה של הסוכן הישן עוברת לבעלים
export const MERGED = {
  entry: 'smc', exit: 'tmgr', corr: 'corr2', sig: 'scanner', trig: 'mtf', qual: 'confirm', pat: 'smc', season: 'analog', size: 'cap', evr: 'tail',
  stopg: 'tmgr', trail: 'tmgr', evg: 'cal', part: 'tmgr', mut: 'evo', cross: 'evo', rank: 'judge', hist: 'arch', t_candle: 't_ind', t_dict: 't_quiz',
  rep: 'accu', streak: 'calib', league: 'accu', chal: 'devil', pub: 'journal', ref: 'super', crowd: 'senti', anchor: 'news',
};
export const ownerOf = id => MERGED[id] || id;
export const floorOf = id => { const o = ownerOf(id); const f = FLOORS.find(f => f.agents.includes(o)); return f ? f.n : -1; };
