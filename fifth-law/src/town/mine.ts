import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Add, Settlement } from './settlement';
import { GATES, LOTS, MINE, ORE_MAX, ORES, type Up, UPS, VEINS } from '../data/settle';
import { affords, assign, crewMax, crewNow, deepen, dig, stands, upCost, upgrade } from '../quests/settle';
import { loadModel } from '../core/assets';
import { Pack } from '../world/instances';
import { heightAt } from '../world/layout';
import { Spr } from '../rendering/fx';
import { G } from '../rendering/globals';
import { damp, V3 } from '../core/math';
import { t } from '../localization/he';
import type { Row } from '../ui/ui';
import { ACT } from './folk';
const R = Math.random, GLOW = [[.9, .8, .65], [1.7, .75, .3], [.7, 1.2, 2.4]], NAMES = ['v_stone', 'v_iron', 'v_star'], ICONS = ['earth', 'act', 'gem'], UP_ICON: Record<Up, string> = { town: 'tower', home: 'home', ship: 'ship', sword: 'strike' };
/** The mine under the northern cliff: a hall in three layers, townspeople at work, and what their finds are good for. */
export class Mine {
  inside = false; private hall: Mesh | null = null; private veins: { m: Mesh; k: number }[] = []; private bars: { m: Mesh[]; c: { y0: number; y1: number } }[] = []; private pick: Mesh | null = null; private picks: Mesh[] = []; private swing: { i: number; t: number; hits: number } | null = null; private ashore = V3(); private loading: Promise<void> | null = null; private crew: string[] = [];
  constructor(private c: Settlement) {}
  private get door() { return V3(MINE.x, MINE.y, MINE.z + 7.4); } private get desk() { return V3(MINE.x - 4.3, MINE.y, MINE.z + 4.6); }
  get shore() { return this.ashore; }
  /** The walls and floor; the pictures arrive with the first visit. */
  build() {
    const w = this.c.g.world, { x, y, z } = MINE; w.col.platform({ x, z: z - 11, r: 26, h: (a, b) => Math.abs(a - x) < 9.5 && b < z + 10 && b > z - 32 ? y : null }); const b = (cx: number, cz: number, hx: number, hz: number, h = 9) => w.col.box(x + cx, z + cz, hx, hz, 0, y - 5, y + h); b(-8.6, -11, 1.2, 21); b(8.6, -11, 1.2, 21); b(0, 9.4, 9, .8); b(0, -30.4, 9, 1); b(-4.3, 4.6, 1.05, .65, 1.2); w.col.circle(x, z - 1, .95, y - 1, y + 1.4); w.col.circle(x, z - 13, .95, y - 1, y + 1.4);
    for (const g of GATES) this.bars.push({ m: [], c: w.col.box(x, z + g.z, 8, .35, 0, -999, -998) });
  }
  private load() { return this.loading ??= (async () => { const C = this.c, w = C.g.world, st = C.g.stage, P = new Pack(st, await loadModel(st, 'mine.glb', null)), prop = w.mats.prop, put = (m: Mesh, a: number, b: number, ry = 0, s = 1, h = 0) => { m.position.set(MINE.x + a, MINE.y + h, MINE.z + b); m.rotation.y = ry; m.scaling.setAll(s); m.alwaysSelectAsActiveMesh = true; m.setEnabled(false); w.stage.cast(m); return m; }; this.hall = put(P.clone('minehall', prop), 0, 0); this.veins = VEINS.map(([a, b, l]) => ({ m: put(P.clone(NAMES[l], prop), a, b, a > 0 ? -Math.PI / 2 : Math.PI / 2), k: 1 })); GATES.forEach((g, i) => { for (let k = 0; k < 7; k++) { const u = (k - 3) * 1.55; this.bars[i].m.push(put(C.pack.clone('boulder', prop), u, g.z + (k % 2 ? .3 : -.2), k * 1.7, 1.05 + (k % 3) * .16)); if (k < 5) this.bars[i].m.push(put(C.pack.clone('boulder', prop), (k - 2) * 1.6, g.z, k * 2.3, .95, 1.35)); } }); this.pick = C.pack.clone('pick@tool', prop); this.pick.setEnabled(false); this.pick.alwaysSelectAsActiveMesh = true; w.stage.cast(this.pick); for (let i = 0; i < 4; i++) { const m = C.pack.clone('pick@tool', prop); m.setEnabled(false); w.stage.cast(m); this.picks.push(m); } })(); }
  reset() { if (this.inside) this.show(false); this.swing = null; this.pick?.setEnabled(false); }
  private show(on: boolean) { const C = this.c, g = C.g, s = C.s.mine; this.inside = on; this.hall?.setEnabled(on); this.veins.forEach(v => v.m.setEnabled(on)); this.bars.forEach((b, i) => { const shut = on && s.depth <= i; b.m.forEach(m => m.setEnabled(shut)); b.c.y0 = shut ? MINE.y - 1 : -999; b.c.y1 = shut ? MINE.y + 6 : -998; }); g.world.outside = !on; g.cam.limit = on ? 4.2 : 11; if (!on) { this.crew.forEach(k => C.folk.free(k)); this.crew = []; this.picks.forEach(m => m.setEnabled(false)); } else C.folk.clear('~'); }
  private async pass(fn: () => void) { const g = this.c.g; g.busy = true; await g.ui.fade(async () => { await this.load(); fn(); g.cam.mode = 'third'; g.cloak.reset(); }); g.busy = false; }
  async enter() { const g = this.c.g, P = g.player; this.ashore.copyFrom(P.pos); await this.pass(() => { this.show(true); P.teleport(V3(MINE.x, MINE.y, MINE.z + 5.6)); P.safe.copyFrom(this.ashore); P.yaw = g.cam.yaw = Math.PI; g.cam.pitch = .14; g.cam.snap(P.pos.add(V3(0, 1.5, 0))); }); g.ui.toast(t('mine.name'), t('mine.first')); }
  async leave() { const g = this.c.g, P = g.player; this.stop(); await this.pass(() => { this.show(false); P.teleport(this.ashore.clone()); P.yaw = g.cam.yaw = LOTS.mine.ry; g.cam.snap(P.pos.add(V3(0, 1.5, 0))); }); }
  drop() { if (this.inside) { this.stop(); this.show(false); } }
  /** Nearest vein that may be worked now. */
  private vein(p: Vector3) { const s = this.c.s; let b = -1, best = 2.7; VEINS.forEach(([a, z, l], i) => { const d = Math.hypot(p.x - MINE.x - a, p.z - MINE.z - z); if (l <= s.mine.depth && s.mine.dug[i] !== this.c.day && d < best) { best = d; b = i; } }); return b; }
  offers(p: Vector3, add: Add) {
    const C = this.c, s = C.s; if (!this.inside) { if (!stands(s, 'mine')) return; const L = LOTS.mine, x = L.x + Math.sin(L.ry) * 1.6, z = L.z + Math.cos(L.ry) * 1.6; if (Math.hypot(p.x - x, p.z - z) < 3) add(.4, t('mine.enter'), () => void this.enter()); return; }
    if (this.swing) return; const d = (q: Vector3) => Math.hypot(p.x - q.x, p.z - q.z); if (d(this.door) < 2.4) add(.5, t('mine.leave'), () => void this.leave()); if (d(this.desk) < 2.4) add(.6, t('mine.desk'), () => void this.table()); const v = this.vein(p); if (v >= 0) add(.8, t('mine.dig', { name: t('ore.' + ORES[VEINS[v][2]]) }), () => this.begin(v));
    const g = GATES[s.mine.depth]; if (g && Math.abs(p.z - MINE.z - g.z) < 2.8) add(1, t('mine.open'), () => { if (!deepen(s)) { C.g.audio.play('deny'); C.g.ui.toast(t('mine.need', { list: this.price(g.cost) })); return; } const b = this.bars[s.mine.depth - 1]; b.c.y0 = -999; b.c.y1 = -998; for (const m of b.m) { C.sparks(m.position.clone(), GLOW[s.mine.depth], 8, 2); C.g.dust(m.position, 6, 2); m.setEnabled(false); } C.g.audio.play('earth_rise'); C.g.cam.shake(.6); C.g.adv.say(t(`mine.layer.l${s.mine.depth}`), t('mine.opened'), 'gift'); C.deed(1); });
  }
  private price(c: readonly number[]) { return ORES.map((o, i) => (c[i] ? `${c[i]} ${t('ore.' + o)}` : '')).filter(Boolean).join(', '); }
  private stock() { const o = this.c.s.mine.ore; return ORES.map((k, i) => `${t('ore.' + k)} ${o[i]}`).join(' · '); }
  /** The foreman's table: who works where, and what the finds become. */
  private async table() {
    const C = this.c, g = C.g, s = C.s, M = s.mine; for (; ;) {
      const L: Row[] = ORES.map((o, i) => ({ id: 'w' + i, icon: ICONS[i], name: t('mine.workers', { name: t('ore.' + o) }), desc: t(i > M.depth ? 'mine.shut' : crewNow(s) < crewMax(s) ? 'mine.more' : M.crew[i] ? 'mine.less' : 'mine.nobody'), tag: `${M.crew[i]}`, off: i > M.depth || (!M.crew[i] && crewNow(s) >= crewMax(s)) })); for (const k of Object.keys(UPS) as Up[]) { const c = upCost(s, k); L.push({ id: k, icon: UP_ICON[k], name: t(`up.${k}.name`), desc: c ? `${t(`up.${k}.desc`)} ${this.price(c)}` : t('up.full'), tag: M.up[k] ? t('quarter.level', { n: M.up[k] }) : '', off: !c || !affords(s, c), on: !!c && affords(s, c) }); }
      const id = await g.ui.choose(t('mine.desk'), `${this.stock()}. ${t('mine.crew', { n: crewNow(s), m: crewMax(s) })}`, L, t('shop.close')); if (!id) return; if (id[0] === 'w' && id.length === 2) { const i = +id[1]; if (crewNow(s) < crewMax(s)) assign(s, i, M.crew[i] + 1); else assign(s, i, 0); this.men(); g.audio.play('ui'); continue; } if (upgrade(s, id as Up)) { g.audio.play('gift'); g.adv.say(t(`up.${id}.name`), t(`up.${id}.done`), ''); void g.saveTo('auto', true); }
    }
  }
  private begin(i: number) { const P = this.c.g.player, [a, b] = VEINS[i]; this.swing = { i, t: 0, hits: 0 }; P.lock = 1; P.face = Math.atan2(MINE.x + a - P.pos.x, MINE.z + b - P.pos.z); if (this.pick) { this.pick.parent = this.c.g.hero.model.joints.handR; this.pick.position.set(-.045, -.065, .01); this.pick.rotation.set(Math.PI / 2, 0, 0); this.pick.setEnabled(true); } }
  private stop() { if (!this.swing) return; this.swing = null; const g = this.c.g; g.player.lock = 0; g.player.face = null; this.pick?.setEnabled(false); if (g.hero.overlay) g.hero.overlay = { ...g.hero.overlay, w: 0, rate: 7 }; }
  private chip(p: Vector3, l: number, n: number) { const C = this.c; for (let i = 0; i < n; i++) C.g.world.fx.emit({ p: p.clone(), v: V3((R() - .5) * 4, 1 + R() * 3, (R() - .5) * 4), life: .8, s0: .09, s1: .02, c: GLOW[l].map(x => x * 1.4), add: l ? .8 : .2, spr: Spr.Ember, g: 9, spin: 7 }); }
  /** Bodies for the people at work, one to a vein. */
  private men() { const C = this.c, s = C.s; if (!this.inside) return; this.crew.forEach(k => C.folk.free(k)); this.crew = []; const jobs = s.mine.crew.flatMap((n, l) => Array.from({ length: n }, (_, i) => VEINS.map((v, j) => ({ v, j })).filter(q => q.v[2] === l)[i % 3])); jobs.slice(0, 4).forEach((q, i) => { const p = C.person(s.folk[i]); if (!p) return; const x = MINE.x + q.v[0] - Math.sign(q.v[0]) * 1.55, z = MINE.z + q.v[1] + 1.1, face = Math.atan2(MINE.x + q.v[0] - x, MINE.z + q.v[1] - z), k = 'dig' + i, n = C.folk.who(k, p, x, z, face); if (!n) return; n.pos.y = MINE.y; this.crew.push(k); }); }
  update(dt: number) {
    if (!this.inside) return; const C = this.c, g = C.g, s = C.s, P = g.player, fx = g.world.fx, L = g.world.ambient.lights, { x, y, z } = MINE; P.pos.y = Math.min(P.pos.y, y + 1.4); P.lift = 0; if (!this.crew.length && s.mine.crew.some(Boolean)) this.men();
    const k = 1 + .07 * Math.sin(G.time * 9) + .05 * Math.sin(G.time * 15.3), near = [8.2, 3.2, -3.4, -10.2, -17.4, -24].map(b => ({ b, d: Math.abs(P.pos.z - z - b) })).sort((a, b) => a.d - b.d).slice(0, 3); for (const { b } of near) { L.push({ p: V3(x, y + 3.1, z + b), r: 10, c: b < -18 ? [.55 * k, .8 * k, 1.5 * k] : [1.5 * k, .92 * k, .42 * k] }); fx.sprite(x, y + 3.2, z + b, .7 * k, b < -18 ? [.7, 1.2, 2.2] : [2.2, 1.1, .35], .55, Spr.Puff, 1); } if (R() < dt * 6) fx.emit({ p: V3(x + (R() - .5) * 10, y + .3 + R() * 3, P.pos.z - R() * 10), v: V3((R() - .5) * .2, .1, 0), life: 3, s0: .03, s1: .02, c: [1.2, 1, .7], a: .5, add: .6, spr: Spr.Spark, turb: .4 });
    this.veins.forEach((v, i) => { const [a, b, l] = VEINS[i], done = s.mine.dug[i] === C.day, open = l <= s.mine.depth; v.k += ((done ? .45 : 1) - v.k) * damp(4, dt); v.m.scaling.setAll(v.k); if (open && !done && l) { fx.sprite(x + a * .93, y + 1.3, z + b, 1.5, GLOW[l], .22 + .08 * Math.sin(G.time * 2 + i), Spr.Puff, 1); if (R() < dt * 1.5) fx.emit({ p: V3(x + a * .9, y + .6 + R() * 1.4, z + b + (R() - .5) * 1.4), v: V3(0, .3, 0), life: 1.4, s0: .08, s1: .01, c: GLOW[l], add: 1, spr: Spr.Spark }); } });
    this.crew.forEach((key, i) => { const n = C.folk.get(key), m = this.picks[i]; if (!n || !m) return; if (m.parent !== n.body.model.joints.handR) { m.parent = n.body.model.joints.handR; m.position.set(-.045, -.065, .01); m.rotation.set(Math.PI / 2, 0, 0); } m.setEnabled(!n.talking && n.body.model.root.isEnabled()); const q = G.time / 1.25 + i * .31; if (!n.talking) n.body.overlay = { pose: ACT.dig(q), w: 1, rate: 14 }; if (Math.floor(q + .32) !== Math.floor(q - dt / 1.25 + .32)) { const o = n.pos.add(V3(Math.sin(n.yaw) * 1.1, 1, Math.cos(n.yaw) * 1.1)); this.chip(o, 0, 5); g.audio.play('hammer', o, .35); } });
    const S = this.swing; if (!S) return; P.lock = 1; const was = S.t; S.t += dt / .82; const [a, b, l] = VEINS[S.i]; g.hero.overlay = { pose: ACT.dig(S.t), w: 1, rate: 16 }; if (Math.floor(S.t + .32) !== Math.floor(was + .32)) { const o = Vector3.Lerp(P.pos.add(V3(0, 1.1, 0)), V3(x + a, y + 1, z + b), .72); this.chip(o, l, 14); g.audio.play(++S.hits < 3 ? 'hammer' : 'crack', o); g.cam.shake(.14); } if (S.hits >= 3 && S.t % 1 > .85) { const n = dig(s, S.i, l, C.day); this.stop(); C.sparks(V3(x + a * .9, y + 1.2, z + b), GLOW[l], 26, 1.6); g.audio.play('gem'); g.ui.toast(t('mine.got', { n, name: t('ore.' + ORES[l]), all: `${s.mine.ore[l]}/${ORE_MAX}` })); if (l === 2 && s.mine.dug.first === undefined) { s.mine.dug.first = 1; C.deed(1); } }
  }
}
void heightAt;
