import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from './index';
import type { Carrier } from '../characters/player';
import type { Input } from '../input/input';
import { type Pack, buffers } from '../world/instances';
import { heightAt, REALM } from '../world/layout';
import { SHIP_COST, SITES } from '../data/frontier';
import { PLACES } from '../data/world';
import { Spr } from '../rendering/fx';
import { G } from '../rendering/globals';
import { clamp, damp, smooth, V3, wrapPi } from '../core/math';
import { t } from '../localization/he';
/** The rooms hang far from the island, like the founder's house. Local coordinates: bow at +z. */
export const CABIN = { x: 600, y: 400, z: -1200, hx: 3.1, hz: 8.9 };
const WHEEL = V3(CABIN.x, CABIN.y, CABIN.z + 6), CHART = V3(CABIN.x - 1.2, CABIN.y, CABIN.z + 5.2), FIRE = V3(CABIN.x + 1, CABIN.y, CABIN.z), BED = V3(CABIN.x + .8, CABIN.y, CABIN.z - 7), DOOR = V3(CABIN.x, CABIN.y, CABIN.z - 3.9), KEEL = 5.2;
const l0 = (a: Vector3, b: Vector3) => Math.hypot(a.x - b.x, a.z - b.z);
export class Ship {
  pos = V3(); yaw = 0; private v = 0; private turn = 0; private vy = 0; private hull: Mesh | null = null; private screws: Mesh[] = []; private room: Mesh | null = null; private rot = new Quaternion(); private roll = 0; private pitch = 0; inside = false; helm = false; to: { p: Vector3; name: string } | null = null; private ashore = V3(); private spin = 0;
  constructor(private f: Frontier) {}
  get dock() { const S = SITES.dock; return V3(S.x, heightAt(S.x, S.z) + KEEL + 2, S.z + 1.2); }
  get owned() { return !!this.f.s.ship; }
  /** Town dock, and the rooms once the pack has arrived. */
  build(pack: Pack) {
    const g = this.f.g, w = g.world, S = SITES.dock, y = heightAt(S.x, S.z), d = pack.clone('dock', w.mats.prop); d.position.set(S.x, y - .05, S.z); d.rotation.y = S.ry; d.freezeWorldMatrix(); w.stage.cast(d); w.stage.range(d, 0, 300); w.col.platform({ x: S.x, z: S.z, r: 3.5, h: (x, z) => (Math.hypot(x - S.x, z - S.z) < 3.4 ? y + .37 : null) }); w.col.circle(S.x - Math.sin(S.ry) * 2.3, S.z - Math.cos(S.ry) * 2.3, .45, y - 1, y + 9);
    const m = this.room = pack.clone('shiproom', w.mats.prop), { x, y: Y, z, hx, hz } = CABIN; m.position.set(x, Y, z); m.alwaysSelectAsActiveMesh = true; m.setEnabled(false); w.col.platform({ x, z, r: 10, h: (a, b) => (Math.abs(a - x) < hx + .5 && Math.abs(b - z) < hz + .5 ? Y : null) }); for (const s of [-1, 1]) { w.col.box(x + s * (hx + .3), z, .5, hz + 1, 0, Y - 5, Y + 9); w.col.box(x, z + s * (hz + .2), hx + 1, .5, 0, Y - 5, Y + 9); for (const k of [-1, 1]) w.col.box(x + k * 2.25, z + s * 3.05, 1.05, .14, 0, Y - 1, Y + 3); }
    // furniture: wheel stand, chart table, sofa, fire bowl, garden bed
    w.col.circle(x, z + 7.1, .5, Y - 1, Y + 1.6); w.col.circle(x - 1.95, z + 5.6, .7, Y - 1, Y + 1.2); w.col.box(x - 2.4, z, .5, 1.6, 0, Y - 1, Y + 1); w.col.circle(x + 1.75, z, .6, Y - 1, Y + 1); w.col.box(x + 1.95, z - 7.2, .6, .9, 0, Y - 1, Y + 1);
    const mk = (n: string, at: [number, number, number][]) => { const q = w.packs.landmarks.clone(n, w.mats.prop), b = buffers(at.map(p => ({ x: p[0], y: p[1], z: p[2], c: [1.02, .92, .84] as [number, number, number] }))); q.thinInstanceSetBuffer('matrix', b.m, 16, true); q.thinInstanceSetBuffer('color', b.c, 4, true); q.alwaysSelectAsActiveMesh = true; q.setEnabled(false); w.stage.cast(q); return q; }; this.hull = mk('airship', [[0, 0, 0]]); this.f.emblem.sail(this.hull, 'ship'); this.screws = w.placed.screw.map(o => { const q = mk('screw', [[0, 0, 0]]); q.parent = this.hull; q.position.copyFrom(o.position); q.metadata = q.position.x; return q; });
  }
  sync() { this.inside = this.helm = false; this.room?.setEnabled(false); this.to = null; const s = this.f.s.ship; if (s) { this.pos.set(s[0], s[1], s[2]); this.yaw = s[3]; } this.v = this.vy = this.turn = 0; }
  private keep() { if (this.f.s.ship) this.f.s.ship = [+this.pos.x.toFixed(1), +this.pos.y.toFixed(1), +this.pos.z.toFixed(1), +this.yaw.toFixed(2)]; }
  /** Bought from the engineer, once the first flight is behind the founder. */
  async buy() { const f = this.f, g = f.g, id = await g.ui.choose(t('ship.title'), t('ship.sub'), [{ id: 'buy', icon: 'ship', name: t('ship.name'), desc: t('ship.desc'), tag: t('items.cost', { n: SHIP_COST }) }], t('shop.close')); if (id !== 'buy') return; if (!f.spend(SHIP_COST)) return; const d = this.dock; f.s.ship = [d.x, d.y, d.z, SITES.dock.ry]; this.sync(); g.adv.say(t('ship.name'), t('ship.yours'), 'gift'); void g.saveTo('auto', true); }
  /** Comes to the founder by itself and waits overhead. */
  come() { const g = this.f.g, p = g.player.pos; if (Vector3.Distance(this.pos, p) > 220) { const a = Math.atan2(this.pos.x - p.x, this.pos.z - p.z); this.pos.set(p.x + Math.sin(a) * 170, p.y + 60, p.z + Math.cos(a) * 170); } this.to = { p: V3(p.x + Math.sin(g.player.yaw) * 5, p.y + KEEL + 4.5, p.z + Math.cos(g.player.yaw) * 5), name: '' }; g.audio.play('horn', this.pos); g.ui.toast(t('ship.comes')); }
  /** Away from the dock and not already sailing back to it. */
  get out() { const d = this.dock; return this.owned && !this.helm && !this.inside && Math.hypot(this.pos.x - d.x, this.pos.z - d.z) > 9 && !(this.to && Vector3.Distance(this.to.p, d) < 1); }
  goHome() { if (!this.out) return false; this.to = { p: this.dock, name: t('ship.dock') }; this.f.g.audio.play('horn', this.pos, .6); return true; }
  near(p: Vector3) { const h = this.pos.y - KEEL - p.y; return this.owned && Math.hypot(this.pos.x - p.x, this.pos.z - p.z) < 8 && h > -4 && h < 16; }
  // ---------------------------------------------------------------- rooms
  /** Moves the founder in, out, or to the wheel, behind a fade. */
  private async pass(fn: () => void) { const g = this.f.g; g.busy = true; await g.ui.fade(() => { fn(); g.cam.mode = 'third'; g.cloak.reset(); }); g.busy = false; }
  private rooms(on: boolean) { const g = this.f.g; this.inside = on; this.room!.setEnabled(on); g.world.outside = !on; g.cam.limit = on ? 2.9 : 11; }
  async board() { const P = this.f.g.player; this.ashore.copyFrom(P.onGround ? P.pos : P.safe); await this.pass(() => this.inn(DOOR, 0)); this.f.g.ui.toast(t('ship.name'), t('ship.inside')); }
  private inn(at: Vector3, yaw: number) { const g = this.f.g, P = g.player; this.rooms(true); P.teleport(V3(at.x, CABIN.y, at.z)); P.safe.copyFrom(this.ashore); P.yaw = g.cam.yaw = yaw; g.cam.pitch = .1; g.cam.snap(P.pos.add(V3(0, 1.5, 0))); }
  /** Out through the hatch: cloak open, down to whatever is below. */
  async leap() { const g = this.f.g, P = g.player; await this.pass(() => { this.rooms(false); P.teleport(V3(this.pos.x, this.pos.y - KEEL - 1.9, this.pos.z)); P.safe.copyFrom(this.ashore); P.onGround = false; P.yaw = g.cam.yaw = this.yaw; g.cam.snap(P.pos); this.keep(); }); g.ui.toast(t('ship.glide')); }
  async steer() { const g = this.f.g, P = g.player, C: Carrier = { name: 'ship', pos: V3(), rot: new Quaternion(), yaw: this.yaw, speed: 0, move: 'sit', big: 2.2, focus: V3(), hide: true, drive: (dt: number, I: Input, mag: number, wx: number, wz: number) => { this.sail(dt, mag > .1 ? Math.atan2(wx, wz) : null, mag * (I.sprint ? 23 : 14) * (1 + .12 * (this.f.s.settle?.mine.up.ship ?? 0)), ((I.jump ? 1 : 0) - (I.down ? 1 : 0)) * 7); C.pos.copyFrom(this.pos); C.pos.y -= 1; C.rot.copyFrom(this.rot); C.yaw = this.yaw; C.speed = this.v; C.focus.copyFrom(this.pos).addInPlaceFromFloats(0, 1.5, 0); } }; await this.pass(() => { this.rooms(false); this.helm = true; this.to = null; P.carry(C); C.pos.copyFrom(this.pos); P.pos.copyFrom(this.pos); g.cam.yaw = this.yaw; g.cam.pitch = .2; g.cam.snap(this.pos); }); if (!this.f.met('shiptip')) g.ui.toast(t('ship.how')); }
  async leaveHelm() { const P = this.f.g.player; await this.pass(() => { this.helm = false; P.carrier = null; this.inn(WHEEL, 0); this.keep(); }); }
  async chart() { const g = this.f.g, L = PLACES.filter(p => ['village', 'lake', 'perch', 'meadow', 'gate', 'temple', 'castle', 'rootown', 'solmara_town', 'frostveil_town', 'nympha_town'].includes(p.id)), id = await g.ui.choose(t('ship.chart'), t('ship.chartSub'), [{ id: 'dock', icon: 'home', name: t('ship.dock') }, ...L.map(p => ({ id: p.id, icon: /_town$|^rootown$/.test(p.id) ? 'leaf' : 'map', name: t('places.' + p.id) }))]); if (!id) return; const d = this.dock, p = L.find(q => q.id === id), y = p ? Math.max(g.world.col.ground(p.x, p.z, 400, 400), 8) + KEEL + 14 : 0, away = !!p && /_town$|^rootown$/.test(p.id); this.to = p ? { p: V3(p.x + (p.id === 'castle' ? 70 : away ? 9 : 0), away ? y + 6 : y, p.z - (p.id === 'castle' ? 60 : 0)), name: t('places.' + id) } : { p: d, name: t('ship.dock') }; g.audio.play('horn'); g.ui.toast(t('ship.away', { name: this.to.name })); }
  // ---------------------------------------------------------------- flight
  /** Heavy and calm: slow to turn, slow to stop, always level enough for a cup of tea. */
  /** Seconds left of rising over something tall that stood in the way. */
  private over = 0;
  private sail(dt: number, yaw: number | null, sp: number, up: number) { const p = this.pos, c = this.f.g.world.col; let st = 0; if (yaw !== null) { const e = wrapPi(yaw - this.yaw); st = clamp(e * .9, -.55, .55); if (Math.abs(e) > 1.5) sp *= .35; } this.turn += (st - this.turn) * damp(1.4, dt); this.yaw = wrapPi(this.yaw + this.turn * dt); this.v += (sp - this.v) * damp(.7, dt); this.vy += (up - this.vy) * damp(1.3, dt); p.x += Math.sin(this.yaw) * this.v * dt; p.z += Math.cos(this.yaw) * this.v * dt; p.y += this.vy * dt; const ahead = 9 + this.v * .8, s = Math.sin(this.yaw), k = Math.cos(this.yaw), low = Math.max(c.ground(p.x, p.z, p.y + 9, 4), c.ground(p.x + s * ahead, p.z + k * ahead, p.y + 16, 4), 3) + KEEL + 2; if (p.y < low) { p.y += (low - p.y) * damp(2.2, dt); this.vy = Math.max(this.vy, 0); if (low - p.y > 9) this.v *= 1 - damp(2, dt); } const q = { x: p.x, y: p.y - 2, z: p.z }; if (c.resolve(q, 4, 9)) { p.x = q.x; p.z = q.z; this.v *= .96; this.over = 3; } if (p.y > 260) this.vy = Math.min(this.vy, 0); const Z = REALM.elyndor, r = Math.hypot(p.x - Z.x, p.z - Z.z); if (r > Z.r) { p.x = Z.x + (p.x - Z.x) * Z.r / r; p.z = Z.z + (p.z - Z.z) * Z.r / r; } this.roll += (-this.turn * .16 - this.roll) * damp(1.6, dt); this.pitch += (clamp(-this.vy * .012, -.09, .09) - this.pitch) * damp(1.6, dt); }
  update(dt: number, eye: Vector3) {
    const h = this.hull; if (!h) return; if (this.inside) { h.setEnabled(false); this.lights(); }
    if (!this.owned) { h.setEnabled(false); return; }
    if (!this.helm) { const T = this.to; if (T) { this.over = Math.max(0, this.over - dt); const up = l0(T.p, this.pos) > 12 && this.over > 0, dx = T.p.x - this.pos.x, dz = T.p.z - this.pos.z, l = Math.hypot(dx, dz); this.sail(dt, l > 3 ? Math.atan2(dx, dz) : null, l > 3 ? clamp(l * .32, 2, up ? 7 : 27) : 0, up ? 9 : clamp(((l > 60 ? Math.max(T.p.y, 42) : T.p.y) - this.pos.y) * .5, -7, 8)); if (l < 5 && Math.abs(T.p.y - this.pos.y) < 2.5) { if (T.name) this.f.g.ui.toast(t('ship.there', { name: T.name })); this.to = null; this.keep(); } } else this.sail(dt, null, 0, 0); }
    const bob = Math.sin(G.time * .5) * .22, on = !this.inside && Vector3.Distance(this.pos, eye) < 620; h.setEnabled(on); Quaternion.RotationYawPitchRollToRef(this.yaw, this.pitch + Math.sin(G.time * .31) * .010, this.roll + Math.sin(G.time * .43) * .014, this.rot); if (!on) return; h.position.copyFrom(this.pos); h.position.y += bob - KEEL; (h.rotationQuaternion ??= new Quaternion()).copyFrom(this.rot); this.spin += dt * (2 + this.v * .7); this.screws.forEach((m, i) => (m.rotation.z = this.spin * (i ? 1 : -1)));
    const fx = this.f.g.world.fx; if (Vector3.DistanceSquared(this.pos, eye) < 120 * 120) { fx.sprite(this.pos.x, h.position.y + 5.2, this.pos.z, 1.5 + G.night, [2, 1.1, .4], .25 + G.night * .4, Spr.Puff, 1); if (G.night > .2) this.f.g.world.ambient.lights.push({ p: this.pos.add(V3(0, -1, 0)), r: 16, c: [1.5 * G.night, .9 * G.night, .4 * G.night] }); if (this.v > 9 && Math.random() < dt * 10) fx.emit({ p: V3(this.pos.x - Math.sin(this.yaw) * 7, h.position.y + 1, this.pos.z - Math.cos(this.yaw) * 7), life: 1.6, s0: .4, s1: 1.6, c: [.9, .97, 1], a: .16, spr: Spr.Puff }); }
  }
  private lights() { const { x, y, z } = CABIN, L = this.f.g.world.ambient.lights, k = 1 + .08 * Math.sin(G.time * 11) + .05 * Math.sin(G.time * 17), fx = this.f.g.world.fx; L.push({ p: V3(x + 1.5, y + .9, z), r: 7, c: [1.6 * k, .7 * k, .22 * k] }, { p: V3(x, y + 2.5, z + 5.8), r: 7, c: [.95, .78, .5] }, { p: V3(x, y + 2.5, z - 5.8), r: 7, c: [.6, .95, .6] }); fx.sprite(x + 1.55, y + .75, z, .7 * k, [2.2, .75, .12], .7, Spr.Ember, 1, G.time * 1.3); if (Math.random() < .1) fx.emit({ p: V3(x + 1.55, y + .8, z), v: V3(0, .8, 0), life: .8, s0: .04, s1: .01, c: [3, 1.3, .3], add: 1, spr: Spr.Spark, turb: 2 }); }
  offers(p: Vector3, add: (d: number, text: string, run: () => void) => void) { const at = (q: Vector3, r: number) => Math.hypot(p.x - q.x, p.z - q.z) < r, g = this.f.g; if (at(WHEEL, 1.35)) add(.4, t('ship.helm'), () => void this.steer()); if (at(CHART, 1.25)) add(.6, t('ship.chartPrompt'), () => void this.chart()); if (at(FIRE, 1.5)) add(1, t(G.night > .5 ? 'prompt.rest' : 'prompt.restNight'), () => void g.rest()); if (at(BED, 1.5)) this.f.garden.offer(this.f.s.cabin, add, .8); if (at(DOOR, 1.5)) add(1.2, t('ship.leap'), () => void this.leap()); }
  /** Where a save made on board puts the founder. */
  get shore() { return this.ashore; }
  drop() { if (this.inside || this.helm) { this.rooms(false); this.helm = false; } }
  get bed() { return V3(CABIN.x + 1.7, CABIN.y + .0, CABIN.z - 7.2); }
}
void smooth;
