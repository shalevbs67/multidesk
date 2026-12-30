import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Quaternion, type Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Estate } from './index';
import { LOTS } from '../data/settle';
import type { Spot } from '../data/crews';
import { design, SHAPES } from '../data/land';
import { area, arrive, hitch, isPlot, plotAt, plotId, splitId, vacant } from '../quests/land';
import { stands } from '../quests/settle';
import type { Circle } from '../world/collision';
import type { Add, Task } from '../town/settlement';
import { heightAt, inLand, type P2 } from '../world/layout';
import { later } from '../world/vegetation';
import { region } from '../works/overview';
import { G } from '../rendering/globals';
import { clamp, damp, V3, wrapPi } from '../core/math';
import { t } from '../localization/he';
import { rides, trek } from './ground';
const PACE = 2.1, LIFT = 5, HOMES = Object.keys(LOTS).filter(k => /^h\d+$/.test(k)), FIRST = Object.fromEntries(HOMES.map(k => [k, [LOTS[k].x, LOTS[k].z, LOTS[k].ry] as Spot])), KEYS = ['~c:mv0', '~c:mv1', '~c:mv2'];
/** A whole house travels to another place: on a low frame with eight wheels, behind two horses, with the people who live in it walking beside. */
export class Wheels {
  private path: P2[] = []; private at: number[] = [0]; private body: { all: Mesh; house: Mesh; wheels: Mesh[]; low: number } | null = null; private wall: Circle | null = null; private yaw = 0; private pos = V3(); private tick = 0; private said = 0;
  constructor(private e: Estate) {}
  private get f() { return this.e.f; } private get g() { return this.e.g; } private get s() { return this.e.s; } get what() { return this.s.move?.what ?? null; }
  /** Homes of the village stand where this save has put them. */
  restore() { for (const k of HOMES) [LOTS[k].x, LOTS[k].z, LOTS[k].ry] = FIRST[k]; for (const [k, to] of Object.entries(this.s.moved)) this.set(k, to); }
  private set(k: string, to: string) { const [a, i] = splitId(to), A = area(this.s, a); if (!A || !LOTS[k]) return; const [x, z, r] = plotAt(A, i), L = LOTS[k]; L.x = x; L.z = z; L.ry = r; if (!later.some(c => c.x === x && c.z === z)) later.push({ x, z, r: L.r, once: true }); }
  reset() { const b = this.body; if (b) { for (const m of [...b.wheels, b.house, b.all]) this.f.life.drop(m); this.body = null; } if (this.wall) this.g.world.col.remove(this.wall); this.wall = null; this.path = []; this.at = [0]; for (const k of KEYS) this.f.settle.folk.free(k); this.f.horses.team(0, 2); }
  sync() { const m = this.s.move; if (!m) return; if (!isPlot(m.what)) this.f.settle.lift(m.what); if (!this.route(m.from, m.to)) { this.finish(); return; } }
  // ---------------------------------------------------------------- choosing
  state() { const m = this.s.move; return m ? t('land.moving', { n: Math.round(m.k * 100) }) : t('land.menuDo.wheels'); }
  private name(id: string) { if (!isPlot(id)) return t('lot.' + id); const [a, i] = splitId(id), h = area(this.s, a)?.lots[i]; return h ? t(`land.build.${h.k}.name`) : t('land.empty'); }
  private spot(id: string): Spot { if (!isPlot(id)) return [LOTS[id].x, LOTS[id].z, LOTS[id].ry]; const [a, i] = splitId(id); return plotAt(area(this.s, a)!, i); }
  private movable() { const s = this.s, S = this.f.settle.s; return [...HOMES.filter(h => stands(S, h)), ...s.areas.flatMap(a => a.lots.flatMap((h, i) => (h && !h.left && !design(h.k).row && a.state === 'ready' ? [plotId(a.id, i)] : [])))]; }
  private targets() { return this.s.areas.filter(a => a.state === 'ready').flatMap(a => a.lots.flatMap((_, i) => (vacant(this.s, a, i) ? [plotId(a.id, i)] : []))); }
  async menu(): Promise<boolean> {
    const g = this.g, m = this.s.move; if (m) { await g.ui.say(t('land.menu.wheels'), [t('land.onWay', { name: this.name(m.what) })]); return false; } const L = this.movable(); if (!L.length || !this.targets().length) { g.ui.toast(t(L.length ? 'land.noPlot' : 'land.noHouse')); return false; }
    const id = await g.ui.choose(t('land.menu.wheels'), t('land.wheelsSub'), L.map(q => { const [x, z] = this.spot(q); return { id: q, icon: 'home', name: this.name(q), desc: t('crew.near', { place: region(x, z) }) }; }), t('crew.back')); return id ? this.to(id) : false;
  }
  async to(what: string): Promise<boolean> {
    const g = this.g, T = this.targets().filter(q => q !== what); if (!T.length) { g.ui.toast(t('land.noPlot')); return false; } const id = await g.ui.choose(t('land.whereTo'), this.name(what), T.map(q => { const [a, i] = splitId(q), A = area(this.s, a)!; return { id: q, icon: 'flag', name: this.e.name(A), desc: `${t('land.plot', { n: i + 1 })}. ${t('crew.near', { place: region(A.x, A.z) })}` }; }), t('crew.back')); if (!id) return false; return this.start(what, id);
  }
  /** Everyone takes hold, and the house comes off the ground. */
  start(what: string, to: string) {
    const g = this.g, from = this.spot(what); if (this.s.move) return false; const keep = this.path; if (!this.route(from, to, what)) { this.path = keep; g.audio.play('deny'); g.ui.toast(t('land.noWay')); return false; } if (!hitch(this.s, what, to, from)) return false; if (isPlot(what)) { const [a, i] = splitId(what); this.e.refresh(area(this.s, a)!, i); } else this.f.settle.lift(what); const [b] = splitId(to); this.e.refresh(area(this.s, b)!, splitId(to)[1]);
    g.audio.play('ratchet'); g.adv.say(this.name(what), t('land.wheelsGo'), 'chime'); this.e.save(); return true;
  }
  /** The walls of the house itself do not stand in its way. */
  private own(from: Spot) { const W = this.g.world.veg.wild(), col = this.g.world.col; for (const c of col.around(from[0], from[1], 6)) W.add(c); return W; }
  private route(from: Spot, to: string, what?: string) { const [a, i] = splitId(to), A = area(this.s, a); if (!A) return false; const [x, z] = plotAt(A, i); void what; const W = this.own(from), S = SHAPES[A.kind], on = (u: number, v: number) => { const [p, q] = inLand(A, u, v); return Math.abs(p) < S.hu + 3 && Math.abs(q) < S.hv + 3; }; this.path = []; for (const [r, st] of [[2.7, .5], [2, .75], [1.5, 1]]) if (this.path.length < 2) this.path = trek(this.g.world.col, W, [from[0], from[1]], [x, z], r, st, on, true); this.at = [0]; for (let k = 1; k < this.path.length; k++) this.at.push(this.at[k - 1] + Math.hypot(this.path[k][0] - this.path[k - 1][0], this.path[k][1] - this.path[k - 1][1])); return this.path.length > 1; }
  private get length() { return this.at[this.at.length - 1]; } private get all() { return this.length / PACE + LIFT * 2; }
  private point(s: number) { let i = 1; while (i < this.at.length - 1 && this.at[i] < s) i++; const a = this.path[i - 1], b = this.path[i], k = clamp((s - this.at[i - 1]) / (this.at[i] - this.at[i - 1] || 1)); return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }
  /** Long hours, such as a night, bring it to its place. */
  pass(h: number) { const m = this.s.move; if (m && h > .5) { m.k = Math.min(1, m.k + h / 6); this.tick = 0; } }
  private make() {
    const m = this.s.move!, w = this.g.world, st = w.stage, all = this.e.pack.clone('l_bogie', w.mats.prop); all.rotationQuaternion = new Quaternion(); st.cast(all); const [a, i] = splitId(isPlot(m.what) ? m.what : 'L0.0'), h = isPlot(m.what) ? area(this.s, a)!.lots[i]! : null, d = h && design(h.k), L = d ? null : LOTS[m.what], P = d ? this.e.source(d) : L!.pack === 'more' ? this.f.works.pack : w.packs.town, house = P.clone(d ? d.mesh : L!.mesh, (d ? d.pack : L!.pack) === 'town' ? w.mats.wave : w.mats.prop); house.rotationQuaternion = new Quaternion(); st.cast(house); house.alwaysSelectAsActiveMesh = all.alwaysSelectAsActiveMesh = true;
    const wheels = [1, -1].flatMap(s => [-2.9, -1, 1, 2.9].map(z => { const q = this.e.pack.clone('l_roller', w.mats.prop); q.parent = all; q.position.set(s * 2.68, .5, z); q.alwaysSelectAsActiveMesh = true; st.cast(q); return q; })); return (this.body = { all, house, wheels, low: 0 });
  }
  private finish() { const m = arrive(this.s); this.reset(); if (!m) return; const [a, i] = splitId(m.to), A = area(this.s, a); if (!A) return; if (isPlot(m.what)) { this.f.visits.follow(m.what, m.to); this.e.refresh(A, i); } else { this.set(m.what, m.to); this.f.settle.lift(m.what, true); this.e.refresh(A, i); } const p = V3(A.x, heightAt(A.x, A.z), A.z), [x, z] = plotAt(A, i); this.g.dust(V3(x, heightAt(x, z), z), 26, 4); if (Math.hypot(this.g.player.pos.x - x, this.g.player.pos.z - z) < 70) { this.g.audio.play('thud', p); this.g.cam.shake(.25); } this.g.adv.say(this.name(isPlot(m.what) ? m.to : m.what), t('land.wheelsDone', { name: this.e.name(A) }), 'gift'); this.f.settle.deed(1); this.e.save(); }
  offers(p: Vector3, add: Add) { if (this.s.move && this.body && Math.hypot(p.x - this.pos.x, p.z - this.pos.z) < 9) add(1.4, t('land.push'), () => { this.g.adv.reach(1.2); this.g.audio.play('neigh', this.pos); this.said = 6; this.g.ui.toast(t('land.pushed')); }); }
  tasks(): Task[] { const m = this.s.move; return m && this.path.length > 1 ? [{ id: 'wheels', title: this.name(m.what), text: t('land.wheelsTask'), n: Math.round(m.k * 10), of: 10, at: this.pos.add(V3(0, 9, 0)) }] : []; }
  update(dt: number, eye: Vector3, sky: boolean) {
    const m = this.s.move; if (!m) return; if (this.path.length < 2) { this.finish(); return; } this.said = Math.max(0, this.said - dt); m.k = Math.min(1, m.k + dt / this.all * (this.said ? 1.7 : 1)); if (m.k >= 1) { this.finish(); return; }
    const T = m.k * this.all, up = clamp(T / LIFT), dn = clamp((this.all - T) / LIFT), s = clamp((T - LIFT) * PACE, 0, this.length), ez = (u: number) => u * u * (3 - 2 * u), q = this.point(s), end = this.spot(m.to), start = this.path.length ? this.point(.1).yaw : m.from[2]; this.pos.set(q.x, rides(q.x, q.z), q.z); const near = !sky && Math.hypot(eye.x - q.x, eye.z - q.z) < 210; if (!near) { if (this.body?.all.isEnabled()) { this.body.all.setEnabled(false); this.body.house.setEnabled(false); this.f.horses.team(0, 2); KEYS.forEach(k => this.f.settle.folk.free(k)); } return; }
    const b = this.body ?? this.make(), go = up >= 1 && dn >= 1, turn = this.point(Math.min(this.length, s + 3)); if (!b.all.isEnabled()) { b.all.setEnabled(true); b.house.setEnabled(true); this.yaw = turn.yaw; } if (up < 1) this.yaw = start; else this.yaw += wrapPi((dn < 1 ? end[2] : turn.yaw) - this.yaw) * damp(dn < 1 ? 2 : 1.3, dt); const S = Math.sin(this.yaw), C = Math.cos(this.yaw), H = (u: number, v: number) => rides(q.x + u * C + v * S, q.z - u * S + v * C), y = (H(2.4, 3) + H(-2.4, 3) + H(2.4, -3) + H(-2.4, -3)) / 4, rise = Math.atan2(H(0, 3) - H(0, -3), 6), lean = Math.atan2(H(2.4, 0) - H(-2.4, 0), 4.8), rock = go ? .008 * Math.sin(G.time * 2.3) : 0;
    b.all.position.set(q.x, y, q.z); Quaternion.RotationYawPitchRollToRef(this.yaw, -rise, lean, b.all.rotationQuaternion!); const e = Math.min(ez(up), ez(dn)), hy = up < 1 ? m.from[2] + wrapPi(this.yaw - m.from[2]) * ez(up) : this.yaw; Quaternion.RotationYawPitchRollToRef(hy, -rise * e + rock, lean * e + rock * .7, b.house.rotationQuaternion!); b.house.position.set(q.x, y - .05 + 1.06 * e, q.z); b.all.setEnabled(e > .3); for (const w of b.wheels) w.rotation.x += go ? PACE * dt / .5 : 0; if (go && Math.random() < dt * 5) this.g.dust(V3(q.x - S * 3 + C * (Math.random() * 5 - 2.5), y, q.z - C * 3 - S * (Math.random() * 5 - 2.5)), 2, .8); if (go && this.f.ready('creak', 3.4) && Math.hypot(eye.x - q.x, eye.z - q.z) < 40) this.g.audio.play('ratchet', this.pos, .16);
    this.f.horses.team(e > .3 ? 2 : 0, 2, (i, a) => { const u = i ? .85 : -.85, v = 7.7, x = q.x + u * C + v * S, z = q.z - u * S + v * C; a.pos.set(x, Math.max(heightAt(x, z), rides(x, z) - .5), z); a.yaw = this.yaw; a.v = go ? PACE : 0; a.body.p.speed = a.v; }, dt, eye);
    if ((this.tick -= dt) < 0) { this.tick = .5; const col = this.g.world.col; if (this.wall) col.remove(this.wall); this.wall = col.circle(q.x, q.z, 3.1, y - 1, y + 9); }
    const wet = rides(q.x, q.z) > heightAt(q.x, q.z) + .1; if (wet) KEYS.forEach(k => this.f.settle.folk.free(k)); else if (Math.hypot(eye.x - q.x, eye.z - q.z) < 70) KEYS.forEach((k, i) => { const u = [2.4, -4.3, 4.3][i], v = [7.8, .5, -1.2][i], x = q.x + u * C + v * S, z = q.z - u * S + v * C, n = this.f.settle.folk.who(k, this.e.staff(i + 1, i === 1), x, z, this.yaw, true); if (n) n.post = { x: x + S * .8, z: z + C * .8, face: this.yaw, speed: go ? PACE + .5 : 1.5 }; });
  }
}
