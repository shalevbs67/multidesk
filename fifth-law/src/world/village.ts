import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Collision } from './collision';
import { type Pack, type Put } from './instances';
import { heightAt, ISLES, isleHeight, SPOTS, TERRACE } from './layout';
import { clear } from './vegetation';
import { clamp, V3 } from '../core/math';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
export interface Placed { lamps: Vector3[]; braziers: Vector3[]; chimneys: Vector3[]; sails: Mesh; screw: Mesh[]; airship: Mesh; bed: { x: number; y: number; z: number } }
/** Planters filled with shrubs by the vegetation pass, and wall-fountain positions used by the water. */
export const PLANTERS: [number, number][] = []; export const POOLS = [-19, 13.7] as const;
const lampAt = (L: Vector3[], p: Vector3 | null) => { if (p) L.push(p); };
const face = (x: number, z: number, tx = 0, tz = 0) => Math.atan2(tx - x, tz - z);
/** Ground plans of the houses, for the living map. */
export const footprints: { x: number; z: number; ry: number; w: number; d: number; k: string }[] = [];
/** Places the settlement, the founder's home, the farm and the landmarks, with matching colliders. */
/** The hanging banners of the first town; they look to the middle of the square. */
export const BANNERS = [[5.2, 16.4], [-5.2, 16.4], [7.2, 27.4], [-7.2, 27.4], [17.4, 7.2], [-17.2, 7.4], [-96 + 4, 7], [110, 26]] as const;
export function buildSettlement(v: Pack, w: Pack, l: Pack, home: Pack, mat: StandardMaterial, wave: StandardMaterial, col: Collision): Placed {
  const P: Record<string, Put[]> = {}, put = (k: string, x: number, z: number, ry = 0, s = 1, y = heightAt(x, z)) => { (P[k] ??= []).push({ x, y, z, ry, s }); return y; };
  const lamps: Vector3[] = [], braziers: Vector3[] = [], chimneys: Vector3[] = [], keep = (x: number, z: number, r: number) => clear.push({ x, z, r });
  const local = (x: number, z: number, a: number, lx: number, lz: number): [number, number] => [x + lx * Math.cos(a) + lz * Math.sin(a), z - lx * Math.sin(a) + lz * Math.cos(a)];
  put('fountain', 0, 0, 0, 1); col.circle(0, 0, 3.8, 0, 16); keep(0, 0, 18);
  col.platform({ x: 0, z: 0, r: 5.4, h: (x, z) => { const d = Math.hypot(x, z); return d < 4.5 ? 10.4 : d < 5.1 ? 10.16 : null; } });
  const big: Record<string, Put[]> = {}, town = (k: string, x: number, z: number, a = face(x, z), y = heightAt(x, z)) => { (big[k] ??= []).push({ x, y, z, ry: a }); return y; };
  // [archetype, x, z, half width, half depth, height, chimney local x, z, y]
  const H: [string, number, number, number, number, number, number, number, number][] = [
    ['market', -25, 9.5, 4.2, 3.0, 10, -3.1, -1.2, 10.7], ['tailor', 25.5, 10.5, 3.5, 2.9, 10, -2.2, -1.2, 10.1], ['lodge', -24, -10.5, 3.3, 3.0, 13, 1.7, -1.4, 13.2], ['workshop', 25, -11, 3.4, 3.2, 9, 2.6, -1.6, 10.4],
    ['residence', -17.5, 27.5, 3.1, 3.2, 10, 1.5, -1.7, 10.6], ['library', 19, 28, 3.2, 3.2, 12, 0, 0, 0], ['cottage', 13.5, -28, 2.5, 2.7, 7, -1.2, -1.6, 8.6], ['residence', -11, -30, 3.1, 3.2, 10, 1.5, -1.7, 10.6], ['cottage', -35, 22, 2.5, 2.7, 7, -1.2, -1.6, 8.6], ['cottage', 36, -1, 2.5, 2.7, 7, -1.2, -1.6, 8.6]];
  for (const [k, x, z, hx, hz, h, lx, lz, ly] of H) { const a = face(x, z), y = town(k, x, z, a); footprints.push({ x, z, ry: a, w: hx, d: hz, k }); col.box(x, z, hx, hz, a, y - 2, y + h); keep(x, z, Math.max(hx, hz) + 1.7); if (k === 'library') { const [ax, az] = local(x, z, a, -3.4, -0.4); col.box(ax, az, 2, 2.1, a, y - 2, y + 6); keep(ax, az, 3.4); } if (ly) { const [cx, cz] = local(x, z, a, lx, lz); chimneys.push(V3(cx, y + ly, cz)); } }
  // the academy court: grand stair, retaining arcade with wall fountains, and the hall whose arch frames the portal
  { const T = TERRACE, y = T.h, z0 = 29.4, z1 = 43.6; town('stairs', 0, (z0 + z1) / 2, Math.PI, 10); col.platform({ x: 0, z: (z0 + z1) / 2, r: 8.2, h: (x, z) => Math.abs(x) < 5.05 && z > z0 && z < z1 + 1.2 ? 10 + 7 * clamp((z - z0) / (z1 - z0)) + 0.02 : null });
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const z = z0 + (i + 0.5) * (z1 - z0) / 7; col.box(s * 5.45, z, 0.45, 1.05, 0, 8, 11.9 + i); lampAt(lamps, i % 2 ? null : V3(s * 5.45, 10 + (i + 1) + 0.75 + 1.4, z - 0.4)); }
    for (let i = 0; i < 6; i++) town('arcade', -8.5 - i * 5.2, z1 - 0.6, Math.PI, 9.95); for (let i = 0; i < 4; i++) town('arcade', 8.5 + i * 5.2, z1 - 0.6, Math.PI, 9.95);
    col.box(-21.6, z1 - 0.4, 15.7, 0.75, 0, 8, 18.2); col.box(16.4, z1 - 0.4, 10.5, 0.75, 0, 8, 18.2); keep(0, 36.5, 8.5); keep(0, 44, 6.5);
    for (const x of POOLS) { town('pool', x, z1 - 1.2, Math.PI, 10); col.circle(x, z1 - 1.4, 2.6, 8, 11); keep(x, z1 - 2, 3.2); }
    const az = 61.2; town('academy', 0, az, Math.PI, y); for (const s of [-1, 1]) { col.box(s * 3.25, az + 4.2, 1.05, 5.2, 0, y - 2, y + 11); col.box(s * 9, az + 4.4, 4.95, 3.5, 0, y - 2, y + 9); col.circle(s * 15.4, az + 3.4, 2.8, y - 2, y + 14); keep(s * 9, az + 4.4, 7); keep(s * 15.4, az + 3.4, 3.8); keep(s * 3.3, az - 1, 1.6); } keep(0, az + 4, 5.5);
    for (const [x, z] of [[-9, 51.5], [9, 51.5], [-19.5, 52], [19, 53]] as const) { const py = town('planter', x, z); col.circle(x, z, 1.65, py - 1, py + 1); keep(x, z, 1.5); PLANTERS.push([x, z]); } for (const [x, z] of [[-14.2, 50.5], [14.2, 50.5]] as const) { const py = town('statue', x, z); col.circle(x, z, 1, py - 1, py + 4); keep(x, z, 1.4); } }
  for (const [x, z] of [[-15.6, 14.4], [15.8, 14.6], [-14.6, -15.6], [14.8, -15.8]] as const) { const py = town('planter', x, z); col.circle(x, z, 1.65, py - 1, py + 1); keep(x, z, 1.2); PLANTERS.push([x, z]); }
  for (const [k, x, z] of [['stall_a', -12.4, -8.8], ['stall_b', 13.6, 5.4], ['stall_c', 12.4, -9.6], ['stall_a', -14.2, 3.4], ['stall_a', 10.4, 12.2], ['stall_b', -10.4, 12.4]] as const) { const a = face(x, z), y = put(k, x, z, a); col.box(x, z, 2.1, 1, a, y - 1, y + 3); keep(x, z, 3); }
  for (const [x, z] of [[8.5, 14.8], [-8.5, 14.8], [16.8, 0.5], [-17, -2.6], [8.8, -14.4], [-8.4, -16.4], [4.6, 48], [-4.6, 48], [32, 8.5], [-38, -7.5], [-60, 4.5], [-83, -9.6], [-22, -37], [82, 19.5]] as const) { const a = Math.hypot(x, z) < 18 ? face(x, z) : face(x, z, x * 0.8 + (x > 0 ? 4 : -4), z), y = put('lamp', x, z, a); col.circle(x, z, 0.28, y - 1, y + 3); lamps.push(V3(x + Math.sin(a) * 0.55, y + 2.7, z + Math.cos(a) * 0.55)); }
  for (const [x, z] of BANNERS) { const y = put('banner', x, z, face(x, z)); col.circle(x, z, 0.25, y - 1, y + 5); }
  for (const [x, z] of [[8, 19.5], [-9, 19], [18, -4.6], [-18.6, -1]] as const) { const y = put('brazier', x, z); col.circle(x, z, 0.75, y - 1, y + 1.4); braziers.push(V3(x, y + 1.42, z)); keep(x, z, 1.2); }
  for (const [x, z, a] of [[6.6, -3.6, 0], [-6.4, 4.2, 0], [-4, -6.8, 0]] as const) { const f = face(x, z, x * 2, z * 2) + a, y = put('bench', x, z, f); col.box(x, z, 1, 0.35, f, y - 1, y + 0.7); }
  for (const [x, z, a] of [[-9.6, -11.8, .4], [16.6, 3.4, 1.1], [-17.0, 0.4, 2], [18, -13.4, .7], [-66, -57, .2]] as const) { const y = put('crate', x, z, a); col.circle(x, z, 0.75, y - 1, y + 1); }
  for (const [x, z] of [[13.6, -12.6], [-16.4, 5.6], [-16.9, 6.4], [7.6, 13.6], [-65, -58.6]] as const) { const y = put('barrel', x, z); col.circle(x, z, 0.36, y - 1, y + 0.9); }
  { const y = put('well', -27, 1.5, 1.2); col.circle(-27, 1.5, 1.15, y - 1, y + 3); keep(-27, 1.5, 1.8); }
  // bridge deck follows the river bend
  { const x = 51.9, z = 15, a = Math.PI / 2, y = 9.15, L = 17, s = L / 13; put('bridge', x, z, a, s, y - 1.0); col.platform({ x, z, r: 11, h: (px, pz) => { const u = (px - x) / (L / 2), w = Math.abs(pz - z); return Math.abs(u) < 1.02 && w < 2.35 ? y - 1 + 1.55 * s * (1 - u * u) + 0.03 : null; } }); for (const q of [-1, 1]) col.box(x, z + q * 2.35, L / 2, 0.14, 0, 6, 12.6); keep(x, z, 7); }
  // founder's home
  const hx = SPOTS.home[0], hz = SPOTS.home[1], ha = 1.25, hy = heightAt(hx, hz), H2 = (lx: number, lz: number) => local(hx, hz, ha, lx, lz); home.stamp('home', wave, [{ x: hx, y: hy, z: hz, ry: ha }]);
  { const b = (lx: number, lz: number, w: number, d: number, t: number, from = -2) => { const [x, z] = H2(lx, lz); col.box(x, z, w, d, ha, hy + from, hy + t); }; b(0, 0, 5.75, 6.05, 11.5); b(0, 7.7, 4.75, 1.95, 4.3, 3.5); b(7.35, 1.7, 1.75, 3.25, 4.4); b(-6.95, -2.6, 1.4, 2.8, 3.7); for (const [lx, lz, r, h] of [[-6.6, 3.6, 2.4, 18]]) { const [tx, tz] = H2(lx, lz); col.circle(tx, tz, r, hy - 2, hy + h); keep(tx, tz, r + .7); }
    for (const s of [-4.1, -1.7, 1.7, 4.1]) { const [x, z] = H2(s, 8.9); col.circle(x, z, 0.36, hy - 1, hy + 3.6); } for (const s of [-2.9, 2.9]) { const [x, z] = H2(s, 8.5); lamps.push(V3(x, hy + 2.7, z)); } for (const lz of [-3.6, 0, 3.6]) for (const lx of [-3, 3]) { const [x, z] = H2(lx, lz); keep(x, z, 5.2); }
    const [fx, fz] = H2(0, 8.4); keep(fx, fz, 5); keep(...H2(0, 11.6), 3); keep(...H2(5.2, 10.8), 2.6); col.platform({ x: fx, z: fz, r: 6, h: (x, z, top) => { const dx = x - fx, dz = z - fz, lx = dx * Math.cos(ha) - dz * Math.sin(ha), lz = dx * Math.sin(ha) + dz * Math.cos(ha); if (Math.abs(lx) < 4.7 && Math.abs(lz + .7) < 1.95 && top > hy + 3.8) return hy + 3.89; return Math.abs(lx) < 4.5 && lz > -2.6 && lz < 1.1 ? hy + 0.25 : Math.abs(lx) < 2.2 && lz >= 1.1 && lz < 1.6 ? hy + .1 : null; } }); for (const [lx, lz, y] of [[2.8, -3.2, 12.4], [-2.9, -1.6, 12.4]]) { const [cx, cz] = H2(lx, lz); chimneys.push(V3(cx, hy + y, cz)); } }
  // farm and windmill
  const wx = -78, wz = -64, wy = put('windmill', wx, wz, 1.2); col.circle(wx, wz, 2.75, wy - 1, wy + 12); keep(wx, wz, 3.4);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const x = -69.4 + j * 4.7, z = -77 + i * 3.4; put(i % 2 ? 'crop_b' : 'crop_a', x, z, 0, 1, heightAt(x, z) + 0.02); }
  for (let i = 0; i < 9; i++) { for (const z of [-80.6, -60]) { const x = -73 + i * 2.7; if (z === -60 && (i === 4 || i === 5)) continue; const y = put('fence', x, z); col.box(x, z, 1.35, 0.1, 0, y - 1, y + 1.1); } if (i < 8) for (const x of [-74.4, -50.1]) { const z = -79.2 + i * 2.6, y = put('fence', x, z, Math.PI / 2); col.box(x, z, 0.1, 1.35, 0, y - 1, y + 1.1); } }
  for (const [k, L] of Object.entries(big)) w.stamp(k, wave, L, { cell: 60 });
  for (const [k, L] of Object.entries(P)) v.stamp(k, k === 'banner' || k === 'gate' || k.startsWith('stall') || k.startsWith('crop') ? wave : mat, L, { cell: 90, cast: !k.startsWith('crop') });
  // landmarks on the isles
  const C = ISLES[0], T = ISLES[1]; l.stamp('castle', wave, [{ x: C.x, y: C.y - 0.3, z: C.z, ry: Math.PI }]); l.stamp('temple', mat, [{ x: T.x, y: isleHeight(T, T.x, T.z) + 0.1, z: T.z }]);
  col.circle(C.x, C.z, 33, C.y - 4, C.y + 60); col.platform({ x: T.x, z: T.z, r: 11, h: (x, z) => { const d = Math.hypot(x - T.x, z - T.z), y = T.y + 0.1; return d < 1.45 ? y + 1.82 : d < 8.2 ? y + 0.72 : d < 9.1 ? y + 0.32 : d < 10 ? y - 0.08 : null; } });
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.39; col.circle(T.x + Math.sin(a) * 6.7, T.z + Math.cos(a) * 6.7, 0.62, T.y - 2, T.y + 8); }
  const sails = v.clone('sails', mat); sails.position.set(wx + Math.sin(1.2) * 2.8, wy + 8, wz + Math.cos(1.2) * 2.8); sails.rotation.y = 1.2; const airship = l.clone('airship', mat), screw = [-1, 1].map(s => { const m = l.clone('screw', mat); m.parent = airship; m.position.set(s * 1.9, 1.7, -5.2); return m; });
  const [dx, dz] = H2(0, 8.7); return { lamps, braziers, chimneys, sails, screw, airship, bed: { x: dx, y: hy, z: dz } };
}
