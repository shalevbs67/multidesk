import type { P2 } from '../world/layout';
import type { FarId } from '../world/far';
/** Horses at work and at play, the founder's decisions and what the town becomes later. Pure data; names live in the dictionary. */
// ---------------------------------------------------------------- the race track
export type Skill = 'speed' | 'turn' | 'jump'; export const SKILLS: Skill[] = ['speed', 'turn', 'jump'], SKILL_MAX = 5;
export const TACK = ['shoes', 'bridle', 'saddle'] as const, TACK_COST = [18, 30, 48], TACK_MAX = 3; export type Tack = (typeof TACK)[number];
/** Which piece of gear lifts which skill. */
export const TACK_FOR: Record<Tack, Skill> = { shoes: 'speed', bridle: 'turn', saddle: 'jump' };
export const LAPS = 2, GATES_N = 12;
/** Points in a drill for each step up. */
export const DRILL_AT = [0, 3, 7, 12, 18, 25];
export interface Cup { id: string; /** pace of the rivals, metres a second */ pace: [number, number, number]; pay: [number, number, number]; /** wins needed before */ after: number }
export const CUPS: Cup[] = [{ id: 'meadow', pace: [10.2, 9.7, 9.2], pay: [24, 12, 6], after: 0 }, { id: 'wind', pace: [11.6, 11.1, 10.5], pay: [40, 20, 10], after: 1 }, { id: 'founder', pace: [12.9, 12.3, 11.7], pay: [70, 34, 16], after: 3 }];
// ---------------------------------------------------------------- cargo carts
export interface Cargo { id: string; /** shards on arrival */ pay: number; /** what it costs to load */ cost: number; tint: [number, number, number]; /** luck asked of the road: a delicate load loses more */ risk: number; /** the land that asked for it; Verdania when missing */ to?: FarId }
export const CARGO: Cargo[] = [{ id: 'honey', pay: 22, cost: 4, tint: [1, .80, .42], risk: .2 }, { id: 'glass', pay: 40, cost: 12, tint: [.55, .85, 1], risk: .55 }, { id: 'seeds', pay: 30, cost: 7, tint: [.62, .95, .55], risk: .35 }, { id: 'cloth', pay: 34, cost: 9, tint: [1, .6, .86], risk: .3 },
  { id: 'jars', to: 'solmara', pay: 46, cost: 10, tint: [.60, .85, 1], risk: .4 }, { id: 'shade', to: 'solmara', pay: 40, cost: 8, tint: [1, .72, .40], risk: .3 }, { id: 'beams', to: 'solmara', pay: 54, cost: 14, tint: [.80, .60, .42], risk: .3 }, { id: 'wool', to: 'frostveil', pay: 48, cost: 11, tint: [.96, .92, .88], risk: .3 }, { id: 'logs', to: 'frostveil', pay: 42, cost: 8, tint: [.78, .56, .40], risk: .2 }, { id: 'cakes', to: 'frostveil', pay: 56, cost: 14, tint: [1, .82, .52], risk: .5 }, { id: 'ropes', to: 'nympha', pay: 40, cost: 8, tint: [.92, .84, .60], risk: .2 }, { id: 'lights', to: 'nympha', pay: 52, cost: 13, tint: [1, .90, .50], risk: .5 }, { id: 'grain', to: 'nympha', pay: 44, cost: 9, tint: [.94, .84, .46], risk: .3 }];
/** Hours of the way there and of the way back. */
export const TRIP = 5, TRIP_FAR = 7, CART_UP = [40, 80], CART_MAX = 2;
export const ROAD_EVENTS = ['bridge', 'rain', 'walker', 'herd'] as const; export type RoadEvent = (typeof ROAD_EVENTS)[number];
/** Two answers to each event: hours added, share of the pay, and something the land remembers. */
export const ANSWERS: Record<RoadEvent, { id: string; hours: number; pay: number; deed: number }[]> = { bridge: [{ id: 'repair', hours: 2, pay: 1, deed: 1 }, { id: 'cross', hours: 0, pay: .7, deed: 0 }], rain: [{ id: 'shelter', hours: 2, pay: 1, deed: 0 }, { id: 'ride', hours: 0, pay: .75, deed: 0 }], walker: [{ id: 'take', hours: 1, pay: .9, deed: 2 }, { id: 'greet', hours: 0, pay: 1, deed: 0 }], herd: [{ id: 'wait', hours: 1, pay: 1, deed: 1 }, { id: 'around', hours: 2, pay: 1.15, deed: 0 }] };
export const YARD = { x: -49, z: -8.6, ry: 1.1 };
// ---------------------------------------------------------------- decisions on the spot
/** Something happens where the founder stands. Every answer stays visible in the town for good. */
export interface Matter { id: string; at: P2; /** townspeople who bring it */ who: [string, string]; /** prop of each answer, where it appears, and the reward */ ways: { id: string; mesh: string; x: number; z: number; ry: number; s?: number; deed: number; pay: number; cost?: number }[]; stage: number; /** Verdania or home */ land?: boolean }
export const MATTERS: Matter[] = [
  { id: 'square', at: [-9.6, -10.4], who: ['florist', 'marshal'], stage: 0, ways: [{ id: 'garden', mesh: 'm_garden', x: -13.4, z: -12.4, ry: .8, deed: 2, pay: 0 }, { id: 'stage', mesh: 'm_stage', x: -13.4, z: -12.4, ry: .8, deed: 1, pay: 12 }] },
  { id: 'lamps', at: [6.6, 22], who: ['student', 'baker'], stage: 0, ways: [{ id: 'gold', mesh: 'm_lampgold', x: 5.6, z: 26, ry: 0, deed: 1, pay: 8 }, { id: 'stars', mesh: 'm_lampstar', x: 5.6, z: 26, ry: 0, deed: 2, pay: 0 }] },
  { id: 'oldtree', at: [-26.6, -16.4], who: ['gardener', 'smith'], stage: 1, ways: [{ id: 'keep', mesh: 'm_treebench', x: -21.8, z: -14.4, ry: .4, deed: 2, pay: 0 }, { id: 'carve', mesh: 'm_carving', x: -21.8, z: -14.4, ry: .4, deed: 1, pay: 14 }] },
  { id: 'toll', at: [27.4, 12.8], who: ['merchant', 'porter'], stage: 1, ways: [{ id: 'free', mesh: 'm_welcome', x: 25.6, z: 15.8, ry: -1.9, deed: 3, pay: 0 }, { id: 'toll', mesh: 'm_tollbox', x: 25.6, z: 15.8, ry: -1.9, deed: 0, pay: 30 }] },
  { id: 'school', at: [8.6, 48.6], who: ['scholar', 'student'], stage: 1, ways: [{ id: 'books', mesh: 'm_bookcart', x: 9.8, z: 51.4, ry: -2.4, deed: 2, pay: 0, cost: 10 }, { id: 'sky', mesh: 'm_globe', x: 9.8, z: 51.4, ry: -2.4, deed: 2, pay: 0, cost: 10 }] },
  { id: 'statue', at: [-6.6, -20.6], who: ['storyteller', 'manager'], stage: 2, ways: [{ id: 'horse', mesh: 'm_horse', x: -4.4, z: -24.4, ry: .3, deed: 2, pay: 0, cost: 15 }, { id: 'dragon', mesh: 'm_dragon', x: -4.4, z: -24.4, ry: .3, deed: 2, pay: 0, cost: 15 }] },
  { id: 'feast', at: [15.6, 1.4], who: ['baker', 'tailor'], stage: 2, ways: [{ id: 'table', mesh: 'm_table', x: 19.8, z: 1.6, ry: 1.57, deed: 3, pay: 0, cost: 12 }, { id: 'market', mesh: 'm_awnings', x: 19.8, z: 1.6, ry: 1.57, deed: 1, pay: 25 }] },
  { id: 'water', at: [-39.6, -1.2], who: ['engineer', 'gardener'], stage: 2, ways: [{ id: 'fountain', mesh: 'm_fountain', x: -42.4, z: -6.6, ry: 0, deed: 2, pay: 0, cost: 15 }, { id: 'trough', mesh: 'm_trough', x: -42.4, z: -6.6, ry: 0, deed: 2, pay: 10 }] },
  { id: 'root', at: [-628, -466], who: ['warden_v', 'trader_v'], stage: 0, land: true, ways: [{ id: 'shrine', mesh: 'm_rootshrine', x: -634, z: -467, ry: .6, deed: 2, pay: 0 }, { id: 'swing', mesh: 'm_swing', x: -634, z: -467, ry: .6, deed: 2, pay: 0 }] },
  { id: 'path', at: [-703, -497], who: ['grower_v', 'walker_v'], stage: 0, land: true, ways: [{ id: 'lights', mesh: 'm_caplights', x: -706, z: -493, ry: 0, deed: 2, pay: 0 }, { id: 'dark', mesh: 'm_moths', x: -706, z: -493, ry: 0, deed: 2, pay: 8 }] }];
// ---------------------------------------------------------------- places
/** The rail beside the founder's door, and where the horse stands at it. */
export const DOOR = { x: -85.4, z: -8, ry: 1.25, horse: [-86.9, -8.6, 1.35] as [number, number, number] };
export const PADDOCK = { shed: { x: -145.6, z: 35, ry: -1.57 }, stands: [[-181, -1.2, 0], [-199, -1.2, 0]] as [number, number, number][], hurdles: { z: 32, x: [-176, -184, -192, -200, -208] }, poles: { z: 21.6, x: [-172, -177, -182, -187, -192, -197, -202, -207] }, wait: [[-143.6, 30.6, 2.6], [-141, 32, 2.6], [-138.6, 33.4, 2.6]] as [number, number, number][] };
/** The road of the carts: from the yard, past the founder's house, to the root. The bridge and the forest road follow. */
export const CART_ROAD: P2[] = [[-46, -4.2], [-54, -.4], [-64, -4.2], [-74, -8], [-82, -10.6], [-97, -28], [-116, -42], [-126, -47], [-148, -60], [-172, -80], [-192, -108], [-210, -136], [-222, -154]];
/** From the yard to the head of each new bridge, round the spring in the middle of the village. The bridge and the road of the land follow. */
export const FAR_CARTS: Record<FarId, P2[]> = {
  solmara: [[-46, -4.2], [-34, -4], [-14, -.4], [-9.4, -10], [3, -13], [12.4, -5], [16, 5], [30, 11], [44, 15], [60, 15]], frostveil: [[-46, -4.2], [-34, -4], [-14, 0], [-10, 9.4], [0, 14], [0, 30], [0, 46], [0, 72], [-6, 80], [-14, 92]], nympha: [[-46, -4.2], [-54, -.4], [-64, -4.2], [-74, -8], [-82, -10.6], [-97, -28], [-116, -42], [-126, -47], [-150, -61]] };
