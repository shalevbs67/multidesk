import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Life } from './index';
import type { Add, Task } from '../town/settlement';
import { LIFE, PORT, type Ware } from '../data/life';
import { aboard, inPort, ownsLook, payTrinkets, rollWeek, trinkets, waresOn } from '../quests/life';
import { waterLevel } from '../characters/player';
import { heightAt } from '../world/layout';
import { G } from '../rendering/globals';
import { Spr } from '../rendering/fx';
import { clamp, damp, smooth, V3, wrapPi } from '../core/math';
import { lines, t } from '../localization/he';
import type { Row } from '../ui/ui';
const J = LIFE.jetty, B = LIFE.berth, H = LIFE.hut, R = Math.random;
/** Down from the clouds, over the south end of the lake, and up again across the town. x, height over the lake, z. */
const DOWN = [[60, 95, -400], [30, 60, -330], [2, 30, -262], [-14, 9, -215], [-24, 0, -184], [B.x, 0, B.z]], UP = [[B.x, 0, B.z], [-30, 0, -118], [-16, 9, -92], [-2, 34, -40], [14, 78, 40], [30, 130, 170], [60, 190, 420]];
export const curve = (P: number[][], u: number, o: Vector3) => { const n = P.length - 1, x = clamp(u, 0, .9999) * n, i = x | 0, t = x - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)], f = (j: number) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); return o.set(f(0), f(1), f(2)); };
/** A small harbour on the lake. The barge stays for a few days of every week and brings other people and other goods each time. */
export class Port {
  private ship!: Mesh; private wl = 4.9; private go = 0; /** -1 coming, 1 leaving, 0 resting */ private way = 0; here = false; private at = V3(); private last = V3(); private yaw = 0; private roll = 0; private busy = false; private walls: { y0: number; y1: number }[] = []; private put = false;
  constructor(private l: Life) {}
  load() {
    const l = this.l, w = l.g.world; this.wl = waterLevel(-20, -150); const y = this.wl + .55, c = w.col; const m = l.put('jetty', J.x, J.z, J.ry, { y, far: 230 }); void m; const s = Math.sin(J.ry), k = Math.cos(J.ry), deck = (x: number, z: number) => { const u = (x - J.x) * k - (z - J.z) * s, v = (x - J.x) * s + (z - J.z) * k; return (Math.abs(u) < 1.55 && v > -1.1 && v < 13.5) || (Math.abs(u) < 4.2 && v > 13.1 && v < 16.2); }; c.platform({ x: J.x + 8, z: J.z, r: 12, h: (x, z) => (deck(x, z) ? y + .05 : null) }); const at = (u: number, v: number): [number, number] => [J.x + u * k + v * s, J.z - u * s + v * k]; for (const [u, v, r] of [[-3.4, 13.9, .3], [3.1, 14.0, .8], [-3.1, 15.2, .4]] as const) { const [x, z] = at(u, v); c.circle(x, z, r, y - 1, y + 2); }
    l.put('harbhut', H.x, H.z, H.ry, { far: 260 }); const hy = heightAt(H.x, H.z); c.circle(H.x, H.z, 2.35, hy - 2, hy + 5); this.ship = l.put('barge', B.x, B.z, 0, { y: this.wl, far: 900, live: true }); for (const z of [-4.4, 0, 4.4]) this.walls.push(c.circle(B.x, B.z + z, 2.5, -999, -998)); this.sync();
  }
  private solid(on: boolean) { for (const q of this.walls) { q.y0 = on ? this.wl - 4 : -999; q.y1 = on ? this.wl + 7 : -998; } }
  sync() { const l = this.l; this.way = 0; this.go = 0; this.here = inPort(l.day, G.hour); rollWeek(l.s, l.day); this.solid(this.here); this.ship.isVisible = this.here; this.at.set(B.x, 0, B.z); this.last.copyFrom(this.at); this.yaw = 0; l.c.folk.clear('port'); }
  get moving() { return this.way !== 0; } get spot() { return this.at; }
  private spots(i: number): [number, number, number] { const s = Math.sin(J.ry), k = Math.cos(J.ry), [u, v, f] = ([[.95, 15.1, -2.6], [-.6, 4.2, 1.9]] as const)[i]; return [J.x + u * k + v * s, J.z - u * s + v * k, J.ry + f]; }
  offers(p: Vector3, add: Add) {
    const l = this.l; if (!this.here || this.way) return; aboard(l.day).forEach((q, i) => { const n = l.c.folk.get('port' + i); if (n?.out && Math.hypot(p.x - n.pos.x, p.z - n.pos.z) < 2.6 && !this.busy) add(.3, t('prompt.talk', { name: t(`port.who.${q.id}.name`) }), () => void this.meet(i)); });
    const d = Math.min(...[-4.4, 0, 4.4].map(z => Math.hypot(p.x - B.x, p.z - B.z - z))); if (d < 5.4 && p.y > this.wl && !this.busy) add(1.2, t('port.trade'), () => void this.trade());
  }
  private async meet(i: number) { const l = this.l, g = l.g, u = aboard(l.day)[i], n = l.c.folk.get('port' + i), s = l.s.port, k = `port.who.${u.id}`, name = t(k + '.name'); if (!n || this.busy) return; this.busy = true; try { const known = s.met.includes(u.id); await l.c.chat(n, name, known ? [t(k + '.again')] : lines(k + '.text')); if (!known) { const id = await g.ui.choose(name, t(k + '.ask'), [{ id: 'a', icon: 'quest', name: t(k + '.a') }, { id: 'b', icon: 'quest', name: t(k + '.b') }]); if (!id) return; await l.c.chat(n, name, [t(`${k}.${id}End`)]); s.met.push(u.id); l.f.hearts(n.pos.add(V3(0, 1.8, 0)), 12, [2.2, 1.7, .8]); l.c.gift((['nectar', 'lure', 'shards'] as const)[(u.id.length + (id === 'a' ? 0 : 1)) % 3]); g.ui.toast(t('port.write')); l.c.deed(1); } } finally { this.busy = false; } }
  private name(w: Ware) { return w.kind === 'stencil' ? t('port.stencil', { name: t('stencil.' + w.what) }) : w.kind === 'wing' ? t('port.wing', { name: t('wing.' + w.what) }) : t('port.ware.' + w.id); }
  async trade() {
    const l = this.l, g = l.g, s = l.s; if (this.busy) return; this.busy = true; try { for (; ;) { const L: Row[] = waresOn(l.day).map(w => { const own = (w.kind === 'stencil' || w.kind === 'wing') && ownsLook(s, w.kind, w.what!), sold = s.port.bought.includes(w.id); return { id: w.id, icon: w.kind === 'stencil' || w.kind === 'wing' ? 'dragon' : w.kind === 'nectar' ? 'nectar' : w.kind === 'lure' ? 'water' : w.kind === 'part' ? 'strike' : 'air', name: this.name(w), desc: t('port.desc.' + w.kind), tag: own ? t('items.owned') : sold ? t('port.sold') : w.odd ? t('port.odd', { n: w.cost }) : t('items.cost', { n: w.cost }), off: own || sold }; }); const id = await g.ui.choose(t('port.shop'), t('port.shopSub', { n: g.adv.j.s.shards, m: trinkets(s) }), L, t('shop.close')); if (!id) return; const w = waresOn(l.day).find(x => x.id === id)!; if (w.odd ? !payTrinkets(s, w.cost) : !l.f.spend(w.cost)) { if (w.odd) { g.audio.play('deny'); g.ui.toast(t('port.few', { n: w.cost - trinkets(s) })); } continue; } g.audio.play('gift'); s.port.bought.push(w.id); if (w.kind === 'stencil' || w.kind === 'wing') { s.own.push(`${w.kind}_${w.what}`); g.ui.toast(this.name(w), t('port.toAtelier')); } else if (w.kind === 'seedcake') { s.crows.cakes += 2; g.ui.toast(t('port.cakes')); } else l.c.gift(w.kind); void g.saveTo('auto', true); } } finally { this.busy = false; }
  }
  task(): Task | null { return null; }
  update(dt: number, eye: Vector3, sky: boolean, open: boolean) {
    const l = this.l, g = l.g, m = this.ship, want = inPort(l.day, G.hour); if (!open) { m.isVisible = false; return; } if (want !== this.here && !this.way) { rollWeek(l.s, l.day); if (sky || l.f.away()) this.sync(); else { this.way = want ? -1 : 1; this.go = 0; this.solid(false); this.last.set(0, -999, 0); if (want) { g.ui.toast(t('port.coming')); g.audio.play('horn', undefined, .5); } else g.audio.play('horn', m.position, .8); l.c.folk.clear('port'); } }
    const sway = Math.sin(G.time * .8) * .02; if (this.way) {
      const T = this.way < 0 ? 34 : 30; this.go = Math.min(1, this.go + dt / T); const u = this.way < 0 ? 1 - Math.pow(1 - this.go, 1.9) : Math.pow(this.go, 1.8); curve(this.way < 0 ? DOWN : UP, u, this.at); const dx = this.at.x - this.last.x, dz = this.at.z - this.last.z, first = this.last.y < -900; if (Math.hypot(dx, dz) > 1e-3) { const near = this.way < 0 && this.go > .72 ? smooth(.72, 1, this.go) : 0, w = Math.atan2(dx, dz), a = near ? w + wrapPi(-w) * near : w, e = wrapPi(a - this.yaw); this.yaw = first ? a : wrapPi(this.yaw + e * damp(1.6, dt)); this.roll += (clamp(-e * .8, -.2, .2) - this.roll) * damp(2, dt); } this.last.copyFrom(this.at); const wet = this.at.y < .5; if (wet && R() < dt * 14) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), q = (R() < .5 ? 1 : -1) * 2.1; g.world.fx.emit({ p: V3(this.at.x + s * 6 + c * q, this.wl + .2, this.at.z + c * 6 - s * q), v: V3(c * q * .8, 1.3, -s * q * .8), life: 1, s0: .2, s1: .9, c: [.85, 1.15, 1.3], a: .5, spr: Spr.Puff, g: 4 }); if (R() < .3) g.world.water.ripple(this.at.x, this.at.z, 1); }
      m.isVisible = true; if (this.go >= 1) { this.here = this.way < 0; this.way = 0; this.roll = 0; this.solid(this.here); m.isVisible = this.here; if (this.here) { this.yaw = 0; g.audio.play('bell', V3(H.x, 9, H.z)); if (l.dist(B.x, B.z) < 150) g.adv.say(t('port.name'), t('port.landed'), 'chime'); } }
    } else m.isVisible = this.here; if (this.here || this.way) { m.position.set(this.at.x, this.wl + Math.max(0, this.at.y) + sway * 2, this.at.z); m.rotation.set(sway * .4 + (this.at.y > 1 ? Math.sin(G.time * .5) * .02 : 0), this.yaw, this.roll + sway); }
    if (!sky && G.night > .15) { const y = heightAt(H.x, H.z) + 5.2; if (Math.hypot(eye.x - H.x, eye.z - H.z) < 70) g.world.ambient.lights.push({ p: V3(H.x, y, H.z), r: 14, c: [1.7 * G.night, 1.1 * G.night, .5 * G.night] }); g.world.fx.sprite(H.x, y, H.z, 2.2, [2, 1.3, .5], .35 * G.night, Spr.Puff, 1); }
    if (sky || !this.here || this.way) return; const d = l.dist(J.x, J.z); if (d < 80) aboard(l.day).forEach((q, i) => { const [x, z, f] = this.spots(i), n = l.c.folk.who('port' + i, q, x, z, f); if (n && !n.talking && !l.s.port.met.includes(q.id) && d < 45) g.world.fx.sprite(n.pos.x, n.pos.y + 2.35 + .06 * Math.sin(G.time * 2 + i), n.pos.z, .42, [2.4, 1.8, .6], .95, Spr.Spark, 1); }); else if (d > 100) l.c.folk.clear('port'); void this.put; void PORT;
  }
}
