import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Stage } from '../rendering/stage';
import type { Pack } from './instances';
import { ISLES, isleHeight } from './layout';
import { clamp, fbm2 } from '../core/math';
/** Floating islands: grassy caps generated from isleHeight (same function the collision uses) over sculpted rock. */
export function buildIsles(stage: Stage, nature: Pack, ground: StandardMaterial, rock: StandardMaterial, list = ISLES) {
  const out: Mesh[] = [];
  for (const I of list) {
    const A = 72, K = 18, P: number[] = [], C: number[] = [], X: number[] = [], N: number[] = [];
    for (let k = 0; k <= K; k++) for (let a = 0; a <= A; a++) { const t = Math.min(k / (K - 1), 1), d = I.r * t * 0.995, x = I.x + Math.cos(a / A * 6.28318) * d, z = I.z + Math.sin(a / A * 6.28318) * d; P.push(x, isleHeight(I, x, z) - (k === K ? I.r * 0.10 : 0), z); C.push(I.kind === 'castle' ? (Math.abs(x - I.x) < 6 && z < I.z ? 1 : 0) : 0, 0, clamp(0.55 + fbm2(x * 0.03, z * 0.03, 3, 5)), k === K ? 0.6 : 1); }
    for (let k = 0; k < K; k++) for (let a = 0; a < A; a++) { const i = k * (A + 1) + a, j = i + A + 1; X.push(i, i + 1, j, i + 1, j + 1, j); }
    VertexData.ComputeNormals(P, X, N, { useRightHandedSystem: true }); { let up = 0; for (let i = 1; i < N.length; i += 3) up += N[i]; if (up < 0) for (let i = 0; i < N.length; i++) N[i] *= -1; for (let i = 0; i <= A; i++) N[i * 3 + 1] = 1; } // caps are seen from above
    for (let i = 0; i < X.length; i += 3) [X[i], X[i + 1]] = [X[i + 1], X[i]];
    const m = new Mesh('isle', stage.scene), v = new VertexData(); v.positions = P; v.normals = N; v.colors = C; v.indices = X; v.applyToMesh(m); m.hasVertexAlpha = false; m.material = ground; m.receiveShadows = true; m.isPickable = false; m.freezeWorldMatrix(); stage.cast(m); out.push(m);
  }
  return out.concat(nature.stamp('underside', rock, list.map(I => ({ x: I.x, y: I.y - I.r * 0.135, z: I.z, s: I.r, sy: I.depth, ry: I.seed * 2.1 })), { cell: 100, cast: false, lod: 150 }));
}
