/** Dinner with a neighbour: every house has one dish of its own, and the recipe goes home with the guest. Pure data; words live in the dictionary under the same ids. */
export interface Recipe { id: string; icon: string; /** what the dish does once it is cooked at home */ gives: 'tea' | 'soup' | 'nectar' | 'lure' | 'shards'; /** hours it lasts, or how many */ n: number }
export const RECIPES: Recipe[] = [
  { id: 'r0', icon: 'leaf', gives: 'soup', n: 16 }, { id: 'r1', icon: 'water', gives: 'tea', n: 16 }, { id: 'r2', icon: 'nectar', gives: 'nectar', n: 2 }, { id: 'r3', icon: 'fire', gives: 'soup', n: 24 },
  { id: 'r4', icon: 'fish', gives: 'lure', n: 2 }, { id: 'r5', icon: 'gem', gives: 'shards', n: 8 }, { id: 'r6', icon: 'water', gives: 'tea', n: 24 }, { id: 'r7', icon: 'nectar', gives: 'nectar', n: 3 }];
export const recipe = (id: string) => RECIPES.find(r => r.id === id);
/** Days between two invitations, the hours of an evening, and how close a neighbour is before they invite. */
export const DINNER = { every: 3, from: 15, to: 22, hearts: 1 }, TOASTS = ['village', 'house', 'sky'] as const;
/** Where the table stands in the small room, and who sits where: along, across, facing. */
export const LAID = { x: 1.35, z: .1 }, SEATS: [number, number, number][] = [[-.15, .92, Math.PI], [-.15, -.92, 0], [-.98, -.92, .3]];
