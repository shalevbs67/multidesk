// הקומה הפתוחה סביב החדרים: בנויה בעקרונות הרובע. לוח קומה גדול, קיר מסך של זכוכית מכל הצדדים ונוף קיץ בחוץ,
// קירות עץ לחדרים עם מסכים עליהם, ספרייה, שורות שולחנות מחשב מסודרות, פינות ישיבה עם ספה ובר משקאות,
// ועמודי מסכים מפוזרים עם מפות חום, נזילות, ליקווידציות והיצע וביקוש. החדרים עצמם נשארים כמו שהיו.
import * as THREE from '../vendor/three.bundle.js';
import { ROOMS, roomAt, roomById, EXITS, PLATE, WALL_H, Surface, mergeSimple, doorInside, portalHalf } from './scene.js';
import { MAT, woodTex } from './rendering/palette.js';
import { RB, BOX, CYL, template, place, single } from './architecture/kit.js';
import { desk, taskChair, monitorSet, sofa, coffeeTable, planter, lounge, pendant, meetingTable } from './architecture/furniture.js';
import { treeTemplate } from './architecture/trees.js';
import { bookshelf } from './architecture/upper.js';
import { makeSky } from './rendering/renderer.js';
import { deskScreen, screenMat } from './rendering/screens.js';
import * as D from './draw.js';
import { heatScreen, liqScreen, sdScreen, depthScreen } from './livedraw.js';
import { hasBook } from './live.js';
import { specBoard } from './rooms.js';
import { deptBoard } from './cmddraw.js';

const PI = Math.PI;
// המרפסת: עומק 5.5 מטר מחוץ לחזית המערבית, ופתח בקיר הזכוכית
const BAL = { depth: 5.5, z0: -4, z1: 18, d0: 6, d1: 9 };
const inRoom = (x, z, m = 0) => ROOMS.some(r => x > r.x1 - m && x < r.x2 + m && z > r.z1 - m && z < r.z2 + m);
// כיוון השמש לנוף הקיץ: גבוה, מדרום-מערב
const SUN = new THREE.Vector3(Math.sin(-0.6) * Math.cos(0.96), Math.sin(0.96), Math.cos(-0.6) * Math.cos(0.96)).normalize();

export function buildOpen(scene, W, S) {
  const G = new THREE.Group(); G.userData.room = 'open'; scene.add(G); W.openGroup = G; W.open = { desks: [], screens: [], spots: [], depts: [] }; const spots = W.open.spots;
  const P = PLATE, cx = (P.x1 + P.x2) / 2, cz = (P.z1 + P.z2) / 2, pw = P.x2 - P.x1, pd = P.z2 - P.z1;
  const col = (x1, z1, x2, z2) => W.addCol(x1, z1, x2, z2);

  // ---------- חוץ: שמיים, דשא, עצים, מבנים רחוקים ----------
  scene.add(makeSky(SUN));
  const lawnM = MAT.lawn().clone(); lawnM.map = lawnM.map.clone(); lawnM.map.needsUpdate = true; lawnM.map.repeat.set(1200 / 9, 1200 / 9);
  const lawn = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200), lawnM); lawn.rotation.x = -PI / 2; lawn.position.set(cx, -0.06, cz); lawn.receiveShadow = true; scene.add(lawn);
  // מדרכת אבן סביב הבניין
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(pw + 12, pd + 12), MAT.paving()); walk.rotation.x = -PI / 2; walk.position.set(cx, -0.04, cz); scene.add(walk);
  {
    let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); const items = [[], [], []];
    for (let i = 0; i < 150; i++) { const a = r() * PI * 2, d = 62 + r() * 70, x = cx + Math.cos(a) * d * 1.1, z = cz + Math.sin(a) * d; items[i % 3].push({ x, y: 0, z, ry: r() * 6, s: 0.85 + r() * 0.35 }); }
    // שורת עצים קרובה לאורך החזיתות
    for (let x = P.x1 + 4; x <= P.x2 - 4; x += 9) { items[0].push({ x, y: 0, z: P.z1 - 11, ry: x, s: 0.9 }); items[1].push({ x, y: 0, z: P.z2 + 11, ry: x, s: 0.95 }); }
    for (let z = P.z1 + 4; z <= P.z2 - 4; z += 9) { items[2].push({ x: P.x1 - 11, y: 0, z, ry: z, s: 0.9 }); items[0].push({ x: P.x2 + 11, y: 0, z, ry: z, s: 0.95 }); }
    [['oak', 3, 11], ['maple', 5, 9], ['linden', 9, 12]].forEach(([k, seed, h], i) => place(scene, treeTemplate(k, seed, h, 0.4), items[i], { receive: false }));
    // מבנים רחוקים בגוונים בהירים
    const bt = template([[BOX(1, 1, 1), MAT.facadeGlass ? MAT.stoneOut() : MAT.wall(), [0, 0.5, 0]]]), bs = [];
    for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2 + 0.2, d = 190 + (i * 53 % 90); bs.push({ x: cx + Math.cos(a) * d, z: cz + Math.sin(a) * d, ry: a, s: 1, h: 18 + (i * 37 % 40), w: 14 + (i * 13 % 14) }); }
    bs.forEach(b => { const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.w * 0.8), i2m(bs.indexOf(b))); m.position.set(b.x, b.h / 2, b.z); m.rotation.y = b.ry; scene.add(m); });
  }

  // ---------- רצפה, תקרה ופסי אור ----------
  const fm = MAT.oak().clone(); fm.map = fm.map.clone(); fm.map.needsUpdate = true; fm.map.repeat.set(pw / 2.2, pd / 2.2); fm.envMapIntensity = 0.25; fm.roughness = 0.68;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), fm); fl.rotation.x = -PI / 2; fl.position.set(cx, -0.012, cz); fl.receiveShadow = true; fl.userData.floor = true; G.add(fl); W.clickables.push(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(pw, pd), MAT.wall()); ce.rotation.x = PI / 2; ce.position.set(cx, WALL_H + 0.01, cz); G.add(ce);
  {
    const geos = [];
    for (let z = P.z1 + 2.5; z < P.z2 - 2; z += 3.6) { let run = null; for (let x = P.x1 + 2; x <= P.x2 - 2; x += 0.5) { const ok = !inRoom(x, z, 0.6); if (ok && run == null) run = x; if ((!ok || x > P.x2 - 2.5) && run != null) { const L = x - run; if (L > 1.5) { const g = new THREE.BoxGeometry(L, 0.012, 0.07); g.translate(run + L / 2, WALL_H - 0.005, z); geos.push(g); } run = null; } } }
    G.add(new THREE.Mesh(mergeSimple(geos), MAT.lightPanel(1.35)));
  }

  // ---------- קיר מסך: זכוכית מהרצפה עד התקרה, משקופים כל 1.5 מטר ----------
  {
    const glassM = new THREE.MeshPhysicalMaterial({ color: '#cfe0e8', transparent: true, opacity: 0.12, roughness: 0.05, envMapIntensity: 0.6, depthWrite: false, side: THREE.DoubleSide });
    const gl = [], mu = [];
    const side = (ax, az, bx, bz) => { const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 1.5), hz = az === bz;
      const g = new THREE.BoxGeometry(hz ? L : 0.02, WALL_H, hz ? 0.02 : L); g.translate((ax + bx) / 2, WALL_H / 2, (az + bz) / 2); gl.push(g);
      for (let i = 0; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, m = new THREE.BoxGeometry(hz ? 0.06 : 0.14, WALL_H, hz ? 0.14 : 0.06); m.translate(x, WALL_H / 2, z); mu.push(m); }
      for (const [y, h] of [[0.06, 0.12], [WALL_H - 0.06, 0.12], [1.05, 0.05]]) { const m = new THREE.BoxGeometry(hz ? L : 0.1, h, hz ? 0.1 : L); m.translate((ax + bx) / 2, y, (az + bz) / 2); mu.push(m); } };
    // בצד המערבי פתח של 3 מטר למרפסת
    side(P.x1, P.z1, P.x2, P.z1); side(P.x1, P.z2, P.x2, P.z2); side(P.x1, P.z1, P.x1, BAL.d0); side(P.x1, BAL.d1, P.x1, P.z2); side(P.x2, P.z1, P.x2, P.z2);
    { const h = new THREE.BoxGeometry(0.16, 0.14, BAL.d1 - BAL.d0); h.translate(P.x1, 2.75, (BAL.d0 + BAL.d1) / 2); mu.push(h); }
    const g = new THREE.Mesh(mergeSimple(gl), glassM); g.renderOrder = 3; G.add(g);
    const m = new THREE.Mesh(mergeSimple(mu), MAT.metalDark()); m.castShadow = true; G.add(m);
    col(P.x1 - 0.3, P.z1 - 0.3, P.x2 + 0.3, P.z1 + 0.35); col(P.x1 - 0.3, P.z2 - 0.35, P.x2 + 0.3, P.z2 + 0.3); col(P.x1 - 0.3, P.z1, P.x1 + 0.35, BAL.d0); col(P.x1 - 0.3, BAL.d1, P.x1 + 0.35, P.z2); col(P.x2 - 0.35, P.z1, P.x2 + 0.3, P.z2);
  }

  // ---------- יציאות מהחדרים: משקוף ושלט עם שם החדר מבחוץ ----------
  for (const e of EXITS) {
    const r = roomById(e.a), [ox, oz] = doorInside(e, 'open', 0.13), nx = Math.sign(ox - e.x), nz = Math.sign(oz - e.z), horiz = nz !== 0;
    const half = portalHalf(e);
    const fr = template([[BOX(horiz ? 0.08 : 0.28, 2.7, horiz ? 0.28 : 0.08), MAT.metalDark(), [horiz ? -half : 0, 1.35, horiz ? 0 : -half]], [BOX(horiz ? 0.08 : 0.28, 2.7, horiz ? 0.28 : 0.08), MAT.metalDark(), [horiz ? half : 0, 1.35, horiz ? 0 : half]], [BOX(horiz ? 2 * half + 0.08 : 0.28, 0.08, horiz ? 0.28 : 2 * half + 0.08), MAT.metalDark(), [0, 2.7, 0]]]);
    // Open passage; retain navigation sign.
    const sf = new Surface(1.9, 0.55, 640, 186, { frame: 'none', keep: true, draw: (c, w, h) => D.sign(c, w, h, r.name, r.sub, r.color) });
    sf.render(); sf.group.position.set(e.x + nx * 0.13, 3.25, e.z + nz * 0.13); sf.group.rotation.y = Math.atan2(nx, nz); sf.mesh.userData.action = { type: 'goto', room: e.a }; G.add(sf.group); W.clickables.push(sf.mesh);
  }

  // ---------- מרפסת מערבית: דק עץ, מעקה זכוכית, גגון, פינת ישיבה ושולחנות קטנים ----------
  {
    const x0 = P.x1 - BAL.depth, x1 = P.x1, z0 = BAL.z0, z1 = BAL.z1, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, bw = x1 - x0, bd = z1 - z0;
    const dm = new THREE.MeshStandardMaterial({ color: '#ffffff', map: woodTex('#8a6c50', 'deck').clone(), roughness: 0.7 }); dm.map.needsUpdate = true; dm.map.wrapS = dm.map.wrapT = THREE.RepeatWrapping; dm.map.repeat.set(bd / 1.0, bw / 2.0); dm.map.rotation = PI / 2;
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(bw, bd), dm); deck.rotation.x = -PI / 2; deck.position.set(mx, 0.005, mz); deck.receiveShadow = true; deck.userData.floor = true; G.add(deck); W.clickables.push(deck);
    const fas = template([[BOX(bw, 0.1, bd), MAT.stoneOut(), [0, -0.05, 0]]]); single(G, fas, mx, 0, mz, 0);
    // מעקה: זכוכית בגובה 1.05 עם מאחז מתכת ועמודים כל 1.5 מטר
    const gl = [], mt = [];
    const rail = (ax, az, bx, bz) => { const hz = az === bz, L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 1.5));
      const g = new THREE.BoxGeometry(hz ? L : 0.02, 0.95, hz ? 0.02 : L); g.translate((ax + bx) / 2, 0.52, (az + bz) / 2); gl.push(g);
      const t = new THREE.BoxGeometry(hz ? L + 0.05 : 0.06, 0.05, hz ? 0.06 : L + 0.05); t.translate((ax + bx) / 2, 1.05, (az + bz) / 2); mt.push(t);
      for (let i = 0; i <= n; i++) { const q = i / n, p = new THREE.BoxGeometry(0.05, 1.05, 0.05); p.translate(ax + (bx - ax) * q, 0.525, az + (bz - az) * q); mt.push(p); }
      col(Math.min(ax, bx) - 0.2, Math.min(az, bz) - 0.2, Math.max(ax, bx) + 0.2, Math.max(az, bz) + 0.2); };
    rail(x0, z0, x0, z1); rail(x0, z0, x1, z0); rail(x0, z1, x1, z1);
    // גגון דק ליד החזית: מצל על החלק הקרוב לבניין
    const cw = 2.4, cg = new THREE.BoxGeometry(cw, 0.12, bd + 0.4); cg.translate(x1 - cw / 2, WALL_H - 0.06, mz); mt.push(cg);
    const rg = new THREE.Mesh(mergeSimple(gl), new THREE.MeshPhysicalMaterial({ color: '#cfe0e8', transparent: true, opacity: 0.2, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide })); rg.renderOrder = 3; G.add(rg);
    const rm = new THREE.Mesh(mergeSimple(mt), MAT.metalDark()); rm.castShadow = true; G.add(rm);
    // שתי כורסאות ושולחן קפה מול הנוף, ספה לאורך הקיר
    place(G, lounge('#B9B3A6'), [{ x: x0 + 1.7, y: 0, z: mz - 1.3, ry: -PI / 2 }, { x: x0 + 1.7, y: 0, z: mz + 1.3, ry: -PI / 2 }]); place(G, coffeeTable(), [{ x: x0 + 1.1, y: 0, z: mz, ry: PI / 2 }]);
    col(x0 + 0.5, mz - 2.1, x0 + 2.4, mz + 2.1);
    // שולחנות עגולים קטנים עם שני כסאות בכל אחד
    const tbl = template([[CYL(0.42, 0.42, 0.03, 28), MAT.marble(), [0, 0.74, 0]], [CYL(0.03, 0.03, 0.72, 10), MAT.metalDark(), [0, 0.37, 0]], [CYL(0.24, 0.26, 0.03, 20), MAT.metalDark(), [0, 0.015, 0]]]), tabs = [{ x: x0 + 2.2, z: z0 + 2.0 }, { x: x0 + 2.2, z: z1 - 2.0 }];
    place(G, tbl, tabs.map(t => ({ ...t, y: 0 }))); place(G, taskChair('#66503E'), tabs.flatMap(t => [{ x: t.x, y: 0, z: t.z - 0.75, ry: PI }, { x: t.x, y: 0, z: t.z + 0.75, ry: 0 }]));
    tabs.forEach(t => col(t.x - 0.5, t.z - 1.1, t.x + 0.5, t.z + 1.1));
    spots.push({ x: x0 + 1.7, z: mz - 1.25, ry: -PI / 2, k: 'sofa' }, { x: x0 + 1.7, z: mz + 1.25, ry: -PI / 2, k: 'chat' }, { x: tabs[0].x, z: tabs[0].z - 0.72, ry: PI, k: 'chat' }, { x: tabs[0].x, z: tabs[0].z + 0.72, ry: 0, k: 'desk' }, { x: tabs[1].x, z: tabs[1].z + 0.72, ry: 0, k: 'chat' });
    // עומדים ליד המעקה, מביטים בנוף
    spots.push({ x: x0 + 0.55, z: z0 + 5.2, ry: PI / 2, k: 'lean' }, { x: x0 + 0.55, z: z1 - 5.6, ry: PI / 2, k: 'lean' }); col(x0, z0 + 4.8, x0 + 0.9, z0 + 5.6); col(x0, z1 - 6, x0 + 0.9, z1 - 5.2);
    place(G, planter(0.62, 0.55), [{ x: x0 + 0.45, y: 0, z: z0 + 0.45 }, { x: x0 + 0.45, y: 0, z: z1 - 0.45 }, { x: x1 - 0.6, y: 0, z: z0 + 0.6 }, { x: x1 - 0.6, y: 0, z: z1 - 0.6 }]);
    // שלט מעל הפתח, מבפנים
    const sf = new Surface(1.9, 0.55, 640, 186, { frame: 'none', keep: true, draw: (c, w, h) => D.sign(c, w, h, 'מרפסת', 'נוף ואוויר', '#327C83') });
    sf.render(); sf.group.position.set(P.x1 + 0.12, 3.25, (BAL.d0 + BAL.d1) / 2); sf.group.rotation.y = PI / 2; G.add(sf.group);
    const l = new THREE.PointLight('#fff1dc', 3, 10, 1.6); l.position.set(x1 - 1.2, WALL_H - 0.4, mz); G.add(l);
  }

  // ---------- מסכים חיים ----------
  const LIVE = {
    m5: ['גרף 5 דקות חי', (c, w, h) => D.wallChart(c, w, h, S.focus, '5m')],
    h1: ['גרף שעה', (c, w, h) => D.wallChart(c, w, h, S.focus, '1h')],
    heat: ['מפת חום: 9 הנכסים', (c, w, h) => heatScreen(c, w, h)],
    liq: ['מפת ליקווידציות משוערת', (c, w, h) => liqScreen(c, w, h, S.focus)],
    sd: ['היצע וביקוש', (c, w, h) => sdScreen(c, w, h, S.focus)],
    depth: ['נזילות: ספר הפקודות', (c, w, h) => hasBook(S.focus) ? depthScreen(c, w, h, S.focus) : liqScreen(c, w, h, S.focus)],
    tiles: ['מחירים', (c, w, h) => D.tiles(c, w, h, S.focus)],
    lots: ['מפרט חוזים MT5: שווי לוט ותנועה', (c, w, h) => specBoard(c, w, h), { type: 'specs' }],
  };
  let nScr = 0;
  function live(kind, x, y, z, ry, w = 3.2, h = 1.8) {
    const dep = kind.startsWith('dept:') && kind.slice(5), [title, draw, action] = dep ? [`לוח המחלקה: ${roomById(dep).name}`, (c, w2, h2) => deptBoard(c, w2, h2, dep)] : LIVE[kind], id = 'open_' + (dep ? 'dept_' + dep : kind) + '_' + (nScr++);
    if (dep) W.open.depts.push(id);
    const px = w >= 3 ? 1536 : 1024, sf = new Surface(w, h, px, Math.round(px * h / w), { frame: 'none', draw });
    const fr = new THREE.Mesh(RB(w + 0.08, h + 0.08, 0.05, 0.01), MAT.metalDark()); fr.position.z = -0.03; sf.group.add(fr);
    W.surfaceOn(G, sf, x, y, z, ry); sf.id = id; sf.title = title; const act = action || { type: 'surface', id }; sf.mesh.userData.action = act; W.byKind[id] = sf; W.liveIds.push(id); W.open.screens.push(id);
    return sf;
  }

  // מסכים על קירות העץ של החדרים, פונים החוצה לקומה הפתוחה, כל 9 מטר בערך, לא מעל יציאה
  {
    // המסך הראשון על כל חדר הוא לוח המחלקה: רק המידע של החדר (פעילות, השערות, ידע חדש, ממצאים, שאלות פתוחות)
    const kinds = ['m5', 'heat', 'liq', 'sd', 'tiles', 'depth', 'h1', 'lots'], doors = EXITS.map(e => [e.x, e.z]), hasDept = new Set(); let k = 0;
    for (const s of W.outerWalls) {
      const L = s.p1 - s.p0; if (L < 4) continue;
      const out = s.horiz ? (inRoom((s.p0 + s.p1) / 2, s.c - 0.4) ? 1 : -1) : (inRoom(s.c - 0.4, (s.p0 + s.p1) / 2) ? 1 : -1);
      const n = Math.max(1, Math.floor(L / 9));
      for (let i = 0; i < n; i++) { const p = s.p0 + L * (i + 0.5) / n, x = s.horiz ? p : s.c + out * 0.14, z = s.horiz ? s.c + out * 0.14 : p;
        if (doors.some(([dx, dz]) => Math.hypot(dx - x, dz - z) < 3)) continue;
        const ry = s.horiz ? (out > 0 ? 0 : PI) : (out > 0 ? PI / 2 : -PI / 2);
        const own = s.horiz ? roomAt(x, s.c - out * 0.4) : roomAt(s.c - out * 0.4, z), dep = own && own.id !== 'lobby' && !hasDept.has(own.id) ? own.id : null;
        if (dep) { hasDept.add(dep); live('dept:' + dep, x, 2.25, z, ry); } else live(kinds[k++ % kinds.length], x, 2.25, z, ry); }
    }
  }

  // עמוד מסכים עצמאי: רגל אבן, גוף אגוז, מסך גדול, פונה לכיוון נתון
  function totem(x, z, ry, kind) {
    single(G, template([[RB(1.9, 0.08, 0.6, 0.02), MAT.stoneOut(), [0, 0.04, 0]], [RB(1.8, 2.5, 0.12, 0.01), MAT.walnut(), [0, 1.33, -0.04]], [RB(0.36, 0.7, 0.18, 0.01), MAT.metalDark(), [0, 0.43, 0]]]), x, 0, z, ry);
    live(kind, x + Math.sin(ry) * 0.06, 1.75, z + Math.cos(ry) * 0.06, ry, 1.6, 0.9);
    const hz = Math.abs(Math.sin(ry)) > 0.5; col(...(hz ? [x - 0.35, z - 1.0, x + 0.35, z + 1.0] : [x - 1.0, z - 0.35, x + 1.0, z + 0.35]));
  }

  // ---------- ריהוט ----------
  // שורות שולחנות מחשב: f = כיוון הפנים של היושב
  const ASSETS9 = ['XAU', 'XAG', 'BTC', 'ETH', 'NQ', 'SPX', 'OIL', 'EUR', 'ILS'];
  function deskRows(list, chairFab = '#3F4A54') {
    place(G, desk({ top: 'oak' }), list.map(d => ({ x: d.x, y: 0, z: d.z, ry: d.f })));
    place(G, taskChair(chairFab), list.map(d => ({ x: d.x - Math.sin(d.f) * 0.62, y: 0, z: d.z - Math.cos(d.f) * 0.62, ry: d.f + PI })));
    const mons = []; list.forEach(d => { const fx = Math.sin(d.f), fz = Math.cos(d.f), rx = Math.cos(d.f), rz = -Math.sin(d.f); for (const s of [-1, 1]) mons.push({ x: d.x + fx * 0.12 + rx * s * 0.34, y: 0.74, z: d.z + fz * 0.12 + rz * s * 0.34, ry: d.f + s * 0.12 }); });
    place(G, monitorSet(), mons);
    mons.forEach((m, i) => { const id = ASSETS9[(i + list.length) % 9], Sx = deskScreen(id); const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.34), screenMat(Sx.t)); pl.position.set(m.x - Math.sin(m.ry) * 0.012, m.y + 0.36, m.z - Math.cos(m.ry) * 0.012); pl.rotation.y = m.ry + PI; G.add(pl); if (!W.open.desks.includes(Sx)) W.open.desks.push(Sx); });
    list.forEach(d => spots.push({ x: d.x - Math.sin(d.f) * 0.6, z: d.z - Math.cos(d.f) * 0.6, ry: d.f + PI, k: 'desk' }));
    list.forEach(d => { const hz = Math.abs(Math.sin(d.f)) > 0.5; col(...(hz ? [d.x - 0.42, d.z - 0.82, d.x + 0.42, d.z + 0.82] : [d.x - 0.82, d.z - 0.42, d.x + 0.82, d.z + 0.42])); });
  }
  const row = (x0, n, z, f, step = 1.7) => Array.from({ length: n }, (_, i) => ({ x: x0 + i * step, z, f }));
  const colm = (x, z0, n, f, step = 1.7) => Array.from({ length: n }, (_, i) => ({ x, z: z0 + i * step, f }));
  // ספרייה: שורות מדפים גב אל גב ושולחן קריאה
  function library(x0, x1, z, rug = '#6E6A62') {
    const xs = []; for (let x = x0; x <= x1; x += 2.05) xs.push(x);
    place(G, bookshelf(3), xs.map(x => ({ x, y: 0, z: z - 0.22, ry: PI })));
    place(G, bookshelf(7), xs.map(x => ({ x, y: 0, z: z + 0.22, ry: 0 })));
    col(x0 - 1.05, z - 0.45, xs[xs.length - 1] + 1.05, z + 0.45);
    // קוראים ליד המדפים, אחד בכל צד
    if (xs.length > 2) spots.push({ x: xs[1] + 0.3, z: z - 0.95, ry: 0, k: 'read' }, { x: xs[xs.length - 2] - 0.2, z: z + 0.95, ry: PI, k: 'read' });
  }
  function readTable(x, z, ry = 0) { single(G, meetingTable(2.4, 1.1, 'oak'), x, 0, z, ry); const ch = []; for (const s of [-1, 1]) for (const t of [-0.6, 0.6]) ch.push({ x: x + Math.cos(ry) * t + Math.sin(ry) * s * 0.92, y: 0, z: z - Math.sin(ry) * t + Math.cos(ry) * s * 0.92, ry: ry + (s > 0 ? 0 : PI) }); place(G, taskChair('#66503E'), ch); ch.forEach((c, i) => { if (i !== 1) spots.push({ x: c.x, z: c.z, ry: c.ry, k: 'desk' }); }); col(x - 1.3, z - 1.3, x + 1.3, z + 1.3); }
  function rugAt(x, z, w, d, c) { const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), MAT.fabric(c)); r.rotation.x = -PI / 2; r.position.set(x, 0.004, z); r.receiveShadow = true; G.add(r); }
  // פינת ישיבה: ספה מול שתי כורסאות ושולחן קפה, על שטיח
  function loungeSet(x, z, ry = 0, fab = '#8A8F87', sofaFab = '#5E6870') {
    const R = (dx, dz) => ({ x: x + dx * Math.cos(ry) + dz * Math.sin(ry), z: z - dx * Math.sin(ry) + dz * Math.cos(ry) });
    rugAt(x, z, 4.4, 3.6, '#B9B3A6');
    place(G, sofa(sofaFab), [{ ...R(0, -1.3), y: 0, ry: ry + PI }]); place(G, lounge(fab), [{ ...R(-1.35, 0.3), y: 0, ry: ry - PI / 2 }, { ...R(1.35, 0.3), y: 0, ry: ry + PI / 2 }]); place(G, coffeeTable(), [{ x, y: 0, z, ry }]);
    place(G, planter(0.62, 0.55), [{ ...R(2.4, -1.6), y: 0 }]);
    // נוכחות: שניים על הספה ואחד בכורסה, פונים זה לזה
    spots.push({ ...R(-0.46, -1.25), ry: ry + PI, k: 'sofa' }, { ...R(0.46, -1.25), ry: ry + PI, k: 'chat' }, { ...R(1.3, 0.3), ry: ry + PI / 2, k: 'sofa' });
    col(x - 2, z - 2, x + 2, z + 2);
  }
  // בר משקאות: דלפק אגוז עם משטח אבן, מדף בקבוקים מאחור, כסאות בר, מנורות תלויות
  function bar(x, z, ry, L = 5) {
    const R = (dx, dz) => ({ x: x + dx * Math.cos(ry) + dz * Math.sin(ry), z: z - dx * Math.sin(ry) + dz * Math.cos(ry) });
    single(G, template([[RB(L, 1.02, 0.62, 0.02), MAT.walnut(), [0, 0.51, 0]], [RB(L + 0.12, 0.05, 0.74, 0.01), MAT.marble(), [0, 1.045, 0.04]], [CYL(0.02, 0.02, L - 0.2, 12), MAT.metal(), [0, 0.22, 0.42], [0, 0, PI / 2]]]), x, 0, z, ry);
    const back = R(0, -1.35); single(G, template([[RB(L, 2.3, 0.36, 0.01), MAT.walnut(), [0, 1.15, 0]], [RB(L - 0.2, 0.03, 0.3, 0.004), MAT.glass(false), [0, 1.2, 0.03]], [RB(L - 0.2, 0.03, 0.3, 0.004), MAT.glass(false), [0, 1.6, 0.03]], [RB(L - 0.2, 0.03, 0.3, 0.004), MAT.glass(false), [0, 2.0, 0.03]], [RB(L, 0.9, 0.5, 0.01), MAT.walnut(), [0, 0.45, 0.06]], [RB(L + 0.04, 0.04, 0.54, 0.005), MAT.marble(), [0, 0.92, 0.06]]]), back.x, 0, back.z, ry);
    // בקבוקים: ענבר, ירוק, שקוף, כהה. גבהים שונים
    const cols = ['#8a4b16', '#2f5a33', '#d9e3e6', '#2a1c14'].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.12, metalness: 0.1, transparent: c === '#d9e3e6', opacity: 0.75 }));
    let s = 5; const rr = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    cols.forEach((m, k) => { const tpl = template([[CYL(0.04, 0.042, 0.22, 14), m, [0, 0.11, 0]], [CYL(0.013, 0.03, 0.07, 10), m, [0, 0.255, 0]], [CYL(0.015, 0.015, 0.03, 8), MAT.metalDark(), [0, 0.3, 0]]]);
      const it = []; for (const y of [1.215, 1.615, 2.015]) for (let t = -L / 2 + 0.2; t < L / 2 - 0.15; t += 0.13) if (Math.floor(rr() * 4) === k) { const q = R(t, -1.35 + 0.05); it.push({ x: q.x, y, z: q.z, ry: rr() * 6, s: 0.85 + rr() * 0.35 }); }
      if (it.length) place(G, tpl, it, { shadow: false }); });
    // כוסות על הדלפק
    const glasses = []; for (let t = -L / 2 + 0.5; t < L / 2 - 0.3; t += 0.9) { const q = R(t, 0.1); glasses.push({ x: q.x, y: 1.07, z: q.z }); }
    place(G, template([[CYL(0.035, 0.028, 0.1, 14), MAT.glass(false), [0, 0.05, 0]]]), glasses, { shadow: false });
    const stools = []; for (let t = -L / 2 + 0.6; t <= L / 2 - 0.5; t += 0.85) { const q = R(t, 0.85); stools.push({ x: q.x, y: 0, z: q.z, ry }); }
    stools.forEach((q, i) => { if (i % 3 !== 1) spots.push({ x: q.x, z: q.z, ry, k: 'stool' }); });
    { const q = R(-L / 4, -0.75); spots.push({ x: q.x, z: q.z, ry: ry + PI, k: 'stand' }); }
    place(G, template([[CYL(0.2, 0.2, 0.07, 20), MAT.leather('#2F3A44'), [0, 0.76, 0]], [CYL(0.025, 0.025, 0.72, 10), MAT.metal(), [0, 0.38, 0]], [CYL(0.22, 0.24, 0.03, 20), MAT.metalDark(), [0, 0.015, 0]], [new THREE.TorusGeometry(0.17, 0.01, 6, 20), MAT.metal(), [0, 0.3, 0], [PI / 2, 0, 0]]]), stools);
    const pend = []; for (let t = -L / 2 + 0.8; t <= L / 2 - 0.7; t += 1.4) { const q = R(t, 0); pend.push({ x: q.x, y: WALL_H, z: q.z }); }
    place(G, pendant(1.6), pend, { shadow: false });
    const c1 = R(-L / 2 - 0.4, -1.6), c2 = R(L / 2 + 0.4, 0.6); col(Math.min(c1.x, c2.x), Math.min(c1.z, c2.z), Math.max(c1.x, c2.x), Math.max(c1.z, c2.z));
    const l = new THREE.PointLight('#ffd7a8', 6, 9, 1.8); const q = R(0, -0.4); l.position.set(q.x, 2.9, q.z); G.add(l);
  }

  // ===== צפון: ספרייה, שורות שולחנות, לאונג׳ ובר =====
  library(-33, -19, -31.2); readTable(-30, -35.6); readTable(-22.5, -35.6); readTable(-26, -27.2);
  rugAt(-26, -35.6, 12, 3.4, '#8C8676');
  // Two collaborative banks, with a broad central aisle and opposing seats.
  deskRows([...row(-8, 4, -34.5, 0, 2.0), ...row(-8, 4, -32.9, PI, 2.0), ...row(4, 4, -34.5, 0, 2.0), ...row(4, 4, -32.9, PI, 2.0)]);
  rugAt(-5, -33.7, 8.8, 4.4, '#a9a69d'); rugAt(7, -33.7, 8.8, 4.4, '#a9a69d');
  bar(35, -35.8, 0, 6); loungeSet(28.5, -30.5, 0); loungeSet(40, -29.5, PI / 2, '#7E8A86', '#3F4A54');
  // ===== מזרח =====
  deskRows([...row(28, 5, -22.5, 0), ...row(28, 5, -20.9, PI)], '#24465E');
  totem(36.5, -4.5, -PI / 2, 'heat'); totem(36.5, 4.5, -PI / 2, 'liq'); loungeSet(41.5, 0, -PI / 2, '#8A8F87', '#66503E');
  library(37, 41.2, 13.5); library(37, 41.2, 19); readTable(39.5, 25, PI / 2);
  deskRows([...row(23, 5, 11, PI), ...row(23, 5, 14.2, PI)]);
  loungeSet(27, 24, PI / 2); planters([[22.5, 29.5], [32, 29.5]]);
  // ===== דרום: לאונג׳ ובר מרכזי, ספרייה, שולחנות =====
  bar(0, 42.6, PI, 7); loungeSet(-5.5, 36.8, PI); loungeSet(5.5, 36.8, PI, '#7E8A86', '#3F4A54');
  library(-33, -21, 39.5); readTable(-27, 35.2); readTable(-21, 35.2);
  deskRows([...row(13, 5, 37.2, 0, 2), ...row(13, 5, 38.8, PI, 2)]);
  rugAt(17, 38, 10.4, 4.4, '#a9a69d');
  // ===== מערב =====
  totem(-30, -16, PI / 2, 'sd'); totem(-30, -10, PI / 2, 'depth'); loungeSet(-31, 2.5, PI / 2);
  deskRows([...colm(-33, 18, 6, PI / 2), ...colm(-29.6, 18, 6, PI / 2)], '#24465E');
  // ===== עמודי מסכים בפינות בין החדרים =====
  totem(-17, -22, PI, 'liq'); totem(17, -22, PI, 'sd'); totem(28, -10, -PI / 2, 'heat'); totem(-21, 24, PI / 2, 'dept:risk'); totem(33.5, 9.5, -PI / 2, 'dept:news'); totem(33.5, 21.5, -PI / 2, 'lots'); totem(-25, -21.5, PI / 2, 'heat');
  function planters(list) { place(G, planter(0.7, 0.6), list.map(([x, z]) => ({ x, y: 0, z }))); list.forEach(([x, z]) => col(x - 0.4, z - 0.4, x + 0.4, z + 0.4)); }
  planters([[P.x1 + 1.6, P.z1 + 1.6], [P.x2 - 1.6, P.z1 + 1.6], [P.x1 + 1.6, P.z2 - 1.6], [-12, -37], [12, -37], [-35, -2], [43, -12]]);

  // תאורה רכה בקומה הפתוחה (נוסף לאור היום)
  for (const [x, z] of [[-26, -31], [3, -32], [34, -30], [37, 0], [32, 20], [0, 38], [-27, 38], [22, 39], [-30, 0], [-30, 22]]) { const l = new THREE.PointLight('#fff1dc', 5, 14, 1.6); l.position.set(x, WALL_H - 0.5, z); G.add(l); }
  return G;
}
function i2m(i) { const c = ['#e8e5de', '#d9dde0', '#cfd6da', '#c9cbc4'][i % 4]; return new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 }); }
// ציור מחדש של מסכי השולחנות בקומה הפתוחה (אחרי עדכון נתונים)
export function redrawOpen(W) { if (W.open) for (const s of W.open.desks) s.draw(); }
