import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from '../frontier';
import { AMOUNTS, DEPOT, GOODS, type Good, ORDER_MAX, SOURCES, WAGONS } from '../data/orders';
import { HULLS } from '../data/crews';
import { type By, cancel, find, first, newOrders, onRoad, order, type Order, type Orders, pass, state, type Village } from '../quests/orders';
import { active, give, hands, room, sail } from '../quests/crews';
import { trek } from '../land/ground';
import type { Add, Task } from '../town/settlement';
import type { Row } from '../ui/ui';
import type { LiveItem } from '../ui/live';
import { heightAt, type P2 } from '../world/layout';
import { later } from '../world/vegetation';
import { G } from '../rendering/globals';
import { clamp, damp, V3, wrapPi } from '../core/math';
import { t } from '../localization/he';
import { OwnCart } from './cart';
import { Hands } from './hands';
import { Raft } from './raft';
/** A heap of grey stones. */
const stones = (f: Frontier) => f.life.tintedOf(f.land.pack, 'l_heap', 'grey', [1.05, 1.42, 1.95]);
const BACK = 4.1, PACE = 2.4, GAP = 11, SLOT = 2;
interface Trip { q: Order; k: number }
/** A wagon with four wheels, and what lies on it. */
export class Rig {
  all: Mesh; wheels: Mesh[]; private load: Mesh | null = null; private good: Good | '' = ''; on = false;
  constructor(private f: Frontier) { const w = f.g.world, P = f.works.pack, p = w.mats.prop; this.all = P.clone('wagon', p); this.all.rotationQuaternion = new Quaternion(); w.stage.cast(this.all); this.wheels = [-1, 1].flatMap(x => [-1.05, 1.05].map(z => { const m = P.clone('wagonwheel', p); m.parent = this.all; m.position.set(x * .98, .66, z); w.stage.cast(m); return m; })); this.all.alwaysSelectAsActiveMesh = true; for (const m of this.wheels) m.alwaysSelectAsActiveMesh = true; f.emblem.fly(this.all, -.86, 1.1, -1.5); this.show(false); }
  show(on: boolean) { if (this.on === on && this.all.isEnabled() === on) return; this.on = on; this.all.setEnabled(on); }
  fill(g: Good | '') {
    if (g === this.good) return; const f = this.f, w = f.g.world; f.life.drop(this.load); this.load = null; this.good = g; if (!g) return; const S = SOURCES[g], m = g === 'wood' ? f.land.pack.clone('l_pile', w.mats.prop) : g === 'stone' ? f.land.pack.clone(stones(f), w.mats.prop) : f.works.pack.clone(f.life.tintedOf(f.works.pack, 'load', 'o_' + g, S.tint), w.mats.prop);
    m.parent = this.all; m.position.set(0, g === 'wood' ? .92 : g === 'stone' ? .95 : 0, g === 'wood' || g === 'stone' ? -.12 : 0); if (g === 'wood') m.scaling.set(.62, .5, .72); if (g === 'stone') m.scaling.set(.56, .8, .92); m.alwaysSelectAsActiveMesh = true; w.stage.cast(m); this.load = m;
  }
  /** Behind a horse: the point it stands on, its heading, and how fast it rolls. */
  put(x: number, y: number, z: number, yaw: number, rise: number, v: number, dt: number) { this.all.position.set(x, y, z); Quaternion.RotationYawPitchRollToRef(yaw, -rise, 0, this.all.rotationQuaternion!); for (const w of this.wheels) w.rotation.x += v * dt / .66; }
  drop() { this.fill(''); for (const m of [...this.wheels, this.all]) this.f.life.drop(m); }
}
/** Orders to the teams: how much, of what, and with what. Carts really drive out, wait while they are loaded, and come home full. */
export class Supply {
  private rigs: Rig[] = []; private ways = new Map<Good, { p: P2[]; at: number[] }>(); private yaws = [0, 0, 0]; private spot = [V3(), V3(), V3()]; private piles: Mesh[] = []; private told = -1; cart = new OwnCart(this); hands = new Hands(this); raft = new Raft(this);
  constructor(public f: Frontier) {}
  get g() { return this.f.g; } get s(): Orders { return this.f.s.orders ??= newOrders(); } get open() { return this.f.on && this.f.crews.open; }
  static reserve() { for (const g of GOODS) { const S = SOURCES[g].at; if (S) later.push({ x: S[0], z: S[1], r: 5 }); } later.push({ x: DEPOT[0], z: DEPOT[1], r: 3 }); Raft.reserve(); }
  sync() { for (const r of this.rigs) { r.fill(''); r.show(false); } this.f.horses.team(0, WAGONS, undefined, 0, undefined, SLOT); for (let i = 0; i < WAGONS; i++) this.f.settle.folk.free('~s:' + i); this.ways.clear(); this.cart.reset(); this.hands.stop(); this.raft.reset(); }
  interrupt() { this.cart.leave(); this.hands.stop(); this.raft.stop(); }
  // ---------------------------------------------------------------- the store
  has(g: Good) { return g === 'stone' ? this.f.settle.s.mine.ore[0] : this.f.crews.s.stock[g]; }
  room(g: Good) { return (g === 'stone' ? 60 : room(this.f.crews.s)) - this.has(g); }
  put(g: Good, n: number) { const M = this.f.settle.s.mine; if (g === 'stone') M.ore[0] = clamp(M.ore[0] + n, 0, 99999); else give(this.f.crews.s, { [g]: n }); }
  private get village(): Village {
    const c = this.f.crews.s, folk = this.f.crews.crew, F = (l: string | undefined, g: Good) => l === g; return { hour: G.hour, taken: this.cart.busy ? 1 : 0, room: g => this.room(g), put: (g, n) => this.put(g, n), hands: id => (c.rest.includes(id) ? 0 : id === 'mine' ? (this.f.settle.s.lots.mine === 0 ? 3 : 0) : active(c, id, folk) ? hands(c, id, folk) : 0),
      sail: g => { if (g !== 'wood' && g !== 'cloth') return null; const s = c.ships.filter(x => x.state === 'home' && x.id !== 'row').pop(); return s && sail(c, s.id, g) ? s.id : null; }, landed: id => { const s = c.ships.find(x => x.id === id); return !s ? 0 : s.state === 'sea' ? null : F(s.load, 'wood') || F(s.load, 'cloth') ? Math.round(HULLS.find(h => h.id === id)!.pay / 4) : 0; } };
  }
  pass(h: number) { if (!this.open) return; const N = pass(this.s, h, this.village), done = N.filter(n => n.k === 'done').pop(); if (done) this.g.adv.say(t('supply.done'), t('supply.doneSub', { what: this.amount(done.good, done.n) }), 'chime'); else if (h < 1) for (const n of N) if (this.f.ready('came', 40)) this.g.ui.toast(t('supply.came', { what: this.amount(n.good, n.n) }), undefined, true); }
  amount(g: Good, n: number) { return t('crew.' + g, { n }); }
  // ---------------------------------------------------------------- the page of orders
  get row(): Row { const n = this.s.list.length; return { id: 'orders', icon: 'flag', name: t('supply.title'), desc: n ? t('supply.has', { n }) : t('supply.about'), tag: n ? `${n}` : '', on: n > 0 }; }
  say(q: Order) { const k = state(this.s, q, this.village); return `${t('supply.got', { n: Math.floor(q.got), all: q.n })}. ${q.end ? t('supply.state.end') : t(`supply.state.${k}`, { n: Math.max(1, Math.ceil(q.left)) })}`; }
  private how(q: Order) { return q.by === 'carts' ? t(`supply.by.c${q.carts}`) : t('supply.by.' + q.by); }
  /** Returns true when another page should close with it. */
  async menu(): Promise<boolean> {
    if (!this.open) return false; for (; ;) {
      const g = this.g, L: Row[] = this.s.list.map((q, i) => ({ id: 'o' + q.id, icon: q.by === 'ship' ? 'ship' : SOURCES[q.good].icon, name: `${this.amount(q.good, q.n)}, ${this.how(q)}`, desc: this.say(q), tag: `${Math.round(q.got / q.n * 100)}%`, on: q.out > 0, head: i ? undefined : t('supply.now') })), full = this.s.list.length >= ORDER_MAX;
      L.push(...GOODS.map((x, i) => ({ id: 'n:' + x, icon: SOURCES[x].icon, name: t('supply.bring.' + x), desc: t('supply.inStore', { n: Math.floor(this.has(x)), all: Math.floor(this.has(x) + this.room(x)) }), off: full, head: i ? undefined : t(full ? 'supply.full' : 'supply.new') })), { id: 'build', icon: 'hammer', name: t('supply.build'), desc: t('supply.buildDo'), head: t('supply.others') }, { id: 'thirty', icon: 'home', name: t('land.build.thirty.name'), desc: (n => (n < 0 ? t('supply.thirtyDo') : t('land.queued', { n: n + 1 })))(this.f.land.s.todo.findIndex(q => q.k === 'thirty')) }, { id: 'teams', icon: 'medal', name: t('crew.menu.teams'), desc: t('crew.menuDo.teams') }, { id: 'own', icon: 'hand', name: t('supply.own'), desc: t('supply.ownDo'), head: t('supply.me') });
      const id = await g.ui.choose(t('supply.title'), this.f.crews.stock(), L, t('crew.back')); if (!id) return false;
      if (id[0] === 'n' && id[1] === ':') await this.fresh(id.slice(2) as Good); else if (id === 'own') { if (await this.mine()) return true; } else if (id === 'build') { if (await this.f.crews.order()) return true; } else if (id === 'thirty') { if (await this.f.land.thirty()) return true; } else if (id === 'teams') { if (await this.f.crews.teams()) return true; } else await this.edit(+id.slice(1));
    }
  }
  private ship(g: Good) { return (g === 'wood' || g === 'cloth') && this.f.crews.s.ships.some(x => x.id !== 'row' && x.state !== 'build'); }
  private ways4(x: Good): Row[] { const S = SOURCES[x], T = t(`crew.team.${S.team}`), h = this.village.hands(S.team); return [...[3, 2, 1].map(n => ({ id: 'c' + n, icon: 'horse', name: t(`supply.by.c${n}`), desc: t('supply.cartsDo', { n: n * S.per, h: S.hours }) })), ...(x === 'wood' || x === 'cloth' ? [{ id: 'ship', icon: 'ship', name: t('supply.by.ship'), desc: t(this.ship(x) ? 'supply.shipDo' : 'supply.noShip'), off: !this.ship(x) }] : []), { id: 'team', icon: 'medal', name: t('supply.by.team'), desc: h ? t('supply.teamDo', { name: T }) : t('supply.teamNo', { name: T }), off: !h }]; }
  private async fresh(x: Good) {
    const g = this.g, n = await g.ui.choose(t('supply.bring.' + x), t('supply.howMany'), AMOUNTS.map(a => ({ id: `${a}`, icon: SOURCES[x].icon, name: this.amount(x, a) })), t('crew.back')); if (!n) return; const by = await g.ui.choose(t('supply.bring.' + x), t('supply.howSub', { what: this.amount(x, +n) }), this.ways4(x), t('crew.back')); if (!by) return;
    const c = by[0] === 'c' ? +by[1] : 1, q = order(this.s, x, +n, by[0] === 'c' ? 'carts' : (by as By), c); if (!q) return; this.pass(.01); g.audio.play(q.by === 'carts' ? 'neigh' : q.by === 'ship' ? 'horn' : 'chime'); g.ui.toast(`${this.amount(x, q.n)}, ${this.how(q)}`, t(`supply.sent.${q.by}`)); void g.saveTo('auto', true);
  }
  private async edit(n: number) {
    const g = this.g, q = find(this.s, n); if (!q) return; const id = await g.ui.choose(`${this.amount(q.good, q.n)}, ${this.how(q)}`, this.say(q), [...(this.s.list[0] !== q ? [{ id: 'first', icon: 'jump', name: t('supply.first'), desc: t('supply.firstDo') }] : []), { id: 'hold', icon: q.held ? 'horse' : 'guard', name: t(q.held ? 'supply.go' : 'supply.hold'), off: !!q.end }, { id: 'how', icon: 'market', name: t('supply.change'), desc: this.how(q), off: q.out > 0, }, { id: 'more', icon: SOURCES[q.good].icon, name: t('supply.more', { n: 10 }), off: q.n >= 160 || !!q.end }, { id: 'cancel', icon: 'close', name: t('supply.cancel'), desc: t(q.out ? 'supply.cancelOut' : 'supply.cancelDo'), off: !!q.end }], t('crew.back')); if (!id) return;
    if (id === 'first') first(this.s, n); else if (id === 'hold') q.held = !q.held; else if (id === 'more') q.n += 10; else if (id === 'cancel') cancel(this.s, n); else { const by = await g.ui.choose(t('supply.change'), t('supply.howSub', { what: this.amount(q.good, q.n) }), this.ways4(q.good), t('crew.back')); if (by && !q.out) { q.by = by[0] === 'c' ? 'carts' : (by as By); q.carts = by[0] === 'c' ? +by[1] : 1; q.left = 0; } } g.audio.play('ui'); this.pass(.01); void g.saveTo('auto', true);
  }
  /** Everything the founder can do with their own hands, with a mark on the way there. */
  private async mine(): Promise<boolean> { const g = this.g, W = this.works(), id = await g.ui.choose(t('supply.own'), t('supply.ownSub'), W.map(w => ({ id: w.id, icon: w.icon, name: t(`supply.work.${w.id}.name`), desc: t(`supply.work.${w.id}.do`), off: !w.at })), t('crew.back')); if (!id) return false; this.f.agenda.track = 'find:work:' + id; g.audio.play('chime'); g.ui.quest(g.log, true); g.adv.guide(); return true; }
  /** Where each kind of work waits right now. */
  works(): { id: string; icon: string; at: Vector3 | null }[] {
    const f = this.f, S = f.haul.places()[0], on = (x: number, z: number) => V3(x, heightAt(x, z) + 2.4, z), src = (g: Good) => on(...SOURCES[g].at!), sled = f.land.sled.at; return [{ id: 'cart', icon: 'horse', at: f.s.horses.length ? on(DEPOT[0], DEPOT[1]) : null }, { id: 'dragon', icon: 'dragon', at: f.haul.at }, { id: 'ship', icon: 'ship', at: f.ship.owned ? f.haul.at : null }, { id: 'raft', icon: 'water', at: this.raft.atStart }, { id: 'hammer', icon: 'hammer', at: S ? on(S.p.x, S.p.z) : null }, { id: 'saw', icon: 'leaf', at: src('wood') }, { id: 'quarry', icon: 'earth', at: src('stone') }, { id: 'pick', icon: 'nectar', at: src('food') }, { id: 'sled', icon: 'dragon', at: sled ? on(sled.x, sled.z) : null }, { id: 'mine', icon: 'gem', at: f.agenda.ask.spot('lot:mine') }];
  }
  // ---------------------------------------------------------------- roads
  private line(p: P2[]) { const at = [0]; for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); return { p, at }; }
  road(g: Good) { let r = this.ways.get(g); if (!r) { const a = SOURCES[g].at, C = this.f.works.carts; let p: P2[]; if (a) { p = trek(this.g.world.col, this.g.world.veg.wild(), DEPOT, a, 1.8); if (p.length < 2) p = [DEPOT, a]; } else { p = []; for (let s = 0; s < C.length; s += 5) { const q = C.point(s); p.push([q.x, q.z]); } } this.ways.set(g, (r = this.line(p))); } return r; }
  private static at(r: { p: P2[]; at: number[] }, s: number) { let i = 1; while (i < r.at.length - 1 && r.at[i] < s) i++; const a = r.p[i - 1], b = r.p[i], k = clamp((s - r.at[i - 1]) / (r.at[i] - r.at[i - 1] || 1)); return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k }; }
  /** Every wagon that is out, in the order of the list. */
  private get trips(): Trip[] { const o: Trip[] = []; for (const q of this.s.list) if (q.by === 'carts') for (let k = 0; k < q.out; k++) o.push({ q, k }); return o; }
  /** Metres along the road: out at an even pace, a long stop while the cart is loaded, and home again. */
  private along(T: Trip) { const S = SOURCES[T.q.good], r = this.road(T.q.good), L = r.at[r.at.length - 1], sec = 75 / Math.max(.05, this.g.s.day), v = Math.max(PACE, 2 * (L + GAP * 2) / (S.hours * sec) * 1.2), a = (S.hours - T.q.left) * sec * v - T.k * GAP, b = T.q.left * sec * v - (T.q.out - 1 - T.k) * GAP, back = a > b, s = clamp(Math.min(a, b), 0, L - T.k * 9); return { r, L, s, back, idle: s <= .01 && (T.k > 0 || back), v: s > .01 && s < L - T.k * 9 - .01 ? v * Math.min(1, this.g.s.day * 9) : 0 }; }
  /** Homes, for the living map. */
  items(): LiveItem[] { if (!this.open) return []; const o: LiveItem[] = this.trips.map((T, i) => { const w = this.along(T), p = Supply.at(w.r, w.s); return { id: 'wagon:' + i, kind: 'mine', icon: 'market', x: p.x, z: p.z, name: t('supply.wagon', { what: t('supply.good.' + T.q.good) }), note: t(w.back ? 'supply.back' : 'supply.away', { n: Math.max(1, Math.ceil(T.q.left)) }), c: '#ffb05a' }; }); return o; }
  tasks(): Task[] { const o: Task[] = [], c = this.cart.task(); if (c) o.push(c); return o; }
  offers(p: Vector3, add: Add) { if (!this.open) return; this.hands.offers(p, add); this.raft.offers(p, add); if (Math.hypot(p.x - DEPOT[0], p.z - DEPOT[1]) < 3) add(2, t('supply.open'), () => void this.menu()); }
  private dress() { const f = this.f, P = f.land.pack; const put = (g: Good, name: string, u: number, v: number, s: number, ry = 0) => { const [x, z] = SOURCES[g].at!; this.piles.push(f.life.put(name, x + u, z + v, ry, { pack: name[0] === 'l' ? P : f.parts, s, far: 150 })); }; put('wood', 'l_pile', -3.4, 1, .9, .5); put('wood', 'l_pile', -2.2, -3.2, .8, 1.7); const st = stones(f); put('stone', st, 3.6, 1.4, 1, .4); put('stone', st, 3, -2.2, .8, 1.9); for (const [u, v, r] of [[-3, .6, .2], [-3.3, 1.5, 1], [-2.6, 2.2, .5]]) put('food', 'u_crate', u, v, 1, r); put('food', 'u_barrel', -3.6, 2.4, 1); }
  update(dt: number, eye: Vector3, sky: boolean) {
    if (!this.open) return; if (!this.piles.length) this.dress(); this.cart.update(dt, eye); this.hands.update(dt); this.raft.update(dt, eye, sky); const T = sky ? [] : this.trips, near: boolean[] = [], st: { x: number; y: number; z: number; yaw: number; v: number }[] = [];
    for (let i = 0; i < WAGONS; i++) {
      const q = T[i], key = '~s:' + i, folk = this.f.settle.folk; let on = false; if (q) { const w = this.along(q), p = Supply.at(w.r, w.s); on = !w.idle && Math.hypot(p.x - eye.x, p.z - eye.z) < 170; if (on) {
        const rig = this.rigs[i] ??= new Rig(this.f), was = rig.on, d = w.back ? -1 : 1, tail = Supply.at(w.r, clamp(w.s - d * BACK, 0, w.L)), col = this.g.world.col, Y = (x: number, z: number) => { const h = heightAt(x, z), y = col.ground(x, z, h + 3, 1); return y > h && y < h + 3 ? y : h; }; let yaw = Math.hypot(p.x - tail.x, p.z - tail.z) > 1 ? Math.atan2(p.x - tail.x, p.z - tail.z) : this.yaws[i]; if (!was) this.yaws[i] = yaw; yaw = this.yaws[i] = wrapPi(this.yaws[i] + wrapPi(yaw - this.yaws[i]) * damp(3.2, dt)); const S = Math.sin(yaw), C = Math.cos(yaw), x = p.x - S * BACK, z = p.z - C * BACK, y = Y(p.x, p.z), ty = Y(x, z);
        rig.show(true); rig.fill(w.back ? q.q.good : ''); rig.put(x, ty, z, yaw, Math.atan2(y - ty, BACK), w.v, dt); st[i] = { x: p.x, y, z: p.z, yaw, v: w.v }; if (Math.hypot(p.x - eye.x, p.z - eye.z) < 65) { const n = folk.who(key, { id: 'carter' + i, woman: i === 1, f: 'earth', dye: [[1.2, .8, .5], [.6, 1, .7], [.7, .8, 1.2]][i] as [number, number, number] }, x, z, yaw, true); if (n) n.seat ??= () => { const r = this.rigs[i], o = this.spot[i].copyFrom(r.all.position), a = this.yaws[i]; o.y += .62; o.x += Math.sin(a) * .95; o.z += Math.cos(a) * .95; return { pos: o, rot: r.all.rotationQuaternion!, yaw: a, speed: 0 }; }; } else folk.free(key);
      } } if (!on) { if (this.rigs[i]?.on) this.rigs[i].show(false); folk.free(key); } near[i] = on;
    }
    for (let i = 0; i < WAGONS; i++) this.f.horses.team(near[i] ? 1 : 0, 1, (_, a) => { const q = st[i]; a.pos.set(q.x, q.y, q.z); a.yaw = q.yaw; a.v = q.v; a.body.p.speed = q.v; a.body.p.graze = q.v ? 0 : Math.sin(G.time * .3 + i) > .2 ? 1 : 0; }, dt, eye, SLOT + i); void onRoad; void this.told;
  }
}
