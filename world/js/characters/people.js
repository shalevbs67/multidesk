// דמויות אנושיות מקצועיות (סעיף 18). בסיס: Quaternius Universal Animation Library, רישיון CC0 1.0 (assets/licenses).
// שלד מלא עם אצבעות, 65 עצמות, גובה 1.81–1.83 מטר. המודל הוא בובת תצוגה בלי פנים: זה פתרון מסוגנן שמוצג בגלוי,
// בסגנון הדמיה אדריכלית, ולא ניסיון לייצר פנים מזויפות. הלבוש נצבע לפי העצם השולטת בכל קודקוד: עור לראש ולידיים,
// חולצה וז׳קט לגו, מכנסיים לרגליים, נעליים לכפות. שיער: כיפה מעוגלת שמחוברת לעצם הראש.
// אנימציות: עמידה, הליכה, ישיבה, שיחה בעמידה ובישיבה, קריאה, הנהון. הקלדה: שכבה פרוצדורלית על הזרועות (אין קליפ מקורי).
import * as THREE from '../../vendor/three.bundle.js';
import { GLTFLoader } from '../../vendor/GLTFLoader.js';
import { clone as skClone } from '../../vendor/SkeletonUtils.js';
import { mergeVertices } from '../../vendor/BufferGeometryUtils.js';

const BASE = new URL('../../assets/models/', import.meta.url);
let LIB = null;
export async function loadPeople() {
  if (LIB) return LIB;
  const L = new GLTFLoader();
  const [m, f, a] = await Promise.all(['person_m.glb', 'person_f.glb', 'office_anims.glb'].map(n => L.loadAsync(new URL(n, BASE).href)));
  const clips = {}; for (const c of a.animations) clips[c.name] = c;
  LIB = { m: m.scene, f: f.scene, clips }; return LIB;
}

// לבוש עסקי שקט: מהסולם הניטרלי, כחול מוסדי ופחם. לא צבעים רוויים
const SKIN = ['#e9c6a6', '#d9a982', '#c08c66', '#a3704f', '#7d5239', '#f0d2b6'];
const HAIR = ['#2b2420', '#3d3026', '#5a4433', '#8a6a4a', '#b8a58a', '#1f1c1b', '#6b6560'];
const SUIT = ['#24465E', '#343D45', '#52616C', '#3e4a43', '#5b5048', '#2f3a48', '#6d7780'];
const SHIRT = ['#F2F0EA', '#d6e1ea', '#e8e5de', '#cfd6da', '#efe7db'];
const TROUSER = ['#2a3038', '#343D45', '#4a4f55', '#3b3f3a', '#5a5f66'];
const SHOE = ['#2b2420', '#3a2c22', '#1f2226'];

// אזור לפי שם עצם
function region(name) {
  if (/^Head|neck/.test(name)) return 'skin';
  if (/hand|thumb|index|middle|ring|pinky/.test(name)) return 'skin';
  if (/foot|ball/.test(name)) return 'shoe';
  if (/thigh|calf/.test(name)) return 'leg';
  if (/pelvis/.test(name)) return 'hip';
  return 'torso'; // spine, clavicle, upperarm, lowerarm
}

// מיקום קודקוד בעולם בתנוחת הבסיס (אחרי שלד), כך שהכללים "למעלה" ו"קדימה" נכונים בלי תלות בצירי הקובץ
function worldVerts(mesh) {
  const n = mesh.geometry.attributes.position.count, out = new Float32Array(n * 3), v = new THREE.Vector3();
  mesh.updateMatrixWorld(true); mesh.skeleton.update();
  for (let i = 0; i < n; i++) { mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; }
  return out;
}
function dominant(g, bones) {
  const si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = si.count, out = new Array(n);
  for (let i = 0; i < n; i++) { let bi = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bi = si.getComponent(i, k); } } out[i] = bones[bi] ? bones[bi].name : ''; }
  return out;
}

// תפירה: בובת הבסיס שרירית מדי ונראית כמו בגד צמוד. מחליקים את הגו, הירכיים והרגליים (Taubin, בלי כיווץ)
// ומנפחים מעט לאורך הנורמל: ז׳קט 1.6 ס"מ, חולצה 0.8, מכנסיים 1.0, שמתרחבים מעט כלפי מטה. ראש, ידיים וכפות לא נוגעים.
// נעשה פעם אחת לכל צורת גוף (מין × ז׳קט) ונשמר במטמון.
const _tail = new Map();
function tailor(mesh, jacket, key) {
  if (_tail.has(key)) return _tail.get(key).clone();
  const g = mesh.geometry.clone(), pos = g.attributes.position, n = pos.count, names = dominant(g, mesh.skeleton.bones), wv = worldVerts(mesh);
  g.computeBoundingBox(); const ext = g.boundingBox.getSize(new THREE.Vector3()), unit = Math.max(ext.x, ext.y, ext.z) / 1.82;
  // ריתוך: קודקודים באותו מקום (תפרי UV) זזים יחד, כדי שלא ייפתחו סדקים
  const key2 = new Map(), grp = new Int32Array(n); let ng = 0;
  for (let i = 0; i < n; i++) { const k = Math.round(pos.getX(i) / unit * 2e3) + ',' + Math.round(pos.getY(i) / unit * 2e3) + ',' + Math.round(pos.getZ(i) / unit * 2e3); let id = key2.get(k); if (id == null) { id = ng++; key2.set(k, id); } grp[i] = id; }
  const P = new Float32Array(ng * 3), cnt = new Uint16Array(ng), mask = new Float32Array(ng), lift = new Float32Array(ng), Y = new Float32Array(ng);
  for (let i = 0; i < n; i++) { const q = grp[i]; P[q * 3] = pos.getX(i); P[q * 3 + 1] = pos.getY(i); P[q * 3 + 2] = pos.getZ(i); Y[q] = wv[i * 3 + 1];
    const r = region(names[i]); const m = r === 'torso' || r === 'hip' ? 1 : r === 'leg' ? 0.8 : 0; if (m > mask[q]) mask[q] = m;
    const inf = r === 'torso' ? (jacket ? 0.016 : 0.008) : r === 'hip' ? (jacket && wv[i * 3 + 1] > 0.86 ? 0.016 : 0.01) : r === 'leg' ? 0.008 + Math.max(0, 0.6 - wv[i * 3 + 1]) * 0.012 : 0; if (inf > lift[q]) lift[q] = inf; }
  // צוואר ושורש הזרוע: לא מחליקים ליד קצה הבגד כדי שהמעבר לעור יישאר נקי
  const nb = Array.from({ length: ng }, () => new Set()), idx = g.index ? g.index.array : null, tri = idx ? idx.length : n;
  for (let t = 0; t < tri; t += 3) { const a = grp[idx ? idx[t] : t], b = grp[idx ? idx[t + 1] : t + 1], c = grp[idx ? idx[t + 2] : t + 2]; nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
  const tmp = new Float32Array(ng * 3);
  const step = lam => { for (let q = 0; q < ng; q++) { if (!mask[q]) { tmp[q * 3] = P[q * 3]; tmp[q * 3 + 1] = P[q * 3 + 1]; tmp[q * 3 + 2] = P[q * 3 + 2]; continue; } let sx = 0, sy = 0, sz = 0, k = 0; for (const o of nb[q]) { sx += P[o * 3]; sy += P[o * 3 + 1]; sz += P[o * 3 + 2]; k++; } const l = lam * mask[q];
      tmp[q * 3] = P[q * 3] + l * (sx / k - P[q * 3]); tmp[q * 3 + 1] = P[q * 3 + 1] + l * (sy / k - P[q * 3 + 1]); tmp[q * 3 + 2] = P[q * 3 + 2] + l * (sz / k - P[q * 3 + 2]); } P.set(tmp); };
  for (let it = 0; it < 7; it++) { step(0.55); step(-0.58); }
  // הבובה בנויה כמו מפתח גוף: כתפיים, חזה וזרועות עליונות מוחלקים עם כיווץ מכוון, לגזרה של אדם רגיל
  const bulk = new Float32Array(ng); for (let i = 0; i < n; i++) { const b = /upperarm|clavicle/.test(names[i]) ? 1 : /spine_03/.test(names[i]) ? 0.7 : 0; if (b > bulk[grp[i]]) bulk[grp[i]] = b; }
  const m0 = mask.slice(); for (let q = 0; q < ng; q++) mask[q] = bulk[q];
  for (let it = 0; it < 6; it++) step(0.5);
  mask.set(m0);
  // נורמלים מרותכים, ניפוח לאורכם, ושוב נורמלים
  const normals = () => { const N = new Float32Array(ng * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let t = 0; t < tri; t += 3) { const ia = grp[idx ? idx[t] : t], ib = grp[idx ? idx[t + 1] : t + 1], ic = grp[idx ? idx[t + 2] : t + 2]; a.fromArray(P, ia * 3); b.fromArray(P, ib * 3); c.fromArray(P, ic * 3); c.sub(b); b.sub(a); c.cross(b); for (const q of [ia, ib, ic]) { N[q * 3] += c.x; N[q * 3 + 1] += c.y; N[q * 3 + 2] += c.z; } }
    for (let q = 0; q < ng; q++) { const L = Math.hypot(N[q * 3], N[q * 3 + 1], N[q * 3 + 2]) || 1; N[q * 3] /= L; N[q * 3 + 1] /= L; N[q * 3 + 2] /= L; } return N; };
  let N = normals();
  // כיוון הנורמל: מוודאים שהוא החוצה (המודל עשוי להגיע עם סדר משולשים הפוך)
  let sgn = 0; const nA = g.attributes.normal; for (let i = 0; i < n; i += 37) { const q = grp[i]; sgn += N[q * 3] * nA.getX(i) + N[q * 3 + 1] * nA.getY(i) + N[q * 3 + 2] * nA.getZ(i); } sgn = sgn < 0 ? -1 : 1;
  for (let q = 0; q < ng; q++) if (lift[q]) for (let k = 0; k < 3; k++) P[q * 3 + k] += N[q * 3 + k] * sgn * lift[q] * unit;
  N = normals();
  for (let i = 0; i < n; i++) { const q = grp[i]; pos.setXYZ(i, P[q * 3], P[q * 3 + 1], P[q * 3 + 2]); if (mask[q] || lift[q]) nA.setXYZ(i, N[q * 3] * sgn, N[q * 3 + 1] * sgn, N[q * 3 + 2] * sgn); }
  pos.needsUpdate = nA.needsUpdate = true; g.computeBoundingSphere();
  _tail.set(key, g); return g.clone();
}

// צביעת קודקודים לפי לבוש, לפי מיקום בעולם בתנוחת הבסיס (y למעלה, הפנים לכיוון +z)
function paint(mesh, o) {
  const g = mesh.geometry, bones = mesh.skeleton.bones, names = dominant(g, bones), wv = worldVerts(mesh), n = g.attributes.position.count;
  const col = new Float32Array(n * 3), c = new THREE.Color();
  const K = { skin: new THREE.Color(o.skin), torso: new THREE.Color(o.jacket ? o.suit : o.shirt), shirt: new THREE.Color(o.shirt), leg: new THREE.Color(o.trouser), shoe: new THREE.Color(o.shoe), belt: new THREE.Color('#2b2725') };
  let top = -1e9; for (let i = 0; i < n; i++) if (wv[i * 3 + 1] > top) top = wv[i * 3 + 1];
  const H = top; // גובה הדמות
  for (let i = 0; i < n; i++) {
    const nm = names[i], r = region(nm), x = wv[i * 3], y = wv[i * 3 + 1] / H, z = wv[i * 3 + 2];
    let key = r === 'hip' ? 'leg' : r;
    // צווארון: חלק תחתון של הצוואר בצבע החולצה
    if (/neck/.test(nm) && y < 0.835) key = 'shirt';
    // ז׳קט פתוח: משולש חולצה במרכז החזה, צר למטה ורחב למעלה
    if (o.jacket && r === 'torso' && z > 0 && y > 0.6 && Math.abs(x) < (y - 0.6) * 0.75 + 0.012) key = 'shirt';
    // ז׳קט יורד עד אמצע האגן
    if (o.jacket && r === 'hip' && y > 0.5) key = 'torso';
    // מתחת לקו המותניים הכול מכנסיים, גם חלקי מפרקים ששייכים לעצמות הגו
    if ((r === 'torso' || r === 'hip') && y < (o.jacket ? 0.5 : 0.548)) key = 'leg';
    // חגורה כשאין ז׳קט
    if (!o.jacket && (r === 'hip' || r === 'torso') && Math.abs(y - 0.555) < 0.011) key = 'belt';
    // שרוולים: עד פרק כף היד. כף היד כבר בצבע עור לפי העצם
    c.copy(K[key]); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
}

function personMat() {
  return new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0, envMapIntensity: 0.7 });
}

// שיער: נבנה סביב הראש בתנוחת הבסיס (הפנים לכיוון +z), ומוצמד לעצם Head.
// כיפה עליונה מלאה עד קו המצח, ומעטפת אחורית שפתוחה מלפנים (הפנים נשארים חשופים), באורך לפי הסגנון.
// מעטפת שיער: לוקחים את משולשי הגולגולת עצמה (העצם השולטת Head), מעל קו השיער ומאחור, ומרחיקים אותם 1–2 ס"מ החוצה.
// כך השיער יושב בדיוק על צורת הראש, בלי כדור שנכנס לתוכו. נשמר במטמון לכל מין וסגנון, ומוצמד לעצם Head.
const _hairGeo = new Map();
function hairShell(skinned, box, style, key) {
  if (_hairGeo.has(key)) return _hairGeo.get(key);
  const c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3()), pos = [], v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], d = new THREE.Vector3();
  const want = (p) => { const hy = (p.y - box.min.y) / sz.y, fz = (p.z - box.min.z) / sz.z, ax = Math.abs(p.x - c.x) / (sz.x / 2);
    const nape = style === 'short' || style === 'side' ? 0.36 : style === 'bun' ? 0.3 : 0.2;
    if (fz > 0.62) return hy > 0.8 - (ax > 0.75 ? 0.08 : 0) ; // מצח: קו שיער גבוה, יורד מעט ברקות
    if (fz > 0.42) return hy > (ax > 0.82 ? 0.5 : 0.62); // צדדים: עד מעל האוזן
    return hy > nape; };                                  // עורף
  for (const m of skinned) {
    const g = m.geometry, idx = g.index ? g.index.array : null, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, hb = m.skeleton.bones.findIndex(b => b.name === 'Head'), cnt = idx ? idx.length : g.attributes.position.count;
    const dom = i => { let bi = -1, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bi = si.getComponent(i, k); } } return bi; };
    for (let t = 0; t < cnt; t += 3) {
      const ii = [0, 1, 2].map(k => idx ? idx[t + k] : t + k); if (ii.some(i => dom(i) !== hb)) continue;
      ii.forEach((i, k) => m.getVertexPosition(i, v[k]).applyMatrix4(m.matrixWorld));
      const cen = v[0].clone().add(v[1]).add(v[2]).multiplyScalar(1 / 3); if (!want(cen) || v.filter(want).length < 2) continue;
      for (const p of v) { d.subVectors(p, c); d.y *= 0.7; d.normalize(); const hy = (p.y - box.min.y) / sz.y, th = 0.007 + Math.max(0, hy - 0.5) * 0.02; pos.push(p.x + d.x * th - c.x, p.y + d.y * th - c.y + 0.002, p.z + d.z * th - c.z); }
    }
  }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g = mergeVertices(g, 1e-4); g.computeVertexNormals();
  _hairGeo.set(key, g); return g;
}
function hair(head, skinned, box, color, style, key) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0, envMapIntensity: 0.6 }), G = new THREE.Group(), sz = box.getSize(new THREE.Vector3());
  const shell = new THREE.Mesh(hairShell(skinned, box, style, key), m); G.add(shell);
  if (style === 'bob' || style === 'long') { const L = style === 'long' ? 0.62 : 0.36; const t = new THREE.Mesh(new THREE.CylinderGeometry(sz.x * 0.56, sz.x * (style === 'long' ? 0.5 : 0.6), sz.y * L, 28, 1, true, 0.95, Math.PI * 2 - 1.9), m); t.material.side = THREE.DoubleSide; t.position.set(0, -sz.y * (0.04 + L / 2) + sz.y * 0.1, -sz.z * 0.1); t.scale.z = 1.12; G.add(t); }
  if (style === 'bun') { const b = new THREE.Mesh(new THREE.SphereGeometry(sz.x * 0.3, 18, 12), m); b.position.set(0, sz.y * 0.22, -sz.z * 0.52); G.add(b); }
  G.position.copy(box.getCenter(new THREE.Vector3())); G.traverse(o => { if (o.isMesh) o.castShadow = true; });
  head.attach(G); return G;
}

// יצירת אדם. spec: {sex:'m'|'f', seed, pose}
export function makePerson(spec) {
  const r = mul(spec.seed || 1), pick = a => a[Math.floor(r() * a.length)];
  const src = spec.sex === 'f' ? LIB.f : LIB.m, root = skClone(src);
  const o = { skin: pick(SKIN), suit: pick(SUIT), shirt: pick(SHIRT), trouser: pick(TROUSER), shoe: pick(SHOE), jacket: spec.jacket ?? r() < 0.62, ...spec.outfit };
  let skinned = [];
  root.traverse(x => { if (x.isSkinnedMesh) skinned.push(x); });
  // המודל בא בשני חלקים (גוף ומפרקים). שניהם נצבעים ומקבלים אותו חומר
  const mat = personMat();
  root.updateMatrixWorld(true);
  // שני חלקי המודל (מעטפת ומפרקים) נצבעים באותם כללים
  skinned.forEach((sm, k) => { sm.geometry = tailor(sm, o.jacket, spec.sex + (o.jacket ? 'J' : 'S') + k); paint(sm, o); sm.material = mat; sm.castShadow = true; sm.receiveShadow = true; sm.frustumCulled = false; });
  // ראש: מרכז ורדיוס לפי קודקודי עצם Head
  const head = root.getObjectByName('Head'), sm = skinned[0], bones = sm.skeleton.bones, hi = bones.indexOf(head);
  // הראש: כל הקודקודים שהעצם השולטת בהם היא Head, בשני חלקי המודל
  const box = new THREE.Box3(), v = new THREE.Vector3();
  for (const m of skinned) { const g = m.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, hb = m.skeleton.bones.indexOf(m.skeleton.bones.find(b => b.name === 'Head'));
    for (let i = 0; i < g.attributes.position.count; i++) { let bi = -1, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; bi = si.getComponent(i, k); } } if (bi === hb) box.expandByPoint(m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld)); } }
  const ctr = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
  const style = spec.hair || (spec.sex === 'f' ? pick(['bob', 'long', 'bun', 'bob']) : pick(['short', 'short', 'side']));
  hair(head, skinned, box, pick(HAIR), style, spec.sex + style);
  // אנימציה
  const mixer = new THREE.AnimationMixer(root), acts = {};
  const P = { root, mixer, acts, cur: null, outfit: o, sex: spec.sex, id: spec.id, name: spec.name,
    play(name, fade = 0.35) {
      const clip = LIB.clips[name]; if (!clip) return;
      const a = acts[name] || (acts[name] = mixer.clipAction(clip));
      if (P.cur === a) return; a.reset().setEffectiveWeight(1).fadeIn(fade).play(); a.time = r() * clip.duration;
      if (P.cur) P.cur.fadeOut(fade); P.cur = a;
    },
    update(dt) { mixer.update(dt); if (P.typing) typing(P, dt); } };
  P.arm = { l: root.getObjectByName('lowerarm_l'), r: root.getObjectByName('lowerarm_r'), hl: root.getObjectByName('hand_l'), hr: root.getObjectByName('hand_r') };
  root.userData.person = P;
  return P;
}
// שכבת הקלדה: תנודה קטנה של כפות הידיים, אחרי הקליפ
let _tt = 0;
function typing(P, dt) { _tt += dt; const a = P.arm; if (!a.hl) return; const t = _tt * 9 + (P.seed || 0); a.hl.rotation.z += Math.sin(t) * 0.05; a.hr.rotation.z += Math.sin(t * 1.13 + 1) * 0.05; }

function mul(seed) { let s = seed >>> 0 || 1; return () => (s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917), ((s ^= s >>> 16) >>> 0) / 4294967296); }

// הצבה: ישיבה על כיסא (מרכז מושב sx,sz, כיוון פנים ry), עמידה, הליכה
// בקליפי הישיבה האגן זז 0.33 מטר לאחור ביחס לשורש, ולכן השורש מוזז קדימה כדי שהאגן ינחת על המושב
export function seat(P, x, z, ry, clip = 'Sitting_Idle_Loop', y = 0) {
  P.root.position.set(x + Math.sin(ry) * 0.3, y, z + Math.cos(ry) * 0.3); P.root.rotation.y = ry; P.play(clip, 0); P.state = 'sit';
}
export function stand(P, x, z, ry, clip = 'Idle_Loop', y = 0) { P.root.position.set(x, y, z); P.root.rotation.y = ry; P.play(clip, 0); P.state = 'stand'; }
