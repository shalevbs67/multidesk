import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Geometry } from '@babylonjs/core/Meshes/geometry';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Stage } from '../rendering/stage';
import { coarse } from './coarse';
import type { Pack } from './instances';
interface Raw { p: ArrayLike<number>; n: ArrayLike<number>; c: ArrayLike<number> | null; u: ArrayLike<number> | null; k: ArrayLike<number> | null; i: ArrayLike<number>; side: number | null }
const raws = new Map<Mesh, Raw>();
function raw(m: Mesh): Raw { let r = raws.get(m); if (!r) raws.set(m, r = { p: m.getVerticesData('position')!, n: m.getVerticesData('normal')!, c: m.getVerticesData('color'), u: m.getVerticesData('uv'), k: m.getVerticesData('uv2'), i: m.getIndices()!, side: m.sideOrientation }); return r; }
const light = new Map<Mesh, Raw>();
/** The same shape with fewer corners, for pieces of land seen from beyond ninety metres. */
function rough(m: Mesh, size: number): Raw { let r = light.get(m); if (!r) { const s = raw(m), V = s.p.length / 3, f = (a: ArrayLike<number> | null) => a && Float32Array.from(a), q = coarse({ p: f(s.p)!, n: f(s.n)!, c: f(s.c), cs: s.c ? s.c.length / V : 0, u: f(s.u), k: f(s.k), i: Uint32Array.from(s.i) }, size); light.set(m, r = { ...q, side: s.side }); } return r; }
/** Stamped things of one surface and the light shape each of them takes from afar. */
export interface Part { m: Mesh; shape: Mesh; /** leaves keep their tint as it is; painted things carry it in their own colour */ leaf: boolean; /** flowers: only the petals take the tint */ petal?: boolean; /** corners closer than this melt together */ size?: number }
/** Everything that stands in one piece of land, seen from afar, as a single shape: one draw in place of dozens. */
export function merge(stage: Stage, L: Part[], mat: StandardMaterial): Mesh | null {
  let V = 0, X = 0; const S = L.map(q => { const s = q.size ? rough(q.shape, q.size) : raw(q.shape), b = (q.m.metadata.now ?? q.m.metadata.put) as Float32Array, n = b.length / 16; V += s.p.length / 3 * n; X += s.i.length * n; return { s, b, n, t: q.m.metadata.tint as Float32Array, leaf: q.leaf, petal: !!q.petal }; }); if (!X) return null;
  const P = new Float32Array(V * 3), N = new Int8Array(V * 4), C = new Uint8Array(V * 4), U = new Uint16Array(V * 2), K = new Uint8Array(V * 4), I = new Uint32Array(X); let v = 0, x = 0;
  for (const { s, b, n, t, leaf, petal } of S) for (let q = 0; q < n; q++) {
    const o = q * 16, k = s.p.length / 3, a = b[o], d = b[o + 1], g = b[o + 2], c = b[o + 4], e = b[o + 5], h = b[o + 6], w = b[o + 8], f = b[o + 9], l = b[o + 10]; if (a * a + d * d + g * g < 1e-4) continue; const tr = t[q * 4], tg = t[q * 4 + 1], tb = t[q * 4 + 2], r = leaf ? tr : Math.sqrt(tr), gg = leaf ? tg : Math.sqrt(tg), bb = leaf ? tb : Math.sqrt(tb);
    for (let i = 0; i < k; i++) {
      const X0 = s.p[i * 3], Y = s.p[i * 3 + 1], Z = s.p[i * 3 + 2], y = v + i; P[y * 3] = X0 * a + Y * c + Z * w + b[o + 12]; P[y * 3 + 1] = X0 * d + Y * e + Z * f + b[o + 13]; P[y * 3 + 2] = X0 * g + Y * h + Z * l + b[o + 14];
      const A = s.n[i * 3], B = s.n[i * 3 + 1], D = s.n[i * 3 + 2], nx = A * a + B * c + D * w, ny = A * d + B * e + D * f, nz = A * g + B * h + D * l, z = 127 / (Math.hypot(nx, ny, nz) || 1); N[y * 4] = nx * z; N[y * 4 + 1] = ny * z; N[y * 4 + 2] = nz * z;
      const m = s.c, z4 = m ? m.length / k : 0, one = leaf || !m; const T = !(petal && s.k && s.k[i * 2 + 1] > .5), f0 = T ? r : 1, f1 = T ? gg : 1, f2 = T ? bb : 1; C[y * 4] = Math.min(255, (one ? 1 : m![i * z4]) * f0 * 255); C[y * 4 + 1] = Math.min(255, (one ? 1 : m![i * z4 + 1]) * f1 * 255); C[y * 4 + 2] = Math.min(255, (one ? 1 : m![i * z4 + 2]) * f2 * 255); C[y * 4 + 3] = (z4 === 4 ? m![i * 4 + 3] : 1) * 255;
      if (s.u) { U[y * 2] = s.u[i * 2] * 65535; U[y * 2 + 1] = s.u[i * 2 + 1] * 65535; } if (s.k) { K[y * 4] = Math.round(s.k[i * 2] * 255); K[y * 4 + 1] = Math.round(s.k[i * 2 + 1] * 255); }
    }
    for (let i = 0; i < s.i.length; i++) I[x++] = s.i[i] + v; v += k;
  }
  if (!x) return null; const e = stage.engine, g = new Geometry('far' + P[0] + ',' + P[2] + mat.name, stage.scene), m = new Mesh('far', stage.scene), add = (kind: string, d: Int8Array | Uint8Array | Uint16Array, size: number, stride: number, type: number) => g.setVerticesBuffer(new VertexBuffer(e, d as unknown as Float32Array, kind, { updatable: false, size, stride, type, normalized: true, useBytes: true, offset: 0 }));
  g.setVerticesData('position', P.subarray(0, v * 3)); add('normal', N.subarray(0, v * 4), 3, 4, VertexBuffer.BYTE); add('color', C.subarray(0, v * 4), 4, 4, VertexBuffer.UNSIGNED_BYTE); add('uv', U.subarray(0, v * 2), 2, 4, VertexBuffer.UNSIGNED_SHORT); add('uv2', K.subarray(0, v * 4), 2, 4, VertexBuffer.UNSIGNED_BYTE); g.setIndices(I.subarray(0, x), v); g.applyToMesh(m); if (S[0].s.side !== null) m.sideOrientation = S[0].s.side; m.material = mat; m.hasVertexAlpha = false; m.isPickable = false; m.receiveShadows = false; m.freezeWorldMatrix(); return m;
}
/** Splits stamped things into square tiles. From afar a tile is one shape, and its members rest. */
export class Tiles {
  private T = new Map<string, { parts: Part[]; x0: number; x1: number; z0: number; z1: number; m: Mesh | null }>();
  constructor(private stage: Stage, private mat: StandardMaterial, private size: number, private from: number) {}
  add(pack: Pack, M: Mesh[], shape: (name: string) => string, leaf = false) {
    for (const m of M) { const n = m.metadata.name as string, b = m.metadata.put as Float32Array; if (n.endsWith('_lo')) { this.hide.push(m); continue; } const k = this.key(b[12], b[14]), t = this.T.get(k) ?? { parts: [], x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, m: null }; this.T.set(k, t); t.parts.push({ m, shape: pack.proto.get(shape(n))!, leaf, size: leaf ? 0 : n.startsWith('wood') ? .24 : n.startsWith('cliff') ? .3 : .16 }); for (let i = 0; i < b.length; i += 16) { t.x0 = Math.min(t.x0, b[i + 12]); t.x1 = Math.max(t.x1, b[i + 12]); t.z0 = Math.min(t.z0, b[i + 14]); t.z1 = Math.max(t.z1, b[i + 14]); } }
  }
  private hide: Mesh[] = []; private key(x: number, z: number) { return Math.floor(x / this.size) + ',' + Math.floor(z / this.size); }
  build() {
    const lows = new Map<string, Mesh[]>(); for (const m of this.hide) { const b = m.metadata.put as Float32Array, k = this.key(b[12], b[14]); (lows.get(k) ?? lows.set(k, []).get(k)!).push(m); }
    for (const [k, t] of this.T) { t.m = merge(this.stage, t.parts, this.mat); if (t.m) this.stage.far({ m: t.m, x0: t.x0, x1: t.x1, z0: t.z0, z1: t.z1, from: this.from, rest: [...t.parts.map(p => p.m), ...(lows.get(k) ?? [])] }); }
  }
  /** The ground was reworked here: the distant shape follows. */
  refit(at: { x: number; z: number; r: number }[]) { for (const t of this.T.values()) if (t.m && at.some(a => t.x0 < a.x + a.r && t.x1 > a.x - a.r && t.z0 < a.z + a.r && t.z1 > a.z - a.r)) { const n = merge(this.stage, t.parts, this.mat); if (!n) continue; this.stage.refar(t.m, n); t.m.dispose(); t.m = n; } }
}
