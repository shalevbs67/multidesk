import type { Give, Spot } from './crews';
import type { Dye } from './settle';
import type { Family } from './spells';
import type { Job } from './crews';
/** Land the founder prepares: its shapes, what each quarter is for, and what may be built there. Pure data; names live in the dictionary under the same ids. */
export type Zone = 'homes' | 'trade' | 'work' | 'food' | 'park'; export const ZONES: Zone[] = ['homes', 'trade', 'work', 'food', 'park'];
export type Kind = 'row' | 'wide' | 'hill';
/** hu along the street, hv across it; every plot is u, v and the way its door looks, in the land's own directions. */
export interface Shape { hu: number; hv: number; steps: number; /** street on each step */ lane: number[]; plots: Spot[]; /** plots that make one long row: a big house takes all of it */ rows: number[][]; hours: number }
const W = 12.4, three = (v: number, r = 0): Spot[] => [-W, 0, W].map(u => [u, v, r]);
export const SHAPES: Record<Kind, Shape> = {
  row: { hu: 19.5, hv: 8.6, steps: 1, lane: [6.4], plots: three(-2), rows: [[0, 1, 2]], hours: 8 },
  wide: { hu: 19.5, hv: 15.4, steps: 1, lane: [0], plots: [...three(-8.6), ...three(8.6, Math.PI)], rows: [[0, 1, 2], [3, 4, 5]], hours: 14 },
  hill: { hu: 19.5, hv: 24, steps: 3, lane: [-10.1, 5.9, 21.9], plots: [...three(-17.4), ...three(-1.4), ...three(14.6)], rows: [[0, 1, 2], [3, 4, 5], [6, 7, 8]], hours: 20 },
};
export const AREAS_MAX = 8, WILD_MAX = 2, WILD_R = 26, FLATS = 30;
export type Solid = [number, number, number, number] | [number, number, number];
export interface Design { id: string; zone: Zone; pack: 'land' | 'town' | 'more'; mesh: string; r: number; h: number; /** takes a whole row */ row?: boolean; hours: number; wood: number; stone: number; solid: Solid[]; glow?: [number, number, number][]; /** families that may live in it */ flats?: number; give?: Give; jobs: Job[]; /** distance of the door from the middle */ door?: number; /** where the founder may ask for something */ gift?: [number, number] }
const D = (id: string, zone: Zone, mesh: string, r: number, h: number, cost: [number, number, number], solid: Solid[], o: Partial<Design> = {}): Design => ({ id, zone, pack: 'land', mesh, r, h, hours: cost[0], wood: cost[1], stone: cost[2], solid, jobs: [], ...o });
export const DESIGNS: Design[] = [
  D('cot', 'homes', 'cottage', 5, 9, [5, 5, 3], [[0, 0, 2.5, 2.7]], { pack: 'town', flats: 1, glow: [[0, 2.4, 3]], door: 2.7 }),
  D('twin', 'homes', 'h_row2', 5.4, 13, [8, 8, 5], [[0, 0, 2.9, 3.3]], { pack: 'more', flats: 3, glow: [[0, 2.6, 3.6]], door: 3.3 }),
  D('thirty', 'homes', 'l_thirty', 18, 15, [30, 34, 24], [[0, -1.6, 12.6, 3.2], [-13.4, 0, 3.4, 4.8], [13.4, 0, 3.4, 4.8]], { row: true, flats: FLATS, glow: [[0, 2.6, 2.6], [-13.4, 2.6, 5.6], [13.4, 2.6, 5.6]], door: 1.6 }),
  D('shop', 'trade', 'l_shop', 5, 8, [6, 6, 3], [[0, -.8, 2.6, 2.2], [0, 2, 1.9, .4]], { glow: [[0, 2.6, 2.2]], give: { shards: 4 }, gift: [0, 3], jobs: [{ p: [0, 1.35, 0], act: 'talk', woman: true }] }),
  D('tea', 'trade', 'l_tea', 5, 8, [7, 6, 3], [[0, -1.3, 2.7, 2], [-2.6, 2.6, .7], [2.6, 2.6, .7]], { glow: [[0, 2.5, 1.6]], give: { shards: 3, nectar: 1 }, gift: [0, 2.6], jobs: [{ p: [-1.2, 1.7, -.6], act: 'pour' }] }),
  D('hall', 'trade', 'l_hall', 5.4, 7, [9, 9, 4], [...[-3.6, 0, 3.6].flatMap(x => [[x, -2.6, .22], [x, 2.6, .22]] as Solid[]), [-1.8, -1, 1.2, .5], [1.8, -1, 1.2, .5]], { glow: [[0, 2.8, 0]], give: { shards: 6 }, gift: [0, .6], jobs: [{ p: [-1.8, -.1, 3.14], act: 'talk' }, { p: [1.8, -.1, 3.14], act: 'stir', woman: true }] }),
  D('wheel', 'work', 'l_wheel', 5, 7, [7, 7, 3], [[-1.2, -1, 2.2, 1.9], [2.5, .2, .8], [1.6, 2.4, 1, .4]], { glow: [[-1.2, 2.4, 1.5]], give: { wood: 3 }, gift: [0, 2.4], jobs: [{ p: [1.6, 1.5, 0], act: 'hammer', tool: 'hammer' }] }),
  D('weave', 'work', 'l_weave', 5, 7, [7, 6, 3], [[0, -1.2, 2.5, 1.9], [-2.6, 2.2, .5, .5], [0, 2.2, .5, .5], [2.6, 2.2, .5, .5]], { glow: [[0, 2.4, 1.4]], give: { cloth: 4 }, gift: [1.3, 3.2], jobs: [{ p: [-1.3, 2.2, -1.57], act: 'stir', tool: 't_brush', woman: true }] }),
  D('barn', 'work', 'l_barn', 5.4, 9, [8, 8, 5], [[0, -.4, 3.2, 3], [3.9, 2, .6]], { glow: [[0, 2.8, 3.1]], give: { wood: 2, food: 2 }, gift: [-.4, 3.8], jobs: [{ p: [1.8, 3.4, .3], act: 'write', tool: 't_scroll' }] }),
  D('field', 'food', 'l_field', 5.4, 2, [4, 3, 0], [[0, -4.6, 4.6, .12]], { give: { food: 5 }, gift: [2.6, 4.6], jobs: [{ p: [0, 3.9, 3.14], act: 'pour', tool: 't_can', woman: true }] }),
  D('glass', 'food', 'l_glass', 4.8, 5, [7, 5, 3], [[0, -.4, 2.6, 3]], { glow: [[0, 1.8, 0]], give: { food: 4, nectar: 1 }, gift: [0, 3.6], jobs: [{ p: [0, 3.4, 3.14], act: 'pour', tool: 't_can' }] }),
  D('orchard', 'food', 'l_orchard', 5.2, 5, [4, 3, 0], [-3, 0, 3].flatMap(x => [[x, -2.6, .3], [x, 1.6, .3]] as Solid[]), { give: { food: 4 }, gift: [0, .2], jobs: [{ p: [1.5, 2.4, 2.6], act: 'sweep', tool: 't_broom' }] }),
  D('pond', 'park', 'l_pond', 5, 4, [5, 3, 4], [[0, 0, 2.3], [-3.6, 1.6, .5, .9], [3.6, 1.6, .5, .9]], { glow: [[0, 1.2, 0]], gift: [0, 3.4], jobs: [] }),
  D('play', 'park', 'l_play', 5, 5, [5, 6, 0], [[-2.6, -1.6, 1.1], [2.2, -1.8, .3], [3.8, -1.8, .3]], { jobs: [] }),
  D('pavilion', 'park', 'l_pavilion', 4.8, 7, [7, 7, 4], [0, 1, 2, 3, 4, 5].map(i => [Math.sin(i * Math.PI / 3 + .52) * 3, Math.cos(i * Math.PI / 3 + .52) * 3, .2] as Solid), { glow: [[0, 2.8, 0]], gift: [0, -.9], jobs: [{ p: [0, .6, 0], act: 'talk', woman: true }] }),
];
export const design = (id: string) => DESIGNS.find(d => d.id === id)!;
/** Names a street may carry. The words are in the dictionary. */
export const STREETS = 24;
/** Trades of the families who move into the big house: a useful part for everyone, from the first morning. */
export interface Tenant { id: string; woman: boolean; f: Family; dye: Dye; team: string }
export const TENANTS: Tenant[] = ([
  ['build', true, 'fire', [1.50, .67, .67]], ['forest', false, 'earth', [.52, 1.15, .70]], ['carters', true, 'earth', [.62, .36, .80]], ['store', false, 'earth', [1.50, 1.40, .67]], ['roads', false, 'earth', [.52, 1.04, 1.15]],
  ['fish', true, 'water', [.80, .36, .60]], ['herbs', true, 'water', [.88, 1.50, .67]], ['joiner', false, 'earth', [.55, .52, 1.15]], ['inn', true, 'fire', [.80, .51, .36]], ['paths', false, 'earth', [.67, 1.50, 1.19]],
  ['mine', true, 'earth', [1.10, .52, 1.15]], ['bees', false, 'air', [.71, .80, .36]], ['wear', true, 'air', [.67, 1.08, 1.50]], ['dock', false, 'water', [1.15, .52, .65]], ['fixer', true, 'fire', [.36, .80, .40]],
  ['lamps', false, 'fire', [.99, .67, 1.50]], ['yard', true, 'water', [1.15, .94, .52]], ['decor', false, 'water', [.36, .80, .78]], ['train', true, 'air', [1.50, .67, 1.29]], ['groom', false, 'air', [.80, 1.15, .52]],
  ['drake', true, 'fire', [.36, .43, .80]], ['berth', false, 'water', [1.50, .78, .67]], ['trader', true, 'earth', [.52, 1.15, .79]], ['hosts', false, 'air', [.68, .36, .80]], ['ideas', true, 'air', [1.49, 1.50, .67]],
  ['scout', false, 'air', [.52, .96, 1.15]], ['explore', true, 'water', [.80, .36, .54]], ['welcome', false, 'fire', [.77, 1.50, .67]], ['peace', true, 'water', [.63, .52, 1.15]], ['feast', false, 'fire', [.80, .57, .36]],
] as [string, boolean, Family, Dye][]).map(([team, woman, f, dye], i) => ({ id: 'n_' + i, woman, f, dye, team }));
export const tenant = (id: string) => TENANTS.find(q => q.id === id); /** most families in one day */ export const MOVE_IN = 3;
/** Good places the scouts already know: x, z and heading. Each is looked at again before it is offered. */
export const SEEDS: Record<Kind, Spot[]> = {
  row: [[-50, 70, -2.916], [-120, 60, -3.591], [40, -120, .97], [-90, -150, 1.411], [60, -130, .855], [-140, -160, .109], [-110, -160, -2.754], [60, -160, -2.358], [80, -140, 1.143], [-80, -180, 1.018], [40, -170, -1.566], [-100, -130, 3.078], [70, -190, -1.117], [-140, -130, -3.035], [-70, -200, 1.18]],
  wide: [[50, -130, 1.608], [-100, -140, -1.816], [90, -120, 3.089], [-120, -150, -1.943], [70, -150, 1.167], [100, -150, -.096], [-90, -170, 1.284], [60, -170, -1.857], [-120, -170, .455], [110, -110, -3.041], [50, -200, -1.553], [-100, -190, .289], [80, -190, -1.226]],
  hill: [[80, -160, -.07], [100, -170, -.365], [60, -180, -1.408], [120, -160, .277], [170, 20, -2.483], [170, -20, -.935], [180, 10, -1.77], [-100, -190, .289], [70, -200, -1.28], [130, -170, .227], [190, 30, -1.959], [60, -190, -1.035]],
};
