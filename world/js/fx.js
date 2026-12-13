// שפה חזותית של מעבדת AI: מוח הולוגרפי מעל כל שולחן, מסכים שקופים מרחפים במרכז השולחן שמראים מה קורה
// בחדר עכשיו (שיחה, השערות, מי בדרך), מסכי HUD קטנים ליד כל רובוט, קווי חיבור בזמן שיחה, הליכה והעברת לפיד,
// ועוצמת אור לכל חדר לפי עומס הדיון. מסכי מרכז השולחן מתקפלים בלחיצה (נשמר ב-mdw.fold).
import * as THREE from '../vendor/three.bundle.js';
import { ROOMS, roomById } from './scene.js';
import * as D from './draw.js';
import { lsSet } from './store.js';

const loadFold = () => { try { return JSON.parse(localStorage.getItem('mdw.fold')) || {}; } catch (e) { return {}; } };

export function initFX(W, scene) {
  const fold = loadFold(), rooms = {}, links = [];
  const add = (g, o) => { g.add(o); return o; };
  // ---------- מוח הולוגרפי + מסכים מרחפים לכל שולחן ----------
  for (const r of ROOMS) {
    const tb = W.tables[r.id]; if (!tb) continue;
    const g = W.roomGroups[r.id], col = new THREE.Color(r.color), long = r.id === 'trade';
    const root = add(g, new THREE.Group()); root.position.set(tb.x, 0, tb.z);
    const brain = add(root, new THREE.Group()); brain.position.y = long ? 2.55 : 2.2;
    const lm = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.55, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending });
    [-1, 1].forEach(s => { const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.26, 1)), lm); e.position.x = s * 0.15; e.scale.set(0.9, 0.82, 1.18); brain.add(e); });
    const N = 240, pos = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const u = Math.random() * 2 - 1, th = Math.random() * 6.283, rr = 0.3 * Math.cbrt(Math.random()), q = Math.sqrt(1 - u * u); pos[i * 3] = (q * Math.cos(th) * rr + (i % 2 ? 0.15 : -0.15)) * 0.95; pos[i * 3 + 1] = u * rr * 0.8; pos[i * 3 + 2] = q * Math.sin(th) * rr * 1.2; }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pm = new THREE.PointsMaterial({ color: col, size: 0.028, transparent: true, opacity: 0.9, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending });
    brain.add(new THREE.Points(pg, pm));
    const beam = add(root, new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.3, brain.position.y - 0.8, 24, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.07, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })));
    beam.position.y = 0.8 + (brain.position.y - 0.8) / 2;
    const ring = add(root, new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.008, 6, 64), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.7, toneMapped: false }))); ring.rotation.x = Math.PI / 2; ring.position.y = brain.position.y - 0.42;
    // מסך מרכז השולחן: canvas אחד לחדר, מוצג על 3 לוחות שקופים מסביב למוח
    const cv = document.createElement('canvas'); cv.width = 768; cv.height = 432; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false, toneMapped: false });
    const panels = [], n = 3, act = { type: 'fold', room: r.id };
    for (let i = 0; i < n; i++) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.65), mat), piv = add(root, new THREE.Group());
      if (long) { piv.position.set(0, 1.55, (i - 1) * 3.4); piv.rotation.y = i % 2 ? Math.PI / 2 : -Math.PI / 2; p.position.z = 0; }
      else { const an = i / n * Math.PI * 2 + Math.PI / 6; piv.position.set(Math.sin(an) * 0.78, 1.42, Math.cos(an) * 0.78); piv.rotation.y = an; }
      p.rotation.x = -0.12; piv.add(p); p.userData.action = act; W.clickables.push(p); panels.push(piv);
      const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.15, 0.65)), lm); edge.rotation.x = -0.12; piv.add(edge);
    }
    rooms[r.id] = { r, root, brain, lm, pm, beam, ring, cv, ctx: cv.getContext('2d'), tex, panels, fold: !!fold[r.id], f: fold[r.id] ? 0 : 1, col, t: 0 };
  }
  // ---------- מסכי HUD קטנים ליד כל רובוט (3 גרסאות משותפות, מתעדכנות פעמיים בשנייה) ----------
  const HUD = [0, 1, 2].map(k => { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return { c, x: c.getContext('2d'), t, k, m: new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }), d: Array.from({ length: 40 }, () => Math.random()) }; });
  const huds = [];
  W.agents.forEach((rec, i) => { const h = HUD[i % 3], m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.21), h.m); m.position.set(0.4, 1.12, -0.5); m.rotation.y = -0.45; rec.group.add(m); huds.push(m); const m2 = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.16), HUD[(i + 1) % 3].m); m2.position.set(-0.38, 1.08, -0.52); m2.rotation.y = 0.45; rec.group.add(m2); huds.push(m2); });
  function drawHud(h, t) {
    const c = h.x, w = 256, H = 160; c.clearRect(0, 0, w, H); c.fillStyle = 'rgba(10,30,70,.45)'; c.fillRect(0, 0, w, H); c.strokeStyle = 'rgba(79,208,255,.8)'; c.lineWidth = 2; c.strokeRect(1, 1, w - 2, H - 2);
    h.d.push(Math.max(0, Math.min(1, h.d[h.d.length - 1] + (Math.random() - 0.5) * 0.25))); h.d.shift();
    if (h.k === 0) { c.strokeStyle = '#4fd0ff'; c.lineWidth = 3; c.beginPath(); h.d.forEach((v, i) => { const x = 10 + i * 6, y = 140 - v * 110; i ? c.lineTo(x, y) : c.moveTo(x, y); }); c.stroke(); }
    else if (h.k === 1) { h.d.slice(-14).forEach((v, i) => { c.fillStyle = i % 3 ? 'rgba(25,211,197,.85)' : 'rgba(157,123,255,.85)'; c.fillRect(12 + i * 17, 145 - v * 120, 12, v * 120); }); }
    else { c.strokeStyle = 'rgba(157,123,255,.9)'; c.lineWidth = 3; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(128, 80, 22 + k * 18, t * (1 + k * 0.4), t * (1 + k * 0.4) + 1.6 + h.d[k * 7] * 3); c.stroke(); } }
    c.fillStyle = 'rgba(200,225,255,.6)'; for (let i = 0; i < 4; i++) c.fillRect(w - 70, 14 + i * 10, 40 + h.d[i] * 20, 3);
    h.t.needsUpdate = true;
  }

  // ---------- קווי חיבור: קשת עם "חבילה" שנעה לאורכה ----------
  const POOL = Array.from({ length: 12 }, () => {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(17 * 3), 3));
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#4fd0ff', transparent: true, opacity: 0, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending }));
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, toneMapped: false, depthWrite: false })); l.frustumCulled = false; l.visible = dot.visible = false; scene.add(l, dot);
    return { l, dot, a: null, b: null, ttl: 0, life: 1, kind: '' };
  });
  const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _m = new THREE.Vector3();
  // a, b: פונקציות שמחזירות מיקום (כדי שהקו יעקוב אחרי מי שזז)
  function link(a, b, color, secs = 4, kind = 'talk') {
    const s = POOL.find(x => !x.ttl) || POOL.reduce((m, x) => x.ttl < m.ttl ? x : m);
    s.a = a; s.b = b; s.ttl = s.life = secs; s.kind = kind; s.l.material.color.set(color); s.dot.material.color.set(color).lerp(new THREE.Color('#ffffff'), 0.5); s.l.visible = s.dot.visible = true;
    links.push(s); return s;
  }
  function stepLinks(dt, t) {
    for (const s of POOL) {
      if (!s.ttl) continue; s.ttl = Math.max(0, s.ttl - dt); const pa = s.a(), pb = s.b();
      if (!s.ttl || !pa || !pb) { s.ttl = 0; s.l.visible = s.dot.visible = false; continue; }
      _a.copy(pa); _b.copy(pb); const d = _a.distanceTo(_b); _m.addVectors(_a, _b).multiplyScalar(0.5); _m.y += Math.min(1.6, 0.25 + d * 0.12);
      const P = s.l.geometry.attributes.position;
      for (let i = 0; i <= 16; i++) { const u = i / 16, k1 = (1 - u) * (1 - u), k2 = 2 * (1 - u) * u, k3 = u * u; P.setXYZ(i, k1 * _a.x + k2 * _m.x + k3 * _b.x, k1 * _a.y + k2 * _m.y + k3 * _b.y, k1 * _a.z + k2 * _m.z + k3 * _b.z); }
      P.needsUpdate = true; s.l.geometry.computeBoundingSphere();
      const fade = Math.min(1, s.ttl / 0.8, (s.life - s.ttl) / 0.3 + 0.2); s.l.material.opacity = (s.kind === 'walk' ? 0.45 : 0.8) * fade;
      const u = (t * (s.kind === 'torch' ? 0.9 : 0.6)) % 1, k1 = (1 - u) * (1 - u), k2 = 2 * (1 - u) * u, k3 = u * u;
      s.dot.position.set(k1 * _a.x + k2 * _m.x + k3 * _b.x, k1 * _a.y + k2 * _m.y + k3 * _b.y, k1 * _a.z + k2 * _m.z + k3 * _b.z); s.dot.material.opacity = fade;
    }
  }

  // ---------- מסך מרכז השולחן ----------
  function drawCenter(R, info) {
    const c = R.ctx, w = 768, h = 432, col = R.r.color; c.clearRect(0, 0, w, h);
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(12,30,70,.62)'); g.addColorStop(1, 'rgba(8,14,36,.5)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = col; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, h - 4); c.fillStyle = col; c.fillRect(w - 10, 0, 10, h);
    D.txt(c, 'מרכז השולחן · ' + R.r.name, w - 26, 40, { size: 26, weight: 800, color: '#fff' });
    D.txt(c, `${info.icon} ${info.status} · עומס ${Math.round(info.heat * 100)}%`, 20, 40, { size: 18, color: '#c3d6ff', align: 'left' });
    let y = 82; const hy = info.hyps.slice(0, 2);
    if (hy.length) for (const x of hy) { const sc = x.stance === 'long' ? '#22d39a' : '#ff4d6a'; D.txt(c, `${x.name} ${x.stance === 'long' ? 'לונג' : 'שורט'}`, w - 26, y, { size: 21, weight: 800, color: sc }); c.fillStyle = 'rgba(255,255,255,.1)'; c.fillRect(200, y - 14, 300, 12); c.fillStyle = sc; c.fillRect(200 + 300 * (1 - x.depth / 100), y - 14, 300 * x.depth / 100, 12); D.txt(c, `עומק ${x.depth} · ${x.lenses} עדשות${x.tested ? x.tested.held ? ' · עבר תרחיש נגדי' : ' · נחלש בתרחיש נגדי' : ''}`, 190, y, { size: 15, color: '#9fb4d8', align: 'right' }); y += 34; }
    else { D.txt(c, 'עוד אין השערה עם ראיות בחדר', w - 26, y, { size: 20, color: '#8a95a5' }); y += 34; }
    c.strokeStyle = 'rgba(130,170,255,.2)'; c.beginPath(); c.moveTo(20, y - 10); c.lineTo(w - 26, y - 10); c.stroke(); y += 18;
    for (const m of info.msgs.slice(0, 3)) { D.txt(c, m.name, w - 26, y, { size: 19, weight: 800, color: m.color }); y += 26 * D.wrap(c, m.text, w - 120, y, w - 150, 26, { size: 18, color: '#e4e9f0', lines: 2 }) + 8; if (y > h - 70) break; }
    if (!info.msgs.length) { D.txt(c, 'שקט בחדר כרגע', w - 26, y, { size: 19, color: '#8a95a5' }); }
    c.fillStyle = 'rgba(4,10,24,.7)'; c.fillRect(6, h - 52, w - 18, 46);
    D.txt(c, info.moves.length ? '🚶 ' + info.moves.slice(0, 2).join(' · ') : '🚶 אין תנועה מהחדר או אליו כרגע', w - 26, h - 22, { size: 17, color: info.moves.length ? '#4fd0ff' : '#8a95a5' });
    R.tex.needsUpdate = true;
  }

  let hudT = 0, cenT = 0, cenI = 0;
  return {
    rooms, link,
    toggleFold(id) { const R = rooms[id]; if (!R) return; R.fold = !R.fold; const f = loadFold(); if (R.fold) f[id] = 1; else delete f[id]; lsSet('mdw.fold', JSON.stringify(f)); return R.fold; },
    isFolded: id => !!(rooms[id] && rooms[id].fold),
    // ctx: { visible:Set, heat(id), quality, t, info(roomId) }
    update(dt, t, ctx) {
      stepLinks(dt, t);
      const hi = ctx.quality !== 'low';
      for (const id in rooms) {
        const R = rooms[id]; if (!ctx.visible.has(id)) continue;
        const ht = ctx.heat(id), pulse = 0.5 + 0.5 * Math.sin(t * (1.2 + ht * 3));
        R.brain.rotation.y += dt * (0.15 + ht * 0.9); R.brain.scale.setScalar(1 + ht * 0.18 + pulse * 0.03 * (0.4 + ht));
        R.lm.opacity = 0.3 + ht * 0.5 + pulse * 0.1; R.pm.opacity = 0.5 + ht * 0.5; R.pm.size = 0.022 + ht * 0.018; R.beam.material.opacity = 0.04 + ht * 0.1; R.ring.rotation.z += dt * (0.3 + ht);
        R.f += ((R.fold ? 0 : 1) - R.f) * Math.min(1, dt * 6);
        R.panels.forEach((p, i) => { p.scale.set(1, Math.max(0.06, R.f), 1); p.position.y = (id === 'trade' ? 1.55 : 1.42) + Math.sin(t * 0.8 + i * 2) * 0.025 + (1 - R.f) * 0.3; });
        const s = W.strips[id]; if (s) s.mat.color.copy(s.base).multiplyScalar(0.85 + ht * 0.6 + pulse * 0.1 * ht);
      }
      // מסכי מרכז השולחן: אחד בכל פעם, רק בחדרים הנראים
      cenT += dt; if (cenT > 0.35) { cenT = 0; const vis = Object.keys(rooms).filter(id => ctx.visible.has(id)); if (vis.length) { const id = vis[cenI++ % vis.length]; drawCenter(rooms[id], ctx.info(id)); } }
      huds.forEach(m => { m.visible = hi; });
      hudT += dt; if (hi && hudT > 0.5) { hudT = 0; HUD.forEach(h => drawHud(h, t)); }
    },
  };
}
