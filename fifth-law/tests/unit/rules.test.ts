import { describe, expect, it } from 'vitest';
import { SPELLS } from '../../src/data/spells';
import { GARDEN, NPCS, PLACES, REGIONS, RINGS } from '../../src/data/world';
import { CHAPTER, QuestLog, validQuest } from '../../src/quests/quests';
import { ALL_ISLES, heightAt, isleHeight, riverAt, SPOTS } from '../../src/world/layout';
import { fromTo, rng, Spring, V3, wrapPi } from '../../src/core/math';
import { Quaternion } from '@babylonjs/core/Maths/math.vector';
describe('quests', () => {
  it('advances only on the expected event and target', () => { const q = new QuestLog(); expect(q.emit('ignite', 'b0')).toBe('none'); expect(q.emit('talk', 'tamer')).toBe('none'); expect(q.emit('talk', 'manager')).toBe('done'); expect(q.at('braziers')).toBe(true); });
  it('counts every target once', () => { const q = new QuestLog({ step: 1, hits: [] }); expect(q.emit('ignite', 'b0')).toBe('progress'); expect(q.emit('ignite', 'b0')).toBe('none'); ['b1', 'b2'].forEach(b => q.emit('ignite', b)); expect(q.emit('ignite', 'b3')).toBe('done'); });
  it('can be finished and then ignores events', () => { const q = new QuestLog(); for (const s of CHAPTER) for (let i = 0; i < s.count; i++) q.emit(s.on, s.target ?? 'x' + i); expect(q.finished).toBe(true); expect(q.emit('talk', 'manager')).toBe('none'); });
  it('rejects malformed state', () => { for (const bad of [null, {}, { step: -1, hits: [] }, { step: 99, hits: [] }, { step: 1, hits: [1] }, { step: 0, hits: ['a', 'b'] }]) expect(validQuest(bad)).toBe(false); expect(validQuest({ step: CHAPTER.length, hits: [] })).toBe(true); });
});
describe('magic', () => {
  it('offers exactly the four founding elements in phase one', () => expect(SPELLS.map(s => s.family)).toEqual(['fire', 'water', 'air', 'earth']));
  it('runs every spell through the eight beats in order', () => { for (const s of SPELLS) { expect(s.phases.map(p => p[0])).toEqual(['anticipation', 'gather', 'move', 'manifest', 'action', 'response', 'dissipate', 'return']); expect(s.phases.every(p => p[1] > 0)).toBe(true); expect(s.cost).toBeLessThan(100); } });
  it('gives each element its own body language', () => { const key = (i: number) => JSON.stringify(SPELLS[i].phases[4][2]); expect(new Set([0, 1, 2, 3].map(key)).size).toBe(4); });
});
describe('world', () => {
  it('stands people, beds and landmarks on dry ground', () => { for (const n of NPCS) { const [d, w] = riverAt(n.x, n.z); expect(heightAt(n.x, n.z), n.id).toBeGreaterThan(5); expect(d, n.id).toBeGreaterThan(w); } for (const [x, z] of GARDEN) expect(heightAt(x, z)).toBeGreaterThan(5); });
  it('keeps the eight approved regions on the map, five open', () => { expect(REGIONS).toHaveLength(8); expect(REGIONS.filter(r => r.open).map(r => r.id)).toEqual(['elyndor', 'aetheria', 'frostveil', 'solmara', 'verdania']); });
  it('places every landmark inside the island or on an isle', () => { for (const p of PLACES) { const isle = ALL_ISLES.some(I => isleHeight(I, p.x, p.z) > -1000); expect(isle || heightAt(p.x, p.z) > -30, p.id).toBe(true); } });
  it('hangs the flight rings in clear air', () => { for (const [x, y, z] of RINGS) expect(y - Math.max(heightAt(x, z), 0)).toBeGreaterThan(9); });
  it('is deterministic', () => { expect(heightAt(12.5, -40)).toBe(heightAt(12.5, -40)); const a = rng(5), b = rng(5); expect([a(), a()]).toEqual([b(), b()]); expect(heightAt(SPOTS.home[0], SPOTS.home[1])).toBeGreaterThan(10); });
});
describe('math', () => {
  it('wraps angles', () => { expect(wrapPi(Math.PI * 3)).toBeCloseTo(-Math.PI); expect(wrapPi(-0.5)).toBeCloseTo(-0.5); });
  it('springs settle at any frame rate', () => { for (const dt of [1 / 144, 1 / 30, 1 / 10]) { const s = new Spring(); for (let t = 0; t < 4; t += dt) s.step(1, dt); expect(s.x).toBeCloseTo(1, 2); } });
  it('rotates one direction onto another, opposite ones included', () => { for (const [a, b] of [[V3(0, 1, 0), V3(1, 0, 0)], [V3(0, 1, 0), V3(0, -1, 0)]]) { const q = new Quaternion(), o = V3(); fromTo(a, b, q); a.rotateByQuaternionToRef(q, o); expect(o.subtract(b).length()).toBeLessThan(1e-4); } });
});
