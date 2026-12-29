// Asset inspection page (development only): viewer.html?m=hero&yaw=20&dist=3&y=1&hour=10
import { Stage } from '../rendering/stage';
import { Sky } from '../rendering/sky';
import { makeMaterial } from '../rendering/uber';
import { G, updateAtmosphere } from '../rendering/globals';
import { ink, loadModel } from '../core/assets';
import { V3 } from '../core/math';
import { CreateGround } from '@babylonjs/core/Meshes/Builders/groundBuilder';
const q = new URLSearchParams(location.search), n = (k: string, d: number) => +(q.get(k) ?? d);
const st = new Stage(document.getElementById('c') as HTMLCanvasElement, 'medium'); st.q.scale = 1; st.resize(); updateAtmosphere(n('hour', 10)); const sky = new Sky(st);
const mat = makeMaterial(st.scene, 'prop', (new URLSearchParams(location.search).get('k') ?? 'char') as 'char', st.tex, { twoSided: false }), inkM = makeMaterial(st.scene, 'ink', 'ink', st.tex); inkM.cullBackFaces = false; const files = (q.get('m') ?? 'hero').split(','), only = q.get('only')?.split(',');
const g = CreateGround('g', { width: 400, height: 400 }, st.scene); g.material = makeMaterial(st.scene, 't', 'terrain', st.tex); g.receiveShadows = true; g.setVerticesData('color', new Float32Array(g.getTotalVertices() * 4).map((_, i) => i % 4 === 3 ? 1 : i % 4 === 2 ? 0.4 : 0)); g.hasVertexAlpha = false;
(async () => {
  let i = 0; for (const f of files) { const m = await loadModel(st, f + '.glb', mat); if (!q.has('noink')) ink(m, inkM); m.root.position.x = (i++ - (files.length - 1) / 2) * n('gap', 1.4); let k = 0; for (const x of m.meshes) { if (only) { x.setEnabled(only.includes(x.name)); if (only.includes(x.name)) x.position.x += (k++ - (only.length - 1) / 2) * n('gap', 1.4); } if (x.isEnabled()) st.cast(x); } (window as any).model = m;
    if (q.has('gear')) { const w = q.get('gear')!.split(','), gear = await loadModel(st, 'gear.glb', mat); for (const x of gear.meshes) { const [id, j] = x.name.split('@'), at = m.joints[j === 'hand' ? 'handR' : j]; if (!w.includes(id) || !at) { x.setEnabled(false); continue; } x.parent = at; if (j === 'hand') { x.position = V3(-0.045, -0.065, 0.01); x.rotationQuaternion = null; x.rotation.x = Math.PI / 2; } st.cast(x); } } }
  const y = n('y', 1), a = n('yaw', 25) * Math.PI / 180, p = n('pitch', 6) * Math.PI / 180, d = n('dist', 3.4); st.camera.position = V3(Math.sin(a) * Math.cos(p) * d + n('x', 0), y + Math.sin(p) * d, Math.cos(a) * Math.cos(p) * d + n('z', 0)); st.camera.setTarget(V3(n('x', 0), y, n('z', 0))); st.camera.fov = n('fov', 0.6);
  let f = 0; st.scene.onBeforeRenderObservable.add(() => { G.time += 0.016; st.sync(); st.cull(st.camera.position, true); sky.update(); }); st.engine.runRenderLoop(() => { if (st.scene.isReady() || f > 40) { st.scene.render(); if (++f === 4) (window as any).__ready = true; } else st.scene.render(); });
})();
