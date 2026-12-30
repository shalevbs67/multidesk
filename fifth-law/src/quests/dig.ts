import { type Bone, BONES, GLINTS, LAYERS, SMALL, type Small } from '../data/dig';
/** The old giant and the small finds. Missing until the first layer of sand. */
export interface Dig { got: Bone[]; put: Bone[]; small: Small[]; day: number; /** layers opened on that day */ n: number; /** all layers, the seed of what lies where */ all: number }
export const newDig = (): Dig => ({ got: [], put: [], small: [], day: 0, n: 0, all: 0 });
const num = (v: any) => typeof v === 'number' && Number.isFinite(v) && v >= 0, some = (v: any, L: readonly string[]) => Array.isArray(v) && new Set(v).size === v.length && v.every(x => L.includes(x));
export const validDig = (d: any): d is Dig => !!d && typeof d === 'object' && some(d.got, BONES) && some(d.put, BONES) && d.put.every((b: Bone) => d.got.includes(b)) && some(d.small, SMALL) && num(d.day) && num(d.n) && num(d.all);
export const left = (d: Dig, day: number) => (d.day === day ? Math.max(0, LAYERS - d.n) : LAYERS);
export const whole = (d: Dig) => d.put.length === BONES.length;
/** What lies in the next layer. The giant first; the small finds keep it company until all are known. */
export const layer = (d: Dig): { bone: Bone | null; small: Small | null; glints: number } => { const bone = BONES.find(b => !d.got.includes(b)) ?? null, small = bone && d.got.length % 2 && SMALL.length - d.small.length < BONES.length - d.got.length ? null : SMALL.find(s => !d.small.includes(s)) ?? null; return { bone, small, glints: bone || small ? GLINTS : GLINTS + 3 }; };
/** The layer is done with. */
export function opened(d: Dig, day: number) { if (d.day !== day) { d.day = day; d.n = 0; } d.n++; d.all++; }
export const found = (d: Dig, b: Bone) => { if (!d.got.includes(b)) d.got.push(b); };
export const kept = (d: Dig, s: Small) => { if (d.small.includes(s)) return false; d.small.push(s); return true; };
export const waiting = (d: Dig) => d.got.filter(b => !d.put.includes(b));
/** Does this bone belong here? */
export const place = (d: Dig, b: Bone, at: Bone) => { if (b !== at || !d.got.includes(b) || d.put.includes(b)) return false; d.put.push(b); return true; };
