// אולם המחקר: חדר אחד 24×18 מטר, גובה 4.8, זכוכית היקפית שקופה עם מסגרות דקות, בלי קירות פנימיים.
// שולחן אגוז מרכזי 9×2.4 עם 12 עמדות (6 בכל צד), מחשב המייסד בקצה המערבי של השולחן על עמדה מובחנת,
// 8 מסכים תלויים על מוטות מהתקרה לאורך ההיקף, מעל גובה הראש. רחבה חיצונית 12×8 מדרום עם צמחייה, ספסלים ובר קפה קטן.
// חומרים טבעיים ואור יום קבוע. בלי ניאון, בלי Bloom ובלי דמויות.
import * as THREE from '../../vendor/three.bundle.js';
import { RB, CYL, BOX, template, place, single } from '../../js/architecture/kit.js';
import { taskChair, bench, planter } from '../../js/architecture/furniture.js';
import { treeTemplate } from '../../js/architecture/trees.js';
import { MAT, C } from '../../js/rendering/palette.js';

const PI = Math.PI;
export const HALL = { x1: -12, x2: 12, z1: -9, z2: 9, h: 4.8 };
export const TABLE = { x: 0, z: 0, w: 9, d: 2.4, y: 0.75 };
export const PATIO = { x1: -6, x2: 6, z1: 9, z2: 17 };
export const DOOR = { x: 0, w: 2.0 };
// 12 עמדות: 6 בכל צד, כל 1.5 מטר. side=-1 צפון, +1 דרום. הכיסא פונה לשולחן
export const STATIONS = [-1, 1].flatMap(side => [-3.75, -2.25, -0.75, 0.75, 2.25, 3.75].map(x => ({ x, z: side * 1.85, side, ry: side < 0 ? 0 : PI })));
export const FOUNDER = { x: -5.75, z: 0, ry: -PI / 2, chair: { x: -6.55, z: 0 } };
// 8 מסכים תלויים: מיקום, כיוון (פונים למרכז), גובה תחתית 2.55 מטר
export const SCREENS = [
  { id: 'heat', x: -6, z: -8, ry: 0 }, { id: 'chart', x: 0, z: -8, ry: 0 }, { id: 'news', x: 6, z: -8, ry: 0 },
  { id: 'evidence', x: 11, z: -3.5, ry: -PI / 2 }, { id: 'counter', x: 11, z: 3.5, ry: -PI / 2 },
  { id: 'research', x: 6, z: 8, ry: PI }, { id: 'replay', x: -6, z: 8, ry: PI },
  { id: 'liquidity', x: -11, z: 0, ry: PI / 2 },
];
export const SCREEN_SIZE = { w: 2.4, h: 1.35, bottom: 2.55 };

export function buildHall(scene, { quality = 'medium' } = {}) {
  const G = new THREE.Group(); G.name = 'hall'; scene.add(G);
  const H = HALL, w = H.x2 - H.x1, d = H.z2 - H.z1, cx = (H.x1 + H.x2) / 2, cz = (H.z1 + H.z2) / 2;
  const clickables = [];

  // ---------- חוץ: דשא, שביל אבן, עצים ----------
  const lawnM = MAT.lawn().clone(); lawnM.map = lawnM.map.clone(); lawnM.map.needsUpdate = true; lawnM.map.wrapS = lawnM.map.wrapT = THREE.RepeatWrapping; lawnM.map.repeat.set(60, 60);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), lawnM); lawn.rotation.x = -PI / 2; lawn.position.y = -0.05; lawn.receiveShadow = true; G.add(lawn);
  const paveM = MAT.paving(); const apron = new THREE.Mesh(new THREE.PlaneGeometry(w + 4, d + 4), paveM); apron.rotation.x = -PI / 2; apron.position.set(cx, -0.03, cz); apron.receiveShadow = true; G.add(apron);

  // ---------- רצפת אבן מט בהירה ותקרה בהירה ----------
  const floorM = MAT.pavingIn().clone(); floorM.map = floorM.map.clone(); floorM.map.needsUpdate = true; floorM.map.wrapS = floorM.map.wrapT = THREE.RepeatWrapping; floorM.map.repeat.set(w / 3, d / 3); floorM.roughness = 0.82;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), floorM); floor.rotation.x = -PI / 2; floor.position.set(cx, 0, cz); floor.receiveShadow = true; floor.userData.floor = true; G.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), MAT.wall()); ceil.rotation.x = PI / 2; ceil.position.set(cx, H.h, cz); G.add(ceil);
  // פנלי אור ליניאריים בתקרה (חומר בסיסי בהיר, לא ניאון)
  const lp = []; for (let z = H.z1 + 2.25; z < H.z2 - 1; z += 3) { const p = new THREE.PlaneGeometry(w - 4, 0.12); p.rotateX(PI / 2); p.translate(cx, H.h - 0.01, z); lp.push(p); }
  G.add(new THREE.Mesh(mergeAll(lp), MAT.lightPanel(1.15)));

  // ---------- עמודים נושאים: ארבעה עמודים דקים מחוץ למעברים ----------
  const colT = template([[CYL(0.16, 0.16, H.h, 24), MAT.stoneOut(), [0, H.h / 2, 0]], [CYL(0.22, 0.22, 0.06, 24), MAT.metalDark(), [0, 0.03, 0]]]);
  place(G, colT, [[-8, -4.6], [8, -4.6], [-8, 4.6], [8, 4.6]].map(([x, z]) => ({ x, y: 0, z })));

  // ---------- זכוכית היקפית: מהרצפה לתקרה, פרופילים דקים כל 1.5 מטר, פתח כניסה בדרום ----------
  const glassM = new THREE.MeshPhysicalMaterial({ color: '#d6e6ee', transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 0.8 });
  const gl = [], mu = [];
  const side = (ax, az, bx, bz, skip) => {
    const L = Math.hypot(bx - ax, bz - az), hz = az === bz, n = Math.round(L / 1.5);
    const seg = (p0, p1) => { const l = p1 - p0; if (l < 0.05) return; const g = new THREE.BoxGeometry(hz ? l : 0.02, H.h, hz ? 0.02 : l); g.translate(hz ? (p0 + p1) / 2 : ax, H.h / 2, hz ? az : (p0 + p1) / 2); gl.push(g); };
    const a0 = hz ? Math.min(ax, bx) : Math.min(az, bz), a1 = hz ? Math.max(ax, bx) : Math.max(az, bz);
    if (skip) { seg(a0, skip[0]); seg(skip[1], a1); } else seg(a0, a1);
    for (let i = 0; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; const m = new THREE.BoxGeometry(hz ? 0.045 : 0.09, H.h, hz ? 0.09 : 0.045); m.translate(x, H.h / 2, z); mu.push(m); }
    for (const [y, hh] of [[0.04, 0.08], [H.h - 0.04, 0.08]]) { const m = new THREE.BoxGeometry(hz ? L : 0.08, hh, hz ? 0.08 : L); m.translate((ax + bx) / 2, y, (az + bz) / 2); mu.push(m); }
  };
  side(H.x1, H.z1, H.x2, H.z1); side(H.x1, H.z2, H.x2, H.z2, [DOOR.x - DOOR.w / 2, DOOR.x + DOOR.w / 2]); side(H.x1, H.z1, H.x1, H.z2); side(H.x2, H.z1, H.x2, H.z2);
  // כניסה: משקוף, זכוכית מעל הפתח, ושתי כנפי זכוכית פתוחות לצדדים
  { const y0 = 2.6, g = new THREE.BoxGeometry(DOOR.w, H.h - y0, 0.02); g.translate(DOOR.x, (H.h + y0) / 2, H.z2); gl.push(g);
    for (const s of [-1, 1]) { const m = new THREE.BoxGeometry(0.08, y0, 0.1); m.translate(DOOR.x + s * DOOR.w / 2, y0 / 2, H.z2); mu.push(m); const lf = new THREE.BoxGeometry(0.95, 2.5, 0.02); lf.translate(DOOR.x + s * (DOOR.w / 2 + 0.5), 1.27, H.z2 + 0.08); gl.push(lf); const hd = new THREE.BoxGeometry(0.03, 0.9, 0.05); hd.translate(DOOR.x + s * (DOOR.w / 2 + 0.1), 1.1, H.z2 + 0.13); mu.push(hd); }
    const tr = new THREE.BoxGeometry(DOOR.w + 0.1, 0.08, 0.12); tr.translate(DOOR.x, y0, H.z2); mu.push(tr); }
  const glass = new THREE.Mesh(mergeAll(gl), glassM); glass.renderOrder = 3; glass.name = 'glass'; G.add(glass);
  const frames = new THREE.Mesh(mergeAll(mu), MAT.metalDark()); frames.castShadow = true; G.add(frames);

  // ---------- שולחן אגוז מרכזי 9×2.4 ----------
  const T = TABLE;
  single(G, template([
    [RB(T.w, 0.06, T.d, 0.02, 3), MAT.walnut(), [0, T.y - 0.03, 0]],
    [RB(0.5, T.y - 0.06, 1.2, 0.02), MAT.metalDark(), [-T.w / 2 + 1.2, (T.y - 0.06) / 2, 0]],
    [RB(0.5, T.y - 0.06, 1.2, 0.02), MAT.metalDark(), [T.w / 2 - 1.2, (T.y - 0.06) / 2, 0]],
    [RB(T.w - 3, 0.12, 0.3, 0.01), MAT.metalDark(), [0, T.y - 0.16, 0]],
  ]), T.x, 0, T.z);

  // ---------- 12 עמדות: כיסא, מסך, מקלדת ----------
  place(G, taskChair('#4A5660'), STATIONS.map(s => ({ x: s.x, y: 0, z: s.z, ry: s.ry + PI })));
  const monT = template([[RB(0.6, 0.36, 0.025, 0.006), MAT.metalDark(), [0, 0.3, 0]], [RB(0.05, 0.18, 0.03, 0.006), MAT.metal(), [0, 0.09, -0.03]], [RB(0.2, 0.012, 0.14, 0.004), MAT.metal(), [0, 0.006, -0.03]], [RB(0.42, 0.016, 0.13, 0.004), MAT.leather('#2b3239'), [0, 0.008, 0.32]]]);
  const mons = STATIONS.map(s => ({ x: s.x, y: T.y, z: s.side * 0.62, ry: s.side < 0 ? PI : 0 }));
  place(G, monT, mons);
  const stationScreens = STATIONS.map((s, i) => { const m = mons[i], pl = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.32), new THREE.MeshBasicMaterial({ color: '#1a232b', toneMapped: false })); pl.position.set(m.x, T.y + 0.3, m.z + (s.side < 0 ? -0.014 : 0.014)); pl.rotation.y = s.side < 0 ? PI : 0; G.add(pl); pl.userData.action = { type: 'station', index: i }; clickables.push(pl); return pl; });

  // ---------- מחשב המייסד: עמדה מובחנת בקצה המערבי של השולחן ----------
  const F = FOUNDER, fg = new THREE.Group(); fg.position.set(F.x, 0, F.z); fg.rotation.y = F.ry; G.add(fg);
  for (const [geo, m] of template([
    [RB(2.0, 0.05, 0.95, 0.02, 3), MAT.walnut(), [0, 0.77, 0]],
    [RB(1.4, 0.006, 0.5, 0.004), MAT.leather('#3a2e26'), [0, 0.797, 0.12]],
    [RB(0.08, 0.74, 0.8, 0.02), MAT.walnut(), [-0.95, 0.37, 0]], [RB(0.08, 0.74, 0.8, 0.02), MAT.walnut(), [0.95, 0.37, 0]],
    [RB(1.8, 0.5, 0.03, 0.01), MAT.walnut(), [0, 0.45, -0.4]],
    [RB(0.07, 0.3, 0.05, 0.01), MAT.metal(), [0, 0.95, -0.2]], [RB(0.3, 0.012, 0.2, 0.005), MAT.metal(), [0, 0.806, -0.2]],
  ])) { const me = new THREE.Mesh(geo, m); me.castShadow = me.receiveShadow = true; fg.add(me); }
  // שלושה מסכים בזווית: מרכזי גדול ושניים בצדדים
  const fScreens = [];
  for (const [x, ry, ww] of [[0, 0, 0.95], [-0.86, 0.38, 0.7], [0.86, -0.38, 0.7]]) {
    const back = new THREE.Mesh(RB(ww + 0.04, 0.46, 0.03, 0.008), MAT.metalDark()); back.position.set(x, 1.28, -0.2 + Math.abs(x) * 0.18); back.rotation.y = ry; fg.add(back);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(ww, 0.42), new THREE.MeshBasicMaterial({ color: '#1a232b', toneMapped: false })); pl.position.set(x + Math.sin(ry) * 0.017, 1.28, -0.2 + Math.abs(x) * 0.18 + Math.cos(ry) * 0.017); pl.rotation.y = ry; fg.add(pl);
    pl.userData.action = { type: 'founder' }; clickables.push(pl); fScreens.push(pl);
  }
  { const ch = single(G, template([[RB(0.62, 0.1, 0.6, 0.04, 3), MAT.leather('#3a2e26'), [0, 0.5, 0]], [RB(0.6, 0.8, 0.1, 0.04, 3), MAT.leather('#3a2e26'), [0, 1.0, 0.27], [-0.08, 0, 0]], [CYL(0.03, 0.03, 0.4, 12), MAT.metal(), [0, 0.25, 0]], [CYL(0.32, 0.32, 0.03, 24), MAT.metalDark(), [0, 0.02, 0]]]), F.chair.x, 0, F.chair.z, -PI / 2); void ch; }
  // שלט קטן על השולחן: "מחשב המייסד"
  const plate = labelPlane('מחשב המייסד', 0.7, 0.16, '#24465E'); plate.position.set(F.x + 0.49, 0.6, F.z); plate.rotation.y = PI / 2; G.add(plate); plate.userData.action = { type: 'founder' }; clickables.push(plate);

  // ---------- 8 מסכים תלויים על מוטות מהתקרה ----------
  const S = SCREEN_SIZE, hung = [], rods = [];
  for (const s of SCREENS) {
    const g = new THREE.Group(); g.position.set(s.x, S.bottom + S.h / 2, s.z); g.rotation.y = s.ry; G.add(g);
    const body = new THREE.Mesh(RB(S.w + 0.06, S.h + 0.06, 0.05, 0.01), MAT.metalDark()); body.position.z = -0.03; g.add(body);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(S.w, S.h), new THREE.MeshBasicMaterial({ color: '#1a232b', toneMapped: false })); g.add(face);
    face.userData.action = { type: 'screen', id: s.id }; body.userData.action = face.userData.action; clickables.push(face, body);
    const top = S.bottom + S.h;
    for (const k of [-1, 1]) { const r = new THREE.CylinderGeometry(0.012, 0.012, H.h - top, 8); const off = k * (S.w / 2 - 0.25); r.translate(s.x + Math.cos(s.ry) * off, (H.h + top) / 2, s.z - Math.sin(s.ry) * off); rods.push(r); }
    hung.push({ ...s, group: g, face });
  }
  G.add(new THREE.Mesh(mergeAll(rods), MAT.metal()));

  // ---------- רחבה חיצונית 12×8: אבן, צמחייה, ספסלים, בר קפה קטן ----------
  const P = PATIO, pw = P.x2 - P.x1, pd = P.z2 - P.z1;
  const deck = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), MAT.paving()); deck.rotation.x = -PI / 2; deck.position.set((P.x1 + P.x2) / 2, 0.005, (P.z1 + P.z2) / 2); deck.receiveShadow = true; G.add(deck);
  place(G, bench(), [{ x: -4, y: 0, z: 13, ry: PI / 2 }, { x: 4, y: 0, z: 13, ry: -PI / 2 }, { x: -1.6, y: 0, z: 16.2, ry: 0 }]);
  place(G, planter(0.62, 0.55), [[-5.4, 9.8], [5.4, 9.8], [-5.4, 16.4], [5.4, 16.4], [1.6, 16.4]].map(([x, z]) => ({ x, y: 0, z })));
  // בר קפה דקורטיבי: דלפק, מכונה, שלושה כסאות
  single(G, template([[RB(2.4, 1.0, 0.6, 0.02), MAT.walnut(), [0, 0.5, 0]], [RB(2.5, 0.04, 0.7, 0.01), MAT.marble(), [0, 1.02, 0]], [RB(0.45, 0.4, 0.35, 0.03), MAT.metal(), [-0.6, 1.24, -0.1]], [RB(0.3, 0.08, 0.3, 0.01), MAT.metalDark(), [0.5, 1.08, -0.1]]]), 3.4, 0, 15.6, PI);
  place(G, template([[CYL(0.18, 0.18, 0.06, 18), MAT.leather('#2F3A44'), [0, 0.76, 0]], [CYL(0.022, 0.022, 0.72, 10), MAT.metal(), [0, 0.38, 0]], [CYL(0.2, 0.22, 0.03, 18), MAT.metalDark(), [0, 0.015, 0]]]), [2.6, 3.4, 4.2].map(x => ({ x, y: 0, z: 14.8 })));
  // עצים: מעטים, מסביב לרחבה ולאורך החזיתות
  const trees = quality === 'low' ? [[-8, 14], [8, 14], [-16, -4], [16, 4]] : [[-8, 14], [8, 14], [-8.5, 19], [8.5, 19], [-16, -4], [16, 4], [-16, 6], [16, -6], [-6, -14], [6, -14]];
  place(G, treeTemplate('oak', 3, 9, quality === 'low' ? 0.4 : 0.7), trees.map(([x, z], i) => ({ x, y: 0, z, ry: i, s: 0.9 + (i % 3) * 0.08 })), { receive: false });

  return { group: G, clickables, hung, stationScreens, founderScreens: fScreens, glass };
}

function mergeAll(geos) {
  const parts = geos.map(g => g.index ? g.toNonIndexed() : g);
  let n = 0; parts.forEach(g => n += g.attributes.position.count);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
  for (const g of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; g.dispose(); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.computeBoundingSphere(); return out;
}

// שלט טקסט קטן (canvas), RTL
function labelPlane(text, w, h, bg) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#ffffff'; x.font = `700 ${Math.round(c.height * 0.5)}px system-ui, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText(text, c.width / 2, c.height / 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
}
export { C };
