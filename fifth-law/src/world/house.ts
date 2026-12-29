import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { World } from './world';
import type { Pack } from './instances';
import type { Stage } from '../rendering/stage';
import { V3 } from '../core/math';
import { G } from '../rendering/globals';
import { Spr } from '../rendering/fx';
/** The founder's room. It hangs far from the island, so nothing outside is drawn or loaded while the player is in it. */
export const HOUSE = { x: 0, y: 400, z: -1200, hx: 11, hz: 9, /** gallery floor */ up: 3.5 };
/** The small room: inside the folding house, and inside the homes of the neighbours. Door at +z, hearth at +x, bed in the back corner. */
export const DEN = { x: 0, y: 400, z: -1280, hx: 5.5, hz: 4.5 };
/** Where every treasure stands: x, z, facing and height. Chosen so nothing blocks the way between door, bed and table. */
const SPOTS: Record<string, [number, number, number, number?]> = { dc_rug: [4.6, 3.2, 0], dc_globe: [-6.1, -6.7, .4], dc_lamp: [-5.6, -2.5, 0], dc_plants: [-10, 5.4, 1.2], dc_scope: [5.4, -7.3, 2.9, 3.5], dc_statue: [5.4, 7.2, 2.6], dc_trophy: [-10.2, -3.4, 1.57], dc_aquarium: [7.1, .2, -1.57], dc_throne: [5, -7.3, 0], dc_crystal: [-4.4, 7.6, 2.9], dc_bower: [2.6, -7.4, .3], dc_books: [-7.2, 7.9, 3.14], dc_clock: [7.9, 7.9, 3.14], dc_mirror: [10.3, 6.6, -1.57], dc_tea: [-2.5, 3.4, .3], dc_stove: [-1.2, -7.6, 0, 3.5], dc_easel: [1.5, -6.4, .4, 3.5], dc_screen: [-3.6, -7.6, .1, 3.5], dc_model: [8.4, -7.4, -.4, 3.5] };
export class House {
  private room: Mesh; private things = new Map<string, Mesh>(); inside = false; /** the small room, not the hall */ small = false; private den: Mesh; private blocks = new Map<string, { y0: number; y1: number }>();
  readonly door = V3(HOUSE.x, HOUSE.y, HOUSE.z + 7.9); readonly bed = V3(HOUSE.x - 6.8, HOUSE.y + HOUSE.up, HOUSE.z - 6.4); readonly desk = V3(HOUSE.x - 7.6, HOUSE.y, HOUSE.z - 5.2);
  constructor(private w: World, hall: Pack, private extras: Pack, realm: Pack) {
    { const { x, y, z, hx, hz } = DEN, c = w.col, m = this.den = realm.clone('room', w.mats.prop), b = (bx: number, bz: number, ax: number, az: number, h = 1.2) => c.box(x + bx, z + bz, ax, az, 0, y - 1, y + h); m.position.set(x, y, z); m.alwaysSelectAsActiveMesh = true; m.setEnabled(false); c.platform({ x, z, r: 9, h: (a, q) => Math.abs(a - x) < hx + 1 && Math.abs(q - z) < hz + 1 ? y : null }); for (const s of [-1, 1]) { c.box(x + s * (hx + .5), z, .5, hz + 1, 0, y - 5, y + 9); c.box(x, z + s * (hz + .5), hx + 1, .5, 0, y - 5, y + 9); } b(-4.2, -3.05, 1.15, .95, .75); b(0, -4.2, 1.5, .35, 2.4); b(5.1, -1, .55, 1.1, 3); c.circle(x - 3.4, z + 1.7, .85, y - 1, y + .8); }
    const { x, y, z, hx, hz, up } = HOUSE, c = w.col, m = this.room = hall.clone('hall', w.mats.prop); m.position.set(x, y, z); m.alwaysSelectAsActiveMesh = true; m.setEnabled(false); c.platform({ x, z, r: 15, h: (a, b, top) => { const u = a - x, v = b - z; if (Math.abs(u) > hx + 1 || Math.abs(v) > hz + 1) return null; const st = u > 8.05 && v < 4.6 ? up * Math.min(1, (4.6 - v) / 9.6) : v < -5 ? up : 0; return st && y + st <= top ? y + st : y; } });
    for (const s of [-1, 1]) { c.box(x + s * (hx + .5), z, .5, hz + 1, 0, y - 5, y + 14); c.box(x, z + s * (hz + .5), hx + 1, .5, 0, y - 5, y + 14); } const b = (bx: number, bz: number, ax: number, az: number, h = 1.2, from = -1) => c.box(x + bx, z + bz, ax, az, 0, y + from, y + h);
    // gallery slab, its railing, and the stair with its rail
    b(0, -7.05, 11, 2, 3.22, 3.1); b(-1.4, -5, 9.45, .1, 4.5, 3.3); b(8.05, -.7, .1, 4.2, 4.4); b(9.5, -4.85, 1.45, .1, 2.9); for (const p of [-10.6, -6.2, -2.1, 2.1, 6.2]) c.circle(x + p, z - 5, .2, y - 1, y + 3.4);
    // hearth, armchairs, desk, shelves above and below, bed
    b(-10.6, 1, .6, 1.5, 6); c.circle(x - 7.4, z - 1.1, .62, y - 1, y + 1.2); c.circle(x - 7.4, z + 3.1, .62, y - 1, y + 1.2); b(-8.6, -6.4, 1.0, .5, .95); b(-2.2, -8.7, 4.4, .35, 3); b(4.1, -8.7, 1.6, .35, 6.3, 3.4); b(-8.4, -7.2, 1.0, 1.25, 4.3, 3.4);
  }
  show(on: boolean, decor: string[], small = false) { this.inside = on; this.small = on && small; this.room.setEnabled(on && !small); this.den.setEnabled(on && small); this.arrange(decor); }
  /** decorations that arrive with a later pack */ more: Pack | null = null; /** furniture from the merchant */ goods: Pack | null = null;
  arrange(decor: string[]) { const { x, y, z } = HOUSE; for (const id of Object.keys(SPOTS)) { const want = this.inside && !this.small && decor.includes(id); let m = this.things.get(id); const P = this.extras.proto.has(id) ? this.extras : this.goods?.proto.has(id) ? this.goods : this.more; if (want && !m && P && !P.proto.has(id)) continue; if (want && !m && P) { m = P.clone(id, this.w.mats.prop); const [a, b, r, h = 0] = SPOTS[id]; m.position.set(x + a, y + h + .01, z + b); m.rotation.y = r; m.alwaysSelectAsActiveMesh = true; this.w.stage.cast(m); this.things.set(id, m); if (id !== 'dc_rug') this.blocks.set(id, this.w.col.circle(x + a, z + b, id === 'dc_aquarium' || id === 'dc_throne' ? .7 : .5, y + h - .1, y + h + 1.5)); } m?.setEnabled(want); const k = this.blocks.get(id); if (k) { const h = SPOTS[id][3] ?? 0; k.y0 = want ? y + h - .1 : -999; k.y1 = want ? y + h + 1.5 : -998; } } }
  at(p: Vector3, q: Vector3, r: number) { return this.inside && !this.small && Math.abs(p.y - q.y) < 1.7 && Math.hypot(p.x - q.x, p.z - q.z) < r; }
  /** Under the gallery there is less room to jump. */
  roof(p: Vector3) { if (this.small) return DEN.y + 1.35 + 1.9 * Math.max(0, 1 - Math.abs(p.z - DEN.z) / DEN.hz); return HOUSE.y + (p.z < HOUSE.z - 4.9 && p.y < HOUSE.y + 3.2 ? 1.35 : 6.2); }
  /** Fire and lamps of the small room. */
  private cosy() { const { x, y, z } = DEN, t = G.time, L = this.w.ambient.lights, fl = 1 + .08 * Math.sin(t * 11) + .05 * Math.sin(t * 17.3), f = this.w.fx; L.push({ p: V3(x + 4.3, y + .8, z - 1), r: 7.5, c: [1.7 * fl, .72 * fl, .22 * fl] }, { p: V3(x, y + 2.7, z + .2), r: 8, c: [.95, .72, .42] }, { p: V3(x - 3.6, y + 2, z - 1.5), r: 6, c: [.5, .42, .34] }); f.sprite(x + 4.9, y + .55, z - 1, .85 * fl, [2.2, .75, .12], .75, Spr.Ember, 1, t * 1.3); f.sprite(x + 4.8, y + .5, z - 1, 1.7, [1.1, .4, .08], .4, Spr.Puff, 1); if (Math.random() < .12) f.emit({ p: V3(x + 4.85, y + .5, z - 1 + (Math.random() - .5) * .6), v: V3(-.1, .8 + Math.random(), 0), life: .8, s0: .05, s1: .01, c: [3, 1.3, .3], add: 1, spr: Spr.Spark, turb: 2 }); }
  update(_stage: Stage) {
    if (this.small) { this.cosy(); return; } if (!this.inside) return; const { x, y, z } = HOUSE, t = G.time, L = this.w.ambient.lights, fl = 1 + .08 * Math.sin(t * 11) + .05 * Math.sin(t * 17.3), f = this.w.fx, on = (id: string) => this.things.get(id)?.isEnabled();
    L.push({ p: V3(x - 9.4, y + 1, z + 1), r: 9.5, c: [1.9 * fl, .8 * fl, .25 * fl] }, { p: V3(x - 5, y + 5, z + .6), r: 11, c: [1.05, .8, .48] }, { p: V3(x + 3, y + 5, z + .6), r: 11, c: [1.05, .8, .48] }, { p: V3(x - 7.6, y + 2, z - 6), r: 5.5, c: [.6, .48, .34] }, { p: V3(x - 6, y + 5.4, z - 6.6), r: 6.5, c: [.62, .5, .38] }); if (on('dc_crystal')) L.push({ p: V3(x - 4.4, y + 1, z + 7.2), r: 5, c: [.4, .9, 1.5] }); if (on('dc_lamp')) L.push({ p: V3(x - 5.5, y + 1.6, z - 2.3), r: 5, c: [1.3, .95, .4] });
    f.sprite(x - 10.2, y + .6, z + 1, 1.05 * fl, [2.2, .75, .12], .75, Spr.Ember, 1, t * 1.3); f.sprite(x - 10.1, y + .55, z + 1, 2, [1.1, .4, .08], .4, Spr.Puff, 1); if (Math.random() < .14) f.emit({ p: V3(x - 10.1, y + .5, z + 1 + (Math.random() - .5) * .8), v: V3(.1, .8 + Math.random(), 0), life: .8, s0: .05, s1: .01, c: [3, 1.3, .3], add: 1, spr: Spr.Spark, turb: 2 });
  }
}
