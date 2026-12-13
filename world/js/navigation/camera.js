// מצלמת גוף שלישי (סעיף 20): FOV 55, מרחק 3.6 (1.4–6), גובה מטרה 1.5, הליכה 1.45 מ׳/ש׳, האצה 2.2.
// רדיוס התנגשות 0.30, החלקה לאורך קירות. החלקת מצלמה לפי זמן (לא לפי פריימים), בלי ניעור, בלי תנודת ראש.
// המצלמה לא נכנסת לקירות: קרן מהמטרה אל המצלמה נעצרת לפני מכשול ומתחת לתקרה.
import * as THREE from '../../vendor/three.bundle.js';

export const CAM = { fov: 55, dist: 3.6, min: 1.4, max: 6, targetH: 1.5, walk: 1.45, boost: 2.2, radius: 0.3, height: 1.75 };

export function createController(camera, dom, W, avatar) {
  const st = { yaw: Math.PI, pitch: 0.22, dist: CAM.dist, keys: new Set(), drag: null, pos: new THREE.Vector3(), camPos: new THREE.Vector3(), speed: 0, enabled: true, ceiling: (x, z) => W.ceilingAt ? W.ceilingAt(x, z) : Infinity };
  st.pos.copy(avatar.root.position);
  const hit = (x, z, r) => { for (const c of W.colliders) if (x > c.x1 - r && x < c.x2 + r && z > c.z1 - r && z < c.z2 + r) return true; return false; };
  addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,textarea')) return; st.keys.add(e.code); });
  addEventListener('keyup', e => st.keys.delete(e.code));
  addEventListener('blur', () => st.keys.clear());
  dom.addEventListener('pointerdown', e => { st.drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; dom.setPointerCapture(e.pointerId); });
  dom.addEventListener('pointermove', e => { if (!st.drag || st.drag.id !== e.pointerId) return; st.yaw -= (e.clientX - st.drag.x) * 0.005; st.pitch = THREE.MathUtils.clamp(st.pitch + (e.clientY - st.drag.y) * 0.004, -0.15, 1.2); st.drag.x = e.clientX; st.drag.y = e.clientY; });
  dom.addEventListener('pointerup', () => { st.drag = null; });
  dom.addEventListener('wheel', e => { st.dist = THREE.MathUtils.clamp(st.dist * (1 + Math.sign(e.deltaY) * 0.1), CAM.min, CAM.max); e.preventDefault(); }, { passive: false });
  const tgt = new THREE.Vector3(), want = new THREE.Vector3(), dir = new THREE.Vector3();
  st.update = dt => {
    dt = Math.min(dt, 0.1);
    let f = 0, s = 0; const K = st.keys;
    if (K.has('KeyW') || K.has('ArrowUp')) f += 1; if (K.has('KeyS') || K.has('ArrowDown')) f -= 1;
    if (K.has('KeyA') || K.has('ArrowLeft')) s -= 1; if (K.has('KeyD') || K.has('ArrowRight')) s += 1;
    if (st.joy) { f += st.joy.f; s += st.joy.s; }
    const moving = st.enabled && (f || s), vmax = K.has('ShiftLeft') || K.has('ShiftRight') ? CAM.boost : CAM.walk;
    st.speed += ((moving ? vmax : 0) - st.speed) * (1 - Math.exp(-dt * 8));
    if (moving) {
      const L = Math.hypot(f, s); f /= L; s /= L;
      const dx = -Math.sin(st.yaw) * f + Math.cos(st.yaw) * s, dz = -Math.cos(st.yaw) * f - Math.sin(st.yaw) * s;
      // פנייה רכה של הדמות לכיוון התנועה
      const face = Math.atan2(dx, dz); let d = face - avatar.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); avatar.root.rotation.y += d * (1 - Math.exp(-dt * 10));
      const step = st.speed * dt, nx = st.pos.x + dx * step, nz = st.pos.z + dz * step;
      if (!hit(nx, st.pos.z, CAM.radius)) st.pos.x = nx; if (!hit(st.pos.x, nz, CAM.radius)) st.pos.z = nz;
    }
    avatar.root.position.copy(st.pos);
    // אנימציה מסונכרנת למהירות: קצב הקליפ לפי מהירות אמיתית, כדי שהרגליים לא יחליקו
    if (st.speed > 0.15) { avatar.play('Walk_Loop', 0.25); if (avatar.cur) avatar.cur.timeScale = st.speed / 1.3; } else avatar.play('Idle_Loop', 0.35);
    // מצלמה: מטרה בגובה 1.5, קרן לאחור, עצירה לפני מכשול ותקרה
    tgt.set(st.pos.x, st.pos.y + CAM.targetH, st.pos.z);
    dir.set(Math.sin(st.yaw) * Math.cos(st.pitch), Math.sin(st.pitch), Math.cos(st.yaw) * Math.cos(st.pitch));
    let d = st.dist; for (let t = 0.3; t <= st.dist; t += 0.1) { const px = tgt.x + dir.x * t, pz = tgt.z + dir.z * t, py = tgt.y + dir.y * t; if (hit(px, pz, 0.2) || py > st.ceiling(px, pz) - 0.25) { d = Math.max(0.6, t - 0.2); break; } }
    want.copy(tgt).addScaledVector(dir, d);
    st.camPos.lerp(want, st.snap ? 1 : 1 - Math.exp(-dt * 10)); st.snap = false;
    camera.position.copy(st.camPos); camera.lookAt(tgt);
  };
  st.teleport = (x, z, yaw, y) => { st.pos.set(x, y ?? st.pos.y, z); if (yaw != null) st.yaw = yaw; st.snap = true; };
  return st;
}
