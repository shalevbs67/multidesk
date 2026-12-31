import { LAMPS, NOOKS, project, STOCKS, type Give, type Stock, TEAMS, team } from '../data/crews';
import { berthFor, type Crews, hands, harvest, hullWood, members, missing, nextHull, room, setTeam, way } from './crews';
/** Who does what right now, read from the running village and from nothing else: a team counts as working only when something comes out of it. */
export type Mood = 'work' | 'wait' | 'free' | 'rest' | 'empty';
export interface Duty { id: string; mood: Mood; /** the reason, a word of the dictionary */ why: string; n?: number; /** what the reason talks about */ of?: string; people: string[]; /** hands that came with the building */ staff: number; gives: Give; last?: { d: number; g: Give } }
export interface Village { folk: readonly string[]; stone: number; horses: number; /** new ground is being prepared by the builders */ land: boolean; feast: boolean; /** hands in the mine and stones in a day; null: no mine yet */ mine: { hands: number; day: number } | null }
const some = (g: Give) => Object.values(g).some(n => n > 0);
function mood(c: Crews, id: string, v: Village): [Mood, string, number?, string?] {
  const T = team(id), w = c.work, has = !!T.at && T.at in c.built; if (id === 'mine') return v.mine?.hands ? ['work', 'dig'] : ['wait', 'nomine']; if (!hands(c, id, v.folk)) return T.at && !has ? ['empty', 'building', undefined, T.at] : ['empty', 'nobody']; if (c.rest.includes(id)) return ['rest', 'resting'];
  switch (id) {
    case 'build': { if (!w) return v.land ? ['work', 'land'] : ['free', 'nobuild']; if (w.paused) return ['wait', 'paused', undefined, w.id]; if (w.begun) return ['work', 'builds', Math.ceil(w.left), w.id]; if (!w.at) return ['wait', 'place', undefined, w.id]; const m = missing(c, project(w.id), v.stone); return m.wood || m.stone ? ['wait', m.wood ? 'wood' : 'stone', Math.ceil(m.wood || m.stone), w.id] : ['work', 'begins', undefined, w.id]; }
    case 'scout': return w && !w.at ? ['work', 'looks', undefined, w.id] : ['free', 'noplace'];
    case 'ideas': return c.ideas.length && !w ? ['wait', 'choose', c.ideas.length] : ['work', 'plans'];
    case 'yard': { const s = c.ships.find(x => x.state === 'build'); if (s) return ['work', 'ship', Math.ceil(s.left), s.id]; if (!c.built.slip) return ['free', 'building', undefined, 'slip']; const h = nextHull(c); return !h ? ['free', 'allships'] : !berthFor(c, h) ? ['free', 'building', undefined, h.id === 'cargo' ? 'quay' : 'quay2'] : c.stock.wood < hullWood(c, h) ? ['wait', 'wood', Math.ceil(hullWood(c, h) - c.stock.wood)] : ['wait', 'cloth', Math.max(1, Math.ceil(h.cloth - c.stock.cloth))]; }
    case 'explore': case 'trader': { if (!has) return ['free', 'building', undefined, T.at]; const q = c.trip.find(x => x.kind === id); return ['work', q ? 'trip' : 'packs', q ? Math.ceil(q.left) : undefined]; }
    case 'train': return v.horses ? ['work', 'trains'] : ['free', 'horse'];
    case 'groom': case 'wear': return has ? ['work', id === 'wear' ? 'sews' : 'brushes'] : ['free', 'building', undefined, T.at];
    case 'decor': return c.nooks.length < NOOKS.length ? ['work', 'nooks', NOOKS.length - c.nooks.length] : ['free', 'done'];
    case 'lamps': return c.lamps < LAMPS ? ['work', 'lamps', LAMPS - c.lamps] : ['free', 'done'];
    case 'feast': return v.feast ? ['work', 'feast'] : ['free', 'nofeast'];
    case 'fixer': if (c.broken) return ['work', 'mends', Math.ceil(c.broken.left)]; break;
    case 'joiner': if (way(c, id).id !== 'crates') return ['work', 'joy']; break;
    case 'peace': if (c.quarrel) return ['work', 'talks'];
  }
  const g = harvest(c, id, v.folk), k = Object.keys(g) as (keyof Give)[]; if (!some(g)) return ['free', 'nothing']; return k.every(q => STOCKS.includes(q as Stock) && c.stock[q as Stock] >= room(c)) ? ['free', 'full'] : ['work', 'brings'];
}
const ORDER: Mood[] = ['wait', 'free', 'work', 'rest', 'empty'];
export function duties(c: Crews, v: Village): Duty[] { return TEAMS.filter(q => q.id !== 'mine' || v.mine).map(q => { const [m, why, n, of] = mood(c, q.id, v), people = members(c, q.id, v.folk), mine = q.id === 'mine'; return { id: q.id, mood: m, why, n, of, people, staff: mine ? v.mine!.hands : hands(c, q.id, v.folk) - people.length, gives: mine ? { stone: v.mine!.day } : harvest(c, q.id, v.folk), last: c.made?.[q.id] }; }).sort((a, b) => ORDER.indexOf(a.mood) - ORDER.indexOf(b.mood)); }
/** Everyone who has a name and nothing to do now. */
export const idle = (L: Duty[]) => L.filter(d => d.mood === 'free').flatMap(d => d.people);
/** What the store lacks most: the smallest share of what a village of this size likes to have. */
const WISH: Record<Stock | 'stone', number> = { wood: 60, food: 40, cloth: 30, stone: 60 };
export const lacks = (c: Crews, v: Village) => ([...STOCKS, 'stone'] as (Stock | 'stone')[]).map(k => { const have = k === 'stone' ? v.stone : c.stock[k]; return { k, have, part: have / WISH[k] }; }).sort((a, b) => a.part - b.part);
/** Teams that bring a thing, in the way they work now. */
const bringers = (c: Crews, v: Village, k: string) => { const gives = (id: string) => (way(c, id).give as Record<string, number> | undefined)?.[k] ?? 0, size = (id: string) => members(c, id, v.folk).length; return TEAMS.filter(q => q.id !== 'mine' && !c.rest.includes(q.id) && gives(q.id)).sort((a, b) => size(a.id) - size(b.id) || gives(b.id) - gives(a.id)); };
/** Where one more pair of hands does most good, best first, with the reason. */
export function wanted(c: Crews, v: Village): { id: string; why: string }[] { const o: { id: string; why: string }[] = []; if (((c.work?.begun && !c.work.paused) || v.land) && hands(c, 'build', v.folk) < 5 && !c.rest.includes('build')) o.push({ id: 'build', why: 'builds' }); for (const l of lacks(c, v)) for (const q of bringers(c, v, l.k)) if (members(c, q.id, v.folk).length < 5 && !o.some(x => x.id === q.id)) o.push({ id: q.id, why: l.k }); return o; }
/** Heads of the teams that think, find ground and build: they stay at their posts. */
const POSTS = ['manager', 'engineer', 'cartographer'];
/** Sends everyone who is free where they are missed most. */
export function dispatch(c: Crews, v: Village): { who: string; to: string; why: string }[] {
  const out: { who: string; to: string; why: string }[] = [], sent: Record<string, number> = {}; for (const who of idle(duties(c, v)).filter(p => !POSTS.includes(p))) { const lack = lacks(c, v), best = wanted(c, v).map(q => ({ q, s: (q.why === 'builds' ? .1 : lack.find(l => l.k === q.why)!.part) + .35 * (sent[q.why] ?? 0) })).sort((a, b) => a.s - b.s)[0]; if (!best) break; setTeam(c, who, best.q.id); sent[best.q.why] = (sent[best.q.why] ?? 0) + 1; out.push({ who, to: best.q.id, why: best.q.why }); }
  return out;
}
