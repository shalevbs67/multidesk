import type { Family } from './spells';
import type { P2 } from '../world/layout';
import { VERDIAN_POWERS } from './verdania';
/** The dragons that carry the founder. */
export type Wyrm = 'aetherion' | 'aquaris' | 'verdian'; export const WYRMS: Wyrm[] = ['aetherion', 'aquaris', 'verdian'];
/** Dictionary keys of their names. */
export const WYRM_NAME: Record<Wyrm, string> = { aetherion: 'creature.name', aquaris: 'aqua.name', verdian: 'verdian.name' };
/** Everything that can be found, earned, worn, built or raced. Pure data: names live in the dictionary under the same ids. */
export type SlotId = 'robe' | 'cape' | 'head' | 'shoulders' | 'hand' | 'scales' | 'armor' | 'crown' | 'charm';
export type Who = 'hero' | 'dragon' | 'home';
export interface Item { id: string; who: Who; slot: SlotId | 'decor'; /** price in light shards; 0 means it is only won */ price: number; shop?: string; /** cloth or scale colours: multiplies the painted ones */ dye?: [number, number, number]; /** cape: outside, inside, trim, glow */ cape?: [number[], number[], number[], number]; mesh?: string; bolt?: Family; kind?: 'staff' | 'sword' }
export const HERO_SLOTS: SlotId[] = ['robe', 'cape', 'head', 'shoulders', 'hand'], DRAGON_SLOTS: SlotId[] = ['scales', 'armor', 'crown', 'charm'];
export const ITEMS: Item[] = [
  { id: 'robe_founder', who: 'hero', slot: 'robe', price: 0 }, { id: 'robe_ember', who: 'hero', slot: 'robe', price: 40, shop: 'tailor', dye: [1.9, 0.62, 0.55] }, { id: 'robe_tide', who: 'hero', slot: 'robe', price: 40, shop: 'tailor', dye: [0.55, 1.35, 1.75] }, { id: 'robe_dawn', who: 'hero', slot: 'robe', price: 0, dye: [2.3, 2.1, 1.7] }, { id: 'robe_night', who: 'hero', slot: 'robe', price: 0, dye: [1.15, 0.85, 2.3] }, { id: 'robe_guild', who: 'hero', slot: 'robe', price: 50, shop: 'q_craft', dye: [1.75, 1.05, 0.5] }, { id: 'robe_leaf', who: 'hero', slot: 'robe', price: 50, shop: 'q_nature', dye: [0.6, 1.55, 0.7] },
  { id: 'cape_founder', who: 'hero', slot: 'cape', price: 0, cape: [[.225, .185, .225], [.27, .15, .27], [.80, .57, .24], 0] }, { id: 'cape_royal', who: 'hero', slot: 'cape', price: 35, shop: 'tailor', cape: [[.10, .17, .42], [.45, .10, .16], [.92, .72, .30], 0] }, { id: 'cape_caravan', who: 'hero', slot: 'cape', price: 50, shop: 'q_trade', cape: [[.40, .20, .05], [.08, .28, .34], [1, .80, .40], 0] }, { id: 'cape_phoenix', who: 'hero', slot: 'cape', price: 0, cape: [[.42, .08, .07], [.62, .24, .06], [1, .62, .18], .2] }, { id: 'cape_aurora', who: 'hero', slot: 'cape', price: 0, cape: [[.07, .24, .30], [.26, .12, .44], [.45, .95, 1], .24] },
  { id: 'head_plume', who: 'hero', slot: 'head', price: 20, shop: 'tailor', mesh: 'head_plume' }, { id: 'head_circlet', who: 'hero', slot: 'head', price: 0, mesh: 'head_circlet' }, { id: 'head_goggles', who: 'hero', slot: 'head', price: 0, mesh: 'head_goggles' }, { id: 'head_moon', who: 'hero', slot: 'head', price: 0, mesh: 'head_moon' }, { id: 'head_antlers', who: 'hero', slot: 'head', price: 0, mesh: 'head_antlers' },
  { id: 'sh_leaf', who: 'hero', slot: 'shoulders', price: 45, shop: 'smith', mesh: 'sh_leaf' }, { id: 'sh_drake', who: 'hero', slot: 'shoulders', price: 0, mesh: 'sh_drake' }, { id: 'sh_frost', who: 'hero', slot: 'shoulders', price: 0, mesh: 'sh_frost' },
  { id: 'staff_oak', who: 'hero', slot: 'hand', price: 15, shop: 'smith', mesh: 'staff_oak', kind: 'staff', bolt: 'light' }, { id: 'staff_ember', who: 'hero', slot: 'hand', price: 55, shop: 'smith', mesh: 'staff_ember', kind: 'staff', bolt: 'fire' }, { id: 'staff_tide', who: 'hero', slot: 'hand', price: 55, shop: 'smith', mesh: 'staff_tide', kind: 'staff', bolt: 'water' }, { id: 'staff_star', who: 'hero', slot: 'hand', price: 0, mesh: 'staff_star', kind: 'staff', bolt: 'electricity' }, { id: 'staff_bloom', who: 'hero', slot: 'hand', price: 0, mesh: 'staff_bloom', kind: 'staff', bolt: 'nature' },
  { id: 'sword_dawn', who: 'hero', slot: 'hand', price: 30, shop: 'smith', mesh: 'sword_dawn', kind: 'sword', bolt: 'light' }, { id: 'sword_tide', who: 'hero', slot: 'hand', price: 0, mesh: 'sword_tide', kind: 'sword', bolt: 'water' }, { id: 'sword_glass', who: 'hero', slot: 'hand', price: 0, mesh: 'sword_glass', kind: 'sword', bolt: 'fire' }, { id: 'sword_storm', who: 'hero', slot: 'hand', price: 0, mesh: 'sword_storm', kind: 'sword', bolt: 'electricity' }, { id: 'sword_ember', who: 'hero', slot: 'hand', price: 0, mesh: 'sword_ember', kind: 'sword', bolt: 'fire' },
  { id: 'scales_pearl', who: 'dragon', slot: 'scales', price: 0 }, { id: 'scales_sun', who: 'dragon', slot: 'scales', price: 45, shop: 'tamer', dye: [1.25, 0.92, 0.42] }, { id: 'scales_rose', who: 'dragon', slot: 'scales', price: 45, shop: 'tamer', dye: [1.18, 0.62, 0.78] }, { id: 'scales_night', who: 'dragon', slot: 'scales', price: 0, dye: [0.34, 0.40, 0.85] },
  { id: 'armor_gold', who: 'dragon', slot: 'armor', price: 60, shop: 'smith', mesh: 'armor_gold' }, { id: 'armor_crystal', who: 'dragon', slot: 'armor', price: 0, mesh: 'armor_crystal' }, { id: 'crown_gold', who: 'dragon', slot: 'crown', price: 40, shop: 'tamer', mesh: 'crown_gold' }, { id: 'crown_star', who: 'dragon', slot: 'crown', price: 0, mesh: 'crown_star' }, { id: 'crown_storm', who: 'dragon', slot: 'crown', price: 0, mesh: 'crown_storm' }, { id: 'charm_ribbon', who: 'dragon', slot: 'charm', price: 20, shop: 'tamer', mesh: 'charm_ribbon' }, { id: 'charm_star', who: 'dragon', slot: 'charm', price: 0, mesh: 'charm_star' },
  { id: 'dc_rug', who: 'home', slot: 'decor', price: 15, shop: 'merchant', mesh: 'dc_rug' }, { id: 'dc_globe', who: 'home', slot: 'decor', price: 30, shop: 'merchant', mesh: 'dc_globe' }, { id: 'dc_lamp', who: 'home', slot: 'decor', price: 20, shop: 'merchant', mesh: 'dc_lamp' }, { id: 'dc_plants', who: 'home', slot: 'decor', price: 0, mesh: 'dc_plants' }, { id: 'dc_scope', who: 'home', slot: 'decor', price: 0, mesh: 'dc_scope' }, { id: 'dc_statue', who: 'home', slot: 'decor', price: 0, mesh: 'dc_statue' }, { id: 'dc_trophy', who: 'home', slot: 'decor', price: 0, mesh: 'dc_trophy' }, { id: 'dc_aquarium', who: 'home', slot: 'decor', price: 45, shop: 'merchant', mesh: 'dc_aquarium' }, { id: 'dc_throne', who: 'home', slot: 'decor', price: 60, shop: 'merchant', mesh: 'dc_throne' }, { id: 'dc_crystal', who: 'home', slot: 'decor', price: 0, mesh: 'dc_crystal' }, { id: 'dc_bower', who: 'home', slot: 'decor', price: 0, mesh: 'dc_bower' },
];
export const item = (id: string) => ITEMS.find(i => i.id === id);
export const DEFAULT_ON: Partial<Record<SlotId, string>> = { robe: 'robe_founder', cape: 'cape_founder', scales: 'scales_pearl' };
export const SHOPS = ['tailor', 'smith', 'merchant', 'tamer'];
export type P3 = [number, number, number];
/** Hidden light crystals: x, z and height above the walkable surface, or an absolute height when `abs` is set. */
export interface Crystal { id: string; x: number; z: number; y?: number; up?: number }
export const CRYSTALS: Crystal[] = [
  { id: 'e1', x: -18.6, z: 31.4, y: 14.9 }, { id: 'e2', x: 0, z: 78, up: 1.2 }, { id: 'e3', x: 38, z: 97, y: 11 }, { id: 'e4', x: 51.9, z: 15, y: 7.9 }, { id: 'e5', x: -78, z: -58.5, up: 1.3 }, { id: 'e6', x: -20, z: -150, y: 7.4 }, { id: 'e7', x: 128, z: 44, up: 1.3 }, { id: 'e8', x: 97, z: 46, up: 1.2 },
  { id: 'e9', x: -40, z: 128, up: 1.3 }, { id: 'e10', x: 60, z: 176, up: 1.3 }, { id: 'e11', x: -150, z: 120, up: 1.3 }, { id: 'e12', x: 160, z: 170, up: 1.3 }, { id: 'e13', x: 215, z: 235, y: 95.4 }, { id: 'e14', x: -240, z: 300, y: 124 }, { id: 'e15', x: -350, z: 60, y: 62 }, { id: 'e16', x: 390, z: -30, y: 74.6 },
  { id: 'e17', x: 60, z: -380, y: 63.5 }, { id: 'e18', x: -260, z: -330, y: 44.6 }, { id: 'e19', x: 150, z: 330, y: 130 }, { id: 'e20', x: 6, z: 398, y: 156 }, { id: 'e21', x: -6, z: -250, y: 7 }, { id: 'e22', x: 200, z: -40, up: 1.3 }, { id: 'e23', x: -210, z: -30, up: 1.3 }, { id: 'e24', x: -150, z: -95, y: 84.5 },
  { id: 'a1', x: 2800, z: -80, y: 54 }, { id: 'a2', x: 3100, z: 90, y: 133 }, { id: 'a3', x: 2900, z: 170, y: 113.5 }, { id: 'a4', x: 3220, z: 80, y: 64.6 }, { id: 'a5', x: 2840, z: -30, y: 143 }, { id: 'a6', x: 3060, z: -140, y: 44 }, { id: 'a7', x: 3000, z: 38, y: 82 }, { id: 'a8', x: 2958, z: -178, y: 126 }];
/** Reward at each total. */
export const CRYSTAL_GIFTS: [number, string][] = [[4, 'head_goggles'], [8, 'dc_scope'], [14, 'cape_aurora'], [20, 'crown_star'], [26, 'scales_night'], [32, 'staff_star']];
export interface Race { id: string; realm: 'elyndor' | 'aetheria'; rings: P3[]; /** seconds for bronze, silver, gold and the maker's own time */ medals: [number, number, number, number]; gift: string }
export const FIRST_FLIGHT: P3[] = [[96, 34, 30], [62, 23, 17], [44, 27, 50], [38, 46, 82], [20, 63, 98], [0, 52, 72], [0, 36, 30], [-6, 31, -20], [-14, 24, -64], [-20, 15, -118], [-48, 24, -158], [-92, 44, -156], [-124, 66, -126], [-124, 84, -90]];
export const RACES: Race[] = [
  { id: 'river', realm: 'elyndor', medals: [48, 38, 31, 27.5], gift: 'charm_star', rings: [[60, 20, 14], [48, 18, -14], [32, 17, -46], [4, 16, -78], [-16, 15, -110], [-20, 14, -150], [-14, 16, -204], [-4, 24, -250], [-40, 34, -236], [-60, 30, -196], [-44, 20, -160], [-16, 18, -120], [14, 24, -72], [44, 28, -30], [70, 32, 10]] },
  { id: 'falls', realm: 'elyndor', medals: [60, 48, 39, 34], gift: 'dc_trophy', rings: [[30, 30, 60], [38, 48, 86], [40, 64, 124], [60, 74, 176], [104, 84, 196], [126, 84, 150], [112, 52, 98], [70, 30, 70], [34, 26, 44], [-10, 46, 68], [-44, 64, 112], [-92, 80, 150], [-104, 60, 104], [-70, 34, 62], [-30, 30, 16]] },
  { id: 'isles', realm: 'elyndor', medals: [104, 84, 70, 62], gift: 'cape_phoenix', rings: [[30, 40, 60], [110, 70, 120], [186, 92, 190], [215, 104, 250], [160, 128, 300], [148, 142, 352], [60, 130, 300], [-20, 112, 280], [-94, 118, 298], [-190, 132, 300], [-262, 122, 262], [-300, 92, 150], [-342, 74, 64], [-250, 66, -20], [-170, 92, -70], [-90, 60, -60], [0, 40, 0]] },
  { id: 'sky', realm: 'aetheria', medals: [66, 53, 43, 38], gift: 'armor_crystal', rings: [[3000, 84, 60], [2944, 88, 104], [2884, 92, 78], [2834, 76, 10], [2806, 70, -70], [2850, 96, -140], [2950, 136, -176], [3040, 110, -170], [3080, 64, -130], [3140, 78, -84], [3176, 98, -20], [3226, 84, 60], [3170, 104, 120], [3100, 142, 96], [3040, 118, 130], [3000, 96, 80]] }];
export const MEDALS = ['none', 'bronze', 'silver', 'gold', 'master'] as const, MEDAL_PAY = [0, 8, 14, 22, 30];
export const medalOf = (r: Race, sec: number) => (sec <= r.medals[3] ? 4 : sec <= r.medals[2] ? 3 : sec <= r.medals[1] ? 2 : sec <= r.medals[0] ? 1 : 0);
/** Short requests from the townspeople. Spots are x,z on the ground; `y` spots hang in the air. */
export type Need = { on: 'talk'; who: string[] } | { on: 'pick'; mesh: string; at: P3[] | P2[]; air?: boolean } | { on: 'cast'; family: Family; at: P2[] } | { on: 'combo' | 'break' | 'calm' | 'medal' | 'birds' | 'crystal'; count: number };
export interface Side { id: string; from: string; needs: Need[]; pay: number; gift?: string; /** chapter step that must be behind the player */ after?: string }
export const SIDES: Side[] = [
  { id: 'bread', from: 'baker', needs: [{ on: 'talk', who: ['engineer', 'scholar', 'porter'] }], pay: 15, gift: 'dc_plants' },
  { id: 'pages', from: 'scholar', needs: [{ on: 'pick', mesh: 'page', at: [[6.8, 15.6, -9.4], [-14.6, 15.8, -15.6], [15.8, 15.8, 14.6]] }], pay: 18, after: 'garden' },
  { id: 'saplings', from: 'gardener', needs: [{ on: 'cast', family: 'water', at: [[-4, -40], [2, -46], [-12, -45]] }], pay: 15 },
  { id: 'petals', from: 'florist', needs: [{ on: 'pick', mesh: 'petal', at: [[-62, -118], [-58, -128], [-66, -136], [-46, -108]] }], pay: 18, gift: 'robe_dawn' },
  { id: 'mill', from: 'engineer', needs: [{ on: 'cast', family: 'air', at: [[-73.6, -60.6]] }, { on: 'cast', family: 'earth', at: [[-66, -52], [-58, -52]] }], pay: 22, after: 'chimes' },
  { id: 'study', from: 'student', needs: [{ on: 'combo', count: 2 }], pay: 25, gift: 'head_circlet', after: 'chimes' },
  { id: 'marks', from: 'researcher', needs: [{ on: 'cast', family: 'fire', at: [[78, -33]] }, { on: 'cast', family: 'water', at: [[87, -42]] }, { on: 'cast', family: 'air', at: [[78, -51]] }, { on: 'cast', family: 'earth', at: [[69, -42]] }], pay: 30, gift: 'robe_night', after: 'heart' },
  { id: 'crates', from: 'porter', needs: [{ on: 'pick', mesh: 'parcel', at: [[215, 96, 226], [-95, 107, 300], [-346, 63, 70]], air: true }], pay: 30, gift: 'sword_tide', after: 'temple' },
  { id: 'flock', from: 'cartographer', needs: [{ on: 'birds', count: 3 }], pay: 20, after: 'flight' }, { id: 'glints', from: 'cartographer', needs: [{ on: 'crystal', count: 5 }], pay: 25 },
  { id: 'geodes', from: 'smith', needs: [{ on: 'break', count: 5 }], pay: 20, gift: 'staff_oak' }, { id: 'racer', from: 'marshal', needs: [{ on: 'medal', count: 2 }], pay: 25, after: 'flight' },
  { id: 'calmer', from: 'tamer', needs: [{ on: 'calm', count: 2 }], pay: 35, gift: 'sh_drake', after: 'temple' }, { id: 'legend', from: 'storyteller', needs: [{ on: 'talk', who: ['manager', 'researcher', 'tamer'] }, { on: 'pick', mesh: 'page', at: [[-26, 118]] }], pay: 25, gift: 'dc_statue', after: 'heart' }];
export const needCount = (n: Need) => (n.on === 'talk' ? n.who.length : n.on === 'pick' || n.on === 'cast' ? n.at.length : n.count);
/** Buildings the founder may choose for three empty plots. */
export const PLOTS: { x: number; z: number; face: number }[] = [{ x: -50, z: 12, face: 2.0 }, { x: -29, z: -27, face: 0.75 }, { x: -54, z: -18.5, face: 0.25 }];
export const BUILDS = ['observatory', 'glasshouse', 'forge', 'belltower', 'aviary'] as const; export type Build = typeof BUILDS[number]; export const BUILD_COST = 40;
/** Pairs of spells that meet in one place within a few seconds. */
export const PAIRS: { id: string; a: Family; b: Family }[] = [{ id: 'storm', a: 'water', b: 'air' }, { id: 'lava', a: 'earth', b: 'fire' }, { id: 'firewhirl', a: 'air', b: 'fire' }, { id: 'steam', a: 'fire', b: 'water' }, { id: 'thicket', a: 'earth', b: 'water' }, { id: 'floating', a: 'air', b: 'earth' }];
export const pairOf = (x: string, y: string) => PAIRS.find(p => (p.a === x && p.b === y) || (p.a === y && p.b === x));
/** Crystal geodes: any weapon, fire or earth opens them. They grow back. */
export const GEODES: P2[] = [[22, 20], [-23, 16], [64, 4], [92, 14], [-66, 8], [-44, -42], [30, -56], [-86, -40], [66, -34], [-24, 60], [108, 48], [-60, -104]];
/** Rising air: x, z, radius, from, to. */
export const DRAFTS: [number, number, number, number, number][] = [[-22, 96, 5, 10, 60], [84, 62, 5, 10, 46], [-104, -60, 5, 6, 40], [2958, 28, 6, 50, 92], [3052, 24, 6, 50, 118], [3048, -36, 6, 50, 104], [2980, -66, 6, 50, 138]];
/** Powers of a ridden dragon, one per spell slot. */
export interface Power { id: string; key: 1 | 2 | 3 | 4; cost: number; cooldown: number; color: string; icon: string }
export const POWERS: Record<Wyrm, Power[]> = {
  aetherion: [{ id: 'light_breath', key: 1, cost: 12, cooldown: 0.7, color: '#ffe08a', icon: 'breath' }, { id: 'sky_dash', key: 2, cost: 16, cooldown: 1.6, color: '#9fe8ff', icon: 'dash' }, { id: 'wing_guard', key: 3, cost: 18, cooldown: 4, color: '#c4b6ff', icon: 'guard' }, { id: 'star_storm', key: 4, cost: 45, cooldown: 9, color: '#8fb8ff', icon: 'storm' }],
  aquaris: [{ id: 'tide_breath', key: 1, cost: 10, cooldown: 0.5, color: '#58e0e6', icon: 'breath' }, { id: 'wave_dash', key: 2, cost: 14, cooldown: 1.4, color: '#7fc8ff', icon: 'dash' }, { id: 'pearl_guard', key: 3, cost: 20, cooldown: 4, color: '#ffc2d2', icon: 'guard' }, { id: 'moon_tide', key: 4, cost: 42, cooldown: 9, color: '#a6fff0', icon: 'storm' }], verdian: VERDIAN_POWERS };
/** Daily request, the same for everyone on the same date. */
export const DAILY: { id: string; on: 'break' | 'birds' | 'combo' | 'calm' | 'race' | 'care'; count: number }[] = [{ id: 'break', on: 'break', count: 4 }, { id: 'birds', on: 'birds', count: 2 }, { id: 'combo', on: 'combo', count: 3 }, { id: 'race', on: 'race', count: 1 }, { id: 'care', on: 'care', count: 2 }, { id: 'calm', on: 'calm', count: 1 }];
export const DAILY_PAY = 15, SHARD = { crystal: 5, geode: 3, calm: 15 };
/** Care needed for each growth stage of the young water dragon, in acts (feeding, playing, resting, flying together). */
export const GROWTH = [3, 7] as const, GROWN = [0.62, 0.95, 1.36] as const;
export const NEST = { x: -56, z: -142 }, MEADOW = { x: -140, z: -50, r: 21 };
