// קומות 1–6 (סעיף 16). כל קומה נבנית רק כשנכנסים אליה ומשתחררת כשיוצאים (לא מציירים 7 קומות יחד).
// מעטפת משותפת: רצפה, תקרה אקוסטית עם פסי אור, עור זכוכית פנימי עם משקופים, תעלת קונווקטור לאורך החלונות,
// ליבת מעליות עם 4 דלתות 1.1×2.4, עמודים, ומסגרת התנגשות. מעליה תכנית ייחודית לכל מחלקה, בחומרים של המחלקה.
import * as THREE from '../../vendor/three.bundle.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { RB, CYL, BOX, template, place, single, roundedRectShape, slab, perimeter } from './kit.js';
import { MAT, C, mat } from '../rendering/palette.js';
import { desk, taskChair, monitorSet, sofa, coffeeTable, planter, meetingTable, lounge } from './furniture.js';
import { TOWER, CORE, planOf, FFL, LEVELS } from './tower.js';
import { deskScreen, deptScreen, screenMat, centralScreen, extraScreen, posterTex } from '../rendering/screens.js';
import { FLOORS } from '../agents/floors.js';

const PI = Math.PI;
export const CEIL_H = 3.3;
// חומרי רצפה לפי מחלקה: שטיח אריחים בגוונים שקטים, אבן או אלון
const FLOOR_FIN = {
  1: () => carpet('#6f7a84', 'c1'), 2: () => { const m = MAT.pavingIn().clone(); m.envMapIntensity = 0.3; return m; }, 3: () => { const m = MAT.oak().clone(); m.roughness = 0.46; m.envMapIntensity = 0.25; return m; },
  4: () => carpet('#767c82', 'c4'), 5: () => carpet('#857f74', 'c5'), 6: () => { const m = MAT.marble().clone(); m.envMapIntensity = 0.28; m.roughness = 0.34; return m; },
};
export function carpet(c, key) { return mat('carpet-' + key, () => new THREE.MeshStandardMaterial({ color: '#ffffff', map: carpetTex(c, key), roughness: 0.95, metalness: 0 })); }
function carpetTex(base, key) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, 512, 512);
  let s = key.length * 77 + 1; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 26000; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${0.03 + r() * 0.05})`; x.fillRect(r() * 512, r() * 512, 1.5, 1.5); }
  // אריחי שטיח 0.5 מטר בכיוונים מתחלפים: מרקם = 2×2 מטר, 4×4 אריחים
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.025)'; x.fillRect(i * 128, j * 128, 128, 128); }
  x.strokeStyle = 'rgba(0,0,0,.06)'; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, 512); x.moveTo(0, i * 128); x.lineTo(512, i * 128); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
function planarUV(g, s) { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / s; uv[i * 2 + 1] = p.getZ(i) / s; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }
function merged(G, parts, shadow = true) { for (const [g, m] of template(parts)) { const me = new THREE.Mesh(g, m); me.castShadow = shadow; me.receiveShadow = true; G.add(me); } }
function plate(text, sub, w, h, color = '#2f3740', bg = null) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = Math.round(2048 * h / w); const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
  x.direction = 'rtl'; x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle';
  let fs = c.height * (sub ? 0.38 : 0.5); do { x.font = `600 ${fs}px "Heebo","Segoe UI",Arial`; fs *= 0.94; } while (x.measureText(text).width > 1900);
  x.fillText(text, 1024, c.height * (sub ? 0.36 : 0.52));
  if (sub) { x.font = `500 ${c.height * 0.2}px "Heebo","Segoe UI",Arial`; x.fillStyle = '#5a6670'; x.fillText(sub, 1024, c.height * 0.78); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5, metalness: 0.3 }));
}

// ---------- רהיטים ייעודיים לקומות ----------
// מדף ספרים מאלון 2.0×2.2×0.4: מסגרת, 5 מדפים, ספרים בגבהים ובגוונים שקטים
export function bookshelf(seed = 1, wood = 'oak') {
  const W = MAT[wood](), P = [[RB(2.0, 2.2, 0.04, 0.005), W, [0, 1.1, -0.18]]];
  for (const x of [-0.98, 0.98]) P.push([RB(0.04, 2.2, 0.4, 0.005), W, [x, 1.1, 0]]);
  for (let k = 0; k < 6; k++) P.push([RB(2.0, 0.03, 0.4, 0.004), W, [0, 0.06 + k * 0.42, 0]]);
  let s = seed * 9301 + 49297; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const tones = ['#24465E', '#66503E', '#A8B0B5', '#52616C', '#b9ad97', '#7d4f43', '#3e4a43'].map(c => MAT.leather(c));
  for (let k = 0; k < 5; k++) { let x = -0.92; while (x < 0.88) { const w = 0.025 + r() * 0.035, h = 0.24 + r() * 0.12; if (r() < 0.12) { x += 0.12; continue; } P.push([BOX(w, h, 0.26 + r() * 0.06), tones[Math.floor(r() * tones.length)], [x + w / 2, 0.075 + k * 0.42 + h / 2, 0.02], [0, 0, r() < 0.08 ? 0.18 : 0]]); x += w + 0.004; } }
  return template(P);
}
// עמדת שיחה אקוסטית 1.1×1.1×2.3: מסגרת כהה, חזית זכוכית, פנים בד, שולחן קטן ושרפרף
function phoneBooth() {
  const F = MAT.fabric('#52616C'), Dk = MAT.metalDark(), P = [];
  P.push([RB(1.1, 2.3, 0.06, 0.01), F, [0, 1.15, -0.52]], [RB(0.06, 2.3, 1.1, 0.01), F, [-0.52, 1.15, 0]], [RB(0.06, 2.3, 1.1, 0.01), F, [0.52, 1.15, 0]], [RB(1.14, 0.08, 1.14, 0.01), Dk, [0, 2.32, 0]]);
  P.push([RB(1.1, 2.2, 0.012, 0.004), MAT.glass(false), [0, 1.12, 0.54]], [RB(0.04, 2.24, 0.05, 0.005), Dk, [0.3, 1.12, 0.54]], [RB(0.8, 0.03, 0.35, 0.006), MAT.oak(), [0, 1.0, -0.3]], [CYL(0.17, 0.17, 0.06, 20), MAT.fabric('#a7a296'), [0, 0.6, 0.12]], [CYL(0.02, 0.02, 0.57, 10), Dk, [0, 0.29, 0.12]], [BOX(0.9, 0.01, 0.06), MAT.lightPanel(1.1), [0, 2.26, 0]]);
  return template(P);
}
// ארון מתויקים מאגוז 1.2×1.05×0.5 עם ידיות מתכת
function cabinet() {
  const P = [[RB(1.2, 1.0, 0.5, 0.01), MAT.walnut(), [0, 0.55, 0]], [RB(1.22, 0.03, 0.52, 0.006), MAT.stoneOut(), [0, 1.065, 0]], [RB(1.16, 0.05, 0.46, 0.004), MAT.metalDark(), [0, 0.025, 0]]];
  for (let k = 0; k < 3; k++) P.push([BOX(1.18, 0.006, 0.01), MAT.metalDark(), [0, 0.38 + k * 0.32, 0.252]], [RB(0.22, 0.02, 0.025, 0.006), MAT.metal(), [0, 0.53 + k * 0.32 - 0.1, 0.262]]);
  return template(P);
}
// ארון שרתים 0.6×2.0×1.0: חזית מחוררת כהה, נוריות סטטוס זעירות ומעומעמות
function rack() {
  const P = [[RB(0.6, 2.0, 1.0, 0.01), MAT.metalDark(), [0, 1.0, 0]], [BOX(0.5, 1.8, 0.01), new THREE.MeshStandardMaterial({ color: '#262d33', roughness: 0.6, metalness: 0.5 }), [0, 1.0, 0.505]]];
  for (let k = 0; k < 14; k++) P.push([BOX(0.012, 0.006, 0.004), MAT.lightPanel(0.5), [-0.2, 0.3 + k * 0.11, 0.512]]);
  return template(P);
}
// דוכן מרצה: עמוד אגוז, משטח מוטה, מיקרופון דק
function lectern() { return template([[RB(0.6, 1.0, 0.45, 0.02), MAT.walnut(), [0, 0.5, 0]], [RB(0.66, 0.03, 0.5, 0.006), MAT.oak(), [0, 1.12, -0.02], [-0.25, 0, 0]], [CYL(0.006, 0.006, 0.35, 6), MAT.metalDark(), [0.2, 1.28, 0.1], [0.4, 0, 0]], [RB(0.62, 0.06, 0.47, 0.005), MAT.metalDark(), [0, 0.03, 0]]]); }

// ---------- מסך קיר עם מסגרת ----------
function wallScreen(G, S, x, y, z, ry, w, h, name) {
  const fr = new THREE.Mesh(RB(w + 0.08, h + 0.08, 0.06, 0.01), MAT.metalDark()); fr.position.set(x, y, z); fr.rotation.y = ry; G.add(fr);
  const sc = new THREE.Mesh(new THREE.PlaneGeometry(w, h), screenMat(S.t)); sc.position.set(x + Math.sin(ry) * 0.032, y, z + Math.cos(ry) * 0.032); sc.rotation.y = ry; sc.userData.screen = name; G.add(sc); return sc;
}

// ---------- מבנה הקומה ----------
export function buildUpper(n, W) {
  const G = new THREE.Group(); G.name = 'floor' + n;
  const p = planOf(n), T = TOWER, cz = T.cz + p.oz, y0 = FFL(n), yc = y0 + CEIL_H, col = [], F = { n, group: G, colliders: col, spots: {}, screens: [], y: y0, ceil: yc, lights: [] };
  const X1 = -p.w / 2, X2 = p.w / 2, Z1 = cz - p.d / 2, Z2 = cz + p.d / 2; F.bounds = { X1, X2, Z1, Z2 };
  // רצפה ותקרה
  const fl = planarUV(new THREE.ShapeGeometry(roundedRectShape(p.w - 0.12, p.d - 0.12, p.r)).rotateX(-PI / 2).translate(T.cx, y0, cz), n === 3 ? 1.0 : n === 6 ? 3.2 : 2.0);
  if (n === 3) { const uv = fl.attributes.uv, pa = fl.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pa.getZ(i) / 2.0, pa.getX(i) / 1.0); }
  const flm = new THREE.Mesh(fl, FLOOR_FIN[n]()); flm.receiveShadow = true; G.add(flm);
  const ce = new THREE.ShapeGeometry(roundedRectShape(p.w - 0.12, p.d - 0.12, p.r)).rotateX(PI / 2).translate(T.cx, yc, cz); G.add(new THREE.Mesh(ce, MAT.wall()));
  // פסי אור לינאריים בתקרה, כל 3.6 מטר, ושוליים של 2 מטר מהחלון
  const strips = []; for (let x = X1 + 3; x <= X2 - 3; x += 3.6) { const g = BOX(0.06, 0.012, p.d - 5); g.translate(x, yc - 0.006, cz); strips.push(g); }
  G.add(new THREE.Mesh(mergeGeometries(strips), MAT.lightPanel(1.35)));
  // עור זכוכית פנימי (הנורמל פונה פנימה) ותעלת קונווקטור לאורך החלון
  const pts = perimeter(roundedRectShape(p.w - 0.06, p.d - 0.06, p.r), 1.5).map(q => ({ x: q.x, z: q.z + cz }));
  const door6 = (x, z) => n === 6 && Math.abs(x) < 1.4 && z > cz;
  const gpos = [], gnor = [], trench = [];
  pts.forEach((a, k) => { const b = pts[(k + 1) % pts.length], dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz); if (L < 1e-3) return; const nx = dz / L, nz = -dx / L; const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
    if (!door6(mx, mz)) { const q = [[a.x, y0, a.z], [a.x, yc, a.z], [b.x, yc, b.z], [b.x, y0, b.z]]; for (const i of [0, 1, 2, 0, 2, 3]) { gpos.push(...q[i]); gnor.push(nx, 0, nz); }
      col.push({ x1: Math.min(a.x, b.x) - 0.32, z1: Math.min(a.z, b.z) - 0.32, x2: Math.max(a.x, b.x) + 0.32, z2: Math.max(a.z, b.z) + 0.32 });
      const t = RB(L, 0.02, 0.22, 0.004); t.rotateY(-Math.atan2(dz, dx)); t.translate(mx + nx * 0.3, y0 + 0.008, mz + nz * 0.3); trench.push(t); } });
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gpos, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(gnor, 3));
  const gm = new THREE.Mesh(gg, new THREE.MeshStandardMaterial({ color: '#cfe0e8', transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0, envMapIntensity: 1.3, depthWrite: false })); gm.renderOrder = 2; G.add(gm);
  const tm = new THREE.Mesh(mergeGeometries(trench.map(g => g.index ? g.toNonIndexed() : g)), MAT.metalDark()); tm.receiveShadow = true; G.add(tm);
  // ליבה: קירות אבן פנימית, חזית מזרחית עם 4 דלתות, מחוון קומה, שלט מחלקה
  const stoneIn = mat('stoneIn', () => new THREE.MeshStandardMaterial({ color: C.stoneIn, roughness: 0.6 })), ccx = (CORE.x1 + CORE.x2) / 2, ccz = (CORE.z1 + CORE.z2) / 2, P = [];
  P.push([RB(CORE.x2 - CORE.x1, CEIL_H, CORE.z2 - CORE.z1, 0.02), stoneIn, [ccx, y0 + CEIL_H / 2, ccz]]);
  const doors = [-26.0, -23.4, -20.8, -18.2]; F.elevators = [];
  for (const z of doors) {
    P.push([RB(0.08, 2.6, 1.34, 0.01), MAT.metalDark(), [CORE.x2 + 0.07, y0 + 1.3, z]], [RB(0.04, 2.4, 0.545, 0.004), MAT.metal(), [CORE.x2 + 0.12, y0 + 1.2, z - 0.2775]], [RB(0.04, 2.4, 0.545, 0.004), MAT.metal(), [CORE.x2 + 0.12, y0 + 1.2, z + 0.2775]]);
    P.push([RB(0.03, 0.16, 0.08, 0.008), MAT.metalDark(), [CORE.x2 + 0.08, y0 + 1.1, z + 0.85]], [RB(0.03, 0.14, 0.5, 0.01), MAT.metalDark(), [CORE.x2 + 0.08, y0 + 2.8, z]]);
    F.elevators.push({ x: CORE.x2 + 0.7, z });
  }
  merged(G, P);
  col.push({ x1: CORE.x1, z1: CORE.z1, x2: CORE.x2 + 0.15, z2: CORE.z2 });
  for (const z of doors) { const t = plate(String(n), null, 0.46, 0.12, '#e8edf1', '#1b2731'); t.material.emissive = new THREE.Color('#ffffff'); t.material.emissiveMap = t.material.map; t.material.emissiveIntensity = 0.6; t.rotation.y = PI / 2; t.position.set(CORE.x2 + 0.1, y0 + 2.8, z); G.add(t); }
  const fd = FLOORS[n], sign = plate(`קומה ${n} · ${fd.name}`, fd.en.toUpperCase(), 4.2, 0.55); sign.rotation.y = PI / 2; sign.position.set(CORE.x2 + 0.06, y0 + 3.0, ccz + 4.2); sign.scale.setScalar(0.85); G.add(sign);
  F.spawn = { x: CORE.x2 + 2.4, z: -22.1, yaw: -PI / 2 };
  // עמודים
  const cols = []; for (const z of [-14, -20, -26, -32]) for (const x of [-13.8, 15]) { if (x < 0 && z > CORE.z1 - 0.5 && z < CORE.z2 + 0.5) continue; if (z < Z1 + 1.2 || z > Z2 - 1.2 || Math.abs(x) > p.w / 2 - 1.2) continue; cols.push({ x, z, y: y0 }); }
  place(G, template([[CYL(0.3, 0.3, CEIL_H, 28), MAT.wall(), [0, CEIL_H / 2, 0]], [CYL(0.32, 0.32, 0.08, 28), MAT.metalDark(), [0, 0.04, 0]]]), cols);
  cols.forEach(c => col.push({ x1: c.x - 0.36, z1: c.z - 0.36, x2: c.x + 0.36, z2: c.z + 0.36 }));
  // אור חם קבוע, 3500–4000K, בלי צללים
  const ctx = { G, F, y0, yc, cz, col, p, X1, X2, Z1, Z2 };
  LAYOUT[n](ctx);
  extras(ctx, n);
  for (const [x, z, i] of F.lightsAt || [[0, cz, 10]]) { const l = new THREE.PointLight('#ffe1c2', i, 16, 1.6); l.position.set(x, yc - 0.6, z); G.add(l); }
  F.ceilingAt = (x, z) => (x > X1 && x < X2 && z > Z1 && z < Z2) ? yc : Infinity;
  F.dispose = () => { G.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); if (o.isMesh && o.material && !o.material.userData.shared && o.material.map && o.material.map.isCanvasTexture && !F.keepTex) { /* מרקמים משותפים נשמרים במטמון */ } }); };
  return F;
}

// ---------- כלי פריסה ----------
// עמדות: כל פריט {x, z, f} כאשר f הוא כיוון הפנים של היושב (0 = +z, π = −z). מחזיר מקומות ישיבה
function desks(c, list, assets, { top = 'oak', chairFab = '#3F4A54', mon = true } = {}) {
  const { G, y0, col } = c, seats = [];
  place(G, desk({ top }), list.map(d => ({ x: d.x, y: y0, z: d.z, ry: d.f })));
  const ch = list.map(d => { const sx = d.x - Math.sin(d.f) * 0.62, sz = d.z - Math.cos(d.f) * 0.62; seats.push({ x: sx, z: sz, ry: d.f }); return { x: sx, y: y0, z: sz, ry: d.f + PI }; });
  place(G, taskChair(chairFab), ch);
  if (mon) {
    const mons = []; list.forEach(d => { const fx = Math.sin(d.f), fz = Math.cos(d.f), rx = Math.cos(d.f), rz = -Math.sin(d.f); for (const s of [-1, 1]) mons.push({ x: d.x + fx * 0.12 + rx * s * 0.34, y: y0 + 0.74, z: d.z + fz * 0.12 + rz * s * 0.34, ry: d.f + s * 0.12 }); });
    place(G, monitorSet(), mons);
    mons.forEach((m, i) => { const id = assets[(i) % assets.length], S = deskScreen(id); const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.34), screenMat(S.t)); pl.position.set(m.x - Math.sin(m.ry) * 0.012, m.y + 0.36, m.z - Math.cos(m.ry) * 0.012); pl.rotation.y = m.ry + PI; pl.userData.screen = 'desk-' + id; G.add(pl); c.F.screens.push({ id: 'desk-' + id, S }); });
  }
  const mugs = list.filter((_, i) => i % 2 === 0).map(d => ({ x: d.x + Math.cos(d.f) * 0.62 - Math.sin(d.f) * 0.18, y: y0 + 0.74, z: d.z - Math.sin(d.f) * 0.62 - Math.cos(d.f) * 0.18 }));
  if (mugs.length) place(G, template([[CYL(0.04, 0.036, 0.095, 18), MAT.wall(), [0, 0.0475, 0]], [new THREE.TorusGeometry(0.026, 0.007, 8, 16), MAT.wall(), [0.045, 0.05, 0]]]), mugs, { shadow: false });
  list.forEach(d => { const hz = Math.abs(Math.sin(d.f)) > 0.5; col.push(hz ? { x1: d.x - 0.42, z1: d.z - 0.82, x2: d.x + 0.42, z2: d.z + 0.82 } : { x1: d.x - 0.82, z1: d.z - 0.42, x2: d.x + 0.82, z2: d.z + 0.42 }); });
  return seats;
}
// מחיצת זכוכית: מודולים של 1.2 מטר, משקופים, פס חלבי, פתח דלת אופציונלי (מרחק מהתחלה, רוחב 1.1)
function glassWall(c, x1, z1, x2, z2, doorAt = null) {
  const { G, y0, yc, col } = c, L = Math.hypot(x2 - x1, z2 - z1), ang = -Math.atan2(z2 - z1, x2 - x1), dx = (x2 - x1) / L, dz = (z2 - z1) / L, H = yc - y0;
  const panes = [], posts = [];
  const inDoor = (a, b) => doorAt != null && b > doorAt && a < doorAt + 1.1;
  for (let s = 0; s < L - 0.01; s += 1.2) { const e = Math.min(L, s + 1.2); posts.push(s); if (inDoor(s, e)) continue; panes.push([s, e]); }
  posts.push(L);
  const frost = mat('frost', () => new THREE.MeshStandardMaterial({ color: '#eef1f2', transparent: true, opacity: 0.55, roughness: 0.6, depthWrite: false }));
  // זכוכית פנים: שקופה יותר ומחזירה פחות שמיים, אחרת כמה מחיצות ברצף יוצרות מסך לבן
  const gin = mat('glassIn', () => new THREE.MeshPhysicalMaterial({ color: '#c9dbe3', roughness: 0.1, metalness: 0, transparent: true, opacity: 0.12, envMapIntensity: 0.35, depthWrite: false, side: THREE.DoubleSide }));
  for (const [s, e] of panes) { const m = (s + e) / 2, w = e - s - 0.04; for (const [g, mm, y] of [[BOX(w, H - 0.06, 0.012), gin, H / 2], [BOX(w, 0.45, 0.014), frost, 1.35]]) { const me = new THREE.Mesh(g, mm); me.position.set(x1 + dx * m, y0 + y, z1 + dz * m); me.rotation.y = ang; me.renderOrder = 2; G.add(me); } }
  place(G, template([[RB(0.05, H, 0.07, 0.006), MAT.metalDark(), [0, H / 2, 0]]]), posts.map(s => ({ x: x1 + dx * s, y: y0, z: z1 + dz * s, ry: ang })), { shadow: false });
  if (doorAt != null) { const dl = new THREE.Mesh(RB(1.1, 0.06, 0.08, 0.006), MAT.metalDark()); dl.position.set(x1 + dx * (doorAt + 0.55), y0 + 2.4, z1 + dz * (doorAt + 0.55)); dl.rotation.y = ang; G.add(dl); }
  // התנגשות: קטעים מלבד הדלת
  const segs = doorAt != null ? [[0, doorAt], [doorAt + 1.1, L]] : [[0, L]];
  for (const [s, e] of segs) if (e - s > 0.05) { const ax = x1 + dx * s, az = z1 + dz * s, bx = x1 + dx * e, bz = z1 + dz * e; col.push({ x1: Math.min(ax, bx) - 0.08, z1: Math.min(az, bz) - 0.08, x2: Math.max(ax, bx) + 0.08, z2: Math.max(az, bz) + 0.08 }); }
}
// קיר מלא עם חיפוי לוחות עץ אנכיים (בצד אחד), כמו בקומה 0
function slatWall(c, x1, x2, z, wood = 'oak', side = 1) {
  const { G, y0, yc, col } = c, H = yc - y0, P = [[BOX(x2 - x1, H, 0.24), MAT.wall(), [(x1 + x2) / 2, y0 + H / 2, z]]];
  for (let x = x1 + 0.08; x < x2 - 0.04; x += 0.12) P.push([BOX(0.06, H - 0.3, 0.035), MAT[wood](), [x, y0 + H / 2, z + side * 0.14]]);
  merged(G, P); col.push({ x1, z1: z - 0.2, x2, z2: z + 0.2 });
}
function rug(c, x, z, w, d, color) { const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), MAT.fabric(color)); r.rotation.x = -PI / 2; r.position.set(x, c.y0 + 0.007, z); r.receiveShadow = true; c.G.add(r); }
function loungeSet(c, x, z, fab, sofaFab, ry = 0) {
  const { G, y0, col } = c, R = (dx, dz) => ({ x: x + dx * Math.cos(ry) + dz * Math.sin(ry), z: z - dx * Math.sin(ry) + dz * Math.cos(ry) });
  const a = R(0, -1.3), b = R(-1.25, 0.2), d = R(1.25, 0.2);
  place(G, sofa(sofaFab), [{ ...a, y: y0, ry: ry + PI }]); place(G, lounge(fab), [{ ...b, y: y0, ry: ry - PI / 2 }, { ...d, y: y0, ry: ry + PI / 2 }]); place(G, coffeeTable(), [{ x, y: y0, z: z - 0.1, ry }]);
  col.push({ x1: x - 1.8, z1: z - 1.8, x2: x + 1.8, z2: z + 0.8 });
}
function planters(c, list, h = 0.62) { place(c.G, planter(h, 0.55), list.map(q => ({ ...q, y: c.y0 }))); list.forEach(q => c.col.push({ x1: q.x - 0.3, z1: q.z - 0.3, x2: q.x + 0.3, z2: q.z + 0.3 })); }
function meeting(c, x, z, w, d, ry, fab, n = 3) {
  const { G, y0, col } = c; single(G, meetingTable(w, d), x, y0, z, ry);
  const ch = [], seats = []; const ax = Math.cos(ry), az = -Math.sin(ry), bx = Math.sin(ry), bz = Math.cos(ry);
  for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const t = (k - (n - 1) / 2) * (w / n); const px = x + ax * t + bx * s * (d / 2 + 0.38), pz = z + az * t + bz * s * (d / 2 + 0.38), f = Math.atan2(-bx * s, -bz * s); ch.push({ x: px, y: y0, z: pz, ry: f + PI }); seats.push({ x: px, z: pz, ry: f }); }
  place(G, taskChair(fab), ch);
  const hw = Math.abs(ax) * w / 2 + Math.abs(bx) * d / 2, hd = Math.abs(az) * w / 2 + Math.abs(bz) * d / 2; col.push({ x1: x - hw - 0.05, z1: z - hd - 0.05, x2: x + hw + 0.05, z2: z + hd + 0.05 });
  return seats;
}
const seatAt = (F, id, s, clip = 'Sitting_Idle_Loop', extra = {}) => { F.spots[id] = { type: 'sit', x: s.x, z: s.z, ry: s.ry, clip, ...extra }; };
const standAt = (F, id, x, z, ry, clip = 'Idle_Loop') => { F.spots[id] = { type: 'stand', x, z, ry, clip }; };

// ---------- תכניות הקומות ----------
const LAYOUT = {
  // קומה 1: מודיעין שוק. כחול-אפור, אבן ואלון. קיר חדשות, דסק של 6, חדר תדריך, פינת קריאה ותאי שיחה
  1(c) {
    const { G, F, y0, cz } = c;
    slatWall(c, -6, 17, -36.4, 'oak', 1);
    const S = deptScreen('intel'); F.screens.push({ id: 'intel', S }); wallScreen(G, S, 5.5, y0 + 1.75, -36.24, 0, 2.4, 2.4, 'intel');
    wallScreen(G, deskScreen('XAU'), 0.2, y0 + 1.9, -36.24, 0, 1.6, 0.8, 'desk-XAU'); wallScreen(G, deskScreen('SPX'), 0.2, y0 + 0.95, -36.24, 0, 1.6, 0.8, 'desk-SPX');
    wallScreen(G, deskScreen('EUR'), 10.8, y0 + 1.9, -36.24, 0, 1.6, 0.8, 'desk-EUR'); wallScreen(G, deskScreen('OIL'), 10.8, y0 + 0.95, -36.24, 0, 1.6, 0.8, 'desk-OIL');
    rug(c, 5.5, -28.6, 12, 7.2, '#5f6b76');
    const s = desks(c, [{ x: 2.3, z: -31, f: PI }, { x: 5.5, z: -31, f: PI }, { x: 8.7, z: -31, f: PI }, { x: 2.3, z: -26.6, f: PI }, { x: 5.5, z: -26.6, f: PI }, { x: 8.7, z: -26.6, f: PI }], ['XAU', 'NQ', 'EUR', 'ILS', 'BTC', 'SPX', 'OIL', 'ETH'], { chairFab: '#52616C' });
    seatAt(F, 'news', s[1], 'Sitting_Idle_Loop', { typing: true }); seatAt(F, 'macro', s[0], 'Sitting_Idle02_Loop'); seatAt(F, 'sess', s[2], 'Sitting_Idle_Loop', { typing: true }); seatAt(F, 'cal', s[3], 'Sitting_Idle_Loop', { typing: true });
    // חדר תדריך בדרום-מזרח, מחיצות זכוכית ודלת
    glassWall(c, 12, -11, 23, -11); glassWall(c, 12, -11, 12, -3.4, 1.0);
    const m = meeting(c, 17.6, -7.2, 3.6, 1.3, 0, '#24465E', 3);
    seatAt(F, 'heads', m[1], 'Sitting_Talking_Loop'); seatAt(F, 'senti', m[4], 'Sitting_Nodding_Loop');
    wallScreen(G, S, 17.6, y0 + 1.6, -10.85, 0, 1.6, 1.6, 'intel');
    // פינת קריאה בדרום-מערב: מדפי ספרים, ספה, כורסאות
    rug(c, -16.5, -7.2, 6, 4.4, '#a7a296'); loungeSet(c, -16.5, -6.8, '#b9ad97', '#52616C');
    place(G, bookshelf(3), [{ x: -21.5, y: y0, z: -10.3, ry: PI / 2 }, { x: -21.5, y: y0, z: -8.2, ry: PI / 2 }, { x: -21.5, y: y0, z: -6.1, ry: PI / 2 }]); c.col.push({ x1: -21.8, z1: -11.4, x2: -21.2, z2: -5 });
    // תאי שיחה ופינת קפה ליד הליבה
    place(G, phoneBooth(), [{ x: -11.6, y: y0, z: -34.2 }, { x: -10.3, y: y0, z: -34.2 }]); c.col.push({ x1: -12.2, z1: -34.8, x2: -9.7, z2: -33.6 });
    coffee(c, -16.4, -30.6);
    planters(c, [{ x: 22.6, z: -35 }, { x: 22.6, z: -15 }, { x: -22.6, z: -35 }, { x: 0, z: -3.6 }, { x: 8, z: -3.6 }]);
    F.lightsAt = [[5.5, -29, 14], [17.6, -7, 8], [-16.5, -7, 8], [-8, -22, 8]];
  },
  // קומה 2: תיקים וסיכונים. אבן, אגוז, כחול מוסדי. קיר סיכון, שני תאי עבודה של 4, עמדת מנהל, משרדים, חדר מבחני לחץ
  2(c) {
    const { G, F, y0 } = c;
    slatWall(c, -6, 16, -36.4, 'walnut', 1);
    const S = deptScreen('risk'); F.screens.push({ id: 'risk', S }); wallScreen(G, S, 5, y0 + 1.75, -36.24, 0, 2.4, 2.4, 'risk');
    wallScreen(G, deskScreen('XAU'), -0.6, y0 + 1.75, -36.24, 0, 1.6, 0.8, 'desk-XAU'); wallScreen(G, deskScreen('BTC'), 10.6, y0 + 1.75, -36.24, 0, 1.6, 0.8, 'desk-BTC');
    rug(c, 5, -27, 15, 8.6, '#55606b');
    const pod = (x, z) => [{ x: x - 0.8, z: z + 0.4, f: PI }, { x: x + 0.8, z: z + 0.4, f: PI }, { x: x - 0.8, z: z - 0.4, f: 0 }, { x: x + 0.8, z: z - 0.4, f: 0 }];
    const a = desks(c, pod(1.2, -27.2), ['XAU', 'SPX', 'BTC', 'EUR'], { top: 'walnut', chairFab: '#24465E' });
    const b = desks(c, pod(8.8, -27.2), ['OIL', 'NQ', 'ETH', 'ILS'], { top: 'walnut', chairFab: '#24465E' });
    const l = desks(c, [{ x: 5, z: -21.6, f: PI }], ['XAU', 'SPX'], { top: 'walnut', chairFab: '#343D45' });
    seatAt(F, 'risk', l[0], 'Sitting_Idle02_Loop'); seatAt(F, 'volr', a[0], 'Sitting_Idle_Loop', { typing: true }); seatAt(F, 'tail', a[1]); seatAt(F, 'cost', a[2], 'Sitting_Idle_Loop', { typing: true }); seatAt(F, 'corr2', a[3], 'Sitting_Talking_Loop');
    seatAt(F, 'cap', b[0], 'Sitting_Idle_Loop', { typing: true }); seatAt(F, 'pfdiv', b[3], 'Sitting_Nodding_Loop');
    // משרדים במזרח: חזית זכוכית עם דלת, שולחן אגוז, שני כיסאות אורח
    glassWall(c, 17.6, -36.6, 17.6, -29.2, 5.4); glassWall(c, 17.6, -29.2, 23.4, -29.2); glassWall(c, 17.6, -29.2, 17.6, -21.8, 5.4); glassWall(c, 17.6, -21.8, 23.4, -21.8);
    const o1 = desks(c, [{ x: 21, z: -33, f: -PI / 2 }], ['SPX', 'XAU'], { top: 'walnut', chairFab: '#343D45' }); const o2 = desks(c, [{ x: 21, z: -25.5, f: -PI / 2 }], ['BTC', 'EUR'], { top: 'walnut', chairFab: '#343D45' });
    place(G, lounge('#b9ad97'), [{ x: 19.4, y: y0, z: -34.4, ry: PI / 2 + 0.3 }, { x: 19.4, y: y0, z: -26.9, ry: PI / 2 + 0.3 }]);
    seatAt(F, 'tmgr', o1[0], 'Sitting_Idle02_Loop');
    // חדר מבחני לחץ פתוח בדרום, עם מסך נייד
    const m = meeting(c, 4, -7.4, 3.2, 1.2, 0, '#24465E', 3);
    seatAt(F, 'stress', m[0], 'Sitting_Talking_Loop');
    const st = new THREE.Group(); merged(st, [[RB(0.08, 1.2, 0.08, 0.01), MAT.metalDark(), [0, 0.6, 0]], [RB(0.7, 0.04, 0.5, 0.01), MAT.metalDark(), [0, 0.02, 0]]]); st.position.set(4, y0, -4.6); G.add(st);
    wallScreen(G, S, 4, y0 + 1.75, -4.62, PI, 1.4, 1.4, 'risk'); c.col.push({ x1: 3.2, z1: -5, x2: 4.8, z2: -4.2 });
    rug(c, -16.5, -7.2, 6, 4.4, '#8f8a80'); loungeSet(c, -16.5, -6.8, '#a39a8a', '#24465E');
    coffee(c, -16.4, -30.6);
    planters(c, [{ x: 22.6, z: -18 }, { x: 22.6, z: -4 }, { x: -22.6, z: -35 }, { x: -6, z: -3.6 }, { x: 12, z: -3.6 }]);
    F.lightsAt = [[5, -27, 14], [4, -7, 8], [20.5, -29, 8], [-16.5, -7, 8], [-8, -22, 8]];
  },
  // קומה 3: האקדמיה. אלון. אולם סמינרים מקצועי, ספרייה, תאי לימוד ופינת דיון
  3(c) {
    const { G, F, y0 } = c;
    slatWall(c, 2, 22.6, -36.4, 'oak', 1);
    const S = deptScreen('academy'); F.screens.push({ id: 'academy', S }); wallScreen(G, S, 12.3, y0 + 1.85, -36.24, 0, 2.6, 2.6, 'academy');
    wallScreen(G, deskScreen('XAU'), 6.4, y0 + 1.85, -36.24, 0, 2.0, 1.0, 'desk-XAU');
    single(G, lectern(), 17.6, y0, -34.3, 0); c.col.push({ x1: 17.2, z1: -34.6, x2: 18, z2: -34 });
    standAt(F, 't_ind', 18.4, -33.6, -0.5, 'Idle_Talking_Loop');
    // שורות שולחנות סמינר 1.6×0.6, שניים לכל שולחן, פונים צפונה
    const rows = []; for (const z of [-31.0, -28.2, -25.4]) for (const x of [6.6, 11.4, 16.2]) rows.push({ x, z, f: PI });
    const sem = deskRow(c, rows);
    seatAt(F, 't_struct', sem[3], 'Sitting_Idle_Loop'); seatAt(F, 't_risk', sem[8], 'Sitting_Nodding_Loop'); seatAt(F, 't_quiz', sem[13], 'Sitting_Idle02_Loop');
    glassWall(c, 2, -22.6, 22.6, -22.6, 9.0); glassWall(c, 2, -36.6, 2, -22.6);
    // ספרייה: מדפים לאורך הדרום ושולחנות קריאה עם מנורות
    const sh = []; for (let x = -21; x <= -5; x += 2.05) sh.push({ x, y: y0, z: -3.75, ry: PI }); place(G, bookshelf(7), sh); c.col.push({ x1: -22.2, z1: -4.1, x2: -3.9, z2: -3.2 });
    const sh2 = []; for (let z = -12.5; z <= -6; z += 2.05) sh2.push({ x: -22.9, y: y0, z, ry: PI / 2 }); place(G, bookshelf(11), sh2); c.col.push({ x1: -23.2, z1: -13.6, x2: -22.6, z2: -5 });
    meeting(c, -14, -8.6, 2.8, 1.1, 0, '#66503E', 2);
    place(G, template([[CYL(0.08, 0.09, 0.015, 20), MAT.metalDark(), [0, 0.008, 0]], [CYL(0.008, 0.008, 0.4, 8), MAT.metalDark(), [0, 0.2, 0]], [CYL(0.12, 0.09, 0.12, 20, 1, true), MAT.metalDark(), [0, 0.42, 0]], [CYL(0.085, 0.085, 0.004, 20), MAT.lightPanel(1.2), [0, 0.37, 0]]]), [{ x: -14.8, y: y0 + 0.74, z: -8.6 }, { x: -13.2, y: y0 + 0.74, z: -8.6 }], { shadow: false });
    // תאי לימוד לאורך החלון המזרחי: שולחן ומחיצות בד גבוהות
    const bo = []; for (let z = -19.5; z <= -6; z += 2.2) bo.push({ x: 22.0, z, f: PI / 2 });
    desks(c, bo.map(b => ({ ...b, x: 21.9 })), ['XAU'], { mon: false, chairFab: '#66503E' });
    place(G, template([[RB(0.04, 1.4, 0.8, 0.01), MAT.fabric('#a39a8a'), [0, 0.7, 0]]]), bo.slice(0, -1).map(b => ({ x: 22.0, y: y0, z: b.z + 1.1, ry: PI / 2 })), { shadow: true });
    rug(c, 4, -9, 5.6, 4.2, '#b9b3a6'); loungeSet(c, 4, -8.6, '#8A8F87', '#66503E');
    coffee(c, -16.4, -30.6);
    planters(c, [{ x: 22.6, z: -3.6 }, { x: -2, z: -3.6 }, { x: -22.6, z: -35 }]);
    F.lightsAt = [[12, -29, 14], [-14, -8, 9], [4, -9, 8], [20, -13, 7], [-8, -22, 8]];
  },
  // קומה 4: מחקר כמותי. ספסלי מחקר, קיר לוח מחיק, חדר מחשוב מאחורי זכוכית, חדר פרויקט
  4(c) {
    const { G, F, y0, cz } = c;
    slatWall(c, -6, 15, -36.4, 'oak', 1);
    const wb = whiteboard(); const wbm = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 2.1), new THREE.MeshStandardMaterial({ map: wb, roughness: 0.35, metalness: 0 })); wbm.position.set(1.6, y0 + 1.6, -36.25); G.add(wbm);
    merged(G, [[RB(9.8, 0.05, 0.1, 0.01), MAT.metal(), [1.6, y0 + 0.52, -36.22]], [RB(9.8, 0.04, 0.03, 0.006), MAT.metal(), [1.6, y0 + 2.67, -36.26]]]);
    const S = deptScreen('quant'); F.screens.push({ id: 'quant', S }); wallScreen(G, S, 11, y0 + 1.75, -36.24, 0, 2.4, 2.4, 'quant');
    rug(c, 4, -25, 13, 8, '#62686e');
    const bench = []; for (const x of [-1.2, 0.4, 2.0, 3.6, 5.2]) { bench.push({ x: x + 0.8, z: -25.6 + 0.4 + 0.2, f: PI }); bench.push({ x: x + 0.8, z: -25.6 - 0.4 + 0.2, f: 0 }); }
    const s = desks(c, bench, ['BTC', 'XAU', 'NQ', 'SPX', 'ETH', 'EUR', 'OIL', 'XAG', 'ILS', 'XAU'], { chairFab: '#52616C' });
    ['tm', 'quant', 'analog', 'replay', 'wf', 'dd', 'overfit', 'replic'].forEach((id, i) => seatAt(F, id, s[[0, 1, 2, 3, 5, 6, 8, 9][i]], ['Sitting_Idle_Loop', 'Sitting_Idle02_Loop', 'Sitting_Talking_Loop', 'Sitting_Nodding_Loop'][i % 4], { typing: i % 2 === 0 }));
    standAt(F, 'evo', -0.4, -34.6, PI - 0.3, 'Idle_Talking_Loop'); standAt(F, 'judge', 1.0, -34.4, PI + 0.35, 'Idle_FoldArms_Loop');
    // חדר מחשוב: זכוכית, 6 ארונות שרתים, דלת
    glassWall(c, 16.8, -37.5, 16.8, -27, 7.4); glassWall(c, 16.8, -27, 23.4, -27);
    place(G, rack(), [-36.4, -35.6, -34.8, -34.0, -33.2, -32.4].map(z => ({ x: 21.6, y: y0, z, ry: -PI / 2 }))); c.col.push({ x1: 21, z1: -36.8, x2: 22.2, z2: -32 });
    // חדר פרויקט בדרום
    glassWall(c, 0, -11.2, 12, -11.2, 1.0);
    const m = meeting(c, 6, -8.6, 3.2, 1.2, 0, '#52616C', 3);
    rug(c, -16.5, -9, 6, 4.4, '#a7a296'); loungeSet(c, -16.5, -8.6, '#b9ad97', '#52616C');
    coffee(c, -16.4, -30.6);
    planters(c, [{ x: 22.6, z: -20 }, { x: 22.6, z: -7 }, { x: -22.6, z: -35 }, { x: -4, z: -5.6 }]);
    F.lightsAt = [[3, -26, 14], [6, -8.6, 8], [19.5, -33, 6], [-16.5, -9, 8], [-8, -22, 8]];
  },
  // קומה 5: זיכרון וביצועים. ארכיון ארונות אגוז, קיר בריאות מערכת, 11 עמדות, פינת ישיבה
  5(c) {
    const { G, F, y0 } = c;
    slatWall(c, -6, 16, -36.4, 'walnut', 1);
    const S = deptScreen('memory'); F.screens.push({ id: 'memory', S }); wallScreen(G, S, 9.6, y0 + 1.75, -36.24, 0, 2.4, 2.4, 'memory');
    place(G, bookshelf(21, 'walnut'), [-4.6, -2.5, -0.4, 1.7, 3.8].map(x => ({ x, y: y0, z: -35.98, ry: 0 })));
    // ארכיון: שורות ארונות מתויקים
    const cab = []; for (const z of [-32.4, -30.6]) for (let x = -4.2; x <= 3.6; x += 1.24) cab.push({ x, y: y0, z, ry: z < -31 ? 0 : PI }); place(G, cabinet(), cab); c.col.push({ x1: -4.9, z1: -32.8, x2: 4.3, z2: -30.2 });
    rug(c, 6, -21.5, 15, 8, '#6e6a62');
    const pod = (x, z) => [{ x: x - 0.8, z: z + 0.4, f: PI }, { x: x + 0.8, z: z + 0.4, f: PI }, { x: x - 0.8, z: z - 0.4, f: 0 }, { x: x + 0.8, z: z - 0.4, f: 0 }];
    const a = desks(c, pod(2.4, -23.6), ['XAU', 'SPX', 'BTC', 'NQ'], { top: 'walnut' }), b = desks(c, pod(9.8, -23.6), ['EUR', 'OIL', 'ETH', 'ILS'], { top: 'walnut' });
    const r = desks(c, [{ x: 2.4, z: -17.4, f: PI }, { x: 6.1, z: -17.4, f: PI }, { x: 9.8, z: -17.4, f: PI }], ['XAG', 'XAU', 'SPX'], { top: 'walnut' });
    const ids = ['arch', 'lessons', 'mist', 'confirm', 'journal', 'accu', 'wts', 'bias', 'calib', 'edit', 'health'], all = [...a, ...b, ...r];
    ids.forEach((id, i) => seatAt(F, id, all[i], ['Sitting_Idle_Loop', 'Sitting_Idle02_Loop', 'Sitting_Nodding_Loop', 'Sitting_Talking_Loop'][i % 4], { typing: i % 3 === 0 }));
    glassWall(c, 15.6, -37.5, 15.6, -26, 7.0);
    meeting(c, 19.6, -31.5, 2.6, 1.1, PI / 2, '#66503E', 2);
    rug(c, -16.5, -9, 6, 4.4, '#a7a296'); loungeSet(c, -16.5, -8.6, '#8A8F87', '#66503E');
    coffee(c, -16.4, -30.6);
    planters(c, [{ x: 22.6, z: -20 }, { x: 22.6, z: -7 }, { x: -22.6, z: -35 }, { x: 4, z: -5.6 }]);
    F.lightsAt = [[6, -22, 14], [0, -31, 8], [19.6, -31, 7], [-16.5, -9, 8], [-8, -22, 8]];
  },
  // קומה 6: המועצה. שולחן אליפטי 5.5×2.2 עם 12 מושבים, קיר ראיות, אזור המתנה ויציאה למרפסת התצפית. בלי כס
  6(c) {
    const { G, F, y0, yc, cz } = c;
    slatWall(c, -6, 14, cz - 12.6, 'walnut', 1);
    const S = deptScreen('council'); F.screens.push({ id: 'council', S }); wallScreen(G, S, 4, y0 + 1.75, cz - 12.44, 0, 2.6, 2.6, 'council');
    wallScreen(G, centralLite(), -2.4, y0 + 1.75, cz - 12.44, 0, 2.6, 1.3, 'central'); wallScreen(G, deskScreen('XAU'), 10.4, y0 + 1.75, cz - 12.44, 0, 2.6, 1.3, 'desk-XAU');
    // תקרת לוחות אגוז מעל השולחן
    const sl = []; for (let x = -4; x <= 10; x += 0.2) sl.push({ x, y: yc - 0.25, z: cz - 1 }); place(G, template([[BOX(0.05, 0.12, 9), MAT.walnut(), [0, 0, 0]]]), sl, { shadow: false });
    rug(c, 3, cz - 1.2, 10, 6, '#8a8478');
    const tx = 3, tz = cz - 1.2, sh = new THREE.Shape(); sh.absellipse(0, 0, 2.75, 1.1, 0, PI * 2, false, 0);
    single(G, template([[slab(sh, 0.05, 0.012), MAT.walnut(), [0, 0.7, 0]], [CYL(0.36, 0.42, 0.68, 32), MAT.metalDark(), [-1.3, 0.34, 0]], [CYL(0.36, 0.42, 0.68, 32), MAT.metalDark(), [1.3, 0.34, 0]], [CYL(0.55, 0.55, 0.02, 32), MAT.metalDark(), [-1.3, 0.01, 0]], [CYL(0.55, 0.55, 0.02, 32), MAT.metalDark(), [1.3, 0.01, 0]]]), tx, y0, tz);
    const ch = [], seats = []; for (let k = 0; k < 12; k++) { const a = k / 12 * PI * 2; const px = tx + Math.cos(a) * 3.4, pz = tz + Math.sin(a) * 1.75, f = Math.atan2(tx - px, tz - pz); ch.push({ x: px, y: y0, z: pz, ry: f + PI }); seats.push({ x: px, z: pz, ry: f }); }
    place(G, taskChair('#66503E'), ch); c.col.push({ x1: tx - 2.8, z1: tz - 1.15, x2: tx + 2.8, z2: tz + 1.15 });
    seatAt(F, 'chair', seats[0], 'Sitting_Talking_Loop'); seatAt(F, 'super', seats[3], 'Sitting_Idle02_Loop'); seatAt(F, 'auditor', seats[8], 'Sitting_Nodding_Loop');
    // אזור המתנה ליד המעליות
    rug(c, -8.5, cz + 6.4, 5, 3.6, '#a7a296'); loungeSet(c, -8.5, cz + 6.8, '#b9ad97', '#24465E');
    // מרפסת תצפית: מרצפת הטרסה, ספסלים ואדניות, מעקה זכוכית 1.1 מטר בקצה
    const p5 = planOf(5), dz2 = TOWER.cz + p5.oz + p5.d / 2;
    place(G, template([[RB(1.8, 0.45, 0.48, 0.02), MAT.stoneOut(), [0, 0.225, 0]], [RB(1.8, 0.04, 0.5, 0.006), MAT.oak(), [0, 0.47, 0]]]), [{ x: -5, y: y0 - 0.02, z: dz2 - 2.2 }, { x: 5, y: y0 - 0.02, z: dz2 - 2.2 }]);
    c.col.push({ x1: -24, z1: dz2 - 0.35, x2: 24, z2: dz2 + 0.4 }, { x1: -5.95, z1: dz2 - 2.5, x2: -4.05, z2: dz2 - 1.9 }, { x1: 4.05, z1: dz2 - 2.5, x2: 5.95, z2: dz2 - 1.9 });
    // שולי המרפסת במזרח, במערב ובצפון: מעקה בקצה התכנית של קומה 5
    const zN = TOWER.cz + p5.oz - p5.d / 2; c.col.push({ x1: -24.4, z1: zN, x2: -23.6, z2: dz2 }, { x1: 23.6, z1: zN, x2: 24.4, z2: dz2 }, { x1: -24, z1: zN - 0.4, x2: 24, z2: zN + 0.35 });
    F.outside = { z1: cz + 13, z2: dz2, x1: -23.5, x2: 23.5 };
    coffee(c, -16.4, cz - 8.6);
    planters(c, [{ x: 19, z: cz - 11.6 }, { x: 19, z: cz + 11.4 }, { x: -6, z: cz + 11.4 }, { x: 12, z: cz + 11.4 }], 0.7);
    F.lightsAt = [[3, tz, 14], [4, cz - 10, 8], [-8.5, cz + 6, 7], [-8, -22, 8]];
  },
};
// שורת שולחנות סמינר: שני מושבים לכל שולחן
function deskRow(c, list) {
  const { G, y0, col } = c, seats = [];
  place(G, desk({ w: 1.6, d: 0.6 }), list.map(d => ({ x: d.x, y: y0, z: d.z, ry: d.f })));
  const ch = []; list.forEach(d => { for (const s of [-0.4, 0.4]) { const sx = d.x + s, sz = d.z - Math.cos(d.f) * 0.55; ch.push({ x: sx, y: y0, z: sz, ry: d.f + PI }); seats.push({ x: sx, z: sz, ry: d.f }); } });
  place(G, taskChair('#66503E'), ch); list.forEach(d => col.push({ x1: d.x - 0.82, z1: d.z - 0.32, x2: d.x + 0.82, z2: d.z + 0.32 }));
  return seats;
}
// פינת קפה: דלפק אגוז עם משטח שיש, מכונה, כוסות
function coffee(c, x, z) {
  single(c.G, template([[RB(3.2, 1.05, 0.65, 0.02), MAT.walnut(), [0, 0.525, 0]], [RB(3.28, 0.04, 0.72, 0.008), MAT.marble(), [0, 1.07, 0]], [RB(0.5, 0.42, 0.42, 0.02), MAT.metal(), [-0.9, 1.3, -0.08]], [CYL(0.045, 0.04, 0.1, 16), MAT.wall(), [0.2, 1.14, 0.05]], [CYL(0.045, 0.04, 0.1, 16), MAT.wall(), [0.4, 1.14, 0.12]]]), x, c.y0, z);
  c.col.push({ x1: x - 1.65, z1: z - 0.36, x2: x + 1.65, z2: z + 0.36 });
}
// לוח מחיק: שרטוט שיטה בכתב יד, מסומן כשרטוט לדיון ולא כתוצאה
function whiteboard() {
  const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 448; const x = cv.getContext('2d');
  x.fillStyle = '#f4f5f3'; x.fillRect(0, 0, 2048, 448); x.strokeStyle = '#24465E'; x.lineWidth = 5; x.lineCap = 'round';
  // ציר זמן walk-forward
  for (let k = 0; k < 4; k++) { const y = 90 + k * 70, s = 80 + k * 140; x.strokeRect(s, y - 22, 560, 44); x.fillStyle = 'rgba(50,124,131,.25)'; x.fillRect(s + 560, y - 22, 180, 44); x.strokeRect(s + 560, y - 22, 180, 44); }
  x.font = '500 40px "Segoe Print","Comic Sans MS",Heebo'; x.fillStyle = '#24465E'; x.direction = 'rtl'; x.textAlign = 'right';
  x.fillText('walk-forward: אימון → מבחן, חלון נע', 1960, 80); x.fillText('בלי מבט לעתיד · זרע קבוע · גרסת נתונים', 1960, 150);
  x.strokeStyle = '#B44444'; x.beginPath(); x.moveTo(1180, 380); x.bezierCurveTo(1300, 250, 1420, 330, 1500, 260); x.bezierCurveTo(1580, 200, 1700, 300, 1900, 210); x.stroke();
  x.fillStyle = '#52616C'; x.font = '400 30px Heebo'; x.fillText('שרטוט לדיון, לא תוצאה', 1960, 425);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// תמונת שוק מוקטנת לקיר הראיות: אותו מסך מרכזי של קומה 0, משותף
let _central = null;
function centralLite() { return _central || (_central = centralScreen()); }

// ---------- תוספות לכל קומה: עמודי מסכים, איורי שוק, ארונות ושולחן עבודה ----------
// כל תוספת מחפשת מקום פנוי: לא על ריהוט קיים (לפי ההתנגשויות), לא ליד סוכן, לא בלובי המעלית ולא בפינות המעוגלות.
const EXTRA_SET = {
  1: [[['heat'], ['lots']], [['liq', 'XAU'], ['liq', 'BTC']]], 2: [[['liq', 'XAU'], ['lots']], [['heat'], ['liq', 'XAG']]], 3: [[['heat'], ['lots']], [['liq', 'BTC'], ['liq', 'ETH']]],
  4: [[['liq', 'BTC'], ['heat']], [['lots'], ['liq', 'ETH']]], 5: [[['liq', 'ETH'], ['lots']], [['heat'], ['liq', 'XAU']]], 6: [[['heat'], ['liq', 'XAU']], [['lots'], ['liq', 'BTC']]] };
const _extra = new Map();
function extraS(kind, id) { const k = kind + (id || ''); if (!_extra.has(k)) _extra.set(k, extraScreen(kind, id)); return _extra.get(k); }
function freeSpot(c, w, d, pref, clear = 0.9) {
  const { F, col, p, X1, X2, Z1, Z2, cz } = c, spots = Object.values(F.spots), r = p.r + 1.5;
  const lobby = { x1: CORE.x1 - 1, z1: CORE.z1 - 1.5, x2: CORE.x2 + 4.6, z2: CORE.z2 + 1.5 };
  const hit = (a, b) => a.x1 < b.x2 && a.x2 > b.x1 && a.z1 < b.z2 && a.z2 > b.z1;
  let best = null;
  for (let x = X1 + 2.6; x <= X2 - 2.6; x += 0.5) for (let z = Z1 + 2.6; z <= Z2 - 2.6; z += 0.5) {
    const R = { x1: x - w / 2 - clear, z1: z - d / 2 - clear, x2: x + w / 2 + clear, z2: z + d / 2 + clear };
    // פינות מעוגלות
    const ex = Math.max(0, Math.abs(x) - (X2 - r)), ez = Math.max(0, Math.abs(z - cz) - (p.d / 2 - r)); if (ex > 0 && ez > 0 && Math.hypot(ex, ez) > 1.2) continue;
    if (hit(R, lobby) || col.some(q => hit(R, q)) || spots.some(sp => sp.x > R.x1 - 1 && sp.x < R.x2 + 1 && sp.z > R.z1 - 1 && sp.z < R.z2 + 1)) continue;
    const dd = Math.hypot(x - pref[0], z - pref[1]); if (!best || dd < best.d) best = { x, z, d: dd };
  }
  return best;
}
// עמוד מסכים עצמאי: רגל אבן, גב אגוז, שני מסכים זה מעל זה
function totem(c, x, z, ry, A, B, names) {
  const { G, y0, col } = c, P = [[RB(1.5, 0.08, 0.5, 0.02), MAT.stoneOut(), [0, 0.04, 0]], [RB(1.36, 2.1, 0.1, 0.01), MAT.walnut(), [0, 1.13, -0.02]], [RB(0.3, 0.6, 0.16, 0.01), MAT.metalDark(), [0, 0.38, 0]]];
  P.push([RB(1.3, 0.7, 0.05, 0.008), MAT.metalDark(), [0, 1.72, 0.05]], [RB(1.3, 0.7, 0.05, 0.008), MAT.metalDark(), [0, 0.98, 0.05]]);
  single(G, template(P), x, y0, z, ry);
  [[A, 1.72], [B, 0.98]].forEach(([S, h], i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.62), screenMat(S.t)); m.position.set(x + Math.sin(ry) * 0.08, y0 + h, z + Math.cos(ry) * 0.08); m.rotation.y = ry; m.userData.screen = names[i]; G.add(m); c.F.screens.push({ id: names[i], S }); });
  const hz = Math.abs(Math.sin(ry)) > 0.5; col.push(hz ? { x1: x - 0.3, z1: z - 0.8, x2: x + 0.3, z2: z + 0.8 } : { x1: x - 0.8, z1: z - 0.3, x2: x + 0.8, z2: z + 0.3 });
}
// איור ממוסגר על קיר: מסגרת אגוז, פספרטו, איור
function framed(c, x, y, z, ry, tex) {
  const { G } = c, w = 0.96, h = 1.28, fr = new THREE.Mesh(RB(w + 0.1, h + 0.1, 0.04, 0.008), MAT.walnut()); fr.position.set(x, y, z); fr.rotation.y = ry; G.add(fr);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 })); m.position.set(x + Math.sin(ry) * 0.022, y, z + Math.cos(ry) * 0.022); m.rotation.y = ry; G.add(m);
}
const axisRy = (dx, dz) => Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? PI / 2 : -PI / 2) : (dz > 0 ? 0 : PI);
function extras(c, n) {
  const { F, G, y0, cz, X2, Z2 } = c, e = F.spawn, set = EXTRA_SET[n]; if (!set) return;
  // שני עמודי מסכים: אחד מול המעליות, אחד במרכז הקומה. המסכים פונים לכיוון הלובי
  const prefs = [[e.x + 6.5, e.z + 0.5], [4, cz + 5]];
  set.forEach(([a, b], i) => { const q = freeSpot(c, 1.6, 0.6, prefs[i]); if (!q) return; const ry = Math.atan2(e.x - q.x, e.z - q.z);
    totem(c, q.x, q.z, ry, extraS(...a), extraS(...b), ['x-' + a.join(''), 'x-' + b.join('')]); });
  // איורי שוק שורי ודובי על הקיר הדרומי של הליבה, ליד המעליות
  framed(c, CORE.x2 - 1.6, y0 + 1.6, CORE.z2 + 0.03, 0, posterTex(true)); framed(c, CORE.x2 - 3.0, y0 + 1.6, CORE.z2 + 0.03, 0, posterTex(false));
  // שורת ארונות ושולחן עבודה משותף במקום הפנוי הגדול ביותר בצד הדרומי-מזרחי
  const cb = freeSpot(c, 3.8, 0.6, [X2 - 6, Z2 - 4]);
  if (cb) { const ry = axisRy(-(cb.x - 0), -(cb.z - cz)), ax = Math.cos(ry), az = -Math.sin(ry);
    place(G, cabinet(), [-1.25, 0, 1.25].map(t => ({ x: cb.x + ax * t, y: y0, z: cb.z + az * t, ry })));
    const hz = Math.abs(Math.sin(ry)) > 0.5; c.col.push(hz ? { x1: cb.x - 0.35, z1: cb.z - 1.9, x2: cb.x + 0.35, z2: cb.z + 1.9 } : { x1: cb.x - 1.9, z1: cb.z - 0.35, x2: cb.x + 1.9, z2: cb.z + 0.35 }); }
  const tb = freeSpot(c, 2.6, 2.2, [X2 - 7, Z2 - 9]);
  if (tb) meeting(c, tb.x, tb.z, 2.2, 1.0, 0, n === 6 ? '#66503E' : '#3F4A54', 2);
}
