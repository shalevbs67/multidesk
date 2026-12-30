import { describe, expect, it } from 'vitest';
import { ANSWERS, CARGO, CUPS, MATTERS, ROAD_EVENTS, SKILLS, TACK } from '../../src/data/more';
import { HEARTS, LAND_AT } from '../../src/data/verdania';
import { along, answer, asks, awake, betterCart, collect, cupOpen, decide, drill, fit, landLevel, newMore, nextMatter, placed, ride, roll, send, stud, trained, validMore, wake } from '../../src/quests/more';
import { bridgeAt, BRIDGE_LEN, bridgePoint, heightAt, LAP, onLand, trackAt, trackDist, trackPoint, VERD } from '../../src/world/layout';
import { ITEMS } from '../../src/data/content';
import { LOTS } from '../../src/data/settle';
import { YARD } from '../../src/data/more';
import { t } from '../../src/localization/he';
describe('horses in training', () => {
  it('drills and gear lift one skill each, and never go down', () => { const m = newMore(), s = stud(m, 1); expect(m.stud).toHaveLength(2); for (const k of SKILLS) { const was = ride(s)[k]; for (let i = 0; i < 30; i++) drill(s, k, 3); expect(trained(s, k)).toBe(5); expect(ride(s)[k]).toBeGreaterThan(was); } for (const k of TACK) { expect([1, 2, 3].map(() => fit(s, k))).toEqual([true, true, true]); expect(fit(s, k)).toBe(false); } expect(validMore(m)).toBe(true); });
  it('opens the cups one after the other and pays the full prize once', () => { const m = newMore(); expect(CUPS.map(c => cupOpen(m, c.id))).toEqual([true, false, false]); const a = placed(m, 'meadow', 0, 60), b = placed(m, 'meadow', 0, 61); expect(a).toEqual({ pay: CUPS[0].pay[0], first: true, best: true }); expect(b.pay).toBeLessThan(a.pay); expect(b.best).toBe(false); expect(cupOpen(m, 'wind')).toBe(true); expect(placed(m, 'wind', 3, 90).pay).toBe(0); });
  it('has a closed track whose line and distance agree', () => { for (let s = 0; s < LAP; s += 2) for (const o of [-3, 0, 3]) { const p = trackPoint(s, o), d = Math.abs(trackDist(p.x, p.z) - s); expect(Math.abs(trackAt(p.x, p.z) - o)).toBeLessThan(1e-6); expect(Math.min(d, LAP - d)).toBeLessThan(1e-6); expect(Math.abs(heightAt(p.x, p.z) - 14)).toBeLessThan(.4); } });
});
describe('carts', () => {
  it('walks there, asks once, and comes back with the pay', () => { for (const e of ROAD_EVENTS) for (const w of ANSWERS[e]) { const m = newMore(); expect(send(m, 'glass', 0, () => .3)).toBe(true); expect(send(m, 'honey', 0)).toBe(false); m.run!.event = e; let i = 0; while (!asks(m.run) && i++ < 400) roll(m, .1); expect(asks(m.run)).toBe(true); const k = along(m.run!); roll(m, 1); expect(along(m.run!)).toBeCloseTo(k); expect(answer(m, w.id)).toEqual(w); const seen: string[] = []; for (i = 0; i < 400 && along(m.run!) < 1; i++) { const x = roll(m, .1); if (x) seen.push(x); } expect(seen).toEqual(['there', 'home']); const c = CARGO.find(x => x.id === 'glass')!; expect(collect(m)).toBe(Math.round((c.pay + c.cost) * w.pay)); expect(m.run).toBeNull(); expect(m.goods).toBe(1); } });
  it('announces its return once, however long the pay waits', () => { const m = newMore(); send(m, 'honey', 0); let n = 0; for (let i = 0; i < 4000; i++) if (roll(m, .05) === 'home') n++; expect(n).toBe(1); expect(along(m.run!)).toBe(1); expect(collect(m)).toBeGreaterThan(0); });
  it('never gets stuck when nobody answers', () => { const m = newMore(); send(m, 'seeds', 0); for (let i = 0; i < 50; i++) roll(m, 1); expect(along(m.run!)).toBe(1); expect(collect(m)).toBeGreaterThan(0); });
  it('always earns more than it costs, and better carts earn more', () => { for (const c of CARGO) for (const e of ROAD_EVENTS) for (const a of ANSWERS[e]) expect((c.pay + c.cost) * a.pay).toBeGreaterThan(c.cost); const m = newMore(); expect(betterCart(m)).toBeGreaterThan(0); m.cart = 2; expect(betterCart(m)).toBe(0); });
  it('makes the forest town grow', () => { const m = newMore(); expect(landLevel(m)).toBe(0); m.goods = LAND_AT[1]; expect(landLevel(m)).toBe(1); });
});
describe('decisions', () => {
  it('come one a day, keep the answer and end', () => { const m = newMore(); let day = 0, n = 0; for (; day < 60; day++) for (const land of [false, true]) { const x = nextMatter(m, 9, land, day); if (x) { expect(decide(m, x.id, x.ways[n % 2].id, day)).toBeTruthy(); expect(decide(m, x.id, x.ways[0].id, day)).toBeNull(); n++; } } expect(n).toBe(MATTERS.length); expect(validMore(m)).toBe(true); });
  it('stand on solid ground, clear of buildings and of each other', () => { for (const m of MATTERS) for (const w of m.ways) { expect(heightAt(w.x, w.z)).toBeGreaterThan(5); for (const [k, l] of Object.entries(LOTS)) expect(Math.hypot(l.x - w.x, l.z - w.z), `${m.id} ${k}`).toBeGreaterThan(l.r * .8 + 1); } });
});
describe('the forest land', () => {
  it('has one road from shore to shore', () => { for (let s = 0; s <= BRIDGE_LEN; s += 3) { const p = bridgePoint(s), b = bridgeAt(p.x, p.z)!; expect(b.d).toBeLessThan(.2); expect(onLand(p)).toBe(true); } const a = bridgePoint(0), b = bridgePoint(BRIDGE_LEN); expect(Math.abs(heightAt(a.x, a.z) - a.y)).toBeLessThan(.6); expect(Math.abs(heightAt(b.x + Math.sin(b.yaw) * 3, b.z + Math.cos(b.yaw) * 3) - b.y), 'the deck reaches three metres past its end').toBeLessThan(.3); });
  it('wakes each heart once', () => { const m = newMore(); for (const h of HEARTS) { expect(wake(m, h.id)).toBe(true); expect(wake(m, h.id)).toBe(false); } expect(awake(m)).toBe(true); for (const h of HEARTS) expect(Math.hypot(h.x - VERD.x, h.z - VERD.z)).toBeLessThan(196); });
  it('drops damaged saves', () => { expect(validMore(newMore())).toBe(true); for (const bad of [{ hearts: ['x'] }, { trust: 7 }, { goods: NaN }, { matters: { square: 'x' } }, { run: { cargo: 'gold' } }, { stud: [{}] }]) expect(validMore({ ...newMore(), ...bad })).toBe(false); });
});
describe('suits', () => {
  it('have a price, a name and something they do', () => { const L = ITEMS.filter(i => i.slot === 'suit'); expect(L).toHaveLength(4); for (const i of L) { expect(i.price).toBeGreaterThan(0); expect(t('item.' + i.id)).not.toBe('item.' + i.id); expect(t('itemDo.' + i.id)).not.toBe('itemDo.' + i.id); } });
  it('new lots keep their distance from each other and the yard', () => { const L = Object.entries(LOTS).filter(([k]) => k !== 'bridge'); for (const [a, x] of L) { for (const [b, y] of L) if (a < b) expect(Math.hypot(x.x - y.x, x.z - y.z), a + b).toBeGreaterThan(Math.min(x.r, y.r) + 1); expect(Math.hypot(x.x - YARD.x, x.z - YARD.z), a).toBeGreaterThan(x.r + 1); } });
});
