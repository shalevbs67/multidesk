import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from '../frontier';
import type { Add, Task } from './settlement';
import { CLOTHS, CRESTS, PAINT, POLES, TALL } from '../data/emblem';
import { INKS } from '../data/life';
import { type Emblem, paint } from '../quests/emblem';
import { ownsLook } from '../quests/life';
import { makeMaterial } from '../rendering/uber';
import { BANNERS } from '../world/village';
import { heightAt } from '../world/layout';
import { smooth, V3 } from '../core/math';
import { t } from '../localization/he';
type P3 = [number, number, number];
/** Which side of which hull carries the sign: axis it faces, centre and size across and up. */
const SAIL: Record<string, { ax: 0 | 2; u: number; v: number; w: number; h: number; sides: number[] }> = { s_cargo: { ax: 2, u: 0, v: 3.75, w: 2.9, h: 2.175, sides: [1, -1] }, s_great: { ax: 2, u: 0, v: 6.55, w: 3.5, h: 2.625, sides: [1, -1] }, ship: { ax: 0, u: 0, v: 8.45, w: 4.4, h: 3.3, sides: [1, -1] } };
/** One sign for both towns, drawn by the founder: on the great poles, the banners, the wagons, the sails and every flag that is built. */
export class Emblems {
  private tex!: RawTexture; private mat!: StandardMaterial; private still!: StandardMaterial; private px = new Uint8Array(PAINT.w * PAINT.h * 4); private made = new Map<string, Mesh>(); private all: { m: Mesh; of: Mesh | null }[] = []; private big: Mesh[] = []; private trial: Emblem | null = null; private busy = false; private late = new Map<Mesh, string>();
  constructor(private f: Frontier) {}
  private get g() { return this.f.g; }
  get s(): Emblem | undefined { return this.f.s.emblem; }
  private get shown() { return this.trial ?? this.s; }
  // ---------------------------------------------------------------- cloth
  private shape(name: string, nx: number, ny: number, at: (u: number, v: number) => P3, wave: (u: number, v: number) => number, extra?: (P: number[], N: number[], U: number[], W: number[], I: number[]) => void) {
    const m = new Mesh(name, this.g.stage.scene), v = new VertexData(), P: number[] = [], N: number[] = [], U: number[] = [], W: number[] = [], I: number[] = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { P.push(...at(i / nx, j / ny)); U.push(i / nx, j / ny); W.push(wave(i / nx, j / ny), 0); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    VertexData.ComputeNormals(P, I, N, { useRightHandedSystem: true }); extra?.(P, N, U, W, I); v.positions = P; v.normals = N; v.uvs = U; v.uvs2 = W; v.colors = new Array(P.length / 3 * 4).fill(1); v.indices = I; v.applyToMesh(m); m.setEnabled(false); m.isPickable = false; this.made.set(name, m); this.f.craft.pack.proto.set(name, m); return m;
  }
  load() {
    const st = this.g.stage; this.tex = RawTexture.CreateRGBATexture(this.px, PAINT.w, PAINT.h, st.scene, true, false, 3); this.tex.wrapU = this.tex.wrapV = 0; this.tex.anisotropicFilteringLevel = 4; const decal = { tex: this.tex, c: [1, 1, 1] }; this.mat = makeMaterial(st.scene, 'emblem', 'prop', st.tex, { decal, wave: true, twoSided: true }); this.still = makeMaterial(st.scene, 'emblemStill', 'prop', st.tex, { decal, twoSided: true });
    // hangs from the bar of a pole; on a cart, with a thin pole of its own that takes the colour of the rim
    this.shape('e_flag', 8, 6, (u, v) => [.05 + u, 4 - v * .75, .03 * Math.sin(v * 5 + u * 3) * v], (_, v) => v ** 1.3 * .5);
    this.shape('e_mini', 6, 5, (u, v) => [.03 + u * .8, 1.72 - v * .6, .03 * Math.sin(v * 5 + u * 3) * v], (_, v) => v ** 1.3 * .22, (P, N, U, W, I) => { const box = (a: P3, b: P3) => { for (const [ax, s] of [[0, 1], [0, -1], [2, 1], [2, -1], [1, 1], [1, -1]] as const) { const n = P.length / 3, o = [0, 1, 2].filter(q => q !== ax); for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const p = [0, 0, 0]; p[ax] = s > 0 ? b[ax] : a[ax]; p[o[0]] = i ? b[o[0]] : a[o[0]]; p[o[1]] = j ? b[o[1]] : a[o[1]]; P.push(...p); const k = [0, 0, 0]; k[ax] = s; N.push(...k); U.push(.012, .5); W.push(0, 0); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); } }; box([-.022, 0, -.022], [.022, 1.8, .022]); box([0, 1.71, -.014], [.84, 1.735, .014]); });
    // lies on the front of the banners that already hang in the square
    this.shape('e_crest', 7, 6, (u, v) => { const x = (u - .5) * .92, y = -.45 * 3.1 - (v - .5) * .69, V = -y / 3.1, U = x / 1.2 + .5; return [x, 4.74 + y, .13 + .06 * Math.sin(V * 5 + U * 2) * V + .1]; }, (_, v) => (.45 + (v - .5) * .69 / 3.1) ** 1.4 * .9);
    const col = this.g.world.col; for (const p of [POLES.e, POLES.v]) { const y = heightAt(p.x, p.z), k = { pack: this.f.craft.pack, s: TALL, far: 320, y: y - .04 }; this.f.life.put('a_flag', p.x, p.z, p.ry, k); col.circle(p.x, p.z, .3, y - 1, y + 8); const m = this.put('e_flag', p.x, y - .04, p.z, p.ry, TALL, 420); this.big.push(m); }
    for (const [x, z] of BANNERS) { const m = this.put('e_crest', x, heightAt(x, z), z, Math.atan2(-x, -z), 1, 150); this.big.push(m); } this.fresh();
  }
  private clone(name: string, still = false) { const m = this.f.craft.pack.clone(name, still ? this.still : this.mat); m.receiveShadows = false; return m; }
  /** A cloth that stays where it is. */
  put(name: string, x: number, y: number, z: number, ry: number, s: number, far: number) { const m = this.clone(name); m.position.set(x, y, z); m.rotation.y = ry; m.scaling.setAll(s); m.computeWorldMatrix(true); this.g.stage.range(m, 0, far); this.add(m, null); return m; }
  private add(m: Mesh, of: Mesh | null) { m.isVisible = !!this.shown; this.all.push({ m, of }); }
  drop(m: Mesh | null) { if (!m) return; this.all = this.all.filter(q => q.m !== m); this.f.life.drop(m); }
  /** A small flag on something that moves. */
  fly(on: Mesh, x: number, y: number, z: number, ry = Math.PI / 2, s = 1) { const m = this.clone('e_mini'); m.parent = on; m.position.set(x, y, z); m.rotation.y = ry; m.scaling.setAll(s); m.alwaysSelectAsActiveMesh = on.alwaysSelectAsActiveMesh; this.add(m, on); }
  /** The sign on the sails of a ship, laid on their own curve. Cut the first time a sign exists. */
  sail(on: Mesh, kind: string) { if (kind === 's_row') { this.fly(on, 0, .25, -1.5); return; } if (!this.shown) { this.late.set(on, kind); return; } const S = SAIL[kind]; if (!S || on.isDisposed()) return; for (const d of S.sides) { const n = `e_${kind}${d}`; if (!this.made.has(n)) this.cut(n, on, S, d); const m = this.clone(n, true); m.parent = on; this.add(m, on); } }
  private cut(name: string, on: Mesh, S: (typeof SAIL)[string], d: number) {
    const X = on.getVerticesData('position')!, I = on.getIndices()!, a = S.ax === 2 ? 0 : 2, NX = 8, NY = 6, D: number[] = [], thin = S.ax === 2, k = thin ? 1 : d; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const u = S.u + (i / NX - .5) * S.w, v = S.v + (.5 - j / NY) * S.h; let best = -1e9; for (let q = 0; q < I.length; q += 3) { const A = I[q] * 3, B = I[q + 1] * 3, C = I[q + 2] * 3, y0 = X[A + 1], y1 = X[B + 1], y2 = X[C + 1]; if ((y0 < v && y1 < v && y2 < v) || (y0 > v && y1 > v && y2 > v)) continue; const x0 = X[A + a], x1 = X[B + a], x2 = X[C + a], e = (y1 - y2) * (x0 - x2) + (x2 - x1) * (y0 - y2); if (Math.abs(e) < 1e-9) continue; const p = ((y1 - y2) * (u - x2) + (x2 - x1) * (v - y2)) / e, r = ((y2 - y0) * (u - x2) + (x0 - x2) * (v - y2)) / e; if (p < 0 || r < 0 || p + r > 1) continue; best = Math.max(best, k * (p * X[A + S.ax] + r * X[B + S.ax] + (1 - p - r) * X[C + S.ax])); } D.push(best); }
    // a rib or a mast in the way lifts the whole cloth a little instead of folding it
    const N = NX + 1, ok = D.filter(v => v > -1e8), mid = ok.length ? ok.reduce((p, q) => p + q, 0) / ok.length : 0, at = (i: number, j: number) => { const v = D[j * N + i]; return v > -1e8 ? v : mid; }, flat = (i: number, j: number) => { const L = [i - 1, i, i + 1].filter(q => q >= 0 && q < N).map(q => at(q, j)); return thin ? at(i, j) : Math.max(...L); };
    this.shape(name, NX, NY, (p, q) => { const x = flat(Math.round((d < 0 ? p : 1 - p) * NX), Math.round(q * NY)), o = k * x + d * .08, u = S.u + (p - .5) * S.w, v = S.v + (.5 - q) * S.h; return thin ? [d * u, v, k * flat(Math.round((d > 0 ? p : 1 - p) * NX), Math.round(q * NY)) + d * .08] : [o, v, S.u - d * (p - .5) * S.w]; }, () => 0);
  }
  // ---------------------------------------------------------------- the founder draws
  /** The cloth takes the present drawing, everywhere at once. */
  private fresh() { const e = this.shown; if (e) { paint(e, this.px); this.tex.update(this.px); if (this.late.size) { const L = [...this.late]; this.late.clear(); for (const [m, k] of L) if (!m.isDisposed()) this.sail(m, k); } } this.show(); }
  private show() { const on = !!this.shown; this.all = this.all.filter(q => !q.m.isDisposed()); for (const q of this.all) q.m.isVisible = on && (!q.of || q.of.isVisible); }
  sync() { if (!this.tex) return; this.trial = null; this.busy = false; this.fresh(); }
  /** The pole of the town the founder stands in. */
  private near(p: Vector3) { return Object.values(POLES).find(q => Math.hypot(p.x - q.x, p.z - q.z) < 2.2); }
  offers(p: Vector3, add: Add) { if (this.busy || !this.tex) return; const q = this.near(p); if (q) add(.6, t(this.s ? 'emblem.again' : 'emblem.make'), () => void this.draw(q)); }
  task(): Task | null { if (this.s || !this.f.settle.open || this.f.s.day < 2) return null; const p = POLES.e; return { id: 'emblem', title: t('emblem.title'), text: t('emblem.todo'), n: 0, of: 1, at: V3(p.x, heightAt(p.x, p.z) + 2.6, p.z) }; }
  private view(q: { x: number; z: number; ry: number }, up = 0) {
    const C = V3(q.x + Math.cos(q.ry) * 1.1, heightAt(q.x, q.z) + 7.2 - up, q.z - Math.sin(q.ry) * 1.1), n = V3(Math.sin(q.ry), 0, Math.cos(q.ry)), r = V3(n.z, 0, -n.x), wide = innerWidth > innerHeight, eye = C.add(n.scale(wide ? 6 : 7.5)).add(V3(0, -1.6, 0)), look = up ? C.clone() : wide ? C.add(r.scale(1.35)) : C.add(V3(0, -1.9, 0)); if (wide && !up) eye.addInPlace(r.scale(.9)); this.g.cam.shot = { eye, look };
  }
  private async draw(q: { x: number; z: number; ry: number }) {
    const g = this.g, was = this.s, first: Emblem = was ?? { c: 'royal', i: 'gold', b: CRESTS[0].bits }; this.busy = true; g.busy = true; try {
      this.trial = first; this.fresh(); this.view(q); let e = first; const keep = await g.ui.studio({ title: t('emblem.title'), look: { saddle: first.c, wing: '', ink: first.i, stencil: first.b }, owns: (_, id) => ownsLook(this.f.life.s, 'stencil', id), change: k => { if (!k.stencil) return; e = { c: k.saddle, i: k.ink, b: k.stencil }; this.trial = e; this.fresh(); }, cloths: CLOTHS, more: CRESTS });
      this.trial = null; if (!keep || (was && JSON.stringify(e) === JSON.stringify(was))) { this.fresh(); g.cam.shot = null; return; } this.f.s.emblem = e; this.fresh(); await this.hoist(q); g.adv.say(t('emblem.done'), t('emblem.doneSub'), 'chime'); if (!was) this.f.settle.deed(2); void g.saveTo('auto', true);
    } finally { this.trial = null; g.cam.shot = null; g.busy = false; this.busy = false; }
  }
  /** Up it goes, in both towns at once. */
  private hoist(q: { x: number; z: number; ry: number }) {
    const M = this.big.slice(0, 2), Y = [POLES.e, POLES.v].map(p => heightAt(p.x, p.z) - .04), P = this.g.player; this.view(q, 2.4); this.g.audio.play('wingbeat', P.pos, .5); return new Promise<void>(done => { this.rise = { k: 0, M, Y, done, q }; });
  }
  private rise: { k: number; M: Mesh[]; Y: number[]; done: () => void; q: { x: number; z: number; ry: number } } | null = null; private wait = 0;
  update(dt: number) {
    if (!this.tex) return; const r = this.rise; if (r) { r.k = Math.min(1, r.k + dt / 2.6); const u = 5.6 * (1 - smooth(0, 1, r.k)); r.M.forEach((m, i) => { m.position.y = r.Y[i] - u; m.computeWorldMatrix(true); }); if (r.k >= 1) { this.rise = null; const c = INKS.find(x => x.id === this.s!.i)!.c.map(v => .5 + v * 2) as P3; for (let i = 0; i < 4; i++) this.f.settle.sparks(V3(r.q.x + Math.cos(r.q.ry) * (.3 + i * .6), r.Y[0] + 7.4, r.q.z - Math.sin(r.q.ry) * (.3 + i * .6)), c, 12, 1.6); this.g.audio.play('chime', this.g.player.pos, .5); setTimeout(r.done, 700); } }
    if (this.shown && (this.wait -= dt) <= 0) { this.wait = .3; this.show(); }
  }
}
