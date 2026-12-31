import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Game } from '../game';
import { waterLevel } from '../characters/player';
import { wayTo } from '../quests/way';
import { Spr } from '../rendering/fx';
import { G } from '../rendering/globals';
import { V3 } from '../core/math';
import { t } from '../localization/he';
interface Goal { at: () => Vector3; near: number; /** press the action button on arrival */ act: boolean }
/** One finger is enough: a tap on the ground and the founder walks there, round houses and trees. Thumb and keys work as always and take over at once. */
export class Stroll {
  path: [number, number][] = []; private goal: Goal | null = null; private stuck = 0; private last = V3(); private again = 0; private mark = V3();
  constructor(private g: Game) {}
  get on() { return !!this.goal; }
  stop() { this.goal = null; this.path = []; }
  /** The line of sight through a point of the screen. */
  sight(x: number, y: number): { from: Vector3; dir: Vector3; p?: Vector3 } { const s = this.g.stage, c = s.canvas, M = s.camera.getViewMatrix(true).multiply(s.camera.getProjectionMatrix()).invert(), at = (z: number) => Vector3.TransformCoordinates(V3(x / c.clientWidth * 2 - 1, 1 - y / c.clientHeight * 2, z), M), from = at(0); return { from, dir: at(.5).subtract(from).normalize() }; }
  /** Where a touch on the screen meets the world. */
  pick(x: number, y: number, far = 90): { p: Vector3; dir: Vector3; from: Vector3 } | null {
    const { from: o, dir: d } = this.sight(x, y), C = this.g.world.col; let was = 0; for (let u = .4; u < far; u += u < 12 ? .18 : .45) { const px = o.x + d.x * u, py = o.y + d.y * u, pz = o.z + d.z * u; if (py <= C.ground(px, pz, py + .3, 0)) { let a = was, b = u; for (let i = 0; i < 6; i++) { const m = (a + b) / 2, qx = o.x + d.x * m, qy = o.y + d.y * m, qz = o.z + d.z * m; if (qy <= C.ground(qx, qz, qy + .3, 0)) b = m; else a = m; } return { p: V3(o.x + d.x * b, o.y + d.y * b, o.z + d.z * b), dir: d, from: o }; } was = u; } return null;
  }
  private can = (x: number, z: number, y: number): number | null => { const C = this.g.world.col, h = C.ground(x, z, y, .55); if (h - y > .6 || y - h > 1.1 || h < -60 || waterLevel(x, z) - h > .9) return null; return C.resolve({ x, y: h + .12, z }, .36, 1.6) ? null : h; };
  /** A finger touched the world. */
  tap(x: number, y: number) {
    const g = this.g, P = g.player; if (!g.s.tap || g.busy || g.ui.talking || g.cam.mode !== 'third' || g.caster.busy || !(P.state === 'foot' || P.state === 'carried' && (P.carrier?.name === 'horse' || P.carrier?.name === 'beast'))) return false; const hit = this.pick(x, y); if (!hit) return false;
    // a person or an animal under the finger comes before the ground behind it
    const far = Vector3.Distance(hit.from, hit.p) + 1.5, who: { q: () => Vector3; r: number }[] = []; if (P.state === 'foot') { for (const n of g.npcs) if (n.out && !n.def.quiet) who.push({ q: () => n.pos, r: .8 }); for (const w of g.adv.known()) { const D = g.adv.wyrm(w)!; if (D === g.dragon && D.grounded) who.push({ q: () => D.pos, r: 2.4 }); } g.adv.front.horses.mine.forEach(m => m.duty !== 'gone' && m.duty !== 'cart' && who.push({ q: () => m.a.pos, r: 1.2 })); }
    let best = far, goal: Goal = { at: () => hit.p, near: .3, act: false }; for (const w of who) { const c = w.q().add(V3(0, Math.min(1, w.r), 0)), k = Vector3.Dot(c.subtract(hit.from), hit.dir); if (k < 1 || k > best) continue; if (Vector3.Distance(hit.from.add(hit.dir.scale(k)), c) < w.r) { best = k; goal = { at: w.q, near: w.r + 1.1, act: true }; } }
    this.goal = goal; this.again = 0; if (!this.plan()) { this.stop(); g.audio.play('deny'); g.ui.toast(t('hud.noWay')); return false; } this.mark.copyFrom(goal.act ? goal.at() : V3(this.path[this.path.length - 1]?.[0] ?? hit.p.x, hit.p.y, this.path[this.path.length - 1]?.[1] ?? hit.p.z)); g.audio.play('ui'); this.stuck = 0; this.last.copyFrom(P.pos); return true;
  }
  private plan() { const P = this.g.player.pos, q = this.goal!.at(), w = wayTo([P.x, P.y, P.z], [q.x, q.z], this.can, this.goal!.near); if (!w) return false; this.path = w; return true; }
  /** Turns the way into the same stick movement a thumb would make. */
  steer(dt: number) {
    const G0 = this.goal; if (!G0) return; const g = this.g, I = g.input, P = g.player; if (Math.hypot(I.mx, I.my) > .12 || I.jump || g.busy || g.ui.talking || g.caster.busy || g.cam.mode !== 'third' || !(P.state === 'foot' || P.state === 'carried' && (P.carrier?.name === 'horse' || P.carrier?.name === 'beast'))) { this.stop(); return; }
    const p = P.pos, q = G0.at(), left = Math.hypot(q.x - p.x, q.z - p.z), horse = P.state === 'carried'; if (!horse && G0.act && left < G0.near) { this.stop(); g.interact(); return; }
    while (this.path.length && Math.hypot(this.path[0][0] - p.x, this.path[0][1] - p.z) < (this.path.length > 1 ? (horse ? 1.8 : .55) : horse ? 1.6 : .28)) this.path.shift(); if (!this.path.length) { if (G0.act && left < 14 && this.again++ < 4 && this.plan()) return; this.stop(); return; }
    let len = 0, a: [number, number] = [p.x, p.z]; for (const b of this.path) { len += Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; } const [x, z] = this.path[0], l = Math.hypot(x - p.x, z - p.z) || 1, k = this.path.length === 1 ? Math.min(1, .35 + len * .4) : 1, wx = (x - p.x) / l * k, wz = (z - p.z) / l * k, s = Math.sin(g.cam.yaw), c = Math.cos(g.cam.yaw); I.my = s * wx + c * wz; I.mx = s * wz - c * wx; I.sprint = len > 13;
    if ((this.stuck += dt) > .9) { const d = Vector3.Distance(p, this.last); this.stuck = 0; this.last.copyFrom(p); if (d < .35) { if (this.again++ > 2 || !this.plan()) { this.stop(); return; } } }
    if (Vector3.Distance(this.mark, p) > 1) { const m = G0.act ? q : this.mark, w = 1 + .12 * Math.sin(G.time * 5); g.world.fx.sprite(m.x, m.y + .08, m.z, 1.05 * w, [.7, 1.7, 2.2], .75, Spr.Ring, 1, 0, true); g.world.fx.sprite(m.x, m.y + .09, m.z, .3, [2, 1.7, .9], .8, Spr.Puff, 1, 0, true); }
  }
}
