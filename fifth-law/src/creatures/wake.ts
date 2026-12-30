import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { World } from '../world/world';
import type { Dragon } from './dragon';
import { waterLevel } from '../characters/player';
import { energy, Spr, Strip } from '../rendering/fx';
import { clamp, damp, smooth, V3 } from '../core/math';
const N = 22, UP = V3(0, 1, 0);
/** What the air and the water show of a flight: thin streaks from the wing tips in a hard turn or a dive, and a furrow with spray when the belly nearly touches the water. */
export class Wake {
  private tips: Strip[]; private pts: Vector3[][] = [[], []]; private furrow: Strip; private foam: Vector3[] = []; private k = 0; private f = 0; private step = 0; private rip = 0; /** 0..1 how close to the water it skims */ skim = 0; private tmp = V3();
  onSkim: (on: number, p: Vector3) => void = () => {};
  constructor(private w: World) { const m = energy(w.stage, 'air'); this.tips = [0, 1].map(() => new Strip(w.stage, m, N, 2)); this.furrow = new Strip(w.stage, m, N, 3); }
  update(dt: number, d: Dragon, on: boolean, calm = false) {
    const D = d.drive, sp = on ? D.speed : 0, want = on && !calm ? clamp(smooth(.45, .95, Math.abs(d.roll) + Math.abs(d.spin)) * smooth(11, 20, sp) + smooth(26, 36, sp) * .8 + smooth(-8, -18, d.vel.y) + (d.flip ? 1 : 0)) : 0; this.k += (want - this.k) * damp(want > this.k ? 5 : 1.8, dt);
    const wl = on ? waterLevel(d.pos.x, d.pos.z) : -999, h = d.pos.y - wl; this.skim = on && wl > -900 ? smooth(3.2, 1.3, h) * smooth(8, 15, sp) : 0; this.f += (this.skim - this.f) * damp(this.skim > this.f ? 7 : 1.6, dt);
    if (this.k < .01 && this.f < .01) { if (this.pts[0].length || this.foam.length) { this.pts = [[], []]; this.foam = []; this.tips.forEach(t => t.hide()); this.furrow.hide(); } return; }
    const push = (L: Vector3[], p: Vector3) => { if (L.length && Vector3.DistanceSquared(L[0], p) > 100) L.length = 0; if (L.length > N) { const q = L.pop()!; q.copyFrom(p); L.unshift(q); } else L.unshift(p.clone()); }, line = (L: Vector3[]) => (u: number, o: Vector3) => { const q = u * (L.length - 1), i = Math.min(L.length - 2, q | 0); Vector3.LerpToRef(L[i], L[i + 1], q - i, o); };
    const add = (this.step += dt) > .03; if (add) this.step = 0; [1, -1].forEach((m, i) => { const L = this.pts[i]; d.body.tip(m as 1 | -1, this.tmp); if (add || L.length < 3) push(L, this.tmp); else L[0].copyFrom(this.tmp); if (this.k > .02 && L.length > 2) this.tips[i].set(line(L), u => .05 + .16 * u, u => this.k * .8 * smooth(0, .06, u) * (1 - u), .12, UP); else this.tips[i].hide(); });
    const p = d.pos; this.tmp.set(p.x, wl > -900 ? wl + .07 : p.y - 5, p.z); if (this.skim > .02 || this.foam.length) { if (this.skim > .02 && (add || this.foam.length < 3)) push(this.foam, this.tmp); }
    if (this.foam.length > 2 && this.f > .02) this.furrow.set(line(this.foam), u => .35 + 2.1 * u, u => this.f * smooth(0, .05, u) * (1 - u), .1, UP); else { this.furrow.hide(); if (this.f <= .02) this.foam = []; }
    if (this.skim > .1) { this.onSkim(this.skim, p); if ((this.rip -= dt * sp) < 0) { this.rip = 7; this.w.water.ripple(p.x, p.z, .9 * this.skim); } const s = Math.sin(d.yaw), c = Math.cos(d.yaw); for (let i = 0; i < 2; i++) { const m = Math.random() < .5 ? 1 : -1, a = Math.random(); this.w.fx.emit({ p: V3(p.x + c * m * (.5 + a), wl + .1, p.z - s * m * (.5 + a)), v: V3(c * m * (1.6 + a * 2.4) + s * sp * .8, 1.6 + a * 2, -s * m * (1.6 + a * 2.4) + c * sp * .8), life: .5, s0: .07, s1: .03, c: [.85, 1.05, 1.15], a: .8 * this.skim, spr: Spr.Drop, g: 9, stretch: .004 }); } if (Math.random() < .5) this.w.fx.emit({ p: V3(p.x, wl + .3, p.z), v: V3(s * sp * .2, .8, c * sp * .2), life: .9, s0: .8, s1: 2.6, c: [.8, .92, 1], a: .16 * this.skim, spr: Spr.Puff }); }
  }
}
