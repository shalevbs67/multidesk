import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from '../frontier';
import type { Pack } from '../world/instances';
import { BEDS, HORSE_RAIL, NESTS } from '../data/home';
import type { Wyrm } from '../data/content';
import { heightAt } from '../world/layout';
import { later } from '../world/vegetation';
import { V3 } from '../core/math';
/** The founder's yard: a straw bed for each dragon and a rail for the horses. Whoever is sent home comes here, and whoever is called sets out from here. */
export class HomeYard {
  private beds = new Map<Wyrm, { m: Mesh; at: readonly [number, number] }>(); private pack!: Pack;
  constructor(private f: Frontier) {}
  static reserve() { const S = (x: number, z: number, r: number) => later.push({ x, z, r, on: true }); for (const L of Object.values(BEDS)) S(L[0][0], L[0][1], 4.6); S(HORSE_RAIL.x, HORSE_RAIL.z - 1.2, 4); for (const [x, z] of NESTS) S(x, z, 1.5); }
  load(pack: Pack) { this.pack = pack; const R = HORSE_RAIL, y = heightAt(R.x, R.z); this.f.life.put('y_rail', R.x, R.z, R.ry, { pack, far: 130 }); this.f.g.world.col.box(R.x, R.z - .2, 2.5, .5, R.ry, y - 1, y + 1.2); }
  /** A bed for a dragon, made when it first belongs here. */
  bed(w: Wyrm) {
    const old = this.beds.get(w); if (old || !this.pack) return old?.at ?? BEDS[w][0]; const col = this.f.g.world.col, free = ([x, z]: readonly [number, number]) => { for (let i = 0; i < 9; i++) { const a = i * .785, r = i ? 2.6 : 0, u = x + Math.sin(a) * r, v = z + Math.cos(a) * r; if (col.resolve({ x: u, y: heightAt(u, v) + .4, z: v }, .7, 2)) return false; } return true; }, at = BEDS[w].find(free) ?? BEDS[w][0]; const [x, z] = at, m = this.f.life.put('y_bed', x, z, 0, { pack: this.pack, far: 150, live: true }), r = 2.6, gx = (heightAt(x + r, z) - heightAt(x - r, z)) / r / 2, gz = (heightAt(x, z + r) - heightAt(x, z - r)) / r / 2, up = V3(-gx, 1, -gz).normalize(), a = Math.atan2(-97 - x, -4 - z) + .5; /* lies along the slope */ Quaternion.FromUnitVectorsToRef(Vector3.Up(), up, m.rotationQuaternion = new Quaternion()); m.rotationQuaternion.multiplyInPlace(Quaternion.RotationYawPitchRoll(a, 0, 0)); m.freezeWorldMatrix(); this.beds.set(w, { at, m }); return at;
  }
  /** Where a dragon lands. The ground is found from above, never from a roof. */
  spot(w: Wyrm) { const [x, z] = this.bed(w); return V3(x, heightAt(x, z) + 2, z); }
  /** A loaded save may know fewer dragons. */
  sync() { const known = this.f.g.adv.known(); for (const [w, b] of this.beds) if (!known.includes(w)) { this.f.life.drop(b.m); this.beds.delete(w); } }
}
