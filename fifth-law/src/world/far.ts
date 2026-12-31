/** The three lands beyond Elyndor and Verdania: gold desert, white mountains, wide marsh. Pure and deterministic; also runs inside the terrain worker. */
import { clamp, fbm2, lerp, noise2, smooth } from '../core/math';
export type FarId = 'solmara' | 'frostveil' | 'nympha';
type P2 = [number, number]; type P3 = [number, number, number];
/** A place kept level: x, z, height, radius. */
type Site = readonly [number, number, number, number];
export interface FarLand { id: FarId; /** 1 sand, 2 snow, 3 marsh: also what the ground shader calls it */ k: 1 | 2 | 3; x: number; z: number; r: number; base: number; seed: number; sites: Record<string, Site>; /** x, z, height: the ground follows them */ roads: { w: number; p: P3[] }[]; /** still water: x, z, radius, level */ water: Site | null; /** the way from Elyndor: middle line, first and last height */ way: P2[]; y0: number; y1: number }
export const FAR: FarLand[] = [
  { id: 'solmara', k: 1, x: 130, z: -810, r: 292, base: 27, seed: 301,
    sites: { gate: [124, -540, 25, 11], town: [118, -634, 27, 30], oasis: [36, -716, 24, 24], ruin: [232, -742, 34, 30], sun: [122, -876, 40, 24], range: [30, -856, 28, 30], bones: [250, -900, 30, 22] },
    roads: [{ w: 2.4, p: [[124, -530, 25], [126, -560, 25], [120, -596, 26], [118, -622, 27]] }, { w: 1.9, p: [[106, -646, 27], [76, -676, 25.5], [50, -698, 24.4]] }, { w: 1.9, p: [[134, -648, 27], [176, -690, 30], [214, -724, 34]] }, { w: 1.9, p: [[118, -650, 27], [112, -716, 29], [124, -786, 34], [122, -854, 40]] }, { w: 1.6, p: [[34, -734, 24.4], [22, -790, 26], [28, -834, 28]] }, { w: 1.6, p: [[238, -764, 34], [256, -826, 31], [252, -880, 30]] }],
    water: [30, -722, 15, 23.1], way: [[109, -259], [138, -340], [142, -430], [126, -500], [124, -534]], y0: 11.1, y1: 25.2 },
  { id: 'frostveil', k: 2, x: -150, z: 880, r: 292, base: 62, seed: 401,
    sites: { gate: [-150, 610, 60, 11], town: [-156, 704, 63, 30], lake: [-250, 800, 59, 40], cave: [-44, 812, 72, 24], crown: [-150, 960, 92, 26], range: [-262, 924, 66, 30], pass: [-30, 930, 78, 22] },
    roads: [{ w: 2.4, p: [[-150, 600, 60], [-148, 634, 60.5], [-154, 668, 62], [-156, 692, 63]] }, { w: 1.9, p: [[-170, 716, 63], [-200, 744, 61], [-218, 768, 59.4]] }, { w: 1.9, p: [[-142, 716, 63], [-100, 758, 67], [-62, 796, 72]] }, { w: 1.9, p: [[-156, 720, 63], [-150, 790, 70], [-160, 860, 80], [-152, 936, 92]] }, { w: 1.6, p: [[-262, 838, 59.4], [-268, 870, 62], [-264, 898, 66]] }, { w: 1.6, p: [[-40, 834, 72], [-26, 880, 76], [-30, 910, 78]] }],
    water: null, way: [[-3.5, 262], [-6, 290], [-40, 330], [-98, 400], [-150, 500], [-152, 570], [-150, 604]], y0: 30.4, y1: 60.2 },
  { id: 'nympha', k: 3, x: -800, z: 190, r: 292, base: 19.6, seed: 501,
    sites: { gate: [-530, 130, 21, 11], town: [-622, 156, 20.4, 30], pads: [-716, 72, 17.2, 34], mother: [-826, 180, 22, 26], range: [-846, 300, 20, 30], mist: [-706, 298, 20, 24], deep: [-930, 130, 19.6, 24] },
    roads: [{ w: 2.4, p: [[-520, 126, 21], [-552, 138, 20.6], [-590, 150, 20.4], [-610, 154, 20.4]] }, { w: 1.9, p: [[-634, 144, 20.4], [-664, 118, 19.6], [-692, 96, 19.2]] }, { w: 1.9, p: [[-638, 160, 20.4], [-700, 172, 20], [-760, 172, 20.6], [-806, 178, 22]] }, { w: 1.9, p: [[-630, 172, 20.4], [-656, 220, 19.8], [-690, 276, 20]] }, { w: 1.6, p: [[-832, 200, 22], [-846, 240, 20.4], [-848, 276, 20]] }, { w: 1.6, p: [[-846, 174, 22], [-890, 154, 20], [-914, 138, 19.6]] }],
    water: [-800, 190, 300, 18.6], way: [[-296, -5], [-370, -18], [-440, 24], [-490, 92], [-524, 128]], y0: 20.3, y1: 21.2 }];
export const farOf = (id: string) => FAR.find(l => l.id === id)!;
/** Which far land a point belongs to, with a margin for the sky above its rim. */
export function farAt(x: number, z: number, m = 60): FarLand | null { if (z > -440 && z < 520 && x > -440) return null; for (const l of FAR) { const u = x - l.x, v = z - l.z, r = l.r + m; if (u * u + v * v < r * r) return l; } return null; }
export const farR = (l: FarLand, a: number) => l.r + 24 * noise2(Math.cos(a) * 1.7 + 7, Math.sin(a) * 1.7, l.seed) + 9 * noise2(Math.cos(a) * 6 + 3, Math.sin(a) * 6, l.seed + 1);
/** Nearest road: distance beyond its edge, and the height it keeps there. */
function road(l: FarLand, x: number, z: number): [number, number] { let b = 1e9, h = 0; for (const R of l.roads) for (let i = 0; i < R.p.length - 1; i++) { const a = R.p[i], c = R.p[i + 1]; if (x < Math.min(a[0], c[0]) - 26 || x > Math.max(a[0], c[0]) + 26 || z < Math.min(a[1], c[1]) - 26 || z > Math.max(a[1], c[1]) + 26) continue; const dx = c[0] - a[0], dz = c[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - R.w; if (d < b) { b = d; h = lerp(a[2], c[2], t); } } return [b, h]; }
const NEVER = -400;
export function farHeight(x: number, z: number): number {
  const l = farAt(x, z, 40); if (!l) return NEVER; const u = x - l.x, v = z - l.z, edge = farR(l, Math.atan2(v, u)) - Math.hypot(u, v); if (edge < -14) return NEVER; let h = l.base, s = l.seed;
  if (l.k === 1) { // long dunes that lean with the wind, and tables of red rock
    const w = Math.sin((u * .055 + v * .026) + 2.6 * noise2(x * .008, z * .008, s + 2)) * .5 + .5, m = noise2(x * .0105, z * .0105, s + 3); h += fbm2(x * .007, z * .007, 2, s + 4) * 12 + 5.5 * w ** 1.7 + .5 * noise2(x * .07, z * .07, s + 5) + 17 * smooth(.30, .37, m) + 10 * smooth(.48, .54, m);
  } else if (l.k === 2) { // ridges that climb to the far rim
    const f = 1 - Math.abs(noise2(x * .0095, z * .0095, s + 2)) * 1.5, q = 1 - Math.abs(noise2(x * .021, z * .021, s + 3)) * 1.4, far = smooth(-150, 150, v) * .75 + .25; h += fbm2(x * .009, z * .009, 3, s + 4) * 14 + far * (54 * clamp(f) ** 2.6 + 14 * clamp(q) ** 2 * clamp(f)) + v * .045;
  } else { h += fbm2(x * .012, z * .012, 3, s + 2) * 5.6 + fbm2(x * .045, z * .045, 2, s + 3) * 2.2 - .7; h = Math.max(h, 15.2); }
  for (const k in l.sites) { const q = l.sites[k], a = x - q[0], b = z - q[1], R = q[3] * (l.k === 3 ? 1.7 : 2.1); if (Math.abs(a) < R && Math.abs(b) < R) h = lerp(q[2], h, smooth(q[3], R, Math.hypot(a, b))); }
  const [d, y] = road(l, x, z); if (d < 24) h = lerp(y, h, smooth(1.4, l.k === 3 ? 9 : 22, d));
  if (l.k === 1 && l.water) { const q = Math.hypot(x - l.water[0], z - l.water[1]) + noise2(x * .12, z * .12, s + 6) * 2; h = lerp(l.water[3] - 2.4, h, smooth(3, 17, q)); }
  if (edge < 15) h = lerp(h - 46, h, smooth(-9, 7, edge + noise2(x * .09, z * .09, s + 7) * 3.2)); return h;
}
/** Paving, bare earth, tone and distance from the rim. In the marsh, earth means mud; in the desert, green round the water; in the snow, ice. */
export function farGround(x: number, z: number) {
  const l = farAt(x, z, 40); if (!l) return { path: 0, soil: 0, macro: .5, wet: 0, edge: -99 }; const [d] = road(l, x, z), T = l.sites.town, n = noise2(x * .25, z * .25, 20) * .5, path = Math.max(1 - smooth(-.9, .7, d + n), 1 - smooth(12, 14, Math.hypot(x - T[0], z - T[1]) + noise2(x * .3, z * .3, 22) * .8)); let soil = 0;
  if (l.k === 1) soil = 1 - smooth(15, 25, Math.hypot(x - l.water![0], z - l.water![1]) + noise2(x * .1, z * .1, 23) * 4); else if (l.k === 2) { const q = l.sites.lake; soil = 1 - smooth(q[3] - 9, q[3] - 5, Math.hypot(x - q[0], z - q[1]) + noise2(x * .12, z * .12, 23) * 3); } else soil = 1 - smooth(l.water![3] + .1, l.water![3] + .9, farHeight(x, z) + n * .5);
  return { path, soil, macro: clamp(.5 + fbm2(x * .018, z * .018, 3, l.seed + 8) * .95), wet: 0, edge: farR(l, Math.atan2(z - l.z, x - l.x)) - Math.hypot(x - l.x, z - l.z) };
}
/** Level of still water over a point, or -999. */
export const farWater = (x: number, z: number) => { const l = farAt(x, z, 20), w = l?.water; return w && Math.hypot(x - w[0], z - w[1]) < w[2] + 4 ? w[3] : -999; };
// ---------------------------------------------------------------- the ways over the abyss
export interface Knot { x: number; z: number; s: number; y: number; w: number }
export interface Span { id: string; P: Knot[]; len: number; box: [number, number, number, number]; at(x: number, z: number): { s: number; d: number; y: number; w: number } | null; point(s: number): { x: number; y: number; z: number; w: number; yaw: number; rise: number } }
/** One long bridge along a curve: half width 3, with a wide knot to rest on in the middle. */
export function makeSpan(id: string, way: P2[], y0: number, y1: number, arch = 7): Span {
  const Q: P2[] = []; for (let i = 0; i < way.length - 1; i++) { const a = way[Math.max(i - 1, 0)], b = way[i], c = way[i + 1], d = way[Math.min(i + 2, way.length - 1)]; for (let k = 0; k < 9; k++) { const t = k / 9; Q.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)) as P2); } } Q.push(way[way.length - 1]);
  const L = [0]; for (let i = 1; i < Q.length; i++) L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1])); const len = L[L.length - 1], P = Q.map(([x, z], i) => { const u = L[i] / len; return { x, z, s: L[i], y: lerp(y0, y1, smooth(0, 1, u)) + arch * Math.sin(Math.PI * u), w: 3 + 4.6 * Math.exp(-(((L[i] - len / 2) / 11) ** 2)) }; }), X = Q.map(q => q[0]), Z = Q.map(q => q[1]), box: Span['box'] = [Math.min(...X) - 14, Math.max(...X) + 14, Math.min(...Z) - 14, Math.max(...Z) + 14];
  return { id, P, len, box, at(x, z) { if (x < box[0] || x > box[1] || z < box[2] || z > box[3]) return null; let b = 1e9, o: { s: number; d: number; y: number; w: number } | null = null; for (let i = 0; i < P.length - 1; i++) { const a = P[i], c = P[i + 1], dx = c.x - a.x, dz = c.z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)), d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t); if (d < b) { b = d; o = { s: lerp(a.s, c.s, t), d, y: lerp(a.y, c.y, t), w: lerp(a.w, c.w, t) }; } } return b < 14 ? o : null; },
    point(s) { let i = 0; while (i < P.length - 2 && P[i + 1].s < s) i++; const a = P[i], c = P[i + 1], t = clamp((s - a.s) / (c.s - a.s)); return { x: lerp(a.x, c.x, t), y: lerp(a.y, c.y, t), z: lerp(a.z, c.z, t), w: lerp(a.w, c.w, t), yaw: Math.atan2(c.x - a.x, c.z - a.z), rise: Math.atan2(c.y - a.y, c.s - a.s) }; } };
}
export const SPANS: Span[] = FAR.map(l => makeSpan(l.id, l.way, l.y0, l.y1));
/** Roads on Elyndor that lead to the new ways. */
export const FAR_ROADS: { w: number; p: P2[] }[] = [
  { w: 1.9, p: [[60, 15], [74, 2], [88, -30], [95, -90], [100, -150], [105, -210], [109, -261]] },
  { w: 1.9, p: [[-14, 92], [-6, 100], [-1, 112], [-1, 150], [-3, 200], [-1, 236], [-3.5, 264]] },
  { w: 1.9, p: [[-150, -61], [-176, -44], [-206, -26], [-250, -12], [-298, -5]] }];
