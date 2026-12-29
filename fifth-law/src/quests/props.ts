import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { World } from '../world/world';
import { buffers, type Put } from '../world/instances';
import { heightAt, ISLES } from '../world/layout';
import { GARDEN, HEART, NPCS } from '../data/world';
import { clear } from '../world/vegetation';
import { Spr } from '../rendering/fx';
import { G } from '../rendering/globals';
import { rng, V3 } from '../core/math';
/** Physical objects of the first chapter: thirsty flower beds, the wind heart on its tor, flight rings and the temple crystal. */
export class QuestProps {
  bloom = [false, false, false]; private grow = [0, 0, 0]; private beds: { m: Mesh; L: Put[]; tint: [number, number, number][]; bed: number }[] = []; heart: Mesh; heartTaken = false; heartPos: Vector3; temple: Mesh; templePos: Vector3;
  static reserve() { clear.push({ x: HEART.x, z: HEART.z, r: 9 }); for (const n of NPCS) if (!n.route) clear.push({ x: n.x + Math.sin(n.face) * 0.9, z: n.z + Math.cos(n.face) * 0.9, r: 1.9 }); }
  constructor(private w: World) {
    const r = rng(31), P = w.packs, C: [number, number, number][] = [[1, .42, .72], [.62, .55, 1], [1, .78, .25], [.95, .95, 1]];
    GARDEN.forEach(([x, z], bed) => { for (const k of ['flower_daisy', 'flower_bell', 'flower_glow', 'fern']) { const L: Put[] = [], tint: [number, number, number][] = []; for (let i = 0; i < (k === 'fern' ? 9 : 17); i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 1.75, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; L.push({ x: px, y: heightAt(px, pz) - 0.02, z: pz, ry: r() * 6.283, s: 0.9 + r() * 0.6 }); tint.push(k === 'fern' ? [1, 1, 1] : C[(bed + (i % 5 === 0 ? 1 : 0)) % 4]); } const m = P.ground.clone(k, w.mats.grass), b = buffers(L); m.thinInstanceSetBuffer('matrix', b.m, 16, false); m.thinInstanceSetBuffer('color', b.c, 4, false); m.thinInstanceRefreshBoundingInfo(false); m.alwaysSelectAsActiveMesh = true; w.stage.range(m, 0, 90); this.beds.push({ m, L, tint, bed }); }
      const stones: Put[] = []; for (let i = 0; i < 13; i++) { const a = i / 13 * 6.283; const px = x + Math.cos(a) * 2.2, pz = z + Math.sin(a) * 2.2; stones.push({ x: px, y: heightAt(px, pz) + 0.02, z: pz, s: 0.26 + r() * 0.1, ry: r() * 6 }); } P.nature.stamp('rock0', w.mats.prop, stones); this.write(bed, 0); });
    const gy = heightAt(HEART.x, HEART.z), S = 1.75, tor = P.nature.clone('pillar1', w.mats.prop); tor.position.set(HEART.x, gy + HEART.h, HEART.z); tor.scaling.set(S, 1, S); w.stage.cast(tor); w.col.circle(HEART.x, HEART.z, 1.55, gy - 3, gy + HEART.h - 0.4); w.col.platform({ x: HEART.x, z: HEART.z, r: 2, h: (x, z) => Math.hypot(x - HEART.x, z - HEART.z) < 1.7 ? gy + HEART.h : null }); P.nature.stamp('rock1', w.mats.prop, [{ x: HEART.x + 2.3, y: gy, z: HEART.z + 0.8, s: 0.8 }, { x: HEART.x - 2.0, y: gy, z: HEART.z - 1.3, s: 0.65, ry: 2 }]);
    this.heartPos = V3(HEART.x, gy + HEART.h + 1.0, HEART.z); this.heart = P.nature.clone('crystal_blue', w.mats.prop); this.heart.scaling.setAll(0.30); this.heart.position.copyFrom(this.heartPos); w.stage.cast(this.heart);
    const T = ISLES[1]; this.templePos = V3(T.x, T.y + 3.7, T.z); this.temple = P.nature.clone('crystal_violet', w.mats.prop); this.temple.scaling.setAll(0.62); this.temple.position.copyFrom(this.templePos); w.stage.cast(this.temple);
  }
  private write(bed: number, k: number) { const e = 1 - Math.pow(1 - k, 3); for (const b of this.beds) { if (b.bed !== bed) continue; const v = buffers(b.L.map((p, i) => ({ ...p, s: p.s! * (0.42 + 0.95 * e + Math.sin(k * 3.14) * 0.12), rx: (1 - e) * 0.55 * Math.sin(i * 3), c: b.tint[i].map((c, a) => [0.42, 0.33, 0.20][a] * (1 - e) + c * e) as [number, number, number] }))); b.m.thinInstanceSetBuffer('matrix', v.m, 16, false); b.m.thinInstanceSetBuffer('color', v.c, 4, false); } }
  /** Restore saved state instantly. */
  restore(bloom: boolean[], heartTaken: boolean) { bloom.forEach((b, i) => { this.bloom[i] = b; this.grow[i] = b ? 1 : 0; this.write(i, this.grow[i]); }); this.heartTaken = heartTaken; this.heart.setEnabled(!heartTaken); }
  bedAt(p: Vector3, r: number) { return GARDEN.map(([x, z], i) => [Math.hypot(p.x - x, p.z - z), i]).filter(([d, i]) => d < r && !this.bloom[i]).map(([, i]) => i); }
  update(dt: number, showTemple: boolean) {
    const t = G.time, w = this.w; for (let i = 0; i < 3; i++) if (this.bloom[i] && this.grow[i] < 1) { this.grow[i] = Math.min(1, this.grow[i] + dt * 0.55); this.write(i, this.grow[i]); if (Math.random() < dt * 40) w.fx.emit({ p: V3(GARDEN[i][0] + (Math.random() - .5) * 3, heightAt(...GARDEN[i]) + 0.3, GARDEN[i][1] + (Math.random() - .5) * 3), v: V3(0, 1.1, 0), life: 1.4, s0: 0.09, s1: 0.01, c: [0.9, 2, 0.7], add: 1, spr: Spr.Spark, turb: 2 }); }
    if (!this.heartTaken) { const h = this.heart; h.position.y = this.heartPos.y + Math.sin(t * 1.4) * 0.12; h.rotation.y = t * 0.7; w.fx.sprite(h.position.x, h.position.y + 0.3, h.position.z, 1.1, [0.4, 1.1, 1.8], 0.32, Spr.Puff, 1); w.fx.sprite(h.position.x, h.position.y + 6, h.position.z, 0.35, [0.5, 1.4, 2.2], 0.5 + Math.sin(t * 2) * 0.2, Spr.Spark, 1); w.ambient.lights.push({ p: h.position.clone(), r: 8, c: [0.3, 1.1, 1.9] }); if (Math.random() < dt * 5) w.fx.emit({ p: h.position.add(V3((Math.random() - .5) * 1.2, -0.5, (Math.random() - .5) * 1.2)), v: V3(0, 0.8, 0), life: 1.6, s0: 0.06, s1: 0.01, c: [0.6, 1.8, 2.6], add: 1, spr: Spr.Spark, turb: 1.5 }); }
    this.temple.position.y = this.templePos.y + Math.sin(t * 0.8) * 0.18; this.temple.rotation.y = t * 0.35; if (showTemple && w.stage.camera.position.subtract(this.templePos).length() < 60) w.ambient.lights.push({ p: this.templePos.clone(), r: 12, c: [1.0, 0.7, 2.1] });
  }
}
