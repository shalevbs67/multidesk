"""Writes docs/ASSET_MANIFEST.md from the files in public/assets, so sizes and counts are never typed by hand."""
import glob,json,os,struct
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..');A=os.path.join(R,'public','assets')
SRC=dict(horse='beasts.py',stag='beasts.py',wolf='beasts.py',rabbit='beasts.py',otter='beasts.py',beaver='beasts.py',giant='beasts.py',bird='birds.py',life='life.py',settle='settle.py',frontier='frontier.py',ship='frontier.py',aetherion='dragon.py',aquaris='dragon.py',gear='gear.py',extras='extras.py',realm='extras.py',fox='fox.py',trinkets='fox.py',village='props.py',landmarks='props.py',nature='props.py',trees='props.py',ground='props.py')
def glb(p):
    b=open(p,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);acc=j['accessors'];t=sum(acc[q['indices']]['count']//3 for m in j['meshes'] for q in m['primitives'] if 'indices' in q);return t,len(j['meshes']),len(j['skins'][0]['joints']) if j.get('skins') else 0
O=["# מצאי הנכסים","","נוצר אוטומטית: `python3 tools/assets/manifest.py`. לא לערוך ידנית.","","**מקור ורישיון:** כל הנכסים נוצרו בקוד של הפרויקט (`tools/assets/`). אין מודל, טקסטורה או צליל של צד שלישי. הגופנים (Cinzel, Heebo, Suez One) מגיעים מחבילות fontsource ברישיון SIL Open Font License 1.1.","","**אנימציה:** התנועה מחושבת בקוד בזמן אמת על עצמות אמיתיות, ולכן אין קליפים בתוך הקבצים.","","**אישור אמנותי:** ממתין לאישור המשתמש לכל הנכסים.","","## מודלים","","| קובץ | גודל (KB) | משולשים | רשתות | עצמות | נוצר על ידי |","|---|---:|---:|---:|---:|---|"]
T=0
for p in sorted(glob.glob(A+'/*.glb')):
    n=os.path.basename(p)[:-4];t,m,b=glb(p);T+=t;O.append(f"| {n}.glb | {os.path.getsize(p)//1024} | {t:,} | {m} | {b or 'אין'} | `{SRC.get(n,'humanoid.py')}` |")
O+=["",f"סך הכול {T:,} משולשים בקבצים, לפני שכפול מופעים בעולם.","","## תמונות","","| קובץ | גודל (KB) | רזולוציה | שימוש |","|---|---:|---|---|"]
U={'aetherion':'דיוקן בחלון היצור, צולם מתוך המשחק','world-map':'מפת העולם, בלי טקסט בתוך התמונה'}
for p in sorted(glob.glob(A+'/*.webp')+glob.glob(A+'/tex/*.webp')+glob.glob(os.path.join(R,'public/icons/*.png'))):
    n=os.path.splitext(os.path.basename(p))[0];i=Image.open(p);O.append(f"| {os.path.relpath(p,os.path.join(R,'public'))} | {os.path.getsize(p)//1024} | {i.width}×{i.height} | {U.get(n,'סמל האפליקציה' if 'icon' in n else 'טקסטורה')} |")
O+=["","## פערים ידועים","","- אין גרסאות LOD נפרדות לדמויות ולמבנים. העצים, העשב והעלים מדוללים לפי מרחק ואיכות.","- הטקסטורות ב-WebP ולא ב-KTX2: אין בסביבה מקודד KTX2. ההשפעה היא על זיכרון ה-GPU, לא על המראה.","- אין קובצי שמע: כל הצלילים מסונתזים בדפדפן.",""]
open(os.path.join(R,'docs','ASSET_MANIFEST.md'),'w').write('\n'.join(O));print('manifest',T)
