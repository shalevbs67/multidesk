// אתחול אולם המחקר: לולאה אחת, איכות L/M/HD, ציור לפי צורך, תצוגת 2D חלופית, טיפול באובדן הקשר הגרפי ושחרור משאבים.
// לא טוען את main.js הישן ולא את הסוכנים הישנים. המתחם הישן נמצא ב-legacy.html ואינו פעיל כברירת מחדל.
import * as THREE from '../vendor/three.bundle.js';
import { makeSky } from '../js/rendering/renderer.js';
import { lsSet } from '../js/store.js';
import { buildHall } from './scene/room.js';
import { createNav, VIEWS } from './scene/nav.js';
import { createScreens } from './scene/screens.js';
import { loadAll, browserFetchJson } from './data/sources.js';
import { createJournal, idbAdapter, memoryAdapter } from './storage/journal.js';
import { openPanel, closePanel, panelOpen } from './ui/panel.js';
import { openFounder, closeFounder, founderOpen, refreshTab } from './ui/founder.js';
import { migrationBlock } from './ui/tabs.js';
import { createService } from './research/service.js';
import { ENGINE_VERSION as RESEARCH_ENGINE } from './research/engine.js';
import { ASSETS } from './data/candles.js';
import { drawScreen, SCREEN_META } from './ui/draw.js';
import { SCREENS } from './scene/room.js';

export const ENGINE_VERSION = 'core-0.3.0';
// איכות: תקרות DPR 1 / 1.25 / 1.75 לפי המפרט
export const QUALITY = {
  low: { name: 'נמוכה', dpr: 1, shadow: 0 },
  medium: { name: 'בינונית', dpr: 1.25, shadow: 1024 },
  hd: { name: 'HD', dpr: 1.75, shadow: 2048 },
};
const qs = new URLSearchParams(location.search);
const $ = id => document.getElementById(id);

// מצב משותף אחד. המסכים ומחשב המייסד קוראים ממנו; אף מסך לא מחשב לבד
const S = { series: {}, status: [], news: null, focus: 'XAU', report: null, evaluation: null, replay: null, stations: [], journalCount: 0, sourcesOk: null, loadedAt: null };
const health = { errors: [], quality: null, mode: null, fps: null, renderMs: null, downgrades: [], webgl: null, startedAt: Date.now(), loadMs: null };
const bus = new Map();
const on = (ev, f) => { if (!bus.has(ev)) bus.set(ev, new Set()); bus.get(ev).add(f); return () => bus.get(ev).delete(f); };
const emit = (ev, d) => { for (const f of bus.get(ev) || []) { try { f(d); } catch (e) { logErr(e); } } };
function logErr(e, where = '') { health.errors.push({ at: Date.now(), where, msg: String(e && e.message || e) }); if (health.errors.length > 200) health.errors.shift(); }
addEventListener('error', e => logErr(e.error || e.message, 'window'));
addEventListener('unhandledrejection', e => logErr(e.reason, 'promise'));

const journal = createJournal(typeof indexedDB !== 'undefined' && !qs.has('memjournal') ? idbAdapter() : memoryAdapter());
const core = window.__core = { version: ENGINE_VERSION, researchEngine: RESEARCH_ENGINE, S, health, bus: { on, emit }, journal, loops: 0, frames: 0, renders: 0, ready: false, mode: null, quality: null };

function pickQuality() {
  const q = qs.get('q') || localStorage.getItem('mdc.q');
  if (QUALITY[q]) return q;
  const touch = matchMedia('(pointer: coarse)').matches;
  return touch ? 'medium' : 'hd';
}

// ---------- תצוגה תלת-ממדית ----------
let R = null; // { renderer, scene, camera, hall, nav, screens, sun }
let dirty = true;
const invalidate = () => { dirty = true; };
core.invalidate = invalidate;

function start3D() {
  const canvas = $('gl');
  let renderer;
  try {
    if (qs.has('2d')) throw new Error('תצוגת 2D לפי בקשה');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    if (!renderer.getContext()) throw new Error('אין הקשר WebGL');
  } catch (e) { health.webgl = String(e.message || e); return false; }
  health.webgl = 'ok';
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  // אור יום קבוע: שמש בגובה 55°, אור שמיים, סביבת השתקפות. בלי Bloom ובלי ניאון
  const el = 55 * Math.PI / 180, az = -35 * Math.PI / 180;
  const sunDir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
  scene.add(makeSky(sunDir));
  scene.add(new THREE.HemisphereLight('#E4F0FF', '#c9c3b8', 1.15));
  const sun = new THREE.DirectionalLight('#FFF2DC', 2.3); sun.position.copy(sunDir).multiplyScalar(40); sun.target.position.set(0, 0, 3);
  const sc = sun.shadow.camera; sc.left = -22; sc.right = 22; sc.top = 22; sc.bottom = -22; sc.near = 5; sc.far = 90; sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  // אור פנים רך מהתקרה: אולם עם תקרה, בלי זה השולחן כהה מדי
  const fill = new THREE.PointLight('#FFF6EA', 18, 30, 1.6); fill.position.set(0, 4.3, 0); scene.add(fill);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new THREE.RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.5; pm.dispose();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 900);
  const q = core.quality;
  const hall = buildHall(scene, { quality: q === 'low' ? 'low' : 'medium' });
  const screens = createScreens(hall, q);
  const nav = createNav(camera, canvas, { onChange: invalidate, onTap: (x, y) => tap(x, y) });
  R = { renderer, scene, camera, hall, nav, screens, sun };
  applyQuality(q, false);
  resize();
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); logErr('אובדן הקשר גרפי', 'webgl'); contextLost(); });
  // סמן יד מעל מסך לחיץ (רק בעכבר)
  let hovT = 0; canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || e.buttons) return; const t = performance.now(); if (t - hovT < 80) return; hovT = t; canvas.style.cursor = pick(e.clientX, e.clientY) ? 'pointer' : 'grab'; });
  core.mode = health.mode = '3d';
  return true;
}

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(x, y) {
  if (!R) return null; const r = R.renderer.domElement.getBoundingClientRect();
  ndc.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, R.camera);
  const hit = ray.intersectObjects(R.hall.clickables, false)[0]; return hit ? hit.object.userData.action : null;
}
function tap(x, y) { const a = pick(x, y); if (a) act(a); }
function act(a) {
  if (a.type === 'screen') openPanel(a.id, S);
  else if (a.type === 'founder') openFounder(ctx());
  else if (a.type === 'station') openPanel('station', S, { index: a.index });
}
core.openScreen = id => openPanel(id, S);
core.openFounder = tab => openFounder(ctx(), tab);
core.act = act;
core.pickAt = pick;
core.projectScreen = id => { // מיקום מסך על המסך (לבדיקות לחיצה אמיתית)
  const h = R?.hall.hung.find(s => s.id === id); if (!h) return null; const v = new THREE.Vector3(); h.face.getWorldPosition(v); v.project(R.camera);
  const r = R.renderer.domElement.getBoundingClientRect(); return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height, visible: v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1 };
};

function applyQuality(q, user = true) {
  core.quality = health.quality = q;
  if (user) lsSet('mdc.q', q);
  document.querySelectorAll('[data-q]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.q === q)));
  if (!R) return;
  const Q = QUALITY[q];
  R.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Q.dpr));
  R.renderer.shadowMap.enabled = Q.shadow > 0; R.sun.castShadow = Q.shadow > 0;
  if (Q.shadow) { R.sun.shadow.map?.dispose(); R.sun.shadow.map = null; R.sun.shadow.mapSize.set(Q.shadow, Q.shadow); }
  R.scene.traverse(o => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => m.needsUpdate = true); } });
  R.renderer.shadowMap.needsUpdate = true;
  R.screens.dispose(); R.screens = createScreens(R.hall, q); R.screens.update(S);
  resize(); invalidate();
}
core.setQuality = q => QUALITY[q] && applyQuality(q);

function resize() {
  const w = innerWidth, h = innerHeight;
  if (R) { R.renderer.setSize(w, h, false); R.camera.aspect = w / h; R.camera.fov = w < h ? 62 : 50; R.camera.updateProjectionMatrix(); invalidate(); }
}
addEventListener('resize', resize);

// ---------- לולאה אחת ----------
let raf = 0, lastT = 0, fpsWin = [], lowSince = 0;
const always = qs.has('fps'); // מדידת ביצועים: ציור רציף
function loop(t) {
  raf = requestAnimationFrame(loop);
  const dt = Math.min(0.1, lastT ? (t - lastT) / 1000 : 0.016); lastT = t; core.frames++;
  try {
    if (!R) return;
    if (R.nav.step(dt)) dirty = true;
    if (!dirty && !always) { fpsWin.length = 0; return; }
    dirty = false;
    const t0 = performance.now(); R.renderer.render(R.scene, R.camera); health.renderMs = +(performance.now() - t0).toFixed(2); core.renders++;
    // FPS נמדד רק על פריימים רציפים שצוירו (בזמן תנועה), לא על זמן מנוחה
    fpsWin.push(dt); if (fpsWin.length > 60) fpsWin.shift();
    if (fpsWin.length >= 30) { health.fps = Math.round(fpsWin.length / fpsWin.reduce((a, b) => a + b, 0)); adapt(t); }
  } catch (e) { logErr(e, 'loop'); }
}
// התאמת ביצועים: מתחת ל-24 FPS ברציפות 3 שניות → איכות אחת למטה. פעם אחת לכל רמה, ונרשם ביומן הבריאות
function adapt(t) {
  if (qs.has('q') || health.fps >= 24 || core.quality === 'low') { lowSince = 0; return; }
  if (!lowSince) lowSince = t; else if (t - lowSince > 3000) { const to = core.quality === 'hd' ? 'medium' : 'low'; health.downgrades.push({ at: Date.now(), from: core.quality, to, fps: health.fps }); lowSince = 0; applyQuality(to, false); toast(`האיכות ירדה ל${QUALITY[to].name} בגלל קצב פריימים נמוך (${health.fps})`); }
}
function startLoop() { if (raf) return; core.loops++; raf = requestAnimationFrame(loop); }

// ---------- תצוגת 2D חלופית ----------
function start2D(reason) {
  core.mode = health.mode = '2d';
  document.body.classList.add('mode2d');
  const g = $('grid2d'); g.hidden = false; g.innerHTML = '';
  const note = document.createElement('p'); note.className = 'why2d'; note.textContent = `תצוגה דו-ממדית: ${reason}. אותם מסכים ואותם נתונים.`; g.append(note);
  for (const s of SCREENS) {
    const b = document.createElement('button'); b.className = 'tile'; b.dataset.screen = s.id; b.setAttribute('aria-label', SCREEN_META[s.id].title);
    const c = document.createElement('canvas'); c.width = 1024; c.height = 576; b.append(c); b.onclick = () => openPanel(s.id, S); g.append(b);
  }
  draw2D();
}
function draw2D() { document.querySelectorAll('#grid2d canvas').forEach(c => drawScreen(c.parentElement.dataset.screen, c.getContext('2d'), 1024, 576, S)); }
function contextLost() {
  cancelAnimationFrame(raf); raf = 0;
  try { R && R.screens.dispose(); } catch (e) { /* כבר לא זמין */ }
  R = null; $('gl').hidden = true; start2D('ההקשר הגרפי אבד. אפשר לטעון מחדש את הדף');
}

// ---------- עדכון מצב ----------
function refresh() { if (R) { R.screens.update(S); invalidate(); } if (core.mode === '2d') draw2D(); const fs = $('focus'); if (fs && fs.value !== S.focus) fs.value = S.focus; emit('state', S); }
const svc = core.svc = createService({ S, journal, refresh: () => refresh(), toast: m => toast(m) });
// כשעבודה ארוכה מסתיימת, הלשונית הפתוחה מתעדכנת פעם אחת
let wasBusy = false; on('state', () => { const b = svc.busy(); if (wasBusy && !b && founderOpen() && ['research', 'replay', 'agents', 'stats'].includes(core.founderTab)) setTimeout(refreshTab, 0); wasBusy = b; });
core.refresh = refresh;
core.setFocus = id => S.series[id] ? svc.report(id) : null;

async function loadData() {
  const t0 = performance.now();
  try {
    const { series, status } = await loadAll(browserFetchJson, '../');
    S.series = series; S.status = status; S.sourcesOk = `${status.filter(s => s.ok).length}/${status.length}`;
  } catch (e) { logErr(e, 'data'); S.sourcesOk = '0'; }
  try {
    const a = await browserFetchJson('../analyses.json');
    S.news = { updatedAt: a.updated ? Date.parse(a.updated) || null : null, events: Array.isArray(a.events) ? a.events : [], items: Array.isArray(a.news) ? a.news.filter(n => n && n.h) : [] };
  } catch (e) { S.news = null; logErr(e, 'news'); }
  try { S.journalCount = (await journal.list()).length; } catch (e) { logErr(e, 'journal'); }
  S.loadedAt = Date.now(); health.loadMs = Math.round(performance.now() - t0);
  try { await svc.loadEvaluation(); if (!S.series[S.focus]) S.focus = Object.keys(S.series)[0] || S.focus; await svc.report(S.focus); } catch (e) { logErr(e, 'report'); }
  refresh();
}

function ctx() { return { S, health, journal, core, svc, QUALITY, ENGINE_VERSION, RESEARCH_ENGINE, refresh, healthExtra: () => migrationBlock(journal), go: v => R && R.nav.go(v) }; }

// ---------- ממשק ----------
let toastT = 0;
function toast(msg) { const el = $('toast'); el.textContent = msg; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => el.hidden = true, 4200); }
core.toast = toast;
function wireUI() {
  document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { if (R) R.nav.go(b.dataset.view); });
  document.querySelectorAll('[data-q]').forEach(b => b.onclick = () => applyQuality(b.dataset.q));
  $('founderBtn').onclick = () => openFounder(ctx());
  const fsel = $('focus'); for (const a of ASSETS) fsel.append(new Option(a.name, a.id)); fsel.value = S.focus; fsel.onchange = () => svc.report(fsel.value);
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input,textarea,select')) return;
    if (e.key === 'Escape') { if (panelOpen()) closePanel(); else if (founderOpen()) closeFounder(); return; }
    if (panelOpen() || founderOpen()) return;
    if (e.code === 'KeyF') { if (R) R.nav.go('founder'); openFounder(ctx()); }
    const v = { Digit1: 'overview', Digit2: 'table', Digit3: 'founder', Digit4: 'patio' }[e.code]; if (v && R) R.nav.go(v);
  });
  $('viewsHelp').title = Object.values(VIEWS).map((v, i) => `${i + 1}: ${v.name}`).join(' · ') + ' · F: מחשב המייסד · גרירה: סיבוב · גלגלת/צביטה: זום';
}

// שחרור משאבים ביציאה מהדף: גאומטריות, חומרים, טקסטורות והרנדרר
function dispose() {
  cancelAnimationFrame(raf); raf = 0; if (!R) return;
  R.screens.dispose();
  R.scene.traverse(o => { o.geometry?.dispose(); const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) { for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose(); m.dispose(); } });
  R.scene.environment?.dispose(); R.renderer.dispose(); R = null;
}
addEventListener('pagehide', e => { if (!e.persisted) dispose(); });
core.dispose = dispose;
core.views = VIEWS;
core.view = () => R ? { moving: !!R.nav.state.anim, target: R.nav.state.target.toArray().map(v => +v.toFixed(2)) } : null;
core.gpu = () => R ? { ...R.renderer.info.memory, calls: R.renderer.info.render.calls, triangles: R.renderer.info.render.triangles, dpr: R.renderer.getPixelRatio() } : null;

// ---------- הפעלה ----------
core.quality = pickQuality();
wireUI();
if (!start3D()) start2D(health.webgl || 'WebGL לא זמין'); else startLoop();
document.querySelectorAll('[data-q]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.q === core.quality)));
loadData().finally(() => { core.ready = true; document.body.dataset.ready = '1'; });
