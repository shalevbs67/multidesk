// נקודת כניסה זמנית לתצוגה המקדימה של המתחם החדש (שלב ראייה לאישור). העולם הקיים ב-index.html לא משתנה עד האישור.
import * as THREE from '../vendor/three.bundle.js';
import { createRenderer, pickQuality } from './rendering/renderer.js';
import { buildDistrict } from './architecture/district.js';
import { buildTower, TOWER } from './architecture/tower.js';
import { buildFloor0, DESKS, HALL } from './architecture/floor0.js';
import { loadPeople, makePerson, seat, stand } from './characters/people.js';
import { createController, CAM } from './navigation/camera.js';
import { loadAll, ASSETS, market } from './data.js';

const qs = new URLSearchParams(location.search), qName = qs.get('q') || pickQuality();
const canvas = document.getElementById('c'), stEl = document.getElementById('st');
const R = createRenderer(canvas, qName), { renderer, scene } = R;
const camera = new THREE.PerspectiveCamera(CAM.fov, innerWidth / innerHeight, 0.08, 1200);
const W = { colliders: [], errors: [] };
// תקרה: בתוך המגדל 6.9, בחוץ אין
W.ceilingAt = (x, z) => (Math.abs(x - TOWER.cx) < 22.6 && z < -3.4 && z > -36.6) ? HALL.ceil : Infinity;
buildDistrict(scene, W); buildTower(scene, W); buildFloor0(scene, W);
function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

const people = [];
const P0 = [
  ['scanner', 'נועה', 'f', { desk: 0, clip: 'Sitting_Idle_Loop', typing: true }],
  ['smc', 'שירה', 'f', { desk: 2, clip: 'Sitting_Idle_Loop', typing: true }],
  ['mom', 'עומר', 'm', { stand: [4.2, -27.4, Math.PI + 0.25], clip: 'Idle_TalkingPhone_Loop' }],
  ['vol', 'הדס', 'f', { stand: [-0.6, -19.6, Math.PI / 2], clip: 'Idle_Talking_Loop' }],
  ['fib', 'אביב', 'm', { stand: [0.7, -19.6, -Math.PI / 2], clip: 'Idle_FoldArms_Loop' }],
  ['regime', 'נדב', 'm', { desk: 7, clip: 'Sitting_Idle02_Loop', typing: true }],
  ['mtf', 'גלעד', 'm', { table: 0, clip: 'Sitting_Talking_Loop' }],
  ['scen', 'לירון', 'f', { table: 3, clip: 'Sitting_Nodding_Loop' }],
  ['stat', 'מיכל', 'f', { desk: 10, clip: 'Sitting_Idle_Loop', typing: true }],
  ['devil', 'גיל', 'm', { table: 5, clip: 'Sitting_Idle_Loop' }],
];
let ctrl = null, avatar = null;
async function people0() {
  window.__lib = await loadPeople();
  P0.forEach(([id, name, sex, o], i) => {
    const p = makePerson({ id, name, sex, seed: 101 + i * 17 }); scene.add(p.root); people.push(p); p.typing = !!o.typing;
    if (o.desk != null) { const d = DESKS[o.desk]; seat(p, d.x, d.z + 0.62, Math.PI, o.clip, HALL.floorY); }
    else if (o.table != null) { const c = W.discussion.chairs[o.table]; seat(p, c.x, c.z, c.ry + Math.PI, o.clip, HALL.floorY); }
    else stand(p, o.stand[0], o.stand[1], o.stand[2], o.clip, HALL.floorY);
  });
  avatar = makePerson({ id: 'me', name: 'אתה', sex: qs.get('me') || 'm', seed: 7, jacket: true, outfit: { suit: '#24465E', shirt: '#F2F0EA' } });
  avatar.root.position.set(0, 0.04, 34); avatar.root.rotation.y = Math.PI; scene.add(avatar.root); avatar.play('Idle_Loop', 0);
  ctrl = createController(camera, canvas, W, avatar); ctrl.teleport(0, 30, 0);
}
// נתוני שוק: אותו מקור כמו העולם הקיים. המסכים מתעדכנים כשהנתונים מגיעים
loadAll().then(() => { for (const s of W.floor0.screens) s.S.draw(); const n = ASSETS.filter(a => market[a.id] && market[a.id].k5).length; stEl.textContent = `נתונים: ${n} מתוך 9 נכסים`; }).catch(e => W.errors.push(String(e)));

// מבטים קבועים לצילום ולבדיקה
const VIEWS = {
  aerial: [[78, 58, 96], [0, 12, -14]],
  approach: [[-14, 1.65, 58], [0, 9, -10]],
  entrance: [[7, 1.65, 12], [-1, 4.5, -4]],
  plaza: [[-22, 1.65, 33], [8, 3, 6]],
  garden: [[49, 1.65, 37], [44, 2, 8]],
  pergola: [[40, 1.6, 15], [46, 1.4, 8]],
  lobby: [[-4.5, 1.65, -4.6], [9, 2.4, -10]],
  lobby2: [[10, 1.65, -4.4], [-8, 2.6, -9]],
  hall: [[0.9, 1.65, -12.4], [0.9, 3.4, -35]],
  hallSide: [[13.6, 1.7, -12.6], [-4, 1.6, -28]],
  desk: [[3.6, 1.35, -14.5], [1.0, 1.0, -18.4]],
  discussion: [[-4.2, 1.6, -26.2], [2, 1.0, -31]],
  elevators: [[-6, 1.65, -18.5], [-13.2, 2.2, -23]],
  east: [[13, 1.65, -36 + 14], [20, 1.4, -14]],
  hallHigh: [[-11, 5.8, -12.5], [4, 1, -30]],
};
let fixed = null;
function setView(name) { const v = VIEWS[name]; if (!v) return false; fixed = v; camera.position.set(...v[0]); camera.lookAt(...v[1]); R.focusShadow(new THREE.Vector3(v[1][0], 0, v[1][2]), name === 'aerial' ? 110 : 45); return true; }
function follow() { fixed = null; }
function look(a, b) { fixed = [a, b]; R.focusShadow(new THREE.Vector3(b[0], 0, b[2]), 30); }

let last = performance.now(), frames = 0, shadowAt = new THREE.Vector3(1e9, 0, 0);
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; frames++;
  if (!document.hidden) {
    for (const p of people) p.update(dt);
    if (avatar) avatar.update(dt);
    if (!fixed && ctrl) { ctrl.update(dt); if (ctrl.pos.distanceTo(shadowAt) > 6) { shadowAt.copy(ctrl.pos); R.focusShadow(ctrl.pos, 40); } }
    else if (fixed) { camera.position.set(...fixed[0]); camera.lookAt(...fixed[1]); }
    renderer.render(scene, camera);
  }
  requestAnimationFrame(loop);
}
people0().then(() => { R.focusShadow(new THREE.Vector3(0, 0, 10), 60); requestAnimationFrame(loop); window.__preview.ready = true; stEl.textContent = stEl.textContent === 'טוען…' ? 'מוכן' : stEl.textContent; })
  .catch(e => { W.errors.push(e.stack || String(e)); console.error(e); });

// כלי בדיקה: גיליון קליפים ופירוק משולשים
function clipSheet() { const names = Object.keys(window.__lib.clips); names.forEach((n, i) => { const p = makePerson({ sex: i % 2 ? 'f' : 'm', seed: 300 + i }); p.root.position.set(-19 + i * 1.5, 0.04, 8); p.root.rotation.y = 0; p.play(n, 0); scene.add(p.root); people.push(p); }); VIEWS.clipsA = [[-10, 1.4, 15.5], [-10, 1.0, 8]]; VIEWS.clipsB = [[9, 1.4, 15.5], [9, 1.0, 8]]; return names; }
function triBreakdown() { const out = {}; scene.traverse(o => { if (!o.isMesh) return; const g = o.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); let k = o.name || o.parent?.name || o.material?.name || 'mesh'; let q = o; while (q.parent && q.parent !== scene) q = q.parent; k = q.name + '/' + (o.name || o.material.type); out[k] = (out[k] || 0) + Math.round(t); }); return Object.entries(out).sort((a, b) => b[1] - a[1]).slice(0, 25); }
window.__preview = { look, clipSheet, triBreakdown, ready: false, W, R, camera, setView, follow, views: Object.keys(VIEWS), people, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geos: renderer.info.memory.geometries, tex: renderer.info.memory.textures }) };
