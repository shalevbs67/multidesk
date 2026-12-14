// משרד המייסד: חדר מנהלים בפינה הדרום-מזרחית של הקומה הפתוחה (x 31..45, z 31..45).
// חלונות פנורמיים מזרחה ודרומה (קיר המסך של הקומה), קירות פנימיים מזכוכית עם מסגרות דקות וקירות טיח בהירים,
// רצפת אגוז עם מסגרת אבן בהירה, ספריית אגוז עם תאורת לד, שולחן מנהלים עם מסך פנורמי מעוקל (מרכז הפיקוד),
// פינת ישיבות ל-8 מול מסך קיר גדול עם תאורה אחורית, פינת ישיבה ליד החלון, 4 יצירות אמנות מופשטות, צמחים ואור חם.
// פלטה: אגוז #66503E, אבן בהירה #E8E5DE, מתכת כהה #343D45, זהב מעודן #B69A65, קירות #F2F0EA.
import * as THREE from '../vendor/three.bundle.js';
import { WALL_H, Surface, GLASS_M, mergeSimple } from './scene.js';
import { MAT } from './rendering/palette.js';
import { RB, BOX, CYL, template, place, single } from './architecture/kit.js';
import { sofa, coffeeTable, planter, lounge, meetingTable } from './architecture/furniture.js';
import { deskDash, wallDash } from './cmddraw.js';

const PI = Math.PI;
export const OFFICE = { x1: 31, x2: 45, z1: 31, z2: 45, door: [33.6, 35.2], out: [29.6, 34.4], in: [32.6, 34.4], table: [36.4, 41.4], seat: { x: 38, z: 33.72, ry: PI } };
const inOffice = (x, z) => x > OFFICE.x1 && x < OFFICE.x2 && z > OFFICE.z1 && z < OFFICE.z2;
export { inOffice };

let GOLD = null, WASH = null, SHELL = null;
const wash = () => WASH || (WASH = new THREE.MeshBasicMaterial({ color: '#f3d9b0', transparent: true, opacity: 0.22, toneMapped: false, depthWrite: false }));
const shellM = () => SHELL || (SHELL = (() => { const m = MAT.metalDark().clone(); m.side = THREE.DoubleSide; return m; })());
const gold = () => GOLD || (GOLD = new THREE.MeshStandardMaterial({ color: '#B69A65', metalness: 0.88, roughness: 0.3, envMapIntensity: 1.2 }));
const stoneM = () => { const m = MAT.pavingIn().clone(); m.map = m.map.clone(); m.map.needsUpdate = true; m.map.repeat.set(4, 4); m.bumpMap = null; m.roughness = 0.42; return m; };
const walnutFloor = (w, d) => { const m = MAT.walnut().clone(); m.map = m.map.clone(); m.map.needsUpdate = true; m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.map.repeat.set(w / 1.6, d / 3.2); m.roughness = 0.38; m.envMapIntensity = 0.5; return m; };

// יצירת אמנות מופשטת-אדריכלית: מישורים, קשתות וקווים בגווני הפלטה. דטרמיניסטית לפי seed
function artTex(seed, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
  let s = seed * 9301 + 49297; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const P = [['#E8E5DE', '#66503E', '#24465E', '#B69A65', '#C9CBC4', '#F2F0EA', '#343D45'], ['#F2F0EA', '#B69A65', '#5E6870', '#66503E', '#D9DDE0', '#327C83', '#E8E5DE'], ['#EAE8E2', '#24465E', '#B69A65', '#8C8676', '#C9D6E2', '#343D45', '#F2F0EA']][seed % 3];
  x.fillStyle = P[0]; x.fillRect(0, 0, w, h);
  // שדות צבע גדולים
  for (let i = 0; i < 5; i++) { x.globalAlpha = 0.85; x.fillStyle = P[1 + Math.floor(r() * (P.length - 1))]; const a = r() * w * 0.7, b = r() * h * 0.7; x.fillRect(a, b, w * (0.18 + r() * 0.4), h * (0.16 + r() * 0.42)); }
  // קשת אדריכלית
  x.globalAlpha = 1; x.fillStyle = P[2]; const ax = w * (0.25 + r() * 0.4), aw = w * (0.18 + r() * 0.16), ab = h * 0.92; x.beginPath(); x.moveTo(ax, ab); x.lineTo(ax, ab - h * 0.38); x.arc(ax + aw / 2, ab - h * 0.38, aw / 2, PI, 0); x.lineTo(ax + aw, ab); x.closePath(); x.fill();
  // קווים דקים בזהב ובכהה
  x.strokeStyle = '#B69A65'; x.lineWidth = Math.max(2, w / 260); for (let i = 0; i < 3; i++) { x.beginPath(); const y = h * (0.15 + r() * 0.7); x.moveTo(w * r() * 0.3, y); x.lineTo(w * (0.6 + r() * 0.4), y); x.stroke(); }
  x.strokeStyle = '#343D45'; x.lineWidth = Math.max(1, w / 500); for (let i = 0; i < 2; i++) { x.beginPath(); const xx = w * (0.1 + r() * 0.8); x.moveTo(xx, h * r() * 0.3); x.lineTo(xx, h * (0.6 + r() * 0.4)); x.stroke(); }
  // עיגול שמש
  x.fillStyle = P[3]; x.beginPath(); x.arc(w * (0.6 + r() * 0.3), h * (0.18 + r() * 0.2), Math.min(w, h) * (0.06 + r() * 0.06), 0, 7); x.fill();
  // מרקם בד
  x.globalAlpha = 0.05; for (let i = 0; i < w; i += 3) { x.fillStyle = i % 6 ? '#000' : '#fff'; x.fillRect(i, 0, 1, h); } x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
// תמונה ממוסגרת: מסגרת אגוז דקה עם פספרטו
function artwork(G, x, y, z, ry, w, h, seed, light = true) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; G.add(g);
  const fr = new THREE.Mesh(RB(w + 0.1, h + 0.1, 0.05, 0.006), MAT.walnut()); fr.castShadow = true; g.add(fr);
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.04, h + 0.04), new THREE.MeshStandardMaterial({ color: '#F4F2EC', roughness: 0.9 })); mat.position.z = 0.026; g.add(mat);
  const cv = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.06, h - 0.06), new THREE.MeshStandardMaterial({ map: artTex(seed, Math.round(512 * w / Math.max(w, h)), Math.round(512 * h / Math.max(w, h))), roughness: 0.85 })); cv.position.z = 0.028; g.add(cv);
  if (light) { const l = new THREE.Mesh(RB(Math.min(0.9, w * 0.5), 0.035, 0.12, 0.01), gold()); l.position.set(0, h / 2 + 0.16, 0.1); g.add(l); const b = new THREE.Mesh(BOX(Math.min(0.86, w * 0.48), 0.006, 0.04), MAT.lightPanel(1.8)); b.position.set(0, h / 2 + 0.14, 0.12); g.add(b); }
  return g;
}
// מסך מעוקל: מישור עם עיקום לכיוון הצופה (רדיוס R)
function curved(w, h, R, seg = 48, push = 0) {
  const g = new THREE.PlaneGeometry(w, h, seg, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), a = x / R; p.setX(i, R * Math.sin(a)); p.setZ(i, R * (1 - Math.cos(a)) + push); }
  g.computeVertexNormals(); return g;
}
// כיסא ישיבות מעור: בסיס כוכב, משענת גבוהה
function meetChair(c = '#343D45', high = false) {
  const F = MAT.leather(c), Dk = MAT.metalDark(), Mt = MAT.metal(), P = [], bh = high ? 0.78 : 0.56;
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; P.push([RB(0.32, 0.025, 0.05, 0.01), Mt, [Math.sin(a) * 0.16, 0.07, Math.cos(a) * 0.16], [0, a + PI / 2, 0]], [new THREE.SphereGeometry(0.024, 10, 8), Dk, [Math.sin(a) * 0.31, 0.024, Math.cos(a) * 0.31]]); }
  P.push([CYL(0.024, 0.024, 0.34, 14), Mt, [0, 0.26, 0]], [RB(0.54, 0.09, 0.52, 0.035, 3), F, [0, 0.48, 0]], [RB(0.52, bh, 0.08, 0.04, 3), F, [0, 0.55 + bh / 2, 0.27], [-0.08, 0, 0]]);
  for (const s of [-1, 1]) P.push([RB(0.05, 0.03, 0.34, 0.012), Mt, [s * 0.29, 0.7, 0.03]], [RB(0.03, 0.18, 0.03, 0.01), Mt, [s * 0.29, 0.6, 0.15]]);
  return template(P);
}
// ספריית אגוז עם תאורת לד מתחת לכל מדף, ארונות סגורים בבסיס, ספרים ופריטי עיצוב
function shelving(G, x0, x1, z, seed) {
  const W = MAT.walnut(), D = 0.42, H = 3.05, L = x1 - x0, cx = (x0 + x1) / 2, n = Math.round(L / 1.2), P = [];
  P.push([BOX(L, H, 0.03), W, [0, H / 2, -D / 2 + 0.015]], [BOX(L, 0.04, D), W, [0, H, 0]], [BOX(L - 0.02, 0.72, D - 0.02), W, [0, 0.36, 0.01]]);
  for (let i = 0; i <= n; i++) P.push([BOX(0.035, H, D), W, [-L / 2 + i * L / n, H / 2, 0]]);
  for (let i = 0; i < n; i++) { const xm = -L / 2 + (i + 0.5) * L / n; P.push([BOX(0.004, 0.6, 0.004), MAT.metalDark(), [xm, 0.36, D / 2 + 0.008]], [RB(0.18, 0.02, 0.02, 0.006), gold(), [xm, 0.64, D / 2 + 0.012]]); }
  const ys = [1.28, 1.86, 2.44];
  for (const y of [0.74, ...ys]) P.push([BOX(L, 0.03, D), W, [0, y, 0]]);
  // לד: פס זוהר בקצה הקדמי, מתחת לכל מדף
  for (const y of [...ys, H]) P.push([BOX(L - 0.1, 0.008, 0.02), MAT.lightPanel(1.7), [0, y - 0.022, D / 2 - 0.05]]);
  // אור לד שנשפך על הגב (פס רחב ועדין)
  for (const y of [0.74, ...ys]) P.push([BOX(L - 0.06, 0.3, 0.002), wash(), [0, y + 0.18, -D / 2 + 0.032]]);
  single(G, template(P), cx, 0, z, 0);
  // ספרים ופריטים
  let s = seed * 9301 + 49297; const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const tones = ['#24465E', '#66503E', '#A8B0B5', '#52616C', '#E8E5DE', '#7d4f43', '#3e4a43', '#C9CBC4'].map(c => MAT.leather(c)), B = [];
  for (const y of [0.755, ...ys.map(v => v + 0.015)]) { for (let i = 0; i < n; i++) { const a = x0 + i * L / n + 0.06, b = a + L / n - 0.12; let xx = a; const mode = Math.floor(r() * 4);
      if (mode === 0) { // פריט עיצוב: כדור זהב או אגרטל
        B.push(['obj', (a + b) / 2, y, r()]); continue; }
      const stop = mode === 1 ? a + (b - a) * 0.55 : b; while (xx < stop) { const w = 0.025 + r() * 0.04, h = 0.22 + r() * 0.14; if (r() < 0.08) { xx += 0.1; continue; } B.push(['book', xx + w / 2, y, w, h, Math.floor(r() * tones.length)]); xx += w + 0.003; }
      if (mode === 1) B.push(['stack', (stop + b) / 2 + 0.03, y, r()]); } }
  const byTone = tones.map(() => []);
  B.filter(b => b[0] === 'book').forEach(([, bx, by, w, h, t]) => byTone[t].push({ x: bx, y: by, z: z + 0.03, s: 1, w, h }));
  byTone.forEach((L2, t) => { if (!L2.length) return; const g = new THREE.BoxGeometry(1, 1, 0.26); g.translate(0, 0.5, 0); const m = new THREE.InstancedMesh(g, tones[t], L2.length); const M = new THREE.Matrix4(); L2.forEach((b, i) => { M.makeScale(b.w, b.h, 1); M.setPosition(b.x, b.y, b.z); m.setMatrixAt(i, M); }); m.castShadow = true; m.receiveShadow = true; G.add(m); });
  for (const [k, bx, by, q] of B) {
    if (k === 'obj') { if (q < 0.5) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 16), gold()); m.position.set(bx, by + 0.075, z + 0.02); G.add(m); } else { const m = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.06, 0], [0.08, 0.06], [0.05, 0.2], [0.035, 0.26], [0.045, 0.28]].map(([a, b]) => new THREE.Vector2(a, b)), 24), new THREE.MeshStandardMaterial({ color: q > 0.75 ? '#E8E5DE' : '#343D45', roughness: 0.35 })); m.position.set(bx, by, z + 0.02); G.add(m); } }
    if (k === 'stack') for (let j = 0; j < 4; j++) { const m = new THREE.Mesh(BOX(0.24 - j * 0.015, 0.035, 0.18), tones[(j + Math.floor(q * 8)) % tones.length]); m.position.set(bx, by + 0.018 + j * 0.036, z + 0.02); m.rotation.y = (j - 1.5) * 0.05; G.add(m); }
  }
}

export function buildOffice(G, W, S) {
  const O = OFFICE, H = WALL_H, cx = (O.x1 + O.x2) / 2, cz = (O.z1 + O.z2) / 2, col = (a, b, c, d) => W.addCol(a, b, c, d), clicks = [];
  const g = new THREE.Group(); g.userData.room = 'open'; G.add(g);
  // ---------- רצפה: אבן בהירה במסגרת, אגוז במרכז, פס זהב דק ביניהם ----------
  { const st = new THREE.Mesh(new THREE.PlaneGeometry(O.x2 - O.x1, O.z2 - O.z1), stoneM()); st.rotation.x = -PI / 2; st.position.set(cx, 0.003, cz); st.receiveShadow = true; st.userData.floor = true; g.add(st); clicks.push(st);
    const iw = O.x2 - O.x1 - 1.3, id = O.z2 - O.z1 - 1.3, wf = new THREE.Mesh(new THREE.PlaneGeometry(iw, id), walnutFloor(iw, id)); wf.rotation.x = -PI / 2; wf.position.set(cx, 0.006, cz); wf.receiveShadow = true; wf.userData.floor = true; g.add(wf); clicks.push(wf);
    const gl = []; for (const [w, d, x, z] of [[iw + 0.06, 0.03, cx, cz - id / 2], [iw + 0.06, 0.03, cx, cz + id / 2], [0.03, id, cx - iw / 2, cz], [0.03, id, cx + iw / 2, cz]]) { const b = new THREE.BoxGeometry(w, 0.004, d); b.translate(x, 0.008, z); gl.push(b); }
    g.add(new THREE.Mesh(mergeSimple(gl), gold())); }
  // שטיח בפינת הישיבה ומתחת לשולחן הישיבות
  const rug = (x, z, w, d, c) => { const r = new THREE.Mesh(new THREE.PlaneGeometry(w, d), MAT.fabric(c)); r.rotation.x = -PI / 2; r.position.set(x, 0.01, z); r.receiveShadow = true; g.add(r); };
  rug(42.6, 36.6, 3.6, 3.4, '#B9B3A6'); rug(O.table[0], O.table[1], 6.6, 3.6, '#8C8676');
  // ---------- קירות: טיח בהיר בפנים, חיפוי אגוז בחוץ, זכוכית עם מסגרות מתכת דקות ----------
  const T = 0.14, plaster = MAT.wall(), clad = MAT.walnut();
  const solidX = (z0, z1) => { const b = new THREE.Mesh(BOX(T, H, z1 - z0), plaster); b.position.set(O.x1, H / 2, (z0 + z1) / 2); b.castShadow = b.receiveShadow = true; g.add(b); const c = new THREE.Mesh(BOX(0.03, H, z1 - z0), clad); c.position.set(O.x1 - T / 2 - 0.015, H / 2, (z0 + z1) / 2); g.add(c); col(O.x1 - 0.12, z0, O.x1 + 0.12, z1); };
  const solidZ = (x0, x1) => { const b = new THREE.Mesh(BOX(x1 - x0, H, T), plaster); b.position.set((x0 + x1) / 2, H / 2, O.z1); b.castShadow = b.receiveShadow = true; g.add(b); const c = new THREE.Mesh(BOX(x1 - x0, H, 0.03), clad); c.position.set((x0 + x1) / 2, H / 2, O.z1 - T / 2 - 0.015); g.add(c); col(x0, O.z1 - 0.12, x1, O.z1 + 0.12); };
  solidZ(O.x1 - T / 2, O.x2); solidX(O.z1, O.door[0]); solidX(38.4, O.z2);
  // מחיצת זכוכית בין הדלת לקיר המסך, ודלת זכוכית הזזה פתוחה
  { const z0 = O.door[1], z1 = 38.4, gl = new THREE.Mesh(BOX(0.02, H - 0.1, z1 - z0), GLASS_M); gl.position.set(O.x1, H / 2, (z0 + z1) / 2); gl.renderOrder = 3; g.add(gl);
    const fr = []; const n = 3; for (let i = 0; i <= n; i++) { const b = new THREE.BoxGeometry(0.05, H, 0.04); b.translate(O.x1, H / 2, z0 + (z1 - z0) * i / n); fr.push(b); }
    for (const y of [0.04, H - 0.04, 1.05]) { const b = new THREE.BoxGeometry(0.05, y === 1.05 ? 0.02 : 0.06, z1 - z0); b.translate(O.x1, y, (z0 + z1) / 2); fr.push(b); }
    // משקוף הדלת והחלון שמעליה
    for (const z of O.door) { const b = new THREE.BoxGeometry(0.08, H, 0.06); b.translate(O.x1, H / 2, z); fr.push(b); }
    { const b = new THREE.BoxGeometry(0.08, 0.06, O.door[1] - O.door[0]); b.translate(O.x1, 2.55, (O.door[0] + O.door[1]) / 2); fr.push(b); }
    const tr = new THREE.Mesh(BOX(0.02, H - 2.6, O.door[1] - O.door[0]), GLASS_M); tr.position.set(O.x1, (H + 2.58) / 2, (O.door[0] + O.door[1]) / 2); tr.renderOrder = 3; g.add(tr);
    // כנף הדלת, פתוחה ומוזזת לאורך המחיצה מבפנים
    const lf = new THREE.Mesh(BOX(0.02, 2.5, 1.5), GLASS_M); lf.position.set(O.x1 + 0.07, 1.27, z0 + 0.8); lf.renderOrder = 3; g.add(lf);
    { const b = new THREE.BoxGeometry(0.03, 2.5, 0.03); b.translate(O.x1 + 0.07, 1.27, z0 + 0.05); fr.push(b); const h = new THREE.BoxGeometry(0.03, 0.9, 0.025); h.translate(O.x1 + 0.11, 1.1, z0 + 0.15); fr.push(h); }
    g.add(new THREE.Mesh(mergeSimple(fr), MAT.metalDark()));
    col(O.x1 - 0.1, z0, O.x1 + 0.12, z1); }
  // שלט בכניסה, מבחוץ
  { const c = document.createElement('canvas'); c.width = 768; c.height = 192; const x = c.getContext('2d'); x.fillStyle = '#343D45'; x.fillRect(0, 0, 768, 192); x.fillStyle = '#B69A65'; x.fillRect(0, 186, 768, 6);
    x.direction = 'rtl'; x.textAlign = 'right'; x.fillStyle = '#F2F0EA'; x.font = '800 78px Heebo, Arial'; x.fillText('משרד המייסד', 730, 100); x.fillStyle = '#C9CBC4'; x.font = '500 36px Heebo, Arial'; x.fillText('מרכז הפיקוד של המתחם', 730, 155);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.4), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); m.position.set(O.x1 - 0.11, 2.25, 32.3); m.rotation.y = -PI / 2; g.add(m);
    const m2 = m.clone(); m2.position.set(38, 2.9, O.z1 - 0.11); m2.rotation.y = PI; m2.scale.setScalar(1.5); g.add(m2); }

  // ---------- ספריית אגוז לאורך הקיר הצפוני, ויצירה מרכזית ביניהן ----------
  const zs = O.z1 + T / 2 + 0.21;
  shelving(g, 31.5, 36.5, zs, 3); shelving(g, 39.5, 44.6, zs, 7); col(31.4, O.z1, 44.7, O.z1 + 0.6);
  artwork(g, 38, 2.05, O.z1 + T / 2 + 0.03, 0, 2.3, 1.55, 1);
  artwork(g, 33.4, 2.16, zs + 0.06, 0, 0.62, 0.48, 4, false).rotation.x = -0.06;
  artwork(g, 42.1, 1.66, zs + 0.08, 0, 0.5, 0.62, 5, false).rotation.x = -0.08;
  // ---------- שולחן המנהלים ----------
  { const dx = 38, dz = 34.62, P = [[RB(2.5, 0.075, 1.05, 0.025, 3), MAT.walnut(), [0, 0.7375, 0]], [RB(1.9, 0.008, 0.72, 0.004), MAT.leather('#343D45'), [0, 0.778, -0.04]]];
    for (const s of [-1, 1]) P.push([RB(0.13, 0.70, 0.90, 0.018), MAT.metalDark(), [s * 1.1, 0.35, 0]], [RB(0.1, 0.02, 0.95, 0.006), gold(), [s * 1.1, 0.02, 0]]);
    P.push([RB(2.42, 0.012, 0.012, 0.004), gold(), [0, 0.705, 0.526]], [RB(2.1, 0.5, 0.03, 0.006), MAT.walnut(), [0, 0.45, 0.44]], [RB(0.62, 0.16, 0.9, 0.01), MAT.walnut(), [0.8, 0.64, 0]], [BOX(0.5, 0.006, 0.006), gold(), [0.8, 0.6, -0.45]]);
    single(g, template(P), dx, 0, dz, 0); col(dx - 1.3, dz - 0.56, dx + 1.3, dz + 0.56);
    // כיסא המייסד: גב גבוה, עור כהה, פונה דרומה אל החדר והנוף
    single(g, meetChair('#2B3238', true), O.seat.x, 0, O.seat.z, PI);
    // שני כיסאות אורחים מול השולחן
    place(g, meetChair('#8A8F87'), [{ x: 37.15, y: 0, z: 35.95, ry: 0.12 }, { x: 38.85, y: 0, z: 35.95, ry: -0.12 }]);
    // על השולחן: מקלדת, עכבר, מחברת, עט, מנורה, צמח קטן
    single(g, template([[RB(0.46, 0.018, 0.15, 0.004), MAT.leather('#2b3239'), [0, 0.789, 0]], [RB(0.07, 0.02, 0.11, 0.01), MAT.leather('#2b3239'), [0.36, 0.79, 0.02]], [RB(0.21, 0.014, 0.29, 0.004), MAT.leather('#66503E'), [-0.62, 0.787, 0.06], [0, 0.18, 0]], [CYL(0.006, 0.006, 0.15, 8), gold(), [-0.6, 0.797, 0.05], [0, 0, PI / 2]]]), dx, 0, dz - 0.18, 0);
    single(g, template([[CYL(0.07, 0.08, 0.02, 24), gold(), [0, 0.79, 0]], [CYL(0.008, 0.008, 0.42, 8), gold(), [0, 1.0, 0]], [CYL(0.11, 0.06, 0.12, 24, 1), gold(), [0, 1.24, 0]], [CYL(0.1, 0.1, 0.004, 24), MAT.lightPanel(1.8), [0, 1.18, 0]]]), dx + 1.02, 0, dz + 0.25, 0);
    single(g, template([[CYL(0.07, 0.055, 0.14, 20), MAT.stoneOut(), [0, 0.85, 0]], [new THREE.IcosahedronGeometry(0.1, 2), MAT.hedge(), [0, 1.0, 0], [0, 0, 0], [1, 1.2, 1]]]), dx - 1.02, 0, dz + 0.28, 0);
    // המסך הפנורמי המעוקל: רוחב של שני מסכים, מציג את סקירת מרכז הפיקוד
    const mw = 1.4, mh = 0.42, R = 1.6, my = 1.08, mz = dz + 0.24;
    const sf = new Surface(mw, mh, 1600, 480, { frame: 'none', dim: 0.58, draw: (c, w, h) => deskDash(c, w, h) });
    sf.mesh.geometry.dispose(); sf.mesh.geometry = curved(mw, mh, R);
    const back = new THREE.Mesh(curved(mw + 0.03, mh + 0.03, R, 48, -0.012), shellM()); sf.group.add(back);
    const shell = new THREE.Mesh(curved(mw + 0.035, mh + 0.035, R, 48, -0.03), shellM()); sf.group.add(shell);
    W.surfaceOn(g, sf, dx, my, mz, PI); sf.id = 'officeDesk'; sf.title = 'מרכז הפיקוד'; sf.mesh.userData.action = { type: 'command' }; back.userData.action = { type: 'command' }; W.clickables.push(back); W.byKind.officeDesk = sf;
    single(g, template([[RB(0.06, 0.26, 0.05, 0.01), MAT.metalDark(), [0, 0.92, 0.04]], [RB(0.34, 0.012, 0.2, 0.006), MAT.metalDark(), [0, 0.786, 0.02]]]), dx, 0, mz, 0);
    O.monitor = sf; }
  // ---------- פינת הישיבות: שולחן ל-8 מול מסך קיר גדול ----------
  const [tx, tz] = O.table;
  single(g, meetingTable(5.2, 1.3, 'walnut'), tx, 0, tz, 0); col(tx - 2.7, tz - 0.75, tx + 2.7, tz + 0.75);
  const offs = [-1.875, -0.625, 0.625, 1.875], seats = [];
  offs.forEach(o => { seats.push({ x: tx + o, z: tz - 0.95, ry: PI }, { x: tx + o, z: tz + 0.95, ry: 0 }); });
  place(g, meetChair('#343D45'), seats.map(s => ({ ...s, y: 0 })));
  O.spots = seats.map(s => [s.x, s.z + (s.ry ? -0.65 : 0.65)]);
  // גוף תאורה לינארי מעל השולחן
  single(g, template([[RB(4.6, 0.05, 0.12, 0.01), MAT.metalDark(), [0, 2.75, 0]], [BOX(4.5, 0.006, 0.08), MAT.lightPanel(1.6), [0, 2.722, 0]], [CYL(0.003, 0.003, H - 2.78, 6), MAT.metalDark(), [-2.0, (H + 2.78) / 2, 0]], [CYL(0.003, 0.003, H - 2.78, 6), MAT.metalDark(), [2.0, (H + 2.78) / 2, 0]]]), tx, 0, tz, 0, { shadow: false });
  // מסך הקיר: גרף ענק + מפת המתחם, עם תאורה אחורית רכה
  { const sw = 4.6, sh = 2.1, sx = O.x1 + T / 2 + 0.06, sz = tz;
    const glow = document.createElement('canvas'); glow.width = 256; glow.height = 128; const gx = glow.getContext('2d'), gr = gx.createRadialGradient(128, 64, 10, 128, 64, 128); gr.addColorStop(0, 'rgba(200,225,255,.85)'); gr.addColorStop(0.55, 'rgba(160,200,255,.35)'); gr.addColorStop(1, 'rgba(160,200,255,0)'); gx.fillStyle = gr; gx.fillRect(0, 0, 256, 128);
    const gt = new THREE.CanvasTexture(glow); const gm = new THREE.Mesh(new THREE.PlaneGeometry(sw + 1.4, sh + 1.0), new THREE.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, opacity: 0.55 })); gm.position.set(sx - 0.035, 2.05, sz); gm.rotation.y = PI / 2; g.add(gm);
    const bz = new THREE.Mesh(RB(sw + 0.05, sh + 0.05, 0.05, 0.008), MAT.metalDark()); bz.position.set(sx - 0.012, 2.05, sz); bz.rotation.y = PI / 2; g.add(bz);
    const sf = new Surface(sw, sh, 1792, 818, { frame: 'none', draw: (c, w, h) => wallDash(c, w, h, S.focus) });
    W.surfaceOn(g, sf, sx + 0.022, 2.05, sz, PI / 2); sf.id = 'officeWall'; sf.title = 'מסך הקיר במשרד'; sf.mesh.userData.action = { type: 'command' }; W.byKind.officeWall = sf;
    single(g, template([[RB(4.2, 0.5, 0.44, 0.01), MAT.walnut(), [0, 0.25, 0]], [RB(4.22, 0.02, 0.46, 0.004), MAT.marble(), [0, 0.51, 0]], [BOX(4.1, 0.004, 0.004), gold(), [0, 0.3, 0.222]]]), sx + 0.24, 0, sz, PI / 2); col(O.x1, sz - 2.15, O.x1 + 0.55, sz + 2.15);
    O.wall = sf; }
  // ---------- פינת ישיבה ליד החלון המזרחי ----------
  place(g, sofa('#8A8F87'), [{ x: 44.25, y: 0, z: 36.6, ry: PI / 2 }]);
  place(g, lounge('#66503E'), [{ x: 41.4, y: 0, z: 37.6, ry: -PI / 2 - 0.35 }, { x: 41.4, y: 0, z: 35.4, ry: -PI / 2 + 0.35 }]);
  place(g, coffeeTable(), [{ x: 42.85, y: 0, z: 36.6, ry: PI / 2 }]);
  single(g, template([[CYL(0.16, 0.18, 0.02, 24), MAT.marble(), [0, 0.01, 0]], [CYL(0.012, 0.012, 1.7, 8), gold(), [0, 0.86, 0]], [new THREE.TorusGeometry(0.42, 0.01, 6, 24, PI * 0.7), gold(), [0.3, 1.72, 0], [0, 0, 0.2]], [CYL(0.16, 0.12, 0.13, 24, 1), gold(), [0.68, 1.55, 0]], [CYL(0.14, 0.14, 0.004, 24), MAT.lightPanel(1.6), [0.68, 1.49, 0]]]), 44.4, 0, 38.6, PI);
  col(40.8, 34.8, 44.95, 38.4);
  // ---------- שידה עם פסל זהב ויצירה מעליה (קיר מערבי) ----------
  { const z0 = 32.3; single(g, template([[RB(0.46, 0.72, 2.0, 0.01), MAT.walnut(), [0, 0.38, 0]], [RB(0.48, 0.025, 2.02, 0.004), MAT.marble(), [0, 0.752, 0]], [RB(0.42, 0.02, 1.94, 0.004), MAT.metalDark(), [0, 0.015, 0]], [BOX(0.004, 0.6, 0.004), MAT.metalDark(), [0.232, 0.4, 0]], [BOX(0.004, 0.6, 0.004), MAT.metalDark(), [0.232, 0.4, 0.66]], [BOX(0.004, 0.6, 0.004), MAT.metalDark(), [0.232, 0.4, -0.66]]]), O.x1 + T / 2 + 0.24, 0, z0, 0);
    const sk = new THREE.Mesh(new THREE.TorusKnotGeometry(0.13, 0.034, 160, 16, 2, 3), gold()); sk.position.set(O.x1 + 0.32, 1.05, z0 + 0.45); sk.castShadow = true; g.add(sk);
    const pl = new THREE.Mesh(RB(0.22, 0.12, 0.22, 0.01), MAT.stoneOut()); pl.position.set(O.x1 + 0.32, 0.83, z0 + 0.45); g.add(pl);
    for (let j = 0; j < 3; j++) { const b = new THREE.Mesh(BOX(0.2, 0.04, 0.28), MAT.leather(['#24465E', '#E8E5DE', '#66503E'][j])); b.position.set(O.x1 + 0.3, 0.785 + j * 0.041, z0 - 0.45); b.rotation.y = j * 0.08; g.add(b); }
    artwork(g, O.x1 + T / 2 + 0.03, 1.95, z0, PI / 2, 1.5, 1.05, 2);
    col(O.x1, z0 - 1.05, O.x1 + 0.6, z0 + 1.05); }
  // Two additional framed architectural prints, on the solid west wall above the meeting display.
  // Keep the existing wall display and all furniture collision bounds unchanged.
  artwork(g, O.x1 + T / 2 + 0.04, 3.48, 39.15, PI / 2, 0.72, 0.46, 11, false);
  artwork(g, O.x1 + T / 2 + 0.04, 3.48, 43.65, PI / 2, 0.72, 0.46, 13, false);
  // Local device time, not simulated market time. Uses the existing surface lifecycle.
  {
    const clock = new Surface(0.94, 0.32, 640, 220, { frame: 'none', draw: (c, w, h) => {
      const now = new Date();
      c.fillStyle = '#F2F0EA'; c.fillRect(0, 0, w, h);
      c.fillStyle = '#B69A65'; c.fillRect(0, h - 5, w, 5);
      c.textAlign = 'center'; c.direction = 'ltr';
      c.fillStyle = '#18232D'; c.font = '600 88px Arial';
      c.fillText(new Intl.DateTimeFormat('he-IL', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now), w / 2, 102);
      c.fillStyle = '#52616C'; c.font = '34px Arial';
      c.fillText(new Intl.DateTimeFormat('he-IL', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(now), w / 2, 160);
      c.font = '22px Arial'; c.direction = 'rtl'; c.fillText('זמן מקומי', w / 2, 198);
    } });
    const frame = new THREE.Mesh(RB(1.00, 0.38, 0.045, 0.008), MAT.walnut());
    frame.position.set(38, 3.20, O.z1 + T / 2 + 0.035); g.add(frame);
    W.surfaceOn(g, clock, 38, 3.20, O.z1 + T / 2 + 0.063, 0);
    clock.id = 'officeClock'; W.byKind.officeClock = clock;
  }
  // ---------- צמחים ----------
  place(g, planter(0.72, 0.56), [{ x: 44.25, y: 0, z: 31.85 }, { x: 31.8, y: 0, z: 44.2 }, { x: 44.25, y: 0, z: 44.2 }, { x: 32.0, y: 0, z: 38.95 }, { x: 40.3, y: 0, z: 44.3 }]);
  for (const [x, z] of [[44.25, 31.85], [31.8, 44.2], [44.25, 44.2], [32.0, 38.95], [40.3, 44.3]]) col(x - 0.35, z - 0.35, x + 0.35, z + 0.35);
  // ---------- אור: גופי תאורה שקועים בתקרה ושתי נורות חמות (אור היום נכנס מהחלונות) ----------
  { const dl = []; for (const x of [33.5, 38, 42.5]) for (const z of [33.5, 38, 42.5]) { const d = new THREE.CylinderGeometry(0.11, 0.11, 0.01, 20); d.translate(x, H - 0.004, z); dl.push(d); }
    g.add(new THREE.Mesh(mergeSimple(dl), MAT.lightPanel(1.6)));
    for (const [x, y, z, i] of [[38, 3.5, 34.4, 3], [tx, 3.2, tz, 6]]) { const l = new THREE.PointLight('#ffe2bf', i, 11, 1.6); l.position.set(x, y, z); g.add(l); } }
  clicks.forEach(m => W.clickables.push(m));
  W.office = O; return O;
}
