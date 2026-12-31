import { ISLES, SPOTS, VERD } from '../world/layout';
import { FAR_PLACES } from './lands';
import { MEADOW } from './content';
/** Eight approved regions, visible from the first minute. x,y are percentages on world-map.webp. */
export const REGIONS = [{ id: 'elyndor', x: 50, y: 51, open: true }, { id: 'aetheria', x: 41.7, y: 20.2, open: true }, { id: 'drakoria', x: 80.2, y: 24.5, open: false }, { id: 'frostveil', x: 17.2, y: 25.4, open: true }, { id: 'solmara', x: 82.3, y: 52.9, open: true }, { id: 'titanis', x: 16.7, y: 54.1, open: false }, { id: 'verdania', x: 69.3, y: 78.4, open: true }, { id: 'aquarion', x: 32.8, y: 80.7, open: false }] as const;
export const PLACES: { id: string; x: number; z: number; r: number; y?: number }[] = [
  { id: 'village', x: 0, z: 0, r: 34 }, { id: 'home', x: SPOTS.home[0], z: SPOTS.home[1], r: 17 }, { id: 'perch', x: SPOTS.perch[0], z: SPOTS.perch[1], r: 18 }, { id: 'farm', x: SPOTS.farm[0], z: SPOTS.farm[1], r: 22 }, { id: 'gate', x: 0, z: 57, r: 16 }, { id: 'meadow', x: MEADOW.x, z: MEADOW.z, r: 24 }, { id: 'garden', x: SPOTS.garden[0], z: SPOTS.garden[1], r: 11 }, { id: 'stones', x: SPOTS.stones[0], z: SPOTS.stones[1], r: 17 }, { id: 'falls', x: 38, z: 88, r: 20 }, { id: 'lake', x: -20, z: -150, r: 46 }, { id: 'temple', x: ISLES[1].x, z: ISLES[1].z, r: 30, y: 60 }, { id: 'castle', x: ISLES[0].x, z: ISLES[0].z, r: 95, y: 130 }, { id: 'windhaven', x: 3000, z: 0, r: 64, y: 40 }, { id: 'eyrie', x: 2950, z: -170, r: 40, y: 90 },
  { id: 'rootbridge', x: -222, z: -154, r: 16 }, { id: 'track', x: -190, z: 27, r: 40 }, { id: 'rootown', x: VERD.town[0], z: VERD.town[1], r: 27 }, { id: 'mothertree', x: VERD.tree[0], z: VERD.tree[1], r: 30 }, { id: 'heartglade', x: VERD.glade[0], z: VERD.glade[1], r: 18 }, { id: 'capwood', x: VERD.caps[0], z: VERD.caps[1], r: 20 }, { id: 'giants', x: VERD.range[0], z: VERD.range[1], r: 32 }, ...FAR_PLACES];
export interface NpcDef { id: string; x: number; z: number; face: number; idle: number; route?: [number, number][]; /** borrow another character's body, with these colour shifts for the clothes */ model?: string; dye?: [number, number, number]; /** speaks through its own story, not the usual talk */ quiet?: boolean }
export const NPCS: NpcDef[] = [
  { id: 'manager', x: 2.2, z: -7.4, face: 3.0, idle: 1 }, { id: 'engineer', x: 34.5, z: 9.6, face: 2.2, idle: 1 }, { id: 'tailor', x: 17.6, z: 8.6, face: -2.2, idle: 2 }, { id: 'researcher', x: 4.6, z: 53, face: 3.4, idle: 3 }, { id: 'tamer', x: -30.6, z: 18.6, face: 2.2, idle: 5 }, { id: 'merchant', x: -9.2, z: -6.4, face: 0.9, idle: 4 },
  { id: 'villager_a', x: -8, z: 13, face: 0, idle: 0, route: [[-7, 12], [6, 12.5], [12, 2], [6, -11], [-6, -11.5], [-12.6, -1]] }, { id: 'villager_b', x: 13, z: 3, face: 0, idle: 0, route: [[12.4, 4.4], [1, 14], [1, 27], [0.5, 47], [1, 27], [1.5, 13]] },
  { id: 'gardener', model: 'villager_a', dye: [0.55, 1.15, 0.6], x: -13.2, z: 16.2, face: -2.3, idle: 5 }, { id: 'florist', model: 'villager_b', dye: [1.35, 0.7, 1.05], x: -11.2, z: 14.6, face: 2.4, idle: 4 },
  { id: 'student', model: 'villager_a', dye: [0.55, 0.7, 1.5], x: -8, z: 49, face: 0, idle: 0, route: [[-7, 49], [7, 49], [12, 54.5], [2, 53], [-12, 54.5]] }, { id: 'scholar', model: 'villager_b', dye: [0.7, 0.75, 1.5], x: 15.4, z: 24.4, face: -2.6, idle: 3 },
  { id: 'baker', model: 'villager_b', dye: [1.3, 1.05, 0.6], x: -17.6, z: 4.4, face: 1.7, idle: 2 }, { id: 'porter', model: 'villager_a', dye: [1.25, 0.8, 0.5], x: 13, z: -8, face: 0, idle: 0, route: [[11.5, -11.8], [13.6, 0.5], [9, 9.4], [-9, 9.4], [-13.5, -3], [-8, -12.5]] },
  // newer trades: they borrow a body and wear their own colours
  { id: 'marshal', model: 'tailor', dye: [1.7, 0.75, 0.5], x: 104.5, z: 23.6, face: -2.2, idle: 2 }, { id: 'cartographer', model: 'researcher', dye: [0.55, 1.35, 0.8], x: 6.4, z: 17.8, face: 2.9, idle: 3 }, { id: 'smith', model: 'engineer', dye: [0.75, 0.85, 1.45], x: 19.6, z: -7.2, face: -1.6, idle: 4 }, { id: 'storyteller', model: 'manager', dye: [1.7, 0.7, 1.0], x: -6.6, z: 6.6, face: 2.4, idle: 5 }];
/** Lives in the sky region; loaded with it. */
export const KEEPERS: NpcDef[] = [{ id: 'keeper', model: 'researcher', dye: [0.8, 1.2, 1.5], x: 3004, z: 12, face: 0.3, idle: 3 }, { id: 'weaver', model: 'tailor', dye: [0.7, 1.1, 1.6], x: 2984, z: -6, face: 1.2, idle: 2 }, { id: 'pilot', model: 'merchant', dye: [0.8, 1.0, 1.4], x: 3020, z: -12, face: -0.9, idle: 4 }];
export const GARDEN: [number, number][] = [[-41.5, 19.6], [-34.8, 22.6], [-39.6, 26.2]];
export const HEART = { x: SPOTS.stones[0], z: SPOTS.stones[1], h: 4.9 };
/** First flight, from the perch to the temple isle: bridge, great falls, academy, plaza, lake, spiral. */
export { FIRST_FLIGHT as RINGS } from './content';
/** Sky bells hang above jumping height: only the wind spell reaches them. */
export const CHIMES: [number, number][] = [[-52, 28], [-46, 34], [-56, 20]], CHIME_H = 6.4;
