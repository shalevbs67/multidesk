import { GROUND, type Spot } from '../data/crews';
import { type Kind, SHAPES, WILD_R } from '../data/land';
import type { Collision } from '../world/collision';
import { cliffLine, groundAtXZ, heightAt, inLand, islandR, LAND_EDGE, lands, outLand, type P2, reachOf, riverAt } from '../world/layout';
import { clear, later } from '../world/vegetation';
import { waterLevel } from '../characters/player';
import { clamp } from '../core/math';
export type Why = '' | 'far' | 'steep' | 'water' | 'road' | 'taken';
export interface Try { why: Why; lv: number[]; at: Spot }
const open = new Set(Object.values(GROUND).flat().map(([x, z]) => x + ',' + z));
/** Places that belong to something else, now or later. The free grounds of the building team may be taken: whoever comes first. */
const held = () => [...clear, ...later.filter(c => c.on || (!c.once && !open.has(c.x + ',' + c.z)))];
/** The way the ground falls here, as the heading of the low side. */
export const downhill = (x: number, z: number, r = 14) => Math.atan2(heightAt(x - r, z) - heightAt(x + r, z), heightAt(x, z - r) - heightAt(x, z + r));
/** Can this piece of land be prepared here? wild: trees and stones that would give way. */
export function survey(col: Collision, wild: Set<object>, kind: Kind, x: number, z: number, ry: number, parks: { x: number; z: number; r: number }[] = []): Try {
  const S = SHAPES[kind], at: Spot = [+x.toFixed(2), +z.toFixed(2), +ry.toFixed(3)], F = { x, z, ry }, no = (why: Why): Try => ({ why, lv: [], at }), R = Math.hypot(S.hu, S.hv); if (Math.hypot(x, z) > 215 || x - R < -165) return no('far');
  for (const l of lands) { const d = Math.hypot(l.x - x, l.z - z); if (d > R + reachOf(l) + 2) continue; for (let u = -S.hu; u <= S.hu; u += S.hu / 3) for (let v = -S.hv; v <= S.hv; v += S.hv / 2) { const [a, b] = outLand(F, u, v), [p, q] = inLand(l, a, b); if (Math.abs(p) < l.hu + LAND_EDGE + 3 && Math.abs(q) < l.hv + LAND_EDGE + 3) return no('taken'); } }
  for (const c of [...held(), ...parks]) { if (Math.hypot(c.x - x, c.z - z) > R + c.r + 6) continue; const [u, v] = inLand(F, c.x, c.z); if (Math.hypot(Math.max(Math.abs(u) - S.hu, 0), Math.max(Math.abs(v) - S.hv, 0)) < c.r + 4) return no('taken'); }
  const n = S.steps, sum = Array<number>(n).fill(0), cnt = Array<number>(n).fill(0), P: [number, number, number, number, number][] = [], nu = Math.ceil((S.hu + 6) / 3.2), nv = Math.ceil((S.hv + 6) / 3.2);
  for (let i = -nu; i <= nu; i++) for (let j = -nv; j <= nv; j++) { const u = i / nu * (S.hu + 6), v = j / nv * (S.hv + 6), [a, b] = outLand(F, u, v); if (islandR(Math.atan2(b, a)) - Math.hypot(a, b) < 26 || b > cliffLine(a) - 9) return no('far'); const [d, w] = riverAt(a, b); if (d < w + 3.5 || waterLevel(a, b) > -900) return no('water'); const h = heightAt(a, b); P.push([u, v, h, a, b]); if (Math.abs(u) <= S.hu && Math.abs(v) <= S.hv) { const k = clamp(Math.floor((v + S.hv) / (2 * S.hv / n)), 0, n - 1); sum[k] += h; cnt[k]++; } }
  let lv = sum.map((s, k) => +(s / cnt[k]).toFixed(2)); if (n > 1) { for (let k = 1; k < n; k++) if (lv[k - 1] - lv[k] < .9 || lv[k - 1] - lv[k] > 4.4) return no('steep'); }
  for (const [u, v, h, a, b] of P) { const inside = Math.abs(u) <= S.hu && Math.abs(v) <= S.hv, k = clamp(Math.floor((v + S.hv) / (2 * S.hv / n)), 0, n - 1); if (Math.abs(h - lv[k]) > (inside ? 4.2 : 4.8)) return no('steep'); if (Math.abs(u) <= S.hu + 2 && Math.abs(v) <= S.hv + 2 && groundAtXZ(a, b).path > .3) return no('road'); if (Math.abs(u) <= S.hu + 5 && Math.abs(v) <= S.hv + 5) { if (col.blocks(a, b, 1.7, Math.min(h, lv[k]) - 1, Math.max(h, lv[k]) + 5, wild)) return no('taken'); } }
  return { why: '', lv, at };
}
/** A round piece of land that stays as it is: trees, water and all, only without houses in it. */
export function wildOk(col: Collision, wild: Set<object>, x: number, z: number, parks: { x: number; z: number; r: number }[]): Why {
  if (Math.hypot(x, z) > 215 || Math.hypot(x, z) < 48 || x < -150 || z > cliffLine(x) - 20) return 'far'; if (parks.some(p => Math.hypot(p.x - x, p.z - z) < p.r + WILD_R) || lands.some(l => Math.hypot(l.x - x, l.z - z) < reachOf(l) + WILD_R - 4)) return 'taken'; for (let i = 0; i < 24; i++) { const a = i * .785, r = 5 + i, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r, h = heightAt(px, pz); if (col.blocks(px, pz, 2, h + .3, h + 4, wild)) return 'taken'; } return '';
}
/** A way from the street to the nearest road: around water, houses and steep places. */
export function way(col: Collision, wild: Set<object>, from: P2[], own?: { x: number; z: number; ry: number; hu: number; hv: number }, others: P2[][] = []): P2[] {
  const S = 4, key = (i: number, j: number) => (i + 60) * 200 + j + 60, at = (k: number): P2 => [(Math.floor(k / 200) - 60) * S, (k % 200 - 60) * S], cost = new Map<number, number>(), prev = new Map<number, number>(), root = new Map<number, P2>(), done = new Set<number>(), fit = new Map<number, boolean>(), H = new Heap();
  const okay = (k: number) => { let q = fit.get(k); if (q !== undefined) return q; const [u, v] = at(k), h = heightAt(u, v); q = h >= 3 && Math.hypot(u, v) < 228 && waterLevel(u, v) <= h - .25 && !col.blocks(u, v, 1.9, h + .4, h + 3, wild); if (q && own) { const [p, r] = inLand(own, u, v); q = !(Math.abs(p) < own.hu + 1 && Math.abs(r) < own.hv + 1); } fit.set(k, q); return q; };
  // every end of the new street looks at once; the first road any of them reaches is the nearest
  for (const f of from) { const i = Math.round(f[0] / S), j = Math.round(f[1] / S); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = key(i + a, j + b), [x, z] = at(k), c = Math.hypot(x - f[0], z - f[1]); if (okay(k) && c < (cost.get(k) ?? 1e9)) { cost.set(k, c); root.set(k, f); H.push([c, k]); } } }
  while (H.size) {
    const [, k] = H.pop(); if (done.has(k)) continue; done.add(k); const [x, z] = at(k), c = cost.get(k)!, h = heightAt(x, z); 
    if (joined(x, z, others)) { const o: P2[] = [[x, z]]; let q = k; while (prev.has(q)) { q = prev.get(q)!; o.push(at(q)); } o.push(root.get(q)!); return thin(smoothWay(o.reverse())); }
    for (const [i, j] of STEPS) { const n = k + i * 200 + j; if (done.has(n) || !okay(n)) continue; const [u, v] = at(n), l = S * Math.hypot(i, j), st = Math.abs(heightAt(u, v) - h) / l; if (st > .75) continue; const e = c + l * (1 + st * 5); if (e < (cost.get(n) ?? 1e9)) { cost.set(n, e); prev.set(n, k); root.delete(n); H.push([e, n]); } }
  } return [];
}
/** Does this point touch a road, or one that is already marked for other land? */
export const joined = (x: number, z: number, others: P2[][]) => groundAtXZ(x, z).path > .6 || others.some(L => L.some((a, i) => { if (!i) return false; const b = L[i - 1], dx = a[0] - b[0], dz = a[1] - b[1], k = Math.max(0, Math.min(1, ((x - b[0]) * dx + (z - b[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - b[0] - dx * k, z - b[1] - dz * k) < 2; }));
/** Keeps only the points that make the curve what it is. */
function thin(L: P2[], e = .3): P2[] { if (L.length < 3) return L; const [a, b] = [L[0], L[L.length - 1]], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; let m = 0, at = 0; for (let i = 1; i < L.length - 1; i++) { const d = Math.abs((L[i][0] - a[0]) * dz - (L[i][1] - a[1]) * dx) / l; if (d > m) { m = d; at = i; } } return m < e ? [a, b] : [...thin(L.slice(0, at + 1), e).slice(0, -1), ...thin(L.slice(at), e)]; }
const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
/** Always hands out the nearest place first. */
class Heap {
  private h: [number, number][] = []; get size() { return this.h.length; }
  push(e: [number, number]) { const H = this.h; let i = H.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } }
  pop() { const H = this.h, o = H[0], l = H.pop()!; if (H.length) { H[0] = l; let i = 0; for (; ;) { let m = i; for (const c of [i * 2 + 1, i * 2 + 2]) if (c < H.length && H[c][0] < H[m][0]) m = c; if (m === i) break; [H[m], H[i]] = [H[i], H[m]]; i = m; } } return o; }
}
/** Corners of the grid become an easy curve. */
function smoothWay(L: P2[]): P2[] { for (let n = 0; n < 2; n++) { const o: P2[] = [L[0]]; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1]; o.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } o.push(L[L.length - 1]); L = o; } return L.filter((_, i) => i % 2 === 0 || i === L.length - 1).map(([x, z]) => [+x.toFixed(1), +z.toFixed(1)]); }
/** A long way for something wide, over the whole island: roads first, and never through houses, water or steep places. r: half its width. */
/** Where a wide load rides: on the ground, or floating low in the river like a raft. */
export const rides = (x: number, z: number) => Math.max(heightAt(x, z), waterLevel(x, z) - .7);
export function trek(col: Collision, wild: Set<object>, from: P2, to: P2, r = 2.7, steep = .5, inside: (x: number, z: number) => boolean = () => false, floats = false): P2[] {
  const top = floats ? rides : heightAt;
  const S = 3, key = (i: number, j: number) => (i + 90) * 200 + j + 90, I = (x: number) => Math.round(x / S), start = key(I(from[0]), I(from[1])), end = key(I(to[0]), I(to[1])), at = (k: number): P2 => [(Math.floor(k / 200) - 90) * S, (k % 200 - 90) * S], cost = new Map<number, number>([[start, 0]]), prev = new Map<number, number>(), done = new Set<number>(), fit = new Map<number, number>(), H = new Heap(); H.push([0, start]);
  /** What a step here costs, 0 where it cannot go. */
  const okay = (k: number) => { let c = fit.get(k); if (c !== undefined) return c; const [x, z] = at(k), h = top(x, z), wet = waterLevel(x, z) > heightAt(x, z) - .3, near = Math.min(Math.hypot(x - from[0], z - from[1]), Math.hypot(x - to[0], z - to[1])), q = near < 5 ? r - 1 : r; c = h < 3 || Math.hypot(x, z) > 225 || (wet && !floats) || col.blocks(x, z, q, h + .5, h + 5, wild) ? 0 : wet ? 4 : groundAtXZ(x, z).path > .5 ? 1 : 2.1; fit.set(k, c); return c; };
  while (H.size) { const [, k] = H.pop(); if (done.has(k)) continue; done.add(k); if (k === end) { const o: P2[] = [to]; let q = k; while (prev.has(q)) { q = prev.get(q)!; o.push(at(q)); } o[o.length - 1] = from; return smoothWay(smoothWay(o.reverse())); } const [x, z] = at(k), h = top(x, z), c = cost.get(k)!; for (const [i, j] of STEPS) { const n = k + i * 200 + j; if (done.has(n)) continue; const w = n === end ? 1 : okay(n); if (!w) continue; const [u, v] = at(n), l = S * Math.hypot(i, j), st = Math.abs(top(u, v) - h) / l; if (st > steep && !(inside(u, v) && inside(x, z))) continue; const e = c + l * (w + Math.min(st, 1.5) * 5); if (e < (cost.get(n) ?? 1e9)) { cost.set(n, e); prev.set(n, k); H.push([e + Math.hypot(u - to[0], v - to[1]), n]); } } }
  return [];
}
