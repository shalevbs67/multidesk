import type { P2 } from '../world/layout';
import { YARD } from './more';
/** What the village can be told to bring, and from where. Pure data; names live in the dictionary under the same ids. */
export const GOODS = ['wood', 'stone', 'food', 'cloth'] as const; export type Good = (typeof GOODS)[number];
export interface Source { /** where it is loaded; null: far away, at the end of the road to Verdania */ at: P2 | null; ry: number; /** hours there and back */ hours: number; /** what one cart holds */ per: number; /** the team that can make it itself */ team: string; icon: string; tint: [number, number, number] }
export const SOURCES: Record<Good, Source> = {
  wood: { at: [-56, -97], ry: .4, hours: 5, per: 4, team: 'forest', icon: 'leaf', tint: [1, .7, .4] }, stone: { at: [-42, 77], ry: 0, hours: 5, per: 3, team: 'mine', icon: 'earth', tint: [.7, .75, .85] },
  food: { at: [-54, -56], ry: 1.2, hours: 4, per: 4, team: 'fish', icon: 'nectar', tint: [1.2, .9, .4] }, cloth: { at: null, ry: 0, hours: 9, per: 5, team: 'herbs', icon: 'weave', tint: [.8, .55, 1.2] } };
export const WAGONS = 3, AMOUNTS = [10, 20, 40, 80], ORDER_MAX = 6, DEPOT: P2 = [YARD.x - 1.5, YARD.z + 6.4];
/** One cart of the founder's own holds more than a cart of the team: it goes there for one thing only. */
export const OWN_LOAD: Record<Good, number> = { wood: 8, stone: 6, food: 8, cloth: 12 };
/** Hours of the day in which carts set out. */
export const OUT = { from: 6, to: 19.5 };
