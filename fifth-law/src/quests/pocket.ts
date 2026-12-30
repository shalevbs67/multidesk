import type { Recipe } from '../data/dinner';
/** The house that fits in a pocket. One optional block of the save. */
export const ROOFS = ['terra', 'blue', 'green', 'violet'] as const; export type Roof = (typeof ROOFS)[number];
export const MEALS = ['tea', 'soup', 'cake', 'lure'] as const; export type Meal = (typeof MEALS)[number];
/** Hours of the world a warm meal lasts. */
export const WARM = 8;
export interface Pocket { /** x, y, z and heading of the house while it stands open */ at: [number, number, number, number] | null; roof: Roof; warm: { id: 'tea' | 'soup'; left: number } | null; /** day of the last baking */ made: Record<string, number>; opened: number; nights: number }
export const newPocket = (): Pocket => ({ at: null, roof: 'terra', warm: null, made: {}, opened: 0, nights: 0 });
const num = (v: any) => typeof v === 'number' && Number.isFinite(v), up = (v: any) => num(v) && v >= 0;
export const validPocket = (p: any): p is Pocket => !!p && typeof p === 'object' && (p.at === null || (Array.isArray(p.at) && p.at.length === 4 && p.at.every(num))) && ROOFS.includes(p.roof) && (p.warm === null || (!!p.warm && ['tea', 'soup'].includes(p.warm.id) && up(p.warm.left))) && !!p.made && typeof p.made === 'object' && Object.values(p.made).every(up) && up(p.opened) && up(p.nights);
/** A dish of a neighbour, cooked at home: a warm one lasts longer than tea or soup, the others can be made once a day. */
export function cookDish(p: Pocket, r: Recipe, day: number) { if (r.gives === 'tea' || r.gives === 'soup') { p.warm = { id: r.gives, left: r.n }; return true; } if (p.made[r.id] === day) return false; p.made[r.id] = day; return true; }
/** Tea and soup whenever wanted, one at a time; cakes and lures once a day. */
export function cook(p: Pocket, m: Meal, day: number) { if (m === 'tea' || m === 'soup') { p.warm = { id: m, left: WARM }; return true; } if (p.made[m] === day) return false; p.made[m] = day; return true; }
export const cool = (p: Pocket, h: number) => { if (p.warm && (p.warm.left -= h) <= 0) p.warm = null; };
