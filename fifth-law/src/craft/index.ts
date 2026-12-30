import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from '../frontier';
import { buffers, type Pack, type Put } from '../world/instances';
import type { Box, Platform } from '../world/collision';
import { CRAFT_MAX, joins, LINE_MAX, PIECES, REACH, TONES } from '../data/craft';
import { type Aim, costOf, type Craft as State, draft, frameOf, into, kindOf, meet, mirror, mod, newCraft, open1, out, pack1, Past, pieceOf, price, row, same, type Set as Item, settle, type Step, taken, treadOf, TURN } from '../quests/craft';
import { groundAtXZ, heightAt, trackAt, TRACK } from '../world/layout';
import { cover, later } from '../world/vegetation';
import { Spr } from '../rendering/fx';
import { G } from '../rendering/globals';
import { clamp, damp, V3 } from '../core/math';
import { t } from '../localization/he';
import { type End, Ropes } from './rope';
import { CraftBar } from '../ui/craftbar';
type Tool = 'place' | 'remove' | 'rope';
interface Cell { m: Mesh; k: number; n: number }
const CELL = 48, FOOT = 16, LIT: Record<string, { y: number; r: number; c: [number, number, number]; v?: number }> = { l_post: { y: 2.1, v: .46, r: 9, c: [1.5, 1, .45] }, l_lantern: { y: .4, r: 6, c: [1.4, .9, .4] }, l_crystal: { y: .7, r: 7, c: [.5, .9, 1.5] }, l_string: { y: 2.1, r: 9, c: [1.4, .95, .5] }, l_fire: { y: .9, r: 9, c: [1.8, .8, .25] }, l_floor: { y: .2, r: 4, c: [1.1, .8, .4] }, a_pole: { y: 2.8, v: .8, r: 7, c: [1.4, .95, .45] }, g_fount: { y: 1.6, r: 6, c: [.3, .8, 1.2] } };
/** The building box: the founder sets pieces anywhere in the open world, joins them, paints them, takes them back. Every kind is drawn once for a whole quarter of the land. */
export class Craft {
  on = false; bar!: CraftBar; kind = 0; plan: string | null = null; tone = 0; turn = 0; lift = 0; tool: Tool = 'place'; line = false; glass: { x: number; z: number; r: number } | null = null; list: Item[] = []; past = new Past(); hover = false; ok = false; why = ''; ghost: Item[] = []; target: Item | null = null;
  private flags = new Map<Item, Mesh>(); private anchor: Item | null = null; pack!: Pack; private cells = new Map<string, Cell>(); private bodies = new Map<Item, Box[]>(); private own = new Set<object>(); private feet = new Map<string, { p: Platform; L: Item[] }>(); private grass = new Map<Item, { x: number; z: number; r: number }>(); private shown: Mesh[] = []; private shownKey = ''; private pin: { x: number; y: number; t: number } | null = null; private wait = 0; private spin: { s: Item; m: Mesh }[] = []; private near: Item[] = []; private scan = 0; private mow = new Map<string, [number, number]>(); private mowAt = 0; private fresh = new Map<Item, number>(); private soft = { x: 0, y: 0, z: 0, r: 0, on: false };
  ropes = new Ropes(this); knot: End | null = null; private off = new Set<Item>();
  constructor(public f: Frontier) {}
  get pieces() { return this.pack; }
  get g() { return this.f.g; } get s(): State { return this.f.s.craft ??= newCraft(); }
  load(pack: Pack) { this.pack = pack; this.bar = new CraftBar(this); this.g.ui.hud.append(this.bar.el); }
  // ---------------------------------------------------------------- open and close
  open() { const g = this.g, P = g.player; if (this.on) { this.close(); return; } if (this.f.away() || P.state !== 'foot' && P.state !== 'riding') { g.audio.play('deny'); g.ui.toast(t('craft.where')); return; } this.on = true; this.pin = null; this.anchor = null; this.tool = 'place'; this.lift = 0; this.bar.show(true); g.audio.play('ui'); g.stroll.stop(); }
  close() { if (!this.on) return; this.on = false; this.hover = false; this.g.player.hover = false; this.anchor = null; this.glass = null; this.bar.show(false); this.hide(); void this.g.saveTo('auto', true); }
  choose(id: string) { this.kind = kindOf(id); this.plan = null; this.tool = 'place'; this.anchor = null; this.lift = 0; this.pin = null; this.changed(); }
  design(id: string) { this.plan = id; this.tool = 'place'; this.line = false; this.anchor = null; this.lift = 0; this.pin = null; this.changed(); }
  private changed() { this.wait = 0; this.bar.draw(); }
  rotate(n = 0) { const p = PIECES[this.kind]; this.turn = mod(this.turn + (n || (this.plan || joins(p) ? 6 : 3)), 24); this.g.audio.play('ui'); this.wait = 0; }
  raise(n: number) { this.lift = clamp(this.lift + n, -8, 40); this.wait = 0; this.bar.draw(); }
  paint(i: number) { this.tone = i; this.changed(); }
  remove() { this.tool = this.tool === 'remove' ? 'place' : 'remove'; this.anchor = null; this.pin = null; this.changed(); }
  rope() { this.tool = this.tool === 'rope' ? 'place' : 'rope'; this.anchor = null; this.pin = null; this.line = false; this.ropes.first = null; this.changed(); if (this.tool === 'rope') this.g.ui.toast(t('rope.start')); }
  /** A piece on a rope leaves the still picture and moves by itself. */
  free1(s: Item, away: boolean) { if (away) { this.lose(s); this.off.add(s); } else { this.off.delete(s); this.gain(s); } this.stampAll(s); }
  private stampAll(s: Item) { for (const k of new Set([this.key(s), ...[...this.cells.keys()].filter(k => k.startsWith(s.k + ','))])) this.stamp(k); }
  solo(s: Item) { const m = this.pack.clone(pieceOf(s).id, this.g.world.mats.prop), b = buffers([{ x: 0, y: 0, z: 0, c: TONES[s.c] as [number, number, number] }]); m.thinInstanceSetBuffer('matrix', b.m, 16, true); m.thinInstanceSetBuffer('color', b.c, 4, true); m.alwaysSelectAsActiveMesh = true; this.g.stage.cast(m); return m; }
  /** The saved row of a piece that has moved. */
  write(s: Item) { const i = this.list.indexOf(s); if (i >= 0) this.s.p[i] = pack1(s); }
  rows() { this.line = !this.line; this.anchor = null; this.plan = null; this.tool = 'place'; this.changed(); if (this.line) this.g.ui.toast(t('craft.lineHint')); }
  half() { if (this.glass) this.glass = null; else { const s = this.ghost[0]; if (!s) return; this.glass = { x: s.x, z: s.z, r: s.r }; this.g.ui.toast(t('craft.mirrorHint')); } this.changed(); }
  fly() { this.hover = !this.hover; const P = this.g.player; P.hover = this.hover && P.state === 'foot'; if (this.hover && P.onGround) P.launch(4); this.changed(); }
  /** Takes the kind, tone and turn of what the view points at; move also lifts it from its place. */
  copy(move: boolean) { const q = this.look(); if (!q) { this.g.audio.play('deny'); this.g.ui.toast(t('craft.noTarget')); return; } this.kind = q.k; this.plan = null; this.tone = q.c; this.tool = 'place'; this.lift = 0; if (move) this.apply({ add: [], del: [q] }, true); this.g.audio.play('ui'); this.changed(); }
  // ---------------------------------------------------------------- aiming
  private ray(x: number, y: number) { const c = this.g.stage.canvas; return this.g.stroll.pick(x, y, REACH + 12) ?? this.g.stroll.sight(x, y); void c; }
  private around(p: { x: number; z: number }, r = 40) { return this.list.filter(s => Math.abs(s.x - p.x) < r && Math.abs(s.z - p.z) < r); }
  private aim(): Aim & { far: number } {
    const g = this.g, c = g.stage.canvas, P = g.player.pos, q = this.pin ?? { x: c.clientWidth * .5, y: c.clientHeight * .43 }, R = this.ray(q.x, q.y), o = R.from, d = R.dir; let best = 'p' in R && R.p ? V3(R.p.x - o.x, R.p.y - o.y, R.p.z - o.z).length() : 1e9, hit: Item | undefined, n: [number, number, number] | undefined; for (const s of this.around(P, REACH + 10)) { if (this.off.has(s) && this.tool !== 'rope') continue; const m = meet(s, [o.x, o.y, o.z], [d.x, d.y, d.z]); if (m && m.t < best + .05 && m.t > 1.2) { best = m.t; hit = s; n = m.n; } }
    let x = o.x + d.x * best, y = o.y + d.y * best, z = o.z + d.z * best; const away = Math.hypot(x - P.x, z - P.z), yaw = g.cam.yaw; if (!hit && (best > 1e8 || !this.pin && away > 15)) { x = P.x + Math.sin(yaw) * 6; z = P.z + Math.cos(yaw) * 6; y = g.world.col.ground(x, z, P.y + 1.5, .5); if (y < -90) y = P.y; } return { x, y, z, hit, n, yaw, far: Math.hypot(x - P.x, z - P.z) };
  }
  /** What stands under the view. */
  look() { return this.aim().hit ?? null; }
  private ground = (x: number, z: number) => { const y = this.g.player.pos.y; let h = this.g.world.col.ground(x, z, y + 6, 0); const under = this.list.length ? this.around({ x, z }, 3).some(s => { const q = treadOf(s, x, z); return q !== null && Math.abs(q - h) < .02; }) : false; if (under) h = Math.max(heightAt(x, z), -90); return h > -90 ? h : y; };
  /** Says why a place will not do, or nothing. */
  private bad(L: Item[]): string {
    const g = this.g, P = g.player.pos, col = g.world.col; if (!L.length) return 'far'; if (this.list.length + L.length > CRAFT_MAX) return 'full'; if (Math.hypot(L[0].x - P.x, L[0].z - P.z) > REACH) return 'far'; const near = this.around(L[0], 40); if (L.every(s => taken(near, s))) return 'taken'; const shop = g.adv.j.s.shards; if (costOf(L) > shop) return 'poor';
    for (const s of L) {
      const p = pieceOf(s), firm = p.solid.length > 0 || p.cat === 'floor' || p.cat === 'stair', low = s.y - heightAt(s.x, s.z) < 3.2; if (s.x > 1500 || s.y > 320) return 'where'; if (!firm) continue;
      if (low) { const open = p.id === 'w_door' || p.id === 'w_arch' || p.id === 'n_gate' || p.id === 'g_arch' || !p.solid.length; if (!open && p.top > .45) { if (groundAtXZ(s.x, s.z).path > .55) return 'road'; if (Math.abs(trackAt(s.x, s.z)) < TRACK.w / 2 + 1) return 'road'; } if (later.some(c => Math.hypot(c.x - s.x, c.z - s.z) < c.r + (p.hu > .5 ? .6 : 0))) return 'kept'; if (p.solid.length && g.npcs.some(n => n.out && Math.abs(n.pos.y - s.y) < 3 && Math.hypot(n.pos.x - s.x, n.pos.z - s.z) < Math.max(p.hu, p.hv) + .7)) return 'person'; }
      if (col.blocks(s.x, s.z, Math.max(.2, Math.max(p.hu, p.hv) * .8), s.y + .35, s.y + Math.max(.6, p.top - .2), this.own)) return 'busy';
    } return '';
  }
  // ---------------------------------------------------------------- the ghost of what comes next
  private think() {
    const g = this.g, A = this.aim(); this.target = A.hit ?? null; if (this.tool === 'remove') { this.ghost = this.target ? [this.target] : []; this.ok = !!this.target; this.why = this.target ? '' : 'noTarget'; return; }
    if (this.tool === 'rope') { const q = this.pin ?? { x: g.stage.canvas.clientWidth * .5, y: g.stage.canvas.clientHeight * .43 }, R = g.stroll.sight(q.x, q.y); this.knot = this.ropes.target(R.from, R.dir, A.hit ?? null, Math.hypot(A.x - R.from.x, A.y - R.from.y, A.z - R.from.z)); this.ghost = this.knot.k === 'piece' ? [this.knot.s] : []; this.ok = true; this.why = ''; return; } const near = this.around(A, 8), k = this.plan ? kindOf('f_wood') : this.kind, one = settle(k, this.plan ? { ...A, hit: undefined } : A, this.turn, frameOf(near, A.x, A.y, A.z), this.ground, this.lift); one.c = this.tone; let L = this.plan ? draft(this.plan, one).map(s => ({ ...s, c: this.tone })) : this.anchor ? row(this.anchor, one, LINE_MAX) : [one]; if (this.glass) L = L.concat(L.map(s => mirror(this.glass!, s))); this.ghost = L; this.why = A.far > REACH ? 'far' : this.bad(L); this.ok = !this.why; void g;
  }
  private hide() { this.shown.forEach(m => { this.g.stage.uncast(m); m.dispose(); }); this.shown = []; this.shownKey = ''; this.soft.on = false; }
  private draw(dt: number) {
    const L = this.ghost, a = L[0]; if (!a) { this.hide(); return; } const S = this.soft, rel = L.map(s => { const [u, v] = into(a, s.x, s.z); return { ...s, x: u, z: v, y: s.y - a.y, r: mod(s.r - a.r, 24) }; }), key = `${this.tool}${this.ok}` + rel.map(s => [s.k, s.x.toFixed(1), s.y.toFixed(1), s.z.toFixed(1), s.r, s.c].join()).join('|');
    if (key !== this.shownKey) { const on = S.on; this.hide(); S.on = on; this.shownKey = key; const by = new Map<number, Put[]>(), c: [number, number, number] = this.tool === 'remove' ? [2, .5, .35] : this.tool === 'rope' ? [1.6, 1.35, .7] : this.ok ? [.75, 1.45, .95] : [1.7, .5, .4]; for (const s of rel) (by.get(s.k) ?? by.set(s.k, []).get(s.k)!).push({ x: s.x, y: s.y, z: s.z, ry: s.r * TURN, s: this.tool !== 'place' ? 1.03 : 1, c: TONES[s.c].map((v, i) => v * c[i]) as [number, number, number] }); for (const [k, P] of by) { const m = this.pack.clone(PIECES[k].id, this.g.world.mats.prop), b = buffers(P); m.thinInstanceSetBuffer('matrix', b.m, 16, true); m.thinInstanceSetBuffer('color', b.c, 4, true); m.alwaysSelectAsActiveMesh = true; this.shown.push(m); } }
    if (!S.on || Math.hypot(S.x - a.x, S.y - a.y, S.z - a.z) > 6) Object.assign(S, { x: a.x, y: a.y, z: a.z, r: a.r * TURN, on: true }); const k = damp(22, dt); S.x += (a.x - S.x) * k; S.y += (a.y - S.y) * k; S.z += (a.z - S.z) * k; let e = a.r * TURN - S.r; e = Math.atan2(Math.sin(e), Math.cos(e)); S.r += e * k; for (const m of this.shown) { m.position.set(S.x, S.y, S.z); m.rotation.y = S.r; }
    if (this.glass) { const q = this.glass, fx = this.g.world.fx; for (let i = -8; i <= 8; i++) { const [x, z] = out(q, 0, i * 1.2); fx.sprite(x, this.g.world.col.ground(x, z, a.y + 3, 0) + .15, z, .22, [.6, 1.4, 2.4], .8, Spr.Spark, 1); } }
  }
  // ---------------------------------------------------------------- doing
  /** The founder says: here. */
  act() {
    this.think(); const g = this.g; if (this.tool === 'rope') { if (this.knot) this.ropes.pick(this.knot); this.bar.draw(); return true; } if (!this.ok) { g.audio.play('deny'); if (this.why === 'poor') g.adv.poor(costOf(this.ghost)); else g.ui.toast(t(`craft.bad.${this.why}`)); return false; } if (this.tool === 'remove') { this.apply({ add: [], del: [this.ghost[0]] }, true); this.pin = null; return true; }
    if (this.line && !this.anchor) { this.anchor = this.ghost[0]; g.audio.play('ui'); this.bar.draw(); return true; } const near = this.around(this.ghost[0], 40), add: Item[] = []; for (const s of this.ghost) if (!taken(near, s) && !taken(add, s)) add.push(open1(pack1(s))); const was = this.anchor; this.anchor = null; this.apply({ add, del: [] }, true); if (this.line && was) this.anchor = null; if (this.plan) this.plan = null; this.wait = 0; this.bar.draw(); return true;
  }
  tap(x: number, y: number) { this.pin = { x, y, t: 0 }; this.act(); this.pin = null; }
  /** Adds and takes away at once, pays or gives back, and remembers it. */
  apply(s: Step, note: boolean) {
    const g = this.g, n = price(s), J = g.adv.j.s; if (n > J.shards) { g.audio.play('deny'); g.adv.poor(n); return false; } J.shards -= n; const touched = new Set<string>(); for (const q of s.del) { const i = this.list.findIndex(a => a === q || same(a, q)); if (i < 0) continue; this.ropes.gone(this.list[i]); const [a] = this.list.splice(i, 1); this.s.p.splice(i, 1); this.lose(a); touched.add(this.key(a)); this.puff(a, false); } for (const q of s.add) { this.list.push(q); this.s.p.push(pack1(q)); this.gain(q); touched.add(this.key(q)); if (s.add.length < 80) this.fresh.set(q, 0); this.puff(q, true); }
    touched.forEach(k => this.stamp(k)); if (note) this.past.push(s); const a = s.add[0] ?? s.del[0]; if (a) { const kind = pieceOf(a), p = V3(a.x, a.y, a.z); g.audio.play(s.add.length ? (/stone|half|pillar|rock|tower|statue/.test(kind.id) ? 'earth_rise' : 'hammer') : 'air_gather', p, .45); } this.scan = 0; this.bar.draw(); return true;
  }
  private puff(s: Item, on: boolean) { if (Math.random() > (this.ghost.length > 12 ? .3 : 1)) return; const p = pieceOf(s); for (let i = 0; i < 6; i++) { const a = i * 1.05; this.g.world.fx.emit({ p: V3(s.x + Math.sin(a) * p.hu, s.y + .12, s.z + Math.cos(a) * p.hv), v: V3(Math.sin(a) * 1.2, on ? .5 : 1.4, Math.cos(a) * 1.2), life: .6, s0: .22, s1: .55, c: on ? [.9, .85, .75] : [.7, 1.3, 1.7], a: .35, spr: Spr.Puff, drag: 3, ...(on ? {} : { add: 1 as const }) }); } }
  undo() {
    const g = this.g; let s = this.past.undo(); if (!s) { /* after a loaded save, the last piece set */ const q = this.list[this.list.length - 1]; if (!q) { g.audio.play('deny'); g.ui.toast(t('craft.nothing')); return; } s = { add: [], del: [q] }; this.apply(s, true); this.told(s); return; } if (!this.apply(s, false)) { this.past.redo(); return; } this.anchor = null; this.told(s);
  }
  private told(s: Step) { const n = -price(s); this.g.ui.toast(t(n > 0 ? 'craft.back' : 'craft.undone', { n })); }
  redo() { const s = this.past.redo(); if (!s) { this.g.audio.play('deny'); return; } if (!this.apply(s, false)) this.past.undo(); this.bar.draw(); }
  // ---------------------------------------------------------------- bodies
  private key(s: Item) { return `${s.k},${Math.floor(s.x / CELL)},${Math.floor(s.z / CELL)}`; }
  sync() { this.ropes.drop(); this.off.clear(); this.on = false; this.hide(); this.bar?.show(false); for (const s of [...this.bodies.keys()]) this.lose(s); for (const c of this.cells.values()) this.drop(c.m); this.cells.clear(); this.feet.forEach(v => this.free(v.p)); this.feet.clear(); this.fresh.clear(); this.past.clear(); this.list = this.s.p.map(open1); this.flags.forEach(m => this.f.emblem.drop(m)); this.flags.clear(); this.spin.forEach(v => this.f.life.drop(v.m)); this.spin = []; for (const s of this.list) this.gain(s); new Set(this.list.map(s => this.key(s))).forEach(k => this.stamp(k)); this.near = []; this.scan = 0; this.ropes.sync(); }
  private free(p: Platform) { const L = this.g.world.col.platforms, i = L.indexOf(p); if (i >= 0) L.splice(i, 1); }
  private drop(m: Mesh) { this.g.stage.uncast(m); m.dispose(); }
  private squares(s: Item) { const p = pieceOf(s), r = Math.hypot(p.hu, p.hv), o: string[] = []; for (let i = Math.floor((s.x - r) / FOOT); i <= Math.floor((s.x + r) / FOOT); i++) for (let j = Math.floor((s.z - r) / FOOT); j <= Math.floor((s.z + r) / FOOT); j++) o.push(i + ',' + j); return o; }
  private gain(s: Item) {
    const p = pieceOf(s), col = this.g.world.col, B: Box[] = []; for (const [u, v, hu, hv, y0, y1] of p.solid) { const [x, z] = out(s, u, v), b = col.box(x, z, hu, hv, s.r * TURN, s.y + y0 - .1, s.y + y1); B.push(b); this.own.add(b); } this.bodies.set(s, B);
    if (p.tread) for (const k of this.squares(s)) { let q = this.feet.get(k); if (!q) { const [i, j] = k.split(',').map(Number), L: Item[] = []; q = { L, p: col.platform({ x: (i + .5) * FOOT, z: (j + .5) * FOOT, r: FOOT / 2 + .001, h: (x, z, top) => { let b: number | null = null; for (const a of L) { const h = treadOf(a, x, z, .04); if (h !== null && h <= top && (b === null || h > b)) b = h; } return b; } }) }; this.feet.set(k, q); } q.L.push(s); }
    if (p.mat && s.y - heightAt(s.x, s.z) < .5) { const c = { x: s.x, z: s.z, r: p.mat }; this.grass.set(s, c); cover.push(c); this.cut(s); } if (p.id === 'a_flag') this.flags.set(s, this.f.emblem.put('e_flag', s.x, s.y, s.z, s.r * TURN, 1, 170)); if (p.id === 'a_vane') { const m = this.f.life.put('a_blades', s.x, s.z, 0, { pack: this.pack, live: true, far: 200, y: s.y + 2.5 }); const [x, z] = out(s, 0, .26); m.position.x = x; m.position.z = z; m.rotation.y = s.r * TURN; m.rotationQuaternion = null; this.spin.push({ s, m }); }
  }
  /** A stone footing closes the gap under walls and floors that stand level on a slope. */
  private footing(s: Item): Put | null { const p = pieceOf(s); if (!(p.cat === 'floor' && p.mat && p.hv === 1 || p.cat === 'wall' || p.id === 's_stone')) return null; let lo = 1e9; for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1], [0, 0]]) { const [x, z] = out(s, a * p.hu, b * p.hv); lo = Math.min(lo, heightAt(x, z)); } const gap = s.y - lo; if (gap < .1 || gap > 1.7 || s.y - heightAt(s.x, s.z) > 1.3) return null; return { x: s.x, y: lo - .12, z: s.z, ry: s.r * TURN, sx: p.hu * 2 * .985, sz: Math.max(p.hv * 1.96, .34), sy: gap + .12 }; }
  private lose(s: Item) { for (const b of this.bodies.get(s) ?? []) { this.g.world.col.remove(b); this.own.delete(b); } this.bodies.delete(s); for (const k of this.squares(s)) { const q = this.feet.get(k), i = q?.L.indexOf(s) ?? -1; if (q && i >= 0) { q.L.splice(i, 1); if (!q.L.length) { this.free(q.p); this.feet.delete(k); } } } const c = this.grass.get(s); if (c) { cover.splice(cover.indexOf(c), 1); this.grass.delete(s); this.cut(s); } const fl = this.flags.get(s); if (fl) { this.f.emblem.drop(fl); this.flags.delete(s); } const v = this.spin.findIndex(q => q.s === s); if (v >= 0) { this.f.life.drop(this.spin[v].m); this.spin.splice(v, 1); } this.fresh.delete(s); }
  /** Grass is cut or grows back a moment after the last change, once for the whole place. */
  private cut(s: Item) { this.mow.set(`${Math.floor(s.x / 24)},${Math.floor(s.z / 24)}`, [s.x, s.z]); this.mowAt = G.time + .8; }
  private put(s: Item): Put { const u = this.fresh.get(s), k = u === undefined ? 1 : Math.max(.02, 1 + 2.4 * (Math.min(1, u) - 1) ** 3 + 1.4 * (Math.min(1, u) - 1) ** 2); return { x: s.x, y: s.y, z: s.z, ry: s.r * TURN, sy: k, sx: .7 + .3 * k, sz: .7 + .3 * k, c: TONES[s.c] as [number, number, number] }; }
  private stamp(k: string) { this.found(k); const L = this.list.filter(s => this.key(s) === k && !this.off.has(s)), old = this.cells.get(k); if (!L.length) { if (old) { this.drop(old.m); this.cells.delete(k); } return; } const p = pieceOf(L[0]), b = buffers(L.map(s => this.put(s))); if (old && old.n === L.length) { old.m.thinInstanceSetBuffer('matrix', b.m, 16, true); old.m.thinInstanceSetBuffer('color', b.c, 4, true); old.m.thinInstanceRefreshBoundingInfo(false); return; } if (old) this.drop(old.m); const m = this.pack.clone(p.id, this.g.world.mats.prop); m.thinInstanceSetBuffer('matrix', b.m, 16, true); m.thinInstanceSetBuffer('color', b.c, 4, true); m.thinInstanceRefreshBoundingInfo(false); m.freezeWorldMatrix(); this.g.stage.cast(m); if (p.far < 200) this.g.stage.close.add(m); this.g.stage.range(m, 0, p.far); this.cells.set(k, { m, k: L[0].k, n: L.length }); }
  private found(k: string) { const [n, i, j] = k.split(',').map(Number), c = PIECES[n].cat; if (c !== 'floor' && c !== 'wall' && c !== 'stair') return; const id = `foot,${n},${i},${j}`, old = this.cells.get(id); if (this.fresh.size && old) return; if (old) { this.drop(old.m); this.cells.delete(id); } const P = this.list.filter(s => s.k === n && Math.floor(s.x / CELL) === i && Math.floor(s.z / CELL) === j).map(s => this.footing(s)).filter(q => !!q) as Put[]; if (!P.length) return; const m = this.pack.clone('b_stone', this.g.world.mats.prop), b = buffers(P); m.thinInstanceSetBuffer('matrix', b.m, 16, true); m.thinInstanceSetBuffer('color', b.c, 4, true); m.thinInstanceRefreshBoundingInfo(false); m.freezeWorldMatrix(); this.g.stage.range(m, 0, 160); this.cells.set(id, { m, k: 0, n: P.length }); }
  // ---------------------------------------------------------------- frame
  update(dt: number) {
    const g = this.g, P = g.player, fx = g.world.fx; if (this.on) { if (this.f.away() || P.state === 'carried' || g.cam.mode === 'strategic') this.close(); else { P.hover = this.hover && P.state === 'foot'; if (--this.wait <= 0) { this.wait = 3; this.think(); this.bar.state(); } this.draw(dt); } } else if (P.hover) P.hover = false;
    if (this.mow.size && G.time > this.mowAt) { for (const [x, z] of this.mow.values()) g.world.veg.regrow(x, z, 2); this.mow.clear(); } if (this.fresh.size) { const K = new Set<string>(); for (const [s, u] of this.fresh) { this.fresh.set(s, u + dt / .32); K.add(this.key(s)); } for (const [s, u] of this.fresh) if (u >= 1) this.fresh.delete(s); K.forEach(k => this.stamp(k)); }
    this.ropes.update(dt); if (this.f.away() || !this.list.length) return; if ((this.scan -= dt) <= 0) { this.scan = .6; const e = P.pos; this.near = this.list.filter(s => { const id = pieceOf(s).id; return (id in LIT || id === 'a_spring') && Math.abs(s.x - e.x) < 42 && Math.abs(s.z - e.z) < 42; }).sort((a, b) => Math.hypot(a.x - e.x, a.z - e.z) - Math.hypot(b.x - e.x, b.z - e.z)); }
    for (const v of this.spin) if (v.m.isEnabled()) v.m.rotation.z += dt * (.9 + .4 * Math.sin(G.time * .3 + v.s.x)); let n = 0; for (const s of this.near) { const id = pieceOf(s).id, q = LIT[id]; if (q) { if (n < 10 && (G.night > .12 || id === 'l_fire')) { n++; const [x, z] = out(s, 0, q.v ?? 0), k = .25 + .9 * G.night; g.world.ambient.lights.push({ p: V3(x, s.y + q.y, z), r: q.r, c: q.c.map(v => v * k) }); fx.sprite(x, s.y + q.y, z, .9, q.c, .35 * G.night, Spr.Spark, 1); } if (id === 'l_fire') { if (Math.random() < dt * 9) fx.emit({ p: V3(s.x + (Math.random() - .5) * .3, s.y + .85, s.z + (Math.random() - .5) * .3), v: V3(0, 1.1, 0), life: .8, s0: .3, s1: .05, c: [2.2, .8, .2], add: 1, spr: Spr.Ember, turb: 1 }); } else if (id === 'g_fount' && Math.random() < dt * 24) { const a = Math.random() * 6.28; fx.emit({ p: V3(s.x, s.y + 1.95, s.z), v: V3(Math.sin(a) * .9, 1.7, Math.cos(a) * .9), life: .95, s0: .06, s1: .04, c: [.8, 1.2, 1.5], spr: Spr.Drop, g: 7 }); } } else if (id === 'a_spring' && P.state === 'foot' && P.onGround && !this.hover && Math.abs(P.pos.y - s.y - .3) < .12 && Math.hypot(P.pos.x - s.x, P.pos.z - s.z) < .95) { P.launch(14.5); g.audio.play('bead', P.pos); this.g.dust(P.pos.clone(), 10, 1.2); } }
  }
  /** Ends the row, or closes the box. */
  back() { if (this.ropes.first) { this.ropes.first = null; this.changed(); } else if (this.anchor) { this.anchor = null; this.changed(); } else this.close(); }
  get rowing() { return !!this.anchor; } get price() { return costOf(this.ghost); }
}
export type { Vector3 };
