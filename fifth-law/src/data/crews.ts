/** The teams of the village, what they may build, and the ships of its yard. Pure data; names live in the dictionary under the same ids. */
export interface Give { wood?: number; food?: number; cloth?: number; stone?: number; shards?: number; nectar?: number; lure?: number }
export type Stock = 'wood' | 'food' | 'cloth'; export const STOCKS: Stock[] = ['wood', 'food', 'cloth'], STOCK_MAX = 150, STOCK_BIG = 600;
/** One way a team may work. The founder may change it at any moment. */
export interface Way { id: string; give?: Give }
export interface Team { id: string; icon: string; /** townsperson who leads it from the first day */ lead?: string; /** building whose people belong to it */ at?: string; ways: [Way, Way, Way]; /** newcomers who would feel at home in it */ fit?: string[] }
const T = (id: string, icon: string, ways: [string, Give?][], o: { lead?: string; at?: string; fit?: string[] } = {}): Team => ({ id, icon, ...o, ways: ways.map(([w, give]) => ({ id: w, give })) as [Way, Way, Way] });
export const TEAMS: Team[] = [
  T('ideas', 'quest', [['work', { shards: 1 }], ['beauty', { shards: 1 }], ['sea', { shards: 1 }]], { lead: 'manager', fit: ['inventor', 'v_aetheria0'] }),
  T('build', 'act', [['steady'], ['quick'], ['thrift']], { lead: 'engineer', fit: ['mason', 'v_titanis0', 'v_titanis1'] }),
  T('scout', 'flag', [['heart'], ['water'], ['wide']], { lead: 'cartographer', fit: ['climber'] }),
  T('hosts', 'medal', [['calm', { shards: 1 }], ['tour', { shards: 1 }], ['party', { shards: 1 }]], { at: 'lodge', fit: ['envoy', 'v_solmara0', 'v_solmara1'] }),
  T('dock', 'ship', [['goods', { shards: 2 }], ['wood', { wood: 3 }], ['cloth', { cloth: 3 }]], { at: 'quay', fit: ['sailor', 'v_aquarion0'] }),
  T('decor', 'leaf', [['sun'], ['sea'], ['bloom']], { lead: 'florist', fit: ['v_aetheria1'] }),
  T('wear', 'robe', [['garden'], ['ocean'], ['sunset']], { lead: 'tailor', at: 'atelier', fit: ['weaver', 'v_drakoria0'] }),
  T('paths', 'earth', [['stone', { stone: 2 }], ['plank', { wood: 2 }], ['wild', { cloth: 1 }]], { lead: 'scholar', fit: ['v_frostveil1'] }),
  T('fixer', 'act', [['fences', { wood: 1 }], ['roofs', { shards: 1 }], ['tools', { stone: 1 }]], { lead: 'villager_a', fit: ['apprentice'] }),
  T('joiner', 'home', [['beds'], ['toys'], ['crates', { shards: 2 }]], { lead: 'smith', at: 'joinery', fit: ['carpenter', 'v_frostveil0'] }),
  T('lamps', 'fire', [['gold'], ['blue'], ['rose']], { lead: 'villager_b', fit: ['clocks', 'stars'] }),
  T('store', 'market', [['wood', { wood: 2 }], ['food', { food: 2 }], ['cloth', { cloth: 2 }]], { at: 'store', fit: ['historian'] }),
  T('bees', 'nectar', [['honey', { food: 3 }], ['nectar', { nectar: 1 }], ['wax', { shards: 3 }]], { at: 'hives', fit: ['farmer', 'v_verdania1'] }),
  T('forest', 'leaf', [['pine', { wood: 4 }], ['oak', { wood: 3 }], ['blossom', { wood: 2, cloth: 1 }]], { at: 'nursery', fit: ['gardens', 'v_verdania0'] }),
  T('fish', 'fish', [['shore', { food: 4 }], ['deep', { food: 2, lure: 1 }], ['pearls', { shards: 4 }]], { at: 'fishhut', fit: ['v_aquarion1'] }),
  T('herbs', 'leaf', [['dyes', { cloth: 3 }], ['tea', { nectar: 1 }], ['spice', { food: 2 }]], { lead: 'gardener', at: 'herbhut', fit: ['healer'] }),
  T('train', 'horse', [['speed'], ['turn'], ['jump']], { at: 'salon', fit: ['v_solmara0'] }),
  T('drake', 'dragon', [['wash', { nectar: 1 }], ['feed', { nectar: 1 }], ['play', { shards: 2 }]], { lead: 'tamer', at: 'drakepad', fit: ['birds', 'v_drakoria1'] }),
  T('groom', 'horse', [['flowers'], ['ribbon'], ['bells']], { at: 'salon' }),
  T('berth', 'ship', [['traders', { shards: 3 }], ['guests', { shards: 1 }], ['stone', { stone: 2 }]], { lead: 'marshal', at: 'quay' }),
  T('carters', 'market', [['market', { shards: 3 }], ['store', { food: 2 }], ['yard', { wood: 2 }]], { lead: 'porter', fit: ['v_titanis0'] }),
  T('trader', 'market', [['home'], ['garden'], ['far']], { lead: 'merchant', at: 'wagon' }),
  T('yard', 'ship', [['steady'], ['quick'], ['thrift']], { at: 'slip', fit: ['sailor'] }),
  T('roads', 'earth', [['bridge', { stone: 2 }], ['forest', { wood: 3 }], ['town', { shards: 2 }]], { at: 'roadhut', fit: ['geologist'] }),
  T('inn', 'home', [['wood', { shards: 2 }], ['shell', { shards: 2 }], ['hearth', { shards: 2 }]], { lead: 'baker', at: 'lodge', fit: ['cook'] }),
  T('welcome', 'medal', [['skill', { food: 1 }], ['need', { food: 1 }], ['heart', { food: 1 }]], { lead: 'student' }),
  T('peace', 'quest', [['talk', { shards: 1 }], ['work', { wood: 1 }], ['laugh', { shards: 1 }]], { lead: 'storyteller', at: 'arbor', fit: ['potter'] }),
  T('feast', 'flag', [['lights'], ['food'], ['games']], { at: 'store', lead: undefined, fit: ['v_solmara1'] }),
  T('explore', 'air', [['north'], ['east'], ['west']], { lead: 'researcher', at: 'camp', fit: ['v_aetheria1'] }),
  T('hotel', 'home', [['quiet', { shards: 6 }], ['table', { shards: 4, nectar: 1 }], ['craft', { shards: 3, cloth: 3 }]], { at: 'hotel', fit: ['v_solmara0', 'v_frostveil0'] }),
  T('bistro', 'fish', [['catch', { shards: 4 }], ['garden', { shards: 2, food: 3 }], ['sweet', { shards: 2, nectar: 1 }]], { at: 'bistro', fit: ['cook', 'v_aquarion1'] }),
  T('mine', 'gem', [['stone'], ['iron'], ['deep']], { fit: ['miner'] })];
export const team = (id: string) => TEAMS.find(t => t.id === id)!;
// ---------------------------------------------------------------- what may be built
export type Spot = [x: number, z: number, ry: number];
/** x, z, half width, half depth; or x, z, radius. In the building's own directions. */
type Solid = [number, number, number, number] | [number, number, number];
/** Where somebody works: x, z, facing, what they do, what they hold. */
export interface Job { p: [number, number, number]; act: string; tool?: string; woman?: boolean; /** on a chair: how high it is */ sit?: number }
export interface Project { id: string; team: string; mesh: string; /** cleared radius */ r: number; h: number; hours: number; wood: number; stone: number; /** what it is good for: guides the ideas team */ tags: string[]; /** the only place for it; otherwise the scouts look for one */ fixed?: Spot; after?: string; solid: Solid[]; glow?: [number, number, number]; jobs: Job[]; far?: number;
  /** a great work: never begun without a word from the founder */ grand?: boolean; /** height of its floor above the sea, for what stands on its own stone */ base?: number; /** where one may walk: from u, to u, from v, to v, height, height at the far end, direction of the slope */ decks?: Deck[]; /** ground cleared of grass: u, v, radius */ clear?: [number, number, number][] }
export type Deck = [number, number, number, number, number, number?, ('u' | 'v')?];
const both = (f: (s: 1 | -1) => Solid[]) => [...f(1), ...f(-1)];
export const PROJECTS: Project[] = [
  { id: 'store', team: 'store', mesh: 'w_store', r: 5, h: 7, hours: 10, wood: 6, stone: 4, tags: ['work'], solid: [[0, 0, 2.85, 3.15], [-1.7, 3.8, .95, .4], [2.3, 3.7, .7, .5]], glow: [0, 2.6, 3.6], jobs: [{ p: [.9, 4.5, .3], act: 'write', tool: 't_scroll' }] },
  { id: 'nursery', team: 'forest', mesh: 'w_nursery', r: 3.9, h: 3, hours: 6, wood: 4, stone: 2, tags: ['beauty', 'work'], solid: [[0, -.9, 1.95, 1.4], [0, 1.35, 2.5, .25], [0, 2.2, 2.5, .25]], glow: [0, 1.6, .8], jobs: [{ p: [0, 3.1, 3.14], act: 'pour', tool: 't_can', woman: true }] },
  { id: 'joinery', team: 'joiner', mesh: 'w_joinery', r: 4.3, h: 5.4, hours: 8, wood: 6, stone: 2, tags: ['work'], solid: [[0, -1.45, 1.85, 1.65], [-.7, 1.35, 1.15, .4], [-2.3, .3, .15], [2.3, .3, .15], [1.35, 1.75, .35]], glow: [1.9, 1.9, 2.7], jobs: [{ p: [-.7, 2.2, 3.14], act: 'saw', tool: 't_saw' }] },
  { id: 'fishhut', team: 'fish', mesh: 'w_fishhut', r: 4, h: 5.6, hours: 8, wood: 5, stone: 2, tags: ['sea', 'work'], solid: [[-1.2, -.7, 1.7, 1.85], [2, -1.1, 1.2, .3], [2.1, 1, .8, .4]], glow: [3.4, 2, 1.9], jobs: [{ p: [2.1, 1.85, 3.14], act: 'stir', woman: true }] },
  { id: 'atelier', team: 'wear', mesh: 'w_atelier', r: 4, h: 6, hours: 9, wood: 5, stone: 3, tags: ['beauty'], solid: [[0, -.9, 1.95, 1.85], [-2.35, 1.2, .3], [2.35, 1.2, .3]], glow: [.6, 2, 1.4], jobs: [{ p: [-1.65, 1.35, -1.57], act: 'sew', woman: true }] },
  { id: 'hives', team: 'bees', mesh: 'w_hives', r: 3.6, h: 2.5, hours: 5, wood: 3, stone: 0, tags: ['beauty', 'work'], solid: [[0, -.75, 2.3, .5], [0, .9, .45], [2.1, 1.3, .65, .35]], jobs: [{ p: [-.75, .35, 2.7], act: 'stir', tool: 't_brush' }] },
  { id: 'arbor', team: 'peace', mesh: 'w_arbor', r: 3, h: 3.5, hours: 5, wood: 4, stone: 2, tags: ['beauty'], solid: [[1.2, 0, .3, .85], [-1.2, 0, .3, .85], [0, 0, .35], ...[0, 1, 2, 3, 4, 5].map(i => [Math.sin(i * Math.PI / 3 + .52) * 1.95, Math.cos(i * Math.PI / 3 + .52) * 1.95, .12] as Solid)], jobs: [{ p: [.3, 1.5, -2.9], act: 'talk', woman: true }] },
  { id: 'herbhut', team: 'herbs', mesh: 'w_herbhut', r: 3.8, h: 6, hours: 8, wood: 5, stone: 2, tags: ['work', 'beauty'], solid: [[0, -1, 1.85, 1.75], [1.25, 1.6, .75, .36], [-.88, 1.75, 1.05, .34]], glow: [-.5, 2, .9], jobs: [{ p: [-.88, 2.5, 3.14], act: 'stir', tool: 't_brush', woman: true }] },
  { id: 'roadhut', team: 'roads', mesh: 'w_roadhut', r: 3.7, h: 5, hours: 7, wood: 4, stone: 5, tags: ['work'], solid: [[-.9, -.8, 1.55, 1.45], [1.9, -.6, .15], [1, 1.3, .5, .6]], jobs: [{ p: [-.2, 1.9, .4], act: 'sweep', tool: 't_broom' }] },
  { id: 'quay', team: 'dock', mesh: 'jetty', r: 0, h: 4, hours: 14, wood: 12, stone: 6, tags: ['sea', 'work'], fixed: [-53.4, -177, Math.PI / 2], solid: [], glow: [0, 1.4, 16], jobs: [{ p: [-1.6, 14.4, 1.6], act: 'write', tool: 't_scroll' }], far: 230 },
  { id: 'slip', team: 'yard', mesh: 'w_slip', r: 0, h: 8, hours: 16, wood: 14, stone: 6, tags: ['sea', 'work'], fixed: [-62.4, -153, Math.PI / 2], solid: [[-3.6, 1, .35], [4.2, -4.6, .45, 1.3], [1.6, -6.6, .9, .2], [-3.75, -4.5, .8, 1.7]], glow: [-2.2, 2.3, -5.6], jobs: [{ p: [3.35, -4.6, 1.57], act: 'saw', tool: 't_saw' }], far: 260 },
  { id: 'salon', team: 'groom', mesh: 'w_salon', r: 3.5, h: 3.2, hours: 6, wood: 4, stone: 1, tags: ['beauty', 'work'], solid: [[0, -2.1, 2.4, .15], [-2.4, .9, .15], [2.4, .9, .15], [1.7, .6, .5, 1]], jobs: [{ p: [-.85, 1.7, 3.14], act: 'brush', tool: 't_brush', woman: true }] },
  { id: 'wagon', team: 'trader', mesh: 'w_trader', r: 3.4, h: 3.4, hours: 7, wood: 5, stone: 0, tags: ['work', 'beauty'], solid: [[0, 0, 1.3, 1.95], [1.75, 0, .35, 1.6]], glow: [1.6, 2, 0], jobs: [{ p: [2.75, .4, -1.57], act: 'talk' }] },
  { id: 'lodge', team: 'hosts', mesh: 'w_lodge', r: 5.2, h: 9.6, hours: 16, wood: 14, stone: 10, tags: ['work', 'beauty'], after: 'store', solid: [[0, 0, 3.35, 2.65], [-2.1, 3.25, .75, .25], [1.95, 3.35, .75, .25]], glow: [0, 2, 3.2], jobs: [{ p: [.8, 4.1, .2], act: 'greet', woman: true }], far: 330 },
  { id: 'drakepad', team: 'drake', mesh: 'w_drakepad', r: 5.4, h: 4.8, hours: 12, wood: 6, stone: 10, tags: ['work', 'beauty'], solid: [[-4.2, -2.8, 1.1], [4.75, -2.2, .4, .8], [-4.6, 1.4, .5], [3.5, -3.4, .25], [-3.5, -3.4, .25]], glow: [4.9, 2.2, 2.2], jobs: [{ p: [3.4, -2.2, 1.57], act: 'stir', tool: 't_brush' }] },
  { id: 'camp', team: 'explore', mesh: 'w_camp', r: 3.4, h: 3.5, hours: 5, wood: 3, stone: 0, tags: ['work'], solid: [[-1.2, -.4, 1.2, 1.5], [1.7, -.7, .7, .46], [1.5, 1.2, .35]], jobs: [{ p: [1.7, .3, 3.14], act: 'write', tool: 't_scroll' }] },
  { id: 'quay2', team: 'dock', mesh: 'jetty', r: 0, h: 4, hours: 18, wood: 16, stone: 10, tags: ['sea'], fixed: [18.6, -146, -Math.PI / 2], after: 'quay', solid: [], glow: [0, 1.4, 16], jobs: [{ p: [-1.6, 14.4, 1.6], act: 'talk' }], far: 230 },
  // the grand hotel above the lake and what grows around it
  { id: 'hotel', team: 'hotel', mesh: 'e_hotel', r: 0, h: 24, hours: 30, wood: 80, stone: 160, tags: ['beauty', 'sea'], fixed: [47, -117, -Math.PI / 2], after: 'store', grand: true, base: 8.95, far: 460, glow: [0, 3, 11.6],
    solid: [[0, 0, 17, 7], [0, 7, 5, 1.55], [-13.7, 6.9, 3.4, 1], [13.7, 6.9, 3.4, 1], ...[-4.1, -1.75, 1.75, 4.1].map(u => [u, 11.1, .42] as Solid), [0, 15.2, 2.35], ...both(s => [[s * 6.3, 15.2, 1.95, 2.15], [s * 10.5, 20, 7.1, .2], [s * 10.4, 11.6, .6], [s * 14, 12.9, .6], [s * 10.8, 17.2, .6], [s * 14.6, 17.6, .6], [s * 4.95, 11.95, .5]] as Solid[]), [-17.6, 13.7, .2, 6.3], [17.6, 18.1, .2, 1.9], [17.6, 9.4, .2, 2]],
    decks: [[-17.9, 17.9, -7.6, 20.5, 0], [-4.7, 4.7, 8, 11.6, .22], [-3.5, 3.5, 20.5, 22.6, 0, -.7, 'v'], [17.9, 23.2, 11.5, 16.1, 0, -2.45, 'u']], clear: [[-10, 0, 12], [0, 0, 12], [10, 0, 12], [-10, 13, 11], [0, 13, 11], [10, 13, 11], [20, 14, 4]],
    jobs: [{ p: [1.1, 12.6, 0], act: 'talk', woman: true }, { p: [10.4, 12.46, Math.PI], act: '', sit: .49, woman: true }, { p: [9.7, 10.9, 1], act: 'talk' }, { p: [-14, 13.76, Math.PI], act: '', sit: .49 }, { p: [-10.8, 15.7, 0], act: 'write', tool: 't_scroll' }] },
  { id: 'lido', team: 'hotel', mesh: 'e_lido', r: 0, h: 4, hours: 10, wood: 30, stone: 10, tags: ['sea', 'beauty'], fixed: [12, -121.3, -2.034], after: 'hotel', grand: true, base: 5.51, far: 260, glow: [6.6, 2.2, 8], solid: [[-4, -.5, 2.6, .8], [-5.9, 6.2, .4, 1], [-4.1, 6.2, .4, 1], [4.1, 6.2, .4, 1], [5.9, 6.2, .4, 1]], decks: [[-7, 7, -1.5, 8.5, 0], [-1.4, 1.4, 8.4, 16.1, 0]], clear: [[0, 0, 8]], jobs: [{ p: [0, 14.6, 0], act: 'think' }, { p: [2.4, 3.4, 2.6], act: 'talk', woman: true }] },
  { id: 'pool', team: 'hotel', mesh: 'e_pool', r: 0, h: 4, hours: 12, wood: 14, stone: 50, tags: ['beauty'], fixed: [67, -117, -Math.PI / 2], after: 'hotel', grand: true, base: 6, far: 240, glow: [0, 1.4, 0], solid: [[0, 0, 4.9, 2.8], [-6.6, -1.9, 1, .4], [-6.6, 1.5, 1, .4], [6.6, -1.9, 1, .4], [6.6, 1.5, 1, .4], [-4.6, -4.9, 1.3, .9], [4.6, -4.9, 1.3, .9], [0, -5.6, 2.4, .4]], decks: [[-8.4, 8.4, -6.2, 6.2, .26]], clear: [[-4, 0, 8], [4, 0, 8]], jobs: [{ p: [2.2, 4.6, 3], act: 'talk', woman: true }, { p: [-2, 4.4, 2.6], act: 'sweep', tool: 't_broom' }] },
  { id: 'bistro', team: 'bistro', mesh: 'e_bistro', r: 0, h: 7, hours: 14, wood: 40, stone: 20, tags: ['sea', 'beauty'], fixed: [5, -101.5, Math.PI], after: 'store', grand: true, base: 5.9, far: 300, glow: [-1.1, 2, 2.9], solid: [[0, 0, 4.3, 2.4], [-1.1, 2.5, 2.7, .4], [5.6, -.6, 1.1, 1], ...([[-3, 6], [.2, 6.6], [3.2, 6], [-3.1, 9.3], [.1, 9.8], [3.2, 9.3]] as const).map(q => [q[0], q[1], .6] as Solid), [-4.7, 7.4, .12, 4], [4.7, 7.4, .12, 4], [0, 11.4, 4.7, .12]], decks: [[-4.8, 4.8, -2.5, 11.5, 0]], clear: [[0, 0, 7]], jobs: [{ p: [3.4, 3.4, -2.2], act: 'carry' }, { p: [5.6, 1.7, 3.14], act: 'stir', tool: 't_brush' }, { p: [.2, 7.46, 3.14], act: '', sit: .49, woman: true }, { p: [-3, 6.86, 3.14], act: '', sit: .49 }] }];
export const project = (id: string) => PROJECTS.find(p => p.id === id)!;
/** Dry, flat, open ground that the scouts know, checked against the finished island. Wide places first. */
export const GROUND: { heart: [number, number][]; water: [number, number][]; wide: [number, number][] } = {
  heart: [[29, -19], [-13, 35], [20, 38], [14, -37], [-55, 23], [-25, 23], [56, -31], [-61, 14], [68, -7]], water: [[-16, -55], [-25, -52], [2, -58], [-7, -67], [17, -91], [29, -88], [41, -58]], wide: [[-64, -49], [-52, -52], [-49, 44], [-67, 50], [59, 65], [80, -13], [-52, 71], [86, -1], [62, -16], [23, 65]] };
/** Small places by the roads for benches, lamps, young trees and broken fences. */
export const cornerSpots: Spot[] = [[-16, 20, 2.4], [20, 17, -2.2], [-37, 2, 1.6], [-10, 32, 2.8], [-1, -49, .2], [32, -7, -1.4], [-16, -43, .8], [-43, 17, 1.8], [26, 32, -2.4]];
export const NOOKS = [0, 1, 2, 3], LAMPS = 6;
export const TABLE: Spot = [17, -19, -.7];
export const GROVE: [number, number][] = [[-40, 35], [-46, 26], [32, 35], [-7, -55], [5, -52], [59, -19], [-19, -61], [53, -37], [-58, 26], [-13, -58], [-49, 38], [65, -1]], GROW = 72;
export const BREAKS: Spot[] = [[-28, 23, .5], [-19, -49, 1.2], [14, -43, -.4], [62, -13, 2.1], [-49, 20, 1.5], [-13, -52, .3], [59, -25, -1]];
// ---------------------------------------------------------------- ships
export interface Hull { id: string; mesh: string; hours: number; wood: number; cloth: number; /** half length, half beam and depth of the skeleton on the slip */ L: number; B: number; D: number; /** days at sea and what it brings */ days: number; pay: number; berth: Spot; after?: string }
export const HULLS: Hull[] = [{ id: 'row', mesh: 's_row', hours: 8, wood: 6, cloth: 0, L: 1.9, B: 1.9, D: 1.6, days: 1, pay: 14, berth: [-48.6, -146.4, 1.2] }, { id: 'cargo', mesh: 's_cargo', hours: 18, wood: 16, cloth: 6, L: 4.6, B: 4.5, D: 4.2, days: 2, pay: 40, berth: [-33.4, -177, 0], after: 'row' }, { id: 'great', mesh: 's_great', hours: 36, wood: 34, cloth: 16, L: 8.6, B: 7.6, D: 7.4, days: 3, pay: 95, berth: [-3.4, -146, Math.PI], after: 'cargo' }];
export const hull = (id: string) => HULLS.find(h => h.id === id)!;
/** What a ship may be sent for. */
export const FREIGHT = ['goods', 'wood', 'cloth'] as const; export type Freight = (typeof FREIGHT)[number];
// ---------------------------------------------------------------- the trader's list, journeys
export const FINDS: { id: string; way: string; x: number; z: number }[] = [{ id: 'f0', way: 'north', x: 8, z: 92 }, { id: 'f1', way: 'east', x: 107, z: -13 }, { id: 'f2', way: 'west', x: -112, z: -10 }, { id: 'f3', way: 'north', x: -64, z: 77 }, { id: 'f4', way: 'east', x: 104, z: 62 }, { id: 'f5', way: 'west', x: -103, z: 59 }, { id: 'f6', way: 'east', x: 80, z: -88 }, { id: 'f7', way: 'west', x: -100, z: -61 }];
export const AWAY = 40, QUARRELS = 4;
/** Clothes the design team may choose for the newcomers, and the cloth of the horses. */
export const DRESS: Record<string, [number, number, number][]> = { garden: [[.65, 1.35, .6], [1.35, 1.2, .5], [.8, 1.15, .85]], ocean: [[.45, .9, 1.55], [.5, 1.3, 1.35], [.8, .95, 1.4]], sunset: [[1.55, .75, .5], [1.45, 1.05, .5], [1.35, .65, .95]] }, RIBBON: Record<string, [number, number, number]> = { garden: [.35, .85, .35], ocean: [.2, .5, 1], sunset: [1, .35, .3] };
