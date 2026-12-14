// מתחם פתוח: הקירות בין המחלקות הוסרו, אז מסך שהיה תלוי על קיר צריך תמיכה משלו.
// כל מסך שנמצא על קו של קיר שהוסר מקבל מעמד רצפה עצמאי: לוח גב כהה, שתי רגליים ובסיס.
// מסך גבוה מקבל מוטות לתקרה. שלטי הכניסה ונורות ההתראה מעל הפתחים תלויים על מוטות.
// הכל מאוחד לרשת אחת (קריאת ציור אחת) עם מתכת כהה מהסולם. מסכי משרד המייסד לא נוגעים: הם על זכוכית.
import * as THREE from '../vendor/three.bundle.js';
import { ROOMS, DOORS, EXITS, WALL_H, mergeSimple } from './scene.js';
import { MAT } from './rendering/palette.js';
import { inOffice } from './office.js';

const onWall = (x, z) => ROOMS.some(r =>
  (z > r.z1 - 0.5 && z < r.z2 + 0.5 && (Math.abs(x - r.x1) < 0.45 || Math.abs(x - r.x2) < 0.45)) ||
  (x > r.x1 - 0.5 && x < r.x2 + 0.5 && (Math.abs(z - r.z1) < 0.45 || Math.abs(z - r.z2) < 0.45)));

export function buildStands(scene, W) {
  scene.updateMatrixWorld(true);
  const geos = [], P = new THREE.Vector3(), Q = new THREE.Quaternion(), n = new THREE.Vector3(), t = new THREE.Vector3();
  const box = (sx, sy, sz, x, y, z, ry) => { const g = new THREE.BoxGeometry(sx, sy, sz); g.rotateY(ry); g.translate(x, y, z); geos.push(g); };
  const col = (pts) => { const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]); W.colliders.push({ x1: Math.min(...xs), z1: Math.min(...zs), x2: Math.max(...xs), z2: Math.max(...zs) }); };
  let screens = 0, hung = 0;
  for (const s of W.surfaces) {
    s.group.getWorldPosition(P); s.group.getWorldQuaternion(Q);
    if (inOffice(P.x, P.z) || !onWall(P.x, P.z)) continue;
    n.set(0, 0, 1).applyQuaternion(Q); n.y = 0; if (n.lengthSq() < 0.5) continue; n.normalize();
    t.set(n.z, 0, -n.x); const ry = Math.atan2(n.x, n.z), w = s.w, h = s.h, bottom = P.y - h / 2, top = P.y + h / 2;
    if (bottom < 0.25 || P.y < 0.9) continue;
    const bx = P.x - n.x * 0.07, bz = P.z - n.z * 0.07;
    box(w + 0.06, h + 0.06, 0.035, bx, P.y, bz, ry); // לוח גב: המסך לא נראה ריק מאחור
    if (bottom > 2.6) { for (const k of [-1, 1]) { const o = k * Math.max(0.1, w / 2 - 0.15); box(0.025, WALL_H - top, 0.025, bx + t.x * o, (top + WALL_H) / 2, bz + t.z * o, ry); } hung++; continue; }
    const legs = w < 0.7 ? [0] : [-1, 1].map(k => k * (w / 2 - 0.18));
    for (const o of legs) { const lx = bx + t.x * o, lz = bz + t.z * o; box(0.06, P.y, 0.05, lx, P.y / 2, lz, ry); box(0.08, 0.025, 0.55, lx, 0.0125, lz, ry); }
    const hw = w / 2 + 0.04, hd = 0.3; col([[bx + t.x * hw + n.x * hd, bz + t.z * hw + n.z * hd], [bx - t.x * hw - n.x * hd, bz - t.z * hw - n.z * hd], [bx + t.x * hw - n.x * hd, bz + t.z * hw - n.z * hd], [bx - t.x * hw + n.x * hd, bz - t.z * hw + n.z * hd]]);
    screens++;
  }
  // שלטים ונורות מעל הפתחים: מוטות דקים לתקרה, על קו הקיר שהוסר
  for (const d of [...DOORS, ...EXITS]) {
    const horiz = ROOMS.some(r => (Math.abs(d.z - r.z1) < 0.01 || Math.abs(d.z - r.z2) < 0.01) && d.x > r.x1 && d.x < r.x2);
    for (const o of [-0.7, 0.7]) box(0.025, WALL_H - 3.5, 0.025, d.x + (horiz ? o : 0), (3.5 + WALL_H) / 2, d.z + (horiz ? 0 : o), 0);
    if (!d.exit) for (const k of [-1, 1]) box(0.012, WALL_H - 3.65, 0.012, d.x + (horiz ? 0 : k * 0.16), (3.65 + WALL_H) / 2, d.z + (horiz ? k * 0.16 : 0), 0);
  }
  if (!geos.length) return { screens, hung };
  const m = new THREE.Mesh(mergeSimple(geos), MAT.metalDark()); m.castShadow = true; m.receiveShadow = true; W.statics.add(m); W.stands = m;
  return { screens, hung };
}
