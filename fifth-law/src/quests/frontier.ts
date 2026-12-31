import type { Wide } from './wide';
import type { Rise } from './rise';
import type { Dig } from './dig';
import type { Emblem } from './emblem';
import type { Orders } from './orders';
import type { Agenda } from './agenda';
import type { Land } from './land';
import type { Crews } from './crews';
import type { Craft } from './craft';
import type { Brood } from './brood';
import type { Kin } from './kin';
import type { Visits } from './visits';
import type { Pocket } from './pocket';
import { BED_N, FIRST } from '../data/garden';
import { FIRST_PARTS, FISH, HORSE_MAX, plant, type Plant, PLANTS, WEAVE_MAX, WEAVE_STEPS } from '../data/frontier';
import type { Settle } from './settle';
import type { Life } from './life';
import type { More } from './more';
/** What the founder has in the open world. Pure logic, saved inside the journey. */
export interface Horse { coat: number; name: number; care: number }
export interface Weave { /** index into WEAVE_ELEMENTS */ e: number; /** x, y, z of every step, in decimetres */ p: number[]; dome: boolean }
export interface Bed { plant: string | null; /** hours grown */ h: number }
export interface Sword { blade: string; guard: string; core: string; stars: number }
export interface FrontState { /** the far lands and the animals that came home; missing until the first visit */ wide?: Wide; /** how the other lands grow */ rise?: Rise; day: number; horses: Horse[]; mount: number; rod: boolean; fish: Record<string, number>; lures: number; weaves: Weave[]; ship: [number, number, number, number] | null; beds: Bed[]; cabin: Bed; parts: string[]; sword: Sword | null; met: Record<string, number>; feasts: string[]; called: number; /** the sign of both towns; missing until one is drawn */ emblem?: Emblem; /** the old giant under the cliff */ dig?: Dig; /** what the founder is on, and decided alone; missing in older saves */ agenda?: Agenda; /** the growing town; missing in older saves */ settle?: Settle; /** the quiet life around the town; missing in older saves */ life?: Life; /** the forest land, races, carts and decisions; missing in older saves */ more?: More; /** visitors, homes and neighbours; missing in older saves */ visits?: Visits; /** the folding house; missing in older saves */ pocket?: Pocket; /** the teams of the village; missing in older saves */ crews?: Crews; /** friendship of the twin towns; missing in older saves */ kin?: Kin; /** what the founder has built; missing in older saves */ craft?: Craft; brood?: Brood; /** prepared land and what is built on it; missing in older saves */ land?: Land; /** what the teams were told to bring */ orders?: Orders }
/** The garden has more beds now; a save may hold the four of old. */
export const BEDS = BED_N, OLD_BEDS = 4;
export const newFront = (): FrontState => ({ day: 1, horses: [], mount: 0, rod: false, fish: {}, lures: 1, weaves: [], ship: null, beds: FIRST.map((id, i) => ({ plant: id, h: plant(id)!.hours * (.3 + .7 * ((i * .37) % 1)) })), cabin: { plant: null, h: 0 }, parts: [...FIRST_PARTS], sword: null, met: {}, feasts: [], called: -1 });
const num = (v: any) => typeof v === 'number' && Number.isFinite(v), strs = (v: any) => Array.isArray(v) && v.every((x: any) => typeof x === 'string'), nums = (v: any) => !!v && typeof v === 'object' && Object.values(v).every(num), bed = (b: any) => !!b && num(b.h) && (b.plant === null || !!plant(b.plant));
export const validFront = (f: any): f is FrontState => !!f && num(f.day) && Array.isArray(f.horses) && f.horses.length <= HORSE_MAX && f.horses.every((h: any) => h && num(h.coat) && num(h.name) && num(h.care)) && num(f.mount) && typeof f.rod === 'boolean' && nums(f.fish) && num(f.lures) && Array.isArray(f.weaves) && f.weaves.length <= WEAVE_MAX && f.weaves.every((w: any) => w && num(w.e) && w.e >= 0 && w.e < 4 && typeof w.dome === 'boolean' && Array.isArray(w.p) && w.p.length % 3 === 0 && w.p.length >= 6 && w.p.length <= WEAVE_STEPS * 3 && w.p.every(num))
  && (f.ship === null || (Array.isArray(f.ship) && f.ship.length === 4 && f.ship.every(num))) && Array.isArray(f.beds) && (f.beds.length === BEDS || f.beds.length === OLD_BEDS) && f.beds.every(bed) && bed(f.cabin) && strs(f.parts) && (f.sword === null || (typeof f.sword.blade === 'string' && typeof f.sword.guard === 'string' && typeof f.sword.core === 'string' && num(f.sword.stars))) && nums(f.met) && strs(f.feasts) && num(f.called);
/** 0 seed, 1 sprout, 2 young, 3 ripe. */
export const stage = (b: Bed) => { const p = plant(b.plant); if (!p) return -1; const k = b.h / p.hours; return k >= 1 ? 3 : k >= .55 ? 2 : k >= .18 ? 1 : 0; };
export const grow = (b: Bed, h: number) => { if (b.plant) b.h = Math.min(b.h + h, (plant(b.plant)?.hours ?? 0) + 48); };
export const harvest = (b: Bed): Plant | null => { if (stage(b) !== 3) return null; const p = plant(b.plant)!; b.plant = null; b.h = 0; return p; };
export const sow = (b: Bed, id: string) => { if (b.plant || !PLANTS.some(p => p.id === id)) return false; b.plant = id; b.h = 0; return true; };
/** Records a catch. first = a new kind, best = a new personal size. */
export const landFish = (s: FrontState, id: string, cm: number) => { const old = s.fish[id] ?? 0; if (cm > old) s.fish[id] = cm; return { first: !old, best: cm > old, legend: !!FISH.find(f => f.id === id)?.legend }; };
export type V = [number, number, number];
const STEP = 1.5, RISE = .8;
/** Turns a trail of positions into evenly spaced steps that a person can walk: 1.5 m apart, never steeper than about 28 degrees. */
export function lay(trail: V[], ground: (x: number, z: number) => number): V[] {
  const out: V[] = []; let need = 0; for (let i = 0; i < trail.length; i++) { if (!i) { out.push([...trail[0]]); need = STEP; continue; } const a = trail[i - 1], b = trail[i], l = Math.hypot(b[0] - a[0], b[2] - a[2]); if (l < 1e-4) continue; let at = 0; while (l - at >= need && out.length < WEAVE_STEPS) { at += need; const k = at / l; out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]); need = STEP; } need -= l - at; }
  if (out.length < 2) return []; const floor = out.map(p => ground(p[0], p[2]) + .1), y = out.map((p, i) => Math.max(p[1], floor[i]));
  for (let k = 0; k < 3; k++) { for (let i = 1; i < y.length - 1; i++) y[i] = (y[i - 1] + y[i] * 2 + y[i + 1]) / 4; }
  // the first step stays where it was; each next one follows the trail as steeply as a person can still walk
  for (let i = 1; i < y.length; i++) y[i] = Math.max(floor[i], Math.min(y[i - 1] + RISE, Math.max(y[i - 1] - RISE, y[i])));
  return out.map((p, i) => [p[0], y[i], p[2]]);
}
/** A trail that comes back to where it began. */
export const closed = (L: V[]) => L.length >= 14 && Math.hypot(L[0][0] - L[L.length - 1][0], L[0][2] - L[L.length - 1][2]) < 4.2;
export const middle = (L: V[]): V => { const n = L.length; return [L.reduce((s, p) => s + p[0], 0) / n, L.reduce((s, p) => s + p[1], 0) / n, L.reduce((s, p) => s + p[2], 0) / n]; };
export const packWeave = (e: number, L: V[]): Weave => ({ e, p: L.flatMap(p => p.map(v => Math.round(v * 10))), dome: closed(L) });
export const steps = (w: Weave): V[] => { const o: V[] = []; for (let i = 0; i < w.p.length; i += 3) o.push([w.p[i] / 10, w.p[i + 1] / 10, w.p[i + 2] / 10]); return o; };
/** Height of a woven path under a point, below the limit; null beside it. */
export function treadAt(L: V[], x: number, z: number, top: number, half = 1.0): { y: number; i: number } | null {
  let best: { y: number; i: number } | null = null; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1], dx = b[0] - a[0], dz = b[2] - a[2], q = dx * dx + dz * dz || 1; let k = ((x - a[0]) * dx + (z - a[2]) * dz) / q; const e = .5; if (k < (i ? -.12 : -e) || k > (i < L.length - 2 ? 1.12 : 1 + e)) continue; k = Math.max(0, Math.min(1, k)); if (Math.hypot(x - a[0] - dx * k, z - a[2] - dz * k) > half + (k === 0 || k === 1 ? .4 : 0)) continue; const y = a[1] + (b[1] - a[1]) * k; if (y <= top && (!best || y > best.y)) best = { y, i }; } return best;
}
