import { AMOUNTS, GOODS, type Good, ORDER_MAX, OUT, SOURCES, WAGONS } from '../data/orders';
/** Orders of the founder to the teams: bring this much, with so many carts, by ship, or make it here. The order of the list is the order of the work. Pure; one optional block of the save. */
export type By = 'carts' | 'ship' | 'team'; export const BYS: By[] = ['carts', 'ship', 'team'];
export interface Order { id: number; good: Good; /** wanted, and already in the store */ n: number; got: number; by: By; carts: number; /** carts or ships on the way */ out: number; /** hours until they are back */ left: number; ship?: string; held: boolean; /** called off while something was still on the way */ end?: true }
export interface Orders { list: Order[]; n: number }
export const newOrders = (): Orders => ({ list: [], n: 1 });
const num = (v: any): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
export const validOrders = (o: any): o is Orders => !!o && typeof o === 'object' && num(o.n) && Array.isArray(o.list) && o.list.length <= ORDER_MAX && o.list.every((q: any) => !!q && num(q.id) && GOODS.includes(q.good) && num(q.n) && q.n > 0 && q.n <= 200 && num(q.got) && BYS.includes(q.by) && [1, 2, 3].includes(q.carts) && num(q.out) && q.out <= WAGONS && num(q.left) && typeof q.held === 'boolean' && (q.ship === undefined || typeof q.ship === 'string') && (q.end === undefined || q.end === true)) && o.list.reduce((s: number, q: any) => s + (q.by === 'carts' ? q.out : 0), 0) <= WAGONS;
export function order(o: Orders, good: Good, n: number, by: By, carts = 1): Order | null { if (o.list.length >= ORDER_MAX || !AMOUNTS.includes(n)) return null; const q: Order = { id: o.n++, good, n, got: 0, by, carts: Math.max(1, Math.min(WAGONS, carts)), out: 0, left: 0, held: false }; o.list.push(q); return q; }
export const find = (o: Orders, id: number) => o.list.find(q => q.id === id) ?? null;
export function first(o: Orders, id: number) { const q = find(o, id); if (!q) return false; o.list.splice(o.list.indexOf(q), 1); o.list.unshift(q); return true; }
/** Not after all. Whoever is on the way still brings what is already loaded. */
export function cancel(o: Orders, id: number) { const q = find(o, id); if (!q) return false; if (!q.out) o.list.splice(o.list.indexOf(q), 1); else q.end = true; return true; }
export const onRoad = (o: Orders) => o.list.reduce((s, q) => s + (q.by === 'carts' ? q.out : 0), 0);
export type State = 'road' | 'sea' | 'make' | 'held' | 'full' | 'queue' | 'night' | 'rest' | 'noship';
export interface Village { hour: number; /** wagons the founder has taken */ taken: number; room: (g: Good) => number; put: (g: Good, n: number) => void; /** hands of the team; 0 while it rests */ hands: (team: string) => number; /** sends a ship that is home; its id */ sail: (g: Good) => string | null; /** what a ship brought, once it is home again */ landed: (ship: string) => number | null }
const day = (h: number) => h >= OUT.from && h < OUT.to;
/** Why an order stands still, or how it goes on. */
export function state(o: Orders, q: Order, v: Village): State { if (q.out) return q.by === 'ship' ? 'sea' : 'road'; if (q.held) return 'held'; if (v.room(q.good) < 1) return 'full'; if (q.by === 'team') return v.hands(SOURCES[q.good].team) ? (day(v.hour) ? 'make' : 'night') : 'rest'; if (q.by === 'ship') return 'noship'; return !day(v.hour) ? 'night' : 'queue'; }
/** Hours pass. */
export function pass(o: Orders, h: number, v: Village): { k: 'came' | 'done'; good: Good; n: number }[] {
  const news: { k: 'came' | 'done'; good: Good; n: number }[] = [], put = (q: Order, n: number) => { const k = Math.min(n, Math.max(0, q.n - q.got), Math.max(0, Math.floor(v.room(q.good)))); q.got += k; if (k) { v.put(q.good, k); news.push({ k: 'came', good: q.good, n: k }); } };
  for (let t = 0; t < h - 1e-9;) {
    const d = Math.min(.5, h - t), clock = (((v.hour - h + t) % 24) + 24) % 24; t += d;
    for (const q of [...o.list]) {
      const S = SOURCES[q.good]; if (q.out) { if (q.by === 'ship') { const n = v.landed(q.ship ?? ''); if (n === null) continue; q.got += n; q.out = 0; q.ship = undefined; news.push({ k: 'came', good: q.good, n }); } else { q.left -= d; if (q.left > 1e-9) continue; const n = q.out; q.out = 0; q.left = 0; put(q, n * S.per); } }
      else if (!q.held && q.got < q.n) {
        if (q.by === 'team') { const f = v.hands(S.team); if (f && day(clock) && v.room(q.good) >= 1) { q.left += d * (.3 + .12 * Math.min(4, f)); if (q.left >= 1) { const n = Math.floor(q.left); q.left -= n; put(q, n); } } }
        else if (q.by === 'ship') { const s = v.sail(q.good); if (s) { q.ship = s; q.out = 1; } }
        else if (day(clock) && v.room(q.good) >= 1) { // whoever stands first in the list also gets the wagons that come home from the others
          const i = o.list.indexOf(q), need = (x: Order) => Math.min(x.carts, Math.ceil((x.n - x.got) / SOURCES[x.good].per)), C = o.list.filter(x => x.by === 'carts'), owed = C.filter(x => o.list.indexOf(x) < i && !x.out && !x.held && !x.end && v.room(x.good) >= 1).reduce((k, x) => k + need(x), 0), after = C.filter(x => o.list.indexOf(x) > i).reduce((k, x) => k + x.out, 0), n = Math.min(need(q), WAGONS - v.taken - onRoad(o) - owed); if (n > 0 && (n === need(q) || !after)) { q.out = n; q.left = S.hours; } }
      }
      if (!q.out && (q.end || q.got >= q.n)) { o.list.splice(o.list.indexOf(q), 1); if (!q.end) news.push({ k: 'done', good: q.good, n: q.got }); }
    }
  }
  return news;
}
