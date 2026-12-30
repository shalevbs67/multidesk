import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from '../frontier';
import type { Add, Task } from './settlement';
import type { Field } from '../ui/field';
import { BARE, BED, type Bone, BONES, MIDDLE, SITE, SMALL, type Small } from '../data/dig';
import { type Dig, found, kept, layer, left, newDig, opened, place, waiting, whole } from '../quests/dig';
import { loadModel } from '../core/assets';
import { Pack } from '../world/instances';
import { clear } from '../world/vegetation';
import { heightAt } from '../world/layout';
import { makeMaterial } from '../rendering/uber';
import { Spr } from '../rendering/fx';
import { G } from '../rendering/globals';
import { clamp, damp, noise2, smooth, V3 } from '../core/math';
import { lines, t } from '../localization/he';
import { ACT } from './folk';
const { nx: NX, nz: NZ, hx: HX, hz: HZ } = BED, W = NX + 1, N = W * (NZ + 1), SIZE = .19, STAND = .455;
/** Something under the sand: how high it reaches over every point of the bed. */
interface Under { m: Mesh; top: Float32Array; cells: number; small: Small | null; done: boolean }
interface Work { f: Field; bone: Under | null; more: Under[]; glints: { i: number; done: boolean }[]; at: Vector3 | null; down: boolean; seen: Vector3; free: number; out: number; lift: number; over: (ok: boolean) => void }
interface Build { f: Field; bone: Bone; m: Mesh; fly: number; wrong: number; ghosts: Map<Bone, Mesh>; over: () => void }
/** The dig: brushing sand off old bones with a finger, and putting the giant together again. */
export class Digging {
  private pack: Pack | null = null; private loading: Promise<void> | null = null; private sand: Mesh | null = null; private P = new Float32Array(N * 3); private Q = new Float32Array(N * 3); private I: number[] = []; private h = new Float32Array(N); private tone = new Float32Array(N); private C = new Float32Array(N * 4).fill(1); private still: Mesh[] = []; private shown = new Map<string, Mesh>(); private work: Work | null = null; private build: Build | null = null; private brush: Mesh | null = null; private busy = false; private ghost: StandardMaterial | null = null; private y = 0; private dust = 0; private hiss = 0;
  constructor(private f: Frontier) {}
  static reserve() { clear.push({ ...SITE.bed, r: 2.6 }, { x: SITE.camp.x, z: SITE.camp.z, r: 2.2 }, { x: SITE.stand.x - 2.6, z: SITE.stand.z, r: 2.6 }, { x: SITE.stand.x + 1.6, z: SITE.stand.z, r: 2.6 }, { x: SITE.table.x, z: SITE.table.z, r: 1.7 }); }
  private get g() { return this.f.g; }
  get s(): Dig { return this.f.s.dig ??= newDig(); }
  private get day() { return this.f.settle.day; }
  walls() {
    const c = this.g.world.col, at = (p: { x: number; z: number; ry?: number }, u: number, v: number, hx: number, hz: number, h: number) => { const r = p.ry ?? 0, x = p.x + u * Math.cos(r) + v * Math.sin(r), z = p.z - u * Math.sin(r) + v * Math.cos(r), y = heightAt(p.x, p.z); c.box(x, z, hx, hz, r, y - 1, y + h); };
    at(SITE.bed, 0, 0, 1.6, 1.25, .7); for (const u of [-1.5, 1.5]) for (const v of [-1, 1]) at(SITE.camp, u, v, .1, .1, 2.6); at(SITE.camp, 0, -.35, 1.1, .45, .9); at(SITE.camp, -.75, .55, .42, .32, .6); at(SITE.stand, 0, -.6, 1.55, 4.05, 3.4); at(SITE.table, 0, 0, 1.75, .4, 1.1);
  }
  // ---------------------------------------------------------------- what stands there
  private load() {
    return this.loading ??= (async () => {
      const w = this.g.world, st = w.stage, prop = w.mats.prop, P = this.pack = new Pack(st, await loadModel(st, 'dig.glb', null)), put = (n: string, p: { x: number; z: number; ry?: number }, far = 190) => { const m = P.clone(n, prop); m.position.set(p.x, heightAt(p.x, p.z) - .03, p.z); m.rotation.y = p.ry ?? 0; st.cast(m); st.range(m, 0, far); m.freezeWorldMatrix(); this.still.push(m); }; { let y = -99; for (let a = -1.4; a < 1.5; a += .4) for (let b = -1.1; b < 1.2; b += .4) y = Math.max(y, heightAt(SITE.bed.x + a, SITE.bed.z + b)); this.y = y; }
      for (const [q, r] of [[SITE.bed, 2.1], [SITE.camp, 1.7], [SITE.table, 1.5], [{ x: SITE.stand.x - 2.6, z: SITE.stand.z }, 2.2], [{ x: SITE.stand.x + .1, z: SITE.stand.z }, 2.2], [{ x: SITE.stand.x + 2, z: SITE.stand.z }, 2]] as const) this.f.crews.floor(q.x, q.z, r, true); put('f_bed', SITE.bed); { const b = this.still[0]; b.unfreezeWorldMatrix(); b.position.y = this.y; b.freezeWorldMatrix(); } put('f_camp', SITE.camp); put('f_plinth', SITE.stand, 260); put('f_case', SITE.table);
      const m = this.sand = new Mesh('sand', st.scene), v = new VertexData(), C: number[] = [], U: number[] = [], X: number[] = []; for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const k = j * W + i, a = .5 + .5 * noise2(i * .23, j * .23, 7), b = 1 + .05 * Math.sin(i * 12.9 + j * 78.2); this.P[k * 3] = (i / NX - .5) * 2 * HX; this.P[k * 3 + 2] = (j / NZ - .5) * 2 * HZ; C.push(1, 1, 1, 1); this.tone[k] = (.8 + .2 * a) * b; U.push(0, 0); X.push(0, 0); } for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = j * W + i, b = a + W; this.I.push(a, a + 1, b, a + 1, b + 1, b); }
      v.positions = this.P; v.normals = this.Q; v.indices = this.I; v.colors = C; v.uvs = U; v.uvs2 = X; v.applyToMesh(m, true); m.material = prop; m.position.set(SITE.bed.x, this.y, SITE.bed.z); m.receiveShadows = true; m.isPickable = false; m.hasVertexAlpha = false; st.range(m, 0, 130); const b = this.brush = P.clone('f_brush', prop); b.alwaysSelectAsActiveMesh = true; b.setEnabled(false); this.fill(this.s.all); this.show();
    })();
  }
  /** Fresh sand, a little uneven, the same for the same layer. */
  private fill(seed: number) { for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) this.h[j * W + i] = BED.sand - .03 + .05 * noise2(i * .13 + seed * 9.1, j * .13, 5) + .012 * noise2(i * .6, j * .6 + seed, 9); this.flat(); }
  private flat() { const p = this.P; for (let k = 0; k < N; k++) { p[k * 3 + 1] = this.h[k]; const d = clamp(this.h[k] / BED.sand), v = this.tone[k], o = k * 4; this.C[o] = Math.sqrt((.17 + .30 * d) * v); this.C[o + 1] = Math.sqrt((.095 + .20 * d) * v); this.C[o + 2] = Math.sqrt((.045 + .085 * d) * v); this.C[o + 3] = .72 + .28 * d; } VertexData.ComputeNormals(p, this.I, this.Q, { useRightHandedSystem: true }); for (let i = 1; i < this.Q.length; i += 3) if (this.Q[i] < 0) { this.Q[i] *= -1; this.Q[i - 1] *= -1; this.Q[i + 1] *= -1; } this.sand!.updateVerticesData(VertexBuffer.PositionKind, p); this.sand!.updateVerticesData(VertexBuffer.NormalKind, this.Q); this.sand!.updateVerticesData(VertexBuffer.ColorKind, this.C); }
  private home(m: Mesh) { const q = SITE.stand; m.position.set(q.x, heightAt(q.x, q.z) - .03 + STAND, q.z); m.rotationQuaternion = null; m.rotation.set(0, q.ry, 0); m.scaling.setAll(1); }
  /** What has been put together, and the small finds on their table. */
  private show() {
    if (!this.pack) return; const w = this.g.world, st = w.stage, s = this.s; for (const [k, m] of this.shown) if (!(BONES.includes(k as Bone) ? s.put.includes(k as Bone) : s.small.includes(k as Small))) { this.f.life.drop(m); this.shown.delete(k); }
    for (const b of s.put) if (!this.shown.has(b)) { const m = this.pack.clone('f_' + b, w.mats.prop); this.home(m); st.cast(m); st.range(m, 0, 260); m.computeWorldMatrix(true); this.shown.set(b, m); }
    for (const e of s.small) if (!this.shown.has(e)) { const m = this.pack.clone('e_' + e, w.mats.prop), q = SITE.table, u = (SMALL.indexOf(e) - 2) * .66, c = Math.cos(q.ry), n = Math.sin(q.ry); m.position.set(q.x + u * c, heightAt(q.x, q.z) + .87, q.z - u * n); m.rotation.set(.38, q.ry, 0); st.cast(m); st.range(m, 0, 60); m.computeWorldMatrix(true); this.shown.set(e, m); }
  }
  sync() { this.stop(); if (this.pack) { this.show(); this.fill(this.s.all); } }
  // ---------------------------------------------------------------- the finger in the sand
  private under(name: string, seed: number, small: Small | null, taken: Under[]): Under | null {
    const m = this.pack!.clone(name, this.g.world.mats.prop), r = (k: number) => { const v = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }; m.alwaysSelectAsActiveMesh = true; this.g.world.stage.cast(m); const X = m.getVerticesData(VertexBuffer.PositionKind)!, I = m.getIndices()!, sc = small ? .62 : 1; m.scaling.setAll(sc);
    for (let go = 0; go < 24; go++) {
      const ry = small ? r(go) * 6.28 : (r(1) - .5) * .5 + (r(2) > .5 ? Math.PI : 0), px = (r(3 + go * 2) - .5) * 2 * (small ? 1.15 : .32), pz = (r(4 + go * 2) - .5) * 2 * (small ? .82 : .3), c = Math.cos(ry) * sc, n = Math.sin(ry) * sc, top = new Float32Array(N).fill(-1), at = (k: number) => [(X[k * 3] * c + X[k * 3 + 2] * n + px + HX) / (2 * HX) * NX, X[k * 3 + 1] * sc + BED.floor, (-X[k * 3] * n + X[k * 3 + 2] * c + pz + HZ) / (2 * HZ) * NZ]; let cells = 0, out = false;
      for (let q = 0; q < I.length; q += 3) { const A = at(I[q]), B = at(I[q + 1]), C = at(I[q + 2]), x0 = Math.ceil(Math.min(A[0], B[0], C[0])), x1 = Math.floor(Math.max(A[0], B[0], C[0])), z0 = Math.ceil(Math.min(A[2], B[2], C[2])), z1 = Math.floor(Math.max(A[2], B[2], C[2])), e = (B[2] - C[2]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[2] - C[2]); if (x0 < 1 || z0 < 1 || x1 >= NX || z1 >= NZ) out = true; if (Math.abs(e) < 1e-9) continue; for (let z = Math.max(0, z0); z <= Math.min(NZ, z1); z++) for (let x = Math.max(0, x0); x <= Math.min(NX, x1); x++) { const u = ((B[2] - C[2]) * (x - C[0]) + (C[0] - B[0]) * (z - C[2])) / e, v = ((C[2] - A[2]) * (x - C[0]) + (A[0] - C[0]) * (z - C[2])) / e; if (u < -.01 || v < -.01 || u + v > 1.01) continue; const y = u * A[1] + v * B[1] + (1 - u - v) * C[1], k = z * W + x; if (top[k] < 0) cells++; if (y > top[k]) top[k] = y; } }
      if (out || taken.some(o => { for (let k = 0; k < N; k++) if (o.top[k] > 0 && top[k] > 0) return true; return false; })) continue; m.position.set(SITE.bed.x + px, this.y + BED.floor, SITE.bed.z + pz); m.rotation.y = ry; m.computeWorldMatrix(true); for (let k = 0; k < N; k++) if (top[k] > BED.sand - .06) top[k] = BED.sand - .06; return { m, top, cells, small, done: false };
    }
    this.f.life.drop(m); return null;
  }
  private bare(u: Under) { let n = 0; for (let k = 0; k < N; k++) if (u.top[k] > 0 && this.h[k] < u.top[k] - .006) n++; return n / u.cells; }
  private async dig() {
    const g = this.g, P = g.player; if (this.busy) return; this.busy = true; g.busy = true; await this.load(); const s = this.s, L = layer(s), seed = s.all + 1, B = SITE.bed; this.fill(seed); const bone = L.bone ? this.under('d_' + L.bone, seed, null, []) : null, more: Under[] = []; if (L.small) { const e = this.under('e_' + L.small, seed + 50, L.small, bone ? [bone] : []); if (e) more.push(e); }
    const glints: Work['glints'] = []; for (let i = 0; glints.length < L.glints && i < 60; i++) { const r = Math.sin(seed * 91.7 + i * 47.3) * 9999, x = 4 + Math.floor((r - Math.floor(r)) * (NX - 8)), q = r * 7.7, z = 4 + Math.floor((q - Math.floor(q)) * (NZ - 8)), k = z * W + x; if ([bone, ...more].some(u => u && u.top[k] > 0)) continue; glints.push({ i: k, done: false }); }
    const back = P.pos.clone(), was = P.yaw; await g.ui.fade(() => { P.teleport(V3(B.x + 2.05, this.y + .03, B.z + .1)); P.yaw = -Math.PI / 2; P.face = -Math.PI / 2; g.cloak.reset(); this.view(); }); let ok = false;
    try {
      ok = await new Promise<boolean>(over => { const f = g.ui.field({ title: t('dig.title'), hint: t('dig.hint'), leave: t('dig.leave'), hand: (x, y, down) => { const w = this.work; if (!w) return; w.at = this.ground(x, y); w.down = down; }, keys: (x, y) => { const w = this.work; if (!w || w.free) return; const a = w.at ?? w.seen.clone(); w.at = V3(clamp(a.x - x * .012, B.x - HX, B.x + HX), a.y, clamp(a.z - y * .012, B.z - HZ, B.z + HZ)); w.down = true; } }, () => { if (this.work) over(this.work.free > 0); }); this.work = { f, bone, more, glints, at: null, down: false, seen: V3(B.x, this.y + .4, B.z - .5), free: 0, out: 0, lift: 0, over }; });
      if (ok) { opened(s, this.day); if (L.bone) { found(s, L.bone); this.f.settle.deed(1); await g.ui.say(t(`dig.bone.${L.bone}.name`), lines(`dig.bone.${L.bone}.text`)); } else this.f.settle.deed(1); void g.saveTo('auto', true); }
    } finally { await g.ui.fade(() => { this.clean(); this.fill(this.s.all + 1); g.cam.shot = null; P.face = null; P.teleport(back); P.yaw = was; g.cam.snap(P.pos.add(V3(0, 1.5, 0))); g.cloak.reset(); }); g.busy = false; this.busy = false; }
    if (ok && L.bone) g.ui.toast(t(waiting(s).length && s.got.length < BONES.length ? 'dig.next' : 'dig.last'));
  }
  private view() { const B = SITE.bed, tall = innerWidth < innerHeight, c = V3(B.x, this.y + .25, B.z), k = tall ? 1.75 : 1; this.g.cam.shot = { eye: c.add(V3(0, 2.75 * k, -1.55 * k)), look: c.add(V3(0, 0, tall ? .15 : .12)) }; }
  /** Where a finger on the screen meets the sand. */
  private ground(x: number, y: number) { const R = this.g.stroll.sight(x, y), h = this.y + BED.sand * .75, k = (h - R.from.y) / R.dir.y, p = R.from.add(R.dir.scale(k)), B = SITE.bed; return k > 0 && Math.abs(p.x - B.x) < HX + .4 && Math.abs(p.z - B.z) < HZ + .4 ? p : null; }
  private stroke(a: Vector3, b: Vector3, dt: number) {
    const B = SITE.bed, n = Math.max(1, Math.ceil(Vector3.Distance(a, b) / .06)), rate = Math.min(.04, .8 * dt); let moved = 0; for (let q = 1; q <= n; q++) { const x = (a.x + (b.x - a.x) * q / n - B.x + HX) / (2 * HX) * NX, z = (a.z + (b.z - a.z) * q / n - B.z + HZ) / (2 * HZ) * NZ, rx = SIZE / (2 * HX) * NX, rz = SIZE / (2 * HZ) * NZ; for (let j = Math.max(0, Math.ceil(z - rz)); j <= Math.min(NZ, z + rz); j++) for (let i = Math.max(0, Math.ceil(x - rx)); i <= Math.min(NX, x + rx); i++) { const d = Math.hypot((i - x) / rx, (j - z) / rz); if (d >= 1) continue; const k = j * W + i, was = this.h[k]; this.h[k] = Math.max(BED.floor + .008, was - (1 - d * d) * (rate / Math.sqrt(n) + .003)); moved += was - this.h[k]; } }
    return moved;
  }
  private brushing(w: Work, dt: number) {
    const g = this.g, fx = g.world.fx, b = this.brush!, B = SITE.bed, H = g.hero; H.overlay = { pose: ACT.kneel(G.time, w.down && !w.free ? 1 : 0), w: 1, rate: 8 };
    if (w.free) { this.lifting(w, dt); return; } const on = !!w.at; b.setEnabled(on); if (!w.at) { w.f.draw(); return; } const to = w.at, was = w.seen.clone(); Vector3.LerpToRef(w.seen, to, damp(26, dt), w.seen); const i = clamp(Math.round((w.seen.x - B.x + HX) / (2 * HX) * NX), 0, NX), j = clamp(Math.round((w.seen.z - B.z + HZ) / (2 * HZ) * NZ), 0, NZ), y = Math.max(this.h[j * W + i], w.bone?.top[j * W + i] ?? 0), v = Vector3.Distance(was, w.seen) / Math.max(dt, .001), wag = w.down ? Math.sin(G.time * 17) * .16 : 0;
    b.position.set(w.seen.x + wag * .12, this.y + y + (w.down ? .0 : .1), w.seen.z); b.rotation.set(-.2, -.5, wag); if (w.down) {
      const moved = this.stroke(was, w.seen, dt); if (moved > .002) { this.flat(); if ((this.dust -= dt) <= 0) { this.dust = .05; fx.emit({ p: b.position.add(V3((Math.random() - .5) * .2, .03, (Math.random() - .5) * .2)), v: V3((Math.random() - .5) * .5, .25 + Math.random() * .3, (Math.random() - .5) * .5), life: .7, s0: .05, s1: .16, c: [.78, .62, .38], a: .4, add: 0, spr: Spr.Puff }); } if ((this.hiss -= dt) <= 0 && v > .3) { this.hiss = .42; g.audio.play('sweep', b.position, .35); } }
      for (const q of w.glints) if (!q.done && this.h[q.i] < .16) { q.done = true; const p = V3(B.x + this.P[q.i * 3], this.y + .2, B.z + this.P[q.i * 3 + 2]); this.f.settle.sparks(p, [2.2, 1.7, .7], 12, .3); this.f.pay(1); g.audio.play('gem', p, .5); }
      for (const u of w.more) if (!u.done && this.bare(u) > .7) { u.done = true; if (kept(this.s, u.small!)) { this.show(); this.f.settle.sparks(u.m.position.clone(), [1.6, 1.3, .7], 22, .5); g.audio.play('chime', u.m.position, .5); g.ui.toast(t(`dig.small.${u.small!}.name`), t(`dig.small.${u.small!}.text`)); void g.saveTo('auto', true); } }
    }
    const all = w.bone ? [w.bone] : w.more, k = all.length ? all.reduce((p, u) => p + Math.min(1, u.done && u.small ? 1 : this.bare(u) / BARE), 0) / all.length : w.glints.filter(q => q.done).length / Math.max(1, w.glints.length); w.f.bar(k); w.f.hint(t(k > .04 && k < 1 ? 'dig.more' : 'dig.hint')); w.f.draw(); if (k >= 1) { w.free = .001; b.setEnabled(false); w.f.hint(t('dig.free')); }
  }
  /** The last sand runs off by itself, and the bone comes up into the light. */
  private lifting(w: Work, dt: number) {
    w.free += dt; if (w.free < .8) { const k = damp(7, dt); for (let i = 0; i < N; i++) if (w.bone && w.bone.top[i] > 0) this.h[i] += (Math.min(this.h[i], BED.floor + .008) - this.h[i]) * k; this.flat(); } const u = w.bone, g = this.g; if (!u || w.free < .55) { if (!u && w.free > .9) w.f.end(); return; }
    if (!w.lift) { w.lift = 1; g.audio.play('chime', u.m.position, .7); this.f.settle.sparks(u.m.position.add(V3(0, .3, 0)), [2.2, 1.8, 1], 40, 1.3); w.out = u.m.rotation.y; } const q = smooth(.55, 1.7, w.free), B = SITE.bed; u.m.position.x += (B.x - u.m.position.x) * damp(3, dt); u.m.position.z += (B.z - .25 - u.m.position.z) * damp(3, dt); u.m.position.y = this.y + BED.floor + q * .95; u.m.rotation.set(-.75 * q, w.out + Math.sin((w.free - .55) * 1.5) * .35 * q, 0); if (w.free > 2.6) w.f.end();
  }
  private clean() { const w = this.work; this.work = null; if (w) for (const u of [w.bone, ...w.more]) if (u) this.f.life.drop(u.m); this.brush?.setEnabled(false); const H = this.g.hero; if (H.overlay) H.overlay = { ...H.overlay, w: 0, rate: 7 }; }
  // ---------------------------------------------------------------- the giant stands up
  private spot(b: Bone) { const q = SITE.stand, [h, v] = MIDDLE[b]; return V3(q.x + v * Math.sin(q.ry), heightAt(q.x, q.z) + STAND + h, q.z + v * Math.cos(q.ry)); }
  private screen(p: Vector3) { const c = this.g.stage.camera, v = Vector3.TransformCoordinates(p, c.getViewMatrix()); if (v.z > -.1) return null; const q = Vector3.TransformCoordinates(v, c.getProjectionMatrix()); return { x: (q.x * .5 + .5) * innerWidth, y: (.5 - q.y * .5) * innerHeight }; }
  private hover() { const c = this.g.cam.shot!, d = c.look.subtract(c.eye).normalize(), r = Vector3.Cross(d, Vector3.Up()).normalize(), tall = innerWidth < innerHeight; return c.eye.add(d.scale(3.4)).add(r.scale(tall ? 0 : -.55)).add(V3(0, tall ? -1 : -.5, 0)); }
  private async raise() {
    const g = this.g, s = this.s; if (this.busy || !waiting(s).length) return; this.busy = true; g.busy = true; await this.load(); const q = SITE.stand, tall = innerWidth < innerHeight, y = heightAt(q.x, q.z); const st = g.stage; this.ghost ??= makeMaterial(st.scene, 'bones', 'prop', st.tex, { ghost: true });
    try {
      await g.ui.fade(() => { const P = g.player; P.teleport(V3(q.x + 3.9, heightAt(q.x + 3.9, q.z - 2.9) + .03, q.z - 2.9)); P.yaw = -.5; g.cloak.reset(); g.cam.shot = { eye: V3(q.x - .6, y + (tall ? 3.4 : 2.9), q.z - (tall ? 14.5 : 8.6)), look: V3(q.x - .55, y + (tall ? 1.4 : 2.05), q.z) }; }); const ghosts = new Map<Bone, Mesh>(); for (const b of BONES) if (!s.put.includes(b)) { const m = this.pack!.clone('f_' + b, this.ghost); this.home(m); m.alwaysSelectAsActiveMesh = true; ghosts.set(b, m); }
      await new Promise<void>(over => {
        const f = g.ui.field({ title: '', hint: t('dig.where'), leave: t('dig.later'), spots: [...ghosts.keys()].map(b => ({ id: b, name: t('dig.spot'), at: () => this.build?.fly ? null : this.screen(this.spot(b)) })), pick: id => this.fit(id as Bone) }, over); this.build = { f, bone: waiting(s)[0], m: null as unknown as Mesh, fly: 0, wrong: 0, ghosts, over }; this.hand();
      }); const done = whole(s); this.endBuild(); if (done) await this.feast(); void g.saveTo('auto', true);
    } finally { this.endBuild(); await g.ui.fade(() => { g.cam.shot = null; }); g.busy = false; this.busy = false; }
  }
  private hand() { const b = this.build!; b.bone = waiting(this.s)[0]; b.m = this.pack!.clone('d_' + b.bone, this.g.world.mats.prop); b.m.alwaysSelectAsActiveMesh = true; b.m.position.copyFrom(this.hover()); b.m.scaling.setAll(.8); b.fly = 0; b.f.title(t(`dig.bone.${b.bone}.riddle`)); b.f.hint(t('dig.where')); }
  private fit(at: Bone) {
    const b = this.build; if (!b || b.fly) return; const g = this.g; if (!place(this.s, b.bone, at)) { b.wrong = .6; g.audio.play('squeak', b.m.position, .4); b.f.hint(t('dig.wrong')); return; }
    b.fly = .001; b.f.drop(at); g.audio.play('swing', b.m.position, .4);
  }
  private building(b: Build, dt: number) {
    if (!b.m) return; b.f.draw(); const p = this.hover(); if (b.wrong > 0) b.wrong -= dt; if (!b.fly) { b.m.position.set(p.x + Math.sin(b.wrong * 38) * .09 * Math.max(0, b.wrong), p.y + Math.sin(G.time * 1.6) * .03, p.z); b.m.rotation.set(-1.15, Math.PI + Math.sin(G.time * .8) * .35, 0); this.g.world.ambient.lights.push({ p: p.add(V3(0, .8, -.8)), r: 3, c: [.5, .45, .35] }); return; }
    const was = b.fly; b.fly += dt / .85; const k = smooth(0, 1, b.fly), to = this.spot(b.bone); b.m.position.copyFrom(Vector3.Lerp(p, to, k)).y += Math.sin(k * Math.PI) * .5; b.m.rotation.set(-1.15 * (1 - k), Math.PI * (1 + k), 0); b.m.scaling.setAll(.8 + .4 * k); if (was < 1 && b.fly >= 1) { this.f.life.drop(b.m); this.f.life.drop(b.ghosts.get(b.bone) ?? null); b.ghosts.delete(b.bone); this.show(); this.g.audio.play('hammer', to, .5); this.f.settle.sparks(to, [2, 1.7, 1], 22, 1); this.g.cam.shake(.08); if (waiting(this.s).length) this.hand(); else { b.m = null as unknown as Mesh; b.fly = 2; b.f.end(); } }
  }
  private endBuild() { const b = this.build; if (!b) return; this.build = null; this.f.life.drop(b.m); b.ghosts.forEach(m => this.f.life.drop(m)); }
  /** Seven of seven. */
  private async feast() { const g = this.g, q = SITE.stand, y = heightAt(q.x, q.z), tall = innerWidth < innerHeight; g.player.teleport(V3(q.x - 1.4, heightAt(q.x - 1.4, q.z - 2.9) + .03, q.z - 2.9)); g.player.yaw = .5; g.cloak.reset(); g.cam.shot = { eye: V3(q.x + (tall ? 6 : 6.2), y + 1.5, q.z - (tall ? 11 : 5.4)), look: V3(q.x + .4, y + 2.2, q.z) }; g.audio.play('gift', V3(q.x, y + 2, q.z), .7); for (let i = 0; i < 6; i++) this.f.settle.sparks(V3(q.x - 3 + i * 1.1, y + 2.4, q.z), [2.3, 1.8, .8], 20, 1.6); this.f.pay(40); this.f.settle.deed(3); await g.ui.say(t('dig.giant'), lines('dig.whole')); g.adv.say(t('dig.giant'), t('dig.stands'), 'chime'); }
  stop() { this.work?.f.end(); this.build?.f.end(); this.clean(); this.endBuild(); this.busy = false; }
  // ---------------------------------------------------------------- around it
  offers(p: Vector3, add: Add) {
    if (this.busy || !this.f.settle.open) return; const s = this.s, B = SITE.bed, S = SITE.stand, T = SITE.table; if (Math.abs(p.x - B.x) < 3.2 && Math.abs(p.z - B.z) < 2.9) { if (left(s, this.day)) add(.6, t('dig.open'), () => void this.dig()); else add(1.4, t('dig.rest'), () => this.g.ui.toast(t('dig.tomorrow'))); }
    if (Math.abs(p.x - S.x + .6) < 5.6 && Math.abs(p.z - S.z) < 4.2) { if (waiting(s).length) add(.5, t('dig.raise', { n: waiting(s).length }), () => void this.raise()); else if (whole(s)) add(1.5, t('dig.look'), () => void this.g.ui.say(t('dig.giant'), lines('dig.about'))); } if (s.small.length && Math.hypot(p.x - T.x, p.z - T.z) < 2.3) add(.7, t('dig.finds'), () => void this.look());
  }
  private async look() { const g = this.g, s = this.s; for (; ;) { const id = await g.ui.choose(t('dig.finds'), t('dig.findsSub', { n: s.small.length, all: SMALL.length }), s.small.map(e => ({ id: e, icon: 'gem', name: t(`dig.small.${e}.name`) })), t('shop.close')); if (!id) return; await g.ui.say(t(`dig.small.${id}.name`), [t(`dig.small.${id}.text`)]); } }
  task(): Task | null { if (!this.f.settle.open || this.f.away()) return null; const s = this.s, b = waiting(s), up = b.length > 0 && (s.got.length === BONES.length || !left(s, this.day)); if (whole(s) || (!up && (!left(s, this.day) || this.f.s.day < 2))) return null; const q = up ? SITE.stand : SITE.bed; return { id: 'dig', title: t('dig.giant'), text: t(up ? 'dig.todoRaise' : s.got.length ? 'dig.todoMore' : 'dig.todo'), n: up ? s.put.length : s.got.length, of: BONES.length, at: V3(q.x, heightAt(q.x, q.z) + 2.4, q.z) }; }
  update(dt: number, eye: Vector3) {
    if (this.work) { this.view(); this.brushing(this.work, dt); return; } if (this.build) { this.building(this.build, dt); return; } if (!this.pack && !this.loading && Math.hypot(eye.x - SITE.bed.x, eye.z - SITE.bed.z) < 200) void this.load();
  }
}
