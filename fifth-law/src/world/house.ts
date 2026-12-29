import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { World } from './world';
import type { Pack } from './instances';
import type { Stage } from '../rendering/stage';
import { V3 } from '../core/math';
import { G } from '../rendering/globals';
import { Spr } from '../rendering/fx';
/** The founder's room. It hangs far from the island, so nothing outside is drawn or loaded while the player is in it. */
export const HOUSE = { x: 0, y: 400, z: -1200, hx: 5.5, hz: 4.5 };
/** Where every treasure stands: x, z, facing and height. Chosen so nothing blocks the way between door, bed and table. */
const SPOTS: Record<string, [number, number, number, number?]> = { dc_rug: [0.4, .3, 0], dc_globe: [-1.7, -3.6, .4], dc_lamp: [-2.5, -3.7, 0], dc_plants: [4.5, 3.4, -2.2], dc_scope: [2.6, -3.3, 2.7], dc_statue: [-4.5, 3.6, 2.3], dc_trophy: [4.8, 1.6, -1.57], dc_aquarium: [-5.0, -.6, 1.57], dc_throne: [2.9, -1.6, -.5], dc_crystal: [4.6, -3.6, .6], dc_bower: [-3.4, -2.4, .7] };
export class House {
  private room: Mesh; private things = new Map<string, Mesh>(); inside = false; private blocks = new Map<string, { y0: number; y1: number }>();
  readonly door = V3(HOUSE.x, HOUSE.y, HOUSE.z + 3.5); readonly bed = V3(HOUSE.x - 3.0, HOUSE.y, HOUSE.z - 2.6); readonly desk = V3(HOUSE.x - 2.6, HOUSE.y, HOUSE.z + 1.9);
  constructor(private w: World, realm: Pack, private extras: Pack) {
    const { x, y, z, hx, hz } = HOUSE, c = w.col, m = this.room = realm.clone('room', w.mats.prop); m.position.set(x, y, z); m.alwaysSelectAsActiveMesh = true; m.setEnabled(false); c.platform({ x, z, r: 9, h: (a, b) => Math.abs(a - x) < hx + 1 && Math.abs(b - z) < hz + 1 ? y : null });
    for (const s of [-1, 1]) { c.box(x + s * (hx + .5), z, .5, hz + 1, 0, y - 5, y + 9); c.box(x, z + s * (hz + .5), hx + 1, .5, 0, y - 5, y + 9); } const b = (bx: number, bz: number, ax: number, az: number, h = 1.2) => c.box(x + bx, z + bz, ax, az, 0, y - 1, y + h); b(-4.2, -3.05, 1.15, .95, .75); b(0, -4.2, 1.5, .35, 2.4); b(5.1, -1, .55, 1.1, 3); c.circle(x - 3.4, z + 1.7, .85, y - 1, y + .8);
  }
  show(on: boolean, decor: string[]) { this.inside = on; this.room.setEnabled(on); this.arrange(decor); }
  /** decorations that arrive with a later pack */ more: Pack | null = null;
  arrange(decor: string[]) { const { x, y, z } = HOUSE; for (const id of Object.keys(SPOTS)) { const want = this.inside && decor.includes(id); let m = this.things.get(id); const P = this.extras.proto.has(id) ? this.extras : this.more; if (want && !m && P) { m = P.clone(id, this.w.mats.prop); const [a, b, r] = SPOTS[id]; m.position.set(x + a, y + .01, z + b); m.rotation.y = r; m.alwaysSelectAsActiveMesh = true; this.w.stage.cast(m); this.things.set(id, m); if (id !== 'dc_rug') this.blocks.set(id, this.w.col.circle(x + a, z + b, id === 'dc_aquarium' || id === 'dc_throne' ? .7 : .5, y - 1, y + 1.5)); } m?.setEnabled(want); const k = this.blocks.get(id); if (k) { k.y0 = want ? y - 1 : -999; k.y1 = want ? y + 1.5 : -998; } } }
  at(p: Vector3, q: Vector3, r: number) { return this.inside && Math.hypot(p.x - q.x, p.z - q.z) < r; }
  update(_stage: Stage) { if (!this.inside) return; const { x, y, z } = HOUSE, t = G.time, L = this.w.ambient.lights, fl = 1 + .08 * Math.sin(t * 11) + .05 * Math.sin(t * 17.3); L.push({ p: V3(x + 4.3, y + .8, z - 1), r: 7.5, c: [1.7 * fl, .72 * fl, .22 * fl] }, { p: V3(x, y + 2.7, z + .2), r: 8, c: [.95, .72, .42] }, { p: V3(x - 3.6, y + 2, z - 1.5), r: 6, c: [.5, .42, .34] }); const f = this.w.fx; f.sprite(x + 4.9, y + .55, z - 1, .85 * fl, [2.2, .75, .12], .75, Spr.Ember, 1, t * 1.3); f.sprite(x + 4.8, y + .5, z - 1, 1.7, [1.1, .4, .08], .4, Spr.Puff, 1); if (Math.random() < .12) f.emit({ p: V3(x + 4.85, y + .5, z - 1 + (Math.random() - .5) * .6), v: V3(-.1, .8 + Math.random(), 0), life: .8, s0: .05, s1: .01, c: [3, 1.3, .3], add: 1, spr: Spr.Spark, turb: 2 }); if (this.things.get('dc_crystal')?.isEnabled()) L.push({ p: V3(x + 4.4, y + 1, z - 3.4), r: 5, c: [.4, .9, 1.5] }); if (this.things.get('dc_lamp')?.isEnabled()) L.push({ p: V3(x - 2.4, y + 1.6, z - 3.4), r: 5, c: [1.3, .95, .4] }); }
}
