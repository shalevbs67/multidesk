import { describe, expect, it } from 'vitest';
import { CLOTHS, CRESTS, PAINT } from '../../src/data/emblem';
import { GRID, INKS, STENCILS } from '../../src/data/life';
import { type Emblem, paint, validEmblem } from '../../src/quests/emblem';
import { Journey, newJourney } from '../../src/quests/journey';
import { newFront } from '../../src/quests/frontier';
import { t } from '../../src/localization/he';
const E: Emblem = { c: 'royal', i: 'gold', b: CRESTS[0].bits };
describe('the sign of both towns', () => {
  it('every ready drawing fills the board and has a name', () => { for (const c of [...CRESTS, ...STENCILS]) { expect(c.bits.length).toBe(GRID.w * GRID.h); expect(t('stencil.' + c.id)).not.toContain('stencil'); expect(validEmblem({ ...E, b: c.bits })).toBe(true); } for (const c of CLOTHS) expect(t('cloth.' + c.id)).not.toContain('cloth'); });
  it('refuses an empty or strange drawing', () => { expect(validEmblem({ ...E, b: '.'.repeat(192) })).toBe(false); expect(validEmblem({ ...E, b: '#' })).toBe(false); expect(validEmblem({ ...E, c: 'zz' })).toBe(false); expect(validEmblem(null)).toBe(false); });
  it('paints cloth, ink and a rim', () => { const full = paint({ ...E, b: '#'.repeat(192) }), at = (x: number, y: number) => [...full.slice((y * PAINT.w + x) * 4, (y * PAINT.w + x) * 4 + 3)], ink = INKS[0].c.map(v => Math.sqrt(v) * 255); at(PAINT.w / 2, PAINT.h / 2).forEach((v, i) => expect(Math.abs(v - Math.min(255, ink[i]))).toBeLessThan(9)); const one = paint(E), c = CLOTHS[0].c.map(v => Math.sqrt(v) * 255); [0, 1, 2].forEach(i => expect(Math.abs(one[(PAINT.w * 14 + 14) * 4 + i] - c[i])).toBeLessThan(8)); expect(one[2]).toBeLessThan(one[0]); });
  it('is kept in the save, and a damaged one is dropped alone', () => { const s = newJourney(); s.front = { ...newFront(), day: 5, emblem: E }; expect(new Journey(structuredClone(s)).s.front?.emblem).toEqual(E); (s.front as any).emblem = { c: 1 }; const j = new Journey(structuredClone(s)); expect(j.s.front?.emblem).toBeUndefined(); expect(j.s.front?.day).toBe(5); });
});
