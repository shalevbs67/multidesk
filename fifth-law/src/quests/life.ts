import { type Colour, COLOURS, CROW_GIFTS, type CrowGift, DIVE_N, type End, ENDS, FILL, type Gear, GEAR, GRID, HERD, INKS, LETTERS, type Letter, LOG_N, MAIL_MAX, MATES, PASSENGERS, PORT, SADDLES, STENCILS, TOKENS, type Turn, TURNS, type Ware, WARES, WINGS } from '../data/life';
/** The quiet life around the town: crows, otters, a bower, beavers, the great crossing, expeditions, the dragon workshop, the harbour and the letters. Pure logic, saved inside the open world. Nothing here runs out, spoils or punishes an absence. */
export interface Look { saddle: string; wing: string; /** 16 by 12 cells of dots and hashes */ stencil: string; ink: string; /** where it is painted */ on: 'wings' | 'sides' }
export interface Trek { team: [string, string]; gear: Gear; leg: number; /** hits of the event on this leg */ hits: number[]; /** the event of this leg is behind them */ met: boolean; camp: boolean; good: number }
export interface Life {
  crows: { trust: number; fed: number; gifts: number; /** lies in the bowl, waiting */ bowl: CrowGift | null; buttons: number; beads: number; key: number; cakes: number };
  otter: { /** 0 lost, 1 in the founder's hand, 2 returned */ stone: number; day: number; hits: number[]; pearls: number }; bower: { colour: number; hits: number[]; next: number; done: number }; pond: { logs: number; /** which logs were brought */ got: number[]; /** hours still needed */ left: number };
  herd: { next: number; rides: number; seen: number }; trek: Trek | null; treks: string[]; looks: Record<string, Look>; own: string[]; port: { met: string[]; bought: string[]; week: number }; mail: { box: string[]; read: string[]; day: number };
}
export const newLook = (): Look => ({ saddle: 'plain', wing: 'plain', stencil: '', ink: 'gold', on: 'wings' });
export const newLife = (day = 1): Life => ({ crows: { trust: 0, fed: 0, gifts: 0, bowl: null, buttons: 0, beads: 0, key: 0, cakes: 0 }, otter: { stone: 0, day: 0, hits: [], pearls: 0 }, bower: { colour: 0, hits: [], next: 0, done: 0 }, pond: { logs: 0, got: [], left: -1 }, herd: { next: day + 1, rides: 0, seen: 0 }, trek: null, treks: [], looks: {}, own: [], port: { met: [], bought: [], week: -1 }, mail: { box: [], read: [], day: 0 } });
const num = (v: any) => typeof v === 'number' && Number.isFinite(v), within = (v: any, a: number, b: number) => num(v) && v >= a && v <= b, strs = (v: any) => Array.isArray(v) && v.every((x: any) => typeof x === 'string'), ids = (v: any, n: number) => Array.isArray(v) && v.length <= n && v.every((x: any) => Number.isInteger(x) && x >= 0 && x < n);
export const validBits = (s: any): s is string => s === '' || (typeof s === 'string' && s.length === GRID.w * GRID.h && /^[.#]+$/.test(s));
const look = (l: any) => !!l && SADDLES.some(x => x.id === l.saddle) && WINGS.some(x => x.id === l.wing) && INKS.some(x => x.id === l.ink) && ['wings', 'sides'].includes(l.on) && validBits(l.stencil);
const trek = (q: any) => q === null || (!!q && Array.isArray(q.team) && q.team.length === 2 && q.team[0] !== q.team[1] && q.team.every((x: any) => MATES.some(y => y.id === x)) && GEAR.includes(q.gear) && within(q.leg, 0, 2) && ids(q.hits, 9) && typeof q.met === 'boolean' && typeof q.camp === 'boolean' && num(q.good));
export const validLife = (l: any): l is Life => !!l && !!l.crows && ['trust', 'fed', 'gifts', 'buttons', 'beads', 'key', 'cakes'].every(k => within(l.crows[k], 0, 1e6)) && (l.crows.bowl === null || CROW_GIFTS.includes(l.crows.bowl)) && !!l.otter && within(l.otter.stone, 0, 2) && num(l.otter.day) && ids(l.otter.hits, 6) && within(l.otter.pearls, 0, 1e6) && !!l.bower && within(l.bower.colour, 0, COLOURS.length - 1) && ids(l.bower.hits, TOKENS.length) && num(l.bower.next) && within(l.bower.done, 0, 1e6)
  && !!l.pond && within(l.pond.logs, 0, LOG_N) && ids(l.pond.got, LOG_N) && num(l.pond.left) && !!l.herd && num(l.herd.next) && within(l.herd.rides, 0, 1e6) && num(l.herd.seen) && trek(l.trek) && strs(l.treks) && !!l.looks && typeof l.looks === 'object' && Object.values(l.looks).every(look) && strs(l.own) && !!l.port && strs(l.port.met) && strs(l.port.bought) && num(l.port.week) && !!l.mail && strs(l.mail.box) && strs(l.mail.read) && [...l.mail.box, ...l.mail.read].every((x: string) => LETTERS.some(q => q.id === x)) && num(l.mail.day);
// ---------------------------------------------------------------- crows
export const canFeed = (l: Life, day: number) => l.crows.fed !== day;
/** A meal, and a gift for the next morning. A cake from the harbour brings one at once. */
export function feed(l: Life, day: number, cake = false) { const c = l.crows; if (!cake && !canFeed(l, day)) return false; if (cake) { if (!c.cakes) return false; c.cakes--; } else c.fed = day; c.trust++; if (cake && !c.bowl) c.bowl = CROW_GIFTS[c.gifts++ % CROW_GIFTS.length]; return true; }
/** Morning: whoever was fed leaves something in the bowl. An older gift simply stays there. */
export function dawn(l: Life, day: number) { const c = l.crows; if (c.fed && c.fed < day && !c.bowl && c.trust > c.gifts) { c.bowl = CROW_GIFTS[c.gifts++ % CROW_GIFTS.length]; return true; } return false; }
export function takeGift(l: Life): CrowGift | null { const c = l.crows, g = c.bowl; if (!g) return null; c.bowl = null; if (g === 'button') c.buttons++; else if (g === 'bead') c.beads++; else c.key = 1; return g; }
export const trinkets = (l: Life) => l.crows.buttons + l.crows.beads;
export function payTrinkets(l: Life, n: number) { if (trinkets(l) < n) return false; const b = Math.min(n, l.crows.buttons); l.crows.buttons -= b; l.crows.beads -= n - b; return true; }
// ---------------------------------------------------------------- otter, bower, beavers
export const canDive = (l: Life, day: number) => l.otter.stone === 2 && l.otter.day !== day;
export function mussel(l: Life, i: number, day: number) { const o = l.otter; if (o.hits.includes(i) || o.hits.length >= DIVE_N) return 0; o.hits.push(i); if (o.hits.length < DIVE_N) return 1; o.day = day; o.hits = []; o.pearls++; return 2; }
export const bowerOpen = (l: Life, day: number) => day >= l.bower.next;
export const wants = (l: Life): Colour => COLOURS[l.bower.colour % COLOURS.length];
export function display(l: Life, i: number, day: number) { const b = l.bower; if (!bowerOpen(l, day) || b.hits.includes(i) || i < 0 || i >= TOKENS.length) return 0; b.hits.push(i); if (b.hits.length < TOKENS.length) return 1; b.done++; b.next = day + 2; return 2; }
/** The next display begins in another colour once the bird has rested. */
export function bowerNew(l: Life, day: number) { const b = l.bower; if (b.hits.length === TOKENS.length && day >= b.next) { b.hits = []; b.colour = (b.colour + 1) % COLOURS.length; return true; } return false; }
export function addLog(l: Life, i: number) { const p = l.pond; if (p.got.includes(i) || i < 0 || i >= LOG_N) return false; p.got.push(i); p.logs = p.got.length; if (p.logs === LOG_N && p.left < 0) p.left = FILL; return true; }
/** 0 dry, 1 full. */
export const filled = (l: Life) => (l.pond.logs < LOG_N ? 0 : 1 - Math.max(0, l.pond.left) / FILL);
export const herdDue = (l: Life, day: number, hour: number) => day >= l.herd.next && hour >= HERD.from && hour <= HERD.to;
export const herdGone = (l: Life, day: number) => { l.herd.next = day + HERD.gap; l.herd.seen++; };
// ---------------------------------------------------------------- expeditions
/** The pair, their gear and the leg decide what happens; every team lives through its own three days. */
export function turnOf(q: Trek): Turn { const [a, b] = q.team.map(id => MATES.find(m => m.id === id)!.skill), of = [a, q.gear, b][q.leg]; return TURNS.find(x => x.of === of)!; }
export const endOf = (q: { team: readonly string[] }): End => ENDS[(MATES.findIndex(m => m.id === q.team[0]) + MATES.findIndex(m => m.id === q.team[1])) % ENDS.length];
export function setOut(l: Life, a: string, b: string, gear: Gear) { if (l.trek || a === b || ![a, b].every(x => MATES.some(m => m.id === x)) || !GEAR.includes(gear)) return false; l.trek = { team: [a, b], gear, leg: 0, hits: [], met: false, camp: false, good: 0 }; return true; }
export const trekKey = (q: Trek) => [...q.team].sort().join('-');
/** After the night at a camp. */
export function nextLeg(l: Life) { const q = l.trek; if (!q || !q.met || q.leg >= 2) return false; q.leg++; q.met = q.camp = false; q.hits = []; return true; }
export function trekEnd(l: Life) { const q = l.trek; if (!q || q.leg < 2 || !q.met) return null; const k = trekKey(q), first = !l.treks.includes(k); if (first) l.treks.push(k); l.trek = null; return { first, good: q.good, end: endOf(q) }; }
// ---------------------------------------------------------------- workshop, harbour
export const lookOf = (l: Life | undefined, who: string): Look => l?.looks[who] ?? newLook();
export const ownsLook = (l: Life, kind: 'wing' | 'stencil', id: string) => !(kind === 'wing' ? WINGS : STENCILS as readonly { id: string; rare?: boolean }[]).find(x => x.id === id)?.rare || l.own.includes(kind + '_' + id);
export const weekOf = (day: number) => Math.floor((day - 1) / PORT.week);
export const inPort = (day: number, hour: number) => { const k = ((day - 1) % PORT.week) + hour / 24; return k >= PORT.in && k < PORT.out; };
/** Two travellers and four kinds of goods, new ones every week. */
export const aboard = (day: number) => { const w = weekOf(day) * 2; return [PASSENGERS[w % PASSENGERS.length], PASSENGERS[(w + 1) % PASSENGERS.length]]; };
export const waresOn = (day: number): Ware[] => { const w = weekOf(day), rare = WARES.slice(0, 6), plain = WARES.slice(6); return [rare[(w * 2) % 6], rare[(w * 2 + 1) % 6], plain[w % 4], plain[(w + 2) % 4]]; };
export function rollWeek(l: Life, day: number) { const w = weekOf(day); if (l.port.week === w) return false; l.port.week = w; l.port.bought = []; return true; }
// ---------------------------------------------------------------- letters
export const happened = (l: Life, when: string) => when === '' || (when === 'otter' && l.otter.stone === 2) || (when === 'pond' && filled(l) >= 1) || (when === 'bower' && l.bower.done > 0) || (when === 'herd' && l.herd.rides > 0) || (when === 'trek' && l.treks.length > 0) || (when === 'painted' && Object.values(l.looks).some(x => x.stencil)) || (when.startsWith('met_') && l.port.met.includes(when.slice(4)));
/** One new letter a day at most. Unread ones wait for as long as it takes; a full box only makes the next one wait. */
export function post(l: Life, day: number): Letter | null { const M = l.mail; if (M.day === day || M.box.length >= MAIL_MAX) return null; M.day = day; const free = LETTERS.filter(x => !M.box.includes(x.id) && !M.read.includes(x.id) && happened(l, x.when)), n = free.find(x => x.when) ?? free[0]; if (!n) return null; M.box.push(n.id); return n; }
export function openLetter(l: Life, id: string): Letter | null { const M = l.mail, i = M.box.indexOf(id); if (i < 0) return null; M.box.splice(i, 1); M.read.push(id); return LETTERS.find(x => x.id === id) ?? null; }
/** Hours over the pond. True when it has just filled. */
export function passLife(l: Life, h: number) { const p = l.pond; if (p.logs < LOG_N || p.left <= 0) return false; p.left = Math.max(0, p.left - h); return p.left === 0; }
