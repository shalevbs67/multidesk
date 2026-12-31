import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Stage } from '../rendering/stage';
import { CHUNK, heightAt, islandR, lands, VERD, verdR } from './layout';
import { FAR, farR } from './far';
import { fbm2 } from '../core/math';
interface Cell { cx: number; cz: number; lod: number; want: number; mesh?: Mesh; empty?: boolean; busy: boolean; /** the ground under it has changed: build it again, and show the old one until then */ stale?: boolean }
/** Sixteen chunks. Far away the whole tile is one mesh; close by it opens into chunks. */
interface Tile { x: number; z: number; big?: Mesh; empty?: boolean; busy: boolean; open: boolean; cells: Cell[]; stale?: boolean }
const RES = [32, 12], K = 4, BIG = 44, T = CHUNK * K; // quads per side of a chunk at each detail level, chunks per tile, quads per side of a tile
/** Tiles that hold land: Elyndor, Verdania and the three far lands. */
const LAND: [number, number, number, number][] = [[-2, 1, -2, 1], [-4, -2, -3, -1], ...FAR.map(l => [Math.floor((l.x - l.r - 34) / T), Math.floor((l.x + l.r + 34) / T), Math.floor((l.z - l.r - 34) / T), Math.floor((l.z + l.r + 34) / T)] as [number, number, number, number])];
/** Terrain around the viewer, built in a worker. Tiles are made once and stay; chunks come and go with the viewer. */
export class Terrain {
  tiles = new Map<string, Tile>(); private worker: Worker; private jobs = new Map<number, (d: any) => void>(); private id = 0;
  constructor(private stage: Stage, private mat: StandardMaterial) {
    this.worker = new Worker(new URL('./chunk.worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = e => { const f = this.jobs.get(e.data.id); this.jobs.delete(e.data.id); f?.(e.data); };
    for (const [a, b, c, d] of LAND) for (let z = c; z <= d; z++) for (let x = a; x <= b; x++) if (!this.tiles.has(x + ',' + z)) this.tiles.set(x + ',' + z, { x, z, busy: false, open: false, cells: Array.from({ length: K * K }, (_, i) => ({ cx: x * K + i % K, cz: z * K + (i / K | 0), lod: -1, want: -1, busy: false })) });
    this.underside(0, 0, islandR); this.underside(VERD.x, VERD.z, verdR, 11); for (const l of FAR) this.underside(l.x, l.z, a => farR(l, a), 11, l.base - 24);
  }
  private ask(o: { cx: number; cz: number; n: number; k?: number }, f: (d: any) => void) { this.jobs.set(++this.id, f); this.worker.postMessage({ id: this.id, ...o }); }
  private build(d: any, name: string) { const m = new Mesh(name, this.stage.scene), v = new VertexData(); v.positions = d.P; v.normals = d.Q; v.colors = d.C; v.indices = d.I; v.applyToMesh(m); m.hasVertexAlpha = false; m.material = this.mat; m.receiveShadows = true; m.isPickable = false; m.freezeWorldMatrix(); return m; }
  private drop(c: Cell) { if (!c.mesh) return; this.stage.uncast(c.mesh); c.mesh.dispose(); c.mesh = undefined; c.lod = c.want = -1; }
  /** The founder has changed the ground here: the worker learns of it, and everything around is built again. */
  dig(at: { x: number; z: number; r: number }[]) {
    this.worker.postMessage({ lands: structuredClone(lands) }); const hit = (cx: number, cz: number, S: number) => at.some(a => Math.abs((cx + .5) * S - a.x) < a.r + S / 2 + 3 && Math.abs((cz + .5) * S - a.z) < a.r + S / 2 + 3);
    for (const t of this.tiles.values()) { if (!t.empty && hit(t.x, t.z, T)) t.stale = true; for (const c of t.cells) if (!c.empty && hit(c.cx, c.cz, CHUNK)) c.stale = true; }
  }
  update(x: number, z: number, view: number) {
    const L: [number, () => void][] = [];
    for (const t of this.tiles.values()) {
      if (t.empty) continue; const d = Math.hypot(Math.max(Math.abs((t.x + .5) * T - x) - T / 2, 0), Math.max(Math.abs((t.z + .5) * T - z) - T / 2, 0));
      if ((!t.big || t.stale) && !t.busy) L.push([d + 90, () => { t.busy = true; t.stale = false; this.ask({ cx: t.x, cz: t.z, n: BIG, k: K }, r => { t.busy = false; if (r.empty) { t.empty = true; return; } t.big?.dispose(); t.big = this.build(r, 'land'); t.big.setEnabled(!t.open); }); }]);
      const near = d < (t.open ? 130 : 105); if (!near) { if (t.open && t.big) { t.open = false; t.big.setEnabled(true); } if (!t.open) t.cells.forEach(c => this.drop(c)); if (t.big) t.big.isVisible = d < view; continue; }
      let ready = true; for (const c of t.cells) { if (c.empty) continue; const q = Math.hypot((c.cx + .5) * CHUNK - x, (c.cz + .5) * CHUNK - z); c.want = q < (c.lod === 0 ? 175 : 150) ? 0 : 1; if (!c.mesh) ready = false; if (!c.busy && (c.lod !== c.want || c.stale)) L.push([q, () => { const want = c.want; c.busy = true; c.stale = false; this.ask({ cx: c.cx, cz: c.cz, n: RES[want] }, r => { c.busy = false; if (r.empty) { c.empty = true; return; } if (c.want < 0) return; const m = this.build(r, 'chunk'); m.setEnabled(t.open || !t.big); if (c.mesh) { this.stage.uncast(c.mesh); c.mesh.dispose(); } c.mesh = m; c.lod = want; { const P = r.P as Float32Array; let a = 1e9, b = -1e9; for (let i = 1; i < P.length; i += 3) { if (P[i] < a) a = P[i]; if (P[i] > b) b = P[i]; } if (b - a > 11) this.stage.cast(m); } /* gentle ground shades itself by its slope; only cliffs and steep banks throw a shadow */ }); }]); }
      if (ready && !t.open) { t.open = true; t.cells.forEach(c => c.mesh?.setEnabled(true)); t.big?.setEnabled(false); }
    }
    if (!L.length) return; L.sort((a, b) => a[0] - b[0]); for (const [, f] of L.slice(0, Math.max(0, 6 - this.jobs.size))) f();
  }
  get count() { let n = 0; for (const t of this.tiles.values()) n += t.open ? t.cells.filter(c => c.mesh).length : t.big ? 1 : 0; return n; }
  get settled() { return this.jobs.size === 0 && [...this.tiles.values()].every(t => t.empty || (t.big && !t.stale && (!t.open || t.cells.every(c => c.empty || (c.lod === c.want && !c.stale))))); }
  /** Hanging rock below a rim, seen from the air. */
  private underside(X: number, Z: number, edge: (a: number) => number, flare = 0, up = 0) {
    const A = 128, K = 14, P: number[] = [], I: number[] = [], C: number[] = [], N: number[] = [];
    for (let k = 0; k <= K; k++) for (let a = 0; a <= A; a++) { const t = k / K, th = a / A * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), R = edge(th) - 1, n = fbm2(c * 5 + 3, s * 5 + t * 3, 4, 31), r = (R + 3) * Math.pow(k === K ? 0 : 1 - t * 0.96, 0.62) * (1 + n * 0.16 * Math.sin(t * 3.1)) + (k ? flare * 1.3 * (1 - t) : 2 + flare * .3); P.push(X + c * r, k ? up - 26 - t * 215 - Math.abs(n) * 50 * t : Math.max(heightAt(X + c * (R - 1), Z + s * (R - 1)) - 22, -34), Z + s * r); C.push(0, 0, 0.3, 0.72 - 0.3 * t); }
    for (let k = 0; k < K; k++) for (let a = 0; a < A; a++) { const i = k * (A + 1) + a, j = i + A + 1; I.push(i, i + 1, j, i + 1, j + 1, j); }
    VertexData.ComputeNormals(P, I, N, { useRightHandedSystem: true }); for (let i = 0; i < N.length; i += 3) { const y = N[i + 1] - 1.1, l = Math.hypot(N[i], y, N[i + 2]) || 1; N[i] /= l; N[i + 1] = y / l; N[i + 2] /= l; } /* it faces the abyss, so the sun never streaks it */ const m = new Mesh('underside', this.stage.scene), v = new VertexData(); v.positions = P; v.indices = I; v.normals = N; v.colors = C; v.applyToMesh(m); m.hasVertexAlpha = false; m.material = this.mat; m.freezeWorldMatrix(); m.isPickable = false;
  }
}
