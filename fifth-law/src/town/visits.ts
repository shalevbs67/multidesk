import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from '../frontier';
import type { Npc } from '../characters/npc';
import type { Add, Task } from './settlement';
import { LOTS } from '../data/settle';
import { GATE_IN, HEART_MAX, HOME_LOTS, type Party, STOPS, WALK } from '../data/visits';
import { arrivals, arrive, atGate, flats, living, spread, GIFT_COST, greet, head, hearts, homeless, kind, type Kindness, kindToday, level, movein, newVisits, options, part, plots, settleAt, shown, type Visits } from '../quests/visits';
import { stands } from '../quests/settle';
import { DEN } from '../world/house';
import { heightAt } from '../world/layout';
import { G } from '../rendering/globals';
import { Spr } from '../rendering/fx';
import { V3 } from '../core/math';
import { lines, t } from '../localization/he';
import { ACT } from './folk';
import { area, homes, isPlot, plotAt, splitId } from '../quests/land';
import { design, TENANTS } from '../data/land';
import { teamOf } from '../quests/crews';
import { team } from '../data/crews';
/** The kind of room each land feels at home in. */
const ROOM: Record<string, string> = { verdania: 'wood', solmara: 'hearth', aquarion: 'shell', frostveil: 'hearth', aetheria: 'shell', titanis: 'wood', drakoria: 'hearth' };
const R = Math.random, KEYS = ['visit0', 'visit1', 'visit2'];
/** Hosting: a pair from another land walks through town with the founder. Settling: a plot, a neighbourhood and a door that can be knocked on. */
export class Visiting {
  private busy = false; private told = ''; private bye: { t: number } | null = null; private mood: { n: number; t: number } | null = null; private pots = new Map<string, Mesh[]>(); private wait = 2; private met: string | null = null;
  constructor(private f: Frontier) {}
  private get g() { return this.f.g; } private get c() { return this.f.settle; } get s(): Visits { return this.f.s.visits ??= newVisits(); }
  sync() { this.busy = false; this.told = ''; this.bye = null; this.mood = null; this.met = null; for (const k of KEYS) this.c.folk.free(k); for (const L of this.pots.values()) L.forEach(m => this.f.life.drop(m)); this.pots.clear(); if (this.c.open) movein(this.s, this.c.s); }
  /** The pair in town now, greeted or still at the gate. */
  get party(): Party | null { return this.c.open && stands(this.c.s, 'inn') && !this.f.town.feast ? (this.s.host || (G.hour > 8 && G.hour < 19.5) ? atGate(this.s, this.c.day) : null) : null; }
  /** Two, and now and then a third who came along: one visit in three, and always when the hosts invite whole groups to the lodging house. */
  private guests(p: Party): Party['two'][number][] { const C = this.f.crews, more = this.s.n % 3 === 2 || (!!C.s.built.lodge && C.wayOf('hosts') === 2); if (!more) return [...p.two]; const q = p.two[this.s.n % 2]; return [...p.two, { ...q, woman: !q.woman, dye: [q.dye[1], q.dye[2], q.dye[0]] }]; }
  get pair(): Npc[] { return KEYS.map(k => this.c.folk.get(k)).filter((n): n is Npc => !!n); }
  get where() { const n = this.pair[0]; return n ? V3(n.pos.x, n.pos.y, n.pos.z) : this.party ? V3(GATE_IN.x, heightAt(GATE_IN.x, GATE_IN.z), GATE_IN.z) : null; }
  land(id: string) { return t(`regions.${id}.name`); }
  task(): Task | null { const p = this.party, h = this.s.host; if (!p) return null; const to = STOPS.find(x => x.id === h?.to), w = this.where!; return { id: 'visit', title: t('visit.title', { land: this.land(p.id) }), text: !h ? t('visit.gate') : to ? t('visit.to', { place: t('visit.stop.' + to.id) }) : t('visit.ask'), n: h?.stops.length ?? 0, of: WALK, at: to ? V3(to.x, heightAt(to.x, to.z) + 2.4, to.z) : w.add(V3(0, 2.4, 0)) }; }
  marks() { const w = this.party ? this.where : null; return w ? [{ x: w.x, z: w.z, k: 'flag' }] : []; }
  // ---------------------------------------------------------------- doors
  private door(lot: string, u = 0) { const L = this.site(lot)!, d = L.door + 1.15 + (Math.abs(u) > 5 ? 3.2 : 0), x = L.x + Math.sin(L.ry) * d + u * Math.cos(L.ry), z = L.z + Math.cos(L.ry) * d - u * Math.sin(L.ry); return V3(x, heightAt(L.x, L.z), z); }
  lot(id: string) { const l = this.s.homes[id]; return l && (isPlot(l) ? this.site(l) : stands(this.c.s, l)) ? l : null; }
  /** Where a home is: its middle, the way its door looks, how far the door is, and half the width of its front. */
  site(lot: string): { x: number; z: number; ry: number; door: number; wide: number } | null { if (!isPlot(lot)) { const L = LOTS[lot]; return { x: L.x, z: L.z, ry: L.ry, door: L.solid[0][3] ?? 3, wide: 2.7 }; } const S = this.f.land.s, [n, i] = splitId(lot), a = area(S, n), h = a?.lots[i]; if (!a || !h || h.left || S.move?.what === lot) return null; const [x, z, ry] = plotAt(a, i), d = design(h.k); return { x, z, ry, door: d.door ?? 3, wide: d.row ? 14 : 2.7 }; }
  /** Where a resident spends the time in front of the house. */
  yard(id: string, lot: string): [number, number, number] | null { const L = this.site(lot); if (!L) return null; const O = living(this.s, lot), i = Math.max(0, O.indexOf(id)), u = L.wide > 5 ? ((i * 5) % 11 - 5) * 2.4 : this.c.s.folk.indexOf(id) % 2 ? 2.7 : -2.7, v = L.wide > 5 ? 5.9 + (i % 3) * .7 : 5.6; return [L.x + u * Math.cos(L.ry) + v * Math.sin(L.ry), L.z - u * Math.sin(L.ry) + v * Math.cos(L.ry), L.ry + .2 + (L.wide > 5 ? (i % 5 - 2) * .5 : 0)]; }
  /** A house was taken elsewhere: the families go with it. */
  follow(from: string, to: string) { for (const id of living(this.s, from)) this.s.homes[id] = to; this.pots.get(from)?.forEach(m => this.f.life.drop(m)); this.pots.delete(from); }
  /** The doorstep of a resident. */
  doorOf(id: string) { const l = this.lot(id); return l && this.door(l); }
  /** One step closer, whatever else was done today. */
  closer(id: string) { const h = (this.s.hearts[id] ??= { n: 0, day: 0 }); h.n = Math.min(HEART_MAX, h.n + 1); }
  offers(p: Vector3, add: Add) {
    if (!this.c.open || this.busy) return; const P = this.party, n = this.pair; if (P && !this.bye) for (const q of n) { const d = Math.hypot(q.pos.x - p.x, q.pos.z - p.z); if (d < 3 && !this.s.host?.to) { add(.2 + d * .1, t(this.s.host ? 'visit.next' : 'visit.greet', { land: this.land(P.id) }), () => void (this.s.host ? this.lead() : this.hello())); break; } }
    if (G.hour < 7 || G.hour > 22) return; for (const lot of [...HOME_LOTS.filter(l => stands(this.c.s, l) && this.f.land.wheels.what !== l), ...homes(this.f.land.s).map(h => h.id)]) {
      const S = this.site(lot); if (!S || Math.hypot(p.x - S.x, p.z - S.z) > 22) continue; const q = (S.wide > 5 ? [0, -13.4, 13.4] : [0]).map(u => this.door(lot, u)).find(q => Math.hypot(p.x - q.x, p.z - q.z) < 2 && Math.abs(p.y - q.y) < 3); if (!q) continue; const L = this.c.s.folk.filter(id => this.s.homes[id] === lot), who = L.find(id => !kindToday(this.s, id, this.c.day)) ?? L[0], o = q.clone(); o.x += Math.sin(S.ry) * .4; o.z += Math.cos(S.ry) * .4;
      const go = (id: string) => { this.g.audio.play('thud', q, .5); void this.g.adv.enterDen(id, o, S.ry); }; const din = this.f.dinner.who; if (din && L.includes(din)) add(.4, t('dinner.in', { name: this.c.name(din) }), () => go(din)); if (L.length > 1) add(.8, t('visit.doors', { n: L.length }), () => void this.doors(L, go)); else if (who) add(.8, t('visit.knock', { name: this.c.name(who) }), () => go(who)); break;
    }
  }
  /** Many families behind one front: whose door? */
  private async doors(L: string[], go: (id: string) => void) { this.busy = true; let k: string | null = null; try { k = await this.g.ui.choose(t('visit.whose'), t('visit.whoseSub', { n: L.length }), L.map(id => ({ id, icon: kindToday(this.s, id, this.c.day) ? 'check' : team(teamOf(this.f.crews.s, id)).icon, name: this.c.name(id), desc: t('visit.hearts', { n: hearts(this.s, id), all: HEART_MAX }) })), t('matter.later')); } finally { this.busy = false; } if (k) go(k); }
  // ---------------------------------------------------------------- a guest at home
  /** The neighbour is in, or the founder has left again. */
  home(id: string | null) { const F = this.c.folk; if (this.met) { F.free('~' + this.met); this.met = null; } this.f.dinner.lay(id); if (!id || this.f.dinner.on) return; const w = this.c.person(id); if (!w) return; F.free('~' + id); const n = F.who('~' + id, w, DEN.x + 1.6, DEN.z - .4, .2); if (!n) return; n.pos.y = DEN.y; n.post = { x: DEN.x + 1.6, z: DEN.z - .4, face: .3 }; this.met = id; }
  indoors(p: Vector3, add: Add) { this.f.dinner.offers(p, add); const id = this.met, n = id ? this.c.folk.get('~' + id) : null; if (!id || !n || this.busy) return; const d = Math.hypot(p.x - n.pos.x, p.z - n.pos.z); if (d < 3.2) add(.3 + d * .1, t('prompt.talk', { name: this.c.name(id) }), () => void this.chat(id, n)); }
  private async chat(id: string, n: Npc) {
    const c = this.c, g = this.g, name = c.name(id), v = this.s, day = c.day, f = c.person(id)!.f, L = lines('visit.story.' + f); this.busy = true; try {
      const h = hearts(v, id); await c.chat(n, name, [t(h >= 4 ? 'visit.hi.close' : h >= 2 ? 'visit.hi.warm' : 'visit.hi.new'), L[(day + id.length) % L.length]]); if (kindToday(v, id, day)) { g.ui.toast(t('visit.tomorrow')); return; }
      const k = await g.ui.choose(name, t('visit.hearts', { n: h, all: HEART_MAX }), [{ id: 'tea', icon: 'water', name: t('visit.do.tea'), desc: t('visit.do.teaDo') }, { id: 'help', icon: 'home', name: t('visit.do.help'), desc: t('visit.do.helpDo') }, { id: 'gift', icon: 'gem', name: t('visit.do.gift'), desc: t('visit.do.giftDo'), tag: t('items.cost', { n: GIFT_COST }) }]) as Kindness | null; if (!k || (k === 'gift' && !this.f.spend(GIFT_COST))) return;
      const up = kind(v, id, k, day), now = hearts(v, id); g.adv.reach(1.2); g.audio.play(k === 'tea' ? 'water_gather' : k === 'gift' ? 'gift' : 'hammer', g.player.pos, .7); this.f.hearts(n.pos.add(V3(0, 1.7, 0)), 14 + up * 8, [2.4, 1.1, 1.2]); n.body.overlay = { pose: ACT.cheer(R(), 0), w: 1, rate: 8 }; await c.chat(n, name, [t('visit.thanks.' + k)]); n.body.overlay = { ...n.body.overlay!, w: 0, rate: 6 };
      if (up) g.ui.toast(t('visit.hearts', { n: now, all: HEART_MAX }), h < 3 && now >= 3 ? t('visit.friend') : h < HEART_MAX && now >= HEART_MAX ? t('visit.family') : undefined); if (now >= 3) c.gift((['nectar', 'shards', 'lure'] as const)[(day + id.length) % 3]); if (h < 3 && now >= 3) { this.bloom(); c.deed(1); } if (h < HEART_MAX && now >= HEART_MAX) c.gift('part'); void g.saveTo('auto', true);
    } finally { this.busy = false; }
  }
  /** Friends plant flowers on both sides of their door. */
  private bloom() { for (const id of this.c.s.folk) { const lot = this.lot(id); if (!lot || this.pots.has(lot) || this.site(lot)!.wide > 5 || hearts(this.s, id) < 3) continue; const L = this.site(lot)!, q = this.door(lot), s = Math.sin(L.ry), c = Math.cos(L.ry); this.pots.set(lot, [-1.7, 1.7].map(u => this.f.life.put('planter', q.x + u * c - s * .5, q.z - u * s - c * .5, L.ry, { pack: this.g.world.packs.town, s: .8, far: 90, wave: true }))); } }
  // ---------------------------------------------------------------- a new home
  private async settle(id: string) {
    const c = this.c, g = this.g, F = flats(this.s, this.f.land.s), L = plots(this.s, c.s), name = c.name(id); this.busy = true; try {
      if (!L.length && !F.length) { settleAt(this.s, c.s, id); g.ui.toast(t('visit.shares', { name })); return; } const k = await g.ui.choose(t('visit.where', { name }), t('visit.whereSub'), [...(F.length ? [{ id: F[0], icon: 'home', name: t('visit.flat'), desc: t('visit.flatDo', { n: F.length }) }] : []), ...L.map(a => ({ id: a.lot, icon: ({ heart: 'home', green: 'leaf', edge: 'horse' })[a.id], name: t(`visit.area.${a.id}.name`), desc: t(`visit.area.${a.id}.desc`) }))], t('visit.self')), lot = settleAt(this.s, c.s, id, k ?? L[0]?.lot ?? F[0]); if (lot) c.work(lot); g.adv.say(name, t(lot ? 'visit.builds' : 'visit.moved'), 'gift'); void g.saveTo('auto', true);
    } finally { this.busy = false; }
  }
  /** Flats fill up: first whoever shares a house, then new families, a few each day. */
  private newcomers() { const c = this.c, L = this.f.land.s, g = this.g, S = spread(this.s, c.s, L); if (S.length) { g.adv.say(t('visit.flatTitle'), t('visit.spread', { n: S.length }), 'gift'); void g.saveTo('auto', true); return; } if (G.hour < 8 || G.hour > 18) return; const N = arrivals(this.s, c.s, L, c.day); if (!N.length) return; g.adv.say(t('visit.tenants', { n: L.came }), N.map(id => c.name(id)).join(', '), 'gift'); if (L.came === TENANTS.length) c.deed(2); void g.saveTo('auto', true); }
  // ---------------------------------------------------------------- the walk
  private async talk(L: readonly string[], i = 0) { const n = this.pair[i] ?? this.pair[0]; if (n) await this.c.chat(n, t('visit.folk.' + this.party!.two[i].id), L); }
  private async hello() { const p = this.party; if (!p || this.busy) return; this.busy = true; try { await this.talk(lines(`visit.${p.id}.hello`)); if (!greet(this.s, this.c.day)) return; this.c.track = 'visit'; } finally { this.busy = false; } await this.lead(); }
  private async lead() { const v = this.s, h = v.host; if (!h || h.to || this.busy) return; if (shown(v)) { await this.farewell(); return; } this.busy = true; try { const L = options(v, this.c.s), id = await this.g.ui.choose(t('visit.where2'), t(`visit.${h.id}.hint`), L.map(x => ({ id: x.id, icon: 'flag', name: t('visit.stop.' + x.id), desc: t('visit.stopDo.' + x.id) })), t('matter.later')); if (id && head(v, id)) { this.c.track = 'visit'; this.g.ui.toast(t('visit.follow')); void this.g.saveTo('auto', true); } } finally { this.busy = false; } }
  private async here() {
    const v = this.s, h = v.host!, stop = h.to!, k = arrive(v); this.busy = true; this.mood = { n: k, t: 0 }; try { const g = this.g; this.f.hearts(this.pair[0].pos.add(V3(0, 1.8, 0)), 8 + k * 14, k ? [2.4, 1.4, .8] : [1, 1.2, 1.6]); g.audio.play(k ? 'chime' : 'talk', g.player.pos); await this.talk([t('visit.say.' + stop), lines(`visit.feel${k}`)[(v.n + h.stops.length) % lines(`visit.feel${k}`).length]], h.stops.length % 2); } finally { this.busy = false; } if (shown(v)) await this.farewell(); else await this.lead();
  }
  private async farewell() {
    const v = this.s, h = v.host, c = this.c, g = this.g; if (!h || this.busy) return; this.busy = true; try {
      await this.talk([t(h.likes >= 4 ? 'visit.end.great' : h.likes >= 2 ? 'visit.end.good' : 'visit.end.fine'), t(`visit.${h.id}.bye`)]); const r = part(v, c.day, c.s.folk); if (!r) return; if (c.track === 'visit') c.track = null; const C = this.f.crews.s, room = this.f.crews.on && !!C.built.lodge && !C.rest.includes('inn'); this.f.pay(r.pay + (room ? 8 : 0) + (room && ['wood', 'shell', 'hearth'][this.f.crews.wayOf('inn')] === ROOM[r.id] ? 10 : 0) + this.f.crews.wayOf('hosts') * (room ? 3 : 0)); this.bye = { t: 0 }; g.adv.say(t('visit.bond', { land: this.land(r.id) }), t('visit.bondAt', { n: level(v, r.id), all: 5 }), 'gift'); if (r.up) c.gift(r.up % 2 ? 'part' : 'nectar'); if (r.stay) { g.adv.say(t('visit.folk.' + r.stay), t('settle.stays'), 'gift'); c.welcome(r.stay); } c.deed(r.likes >= 4 ? 2 : 1);
    } finally { this.busy = false; }
  }
  update(dt: number, sky: boolean) {
    if (!this.c.open || sky) return; const c = this.c, g = this.g, P = g.player, p = P.pos, v = this.s, free = P.state === 'foot' && !g.busy && !g.ui.talking && !g.ui.choosing && !this.busy;
    if (free && (this.wait -= dt) < 0) { this.wait = 1.5; movein(v, c.s); this.newcomers(); this.bloom(); const id = homeless(v, c.s); if (id && Math.hypot(p.x, p.z) < 190) { void this.settle(id); return; } }
    if (this.bye) { this.bye.t += dt; const L = this.pair; L.forEach((n, i) => { n.post = { x: GATE_IN.x - 4 - i * 1.6, z: GATE_IN.z - 22, speed: 2.4 }; if (this.bye!.t < 2.2) n.body.overlay = { pose: ACT.cheer(this.bye!.t, i), w: 1, rate: 8 }; else if (n.body.overlay) n.body.overlay = { ...n.body.overlay, w: 0, rate: 5 }; }); if (!L.length || (this.bye.t > 9 && L.every(n => !c.seen(n.pos) || Math.hypot(n.pos.x - p.x, n.pos.z - p.z) > 40)) || this.bye.t > 40) { this.bye = null; KEYS.forEach(k => c.folk.free(k)); } return; }
    const who = this.party; if (!who) { if (!this.busy) KEYS.forEach(k => c.folk.free(k)); return; } const h = v.host, near = c.near(GATE_IN.x, GATE_IN.z, 85), inTown = Math.hypot(p.x, p.z) < 200; if (!h && this.told !== who.id + v.n && inTown && free) { this.told = who.id + v.n; g.ui.toast(t('visit.come', { land: this.land(who.id) })); g.audio.play('horn', undefined, .3); } if (!h && !near) { KEYS.forEach(k => c.folk.free(k)); return; } if (h && !inTown) return;
    const L = this.guests(who).map((q, i) => { const old = c.folk.get(KEYS[i]), a = P.yaw + Math.PI + [-.5, .5, 0][i], n = c.folk.who(KEYS[i], q, h ? p.x + Math.sin(a) * 3 : GATE_IN.x + [0, 1.5, -1.4][i], h ? p.z + Math.cos(a) * 3 : GATE_IN.z + i * .5, .46); if (n && !old && !h) n.post = { x: n.pos.x, z: n.pos.z, face: .46 }; return n; }); if (!L[0]) return; if (this.mood && (this.mood.t += dt) > 3.4) this.mood = null;
    L.forEach((n, i) => {
      if (!n) return; const d = Math.hypot(n.pos.x - p.x, n.pos.z - p.z), act = this.mood ? (this.mood.n ? ACT.cheer(G.time, i * 2) : ACT.think(G.time + i)) : !h && d > 9 ? (i ? ACT.think(G.time) : null) : null; if (act && !n.talking) n.body.overlay = { pose: act, w: this.mood && this.mood.t > 2.8 ? 0 : 1, rate: 7 }; else if (n.body.overlay?.w) n.body.overlay = { ...n.body.overlay, w: 0, rate: 5 }; if (!h || n.talking || this.busy) return;
      if (P.state !== 'foot') { n.post = { x: n.pos.x, z: n.pos.z, face: Math.atan2(p.x - n.pos.x, p.z - n.pos.z) }; return; } if (d > 3) { const a = Math.atan2(n.pos.x - p.x, n.pos.z - p.z) + [-.5, .5, 1.5][i] * Math.min(1, 6 / d); n.post = { x: p.x + Math.sin(a) * 2.1, z: p.z + Math.cos(a) * 2.1, speed: d > 16 ? 8.2 : d > 7 ? 6.8 : 4.5 }; if (d > 34) c.bring(n, n.post); else if (d > 13) c.fetch(n, n.post, dt); } else n.post = { x: n.pos.x, z: n.pos.z, face: Math.atan2(p.x - n.pos.x, p.z - n.pos.z) };
    });
    const n = L[0]; if (!h?.to && !n.talking && c.near(n.pos.x, n.pos.z, 45)) g.world.fx.sprite(n.pos.x, n.pos.y + 2.4 + .06 * Math.sin(G.time * 2), n.pos.z, .42, [2.4, 1.8, .6], .95, Spr.Spark, 1);
    if (h?.to && free && P.onGround) { const q = STOPS.find(x => x.id === h.to)!; if (Math.hypot(p.x - q.x, p.z - q.z) < 7.5 && Math.hypot(n.pos.x - p.x, n.pos.z - p.z) < 11) void this.here(); }
  }
}
