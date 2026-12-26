import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
export const V3 = (x = 0, y = 0, z = 0) => new Vector3(x, y, z);
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Frame-rate independent approach factor. */
export const damp = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);
export const wrapPi = (a: number) => { a = (a + Math.PI) % (2 * Math.PI); return (a < 0 ? a + 2 * Math.PI : a) - Math.PI; };
export const hash = (x: number, y = 0, s = 0) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** Value noise in [-1,1] with quintic interpolation; deterministic on every machine. */
export const noise2 = (x: number, y: number, s = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
  return lerp(lerp(hash(xi, yi, s), hash(xi + 1, yi, s), u), lerp(hash(xi, yi + 1, s), hash(xi + 1, yi + 1, s), u), v) * 2 - 1;
};
export const fbm2 = (x: number, y: number, o = 4, s = 0) => { let a = 0.5, r = 0; for (let i = 0; i < o; i++) { r += a * noise2(x, y, s + i * 17); x = x * 2.03 + 11.3; y = y * 2.03 - 7.1; a *= 0.5; } return r; };
const _a = V3(), _b = V3();
/** Shortest rotation from unit a to unit b. */
export const fromTo = (a: Vector3, b: Vector3, out: Quaternion) => {
  const d = Vector3.Dot(a, b);
  if (d < -0.9999) { Vector3.CrossToRef(Math.abs(a.x) < 0.9 ? _b.set(1, 0, 0) : _b.set(0, 1, 0), a, _a); _a.normalize(); return out.set(_a.x, _a.y, _a.z, 0); }
  Vector3.CrossToRef(a, b, _a); out.set(_a.x, _a.y, _a.z, 1 + d); return out.normalize();
};
/** Damped spring for secondary motion. */
export class Spring { x = 0; v = 0; constructor(public k = 60, public c = 9) {} step(target: number, dt: number) { const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (this.k * (target - this.x) - this.c * this.v) * h; this.x += this.v * h; } return this.x; } }
