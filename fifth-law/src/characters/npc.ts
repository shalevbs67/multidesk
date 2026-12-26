import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { NpcDef } from '../data/world';
import type { Collision } from '../world/collision';
import { clamp, damp, V3, wrapPi } from '../core/math';
import type { Humanoid } from './humanoid';
/** Townsfolk: stand at their post or walk a short daily loop, notice the player, face whoever speaks to them. */
export class Npc {
  pos: Vector3; yaw: number; speed = 0; talking = false; outline = true; private leg = 0; private wait = 0; private turn = 0; private home: number;
  constructor(public def: NpcDef, public body: Humanoid, private col: Collision) { this.pos = V3(def.x, col.ground(def.x, def.z, 40, 0), def.z); this.pos.y = col.ground(def.x, def.z, this.pos.y + 1); this.yaw = this.home = def.face; body.idleStyle = def.idle; if (!def.route) col.circle(def.x, def.z, 0.34, this.pos.y - 1, this.pos.y + 2); }
  update(dt: number, pl: Vector3, eye: Vector3) {
    const dx = pl.x - this.pos.x, dz = pl.z - this.pos.z, d = Math.hypot(dx, dz), far = Vector3.DistanceSquared(this.pos, eye) > 85 * 85, near = d < 4.2 && Math.abs(pl.y - this.pos.y) < 3; let want = 0, aim: number | null = null; const R = this.def.route;
    if (this.talking || (near && d < 2.4)) aim = Math.atan2(dx, dz); else if (R) { if (this.wait > 0) this.wait -= dt; else { const g = R[this.leg], gx = g[0] - this.pos.x, gz = g[1] - this.pos.z; if (Math.hypot(gx, gz) < 0.5) { this.leg = (this.leg + 1) % R.length; this.wait = this.leg % 2 ? 2.5 + Math.random() * 3 : 0; } else { aim = Math.atan2(gx, gz); want = 1.35; } } } else aim = this.home;
    if (aim !== null) { const e = wrapPi(aim - this.yaw), s = clamp(e * 5, -2.6, 2.6); this.turn += (s - this.turn) * damp(8, dt); this.yaw = wrapPi(this.yaw + (Math.abs(e) < 0.04 ? 0 : this.turn * dt)); if (Math.abs(e) > 1) want *= 0.25; } this.speed += (want - this.speed) * damp(5, dt); if (this.speed > 0.03) { this.pos.x += Math.sin(this.yaw) * this.speed * dt; this.pos.z += Math.cos(this.yaw) * this.speed * dt; this.col.resolve(this.pos, 0.3, 1.7); } this.pos.y += (this.col.ground(this.pos.x, this.pos.z, this.pos.y + 0.3) - this.pos.y) * damp(12, dt);
    const r = this.body.model.root; r.setEnabled(!far); if (far) return; const near2 = this.body.model.inks; if (near2) { const on = this.outline && Vector3.DistanceSquared(this.pos, eye) < 26 * 26; for (const o of near2) if (o.isEnabled(false) !== on) o.setEnabled(on); } r.position.copyFrom(this.pos); Quaternion.RotationYawPitchRollToRef(this.yaw, 0, 0, (r.rotationQuaternion ??= new Quaternion())); const s = Math.sin(this.yaw), c = Math.cos(this.yaw); this.body.talk += ((this.talking ? 1 : 0) - this.body.talk) * damp(4, dt); this.body.update({ dt, speed: this.speed, move: 'ground', turn: 0, vy: 0, look: near || this.talking ? V3(dx * c - dz * s, pl.y + 1.6 - this.pos.y, dx * s + dz * c) : null });
  }
}
