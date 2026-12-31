import { HORSE_RAIL } from '../data/home';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from './index';
import { Animal, coat, loadHerd } from '../creatures/animal';
import type { Carrier } from '../characters/player';
import { waterLevel } from '../characters/player';
import type { Input } from '../input/input';
import { ride, stud } from '../quests/more';
import { DOOR } from '../data/more';
import type { Add } from '../town/settlement';
import { loadModel } from '../core/assets';
import { Humanoid } from '../characters/humanoid';
import { Npc } from '../characters/npc';
import { COATS, HORSE_MAX, HORSE_NAMES, RANGE, SITES } from '../data/frontier';
import { clamp, damp, V3, wrapPi } from '../core/math';
import { G } from '../rendering/globals';
import { t } from '../localization/he';
import type { Horse } from '../quests/frontier';
const SIZE = 1.12, DOWN = .95, R = Math.random;
interface Wild { a: Animal; coat: number; trust: number; t: number; mode: 'graze' | 'walk' | 'lie' | 'flee' | 'come'; to: Vector3 }
type Duty = 'door' | 'gift' | 'cart' | 'stable' | 'leave' | 'wait' | 'come' | 'ridden' | 'gone';
interface Mine { a: Animal; duty: Duty; t: number; idle: number }
interface Rider { a: Animal; n: Npc; path: [number, number][]; i: number; dir: number; wait: number; sp: number }
const POST: { id: string; model: string; dye: [number, number, number]; coat: number; path: [number, number][] }[] = [
  { id: 'courier', model: 'villager_b', dye: [1.5, .62, .5], coat: 3, path: [[17, 5], [30, 11], [44, 15], [60, 15], [78, 22], [92, 27]] }, { id: 'warden', model: 'villager_a', dye: [.55, .85, 1.35], coat: 4, path: [[-11, -23], [-16, -34], [-34, -52], [-44, -74], [-52, -92], [-60, -118]] }];
/** Wild herd, the founder's own horses, townspeople on horseback and horses tied in town. */
const DRAFT = 5;
export class Horses {
  wild: Wild[] = []; mine: Mine[] = []; riders: Rider[] = []; tied: { a: Animal; t: number }[] = []; private site = 0; private stay = 0; private center = V3(); private kind = 0; private tmp = V3(); /** the horse under the founder */ ride: Mine | null = null; private hop = 0; private said = false;
  constructor(private f: Frontier) {}
  async load() {
    const g = this.f.g, L = await loadHerd(g.stage, 'horse.glb', 3 + HORSE_MAX + 4 + DRAFT), mk = (c: number, scale = SIZE) => { const m = L.shift()!; g.dressUp(m, 1.5); coat(m, COATS[c]); m.root.setEnabled(false); const a = new Animal(g.world, m, 'horse', scale); a.body.onStep = (x, z, v) => { const s = Math.sin(a.yaw), k = Math.cos(a.yaw), p = V3(a.pos.x + x * k + z * s, a.pos.y, a.pos.z - x * s + z * k); g.audio.play(waterLevel(p.x, p.z) > p.y ? 'step_water' : 'hoof', p, clamp(v / 9, .3, 1)); if (v > 7) g.dust(p, 2, .7); }; a.body.onSpray = () => this.f.spray(a.pos.add(V3(0, 1.3, 0)), 4, 1); return a; };
    for (let i = 0; i < 3; i++) { const c = [5, 2, 1][i], a = mk(c, SIZE * (i === 1 ? 1.05 : .97)); a.gear(false); a.on = true; this.wild.push({ a, coat: c, trust: 0, t: R() * 4, mode: 'graze', to: V3() }); }
    for (let i = 0; i < HORSE_MAX; i++) this.mine.push({ a: mk(0), duty: 'gone', t: 0, idle: 0 });
    for (const [i, d] of POST.entries()) { const a = mk(d.coat), m = await loadModel(g.stage, d.model + '.glb', null, d.dye); g.dressUp(m, 1); const n = new Npc({ id: d.id, x: d.path[1][0], z: d.path[1][1], face: 0, idle: 0, route: [] }, new Humanoid(m), g.world.col), r: Rider = { a, n, path: d.path, i: 1, dir: 1, wait: 0, sp: i ? 1.8 : 4 }; a.place(d.path[1][0], d.path[1][1], 0); a.on = true; n.seat = () => { const s = V3(); a.seat(s, DOWN * n.body.k); return { pos: s, rot: a.rotation, yaw: a.yaw, speed: a.v, gait: a.body.ph, turn: a.turning }; }; g.npcs.push(n); this.riders.push(r); }
    SITES.rails.forEach(([x, z, ry], i) => { const a = mk(i ? 0 : 5), s = Math.sin(ry), c = Math.cos(ry); a.place(x - s * 1.55 + c * .2, z - c * 1.55 - s * .2, ry); a.on = true; this.f.g.world.col.circle(a.pos.x - s * .5, a.pos.z - c * .5, .7, a.pos.y - 1, a.pos.y + 2.2); this.tied.push({ a, t: 0 }); }); for (let i = 0; i < DRAFT; i++) this.draft.push(mk([1, 5, 2, 0, 4][i], SIZE * 1.06));
    this.herd(0); this.sync();
  }
  /** Strong horses of the teams, kept out of sight until something has to be pulled. Slots from..: whoever asks for them moves them. */
  draft: Animal[] = []; team(n: number, of: number, f?: (i: number, a: Animal) => void, dt = 0, eye?: Vector3, from = 0) { for (let i = 0; i < of; i++) { const a = this.draft[from + i]; if (!a) continue; if (i >= n || !f) { if (a.on) { a.on = false; a.model.root.setEnabled(false); } continue; } a.on = true; const P = a.body.p; P.turn = P.graze = P.air = P.swim = P.alert = P.rear = P.lie = 0; f(i, a); if (eye) a.draw(dt, eye, 170); } }
  // ---------------------------------------------------------------- owned
  private list() { return this.f.s.horses; }
  name(h: Horse) { return t('horse.names.' + HORSE_NAMES[h.name % HORSE_NAMES.length]); }
  /** Bring bodies in line with the saved list; everyone who is not out waits by the stable. */
  sync() { const L = this.list(); this.ride = null; this.door = -1; this.mine.forEach((m, i) => { const h = L[i]; m.a.on = !!h; if (!h) { m.duty = 'gone'; m.a.model.root.setEnabled(false); if (!i) { coat(m.a.model, COATS[3]); m.a.gear(true); m.a.on = true; m.duty = 'gift'; this.stand(m); } return; } coat(m.a.model, COATS[h.coat % COATS.length]); m.a.gear(true); this.home(i); }); }
  /** Which of them stands at the founder's door. There is always one. */
  private door = -1; private stand(m: Mine) { const [x, z, r] = DOOR.horse; m.a.place(x, z, r); }
  /** Not on the road with a cart. */
  free(i: number) { const m = this.mine[i]; return !!m && !!this.list()[i] && m.duty !== 'cart' && m.duty !== 'gone'; }
  /** Between the shafts, or back from the road. */
  harness(i: number, on: boolean) { const m = this.mine[i]; if (!m) return; if (this.ride === m) this.ride = null; if (this.door === i) this.door = -1; if (on) m.duty = 'cart'; else { m.a.on = true; m.a.place(m.a.pos.x, m.a.pos.z, m.a.yaw); m.duty = 'wait'; m.t = 0; } }
  /** The town sends the first horse to the founder's own door. */
  gift(p: Vector3, add: Add) { const m = this.mine[0]; if (m?.duty === 'gift' && this.f.past() && Math.hypot(p.x - m.a.pos.x, p.z - m.a.pos.z) < 2.8) add(.4, t('horse.gift'), () => void this.take()); }
  private async take() { const f = this.f, g = f.g, L = this.list(), m = this.mine[0]; if (L.length) return; g.adv.reach(1.2); m.a.body.p.calm = 1; const id = await g.ui.choose(t('horse.adopt'), t('horse.giftSub'), HORSE_NAMES.map((n, i) => ({ id: String(i), icon: 'horse', name: t('horse.names.' + n) })), t('horse.later')); m.a.body.p.calm = 0; if (id === null || L.length) return; L.push({ coat: 3, name: +id, care: 0 }); f.s.mount = 0; m.duty = 'wait'; m.t = 0; f.hearts(m.a.pos.add(V3(0, 1.6, 0)), 26, [2.4, 1.6, .8]); g.adv.say(this.name(L[0]), t('horse.yours'), 'gift'); g.ui.toast(t('horse.callTip')); void g.saveTo('auto', true); }
  private home(i: number) { if (this.door < 0 || this.door === i) { this.door = i; this.mine[i].duty = 'stable'; this.stand(this.mine[i]); return; } const m = this.mine[i], [x, z] = this.rail(i); m.duty = 'stable'; m.a.place(x, z, HORSE_RAIL.yaw); }
  /** Its place at the rail in the yard: whoever is not at the door. */
  private rail(i: number) { return HORSE_RAIL.stands[this.mine.map((_, k) => k).filter(k => k !== this.door).indexOf(i)] ?? HORSE_RAIL.stands[0]; }
  /** Whistle: gallops in from wherever it is, from out of sight if that is far. */
  call(i: number) { const g = this.f.g, m = this.mine[i], P = g.player; if (!this.free(i) || P.state !== 'foot') return false; if (this.door === i) this.door = -1; this.f.s.mount = i; const d = Vector3.Distance(m.a.pos, P.pos); if (d > 60) { const ha = Math.atan2(m.a.pos.x - P.pos.x, m.a.pos.z - P.pos.z); /* from the side where home is, unless that would show it appear */ for (let k = 0; k < 14; k++) { const seen = Math.cos(ha - g.cam.yaw) > .35, a = k < 6 && !seen ? ha + (R() - .5) * .3 * k : g.cam.yaw + Math.PI + (R() - .5) * 2.4, r = 34 - k, x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r, y = g.world.col.ground(x, z, P.pos.y + 6, 2); if (y > -40 && Math.abs(y - P.pos.y) < 9 && waterLevel(x, z) < y + .3 && !g.world.col.resolve({ x, y: y + .3, z }, 1, 1.6)) { m.a.place(x, z, a + Math.PI, y + 1); break; } if (k === 13) return false; } } m.duty = 'come'; m.t = 0; g.audio.play('neigh', m.a.pos.add(V3(0, 1, 0))); return true; }
  /** Out in the field and not already on the way home. */
  out(i: number) { const m = this.mine[i]; return !!m && (m.duty === 'wait' || m.duty === 'come'); }
  /** Trots off to the stable. Once it is out of sight it is simply there. */
  goHome(i: number) { const m = this.mine[i]; if (!this.out(i)) return false; m.duty = 'leave'; m.t = 0; this.f.g.audio.play('neigh', m.a.pos.add(V3(0, 1, 0)), .6); return true; }
  mount(m: Mine) { const g = this.f.g, P = g.player, a = m.a, up = V3(); if (this.door === this.mine.indexOf(m)) this.door = -1; m.duty = 'ridden'; this.ride = m; this.f.s.mount = this.mine.indexOf(m); let k = 0; const from = P.pos.clone(), C: Carrier = { name: 'horse', pos: P.pos.clone(), rot: P.rot.clone(), yaw: P.yaw, speed: 0, move: 'air', big: .22, focus: V3(), jump: () => { if (k >= 1 && !a.aloft) { if (a.body.p.swim) return; a.leap((5.4 + Math.min(1.6, a.v * .14)) * this.trait(m).jump); g.audio.play('jump', a.pos); } },
      drive: (dt: number, I: Input, mag: number, wx: number, wz: number) => { k = Math.min(1, k + dt / .75); if (k >= 1) this.rein(dt, m, I, mag, wx, wz); else a.go(dt, null, 0); this.f.place(a, dt); a.seat(up, DOWN); const e = k * k * (3 - 2 * k); Vector3.LerpToRef(from, up, e, C.pos); C.pos.y += Math.sin(Math.PI * k) * .75; if (k >= 1) C.rot.copyFrom(a.rotation); else Quaternion.RotationYawPitchRollToRef(P.yaw + wrapPi(a.yaw - P.yaw) * e, 0, 0, C.rot); C.yaw = k >= 1 ? a.yaw : P.yaw + wrapPi(a.yaw - P.yaw) * e; C.speed = a.v; C.gait = a.body.ph; C.turn = a.turning; C.move = k < .8 ? 'air' : 'horse'; C.focus.copyFrom(a.pos); C.focus.y += 2.15; if (!a.aloft && !a.body.p.swim && k >= 1) P.safe.copyFrom(a.pos); } };
    P.carry(C); P.vel.y = 3; g.cloak.reset(); g.audio.play('jump', P.pos); if (!this.f.met('ridetip')) g.ui.toast(t('horse.rideTip')); }
  /** Four gaits from one stick: a gentle push walks, a full push trots, sprint gallops. */
  private trait(m: Mine) { return ride(stud(this.f.more, Math.max(0, this.mine.indexOf(m)))); }
  private rein(dt: number, m: Mine, I: Input, mag: number, wx: number, wz: number) { const a = m.a, T = this.f.works.track, k = this.trait(m), top = (this.f.boost > 0 ? 15.5 : 12.8) * k.speed * T.drag * this.f.supply.cart.drag, want = mag < .1 || T.hold ? 0 : a.body.p.swim ? 2.6 : I.sprint ? top : mag > .6 ? 5.4 : 1.9; let y: number | null = mag > .1 ? Math.atan2(wx, wz) : null, sp = want; if (y !== null) { const e = Math.abs(wrapPi(y - a.yaw)); if (e > 1.9 && a.v > 6) sp = 3; const r = 1.6 + a.v * .16, x = a.pos.x + Math.sin(a.yaw) * r, z = a.pos.z + Math.cos(a.yaw) * r, h = this.f.g.world.col.ground(x, z, a.pos.y + .3, 1.1), wet = waterLevel(x, z) > h; if (!a.aloft && !wet && h < a.pos.y - 3.2) { sp = 0; if (a.v > 3) { a.v = 0; this.hop = .8; this.f.g.audio.play('neigh', a.pos); } } } this.hop = Math.max(0, this.hop - dt); a.body.p.rear = this.hop > 0 ? 1 : 0; a.body.p.alert = clamp(a.v / 9, 0, 1) * .4; a.body.p.graze = 0; a.go(dt, this.hop > 0 ? null : y, sp, { rate: (2.9 - a.v * .09) * k.turn, accel: sp > a.v ? 1.7 : 2.6, swim: true, free: true }); }
  dismount() { const m = this.ride, g = this.f.g, P = g.player; if (!m || m.a.aloft || m.a.body.p.swim) return false; for (const s of [1, -1]) { const x = m.a.pos.x + Math.cos(m.a.yaw) * 1.15 * s, z = m.a.pos.z - Math.sin(m.a.yaw) * 1.15 * s, y = g.world.col.ground(x, z, m.a.pos.y + .5, 1); if (Math.abs(y - m.a.pos.y) > 1.4 && s === 1) continue; P.drop(V3(x, Math.max(y, m.a.pos.y) + .7, z)); P.yaw = m.a.yaw; break; } m.duty = 'wait'; m.t = 0; m.idle = 0; this.ride = null; g.cloak.reset(); return true; }
  /** When something else takes the founder away: a door, a portal, a loaded save. */
  leave() { if (this.ride) { this.ride.duty = 'wait'; this.ride = null; } }
  /** A hand held out: she leans in, and from now on she is one of the family. */
  async adopt(w: Wild) { const f = this.f, g = f.g, L = this.list(); if (L.length >= HORSE_MAX) { g.ui.toast(t('horse.full')); return; } g.adv.reach(1.2); g.audio.play('purr', w.a.pos, .6); w.a.body.p.calm = 1; f.hearts(w.a.pos.add(V3(0, 1.6, 0)), 26, [2.4, 1.6, .8]); const used = L.map(h => h.name), id = await g.ui.choose(t('horse.adopt'), t('horse.adoptSub'), HORSE_NAMES.map((n, i) => ({ id: String(i), icon: 'horse', name: t('horse.names.' + n), off: used.includes(i) })), t('horse.later')); w.a.body.p.calm = 0; if (id === null) { w.trust = .7; return; }
    const i = L.length; L.push({ coat: w.coat, name: +id, care: 0 }); const m = this.mine[i]; coat(m.a.model, COATS[w.coat]); m.a.gear(true); m.a.on = true; m.a.place(w.a.pos.x, w.a.pos.z, w.a.yaw, w.a.pos.y + 1); m.duty = 'wait'; m.idle = 0; f.s.mount = i; w.a.on = false; w.a.model.root.setEnabled(false); w.trust = 0; w.coat = (w.coat + 2 + i) % COATS.length; g.adv.say(this.name(L[i]), t('horse.yours'), 'gift'); g.ui.toast(t('horse.callTip')); void g.saveTo('auto', true); }
  care(i: number) { const h = this.list()[i], m = this.mine[i], g = this.f.g; if (!h) return; g.adv.reach(1); m.a.body.p.calm = 1; m.t = -3; g.audio.play('purr', m.a.pos, .5); this.f.hearts(m.a.pos.add(V3(0, 1.7, 0)), 18, [2.4, 1.6, .8]); if (this.f.ready('care' + i, 60)) { h.care++; g.ui.toast(t('horse.cared', { name: this.name(h) })); } }
  // ---------------------------------------------------------------- the herd
  private herd(i: number) { this.site = i % RANGE.length; const [x, z] = RANGE[this.site]; this.center.set(x, 0, z); this.stay = 110 + R() * 60; this.wild.forEach((w, k) => { const a = k * 2.1 + R(); w.a.on = true; coat(w.a.model, COATS[w.coat]); w.a.gear(false); w.a.place(x + Math.cos(a) * 6, z + Math.sin(a) * 6, R() * 6); w.mode = 'graze'; w.trust = 0; }); }
  /** Where the wild ones are now: for the map, and for a lost foal. */
  get where() { return this.center; }
  /** Brings the herd to a place, for a story; it stays there a while. */
  gather(p: Vector3) { this.center.copyFrom(p); this.stay = 260; this.wild.forEach((w, i) => { const a = i * 2.1; w.a.place(p.x + Math.sin(a) * 4, p.z + Math.cos(a) * 4, a); w.mode = 'graze'; w.t = 8; w.trust = .3; }); }
  befriend() { for (const w of this.wild) { w.trust = 1; w.mode = 'graze'; w.t = 12; } }
  scare(p: Vector3, r: number) { for (const w of this.wild) if (Vector3.Distance(w.a.pos, p) < r) this.bolt(w, p); }
  private bolt(w: Wild, p: Vector3) { if (w.mode === 'flee') return; w.mode = 'flee'; w.t = 3.5 + R() * 2; w.trust = Math.max(0, w.trust - .4); const a = Math.atan2(w.a.pos.x - p.x, w.a.pos.z - p.z) + (R() - .5) * .8; w.to.set(w.a.pos.x + Math.sin(a) * 60, 0, w.a.pos.z + Math.cos(a) * 60); if (this.f.ready('neigh', 3)) this.f.g.audio.play('neigh', w.a.pos); }
  private roam(dt: number, p: Vector3, pv: number, foot: boolean, eye: Vector3) {
    const far = Math.hypot(p.x - this.center.x, p.z - this.center.z); this.stay -= dt; if (this.stay < 0) { const n = (this.site + 1) % RANGE.length, [x, z] = RANGE[n]; if (far > 170 && Math.hypot(p.x - x, p.z - z) > 90) this.herd(n); else { this.stay = 60; } }
    if (far > 330 && !this.live) return; for (const w of this.wild) {
      const a = w.a, P = a.body.p; if (!a.on) continue; const dx = p.x - a.pos.x, dz = p.z - a.pos.z, d = Math.hypot(dx, dz), near = d < 24 && Math.abs(p.y - a.pos.y) < 8; w.t -= dt; P.graze = P.lie = P.alert = P.calm = 0; let yaw: number | null = null, sp = 0;
      if (near && w.mode !== 'flee' && d < (foot ? 4 + pv * 1.9 : 13) && (pv > 3 || !foot)) this.bolt(w, p); if (w.mode === 'flee') { yaw = Math.atan2(w.to.x - a.pos.x, w.to.z - a.pos.z); sp = 11; if (w.t < 0) { w.mode = 'graze'; w.t = 4; } }
      else if (near && foot && d < 13) { P.alert = 1 - w.trust; P.calm = w.trust > .6 ? .7 : 0; const y = Math.atan2(dx, dz); if (Math.abs(wrapPi(y - a.yaw)) > .5) { yaw = y; sp = .02; } if (pv < 2.6) { const was = w.trust; w.trust = Math.min(1, w.trust + dt * (pv < .4 ? .17 : .09) * (d < 9 ? 1.2 : .6)); if (was < .5 && w.trust >= .5) { this.f.g.ui.toast(t('horse.closer')); if (this.f.ready('neigh', 3)) this.f.g.audio.play('snort', a.pos); } if (w.trust > .5 && d > 2.7) { yaw = y; sp = pv < 1 ? 1.1 : 0; } } if (!this.said) { this.said = true; this.f.g.ui.toast(t('horse.slow')); } a.look(p.add(V3(0, 1.5, 0))); a.go(dt, yaw, sp); a.draw(dt, eye); continue; }
      else { w.trust = Math.max(0, w.trust - dt * .02); if (w.t < 0) { const n = R(); w.mode = G.night > .5 && n < .5 ? 'lie' : n < .55 ? 'graze' : 'walk'; w.t = w.mode === 'walk' ? 6 : 6 + R() * 9; const q = R() * 6.28, r = 3 + R() * 9; w.to.set(this.center.x + Math.cos(q) * r, 0, this.center.z + Math.sin(q) * r); } if (w.mode === 'graze') P.graze = 1; else if (w.mode === 'lie') P.lie = 1; else { const l = Math.hypot(w.to.x - a.pos.x, w.to.z - a.pos.z); if (l < 1) w.t = 0; else { yaw = Math.atan2(w.to.x - a.pos.x, w.to.z - a.pos.z); sp = l > 26 ? 9 : l > 12 ? 4 : 1.5; } } }
      a.look(near ? p.add(V3(0, 1.4, 0)) : null); a.go(dt, yaw, sp); a.draw(dt, eye);
    }
  }
  // ---------------------------------------------------------------- frame
  /** The founder is at the living map: horses called there come to the front door by themselves. */ live = false;
  toDoor(i: number) { const m = this.mine[i]; if (!this.free(i)) return false; if (this.door === i) return true; m.duty = 'come'; m.t = 0; this.f.g.audio.play('neigh', undefined, .4); return true; }
  /** Everyone's place, for the map. */
  near(i: number) { const m = this.mine[i]; return !!m && Math.hypot(m.a.pos.x - DOOR.x, m.a.pos.z - DOOR.z) < 9; }
  duty(i: number) { return this.mine[i]?.duty; }
  update(dt: number, eye: Vector3, sky: boolean) {
    const g = this.f.g, P = g.player, p = P.pos, foot = P.state === 'foot', pv = (foot ? Math.hypot(P.vel.x, P.vel.z) : P.airspeed) * (g.adv.suit === 'leaf' ? .3 : 1); if (sky) { for (const a of this.all) a.model.root.setEnabled(false); return; } this.roam(dt, p, pv, foot, eye);
    this.mine.forEach((m, i) => { const a = m.a, B = a.body.p; if (m.duty === 'gone' || m.duty === 'ridden' || m.duty === 'cart') return; if (this.door < 0 && m.duty === 'stable' && (m.t += dt) > 1) { this.door = i; m.duty = 'door'; m.t = 0; } const T = this.live ? DOOR : p, side = this.live ? (i - 1) * 2.2 : 0, dx = T.x + side - a.pos.x, dz = T.z - 1.6 * Math.abs(side) - a.pos.z, d = Math.hypot(dx, dz); B.rear = B.lie = B.graze = B.alert = 0; if (m.t >= 0) B.calm = 0; m.t += dt; let yaw: number | null = null, sp = 0; if (m.duty === 'come') { yaw = Math.atan2(dx, dz); sp = d > 15 ? 13 : d > 7 ? 6 : 2.4; if (d < 3.1 || m.t > (this.live ? 150 : 22)) { m.duty = 'wait'; m.t = 0; } B.alert = .6; } else if (m.duty === 'wait') { m.idle = d > 110 && !this.live ? m.idle + dt : 0; if (m.idle > 20) { this.home(i); return; } if (d > 5 && m.t > 5) B.graze = Math.sin(m.t * .13 + i) > -.2 ? 1 : 0; if (d < 2 && Math.hypot(P.vel.x, P.vel.z) > 1.5 && foot) { yaw = a.yaw; sp = .8; } } else if (m.duty === 'door') { const hx = DOOR.horse[0] - a.pos.x, hz = DOOR.horse[1] - a.pos.z, l = Math.hypot(hx, hz); yaw = Math.atan2(hx, hz); sp = Math.min(5, .6 + l * .5); if (l < 1.4 || m.t > 45 || (!this.live && d > 95 && l > 12)) { this.home(i); return; } } else if (m.duty === 'leave') { if (this.door < 0) this.door = i; if (this.door === i) { m.duty = 'door'; m.t = 0; return; } const S = this.rail(i), hx = S[0] - a.pos.x, hz = S[1] - a.pos.z, l = Math.hypot(hx, hz); yaw = Math.atan2(hx, hz); sp = Math.min(9, 2.2 + m.t * 3); if (l < 1.5 || (!this.live && d > 62 && !this.f.settle.seen(a.pos)) || (!this.live && d > 88) || m.t > (this.live ? 90 : 26)) { this.home(i); return; } } else B.graze = Math.sin(G.time * .1 + i * 2) > .5 ? 1 : 0; a.look(d < 9 ? p.add(V3(0, 1.5, 0)) : null); a.go(dt, yaw, sp, { accel: 2.6 }); a.draw(dt, eye); });
    for (const r of this.riders) { const a = r.a, q = r.path[r.i], dx = q[0] - a.pos.x, dz = q[1] - a.pos.z, l = Math.hypot(dx, dz), d = Vector3.Distance(a.pos, p), B = a.body.p; if (r.n.talking || (foot && d < 4.4)) { a.go(dt, null, 0, { accel: 4 }); a.look(p.add(V3(0, 1.4, 0))); } else if ((r.wait -= dt) > 0) { a.go(dt, null, 0); B.graze = r.wait < 7 && r.wait > 1.5 ? 1 : 0; a.look(null); } else { B.graze = 0; a.look(null); if (l < 1.6) { r.i += r.dir; if (r.i < 0 || r.i >= r.path.length) { r.dir *= -1; r.i += r.dir * 2; r.wait = 8 + R() * 10; } } a.go(dt, Math.atan2(dx, dz), this.f.race === r ? 9.6 : r.sp, { free: Vector3.DistanceSquared(a.pos, eye) > 1e4 }); } a.draw(dt, eye); }
    this.tied.forEach((q, i) => { const d = Vector3.Distance(q.a.pos, p); q.a.look(d < 7 ? p.add(V3(0, 1.4, 0)) : null); q.a.body.p.graze = d > 5 && Math.sin(G.time * .09 + i * 3) > .3 ? .55 : 0; q.a.go(dt, null, 0); q.a.draw(dt, eye, 70); }); void damp; void this.tmp; void this.kind;
  }
  get all() { return [...this.wild.map(w => w.a), ...this.mine.map(m => m.a), ...this.riders.map(r => r.a), ...this.tied.map(q => q.a), ...this.draft]; }
}
