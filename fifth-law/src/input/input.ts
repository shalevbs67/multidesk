import { clamp } from '../core/math';
export type Action = 'jump' | 'interact' | 'summon' | 'spell1' | 'spell2' | 'spell3' | 'spell4' | 'map' | 'menu' | 'camera' | 'diag' | 'journal' | 'creature' | 'photo' | 'strike' | 'guide' | 'items' | 'weave' | 'horse' | 'home' | 'pocket' | 'undo';
// physical key codes: identical on Hebrew and English layouts
const KEYS: Record<string, Action> = { Space: 'jump', KeyE: 'interact', KeyR: 'summon', Digit1: 'spell1', Digit2: 'spell2', Digit3: 'spell3', Digit4: 'spell4', KeyM: 'map', Escape: 'menu', KeyV: 'camera', F3: 'diag', KeyJ: 'journal', KeyK: 'creature', KeyP: 'photo', KeyF: 'strike', KeyG: 'guide', KeyI: 'items', KeyT: 'weave', KeyH: 'horse', KeyB: 'home', KeyO: 'pocket', KeyZ: 'undo' };
export class Input {
  mx = 0; my = 0; lookX = 0; lookY = 0; zoom = 0; sprint = false; jump = false; down = false; enabled = false; touch = false; sens = 1; invert = false; private held = new Set<string>(); private q: Action[] = []; private stick: { id: number; x: number; y: number } | null = null; private look: { id: number; x: number; y: number } | null = null; private tj = false; private td = false; private pinch = 0; onTouch: (() => void) | null = null; /** a short touch that did not move */ tapped: { x: number; y: number } | null = null; private finger = new Map<number, { x: number; y: number; t: number; far: boolean }>(); private ts = { x: 0, y: 0 };
  constructor(canvas: HTMLElement) {
    addEventListener('keydown', e => { if ((e.target as HTMLElement)?.closest?.('input,select,textarea')) return; if (e.code === 'F3' || (this.enabled && ['Space', 'ArrowUp', 'ArrowDown', 'Tab'].includes(e.code))) e.preventDefault(); if (e.repeat) return; this.held.add(e.code); const a = KEYS[e.code]; if (a) this.q.push(a); });
    addEventListener('keyup', e => this.held.delete(e.code)); addEventListener('blur', () => { this.held.clear(); this.stick = this.look = null; this.tj = this.td = false; });
    canvas.addEventListener('contextmenu', e => e.preventDefault()); canvas.addEventListener('wheel', e => { e.preventDefault(); this.zoom += clamp(e.deltaY, -120, 120) * 0.0011; }, { passive: false });
    canvas.addEventListener('pointerdown', e => {
      if (e.pointerType === 'touch') { this.finger.set(e.pointerId, { x: e.clientX, y: e.clientY, t: performance.now(), far: this.finger.size > 0 }); if (!this.touch) { this.touch = true; this.onTouch?.(); } if (e.clientX < innerWidth * 0.42 && !this.stick) { this.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; this.ts = { x: 0, y: 0 }; this.place(e.clientX, e.clientY, 0, 0, true); } else if (!this.look) this.look = { id: e.pointerId, x: e.clientX, y: e.clientY }; }
      else { this.look = { id: e.pointerId, x: e.clientX, y: e.clientY }; if (document.pointerLockElement && e.button === 0) this.q.push('strike'); if (this.enabled && !document.pointerLockElement) try { (canvas.requestPointerLock?.() as any)?.catch?.(() => {}); } catch { /* embedded frames may refuse; dragging still works */ } } try { canvas.setPointerCapture(e.pointerId); } catch { /* pointer already released */ } });
    canvas.addEventListener('pointermove', e => { const f = this.finger.get(e.pointerId); if (f && Math.hypot(e.clientX - f.x, e.clientY - f.y) > 12) f.far = true;
      if (document.pointerLockElement === canvas) { this.turn(e.movementX, e.movementY, 0.0022); return; }
      if (this.stick?.id === e.pointerId) { const dx = e.clientX - this.stick.x, dy = e.clientY - this.stick.y, l = Math.hypot(dx, dy), m = Math.min(l, 56); this.ts = l < 6 ? { x: 0, y: 0 } : { x: dx / l * m / 56, y: -dy / l * m / 56 }; this.place(this.stick.x, this.stick.y, this.ts.x * 56, -this.ts.y * 56, true); }
      else if (this.look?.id === e.pointerId) { this.turn(e.clientX - this.look.x, e.clientY - this.look.y, e.pointerType === 'touch' ? 0.0052 : 0.0045); this.look.x = e.clientX; this.look.y = e.clientY; } });
    const up = (e: PointerEvent) => { const f = this.finger.get(e.pointerId); this.finger.delete(e.pointerId); if (f && !f.far && e.type === 'pointerup' && this.enabled && performance.now() - f.t < 300) this.tapped = { x: e.clientX, y: e.clientY }; if (this.stick?.id === e.pointerId) { this.stick = null; this.ts = { x: 0, y: 0 }; this.place(0, 0, 0, 0, false); } if (this.look?.id === e.pointerId) this.look = null; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  }
  private knob: HTMLElement | null = null; private place(x: number, y: number, dx: number, dy: number, on: boolean) { this.knob ??= document.getElementById('stick'); const k = this.knob; if (!k) return; k.style.opacity = on ? '1' : '0'; k.style.transform = `translate(${x}px,${y}px)`; (k.firstElementChild as HTMLElement).style.transform = `translate(${dx}px,${dy}px)`; }
  /** used by the first steps guide */ looked = 0;
  private turn(dx: number, dy: number, k: number) { if (!this.enabled) return; this.looked += Math.abs(dx); this.lookX += dx * k * this.sens; this.lookY += dy * k * this.sens * (this.invert ? -1 : 1); }
  press(a: Action) { this.q.push(a); } hold(k: 'jump' | 'down', v: boolean) { if (k === 'jump') { if (v && !this.tj) this.q.push('jump'); this.tj = v; } else this.td = v; }
  releaseLock() { if (document.pointerLockElement) document.exitPointerLock(); }
  poll(): Action[] {
    const h = (...k: string[]) => k.some(x => this.held.has(x)), on = this.enabled; let x = (h('KeyD', 'ArrowRight') ? 1 : 0) - (h('KeyA', 'ArrowLeft') ? 1 : 0), y = (h('KeyW', 'ArrowUp') ? 1 : 0) - (h('KeyS', 'ArrowDown') ? 1 : 0); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } if (this.stick) { x = this.ts.x; y = this.ts.y; }
    this.mx = on ? x : 0; this.my = on ? y : 0; this.sprint = on && (h('ShiftLeft', 'ShiftRight') || (!!this.stick && Math.hypot(x, y) > 0.96)); this.jump = on && (h('Space') || this.tj); this.down = on && (h('KeyC', 'ControlLeft') || this.td); void this.pinch; return this.q.splice(0);
  }
  tap() { const q = this.tapped; this.tapped = null; return q; }
  look2() { const r = { x: this.lookX, y: this.lookY, z: this.zoom }; this.lookX = this.lookY = this.zoom = 0; return r; }
}
