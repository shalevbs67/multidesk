// המתחם: אתחול, לולאת המשחק, סריקה מתמשכת של הסוכנים, עדכון מסכים, דיונים בתלת-ממד.
import * as THREE from '../vendor/three.bundle.js';
import { buildWorld, ROOMS, roomAt } from './scene.js';
import { furnish } from './rooms.js';
import { Player } from './controls.js';
import { UI } from './ui.js';
import { animate } from './people.js';
import { AGENTS, agentById, viewOf, thought } from './agents.js';
import { ASSETS, market, loadAll, tickNext, onMarket, byId, morning } from './data.js';
import * as D from './draw.js';

const errors = [];
addEventListener('error', e => errors.push(String(e.message || e)));
addEventListener('unhandledrejection', e => errors.push(String(e.reason && e.reason.message || e.reason)));

const S = { focus: localStorage.getItem('mdw.focus') || 'XAU', logs: {}, views: {}, rot: 0 };
const isTouch = matchMedia('(pointer: coarse)').matches;
let quality = localStorage.getItem('mdw.q') || (isTouch ? 'medium' : 'high');

// ---------- רנדרר ----------
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#05070d');
const camera = new THREE.PerspectiveCamera(68, 1, 0.05, 120);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.32;
scene.add(new THREE.HemisphereLight('#c9d8ff', '#1a1612', 0.35));
const sun = new THREE.DirectionalLight('#fff1dd', 1.1); sun.castShadow = true; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4; scene.add(sun, sun.target);

let composer = null, bloom = null;
function setupQuality() {
  const pr = Math.min(devicePixelRatio || 1, quality === 'high' ? 2 : quality === 'medium' ? 1.5 : 1);
  renderer.setPixelRatio(pr);
  sun.castShadow = quality !== 'low'; const ms = quality === 'high' ? 2048 : 1024;
  if (sun.shadow.mapSize.x !== ms) { sun.shadow.mapSize.set(ms, ms); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  if (quality === 'high') {
    const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
    composer = new THREE.EffectComposer(renderer, rt);
    composer.addPass(new THREE.RenderPass(scene, camera));
    bloom = new THREE.UnrealBloomPass(new THREE.Vector2(256, 256), 0.28, 0.5, 0.9); composer.addPass(bloom);
    composer.addPass(new THREE.OutputPass());
  } else composer = null;
  resize();
  document.getElementById('qBtn').textContent = { high: 'איכות: HD+', medium: 'איכות: HD', low: 'איכות: חסכוני' }[quality];
}
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 80 : 68; camera.updateProjectionMatrix();
  if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }
}
addEventListener('resize', resize);

// ---------- עולם ----------
const W = buildWorld(scene);
furnish(scene, W, S);
const player = new Player(camera, canvas, W);
scene.updateMatrixWorld(true);

// תגי שם ובועות דיבור
const sprite = (w, h, sx, sy) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(sx, sy, 1); s.userData.c = c; return s; };
for (const r of W.agents) {
  const hp = new THREE.Vector3(); r.head.getWorldPosition(hp); r.headPos = hp.clone();
  const tag = sprite(640, 120, 1.15, 0.215); D.nameTag(tag.userData.c.getContext('2d'), 640, 120, r.ag); tag.material.map.needsUpdate = true; tag.position.copy(hp).add(new THREE.Vector3(0, 0.42, 0)); tag.renderOrder = 5; scene.add(tag); r.tag = tag;
  const bub = sprite(900, 300, 1.9, 0.633); bub.position.copy(hp).add(new THREE.Vector3(0, 1.0, 0)); bub.visible = false; bub.renderOrder = 6; scene.add(bub); r.bubble = bub;
  r.state = { typing: true, talk: false, look: null };
  S.logs[r.ag.id] = [];
}
const agRec = id => W.agents.find(r => r.ag.id === id);

// הולוגרמת נרות בלובי
function buildHolo() {
  const g = W.holo; while (g.children.length > 1) g.remove(g.children[1]);
  const s = market[S.focus]; if (!s || !s.k1h) return;
  const K = s.k1h.slice(-48), hi = Math.max(...K.map(k => k.h)), lo = Math.min(...K.map(k => k.l)), Y = p => 0.25 + (p - lo) / (hi - lo || 1) * 1.6;
  const up = new THREE.MeshBasicMaterial({ color: '#26d07c', transparent: true, opacity: 0.9, toneMapped: false }), dn = new THREE.MeshBasicMaterial({ color: '#ff5468', transparent: true, opacity: 0.9, toneMapped: false });
  const row = new THREE.Group(); g.add(row);
  K.forEach((k, i) => {
    const m = k.c >= k.o ? up : dn, x = -0.95 + i / 47 * 1.9;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.028, Math.max(0.006, Math.abs(Y(k.c) - Y(k.o))), 0.028), m); b.position.set(x, (Y(k.c) + Y(k.o)) / 2, 0); row.add(b);
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.005, Y(k.h) - Y(k.l), 0.005), m); w.position.set(x, (Y(k.h) + Y(k.l)) / 2, 0); row.add(w);
  });
  const lbl = sprite(768, 96, 1.8, 0.225); D.txt(lbl.userData.c.getContext('2d'), `${byId(S.focus).name} · ${s.live ? 'לייב' : 'באיחור'} · שעה`, 384, 62, { size: 46, weight: 800, color: '#bfe9ff', align: 'center' }); lbl.material.map.needsUpdate = true; lbl.position.y = 2.15; row.add(lbl);
}

// ---------- ממשק ----------
let debate = null;
const ui = new UI(S, {
  sit: (keep) => { player.sitAt(W.userSeat); if (!keep) ui.close(); player.anim = { yaw: 0, pitch: -0.16 }; },
  setFocus: id => setFocus(id),
  notesChanged: () => { W.byKind.cork.render(); },
  onDebate: d => {
    debate = d; if (player.room() && player.room().id === 'trade' && !player.seated) player.sitAt(W.userSeat);
    d.on(m => {
      W.agents.forEach(r => { r.state.talk = false; r.bubble.visible = false; });
      const sp = agRec(m.who);
      if (sp && m.text) {
        sp.state.talk = true; const c = sp.bubble.userData.c; D.bubble(c.getContext('2d'), c.width, c.height, m.text.length > 120 ? m.text.slice(0, 118) + '…' : m.text, sp.ag.color); sp.bubble.material.map.needsUpdate = true; sp.bubble.visible = true; sp.bubble.material.opacity = 0;
        W.agents.forEach(r => { if (r !== sp && d.ids.includes(r.ag.id)) r.state.look = sp.headPos; });
        sp.state.look = m.to && agRec(m.to) ? agRec(m.to).headPos : W.table ? new THREE.Vector3(W.table.x, 1.2, W.table.z) : null;
      }
      if (m.kind === 'end') W.agents.forEach(r => { r.state.look = null; });
    });
  },
  focusAgent: () => {},
  onClose: () => {},
});

function setFocus(id) {
  S.focus = id; localStorage.setItem('mdw.focus', id);
  document.querySelectorAll('#assets button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
  W.surfaces.forEach(s => s.dirty = true); buildHolo();
}

// HUD
const assetsEl = document.getElementById('assets');
assetsEl.innerHTML = ASSETS.map(a => `<button data-id="${a.id}" style="--c:${a.color}"><b>${a.name}</b><span class="px">…</span></button>`).join('');
assetsEl.onclick = e => { const b = e.target.closest('button'); if (b) setFocus(b.dataset.id); };
const roomsEl = document.getElementById('rooms');
roomsEl.innerHTML = ROOMS.map(r => `<button data-id="${r.id}" style="--c:${r.color}">${r.name}</button>`).join('');
roomsEl.onclick = e => { const b = e.target.closest('button'); if (b) { ui.close(); player.gotoRoom(b.dataset.id); } };
document.getElementById('qBtn').onclick = () => { quality = quality === 'high' ? 'medium' : quality === 'medium' ? 'low' : 'high'; localStorage.setItem('mdw.q', quality); setupQuality(); };
document.getElementById('helpBtn').onclick = () => ui.help();
document.getElementById('talkBtn').onclick = () => { ui.close(); player.gotoRoom('trade'); setTimeout(() => ui.table(), 400); };
function hudPrices() {
  ASSETS.forEach(a => { const s = market[a.id], el = assetsEl.querySelector(`[data-id="${a.id}"] .px`); if (el) { el.textContent = s && s.price ? D.age(s).startsWith('לייב') ? '● ' + fmtP(s.price) : '○ ' + fmtP(s.price) : (s && s.src === 'אין מקור' ? 'אין מקור' : '…'); el.className = 'px ' + (s && s.chg >= 0 ? 'up' : 'dn'); } });
}
const fmtP = p => p >= 1000 ? Math.round(p).toLocaleString('en-US') : p >= 10 ? p.toFixed(2) : p.toFixed(4);

// ---------- לחיצות ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(x, y) {
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); ray.far = 40;
  const hits = ray.intersectObjects(W.clickables, false);
  for (const h of hits) { if (h.object.userData.action || h.object.userData.floor) return h; }
  return null;
}
function label(a) {
  if (!a) return '';
  if (a.type === 'agent') { const g = agentById(a.id); return `המחשב של ${g.name} · ${g.role}`; }
  if (a.type === 'surface') return (W.byKind[a.id] || {}).title || 'מסך';
  return { table: 'שולחן הדיונים: לחץ לפתיחת דיון', cork: 'לוח מודעות: הערות לסוכנים', seat: 'שב כאן', poster: a.title, goto: 'לך ל' + (ROOMS.find(r => r.id === a.room) || {}).name }[a.type] || '';
}
player.onTap = (x, y) => {
  const h = pick(x, y); if (!h) return;
  const a = h.object.userData.action;
  if (!a && h.object.userData.floor) { if (h.distance < 30) { ui.close(); player.routeTo(h.point.x, h.point.z); ripple(h.point); } return; }
  if (a.type === 'agent') { const r = agRec(a.id); if (r) player.lookAt(r.headPos.x, r.headPos.y - 0.3, r.headPos.z); ui.agent(a.id); }
  else if (a.type === 'surface') { const sf = W.byKind[a.id]; if (sf) ui.surface(sf); }
  else if (a.type === 'table') ui.table();
  else if (a.type === 'cork') ui.cork();
  else if (a.type === 'goto') { ui.close(); player.gotoRoom(a.room); }
  else if (a.type === 'seat') { player.sitAt(a.seat); player.lookAt(W.table.x, 1.0, W.table.z); }
  else if (a.type === 'poster') ui.poster(a);
};
const tip = document.getElementById('tip');
canvas.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  const h = pick(e.clientX, e.clientY), a = h && h.object.userData.action, t = label(a);
  canvas.style.cursor = a ? 'pointer' : 'grab'; tip.hidden = !t; if (t) { tip.textContent = t; tip.style.left = e.clientX + 'px'; tip.style.top = e.clientY + 'px'; }
});
// אדווה בנקודת ההליכה
const rip = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.24, 40), new THREE.MeshBasicMaterial({ color: '#4fc3f7', transparent: true, opacity: 0, toneMapped: false, depthWrite: false })); rip.rotation.x = -Math.PI / 2; scene.add(rip);
function ripple(p) { rip.position.set(p.x, 0.02, p.z); rip.material.opacity = 0.9; rip.scale.setScalar(1); }

// ---------- סריקה מתמשכת של הסוכנים ----------
let scanI = 0; const cursor = {};
function scanStep() {
  const r = W.agents[scanI++ % W.agents.length], id = r.ag.id; cursor[id] = (cursor[id] || 0) + 1;
  const n = cursor[id], asset = id === 'scanner' || id === 'quant' ? ASSETS[n % 6].id : (n % 3 === 0 ? ASSETS[(n / 3 | 0) % 6].id : S.focus);
  if (!market[asset] || !market[asset].rep1h) return;
  try {
    const th = thought(id, asset); S.logs[id].push(th); if (S.logs[id].length > 40) S.logs[id].shift();
    const others = id === 'devil' ? AGENTS.filter(a => a.room === 'trade' && a.id !== 'devil').map(a => S.views[a.id] && S.views[a.id].asset === asset ? S.views[a.id] : viewOf(a.id, asset)) : undefined;
    const v = viewOf(id, asset, others); if (asset === S.focus) S.views[id] = v;
    const sc = r.screen; D.agentScreen(sc.ctx, sc.canvas.width, sc.canvas.height, r.ag, v, S.logs[id]); sc.tex.needsUpdate = true;
  } catch (e) { errors.push('scan ' + id + ': ' + e.message); }
}

// ---------- לולאה ----------
const _v = new THREE.Vector3(), fps = { n: 0, t: 0, v: 0 };
const clock = new THREE.Timer(); let acc = { scan: 0, surf: 0, tick: 0, hud: 0, ticker: 0 }, sfI = 0, curRoom = null;
function placeSun(r) {
  const cx = (r.x1 + r.x2) / 2, cz = (r.z1 + r.z2) / 2, hw = (r.x2 - r.x1) / 2 + 1, hd = (r.z2 - r.z1) / 2 + 1;
  sun.position.set(cx + 2.5, 14, cz + 3.5); sun.target.position.set(cx, 0, cz);
  const c = sun.shadow.camera; c.left = -hw - 2; c.right = hw + 2; c.top = hd + 2; c.bottom = -hd - 2; c.near = 1; c.far = 30; c.updateProjectionMatrix();
  document.getElementById('roomName').textContent = r.name; document.getElementById('roomSub').textContent = r.sub;
  roomsEl.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.id === r.id));
}
function frame() {
  clock.update(); const rdt = Math.min(0.5, clock.getDelta()), dt = Math.min(0.05, rdt), t = clock.getElapsed();
  fps.n++; fps.t += rdt; if (fps.t > 2) { fps.v = fps.n / fps.t; fps.n = 0; fps.t = 0; }
  player.update(dt);
  const r = player.room(); if (r && r !== curRoom) { curRoom = r; placeSun(r); }
  for (const a of W.agents) {
    const near = camera.position.distanceTo(a.headPos) < 14; a.person.visible = camera.position.distanceTo(a.headPos) < 30;
    if (near) animate(a.person, t, a.state, a.ph);
    a.tag.visible = near && !a.bubble.visible; a.tag.material.opacity = Math.max(0, Math.min(1, (9 - camera.position.distanceTo(a.headPos)) / 3));
    if (a.bubble.visible) a.bubble.material.opacity = Math.min(1, a.bubble.material.opacity + dt * 4);
  }
  if (debate) debate.update(rdt);
  if (W.ticker) { W.ticker.rotation.y += dt * 0.12; }
  if (W.holo.children[1]) W.holo.children[1].rotation.y += dt * 0.25;
  if (W.leds) W.leds.forEach((l, i) => { l.visible = Math.sin(t * (2 + i % 5) + i) > -0.3; });
  if (rip.material.opacity > 0) { rip.material.opacity -= dt * 1.2; rip.scale.multiplyScalar(1 + dt * 2); }
  acc.scan += rdt; acc.surf += rdt; acc.tick += rdt; acc.hud += rdt; acc.ticker += rdt;
  if (acc.scan > 0.9) { acc.scan = 0; scanStep(); }
  if (acc.surf > 0.12) {
    acc.surf = 0; acc.round = (acc.round || 0) + 1;
    const list = W.surfaces.filter(s => s.draw && s.id !== 'ticker' && s.group.getWorldPosition(_v).distanceTo(camera.position) < 26);
    const d = list.find(s => s.dirty);
    if (d) d.render(); else if (acc.round % 5 === 0 && list.length) list[sfI++ % list.length].render();
  }
  if (acc.ticker > 2) { acc.ticker = 0; const tk = W.surfaces.find(s => s.id === 'ticker'); if (tk) tk.render(); }
  if (acc.tick > 2.5) { acc.tick = 0; tickNext(); }
  if (acc.hud > 1) { acc.hud = 0; hudPrices(); }
  ui.tick(rdt);
  if (composer) composer.render(); else renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

// ---------- אתחול ----------
let changed = new Set();
onMarket(id => { changed.add(id); if (id === S.focus) { W.surfaces.forEach(s => { if (s.id !== 'cork') s.dirty = true; }); } });
setInterval(() => { if (changed.has(S.focus)) buildHolo(); changed.clear(); S.rot++; }, 30000);
setupQuality();
placeSun(ROOMS[0]); curRoom = ROOMS[0];
W.surfaces.forEach(s => { if (s.draw && s.id !== 'ticker') s.render(); });
setFocus(S.focus);
requestAnimationFrame(frame);
const prog = document.getElementById('loadMsg');
prog.textContent = 'מושך נרות לששת הנכסים…';
loadAll().then(() => {
  W.surfaces.forEach(s => s.dirty = true); buildHolo(); hudPrices();
  for (let i = 0; i < W.agents.length; i++) scanStep();
  document.getElementById('loading').classList.add('gone');
  window.__world.ready = true;
  if (!localStorage.getItem('mdw.seenHelp')) { localStorage.setItem('mdw.seenHelp', '1'); ui.help(); }
}).catch(e => { errors.push('load: ' + e.message); prog.textContent = 'שגיאה בטעינה: ' + e.message; });
document.getElementById('enterBtn').onclick = () => document.getElementById('loading').classList.add('gone');

window.__world = { fps, ready: false, S, W, ui, player, market, errors, setFocus, morning: () => morning, roomAt };
