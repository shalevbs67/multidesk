import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from '../frontier';
import type { Add } from '../town/settlement';
import type { CrewCard } from '../ui/watch';
import type { LiveHouse } from '../ui/live';
import type { Row } from '../ui/ui';
import type { Give, Stock } from '../data/crews';
import { type GreatWork, HOUSE_OF, LOTS_OF, RISE_IDS, type RiseId, TOWN_GAIN as TOWN, workOf, worksIn } from '../data/rise';
import { growth, houses, newRise, nextWork, part, pass, type Rise, short, start, stepOf } from '../quests/rise';
import { give } from '../quests/crews';
import { farOf } from '../world/far';
import { heightAt, VERD } from '../world/layout';
import { Pack, type Put } from '../world/instances';
import { loadModel } from '../core/assets';
import { G } from '../rendering/globals';
import { Spr } from '../rendering/fx';
import type { Box, Circle } from '../world/collision';
import { clamp, lerp, V3 } from '../core/math';
import { t } from '../localization/he';
const SEE = 460, FOLK = 60, STEP = [.17, .36], SELL = 20, PRICE = { wood: 8, food: 8, cloth: 14 } as Record<Stock, number>, STEP_MESH: Record<RiseId, string> = { verdania: 'v_step', solmara: 's_step', frostveil: 'f_step', nympha: 'n_step' }, GLOW: Record<RiseId, number[]> = { verdania: [1.4, 1.1, .5], solmara: [1.6, .95, .4], frostveil: [1.6, .95, .4], nympha: [1, 1.3, .8] }, ROOF: Record<RiseId, string> = { verdania: '#5a8fd0', solmara: '#1fa7a0', frostveil: '#c8d8ee', nympha: '#d8609e' };
const LOOK: Record<string, string> = { wood: 'crew.wood', food: 'crew.food', cloth: 'crew.cloth', stone: 'crew.stone', shards: 'watch.shards', nectar: 'watch.nectar', lure: 'watch.lure' };
type Rising1 = { m: Mesh; y: number; h: number; t: number };
interface Shown { pack: Pack | null; loading: boolean; /** what stands: houses by number, works by name */ up: Map<string, Mesh[]>; bases: Map<string, number> }
/** Local to world for something that stands at x, z and looks along ry. */
const of = (at: readonly number[], u: number, v: number): [number, number] => [at[0] + u * Math.cos(at[2]) + v * Math.sin(at[2]), at[1] - u * Math.sin(at[2]) + v * Math.cos(at[2])];
/** The other lands grow: finer houses and great works, raised by their own people and seen when the founder comes. */
export class Rising {
  private lands = Object.fromEntries(RISE_IDS.map(id => [id, { pack: null, loading: false, up: new Map(), bases: new Map() }])) as unknown as Record<RiseId, Shown>; private going: Rising1[] = []; private folk: { key: string; act: string; tool?: string }[] = []; private wait = 0; private last = 0;
  constructor(private f: Frontier) {}
  private get g() { return this.f.g; } private get open() { return this.f.crews.on && this.f.crews.open; }
  private carts(): Record<RiseId, number> { return { verdania: this.f.more.goods, ...(this.f.s.wide?.goods ?? { solmara: 0, frostveil: 0, nympha: 0 }) }; }
  /** The block of the save, begun when it is first needed: towns that already had carts start further on, quietly. */
  get s(): Rise { return this.f.s.rise ??= (() => { const r = newRise(this.f.s.day), c = this.carts(); for (const id of RISE_IDS) r.lands[id].told = stepOf(growth(r, id, c[id])); return r; })(); }
  step(id: RiseId) { return stepOf(growth(this.s, id, this.carts()[id])); }
  town(id: RiseId): [number, number] { return id === 'verdania' ? [VERD.town[0], VERD.town[1]] : [farOf(id).sites.town[0], farOf(id).sites.town[1]]; }
  // ---------------------------------------------------------------- hours
  pass(h: number) {
    if (!this.open) return; const g = this.g, C = this.f.crews, r = pass(this.s, h, this.f.s.day, this.carts()); if (Object.keys(r.home).length) { this.f.settle.s.mine.ore[0] += give(C.s, r.home); if (r.home.shards || r.home.nectar || r.home.lure) C.gifts = true; g.ui.toast(t('rise.home', { list: this.list(r.home) }), undefined, true); }
    for (const n of r.news) { const land = t(`regions.${n.land}.name`); if (n.k === 'built') { g.adv.say(t('rise.name.' + n.id), t('rise.built', { land }), 'chime'); this.f.settle.deed(1); } else g.ui.toast(t('rise.grew', { land }), t('rise.grewSub', { step: t(`rise.step.${n.step}`) })); this.show(n.land, true); }
  }
  sync() { this.going = []; for (const id of RISE_IDS) { for (const L of this.lands[id].up.values()) this.away(L); this.lands[id].up.clear(); this.show(id, false); } }
  private away(L: Mesh[]) { for (const m of L) { this.f.life.drop(m); (m.metadata?.walls as (() => void) | undefined)?.(); } }
  // ---------------------------------------------------------------- what stands
  /** Puts up whatever a land has by now. fresh: rise from the ground while the founder is there to see. */
  private show(id: RiseId, fresh: boolean) {
    const L = this.lands[id]; if (!L.pack || !this.f.on) return; const l = this.s.lands[id], n = houses(this.step(id), id), near = this.near(id) < 260; for (let i = 0; i < n; i++) if (!L.up.has('h' + i)) this.house(id, L, i, fresh && near); for (const w of l.built) if (!L.up.has(w)) this.work(L, workOf(w), fresh && near);
    const site = l.work ? 'site:' + l.work.id : ''; for (const [k, m] of L.up) if (k.startsWith('site:') && k !== site) { this.away(m); L.up.delete(k); } if (site && !L.up.has(site)) { const w = workOf(l.work!.id), P = this.f.settle.pack, col = this.g.world.col, m = [-3.4, 3.4].map(u => { const [x, z] = of(w.at, u, 0), q = this.f.life.put('scaffold', x, z, w.at[2], { pack: P, far: 260, s: .8 }), y = heightAt(x, z), b = col.box(x, z, 2.9, 2.9, w.at[2], y - 2, y + 6); q.metadata = { walls: () => col.remove(b) }; return q; }); L.up.set(site, m); }
  }
  private near(id: RiseId) { const p = this.g.player.pos, [x, z] = this.town(id); return Math.hypot(p.x - x, p.z - z); }
  private rises(m: Mesh, h: number, fresh: boolean) { if (!fresh) return; const y = m.position.y; m.unfreezeWorldMatrix(); m.position.y = y - h; this.going.push({ m, y, h, t: 0 }); }
  private house(id: RiseId, L: Shown, i: number, fresh: boolean) {
    const [x, z, r] = LOTS_OF[id][i], col = this.g.world.col, y = heightAt(x, z), m = this.f.life.put(HOUSE_OF[id], x, z, r, { pack: L.pack!, far: 300, y: y - .04, live: fresh, s: 1 + (i % 3) * .04 }); this.rises(m, 9, fresh); this.f.crews.floor(x, z, 3.9, true); L.up.set('h' + i, [m]); const at = [x, z, r], C: (Box | Circle)[] = []; m.metadata = { walls: () => C.forEach(c => col.remove(c)) };
    if (id === 'solmara') C.push(col.box(x, z, 3.6, 3.4, r, y - 2, y + 8)); else if (id === 'frostveil') C.push(col.box(x, z, 3.3, 3, r, y - 2, y + 8)); else if (id === 'verdania') { for (const [u, v, q] of [[-1.2, -.3, 1.8], [2.3, .5, 1.4]]) { const [a, b] = of(at, u, v); C.push(col.circle(a, b, q, y - 2, y + 6)); } }
    else { const Y = y + 1.56; C.push(col.circle(x, z, 2.75, Y - .3, y + 9), col.circle(x, z, 3.3, y - 3, Y - .7)); const [fx, fz] = of(at, 0, 6.1), low = Math.min(y, heightAt(fx, fz)); col.platform({ x, z, r: 6.4, h: (a, b) => { if (!L.up.has('h' + i)) return null; const dx = a - x, dz = b - z, d = Math.hypot(dx, dz); if (d < 3.85) return Y; const u = dx * Math.cos(r) - dz * Math.sin(r), v = dx * Math.sin(r) + dz * Math.cos(r); return Math.abs(u) < 1 && v > 3.6 && v < 6.2 ? lerp(Y, low, clamp((v - 3.8) / 2.3)) : null; } }); }
  }
  /** Height of the floor of a great work: just above the highest ground it covers. */
  base(w: GreatWork) { const L = this.lands[w.land], old = L.bases.get(w.id); if (old !== undefined) return old; let y = heightAt(w.at[0], w.at[1]) - .04; if (w.floor) { const [a, b = a] = w.floor; for (let u = -1; u <= 1; u += .25) for (let v = -1; v <= 1; v += .25) { if (w.floor.length === 1 && Math.hypot(u, v) > 1) continue; const [x, z] = of(w.at, u * a, v * b); y = Math.max(y, heightAt(x, z)); } y += .1; } L.bases.set(w.id, y); return y; }
  private work(L: Shown, w: GreatWork, fresh: boolean) {
    const g = this.g, col = g.world.col, Y = this.base(w), [X, Z, r] = w.at, m = this.f.life.put(w.mesh, X, Z, r, { pack: L.pack!, far: 380, y: Y, live: fresh }), out = [m], C: (Box | Circle)[] = []; m.metadata = { walls: () => C.forEach(c => col.remove(c)) }; this.rises(m, 12, fresh); this.f.crews.floor(X, Z, w.floor ? Math.max(...w.floor) + .6 : 5, true);
    for (const [u, v, a, b, h] of w.box) { const [x, z] = of(w.at, u, v); C.push(col.box(x, z, a, b, r, Y - 1, Y + h)); } for (const [u, v, q, h] of w.round) { const [x, z] = of(w.at, u, v); C.push(col.circle(x, z, q, Y - 1, Y + h)); }
    if (w.floor) {
      const [a, b = a] = w.floor, round = w.floor.length === 1, wide = w.wide ?? 2, [ex, ez] = of(w.at, 0, b), P: Put[] = []; let n = 0; for (; n < 30; n++) { const y = Y - STEP[0] * (n + 1), v = b + .2 + STEP[1] * n, [x, z] = of(w.at, 0, v); if (y < heightAt(x, z) - .12) break; P.push({ x, y, z, ry: r, sx: wide / 2.1 }); } if (P.length) out.push(...L.pack!.stamp(STEP_MESH[w.land], g.world.mats.prop, P, { far: 130, cast: false }));
      const end = b + .05 + STEP[1] * n, drop = STEP[0] * n; col.platform({ x: (X + ex) / 2, z: (Z + ez) / 2, r: Math.hypot(a, b) + end, h: (x, z, top) => { if (!L.up.has(w.id) || Y > top + drop) return null; const dx = x - X, dz = z - Z, u = dx * Math.cos(r) - dz * Math.sin(r), v = dx * Math.sin(r) + dz * Math.cos(r); let q: number | null = null; if (round ? Math.hypot(u, v) < a : Math.abs(u) < a && Math.abs(v) < b) q = Y; else if (Math.abs(u) < wide && v >= 0 && v < end && v > b - 1) q = Y - drop * clamp((v - b) / Math.max(.1, end - b)); return q !== null && q <= top ? q : null; } });
      C.push(round ? col.circle(X, Z, a - .5, Y - 6, Y - .62) : col.box(X, Z, a - .25, b - .25, r, Y - 6, Y - .62));
    }
    L.up.set(w.id, out);
  }
  /** What the map shows of all this. */
  houses(): LiveHouse[] { if (!this.open) return []; return RISE_IDS.flatMap(id => [...LOTS_OF[id].slice(0, houses(this.step(id), id)).map(([x, z, ry]) => ({ x, z, ry, w: 3.4, d: 3.4, c: ROOF[id] })), ...worksIn(id).filter(w => this.s.lands[id].built.includes(w.id) || this.s.lands[id].work?.id === w.id).map(w => ({ x: w.at[0], z: w.at[1], ry: w.at[2], w: w.floor?.[0] ?? 5, d: w.floor?.[1] ?? w.floor?.[0] ?? 5, c: ROOF[id], round: w.floor?.length !== 2, site: this.s.lands[id].work?.id === w.id ? this.s.lands[id].work!.left : undefined }))]); }
  // ---------------------------------------------------------------- the founder's word
  private list(g: Give) { return Object.entries(g).filter(([, n]) => n > 0).map(([k, n]) => t(LOOK[k], { n })).join(', '); }
  private get store() { return { c: this.f.crews.s, stone: this.f.settle.s.mine.ore[0] }; }
  private line(id: RiseId) { const l = this.s.lands[id], w = nextWork(this.s, id); if (l.work) return t('rise.build', { name: t('rise.name.' + l.work.id), n: Math.max(1, Math.ceil(l.work.left)) }); if (!w) return t('rise.done'); const miss = short(this.store, w.id); return Object.keys(miss).length ? t('rise.short', { name: t('rise.name.' + w.id), list: this.list(miss) }) : t('rise.can', { name: t('rise.name.' + w.id) }); }
  private far(id: RiseId) { const g = growth(this.s, id, this.carts()[id]), s = stepOf(g), n = houses(s, id), of1 = LOTS_OF[id].length; return n >= of1 ? t('rise.full', { n }) : t('rise.next', { n, of: of1, k: Math.floor(part(g) * 100) }); }
  /** One card for every land, for the page of supervision. */
  cards(): CrewCard[] { if (!this.open) return []; return RISE_IDS.map(id => { const l = this.s.lands[id], w = nextWork(this.s, id), can = !l.work && !!w && !Object.keys(short(this.store, w.id)).length, step = this.step(id), sum: Give = {}, add = (g: Give, n = 1) => { for (const [k, v] of Object.entries(g) as [keyof Give, number][]) if (n) sum[k] = (sum[k] ?? 0) + v * n; }; add(TOWN[id], step); for (const b of l.built) add(workOf(b).gain); return { id, icon: { verdania: 'leaf', solmara: 'fire', frostveil: 'gem', nympha: 'water' }[id], name: `${t(`regions.${id}.town`)}, ${t(`regions.${id}.name`)}`, mood: can ? 'wait' as const : 'work' as const, tag: t(l.work ? 'rise.works' : can ? 'rise.can2' : step === 4 ? 'rise.city' : 'rise.grows'), n: 0, line: `${t(`rise.step.${step}`)}. ${this.line(id)}`, part: step === 4 ? 1 : part(growth(this.s, id, this.carts()[id])), who: '', place: this.far(id), gives: this.list(sum), last: '' }; }); }
  /** One land: what may be built, and the way there. */
  async menu(id: RiseId): Promise<void> {
    if (!this.open) return; const g = this.g, l = this.s.lands[id], L: Row[] = worksIn(id).map((w, i) => { const done = l.built.includes(w.id), miss = short(this.store, w.id), poor = Object.keys(miss).length > 0; return { id: w.id, icon: w.icon, head: i ? undefined : t('rise.head'), name: t('rise.name.' + w.id), desc: done ? t('rise.gives', { list: this.list(w.gain) }) : `${t('rise.do.' + w.id)}. ${t('rise.cost', { list: this.list(w.cost) })}. ${t('rise.gives', { list: this.list(w.gain) })}`, tag: done ? t('rise.stands') : l.work?.id === w.id ? t('rise.works') : poor ? t('crew.needStuff', { list: this.list(miss) }) : t('rise.hours', { n: w.hours }), off: done || !!l.work || poor, on: !done && !l.work && !poor, wide: true }; });
    L.push({ id: 'go', icon: 'map', name: t('rise.goto'), desc: t('rise.go') }); const k = await g.ui.choose(`${t(`regions.${id}.town`)}, ${t(`rise.step.${this.step(id)}`)}`, `${this.far(id)}. ${t('rise.sub')}`, L, t('crew.back')); if (!k) return; if (k === 'go') { this.f.crews.c.track = 'land:' + id; g.ui.toast(t('watch.go', { name: t(`regions.${id}.town`) })); g.adv.guide(); return; }
    const left = start(this.s, this.store, k); if (left === null) return; this.f.settle.s.mine.ore[0] = left; this.show(id, true); g.audio.play('chime'); g.ui.toast(t('rise.name.' + k), t('rise.begun', { land: t(`regions.${id}.name`) })); void g.saveTo('auto', true);
  }
  offers(p: Vector3, add: Add) {
    if (!this.open) return; for (const id of RISE_IDS) { const d = this.near(id); if (d > 140) continue; if (d < 6) add(3.4, t('rise.open', { name: t(`regions.${id}.town`) }), () => void this.menu(id)); for (const b of this.s.lands[id].built) { const w = workOf(b), [x, z] = of(w.at, w.use[0], w.use[1]); if (Math.hypot(p.x - x, p.z - z) < 2.4 && Math.abs(p.y - (w.floor ? this.base(w) : heightAt(x, z))) < 1.4) add(.6, t('rise.use.' + w.use[2]), () => void this.use(w)); } }
  }
  private async use(w: GreatWork) {
    const g = this.g, s = this.f.crews.s, k = w.use[2]; if (k === 'rest') { await g.rest(); return; } if (k === 'bathe') { await g.ui.fade(async () => { g.caster.energy = 100; }); this.f.hearts(g.player.pos.add(V3(0, 1.3, 0)), 10, [1.4, 1.9, 2.2]); g.ui.toast(t('rise.name.' + w.id), t('rise.bathed')); return; }
    if (k === 'eat') { const key = 'rise:' + w.id; if (this.f.s.met[key] === this.f.s.day) { g.ui.toast(t('rise.later')); return; } this.f.s.met[key] = this.f.s.day; g.adv.reach(1); g.audio.play('gift'); g.caster.energy = 100; g.adv.j.s.nectar++; g.ui.toast(t('rise.ate'), t('watch.nectar', { n: 1 })); void g.saveTo('auto', true); return; }
    const G3 = (['wood', 'food', 'cloth'] as Stock[]), q = await g.ui.choose(t('rise.sellTitle'), '', G3.map(x => ({ id: x, icon: { wood: 'home', food: 'leaf', cloth: 'robe' }[x], name: t(LOOK[x], { n: Math.floor(s.stock[x]) }), desc: s.stock[x] < SELL ? t('rise.few') : t('rise.sellSub', { n: PRICE[x] }), off: s.stock[x] < SELL })), t('crew.back')) as Stock | null; if (!q || s.stock[q] < SELL) return; s.stock[q] -= SELL; this.f.pay(PRICE[q]); g.audio.play('chime'); g.ui.toast(t('rise.sold')); void g.saveTo('auto', true);
  }
  // ---------------------------------------------------------------- frame
  update(eye: Vector3, sky: boolean) {
    const dt = Math.min(.1, Math.max(0, G.time - this.last)); this.last = G.time; if (this.going.length) { for (const q of this.going) { q.t += dt; const k = 1 - Math.pow(1 - clamp(q.t / 3), 3); q.m.position.y = q.y - q.h * (1 - k); if (q.t >= 3) { q.m.position.y = q.y; q.m.freezeWorldMatrix(); } } this.going = this.going.filter(q => q.t < 3); }
    if (!this.open || sky) { if (this.folk.length) this.people([]); return; } if ((this.wait -= 1) < 0) { this.wait = 40; for (const id of RISE_IDS) { const L = this.lands[id]; if (this.near(id) < SEE && !L.pack && !L.loading) { const l = this.s.lands[id]; if (!l.built.length && !l.work && !this.step(id)) continue; L.loading = true; void loadModel(this.g.stage, `rise_${id}.glb`, null).then(m => { L.pack = new Pack(this.g.stage, m); this.show(id, false); }).catch(() => { L.loading = false; }); } } this.staff(); }
    this.folk.forEach((q, i) => this.f.crews.perform(q.key, q.act, q.tool, i + 20)); const n = G.night, w = this.g.world; for (const id of RISE_IDS) if (this.near(id) < 150) for (const b of this.s.lands[id].built) { const q = workOf(b), d = Math.hypot(eye.x - q.at[0], eye.z - q.at[1]); if (d > 48) continue; const Y = this.base(q); if (n > .15) for (const [u, v] of [[-3, (q.floor?.[1] ?? 7) - 2], [3, (q.floor?.[1] ?? 7) - 2], [0, -2]]) { const [x, z] = of(q.at, u, v); w.ambient.lights.push({ p: V3(x, Y + 2.6, z), r: 10, c: GLOW[id].map(c => c * n) }); }
      if (b === 'baths' && Math.random() < dt * 5) { const a = Math.random() * 6.28, k = Math.random(), [x, z] = of(q.at, Math.cos(a) * 3.6 * k, 2.6 + Math.sin(a) * 2.1 * k); w.fx.emit({ p: V3(x, Y + .4, z), v: V3(.1, .45, .05), life: 3.6, s0: .7, s1: 2.2, c: [.95, 1, 1.05], a: .12, spr: Spr.Puff }); } }
  }
  /** Who is seen at work: by the great works, and at the doors of the new houses. */
  private staff() {
    const p = this.g.player.pos, day = G.hour > 7.5 && G.hour < 19, L: { key: string; at: [number, number, number]; act: string; tool?: string; d: number }[] = []; if (day) for (const id of RISE_IDS) { if (this.near(id) > 170 || !this.lands[id].pack) continue; const add = (key: string, x: number, z: number, r: number, act: string, tool?: string) => { const d = Math.hypot(x - p.x, z - p.z); if (d < FOLK) L.push({ key, at: [x, z, r], act, tool, d }); }, l = this.s.lands[id]; for (const b of l.built) workOf(b).jobs.forEach(([u, v, r, act, tool], i) => { const w = workOf(b), [x, z] = of(w.at, u, v); add(`~r:${b}${i}`, x, z, w.at[2] + r, act, tool); });
      if (l.work) { const w = workOf(l.work.id); for (const i of [0, 1]) { const [x, z] = of(w.at, i ? 3.4 : -3.4, 3.3); add(`~r:s${i}`, x, z, w.at[2] + Math.PI, 'hammer', 'hammer'); } } LOTS_OF[id].slice(0, houses(this.step(id), id)).forEach((h, i) => { if (i % 2) return; const [x, z] = of(h, 1.5, id === 'nympha' ? 7 : 5.2); add(`~r:${id[0]}${i}`, x, z, h[2] + .4, ['sweep', 'talk', 'sew', 'pour'][(i / 2 + id.length) % 4], ['t_broom', undefined, undefined, 't_can'][(i / 2 + id.length) % 4]); }); }
    this.people(L.sort((a, b) => a.d - b.d).slice(0, 6));
  }
  private people(L: { key: string; at: [number, number, number]; act: string; tool?: string }[]) { const F = this.f.settle.folk; for (const q of this.folk) if (!L.some(o => o.key === q.key)) { this.f.crews.perform(q.key, '', undefined, 0); F.free(q.key); } this.folk = L.filter((q, i) => F.who(q.key, this.f.crews.staff(q.key, i, i % 2 === 1), q.at[0], q.at[1], q.at[2], true)); }
}
