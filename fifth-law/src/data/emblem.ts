import type { Tone } from './life';
const rows = (s: string) => s.replace(/[^.#]/g, '');
/** Cloths of the flag of both towns. */
export const CLOTHS: readonly { id: string; c: Tone }[] = [{ id: 'royal', c: [.03, .10, .46] }, { id: 'cherry', c: [.50, .03, .07] }, { id: 'moss', c: [.06, .28, .09] }, { id: 'plum', c: [.22, .05, .36] }, { id: 'teal', c: [.02, .30, .34] }, { id: 'sun', c: [.92, .52, .08] }, { id: 'snow', c: [.86, .84, .76] }, { id: 'night', c: [.02, .03, .08] }];
/** Ready signs drawn for the towns, next to the stencils of the workshop. */
export const CRESTS: readonly { id: string; bits: string }[] = [
  { id: 'tree', bits: rows(`......####...... ....########.... ...##########... ..############.. ..############.. ...####..####... .......##....... .......##....... .......##....... ......####...... ....##.##.##.... ...#...##...#...`) },
  { id: 'castle', bits: rows(`................ .#.#........#.#. .###...##...###. .###..####..###. .###.######.###. .##############. .##.########.##. .######..######. .#####....#####. .#####....#####. .#####....#####. ................`) },
  { id: 'towns', bits: rows(`................ ..##........##.. .####......####. ..##...##...##.. ..##.######.##.. ..############.. ..####....####.. ..##........##.. ..##........##.. ................ .##.##.##.##.##. ................`) }];
/** The great poles: one in each town. */
export const POLES = { e: { x: -2.6, z: -17.6, ry: .15 }, v: { x: -628, z: -440, ry: .3 } } as const, TALL = 2;
/** Size of the painted cloth. */
export const PAINT = { w: 256, h: 192, rim: 7, pad: 22 } as const;
