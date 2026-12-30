import { GREAT } from './garden';
import type { Family } from './spells';
/** Horses, fish, gardens, feasts and the rest of the open world. Pure data: names live in the dictionary under the same ids. */
export const COATS: [number, number, number][] = [[1, 1, 1], [1.45, 1.42, 1.45], [.55, .5, .52], [1.35, .88, .55], [.8, .9, 1.25], [1.5, 1.28, .92]];
export const COAT_IDS = ['chestnut', 'snow', 'night', 'copper', 'mist', 'cream'] as const, HORSE_NAMES = ['dawn', 'storm', 'honey', 'comet', 'willow', 'echo'] as const, HORSE_MAX = 3;
export const SITES = {
  stable: { x: -34, z: -14, ry: 0 }, glass: { x: 32, z: 24, ry: Math.PI }, dock: { x: 22, z: -26, ry: .6 }, beds: { x: GREAT.x, z: GREAT.z }, pier: { x: -59.4, z: -150, ry: Math.PI / 2 },
  rails: [[-3.4, -20.6, .15], [24.2, 13.6, .32]] as [number, number, number][],
  market: [[2, -32, 10], [-58, -30, 6.7], [110, -42, 12.5]] as [number, number, number][],
};
/** Where herds and packs wander, in this order. */
export const RANGE: [number, number][] = [[-140, 14], [-142, 42], [-88, 50], [-64, -84], [114, -138], [122, -8], [152, -36]];
export interface Fish { id: string; mesh: string; /** centimetres */ size: [number, number]; pay: number; /** 0 calm .. 1 wild */ fight: number; /** relative chance */ odds: number; night?: boolean; day?: boolean; deep?: boolean; river?: boolean; lake?: boolean; lure?: boolean; legend?: boolean }
export const FISH: Fish[] = [
  { id: 'silver', mesh: 'fish_slim', size: [14, 32], pay: 2, fight: .15, odds: 10 }, { id: 'moss', mesh: 'fish_long', size: [30, 70], pay: 3, fight: .3, odds: 7, lake: true }, { id: 'coin', mesh: 'fish_round', size: [10, 24], pay: 3, fight: .2, odds: 7, day: true }, { id: 'ember', mesh: 'fish_slim', size: [20, 44], pay: 4, fight: .4, odds: 5, river: true },
  { id: 'petal', mesh: 'fish_round', size: [16, 30], pay: 4, fight: .3, odds: 5, lake: true, day: true }, { id: 'lantern', mesh: 'fish_round', size: [18, 36], pay: 5, fight: .4, odds: 6, night: true }, { id: 'reed', mesh: 'fish_long', size: [50, 110], pay: 6, fight: .6, odds: 3, river: true }, { id: 'glass', mesh: 'fish_slim', size: [22, 40], pay: 6, fight: .5, odds: 3, deep: true },
  { id: 'moon', mesh: 'fish_moon', size: [80, 140], pay: 30, fight: .85, odds: 1.2, night: true, lake: true, legend: true }, { id: 'king', mesh: 'fish_king', size: [120, 210], pay: 40, fight: .95, odds: 1, day: true, deep: true, lure: true, legend: true }, { id: 'storm', mesh: 'fish_storm', size: [100, 170], pay: 40, fight: 1, odds: 1, river: true, lure: true, legend: true }];
/** Everything that may bite in this water, at this hour, with this bait. */
export const biting = (o: { night: boolean; deep: boolean; lake: boolean; lure: boolean }) => FISH.filter(f => (!f.night || o.night) && (!f.day || !o.night) && (!f.deep || o.deep) && (!f.lake || o.lake) && (!f.river || !o.lake) && (!f.lure || o.lure));
export const pickFish = (o: Parameters<typeof biting>[0], r: number) => { const L = biting(o), w = (f: Fish) => f.odds * (f.legend && o.lure ? 6 : 1), all = L.reduce((s, f) => s + w(f), 0); let k = r * all; for (const f of L) if ((k -= w(f)) <= 0) return f; return L[0]; };
/** Garden plants: hours of game time until ripe. */
export interface Plant { id: string; hours: number; seed: number; pay: number; nectar?: number; lure?: number; scale: number }
export const PLANTS: Plant[] = [{ id: 'sun', hours: 10, seed: 0, pay: 6, scale: 1 }, { id: 'berry', hours: 14, seed: 0, pay: 2, nectar: 2, scale: 1 }, { id: 'pumpkin', hours: 20, seed: 4, pay: 14, scale: 1 }, { id: 'lily', hours: 24, seed: 6, pay: 4, lure: 2, scale: 1 },
  ...([['poppy', 6, 0, 4], ['tulip', 8, 0, 5], ['lavender', 12, 0, 3, 1], ['straw', 9, 1, 8], ['corn', 14, 2, 12], ['rose', 16, 3, 14], ['hydrangea', 18, 3, 16], ['melon', 22, 5, 21], ['shroom', 15, 4, 6, 0, 1], ['bell', 20, 5, 2, 3], ['star', 26, 8, 12, 0, 2], ['dragon', 30, 8, 16, 3]] as [string, number, number, number, number?, number?][]).map(([id, hours, seed, pay, nectar, lure]) => ({ id, hours, seed, pay, nectar, lure, scale: 1 }))];
export const plant = (id: string | null) => PLANTS.find(p => p.id === id);
export const FEASTS = ['lights', 'harvest', 'winds', 'dragons'] as const, FEAST_EVERY = 4, FEAST_COST = 30;
/** Which feast falls on a day; a founder may also call one. */
export const feastOn = (day: number, called: number): typeof FEASTS[number] | null => (called === day ? FEASTS[(day * 7 + 1) % 4] : day > 0 && day % FEAST_EVERY === 0 ? FEASTS[(day / FEAST_EVERY - 1) % 4] : null);
export const feastHour = (h: number) => h >= 16.5 && h < 23.5, marketHour = (h: number) => h >= 19 || h < 3;
/** The market sets up on evenings without a feast. After midnight it still belongs to the evening before. */
export const marketOn = (day: number, hour: number, called: number) => { const d = hour < 3 ? day - 1 : day; return marketHour(hour) && d >= 0 && !feastOn(d, called) ? d % SITES.market.length : -1; };
/** Sword parts from the glassworks. */
export const PARTS = { blade: ['a', 'b', 'c', 'd'], guard: ['a', 'b', 'c'], core: ['a', 'b', 'c', 'd'] } as const; export type PartKind = keyof typeof PARTS;
export const FIRST_PARTS = ['blade_a', 'blade_b', 'guard_a', 'core_a', 'core_b'], CORE_BOLT: Record<string, Family> = { a: 'fire', b: 'water', c: 'electricity', d: 'nature' }, FORGE_COST = 25;
export interface Ware { id: string; price: number; kind: 'part' | 'lure' | 'nectar' | 'seed' }
export const WARES: Ware[] = [{ id: 'blade_c', price: 40, kind: 'part' }, { id: 'lure', price: 8, kind: 'lure' }, { id: 'core_c', price: 45, kind: 'part' }, { id: 'nectar', price: 5, kind: 'nectar' }, { id: 'guard_b', price: 30, kind: 'part' }, { id: 'blade_d', price: 60, kind: 'part' }, { id: 'core_d', price: 45, kind: 'part' }, { id: 'guard_c', price: 35, kind: 'part' }];
/** Four wares a night: lures always, the rest take turns. */
export const waresOn = (day: number) => { const L = WARES.filter(w => w.kind === 'part'), n = L.length; return [WARES[1], WARES[3], L[(day * 2) % n], L[(day * 2 + 1) % n], L[(day * 2 + 3) % n]].filter((w, i, a) => a.indexOf(w) === i); };
export const SHIP_COST = 60, /** far more than anyone will ever weave; only guards the save */ WEAVE_MAX = 600, WEAVE_STEPS = 64, WEAVE_ELEMENTS = ['earth', 'air', 'water', 'fire'] as const;
export const RIDDLES = 8;
/** Meetings on the road. ride = on horseback only; near = needs this kind of place. */
export interface Meeting { id: string; when?: 'day' | 'night'; ride?: boolean; near?: 'shore' | 'road'; sky?: boolean }
export const MEETINGS: Meeting[] = [{ id: 'foal', when: 'day' }, { id: 'cart', near: 'road' }, { id: 'lantern', when: 'night' }, { id: 'riddle' }, { id: 'meteor', when: 'night' }, { id: 'painter', when: 'day' }, { id: 'rider', ride: true }, { id: 'wolves' }, { id: 'wisp', when: 'night' }, { id: 'whale', sky: true }, { id: 'feather' }, { id: 'box' }, { id: 'singing' }, { id: 'crates' }, { id: 'echo' }, { id: 'door' }, { id: 'ring', when: 'night' }, { id: 'scarecrow' }, { id: 'bottle', near: 'shore' }, { id: 'kite', when: 'day' }];
