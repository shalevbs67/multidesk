import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Quaternion, type Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Crews } from './index';
import type { Add } from '../town/settlement';
import { type Deck, type Project, PROJECTS, project, type Spot } from '../data/crews';
import { loadModel } from '../core/assets';
import { Pack } from '../world/instances';
import { heightAt, type P2 } from '../world/layout';
import { waterLevel } from '../characters/player';
import type { Box } from '../world/collision';
import { later } from '../world/vegetation';
import { G } from '../rendering/globals';
import { Spr } from '../rendering/fx';
import { V3 } from '../core/math';
import { t } from '../localization/he';
interface Put { x: number; y: number; z: number; ry?: number; rx?: number; s?: number }
/** From the fountain court down to the water, and from the terrace to the road that crosses the plain. */
const DOWN: P2[] = [[24.2, -117], [19.5, -117.3], [13.4, -119]], ROAD: P2[] = [[33.4, -93.2], [40, -91.4], [54, -93.4], [72, -96.6], [88, -99], [98.6, -100.4]], SHORE: P2[] = [[23, -114.6], [18, -107], [12, -100.5], [8, -97.6]], BACK: P2[] = [[55.2, -106], [59, -109.6], [60, -114]];
/** The grand hotel by the lake with its garden, bathing deck, pool and shore restaurant: what lies between the buildings, where one may walk, and what the reception offers. */
export class Resort {
  pack!: Pack; private m: Mesh[] = []; private made = false;
  constructor(private c: Crews) {}
  private get g() { return this.c.g; } private has(id: string) { return this.c.s.built[id]; }
  /** Trees that would stand inside the walls are left out from the start. */
  static reserve() { for (const p of PROJECTS) if (p.clear && p.fixed) { const [x, z, r] = p.fixed, s = Math.sin(r), c = Math.cos(r); for (const [u, v, q] of p.clear) later.push({ x: x + u * c + v * s, z: z - u * s + v * c, r: q }); } for (const L of [DOWN, ROAD, SHORE, BACK]) for (const q of walk(L, 3)) later.push({ x: q.x, z: q.z, r: 1.9 }); }
  async load() { this.pack = new Pack(this.g.stage, await loadModel(this.g.stage, 'estate.glb', null)); }
  /** Stone under a floor: nobody walks through it from the side. */
  bases(p: Project, at: Spot): Box[] { return p.decks!.filter(d => d[5] === undefined).map(([a, b, u, v, y]) => { const [x, z] = this.c.of(at, (a + b) / 2, (u + v) / 2); return this.g.world.col.box(x, z, (b - a) / 2 - .25, (v - u) / 2 - .25, at[2], p.base! + y - 7, p.base! + y - .62); }); }
  private floors() {
    if (this.made) return; this.made = true; for (const p of PROJECTS) if (p.decks) { const [X, Z, r] = p.fixed!, s = Math.sin(r), c = Math.cos(r), D = p.decks as Deck[]; this.g.world.col.platform({ x: X, z: Z, r: Math.max(...D.flatMap(d => [Math.hypot(d[0], d[2]), Math.hypot(d[1], d[3]), Math.hypot(d[0], d[3]), Math.hypot(d[1], d[2])])), h: (x, z, top) => { if (!this.has(p.id)) return null; const u = (x - X) * c - (z - Z) * s, v = (x - X) * s + (z - Z) * c; let h: number | null = null; for (const [a, b, d, e, y, y1, ax] of D) if (u > a && u < b && v > d && v < e) { const q = p.base! + (y1 === undefined ? y : y + (y1 - y) * (ax === 'u' ? (u - a) / (b - a) : (v - d) / (e - d))); if (q <= top && (h === null || q > h)) h = q; } return h; } }); }
  }
  chair(at: Spot) { const pos = V3(at[0], this.g.world.col.ground(at[0], at[1], 60, 0), at[1]), q = { pos, yaw: at[2], rot: Quaternion.RotationYawPitchRoll(at[2], 0, 0), speed: 0, chair: true }; return () => q; }
  /** Paths, steps, cypresses and beds, laid once the houses stand. */
  sync() {
    this.floors(); for (const m of this.m) this.c.f.life.drop(m); this.m = []; const mat = this.g.world.mats, put = (n: string, L: Put[], far: number, cast = false, m = mat.prop) => { if (L.length) this.m.push(...this.pack.stamp(n, m, L, { far, cast, cell: 60 })); };
    const pave = (L: P2[]) => walk(L, 1.72).filter(q => { const y = heightAt(q.x, q.z); return waterLevel(q.x, q.z) < y - .1 && !this.g.world.col.resolve({ x: q.x, y: y + .2, z: q.z }, .3, 1.4); }).map(q => { const s = Math.sin(q.ry), c = Math.cos(q.ry); return { x: q.x, y: heightAt(q.x, q.z) + .03, z: q.z, ry: q.ry, rx: -Math.atan2(heightAt(q.x + s * .8, q.z + c * .8) - heightAt(q.x - s * .8, q.z - c * .8), 1.6) }; });
    if (this.has('hotel')) {
      put('e_step', walk(DOWN, .54).map(q => ({ x: q.x, y: heightAt(q.x, q.z) + .06, z: q.z, ry: q.ry })), 120); put('e_pave', pave(ROAD), 110); const side = (d: number, off: number, from = 0) => walk(DOWN, d, from).flatMap(q => [-1, 1].map(s => { const x = q.x + Math.cos(q.ry) * off * s, z = q.z - Math.sin(q.ry) * off * s; return { x, y: heightAt(x, z) - .04, z, ry: q.ry, s: 1 }; })).filter(q => heightAt(q.x, q.z) > waterLevel(q.x, q.z) + .3);
      put('e_cypress', [...side(3.1, 2.75, .6), ...walk(ROAD, 9, 5).flatMap(q => [-1, 1].map(s => { const x = q.x + Math.cos(q.ry) * 2.7 * s, z = q.z - Math.sin(q.ry) * 2.7 * s; return { x, y: heightAt(x, z) - .05, z, ry: q.x, s: .85 }; }))].map((q, i) => ({ ...q, s: q.s * (.92 + .16 * ((i * 7) % 5) / 5) })), 260, true, mat.wave); put('e_bed', side(3.1, 2.5, 2.1), 90);
    }
    if (this.has('bistro')) put('e_pave', pave(this.has('hotel') ? SHORE : SHORE.slice(2)), 110); if (this.has('pool')) put('e_pave', pave(BACK), 90);
  }
  offers(p: Vector3, add: Add) {
    const near = (id: string, u: number, v: number, r: number) => { const at = this.has(id); if (!at) return false; const [x, z] = this.c.of(at, u, v); return Math.hypot(p.x - x, p.z - z) < r && Math.abs(p.y - project(id).base!) < 1.2; };
    if (near('hotel', 0, 9.4, 2.6)) add(.6, t('resort.open'), () => void this.desk()); if (near('bistro', -1.1, 3.6, 2.6)) add(.6, t('resort.eat'), () => void this.eat()); if (near('lido', 0, 15, 1.6)) add(1, t('resort.lie'), () => void this.g.rest());
  }
  /** The reception: a room for the night, how the house is doing, and what it could still have. */
  private async desk() {
    const g = this.g, s = this.c.s, last = s.made?.hotel, more = ['lido', 'pool', 'bistro'].filter(id => !this.has(id)), id = await g.ui.choose(t('crew.project.hotel'), last ? t('resort.paid', { n: last.g.shards ?? 0 }) : t('resort.fresh'), [{ id: 'sleep', icon: 'home', name: t('resort.suite'), desc: t(G.night > .5 ? 'resort.tillDay' : 'resort.tillNight'), on: true }, { id: 'team', icon: 'robe', name: t('crew.team.hotel'), desc: t(`crew.way.hotel.${['quiet', 'table', 'craft'][this.c.wayOf('hotel')]}`) }, ...more.map(x => ({ id: x, icon: 'act', name: t('watch.build', { name: t('crew.project.' + x) }), desc: `${t('crew.projectDo.' + x)}. ${this.c.cost(x)}`, off: !!s.work }))], t('crew.back'));
    if (id === 'sleep') await g.rest(); else if (id === 'team') await this.c.team('hotel'); else if (id) this.c.begin(id);
  }
  private async eat() { const g = this.g, L = ['fish', 'bread', 'fruit'], id = await g.ui.choose(t('crew.project.bistro'), t('resort.menu'), L.map((x, i) => ({ id: x, icon: ['fish', 'home', 'leaf'][i], name: t(`resort.dish.${x}`), desc: t(`resort.dishDo.${x}`), tag: t('items.cost', { n: 4 }) })), t('crew.back')); if (!id || !this.c.f.spend(4)) return; g.audio.play('gift'); g.adv.reach(1); g.caster.energy = 100; if (id === 'bread') this.c.s.stock.food = this.c.s.stock.food + 1; if (id === 'fruit') g.adv.j.s.nectar++; g.ui.toast(t(`resort.dish.${id}`), t('resort.enjoy')); void g.saveTo('auto', true); }
  /** Warm light on the terrace and along the garden way after dark. */
  update(eye: Vector3) {
    const n = G.night; if (n < .15) return; const L = this.g.world.ambient.lights, fx = this.g.world.fx, glow = (id: string, P: [number, number, number][]) => { const at = this.has(id); if (!at || Math.hypot(eye.x - at[0], eye.z - at[1]) > 75) return; for (const [u, h, v] of P) { const [x, z] = this.c.of(at, u, v), y = project(id).base! + h; L.push({ p: V3(x, y, z), r: 9, c: [1.5 * n, .9 * n, .4 * n] }); fx.sprite(x, y, z, .9, [1.8, 1, .4], .3 * n, Spr.Puff, 1); } };
    glow('hotel', [[-8.6, 2.72, 19.2], [8.6, 2.72, 19.2], [-2.9, 2.7, 9.9], [2.9, 2.7, 9.9]]); glow('bistro', [[-3, 2.4, 8], [3, 2.4, 8]]); glow('pool', [[0, .7, 0]]); glow('lido', [[-6.6, 2.5, 8]]);
  }
}
/** Points along a line at even steps, each with its heading. */
function walk(L: P2[], step: number, from = step / 2) { const o: { x: number; z: number; ry: number }[] = []; let left = from; for (let i = 0; i < L.length - 1; i++) { const [a, b] = L[i], [c, d] = L[i + 1], l = Math.hypot(c - a, d - b); while (left < l) { o.push({ x: a + (c - a) * left / l, z: b + (d - b) * left / l, ry: Math.atan2(c - a, d - b) }); left += step; } left -= l; } return o; }
