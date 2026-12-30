import { ALL_ISLES, heightAt, isleHeight } from './layout';
export interface Circle { x: number; z: number; r: number; y0: number; y1: number }
export interface Box { x: number; z: number; hx: number; hz: number; a: number; y0: number; y1: number }
/** Walkable surface patch: returns height or null when outside. */
export interface Platform { x: number; z: number; r: number; h: (x: number, z: number, top: number) => number | null }
const CELL = 16;
/** Heightfields + cylinders + oriented boxes in a spatial hash. Deliberately small: no physics engine needed. */
export class Collision {
  private grid = new Map<number, (Circle | Box)[]>(); platforms: Platform[] = [];
  private key = (i: number, j: number) => (i + 4096) * 8192 + j + 4096;
  private add(c: Circle | Box, r: number) { for (let i = Math.floor((c.x - r) / CELL); i <= Math.floor((c.x + r) / CELL); i++) for (let j = Math.floor((c.z - r) / CELL); j <= Math.floor((c.z + r) / CELL); j++) { const k = this.key(i, j); (this.grid.get(k) ?? this.grid.set(k, []).get(k)!).push(c); } }
  circle(x: number, z: number, r: number, y0 = -1e3, y1 = 1e3) { const c = { x, z, r, y0, y1 }; this.add(c, r + 1); return c; }
  box(x: number, z: number, hx: number, hz: number, a = 0, y0 = -1e3, y1 = 1e3) { const b = { x, z, hx, hz, a, y0, y1 }; this.add(b, Math.hypot(hx, hz) + 1); return b; }
  remove(c: Circle | Box) { for (const l of this.grid.values()) { const i = l.indexOf(c); if (i >= 0) l.splice(i, 1); } }
  platform(p: Platform) { this.platforms.push(p); return p; }
  /** Highest walkable surface at or below y + step. -400 means open sky. */
  ground(x: number, z: number, y: number, step = 0.55) {
    let g = heightAt(x, z); if (g > y + 40) g = heightAt(x, z);
    for (const I of ALL_ISLES) if (Math.abs(x - I.x) < I.r && Math.abs(z - I.z) < I.r) { const h = isleHeight(I, x, z); if (h > g && h <= y + Math.max(step, 2)) g = h; }
    for (const p of this.platforms) if (Math.abs(x - p.x) < p.r && Math.abs(z - p.z) < p.r) { const h = p.h(x, z, y + step); if (h !== null && h > g && h <= y + step) g = h; }
    return g;
  }
  /** Pushes a vertical capsule out of obstacles; mutates p and reports contact. */
  resolve(p: { x: number; y: number; z: number }, r: number, h: number) {
    let hit = false;
    for (let it = 0; it < 2; it++) for (const c of this.grid.get(this.key(Math.floor(p.x / CELL), Math.floor(p.z / CELL))) ?? []) {
      if (p.y > c.y1 || p.y + h < c.y0) continue;
      if ('r' in c) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), m = c.r + r; if (d < m) { const k = d < 1e-4 ? 0 : m / d; p.x = c.x + (k ? dx * k : m); p.z = c.z + dz * k; hit = true; } continue; }
      const s = Math.sin(c.a), k = Math.cos(c.a), dx = p.x - c.x, dz = p.z - c.z, lx = dx * k - dz * s, lz = dx * s + dz * k, qx = Math.max(-c.hx, Math.min(c.hx, lx)), qz = Math.max(-c.hz, Math.min(c.hz, lz)); let ox = lx - qx, oz = lz - qz; const d = Math.hypot(ox, oz);
      if (d >= r) continue; hit = true; let nx = lx, nz = lz;
      if (d < 1e-5) { const ex = c.hx - Math.abs(lx), ez = c.hz - Math.abs(lz); if (ex < ez) nx = Math.sign(lx || 1) * (c.hx + r); else nz = Math.sign(lz || 1) * (c.hz + r); } else { ox /= d; oz /= d; nx = qx + ox * r; nz = qz + oz * r; }
      p.x = c.x + nx * k + nz * s; p.z = c.z - nx * s + nz * k;
    }
    return hit;
  }
  /** Everything that stands within r of a point. */
  around(x: number, z: number, r: number) { const o = new Set<Circle | Box>(); for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const c of this.grid.get(this.key(i, j)) ?? []) if (Math.hypot(c.x - x, c.z - z) < r) o.add(c); return o; }
  /** Something other than the founder's own pieces stands in this place. */
  blocks(x: number, z: number, r: number, y0: number, y1: number, own: Set<object>) { for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) for (const c of this.grid.get(this.key(i, j)) ?? []) { if (own.has(c) || y0 > c.y1 || y1 < c.y0) continue; const dx = x - c.x, dz = z - c.z; if ('r' in c) { if (Math.hypot(dx, dz) < r + c.r) return true; continue; } const s = Math.sin(c.a), k = Math.cos(c.a); if (Math.hypot(Math.max(0, Math.abs(dx * k - dz * s) - c.hx), Math.max(0, Math.abs(dx * s + dz * k) - c.hz)) < r) return true; } return false; }
  /** Distance the camera may travel from a to b before touching terrain or a building. */
  sight(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }, r = 0.35) {
    const L = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), n = Math.max(4, Math.ceil(L / 0.45));
    for (let i = 1; i <= n; i++) { const t = i / n, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t; const h = heightAt(x, z); if (h > y - r && h > -300) return Math.max(0, (i - 1) / n); if (y > 30) for (const I of ALL_ISLES) if (Math.abs(x - I.x) < I.r && Math.abs(z - I.z) < I.r && Math.abs(y - I.y) < I.r * .5) { const q = isleHeight(I, x, z); if (q > y - r && q < y + 6) return Math.max(0, (i - 1) / n); } for (const c of this.grid.get(this.key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) { if ('r' in c || y > c.y1 || y < c.y0) continue; const s = Math.sin(c.a), k = Math.cos(c.a), dx = x - c.x, dz = z - c.z; if (Math.abs(dx * k - dz * s) < c.hx + r && Math.abs(dx * s + dz * k) < c.hz + r) return Math.max(0, (i - 1) / n); } }
    return 1;
  }
}
