import { describe, expect, it } from 'vitest';
import { newCrews, dawn, members, room, setTeam, validCrews, choose } from '../../src/quests/crews';
import { dispatch, duties, idle, wanted, type Village } from '../../src/quests/duty';
import { TEAMS } from '../../src/data/crews';
import { t } from '../../src/localization/he';
const V = (o: Partial<Village> = {}): Village => ({ folk: [], stone: 20, horses: 1, land: false, feast: false, mine: null, ...o });
const morning = (folk: readonly string[], day: number) => ({ folk, stone: 20, craft: 1, day, ok: () => true });
describe('who really works', () => {
  it('says working only of teams that bring something or have a task', () => { const c = newCrews(), L = duties(c, V()); expect(L.length).toBe(TEAMS.length - 1); const at = (id: string) => L.find(d => d.id === id)!; expect(at('build').mood).toBe('free'); expect(at('trader').mood).toBe('free'); expect(at('herbs').mood).toBe('work'); expect(at('bees').mood).toBe('empty'); for (const d of L) { expect(t(`watch.why.${d.why}`, { n: 1, name: 'x' })).not.toContain('watch.'); if (d.mood === 'work' && d.why === 'brings') expect(Object.values(d.gives).some(n => n > 0), d.id).toBe(true); } });
  it('remembers what each team brought, and more hands bring more', () => { const c = newCrews(), one = ['p1'], two = ['p1', 'p2', 'p3']; for (const p of two) setTeam(c, p, 'forest'); dawn(c, morning(one, 1)); const a = c.made!.forest.g.wood!; dawn(c, morning(two, 2)); expect(c.made!.forest.g.wood!).toBeGreaterThan(a); expect(c.made!.forest.d).toBe(2); expect(validCrews(JSON.parse(JSON.stringify(c)))).toBe(true); });
  it('sends the idle where they are missed, and they stop being idle', () => { const c = newCrews(), folk = ['a1', 'a2', 'a3', 'a4', 'a5']; for (const p of folk) setTeam(c, p, 'feast'); c.stock = { wood: 0, food: 100, cloth: 100 }; const v = V({ folk, stone: 100 }), out = dispatch(c, v); expect(out.filter(o => folk.includes(o.who)).length).toBe(5); expect(out[0].why).toBe('wood'); expect(members(c, 'feast', folk)).toEqual([]); expect(idle(duties(c, v)).filter(p => folk.includes(p))).toEqual([]); expect(new Set(out.map(o => o.to)).size).toBeGreaterThan(1); });
  it('asks for builders while something is being built', () => { const c = newCrews(); choose(c, 'store'); c.work!.begun = true; c.work!.at = [0, 0, 0]; expect(wanted(c, V())[0].id).toBe('build'); expect(duties(c, V()).find(d => d.id === 'build')!.mood).toBe('work'); c.stock.wood = c.stock.food = c.stock.cloth = room(c); expect(duties(c, V()).find(d => d.id === 'herbs')!.mood).toBe('free'); });
});
