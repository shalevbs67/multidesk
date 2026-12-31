import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Model } from '../core/assets';
import type { World } from '../world/world';
import { Rig } from '../animation/rig';
import { clamp, damp, lerp, smooth, Spring, V3, wrapPi } from '../core/math';
const R = Math.random, TAU = Math.PI * 2;
/** Everything a small bird does with its body: hop, peck, preen, look about with quick turns of the head, spread, beat and fold its wings, dance. */
export class BirdBody {
  r: Rig; /** 0 folded, 1 spread */ open = 0; beat = 0; peck = 0; dance = 0; call = 0; hop = 0; /** nose up or down in the air */ tilt = 0; roll = 0; glide = 0; /** great wings beat slowly */ slow = 1; private ph = R() * 6; private t = R() * 20; private o = 0; private look = { y: 0, x: 0, t: 0 }; private hy = new Spring(260, 24); private hx = new Spring(220, 22); private pk = 0; private dn = 0; private blink = 2; private fluff = 4; private y0: number;
  constructor(public model: Model, public scale = 1) { this.r = new Rig(model); this.y0 = this.r.node.body.position.y; model.root.scaling.setAll(scale); }
  update(dt: number, target: Vector3 | null = null) {
    const r = this.r, eq = (a: number, b: number, k: number) => a + (b - a) * damp(k, dt); this.t += dt; this.o = eq(this.o, this.open, 9); this.pk = eq(this.pk, this.peck, 7); this.dn = eq(this.dn, this.dance, 4); const o = smooth(0, 1, this.o), t = this.t, fly = this.open; this.ph += dt * (this.beat ? this.beat : 0) * this.slow * TAU * (1 - this.glide);
    // quick glances, held still in between, as birds do
    const L = this.look; if ((L.t -= dt) < 0) { L.t = .35 + R() * 1.6; L.y = (R() - .5) * 2.2; L.x = (R() - .6) * .5; } let wy = L.y, wx = L.x; if (target && R() > .002) { wy = clamp(Math.atan2(target.x, target.z), -1.5, 1.5); wx = clamp(-Math.atan2(target.y, Math.hypot(target.x, target.z)), -.6, .6); } if (fly) { wy *= .15; wx *= .15; } const hy = this.hy.step(wy, dt), hx = this.hx.step(wx, dt);
    const s = Math.sin(this.ph), c = Math.cos(this.ph), bob = this.hop * Math.sin(Math.PI * this.hop), pk = this.pk, dip = pk * (.55 + .45 * Math.sin(t * 9)), dn = this.dn, dk = Math.sin(t * 5.2);
    r.node.body.position.y = this.y0 + (Math.sin(t * 2.3) * .002 - .012 * bob) * (1 - o) + (o > .2 ? s * -.012 * o * (1 - this.glide) : 0) - dn * .015 * Math.abs(dk);
    r.set('root', 0, 0, 0); r.set('body', dip * .62 - .18 * (1 - o) * (1 - pk) - dn * .30 + this.tilt * o, dn * dk * .35, this.roll * o + dn * .12 * Math.sin(t * 2.6)); r.set('neck', dip * .75 + hx * .35 - .12 * (1 - pk) + o * .16, hy * .42, 0); r.set('head', dip * .30 + hx * .5 + .22 * (1 - o) * (1 - pk) - dn * .3 + o * .05, hy * .55, .10 * Math.sin(t * .7) * (1 - o)); this.call = Math.max(0, this.call - dt); r.set('jaw', this.call > 0 ? .42 * Math.abs(Math.sin(this.call * 11)) : pk > .5 ? .22 * Math.max(0, Math.sin(t * 9 + 1)) : 0);
    // ruffled feathers now and then
    this.fluff -= dt; if (this.fluff < 0) this.fluff = 6 + R() * 9; const fl = this.fluff < .5 && !fly ? Math.sin(this.fluff * 50) * .10 : 0, g = this.glide, up = lerp(s, .16, g), late = lerp(Math.sin(this.ph - .9), .10, g), sp = dn * (.55 + .25 * Math.abs(dk));
    for (const [k, d] of [['L', 1], ['R', -1]] as const) {
      const y0 = lerp(1.13, .10 - .16 * c * (1 - g), Math.max(o, sp * .75)), z0 = lerp(-.62, up * .72 + .06, Math.max(o, sp)) + fl; r.set('w0' + k, lerp(-.10, .10 * c * (1 - g), o), d * y0, d * z0); r.set('w1' + k, lerp(.10, .05, o), d * lerp(.62, .16 + .22 * (1 - late) * (1 - g), Math.max(o, sp * .85)), d * lerp(.10, late * .55, o));
      const tuck = smooth(.3, .9, o); r.set('leg' + k, -dip * .62 + .18 * (1 - o) * (1 - pk) + dn * .3 + tuck * 1.25 + bob * .6 * (1 - o), 0, dn * d * .05); r.set('foot' + k, tuck * -.5 - bob * .7 * (1 - o)); this.blink -= dt; if (this.blink < -.13) this.blink = 1.5 + R() * 4; r.node['eye' + k].scaling.y = this.blink < 0 ? .12 : 1;
    }
    r.set('tail', -.05 + .10 * dip + (1 - o) * .06 * Math.sin(t * 1.1) - dn * .55 + o * (.05 + .10 * -c * (1 - g)), dn * dk * .2, this.roll * -.5 * o);
  }
}
type Mode = 'sit' | 'ground' | 'fly';
/** A bird that moves: it hops on the ground, takes off, flies in a curve to a place and settles there. */
export class Bird {
  pos = V3(); yaw = 0; mode: Mode = 'sit'; on = false; body: BirdBody; private from = V3(); private mid = V3(); private to = V3(); private toYaw = 0; private k = 0; private T = 1; private hop = 0; private a = V3(); private b = V3(); private done: (() => void) | null = null; private last = V3(); private up = 0; /** circle in the air: middle, radius */ ring: { c: Vector3; r: number; a: number; s: number } | null = null; onFlap: (() => void) | null = null; private flapT = 0; look: Vector3 | null = null;
  constructor(public w: World, public model: Model, scale = 1) { this.body = new BirdBody(model, scale); model.root.rotationQuaternion = new Quaternion(); model.root.setEnabled(false); }
  place(p: Vector3, yaw = 0) { this.pos.copyFrom(p); this.yaw = yaw; this.mode = 'sit'; this.ring = null; this.body.open = this.body.beat = 0; this.done = null; }
  /** Flies to a point and lands facing the given way. */
  fly(p: Vector3, yaw = R() * 6.28, done: (() => void) | null = null, speed = 7.5, lift = 1) { this.from.copyFrom(this.pos); this.to.copyFrom(p); this.toYaw = yaw; const d = Vector3.Distance(this.from, p); Vector3.LerpToRef(this.from, p, .5, this.mid); this.mid.y = Math.max(this.from.y, p.y) + (1 + d * .16) * lift; const sx = (p.z - this.from.z) * .18, sz = -(p.x - this.from.x) * .18, q = R() < .5 ? 1 : -1; this.mid.x += sx * q; this.mid.z += sz * q; this.T = Math.max(.7, d * 1.08 / speed); this.k = 0; this.mode = 'fly'; this.ring = null; this.done = done; this.last.copyFrom(this.pos); }
  soar(c: Vector3, r: number, s = .55) { const a = Math.atan2(this.pos.x - c.x, this.pos.z - c.z); this.fly(V3(c.x + Math.sin(a + .8) * r, c.y, c.z + Math.cos(a + .8) * r), 0, () => { this.mode = 'fly'; this.ring = { c: c.clone(), r, a: a + .8, s }; }); }
  get busy() { return this.mode === 'fly'; }
  /** Hops toward a point on the ground. True when it is there. */
  walk(dt: number, x: number, z: number) { const dx = x - this.pos.x, dz = z - this.pos.z, d = Math.hypot(dx, dz); this.mode = 'ground'; if (d < .07 && this.hop <= 0) { this.body.hop = 0; return true; } this.yaw += wrapPi(Math.atan2(dx, dz) - this.yaw) * damp(9, dt); this.hop -= dt; if (this.hop < -.12) this.hop = .22; const u = this.hop > 0 ? 1 - this.hop / .22 : 0; this.body.hop = u; if (this.hop > 0) { const v = Math.min(1.5, d * 5); this.pos.x += Math.sin(this.yaw) * v * dt; this.pos.z += Math.cos(this.yaw) * v * dt; } this.pos.y = this.w.col.ground(this.pos.x, this.pos.z, this.pos.y + .4, .5) + (this.hop > 0 ? Math.sin(Math.PI * u) * .09 : 0); return false; }
  update(dt: number, eye: Vector3, far = 110) {
    const B = this.body, m = this.model.root, on = this.on && Vector3.DistanceSquared(eye, this.pos) < far * far;
    if (this.mode === 'fly') {
      const v = this.a; if (this.ring) { const g = this.ring; g.a += g.s * dt; this.last.copyFrom(this.pos); this.pos.set(g.c.x + Math.sin(g.a) * g.r, g.c.y + Math.sin(g.a * 1.7) * 1.2, g.c.z + Math.cos(g.a) * g.r); } else { this.k = Math.min(1, this.k + dt / this.T); const k = this.k, e = k < .15 ? k * k / .15 * .5 + k * .5 : k, u = e * (1 + .10 * (1 - e)) / (1 + .10 * (1 - e)); this.last.copyFrom(this.pos); const i = 1 - u; this.pos.set(i * i * this.from.x + 2 * i * u * this.mid.x + u * u * this.to.x, i * i * this.from.y + 2 * i * u * this.mid.y + u * u * this.to.y, i * i * this.from.z + 2 * i * u * this.mid.z + u * u * this.to.z); }
      this.pos.subtractToRef(this.last, v); const h = Math.hypot(v.x, v.z), near = !this.ring && this.k > .82; if (h > 1e-4) { const w = Math.atan2(v.x, v.z), e = wrapPi((near ? lerp(w, w + wrapPi(this.toYaw - w), (this.k - .82) / .18) : w) - this.yaw); this.yaw = wrapPi(this.yaw + e * damp(10, dt)); B.roll += (clamp(-e * 1.6 - (this.ring ? .35 * Math.sign(this.ring.s) : 0), -.7, .7) - B.roll) * damp(5, dt); } this.up += (v.y / Math.max(dt, .001) - this.up) * damp(6, dt); B.tilt += ((near ? -.75 : clamp(-this.up * .09, -.6, .5)) - B.tilt) * damp(6, dt); B.open = 1; const rest = this.ring ? Math.sin(this.ring.a * 2.3) > -.2 : this.up < -.4 && !near; B.glide += ((rest ? 1 : 0) - B.glide) * damp(4, dt); B.beat = near ? 6.5 : this.up > .6 ? 6 : 4.2; B.hop = 0;
      if (on && this.onFlap && B.glide < .4 && (this.flapT -= dt) < 0) { this.flapT = 1 / (B.beat * B.slow); this.onFlap(); }
      if (!this.ring && this.k >= 1) { this.pos.copyFrom(this.to); this.yaw = this.toYaw; this.mode = 'sit'; B.open = B.beat = B.glide = 0; const f = this.done; this.done = null; f?.(); }
    } else { B.tilt *= 1 - damp(8, dt); B.roll *= 1 - damp(8, dt); }
    m.setEnabled(on); if (!on) return; m.position.copyFrom(this.pos); Quaternion.RotationYawPitchRollToRef(this.yaw, 0, 0, m.rotationQuaternion!); let q: Vector3 | null = null; if (this.look && this.mode !== 'fly') { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), dx = this.look.x - this.pos.x, dz = this.look.z - this.pos.z; q = this.b.set(dx * c - dz * s, this.look.y - this.pos.y - .25, dx * s + dz * c); if (q.z < -.3) q = null; } B.update(dt, q);
  }
}
/** Coats for the one bird body: shadow, middle, highlight. */
export const CROW = [[.018, .020, .034], [.050, .058, .095], [.16, .20, .33]], BOWER = [[.022, .030, .16], [.055, .10, .46], [.22, .42, .95]];
