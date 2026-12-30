import { DINNER, type Recipe, recipe, RECIPES } from '../data/dinner';
/** Invitations to dinner. An optional part of the block of visits; an evening that was missed costs nothing. */
export interface Table { next: number; who: string | null; day: number; got: string[] }
export const newTable = (): Table => ({ next: 0, who: null, day: 0, got: [] });
const num = (v: any) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
export const validTable = (v: any): v is Table => !!v && typeof v === 'object' && num(v.next) && num(v.day) && (v.who === null || typeof v.who === 'string') && Array.isArray(v.got) && v.got.every((r: any) => !!recipe(r));
/** One of the friends asks the founder over. */
export function invite(s: Table, day: number, hour: number, friends: readonly string[]): string | null { if (s.who || day < s.next || hour < DINNER.from || hour > DINNER.to - 2 || !friends.length) return null; s.who = friends[(day * 7 + s.got.length * 3) % friends.length]; s.day = day; return s.who; }
/** Is the table still laid? A missed evening is asked again tomorrow. */
export function laid(s: Table, day: number, hour: number) { if (!s.who) return false; if (day === s.day && hour < DINNER.to && hour >= DINNER.from) return true; s.who = null; s.next = day === s.day ? day + 1 : day; return false; }
/** The dish of the house: one the founder does not know yet, while there is one. */
export const dish = (s: Table): Recipe => RECIPES.find(r => !s.got.includes(r.id)) ?? RECIPES[(s.day * 3) % RECIPES.length];
export function eaten(s: Table, day: number): { r: Recipe; fresh: boolean } { const r = dish(s), fresh = !s.got.includes(r.id); if (fresh) s.got.push(r.id); s.who = null; s.next = day + DINNER.every; return { r, fresh }; }
