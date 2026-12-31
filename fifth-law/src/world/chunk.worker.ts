import { CHUNK, groundAtXZ, heightAt, type Land, lands } from './layout';
import { farAt } from './far';
import { clamp } from '../core/math';
/** Builds one terrain chunk off the main thread. Skirts hide cracks between detail levels. */
self.onmessage = (e: MessageEvent<{ id: number; cx: number; cz: number; n: number; /** chunks per side */ k?: number; /** ground prepared by the founder, sent whenever it changes */ lands?: Land[] }>) => {
  if (e.data.lands) { lands.length = 0; lands.push(...e.data.lands); return; }
  const { id, n } = e.data, k0 = e.data.k ?? 1, cx = e.data.cx * k0, cz = e.data.cz * k0, s = CHUNK * k0 / n, W = n + 3, H = new Float32Array(W * W); let any = false;
  for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) { const h = H[j * W + i] = heightAt(cx * CHUNK + (i - 1) * s, cz * CHUNK + (j - 1) * s); if (h > -90) any = true; }
  if (!any) { (self as any).postMessage({ id, empty: true }); return; }
  const m = n + 1, N = m * m + 4 * m, P = new Float32Array(N * 3), Q = new Float32Array(N * 3), C = new Float32Array(N * 4), I: number[] = [];
  const put = (o: number, i: number, j: number, dy: number) => {
    const x = cx * CHUNK + i * s, z = cz * CHUNK + j * s, k = (j + 1) * W + i + 1, h = H[k], fine = s > 2.2 && h > -60 && !!farAt(x, z, 20) /* the bands of rock look the same from far as from near */, nx = fine ? heightAt(x - 1.4, z) - heightAt(x + 1.4, z) : H[k - 1] - H[k + 1], nz = fine ? heightAt(x, z - 1.4) - heightAt(x, z + 1.4) : H[k - W] - H[k + W], ny = fine ? 2.8 : 2 * s, l = Math.hypot(nx, ny, nz), g = groundAtXZ(x, z);
    P.set([x, h - dy, z], o * 3); Q.set([nx / l, ny / l, nz / l], o * 3); const lap = (H[k - 1] + H[k + 1] + H[k - W] + H[k + W]) / 4 - h; C.set([g.path, g.soil, g.macro, clamp(1 - lap * 0.45 / s, 0.45, 1)], o * 4);
  };
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) put(j * m + i, i, j, 0);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * m + i, b = a + 1, c = a + m, d = c + 1; if (Math.min(P[a * 3 + 1], P[b * 3 + 1], P[c * 3 + 1], P[d * 3 + 1]) < -95) continue; (i + j) & 1 ? I.push(a, b, c, b, d, c) : I.push(a, d, c, a, b, d); }
  let o = m * m; const sk = 2.5 + s * 0.6;
  for (let e2 = 0; e2 < 4; e2++) for (let t = 0; t < m; t++, o++) { const i = e2 === 0 ? t : e2 === 1 ? n : e2 === 2 ? n - t : 0, j = e2 === 0 ? 0 : e2 === 1 ? t : e2 === 2 ? n : n - t; put(o, i, j, sk); if (t < n) { const a = j * m + i, ni = e2 === 0 ? i + 1 : e2 === 2 ? i - 1 : i, nj = e2 === 1 ? j + 1 : e2 === 3 ? j - 1 : j, b = nj * m + ni; if (Math.min(P[a * 3 + 1], P[b * 3 + 1]) > -90) I.push(a, o + 1, b, a, o, o + 1); } }
  const ix = new Uint16Array(I); (self as any).postMessage({ id, P, Q, C, I: ix }, [P.buffer, Q.buffer, C.buffer, ix.buffer]);
};
