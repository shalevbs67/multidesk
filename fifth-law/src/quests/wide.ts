import { BEST, JOBS, type JobId, LAND_IDS, LEVEL_AT, LEVEL_POW, LIFT, LIFT_MAX, PET_NAMES, RATE, SPECIES, TAMES, type Tame } from '../data/lands';
import { LAND_AT, LAND_MAX } from '../data/verdania';
import type { FarId } from '../world/far';
/** The far lands and the animals that came home from them. One optional block of the save. */
export interface Helper { kind: Tame; name: number; job: JobId | null; /** hours worked so far */ h: number; /** part of the next piece of work */ part: number; /** a place of its own that the founder pointed at, instead of the paddock */ at?: [number, number] }
export interface Wide { seen: FarId[]; stones: Record<FarId, number>; goods: Record<FarId, number>; beasts: Helper[]; /** day each stone was last picked, by land and place */ took: Record<string, number>; /** animal that comes when called */ last: number }
const zero = (): Record<FarId, number> => ({ solmara: 0, frostveil: 0, nympha: 0 });
export const newWide = (): Wide => ({ seen: [], stones: zero(), goods: zero(), beasts: [], took: {}, last: 0 });
const num = (v: any) => typeof v === 'number' && Number.isFinite(v) && v >= 0, obj = (v: any) => !!v && typeof v === 'object' && !Array.isArray(v), each = (v: any) => obj(v) && LAND_IDS.every(k => num(v[k]));
export const validWide = (w: any): w is Wide => obj(w) && Array.isArray(w.seen) && w.seen.every((x: any) => LAND_IDS.includes(x)) && each(w.stones) && each(w.goods) && Array.isArray(w.beasts) && w.beasts.length <= TAMES.length && new Set(w.beasts.map((b: any) => b?.kind)).size === w.beasts.length && w.beasts.every((b: any) => obj(b) && TAMES.includes(b.kind) && Number.isInteger(b.name) && b.name >= 0 && b.name < PET_NAMES.length && (b.job === null || (JOBS.includes(b.job) && SPECIES[b.kind as Tame].jobs.includes(b.job))) && num(b.h) && num(b.part) && (b.at === undefined || (Array.isArray(b.at) && b.at.length === 2 && b.at.every((v: any) => Number.isFinite(v) && Math.abs(v) < 400)))) && obj(w.took) && Object.values(w.took).every(num) && num(w.last);
export const STONE_MAX = 40;
export const owns = (w: Wide, k: Tame) => w.beasts.find(b => b.kind === k) ?? null;
/** What an animal wants in the open hand: a stone of its land, or nectar for the ones of the old lands. */
export const priceOf = (k: Tame): FarId | 'nectar' => SPECIES[k].land ?? 'nectar';
export function adopt(w: Wide, k: Tame, name: number): Helper | null { if (owns(w, k)) return null; const b: Helper = { kind: k, name, job: null, h: 0, part: 0 }; w.beasts.push(b); return b; }
export const level = (b: Helper) => { let l = 0; while (l < LEVEL_AT.length - 1 && b.h >= LEVEL_AT[l + 1]) l++; return l; };
/** How good it is at its work: 1 is plain. */
export const power = (b: Helper, job: JobId | null = b.job) => (!job || !SPECIES[b.kind].jobs.includes(job) ? 0 : LEVEL_POW[level(b)] * (SPECIES[b.kind].jobs[0] === job ? BEST : 1));
export const assign = (b: Helper, job: JobId | null) => { if (job && !SPECIES[b.kind].jobs.includes(job)) return false; if (b.job !== job) b.part = 0; b.job = job; return true; };
/** Share added to carts, roads, the garden and building sites. */
export const lift = (w: Wide | undefined, j: keyof typeof LIFT) => (w ? Math.min(LIFT_MAX, w.beasts.reduce((n, b) => n + (b.job === j ? power(b) * LIFT[j] : 0), 0)) : 0);
export const guarded = (w: Wide | undefined) => !!w?.beasts.some(b => b.job === 'guard');
export type Yield = Record<keyof typeof RATE, number>;
/** Hours of work: whole pieces that are ready now. Those who only lift others gather experience. */
export function labour(w: Wide, h: number): Yield { const o: Yield = { wood: 0, stone: 0, food: 0, cloth: 0, scout: 0 }; for (const b of w.beasts) { if (!b.job) continue; if (b.job in RATE) { const k = b.job as keyof Yield; b.part += power(b) * RATE[k] * h / 24; const n = Math.floor(b.part + 1e-9); b.part = Math.max(0, b.part - n); o[k] += n; } b.h += h; } return o; }
/** A stone found by scouts goes to the land the founder has least of. */
export function found(w: Wide, n: number) { for (let i = 0; i < n; i++) { const k = LAND_IDS.reduce((a, b) => (w.stones[b] < w.stones[a] ? b : a)); w.stones[k] = Math.min(STONE_MAX, w.stones[k] + 1); } }
export function pick(w: Wide, land: FarId, i: number, day: number) { const k = land + i; if (w.took[k] === day) return false; w.took[k] = day; w.stones[land] = Math.min(STONE_MAX, w.stones[land] + 1); return true; }
export const tradeLevel = (w: Wide, id: FarId) => { let l = 0; while (l < LAND_MAX && w.goods[id] >= LAND_AT[l + 1]) l++; return l; };
export const teach = (w: Wide, b: Helper) => { const p = priceOf(b.kind), k = p === 'nectar' ? LAND_IDS.find(x => w.stones[x] > 0) : p; if (!k || w.stones[k] < 1 || level(b) >= LEVEL_AT.length - 1) return false; w.stones[k]--; b.h += 24; return true; };
