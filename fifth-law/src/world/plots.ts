import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { V3 } from '../core/math';
import type { World } from './world';
import type { Pack } from './instances';
import { heightAt } from './layout';
import { clear } from './vegetation';
import { MEADOW, PLOTS } from '../data/content';
import { Spr } from '../rendering/fx';
import { G } from '../rendering/globals';
/** Three building sites whose houses the founder picks and may change. A new one rises out of the ground. */
export class Plots {
  private now: (string | null)[] = [null, null, null]; private live: ({ m: Mesh; t: number } | null)[] = [null, null, null]; spots = PLOTS.map(p => V3(p.x, heightAt(p.x, p.z), p.z));
  static reserve() { for (const p of PLOTS) clear.push({ x: p.x, z: p.z, r: 5.6 }); clear.push({ x: MEADOW.x, z: MEADOW.z, r: MEADOW.r }); }
  private frames: Mesh[] = [];
  constructor(private w: World, private pack: Pack) { PLOTS.forEach((p, i) => { w.col.circle(p.x, p.z, .01, -9, -8); const L = []; for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; L.push({ x: p.x + Math.cos(a) * 3.9, y: heightAt(p.x + Math.cos(a) * 3.9, p.z + Math.sin(a) * 3.9), z: p.z + Math.sin(a) * 3.9, s: .34, ry: k * 2 }); } this.frames.push(w.packs.nature.stamp('rock1', w.mats.prop, L)[0]); this.blocks.push(w.col.circle(p.x, p.z, 4.0, -999, -998)); w.stage.range(this.frames[i], 0, 220); }); }
  private blocks: { y0: number; y1: number }[] = [];
  sync(b: (string | null)[], instant: boolean) { b.forEach((id, i) => { if (id === this.now[i]) return; this.now[i] = id; const old = this.live[i]; if (old) { this.w.stage.uncast(old.m); old.m.dispose(); this.live[i] = null; } const s = this.spots[i], c = this.blocks[i]; c.y0 = id ? s.y - 3 : -999; c.y1 = id ? s.y + 14 : -998; if (!id) return; const m = this.pack.clone('b_' + id, this.w.mats.prop); m.position.copyFrom(s); m.rotation.y = PLOTS[i].face; this.w.stage.cast(m); this.live[i] = { m, t: instant ? 9 : 0 }; }); }
  update(dt: number) { this.live.forEach((l, i) => { if (!l) return; const s = this.spots[i]; if (l.t < 3) { l.t += dt; const k = Math.min(1, l.t / 2.6), e = 1 - Math.pow(1 - k, 3); l.m.position.y = s.y - 11 * (1 - e); if (k < .95) for (let n = 0; n < 3; n++) { const a = Math.random() * 6.28; this.w.fx.emit({ p: s.add(V3(Math.cos(a) * 4, .2, Math.sin(a) * 4)), v: V3(Math.cos(a) * 1.5, 1 + Math.random() * 2, Math.sin(a) * 1.5), life: 1.4, s0: .3, s1: 1.4, c: [.5, .43, .34], a: .3, spr: Spr.Puff, drag: 2 }); } if (l.t >= 3) l.m.position.y = s.y; } }); this.now.forEach((id, i) => { if (!id && Math.hypot(this.w.stage.camera.position.x - this.spots[i].x, this.w.stage.camera.position.z - this.spots[i].z) < 60) this.w.fx.sprite(this.spots[i].x, this.spots[i].y + .12, this.spots[i].z, 3, [1.5, 1.05, .4], .55 + .15 * Math.sin(G.time * 2), Spr.Rune, 1, G.time * .3, true); }); }
}
