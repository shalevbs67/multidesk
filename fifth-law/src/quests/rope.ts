/** A weight at the end of a rope. Pure motion, tested on its own. */
export interface Load { x: number; y: number; z: number; vx: number; vy: number; vz: number; /** it lies or slides on something */ on: boolean; yaw: number }
export const ROPES = 4, LONG = { firm: 9, hero: 7, tow: 4.2, air: 6.5 } as const;
export const newLoad = (x: number, y: number, z: number, yaw = 0): Load => ({ x, y, z, vx: 0, vy: 0, vz: 0, on: true, yaw });
/** One moment of a load. (ax, ay, az) is where the rope is held and `eye` is where on the load it is tied, above its foot. It falls, slides with friction, swings, and never gets further from the hand than the rope allows. */
export function haul(q: Load, ax: number, ay: number, az: number, L: number, eye: number, dt: number, ground: (x: number, z: number, y: number) => number, slip = 3.2) {
  q.vy -= 17 * dt; const air = Math.exp(-.35 * dt), k = q.on ? Math.exp(-slip * dt) : air; q.vx *= k; q.vz *= k; q.vy *= air; const n = Math.max(1, Math.ceil(Math.hypot(q.vx, q.vy, q.vz) * dt / .3)), h = dt / n; for (let i = 0; i < n; i++) {
    q.x += q.vx * h; q.y += q.vy * h; q.z += q.vz * h; const dx = q.x - ax, dy = q.y + eye - ay, dz = q.z - az, d = Math.hypot(dx, dy, dz); if (d > L) { const s = (d - L) / d; q.x -= dx * s; q.y -= dy * s; q.z -= dz * s; const v = (q.vx * dx + q.vy * dy + q.vz * dz) / d; if (v > 0) { q.vx -= dx / d * v; q.vy -= dy / d * v; q.vz -= dz / d * v; } /* the pull of a moving hand reaches the load */ const p = Math.min(8, (d - L) / h) * .22; q.vx -= dx / d * p; q.vy -= dy / d * p; q.vz -= dz / d * p; if (q.on) { const w = Math.atan2(-dx, -dz); q.yaw += Math.atan2(Math.sin(w - q.yaw), Math.cos(w - q.yaw)) * Math.min(1, h * 4 * Math.hypot(q.vx, q.vz)); } }
    const g = ground(q.x, q.z, q.y); if (q.y <= g) { q.y = g; if (q.vy < 0) q.vy = q.vy < -5 ? -q.vy * .18 : 0; q.on = true; } else if (q.y > g + .06) q.on = false;
  } return q;
}
/** Points of a rope between two ends, sagging by what is left over. */
export function sag(a: readonly number[], b: readonly number[], L: number, n: number): [number, number, number][] { const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), s = Math.sqrt(Math.max(0, L * L - d * d)) * .42; return Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - s * 4 * u * (1 - u) * .5, a[2] + (b[2] - a[2]) * u]; }); }
/** Holds someone who walks, rides or swings within reach of a firm knot. True when the rope is tight. */
export function leash(p: { x: number; y: number; z: number }, v: { x: number; y: number; z: number }, a: readonly number[], L: number, eye: number) { const dx = p.x - a[0], dy = p.y + eye - a[1], dz = p.z - a[2], d = Math.hypot(dx, dy, dz); if (d <= L) return false; const s = (d - L) / d; p.x -= dx * s; p.y -= dy * s; p.z -= dz * s; const w = (v.x * dx + v.y * dy + v.z * dz) / d; if (w > 0) { v.x -= dx / d * w; v.y -= dy / d * w; v.z -= dz / d * w; } return true; }
/** An end of a rope as it is saved: a piece, the founder, a horse or a dragon. */
export type Knot = string | number[]; export interface Tie { a: Knot; b: Knot; len: number }
const knot = (k: any) => (typeof k === 'string' ? /^(hero|h\d|aetherion|aquaris|verdian)$/.test(k) : Array.isArray(k) && k.length === 6 && k.every((v: any) => Number.isInteger(v)));
export const validTies = (L: any): L is Tie[] => Array.isArray(L) && L.length <= ROPES && L.every((q: any) => !!q && knot(q.a) && knot(q.b) && typeof q.len === 'number' && q.len > 0 && q.len < 40);
/** Things light enough to be pulled or hung. */
export const LOOSE = ['b_stone', 'b_half', 'b_wood', 'b_round', 'b_glass', 'b_post', 'b_beam', 'l_lantern', 'l_crystal', 'g_tub', 'g_rock', 'u_bench', 'u_table', 'u_chair', 'u_shelf', 'u_barrel', 'u_crate', 'u_cart', 'a_statue'];
