import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from '../frontier';
import type { Task } from '../town/settlement';
import { LOADS } from '../data/home';
import { DEPOT } from '../data/orders';
import { Line } from '../craft/rope';
import { haul, type Load, newLoad } from '../quests/rope';
import { heightAt } from '../world/layout';
import { later } from '../world/vegetation';
import { Spr } from '../rendering/fx';
import { G } from '../rendering/globals';
import { V3 } from '../core/math';
import { t } from '../localization/he';
const ROPE = 8.5, A_DAY = 6, STORE = '~store', TIMBER = 6, HOURS = 4;
/** Beams and ready roofs wait outside the village while something is being built. A ridden dragon takes them on a rope, and the work goes faster for every load that is set down at the site. */
export class Haul {
  private m: Mesh | null = null; private q: Load | null = null; private eye = 1.8; private line: Line | null = null; tied = false; private gone = 0; private told = false;
  constructor(private f: Frontier) {}
  static reserve() { for (const [x, z] of LOADS) later.push({ x, z, r: 5, on: true }); }
  private get day() { return Math.floor((this.f.s.met.haul ?? 0) / 10) === this.f.s.day ? (this.f.s.met.haul ?? 0) % 10 : 0; }
  /** Building sites that could use a load. */
  places(): { id: string; p: Vector3 }[] { return [...this.f.settle.sites, ...this.f.crews.sites, ...this.f.land.sites].map(l => ({ id: l.id, p: l.m.position })); }
  /** Where a load may go: a building site, and when nothing is being built, the store of the village. */
  private sites() { const L = this.places(); return L.length ? L : [{ id: STORE, p: V3(DEPOT[0], heightAt(DEPOT[0], DEPOT[1]), DEPOT[1]) }]; }
  /** Who carries: the dragon in the air, or the airship under the founder's hand. */
  private get lift(): { pos: Vector3; yaw: number } | null { const f = this.f, g = f.g, D = g.dragon, S = f.ship; if (S.helm) return { pos: this.hook.set(S.pos.x, S.pos.y - 4.4, S.pos.z), yaw: S.yaw }; return g.player.state === 'riding' && D.drive.air > 0 ? D : null; } private hook = V3(); private last = V3(); private get away() { return this.f.away() && !this.f.ship.helm; }
  /** The load, for the page of works. */
  get at() { return this.q && this.open ? V3(this.q.x, this.q.y + 3, this.q.z) : null; }
  get open() { const f = this.f; return f.on && f.past() && f.settle.open && !this.away && this.day < A_DAY; }
  reset() { this.untie(); if (this.m) { this.f.g.stage.uncast(this.m); this.m.dispose(); } this.m = null; this.q = null; this.gone = 0; }
  private lay() { const f = this.f, n = this.f.s.day * 3 + this.day, [x, z] = LOADS[n % 2], roof = n % 3 === 2; this.eye = roof ? 2.1 : 1.8; this.q = newLoad(x, heightAt(x, z), z, n); this.m = f.life.put(roof ? 'y_roof' : 'y_beams', x, z, n, { pack: f.parts, far: 230 }); }
  private untie() { this.tied = false; this.line?.drop(); this.line = null; this.f.g.player.burden = 1; }
  private site() { const q = this.q; if (!q) return null; let b: { id: string; p: Vector3 } | null = null, d = 1e9; for (const s of this.sites()) { const k = Math.hypot(s.p.x - q.x, s.p.z - q.z); if (k < d) { d = k; b = s; } } return b && { ...b, d }; }
  /** Offers while riding in the air. */
  get prompt(): { text: string; run: () => void } | null {
    const D = this.lift, q = this.q; if (!q || !D || this.gone) return null; if (this.tied) { const s = this.site(), over = s && s.d < 10 && q.y - heightAt(q.x, q.z) < 16; return { text: t(over ? 'haul.set' : 'haul.free'), run: () => this.set(over ? s!.id : null) }; }
    const h = Math.hypot(D.pos.x - q.x, D.pos.z - q.z), y = D.pos.y - q.y; return h < 9 && y > .5 && y < 13 ? { text: t('haul.tie'), run: () => this.tie() } : null;
  }
  private tie() { const g = this.f.g, q = this.q!; this.tied = true; this.line = new Line(this.f.parts, g.world.mats.prop); g.player.burden = .78; q.vx = q.vz = 0; g.audio.play('ratchet', V3(q.x, q.y, q.z)); g.ui.toast(t('haul.name'), t('haul.on')); }
  private set(id: string | null) {
    const f = this.f, g = f.g, q = this.q!; this.untie(); g.audio.play('air_gather', V3(q.x, q.y, q.z)); if (!id) { g.ui.toast(t('haul.off')); return; } this.gone = 1e-3; if (id === STORE) f.supply.put('wood', TIMBER); const n = this.day + 1; f.s.met.haul = f.s.day * 10 + n; this.aid(id, HOURS); f.pay(6); g.ui.toast(t('haul.name'), t(n >= A_DAY ? 'haul.last' : id === STORE ? 'haul.stored' : 'haul.done')); f.settle.track === 'haul' && (f.settle.track = null); void g.saveTo('auto', true);
  }
  /** Hours off the work at one site, never the last moment of it. */
  aid(id: string, h: number) { const f = this.f, C = f.crews.s.work, S = f.settle.s.lots; if (C?.begun && C.id === id) C.left = Math.max(.05, C.left - h); else if (id[0] === 'L') f.land.aid(h); else if (S[id] > 0) S[id] = Math.max(.05, S[id] - h); }
  task(): Task | null { if (!this.open || !this.q || this.gone) return null; const s = this.site(), p = this.tied && s ? s.p : this.q; return { id: 'haul', title: t('haul.name'), text: t(this.tied ? 'haul.toSite' : 'haul.todo'), n: this.day, of: A_DAY, at: V3(p.x, p.y + 6, p.z) }; }
  get aim() { const s = this.tied ? this.site() : null; return s ? s.p.add(V3(0, 9, 0)) : null; }
  update(dt: number) {
    const f = this.f, g = f.g, P = g.player, D = this.lift, q = this.q; if (!q) { if (this.open) this.lay(); return; } const air = !!D, m = this.m!; if (this.away) { if (this.tied) this.untie(); return; }
    if (this.tied && !air) { this.untie(); if (!this.told) { this.told = true; g.ui.toast(t('haul.off')); } } if (!this.tied && !this.gone && !this.open && q.on) { this.reset(); return; }
    const move = this.tied || !q.on || Math.abs(q.vx) + Math.abs(q.vz) > .05; if (move) { const free = !this.tied, L = D?.pos ?? this.last; this.last.copyFrom(L); if (free) { q.vy = Math.max(q.vy, -6.5); q.vx *= 1 - dt * 1.5; q.vz *= 1 - dt * 1.5; } haul(q, L.x, L.y + .3, L.z, free ? 1e6 : ROPE, this.eye, dt, (x, z, y) => Math.max(-1e3, g.world.col.ground(x, z, y + .6, .5)), 4); if (q.y < -90) { this.reset(); return; } const was = m.position.y; m.position.set(q.x, q.y, q.z); if (D && this.tied) { const s = Math.sin(D.yaw - q.yaw), c = Math.atan2(s, Math.cos(D.yaw - q.yaw)); q.yaw += c * Math.min(1, dt * .8); } const lx = L.x - q.x, ly = Math.max(1, L.y - q.y), lz = L.z - q.z, k = this.tied && !q.on ? .9 : 0, sy = Math.sin(q.yaw), cy = Math.cos(q.yaw); m.rotation.set(Math.atan2(lx * sy + lz * cy, ly) * k, q.yaw, -Math.atan2(lx * cy - lz * sy, ly) * k); if (free && q.on && was - q.y > .02) { g.audio.play('thud', m.position); g.dust(m.position, 16, 2.4); } }
    if (D && this.tied) { this.line!.set([D.pos.x, D.pos.y + .5, D.pos.z], [q.x, q.y + this.eye, q.z], ROPE); if (Math.random() < dt * 1.5) g.world.fx.emit({ p: V3(q.x, q.y + .4, q.z), v: V3(0, -.6, 0), life: 1, s0: .06, s1: .02, c: [.8, .6, .35], spr: Spr.Petal, g: 4 }); }
    // set down at the site: the builders take it in
    if (this.gone && q.on) { this.gone += dt; if (this.gone > 5) { g.dust(m.position, 20, 3); this.reset(); } } if (!this.tied && !this.gone && !f.away() && P.state === 'foot' && this.open && f.ready('haul', 900) && G.hour > 8 && G.hour < 17) g.ui.toast(t('haul.name'), t('haul.wait'));
  }
}
