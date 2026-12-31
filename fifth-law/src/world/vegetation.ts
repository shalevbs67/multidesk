import { farAt } from './far';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { BoundingInfo } from '@babylonjs/core/Culling/boundingInfo';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Stage } from '../rendering/stage';
import type { Circle, Collision } from './collision';
import { merge, Tiles } from './bake';
import { buffers, Pack, type Put } from './instances';
import { VEILS, cliffLine, grassTint, groundAtXZ, heightAt, islandR, ISLES, isleHeight, riverAt, SPOTS, shape, dug, inLand, lands } from './layout';
import { PLANTERS } from './village';
import { clamp, hash, noise2, rng, smooth } from '../core/math';
type C3 = [number, number, number];
const GREENS: C3[] = [[.62, .78, .30], [.52, .74, .30], [.70, .82, .32], [.44, .68, .34]], PINKS: C3[] = [[.97, .68, .84], [.94, .58, .78], [1, .82, .90], [.86, .66, .93]], PINES: C3[] = [[.38, .62, .40], [.32, .56, .42], [.46, .66, .38]];
const FLOWERS: C3[] = [[.95, .30, .62], [.98, .80, .22], [.62, .36, .95], [.96, .94, .98], [.98, .48, .34], [.42, .55, 1]];
const slope = (x: number, z: number) => Math.hypot(heightAt(x + 1.5, z) - heightAt(x - 1.5, z), heightAt(x, z + 1.5) - heightAt(x, z - 1.5)) / 3;
/** Keep-out zones so nothing grows through buildings. */
export const clear: { x: number; z: number; r: number }[] = [];
/** Sites that may be built on later: whatever would have grown there is left out, and the rest of the forest keeps its place. */
export const later: { x: number; z: number; r: number; /** something stands here now, so no grass either */ on?: boolean; /** only for as long as it stands here */ once?: boolean }[] = [];
/** Floors and ponds the founder has laid: no grass comes through them. */
export const cover: { x: number; z: number; r: number }[] = [];
const kept = (x: number, z: number, m = 0) => later.some(c => Math.hypot(x - c.x, z - c.z) < c.r + m);
const blocked = (x: number, z: number, m = 0) => clear.some(c => Math.hypot(x - c.x, z - c.z) < c.r + m);

interface Cell { m: Mesh[]; n: number[]; t: number[]; x: number; z: number; close?: boolean }
/** Where the trees really stand, for the living map. */
export const treeDots: { x: number; z: number; r: number; c: readonly number[]; /** cut down for prepared ground */ off?: boolean }[] = [];
export class Vegetation {
  private cells = new Map<string, Cell>(); private growing: { k: string; g: Generator<void, Cell> } | null = null; private queue: string[] = []; static CELL = 24;
  constructor(private stage: Stage, private trees: Pack, private ground: Pack, private nature: Pack, private leaf: StandardMaterial, private wood: StandardMaterial, private grass: StandardMaterial, private rock: StandardMaterial, private col: Collision) {}
  private tiles: Tiles[] = [];
  private stamps: { m: Mesh; b: Float32Array; x0: number; x1: number; z0: number; z1: number }[] = []; private solids: { x: number; z: number; c: Circle; y0: number; y1: number }[] = [];
  /** Stones and trees standing in this place, as walls: they give way when land is prepared. */
  wild(out = new Set<object>()) { for (const q of this.solids) out.add(q.c); return out; }
  /** Trees, bushes and stones give way on prepared ground, and follow the slope around it. */
  refit(at: { x: number; z: number; r: number }[], open: { x: number; z: number; r: number }[] = []) {
    const rise = (x: number, z: number) => { dug.on = false; const a = heightAt(x, z); dug.on = true; return heightAt(x, z) - a; }, off = (x: number, z: number, m: number) => lands.some(l => { const [u, v] = inLand(l, x, z); return Math.abs(u) < l.hu + m && Math.abs(v) < l.hv + m; }) || open.some(o => Math.hypot(x - o.x, z - o.z) < o.r), here = (x: number, z: number) => at.some(a => Math.abs(x - a.x) < a.r && Math.abs(z - a.z) < a.r);
    for (const s of this.stamps) { if (!at.some(a => s.x0 < a.x + a.r && s.x1 > a.x - a.r && s.z0 < a.z + a.r && s.z1 > a.z - a.r)) continue; const D = s.m.metadata.now as Float32Array ?? s.b.slice(); let any = false; for (let i = 0; i < s.b.length; i += 16) { const x = s.b[i + 12], z = s.b[i + 14]; if (!here(x, z) || s.b[i + 13] > 90) continue; any = true; const gone = off(x, z, 1.6); for (let k = 0; k < 12; k++) D[i + k] = gone ? 0 : s.b[i + k]; D[i + 13] = s.b[i + 13] + (gone ? 0 : rise(x, z)); } if (any) { s.m.metadata.now = D; s.m.thinInstanceSetBuffer('matrix', D, 16, true); } }
    for (const q of this.solids) if (here(q.x, q.z)) { const gone = off(q.x, q.z, 1.6), d = gone ? 0 : rise(q.x, q.z); q.c.y0 = gone ? -2e3 : q.y0 + d; q.c.y1 = gone ? -2e3 : q.y1 + d; }
    for (const T of this.tiles) T.refit(at);
    for (const q of treeDots) if (here(q.x, q.z)) q.off = off(q.x, q.z, 1.6);
  }
  private rooted(x: number, z: number, c: Circle) { if (c.y0 < 90) this.solids.push({ x, z, c, y0: c.y0, y1: c.y1 }); }
  private grown(L: Mesh[]) { for (const m of L) { const b = m.metadata.put as Float32Array; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < b.length; i += 16) { x0 = Math.min(x0, b[i + 12]); x1 = Math.max(x1, b[i + 12]); z0 = Math.min(z0, b[i + 14]); z1 = Math.max(z1, b[i + 14]); } this.stamps.push({ m, b, x0, x1, z0, z1 }); } }
  /** Forests, blossom groves, cliffs, boulders and crystals: static, placed once. */
  populate() { shape.carve = false; try { this.plant(); } finally { shape.carve = true; } }
  private plant() {
    const r = rng(1234), T: Record<string, Put[]> = {}, put = (k: string, p: Put) => (T[k] ??= []).push(p), tree = (kind: string, x: number, y: number, z: number, s: number, c: C3, solid = true) => { const p = { x, y: y - 0.12, z, s, ry: r() * 6.28, c }; if (kept(x, z, 1.3)) return; put('wood_' + kind, { ...p, c: [1, 1, 1] }); put('leaves_' + kind, p); if (y < 90 && x < 1500) treeDots.push({ x, z, r: (kind === 'pine' ? 1.5 : 2.4) * s, c }); if (solid) this.rooted(x, z, this.col.circle(x, z, (kind === 'great' ? 1.9 : 0.42) * s, y - 2, y + 9 * s)); };
    const pts: [number, number, number][] = [], far = (x: number, z: number, d: number) => { for (const p of pts) if (Math.hypot(p[0] - x, p[1] - z) < d + p[2]) return false; return true; };
    // the founder's great tree
    tree('great', SPOTS.home[0] - 8, heightAt(SPOTS.home[0] - 8, SPOTS.home[1] - 9) + 0.1, SPOTS.home[1] - 9, 1, [.60, .80, .32]); pts.push([SPOTS.home[0] - 8, SPOTS.home[1] - 9, 5]);
    // hand-placed blossoms that frame the plaza and the main view
    for (const [x, z, s] of [[-19, 25, 1.15], [21, 24, 1.05], [-25, -19, 1.1], [25, -21, 1.2], [-24, 50, 1.1], [23, 49, .95], [-9, 21.5, .8], [27, 19.5, 1.0], [-29, 47, 1.2], [-22.5, 70, 1.2], [20.5, 71, 1.0], [33, -5, .9], [-34, 7, 1], [-84, 14, 1.2], [-80, -22, 1.0], [66, 5, 1.1], [104, 12, 1.1], [-14, 78, 1.0], [15, 77, 1.15], [-31, 60, 1.1], [9, 20.5, .75]] as const) { if (blocked(x, z, 1)) continue; const y = heightAt(x, z); tree(r() < 0.5 ? 'blossom' : 'blossom2', x, y, z, s, PINKS[(r() * 4) | 0]); pts.push([x, z, 3]); }
    for (let i = 0; i < 9000 && pts.length < 760; i++) {
      const a = r() * 6.283, R = Math.sqrt(r()) * 300, x = Math.cos(a) * R, z = Math.sin(a) * R, e = islandR(Math.atan2(z, x)) - R; if (e < 9) continue;
      const f = noise2(x * 0.017, z * 0.017, 40) + 0.5 * noise2(x * 0.05, z * 0.05, 41); if (f < -0.02 + 0.5 * smooth(75, 30, R) && r() > 0.05) continue; if (R < 37) continue;
      const [d, w] = riverAt(x, z); if (d < w + 3.2 || blocked(x, z, 3)) continue; const g = groundAtXZ(x, z); if (g.path > 0.05 || g.soil > 0.3) continue; if (slope(x, z) > 0.62) continue; const gap = 3.0 + r() * 2.8; if (!far(x, z, gap - 1)) continue;
      const y = heightAt(x, z), hi = y > 40, b = noise2(x * 0.022 + 9, z * 0.022, 44); pts.push([x, z, 1]);
      if (hi ? b > -0.2 : b < -0.62) tree('pine', x, y, z, 0.8 + r() * 0.65, PINES[(r() * 3) | 0]); else if (b > 0.16) tree(r() < 0.6 ? 'blossom' : 'blossom2', x, y, z, 0.8 + r() * 0.5, PINKS[(r() * 4) | 0]); else tree(r() < 0.55 ? 'oak' : 'oak2', x, y, z, 0.78 + r() * 0.55, GREENS[(r() * 4) | 0]);
    }
    for (let i = 0; i < 2400 && (T.leaves_bush0?.length ?? 0) + (T.leaves_bush1?.length ?? 0) + (T.leaves_bush2?.length ?? 0) < 430; i++) { /* counted before sites are left out */ const a = r() * 6.283, R = 18 + Math.sqrt(r()) * 270, x = Math.cos(a) * R, z = Math.sin(a) * R; if (islandR(Math.atan2(z, x)) - R < 5 || blocked(x, z, 1.2)) continue; const [d, w] = riverAt(x, z), g = groundAtXZ(x, z); if (d < w + 1.3 || g.path > 0.02 || g.soil > 0.45 || slope(x, z) > 0.9 || (noise2(x * 0.06, z * 0.06, 50) < 0.05 && R > 45)) continue; const k = r() < 0.3 ? 2 : r() < 0.5 ? 0 : 1; put('leaves_bush' + k, { ...(kept(x, z, .8) ? { sx: .001, sz: .001 } : null), x, y: heightAt(x, z) - 0.1, z, s: 0.7 + r() * 0.8, ry: r() * 6.28, c: k === 2 ? PINKS[(r() * 4) | 0] : GREENS[(r() * 4) | 0] }); }
    for (const [x, z] of PLANTERS) for (let i = 0; i < 4; i++) put('leaves_bush' + (i === 0 ? 0 : i === 3 ? 1 : 2), { x: x + Math.cos(i * 1.6) * .5 * (i ? 1 : 0), y: heightAt(x, z) + 0.2 + (i ? 0 : .35), z: z + Math.sin(i * 1.6) * .5 * (i ? 1 : 0), s: .72, ry: i * 2, c: i === 0 || i === 3 ? GREENS[i % 4] : PINKS[i] });
    const N: Record<string, Put[]> = {}, rk = (k: string, p: Put) => (N[k] ??= []).push(!k.startsWith('cliff') && kept(p.x, p.z, .8) ? { ...p, s: .001 } : p);
    // cliff faces along the northern escarpment, leaving the waterfall notch open
    const ledge = (x: number, y: number, z: number, k = 1) => { for (let i = 0; i < 3; i++) if (r() < k) put('leaves_bush' + (r() < 0.3 ? 2 : r() < 0.5 ? 0 : 1), { x: x + (r() - .5) * 5, y: y + (r() - .5) * 1.5, z: z - 1 - r(), s: 1 + r() * 1.1, sy: 0.7, ry: r() * 6.28, c: r() < 0.25 ? PINKS[(r() * 4) | 0] : GREENS[(r() * 4) | 0] }); };
    for (let x = -236; x < 240; x += 8.2) { const depth = noise2(x * 0.05, 3, 70) * 3.2; for (let l = 0; l < 4; l++) { const xx = x + r() * 5 - 2.5 + (l & 1) * 4; if (Math.abs(xx - 38) < 13.5 || VEILS.some(v => Math.abs(xx - v.x) < v.w + (l < 3 ? 4.6 : 3.4))) continue; const s = 1.05 + r() * 0.85, zz = cliffLine(xx) + 0.6 + l * 2.5 + depth * (1 - l * 0.25) + r() * 1.8, y = 11 + l * 11.5 + r() * 5, h = heightAt(xx, zz + 5); if (y > h - 4 || r() < 0.16 || islandR(Math.atan2(zz, xx)) - Math.hypot(xx, zz) < 3) continue; rk('cliff' + ((r() * 4) | 0), { x: xx, y, z: zz, s, ry: Math.PI + (r() - 0.5) * 1.1, sy: 1.05 + r() * 0.5, c: (() => { const v = 0.86 + r() * 0.34, w = noise2(xx * 0.03, l * 1.7, 71) * 0.10 + 0.05; return [v * (1.08 + w), v * 1.03, v * (0.92 - w)] as [number, number, number]; })() }); if (r() < 0.75) ledge(xx, y + 5.5 * s, zz - 2.2 * s, 0.6); } }
    for (const s of [-1, 1]) for (let l = 0; l < 5; l++) { const x = 38 + s * (13.6 + r() * 2.2), y = 9 + l * 9.4, z = 103.6 + r() * 2.5 - l * 0.2; rk('cliff' + ((l + (s > 0 ? 1 : 0)) % 4), { x, y, z, s: 1.12 + r() * 0.2, sy: 1.15, ry: Math.PI + s * 0.4 }); rk('cliff' + ((l + 2) % 4), { x: x + s * 8, y: y + 3, z: z + 1, s: 1.2, sy: 1.2, ry: Math.PI + s * 0.1 }); if (l) ledge(x, y + 3, z - 3.4, 0.7); }
    for (const [x, z, s] of [[24.5, 90, 1.5], [51.5, 91, 1.7], [27, 97, 1.9], [49.5, 98, 1.8], [33, 99, 0.9], [44, 98.5, 1.0]] as const) rk('rock' + ((s * 10) % 3 | 0), { x, y: Math.max(heightAt(x, z), 6.8), z, s, ry: x });
    // broken rim
    for (let i = 0; i < 230; i++) { const a = i / 230 * 6.283 + r() * 0.02, R = islandR(a) - 1.5 + r() * 3, x = Math.cos(a) * R, z = Math.sin(a) * R; if (Math.hypot(x, z + 292) < 13) continue; const y = heightAt(Math.cos(a) * (R - 8), Math.sin(a) * (R - 8)); rk('cliff' + ((r() * 4) | 0), { x, y: y - 7 - r() * 5, z, s: 0.8 + r() * 0.6, ry: Math.PI / 2 - a + (r() - 0.5) * 0.6 }); }
    for (let i = 0; i < 1500 && (N.rock0?.length ?? 0) + (N.rock1?.length ?? 0) + (N.rock2?.length ?? 0) < 380; i++) { const a = r() * 6.283, R = 24 + Math.sqrt(r()) * 262, x = Math.cos(a) * R, z = Math.sin(a) * R; if (blocked(x, z, 1.5)) continue; const [d, w] = riverAt(x, z), g = groundAtXZ(x, z), near = d < w + 2.2 && d > w - 1; if (g.path > 0.05 || d < w - 1 || (!near && r() > 0.22)) continue; const s = near ? 0.35 + r() * 0.75 : 0.5 + r() * 1.7, y = heightAt(x, z); rk('rock' + ((r() * 3) | 0), { x, y: y + 0.05 * s, z, s, ry: r() * 6.28, rx: r() * 0.4, sy: 0.8 + r() * 0.5 }); if (s > 0.75 && !kept(x, z, .8)) this.rooted(x, z, this.col.circle(x, z, s * 0.85, y - 2, y + s * 0.8)); }
    const cr = (x: number, z: number, k: string, s: number) => { const y = heightAt(x, z); rk('crystal_' + k, { x, y: y - 0.1, z, s, ry: r() * 6.28 }); if (s > 0.8 && !kept(x, z, .8)) this.rooted(x, z, this.col.circle(x, z, 0.5 * s, y - 1, y + 2 * s)); };
    for (const [x, z, k, s] of [[27, 87, 'blue', 1.5], [51, 88, 'violet', 1.7], [22, 80, 'pink', 1.1], [55, 80, 'blue', 1.0], [-12, 62, 'violet', 1.1], [10, 63, 'blue', 1.1], [112, 46, 'blue', 1.6], [133, 30, 'violet', 1.7], [130, 48, 'blue', 1.1], [-105, 10, 'pink', 1.2], [-88, 7, 'violet', .9], [60, 22, 'pink', .9], [86, -50, 'violet', 1.3], [70, -52, 'blue', 1.1]] as const) cr(x, z, k, s);
    for (let i = 0; i < 90; i++) { const a = r() * 6.283, R = 50 + r() * 220, x = Math.cos(a) * R, z = Math.sin(a) * R, [d, w] = riverAt(x, z); if (d < w + 1 || groundAtXZ(x, z).path > 0.05 || blocked(x, z, 2) || !far(x, z, 1.2)) continue; cr(x, z, ['blue', 'violet', 'pink'][(r() * 3) | 0], 0.4 + r() * 0.6); }
    for (const I of ISLES) {
      const n = I.kind === 'castle' ? 46 : I.kind === 'temple' ? 14 : Math.round(I.r * 0.55); for (let i = 0; i < n; i++) { const a = r() * 6.283, m = I.kind === 'castle' ? 0.56 : I.kind === 'temple' ? 0.46 : 0.05, R = I.r * (m + (0.9 - m) * r()), x = I.x + Math.cos(a) * R, z = I.z + Math.sin(a) * R; if (I.kind === 'castle' && z < I.z - 40 && Math.abs(x - I.x) < 13) continue; const y = isleHeight(I, x, z), q = r(); q < 0.42 ? tree('blossom', x, y, z, 0.75 + r() * 0.5, PINKS[(r() * 4) | 0], I.land) : q < 0.75 ? tree('oak', x, y, z, 0.7 + r() * 0.5, GREENS[(r() * 4) | 0], I.land) : tree('pine', x, y, z, 0.7 + r() * 0.5, PINES[(r() * 3) | 0], I.land); }
      for (let i = 0; i < I.r * 0.45; i++) { const a = r() * 6.283, R = I.r * (0.86 + r() * 0.14); rk('rock' + ((r() * 3) | 0), { x: I.x + Math.cos(a) * R, y: isleHeight(I, I.x + Math.cos(a) * R * 0.97, I.z + Math.sin(a) * R * 0.97), z: I.z + Math.sin(a) * R, s: I.r * (0.03 + r() * 0.05), ry: r() * 6 }); }
    }
    const crowns = new Tiles(this.stage, this.leaf, 160, 92), solid = new Tiles(this.stage, this.rock, 160, 92); this.tiles = [crowns, solid]; const low = (P: Pack) => (n: string) => (P.proto.has(n + '_lo') ? n + '_lo' : n);
    for (const [k, L] of Object.entries(T)) { const tr = !/great|bush|pine/.test(k); const M = this.trees.stamp(k, k.startsWith('wood') ? this.wood : this.leaf, L, { cell: 80, lod: tr ? 85 : undefined, far: k.includes('bush') ? 230 : undefined }); this.grown(M); if (k.includes('bush')) for (const m of M) this.stage.close.add(m); if (k.startsWith('wood')) solid.add(this.trees, M, low(this.trees)); else crowns.add(this.trees, M, low(this.trees), true); }
    for (const [k, L] of Object.entries(N)) { const M = this.nature.stamp(k, this.rock, L, { cell: k.startsWith('cliff') ? 62 : 80, lod: k.startsWith('cliff') ? 48 : k.startsWith('rock') ? 40 : undefined, far: k.startsWith('rock') ? 420 : k.startsWith('crystal') ? 300 : undefined }); if (!k.startsWith('cliff')) this.grown(M); solid.add(this.nature, M, low(this.nature)); }
    crowns.build(); solid.build();
    return pts;
  }
  /** Grows one cell in slices; yields so the caller can spread the work over frames. */
  private *make(i: number, j: number): Generator<void, Cell> {
    const S = Vegetation.CELL, den = this.stage.q.grassDensity, r = rng((i * 7919 + j * 104729) | 0), G: [Put[], Put[]] = [[], []], F: Record<string, Put[]> = {}, step = 0.56 / Math.sqrt(den), n = Math.floor(S / step), hx = (i + .5) * S, hz = (j + .5) * S, here = <T extends { x: number; z: number; r: number }>(L: T[]) => L.filter(c => Math.hypot(hx - c.x, hz - c.z) < c.r + S * .75), C = here(clear), O = [...here(later).filter(c => c.on), ...here(cover)], L = farAt(hx, hz, 40), W = L?.water?.[3] ?? -99, sand = L?.k === 1;
    if (L?.k !== 2) for (let a = 0; a < n; a++, yield) for (let b = 0; b < n; b++) {
      const x = i * S + (a + r()) * step, z = j * S + (b + r()) * step; if (C.some(c => Math.hypot(x - c.x, z - c.z) < c.r - .2) || O.some(q => Math.hypot(x - q.x, z - q.z) < q.r - .8)) continue; const g = groundAtXZ(x, z); if (g.path > 0.4 || (sand ? g.soil < .55 : g.soil > 0.42) || g.edge < 3) continue; const y = heightAt(x, z); if (y < 3 || y < W + .1 || slope(x, z) > 0.75) continue;
      const m = noise2(x * 0.09, z * 0.09, 60), t = grassTint(g.macro) as [number, number, number], marsh = L?.k === 3 ? (t[0] *= .7, t[1] *= .86, t[2] *= 1.3, 1.45) : 1, v = 0.92 + r() * 0.3, h = (0.72 + 0.5 * clamp(m + 0.5) + r() * 0.3) * (1 - 0.55 * smooth(0.05, 0.4, g.path)) * marsh;
      G[r() < 0.6 ? 0 : 1].push({ x, y: y - 0.03, z, ry: r() * 6.28, s: 0.95 + r() * 0.35, sy: h, c: [t[0] * v * 1.12, t[1] * v * 1.05, t[2] * v] });
      const fm = noise2(x * 0.045 + 3, z * 0.045, 61) + 0.35 * noise2(x * 0.2, z * 0.2, 62); if (g.path < 0.1 && r() < 0.012 + 0.11 * smooth(0.12, 0.55, fm)) { const k = r() < 0.6 ? 'flower_daisy' : r() < 0.55 ? 'flower_bell' : 'flower_glow', zone = Math.floor((noise2(x * 0.03, z * 0.03, 63) * 0.5 + 0.5) * 5.99); (F[k] ??= []).push({ x, y: y - 0.02, z, ry: r() * 6.28, s: 0.95 + r() * 0.6, c: FLOWERS[r() < 0.7 ? zone : (r() * 6) | 0] }); }
      else if (r() < 0.006 + 0.03 * smooth(0.1, 0.5, noise2(x * 0.07, z * 0.07, 64))) (F.fern ??= []).push({ x, y: y - 0.03, z, ry: r() * 6.28, s: 0.7 + r() * 0.7 });
    }
    const out: Mesh[] = [], cnt: number[] = [], lod: number[] = [], add = (k: string, L: Put[], t = 0) => { if (!L.length) return; for (let q = L.length - 1; q > 0; q--) { const w = (hash(q, i, j) * (q + 1)) | 0;[L[q], L[w]] = [L[w], L[q]]; } const m = this.ground.clone(k, this.grass), bf = buffers(L); for (let q = 0; q < L.length; q++) bf.c[q * 4 + 3] = t ? 1 : 1 - q / L.length; /* thinning rank, read by the grass shader */ m.thinInstanceSetBuffer('matrix', bf.m, 16, true); m.thinInstanceSetBuffer('color', bf.c, 4, true); m.hasVertexAlpha = false; const y = L.map(p => p.y); m.setBoundingInfo(new BoundingInfo(new Vector3(i * S - 1, Math.min(...y), j * S - 1), new Vector3((i + 1) * S + 1, Math.max(...y) + 1.4, (j + 1) * S + 1), Matrix.Identity())); m.doNotSyncBoundingInfo = true; m.freezeWorldMatrix(); out.push(m); cnt.push(L.length); lod.push(t); };
    yield; add('grass0', G[0]); yield; add('grass1', G[1]); for (const [k, L] of Object.entries(F)) { yield; add(k, L, 1); } const beds = Object.entries(F).map(([k, L]) => { const b = buffers(L); return { m: { metadata: { put: b.m, tint: b.c } } as unknown as Mesh, shape: this.ground.proto.get(k + '_lo')!, leaf: false, petal: true }; }); if (beds.length) { yield; const m = merge(this.stage, beds, this.grass); if (m) { m.receiveShadows = true; out.push(m); cnt.push(1); lod.push(2); } } return { m: out, t: lod, n: cnt, x: (i + 0.5) * S, z: (j + 0.5) * S };
  }
  /** Grass follows the player in cells. In play a cell grows over several frames, about 2 ms each; a budget above 1 (loading) finishes whole cells. */
  update(x: number, z: number, y: number, budget = 1) {
    const S = Vegetation.CELL, D = this.stage.q.grassDist, R = Math.ceil(D / S), ci = Math.floor(x / S), cj = Math.floor(z / S), high = y - heightAt(x, z) > 90;
    const near = (i: number, j: number) => Math.hypot(Math.max(Math.abs((i + 0.5) * S - x) - S / 2, 0), Math.max(Math.abs((j + 0.5) * S - z) - S / 2, 0));
    this.queue.length = 0; if (!high) for (let j = cj - R; j <= cj + R; j++) for (let i = ci - R; i <= ci + R; i++) if (near(i, j) < D && !this.cells.has(i + ',' + j)) this.queue.push(i + ',' + j);
    this.queue.sort((a, b) => { const p = a.split(',').map(Number), q = b.split(',').map(Number); return near(p[0], p[1]) - near(q[0], q[1]); });
    const t0 = performance.now(); let done = 0; while (done < budget && (this.growing || this.queue.length)) {
      if (!this.growing) { const k = this.queue.shift()!, [i, j] = k.split(',').map(Number); if (this.cells.has(k)) continue; this.growing = { k, g: this.make(i, j) }; } const w = this.growing; let o = w.g.next(); while (!o.done && (budget > 1 || performance.now() - t0 < 2)) o = w.g.next();
      if (!o.done) break; this.cells.set(w.k, o.value); this.growing = null; done++; }
    for (const [k, c] of this.cells) { const d = Math.hypot(c.x - x, c.z - z); if (d > D + S * 2.2) { c.m.forEach(m => m.dispose()); this.cells.delete(k); continue; } const q = Math.hypot(Math.max(Math.abs(c.x - x) - S / 2, 0), Math.max(Math.abs(c.z - z) - S / 2, 0)), f = clamp(1.29 - q / D * 0.85, 0.34, 1), near = c.close = d < (c.close ? 20 : 17); c.m.forEach((m, i) => { m.setEnabled(!high && d < D + S && (!c.t[i] || near === (c.t[i] === 1))); if (c.t[i] < 2) m.thinInstanceCount = Math.max(1, Math.ceil(c.n[i] * (c.t[i] ? 1 : f))); }); }
  }
  /** Grass around a new building grows again without it. */
  regrow(x: number, z: number, r: number) { this.growing = null; for (const [k, c] of this.cells) if (Math.abs(c.x - x) < r + 12 && Math.abs(c.z - z) < r + 12) { c.m.forEach(m => m.dispose()); this.cells.delete(k); } }
  reset() { this.growing = null; for (const c of this.cells.values()) c.m.forEach(m => m.dispose()); this.cells.clear(); }
  get pending() { return this.queue.length + (this.growing ? 1 : 0); }
  get active() { return this.cells.size; }
}
