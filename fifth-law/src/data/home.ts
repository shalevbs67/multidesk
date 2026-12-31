import type { Wyrm } from './content';
type P2 = readonly [number, number];
/** The founder's yard: where every animal of the founder rests. First choice first; the next one is used when something was built there. */
export const BEDS: Record<Wyrm, P2[]> = { aetherion: [[-113.6, 4], [-118, 0]], aquaris: [[-88.5, 16], [-120, 16]], verdian: [[-112, -10], [-120, -18]] };
export const HORSE_RAIL = { x: -103, z: 5, ry: Math.PI, stands: [[-104.3, 2.5], [-101.8, 2.5], [-142.1, -10.6], [-140, -10.6], [-137.9, -10.6]] as P2[], yaw: 0, /** a second rail at the mouth of the paddock */ more: [-140, -8.1] as P2 };
/** Warm places in the garden for eggs, and where the young ones like to be. */
export const NESTS: P2[] = [[-98, -17.6], [-101.2, -20], [-97.4, -21.2]];
/** Loads for the building sites wait here, in the open, where a dragon has room above. */
export const LOADS: P2[] = [[-60, -75], [85, -43]];
/** Deserted nests in the wild, each with one cold egg. They are found and brought home. */
export const EGGS: { id: string; at: P2; /** the ground is searched from this height */ y: number; dye: [number, number, number]; shell: [number, number, number] }[] = [
  { id: 'dawn', at: [211, 235], y: 130, dye: [1.12, .62, .42], shell: [.98, .42, .24] }, { id: 'mist', at: [-348, 60], y: 90, dye: [.62, .98, 1.12], shell: [.30, .68, .98] }, { id: 'fern', at: [-696, -506], y: 80, dye: [.72, 1.02, .52], shell: [.38, .78, .26] },
];
