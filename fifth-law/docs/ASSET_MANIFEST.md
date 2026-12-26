# מצאי הנכסים

נוצר אוטומטית: `python3 tools/assets/manifest.py`. לא לערוך ידנית.

**מקור ורישיון:** כל הנכסים נוצרו בקוד של הפרויקט (`tools/assets/`). אין מודל, טקסטורה או צליל של צד שלישי. הגופנים (Cinzel, Heebo, Suez One) מגיעים מחבילות fontsource ברישיון SIL Open Font License 1.1.

**אנימציה:** התנועה מחושבת בקוד בזמן אמת על עצמות אמיתיות, ולכן אין קליפים בתוך הקבצים.

**אישור אמנותי:** ממתין לאישור המשתמש לכל הנכסים.

## מודלים

| קובץ | גודל (KB) | משולשים | רשתות | עצמות | נוצר על ידי |
|---|---:|---:|---:|---:|---|
| aetherion.glb | 3719 | 96,241 | 2 | 53 | `dragon.py` |
| engineer.glb | 1736 | 69,599 | 2 | 26 | `humanoid.py` |
| fox.glb | 1191 | 47,871 | 2 | 13 | `fox.py` |
| ground.glb | 114 | 3,722 | 10 | אין | `props.py` |
| hero.glb | 3049 | 123,433 | 2 | 26 | `humanoid.py` |
| landmarks.glb | 1825 | 78,714 | 5 | אין | `props.py` |
| manager.glb | 2273 | 91,146 | 2 | 26 | `humanoid.py` |
| merchant.glb | 1952 | 78,798 | 2 | 26 | `humanoid.py` |
| nature.glb | 569 | 26,453 | 15 | אין | `props.py` |
| researcher.glb | 2208 | 88,327 | 2 | 26 | `humanoid.py` |
| tailor.glb | 1670 | 66,761 | 2 | 26 | `humanoid.py` |
| tamer.glb | 2297 | 91,641 | 2 | 26 | `humanoid.py` |
| trees.glb | 732 | 24,850 | 23 | אין | `props.py` |
| trinkets.glb | 41 | 1,806 | 2 | אין | `fox.py` |
| village.glb | 6019 | 196,824 | 22 | אין | `props.py` |
| villager_a.glb | 1360 | 55,228 | 2 | 26 | `humanoid.py` |
| villager_b.glb | 1769 | 70,987 | 2 | 26 | `humanoid.py` |

סך הכול 1,212,401 משולשים בקבצים, לפני שכפול מופעים בעולם.

## תמונות

| קובץ | גודל (KB) | רזולוציה | שימוש |
|---|---:|---|---|
| assets/aetherion.webp | 151 | 960×720 | דיוקן בחלון היצור, צולם מתוך המשחק |
| assets/tex/clouds.webp | 58 | 1024×1024 | טקסטורה |
| assets/tex/detail.webp | 34 | 512×512 | טקסטורה |
| assets/tex/grass.webp | 57 | 512×512 | טקסטורה |
| assets/tex/leaves.webp | 98 | 1024×1024 | טקסטורה |
| assets/tex/noise.webp | 11 | 256×256 | טקסטורה |
| assets/tex/path.webp | 29 | 512×512 | טקסטורה |
| assets/tex/rock.webp | 39 | 512×512 | טקסטורה |
| assets/tex/soil.webp | 36 | 512×512 | טקסטורה |
| assets/tex/sprites.webp | 16 | 512×256 | טקסטורה |
| assets/world-map.webp | 364 | 1600×950 | מפת העולם, בלי טקסט בתוך התמונה |
| icons/icon-192.png | 60 | 192×192 | סמל האפליקציה |
| icons/icon-512-maskable.png | 189 | 512×512 | סמל האפליקציה |
| icons/icon-512.png | 286 | 512×512 | סמל האפליקציה |

## פערים ידועים

- אין גרסאות LOD נפרדות לדמויות ולמבנים. העצים, העשב והעלים מדוללים לפי מרחק ואיכות.
- הטקסטורות ב-WebP ולא ב-KTX2: אין בסביבה מקודד KTX2. ההשפעה היא על זיכרון ה-GPU, לא על המראה.
- אין קובצי שמע: כל הצלילים מסונתזים בדפדפן.
