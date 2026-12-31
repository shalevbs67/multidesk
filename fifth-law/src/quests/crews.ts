import { AWAY, BREAKS, cornerSpots, FINDS, FREIGHT, type Freight, type Give, GROUND, GROVE, GROW, HULLS, type Hull, LAMPS, NOOKS, PROJECTS, project, type Project, QUARRELS, STOCK_BIG, STOCK_MAX, STOCKS, type Stock, type Spot, TEAMS, type Team, team } from '../data/crews';
import { tenant } from '../data/land';
/** Everybody's useful part in the village. One optional block of the save. The teams go on by themselves; the founder may change anything at any time, and nothing is ever lost. */
export interface Work { id: string; at: Spot | null; /** hours left; not begun while something is missing */ left: number; begun: boolean; paused: boolean; /** hours since the last question */ wait: number }
export interface Sail { id: string; state: 'build' | 'home' | 'sea'; left: number; begun: boolean; load: Freight }
export interface Crews {
  way: Record<string, number>; /** choices of the founder stay until the founder changes them */ kept: string[]; rest: string[]; /** who belongs to which team, when it is not the usual one */ who: Record<string, string>;
  stock: Record<Stock, number>; gifts: { shards: number; nectar: number; lure: number }; /** the teams choose when the founder is silent for a day */ auto: boolean;
  ideas: string[]; next: number; work: Work | null; built: Record<string, Spot>; nooks: number[]; lamps: number; trees: { at: number; kind: number; h: number }[]; broken: { at: number; left: number } | null; fixNext: number;
  ships: Sail[]; trip: { kind: 'explore' | 'trader'; way: string; left: number }[]; finds: string[]; seen: string[]; quarrel: { n: number; day: number } | null; said: number; day: number; log: { d: number; k: string; n?: string }[];
  /** things the founder bought for the garden and where they stand */ yard?: { id: string; at: Spot | null }[]; /** what each team brought on its last working morning */ made?: Record<string, { d: number; g: Give }>;
}
export const newCrews = (): Crews => ({ way: {}, kept: [], rest: [], who: {}, stock: { wood: 14, food: 8, cloth: 4 }, gifts: { shards: 0, nectar: 0, lure: 0 }, auto: true, ideas: [], next: 0, work: null, built: {}, nooks: [], lamps: 0, trees: [], broken: null, fixNext: 1, ships: [], trip: [], finds: [], seen: [], quarrel: null, said: 0, day: 0, log: [] });
const num = (v: any): v is number => typeof v === 'number' && Number.isFinite(v), pos = (v: any) => num(v) && v >= 0, obj = (v: any) => !!v && typeof v === 'object' && !Array.isArray(v), strs = (v: any) => Array.isArray(v) && v.every(x => typeof x === 'string'), spot = (v: any) => Array.isArray(v) && v.length === 3 && v.every(num), known = (k: any) => PROJECTS.some(p => p.id === k), tm = (k: any) => TEAMS.some(t => t.id === k);
export const validCrews = (c: any): c is Crews => obj(c) && obj(c.way) && Object.entries(c.way).every(([k, n]: any) => tm(k) && [0, 1, 2].includes(n)) && strs(c.kept) && strs(c.rest) && obj(c.who) && Object.values(c.who).every(tm) && obj(c.stock) && STOCKS.every(k => pos(c.stock[k])) && obj(c.gifts) && ['shards', 'nectar', 'lure'].every(k => pos(c.gifts[k])) && typeof c.auto === 'boolean' && Array.isArray(c.ideas) && c.ideas.every(known) && num(c.next)
  && (c.work === null || (obj(c.work) && known(c.work.id) && (c.work.at === null || spot(c.work.at)) && pos(c.work.left) && typeof c.work.begun === 'boolean' && typeof c.work.paused === 'boolean' && pos(c.work.wait))) && obj(c.built) && Object.entries(c.built).every(([k, v]) => known(k) && spot(v)) && Array.isArray(c.nooks) && c.nooks.length <= NOOKS.length && c.nooks.every((n: any) => [0, 1, 2].includes(n)) && pos(c.lamps) && c.lamps <= LAMPS
  && Array.isArray(c.trees) && c.trees.every((x: any) => obj(x) && pos(x.at) && x.at < GROVE.length && [0, 1, 2].includes(x.kind) && pos(x.h)) && (c.broken === null || (obj(c.broken) && pos(c.broken.at) && c.broken.at < BREAKS.length && pos(c.broken.left))) && num(c.fixNext) && Array.isArray(c.ships) && c.ships.every((s: any) => obj(s) && HULLS.some(h => h.id === s.id) && ['build', 'home', 'sea'].includes(s.state) && pos(s.left) && typeof s.begun === 'boolean' && FREIGHT.includes(s.load))
  && Array.isArray(c.trip) && c.trip.every((x: any) => obj(x) && ['explore', 'trader'].includes(x.kind) && typeof x.way === 'string' && pos(x.left)) && Array.isArray(c.finds) && c.finds.every((f: any) => FINDS.some(q => q.id === f)) && strs(c.seen) && (c.quarrel === null || (obj(c.quarrel) && pos(c.quarrel.n) && c.quarrel.n < QUARRELS && num(c.quarrel.day))) && num(c.said) && num(c.day) && Array.isArray(c.log) && c.log.every((l: any) => obj(l) && num(l.d) && typeof l.k === 'string')
  && (c.yard === undefined || (Array.isArray(c.yard) && c.yard.every((y: any) => obj(y) && typeof y.id === 'string' && (y.at === null || spot(y.at))))) && (c.made === undefined || (obj(c.made) && Object.values(c.made).every((m: any) => obj(m) && num(m.d) && obj(m.g) && Object.values(m.g).every(pos))));
// ---------------------------------------------------------------- people
const fits = (t: Team, id: string) => !!t.fit?.includes(id) || tenant(id)?.team === t.id;
/** The team of a townsperson or newcomer. */
export function teamOf(c: Crews, id: string): string { if (c.who[id]) return c.who[id]; const l = TEAMS.find(t => t.lead === id) ?? TEAMS.find(t => fits(t, id)); if (l) return l.id; let n = 0; for (const q of id) n = (n * 31 + q.charCodeAt(0)) >>> 0; return TEAMS[n % TEAMS.length].id; }
export const LEADS = TEAMS.flatMap(t => (t.lead ? [t.lead] : []));
export const members = (c: Crews, id: string, folk: readonly string[]) => [...LEADS, ...folk].filter(p => teamOf(c, p) === id);
/** Hands at work: members, and the people who came with the team's own building. */
export const hands = (c: Crews, id: string, folk: readonly string[]) => { const t = team(id); return members(c, id, folk).length + (t.at && c.built[t.at] ? (id === 'fish' ? 3 : 1) : 0); };
export const active = (c: Crews, id: string, folk: readonly string[]) => !c.rest.includes(id) && hands(c, id, folk) > 0;
export const way = (c: Crews, id: string) => team(id).ways[c.way[id] ?? 0];
/** The founder's word: it stays. */
export const setWay = (c: Crews, id: string, i: number) => { c.way[id] = i; if (!c.kept.includes(id)) c.kept.push(id); };
export const setTeam = (c: Crews, who: string, id: string) => { if (tm(id)) c.who[who] = id; };
export const pause = (c: Crews, id: string) => { const i = c.rest.indexOf(id); if (i < 0) c.rest.push(id); else c.rest.splice(i, 1); return i < 0; };
/** A useful part for somebody new: by gift, by what is missing, or by heart. Three ideas, best first. */
export function suggest(c: Crews, who: string, folk: readonly string[]): string[] { const w = way(c, 'welcome').id, fit = TEAMS.filter(t => fits(t, who)).map(t => t.id), low = TEAMS.map(t => t.id).filter(id => id !== 'mine').sort((a, b) => hands(c, a, folk) - hands(c, b, folk)), L = w === 'need' ? [...low.slice(0, 2), ...fit, ...low] : [...fit, ...low]; return [...new Set(L)].slice(0, 3); }
// ---------------------------------------------------------------- the store
export const room = (c: Crews) => (c.built.store ? STOCK_BIG : STOCK_MAX);
export function give(c: Crews, g: Give, n = 1) { for (const k of STOCKS) if (g[k]) c.stock[k] = Math.min(room(c), c.stock[k] + g[k]! * n); for (const k of ['shards', 'nectar', 'lure'] as const) if (g[k]) c.gifts[k] = Math.min(k === 'shards' ? 120 : 12, c.gifts[k] + g[k]! * n); return (g.stone ?? 0) * n; }
/** Whatever the teams made for the founder. */
export const collect = (c: Crews) => { const g = { ...c.gifts }; c.gifts = { shards: 0, nectar: 0, lure: 0 }; return g; };
/** What a team brings every morning. Each pair of hands after the first adds half as much again, up to three times the usual. */
export function harvest(c: Crews, id: string, folk: readonly string[]): Give { const g = way(c, id).give ?? {}, k = (id === 'fish' && c.built.fishhut ? 2 : id === 'hotel' ? 1 + .5 * ['lido', 'pool', 'bistro'].filter(b => b in c.built).length : 1) * Math.min(3, 1 + .5 * Math.max(0, members(c, id, folk).length - 1)), o: Give = {}; for (const q of Object.keys(g) as (keyof Give)[]) o[q] = Math.round(g[q]! * k); return o; }
const thrift = (c: Crews, t: string) => (way(c, t).id === 'thrift' ? .75 : way(c, t).id === 'quick' ? 1.25 : 1);
export const speed = (c: Crews, t: string, folk: readonly string[]) => (way(c, t).id === 'thrift' ? .85 : way(c, t).id === 'quick' ? 1.35 : 1) * (1 + .15 * Math.min(4, Math.max(0, hands(c, t, folk) - 1)));
export const woodFor = (c: Crews, p: Project) => Math.ceil(p.wood * thrift(c, 'build'));
/** What is still missing before the work can begin. */
export const missing = (c: Crews, p: Project, stone: number) => ({ wood: Math.max(0, woodFor(c, p) - c.stock.wood), stone: Math.max(0, p.stone - stone) });
// ---------------------------------------------------------------- plans
export const possible = (c: Crews) => PROJECTS.filter(p => !(p.id in c.built) && c.work?.id !== p.id && (!p.after || p.after in c.built));
/** Three ideas in the spirit the founder asked for. */
export function think(c: Crews): string[] { const w = way(c, 'ideas').id, L = possible(c).filter(p => !p.grand), a = L.filter(p => p.tags.includes(w)), b = L.filter(p => !a.includes(p)); return [...a, ...b].slice(0, 3).map(p => p.id); }
export function choose(c: Crews, id: string) { if (c.work?.begun || !possible(c).some(p => p.id === id)) return false; const p = project(id); c.work = { id, at: p.fixed ?? null, left: p.hours, begun: false, paused: false, wait: 0 }; c.ideas = []; return true; }
export const turn = (x: number, z: number): number => Math.round(Math.atan2(-x, -z) * 100) / 100;
/** Three marked places, near first in the spirit of the scouts. ok: is the ground still free? */
export function places(c: Crews, id: string, ok: (x: number, z: number, r: number) => boolean): Spot[] { const p = project(id); if (p.fixed) return [p.fixed]; const w = (p.tags.includes('sea') && !c.kept.includes('scout') ? 'water' : way(c, 'scout').id) as keyof typeof GROUND, K = [w, ...(['heart', 'water', 'wide'] as const).filter(k => k !== w)], out: Spot[] = []; for (const k of K) for (const [x, z] of GROUND[k]) if (out.length < 3 && !Object.values(c.built).some(b => Math.hypot(b[0] - x, b[1] - z) < p.r + 4.5) && ok(x, z, p.r)) out.push([x, z, turn(x, z)]); return out; }
export const place = (c: Crews, at: Spot) => { if (!c.work || c.work.begun) return false; c.work.at = at; c.work.wait = 0; return true; };
/** Materials leave the store and the work begins. Returns the stone it took, or -1 while something is missing. */
export function begin(c: Crews, stone: number) { const w = c.work; if (!w || w.begun || !w.at) return -1; const p = project(w.id), m = missing(c, p, stone); if (m.wood || m.stone) return -1; c.stock.wood -= woodFor(c, p); w.begun = true; return p.stone; }
/** The founder changes their mind: everything goes back to the store. Returns the stone. */
export function drop(c: Crews) { const w = c.work; if (!w) return 0; const p = project(w.id); c.work = null; if (!w.begun) return 0; c.stock.wood = Math.min(room(c), c.stock.wood + woodFor(c, p)); return p.stone; }
/** Another place for something that stands, or for the work under way: a third of the hours again, no new materials. */
export function move(c: Crews, id: string, at: Spot) { const p = project(id); if (p.fixed) return false; if (c.work?.id === id) { c.work.at = at; if (c.work.begun) c.work.left = Math.min(p.hours, c.work.left + p.hours / 3); return true; } if (!(id in c.built) || c.work) return false; delete c.built[id]; c.work = { id, at, left: p.hours / 3, begun: true, paused: false, wait: 0 }; return true; }
/** Taken down for good; half the wood returns. It may be built again. */
/** Takes a building down. The one that went up last gives back all of its wood, an older one half. */
export function remove(c: Crews, id: string) { if (!(id in c.built) || Object.keys(c.built).some(b => project(b).after === id)) return false; if (id === 'slip' && c.ships.length) return false; const L = Object.keys(c.built), last = L[L.length - 1] === id; delete c.built[id]; c.stock.wood = Math.min(room(c), c.stock.wood + (last ? project(id).wood : Math.floor(project(id).wood / 2))); return true; }
// ---------------------------------------------------------------- ships
export const nextHull = (c: Crews): Hull | null => (c.built.slip && !c.ships.some(s => s.state === 'build') ? HULLS.find(h => !c.ships.some(s => s.id === h.id)) ?? null : null);
export const hullWood = (c: Crews, h: Hull) => Math.ceil(h.wood * thrift(c, 'yard'));
export const berthFor = (c: Crews, h: Hull) => (h.id === 'row' ? true : h.id === 'cargo' ? !!c.built.quay : !!c.built.quay2);
export function lay(c: Crews) { const h = nextHull(c); if (!h || !berthFor(c, h) || c.stock.wood < hullWood(c, h) || c.stock.cloth < h.cloth) return null; c.stock.wood -= hullWood(c, h); c.stock.cloth -= h.cloth; c.ships.push({ id: h.id, state: 'build', left: h.hours, begun: true, load: 'goods' }); return h; }
export function sail(c: Crews, id: string, load: Freight) { const s = c.ships.find(x => x.id === id); if (!s || s.state !== 'home') return false; s.state = 'sea'; s.load = load; s.left = HULLS.find(h => h.id === id)!.days * 24; return true; }
// ---------------------------------------------------------------- hours and days
export interface News { k: string; n?: string }
export const note = (c: Crews, day: number, k: string, n?: string) => { c.log.unshift({ d: day, k, n }); c.log.length = Math.min(c.log.length, 14); };
export interface Hand { folk: readonly string[]; stone: number; craft: number; day: number; ok: (x: number, z: number, r: number) => boolean }
/** Hours pass. Everything that happened, and the change of the village's stone. */
export function pass(c: Crews, h: number, o: Hand): { news: News[]; stone: number } {
  const news: News[] = []; let stone = 0; const say = (k: string, n?: string) => { news.push({ k, n }); note(c, o.day, k, n); }, on = (id: string) => active(c, id, o.folk);
  // a plan nobody answers goes on by itself, when the founder allows it
  if (c.work && !c.work.begun) { const w = c.work; w.wait += h; if (!w.at && c.auto && w.wait >= 24 && on('scout')) { const s = places(c, w.id, o.ok)[0]; if (s) { place(c, s); say('placed', w.id); } } if (w.at && !w.paused) { const s = begin(c, o.stone); if (s >= 0) { stone -= s; say('begun', w.id); } } }
  else if (c.work && !c.work.paused && on('build')) { c.work.left -= h * speed(c, 'build', o.folk) * o.craft; if (c.work.left <= 0) { const w = c.work; c.built[w.id] = w.at!; c.work = null; c.next = o.day + 1; say('built', w.id); } }
  for (const s of c.ships) if (s.state === 'build') { if (on('yard')) s.left -= h * speed(c, 'yard', o.folk); if (s.left <= 0) { s.left = 0; s.state = 'home'; say('launched', s.id); } } else if (s.state === 'sea') { s.left -= h; if (s.left <= 0) { s.left = 0; s.state = 'home'; const q = HULLS.find(x => x.id === s.id)!; if (s.load === 'goods') c.gifts.shards = Math.min(240, c.gifts.shards + q.pay); else give(c, { [s.load]: Math.round(q.pay / 4) }); say('returned', s.id); } }
  for (const x of c.trees) if (x.h < GROW) x.h = Math.min(GROW, x.h + h);
  for (const x of [...c.trip]) { x.left -= h; if (x.left <= 0) { c.trip.splice(c.trip.indexOf(x), 1); if (x.kind === 'explore') { const f = FINDS.find(q => q.way === x.way && !c.finds.includes(q.id)) ?? FINDS.find(q => !c.finds.includes(q.id)); if (f) { c.finds.push(f.id); say('found', f.id); } else { give(c, { shards: 12 }); say('explored'); } } else { give(c, x.way === 'home' ? { cloth: 5, shards: 8 } : x.way === 'garden' ? { wood: 5, nectar: 2 } : { shards: 22 }); say('traded', x.way); } } }
  if (c.broken && on('fixer')) { c.broken.left -= h; if (c.broken.left <= 0) { c.broken = null; c.fixNext = o.day + 2; give(c, { shards: 3 }); say('mended'); } } return { news, stone };
}
/** A new morning: every team adds its share, and at most one question reaches the founder. */
export function dawn(c: Crews, o: Hand): { news: News[]; stone: number; train: string | null; joy: boolean } {
  const news: News[] = []; let stone = 0; const say = (k: string, n?: string) => { news.push({ k, n }); note(c, o.day, k, n); }, on = (id: string) => active(c, id, o.folk); c.day = o.day;
  for (const t of TEAMS) if (on(t.id)) { if (t.id === 'trader' || t.id === 'mine') continue; const g = harvest(c, t.id, o.folk); if (Object.keys(g).length) (c.made ??= {})[t.id] = { d: o.day, g }; stone += give(c, g); }
  // the yard and the harbour go on alone: the next hull when there is plenty, and one ship a day out to sea
  if (c.auto && on('yard') && c.stock.wood >= 24) { const h = lay(c); if (h) say('laid', h.id); }
  if (c.auto && on('dock')) { const s = c.ships.find(x => x.state === 'home'); if (s && sail(c, s.id, s.id === 'row' ? 'goods' : (way(c, 'dock').id as Freight))) say('sailed', s.id); }
  if (on('decor') && c.nooks.length < NOOKS.length && o.day % 3 === 0) { c.nooks.push(c.way.decor ?? 0); say('nook'); }
  if (on('lamps') && c.lamps < LAMPS && o.day % 2 === 0) { c.lamps++; say('lamp'); }
  if (on('forest') && c.trees.length < GROVE.length && o.day % 2 === 1) { c.trees.push({ at: c.trees.length, kind: c.way.forest ?? 0, h: 0 }); say('tree'); }
  if (on('fixer') && !c.broken && o.day >= c.fixNext) c.broken = { at: o.day % BREAKS.length, left: 14 };
  if (on('explore') && c.built.camp && !c.trip.some(t => t.kind === 'explore')) { c.trip.push({ kind: 'explore', way: way(c, 'explore').id, left: AWAY }); say('setout', way(c, 'explore').id); }
  if (on('trader') && c.built.wagon && !c.trip.some(t => t.kind === 'trader')) c.trip.push({ kind: 'trader', way: way(c, 'trader').id, left: AWAY });
  if (on('peace') && !c.quarrel && o.day % 4 === 2) c.quarrel = { n: (o.day >> 2) % QUARRELS, day: o.day }; else if (c.quarrel && o.day > c.quarrel.day + 1) { c.quarrel = null; say('peace'); }
  if (on('ideas') && !c.work && o.day >= c.next) { if (!c.ideas.length) { c.ideas = think(c); if (c.ideas.length) { c.said = o.day; say('ideas'); } } else if (c.auto && o.day > c.said) { const id = c.ideas[0]; if (choose(c, id)) say('chosen', id); } }
  return { news, stone, train: on('train') && o.day % 2 === 0 ? way(c, 'train').id : null, joy: on('joiner') && way(c, 'joiner').id !== 'crates' && o.day % 2 === 0 };
}
export const cornerOf = (i: number) => cornerSpots[i % cornerSpots.length], lampOf = (i: number) => cornerSpots[(i + 4) % cornerSpots.length];
