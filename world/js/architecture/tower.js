// International Exchange Tower (סעיף 15). בסיס 48×36 מטר, קומת קרקע 8 מטר, שש קומות של 4.4 מטר, גובה כולל כ-39 מטר.
// פרופיל מדורג: קומות 0–3 בתכנית מלאה, 4–5 נסוגות 3 מטר בדרום עם טרסה ירוקה, 6 נסוגה מכל הצדדים עם מרפסת תצפית.
// חזית: רצועת ספנדרל 0.9 מטר + זכוכית פנורמית 3.5 מטר בכל קומה, משקופים אנכיים כל 1.5 מטר, סנפירי מתכת בצדי מזרח ומערב.
// בסיס: עמודי אבן כל 6 מטר, חזית זכוכית נסוגה, כניסה מרכזית ברוחב 5 מטר עם חופה, ושלט אותיות מתכת על רצועת האבן.
import * as THREE from '../../vendor/three.bundle.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { roundedRectShape, slab, perimeter, RB, CYL, template, place, single } from './kit.js';
import { MAT, C } from '../rendering/palette.js';
import { planter } from './furniture.js';

export const TOWER = { cx: 0, cz: -20, w: 48, d: 36, r: 6 };
// גבהי קומות: y תחתון לכל קומה
export const LEVELS = (() => { const L = [{ y: 0, h: 8 }]; for (let i = 1; i <= 6; i++) L.push({ y: 8 + (i - 1) * 4.4, h: 4.4 }); return L; })();
export const ROOF_Y = LEVELS[6].y + LEVELS[6].h; // 34.4
// רצפה גמורה של כל קומה: קומה 0 ב-0.13, עליונות 0.92 מעל תחתית הקומה (רצועת הספנדרל היא עובי התקרה והרצפה)
export const FFL = i => i === 0 ? 0.13 : LEVELS[i].y + 0.92;
// תכנית לכל קומה: רוחב, עומק, רדיוס פינה והסטה צפונה
const PLAN = [
  { w: 48, d: 36, r: 6, oz: 0 }, { w: 48, d: 36, r: 6, oz: 0 }, { w: 48, d: 36, r: 6, oz: 0 }, { w: 48, d: 36, r: 6, oz: 0 },
  { w: 48, d: 33, r: 6, oz: -1.5 }, { w: 48, d: 33, r: 6, oz: -1.5 }, { w: 40, d: 26, r: 8, oz: -3 },
];
export const planOf = i => PLAN[i];
// ליבת המעליות: מערב התכנית, דלתות פונות מזרחה אל האולם
export const CORE = { x1: -19.6, x2: -13.2, z1: -28.5, z2: -15.5 };

const stoneBand = () => MAT.stoneOut();
const spandrelM = () => new THREE.MeshStandardMaterial({ color: '#d3d0c8', roughness: 0.7, metalness: 0 });

// משטח גאומטריה של חזית זכוכית לאורך היקף, בגובה נתון
function ribbon(pts, cx, cz, y0, y1, inset = 0, skip = null) {
  const pos = [], nor = [], uv = []; let u = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length]; const ax = cx + a.x, az = cz + a.z, bx = cx + b.x, bz = cz + b.z;
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < 1e-4) continue; if (skip && skip((ax + bx) / 2, (az + bz) / 2)) { u += L; continue; } const nx = -dz / L, nz = dx / L;
    const ix = -nx * inset, iz = -nz * inset;
    const q = [[ax + ix, y0, az + iz], [bx + ix, y0, bz + iz], [bx + ix, y1, bz + iz], [ax + ix, y1, az + iz]];
    for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...q[k]); nor.push(nx, 0, nz); uv.push(k === 1 || k === 2 ? u + L : u, k >= 2 ? y1 : y0); }
    u += L;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g;
}
// נקודות ההיקף בקואורדינטות מקומיות (x, z), ממורכזות + הסטה
function ring(p, step) { const sh = roundedRectShape(p.w, p.d, p.r); return perimeter(sh, step).map(q => ({ x: q.x, z: q.z + p.oz })); }

// טקסט שלט: אותיות מתכת כהה על אבן, ב-canvas חד ברזולוציה גבוהה
function signTex(text, sub) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 256; const x = c.getContext('2d');
  x.clearRect(0, 0, 2048, 256); x.fillStyle = '#2f3740'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let fs = 104; do { x.font = `600 ${fs}px "Heebo","Segoe UI",Arial`; x.letterSpacing = '12px'; fs -= 4; } while (x.measureText(text).width > 1900 && fs > 40); x.fillText(text, 1024, 104);
  x.font = '500 50px "Heebo","Segoe UI",Arial'; x.fillStyle = '#5a6670'; x.letterSpacing = '8px'; x.fillText(sub, 1024, 204);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// תקרה של קומה עליונה שנראית מבחוץ: לוחות אור לינאריים חמים (קומות שלא נטענו מבפנים)
function ceilingTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#ece9e2'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#fff6e6'; for (let i = 0; i < 4; i++) x.fillRect(40 + i * 128, 0, 22, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

export function buildTower(scene, W, opts = {}) {
  const T = TOWER, G = new THREE.Group(); G.name = 'tower'; scene.add(G);
  const metal = MAT.metal(), dark = MAT.metalDark(), glass = MAT.facadeGlass(), spM = spandrelM();
  const shellGeos = [], mullItems = [], finItems = [], glassGeos = [], bandGeos = [], slabGeos = [], ceilGeos = [], deckGeos = [], railGeos = [], railTop = [];
  // ---- קומות עליונות 1–6 ----
  for (let i = 1; i <= 6; i++) {
    const p = PLAN[i], L = LEVELS[i], sh = roundedRectShape(p.w, p.d, p.r), pts = ring(p, 1.5);
    // רצועת ספנדרל: גוש מקיף בגובה 0.9, בולט 8 ס"מ מקו הזכוכית
    // עליון הרצועה ב-0.90, 2 ס״מ מתחת לרצפת הפנים, כדי שלא תכסה אותה
    const band = slab(roundedRectShape(p.w + 0.16, p.d + 0.16, p.r + 0.08), 0.86, 0.02); band.translate(T.cx, L.y, T.cz + p.oz); bandGeos.push(band);
    // קומה 6: דלת למרפסת התצפית במרכז החזית הדרומית
    const bal = i === 6 ? (mx, mz) => Math.abs(mx - T.cx) < 1.4 && mz > T.cz + p.oz : null;
    glassGeos.push(ribbon(pts, T.cx, T.cz, L.y + 0.9, L.y + L.h - 0.02, 0, bal));
    // משקופים: בכל נקודת היקף, מופנים לפי הנורמל
    pts.forEach((a, k) => { const b = pts[(k + 1) % pts.length]; if (bal && bal(T.cx + (a.x + b.x) / 2, T.cz + (a.z + b.z) / 2) && bal(T.cx + a.x, T.cz + a.z)) return; const ang = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2; mullItems.push({ x: T.cx + a.x, y: L.y + 0.9 + (L.h - 0.9) / 2, z: T.cz + a.z, ry: ang }); });
    // סנפירים על הקירות הישרים של מזרח ומערב, קומות 1–5
    if (i <= 5) for (const s of [-1, 1]) for (let z = -p.d / 2 + p.r + 1.5; z <= p.d / 2 - p.r - 1.5; z += 3) finItems.push({ x: T.cx + s * (p.w / 2 + 0.24), y: L.y + L.h / 2 + 0.45, z: T.cz + p.oz + z, ry: Math.PI / 2 });
    // תקרה ורצפה פנימיות שנראות דרך הזכוכית
    const ce = new THREE.ShapeGeometry(roundedRectShape(p.w - 0.4, p.d - 0.4, p.r - 0.2)); ce.rotateX(Math.PI / 2); ce.translate(T.cx, L.y + L.h - 0.05, T.cz + p.oz); shellGeos[i] = { ce };
    const fl = new THREE.ShapeGeometry(roundedRectShape(p.w - 0.4, p.d - 0.4, p.r - 0.2)); fl.rotateX(-Math.PI / 2); fl.translate(T.cx, L.y + 0.92, T.cz + p.oz); shellGeos[i].fl = fl;
    // טרסה: אם הקומה הקודמת גדולה יותר, הגג שלה הוא מרפסת עם מעקה זכוכית 1.1 מטר ואדניות
    const pb = PLAN[i - 1];
    if (pb.d > p.d || pb.w > p.w) {
      // מרצפת מוגבהת בגובה רצפת הקומה, כך שיוצאים למרפסת בלי מדרגה
      const dsh = roundedRectShape(pb.w + 0.16, pb.d + 0.16, pb.r + 0.08);
      // חור בגודל הקומה: המרפסת היא טבעת בלבד, כדי שלא תכסה את רצפת הפנים
      dsh.holes.push(new THREE.Path(roundedRectShape(p.w - 0.1, p.d - 0.1, p.r).getPoints(12).map(q => new THREE.Vector2(q.x, q.y - (p.oz - pb.oz))).reverse()));
      const dk = slab(dsh, 0.86, 0.02); dk.translate(T.cx, L.y, T.cz + pb.oz); deckGeos.push(dk);
      const rp = ring(pb, 1.5); railGeos.push(ribbon(rp, T.cx, T.cz, L.y + 0.92, L.y + 2.02, 0.12));
      rp.forEach((a, k) => { const b = rp[(k + 1) % rp.length]; railTop.push({ a, b, y: L.y + 2.02 }); });
    }
  }
  // ---- קומת קרקע: חזית זכוכית נסוגה 1.4 מטר, עמודי אבן, רצועת אבן עליונה ----
  {
    const p = PLAN[0], L = LEVELS[0], inner = { ...p, w: p.w - 2.8, d: p.d - 2.8, r: p.r - 1.4 };
    const ipts = ring(inner, 1.5);
    // פתח הכניסה: מסירים 5 מטר במרכז החזית הדרומית
    const door = (mx, mz) => (Math.abs(mx - T.cx) < 2.5 && mz > T.cz) || (mx > T.cx + 20 && Math.abs(mz - T.cz) < 1.3);
    glassGeos.push(ribbon(ipts, T.cx, T.cz, 0.12, L.h - 1.0, 0, door));
    ipts.forEach((a, k) => { const b = ipts[(k + 1) % ipts.length]; if (door(T.cx + a.x, T.cz + a.z)) return; mullItems.push({ x: T.cx + a.x, y: (L.h - 0.9) / 2 + 0.06, z: T.cz + a.z, ry: Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2, tall: true }); });
    const fascia = slab(roundedRectShape(p.w + 0.3, p.d + 0.3, p.r + 0.15), 1.0, 0.03); fascia.translate(T.cx, L.h - 1.0, T.cz); bandGeos.push(fascia);
    const soffit = new THREE.ShapeGeometry(roundedRectShape(p.w + 0.2, p.d + 0.2, p.r)); soffit.rotateX(Math.PI / 2); soffit.translate(T.cx, L.h - 1.0, T.cz); ceilGeos.push(soffit);
    // עמודים: 0.7×0.7 מעוגלים, לאורך הצדדים הישרים כל 6 מטר
    const cols = [];
    for (let x = -18; x <= 18; x += 6) for (const s of [-1, 1]) cols.push({ x: T.cx + x, z: T.cz + s * (p.d / 2 - 0.45) });
    for (let z = -12; z <= 12; z += 6) for (const s of [-1, 1]) cols.push({ x: T.cx + s * (p.w / 2 - 0.45), z: T.cz + z });
    // הכניסה: בלי עמוד במרכז, עמודים מסגרים את הפתח
    const colsF = cols.filter(c => !(Math.abs(c.x - T.cx) < 0.5 && c.z > T.cz));
    place(G, template([[RB(0.7, L.h - 1.0, 0.7, 0.06, 3), MAT.stoneOut(), [0, (L.h - 1.0) / 2, 0]], [RB(0.78, 0.12, 0.78, 0.02), dark, [0, 0.06, 0]]]), colsF.map(c => ({ ...c, y: 0 })));
    colsF.forEach(c => W.colliders.push({ x1: c.x - 0.45, z1: c.z - 0.45, x2: c.x + 0.45, z2: c.z + 0.45 }));
    W.towerColumns = colsF;
    // רצפת הארקדה: אבן, בין הזכוכית לעמודים
    const arc = new THREE.ShapeGeometry(roundedRectShape(p.w + 0.3, p.d + 0.3, p.r + 0.15)); arc.rotateX(-Math.PI / 2); arc.translate(T.cx, 0.12, T.cz);
    const am = new THREE.Mesh(arc, MAT.paving()); am.receiveShadow = true; G.add(am);
    // מדרגה/סף לאורך הבסיס
    const plinth = slab(roundedRectShape(p.w + 0.6, p.d + 0.6, p.r + 0.3), 0.09, 0.01); // עליונו ב-0.11, מתחת לרצפות הפנים
    plinth.translate(T.cx, 0, T.cz); bandGeos.push(plinth);
  }
  // ---- כניסה ראשית: פורטל 5 מטר, גובה 5.4, חופה מקורה בזכוכית על קורות מתכת ----
  {
    const zf = T.cz + PLAN[0].d / 2 - 1.4, ez = zf;
    const P = [];
    // מסגרת הפורטל
    P.push([RB(0.22, 5.6, 0.4, 0.02), dark, [-2.6, 2.8, 0]], [RB(0.22, 5.6, 0.4, 0.02), dark, [2.6, 2.8, 0]], [RB(5.42, 0.3, 0.4, 0.02), dark, [0, 5.55, 0]]);
    // דלתות הזזה: 4 כנפיים עם ידיות אנכיות, ומשקוף מעל
    for (let k = 0; k < 4; k++) { const x = -1.88 + k * 1.25; P.push([RB(0.05, 2.5, 0.06, 0.008), dark, [x - 0.6, 1.25, 0.02]], [RB(0.03, 1.0, 0.04, 0.01), metal, [x + (k < 2 ? 0.5 : -0.5), 1.1, 0.1]]); }
    P.push([RB(5.0, 0.08, 0.1, 0.01), dark, [0, 2.54, 0.02]], [RB(5.0, 0.06, 0.1, 0.01), dark, [0, 0.03, 0.02]]);
    single(G, template(P), T.cx, 0.12, ez);
    // חופה: 7×4.2 מטר, בגובה 5.6, קורות מתכת, זכוכית מעל, תאורה שקועה
    const cz0 = ez + 2.1, cy = 5.75, Pc = [];
    Pc.push([RB(7.2, 0.22, 4.3, 0.03), MAT.wall(), [0, cy, cz0]], [RB(7.3, 0.08, 4.4, 0.02), dark, [0, cy + 0.15, cz0]]);
    for (const x of [-3.2, 3.2]) Pc.push([RB(0.16, cy, 0.16, 0.02), dark, [x, cy / 2, cz0 + 1.9]]);
    for (let k = 0; k < 4; k++) Pc.push([CYL(0.09, 0.09, 0.01, 20), MAT.lightPanel(1.4), [-2.4 + k * 1.6, cy - 0.115, cz0 + 0.6]]);
    single(G, template(Pc), T.cx, 0, 0);
    W.colliders.push({ x1: T.cx - 3.3, z1: cz0 + 1.8, x2: T.cx - 3.1, z2: cz0 + 2.0 }, { x1: T.cx + 3.1, z1: cz0 + 1.8, x2: T.cx + 3.3, z2: cz0 + 2.0 });
    W.entrance = { x: T.cx, z: ez, width: 5 };
    // שלט: אותיות על רצועת האבן מעל החופה
    const st = signTex('INTERNATIONAL EXCHANGE TOWER', 'MULTIDESK · INTERNATIONAL EXCHANGE DISTRICT');
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 0.95), new THREE.MeshStandardMaterial({ map: st, transparent: true, roughness: 0.45, metalness: 0.6 }));
    sg.position.set(T.cx, LEVELS[0].h - 0.5, T.cz + PLAN[0].d / 2 + 0.2); G.add(sg);
  }
  // ---- יציאה לגן: דלת בצד מזרח, 2.2 מטר, מסגרת מתכת כהה, כנפיים הזזה פתוחות לצדדים ----
  {
    const ex = T.cx + PLAN[0].w / 2 - 1.4, P = [];
    P.push([RB(0.3, 3.2, 0.16, 0.02), dark, [0, 1.6, -1.25]], [RB(0.3, 3.2, 0.16, 0.02), dark, [0, 1.6, 1.25]], [RB(0.3, 0.24, 2.66, 0.02), dark, [0, 3.2, 0]]);
    P.push([RB(0.3, 3.8, 0.16, 0.02), dark, [0, 5.1, -1.25]], [RB(0.3, 3.8, 0.16, 0.02), dark, [0, 5.1, 1.25]]);
    for (const s of [-1, 1]) P.push([RB(0.03, 3.0, 1.1, 0.005), MAT.glass(false), [-0.12, 1.6, s * 1.85]], [RB(0.05, 3.06, 0.05, 0.006), dark, [-0.12, 1.6, s * 1.3]]);
    single(G, template(P), ex, 0.12, T.cz);
    glassGeos.push(ribbon([{ x: 0, z: -1.25 }, { x: 0, z: 1.25 }], ex, T.cz, 3.32, LEVELS[0].h - 1.0)); // קורת זכוכית מעל הדלת, שני הכיוונים
  }
  // ---- גג: מעקה, להב גג מרחף, מבנה טכני מוסתר ----
  {
    const p = PLAN[6], y = ROOF_Y;
    const roof = slab(roundedRectShape(p.w + 0.16, p.d + 0.16, p.r + 0.08), 0.6, 0.02); roof.translate(T.cx, y, T.cz + p.oz); bandGeos.push(roof);
    const blade = slab(roundedRectShape(p.w + 4, p.d + 4, p.r + 2), 0.35, 0.03); blade.translate(T.cx, y + 3.4, T.cz + p.oz);
    const bm = new THREE.Mesh(blade, MAT.wall()); bm.castShadow = true; bm.receiveShadow = true; G.add(bm);
    const under = new THREE.ShapeGeometry(roundedRectShape(p.w + 4, p.d + 4, p.r + 2)); under.rotateX(Math.PI / 2); under.translate(T.cx, y + 3.39, T.cz + p.oz); ceilGeos.push(under);
    const posts = []; for (let x = -16; x <= 16; x += 8) for (const s of [-1, 1]) posts.push({ x: T.cx + x, z: T.cz + p.oz + s * (p.d / 2 + 1.2), y: y + 0.6 });
    place(G, template([[CYL(0.09, 0.09, 2.8, 16), dark, [0, 1.4, 0]]]), posts);
    const mech = RB(14, 2.4, 9, 0.05); const mm = new THREE.Mesh(mech, MAT.wall2()); mm.position.set(T.cx - 4, y + 1.8, T.cz + p.oz - 3); mm.castShadow = true; G.add(mm);
  }
  // ---- איחוד ----
  const add = (geos, m, sh = true) => { if (!geos.length) return null; const me = new THREE.Mesh(mergeGeometries(geos.map(g => g.index ? g.toNonIndexed() : g).map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; })), m); me.castShadow = sh; me.receiveShadow = true; G.add(me); return me; };
  add(bandGeos, spM); add(deckGeos, MAT.paving());
  const cm = new THREE.MeshStandardMaterial({ color: '#ffffff', map: ceilingTex(), roughness: 0.9, emissive: '#fff3df', emissiveIntensity: 0.18, side: THREE.DoubleSide }); cm.map.repeat.set(0.25, 0.25);
  add(ceilGeos, cm, false); add(slabGeos, MAT.pavingIn(), false);
  // תקרה ורצפה של כל קומה עליונה כרשת נפרדת: הקומה הפעילה מסתירה אותן ומציגה את הפנים המלא שלה
  W.floorShells = [];
  shellGeos.forEach((sg, i) => { if (!sg) return; const c = new THREE.Mesh(sg.ce, cm), f = new THREE.Mesh(sg.fl, MAT.pavingIn()); f.receiveShadow = true; G.add(c, f); W.floorShells[i] = [c, f]; });
  const gm = add(glassGeos, glass, false); gm.renderOrder = 3; W.facadeGlass = gm;
  const rg = add(railGeos, MAT.glass(false), false); if (rg) rg.renderOrder = 3;
  // משקופים: 0.06×H×0.16, זהה לכל הקומות הרגילות; בקומת הקרקע גבוהים
  place(G, template([[new THREE.BoxGeometry(0.06, 3.5, 0.16), metal, [0, 0, 0]]]), mullItems.filter(m => !m.tall), { shadow: false });
  place(G, template([[new THREE.BoxGeometry(0.08, 6.9, 0.18), dark, [0, 0, 0]]]), mullItems.filter(m => m.tall), { shadow: false });
  place(G, template([[RB(0.08, 4.0, 0.46, 0.012), metal, [0, 0, 0]]]), finItems);
  // מעקה: מאחז ידיים עליון
  const rt = []; for (const s of railTop) { const L = Math.hypot(s.b.x - s.a.x, s.b.z - s.a.z); if (L < 0.01) continue; const g = RB(L, 0.05, 0.06, 0.01); g.rotateY(Math.atan2(-(s.b.z - s.a.z), s.b.x - s.a.x)); g.translate(T.cx + (s.a.x + s.b.x) / 2, s.y, T.cz + (s.a.z + s.b.z) / 2); rt.push(g); }
  add(rt, metal, false);
  // אדניות בטרסות: עלווה נמוכה לאורך המעקה הדרומי של קומה 4, ומרפסת התצפית של 6
  const pl = []; for (let x = -20; x <= 20; x += 3.2) pl.push({ x: T.cx + x, z: T.cz + PLAN[3].d / 2 - 1.2, y: LEVELS[4].y + 0.92 });
  place(G, planter(0.5, 0.6), pl);
  // ליבת מעליות שבולטת מעל הגג
  const core = new THREE.Mesh(RB(CORE.x2 - CORE.x1, 3.2, CORE.z2 - CORE.z1, 0.04), MAT.wall2()); core.position.set((CORE.x1 + CORE.x2) / 2, ROOF_Y + 2.2, (CORE.z1 + CORE.z2) / 2); core.castShadow = true; G.add(core);
  // חיץ התנגשות: קווי הזכוכית של קומת הקרקע, חוץ מהכניסה
  const p0 = PLAN[0], ix = p0.w / 2 - 1.4, iz = p0.d / 2 - 1.4;
  W.colliders.push({ x1: T.cx - ix - 0.15, z1: T.cz - iz - 0.15, x2: T.cx - ix + 0.15, z2: T.cz + iz + 0.15 }, { x1: T.cx + ix - 0.15, z1: T.cz - iz - 0.15, x2: T.cx + ix + 0.15, z2: T.cz - 1.25 }, { x1: T.cx + ix - 0.15, z1: T.cz + 1.25, x2: T.cx + ix + 0.15, z2: T.cz + iz + 0.15 },
    { x1: T.cx - ix, z1: T.cz - iz - 0.15, x2: T.cx + ix, z2: T.cz - iz + 0.15 }, { x1: T.cx - ix, z1: T.cz + iz - 0.15, x2: T.cx - 2.6, z2: T.cz + iz + 0.15 }, { x1: T.cx + 2.6, z1: T.cz + iz - 0.15, x2: T.cx + ix, z2: T.cz + iz + 0.15 });
  W.tower = G; return G;
}
