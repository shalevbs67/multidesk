/** Elyndor: pure, deterministic world definition. Runs on the main thread and inside the terrain worker. */
import { clamp, fbm2, lerp, noise2, smooth } from '../core/math';
import { FAR, farAt, farGround, farHeight, FAR_ROADS, SPANS } from './far';
export type P2 = [number, number];
export const CHUNK = 64;
export const islandR = (a: number) => 292 + 34 * noise2(Math.cos(a) * 1.7 + 5, Math.sin(a) * 1.7, 3) + 11 * noise2(Math.cos(a) * 6, Math.sin(a) * 6 + 9, 4);
/** River control points: x, z, water level, half width. The jump from 47 to 7.4 is the great waterfall. */
export const RIVER_TOP: number[][] = [[70, 262, 52.5, 4], [62, 214, 51.5, 5], [46, 170, 50.6, 5.5], [40, 138, 50, 5.5], [38, 116, 49.6, 5.5], [38, 104, 49.4, 6.5]];
/** Middle of the lake; its floor drops there into a deep bowl. */
export const LAKE = [-20, -150] as const;
export const RIVER: number[][] = [[38, 92, 7.6, 13], [40, 74, 7.5, 9], [47, 48, 7.2, 6], [52, 18, 6.9, 5.2], [47, -14, 6.5, 5.5], [30, -46, 6.1, 6], [4, -78, 5.6, 6.5], [-14, -108, 5.1, 9], [-20, -150, 4.9, 42], [-14, -205, 4.8, 12], [-6, -250, 4.6, 8], [0, -292, 4.4, 8]];
export const FALL = { x: 38, z0: 110, z1: 101, top: 49.4, bottom: 7.6, w: 8.6 };
const spline = (P: number[][], n = 7) => { const o: number[][] = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(i - 1, 0)], b = P[i], c = P[i + 1], d = P[Math.min(i + 2, P.length - 1)]; for (let k = 0; k < n; k++) { const t = k / n; o.push(b.map((_, j) => j > 1 ? lerp(b[j], c[j], t * t * (3 - 2 * t)) : 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); } } o.push(P[P.length - 1]); return o; };
export const RIVER_S = spline(RIVER), RIVER_TS = spline(RIVER_TOP);
const segd = (x: number, z: number, L: number[][], only?: ArrayLike<number>) => { let bd = 1e9, bw = 0, bh = 0; for (let q = 0, n = only ? only.length : L.length - 1; q < n; q++) { const i = only ? only[q] : q, a = L[i], b = L[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t), w = a.length > 3 ? lerp(a[3], b[3], t) : a[2] ?? 0; if (d - w < bd - bw) { bd = d; bw = w; bh = a.length > 3 ? lerp(a[2], b[2], t) : 0; } } return [bd, bw, bh]; };
/** Which stretches of a stream can be the closest one anywhere in a square of ground. Asked for hundreds of thousands of times while grass grows, so each square is worked out once. */
const NEAR = 16, nearOf = (L: number[][]) => { const G = new Map<number, Uint8Array>(); return (x: number, z: number) => { const i = Math.floor(x / NEAR), j = Math.floor(z / NEAR), k = (i + 4096) * 8192 + j + 4096; let r = G.get(k); if (!r) { const cx = (i + .5) * NEAR, cz = (j + .5) * NEAR, f = L.slice(1).map((_, q) => { const [d, w] = segd(cx, cz, L, [q]); return d - w; }), m = Math.min(...f) + NEAR * 2.4; r = Uint8Array.from(f.flatMap((v, q) => (v <= m ? [q] : []))); if (G.size > 40000) G.clear(); G.set(k, r); } return r; }; };
const nearTop = nearOf(RIVER_TS), nearLow = nearOf(RIVER_S);
export const riverAt = (x: number, z: number) => (z > 104 ? segd(x, z, RIVER_TS, nearTop(x, z)) : segd(x, z, RIVER_S, nearLow(x, z)));
export const riverSlow = (x: number, z: number) => segd(x, z, z > 104 ? RIVER_TS : RIVER_S);
export const ROADS: { w: number; p: P2[] }[] = [
  { w: 2.6, p: [[0, 14], [0, 30], [0, 46], [0, 72], [-6, 80], [-14, 92]] }, // to the gate and the cliff
  { w: 2.2, p: [[-14, 0], [-34, -4], [-54, 0], [-74, -8], [-90, -5]] }, // home
  { w: 2.3, p: [[14, 4], [30, 11], [44, 15], [60, 15], [78, 22], [98, 30], [116, 34]] }, // bridge and the dragon perch
  { w: 2.0, p: [[-6, -14], [-16, -34], [-34, -52], [-52, -62]] }, // farm
  { w: 1.7, p: [[-34, -52], [-52, -92], [-60, -120], [-58, -140]] }, // lake shore
  { w: 1.8, p: [[-80, -8], [-97, -28], [-116, -42], [-128, -48]] }, // dragon meadow
];
/** Built after the forest was planted, so they never move a tree: the east road to the root bridge, the way to the race track, and the roads of Verdania. */
export const ROADS2: { w: number; p: P2[] }[] = [
  { w: 2.0, p: [[-126, -47], [-148, -60], [-172, -80], [-192, -108], [-210, -136], [-224, -157], [-232, -164]] },
  { w: 1.8, p: [[-79, -4], [-79.5, 8], [-83, 21], [-98, 27], [-120, 27], [-140, 27]] },
  { w: 2.3, p: [[-508, -368], [-524, -380], [-552, -398], [-586, -420], [-612, -441], [-628, -452]] }, { w: 2.2, p: [[-628, -452], [-650, -472], [-672, -492], [-690, -503]] },
  { w: 1.6, p: [[-690, -503], [-718, -484], [-752, -470], [-782, -458]] }, { w: 1.6, p: [[-628, -452], [-630, -490], [-622, -530], [-634, -570], [-640, -592]] }, { w: 1.6, p: [[-690, -503], [-690, -540], [-706, -580], [-728, -608], [-742, -622]] },
];
/** Verdania, the forest land: a second island in the same sky, joined to Elyndor by one living root. */
export const VERD = { x: -690, z: -500, tree: [-712, -520, 33, 24], town: [-628, -452, 25, 15], glade: [-792, -454, 27, 13], caps: [-642, -604, 26, 14], range: [-748, -640, 29, 26], nest: [-744, -500, 32, 11], gate: [-516, -374, 21, 9] } as const;
export const verdR = (a: number) => 226 + 24 * noise2(Math.cos(a) * 1.6 + 11, Math.sin(a) * 1.6, 71) + 9 * noise2(Math.cos(a) * 6 + 4, Math.sin(a) * 6, 72);
/** The root bridge: middle line, height and half width along the way. A knot in the middle is wide enough to rest on. */
const BR: number[][] = [[-222, -154], [-262, -196], [-318, -226], [-372, -250], [-424, -290], [-468, -336], [-516, -374]];
export const BRIDGE = (() => { const P = spline(BR, 9), n = P.length - 1, L = [0]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const all = L[n]; return P.map(([x, z], i) => { const u = L[i] / all; return { x, z, s: L[i], u, y: lerp(15.4, 21, smooth(0, 1, u)) + 8 * Math.sin(Math.PI * u), w: 2.9 + 4.6 * Math.exp(-(((L[i] - all / 2) / 11) ** 2)) }; }); })(), BRIDGE_LEN = BRIDGE[BRIDGE.length - 1].s;
/** Where a point lies along the bridge: distance walked, distance from the middle line, deck height and half width; null far away from it. */
export function bridgeAt(x: number, z: number) { if (x > -212 || x < -528 || z > -140 || z < -388) return null; let b = 1e9, o: { s: number; d: number; y: number; w: number; side: number } | null = null; for (let i = 0; i < BRIDGE.length - 1; i++) { const a = BRIDGE[i], c = BRIDGE[i + 1], dx = c.x - a.x, dz = c.z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz)), ex = x - a.x - dx * t, ez = z - a.z - dz * t, d = Math.hypot(ex, ez); if (d < b) { b = d; o = { s: lerp(a.s, c.s, t), d, y: lerp(a.y, c.y, t), w: lerp(a.w, c.w, t), side: Math.sign(ex * dz - ez * dx) || 1 }; } } return b < 14 ? o : null; }
/** Point and heading at a distance along the bridge. */
export const bridgePoint = (s: number) => { let i = 0; while (i < BRIDGE.length - 2 && BRIDGE[i + 1].s < s) i++; const a = BRIDGE[i], c = BRIDGE[i + 1], t = clamp((s - a.s) / (c.s - a.s)); return { x: lerp(a.x, c.x, t), y: lerp(a.y, c.y, t), z: lerp(a.z, c.z, t), w: lerp(a.w, c.w, t), yaw: Math.atan2(c.x - a.x, c.z - a.z), rise: Math.atan2(c.y - a.y, c.s - a.s) }; };
/** Ground that a save may put the founder back on: every land and the bridges between them. */
export const onLand = (p: { x: number; z: number }) => Math.hypot(p.x, p.z) < 270 || Math.hypot(p.x - VERD.x, p.z - VERD.z) < 196 || (bridgeAt(p.x, p.z)?.d ?? 99) < 2.6 || FAR.some(l => Math.hypot(p.x - l.x, p.z - l.z) < 236) || SPANS.some(b => (b.at(p.x, p.z)?.d ?? 99) < 2.6);
export const inVerdania = (x: number, z: number) => x < -400 && z < -200;
/** The race track: a level oval west of the hills, close to the founder's house. */
export const TRACK = { x: -190, z: 27, h: 14, a: 34, b: 17, w: 5.2 } as const;
/** Signed distance from the middle line of the track (a stadium: two straights and two half circles). */
export const trackAt = (x: number, z: number) => { const T = TRACK, L = T.a - T.b, qx = Math.max(Math.abs(x - T.x) - L, 0); return Math.hypot(qx, z - T.z) - T.b; };
export const PLAZA = 17;
export const SPOTS = { village: [0, 0, 10], home: [-97, -6, 14.5], perch: [122, 36, 21], farm: [-62, -66, 9.2], gate: [0, 60, 17], garden: [-38, 22, 10.2], stones: [78, -42, 9.4] } as const;
/** The beavers' hollow west of the meadow and the brook that runs from it into the lake. The hollow stays dry until a dam closes it. */
export const POND = { x: -133, z: -100, r: 13, bed: 6.75, full: 8.42, low: 7.25, dam: [-121.4, -104.2, 1.24] } as const;
export const BROOK: number[][] = [[-122, -104, 7.2, 1.3], [-108, -108, 6.95, 1.3], [-92, -105, 6.6, 1.4], [-76, -107, 6.2, 1.5], [-62, -105, 5.7, 1.6], [-50, -108, 5.2, 1.8], [-40, -114, 4.95, 2.2]];
const BROOK_S = spline(BROOK, 5);
export const brookAt = (x: number, z: number) => (x < -140 || x > -30 || z < -124 || z > -94 ? [1e9, 0, 0] : segd(x, z, BROOK_S)), brookLine = () => BROOK_S;
/** Off only while the forest is being planted: every tree beside the new water keeps the place it always had. */
export const shape = { carve: true };
// ---------------------------------------------------------------- ground the founder has prepared
/** A level piece of land, or a flight of terraces, in its own directions: u along the street, v towards the low side. lv: height of every step from the high side down; lane: v of the street on each step. */
export interface Land { x: number; z: number; ry: number; hu: number; hv: number; lv: number[]; lane: number[]; /** way to the nearest road */ road: P2[] }
export const LAND_EDGE = 7, LANE = 1.5, lands: Land[] = [];
/** Off while the ground as it was before is asked for. */
export const dug = { on: true };
export const reachOf = (l: Land) => Math.hypot(l.hu, l.hv) + LAND_EDGE;
const boxes = new WeakMap<Land, number[]>();
/** Everything a piece of land paints, its road included. */
const boxOf = (l: Land) => { let b = boxes.get(l); if (!b) { const R = reachOf(l); b = [l.x - R, l.x + R, l.z - R, l.z + R]; for (const [x, z] of l.road) { b[0] = Math.min(b[0], x - 5); b[1] = Math.max(b[1], x + 5); b[2] = Math.min(b[2], z - 5); b[3] = Math.max(b[3], z + 5); } boxes.set(l, b); } return b; };
/** World to the land's own directions. */
export const inLand = (l: { x: number; z: number; ry: number }, x: number, z: number): P2 => { const s = Math.sin(l.ry), c = Math.cos(l.ry), dx = x - l.x, dz = z - l.z; return [dx * c - dz * s, dx * s + dz * c]; };
export const outLand = (l: { x: number; z: number; ry: number }, u: number, v: number): P2 => { const s = Math.sin(l.ry), c = Math.cos(l.ry); return [l.x + u * c + v * s, l.z - u * s + v * c]; };
/** Height of the prepared ground at v; the steps meet in a short slope behind their wall. */
export const stepAt = (l: Land, v: number) => { const n = l.lv.length, d = 2 * l.hv / n, k = clamp((v + l.hv) / d, 0, n - 1e-6), i = Math.min(n - 1, Math.floor(k)), f = (k - i) * d; return i > 0 && f < 1.1 ? lerp(l.lv[i - 1], l.lv[i], smooth(-1.1, 1.1, f)) : i < n - 1 && f > d - 1.1 ? lerp(l.lv[i], l.lv[i + 1], smooth(-1.1, 1.1, f - d)) : l.lv[i]; };
const worked = (h: number, x: number, z: number) => { for (const l of lands) { const R = reachOf(l), dx = x - l.x, dz = z - l.z; if (dx > R || dx < -R || dz > R || dz < -R) continue; const [u, v] = inLand(l, x, z), d = Math.hypot(Math.max(Math.abs(u) - l.hu, 0), Math.max(Math.abs(v) - l.hv, 0)); if (d < LAND_EDGE) h = lerp(stepAt(l, clamp(v, -l.hv, l.hv)), h, smooth(0, LAND_EDGE, d)); } return h; };
const flat = (h: number, x: number, z: number, s: readonly number[], r0: number, r1: number) => lerp(s[2], h, smooth(r0, r1, Math.hypot(x - s[0], z - s[1])));
export const cliffLine = (x: number) => 104 + 9 * noise2(x * 0.021, 2.2, 7) + 4 * noise2(x * 0.07, 5, 8) - smooth(90, 220, Math.abs(x)) * 26;
/** The academy terrace: a level court 7 m above the plaza, cut off by a retaining wall on the town side. */
export const TERRACE = { x0: -34, x1: 25, z: 43.6, h: 17 } as const;
const terrace = (h: number, x: number, z: number) => { const T = TERRACE, side = 1 - smooth(0, 13, Math.max(T.x0 - x, x - T.x1)), back = 1 - smooth(74, 92, z), front = smooth(T.z - 0.9 - 9 * (1 - side), T.z + 0.9, z); return lerp(h, T.h, side * back * front); };
function verdHeight(x: number, z: number) {
  const u = x - VERD.x, v = z - VERD.z, r = Math.hypot(u, v); if (r > 290) return -400; const edge = verdR(Math.atan2(v, u)) - r; if (edge < -14) return -400;
  let h = 24 + fbm2(x * .0085, z * .0085, 3, 73) * 17 + fbm2(x * .036, z * .036, 3, 74) * 2 + 9 * (1 - smooth(18, 130, Math.hypot(x - VERD.tree[0], z - VERD.tree[1])));
  for (const k of ['town', 'glade', 'caps', 'range', 'nest', 'gate', 'tree'] as const) { const s = VERD[k]; if (Math.abs(x - s[0]) < s[3] * 2.4 && Math.abs(z - s[1]) < s[3] * 2.4) h = flat(h, x, z, s, s[3], s[3] * 2.3); }
  if (edge < 15) h = lerp(h - 46, h, smooth(-9, 7, edge + noise2(x * .09, z * .09, 75) * 3.2));
  return h;
}
export function heightAt(x: number, z: number): number {
  if (farAt(x, z, 40)) return farHeight(x, z); if (x < -420) return verdHeight(x, z);
  const r = Math.hypot(x, z), edge = islandR(Math.atan2(z, x)) - r;
  if (edge < -24) return -400;
  let h = 10.5 + fbm2(x * 0.0075, z * 0.0075, 3, 1) * 13 + fbm2(x * 0.035, z * 0.035, 3, 2) * 1.8;
  h += smooth(150, 250, Math.abs(x)) * 12 * smooth(-160, 40, z);
  h = flat(h, x, z, SPOTS.village, 36, 66); h = flat(h, x, z, SPOTS.home, 17, 34); h = flat(h, x, z, SPOTS.farm, 18, 32); h = flat(h, x, z, SPOTS.garden, 9, 18); h = flat(h, x, z, SPOTS.stones, 12, 26); h = terrace(h, x, z);
  { const d = Math.hypot(x - 122, z - 36), k = 1 - smooth(13, 27, d + noise2(x * 0.15, z * 0.15, 5) * 3), ramp = 1 - smooth(4, 9, Math.abs((z - 28) - (x - 98) * 0.25)); h = lerp(h, 21 + noise2(x * 0.2, z * 0.2, 6) * 0.25, Math.max(k, ramp * smooth(84, 112, x) * (1 - smooth(118, 126, x)))); }
  const cl = cliffLine(x), up = smooth(0, 13, z - cl); // the northern plateau
  if (up > 0) { const hi = 52 + fbm2(x * 0.011, z * 0.011, 4, 9) * 15 + smooth(175, 285, z) * 26 * (0.6 + 0.6 * noise2(x * 0.02, 4, 10)) + smooth(110, 230, Math.abs(x)) * 14; const pass = Math.exp(-(((x + 1) / 25) ** 2)); /* a low pass behind the gate keeps the sky castle in view from the plaza */ h = lerp(h, lerp(hi, 25 + 0.02 * (z - 104) + 3 * noise2(x * 0.05, z * 0.05, 14), pass), Math.pow(up, 0.8)); }
  const top = z > 104, [d, w, lvl] = riverAt(x, z);
  if (d < w + 16 && (!top || z > cl - 4 || Math.abs(x - 38) < 12)) {
    const bank = Math.max(h, lvl + 0.55), depth = 1.3 + Math.min(w, 20) * 0.07 + (w > 20 ? 2.2 * (1 - smooth(0, w, d)) + 5.5 * (1 - smooth(8, 30, Math.hypot(x - LAKE[0], z - LAKE[1]))) : 0), k = smooth(w * 0.5, w + (up > 0.2 ? 3 : 7), d);
    h = lerp(lvl - depth, d > w ? bank : Math.min(bank, lvl + 0.9), k);
  }
  if (shape.carve && x < -130 && x > -275 && z < 90 && z > -190) { if (z > -40) { const d = trackAt(x, z); h = lerp(TRACK.h, h, smooth(TRACK.w + 4.5, TRACK.w + 24, d)); } else if (z < -130) h = flat(h, x, z, [-222, -154, 15.35], 6, 20); }
  if (shape.carve && x < -28 && x > -152 && z < -82 && z > -126) { // hollow and brook
    const r1 = Math.hypot(x - POND.x, z - POND.z) + noise2(x * .16, z * .16, 61) * 1.5; if (r1 < POND.r + 4) { const rim = Math.max(h, POND.full + .28), bowl = POND.bed + 1.95 * smooth(3, POND.r - 1.2, r1); h = r1 < POND.r - 1.2 ? Math.min(rim, bowl) : lerp(Math.min(rim, bowl), r1 < POND.r + 1.5 ? rim : lerp(rim, h, smooth(POND.r + 1.5, POND.r + 4, r1)), smooth(POND.r - 1.2, POND.r + .6, r1)); }
    const [bd, bw, bl] = brookAt(x, z); if (bd < bw + 4.5) h = Math.min(h, lerp(bl - .5 * (1 - smooth(0, bw, bd)), Math.max(h, bl), smooth(bw * .7, bw + 4.5, bd)));
  }
  if (lands.length && dug.on && shape.carve) h = worked(h, x, z);
  if (edge < 15) h = lerp(h - 46, h, smooth(-9, 7, edge + noise2(x * 0.09, z * 0.09, 12) * 3.2)) - (1 - smooth(-24, -9, edge)) * 60; // rim breaks off into the clouds
  return h;
}
export interface Ground { path: number; soil: number; macro: number; wet: number; edge: number }
const roads = (L: { w: number; p: P2[] }[], x: number, z: number, path: number) => { for (const R of L) { const P = R.p; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; if (x < Math.min(a[0], b[0]) - 5 || x > Math.max(a[0], b[0]) + 5 || z < Math.min(a[1], b[1]) - 5 || z > Math.max(a[1], b[1]) + 5) continue; const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) + noise2(x * .25, z * .25, 20) * .5; path = Math.max(path, 1 - smooth(R.w - .9, R.w + .7, d)); } } return path; };
export function groundAtXZ(x: number, z: number): Ground {
  if (farAt(x, z, 40)) return farGround(x, z);
  if (x < -420) { const u = x - VERD.x, v = z - VERD.z, T = VERD.town, G2 = VERD.glade, path = roads(ROADS2, x, z, 1 - smooth(11, 13, Math.hypot(x - T[0], z - T[1]) + noise2(x * .3, z * .3, 22) * .8)), soil = Math.max(.7 * (1 - smooth(9, 20, Math.hypot(x - VERD.tree[0], z - VERD.tree[1]))), .6 * (1 - smooth(6, 9, Math.hypot(x - G2[0], z - G2[1])))); return { path, soil, macro: clamp(.30 + fbm2(x * .02, z * .02, 3, 76) * .9), wet: 0, edge: verdR(Math.atan2(v, u)) - Math.hypot(u, v) }; }
  const r = Math.hypot(x, z); let sand = 0, path = 1 - smooth(PLAZA - 1.5, PLAZA + 1.2, r);
  if (shape.carve) path = roads(FAR_ROADS, x, z, path);
  if (shape.carve && x < -70) { path = roads(ROADS2, x, z, path); if (z > -40) { const d = Math.abs(trackAt(x, z)); if (d < TRACK.w + 2) { sand = 1 - smooth(TRACK.w - .5, TRACK.w + .7, d + noise2(x * .3, z * .3, 23) * .35); path *= 1 - sand; } } }
  for (const R of ROADS) { const L = R.p; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) + noise2(x * 0.25, z * 0.25, 20) * 0.5; path = Math.max(path, 1 - smooth(R.w - 0.9, R.w + 0.7, d)); } }
  path = Math.max(path, (1 - smooth(13, 15, Math.hypot(x, (z - 52) * 1.5) + noise2(x * .3, z * .3, 22) * .6)) * smooth(43, 44, z)); // the academy court
  if (lands.length && dug.on && shape.carve) for (const l of lands) { const B = boxOf(l); if (x < B[0] || x > B[1] || z < B[2] || z > B[3]) continue; const [u, v] = inLand(l, x, z); if (Math.abs(u) < l.hu + 1.6) for (const q of l.lane) path = Math.max(path, (1 - smooth(LANE - .7, LANE + .9, Math.abs(v - q) + noise2(x * .3, z * .3, 24) * .35)) * (1 - smooth(l.hu - .4, l.hu + 1.4, Math.abs(u)))); if (l.road.length > 1) path = roads([{ w: 1.6, p: l.road }], x, z, path); }
  const [d, w] = riverAt(x, z), wet = 1 - smooth(w - 1, w + 1.8, d);
  let soil = Math.max(wet, 0.72 * (1 - smooth(9.5, 11.5, Math.max(Math.abs(x + 62), Math.abs(z + 70) * 1.15)))); soil = Math.max(soil, 0.75 * (1 - smooth(5.5, 7.5, Math.hypot(x + 38, z - 22))), sand * .85);
  if (shape.carve && x < -28 && x > -152 && z < -82 && z > -126) { const [bd, bw] = brookAt(x, z); soil = Math.max(soil, .85 * (1 - smooth(bw, bw + 1.5, bd)), .8 * (1 - smooth(POND.r - 2.4, POND.r - .6, Math.hypot(x - POND.x, z - POND.z)))); }
  return { path, soil, macro: clamp(0.5 + fbm2(x * 0.018, z * 0.018, 3, 21) * 0.95), wet, edge: islandR(Math.atan2(z, x)) - r };
}
/** Grass colour used by both terrain shader (same constants) and blades, so roots melt into the ground. */
export const grassTint = (b: number): [number, number, number] => { const k = 0.8 + 0.25 * b; return [0.118 * (0.8 + 0.55 * b) * k, 0.298 * k, 0.072 * (0.95 - 0.3 * b) * k]; };
export interface Isle { x: number; y: number; z: number; r: number; depth: number; kind: 'castle' | 'temple' | 'wild'; seed: number; fall?: number; land: boolean }
export const ISLES: Isle[] = [
  { x: 6, y: 152, z: 455, r: 92, depth: 1.05, kind: 'castle', seed: 1, fall: 3, land: true },
  { x: -150, y: 74, z: -95, r: 30, depth: 1.15, kind: 'temple', seed: 2, fall: 1, land: true },
  { x: 215, y: 92, z: 235, r: 24, depth: 1.5, kind: 'wild', seed: 3, fall: 1, land: true }, { x: -240, y: 120, z: 300, r: 32, depth: 1.35, kind: 'wild', seed: 4, fall: 2, land: true },
  { x: -350, y: 58, z: 60, r: 38, depth: 1.25, kind: 'wild', seed: 5, fall: 1, land: true }, { x: 390, y: 70, z: -30, r: 44, depth: 1.2, kind: 'wild', seed: 6, fall: 2, land: true },
  { x: 150, y: 128, z: 330, r: 15, depth: 1.8, kind: 'wild', seed: 7, land: true }, { x: -95, y: 104, z: 300, r: 12, depth: 1.9, kind: 'wild', seed: 8, land: true }, { x: 330, y: 150, z: 420, r: 40, depth: 1.3, kind: 'wild', seed: 9, fall: 1, land: true }, { x: -420, y: 150, z: 520, r: 60, depth: 1.1, kind: 'wild', seed: 10, fall: 2, land: true },
  { x: 60, y: 60, z: -380, r: 26, depth: 1.5, kind: 'wild', seed: 11, land: true }, { x: -260, y: 40, z: -330, r: 46, depth: 1.2, kind: 'wild', seed: 12, fall: 1, land: true },
];
/** Aetheria, the sky region: far enough east that nothing of Elyndor is drawn from it. The first four matter to the story. */
export const AETHER: Isle[] = [
  { x: 3000, y: 60, z: 0, r: 58, depth: 1.0, kind: 'castle', seed: 21, fall: 2, land: true }, { x: 2880, y: 72, z: 60, r: 24, depth: 1.3, kind: 'temple', seed: 22, fall: 1, land: true }, { x: 3040, y: 96, z: 150, r: 26, depth: 1.3, kind: 'temple', seed: 23, fall: 1, land: true }, { x: 3150, y: 84, z: -40, r: 24, depth: 1.3, kind: 'temple', seed: 24, fall: 1, land: true }, { x: 2950, y: 120, z: -170, r: 36, depth: 1.2, kind: 'castle', seed: 25, fall: 2, land: true },
  { x: 2800, y: 50, z: -80, r: 18, depth: 1.6, kind: 'wild', seed: 26, land: true }, { x: 3100, y: 130, z: 90, r: 12, depth: 1.9, kind: 'wild', seed: 27, land: true }, { x: 2900, y: 110, z: 170, r: 16, depth: 1.6, kind: 'wild', seed: 28, land: true }, { x: 3220, y: 60, z: 80, r: 30, depth: 1.3, kind: 'wild', seed: 29, fall: 1, land: true }, { x: 2840, y: 140, z: -30, r: 10, depth: 2.0, kind: 'wild', seed: 30, land: true }, { x: 3060, y: 40, z: -140, r: 20, depth: 1.5, kind: 'wild', seed: 31, fall: 1, land: true }, { x: 2720, y: 90, z: 200, r: 44, depth: 1.3, kind: 'wild', seed: 32, fall: 2, land: true }, { x: 3340, y: 120, z: -180, r: 52, depth: 1.2, kind: 'wild', seed: 33, fall: 2, land: true }];
export const ALL_ISLES = [...ISLES, ...AETHER];
/** Which of the two built regions a point belongs to, and the middle of its flying space. */
export const realmAt = (x: number) => (x > 1500 ? 'aetheria' : 'elyndor') as 'aetheria' | 'elyndor', REALM = { elyndor: { x: -270, z: 40, r: 1290 }, aetheria: { x: 3000, z: 0, r: 420 } };
/** Local height above an isle's reference plane. */
export const isleHeight = (I: Isle, x: number, z: number) => { const d = Math.hypot(x - I.x, z - I.z) / I.r; if (d > 1) return -1e4; const flatR = I.kind === 'castle' ? 0.62 : I.kind === 'temple' ? 0.5 : 0.15, e = smooth(flatR, 1, d), n = fbm2((x + I.seed * 90) * 3.2 / I.r, z * 3.2 / I.r, 3, I.seed); return I.y + n * I.r * 0.14 * smooth(flatR * 0.7, flatR * 1.3, d) - e * e * I.r * 0.10; };
/** Thin veil falls along the northern cliff. They turn to mist above the ground, so they need no pool. */
export const VEILS = ([[-104, 2.1], [-58, 2.9], [-22, 1.7], [84, 2.6], [126, 1.9]] as const).map(([x, w]) => { let z = cliffLine(x) - 12, base = z; while (z < 190 && heightAt(x, z) < 17) z += 0.5; base = z; while (z < 190 && heightAt(x, z + 1) > heightAt(x, z) + 0.45) z += 0.5; return { x, w, base, z: z + 0.5, top: heightAt(x, z) + 0.3 }; });
/** The middle line of the race track by distance: starts in the middle of the south straight and runs east (towards -x), the long way round. */
export const LAP = 4 * (TRACK.a - TRACK.b) + 2 * Math.PI * TRACK.b;
export function trackPoint(s: number, off = 0): { x: number; z: number; yaw: number } { const T = TRACK, L = T.a - T.b, C = Math.PI * T.b, r = T.b + off; s = ((s % LAP) + LAP) % LAP; if (s < L) return { x: T.x - s, z: T.z - r, yaw: -Math.PI / 2 }; s -= L; if (s < C) { const a = s / T.b; return { x: T.x - L - Math.sin(a) * r, z: T.z - Math.cos(a) * r, yaw: -Math.PI / 2 + a }; } s -= C; if (s < 2 * L) return { x: T.x - L + s, z: T.z + r, yaw: Math.PI / 2 }; s -= 2 * L; if (s < C) { const a = s / T.b; return { x: T.x + L + Math.sin(a) * r, z: T.z + Math.cos(a) * r, yaw: Math.PI / 2 + a }; } s -= C; return { x: T.x + L - s, z: T.z - r, yaw: -Math.PI / 2 }; }
/** Distance along the middle line for any point near it. */
export function trackDist(x: number, z: number) { const T = TRACK, L = T.a - T.b, C = Math.PI * T.b, u = x - T.x, v = z - T.z; if (u < -L) return L + T.b * (Math.PI - Math.abs(Math.atan2(-(u + L), v)) * 1); if (u > L) return 3 * L + C + T.b * Math.abs(Math.atan2(u - L, v)); return v < 0 ? (u <= 0 ? -u : LAP - u) : L + C + u + L; }
/** Middle of the land a point belongs to, for maps and for the view from above. */
export const mapMid = (x: number, z: number): { x: number; z: number } => farAt(x, z, 60) ?? (inVerdania(x, z) ? VERD : { x: 0, z: 0 });
