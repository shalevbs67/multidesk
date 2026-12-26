import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Collision } from './collision';
import { type Pack, type Put } from './instances';
import { heightAt, ISLES, isleHeight, SPOTS } from './layout';
import { clear } from './vegetation';
import { V3 } from '../core/math';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
export interface Placed { lamps: Vector3[]; braziers: Vector3[]; chimneys: Vector3[]; sails: Mesh; screw: Mesh[]; airship: Mesh; bed: { x: number; y: number; z: number } }
const face = (x: number, z: number, tx = 0, tz = 0) => Math.atan2(tx - x, tz - z);
/** Places the settlement, the founder's home, the farm and the landmarks, with matching colliders. */
export function buildSettlement(v: Pack, l: Pack, mat: StandardMaterial, wave: StandardMaterial, col: Collision): Placed {
  const P: Record<string, Put[]> = {}, put = (k: string, x: number, z: number, ry = 0, s = 1, y = heightAt(x, z)) => { (P[k] ??= []).push({ x, y, z, ry, s }); return y; };
  const lamps: Vector3[] = [], braziers: Vector3[] = [], chimneys: Vector3[] = [], keep = (x: number, z: number, r: number) => clear.push({ x, z, r });
  const local = (x: number, z: number, a: number, lx: number, lz: number): [number, number] => [x + lx * Math.cos(a) + lz * Math.sin(a), z - lx * Math.sin(a) + lz * Math.cos(a)];
  put('fountain', 0, 0, 0, 1); col.circle(0, 0, 3.8, 0, 16); keep(0, 0, 18);
  col.platform({ x: 0, z: 0, r: 5.4, h: (x, z) => { const d = Math.hypot(x, z); return d < 4.5 ? 10.4 : d < 5.1 ? 10.16 : null; } });
  const H: [string, number, number, number, number][] = [['house_a', -23, 12, 2.7, 3.3], ['house_c', 23, 13, 3.4, 3], ['house_b', -24, -9, 2.5, 2.8], ['house_a', 24, -11, 2.7, 3.3], ['house_b', -13.5, 26, 2.5, 2.8], ['house_c', 14, 28, 3.4, 3], ['house_b', 13, -28, 2.5, 2.8], ['house_a', -10, -30, 2.7, 3.3]];
  for (const [k, x, z, hx, hz] of H) { const a = face(x, z), y = put(k, x, z, a); col.box(x, z, hx, hz, a, y - 2, y + 9); keep(x, z, 4.7); const w = k === 'house_c' ? 6.4 : k === 'house_a' ? 5 : 4.6, d = k === 'house_c' ? 5.4 : k === 'house_a' ? 6 : 5.2, [cx, cz] = local(x, z, a, -(w / 2 + 0.2) * 0.55, -(d / 2 + 0.2) * 0.4); chimneys.push(V3(cx, y + (k === 'house_c' ? 10.2 : k === 'house_a' ? 9.0 : 8.3), cz)); }
  for (const [k, x, z] of [['stall_a', -11.5, -8.5], ['stall_b', 12, 8], ['stall_c', 11, -10], ['stall_a', -12, 8.5]] as const) { const a = face(x, z), y = put(k, x, z, a); col.box(x, z, 2.1, 1, a, y - 1, y + 3); keep(x, z, 3); }
  for (const [x, z] of [[8.5, 14.8], [-8.5, 14.8], [16.6, 1.5], [-16.6, 3.5], [8.8, -14.4], [-3, -16.8], [2.9, 40], [-3.4, 52], [27, 7.5], [-38, -7.5], [-60, 4.5], [-83, -9.6], [-22, -37], [82, 19.5]] as const) { const a = Math.hypot(x, z) < 18 ? face(x, z) : face(x, z, x * 0.8 + (x > 0 ? 4 : -4), z), y = put('lamp', x, z, a); col.circle(x, z, 0.28, y - 1, y + 3); lamps.push(V3(x + Math.sin(a) * 0.55, y + 2.7, z + Math.cos(a) * 0.55)); }
  for (const [x, z] of [[5.2, 16.4], [-5.2, 16.4], [4.6, 34], [-4.8, 35.5], [15.4, 7.6], [-15.6, -3.6], [-96 + 4, 7], [110, 26]] as const) { const y = put('banner', x, z, face(x, z)); col.circle(x, z, 0.25, y - 1, y + 5); }
  for (const [x, z] of [[8, 19.5], [-9, 19], [18, -4.6], [-18.6, -1]] as const) { const y = put('brazier', x, z); col.circle(x, z, 0.75, y - 1, y + 1.4); braziers.push(V3(x, y + 1.42, z)); keep(x, z, 1.2); }
  for (const [x, z, a] of [[6.6, -3.6, 0], [-6.4, 4.2, 0], [-4, -6.8, 0]] as const) { const f = face(x, z, x * 2, z * 2) + a, y = put('bench', x, z, f); col.box(x, z, 1, 0.35, f, y - 1, y + 0.7); }
  for (const [x, z, a] of [[-9.6, -11.8, .4], [14.6, 9.6, 1.1], [-15.4, 10.4, 2], [18, -13.4, .7], [-66, -57, .2]] as const) { const y = put('crate', x, z, a); col.circle(x, z, 0.75, y - 1, y + 1); }
  for (const [x, z] of [[13.6, -12.6], [-14.4, 7], [-14.9, 7.9], [9, 10.8], [-65, -58.6]] as const) { const y = put('barrel', x, z); col.circle(x, z, 0.36, y - 1, y + 0.9); }
  { const y = put('well', -27, 1.5, 1.2); col.circle(-27, 1.5, 1.15, y - 1, y + 3); keep(-27, 1.5, 1.8); }
  // gate at the north road
  { const [x, z] = [SPOTS.gate[0], SPOTS.gate[1]], y = put('gate', x, z, Math.PI, 1, heightAt(x, z) + 0.12); for (const s of [-1, 1]) col.box(x + s * 2.75, z, 1.1, 0.95, 0, y - 1, y + 9); keep(x, z, 5); }
  // bridge deck follows the river bend
  { const x = 51.9, z = 15, a = Math.PI / 2, y = 9.15, L = 17, s = L / 13; put('bridge', x, z, a, s, y - 1.0); col.platform({ x, z, r: 11, h: (px, pz) => { const u = (px - x) / (L / 2), w = Math.abs(pz - z); return Math.abs(u) < 1.02 && w < 2.35 ? y - 1 + 1.55 * s * (1 - u * u) + 0.03 : null; } }); for (const q of [-1, 1]) col.box(x, z + q * 2.35, L / 2, 0.14, 0, 6, 12.6); keep(x, z, 7); }
  // founder's home
  const hx = SPOTS.home[0], hz = SPOTS.home[1], ha = 1.25, hy = put('home', hx, hz, ha); { const b = (lx: number, lz: number, w: number, d: number, t: number) => { const [x, z] = local(hx, hz, ha, lx, lz); col.box(x, z, w, d, ha, hy - 2, hy + t); }; b(0, 0, 3.3, 3.85, 9); const [tx, tz] = local(hx, hz, ha, -4.4, 1.6); col.circle(tx, tz, 1.95, hy - 2, hy + 8); for (const s of [-2.6, 2.6]) { const [x, z] = local(hx, hz, ha, s, 6.2); col.circle(x, z, 0.16, hy - 1, hy + 3); lamps.push(V3(x, hy + 2.1, z)); } const [bx, bz] = local(hx, hz, ha, 3.5, 4.2); col.box(bx, bz, 0.7, 0.9, ha, hy - 1, hy + 1); keep(hx, hz, 7.6); keep(tx, tz, 2.4); const [fx, fz] = local(hx, hz, ha, 0, 5.1); keep(fx, fz, 3.6); col.platform({ x: fx, z: fz, r: 4, h: (x, z) => { const dx = x - fx, dz = z - fz, lx = dx * Math.cos(ha) - dz * Math.sin(ha), lz = dx * Math.sin(ha) + dz * Math.cos(ha); return Math.abs(lx) < 3.3 && Math.abs(lz) < 1.75 ? hy + 0.14 : null; } }); const [cx, cz] = local(hx, hz, ha, -1.8, -1.5); chimneys.push(V3(cx, hy + 9.6, cz)); }
  // farm and windmill
  const wx = -78, wz = -64, wy = put('windmill', wx, wz, 1.2); col.circle(wx, wz, 2.75, wy - 1, wy + 12); keep(wx, wz, 3.4);
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const x = -69.4 + j * 4.7, z = -77 + i * 3.4; put(i % 2 ? 'crop_b' : 'crop_a', x, z, 0, 1, heightAt(x, z) + 0.02); }
  for (let i = 0; i < 9; i++) { for (const z of [-80.6, -60]) { const x = -73 + i * 2.7; if (z === -60 && (i === 4 || i === 5)) continue; const y = put('fence', x, z); col.box(x, z, 1.35, 0.1, 0, y - 1, y + 1.1); } if (i < 8) for (const x of [-74.4, -50.1]) { const z = -79.2 + i * 2.6, y = put('fence', x, z, Math.PI / 2); col.box(x, z, 0.1, 1.35, 0, y - 1, y + 1.1); } }
  for (const [k, L] of Object.entries(P)) v.stamp(k, k === 'banner' || k === 'gate' || k === 'home' || k.startsWith('stall') || k.startsWith('crop') ? wave : mat, L, { cell: k === 'fence' || k === 'lamp' ? 90 : undefined });
  // landmarks on the isles
  const C = ISLES[0], T = ISLES[1]; l.stamp('castle', wave, [{ x: C.x, y: C.y - 0.3, z: C.z, ry: Math.PI }]); l.stamp('temple', mat, [{ x: T.x, y: isleHeight(T, T.x, T.z) + 0.1, z: T.z }]);
  col.circle(C.x, C.z, 33, C.y - 4, C.y + 60); col.platform({ x: T.x, z: T.z, r: 11, h: (x, z) => { const d = Math.hypot(x - T.x, z - T.z), y = T.y + 0.1; return d < 1.45 ? y + 1.82 : d < 8.2 ? y + 0.72 : d < 9.1 ? y + 0.32 : d < 10 ? y - 0.08 : null; } });
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.39; col.circle(T.x + Math.sin(a) * 6.7, T.z + Math.cos(a) * 6.7, 0.62, T.y - 2, T.y + 8); }
  const sails = v.clone('sails', mat); sails.position.set(wx + Math.sin(1.2) * 2.8, wy + 8, wz + Math.cos(1.2) * 2.8); sails.rotation.y = 1.2; const airship = l.clone('airship', mat), screw = [-1, 1].map(s => { const m = l.clone('screw', mat); m.parent = airship; m.position.set(s * 1.9, 1.7, -5.2); return m; });
  const [dx, dz] = local(hx, hz, ha, 0, 6.4); return { lamps, braziers, chimneys, sails, screw, airship, bed: { x: dx, y: hy, z: dz } };
}
