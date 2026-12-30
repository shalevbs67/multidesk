import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from './index';
import { feastOn, plant, PLANTS } from '../data/frontier';
import { BED_N, FIRST, GREAT, PLACES12 } from '../data/garden';
import { type Bed, grow, harvest, sow, stage } from '../quests/frontier';
import { loadModel } from '../core/assets';
import { Pack } from '../world/instances';
import { heightAt } from '../world/layout';
import { clear } from '../world/vegetation';
import { Spr } from '../rendering/fx';
import { G } from '../rendering/globals';
import { clamp, damp, V3 } from '../core/math';
import { t } from '../localization/he';
const R = Math.random; type Add = (d: number, text: string, run: () => void) => void;
const HUES: [number, number, number][] = [[1.5, .5, .7], [1.5, .9, .3], [.6, 1, 1.6], [1.2, .7, 1.6], [1.5, .8, 1.2], [.7, 1.5, .7]];
/** Twelve glazed beds around a fountain of flowers, tended by the gardener and the florist, and one more bed on the ship. */
export class Garden {
  private pack: Pack | null = null; private loading: Promise<void> | null = null; private look: { m: Mesh | null; key: string; k: number }[] = []; private at: Vector3[] = []; private wet: number[] = []; private air = 0;
  readonly size = BED_N;
  constructor(private f: Frontier) {}
  static reserve() { clear.push({ x: GREAT.x, z: GREAT.z, r: GREAT.r }); }
  private on(a: number, r: number) { const x = GREAT.x + Math.sin(a) * r, z = GREAT.z + Math.cos(a) * r; return V3(x, heightAt(x, z), z); }
  build() {
    const c = this.f.g.world.col; this.at = [...PLACES12.map(([a, r]) => this.on(a, r).add(V3(0, .36, 0))), this.f.ship.bed.add(V3(0, .42, 0))]; this.look = this.at.map(() => ({ m: null, key: '', k: 0 })); this.wet = this.at.map(() => 0);
    PLACES12.forEach(([a], i) => { const p = this.at[i]; c.box(p.x, p.z, GREAT.hx - .06, GREAT.hz - .06, a, p.y - 1.4, p.y + .05); }); const q = this.on(0, 0); c.circle(q.x, q.z, 1.95, q.y - 1, q.y + .6); c.circle(q.x, q.z, .5, q.y - 1, q.y + 4);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, g = this.on(a, GREAT.gate), p = this.on(a + Math.PI / 4, GREAT.outer); c.circle(p.x, p.z, .45, p.y - 1, p.y + 2.2); for (const s of [1.55, -1.55]) c.circle(g.x + Math.cos(a) * s, g.z - Math.sin(a) * s, .4, g.y - 1, g.y + 2.4); }
  }
  /** The models come when the founder draws near, or at once for the bed on the ship. */
  private load() {
    return this.loading ??= (async () => {
      const w = this.f.g.world, st = w.stage, prop = w.mats.prop, P = new Pack(st, await loadModel(st, 'garden.glb', null)), put = (n: string, p: Vector3, ry: number, far: number, live = false) => { const m = P.clone(n, live ? w.mats.wave : prop); m.position.copyFrom(p); m.rotation.y = ry; st.cast(m); st.range(m, 0, far); m.freezeWorldMatrix(); };
      put('g_heart', this.on(0, 0).add(V3(0, -.05, 0)), .4, 280); const tiles: { x: number; y: number; z: number; ry: number }[][] = [[], [], [], [], []]; let n = 0; const lay = (a: number, r: number) => { const p = this.on(a, r); tiles[n++ % 5].push({ x: p.x, y: p.y - .01, z: p.z, ry: n * 1.7 }); };
      for (let i = 0; i < 42; i++) lay(i / 42 * Math.PI * 2, GREAT.path); for (let i = 0; i < 18; i++) lay((i + .5) / 18 * Math.PI * 2, 2.72); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; for (const r of [3.7, 4.6, 5.45, 7.25, 8.15, 9.05, 9.95, 10.85, 11.75]) lay(a, r); put('g_arch', this.on(a, GREAT.gate).add(V3(0, -.06, 0)), a, 220, true); put('g_pot' + i % 2, this.on(a + Math.PI / 4, GREAT.outer).add(V3(0, -.05, 0)), i, 150); }
      tiles.forEach((L, i) => P.stamp('g_tile' + i, prop, L, { far: 90 })); for (let k = 0; k < 6; k++) P.stamp('g_bed' + k, prop, PLACES12.flatMap(([a], i) => (i % 6 === k ? [{ x: this.at[i].x, y: this.at[i].y - .40, z: this.at[i].z, ry: a }] : [])), { cast: true, far: 170 }); this.pack = P;
    })();
  }
  /** Where someone tending a bed stands: on the path between the two rings. */
  stand(i: number) { const [a, r] = PLACES12[i], out = r < GREAT.path, p = this.on(a, out ? r + 1.35 : r - 1.35); return { x: p.x, z: p.z, face: out ? a + Math.PI : a }; }
  /** Older saves know four beds: theirs stay as they are, and the rest are already planted. */
  private bed(i: number): Bed { const B = this.f.s.beds; while (B.length < BED_N) { const n = B.length, id = FIRST[n]; B.push({ plant: id, h: plant(id)!.hours * (.35 + .65 * ((n * .37) % 1)) }); } return i < BED_N ? B[i] : this.f.s.cabin; }
  /** Hours pass; a tended bed grows half again as fast. */
  pass(h: number) { for (let i = 0; i <= BED_N; i++) grow(this.bed(i), h * (i < BED_N ? 1.5 : 1)); }
  /** Rain from the water spell. */
  rain(p: Vector3, r: number) { this.at.forEach((q, i) => { if (Vector3.Distance(p, q) < r + 2.2 && this.bed(i).plant && this.f.ready('rain' + i, 6)) { grow(this.bed(i), 5); this.wet[i] = 1; if (this.f.ready('rainsound', .4)) this.f.g.audio.play('grow', q); for (let k = 0; k < 14; k++) this.f.g.world.fx.emit({ p: q.add(V3((R() - .5) * 2.2, .2, (R() - .5) * 1.3)), v: V3(0, 1 + R(), 0), life: 1.2, s0: .1, s1: .01, c: [.6, 2, .8], add: 1, spr: Spr.Spark, turb: 1 }); } }); }
  offers(p: Vector3, add: Add) {
    const dx = p.x - GREAT.x, dz = p.z - GREAT.z, far = Math.hypot(dx, dz); if (far > GREAT.r + 2) return; let b = -1, best = 1.2; PLACES12.forEach(([a], i) => { const q = this.at[i], x = p.x - q.x, z = p.z - q.z, u = x * Math.cos(a) - z * Math.sin(a), v = x * Math.sin(a) + z * Math.cos(a), d = Math.hypot(Math.max(0, Math.abs(u) - GREAT.hx), Math.max(0, Math.abs(v) - GREAT.hz)); if (d < best && Math.abs(p.y - q.y) < 2) { best = d; b = i; } });
    if (b >= 0) this.offer(this.bed(b), add, .3 + best * .4); else if (far < 3.7) { const L = this.all(), ripe = L.filter(q => stage(q) === 3), bare = L.filter(q => stage(q) < 0); if (ripe.length) add(1, t('garden.pickAll', { n: ripe.length }), () => this.gather(ripe)); else if (bare.length) add(1, t('garden.sowAll', { n: bare.length }), () => void this.sow(bare)); }
  }
  private all() { return PLACES12.map((_, i) => this.bed(i)); }
  offer(b: Bed, add: Add, d: number) { const f = this.f, g = f.g, k = stage(b); if (k === -1) add(d, t('garden.sow'), () => void this.sow([b])); else if (k === 3) add(d, t('garden.pick', { name: t('plant.' + b.plant) }), () => this.gather([b])); else add(d + .5, t('garden.see', { name: t('plant.' + b.plant) }), () => { const P = plant(b.plant)!; g.ui.toast(t('garden.left', { n: Math.max(1, Math.ceil((P.hours - b.h) / 1.5)) }), t('garden.water')); }); }
  private async sow(L: Bed[]) { const f = this.f, g = f.g, n = L.length, id = await g.ui.choose(t('garden.title'), t('garden.sub'), PLANTS.map(p => ({ id: p.id, icon: p.nectar ? 'nectar' : p.lure ? 'fish' : 'leaf', name: t('plant.' + p.id), desc: t(`garden.gives.${p.id}`), tag: p.seed ? t('items.cost', { n: p.seed * n }) : t('garden.free') }))); if (!id) return; const p = plant(id)!; if (p.seed && !f.spend(p.seed * n)) return; for (const b of L) sow(b, id); g.adv.reach(.8); g.audio.play('earth_rise', g.player.pos, .4); void g.saveTo('auto', true); }
  private gather(L: Bed[]) { const f = this.f, g = f.g, k = feastOn(f.s.day, f.s.called) === 'harvest' ? 2 : 1, got = L.map(harvest).filter(p => !!p); if (!got.length) return; g.adv.reach(.8); g.audio.play('grow', g.player.pos); f.hearts(g.player.pos.add(V3(Math.sin(g.player.yaw), .8, Math.cos(g.player.yaw))), 16, [1.4, 2, .7]); let pay = 0; for (const p of got) { if (p.nectar) g.adv.j.s.nectar += p.nectar * k; if (p.lure) f.s.lures += p.lure * k; pay += p.pay * k; } f.pay(pay); if (got.length === 1) g.ui.toast(t('garden.got', { name: t('plant.' + got[0].id) }), t(`garden.gives.${got[0].id}`)); else g.ui.toast(t('garden.gotAll', { n: got.length }), t('garden.gotAllSub')); void g.saveTo('auto', true); }
  update(dt: number) {
    const f = this.f, w = f.g.world, eye = f.g.stage.camera.position, d = Math.hypot(eye.x - GREAT.x, eye.z - GREAT.z), inside = f.ship.inside; if (!this.pack) { if (d < 300 || inside) void this.load(); return; } if (d > 180 && !inside) return;
    this.look.forEach((l, i) => { const b = this.bed(i), k = stage(b), key = k < 0 ? '' : k === 0 ? 'seed' : k === 1 ? 'sprout' : b.plant!, show = (i === BED_N) === inside; if (key !== l.key) { l.key = key; l.m?.dispose(); l.m = null; if (key && key !== 'seed') { l.m = this.pack!.clone('g_' + key, w.mats.wave); l.m.position.copyFrom(this.at[i]); l.m.rotation.y = i < BED_N ? PLACES12[i][0] : 0; l.m.receiveShadows = true; if (i === BED_N) l.m.alwaysSelectAsActiveMesh = true; else w.stage.range(l.m, 0, 130); w.stage.cast(l.m); l.k = .3; } } if (!l.m) return; if (l.m.isEnabled(false) !== show) l.m.setEnabled(show); if (!show) return;
      const P = plant(b.plant), z = i === BED_N ? .82 : 1, want = k === 3 ? 1 : k === 2 ? .55 + .35 * clamp((b.h / (P?.hours ?? 1) - .55) / .45) : .6 + b.h / (P?.hours ?? 1); l.k += (want - l.k) * damp(2.5, dt); l.m.scaling.set((.75 + .25 * l.k) * z, l.k * (1 + .015 * Math.sin(G.time * 2 + i)) * z, (.75 + .25 * l.k) * z); if (k === 3 && R() < dt * .5) w.fx.emit({ p: this.at[i].add(V3((R() - .5) * 2, .6 + R() * .5, (R() - .5))), v: V3(0, .3, 0), life: 1.4, s0: .08, s1: .01, c: [2, 1.7, .7], add: 1, spr: Spr.Spark }); this.wet[i] = Math.max(0, this.wet[i] - dt); });
    if (inside || d > 45 || (this.air -= dt) > 0) return; this.air = .07; const h = this.on(0, 0), a = R() * 6.28, up = R() < .4, r = up ? .6 : 1.08; w.fx.emit({ p: h.add(V3(Math.sin(a) * r, up ? 2.85 : 1.75, Math.cos(a) * r)), v: V3(Math.sin(a) * .7, .3, Math.cos(a) * .7), life: up ? .55 : .65, s0: .07, s1: .04, c: [.7, 1.4, 1.8], a: .8, add: 1, spr: Spr.Puff, g: 5 }); if (R() < .16) w.fx.emit({ p: this.on(a, 3 + R() * 7).add(V3(0, 1.6 + R(), 0)), v: V3(.4, -.1, .3 * (R() - .5)), life: 4, s0: .07, s1: .06, c: HUES[Math.floor(R() * 6)], spr: Spr.Leaf, spin: 3, turb: 1 });
  }
}
