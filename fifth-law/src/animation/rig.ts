import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Model } from '../core/assets';
import { clamp, fromTo } from '../core/math';
const q0 = new Quaternion(), q1 = new Quaternion(), a = new Vector3(), b = new Vector3(), c = new Vector3(), d = new Vector3(), e = new Vector3();
/** Rest pose joints carry translation only, so every local rotation is expressed in model axes. World here = model space. */
export class Rig {
  node: Record<string, TransformNode>; rest: Record<string, Vector3>; q: Record<string, Quaternion> = {}; par: Record<string, string | null> = {}; wq: Record<string, Quaternion> = {}; wp: Record<string, Vector3> = {}; order: string[] = [];
  constructor(public model: Model) {
    this.node = model.joints; this.rest = model.rest;
    for (const [n, t] of Object.entries(this.node)) { if (n === '__root__' || !this.rest[n]) continue; t.rotationQuaternion ??= new Quaternion(); this.q[n] = t.rotationQuaternion; const p = t.parent?.name; this.par[n] = p && this.rest[p] && p !== '__root__' ? p : null; this.wq[n] = new Quaternion(); this.wp[n] = new Vector3(); }
    const seen = new Set<string>(), visit = (n: string) => { if (seen.has(n)) return; const p = this.par[n]; if (p) visit(p); seen.add(n); this.order.push(n); }; Object.keys(this.q).forEach(visit);
  }
  /** Euler rotation in model axes: x pitch (forward positive), y yaw, z roll. */
  set(n: string, x: number, y = 0, z = 0) { Quaternion.RotationYawPitchRollToRef(y, x, z, this.q[n]); }
  mul(n: string, x: number, y = 0, z = 0) { Quaternion.RotationYawPitchRollToRef(y, x, z, q0); this.q[n].multiplyInPlace(q0); }
  /** Forward kinematics for one joint (parents must be current). */
  fk(n: string) { const p = this.par[n], t = this.node[n]; if (!p) { this.wq[n].copyFrom(this.q[n]); this.wp[n].copyFrom(t.position); return; } this.wq[p].multiplyToRef(this.q[n], this.wq[n]); t.position.rotateByQuaternionToRef(this.wq[p], this.wp[n]); this.wp[n].addInPlace(this.wp[p]); }
  fkAll() { for (const n of this.order) this.fk(n); }
  /** Two-bone IK in model space. pole = direction the middle joint should bend toward. */
  ik(up: string, mid: string, end: string, target: Vector3, pole: Vector3, stretch = 0.995) {
    const R = this.rest, l1 = R[mid].length(), l2 = R[end].length(), S = this.wp[up]; target.subtractToRef(S, a); let L = a.length(); const M = (l1 + l2) * stretch; if (L > M) { a.scaleInPlace(M / L); L = M; } L = Math.max(L, Math.abs(l1 - l2) + 0.01); a.normalize();
    const cs = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), sn = Math.sqrt(1 - cs * cs); const k = Vector3.Dot(pole, a); pole.subtractToRef(a.scaleToRef(k, b), c); if (c.lengthSquared() < 1e-6) c.set(0, 0, 1); c.normalize();
    a.scaleToRef(cs * l1, d); c.scaleToRef(sn * l1, e); d.addInPlace(e); // upper direction * l1
    this.aim(up, mid, d); a.scaleToRef(L, e); e.subtractInPlace(d); this.fk(up); this.fk(mid); this.aim(mid, end, e); this.fk(mid); this.fk(end);
  }
  /** Rotate joint so that the rest offset toward `child` points along model-space direction dir. */
  aim(n: string, child: string, dir: Vector3) { const p = this.par[n]; b.copyFrom(this.rest[child]).normalize(); e.copyFrom(dir); if (p) { this.wq[p].conjugateToRef(q1); e.rotateByQuaternionToRef(q1, e); } const v = e.clone().normalize(); fromTo(b.clone(), v, this.q[n]); }
  /** Give a joint an absolute model-space orientation. */
  orient(n: string, x: number, y = 0, z = 0) { Quaternion.RotationYawPitchRollToRef(y, x, z, q0); const p = this.par[n]; if (p) { this.wq[p].conjugateToRef(q1); q1.multiplyToRef(q0, this.q[n]); } else this.q[n].copyFrom(q0); this.fk(n); }
}
/** Named scalar pose: blending any two states is just damping numbers toward their targets. */
export type Pose = Record<string, number>;
export const approach = (p: Pose, t: Pose, k: number) => { for (const n in t) p[n] = (p[n] ?? t[n]) + (t[n] - (p[n] ?? t[n])) * k; };
