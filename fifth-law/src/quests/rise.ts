import { type Give, STOCKS } from '../data/crews';
import { GROW_BY, HOUSES_PER, LOTS_OF, RISE_IDS, type RiseId, STEPS, TOWN_GAIN, workOf, WORKS, worksIn } from '../data/rise';
import type { Crews } from './crews';
/** The growth of the other lands. One optional block of the save; it goes on by itself and nothing in it is ever lost. */
export interface Land { /** growth from days */ p: number; built: string[]; work: { id: string; left: number } | null; /** steps the founder already heard about */ told: number }
export interface Rise { day: number; lands: Record<RiseId, Land>; /** what came home on the last morning */ last?: Give }
export const newRise = (day = 0): Rise => ({ day, lands: Object.fromEntries(RISE_IDS.map(id => [id, { p: 0, built: [], work: null, told: 0 }])) as unknown as Rise['lands'] });
const num = (v: any) => typeof v === 'number' && Number.isFinite(v) && v >= 0, obj = (v: any) => !!v && typeof v === 'object' && !Array.isArray(v);
export const validRise = (r: any): r is Rise => obj(r) && num(r.day) && obj(r.lands) && RISE_IDS.every(id => { const l = r.lands[id], own = (w: any) => worksIn(id).some(q => q.id === w); return obj(l) && num(l.p) && num(l.told) && Array.isArray(l.built) && l.built.every(own) && new Set(l.built).size === l.built.length && (l.work === null || (obj(l.work) && own(l.work.id) && num(l.work.left))); }) && (r.last === undefined || (obj(r.last) && Object.values(r.last).every(num)));
/** All the growth of a land; carts that arrived before count too. */
export const growth = (r: Rise, id: RiseId, carts: number) => r.lands[id].p + carts * GROW_BY.cart + r.lands[id].built.length * GROW_BY.work;
export const stepOf = (g: number) => { let l = 0; while (l < STEPS.length - 1 && g >= STEPS[l + 1]) l++; return l; };
export const houses = (step: number, id: RiseId) => Math.min(LOTS_OF[id].length, step * HOUSES_PER);
/** Part of the way to the next step, 0 to 1. */
export const part = (g: number) => { const s = stepOf(g); return s === STEPS.length - 1 ? 1 : (g - STEPS[s]) / (STEPS[s + 1] - STEPS[s]); };
export interface Store { c: Crews; stone: number }
/** What is missing before a great work may begin. */
export const short = (s: Store, id: string): Give => { const k = workOf(id).cost, o: Give = {}; for (const q of STOCKS) if (s.c.stock[q] < k[q]) o[q] = Math.ceil(k[q] - s.c.stock[q]); if (s.stone < k.stone) o.stone = Math.ceil(k.stone - s.stone); return o; };
/** Begins a great work and takes what it needs. The stone left over is returned, or null when it may not begin. */
export function start(r: Rise, s: Store, id: string): number | null { const w = workOf(id), l = r.lands[w.land]; if (l.work || l.built.includes(id) || Object.keys(short(s, id)).length) return null; for (const q of STOCKS) s.c.stock[q] -= w.cost[q]; l.work = { id, left: w.hours }; return s.stone - w.cost.stone; }
export interface RiseNews { k: 'built' | 'grew'; land: RiseId; id?: string; step?: number }
/** Hours of work and mornings that passed. Returns what is new and what the lands sent home. */
export function pass(r: Rise, h: number, day: number, carts: Record<RiseId, number>): { news: RiseNews[]; home: Give } {
  const news: RiseNews[] = [], home: Give = {}, add = (g: Give, n = 1) => { if (n) for (const [k, v] of Object.entries(g) as [keyof Give, number][]) home[k] = (home[k] ?? 0) + v * n; };
  for (const id of RISE_IDS) { const l = r.lands[id]; if (l.work) { l.work.left -= h; if (l.work.left <= 0) { l.built.push(l.work.id); news.push({ k: 'built', land: id, id: l.work.id }); l.work = null; } } }
  const days = Math.max(0, day - r.day); if (days) { r.day = day; for (const id of RISE_IDS) { const l = r.lands[id]; l.p += days * (GROW_BY.day + GROW_BY.daily * l.built.length); add(TOWN_GAIN[id], stepOf(growth(r, id, carts[id]))); for (const w of l.built) add(workOf(w).gain); } if (Object.keys(home).length) r.last = home; }
  for (const id of RISE_IDS) { const l = r.lands[id], s = stepOf(growth(r, id, carts[id])); if (s > l.told) { l.told = s; news.push({ k: 'grew', land: id, step: s }); } } return { news, home };
}
/** The work a land would like next, or null when it has them all. */
export const nextWork = (r: Rise, id: RiseId) => WORKS.find(w => w.land === id && !r.lands[id].built.includes(w.id)) ?? null;
