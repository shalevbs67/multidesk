// מצלמה: מסלול סביב נקודת מבט (yaw, pitch, מרחק), בלי הליכה אוטומטית ובלי סיורים.
// עכבר: גרירה = סיבוב, גרירה ימנית או Shift = הזזה, גלגלת = זום. מגע: אצבע אחת = סיבוב, שתיים = זום והזזה.
// מקלדת: חיצים/WASD = הזזה, Q/E = סיבוב, +/- = זום, 1-4 = מבטים קבועים, F = מחשב המייסד.
// תנועה רק בתגובה למשתמש. מעבר למבט קבוע הוא אנימציה קצרה שהמשתמש ביקש.
import * as THREE from '../../vendor/three.bundle.js';

export const VIEWS = {
  overview: { target: [0, 1.0, 0], yaw: -0.55, pitch: 0.62, dist: 24, name: 'מבט על' },
  table: { target: [0, 0.9, 0], yaw: 0.0, pitch: 0.35, dist: 9.5, name: 'השולחן' },
  founder: { target: [-5.6, 1.2, 0], yaw: -Math.PI / 2, pitch: 0.34, dist: 2.4, name: 'מחשב המייסד' },
  patio: { target: [0, 1.0, 13], yaw: 0.3, pitch: 0.42, dist: 13, name: 'הרחבה' },
};
const BOUND = { x1: -16, x2: 16, z1: -12, z2: 20 };

export function createNav(camera, dom, { onChange, onTap } = {}) {
  const st = { target: new THREE.Vector3(...VIEWS.overview.target), yaw: VIEWS.overview.yaw, pitch: VIEWS.overview.pitch, dist: VIEWS.overview.dist, anim: null, keys: new Set() };
  const apply = () => {
    st.pitch = Math.max(0.05, Math.min(1.35, st.pitch)); st.dist = Math.max(1.6, Math.min(42, st.dist));
    st.target.x = Math.max(BOUND.x1, Math.min(BOUND.x2, st.target.x)); st.target.z = Math.max(BOUND.z1, Math.min(BOUND.z2, st.target.z));
    const cp = Math.cos(st.pitch);
    camera.position.set(st.target.x + Math.sin(st.yaw) * cp * st.dist, st.target.y + Math.sin(st.pitch) * st.dist, st.target.z + Math.cos(st.yaw) * cp * st.dist);
    if (camera.position.y < 0.4) camera.position.y = 0.4;
    camera.lookAt(st.target); onChange && onChange();
  };
  const pan = (dx, dz) => { const s = st.dist * 0.0018, c = Math.cos(st.yaw), sn = Math.sin(st.yaw); st.target.x += (-dx * c - dz * sn) * s; st.target.z += (dx * sn - dz * c) * s; };

  const ptrs = new Map(); let mode = null, moved = 0, last = null, pinch = null;
  dom.addEventListener('pointerdown', e => { dom.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; st.anim = null; mode = ptrs.size === 2 ? 'pinch' : (e.button === 2 || e.shiftKey ? 'pan' : 'rot'); last = { x: e.clientX, y: e.clientY }; if (ptrs.size === 2) pinch = gap(); });
  dom.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (mode === 'pinch' && ptrs.size === 2) { const g = gap(); st.dist *= pinch.d / g.d; pan(g.cx - pinch.cx, g.cy - pinch.cy); pinch = g; moved += 10; apply(); return; }
    const dx = e.clientX - last.x, dy = e.clientY - last.y; last = { x: e.clientX, y: e.clientY }; moved += Math.abs(dx) + Math.abs(dy);
    if (moved < 5) return;
    if (mode === 'pan') pan(dx, dy); else { st.yaw -= dx * 0.005; st.pitch += dy * 0.004; }
    apply();
  });
  const up = e => { if (!ptrs.has(e.pointerId)) return; ptrs.delete(e.pointerId); if (ptrs.size === 0) { if (moved < 5 && onTap) onTap(e.clientX, e.clientY); mode = null; } else if (ptrs.size === 1) { mode = 'rot'; const p = [...ptrs.values()][0]; last = { ...p }; } };
  dom.addEventListener('pointerup', up); dom.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); mode = null; });
  dom.addEventListener('contextmenu', e => e.preventDefault());
  dom.addEventListener('wheel', e => { e.preventDefault(); st.anim = null; st.dist *= Math.exp(e.deltaY * 0.0012); apply(); }, { passive: false });
  function gap() { const [a, b] = [...ptrs.values()]; return { d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 }; }

  const typing = e => e.target && e.target.closest && e.target.closest('input,textarea,select,[contenteditable]');
  addEventListener('keydown', e => { if (typing(e)) return; st.keys.add(e.code); });
  addEventListener('keyup', e => st.keys.delete(e.code));
  addEventListener('blur', () => st.keys.clear());

  // צעד לכל פריים: מחזיר true אם המצלמה זזה (כדי לצייר רק כשצריך)
  function step(dt) {
    let ch = false;
    if (st.anim) {
      const a = st.anim; a.t = Math.min(1, (performance.now() - a.t0) / 1000 / a.dur); // לפי שעון אמיתי: גם במכשיר איטי המעבר נגמר בזמן
      const k = a.t < 0.5 ? 2 * a.t * a.t : 1 - (-2 * a.t + 2) ** 2 / 2;
      st.target.lerpVectors(a.from.target, a.to.target, k); st.yaw = a.from.yaw + a.dyaw * k; st.pitch = a.from.pitch + (a.to.pitch - a.from.pitch) * k; st.dist = a.from.dist + (a.to.dist - a.from.dist) * k;
      if (a.t >= 1) st.anim = null; ch = true;
    }
    const K = st.keys; if (K.size) {
      const m = 6 * dt / (st.dist * 0.0018);
      if (K.has('ArrowUp') || K.has('KeyW')) { pan(0, -m); ch = true; }
      if (K.has('ArrowDown') || K.has('KeyS')) { pan(0, m); ch = true; }
      if (K.has('ArrowLeft') || K.has('KeyA')) { pan(-m, 0); ch = true; }
      if (K.has('ArrowRight') || K.has('KeyD')) { pan(m, 0); ch = true; }
      if (K.has('KeyQ')) { st.yaw += dt * 1.2; ch = true; } if (K.has('KeyE')) { st.yaw -= dt * 1.2; ch = true; }
      if (K.has('Equal') || K.has('NumpadAdd')) { st.dist *= 1 - dt; ch = true; } if (K.has('Minus') || K.has('NumpadSubtract')) { st.dist *= 1 + dt; ch = true; }
    }
    if (ch) apply();
    return ch;
  }
  function go(name, dur = 0.9) {
    const v = VIEWS[name]; if (!v) return false;
    let dy = v.yaw - st.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    st.anim = { t: 0, t0: performance.now(), dur, dyaw: dy, from: { target: st.target.clone(), yaw: st.yaw, pitch: st.pitch, dist: st.dist }, to: { target: new THREE.Vector3(...v.target), pitch: v.pitch, dist: v.dist } };
    return true;
  }
  function snap(name) { const v = VIEWS[name]; st.anim = null; st.target.set(...v.target); st.yaw = v.yaw; st.pitch = v.pitch; st.dist = v.dist; apply(); }
  apply();
  return { step, go, snap, state: st, apply };
}
