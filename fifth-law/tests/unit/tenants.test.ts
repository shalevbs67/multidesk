import { describe, expect, it } from 'vitest';
import { MOVE_IN, SHAPES, TENANTS } from '../../src/data/land';
import { TEAMS } from '../../src/data/crews';
import { area, arrive, current, hitch, homes, mark, newLand, order, pass, plotId, raze, validLand } from '../../src/quests/land';
import { arrivals, flats, living, newVisits, settleAt, spread, validVisits } from '../../src/quests/visits';
import { newSettle, settleIn } from '../../src/quests/settle';
import { newCrews, suggest, teamOf } from '../../src/quests/crews';
import { t } from '../../src/localization/he';
const RICH = { wood: 999, stone: 999, speed: 1 };
const town = (k = 'thirty') => { const l = newLand(), a = mark(l, 'wide', [50, -130, 0], [6], [], 'homes')!; order(l, a.id, 1, k); for (let i = 0; i < 60 && l.todo.length; i++) pass(l, 6, RICH); return { l, a, v: newVisits(), s: newSettle() }; };
describe('the big house', () => {
  it('holds thirty families', () => { const { l, v } = town(); expect(homes(l).map(h => h.flats)).toEqual([30]); expect(flats(v, l).length).toBe(30); expect(SHAPES.wide.rows[0]).toContain(1); });
  it('first gives room to whoever shares a house', () => { const { l, v, s } = town(); s.lots.h0 = 0; for (const x of ['a', 'b', 'c']) { settleIn(s, x); v.homes[x] = 'h0'; } expect(spread(v, s, l)).toEqual(['b', 'c']); expect(living(v, 'h0')).toEqual(['a']); expect(spread(v, s, l)).toEqual([]); });
  it('fills with new families, a few a day, until all are in', () => { const { l, v, s } = town(); expect(arrivals(v, s, l, 5).length).toBe(MOVE_IN); expect(arrivals(v, s, l, 5)).toEqual([]); for (let d = 6; d < 40; d++) arrivals(v, s, l, d); expect(l.came).toBe(30); expect(flats(v, l)).toEqual([]); expect(new Set(s.folk).size).toBe(30); expect(validVisits(JSON.parse(JSON.stringify(v)))).toBe(true); expect(validLand(JSON.parse(JSON.stringify(l)))).toBe(true); });
  it('nobody comes without a free flat, or before a guest who waits for a home', () => { const { l, v, s } = town('cot'); settleIn(s, 'potter'); expect(arrivals(v, s, l, 1)).toEqual([]); settleAt(v, s, 'potter', flats(v, l)[0]); expect(living(v, homes(l)[0].id)).toEqual(['potter']); expect(arrivals(v, s, l, 1)).toEqual([]); });
  it('nobody is left outside when it is taken down', () => { const { l, v, s, a } = town(); s.lots.h0 = 0; s.lots.h1 = 0; arrivals(v, s, l, 1); raze(l, plotId(a.id, 1)); spread(v, s, l); expect(s.folk.every(id => ['h0', 'h1'].includes(v.homes[id]))).toBe(true); });
  it('families stay with a house on wheels', () => { const { l, v, s, a } = town('cot'), from = plotId(a.id, 1), to = plotId(a.id, 4); arrivals(v, s, l, 1); expect(hitch(l, from, to, [0, 0, 0])).toBe(true); spread(v, s, l); expect(v.homes.n_0).toBe(from); arrive(l); for (const id of living(v, from)) v.homes[id] = to; expect(spread(v, s, l)).toEqual([]); expect(living(v, to)).toEqual(['n_0']); });
  it('everyone has a part to play and a name for it', () => { const c = newCrews(); expect(TENANTS.length).toBe(30); for (const w of TENANTS) { expect(teamOf(c, w.id)).toBe(w.team); expect(suggest(c, w.id, [])).toContain(w.team); expect(t(`tenant.${w.id}`)).not.toContain('tenant'); } expect(new Set(TENANTS.map(w => w.team)).size).toBe(TEAMS.length - 2); /* the hotel and the shore restaurant find their own people */ expect(new Set(TENANTS.map(w => t(`tenant.${w.id}`))).size).toBe(30); });
});
describe('prepared land', () => {
  it('goes from marked to cut to level, then the houses in the founder’s order', () => { const l = newLand(), a = mark(l, 'row', [0, 0, 0], [5], [], 'homes')!; order(l, a.id, 0, 'cot'); order(l, a.id, 1, 'twin'); const N = []; for (let i = 0; i < 30; i++) N.push(...pass(l, 2, RICH).news.map(n => n.k + (n.d ?? ''))); expect(N).toEqual(['cut', 'ready', 'beguncot', 'builtcot', 'beguntwin', 'builttwin']); expect(area(l, a.id)!.state).toBe('ready'); });
  it('waits for wood without forgetting anything, and takes it only once', () => { const l = newLand(), a = mark(l, 'row', [0, 0, 0], [5], [], 'homes')!; order(l, a.id, 0, 'cot'); pass(l, 50, { wood: 0, stone: 0, speed: 1 }); expect(current(l)?.begun).toBe(false); const r = pass(l, 1, { wood: 5, stone: 3, speed: 1 }); expect([r.wood, r.stone]).toEqual([5, 3]); const q = pass(l, 20, { wood: 0, stone: 0, speed: 1 }); expect([q.wood, q.stone]).toEqual([0, 0]); expect(homes(l).length).toBe(1); });
  it('a held order does nothing', () => { const l = newLand(); mark(l, 'row', [0, 0, 0], [5], [], 'homes'); l.hold = true; expect(pass(l, 50, RICH).news).toEqual([]); });
});
