// פלטת הצבעים והחומרים של הרובע. כל צבע בעולם נלקח מכאן (סעיף 12 במפרט), וכל חומר הוא PBR עם ערכי סעיף 13.
// 1 יחידת עולם = 1 מטר. מרקמים נוצרים ב-canvas בקנה מידה אמיתי: `repeat` נקבע לפי מידות המשטח, לא לפי המרקם.
import * as THREE from '../../vendor/three.bundle.js';

export const C = {
  stoneOut: '#D8D5CC', stoneIn: '#E8E5DE', wall: '#F2F0EA', wall2: '#D9DDE0', marble: '#EAE8E2',
  metal: '#A8B0B5', metalDark: '#343D45', oak: '#A78968', walnut: '#66503E', glass: '#B8D2DE',
  text: '#18232D', text2: '#52616C', blue: '#24465E', teal: '#327C83', gold: '#B69A65',
  lawn: '#66874C', leaf: '#456C42', sky: '#A9D5F2', ui: '#F7F8FA', uiLine: '#DDE3E8',
  warn: '#A66B26', err: '#B44444', ok: '#357557',
};

// ---------- מרקמים ----------
const cache = new Map();
let maxAniso = 8;
export const setAniso = n => { maxAniso = n; };
function canvasTex(key, w, h, draw, { srgb = true, wrap = true } = {}) {
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; cache.set(key, t); return t;
}
// מספר אקראי קבוע לפי זרע, כדי שהמרקמים ייראו אותו דבר בכל טעינה
export function rng(seed = 1) { let s = seed >>> 0 || 1; return () => (s = Math.imul(s ^ (s >>> 15), 2246822519) ^ Math.imul(s ^ (s >>> 13), 3266489917), ((s ^= s >>> 16) >>> 0) / 4294967296); }
const hex = (h, k = 1) => { const n = parseInt(h.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
function grain(x, w, h, n, alpha, r, light) { for (let i = 0; i < n; i++) { x.fillStyle = light ? `rgba(255,255,255,${r() * alpha})` : `rgba(40,35,30,${r() * alpha})`; x.fillRect(r() * w, r() * h, 1 + r() * 1.6, 1 + r() * 1.6); } }
// כתמים רכים: מונעים מראה "צבע אחיד" של משחק
function blotches(x, w, h, n, alpha, r, col) { for (let i = 0; i < n; i++) { const cx = r() * w, cy = r() * h, rad = 20 + r() * 90, g = x.createRadialGradient(cx, cy, 0, cx, cy, rad); g.addColorStop(0, col.replace(')', `,${alpha * r()})`).replace('rgb', 'rgba')); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); } }

// אבן ריצוף: לוחות 0.6×1.2 מטר, מרקם אחד = 2.4×2.4 מטר
export const pavingTex = (base = C.stoneOut, key = 'pave') => canvasTex(key, 1024, 1024, (x, w, h) => {
  const r = rng(11); x.fillStyle = base; x.fillRect(0, 0, w, h);
  const cw = w / 4, ch = h / 2; // 4 לוחות ברוחב, 2 בגובה = 0.6×1.2 מטר
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4; i++) { const k = 0.955 + r() * 0.08; x.fillStyle = hex(base, k); x.fillRect(i * cw + (j % 2) * cw / 2, j * ch, cw, ch); x.fillRect(i * cw + (j % 2) * cw / 2 - w, j * ch, cw, ch); }
  blotches(x, w, h, 40, 0.06, r, 'rgb(120,110,95)'); grain(x, w, h, 26000, 0.07, r); grain(x, w, h, 9000, 0.05, r, true);
  x.strokeStyle = 'rgba(70,64,55,.38)'; x.lineWidth = 2.2;
  for (let j = 0; j <= 2; j++) { x.beginPath(); x.moveTo(0, j * ch); x.lineTo(w, j * ch); x.stroke(); }
  for (let j = 0; j < 2; j++) for (let i = 0; i <= 4; i++) { const px = (i * cw + (j % 2) * cw / 2) % w; x.beginPath(); x.moveTo(px, j * ch); x.lineTo(px, (j + 1) * ch); x.stroke(); }
});
// מפת בליטה לאותו ריצוף: רק המישקים שקועים
export const pavingBump = () => canvasTex('paveB', 512, 512, (x, w, h) => {
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); const cw = w / 4, ch = h / 2; x.strokeStyle = '#000'; x.lineWidth = 2;
  for (let j = 0; j <= 2; j++) { x.beginPath(); x.moveTo(0, j * ch); x.lineTo(w, j * ch); x.stroke(); }
  for (let j = 0; j < 2; j++) for (let i = 0; i <= 4; i++) { const px = (i * cw + (j % 2) * cw / 2) % w; x.beginPath(); x.moveTo(px, j * ch); x.lineTo(px, (j + 1) * ch); x.stroke(); }
}, { srgb: false });
// שיש: עורקים רכים, מרקם = 3×3 מטר
export const marbleTex = () => canvasTex('marble', 1024, 1024, (x, w, h) => {
  const r = rng(7); x.fillStyle = C.marble; x.fillRect(0, 0, w, h); blotches(x, w, h, 50, 0.05, r, 'rgb(150,140,125)');
  for (let v = 0; v < 14; v++) { let px = r() * w, py = r() * h, a = r() * Math.PI; x.strokeStyle = `rgba(140,132,120,${0.08 + r() * 0.14})`; x.lineWidth = 0.6 + r() * 1.4; x.beginPath(); x.moveTo(px, py);
    for (let s = 0; s < 40; s++) { a += (r() - 0.5) * 0.5; px += Math.cos(a) * 14; py += Math.sin(a) * 14; x.lineTo(px, py); } x.stroke(); }
  grain(x, w, h, 8000, 0.03, r); x.strokeStyle = 'rgba(120,112,100,.18)'; x.lineWidth = 1.5; x.strokeRect(0, 0, w, h); x.beginPath(); x.moveTo(w / 2, 0); x.lineTo(w / 2, h); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke();
});
// עץ: סיבים ארוכים, מרקם = 2 מטר באורך
export const woodTex = (base, key) => canvasTex(key, 512, 1024, (x, w, h) => {
  const r = rng(key.length * 31); x.fillStyle = base; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 260; i++) { const px = r() * w, k = 0.86 + r() * 0.24; x.strokeStyle = hex(base, k); x.globalAlpha = 0.35; x.lineWidth = 0.8 + r() * 2.4; x.beginPath(); x.moveTo(px, 0);
    for (let y = 0; y <= h; y += 32) x.lineTo(px + Math.sin(y * 0.01 + i) * 3 + (r() - 0.5) * 1.2, y); x.stroke(); }
  x.globalAlpha = 1; grain(x, w, h, 5000, 0.05, r);
  for (let p = 0; p < 4; p++) { x.fillStyle = 'rgba(50,35,20,.08)'; x.fillRect(0, (p + 1) * h / 5, w, 1.5); }
});
// מתכת מוברשת: קווים אופקיים דקים
export const brushedTex = () => canvasTex('brushed', 256, 256, (x, w, h) => { const r = rng(5); x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.08})`; x.fillRect(0, r() * h, w, 1); } }, { srgb: false });
// דשא: גוונים וכתמים, בלי פסים שחוזרים על עצמם. מרקם = 9×9 מטר
export const grassTex = () => canvasTex('grass', 1024, 1024, (x, w, h) => {
  const r = rng(3); x.fillStyle = C.lawn; x.fillRect(0, 0, w, h);
  blotches(x, w, h, 70, 0.12, r, 'rgb(70,95,45)'); blotches(x, w, h, 50, 0.08, r, 'rgb(130,150,80)');
  for (let i = 0; i < 70000; i++) { const g = 0.75 + r() * 0.45; x.fillStyle = `rgba(${Math.round(80 * g)},${Math.round(125 * g)},${Math.round(60 * g)},${0.35 + r() * 0.4})`; x.fillRect(r() * w, r() * h, 1, 1.5 + r() * 2.5); }
});
// צמחייה צפופה לגדר חיה ושיחים
export const hedgeTex = () => canvasTex('hedge', 512, 512, (x, w, h) => {
  const r = rng(9); x.fillStyle = hex(C.leaf, 0.85); x.fillRect(0, 0, w, h);
  for (let i = 0; i < 5200; i++) { const g = 0.7 + r() * 0.6, px = r() * w, py = r() * h, a = r() * Math.PI; x.fillStyle = `rgba(${Math.round(69 * g)},${Math.round(108 * g)},${Math.round(66 * g)},.9)`; x.save(); x.translate(px, py); x.rotate(a); x.beginPath(); x.ellipse(0, 0, 4 + r() * 3, 2 + r() * 1.5, 0, 0, Math.PI * 2); x.fill(); x.restore(); }
  grain(x, w, h, 4000, 0.15, r);
});
// עלווה לעצים: אשכול עלים על רקע שקוף, לכרטיסי עלווה
export const leafCardTex = () => canvasTex('leafCard', 512, 512, (x, w, h) => {
  const r = rng(21); x.clearRect(0, 0, w, h);
  for (let i = 0; i < 520; i++) { const ang = r() * Math.PI * 2, dist = Math.pow(r(), 0.6) * w * 0.44, px = w / 2 + Math.cos(ang) * dist, py = h / 2 + Math.sin(ang) * dist * 0.92;
    const g = 0.65 + r() * 0.6, sh = 1 - dist / (w * 0.6) * 0.35; x.fillStyle = `rgb(${Math.round(69 * g * sh + 10)},${Math.round(108 * g * sh + 8)},${Math.round(60 * g * sh)})`;
    x.save(); x.translate(px, py); x.rotate(r() * Math.PI); x.beginPath(); x.ellipse(0, 0, 9 + r() * 6, 4 + r() * 2.5, 0, 0, Math.PI * 2); x.fill();
    x.strokeStyle = 'rgba(30,50,25,.35)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(-8, 0); x.lineTo(8, 0); x.stroke(); x.restore(); }
}, { wrap: false });
// קליפת עץ
export const barkTex = () => canvasTex('bark', 256, 512, (x, w, h) => { const r = rng(4); x.fillStyle = '#6a5a4a'; x.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { x.strokeStyle = `rgba(${r() < 0.5 ? '40,32,25' : '150,135,115'},${0.2 + r() * 0.3})`; x.lineWidth = 1 + r() * 3; const px = r() * w; x.beginPath(); x.moveTo(px, 0); for (let y = 0; y < h; y += 24) x.lineTo(px + (r() - 0.5) * 8, y); x.stroke(); } });
// בד ריהוט: אריג עדין
export const fabricTex = (base, key) => canvasTex(key, 256, 256, (x, w, h) => { const r = rng(13); x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < w; i += 2) { x.fillStyle = `rgba(255,255,255,${0.025 + r() * 0.03})`; x.fillRect(i, 0, 1, h); x.fillStyle = `rgba(0,0,0,${0.025 + r() * 0.03})`; x.fillRect(0, i, w, 1); } grain(x, w, h, 3000, 0.05, r); });
// קיר צבוע: כמעט אחיד, עם גרעיניות עדינה בלבד
export const plasterTex = (base, key) => canvasTex(key, 512, 512, (x, w, h) => { const r = rng(17); x.fillStyle = base; x.fillRect(0, 0, w, h); blotches(x, w, h, 30, 0.025, r, 'rgb(120,115,105)'); grain(x, w, h, 12000, 0.03, r); });
// חיפוי אבן לחזית: לוחות גדולים 1.5×0.75 מטר
export const claddingTex = () => canvasTex('clad', 1024, 512, (x, w, h) => {
  const r = rng(23); x.fillStyle = C.stoneOut; x.fillRect(0, 0, w, h);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { x.fillStyle = hex(C.stoneOut, 0.965 + r() * 0.06); x.fillRect(i * w / 2 + 2, j * h / 2 + 2, w / 2 - 4, h / 2 - 4); }
  blotches(x, w, h, 30, 0.05, r, 'rgb(130,120,105)'); grain(x, w, h, 20000, 0.06, r); grain(x, w, h, 6000, 0.05, r, true);
});

// ---------- חומרים ----------
const M = new Map();
export function mat(key, make) { if (!M.has(key)) M.set(key, make()); return M.get(key); }
const std = o => new THREE.MeshStandardMaterial(o);
export const MAT = {
  stoneOut: () => mat('stoneOut', () => std({ color: '#ffffff', map: claddingTex(), roughness: 0.78, metalness: 0 })),
  paving: () => mat('paving', () => std({ color: '#ffffff', map: pavingTex(), bumpMap: pavingBump(), bumpScale: 0.6, roughness: 0.78, metalness: 0 })),
  pavingIn: () => mat('pavingIn', () => std({ color: '#ffffff', map: pavingTex(C.stoneIn, 'paveIn'), bumpMap: pavingBump(), bumpScale: 0.3, roughness: 0.55, metalness: 0 })),
  marble: () => mat('marble', () => std({ color: '#ffffff', map: marbleTex(), roughness: 0.30, metalness: 0 })),
  wall: () => mat('wall', () => std({ color: '#ffffff', map: plasterTex(C.wall, 'pl1'), roughness: 0.85, metalness: 0 })),
  wall2: () => mat('wall2', () => std({ color: '#ffffff', map: plasterTex(C.wall2, 'pl2'), roughness: 0.85, metalness: 0 })),
  oak: () => mat('oak', () => std({ color: '#ffffff', map: woodTex(C.oak, 'oak'), roughness: 0.52, metalness: 0 })),
  walnut: () => mat('walnut', () => std({ color: '#ffffff', map: woodTex(C.walnut, 'walnut'), roughness: 0.52, metalness: 0 })),
  metal: () => mat('metal', () => std({ color: C.metal, roughness: 0.38, metalness: 0.85, roughnessMap: brushedTex() })),
  metalDark: () => mat('metalDark', () => std({ color: C.metalDark, roughness: 0.48, metalness: 0.70 })),
  fabric: (c = '#5E6870') => mat('fab' + c, () => std({ color: '#ffffff', map: fabricTex(c, 'fab' + c), roughness: 0.90, metalness: 0 })),
  leather: (c = '#2F3A44') => mat('lea' + c, () => std({ color: c, roughness: 0.48, metalness: 0 })),
  lawn: () => mat('lawn', () => std({ color: '#ffffff', map: grassTex(), roughness: 0.95, metalness: 0 })),
  hedge: () => mat('hedge', () => std({ color: '#ffffff', map: hedgeTex(), roughness: 0.9, metalness: 0 })),
  bark: () => mat('bark', () => std({ color: '#ffffff', map: barkTex(), roughness: 0.92 })),
  leaves: () => mat('leaves', () => std({ color: '#ffffff', map: leafCardTex(), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 })),
  soil: () => mat('soil', () => std({ color: '#5a4a3a', roughness: 1 })),
  water: () => mat('water', () => new THREE.MeshPhysicalMaterial({ color: '#4d7484', roughness: 0.06, metalness: 0, transmission: 0, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.2 })),
  // זכוכית: שתי גרסאות. מלאה עם העברת אור במכשירים חזקים, וקלה (שקיפות רגילה) בחלשים
  glass: (full) => mat('glass' + !!full, () => full
    ? new THREE.MeshPhysicalMaterial({ color: C.glass, roughness: 0.12, metalness: 0, transmission: 0.92, ior: 1.47, thickness: 0.02, envMapIntensity: 1.1, side: THREE.DoubleSide })
    : new THREE.MeshPhysicalMaterial({ color: C.glass, roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.28, ior: 1.47, envMapIntensity: 1.3, depthWrite: false, side: THREE.DoubleSide })),
  // זכוכית חזית: משקפת את השמיים יותר מפנים, כמו זכוכית מבודדת אמיתית
  facadeGlass: () => mat('fglass', () => new THREE.MeshPhysicalMaterial({ color: '#9fb9c6', roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.55, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide })),
  screenOff: () => mat('scrOff', () => std({ color: '#1d252c', roughness: 0.25, metalness: 0.2 })),
  lightPanel: (k = 1) => mat('lp' + k, () => new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff4e2').multiplyScalar(k) })),
};
