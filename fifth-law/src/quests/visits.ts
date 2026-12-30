import { AREAS, BOND_MAX, BOND_STEP, EVERY, HEART_MAX, HOME_LOTS, PARTIES, type Party, type Stop, STOPS, WALK } from '../data/visits';
import { MOVE_IN, TENANTS } from '../data/land';
import { type Table, validTable } from './dinner';
import { homes, isPlot, type Land, plotId } from './land';
import type { Settle } from './settle';
import { settleIn, stands, start } from './settle';
/** Hosting visitors and making room for those who stay. One optional block of the save; nothing in it is ever lost. */
export interface Visits { next: number; n: number; host: { id: string; stops: string[]; to: string | null; likes: number } | null; /** friendship points with each land */ bonds: Record<string, number>; homes: Record<string, string>; hearts: Record<string, { n: number; day: number }>; /** dinners */ table?: Table }
export const newVisits = (): Visits => ({ next: 0, n: 0, host: null, bonds: {}, homes: {}, hearts: {} });
const num = (v: any) => typeof v === 'number' && Number.isFinite(v) && v >= 0, obj = (v: any) => !!v && typeof v === 'object' && !Array.isArray(v), land = (k: string) => PARTIES.some(p => p.id === k), stop = (k: any) => STOPS.some(s => s.id === k);
export const validVisits = (v: any): v is Visits => obj(v) && (v.table === undefined || validTable(v.table)) && num(v.next) && num(v.n) && (v.host === null || (obj(v.host) && land(v.host.id) && Array.isArray(v.host.stops) && v.host.stops.every(stop) && (v.host.to === null || stop(v.host.to)) && num(v.host.likes))) && obj(v.bonds) && Object.entries(v.bonds).every(([k, n]) => land(k) && num(n)) && obj(v.homes) && Object.values(v.homes).every((l: any) => HOME_LOTS.includes(l) || (typeof l === 'string' && isPlot(l))) && obj(v.hearts) && Object.values(v.hearts).every((h: any) => obj(h) && num(h.n) && h.n <= HEART_MAX && num(h.day));
// ---------------------------------------------------------------- visitors
export const party = (id: string) => PARTIES.find(p => p.id === id)!;
/** Who is at the gate today: every land in turn. */
export const atGate = (v: Visits, day: number): Party | null => (v.host ? party(v.host.id) : day >= v.next ? PARTIES[v.n % PARTIES.length] : null);
export const greet = (v: Visits, day: number) => { const p = atGate(v, day); if (!p || v.host) return null; v.host = { id: p.id, stops: [], to: null, likes: 0 }; return p; };
/** Three places to choose from: at least one of them is a good guess. */
export function options(v: Visits, s: Settle): Stop[] {
  const h = v.host; if (!h) return []; const p = party(h.id), all = STOPS.filter(x => !h.stops.includes(x.id) && (!x.lot || stands(s, x.lot))), k = v.n * 3 + h.stops.length, good = all.filter(x => x.tags.some(t => p.likes.includes(t))), out: Stop[] = []; if (good.length) out.push(good[k % good.length]);
  for (let i = 0; i < all.length && out.length < 3; i++) { const x = all[(k * 5 + i * 3 + 1) % all.length]; if (!out.includes(x)) out.push(x); } for (const x of all) if (out.length < 3 && !out.includes(x)) out.push(x); return out.sort((a, b) => a.id.localeCompare(b.id));
}
export const head = (v: Visits, id: string) => { if (!v.host || v.host.to || v.host.stops.includes(id)) return false; v.host.to = id; return true; };
/** They have arrived. How much this place pleases them: 0, 1 or 2. */
export const arrive = (v: Visits) => { const h = v.host, x = STOPS.find(q => q.id === h?.to); if (!h || !x) return 0; const n = Math.min(2, x.tags.filter(t => party(h.id).likes.includes(t)).length); h.stops.push(x.id); h.to = null; h.likes += n; return n; };
export const shown = (v: Visits) => !!v.host && v.host.stops.length >= WALK;
export const level = (v: Visits, id: string) => Math.min(BOND_MAX, Math.floor((v.bonds[id] ?? 0) / BOND_STEP));
/** Farewell. A visit always helps; a well chosen one helps more. At the second step of friendship someone would like to stay. */
export function part(v: Visits, day: number, folk: readonly string[]) { const h = v.host; if (!h || !shown(v)) return null; const was = level(v, h.id); v.bonds[h.id] = (v.bonds[h.id] ?? 0) + 1 + h.likes; const now = level(v, h.id), stay = now >= 2 ? party(h.id).two[now >= 4 ? 1 : 0].id : null; v.host = null; v.n++; v.next = day + EVERY; return { id: h.id, likes: h.likes, up: now > was ? now : 0, pay: 8 + 4 * h.likes + 3 * now, stay: stay && !folk.includes(stay) ? stay : null }; }
// ---------------------------------------------------------------- homes
const lived = (v: Visits, lot: string) => Object.values(v.homes).includes(lot);
export const living = (v: Visits, lot: string) => Object.keys(v.homes).filter(k => v.homes[k] === lot);
/** Flats on the new land that wait for a family. */
export const flats = (v: Visits, l: Land) => homes(l).flatMap(h => Array.from({ length: Math.max(0, h.flats - living(v, h.id).length) }, () => h.id));
/** Whoever lost a home or shares one moves into a free flat. Returns who did. */
export function spread(v: Visits, s: Settle, l: Land): string[] {
  const out: string[] = [], on = l.move?.what, has = new Set(l.areas.flatMap(a => a.lots.flatMap((h, i) => (h ? [plotId(a.id, i)] : [])))); for (const [id, h] of Object.entries(v.homes)) if (isPlot(h) && !has.has(h) && h !== on) { delete v.homes[id]; const f = flats(v, l)[0], n = HOME_LOTS.filter(x => x in s.lots); if (f) { v.homes[id] = f; out.push(id); } else if (n.length) v.homes[id] = n[Object.keys(v.homes).length % n.length]; }
  for (const lot of HOME_LOTS) for (const id of living(v, lot).slice(1)) { const f = flats(v, l)[0]; if (!f) return out; v.homes[id] = f; out.push(id); } return out;
}
/** New families for the flats that are left, a few every day, each with a part to play. */
export function arrivals(v: Visits, s: Settle, l: Land, day: number): string[] { if (l.next > day || l.came >= TENANTS.length || homeless(v, s)) return []; const F = flats(v, l).slice(0, MOVE_IN), out: string[] = []; for (const f of F) { const w = TENANTS[l.came]; if (!w) break; l.came++; settleIn(s, w.id); v.homes[w.id] = f; out.push(w.id); } if (out.length) l.next = day + 1; return out; }
/** Residents of older saves move into the houses that already stand. */
export function movein(v: Visits, s: Settle) { for (const id of s.folk) if (!v.homes[id]) { const l = HOME_LOTS.find(x => x in s.lots && !lived(v, x)); if (l) v.homes[id] = l; } }
export const homeless = (v: Visits, s: Settle) => s.folk.find(id => !v.homes[id]) ?? null;
/** One free plot in each neighbourhood. */
export const plots = (v: Visits, s: Settle) => AREAS.map(a => ({ id: a.id, lot: a.lots.find(l => !(l in s.lots) && !lived(v, l)) })).filter((x): x is { id: string; lot: string } => !!x.lot);
/** A home is chosen. Without a free plot the newcomer shares a house with a neighbour. */
export function settleAt(v: Visits, s: Settle, id: string, lot?: string): string | null { if (lot && isPlot(lot)) { v.homes[id] = lot; return null; } if (lot && !(lot in s.lots) && HOME_LOTS.includes(lot)) { start(s, lot); v.homes[id] = lot; return lot; } const n = Object.keys(v.homes).length, shared = HOME_LOTS.filter(l => l in s.lots); if (!shared.length) return null; v.homes[id] = shared[n % shared.length]; return null; }
export type Kindness = 'gift' | 'tea' | 'help'; export const GIFT_COST = 4;
/** One kindness a day to each neighbour. Returns the hearts gained. */
export function kind(v: Visits, id: string, k: Kindness, day: number) { const h = (v.hearts[id] ??= { n: 0, day: 0 }); if (h.day === day + 1) return 0; h.day = day + 1; const was = h.n; h.n = Math.min(HEART_MAX, h.n + (k === 'gift' ? 2 : 1)); return h.n - was; }
export const kindToday = (v: Visits, id: string, day: number) => v.hearts[id]?.day === day + 1;
export const hearts = (v: Visits, id: string) => v.hearts[id]?.n ?? 0;
