import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from '../frontier';
import type { Spot } from '../data/crews';
import { AREAS_MAX, type Design, design, type Kind, SEEDS, SHAPES, WILD_MAX, WILD_R, type Zone, ZONES } from '../data/land';
import { living } from '../quests/visits';
import { type Area, area, cancel, choices, current, help, type Land as State, lacks, mark, newLand, order, pass, plotAt, plotId, plots, raze, release, seat, shift, splitId, type Tell, vacant, yields } from '../quests/land';
import { give, room, speed } from '../quests/crews';
import type { Stranger } from '../data/settle';
import type { Box, Circle, Platform } from '../world/collision';
import { groundAtXZ, heightAt, inLand, LAND_EDGE, lands, outLand, reachOf, type Land } from '../world/layout';
import { Pack } from '../world/instances';
import { loadModel } from '../core/assets';
import { waterLevel } from '../characters/player';
import { Spr } from '../rendering/fx';
import { G } from '../rendering/globals';
import { clamp, V3 } from '../core/math';
import { t } from '../localization/he';
import type { Row } from '../ui/ui';
import type { LiveHouse, LiveItem } from '../ui/live';
import type { Add, Task } from '../town/settlement';
import { region } from '../works/overview';
import { downhill, joined, survey, type Try, way, wildOk } from './ground';
import { Model } from './model';
import { Signs } from './signs';
import { Wheels } from './wheels';
import { Sled } from './sled';
const R = Math.random, ICONS: Record<Zone, string> = { homes: 'home', trade: 'market', work: 'hammer', food: 'leaf', park: 'nectar' }, SKY: Record<Zone, string> = { homes: '#c5603a', trade: '#2c7f94', work: '#7a5636', food: '#5d8f4a', park: '#b0506a' };
export { ICONS as ZONE_ICON };
interface Live { id: string; d: Design; m: Mesh; low?: Mesh; more: Mesh[]; site: boolean; y: number; t: number; at: Spot; walls: (Box | Circle)[]; floor: [number, number, number][] }
interface Dress { key: string; m: Mesh[]; w: (Box | Circle)[]; p: Platform[] }
interface Ghost { kind: Kind; zone: Zone; try: Try; t: number; board: Mesh }
interface Place { x: number; z: number; r: number }
/** Land the founder prepares. The ground itself changes: level fields and terraces, with streets, plots, shops, homes and gardens in the order the founder chose. */
export class Estate {
  pack!: Pack; on = false; model = new Model(this); signs = new Signs(this); wheels = new Wheels(this); sled = new Sled(this); private live = new Map<string, Live>(); private worn = new Map<number, Dress>(); private parks: { m: Mesh[]; key: string } = { m: [], key: '' }; private ghost: Ghost | null = null; private shape = ''; private open_: Place[] = []; private busy = false;
  constructor(public f: Frontier) {}
  get g() { return this.f.g; } get c() { return this.f.settle; } get s(): State { return this.f.s.land ??= newLand(); } get open() { return this.on && this.c.open; } private get wood() { return this.f.crews.s.stock.wood; } private get stone() { return this.c.s.mine.ore[0]; }
  get prop() { return this.g.world.mats.prop; }
  async load() { const st = this.g.stage; this.pack = new Pack(st, await loadModel(st, 'land.glb', null)); this.on = true; }
  of([x, z, r]: Spot, u: number, v: number): [number, number] { const s = Math.sin(r), c = Math.cos(r); return [x + u * c + v * s, z - u * s + v * c]; }
  /** A trade of its own for whoever is needed here for a while. */
  staff(n: number, woman = false): Stranger { const C: [number, number, number][] = [[1.1, .8, 1.3], [.7, 1.2, .8], [1.3, 1, .6], [.7, 1, 1.4], [1.35, .7, .7]]; return { id: 'staff', f: 'earth', woman, dye: C[n % C.length] } as unknown as Stranger; }
  // ---------------------------------------------------------------- the ground
  /** Before anything else is put on the island: the ground as this save left it, and the homes that were taken elsewhere. */
  before() { this.wheels.restore(); this.ground(); }
  sync() { if (!this.on) return; this.quit(); this.model.drop(); this.wheels.reset(); this.sled.reset(); for (const id of [...this.live.keys()]) this.clear(id); for (const k of [...this.worn.keys()]) this.strip(k); for (const a of this.s.areas) { this.dress(a); a.lots.forEach((h, i) => h && this.raise(a, i, true)); } this.reserve(); this.signs.sync(); this.wheels.sync(); }
  private form(a: Area): Land { const S = SHAPES[a.kind]; return { x: a.x, z: a.z, ry: a.ry, hu: S.hu, hv: S.hv, lv: a.lv, lane: S.lane, road: a.road }; }
  private ground() {
    const L = this.s.areas.filter(a => a.state === 'ready').map(a => this.form(a)), cut: Place[] = this.s.areas.flatMap(a => { const S = SHAPES[a.kind], o: Place[] = a.state === 'mark' ? [] : this.trail(a).map(([x, z]) => ({ x, z, r: 3 })); if (a.state === 'cut') for (let u = -S.hu; u <= S.hu; u += 5) for (let v = -S.hv; v <= S.hv; v += 5) { const [x, z] = outLand(a, u, v); o.push({ x, z, r: 4 }); } return o; }), key = JSON.stringify([L, cut]); if (key === this.shape) return; this.shape = key;
    const whole = (l: Land): Place[] => [{ x: l.x, z: l.z, r: reachOf(l) + 2 }, ...this.trail(l).map(([x, z]) => ({ x, z, r: 3 }))], same = (l: Land, M: Land[]) => { const k = JSON.stringify(l); return M.some(m => JSON.stringify(m) === k); }, fresh = (A: Place[], B: Place[]) => A.filter(p => !B.some(q => q.x === p.x && q.z === p.z)), at = [...lands.filter(l => !same(l, L)).flatMap(whole), ...L.filter(l => !same(l, lands)).flatMap(whole), ...fresh(cut, this.open_), ...fresh(this.open_, cut)]; lands.length = 0; lands.push(...L); this.open_ = cut;
    if (!at.length) return; const w = this.g.world; w.terrain.dig(at); w.veg.refit(at, cut); for (const p of at) w.veg.regrow(p.x, p.z, p.r);
  }
  /** Points along the new road, every few metres. */
  private trail(a: { road: [number, number][] }) { const o: [number, number][] = []; for (let i = 0; i < a.road.length - 1; i++) { const [p, q] = [a.road[i], a.road[i + 1]], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 3); for (let k = 0; k < n; k++) o.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); } return o; }
  /** Is this place part of prepared land, or of the land kept for nature? The teams never build there by themselves. */
  taken(x: number, z: number, r: number) { return this.s.areas.some(a => { const [u, v] = inLand(a, x, z), S = SHAPES[a.kind]; return Math.abs(u) < S.hu + LAND_EDGE + r && Math.abs(v) < S.hv + LAND_EDGE + r; }) || this.wild(x, z, r); }
  wild(x: number, z: number, r = 0) { return this.s.wild.some(w => Math.hypot(w.x - x, w.z - z) < w.r + r); }
  // ---------------------------------------------------------------- what can be seen on it
  private strip(id: number) { const d = this.worn.get(id); if (!d) return; this.worn.delete(id); d.m.forEach(m => this.f.life.drop(m)); d.w.forEach(w => this.g.world.col.remove(w)); const P = this.g.world.col.platforms; for (const p of d.p) { const i = P.indexOf(p); if (i >= 0) P.splice(i, 1); } }
  /** Pegs and ropes, felled trees, terrace walls with their stairs, the board of the quarter and pegs of free plots. */
  private dress(a: Area) {
    const S = SHAPES[a.kind], key = JSON.stringify([a.state, a.zone, a.lots.map((_, i) => vacant(this.s, a, i))]); if (this.worn.get(a.id)?.key === key) return; this.strip(a.id); const w = this.g.world, col = w.col, L = this.f.life, D: Dress = { key, m: [], w: [], p: [] }, P = { pack: this.pack }; this.worn.set(a.id, D);
    const put = (n: string, u: number, v: number, r = 0, far = 130) => { const [x, z] = outLand(a, u, v), m = L.put(n, x, z, a.ry + r, { ...P, far }); D.m.push(m); return [x, z] as [number, number]; }, pegs: { x: number; y: number; z: number; ry: number }[] = [], peg = (u: number, v: number, r = 0) => { const [x, z] = outLand(a, u, v); pegs.push({ x, y: heightAt(x, z) - .1, z, ry: a.ry + r }); };
    const [bx, bz] = put('l_board' + ZONES.indexOf(a.zone), S.hu - 1.6, Math.min(S.hv - .5, S.lane[S.steps - 1] + 2.6), 0, 170); D.w.push(col.box(bx, bz, 1, .2, a.ry));
    if (a.state !== 'ready') { const line: { x: number; y: number; z: number; ry: number }[] = [], side = (u0: number, v0: number, u1: number, v1: number) => { const n = Math.round(Math.hypot(u1 - u0, v1 - v0) / 3.2), r = Math.atan2(-(v1 - v0), u1 - u0); for (let i = 0; i < n; i++) { const k = (i + .5) / n, [x, z] = outLand(a, u0 + (u1 - u0) * k, v0 + (v1 - v0) * k); line.push({ x, y: heightAt(x, z) - .02, z, ry: a.ry + r }); peg(u0 + (u1 - u0) * i / n, v0 + (v1 - v0) * i / n, r); } }; side(-S.hu, -S.hv, S.hu, -S.hv); side(S.hu, -S.hv, S.hu, S.hv); side(S.hu, S.hv, -S.hu, S.hv); side(-S.hu, S.hv, -S.hu, -S.hv); D.m.push(...this.pack.stamp('l_line', this.prop, line, { far: 120, cast: false })); if (a.state === 'cut') S.plots.forEach(([u, v], i) => { put(i % 2 ? 'l_heap' : 'l_pile', u + (i % 3 - 1) * 2, v + 1.5, i); put(i % 2 ? 'l_pile' : 'l_heap', u - 4, v - 2, i * 2); }); }
    else {
      S.plots.forEach(([u, v], i) => { if (vacant(this.s, a, i)) for (const [p, q] of [[-4.6, -4], [4.6, -4], [4.6, 4], [-4.6, 4]]) peg(u + p, v + q); }); const wall: { x: number; y: number; z: number; ry: number }[] = [], step: typeof wall = [], d = 2 * S.hv / S.steps;
      for (let k = 1; k < S.steps; k++) {
        const hi = a.lv[k - 1], lo = a.lv[k], v = -S.hv + k * d + 1.05, n = Math.round(2 * (S.hu + 1.5) / 2); for (let i = 0; i < n; i++) { const [x, z] = outLand(a, -S.hu - 1.5 + 1 + i * 2, v); wall.push({ x, y: hi + .06, z, ry: a.ry }); } const [cx, cz] = outLand(a, 0, v - .1), h = S.hu + 1.5; D.w.push(col.box(cx, cz, S.hu - 1.95, .42, a.ry, lo - 2, hi - .45));
        const run = (hi - lo) / .62, [px, pz] = outLand(a, 0, v); D.p.push(col.platform({ x: px, z: pz, r: h + run + 2, h: (x, z) => { const [p, q] = inLand(a, x, z), e = q - v; if (Math.abs(p) > h) return null; if (e > -2.6 && e < .42) return hi + .06; return e >= .42 && e < .42 + run && Math.abs(Math.abs(p) - (S.hu - .95)) < .95 ? hi + .06 - (e - .42) * .62 : null; } }));
        for (const s of [1, -1]) { for (let e = .42; e < .42 + run; e += .44) { const [x, z] = outLand(a, s * (S.hu - .95), v + e + .22); step.push({ x, y: hi + .06 - (e + .22) * .62, z, ry: a.ry }); } const [x, z] = outLand(a, s * (S.hu - 1.95), v + .42 + run / 2); D.w.push(col.box(x, z, .06, run / 2, a.ry, lo - 1, hi - .3)); }
      }
      if (wall.length) D.m.push(...this.pack.stamp('l_wall', this.prop, wall, { far: 260 }), ...this.pack.stamp('l_tread', this.prop, step, { far: 120 }));
    }
    if (pegs.length) D.m.push(...this.pack.stamp('l_peg', this.prop, pegs, { far: 90, cast: false }));
  }
  private clear(id: string) { const l = this.live.get(id); if (!l) return; this.live.delete(id); for (const m of [l.m, ...(l.low ? [l.low] : []), ...l.more]) this.f.life.drop(m); l.walls.forEach(w => this.g.world.col.remove(w)); l.floor.forEach(q => this.f.crews.floor(...q, false)); }
  source(d: Design) { const w = this.g.world; return d.pack === 'land' ? this.pack : d.pack === 'more' ? this.f.works.pack : w.packs.town; }
  /** A house of a plot, or the scaffold while it is being built. */
  private raise(a: Area, i: number, instant: boolean) {
    const id = plotId(a.id, i), h = a.lots[i]; this.clear(id); if (!h || this.s.move?.what === id) return null; const d = design(h.k), at = plotAt(a, i), [x, z, r] = at, w = this.g.world, st = w.stage, site = h.left > 0, y = heightAt(x, z) - .05, mat = d.pack === 'town' ? w.mats.wave : w.mats.prop, more: Mesh[] = [], walls: (Box | Circle)[] = [], floor: Live['floor'] = d.row ? [-13, 0, 13].map(u => [...this.of(at, u, 0), 7.4] as [number, number, number]) : [[x, z, d.r]]; let m: Mesh, low: Mesh | undefined;
    if (site) { const N = d.row ? [-12, 0, 12] : [0], k = d.row ? 1.12 : clamp(d.r / 5.4, .7, 1), L = N.map(u => { const q = this.c.pack.clone('scaffold', w.mats.prop), [a1, b1] = this.of(at, u, 0); q.position.set(a1, y, b1); q.rotation.y = r; q.scaling.setAll(k); st.cast(q); st.range(q, 0, 210); walls.push(w.col.box(a1, b1, 3.6 * k, 3.6 * k, r, y - 2, y + 6)); return q; }); m = L.splice(d.row ? 1 : 0, 1)[0]; more.push(...L); }
    else {
      const P = this.source(d), two = P.proto.has(d.mesh + '_lo'); m = P.clone(d.mesh, mat); m.position.set(x, y, z); m.rotation.y = r; st.cast(m); st.range(m, 0, two ? (d.row ? 62 : 46) : 230); if (two) { low = P.clone(d.mesh + '_lo', mat); low.position.copyFrom(m.position); low.rotation.y = r; st.range(low, d.row ? 62 : 46, d.row ? 340 : 240, m); }
      for (const q of d.solid) { const [p, o] = this.of(at, q[0], q[1]); walls.push(q.length === 4 ? w.col.box(p, o, q[2], q[3], r, y - 2, y + d.h) : w.col.circle(p, o, q[2], y - 2, y + d.h)); }
    }
    const l: Live = { id, d, m, low, more, site, y, t: site || instant ? 9 : 0, at, walls, floor }; if (l.t < 3) { m.position.y = y - d.h; if (low) low.position.y = y - d.h; } this.live.set(id, l); floor.forEach(q => this.f.crews.floor(...q, true)); return l;
  }
  /** Seen again after the founder changed something on this plot. */
  refresh(a: Area, i: number, instant = true) { this.raise(a, i, instant); this.dress(a); this.signs.sync(); }
  /** Building sites where townspeople come to hammer and where a dragon may bring a load. */
  get sites() { return this.on && !this.s.hold ? [...this.live.values()].filter(l => l.site) : []; }
  /** The land kept as it is: a carved deer at its edges, and young trees between the old ones. */
  private reserve() {
    const key = JSON.stringify(this.s.wild), old = this.parks; if (old.key === key) return; old.m.forEach(m => this.f.life.drop(m)); this.parks = { key, m: [] }; const L = this.f.life, col = this.g.world.col;
    this.s.wild.forEach((w, n) => { for (let i = 0; i < 6; i++) { const a = i * 1.047 + n, x = w.x + Math.sin(a) * (w.r - 1), z = w.z + Math.cos(a) * (w.r - 1), h = heightAt(x, z); if (waterLevel(x, z) > h - .2 || groundAtXZ(x, z).path > .5) continue; this.parks.m.push(L.put('l_wild', x, z, a, { pack: this.pack, far: 180 })); } for (let i = 0; i < 46 && this.parks.m.length < 26 * (n + 1); i++) { const a = i * 2.4, r = 4 + (w.r - 6) * Math.sqrt((i * .618) % 1), x = w.x + Math.sin(a) * r, z = w.z + Math.cos(a) * r, h = heightAt(x, z); if (waterLevel(x, z) > h - .3 || groundAtXZ(x, z).path > .2 || col.resolve({ x, y: h + .2, z }, 1.5, 3)) continue; this.parks.m.push(L.put('k_tree' + i % 3, x, z, i, { pack: this.f.crews.pack, far: 170, wave: true, live: true, s: .9 + (i * .37) % 1 * .9 })); } });
  }
  // ---------------------------------------------------------------- hours
  pass(h: number) {
    if (!this.open) return; const s = this.s, C = this.f.crews, S = this.c.s; this.wheels.pass(h); if (s.next !== this.f.s.day) { s.next = this.f.s.day; give(C.s, yields(s)); }
    if (!s.todo.length || s.hold || C.s.rest.includes('build')) return; const both = C.s.work?.begun && !C.s.work.paused ? .6 : 1, r = pass(s, h, { wood: C.s.stock.wood, stone: S.mine.ore[0], speed: both * speed(C.s, 'build', C.crew) * (1 + .15 * S.q.craft) }); C.s.stock.wood -= r.wood; S.mine.ore[0] -= r.stone; if (r.news.length) this.tell(r.news);
  }
  tell(L: Tell[]) {
    const g = this.g; for (const n of L) { const a = area(this.s, n.a)!, name = this.name(a), p = V3(a.x, heightAt(a.x, a.z), a.z); if (n.k === 'cut') { this.ground(); g.ui.toast(name, t('land.news.cut')); } else if (n.k === 'ready') { this.ground(); g.adv.say(name, t('land.news.ready'), 'earth_rise'); this.c.deed(1); if (this.near(p, 70)) { g.cam.shake(.3); for (let i = 0; i < 8; i++) { const [x, z] = outLand(a, (R() - .5) * 34, (R() - .5) * 16); g.dust(V3(x, heightAt(x, z), z), 10, 3); } } } else if (n.k === 'begun') { this.raise(a, n.i, true); g.ui.toast(t(`land.build.${n.d!}.name`), t('land.news.begun')); } else { this.raise(a, n.i, false); g.adv.say(t(`land.build.${n.d!}.name`), t(`land.build.${n.d!}.do`), 'gift'); this.c.deed(design(n.d!).row ? 3 : 1); if (this.near(p, 60)) g.audio.play('earth_rise', p); } this.dress(a); this.signs.sync(); } void g.saveTo('auto', true);
  }
  private near(p: Vector3, d: number) { return Math.hypot(p.x - this.g.player.pos.x, p.z - this.g.player.pos.z) < d; }
  // ---------------------------------------------------------------- people at work
  workers(): { key: string; who: Stranger; at: Spot; act: string; tool?: string }[] {
    const o: ReturnType<Estate['workers']> = [], h = G.hour, p = this.g.player.pos; if (!this.open || h < 7.5 || h > 18.5) return o; const s = this.s.hold ? null : current(this.s), a = s ? area(this.s, s.a)! : null; if (s && a && s.i < 0 && !this.f.crews.s.rest.includes('build') && Math.hypot(a.x - p.x, a.z - p.z) < 60) { const S = SHAPES[a.kind]; [[-10, -3], [4, 2], [12, -1.5]].forEach(([u, v], i) => { const [x, z] = outLand(a, u, Math.min(v, S.hv - 3)); if (!this.g.world.col.resolve({ x, y: heightAt(x, z) + .3, z }, .4, 1.6)) o.push({ key: '~c:Lw' + i, who: this.staff(i, i === 1), at: [x, z, i * 2.1], act: 'dig', tool: 't_hoe' }); }); }
    const L = [...this.live.values()].filter(l => !l.site && l.d.jobs.length && Math.hypot(l.at[0] - p.x, l.at[1] - p.z) < 48).sort((a, b) => Math.hypot(a.at[0] - p.x, a.at[1] - p.z) - Math.hypot(b.at[0] - p.x, b.at[1] - p.z)).slice(0, 3); for (const l of L) l.d.jobs.forEach((j, i) => { const [x, z] = this.of(l.at, j.p[0], j.p[1]); o.push({ key: `~c:${l.id}${i}`, who: this.staff(l.id.length + i + l.d.id.length, !!j.woman), at: [x, z, l.at[2] + j.p[2]], act: j.act, tool: j.tool }); }); return o;
  }
  // ---------------------------------------------------------------- the planning table
  name(a: Area) { return a.street >= 0 ? t(`land.street.s${a.street}`) : t(`land.zone.${a.zone}.name`); }
  /** A road that led to land which is gone finds another way. */
  private mend() { const s = this.s; for (const a of s.areas) { const e = a.road[a.road.length - 1], O = s.areas.filter(o => o !== a).map(o => o.road); if (!e) continue; const was = a.road; a.road = []; this.ground(); if (joined(e[0], e[1], O)) { a.road = was; continue; } const F = this.form(a); a.road = way(this.g.world.col, this.g.world.veg.wild(), ([1, -1] as const).flatMap(q => F.lane.map(v => outLand(F, q * (F.hu + .5), v))), F, O); } this.ground(); }
  save() { void this.g.saveTo('auto', true); }
  /** What stands in line at the planning table. */
  get row(): Row { const s = this.s, c = current(s), a = c && area(s, c.a); return { id: 'land', icon: 'plan', name: t('land.title'), desc: c && a ? `${this.name(a)}. ${this.what(c)}` : t('land.sub'), tag: s.todo.length ? `${s.todo.length}` : '', on: !s.areas.length }; }
  private what(q: { a: number; i: number; k: string; left: number; begun: boolean }) { if (q.i < 0) return `${t('land.prepare')}. ${t('crew.hours', { n: Math.max(1, Math.ceil(q.left)) })}`; const m = lacks(q, this.wood, this.stone), miss = [m.wood && t('crew.wood', { n: Math.ceil(m.wood) }), m.stone && t('crew.stone', { n: Math.ceil(m.stone) })].filter(Boolean).join(', '), n = t(`land.build.${q.k}.name`); return `${n}. ${area(this.s, q.a)?.state !== 'ready' ? t('land.waits') : miss ? t('crew.needStuff', { list: miss }) : t('crew.hours', { n: Math.max(1, Math.ceil(q.left)) })}`; }
  async menu(): Promise<boolean> {
    for (; ;) {
      const s = this.s, L: Row[] = [{ id: 'new', icon: 'flag', name: t('land.menu.fresh'), desc: s.areas.length < AREAS_MAX ? t('land.menuDo.fresh') : t('land.full'), off: s.areas.length >= AREAS_MAX, on: !s.areas.length }, { id: 'todo', icon: 'quest', name: t('land.menu.todo'), desc: s.todo.length ? t(s.hold ? 'land.held' : 'land.menuDo.todo') : t('land.idle'), tag: s.todo.length ? `${s.todo.length}` : '', off: !s.todo.length }, ...s.areas.map(a => ({ id: 'a' + a.id, icon: ICONS[a.zone], name: this.name(a), desc: `${t(`land.zone.${a.zone}.name`)}. ${a.state !== 'ready' ? t('land.inWork') : t('land.free', { n: plots(s, a).length, all: a.lots.length })}. ${t('crew.near', { place: region(a.x, a.z) })}` })), { id: 'wild', icon: 'nectar', name: t('land.menu.wild'), desc: t(s.wild.length ? 'land.menuDo.wildHas' : 'land.menuDo.wild'), tag: s.wild.length ? `${s.wild.length}` : '' }, { id: 'wheels', icon: 'home', name: t('land.menu.wheels'), desc: this.wheels.state() }, { id: 'names', icon: 'map', name: t('land.menu.names'), desc: t('land.menuDo.names') }];
      const id = await this.g.ui.choose(t('land.title'), t('land.sub'), L, t('crew.back')); if (!id) return false; if (id === 'new' ? await this.fresh() : id === 'todo' ? await this.queue() : id === 'wild' ? await this.keep() : id === 'wheels' ? await this.wheels.menu() : id === 'names' ? await this.signs.menu() : await this.area(+id.slice(1))) return true;
    }
  }
  /** Which shape, for what, and where. */
  private async fresh(): Promise<boolean> {
    const g = this.g, zone = await g.ui.choose(t('land.forWhat'), t('land.forWhatSub'), ZONES.map(z => ({ id: z, icon: ICONS[z], name: t(`land.zone.${z}.name`), desc: t(`land.zone.${z}.do`) })), t('crew.back')) as Zone | null; if (!zone) return false; const kind = await g.ui.choose(t('land.shape'), t('land.shapeSub'), (['row', 'wide', 'hill'] as Kind[]).map(k => ({ id: k, icon: k === 'hill' ? 'steps' : k === 'wide' ? 'tiles' : 'row', name: t(`land.kind.${k}.name`), desc: t(`land.kind.${k}.do`), tag: t('land.plots', { n: SHAPES[k].plots.length }) })), t('crew.back')) as Kind | null; if (!kind) return false;
    const L = this.ideas(kind), p = g.player.pos, inn = this.f.away(), k = await g.ui.choose(t('land.where'), t(L.length ? 'land.whereSub' : 'land.noIdeas'), [...L.map((q, i) => ({ id: String(i), icon: 'flag', name: t('crew.near', { place: region(q.at[0], q.at[1]) }), desc: t('crew.far', { n: Math.round(Math.hypot(q.at[0] - p.x, q.at[1] - p.z)) }) })), ...(inn ? [] : [{ id: 'own', icon: 'camera', name: t('crew.here'), desc: t('land.ownDo') }])], t('matter.later')); if (k === null) return false; if (k === 'own') { this.scout(kind, zone); return true; } this.settle(kind, L[+k], zone); return false;
  }
  private look(kind: Kind, x: number, z: number, r: number) { return survey(this.g.world.col, this.g.world.veg.wild(new Set<object>([...this.worn.values()].flatMap(d => d.w))), kind, x, z, r, this.s.wild); }
  /** The scouts know good places; the nearest three that are still free. */
  ideas(kind: Kind) { const p = this.g.player.pos, out: Try[] = []; for (const [x, z, r] of [...SEEDS[kind]].sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.z) - Math.hypot(b[0] - p.x, b[1] - p.z))) { if (out.length === 3) break; if (out.some(o => Math.hypot(o.at[0] - x, o.at[1] - z) < 34)) continue; const q = this.look(kind, x, z, r); if (!q.why) out.push(q); } return out; }
  settle(kind: Kind, q: Try, zone: Zone) {
    const s = this.s, S = SHAPES[kind], F = { x: q.at[0], z: q.at[1], ry: q.at[2], hu: S.hu, hv: S.hv }, col = this.g.world.col, W = this.g.world.veg.wild(), road = way(col, W, ([1, -1] as const).flatMap(e => S.lane.map(v => outLand(F, e * (S.hu + .5), v))), F, s.areas.map(a => a.road)), a = mark(s, kind, q.at, q.lv, road, zone); if (!a) return null;
    a.street = this.signs.next(); this.dress(a); this.signs.sync(); this.g.audio.play('hammer'); this.g.adv.say(this.name(a), t('land.marked'), 'chime'); this.save(); return a;
  }
  // ---------------------------------------------------------------- a place of the founder's own choice
  private scout(kind: Kind, zone: Zone) { this.quit(); const m = this.pack.clone('l_board' + ZONES.indexOf(zone), this.prop); m.alwaysSelectAsActiveMesh = true; this.g.world.stage.cast(m); this.ghost = { kind, zone, try: { why: 'far', lv: [], at: [0, 0, 0] }, t: 0, board: m }; this.g.ui.toast(t('crew.hereDo'), t('land.ownDo')); }
  quit() { if (this.ghost) { this.f.life.drop(this.ghost.board); this.ghost = null; } }
  private hover(dt: number) {
    const q = this.ghost; if (!q) return; const g = this.g, P = g.player; if (this.f.away() || P.state !== 'foot') { this.quit(); return; } const S = SHAPES[q.kind], a = g.cam.yaw; if ((q.t -= dt) < 0) { q.t = .2; const d = S.hv + 5, x = P.pos.x + Math.sin(a) * d, z = P.pos.z + Math.cos(a) * d; q.try = this.look(q.kind, x, z, q.kind === 'hill' ? downhill(x, z) : a + Math.PI); }
    const [x, z, ry] = q.try.at, F = { x, z, ry }, c = q.try.why ? [2.4, .5, .3] : [.5, 2.2, .8], fx = g.world.fx, dot = (u: number, v: number, s: number) => { const [p, o] = outLand(F, u, v); fx.sprite(p, heightAt(p, o) + .35, o, s, c, .9, Spr.Spark, 1); }, k = (G.time * .4) % 1; for (let i = -9; i < 9; i++) { const u = (i + k) / 9 * S.hu; dot(u, S.hv, .5); dot(-u, -S.hv, .5); } const n = Math.round(S.hv / 2.2); for (let i = -n; i < n; i++) { const v = (i + k) / n * S.hv; dot(S.hu, -v, .5); dot(-S.hu, v, .5); } for (const [u, v] of S.plots) for (let i = 0; i < 4; i++) dot(u + [-4, 4, 4, -4][i], v + [-3.6, -3.6, 3.6, 3.6][i], .8);
    const [bx, bz] = outLand(F, 0, S.hv - 1); q.board.position.set(bx, heightAt(bx, bz), bz); q.board.rotation.y = ry;
  }
  get prompt() { const q = this.ghost; return q ? { text: q.try.why ? t('land.not', { why: t(`land.why.${q.try.why}`) }) : t('land.set', { name: t(`land.kind.${q.kind}.name`) }), run: () => { this.quit(); if (q.try.why) this.g.ui.toast(t('crew.stop')); else this.settle(q.kind, q.try, q.zone); } } : null; }
  // ---------------------------------------------------------------- one quarter, one plot, the order of things
  private async area(id: number): Promise<boolean> {
    for (; ;) {
      const s = this.s, a = area(s, id); if (!a) return false; const g = this.g, bare = a.lots.every(l => !l) && !s.todo.some(q => q.a === id && q.i >= 0), L: Row[] = a.lots.flatMap((h, i) => { const q = s.todo.find(x => x.a === id && x.i === i), free = vacant(s, a, i), k = h?.k ?? q?.k; const [guest] = Object.entries(s.moved).find(([, v]) => v === plotId(id, i)) ?? []; if (guest) return [{ id: 'm' + guest, icon: 'home', name: t('land.plot', { n: i + 1 }), desc: `${t('lot.' + guest)}. ${t('land.guest')}` }]; if (!k && !free) return []; return [{ id: 'p' + i, icon: k ? ICONS[a.zone] : 'plan', name: t('land.plot', { n: i + 1 }), desc: k ? `${t(`land.build.${k}.name`)}${q ? `. ${this.what(q)}` : ''}` : t('land.empty'), on: free }]; });
      L.push({ id: 'name', icon: 'map', name: t('land.rename'), desc: this.name(a) }, { id: 'zone', icon: 'rotate', name: t('land.rezone'), desc: bare ? t(`land.zone.${a.zone}.name`) : t('land.rezoneNo'), off: !bare }, { id: 'back', icon: 'undo', name: t('land.release'), desc: t(bare ? 'land.releaseDo' : 'land.releaseNo'), off: !bare }); const k = await g.ui.choose(this.name(a), `${t(`land.zone.${a.zone}.do`)} ${this.f.crews.stock()}`, L, t('crew.back')); if (!k) return false;
      if (k === 'name') { const n = await this.signs.pick(a.street); if (n !== null) { a.street = n; this.signs.sync(); this.save(); } } else if (k === 'zone') { const z = await g.ui.choose(t('land.forWhat'), t('land.forWhatSub'), ZONES.map(z => ({ id: z, icon: ICONS[z], name: t(`land.zone.${z}.name`), desc: t(`land.zone.${z}.do`), on: z === a.zone })), t('crew.back')) as Zone | null; if (z) { a.zone = z; this.dress(a); this.save(); } } else if (k === 'back') { const n = s.todo.findIndex(q => q.a === id); if (n >= 0) cancel(s, n); else release(s, id); this.strip(id); this.mend(); this.signs.sync(); g.audio.play('earth_rise'); this.save(); return false; } else if (k[0] === 'm') { if (await this.wheels.to(k.slice(1))) return true; } else if (await this.plot(a, +k.slice(1))) return true;
    }
  }
  /** What to do with one plot. */
  async plot(a: Area, i: number): Promise<boolean> {
    const g = this.g, s = this.s, id = plotId(a.id, i), h = a.lots[i], n = s.todo.findIndex(q => q.a === a.id && q.i === i); if (vacant(s, a, i)) return this.build(a, i);
    if (h && !h.left && n < 0) { const d = design(h.k), k = await g.ui.choose(t(`land.build.${h.k}.name`), d.flats ? t('land.lived', { n: living(this.f.visits.s, id).length, all: d.flats }) : t(`land.build.${h.k}.do`), [{ id: 'move', icon: 'home', name: t('land.menu.wheels'), desc: d.row ? t('land.tooBig') : this.wheels.state(), off: !!d.row || !!s.move }, { id: 'raze', icon: 'close', name: t('crew.remove'), desc: t('land.razeDo') }], t('crew.back')); if (k === 'move') return this.wheels.to(id); if (k !== 'raze') return false; const r = raze(s, id); if (!r) return false; this.stockUp(r.wood, 0); this.clear(id); this.dress(a); g.audio.play('earth_rise'); this.save(); return false; }
    if (n >= 0) return this.step(n); return false;
  }
  private stockUp(wood: number, stone: number) { const c = this.f.crews.s; c.stock.wood = Math.min(room(c), c.stock.wood + wood); this.c.s.mine.ore[0] = Math.min(99999, this.c.s.mine.ore[0] + stone); }
  /** Which building, and whether to see it at full size first. */
  async build(a: Area, i: number): Promise<boolean> {
    const g = this.g, s = this.s, D = choices(a).filter(d => vacant(s, a, seat(a, i, d.id), d.id)), k = await g.ui.choose(t('land.what'), `${t('land.plot', { n: i + 1 })}. ${this.f.crews.stock()}`, D.map(d => ({ id: d.id, icon: ICONS[a.zone], name: t(`land.build.${d.id}.name`), desc: `${t(`land.build.${d.id}.do`)} ${t('crew.price', { w: d.wood, s: d.stone })}`, tag: d.flats ? t(d.flats === 1 ? 'land.flat' : 'land.flats', { n: d.flats }) : d.row ? t('land.row') : '' })), t('crew.back')); if (!k) return false; const j = seat(a, i, k), on = a.state === 'ready' && !this.f.away();
    const w = on ? await g.ui.choose(t(`land.build.${k}.name`), t('land.sure'), [{ id: 'model', icon: 'camera', name: t('land.model.see'), desc: t('land.model.seeDo') }, { id: 'go', icon: 'hammer', name: t('land.go'), desc: t('land.goDo') }], t('crew.back')) : 'go'; if (!w) return false; if (w === 'go') { this.start(a, j, k); return false; }
    const d = design(k); this.model.show({ pack: this.source(d), mesh: d.mesh, at: plotAt(a, j), r: d.r, name: t(`land.build.${k}.name`), yes: () => this.start(a, j, k), other: () => void this.menuAt(() => this.build(a, i)) }); return true;
  }
  /** Runs a menu that was opened out in the field. */
  async menuAt(f: () => Promise<unknown>) { if (this.busy) return; this.busy = true; try { await f(); } finally { this.busy = false; } }
  start(a: Area, i: number, k: string) { if (!order(this.s, a.id, i, k)) { this.g.audio.play('deny'); return; } this.dress(a); this.g.audio.play('hammer'); const n = this.s.todo.length; this.g.ui.toast(t(`land.build.${k}.name`), n > 1 ? t('land.queued', { n }) : this.what(this.s.todo[0])); this.save(); }
  /** One word to the builders: a house with thirty flats. Land for it is found and prepared on the way, when there is none. */
  async thirty(): Promise<boolean> {
    const g = this.g, s = this.s, K = 'thirty'; let a = s.areas.find(q => q.zone === 'homes' && plots(s, q, K).length) ?? null; if (!a) {
      if (s.areas.length >= AREAS_MAX) { g.ui.toast(t('land.full')); return false; } const p = g.player.pos, L = this.ideas('wide'), k = await g.ui.choose(t('land.build.thirty.name'), t(L.length ? 'land.thirtyWhere' : 'land.noIdeas'), L.map((q, i) => ({ id: String(i), icon: 'flag', name: t('crew.near', { place: region(q.at[0], q.at[1]) }), desc: t('crew.far', { n: Math.round(Math.hypot(q.at[0] - p.x, q.at[1] - p.z)) }) })), t('crew.back')); if (k === null) return false; a = this.settle('wide', L[+k], 'homes'); if (!a) return false;
    } this.start(a, plots(s, a, K)[0], K); return false;
  }
  private async queue(): Promise<boolean> { for (; ;) { const s = this.s, c = current(s), id = await this.g.ui.choose(t('land.menu.todo'), t('land.menuDo.todo'), [...s.todo.map((q, n) => ({ id: String(n), icon: q.i < 0 ? 'flag' : ICONS[area(s, q.a)!.zone], name: `${n + 1}. ${this.name(area(s, q.a)!)}`, desc: this.what(q), tag: q === c && !s.hold ? t('crew.now') : '', on: q === c && !s.hold })), { id: 'hold', icon: 'gear', name: t(s.hold ? 'crew.resume' : 'crew.pause') }], t('crew.back')); if (!id) return false; if (id === 'hold') { s.hold = !s.hold; this.save(); } else if (await this.step(+id)) return true; if (!s.todo.length) return false; } }
  private async step(n: number): Promise<boolean> {
    const s = this.s, q = s.todo[n]; if (!q) return false; const a = area(s, q.a)!, k = await this.g.ui.choose(`${n + 1}. ${this.name(a)}`, this.what(q), [{ id: 'first', icon: 'check', name: t('land.first'), off: n === 0 }, { id: 'up', icon: 'undo', name: t('land.up'), off: n === 0 }, { id: 'down', icon: 'redo', name: t('land.down'), off: n === s.todo.length - 1 }, { id: 'wood', icon: 'leaf', name: t('crew.buyWood'), desc: t('crew.buyWoodDo'), tag: t('items.cost', { n: 10 }), off: this.wood >= room(this.f.crews.s) }, { id: 'no', icon: 'close', name: t('crew.cancel'), desc: t(q.i < 0 ? 'land.releaseDo' : 'crew.cancelDo') }], t('crew.back')); if (!k) return false;
    if (k === 'wood') { if (this.f.spend(10)) this.stockUp(5, 0); } else if (k === 'no') { const r = cancel(s, n); if (r) this.stockUp(r.wood, r.stone); if (q.i < 0) { if (!area(s, q.a)) { this.strip(q.a); this.mend(); } } else { this.clear(plotId(q.a, q.i)); this.dress(a); } this.signs.sync(); this.g.audio.play('deny'); } else shift(s, n, k === 'first' ? 0 : k === 'up' ? n - 1 : n + 1); this.save(); return false;
  }
  /** Land where nobody builds. */
  private async keep(): Promise<boolean> {
    const g = this.g, s = this.s, p = g.player.pos, here = this.f.away() ? 'far' : wildOk(g.world.col, g.world.veg.wild(), p.x, p.z, s.wild), full = s.wild.length >= WILD_MAX, id = await g.ui.choose(t('land.menu.wild'), t('land.wildSub'), [{ id: 'here', icon: 'nectar', name: t('land.wildHere'), desc: full ? t('land.wildFull') : here ? t('land.not', { why: t(`land.why.${here}`) }) : t('land.wildHereDo'), off: !!here || full }, ...s.wild.map((w, i) => ({ id: String(i), icon: 'close', name: t('land.wildFree'), desc: t('crew.near', { place: region(w.x, w.z) }) }))], t('crew.back')); if (!id) return false;
    if (id === 'here') { s.wild.push({ x: +p.x.toFixed(1), z: +p.z.toFixed(1), r: WILD_R, street: -1 }); g.adv.say(t('land.wildName'), t('land.wildDone'), 'grow'); this.f.hearts(p.add(V3(0, 1, 0)), 40, [.6, 2.2, .9]); } else s.wild.splice(+id, 1); this.reserve(); this.save(); return id === 'here';
  }
  // ---------------------------------------------------------------- out in the field
  offers(p: Vector3, add: Add) {
    if (!this.open || this.ghost || this.busy) return; this.model.offers(p, add); this.wheels.offers(p, add); this.sled.offers(p, add); if (this.model.on) return;
    for (const a of this.s.areas) {
      const S = SHAPES[a.kind], [u, v] = inLand(a, p.x, p.z); if (Math.abs(u) > S.hu + 3 || Math.abs(v) > S.hv + 4 || Math.abs(p.y - heightAt(p.x, p.z)) > 2.5) continue; const b = Math.hypot(u - S.hu + 1.6, v - Math.min(S.hv - .5, S.lane[S.steps - 1] + 2.6)); if (b < 2.6) add(.4, t('land.board', { name: this.name(a) }), () => void this.menuAt(() => this.area(a.id)));
      if (a.state !== 'ready') continue; S.plots.forEach(([x, y], i) => { const d = Math.hypot(u - x, v - y); if (d < 4.4 && vacant(this.s, a, i)) add(1.6 + d * .1, t('land.plan'), () => void this.menuAt(() => this.build(a, i))); });
    }
    for (const l of this.live.values()) if (!l.site && l.d.gift) { const [x, z] = this.of(l.at, l.d.gift[0], l.d.gift[1]), d = Math.hypot(p.x - x, p.z - z); if (d < 2.2) add(1.2 + d * .1, t(`land.use.${l.d.id}`), () => this.use(l)); }
  }
  /** One small kindness of every shop and garden. */
  private use(l: Live) { const g = this.g, k = 'land' + l.id, J = g.adv.j.s, d = l.d.id; if (d === 'shop' || d === 'hall') { void g.adv.shop('merchant'); return; } if (this.f.s.met[k] === this.f.s.day + 1) { g.ui.toast(t('settle.tomorrow')); return; } this.f.s.met[k] = this.f.s.day + 1; g.adv.reach(1); this.f.hearts(g.player.pos.add(V3(0, 1.3, 0)), 16, [2.2, 1.6, .7]); g.audio.play(d === 'tea' ? 'water_gather' : 'grow'); if (d === 'tea' || d === 'pond' || d === 'pavilion') g.caster.energy = 100; else if (d === 'orchard' || d === 'glass' || d === 'field') J.nectar++; else give(this.f.crews.s, { wood: 1, cloth: 1 }); g.ui.toast(t(`land.build.${d}.name`), t(`land.got.${d}`)); }
  tasks(): Task[] { return [...this.wheels.tasks()]; }
  marks() { if (!this.open) return []; return [...this.s.areas.map(a => ({ x: a.x, z: a.z, k: ICONS[a.zone] })), ...this.s.wild.map(w => ({ x: w.x, z: w.z, k: 'nectar' }))]; }
  houses(): LiveHouse[] { return [...this.live.values()].flatMap(l => { const h = area(this.s, splitId(l.id)[0])?.lots[splitId(l.id)[1]]; return l.d.row && !l.site ? l.d.solid.map(q => { const [x, z] = this.of(l.at, q[0], q[1]); return { x, z, ry: l.at[2], w: q[2], d: q[3] ?? q[2], c: '#c8573a' }; }) : [{ x: l.at[0], z: l.at[1], ry: l.at[2], w: l.d.row ? 17 : 3, d: l.d.row ? 5 : 3, c: SKY[l.d.zone], round: l.d.zone === 'park', site: l.site ? h?.left : undefined }]; }); }
  items(): LiveItem[] { if (!this.open) return []; return [...this.s.areas.map(a => { const q = this.s.todo.find(x => x.a === a.id && x.i < 0); return { id: 'area:' + a.id, kind: 'site' as const, icon: ICONS[a.zone], x: a.x, z: a.z, name: this.name(a), note: q ? this.what(q) : t('land.free', { n: plots(this.s, a).length, all: a.lots.length }), c: '#ffe2a0', k: q ? Math.max(.02, 1 - q.left / SHAPES[a.kind].hours) : undefined, acts: [{ id: 'plan', label: t('live.open') }] }; }), ...this.s.wild.map((w, i) => ({ id: 'wild:' + i, kind: 'wild' as const, icon: 'nectar', x: w.x, z: w.z, name: t('land.wildName'), note: t('land.wildNote'), c: '#a4ec9c' }))]; }
  /** A hand from the founder at the work now under way. */
  aid(h: number) { return help(this.s, h); }
  update(dt: number, eye: Vector3, sky: boolean) {
    if (!this.open) return; this.wheels.update(dt, eye, sky); if (sky) return; this.hover(dt); this.model.update(dt); this.sled.update(dt); this.signs.update(eye); const fx = this.g.world.fx, amb = this.g.world.ambient;
    for (const l of this.live.values()) {
      const [x, z] = l.at, d = Math.hypot(eye.x - x, eye.z - z); if (!l.site && l.t < 3) { l.t += dt; const k = Math.min(1, l.t / 2.6), e = 1 - Math.pow(1 - k, 3); l.m.position.y = l.y - l.d.h * (1 - e); if (l.low) l.low.position.y = l.m.position.y; if (k < .95) for (let n = 0; n < (l.d.row ? 9 : 3); n++) { const [px, pz] = this.of(l.at, (R() - .5) * 2 * l.d.r, (R() < .5 ? 1 : -1) * Math.min(5, l.d.r)); fx.emit({ p: V3(px, heightAt(px, pz) + .2, pz), v: V3((R() - .5) * 2, 1 + R() * 2, (R() - .5) * 2), life: 1.4, s0: .3, s1: 1.4, c: [.5, .43, .34], a: .3, spr: Spr.Puff, drag: 2 }); } }
      if (!l.site && G.night > .15 && d < 62) for (const [u, y, v] of l.d.glow ?? []) { const [a, b] = this.of(l.at, u, v), o = V3(a, l.y + y, b); amb.lights.push({ p: o, r: 9, c: [1.5 * G.night, .85 * G.night, .35 * G.night] }); fx.sprite(o.x, o.y, o.z, 1.1, [1.8, 1, .4], .3 * G.night, Spr.Puff, 1); }
      if (l.site && !this.s.hold && d < 50 && G.hour > 7 && G.hour < 19 && R() < dt * 1.2) { this.g.audio.play('hammer', l.m.position, .35); for (let k = 0; k < 4; k++) fx.emit({ p: l.m.position.add(V3((R() - .5) * 4, 1 + R() * 2, (R() - .5) * 4)), v: V3((R() - .5) * 2, 1.4, (R() - .5) * 2), life: .7, s0: .06, s1: .02, c: [.8, .62, .38], spr: Spr.Leaf, g: 5, spin: 8 }); }
      if (!l.site && l.d.id === 'pond' && d < 34 && R() < dt * 9) fx.emit({ p: V3(x + (R() - .5) * 2, l.y + 1.2, z + (R() - .5) * 2), v: V3(0, .6, 0), life: .8, s0: .05, s1: .02, c: [.8, 1.2, 1.4], spr: Spr.Drop, g: 6 });
    }
    const s = this.s.hold ? null : current(this.s), a = s && s.i < 0 ? area(this.s, s.a) : null; if (a && G.hour > 7 && G.hour < 19 && Math.hypot(eye.x - a.x, eye.z - a.z) < 55 && R() < dt * 1.4) { const S = SHAPES[a.kind], [x, z] = outLand(a, (R() - .5) * 2 * S.hu, (R() - .5) * 2 * S.hv); this.g.dust(V3(x, heightAt(x, z), z), 6, 1.6); }
  }
}
