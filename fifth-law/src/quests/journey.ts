import { validCraft } from './craft';
import { validBrood } from './brood';
import { validDig } from './dig';
import { validEmblem } from './emblem';
import { validAgenda } from './agenda';
import { validOrders } from './orders';
import { validLand } from './land';
import { validFront, type FrontState } from './frontier';
import { validSettle, widen } from './settle';
import { validCrews } from './crews';
import { validKin } from './kin';
import { validLife } from './life';
import { validWide } from './wide';
import { validRise } from './rise';
import { validMore } from './more';
import { validVisits } from './visits';
import { validPocket } from './pocket';
import { BUILDS, CRYSTAL_GIFTS, CRYSTALS, DAILY, DAILY_PAY, DEFAULT_ON, GROWTH, item, MEDAL_PAY, medalOf, needCount, type Need, PAIRS, RACES, SHARD, SIDES, type Side, type SlotId, type Wyrm, WYRMS, HERO_SLOTS } from '../data/content';
/** Everything beside the main chapter: treasures, requests, races, buildings and the second dragon. Pure logic, no rendering. */
export type JEvent = 'talk' | 'pick' | 'cast' | 'combo' | 'break' | 'calm' | 'medal' | 'birds' | 'crystal' | 'race' | 'care';
export interface SideState { need: number; hits: string[]; done: boolean }
export interface JourneyState {
  shards: number; nectar: number; own: string[]; on: Partial<Record<SlotId, string>>; decor: string[]; crystals: string[]; side: Record<string, SideState>; best: Record<string, number>; builds: (string | null)[]; combos: string[]; calmed: number; broken: number;
  /** water dragon: trust 0..3 (3 = bonded), care acts */ aqua: { trust: number; care: number }; rider: Wyrm; tips: string[]; daily: { day: string; n: number; done: boolean }; /** where and on which day each pair of spells was discovered */ seen?: Record<string, [day: number, x: number, z: number]>; /** the wardrobe: seven looks of the founder */ fits?: (Partial<Record<SlotId, string>> | null)[]; /** the open world; missing in older saves */ front?: FrontState;
}
export const newJourney = (): JourneyState => ({ shards: 0, nectar: 1, own: Object.values(DEFAULT_ON), on: { ...DEFAULT_ON }, decor: [], crystals: [], side: {}, best: {}, builds: [null, null, null], combos: [], calmed: 0, broken: 0, aqua: { trust: 0, care: 0 }, rider: 'aetherion', tips: [], daily: { day: '', n: 0, done: false } });
export type Note = { kind: 'side'; id: string; step: 'progress' | 'need' | 'done' } | { kind: 'gift'; id: string } | { kind: 'daily' } | { kind: 'grown'; stage: number } | { kind: 'pay'; n: number };
const num = (v: any) => typeof v === 'number' && Number.isFinite(v) && v >= 0, strs = (v: any) => Array.isArray(v) && v.every(x => typeof x === 'string');
export const validJourney = (j: any): j is JourneyState => !!j && num(j.shards) && num(j.nectar) && strs(j.own) && !!j.on && Object.values(j.on).every(x => typeof x === 'string') && strs(j.decor) && strs(j.crystals) && !!j.side && Object.values(j.side).every((s: any) => s && num(s.need) && strs(s.hits) && typeof s.done === 'boolean') && !!j.best && Object.values(j.best).every(num) && Array.isArray(j.builds) && j.builds.length === 3 && j.builds.every((b: any) => b === null || typeof b === 'string') && strs(j.combos) && num(j.calmed) && num(j.broken) && !!j.aqua && num(j.aqua.trust) && num(j.aqua.care) && WYRMS.includes(j.rider) && strs(j.tips) && !!j.daily && typeof j.daily.day === 'string' && num(j.daily.n) && typeof j.daily.done === 'boolean';
export const FITS = 7;
const validFits = (f: any) => Array.isArray(f) && f.length === FITS && f.every(q => q === null || (!!q && typeof q === 'object' && Object.entries(q).every(([k, v]) => HERO_SLOTS.includes(k as SlotId) && item(v as string)?.slot === k)));
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export class Journey {
  constructor(public s: JourneyState = newJourney()) { if (s.seen && !(typeof s.seen === 'object' && Object.values(s.seen).every(v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite)))) delete s.seen; if (s.fits && !validFits(s.fits)) delete s.fits; if (s.front && !validFront(s.front)) delete s.front; if (s.front?.wide && !validWide(s.front.wide)) delete s.front.wide; if (s.front?.rise && !validRise(s.front.rise)) delete s.front.rise; if (s.front?.emblem && !validEmblem(s.front.emblem)) delete s.front.emblem; if (s.front?.dig && !validDig(s.front.dig)) delete s.front.dig; if (s.front?.agenda && !validAgenda(s.front.agenda)) delete s.front.agenda; if (s.front?.orders && !validOrders(s.front.orders)) delete s.front.orders; if (s.front?.land && !validLand(s.front.land)) delete s.front.land; if (s.front?.crews && !validCrews(s.front.crews)) delete s.front.crews; if (s.front?.kin && !validKin(s.front.kin)) delete s.front.kin; if (s.front?.craft && !validCraft(s.front.craft)) delete s.front.craft; if (s.front?.brood && !validBrood(s.front.brood)) delete s.front.brood; if (s.front?.settle && !validSettle(widen(s.front.settle))) delete s.front.settle; if (s.front?.life && !validLife(s.front.life)) delete s.front.life; if (s.front?.more && !validMore(s.front.more)) delete s.front.more; if (s.front?.visits && !validVisits(s.front.visits)) delete s.front.visits; if (s.front?.pocket && !validPocket(s.front.pocket)) delete s.front.pocket; if (s.rider === 'verdian' && (s.front?.more?.trust ?? 0) < 3) s.rider = 'aetherion'; }
  owns(id: string) { return this.s.own.includes(id); }
  /** Adds an item once; an already owned gift turns into shards. */
  give(id: string, out: Note[] = []) { if (!item(id)) return out; if (this.owns(id)) { this.pay(10, out); return out; } this.s.own.push(id); out.push({ kind: 'gift', id }); return out; }
  pay(n: number, out: Note[] = []) { this.s.shards += n; out.push({ kind: 'pay', n }); return out; }
  price(id: string) { const p = item(id)?.price ?? 0; return this.has('forge') && item(id)?.shop === 'smith' ? Math.ceil(p * 0.7) : p; }
  buy(id: string) { const p = this.price(id); if (!p || this.owns(id) || this.s.shards < p) return false; this.s.shards -= p; this.s.own.push(id); return true; }
  wear(id: string) { const i = item(id); if (!i || !this.owns(id)) return; if (i.slot === 'yard') return; if (i.slot === 'decor') { const k = this.s.decor.indexOf(id); if (k >= 0) this.s.decor.splice(k, 1); else this.s.decor.push(id); return; } if (this.s.on[i.slot] === id) { if (DEFAULT_ON[i.slot]) this.s.on[i.slot] = DEFAULT_ON[i.slot]; else delete this.s.on[i.slot]; } else this.s.on[i.slot] = id; }
  has(b: string) { return this.s.builds.includes(b); }
  build(plot: number, b: string, cost: number) { if (!(BUILDS as readonly string[]).includes(b) || this.has(b) || this.s.shards < cost || plot < 0 || plot > 2) return false; this.s.shards -= cost; this.s.builds[plot] = b; return true; }
  // ---- requests ----
  state(id: string) { return this.s.side[id]; }
  /** First request this person can hand out now. */
  offer(who: string, past: (step: string) => boolean): Side | null { return SIDES.find(q => q.from === who && !this.s.side[q.id] && (!q.after || past(q.after))) ?? null; }
  accept(id: string) { this.s.side[id] ??= { need: 0, hits: [], done: false }; }
  active() { return SIDES.filter(q => this.s.side[q.id] && !this.s.side[q.id].done); }
  need(q: Side): Need | null { const s = this.s.side[q.id]; return s && !s.done ? q.needs[s.need] ?? null : null; }
  /** Spots still waiting in the current step. */
  left(q: Side) { const n = this.need(q), s = this.s.side[q.id]; return n && (n.on === 'pick' || n.on === 'cast') ? (n.at as number[][]).map((p, i) => ({ p, i })).filter(o => !s.hits.includes(String(o.i))) : []; }
  emit(e: JEvent, target: string): Note[] {
    const out: Note[] = []; const D = this.today(), d = DAILY.find(x => x.id === D.id); if (d && d.on === e && !this.s.daily.done && ++this.s.daily.n >= d.count) { this.s.daily.done = true; out.push({ kind: 'daily' }); this.pay(DAILY_PAY, out); }
    for (const q of this.active()) { const n = this.need(q)!, s = this.s.side[q.id]; if (n.on !== e) continue; let hit = target; if (n.on === 'talk') { if (!n.who.includes(target)) continue; } else if (n.on === 'pick' || n.on === 'cast') { const [id, i] = target.split(':'); if (id !== q.id) continue; hit = i; } if (s.hits.includes(hit)) continue; s.hits.push(hit); if (s.hits.length < needCount(n)) { out.push({ kind: 'side', id: q.id, step: 'progress' }); continue; } s.need++; s.hits = []; if (s.need < q.needs.length) { out.push({ kind: 'side', id: q.id, step: 'need' }); continue; } s.done = true; out.push({ kind: 'side', id: q.id, step: 'done' }); this.pay(q.pay, out); if (q.gift) this.give(q.gift, out); }
    return out;
  }
  // ---- treasure ----
  crystal(id: string) { if (this.s.crystals.includes(id) || !CRYSTALS.some(c => c.id === id)) return []; this.s.crystals.push(id); const out = this.pay(SHARD.crystal); for (const [n, g] of CRYSTAL_GIFTS) if (this.s.crystals.length === n) this.give(g, out); return out.concat(this.emit('crystal', id)); }
  /** Called with a finished race; pays only for medals above the best one so far. */
  race(id: string, sec: number) { const r = RACES.find(x => x.id === id)!, old = this.s.best[id], a = old ? medalOf(r, old) : 0, b = medalOf(r, sec), out: Note[] = []; if (!old || sec < old) this.s.best[id] = +sec.toFixed(2); for (let m = a + 1; m <= b; m++) this.pay(MEDAL_PAY[m], out); if (a < 3 && b >= 3) this.give(r.gift, out); out.push(...this.emit('race', id)); if (b > 0) out.push(...this.emit('medal', id)); return { medal: b, record: !old || sec < old, notes: out }; }
  /** Keeps what the founder wears now in one of the seven places. */
  keepFit(i: number) { if (i < 0 || i >= FITS) return false; const f: Partial<Record<SlotId, string>> = {}; for (const k of HERO_SLOTS) if (this.s.on[k]) f[k] = this.s.on[k]; (this.s.fits ??= Array(FITS).fill(null))[i] = f; return true; }
  /** Puts a whole saved look on, in one touch. What is no longer owned stays as it is. */
  wearFit(i: number) { const f = this.s.fits?.[i]; if (!f) return false; for (const k of HERO_SLOTS) { const id = f[k]; if (id ? this.owns(id) : !DEFAULT_ON[k]) { if (id) this.s.on[k] = id; else delete this.s.on[k]; } } return true; }
  /** Is this saved look the one that is worn? */
  isFit(i: number) { const f = this.s.fits?.[i]; return !!f && HERO_SLOTS.every(k => (f[k] ?? null) === (this.s.on[k] ?? null)); }
  combo(id: string, at?: [number, number, number]) { if (at && !this.s.combos.includes(id)) (this.s.seen ??= {})[id] = at; const first = !this.s.combos.includes(id), out: Note[] = []; if (first) { this.s.combos.push(id); this.pay(6, out); if (this.s.combos.length === PAIRS.length) this.give('sword_storm', out); } return { first, notes: out.concat(this.emit('combo', id + (this.s.combos.length + Math.random()))) }; }
  // ---- water dragon ----
  get stage() { return this.s.aqua.trust < 3 ? 0 : this.s.aqua.care >= GROWTH[1] ? 3 : this.s.aqua.care >= GROWTH[0] ? 2 : 1; }
  care(): Note[] { if (this.s.aqua.trust < 3) return []; const a = this.stage; this.s.aqua.care++; const b = this.stage, out: Note[] = this.emit('care', String(this.s.aqua.care)); if (b > a) out.push({ kind: 'grown', stage: b }); return out; }
  // ---- daily request ----
  today() { const k = dayKey(); if (this.s.daily.day !== k) this.s.daily = { day: k, n: 0, done: false }; let h = 0; for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0; return DAILY[h % DAILY.length]; }
}
