import { EGGS } from '../data/home';
import type { Wyrm } from '../data/content';
/** Eggs that were found deserted, the young that hatch from them, and what they learn from the great dragons. Pure rules. */
export type Skill = 'lift' | 'rain' | 'grow'; export const SKILLS: Skill[] = ['lift', 'rain', 'grow'];
export const TEACHER: Record<Skill, Wyrm> = { lift: 'aetherion', rain: 'aquaris', grow: 'verdian' };
export const HATCH = 30, WARM = 6, SMALL = 24, GROWN = 96, LESSONS = 3, NAMES = 9;
export interface Young { id: string; /** hours of warmth, then hours of life */ h: number; out: boolean; name: number; love: number; /** last day of warming, a stroke, a lesson */ day: [number, number, number]; know: Record<Skill, number>; job: Skill | null }
export interface Brood { held: string | null; young: Young[]; /** hours of help, so that half a log is not lost */ part: number }
export const newBrood = (): Brood => ({ held: null, young: [], part: 0 });
const num = (v: any) => typeof v === 'number' && Number.isFinite(v), known = (id: any) => EGGS.some(e => e.id === id);
export const validBrood = (b: any): b is Brood => !!b && typeof b === 'object' && (b.held === null || known(b.held)) && num(b.part) && Array.isArray(b.young) && b.young.length <= EGGS.length && new Set(b.young.map((y: any) => y?.id)).size === b.young.length && b.young.every((y: any) => !!y && known(y.id) && y.id !== b.held && num(y.h) && y.h >= 0 && typeof y.out === 'boolean' && Number.isInteger(y.name) && y.name >= 0 && y.name < NAMES && num(y.love) && Array.isArray(y.day) && y.day.length === 3 && y.day.every(num) && !!y.know && SKILLS.every(k => num(y.know[k]) && y.know[k] >= 0 && y.know[k] <= LESSONS) && (y.job === null || SKILLS.includes(y.job)));
/** The nest worth looking for now: one at a time, and only while there is none to carry home. */
export const wild = (b: Brood) => (b.held ? null : EGGS.find(e => !b.young.some(y => y.id === e.id)) ?? null);
export const take = (b: Brood, id: string) => { if (b.held || wild(b)?.id !== id) return false; b.held = id; return true; };
export const lay = (b: Brood) => { if (!b.held) return null; const y: Young = { id: b.held, h: 0, out: false, name: 0, love: 0, day: [-1, -1, -1], know: { lift: 0, rain: 0, grow: 0 }, job: null }; b.young.push(y); b.held = null; return y; };
export const warm = (y: Young, day: number) => { if (y.out || y.day[0] === day) return false; y.day[0] = day; y.h += WARM; return true; };
export const ripe = (y: Young) => !y.out && y.h >= HATCH;
export const hatch = (y: Young, name: number) => { y.out = true; y.h = 0; y.name = name; y.day = [-1, -1, -1]; };
export const stroke = (y: Young, day: number) => { if (!y.out || y.day[1] === day) return false; y.day[1] = day; y.love++; return true; };
export const stage = (y: Young) => (y.h < SMALL ? 0 : y.h < GROWN ? 1 : 2);
/** Body size against a grown dragon's own measure. */
export const size = (y: Young) => .30 + .32 * Math.min(1, y.h / GROWN);
export const knows = (y: Young, k: Skill) => y.know[k] >= LESSONS;
/** One lesson a day. 'tired' never appears: it is simply enough for today. */
export const lesson = (y: Young, k: Skill, day: number): 'no' | 'step' | 'learned' => { if (!y.out || y.day[2] === day || knows(y, k)) return 'no'; y.day[2] = day; y.know[k]++; if (!knows(y, k)) return 'step'; y.job ??= k; return 'learned'; };
export const work = (y: Young, k: Skill | null) => { if (k && !knows(y, k)) return false; y.job = k; return true; };
export const helpers = (b: Brood | undefined, k: Skill) => (b ? b.young.filter(y => y.out && y.job === k && knows(y, k)).length : 0);
/** Hours pass. `near` is how many great dragons lie in the yard: their warmth counts twice for an egg. Returns the hours each kind of help adds, and whole logs. */
export function pass(b: Brood, h: number, near: number) { for (const y of b.young) y.h += y.out ? h : h * (near ? 2 : 1); const g = helpers(b, 'grow') * h; b.part += g / 5; const wood = Math.floor(b.part + 1e-9); b.part = Math.max(0, b.part - wood); return { build: helpers(b, 'lift') * h * .4, garden: helpers(b, 'rain') * h * .5, wood }; }
