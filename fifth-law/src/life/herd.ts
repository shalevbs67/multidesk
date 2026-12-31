import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Mesh as M } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import '@babylonjs/core/Meshes/thinInstanceMesh';
import type { Life } from './index';
import type { Add, Task } from '../town/settlement';
import { HERD, TRAIL } from '../data/life';
import { herdDue, herdGone } from '../quests/life';
import { Animal, loadHerd } from '../creatures/animal';
import { waterLevel } from '../characters/player';
import { buffers } from '../world/instances';
import { G } from '../rendering/globals';
import { Spr } from '../rendering/fx';
import { clamp, damp, V3, wrapPi } from '../core/math';
import { t } from '../localization/he';
const R = Math.random, REAL = 5, FRAMES = 12;
interface One { /** metres behind the leader, and to the side */ back: number; lat: number; side: number; k: number; ph: number; pos: Vector3; yaw: number; v: number; a: Animal | null; d: number }
/** The path as evenly spaced points. */
const LINE = (() => { const o: [number, number][] = [], P = TRAIL, n = P.length; for (let i = 0; i < n - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n - 1, i + 2)]; for (let k = 0; k < 20; k++) { const t = k / 20, f = (j: 0 | 1) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); o.push([f(0), f(1)]); } } o.push([P[n - 1][0], P[n - 1][1]]); const e: [number, number][] = [[o[0][0], o[0][1]]]; let need = 2; for (let i = 1; i < o.length; i++) { const a = o[i - 1], b = o[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let at = 0; while (l - at >= need) { at += need; e.push([a[0] + (b[0] - a[0]) * at / l, a[1] + (b[1] - a[1]) * at / l]); need = 2; } need -= l - at; } return e; })();
export const TRAIL_LENGTH = (LINE.length - 1) * 2;
const along = (s: number): [number, number, number] => { const u = clamp(s / 2, 0, LINE.length - 1.001), i = u | 0, f = u - i, a = LINE[i], b = LINE[i + 1], q = LINE[Math.min(LINE.length - 1, i + 4)], p = LINE[Math.max(0, i - 3)]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, Math.atan2(q[0] - p[0], q[1] - p[1])]; };
/** Every few days the great herd crosses the island from rim to rim. Near bodies are fully alive; the far ones are the same walk, baked into a few shapes. */
export class Herd {
  private bodies: Animal[] = []; private L: One[] = []; private far: Mesh[] = []; private tris: Mesh[] = []; run = -1; private near = 0; private won = false; private half = false; private low = 4; private said = false;
  constructor(private l: Life) {}
  async load() {
    const g = this.l.g, L = await loadHerd(g.stage, 'giant.glb', REAL); for (const m of L) { g.dressUp(m, 1.6); const a = new Animal(g.world, m, 'giant', 1); a.body.onStep = (x, z, v) => { const s = Math.sin(a.yaw), c = Math.cos(a.yaw), p = V3(a.pos.x + x * c + z * s, a.pos.y, a.pos.z - x * s + z * c), wet = waterLevel(p.x, p.z) > p.y, d = Vector3.Distance(p, g.player.pos); if (d > 55) return; g.audio.play(wet ? 'step_water' : 'thud', p, clamp(a.scale, .4, 1)); if (wet) { this.l.f.spray(p.add(V3(0, .8, 0)), 4, .9); g.world.water.ripple(p.x, p.z, .8); } else if (a.scale > .7) g.dust(p, 2, 1.1); if (d < 14 && v > 1) g.cam.shake(.05 * a.scale); }; this.bodies.push(a); }
    this.bake(this.bodies[0]); for (let i = 0; i < HERD.n; i++) { const calf = i % 4 === 3, row = Math.floor(i / 2); this.L.push({ back: row * 6.4 + (i % 2) * 2.7 + ((i * 7) % 5) * .5, lat: (i % 2 ? 1 : -1) * (1.9 + (i % 3) * 1.1) + (calf ? 1.2 : 0), side: 0, k: calf ? .52 : [1.06, .94, 1, .98, .90][i % 5], ph: (i * .37) % 1, pos: V3(0, -500, 0), yaw: 0, v: 0, a: null, d: 1e9 }); } this.sync();
  }
  /** Walks one body on the spot and keeps twelve moments of its light shape. */
  private bake(a: Animal) {
    const B = a.body, src = a.model.lows[0] ?? a.model.meshes[0], r = B.r, P = src.getVerticesData('position')!, N = src.getVerticesData('normal')!, J = src.getVerticesData('matricesIndices')!, W = src.getVerticesData('matricesWeights')!, names = src.skeleton!.bones.map(b => b.name), rest: Record<string, Vector3> = {}; for (const n of r.order) { const p = r.par[n]; rest[n] = r.rest[n].add(p ? rest[p] : Vector3.Zero()); }
    B.p.speed = HERD.speed; for (let i = 0; i < 160; i++) B.update(1 / 60); const v = V3(), q = V3(); for (let f = 0; f < FRAMES; f++) {
      let last = B.ph; for (let i = 0; i < 400; i++) { B.update(1 / 120); const u = f / FRAMES, was = last; last = B.ph; if ((was <= u && last > u) || (last < was && u === 0)) break; } const p = new Float32Array(P.length), n = new Float32Array(N.length);
      for (let i = 0; i < P.length / 3; i++) for (let k = 0; k < 4; k++) { const w = W[i * 4 + k]; if (w < .002) continue; const b = names[J[i * 4 + k]], R0 = rest[b]; if (!R0) continue; v.set(P[i * 3] - R0.x, P[i * 3 + 1] - R0.y, P[i * 3 + 2] - R0.z).rotateByQuaternionToRef(r.wq[b], q); const o = r.wp[b]; p[i * 3] += (q.x + o.x) * w; p[i * 3 + 1] += (q.y + o.y) * w; p[i * 3 + 2] += (q.z + o.z) * w; v.set(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]).rotateByQuaternionToRef(r.wq[b], q); n[i * 3] += q.x * w; n[i * 3 + 1] += q.y * w; n[i * 3 + 2] += q.z * w; }
      const m = new M('giant_far' + f, src.getScene()), d = new VertexData(); d.positions = p; d.normals = n; d.indices = src.getIndices()!; d.uvs = src.getVerticesData('uv'); d.uvs2 = src.getVerticesData('uv2'); d.colors = src.getVerticesData('color'); d.applyToMesh(m); m.sideOrientation = src.sideOrientation; m.material = this.l.g.world.mats.skin; m.hasVertexAlpha = false; m.isPickable = false; m.receiveShadows = false; m.alwaysSelectAsActiveMesh = true; m.isVisible = false; this.far.push(m);
    } B.p.speed = 0; void Quaternion; void this.tris;
  }
  sync() { this.stop(); this.said = false; }
  private stop() { this.run = -1; this.near = 0; this.won = this.half = false; for (const o of this.L) { o.a = null; o.d = 1e9; o.pos.y = -500; } for (const a of this.bodies) { a.on = false; a.model.root.setEnabled(false); } this.far.forEach(m => (m.isVisible = false)); }
  /** Calls the herd to the rim. */
  begin(at = 0) { this.run = at; this.near = 0; this.won = this.half = false; const g = this.l.g; this.L.forEach(o => { o.pos.y = -500; }); g.audio.play('moan', undefined, .6); g.adv.say(t('herd.name'), t('herd.comes'), 'chime'); }
  /** Those with a living body, close enough to be offered something. */
  get close() { return this.run < 0 ? [] : this.L.filter(o => o.a && o.k > .8).map(o => o.pos); }
  get mark() { return this.run >= 0 ? { x: this.L[0].pos.x, z: this.L[0].pos.z } : null; }
  task(): Task | null { return this.run >= 0 && !this.won ? { id: 'herd', title: t('herd.name'), text: t('herd.ride'), n: Math.floor(this.near / HERD.ride * 5), of: 5, at: this.L[0].pos.add(V3(0, 4, 0)) } : null; }
  hit(p: Vector3, r: number) { if (this.run < 0) return; for (const o of this.L) if (Math.hypot(o.pos.x - p.x, o.pos.z - p.z) < r + 4) { o.side += Math.sign(o.lat || 1) * 1.5; if (o.a) o.a.body.p.alert = 1; } }
  offers(p: Vector3, add: Add) { if (this.run < 0) return; for (const o of this.L) { const d = Math.hypot(p.x - o.pos.x, p.z - o.pos.z); if (o.a && d < 2.6 * o.k + .9) { add(.8, t('herd.touch'), () => { const g = this.l.g; g.adv.reach(1); this.l.f.hearts(o.pos.add(V3(0, 1.8 * o.k, 0)), 12, [2.2, 1.7, .9]); g.audio.play('moan', o.pos, .4); this.near = Math.max(this.near, HERD.ride * .35); }); return; } } }
  update(dt: number, eye: Vector3, sky: boolean, open: boolean) {
    const l = this.l, g = l.g, P = g.player, s = l.s; if (!open) return; if (this.run < 0) { if (!sky && !g.busy && !g.ui.talking && herdDue(s, l.day, G.hour) && l.f.ready('herd', 4)) this.begin(); return; }
    if (sky) { for (const o of this.L) if (o.a) o.a.model.root.setEnabled(false); this.far.forEach(m => (m.isVisible = false)); } this.run += HERD.speed * dt; const end = TRAIL_LENGTH + 48; if (this.run > end) { herdGone(s, l.day); if (l.c.track === 'herd') l.c.track = null; if (!this.won && l.dist(-250, -40) < 400) g.ui.toast(t('herd.gone')); this.stop(); return; }
    // where each one walks: along the trail, a little to its side, giving way to the founder
    const px = P.pos.x, pz = P.pos.z, col = g.world.col; let best = 1e9; for (const [i, o] of this.L.entries()) {
      const at = this.run - o.back; if (at < 0 || at > TRAIL_LENGTH - .5) { if (o.a) { o.a.on = false; o.a.model.root.setEnabled(false); o.a = null; } o.pos.y = -500; o.d = 1e9; continue; } const [x, z, yaw] = along(at), c = Math.cos(yaw), q = Math.sin(yaw), calf = o.k < .7; let side = o.lat + o.side + Math.sin(at * .045 + i * 1.9) * .8; const lx = (px - x) * c - (pz - z) * q, lz = (px - x) * q + (pz - z) * c, close = Math.abs(P.pos.y - o.pos.y) < 6 && Math.abs(lz) < 9; if (close) { if (calf && this.near > 4) o.side += (clamp(lx, -7, 7) - Math.sign(lx || 1) * 2.4 - side) * damp(.5, dt); else if (Math.abs(lx - side) < 3 * o.k + .8) o.side += Math.sign(side - lx || 1) * dt * 1.4; } o.side *= 1 - damp(close && calf ? .02 : .12, dt); side = clamp(o.lat + o.side + Math.sin(at * .045 + i * 1.9) * .8, -8, 8);
      const nx = x + c * side, nz = z - q * side, fresh = o.pos.y < -400; const vx = nx - o.pos.x, vz = nz - o.pos.z, v = fresh ? HERD.speed : Math.min(6, Math.hypot(vx, vz) / Math.max(dt, .001)); o.v += (v - o.v) * damp(4, dt); const wy = fresh ? yaw : Math.atan2(vx, vz); const turn = wrapPi(wy - o.yaw); o.yaw = fresh ? wy : wrapPi(o.yaw + turn * damp(3, dt)); o.pos.x = nx; o.pos.z = nz; const gy = col.ground(nx, nz, fresh ? 90 : o.pos.y + 1.5, 1.5); o.pos.y = fresh ? gy : o.pos.y + (gy - o.pos.y) * damp(9, dt); o.d = Vector3.Distance(o.pos, eye); o.ph = (o.ph + dt * .62 * clamp(.55 + .45 * o.v / 2.5, .5, 1.35) / Math.sqrt(o.k)) % 1; const d = Math.hypot(px - nx, pz - nz); best = Math.min(best, Math.abs(P.pos.y - o.pos.y) < 9 ? d : 1e9);
      if (P.state === 'foot' && d < 1.25 * o.k + .3 && Math.abs(P.pos.y - o.pos.y) < 2) { const w = (1.25 * o.k + .3) / Math.max(d, .05); P.pos.x = nx + (px - nx) * w; P.pos.z = nz + (pz - nz) * w; }
    }
    if (!sky) this.draw(dt, eye, P.pos); const moving = P.state === 'foot' ? Math.hypot(P.vel.x, P.vel.z) : P.airspeed; if (best < HERD.near && moving > 1.6 && !sky) { this.near += dt; if (!this.said) { this.said = true; g.ui.toast(t('herd.beside')); } if (!this.half && this.near > HERD.ride * .5) { this.half = true; g.ui.toast(t('herd.trust')); g.audio.play('moan', this.L[0].pos); } if (!this.won && this.near > HERD.ride) this.win(); }
    if ((this.low -= dt) < 0) { this.low = 7 + R() * 9; const o = this.L[(R() * this.L.length) | 0]; if (o.d < 130) g.audio.play('moan', o.pos, o.k < .7 ? .35 : .8); }
  }
  private win() { const l = this.l, g = l.g, s = l.s; this.won = true; s.herd.rides++; if (l.c.track === 'herd') l.c.track = null; g.audio.play('moan', this.L[0].pos); g.adv.say(t('herd.one'), t('herd.oneSub'), 'gift'); l.f.pay(16); l.c.gift(s.herd.rides % 3 === 1 ? 'part' : 'nectar'); l.c.deed(2); for (const o of this.L) if (o.a) l.f.hearts(o.pos.add(V3(0, 2.4 * o.k, 0)), 8, [2.3, 1.8, 1]); }
  /** Living bodies for the nearest, baked shapes for the rest. */
  private draw(dt: number, eye: Vector3, p: Vector3) {
    const seen = this.L.filter(o => o.pos.y > -400).sort((a, b) => a.d - (a.a ? 5 : 0) - b.d + (b.a ? 5 : 0)), want = new Set(seen.filter(o => o.d < 62).slice(0, REAL)); for (const o of this.L) if (o.a && !want.has(o)) { o.a.on = false; o.a.model.root.setEnabled(false); o.a = null; }
    for (const o of want) { if (!o.a) { const b = this.bodies.find(x => !this.L.some(q => q.a === x)); if (!b) continue; o.a = b; b.scale = b.body.scale = o.k; b.model.root.scaling.setAll(o.k); b.body.ph = o.ph; b.on = true; } const a = o.a; a.pos.copyFrom(o.pos); a.yaw = o.yaw; a.v = o.v; const B = a.body.p; B.speed = o.v; B.turn *= .9; B.alert *= 1 - damp(.6, dt); a.look(Vector3.DistanceSquared(p, o.pos) < 150 ? p.add(V3(0, 1.3, 0)) : null); a.draw(dt, eye, 200); o.ph = a.body.ph; if (o.d < 40 && R() < dt * .8) this.l.g.world.fx.emit({ p: o.pos.add(V3((R() - .5) * 2, .2, (R() - .5) * 2)), v: V3((R() - .5) * .8, .5, (R() - .5) * .8), life: 2.4, s0: .6, s1: 2.6, c: [.52, .44, .33], a: .16, spr: Spr.Puff, drag: 1 }); }
    const rows: One[][] = Array.from({ length: FRAMES }, () => []); for (const o of seen) if (!o.a) rows[Math.floor(o.ph * FRAMES) % FRAMES].push(o); this.far.forEach((m, i) => { const L = rows[i]; m.isVisible = L.length > 0; if (!L.length) return; const b = buffers(L.map(o => ({ x: o.pos.x, y: o.pos.y, z: o.pos.z, ry: o.yaw, s: o.k }))); m.thinInstanceSetBuffer('matrix', b.m, 16, false); m.thinInstanceSetBuffer('color', b.c, 4, false); });
  }
}
