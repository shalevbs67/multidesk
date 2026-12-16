// מסכים כטקסטורות canvas: 8 המסכים התלויים, מסכי העמדות ומסכי מחשב המייסד.
// ציור רק כשהמצב משתנה (לא בכל פריים). רזולוציה לפי איכות. שחרור מלא ב-dispose.
import * as THREE from '../../vendor/three.bundle.js';
import { drawScreen, txt } from '../ui/draw.js';

const RES = { low: 640, medium: 896, hd: 1152 };

export function createScreens(hall, quality = 'medium') {
  const items = [];
  const mk = (mesh, w, h, paint) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const old = mesh.material; mesh.material = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }); old.dispose();
    items.push({ c, x: c.getContext('2d'), tex, mesh, paint, w, h });
  };
  const W = RES[quality] || RES.medium, H = Math.round(W * 1.35 / 2.4);
  // ציור בגודל לוגי קבוע 1024×576, כך שהטקסט זהה בכל איכות
  for (const s of hall.hung) mk(s.face, W, H, (x, S) => { x.save(); x.scale(W / 1024, H / 576); drawScreen(s.id, x, 1024, 576, S); x.restore(); });
  hall.stationScreens.forEach((m, i) => mk(m, 256, 146, (x, S) => station(x, 256, 146, i, S)));
  hall.founderScreens.forEach((m, i) => mk(m, 384, 170, (x, S) => founder(x, 384, 170, i, S)));
  function update(S) { for (const it of items) { it.paint(it.x, S); it.tex.needsUpdate = true; } }
  function dispose() { for (const it of items) { it.tex.dispose(); it.mesh.material.dispose(); it.c.width = it.c.height = 0; } items.length = 0; }
  return { update, dispose, count: () => items.length };
}

// מסך עמדה: שם התפקיד שמוצב בעמדה, או "עמדה פנויה". בלי נתון מומצא
function station(x, w, h, i, S) {
  const r = S.stations?.[i];
  x.fillStyle = r ? '#16242f' : '#1a232b'; x.fillRect(0, 0, w, h);
  txt(x, r ? r.name : 'עמדה פנויה', w - 10, 44, { size: 22, weight: 700, color: r ? '#e8eef3' : '#6f8291', max: w - 20 });
  txt(x, r ? r.kind : `עמדה ${i + 1}`, w - 10, 80, { size: 16, color: '#93a6b5', max: w - 20 });
  if (r?.line) txt(x, r.line, w - 10, 116, { size: 15, color: '#5fb3b8', max: w - 20 });
}
// מסכי המייסד: מרכז סקירה ושני מסכים צדדיים
function founder(x, w, h, i, S) {
  x.fillStyle = '#16242f'; x.fillRect(0, 0, w, h);
  if (i === 0) { txt(x, 'מחשב המייסד', w - 14, 46, { size: 28, weight: 700 }); txt(x, 'לחיצה פותחת את מרכז המחקר', w - 14, 84, { size: 18, color: '#93a6b5' }); txt(x, `מקורות תקינים: ${S.sourcesOk ?? 'אין נתון'}`, w - 14, 122, { size: 18, color: '#5fb3b8' }); }
  else if (i === 1) { txt(x, 'דוח נוכחי', w - 14, 46, { size: 22, weight: 700 }); txt(x, S.report ? S.report.id.slice(0, 14) : 'אין דוח', w - 14, 84, { size: 17, color: '#93a6b5' }); }
  else { txt(x, 'יומן', w - 14, 46, { size: 22, weight: 700 }); txt(x, `${S.journalCount ?? 0} רשומות`, w - 14, 84, { size: 17, color: '#93a6b5' }); }
}
