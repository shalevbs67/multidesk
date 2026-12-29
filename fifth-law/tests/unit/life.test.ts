import { describe, expect, it } from 'vitest';
import { COLOURS, CROW_GIFTS, ENDS, GEAR, GRID, HERD, LETTERS, LOG_N, MAIL_MAX, MATES, PASSENGERS, PORT, STENCILS, TOKENS, TURNS, WARES } from '../../src/data/life';
import * as L from '../../src/quests/life';
const pairs = MATES.flatMap((a, i) => MATES.slice(i + 1).map(b => [a.id, b.id] as const));
describe('crows', () => {
  it('leave one gift the morning after a meal, and never stack or take one back', () => {
    const l = L.newLife(); expect(L.dawn(l, 2)).toBe(false);
    for (let d = 1; d <= 8; d++) { expect(L.feed(l, d)).toBe(true); expect(L.feed(l, d)).toBe(false); expect(L.dawn(l, d)).toBe(false); expect(L.dawn(l, d + 1)).toBe(true); expect(L.dawn(l, d + 2)).toBe(false); expect(L.takeGift(l)).toBe(CROW_GIFTS[(d - 1) % CROW_GIFTS.length]); expect(L.takeGift(l)).toBeNull(); }
  });
  it('spend trinkets only when there are enough', () => { const l = L.newLife(); l.crows.buttons = 2; l.crows.beads = 2; expect(L.payTrinkets(l, 5)).toBe(false); expect(L.trinkets(l)).toBe(4); expect(L.payTrinkets(l, 3)).toBe(true); expect(L.trinkets(l)).toBe(1); });
});
describe('water and nest', () => {
  it('the pond fills only with every log, once', () => { const l = L.newLife(); for (let i = 0; i < LOG_N; i++) { expect(L.filled(l)).toBe(0); expect(L.addLog(l, i)).toBe(true); expect(L.addLog(l, i)).toBe(false); } expect(L.passLife(l, 1)).toBe(false); expect(L.passLife(l, 99)).toBe(true); expect(L.passLife(l, 9)).toBe(false); expect(L.filled(l)).toBe(1); });
  it('the bower goes through every colour', () => { const l = L.newLife(), seen = new Set<string>(); let d = 1; for (let k = 0; k < COLOURS.length; k++) { seen.add(JSON.stringify(L.wants(l))); TOKENS.forEach((_, i) => expect(L.display(l, i, d)).toBe(i === TOKENS.length - 1 ? 2 : 1)); expect(L.bowerNew(l, d)).toBe(false); d += 2; expect(L.bowerNew(l, d)).toBe(true); } expect(seen.size).toBe(COLOURS.length); });
  it('the herd comes back at its interval and only by day', () => { const l = L.newLife(3); expect(L.herdDue(l, 3, HERD.from)).toBe(false); expect(L.herdDue(l, 4, HERD.from)).toBe(true); expect(L.herdDue(l, 4, 3)).toBe(false); L.herdGone(l, 4); expect(L.herdDue(l, 4 + HERD.gap - 1, HERD.from)).toBe(false); expect(L.herdDue(l, 4 + HERD.gap, HERD.from)).toBe(true); });
});
describe('expedition', () => {
  it('every pair with every piece of gear has three different days and an end', () => {
    const ends = new Set<string>(), turns = new Set<string>();
    for (const [a, b] of pairs) for (const g of GEAR) { const l = L.newLife(); expect(L.setOut(l, a, b, g)).toBe(true); expect(L.setOut(l, a, b, g)).toBe(false); const ids: string[] = []; for (let i = 0; i < 3; i++) { ids.push(L.turnOf(l.trek!).id); expect(L.nextLeg(l)).toBe(false); expect(L.trekEnd(l)).toBeNull(); l.trek!.met = true; expect(L.validLife(l)).toBe(true); if (i < 2) expect(L.nextLeg(l)).toBe(true); } expect(new Set(ids).size).toBe(3); ids.forEach(x => turns.add(x)); const e = L.trekEnd(l)!; expect(e.first).toBe(true); ends.add(e.end.id); expect(l.trek).toBeNull(); }
    expect(ends.size).toBe(ENDS.length); expect(turns.size).toBe(TURNS.length);
  });
  it('refuses a pair of one person', () => { expect(L.setOut(L.newLife(), 'healer', 'healer', GEAR[0])).toBe(false); });
});
describe('harbour and letters', () => {
  it('the ship is in port once every week, with different people and goods', () => { let inn = 0, starts = 0, was = false; for (let h = 0; h < 24 * PORT.week * 4; h++) { const now = L.inPort(1 + Math.floor(h / 24), h % 24); if (now) inn++; if (now && !was) starts++; was = now; } expect(starts).toBe(4); expect(inn).toBeGreaterThan(24 * 4);
    const who = new Set<string>(), what = new Set<string>(); for (let w = 0; w < 12; w++) { const d = 1 + w * PORT.week, a = L.aboard(d), g = L.waresOn(d); expect(new Set(a.map(x => x.id)).size).toBe(2); expect(new Set(g.map(x => x.id)).size).toBe(4); a.forEach(x => who.add(x.id)); g.forEach(x => what.add(x.id)); } expect(who.size).toBe(PASSENGERS.length); expect(what.size).toBe(WARES.length); });
  it('letters arrive one a day, wait when the box is full and are never repeated', () => { const l = L.newLife(), seen: string[] = []; for (let d = 1; d <= 60; d++) { const n = L.post(l, d); expect(L.post(l, d)).toBeNull(); if (n) seen.push(n.id); expect(l.mail.box.length).toBeLessThanOrEqual(MAIL_MAX); if (d > 20) [...l.mail.box].forEach(x => L.openLetter(l, x)); } expect(new Set(seen).size).toBe(seen.length); expect(seen.length).toBe(LETTERS.filter(x => x.when === '').length); });
});
describe('workshop and saves', () => {
  it('stencils fit the board and rare ones must be owned', () => { for (const s of STENCILS) { expect(s.bits.length).toBe(GRID.w * GRID.h); expect(L.validBits(s.bits)).toBe(true); } const l = L.newLife(), r = STENCILS.find(s => s.rare)!; expect(L.ownsLook(l, 'stencil', r.id)).toBe(false); l.own.push('stencil_' + r.id); expect(L.ownsLook(l, 'stencil', r.id)).toBe(true); });
  it('a new life survives a round trip and damage is recognised', () => { const l = L.newLife(); l.looks.aetherion = { ...L.newLook(), stencil: STENCILS[0].bits }; expect(L.validLife(JSON.parse(JSON.stringify(l)))).toBe(true); for (const bad of [{ crows: null }, { looks: { a: { ...L.newLook(), wing: 'x' } } }, { looks: { a: { ...L.newLook(), stencil: '##' } } }, { trek: { team: ['healer', 'healer'] } }, { mail: { box: ['nobody'], read: [], day: 1 } }, { bower: { colour: 99, hits: [], next: 0, done: 0 } }]) expect(L.validLife({ ...l, ...bad } as any)).toBe(false); });
});
