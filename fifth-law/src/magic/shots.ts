import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { World } from '../world/world';
import { Spr } from '../rendering/fx';
import type { Family } from '../data/spells';
import { V3 } from '../core/math';
/** Bright, middle and dark tone of every element, shared by bolts, breath and combined spells. */
export const TONE: Record<Family, [number[], number[], number[]]> = { fire: [[3, 1.5, .4], [1.7, .45, .05], [.6, .06, .02]], water: [[.8, 2, 2.4], [.15, .8, 1.3], [.02, .2, .5]], air: [[1.4, 1.7, 1.6], [.6, .95, .95], [.25, .4, .5]], earth: [[2.2, 1.4, .5], [.9, .5, .18], [.25, .16, .1]], electricity: [[1.8, 2.3, 3.4], [.5, .7, 2.2], [.1, .1, .6]], ice: [[1.6, 2.3, 2.8], [.5, 1, 1.5], [.1, .3, .6]], light: [[3, 2.5, 1.4], [1.7, 1.2, .4], [.5, .3, .08]], nature: [[1.3, 2.4, .8], [.4, 1.2, .3], [.08, .35, .08]], gravity: [[2, 1.4, 3], [.8, .4, 1.6], [.2, .06, .5]] };
export interface Shot { p: Vector3; v: Vector3; f: Family; mine: boolean; r: number; power: number; life: number; t: number; size: number; /** follows this point */ home?: () => Vector3 | null; turn?: number; dead?: boolean }
/** Every flying bolt in the game: weapons, dragon breath and the orbs of wandering dragons. */
export class Shots {
  list: Shot[] = []; /** a bolt touched ground, stone or water */ onLand: (s: Shot) => void = () => {};
  constructor(private w: World) {}
  add(s: Omit<Shot, 't'>) { if (this.list.length < 90) this.list.push({ ...s, t: 0 }); }
  clear() { this.list = []; }
  burst(p: Vector3, f: Family, k = 1) { const [a, b, c] = TONE[f], fx = this.w.fx, n = Math.round(16 * k); for (let i = 0; i < n; i++) { const d = V3(Math.random() - .5, Math.random() - .35, Math.random() - .5).normalize().scale((3 + Math.random() * 5) * Math.sqrt(k)); fx.emit({ p: p.clone(), v: d, life: .5 + Math.random() * .5, s0: .13 * k, s1: .02, c: a, c1: b, add: 1, spr: Spr.Spark, drag: 2.6, stretch: .05 }); if (i % 3 === 0) fx.emit({ p: p.clone(), v: d.scale(.4), life: .9, s0: .3 * k, s1: 1.1 * k, c: b, c1: c, a: .4, add: .5, spr: Spr.Puff, drag: 3 }); } fx.emit({ p: p.clone(), life: .22, s0: .7 * k, s1: 2.2 * k, c: a, a: .8, add: 1, spr: Spr.Puff }); fx.emit({ p: p.clone(), life: .42, s0: .4 * k, s1: 2.6 * k, c: a, a: .7, add: 1, spr: Spr.Ring }); }
  update(dt: number) {
    const fx = this.w.fx; for (const s of this.list) {
      s.t += dt; if (s.home && s.turn) { const g = s.home(); if (g) { const sp = s.v.length(), d = g.subtract(s.p).normalize().scale(sp), k = Math.min(1, s.turn * dt); s.v.addInPlace(d.subtract(s.v).scale(k)).normalize().scaleInPlace(sp); } } s.p.addInPlace(s.v.scale(dt)); if (s.t > s.life) { s.dead = true; continue; }
      const g = this.w.col.ground(s.p.x, s.p.z, s.p.y + 1.5, .5); if (g > s.p.y - .1 && g > -300) { s.p.y = g + .2; s.dead = true; this.burst(s.p, s.f, s.size); this.onLand(s); continue; }
      const [a, b] = TONE[s.f], q = 1 + Math.sin(s.t * 31) * .12; fx.sprite(s.p.x, s.p.y, s.p.z, .62 * s.size * q, a, .95, Spr.Puff, 1); fx.sprite(s.p.x, s.p.y, s.p.z, 1.5 * s.size, b, .5, Spr.Puff, 1); if (Math.random() < dt * 50) fx.emit({ p: s.p.clone(), v: s.v.scale(.12), life: .5, s0: .42 * s.size, s1: .04, c: b, a: .7, add: 1, spr: Math.random() < .3 ? Spr.Spark : Spr.Puff, turb: 1 }); if (s.size > .7 && this.list.length < 12) this.w.ambient.lights.push({ p: s.p.clone(), r: 7, c: a.map(v => v * .35) });
    } this.list = this.list.filter(s => !s.dead);
  }
}
