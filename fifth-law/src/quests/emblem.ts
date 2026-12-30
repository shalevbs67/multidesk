import { CLOTHS, PAINT } from '../data/emblem';
import { GRID, INKS } from '../data/life';
/** The sign of both towns: cloth, ink and a drawing of 16 by 12 cells. Missing until the founder has drawn one. */
export interface Emblem { c: string; i: string; b: string }
export const validEmblem = (e: any): e is Emblem => !!e && typeof e === 'object' && CLOTHS.some(c => c.id === e.c) && INKS.some(i => i.id === e.i) && typeof e.b === 'string' && e.b.length === GRID.w * GRID.h && /^[.#]+$/.test(e.b) && e.b.includes('#');
/** Paints the cloth: soft edges to the drawing, a rim around it. Values are square roots of the light, like every colour in the game. */
export function paint(e: Emblem, px = new Uint8Array(PAINT.w * PAINT.h * 4)): Uint8Array {
  const { w: W, h: H, rim, pad } = PAINT, gw = GRID.w, gh = GRID.h, enc = (c: readonly number[]) => c.map(v => Math.sqrt(v) * 255), cloth = enc(CLOTHS.find(c => c.id === e.c)!.c), ink = enc(INKS.find(c => c.id === e.i)!.c), edge = enc(e.c === 'sun' ? [.9, .88, .8] : [1, .62, .1]), at = (x: number, y: number) => x < 0 || y < 0 || x >= gw || y >= gh ? 0 : e.b.charCodeAt(y * gw + x) === 35 ? 1 : 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4, d = Math.min(x, y, W - 1 - x, H - 1 - y), u = (x - pad) / (W - 2 * pad) * gw - .5, v = (y - pad * .75) / (H - 1.5 * pad) * gh - .5, x0 = Math.floor(u), y0 = Math.floor(v), fx = u - x0, fy = v - y0, s = (at(x0, y0) * (1 - fx) + at(x0 + 1, y0) * fx) * (1 - fy) + (at(x0, y0 + 1) * (1 - fx) + at(x0 + 1, y0 + 1) * fx) * fy, k = Math.min(1, Math.max(0, (s - .42) / .12)), sh = 1 - .3 * Math.min(1, Math.max(0, (s - .16) / .2)) * (1 - k), weave = ((x >> 1) + (y >> 1)) & 1 ? 1.03 : .97, r = d < rim || (d > rim + 3 && d < rim + 5);
    for (let a = 0; a < 3; a++) px[o + a] = Math.min(255, (r ? edge[a] : cloth[a] * sh * (1 - k) + ink[a] * k) * weave); px[o + 3] = 255;
  }
  return px;
}
