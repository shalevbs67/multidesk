// Small pictures of the building pieces, made with the game's own renderer. usage (dev server running): URL=http://localhost:5199/ node tools/assets/thumbs.mjs out.json
import fs from 'node:fs';
import { open } from '../../tests/e2e/kit.mjs';
const G = await open({ w: 256, h: 256, q: 'high' }); await G.begin();
const L = await G.run(async () => {
  const g = fifthLaw, st = g.stage, s = st.scene, { loadModel } = await import('/src/core/assets.ts'), { Pack } = await import('/src/world/instances.ts'); g.setHour(10.5); g.simulate(1 / 60, true); const pack = new Pack(st, await loadModel(st, 'craft.glb', null)); window.pack = pack;
  g.ui.root.style.display = 'none'; s.meshes.forEach(m => m.setEnabled(false)); st.shadow?.dispose?.(); st.light.shadowEnabled = false; const cands = s.getActiveMeshCandidates; window.now = null; s.getActiveMeshCandidates = () => ({ data: window.now ? [window.now] : [], length: window.now ? 1 : 0 });
  window.one = (n, white) => { window.now?.dispose(); const m = window.now = pack.clone(n, g.world.mats.prop); m.setEnabled(true); m.receiveShadows = false; m.position.set(0, 600, 0); m.computeWorldMatrix(true); const b = m.getBoundingInfo().boundingSphere, c = st.camera, r = b.radiusWorld * 1.02, d = r / Math.sin(.30), C = b.centerWorld; c.fov = .6; c.upVector.set(0, 1, 0); c.position.set(C.x - d * .56, C.y + d * .42, C.z + d * .72); c.setTarget(C.clone()); const k = white ? 1 : 0; s.clearColor.set(k, k, k, 1); s.fogEnabled = false; if (st.post) { st.post.bloomEnabled = false; st.post.imageProcessing.imageProcessingConfiguration.vignetteEnabled = false; } s.render(); s.render(); };
  return [...pack.proto.keys()];
});
const out = {}; for (const n of L) { const p = []; for (const w of [0, 1]) { await G.run(([n, w]) => window.one(n, w), [n, w]); p.push((await G.page.screenshot()).toString('base64')); } out[n] = p; }
fs.writeFileSync(process.argv[2], JSON.stringify(out)); console.log(L.length, G.errors); await G.close();
