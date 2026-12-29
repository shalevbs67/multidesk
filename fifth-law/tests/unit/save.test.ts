import { describe, expect, it } from 'vitest';
import { newJourney } from '../../src/quests/journey';
import { checksum, pack, parseFile, SAVE_VERSION, SaveError, type SaveData, unpack } from '../../src/save/save';
const data = (): SaveData => ({ version: SAVE_VERSION, at: 1, played: 60, pos: [1, 10, 2], yaw: 0.5, hour: 9, quest: { step: 1, hits: ['b0'] }, lit: [true, false, false, false], bloom: [false, false, false], creature: { trust: 0, flights: 0, dist: 0, pos: [122, 21, 36], yaw: 0 }, safe: [1, 10, 2], journey: newJourney() });
const code = (f: () => unknown) => { try { f(); return 'ok'; } catch (e) { return (e as SaveError).code; } };
describe('saves', () => {
  it('survive a round trip through a file', () => expect(parseFile(JSON.stringify(pack(data())))).toEqual(data()));
  it('refuse damage: truncation, edits, wrong file', () => { const s = JSON.stringify(pack(data())); expect(code(() => parseFile(s.slice(0, 200)))).toBe('bad'); expect(code(() => parseFile(s.replace('"played":60', '"played":61')))).toBe('bad'); expect(code(() => parseFile('{"app":"other"}'))).toBe('bad'); expect(code(() => unpack(null))).toBe('bad'); });
  it('refuse valid checksums over nonsense values', () => { for (const m of [{ pos: [1, null, 2] }, { lit: [true] }, { quest: { step: 1.5, hits: [] } }, { creature: undefined }, { hour: 'x' }]) expect(code(() => unpack(JSON.parse(JSON.stringify(pack({ ...data(), ...m } as any)))))).toBe('bad'); });
  it('name a newer version as such', () => expect(code(() => unpack(pack({ ...data(), version: SAVE_VERSION + 1 })))).toBe('newer'));
  it('migrate version 1', () => { const { safe, ...old } = data(); void safe; const v1: any = { ...old, version: 1, creature: { ...old.creature } }; delete v1.creature.dist; delete v1.journey; const d = unpack({ app: 'fifth-law', sum: checksum(JSON.stringify(v1)), data: v1 }); expect(d.version).toBe(SAVE_VERSION); expect(d.safe).toEqual(d.pos); expect(d.creature.dist).toBe(0); expect(d.journey).toEqual({ ...newJourney(), tips: ['done'] }); });
});
