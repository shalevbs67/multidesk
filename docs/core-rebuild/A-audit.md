# שלב A: ביקורת, baseline ומיפוי

ענף: `rebuild/core-intelligence`, נפתח מ-`origin/main` בקומיט `4fe4348`.
נקודת שחזור: התגית `pre-core-rebuild` מצביעה על אותו קומיט. חזרה מלאה: `git checkout main`, או `git reset --hard pre-core-rebuild` בענף.

## Baseline לפני שינוי

| פקודה | תוצאה |
|---|---|
| `npm ci` | הותקן: acorn, eslint-scope, playwright 1.63.0. 0 פגיעויות. Chromium מותקן מראש ב-`/opt/pw-browsers` ותואם לגרסה |
| `npm run test:static` | 10/10 עברו |
| `npm test` | 52/52 עברו, 5:45 דקות. רוב הזמן הולך על `tests/world.test.js`, המתחם הישן |

הערה: בסשנים קודמים `node_modules` היה חסר ו-acorn נטען מתיקייה צדדית. עכשיו `npm ci` רץ כרגיל.

## גרף ה-imports של המתחם הישן

`world/index.html` טוען מודול אחד, `js/main.js`, ומשם 50 קבצים. הסורק מכסה גם imports בלי `from`, כמו `import './panels.js'`.
קבצים שלא נטענים מ-main.js ומשמשים רק את דף התצוגה `preview.html`, כלומר העיר, המגדל והקומות:
`js/preview.js`, `js/architecture/district.js`, `js/architecture/floor0.js`, `js/characters/people.js`,
`js/navigation/camera.js`, `js/navigation/floors.js`, `vendor/GLTFLoader.js`, `vendor/SkeletonUtils.js`, `assets/models/*.glb` (5.7MB).

## מיפוי קבצים: שימור, מיזוג, הוצאה משימוש

| קבצים | החלטה | נימוק ותלויות |
|---|---|---|
| `vendor/three.bundle.js`, `vendor/BufferGeometryUtils.js` | שימור, משותף | הליבה החדשה משתמשת בהם. לא נערכים |
| `js/architecture/kit.js`, `furniture.js`, `trees.js`, `js/rendering/palette.js` | שימור, שימוש חוזר | תלויים רק ב-three ובפלטה, לא בעיר. מקור לרהיטים ולחומרים |
| `js/rendering/renderer.js` (`makeSky`) | שימור, שימוש חוזר | תלוי רק בפלטה |
| `js/classic.js` | שימור, שימוש חוזר בקריאה בלבד | בלי imports. קורא את `multiDeskV31` ואת הגיבויים, לא כותב |
| `js/ta.js` | שימור כספריית עזר | מנוע ניתוח טהור. RSI, EMA, ATR ודומיהם הם פונקציות משותפות, לא סוכנים מצביעים |
| `js/research.js` | מיזוג לליבה | הרעיון של בדיקת כלל בלי הצצה לעתיד וחלוקה בזמן נכנס ל-`core/research`. החישוב נכתב מחדש על snapshots |
| `js/fkb.js` (`mdw.fkb`) | מיזוג נתונים | הליבה קוראת את מאגר הידע הקיים ולא מוחקת אותו |
| `js/diag.js` | הוצאה משימוש בליבה | תלוי ב-agents, mind ו-learn, המנוע הישן. האבחון החדש קורא רק את הקלאסית ומחשב מחדש בקריאה בלבד |
| `js/main.js` וכל 50 הקבצים שהוא טוען | legacy | עוברים לנתיב נפרד, `world/legacy.html`, שלא נטען כברירת מחדל ולא רץ במקביל לחדש |
| `preview.html`, `css/preview.css`, `js/preview.js`, district, floor0, characters, navigation, GLTFLoader, SkeletonUtils, `assets/` | הוצאה מהסביבה הפעילה, נמחקים מהעץ | העיר, המגדל, הקומות והמעלית. לא בשימוש במתחם הישן. נשמרים בהיסטוריית git ובתגית |
| `js/architecture/tower.js`, `upper.js`, `js/agents/floors.js` | legacy בלבד | `upper.js` מספק `carpet` ו-`bookshelf` למתחם הישן. לא בשימוש בליבה |
| `js/signals/quality-gate.js`, כל קוד הקלאסית | לא נוגעים | שערי ההגנה הפעילים. הבדיקות מוודאות שה-SHA-256 לא השתנה |

## נתוני משתמש וגיבוי

מפתחות localStorage של המתחם שנמצאו בקוד:
mdw.feed, mdw.rounds, mdw.notify, mdw.council, mdw.alerts, mdw.voice, mdw.trades, mdw.tour, mdw.sound, mdw.seenHelp, mdw.q,
mdw.preds, mdw.lessons, mdw.hist, mdw.fold, mdw.focus, mdw.specs, mdw.research, mdw.notes, mdw.notes.archive, mdw.meetings,
mdw.learned, mdw.fkb, mdw.fkb.versions, mdw.fkb.archive, mdw.convH, mdw.convD, mdw.chat, mdw.audit.
מסדי IndexedDB של המתחם: `mdw-world` (תמונות לוח המודעות), `mdw-store` (ארכיונים). מסד חדש של הליבה: `mdc-core`.

`world/core/storage/backup.js` מייצא גיבוי גרסאי (`multidesk-backup/1`) שכולל:
- כל מפתחות `mdw.*` ו-`mdc.*`;
- עותק קריאה של מפתחות `multiDesk*` של הקלאסית;
- את שלושת מסדי המתחם, אם הם קיימים, עם סכמת המאגרים, האינדקסים והספירות.

מה הגיבוי לא כולל:
- **IndexedDB של הקלאסית:** אסור לפתוח אותו, ופתיחה יוצרת מסד. הגיבוי מציין את זה בשדה `notIncluded`.
- **דפדפן בלי `indexedDB.databases`:** הגיבוי לא פותח מסדים ומוסיף אזהרה במקום לטעון שגיבה.

השחזור כותב רק מפתחות ומסדים של המתחם, לא דורס ערך שונה בלי `overwrite`, ומדווח על התנגשויות.
אף מפתח `mdw.*` ושום נתון של הקלאסית לא נמחק במעבר.

## מה הליבה מחליפה

המתחם הישן:
- 13 חדרים ו-76 "סוכנים" עם שמות ודיאלוגים שנוצרים מתבניות;
- משרד מייסד נפרד, מפה, סיורים ותנועה אוטומטית;
- קריאה לרוב העדשות "סוכנים מצביעים", גם כשהן רק אינדיקטור אחד.

הליבה: אולם מחקר אחד, עד 12 תפקידים שנבחנים במחקר ablation, יומן append-only אחד כמקור אמת, ומחשב מייסד בקצה השולחן.
