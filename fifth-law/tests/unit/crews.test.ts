import { describe, expect, it } from 'vitest';
import { FREIGHT, HULLS, PROJECTS, project, TEAMS } from '../../src/data/crews';
import { begin, berthFor, choose, dawn, drop, give, hands, lay, LEADS, move, newCrews, pass, pause, place, places, possible, remove, sail, setTeam, setWay, suggest, teamOf, think, turn, validCrews, type Crews, type Hand } from '../../src/quests/crews';
import { DEEP, deepAt, GATES, GOALS, ORES, PROS_MAX, VEINS } from '../../src/data/settle';
import { advance, deepen, newSettle, pass as mine, prosAt, prosNow, validSettle, widen } from '../../src/quests/settle';
import { ITEMS } from '../../src/data/content';
import { ICON } from '../../src/ui/icons';
import { HE } from '../../src/localization/he';
const FOLK = ['potter', 'v_verdania0', 'x1', 'x2'], hand = (day: number, stone = 60): Hand => ({ folk: FOLK, stone, craft: 1, day, ok: () => true });
/** Days go by without a word from the founder. */
const live = (c: Crews, days: number, from = 0) => { const seen: string[] = []; for (let d = from + 1; d <= from + days; d++) { seen.push(...dawn(c, hand(d)).news.map(n => n.k)); for (let h = 0; h < 4; h++) seen.push(...pass(c, 6, hand(d)).news.map(n => n.k)); } return seen; };
describe('teams of the village', () => {
  it('gives everybody one useful part', () => { const c = newCrews(); for (const id of [...LEADS, ...FOLK]) expect(TEAMS.some(t => t.id === teamOf(c, id))).toBe(true); setTeam(c, 'potter', 'bees'); expect(teamOf(c, 'potter')).toBe('bees'); expect(suggest(c, 'x1', FOLK)).toHaveLength(3); });
  it('has words for every team, way and project', () => { for (const t of TEAMS) { expect((HE.crew.team as any)[t.id]).toBeTruthy(); for (const w of t.ways) expect((HE.crew.way as any)[t.id][w.id]).toBeTruthy(); } for (const p of PROJECTS) { expect((HE.crew.project as any)[p.id]).toBeTruthy(); expect((HE.crew.projectDo as any)[p.id]).toBeTruthy(); } });
  it('has a picture for every row of every menu', () => { for (const k of [...TEAMS, ...GOALS].map(x => x.icon)) expect(ICON[k], k).toBeTruthy(); });
  it('goes on alone, never with more than one question a day', () => { const c = newCrews(); const news = live(c, 60); expect(Object.keys(c.built).length).toBeGreaterThan(5); expect(news.filter(k => k === 'ideas').length).toBeLessThanOrEqual(60); expect(c.trees.length).toBeGreaterThan(0); expect(validCrews(JSON.parse(JSON.stringify(c)))).toBe(true); });
  it('waits for the founder when told to', () => { const c = newCrews(); c.auto = false; live(c, 20); expect(c.built).toEqual({}); expect(c.ideas).toHaveLength(3); });
  it('lets the founder choose, stop, move and take down', () => {
    const c = newCrews(); c.stock.wood = 40; expect(choose(c, 'store')).toBe(true); expect(places(c, 'store', () => true)).toHaveLength(3); expect(place(c, [20, 30, turn(20, 30)])).toBe(true); expect(begin(c, 60)).toBe(project('store').stone); const wood = c.stock.wood; expect(move(c, 'store', [30, 30, 0])).toBe(true); expect(c.stock.wood).toBe(wood); expect(drop(c)).toBe(project('store').stone); expect(c.stock.wood).toBe(40);
    choose(c, 'store'); place(c, [20, 30, 0]); begin(c, 60); pause(c, 'build'); pass(c, 90, hand(1)); expect(c.work).toBeTruthy(); pause(c, 'build'); pass(c, 90, hand(1)); expect(c.built.store).toBeTruthy(); expect(move(c, 'store', [5, 5, 0])).toBe(true); pass(c, 90, hand(2)); expect(c.built.store).toEqual([5, 5, 0]); expect(remove(c, 'store')).toBe(true); expect(possible(c).some(p => p.id === 'store')).toBe(true);
  });
  it('keeps to the direction the founder gives', () => { const c = newCrews(); setWay(c, 'ideas', 2); expect(project(think(c)[0]).tags).toContain('sea'); expect(c.kept).toContain('ideas'); });
  it('brings three fisherwomen with their hut', () => { const c = newCrews(); c.built.fishhut = [0, 0, 0]; expect(hands(c, 'fish', [])).toBeGreaterThanOrEqual(3); });
  it('builds three ships and sends them out', () => { const c = newCrews(); c.auto = false; for (const k of ['store', 'slip', 'quay', 'quay2']) c.built[k] = [0, 0, 0]; for (const h of HULLS) { give(c, { wood: 80, cloth: 80 }); expect(berthFor(c, h)).toBe(true); expect(lay(c)?.id).toBe(h.id); pass(c, 400, hand(1)); expect(sail(c, h.id, FREIGHT[0])).toBe(true); expect(sail(c, h.id, FREIGHT[0])).toBe(false); pass(c, 100, hand(2)); } expect(c.ships.every(s => s.state === 'home')).toBe(true); expect(c.gifts.shards).toBeGreaterThan(100); expect(remove(c, 'slip')).toBe(false); });
  it('refuses a damaged block', () => { const c = newCrews() as any; expect(validCrews(c)).toBe(true); expect(validCrews({ ...c, stock: { wood: -1 } })).toBe(false); expect(validCrews({ ...c, built: { palace: [0, 0, 0] } })).toBe(false); expect(validCrews({ ...c, way: { ideas: 7 } })).toBe(false); });
});
describe('the deep mine', () => {
  it('accepts a mine from an older save', () => { const s = JSON.parse(JSON.stringify(newSettle())); for (const k of ['crew', 'ore', 'part']) s.mine[k] = s.mine[k].slice(0, 3); s.mine.ore = [5, 4, 3]; expect(validSettle(s)).toBe(false); expect(validSettle(widen(s))).toBe(true); expect(s.mine.ore).toEqual([5, 4, 3, 0, 0, 0]); });
  it('adds a floor far larger than the old hall', () => { const old = 18 * 40; let deep = 0; for (let z = 0; z < DEEP.l; z++) deep += 2 * DEEP.w; expect((deep + old) / old).toBeGreaterThan(3.4); expect(deepAt(-93)).toBe(-19); expect(deepAt(0)).toBe(0); });
  it('has veins of every kind, on level ground', () => { for (let l = 0; l < ORES.length; l++) expect(VEINS.filter(v => v[2] === l).length).toBeGreaterThanOrEqual(3); for (const [, z, l] of VEINS) if (l > 2) expect(deepAt(z)).toBe([-7, -13, -19][l - 3]); });
  it('grows its crew with depth and reaches every goal by work', () => { const s = newSettle(); expect(prosNow(s)).toBe(0); s.lots.mine = 0; expect(prosNow(s)).toBeGreaterThanOrEqual(4); const done = new Set<string>(); for (let d = 0; d < 400 && done.size < GOALS.length; d++) { mine(s, 24, 2); mine(s, 24, 0); if (s.mine.depth < GATES.length) deepen(s); else for (const g of GOALS) if (advance(s, g.id)) done.add(g.id); } expect(s.mine.depth).toBe(GATES.length); expect(done.size).toBe(GOALS.length); expect(prosNow(s)).toBe(PROS_MAX); expect(prosAt(s, 2).reduce((a, b) => a + b)).toBe(PROS_MAX); expect(validSettle(s)).toBe(true); });
});
describe('new wares', () => {
  it('sells things for the house, the garden and the saddle', () => { const n = (slot: string, shop: string) => ITEMS.filter(i => i.slot === slot && i.shop === shop).length; expect(n('decor', 'merchant')).toBeGreaterThanOrEqual(8); expect(n('yard', 'merchant')).toBe(12); expect(ITEMS.filter(i => i.kind === 'bow').length).toBe(5); expect(ITEMS.some(i => i.kind === 'bow' && i.mounted)).toBe(true); expect(n('tack', 'smith')).toBe(2); });
});
