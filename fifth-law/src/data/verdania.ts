import { VERD } from '../world/layout';
import type { Family } from './spells';
import type { NpcDef } from './world';
import type { Power } from './content';
/** The forest land: where everything stands. Pure data; names live in the dictionary under the same ids. */
const [TX, TZ] = VERD.town, [CX, CZ] = VERD.caps, [GX, GZ] = VERD.glade, [RX, RZ] = VERD.range, [MX, MZ] = VERD.tree;
/** Three hearts of the forest sleep. Each one wakes to one element. */
export const HEARTS: { id: string; x: number; z: number; cast: Family; /** height above the ground, when it grows on something */ up: number }[] = [{ id: 'glade', x: GX, z: GZ, cast: 'water', up: 0 }, { id: 'caps', x: CX - 3, z: CZ - 6, cast: 'fire', up: 13.6 }, { id: 'range', x: RX + 3, z: RZ + 2, cast: 'earth', up: 0 }];
/** Springy caps: x, z, size and how hard they throw. */
export const BOUNCERS: [number, number, number, number][] = [[CX + 5, CZ - 1, 1, 15], [CX - 1, CZ + 5, 1.1, 24], [CX + 8, CZ - 10, .9, 15], [GX + 11, GZ + 9, 1, 15], [MX + 35, MZ - 8, 1.1, 21], [RX + 24, RZ + 14, 1, 17]];
/** Houses of the town: mesh, x, z, heading, size, the trade level that brings it (0 stands from the start), solid radius. */
export const HOUSES: [string, number, number, number, number, number, number][] = [['hall', TX, TZ + 1, 0, 1, 0, 0], ['trunkhouse', TX - 13, TZ + 9, 2.2, 1, 0, 3.7], ['capHouse', TX + 13, TZ + 10, -2.3, 1, 0, 3], ['podhouse', TX - 15, TZ - 7, .9, 1, 0, 0], ['capHouse', TX + 15, TZ - 7, -.9, .92, 1, 2.8], ['trunkhouse', TX + 2, TZ + 20, 3.1, 1.05, 2, 3.9], ['podhouse', TX - 22, TZ + 3, 1.6, 1.05, 3, 0], ['capHouse', TX + 22, TZ + 3, -1.6, 1.1, 4, 3.3]];
export const STALLS: [number, number, number, number][] = [[TX - 7.4, TZ - 9, .55, 0], [TX + 7.6, TZ - 8.6, -.6, 0], [TX - 9.8, TZ + 1, 1.5, 1], [TX + 9.8, TZ + 2, -1.6, 2]];
/** Deliveries from Elyndor that raise the town: at these totals another house grows. */
export const LAND_AT = [0, 1, 3, 6, 10], LAND_MAX = LAND_AT.length - 1;
/** People of the forest, in borrowed bodies and their own colours. */
export const FOREST_FOLK: NpcDef[] = [
  { id: 'warden_v', model: 'researcher', dye: [.55, 1.35, .7], x: TX + 1.5, z: TZ - 6.6, face: 3.0, idle: 3 }, { id: 'trader_v', model: 'villager_a', dye: [.7, 1.3, .55], x: TX - 6.4, z: TZ - 10.4, face: -2.6, idle: 4 },
  { id: 'grower_v', model: 'villager_b', dye: [1.45, .75, 1.1], x: TX + 6.4, z: TZ - 10, face: 2.5, idle: 5 }, { id: 'walker_v', model: 'villager_a', dye: [1.25, 1.05, .5], x: TX - 10, z: TZ - 12, face: 0, idle: 0, route: [[TX - 11, TZ - 13], [TX + 11, TZ - 13], [TX + 15, TZ + 2.4], [TX + 6, TZ + 13.6], [TX - 7, TZ + 13.4], [TX - 16.4, TZ + 2]] }, { id: 'keeper_v', model: 'tamer', dye: [.6, 1.3, .8], x: RX + 17, z: RZ + 13, face: -2.2, idle: 2 }];
/** Where the third dragon waits while the friendship is young, and its own place after that. */
export const MEET = { x: MX + 15, z: MZ + 19 }, NEST3 = { x: VERD.nest[0], z: VERD.nest[1] };
export const VERDIAN_POWERS: Power[] = [{ id: 'leaf_breath', key: 1, cost: 10, cooldown: 0.6, color: '#a6ee6a', icon: 'breath' }, { id: 'seed_dash', key: 2, cost: 14, cooldown: 1.4, color: '#ffd37a', icon: 'dash' }, { id: 'bark_guard', key: 3, cost: 18, cooldown: 4, color: '#d8b98a', icon: 'guard' }, { id: 'root_storm', key: 4, cost: 42, cooldown: 9, color: '#7fe08a', icon: 'storm' }];
/** Herds: kind, centre, radius of wandering, how many, sizes. */
export const BEASTS: { kind: 'longneck' | 'frillhorn'; x: number; z: number; r: number; k: number[] }[] = [{ kind: 'longneck', x: RX, z: RZ, r: 24, k: [1.25, 1.05, .55] }, { kind: 'frillhorn', x: GX + 6, z: GZ - 20, r: 16, k: [1.05, .9, .5] }];
