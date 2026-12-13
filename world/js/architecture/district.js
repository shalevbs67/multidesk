// הרובע (סעיף 11): 180×180 מטר, קומפקטי ופתוח. רחבת כניסה מאבן 52×38 מול המגדל, בריכת השתקפות שקטה,
// שביל מרכזי 5 מטר, שבילים משניים 2.4 מטר, גינות גאומטריות עם גדר חיה נמוכה, אזורי ישיבה מוצלים ומבני רקע לקו רקיע בלבד.
// אין מכוניות, אין כבישים ואין דמויות דקורטיביות. מבני הרקע ריקים מבפנים ומסומנים כהרחבה עתידית (W.futureSites).
import * as THREE from '../../vendor/three.bundle.js';
import { mergeGeometries } from '../../vendor/BufferGeometryUtils.js';
import { RB, CYL, BOX, template, place, single, roundedRectShape, slab, boxUV } from './kit.js';
import { MAT, C, rng } from '../rendering/palette.js';
import { treeTemplate } from './trees.js';
import { bench, bollard, bin } from './furniture.js';
import { TOWER } from './tower.js';

export const DISTRICT = { half: 90, plaza: { x1: -26, x2: 26, z1: -2, z2: 36 } };

function flat(geo, m, y = 0, receive = true) { const me = new THREE.Mesh(geo, m); me.rotation.x = -Math.PI / 2; me.position.y = y; me.receiveShadow = receive; return me; }
// שביל: רצועה ישרה עם שוליים מאבן כהה יותר
function pathStrip(x1, z1, x2, z2, w, out) { const L = Math.hypot(x2 - x1, z2 - z1), g = new THREE.PlaneGeometry(w, L); g.rotateX(-Math.PI / 2); g.rotateY(Math.atan2(x2 - x1, z2 - z1)); g.translate((x1 + x2) / 2, 0.035, (z1 + z2) / 2); out.push(g); }
// UV בקנה מידה אמיתי לגאומטריה שטוחה: u=x/2.4, v=z/2.4 (המרקם מייצג 2.4×2.4 מטר)
function worldUV(g, s = 2.4) { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / s; uv[i * 2 + 1] = p.getZ(i) / s; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; }

// גדר חיה: קופסה מעוגלת עם מרקם עלווה. h בין 0.45 ל-1.1
function hedge(x1, z1, x2, z2, h, w, out) { const L = Math.hypot(x2 - x1, z2 - z1), g = RB(L, h, w, Math.min(0.12, h / 3), 3); g.rotateY(-Math.atan2(z2 - z1, x2 - x1)); g.translate((x1 + x2) / 2, h / 2, (z1 + z2) / 2); out.push(g); }

// מרקם חזית לבניין רקע: רשת חלונות אמיתית עם משקופים, ספנדרל ואור יום
function bgFacade(seed, cols, rows, tone) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const x = c.getContext('2d'), r = rng(seed);
  x.fillStyle = tone; x.fillRect(0, 0, 512, 1024); const cw = 512 / cols, rh = 1024 / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = 0.82 + r() * 0.1; x.fillStyle = `rgb(${Math.round(150 * k)},${Math.round(172 * k)},${Math.round(186 * k)})`; x.fillRect(i * cw + 3, j * rh + rh * 0.22, cw - 6, rh * 0.74);
    x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(i * cw + 3, j * rh + rh * 0.22, (cw - 6) * 0.35, rh * 0.74); }
  x.fillStyle = 'rgba(60,66,72,.5)'; for (let i = 0; i <= cols; i++) x.fillRect(i * cw - 1.5, 0, 3, 1024);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}

export function buildDistrict(scene, W) {
  const G = new THREE.Group(); G.name = 'district'; scene.add(G); const H = DISTRICT.half, Pz = DISTRICT.plaza;
  W.futureSites = [];
  // ---- קרקע ----
  const lawnM = MAT.lawn(); lawnM.map.repeat.set(1, 1);
  const lawnG = worldUV(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), 9); G.add(Object.assign(new THREE.Mesh(lawnG, lawnM), { receiveShadow: true }));
  // ---- רחבה: אבן בהירה, עם רצועת שוליים כהה מעט ----
  const plaza = worldUV(new THREE.PlaneGeometry(Pz.x2 - Pz.x1, Pz.z2 - Pz.z1).rotateX(-Math.PI / 2).translate((Pz.x1 + Pz.x2) / 2, 0.04, (Pz.z1 + Pz.z2) / 2));
  const paths = [];
  // שביל מרכזי 5 מטר: מהרחבה דרומה עד קצה הרובע; שביל היקפי 2.4 סביב המגדל; שבילים משניים לגינות
  pathStrip(0, Pz.z2, 0, H, 5, paths);
  for (const s of [-1, 1]) {
    pathStrip(s * 26, 10, s * 62, 10, 2.4, paths); pathStrip(s * 62, -48, s * 62, 52, 2.4, paths);
    pathStrip(s * 28.5, -2, s * 28.5, -42, 2.4, paths); pathStrip(s * 28.5, -42, s * 62, -42, 2.4, paths);
    pathStrip(s * 26, 30, s * 62, 30, 2.4, paths);
  }
  pathStrip(-28.5, -42.2, 28.5, -42.2, 2.4, paths);
  const pm = new THREE.Mesh(mergeGeometries([plaza, ...paths.map(g => worldUV(g))]), MAT.paving()); pm.receiveShadow = true; G.add(pm);
  // אבן שפה: שוליים 0.2 מטר בגובה 0.08 סביב הרחבה (פרט שמפריד בין אבן לדשא)
  const curb = []; const cb = (x1, z1, x2, z2) => { const L = Math.hypot(x2 - x1, z2 - z1), g = RB(L, 0.1, 0.2, 0.02); g.rotateY(-Math.atan2(z2 - z1, x2 - x1)); g.translate((x1 + x2) / 2, 0.05, (z1 + z2) / 2); curb.push(g); };
  cb(Pz.x1, Pz.z2, -2.5, Pz.z2); cb(2.5, Pz.z2, Pz.x2, Pz.z2); cb(Pz.x1, Pz.z1 + 0.1, Pz.x1, 9); cb(Pz.x1, 11.2, Pz.x1, 29); cb(Pz.x1, 31.2, Pz.x1, Pz.z2); cb(Pz.x2, Pz.z1 + 0.1, Pz.x2, 9); cb(Pz.x2, 11.2, Pz.x2, 29); cb(Pz.x2, 31.2, Pz.x2, Pz.z2);
  const cm = new THREE.Mesh(mergeGeometries(curb.map(g => g.index ? g.toNonIndexed() : g)), new THREE.MeshStandardMaterial({ color: '#c2beb4', roughness: 0.8 })); cm.receiveShadow = true; G.add(cm);

  // ---- בריכת השתקפות: 24×5 מטר, שפת אבן לישיבה בגובה 0.45 ----
  {
    const px = 0, pz = 20, w = 24, d = 5, rim = 0.45;
    const P = [[RB(w + 0.9, rim, 0.45, 0.03), MAT.stoneOut(), [0, rim / 2, -d / 2 - 0.22]], [RB(w + 0.9, rim, 0.45, 0.03), MAT.stoneOut(), [0, rim / 2, d / 2 + 0.22]],
      [RB(0.45, rim, d, 0.03), MAT.stoneOut(), [-w / 2 - 0.22, rim / 2, 0]], [RB(0.45, rim, d, 0.03), MAT.stoneOut(), [w / 2 + 0.22, rim / 2, 0]], [BOX(w, 0.05, d), new THREE.MeshStandardMaterial({ color: '#2d3d44', roughness: 0.9 }), [0, 0.06, 0]]];
    single(G, template(P), px, 0, pz);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(w, d), MAT.water()); water.rotation.x = -Math.PI / 2; water.position.set(px, 0.36, pz); G.add(water); W.water = water;
    // פתחי מים נמוכים לאורך הבריכה: מעיינות קטנים, לא מזרקה ראוותנית
    const jets = []; for (let i = -4; i <= 4; i++) jets.push({ x: px + i * 2.4, z: pz, y: 0.36 });
    place(G, template([[CYL(0.05, 0.08, 0.04, 16), MAT.metalDark(), [0, 0, 0]], [new THREE.SphereGeometry(0.09, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#d8eef4', transparent: true, opacity: 0.55, roughness: 0.05 }), [0, 0.01, 0], [0, 0, 0], [1, 1.6, 1]]]), jets, { shadow: false });
    W.colliders.push({ x1: px - w / 2 - 0.45, z1: pz - d / 2 - 0.45, x2: px + w / 2 + 0.45, z2: pz + d / 2 + 0.45 });
    W.pool = { x: px, z: pz, w, d };
  }
  // ---- עצים: שורות באדניות אבן בשולי הרחבה, ועצים חופשיים בגינות ----
  // שלוש רמות פירוט: מלא ליד הרחבה והמגדל, בינוני בגינות, נמוך בשוליים
  const T = [treeTemplate('round', 11, 7), treeTemplate('tall', 23, 8), treeTemplate('spread', 37, 6.5)];
  const TM = [treeTemplate('round', 13, 7, 0.4), treeTemplate('tall', 29, 8, 0.4), treeTemplate('spread', 41, 6.5, 0.4)];
  const items = [[], [], []], r = rng(77);
  // שדרת עצים ברחבה: אדנית אבן 2.2×2.2 עם ספסל היקפי
  const plz = []; for (const s of [-1, 1]) for (let z = 4; z <= 32; z += 7) plz.push({ x: s * 21, z });
  place(G, template([[RB(2.4, 0.45, 2.4, 0.04), MAT.stoneOut(), [0, 0.225, 0]], [BOX(2.0, 0.02, 2.0), MAT.soil(), [0, 0.44, 0]], ...[0, 1, 2, 3].map(k => [RB(2.5, 0.04, 0.4, 0.008), MAT.oak(), [Math.sin(k * Math.PI / 2) * 1.0, 0.47, Math.cos(k * Math.PI / 2) * 1.0], [0, k * Math.PI / 2, 0]])]), plz);
  plz.forEach(p => { items[0].push({ x: p.x, z: p.z, y: 0.42, ry: r() * 6, s: 0.85 + r() * 0.2 }); W.colliders.push({ x1: p.x - 1.25, z1: p.z - 1.25, x2: p.x + 1.25, z2: p.z + 1.25 }); });
  // גינות: מזרח ומערב, חלקות גאומטריות עם גדר חיה נמוכה וחריצי כניסה
  const hedges = [], hedgesTall = [], beds = [], gravel = [], shrubs = [], perennials = [];
  for (const s of [-1, 1]) {
    for (const [z1, z2] of [[-38, -14], [-10, 6], [14, 26], [34, 50]]) {
      const x1 = s * 33, x2 = s * 58, xa = Math.min(x1, x2), xb = Math.max(x1, x2);
      hedge(xa, z1, xb, z1, 0.6, 0.5, hedges); hedge(xa, z2, xb, z2, 0.6, 0.5, hedges);
      hedge(xa, z1, xa, (z1 + z2) / 2 - 1.4, 0.6, 0.5, hedges); hedge(xa, (z1 + z2) / 2 + 1.4, xa, z2, 0.6, 0.5, hedges);
      hedge(xb, z1, xb, z2, 0.6, 0.5, hedges);
      // בתוך החלקה: עצים בשורה כפולה או עץ צל בודד
      const n = Math.max(1, Math.round((z2 - z1) / 8));
      for (let k = 0; k < n; k++) { const tz = z1 + (k + 0.5) * (z2 - z1) / n, kind = (k + (s > 0 ? 1 : 0)) % 3; for (const tx of [xa + 6.5, xb - 6.5]) items[kind].push({ x: tx + (r() - 0.5) * 1.5, z: tz + (r() - 0.5) * 1.5, ry: r() * 6, s: 0.8 + r() * 0.3 }); }
      // ערוגות: רצועת חיפוי בשולי החלקה, שיחים מעוגלים ורב-שנתיים בגוונים שקטים, ושביל חצץ במרכז
      beds.push([xa + 0.6, z1 + 0.6, xb - 0.6, z1 + 2.6], [xa + 0.6, z2 - 2.6, xb - 0.6, z2 - 0.6]);
      gravel.push([(xa + xb) / 2 - 1.1, z1 + 2.6, (xa + xb) / 2 + 1.1, z2 - 2.6]);
      for (let x = xa + 1.6; x < xb - 1; x += 1.7 + r() * 0.8) for (const zz of [z1 + 1.6, z2 - 1.6]) (r() < 0.62 ? shrubs : perennials).push({ x: x + (r() - 0.5) * 0.4, z: zz + (r() - 0.5) * 0.5, ry: r() * 6, s: 0.75 + r() * 0.5 });
    }
    // מסך עצים בצפון ובשוליים: עצים גבוהים בשורה
    for (let z = -80; z <= 80; z += 11) items[1].push({ x: s * (80 + r() * 4), z: z + r() * 4, ry: r() * 6, s: 0.9 + r() * 0.3 });
  }
  for (let x = -70; x <= 70; x += 10) { items[1].push({ x: x + r() * 3, z: -62 - r() * 6, ry: r() * 6, s: 0.9 + r() * 0.25 }); if (Math.abs(x) > 8) items[2].push({ x: x + r() * 3, z: 70 + r() * 10, ry: r() * 6, s: 0.8 + r() * 0.3 }); }
  // לאורך השביל הדרומי: שדרה
  for (let z = 44; z <= 84; z += 8) for (const s of [-1, 1]) items[0].push({ x: s * 6, z, ry: r() * 6, s: 0.8 + r() * 0.15 });
  const near = t => Math.abs(t.x) < 30 && t.z > -8 && t.z < 40;
  T.forEach((tpl, k) => place(G, tpl, items[k].filter(near), { name: 'trees' }));
  TM.forEach((tpl, k) => place(G, tpl, items[k].filter(t => !near(t)), { name: 'trees-mid' }));
  items.flat().forEach(t => W.colliders.push({ x1: t.x - 0.35, z1: t.z - 0.35, x2: t.x + 0.35, z2: t.z + 0.35 }));
  W.treeCount = items.flat().length;
  // ערוגות וחצץ: משטחים שטוחים מעט מעל הדשא
  const bedG = beds.map(([x1, z1, x2, z2]) => worldUV(new THREE.PlaneGeometry(x2 - x1, z2 - z1).rotateX(-Math.PI / 2).translate((x1 + x2) / 2, 0.03, (z1 + z2) / 2), 1.5));
  if (bedG.length) { const bm = new THREE.Mesh(mergeGeometries(bedG), MAT.soil()); bm.receiveShadow = true; G.add(bm); }
  const grG = gravel.map(([x1, z1, x2, z2]) => worldUV(new THREE.PlaneGeometry(x2 - x1, z2 - z1).rotateX(-Math.PI / 2).translate((x1 + x2) / 2, 0.032, (z1 + z2) / 2), 2.4));
  if (grG.length) { const gm2 = new THREE.Mesh(mergeGeometries(grG), MAT.pavingIn()); gm2.receiveShadow = true; G.add(gm2); }
  place(G, template([[new THREE.IcosahedronGeometry(0.62, 1), MAT.hedge(), [0, 0.32, 0], [0, 0, 0], [1, 0.72, 1]], [new THREE.IcosahedronGeometry(0.4, 1), MAT.hedge(), [0.35, 0.28, 0.2], [0, 0, 0], [1, 0.8, 1]]]), shrubs, { name: 'shrubs' });
  // רב-שנתיים: גושי עשב נוי (קונוסים דקים) עם שבלים בגוון לבנדר מעומעם, בגובה 0.45–0.7
  const grassM = new THREE.MeshStandardMaterial({ color: '#8fa36d', roughness: 0.85 }), lav = new THREE.MeshStandardMaterial({ color: '#8c84ab', roughness: 0.85 }), PP = [], rq = rng(9);
  for (let k = 0; k < 11; k++) { const a = rq() * 6.28, d = rq() * 0.22, h = 0.4 + rq() * 0.25; PP.push([new THREE.ConeGeometry(0.035, h, 5), grassM, [Math.cos(a) * d, h / 2, Math.sin(a) * d], [(rq() - 0.5) * 0.5, 0, (rq() - 0.5) * 0.5]]); }
  for (let k = 0; k < 6; k++) { const a = rq() * 6.28, d = rq() * 0.18; PP.push([new THREE.CylinderGeometry(0.018, 0.03, 0.16, 5), lav, [Math.cos(a) * d, 0.55 + rq() * 0.12, Math.sin(a) * d]]); }
  place(G, template(PP), perennials, { name: 'perennials', shadow: false });
  const hm = new THREE.Mesh(mergeGeometries([...hedges, ...hedgesTall].map(g => boxUV(g.index ? g.toNonIndexed() : g, 1.6))), MAT.hedge()); hm.castShadow = true; hm.receiveShadow = true; G.add(hm);
  // ---- אזורי ישיבה מוצלים: פרגולה מעץ ומתכת, ספסלים, שולחן קטן ----
  const pergolas = [{ x: 45, z: 10 }, { x: -45, z: 10 }];
  for (const pg of pergolas) {
    const P = [];
    for (const dx of [-2.6, 2.6]) for (const dz of [-1.8, 1.8]) P.push([RB(0.14, 2.8, 0.14, 0.015), MAT.metalDark(), [dx, 1.4, dz]]);
    for (const dz of [-1.8, 1.8]) P.push([RB(5.6, 0.22, 0.1, 0.01), MAT.metalDark(), [0, 2.85, dz]]);
    for (let k = 0; k < 13; k++) P.push([RB(0.06, 0.16, 4.2, 0.008), MAT.oak(), [-2.8 + k * 0.467, 3.0, 0]]);
    P.push([new THREE.CircleGeometry(3.4, 40), MAT.paving(), [0, 0.03, 0], [-Math.PI / 2, 0, 0], [1, 0.82, 1]]);
    single(G, template(P), pg.x, 0, pg.z);
    for (const dx of [-2.6, 2.6]) for (const dz of [-1.8, 1.8]) W.colliders.push({ x1: pg.x + dx - 0.15, z1: pg.z + dz - 0.15, x2: pg.x + dx + 0.15, z2: pg.z + dz + 0.15 });
  }
  W.seatingAreas = pergolas.map(p => ({ ...p, kind: 'pergola' }));
  // ספסלים: סביב הבריכה, בפרגולות ולאורך השבילים
  const benches = [{ x: -8, z: 26.4, ry: 0 }, { x: 8, z: 26.4, ry: 0 }, { x: -8, z: 13.6, ry: Math.PI }, { x: 8, z: 13.6, ry: Math.PI }];
  for (const pg of pergolas) benches.push({ x: pg.x - 1.2, z: pg.z - 1.1, ry: Math.PI }, { x: pg.x + 1.2, z: pg.z + 1.1, ry: 0 });
  for (const s of [-1, 1]) for (const z of [0, 20, 40]) benches.push({ x: s * 60.3, z, ry: s * Math.PI / 2 });
  place(G, bench(), benches); W.benches = benches;
  benches.forEach(b => { const hz = Math.abs(Math.sin(b.ry)) > 0.5; W.colliders.push(hz ? { x1: b.x - 0.3, z1: b.z - 0.95, x2: b.x + 0.3, z2: b.z + 0.95 } : { x1: b.x - 0.95, z1: b.z - 0.3, x2: b.x + 0.95, z2: b.z + 0.3 }); });
  place(G, bin(), benches.filter((b, i) => i % 3 === 0).map(b => ({ x: b.x + (Math.abs(Math.sin(b.ry)) > 0.5 ? 0 : 1.3), z: b.z + (Math.abs(Math.sin(b.ry)) > 0.5 ? 1.3 : 0) })));
  // עמודי תאורה נמוכים לאורך השבילים
  const bl = []; for (let z = 40; z <= 86; z += 6) for (const s of [-1, 1]) bl.push({ x: s * 3.1, z });
  for (const s of [-1, 1]) for (let z = -44; z <= 50; z += 8) bl.push({ x: s * 63.6, z });
  place(G, bollard(), bl, { shadow: false });
  // ---- מבני רקע: קו רקיע אדריכלי רחוק (250–420 מטר), מסה מדורגת: פודיום, גוף נסוג וכתר. ריקים מבפנים ----
  // ערפל האוויר מבהיר אותם, כך שהמגדל הראשי נשאר הדומיננטי. גוונים: אבן, זכוכית כחלחלה ומתכת, בלי לבן חלק
  const rr = rng(5), sky = [];
  const ring = [[-330, -300, 46, 30, 118, 'glass'], [-200, -360, 40, 34, 86, 'stone'], [-60, -400, 52, 34, 150, 'glass'], [70, -380, 36, 30, 104, 'stone'], [190, -330, 44, 36, 132, 'glass'], [320, -280, 40, 30, 78, 'stone'],
    [380, -120, 34, 40, 64, 'glass'], [400, 60, 40, 32, 52, 'stone'], [-380, -90, 38, 34, 72, 'stone'], [-400, 80, 36, 30, 48, 'glass'], [-300, 300, 50, 30, 40, 'stone'], [280, 320, 44, 34, 44, 'glass'], [-20, 420, 60, 30, 34, 'stone'],
    [-250, -230, 30, 26, 56, 'stone'], [250, -220, 30, 26, 60, 'stone'], [120, -300, 26, 26, 72, 'glass'], [-130, -290, 28, 24, 64, 'glass']];
  for (const [x, z, w, d, h0, kind] of ring) {
    const h = h0 * 0.72;
    const tone = kind === 'glass' ? '#b4c3cc' : rr() < 0.5 ? '#c9c4b8' : '#c3cacd';
    const tex = bgFacade(Math.abs(x * 7 + z), Math.round(w / 3), Math.round(h / 4), tone);
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: kind === 'glass' ? 0.3 : 0.6, metalness: kind === 'glass' ? 0.35 : 0.1, envMapIntensity: 1.0 });
    const pod = Math.min(14, h * 0.18), body = h - pod;
    const b0 = new THREE.Mesh(RB(w + 8, pod, d + 8, 0.8, 2), MAT.stoneOut()); b0.position.set(x, pod / 2, z); G.add(b0);
    const b1 = new THREE.Mesh(RB(w, body * 0.72, d, 1.2, 2), m); b1.position.set(x, pod + body * 0.36, z); G.add(b1);
    const b2 = new THREE.Mesh(RB(w * 0.74, body * 0.28, d * 0.8, 1.0, 2), m); b2.position.set(x + (rr() - 0.5) * w * 0.2, pod + body * 0.72 + body * 0.14, z); G.add(b2);
    const cr = new THREE.Mesh(RB(w * 0.78, 1.4, d * 0.84, 0.2), MAT.metalDark()); cr.position.set(b2.position.x, h + 0.7, z); G.add(cr);
    sky.push(b1);
  }
  // טבעת בינונית: מבני משרדים נמוכים (3–4 קומות) בין הרובע לקו הרקיע, כך שאין שטח ריק עד האופק. ריקים מבפנים
  for (let k = 0; k < 14; k++) {
    const a = k / 14 * Math.PI * 2 + 0.1; if (Math.abs(a - Math.PI / 2) < 0.32) continue; // ציר הכניסה הדרומי נשאר פתוח
    const R0 = 118 + rr() * 14, x = Math.cos(a) * R0, z = Math.sin(a) * R0 - 10, w = 26 + rr() * 12, d = 16 + rr() * 6, h = 12 + Math.floor(rr() * 3) * 3.6;
    const tex = bgFacade(k * 97 + 3, Math.round(w / 1.6), Math.round(h / 3.6), rr() < 0.5 ? '#cbc6ba' : '#c5ccd0');
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.15 });
    const b = new THREE.Mesh(RB(w, h, d, 0.6, 2), m); b.position.set(x, h / 2, z); b.rotation.y = -a + Math.PI / 2; b.castShadow = false; b.receiveShadow = true; G.add(b);
    const rf = new THREE.Mesh(RB(w + 0.8, 0.6, d + 0.8, 0.1), MAT.wall()); rf.position.set(x, h + 0.3, z); rf.rotation.y = b.rotation.y; G.add(rf);
    W.futureSites.push({ id: 'ring' + k, x, z, w, d, note: 'מבנה רקע, ללא פנים' });
  }
  // חגורת עצים רחוקה סביב הרובע: סוגרת את האופק ומסתירה את קצה הקרקע
  const belt = []; for (let a = 0; a < Math.PI * 2; a += 0.045) { const R0 = 150 + rr() * 40; belt.push({ x: Math.cos(a) * R0, z: Math.sin(a) * R0 - 10, ry: rr() * 6, s: 1.1 + rr() * 0.5 }); }
  place(G, treeTemplate('round', 61, 7, 0.16), belt.filter((_, i) => i % 2 === 0), { shadow: false }); place(G, treeTemplate('tall', 63, 8, 0.16), belt.filter((_, i) => i % 2 === 1), { shadow: false });
  // אתרים להרחבה עתידית בתוך הרובע: מסומנים בלבד (אין תוכן פנימי)
  W.futureSites.push({ id: 'east', x: 72, z: -20, w: 24, d: 30 }, { id: 'west', x: -72, z: -20, w: 24, d: 30 });
  W.district = G; return G;
}
