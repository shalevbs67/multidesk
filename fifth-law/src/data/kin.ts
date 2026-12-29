import { VERD } from '../world/layout';
/** The twin towns: how Verdania grows out of friendship, and what comes back to Elyndor. Pure data; every name lives in the dictionary under the same ids. */
const [TX, TZ] = VERD.town;
export type Good = 'seed' | 'resin' | 'wood'; export const GOODS: Good[] = ['seed', 'resin', 'wood'], GOOD_ICON: Record<Good, string> = { seed: 'leaf', resin: 'water', wood: 'act' };
/** Friendship points at which each of the five steps opens. It only ever rises. */
export const BOND_AT = [0, 2, 8, 16, 26, 38], BOND_TOP = BOND_AT.length - 1;
export type Quarter = 'crown' | 'root' | 'bloom'; export const QUARTERS: Quarter[] = ['crown', 'root', 'bloom'], QUARTER_MAX = 4;
/** What a step of a quarter asks for: mostly its own good and a little of another. */
export const QUARTER_GOODS: Record<Quarter, [Good, Good]> = { crown: ['resin', 'wood'], root: ['wood', 'seed'], bloom: ['seed', 'resin'] };
export const QUARTER_ICON: Record<Quarter, string> = { crown: 'air', root: 'earth', bloom: 'leaf' };
/** Faces the middle of the town. */
const f = (x: number, z: number) => Math.atan2(TX - x, TZ - z);
export interface Place { id: string; mesh: string; x: number; z: number; ry: number; /** clear ground around it */ r: number; /** walls: u, v, radius in its own space */ solid: [number, number, number][]; /** seen from here */ far: number; q?: Quarter; level: number; /** height of the walls */ h?: number }
/** What stands on the ground. level: friendship step for the shared places, step of the quarter for the rest. */
export const PLACES: Place[] = [
  { id: 'camp', mesh: 'campring', x: -604, z: -422, ry: f(-604, -422), r: 5.6, solid: [[0, 0, 1]], far: 170, level: 0, h: 1 },
  { id: 'tent0', mesh: 'leaftent', x: -601, z: -416.6, ry: f(-601, -416.6), r: 2.6, solid: [[0, -1.2, .8]], far: 170, level: 0, h: 2 }, { id: 'tent1', mesh: 'leaftent', x: -597.6, z: -422.4, ry: -1.35, r: 2.6, solid: [[0, -1.2, .8]], far: 170, level: 0, h: 2 },
  { id: 'guest', mesh: 'guesttree', x: -616, z: -428, ry: f(-616, -428), r: 5.4, solid: [[0, -1.5, 1.05], [3.1, 3.9, .2], [5.1, 3.9, .2]], far: 260, level: 1, h: 12 },
  { id: 'council', mesh: 'council', x: -602, z: -461, ry: f(-602, -461), r: 5.6, solid: [[0, -.2, .95], [1.15, -2.9, .7], [-1.15, -2.9, .7], ...Array.from({ length: 10 }, (_, i): [number, number, number] => { const a = .62 + i * (6.283 - 1.24) / 9; return [Math.sin(a) * 4.8, Math.cos(a) * 4.8, .42]; })], far: 260, level: 3, h: 3.4 },
  { id: 'root1', mesh: 'root1', x: -640, z: -479, ry: f(-640, -479), r: 5, solid: [[0, -.6, 3.9]], far: 240, q: 'root', level: 1, h: 3 }, { id: 'board', mesh: 'boardrim', x: -640, z: -499, ry: 0, r: 5, solid: [[3.55, 3.55, .3], [-3.55, 3.55, .3], [3.55, -3.55, .3], [-3.55, -3.55, .3]], far: 150, q: 'root', level: 1, h: 1.7 },
  { id: 'root2', mesh: 'root2', x: -652, z: -490, ry: .9, r: 5.6, solid: [[0, -.6, 4.5], [2, 2.4, .9], [-2, 2.4, .9]], far: 240, q: 'root', level: 2, h: 3.4 }, { id: 'root3', mesh: 'root3', x: -636, z: -512, ry: .25, r: 4.6, solid: [[0, -.6, 3.6]], far: 220, q: 'root', level: 3, h: 2.6 },
  { id: 'roothall', mesh: 'roothall', x: -656, z: -504, ry: 1.2, r: 6.4, solid: [[0, 0, 1], ...Array.from({ length: 9 }, (_, i): [number, number, number] => { const a = .75 + i * (6.283 - 1.5) / 8; return [Math.sin(a) * 5.5, Math.cos(a) * 5.5, .9]; })], far: 260, q: 'root', level: 4, h: 3.2 },
  { id: 'bloom1', mesh: 'bloom1', x: -610, z: -479, ry: f(-610, -479), r: 4.4, solid: [[0, 0, 3.2]], far: 240, q: 'bloom', level: 1, h: 3.2 }, { id: 'bloom2', mesh: 'bloom2', x: -598, z: -473, ry: f(-598, -473), r: 4.6, solid: [[0, 0, 3.5]], far: 240, q: 'bloom', level: 2, h: 5 },
  { id: 'bloom3', mesh: 'bloomarch', x: -602, z: -489, ry: f(-602, -489), r: 3.8, solid: [[0, 0, 2.7]], far: 220, q: 'bloom', level: 3, h: 3 }, { id: 'bloom4', mesh: 'bloomarch', x: -586, z: -481, ry: f(-586, -481), r: 3.8, solid: [[0, 0, 2.7]], far: 220, q: 'bloom', level: 3, h: 3 },
  { id: 'bloomhall', mesh: 'bloomhall', x: -606, z: -501.5, ry: .2, r: 5.4, solid: Array.from({ length: 5 }, (_, i): [number, number, number] => { const a = .628 + i * 1.257; return [Math.sin(a) * 4.1, Math.cos(a) * 4.1, .34]; }), far: 260, q: 'bloom', level: 4, h: 3 }];
/** The hanging village: decks in the crowns, from the lowest to the lookout. y is the real height of the floor. */
export const DECKS: { x: number; z: number; y: number; r: number; mesh: string; level: number }[] = [{ x: -622, z: -414, y: 27.4, r: 2.7, mesh: 'cdeck', level: 1 }, { x: -636, z: -416, y: 29.4, r: 3.3, mesh: 'cdeckhut', level: 1 }, { x: -650, z: -423, y: 31.5, r: 2.7, mesh: 'cdeck', level: 2 }, { x: -661, z: -433, y: 33.5, r: 3.3, mesh: 'cdeckhut', level: 2 }, { x: -671, z: -445, y: 35.7, r: 3.3, mesh: 'cdeckhut', level: 3 }, { x: -678, z: -458.5, y: 37.9, r: 2.7, mesh: 'cdeck', level: 3 }, { x: -666, z: -471, y: 40.4, r: 3.5, mesh: 'csummit', level: 4 }];
export const STAIR = { l: 5.6, w: 1, ry: f(-622, -414) };
// ---------------------------------------------------------------- the board of roots and the flower row
export const BOARD = { x: -640, z: -499, size: 1.24, sizes: [3, 4, 5] }, ROW = { x: -616, z: -493, step: 1.7, sizes: [4, 5, 6], ry: .35 }, FLOWERS = 6;
/** Seconds for bronze, silver and gold per deck of the course. */
export const RUN = { bronze: 9, silver: 6.4, gold: 4.9 };
// ---------------------------------------------------------------- the book of the two lands
/** True things about the real world, each found where it can be seen. Verdania and Elyndor side by side. */
export interface Leaf { id: string; x: number; z: number; /** height above the ground; a deck when set */ y?: number; land: 'v' | 'e'; /** appears with this quarter step */ q?: Quarter; level?: number; /** a building that must stand first */ lot?: string }
export const LEAVES: Leaf[] = [
  { id: 'bridge', x: -520, z: -384, land: 'v' }, { id: 'seeds', x: -608.5, z: -418.5, land: 'v' }, { id: 'air', x: VERD.tree[0] + 15.5, z: VERD.tree[1] + 8, land: 'v' }, { id: 'fungi', x: VERD.caps[0] + 4, z: VERD.caps[1] + 13, land: 'v' },
  { id: 'autumn', x: -636, z: -418.6, y: 29.4, land: 'v', q: 'crown', level: 1 }, { id: 'shy', x: -650, z: -425, y: 31.5, land: 'v', q: 'crown', level: 2 }, { id: 'thirst', x: -667.6, z: -472.6, y: 40.4, land: 'v', q: 'crown', level: 4 },
  { id: 'rings', x: -634.5, z: -482.5, land: 'v', q: 'root', level: 1 }, { id: 'ants', x: -645.4, z: -485.2, land: 'v', q: 'root', level: 2 }, { id: 'violet', x: -613.5, z: -474, land: 'v', q: 'bloom', level: 1 }, { id: 'buzz', x: -603, z: -469, land: 'v', q: 'bloom', level: 2 }, { id: 'fig', x: -594, z: -485, land: 'v', q: 'bloom', level: 3 },
  { id: 'yeast', x: -15.4, z: 6.4, land: 'e' }, { id: 'keystone', x: -6.2, z: -21.2, land: 'e', lot: 'arch' }, { id: 'horse', x: -30, z: -8.6, land: 'e' }, { id: 'ice', x: -51, z: -121, land: 'e' }, { id: 'hexagon', x: -35.6, z: 11.6, land: 'e' }, { id: 'sunlight', x: 9.5, z: 9.5, land: 'e' }, { id: 'iron', x: 17.4, z: -5.4, land: 'e' }, { id: 'rainbow', x: 24, z: 92, land: 'e' }];
// ---------------------------------------------------------------- joint decisions and what comes home
export const PACTS: { id: string; ways: [string, string] }[] = [{ id: 'light', ways: ['amber', 'glow'] }, { id: 'path', ways: ['petals', 'caps'] }, { id: 'hail', ways: ['bell', 'ribbons'] }];
export const ENVOYS = ['builder', 'healer', 'trader'] as const; export type Envoy = (typeof ENVOYS)[number];
/** Forest things that take root at home, along the road to the bridge. */
export const HOME: { id: string; good: Good; n: number; mesh: string; at: [number, number, number][] }[] = [
  { id: 'meadow', good: 'seed', n: 3, mesh: 'h_meadow', at: [[-160, -62, 0], [-181, -99.5, 1], [-199, -127, 2]] }, { id: 'lamps', good: 'resin', n: 3, mesh: 'h_lamp', at: [] }, { id: 'arch', good: 'wood', n: 4, mesh: 'h_arch', at: [[-182, -94, Math.atan2(-20, -28)]] }];
/** The two halves of the ring. */
export const TWINS = { e: { mesh: 'twin_e', x: -204, z: -138, ry: 2.3, stone: 12, shards: 30 }, v: { mesh: 'twin_v', x: -530, z: -392, ry: -1, wood: 6 } } as const;
export const HAILS: [number, number, number][] = [[-228.5, -152.5, 2.2], [-513, -379.5, -1]];
// ---------------------------------------------------------------- people of the quarters, each with a useful part
export interface Job { id: string; q?: Quarter; level: number; x: number; z: number; ry: number; y?: number; woman: boolean; act: string; tool?: string; dye: [number, number, number] }
export const JOBS: Job[] = [
  { id: 'elder', level: 0, x: -606.6, z: -423, ry: 1.3, woman: true, act: '', dye: [.75, 1.3, .8] }, { id: 'cook', level: 0, x: -603.4, z: -423.8, ry: -.3, woman: false, act: 'stir', dye: [1.25, .9, .55] },
  { id: 'ropes', q: 'crown', level: 1, x: -634.4, z: -414.4, ry: .8, y: 29.4, woman: false, act: 'sew', dye: [.6, 1.1, 1.3] }, { id: 'birds', q: 'crown', level: 2, x: -659, z: -434.6, ry: 2, y: 33.5, woman: true, act: 'write', tool: 't_scroll', dye: [1.3, 1, .7] }, { id: 'stars', q: 'crown', level: 4, x: -664.2, z: -469, ry: .6, y: 40.4, woman: true, act: 'think', dye: [.7, .8, 1.5] },
  { id: 'fungi', q: 'root', level: 1, x: -636, z: -474.8, ry: 1, woman: true, act: 'pour', tool: 't_can', dye: [1.2, .8, 1.2] }, { id: 'seedkeeper', q: 'root', level: 2, x: -646.2, z: -488.4, ry: 1.6, woman: false, act: 'write', tool: 't_scroll', dye: [.8, 1.2, .6] }, { id: 'healer', q: 'root', level: 3, x: -633, z: -507, ry: .5, woman: true, act: 'stir', dye: [.6, 1.3, 1] },
  { id: 'bees', q: 'bloom', level: 1, x: -615, z: -478.6, ry: -1, woman: true, act: 'greet', dye: [1.45, 1.15, .5] }, { id: 'dyer', q: 'bloom', level: 2, x: -603, z: -474.6, ry: -1.6, woman: false, act: 'stir', dye: [1.4, .65, 1] }, { id: 'dancer', q: 'bloom', level: 4, x: -604.6, z: -499.8, ry: 0, y: undefined, woman: true, act: 'cheer', dye: [1.45, .75, .95] }];
/** The fair of the two towns: evening hours and how many days between two of them. */
export const FAIR = { from: 18, to: 23, every: 3 };
