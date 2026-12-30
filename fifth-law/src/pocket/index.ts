import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from '../frontier';
import { RECIPES } from '../data/dinner';
import { cook, cookDish, cool, type Meal, MEALS, newPocket, type Pocket as State, type Roof, ROOFS } from '../quests/pocket';
import { Pack } from '../world/instances';
import { loadModel } from '../core/assets';
import type { Box } from '../world/collision';
import { later, clear } from '../world/vegetation';
import { DEN } from '../world/house';
import { waterLevel } from '../characters/player';
import { G } from '../rendering/globals';
import { Spr } from '../rendering/fx';
import { clamp, lerp, V3 } from '../core/math';
import { t } from '../localization/he';
import type { Add } from '../town/settlement';
const R = Math.random, HW = 2.35, HL = 2.55, FOOT = .24, EAVES = 2.35, RIDGE = 1.95, TIME = 2.7, TINT: Record<Roof, [number, number, number] | null> = { terra: null, blue: [.30, .95, 3.4], green: [.42, 1.7, .95], violet: [.72, .85, 3] };
/** 0 to 1 between two moments, with a soft landing that swings a little past the end. */
const part = (k: number, a: number, b: number) => clamp((k - a) / (b - a)), swing = (u: number) => (u >= 1 ? 1 : 1 - Math.pow(1 - u, 3) * Math.cos(u * 7.2)), ease = (u: number) => u * u * (3 - 2 * u);
/** The founder's folding house: thrown from the pocket, it unfolds piece by piece, can be lived in, and folds up again. */
export class PocketHouse {
  on = false; private pack!: Pack; private base: Mesh | null = null; private sides: Mesh[] = []; private ends: Mesh[] = []; private roofs: Mesh[] = []; private top!: Mesh; private cube!: Mesh; private walls: Box[] = []; private bare: (typeof later)[number] | null = null;
  /** 0 folded, 1 standing */ k = 0; private dir = 0; private hand = V3(); private smoke = 0;
  constructor(private f: Frontier) {}
  private get g() { return this.f.g; } get s(): State { return this.f.s.pocket ??= newPocket(); }
  async load() {
    const st = this.g.stage, w = this.g.world, P = this.pack = new Pack(st, await loadModel(st, 'pocket.glb', null)), mk = (n: string, x: number, y: number, z: number, ry: number) => { const m = P.clone(n, w.mats.prop); m.parent = this.base; m.position.set(x, y, z); m.rotation.y = ry; st.cast(m); return m; };
    this.base = P.clone('pk_base', w.mats.prop); st.cast(this.base); this.sides = [mk('pk_side', HW, FOOT, 0, Math.PI / 2), mk('pk_side', -HW, FOOT, 0, -Math.PI / 2)]; this.ends = [mk('pk_front', 0, FOOT, HL, 0), mk('pk_back', 0, FOOT, -HL, Math.PI)]; this.roofs = [mk('pk_roof', HW, FOOT + EAVES, 0, 0), mk('pk_roof', -HW, FOOT + EAVES, 0, Math.PI)]; this.top = mk('pk_top', 0, FOOT + EAVES + RIDGE, 0, 0); this.cube = P.clone('pk_cube', w.mats.prop); st.cast(this.cube); this.on = true; this.sync();
  }
  sync() { if (!this.on) return; this.dir = 0; this.solid(false); this.paint(); const a = this.s.at; this.k = a ? 1 : 0; if (a) { this.base!.position.set(a[0], a[1], a[2]); this.base!.rotation.y = a[3]; this.solid(true); } this.pose(this.k); this.mow(); }
  /** The roof in the chosen colour. */
  private paint() { const c = TINT[this.s.roof]; for (const [i, r] of this.roofs.entries()) { const name = c ? this.f.life.tintedOf(this.pack, 'pk_roof', this.s.roof, c) : 'pk_roof', m = this.pack.clone(name, this.g.world.mats.prop); m.parent = this.base; m.position.copyFrom(r.position); m.rotation.copyFrom(r.rotation); m.scaling.copyFrom(r.scaling); m.setEnabled(r.isEnabled(false)); this.g.stage.uncast(r); r.dispose(); this.g.stage.cast(m); this.roofs[i] = m; } }
  /** Doorstep: where one stands before the door. */
  get step() { const a = this.s.at!; return V3(a[0] + Math.sin(a[3]) * 4.6, a[1], a[2] + Math.cos(a[3]) * 4.6); }
  get stands() { return this.on && !!this.s.at && this.k >= 1; }
  get where() { const a = this.s.at; return a ? V3(a[0], a[1], a[2]) : null; }
  private solid(on: boolean) {
    const w = this.g.world, a = this.s.at; for (const c of this.walls) w.col.remove(c); this.walls = []; if (!on || !a) return; const s = Math.sin(a[3]), c = Math.cos(a[3]), add = (x: number, z: number, hx: number, hz: number, h: number) => this.walls.push(w.col.box(a[0] + x * c + z * s, a[2] - x * s + z * c, hx, hz, a[3], a[1] - 1, a[1] + h)); add(0, 0, HW + .15, HL + .15, 5.4); for (const x of [-1.62, 1.62]) add(x, HL + .52, .5, .2, .7);
  }
  /** No grass under the floor; it grows back when the house is gone. */
  private mow() { const w = this.g.world, a = this.s.at, b = this.bare; if (a && b && b.x === a[0] && b.z === a[2]) return; if (b) { later.splice(later.indexOf(b), 1); this.bare = null; w.veg.regrow(b.x, b.z, b.r); } if (a && a[0] < 1500) { this.bare = { x: a[0], z: a[2], r: 3.7, on: true }; later.push(this.bare); w.veg.regrow(a[0], a[2], 3.7); } }
  /** A dry, level and free piece of ground in front of the founder, turned so that the door faces them. */
  private room(): [number, number, number, number] | null {
    const g = this.g, P = g.player, col = g.world.col, p = P.pos; for (const r of [6.6, 7.6, 9]) for (let i = 0; i < 9; i++) {
      const a = P.yaw + Math.ceil(i / 2) * (i % 2 ? .42 : -.42), x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r, y = col.ground(x, z, p.y + 1.2, 1); if (Math.abs(y - p.y) > 2.2 || (x < 1500 && [...clear, ...later].some(c => Math.hypot(c.x - x, c.z - z) < c.r + 2.6))) continue; const c = Math.cos(a), s = Math.sin(a); let lo = y, hi = y, ok = true;
      for (const [u, v] of [[-2.5, -3], [2.5, -3], [-2.5, 3.6], [2.5, 3.6], [0, -3], [0, 3.6], [-2.5, 0], [2.5, 0], [0, 0], [-1.2, 1.5], [1.2, -1.5]]) { const X = x + u * c + v * s, Z = z - u * s + v * c, h = col.ground(X, Z, y + 1.2, 1); lo = Math.min(lo, h); hi = Math.max(hi, h); if (waterLevel(X, Z) > h - .1 || col.resolve({ x: X, y: h + .3, z: Z }, .55, 3)) { ok = false; break; } }
      if (!ok || hi - lo > 1.15) continue; if (g.npcs.some(n => n.out && Math.hypot(n.pos.x - x, n.pos.z - z) < 4.2) || Vector3.Distance(g.dragon.pos, V3(x, y, z)) < 7) continue; return [x, Math.max(y, lerp(lo, hi, .62)) - .02, z, a + Math.PI]; } return null;
  }
  /** The button: open here, or fold what stands. */
  use() { const g = this.g, P = g.player, s = this.s; if (!this.on || this.dir || P.state !== 'foot' || !P.onGround || P.swim || g.busy || g.adv.house?.inside || this.f.ship.inside || this.f.settle.mine.inside) return false; if (s.at) { const near = Math.hypot(s.at[0] - P.pos.x, s.at[2] - P.pos.z) < 16; if (near) { this.fold(); return true; } this.solid(false); s.at = null; this.k = 0; this.pose(0); } return this.open(); }
  private open() { const g = this.g, P = g.player, a = this.room(); if (!a) { g.audio.play('deny'); g.ui.toast(t('pocket.noRoom')); return false; } this.s.at = a; this.s.opened++; this.mow(); this.hand.copyFrom(P.pos).addInPlaceFromFloats(Math.sin(P.yaw) * .5, 1.2, Math.cos(P.yaw) * .5); this.base!.position.set(a[0], a[1], a[2]); this.base!.rotation.y = a[3]; P.face = Math.atan2(a[0] - P.pos.x, a[2] - P.pos.z); setTimeout(() => { P.face = null; }, 700); this.dir = 1; this.k = 0; this.beats = 0; this.smoke = 0; g.adv.reach(.9); g.audio.play('air_cast', P.pos, .7); if (this.s.opened === 1) g.ui.toast(t('pocket.first'), t('pocket.firstSub')); return true; }
  fold() { const g = this.g, P = g.player; if (!this.s.at || this.dir) return; this.solid(false); this.dir = -1; this.beats = 9; g.adv.reach(1); g.audio.play('air_gather', P.pos, .8); }
  /** Folded from afar, through the living map. */
  recall() { if (!this.s.at || this.dir) return; this.solid(false); this.s.at = null; this.k = 0; this.pose(0); this.mow(); this.g.audio.play('ring'); this.g.ui.toast(t('pocket.folded')); }
  private beats = 0;
  /** Every piece at its place for this moment. */
  private pose(k: number) {
    const show = k > .16, B = this.base!; B.setEnabled(show); const flying = this.dir !== 0 && k < .24; this.cube.setEnabled(flying); if (flying) { const u = ease(part(k, 0, .15)), a = this.s.at!, p = this.cube.position; Vector3.LerpToRef(this.hand, V3(a[0], a[1] + .05, a[2]), u, p); p.y += Math.sin(u * Math.PI) * 2.1; this.cube.rotation.set(u * 12.6, a[3], u * 6.3); this.cube.scaling.setAll(1.7 + part(k, .13, .22) * 2.7); if (u > .02 && u < 1) this.g.world.fx.emit({ p: p.clone(), life: .7, s0: .22, s1: .02, c: [2.2, 1.7, .6], add: 1, spr: Spr.Spark, turb: 1 }); } if (!show) return;
    const b = swing(part(k, .16, .30)); B.scaling.set(Math.max(.05, b), Math.max(.05, Math.min(1, b * 1.1)), Math.max(.05, b)); const put = (m: Mesh, a: number, z: number) => { m.setEnabled(z > .01); m.scaling.set(1, Math.max(.01, z), 1); m.rotation.x = a; };
    // the walls slide out flat like petals, then rise; the ends follow the sides
    this.sides.forEach((m, i) => { const o = i * .03; put(m, (Math.PI / 2 - .04) * (1 - swing(part(k, .36 + o, .56 + o))), ease(part(k, .24 + o, .35 + o))); }); this.ends.forEach((m, i) => { const o = i * .03; put(m, (Math.PI / 2 - .04) * (1 - swing(part(k, .44 + o, .64 + o))), ease(part(k, .30 + o, .42 + o))); });
    // roof halves swing over from the outside and meet at the ridge
    this.roofs.forEach((m, i) => { const o = i * .035, z = ease(part(k, .58 + o, .66 + o)); m.setEnabled(z > .01); m.scaling.setAll(Math.max(.01, z)); m.rotation.z = -2.5 * (1 - swing(part(k, .60 + o, .82 + o))); }); const c = part(k, .82, .97); this.top.setEnabled(c > .01); const e = swing(c); this.top.scaling.set(lerp(.6, 1, e), Math.max(.01, e), lerp(.6, 1, e)); this.top.position.y = FOOT + EAVES + RIDGE - .5 * (1 - c);
  }
  private beat(k: number) {
    const g = this.g, a = this.s.at!, p = V3(a[0], a[1], a[2]), fx = g.world.fx, at = [.15, .40, .50, .56, .72, .76, .92], up = this.dir > 0; while (up ? this.beats < at.length && k >= at[this.beats] : false) { const i = this.beats++; if (i === 0) { g.audio.play('thud', p, .8); g.dust(p, 16, 2.6); fx.emit({ p: p.add(V3(0, .15, 0)), life: .9, s0: .6, s1: 9, c: [1.4, 1.9, 2.6], add: 1, spr: Spr.Ring, flat: true }); } else if (i < 6) { g.audio.play('hammer', p, .55); g.dust(p, 7, 2.8); } else { g.audio.play('gift', p, .8); g.cam.shake(.05); this.f.hearts(p.add(V3(0, 3.6, 0)), 26, [2.3, 1.8, .7]); } }
  }
  // ---------------------------------------------------------------- living in it
  offers(p: Vector3, add: Add) { if (!this.stands) return; const q = this.step, d = Math.hypot(p.x - q.x, p.z - q.z); if (Math.abs(p.y - q.y) > 2) return; if (d < 2.3) add(.25 + d * .1, t('pocket.enter'), () => void this.g.adv.enterDen(null)); else if (Math.hypot(p.x - this.s.at![0], p.z - this.s.at![2]) < 5.4) add(1.9, t('pocket.fold'), () => this.fold()); }
  /** Inside: bed, fire and table. */
  indoors(p: Vector3, add: Add) { const d = (x: number, z: number) => Math.hypot(p.x - DEN.x - x, p.z - DEN.z - z); if (d(-3, -2.6) < 1.9) add(1, t(G.night > .5 ? 'prompt.rest' : 'prompt.restNight'), () => { this.s.nights++; void this.g.rest(); }); if (d(3.9, -1) < 2) add(.9, t('pocket.cook'), () => void this.kitchen()); if (d(-2.8, 1.6) < 2) add(1, t('pocket.table'), () => void this.look()); }
  private async kitchen() { const g = this.g, s = this.s, day = this.f.s.day, known = RECIPES.filter(r => this.f.visits.s.table?.got.includes(r.id)), id = await g.ui.choose(t('pocket.cook'), s.warm ? t('pocket.warm', { name: t(`pocket.meal.${s.warm.id}.name`), n: Math.ceil(s.warm.left) }) : t('pocket.cookSub'), MEALS.map(m => ({ id: m, icon: ({ tea: 'water', soup: 'fire', cake: 'nectar', lure: 'gem' })[m], name: t(`pocket.meal.${m}.name`), desc: t(`pocket.meal.${m}.do`), on: s.warm?.id === m, off: s.made[m] === day, tag: s.made[m] === day ? t('settle.tomorrow') : '' })).concat(known.map((r, i) => ({ id: r.id as Meal, icon: r.icon, name: t(`dinner.${r.id}.name`), desc: t('dinner.gives.' + r.gives, { n: r.n }), on: false, off: s.made[r.id] === day, tag: s.made[r.id] === day ? t('settle.tomorrow') : '', ...(i ? {} : { head: t('dinner.book') }) })))) as Meal | null, dish = known.find(r => r.id === id); if (dish) { if (!cookDish(s, dish, day)) return; g.adv.reach(1.2); g.audio.play('grow', g.player.pos); this.f.hearts(V3(DEN.x + 4.6, DEN.y + 1.2, DEN.z - 1), 16, [2.2, 1.5, .6]); if (dish.gives === 'nectar') g.adv.j.s.nectar += dish.n; else if (dish.gives === 'lure') this.f.s.lures += dish.n; else if (dish.gives === 'shards') this.f.pay(dish.n); g.ui.toast(t(`dinner.${dish.id}.name`), t('dinner.gives.' + dish.gives, { n: dish.n })); return; } if (!id || !cook(s, id, day)) return; g.adv.reach(1.2); g.audio.play(id === 'tea' ? 'water_gather' : 'grow', g.player.pos); this.f.hearts(V3(DEN.x + 4.6, DEN.y + 1.2, DEN.z - 1), 16, [2.2, 1.5, .6]); if (id === 'cake') g.adv.j.s.nectar++; if (id === 'lure') this.f.s.lures++; g.ui.toast(t(`pocket.meal.${id}.name`), t(`pocket.meal.${id}.done`)); }
  private async look() { const g = this.g, id = await g.ui.choose(t('pocket.table'), t('pocket.tableSub'), ROOFS.map(r => ({ id: r, icon: 'home', name: t('pocket.roof.' + r), on: this.s.roof === r }))) as Roof | null; if (!id) return; this.s.roof = id; this.paint(); this.pose(1); g.audio.play('gift'); g.ui.toast(t('pocket.painted')); void g.saveTo('auto', true); }
  pass(h: number) { if (this.s.warm) { cool(this.s, h); if (!this.s.warm && this.on) this.g.ui.toast(t('pocket.cooled')); } }
  /** What a warm meal does: quicker strides, or magic that returns sooner. */
  get stride() { return this.s.warm?.id === 'soup' ? 1.15 : 1; }
  update(dt: number, eye: Vector3) {
    if (!this.on) return; const s = this.s, g = this.g; if (s.warm?.id === 'tea' && !g.caster.busy) g.caster.energy = Math.min(100, g.caster.energy + 5 * dt);
    if (this.dir) { this.k = clamp(this.k + this.dir * dt / (this.dir > 0 ? TIME : TIME * .62)); if (this.dir < 0) this.hand.copyFrom(g.player.pos).addInPlaceFromFloats(0, 1.1, 0); this.beat(this.k); this.pose(this.k); if (this.dir > 0 && this.k >= 1) { this.dir = 0; this.solid(true); this.pose(1); void g.saveTo('auto', true); } else if (this.dir < 0 && this.k <= 0) { this.dir = 0; s.at = null; this.pose(0); this.mow(); g.audio.play('ring', g.player.pos, .7); g.ui.toast(t('pocket.folded')); void g.saveTo('auto', true); } }
    const a = s.at; if (!a || g.adv.house?.inside) { if (this.base!.isEnabled() && g.adv.house?.inside) this.base!.setEnabled(false); return; } const far = Math.hypot(eye.x - a[0], eye.z - a[2]) > 330; if (this.k >= 1) this.base!.setEnabled(!far); if (far || this.k < 1) return;
    const c = Math.cos(a[3]), q = Math.sin(a[3]), out = (x: number, y: number, z: number) => V3(a[0] + x * c + z * q, a[1] + y, a[2] - x * q + z * c); if (Math.hypot(eye.x - a[0], eye.z - a[2]) < 90) { if ((this.smoke -= dt) < 0) { this.smoke = .28; g.world.fx.emit({ p: out(-1.05, 5.6, -1.1), v: V3((R() - .5) * .2, .8, (R() - .5) * .2), life: 3.4, s0: .16, s1: .95, c: [.86, .87, .92], a: .32, spr: Spr.Puff, turb: .6 }); } if (G.night > .15) { const l = out(.62, 2.1, HL + .7); g.world.ambient.lights.push({ p: l, r: 9, c: [1.7 * G.night, 1.05 * G.night, .45 * G.night] }); g.world.fx.sprite(l.x, l.y, l.z, 1.1, [2.2, 1.4, .6], .4 * G.night, Spr.Puff, 1); } }
  }
}
