import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Rig } from '../animation/rig';
import type { Model } from '../core/assets';
import { clamp, damp, smooth, Spring, V3, wrapPi } from '../core/math';
import type { Particles } from '../rendering/fx';
import { Spr } from '../rendering/fx';
import type { Npc } from './npc';
const tmp = V3();
/** The tamer's white-blue fox. Sits beside its keeper: breathing, plume tail, alert ears, eyes on the player. */
export class Fox {
  private r: Rig; private t = Math.random() * 9; private yaw = new Spring(38, 9); private pitch = new Spring(38, 9); private tail = [0, 1, 2, 3].map(i => new Spring(24 - i * 3, 5.5 - i * 0.5)); private blink = 2; private twitch = [1.5, 3.2]; private glance = 0; private glanceT = 3; private joy = 0; pos = V3(); face = 0;
  constructor(public model: Model, scale = 1.06) { this.r = new Rig(model); model.root.scaling.setAll(scale); }
  /** Sit at a local offset (x to the keeper's left, z forward). */
  update(dt: number, keeper: Npc, player: Vector3, x = 0.66, z = 0.10) {
    const root = this.model.root, on = keeper.body.model.root.isEnabled(); root.setEnabled(on); if (!on) return; const s = Math.sin(keeper.yaw), c = Math.cos(keeper.yaw); this.pos.set(keeper.pos.x + x * c + z * s, keeper.pos.y, keeper.pos.z - x * s + z * c); this.face = keeper.yaw - 0.12; root.position.copyFrom(this.pos); Quaternion.RotationYawPitchRollToRef(this.face, 0, 0, (root.rotationQuaternion ??= new Quaternion()));
    const r = this.r; this.t += dt; const t = this.t, dx = player.x - this.pos.x, dz = player.z - this.pos.z, d = Math.hypot(dx, dz), near = d < 7; this.joy += ((near && d < 3.4 ? 1 : 0) - this.joy) * damp(1.6, dt); const j = this.joy, br = Math.sin(t * (2.1 + j * 1.2));
    if ((this.glanceT -= dt) < 0) { this.glanceT = 2.2 + Math.random() * 4; this.glance = (Math.random() - 0.5) * 1.5; } const wy = near ? clamp(wrapPi(Math.atan2(dx, dz) - this.face), -1.25, 1.25) : this.glance, wx = near ? clamp(-Math.atan2(player.y + 1.6 - this.pos.y - 1.1, Math.max(d, 0.6)), -0.5, 0.3) : 0.04; const hy = this.yaw.step(wy, dt), hx = this.pitch.step(wx, dt);
    r.set('body', 0.010 * br, 0, 0.012 * Math.sin(t * 0.7)); r.set('chest', -0.016 * br, hy * 0.12, 0); r.set('neck', hx * 0.35 - 0.012 * br, hy * 0.33, 0); r.set('head', hx * 0.65, hy * 0.50, 0.10 * Math.sin(t * 0.43) + 0.16 * j * Math.sin(t * 0.9)); for (const n of r.order) r.fk(n);
    for (let i = 0; i < 4; i++) r.set('tail' + i, 0.03 * Math.sin(t * 1.3 - i * 0.7) - 0.05 * i * j, this.tail[i].step(Math.sin(t * (1.1 + j * 2.4) - i * 0.75) * (0.10 + 0.05 * i) * (1 + j), dt), 0);
    for (let e = 0; e < 2; e++) { const k = 'LR'[e], m = e ? -1 : 1; if ((this.twitch[e] -= dt) < -0.22) this.twitch[e] = 1.5 + Math.random() * 5; const tw = this.twitch[e] < 0 ? Math.sin(-this.twitch[e] / 0.22 * 6.28) : 0; r.set('ear' + k, -0.06 * j + tw * 0.12, m * (0.10 * tw - hy * m * 0.10), -m * (0.05 + 0.18 * Math.abs(tw))); }
    if ((this.blink -= dt) < -0.2) this.blink = 1.8 + Math.random() * 4; const b = this.blink < 0 ? Math.sin(-this.blink / 0.2 * Math.PI) : 0; for (const k of 'LR') r.node['eye' + k].scaling.y = 1 - 0.92 * b - 0.22 * j * (1 - b);
  }
}
/** Signature hand props from the concept: the researcher's floating orb and the merchant's spinning coin. */
export class Trinket {
  private t = 0; private e = 0;
  constructor(private mesh: Mesh, private who: Npc, private kind: 'orb' | 'coin', private fx: Particles) { mesh.rotationQuaternion = null; }
  /** Vertical position of the tossed coin above the palm for a clock value; the hand pose uses the same clock. */
  static toss(t: number) { const k = (t % 2.4) / 2.4; return k < 0.55 ? 0 : 4 * ((k - 0.55) / 0.45) * (1 - (k - 0.55) / 0.45); }
  update(dt: number) {
    const b = this.who.body, on = b.model.root.isEnabled() && b.talk < 0.85; this.mesh.setEnabled(on); if (!on) return; this.t += dt; const h = b.rig.wp.handR, y = this.who.yaw, s = Math.sin(y), c = Math.cos(y), P = this.who.pos; tmp.set(h.x - 0.05, h.y, h.z + 0.10); const m = this.mesh.position, k = 1 - smooth(0, 0.6, b.talk);
    m.set(P.x + tmp.x * c + tmp.z * s, P.y + tmp.y, P.z - tmp.x * s + tmp.z * c); if (this.kind === 'orb') { m.y += 0.26 + 0.025 * Math.sin(this.t * 1.5); this.mesh.rotation.set(0.12 * Math.sin(this.t * 0.8), this.t * 0.9, 0.1 * Math.cos(this.t * 0.7)); this.mesh.scaling.setAll(Math.max(k, 0.001) * (1 + 0.03 * Math.sin(this.t * 3)));
      if ((this.e += dt * 9) > 1) { this.e = 0; const a = Math.random() * 6.28; this.fx.emit({ p: V3(m.x + Math.cos(a) * 0.2, m.y - 0.1 + Math.random() * 0.2, m.z + Math.sin(a) * 0.2), v: V3(-Math.sin(a) * 0.25, 0.18, Math.cos(a) * 0.25), life: 0.9, s0: 0.035, s1: 0.0, c: [0.7, 1.5, 2.6], add: 1, spr: Spr.Spark }); } }
    else { const q = Trinket.toss(b.t); m.y += 0.05 + 0.42 * q; this.mesh.rotation.set(q > 0.01 ? this.t * 19 : 0.15, 0.4, 0); this.mesh.scaling.setAll(Math.max(k, 0.001) * 0.72); }
  }
}
