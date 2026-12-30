/** What the founder has decided to do: one task that is shown now, and tasks of the founder's own. No knowledge of the screen. */
export const OWN = { go: 1, wood: 10, stone: 10, light: 100, pieces: 20, fly: 2000, homes: 1, calm: 1, fish: 1 } as const, OWN_MAX = 6;
export type OwnKind = keyof typeof OWN;
export interface Own { id: number; k: OwnKind; from: number; to: number; /** a place of the world */ p?: string }
export interface Agenda { track: string | null; own: Own[]; n: number; /** day of the last thanks */ day: number }
export const newAgenda = (): Agenda => ({ track: null, own: [], n: 1, day: -1 });
const num = (v: any) => typeof v === 'number' && Number.isFinite(v);
export const validAgenda = (a: any): a is Agenda => !!a && typeof a === 'object' && (a.track === null || typeof a.track === 'string') && num(a.n) && num(a.day) && Array.isArray(a.own) && a.own.length <= OWN_MAX && a.own.every((o: any) => !!o && num(o.id) && o.id < a.n && o.k in OWN && num(o.from) && num(o.to) && (o.p === undefined ? o.k !== 'go' : typeof o.p === 'string'));
/** now: how much there is of it; top: the most there can be. */
export function decide(a: Agenda, k: OwnKind, now: number, top = Infinity, p?: string): Own | null {
  if (a.own.length >= OWN_MAX || (k === 'go' ? !p || a.own.some(o => o.p === p) : a.own.some(o => o.k === k))) return null; const to = k === 'go' ? 1 : Math.min(top, now + OWN[k]); if (k !== 'go' && to <= now) return null;
  const o: Own = { id: a.n++, k, from: k === 'go' ? 0 : now, to, ...(p ? { p } : {}) }; a.own.push(o); a.track = 'own:' + o.id; return o;
}
export const forget = (a: Agenda, id: number) => { a.own = a.own.filter(o => o.id !== id); if (a.track === 'own:' + id) a.track = null; };
/** Everything that has been reached leaves the list. The first of the day also counts for the town. */
export function reached(a: Agenda, now: (o: Own) => number, day: number): { done: Own[]; thanks: boolean } { const done = a.own.filter(o => now(o) >= o.to); for (const o of done) forget(a, o.id); const thanks = !!done.length && a.day !== day; if (thanks) a.day = day; return { done, thanks }; }
