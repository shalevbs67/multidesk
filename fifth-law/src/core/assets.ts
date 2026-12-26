import '@babylonjs/loaders/glTF/2.0/glTFLoader';
import '@babylonjs/loaders/glTF/2.0/Extensions/KHR_mesh_quantization';
import { LoadAssetContainerAsync } from '@babylonjs/core/Loading/sceneLoader';
import { GLTFFileLoader } from '@babylonjs/loaders/glTF/glTFFileLoader';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { asset, type Stage } from '../rendering/stage';
void GLTFFileLoader;
const SHOWN = 0x0fffffff, HIDDEN = 0x10000000; // cameras render SHOWN; shadow maps ignore the mask
export interface Model { root: TransformNode; meshes: Mesh[]; joints: Record<string, TransformNode>; rest: Record<string, Vector3>; anchors: Record<string, Vector3>; inks: Mesh[]; /** decimated twins: drawn far away, and always used for shadows */ lows: Mesh[] }
/** Load a GLB made by tools/assets. Rigs expose joints by name; plain packs expose meshes by name. */
export async function loadModel(stage: Stage, file: string, mat: StandardMaterial | null, dye?: [number, number, number]): Promise<Model> {
  const c = await LoadAssetContainerAsync(asset(file), stage.scene, { pluginExtension: '.glb' }); c.addAllToScene();
  const root = c.rootNodes[0] as TransformNode, meshes = c.meshes.filter(m => m.getTotalVertices() > 0) as Mesh[], joints: Model['joints'] = {}, rest: Model['rest'] = {}, anchors: Model['anchors'] = {};
  for (const n of c.transformNodes) { joints[n.name] = n; rest[n.name] = n.position.clone(); if (n.name.startsWith('@')) anchors[n.name.slice(1)] = n.position.clone(); }
  for (const m of c.materials) m.dispose(true, true);
  for (const m of meshes) { m.hasVertexAlpha = false; m.isPickable = false; if (mat) m.material = mat; m.alwaysSelectAsActiveMesh = !!m.skeleton; m.receiveShadows = true; }
  if (dye) for (const m of meshes) { // re-dye cloth and leather so townspeople who share a body do not look like twins
    const C = m.getVerticesData('color'), K = m.getVerticesData('uv2'); if (!C || !K) continue; const n = C.length / m.getTotalVertices(), o = new Float32Array(C); for (let i = 0; i < K.length / 2; i++) if (K[i * 2 + 1] > 0.55) for (let j = 0; j < 3; j++) o[i * n + j] = Math.min(1, C[i * n + j] * dye[j]); m.setVerticesData('color', o, false, n);
  }
  c.animationGroups.forEach(a => a.dispose());
  const low = (m: Mesh) => !!m.skeleton && m.name.endsWith('_lo'), lows = meshes.filter(low); for (const m of lows) m.layerMask = HIDDEN;
  return { root, meshes: meshes.filter(m => !low(m)), joints, rest, anchors, inks: [], lows };
}

/** Illustration outline: an inverted hull that shares geometry and skeleton with the character. */
export function ink(m: Model, mat: StandardMaterial) {
  return m.inks = [...m.meshes, ...m.lows].map(x => { const o = x.clone(x.name + '_ink', x.parent as TransformNode, true)!; o.skeleton = x.skeleton; o.material = mat; o.receiveShadows = false; o.isPickable = false; o.alwaysSelectAsActiveMesh = true; o.hasVertexAlpha = false; o.layerMask = x.layerMask; return o; });
}
/** Full mesh nearby, light twin beyond. Outlines follow whichever one is drawn. */
export function detail(m: Model, near: boolean, outline: boolean) { if (!m.lows.length) return; const a = near ? SHOWN : HIDDEN, b = near ? HIDDEN : SHOWN; m.meshes.forEach(x => (x.layerMask = a)); m.lows.forEach(x => (x.layerMask = b)); m.inks.forEach(x => (x.layerMask = outline && x.name.endsWith('_lo_ink') !== near ? SHOWN : HIDDEN)); }
