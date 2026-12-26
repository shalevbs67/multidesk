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
export interface Model { root: TransformNode; meshes: Mesh[]; joints: Record<string, TransformNode>; rest: Record<string, Vector3>; anchors: Record<string, Vector3>; inks?: Mesh[] }
/** Load a GLB made by tools/assets. Rigs expose joints by name; plain packs expose meshes by name. */
export async function loadModel(stage: Stage, file: string, mat: StandardMaterial | null): Promise<Model> {
  const c = await LoadAssetContainerAsync(asset(file), stage.scene, { pluginExtension: '.glb' }); c.addAllToScene();
  const root = c.rootNodes[0] as TransformNode, meshes = c.meshes.filter(m => m.getTotalVertices() > 0) as Mesh[], joints: Model['joints'] = {}, rest: Model['rest'] = {}, anchors: Model['anchors'] = {};
  for (const n of c.transformNodes) { joints[n.name] = n; rest[n.name] = n.position.clone(); if (n.name.startsWith('@')) anchors[n.name.slice(1)] = n.position.clone(); }
  for (const m of c.materials) m.dispose(true, true);
  for (const m of meshes) { m.hasVertexAlpha = false; m.isPickable = false; if (mat) m.material = mat; m.alwaysSelectAsActiveMesh = !!m.skeleton; m.receiveShadows = true; }
  c.animationGroups.forEach(a => a.dispose());
  return { root, meshes, joints, rest, anchors };
}

/** Illustration outline: an inverted hull that shares geometry and skeleton with the character. */
export function ink(m: Model, mat: StandardMaterial) {
  return m.inks = m.meshes.map(x => { const o = x.clone(x.name + '_ink', x.parent as TransformNode, true)!; o.skeleton = x.skeleton; o.material = mat; o.receiveShadows = false; o.isPickable = false; o.alwaysSelectAsActiveMesh = true; o.hasVertexAlpha = false; return o; });
}
