// קומה 0: Exchange Hall (סעיף 16). חלל בגובה כפול, 8 מטר ברוטו, תקרה פנימית ב-6.9.
// לובי בדרום (z −3.4 עד −11) עם דלפק קבלה 4.5×0.9, שערי כניסה, פינת המתנה וקיר עץ עם שם המתחם.
// אולם האנליסטים כ-30×24 (x −13..15, z −11..−35): 12 עמדות ב-2 שורות, מרווח של 1.6 מטר בין שולחנות, מסך מרכזי 12×3.2 על הקיר הצפוני,
// שולחן דיון אליפטי מול המסך. מזרח: חדר ישיבות פתוח, טרקלין ליד החלונות ויציאה לגן. מערב: ליבת מעליות, 4 דלתות 1.1×2.4 שפונות מזרחה, ופינת קפה.
// תקרת לוחות אלון מעל האולם עם תאורה עקיפה בשוליים, מנורות תלויות ליניאריות מעל העמדות. אין ניאון, אין הולוגרמות.
import * as THREE from '../../vendor/three.bundle.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { RB, CYL, BOX, template, place, single, roundedRectShape, slab } from './kit.js';
import { MAT, C } from '../rendering/palette.js';
import { desk, taskChair, monitorSet, sofa, coffeeTable, planter, reception, meetingTable, lounge } from './furniture.js';
import { treeTemplate } from './trees.js';
import { TOWER, CORE, planOf } from './tower.js';
import { centralScreen, deskScreen, screenMat } from '../rendering/screens.js';

export const HALL = { x1: -13.2, x2: 15, z1: -35.4, z2: -11, ceil: 6.9, floorY: 0.13 };
const PI = Math.PI;
// מיקומי עמדות: 2 שורות של 6, הפונות צפונה אל המסך. sitter בצד הדרומי של השולחן
export const DESKS = (() => { const out = []; const xs = [-9.0, -5.8, -2.6, 2.6, 5.8, 9.0]; for (const z of [-17.0, -22.4]) for (const x of xs) out.push({ x: x + 1, z }); return out; })();
// נכס לכל עמדה (מסכי השולחן מציגים נכס, לפי סדר)
const DESK_ASSET = ['XAU', 'BTC', 'NQ', 'SPX', 'EUR', 'OIL', 'XAG', 'ETH', 'ILS', 'XAU', 'BTC', 'SPX'];

function textPlate(text, sub, w, h, color = '#2f3740', bg = null) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = Math.round(2048 * h / w); const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
  x.fillStyle = color; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `600 ${c.height * 0.36}px "Heebo","Segoe UI",Arial`; x.letterSpacing = `${c.height * 0.06}px`; x.fillText(text, 1024, c.height * (sub ? 0.4 : 0.52));
  if (sub) { x.font = `500 ${c.height * 0.15}px "Heebo","Segoe UI",Arial`; x.letterSpacing = `${c.height * 0.03}px`; x.fillStyle = '#5a6670'; x.fillText(sub, 1024, c.height * 0.78); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.4, metalness: 0.5 }));
}
// מקבץ תבניות שמוצבות פעם אחת: גאומטריה מאוחדת לפי חומר
function merged(G, parts, { shadow = true } = {}) { for (const [g, m] of template(parts)) { const me = new THREE.Mesh(g, m); me.castShadow = shadow; me.receiveShadow = true; G.add(me); } }

export function buildFloor0(scene, W) {
  const G = new THREE.Group(); G.name = 'floor0'; scene.add(G);
  const T = TOWER, p = planOf(0), iw = p.w - 2.8, id = p.d - 2.8, ir = p.r - 1.4, y0 = HALL.floorY, Hc = HALL.ceil;
  W.floor0 = { group: G, screens: [] };
  const colliders = W.colliders;
  // ---- רצפה: שיש מלוטש בכל הקומה, ורצפת אלון באולם עם פס מתכת כהה ----
  const fl = new THREE.ShapeGeometry(roundedRectShape(iw, id, ir)); fl.rotateX(-PI / 2); fl.translate(T.cx, y0, T.cz);
  { const pa = fl.attributes.position, uv = new Float32Array(pa.count * 2); for (let i = 0; i < pa.count; i++) { uv[i * 2] = pa.getX(i) / 3.2; uv[i * 2 + 1] = pa.getZ(i) / 3.2; } fl.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
  // מרצפות פנים: מקבלות השתקפות סביבה חלשה, כי הסביבה היא שמי החוץ ולא החדר
  const marbleFloor = MAT.marble().clone(); marbleFloor.envMapIntensity = 0.28; marbleFloor.roughness = 0.34;
  const flm = new THREE.Mesh(fl, marbleFloor); flm.receiveShadow = true; G.add(flm);
  const hw = HALL.x2 - HALL.x1 - 0.6, hd = HALL.z2 - HALL.z1 - 1.4, hcx = (HALL.x1 + HALL.x2) / 2 + 0.3, hcz = (HALL.z1 + HALL.z2) / 2 - 0.3;
  const oakF = new THREE.PlaneGeometry(hw, hd); oakF.rotateX(-PI / 2); oakF.translate(hcx, y0 + 0.006, hcz);
  { const pa = oakF.attributes.position, uv = oakF.attributes.uv; for (let i = 0; i < pa.count; i++) uv.setXY(i, pa.getZ(i) / 2.0, pa.getX(i) / 1.0); }
  const oakFloor = MAT.oak().clone(); oakFloor.roughness = 0.46; oakFloor.envMapIntensity = 0.25; const om = new THREE.Mesh(oakF, oakFloor); om.receiveShadow = true; G.add(om);
  const inlay = []; const strip = (x1, z1, x2, z2) => { const g = BOX(Math.abs(x2 - x1) || 0.05, 0.008, Math.abs(z2 - z1) || 0.05); g.translate((x1 + x2) / 2, y0 + 0.008, (z1 + z2) / 2); inlay.push([g, MAT.metalDark(), [0, 0, 0]]); };
  strip(hcx - hw / 2, hcz - hd / 2, hcx + hw / 2, hcz - hd / 2); strip(hcx - hw / 2, hcz + hd / 2, hcx + hw / 2, hcz + hd / 2); strip(hcx - hw / 2, hcz - hd / 2, hcx - hw / 2, hcz + hd / 2); strip(hcx + hw / 2, hcz - hd / 2, hcx + hw / 2, hcz + hd / 2);
  merged(G, inlay, { shadow: false });
  // ---- תקרה: לבנה, עם שדה לוחות אלון מעל האולם, תאורה עקיפה בשוליים, ונקודות אור שקועות בלובי ----
  const ce = new THREE.ShapeGeometry(roundedRectShape(iw, id, ir)); ce.rotateX(PI / 2); ce.translate(T.cx, Hc, T.cz);
  const cem = new THREE.Mesh(ce, MAT.wall()); G.add(cem);
  const slatW = 0.05, slatGap = 0.21, sx1 = HALL.x1 + 0.6, sx2 = HALL.x2 - 0.4, sz1 = HALL.z1 + 1.0, sz2 = HALL.z2 - 0.4, sY = Hc - 0.32;
  const slats = []; for (let x = sx1; x <= sx2; x += slatGap) slats.push({ x, y: sY, z: (sz1 + sz2) / 2 });
  place(G, template([[BOX(slatW, 0.14, sz2 - sz1), MAT.oak(), [0, 0, 0]]]), slats, { shadow: false, name: 'slats' });
  // רצועת תאורה עקיפה: פס אור חם מעל שולי השדה (נראה כקו רך, לא כנורה)
  const cove = [];
  for (const z of [sz1 - 0.25, sz2 + 0.25]) cove.push([BOX(sx2 - sx1 + 0.5, 0.02, 0.12), MAT.lightPanel(1.25), [(sx1 + sx2) / 2, Hc - 0.02, z]]);
  for (const x of [sx1 - 0.25, sx2 + 0.25]) cove.push([BOX(0.12, 0.02, sz2 - sz1 + 0.5), MAT.lightPanel(1.25), [x, Hc - 0.02, (sz1 + sz2) / 2]]);
  merged(G, cove, { shadow: false });
  // נקודות אור שקועות בלובי ובשוליים: רשת 2.4 מטר
  const dl = []; for (let x = -21; x <= 21; x += 2.4) for (let z = -4.8; z >= -10.4; z -= 2.8) dl.push({ x, y: Hc - 0.006, z });
  for (let z = -13; z >= -34; z -= 2.4) { dl.push({ x: 18.6, y: Hc - 0.006, z }); dl.push({ x: 21.2, y: Hc - 0.006, z }); }
  place(G, template([[CYL(0.09, 0.09, 0.012, 24), MAT.lightPanel(1.3), [0, 0, 0]], [CYL(0.11, 0.11, 0.006, 24), MAT.metal(), [0, 0.004, 0]]]), dl, { shadow: false });

  // ---- קיר צפוני: מסך מרכזי 12×3.2, מסגרת מתכת כהה, חיפוי לוחות אלון אנכיים משני הצדדים, מדף אבן ----
  {
    const wz = HALL.z1, P = [];
    P.push([BOX(HALL.x2 - HALL.x1 + 6, Hc, 0.3), MAT.wall(), [(HALL.x1 + HALL.x2) / 2 + 3, Hc / 2, wz - 0.15]]);
    // חיפוי עץ: לוחות 0.06 ברווח 0.12, משני צדי המסך
    for (let x = HALL.x1 + 0.4; x <= HALL.x2 + 2.6; x += 0.12) if (Math.abs(x - 0.9) > 6.5) P.push([RB(0.06, Hc - 0.6, 0.04, 0.008), MAT.oak(), [x, Hc / 2 + 0.1, wz + 0.02]]);
    P.push([RB(12.3, 3.5, 0.12, 0.02), MAT.metalDark(), [0.9, 4.8, wz + 0.06]]);
    P.push([RB(14, 0.12, 0.42, 0.02), MAT.stoneOut(), [0.9, 2.4, wz + 0.21]], [RB(13.6, 0.9, 0.36, 0.02), MAT.walnut(), [0.9, 0.58, wz + 0.18]]);
    merged(G, P);
    const S = centralScreen(), sc = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.2), screenMat(S.t)); sc.position.set(0.9, 4.8, wz + 0.125); sc.name = 'central-screen'; G.add(sc);
    W.floor0.screens.push({ id: 'central', mesh: sc, S }); sc.userData.screen = 'central';
    const sign = textPlate('EXCHANGE HALL', 'אולם האנליסטים · ניתוח שוק', 6, 0.9); sign.position.set(0.9, 6.55, wz + 0.05); sign.scale.setScalar(0.7); G.add(sign);
    colliders.push({ x1: HALL.x1 - 1, z1: wz - 0.4, x2: HALL.x2 + 3.5, z2: wz + 0.45 });
  }
  // ---- עמודים פנימיים: עגולים, טיח בהיר, טבעת בסיס מתכת כהה ----
  {
    const cols = []; for (const z of [-14, -20, -26, -32]) for (const x of [-13.8, 15]) { if (x < 0 && z > CORE.z1 && z < CORE.z2) continue; cols.push({ x, z }); }
    place(G, template([[CYL(0.32, 0.32, Hc - y0, 32), MAT.wall(), [0, (Hc - y0) / 2, 0]], [CYL(0.34, 0.34, 0.1, 32), MAT.metalDark(), [0, 0.05, 0]], [CYL(0.36, 0.36, 0.05, 32), MAT.metalDark(), [0, Hc - y0 - 0.025, 0]]]), cols.map(c => ({ ...c, y: y0 })));
    cols.forEach(c => colliders.push({ x1: c.x - 0.38, z1: c.z - 0.38, x2: c.x + 0.38, z2: c.z + 0.38 }));
  }
  // ---- ליבת מעליות: חיפוי אבן פנימית, חזית מזרחית שיש עם 4 דלתות מתכת מוברשת 1.1×2.4 ----
  {
    const cx = (CORE.x1 + CORE.x2) / 2, cz = (CORE.z1 + CORE.z2) / 2, cw = CORE.x2 - CORE.x1, cd = CORE.z2 - CORE.z1, P = [];
    const stoneIn = new THREE.MeshStandardMaterial({ color: C.stoneIn, roughness: 0.6 });
    P.push([RB(cw, Hc - y0, cd, 0.03), stoneIn, [cx, (Hc + y0) / 2, cz]]);
    P.push([RB(0.06, 3.6, cd - 0.4, 0.01), MAT.marble(), [CORE.x2 + 0.03, y0 + 1.8, cz]]);
    const doors = [-26.0, -23.4, -20.8, -18.2]; W.elevators = [];
    for (const z of doors) {
      // משקוף, שתי כנפיים עם חריץ, לחצן קריאה ומחוון קומה
      P.push([RB(0.08, 2.6, 1.34, 0.01), MAT.metalDark(), [CORE.x2 + 0.07, y0 + 1.3, z]]);
      P.push([RB(0.04, 2.4, 0.545, 0.004), MAT.metal(), [CORE.x2 + 0.12, y0 + 1.2, z - 0.2775]], [RB(0.04, 2.4, 0.545, 0.004), MAT.metal(), [CORE.x2 + 0.12, y0 + 1.2, z + 0.2775]]);
      P.push([RB(0.03, 0.16, 0.08, 0.008), MAT.metalDark(), [CORE.x2 + 0.08, y0 + 1.1, z + 0.85]], [CYL(0.016, 0.016, 0.01, 16), MAT.lightPanel(1.2), [CORE.x2 + 0.1, y0 + 1.13, z + 0.85], [0, 0, PI / 2]]);
      P.push([RB(0.03, 0.14, 0.5, 0.01), MAT.metalDark(), [CORE.x2 + 0.08, y0 + 2.8, z]]);
      W.elevators.push({ x: CORE.x2 + 0.6, z, y: y0 });
    }
    merged(G, P);
    // מחוון קומה: ספרות דקות על רקע כהה
    for (const z of doors) { const t = textPlate('0', null, 0.46, 0.12, '#e8edf1', '#1b2731'); t.material.metalness = 0; t.material.emissive = new THREE.Color('#ffffff'); t.material.emissiveMap = t.material.map; t.material.emissiveIntensity = 0.6; t.rotation.y = PI / 2; t.position.set(CORE.x2 + 0.1, y0 + 2.8, z); G.add(t); }
    const lab = textPlate('מעליות · קומות 0–6', null, 3.2, 0.3); lab.rotation.y = PI / 2; lab.position.set(CORE.x2 + 0.07, y0 + 3.9, cz); G.add(lab);
    colliders.push({ x1: CORE.x1, z1: CORE.z1, x2: CORE.x2 + 0.15, z2: CORE.z2 });
  }
  // ---- לובי: דלפק קבלה, קיר עץ עם שם, שערי כניסה, פינת המתנה, עצי פנים ----
  {
    // קיר עץ חופשי: 9×4.2 מטר, לוחות אלון אנכיים, שם המתחם באותיות מתכת
    const wx = 8.2, wz = -10.6, P = [[RB(9, 4.2, 0.28, 0.02), MAT.wall(), [0, 2.1, 0]]];
    for (let x = -4.4; x <= 4.4; x += 0.1) P.push([RB(0.055, 4.2, 0.04, 0.006), MAT.oak(), [x, 2.1, 0.16]]);
    P.push([RB(9.1, 0.08, 0.36, 0.01), MAT.metalDark(), [0, 4.24, 0]], [RB(9.1, 0.1, 0.36, 0.01), MAT.metalDark(), [0, 0.05, 0]]);
    single(G, template(P), wx, y0, wz);
    const nm = textPlate('MULTIDESK', 'INTERNATIONAL EXCHANGE DISTRICT', 5.2, 1.1); nm.position.set(wx, y0 + 2.75, wz + 0.19); G.add(nm);
    colliders.push({ x1: wx - 4.6, z1: wz - 0.2, x2: wx + 4.6, z2: wz + 0.2 });
    // דלפק קבלה מול הכניסה, בצד מזרח של הציר
    single(G, reception(), wx, y0, -7.6, PI);
    colliders.push({ x1: wx - 2.3, z1: -8.1, x2: wx + 2.3, z2: -7.1 });
    // ציוד דלפק: שני מסכים קטנים, מנורת שולחן
    place(G, monitorSet(), [{ x: wx - 1.0, y: y0 + 0.77, z: -7.75, ry: 0, s: 0.8 }, { x: wx + 1.0, y: y0 + 0.77, z: -7.75, ry: 0, s: 0.8 }]);
    place(G, taskChair('#52616C'), [{ x: wx - 1.0, y: y0, z: -8.6, ry: PI }, { x: wx + 1.0, y: y0, z: -8.6, ry: PI }]);
    // שערי כניסה: 5 עמודונים, 4 מעברים של 0.95 מטר, דלתות זכוכית נמוכות
    const gates = []; for (let k = 0; k < 5; k++) gates.push({ x: -2.4 + k * 1.2, y: y0, z: -10.2 });
    place(G, template([[RB(0.16, 0.98, 1.4, 0.03), MAT.metal(), [0, 0.49, 0]], [RB(0.17, 0.02, 1.41, 0.008), MAT.metalDark(), [0, 0.99, 0]], [RB(0.05, 0.012, 0.14, 0.006), MAT.lightPanel(0.8), [0, 1.0, 0.5]], [RB(0.17, 0.06, 1.41, 0.01), MAT.metalDark(), [0, 0.03, 0]]]), gates);
    place(G, template([[RB(0.38, 0.9, 0.012, 0.006), MAT.glass(false), [0, 0.6, 0]]]), [0, 1, 2, 3].map(k => ({ x: -2.4 + k * 1.2 + 0.28, y: y0, z: -10.2 })).concat([0, 1, 2, 3].map(k => ({ x: -2.4 + k * 1.2 + 0.92, y: y0, z: -10.2 }))), { shadow: false });
    gates.forEach(g => colliders.push({ x1: g.x - 0.12, z1: -10.95, x2: g.x + 0.12, z2: -9.45 }));
    // מחיצת זכוכית עם משקופי אלון בין הלובי לאולם, מערב לשערים
    const gl = [], fr = [];
    for (let x = -12.8; x < -3.0; x += 1.6) { gl.push({ x: x + 0.8, y: y0, z: -11 }); fr.push({ x, y: y0, z: -11 }); } fr.push({ x: -3.0, y: y0, z: -11 });
    place(G, template([[BOX(1.56, 2.7, 0.012), MAT.glass(false), [0, 1.35, 0]]]), gl, { shadow: false });
    place(G, template([[RB(0.06, 2.8, 0.08, 0.008), MAT.oak(), [0, 1.4, 0]]]), fr);
    merged(G, [[RB(9.9, 0.08, 0.1, 0.01), MAT.oak(), [-7.9, y0 + 2.8, -11]], [RB(9.9, 0.05, 0.1, 0.01), MAT.metalDark(), [-7.9, y0 + 0.025, -11]]]);
    colliders.push({ x1: -13.2, z1: -11.1, x2: -2.95, z2: -10.9 });
    // פינת המתנה מערבית: שתי ספות, שולחן קפה, כורסאות, שטיח
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.6), MAT.fabric('#b9b3a6')); rug.rotation.x = -PI / 2; rug.position.set(-10.5, y0 + 0.008, -6.6); rug.receiveShadow = true; G.add(rug);
    place(G, sofa('#7A8088'), [{ x: -10.5, y: y0, z: -8.0, ry: PI }]);
    place(G, lounge('#a39a8a'), [{ x: -13.2, y: y0, z: -6.2, ry: -PI / 2 }, { x: -7.8, y: y0, z: -6.2, ry: PI / 2 }]);
    place(G, coffeeTable(), [{ x: -10.5, y: y0, z: -6.4 }]);
    colliders.push({ x1: -13.7, z1: -8.5, x2: -7.3, z2: -5.7 });
    // עצי פנים גבוהים באדניות אבן עגולות: מתאימים לגובה הכפול
    const itr = [{ x: -5.0, z: -5.2 }, { x: 4.4, z: -5.2 }, { x: -19.5, z: -6 }, { x: 19.5, z: -6 }];
    place(G, template([[CYL(0.7, 0.62, 0.62, 40), MAT.stoneOut(), [0, 0.31, 0]], [CYL(0.64, 0.64, 0.02, 40), MAT.soil(), [0, 0.6, 0]]]), itr.map(t => ({ ...t, y: y0 })));
    place(G, treeTemplate('round', 91, 4.2), itr.map((t, i) => ({ ...t, y: y0 + 0.55, ry: i * 1.7, s: 1 })));
    itr.forEach(t => colliders.push({ x1: t.x - 0.72, z1: t.z - 0.72, x2: t.x + 0.72, z2: t.z + 0.72 }));
    // פינת קפה מערבית: דלפק 3.2×0.65, כיסאות בר, מדף
    const kx = -17.6, kz = -12.6;
    single(G, template([[RB(3.2, 1.05, 0.65, 0.02), MAT.walnut(), [0, 0.525, 0]], [RB(3.28, 0.04, 0.72, 0.008), MAT.marble(), [0, 1.07, 0]], [RB(0.5, 0.42, 0.42, 0.02), MAT.metal(), [-0.9, 1.3, -0.08]], [CYL(0.045, 0.04, 0.1, 16), MAT.wall(), [0.2, 1.14, 0.05]], [CYL(0.045, 0.04, 0.1, 16), MAT.wall(), [0.4, 1.14, 0.12]]]), kx, y0, kz);
    place(G, template([[CYL(0.19, 0.19, 0.05, 24), MAT.leather('#66503E'), [0, 0.76, 0]], [CYL(0.022, 0.022, 0.74, 12), MAT.metalDark(), [0, 0.37, 0]], [CYL(0.2, 0.22, 0.02, 24), MAT.metalDark(), [0, 0.01, 0]], [new THREE.TorusGeometry(0.17, 0.01, 8, 24), MAT.metalDark(), [0, 0.3, 0], [PI / 2, 0, 0]]]), [-0.9, 0, 0.9].map(d => ({ x: kx + d, y: y0, z: kz + 0.75 })));
    colliders.push({ x1: kx - 1.65, z1: kz - 0.36, x2: kx + 1.65, z2: kz + 0.36 });
  }
  // ---- עמדות אנליסטים: שולחן, כיסא, 2 מסכים עם תוכן, פריטים קטנים ----
  {
    const items = DESKS.map(d => ({ x: d.x, y: y0, z: d.z, ry: PI }));
    place(G, desk(), items, { name: 'desks' });
    place(G, taskChair(), DESKS.map(d => ({ x: d.x, y: y0, z: d.z + 0.62, ry: 0 })), { name: 'chairs' });
    // מעמדי מסך: שניים לכל שולחן, בזווית קלה פנימה
    const mons = []; DESKS.forEach(d => { mons.push({ x: d.x - 0.34, y: y0 + 0.74, z: d.z - 0.12, ry: PI - 0.12 }, { x: d.x + 0.34, y: y0 + 0.74, z: d.z - 0.12, ry: PI + 0.12 }); });
    // monitorSet בנוי כשהמקלדת ב-−z; כאן הצופה בדרום, לכן ry סביב π
    place(G, monitorSet(), mons, { name: 'monitors' });
    // משטחי המסך: טקסטורה לכל נכס (משותפת בין עמדות)
    const texBy = {}; const scr = [];
    DESKS.forEach((d, i) => { const a = DESK_ASSET[i], b = DESK_ASSET[(i + 4) % DESK_ASSET.length];
      for (const [m, id] of [[mons[i * 2], a], [mons[i * 2 + 1], b]]) {
        if (!texBy[id]) { texBy[id] = deskScreen(id); W.floor0.screens.push({ id: 'desk-' + id, S: texBy[id] }); }
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.34), screenMat(texBy[id].t)); pl.position.set(m.x - Math.sin(m.ry) * 0.012, m.y + 0.36, m.z - Math.cos(m.ry) * 0.012); pl.rotation.y = m.ry + PI; pl.userData.screen = 'desk-' + id; G.add(pl); scr.push(pl);
      } });
    W.floor0.deskScreens = scr;
    // פריטים קטנים: ספל, מחברת סגורה, מנורת שולחן בחלק מהעמדות
    const mugs = [], books = [], lamps = []; DESKS.forEach((d, i) => { mugs.push({ x: d.x + 0.62, y: y0 + 0.74, z: d.z + 0.18 }); if (i % 2 === 0) books.push({ x: d.x - 0.6, y: y0 + 0.74, z: d.z + 0.15, ry: 0.2 }); if (i % 3 === 1) lamps.push({ x: d.x - 0.7, y: y0 + 0.74, z: d.z - 0.25 }); });
    place(G, template([[CYL(0.04, 0.036, 0.095, 18), MAT.wall(), [0, 0.0475, 0]], [new THREE.TorusGeometry(0.026, 0.007, 8, 16), MAT.wall(), [0.045, 0.05, 0], [0, 0, 0]]]), mugs, { shadow: false });
    place(G, template([[RB(0.21, 0.018, 0.29, 0.004), MAT.leather('#24465E'), [0, 0.009, 0]], [RB(0.2, 0.012, 0.28, 0.002), MAT.wall(), [0.004, 0.012, 0]]]), books, { shadow: false });
    place(G, template([[CYL(0.07, 0.08, 0.015, 20), MAT.metalDark(), [0, 0.008, 0]], [CYL(0.008, 0.008, 0.42, 8), MAT.metalDark(), [0, 0.22, 0], [0, 0, 0.15]], [RB(0.26, 0.025, 0.05, 0.008), MAT.metalDark(), [0.06, 0.43, 0]], [BOX(0.22, 0.004, 0.035), MAT.lightPanel(1.1), [0.06, 0.416, 0]]]), lamps, { shadow: false });
    DESKS.forEach(d => colliders.push({ x1: d.x - 0.82, z1: d.z - 0.42, x2: d.x + 0.82, z2: d.z + 0.42 }));
    // מנורות תלויות ליניאריות מעל כל זוג עמדות: גוף 2.4 מטר, תלוי בגובה 3.1
    const lin = []; for (const z of [-17.0, -22.4]) for (const x of [-6.4, 0.6, 7.6]) lin.push({ x: x + (x > 0 ? 0.0 : 0), y: 3.1, z: z - 0.1 });
    const wire = Hc - 0.32 - 3.1;
    place(G, template([[RB(2.6, 0.06, 0.12, 0.012), MAT.metalDark(), [0, 0, 0]], [BOX(2.5, 0.004, 0.08), MAT.lightPanel(1.6), [0, -0.031, 0]], [CYL(0.003, 0.003, wire, 4), MAT.metalDark(), [-1.0, wire / 2, 0]], [CYL(0.003, 0.003, wire, 4), MAT.metalDark(), [1.0, wire / 2, 0]]]), lin, { shadow: false });
    W.desks = DESKS;
  }
  // ---- אזור דיון מול המסך: שולחן אליפטי 4.4×1.8 עם 8 כיסאות ----
  {
    const tx = 0.9, tz = -30.2, sh = new THREE.Shape(); sh.absellipse(0, 0, 2.2, 0.9, 0, PI * 2, false, 0);
    single(G, template([[slab(sh, 0.05, 0.01), MAT.walnut(), [0, 0.7, 0]], [CYL(0.32, 0.36, 0.68, 32), MAT.metalDark(), [-1.0, 0.34, 0]], [CYL(0.32, 0.36, 0.68, 32), MAT.metalDark(), [1.0, 0.34, 0]], [CYL(0.5, 0.5, 0.02, 32), MAT.metalDark(), [-1.0, 0.01, 0]], [CYL(0.5, 0.5, 0.02, 32), MAT.metalDark(), [1.0, 0.01, 0]]]), tx, y0, tz);
    const ch = []; for (let k = 0; k < 8; k++) { const a = k / 8 * PI * 2 + PI / 8; ch.push({ x: tx + Math.cos(a) * 2.75, y: y0, z: tz + Math.sin(a) * 1.4, ry: Math.atan2(Math.cos(a), Math.sin(a)) }); }
    place(G, taskChair('#66503E'), ch);
    colliders.push({ x1: tx - 2.25, z1: tz - 0.95, x2: tx + 2.25, z2: tz + 0.95 });
    W.discussion = { x: tx, z: tz, chairs: ch };
  }
  // ---- מזרח: חדר ישיבות פתוח ליד החלונות וטרקלין, יציאה לגן ב-z −20 ----
  {
    const mx = 19.2, mz = -30.4;
    single(G, meetingTable(3.2, 1.2), mx, y0, mz, PI / 2);
    const ch = []; for (const s of [-1, 1]) for (const dz of [-0.9, 0, 0.9]) ch.push({ x: mx + s * 1.0, y: y0, z: mz + dz, ry: -s * PI / 2 });
    place(G, taskChair('#24465E'), ch);
    colliders.push({ x1: mx - 0.65, z1: mz - 1.65, x2: mx + 0.65, z2: mz + 1.65 });
    // מחיצת זכוכית חלקית שמגדירה את חדר הישיבות, עם רצועת פרטיות חלבית
    const gp = []; for (let x = 15.8; x < 22; x += 1.5) gp.push({ x: x + 0.75, y: y0, z: -27.0 });
    place(G, template([[BOX(1.48, 2.8, 0.012), MAT.glass(false), [0, 1.4, 0]], [BOX(1.48, 0.5, 0.014), new THREE.MeshStandardMaterial({ color: '#eef1f2', transparent: true, opacity: 0.7, roughness: 0.6 }), [0, 1.35, 0]], [RB(0.05, 2.85, 0.07, 0.006), MAT.metalDark(), [-0.74, 1.425, 0]]]), gp, { shadow: false });
    colliders.push({ x1: 15.6, z1: -27.1, x2: 22.4, z2: -26.9 });
    // מסך מחלקה קטן בחדר הישיבות (קיר צפוני)
    // טרקלין: ספה מול החלון, שתי כורסאות, שולחן קפה, שטיח
    const lx = 19.4, lz = -14.4;
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 3.4), MAT.fabric('#a7a296')); rug.rotation.x = -PI / 2; rug.position.set(lx, y0 + 0.008, lz); rug.receiveShadow = true; G.add(rug);
    place(G, sofa('#52616C'), [{ x: lx - 1.3, y: y0, z: lz, ry: -PI / 2 }]);
    place(G, lounge('#b9ad97'), [{ x: lx + 0.6, y: y0, z: lz - 1.2, ry: 0 }, { x: lx + 0.6, y: y0, z: lz + 1.2, ry: PI }]);
    place(G, coffeeTable(), [{ x: lx - 0.1, y: y0, z: lz, ry: PI / 2 }]);
    colliders.push({ x1: lx - 1.8, z1: lz - 1.7, x2: lx + 1.1, z2: lz + 1.7 });
    // אדניות לאורך החלונות המזרחיים, בלי לחסום את הדלת לגן
    const pl = []; for (const z of [-34, -24.5, -23.5, -16.6 - 1, -7, -5.5]) pl.push({ x: 21.8, y: y0, z });
    place(G, planter(0.62, 0.55), pl);
    W.gardenDoor = { x: TOWER.cx + iw / 2, z: TOWER.cz, y: y0 };
  }
  // ---- אור פנימי חם, 3500–4000K, ללא הבהוב: מעט מקורות, ללא צללים ----
  const warm = '#ffe1c2';
  for (const [x, z, i] of [[0.9, -20, 26], [0.9, -30, 16], [0, -7, 16], [18.5, -22, 12], [-17, -12, 8]]) { const l = new THREE.PointLight(warm, i, 18, 1.6); l.position.set(x, Hc - 1.2, z); G.add(l); }
  return G;
}
