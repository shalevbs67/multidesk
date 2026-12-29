import type { Works } from './index';
import { Animal, coat, loadHerd } from '../creatures/animal';
import { Npc } from '../characters/npc';
import { Humanoid } from '../characters/humanoid';
import { loadModel } from '../core/assets';
import { type Cup, CUPS, LAPS, PADDOCK, type Skill, SKILLS, TACK, TACK_COST, TACK_FOR, TACK_MAX } from '../data/more';
import { COATS } from '../data/frontier';
import { cupOpen, drill, fit, placed, skill, stud, trained } from '../quests/more';
import { heightAt, LAP, TRACK, trackAt, trackDist, trackPoint } from '../world/layout';
import type { Put } from '../world/instances';
import type { Row } from '../ui/ui';
import type { Add } from '../town/settlement';
import { clamp, damp, lerp, V3 } from '../core/math';
import { t } from '../localization/he';
interface Rival { a: Animal; n: Npc; s: number; off: number; to: number; v: number; pace: number; done: number }
interface Go { kind: 'race' | Skill; cup: Cup | null; h: number; t: number; /** distance along the track */ s: number; last: number; out: number; i: number; good: number; end: number; limit: number; side: number }
const R = Math.random, GATES = 12, RIDERS = [['villager_b', 1.6, .6, .5], ['villager_a', .55, 1.3, .8], ['villager_b', .6, .8, 1.7]] as const, clock = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;
/** The oval beside the founder's house: three cups against three riders, three kinds of training, and better gear. */
export class Track {
  go: Go | null = null; private riv: Rival[] = []; private bodies: Promise<void> | null = null; /** where the next turn or jump is, for the marker */ aim: { x: number; y: number; z: number } | null = null;
  constructor(private w: Works) {}
  private get f() { return this.w.f; } private get g() { return this.w.f.g; }
  build() {
    const g = this.g, w = g.world, T = TRACK, prop = w.mats.prop, P = this.w.pack, F: Put[] = [], y = (x: number, z: number) => heightAt(x, z);
    for (const o of [T.w + .9, -T.w - .9]) { const len = 4 * (T.a - T.b) + 2 * Math.PI * (T.b + o), n = Math.round(len / 4.02); for (let i = 0; i < n; i++) { const p = trackPoint(this.even(i / n, o), o); if (p.x > T.x + 17 && Math.abs(p.z - T.z) < 4.2) continue; F.push({ x: p.x, y: y(p.x, p.z) - .03, z: p.z, ry: p.yaw + Math.PI / 2, s: len / n / 4.02 }); w.col.box(p.x, p.z, 2.05, .1, p.yaw + Math.PI / 2, T.h - 1, T.h + 1); } }
    P.stamp('trackfence', prop, F, { cell: 60, far: 210 });
    this.w.put('racegate', T.x, T.z - T.b, Math.PI / 2, { far: 330 }); for (const q of [-6.4, 6.4]) w.col.circle(T.x, T.z - T.b + q, 1.05, T.h - 1, T.h + 7);
    for (const x of PADDOCK.hurdles.x) this.w.put('hurdle', x, PADDOCK.hurdles.z, Math.PI / 2, { far: 150 }); for (const x of PADDOCK.poles.x) { this.w.put('slalom', x, PADDOCK.poles.z, 0, { far: 130 }); w.col.circle(x, PADDOCK.poles.z, .12, T.h - 1, T.h + 2); }
    for (const [x, z, r] of PADDOCK.stands) { this.w.put('stands', x, z, r, { far: 240 }); w.col.box(x, z - 1.2, 4.7, 1.6, r, T.h - 2, T.h + 3.4); }
    const S = PADDOCK.shed; this.w.put('tackshed', S.x, S.z, S.ry, { far: 220 }); w.col.box(S.x + 1.9, S.z, 3, .25, Math.PI / 2, T.h - 2, T.h + 4); for (const q of [-2.95, 2.95]) w.col.box(S.x + .9, S.z + q, .15, 1, Math.PI / 2, T.h - 2, T.h + 3);
  }
  /** Even steps along an offset line, given as middle-line distance. */
  private even(u: number, o: number) { const T = TRACK, L = T.a - T.b, c = Math.PI * T.b, C = Math.PI * (T.b + o); let d = u * (4 * L + 2 * C); if (d < L) return d; d -= L; if (d < C) return L + d / C * c; d -= C; if (d < 2 * L) return L + c + d; d -= 2 * L; if (d < C) return 3 * L + c + d / C * c; return 3 * L + 2 * c + d - C; }
  /** Three riders and their horses arrive the first time the founder comes near. */
  private arrive() { return this.bodies ??= (async () => { const g = this.g, H = await loadHerd(g.stage, 'horse.glb', 3); for (const [i, m] of H.entries()) { g.dressUp(m, 1.5); coat(m, COATS[[3, 2, 5][i]]); const a = new Animal(g.world, m, 'horse', 1.12); a.body.onStep = (_x, _z, v) => { if (this.go && v > 4) g.audio.play('hoof', a.pos, .5); }; const [k, ...dye] = RIDERS[i], b = await loadModel(g.stage, k + '.glb', null, [dye[0], dye[1], dye[2]]); g.dressUp(b, 1); const [x, z, r] = PADDOCK.wait[i], n = new Npc({ id: 'racer' + i, x: x + 1.5, z: z + .9, face: r, idle: i, quiet: true }, new Humanoid(b), g.world.col); a.on = true; g.npcs.push(n); this.riv.push({ a, n, s: 0, off: 0, to: 0, v: 0, pace: 0, done: 0 }); } this.rest(); })(); }
  private rest() { this.riv.forEach((q, i) => { const [x, z, r] = PADDOCK.wait[i]; q.n.seat = null; q.n.body.model.root.rotationQuaternion = null; q.n.pos.set(x + 1.5, heightAt(x + 1.5, z + .9), z + .9); q.n.yaw = r; q.a.place(x, z, r + .5); }); }
  // ---------------------------------------------------------------- at the shed
  /** The horse that will run: the one beside the founder, or the one last ridden. */
  private pick() { const H = this.f.s.horses, h = this.f.horses, free = (i: number) => i < H.length && h.free(i), k = this.f.s.mount; return free(k) ? k : H.findIndex((_, i) => free(i)); }
  offers(p: { x: number; y: number; z: number }, add: Add) { const S = PADDOCK.shed, d = Math.hypot(p.x - S.x + 1.6, p.z - S.z); if (!this.go && d < 4.4) add(1 + d * .2, t('track.open'), () => void this.menu()); }
  async menu() {
    const f = this.f, g = this.g, h = this.pick(); if (h < 0) { g.ui.toast(t(f.s.horses.length ? 'track.away' : 'horse.none')); return; } const m = f.more, S = stud(m, h), name = f.horses.name(f.s.horses[h]), stars = (n: number) => '●'.repeat(n) + '○'.repeat(Math.max(0, 5 - n));
    const L: Row[] = [...CUPS.map(c => ({ id: c.id, icon: 'medal', name: t(`track.cup.${c.id}`), desc: cupOpen(m, c.id) ? t('track.prize', { n: c.pay[0] }) : t('track.locked', { n: c.after }), tag: m.wins.includes(c.id) ? t('track.won') : '', off: !cupOpen(m, c.id) })), ...SKILLS.map(k => ({ id: k, icon: k === 'speed' ? 'boost' : k === 'turn' ? 'air' : 'up', name: t(`track.drill.${k}`), desc: t(`track.drillSub.${k}`), tag: stars(trained(S, k)) })), { id: 'tack', icon: 'act', name: t('track.tack'), desc: t('track.tackSub') }];
    const id = await g.ui.choose(t('track.title', { name }), m.best ? t('track.best', { t: clock(m.best) }) : t('track.sub'), L); if (!id) return; if (id === 'tack') { await this.tack(h); return; } await this.start(id as Skill, CUPS.find(c => c.id === id) ?? null, h);
  }
  private async tack(h: number) { const f = this.f, g = this.g; for (; ;) { const S = stud(f.more, h), id = await g.ui.choose(t('track.tack'), t('track.tackSub'), TACK.map(k => { const n = S.gear[k], c = TACK_COST[n]; return { id: k, icon: 'act', name: t(`track.gear.${k}`), desc: t(`track.gearSub.${TACK_FOR[k]}`), tag: n >= TACK_MAX ? t('track.full') : t('items.cost', { n: c }), off: n >= TACK_MAX }; })) as (typeof TACK)[number] | null; if (!id) return; if (!f.spend(TACK_COST[S.gear[id]])) continue; fit(S, id); g.audio.play('hammer'); g.ui.toast(t(`track.gear.${id}`), t('track.fitted')); void g.saveTo('auto', true); } }
  // ---------------------------------------------------------------- the run
  async start(kind: Go['kind'], cup: Cup | null, h: number) {
    const g = this.g, f = this.f, m = f.horses.mine[h], S = stud(f.more, h); g.busy = true; await this.arrive(); await g.ui.fade(() => { const T = TRACK; let x: number, z: number, yaw: number, s = -4; if (cup || kind === 'speed') { const p = trackPoint(s, cup ? -3 : 0); ({ x, z, yaw } = p); } else { x = kind === 'turn' ? -160.5 : -165.8; z = kind === 'turn' ? PADDOCK.poles.z + 2.4 : PADDOCK.hurdles.z; yaw = -Math.PI / 2; s = 0; } void T;
      g.player.teleport(V3(x, heightAt(x, z), z)); m.a.on = true; m.a.place(x, z, yaw); f.horses.leave(); f.horses.mount(m); g.cam.mode = 'third'; g.cam.yaw = yaw; g.cam.pitch = .14; g.cam.snap(m.a.pos.add(V3(0, 1.6, 0)));
      this.go = { kind: cup ? 'race' : kind, cup, h, t: -3.4, s, last: trackDist(x, z), out: 0, i: 0, good: 0, end: 0, limit: 11.5 + .5 * trained(S, 'speed'), side: 0 };
      if (cup) this.riv.forEach((q, i) => { q.s = -4 - (i === 2 ? 2.6 : 0); q.off = q.to = [-.4, 2.4, .9][i]; q.v = 0; q.done = 0; q.pace = cup.pace[i] * (.985 + R() * .03); q.n.seat = () => { const o = V3(); q.a.seat(o, .95 * q.n.body.k); return { pos: o, rot: q.a.rotation, yaw: q.a.yaw, speed: q.a.v }; }; }); }); g.busy = false;
  }
  /** Horses wait for the word, and the grass outside the track is slow. */
  get hold() { return !!this.go && this.go.t < 0; }
  get drag() { const q = this.go, m = q && this.f.horses.mine[q.h]; return q && (q.kind === 'race' || q.kind === 'speed') && m && Math.abs(trackAt(m.a.pos.x, m.a.pos.z)) > TRACK.w + .4 ? .62 : 1; }
  get hud() { const q = this.go; if (!q || q.t < 0) return null; if (q.kind === 'race') { const p = this.place(q); return { t: clock(q.t), n: `${Math.min(LAPS, Math.floor(Math.max(0, q.s) / LAP) + 1)}/${LAPS}`, medal: ['gold', 'silver', 'bronze', 'none'][p], goal: `${p + 1}/4` }; } return { t: clock(q.t), n: `${q.i}/${this.of(q.kind)}`, medal: 'gold', goal: String(q.good) }; }
  private of(k: Go['kind']) { return k === 'speed' ? GATES : k === 'turn' ? PADDOCK.poles.x.length : PADDOCK.hurdles.x.length; }
  private place(q: Go) { return this.riv.filter(r => r.done || r.s > q.s).length; }
  stop() { if (!this.go) return; this.go = null; this.aim = null; if (this.riv.length) this.rest(); }
  private finish(q: Go) {
    const g = this.g, f = this.f, m = f.more; this.aim = null; if (q.kind === 'race') { const p = this.place(q), r = placed(m, q.cup!.id, p, q.t); g.audio.play(p < 3 ? 'gift' : 'chime'); g.adv.say(t(`track.place.p${p}`), `${clock(q.t)}${r.best ? ' · ' + t('race.record') : ''}`, 'gift'); if (r.pay) f.pay(r.pay); if (r.first) { f.settle.deed(2); const n = CUPS.find(c => c.after === m.wins.length); if (n) g.ui.toast(t(`track.cup.${n.id}`), t('track.opens')); } f.hearts(g.player.pos.add(V3(0, 1.5, 0)), p < 3 ? 40 : 14, [2.4, 1.9, .7]); }
    else { const k = q.kind, S = stud(m, q.h), n = Math.round(4 * q.good / this.of(k)) + (q.good === this.of(k) ? 1 : 0), up = n > 0 && drill(S, k, n), name = f.horses.name(f.s.horses[q.h]); g.audio.play(up ? 'gift' : 'chime'); g.adv.say(up ? t('track.up', { name }) : t('track.did', { n: q.good, all: this.of(k) }), up ? t(`track.now.${k}`) : n ? t('track.closer') : t('track.again'), 'chime'); f.hearts(g.player.pos.add(V3(0, 1.5, 0)), up ? 40 : 12, [2.4, 1.6, .8]); }
    void g.saveTo('auto', true); this.go = null; setTimeout(() => { if (!this.go && this.riv.length) this.rest(); }, 6000);
  }
  update(dt: number, eye: { x: number; y: number; z: number }, sky: boolean) {
    const g = this.g, p = g.player.pos, near = Math.hypot(p.x - TRACK.x, p.z - TRACK.z); if (!sky && near < 95) void this.arrive(); for (const q of this.riv) q.n.out = !sky && near < 190;
    const q = this.go; if (q) this.step(dt, q); const E = V3(eye.x, eye.y, eye.z); for (const r of this.riv) { const a = r.a; a.on = !sky; if (!q || q.kind !== 'race') { a.go(dt, null, 0); a.body.p.graze = Math.sin(performance.now() / 4000 + a.pos.x) > .4 ? .7 : 0; } else a.body.p.graze = 0; a.draw(dt, E); }
  }
  private step(dt: number, q: Go) {
    const g = this.g, m = this.f.horses.mine[q.h], a = m.a, was = q.t; if (this.f.horses.ride !== m) { this.stop(); g.ui.toast(t('track.quit')); return; } q.t += dt; if (q.t < 0) { if (Math.ceil(-q.t) !== Math.ceil(-was) && -q.t <= 3) { g.audio.play('count'); g.ui.toast(String(Math.ceil(-q.t)), ' '); } } else if (was < 0) { g.audio.play('go'); g.ui.toast(t('race.go'), t(q.kind === 'race' ? `track.cup.${q.cup!.id}` : `track.drill.${q.kind}`)); }
    if (q.kind === 'race' || q.kind === 'speed') {
      // progress counts only on the track, and nobody gains by cutting across
      const s = trackDist(a.pos.x, a.pos.z); let d = s - q.last; if (d > LAP / 2) d -= LAP; else if (d < -LAP / 2) d += LAP; if (Math.abs(trackAt(a.pos.x, a.pos.z)) < TRACK.w + 3 && Math.abs(d) < 16) { q.s += d; q.last = s; q.out = 0; } else if ((q.out += dt) > 1.6) { q.out = -4; g.ui.toast(t('track.back')); }
      const n = trackPoint(q.last + 15); this.aim = q.out ? { x: trackPoint(q.last + 3).x, y: TRACK.h + 2, z: trackPoint(q.last + 3).z } : { x: n.x, y: TRACK.h + 3, z: n.z };
      if (q.kind === 'race') { for (const r of this.riv) this.run(dt, r, q); if (q.s >= LAP * LAPS) this.finish(q); } else { const want = (q.i + 1) * LAP / GATES; if (q.s >= want) { const lim = (q.i + 1) * (LAP / GATES / q.limit) + 1.6; if (q.t <= lim) { q.good++; g.audio.play('ring'); } else g.audio.play('ui'); if (++q.i >= GATES) this.finish(q); } }
      return;
    }
    const L = q.kind === 'turn' ? PADDOCK.poles : PADDOCK.hurdles, x = L.x[q.i]; this.aim = { x, y: TRACK.h + (q.kind === 'turn' ? 2.6 : 2), z: L.z + (q.kind === 'turn' ? (q.i % 2 ? -1.7 : 1.7) : 0) };
    if (a.pos.x < x) { const dz = a.pos.z - L.z, ok = q.kind === 'turn' ? Math.abs(dz) < 4.6 && (q.i % 2 ? dz < 0 : dz > 0) : Math.abs(dz) < 3 && a.pos.y > TRACK.h + .55; if (ok) { q.good++; g.audio.play('ring'); this.f.hearts(V3(x, TRACK.h + 1.4, a.pos.z), 8, [2.4, 1.9, .7]); } else { g.audio.play('deny'); if (q.kind === 'jump' && Math.abs(dz) < 3) { a.v *= .5; g.dust(a.pos, 8, 1.4); } } if (++q.i >= L.x.length) { this.finish(q); return; } } if (q.t > 45) this.finish(q);
  }
  /** A rival keeps a line of its own, drifts to pass, and gives a little when far ahead. */
  private run(dt: number, r: Rival, q: Go) {
    const a = r.a, gap = r.s - q.s, want = q.t < 0 ? 0 : r.pace * (1 - clamp(gap / 34, -.07, .09)); r.v += (want - r.v) * damp(1.5, dt); r.s += r.v * dt; if (!r.done && r.s >= LAP * LAPS) r.done = q.t; if (R() < dt * .35) r.to = lerp(-3, 3, R()); for (const o of [...this.riv.filter(x => x !== r).map(x => ({ s: x.s, off: x.off })), { s: q.s, off: trackAt(this.f.horses.mine[q.h].a.pos.x, this.f.horses.mine[q.h].a.pos.z) }]) if (Math.abs(o.s - r.s) < 3.4 && Math.abs(o.off - r.off) < 1.9) r.to = clamp(r.off + (r.off >= o.off ? 1.6 : -1.6), -4.2, 4.2);
    r.off += clamp(r.to - r.off, -1.3 * dt, 1.3 * dt); const p = trackPoint(r.s, r.off), y = heightAt(p.x, p.z); a.pos.set(p.x, y, p.z); a.yaw = p.yaw; a.v = r.v; const B = a.body.p; B.speed = r.v; B.turn = Math.abs(p.x - TRACK.x) > 17 ? r.v / TRACK.b : 0; B.air = B.swim = 0; B.alert = .3;
  }
  busy() { return !!this.go; }
  best(h: number) { return SKILLS.reduce((s, k) => s + skill(stud(this.f.more, h), k), 0); }
}
