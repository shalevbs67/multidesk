// נוכחות בקומה הפתוחה: דמויות רקע (לא סוכנים) ליד השולחנות, בספות, בבר, בספרייה ובמרפסת.
// אותן דמויות אנושיות של המתחם (person מ-people.js), אבל "אפויות" לרשת אחת לכל מראה ותנוחה
// ומוצבות כמופעים (InstancedMesh). כך עשרות דמויות עולות מעט קריאות ציור. הן לא מדברות ולא נספרות כסוכנים.
import * as THREE from '../vendor/three.bundle.js';
import { person, setPose } from './people.js';

const SKINS = ['#f1c3a0', '#e0ac8a', '#d9a07c', '#c68863', '#b97a56', '#8d5a3b', '#f3cfb3', '#e6b48f', '#a86b48'];
const HAIRS = ['#1a1a1a', '#2b1b12', '#3e2a1c', '#6d3b1f', '#d4a24c', '#9e9e9e', '#4e2c16', '#5d4037'];
// בגדי משרד: גוונים שקטים, בלי צבעים רוויים
const SHIRTS = ['#f2f0ea', '#c9d6e2', '#24465e', '#8a939b', '#d8cbb4', '#5e6b52', '#6b4f4f', '#3f4a54', '#e6e1d6', '#7d8fa3'];
const PANTS = ['#262c3a', '#2d2a26', '#1f2f45', '#3a3a3a', '#463a2e', '#5a5a5e'];
const STY = ['short', 'long', 'bun', 'short', 'curly', 'bald', 'long', 'short'];
const NV = 10;
const look = i => ({ skin: SKINS[(i * 7) % SKINS.length], hair: HAIRS[(i * 5 + 1) % HAIRS.length], shirt: SHIRTS[i % SHIRTS.length], pants: PANTS[(i * 3) % PANTS.length], hairStyle: STY[(i * 3 + 2) % STY.length], glasses: i % 4 === 1, color: '#B69A65' });

const MATP = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, metalness: 0.02 });
const _c = new THREE.Color();

// תנוחות: desk = מקליד מול מסך; sofa = נשען לאחור, ידיים על הברכיים; stool = כיסא בר גבוה; stand = עומד; read = עומד עם ספר
function pose(p, k) {
  const P = p.userData.parts;
  if (k === 'stand' || k === 'read' || k === 'lean') { setPose(p, 'stand'); if (k === 'read') { P.armL.rotation.set(0.5, 0, -0.15); P.armR.rotation.set(0.5, 0, 0.15); P.foreL.rotation.x = P.foreR.rotation.x = 1.25; P.head.rotation.x = 0.35; } if (k === 'lean') { P.armL.rotation.set(0.9, 0, -0.05); P.armR.rotation.set(0.9, 0, 0.05); P.foreL.rotation.x = P.foreR.rotation.x = 0.3; P.torso.rotation.x = 0.1; } return; }
  setPose(p, 'sit');
  if (k === 'sofa') { P.torso.rotation.x = -0.14; P.armL.rotation.set(0.2, 0, -0.1); P.armR.rotation.set(0.2, 0, 0.1); P.foreL.rotation.x = P.foreR.rotation.x = 0.85; P.head.rotation.x = 0.05; }
  else if (k === 'chat') { P.torso.rotation.x = 0.02; P.armL.rotation.set(0.35, 0, -0.1); P.foreL.rotation.x = 1.0; P.armR.rotation.set(0.7, 0, 0.2); P.foreR.rotation.x = 1.4; P.head.rotation.y = 0.25; }
  else { P.head.rotation.x = 0.22; }
}
// אפייה: כל חלקי הדמות בתנוחה הנתונה לרשת אחת עם צבעי קודקודים
function bake(i, k) {
  const p = person(look(i)); pose(p, k); p.updateMatrixWorld(true);
  const pos = [], nor = [], col = [];
  p.traverse(o => {
    if (!o.isMesh || o === p.userData.hit) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); g.applyMatrix4(o.matrixWorld);
    const n = g.attributes.position.count, ca = g.attributes.color ? g.attributes.color.array : null;
    if (!ca) _c.set(o.material.color || '#7a3b33');
    for (let j = 0; j < n; j++) { pos.push(g.attributes.position.getX(j), g.attributes.position.getY(j), g.attributes.position.getZ(j)); nor.push(g.attributes.normal.getX(j), g.attributes.normal.getY(j), g.attributes.normal.getZ(j)); if (ca) col.push(ca[j * 3], ca[j * 3 + 1], ca[j * 3 + 2]); else col.push(_c.r, _c.g, _c.b); }
    g.dispose();
  });
  p.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); out.computeBoundingSphere();
  return out;
}
const Y = { desk: 0, sofa: -0.04, chat: 0, stool: 0.29, stand: 0, read: 0, lean: 0 };

// spots: [{x, z, ry, k}] כאשר ry הוא סיבוב הדמות (הפנים לכיוון -z המקומי, כמו הכיסאות). density: חלק מהמקומות שמתמלאים
export function buildCrowd(G, spots, density = 1) {
  const groups = new Map(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
  let n = 0;
  spots.forEach((s, i) => {
    // מילוי דטרמיניסטי: אותם מקומות בכל טעינה. בצפיפות נמוכה (נייד) מדלגים על חלק
    const h = ((i * 2654435761) >>> 0) % 100; if (h >= density * 100) return;
    const v = (i * 7 + (s.k === 'desk' ? 3 : 0)) % NV, key = v + '|' + s.k;
    if (!groups.has(key)) groups.set(key, []); groups.get(key).push(s); n++;
  });
  const meshes = [];
  for (const [key, list] of groups) {
    const [v, k] = key.split('|'), geo = bake(+v, k), im = new THREE.InstancedMesh(geo, MATP, list.length);
    list.forEach((s, j) => { _m.compose(_p.set(s.x, (s.y || 0) + Y[k], s.z), _q.setFromEuler(_e.set(0, s.ry, 0)), _s); im.setMatrixAt(j, _m); });
    im.castShadow = true; im.receiveShadow = true; im.computeBoundingSphere(); im.name = 'crowd'; G.add(im); meshes.push(im);
  }
  return { count: n, meshes };
}
