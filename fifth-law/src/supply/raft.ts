import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Supply } from './index';
import { type Carrier, waterLevel } from '../characters/player';
import type { Input } from '../input/input';
import type { Add } from '../town/settlement';
import { heightAt, RIVER_S } from '../world/layout';
import { later } from '../world/vegetation';
import { Spr } from '../rendering/fx';
import { G } from '../rendering/globals';
import { ACT } from '../town/folk';
import { clamp, damp, V3, wrapPi } from '../core/math';
import { t } from '../localization/he';
const FROM = 60, TO = -128, LOGS = 14, SPAN = 2.2, LAND: [number, number] = [-31, -120];
interface Log { m: Mesh; s: number; u: number; r: number; got: number }
/** A raft of logs rides the river from the cliffs to the lake. The founder steers with a pole and gathers the trunks that float ahead. */
export class Raft {
  private P: { x: number; z: number; w: number; s: number }[] = []; private L = 0; private m: Mesh | null = null; private pole: Mesh | null = null; private logs: Log[] = []; private s = 0; private u = 0; private v = 0; private side = 0; private yaw = 0; private pos = V3(); private rot = new Quaternion(); on = false; private n = 0; private bump = 0; private round = 0; private ending = false;
  constructor(private o: Supply) { let s = 0; const R = RIVER_S.filter(p => p[1] <= FROM && p[1] >= TO); R.forEach((p, i) => { if (i) s += Math.hypot(p[0] - R[i - 1][0], p[1] - R[i - 1][1]); this.P.push({ x: p[0], z: p[1], w: p[3], s }); }); this.L = s; }
  static reserve() { const p = RIVER_S.find(q => q[1] <= FROM)!; later.push({ x: p[0] + p[3] + 2, z: p[1], r: 4 }, { x: p[0] - p[3] - 2, z: p[1], r: 4 }); }
  private get g() { return this.o.g; } private get f() { return this.o.f; }
  private at(s: number) { const P = this.P; let i = 1; while (i < P.length - 1 && P[i].s < s) i++; const a = P[i - 1], b = P[i], k = clamp((s - a.s) / (b.s - a.s || 1)), q = P[Math.min(P.length - 1, i + 1)], y0 = Math.atan2(b.x - a.x, b.z - a.z), y1 = Math.atan2(q.x - b.x, q.z - b.z); return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, w: a.w + (b.w - a.w) * k, yaw: q === b ? y0 : y0 + wrapPi(y1 - y0) * k }; }
  private spot(s: number, u: number) { const q = this.at(s), x = q.x + Math.cos(q.yaw) * u, z = q.z - Math.sin(q.yaw) * u; return { x, z, y: waterLevel(x, z), w: q.w, yaw: q.yaw }; }
  get at0() { return this.spot(3, 0); }
  /** Where it waits, for the page of works. */
  get atStart() { const p = this.at0; return V3(p.x, p.y + 2.4, p.z); }
  reset() { this.on = false; this.pole?.setEnabled(false); this.s = 3; this.v = this.side = 0; this.n = 0; this.ending = false; this.u = this.berth; this.lay(); }
  /** Close to the bank from which it can be reached. */
  private get berth() { const q = this.at(3), wl = waterLevel(q.x, q.z), rise = (d: number) => { let m = 0; for (const e of [2, 4, 7]) { const u = (q.w + e) * d, h = heightAt(q.x + Math.cos(q.yaw) * u, q.z - Math.sin(q.yaw) * u) - wl; m = Math.max(m, Math.abs(h) / (e + 1)); } return m; }; return (rise(1) <= rise(-1) ? 1 : -1) * (q.w - 1.9); }
  private lay() { const r = ++this.round; this.logs.forEach((l, i) => { l.s = 22 + (this.L - 40) * (i + .2 + .6 * ((i * .618 + r * .37) % 1)) / LOGS; const w = this.at(l.s).w - 2.4; l.u = (((i * 1.37 + r * .71) % 1) * 2 - 1) * Math.max(1, w) * .85; l.r = i * 1.9; l.got = 0; l.m.setEnabled(false); }); }
  private make() { const P = this.f.land.pack, w = this.g.world, prop = w.mats.prop, add = (n: string) => { const m = P.clone(n, prop); m.alwaysSelectAsActiveMesh = true; w.stage.cast(m); m.setEnabled(false); return m; }; this.m = add('l_raft'); this.m.rotationQuaternion = new Quaternion(); this.f.emblem.fly(this.m, -1, .2, -1.6); this.pole = add('l_pole'); for (let i = 0; i < LOGS; i++) this.logs.push({ m: add('l_log'), s: 0, u: 0, r: 0, got: 0 }); this.reset(); }
  offers(p: Vector3, add: Add) { if (!this.m || this.on || this.ending) return; const d = Math.hypot(p.x - this.pos.x, p.z - this.pos.z); if (d < 5.2 && Math.abs(p.y - this.pos.y) < 4) add(1, t('supply.raft.board'), () => this.start()); }
  private start() {
    const g = this.g, P = g.player; if (P.state !== 'foot' || this.on) return; this.on = true; this.n = 0; let k = 0; const from = P.pos.clone(), C: Carrier = { name: 'raft', pos: P.pos.clone(), rot: P.rot.clone(), yaw: P.yaw, speed: 0, move: 'ground', big: .3, focus: V3(), drive: (dt: number, _I: Input, mag: number, wx: number, wz: number) => { k = Math.min(1, k + dt / .7); this.steer(dt, k < 1 ? 0 : mag, wx, wz); const S = V3(this.pos.x - Math.sin(this.yaw) * 1.1, this.pos.y + .3, this.pos.z - Math.cos(this.yaw) * 1.1), e = k * k * (3 - 2 * k); Vector3.LerpToRef(from, S, e, C.pos); C.pos.y += Math.sin(Math.PI * k) * .9; C.yaw = P.yaw + wrapPi(this.yaw - P.yaw) * e; Quaternion.RotationYawPitchRollToRef(C.yaw, 0, 0, C.rot); C.speed = 0; C.focus.copyFrom(this.pos); C.focus.y += 1.9; P.safe.copyFrom(from); } };
    P.carry(C); g.cam.yaw = this.at(4).yaw; g.cam.pitch = .28; g.audio.play('jump', P.pos); this.pole!.parent = g.hero.model.joints.handR; this.pole!.position.set(-.04, -.06, .02); this.pole!.rotation.set(Math.PI / 2, 0, 0); this.pole!.setEnabled(true); g.ui.toast(t('supply.raft.name'), t('supply.raft.how')); if (this.f.agenda.track === 'find:work:raft') this.f.agenda.track = null;
  }
  /** While on the raft: step off at the nearest bank. */
  get prompt() { return this.on && !this.ending ? { text: t('supply.raft.leave'), run: () => void this.finish() } : null; }
  private steer(dt: number, mag: number, wx: number, wz: number) {
    const q = this.at(this.s), lat = (wx * Math.cos(q.yaw) - wz * Math.sin(q.yaw)) * mag, lon = (wx * Math.sin(q.yaw) + wz * Math.cos(q.yaw)) * mag, end = this.L - this.s; this.side += (clamp(lat, -1, 1) * 3.4 - this.side) * damp(1.9, dt); const want = (4 + 1.8 * clamp(lon, -1, 1)) * clamp(end / 9, .25, 1); this.v += (want - this.v) * damp(1.1, dt); this.s = Math.min(this.L, this.s + this.v * dt); this.u += this.side * dt; const w = Math.max(.6, q.w - SPAN); this.bump = Math.max(0, this.bump - dt);
    if (Math.abs(this.u) > w) { this.u = clamp(this.u, -w, w); if (Math.abs(this.side) > 1.2 && this.bump <= 0) { this.bump = 1; this.v *= .45; this.g.audio.play('thud', this.pos, .5); this.g.cam.shake(.1); this.f.spray(this.pos.add(V3(0, .3, 0)), 10, .9); } this.side *= -.35; }
    this.g.hero.overlay = { pose: ACT.sweep(G.time * .62), w: 1, rate: 8 }; for (const l of this.logs) if (!l.got && Math.abs(l.s - this.s) < 2.6 && Math.abs(l.u - this.u) < 2.3) { l.got = ++this.n; this.g.audio.play('hammer', this.pos, .5); this.f.spray(this.pos.add(V3(0, .2, 0)), 8, .8); this.g.ui.toast(t('supply.raft.log', { n: this.n }), undefined, true); }
    if (this.L - this.s < .6) void this.finish();
  }
  /** Ashore, and the wood goes to the store. */
  private async finish() {
    if (this.ending || !this.on) return; this.ending = true; const g = this.g, n = this.n, all = this.L - this.s < 3; g.busy = true; await g.ui.fade(() => { const p = this.bank(all); this.stop(); g.player.teleport(p); g.cam.snap(p.add(V3(0, 1.5, 0))); g.cloak.reset(); }); g.busy = false;
    const k = Math.min(n, Math.max(0, Math.floor(this.o.room('wood')))); if (k) { this.o.put('wood', k); this.f.pay(Math.ceil(n / 3)); if (all) this.f.settle.deed(1); g.adv.say(t('supply.raft.done'), t('supply.doneSub', { what: this.o.amount('wood', k) }), 'gift'); void g.saveTo('auto', true); } else g.ui.toast(t('supply.raft.none'));
  }
  private bank(all: boolean) { const c = this.g.world.col, y0 = this.pos.y; for (let r = all ? 0 : 5; r < 40; r += 1.5) for (let i = 0; i < 16; i++) { const a = i * .3927, x = (all ? LAND[0] : this.pos.x) + Math.sin(a) * r, z = (all ? LAND[1] : this.pos.z) + Math.cos(a) * r, h = heightAt(x, z); if (h > waterLevel(x, z) + .35 && h < y0 + 6 && !c.blocks(x, z, .7, h + .3, h + 2, new Set())) return V3(x, c.ground(x, z, h + 1.5, 1) + .02, z); } return this.g.player.safe.clone(); }
  /** A door, a portal or a loaded save. */
  stop() { if (!this.on) return; const g = this.g; if (g.hero.overlay) g.hero.overlay = { ...g.hero.overlay, w: 0, rate: 7 }; if (g.player.carrier?.name === 'raft') g.player.drop(this.bank(false)); this.reset(); }
  update(dt: number, eye: Vector3, sky: boolean) {
    const far = sky || Math.hypot(eye.x - 30, eye.z + 10) > 260; if (!this.m) { if (far) return; this.make(); } const m = this.m!; if (far) { m.setEnabled(false); return; } const q = this.spot(this.s, this.u), wob = Math.sin(G.time * 1.3) * .02, want = wrapPi(q.yaw + clamp(this.side * .12, -.5, .5)); if (!this.on) this.yaw = want; else this.yaw = wrapPi(this.yaw + wrapPi(want - this.yaw) * damp(2, dt)); this.pos.set(q.x, q.y + .04 + Math.sin(G.time * 1.7) * .03, q.z); Quaternion.RotationYawPitchRollToRef(this.yaw, wob, wob * 1.2 - this.side * .012, this.rot); m.position.copyFrom(this.pos); m.rotationQuaternion!.copyFrom(this.rot); m.setEnabled(Math.hypot(this.pos.x - eye.x, this.pos.z - eye.z) < 160);
    for (const l of this.logs) { if (l.got) { const i = l.got - 1, row = i % 4, up = Math.floor(i / 4); l.m.parent = m; l.m.position.set(0, .42 + up * .34, 1.95 - row * .46 - (up % 2) * .22); l.m.rotation.set(0, 0, 0); l.m.setEnabled(true); continue; } const near = Math.abs(l.s - this.s) < 75 && (this.on || l.s < 60); l.m.setEnabled(near); if (!near) continue; l.m.parent = null; const p = this.spot(l.s, l.u); l.m.position.set(p.x, p.y + Math.sin(G.time * 1.6 + l.r) * .05, p.z); l.m.rotation.set(0, l.r + Math.sin(G.time * .3 + l.r) * .2, Math.sin(G.time * 1.1 + l.r) * .05); }
    if (this.on && Math.random() < dt * 7) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), u = (Math.random() - .5) * 2.8; this.g.world.fx.emit({ p: V3(this.pos.x + s * 2.7 + c * u, this.pos.y + .1, this.pos.z + c * 2.7 - s * u), v: V3(s * .6, .7, c * .6), life: .7, s0: .1, s1: .3, c: [.9, 1, 1.05], a: .4, spr: Spr.Puff, g: 1.5 }); }
  }
}
