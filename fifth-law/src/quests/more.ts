import { ANSWERS, CARGO, CART_MAX, CART_UP, CUPS, DRILL_AT, MATTERS, ROAD_EVENTS, type RoadEvent, type Skill, SKILL_MAX, SKILLS, TACK, TACK_FOR, TACK_MAX, type Tack, TRIP, TRIP_FAR } from '../data/more';
import type { FarId } from '../world/far';
import { HEARTS, LAND_AT, LAND_MAX } from '../data/verdania';
/** The forest land, the horses' training, the carts and the founder's decisions. One optional block of the save. */
export interface Stud { /** drill points per skill */ pts: Record<Skill, number>; gear: Record<Tack, number> }
export interface Run { /** a far land; Verdania when missing */ to?: FarId; cargo: string; horse: number; /** hours on the way so far, and hours the whole way takes */ t: number; all: number; event: RoadEvent; /** share of the way where it waits for an answer */ at: number; answer: string | null; share: number; unloaded: boolean; /** hours it has stood waiting for a word */ idle?: number }
export interface More { hearts: string[]; /** friendship with the third dragon: 0 asleep, 1 has come down, 2 fed, 3 bonded */ trust: number; care: number; seen: boolean; goods: number; stud: Stud[]; wins: string[]; best: number; run: Run | null; cart: number; runs: number; matters: Record<string, string>; /** first day the next matter may come */ next: number }
export const newMore = (): More => ({ hearts: [], trust: 0, care: 0, seen: false, goods: 0, stud: [], wins: [], best: 0, run: null, cart: 0, runs: 0, matters: {}, next: 0 });
const num = (v: any) => typeof v === 'number' && Number.isFinite(v) && v >= 0, obj = (v: any) => !!v && typeof v === 'object' && !Array.isArray(v), nums = (v: any, K: readonly string[]) => obj(v) && K.every(k => num(v[k]));
const run = (r: any) => r === null || (obj(r) && CARGO.some(c => c.id === r.cargo) && num(r.horse) && num(r.t) && num(r.all) && r.all > 0 && (ROAD_EVENTS as readonly string[]).includes(r.event) && num(r.at) && (r.answer === null || typeof r.answer === 'string') && num(r.share) && typeof r.unloaded === 'boolean' && (r.idle === undefined || num(r.idle)) && (r.to === undefined || r.to === CARGO.find(c => c.id === r.cargo)!.to));
export const validMore = (m: any): m is More => obj(m) && Array.isArray(m.hearts) && m.hearts.every((h: any) => HEARTS.some(x => x.id === h)) && num(m.trust) && m.trust <= 3 && num(m.care) && typeof m.seen === 'boolean' && num(m.goods) && Array.isArray(m.stud) && m.stud.every((s: any) => obj(s) && nums(s.pts, SKILLS) && nums(s.gear, TACK)) && Array.isArray(m.wins) && m.wins.every((w: any) => CUPS.some(c => c.id === w)) && num(m.best) && run(m.run) && num(m.cart) && num(m.runs) && obj(m.matters) && Object.entries(m.matters).every(([k, v]) => MATTERS.some(x => x.id === k && x.ways.some(w => w.id === v))) && num(m.next);
// ---- the forest ----
/** Wakes a heart. True when it was asleep until now. */
export const wake = (m: More, id: string) => { if (m.hearts.includes(id) || !HEARTS.some(h => h.id === id)) return false; m.hearts.push(id); return true; };
export const awake = (m: More) => m.hearts.length >= HEARTS.length;
export const landLevel = (m: More) => { let l = 0; while (l < LAND_MAX && m.goods >= LAND_AT[l + 1]) l++; return l; };
// ---- horses ----
export const stud = (m: More, i: number): Stud => { while (m.stud.length <= i) m.stud.push({ pts: { speed: 0, turn: 0, jump: 0 }, gear: { shoes: 0, bridle: 0, saddle: 0 } }); return m.stud[i]; };
/** Step reached by drills alone. */
export const trained = (s: Stud, k: Skill) => { let l = 0; while (l < SKILL_MAX && s.pts[k] >= DRILL_AT[l + 1]) l++; return l; };
/** Drills and gear together. */
export const skill = (s: Stud, k: Skill) => trained(s, k) + s.gear[TACK.find(t => TACK_FOR[t] === k)!];
export const drill = (s: Stud, k: Skill, n: number) => { const a = trained(s, k); s.pts[k] = Math.min(DRILL_AT[SKILL_MAX], s.pts[k] + n); return trained(s, k) > a; };
export const fit = (s: Stud, k: Tack) => { if (s.gear[k] >= TACK_MAX) return false; s.gear[k]++; return true; };
/** What training does under the saddle: top speed, turning and leap, as factors. */
export const ride = (s: Stud) => ({ speed: 1 + .035 * skill(s, 'speed'), turn: 1 + .07 * skill(s, 'turn'), jump: 1 + .05 * skill(s, 'jump') });
export const cupOpen = (m: More, id: string) => { const c = CUPS.find(x => x.id === id)!; return m.wins.length >= c.after; };
/** Records a race. Returns the prize. */
export const placed = (m: More, id: string, place: number, sec: number) => { const c = CUPS.find(x => x.id === id)!, first = place === 0 && !m.wins.includes(id); if (first) m.wins.push(id); const best = !m.best || sec < m.best; if (best) m.best = Math.round(sec * 100) / 100; return { pay: place < 3 ? (place === 0 && !first ? c.pay[1] : c.pay[place]) : 0, first, best }; };
// ---- carts ----
export const send = (m: More, cargo: string, horse: number, r: () => number = Math.random): boolean => { if (m.run || !CARGO.some(c => c.id === cargo)) return false; const to = CARGO.find(c => c.id === cargo)!.to, E = to ? ROAD_EVENTS.slice(1) : ROAD_EVENTS; m.run = { cargo, horse, t: 0, all: (to ? TRIP_FAR : TRIP) * 2, event: E[Math.floor(r() * E.length) % E.length], at: to ? .07 + r() * .06 : .16 + r() * .22, answer: null, share: 1, unloaded: false }; if (to) m.run.to = to; return true; };
/** Share of the round trip, 0 to 1; the far end is at one half. */
export const along = (r: Run) => Math.min(1, r.t / r.all);
/** Waiting at the side of the road for a word. */
export const asks = (r: Run | null) => !!r && r.answer === null && along(r) >= r.at - 1e-9;
export const answer = (m: More, id: string) => { const r = m.run; if (!r || !asks(r)) return null; const a = ANSWERS[r.event].find(x => x.id === id); if (!a) return null; r.answer = id; const k = along(r); r.all += a.hours; r.t = k * r.all; r.share = a.pay; return a; };
/** Hours pass on the road. 'there' when the load reaches the forest, 'home' once, when the cart is back. A cart that asked and heard nothing for a day decides by itself: carefully. */
export const roll = (m: More, h: number, /** a load for a far land is set down here */ far?: (to: FarId) => void): 'there' | 'home' | null => { const r = m.run; if (!r || along(r) >= 1) return null; let left = h * (1 + .15 * m.cart); if (r.answer === null) { const stop = r.at * r.all - r.t; if (left <= stop) { r.t += left; return null; } left -= Math.max(0, stop); r.t = r.at * r.all; const more = 24 - (r.idle ?? 0); if (left < more) { r.idle = (r.idle ?? 0) + left; return null; } left -= more; r.idle = 0; answer(m, ANSWERS[r.event][0].id); } r.t += left; if (!r.unloaded && along(r) >= .5) { r.unloaded = true; if (r.to) far?.(r.to); else m.goods++; m.runs++; if (along(r) < 1) return 'there'; } if (along(r) >= 1) return 'home'; return null; };
export const collect = (m: More): number => { const r = m.run; if (!r || along(r) < 1) return 0; const c = CARGO.find(x => x.id === r.cargo)!; m.run = null; return Math.round((c.pay + c.cost) * r.share * (1 + .25 * m.cart)); };
export const betterCart = (m: More) => (m.cart < CART_MAX ? CART_UP[m.cart] : 0);
// ---- decisions ----
export const nextMatter = (m: More, stage: number, land: boolean, day: number) => (day < m.next ? null : MATTERS.find(x => !!x.land === land && !m.matters[x.id] && x.stage <= stage) ?? null);
export const decide = (m: More, id: string, way: string, day: number) => { const x = MATTERS.find(q => q.id === id), w = x?.ways.find(q => q.id === way); if (!x || !w || m.matters[id]) return null; m.matters[id] = way; m.next = day + 1; return w; };
