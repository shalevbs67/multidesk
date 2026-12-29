import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from '../frontier';
import { Pack } from '../world/instances';
import { loadModel } from '../core/assets';
import { DOOR, MATTERS, PADDOCK, YARD } from '../data/more';
import { heightAt } from '../world/layout';
import { later } from '../world/vegetation';
import type { Add, Task } from '../town/settlement';
import { V3 } from '../core/math';
import { Track } from './track';
import { Carts } from './carts';
import { Matters } from './matters';
import { WorldTable } from './table';
/** What the founder runs in person: the race track, the carts to Verdania, decisions on the spot and the living table at home. */
export class Works {
  pack!: Pack; on = false; track = new Track(this); carts = new Carts(this); matters = new Matters(this); table = new WorldTable(this);
  constructor(public f: Frontier) {}
  static reserve() { const S = (x: number, z: number, r: number, on = false) => later.push({ x, z, r, on }); S(PADDOCK.shed.x + 1, PADDOCK.shed.z, 4.6, true); for (const [x, z] of PADDOCK.stands) S(x, z - 1.2, 5, true); S(YARD.x, YARD.z, 3.6, true); for (const m of MATTERS) for (const w of m.ways.slice(0, 1)) S(w.x, w.z, 1.8); }
  async loadPack() { const st = this.f.g.stage; this.pack = new Pack(st, await loadModel(st, 'more.glb', null)); }
  load() { const w = this.f.g.world; this.put('hitchpost', DOOR.x, DOOR.z, DOOR.ry, { far: 110 }); const y = heightAt(DOOR.x, DOOR.z); w.col.box(DOOR.x, DOOR.z, 1.2, .12, DOOR.ry, y - 1, y + 1.1); this.track.build(); this.carts.build(); this.on = true; }
  put(name: string, x: number, z: number, ry = 0, o: { y?: number; s?: number; far?: number; live?: boolean; wave?: boolean } = {}) { return this.f.life.put(name, x, z, ry, { pack: this.pack, ...o }); }
  sync() { if (!this.on) return; this.track.stop(); this.matters.sync(); this.carts.sync(); this.table.wait = null; }
  get open() { return this.on && this.f.past(); }
  offers(p: Vector3, add: Add) { if (!this.open) return; this.track.offers(p, add); this.carts.offers(p, add); this.matters.offers(p, add); }
  tasks(): Task[] { return this.open ? [this.matters.task(), this.carts.task()].filter((x): x is Task => !!x) : []; }
  marks() { return this.open ? [{ x: PADDOCK.shed.x, z: PADDOCK.shed.z, k: 'medal' }, ...this.carts.marks(), ...this.matters.marks()] : []; }
  /** Where the arrow points during a run. */
  get aim() { const a = this.track.aim; return a ? V3(a.x, a.y, a.z) : null; }
  pass(h: number) { if (this.on) this.carts.pass(h); }
  update(dt: number, eye: Vector3, sky: boolean) { if (!this.on) return; this.track.update(dt, eye, sky); this.carts.update(dt, eye, sky); this.matters.update(dt, sky); this.table.update(dt); }
}
