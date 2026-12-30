/** Finding a way on foot. Knows nothing about the picture: `can` says how high the ground is at a place, or null when nobody can stand there coming from height y. */
export type Can = (x: number, z: number, y: number) => number | null;
const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
/** Is the straight line free, step by step? Returns the height at its end. */
export function straight(x0: number, z0: number, y0: number, x1: number, z1: number, can: Can): number | null { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(l / .45)); let y: number | null = y0; for (let i = 1; i <= n; i++) { y = can(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, y!); if (y === null) return null; } return y; }
/** A short list of corners from one place to another, or null when even a step closer is impossible. A goal that cannot be reached is answered with the nearest place that can. */
export function wayTo(from: readonly [number, number, number], to: readonly [number, number], can: Can, near = .3, max = 2400): [number, number][] | null {
  const [sx, sy, sz] = from, [gx, gz] = to; if (Math.hypot(gx - sx, gz - sz) <= near) return []; if (straight(sx, sz, sy, gx, gz, can) !== null) return [[gx, gz]];
  const far = Math.hypot(gx - sx, gz - sz), C = far > 45 ? 1.2 : .8, W = 512, key = (i: number, j: number) => (i + W) * 1024 + j + W, H = (i: number, j: number) => Math.hypot(sx + i * C - gx, sz + j * C - gz);
  interface N { i: number; j: number; y: number; g: number; f: number; up: N | null; shut: boolean } const all = new Map<number, N>(), heap: N[] = [], push = (n: N) => { let k = heap.push(n) - 1; while (k) { const q = (k - 1) >> 1; if (heap[q].f <= heap[k].f) break; [heap[q], heap[k]] = [heap[k], heap[q]]; k = q; } }, pop = () => { const top = heap[0], end = heap.pop()!; if (heap.length) { heap[0] = end; for (let k = 0; ;) { const a = 2 * k + 1, b = a + 1; let m = k; if (a < heap.length && heap[a].f < heap[m].f) m = a; if (b < heap.length && heap[b].f < heap[m].f) m = b; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top; };
  const start: N = { i: 0, j: 0, y: sy, g: 0, f: H(0, 0), up: null, shut: false }; all.set(key(0, 0), start); push(start); let best = start, bh = H(0, 0), done: N | null = null;
  for (let n = 0; heap.length && n < max; n++) {
    const q = pop(); if (q.shut) { n--; continue; } q.shut = true; const h = H(q.i, q.j); if (h < bh - .01) { bh = h; best = q; } if (h < Math.max(near, C * .75)) { done = q; break; }
    for (const [a, b] of DIR) { const i = q.i + a, j = q.j + b; if (Math.abs(i) >= W || Math.abs(j) >= W) continue; const k = key(i, j), o = all.get(k), g = q.g + (a && b ? 1.4142 : 1) * C; if (o && (o.shut || o.g <= g)) continue; const y = can(sx + i * C, sz + j * C, q.y); if (y === null || (a && b && (can(sx + (i - a) * C, sz + j * C, q.y) === null || can(sx + i * C, sz + (j - b) * C, q.y) === null))) continue; const m: N = { i, j, y, g, f: g + H(i, j) * 1.15, up: q, shut: false }; all.set(k, m); push(m); }
  }
  const end = done ?? best; if (end === start) return null; const L: { x: number; z: number; y: number }[] = []; for (let q: N | null = end; q; q = q.up) L.unshift({ x: sx + q.i * C, z: sz + q.j * C, y: q.y });
  // pull the string: keep only the corners that are really needed
  const out: [number, number][] = []; let a = 0; while (a < L.length - 1) { let b = Math.min(L.length - 1, a + 40); while (b > a + 1 && straight(L[a].x, L[a].z, L[a].y, L[b].x, L[b].z, can) === null) b--; out.push([L[b].x, L[b].z]); a = b; } if (done && straight(L[L.length - 1].x, L[L.length - 1].z, L[L.length - 1].y, gx, gz, can) !== null) out.push([gx, gz]); return out;
}
