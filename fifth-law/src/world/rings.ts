import { CreateTorus } from '@babylonjs/core/Meshes/Builders/torusBuilder';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { World } from './world';
import type { P3 } from '../data/content';
import { energy, Spr, Strip } from '../rendering/fx';
import { G } from '../rendering/globals';
import { damp, smooth, V3 } from '../core/math';
/** Flight course: three pooled ring meshes slide along any list of points. Used by the first flight and by every race. */
export class RingCourse {
  on = false; next = 0; pts: Vector3[] = []; private dirs: Vector3[] = []; private pool: Mesh[] = []; private swirl: Strip; private pulse = 0; private last = V3(); gold = false;
  constructor(private w: World) { for (let i = 0; i < 3; i++) { const m = CreateTorus('ring', { diameter: 11.4, thickness: .36, tessellation: 56 }, w.stage.scene), n = m.getTotalVertices(); m.setVerticesData('uv', new Float32Array(n * 2).map((_, k) => (k & 1 ? 0 : 1.6))); m.setVerticesData('uv2', new Float32Array(n * 2)); m.setVerticesData('color', new Float32Array(n * 4).map((_, k) => (i === 1 ? [1, .80, .34, 1] : [.42, .86, 1, 1])[k & 3])); m.hasVertexAlpha = false; m.material = w.mats.prop; m.isPickable = false; m.setEnabled(false); this.pool.push(m); } const am = energy(w.stage, 'air'); am.setFloat('k', 1.3); this.swirl = new Strip(w.stage, am, 60, 2); }
  start(list: readonly P3[], from = 0) { this.pts = list.map(p => V3(...p)); this.dirs = this.pts.map((_, i) => this.pts[Math.min(i + 1, list.length - 1)].subtract(this.pts[Math.max(i - 1, 0)]).normalize()); this.on = from < list.length; this.next = from; this.last.setAll(1e6); }
  stop() { this.on = false; }
  get at() { return this.on ? this.pts[this.next] ?? null : null; }
  /** Yaw a rider should face when starting. */
  heading(i = 0) { const d = this.dirs[i]; return Math.atan2(d.x, d.z); }
  /** True on the frame the active ring is crossed. Checks the path flown since the last frame, so speed never skips a ring. */
  pass(p: Vector3) { const c = this.at, a = this.last.clone(); this.last.copyFrom(p); if (!c) return false; let d = Vector3.Distance(c, p); if (Vector3.Distance(a, p) < 12) { const v = p.subtract(a), l = v.lengthSquared(), k = l ? Math.max(0, Math.min(1, Vector3.Dot(c.subtract(a), v) / l)) : 0; d = Math.min(d, Vector3.Distance(c, a.add(v.scale(k)))); } if (d > 7.8) return false; const D = this.dirs[this.next], u = Vector3.Cross(D, V3(0, 1, 0)).normalize(), v = Vector3.Cross(u, D); this.next++; this.pulse = 1; for (let i = 0; i < 40; i++) { const q = i / 40 * 6.283, e = u.scale(Math.cos(q)).add(v.scale(Math.sin(q))); this.w.fx.emit({ p: c.add(e.scale(5)), v: e.scale(6), life: 1.1, s0: .3, s1: .02, c: this.gold ? [2.6, 1.7, .6] : [.8, 1.9, 2.6], add: 1, spr: Spr.Spark, drag: 1.5 }); } if (this.next >= this.pts.length) this.on = false; return true; }
  update(dt: number) {
    const t = G.time; this.pulse += (0 - this.pulse) * damp(3, dt); this.pool.forEach((m, i) => { const k = this.next + i, on = this.on && k < this.pts.length; m.setEnabled(on); if (!on) return; const d = this.dirs[k]; m.position.copyFrom(this.pts[k]); m.rotation.set(Math.PI / 2 - Math.asin(d.y), Math.atan2(d.x, d.z), 0); m.scaling.setAll(i ? .84 - .16 * i : 1 + Math.sin(t * 3) * .025); });
    const m = this.pool[0], c = this.at; if (!c) { this.swirl.hide(); return; } m.computeWorldMatrix(true); const M = m.getWorldMatrix(); this.swirl.set((u, o) => { const a = u * 5.6 + t * 1.8; Vector3.TransformCoordinatesFromFloatsToRef(Math.cos(a) * 5.7, Math.sin(u * 9 + t * 2) * .7, Math.sin(a) * 5.7, M, o); }, u => .55 * Math.sin(u * 3.14), u => Math.sin(u * 3.14), .3, V3(0, 1, 0)); this.w.fx.sprite(c.x, c.y, c.z, 7, this.gold ? [1.1, .7, .2] : [.3, .8, 1.2], .14 + smooth(-1, 1, Math.sin(t * 2)) * .06, Spr.Puff, 1);
    // a dotted light path shows the way to the ring after this one
    const n = this.pts[this.next + 1]; if (n) for (let i = 1; i < 7; i++) { const k = (i + (t * 1.4) % 1) / 7; this.w.fx.sprite(c.x + (n.x - c.x) * k, c.y + (n.y - c.y) * k, c.z + (n.z - c.z) * k, .75, [1.6, 1.4, .7], .5 * Math.sin(k * 3.14), Spr.Puff, 1); }
  }
}
