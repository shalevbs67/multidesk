import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Game } from '../game';
import { Pack } from '../world/instances';
import { loadModel } from '../core/assets';
import { clear } from '../world/vegetation';
import { heightAt, LAKE } from '../world/layout';
import { waterLevel } from '../characters/player';
import { CORE_BOLT, SITES } from '../data/frontier';
import { type FrontState, newFront, type Sword } from '../quests/frontier';
import { item, type Wyrm, WYRM_NAME } from '../data/content';
import { HERO_SHAKE } from '../characters/humanoid';
import { Horses } from './horses';
import { Wildlife } from './wildlife';
import { Loom } from './weave';
import { Fishing } from './fishing';
import { CABIN, Ship } from './ship';
import { Garden } from './garden';
import { Town } from './town';
import { Meetings } from './meetings';
import { Settlement } from '../town/settlement';
import { Life } from '../life';
import { Verdania } from '../verdania';
import { FarLands } from '../far';
import { Rising } from '../far/rise';
import { Beasts } from '../far/beasts';
import { lift } from '../quests/wide';
import { TAMES, type Tame } from '../data/lands';
import { Works } from '../works';
import { Crews } from '../crews';
import { TwinTowns } from '../kin';
import { HomeYard } from '../home/yard';
import { Haul } from '../home/haul';
import { Play } from '../home/play';
import { Nursery } from '../home/brood';
import { Agenda } from '../town/agenda';
import { Estate } from '../land';
import { Supply } from '../supply';
import { Craft } from '../craft';
import { PocketHouse } from '../pocket';
import { Visiting } from '../town/visits';
import { Digging } from '../town/dig';
import { Emblems } from '../town/emblem';
import { Dinner } from '../town/dinner';
import { type More, newMore } from '../quests/more';
import type { Animal } from '../creatures/animal';
import { Spr } from '../rendering/fx';
import { G } from '../rendering/globals';
import { clamp, damp, V3 } from '../core/math';
import { t } from '../localization/he';
import type { Row } from '../ui/ui';
const R = Math.random;
/** The open world beyond the chapter: horses, wild animals, woven roads, fishing, the airship, the garden, feasts, the night market and meetings on the way. Loaded in the background. */
export class Frontier {
  s: FrontState = newFront(); pack!: Pack; horses = new Horses(this); wild = new Wildlife(this); loom: Loom; fish: Fishing; ship = new Ship(this); garden = new Garden(this); town = new Town(this); meet = new Meetings(this); settle = new Settlement(this); life = new Life(this); verd = new Verdania(this); far = new FarLands(this); rise = new Rising(this); zoo = new Beasts(this); works = new Works(this); pocket = new PocketHouse(this); visits = new Visiting(this); dinner = new Dinner(this); emblem = new Emblems(this); digging = new Digging(this); crews = new Crews(this); kin = new TwinTowns(this); yard = new HomeYard(this); craft = new Craft(this); haul = new Haul(this); supply = new Supply(this); play = new Play(this); brood = new Nursery(this); land = new Estate(this); agenda = new Agenda(this); parts!: Pack; on = false; boost = 0; race: unknown = null; private hour = -1; private cool: Record<string, number> = {}; private wet = 0; private deep: Mesh[] = []; private swam = { hero: 0, dragon: 0 }; private shaking = 0; private school: { m: Mesh; a: number; r: number; y: number; s: number }[] = []; private big: Promise<void> | null = null;
  constructor(public g: Game) { this.loom = new Loom(this); this.fish = new Fishing(this); }
  /** Keeps trees and stones off everything that will be built here. */
  static reserve() { Settlement.reserve(); Life.reserve(); Verdania.reserve(); FarLands.reserve(); Works.reserve(); Crews.reserve(); TwinTowns.reserve(); HomeYard.reserve(); Haul.reserve(); Supply.reserve(); Nursery.reserve(); Digging.reserve(); Garden.reserve(); const S = SITES; clear.push({ x: S.stable.x, z: S.stable.z, r: 7.5 }, { x: S.glass.x, z: S.glass.z, r: 6.5 }, { x: S.dock.x, z: S.dock.z, r: 6 }, ...S.market.map(([x, z]) => ({ x, z, r: 8 })), ...S.rails.map(([x, z]) => ({ x, z, r: 2.6 }))); }
  load() { return this.big ??= (async () => { const g = this.g, st = g.stage, [a, b, c] = await Promise.all([loadModel(st, 'frontier.glb', null), loadModel(st, 'ship.glb', null), loadModel(st, 'craft.glb', null)]); this.pack = new Pack(st, a); this.parts = new Pack(st, c); this.ship.build(new Pack(st, b)); this.fish.build(); this.garden.build(); this.lake(); await this.works.loadPack(); await this.horses.load(); await this.wild.load(); await this.town.load(); await this.meet.load(); await this.settle.load(); await this.life.load(); this.works.load(); this.yard.load(this.parts); this.craft.load(this.parts); this.emblem.load(); this.digging.walls(); await this.pocket.load(); await this.crews.load(); await this.land.load(); this.on = true; this.sync(); await this.verd.load(); this.verd.sync(); await this.kin.load(); await this.far.load(); this.far.sync(); this.zoo.sync(); })(); }
  /** Land, races, carts and decisions; begins empty in an older save. */
  get more(): More { return this.s.more ??= newMore(); }
  // ---------------------------------------------------------------- state
  restore(s: FrontState | undefined) { this.s = s ? structuredClone(s) : newFront(); if (this.on) this.sync(); }
  private sync() { this.land.before(); this.hour = G.hour; this.fish.stop(); this.loom.sync(); this.horses.sync(); this.ship.sync(); this.town.sync(); this.meet.reset(); this.settle.sync(); this.life.sync(); this.verd.sync(); this.far.sync(); this.rise.sync(); this.zoo.sync(); this.works.sync(); this.pocket.sync(); this.emblem.sync(); this.digging.sync(); this.dinner.sync(); this.visits.sync(); this.crews.sync(); this.land.sync(); this.supply.sync(); this.kin.sync(); this.yard.sync(); this.craft.sync(); this.haul.reset(); this.brood.reset(); this.g.adv.syncSides(); this.arm(); this.boost = 0; this.g.player.gravity = 1; if (this.s.sword && this.g.adv.j.s.on.hand === 'sword_glass') this.g.adv.wear('sword_glass', true); }
  snapshot() { return structuredClone(this.s); }
  /** Indoors, on board or in the sky region: the open world rests. */
  away() { return this.ship.inside || this.ship.helm || this.settle.mine.inside || !!this.g.adv.house?.inside || this.g.adv.realm !== 'elyndor'; }
  /** The first flight is done: the wide world opens for trade. */
  past() { return this.g.log.past('flight'); }
  met(k: string) { const o = this.s.met[k]; this.s.met[k] = (o ?? 0) + 1; return !!o; }
  ready(k: string, s: number) { if ((this.cool[k] ?? -1e9) > G.time) return false; this.cool[k] = G.time + s; return true; }
  pay(n: number) { if (n > 0) this.g.adv.notes(this.g.adv.j.pay(n)); }
  spend(n: number) { const J = this.g.adv.j.s; if (J.shards < n) { this.g.adv.poor(n); return false; } J.shards -= n; return true; }
  part(id: string) { if (this.s.parts.includes(id)) { this.pay(8); return; } this.s.parts.push(id); this.g.adv.say(t('ware.' + id), t('glass.newPart'), 'gift'); }
  album() { /* the page reads the saved list */ }
  hearts(p: Vector3, n: number, c: number[]) { for (let i = 0; i < n; i++) this.g.world.fx.emit({ p: p.add(V3((R() - .5) * 1.6, (R() - .5), (R() - .5) * 1.6)), v: V3((R() - .5) * 1.4, .7 + R(), (R() - .5) * 1.4), life: 1.8, s0: .13, s1: .01, c, add: 1, spr: Spr.Spark, turb: 1.4 }); }
  spray(p: Vector3, n: number, k: number) { for (let i = 0; i < n; i++) { const a = R() * 6.28; this.g.world.fx.emit({ p: p.add(V3(Math.sin(a) * .4 * k, (R() - .5) * .9 * k, Math.cos(a) * .4 * k)), v: V3(Math.sin(a) * (3 + R() * 3) * k, 1 + R() * 2.4, Math.cos(a) * (3 + R() * 3) * k), life: .8, s0: .05, s1: .02, c: [.8, 1.1, 1.3], spr: Spr.Drop, g: 9.8, stretch: .12 }); } }
  place(a: Animal, dt: number) { a.on = true; a.draw(dt, this.g.stage.camera.position, 400); }
  // ---------------------------------------------------------------- sword from the glassworks
  blade(s: Sword) { const q = [`blade_${s.blade}@hand`, `guard_${s.guard}@hand`, `core_${s.core}@hand`].map(n => this.pack.clone(n, this.g.world.mats.prop)), m = q[0]; for (const x of q.slice(1)) { x.parent = m; x.alwaysSelectAsActiveMesh = true; } m.alwaysSelectAsActiveMesh = true; return m; }
  arm() { const s = this.s.sword, i = item('sword_glass')!; if (s) i.bolt = CORE_BOLT[s.core]; this.g.adv.kit.custom = s && this.pack ? () => this.blade(s) : null; }
  // ---------------------------------------------------------------- under the lake
  private lake() {
    const w = this.g.world, wave = w.mats.wave, prop = w.mats.prop, [lx, lz] = LAKE, at = (r0: number, r1: number, n: number, seed: number) => Array.from({ length: n }, (_, i) => { const a = i * 2.399 + seed, r = r0 + (r1 - r0) * ((i * .618 + seed) % 1), x = lx + Math.cos(a) * r, z = lz + Math.sin(a) * r; return { x, y: heightAt(x, z) - .05, z, ry: a * 3, s: .75 + ((i * .37) % 1) * .6 }; }).filter(p => waterLevel(p.x, p.z) - p.y > 2.6);
    this.pack.stamp('kelp', wave, at(4, 24, 40, .3), { far: 60, cast: false }); this.pack.stamp('coral_a', prop, at(3, 20, 18, .7), { far: 60, cast: false }); this.pack.stamp('coral_b', prop, at(5, 22, 18, .1), { far: 60, cast: false });
    const one = (n: string, x: number, z: number, ry: number) => { const m = this.pack.clone(n, prop); m.position.set(x, heightAt(x, z) - .05, z); m.rotation.y = ry; w.stage.range(m, 0, 110); this.deep.push(m); return m; }; one('ruin', lx + 3, lz + 7, .6); this.clam = one('clam', lx - 9, lz - 5, 1.2); this.chest = one('chest', lx + 4.5, lz + 3.4, 2.4);
    for (let i = 0; i < 9; i++) { const m = this.pack.clone(['fish_slim', 'fish_round', 'fish_slim'][i % 3], prop); w.stage.range(m, 0, 80); m.scaling.setAll(.7 + (i % 4) * .2); this.school.push({ m, a: i * .7, r: 6 + (i % 5) * 2.6, y: 1.2 + (i % 4) * .7, s: .16 + (i % 3) * .05 }); }
    const S = SITES.pier, y = waterLevel(S.x + 9, S.z) + .55, p = this.pack.clone('pier', prop), c = Math.cos(S.ry), s = Math.sin(S.ry); p.position.set(S.x + 4, y, S.z); p.rotation.y = S.ry; p.freezeWorldMatrix(); w.stage.cast(p); w.stage.range(p, 0, 220); w.col.platform({ x: S.x + 4, z: S.z, r: 7, h: (x, z, top) => { const u = (x - S.x - 4) * c - (z - S.z) * s, v = (x - S.x - 4) * s + (z - S.z) * c; return Math.abs(u) < 1.15 && Math.abs(v) < 5.25 && y <= top ? y : null; } }); const b = this.pack.clone('bucket', prop); b.position.set(S.x + 7.6, y, S.z + .7); w.stage.cast(b); w.stage.range(b, 0, 90);
  }
  /** Hours pass over the beds and the building sites. */
  private grow(h: number) { const W = this.s.wide; this.garden.pass(h * (1 + .25 * (this.s.settle?.q.nature ?? 0) + lift(W, 'warm'))); this.settle.pass(h * (1 + lift(W, 'build'))); this.zoo.pass(h); this.life.pass(h); this.works.pass(h); this.pocket.pass(h); this.crews.pass(h); this.rise.pass(h); this.land.pass(h); this.supply.pass(h); this.brood.pass(h); }
  /** A night away from home: the next day begins at sunrise, whatever the hour is now. */
  morning() { const h = G.hour; this.s.day++; this.grow(Math.max(1, 24 + 7.6 - h)); this.g.setHour(7.6); this.hour = 7.6; }
  private clam!: Mesh; private chest!: Mesh;
  private dive(dt: number) { const g = this.g, P = g.player; this.wet += ((P.under && !this.away() ? 1 : 0) - this.wet) * damp(4, dt); const e = g.stage.camera.position, wl = waterLevel(e.x, e.z); G.under = wl > -900 && e.y < wl - .05 ? Math.max(.75, this.wet) : 0; const [lx, lz] = LAKE; if (Math.hypot(e.x - lx, e.z - lz) > 110) return; for (const q of this.school) { q.a += q.s * dt * (Vector3.Distance(q.m.position, P.pos) < 3 ? 3.4 : 1); const x = lx + Math.cos(q.a) * q.r, z = lz + Math.sin(q.a) * q.r, w = Math.sin(G.time * 7 + q.r); q.m.position.set(x, Math.min(waterLevel(x, z) - .6, heightAt(x, z) + q.y + .3 * Math.sin(G.time * .6 + q.a)), z); q.m.rotation.y = -q.a + w * .14; } if (P.under && R() < dt * 5) g.world.fx.emit({ p: P.pos.add(V3((R() - .5) * .4, 1.6, (R() - .5) * .4)), v: V3(0, 1.2, 0), life: 1.6, s0: .05, s1: .1, c: [.8, 1.2, 1.4], a: .6, spr: Spr.Ring, turb: 1 }); if (this.today('clam')) g.world.fx.sprite(this.clam.position.x, this.clam.position.y + .5, this.clam.position.z, .9, [1.6, 1.6, 2.2], .7, Spr.Spark, 1); }
  private today(k: string) { return this.s.met[k] !== this.s.day; }
  // ---------------------------------------------------------------- calls, prompts
  /** The call button when more than a dragon answers. False: let the dragon come. */
  /** Someone besides the dragon could answer a call. */
  get choice() { return this.on && (this.s.horses.length > 0 || !!this.s.wide?.beasts.length || this.ship.owned || this.g.adv.known().length > 1); }
  /** Everyone who is out in the field near the founder and could be sent home. */
  nearby(): string[] { const g = this.g, P = g.player, o: string[] = [], d = (q: Vector3) => Vector3.Distance(q, P.pos); if (P.state !== 'foot') return o; for (const w of g.adv.known()) { const D = g.adv.wyrm(w)!; if (D.home && !D.atHome && !D.leaving && D.mode !== 'ridden' && D.mode !== 'play' && d(D.pos) < 34) o.push(w); } if (!this.on || this.away()) return o; this.s.horses.forEach((_, i) => { if (this.horses.out(i) && d(this.horses.mine[i].a.pos) < 34) o.push('h' + i); }); for (const q of this.zoo.list) if (q.near && Math.hypot(q.x - P.pos.x, q.z - P.pos.z) < 34) o.push('b:' + q.b.kind); if (this.ship.out && Math.hypot(this.ship.pos.x - P.pos.x, this.ship.pos.z - P.pos.z) < 45) o.push('ship'); return o; }
  /** One word and they go: the dragon flies, the horse trots off, the ship sails back to its dock. */
  dismiss(L: string[]) { const g = this.g; if (!L.length) { g.ui.toast(t('call.none')); return; } g.whistle(); for (const id of L) { if (id in WYRM_NAME) { const D = g.adv.wyrm(id as Wyrm); if (D?.goHome()) g.audio.play('flap', D.pos); } else if (id === 'ship') this.ship.goHome(); else if (id[0] === 'b') this.zoo.goHome(id.slice(2) as Tame); else this.horses.goHome(+id[1]); } g.ui.toast(t(L.length > 1 ? 'call.allSent' : L[0] in WYRM_NAME ? 'call.sentDragon' : L[0] === 'ship' ? 'call.sentShip' : L[0][0] === 'b' ? 'beast.sent' : 'call.sentHorse')); }
  async call(dragon: boolean) { const g = this.g, H = this.s.horses, near = this.horses; if (!this.on || g.player.state !== 'foot' || this.away() || !this.choice) return false; if (this.fish.phase) return true; const L: Row[] = [], N = this.nearby(), nm = (id: string) => (id in WYRM_NAME ? t(WYRM_NAME[id as Wyrm]) : id === 'ship' ? t('ship.name') : id[0] === 'b' ? this.zoo.name(id.slice(2) as Tame) : near.name(H[+id[1]])); if (N.length > 1) L.push({ id: '-all', icon: 'home', name: t('call.all'), desc: t('call.allDesc') }); for (const id of N) L.push({ id: '-' + id, icon: 'home', name: nm(id), desc: t('call.back') }); if (dragon) for (const w of g.adv.known()) if (!N.includes(w)) L.push({ id: w, icon: 'dragon', name: nm(w), desc: t('call.dragon') }); H.forEach((h, i) => { if (!N.includes('h' + i) && near.free(i)) L.push({ id: 'h' + i, icon: 'horse', name: near.name(h), desc: t('call.horse') }); }); if (this.ship.owned && !N.includes('ship')) L.push({ id: 'ship', icon: 'ship', name: t('ship.name'), desc: t('call.ship') }); const Z = this.zoo.list, fav = TAMES[this.s.wide?.last ?? 0]; for (const q of Z) if (!q.near && (Z.length < 4 || q.b.kind === fav)) L.push({ id: 'b:' + q.b.kind, icon: 'horse', name: this.zoo.name(q.b.kind), desc: t('live.beast.' + q.b.kind) }); if (Z.length) L.push({ id: '*', icon: 'leaf', name: t('beast.board'), desc: t('beast.boardDo') }); const id = L.length === 1 && L[0].id !== '*' ? L[0].id : await g.ui.choose(t('call.title'), t('call.sub'), L); if (!id) return true; if (id[0] === '-') { this.dismiss(id === '-all' ? N : [id.slice(1)]); return true; } if (id === '*') { await this.zoo.board(); return true; } if (id === g.adv.j.s.rider) return false; g.whistle(); if (id in WYRM_NAME) { g.adv.companion(id as Wyrm); return true; } if (id === 'ship') this.ship.come(); else if (id[0] === 'b') { if (!(await this.zoo.call(id.slice(2) as Tame))) g.ui.toast(t('call.noRoom')); } else if (!near.call(+id[1])) g.ui.toast(t('call.noRoom')); return true; }
  whistleHorse() { const H = this.s.horses; if (!H.length) { this.g.ui.toast(t('horse.none')); return; } if (this.horses.ride || this.away() || this.g.player.state !== 'foot') return; const k = Math.min(this.s.mount, H.length - 1); if (this.horses.out(k) && Vector3.Distance(this.horses.mine[k].a.pos, this.g.player.pos) < 9) { this.dismiss(['h' + k]); return; } this.g.whistle(); if (!this.horses.call(Math.min(this.s.mount, H.length - 1))) this.g.ui.toast(t('call.noRoom')); }
  /** Offers while something other than a dragon carries the founder, or while the rod is out. null: nothing special going on. */
  special(): { text: string; run: () => void } | null | undefined { const P = this.g.player; if (!this.on) return undefined; if (this.town.forge) return null; if (this.fish.phase) { const s = this.fish.prompt; return s ? { text: s, run: () => this.fish.press() } : null; } if (this.craft.on) return null; if (P.state === 'riding' && this.g.dragon.drive.air && !this.g.adv.race && this.haul.prompt) return this.haul.prompt; if (P.state === 'riding' && this.land.sled.prompt) return this.land.sled.prompt; if (P.state === 'foot' && this.land.prompt) return this.land.prompt; if (P.state === 'foot' && this.crews.prompt) return this.crews.prompt; if (this.loom.on && P.state !== 'riding') return { text: t('weave.tie'), run: () => this.loom.tie() }; if (P.state === 'carried') { if (P.carrier?.name === 'raft') return this.supply.raft.prompt; if (this.supply.cart.prompt) return this.supply.cart.prompt; if (P.carrier?.name === 'ship' && this.haul.prompt) return this.haul.prompt; if (P.carrier?.name === 'ship') return { text: t('ship.leave'), run: () => void this.ship.leaveHelm() }; if (this.zoo.ride) return this.zoo.prompt; const m = this.horses.ride; return m && m.a.v < 7 && !m.a.aloft && !m.a.body.p.swim ? { text: t('horse.dismount'), run: () => { if (!this.horses.dismount()) this.g.audio.play('deny'); } } : null; } return undefined; }
  offers(p: Vector3, all: [number, { text: string; run: () => void }][]) {
    if (!this.on) return; if (!this.ship.inside && !this.settle.mine.inside) this.pocket.offers(p, (d, text, run) => all.push([d, { text, run }])); const g = this.g, add = (d: number, text: string, run: () => void) => all.push([d, { text, run }]); if (this.ship.inside) { this.ship.offers(p, add); return; } if (this.settle.mine.inside) { this.settle.offers(p, add); return; } if (this.away()) return; const dist = (q: Vector3) => Math.hypot(p.x - q.x, p.z - q.z), low = (q: Vector3) => Math.abs(p.y - q.y) < 2.4;
    this.horses.mine.forEach((m, i) => { const h = this.s.horses[i], d = dist(m.a.pos); if (!h || d > 2.6 || !low(m.a.pos)) return; const nm = this.horses.name(h); add(d * .5, t('horse.ride', { name: nm }), () => this.horses.mount(m)); }); for (const w of this.horses.wild) if (w.a.on && w.trust > .8 && dist(w.a.pos) < 3.4 && low(w.a.pos)) add(.2, t('horse.hand'), () => void this.horses.adopt(w)); for (const q of this.horses.tied) if (dist(q.a.pos) < 2.4) add(1.6, t('horse.pat'), () => { g.adv.reach(1); g.audio.play('snort', q.a.pos); q.a.body.p.alert = 1; this.hearts(q.a.pos.add(V3(0, 1.7, 0)), 12, [2.4, 1.6, .8]); });
    this.garden.offers(p, add); this.town.offers(p, add); this.meet.offers(p, add); this.settle.offers(p, add); this.life.offers(p, add); this.verd.offers(p, add); this.far.offers(p, add); this.rise.offers(p, add); this.zoo.offers(p, add); this.works.offers(p, add); this.visits.offers(p, add); this.emblem.offers(p, add); this.digging.offers(p, add); this.crews.offers(p, add); this.land.offers(p, add); this.supply.offers(p, add); this.kin.offers(p, add); this.horses.gift(p, add); this.craft.ropes.offers(p, add); this.brood.offers(p, add); const b = this.loom.at(p); if (b >= 0) add(2.6, t('weave.unravel'), () => this.loom.unravel(b)); if (this.ship.near(p) && !this.loom.on) add(1.7, t('ship.board'), () => void this.ship.board()); const F = this.fish.pier; if (!this.s.rod ? dist(F) < 6 && Math.abs(p.y - F.y) < 1.2 : !!this.fish.spot()) add(2.9, t('fish.cast'), () => this.fish.start());
    if (g.player.swim) { const c = this.clam.position; if (Vector3.Distance(p, c) < 3 && this.today('clam')) add(.3, t('dive.clam'), () => { this.s.met.clam = this.s.day; this.pay(8); this.hearts(c.clone(), 20, [1.6, 1.6, 2.2]); g.ui.toast(t('dive.pearl')); }); const k = this.chest.position; if (!this.s.met.sunk && Vector3.Distance(p, k) < 3.2) add(.2, t('dive.chest'), () => { this.met('sunk'); this.hearts(k.clone(), 40, [2.4, 1.8, .6]); this.pay(25); this.part('blade_c'); }); }
  }
  hit(f: string, p: Vector3, r: number) { if (!this.on || this.away()) return; if (f === 'water') this.garden.rain(p, r); this.meet.hit(f, p, r); this.settle.hit(f, p, r); this.life.hit(f, p, r); this.brood.hit(f, p, r); this.verd.hit(f, p, r); this.horses.scare(p, 11); this.wild.scare(p, 24); }
  /** Where a save puts the founder when the present place is not solid ground. */
  outside(p: Vector3) { return this.settle.mine.inside ? this.settle.mine.shore : this.ship.inside || this.ship.helm ? this.ship.shore : p; }
  marks() { const o: { x: number; z: number; k: string }[] = []; if (!this.on || this.g.adv.realm !== 'elyndor') return o; const m = this.town.where; if (m) o.push({ ...m, k: 'market' }); if (this.ship.owned) o.push({ x: this.ship.pos.x, z: this.ship.pos.z, k: 'ship' }); this.horses.mine.forEach((h, i) => { if (this.s.horses[i]) o.push({ x: h.a.pos.x, z: h.a.pos.z, k: 'horse' }); }); o.push(...this.settle.marks(), ...this.life.marks(), ...this.verd.marks(), ...this.far.marks(), ...this.works.marks(), ...this.visits.marks(), ...this.crews.marks(), ...this.land.marks(), ...this.kin.marks()); const h = this.pocket.where; if (h) o.push({ x: h.x, z: h.z, k: 'home' }); return o; }
  /** Doors, portals and loaded saves interrupt whatever is going on. */
  interrupt() { if (!this.on) return; this.horses.leave(); this.zoo.leave(); this.fish.stop(); this.loom.drop(); this.craft.close(); this.haul.reset(); this.supply.interrupt(); this.land.quit(); this.land.model.drop(); this.play.stop(); this.ship.drop(); this.settle.mine.drop(); this.life.interrupt(); this.works.track.stop(); this.kin.interrupt(); }
  // ---------------------------------------------------------------- frame
  update(dt: number) {
    if (!this.on) return; const g = this.g, eye = g.stage.camera.position, live = this.works.table.live, sky = this.away() && !this.ship.helm, P = g.player; const h = G.hour, d = h - this.hour; if (d < -1) { this.s.day++; this.grow(24 + d); } else if (d > 0) this.grow(d); this.hour = h; this.boost = Math.max(0, this.boost - dt); if (this.horses.ride && P.state !== 'carried') this.horses.leave();
    P.spring = this.g.adv.suit === 'leaf' ? 1.28 : 1; this.horses.live = live; this.horses.update(dt, eye, sky && !live); if (live) { this.wild.stroll(dt, eye); this.verd.amble(dt, eye); } else this.wild.update(dt, eye, sky); this.loom.update(dt); this.fish.update(dt); this.garden.update(dt); this.town.update(dt, eye, sky); this.meet.update(dt); this.settle.update(dt, eye, sky); this.dinner.update(); this.emblem.update(dt); this.digging.update(dt, eye); this.life.update(dt, eye, sky); this.verd.update(dt, eye, sky); this.far.update(dt, eye, sky); this.rise.update(eye, sky); this.zoo.update(dt, eye, sky); this.works.update(dt, eye, sky); this.pocket.update(dt, eye); this.visits.update(dt, sky); this.crews.update(dt, eye, sky); this.land.update(dt, eye, sky); this.supply.update(dt, eye, sky); this.agenda.update(dt); this.kin.update(dt, eye, sky); this.craft.update(dt); this.haul.update(dt); this.play.update(dt); this.brood.update(dt); g.player.stride = this.pocket.stride; this.ship.update(dt, eye); if (this.ship.inside) { P.pos.y = Math.min(P.pos.y, CABIN.y + 1); P.lift = 0; } this.dive(dt);
    // out of the water: a good shake from head to feet
    const S = this.swam; if (P.state === 'foot' && P.swim) { S.hero = Math.min(3, S.hero + dt); this.shaking = 0; } else if (S.hero > 1.2 && P.state === 'foot' && P.onGround && !P.swim && waterLevel(P.pos.x, P.pos.z) < P.pos.y + .25 && this.shaking <= 0 && !g.caster.busy && !g.hero.overlay?.w && Math.hypot(P.vel.x, P.vel.z) < 5.4) { this.shaking = 1.15; S.hero = 0; g.audio.play('shake', P.pos); } if (this.shaking > 0) { this.shaking -= dt; const k = 1.15 - this.shaking; g.hero.overlay = { pose: HERO_SHAKE(k / 1.15), w: this.shaking > .12 ? 1 : 0, rate: 26 }; if (k > .15 && k < .9) this.spray(P.pos.add(V3(0, 1.25, 0)), 3, .8); if (this.shaking <= 0 || P.swim) { this.shaking = 0; g.hero.overlay = { ...g.hero.overlay, w: 0, rate: 7 }; } }
    const D = g.dragon, wl = waterLevel(D.pos.x, D.pos.z), swim = D.drive.swim > .4 && wl > -900; if (swim) S.dragon = Math.min(4, S.dragon + dt); else if (S.dragon > 1 && D.grounded && D.drive.air < .1 && P.state !== 'riding') { S.dragon = 0; D.shake(); g.audio.play('shake', D.pos); } if (D.shaking > .15 && D.shaking < 1.5) this.spray(D.pos.add(V3(0, 2.2, 0)), 6, 2.2); void clamp;
  }
}
