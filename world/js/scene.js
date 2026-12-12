// בניית המתחם: חדרים, קירות עם פתחי דלת, רצפות, תאורה, ריהוט, מסכים, לוחות כתיבה ושלטים.
// כל אובייקט לחיץ מקבל userData.action. כל מסך/לוח הוא Surface עם canvas משלו שמתעדכן מהנתונים.
import * as THREE from '../vendor/three.bundle.js';
import { chair, laptop, person } from './people.js';
import { sign, poster } from './draw.js';

export const WALL_H = 4.2;
export const ROOMS = [
  { id: 'lobby', name: 'לובי', sub: 'מרכז המתחם', x1: -7, x2: 7, z1: -7, z2: 7, color: '#4fc3f7', floor: 'stone', door: null },
  { id: 'trade', name: 'חדר המסחר', sub: 'הוועדה, הגרף והדיונים', x1: -11, x2: 11, z1: -25, z2: -7, color: '#4fc3f7', floor: 'wood', door: [0, -7] },
  { id: 'news', name: 'חדר החדשות', sub: 'אירועים, מאקרו, סשנים', x1: 7, x2: 19, z1: -7, z2: 7, color: '#ffb74d', floor: 'carpetBlue', door: [7, 0] },
  { id: 'lab', name: 'מכונת הזמן', sub: 'בדיקות עבר ואנלוגים', x1: -19, x2: -7, z1: -7, z2: 7, color: '#4db6ac', floor: 'tiles', door: [-7, 0] },
  { id: 'risk', name: 'חדר הסיכונים', sub: 'יומן, לקחים, ניהול עסקה', x1: -7, x2: 7, z1: 7, z2: 19, color: '#e57373', floor: 'carpetRed', door: [0, 7] },
];
export const roomAt = (x, z) => ROOMS.find(r => r.id !== 'lobby' && x > r.x1 && x < r.x2 && z > r.z1 && z < r.z2) || (x > -7 && x < 7 && z > -7 && z < 7 ? ROOMS[0] : null);

// ---------- טקסטורות פרוצדורליות ----------
function canvasTex(w, h, fn, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
function noise(ctx, w, h, n, a, light) { for (let i = 0; i < n; i++) { ctx.fillStyle = `rgba(${light ? '255,255,255' : '0,0,0'},${Math.random() * a})`; ctx.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } }
const FLOORS = {
  wood: () => canvasTex(1024, 1024, (x, w, h) => {
    const cols = ['#5a3b24', '#64422a', '#4e331f', '#6b4830', '#583a25'];
    for (let r = 0; r < 8; r++) for (let s = 0; s < 3; s++) {
      const off = (r % 2) * 170, px = s * 341 - off; x.fillStyle = cols[(r * 3 + s) % cols.length]; x.fillRect(px, r * 128, 341, 128); x.fillRect(px + 1023, r * 128, 341, 128);
      x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 3; x.strokeRect(px, r * 128, 341, 128);
      for (let g = 0; g < 14; g++) { x.strokeStyle = `rgba(30,15,5,${0.05 + Math.random() * 0.12})`; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); const y = r * 128 + Math.random() * 128; x.moveTo(px, y); x.bezierCurveTo(px + 100, y + 6, px + 220, y - 6, px + 341, y + 2); x.stroke(); }
    }
  }, [5, 5]),
  stone: () => canvasTex(1024, 1024, (x, w, h) => {
    x.fillStyle = '#23272f'; x.fillRect(0, 0, w, h); noise(x, w, h, 9000, 0.12, true);
    for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(200,210,225,${0.08 + Math.random() * 0.14})`; x.lineWidth = 1 + Math.random() * 2; x.beginPath(); let px = Math.random() * w, py = Math.random() * h; x.moveTo(px, py); for (let j = 0; j < 6; j++) { px += (Math.random() - 0.5) * 200; py += (Math.random() - 0.5) * 200; x.lineTo(px, py); } x.stroke(); }
    x.strokeStyle = 'rgba(80,90,100,.35)'; x.lineWidth = 3; x.strokeRect(0, 0, w, h); x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke();
  }, [4, 4]),
  tiles: () => canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#1d2430'; x.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#262f3d' : '#222a37'; x.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); } noise(x, w, h, 3000, 0.08, true); }, [10, 10]),
  carpetBlue: () => canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#1e2c4a'; x.fillRect(0, 0, w, h); noise(x, w, h, 30000, 0.12, true); noise(x, w, h, 20000, 0.2); }, [8, 8]),
  carpetRed: () => canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#3a1f26'; x.fillRect(0, 0, w, h); noise(x, w, h, 30000, 0.1, true); noise(x, w, h, 20000, 0.2); for (let i = 0; i < 512; i += 64) { x.fillStyle = 'rgba(255,200,150,.04)'; x.fillRect(i, 0, 4, h); } }, [8, 8]),
};
const wallTex = (base = '#2b3242') => canvasTex(512, 512, (x, w, h) => { x.fillStyle = base; x.fillRect(0, 0, w, h); noise(x, w, h, 12000, 0.05); noise(x, w, h, 6000, 0.025, true); for (let i = 0; i < w; i += 128) { x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(i, 0, 2, h); } }, [3, 1]);

// ---------- Surface: מסך או לוח עם canvas ----------
export class Surface {
  constructor(w, h, pxW, pxH, { emissive = true, kind, action, frame = 'screen', draw } = {}) {
    this.canvas = document.createElement('canvas'); this.canvas.width = pxW; this.canvas.height = pxH; this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; this.tex.generateMipmaps = true; this.tex.minFilter = THREE.LinearMipmapLinearFilter;
    const m = emissive ? new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false }) : new THREE.MeshStandardMaterial({ map: this.tex, roughness: 0.35, metalness: 0 });
    if (emissive) m.color.setScalar(0.92);
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); this.group = new THREE.Group(); this.group.add(this.mesh);
    this.kind = kind; this.draw = draw; this.mesh.userData.action = action; this.w = w; this.h = h; this.dirty = true;
    if (frame === 'screen') { const b = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.06), new THREE.MeshStandardMaterial({ color: '#0a0c10', roughness: 0.3, metalness: 0.6 })); b.position.z = -0.035; this.group.add(b); b.userData.action = action; }
    if (frame === 'board') {
      const fm = new THREE.MeshStandardMaterial({ color: '#b8bec8', roughness: 0.3, metalness: 0.85 });
      [[w + 0.08, 0.05, 0, h / 2], [w + 0.08, 0.05, 0, -h / 2], [0.05, h, w / 2, 0], [0.05, h, -w / 2, 0]].forEach(([a, b, x, y]) => { const f = new THREE.Mesh(new THREE.BoxGeometry(a, b, 0.05), fm); f.position.set(x, y, 0); this.group.add(f); });
      const tray = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, 0.04, 0.1), fm); tray.position.set(0, -h / 2 - 0.03, 0.05); this.group.add(tray);
      ['#e63946', '#1d3557', '#2a9d8f'].forEach((c, i) => { const mk = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.13, 10), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 })); mk.rotation.z = Math.PI / 2; mk.position.set(-0.3 + i * 0.18, -h / 2 - 0.0, 0.07); this.group.add(mk); });
      const back = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), new THREE.MeshStandardMaterial({ color: '#ccd2da' })); back.position.z = -0.02; this.group.add(back);
    }
  }
  render() { if (this.draw) { this.ctx.save(); this.draw(this.ctx, this.canvas.width, this.canvas.height); this.ctx.restore(); this.tex.needsUpdate = true; } this.dirty = false; }
}

// ---------- בניית העולם ----------
export function buildWorld(scene) {
  const W = { colliders: [], clickables: [], surfaces: [], agents: [], seats: [], lights: [], roomLights: {} };
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex(), roughness: 0.85 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#2a3140', roughness: 0.4, metalness: 0.5 });
  const addCol = (x1, z1, x2, z2) => W.colliders.push({ x1: Math.min(x1, x2), z1: Math.min(z1, z2), x2: Math.max(x1, x2), z2: Math.max(z1, z2) });

  // רצפה חיצונית
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#0d1118', roughness: 1 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; scene.add(ground);

  // רצפות ותקרות לכל חדר
  for (const r of ROOMS) {
    const w = r.x2 - r.x1, d = r.z2 - r.z1, cx = (r.x1 + r.x2) / 2, cz = (r.z1 + r.z2) / 2;
    const ft = FLOORS[r.floor](); ft.repeat.set(w / (r.floor === 'stone' ? 3.5 : r.floor === 'wood' ? 4.5 : 2), d / (r.floor === 'stone' ? 3.5 : r.floor === 'wood' ? 4.5 : 2));
    const fm = new THREE.MeshStandardMaterial({ map: ft, roughness: r.floor === 'stone' ? 0.22 : r.floor === 'wood' ? 0.45 : r.floor === 'tiles' ? 0.3 : 0.95, metalness: r.floor === 'tiles' ? 0.2 : 0 });
    const f = new THREE.Mesh(new THREE.PlaneGeometry(w, d), fm); f.rotation.x = -Math.PI / 2; f.position.set(cx, 0, cz); f.receiveShadow = true; f.userData.floor = true; scene.add(f); W.clickables.push(f);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: '#1b202b', roughness: 0.95 })); ceil.rotation.x = Math.PI / 2; ceil.position.set(cx, WALL_H, cz); scene.add(ceil);
    // פנלי אור בתקרה
    const pm = new THREE.MeshBasicMaterial({ color: '#c9ccd2', toneMapped: false });
    for (let ix = 1; ix < Math.round(w / 4); ix++) for (let iz = 1; iz < Math.round(d / 4); iz++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), pm); p.rotation.x = Math.PI / 2; p.position.set(r.x1 + ix * w / Math.round(w / 4), WALL_H - 0.01, r.z1 + iz * d / Math.round(d / 4)); scene.add(p); }
    const L = new THREE.PointLight('#ffe9cc', r.id === 'trade' ? 9 : 12, Math.max(w, d) * 1.2, 1.3); L.position.set(cx, WALL_H - 0.4, cz); scene.add(L);
    const accent = new THREE.PointLight(r.color, 4, Math.max(w, d) * 0.8, 1.8); accent.position.set(cx, 1.2, cz); scene.add(accent);
    W.roomLights[r.id] = [L, accent];
    // פס אור לאורך התקרה בצבע החדר
    const strip = new THREE.MeshBasicMaterial({ color: r.color, toneMapped: false });
    [[cx, r.z1 + 0.06, w, 0], [cx, r.z2 - 0.06, w, 0], [r.x1 + 0.06, cz, d, 1], [r.x2 - 0.06, cz, d, 1]].forEach(([x, z, len, rot]) => { const s = new THREE.Mesh(new THREE.BoxGeometry(rot ? 0.04 : len, 0.04, rot ? len : 0.04), strip); s.position.set(x, WALL_H - 0.08, z); scene.add(s); });
  }

  // קיר עם פתחי דלת. doors: [{at, w}] לאורך הקיר
  function wall(x1, z1, x2, z2, doors = [], signInfo) {
    const len = Math.hypot(x2 - x1, z2 - z1), ang = Math.atan2(z2 - z1, x2 - x1), ux = (x2 - x1) / len, uz = (z2 - z1) / len;
    const cuts = [0]; doors.forEach(d => { cuts.push(d.at - d.w / 2, d.at + d.w / 2); }); cuts.push(len);
    for (let i = 0; i < cuts.length; i += 2) {
      const a = cuts[i], b = cuts[i + 1]; if (b - a < 0.01) continue;
      const m = new THREE.Mesh(new THREE.BoxGeometry(b - a, WALL_H, 0.2), wallMat); const mid = (a + b) / 2;
      m.position.set(x1 + ux * mid, WALL_H / 2, z1 + uz * mid); m.rotation.y = -ang; m.castShadow = true; m.receiveShadow = true; scene.add(m);
      const base = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.12, 0.24), trimMat); base.position.set(m.position.x, 0.06, m.position.z); base.rotation.y = -ang; scene.add(base);
      addCol(x1 + ux * a - 0.12, z1 + uz * a - 0.12, x1 + ux * b + 0.12, z1 + uz * b + 0.12);
    }
    doors.forEach(d => {
      const cx = x1 + ux * d.at, cz = z1 + uz * d.at, top = 2.7;
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(d.w, WALL_H - top, 0.2), wallMat); lintel.position.set(cx, top + (WALL_H - top) / 2, cz); lintel.rotation.y = -ang; scene.add(lintel);
      const fr = new THREE.MeshStandardMaterial({ color: '#1b2130', roughness: 0.35, metalness: 0.7 });
      [[-d.w / 2, top / 2, 0.08, top], [d.w / 2, top / 2, 0.08, top], [0, top, d.w + 0.08, 0.08]].forEach(([o, y, a, b]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(a, b, 0.28), fr); p.position.set(cx + ux * o, y, cz + uz * o); p.rotation.y = -ang; scene.add(p); });
      if (d.signs) d.signs.forEach(([s, side]) => {
        const sf = new Surface(1.9, 0.55, 760, 220, { frame: 'none', draw: (c, w, h) => sign(c, w, h, s.name, s.sub, s.color) });
        sf.render(); sf.group.position.set(cx - uz * side * 0.13, top + 0.55, cz + ux * side * 0.13); sf.group.rotation.y = -ang + (side > 0 ? 0 : Math.PI); scene.add(sf.group);
        sf.mesh.userData.action = { type: 'goto', room: s.id };
        W.clickables.push(sf.mesh);
      });
    });
  }
  const R = id => ROOMS.find(r => r.id === id), L = R('lobby');
  // לובי <-> חדרים (שלט משני הצדדים)
  wall(-11, -7, 11, -7, [{ at: 11, w: 2.4, signs: [[R('trade'), 1], [L, -1]] }]);
  wall(-7, -7, -7, 7, [{ at: 7, w: 2.4, signs: [[L, 1], [R('lab'), -1]] }]);
  wall(7, -7, 7, 7, [{ at: 7, w: 2.4, signs: [[R('news'), 1], [L, -1]] }]);
  wall(-7, 7, 7, 7, [{ at: 7, w: 2.4, signs: [[L, 1], [R('risk'), -1]] }]);
  // קירות חיצוניים
  wall(-11, -25, 11, -25); wall(-11, -25, -11, -7); wall(11, -25, 11, -7);
  wall(-19, -7, -11, -7); wall(-19, -7, -19, 7); wall(-19, 7, -7, 7);
  wall(11, -7, 19, -7); wall(19, -7, 19, 7); wall(7, 7, 19, 7);
  wall(-7, 7, -7, 19); wall(7, 7, 7, 19); wall(-7, 19, 7, 19);

  // ---------- עזרי ריהוט ----------
  const M = {
    walnut: new THREE.MeshStandardMaterial({ color: '#3b2516', roughness: 0.32, metalness: 0.05 }),
    steel: new THREE.MeshStandardMaterial({ color: '#8b95a5', roughness: 0.3, metalness: 0.85 }),
    black: new THREE.MeshStandardMaterial({ color: '#12151c', roughness: 0.5, metalness: 0.3 }),
    white: new THREE.MeshStandardMaterial({ color: '#f0f2f5', roughness: 0.4 }),
    leaf: new THREE.MeshStandardMaterial({ color: '#2f7d3a', roughness: 0.7 }),
    pot: new THREE.MeshStandardMaterial({ color: '#e7e1d6', roughness: 0.6 }),
    sofa: new THREE.MeshStandardMaterial({ color: '#2b3a55', roughness: 0.95 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#cfe8ff', roughness: 0.05, transmission: 0.6, thickness: 0.05, transparent: true, opacity: 0.35 }),
  };
  W.M = M;
  const box = (w, h, d, m, x, y, z, ry = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.y = ry; b.castShadow = true; b.receiveShadow = true; scene.add(b); return b; };
  function plant(x, z, s = 1) {
    const g = new THREE.Group(); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * s, 0.17 * s, 0.45 * s, 20), M.pot); p.position.y = 0.225 * s; p.castShadow = true; g.add(p);
    for (let i = 0; i < 14; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.16 * s, 12, 10), M.leaf); const a = i * 2.4; l.scale.set(0.5, 1.4, 0.25); l.position.set(Math.cos(a) * 0.14 * s, (0.6 + (i % 5) * 0.12) * s, Math.sin(a) * 0.14 * s); l.rotation.set(Math.cos(a) * 0.5, a, Math.sin(a) * 0.5); l.castShadow = true; g.add(l); }
    g.position.set(x, 0, z); scene.add(g); addCol(x - 0.3, z - 0.3, x + 0.3, z + 0.3);
  }
  function surfaceOn(sf, x, y, z, ry) { sf.group.position.set(x, y, z); sf.group.rotation.y = ry; scene.add(sf.group); W.surfaces.push(sf); W.clickables.push(sf.mesh); sf.group.children.forEach(c => { if (c !== sf.mesh && c.userData.action) W.clickables.push(c); }); return sf; }
  W.surfaceOn = surfaceOn; W.box = box; W.plant = plant; W.addCol = addCol;

  // סוכן יושב: כיסא + דמות + מחשב. pos = מקום הכיסא, ry = כיוון המבט (0 = לכיוון -z)
  W.seatAgent = (ag, x, z, ry, tableY = 0.76, deskDist = 0.62) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    const ch = chair(); g.add(ch);
    const p = person(ag); g.add(p);
    const lp = laptop(); lp.group.position.set(0, tableY, -deskDist); g.add(lp.group);
    const sf = { mesh: lp.screen, canvas: document.createElement('canvas') }; sf.canvas.width = 1280; sf.canvas.height = 800; sf.ctx = sf.canvas.getContext('2d');
    sf.tex = new THREE.CanvasTexture(sf.canvas); sf.tex.colorSpace = THREE.SRGBColorSpace; sf.tex.anisotropy = 8; lp.screen.material = new THREE.MeshBasicMaterial({ map: sf.tex, toneMapped: false });
    const act = { type: 'agent', id: ag.id }; lp.screen.userData.action = act; p.traverse(o => { if (o.isMesh) { o.userData.action = act; W.clickables.push(o); } }); W.clickables.push(lp.screen);
    const rec = { ag, group: g, person: p, screen: sf, ph: Math.random() * 6, head: p.userData.parts.head };
    W.agents.push(rec); addCol(x - 0.35, z - 0.35, x + 0.35, z + 0.35);
    return rec;
  };
  W.emptySeat = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.add(chair('#3a2a1e')); scene.add(g); const s = { x, z, ry }; W.seats.push(s); g.traverse(o => { if (o.isMesh) { o.userData.action = { type: 'seat', seat: s }; W.clickables.push(o); } }); };
  W.posterAt = (title, lines, color, x, z, ry, action) => { const sf = new Surface(1.3, 1.85, 520, 740, { frame: 'screen', emissive: true, action: action || { type: 'poster', title, lines }, draw: (c, w, h) => poster(c, w, h, title, lines, color) }); surfaceOn(sf, x, 1.65, z, ry); sf.render(); return sf; };
  return W;
}

// עיר בחלון (טקסטורת לילה) לחלון בחדר המסחר
export function skyline() {
  return canvasTex(2048, 700, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a1430'); g.addColorStop(0.6, '#1f2d5a'); g.addColorStop(1, '#3b2c55'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { x.fillStyle = `rgba(255,255,255,${Math.random() * 0.8})`; x.fillRect(Math.random() * w, Math.random() * h * 0.4, 1.5, 1.5); }
    let px = 0; while (px < w) { const bw = 40 + Math.random() * 110, bh = 120 + Math.random() * 420; x.fillStyle = `rgb(${10 + Math.random() * 14},${14 + Math.random() * 14},${30 + Math.random() * 20})`; x.fillRect(px, h - bh, bw, bh);
      for (let wy = h - bh + 12; wy < h - 8; wy += 16) for (let wx = px + 6; wx < px + bw - 8; wx += 12) if (Math.random() < 0.38) { x.fillStyle = Math.random() < 0.8 ? 'rgba(255,214,140,.85)' : 'rgba(140,200,255,.8)'; x.fillRect(wx, wy, 6, 8); }
      px += bw + 4; }
  });
}
