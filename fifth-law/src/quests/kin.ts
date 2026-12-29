import { BOARD, BOND_AT, BOND_TOP, ENVOYS, type Envoy, FAIR, type Good, GOODS, HOME, LEAVES, PACTS, type Quarter, QUARTER_GOODS, QUARTER_MAX, QUARTERS, ROW, RUN, TWINS } from '../data/kin';
/** The friendship of the twin towns. Pure logic, one optional block of the save. Nothing in it ever goes down by itself. */
export type Trial = 'run' | 'board' | 'row'; export const TRIALS: Trial[] = ['run', 'board', 'row'], TRIAL_OF: Record<Trial, Quarter> = { run: 'crown', board: 'root', row: 'bloom' };
export interface Kin { bond: number; /** bread and salt are in the bag */ bread: boolean; /** has sat at the fire */ met: boolean; goods: Record<Good, number>; grown: Record<Quarter, number>; leaves: string[]; /** pages whose question was answered well */ wise: string[]; won: Record<Trial, number>; best: number; /** last day of each once-a-day thing */ day: Record<string, number>; pacts: Record<string, string>; envoy: Envoy | null; twin: { e: boolean; v: boolean }; fairs: number; home: string[]; /** what the cart on the road brings back */ back: Good | null }
export const newKin = (): Kin => ({ bond: 0, bread: false, met: false, goods: { seed: 0, resin: 0, wood: 0 }, grown: { crown: 0, root: 0, bloom: 0 }, leaves: [], wise: [], won: { run: 0, board: 0, row: 0 }, best: 0, day: {}, pacts: {}, envoy: null, twin: { e: false, v: false }, fairs: 0, home: [], back: null });
const num = (v: any) => typeof v === 'number' && Number.isFinite(v) && v >= 0, obj = (v: any) => !!v && typeof v === 'object' && !Array.isArray(v), all = (v: any, K: readonly string[], max = 1e6) => obj(v) && K.every(k => num(v[k]) && v[k] <= max), leaf = (v: any) => Array.isArray(v) && v.every((x: any) => LEAVES.some(l => l.id === x));
export const validKin = (k: any): k is Kin => obj(k) && num(k.bond) && typeof k.bread === 'boolean' && typeof k.met === 'boolean' && all(k.goods, GOODS) && all(k.grown, QUARTERS, QUARTER_MAX) && leaf(k.leaves) && leaf(k.wise) && all(k.won, TRIALS, 3) && num(k.best) && obj(k.day) && Object.values(k.day).every(num) && obj(k.pacts) && Object.entries(k.pacts).every(([a, b]) => PACTS.some(p => p.id === a && p.ways.includes(b as string))) && (k.envoy === null || ENVOYS.includes(k.envoy)) && obj(k.twin) && typeof k.twin.e === 'boolean' && typeof k.twin.v === 'boolean' && num(k.fairs) && Array.isArray(k.home) && k.home.every((h: any) => HOME.some(x => x.id === h)) && (k.back === null || GOODS.includes(k.back));
// ---------------------------------------------------------------- friendship
export const step = (k: Kin) => { let l = 0; while (l < BOND_TOP && k.bond >= BOND_AT[l + 1]) l++; return l; };
/** Adds friendship. Returns the new step when one has just opened, otherwise 0. */
export const warm = (k: Kin, n: number) => { const a = step(k); k.bond += n; const b = step(k); return b > a ? b : 0; };
/** True once a day for each kind of thing. */
export const once = (k: Kin, id: string, day: number) => { if ((k.day[id] ?? 0) >= day) return false; k.day[id] = day; return true; };
export const today = (k: Kin, id: string, day: number) => (k.day[id] ?? 0) >= day;
export const give = (k: Kin, g: Good, n: number) => { k.goods[g] = Math.min(99, k.goods[g] + n); };
// ---------------------------------------------------------------- the ritual
/** Sitting down at the fire with bread and salt. Good manners bring a present; a slip only brings laughter. */
export const share = (k: Kin, manners: number) => { if (k.met || !k.bread) return 0; k.met = true; k.bread = false; for (let i = 0; i < manners; i++) give(k, GOODS[i % 3], 1); return warm(k, 2); };
// ---------------------------------------------------------------- growing the quarters
export type Cost = Record<Good, number>;
export const price = (k: Kin, q: Quarter): Cost | null => { const l = k.grown[q]; if (l >= QUARTER_MAX) return null; const [a, b] = QUARTER_GOODS[q], c: Cost = { seed: 0, resin: 0, wood: 0 }, less = k.envoy === 'builder' ? 1 : 0; c[a] = Math.max(1, l + 2 - less); c[b] = l + 1; return c; };
export const can = (k: Kin, c: Cost | null) => !!c && GOODS.every(g => k.goods[g] >= c[g]);
const pay = (k: Kin, c: Cost) => { for (const g of GOODS) k.goods[g] -= c[g]; };
/** The third step of a quarter waits for the council, the fourth for the ring of the twins. */
export const allowed = (k: Kin, q: Quarter) => step(k) >= [2, 2, 3, 4][Math.min(3, k.grown[q])];
export const grow = (k: Kin, q: Quarter) => { const c = price(k, q); if (!c || !allowed(k, q) || !can(k, c)) return false; pay(k, c); k.grown[q]++; return true; };
/** What the town is turning into: the quarter that leads, or an even mix. */
export const nature = (k: Kin): Quarter | 'mixed' => { const L = [...QUARTERS].sort((a, b) => k.grown[b] - k.grown[a]); return k.grown[L[0]] > k.grown[L[1]] ? L[0] : 'mixed'; };
export const total = (k: Kin) => QUARTERS.reduce((n, q) => n + k.grown[q], 0);
// ---------------------------------------------------------------- the two-way market
/** Forest goods in a returning cart. */
export const load = (k: Kin, cart: number) => { const g = k.back; k.back = null; if (!g) return null; const n = 3 + cart + (k.envoy === 'trader' ? 2 : 0) + (k.grown.root >= 3 ? 1 : 0); give(k, g, n); return { g, n }; };
export const BUY = 12;
/** Small daily presents of the quarters that already stand. */
export const cellar = (k: Kin, day: number) => { if (k.grown.root < 2 || !once(k, 'cellar', day)) return null; const g = [...GOODS].sort((a, b) => k.goods[a] - k.goods[b])[0]; give(k, g, 2); return g; };
export const plant = (k: Kin, id: string) => { const h = HOME.find(x => x.id === id); if (!h || k.home.includes(id) || k.goods[h.good] < h.n) return false; k.goods[h.good] -= h.n; k.home.push(id); return true; };
// ---------------------------------------------------------------- the book
export const open = (k: Kin, l: (typeof LEAVES)[number]) => !l.q || k.grown[l.q] >= (l.level ?? 1);
export const read = (k: Kin, id: string) => { if (k.leaves.includes(id) || !LEAVES.some(l => l.id === id)) return false; k.leaves.push(id); return true; };
/** One question a day, only about something the founder has already seen. */
export const question = (k: Kin, day: number) => { if (today(k, 'quiz', day)) return null; const L = k.leaves.filter(x => !k.wise.includes(x)); return L.length ? L[(day * 7) % L.length] : null; };
export const reply = (k: Kin, id: string, right: boolean, day: number) => { if (!once(k, 'quiz', day)) return false; if (right && !k.wise.includes(id)) k.wise.push(id); return right; };
// ---------------------------------------------------------------- pacts, envoy, ring, fair
export const pact = (k: Kin, day: number) => (step(k) < 3 || today(k, 'pact', day) ? null : PACTS.find(p => !k.pacts[p.id]) ?? null);
export const agree = (k: Kin, id: string, way: string, day: number) => { if (k.pacts[id] || !PACTS.some(p => p.id === id && p.ways.includes(way))) return false; k.pacts[id] = way; k.day.pact = day; return true; };
export const ring = (k: Kin) => k.twin.e && k.twin.v;
export const raiseV = (k: Kin) => { if (step(k) < 4 || k.twin.v || k.goods.wood < TWINS.v.wood) return false; k.goods.wood -= TWINS.v.wood; k.twin.v = true; return true; };
export const fairOn = (k: Kin, day: number, hour: number) => ring(k) && hour >= FAIR.from && hour < FAIR.to && (k.fairs === 0 || day - (k.day.fair ?? 0) >= FAIR.every || k.day.fair === day);
export const dance = (k: Kin, day: number) => { if (today(k, 'fair', day)) return false; k.day.fair = day; k.fairs++; return true; };
// ---------------------------------------------------------------- trials
/** A trial was finished at this grade, 1 to 3. First time at a grade pays in full; later wins once a day. */
export const win = (k: Kin, w: Trial, grade: number, day: number) => { const up = Math.max(0, grade - k.won[w]); if (up) k.won[w] = grade; const again = !up && once(k, 'again_' + w, day); if (up) k.day['again_' + w] = day; const g = QUARTER_GOODS[TRIAL_OF[w]][0], n = up ? up * 3 : again ? 1 : 0; if (n) give(k, g, n); return { up, g, n }; };
export const grade = (sec: number, decks: number) => (sec <= RUN.gold * decks ? 3 : sec <= RUN.silver * decks ? 2 : sec <= RUN.bronze * decks ? 1 : 0);
export type Rng = () => number;
/** The board: arms of every tile as bits (1 = +z, 2 = +x, 4 = −z, 8 = −x). One connected tree of roots, then every tile is turned at random. */
export function board(n: number, r: Rng): { n: number; src: number; arms: number[] } {
  const arms = new Array(n * n).fill(0), src = (n >> 1) * n + (n >> 1), seen = new Set([src]), D = [[0, 1], [1, 0], [0, -1], [-1, 0]]; const edge: [number, number, number][] = [], push = (c: number) => { const x = c % n, z = (c / n) | 0; D.forEach(([a, b], d) => { const u = x + a, v = z + b; if (u >= 0 && v >= 0 && u < n && v < n) edge.push([c, v * n + u, d]); }); }; push(src);
  while (seen.size < n * n) { const i = Math.floor(r() * edge.length) % edge.length, [a, b, d] = edge.splice(i, 1)[0]; if (seen.has(b)) continue; seen.add(b); arms[a] |= 1 << d; arms[b] |= 1 << ((d + 2) % 4); push(b); }
  const o = { n, src, arms }; do for (let i = 0; i < arms.length; i++) { const k = Math.floor(r() * 4) % 4; for (let j = 0; j < k; j++) arms[i] = spin(arms[i]); } while (solved(o)); return o;
}
export const spin = (a: number) => ((a << 1) | (a >> 3)) & 15;
/** Tiles that the light of the spring reaches. */
export function lit(b: { n: number; src: number; arms: number[] }): boolean[] { const { n, arms } = b, on = new Array(n * n).fill(false), Q = [b.src], D = [[0, 1], [1, 0], [0, -1], [-1, 0]]; on[b.src] = true; while (Q.length) { const c = Q.pop()!, x = c % n, z = (c / n) | 0; D.forEach(([a, e], d) => { const u = x + a, v = z + e; if (!(arms[c] & (1 << d)) || u < 0 || v < 0 || u >= n || v >= n) return; const q = v * n + u; if (!on[q] && arms[q] & (1 << ((d + 2) % 4))) { on[q] = true; Q.push(q); } }); } return on; }
export const solved = (b: { n: number; src: number; arms: number[] }) => lit(b).every(Boolean);
export const boardFor = (k: Kin, r: Rng) => board(BOARD.sizes[Math.min(2, k.won.board)], r);
/** Shape and quarter turns of a tile, for drawing: base shapes point as in the asset file. */
export const SHAPES: Record<string, number> = { end: 1, line: 5, bend: 3, tee: 11, cross: 15 };
export const shape = (a: number): [string, number] => { for (const [k, v] of Object.entries(SHAPES)) { let q = v; for (let i = 0; i < 4; i++) { if (q === a) return [k, i]; q = spin(q); } } return ['cross', 0]; };
// ---- the row of flowers ----
export type Clue = { k: 'near' | 'far' | 'before' | 'gap' | 'edge' | 'not'; a: number; b: number };
const true_ = (c: Clue, p: number[]) => { const a = p.indexOf(c.a), b = p.indexOf(c.b), d = Math.abs(a - b); return c.k === 'near' ? d === 1 : c.k === 'far' ? d > 1 : c.k === 'before' ? a < b : c.k === 'gap' ? d === 2 : c.k === 'edge' ? a === 0 || a === p.length - 1 : a !== c.b; };
export const holds = (C: Clue[], p: number[]) => C.every(c => true_(c, p));
export const perms = (L: number[]): number[][] => (L.length < 2 ? [L] : L.flatMap((x, i) => perms([...L.slice(0, i), ...L.slice(i + 1)]).map(p => [x, ...p])));
/** A hidden order and just enough true hints for exactly one answer. Every hint is needed. */
export function row(n: number, r: Rng): { now: number[]; clues: Clue[] } {
  const L = Array.from({ length: n }, (_, i) => i), mix = (q: any[]) => { for (let i = q.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)) % (i + 1); [q[i], q[j]] = [q[j], q[i]]; } return q; }, key: number[] = mix([...L]), P = perms(L), pool: Clue[] = []; for (const a of L) { pool.push({ k: 'edge', a, b: -1 }); for (const b of L) if (a !== b) { pool.push({ k: 'before', a, b }); if (a < b) pool.push({ k: 'near', a, b }, { k: 'far', a, b }, { k: 'gap', a, b }); } for (const b of L) pool.push({ k: 'not', a, b }); }
  let left = P, C: Clue[] = [], T: Clue[] = mix(pool.filter(c => true_(c, key))); while (left.length > 1) { const best = T.slice(0, 7).map(c => ({ c, q: left.filter(p => true_(c, p)) })).sort((x, y) => x.q.length - y.q.length)[0]; T = mix(T.filter(c => c !== best.c)); if (best.q.length < left.length) { left = best.q; C.push(best.c); } } for (const c of [...C]) { const D = C.filter(x => x !== c); if (P.filter(p => holds(D, p)).length === 1) C = D; }
  let now = mix([...L]); while (holds(C, now)) now = mix([...L]); return { now, clues: C };
}
export const rowFor = (k: Kin, r: Rng) => row(ROW.sizes[Math.min(2, k.won.row)], r);
