import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { clamp, lerp, smooth } from '../core/math';
/** Per-frame values shared by every shader in the game. One writer (Atmosphere), many readers. */
export const MAX_LIGHTS = 6;
export const G = {
  time: 0, hour: 9.2, night: 0, /** which far land is around the camera (1 sand, 2 snow, 3 marsh) and how much of it, 0..1 */ clime: [0, 0] as number[], /** 0..1: the camera is below the water */ under: 0,
  sun: new Vector3(0, 1, 0), sunCol: new Vector3(1, 1, 1), sky: new Vector3(), ground: new Vector3(), horizon: new Vector3(), zenith: new Vector3(), glow: new Vector3(),
  /** x: density, y: height falloff, z: max amount, w: emissive boost */
  fog: [0.00130, 0.012, 0.93, 1] as number[],
  /** x,z: direction, y: strength, w: gust radius (air spell) */
  wind: [0.8, 1, 0.6, 0] as number[], gust: [0, 0, 0, 0] as number[], player: [0, 0, 0, 0] as number[], /** smoothed velocity of the founder, for hair and plume */ run: [0, 0, 0, 0] as number[],
  lp: new Float32Array(MAX_LIGHTS * 4), lc: new Float32Array(MAX_LIGHTS * 4),
};
type K = { h: number; sun: number[]; sky: number[]; gr: number[]; hor: number[]; zen: number[]; glow: number[] };
// linear-light colour keys through the day; night stays blue-violet and readable, never black
const KEYS: K[] = [
  { h: 0, sun: [.34, .46, .95], sky: [.17, .23, .52], gr: [.09, .11, .25], hor: [.10, .16, .42], zen: [.014, .024, .13], glow: [.18, .22, .55] },
  { h: 5, sun: [.36, .44, .85], sky: [.20, .24, .52], gr: [.10, .11, .25], hor: [.28, .24, .50], zen: [.03, .05, .22], glow: [.5, .3, .5] },
  { h: 6.6, sun: [1.9, 1.05, .56], sky: [.40, .43, .70], gr: [.26, .20, .26], hor: [.95, .58, .48], zen: [.12, .24, .62], glow: [1.5, .72, .3] },
  { h: 9, sun: [2.95, 2.28, 1.50], sky: [.440, .520, .760], gr: [.420, .350, .270], hor: [.60, .74, .90], zen: [.050, .20, .64], glow: [1.15, .84, .46] },
  { h: 13, sun: [3.10, 2.62, 1.92], sky: [.450, .545, .780], gr: [.430, .385, .290], hor: [.52, .74, .94], zen: [.036, .185, .68], glow: [.95, .85, .60] },
  { h: 17, sun: [3.05, 2.02, 1.10], sky: [.460, .500, .740], gr: [.440, .345, .285], hor: [.82, .72, .80], zen: [.07, .20, .62], glow: [1.45, .85, .38] },
  { h: 18.9, sun: [2.0, .90, .42], sky: [.42, .38, .68], gr: [.26, .18, .26], hor: [1.0, .48, .46], zen: [.12, .15, .52], glow: [1.7, .62, .28] },
  { h: 20.4, sun: [.40, .42, .85], sky: [.22, .25, .55], gr: [.11, .12, .27], hor: [.30, .22, .52], zen: [.03, .05, .24], glow: [.45, .25, .5] },
  { h: 24, sun: [.34, .46, .95], sky: [.17, .23, .52], gr: [.09, .11, .25], hor: [.10, .16, .42], zen: [.014, .024, .13], glow: [.18, .22, .55] },
];
/** What the air of each land does to the light, as factors. */
const CLIME: Record<number, { hor: number[]; zen: number[]; sky: number[]; sun: number[] }> = { 1: { hor: [1.45, 1.04, .72], zen: [1.5, 1.1, .92], sky: [1.12, .98, .84], sun: [1.06, 1, .90] }, 2: { hor: [1.12, 1.08, 1.06], zen: [1.7, 1.35, 1.08], sky: [.94, 1.02, 1.10], sun: [.90, .98, 1.14] }, 3: { hor: [.92, 1.04, .82], zen: [1.1, 1.35, .84], sky: [.86, 1.04, .90], sun: [.94, 1, .86] } };
export function updateAtmosphere(hour: number) {
  G.hour = hour = ((hour % 24) + 24) % 24;
  let i = 0; while (KEYS[i + 1].h < hour) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = (hour - a.h) / (b.h - a.h), mix = (k: keyof Omit<K, 'h'>, o: Vector3) => o.set(lerp(a[k][0], b[k][0], t), lerp(a[k][1], b[k][1], t), lerp(a[k][2], b[k][2], t));
  mix('sun', G.sunCol); mix('sky', G.sky); mix('gr', G.ground); mix('hor', G.horizon); mix('zen', G.zenith); mix('glow', G.glow);
  { const [k, m] = G.clime; if (m > .01) { const C = CLIME[k] ?? CLIME[1], w = m * (.35 + .65 * (1 - G.night)), to = (v: Vector3, c: number[]) => v.set(v.x * lerp(1, c[0], w), v.y * lerp(1, c[1], w), v.z * lerp(1, c[2], w)); to(G.horizon, C.hor); to(G.zenith, C.zen); to(G.sky, C.sky); to(G.sunCol, C.sun); } }
  // the light never crosses the horizon: the sun hands over to the moon at dusk with a dip in intensity
  const day = hour > 5.6 && hour < 19.7, p = day ? (hour - 5.6) / 14.1 : ((hour + (hour < 12 ? 24 : 0)) - 19.7) / 9.9, ang = p * Math.PI, el = 0.24 + 0.62 * Math.sin(ang);
  const dip = clamp(Math.min(Math.abs(hour - 5.6), Math.abs(hour - 19.7)) / 0.5, 0.05, 1); G.sunCol.scaleInPlace(dip * 0.62); { const d = 1 - G.night; G.sunCol.set(G.sunCol.x * (1 + .10 * d), G.sunCol.y * (1 + .03 * d), G.sunCol.z * (1 - .06 * d)); G.sky.scaleInPlace(1 - .13 * d); G.ground.set(G.ground.x * (1 + .04 * d), G.ground.y, G.ground.z * (1 - .10 * d)); G.horizon.set(G.horizon.x * (1 + .10 * d), G.horizon.y * (1 + .01 * d), G.horizon.z * (1 - .08 * d)); }
  G.sun.set(-Math.cos(ang) * 0.95, el, -0.30 - 0.16 * Math.sin(ang)).normalize();
  G.night = Math.max(1 - smooth(5, 6.8, hour), smooth(18.6, 20.4, hour)); G.fog[3] = 1 + G.night * 0.8; G.fog[0] = 0.00130; G.fog[2] = 0.93;
  { const [k, m] = G.clime; if (m > .01) { G.fog[0] *= lerp(1, k === 3 ? 2.3 : k === 2 ? 1.5 : 1.25, m); } }
  // below the surface: blue-green haze close by, light only from above
  const u = G.under; if (u > 0) { const d = 0.35 + 0.65 * (1 - G.night), to = (v: Vector3, r: number, g: number, b: number) => v.set(lerp(v.x, r * d, u), lerp(v.y, g * d, u), lerp(v.z, b * d, u)); to(G.horizon, 0.05, 0.36, 0.44); to(G.zenith, 0.10, 0.52, 0.62); to(G.glow, 0.10, 0.30, 0.30); to(G.sky, 0.20, 0.50, 0.58); to(G.ground, 0.06, 0.22, 0.28); G.sunCol.set(G.sunCol.x * (1 - 0.62 * u), G.sunCol.y * (1 - 0.25 * u), G.sunCol.z * (1 - 0.10 * u)); G.fog[0] = lerp(0.00130, 0.042, u); G.fog[2] = lerp(0.93, 0.985, u); }
}
/** Shared GLSL: sky colour toward a direction, used by the dome, fog, water and metal reflections. */
export const SKY_GLSL = `
vec3 flSky(vec3 d, vec3 hor, vec3 zen, vec3 glow, vec3 sun){
  float y=max(d.y,0.0); vec3 c=mix(hor,zen,pow(clamp(y*1.25,0.0,1.0),0.55));
  float s=max(dot(d,sun),0.0); return c+glow*(pow(s,6.0)*0.20+pow(s,48.0)*0.35)*(1.0-0.5*y);
}`;
/** Who is worth posing in full this frame. Outside the picture a body moves on every fourth frame, far inside it on every second one. */
export const VIEW = { sees: (_p: { x: number; y: number; z: number }, _r: number): boolean => true };
export class Beat {
  private n = (Math.random() * 4) | 0; private due = 0;
  /** Time to pose now, or 0 to leave the body as it is. */
  step(dt: number, p: { x: number; y: number; z: number }, far2: number, size = 1) { this.due += dt; const every = !VIEW.sees(p, 5 + size * 3) ? 4 : far2 > 1600 ? 2 : 1; if (++this.n % every) return 0; const d = Math.min(.05, this.due); this.due = 0; return d; }
}
