/** The great garden: two rings of beds around the flower fountain, four gates and a path of coloured stones. */
export const GREAT = { x: -27, z: 72, r: 11.8, inner: 4.5, outer: 8.25, path: 6.35, gate: 10.9, hx: 1.55, hz: .97 };
/** Angle and distance of every bed; the first four stand around the fountain. */
export const PLACES12: readonly (readonly [number, number])[] = [...[0, 1, 2, 3].map(i => [Math.PI / 4 + i * Math.PI / 2, GREAT.inner] as const), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [Math.PI / 8 + i * Math.PI / 4, GREAT.outer] as const)];
export const BED_N = PLACES12.length;
/** What already grows in beds a save does not know yet. */
export const FIRST = ['tulip', 'rose', 'lavender', 'hydrangea', 'straw', 'poppy', 'corn', 'star', 'melon', 'bell', 'dragon', 'shroom'] as const;
