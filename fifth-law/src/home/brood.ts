import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from '../frontier';
import type { Task } from '../town/settlement';
import { EGGS, LOADS, NESTS } from '../data/home';
import { GROVE } from '../data/crews';
import { DragonBody, type Dragon } from '../creatures/dragon';
import { loadModel } from '../core/assets';
import { buffers } from '../world/instances';
import { haul, type Load, newLoad } from '../quests/rope';
import { hatch, helpers, knows, lay, lesson, LESSONS, NAMES, newBrood, pass, ripe, size, type Skill, SKILLS, stage, stroke, take, TEACHER, warm, wild, work, type Young } from '../quests/brood';
import { give } from '../quests/crews';
import { SITES } from '../data/frontier';
import { heightAt } from '../world/layout';
import { later } from '../world/vegetation';
import { Spr } from '../rendering/fx';
import { G } from '../rendering/globals';
import { V3 } from '../core/math';
import { t } from '../localization/he';
import { WYRM_NAME } from '../data/content';
const R = Math.random, FIELD: readonly [number, number] = [SITES.beds.x, SITES.beds.z], SMALLEST = 1.36;
interface Live { y: Young; i: number; D: Dragon; t: number; act: number; /** where it helps now, or home */ at: string; leg: number; load: Load | null; m: Mesh | null; near: boolean }
interface Lesson { L: Live; k: Skill; T: Dragon; t: number }
/** Cold eggs from deserted nests, warmed in the founder's garden. The young play in the yard, learn from the great dragons and then help in the village. */
export class Nursery {
  live = new Map<string, Live>(); private eggs = new Map<string, Mesh[]>(); private nest: { id: string; m: Mesh[] } | null = null; private carry: Mesh | null = null; private loading = new Set<string>(); private now: Lesson | null = null; private busy = false; private shake = 0;
  constructor(private f: Frontier) {}
  static reserve() { for (const e of EGGS) later.push({ x: e.at[0], z: e.at[1], r: 2.4, on: true }); }
  get s() { return this.f.s.brood ??= newBrood(); } private get g() { return this.f.g; }
  get open() { return this.f.on && this.f.past() && this.f.settle.open; }
  private tint(name: string, c: readonly number[], p: Vector3, ry = 0, s = 1) { const g = this.g, m = this.f.parts.clone(name, g.world.mats.prop), b = buffers([{ x: 0, y: 0, z: 0, c: c as [number, number, number] }]); m.thinInstanceSetBuffer('matrix', b.m, 16, true); m.thinInstanceSetBuffer('color', b.c, 4, true); m.position.copyFrom(p); m.rotation.y = ry; m.scaling.setAll(s); m.computeWorldMatrix(true); m.thinInstanceRefreshBoundingInfo(true); g.stage.cast(m); g.stage.range(m, 0, 120); return m; }
  private kill(L: Mesh[]) { for (const m of L) this.f.life.drop(m); L.length = 0; }
  private home(i: number) { const [x, z] = NESTS[i]; return V3(x, heightAt(x, z), z); }
  name(y: Young) { return t(`brood.names.n${y.name}`); }
  /** Young ones big enough to join a game in the air. */
  flyers() { return [...this.live.values()].filter(l => l.near && l.at === 'home' && stage(l.y) > 0 && l.D.mode === 'perch' && this.now?.L !== l).map(l => l.D).slice(0, 1); }
  reset() { this.now = null; this.busy = false; for (const L of this.eggs.values()) this.kill(L); this.eggs.clear(); if (this.nest) this.kill(this.nest.m); this.nest = null; if (this.carry) { this.f.life.drop(this.carry); this.carry = null; } for (const l of this.live.values()) { if (l.m) this.f.life.drop(l.m); l.m = null; l.load = null; l.D.body.model.root.setEnabled(false); l.near = false; l.at = 'home'; const y = this.s.young.find(q => q.id === l.y.id); if (y?.out) { l.y = y; l.i = this.s.young.indexOf(y); this.grow(l); const p = this.home(l.i); l.D.place(p.x + 1.4, p.z + .8, p.y + 3, R() * 6); } } for (const [id, l] of this.live) if (!this.s.young.some(y => y.id === id && y.out)) { this.spare.set(id, l); this.live.delete(id); } if (this.f.on) this.shape(); }
  private spare = new Map<string, Live>();
  /** What lies in the nests of the garden and in the wild. */
  private shape() {
    const s = this.s, w = this.open ? wild(s) : null; if (this.nest && this.nest.id !== w?.id) { this.kill(this.nest.m); this.nest = null; } if (w && !this.nest) { const y = this.g.world.col.ground(w.at[0], w.at[1], w.y, 0), p = V3(w.at[0], y - .03, w.at[1]); this.nest = { id: w.id, m: [this.tint('y_nest', [.86, .84, .82], p, 1, 1.15), this.tint('y_egg', w.shell, p.add(V3(.05, .10, 0)), .4)] }; }
    s.young.forEach((y, i) => { const L = this.eggs.get(y.id), n = y.out ? 1 : 2; if (L && L.length === n + (y.out ? 1 : 0)) return; if (L) this.kill(L); const p = this.home(i), e = EGGS.find(q => q.id === y.id)!, a = [this.tint('y_nest', [1, 1, 1], p.add(V3(0, -.03, 0)), i * 2)]; a.push(this.tint(y.out ? 'y_shell' : 'y_egg', e.shell, p.add(V3(0, .10, 0)), i)); this.eggs.set(y.id, a); });
    if (!!s.held !== !!this.carry) { if (this.carry) { this.f.life.drop(this.carry); this.carry = null; } else this.carry = this.tint('y_egg', EGGS.find(e => e.id === s.held)!.shell, V3(), 0, .82); }
  }
  /** Hours go by. */
  pass(h: number) {
    if (!this.s.young.length) return; const A = this.g.adv, near = A.known().filter(w => A.wyrm(w)!.atHome).length, r = pass(this.s, h, near), f = this.f; if (r.build > 0) { const C = f.crews.s.work, S = f.settle.s.lots; if (C?.begun && !C.paused) C.left = Math.max(.05, C.left - r.build); for (const k of Object.keys(S)) if (S[k] > 0) S[k] = Math.max(.05, S[k] - r.build / 2); } if (r.garden > 0) f.garden.pass(r.garden); if (r.wood) give(f.crews.s, { wood: r.wood });
  }
  private async born(l: Young) { if (this.busy) return; this.busy = true; const g = this.g, i = this.s.young.indexOf(l), p = this.home(i), pick = await g.ui.choose(t('brood.born'), t('brood.bornSub'), Array.from({ length: NAMES }, (_, n) => n).filter(n => !this.s.young.some(y => y.out && y.name === n)).slice(0, 6).map(n => ({ id: String(n), icon: 'dragon', name: t(`brood.names.n${n}`) }))); const n = pick === null ? [0, 1, 2, 3].find(k => !this.s.young.some(y => y.out && y.name === k))! : +pick; if (!this.s.young.includes(l)) { this.busy = false; return; } hatch(l, n); this.shape(); g.audio.play('purr', p); this.burst(p.add(V3(0, .5, 0)), EGGS.find(e => e.id === l.id)!.shell); await this.raise(l); this.busy = false; g.adv.say(this.name(l), t('brood.hello'), 'gift'); void g.saveTo('auto', true); }
  private burst(p: Vector3, c: readonly number[], n = 40) { for (let i = 0; i < n; i++) { const a = R() * 6.28; this.g.world.fx.emit({ p, v: V3(Math.cos(a) * 1.8, 1 + R() * 2.6, Math.sin(a) * 1.8), life: 1.4, s0: .12, s1: .02, c: [c[0] * 1.8, c[1] * 1.8, c[2] * 1.8], add: 1, spr: Spr.Spark, g: 3 }); } }
  private grow(l: Live) { const b = l.D.body, s = size(l.y) * SMALLEST; b.scale = s; b.model.root.scaling.setAll(s); const h = 1.55 - .45 * Math.min(1, s / SMALLEST / .62); b.rig.node.head?.scaling.setAll(h); }
  private async raise(y: Young) {
    if (this.live.has(y.id) || this.loading.has(y.id)) return; const old = this.spare.get(y.id); let l: Live; if (old) { this.spare.delete(y.id); l = old; l.y = y; } else { this.loading.add(y.id); const g = this.g, e = EGGS.find(q => q.id === y.id)!; try { const m = await loadModel(g.stage, 'aetherion.glb', null, e.dye); g.dressUp(m, 1); m.root.setEnabled(false); const D = g.makeDragon(new DragonBody(m, .5)); D.body.onStep = null; l = { y, i: 0, D, t: 0, act: 3, at: 'home', leg: 0, load: null, m: null, near: false }; } catch { this.loading.delete(y.id); return; } this.loading.delete(y.id); if (!this.s.young.includes(y)) { this.spare.set(y.id, l); return; } }
    l.i = this.s.young.indexOf(y); this.live.set(y.id, l); this.grow(l); const p = this.home(l.i); l.D.home = p; l.D.place(p.x + 1.3, p.z + .9, p.y + 3, R() * 6);
  }
  // ---------------------------------------------------------------- the founder
  task(): Task | null { if (!this.open) return null; const s = this.s; if (s.held) { const p = this.home(s.young.length); return { id: 'egg', title: t('brood.egg'), text: t('brood.toNest'), n: 1, of: 2, at: p.add(V3(0, 2, 0)) }; } const w = wild(s); if (w && this.nest) { const p = this.nest.m[0].position; return { id: 'egg', title: t('brood.egg'), text: t(`brood.where.${w.id}`), n: 0, of: 2, at: p.add(V3(0, 2.4, 0)) }; } return null; }
  offers(p: Vector3, add: (d: number, text: string, run: () => void) => void) {
    if (!this.open || this.busy) return; const s = this.s, day = this.f.s.day, g = this.g, d = (q: Vector3) => (Math.abs(q.y - p.y) < 2.5 ? Math.hypot(q.x - p.x, q.z - p.z) : 99); if (this.nest) { const q = this.nest.m[0].position, k = d(q); if (k < 2.6) add(k * .5, t('brood.take'), () => { if (!take(s, this.nest!.id)) return; this.shape(); g.audio.play('gem', q); g.ui.toast(t('brood.egg'), t('brood.held')); if (this.f.settle.track === null) this.f.settle.track = 'egg'; void g.saveTo('auto', true); }); }
    if (s.held) { const q = this.home(s.young.length), k = d(q); if (k < 3) add(k * .4, t('brood.lay'), () => { lay(s); this.shape(); g.audio.play('grow', q); this.f.hearts(q.add(V3(0, .6, 0)), 14, [2, 1.6, .9]); if (this.f.settle.track === 'egg') this.f.settle.track = null; g.ui.toast(t('brood.egg'), t('brood.laid')); void g.saveTo('auto', true); }); }
    s.young.forEach((y, i) => { if (y.out) return; const q = this.home(i), k = d(q); if (k > 2.4) return; if (ripe(y)) add(k * .4, t('brood.open'), () => void this.born(y)); else if (y.day[0] !== day) add(k * .6 + .3, t('brood.warm'), () => { this.heat(y, q); }); });
    for (const l of this.live.values()) { const k = d(l.D.pos); if (k < 2.6 + l.D.body.scale && l.D.grounded && this.now?.L !== l) add(k * .5 + .2, t('brood.with', { name: this.name(l.y) }), () => void this.talk(l)); }
  }
  private heat(y: Young, q: Vector3) { if (!warm(y, this.f.s.day)) return; const g = this.g; g.audio.play('fire_gather', q); for (let i = 0; i < 26; i++) g.world.fx.emit({ p: q.add(V3((R() - .5) * .9, .1 + R() * .4, (R() - .5) * .9)), v: V3(0, .7 + R() * .6, 0), life: 1.3, s0: .12, s1: .02, c: [2.2, 1.2, .5], add: 1, spr: Spr.Spark, turb: 1.4 }); g.ui.toast(t('brood.egg'), t(ripe(y) ? 'brood.ripe' : 'brood.warmed')); }
  hit(f: string, p: Vector3, r: number) { if (f !== 'fire') return; this.s.young.forEach((y, i) => { const q = this.home(i); if (!y.out && Vector3.Distance(p, q) < r + 1.8) this.heat(y, q); }); }
  /** Stroke, teach, send to work or keep at home: always the founder's word. */
  private async talk(l: Live) {
    const g = this.g, A = g.adv, y = l.y, day = this.f.s.day, nm = this.name(y), near = (k: Skill) => { const T = A.known().includes(TEACHER[k]) ? A.wyrm(TEACHER[k]) : null; return T && Vector3.Distance(T.pos, l.D.pos) < 60 && T.grounded && T.mode !== 'ridden' ? T : null; };
    const rows = [{ id: 'pet', icon: 'star', name: t('brood.pet'), desc: t(y.day[1] === day ? 'brood.petted' : 'brood.petSub') }, ...SKILLS.filter(k => !knows(y, k)).map(k => { const T = near(k), n = y.know[k]; return { id: 'l' + k, icon: 'dragon', name: t(`brood.learn.${k}`), desc: T ? t('brood.lesson', { n: n + 1, of: LESSONS }) : t(A.known().includes(TEACHER[k]) ? 'brood.callTeacher' : 'brood.noTeacher', { name: t(WYRM_NAME[TEACHER[k]]) }), off: !T || y.day[2] === day, tag: y.day[2] === day ? t('brood.enough') : '' }; }), ...SKILLS.filter(k => knows(y, k)).map(k => ({ id: 'j' + k, icon: 'leaf', name: t(`brood.job.${k}`), desc: t(`brood.jobSub.${k}`), on: y.job === k })), ...(y.job ? [{ id: 'rest', icon: 'home', name: t('brood.stay'), desc: t('brood.staySub') }] : [])];
    const r = await g.ui.choose(nm, t(`brood.stage.s${stage(y)}`), rows); if (!r) return; if (r === 'pet') { l.D.drive.crouch = .7; l.act = 2.5; g.audio.play('purr', l.D.pos); this.f.hearts(l.D.pos.add(V3(0, 1, 0)), stroke(y, day) ? 18 : 6, [2.2, 1.2, 1.4]); return; } if (r === 'rest') { work(y, null); g.ui.toast(nm, t('brood.stays')); return; } const k = r.slice(1) as Skill; if (r[0] === 'j') { work(y, k); g.ui.toast(nm, t(`brood.goes.${k}`)); return; } const T = near(k); if (T && !this.now) this.teach(l, k, T);
  }
  private teach(l: Live, k: Skill, T: Dragon) { const D = l.D; this.now = { L: l, k, T, t: 0 }; D.amble = null; D.rest = false; const s = Math.sin(T.yaw), c = Math.cos(T.yaw), far = 5.5 * T.body.scale; D.amble = V3(T.pos.x + s * far, T.pos.y, T.pos.z + c * far); this.g.ui.toast(t(`brood.learn.${k}`), t('brood.watch')); }
  /** The great one shows it, the small one tries: first badly, then a little better. */
  private school(dt: number) {
    const n = this.now!, { L: l, k, T } = n, D = l.D, g = this.g, fx = g.world.fx; if (!D.grounded || !T.grounded || T.mode === 'ridden') { this.endShow(T); this.endShow(D); this.now = null; return; } n.t += dt; const u = n.t, start = 3.5, me = (X: Dragon, a: number, b: number) => (u > a && u < b ? Math.sin((u - a) / (b - a) * Math.PI) : 0); if (u > 2.4) { D.amble = null; const e = Math.atan2(T.pos.x - D.pos.x, T.pos.z - D.pos.z) - D.yaw; D.yaw += Math.atan2(Math.sin(e), Math.cos(e)) * Math.min(1, dt * 2.4); }
    const big = me(T, start, start + 2.4), tiny = me(D, start + 2.6, start + 5) + me(D, start + 5.4, start + 7.6); for (const [X, w] of [[T, big], [D, tiny]] as [Dragon, number][]) { if (k === 'lift') { X.drive.show = w; X.drive.crouch = w * .4; } else if (k === 'rain') X.drive.spit = w; else X.drive.crouch = w; if (w > .3) { const h = X.body.head(V3()), s = Math.sin(X.yaw), c = Math.cos(X.yaw), q = X.body.scale; if (k === 'rain') fx.emit({ p: h, v: V3(s * 6 * q + (R() - .5), 1.5, c * 6 * q + (R() - .5)), life: 1.1, s0: .14 * q, s1: .05, c: [.7, 1.2, 1.5], spr: Spr.Drop, g: 9, stretch: .05 }); else if (k === 'grow') { const a = R() * 6.28, r = R() * 2.2 * q; fx.emit({ p: V3(X.pos.x + s * 2.5 * q + Math.cos(a) * r, X.pos.y + .1, X.pos.z + c * 2.5 * q + Math.sin(a) * r), v: V3(0, 1.1, 0), life: 1.5, s0: .12, s1: .02, c: [.8, 2, .7], add: 1, spr: Spr.Spark, turb: 1 }); } else if (R() < .4) g.dust(X.pos, 2, 1.4 * q); } }
    if (Math.abs(u - start) < dt) g.audio.play(k === 'rain' ? 'water_cast' : k === 'grow' ? 'grow' : 'flap', T.pos); if (Math.abs(u - start - 2.7) < dt) g.audio.play('purr', D.pos); if (u < start + 7.8) return; this.endShow(T); this.endShow(D); this.now = null; const r = lesson(l.y, k, this.f.s.day), nm = this.name(l.y); this.f.hearts(D.pos.add(V3(0, 1, 0)), 20, [2.2, 1.8, .8]); if (r === 'learned') { g.adv.say(nm, t(`brood.learned.${k}`), 'gift'); D.roar(); } else g.ui.toast(nm, t('brood.step', { n: l.y.know[k], of: LESSONS })); void g.saveTo('auto', true);
  }
  private endShow(X: Dragon) { X.drive.show = X.drive.spit = X.drive.crouch = 0; }
  // ---------------------------------------------------------------- frame
  /** The place where a young one is wanted at this hour. */
  private place(l: Live): { id: string; p: Vector3 } { const y = l.y, h = this.home(l.i), home = { id: 'home', p: h }; if (!y.job || G.hour < 7.5 || G.hour > 18 || this.f.town.feast || this.now?.L === l) return home; const at = (id: string, x: number, z: number) => ({ id, p: V3(x, heightAt(x, z), z) }); if (y.job === 'rain') return at('field', FIELD[0] + 5.5, FIELD[1] + 4); if (y.job === 'grow') { const q = GROVE[(this.f.s.day + l.i) % 4]; return at('grove', q[0] + 3, q[1] + 3); } const b = [...this.f.settle.sites, ...this.f.crews.sites][0]; if (!b) return home; const q = b.m.position, a = Math.atan2(LOADS[0][0] - q.x, LOADS[0][1] - q.z), r = l.leg % 2 ? 26 : 9.5; return at(`site${b.id}${l.leg % 2}`, q.x + Math.sin(a) * r, q.z + Math.cos(a) * r); }
  update(dt: number) {
    const f = this.f, g = f.g, P = g.player, s = this.s, sky = f.away(); if (this.carry) { const back = P.state === 'foot' ? .30 : .34, c = this.carry; c.setEnabled(!sky && g.cam.mode !== 'strategic'); c.position.set(P.pos.x + Math.sin(P.yaw) * back, P.pos.y + (P.state === 'foot' ? .82 : .55), P.pos.z + Math.cos(P.yaw) * back); c.rotation.y = P.yaw; }
    if (sky) { for (const l of this.live.values()) if (l.near) { l.near = false; l.D.body.model.root.setEnabled(false); } return; } if ((this.shake -= dt) < 0) { this.shake = 1; this.shape(); }
    s.young.forEach((y, i) => { if (!y.out && ripe(y)) { const m = this.eggs.get(y.id)?.[1]; if (m) { const k = Math.max(0, Math.sin(G.time * .9 + i)) ** 6; m.rotation.z = Math.sin(G.time * 26) * .10 * k; } } else if (y.out && !this.live.has(y.id) && Vector3.DistanceSquared(this.home(i), P.pos) < 260 * 260) void this.raise(y); });
    if (this.now) this.school(dt); const eye = g.stage.camera.position; for (const l of this.live.values()) this.tick(l, dt, eye);
  }
  private tick(l: Live, dt: number, eye: Vector3) {
    const D = l.D, g = this.g, P = g.player, fx = g.world.fx, k = D.body.scale, want = this.place(l), d2 = Vector3.DistanceSquared(D.pos, eye), near = d2 < 150 * 150; if (Math.abs(size(l.y) * SMALLEST - k) > .004) this.grow(l);
    if (want.id !== l.at && D.mode !== 'play') { l.at = want.id; l.act = 3; D.home = want.p; D.amble = null; this.endShow(D); if (near || Vector3.DistanceSquared(want.p, eye) < 150 * 150) D.goHome(); else D.place(want.p.x, want.p.z, want.p.y + 3, D.yaw); }
    if (near !== l.near) { l.near = near; D.body.model.root.setEnabled(near); } const night = G.hour < 6.6 || G.hour > 20.4; l.act -= dt;
    // the beam it carries between the timber and the site
    if (l.y.job === 'lift' && l.at.startsWith('site') && D.grounded && l.act < 0) { l.act = 4; if (l.leg % 2) { if (!l.m) { l.m = this.f.life.put('y_beams', D.pos.x, D.pos.z, 0, { pack: this.f.parts, s: .42, far: 150 }); l.load = newLoad(D.pos.x, D.pos.y, D.pos.z); } } else if (l.m) { this.f.life.drop(l.m); l.m = null; l.load = null; if (near) g.dust(D.pos, 10, 1.4); } l.leg++; }
    if (l.m && (!l.at.startsWith('site') || l.y.job !== 'lift')) { this.f.life.drop(l.m); l.m = null; l.load = null; } if (!near) { if (D.mode !== 'play') { if (D.flying) D.place(want.p.x, want.p.z, want.p.y + 3, D.yaw); } return; }
    if (l.m && l.load) { const q = l.load, c = this.g.world.col; haul(q, D.pos.x, D.pos.y + .2, D.pos.z, 1.7, .75, dt, (x, z, y) => c.ground(x, z, y + .5, .2)); l.m.position.set(q.x, q.y, q.z); l.m.rotation.y = q.yaw; }
    if (this.now?.L !== l && D.grounded && D.mode === 'perch') {
      const px = P.pos.x - D.pos.x, pz = P.pos.z - D.pos.z, d = Math.hypot(px, pz), foot = P.state === 'foot' && Math.abs(P.pos.y - D.pos.y) < 3; D.rest = night && l.at === 'home' && d > 3; if (!D.rest && l.act < 0) {
        this.endShow(D); if (l.at === 'home') { const h = want.p; if (foot && d < 13 && d > 3 && Math.hypot(P.pos.x - h.x, P.pos.z - h.z) < 20) { D.amble = V3(P.pos.x - px / d * 2.2, 0, P.pos.z - pz / d * 2.2); l.act = .7; } else { const a = R() * 6.28, r = 2 + R() * 6; D.amble = V3(h.x + Math.cos(a) * r, 0, h.z + Math.sin(a) * r); l.act = 4 + R() * 6; if (R() < .25) { D.amble = null; D.drive.crouch = .8; l.act = 1.4; } } }
        else if (l.at === 'field') { l.act = R() < .5 ? 2.2 : 4 + R() * 3; if (l.act < 2.5) D.drive.spit = 1; else { const a = R() * 6.28; D.amble = V3(FIELD[0] + Math.cos(a) * 6.5, 0, FIELD[1] + Math.sin(a) * 6.5); } } else if (l.at === 'grove') { l.act = R() < .5 ? 2.4 : 5; if (l.act < 3) D.drive.crouch = 1; else { const a = R() * 6.28; D.amble = V3(want.p.x + Math.cos(a) * 3.5, 0, want.p.z + Math.sin(a) * 3.5); } }
      } if (D.drive.spit > .5) { const h = D.body.head(V3()), s = Math.sin(D.yaw), c = Math.cos(D.yaw); fx.emit({ p: h, v: V3(s * 3.4 + (R() - .5), 1.2, c * 3.4 + (R() - .5)), life: 1, s0: .09, s1: .03, c: [.7, 1.2, 1.5], spr: Spr.Drop, g: 9, stretch: .05 }); } else if (l.at === 'grove' && D.drive.crouch > .5 && R() < dt * 14) fx.emit({ p: D.pos.add(V3((R() - .5) * 2.4, .1, (R() - .5) * 2.4)), v: V3(0, .9, 0), life: 1.4, s0: .1, s1: .02, c: [.8, 2, .7], add: 1, spr: Spr.Spark, turb: 1 });
    }
    D.update(dt, P.state === 'foot' ? P.pos : V3(0, 900, 0), false);
  }
  /** How many help right now, for the journal. */
  get helping() { return SKILLS.reduce((n, k) => n + helpers(this.f.s.brood, k), 0); }
}
