import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Craft } from './index';
import { buffers, type Pack, type Put } from '../world/instances';
import { haul, type Knot, leash, LONG, LOOSE, type Load, newLoad, ROPES, sag } from '../quests/rope';
import { open1, pack1, pieceOf, same, type Set as Item, TURN } from '../quests/craft';
import type { Wyrm } from '../data/content';
import { WYRM_NAME } from '../data/content';
import { V3 } from '../core/math';
import { t } from '../localization/he';
const SEG = 9, EYE: Record<string, number> = { u_cart: .55, u_barrel: .84, u_crate: .84, l_lantern: .6, u_bench: .5, u_table: .8, b_beam: .26, g_tub: .6 };
export type End = { k: 'piece'; s: Item } | { k: 'hero' } | { k: 'horse'; i: number } | { k: 'wyrm'; w: Wyrm };
interface Rope { a: End; b: End; len: number; load: Load | null; body: Mesh | null; line: Line; tight: boolean }
/** The rope itself: a chain of short pieces, drawn at once. */
export class Line {
  m: Mesh; constructor(pack: Pack, mat: Mesh['material']) { this.m = pack.clone('y_rope', mat as never); const P: Put[] = Array.from({ length: SEG }, () => ({ x: 0, y: -900, z: 0 })), b = buffers(P); m0(this.m, b); }
  set(a: readonly number[], b: readonly number[], L: number) { const Q = sag(a, b, L, SEG), P: Put[] = []; for (let i = 0; i < SEG; i++) { const p = Q[i], q = Q[i + 1], dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = Math.hypot(dx, dy, dz) || .01; P.push({ x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2 - .008, z: (p[2] + q[2]) / 2, ry: Math.atan2(-dz, dx), rz: Math.asin(dy / l), sx: l / 2 * 1.06, sy: .21, sz: .21 }); } this.m.thinInstanceSetBuffer('matrix', buffers(P).m, 16, false); this.m.setEnabled(true); }
  drop() { this.m.dispose(); }
}
const m0 = (m: Mesh, b: { m: Float32Array; c: Float32Array }) => { for (let i = 0; i < b.c.length; i += 4) b.c.set([1, 1, 1, 1], i); m.thinInstanceSetBuffer('matrix', b.m, 16, false); m.thinInstanceSetBuffer('color', b.c, 4, true); m.alwaysSelectAsActiveMesh = true; m.receiveShadows = false; };
/** Up to four ropes. A light thing tied to a horse, a dragon or the founder is dragged or hangs; tied to something firm it swings; a horse or the founder tied to something firm cannot go further than the rope. */
export class Ropes {
  live: Rope[] = []; first: End | null = null; private lag = 0;
  constructor(private c: Craft) {}
  private get g() { return this.c.g; }
  private loose(e: End) { return e.k === 'piece' && LOOSE.includes(pieceOf(e.s).id); }
  /** Which end moves as a load, if any. */
  private roles(a: End, b: End): 'load' | 'leash' | 'line' | null { if (a.k !== 'piece' && b.k !== 'piece') return null; const p = a.k === 'piece' ? a : b, o = a.k === 'piece' ? b : a; if (o.k === 'piece') return this.loose(p) || this.loose(o) ? 'load' : 'line'; if (this.loose(p) && !(o.k !== 'wyrm' && p.k === 'piece' && p.s.y > this.at(o).y + 1.2)) return 'load'; /* what is high above the head holds, it does not fall */ return o.k === 'wyrm' ? null : 'leash'; }
  private at(e: End, o = V3()): Vector3 { const f = this.c.f, g = this.g; if (e.k === 'piece') { const p = pieceOf(e.s), y = EYE[p.id] ?? Math.min(p.top, p.cat === 'wall' ? 2.4 : 3) * .96; return o.set(e.s.x, e.s.y + y, e.s.z); } if (e.k === 'hero') return o.copyFrom(g.player.pos).addInPlaceFromFloats(-Math.sin(g.player.yaw) * .16, 1.02, -Math.cos(g.player.yaw) * .16); if (e.k === 'horse') { const m = f.horses.mine[e.i].a; return o.set(m.pos.x - Math.sin(m.yaw) * .75, m.pos.y + 1.05, m.pos.z - Math.cos(m.yaw) * .75); } const D = g.adv.wyrm(e.w); return D ? o.set(D.pos.x, D.pos.y + (D.drive.air ? .5 : 1.4), D.pos.z) : o; }
  private there(e: End) { const f = this.c.f; return e.k === 'piece' ? this.c.list.includes(e.s) : e.k === 'horse' ? !!f.s.horses[e.i] : e.k === 'wyrm' ? this.g.adv.known().includes(e.w) : true; }
  name(e: End) { return e.k === 'piece' ? t(`craft.piece.${pieceOf(e.s).id}`) : e.k === 'hero' ? t('rope.me') : e.k === 'horse' ? this.c.f.horses.name(this.c.f.s.horses[e.i]) : t(WYRM_NAME[e.w]); }
  /** Who or what is in the line of sight. */
  target(from: Vector3, dir: Vector3, hit: Item | null, far: number): End { const f = this.c.f, g = this.g; let best = hit ? far : 40, e: End = hit ? { k: 'piece', s: hit } : { k: 'hero' }; const test = (c: Vector3, r: number, x: End) => { const k = Vector3.Dot(c.subtract(from), dir); if (k > 1 && k < best && Vector3.Distance(from.add(dir.scale(k)), c) < r) { best = k; e = x; } }; f.s.horses.forEach((_, i) => { const a = f.horses.mine[i]?.a; if (a?.on) test(a.pos.add(V3(0, 1, 0)), 1.2, { k: 'horse', i }); }); for (const w of g.adv.known()) { const D = g.adv.wyrm(w)!; test(D.pos.add(V3(0, 1.8, 0)), 2.6, { k: 'wyrm', w }); } for (const r of this.live) if (r.load && r.b.k === 'piece') test(V3(r.b.s.x, r.b.s.y + .4, r.b.s.z), .8, r.b); return e; }
  private is(a: End, b: End) { return a.k === b.k && (a.k === 'piece' ? a.s === (b as typeof a).s : a.k === 'horse' ? a.i === (b as typeof a).i : a.k === 'wyrm' ? a.w === (b as typeof a).w : true); }
  /** First touch chooses one end, the second ties. A touch on something already tied lets it go. */
  pick(e: End) {
    const g = this.g; if (!this.first) { const old = this.live.find(r => this.is(r.a, e) || this.is(r.b, e)); if (old && e.k !== 'hero') { this.cut(old); return; } this.first = e; g.audio.play('ui'); g.ui.toast(t('rope.second', { name: this.name(e) })); return; } const a = this.first; this.first = null; if (this.is(a, e)) { g.audio.play('deny'); g.ui.toast(t('rope.same')); return; } this.tie(a, e);
  }
  tie(a: End, b: End, len?: number, quiet = false) {
    const g = this.g, no = (k: string) => { if (!quiet) { g.audio.play('deny'); g.ui.toast(t(`rope.${k}`)); } return false; }; if (this.live.length >= ROPES) return no('four'); const role = this.roles(a, b); if (!role) return no('cannot'); if (role === 'load') { /* the load is always the second end; of two light things the lower one moves */ if (!this.loose(b) || this.loose(a) && a.k === 'piece' && b.k === 'piece' && a.s.y < b.s.y - .1) [a, b] = [b, a]; if (this.live.some(r => r.load && (this.is(r.b, b) || this.is(r.a, b)))) return no('tied'); } else if (role === 'leash' && a.k === 'piece') [a, b] = [b, a];
    const d = Vector3.Distance(this.at(a), this.at(b)), want = role === 'line' ? d * 1.06 + .1 : role === 'leash' ? (a.k === 'hero' ? LONG.hero : LONG.firm) : a.k === 'piece' ? Math.max(1.2, Math.min(d, 7)) : a.k === 'wyrm' ? LONG.air : LONG.tow; if (d > 26) return no('far'); const r: Rope = { a, b, len: len ?? +want.toFixed(2), load: null, body: null, tight: false, line: new Line(this.c.pieces, g.world.mats.prop) }; if (role === 'load' && b.k === 'piece') { const s = b.s; r.load = newLoad(s.x, s.y, s.z, s.r * TURN); this.c.free1(s, true); r.body = this.c.solo(s); } this.live.push(r); this.draw(r); if (!quiet) { g.audio.play('ratchet', this.at(b)); g.ui.toast(t(role === 'load' ? (a.k === 'piece' ? 'rope.hangs' : 'rope.pulls') : role === 'leash' ? 'rope.holds' : 'rope.done')); this.save(); } return true;
  }
  /** Lets go: a load comes to rest where it is and is an ordinary piece again. */
  cut(r: Rope, quiet = false) { const i = this.live.indexOf(r); if (i < 0) return; this.live.splice(i, 1); this.rest(r); r.line.drop(); if (!quiet) { this.g.audio.play('air_gather', this.at(r.b)); this.g.ui.toast(t('rope.cut')); this.save(); } }
  private rest(r: Rope) { if (r.body) { this.g.stage.uncast(r.body); r.body.dispose(); r.body = null; } if (r.load && r.b.k === 'piece' && this.c.list.includes(r.b.s)) { const s = r.b.s, q = r.load, g = this.g.world.col.ground(q.x, q.z, q.y + .3, .3); s.x = q.x; s.z = q.z; s.y = q.on || g < -90 ? q.y : g; s.r = (Math.round(q.yaw / TURN) % 24 + 24) % 24; Object.assign(s, open1(pack1(s))); this.c.free1(s, false); this.c.write(s); } r.load = null; }
  drop() { for (const r of [...this.live]) { this.live.splice(this.live.indexOf(r), 1); if (r.body) { this.g.stage.uncast(r.body); r.body.dispose(); } r.line.drop(); } this.first = null; }
  /** Everything about a piece that is being taken away. */
  gone(s: Item) { for (const r of [...this.live]) if (r.a.k === 'piece' && r.a.s === s || r.b.k === 'piece' && r.b.s === s) this.cut(r, true); if (this.first?.k === 'piece' && this.first.s === s) this.first = null; }
  private key(e: End): Knot { return e.k === 'piece' ? pack1(e.s) : e.k === 'hero' ? 'hero' : e.k === 'horse' ? 'h' + e.i : e.w; }
  private save() { this.c.s.t = this.live.map(r => ({ a: this.key(r.a), b: this.key(r.b), len: r.len })); }
  sync() { this.drop(); const find = (k: Knot): End | null => { if (k === 'hero') return { k: 'hero' }; if (typeof k === 'string') return /^h\d$/.test(k) ? { k: 'horse', i: +k[1] } : { k: 'wyrm', w: k as Wyrm }; const q = open1(k as never), s = this.c.list.find(x => same(x, q)); return s ? { k: 'piece', s } : null; }; for (const q of this.c.s.t ?? []) { const a = find(q.a), b = find(q.b); if (a && b && this.there(a) && this.there(b)) this.tie(a, b, q.len, true); } this.save(); }
  private draw(r: Rope) { const a = this.at(r.a), b = r.load && r.b.k === 'piece' ? V3(r.load.x, r.load.y + this.eye(r), r.load.z) : this.at(r.b); r.line.set([a.x, a.y, a.z], [b.x, b.y, b.z], r.len); }
  private eye(r: Rope) { return r.b.k === 'piece' ? EYE[pieceOf(r.b.s).id] ?? pieceOf(r.b.s).top : 0; }
  update(dt: number) {
    this.g.player.swing = false; if (!this.live.length) return; const g = this.g, P = g.player, col = g.world.col, eye = g.stage.camera.position; for (const r of [...this.live]) {
      if (!this.there(r.a) || !this.there(r.b)) { this.cut(r, true); continue; } const a = this.at(r.a), near = Vector3.DistanceSquared(a, eye) < 160 * 160 || r.a.k !== 'piece';
      if (r.load && r.b.k === 'piece') {
        const q = r.load, s = r.b.s; if (!near) continue; if (Math.hypot(a.x - q.x, a.y - q.y, a.z - q.z) > r.len + 14) { /* its bearer was moved far away at once */ q.x = a.x; q.z = a.z; q.y = Math.max(col.ground(a.x, a.z, a.y, 0), a.y - r.len); q.vx = q.vy = q.vz = 0; } haul(q, a.x, a.y, a.z, r.len, this.eye(r), dt, (x, z, y) => { const h = col.ground(x, z, y + .5, .3); return h < -90 ? -1e4 : h; }, pieceOf(s).id === 'u_cart' || pieceOf(s).id === 'u_barrel' ? .9 : 3.2); if (q.on || r.a.k !== 'piece') { const w = { x: q.x, y: q.y + .1, z: q.z }; if (col.resolve(w, .3, .7)) { q.x = w.x; q.z = w.z; } } if (q.on && r.a.k !== 'piece') { const dx = q.x - a.x, dz = q.z - a.z, d = Math.hypot(dx, dz) || 1, gap = (r.a.k === 'wyrm' ? 3 : r.a.k === 'horse' ? .9 : .5) + pieceOf(s).hv; if (d < gap && a.y - q.y < 2.4) { q.x = a.x + dx / d * gap; q.z = a.z + dz / d * gap; } } if (q.y < -80) { this.cut(r, true); this.c.apply({ add: [], del: [s] }, false); continue; }
        const m = r.body!; m.position.set(q.x, q.y, q.z); const lx = a.x - q.x, ly = Math.max(.4, a.y - q.y), lz = a.z - q.z, k = q.on ? 0 : .8; m.rotation.set(Math.atan2(lz * Math.cos(q.yaw) + lx * Math.sin(q.yaw), ly) * k, q.yaw, -Math.atan2(lx * Math.cos(q.yaw) - lz * Math.sin(q.yaw), ly) * k); s.x = q.x; s.y = q.y; s.z = q.z; if (r.a.k === 'hero' && P.state === 'foot' && q.on && Math.hypot(a.x - q.x, a.z - q.z) > r.len * .9) { P.vel.x *= 1 - dt * 3; P.vel.z *= 1 - dt * 3; }
      } else if (r.a.k === 'hero' && P.state === 'foot' && !g.adv.front.away()) { const b = this.at(r.b); if (Vector3.Distance(b, P.pos) > r.len + 30) { this.cut(r); continue; } r.tight = leash(P.pos, P.vel, [b.x, b.y, b.z], r.len, 1.02); if (r.tight && !P.onGround) { P.vel.y = Math.max(P.vel.y, -14); P.swing = true; } } else if (r.a.k === 'horse') { const h = this.c.f.horses.mine[r.a.i], b = this.at(r.b), v = { x: 0, y: 0, z: 0 }; if (Vector3.Distance(b, h.a.pos) > r.len + 40) { this.cut(r, true); continue; } const y = h.a.pos.y; if (leash(h.a.pos, v, [b.x, h.a.pos.y + 1, b.z], r.len, 1)) h.a.v *= .4; h.a.pos.y = y; }
      if (near) this.draw(r); else r.line.m.setEnabled(false);
    } if ((this.lag += dt) > 3) { this.lag = 0; for (const r of this.live) if (r.load && r.b.k === 'piece') this.c.write(r.b.s); this.save(); }
  }
  /** On foot beside something that is tied. */
  offers(p: Vector3, add: (d: number, text: string, run: () => void) => void) { for (const r of this.live) { const b = r.load ? V3(r.load.x, r.load.y, r.load.z) : this.at(r.b), d = Math.hypot(b.x - p.x, b.z - p.z); if (d < 2 && Math.abs(b.y - p.y) < 3.4) add(2.4 + d * .2, t('rope.untie'), () => this.cut(r)); } }
  /** Whether the founder hangs from a rope right now. */
  get hanging() { return this.live.some(r => r.tight && !this.g.player.onGround); }
}
