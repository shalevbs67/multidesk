import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from './index';
import { buffers, type Put } from '../world/instances';
import type { Platform } from '../world/collision';
import { closed, lay, middle, packWeave, steps, treadAt, type V, type Weave } from '../quests/frontier';
import { WEAVE_ELEMENTS, WEAVE_MAX, WEAVE_STEPS } from '../data/frontier';
import { energy, Spr, Strip } from '../rendering/fx';
import { G } from '../rendering/globals';
import { clamp, damp, V3 } from '../core/math';
import { t } from '../localization/he';
import type { Row } from '../ui/ui';
const TINT: Record<string, [number, number, number]> = { earth: [1.7, 1.15, .5], air: [.9, 1.7, 1.6], water: [.4, 1.2, 1.9], fire: [2.4, 1, .3] }, COST = 20;
interface Live { w: Weave; L: V[]; m: Mesh[]; put: Put[]; posts: Put[]; plat: Platform[]; t: number; dome: Mesh | null; c: V; hot: Float32Array }
/** The founder's own way of building: walk, leap or fly, and the trail behind becomes a road made of the chosen element. A trail that returns to its start grows a pavilion. */
export class Loom {
  live: Live[] = []; /** the trail being drawn */ on: { e: number; T: V[]; len: number } | null = null; private strip: Strip; private spun = 0; private step = -1; private sled = V3(); private bounce = 0;
  constructor(private f: Frontier) { this.strip = new Strip(f.g.stage, energy(f.g.stage, 'halo'), 60, 2); }
  private el(e: number) { return WEAVE_ELEMENTS[e]; }
  // ---------------------------------------------------------------- what the player does
  async open() {
    const f = this.f, g = f.g; if (this.on) { this.tie(); return; } if (f.away() || g.player.state === 'carried') { g.audio.play('deny'); g.ui.toast(t('weave.where')); return; } const n = f.s.weaves.length, R: Row[] = WEAVE_ELEMENTS.map(e => ({ id: e, icon: e, name: t(`weave.${e}.name`), desc: t(`weave.${e}.desc`), off: n >= WEAVE_MAX }));
    if (n) R.push({ id: 'undo', icon: 'close', name: t('weave.undo'), desc: t('weave.undoDesc') }); const id = await g.ui.choose(t('weave.title'), t(n >= WEAVE_MAX ? 'weave.full' : 'weave.sub', { n, all: WEAVE_MAX }), R); if (!id) return; if (id === 'undo') { this.unravel(n - 1); return; }
    if (g.caster.energy < COST) { g.caster.onFail('energy'); return; } g.caster.energy -= COST; this.on = { e: WEAVE_ELEMENTS.indexOf(id as 'earth'), T: [], len: 0 }; this.spun = 0; g.audio.play('charge', g.player.pos); g.ui.toast(t('weave.go'));
  }
  /** Ends the trail and lets it take shape. */
  tie() { const f = this.f, g = f.g, o = this.on; this.on = null; this.strip.hide(); if (!o) return; const L = lay(o.T, (x, z) => { const h = g.world.col.ground(x, z, -1e3, 0); return h > -90 ? h : -1e3; }); if (L.length < 4) { g.audio.play('deny'); g.ui.toast(t('weave.short')); g.caster.energy = Math.min(100, g.caster.energy + COST); return; } const w = packWeave(o.e, L); f.s.weaves.push(w); this.build(w, false); g.audio.play(o.e === 0 ? 'earth_rise' : o.e === 1 ? 'air_cast' : o.e === 2 ? 'water_cast' : 'fire_cast', V3(...L[0])); g.audio.play('chime'); g.ui.toast(t(`weave.${this.el(o.e)}.name`), t(w.dome ? 'weave.dome' : 'weave.done', { n: Math.round(L.length * 1.5) })); g.cam.shake(.25); void g.saveTo('auto', true); }
  drop() { this.on = null; this.strip.hide(); }
  unravel(i: number) { const l = this.live[i]; if (!l) return; this.f.s.weaves.splice(i, 1); this.live.splice(i, 1); for (const p of l.L) for (let k = 0; k < 4; k++) this.f.g.world.fx.emit({ p: V3(...p).add(V3((Math.random() - .5) * 1.4, .1, (Math.random() - .5) * 1.4)), v: V3((Math.random() - .5), 1 + Math.random() * 1.5, (Math.random() - .5)), life: 1.4, s0: .12, s1: .01, c: TINT[this.el(l.w.e)], add: 1, spr: Spr.Spark, turb: 2 }); this.clear(l); this.f.g.audio.play('air_gather'); this.f.g.ui.toast(t('weave.undone')); void this.f.g.saveTo('auto', true); }
  // ---------------------------------------------------------------- bodies
  sync() { this.drop(); this.live.forEach(l => this.clear(l)); this.live = []; for (const w of this.f.s.weaves) this.build(w, true); }
  private clear(l: Live) { const w = this.f.g.world; for (const m of [...l.m, l.dome]) if (m) { w.stage.uncast(m); m.dispose(); } for (const p of l.plat) { const i = w.col.platforms.indexOf(p); if (i >= 0) w.col.platforms.splice(i, 1); } }
  private build(w: Weave, instant: boolean) {
    const f = this.f, W = f.g.world, L = steps(w), n = L.length, put: Put[] = L.map((p, i) => { const a = L[Math.max(i - 1, 0)], b = L[Math.min(i + 1, n - 1)], dx = b[0] - a[0], dz = b[2] - a[2], q = i * 12.9898, j = Math.sin(q) * 43758.5 % 1; return { x: p[0], y: p[1], z: p[2], ry: Math.atan2(dx, dz), rx: -Math.atan2(b[1] - a[1], Math.hypot(dx, dz) || 1), s: 1 + j * .04, rz: w.e === 1 ? j * .05 : 0 }; });
    const mk = (name: string, P: Put[]) => { const m = f.pack.clone(name, W.mats.prop), b = buffers(P); m.thinInstanceSetBuffer('matrix', b.m, 16, false); m.thinInstanceSetBuffer('color', b.c, 4, true); m.thinInstanceRefreshBoundingInfo(false); W.stage.cast(m); W.stage.range(m, 0, 420); return m; }, posts: Put[] = []; if (w.e === 0 || w.e === 3) L.forEach((p, i) => { if (i % 4 !== 1) return; const g = W.col.ground(p[0], p[2], p[1] - 1.2, 0), d = p[1] - g; if (d > 1.1 && d < 26) posts.push({ x: p[0], y: g - .4, z: p[2], sy: (d + .3) / 2, sx: 1.1, sz: 1.1, ry: put[i].ry }); });
    const l: Live = { w, L, m: [mk('w_' + this.el(w.e), put)], put, posts, plat: [], t: instant ? 99 : 0, dome: null, c: middle(L), hot: new Float32Array(n) }; if (posts.length) l.m.push(mk('w_post', posts)); const r = Math.max(...L.map(p => Math.hypot(p[0] - l.c[0], p[2] - l.c[2]))) + 2; l.plat.push(W.col.platform({ x: l.c[0], z: l.c[2], r, h: (x, z, top) => treadAt(L, x, z, top)?.y ?? null }));
    if (w.dome) { const d = l.dome = f.pack.clone('w_dome', W.mats.prop), s = clamp((r - 2) / 3.4, .9, 1.7), T = TINT[this.el(w.e)], y = Math.max(l.c[1], W.col.ground(l.c[0], l.c[2], l.c[1] + 2, 0) + .1), g = W.col.ground(l.c[0], l.c[2], y - .3, 0); d.position.set(l.c[0], y, l.c[2]); d.scaling.setAll(s); l.c[1] = y; W.stage.cast(d); const F = y + .32 * s, rr = 2.9 * s; l.plat.push(W.col.platform({ x: l.c[0], z: l.c[2], r: rr, h: (x, z, top) => (Math.hypot(x - l.c[0], z - l.c[2]) < rr && F <= top ? F : null) })); if (y - g > 1.4 && g > -90) { l.posts.push(...[0, 1, 2, 3].map(k => ({ x: l.c[0] + Math.cos(k * 1.571 + .78) * rr * .6, y: g - .4, z: l.c[2] + Math.sin(k * 1.571 + .78) * rr * .6, sy: (y - g + .5) / 2, sx: 1.3, sz: 1.3 }))); const m = mk('w_post', l.posts); if (l.m[1]) { W.stage.uncast(l.m[1]); l.m[1].dispose(); } l.m[1] = m; } void T; }
    this.live.push(l); this.pose(l);
  }
  /** Steps arrive one after another, each with a small overshoot, like beads pulled along a thread. */
  private pose(l: Live) { const k = (i: number) => { const u = clamp((l.t - i * .045) / .5); return u >= 1 ? 1 : u <= 0 ? .001 : 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2; }, e = l.w.e, P = l.put.map((p, i) => ({ ...p, s: (p.s ?? 1) * k(i), y: p.y - (e === 0 ? (1 - k(i)) * 2 : 0) - (l.hot[i] > .01 && e === 1 ? l.hot[i] * .22 : 0) + (e === 1 ? Math.sin(G.time * 1.3 + i * .7) * .03 : 0) })); l.m[0].thinInstanceSetBuffer('matrix', buffers(P).m, 16, false); if (l.m[1] && l.t < 6) l.m[1].thinInstanceSetBuffer('matrix', buffers(l.posts.map((p, i) => ({ ...p, sy: (p.sy ?? 1) * Math.min(1, k(i * 4 + 6)) }))).m, 16, false); if (l.dome) { const u = clamp((l.t - l.put.length * .045) / .9), q = 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2, s = clamp((l.plat[0].r - 2) / 3.4, .9, 1.7); l.dome.scaling.setAll(Math.max(.001, s * (l.t > 90 ? 1 : q))); } }
  // ---------------------------------------------------------------- frame
  update(dt: number) {
    const g = this.f.g, P = g.player, fx = g.world.fx, riding = P.state === 'riding', p = riding ? g.dragon.pos : P.pos, eye = g.stage.camera.position, o = this.on;
    if (o) {
      const c = TINT[this.el(o.e)], T = o.T, q: V = [p.x, p.y + (riding ? .4 : .05), p.z], a = T[T.length - 1]; if (this.f.away() || P.state === 'carried') { this.tie(); return; } if (!a || Math.hypot(q[0] - a[0], q[1] - a[1], q[2] - a[2]) > .55) { if (a) o.len += Math.hypot(q[0] - a[0], q[2] - a[2]); T.push(q); } this.spun += dt;
      const S = [...T, q]; this.strip.set((k, out) => { const u = k * (S.length - 1), i = Math.min(S.length - 2, u | 0), v = u - i; out.set(S[i][0] + (S[i + 1][0] - S[i][0]) * v, S[i][1] + (S[i + 1][1] - S[i][1]) * v + .25 + Math.sin(u * 1.1 + G.time * 3) * .05, S[i][2] + (S[i + 1][2] - S[i][2]) * v); }, () => .055, k => .6 * Math.min(1, (1 - k) * 9), .2, V3(0, 1, 0)); if (S.length < 3) this.strip.hide();
      for (let i = 0; i < 2; i++) fx.emit({ p: V3(q[0], q[1] + .3 + Math.random() * .7, q[2]), v: V3((Math.random() - .5) * 1.4, .3, (Math.random() - .5) * 1.4), life: 1, s0: .12, s1: .01, c, add: 1, spr: Spr.Spark, turb: 2 }); for (let i = 0; i < T.length; i += 5) if (Math.random() < dt * 3) fx.emit({ p: V3(...T[i]).add(V3(0, .25, 0)), v: V3(0, .4, 0), life: 1.1, s0: .1, s1: .01, c, add: 1, spr: Spr.Spark }); if (T.length > 14 && closed(lay(T, () => -1e3))) fx.sprite(T[0][0], T[0][1] + .15, T[0][2], 2.4, c, .8, Spr.Rune, 1, G.time, true); if (o.len > (WEAVE_STEPS - 1) * 1.5) { this.tie(); return; }
    }
    this.bounce = Math.max(0, this.bounce - dt); let under: { l: Live; i: number } | null = null; for (const l of this.live) {
      const near = Math.hypot(l.c[0] - eye.x, l.c[2] - eye.z) < l.plat[0].r + 90, was = l.t; l.t += dt; const c = TINT[this.el(l.w.e)]; if (l.t < 6) for (let i = 0; i < l.L.length; i++) if (was < i * .045 && l.t >= i * .045) { for (let k = 0; k < 5; k++) fx.emit({ p: V3(...l.L[i]).add(V3((Math.random() - .5) * 1.4, .1, (Math.random() - .5) * 1.4)), v: V3((Math.random() - .5) * 2, 1.4 + Math.random() * 2, (Math.random() - .5) * 2), life: .9, s0: .14, s1: .01, c, add: 1, spr: Spr.Spark, drag: 1.5 }); if (i % 3 === 0) g.audio.play('bead', V3(...l.L[i]), .6 + i * .01); }
      if (near && P.state === 'foot' && P.onGround && !this.f.away()) { const q = treadAt(l.L, P.pos.x, P.pos.z, P.pos.y + .3); if (q && Math.abs(q.y - P.pos.y) < .35) under = { l, i: q.i }; } let moving = l.t < 6 || (l.w.e === 1 && near); for (let i = 0; i < l.hot.length; i++) if (l.hot[i] > .001) { l.hot[i] *= 1 - damp(l.w.e === 3 ? .5 : 5, dt); moving = true; if (l.w.e === 3 && l.hot[i] > .1) fx.sprite(l.L[i][0], l.L[i][1] + .08, l.L[i][2], 1.7, [2.2, .8, .2], l.hot[i] * .55, Spr.Ember, 1, i, true); } if (moving) this.pose(l);
      if (near && l.dome) g.world.ambient.lights.push({ p: V3(l.c[0], l.c[1] + 2.4, l.c[2]), r: 9, c: c.map(v => v * (.25 + G.night * .5)) }); if (near && G.night > .3) for (let i = 2; i < l.L.length; i += 9) if (Vector3.DistanceSquared(V3(...l.L[i]), P.pos) < 900) g.world.ambient.lights.push({ p: V3(l.L[i][0], l.L[i][1] + .8, l.L[i][2]), r: 5, c: c.map(v => v * .4 * G.night) });
    }
    // what each road does to the one who walks it
    if (under) { const { l, i } = under, e = l.w.e, j = l.L[Math.min(i + 1, l.L.length - 1)], a = l.L[i], dx = j[0] - a[0], dz = j[2] - a[2], n = Math.hypot(dx, dz) || 1, v = P.vel; if (i !== this.step) { this.step = i; l.hot[i] = 1; if (e === 1 || e === 3) g.audio.play(e === 1 ? 'bead' : 'step_stone', P.pos, .4); }
      if (e === 1) { P.spring = 1.5; this.bounce = .3; }
      else if (e === 2) { const m = (v.x * dx + v.z * dz) / n; if (Math.abs(m) > 1.2) { const s = Math.sign(m) * 13.5, slope = (j[1] - a[1]) / n; this.sled.set(dx / n * s, 0, dz / n * s); const k = damp(slope * Math.sign(m) > .2 ? 1.3 : 2.8, dt); v.x += (this.sled.x - v.x) * k * 1.9; v.z += (this.sled.z - v.z) * k * 1.9; if (Math.random() < dt * 30) fx.emit({ p: P.pos.add(V3((Math.random() - .5) * .5, .06, (Math.random() - .5) * .5)), v: V3(-v.x * .15, 1.1, -v.z * .15), life: .6, s0: .09, s1: .02, c: [.8, 1.3, 1.6], spr: Spr.Drop, g: 5 }); } }
      else if (e === 3) g.caster.energy = Math.min(100, g.caster.energy + 9 * dt); } else { this.step = -1; if (this.bounce > 0 && P.state === 'foot' && P.vel.y > 8) { this.bounce = 0; for (let k = 0; k < 14; k++) { const q = k / 14 * 6.28; fx.emit({ p: P.pos.clone(), v: V3(Math.cos(q) * 3, .3, Math.sin(q) * 3), life: .7, s0: .25, s1: .7, c: [.95, 1, 1], a: .4, spr: Spr.Puff, drag: 3 }); } } }
    for (const l of this.live) if (l.dome && Math.hypot(l.c[0] - P.pos.x, l.c[2] - P.pos.z) < 3 && Math.abs(P.pos.y - l.c[1]) < 2) g.caster.energy = Math.min(100, g.caster.energy + 14 * dt);
  }
  /** The road whose end the founder is standing at. */
  at(p: Vector3) { return this.live.findIndex(l => l.t > 4 && [l.L[0], l.L[l.L.length - 1]].some(q => Math.hypot(q[0] - p.x, q[2] - p.z) < 1.3 && Math.abs(q[1] - p.y) < 1.2)); }
}
