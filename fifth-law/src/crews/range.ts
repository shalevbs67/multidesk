import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Crews } from './index';
import type { Shot } from '../magic/shots';
import { heightAt, TRACK } from '../world/layout';
import { later } from '../world/vegetation';
import { Spr } from '../rendering/fx';
import { V3 } from '../core/math';
import { t } from '../localization/he';
import type { Circle } from '../world/collision';
/** Straw targets inside the riding track, made for shooting from the saddle, and two on the meadow beside it for practice on foot. x, z, facing. */
const BUTTS: [number, number, number][] = [[TRACK.x + 21, 27, -Math.PI / 2], [TRACK.x, 26.8, Math.PI], [TRACK.x - 21, 27, Math.PI / 2], [-150.5, 48, 2.4], [-146.5, 50.5, 2.6]], CENTRE = 1.45, DAILY = 5;
interface Arrow { m: Mesh; s: Shot | null; was: Vector3; t: number }
/** Arrows that can be seen in flight and stay where they hit, and the targets for them. */
export class Range {
  private butts: { m: Mesh; w: Circle; at: Vector3 }[] = []; private arrows: Arrow[] = [];
  constructor(private c: Crews) {}
  static reserve() { for (const [x, z] of BUTTS.slice(3)) later.push({ x, z, r: 2.4 }); }
  load() { for (const [x, z] of BUTTS.slice(3)) { const q = later.find(k => k.x === x && k.z === z); if (q) { q.on = true; this.c.g.world.veg.regrow(x, z, 2.4); } } for (const [x, z, r] of BUTTS) { const y = heightAt(x, z), m = this.c.f.life.put('butt', x, z, r, { pack: this.c.wares, far: 170 }); this.butts.push({ m, w: this.c.g.world.col.circle(x, z, .4, y - 1, y + 2.2), at: V3(x, y + CENTRE - .03, z) }); } }
  sync() { for (const a of this.arrows) { a.s = null; a.m.setEnabled(false); a.t = 0; } }
  /** Middle of every target, for the help in aiming. */
  get aims() { return this.butts.map(b => b.at); }
  /** Gives a flying shot the shape of an arrow. */
  fly(s: Shot) { if (!this.c.on) return; let a = this.arrows.find(q => !q.s && q.t <= 0); if (!a && this.arrows.length < 10) { const m = this.c.wares.clone('arrow', this.c.g.world.mats.prop); m.alwaysSelectAsActiveMesh = true; this.c.g.world.stage.cast(m); this.arrows.push(a = { m, s: null, was: V3(), t: 0 }); } a ??= this.arrows.filter(q => !q.s).sort((p, q) => p.t - q.t)[0]; if (!a) return; a.s = s; a.was.copyFrom(s.p); a.m.setEnabled(true); this.pose(a, s.p, s.v); }
  private pose(a: Arrow, p: Vector3, v: Vector3) { a.m.position.copyFrom(p); a.m.rotation.set(-Math.atan2(v.y, Math.hypot(v.x, v.z)), Math.atan2(v.x, v.z), 0); }
  private score(b: { at: Vector3 }, p: Vector3) {
    const c = this.c, g = c.g, r = Vector3.Distance(b.at, p), bull = r < .2, G2 = c.c.s.gifts, day = c.f.s.day, n = Math.floor((G2.butt ?? 0) / 10) === day + 1 ? (G2.butt % 10) : 0; g.audio.play(bull ? 'bell' : 'thud', p); if (bull) c.f.hearts(p, 18, [2.4, 1.8, .5]); for (let i = 0; i < 8; i++) g.world.fx.emit({ p: p.clone(), v: V3((Math.random() - .5) * 2, Math.random() * 2, (Math.random() - .5) * 2), life: .7, s0: .05, s1: .02, c: [1, .8, .4], spr: Spr.Leaf, g: 5, spin: 8 });
    if (n >= DAILY) { if (bull) g.ui.toast(t('crew.target.bull')); return; } G2.butt = (day + 1) * 10 + n + 1; c.f.pay(bull ? 4 : 2); if (n + 1 === DAILY) g.ui.toast(t('crew.target.day')); else g.ui.toast(t(bull ? 'crew.target.bull' : 'crew.target.hit'));
  }
  update(dt: number) {
    for (const a of this.arrows) {
      const s = a.s; if (!s) { if (a.t > 0 && (a.t -= dt) <= 0) a.m.setEnabled(false); continue; } let hit = false; for (const b of this.butts) { const n = V3(Math.sin(b.m.rotation.y), 0, Math.cos(b.m.rotation.y)), p = Vector3.Dot(a.was.subtract(b.at), n), q = Vector3.Dot(s.p.subtract(b.at), n); if (p * q > 0 || Math.abs(p - q) < 1e-5) continue; const at = Vector3.Lerp(a.was, s.p, p / (p - q)); if (Vector3.Distance(at, b.at) > .66) continue; s.dead = true; s.life = 0; this.pose(a, at.subtract(s.v.normalizeToNew().scale(.22)), s.v); this.score(b, at); hit = true; break; }
      if (hit) { a.s = null; a.t = 14; continue; } if (s.dead) { a.s = null; const y = heightAt(s.p.x, s.p.z), low = s.p.y < y + .7; if (low) { a.m.position.y = y + .22; a.m.rotation.x = Math.max(a.m.rotation.x, .5); a.t = 8; } else { a.t = 0; a.m.setEnabled(false); } continue; } this.pose(a, s.p, s.v); a.was.copyFrom(s.p);
    }
  }
}
