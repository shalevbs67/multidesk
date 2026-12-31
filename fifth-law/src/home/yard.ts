import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from '../frontier';
import type { Pack } from '../world/instances';
import { BEDS, HORSE_RAIL, NESTS } from '../data/home';
import { kindOf, PEN, penAt, SPECIES, type Tame } from '../data/lands';
import { SPEC } from '../creatures/beast';
import type { Wyrm } from '../data/content';
import { heightAt } from '../world/layout';
import { later } from '../world/vegetation';
import { V3 } from '../core/math';
/** The founder's yard: a straw bed for each dragon and a rail for the horses. Whoever is sent home comes here, and whoever is called sets out from here. */
export class HomeYard {
  private beds = new Map<Wyrm, { m: Mesh; at: readonly [number, number] }>(); private pack!: Pack;
  constructor(private f: Frontier) {}
  static reserve() { const S = (x: number, z: number, r: number) => later.push({ x, z, r, on: true }); for (const L of Object.values(BEDS)) S(L[0][0], L[0][1], 4.6); S(HORSE_RAIL.x, HORSE_RAIL.z - 1.2, 4); S(HORSE_RAIL.more[0], HORSE_RAIL.more[1] - 1.2, 4.4); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) S(PEN.x + a * 21, PEN.z + b * 15, 13); for (const [x, z] of NESTS) S(x, z, 1.9); }
  load(pack: Pack) { this.pack = pack; const R = HORSE_RAIL, y = heightAt(R.x, R.z); this.f.life.put('y_rail', R.x, R.z, R.ry, { pack, far: 130 }); this.f.life.put('y_rail', R.more[0], R.more[1], R.ry, { pack, far: 130, s: 1.15 }); this.f.g.world.col.box(R.more[0], R.more[1] - .2, 2.8, .5, R.ry, heightAt(R.more[0], R.more[1]) - 1, heightAt(R.more[0], R.more[1]) + 1.2); this.f.g.world.col.box(R.x, R.z - .2, 2.5, .5, R.ry, y - 1, y + 1.2); }
  /** A bed for a dragon, made when it first belongs here. */
  bed(w: Wyrm) {
    const old = this.beds.get(w); if (old || !this.pack) return old?.at ?? BEDS[w][0]; const col = this.f.g.world.col, free = ([x, z]: readonly [number, number]) => { for (let i = 0; i < 9; i++) { const a = i * .785, r = i ? 2.6 : 0, u = x + Math.sin(a) * r, v = z + Math.cos(a) * r; if (col.resolve({ x: u, y: heightAt(u, v) + .4, z: v }, .7, 2)) return false; } return true; }, at = BEDS[w].find(free) ?? BEDS[w][0]; const [x, z] = at, m = this.lay(x, z, 1); this.beds.set(w, { at, m }); return at;
  }
  private straw = new Map<Tame, { m: Mesh; x: number; z: number }>();
  /** The animals of the founder: each has straw of its own size, there from the moment it joins and moved when it moves. */
  litter(L: { kind: Tame; at?: [number, number] }[]) {
    if (!this.pack) return; for (const [k, o] of this.straw) if (!L.some(b => b.kind === k)) { this.f.life.drop(o.m); this.straw.delete(k); }
    for (const b of L) { const [x, z] = b.at ?? penAt(b.kind), was = this.straw.get(b.kind); if (was && was.x === x && was.z === z) continue; if (was) this.f.life.drop(was.m); if (b.kind === 'eagle') { this.straw.delete(b.kind); continue; } const s = Math.min(1.25, Math.max(.28, SPEC[kindOf(b.kind)].size * SPECIES[b.kind].size * .42)); this.straw.set(b.kind, { m: this.lay(x, z, s), x, z }); }
  }
  /** Straw that follows the slope. */
  private lay(x: number, z: number, s: number) { const m = this.f.life.put('y_bed', x, z, 0, { pack: this.pack, far: 60 + 70 * s, live: true, s }), r = 2.6 * s, gx = (heightAt(x + r, z) - heightAt(x - r, z)) / r / 2, gz = (heightAt(x, z + r) - heightAt(x, z - r)) / r / 2, up = V3(-gx, 1, -gz).normalize(), a = Math.atan2(-97 - x, -4 - z) + .5; Quaternion.FromUnitVectorsToRef(Vector3.Up(), up, m.rotationQuaternion = new Quaternion()); m.rotationQuaternion.multiplyInPlace(Quaternion.RotationYawPitchRoll(a, 0, 0)); m.freezeWorldMatrix(); return m; }
  /** Where a dragon lands. The ground is found from above, never from a roof. */
  spot(w: Wyrm) { const [x, z] = this.bed(w); return V3(x, heightAt(x, z) + 2, z); }
  /** A loaded save may know fewer dragons. */
  sync() { const known = this.f.g.adv.known(); for (const [w, b] of this.beds) if (!known.includes(w)) { this.f.life.drop(b.m); this.beds.delete(w); } }
}
