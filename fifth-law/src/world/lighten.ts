import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { coarse } from './coarse';
import { shareGeometry } from './instances';
const made = new Map<unknown, Mesh | null>();
/** A light double of a heavy mesh, standing exactly where it stands and going wherever it goes. Shapes are worked out once per model. */
export function lighten(m: Mesh, size: number): Mesh | null {
  const g = m.geometry as any, key = g?._indexBuffer; if (!key) return null; const s = m.getScene();
  if (!made.has(key)) {
    const p = m.getVerticesData('position'), n = m.getVerticesData('normal'), c = m.getVerticesData('color'), i = m.getIndices(); if (!p || !n || !i) return null; const V = p.length / 3;
    const q = coarse({ p: Float32Array.from(p), n: Float32Array.from(n), c: c && Float32Array.from(c), cs: c ? c.length / V : 0, u: grab(m, 'uv'), k: grab(m, 'uv2'), i: Uint32Array.from(i) }, size);
    if (q.i.length > i.length * .75) made.set(key, null); else { const o = new Mesh('light', s), v = new VertexData(); v.positions = q.p; v.normals = q.n; if (q.c) v.colors = q.cs === 4 ? q.c : four(q.c); if (q.u) v.uvs = q.u; if (q.k) v.uvs2 = q.k; v.indices = q.i; v.applyToMesh(o); o.setEnabled(false); made.set(key, o); }
  }
  const o = made.get(key); if (!o) return null; const t = new Mesh('twin', s), T = (m as any)._thinInstanceDataStorage, U = (m as any)._userThinInstanceBuffersStorage; shareGeometry(o, t); t.sideOrientation = m.sideOrientation; t.material = m.material; t.hasVertexAlpha = false; t.isPickable = false; t.receiveShadows = m.receiveShadows; t.parent = m;
  if (T?.matrixData) { t.thinInstanceSetBuffer('matrix', T.matrixData, 16, true); const k = U?.data?.instanceColor ?? U?.data?.color; if (k) t.thinInstanceSetBuffer('color', k, 4, true); t.thinInstanceRefreshBoundingInfo(false); t.hasVertexAlpha = false; }
  if (m.isWorldMatrixFrozen) t.freezeWorldMatrix(); return t;
}
const grab = (m: Mesh, k: string) => { const d = m.getVerticesData(k); return d && Float32Array.from(d); };
const four = (c: Float32Array) => { const r = new Float32Array(c.length / 3 * 4).fill(1); for (let i = 0, j = 0; i < c.length; i += 3, j += 4) { r[j] = c[i]; r[j + 1] = c[i + 1]; r[j + 2] = c[i + 2]; } return r; };
