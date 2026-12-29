import type { Family } from './spells';
import type { Dye, Stranger } from './settle';
/** Places of the quiet life around the town. */
export const LIFE = {
  crows: { x: -92, z: 12.5, ry: 2.6 }, mail: { x: -87.4, z: -1.6, ry: .9 }, bower: { x: -88, z: 57, ry: 2.4 }, atelier: { x: 97, z: 12.5, ry: -.35 }, trek: { x: -29.5, z: -57.5, ry: .5 },
  lodge: { x: -140.6, z: -95 }, jetty: { x: -58.2, z: -136, ry: Math.PI / 2 }, hut: { x: -65.5, z: -139.5, ry: 1.2 }, berth: { x: -37.9, z: -136 }, otter: { x: -61.2, z: -165 }, stone: { x: -33, z: -158 },
} as const;
// ---------------------------------------------------------------- crows
/** What the crows leave in the bowl, in turn. The fourth gift is always a key. */
export const CROW_GIFTS = ['button', 'bead', 'button', 'key', 'bead', 'bead', 'button', 'key'] as const;
export type CrowGift = (typeof CROW_GIFTS)[number];
// ---------------------------------------------------------------- bower bird
export const COLOURS = ['blue', 'red', 'yellow', 'violet', 'green'] as const;
export type Colour = (typeof COLOURS)[number];
export const TINT: Record<Colour, [number, number, number]> = { blue: [.10, .34, 1], red: [1, .12, .16], yellow: [1, .68, .06], violet: [.50, .16, .95], green: [.10, .72, .34] };
export const TOKENS = ['tk_shell', 'tk_bloom', 'tk_glass', 'tk_plume', 'tk_bead'] as const;
// ---------------------------------------------------------------- otter, beavers
export const DIVES: readonly (readonly [number, number])[] = [[-38, -154], [-30, -146], [-24, -160], [-41, -143], [-28, -137], [-16, -152]];
export const DIVE_N = 3;
export const LOGS: readonly (readonly [number, number])[] = [[-112, -92], [-147, -112], [-118, -86], [-128, -118]];
export const LOG_N = 4;
/** Hours the pond needs to fill. */
export const FILL = 5;
// ---------------------------------------------------------------- the great crossing
export const TRAIL: readonly (readonly [number, number])[] = [[262, -47], [228, -54], [190, -60], [140, -78], [96, -72], [54, -71], [14, -72], [-14, -86], [-46, -90], [-74, -90], [-104, -79], [-136, -78], [-172, -72], [-212, -52], [-262, -38]];
export const HERD = { n: 13, speed: 3.3, gap: 4, from: 8.5, to: 16.5, near: 17, ride: 22 };
// ---------------------------------------------------------------- expeditions
export interface Mate extends Stranger { /** what this person is good at */ skill: Skill }
export type Skill = 'heal' | 'track' | 'build' | 'cook' | 'stars';
const m = (id: string, woman: boolean, dye: Dye, f: Family, skill: Skill): Mate => ({ id, woman, dye, f, skill } as Mate);
export const MATES: readonly Mate[] = [m('healer', true, [1.5, 1.5, 1.25], 'water', 'heal'), m('tracker', false, [.75, 1.05, .55], 'air', 'track'), m('mason', true, [1.45, .85, .45], 'earth', 'build'), m('cook', false, [1.6, .62, .5], 'fire', 'cook'), m('watcher', false, [.6, .62, 1.5], 'light', 'stars')];
export const GEAR = ['rope', 'lantern', 'chest', 'drum'] as const;
export type Gear = (typeof GEAR)[number];
/** Camp of the first night, camp of the second, and three places the road may end at. */
export const CAMPS: readonly (readonly [number, number])[] = [[60, -101], [139, -128]];
export const ENDS = [{ id: 'door', x: 196, z: -118, mesh: 'lonedoor' }, { id: 'ruin', x: 118, z: -205, mesh: 'ruin' }, { id: 'stone', x: 214, z: -18, mesh: 'singstone' }] as const;
export type End = (typeof ENDS)[number];
/** What happens on the way. need: a companion's skill or a piece of gear that opens the second answer. */
export interface Turn { id: string; /** belongs to a skill, a piece of gear, or to a pair */ of: string; kind: 'choice' | 'cast' | 'find'; cast?: Family; mesh?: string; n?: number }
export const TURNS: readonly Turn[] = [
  { id: 'fever', of: 'heal', kind: 'find', mesh: 'petal', n: 3 }, { id: 'nest', of: 'track', kind: 'choice' }, { id: 'bridge', of: 'build', kind: 'cast', cast: 'earth', n: 3 }, { id: 'feast', of: 'cook', kind: 'find', mesh: 'parcel', n: 3 }, { id: 'comet', of: 'stars', kind: 'cast', cast: 'fire', n: 3 },
  { id: 'gorge', of: 'rope', kind: 'choice' }, { id: 'mist', of: 'lantern', kind: 'cast', cast: 'air', n: 3 }, { id: 'stranger', of: 'chest', kind: 'choice' }, { id: 'echo', of: 'drum', kind: 'choice' },
];
// ---------------------------------------------------------------- dragon workshop
export type Tone = [number, number, number];
export const SADDLES: readonly { id: string; c: Tone | null }[] = [{ id: 'plain', c: null }, { id: 'royal', c: [.10, .20, .66] }, { id: 'cherry', c: [.62, .08, .12] }, { id: 'moss', c: [.16, .40, .16] }, { id: 'snow', c: [.86, .84, .80] }, { id: 'plum', c: [.36, .12, .52] }];
export const WINGS: readonly { id: string; c: Tone | null; /** only from the harbour */ rare?: boolean }[] = [{ id: 'plain', c: null }, { id: 'sky', c: [.16, .52, 1] }, { id: 'coral', c: [1, .30, .26] }, { id: 'leaf', c: [.22, .72, .34] }, { id: 'sunrise', c: [1, .58, .10], rare: true }, { id: 'violet', c: [.48, .22, .95], rare: true }, { id: 'silver', c: [.78, .86, .96], rare: true }];
export const INKS: readonly { id: string; c: Tone }[] = [{ id: 'gold', c: [1, .62, .10] }, { id: 'white', c: [1, 1, .98] }, { id: 'navy', c: [.05, .11, .38] }, { id: 'red', c: [.85, .06, .10] }, { id: 'mint', c: [.16, .85, .66] }];
export const GRID = { w: 16, h: 12 } as const;
const rows = (s: string) => s.replace(/[^.#]/g, '');
/** Ready stencils: 16 wide, 12 high. The first three hang in the workshop, the others arrive by ship. */
export const STENCILS: readonly { id: string; bits: string; rare?: boolean }[] = [
  { id: 'star', bits: rows(`................ .......##....... .......##....... ......####...... .##############. ..############.. ....########.... .....######..... ....########.... ....###..###.... ...##......##... ................`) },
  { id: 'wave', bits: rows(`................ ...###....###... ..##.##..##.##.. .##...####...##. ##.....##.....## ................ ...###....###... ..##.##..##.##.. .##...####...##. ##.....##.....## ................ ................`) },
  { id: 'flame', bits: rows(`.......#........ .......##....... ......###....... ......####...#.. ..#..######.##.. ..##.#########.. ..############.. ..#####..#####.. ...###....###... ...###....###... ....###..###.... ......####......`) },
  { id: 'leaf', rare: true, bits: rows(`................ ..........####.. .......#######.. .....####.####.. ....####.####... ...####.#####... ...###.#####.... ...##.#####..... ...#.#####...... ...#..#......... ..#............. .#..............`) },
  { id: 'moon', rare: true, bits: rows(`.....####....... ...####......#.. ..####......###. ..###........#.. .####........... .####........... .####........... .#####.......... ..#####.....#... ...##########... .....######..... ................`) },
  { id: 'paw', rare: true, bits: rows(`....##...##..... ...####.####.... ...####.####.... .#..##...##..#.. ###..........### ###..#####...### .#..#######...#. ...#########.... ..###########... ..###########... ...####.####.... ................`) },
];
// ---------------------------------------------------------------- harbour
export const PORT = { week: 7, /** days in port, counted in days from the start of the week */ in: .38, out: 4.72 };
export const PASSENGERS: readonly Stranger[] = [
  { id: 'botanist', woman: true, dye: [.7, 1.3, .6] }, { id: 'juggler', woman: false, dye: [1.7, .5, 1.2] }, { id: 'glassblower', woman: true, dye: [1.5, .9, .4] }, { id: 'diver', woman: false, dye: [.4, 1.2, 1.4] }, { id: 'poet', woman: true, dye: [1.1, .7, 1.6] }, { id: 'clockman', woman: false, dye: [1.2, 1.0, .7] }, { id: 'grandmother', woman: true, dye: [1.4, 1.2, 1.2] }, { id: 'falconer', woman: false, dye: [1.0, .65, .45] },
] as unknown as readonly Stranger[];
export type Ware = { id: string; kind: 'stencil' | 'wing' | 'lure' | 'nectar' | 'seedcake' | 'part'; what?: string; cost: number; /** paid with buttons and beads from the crows */ odd?: boolean };
export const WARES: readonly Ware[] = [
  { id: 'st_leaf', kind: 'stencil', what: 'leaf', cost: 24 }, { id: 'w_sunrise', kind: 'wing', what: 'sunrise', cost: 38 }, { id: 'st_moon', kind: 'stencil', what: 'moon', cost: 3, odd: true }, { id: 'w_violet', kind: 'wing', what: 'violet', cost: 38 }, { id: 'st_paw', kind: 'stencil', what: 'paw', cost: 24 }, { id: 'w_silver', kind: 'wing', what: 'silver', cost: 5, odd: true },
  { id: 'lure', kind: 'lure', cost: 8 }, { id: 'nectar', kind: 'nectar', cost: 10 }, { id: 'seedcake', kind: 'seedcake', cost: 6 }, { id: 'part', kind: 'part', cost: 30 },
];
// ---------------------------------------------------------------- letters
/** when: what must have happened before this one is written. gift: what is folded into it. */
export interface Letter { id: string; when: string; kind: 'letter' | 'invite'; gift?: 'nectar' | 'lure' | 'shards' | 'part'; /** a place the invitation points at */ at?: string }
export const LETTERS: readonly Letter[] = [
  { id: 'hello', when: '', kind: 'letter', gift: 'nectar' }, { id: 'crows', when: '', kind: 'invite', at: 'crows' }, { id: 'port', when: '', kind: 'invite', at: 'port', gift: 'shards' }, { id: 'beavers', when: '', kind: 'invite', at: 'pond' }, { id: 'atelier', when: '', kind: 'invite', at: 'atelier' }, { id: 'trek', when: '', kind: 'invite', at: 'trek' },
  { id: 'otter', when: 'otter', kind: 'letter', gift: 'lure' }, { id: 'pond', when: 'pond', kind: 'letter', gift: 'nectar' }, { id: 'bower', when: 'bower', kind: 'letter', gift: 'shards' }, { id: 'herd', when: 'herd', kind: 'letter', gift: 'part' }, { id: 'home', when: 'trek', kind: 'letter', gift: 'part' }, { id: 'painted', when: 'painted', kind: 'letter', gift: 'shards' },
  ...PASSENGERS.map(p => ({ id: 'p_' + p.id, when: 'met_' + p.id, kind: 'letter' as const, gift: (['nectar', 'lure', 'shards'] as const)[p.id.length % 3] })),
];
export const MAIL_MAX = 8;
