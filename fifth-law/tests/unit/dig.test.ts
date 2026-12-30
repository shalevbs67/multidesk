import { describe, expect, it } from 'vitest';
import { BONES, SMALL } from '../../src/data/dig';
import { found, kept, layer, left, newDig, opened, place, validDig, waiting, whole } from '../../src/quests/dig';
import { Journey, newJourney } from '../../src/quests/journey';
import { newFront } from '../../src/quests/frontier';
describe('the dig', () => {
  it('gives two layers a day, all seven bones and all five small finds', () => { const d = newDig(); let day = 1; for (let i = 0; i < 40 && (!whole(d) || d.small.length < SMALL.length); i++) { if (!left(d, day)) day++; const L = layer(d); opened(d, day); if (L.bone) found(d, L.bone); if (L.small) kept(d, L.small); for (const b of waiting(d)) expect(place(d, b, b)).toBe(true); expect(validDig(JSON.parse(JSON.stringify(d)))).toBe(true); } expect(whole(d)).toBe(true); expect(d.small.length).toBe(SMALL.length); expect(day).toBeLessThan(7); expect(layer(d)).toEqual({ bone: null, small: null, glints: 6 }); });
  it('a bone fits only its own place, and only once', () => { const d = newDig(); found(d, 'tail'); expect(place(d, 'tail', 'skull')).toBe(false); expect(place(d, 'skull', 'skull')).toBe(false); expect(place(d, 'tail', 'tail')).toBe(true); expect(place(d, 'tail', 'tail')).toBe(false); });
  it('is kept in the save, and a damaged one is dropped alone', () => { const s = newJourney(); s.front = { ...newFront(), dig: { got: [BONES[0]], put: [], small: ['fish'], day: 1, n: 1, all: 1 } }; expect(new Journey(structuredClone(s)).s.front?.dig?.small).toEqual(['fish']); s.front.dig!.put = ['skull']; const j = new Journey(structuredClone(s)); expect(j.s.front?.dig).toBeUndefined(); expect(j.s.front).toBeTruthy(); });
});
