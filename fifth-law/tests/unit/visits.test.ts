import { describe, expect, it } from 'vitest';
import { AREAS, GATE_IN, HOME_LOTS, PARTIES, STOPS, WALK } from '../../src/data/visits';
import { arrive, atGate, greet, head, hearts, kind, level, movein, newVisits, options, part, plots, settleAt, shown, validVisits } from '../../src/quests/visits';
import { cook, cool, MEALS, newPocket, ROOFS, validPocket, WARM } from '../../src/quests/pocket';
import { newSettle, settleIn } from '../../src/quests/settle';
import { LOTS } from '../../src/data/settle';
import { t, lines } from '../../src/localization/he';
import { Journey, newJourney } from '../../src/quests/journey';
import { newFront } from '../../src/quests/frontier';
const tour = (v = newVisits(), s = newSettle(), day = 0, best = true) => { greet(v, day); while (!shown(v)) { const L = options(v, s), p = PARTIES.find(x => x.id === v.host!.id)!, q = best ? L.find(x => x.tags.some(t2 => p.likes.includes(t2))) ?? L[0] : L[0]; head(v, q.id); arrive(v); } return part(v, day, s.folk)!; };
describe('visits', () => {
  it('bring every land in turn and always offer one good guess', () => { const v = newVisits(), s = newSettle(), seen: string[] = []; for (let d = 0, i = 0; i < PARTIES.length; i++, d += 2) { expect(atGate(v, d)).toBeTruthy(); const p = greet(v, d)!; seen.push(p.id); const L = options(v, s); expect(L.length).toBe(3); expect(L.some(x => x.tags.some(q => p.likes.includes(q)))).toBe(true); while (!shown(v)) { head(v, options(v, s)[0].id); arrive(v); } part(v, d, []); expect(atGate(v, d + 1)).toBeNull(); } expect(new Set(seen).size).toBe(PARTIES.length); });
  it('always help the friendship, and more when well chosen', () => { const a = tour(), b = tour(newVisits(), newSettle(), 0, false); expect(b.pay).toBeGreaterThan(0); expect(a.likes).toBeGreaterThanOrEqual(b.likes); expect(a.likes).toBeGreaterThanOrEqual(WALK - 1); });
  it('end with someone who wants to stay, never twice', () => { const v = newVisits(), s = newSettle(), came: string[] = []; for (let i = 0; i < 80; i++) { const r = tour(v, s, i * 2); if (r.stay) { came.push(r.stay); settleIn(s, r.stay); } } expect(new Set(came).size).toBe(came.length); expect(came.length).toBe(PARTIES.length * 2); expect(level(v, 'verdania')).toBe(5); });
  it('never offer a building that does not stand', () => { const s = newSettle(), v = newVisits(); greet(v, 0); expect(options(v, s).every(x => !x.lot)).toBe(true); expect(STOPS.every(x => !x.lot || x.lot in LOTS)).toBe(true); expect(Math.hypot(GATE_IN.x, GATE_IN.z)).toBeLessThan(40); });
});
describe('homes', () => {
  it('give a choice between neighbourhoods until all are full', () => { const v = newVisits(), s = newSettle(); for (let i = 0; i < 12; i++) { const L = plots(v, s); expect(L.length).toBeGreaterThan(0); expect(settleAt(v, s, 'x' + i, L[L.length - 1].lot)).toBeTruthy(); } expect(plots(v, s)).toEqual([]); expect(settleAt(v, s, 'late')).toBeNull(); expect(v.homes.late).toBeTruthy(); expect(AREAS.flatMap(a => a.lots).sort()).toEqual([...HOME_LOTS].sort()); });
  it('remember who already lived here', () => { const v = newVisits(), s = newSettle(); s.lots.h0 = 0; s.lots.h1 = 0; s.folk = ['potter', 'cook']; movein(v, s); expect(Object.values(v.homes).sort()).toEqual(['h0', 'h1']); });
  it('grow close by one kindness a day', () => { const v = newVisits(); expect(kind(v, 'a', 'gift', 0)).toBe(2); expect(kind(v, 'a', 'tea', 0)).toBe(0); expect(kind(v, 'a', 'tea', 1)).toBe(1); for (let d = 2; d < 9; d++) kind(v, 'a', 'gift', d); expect(hearts(v, 'a')).toBe(5); });
});
describe('the pocket house', () => {
  it('cooks', () => { const p = newPocket(); expect(cook(p, 'tea', 1)).toBe(true); expect(p.warm?.left).toBe(WARM); cool(p, 5); expect(p.warm).toBeTruthy(); cool(p, 5); expect(p.warm).toBeNull(); expect(cook(p, 'cake', 1)).toBe(true); expect(cook(p, 'cake', 1)).toBe(false); expect(cook(p, 'cake', 2)).toBe(true); });
});
describe('their save and words', () => {
  it('drops only what is damaged', () => { const j = newJourney(); j.front = { ...newFront(), visits: newVisits(), pocket: newPocket() }; expect(new Journey(structuredClone(j)).s.front?.visits).toBeTruthy(); for (const bad of [{ next: NaN }, { host: { id: 'x' } }, { homes: { a: 'nowhere' } }, { hearts: { a: { n: 9, day: 0 } } }]) expect(validVisits({ ...newVisits(), ...bad })).toBe(false); for (const bad of [{ at: [1, 2] }, { roof: 'x' }, { warm: { id: 'x', left: 1 } }]) { expect(validPocket({ ...newPocket(), ...bad })).toBe(false); const q = structuredClone(j); Object.assign(q.front!.pocket!, bad); const k = new Journey(q).s.front!; expect(k.pocket).toBeUndefined(); expect(k.visits).toBeTruthy(); } });
  it('are complete', () => { const err: string[] = [], old = console.error; console.error = (...a: unknown[]) => { err.push(a.join(' ')); }; for (const p of PARTIES) { t(`regions.${p.id}.name`); t(`visit.${p.id}.hint`); t(`visit.${p.id}.bye`); expect(lines(`visit.${p.id}.hello`).length).toBe(2); for (const q of p.two) t('visit.folk.' + q.id); } for (const x of STOPS) for (const k of ['stop', 'stopDo', 'say']) t(`visit.${k}.${x.id}`); for (const a of AREAS) { t(`visit.area.${a.id}.name`); t(`visit.area.${a.id}.desc`); } for (const m of MEALS) for (const k of ['name', 'do', 'done']) t(`pocket.meal.${m}.${k}`); for (const r of ROOFS) t('pocket.roof.' + r); for (const f of ['fire', 'water', 'air', 'earth']) expect(lines('visit.story.' + f).length).toBe(3); console.error = old; expect(err).toEqual([]); });
});
