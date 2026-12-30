import { type Tie, validTies } from './rope';
import { CRAFT_MAX, type Draft, DRAFTS, joins, type Piece, PIECES, TONES } from '../data/craft';
/** What the founder has built with the building box. Pure logic, saved inside the open world. Turns are steps of fifteen degrees. */
export interface Set { k: number; x: number; y: number; z: number; r: number; c: number }
/** Saved small: piece, x, y, z in units of five centimetres, turn, tone. */
export type Row6 = [number, number, number, number, number, number];
export interface Craft { p: Row6[]; /** ropes */ t?: Tie[] }
export const newCraft = (): Craft => ({ p: [] }); export const TURN = Math.PI / 12, U = 20;
export const kindOf = (id: string) => PIECES.findIndex(p => p.id === id), pieceOf = (s: { k: number }): Piece => PIECES[s.k];
export const pack1 = (s: Set): Row6 => [s.k, Math.round(s.x * U), Math.round(s.y * U), Math.round(s.z * U), mod(s.r, 24), s.c], open1 = (q: Row6): Set => ({ k: q[0], x: q[1] / U, y: q[2] / U, z: q[3] / U, r: q[4], c: q[5] });
export const validCraft = (c: any): c is Craft => !!c && (c.t === undefined || validTies(c.t)) && Array.isArray(c.p) && c.p.length <= CRAFT_MAX && c.p.every((q: any) => Array.isArray(q) && q.length === 6 && q.every((v: any) => Number.isInteger(v)) && q[0] >= 0 && q[0] < PIECES.length && Math.abs(q[1]) < 4e4 && Math.abs(q[2]) < 1e4 && Math.abs(q[3]) < 4e4 && q[4] >= 0 && q[4] < 24 && q[5] >= 0 && q[5] < TONES.length);
export const mod = (v: number, n: number) => ((Math.round(v) % n) + n) % n;
/** From a piece's own space to the world, and back. */
export const out = (s: { x: number; z: number; r: number }, u: number, v: number): [number, number] => { const a = s.r * TURN, q = Math.sin(a), c = Math.cos(a); return [s.x + u * c + v * q, s.z - u * q + v * c]; };
export const into = (s: { x: number; z: number; r: number }, x: number, z: number): [number, number] => { const a = s.r * TURN, q = Math.sin(a), c = Math.cos(a), dx = x - s.x, dz = z - s.z; return [dx * c - dz * q, dx * q + dz * c]; };
export const costOf = (L: readonly { k: number }[]) => L.reduce((n, s) => n + pieceOf(s).cost, 0);
/** Height for the feet on a piece, or null beside it. */
export const treadOf = (s: Set, x: number, z: number, m = 0): number | null => { const T = pieceOf(s).tread; if (!T) return null; const [u, v] = into(s, x, z); if (Math.abs(u) > T.hu + m || Math.abs(v) > T.hv + m) return null; return s.y + T.y + (T.rise ? T.rise * Math.min(1, Math.max(0, .5 - v / T.hv / 2)) : 0); };
/** Where a ray meets the box around a piece: distance, and which face in the piece's own space. */
export function meet(s: Set, o: readonly number[], d: readonly number[]): { t: number; n: [number, number, number] } | null {
  const p = pieceOf(s), a = s.r * TURN, q = Math.sin(a), c = Math.cos(a), dx = o[0] - s.x, dz = o[2] - s.z, O = [dx * c - dz * q, o[1] - s.y, dx * q + dz * c], D = [d[0] * c - d[2] * q, d[1], d[0] * q + d[2] * c], lo = [-p.hu, 0, -p.hv], hi = [p.hu, Math.max(.12, p.top), p.hv]; let a0 = 0, a1 = 1e9, n: [number, number, number] = [0, 1, 0];
  for (let i = 0; i < 3; i++) { if (Math.abs(D[i]) < 1e-9) { if (O[i] < lo[i] || O[i] > hi[i]) return null; continue; } let u = (lo[i] - O[i]) / D[i], v = (hi[i] - O[i]) / D[i], g = -1; if (u > v) { [u, v] = [v, u]; g = 1; } if (u > a0) { a0 = u; n = [0, 0, 0]; n[i] = g; } a1 = Math.min(a1, v); if (a0 > a1) return null; } return a0 > 0 ? { t: a0, n } : null;
}
export interface Aim { /** the point on the ground or on a piece */ x: number; y: number; z: number; hit?: Set; n?: [number, number, number]; /** the way the viewer looks */ yaw: number }
const round = (v: number, g: number) => Math.round(v / g) * g;
/** The piece whose lattice a new one joins. */
export function frameOf(L: readonly Set[], x: number, y: number, z: number, r = 3.6) { let b = r, o: Set | null = null; for (const s of L) { if (!joins(pieceOf(s)) || Math.abs(s.y - y) > 6) continue; const d = Math.hypot(s.x - x, s.z - z); if (d < b) { b = d; o = s; } } return o; }
/** Where a piece goes for what the viewer points at. Joined pieces find their place beside, on top of or across from their neighbour; other things stand where they are put. */
export function settle(k: number, aim: Aim, turn: number, near: Set | null, ground: (x: number, z: number) => number, lift = 0): Set {
  const p = PIECES[k], h = aim.hit, H = h && pieceOf(h), F = joins(p) ? (h && joins(H!) ? h : near) : null, base = F ? mod(F.r, 6) : Math.round(aim.yaw / TURN / 3) * 3 + 12, r = mod(base + turn, 24); let { x, y, z } = aim; const s: Set = { k, x, y, z, r, c: 0 }, thin = (q: Piece) => (q.cat === 'wall' || q.cat === 'fence' || q.id === 'r_gable'), wide = p.cat === 'floor' || p.cat === 'roof' || p.id === 'a_deck';
  if (h && H) {
    const [u, v] = into(h, x, z), n = aim.n ?? [0, 1, 0], top = n[1] > 0; y = h.y; const same = mod(r - h.r, 12) === 0;
    if (thin(p) && thin(H) && p.id !== 'r_gable') { if (top || aim.y - h.y > H.top * .78) { y = h.y + H.top; if (same) [x, z] = [h.x, h.z]; } else { const e = Math.sign(u) || 1; [x, z] = same ? out(h, e * 2, 0) : out(h, e, -(Math.sign(n[2]) || 1)); } }
    else if (wide && thin(H)) { y = h.y + H.top; if (p.hv > .5) [x, z] = out(h, round(u, 1), v - (top ? Math.sign(into(h, x - Math.sin(aim.yaw), z - Math.cos(aim.yaw))[1] - v) || 1 : Math.sign(n[2]) || 1)); }
    else if (wide && p.hv > .5 && (H.cat === 'floor' || H.cat === 'roof') && p.cat === H.cat && H.hv > .5) { const e: [number, number] = Math.abs(u) > Math.abs(v) ? [Math.sign(u) * 2, 0] : [0, (Math.sign(v) || 1) * 2]; [x, z] = out(h, ...e); }
    else if (top || !n[0] && !n[2]) y = h.y + H.top; else if (p.grid === .5 && joins(p)) [x, z] = out(h, u + n[0] * Math.min(p.hu, .5), v + n[2] * Math.min(p.hv, .5)); else { [x, z] = out(h, u + n[0] * p.hv, v + n[2] * p.hv); y = Math.min(aim.y, Math.max(h.y, ground(x, z))); }
  }
  if (F) { const [u, v] = into({ x: F.x, z: F.z, r: base }, x, z), fp = pieceOf(F), off = (fp.grid === .5 ? .5 : 1), g = p.grid === .5 ? .5 : off; [x, z] = out({ x: F.x, z: F.z, r: base }, round(u, g), round(v, g)); if (!h) { const d = aim.y - F.y; y = Math.abs(d) < .8 ? F.y : F.y + round(d, .5); } }
  else { x = round(x, joins(p) ? .5 : .05); z = round(z, joins(p) ? .5 : .05); if (!h) { s.x = x; s.z = z; y = joins(p) || p.hu > 1.2 ? Math.max(...[[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => { const q = out(s, a * p.hu, b * p.hv); return ground(...q); })) - (wide ? .06 : .12) : ground(x, z) - .02; } }
  s.x = x; s.z = z; s.y = y + lift * .5; return open1(pack1(s));
}
/** The same thing twice in one place is a slip of the finger. */
export const taken = (L: readonly Set[], s: Set) => L.some(q => Math.abs(q.x - s.x) < .1 && Math.abs(q.y - s.y) < .1 && Math.abs(q.z - s.z) < .1 && (q.k === s.k ? mod(q.r - s.r, 12) === 0 || pieceOf(s).hu === pieceOf(s).hv && mod(q.r - s.r, 6) === 0 : pieceOf(q).cat === 'block' && pieceOf(s).cat === 'block'));
/** A row from the first place to this one; blocks fill the whole rectangle between. */
export function row(a: Set, b: Set, max: number): Set[] {
  const p = pieceOf(a), [u, v] = into(a, b.x, b.z), o: Set[] = []; if (p.cat === 'block' && p.hu === .5) { const nu = Math.min(11, Math.abs(Math.round(u))), nv = Math.min(11, Math.abs(Math.round(v))), nh = Math.min(7, Math.max(0, Math.round((b.y - a.y) / p.top))); for (let j = 0; j <= nh; j++) for (let i = 0; i <= nu; i++) for (let w = 0; w <= nv; w++) { if (nh && nu && nv && i && i < nu && w && w < nv) continue; const q = out(a, i * Math.sign(u), w * Math.sign(v)); o.push({ ...a, x: q[0], z: q[1], y: a.y + j * p.top }); } return o; }
  const along = Math.abs(u) >= Math.abs(v), d = along ? u : v, flat = p.cat === 'floor' && p.hv === 1 || p.cat === 'stair' && !along, step = p.cat === 'light' ? 4 : p.id === 'l_string' ? 3.9 : flat || p.id === 'r_slope' ? 2 : Math.max(p.id === 'a_bridge' ? 4 : 1, Math.round((along || p.cat === 'wall' || p.cat === 'fence' ? p.hu : p.hv) * 2)), r = !along && (p.cat === 'wall' || p.cat === 'fence') ? a.r + 6 : p.id === 'a_bridge' && along ? a.r + 6 : a.r, n = Math.min(max - 1, Math.floor(Math.abs(d) / step + .35)), turned = r !== a.r;
  if (p.cat === 'floor' && p.hv === 1) { const nu = Math.min(7, Math.round(Math.abs(u) / 2)), nv = Math.min(7, Math.round(Math.abs(v) / 2)); for (let i = 0; i <= nu; i++) for (let w = 0; w <= nv; w++) { const q = out(a, i * 2 * Math.sign(u), w * 2 * Math.sign(v)); o.push({ ...a, x: q[0], z: q[1] }); } return o; }
  for (let i = 0; i <= n; i++) { const e = (turned && p.hu === 1 && p.cat !== 'aid' ? 1 : 0), w = Math.sign(d) * (i * step + e), q = along ? out(a, w, 0) : out(a, turned ? (Math.sign(u) || 1) * -0 : 0, w); o.push({ ...a, x: q[0], z: q[1], r: mod(r, 24), y: a.y + (p.cat === 'stair' && !along ? -Math.sign(d) * i * (p.tread?.rise ?? 0) : 0) }); } return o;
}
/** The other half across a line through m in the direction r. */
export const mirror = (m: { x: number; z: number; r: number }, s: Set): Set => { const [u, v] = into(m, s.x, s.z), q = out(m, -u, v); return { ...s, x: q[0], z: q[1], r: mod(2 * m.r - s.r + (pieceOf(s).id === 'r_gable' ? 12 : 0), 24) }; };
export const draft = (id: string, at: Set): Set[] => (DRAFTS[id] as Draft).map(([n, x, y, z, r]) => { const q = out(at, x, z); return open1(pack1({ k: kindOf(n), x: q[0], y: at.y + y, z: q[1], r: at.r + r, c: 0 })); });
// ---------------------------------------------------------------- undo and redo, with everything paid given back
export interface Step { add: Set[]; del: Set[] }
export class Past {
  private back: Step[] = []; private fore: Step[] = [];
  push(s: Step) { this.back.push(s); if (this.back.length > 60) this.back.shift(); this.fore = []; }
  /** The step to apply now, already reversed. Its cost may be below zero: shards come back. */
  undo(): Step | null { const s = this.back.pop(); if (!s) return null; this.fore.push(s); return { add: s.del, del: s.add }; }
  redo(): Step | null { const s = this.fore.pop(); if (!s) return null; this.back.push(s); return s; }
  get can() { return [this.back.length > 0, this.fore.length > 0] as const; } clear() { this.back = []; this.fore = []; }
}
export const price = (s: Step) => costOf(s.add) - costOf(s.del);
export const same = (a: Set, b: Set) => a.k === b.k && a.r === b.r && Math.abs(a.x - b.x) < .03 && Math.abs(a.y - b.y) < .03 && Math.abs(a.z - b.z) < .03;
