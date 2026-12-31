import { BASE_PAY, CASES, CHANCE, CHANCE_MAX, GATES, GOALS, GUESTS, HELP, HOMES, JOBS, type Job, LOTS, ORE_MAX, ORE_PAY, ORES, PRIZE, PROS, PROS_MAX, type Quarter, QUARTER_MAX, QUARTERS, RESCUES, SHIFT, STAGE_AT, STAGES, TRAVELLERS, UPS, type Up, type Verdict, WANTED, type Ware, WARES } from '../data/settle';
/** How the town grows and what is under way in it. Pure logic, saved inside the open world. Nothing here can be lost or destroyed. */
export interface Task { id: string; hits: number[] }
export interface Settle {
  rise: number; stage: number; /** quarters still to be chosen */ owed: number; q: Record<Quarter, number>; /** hours of work left; 0 = it stands */ lots: Record<string, number>; folk: string[];
  taken: Record<string, number>; job: Task | null; jobs: number; /** next day for each kind of visitor */ next: { guest: number; trip: number; trial: number; cave: number };
  guest: Task | null; /** day on which each guest was helped */ helped: Record<string, number>; back: string[]; trip: string | null; tripped: string[];
  trial: { id: string; heard: string[]; found: number[]; cracked: boolean } | null; verdicts: Record<string, Verdict>; loser: { id: string; side: 'a' | 'b'; day: number } | null;
  hunt: { id: string; at: number } | null; calmed: string[]; cave: string | null; saved: string[];
  mine: { depth: number; crew: number[]; ore: number[]; part: number[]; dug: Record<string, number>; up: Record<Up, number>; /** stages reached in each goal of the miners */ goals?: Record<string, number>; /** goods ready on the shelf */ made?: Partial<Record<Ware, number>> }; gifts: Record<string, number>;
}
export const newSettle = (): Settle => ({ rise: 0, stage: 1, owed: 0, q: { craft: 0, trade: 0, nature: 0 }, lots: {}, folk: [], taken: {}, job: null, jobs: 0, next: { guest: 0, trip: 0, trial: 0, cave: 0 }, guest: null, helped: {}, back: [], trip: null, tripped: [], trial: null, verdicts: {}, loser: null, hunt: null, calmed: [], cave: null, saved: [], mine: { depth: 0, crew: [0, 0, 0, 0, 0, 0], ore: [0, 0, 0, 0, 0, 0], part: [0, 0, 0, 0, 0, 0], dug: {}, up: { town: 0, home: 0, ship: 0, sword: 0 } }, gifts: {} });
const num = (v: any): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0, strs = (v: any) => Array.isArray(v) && v.every((x: any) => typeof x === 'string'), nums = (v: any) => !!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every(num), six = (v: any) => Array.isArray(v) && v.length === ORES.length && v.every(num), within = (v: any, a: number, b: number) => num(v) && v >= a && v <= b, known = (L: { id: string }[], id: any) => L.some(x => x.id === id), task = (v: any, L: { id: string }[]) => v === null || (!!v && known(L, v.id) && Array.isArray(v.hits) && v.hits.every(num));
/** A save from before the deep halls has three kinds of stone; the new ones begin empty. */
export function widen(s: any) { const M = s?.mine; if (M) for (const k of ['crew', 'ore', 'part']) if (Array.isArray(M[k]) && M[k].length < ORES.length) while (M[k].length < ORES.length) M[k].push(0); return s; }
export const validSettle = (s: any): s is Settle => !!s && num(s.rise) && within(s.stage, 1, STAGES) && num(s.owed) && !!s.q && QUARTERS.every(k => within(s.q[k], 0, QUARTER_MAX)) && nums(s.lots) && Object.keys(s.lots).every(k => k in LOTS) && strs(s.folk) && nums(s.taken) && task(s.job, JOBS) && num(s.jobs) && nums(s.next) && ['guest', 'trip', 'trial', 'cave'].every(k => num(s.next[k])) && task(s.guest, GUESTS) && nums(s.helped) && strs(s.back) && (s.trip === null || known(TRAVELLERS, s.trip)) && strs(s.tripped)
  && (s.trial === null || (!!s.trial && known(CASES, s.trial.id) && strs(s.trial.heard) && Array.isArray(s.trial.found) && s.trial.found.every((i: any) => within(i, 0, 2)) && typeof s.trial.cracked === 'boolean')) && !!s.verdicts && Object.values(s.verdicts).every((v: any) => ['a', 'b', 'c'].includes(v)) && (s.loser === null || (!!s.loser && known(CASES, s.loser.id) && ['a', 'b'].includes(s.loser.side) && num(s.loser.day)))
  && (s.hunt === null || (!!s.hunt && known(WANTED, s.hunt.id) && num(s.hunt.at))) && strs(s.calmed) && (s.cave === null || known(RESCUES, s.cave)) && strs(s.saved) && !!s.mine && within(s.mine.depth, 0, GATES.length) && six(s.mine.crew) && six(s.mine.ore) && six(s.mine.part) && (s.mine.goals === undefined || nums(s.mine.goals)) && (s.mine.made === undefined || nums(s.mine.made)) && nums(s.mine.dug) && nums(s.mine.up) && ['town', 'home', 'ship', 'sword'].every(k => within(s.mine.up[k], 0, 3)) && nums(s.gifts);
// ---------------------------------------------------------------- growth
/** Buildings that come with a stage of the town, by the stage reached. */
export const WITH_STAGE: Record<number, string> = { 2: 'arch', 3: 'mine', 4: 'bridge', 5: 'monument', 6: 'theatre', 7: 'bathhouse', 8: 'guildhall', 9: 'stairtower' };
export const start = (s: Settle, lot: string) => { if (lot in s.lots || !(lot in LOTS)) return false; s.lots[lot] = LOTS[lot].hours; return true; };
export const stands = (s: Settle, lot: string) => s.lots[lot] === 0;
/** Every good deed counts. Returns the stage reached, or 0 when it stays the same. */
export function gain(s: Settle, n: number): number { s.rise += n; let up = 0; while (s.stage < STAGES && s.rise >= STAGE_AT[s.stage]) { s.stage++; if (QUARTERS.reduce((n, k) => n + s.q[k], s.owed) < QUARTERS.length * QUARTER_MAX) s.owed++; up = s.stage; const w = WITH_STAGE[s.stage]; if (w) start(s, w); } return up; }
export const toNext = (s: Settle) => (s.stage >= STAGES ? null : { have: s.rise - STAGE_AT[s.stage - 1], need: STAGE_AT[s.stage] - STAGE_AT[s.stage - 1] });
export function quarter(s: Settle, k: Quarter) { if (!s.owed || s.q[k] >= QUARTER_MAX) return false; s.owed--; s.q[k]++; return start(s, k + s.q[k]); }
export const nextHome = (s: Settle) => { for (let i = 0; i < HOMES; i++) if (!('h' + i in s.lots)) return start(s, 'h' + i) ? 'h' + i : null; return null; };
export const pace = (s: Settle) => 1 + .25 * s.q.craft + .25 * s.mine.up.town + (goalAt(s, 'tools') ? .25 : 0);
/** Stages reached towards a goal of the miners. */
export const goalAt = (s: Settle, id: string) => s.mine.goals?.[id] ?? 0;
export const goalCost = (s: Settle, id: string) => GOALS.find(g => g.id === id)!.stages[goalAt(s, id)] ?? null;
/** One more stage. Returns true when the whole goal is reached, null when it cannot be paid. */
export function advance(s: Settle, id: string): boolean | null { const g = GOALS.find(x => x.id === id)!, c = goalCost(s, id); if (!c || s.mine.depth < g.layer || !affords(s, c)) return null; take(s, c); (s.mine.goals ??= {})[id] = goalAt(s, id) + 1; return goalAt(s, id) >= g.stages.length; }
/** Miners by trade and where they work: 0 top first, 1 iron and star first, 2 the deep halls first. */
export const prosNow = (s: Settle) => (stands(s, 'mine') ? Math.min(PROS_MAX, PROS + s.mine.depth) : 0);
export function prosAt(s: Settle, way = 0): number[] { const o = ORES.map(() => 0), D = s.mine.depth, L = [[0, 1, 0, 2, 3, 4, 5], [1, 2, 1, 0, 3, 4, 5], [5, 4, 3, 5, 4, 3, 1]][way].filter(l => l <= D); if (!L.length) L.push(0); for (let i = 0; i < prosNow(s); i++) o[L[i % L.length]]++; return o; }
/** Hours pass: buildings rise and the miners fill their carts. Returns what was finished. */
export function pass(s: Settle, h: number, way = 0): string[] { const out: string[] = []; for (const k of Object.keys(s.lots)) if (s.lots[k] > 0) { s.lots[k] = Math.max(0, s.lots[k] - h * pace(s)); if (s.lots[k] < 1e-6) { s.lots[k] = 0; out.push(k); } } const M = s.mine, pros = prosAt(s, way); for (let i = 0; i < ORES.length; i++) if (M.crew[i] || pros[i]) { M.part[i] += h * 3 * (M.crew[i] + pros[i] / 2) / SHIFT; const n = Math.floor(M.part[i]); M.part[i] -= n; M.ore[i] = Math.min(ORE_MAX, M.ore[i] + n); } return out; }
// ---------------------------------------------------------------- offers
/** Three offers a day: one easy, one good, one bold. Quarters bring their own. */
export const offersOn = (s: Settle, day: number): Job[] => [0, 1, 2].map(tier => { const L = JOBS.filter(j => j.tier === tier && (!j.q || s.q[j.q] > 0)); return L[(day + tier * 2) % L.length]; });
export const jobTaken = (s: Settle, j: Job, day: number) => s.taken[j.id] === day;
export function takeJob(s: Settle, j: Job, day: number) { if (jobTaken(s, j, day)) return false; if (s.job) delete s.taken[s.job.id]; s.taken = { ...Object.fromEntries(Object.entries(s.taken).filter(([, d]) => d === day)), [j.id]: day }; s.job = { id: j.id, hits: [] }; return true; }
export interface Help { gear: boolean; horse: boolean; pro: boolean; craft: number }
/** The exact chance that is shown and used. */
export const chance = (j: Job, h: Help) => Math.min(CHANCE_MAX, CHANCE[j.tier] + (h.gear ? HELP.gear : 0) + (h.horse ? HELP.horse : 0) + (h.pro ? HELP.pro : 0) + h.craft * HELP.craft);
export const jobDone = (s: Settle) => { const j = JOBS.find(x => x.id === s.job?.id); return !!j && s.job!.hits.length >= j.n; };
/** r in 0..1. The basic reward is always paid; luck only ever adds to it. */
export function settleJob(s: Settle, h: Help, r: number) { const j = JOBS.find(x => x.id === s.job?.id); if (!j || !jobDone(s)) return null; const won = r * 100 < chance(j, h); s.job = null; s.jobs++; return { j, won, pay: BASE_PAY[j.tier] + (won ? PRIZE[j.tier] : 0), rare: won && j.tier === 2 }; }
export const hitTask = (T: Task | null, i: number, n: number) => { if (!T || T.hits.includes(i) || i < 0 || i >= n) return false; T.hits.push(i); return true; };
// ---------------------------------------------------------------- people
export const settleIn = (s: Settle, id: string) => { if (!s.folk.includes(id)) s.folk.push(id); };
export const GUEST_GAP = 1, RETURN_AFTER = 3;
/** Who is at the inn: someone new, or someone who was helped and comes back. */
export function visitor(s: Settle, day: number): { id: string; back: boolean } | null { const r = GUESTS.find(g => s.helped[g.id] !== undefined && !s.back.includes(g.id) && day >= s.helped[g.id] + RETURN_AFTER); if (r) return { id: r.id, back: true }; const n = GUESTS.find(g => s.helped[g.id] === undefined); return n ? { id: n.id, back: false } : null; }
export const nextTrip = (s: Settle) => TRAVELLERS.find(x => !s.tripped.includes(x.id)) ?? null;
export const nextCave = (s: Settle) => RESCUES.find(x => !s.saved.includes(x.id)) ?? null;
export const nextCase = (s: Settle) => CASES.find(c => !(c.id in s.verdicts)) ?? null;
export const canJoin = (s: Settle) => !!s.trial && s.trial.found.length === 3 && s.trial.cracked;
export const canJudge = (s: Settle) => !!s.trial && s.trial.heard.includes('a') && s.trial.heard.includes('b');
/** A verdict always brings something new to the town. The one who leaves comes back later. */
export function judge(s: Settle, v: Verdict, day: number) { const T = s.trial, c = CASES.find(x => x.id === T?.id); if (!c || !T || !canJudge(s) || (v === 'c' && !canJoin(s))) return null; s.verdicts[c.id] = v; s.trial = null; s.next.trial = day + 3; start(s, c.work); s.loser = v === 'c' ? null : { id: c.id, side: v === 'a' ? 'b' : 'a', day: day + 2 }; return { c, fair: v === 'c' || v === c.truth, pay: v === 'c' ? 34 : v === c.truth ? 26 : 16 }; }
// ---------------------------------------------------------------- mine
export const affords = (s: Settle, c: readonly number[]) => c.every((n, i) => s.mine.ore[i] >= n);
const take = (s: Settle, c: readonly number[]) => c.forEach((n, i) => (s.mine.ore[i] -= n));
export const upCost = (s: Settle, k: Up) => UPS[k][s.mine.up[k]] ?? null;
export function upgrade(s: Settle, k: Up) { const c = upCost(s, k); if (!c || !affords(s, c)) return false; take(s, c); s.mine.up[k]++; return true; }
export function deepen(s: Settle) { const g = GATES[s.mine.depth]; if (!g || !affords(s, g.cost)) return false; take(s, g.cost); s.mine.depth++; return true; }
/** How many townspeople may work below at once. */
export const crewMax = (s: Settle) => Math.min(s.folk.length, 4 + 2 * s.q.craft), crewNow = (s: Settle) => s.mine.crew.reduce((a, b) => a + b, 0);
export function assign(s: Settle, layer: number, n: number) { if (layer < 0 || layer > s.mine.depth) return false; const rest = crewNow(s) - s.mine.crew[layer]; if (n < 0 || rest + n > crewMax(s)) return false; s.mine.crew[layer] = n; return true; }
/** One vein broken. It closes again behind the pick, so there is always more; the first of the day is the richest, better tools and a steady rhythm bring more. */
export const dig = (s: Settle, vein: number, layer: number, day: number, streak = 0) => { const first = s.mine.dug[vein] !== day; s.mine.dug[vein] = day; const n = 3 + (goalAt(s, 'tools') ? 2 : 0) + Math.min(3, Math.floor(streak / 2)) + (first ? 3 : 0); s.mine.ore[layer] = Math.min(ORE_MAX, s.mine.ore[layer] + n); return n; };
export const madeOf = (s: Settle, w: Ware) => s.mine.made?.[w] ?? 0;
/** How many the store has material for. */
export const canMake = (s: Settle, w: Ware) => Math.min(999, ...WARES.find(x => x.id === w)!.from.flatMap((n, i) => (n ? [Math.floor(s.mine.ore[i] / n)] : [])));
export function make(s: Settle, w: Ware, n: number) { n = Math.min(n, canMake(s, w)); if (n < 1) return 0; WARES.find(x => x.id === w)!.from.forEach((c, i) => (s.mine.ore[i] -= c * n)); (s.mine.made ??= {})[w] = madeOf(s, w) + n; return n; }
/** Sells everything of one kind and says what it brought. Raw finds go in tens. */
export function sell(s: Settle, what: Ware | number) { if (typeof what === 'number') { const n = Math.floor(s.mine.ore[what] / 10); s.mine.ore[what] -= n * 10; return n * ORE_PAY[what]; } const n = madeOf(s, what); if (n) s.mine.made![what] = 0; return n * WARES.find(x => x.id === what)!.pay; }
