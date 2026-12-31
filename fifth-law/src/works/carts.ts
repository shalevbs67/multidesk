import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Works } from './index';
import { ANSWERS, CARGO, CART_ROAD, FAR_CARTS, YARD } from '../data/more';
import { along, answer, asks, betterCart, collect, landLevel, roll, send } from '../quests/more';
import { BRIDGE, heightAt, ROADS2, type P2 } from '../world/layout';
import { FAR, FAR_ROADS, type FarId, SPANS } from '../world/far';
import { LAND_IDS, LANDS } from '../data/lands';
import { guarded, lift, tradeLevel } from '../quests/wide';
import { room } from '../quests/crews';
import type { Add, Task } from '../town/settlement';
import type { Row } from '../ui/ui';
import type { Npc } from '../characters/npc';
import { G } from '../rendering/globals';
import { Spr } from '../rendering/fx';
import { damp, V3, wrapPi } from '../core/math';
import { t } from '../localization/he';
const BACK = 4.1;
/** Cargo carts: a real horse pulls a real wagon along the whole road to Verdania and back, and stops when it needs a word. */
export class Carts {
  private ways: Record<string, { path: P2[]; at: number[] }> = {}; private get path() { return (this.ways[this.m.run?.to ?? 'verdania'] ?? this.ways.verdania).path; } private get at() { return (this.ways[this.m.run?.to ?? 'verdania'] ?? this.ways.verdania).at; } private body: { all: Mesh; wheels: Mesh[]; load: Mesh; lid: Mesh; tint: string } | null = null; private s = 0; private yaw = 0; private said = false; pos = V3(); private spot = V3();
  constructor(private w: Works) {}
  private get f() { return this.w.f; } private get g() { return this.w.f.g; } private get m() { return this.w.f.more; }
  build() {
    const add = (id: string, path: P2[]) => { const at = [0]; for (let i = 1; i < path.length; i++) at.push(at[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1])); this.ways[id] = { path, at }; }; add('verdania', [...CART_ROAD, ...BRIDGE.map(q => [q.x, q.z] as P2), ...ROADS2[2].p.slice(1, -1), [-621, -447]]); FAR.forEach((l, i) => add(l.id, [...FAR_CARTS[l.id], ...FAR_ROADS[i].p.slice(1, -1), ...SPANS[i].P.map(q => [q.x, q.z] as P2), ...l.roads[0].p.slice(1).map(q => [q[0], q[1]] as P2)]));
    this.w.put('yard', YARD.x, YARD.z, YARD.ry, { far: 200 }); const y = heightAt(YARD.x, YARD.z); this.g.world.col.box(YARD.x, YARD.z, 1.9, 1.3, YARD.ry, y - 1, y + 2.4);
  }
  get length() { return this.at[this.at.length - 1]; }
  /** Point and heading by metres from the yard. */
  point(s: number) { let i = 1; while (i < this.at.length - 1 && this.at[i] < s) i++; const a = this.path[i - 1], b = this.path[i], k = Math.max(0, Math.min(1, (s - this.at[i - 1]) / (this.at[i] - this.at[i - 1] || 1))); return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }
  /** Metres from the yard now, and whether it is on the way back. */
  /** The road and how far along it, for the map. */
  get trail() { const n = this.now(); return n ? { ...n, path: this.path } : null; }
  private now() { const r = this.m.run; if (!r) return null; const k = along(r); return { s: k < .5 ? k * 2 * this.length : (1 - k) * 2 * this.length, back: k >= .5 }; }
  sync() { this.said = false; const r = this.m.run; if (r && !this.f.s.horses[r.horse]) this.m.run = null; if (this.body) this.show(false); if (this.m.run) this.f.horses.harness(this.m.run.horse, true); }
  // ---------------------------------------------------------------- the yard
  offers(p: Vector3, add: Add) {
    const d = Math.hypot(p.x - YARD.x, p.z - YARD.z), r = this.m.run; if (d < 4.2) add(1 + d * .2, t(r && along(r) >= 1 ? 'cart.unload' : 'cart.open'), () => void this.menu());
    if (r && asks(r) && Vector3.Distance(p, this.pos) < 6.5) add(.3, t('cart.ask'), () => void this.ask());
  }
  async menu(): Promise<void> {
    const g = this.g, f = this.f, m = this.m, r = m.run; if (r && along(r) >= 1) { this.home(); return; } if (r) { if (asks(r)) { await this.ask(); return; } await g.ui.say(t('cart.title', { land: this.land(r.to) }), [t(along(r) < .5 ? 'cart.going' : 'cart.returning', { land: this.land(r.to) }), t('cart.wait', { n: Math.max(1, Math.round((r.all - r.t) / (1 + .15 * m.cart) / (1 + lift(f.s.wide, 'run')))) })]); return; }
    const W = f.far.s, dest = await g.ui.choose(t('cart.where'), t('cart.sub', { n: m.runs }), [{ id: 'verdania', icon: 'leaf', name: t('regions.verdania.name'), desc: t('cart.level', { n: landLevel(m) }) }, ...LAND_IDS.map(id => ({ id, icon: { solmara: 'fire', frostveil: 'gem', nympha: 'water' }[id], name: t(`regions.${id}.name`), desc: t('cart.level', { n: tradeLevel(W, id) }), tag: t('cart.longer') }))]); if (!dest) return;
    const up = betterCart(m), L: Row[] = CARGO.filter(c => (c.to ?? 'verdania') === dest).map(c => ({ id: c.id, icon: 'market', name: t(`cart.goods.${c.id}`), desc: t('cart.earn', { n: Math.round(c.pay * (1 + .25 * m.cart)) }), tag: t('items.cost', { n: c.cost }) })); if (up) L.push({ id: '+', icon: 'act', name: t('cart.better'), desc: t('cart.betterSub'), tag: t('items.cost', { n: up }) });
    const id = await g.ui.choose(t('cart.title', { land: t(`regions.${dest}.name`) }), t('cart.back', { name: t('cart.gift.' + dest) }), L); if (!id) return; if (id === '+') { if (f.spend(up)) { m.cart++; g.audio.play('hammer'); g.ui.toast(t('cart.improved')); void g.saveTo('auto', true); } return this.menu(); }
    const H = f.s.horses, free = H.map((_, i) => i).filter(i => f.horses.free(i)); if (!free.length) { g.ui.toast(t(H.length ? 'track.away' : 'horse.none')); return; } let h = free[0]; if (free.length > 1) { const k = await g.ui.choose(t('cart.who'), t('cart.whoSub'), free.map(i => ({ id: String(i), icon: 'horse', name: f.horses.name(H[i]) }))); if (k === null) return; h = +k; }
    const c = CARGO.find(x => x.id === id)!; if (!f.spend(c.cost)) return; await f.kin.askBack(); send(m, id, h); f.horses.harness(h, true); this.said = false; this.s = 0; g.audio.play('neigh', V3(YARD.x, heightAt(YARD.x, YARD.z) + 1, YARD.z)); g.adv.say(t('cart.off'), t('cart.offSub', { name: f.horses.name(H[h]), land: this.land(m.run?.to) }), 'chime'); void g.saveTo('auto', true);
  }
  private land(to?: FarId) { return t(`regions.${to ?? 'verdania'}.name`); }
  /** Something on the road needs the founder's word. */
  async ask() { const g = this.g, m = this.m, r = m.run; if (!r || !asks(r)) return; const id = await g.ui.choose(t(`cart.event.${r.event}.name`), t(`cart.event.${r.event}.text`), ANSWERS[r.event].map((a, i) => ({ id: a.id, icon: i ? 'dash' : 'guard', name: t(`cart.event.${r.event}.${a.id}`), desc: a.hours ? t(a.pay < 1 ? 'cart.slowLess' : a.pay > 1 ? 'cart.slowMore' : 'cart.slow', { n: a.hours }) : t(a.pay < 1 ? 'cart.fastLess' : 'cart.fast') })), t('cart.think')); if (!id) return; const a = answer(m, id); if (!a) return; if (guarded(this.f.s.wide)) r.share = Math.max(1, r.share); g.audio.play('neigh', this.pos); g.ui.toast(t('cart.goesOn')); if (a.deed) this.f.settle.deed(a.deed); void g.saveTo('auto', true); }
  private home() { const f = this.f, g = this.g, r = this.m.run!, h = r.horse, W = f.s.wide; if (guarded(W)) r.share = Math.max(1, r.share); const n = Math.round(collect(this.m) * (1 + lift(W, 'haul'))); if (r.to) { const b = LANDS[r.to].back, c = f.crews.s, st = f.s.settle; if (b === 'stone') { if (st) st.mine.ore[0] = Math.max(st.mine.ore[0], Math.min(99999, st.mine.ore[0] + 4)); } else c.stock[b] = Math.max(c.stock[b], Math.min(room(c), c.stock[b] + 5)); } f.horses.harness(h, false); this.show(false); f.pay(n); f.hearts(g.player.pos.add(V3(0, 1.4, 0)), 26, [2.4, 1.9, .7]); f.settle.deed(1); f.kin.unload(this.m.cart); g.adv.say(t('cart.done'), t('cart.doneSub', { n }), 'gift'); void g.saveTo('auto', true); }
  /** Hours pass on the road. */
  pass(h: number) { const g = this.g, W = this.f.far.s, to = this.m.run?.to, e = roll(this.m, h * (1 + lift(W, 'run')), id => { W.goods[id]++; this.f.far.grown(id); }), r = this.m.run; if (e === 'there') { const l = to ? tradeLevel(W, to) : landLevel(this.m); g.adv.say(t('cart.there', { land: this.land(to) }), t(l ? 'cart.thereSub' : 'cart.thereFirst'), 'chime'); if (!to) this.f.verd.grown(); } else if (e === 'home') g.adv.say(t('cart.home'), t('cart.homeSub'), 'gift'); if (r && asks(r)) { if (!this.said) { this.said = true; g.adv.say(t('cart.stopped'), t(`cart.event.${r.event}.name`), 'neigh'); } } else if (r?.answer) this.said = false; }
  task(): Task | null { const r = this.m.run; if (!r) return null; if (asks(r)) return { id: 'cart', title: t('cart.stopped'), text: t('cart.go'), n: 0, of: 1, at: this.pos.add(V3(0, 3, 0)) }; return along(r) >= 1 ? { id: 'cart', title: t('cart.home'), text: t('cart.homeSub'), n: 1, of: 1, at: V3(YARD.x, heightAt(YARD.x, YARD.z) + 3, YARD.z) } : null; }
  marks() { return this.m.run ? [{ x: this.pos.x, z: this.pos.z, k: 'market' }] : [{ x: YARD.x, z: YARD.z, k: 'market' }]; }
  // ---------------------------------------------------------------- on the road
  private make() { const w = this.g.world, P = this.w.pack, p = w.mats.prop, all = P.clone('wagon', p), add = (n: string, x: number, y: number, z: number) => { const m = P.clone(n, p); m.parent = all; m.position.set(x, y, z); w.stage.cast(m); return m; }; all.rotationQuaternion = new Quaternion(); w.stage.cast(all); this.body = { all, load: P.clone('load', p), lid: add('tonneau', 0, 0, 0), wheels: [-1, 1].flatMap(x => [-1.05, 1.05].map(z => add('wagonwheel', x * .98, .66, z))), tint: '' }; this.body.load.dispose(); this.f.emblem.fly(all, -.86, 1.1, -1.5); return this.body; }
  private show(on: boolean) { const b = this.body; if (!b) return; b.all.setEnabled(on); if (!on) this.f.settle.folk.free('carter'); }
  update(dt: number, eye: Vector3, sky: boolean) {
    const r = this.m.run; if (!r) { if (this.body?.all.isEnabled()) this.show(false); return; } const n = this.now()!; this.s = Math.abs(this.s - n.s) > 12 ? n.s : this.s + (n.s - this.s) * damp(3, dt); const q = this.point(this.s), col = this.g.world.col, dir = n.back ? -1 : 1, rest = along(r) >= 1, Y = (x: number, z: number, y: number) => col.ground(x, z, y + 1.2, 1); const y = Y(q.x, q.z, this.pos.y && Math.hypot(q.x - this.pos.x, q.z - this.pos.z) < 30 ? this.pos.y + .6 : 60); this.pos.set(q.x, y, q.z);
    const H = this.f.horses.mine[r.horse], a = H?.a; if (!a) return; const near = !sky && Vector3.DistanceSquared(this.pos, eye) < 230 * 230; if (!near) { a.on = false; a.model.root.setEnabled(false); if (this.body?.all.isEnabled()) this.show(false); a.pos.copyFrom(this.pos); return; }
    const B = this.body ?? this.make(); if (B.tint !== r.cargo) { B.tint = r.cargo; this.g.world.stage.uncast(B.load); if (!B.load.isDisposed()) B.load.dispose(); B.load = this.w.pack.clone(this.f.life.tintedOf(this.w.pack, 'load', r.cargo, CARGO.find(c => c.id === r.cargo)!.tint), this.g.world.mats.prop); B.load.parent = B.all; B.load.position.setAll(0); this.g.world.stage.cast(B.load); } if (!B.all.isEnabled()) B.all.setEnabled(true); B.load.setEnabled(!r.unloaded); B.lid.setEnabled(r.unloaded);
    const halt = asks(r) || rest, v = halt ? 0 : 2 * this.length / r.all * this.g.s.day / 75, tail = this.point(this.s - dir * BACK), yaw = Math.atan2(q.x - tail.x, q.z - tail.z); this.yaw = wrapPi(this.yaw + wrapPi(yaw - this.yaw) * damp(4, dt)); const ty = Y(tail.x, tail.z, y + .6), rise = Math.atan2(y - ty, BACK); a.on = true; a.pos.copyFrom(this.pos); a.yaw = this.yaw; a.v = v; const P = a.body.p; P.speed = v; P.turn = 0; P.graze = halt ? (Math.sin(G.time * .3) > .2 ? 1 : 0) : 0; P.air = P.swim = P.alert = P.rear = P.lie = 0; a.draw(dt, eye, 170);
    B.all.position.set(tail.x, ty, tail.z); Quaternion.RotationYawPitchRollToRef(this.yaw, -rise, 0, B.all.rotationQuaternion!); for (const w of B.wheels) w.rotation.x += v * dt / .66;
    const p = this.g.player.pos, d = Vector3.Distance(p, this.pos), folk = this.f.settle.folk; if (d < 75) { const N: Npc | null = folk.who('carter', { id: 'carter', woman: false, f: 'earth', dye: [1.2, .8, .5] }, tail.x, tail.z, this.yaw, true); if (N) N.seat ??= () => { const o = this.spot.copyFrom(B.all.position); o.y += .62; o.x += Math.sin(this.yaw) * .95; o.z += Math.cos(this.yaw) * .95; return { pos: o, rot: B.all.rotationQuaternion!, yaw: this.yaw, speed: 0 }; }; } else folk.free('carter');
    if (halt && !rest) this.g.world.fx.sprite(this.pos.x, y + 3.4 + .15 * Math.sin(G.time * 2), this.pos.z, .9, [2.4, 1.7, .5], .9, Spr.Spark, 1, G.time * .5);
  }
}
