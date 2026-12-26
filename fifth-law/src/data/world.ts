import { ISLES, SPOTS } from '../world/layout';
/** Eight approved regions, visible from the first minute. x,y are percentages on world-map.webp. */
export const REGIONS = [{ id: 'elyndor', x: 50, y: 51, open: true }, { id: 'aetheria', x: 41.7, y: 20.2, open: false }, { id: 'drakoria', x: 80.2, y: 24.5, open: false }, { id: 'frostveil', x: 17.2, y: 25.4, open: false }, { id: 'solmara', x: 82.3, y: 52.9, open: false }, { id: 'titanis', x: 16.7, y: 54.1, open: false }, { id: 'verdania', x: 69.3, y: 78.4, open: false }, { id: 'aquarion', x: 32.8, y: 80.7, open: false }] as const;
export const PLACES: { id: string; x: number; z: number; r: number; y?: number }[] = [
  { id: 'village', x: 0, z: 0, r: 34 }, { id: 'home', x: SPOTS.home[0], z: SPOTS.home[1], r: 17 }, { id: 'perch', x: SPOTS.perch[0], z: SPOTS.perch[1], r: 18 }, { id: 'farm', x: SPOTS.farm[0], z: SPOTS.farm[1], r: 22 }, { id: 'gate', x: 0, z: 60, r: 13 }, { id: 'garden', x: SPOTS.garden[0], z: SPOTS.garden[1], r: 11 }, { id: 'stones', x: SPOTS.stones[0], z: SPOTS.stones[1], r: 17 }, { id: 'falls', x: 38, z: 88, r: 20 }, { id: 'lake', x: -20, z: -150, r: 46 }, { id: 'temple', x: ISLES[1].x, z: ISLES[1].z, r: 30, y: 60 }, { id: 'castle', x: ISLES[0].x, z: ISLES[0].z, r: 95, y: 130 }];
export interface NpcDef { id: string; x: number; z: number; face: number; idle: number; route?: [number, number][] }
export const NPCS: NpcDef[] = [
  { id: 'manager', x: 2.2, z: -7.4, face: 3.0, idle: 1 }, { id: 'engineer', x: 34.5, z: 9.6, face: 2.2, idle: 1 }, { id: 'tailor', x: 9.0, z: 9.7, face: -2.4, idle: 2 }, { id: 'researcher', x: 4.6, z: 51, face: 3.4, idle: 3 }, { id: 'tamer', x: -30.6, z: 18.6, face: 2.2, idle: 5 }, { id: 'merchant', x: -9.2, z: -6.4, face: 0.9, idle: 4 },
  { id: 'villager_a', x: -8, z: 13, face: 0, idle: 0, route: [[-7, 12], [6, 12.5], [12, 2], [6, -11], [-6, -11.5], [-12.6, -1]] }, { id: 'villager_b', x: 13, z: 3, face: 0, idle: 0, route: [[12.4, 4.4], [1, 14], [1, 30], [-1, 44], [1, 30], [1.5, 13]] }];
export const GARDEN: [number, number][] = [[-41.5, 19.6], [-34.8, 22.6], [-39.6, 26.2]];
export const HEART = { x: SPOTS.stones[0], z: SPOTS.stones[1], h: 4.9 };
/** Flight course from the perch to the temple isle: x, y, z. */
export const RINGS: [number, number, number][] = [[96, 40, -6], [44, 52, -52], [-14, 60, -84], [-68, 72, -96], [-112, 82, -96]];
