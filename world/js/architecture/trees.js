// עצים בעלי צורה טבעית (סעיף 11): גזע מתעקל, ענפים ראשיים, ואשכולות של כרטיסי עלווה עם נורמלים כדוריים,
// כך שהצל על הצמרת רך כמו בעץ אמיתי ולא פאות של Low-poly. 3 תבניות שונות, מוצבות כמופעים עם סיבוב וגודל אקראיים.
import * as THREE from '../../vendor/three.bundle.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { MAT, rng } from '../rendering/palette.js';

function limb(a, b, r0, r1, seg = 9) {
  const d = new THREE.Vector3().subVectors(b, a), len = d.length(), g = new THREE.CylinderGeometry(r1, r0, len, seg, 1, false);
  g.translate(0, len / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z);
  return g;
}
function clean(g) { g = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); return g; }
// כרטיס עלווה: שני מישורים מוצלבים, נורמלים מופנים החוצה ממרכז הצמרת
function cards(center, cl, n, rad, r, out, big = 1) {
  for (let i = 0; i < n; i++) {
    const u = r(), v = r(), th = u * Math.PI * 2, ph = Math.acos(2 * v - 1), k = Math.cbrt(r()) * rad;
    const p = new THREE.Vector3(Math.sin(ph) * Math.cos(th) * k, Math.cos(ph) * k * 0.8, Math.sin(ph) * Math.sin(th) * k).add(cl);
    const sz = (0.9 + r() * 0.7) * big, g = new THREE.PlaneGeometry(sz, sz);
    const g2 = g.clone(); g2.rotateY(Math.PI / 2); let m = mergeGeometries([g, g2]);
    m.rotateX((r() - 0.5) * 1.2); m.rotateY(r() * Math.PI); m.rotateZ((r() - 0.5) * 0.8); m.translate(p.x, p.y, p.z);
    const pos = m.attributes.position, nor = m.attributes.normal, t = new THREE.Vector3();
    for (let j = 0; j < pos.count; j++) { t.fromBufferAttribute(pos, j).sub(center).normalize(); t.y = t.y * 0.8 + 0.2; t.normalize(); nor.setXYZ(j, t.x, t.y, t.z); }
    out.push(clean(m));
  }
}
// סוג עץ: height 4–8 מטר. kind: 'round' צמרת רחבה, 'tall' צמרת גבוהה צרה, 'spread' עץ צל רחב
export function treeTemplate(kind, seed, height, lod = 1) {
  // lod: 1 מלא, 0.3 לעצים רחוקים (פחות כרטיסים גדולים יותר, אותה צללית)
  const r = rng(seed), bark = [], leaf = [];
  const H = height, trunkTop = new THREE.Vector3((r() - 0.5) * 0.4, H * (kind === 'tall' ? 0.42 : 0.38), (r() - 0.5) * 0.4);
  const mid = new THREE.Vector3(trunkTop.x * 0.4 + (r() - 0.5) * 0.15, trunkTop.y * 0.5, trunkTop.z * 0.4);
  const r0 = H * 0.032;
  bark.push(limb(new THREE.Vector3(0, -0.1, 0), mid, r0 * 1.15, r0 * 0.9), limb(mid, trunkTop, r0 * 0.9, r0 * 0.7));
  // שורשים קצרים בבסיס
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + r(); bark.push(limb(new THREE.Vector3(0, 0.25, 0), new THREE.Vector3(Math.cos(a) * r0 * 3, -0.02, Math.sin(a) * r0 * 3), r0 * 0.6, r0 * 0.2, 6)); }
  const crownC = new THREE.Vector3(trunkTop.x, H * (kind === 'tall' ? 0.68 : kind === 'spread' ? 0.66 : 0.64), trunkTop.z);
  const nb = kind === 'spread' ? 7 : 6, spreadR = kind === 'tall' ? H * 0.18 : kind === 'spread' ? H * 0.36 : H * 0.27;
  for (let i = 0; i < nb; i++) {
    const a = i / nb * Math.PI * 2 + r() * 0.6, up = kind === 'tall' ? 0.75 : 0.45 + r() * 0.2, L = spreadR * (0.8 + r() * 0.4);
    const end = new THREE.Vector3(trunkTop.x + Math.cos(a) * L, trunkTop.y + L * up * 1.4 + r() * H * 0.1, trunkTop.z + Math.sin(a) * L);
    const st = trunkTop.clone().lerp(mid, r() * 0.3);
    bark.push(limb(st, end, r0 * 0.55, r0 * 0.18, 7));
    // ענפונים
    for (let k = 0; k < 2; k++) { const e2 = end.clone().add(new THREE.Vector3((r() - 0.5) * L * 0.6, r() * L * 0.4, (r() - 0.5) * L * 0.6)); bark.push(limb(end, e2, r0 * 0.18, r0 * 0.06, 5)); if (lod > 0.5) cards(crownC, e2, 9, H * 0.11, r, leaf); }
    cards(crownC, end, Math.round(14 * lod), H * 0.14, r, leaf, lod < 1 ? 1.6 : 1);
  }
  // מילוי פנימי של הצמרת, כדי שלא יהיו חורים
  cards(crownC, crownC, Math.round((kind === 'spread' ? 40 : 30) * lod), kind === 'tall' ? H * 0.17 : H * 0.24, r, leaf, lod < 1 ? 1.6 : 1);
  const bg = mergeGeometries(bark.map(clean)), lg = mergeGeometries(leaf);
  bg.computeBoundingSphere(); lg.computeBoundingSphere();
  return [[bg, MAT.bark()], [lg, MAT.leaves()]];
}
