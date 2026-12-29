import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Add, Settlement, Task } from './settlement';
import { GUESTS, type Guest, LOTS, TRAVELLERS, type Traveller } from '../data/settle';
import { nextTrip, stands, visitor } from '../quests/settle';
import { FALL, heightAt } from '../world/layout';
import { G } from '../rendering/globals';
import { Spr } from '../rendering/fx';
import { V3 } from '../core/math';
import { lines, t } from '../localization/he';
import { ACT } from './folk';
/** One guest at a time on the porch. Whoever is helped comes back a few days later. */
export class Inn {
  waiting: { g: Guest; back: boolean } | null = null; private told = '';
  constructor(private c: Settlement) {}
  /** Where the guest stands: beside the porch steps, looking at the road. */
  get at() { const L = LOTS.inn, s = Math.sin(L.ry), c = Math.cos(L.ry), a = 2.4, b = 6.7, x = L.x + a * c + b * s, z = L.z - a * s + b * c; return V3(x, heightAt(x, z), z); }
  update(_dt: number) {
    const C = this.c, s = C.s, d = C.day; if (!stands(s, 'inn')) { this.waiting = null; return; } if (s.guest) this.waiting = { g: GUESTS.find(x => x.id === s.guest!.id)!, back: false }; else { const v = d >= s.next.guest ? visitor(s, d) : null; this.waiting = v ? { g: GUESTS.find(x => x.id === v.id)!, back: v.back } : null; }
    const W = this.waiting, p = this.at; if (!W) { C.folk.free('guest'); this.told = ''; return; } if (this.told !== W.g.id + W.back) { C.folk.free('guest'); this.told = W.g.id + W.back; if (!s.guest) C.g.ui.toast(t(W.back ? 'inn.again' : 'inn.new', { name: t(`guest.${W.g.id}.name`) })); }
    if (!C.near(p.x, p.z, 85)) return; const n = C.folk.who('guest', W.g, p.x, p.z, LOTS.inn.ry); if (!n) return; if (!n.talking && !s.guest && C.near(p.x, p.z, 40)) C.g.world.fx.sprite(n.pos.x, n.pos.y + 2.35 + .06 * Math.sin(G.time * 2), n.pos.z, .42, [2.4, 1.8, .6], .95, Spr.Spark, 1);
  }
  offers(p: Vector3, add: Add) { const n = this.c.folk.get('guest'); if (!n || !this.waiting) return; const d = Math.hypot(p.x - n.pos.x, p.z - n.pos.z); if (d < 3) add(d * .5, t('prompt.talk', { name: t(`guest.${this.waiting.g.id}.name`) }), () => void this.talk()); }
  private async talk() {
    const C = this.c, s = C.s, W = this.waiting, n = C.folk.get('guest'); if (!W || !n) return; const u = W.g, k = `guest.${u.id}`, name = t(k + '.name'); if (W.back) { await C.chat(n, name, lines(k + '.back')); s.back.push(u.id); s.next.guest = C.day + 1; C.gift(u.gift); if (u.stay) { C.g.adv.say(name, t('settle.stays'), 'gift'); C.welcome(u.id); } C.deed(2); return; }
    if (!s.guest) { await C.chat(n, name, lines(k + '.ask')); s.guest = { id: u.id, hits: [] }; C.track = 'guest'; C.g.adv.syncSides(); C.g.adv.say(name, t(k + '.todo'), 'chime'); return; } if (s.guest.hits.length < u.n) { await C.chat(n, name, [t(k + '.todo')]); C.track = 'guest'; return; }
    await C.chat(n, name, lines(k + '.end')); s.helped[u.id] = C.day; s.guest = null; s.next.guest = C.day + 1; if (C.track === 'guest') C.track = null; C.gift(u.gift); C.g.adv.syncSides(); C.deed(1);
  }
}
type Way = 'foot' | 'horse' | 'ship';
/** Someone stuck on the way who needs company into town: on foot, on horseback or by airship, each with its own small adventure. */
export class Road {
  private way: Way | null = null; private lost: { m: Mesh; p: Vector3; got: boolean } | null = null; private did = false; private start = 0; private view = false; private up = false;
  constructor(private c: Settlement) {}
  private get who(): Traveller | null { return TRAVELLERS.find(x => x.id === this.c.s.trip) ?? null; }
  private get end() { return V3(-6, 10, -20); }
  reset() { this.way = null; this.did = this.view = this.up = false; this.drop(); this.c.folk.free('road'); }
  private drop() { if (this.lost) { this.c.g.world.stage.uncast(this.lost.m); this.lost.m.dispose(); this.lost = null; } }
  get mark() { const u = this.who; if (!u) return null; const n = this.c.folk.get('road'); return n && this.way ? { x: n.pos.x, z: n.pos.z } : { x: u.at[0], z: u.at[1] }; }
  task(): Task | null { const u = this.who; if (!u) return null; const go = !!this.way, L = this.lost && !this.lost.got ? this.lost : null; return { id: 'trip', title: t(`road.${u.id}.name`), text: t(!go ? 'road.find' : L ? `road.${this.way}.lost` : this.way === 'horse' && !this.up ? 'road.horse.wait' : this.way === 'ship' && !this.view ? 'road.ship.view' : 'road.to'), n: 0, of: 0, at: !go ? V3(u.at[0], heightAt(u.at[0], u.at[1]) + 2.4, u.at[1]) : L ? L.p.add(V3(0, 1, 0)) : this.way === 'ship' && !this.view ? V3(FALL.x, 40, FALL.z1 - 26) : this.end.add(V3(0, 2, 0)) }; }
  offers(p: Vector3, add: Add) { const u = this.who, n = this.c.folk.get('road'); if (!u || !n) return; const L = this.lost; if (L && !L.got && Math.hypot(p.x - L.p.x, p.z - L.p.z) < 2.4) { add(.1, t('road.take'), () => { L.got = true; this.c.g.adv.reach(.7); this.c.g.audio.play('ring', L.p); this.c.sparks(L.p, [2.2, 1.7, .7], 20); L.m.setEnabled(false); this.c.g.ui.toast(t(`road.${this.way}.got`)); }); } if (this.way || !n.out) return; const d = Math.hypot(p.x - n.pos.x, p.z - n.pos.z); if (d < 3) add(d * .5, t('prompt.talk', { name: t(`road.${u.id}.name`) }), () => void this.talk()); }
  private async talk() {
    const C = this.c, u = this.who!, n = C.folk.get('road')!, name = t(`road.${u.id}.name`), f = C.f; await C.chat(n, name, lines(`road.${u.id}.ask`)); const id = await C.g.ui.choose(t('road.how'), t('road.howSub'), [{ id: 'foot', icon: 'flag', name: t('road.foot.name'), desc: t('road.foot.desc') }, { id: 'horse', icon: 'horse', name: t('road.horse.name'), desc: t(f.s.horses.length ? 'road.horse.desc' : 'road.horse.none'), off: !f.s.horses.length }, { id: 'ship', icon: 'ship', name: t('road.ship.name'), desc: t(f.ship.owned ? 'road.ship.desc' : 'road.ship.none'), off: !f.ship.owned }]) as Way | null; if (!id) return;
    this.way = id; this.did = this.view = this.up = false; this.start = Math.hypot(n.pos.x - this.end.x, n.pos.z - this.end.z); C.track = 'trip'; C.g.ui.toast(name, t(`road.${id}.go`)); if (id === 'ship') f.ship.come();
  }
  private lose(mesh: string, from: Vector3, side: number) { const C = this.c, w = C.g.world; for (let i = 0; i < 24; i++) { const a = C.g.cam.yaw + side + (Math.random() - .5) * 1.4, r = 10 + Math.random() * 7, x = from.x + Math.sin(a) * r, z = from.z + Math.cos(a) * r, y = heightAt(x, z); if (Math.abs(y - from.y) > 3.5 || w.col.resolve({ x, y: y + .3, z }, .8, 1.5)) continue; const p = V3(x, y, z), m = C.pack.clone(mesh, w.mats.prop); m.position.copyFrom(from).addInPlaceFromFloats(0, 1.7, 0); w.stage.cast(m); this.lost = { m, p, got: false }; C.g.audio.play('air_cast', from, .5); return true; } return false; }
  private back(msg: string) { const C = this.c; this.reset(); C.g.ui.toast(t(msg)); }
  private async arrive() {
    const C = this.c, u = this.who!, n = C.folk.get('road')!, way = this.way!, extra = this.lost ? this.lost.got : this.view; this.way = null; n.seat = null; n.out = true; n.post = { x: n.pos.x, z: n.pos.z }; await C.chat(n, t(`road.${u.id}.name`), lines(`road.${u.id}.end`)); const s = C.s; s.tripped.push(u.id); s.trip = null; s.next.trip = C.day + 1; if (C.track === 'trip') C.track = null; this.drop(); C.f.pay(way === 'foot' ? 14 : 18); C.gift(way === 'foot' ? 'nectar' : way === 'horse' ? 'lure' : 'part'); if (extra) { C.f.pay(8); C.g.ui.toast(t('road.extra')); } if (u.stay) { C.g.adv.say(t(`road.${u.id}.name`), t('settle.stays'), 'gift'); C.welcome(u.id); } C.folk.free('road'); C.deed(2);
  }
  update(dt: number) {
    const C = this.c, s = C.s, g = C.g, P = g.player; if (!s.trip) { if (stands(s, 'inn') && C.day >= s.next.trip && G.hour > 7 && G.hour < 19 && C.f.ready('trip', 20) && Math.hypot(P.pos.x, P.pos.z) < 160) { const u = nextTrip(s); if (u) { s.trip = u.id; g.ui.toast(t('road.news', { name: t(`road.${u.id}.name`) })); g.audio.play('horn', undefined, .3); } } return; }
    const u = this.who!, [x, z] = u.at; if (!this.way) { if (C.near(x, z, 85)) { const n = C.folk.who('road', u, x, z, Math.atan2(-x, -z)); if (n && !n.talking) { n.body.overlay = { pose: C.near(x, z, 9) ? n.body.p : ACT.think(G.time), w: C.near(x, z, 9) ? 0 : 1, rate: 5 }; if (C.near(x, z, 60)) g.world.fx.sprite(n.pos.x, n.pos.y + 2.4, n.pos.z, .42, [2.4, 1.8, .6], .95, Spr.Spark, 1); } } else C.folk.free('road'); return; }
    const n = C.folk.who('road', u, x, z); if (!n) { this.back('road.lostYou'); return; } if (n.talking) return; const d = Math.hypot(P.pos.x - n.pos.x, P.pos.z - n.pos.z), rest = Math.hypot(P.pos.x - this.end.x, P.pos.z - this.end.z), half = rest < this.start * .62; if (n.body.overlay?.w) n.body.overlay = { ...n.body.overlay, w: 0, rate: 5 };
    if (this.lost && !this.lost.got) { const L = this.lost; Vector3.LerpToRef(L.m.position, L.p, 1 - Math.exp(-dt * 2.2), L.m.position); L.m.rotation.y += dt * (Vector3.Distance(L.m.position, L.p) > .4 ? 5 : 0); g.world.fx.sprite(L.p.x, L.p.y + .5, L.p.z, 1.3, [1.8, 1.4, .6], .35, Spr.Puff, 1); }
    if (this.way === 'foot') { if (d > 130) { this.back('road.lostYou'); return; } if (d > 2.6) { const a = Math.atan2(n.pos.x - P.pos.x, n.pos.z - P.pos.z); n.post = { x: P.pos.x + Math.sin(a) * 1.9, z: P.pos.z + Math.cos(a) * 1.9, speed: d > 16 ? 8.2 : d > 7 ? 6.6 : 4.4 }; if (d > 13) C.fetch(n, n.post, dt); } else n.post = { x: n.pos.x, z: n.pos.z, face: P.yaw }; if (!this.did && half && P.state === 'foot' && d < 12) { this.did = this.lose('wayhat', n.pos.clone(), 1.2); if (this.did) g.ui.toast(t('road.foot.wind'), t('road.foot.lost')); } if (rest < 13 && d < 12) void this.arrive(); return; }
    if (this.way === 'horse') { const m = C.f.horses.ride; if (m && P.state === 'carried' && (this.up || d < 7)) { this.up = true; const a = m.a, y = V3(), q = { pos: V3(), rot: a.rotation, yaw: a.yaw, speed: a.v }; n.seat = () => { a.seat(y, .95 * n.body.k); q.pos.set(y.x - Math.sin(a.yaw) * .52, y.y + .03, y.z - Math.cos(a.yaw) * .52); q.yaw = a.yaw; q.speed = a.v; q.rot = a.rotation; return q; }; if (!this.did && half && a.v > 3) { this.did = this.lose('bag', a.pos.clone(), Math.PI); if (this.did) g.ui.toast(t('road.horse.drop'), t('road.horse.lost')); } if (rest < 15) { C.f.horses.dismount(); n.seat = null; n.pos.set(a.pos.x + Math.cos(a.yaw) * 1.3, a.pos.y, a.pos.z - Math.sin(a.yaw) * 1.3); void this.arrive(); } return; } if (n.seat) { n.seat = null; this.up = false; n.pos.set(P.pos.x + 1.3, P.pos.y, P.pos.z); } n.post = { x: n.pos.x, z: n.pos.z, face: Math.atan2(P.pos.x - n.pos.x, P.pos.z - n.pos.z) }; if (d > 150) this.back('road.lostYou'); return; }
    // by ship: the guest is below deck; a look at the falls is the detour
    const S = C.f.ship, on = S.helm || S.inside; if (on) { this.up = true; n.out = false; } if (this.up) { n.pos.copyFrom(P.pos); if (on && !this.view && Math.hypot(S.pos.x - FALL.x, S.pos.z - FALL.z1) < 60) { this.view = true; g.audio.play('chime'); g.adv.say(t('road.ship.wow'), t('road.ship.wowSub')); } if (!on && P.state === 'foot' && P.onGround) { if (rest < 60) { n.out = true; n.pos.set(P.pos.x + 1.4, P.pos.y, P.pos.z + .6); this.up = false; void this.arrive(); } else { n.out = true; n.pos.set(P.pos.x + 1.4, P.pos.y, P.pos.z + .6); n.post = { x: n.pos.x, z: n.pos.z }; this.up = false; } } } else { n.post = { x: n.pos.x, z: n.pos.z, face: Math.atan2(P.pos.x - n.pos.x, P.pos.z - n.pos.z) }; if (d > 150) this.back('road.lostYou'); }
  }
}
