import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Geometry } from '@babylonjs/core/Meshes/geometry';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Stage } from '../rendering/stage';
import type { Pack, Put } from './instances';
/** One tree: its shape, place and leaf colour. */
export interface Tree extends Put { kind: string; bark?: [number, number, number] }
/** A slim trunk for trees seen from afar. */
function pole(stage: Stage, src: Mesh) {
  if (src.getScene().getMeshByName('pole')) return src.getScene().getMeshByName('pole') as Mesh; const P: number[] = [], N: number[] = [], C: number[] = [], U: number[] = [], K: number[] = [], I: number[] = [], S = 5, H = [[-.6, .62], [.5, .34], [5.2, .20]]; for (const [y, r] of H) for (let i = 0; i <= S; i++) { const a = i / S * 6.28318; P.push(Math.cos(a) * r, y, Math.sin(a) * r); N.push(Math.cos(a), .1, Math.sin(a)); C.push(.56, .44, .36, .8); U.push(0, 0); K.push(0, 2 / 15.9375); }
  for (let h = 0; h < H.length - 1; h++) for (let i = 0; i < S; i++) { const a = h * (S + 1) + i, b = a + S + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } const m = new Mesh('pole', stage.scene); m.setVerticesData('position', P); m.setVerticesData('normal', N); m.setVerticesData('color', C, false, 4); m.setVerticesData('uv', U); m.setVerticesData('uv2', K); m.setIndices(I); m.setEnabled(false); m.sideOrientation = src.sideOrientation; return m;
}
/** Every crown of a tile as one shape: a single draw for a whole piece of forest. */
function canopy(stage: Stage, pack: Pack, L: Tree[], mat: StandardMaterial) {
  const src = new Map<string, { p: ArrayLike<number>; n: ArrayLike<number>; c: ArrayLike<number>; u: ArrayLike<number>; k: ArrayLike<number>; i: ArrayLike<number> }>(); let V = 0, X = 0; const of = (kind: string) => { let s = src.get(kind); if (!s) { const m = pack.proto.get(`leaves_${kind}_lo`) ?? pack.proto.get('leaves_' + kind)!; s = { p: m.getVerticesData('position')!, n: m.getVerticesData('normal')!, c: m.getVerticesData('color')!, u: m.getVerticesData('uv')!, k: m.getVerticesData('uv2')!, i: m.getIndices()! }; src.set(kind, s); } return s; };
  for (const t of L) { const s = of(t.kind); V += s.p.length / 3; X += s.i.length; } const P = new Float32Array(V * 3), N = new Int8Array(V * 4), C = new Uint8Array(V * 4), U = new Uint16Array(V * 2), K = new Uint8Array(V * 4), I = new Uint32Array(X); let v = 0, x = 0;
  for (const t of L) { const s = of(t.kind), a = t.ry ?? 0, si = Math.sin(a), co = Math.cos(a), S = t.s ?? 1, n = s.p.length / 3, c = t.c ?? [1, 1, 1]; for (let i = 0; i < n; i++) { const px = s.p[i * 3], pz = s.p[i * 3 + 2], nx = s.n[i * 3], nz = s.n[i * 3 + 2], o = v + i; P[o * 3] = t.x + (px * co + pz * si) * S; P[o * 3 + 1] = t.y + s.p[i * 3 + 1] * S; P[o * 3 + 2] = t.z + (pz * co - px * si) * S; N[o * 4] = (nx * co + nz * si) * 127; N[o * 4 + 1] = s.n[i * 3 + 1] * 127; N[o * 4 + 2] = (nz * co - nx * si) * 127; for (let k = 0; k < 3; k++) C[o * 4 + k] = Math.min(255, c[k] * 255); C[o * 4 + 3] = s.c[i * 4 + 3] * 255; U[o * 2] = s.u[i * 2] * 65535; U[o * 2 + 1] = s.u[i * 2 + 1] * 65535; K[o * 4] = s.k[i * 2] * 255; K[o * 4 + 1] = s.k[i * 2 + 1] * 255; } for (let i = 0; i < s.i.length; i++) I[x++] = s.i[i] + v; v += n; }
  const e = stage.engine, g = new Geometry('canopy' + L[0].x + ',' + L[0].z, stage.scene), m = new Mesh('canopy', stage.scene), add = (kind: string, d: Float32Array | Int8Array | Uint8Array | Uint16Array, size: number, stride: number, type: number, norm: boolean) => g.setVerticesBuffer(new VertexBuffer(e, d as Float32Array, kind, { updatable: false, size, stride, type, normalized: norm, useBytes: true, offset: 0 })); g.setVerticesData('position', P); add('normal', N, 3, 4, VertexBuffer.BYTE, true); add('color', C, 4, 4, VertexBuffer.UNSIGNED_BYTE, true); add('uv', U, 2, 4, VertexBuffer.UNSIGNED_SHORT, true); add('uv2', K, 2, 4, VertexBuffer.UNSIGNED_BYTE, true); g.setIndices(I, V); g.applyToMesh(m); m.sideOrientation = pack.proto.get('leaves_' + L[0].kind)!.sideOrientation; m.material = mat; m.hasVertexAlpha = false; m.isPickable = false; m.receiveShadows = false; m.freezeWorldMatrix(); return m;
}
/** Plants a forest in tiles. Close by every tree is whole; farther out a tile is two draws: crowns and trunks. */
export function grove(stage: Stage, pack: Pack, L: Tree[], leaf: StandardMaterial, wood: StandardMaterial, o: { tile?: number; near?: number } = {}) {
  const T = new Map<string, Tree[]>(), S = o.tile ?? 72, near = o.near ?? 78, out: Mesh[] = []; for (const t of L) { const k = Math.floor(t.x / S) + ',' + Math.floor(t.z / S); (T.get(k) ?? T.set(k, []).get(k)!).push(t); } const thin = pole(stage, pack.proto.get('wood_oak')!);
  for (const G of T.values()) {
    const far = canopy(stage, pack, G, leaf); if (!pack.proto.has('pole')) pack.proto.set('pole', thin); const trunks = pack.stamp('pole', wood, G.map(t => ({ x: t.x, y: t.y, z: t.z, s: t.s, c: t.bark })), { cast: false, receive: false }); stage.range(far, near, 1e9); for (const m of trunks) stage.range(m, near, 420, far); out.push(far, ...trunks);
    for (const kind of new Set(G.map(t => t.kind))) { const K = G.filter(t => t.kind === kind); for (const m of [...pack.stamp('wood_' + kind, wood, K.map(t => ({ ...t, c: t.bark ?? [1, 1, 1] }))), ...pack.stamp('leaves_' + kind, leaf, K)]) { stage.range(m, 0, near, far); out.push(m); } }
  }
  return out;
}
