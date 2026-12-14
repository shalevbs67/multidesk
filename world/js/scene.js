// בניית המתחם: 12 חדרים, קירות שנבנים אוטומטית מהמפה, דלתות עם שלטים, ניווט בין חדרים (גרף),
// קבוצה לכל חדר (מסתירים חדרים רחוקים בשביל מהירות), ריהוט בסיסי וסוכנים יושבים.
import * as THREE from '../vendor/three.bundle.js';
import { chair, laptop, person } from './people.js';
import { sign, poster } from './draw.js';
import { boxUV } from './architecture/kit.js';
import { MAT, C } from './rendering/palette.js';
import { carpet } from './architecture/upper.js';

export const WALL_H = 4.2;
export const ROOMS = [
  { id: 'lobby', name: 'לובי', sub: 'מרכז המתחם', x1: -7, x2: 7, z1: -7, z2: 7, color: '#327C83', floor: 'stone', kind: 'lobby' },
  { id: 'trade', name: 'חדר המסחר', sub: '14 סוכנים, הגרף והדיונים', x1: -11, x2: 11, z1: -25, z2: -7, color: '#24465E', floor: 'wood', kind: 'trade' },
  { id: 'news', name: 'חדר החדשות', sub: 'אירועים, מאקרו, סשנים', x1: 7, x2: 19, z1: -7, z2: 7, color: '#3F7395', floor: 'carpetBlue', kind: 'round' },
  { id: 'lab', name: 'מכונת הזמן', sub: 'אנלוגים, בדיקות עבר ושחזור', x1: -19, x2: -7, z1: -7, z2: 7, color: '#2F7F7A', floor: 'tiles', kind: 'round' },
  { id: 'risk', name: 'חדר הסיכונים', sub: 'תנודתיות, גודל, עלויות', x1: -7, x2: 7, z1: 7, z2: 19, color: '#5E6894', floor: 'carpetRed', kind: 'round' },
  { id: 'signals', name: 'חדר האיתותים', sub: 'איתותים, תרחישים, טריגרים', x1: 11, x2: 23, z1: -19, z2: -7, color: '#3A8A86', floor: 'tiles', kind: 'round' },
  { id: 'evo', name: 'מעבדת האבולוציה', sub: 'אסטרטגיות שמשתפרות', x1: -23, x2: -11, z1: -19, z2: -7, color: '#665F8E', floor: 'tiles', kind: 'round' },
  { id: 'memory', name: 'חדר הזיכרון', sub: 'לקחים ומסקנות', x1: -19, x2: -7, z1: 7, z2: 19, color: '#4C5E88', floor: 'wood', kind: 'round' },
  { id: 'protect', name: 'הגנה על ההון', sub: 'עסקה חיה במעקב', x1: 7, x2: 19, z1: 7, z2: 19, color: '#76668F', floor: 'carpetRed', kind: 'round' },
  { id: 'academy', name: 'האקדמיה', sub: 'מושגים עם דוגמה חיה', x1: -7, x2: 7, z1: 19, z2: 31, color: '#4A82A3', floor: 'wood', kind: 'round' },
  { id: 'perf', name: 'ביצועים ודיוק', sub: 'מי צודק, משקלים, כיול', x1: 7, x2: 19, z1: 19, z2: 31, color: '#3B857A', floor: 'carpetBlue', kind: 'round' },
  { id: 'arena', name: 'זירה ופרסום', sub: 'ליגת סוכנים, שיתוף', x1: -19, x2: -7, z1: 19, z2: 31, color: '#7A6693', floor: 'carpetBlue', kind: 'round' },
  { id: 'council', name: 'אולם המועצה', sub: 'סיכום רוחבי ברגעי הכרעה', x1: 19, x2: 31, z1: -7, z2: 7, color: '#B69A65', floor: 'carpetRed', kind: 'round' },
];
export const DOORS = [
  ['lobby', 'trade', 0, -7], ['lobby', 'news', 7, 0], ['lobby', 'lab', -7, 0], ['lobby', 'risk', 0, 7],
  ['trade', 'signals', 11, -13], ['news', 'signals', 15, -7], ['trade', 'evo', -11, -13], ['lab', 'evo', -15, -7],
  ['risk', 'memory', -7, 13], ['lab', 'memory', -13, 7], ['risk', 'protect', 7, 13], ['news', 'protect', 13, 7],
  ['risk', 'academy', 0, 19], ['academy', 'perf', 7, 25], ['protect', 'perf', 13, 19], ['academy', 'arena', -7, 25], ['memory', 'arena', -13, 19], ['news', 'council', 19, 0],
].map(([a, b, x, z]) => ({ a, b, x, z }));
// הקומה הפתוחה סביב החדרים (עקרונות הרובע): לוח קומה גדול, חלונות מסביב, ויציאות מהחדרים החיצוניים אליה
export const PLATE = { x1: -37, x2: 45, z1: -39, z2: 45 };
export const EXITS = [['evo', -23, -13], ['lab', -19, 0], ['memory', -19, 13], ['arena', -13, 31], ['academy', 0, 31], ['perf', 13, 31], ['protect', 19, 13], ['council', 31, 0], ['signals', 23, -13]]
  .map(([a, x, z]) => ({ a, b: 'open', x, z, exit: true }));
// Preserve logical doors and routes; widen only public openings, not the council.
export const portalHalf = d => d.exit && d.a !== 'council' ? 1.8 : 1.2;
export const roomById = id => ROOMS.find(r => r.id === id);
export const roomAt = (x, z) => ROOMS.find(r => x > r.x1 && x < r.x2 && z > r.z1 && z < r.z2) || null;
export const center = r => [(r.x1 + r.x2) / 2, (r.z1 + r.z2) / 2];
export const neighbors = id => DOORS.filter(d => d.a === id || d.b === id).map(d => d.a === id ? d.b : d.a);

// נקודה בתוך חדר, k מטרים מהדלת
export function doorInside(d, roomId, k = 1.3) {
  if (roomId === 'open') { const [ix, iz] = doorInside(d, d.a, k); return [2 * d.x - ix, 2 * d.z - iz]; }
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
  if (!ra && !rb) return [[bx, bz]];
  const near = (x, z) => EXITS.reduce((a, e) => Math.hypot(e.x - x, e.z - z) < Math.hypot(a.x - x, a.z - z) ? e : a);
  if (!ra) { const e = near(ax, az); return [doorInside(e, 'open'), doorInside(e, e.a), ...route(...doorInside(e, e.a), bx, bz)]; }
  if (!rb) { const e = near(bx, bz); return [...route(ax, az, ...doorInside(e, e.a)), doorInside(e, 'open'), [bx, bz]]; }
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
  // לוחות רצפה טכניים כהים עם קווי תאורה דקים (במקום עץ)
  wood: () => canvasTex(1024, 1024, (x, w, h) => {
    x.fillStyle = '#121828'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#151c2e' : '#131a2b'; x.fillRect(i * 256 + 3, j * 256 + 3, 250, 250); }
    noise(x, w, h, 6000, 0.05, true); x.strokeStyle = 'rgba(90,140,255,.16)'; x.lineWidth = 2;
    for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 256, 0); x.lineTo(i * 256, h); x.moveTo(0, i * 256); x.lineTo(w, i * 256); x.stroke(); }
  }),
  stone: () => canvasTex(1024, 1024, (x, w, h) => {
    x.fillStyle = '#111726'; x.fillRect(0, 0, w, h); noise(x, w, h, 9000, 0.06, true);
    x.strokeStyle = 'rgba(80,150,255,.22)'; x.lineWidth = 3; x.strokeRect(0, 0, w, h); x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke();
  }),
  tiles: () => canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#10182a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#172238' : '#141d31'; x.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); } noise(x, w, h, 3000, 0.08, true); }),
  carpetBlue: () => canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#101a36'; x.fillRect(0, 0, w, h); noise(x, w, h, 30000, 0.08, true); noise(x, w, h, 20000, 0.2); }),
  carpetRed: () => canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#181636'; x.fillRect(0, 0, w, h); noise(x, w, h, 30000, 0.07, true); noise(x, w, h, 20000, 0.2); for (let i = 0; i < 512; i += 64) { x.fillStyle = 'rgba(160,120,255,.05)'; x.fillRect(i, 0, 4, h); } }),
};
let GRID = null;
const gridTex = () => GRID = GRID || canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#000'; x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 2; x.strokeRect(1, 1, w - 2, h - 2);
  x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 1; x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke();
  x.fillStyle = 'rgba(255,255,255,.9)'; [[0, 0], [w, 0], [0, h], [w, h]].forEach(([a, b]) => x.fillRect(a - 4, b - 4, 8, 8));
}, [1, 1]);
const FLOOR_CACHE = {};
const floorTex = k => { if (!FLOOR_CACHE[k]) { const t = FLOORS[k](); t.wrapS = t.wrapT = THREE.RepeatWrapping; FLOOR_CACHE[k] = t; } return FLOOR_CACHE[k]; };
// חומר רצפה לחדר לפי סוג, כמו בקומות המשרדים: wood = אלון (קומה 3), stone = אבן בהירה, carpet/tiles = שטיח אריחים (קומה 1), carpetRed = שיש (קומה 6)
function roomFloor(kind, w, d) {
  const base = kind === 'wood' ? MAT.oak() : kind === 'stone' ? MAT.pavingIn() : kind === 'carpetRed' ? MAT.marble() : carpet(kind === 'tiles' ? '#767c82' : '#6f7a84', kind === 'tiles' ? 'c4' : 'c1');
  const m = base.clone(), sc = kind === 'wood' ? [1, 2] : kind === 'stone' ? [2.4, 2.4] : kind === 'carpetRed' ? [3.2, 3.2] : [2, 2];
  m.map = base.map.clone(); m.map.needsUpdate = true; m.map.repeat.set(w / sc[0], d / sc[1]);
  if (base.bumpMap) { m.bumpMap = base.bumpMap.clone(); m.bumpMap.needsUpdate = true; m.bumpMap.repeat.copy(m.map.repeat); }
  m.envMapIntensity = 0.28; if (kind === 'wood') m.roughness = 0.46; return m;
}
const wallTex = (base = '#161d33') => canvasTex(512, 512, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); noise(x, w, h, 12000, 0.05); noise(x, w, h, 6000, 0.025, true); for (let i = 0; i < w; i += 128) { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(i, 0, 2, h); } }, [3, 1]);

// קיר עץ: לוחות אנכיים בגוון אגוז עם מרווחים כהים, מרקם של 2.4 מטר (UV בקנה מידה אמיתי)
const slatTex = () => canvasTex(512, 512, (x, w, h) => {
  x.fillStyle = '#2a1d14'; x.fillRect(0, 0, w, h); const n = 16, sw = w / n;
  for (let i = 0; i < n; i++) { const t = 0.85 + ((i * 37) % 11) / 40; x.fillStyle = `rgb(${Math.round(124 * t)},${Math.round(92 * t)},${Math.round(64 * t)})`; x.fillRect(i * sw + 3, 0, sw - 6, h);
    for (let k = 0; k < 14; k++) { x.fillStyle = `rgba(60,38,22,${0.05 + Math.random() * 0.08})`; x.fillRect(i * sw + 3 + Math.random() * (sw - 8), 0, 1.2, h); } }
  noise(x, w, h, 5000, 0.04);
}, [1, 1]);
// זכוכית חלבית: מרקם חלבי עם פסי פרטיות עדינים. שקופה חלקית, לא כותבת לעומק, אור וצבע עוברים, החדר הסמוך נראה מטושטש
const frostTex = () => canvasTex(256, 256, (x, w, h) => {
  x.fillStyle = '#e4ecf0'; x.fillRect(0, 0, w, h); noise(x, w, h, 9000, 0.12, true); noise(x, w, h, 6000, 0.1);
  for (let y = 0; y < h; y += 32) { x.fillStyle = 'rgba(255,255,255,.18)'; x.fillRect(0, y, w, 14); }
}, [2, 2]);
export const GLASS_M = new THREE.MeshStandardMaterial({ color: '#c9d9e2', map: null, transparent: true, opacity: 0.32, roughness: 0.18, metalness: 0.25, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.4 });
const BLANK = new THREE.MeshBasicMaterial({ color: '#0a0f1a' });
const EDGE_M = new THREE.MeshBasicMaterial({ color: new THREE.Color('#4fb6ff').multiplyScalar(0.75), toneMapped: false });
// ---------- Surface: מסך או לוח. ה-canvas נוצר רק כשהחדר נראה, ומשתחרר כשמתרחקים (חיסכון בזיכרון) ----------
export class Surface {
  constructor(w, h, pxW, pxH, { emissive = true, kind, action, frame = 'screen', draw, keep, dim = 1 } = {}) {
    this.pxW = pxW; this.pxH = pxH; this.emissive = emissive; this.keep = keep; this.dim = dim;
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), BLANK); this.group = new THREE.Group(); this.group.add(this.mesh);
    this.kind = kind; this.draw = draw; this.mesh.userData.action = action; this.w = w; this.h = h; this.dirty = true; this.alive = false;
    if (frame === 'screen') { const b = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.06), FRAME_M); b.position.z = -0.035; this.group.add(b); b.userData.action = action;
      // קו ניאון דק סביב המסך
      const t = 0.012, E = [[w + 0.1, t, 0, h / 2 + 0.045], [w + 0.1, t, 0, -h / 2 - 0.045], [t, h + 0.1, w / 2 + 0.045, 0], [t, h + 0.1, -w / 2 - 0.045, 0]].map(([a, bb, x, y]) => { const g = new THREE.BoxGeometry(a, bb, 0.012); g.translate(x, y, 0.0); return g; });
      this.group.add(new THREE.Mesh(mergeSimple(E), EDGE_M)); }
    if (frame === 'board') {
      [[w + 0.08, 0.05, 0, h / 2], [w + 0.08, 0.05, 0, -h / 2], [0.05, h, w / 2, 0], [0.05, h, -w / 2, 0]].forEach(([a, b, x, y]) => { const f = new THREE.Mesh(new THREE.BoxGeometry(a, b, 0.05), BOARD_M); f.position.set(x, y, 0); this.group.add(f); });
      const tray = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, 0.04, 0.1), BOARD_M); tray.position.set(0, -h / 2 - 0.03, 0.05); this.group.add(tray);
      const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), BACK_M); back.position.z = -0.02; this.group.add(back);
    }
    if (keep) this.ensure();
  }
  ensure() {
    if (this.alive) return;
    // רזולוציה לפי איכות: בטאבלט ובטלפון קנבס קטן יותר (לספארי יש תקרת זיכרון לקנבסים, ומעליה המסכים נעלמים והדף קורס)
    const k = this.keep ? Math.max(0.6, SURF.scale) : SURF.scale; this.k = k;
    this.canvas = document.createElement('canvas'); this.canvas.width = Math.round(this.pxW * k); this.canvas.height = Math.round(this.pxH * k); this.ctx = this.canvas.getContext('2d');
    if (!this.ctx) { this.canvas.width = this.canvas.height = 0; this.canvas = null; return; }
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = SURF.mips ? 8 : 1;
    if (!SURF.mips) { this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter; }
    SURF.alive += this.canvas.width * this.canvas.height * 4;
    this.dropLo();
    const m = this.emissive ? new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: this.tex, roughness: 0.62, metalness: 0 });
    if (this.emissive) m.color.setScalar(0.92 * this.dim); else m.color.setScalar(0.9);
    this.mesh.material = m; this.alive = true; this.dirty = true;
  }
  // שחרור: המסך לא נשאר שחור. נשמר עותק ברזולוציה נמוכה (1/16 מהזיכרון) של התמונה האחרונה, או ציור חדש בקטן
  release(force) {
    if (!this.alive || (this.keep && !force)) return;
    const lw = Math.max(48, Math.round(this.pxW / 4)), lh = Math.max(28, Math.round(this.pxH / 4)), lc = document.createElement('canvas'); lc.width = lw; lc.height = lh; const lx = lc.getContext('2d');
    if (lx) { try { if (this.drawn) lx.drawImage(this.canvas, 0, 0, lw, lh); else if (this.draw) { lx.setTransform(lw / this.pxW, 0, 0, lh / this.pxH, 0, 0); this.draw(lx, this.pxW, this.pxH); } } catch (e) { /* ציור נכשל: נשאר רקע */ } }
    SURF.alive -= this.canvas.width * this.canvas.height * 4; this.tex.dispose(); this.mesh.material.dispose();
    this.dropLo(); if (lx) { this.lo = new THREE.CanvasTexture(lc); this.lo.colorSpace = THREE.SRGBColorSpace; this.lo.generateMipmaps = false; this.lo.minFilter = THREE.LinearFilter; this.loMem = lw * lh * 4; SURF.alive += this.loMem; this.mesh.material = new THREE.MeshBasicMaterial({ map: this.lo, toneMapped: false, color: new THREE.Color(0.92 * this.dim, 0.92 * this.dim, 0.92 * this.dim) }); } else this.mesh.material = BLANK;
    this.canvas.width = this.canvas.height = 0; this.canvas = this.ctx = this.tex = null; this.alive = false; this.drawn = false;
  }
  // רענון העותק הקטן של מסך משוחרר (נתונים חיים ממשיכים להתעדכן גם מרחוק, בעלות זניחה)
  refreshLo() { if (this.alive || !this.lo || !this.draw) return; const c = this.lo.image, x = c.getContext('2d'); try { x.setTransform(c.width / this.pxW, 0, 0, c.height / this.pxH, 0, 0); this.draw(x, this.pxW, this.pxH); this.lo.needsUpdate = true; } catch (e) { /* נשאר הציור הקודם */ } }
  dropLo() { if (this.lo) { this.lo.dispose(); SURF.alive -= this.loMem || 0; if (this.mesh.material !== BLANK) this.mesh.material.dispose(); this.lo = null; this.loMem = 0; } }
  render() { if (!this.alive) return; if (this.draw) { this.ctx.save(); this.ctx.setTransform(this.k, 0, 0, this.k, 0, 0); try { this.draw(this.ctx, this.pxW, this.pxH); } catch (e) { console.warn(e); } this.ctx.restore(); this.tex.needsUpdate = true; this.drawn = true; } this.dirty = false; this.t = performance.now(); }
}
// הגדרות משותפות למסכים: קנה מידה, מיפ-מאפים, וכמה זיכרון בבתים תופסים הקנבסים החיים
export const SURF = { scale: 1, mips: true, alive: 0 };
const FRAME_M = new THREE.MeshStandardMaterial({ color: '#0a0c10', roughness: 0.3, metalness: 0.6 });
const BOARD_M = new THREE.MeshStandardMaterial({ color: '#2a3654', roughness: 0.3, metalness: 0.85 });
const BACK_M = new THREE.MeshStandardMaterial({ color: '#0c1222' });

// ---------- בניית העולם ----------
export function buildWorld(scene) {
  const W = { colliders: [], clickables: [], surfaces: [], agents: [], seats: [], roomGroups: {}, standing: {}, strips: {}, outerWalls: [] };
  const statics = new THREE.Group(); scene.add(statics); W.statics = statics;
  if (!GLASS_M.map) { GLASS_M.map = frostTex(); GLASS_M.needsUpdate = true; }
  const wallMat = new THREE.MeshStandardMaterial({ map: slatTex(), roughness: 0.62 });
  const trimMat = MAT.metalDark();
  const addCol = (x1, z1, x2, z2) => W.colliders.push({ x1: Math.min(x1, x2), z1: Math.min(z1, z2), x2: Math.max(x1, x2), z2: Math.max(z1, z2) });
  for (const r of ROOMS) { const g = new THREE.Group(); g.userData.room = r.id; scene.add(g); W.roomGroups[r.id] = g; }


  const panelM = MAT.lightPanel(1.35), ceilM = MAT.wall();
  for (const r of ROOMS) {
    const w = r.x2 - r.x1, d = r.z2 - r.z1, [cx, cz] = center(r), G = W.roomGroups[r.id];
    // רצפה בחומרים של קומות המשרדים: אלון, אבן בהירה, שטיח אריחים או שיש, ורשת עדינה בצבע החדר
    const fm = roomFloor(r.floor, w, d);
    const gt = gridTex().clone(); gt.needsUpdate = true; gt.repeat.set(w / 2, d / 2);
    fm.emissiveMap = gt; fm.emissive = new THREE.Color(r.color); fm.emissiveIntensity = 0.025;
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), fm); f.rotation.x = -Math.PI / 2; f.position.set(cx, 0, cz); f.receiveShadow = true; f.userData.floor = true; statics.add(f); W.clickables.push(f);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), ceilM); ceil.rotation.x = Math.PI / 2; ceil.position.set(cx, WALL_H, cz); statics.add(ceil);
    // פנלי אור: מאוחדים לרשת אחת לכל חדר
    // קווי אור ליניאריים בתקרה לאורך הציר הארוך, עם מסגרת היקפית
    const geos = [], alongX = w >= d, L = (alongX ? w : d) - 2.4, nLines = Math.max(2, Math.round((alongX ? d : w) / 3));
    for (let i = 1; i < nLines; i++) { const p = new THREE.PlaneGeometry(alongX ? L : 0.11, alongX ? 0.11 : L); p.rotateX(Math.PI / 2); const off = (alongX ? r.z1 : r.x1) + i * (alongX ? d : w) / nLines; p.translate(alongX ? cx : off, WALL_H - 0.01, alongX ? off : cz); geos.push(p); }
    [[cx, r.z1 + 0.9, w - 1.8, 0.05], [cx, r.z2 - 0.9, w - 1.8, 0.05], [r.x1 + 0.9, cz, 0.05, d - 1.8], [r.x2 - 0.9, cz, 0.05, d - 1.8]].forEach(([x, z, a, b]) => { const p = new THREE.PlaneGeometry(a, b); p.rotateX(Math.PI / 2); p.translate(x, WALL_H - 0.012, z); geos.push(p); });
    if (geos.length) statics.add(new THREE.Mesh(mergeSimple(geos), panelM));
    const strip = new THREE.MeshBasicMaterial({ color: new THREE.Color(r.color).lerp(new THREE.Color('#d8d5cc'), 0.75), toneMapped: false }), sg = []; W.strips[r.id] = { mat: strip, base: new THREE.Color(r.color) };
    [[cx, r.z1 + 0.06, w, 0], [cx, r.z2 - 0.06, w, 0], [r.x1 + 0.06, cz, d, 1], [r.x2 - 0.06, cz, d, 1]].forEach(([x, z, len, rot]) => { const b = new THREE.BoxGeometry(rot ? 0.04 : len, 0.04, rot ? len : 0.04); b.translate(x, WALL_H - 0.08, z); sg.push(b); });
    G.add(new THREE.Mesh(mergeSimple(sg), strip));
  }

  // קירות: איחוד של כל צלעות החדרים לפי קווים, וחיתוך פתחי דלת
  const lines = {};
  for (const r of ROOMS) {
    const add = (k, a, b) => (lines[k] = lines[k] || []).push([a, b]);
    add('h' + r.z1, r.x1, r.x2); add('h' + r.z2, r.x1, r.x2); add('v' + r.x1, r.z1, r.z2); add('v' + r.x2, r.z1, r.z2);
  }
  const wallGeos = [], baseGeos = [], glassGeos = [], mullGeos = [], neonGeos = [];
  const corners = [...new Set(ROOMS.flatMap(r => [r.x1, r.x2, r.z1, r.z2]))];
  const GL_BOT = 0.14, GL_TOP = WALL_H - 0.5;
  // זכוכית: מגיעה עד 0.5 מטר מהתקרה, משקופי מתכת אנכיים כל ~2.4 מטר, פס ניאון בתחתית ובראש
  function glassSeg(horiz, c, p0, p1) {
    const L = p1 - p0, mid = (p0 + p1) / 2, at = (pp, y, w, h, d) => { const g = new THREE.BoxGeometry(horiz ? w : d, h, horiz ? d : w); g.translate(horiz ? pp : c, y, horiz ? c : pp); return g; };
    glassGeos.push(at(mid, (GL_BOT + GL_TOP) / 2, L, GL_TOP - GL_BOT, 0.03));
    mullGeos.push(at(mid, GL_TOP + (WALL_H - GL_TOP) / 2, L, WALL_H - GL_TOP, 0.2));
    mullGeos.push(at(mid, GL_TOP + 0.03, L, 0.06, 0.12));
    const n = Math.max(1, Math.round(L / 2.4));
    for (let i = 0; i <= n; i++) { const pp = p0 + L * i / n; mullGeos.push(at(pp, (GL_BOT + GL_TOP) / 2, 0.07, GL_TOP - GL_BOT, 0.1)); neonGeos.push(at(pp, (GL_BOT + GL_TOP) / 2, 0.012, GL_TOP - GL_BOT - 0.2, 0.104)); }
    neonGeos.push(at(mid, GL_BOT + 0.02, L, 0.014, 0.06), at(mid, GL_TOP - 0.02, L, 0.014, 0.06));
  }
  for (const [k, ivs] of Object.entries(lines)) {
    ivs.sort((p, q) => p[0] - q[0]); const merged = [];
    for (const iv of ivs) { const m = merged[merged.length - 1]; if (m && iv[0] <= m[1] + 0.01) m[1] = Math.max(m[1], iv[1]); else merged.push([...iv]); }
    const horiz = k[0] === 'h', c = +k.slice(1);
    for (const [a0, a1] of merged) {
      const doors = [...DOORS, ...EXITS].filter(d => horiz ? Math.abs(d.z - c) < 0.01 && d.x > a0 && d.x < a1 : Math.abs(d.x - c) < 0.01 && d.z > a0 && d.z < a1).map(d => ({ p: horiz ? d.x : d.z, half: portalHalf(d) })).sort((a, b) => a.p - b.p);
      const cuts = [a0]; doors.forEach(({p, half}) => cuts.push(p - half, p + half)); cuts.push(a1);
      for (let i = 0; i < cuts.length; i += 2) {
        const a = cuts[i], b = cuts[i + 1]; if (b - a < 0.01) continue; const mid = (a + b) / 2;
        // חלוקה לקטעים: קטע עם חדר משני הצדדים = זכוכית חלבית, קטע חיצוני = קיר כהה
        const cutsIn = [a, ...corners.filter(p => p > a + 0.01 && p < b - 0.01), b];
        for (let j = 0; j < cutsIn.length - 1; j++) {
          const p0 = cutsIn[j], p1 = cutsIn[j + 1], pm = (p0 + p1) / 2;
          const inner = horiz ? roomAt(pm, c - 0.4) && roomAt(pm, c + 0.4) : roomAt(c - 0.4, pm) && roomAt(c + 0.4, pm);
          if (inner) glassSeg(horiz, c, p0, p1);
          else { const g = new THREE.BoxGeometry(horiz ? p1 - p0 : 0.2, WALL_H, horiz ? 0.2 : p1 - p0); g.translate(horiz ? (p0 + p1) / 2 : c, WALL_H / 2, horiz ? c : (p0 + p1) / 2); wallGeos.push(boxUV(g, 2.4)); W.outerWalls.push({ horiz, c, p0, p1 }); }
        }
        const bg = new THREE.BoxGeometry(horiz ? b - a : 0.24, 0.12, horiz ? 0.24 : b - a); bg.translate(horiz ? mid : c, 0.06, horiz ? c : mid); baseGeos.push(bg);
        if (horiz) addCol(a - 0.12, c - 0.12, b + 0.12, c + 0.12); else addCol(c - 0.12, a - 0.12, c + 0.12, b + 0.12);
      }
      for (const {p, half} of doors) { const top = 2.7, g = new THREE.BoxGeometry(horiz ? 2 * half : 0.2, WALL_H - top, horiz ? 0.2 : 2 * half); g.translate(horiz ? p : c, top + (WALL_H - top) / 2, horiz ? c : p); wallGeos.push(boxUV(g, 2.4)); }
    }
  }
  const walls = new THREE.Mesh(mergeSimple(wallGeos), wallMat); walls.castShadow = true; walls.receiveShadow = true; statics.add(walls);
  if (glassGeos.length) {
    const gl = new THREE.Mesh(mergeSimple(glassGeos), GLASS_M); gl.renderOrder = 2; statics.add(gl); W.glass = gl;
    const mu = new THREE.Mesh(mergeSimple(mullGeos), trimMat); mu.castShadow = true; statics.add(mu);
    statics.add(new THREE.Mesh(mergeSimple(neonGeos), MAT.metal()));
  }
  statics.add(new THREE.Mesh(mergeSimple(baseGeos), trimMat));
  // משקופים ושלטים
  const fr = MAT.metalDark(), frG = [];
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
    walnut: MAT.walnut(), steel: MAT.metal(), black: MAT.metalDark(),
    leaf: new THREE.MeshStandardMaterial({ color: C.leaf, roughness: 0.75 }),
    pot: new THREE.MeshStandardMaterial({ color: '#d9d5cc', roughness: 0.8 }),
    sofa: MAT.fabric('#5E6870'),
    glass: new THREE.MeshPhysicalMaterial({ color: C.glass, roughness: 0.05, transparent: true, opacity: 0.3 }),
    glow: new THREE.MeshBasicMaterial({ color: '#7fb9bd', toneMapped: false }),
    gold: new THREE.MeshStandardMaterial({ color: C.gold, roughness: 0.22, metalness: 1 }),
    silver: new THREE.MeshStandardMaterial({ color: '#d6dbe2', roughness: 0.2, metalness: 1 }),
  };
  W.M = M;
  const box = (g, w, h, d, m, x, y, z, ry = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.y = ry; b.castShadow = true; b.receiveShadow = true; g.add(b); return b; };
  // עמוד אור/שרת דק במקום עציץ: מתאים למעבדה ולא מעמיס
  const PL = {};
  function plant(g, x, z, s = 1) {
    const col = (ROOMS.find(r => r.id === g.userData.room) || {}).color || '#3aa0ff';
    const lm = PL[col] = PL[col] || new THREE.MeshBasicMaterial({ color: col, toneMapped: false });
    const p = new THREE.Group(), h = 1.9 * s;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, h, 0.34), M.black); body.position.y = h / 2; body.castShadow = true; p.add(body);
    [[0.171, 0], [-0.171, 0], [0, 0.171], [0, -0.171]].forEach(([dx, dz]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(dx ? 0.004 : 0.04, h * 0.8, dz ? 0.004 : 0.04), lm); l.position.set(dx, h / 2, dz); p.add(l); });
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.36), lm); cap.position.y = h + 0.015; p.add(cap);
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
  W.emptySeat = (roomId, x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; const c = chair('#3F4A54'); g.add(c); W.roomGroups[roomId].add(g); const s = { x, z, ry }; W.seats.push(s); c.userData.action = { type: 'seat', seat: s }; W.clickables.push(c); return s; };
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
