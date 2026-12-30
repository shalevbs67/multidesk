import { describe, expect, it } from 'vitest';
import { biting, FEASTS, feastHour, feastOn, FISH, marketOn, MEETINGS, PARTS, PLANTS, WARES, waresOn, WEAVE_STEPS } from '../../src/data/frontier';
import { t } from '../../src/localization/he';
import { Journey, newJourney, validJourney } from '../../src/quests/journey';
import { closed, grow, harvest, landFish, lay, newFront, packWeave, sow, stage, steps, treadAt, validFront, type V } from '../../src/quests/frontier';
const flat = () => 0, line = (n: number, f: (i: number) => V): V[] => Array.from({ length: n }, (_, i) => f(i));
describe('woven roads', () => {
  it('lays even steps nobody has to climb', () => { const L = lay(line(80, i => [i * .5, i > 20 ? 30 : 0, 0]), flat); expect(L.length).toBeGreaterThan(20); for (let i = 1; i < L.length; i++) { expect(Math.hypot(L[i][0] - L[i - 1][0], L[i][2] - L[i - 1][2])).toBeCloseTo(1.5, 1); expect(Math.abs(L[i][1] - L[i - 1][1])).toBeLessThanOrEqual(.81); } });
  it('never sinks below the ground and never grows too long', () => { const L = lay(line(900, i => [i * .5, -5, 0]), x => Math.sin(x * .1) * 2); expect(L.length).toBeLessThanOrEqual(WEAVE_STEPS); for (const p of L) expect(p[1]).toBeGreaterThanOrEqual(Math.sin(p[0] * .1) * 2); });
  it('knows a ring from a road', () => { const ring = lay(line(120, i => [Math.sin(i / 119 * 6.283) * 6, 0, Math.cos(i / 119 * 6.283) * 6]), flat); expect(closed(ring)).toBe(true); expect(closed(lay(line(60, i => [i, 0, 0]), flat))).toBe(false); });
  it('survives being saved', () => { const L = lay(line(40, i => [i, 1 + i * .1, 3]), flat), S = steps(packWeave(2, L)); expect(S).toHaveLength(L.length); S.forEach((p, i) => p.forEach((v, k) => expect(Math.abs(v - L[i][k])).toBeLessThanOrEqual(.051))); });
  it('carries feet on it and lets heads pass under it', () => { const L = lay(line(30, i => [i, 4, 0]), flat); expect(treadAt(L, 10, .3, 5)!.y).toBeCloseTo(4, 1); expect(treadAt(L, 10, .3, 2)).toBeNull(); expect(treadAt(L, 10, 3, 5)).toBeNull(); });
});
describe('garden, fish and trade', () => {
  it('ripens every plant and gives it once', () => { for (const p of PLANTS) { const b = { plant: null, h: 0 }; expect(sow(b, p.id)).toBe(true); expect(sow(b, p.id)).toBe(false); expect(stage(b)).toBe(0); expect(harvest(b)).toBeNull(); grow(b, p.hours); expect(stage(b)).toBe(3); expect(harvest(b)!.id).toBe(p.id); expect(b.plant).toBeNull(); } });
  it('lets every kind of fish be caught somewhere', () => { for (const f of FISH) { const found = [true, false].some(night => [true, false].some(deep => [true, false].some(lake => [true, false].some(lure => biting({ night, deep, lake, lure }).some(x => x.id === f.id))))); expect(found, f.id).toBe(true); } });
  it('keeps the largest catch', () => { const s = newFront(), id = FISH[0].id; expect(landFish(s, id, 20)).toMatchObject({ first: true, best: true }); expect(landFish(s, id, 12)).toMatchObject({ first: false, best: false }); expect(s.fish[id]).toBe(20); });
  it('sells only parts that exist', () => { const all = Object.entries(PARTS).flatMap(([k, L]) => (L as readonly string[]).map(v => `${k}_${v}`)); for (const w of WARES) if (w.kind === 'part') expect(all).toContain(w.id); for (let d = 0; d < 20; d++) expect(waresOn(d).length).toBeGreaterThan(1); });
});
describe('calendar', () => {
  it('holds every feast in turn', () => { expect(new Set(Array.from({ length: 80 }, (_, d) => feastOn(d, -1)).filter(Boolean)).size).toBe(FEASTS.length); expect(feastHour(12)).toBe(false); expect(feastHour(20)).toBe(true); });
  it('moves the market and never opens it on a feast', () => { const seen = new Set<number>(); for (let d = 0; d < 40; d++) { const m = marketOn(d, 21, -1); if (feastOn(d, -1)) expect(m).toBe(-1); else seen.add(m); expect(marketOn(d, 12, -1)).toBe(-1); } expect(seen.size).toBe(3); expect(marketOn(6, 1, -1)).toBe(marketOn(5, 22, -1)); });
});
describe('the open world in a save', () => {
  it('has a name, a start and an ending for each meeting', () => { expect(MEETINGS).toHaveLength(20); for (const m of MEETINGS) for (const k of ['name', 'start', 'end']) expect(t(`meet.${m.id}.${k}`), m.id).not.toContain('meet.'); });
  it('accepts older journeys and drops only a damaged open world', () => { const old = newJourney(); expect(old.front).toBeUndefined(); expect(validJourney(old)).toBe(true); expect(validFront(newFront())).toBe(true); const j = new Journey({ ...newJourney(), shards: 44, front: { ...newFront(), beds: 'x' } as any }); expect(j.s.front).toBeUndefined(); expect(j.s.shards).toBe(44); });
  it('refuses broken pieces', () => { const f = newFront(); for (const bad of [{ day: NaN }, { horses: [{}] }, { weaves: [{ e: 9, p: [1, 2, 3, 4, 5, 6], dome: false }] }, { weaves: [{ e: 1, p: [1, 2], dome: false }] }, { ship: [1, 2] }, { fish: { a: 'x' } }]) expect(validFront({ ...f, ...bad }), JSON.stringify(bad)).toBe(false); });
});
describe('the great garden', () => {
  it('has twelve beds, sixteen plants, and opens a save that knew four', () => { expect(PLANTS.length).toBe(16); const s = newJourney(); s.front = newFront(); expect(s.front.beds.length).toBe(12); s.front.beds = [{ plant: 'sun', h: 6 }, { plant: 'berry', h: 14 }, { plant: null, h: 0 }, { plant: 'pumpkin', h: 12 }]; expect(new Journey(structuredClone(s)).s.front?.beds[1]).toEqual({ plant: 'berry', h: 14 }); });
});
