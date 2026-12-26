import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Stage } from '../rendering/stage';
import { CHUNK, heightAt, islandR } from './layout';
import { fbm2 } from '../core/math';
interface Cell { cx: number; cz: number; lod: number; want: number; mesh?: Mesh; empty?: boolean; busy: boolean }
const RES = [32, 12]; // quads per side for each detail level
/** Streams terrain chunks around the viewer: worker-built, two detail levels, unloaded beyond view range. */
export class Terrain {
  cells = new Map<string, Cell>(); private worker: Worker; private jobs = new Map<number, Cell>(); private id = 0; loaded = 0;
  constructor(private stage: Stage, private mat: StandardMaterial) {
    this.worker = new Worker(new URL('./chunk.worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = e => this.receive(e.data); this.underside();
  }
  private receive(d: any) {
    const c = this.jobs.get(d.id); this.jobs.delete(d.id); if (!c) return; c.busy = false; if (d.empty) { c.empty = true; c.lod = c.want; return; }
    if (!this.cells.has(c.cx + ',' + c.cz)) return;
    const m = new Mesh('chunk', this.stage.scene), v = new VertexData(); v.positions = d.P; v.normals = d.Q; v.colors = d.C; v.indices = d.I; v.applyToMesh(m); m.hasVertexAlpha = false; m.material = this.mat; m.receiveShadows = true; m.isPickable = false; m.freezeWorldMatrix();
    if (c.mesh) { this.stage.uncast(c.mesh); c.mesh.dispose(); } else this.loaded++; c.mesh = m; c.lod = c.want; this.stage.cast(m);
  }
  update(x: number, z: number, view: number) {
    const R = Math.ceil(view / CHUNK), px = Math.floor(x / CHUNK), pz = Math.floor(z / CHUNK), B = 6;
    for (let j = Math.max(-B, pz - R); j <= Math.min(B - 1, pz + R); j++) for (let i = Math.max(-B, px - R); i <= Math.min(B - 1, px + R); i++) { const k = i + ',' + j; if (!this.cells.has(k)) this.cells.set(k, { cx: i, cz: j, lod: -1, want: -1, busy: false }); }
    const L: [number, Cell][] = [];
    for (const [k, c] of this.cells) { const d = Math.hypot((c.cx + 0.5) * CHUNK - x, (c.cz + 0.5) * CHUNK - z); if (d > view + 2 * CHUNK) { if (c.mesh) { this.stage.uncast(c.mesh); c.mesh.dispose(); this.loaded--; } this.cells.delete(k); continue; } c.want = d < (c.lod === 0 ? 190 : 165) ? 0 : 1; if (!c.empty && !c.busy && c.lod !== c.want) L.push([d, c]); }
    L.sort((a, b) => a[0] - b[0]); for (const [, c] of L.slice(0, Math.max(0, 6 - this.jobs.size))) { c.busy = true; this.jobs.set(++this.id, c); this.worker.postMessage({ id: this.id, cx: c.cx, cz: c.cz, n: RES[c.want] }); }
  }
  get count() { let n = 0; for (const c of this.cells.values()) if (!c.empty) n++; return n; }
  get settled() { return this.jobs.size === 0 && [...this.cells.values()].every(c => c.empty || c.lod === c.want); }
  /** Hanging rock below the rim, seen from the air. */
  private underside() {
    const A = 128, K = 14, P: number[] = [], I: number[] = [], C: number[] = [], N: number[] = [];
    for (let k = 0; k <= K; k++) for (let a = 0; a <= A; a++) { const t = k / K, th = a / A * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), R = islandR(th) - 1, n = fbm2(c * 5 + 3, s * 5 + t * 3, 4, 31), r = (R + 3) * Math.pow(1 - t * 0.96, 0.62) * (1 + n * 0.16 * Math.sin(t * 3.1)) + (k ? 0 : 2); P.push(c * r, k ? -26 - t * 215 - Math.abs(n) * 50 * t : Math.max(heightAt(c * (R - 1), s * (R - 1)) - 22, -34), s * r); C.push(0, 0, 0.3, 0.95 - 0.35 * t); }
    for (let k = 0; k < K; k++) for (let a = 0; a < A; a++) { const i = k * (A + 1) + a, j = i + A + 1; I.push(i, i + 1, j, i + 1, j + 1, j); }
    VertexData.ComputeNormals(P, I, N, { useRightHandedSystem: true }); const m = new Mesh('underside', this.stage.scene), v = new VertexData(); v.positions = P; v.indices = I; v.normals = N; v.colors = C; v.applyToMesh(m); m.hasVertexAlpha = false; m.material = this.mat; m.freezeWorldMatrix(); m.isPickable = false;
  }
}
