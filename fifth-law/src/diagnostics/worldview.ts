// Development page: world.html?cam=x,y,z,tx,ty,tz&hour=10&q=high. Renders the empty world from a fixed camera.
import { Stage } from '../rendering/stage';
import { World } from '../world/world';
import { G, updateAtmosphere } from '../rendering/globals';
import { V3 } from '../core/math';
import type { QualityName } from '../rendering/quality';
const q = new URLSearchParams(location.search), c = (q.get('cam') ?? '0,16,-34,0,13,10').split(',').map(Number);
const st = new Stage(document.getElementById('c') as HTMLCanvasElement, (q.get('q') as QualityName) ?? 'high'); st.q.scale = 1; st.q.msaa = 1; st.resize(); G.hour = +(q.get('hour') ?? 9.5); updateAtmosphere(G.hour); G.time = 20;
const w = new World(st); (window as any).world = w;
w.load(() => {}).then(async () => {
  st.camera.position = V3(c[0], c[1], c[2]); st.camera.setTarget(V3(c[3], c[4], c[5])); const f = V3(c[0], c[1], c[2]).add(V3(c[3] - c[0], 0, c[5] - c[2]).normalize().scale(+(q.get('pd') ?? 12))); f.y = c[1] - 1; st.camera.computeWorldMatrix();
  const wait = () => new Promise(r => setTimeout(r, 15)); for (let i = 0; i < 400; i++) { w.terrain.update(c[0], c[2], st.q.view); w.veg.update(f.x, f.z, f.y, 3); if (i > 5 && w.terrain.settled && !w.veg.pending) break; await wait(); }
  for (let i = 0; i < 60; i++) { w.ambient.update(0.1, st.camera.position, f); w.fx.update(0.1); }
  let n = 0; const t0 = performance.now(); st.engine.runRenderLoop(() => { w.update(0.03, f); st.scene.render(); if (++n === 3) { (window as any).__ready = true; st.engine.stopRenderLoop(); console.warn('calls', (st.engine as any)._drawCalls?.current, 'ms', Math.round((performance.now() - t0) / 3), 'verts', st.scene.getTotalVertices()); } });
});
