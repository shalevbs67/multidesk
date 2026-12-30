import type { Give, Spot } from '../data/crews';
import { AREAS_MAX, design, DESIGNS, type Kind, SHAPES, STREETS, WILD_MAX, type Zone, ZONES } from '../data/land';
import type { P2 } from '../world/layout';
/** Land the founder has prepared, what stands on it, and in which order everything is done. One optional block of the save. The order is the founder's alone; nothing starts without them. */
export interface House { k: string; /** hours left; 0 = it stands */ left: number }
export interface Area { id: number; kind: Kind; x: number; z: number; ry: number; /** height of every step */ lv: number[]; road: P2[]; zone: Zone; /** marked, trees cut, level */ state: 'mark' | 'cut' | 'ready'; street: number; lots: (House | null)[] }
/** One thing to do. i: the plot, or -1 to prepare the land itself. */
export interface Step { a: number; i: number; k: string; left: number; begun: boolean }
export interface Move { /** what is on the wheels: a plot, a home of the village or a building of the teams */ what: string; to: string; from: Spot; k: number }
export interface Land { n: number; areas: Area[]; todo: Step[]; hold: boolean; wild: { x: number; z: number; r: number; street: number }[]; /** homes of the village that were taken to another place */ moved: Record<string, string>; /** names of the old roads */ names: Record<string, number>; move: Move | null; /** who has come to live in the new flats */ came: number; next: number }
export const newLand = (): Land => ({ n: 1, areas: [], todo: [], hold: false, wild: [], moved: {}, names: {}, move: null, came: 0, next: 0 });
const num = (v: any): v is number => typeof v === 'number' && Number.isFinite(v), pos = (v: any) => num(v) && v >= 0, obj = (v: any) => !!v && typeof v === 'object' && !Array.isArray(v), known = (k: any) => DESIGNS.some(d => d.id === k), str = (v: any) => typeof v === 'string', name = (v: any) => num(v) && v >= -1 && v < STREETS, spot = (v: any) => Array.isArray(v) && v.length === 3 && v.every(num), pair = (v: any) => Array.isArray(v) && v.length === 2 && v.every(num);
export const plotId = (a: number, i: number) => `L${a}.${i}`, isPlot = (id: string) => /^L\d+\.\d$/.test(id), splitId = (id: string): [number, number] => { const [a, i] = id.slice(1).split('.'); return [+a, +i]; };
export const validLand = (l: any): l is Land => obj(l) && pos(l.n) && Array.isArray(l.areas) && l.areas.length <= AREAS_MAX && l.areas.every((a: any) => obj(a) && pos(a.id) && a.id < l.n && a.kind in SHAPES && [a.x, a.z, a.ry].every(num) && Array.isArray(a.lv) && a.lv.length === SHAPES[a.kind as Kind].steps && a.lv.every(num) && Array.isArray(a.road) && a.road.every(pair) && ZONES.includes(a.zone) && ['mark', 'cut', 'ready'].includes(a.state) && name(a.street) && Array.isArray(a.lots) && a.lots.length === SHAPES[a.kind as Kind].plots.length && a.lots.every((h: any) => h === null || (obj(h) && known(h.k) && pos(h.left))))
  && Array.isArray(l.todo) && l.todo.every((s: any) => obj(s) && num(s.a) && num(s.i) && (s.i === -1 || known(s.k)) && pos(s.left) && typeof s.begun === 'boolean' && l.areas.some((a: any) => a.id === s.a && s.i < a.lots.length)) && typeof l.hold === 'boolean' && Array.isArray(l.wild) && l.wild.length <= WILD_MAX && l.wild.every((w: any) => obj(w) && [w.x, w.z].every(num) && num(w.r) && w.r > 0 && name(w.street)) && obj(l.moved) && Object.entries(l.moved).every(([k, v]) => /^h\d+$/.test(k) && str(v) && isPlot(v as string)) && obj(l.names) && Object.values(l.names).every(name)
  && (l.move === null || (obj(l.move) && str(l.move.what) && str(l.move.to) && isPlot(l.move.to) && spot(l.move.from) && num(l.move.k) && l.move.k >= 0 && l.move.k <= 1)) && pos(l.came) && num(l.next);
// ---------------------------------------------------------------- areas
export const area = (l: Land, id: number) => l.areas.find(a => a.id === id);
export function mark(l: Land, kind: Kind, at: Spot, lv: number[], road: P2[], zone: Zone): Area | null { if (l.areas.length >= AREAS_MAX) return null; const S = SHAPES[kind], a: Area = { id: l.n++, kind, x: at[0], z: at[1], ry: at[2], lv, road, zone, state: 'mark', street: -1, lots: S.plots.map(() => null) }; l.areas.push(a); l.todo.push({ a: a.id, i: -1, k: '', left: S.hours, begun: false }); return a; }
/** Where a plot is, and which way its door looks. */
export function plotAt(a: Area, i: number): Spot { const [u, v, r] = SHAPES[a.kind].plots[i], s = Math.sin(a.ry), c = Math.cos(a.ry); return [a.x + u * c + v * s, a.z - u * s + v * c, a.ry + r]; }
export const rowOf = (a: Area, i: number) => SHAPES[a.kind].rows.find(r => r.includes(i))!;
/** A big house stands in the middle of its row. */
export const seat = (a: Area, i: number, k: string) => (design(k).row ? rowOf(a, i)[1] : i);
const takes = (l: Land, a: Area, i: number) => { const h = a.lots[i], s = l.todo.find(q => q.a === a.id && q.i === i), m = Object.values(l.moved).includes(plotId(a.id, i)) || l.move?.to === plotId(a.id, i); return h ? h.k : s ? s.k : m ? 'cot' : null; };
/** Is this plot free, on its own or as part of a row? */
export function vacant(l: Land, a: Area, i: number, k?: string): boolean { const R = rowOf(a, i), wide = k ? design(k).row : false; return R.every(q => { const t = takes(l, a, q); return !t || (!wide && q !== i && !design(t).row); }); }
export const plots = (l: Land, a: Area, k?: string) => a.lots.map((_, i) => i).filter(i => vacant(l, a, i, k) && (!k || seat(a, i, k) === i));
export const choices = (a: Area) => DESIGNS.filter(d => d.zone === a.zone);
export function order(l: Land, id: number, i: number, k: string) { const a = area(l, id); if (!a || !known(k)) return false; i = seat(a, i, k); if (!vacant(l, a, i, k)) return false; l.todo.push({ a: id, i, k, left: design(k).hours, begun: false }); return true; }
/** The founder's order: one place earlier or later, or to the very front. */
export function shift(l: Land, n: number, to: number) { const s = l.todo[n]; if (!s || to < 0 || to >= l.todo.length) return false; l.todo.splice(n, 1); l.todo.splice(to, 0, s); return true; }
/** Not after all. What has already been taken from the store returns to it. */
export function cancel(l: Land, n: number): { wood: number; stone: number } | null { const s = l.todo[n]; if (!s) return null; l.todo.splice(n, 1); const a = area(l, s.a); if (s.i < 0) { if (a && a.state !== 'ready') { l.areas.splice(l.areas.indexOf(a), 1); l.todo = l.todo.filter(q => q.a !== s.a); } return { wood: 0, stone: 0 }; } if (a?.lots[s.i]?.left) a.lots[s.i] = null; const d = design(s.k); return s.begun ? { wood: d.wood, stone: d.stone } : { wood: 0, stone: 0 }; }
/** Taken down: half the wood returns, all of it for a house that is the only one there. */
export function raze(l: Land, id: string) { const [n, i] = splitId(id), a = area(l, n), h = a?.lots[i]; if (!a || !h || h.left || l.move?.what === id) return null; a.lots[i] = null; return { wood: Math.ceil(design(h.k).wood / 2) }; }
/** The ground may be given back once nothing stands on it. */
export function release(l: Land, id: number) { const a = area(l, id); if (!a || a.lots.some(Boolean) || l.todo.some(s => s.a === id) || Object.values(l.moved).some(v => splitId(v)[0] === id) || (l.move && splitId(l.move.to)[0] === id)) return false; l.areas.splice(l.areas.indexOf(a), 1); return true; }
/** The step under way: the first that can go on. A house waits for its land. */
export const current = (l: Land): Step | null => { for (const s of l.todo) { const a = area(l, s.a); if (a && (s.i < 0 || a.state === 'ready')) return s; } return null; };
export const lacks = (s: Step, wood: number, stone: number) => (s.begun || s.i < 0 ? { wood: 0, stone: 0 } : { wood: Math.max(0, design(s.k).wood - wood), stone: Math.max(0, design(s.k).stone - stone) });
export interface Tell { k: 'cut' | 'ready' | 'begun' | 'built'; a: number; i: number; d?: string }
/** Hours pass for the builders. Returns what happened and what was taken from the store. */
export function pass(l: Land, h: number, o: { wood: number; stone: number; speed: number }): { news: Tell[]; wood: number; stone: number } {
  const news: Tell[] = []; let wood = 0, stone = 0, left = h * o.speed; for (let n = 0; n < 24 && left > 1e-9 && !l.hold; n++) {
    const s = current(l); if (!s) break; const a = area(l, s.a)!; if (!s.begun) { const m = lacks(s, o.wood - wood, o.stone - stone); if (m.wood || m.stone) break; s.begun = true; if (s.i >= 0) { const d = design(s.k); wood += d.wood; stone += d.stone; a.lots[s.i] = { k: s.k, left: s.left }; news.push({ k: 'begun', a: a.id, i: s.i, d: s.k }); } }
    const all = s.i < 0 ? SHAPES[a.kind].hours : 0, go = Math.min(left, s.left); s.left -= go; left -= go; if (s.i < 0 && a.state === 'mark' && s.left <= all * .6) { a.state = 'cut'; news.push({ k: 'cut', a: a.id, i: -1 }); } if (s.i >= 0) a.lots[s.i]!.left = s.left; if (s.left > 1e-6) continue; l.todo.splice(l.todo.indexOf(s), 1); if (s.i < 0) { a.state = 'ready'; news.push({ k: 'ready', a: a.id, i: -1 }); } else { a.lots[s.i] = { k: s.k, left: 0 }; news.push({ k: 'built', a: a.id, i: s.i, d: s.k }); }
  } return { news, wood, stone };
}
/** A helping hand from the founder: hours off the step under way, never the last moment of it. */
export function help(l: Land, hours: number) { const s = current(l); if (!s) return false; if (s.i < 0) s.begun = true; else if (!s.begun) return false; s.left = Math.max(.02, s.left - hours); return true; }
/** What the shops, workshops and gardens of the new quarters add every morning. */
export function yields(l: Land): Give { const g: Record<string, number> = {}; for (const a of l.areas) for (const h of a.lots) if (h && !h.left) for (const [k, n] of Object.entries(design(h.k).give ?? {})) g[k] = (g[k] ?? 0) + n; return g; }
/** Homes that stand on prepared land and how many families they hold. */
export const homes = (l: Land): { id: string; flats: number; k: string }[] => l.areas.flatMap(a => a.lots.flatMap((h, i) => (h && !h.left && design(h.k).flats ? [{ id: plotId(a.id, i), flats: design(h.k).flats!, k: h.k }] : [])));
// ---------------------------------------------------------------- a whole house on wheels
export function hitch(l: Land, what: string, to: string, from: Spot, fits = true) { const [n, i] = splitId(to), a = area(l, n); if (l.move || !a || a.state !== 'ready' || !fits || what === to || !vacant(l, a, i)) return false; if (isPlot(what)) { const [m, j] = splitId(what), h = area(l, m)?.lots[j]; if (!h || h.left || design(h.k).row) return false; } l.move = { what, to, from, k: 0 }; return true; }
/** The house has arrived. Returns the building of a plot, so that it can be put there. */
export function arrive(l: Land) { const m = l.move; if (!m) return null; const [n, i] = splitId(m.to), a = area(l, n); l.move = null; if (!a) return null; if (isPlot(m.what)) { const [p, j] = splitId(m.what), b = area(l, p)!; a.lots[i] = b.lots[j]; b.lots[j] = null; } else if (/^h\d+$/.test(m.what)) l.moved[m.what] = m.to; return m; }
