import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Model } from '../core/assets';
import { Rig } from '../animation/rig';
import { clamp, damp, lerp, smooth, Spring, V3, wrapPi } from '../core/math';
export interface DragonDrive { speed: number; turn: number; air: number; climb: number; flap: number; bank: number; pitch: number; look: Vector3 | null; ground?: (x: number, z: number) => number; crouch: number; roar: number; sleep: number }
export const DRIVE = (): DragonDrive => ({ speed: 0, turn: 0, air: 0, climb: 0, flap: 0, bank: 0, pitch: 0, look: null, crouch: 0, roar: 0, sleep: 0 });
const T = V3(), pole = V3(), v3 = V3(), q0 = new Quaternion(), q1 = new Quaternion();
// limb: phase offset in a lateral-sequence walk, then in a trot
// resting wing: elbow back, wrist high, fingers swept toward the tail with the membrane hanging below them
const FOLD: [string, string, [number, number, number], [number, number, number]][] = [['w0', 'w1', [0.56, 0.50, -0.66], [-0.75, 0.62, -0.1]], ['w1', 'f0', [0.24, 0.72, 0.65], [-0.92, 0.36, 0.05]], ['f0', 'g0', [0.10, 0.10, -0.99], [-0.98, 0.15, 0]], ['f1', 'g1', [0.05, -0.20, -0.98], [-0.98, 0.10, 0]], ['f2', 'g2', [0.0, -0.48, -0.88], [-0.98, 0.05, 0]]];
const basis = (x: Vector3, n: Vector3) => { const X = x.clone().normalize(), Z = Vector3.Cross(X, n).normalize(), Y = Vector3.Cross(Z, X); return Quaternion.FromRotationMatrix(Matrix.FromXYZAxesToRef(X, Y, Z, new Matrix())); };
const LEGS = [['b', 'L', 0, 0], ['f', 'L', 0.25, 0.5], ['b', 'R', 0.5, 0.5], ['f', 'R', 0.75, 0]] as const;
/** Heavy quadruped with wings. Slow cadence, long ground contact and lagging tail/neck sell the mass. */
export class DragonBody {
  rig: Rig; t = 0; phase = 0; flapPhase = 0; private spd = 0; private air = 0; private tail: Spring[] = []; private tailV: Spring[] = []; private neckY = new Spring(26, 8); private neckX = new Spring(26, 8); private bob = new Spring(60, 10); private fold = 1; private amp = 0; private blink = 3; private crouch = 0; private roar = 0; private sleep = 0; private bank = 0; onStep: ((x: number, z: number) => void) | null = null; onFlap: ((power: number) => void) | null = null; private flapped = false; private was = [0, 0, 0, 0]; private folded: Record<string, Quaternion> = {};
  constructor(public model: Model, public scale = 1.4) { this.rig = new Rig(model); model.root.scaling.setAll(scale); const W: Record<string, Quaternion> = {}; for (const [j, tip, dir, n] of FOLD) { const w = basis(new Vector3(...dir), new Vector3(...n)).multiply(Quaternion.Inverse(basis(this.rig.rest[tip + 'L'], new Vector3(0, 1, 0)))), pa = j[0] === 'f' ? W.w1 : j === 'w1' ? W.w0 : null, l = pa ? Quaternion.Inverse(pa).multiply(w) : w; W[j] = w; this.folded[j + 'L'] = l; this.folded[j + 'R'] = new Quaternion(l.x, -l.y, -l.z, l.w); } for (let i = 0; i < 8; i++) { this.tail.push(new Spring(30 - i * 2.2, 6.5 - i * 0.3)); this.tailV.push(new Spring(34 - i * 2.4, 7 - i * 0.3)); } }
  land(v: number) { this.bob.v -= clamp(v * 0.35, 0, 3); }
  update(dt: number, d: DragonDrive) {
    const r = this.rig, S = this.scale; this.t += dt; const t = this.t; this.spd += (d.speed / S - this.spd) * damp(6, dt); this.air += (d.air - this.air) * damp(3.2, dt); this.crouch += (d.crouch - this.crouch) * damp(5, dt); this.roar += (d.roar - this.roar) * damp(5, dt); this.sleep += (d.sleep - this.sleep) * damp(1.6, dt); this.bank += (d.bank - this.bank) * damp(4, dt);
    const v = this.spd, a = this.air, gr = 1 - a, run = smooth(2.6, 6, v), mv = smooth(0.06, 0.7, v), br = Math.sin(t * 0.95), sl = this.sleep * gr * (1 - mv);
    // wing beat: quick powerful downstroke, slower recovery
    const wantAmp = lerp(0.07, 0.86, d.flap) * a; this.amp += (wantAmp - this.amp) * damp(3, dt); const hz = lerp(0.5, 1.12, d.flap); this.flapPhase = (this.flapPhase + dt * hz) % 1; const f = this.flapPhase, wave = (o: number) => { const u = (((f - o) % 1) + 1) % 1; return u < 0.42 ? Math.cos(u / 0.42 * Math.PI) : -Math.cos((u - 0.42) / 0.58 * Math.PI); }; if (f < 0.42 && !this.flapped && this.amp > 0.3) { this.flapped = true; this.onFlap?.(this.amp); } if (f > 0.5) this.flapped = false;
    const lift = -wave(0.10) * this.amp * 0.30; this.fold += ((a > 0.35 || this.roar > 0.4 ? (this.roar > 0.4 && a < 0.3 ? 0.32 : clamp(d.pitch * 0.45, 0, 0.42) * a) : 1) - this.fold) * damp(a > 0.35 ? 5.5 : 2.6, dt); const bob = clamp(this.bob.step(0, dt), -0.5, 0.2);
    // ---- gait ----
    const stride = lerp(1.7, 3.6, smooth(0.8, 7, v)), duty = lerp(0.70, 0.46, run); this.phase = (this.phase + v / stride * dt) % 1; const ph = this.phase * 6.28318;
    const body = r.node.body, rb = r.rest.body; body.position.set(rb.x + Math.sin(ph) * 0.035 * mv * gr, rb.y + lift + gr * (0.012 * br - Math.cos(ph * 2) * 0.030 * mv + bob - this.crouch * 0.42 - sl * 0.92), rb.z); r.set('root', 0); r.fk('root'); r.set('body', gr * (this.crouch * 0.10 + Math.sin(ph * 2 + 0.8) * 0.018 * mv - this.roar * 0.16), 0, Math.sin(ph) * 0.03 * mv * gr);
    r.set('hipb', 0.012 * br * gr - a * 0.05 + lift * 0.10, -Math.sin(ph) * 0.05 * mv * gr - this.bank * 0.12, -Math.sin(ph) * 0.035 * mv * gr); r.set('chest', -0.014 * br * gr + lift * 0.12, Math.sin(ph) * 0.05 * mv * gr + this.bank * 0.10, 0); for (const n of ['body', 'hipb', 'chest']) r.fk(n);
    // ---- neck: spreads look direction over five joints, head stays level ----
    let ly = clamp(d.turn * 0.5, -0.6, 0.6) + this.bank * 0.35, lx = 0; if (d.look && gr > 0.4) { ly = clamp(Math.atan2(d.look.x, d.look.z), -1.5, 1.5); lx = clamp((3.4 - d.look.y / S) * 0.14, -0.3, 0.75); } else if (gr > 0.5 && mv < 0.3) { ly = Math.sin(t * 0.23) * 0.7 * Math.max(0, Math.sin(t * 0.11 + 1)); lx = Math.sin(t * 0.31) * 0.12; } if (sl > 0.3) { ly = 0.9; lx = 0; }
    const ny = this.neckY.step(ly, dt), nx = this.neckX.step(lx, dt), stretch = a * 0.92 + run * gr * 0.35;
    for (let i = 0; i < 5; i++) { const w = [0.10, 0.17, 0.22, 0.25, 0.26][i], c = [0.20, 0.16, 0.10, 0.03, -0.04][i]; r.set('neck' + i, c * stretch * 1.15 + nx * w + 0.022 * Math.sin(t * 0.95 - i * 0.5) * (1 - stretch * 0.6) + Math.cos(ph * 2 - i * 0.45) * 0.018 * mv * gr - lift * 0.10 + this.roar * [0.02, -0.06, -0.14, -0.12, 0.05][i] + sl * [0.34, 0.36, 0.22, 0.06, -0.06][i], ny * w, -this.bank * 0.05 + sl * 0.03); r.fk('neck' + i); }
    r.set('head', -stretch * 0.50 + nx * 0.05 + 0.015 * Math.sin(t * 0.95 + 0.6) + this.roar * 0.05 - sl * 0.75 + lift * 0.18, ny * 0.10, this.bank * 0.25 + ny * -0.06); r.fk('head'); r.set('jaw', 0.03 + 0.02 * Math.max(0, br) + this.roar * 0.62 + smooth(0.7, 1, d.flap) * 0.05); this.blink -= dt; if (this.blink < -0.24) this.blink = 2.4 + Math.random() * 4; const bl = sl > 0.5 ? 1 : this.blink < 0 ? Math.sin(-this.blink / 0.24 * Math.PI) : 0; for (const s of 'LR') r.node['eye' + s].scaling.y = 1 - bl * 0.93;
    // ---- tail: chain of lagging springs ----
    for (let i = 0; i < 8; i++) { const k = i / 7, ty = -d.turn * 0.10 - this.bank * 0.10 + Math.sin(t * lerp(0.62, 1.5, mv) - i * 0.62) * lerp(0.035, 0.10, k) * (1 - 0.3 * a) + Math.sin(ph - i * 0.7) * 0.05 * mv * gr + sl * 0.24, tx = -lift * 0.22 * k + Math.sin(t * 0.8 - i * 0.55) * 0.025 + a * 0.028 * (i < 3 ? 1 : -0.7) - this.crouch * 0.05 - this.roar * 0.07; r.set('tail' + i, this.tailV[i].step(tx, dt), this.tail[i].step(ty, dt), 0); }
    // ---- wings ----
    const am = this.amp, F = this.fold, dih = a * 0.10, br2 = gr * 0.03 * br; for (const [s, m] of [['L', 1], ['R', -1]] as const) {
      const roll = -this.bank * m * 0.10 * a, w = (n: string, sx: number, sy: number, sz: number, fx: number, fy: number, fz: number) => { Quaternion.RotationYawPitchRollToRef(m * sy, sx, m * sz, q0); Quaternion.RotationYawPitchRollToRef(m * fy, fx, m * fz, q1); const fq = this.folded[n]; if (fq) fq.multiplyToRef(q1, q1); Quaternion.SlerpToRef(q0, q1, F, r.q[n]); };
      w('w0' + s, wave(0.06) * -am * 0.22, -0.06 + am * 0.10 * wave(0.25), wave(0) * am * 0.80 + dih + roll, 0, 0, br2); w('w1' + s, 0, 0.05 - am * 0.10 * wave(0.3), wave(0.09) * am * 0.42 - 0.04 - a * 0.05, 0, 0, br2);
      for (let i = 0; i < 3; i++) { w(`f${i}${s}`, 0, -0.02 * i, wave(0.17 + i * 0.02) * am * 0.36 - 0.05 * a, 0, 0, 0); w(`g${i}${s}`, 0, 0, wave(0.26 + i * 0.02) * am * 0.34 + 0.05 * a, 0, 0.16, 0.05); }
    }
    // ---- legs ----
    LEGS.forEach(([e, s, wo, to], li) => {
      const m = s === 'L' ? 1 : -1, hip = e + 'u' + s, kn = e + 'l' + s, ank = e + 'm' + s, paw = e + 'p' + s, R = r.rest, off = lerp(wo, to, run), u = (this.phase + off) % 1; let z = 0, y = 0, p = 0; const len = stride * duty * 0.92;
      if (u < duty) { const k = u / duty; z = len * (0.5 - k); p = smooth(0.72, 1, k) * 0.7; if (this.was[li] > duty && v > 0.4 && gr > 0.7) this.onStep?.(m * 0.5 * S, (e === 'f' ? 0.7 : -0.8) * S); } else { const k = (u - duty) / (1 - duty), q = k * k * (3 - 2 * k); z = len * (q - 0.5); y = Math.sin(Math.PI * Math.pow(k, 0.8)) * lerp(0.26, 0.42, run); p = lerp(0.9, -0.25, smooth(0, 0.8, k)); } this.was[li] = u;
      const rest = e === 'f' ? v3.set(m * 0.5, 0.13, 0.68) : v3.set(m * 0.5, 0.13, -0.80); const fx = rest.x, fy = rest.y, fz = rest.z; T.set(fx + m * (sl * 0.26), fy + (y * mv), fz + z * mv + (e === 'f' ? sl * 0.3 : sl * 0.2)); if (d.ground && gr > 0.5) T.y += clamp(d.ground(T.x * S, T.z * S) / S, -0.45, 0.5); p *= mv;
      if (a > 0.001) { const tuck = V3(m * (e === 'f' ? 0.42 : 0.36), e === 'f' ? 1.02 : 1.12, e === 'f' ? 0.30 : -1.62), dang = V3(m * 0.46, 0.55, e === 'f' ? 0.55 : -1.1), kf = smooth(3, 9, d.speed / S); Vector3.LerpToRef(dang, tuck, kf, v3); v3.y += lift + Math.sin(t * 2 + li) * 0.03; Vector3.LerpToRef(T, v3, smooth(0.05, 0.85, a), T); p = lerp(p, e === 'f' ? 1.0 : 1.35, a); }
      const mr = R[paw]; Quaternion.RotationYawPitchRollToRef(0, p * 0.8, 0, q0); mr.rotateByQuaternionToRef(q0, v3); T.subtractInPlace(v3); pole.set(m * (0.18 + sl * 0.6), 0, e === 'f' ? -1 : 1); r.fk(hip); r.ik(hip, kn, ank, T, pole); r.aim(ank, paw, v3); r.fk(ank); r.orient(paw, p * (a > 0.5 ? 1 : 0.9), 0, 0);
    });
  }
  /** Saddle point in world space. */
  saddle(out: Vector3) { const r = this.rig, m = this.model.root; out.set(0, 2.44 - 1.76, 0.02 - 0.35); out.rotateByQuaternionToRef(r.wq.chest, out); out.addInPlace(r.wp.chest).scaleInPlace(this.scale); out.rotateByQuaternionToRef(m.rotationQuaternion!, out); return out.addInPlace(m.position); }
  head(out: Vector3) { const r = this.rig, m = this.model.root; out.set(0, 0, 0.6).rotateByQuaternionToRef(r.wq.head, out); out.addInPlace(r.wp.head).scaleInPlace(this.scale); out.rotateByQuaternionToRef(m.rotationQuaternion!, out); return out.addInPlace(m.position); }
}
export type DragonMode = 'perch' | 'follow' | 'fly-to' | 'landing' | 'ridden';
/** Aetherion's behaviour when nobody is riding: rests on the perch, flies in when called, wanders beside the player. */
export class Dragon {
  pos = V3(); yaw = 0; vel = V3(); drive = DRIVE(); mode: DragonMode = 'perch'; pitch = 0; roll = 0; private goal = V3(); roarT = 0; private idle = 0; private settling = false; private calls = 0; /** turn to face the player even while resting */ attend = false;
  constructor(public body: DragonBody, private groundAt: (x: number, z: number, y: number) => number, private free: (p: { x: number; y: number; z: number }, r: number, h: number) => boolean) {}
  get grounded() { return this.drive.air === 0; }
  place(x: number, z: number, y: number, yaw: number) { this.pos.set(x, this.groundAt(x, z, y), z); this.yaw = yaw; this.mode = 'perch'; this.drive.air = 0; }
  roar() { this.roarT = 1.9; }
  /** Fly to an open landing spot near the target. */
  summon(p: Vector3, yaw: number) { let best = V3(p.x, 0, p.z), bs = 1e9; for (let i = 0; i < 16; i++) { const a = yaw + 0.6 + i / 16 * 6.283, d = 6.5 + (i % 3), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d, y = this.groundAt(x, z, p.y + 3), q = { x, y: y + 0.6, z }, s = Math.abs(y - p.y) * 2 + (y < -60 ? 1e4 : 0) + (this.free(q, 2.2, 3) ? 60 : 0) + Math.abs(this.groundAt(x + 2, z, y + 2) - this.groundAt(x - 2, z, y + 2)) * 3; if (s < bs) { bs = s; best = V3(x, y, z); } } if (bs > 5e3) return false; this.goal.copyFrom(best); const d = Vector3.Distance(this.pos, best); this.calls++; if (d > 160) { const a = Math.atan2(this.pos.x - p.x, this.pos.z - p.z); this.pos.set(p.x + Math.sin(a) * 120, p.y + 48, p.z + Math.cos(a) * 120); this.vel.setAll(0); this.yaw = a + Math.PI; } this.mode = d < 14 && this.drive.air === 0 ? 'follow' : 'fly-to'; return true; }
  update(dt: number, player: Vector3, tamed: boolean) {
    const D = this.drive, p = this.pos; this.roarT = Math.max(0, this.roarT - dt); D.roar = this.roarT > 0 ? smooth(0, 0.35, this.roarT) * smooth(1.9, 1.5, this.roarT) : 0; const to = player.subtract(p), dist = Math.hypot(to.x, to.z); D.look = null;
    if (this.mode !== 'ridden') {
      const turnTo = (a: number, rate: number) => { const e = wrapPi(a - this.yaw), s = clamp(e * 2.2, -rate, rate); this.yaw += s * dt; D.turn += (s - D.turn) * damp(5, dt); return Math.abs(e); };
      if (this.mode === 'perch' || this.mode === 'follow') {
        let sp = 0; D.air = 0; D.flap = 0; D.bank = 0; D.pitch = 0; const far = this.mode === 'follow' ? 8.5 : 1e9; if (dist > far && dist < 70 && Math.abs(player.y - p.y) < 8) { const e = turnTo(Math.atan2(to.x, to.z), 1.15); sp = e < 1.1 ? clamp((dist - far + 2) * 0.55, 1.2, 6.2) : 0.8; } else { const off = Math.abs(wrapPi(Math.atan2(to.x, to.z) - this.yaw)); if (dist < 14 && dist > 1.5 && (this.attend || (this.mode === 'follow' && (off > 1.9 || (this.settling && off > 0.6))))) { this.settling = true; turnTo(Math.atan2(to.x, to.z), this.attend ? 1.3 : 0.7); } else { this.settling = false; D.turn *= 1 - damp(4, dt); } } if (this.mode === 'follow' && tamed && dist > 75) this.summon(player, this.yaw);
        D.speed += (sp - D.speed) * damp(1.6, dt); p.x += Math.sin(this.yaw) * D.speed * dt; p.z += Math.cos(this.yaw) * D.speed * dt; const q = { x: p.x, y: p.y + 0.6, z: p.z }; this.free(q, 1.7, 3); p.x = q.x; p.z = q.z; const g = this.groundAt(p.x, p.z, p.y + 1); p.y += (g - p.y) * damp(9, dt); this.idle = D.speed < 0.2 && dist > 26 ? this.idle + dt : 0; D.sleep = this.mode === 'perch' && this.idle > 16 ? 1 : 0; if (dist < 24) D.look = this.local(player.x, player.y + 1.5, player.z); this.vel.setAll(0);
      } else {
        const g = this.goal, dx = g.x - p.x, dz = g.z - p.z, h = Math.hypot(dx, dz), land = this.mode === 'landing'; D.sleep = 0; D.air = 1; const cruise = land ? clamp(h * 0.8, 0, 7) : clamp(h * 0.42, 5, 26), ty = land ? g.y : g.y + clamp(h * 0.32, 4.5, 34);
        const e = turnTo(Math.atan2(dx, dz), 1.5), sp = cruise * (e > 1.2 && h < 30 ? 0.4 : 1), kx = Math.sin(this.yaw) * sp, kz = Math.cos(this.yaw) * sp; this.vel.x += (kx - this.vel.x) * damp(1.9, dt); this.vel.z += (kz - this.vel.z) * damp(1.9, dt); if (land && h < 1.6) { this.vel.x = dx * 1.2; this.vel.z = dz * 1.2; } const vy = clamp((ty - p.y) * (land ? 1.0 : 0.75), land ? -3.4 : -13, 11); this.vel.y += (vy - this.vel.y) * damp(2.3, dt); p.addInPlace(this.vel.scale(dt)); const gy = this.groundAt(p.x, p.z, p.y + 3); if (p.y < gy) p.y = gy;
        D.speed = Math.hypot(this.vel.x, this.vel.z); D.climb = this.vel.y; D.flap = clamp(0.55 + this.vel.y * 0.1 + (12 - D.speed) * 0.05, 0.05, 1); D.pitch = clamp(-this.vel.y / 14, -0.6, 0.6); D.bank = clamp(-D.turn * 0.45, -0.7, 0.7) * smooth(3, 12, D.speed); if (!land && h < 6) this.mode = 'landing'; if (land && h < 2.2 && p.y - gy < 0.25) { this.mode = 'follow'; D.air = 0; this.body.land(4); D.flap = 0; }
      }
      this.pitch += ((D.air ? D.pitch * 0.55 - smooth(6, 0, D.speed) * 0.28 : 0) - this.pitch) * damp(3, dt); this.roll += ((D.air ? D.bank * 0.9 : 0) - this.roll) * damp(3, dt);
    }
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw); D.ground = D.air ? undefined : (x, z) => this.groundAt(p.x + x * c + z * s, p.z - x * s + z * c, p.y + 1.2) - p.y;
    Quaternion.RotationYawPitchRollToRef(this.yaw, this.pitch, this.roll, (this.body.model.root.rotationQuaternion ??= new Quaternion())); this.body.model.root.position.copyFrom(p); this.body.update(dt, D);
  }
  local(x: number, y: number, z: number) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), dx = x - this.pos.x, dz = z - this.pos.z; return V3(dx * c - dz * s, y - this.pos.y, dx * s + dz * c); }
}
