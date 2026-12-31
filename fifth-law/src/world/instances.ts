import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Geometry } from '@babylonjs/core/Meshes/geometry';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import '@babylonjs/core/Meshes/thinInstanceMesh';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Stage } from '../rendering/stage';
import type { Model } from '../core/assets';
export interface Put { x: number; y: number; z: number; ry?: number; rx?: number; rz?: number; s?: number; sy?: number; sx?: number; sz?: number; c?: [number, number, number] }
const q = new Quaternion(), S = new Vector3(), T = new Vector3(), M = new Matrix();
export function buffers(L: Put[]) {
  const m = new Float32Array(L.length * 16), c = new Float32Array(L.length * 4).fill(1);
  L.forEach((p, i) => { Quaternion.RotationYawPitchRollToRef(p.ry ?? 0, p.rx ?? 0, p.rz ?? 0, q); const s = p.s ?? 1; Matrix.ComposeToRef(S.set(s * (p.sx ?? 1), s * (p.sy ?? 1), s * (p.sz ?? 1)), q, T.set(p.x, p.y, p.z), M); M.copyToArray(m, i * 16); if (p.c) c.set(p.c, i * 4); }); return { m, c };
}
let gid = 0;
/** New Geometry over the same GPU buffers. Thin-instance matrices live on the geometry, so clones must not share it. */
export function shareGeometry(src: Mesh, dst: Mesh) {
  const a = src.geometry as any, e = src.getEngine(), g = new Geometry('sg' + gid++, src.getScene()) as any;
  for (const k of a.getVerticesDataKinds() as string[]) { if (/^world|^instance/.test(k)) continue; const b = a.getVertexBuffer(k); g._vertexBuffers[k] = new VertexBuffer(e, b._buffer, k, false, false, b.byteStride, false, b.byteOffset, b.getSize(), b.type, b.normalized, true); }
  g._totalVertices = a._totalVertices; g._indices = a._indices; g._indexBuffer = a._indexBuffer; if (g._indexBuffer) g._indexBuffer.references++; g._extend = a._extend; g._positions = null; g.applyToMesh(dst);
}
/** Prototype meshes of a GLB pack, stamped with thin instances grouped into spatial cells for culling. */
export class Pack {
  proto = new Map<string, Mesh>();
  constructor(private stage: Stage, model: Model) { for (const m of model.meshes) { m.setEnabled(false); m.parent = null; m.position.setAll(0); m.rotationQuaternion = null; this.proto.set(m.name, m); } }
  clone(name: string, mat: StandardMaterial) { const p = this.proto.get(name); if (!p) throw new Error('missing prop ' + name); const m = new Mesh(name + '_i', this.stage.scene); shareGeometry(p, m); m.sideOrientation = p.sideOrientation; m.material = mat; m.hasVertexAlpha = false; m.isPickable = false; m.receiveShadows = true; return m; }
  stamp(name: string, mat: StandardMaterial, L: Put[], o: { cell?: number; cast?: boolean; receive?: boolean; far?: number; lod?: number } = {}) {
    const G = new Map<string, Put[]>(), c = o.cell ?? 1e9; for (const p of L) { const k = Math.floor(p.x / c) + ',' + Math.floor(p.z / c); (G.get(k) ?? G.set(k, []).get(k)!).push(p); }
    const out: Mesh[] = [];
    for (const g of G.values()) for (const lo of o.lod ? [false, true] : [false]) { const m = this.clone(lo && this.proto.has(name + '_lo') ? name + '_lo' : name, mat), b = buffers(g); m.metadata = { put: b.m, tint: b.c, name: lo && this.proto.has(name + '_lo') ? name + '_lo' : name }; m.thinInstanceSetBuffer('matrix', b.m, 16, true); m.thinInstanceSetBuffer('color', b.c, 4, true); m.thinInstanceRefreshBoundingInfo(false); m.hasVertexAlpha = false; m.receiveShadows = o.receive ?? true; m.freezeWorldMatrix(); if ((o.cast ?? true) && !lo) this.stage.cast(m); if (o.lod || o.far) this.stage.range(m, lo ? o.lod! : 0, o.lod && !lo ? o.lod : o.far ?? 1e9, lo ? out[out.length - 1] : m); out.push(m); }
    return out;
  }
}
