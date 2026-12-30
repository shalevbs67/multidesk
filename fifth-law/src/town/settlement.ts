import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from '../frontier';
import { PARTS } from '../data/frontier';
import { BASE_PAY, BOARD, CAVE, GUESTS, type Job, JOBS, LOTS, PRIZE, type Quarter, QUARTER_MAX, QUARTERS, RESCUES, RISE, type Stranger, TRAVELLERS, WANTED } from '../data/settle';
import { chance, gain, hitTask, type Help, jobDone, jobTaken, newSettle, nextCave, offersOn, pace, pass, quarter, type Settle, settleIn, settleJob, stands, start, takeJob, toNext } from '../quests/settle';
import type { Family } from '../data/spells';
import type { Npc } from '../characters/npc';
import type { Side } from '../data/content';
import { Pack } from '../world/instances';
import type { Box, Circle } from '../world/collision';
import { loadModel } from '../core/assets';
import { waterLevel } from '../characters/player';
import { heightAt } from '../world/layout';
import { clear, later } from '../world/vegetation';
import { G } from '../rendering/globals';
import { Spr } from '../rendering/fx';
import { clamp, lerp, smooth, V3 } from '../core/math';
import { lines, t } from '../localization/he';
import type { Row } from '../ui/ui';
import { ACT, Folk } from './folk';
import { Inn, Road } from './inn';
import { Court } from './court';
import { Cave, Hunt } from './hunt';
import { Mine } from './mine';
import { PARTIES } from '../data/visits';
const R = Math.random;
export type Add = (d: number, text: string, run: () => void) => void;
/** Something to do, shown on the goal line and in the journal. */
export interface Task { id: string; title: string; text: string; n: number; of: number; at: Vector3 | null }
export interface Goals { q: Side; left: { p: number[]; i: number }[]; mesh?: string; cast?: Family; pack?: Pack }
interface Live { id: string; m: Mesh; site: boolean; y: number; t: number; walls: (Box | Circle)[] }
/** Even noise from a word, the same on every device. */
const seeded = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; }; };
const BUILDERS = ['student', 'villager_b', 'scholar', 'cartographer'];
/** The town that grows with every good deed: its buildings, notice board, quarters and newcomers. Everything that happens in it hangs from here. */
export class Settlement {
  pack!: Pack; folk: Folk; inn: Inn; road: Road; court: Court; hunt: Hunt; cave: Cave; mine: Mine; on = false; /** which task leads the founder; null is the main story */
  private live = new Map<string, Live>(); private board!: Mesh; private hammers: Mesh[] = []; crew: Npc[] = []; private beat = 0; private party = 0; private busy = false; private spotsOf = new Map<string, number[][]>();
  constructor(public f: Frontier) { this.folk = new Folk(f); this.inn = new Inn(this); this.road = new Road(this); this.court = new Court(this); this.hunt = new Hunt(this); this.cave = new Cave(this); this.mine = new Mine(this); }
  /** Ground kept free of trees and stones for everything that may be built one day. */
  static reserve() { later.push(...Settlement.sites()); }
  /** Grass leaves the floor of a building and comes back when it is gone. */
  private floor(id: string, on: boolean) { const L = LOTS[id], q = later.find(c => c.x === L.x && c.z === L.z); if (!q || !!q.on === on) return; q.on = on; this.g.world.veg.regrow(L.x, L.z, L.r); }
  static sites() { return [...Object.values(LOTS).filter(l => l.r).map(l => ({ x: l.x, z: l.z, r: l.r })), { x: BOARD.x, z: BOARD.z, r: 3 }, { x: CAVE.x, z: CAVE.z - 2, r: 9 }]; }
  get g() { return this.f.g; } get s(): Settle { return this.f.s.settle ??= newSettle(); } get day() { return this.f.s.day; }
  /** The wide world opens with the first flight. */
  get open() { return this.on && this.f.past(); }
  /** Scaffolds of houses and shops under way. */
  get sites() { return this.on ? [...this.live.values()].filter(l => l.site) : []; }
  async load() {
    const st = this.g.stage; this.pack = new Pack(st, await loadModel(st, 'settle.glb', null)); await this.folk.load(); const w = this.g.world, y = heightAt(BOARD.x, BOARD.z); this.board = this.pack.clone('board', w.mats.prop); this.board.position.set(BOARD.x, y - .03, BOARD.z); this.board.rotation.y = BOARD.ry; this.board.freezeWorldMatrix(); w.stage.cast(this.board); w.stage.range(this.board, 0, 170); { const s = Math.sin(BOARD.ry), c = Math.cos(BOARD.ry); for (const u of [-1.1, 0, 1.1]) w.col.circle(BOARD.x + u * c, BOARD.z - u * s, .4, y - 1, y + 3); }
    for (let i = 0; i < 3; i++) { const h = this.f.pack.clone('hammer@tool', w.mats.prop); h.setEnabled(false); w.stage.cast(h); this.hammers.push(h); }
    // the footbridge deck is there for the feet only once it has been built
    { const B = LOTS.bridge, L = 13 * B.s!, bank = 10.05; w.col.platform({ x: B.x, z: B.z, r: L / 2 + 2, h: (x, z) => { if (!stands(this.s, 'bridge')) return null; const u = (x - B.x) / (L / 2); return Math.abs(u) < 1.02 && Math.abs(z - B.z) < 2.35 * B.s! / 1.31 ? bank - 1.55 * B.s! + 1.55 * B.s! * (1 - u * u) + 1.55 * B.s! * .62 : null; } }); }
    this.cave.build(); this.mine.build(); this.on = true;
  }
  // ---------------------------------------------------------------- state
  sync() { if (!this.on) return; this.folk.clear(); this.crewHome(); this.party = 0; for (const id of [...this.live.keys()]) this.remove(id); for (const id of Object.keys(this.s.lots)) this.raise(id, true); this.road.reset(); this.court.reset(); this.hunt.reset(); this.cave.reset(); this.mine.reset(); }
  private remove(id: string) { const l = this.live.get(id); if (!l) return; this.floor(id, false); this.live.delete(id); this.g.world.stage.uncast(l.m); l.m.dispose(); for (const c of l.walls) this.g.world.col.remove(c); }
  /** Puts up the scaffold, or the finished building. */
  private raise(id: string, instant: boolean) {
    const L = LOTS[id], w = this.g.world, site = this.s.lots[id] > 0; this.remove(id); const y = id === 'bridge' ? 10.05 - 1.55 * L.s! * .38 : heightAt(L.x, L.z) - .05, P = L.pack === 'settle' ? this.pack : L.pack === 'more' ? this.f.works.pack : w.packs[L.pack], m = site ? this.pack.clone('scaffold', w.mats.prop) : P.clone(L.mesh, L.pack === 'town' ? w.mats.wave : w.mats.prop); const gy = heightAt(L.x + (id === 'bridge' ? -13.6 : 0), L.z);
    m.position.set(L.x + (site && id === 'bridge' ? -13.6 : 0), site ? gy - .05 : y, L.z); m.rotation.y = L.ry; m.scaling.setAll(site ? (id === 'bridge' ? .5 : clamp(L.r / 5.4, .42, 1.1)) : L.s ?? 1); w.stage.cast(m); w.stage.range(m, 0, L.h > 6 ? 330 : 200); const walls: (Box | Circle)[] = [], a = L.ry, s = Math.sin(a), c = Math.cos(a), at = (lx: number, lz: number): [number, number] => [L.x + lx * c + lz * s, L.z - lx * s + lz * c];
    if (site) { if (id !== 'bridge') walls.push(w.col.box(L.x, L.z, 3.6 * m.scaling.x, 3.6 * m.scaling.x, a, y - 2, y + 7)); } else if (id === 'bridge') for (const q of [-1, 1]) walls.push(w.col.box(L.x, L.z + q * 2.35 * L.s! / 1.31, 11, .14, 0, 8, 14)); else for (const q of L.solid) { const [x, z] = at(q[0], q[1]); walls.push(q.length === 4 ? w.col.box(x, z, q[2], q[3], a, y - 2, y + L.h) : w.col.circle(x, z, q[2], y - 2, y + L.h)); }
    const l = { id, m, site, y, t: instant ? 9 : 0, walls }; this.live.set(id, l); this.floor(id, true); if (!instant && !site) m.position.y = y - L.h; return l;
  }
  /** A home leaves its place on wheels, or stands again where it was taken. */
  lift(id: string, down = false) { if (down) { if (id in this.s.lots) this.raise(id, true); } else this.remove(id); }
  /** Begins work on a building and shows its scaffold. */
  work(id: string) { if (this.live.has(id) || !(id in this.s.lots)) return; this.raise(id, true); this.g.dust(V3(LOTS[id].x, heightAt(LOTS[id].x, LOTS[id].z), LOTS[id].z), 24, 4); }
  /** Someone comes to live here. The founder is asked where their house should stand. */
  welcome(id: string) { settleIn(this.s, id); }
  /** A deed counts for the town. */
  deed(n: number) { const up = gain(this.s, n), g = this.g; for (const id of Object.keys(this.s.lots)) this.work(id); if (up) { this.party = 9; g.adv.say(t(`settle.stage.s${up}`), t('settle.grown'), 'gift'); if (this.s.owed) g.adv.say(t('settle.owed'), t('settle.owedSub'), 'chime'); } else g.ui.toast(t('settle.rise', { n })); void g.saveTo('auto', true); }
  pass(h: number) { if (!this.open) return; for (const id of pass(this.s, h, this.f.crews.wayOf('mine'))) this.finish(id); }
  private finish(id: string) { const l = this.raise(id, false), g = this.g, d = Vector3.Distance(l.m.position, g.player.pos); if (d < 90) { g.audio.play('earth_rise', l.m.position); g.cam.shake(clamp(1 - d / 70) * .5); } g.adv.say(t('lot.' + id), t('settle.done'), 'chime'); if (id === 'inn') this.s.next.guest = Math.min(this.s.next.guest, this.day); }
  // ---------------------------------------------------------------- gifts and rewards
  gift(k: 'nectar' | 'lure' | 'shards' | 'part') { const f = this.f, J = this.g.adv.j.s; if (k === 'part') { const all = Object.entries(PARTS).flatMap(([a, L]) => (L as readonly string[]).map(b => `${a}_${b}`)).filter(x => !f.s.parts.includes(x)); if (all.length) { f.part(all[(R() * all.length) | 0]); return; } k = 'shards'; } if (k === 'nectar') { J.nectar += 2; this.g.ui.toast(t('settle.gift.nectar')); this.g.audio.play('gift'); } else if (k === 'lure') { f.s.lures += 2; this.g.ui.toast(t('settle.gift.lure')); this.g.audio.play('gift'); } else f.pay(14); }
  /** A talk with someone from outside the regular townspeople. */
  async chat(n: Npc, name: string, L: readonly string[], brow = 0) { const g = this.g, P = g.player; n.talking = true; if (brow) n.body.overlay = { pose: { ...n.body.p, brow }, w: .001, rate: 4 }; g.cam.talk = n.pos.add(V3(0, 1.45 * n.body.k, 0)); P.face = Math.atan2(n.pos.x - P.pos.x, n.pos.z - P.pos.z); await g.ui.say(name, L); n.talking = false; g.cam.talk = null; P.face = null; }
  sparks(p: Vector3, c: number[], n = 24, k = 1) { for (let i = 0; i < n; i++) this.g.world.fx.emit({ p: p.add(V3((R() - .5) * k, (R() - .3) * k, (R() - .5) * k)), v: V3((R() - .5) * 3 * k, 1 + R() * 2.5 * k, (R() - .5) * 3 * k), life: 1.4, s0: .13, s1: .01, c, add: 1, spr: Spr.Spark, drag: 1.4, turb: 1 }); }
  near(x: number, z: number, r: number) { const p = this.g.player.pos; return Math.hypot(p.x - x, p.z - z) < r; }
  // ---------------------------------------------------------------- things to find or to do out in the field
  /** Dry gentle places around the town, the same for the same word. */
  spots(word: string, n: number, r0: number, r1: number): number[][] { const k = `${word}|${n}`; const old = this.spotsOf.get(k); if (old) return old; const q = seeded(word), out: number[][] = []; let turn = q() * 6.283; const sites = Settlement.sites(); for (let i = 0; i < 600 && out.length < n; i++) { const a = turn + (q() - .5) * 1.5, r = r0 + (r1 - r0) * q(), x = Math.cos(a) * r, z = Math.sin(a) * r, h = heightAt(x, z); if (h < 3 || h > 34 || waterLevel(x, z) > h - .4) continue; if (Math.max(...[[2, 0], [-2, 0], [0, 2], [0, -2]].map(([u, v]) => Math.abs(heightAt(x + u, z + v) - h))) > 1.1) continue; if ([...clear, ...sites].some(c => Math.hypot(x - c.x, z - c.z) < c.r + 1.2) || out.some(o => Math.hypot(o[0] - x, o[1] - z) < 14)) continue; out.push([+x.toFixed(1), +z.toFixed(1)]); turn += 1.1 + q(); } this.spotsOf.set(k, out); return out; }
  private side(id: string) { return { id } as unknown as Side; }
  /** Objects of everything under way, for the same system that serves the townspeople's requests. */
  goals(): Goals[] {
    if (!this.open) return []; const s = this.s, o: Goals[] = [], put = (id: string, T: { cast?: Family; pick?: string; n: number }, hits: number[], r0: number, r1: number, word: string) => { const P = this.spots(word, T.n, r0, r1); o.push({ q: this.side('~' + id + '.' + word), left: P.map((p, i) => ({ p, i })).filter(x => !hits.includes(x.i)), mesh: T.pick, cast: T.cast, pack: T.pick?.startsWith('ev_') ? this.pack : undefined }); };
    const j = JOBS.find(x => x.id === s.job?.id); if (j) put('job', j, s.job!.hits, [30, 45, 75][j.tier], [70, 110, 165][j.tier], j.id + s.taken[j.id]); const u = GUESTS.find(x => x.id === s.guest?.id); if (u) put('guest', u, s.guest!.hits, 34, 95, u.id); o.push(...this.court.goals()); return o;
  }
  /** An object of ours was touched or met by the right spell. Null: it belongs to someone else. */
  touched(key: string): boolean { if (key[0] !== '~') return false; const [side, n] = key.slice(1).split(':'), kind = side.split('.')[0], i = +n, s = this.s, g = this.g; if (this.f.life.touched(kind, i)) return true; if (kind === 'job') { const j = JOBS.find(x => x.id === s.job?.id); if (j && hitTask(s.job, i, j.n)) { if (jobDone(s)) g.adv.say(t(`job.${j.id}.name`), t('settle.back'), 'chime'); else g.ui.toast(`${t(`job.${j.id}.name`)} ${s.job!.hits.length}/${j.n}`); } } else if (kind === 'guest') { const u = GUESTS.find(x => x.id === s.guest?.id); if (u && hitTask(s.guest, i, u.n)) { if (s.guest!.hits.length >= u.n) g.adv.say(t(`guest.${u.id}.name`), t('settle.backInn'), 'chime'); else g.ui.toast(`${t(`guest.${u.id}.name`)} ${s.guest!.hits.length}/${u.n}`); } } else if (kind === 'ev') this.court.find(i); g.audio.play('ui'); g.adv.syncSides(); return true; }
  hit(f: Family | string, p: Vector3, r: number) { if (!this.open) return; this.cave.hit(f, p, r); this.hunt.hit(f, p, r); }
  /** Where a spell of this element may be aimed. */
  targets(f: Family): { x: number; z: number }[] { return this.open ? [...this.cave.targets(f), ...this.hunt.targets(f)] : []; }
  // ---------------------------------------------------------------- what leads the founder
  tasks(): Task[] {
    if (!this.open) return []; const s = this.s, o: Task[] = [], left = (kind: string) => { const p = this.g.player.pos, L = this.g.adv.loot.goals.filter(x => !x.done && x.side.startsWith('~' + kind + '.')); return L.length ? L.reduce((a, b) => (Vector3.Distance(a.p, p) < Vector3.Distance(b.p, p) ? a : b)).p.add(V3(0, 1.4, 0)) : null; };
    const j = JOBS.find(x => x.id === s.job?.id); if (j) { const d = jobDone(s); o.push({ id: 'job', title: t(`job.${j.id}.name`), text: d ? t('settle.back') : t(`job.${j.id}.todo`), n: s.job!.hits.length, of: j.n, at: d ? V3(BOARD.x, 13.4, BOARD.z) : left('job') }); }
    const u = GUESTS.find(x => x.id === s.guest?.id); if (u) { const d = s.guest!.hits.length >= u.n; o.push({ id: 'guest', title: t(`guest.${u.id}.name`), text: d ? t('settle.backInn') : t(`guest.${u.id}.todo`), n: s.guest!.hits.length, of: u.n, at: d ? this.inn.at.add(V3(0, 2.3, 0)) : left('guest') }); }
    for (const x of [this.court.task(left('ev')), this.road.task(), this.hunt.task(), this.cave.task()]) if (x) o.push(x); o.push(...this.f.life.tasks()); { const x = this.f.verd.task(); if (x) o.push(x); } o.push(...this.f.works.tasks()); { const x = this.f.visits.task(); if (x) o.push(x); } o.push(...this.f.crews.tasks()); for (const x of [this.f.haul.task(), this.f.brood.task()]) if (x) o.push(x); { const x = this.f.kin.task(); if (x) o.push(x); } o.push(...this.f.land.tasks(), ...this.f.supply.tasks()); return o;
  }
  get track() { return this.f.agenda.track; } set track(id: string | null) { this.f.agenda.track = id; }
  get task(): Task | null { return this.f.agenda.task; }
  /** Position of the journal's page about the town. */
  view() { if (!this.open) return null; const s = this.s, n = toNext(s); return { stage: t(`settle.stage.s${s.stage}`), k: n ? clamp(n.have / n.need) : 1, text: n ? t('settle.next', { n: n.need - n.have }) : t('settle.full'), folk: s.folk.length, tasks: this.tasks().map(x => ({ id: x.id, title: x.title, text: x.text, n: x.n, of: x.of, on: this.track === x.id })) }; }
  follow(id: string | null) { this.track = this.track === id ? null : id; }
  marks() { if (!this.open) return []; const o: { x: number; z: number; k: string }[] = [{ x: BOARD.x, z: BOARD.z, k: 'quest' }]; if (this.inn.waiting) o.push({ x: LOTS.inn.x, z: LOTS.inn.z, k: 'home' }); if (this.s.trial) o.push({ x: 0, z: 11.6, k: 'flag' }); const r = this.road.mark; if (r) o.push({ ...r, k: 'medal' }); if (this.s.cave) o.push({ x: CAVE.x, z: CAVE.z, k: 'earth' }); if (stands(this.s, 'mine')) o.push({ x: LOTS.mine.x, z: LOTS.mine.z, k: 'gem' }); return o; }
  // ---------------------------------------------------------------- the notice board
  help(j: Job): Help { const s = this.s, on = this.g.adv.j.s.on, P = [...GUESTS, ...TRAVELLERS, ...RESCUES] as Stranger[]; return { gear: [on.head, on.shoulders, on.hand].filter(Boolean).length >= 2, horse: this.f.s.horses.length > 0, pro: s.folk.some(id => P.find(p => p.id === id)?.f === j.f), craft: s.q.craft }; }
  private bonus(h: Help) { return [h.gear && 'gear', h.horse && 'horse', h.pro && 'pro', h.craft && 'craft'].filter(Boolean).map(k => t('settle.help.' + k)).join(', '); }
  async read() {
    const g = this.g, s = this.s; if (this.busy) return; this.busy = true; try {
      for (; ;) {
        const cur = JOBS.find(j => j.id === s.job?.id), done = jobDone(s), L: Row[] = []; if (s.owed) L.push({ id: 'quarter', icon: 'tower', name: t('settle.pick'), desc: t('settle.pickSub'), on: true });
        if (cur) L.push({ id: 'claim', icon: 'medal', name: t(`job.${cur.id}.name`), desc: done ? t('settle.claim', { n: BASE_PAY[cur.tier], m: PRIZE[cur.tier] }) : t(`job.${cur.id}.todo`), tag: done ? t('settle.odds', { n: chance(cur, this.help(cur)) }) : `${s.job!.hits.length}/${cur.n}`, on: done });
        for (const j of offersOn(s, this.day)) if (j.id !== cur?.id) L.push({ id: j.id, icon: j.cast ?? 'quest', name: t(`job.${j.id}.name`), desc: `${t(`settle.tier.t${j.tier}`)}. ${t('settle.deal', { n: BASE_PAY[j.tier], m: PRIZE[j.tier] })}`, tag: jobTaken(s, j, this.day) ? t('settle.tomorrow') : t('settle.odds', { n: chance(j, this.help(j)) }), off: jobTaken(s, j, this.day) });
        const w = WANTED.find(x => !s.calmed.includes(x.id)); if (w && !s.hunt) L.push({ id: 'hunt', icon: 'leaf', name: t(`wanted.${w.id}.name`), desc: t(`wanted.${w.id}.note`), tag: t('settle.rare') }); const c = nextCave(s); if (c && !s.cave && this.day >= s.next.cave) L.push({ id: 'cave', icon: 'earth', name: t('cave.name'), desc: t(`cave.${c.id}.note`), tag: t('settle.urgent') });
        const help = cur ? this.bonus(this.help(cur)) : '', id = await g.ui.choose(t('settle.board'), `${t(`settle.stage.s${s.stage}`)}. ${help ? t('settle.helped', { list: help }) : t('settle.boardSub')}`, L); if (!id) return; if (id === 'quarter') { if (await this.pickQuarter()) return; continue; } if (id === 'hunt') { await this.hunt.begin(w!.id); return; } if (id === 'cave') { s.cave = c!.id; this.track = 'cave'; g.adv.say(t('cave.name'), t('cave.go'), 'chime'); return; }
        if (id === 'claim') { if (!done) { this.track = 'job'; g.adv.guide(); return; } this.claim(); return; } const j = JOBS.find(x => x.id === id)!; takeJob(s, j, this.day); this.track = 'job'; g.adv.syncSides(); g.adv.say(t(`job.${j.id}.name`), t(`job.${j.id}.todo`), 'chime'); void g.saveTo('auto', true); return;
      }
    } finally { this.busy = false; }
  }
  private claim() { const g = this.g, h = this.help(JOBS.find(j => j.id === this.s.job!.id)!), r = settleJob(this.s, h, R()); if (!r) return; if (this.track === 'job') this.track = null; g.adv.reach(1); const p = V3(BOARD.x, 12, BOARD.z); this.sparks(p, r.won ? [2.6, 1.9, .6] : [.9, 1.3, 1.6], r.won ? 60 : 20, r.won ? 3 : 1.4); g.adv.say(t(r.won ? 'settle.won' : 'settle.base'), t(r.won ? `job.${r.j.id}.won` : 'settle.baseSub'), r.won ? 'gift' : 'chime'); this.f.pay(r.pay); if (r.rare) this.gift('part'); g.adv.syncSides(); this.deed(RISE[r.j.tier] + (r.rare ? 1 : 0)); }
  private async pickQuarter() { const g = this.g, s = this.s, id = await g.ui.choose(t('settle.pick'), t('settle.pickSub'), QUARTERS.map(q => ({ id: q, icon: ({ craft: 'act', trade: 'market', nature: 'leaf' })[q], name: t(`quarter.${q}.name`), desc: t(`quarter.${q}.desc`), tag: s.q[q] ? t('quarter.level', { n: s.q[q] }) : '', off: s.q[q] >= QUARTER_MAX }))) as Quarter | null; if (!id || !quarter(s, id)) return false; this.work(id + s.q[id]); g.audio.play('earth_rise'); g.adv.say(t(`quarter.${id}.name`), t('quarter.begun'), 'chime'); void g.saveTo('auto', true); return true; }
  /** A quarter gives something every day and sells its own things. */
  private async visit(q: Quarter) { const g = this.g, s = this.s, n = s.q[q]; if (s.gifts[q] !== this.day + 1) { s.gifts[q] = this.day + 1; g.adv.reach(.8); if (q === 'trade') this.f.pay(5 * n); else if (q === 'nature') { g.adv.j.s.nectar += n; g.ui.toast(t('quarter.nature.gift', { n })); g.audio.play('grow'); } else if (stands(s, 'mine')) { s.mine.ore[1] = Math.min(60, s.mine.ore[1] + n); g.ui.toast(t('quarter.craft.gift', { n })); g.audio.play('hammer'); } else this.f.pay(4 * n); } if (q === 'craft' && n > 1) { const id = await g.ui.choose(t('quarter.craft.name'), t('quarter.craft.desc'), [{ id: 'wear', icon: 'robe', name: t('quarter.craft.wear') }, { id: 'parts', icon: 'strike', name: t('quarter.craft.parts') }]); if (!id) return; if (id === 'parts') { await this.f.town.shop(true); return; } } await g.adv.shop('q_' + q); }
  /** The small workplaces won in court: one kindness a day each. */
  private favour(id: string) { const g = this.g, s = this.s; if (s.gifts[id] === this.day + 1) { g.ui.toast(t('settle.tomorrow')); return; } s.gifts[id] = this.day + 1; g.adv.reach(1); this.sparks(g.player.pos.add(V3(0, 1.2, 0)), [2, 1.6, .7], 20, 1.4); if (id === 'wk_paddock') this.gift('lure'); else if (id === 'wk_nest') this.gift('nectar'); else if (id === 'wk_well') { g.caster.energy = 100; g.adv.j.s.nectar++; g.ui.toast(t('lot.wk_wellGift')); g.audio.play('water_gather'); } else if (id === 'wk_maps') { const c = g.adv.loot.nearest(g.player.pos); if (c) { g.adv.loot.hint = { p: c.p, t: 14 }; g.ui.toast(t('lot.wk_mapsGift')); g.audio.play('air_gather'); } else this.f.pay(8); } else if (R() < .35) this.gift('part'); else this.f.pay(9); }
  offers(p: Vector3, add: Add) {
    if (!this.on) return; if (this.mine.inside) { this.mine.offers(p, add); return; } if (!this.open) return; const s = this.s, low = Math.abs(p.y - heightAt(p.x, p.z)) < 4, d = (x: number, z: number) => Math.hypot(p.x - x, p.z - z); if (!low) return; if (d(BOARD.x, BOARD.z) < 3) add(.4, t(s.owed || jobDone(s) ? 'settle.readNew' : 'settle.read'), () => void this.read());
    const front = (id: string, z: number): [number, number] => { const L = LOTS[id]; return [L.x + Math.sin(L.ry) * z, L.z + Math.cos(L.ry) * z]; }; if (stands(s, 'inn')) { const [x, z] = front('inn', 5.4), k = d(x, z); if (k < 2.2) add(1.9 + k * .2, t(G.night > .5 ? 'inn.sleep' : 'inn.sleepDay'), () => void this.g.rest()); }
    for (const q of QUARTERS) for (let i = 1; i <= s.q[q]; i++) if (stands(s, q + i)) { const [x, z] = front(q + i, ({ craft1: 4.4, craft2: 3.6, trade1: 5.2, trade2: 3.4, nature1: 3.4, nature2: 3 } as Record<string, number>)[q + i]), k = d(x, z); if (k < 2.6) add(1 + k * .2, t('quarter.enter', { name: t(`quarter.${q}.name`) }), () => void this.visit(q)); }
    for (const id of Object.keys(s.lots)) if (id.startsWith('wk_') && stands(s, id) && d(LOTS[id].x, LOTS[id].z) < LOTS[id].r + 1.1) add(1.4, t(`lot.${id}Do`), () => this.favour(id)); if (stands(s, 'monument') && d(LOTS.monument.x, LOTS.monument.z) < 4.2) add(1.6, t('settle.monument'), () => void this.g.ui.say(t(`settle.stage.s${this.s.stage}`), [t('settle.saga1', { n: s.folk.length, m: s.jobs }), t('settle.saga2', { n: Object.keys(s.verdicts).length, m: s.calmed.length })]));
    for (const id of s.folk) { const n = this.folk.get('~' + id); if (n && n.out && d(n.pos.x, n.pos.z) < 2.6) add(d(n.pos.x, n.pos.z), t('prompt.talk', { name: this.name(id) }), () => void this.chat(n, this.name(id), [lines('settle.folk')[(id.length * 3 + this.day) % lines('settle.folk').length]])); }
    this.inn.offers(p, add); this.road.offers(p, add); this.court.offers(p, add); this.cave.offers(p, add); this.mine.offers(p, add);
  }
  name(id: string) { return t(id.startsWith('v_') ? `visit.folk.${id}` : GUESTS.some(x => x.id === id) ? `guest.${id}.name` : TRAVELLERS.some(x => x.id === id) ? `road.${id}.name` : RESCUES.some(x => x.id === id) ? `cave.${id}.name` : `case.${id.split('-')[0]}.${id.split('-')[1]}`); }
  // ---------------------------------------------------------------- frame
  update(dt: number, eye: Vector3, sky: boolean) {
    if (!this.on) return; this.mine.update(dt); this.board.setEnabled(this.open && this.board.isEnabled()); if (!this.open) return; const s = this.s; if (!('inn' in s.lots) && start(s, 'inn')) { this.work('inn'); this.g.adv.say(t('settle.stage.s1'), t('settle.begin'), 'chime'); } if (sky) { this.crewHome(); return; } if (Vector3.DistanceSquared(this.board.position, eye) < 170 * 170) this.board.setEnabled(true);
    const fx = this.g.world.fx, amb = this.g.world.ambient; if ((s.owed || jobDone(s)) && this.near(BOARD.x, BOARD.z, 90)) fx.sprite(BOARD.x, 14.6 + .15 * Math.sin(G.time * 2), BOARD.z, .9, [2.4, 1.7, .5], .9, Spr.Spark, 1, G.time * .5);
    for (const l of this.live.values()) { const L = LOTS[l.id]; if (!l.site && l.t < 3) { l.t += dt; const k = Math.min(1, l.t / 2.6), e = 1 - Math.pow(1 - k, 3); l.m.position.y = l.y - L.h * (1 - e); if (k < .95) for (let n = 0; n < 3; n++) { const a = R() * 6.28, r = Math.max(2.4, L.r - 1); fx.emit({ p: V3(L.x + Math.cos(a) * r, heightAt(L.x + Math.cos(a) * r, L.z + Math.sin(a) * r) + .2, L.z + Math.sin(a) * r), v: V3(Math.cos(a) * 1.5, 1 + R() * 2, Math.sin(a) * 1.5), life: 1.4, s0: .3, s1: 1.4, c: [.5, .43, .34], a: .3, spr: Spr.Puff, drag: 2 }); } } if (!l.site && L.glow && G.night > .15) { const d = Math.hypot(eye.x - L.x, eye.z - L.z); if (d < 60) { const [a, y, b] = L.glow, c = Math.cos(L.ry), q = Math.sin(L.ry), p = V3(L.x + a * c + b * q, l.y + y, L.z - a * q + b * c); amb.lights.push({ p, r: 9, c: [1.5 * G.night, .85 * G.night, .35 * G.night] }); fx.sprite(p.x, p.y, p.z, 1.1, [1.8, 1, .4], .3 * G.night, Spr.Puff, 1); } } }
    this.builders(dt); this.residents(); this.inn.update(dt); this.road.update(dt); this.court.update(dt); this.hunt.update(dt, eye); this.cave.update(dt); if (this.party > 0) { this.party -= dt; if (R() < dt * 26) { const p = this.g.player.pos, a = R() * 6.28, r = 2 + R() * 7; fx.emit({ p: V3(p.x + Math.cos(a) * r, p.y + 5 + R() * 3, p.z + Math.sin(a) * r), v: V3(0, -.8, 0), life: 3, s0: .1, s1: .09, c: [[2, .8, .5], [.6, 1.6, 2], [2, 1.7, .5]][(R() * 3) | 0], a: .9, spr: Spr.Petal, turb: 3, spin: 6 }); } }
  }
  private crewHome() { for (const n of this.crew) { n.post = null; if (n.body.overlay) n.body.overlay = { ...n.body.overlay, w: 0, rate: 5 }; } this.crew = []; this.hammers.forEach(h => h.setEnabled(false)); }
  /** Townspeople come to the nearest building site and work on it by day. */
  private builders(dt: number) {
    const g = this.g, day = G.hour > 6.8 && G.hour < 19.2 && !this.f.town.feast && !this.s.trial; let site: Live | null = null, best = 75; if (day) for (const l of [...this.live.values(), ...this.f.crews.sites, ...this.f.land.sites] as Live[]) if (l.site) { const d = Vector3.Distance(l.m.position, g.player.pos); if (d < best) { best = d; site = l; } } if (!site) { if (this.crew.length) this.crewHome(); return; }
    if (!this.crew.length) { this.crew = BUILDERS.map(id => g.npcs.find(n => n.def.id === id)!).filter(n => n && !n.post).sort((a, b) => Vector3.Distance(a.pos, site!.m.position) - Vector3.Distance(b.pos, site!.m.position)).slice(0, 3); this.crew.forEach((n, i) => this.bring(n, this.stand(site!, i))); }
    this.beat += dt; const hit = Math.floor(this.beat / .85 + .36) !== Math.floor((this.beat - dt) / .85 + .36); this.crew.forEach((n, i) => { const q = this.stand(site!, i), h = this.hammers[i]; n.post = { ...q, speed: 2.6 }; this.fetch(n, q, dt); const busy = n.there && !n.talking; h.setEnabled(busy && n.body.model.root.isEnabled()); if (h.parent !== n.body.model.joints.handR) { h.parent = n.body.model.joints.handR; h.position.set(-.045, -.065, .01); h.rotation.set(Math.PI / 2, 0, 0); } if (busy) { n.body.overlay = { pose: ACT.hammer(this.beat + i * .27), w: 1, rate: 12 }; if (hit && i === 0 && best < 45) { const p = n.pos.add(V3(Math.sin(n.yaw) * .7, 1, Math.cos(n.yaw) * .7)); g.audio.play('hammer', p, .5); for (let k = 0; k < 4; k++) g.world.fx.emit({ p, v: V3((R() - .5) * 2, 1 + R(), (R() - .5) * 2), life: .6, s0: .05, s1: .02, c: [.8, .62, .38], spr: Spr.Leaf, g: 5, spin: 8 }); } } else if (n.body.overlay?.w) n.body.overlay = { ...n.body.overlay, w: 0, rate: 5 }; });
  }
  private stand(l: Live, i: number) { const k = 3.6 * l.m.scaling.x + .75, a = l.m.rotation.y + [0, 1.571, -1.571][i], o = [.9, -.6, .5][i], x = l.m.position.x + Math.sin(a) * k + Math.cos(a) * o, z = l.m.position.z + Math.cos(a) * k - Math.sin(a) * o; return { x, z, face: a + Math.PI }; }
  /** Someone called from afar and out of sight sets out from close by, on a side with a clear way to the place. */
  bring(n: Npc, q: { x: number; z: number }) { if (this.seen(n.pos) || Math.hypot(n.pos.x - q.x, n.pos.z - q.z) < 14) return; const col = this.g.world.col; for (const hidden of [true, false]) for (let k = 0; k < 14; k++) { const a = k * 2.4, r = 9 + (k % 3) * 3, x = q.x + Math.sin(a) * r, z = q.z + Math.cos(a) * r, p = V3(x, heightAt(x, z), z); if ((hidden && this.seen(p)) || Math.hypot(x - this.g.player.pos.x, z - this.g.player.pos.z) < 5) continue; let free = true; for (let u = .06; u <= 1 && free; u += .07) { const cx = lerp(q.x, x, u), cz = lerp(q.z, z, u), h = heightAt(cx, cz); free = waterLevel(cx, cz) < h && !col.resolve({ x: cx, y: h + .2, z: cz }, .32, 1.7); } if (!free) continue; n.pos.copyFrom(p); n.away = true; return; } }
  /** Keeps helping whoever is held up on the way. */
  fetch(n: Npc, q: { x: number; z: number }, dt: number) { const l = n.there || n.talking ? 0 : (this.late.get(n) ?? 0) + dt; if (l > 7) { this.late.set(n, 0); this.bring(n, q); } else this.late.set(n, l); }
  private late = new Map<Npc, number>();
  seen(p: Vector3) { const e = this.g.stage.camera.position, d = V3(p.x - e.x, 0, p.z - e.z), l = d.length(); return l < 90 && (d.x * Math.sin(this.g.cam.yaw) + d.z * Math.cos(this.g.cam.yaw)) / (l || 1) > .4; }
  /** Newcomers live their day near the quarters, the inn and their own doors. */
  /** Where each resident is now, for the map. */
  get around() { const s = this.s; return s.folk.map(id => { const lot = this.f.visits.lot(id), L = LOTS[lot ?? 'inn'], side = s.folk.indexOf(id) % 2 ? 2.7 : -2.7, n = this.folk.get('~' + id); return { id, x: n?.pos.x ?? L.x + side * Math.cos(L.ry) + 5.6 * Math.sin(L.ry), z: n?.pos.z ?? L.z - side * Math.sin(L.ry) + 5.6 * Math.cos(L.ry) }; }); }
  private residents() { const s = this.s; if (!s.folk.length || !this.f.ready('folk', .5)) return; const P: [number, number, number][] = []; const L = (id: string, a: number, b: number, f = 0) => { if (!stands(s, id)) return; const q = LOTS[id], c = Math.cos(q.ry), n = Math.sin(q.ry); P.push([q.x + a * c + b * n, q.z - a * n + b * c, q.ry + f]); }; for (let i = 0; i < 6; i++) L('h' + i, 1.6, 4.6, .3); L('craft1', 2.2, 4.8, -.4); L('trade1', -2.4, 5, .4); L('nature1', 2.6, 3.4, .6); L('trade2', -1.2, 3.8); L('monument', 2.6, 3.4, 3.4); L('inn', 5.6, 5.4, .8); L('craft2', -1.8, 3.4); L('nature2', 0, 3.6, 3); s.folk.forEach((id, i) => { const lot = this.f.visits.lot(id), own = lot && (G.hour < 10 || G.hour > 15 || i >= P.length) ? LOTS[lot] : null, side = s.folk.indexOf(id) % 2 ? 2.7 : -2.7, q: [number, number, number] | undefined = own ? [own.x + side * Math.cos(own.ry) + 5.6 * Math.sin(own.ry), own.z - side * Math.sin(own.ry) + 5.6 * Math.cos(own.ry), own.ry + .2] : P[i], key = '~' + id; if (!q || G.hour < 6 || G.hour > 22) { this.folk.free(key); return; } const d = Math.hypot(q[0] - this.g.player.pos.x, q[1] - this.g.player.pos.z); if (d > 100) this.folk.free(key); else if (d < 80) { const old = this.folk.get(key), at = (G.hour > 10 && G.hour < 16 && this.f.crews.station(id)?.at) || q; if (old) { if (!old.talking && !old.seat && Math.hypot((old.post?.x ?? 1e9) - at[0], (old.post?.z ?? 0) - at[1]) > .3) old.post = { x: at[0], z: at[1], face: at[2] }; } else { const w = this.person(id); if (w) this.folk.who(key, this.f.crews.dressed(id, w), at[0], at[1], at[2], true); } } }); }
  person(id: string): Stranger | null { return [...PARTIES.flatMap(p => p.two), ...GUESTS, ...TRAVELLERS, ...RESCUES].find(x => x.id === id) ?? this.court.party(id); }
}
void smooth; void pace;
