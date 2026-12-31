import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Stage } from '../rendering/stage';
import { G, MAX_LIGHTS } from '../rendering/globals';
import { energy, type Particles, Spr } from '../rendering/fx';
import { damp, rng, V3 } from '../core/math';
import { buffers, type Pack } from './instances';
import { FALL, VEILS, heightAt, ISLES, isleHeight, SPOTS } from './layout';
import type { Placed } from './village';
export interface Light { p: Vector3; r: number; c: number[] }
const q = new Quaternion(), M = new Matrix(), one = new Vector3(1, 1, 1);
/** Everything that moves by itself: birds, butterflies, airship, sails, smoke, mist, petals, flames, portal. */
export class Ambient {
  /** Dynamic lights added by spells and creatures; cleared each frame. */
  lights: Light[] = []; lit: boolean[]; private flames: Mesh; private flamePower: number[]; birds: { c: Vector3; r: number; y: number; s: number; a: number; mesh: Mesh }[] = []; private acc = 0; private bf: Mesh; private bfd: { h: Vector3; a: number; s: number }[] = []; private bfb = new Float32Array(26 * 16); private r = rng(5); private slots: (Light | null)[] = new Array(MAX_LIGHTS).fill(null);
  constructor(stage: Stage, private set: Placed, land: Pack, prop: StandardMaterial, birdMat: StandardMaterial, private fx: Particles) {
    this.lit = set.braziers.map(() => false); this.flamePower = set.braziers.map(() => 0); const s = stage.scene;
    // three crossed cards per brazier
    const f = this.flames = new Mesh('flames', s), v = new VertexData(), P: number[] = [], N: number[] = [], U: number[] = [], I: number[] = []; for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3, c = Math.cos(a), n = Math.sin(a), o = k * 4; P.push(-c * 0.85, -0.1, -n * 0.85, c * 0.85, -0.1, n * 0.85, c * 0.85, 2.3, n * 0.85, -c * 0.85, 2.3, -n * 0.85); for (let i = 0; i < 4; i++) N.push(-n, 0, c); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(o, o + 1, o + 2, o, o + 2, o + 3); } v.positions = P; v.normals = N; v.uvs = U; v.indices = I; v.applyToMesh(f); f.material = energy(stage, 'flame'); f.isPickable = false; f.alphaIndex = 30; f.alwaysSelectAsActiveMesh = true; f.thinInstanceSetBuffer('matrix', buffers(set.braziers.map(b => ({ x: b.x, y: b.y - 0.1, z: b.z, s: 0.001 }))).m, 16, false);
    // portal surface in the north gate, celestial rings over the castle
    const pm = energy(stage, 'portal'), gp = new Mesh('portal', s), pv = new VertexData(), pp: number[] = [0, 3.6, 0], pu: number[] = [0.5, 0.45], pn: number[] = [0, 0, 1], pi: number[] = [], K = 24; const ring: [number, number][] = [[-2.15, 0], [-2.15, 5.7]]; for (let i = 0; i <= K; i++) { const a = Math.PI * (1 - i / K); ring.push([Math.cos(a) * 2.15, 5.7 + Math.sin(a) * 2.15]); } ring.push([2.15, 0]); ring.forEach(([x, y]) => { pp.push(x, y, 0); pu.push(x / 4.3 + 0.5, y / 7.85); pn.push(0, 0, 1); }); for (let i = 1; i <= ring.length; i++) pi.push(0, i, i === ring.length ? 1 : i + 1); pv.positions = pp; pv.uvs = pu; pv.normals = pn; pv.indices = pi; pv.applyToMesh(gp); gp.material = pm; gp.position.set(0, SPOTS.gate[2] + 0.02, 61.6); gp.isPickable = false; gp.alphaIndex = 20;
    const hm = energy(stage, 'halo'); hm.setFloat('k', 1); for (const [r, w, y, tx, tz] of [[58, 5, 78, 0.10, 0.05], [44, 2.6, 88, -0.12, 0.1], [70, 2, 72, 0.03, -0.12]]) { const h = new Mesh('halo', s), hv = new VertexData(), a: number[] = [], b: number[] = [], c: number[] = [], d: number[] = [], n = 96; for (let i = 0; i <= n; i++) for (const e of [0, 1]) { const t = i / n * 6.28318, R = r + (e - 0.5) * w * 2; a.push(Math.cos(t) * R, 0, Math.sin(t) * R); b.push(e, i / n * r * 0.4); d.push(0, 1, 0); } for (let i = 0; i < n; i++) { const o = i * 2; c.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } hv.positions = a; hv.uvs = b; hv.normals = d; hv.indices = c; hv.applyToMesh(h); h.material = hm; h.position.set(ISLES[0].x, ISLES[0].y + y, ISLES[0].z); h.rotation.set(tx, 0, tz); h.isPickable = false; h.alphaIndex = 5; this.halos.push(h); }
    for (let k = 0; k < 4; k++) { const n = 7 + (k & 1) * 3, m = land.clone('bird', birdMat); m.alwaysSelectAsActiveMesh = true; const L = []; for (let i = 0; i < n; i++) { const w = Math.ceil(i / 2) * (i & 1 ? 1 : -1); L.push({ x: w * 1.9 + this.r(), y: this.r() * 0.8, z: -Math.abs(w) * 1.6 + this.r(), s: 1.5, c: [1, 1, 1] as [number, number, number] }); } const b = buffers(L); m.thinInstanceSetBuffer('matrix', b.m, 16, true); m.thinInstanceSetBuffer('color', b.c, 4, true); this.birds.push({ c: V3((k - 1.5) * 90, 0, 30 + k * 40), r: 70 + k * 34, y: 48 + k * 17, s: 7.5 + k, a: k * 1.7, mesh: m }); }
    const bf = this.bf = new Mesh('butterflies', s), bv = new VertexData(); bv.positions = [0, 0, -.05, .15, .0, -.12, .17, 0, .07, 0, 0, .06, -.15, .0, -.12, -.17, 0, .07]; bv.indices = [0, 1, 2, 0, 2, 3, 0, 5, 4, 0, 3, 5]; bv.normals = [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]; bv.uvs = [.12, 0, .12, 0, .12, 0, .12, 0, .12, 0, .12, 0]; bv.uvs2 = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; bv.colors = [.2, .2, .3, 1, 1, 1, 1, 1, 1, 1, 1, 1, .2, .2, .3, 1, 1, 1, 1, 1, 1, 1, 1, 1]; bv.applyToMesh(bf); bf.material = prop; bf.hasVertexAlpha = false; bf.alwaysSelectAsActiveMesh = true; bf.isPickable = false; const col = new Float32Array(26 * 4); const cs = [[1, .6, .1], [.35, .6, 1], [1, .4, .75], [.95, .95, 1]]; for (let i = 0; i < 26; i++) { this.bfd.push({ h: V3(), a: this.r() * 6, s: 0.6 + this.r() }); col.set([...cs[i & 3], 1], i * 4); } bf.thinInstanceSetBuffer('matrix', this.bfb, 16, false); bf.thinInstanceSetBuffer('color', col, 4, true);
  }
  private halos: Mesh[] = [];
  update(dt: number, eye: Vector3, pl: Vector3) {
    const t = G.time, fx = this.fx, S = this.set, night = G.night, r = this.r;
    S.sails.rotation.z = t * 0.55; const sh = S.airship, a = t * 0.018 + 2.2; sh.position.set(Math.cos(a) * 205 + 10, 78 + Math.sin(t * 0.21) * 3, Math.sin(a) * 175 + 40); sh.rotation.set(Math.sin(t * 0.3) * 0.02, -a, Math.sin(t * 0.37) * 0.035); S.screw.forEach((m, i) => (m.rotation.z = t * 9 * (i ? 1 : -1))); this.halos.forEach((h, i) => (h.rotation.y = t * 0.03 * (i & 1 ? -1.4 : 1)));
    for (const b of this.birds) { b.a += dt * b.s / b.r; const y = b.y + Math.sin(t * 0.3 + b.r) * 5; b.mesh.position.set(b.c.x + Math.cos(b.a) * b.r, y, b.c.z + Math.sin(b.a) * b.r); b.mesh.rotation.set(0, -b.a, -0.22); }
    this.bfd.forEach((b, i) => { if (Vector3.DistanceSquared(b.h, pl) > 26 * 26 || b.h.y === 0) { const an = r() * 6.28, d = 5 + r() * 18; b.h.set(pl.x + Math.cos(an) * d, 0, pl.z + Math.sin(an) * d); b.h.y = heightAt(b.h.x, b.h.z) + 0.7 + r() * 1.2; } const x = b.h.x + Math.sin(t * 0.5 * b.s + b.a) * 2.4, z = b.h.z + Math.cos(t * 0.43 * b.s + b.a * 2) * 2.4, y = b.h.y + Math.sin(t * 2.3 + b.a) * 0.35, fl = Math.abs(Math.sin(t * 11 * b.s + i)) * 0.9 + 0.1; Quaternion.RotationYawPitchRollToRef(t * 0.5 * b.s + b.a + 1.5, -0.35, 0, q); const s = night > 0.5 || b.h.y < 4 ? 0 : 1; Matrix.ComposeToRef(one.set(fl * s, s, s), q, new Vector3(x, y, z), M); M.copyToArray(this.bfb, i * 16); }); this.bf.thinInstanceBufferUpdated('matrix');
    // braziers
    const fb = (this.flames as any)._thinInstanceDataStorage.matrixData as Float32Array; S.braziers.forEach((b, i) => { const p = this.flamePower[i] += ((this.lit[i] ? 1 : 0) - this.flamePower[i]) * damp(3, dt), s = Math.max(p, 0.001) * (1 + Math.sin(t * 9 + i * 3) * 0.04); fb[i * 16] = s; fb[i * 16 + 5] = s; fb[i * 16 + 10] = s; if (p > 0.1) { this.lights.push({ p: V3(b.x, b.y + 1, b.z), r: 11, c: [2.6 * p, 1.15 * p, .35 * p] }); if (r() < dt * 9) fx.emit({ p: V3(b.x + (r() - .5) * .7, b.y + .5, b.z + (r() - .5) * .7), v: V3((r() - .5) * .5, 1.6 + r(), (r() - .5) * .5), life: 1.3, s0: .045, s1: .01, c: [3, 1.1, .25], spr: Spr.Spark, add: 1, turb: 2 }); } }); this.flames.thinInstanceBufferUpdated('matrix');
    // lantern halos and night glow
    const lamp = 0.35 + night * 0.65; for (const l of S.lamps) { const d = Vector3.Distance(l, eye); if (d < 130) fx.sprite(l.x, l.y, l.z, 0.5 + night * 0.75, [1.5, .82, .3], 0.42 * lamp, Spr.Puff, 1); if (night > 0.15 && d < 60) this.lights.push({ p: l, r: 9.5, c: [2.1 * night, 1.2 * night, .45 * night] }); }
    const y0 = 10.4; fx.sprite(0, y0 + 4.2, 0, 4.2, [.35, .8, 1.5], 0.16 + 0.10 * night + Math.sin(t * 1.3) * 0.03, Spr.Puff, 1); this.lights.push({ p: V3(0, y0 + 3.5, 0), r: 13, c: [.25 + night * .5, .7 + night * .9, 1.2 + night * 1.4] }); if (night > 0.3) this.lights.push({ p: V3(0, 20, 58.6), r: 12, c: [.3, .9, 1.8] });
    // steady emitters, rate-limited
    this.acc += dt; const near = (x: number, z: number, d: number) => Math.hypot(x - eye.x, z - eye.z) < d, k = fx.scale;
    while (this.acc > 0.05) {
      this.acc -= 0.05;
      if (near(38, 95, 260)) for (let i = 0; i < 2 * k; i++) fx.emit({ p: V3(38 + (r() - .5) * 14, 7.9 + r(), 95 + (r() - .5) * 5), v: V3((r() - .5) * 2.2, 1.6 + r() * 2.2, -1.4 - r() * 1.6), life: 2.6 + r() * 1.4, s0: 1.2, s1: 4.6, c: G.sunCol.asArray().map((c, i) => c * .35 + [G.sky.x, G.sky.y, G.sky.z][i] * .75), a: .24, spr: Spr.Puff, drag: .5, spin: (r() - .5) * .5, fadeIn: .3 });
      for (const v of VEILS) if (near(v.x, v.base, 170) && r() < .5 * k) fx.emit({ p: V3(v.x + (r() - .5) * v.w * 2.4, 14 + r() * 5, v.base - 5.5), v: V3((r() - .5) * 1.4, .1 + r() * .9, -.8 - r()), life: 3.2, s0: 1, s1: 3.6, c: G.sunCol.asArray().map((c, i) => c * .35 + [G.sky.x, G.sky.y, G.sky.z][i] * .75), a: .2, spr: Spr.Puff, drag: .5, spin: (r() - .5) * .4, fadeIn: .3 });
      if (near(38, 95, 120) && r() < .8 * k) fx.emit({ p: V3(38 + (r() - .5) * 14, 8, 98), v: V3((r() - .5) * 3, 4 + r() * 3, -3 - r() * 2), life: .9, s0: .07, s1: .04, c: [1.1, 1.25, 1.4], g: 9, spr: Spr.Drop, stretch: .12, a: .8 });
      for (const c of S.chimneys) if (near(c.x, c.z, 110) && r() < .16 * k) fx.emit({ p: c.add(V3((r() - .5) * .2, 0, (r() - .5) * .2)), v: V3(.35 + r() * .2, .85 + r() * .3, r() * .2), life: 5, s0: .28, s1: 1.7, c: [G.sky.x * .8 + G.sunCol.x * .32, G.sky.y * .8 + G.sunCol.y * .32, G.sky.z * .8 + G.sunCol.z * .32], a: .3, spr: Spr.Puff, spin: .2, fadeIn: .25 });
      if (near(0, 0, 90)) for (let i = 0; i < 8; i++) if (r() < .55 * k) { const an = i / 8 * 6.28318; fx.emit({ p: V3(Math.sin(an) * 1.75, 12.2, Math.cos(an) * 1.75), v: V3(Math.sin(an) * 1.7, 2.1, Math.cos(an) * 1.7), life: .85, s0: .06, s1: .05, c: [.9, 1.25, 1.5], g: 9.8, spr: Spr.Drop, stretch: .14, a: .85 }); }
      if (pl.y < 48) { // now and then a petal comes down
        if (r() < .1 * k) { const an = r() * 6.28, d = 3 + r() * 20, x = pl.x + Math.cos(an) * d, z = pl.z + Math.sin(an) * d; fx.emit({ p: V3(x, heightAt(x, z) + 3.5 + r() * 4, z), v: V3(G.wind[0] * 1.1, -.65, G.wind[2] * .8), life: 6, s0: .07, s1: .07, c: [1.05, .58, .82], a: .95, spr: Spr.Petal, spin: 1.5 + r() * 2, turb: 1.6 }); }
        
      }
      
    }
    const T = ISLES[1], ty = isleHeight(T, T.x, T.z); fx.sprite(T.x, ty + 3.3, T.z, 2.6, [.6, 1.1, 1.3], .22, Spr.Puff, 1);
    // choose the strongest lights near the viewer
    this.lights.sort((a, b) => Vector3.DistanceSquared(a.p, pl) / (a.r * a.r) - Vector3.DistanceSquared(b.p, pl) / (b.r * b.r)); for (let i = 0; i < MAX_LIGHTS; i++) { const l = this.lights[i]; this.slots[i] = l ?? null; if (l) { const fade = i === MAX_LIGHTS - 1 ? 0.5 : 1; G.lp.set([l.p.x, l.p.y, l.p.z, l.r], i * 4); G.lc.set([l.c[0] * fade, l.c[1] * fade, l.c[2] * fade, 0], i * 4); } else G.lc.fill(0, i * 4, i * 4 + 4); } this.lights.length = 0;
  }
}
export const fallSound = V3(FALL.x, 12, FALL.z1);
