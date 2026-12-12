// בניית המתחם: 12 חדרים, קירות שנבנים אוטומטית מהמפה, דלתות עם שלטים, ניווט בין חדרים (גרף),
// קבוצה לכל חדר (מסתירים חדרים רחוקים בשביל מהירות), ריהוט בסיסי וסוכנים יושבים.
import * as THREE from '../vendor/three.bundle.js';
import { chair, laptop, person } from './people.js';
import { sign, poster } from './draw.js';

export const WALL_H = 4.2;
export const ROOMS = [
  { id: 'lobby', name: 'לובי', sub: 'מרכז המתחם', x1: -7, x2: 7, z1: -7, z2: 7, color: '#3aa0ff', floor: 'stone', kind: 'lobby' },
  { id: 'trade', name: 'חדר המסחר', sub: '14 סוכנים, הגרף והדיונים', x1: -11, x2: 11, z1: -25, z2: -7, color: '#5b7cff', floor: 'wood', kind: 'trade' },
  { id: 'news', name: 'חדר החדשות', sub: 'אירועים, מאקרו, סשנים', x1: 7, x2: 19, z1: -7, z2: 7, color: '#ff9a3c', floor: 'carpetBlue', kind: 'round' },
  { id: 'lab', name: 'מכונת הזמן', sub: 'אנלוגים, בדיקות עבר ושחזור', x1: -19, x2: -7, z1: -7, z2: 7, color: '#19d3c5', floor: 'tiles', kind: 'round' },
  { id: 'risk', name: 'חדר הסיכונים', sub: 'תנודתיות, גודל, עלויות', x1: -7, x2: 7, z1: 7, z2: 19, color: '#ff6b5b', floor: 'carpetRed', kind: 'round' },
  { id: 'signals', name: 'חדר האיתותים', sub: 'איתותים, תרחישים, טריגרים', x1: 11, x2: 23, z1: -19, z2: -7, color: '#22d39a', floor: 'tiles', kind: 'round' },
  { id: 'evo', name: 'מעבדת האבולוציה', sub: 'אסטרטגיות שמשתפרות', x1: -23, x2: -11, z1: -19, z2: -7, color: '#9d7bff', floor: 'tiles', kind: 'round' },
  { id: 'memory', name: 'חדר הזיכרון', sub: 'לקחים ומסקנות', x1: -19, x2: -7, z1: 7, z2: 19, color: '#ffc23d', floor: 'wood', kind: 'round' },
  { id: 'protect', name: 'הגנה על ההון', sub: 'עסקה חיה במעקב', x1: 7, x2: 19, z1: 7, z2: 19, color: '#ff7a3d', floor: 'carpetRed', kind: 'round' },
  { id: 'academy', name: 'האקדמיה', sub: 'מושגים עם דוגמה חיה', x1: -7, x2: 7, z1: 19, z2: 31, color: '#4fd0ff', floor: 'wood', kind: 'round' },
  { id: 'perf', name: 'ביצועים ודיוק', sub: 'מי צודק, משקלים, כיול', x1: 7, x2: 19, z1: 19, z2: 31, color: '#a6e34f', floor: 'carpetBlue', kind: 'round' },
  { id: 'arena', name: 'זירה ופרסום', sub: 'ליגת סוכנים, שיתוף', x1: -19, x2: -7, z1: 19, z2: 31, color: '#ff5ec4', floor: 'carpetBlue', kind: 'round' },
  { id: 'council', name: 'אולם המועצה', sub: 'סיכום רוחבי ברגעי הכרעה', x1: 19, x2: 31, z1: -7, z2: 7, color: '#ffd166', floor: 'carpetRed', kind: 'round' },
];
export const DOORS = [
  ['lobby', 'trade', 0, -7], ['lobby', 'news', 7, 0], ['lobby', 'lab', -7, 0], ['lobby', 'risk', 0, 7],
  ['trade', 'signals', 11, -13], ['news', 'signals', 15, -7], ['trade', 'evo', -11, -13], ['lab', 'evo', -15, -7],
  ['risk', 'memory', -7, 13], ['lab', 'memory', -13, 7], ['risk', 'protect', 7, 13], ['news', 'protect', 13, 7],
  ['risk', 'academy', 0, 19], ['academy', 'perf', 7, 25], ['protect', 'perf', 13, 19], ['academy', 'arena', -7, 25], ['memory', 'arena', -13, 19], ['news', 'council', 19, 0],
].map(([a, b, x, z]) => ({ a, b, x, z }));
export const roomById = id => ROOMS.find(r => r.id === id);
export const roomAt = (x, z) => ROOMS.find(r => x > r.x1 && x < r.x2 && z > r.z1 && z < r.z2) || null;
export const center = r => [(r.x1 + r.x2) / 2, (r.z1 + r.z2) / 2];
export const neighbors = id => DOORS.filter(d => d.a === id || d.b === id).map(d => d.a === id ? d.b : d.a);

// נקודה בתוך חדר, k מטרים מהדלת
export function doorInside(d, roomId, k = 1.3) {
  const r = roomById(roomId), [cx, cz] = center(r), horiz = Math.abs(d.z - r.z1) < 0.01 || Math.abs(d.z - r.z2) < 0.01;
  return horiz ? [d.x, d.z + Math.sign(cz - d.z) * k] : [d.x + Math.sign(cx - d.x) * k, d.z];
}
// מסלול חדרים (BFS)
export function roomPath(from, to) {
  if (from === to) return [from];
  const prev = { [from]: null }, q = [from];
  while (q.length) { const c = q.shift(); for (const n of neighbors(c)) if (!(n in prev)) { prev[n] = c; if (n === to) { const p = [to]; let x = c; while (x) { p.unshift(x); x = prev[x]; } return p; } q.push(n); } }
  return [from];
}
const doorBetween = (a, b) => DOORS.find(d => (d.a === a && d.b === b) || (d.a === b && d.b === a));

// עקיפת מכשולים בתוך חדר: שולחן עגול במרכז, השולחן הארוך בחדר המסחר, עמוד ההולוגרמה בלובי
export function localPath(roomId, a, b) {
  const r = roomById(roomId); if (!r) return [b];
  const [cx, cz] = center(r), out = [];
  if (r.kind === 'round' || r.kind === 'lobby') {
    const R = r.kind === 'round' ? 3.6 : 2.7, ax = a[0] - cx, az = a[1] - cz, bx = b[0] - cx, bz = b[1] - cz, L2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1;
    const t = Math.max(0, Math.min(1, -(ax * (bx - ax) + az * (bz - az)) / L2)), d = Math.hypot(ax + (bx - ax) * t, az + (bz - az) * t);
    if (d < R - 0.3) {
      let a0 = Math.atan2(az, ax), a1 = Math.atan2(bz, bx), da = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
      const n = Math.max(1, Math.ceil(Math.abs(da) / 0.7));
      for (let i = 0; i <= n; i++) { const an = a0 + da * i / n; out.push([cx + Math.cos(an) * R, cz + Math.sin(an) * R]); }
    }
  } else if (r.kind === 'trade') {
    const inZone = p => Math.abs(p[0]) < 2.9 && p[1] < -9.4 && p[1] > -22;
    const sa = a[0] < 0 ? -1 : 1, sb = b[0] === 0 ? sa : (b[0] < 0 ? -1 : 1);
    if (inZone(a) || inZone(b) || sa !== sb) {
      if (a[1] < -9.4) out.push([sa * 3, a[1]]);
      if (sa !== sb || !(a[1] < -9.4 && b[1] < -9.4)) { out.push([sa * 3, -8.6]); out.push([sb * 3, -8.6]); }
      if (b[1] < -9.4) out.push([sb * 3, b[1]]);
    }
  }
  out.push(b);
  return out;
}
// מסלול מלא בין שתי נקודות במתחם (גם לשחקן וגם לסוכנים)
export function route(ax, az, bx, bz) {
  const ra = roomAt(ax, az), rb = roomAt(bx, bz);
  if (!ra || !rb) return [[bx, bz]];
  const rooms = roomPath(ra.id, rb.id), pts = []; let cur = [ax, az];
  for (let i = 0; i < rooms.length - 1; i++) {
    const d = doorBetween(rooms[i], rooms[i + 1]), p1 = doorInside(d, rooms[i]), p2 = doorInside(d, rooms[i + 1]);
    pts.push(...localPath(rooms[i], cur, p1), p2); cur = p2;
  }
  pts.push(...localPath(rb.id, cur, [bx, bz]));
  return pts;
}

// ---------- טקסטורות ----------
function canvasTex(w, h, fn, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
export { canvasTex };
function noise(ctx, w, h, n, a, light) { for (let i = 0; i < n; i++) { ctx.fillStyle = `rgba(${light ? '255,255,255' : '0,0,0'},${Math.random() * a})`; ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } }
const FLOORS = {
  wood: () => canvasTex(1024, 1024, (x) => {
    const cols = ['#5a3b24', '#64422a', '#4e331f', '#6b4830', '#583a25'];
    for (let r = 0; r < 8; r++) for (let s = 0; s < 3; s++) {
      const off = (r % 2) * 170, px = s * 341 - off; x.fillStyle = cols[(r * 3 + s) % cols.length]; x.fillRect(px, r * 128, 341, 128); x.fillRect(px + 1023, r * 128, 341, 128);
      x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 3; x.strokeRect(px, r * 128, 341, 128);
      for (let g = 0; g < 14; g++) { x.strokeStyle = `rgba(30,15,5,${0.05 + Math.random() * 0.12})`; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); const y = r * 128 + Math.random() * 128; x.moveTo(px, y); x.bezierCurveTo(px + 100, y + 6, px + 220, y - 6, px + 341, y + 2); x.stroke(); }
    }
  }),
  stone: () => canvasTex(1024, 1024, (x, w, h) => {
    x.fillStyle = '#23272f'; x.fillRect(0, 0, w, h); noise(x, w, h, 9000, 0.12, true);
    for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(200,210,225,${0.08 + Math.random() * 0.14})`; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); let px = Math.random() * w, py = Math.random() * h; x.moveTo(px, py); for (let j = 0; j < 6; j++) { px += (Math.random() - 0.5) * 200; py += (Math.random() - 0.5) * 200; x.lineTo(px, py); } x.stroke(); }
    x.strokeStyle = 'rgba(80,90,100,.35)'; x.lineWidth = 3; x.strokeRect(0, 0, w, h); x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke();
  }),
  tiles: () => canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#1d2430'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#262f3d' : '#222a37'; x.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); } noise(x, w, h, 3000, 0.08, true); }),
  carpetBlue: () => canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#16224a'; x.fillRect(0, 0, w, h); noise(x, w, h, 30000, 0.12, true); noise(x, w, h, 20000, 0.2); }),
  carpetRed: () => canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#3a1a32'; x.fillRect(0, 0, w, h); noise(x, w, h, 30000, 0.1, true); noise(x, w, h, 20000, 0.2); for (let i = 0; i < 512; i += 64) { x.fillStyle = 'rgba(255,200,150,.04)'; x.fillRect(i, 0, 4, h); } }),
};
const FLOOR_CACHE = {};
const floorTex = k => { if (!FLOOR_CACHE[k]) { const t = FLOORS[k](); t.wrapS = t.wrapT = THREE.RepeatWrapping; FLOOR_CACHE[k] = t; } return FLOOR_CACHE[k]; };
const wallTex = (base = '#232b42') => canvasTex(512, 512, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); noise(x, w, h, 12000, 0.05); noise(x, w, h, 6000, 0.025, true); for (let i = 0; i < w; i += 128) { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(i, 0, 2, h); } }, [3, 1]);

// ---------- Surface: מסך או לוח. ה-canvas נוצר רק כשהחדר נראה, ומשתחרר כשמתרחקים (חיסכון בזיכרון) ----------
const BLANK = new THREE.MeshBasicMaterial({ color: '#0a0f1a' });
export class Surface {
  constructor(w, h, pxW, pxH, { emissive = true, kind, action, frame = 'screen', draw, keep } = {}) {
    this.pxW = pxW; this.pxH = pxH; this.emissive = emissive; this.keep = keep;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), BLANK); this.group = new THREE.Group(); this.group.add(this.mesh);
    this.kind = kind; this.draw = draw; this.mesh.userData.action = action; this.w = w; this.h = h; this.dirty = true; this.alive = false;
    if (frame === 'screen') { const b = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.06), FRAME_M); b.position.z = -0.035; this.group.add(b); b.userData.action = action; }
    if (frame === 'board') {
      [[w + 0.08, 0.05, 0, h / 2], [w + 0.08, 0.05, 0, -h / 2], [0.05, h, w / 2, 0], [0.05, h, -w / 2, 0]].forEach(([a, b, x, y]) => { const f = new THREE.Mesh(new THREE.BoxGeometry(a, b, 0.05), BOARD_M); f.position.set(x, y, 0); this.group.add(f); });
      const tray = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, 0.04, 0.1), BOARD_M); tray.position.set(0, -h / 2 - 0.03, 0.05); this.group.add(tray);
      const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), BACK_M); back.position.z = -0.02; this.group.add(back);
    }
    if (keep) this.ensure();
  }
  ensure() {
    if (this.alive) return;
    this.canvas = document.createElement('canvas'); this.canvas.width = this.pxW; this.canvas.height = this.pxH; this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    const m = this.emissive ? new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: this.tex, roughness: 0.62, metalness: 0 });
    if (this.emissive) m.color.setScalar(0.92); else m.color.setScalar(0.9);
    this.mesh.material = m; this.alive = true; this.dirty = true;
  }
  release() { if (!this.alive || this.keep) return; this.tex.dispose(); this.mesh.material.dispose(); this.mesh.material = BLANK; this.canvas = this.ctx = this.tex = null; this.alive = false; }
  render() { if (!this.alive) return; if (this.draw) { this.ctx.save(); try { this.draw(this.ctx, this.canvas.width, this.canvas.height); } catch (e) { console.warn(e); } this.ctx.restore(); this.tex.needsUpdate = true; } this.dirty = false; }
}
const FRAME_M = new THREE.MeshStandardMaterial({ color: '#0a0c10', roughness: 0.3, metalness: 0.6 });
const BOARD_M = new THREE.MeshStandardMaterial({ color: '#b8bec8', roughness: 0.3, metalness: 0.85 });
const BACK_M = new THREE.MeshStandardMaterial({ color: '#ccd2da' });

// ---------- בניית העולם ----------
export function buildWorld(scene) {
  const W = { colliders: [], clickables: [], surfaces: [], agents: [], seats: [], roomGroups: {}, standing: {} };
  const statics = new THREE.Group(); scene.add(statics); W.statics = statics;
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex(), roughness: 0.85 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#2a3140', roughness: 0.4, metalness: 0.5 });
  const addCol = (x1, z1, x2, z2) => W.colliders.push({ x1: Math.min(x1, x2), z1: Math.min(z1, z2), x2: Math.max(x1, x2), z2: Math.max(z1, z2) });
  for (const r of ROOMS) { const g = new THREE.Group(); g.userData.room = r.id; scene.add(g); W.roomGroups[r.id] = g; }

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.MeshStandardMaterial({ color: '#0d1118', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; statics.add(ground);

  const panelM = new THREE.MeshBasicMaterial({ color: '#c9dcff', toneMapped: false }), ceilM = new THREE.MeshStandardMaterial({ color: '#1b202b', roughness: 0.95 });
  for (const r of ROOMS) {
    const w = r.x2 - r.x1, d = r.z2 - r.z1, [cx, cz] = center(r), G = W.roomGroups[r.id];
    const ft = floorTex(r.floor).clone(); ft.needsUpdate = true; const sc = r.floor === 'stone' ? 3.5 : r.floor === 'wood' ? 4.5 : 2; ft.repeat.set(w / sc, d / sc);
    const fm = new THREE.MeshStandardMaterial({ map: ft, roughness: r.floor === 'stone' ? 0.4 : r.floor === 'wood' ? 0.45 : r.floor === 'tiles' ? 0.3 : 0.95, metalness: r.floor === 'tiles' ? 0.2 : 0 });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), fm); f.rotation.x = -Math.PI / 2; f.position.set(cx, 0, cz); f.receiveShadow = true; f.userData.floor = true; statics.add(f); W.clickables.push(f);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ceilM); ceil.rotation.x = Math.PI / 2; ceil.position.set(cx, WALL_H, cz); statics.add(ceil);
    // פנלי אור: מאוחדים לרשת אחת לכל חדר
    const geos = [];
    for (let ix = 1; ix < Math.round(w / 4); ix++) for (let iz = 1; iz < Math.round(d / 4); iz++) { const p = new THREE.PlaneGeometry(0.9, 0.9); p.rotateX(Math.PI / 2); p.translate(r.x1 + ix * w / Math.round(w / 4), WALL_H - 0.01, r.z1 + iz * d / Math.round(d / 4)); geos.push(p); }
    if (geos.length) statics.add(new THREE.Mesh(mergeSimple(geos), panelM));
    const strip = new THREE.MeshBasicMaterial({ color: new THREE.Color(r.color), toneMapped: false }), sg = [];
    [[cx, r.z1 + 0.06, w, 0], [cx, r.z2 - 0.06, w, 0], [r.x1 + 0.06, cz, d, 1], [r.x2 - 0.06, cz, d, 1]].forEach(([x, z, len, rot]) => { const b = new THREE.BoxGeometry(rot ? 0.04 : len, 0.04, rot ? len : 0.04); b.translate(x, WALL_H - 0.08, z); sg.push(b); });
    G.add(new THREE.Mesh(mergeSimple(sg), strip));
  }

  // קירות: איחוד של כל צלעות החדרים לפי קווים, וחיתוך פתחי דלת
  const lines = {};
  for (const r of ROOMS) {
    const add = (k, a, b) => (lines[k] = lines[k] || []).push([a, b]);
    add('h' + r.z1, r.x1, r.x2); add('h' + r.z2, r.x1, r.x2); add('v' + r.x1, r.z1, r.z2); add('v' + r.x2, r.z1, r.z2);
  }
  const wallGeos = [], baseGeos = [];
  for (const [k, ivs] of Object.entries(lines)) {
    ivs.sort((p, q) => p[0] - q[0]); const merged = [];
    for (const iv of ivs) { const m = merged[merged.length - 1]; if (m && iv[0] <= m[1] + 0.01) m[1] = Math.max(m[1], iv[1]); else merged.push([...iv]); }
    const horiz = k[0] === 'h', c = +k.slice(1);
    for (const [a0, a1] of merged) {
      const doors = DOORS.filter(d => horiz ? Math.abs(d.z - c) < 0.01 && d.x > a0 && d.x < a1 : Math.abs(d.x - c) < 0.01 && d.z > a0 && d.z < a1).map(d => horiz ? d.x : d.z).sort((p, q) => p - q);
      const cuts = [a0]; doors.forEach(p => cuts.push(p - 1.2, p + 1.2)); cuts.push(a1);
      for (let i = 0; i < cuts.length; i += 2) {
        const a = cuts[i], b = cuts[i + 1]; if (b - a < 0.01) continue; const mid = (a + b) / 2;
        const g = new THREE.BoxGeometry(horiz ? b - a : 0.2, WALL_H, horiz ? 0.2 : b - a); g.translate(horiz ? mid : c, WALL_H / 2, horiz ? c : mid); wallGeos.push(g);
        const bg = new THREE.BoxGeometry(horiz ? b - a : 0.24, 0.12, horiz ? 0.24 : b - a); bg.translate(horiz ? mid : c, 0.06, horiz ? c : mid); baseGeos.push(bg);
        if (horiz) addCol(a - 0.12, c - 0.12, b + 0.12, c + 0.12); else addCol(c - 0.12, a - 0.12, c + 0.12, b + 0.12);
      }
      for (const p of doors) { const top = 2.7, g = new THREE.BoxGeometry(horiz ? 2.4 : 0.2, WALL_H - top, horiz ? 0.2 : 2.4); g.translate(horiz ? p : c, top + (WALL_H - top) / 2, horiz ? c : p); wallGeos.push(g); }
    }
  }
  const walls = new THREE.Mesh(mergeSimple(wallGeos), wallMat); walls.castShadow = true; walls.receiveShadow = true; statics.add(walls);
  statics.add(new THREE.Mesh(mergeSimple(baseGeos), trimMat));
  // משקופים ושלטים
  const fr = new THREE.MeshStandardMaterial({ color: '#1b2130', roughness: 0.35, metalness: 0.7 }), frG = [];
  for (const d of DOORS) {
    const ra = roomById(d.a), horiz = Math.abs(d.z - ra.z1) < 0.01 || Math.abs(d.z - ra.z2) < 0.01, top = 2.7;
    for (const [o, y, a, b] of [[-1.2, top / 2, 0.08, top], [1.2, top / 2, 0.08, top], [0, top, 2.48, 0.08]]) { const g = new THREE.BoxGeometry(horiz ? a : 0.28, b, horiz ? 0.28 : a); g.translate(d.x + (horiz ? o : 0), y, d.z + (horiz ? 0 : o)); frG.push(g); }
    for (const [here, there] of [[d.a, d.b], [d.b, d.a]]) {
      const rh = roomById(here), rt = roomById(there), [cx, cz] = center(rh), nx = horiz ? 0 : Math.sign(cx - d.x), nz = horiz ? Math.sign(cz - d.z) : 0;
      const sf = new Surface(1.9, 0.55, 640, 186, { frame: 'none', keep: true, draw: (c, w, h) => sign(c, w, h, rt.name, rt.sub, rt.color) });
      sf.render(); sf.group.position.set(d.x + nx * 0.13, top + 0.55, d.z + nz * 0.13); sf.group.rotation.y = Math.atan2(nx, nz);
      sf.mesh.userData.action = { type: 'goto', room: there }; W.roomGroups[here].add(sf.group); W.clickables.push(sf.mesh);
      // נורת התראה מעל הדלת
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshBasicMaterial({ color: '#331111', toneMapped: false })); lamp.position.set(d.x + nx * 0.16, top + 0.95, d.z + nz * 0.16); W.roomGroups[here].add(lamp); lamp.userData.there = there;
      (W.lamps = W.lamps || {})[here] = (W.lamps[here] || []).concat(lamp);
    }
  }
  statics.add(new THREE.Mesh(mergeSimple(frG), fr));

  // ---------- עזרי ריהוט ----------
  const M = {
    walnut: new THREE.MeshStandardMaterial({ color: '#3b2516', roughness: 0.32, metalness: 0.05 }),
    steel: new THREE.MeshStandardMaterial({ color: '#8b95a5', roughness: 0.3, metalness: 0.85 }),
    black: new THREE.MeshStandardMaterial({ color: '#12151c', roughness: 0.5, metalness: 0.3 }),
    leaf: new THREE.MeshStandardMaterial({ color: '#2f8a4e', roughness: 0.75 }),
    pot: new THREE.MeshStandardMaterial({ color: '#7d8088', roughness: 0.8 }),
    sofa: new THREE.MeshStandardMaterial({ color: '#283a6e', roughness: 0.95 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#cfe8ff', roughness: 0.05, transparent: true, opacity: 0.35 }),
    gold: new THREE.MeshStandardMaterial({ color: '#f3c04f', roughness: 0.22, metalness: 1 }),
    silver: new THREE.MeshStandardMaterial({ color: '#d6dbe2', roughness: 0.2, metalness: 1 }),
  };
  W.M = M;
  const box = (g, w, h, d, m, x, y, z, ry = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.y = ry; b.castShadow = true; b.receiveShadow = true; g.add(b); return b; };
  function plant(g, x, z, s = 1) {
    const p = new THREE.Group(), pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * s, 0.17 * s, 0.45 * s, 20), M.pot); pot.position.y = 0.225 * s; pot.castShadow = true; p.add(pot);
    const lg = []; for (let i = 0; i < 14; i++) { const l = new THREE.SphereGeometry(0.16 * s, 10, 8); const a = i * 2.4; l.scale(0.5, 1.4, 0.25); l.rotateX(Math.cos(a) * 0.5); l.rotateY(a); l.translate(Math.cos(a) * 0.14 * s, (0.6 + (i % 5) * 0.12) * s, Math.sin(a) * 0.14 * s); lg.push(l); }
    const leaves = new THREE.Mesh(mergeSimple(lg), M.leaf); leaves.castShadow = true; p.add(leaves);
    p.position.set(x, 0, z); g.add(p); addCol(x - 0.3, z - 0.3, x + 0.3, z + 0.3);
  }
  function surfaceOn(g, sf, x, y, z, ry) { sf.group.position.set(x, y, z); sf.group.rotation.y = ry; g.add(sf.group); W.surfaces.push(sf); sf.room = g.userData.room; W.clickables.push(sf.mesh); sf.group.children.forEach(c => { if (c !== sf.mesh && c.userData.action) W.clickables.push(c); }); return sf; }
  W.surfaceOn = surfaceOn; W.box = box; W.plant = plant; W.addCol = addCol;

  // סוכן יושב: כיסא + דמות + מחשב
  W.seatAgent = (ag, x, z, ry, tableY = 0.76, deskDist = 0.62) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; W.roomGroups[ag.room].add(g);
    g.add(chair());
    const p = person(ag); g.add(p);
    const lp = laptop(); lp.group.position.set(0, tableY, -deskDist); g.add(lp.group);
    const act = { type: 'agent', id: ag.id }; lp.screen.userData.action = act; p.userData.hit.userData.action = act; W.clickables.push(lp.screen, p.userData.hit);
    const rec = { ag, group: g, person: p, screen: { mesh: lp.screen }, ph: Math.random() * 6, head: p.userData.parts.head, seat: { x, z, ry }, room: ag.room };
    // נקודת עמידה מאחורי הכיסא (לתנועה בין חדרים)
    rec.stand = [x + Math.sin(ry) * 0.9, z + Math.cos(ry) * 0.9];
    W.agents.push(rec); addCol(x - 0.33, z - 0.33, x + 0.33, z + 0.33);
    return rec;
  };
  W.emptySeat = (roomId, x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; const c = chair('#3a2a1e'); g.add(c); W.roomGroups[roomId].add(g); const s = { x, z, ry }; W.seats.push(s); c.userData.action = { type: 'seat', seat: s }; W.clickables.push(c); return s; };
  W.posterAt = (g, title, lines, color, x, z, ry, action) => { const sf = new Surface(1.3, 1.85, 420, 600, { frame: 'screen', emissive: true, keep: true, action: action || { type: 'poster', title, lines }, draw: (c, w, h) => poster(c, w, h, title, lines, color) }); surfaceOn(g, sf, x, 1.65, z, ry); sf.render(); return sf; };
  return W;
}

// איחוד גאומטריות (אותו חומר) לרשת אחת: פחות קריאות ציור
export function mergeSimple(geos) {
  const parts = geos.map(g => g.index ? g.toNonIndexed() : g);
  let n = 0; parts.forEach(g => n += g.attributes.position.count);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
  for (const g of parts) { pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.computeBoundingSphere(); return out;
}

export function skyline() {
  return canvasTex(2048, 700, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a1430'); g.addColorStop(0.6, '#1f2d5a'); g.addColorStop(1, '#3b2c55'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.8})`; x.fillRect(Math.random() * w, Math.random() * h * 0.4, 1.5, 1.5); }
    let px = 0; while (px < w) { const bw = 40 + Math.random() * 110, bh = 120 + Math.random() * 420; x.fillStyle = `rgb(${10 + Math.random() * 14},${14 + Math.random() * 14},${30 + Math.random() * 20})`; x.fillRect(px, h - bh, bw, bh);
      for (let wy = h - bh + 12; wy < h - 8; wy += 16) for (let wx = px + 6; wx < px + bw - 8; wx += 12) if (Math.random() < 0.38) { x.fillStyle = Math.random() < 0.8 ? 'rgba(255,214,140,.85)' : 'rgba(140,200,255,.8)'; x.fillRect(wx, wy, 6, 8); }
      px += bw + 4; }
  });
}
