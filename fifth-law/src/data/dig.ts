/** The dig under the northern cliff. Pure data; words live in the dictionary under the same ids. */
export const BONES = ['tail', 'hind', 'fore', 'hips', 'neck', 'ribs', 'skull'] as const; export type Bone = (typeof BONES)[number];
/** Small finds, shown on the table next to the giant. */
export const SMALL = ['shell', 'fern', 'fish', 'trilobite', 'amber'] as const; export type Small = (typeof SMALL)[number];
/** Middle of every part in the space of the skeleton: up, along. */
export const MIDDLE: Record<Bone, [number, number]> = { skull: [3.2, 2.45], neck: [2.6, 1.55], ribs: [1.75, .2], hips: [1.7, -1.05], hind: [.75, -.95], fore: [.8, .75], tail: [1.4, -2.8] };
/** Where things stand. The bed is 2.9 by 2.2 metres of sand. */
export const SITE = { bed: { x: -56, z: 85.6 }, camp: { x: -55.6, z: 89.4, ry: Math.PI }, stand: { x: -66, z: 88.4, ry: Math.PI / 2 }, table: { x: -69, z: 85, ry: Math.PI } } as const, BED = { hx: 1.43, hz: 1.08, nx: 52, nz: 40, floor: .03, sand: .36 } as const;
/** Layers of sand a day, light shards hidden in one layer, how much of a bone must be bare. */
export const LAYERS = 2, GLINTS = 3, BARE = .8;
