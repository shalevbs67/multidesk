import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { TwinTowns } from './index';
import { BOARD, DECKS, ROW, RUN } from '../data/kin';
import { boardFor, type Clue, grade, holds, lit, rowFor, shape, solved, spin, type Trial, win } from '../quests/kin';
import { G } from '../rendering/globals';
import { Spr } from '../rendering/fx';
import { V3 } from '../core/math';
import { t } from '../localization/he';
import type { Add } from '../town/settlement';
const R = Math.random, sec = (s: number) => s.toFixed(1), ALIVE = 24;
/** Three trials of the forest town: the run through the crowns, the board of roots and the row of flowers. None of them can hurt or take anything. */
export class Trials {
  run: { i: number; t: number; at: Vector3[]; decks: number } | null = null; b: ReturnType<typeof boardFor> | null = null; w: ReturnType<typeof rowFor> | null = null;
  private tiles: { m: Mesh | null; k: string; a: number; want: number }[] = []; private pots: { m: Mesh; f: Mesh | null; kind: number }[] = []; private hand = -1;
  constructor(private o: TwinTowns) {}
  private get g() { return this.o.g; }
  sync() { this.run = null; this.b = null; this.w = null; this.hand = -1; this.drawBoard(); this.drawRow(); }
  /** Prize and words for any of the three. */
  private prize(w: Trial, n: number, extra = '') {
    const g = this.g, k = this.o.s, r = win(k, w, n, this.o.f.s.day), what = { n: r.n, name: t('kin.good.' + r.g) }; g.audio.play(r.up ? 'gift' : 'chime'); g.adv.say(t(`kin.grade.g${n}`), [extra, t(r.up ? 'kin.trialUp' : r.n ? 'kin.trialAgain' : 'kin.trialSame', what)].filter(Boolean).join(' · '), r.up ? 'gift' : 'chime'); this.o.f.hearts(g.player.pos.add(V3(0, 1.6, 0)), 26, [1.6, 2.2, .7]); this.o.warm(r.up); void g.saveTo('auto', true);
  }
  // ---------------------------------------------------------------- the run
  start() { const D = this.o.decks(); if (D.length < 2) return; const at: Vector3[] = []; D.forEach((d, i) => { if (i) { const a = D[i - 1]; at.push(V3((a.x + d.x) / 2, this.o.span(i, .5) + 1, (a.z + d.z) / 2)); const u = Math.atan2(d.x - a.x, d.z - a.z); at.push(V3(d.x - Math.sin(u) * d.r * .72, d.y + 1, d.z - Math.cos(u) * d.r * .72)); } }); this.run = { i: 0, t: 0, at, decks: D.length }; this.g.audio.play('horn', this.g.player.pos, .4); this.g.ui.toast(t('kin.run.on')); }
  get aim() { return this.run ? this.run.at[this.run.i] : null; }
  get hud() { const r = this.run; if (!r) return null; const q = r.t / r.decks, m = q <= RUN.gold ? 'gold' : q <= RUN.silver ? 'silver' : q <= RUN.bronze ? 'bronze' : 'none'; return { t: sec(r.t), n: `${r.i}/${r.at.length}`, medal: m, goal: sec(r.decks * (m === 'gold' ? RUN.gold : m === 'silver' ? RUN.silver : RUN.bronze)) }; }
  private running(dt: number) {
    const r = this.run, g = this.g, P = g.player; if (!r) return; r.t += dt; const a = r.at[r.i], d = Vector3.Distance(P.pos.add(V3(0, 1, 0)), a); if (P.state !== 'foot' || r.t > r.decks * RUN.bronze * 3 || P.pos.y < DECKS[0].y - 5.5 || d > 40) { this.run = null; g.ui.toast(t('kin.run.off')); return; }
    for (let i = r.i; i < Math.min(r.at.length, r.i + 3); i++) { const q = r.at[i], k = i === r.i ? 1 : .45; g.world.fx.sprite(q.x, q.y, q.z, 1.5 * k + .15 * Math.sin(G.time * 5), [2, 2.2, .8], .8 * k, Spr.Puff, 1); g.world.fx.sprite(q.x, q.y, q.z, .8 * k, [2.6, 2, .8], 1, Spr.Spark, 1, G.time); }
    if (d > 1.9) return; g.audio.play('chime', a, .6); this.o.f.hearts(a, 10, [2, 2.2, .7]); if (++r.i < r.at.length) return; const n = grade(r.t, r.decks); this.run = null; const k = this.o.s; if (!k.best || r.t < k.best) k.best = Math.round(r.t * 10) / 10; if (!n) { g.ui.toast(t('kin.run.slow')); return; } g.ui.toast(t('kin.run.done')); this.prize('run', n, t('kin.run.best', { n: sec(r.t) }));
  }
  // ---------------------------------------------------------------- the board
  private spot(i: number, n: number) { const x = i % n, z = (i / n) | 0; return V3(BOARD.x + (x - (n - 1) / 2) * BOARD.size, this.o.base('board') + .12, BOARD.z + (z - (n - 1) / 2) * BOARD.size); }
  begin() { this.b = boardFor(this.o.s, R); this.tiles.forEach(q => this.o.f.life.drop(q.m)); this.tiles = []; this.drawBoard(); this.g.audio.play('earth_rise', V3(BOARD.x, this.g.player.pos.y, BOARD.z), .5); this.g.ui.toast(t('kin.board.on')); }
  /** Draws only the tiles whose shape or light has changed. */
  private drawBoard() {
    const b = this.b; if (!b) { this.tiles.forEach(q => this.o.f.life.drop(q.m)); this.tiles = []; return; } const L = lit(b); b.arms.forEach((a, i) => { const [k, turn] = shape(a), key = `b_${k}${L[i] ? 1 : 0}`, old = this.tiles[i], p = this.spot(i, b.n); if (old && old.k === key) { if (old.want % 4 !== turn) while (old.want % 4 !== turn) old.want++; return; } if (old) this.o.f.life.drop(old.m); const m = this.o.put(key, p.x, p.z, 0, { y: p.y, far: 60, live: true, cast: false }), was = old ? old.a : turn; let want = turn; while (want < was - .01) want += 4; m.rotation.y = was * Math.PI / 2; this.tiles[i] = { m, k: key, a: was, want }; });
  }
  private under(p: Vector3) { const b = this.b; if (!b) return -1; const h = (b.n - 1) / 2, /* a step past the rim still means the tile at the rim */ near = (v: number) => (v < -1 || v > b.n ? -1 : Math.max(0, Math.min(b.n - 1, Math.round(v)))), x = near((p.x - BOARD.x) / BOARD.size + h), z = near((p.z - BOARD.z) / BOARD.size + h); return x < 0 || z < 0 || x >= b.n || z >= b.n ? -1 : z * b.n + x; }
  turn(i: number) { const b = this.b; if (!b || i < 0) return; const before = lit(b).filter(Boolean).length; b.arms[i] = spin(b.arms[i]); this.g.adv.reach(-.3); this.drawBoard(); const now = lit(b).filter(Boolean).length; this.g.audio.play(now > before ? 'chime' : 'ui', undefined, .6); if (!solved(b)) return; const n = Math.min(3, b.n - 2); for (let j = 0; j < b.arms.length; j++) this.o.f.hearts(this.spot(j, b.n), 3, [1.4, 2.4, .6]); this.g.ui.toast(t('kin.board.done')); this.b = null; this.rest = 6; this.prize('board', n); } private rest = 0;
  // ---------------------------------------------------------------- the row
  private place(i: number, n = this.count): Vector3 { const u = (i - (n - 1) / 2) * ROW.step, x = ROW.x + Math.cos(ROW.ry) * u, z = ROW.z - Math.sin(ROW.ry) * u; return V3(x, this.o.lie(x, z), z); }
  private get count() { return this.w?.now.length ?? 4; }
  private drawRow() {
    const f = this.o.f, up = this.o.s.grown.bloom > 0; if (!up) { this.pots.forEach(q => { f.life.drop(q.m); f.life.drop(q.f); }); this.pots = []; if (this.lamp) { f.life.drop(this.lamp); this.lamp = null; } return; } const L = this.w?.now ?? [0, 1, 2, 3]; if (this.pots.length !== L.length) { this.pots.forEach(q => { f.life.drop(q.m); f.life.drop(q.f); }); if (this.lamp) f.life.drop(this.lamp); this.pots = L.map((_, i) => { const p = this.place(i, L.length); return { m: this.o.put('pot', p.x, p.z, i, { y: p.y - .04, far: 70 }), f: null, kind: -1 }; }); const p = this.place(-1, L.length); this.lamp = this.o.put('h_lamp', p.x, p.z, 0, { y: p.y - .05, far: 110 }); }
    L.forEach((k, i) => { const q = this.pots[i], p = this.place(i, L.length); if (q.kind !== k || !q.f) { f.life.drop(q.f); q.kind = k; q.f = this.o.put('fl' + k, p.x, p.z, i * 2, { y: p.y, far: 80, live: true }); } q.f.position.y = p.y + (this.hand === i ? .45 : 0); q.f.scaling.setAll(1); q.f.computeWorldMatrix(true); });
  }
  private lamp: Mesh | null = null;
  private name(i: number) { return t(`kin.row.flower.f${i}`); }
  clue(c: Clue) { return t('kin.row.clue.' + c.k, { a: this.name(c.a), b: c.k === 'not' ? '' : this.name(Math.max(0, c.b)), n: c.b + 1 }); }
  async read() { const w = this.w; if (!w) return; await this.g.ui.choose(t('kin.row.read'), t('kin.row.on'), w.clues.map((c, i) => ({ id: String(i), icon: 'leaf', name: this.clue(c) })), t('kin.plan.stay')); }
  async plantRow() { this.w = rowFor(this.o.s, R); this.hand = -1; this.drawRow(); this.g.audio.play('grow', this.place(0), .6); await this.read(); }
  pick(i: number) { const w = this.w, g = this.g; if (!w) return; if (this.hand < 0) { this.hand = i; g.audio.play('ui'); g.adv.reach(.6); this.drawRow(); return; } if (this.hand === i) { this.hand = -1; this.drawRow(); return; } [w.now[i], w.now[this.hand]] = [w.now[this.hand], w.now[i]]; this.hand = -1; g.adv.reach(.6); g.audio.play('grow', this.place(i), .4); this.drawRow(); if (!holds(w.clues, w.now)) return; const n = Math.min(3, w.now.length - 3); for (let j = 0; j < w.now.length; j++) this.o.f.hearts(this.place(j).add(V3(0, 1.4, 0)), 8, [2.2, 1.2, 1.8]); this.w = null; g.ui.toast(t('kin.row.done')); this.prize('row', n); this.drawRow(); }
  // ---------------------------------------------------------------- frame
  offers(p: Vector3, add: Add) {
    const k = this.o.s, D = this.o.decks(); if (this.run) return; if (D.length > 1 && Math.hypot(p.x - D[0].x, p.z - D[0].z) < D[0].r + .2 && Math.abs(p.y - D[0].y) < 1) add(.5, t('kin.run.go'), () => this.start());
    if (k.grown.root > 0 && Math.abs(p.x - BOARD.x) < 4.6 && Math.abs(p.z - BOARD.z) < 4.6 && Math.abs(p.y - this.o.base('board')) < 2) { const i = this.under(p); if (this.b) { if (i >= 0) add(-.4, t('kin.board.turn'), () => this.turn(i)); else add(1, t('kin.board.stop'), () => { this.b = null; this.drawBoard(); }); } else if (this.rest <= 0) add(.6, t('kin.board.go'), () => this.begin()); }
    if (k.grown.bloom > 0 && Math.hypot(p.x - ROW.x, p.z - ROW.z) < 8 && Math.abs(p.y - this.place(0).y) < 3) { const q = this.place(-1), dl = Math.hypot(p.x - q.x, p.z - q.z); if (dl < 2.1 || (!this.w && Array.from({ length: this.count }, (_, i) => this.place(i)).some(e => Math.hypot(p.x - e.x, p.z - e.z) < 1.7))) add(this.w ? .45 : .3, t(this.w ? 'kin.row.read' : 'kin.row.go'), () => void (this.w ? this.read() : this.plantRow())); if (this.w) { let b = -1, d = 1.7; for (let i = 0; i < this.count; i++) { const e = this.place(i), x = Math.hypot(p.x - e.x, p.z - e.z); if (x < d) { d = x; b = i; } } if (b >= 0 && d < dl) add(.2 + d * .1, this.hand === b ? t('kin.row.back') : t(this.hand < 0 ? 'kin.row.pick' : 'kin.row.swap', { name: this.name(this.w.now[b]) }), () => this.pick(b)); } }
  }
  update(dt: number) {
    this.running(dt); if (this.rest > 0) { this.rest -= dt; if (this.rest <= 0) this.drawBoard(); } const p = this.g.player.pos;
    if (this.b) { if (Math.hypot(p.x - BOARD.x, p.z - BOARD.z) > ALIVE) { this.b = null; this.drawBoard(); } else for (const q of this.tiles) if (q.m && q.a !== q.want) { q.a = Math.min(q.want, q.a + dt * 6); q.m.rotation.y = q.a * Math.PI / 2; } const i = this.b ? this.under(p) : -1; if (i >= 0) { const s = this.spot(i, this.b!.n); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) this.g.world.fx.sprite(s.x + a * .52, s.y + .14, s.z + b * .52, .22, [2.4, 1.8, .6], 1, Spr.Spark, 1); } }
    if (this.w && Math.hypot(p.x - ROW.x, p.z - ROW.z) > ALIVE) { this.w = null; this.hand = -1; this.drawRow(); }
    if (this.hand >= 0 && this.pots[this.hand]?.f) { const f = this.pots[this.hand].f!; f.position.y = this.place(this.hand).y + .45 + .05 * Math.sin(G.time * 4); }
  }
  /** Pots that block the way. */
  solids() { return this.o.s.grown.bloom > 0 ? Array.from({ length: 6 }, (_, i) => this.place(i, 6)) : []; }
}
