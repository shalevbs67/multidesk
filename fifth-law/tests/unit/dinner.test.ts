import { describe, expect, it } from 'vitest';
import { DINNER, RECIPES } from '../../src/data/dinner';
import { eaten, invite, laid, newTable, validTable } from '../../src/quests/dinner';
import { cookDish, newPocket, validPocket } from '../../src/quests/pocket';
import { FITS, Journey, newJourney } from '../../src/quests/journey';
import { lines, t } from '../../src/localization/he';
describe('dinner', () => {
  it('is asked by a friend in the evening, once, and waits until ten', () => { const s = newTable(); expect(invite(s, 0, 12, ['a'])).toBeNull(); expect(invite(s, 0, 17, [])).toBeNull(); expect(invite(s, 0, 17, ['a'])).toBe('a'); expect(invite(s, 0, 18, ['b'])).toBeNull(); expect(laid(s, 0, 21.9)).toBe(true); expect(laid(s, 0, 22.1)).toBe(false); expect(s.who).toBeNull(); expect(s.next).toBe(1); });
  it('a missed evening is asked again, also after a sleep', () => { const s = newTable(); invite(s, 3, 17, ['a']); expect(laid(s, 4, 9)).toBe(false); expect(invite(s, 4, 16, ['a'])).toBe('a'); });
  it('brings every recipe once, and each can be cooked at home', () => { const s = newTable(), p = newPocket(); for (let d = 0, i = 0; i < RECIPES.length; i++, d += DINNER.every) { expect(invite(s, d, 18, ['a', 'b'])).toBeTruthy(); const e = eaten(s, d); expect(e.fresh).toBe(true); expect(cookDish(p, e.r, d)).toBe(true); if (e.r.gives !== 'tea' && e.r.gives !== 'soup') expect(cookDish(p, e.r, d)).toBe(false); expect(validPocket(p)).toBe(true); } invite(s, 99, 18, ['a']); expect(eaten(s, 99).fresh).toBe(false); expect(validTable(JSON.parse(JSON.stringify(s)))).toBe(true); expect(validTable({ ...s, got: ['zz'] })).toBe(false); for (const r of RECIPES) { expect(lines(`dinner.${r.id}.story`).length).toBe(3); expect(t(`dinner.${r.id}.name`)).not.toContain('dinner'); } });
});
describe('the wardrobe and the notebook', () => {
  it('keeps seven looks and puts one on at a touch', () => { const j = new Journey(newJourney()); expect(FITS).toBe(7); j.keepFit(0); j.s.own.push('suit_wind', 'robe_tide'); j.wear('suit_wind'); j.wear('robe_tide'); j.keepFit(6); expect(j.isFit(6)).toBe(true); expect(j.isFit(0)).toBe(false); j.wearFit(0); expect(j.s.on.suit).toBeUndefined(); expect(j.s.on.robe).toBe('robe_founder'); j.wearFit(6); expect(j.s.on.suit).toBe('suit_wind'); expect(j.keepFit(7)).toBe(false); expect(j.wearFit(3)).toBe(false); expect(new Journey(structuredClone(j.s)).s.fits?.length).toBe(7); expect(new Journey({ ...structuredClone(j.s), fits: [{ robe: 'zz' }] as never }).s.fits).toBeUndefined(); });
  it('writes down where a pair of spells was found, only the first time', () => { const j = new Journey(newJourney()); j.combo('storm', [2, 10, 20]); j.combo('storm', [5, 0, 0]); expect(j.s.seen).toEqual({ storm: [2, 10, 20] }); });
});
