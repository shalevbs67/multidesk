import type { Wyrm } from './content';
type P2 = readonly [number, number];
/** The founder's yard: where every animal of the founder rests. First choice first; the next one is used when something was built there. */
export const BEDS: Record<Wyrm, P2[]> = { aetherion: [[-113.6, 4], [-118, 0]], aquaris: [[-88.5, 16], [-120, 16]], verdian: [[-112, -10], [-120, -18]] };
export const HORSE_RAIL = { x: -103, z: 5, ry: Math.PI, stands: [[-104.3, 2.5], [-101.8, 2.5]] as P2[], yaw: 0 };
/** Warm places in the garden for eggs, and where the young ones like to be. */
export const NESTS: P2[] = [[-98, -17.6], [-101.2, -20], [-97.4, -21.2]];
