// המתחם: אתחול, לולאת המשחק, סריקה מתמשכת, שיחות בין סוכנים, סוכנים שהולכים בין חדרים, למידה ברקע,
// התראות, מצלמה קולנועית וצליל. מהירות: מציירים רק את החדר הנוכחי והשכנים, משאבים משותפים (מסכי מחשב,
// בועות דיבור, אורות), צללים שמתעדכנים במשורה, ורזולוציה שמתאימה את עצמה לקצב הפריימים.
import * as THREE from '../vendor/three.bundle.js';
import { buildWorld, ROOMS, roomAt, roomById, neighbors, route, center, SURF, EXITS } from './scene.js';
import { furnish } from './rooms.js';
import { Player } from './controls.js';
import { UI } from './ui.js';
import { animate, setPose, IDLE } from './people.js';
import { buildOpen, redrawOpen } from './openfloor.js';
import { buildCrowd } from './crowd.js';
import { buildOffice, OFFICE, inOffice } from './office.js';
import { bindWorld, flushLog, audit } from './insight.js';
import * as KB from './fkb.js';
import { researchStep, running as researchRunning, studies } from './research.js';
import * as INS from './insight.js';
import { bindSummon, convene as meet } from './meetings.js';
import { initCommand, openCommand, tick as cmdTick, isOpen as cmdOpen } from './command.js';
import { worldDiag, classicGate, learningChecks } from './diag.js';
import { torchList } from './mind.js';
import { AGENTS, agentById, viewOf, thought, nextEvent, hoursTo, PRICE_LENSES } from './agents.js';
import { ASSETS, market, loadAll, tickNext, onMarket, byId, morning } from './data.js';
import { Talk, onTalk, feed, setRoomNames } from './talk.js';
import { histStep, snapshot, evalPreds, lessons, trades, tradeStatus, H as HIST, verdictStats } from './learn.js';
import { evoStep, evoState } from './evo.js';
import { audio } from './audio.js';
import * as D from './draw.js';
import './panels.js';
import { decay, heat, status as roomStatus, state as CST, supervisorPlan, supervise, needCouncil, delegates, openCouncil, councilReport, closeCouncil, closeRound, round } from './council.js';
import { answer as chatAnswer } from './chat.js';
import { tour } from './tour.js';
import { initFX } from './fx.js';
import { hypotheses, needCounter, counterCheck, lastSignificant, noteChange } from './hypo.js';
import { pollBook, hasBook } from './live.js';
import { classic, openSignals } from './classic.js';
import { consensus } from './agents.js';
import { lsSet, offload, usage, onStorageWarn } from './store.js';

const errors = [];
addEventListener('error', e => errors.push(String(e.message || e)));
addEventListener('unhandledrejection', e => errors.push(String(e.reason && e.reason.message || e.reason)));

const S = { focus: localStorage.getItem('mdw.focus') || 'XAU', logs: {}, views: {}, rot: 0, replayInfo: null };
const isTouch = matchMedia('(pointer: coarse)').matches;
// HD+ בוטל לבקשת המשתמש: כבד מדי. מי ששמר אותו עובר ל-HD
let quality = localStorage.getItem('mdw.q') === 'low' ? 'low' : 'medium';
const PREF = k => localStorage.getItem(k) !== '0';

// ---------- רנדרר ----------
const canvas = document.getElementById('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
// יום קיץ: השמיים מגיעים מכיפת שמיים (openfloor.js), ערפל קל ורחוק בגוון האופק
const scene = new THREE.Scene(); scene.background = new THREE.Color('#cfe3f2'); scene.fog = new THREE.Fog('#dbe8f1', 120, 700);
const camera = new THREE.PerspectiveCamera(68, 1, 0.05, 1000);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.32;
scene.add(new THREE.HemisphereLight('#dceeff', '#b5afa1', 1.05));
const sun = new THREE.DirectionalLight('#fff2dc', 1.8); sun.castShadow = true; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4; scene.add(sun, sun.target);
// מאגר אורות קבוע: מזיזים אותם לחדר הנוכחי במקום להדליק ולכבות (בלי קימפול מחדש של שיידרים)
const lights = [0, 1, 2].map(i => { const l = new THREE.PointLight(i ? '#ffe6cc' : '#fff1de', i ? 6 : 14, i ? 12 : 16, 1.6); scene.add(l); return l; });

let composer = null, dyn = 1, prBase = 1;
function setupQuality() {
  // מסכים: בנייד רזולוציה נמוכה יותר ובלי מיפ-מאפים, כדי לא לעבור את תקרת הזיכרון של הדפדפן
  const sc = quality === 'high' ? (isTouch ? 0.9 : 1.15) : quality === 'medium' ? (isTouch ? 0.7 : 0.9) : (isTouch ? 0.45 : 0.6);
  const mips = quality === 'high' && !isTouch;
  if (sc !== SURF.scale || mips !== SURF.mips) {
    SURF.scale = sc; SURF.mips = mips;
    if (typeof W !== 'undefined' && W.surfaces) W.surfaces.forEach(s => { if (s.alive) { s.release(true); s.ensure(); s.dirty = true; if (s.alive) s.render(); } });
  }
  // Native sharp rendering, bounded by a physical-pixel budget. No bloom or extra HDR targets.
  prBase = Math.min(devicePixelRatio || 1, quality === 'high' ? 2.5 : quality === 'medium' ? 1.75 : 1); dyn = 1;
  sun.castShadow = quality !== 'low'; const ms = quality === 'high' ? Math.min(4096, renderer.capabilities.maxTextureSize, isTouch ? 2048 : 4096) : 1024;
  if (sun.shadow.mapSize.x !== ms) { sun.shadow.mapSize.set(ms, ms); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
  composer = null;
  resize(); renderer.shadowMap.needsUpdate = true;
  document.getElementById('qBtn').textContent = { high: 'איכות: HD+', medium: 'איכות: HD', low: 'איכות: חסכוני' }[quality];
}
function resize() {
  const w = innerWidth, h = innerHeight; const budget = isTouch ? 2200000 : 5500000; renderer.setPixelRatio(Math.min(prBase * dyn, Math.sqrt(budget / Math.max(1, w * h)))); renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 74 : 60; camera.updateProjectionMatrix();
  if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }
}
addEventListener('resize', resize);
// אובדן הקשר הגרפי: בטלפון או בטאבלט, כשנגמר זיכרון המעבד הגרפי, הכל הופך שחור. תופסים את זה ומשחזרים
let ctxLost = false;
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault(); ctxLost = true; errors.push('webgl context lost');
  const o = document.getElementById('lostMsg'); if (o) o.hidden = false;
  setTimeout(() => { if (ctxLost) location.reload(); }, 6000);
});
canvas.addEventListener('webglcontextrestored', () => {
  ctxLost = false; const o = document.getElementById('lostMsg'); if (o) o.hidden = true;
  renderer.shadowMap.needsUpdate = true; W.surfaces.forEach(s => s.dirty = true);
});

// ---------- עולם ----------
const W = buildWorld(scene);
furnish(scene, W, S);
buildOpen(scene, W, S);
W.crowd = buildCrowd(W.openGroup, W.open.spots, quality === 'low' ? 0.5 : isTouch ? 0.72 : 0.86);
// משרד המייסד: בפינה הדרום-מזרחית של הקומה הפתוחה
buildOffice(W.openGroup, W, S);
const player = new Player(camera, canvas, W);
scene.updateMatrixWorld(true);
setRoomNames(Object.fromEntries(ROOMS.map(r => [r.id, r.name])));

// תגי שם (נוצרים כשהחדר נראה לראשונה), ומאגר בועות דיבור משותף
const sprite = (w, h, sx, sy) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(sx, sy, 1); s.userData.c = c; return s; };
for (const r of W.agents) {
  const hp = new THREE.Vector3(); r.head.getWorldPosition(hp); r.headPos = hp.clone(); r.homeHead = hp.clone();
  r.state = { typing: true, talk: false, look: null, walk: 0 }; r.talkT = 0;
  S.logs[r.ag.id] = [];
  r.home = { pos: r.person.position.clone(), rot: r.person.rotation.y };
}
// שכבת המעבדה: מוח הולוגרפי, מסכי מרכז השולחן, HUD ליד כל רובוט, קווי חיבור ותאורה לפי עומס
const fx = initFX(W, scene);
function ensureTag(r) {
  if (r.tag) return; const tag = sprite(640, 120, 1.15, 0.215); D.nameTag(tag.userData.c.getContext('2d'), 640, 120, r.ag); tag.material.map.needsUpdate = true; tag.renderOrder = 5; scene.add(tag); r.tag = tag;
}
const BUB = Array.from({ length: 8 }, () => { const b = sprite(900, 300, 1.9, 0.633); b.visible = false; b.renderOrder = 6; scene.add(b); b.userData.owner = null; b.userData.t = 0; return b; });
function showBubble(r, text, secs = 6) {
  let b = BUB.find(x => x.userData.owner === r) || BUB.find(x => !x.visible) || BUB.reduce((a, x) => x.userData.t < a.userData.t ? x : a);
  if (b.userData.owner && b.userData.owner !== r) b.userData.owner.bubble = null;
  const c = b.userData.c; D.bubble(c.getContext('2d'), c.width, c.height, text.length > 120 ? text.slice(0, 118) + '…' : text, r.ag.color); b.material.map.needsUpdate = true;
  b.visible = true; b.material.opacity = 0; b.userData.owner = r; b.userData.t = secs; r.bubble = b;
}
const agRec = id => W.agents.find(r => r.ag.id === id);

// מאגר מסכי מחשב: רק לסוכנים בחדר הנוכחי יש מסך חי
const POOL = Array.from({ length: 16 }, () => { const c = document.createElement('canvas'); c.width = 800; c.height = 500; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return { canvas: c, ctx: c.getContext('2d'), tex, mat: new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), owner: null }; });
function assignScreens(roomId) {
  POOL.forEach(p => { if (p.owner && p.owner.room !== roomId) { p.owner.screen.mesh.material = IDLE; p.owner.screen.p = null; p.owner = null; } });
  W.agents.filter(r => r.room === roomId && !r.screen.p).forEach(r => { const p = POOL.find(x => !x.owner); if (!p) return; p.owner = r; r.screen.p = p; r.screen.mesh.material = p.mat; drawScreen(r); });
}
function drawScreen(r, v) {
  const p = r.screen.p; if (!p) return; v = v || (S.views[r.ag.id] && S.views[r.ag.id].asset === S.focus ? S.views[r.ag.id] : null);
  if (!v) { D.bg(p.ctx, 800, 500); D.txt(p.ctx, r.ag.name + ' · ' + r.ag.role, 400, 250, { align: 'center', size: 34, weight: 800, color: r.ag.color }); }
  else D.agentScreen(p.ctx, 800, 500, r.ag, v, S.logs[r.ag.id]);
  p.tex.needsUpdate = true;
}

// הולוגרמת נרות בלובי
function buildHolo() {
  const g = W.holo; while (g.children.length > 1) g.remove(g.children[1]);
  const s = market[S.focus]; if (!s || !s.k1h) return;
  const K = s.k1h.slice(-48), hi = Math.max(...K.map(k => k.h)), lo = Math.min(...K.map(k => k.l)), Y = p => 0.25 + (p - lo) / (hi - lo || 1) * 1.6;
  const up = new THREE.MeshBasicMaterial({ color: '#22d39a', transparent: true, opacity: 0.9, toneMapped: false }), dn = new THREE.MeshBasicMaterial({ color: '#ff4d6a', transparent: true, opacity: 0.9, toneMapped: false });
  const row = new THREE.Group(); g.add(row);
  K.forEach((k, i) => {
    const m = k.c >= k.o ? up : dn, x = -0.95 + i / 47 * 1.9;
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.028, Math.max(0.006, Math.abs(Y(k.c) - Y(k.o))), 0.028), m); b.position.set(x, (Y(k.c) + Y(k.o)) / 2, 0); row.add(b);
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.005, Y(k.h) - Y(k.l), 0.005), m); w.position.set(x, (Y(k.h) + Y(k.l)) / 2, 0); row.add(w);
  });
  const lbl = sprite(768, 96, 1.8, 0.225); D.txt(lbl.userData.c.getContext('2d'), `${byId(S.focus).name} · ${s.replay ? 'שחזור' : s.live ? 'לייב' : 'באיחור'} · שעה`, 384, 62, { size: 46, weight: 800, color: '#c9dceb', align: 'center' }); lbl.material.map.needsUpdate = true; lbl.position.y = 2.15; row.add(lbl);
}

// ---------- שיחות וסוכנים שהולכים ----------
let visible = new Set(['lobby', 'open']);
const talk = new Talk(() => S.focus, room => visible.has(room));
const walkers = [];
// נקודת עמידה ליד שולחן של חדר (לנציגי המועצה ולמפקח): על מעגל סביב השולחן
function tableSpot(room, k = Math.random()) { const tb = W.tables[room]; if (!tb) return null; const a = k * Math.PI * 2; return [tb.x + Math.cos(a) * 2.75, tb.z + Math.sin(a) * 2.75]; }
talk.onWalk = w => {
  const r = agRec(w.from), t = w.to ? agRec(w.to) : null; if (!r || (!t && !w.spot) || r.walking) { talk.busy.delete(w.from); return false; }
  const [sx, sz] = r.stand, tgt = w.spot || [t.stand[0] + (Math.random() - 0.5) * 0.6, t.stand[1] + (Math.random() - 0.5) * 0.6];
  const wp = r.group.localToWorld(r.home.pos.clone()); scene.attach(r.person); r.person.position.set(wp.x, 0, wp.z);
  // via: נקודות מעבר קבועות (דלת המשרד), כי המשרד לא חדר בגרף הדלתות
  const path = w.via ? [[sx, sz], ...route(sx, sz, w.via[0][0], w.via[0][1]), ...w.via.slice(1), tgt] : [[sx, sz], ...route(sx, sz, tgt[0], tgt[1])];
  setPose(r.person, 'stand'); r.walking = { w, phase: 'go', path, wait: 0, face: t || (w.kind === 'meeting' ? { headPos: new THREE.Vector3(OFFICE.table[0], 1.2, OFFICE.table[1]) } : { headPos: tablePos(w.toRoom) }) };
  walkers.push(r); r.state.typing = false;
  const dest = t ? () => t.headPos : (() => { const v = tablePos(w.toRoom); return () => v; })();
  fx.link(() => r.walking && r.walking.phase === 'go' ? r.headPos : null, dest, r.ag.color, 120, 'walk');
  return true;
};
const tablePos = room => { const tb = W.tables[room] || { x: 0, z: 0 }; return new THREE.Vector3(tb.x, 1.2, tb.z); };
// הגעה של נציג למועצה או של המפקח לחדר
talk.onArrive = w => {
  if (w.kind === 'council') { councilReport(talk, w.from); const S2 = CST.council; if (S2 && S2.came.length >= S2.ids.length) finishCouncil(); }
  else if (w.kind === 'supervise') supervise(talk, w.toRoom);
};
function finishCouncil() {
  if (!CST.council) return; closeCouncil(talk);
  walkers.filter(r => r.walking && r.walking.w.kind === 'council').forEach((r, i) => { r.walking.wait = Math.min(r.walking.wait, 8 + i * 1.5); });
}
// כינוס: נציגים פנויים הולכים לאולם. ידני (כפתור) או אוטומטי (מחלוקת / אירוע קרוב)
function convene(c) {
  if (CST.council || !c) return false;
  const ids = delegates(c.asset).filter(id => !talk.busy.has(id) && !(agRec(id) || {}).walking);
  openCouncil(talk, c, ids); CST.council.deadline = Date.now() + 70000;
  ids.forEach((id, i) => { talk.busy.add(id); const ok = talk.onWalk({ kind: 'council', from: id, asset: c.asset, fromRoom: agentById(id).room, toRoom: 'council', spot: tableSpot('council', (i + 0.5) / Math.max(5, ids.length) * 0.75 + 0.6) }); if (ok === false) talk.busy.delete(id); });
  if (!ids.length) finishCouncil();
  alertMsg('council', '🏛️ המועצה מתכנסת', `${byId(c.asset).name}: ${c.why}`, 'info');
  return true;
}
// המפקח: סבב של עד 3 חדרים עם הגיוון הנמוך ביותר, ואז חזרה לאולם
function supervisorTour() {
  const r = agRec('super'); if (!r || r.walking || talk.busy.has('super') || talk.paused) return false;
  const plan = supervisorPlan(3); if (!plan.length) return false;
  talk.busy.add('super');
  return talk.onWalk({ kind: 'supervise', from: 'super', fromRoom: 'council', toRoom: plan[0], chain: plan.slice(1), spot: tableSpot(plan[0]) });
}
function stepWalker(r, dt) {
  const k = r.walking, p = r.person.position;
  if (k.phase === 'talk') { k.wait -= dt; const d = k.face.headPos.clone().sub(p); r.person.rotation.y = Math.atan2(-d.x, -d.z); r.headPos.set(p.x, 1.6, p.z); if (k.wait <= 0) {
      const nx = k.w.chain && k.w.chain.shift(), sp = nx && tableSpot(nx);
      if (sp) { k.w.toRoom = nx; k.face = { headPos: tablePos(nx) }; k.phase = 'go'; k.path = route(p.x, p.z, sp[0], sp[1]); return; }
      k.phase = 'back'; if (k.w.via) { const v = k.w.via.slice().reverse(); k.path = [...v, ...route(v[v.length - 1][0], v[v.length - 1][1], r.stand[0], r.stand[1])]; } else k.path = route(p.x, p.z, r.stand[0], r.stand[1]); k.path.push([r.home.wx, r.home.wz]); } return; }
  const tg = k.path[0];
  if (!tg) {
    if (k.phase === 'go') { k.phase = 'talk'; k.wait = k.w.kind === 'council' ? 75 : k.w.kind === 'meeting' ? 45 : k.w.kind === 'supervise' ? 9 : 16; r.state.walk = 0; talk.arrive(k.w); return; }
    // חזרה לכיסא
    r.group.attach(r.person); r.person.position.copy(r.home.pos); r.person.rotation.set(0, r.home.rot, 0); setPose(r.person, 'sit'); r.state.walk = 0; r.state.typing = true;
    r.headPos.copy(r.homeHead); r.walking = null; walkers.splice(walkers.indexOf(r), 1); talk.back(k.w); if (k.w.kind === 'council' || k.w.kind === 'supervise' || k.w.kind === 'meeting') talk.busy.delete(k.w.from); return;
  }
  const dx = tg[0] - p.x, dz = tg[1] - p.z, d = Math.hypot(dx, dz), sp = 1.35;
  if (d < 0.08) { k.path.shift(); return; }
  p.x += dx / d * Math.min(d, sp * dt); p.z += dz / d * Math.min(d, sp * dt);
  const ty = Math.atan2(-dx, -dz); let dy = ty - r.person.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); r.person.rotation.y += dy * Math.min(1, dt * 8);
  r.state.walk = 1; r.headPos.set(p.x, 1.6, p.z);
}
for (const r of W.agents) { const wp = r.group.localToWorld(r.home.pos.clone()); r.home.wx = wp.x; r.home.wz = wp.z; }

// שיחה חדשה: בועה, מבט, קול, והזנה חיה
const lfeed = document.getElementById('lfeed'), feedN = document.getElementById('feedN');
let feedSeen = 0;
onTalk(m => {
  const r = agRec(m.who); feedN.textContent = feed.length - feedSeen > 99 ? '99+' : Math.max(0, feed.length - feedSeen);
  if (r && visible.has(m.room)) {
    showBubble(r, (m.reinf ? '＋ ' : '') + m.text, Math.min(8, 2.5 + m.text.length / 30)); r.state.talk = true; r.talkT = Math.min(7, 2 + m.text.length / 35);
    const to = m.to && agRec(m.to);
    if (to && visible.has(to.room)) fx.link(() => r.headPos, () => to.headPos, m.kind === 'torch' ? '#c06bff' : r.ag.color, m.kind === 'torch' ? 6 : 3.5, m.kind === 'torch' ? 'torch' : 'talk');
    if (to) { r.state.look = to.headPos; if (!to.walking) to.state.look = r.headPos; setTimeout(() => { if (to.state.look === r.headPos) to.state.look = null; if (r.state.look === to.headPos) r.state.look = null; }, 6000); }
    const pr = player.room(); if (pr && pr.id === m.room) { audio.speak(m.text, r.ag.g); }
  }
  if (PREF('mdw.feed')) {
    const ag = m.who === 'you' ? { name: 'אתה', color: '#ffffff' } : agentById(m.who); if (!ag) return;
    const el = document.createElement('div'); el.className = 'm' + (m.kind === 'lesson' ? ' lesson' : '') + (m.reinf ? ' reinf' : ''); el.style.setProperty('--c', ag.color);
    el.innerHTML = `<b>${ag.name}</b><small>${(roomById(m.room) || {}).name || ''}${m.reinf ? ' · ＋ חיזוק' : ''}${m.dq != null && m.dq < 85 ? ' · נתונים ' + m.dq : ''}</small><br>${m.text.replace(/[<>&]/g, '')}`; el.onclick = () => ui.feed();
    lfeed.prepend(el); while (lfeed.children.length > 5) lfeed.lastChild.remove();
  }
  if (m.kind === 'lesson' && m.lesson && seen.init) alertMsg('memory', '🧠 לקח חדש מחכה לאישור', m.text, 'good');
});

// ---------- התראות: נורות מעל הדלתות, צליל, הודעה קופצת ----------
const alerts = {}; const toasts = document.getElementById('toasts');
function alertMsg(room, title, text, kind = 'info') {
  alerts[room] = { kind, t: Date.now() };
  if (!PREF('mdw.alerts')) return;
  const r = roomById(room), el = document.createElement('div'); el.className = 'toast'; el.style.setProperty('--c', kind === 'warn' ? '#c06bff' : kind === 'good' ? '#22d39a' : r.color);
  el.innerHTML = `<b>${title}</b>${String(text).replace(/[<>&]/g, '').slice(0, 160)}`; el.onclick = () => { el.remove(); ui.close(); player.gotoRoom(room); };
  toasts.prepend(el); while (toasts.children.length > 3) toasts.lastChild.remove(); setTimeout(() => el.remove(), 9000);
  audio.beep(kind);
  if (document.hidden && 'Notification' in window && Notification.permission === 'granted' && localStorage.getItem('mdw.notify') === '1') { try { new Notification(title, { body: String(text).slice(0, 120), icon: '../icon-192.png' }); } catch (e) { /* לא נתמך */ } }
}
const seen = { proven: {}, evt: null, warn: {}, evald: 0 };
function checkAlerts() {
  // אירוע מאקרו בעוד פחות משעתיים
  const e = nextEvent(); if (e && hoursTo(e) < 2 && hoursTo(e) > 0 && seen.evt !== e.t) { seen.evt = e.t; alertMsg('news', '📅 אירוע בעוד פחות משעתיים', e.e, 'warn'); }
  // עסקה פתוחה: אזהרות
  for (const t of trades().open) { const st = tradeStatus(t, e), key = t.id + '|' + st.warn.join('|') + '|' + st.rules.join('|'); if ((st.warn.length || st.rules.length) && seen.warn[t.id] !== key) { seen.warn[t.id] = key; alertMsg('protect', `🛡️ ${byId(t.asset).name}: ${st.r != null ? (st.r >= 0 ? '+' : '') + st.r.toFixed(2) + 'R' : ''}`, [...st.warn, ...st.rules][0], st.warn.length ? 'warn' : 'good'); } }
  // גרסה מוכחת חדשה במעבדת האבולוציה
  let evoN = 0; for (const a of ASSETS) { const h = evoState(a.id).hall[0]; if (h && seen.proven[a.id] !== h.desc) { seen.proven[a.id] = h.desc; if (seen.init && !evoN++) alertMsg('evo', `🧬 ${a.name}: גרסה שהחזיקה מחוץ למדגם`, h.desc, 'good'); else if (seen.init) alerts.evo = { kind: 'good', t: Date.now() }; } }
  // תחזיות שנבדקו
  const vs = verdictStats(); if (vs.n > seen.evald) { if (seen.init) alertMsg('perf', '🎯 פסקי ועדה נבדקו', `${vs.h}/${vs.n} צדקו`, 'info'); seen.evald = vs.n; }
  seen.init = true;
}
function lampUpdate(t) {
  const cand = lessons('candidate').length;
  if (cand) alerts.memory = alerts.memory || { kind: 'good', t: Date.now() };
  for (const d of (W.doorLamps || [])) {
    const a = alerts[d.there]; const on = a && Date.now() - a.t < 10 * 6e4 || (d.there === 'memory' && cand);
    d.mesh.material.color.set(on ? (a && a.kind === 'warn' ? '#d06a52' : a && a.kind === 'good' ? '#56c28f' : '#3aa0ff') : '#2a1414');
    if (on) d.mesh.material.color.multiplyScalar(0.6 + 0.4 * Math.abs(Math.sin(t * 3)));
  }
}

// ---------- ממשק ----------
let debate = null;
const ui = new UI(S, {
  sit: (keep) => { player.sitAt(W.userSeat); if (!keep) ui.close(); player.anim = { yaw: 0, pitch: -0.16 }; },
  setFocus: id => setFocus(id),
  notesChanged: () => { W.byKind.cork.dirty = true; W.byKind.cork.render(); },
  onDebate: d => {
    debate = d; const room = (agentById(d.ids[0]) || {}).room || 'trade';
    if (player.room() && player.room().id === 'trade' && room === 'trade' && !player.seated) player.sitAt(W.userSeat);
    talk.rooms[room] && (talk.rooms[room].hold = 999);
    d.on(m => {
      if (m.kind === 'end') { W.agents.forEach(r => { if (d.ids.includes(r.ag.id)) r.state.look = null; }); if (talk.rooms[room]) talk.rooms[room].hold = 0; return; }
      const sp = agRec(m.who);
      if (sp && m.text) {
        showBubble(sp, m.text, 7); sp.state.talk = true; sp.talkT = Math.min(7, 2 + m.text.length / 35);
        W.agents.forEach(r => { if (r !== sp && d.ids.includes(r.ag.id) && !r.walking) r.state.look = sp.headPos; });
        const tb = W.tables[sp.room]; sp.state.look = m.to && agRec(m.to) ? agRec(m.to).headPos : tb ? new THREE.Vector3(tb.x, 1.2, tb.z) : null;
        const pr = player.room(); if (pr && pr.id === sp.room) audio.speak(m.text, sp.ag.g);
      }
    });
  },
  goto: id => { ui.close(); player.gotoRoom(id); },
  walk: from => talk.maybeWalk(from),
  talk, W, audio, toggleCine: () => toggleCine(), specsChanged: () => Object.keys(W.byKind || {}).filter(k => /spec$|Spec$/i.test(k)).forEach(k => W.byKind[k].dirty = true), feedSeen: () => { feedSeen = feed.length; feedN.textContent = '0'; },
  gotoAgent: id => gotoAgent(id),
  inject: (room, text, asset, o) => { const rs = talk.inject(room, text, asset, o); if (talk.paused) setPaused(false); return rs; },
  investigate: n => { const r = talk.investigate(n, S.focus); CST.invest[r.room] = Date.now() + 90000; if (talk.paused) setPaused(false); return r; },
  curRoom: () => (player.room() || {}).id,
  tour: () => tour(),
  telemetry: () => telemetry(),
  learned: () => W.byKind.cork && (W.byKind.cork.dirty = true),
  onReplay: info => { S.replayInfo = info; W.surfaces.forEach(s => s.dirty = true); buildHolo(); },
});

function setFocus(id) {
  S.focus = id; lsSet('mdw.focus', id);
  document.querySelectorAll('#assets button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
  W.surfaces.forEach(s => s.dirty = true); buildHolo();
  W.agents.forEach(r => { if (r.screen.p) drawScreen(r); });
}

// קפיצה עד סוכן: המצלמה עוברת לנקודה מול הסוכן ומסתכלת עליו, והכרטיס שלו נפתח
function gotoAgent(id) {
  const r = agRec(id); if (!r) return;
  if (cine) toggleCine(); ui.close();
  let x, z, hp = r.headPos;
  if (r.walking) { x = r.person.position.x + 1.4; z = r.person.position.z; }
  else { const s = r.seat, tb = W.tables[r.room] || { x: s.x, z: s.z }; const dx = s.x - tb.x, dz = s.z - tb.z, d = Math.hypot(dx, dz) || 1; x = s.x + dx / d * 1.35; z = s.z + dz / d * 1.35; }
  const rr = roomAt(x, z); if (!rr || rr.id !== (roomAt(r.seat.x, r.seat.z) || {}).id) { x = r.stand[0]; z = r.stand[1]; }
  player.path = []; player.seated = false; player.pos.set(x, 1.65, z); player.lookAt(hp.x, hp.y - 0.25, hp.z);
  ripple({ x: hp.x, z: hp.z }); const rm = roomAt(x, z); if (rm && rm !== curRoom) setRoom(rm);
  setTimeout(() => ui.card(id), 250);
}
// השהיה: השיחות נעצרות (הסריקה והלמידה ממשיכות)
const pauseBtn = document.getElementById('pauseBtn');
function setPaused(p) { talk.setPaused(p); CST.paused = p; pauseBtn.textContent = p ? '▶' : '⏸'; pauseBtn.classList.toggle('on', p); pauseBtn.title = p ? 'המשך את השיחות' : 'עצור את השיחות'; }
pauseBtn.onclick = () => setPaused(!talk.paused);
document.getElementById('injBtn').onclick = () => ui.inject();
document.getElementById('chatBtn').onclick = () => ui.chat();
document.getElementById('councilBtn').onclick = () => { if (CST.council) { ui.close(); player.gotoRoom('council'); return; } if (!market[S.focus] || !market[S.focus].rep1h) return ui.toast('אין נתונים על הנכס הזה'); convene({ asset: S.focus, why: 'כינוס לבקשתך' }); ui.close(); player.gotoRoom('council'); };
document.getElementById('reportBtn').onclick = () => ui.report();
document.getElementById('sumBtn').onclick = () => ui.summary();
document.getElementById('consBtn').onclick = () => ui.consensus();
document.getElementById('corkBtn').onclick = () => ui.cork();
document.getElementById('searchBtn').onclick = () => ui.search();
document.getElementById('teleBtn').onclick = () => ui.telemetry();

// ---------- ניווט מהיר: חדרים, נכסים, החדר הכי חם והשינוי האחרון ----------
const qnav = document.getElementById('qnav');
function buildQnav() {
  const hot = ROOMS.filter(r => W.tables[r.id]).sort((a, b) => heat(b.id) - heat(a.id))[0], lc = lastSignificant();
  qnav.innerHTML = `<div class="qrow"><button class="qb hot" data-room="${hot.id}">🔥 ${hot.name}</button>${lc ? `<button class="qb chg" data-room="${lc.room}" data-asset="${lc.asset || ''}">⚡ השינוי האחרון</button>` : ''}<button class="qb" data-room="council">🏛️ המועצה</button><button class="qb" data-x="close">✕</button></div>
    <div class="qrow">${ROOMS.map(r => `<button class="qb" style="--c:${r.color}" data-room="${r.id}">${roomStatus(r.id).icon} ${r.name}</button>`).join('')}</div>
    <div class="qrow">${ASSETS.map((a, i) => `<button class="qb${a.id === S.focus ? ' on' : ''}" style="--c:${a.color}" data-asset="${a.id}"><kbd>${i + 1}</kbd>${a.name}</button>`).join('')}</div>`;
}
function toggleQnav(on = qnav.hidden) { qnav.hidden = !on; if (on) buildQnav(); document.getElementById('navBtn').classList.toggle('on', on); }
document.getElementById('navBtn').onclick = () => toggleQnav();
qnav.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x) return toggleQnav(false); if (b.dataset.asset) setFocus(b.dataset.asset); if (b.dataset.room) { ui.close(); if (cine) toggleCine(); player.gotoRoom(b.dataset.room); } buildQnav(); };
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input,textarea,select')) return;
  if (/^[1-9]$/.test(e.key) && ASSETS[+e.key - 1]) { setFocus(ASSETS[+e.key - 1].id); if (!qnav.hidden) buildQnav(); }
  if (e.key === '[' || e.key === ']') { const L = ROOMS, i = L.findIndex(r => r === curRoom), n = L[(i + (e.key === ']' ? 1 : L.length - 1)) % L.length]; ui.close(); player.gotoRoom(n.id); }
  if (e.key === 'g' || e.key === 'G' || e.key === 'ע') toggleQnav();
});
// השינוי המשמעותי האחרון: שבב למעלה + הדגשת החדר בסרגל החדרים
const chgEl = document.getElementById('lastChg'); let chgShown = null;
function showChange() {
  const c = lastSignificant(); if (!c) return;
  const m = Math.round((Date.now() - c.t) / 6e4); chgEl.hidden = false; chgEl.innerHTML = `<b>⚡ שינוי אחרון</b> ${c.text.replace(/[<>&]/g, '')} <small>${m < 1 ? 'עכשיו' : `לפני ${m} דק'`}</small>`;
  chgEl.onclick = () => { if (c.asset) setFocus(c.asset); ui.close(); player.gotoRoom(c.room); };
  roomsEl.querySelectorAll('button').forEach(b => b.classList.toggle('chg', b.dataset.id === c.room && Date.now() - c.t < 3 * 6e4));
  if (chgShown !== c) { chgShown = c; chgEl.classList.remove('flash'); void chgEl.offsetWidth; chgEl.classList.add('flash'); }
}
// מזהים שינוי משמעותי: התהפכות עמדה רוחבית, תנועה חדה, איתות חדש בקלאסית
const prevCons = {}, prevPx = {}; let prevSig = null;
function detectChanges() {
  for (const a of ASSETS) { const s = market[a.id]; if (!s || !s.rep1h) continue;
    const c = consensus(a.id), lead = c && c.n ? (c.share >= 0.55 ? c.lead : 'split') : null;
    if (prevCons[a.id] && lead && prevCons[a.id] !== lead) noteChange('council', `${a.name}: העמדה הרוחבית עברה ל${c.label}`, a.id, 'cons');
    prevCons[a.id] = lead;
    if (prevPx[a.id] && s.rep1h.atr && Math.abs(s.price - prevPx[a.id].p) > s.rep1h.atr) { noteChange('trade', `${a.name} זז ${((s.price - prevPx[a.id].p) / s.rep1h.atr).toFixed(1)} ATR מאז הבדיקה הקודמת`, a.id, 'move'); prevPx[a.id] = { p: s.price }; }
    else if (!prevPx[a.id]) prevPx[a.id] = { p: s.price };
  }
  const C = classic(true), n = C.ok ? openSignals().length : 0;
  if (prevSig != null && n > prevSig) { const s0 = openSignals()[0]; noteChange('signals', `איתות חדש במערכת הקלאסית${s0 && s0.asset ? ': ' + byId(s0.asset).name + ' ' + (s0.d > 0 ? 'לונג' : 'שורט') : ''}`, s0 && s0.asset, 'classic'); }
  prevSig = n;
}
// טלמטריה: נתונים לחלון 📡
function telemetry() {
  const rn = id => (roomById(id) || {}).name || id;
  const u = usage();
  return { fps: Math.round(fps.v), quality: { high: 'HD+', medium: 'HD', low: 'חסכוני' }[quality], dyn, paused: talk.paused, mem: Math.round(SURF.alive / 1048576), scale: SURF.scale, store: { world: Math.round(u.world / 1024), classic: Math.round(u.classic / 1024), total: Math.round(u.total / 1024) }, lost: ctxLost,
    walkers: walkers.map(r => { const w = r.walking.w; return `${r.ag.name}: ${r.walking.phase === 'back' ? 'חוזר ל' + rn(r.room) : r.walking.phase === 'talk' ? 'מדבר ב' + rn(w.toRoom) : 'בדרך מ' + rn(w.fromRoom || r.room) + ' ל' + rn(w.toRoom)}${w.kind === 'council' ? ', נציג למועצה' : w.kind === 'supervise' ? ', סבב מפקח' : ''}`; }) };
}
// מה מוצג במרכז השולחן של חדר
function tableInfo(id) {
  const st = roomStatus(id), rn = x => (roomById(x) || {}).name || x;
  const msgs = []; for (let i = feed.length - 1; i >= 0 && msgs.length < 3; i--) { const m = feed[i]; if (m.room !== id) continue; const ag = m.who === 'you' ? { name: 'אתה', color: '#ffffff' } : agentById(m.who); if (ag) msgs.push({ name: ag.name, color: ag.color, text: m.text }); }
  const moves = walkers.filter(r => r.walking && (r.room === id || r.walking.w.toRoom === id)).map(r => r.room === id ? `${r.ag.name} ${r.walking.phase === 'back' ? 'חוזר' : 'יצא ל' + rn(r.walking.w.toRoom)}` : `${r.ag.name} ${r.walking.phase === 'talk' ? 'כאן מ' + rn(r.room) : 'בדרך לכאן מ' + rn(r.room)}`);
  let hyps = hypotheses(id).slice(0, 2).map(x => ({ ...x, name: byId(x.asset).name }));
  if (id === 'signals') { const O = openSignals().slice(0, 1); if (O[0] && O[0].asset) msgs.unshift({ name: 'מהקלאסית', color: '#2ee6d6', text: `איתות פתוח: ${byId(O[0].asset).name} ${O[0].d > 0 ? 'לונג' : 'שורט'} ${O[0].tf}, כניסה ${O[0].e}, סטופ ${O[0].sl}` }); }
  return { icon: st.icon, status: st.label, heat: heat(id), hyps, msgs, moves };
}

// HUD
const assetsEl = document.getElementById('assets');
assetsEl.innerHTML = ASSETS.map(a => `<button data-id="${a.id}" style="--c:${a.color}"><b>${a.name}</b><span class="px">…</span></button>`).join('');
assetsEl.onclick = e => { const b = e.target.closest('button'); if (b) setFocus(b.dataset.id); };
const roomsEl = document.getElementById('rooms');
roomsEl.innerHTML = ROOMS.map(r => `<button data-id="${r.id}" style="--c:${r.color}">${r.name}<span class="st"></span></button>`).join('');
function roomsStatus() { roomsEl.querySelectorAll('button').forEach(b => { const st = roomStatus(b.dataset.id); b.querySelector('.st').textContent = st.icon; b.title = st.label; b.classList.toggle('hot', heat(b.dataset.id) > 0.55); }); }
roomsEl.onclick = e => { const b = e.target.closest('button'); if (b) { ui.close(); if (cine) toggleCine(); player.gotoRoom(b.dataset.id); } };
document.getElementById('qBtn').onclick = () => { quality = quality === 'medium' ? 'low' : 'medium'; lsSet('mdw.q', quality); setupQuality(); };
document.getElementById('helpBtn').onclick = () => ui.help();
document.getElementById('talkBtn').onclick = () => { const r = player.room(); if (r && r.id !== 'lobby' && W.tables[r.id]) ui.table(r.id); else { ui.close(); player.gotoRoom('trade'); setTimeout(() => ui.table('trade'), 400); } };
document.getElementById('feedBtn').onclick = () => ui.feed();
document.getElementById('specBtn').onclick = () => ui.specs();
assetsEl.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { assetsEl.scrollBy({ left: -e.deltaY }); e.preventDefault(); } }, { passive: false });
document.getElementById('mapBtn').onclick = () => ui.map();
document.getElementById('setBtn').onclick = () => ui.settings();
document.getElementById('cineBtn').onclick = () => toggleCine();
const unlock = () => { if (audio.on) audio.init(); if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume(); removeEventListener('pointerdown', unlock); };
addEventListener('pointerdown', unlock);
function hudPrices() {
  ASSETS.forEach(a => { const s = market[a.id], el = assetsEl.querySelector(`[data-id="${a.id}"] .px`); if (el) { el.textContent = s && s.price ? (s.replay ? '⏪ ' : D.age(s).startsWith('לייב') ? '● ' : '○ ') + fmtP(s.price) : (s && s.src === 'אין מקור' ? 'אין מקור' : '…'); el.className = 'px ' + (s && s.chg >= 0 ? 'up' : 'dn'); } });
}
const fmtP = p => p >= 1000 ? Math.round(p).toLocaleString('en-US') : p >= 10 ? p.toFixed(2) : p.toFixed(4);
if (!PREF('mdw.feed')) lfeed.classList.add('off');

// מפה קטנה
const mini = document.getElementById('mini'), mctx = mini.getContext('2d');
const XS = ROOMS.flatMap(r => [r.x1, r.x2]), ZS = ROOMS.flatMap(r => [r.z1, r.z2]), MX0 = Math.min(...XS), MX1 = Math.max(...XS), MZ0 = Math.min(...ZS), MZ1 = Math.max(...ZS);
const msc = Math.min(220 / (MX1 - MX0), 220 / (MZ1 - MZ0)), mox = (240 - (MX1 - MX0) * msc) / 2, moz = (240 - (MZ1 - MZ0) * msc) / 2;
const toM = (x, z) => [mox + (MX1 - x) * msc, moz + (z - MZ0) * msc];
function drawMini() {
  const c = mctx; c.clearRect(0, 0, 240, 240); const pr = player.room();
  for (const r of ROOMS) { const [x1, y1] = toM(r.x2, r.z1), [x2, y2] = toM(r.x1, r.z2); c.fillStyle = r.color + (pr && pr.id === r.id ? '55' : '22'); c.fillRect(x1 + 1, y1 + 1, x2 - x1 - 2, y2 - y1 - 2); c.strokeStyle = r.color + '99'; c.strokeRect(x1 + 1, y1 + 1, x2 - x1 - 2, y2 - y1 - 2); const a = alerts[r.id]; if (a && Date.now() - a.t < 6e5) { c.fillStyle = a.kind === 'warn' ? '#d06a52' : '#56c28f'; c.beginPath(); c.arc(x2 - 6, y1 + 6, 3.5, 0, 7); c.fill(); } }
  // מפת חום: שכבה חמה לפי אנרגיית הדיון, וסמל מצב
  for (const r of ROOMS) { const h = heat(r.id), [x1, y1] = toM(r.x2, r.z1), [x2, y2] = toM(r.x1, r.z2); if (h > 0.04) { c.fillStyle = `rgba(255,${Math.round(190 - 150 * h)},60,${(0.12 + h * 0.5).toFixed(2)})`; c.fillRect(x1 + 2, y1 + 2, x2 - x1 - 4, y2 - y1 - 4); } c.font = '11px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(roomStatus(r.id).icon, (x1 + x2) / 2, (y1 + y2) / 2); }
  // רק מיקום חי, בלי שובל: סוכנים בדרך, והמפקח בטבעת סגולה
  for (const r of walkers) { const [x, y] = toM(r.person.position.x, r.person.position.z); c.fillStyle = r.ag.color; c.beginPath(); c.arc(x, y, 3.2, 0, 7); c.fill(); if (r.ag.id === 'super') { c.strokeStyle = '#9d7bff'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 6, 0, 7); c.stroke(); } }
  const [px, py] = toM(player.pos.x, player.pos.z); c.save(); c.translate(px, py); c.rotate(player.yaw); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, -7); c.lineTo(5, 5); c.lineTo(-5, 5); c.closePath(); c.fill(); c.restore();
}
// לחיצה על המפה פותחת חיפוש (סוכן, חדר, נכס, לוח). בחירה בסוכן לוקחת את המצלמה עד אליו
mini.onclick = () => ui.search();

// ---------- לחיצות ----------
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(x, y) {
  ndc.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(ndc, camera); ray.far = 40;
  const hits = ray.intersectObjects(W.clickables.filter(o => visibleObj(o)), false);
  for (const h of hits) { if (h.object.userData.action || h.object.userData.floor) return h; }
  return null;
}
function visibleObj(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }
function label(a) {
  if (!a) return '';
  if (a.type === 'agent') { const g = agentById(a.id); return `המחשב של ${g.name} · ${g.role}`; }
  if (a.type === 'surface') return (W.byKind[a.id] || {}).title || 'מסך';
  return { table: 'שולחן הדיונים: לחץ לפתיחת דיון', cork: 'לוח מודעות: הערות לסוכנים', seat: 'שב כאן', poster: a.title, goto: 'לך ל' + ((roomById(a.room) || {}).name || ''), feed: 'שיחות חיות', map: 'מפת המתחם', evo: 'מעבדת האבולוציה', memory: 'חדר הזיכרון: לקחים', trade: 'עסקה חיה במעקב', perf: 'ביצועים ודיוק', publish: 'ניתוח לפרסום', replay: 'מצב שחזור', fold: 'מרכז השולחן: לחץ כדי לקפל או לפתוח', classicSignals: 'איתותים מהמערכת הקלאסית, קריאה בלבד' }[a.type] || '';
}
player.onTap = (x, y) => {
  if (cine) { toggleCine(); return; }
  const h = pick(x, y); if (!h) return;
  const a = h.object.userData.action;
  if (!a && h.object.userData.floor) { if (h.distance < 30) { ui.close(); player.routeTo(h.point.x, h.point.z); ripple(h.point); } return; }
  if (a.type === 'agent') { const r = agRec(a.id); if (r) player.lookAt(r.headPos.x, r.headPos.y - 0.3, r.headPos.z); ui.card(a.id, x, y); }
  else if (a.type === 'surface') { const sf = W.byKind[a.id]; if (sf) ui.surface(sf); }
  else if (a.type === 'table') ui.table(a.room || 'trade');
  else if (a.type === 'cork') ui.cork();
  else if (a.type === 'goto') { ui.close(); player.gotoRoom(a.room); }
  else if (a.type === 'seat') { player.sitAt(a.seat); player.lookAt(W.table.x, 1.0, W.table.z); }
  else if (a.type === 'poster') ui.poster(a);
  else if (a.type === 'command') openCommand();
  else if (a.type === 'fold') { const f = fx.toggleFold(a.room); ui.toast(f ? 'מסכי מרכז השולחן מקופלים. לחיצה נוספת פותחת' : 'מסכי מרכז השולחן פתוחים'); }
  else if (ui[a.type]) ui[a.type](a);
};
const tip = document.getElementById('tip');
canvas.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse') return;
  const h = pick(e.clientX, e.clientY), a = h && h.object.userData.action, t = label(a);
  canvas.style.cursor = a ? 'pointer' : 'grab'; tip.hidden = !t; if (t) { tip.textContent = t; tip.style.left = e.clientX + 'px'; tip.style.top = e.clientY + 'px'; }
});
const rip = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.24, 40), new THREE.MeshBasicMaterial({ color: '#3aa0ff', transparent: true, opacity: 0, toneMapped: false, depthWrite: false })); rip.rotation.x = -Math.PI / 2; scene.add(rip);
function ripple(p) { rip.position.set(p.x, 0.02, p.z); rip.material.opacity = 0.9; rip.scale.setScalar(1); }

// ---------- מצלמה קולנועית: עוקבת אחרי מי שמדבר עכשיו ----------
let cine = false, cineT = 0, cineTarget = null, cineAng = 0;
function toggleCine() { cine = !cine; document.body.classList.toggle('cine', cine); cineT = 0; cineTarget = null; if (!cine) { player.update(0); } }
onTalk(m => { if (cine) { const r = agRec(m.who); if (r && (!cineTarget || cineT > 7)) { cineTarget = r; cineT = 0; cineAng = Math.random() * Math.PI * 2; } } });
const camLook = new THREE.Vector3();
function cineUpdate(dt) {
  cineT += dt;
  if (!cineTarget) { const last = feed[feed.length - 1]; cineTarget = last ? agRec(last.who) : W.agents[0]; }
  const h = cineTarget.headPos, room = roomById(cineTarget.room), [cx, cz] = center(room);
  cineAng += dt * 0.08; const dir = Math.atan2(h.x - cx, h.z - cz) + Math.sin(cineAng) * 0.6, dist = 2.2 + Math.sin(cineAng * 0.7) * 0.4;
  let tx = h.x + Math.sin(dir) * dist, tz = h.z + Math.cos(dir) * dist; tx = Math.max(room.x1 + 0.5, Math.min(room.x2 - 0.5, tx)); tz = Math.max(room.z1 + 0.5, Math.min(room.z2 - 0.5, tz));
  camera.position.lerp(new THREE.Vector3(tx, 1.75, tz), Math.min(1, dt * 1.2)); camLook.lerp(h, Math.min(1, dt * 2.5)); camera.lookAt(camLook);
}

// ---------- סריקה מתמשכת של הסוכנים (קודם החדר הנוכחי) ----------
let scanI = 0; const cursor = {};
function scanStep() {
  const pr = player.room(), here = W.agents.filter(r => r.room === (pr && pr.id)), pool = here.length && scanI % 3 ? here : W.agents;
  const r = pool[scanI++ % pool.length], id = r.ag.id; cursor[id] = (cursor[id] || 0) + 1;
  const n = cursor[id], asset = r.ag.lens === 'scanner' || r.ag.lens === 'quant' ? ASSETS[n % ASSETS.length].id : (n % 3 === 0 ? ASSETS[(n / 3 | 0) % ASSETS.length].id : S.focus);
  if (!market[asset] || !market[asset].rep1h) return;
  try {
    const th = thought(id, asset); S.logs[id].push(th); if (S.logs[id].length > 40) S.logs[id].shift();
    const others = r.ag.lens === 'devil' ? W.agents.filter(x => x.room === r.room && x !== r).map(x => S.views[x.ag.id] && S.views[x.ag.id].asset === asset ? S.views[x.ag.id] : viewOf(x.ag.id, asset)) : undefined;
    const v = viewOf(id, asset, others); if (asset === S.focus) S.views[id] = v;
    if (r.screen.p) { drawScreen(r, v); if (visible.has(r.room) && pr && pr.id === r.room) audio.type(0.6); }
  } catch (e) { errors.push('scan ' + id + ': ' + e.message); }
}

// ---------- נראות: החדר הנוכחי והשכנים בלבד ----------
let curRoom = null, releaseT = {}, loI = 0;
// זיכרון מסכים: מסכים בחדרים רחוקים משתחררים, ואם עוברים את התקציב משחררים קודם את הרחוקים ביותר
const REL_AFTER = isTouch ? 8 : 20, BUDGET = (isTouch ? 110 : 260) * 1048576;
function releaseStep() {
  W.surfaces.forEach(s => { if (!visible.has(s.room) && s.alive) { releaseT[s.id] = (releaseT[s.id] || 0) + 4; if (releaseT[s.id] > REL_AFTER) s.release(); } });
  if (SURF.alive > BUDGET) {
    const far = W.surfaces.filter(s => s.alive && !s.keep).map(s => [s, s.group.getWorldPosition(_v).distanceTo(camera.position) + (visible.has(s.room) ? 0 : 100)]).sort((a, b) => b[1] - a[1]);
    for (const [s] of far) { if (SURF.alive <= BUDGET * 0.85) break; s.release(); }
  }
  // מסך קרוב שהשתחרר בגלל התקציב חוזר לרזולוציה מלאה כשמתקרבים אליו
  W.surfaces.forEach(s => { if (!s.alive && visible.has(s.room) && SURF.alive < BUDGET * 0.95 && s.group.getWorldPosition(_v).distanceTo(camera.position) < 14) s.ensure(); });
}
// בקומה הפתוחה: החדרים שהפתח שלהם קרוב נראים מבעד לפתח, עם הסוכנים והריהוט. המסכים שלהם נטענים לפי מרחק, כמו בכל מקום
let openKey = '';
function openVisible() {
  const px = player.pos.x, pz = player.pos.z, near = EXITS.filter(e => Math.hypot(e.x - px, e.z - pz) < 18).map(e => e.a), key = near.join();
  if (key === openKey) return; openKey = key;
  visible = new Set([...(curRoom ? [curRoom.id] : []), ...near, 'open']);
  for (const [id, g] of Object.entries(W.roomGroups)) g.visible = visible.has(id);
  W.agents.forEach(a => { if (visible.has(a.room)) ensureTag(a); });
  W.surfaces.forEach(s => { if (visible.has(s.room) && s.group.getWorldPosition(_v).distanceTo(camera.position) < 22) { s.ensure(); if (s.dirty && s.alive) s.render(); releaseT[s.id] = 0; } });
}
function setRoom(r) {
  openKey = '';
  curRoom = r; visible = new Set([r.id, ...neighbors(r.id), 'open']);
  for (const [id, g] of Object.entries(W.roomGroups)) g.visible = visible.has(id);
  W.agents.forEach(a => { if (visible.has(a.room)) ensureTag(a); });
  W.surfaces.forEach(s => { if (visible.has(s.room)) { s.ensure(); if (s.dirty) s.render(); releaseT[s.id] = 0; } });
  assignScreens(r.id);
  const cx = (r.x1 + r.x2) / 2, cz = (r.z1 + r.z2) / 2, hw = (r.x2 - r.x1) / 2 + 1, hd = (r.z2 - r.z1) / 2 + 1;
  sun.position.set(cx + 2.5, 14, cz + 3.5); sun.target.position.set(cx, 0, cz);
  const c = sun.shadow.camera; c.left = -hw - 2; c.right = hw + 2; c.top = hd + 2; c.bottom = -hd - 2; c.near = 1; c.far = 30; c.updateProjectionMatrix();
  lights[0].position.set(cx, 3.6, cz); const nb = neighbors(r.id).map(roomById).slice(0, 2);
  [1, 2].forEach((i, k) => { const q = nb[k]; if (q) { const [x, z] = center(q); lights[i].position.set(x, 3.6, z); lights[i].intensity = 6; } else lights[i].intensity = 0; });
  renderer.shadowMap.needsUpdate = true;
  document.getElementById('roomName').textContent = r.name; document.getElementById('roomSub').textContent = r.sub;
  roomsEl.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.id === r.id));
  W.__visible = visible;
}

// ---------- לולאה ----------
const _v = new THREE.Vector3(), fps = { n: 0, t: 0, v: 0 };
const clock = new THREE.Timer(); const acc = { ins: 0, kb: 10, rsch: 0, off: 0, scan: 0, surf: 0, tick: 0, hud: 0, ticker: 0, learn: 0, slow: 0, evo: 0, shadow: 0, dyn: 0, mini: 0, rel: 0, stat: 0, sup: 0, cou: 0, ctr: 0, book: 18, chg: 0 };
let ctrI = 0;
function counterStep() {
  const R = ROOMS.filter(r => W.tables[r.id] && talk.rooms[r.id]);
  for (let k = 0; k < R.length; k++) { const id = R[(ctrI++) % R.length].id, h = needCounter(id); if (!h) continue; const c = counterCheck(id, h); if (c) { talk.say(id, c.by, 'counter', c.text, { asset: c.asset }); return c; } }
  return null;
} let offN = 0, inOff = false, sfI = 0, frameN = 0, evoI = 0, surfRound = 0;
// הלולאה לא מתה משגיאה: הפריים הבא נקבע קודם, כל שלב עטוף, והציור תמיד קורה
const errOnce = new Set();
function guard(tag, e) { const m = tag + ': ' + (e && e.message || e); if (!errOnce.has(m)) { errOnce.add(m); errors.push(m); console.warn(m); } }
function frame() {
  requestAnimationFrame(frame);
  if (ctxLost) return;
  try { step(); } catch (e) { guard('frame', e); }
  try { if (composer) composer.render(); else renderer.render(scene, camera); } catch (e) { guard('render', e); }
}
function step() {
  clock.update(); const rdt = Math.min(0.5, clock.getDelta()), dt = Math.min(0.05, rdt), t = clock.getElapsed(); frameN++;
  fps.n++; fps.t += rdt; if (fps.t > 2) { fps.v = fps.n / fps.t; fps.n = 0; fps.t = 0; }
  if (cine) cineUpdate(dt); else player.update(dt);
  const r = cine && cineTarget ? roomById(cineTarget.room) : player.room(); if (r && r !== curRoom) setRoom(r); else if (!r) openVisible();
  for (const a of W.agents) {
    const vis = visible.has(a.room) || a.walking; a.person.visible = !!vis;
    if (a.walking) stepWalker(a, rdt);
    if (a.talkT > 0) { a.talkT -= rdt; if (a.talkT <= 0) a.state.talk = false; }
    if (!vis) { if (a.tag) a.tag.visible = false; continue; }
    const dist = camera.position.distanceTo(a.headPos);
    if (dist < 16 || a.walking) animate(a.person, t, a.state, a.ph);
    if (a.tag) { a.tag.position.set(a.headPos.x, a.headPos.y + (a.walking ? 0.55 : 0.42), a.headPos.z); a.tag.visible = dist < 9 && !(a.bubble && a.bubble.visible); a.tag.material.opacity = Math.max(0, Math.min(1, (9 - dist) / 3)); }
  }
  for (const b of BUB) { if (!b.visible) continue; const o = b.userData.owner; b.userData.t -= rdt; if (!o || b.userData.t <= 0 || !(visible.has(o.room) || o.walking)) { b.visible = false; if (o) o.bubble = null; b.userData.owner = null; continue; } b.position.set(o.headPos.x, o.headPos.y + 1.0, o.headPos.z); b.material.opacity = Math.min(1, b.material.opacity + dt * 4); }
  fx.update(rdt, t, { visible, heat, quality, info: tableInfo });
  if (debate) debate.update(rdt);
  talk.update(rdt);
  if (W.ticker && W.ticker.parent.visible) W.ticker.rotation.y += dt * 0.12;
  if (W.holo.children[1] && W.holo.parent.visible) W.holo.children[1].rotation.y += dt * 0.25;
  for (const s of W.spinners) if (s.parent.visible) s.rotation.y += dt * 0.9;
  if (frameN % 4 === 0) W.leds.forEach((l, i) => { l.visible = Math.sin(t * (2 + i % 5) + i) > -0.3; });
  if (rip.material.opacity > 0) { rip.material.opacity -= dt * 1.2; rip.scale.multiplyScalar(1 + dt * 2); }
  for (const k in acc) acc[k] += rdt;
  if (acc.scan > 0.7) { acc.scan = 0; scanStep(); }
  if (acc.surf > 0.12) {
    acc.surf = 0; surfRound++;
    // קודם מסך מלוכלך קרוב, ואם אין, גם מסך מלוכלך רחוק (כדי שאף מסך לא יישאר ריק), ומדי פעם רענון סבבי של הקרובים
    const vis = W.surfaces.filter(s => s.draw && s.id !== 'ticker' && s.alive && visible.has(s.room)), near = vis.filter(s => s.group.getWorldPosition(_v).distanceTo(camera.position) < 22);
    const d = near.find(s => s.dirty) || vis.find(s => s.dirty);
    if (d) d.render(); else if (surfRound % 6 === 0 && near.length) near[sfI++ % near.length].render();
    else if (surfRound % 6 === 3) { const lo = W.surfaces.filter(s => s.lo && visible.has(s.room)); if (lo.length) lo[loI++ % lo.length].refreshLo(); }
  }
  if (acc.rel > 4) { acc.rel = 0; releaseStep(); }
  if (acc.ticker > 2) { acc.ticker = 0; if (visible.has('lobby')) { const tk = W.surfaces.find(s => s.id === 'ticker'); if (tk) tk.render(); } const st = W.byKind.strip; if (st && st.alive) st.render(); }
  if (acc.tick > 2.5) { acc.tick = 0; tickNext(); }
  if (acc.hud > 1) { acc.hud = 0; hudPrices(); }
  if (acc.mini > 0.25) { acc.mini = 0; decay(0.25 * 4); drawMini(); lampUpdate(t); if (curRoom) { const h = heat(curRoom.id); lights[0].intensity = 14 + h * 4; lights[0].color.setHSL(0.09 - h * 0.03, 0.45, 0.9); } }
  if (acc.stat > 1.5) { acc.stat = 0; roomsStatus(); if (CST.council && Date.now() > CST.council.deadline) finishCouncil(); }
  // למידה ברקע: דיוק היסטורי (כמה צעדים קטנים), אבולוציה, תחזיות
  if (acc.learn > 0.15) { acc.learn = 0; if (window.__world.ready) histStep(); }
  if (acc.evo > 2.5) { acc.evo = 0; if (window.__world.ready) { const a = ASSETS[(++evoI) % ASSETS.length].id; evoStep(a); if (a === S.focus && visible.has('evo')) ['evoBoard', 'evoLog', 'evoCurve', 'evoHall'].forEach(k => W.byKind[k] && (W.byKind[k].dirty = true)); } }
  if (acc.slow > 20) { acc.slow = 0; if (window.__world.ready) { snapshot(); evalPreds(); checkAlerts(); redrawOpen(W); } S.rot++; }
  // המפקח יוצא לסבב, ובדיקה אם צריך לכנס את המועצה
  if (acc.sup > 75) { acc.sup = 0; if (window.__world.ready && !talk.paused) supervisorTour(); }
  if (acc.cou > 30) { acc.cou = 0; if (window.__world.ready && !talk.paused) convene(needCouncil(S.focus)); }
  // תרחיש נגדי אוטומטי, ספר פקודות לנכס הנבחר, ושינויים משמעותיים
  if (acc.ctr > 20) { acc.ctr = 0; if (window.__world.ready && !talk.paused) counterStep(); }
  if (acc.book > 20) { acc.book = 0; if (window.__world.ready && hasBook(S.focus)) pollBook(S.focus).then(() => W.liveIds.forEach(k => W.byKind[k] && (W.byKind[k].dirty = true))); }
  if (acc.chg > 5) { acc.chg = 0; if (window.__world.ready) { detectChanges(); showChange(); } }
  // שירותי המידע של משרד המייסד: שמירת יומן השיחות, מחקרים (נכס אחד בכל צעד), הצגת ידע חדש במחלקות, ומסכים
  if (acc.ins > 2) { acc.ins = 0; flushLog(); cmdTick(); }
  if (acc.rsch > 0.4) { acc.rsch = 0; if (window.__world.ready) researchStep(); }
  if (acc.kb > 25) { acc.kb = 0; if (window.__world.ready && !talk.paused) KB.present(talk); }
  if (acc.off > 3) { acc.off = 0; const n = ++offN; if (W.byKind.officeDesk) W.byKind.officeDesk.dirty = true; if (W.byKind.officeClock) W.byKind.officeClock.dirty = true; if (n % 2 === 0 && W.byKind.officeWall) W.byKind.officeWall.dirty = true; if (n % 4 === 1) W.open.depts.forEach(id => W.byKind[id] && (W.byKind[id].dirty = true)); officeLabel(); }
  // צללים: לא בכל פריים
  if (sun.castShadow && acc.shadow > (quality === 'high' ? 0.1 : 0.4)) { acc.shadow = 0; renderer.shadowMap.needsUpdate = true; }
  // רזולוציה דינמית: אם הקצב יורד מתחת ל-30, מורידים קצת; כשהוא גבוה, מחזירים
  if (acc.dyn > 3 && fps.v) { acc.dyn = 0; const nd = fps.v < 28 ? Math.max(0.6, dyn - 0.1) : fps.v > 52 ? Math.min(1, dyn + 0.05) : dyn; if (nd !== dyn) { dyn = nd; resize(); } }
  ui.tick(rdt);
}

// ---------- אתחול ----------
let changed = new Set();
onMarket(id => { changed.add(id); if (id === S.focus) { W.surfaces.forEach(s => { if (s.id !== 'cork') s.dirty = true; }); } });
setInterval(() => { try { if (changed.has(S.focus)) buildHolo(); } catch (e) { guard('holo', e); } changed.clear(); S.rot++; }, 30000);
// סוף סבב כל 10 דקות: הדוח נשמר, והודעה קופצת פותחת אותו
setInterval(() => { try { if (talk.paused) return; const r = closeRound(); if (r.msgs) { const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = `<b>📊 דוח סבב ${r.n} מוכן</b>${r.msgs} הודעות${r.council.length ? `, ${r.council.length} מועצות` : ''}. לחץ לפתיחה`; el.onclick = () => { el.remove(); ui.report(); }; toasts.prepend(el); setTimeout(() => el.remove(), 12000); } } catch (e) { guard('round', e); } }, 600000);
// נורות מעל הדלתות: לכל דלת, לאיזה חדר היא מובילה
W.doorLamps = []; for (const list of Object.values(W.lamps || {})) list.forEach(l => { l.material = l.material.clone(); W.doorLamps.push({ mesh: l, there: l.userData.there }); });
setupQuality();
setRoom(roomAt(player.pos.x, player.pos.z) || ROOMS[0]);
setFocus(S.focus);
requestAnimationFrame(frame);
// אחסון: אם המתחם תופס הרבה, מעבירים ארכיונים ל-IndexedDB. אזהרה פעם אחת אם האחסון מלא
try { if (usage().world > 600000) offload(); } catch (e) { guard('offload', e); }
onStorageWarn(() => { const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = '<b>💾 האחסון בדפדפן כמעט מלא</b>ארכיונים ישנים הועברו למסד מקומי. הנתונים נשמרים, אבל כדאי לגבות'; toasts.prepend(el); setTimeout(() => el.remove(), 14000); });
const prog = document.getElementById('loadMsg');
prog.textContent = 'מושך נרות לתשעת הנכסים…';
loadAll().then(() => {
  W.surfaces.forEach(s => s.dirty = true); redrawOpen(W); buildHolo(); hudPrices();
  for (let i = 0; i < 20; i++) scanStep();
  document.getElementById('loading').classList.add('gone');
  window.__world.ready = true;
  ASSETS.forEach(a => { for (let i = 0; i < 4; i++) evoStep(a.id); });
  if (!localStorage.getItem('mdw.tour') && !localStorage.getItem('mdw.seenHelp')) { lsSet('mdw.seenHelp', '1'); setTimeout(() => tour(), 600); }
}).catch(e => { errors.push('load: ' + e.message); prog.textContent = 'שגיאה בטעינה: ' + e.message; });
document.getElementById('enterBtn').onclick = () => document.getElementById('loading').classList.add('gone');

// ---------- משרד המייסד: מרכז הפיקוד, זימון נציגים, הליכה למשרד ----------
bindWorld({ agents: () => W.agents, walkers: () => walkers, busy: () => talk.busy, tele: () => ({ ...telemetry(), lost: ctxLost }), errors: () => errors });
bindSummon(id => {
  const r = agRec(id), i = walkers.filter(x => x.walking && x.walking.w.kind === 'meeting').length; if (!r || r.walking || talk.busy.has(id) || i >= OFFICE.spots.length) return false;
  talk.busy.add(id); const ok = talk.onWalk({ kind: 'meeting', from: id, fromRoom: r.room, toRoom: 'office', spot: OFFICE.spots[i], via: [OFFICE.out, OFFICE.in] }); if (ok === false) talk.busy.delete(id); return ok !== false;
});
function gotoOffice() { cine && toggleCine(); player.routeTo(OFFICE.out[0], OFFICE.out[1]); player.path.push(new THREE.Vector2(OFFICE.in[0], OFFICE.in[1]), new THREE.Vector2(36.6, 36.9)); player.face = Math.atan2(-(38 - 36.6), -(34.6 - 36.9)); }
function sitOffice() { cine && toggleCine(); player.sitAt(OFFICE.seat); audit('office', 'המייסד התיישב ליד השולחן'); }
function officeLabel() { const now = inOffice(player.pos.x, player.pos.z); if (now === inOff) return; inOff = now; if (now) { document.getElementById('roomName').textContent = 'משרד המייסד'; document.getElementById('roomSub').textContent = 'מרכז הפיקוד של המתחם'; } else if (curRoom) { document.getElementById('roomName').textContent = curRoom.name; document.getElementById('roomSub').textContent = curRoom.sub; } }
initCommand({ S, toast: t => ui.toast(t), gotoOffice, sitOffice, walkers: () => walkers, torches: torchList });
{ const b = document.getElementById('officeQuickBtn'); if (b) b.onclick = () => { sitOffice(); officeLabel(); }; }
{ const b = document.getElementById('cmdBtn'); if (b) b.onclick = () => openCommand(); }
window.__world = { surf: SURF, storage: usage, guard, fx, hypotheses, counterStep, classic, tableInfo, telemetry, toggleQnav, lastSignificant, fps, ready: false, S, W, ui, player, market, errors, setFocus, morning: () => morning, roomAt, talk, feed, walkers, hist: HIST, evoState, visible: () => visible, alerts, toggleCine, quality: () => quality, dyn: () => dyn, PRICE_LENSES, convene, supervisorTour, gotoAgent, setPaused, council: CST, chatAnswer, round, openCommand, cmdOpen, gotoOffice, sitOffice, office: OFFICE, kb: KB, meet, researchRunning, worldDiag, classicGate, learningChecks, researchStep, studies, insight: INS };
