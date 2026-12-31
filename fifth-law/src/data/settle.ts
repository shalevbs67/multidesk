import type { Family } from './spells';
/** The growing town: building sites, offers, guests, disputes, wanted creatures and the mine. Pure data; names live in the dictionary under the same ids. */
export type Quarter = 'craft' | 'trade' | 'nature'; export const QUARTERS: Quarter[] = ['craft', 'trade', 'nature'], QUARTER_MAX = 2;
export const STAGE_AT = [0, 5, 13, 24, 38, 55, 75, 100, 130, 165], STAGES = STAGE_AT.length;
/** x, z, half width, half depth of a wall; or x, z, radius of something round. In the building's own directions. */
export type Solid = [number, number, number, number] | [number, number, number];
export interface Lot { x: number; z: number; ry: number; /** cleared radius */ r: number; mesh: string; pack: 'settle' | 'town' | 'village' | 'more'; /** game hours of work */ hours: number; /** height that rises out of the ground */ h: number; solid: Solid[]; /** lanterns that glow at night: x, y, z */ glow?: [number, number, number]; s?: number }
const ring = (r: number, a: number, b: number, n: number): Solid[] => Array.from({ length: n }, (_, i) => { const q = a + (b - a) * i / (n - 1); return [Math.cos(q) * r, Math.sin(q) * r, .22] as Solid; });
const house = (x: number, z: number, ry: number, mesh: string, hx: number, hz: number, h = 11): Lot => ({ x, z, ry, r: 4.6, mesh, pack: 'town', hours: 12, h, solid: [[0, 0, hx, hz]], glow: [0, 2.6, hz + .6] });
const tall = (x: number, z: number, ry: number, mesh: string): Lot => ({ x, z, ry, r: 6.4, mesh, pack: 'more', hours: 12, h: 13, solid: [[0, 0, 3.3, 3.8]], glow: [0, 2.6, 4.3] });
export const LOTS: Record<string, Lot> = {
  inn: { x: -30, z: -37.5, ry: 2.356, r: 7, mesh: 'inn', pack: 'settle', hours: 3, h: 14, solid: [[0, 0, 4.6, 3.3], [4.95, -1.2, 1.6], [-4.2, 5, .16], [-2.1, 5, .16], [1.7, 5, .16], [4.2, 5, .16], [-3.2, 4.25, .75, .45], [3, 4.25, .75, .45]], glow: [0, 2.6, 5.2] },
  h0: house(-73, 19, 2.4, 'residence', 3.1, 3.2), h1: house(-43, -25, .9, 'cottage', 2.5, 2.7, 9), h2: house(-8, -41, -1, 'cottage', 2.5, 2.7, 9), h3: house(5, -43, -.4, 'residence', 3.1, 3.2), h4: house(-31, 34, 2.9, 'cottage', 2.5, 2.7, 9), h5: house(-41, -39, 1.7, 'tailor', 3.5, 2.9, 11),
  // the west quarter by the race track, and more houses along the roads
  h6: tall(-116, 36, 2.75, 'h_row1'), h7: tall(-80, 30, 3.41, 'h_row2'), h8: tall(126, 34, 4.72, 'h_row3'), h9: tall(80, 34, 2.49, 'h_row1'), h10: tall(-42, -96, 4.85, 'h_row2'), h11: tall(-128, 16, 0, 'h_row3'),
  theatre: { x: -98, z: 36, ry: 3.01, r: 6.8, mesh: 'theatre', pack: 'more', hours: 20, h: 12, solid: [[0, 0, 5.5]], glow: [0, 2.8, 6.2] }, bathhouse: { x: -24, z: 92, ry: 1.44, r: 6.8, mesh: 'bathhouse', pack: 'more', hours: 20, h: 9, solid: [[0, 0, 4.8, 4.3]], glow: [0, 2.6, 5] },
  guildhall: { x: -4, z: 100, ry: 3.93, r: 8.4, mesh: 'guildhall', pack: 'more', hours: 26, h: 17, solid: [[0, 0, 5.9, 3.7]], glow: [0, 3, 4.6] }, stairtower: { x: -116, z: -56, ry: 5.63, r: 8, mesh: 'stairtower', pack: 'more', hours: 26, h: 16, solid: [[0, 0, 3.4, 3.8]], glow: [0, 2.8, 4.6] },
  craft1: { x: 74, z: 7, ry: -.5, r: 6.4, mesh: 'q_craft', pack: 'settle', hours: 18, h: 8, solid: [[0, -3.2, 4.1, .3], [-4, 0, .3, 3.2], [4, 0, .3, 3.2], [-1.35, 3.2, .3], [1.35, 3.2, .3], [-2.4, -1.2, 1.1, .55], [2.7, -2.3, .9, .8], [5.25, 0, .6, 2], [-5.2, 2.6, .3]], glow: [0, 2.7, 3.4] },
  craft2: { x: 68, z: 28, ry: 2.6, r: 4.6, mesh: 'q_craft2', pack: 'settle', hours: 18, h: 11, solid: [[0, 0, 2.2], [3, 1.2, .55, 1.5]], glow: [0, 2.4, 2.6] },
  trade1: { x: -62, z: -11.5, ry: .5, r: 5.8, mesh: 'q_trade', pack: 'settle', hours: 18, h: 9.6, solid: [[0, 0, 3.6]], glow: [0, 3, 4] },
  trade2: { x: -45, z: -13, ry: .1, r: 4.6, mesh: 'q_trade2', pack: 'settle', hours: 18, h: 4, solid: [[-3.3, -2.8, .2], [3.3, -2.8, .2], [-3.3, 2.8, .2], [3.3, 2.8, .2], [-1.3, -.2, 1, 1.5], [2.35, -1.1, .6, .9], [2.4, .75, .6], [1.6, 2.1, .3]], glow: [0, 2.8, 0] },
  nature1: { x: -66, z: 27, ry: 1.9, r: 5, mesh: 'q_nature', pack: 'settle', hours: 18, h: 10.3, solid: [[0, 0, 2.3]], glow: [1.2, 5, 2.4] },
  nature2: { x: -57, z: 39.5, ry: 2.6, r: 4.2, mesh: 'q_nature2', pack: 'settle', hours: 18, h: 3.6, solid: [[0, -.9, 1.6], [-1.9, 1.95, .4, .9], [1.9, 1.95, .4, .9], ...[-1.9, .2, 2.3].flatMap(z => [[-2.5, z, .15], [2.5, z, .15]] as Solid[])], glow: [0, 2.2, 0] },
  arch: { x: -10.5, z: -23, ry: .464, r: 4.8, mesh: 'archgate', pack: 'settle', hours: 8, h: 7, solid: [[-3.5, 0, .66, .66], [3.5, 0, .66, .66]], glow: [0, 4, 0] },
  bridge: { x: 47, z: -14, ry: Math.PI / 2, r: 0, mesh: 'bridge', pack: 'village', hours: 14, h: 5, solid: [], s: 1.75 },
  monument: { x: 10, z: -21.5, ry: 0, r: 4, mesh: 'monument', pack: 'settle', hours: 24, h: 8.6, solid: [[0, 0, 2.6]], glow: [0, 2.4, 2.2] },
  mine: { x: -45, z: 89.6, ry: Math.PI, r: 6.5, mesh: 'mineportal', pack: 'settle', hours: 10, h: 6, solid: [[-3.7, -.9, 1.75], [3.7, -.9, 1.75], [-5, .2, 1.1], [4.9, .1, 1.1], [0, -2.2, 2.2, .5], [0, 3.3, .6, .85]], glow: [0, 2.5, 1.6] },
  wk_paddock: { x: -20, z: -24.5, ry: .4, r: 3.4, mesh: 'wk_paddock', pack: 'settle', hours: 8, h: 2.4, solid: [...ring(2.7, .7, 6.19, 26), [.3, -.9, .9], [-1, .6, .7]], glow: [2, 1.7, 1.7] },
  wk_maps: { x: 11, z: 31, ry: -2.5, r: 2.6, mesh: 'wk_maps', pack: 'settle', hours: 8, h: 3.2, solid: [[0, 0, 1.4, .65]], glow: [0, 2, .4] },
  wk_well: { x: -10, z: 24.5, ry: 2.4, r: 2.8, mesh: 'wk_well', pack: 'settle', hours: 8, h: 4.5, solid: [[0, 0, 1.4], [-2, .36, .55], [2, .36, .55]] },
  wk_invent: { x: 29, z: 1, ry: -1.6, r: 2.4, mesh: 'wk_invent', pack: 'settle', hours: 8, h: 4.3, solid: [[0, 0, 1.2], [-1.3, .3, .45]], glow: [0, 4, 0] },
  wk_nest: { x: -43, z: 3.4, ry: 1, r: 3.2, mesh: 'wk_nest', pack: 'settle', hours: 8, h: 3.4, solid: [[0, 0, 2.6]], glow: [0, 3, 0] },
};
export const HOMES = 12, BOARD = { x: 5.2, z: -17.2, ry: -1.9 }, COURT = { x: 0, z: 11.6 }, CAVE = { x: 60, z: 93, ry: Math.PI };
// ---------------------------------------------------------------- offers on the board
export interface Job { id: string; /** 0 easy, 1 good, 2 bold */ tier: 0 | 1 | 2; cast?: Family; pick?: string; n: number; q?: Quarter; /** craft of the townsperson who helps */ f: Family }
export const JOBS: Job[] = [
  { id: 'lamps', tier: 0, cast: 'fire', n: 3, f: 'fire' }, { id: 'letters', tier: 0, pick: 'parcel', n: 3, f: 'air' }, { id: 'sprouts', tier: 0, cast: 'water', n: 3, f: 'water' }, { id: 'pages', tier: 0, pick: 'page', n: 3, f: 'air' }, { id: 'honey', tier: 0, cast: 'air', n: 3, f: 'air', q: 'nature' },
  { id: 'walls', tier: 1, cast: 'earth', n: 4, f: 'earth' }, { id: 'herbs', tier: 1, pick: 'petal', n: 5, f: 'water' }, { id: 'kilns', tier: 1, cast: 'fire', n: 4, f: 'fire' }, { id: 'cogs', tier: 1, pick: 'ev_gear', n: 4, f: 'fire', q: 'craft' }, { id: 'caravan', tier: 1, pick: 'parcel', n: 5, f: 'air', q: 'trade' },
  { id: 'relics', tier: 2, pick: 'ev_cup', n: 5, f: 'earth' }, { id: 'winds', tier: 2, cast: 'air', n: 5, f: 'air' }, { id: 'springs', tier: 2, cast: 'water', n: 5, f: 'water' }, { id: 'keys', tier: 2, pick: 'ev_key', n: 5, f: 'fire' }];
export const CHANCE = [90, 60, 30], BASE_PAY = [6, 10, 14], PRIZE = [10, 26, 60], RISE = [1, 2, 3], CHANCE_MAX = 95, HELP = { gear: 5, horse: 5, pro: 10, craft: 3 };
// ---------------------------------------------------------------- strangers
export type Dye = [number, number, number];
export interface Stranger { id: string; f: Family; woman: boolean; dye: Dye; /** wants to live here in the end */ stay?: boolean }
export interface Guest extends Stranger { cast?: Family; pick?: string; n: number; gift: 'nectar' | 'lure' | 'shards' | 'part' }
const S = (id: string, woman: boolean, f: Family, dye: Dye, stay = false): Stranger => ({ id, woman, f, dye, stay });
export const GUESTS: Guest[] = [
  { ...S('potter', true, 'earth', [1.5, .8, .55], true), pick: 'ev_cup', n: 3, gift: 'shards' }, { ...S('stars', false, 'fire', [.45, .5, 1.5]), cast: 'fire', n: 3, gift: 'part' }, { ...S('cook', true, 'fire', [1.6, 1.25, .5], true), pick: 'petal', n: 4, gift: 'nectar' }, { ...S('apprentice', false, 'air', [.6, 1.35, 1.1]), pick: 'page', n: 4, gift: 'shards' },
  { ...S('birds', true, 'air', [.75, 1.3, 1.6], true), cast: 'air', n: 3, gift: 'nectar' }, { ...S('sailor', false, 'air', [1.35, .62, .5]), pick: 'ev_key', n: 2, gift: 'lure' }, { ...S('gardens', true, 'water', [.6, 1.4, .6], true), cast: 'water', n: 3, gift: 'nectar' }, { ...S('inventor', false, 'fire', [1.3, .95, .45]), pick: 'ev_gear', n: 3, gift: 'part' },
  { ...S('historian', true, 'earth', [1.15, .7, 1.35]), cast: 'earth', n: 3, gift: 'part' }, { ...S('envoy', false, 'air', [.55, .85, 1.7]), pick: 'parcel', n: 3, gift: 'shards' }];
export interface Traveller extends Stranger { /** where they wait */ at: [number, number] }
export const TRAVELLERS: Traveller[] = [{ ...S('healer', true, 'water', [.65, 1.3, 1.35], true), at: [-57, -112] }, { ...S('clocks', false, 'fire', [1.4, .9, .5], true), at: [96, 24] }, { ...S('weaver', true, 'air', [1.45, .7, 1.2]), at: [-108, -34] }, { ...S('mason', false, 'earth', [.85, .85, 1.2], true), at: [-48, -78] }, { ...S('farmer', true, 'water', [1.2, 1.3, .55]), at: [-104, 26] }];
export const RESCUES: Stranger[] = [S('miner', false, 'earth', [1.1, .85, .55], true), S('geologist', true, 'earth', [.7, 1.2, .8], true), S('carpenter', false, 'fire', [1.45, .75, .5], true), S('climber', true, 'air', [1.6, .6, .6], true)];
export const ROCKS: Family[] = ['earth', 'water', 'air', 'fire', 'earth'], RESCUE_TIME = 100;
// ---------------------------------------------------------------- disputes
export type Side = 'a' | 'b'; export type Verdict = Side | 'c';
export interface Case { id: string; a: Stranger; b: Stranger; /** who is closer to what happened */ truth: Side | 'both'; /** the finding that breaks a claim */ crack: { who: Side; ev: number }; ev: { at: [number, number]; mesh: string }[]; work: string; /** townspeople who saw something */ saw: [string, string] }
const lit = (woman: boolean, dye: Dye): Stranger => S('', woman, 'earth', dye);
export const CASES: Case[] = [
  { id: 'horse', a: lit(false, [1.4, .7, .5]), b: lit(true, [.55, .9, 1.5]), truth: 'b', crack: { who: 'a', ev: 1 }, ev: [{ at: [-44, -4], mesh: 'tr_hoof' }, { at: [-20, -48], mesh: 'ev_rope' }, { at: [24, -40], mesh: 'page' }], work: 'wk_paddock', saw: ['cartographer', 'scholar'] },
  { id: 'map', a: lit(true, [1.3, 1.1, .5]), b: lit(false, [.6, 1.3, .9]), truth: 'both', crack: { who: 'b', ev: 2 }, ev: [{ at: [-24, 52], mesh: 'page' }, { at: [62, 34], mesh: 'page' }, { at: [-72, 6], mesh: 'ev_key' }], work: 'wk_maps', saw: ['cartographer', 'storyteller'] },
  { id: 'well', a: lit(false, [.6, .8, 1.5]), b: lit(true, [1.5, .75, .7]), truth: 'both', crack: { who: 'a', ev: 0 }, ev: [{ at: [-52, 14], mesh: 'ev_cup' }, { at: [-36, -58], mesh: 'tr_ring' }, { at: [18, 42], mesh: 'page' }], work: 'wk_well', saw: ['scholar', 'storyteller'] },
  { id: 'invent', a: lit(true, [1.2, .7, 1.5]), b: lit(false, [1.4, 1.2, .5]), truth: 'a', crack: { who: 'b', ev: 0 }, ev: [{ at: [66, -4], mesh: 'ev_gear' }, { at: [34, 40], mesh: 'page' }, { at: [-14, -54], mesh: 'ev_key' }], work: 'wk_invent', saw: ['cartographer', 'scholar'] },
  { id: 'dragon', a: lit(false, [.55, 1.25, 1.3]), b: lit(true, [1.5, .65, .5]), truth: 'b', crack: { who: 'a', ev: 2 }, ev: [{ at: [-76, -34], mesh: 'ev_scale' }, { at: [-52, 50], mesh: 'tr_paw' }, { at: [70, -22], mesh: 'ev_rope' }], work: 'wk_nest', saw: ['storyteller', 'scholar'] }];
// ---------------------------------------------------------------- wanted creatures
export interface Wanted { id: string; kind: 'stag' | 'rabbit' | 'wolf' | 'horse'; scale: number; /** shadow, coat and highlight colours */ coat: number[][]; track: string; /** the spell it loves */ love: Family; glow: Dye; gift: string; from: [number, number]; to: [number, number] }
export const WANTED: Wanted[] = [
  { id: 'moonhare', kind: 'rabbit', scale: 2.6, coat: [[.20,.22,.40],[.66,.72,.95],[1,1,1]], track: 'tr_small', love: 'water', glow: [.7, .9, 1.8], gift: 'head_moon', from: [-60, 48], to: [-104, 44] }, { id: 'silverstag', kind: 'stag', scale: 1.4, coat: [[.20,.23,.32],[.58,.65,.77],[1,1,1]], track: 'tr_hoof', love: 'air', glow: [1, 1.3, 1.6], gift: 'head_antlers', from: [-68, -44], to: [-112, -74] },
  { id: 'frostwolf', kind: 'wolf', scale: 1.5, coat: [[.09,.20,.46],[.34,.56,.84],[.9,.97,1]], track: 'tr_paw', love: 'fire', glow: [.4, 1.2, 2], gift: 'sh_frost', from: [30, -66], to: [76, -92] }, { id: 'embermare', kind: 'horse', scale: 1.22, coat: [[.13,.045,.05],[.42,.085,.06],[1,.60,.16]], track: 'tr_ring', love: 'earth', glow: [2.2, .8, .2], gift: 'sword_ember', from: [92, -18], to: [138, -34] },
  { id: 'bloomstag', kind: 'stag', scale: 1.3, coat: [[.27,.19,.15],[.55,.72,.42],[1,.78,.88]], track: 'tr_hoof', love: 'water', glow: [.6, 1.8, .7], gift: 'staff_bloom', from: [-92, 26], to: [-136, 46] }, { id: 'stormhorse', kind: 'horse', scale: 1.34, coat: [[.05,.05,.15],[.19,.19,.42],[.72,.82,1]], track: 'tr_ring', love: 'air', glow: [.9, .8, 2.4], gift: 'crown_storm', from: [96, 10], to: [148, 2] }];
export const TRACKS = 4;
// ---------------------------------------------------------------- the mine
/** Its great hall lies far from the island, like the founder's room. The door is at +z. */
export const MINE = { x: 1200, y: 400, z: -1200 }, ORES = ['stone', 'iron', 'star', 'copper', 'amber', 'moon'] as const, /** the store has room for all that anyone could dig */ ORE_MAX = 99999, SHIFT = 6;
/** Finished goods from the bench beside the foreman's table: what goes in, and what a trader gives for one. */
export const WARES = [{ id: 'block', icon: 'earth', from: [4], pay: 3 }, { id: 'ingot', icon: 'act', from: [0, 3, 0, 2], pay: 9 }, { id: 'jewel', icon: 'gem', from: [0, 0, 2, 0, 1, 1], pay: 22 }] as const;
export type Ware = (typeof WARES)[number]['id'];
/** What raw finds bring at the market, in shards for ten. */
export const ORE_PAY = [4, 8, 20, 12, 26, 36];
/** Veins in the hall: x, z and layer. */
export const VEINS: [number, number, number][] = [[-6.2, -.6, 0], [6.3, -1.8, 0], [-6.6, -7, 0], [6.6, -7.4, 0], [-6.8, -12.8, 1], [6.8, -13.6, 1], [6.4, -9.9, 1], [-6.2, -20, 2], [6.2, -21, 2], [-4.6, -24.4, 2],
  // the deep halls: copper, amber and moonstone, seven metres further down each time
  [-11.6, -46.5, 3], [11.8, -45, 3], [-12.4, -52.4, 3], [12.3, -51.6, 3], [-11.8, -66.2, 4], [12.4, -64.6, 4], [-12.6, -71.4, 4], [12.2, -72.6, 4], [-11.6, -84, 5], [11.8, -83.4, 5], [-9.4, -88.6, 5], [9.6, -88.4, 5]];
/** Props that hold the next layer shut, and what it takes to open it. */
export const GATES: { z: number; cost: number[] }[] = [{ z: -9.3, cost: [8, 0, 0] }, { z: -16.8, cost: [6, 8, 0] }, { z: -30.5, cost: [10, 8, 4] }, { z: -57.5, cost: [12, 6, 0, 10] }, { z: -77.5, cost: [10, 0, 6, 6, 10] }];
/** The deep hall begins at the back of the old one and goes down in three terraces. Floor height by distance from its mouth. */
export const DEEP = { z: -31, w: 14.6, l: 62, down: [[0, 0], [3, 0], [13, -7], [25, -7], [33, -13], [44, -13], [52, -19], [70, -19]] as [number, number][] };
export const deepAt = (z: number) => { const d = DEEP.z - z, L = DEEP.down; if (d <= 0) return 0; for (let i = 1; i < L.length; i++) if (d <= L[i][0]) { const [a, b] = L[i - 1], [c, e] = L[i]; return b + (e - b) * (d - a) / (c - a); } return L[L.length - 1][1]; };
/** What the miners are working towards. One stage at a time, each paid from the store; the founder decides which and when. */
export interface Goal { id: string; icon: string; layer: number; stages: number[][]; at: [number, number]; shards: number }
export const GOALS: Goal[] = [{ id: 'tools', icon: 'act', layer: 3, stages: [[0, 6, 0, 10]], at: [6.4, -47.5], shards: 10 }, { id: 'rails', icon: 'air', layer: 3, stages: [[10, 12, 0, 8]], at: [2.4, -36], shards: 10 }, { id: 'fossil', icon: 'dragon', layer: 4, stages: [[4, 0, 0, 4], [4, 0, 0, 0, 4], [0, 0, 2, 0, 6], [0, 0, 4, 0, 8]], at: [6.2, -69], shards: 60 }, { id: 'lamps', icon: 'fire', layer: 4, stages: [[0, 0, 0, 6, 12]], at: [-3.6, -66.5], shards: 15 }, { id: 'well', icon: 'water', layer: 5, stages: [[6, 0, 0, 0, 4, 10]], at: [-4.8, -84.5], shards: 15 }, { id: 'heart', icon: 'gem', layer: 5, stages: [[0, 0, 8, 6, 6, 8], [0, 0, 10, 10, 12, 16]], at: [0, -88.6], shards: 120 }];
/** Miners by trade, who come with the mine and grow in number as it gets deeper. */
export const PROS = 4, PROS_MAX = 9;
export type Up = 'town' | 'home' | 'ship' | 'sword';
export const UPS: Record<Up, [number, number, number][]> = { town: [[8, 0, 0], [14, 4, 0], [20, 8, 2]], home: [[6, 2, 0], [8, 6, 1], [10, 8, 4]], ship: [[4, 6, 0], [6, 10, 2], [8, 14, 5]], sword: [[2, 4, 1], [4, 8, 3], [6, 12, 6]] };
