import { Beat } from '../rendering/globals';
import '@babylonjs/loaders/glTF/2.0/glTFLoader';
import { LoadAssetContainerAsync } from '@babylonjs/core/Loading/sceneLoader';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { asset, type Stage } from '../rendering/stage';
import type { Model } from '../core/assets';
import type { World } from '../world/world';
import { waterLevel } from '../characters/player';
import { clamp, damp, V3, wrapPi } from '../core/math';
import { BeastBody, SPEC, type Kind } from './beast';
type Dye = [number, number, number];
/** Several bodies from one file: the shapes are shared on the GPU, each body has its own skeleton. */
export async function loadHerd(stage: Stage, file: string, n: number): Promise<Model[]> {
  const c = await LoadAssetContainerAsync(asset(file), stage.scene, { pluginExtension: '.glb' }), out: Model[] = [];
  for (let i = 0; i < n; i++) {
    const e = c.instantiateModelsToScene(x => x, false, { doNotInstantiate: true }), root = e.rootNodes[0] as TransformNode, all = root.getDescendants(false) as TransformNode[], meshes = all.filter(x => (x as Mesh).getTotalVertices?.() > 0) as Mesh[], joints: Model['joints'] = {}, rest: Model['rest'] = {}; for (const x of all) if (!(meshes as TransformNode[]).includes(x)) { joints[x.name] = x; rest[x.name] = x.position.clone(); }
    for (const m of meshes) { m.hasVertexAlpha = false; m.isPickable = false; m.receiveShadows = true; m.alwaysSelectAsActiveMesh = !!m.skeleton; } const low = (m: Mesh) => m.name.endsWith('_lo'), lows = meshes.filter(low); for (const m of lows) m.layerMask = 0x10000000;
    root.setEnabled(false); out.push({ root, meshes: meshes.filter(m => !low(m)), joints, rest, anchors: {}, inks: [], lows }); await new Promise(r => setTimeout(r, 0));
  }
  return out;
}
const src = new WeakMap<Mesh, Float32Array>();
/** Repaints a coat from its original colours. Saddle and bridle keep theirs. */
export function coat(m: Model, d: Dye) { for (const x of [...m.meshes, ...m.lows]) { if (x.name.includes('tack')) continue; let c = src.get(x); if (!c) { x.makeGeometryUnique(); c = new Float32Array(x.getVerticesData('color')!); src.set(x, c); } const n = c.length / x.getTotalVertices(), o = new Float32Array(c); for (let i = 0; i < o.length; i += n) for (let a = 0; a < 3; a++) o[i + a] = Math.min(1, c[i + a] * d[a]); x.setVerticesData('color', o, false, n); } for (const x of m.inks) { const s = [...m.meshes, ...m.lows].find(q => q.name + '_ink' === x.name); if (s && !x.name.includes('tack')) s.geometry!.applyToMesh(x); } }
/** Gives an animal a coat of its own: shadow, body and highlight follow its light and dark marks. Eyes, nose and hooves stay dark. */
export function paint(m: Model, [lo, mid, hi]: number[][]) { coat(m, [1, 1, 1]); for (const x of [...m.meshes, ...m.lows]) { if (x.name.includes('tack')) continue; const c = src.get(x)!, n = c.length / x.getTotalVertices(), o = new Float32Array(c); for (let i = 0; i < o.length; i += n) { const L = .3 * c[i] + .59 * c[i + 1] + .11 * c[i + 2], keep = Math.min(1, Math.max(0, (.17 - L) / .07)); for (let a = 0; a < 3; a++) { const u = L < .58 ? lo[a] + (mid[a] - lo[a]) * Math.min(1, Math.max(0, (L - .16) / .42)) : mid[a] + (hi[a] - mid[a]) * Math.min(1, (L - .58) / .34); o[i + a] = u + (c[i + a] - u) * keep; } } x.setVerticesData('color', o, false, n); } for (const x of m.inks) { const s = [...m.meshes, ...m.lows].find(q => q.name + '_ink' === x.name); if (s && !x.name.includes('tack')) s.geometry!.applyToMesh(x); } }
const tack = (m: Model, on: boolean) => [...m.meshes, ...m.lows, ...m.inks].forEach(x => { if (x.name.includes('tack')) x.setEnabled(on); });
/** A four-legged body that moves over the island: steers around trouble, follows the slope, leaps and swims. */
export class Animal {
  private beat = new Beat(); pos = V3(); yaw = 0; v = 0; vy = 0; aloft = false; on = false; private want = 0; private pitch = 0; private turn = 0; private dodge = 0; private rot = new Quaternion(); wet = 0; saddled = true;
  constructor(public w: World, public model: Model, public kind: Kind, public scale: number, public body = new BeastBody(model, kind, scale)) { model.root.rotationQuaternion = new Quaternion(); }
  get size() { return this.scale * SPEC[this.kind].size; }
  gear(on: boolean) { if (on !== this.saddled) { this.saddled = on; tack(this.model, on); } }
  place(x: number, z: number, yaw = this.yaw, y = 200) { this.pos.set(x, y === 200 ? this.w.col.ground(x, z, 60, 0) : this.w.col.ground(x, z, y), z); this.yaw = yaw; this.v = this.vy = 0; this.aloft = false; }
  leap(v: number) { if (this.aloft) return; this.vy = v; this.aloft = true; this.pos.y += .05; }
  /** Can this animal put its feet there? */
  safe(x: number, z: number, wade = .5) { const c = this.w.col, g = c.ground(x, z, this.pos.y + .3, 1.1); if (g < -40 || Math.abs(g - this.pos.y) > 1.7 + this.size * .3) return false; return waterLevel(x, z) - g < wade * this.size; }
  /** One step of movement. yaw = wanted direction, or null to stand. */
  go(dt: number, yaw: number | null, speed: number, o: { rate?: number; accel?: number; swim?: boolean; free?: boolean } = {}) {
    const p = this.pos, c = this.w.col, S = this.size, rate = o.rate ?? 2.6; let sp = yaw === null ? 0 : speed;
    if (yaw !== null && sp > .05 && !o.free) { const r = 1.2 * S + this.v * .45 + .5, ok = (a: number) => { const x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, q = { x, y: p.y + .3, z }; return this.safe(x, z, o.swim ? 9 : .5) && !(c.resolve(q, Math.min(.35 * S, .9), 1.2 * S) && Math.hypot(q.x - x, q.z - z) > .25); }; let a = yaw; if (!ok(a)) { let found = false; for (const k of [.5, 1, 1.6, 2.3, 3.1]) { for (const s of this.dodge >= 0 ? [1, -1] : [-1, 1]) if (ok(yaw + k * s)) { a = yaw + k * s; this.dodge = s; found = true; break; } if (found) break; } if (!found) sp = 0; } yaw = a; }
    let e = 0; if (yaw !== null) { e = wrapPi(yaw - this.yaw); const st = clamp(e * 3.4, -rate, rate); this.turn += (st - this.turn) * damp(7, dt); } else this.turn *= 1 - damp(6, dt); this.yaw = wrapPi(this.yaw + this.turn * dt); if (Math.abs(e) > 1.2 && !o.free) sp *= .4;
    this.want += (sp - this.want) * damp(o.accel ?? 2.4, dt); this.v = this.want; if (this.v < .02) this.v = 0; const ox = p.x, oz = p.z; p.x += Math.sin(this.yaw) * this.v * dt; p.z += Math.cos(this.yaw) * this.v * dt; const q = { x: p.x, y: p.y + .25, z: p.z }; if (c.resolve(q, Math.min(.42 * S, .95), 1.3 * S)) { p.x = q.x; p.z = q.z; const real = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, .001); if (real < this.v * .6) this.v = this.want += (real - this.want) * .35; /* legs never run on the spot */ }
    const g = c.ground(p.x, p.z, p.y + .1, .7), wl = waterLevel(p.x, p.z), float = wl - g > .85 * S; if (!this.aloft && (g < p.y - 2.4 || g > p.y + 1.6) && !float) { p.x = ox; p.z = oz; this.v = this.want = 0; }
    if (this.aloft) { this.vy -= 15 * dt; p.y += this.vy * dt; const f = float ? wl - .75 * S : g; if (this.vy < 0 && p.y <= f) { p.y = f; this.aloft = false; this.body.land(-this.vy); this.vy = 0; } } else if (float) p.y += (wl - .75 * S - p.y) * damp(6, dt); else p.y += (this.w.col.ground(p.x, p.z, p.y + .1, .7) - p.y) * damp(14, dt);
    const was = this.wet; this.wet = float ? 1 : Math.max(0, this.wet - dt * .4); if (was > .6 && this.wet <= .6) this.body.shake(); const P = this.body.p; P.swim = float ? 1 : 0; P.air = this.aloft ? 1 : 0; P.vy = this.vy; P.speed = this.v; P.turn = this.turn; void e;
  }
  /** Look at a point in the world, or nowhere. */
  look(t: Vector3 | null) { if (!t) { this.body.p.look = null; return; } const s = Math.sin(this.yaw), c = Math.cos(this.yaw), dx = t.x - this.pos.x, dz = t.z - this.pos.z; this.body.p.look = V3(dx * c - dz * s, t.y - this.pos.y, dx * s + dz * c); }
  /** Places and animates the body; far away nothing is computed. */
  draw(dt: number, eye: Vector3, far = 95) {
    const r = this.model.root, d2 = Vector3.DistanceSquared(this.pos, eye), R = far * (.6 + .4 * Math.min(1.2, this.size)), on = this.on && d2 < R * R; r.setEnabled(on); if (!on) return; const p = this.pos, s = Math.sin(this.yaw), c = Math.cos(this.yaw), S = this.size, G = (x: number, z: number) => this.w.col.ground(p.x + x * c + z * s, p.z - x * s + z * c, p.y + .3, .6), flat = this.aloft || this.body.p.swim > 0, k = .55 * S, sl = flat ? 0 : clamp((G(0, k) - G(0, -k)) / (2 * k), -.6, .6); this.pitch += ((this.aloft ? 0 : -Math.atan(sl) * .85) - this.pitch) * damp(9, dt); const tn = Math.tan(-this.pitch);
    Quaternion.RotationYawPitchRollToRef(this.yaw, this.pitch, 0, this.rot); r.position.copyFrom(p); r.rotationQuaternion!.copyFrom(this.rot); const b = this.beat.step(dt, p, d2, S); if (b) this.body.update(b, flat || d2 > 45 * 45 ? undefined : (x, z) => G(x, z) - p.y - z * tn);
  }
  /** Where a rider's hips go, in the world. */
  seat(out: Vector3, down: number) { this.body.saddle(out); out.y -= down; out.rotateByQuaternionToRef(this.rot, out); return out.addInPlace(this.pos); }
  get rotation() { return this.rot; }
  get turning() { return this.turn; }
}
