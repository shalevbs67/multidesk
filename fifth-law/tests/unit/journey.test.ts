import { describe, expect, it } from 'vitest';
import { BUILD_COST, BUILDS, CRYSTAL_GIFTS, CRYSTALS, GROWTH, item, ITEMS, medalOf, needCount, PAIRS, pairOf, RACES, SHOPS, SIDES } from '../../src/data/content';
import { Journey, newJourney, validJourney } from '../../src/quests/journey';
describe('content', () => {
  it('gives every treasure exactly one way to be earned or bought', () => { expect(new Set(ITEMS.map(i => i.id)).size).toBe(ITEMS.length); for (const i of ITEMS) if (i.price) expect([...SHOPS, 'q_craft', 'q_trade', 'q_nature'], i.id).toContain(i.shop); });
  it('has rewards that exist', () => { for (const r of RACES) if (r.gift) expect(item(r.gift), r.id).toBeTruthy(); for (const [, g] of CRYSTAL_GIFTS) expect(item(g), g).toBeTruthy(); expect(CRYSTAL_GIFTS.at(-1)![0]).toBeLessThanOrEqual(CRYSTALS.length); });
  it('orders medals from easy to hard', () => { for (const r of RACES) { const m = r.medals; expect([...m].sort((a, b) => b - a), r.id).toEqual([...m]); expect(medalOf(r, m[3] - .1)).toBe(4); expect(medalOf(r, m[0] + 1)).toBe(0); } });
  it('joins all six pairs of elements', () => { expect(PAIRS).toHaveLength(6); expect(pairOf('water', 'air')!.id).toBe('storm'); expect(pairOf('earth', 'fire')!.id).toBe(pairOf('fire', 'earth')!.id); });
});
describe('journey', () => {
  it('spends and earns light shards', () => { const j = new Journey(), i = ITEMS.find(x => x.price)!; expect(j.buy(i.id)).toBe(false); j.s.shards = 500; expect(j.buy(i.id)).toBe(true); expect(j.owns(i.id)).toBe(true); expect(j.s.shards).toBe(500 - i.price!); expect(j.buy(i.id)).toBe(false); });
  it('builds each building once', () => { const j = new Journey(); j.s.shards = 200; expect(j.build(0, BUILDS[0], BUILD_COST)).toBe(true); expect(j.build(1, BUILDS[0], BUILD_COST)).toBe(false); expect(j.has(BUILDS[0])).toBe(true); });
  it('carries every request from its giver to its reward', () => { for (const s of SIDES) { const j = new Journey(); j.accept(s.id); for (let guard = 0; guard < 60 && !j.s.side[s.id].done; guard++) { const n = j.need(s)!, was = j.s.side[s.id].hits.length; if (n.on === 'talk') n.who.forEach(w => j.emit('talk', w)); else if (n.on === 'pick' || n.on === 'cast') j.left(s).forEach(o => j.emit(n.on, `${s.id}:${o.i}`)); else for (let k = 0; k < needCount(n); k++) j.emit(n.on, (n as any).target ?? (n as any).race ?? 'x' + k); void was; } expect(j.s.side[s.id].done, s.id).toBe(true); } });
  it('keeps the best time only', () => { const j = new Journey(), r = RACES[0]; expect(j.race(r.id, 60).record).toBe(true); expect(j.race(r.id, 70).record).toBe(false); expect(j.s.best[r.id]).toBe(60); });
  it('raises the water dragon in short steps', () => { const j = new Journey(); expect(j.stage).toBe(0); j.s.aqua.trust = 3; expect(j.stage).toBe(1); for (let i = 0; i < GROWTH[0]; i++) j.care(); expect(j.stage).toBe(2); for (let i = 0; i < GROWTH[1]; i++) j.care(); expect(j.stage).toBe(3); });
  it('refuses damaged state', () => { expect(validJourney(newJourney())).toBe(true); expect(validJourney({ ...newJourney(), shards: 'x' })).toBe(false); expect(validJourney(null)).toBe(false); });
});
