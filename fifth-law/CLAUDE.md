# החוק החמישי: כללי עבודה

משחק הרפתקאות תלת־ממדי בדפדפן, בעברית. התיקייה `fifth-law/` עצמאית: שאר המאגר הוא אתר מסחר נפרד, ואין לגעת בו מכאן.

## כללים שלא משנים בלי אישור המשתמש

1. איכות האנימציה קודמת לכול. מאשרים תנועה רק אחרי שראו אותה מרונדרת.
2. שבע התמונות ב-`references/approved-concept-art/` הן היעד החזותי. הדמויות נראות כמו בהן.
3. כל טקסט שהשחקן רואה נמצא ב-`src/localization/he.ts`, בעברית תקינה. אין טקסט בתוך תמונות.
4. אין מוזיקת רקע, אין מד עייפות ליצורים, אין הכלאה, אין קסם אפל, אין יישובים נסתרים.
5. השחקן הוא המייסד והסמכות העליונה. מנהל העיירה כפוף לו.
6. החוק החמישי עצמו לא הוכרע. לא ממציאים לו תשובה.
7. אין שירות בתשלום. אין נכס של צד שלישי בלי רישיון רשום ב-`docs/ASSET_MANIFEST.md`.
8. לא מציגים מערכת חלקית כגמורה, ולא רושמים מדידה שלא בוצעה.

## פקודות

```
npm install
npm run dev          # http://localhost:5199
npm test             # בדיקת טיפוסים ובדיקות יחידה
npm run test:e2e     # המשחק האמיתי בדפדפן. לפני כן: npm run build:pages
npm run build        # dist/, גרסה עצמאית
npm run build:pages  # play/, הגרסה שנשמרת במאגר ל-GitHub Pages
npm run assets       # בנייה מחדש של כל הנכסים (Python, ראו tools/assets/requirements.txt)
```

לפני commit: `npm test`, `npm run build:pages`, `npm run test:e2e`, וגם `npm test` בשורש המאגר.
אחרי שינוי בנכסים: `python3 tools/assets/manifest.py`.

## לאן פונים

| נושא | מסמך |
|---|---|
| מה המשחק | `docs/GAME_DESIGN.md`, `docs/ROADMAP.md` |
| מראה ותנועה | `docs/ART_DIRECTION.md`, `docs/ANIMATION.md` |
| תוכן | `docs/WORLD.md`, `docs/CHARACTERS.md`, `docs/CREATURES.md`, `docs/MAGIC.md`, `docs/QUESTS.md` |
| שלבים הבאים | `docs/HOUSING.md`, `docs/SETTLEMENTS.md`, `docs/ECONOMY.md` |
| טכני | `docs/ARCHITECTURE.md`, `docs/PERFORMANCE.md`, `docs/TESTING.md`, `docs/HEBREW_UI.md` |
| היסטוריה והחלטות | `docs/DEVELOPMENT_LOG.md`, `docs/DECISIONS.md`, `docs/SPEC_REVIEW.md`, `docs/SPEC_V1_ORIGINAL.md` (לא לערוך) |

## מוסכמות קוד

- מטר אחד הוא יחידה אחת. הציר Y כלפי מעלה, צפון הוא ‎+Z, מזרח הוא ‎−X. מודלים פונים אל ‎+Z.
- צבעי קודקוד נשמרים כשורש הצבע הליניארי. פירוט ב-`docs/ARCHITECTURE.md`.
- לוגיקה טהורה (משימות, שמירות, פריסת עולם) לא מכירה את הרינדור, ולכן נבדקת בלי דפדפן.
- אין טקסט עברי בקוד מחוץ למילון. בדיקה אוטומטית אוכפת את זה.
