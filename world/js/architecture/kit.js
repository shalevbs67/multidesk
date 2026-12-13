// ערכת בנייה: תבנית = רשימת חלקים (גאומטריה + חומר + מיקום). החלקים מאוחדים לפי חומר,
// ותבנית שמופיעה כמה פעמים מוצבת כ-InstancedMesh: קריאת ציור אחת לכל חומר, לא לכל פריט.
import * as THREE from '../../vendor/three.bundle.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1), _p = new THREE.Vector3();
// seg=1: קצה משופע אחד (מספיק לרדיוס של סנטימטרים, כשליש מהמשולשים). פריטים גדולים מבקשים 2–3 במפורש
export const RB = (w, h, d, r = 0.01, seg = 1) => new THREE.RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export const CYL = (rt, rb, h, n = 20) => new THREE.CylinderGeometry(rt, rb, h, n);
export const BOX = (w, h, d) => new THREE.BoxGeometry(w, h, d);

// חלק: [geometry, material, [x,y,z], [rx,ry,rz]?, [sx,sy,sz]?]
export function template(parts) {
  const byMat = new Map();
  for (const [g0, m, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]] of parts) {
    let g = g0.index ? g0.toNonIndexed() : g0.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    _m.compose(_p.set(...p), _q.setFromEuler(_e.set(...r)), _s.set(...s)); g.applyMatrix4(_m);
    if (!byMat.has(m)) byMat.set(m, []); byMat.get(m).push(g);
  }
  const out = []; for (const [m, gs] of byMat) { const g = mergeGeometries(gs, false); g.computeBoundingSphere(); out.push([g, m]); }
  return out;
}
// הצבה של תבנית אחת: מקבצים ל-InstancedMesh. items: [{x,y,z,ry,s}]
export function place(parent, tpl, items, { shadow = true, receive = true, name } = {}) {
  const meshes = [];
  for (const [g, m] of tpl) {
    const im = new THREE.InstancedMesh(g, m, items.length); im.castShadow = shadow; im.receiveShadow = receive; if (name) im.name = name;
    items.forEach((it, i) => { _m.compose(_p.set(it.x, it.y || 0, it.z), _q.setFromEuler(_e.set(it.rx || 0, it.ry || 0, 0)), _s.setScalar(it.s || 1)); im.setMatrixAt(i, _m); });
    im.computeBoundingSphere(); parent.add(im); meshes.push(im);
  }
  return meshes;
}
// הצבה בודדת כרשתות רגילות (לפריט יחיד)
export function single(parent, tpl, x = 0, y = 0, z = 0, ry = 0, { shadow = true } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry;
  for (const [geo, m] of tpl) { const me = new THREE.Mesh(geo, m); me.castShadow = shadow; me.receiveShadow = true; g.add(me); }
  parent.add(g); return g;
}
// צורת מלבן מעוגל (לתוכניות קומה, דלפקים, שולחנות)
export function roundedRectShape(w, d, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -d / 2; r = Math.min(r, w / 2, d / 2);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false); s.lineTo(x + w, y + d - r); s.absarc(x + w - r, y + d - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + d); s.absarc(x + r, y + d - r, r, Math.PI / 2, Math.PI, false); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false); return s;
}
// שולחן אליפטי או מעוגל: אקסטרוזיה של צורה עם שיפוע קצוות
export function slab(shape, depth, bevel = 0.01) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 24 });
  g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0); return g;
}
// נקודות לאורך היקף צורה, במרווח קבוע (למשקופים, לחלונות לאורך חזית מעוגלת)
export function perimeter(shape, step) {
  const pts = shape.getSpacedPoints(Math.max(8, Math.round(shape.getLength() / step)));
  return pts.map((p, i) => { const q = pts[(i + 1) % pts.length]; return { x: p.x, z: -p.y, nx: q.x, nz: -q.y }; });
}
// UV בקנה מידה אמיתי לפי כיוון הפאה (מיפוי קופסה): מונע מתיחת מרקם על גושים ארוכים כמו גדר חיה
export function boxUV(g, s = 1) {
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)); let u, v;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); } else if (ax >= az) { u = p.getZ(i); v = p.getY(i); } else { u = p.getX(i); v = p.getY(i); }
    uv[i * 2] = u / s; uv[i * 2 + 1] = v / s; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
