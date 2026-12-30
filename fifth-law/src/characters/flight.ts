import { clamp, damp, lerp, smooth, wrapPi } from '../core/math';
/** How a ridden dragon flies. Pure numbers: it knows nothing about the picture or about walls. */
export type Trick = 'roll' | 'loop' | 'turn';
export interface Stick { /** 0..1 */ mag: number; /** direction asked for, radians */ dir: number; fast: boolean; /** -1..1 */ up: number }
export interface Air { yaw: number; turn: number; turnV: number; sp: number; vy: number; trick: Trick | null; tt: number; side: number; y0: number; /** extra roll and pitch while a trick lasts */ spin: number; flip: number; /** sideways push, m/s */ slide: number; hang: number }
export const AIR = (yaw = 0): Air => ({ yaw, turn: 0, turnV: 0, sp: 0, vy: 0, trick: null, tt: 0, side: 1, y0: 0, spin: 0, flip: 0, slide: 0, hang: 0 });
export const TRICK_T: Record<Trick, number> = { roll: .8, loop: 1.75, turn: 1.05 };
export const TOP = 42;
const ease = (u: number) => u * u * (3 - 2 * u);
/** Which trick fits what the thumb is doing right now. */
export const chooseTrick = (s: Stick, yaw: number): { trick: Trick; side: number } => { const e = s.mag > .35 ? wrapPi(s.dir - yaw) : 0; if (s.up > 0) return { trick: 'loop', side: 1 }; if (Math.abs(e) > 2.1) return { trick: 'turn', side: Math.sign(e) || 1 }; return { trick: 'roll', side: Math.abs(e) > .25 ? Math.sign(e) : 0 }; };
export function begin(a: Air, trick: Trick, side: number) { a.trick = trick; a.tt = 0; a.side = side || 1; a.y0 = a.yaw; if (trick === 'loop') a.sp = Math.max(a.sp, 20); if (trick === 'roll') a.sp = Math.min(TOP, a.sp + 12); }
/** One step. `boost` makes the fast pace faster, `lift` is rising air. */
export function fly(a: Air, s: Stick, dt: number, boost = 1, lift = 0) {
  a.spin = a.flip = 0; let free = 1, slide = 0; if (a.trick) {
    const T = TRICK_T[a.trick], u = Math.min(1, (a.tt += dt) / T), k = ease(u); if (a.trick === 'roll') { a.spin = -a.side * 6.28318 * k; slide = a.side * 15 * Math.sin(u * Math.PI); } else if (a.trick === 'loop') { a.flip = -6.28318 * k; free = 0; } else { a.yaw = wrapPi(a.y0 + a.side * Math.PI * k); a.spin = -a.side * 1.25 * Math.sin(u * Math.PI); free = 0; }
    if (u >= 1) { a.trick = null; a.spin = a.flip = 0; }
  }
  a.slide += (slide - a.slide) * damp(9, dt);
  // a turn has weight: it builds, holds and lets go, and is wider at speed
  const e = s.mag > .1 ? wrapPi(s.dir - a.yaw - a.turn * .16) : 0, want = free * clamp(e * 1.7, -1.4, 1.4) * lerp(1.2, .82, smooth(9, 32, a.sp)), w = 4.6; a.turnV += ((want - a.turn) * w * w - 2 * w * .92 * a.turnV) * dt; a.turn += a.turnV * dt; if (free) a.yaw = wrapPi(a.yaw + a.turn * dt); else { a.turn *= 1 - damp(4, dt); a.turnV = 0; }
  // height is speed: a dive gathers it, a climb spends it, and what was gathered fades slowly
  const cruise = s.mag > .1 ? (s.fast ? 31 * boost : 17) * (.45 + .55 * s.mag) : a.sp > 9 ? a.sp * .5 : 0; a.sp += (cruise - a.sp) * damp(s.mag > .1 ? (a.sp > cruise ? .42 : .95) : .8, dt); a.sp -= Math.abs(a.turn) * a.sp * .045 * dt; a.sp = clamp(a.sp - a.vy * dt * (a.trick === 'loop' ? 0 : a.vy < 0 ? .5 : .30), 0, TOP * Math.max(1, boost)); if (a.sp < .15 && s.mag < .1) a.sp = 0;
  a.hang += ((s.mag < .1 && !s.up && a.sp < 4 ? 1 : 0) - a.hang) * damp(2, dt);
  const zoom = Math.max(0, a.sp - 17), vy = s.up > 0 ? s.up * (10.5 + zoom * .42) : s.up < 0 ? s.up * (13 + a.sp * .30) : s.mag < .1 ? 0 : -.35; a.vy += (vy + lift - a.vy) * damp(s.up ? 2.1 : 2.6, dt);
  if (a.trick === 'loop') { const p = -a.flip, v = Math.max(a.sp, 18); return { fwd: Math.cos(p) * v, vy: Math.sin(p) * v, slide: a.slide }; }
  if (a.trick === 'turn') { const u = a.tt / TRICK_T.turn; return { fwd: a.sp * (1 - .8 * Math.sin(u * Math.PI)), vy: a.vy + 9 * Math.sin(u * Math.PI * 2) + 3 * Math.sin(u * Math.PI), slide: 0 }; }
  return { fwd: a.sp, vy: a.vy, slide: a.slide };
}
