import type { Dye, Stranger } from './settle';
import type { Family } from './spells';
import { HOMES } from './settle';
/** Visitors from the other lands, the walks they enjoy, and the homes of those who stay. Pure data; names live in the dictionary under the same ids. */
export type Taste = 'calm' | 'lively' | 'craft' | 'nature' | 'food' | 'sky'; export const TASTES: Taste[] = ['calm', 'lively', 'craft', 'nature', 'food', 'sky'];
export interface Party { /** the land they come from */ id: string; two: [Stranger, Stranger]; likes: [Taste, Taste] }
const p = (land: string, i: number, woman: boolean, f: Family, dye: Dye): Stranger => ({ id: `v_${land}${i}`, woman, f, dye });
export const PARTIES: Party[] = [
  { id: 'verdania', two: [p('verdania', 0, true, 'water', [.55, 1.45, .6]), p('verdania', 1, false, 'earth', [.95, 1.2, .45])], likes: ['nature', 'calm'] }, { id: 'solmara', two: [p('solmara', 0, false, 'fire', [1.65, 1.15, .4]), p('solmara', 1, true, 'fire', [1.5, .75, .35])], likes: ['lively', 'food'] },
  { id: 'aquarion', two: [p('aquarion', 0, true, 'water', [.4, 1.05, 1.6]), p('aquarion', 1, false, 'water', [.5, 1.3, 1.35])], likes: ['calm', 'food'] }, { id: 'frostveil', two: [p('frostveil', 0, false, 'air', [1.2, 1.35, 1.6]), p('frostveil', 1, true, 'air', [.85, 1.05, 1.65])], likes: ['craft', 'calm'] },
  { id: 'aetheria', two: [p('aetheria', 0, true, 'air', [1.15, .95, 1.6]), p('aetheria', 1, false, 'air', [1.5, 1.35, .9])], likes: ['sky', 'lively'] }, { id: 'titanis', two: [p('titanis', 0, false, 'earth', [1.1, .85, .65]), p('titanis', 1, true, 'earth', [.75, .75, .85])], likes: ['craft', 'nature'] },
  { id: 'drakoria', two: [p('drakoria', 0, true, 'fire', [1.6, .45, .35]), p('drakoria', 1, false, 'fire', [.75, .4, .4])], likes: ['sky', 'food'] }];
/** Where a walk may lead. Some open only once the building stands. */
export interface Stop { id: string; x: number; z: number; tags: Taste[]; lot?: string }
export const STOPS: Stop[] = [
  { id: 'square', x: 8, z: -6, tags: ['lively'] }, { id: 'garden', x: -34, z: 17, tags: ['nature', 'calm'] }, { id: 'stable', x: -72, z: -30, tags: ['nature', 'lively'] }, { id: 'academy', x: 4, z: 50, tags: ['calm', 'craft'] }, { id: 'perch', x: 110, z: 32, tags: ['sky', 'nature'] }, { id: 'farm', x: -58, z: -56, tags: ['food', 'nature'] }, { id: 'home', x: -80, z: -3, tags: ['calm', 'craft'] },
  { id: 'inn', x: -25, z: -33, tags: ['food', 'lively'], lot: 'inn' }, { id: 'trade', x: -58, z: -5, tags: ['food', 'lively'], lot: 'trade1' }, { id: 'forge', x: 70, z: 13, tags: ['craft'], lot: 'craft1' }, { id: 'theatre', x: -97, z: 28, tags: ['lively'], lot: 'theatre' }, { id: 'bath', x: -17, z: 92, tags: ['calm'], lot: 'bathhouse' }, { id: 'guild', x: 0, z: 94, tags: ['craft'], lot: 'guildhall' }, { id: 'stairs', x: -112, z: -49, tags: ['sky'], lot: 'stairtower' }];
/** Where a party waits to be greeted. */
export const GATE_IN = { x: -13, z: -27.5 };
export const WALK = 3, EVERY = 2, BOND_STEP = 4, BOND_MAX = 5;
/** Three neighbourhoods, for whoever looks for a home. */
export const AREAS: { id: string; lots: string[] }[] = [{ id: 'heart', lots: ['h1', 'h2', 'h3', 'h5'] }, { id: 'green', lots: ['h0', 'h4', 'h7', 'h10'] }, { id: 'edge', lots: ['h6', 'h8', 'h9', 'h11'] }];
export const HOME_LOTS = Array.from({ length: HOMES }, (_, i) => 'h' + i), HEART_MAX = 5;
