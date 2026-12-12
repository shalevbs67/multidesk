// תנועה במתחם: גוף ראשון. גרירה = הסתכלות, הקשה = לחיצה על אובייקט או הליכה לנקודה,
// WASD/חיצים במקלדת, ג'ויסטיק במסך מגע. התנגשות עם קירות וריהוט. הליכה אוטומטית בין חדרים דרך הדלתות.
import * as THREE from '../vendor/three.bundle.js';
import { roomAt, roomById, route, roomPath, DOORS, doorInside, center } from './scene.js';

export class Player {
  constructor(camera, dom, W) {
    this.cam = camera; this.dom = dom; this.W = W;
    this.pos = new THREE.Vector3(0, 1.65, 6.1); this.yaw = 0; this.pitch = -0.04; this.keys = {}; this.path = []; this.speed = 3.2;
    this.joy = { x: 0, y: 0 }; this.onTap = null; this.seated = false; this.anim = null;
    this.bind();
  }
  bind() {
    const d = this.dom; let down = null, last = null, moved = 0;
    d.addEventListener('pointerdown', e => { if (e.target !== d) return; down = { x: e.clientX, y: e.clientY, id: e.pointerId }; last = { ...down }; moved = 0; d.setPointerCapture(e.pointerId); });
    d.addEventListener('pointermove', e => {
      if (!down || e.pointerId !== down.id) return;
      const dx = e.clientX - last.x, dy = e.clientY - last.y; last = { x: e.clientX, y: e.clientY }; moved += Math.abs(dx) + Math.abs(dy);
      if (moved > 6) { const k = e.pointerType === 'touch' ? 0.0055 : 0.0032; this.yaw += dx * k; this.pitch = Math.max(-1.2, Math.min(1.0, this.pitch + dy * k)); this.anim = null; }
    });
    d.addEventListener('pointerup', e => { if (!down || e.pointerId !== down.id) return; if (moved <= 6 && this.onTap) this.onTap(e.clientX, e.clientY); down = null; });
    d.addEventListener('pointercancel', () => { down = null; });
    addEventListener('keydown', e => { if (e.target.closest && e.target.closest('input,textarea,select')) return; this.keys[e.code] = true; if (/Arrow|Key[WASD]/.test(e.code)) { this.path = []; this.stand(); } });
    addEventListener('keyup', e => { this.keys[e.code] = false; });
    d.addEventListener('wheel', e => { this.pitch = Math.max(-1.2, Math.min(1, this.pitch + e.deltaY * 0.001)); }, { passive: true });
    // ג'ויסטיק
    const j = document.getElementById('joy'), knob = j && j.querySelector('i');
    if (j) {
      let jid = null, c = null;
      const set = e => { const r = 46, dx = e.clientX - c.x, dy = e.clientY - c.y, m = Math.min(1, Math.hypot(dx, dy) / r), a = Math.atan2(dy, dx); this.joy = { x: Math.cos(a) * m, y: Math.sin(a) * m }; knob.style.transform = `translate(${this.joy.x * r}px,${this.joy.y * r}px)`; };
      j.addEventListener('pointerdown', e => { jid = e.pointerId; const b = j.getBoundingClientRect(); c = { x: b.left + b.width / 2, y: b.top + b.height / 2 }; j.setPointerCapture(jid); set(e); this.path = []; this.stand(); });
      j.addEventListener('pointermove', e => { if (e.pointerId === jid) set(e); });
      const end = () => { jid = null; this.joy = { x: 0, y: 0 }; knob.style.transform = ''; };
      j.addEventListener('pointerup', end); j.addEventListener('pointercancel', end);
    }
  }
  stand() { if (this.seated) { this.seated = false; this.pos.y = 1.65; } }
  blocked(x, z) { const r = 0.28; return this.W.colliders.some(c => x > c.x1 - r && x < c.x2 + r && z > c.z1 - r && z < c.z2 + r); }
  room() { return roomAt(this.pos.x, this.pos.z); }

  // מסלול לכל נקודה במתחם: דרך הדלתות, עם עקיפת שולחנות ועמודים (route ב-scene.js)
  routeTo(x, z) {
    this.path = route(this.pos.x, this.pos.z, x, z).map(([a, b]) => new THREE.Vector2(a, b));
    this.stand();
  }
  gotoRoom(id) {
    const r = roomById(id); if (!r) return; const [cx, cz] = center(r), from = this.room();
    let spot, face;
    if (id === 'trade') { spot = [0, -8.6]; face = 0; }
    else if (id === 'lobby') { spot = [0, 4.6]; face = 0; }
    else {
      const rp = from ? roomPath(from.id, id) : [id], prev = rp[rp.length - 2], d = prev && DOORS.find(x => (x.a === id && x.b === prev) || (x.b === id && x.a === prev));
      spot = d ? doorInside(d, id, 1.7) : [cx, cz + 4.2];
      face = Math.atan2(-(cx - spot[0]), -(cz - spot[1]));
    }
    this.routeTo(spot[0], spot[1]); this.face = face;
  }
  // מבט חלק אל נקודה
  lookAt(x, y, z) { const d = new THREE.Vector3(x, y, z).sub(this.pos); this.anim = { yaw: Math.atan2(-d.x, -d.z), pitch: Math.atan2(d.y, Math.hypot(d.x, d.z)) }; }
  sitAt(s) { this.path = []; this.pos.set(s.x, 1.22, s.z); this.seated = true; this.anim = { yaw: s.ry, pitch: -0.12 }; }

  update(dt) {
    let mx = 0, mz = 0; const k = this.keys;
    if (k.KeyW || k.ArrowUp) mz -= 1; if (k.KeyS || k.ArrowDown) mz += 1; if (k.KeyA) mx -= 1; if (k.KeyD) mx += 1;
    if (k.ArrowLeft) this.yaw += 1.8 * dt; if (k.ArrowRight) this.yaw -= 1.8 * dt;
    mx += this.joy.x; mz += this.joy.y;
    const fwd = new THREE.Vector2(-Math.sin(this.yaw), -Math.cos(this.yaw)), right = new THREE.Vector2(Math.cos(this.yaw), -Math.sin(this.yaw));
    let vx = 0, vz = 0, sp = this.speed * (k.ShiftLeft ? 1.8 : 1);
    if (mx || mz) { this.stand(); const m = Math.min(1, Math.hypot(mx, mz)); const dx = right.x * mx - fwd.x * mz, dz = right.y * mx - fwd.y * mz, l = Math.hypot(dx, dz) || 1; vx = dx / l * sp * m; vz = dz / l * sp * m; }
    else if (this.path.length) {
      const t = this.path[0], dx = t.x - this.pos.x, dz = t.y - this.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.15) { this.path.shift(); if (!this.path.length && this.face != null) { this.anim = { yaw: this.face, pitch: -0.04 }; this.face = null; } }
      else { sp = this.speed * 1.6; vx = dx / d * sp; vz = dz / d * sp; const ty = Math.atan2(-dx, -dz); if (!this.anim) { let dy = ty - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.yaw += dy * Math.min(1, dt * 5); } }
    }
    const nx = this.pos.x + vx * dt, nz = this.pos.z + vz * dt;
    if (!this.blocked(nx, this.pos.z)) this.pos.x = nx;
    if (!this.blocked(this.pos.x, nz)) this.pos.z = nz;
    if ((vx || vz) && this.path.length && this.blocked(nx, nz) && this.blocked(this.pos.x + vx * dt, this.pos.z + vz * dt)) { this.stuck = (this.stuck || 0) + dt; if (this.stuck > 0.6) { this.path.shift(); this.stuck = 0; } } else this.stuck = 0;
    if (this.anim) {
      let dy = this.anim.yaw - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.yaw += dy * Math.min(1, dt * 4); this.pitch += (this.anim.pitch - this.pitch) * Math.min(1, dt * 4);
      if (Math.abs(dy) < 0.003 && Math.abs(this.anim.pitch - this.pitch) < 0.003) this.anim = null;
    }
    const bob = (vx || vz) && !this.seated ? Math.sin(performance.now() / 140) * 0.025 : 0;
    this.cam.position.set(this.pos.x, this.pos.y + bob, this.pos.z);
    this.cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }
}
