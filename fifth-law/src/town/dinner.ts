import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Quaternion, type Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from '../frontier';
import type { Carrier } from '../characters/player';
import type { Add, Task } from './settlement';
import type { Npc } from '../characters/npc';
import { DINNER, LAID, type Recipe, SEATS, TOASTS } from '../data/dinner';
import { dish, eaten, invite, laid, newTable, type Table } from '../quests/dinner';
import { hearts } from '../quests/visits';
import { cookDish } from '../quests/pocket';
import { DEN } from '../world/house';
import { G } from '../rendering/globals';
import { Spr } from '../rendering/fx';
import { V3 } from '../core/math';
import { lines, t } from '../localization/he';
import { ACT } from './folk';
const seatAt = (i: number) => { const [u, v, r] = SEATS[i]; return { pos: V3(DEN.x + LAID.x + u, DEN.y, DEN.z + LAID.z + v), yaw: r, rot: Quaternion.RotationYawPitchRoll(r, 0, 0), speed: 0, chair: true }; };
/** An evening at a neighbour's table: an invitation, a laid table, a story and the recipe of the house. */
export class Dinner {
  private m: Mesh | null = null; private act: 'eat' | 'cheers' | null = null; private L: Npc[] = []; private busy = false;
  constructor(private f: Frontier) {}
  private get g() { return this.f.g; } private get c() { return this.f.settle; }
  get s(): Table { return this.f.visits.s.table ??= newTable(); }
  /** Who waits with a laid table right now. */
  get who() { return this.c.open && laid(this.s, this.c.day, G.hour) && this.f.visits.lot(this.s.who!) ? this.s.who : null; }
  /** Neighbours close enough to ask, each with a home of their own. */
  private get friends() { const V = this.f.visits; return this.c.s.folk.filter(id => hearts(V.s, id) >= DINNER.hearts && V.lot(id)); }
  sync() { this.clear(); this.busy = false; }
  task(): Task | null { const w = this.who; if (!w || this.f.away()) return null; const q = this.f.visits.doorOf(w); return !q ? null : { id: 'dinner', title: t('dinner.title'), text: t('dinner.todo', { name: this.c.name(w) }), n: 0, of: 1, at: q.add(V3(0, 2.4, 0)) }; }
  /** The room is ready before the founder comes in. */
  lay(id: string | null) {
    this.clear(); if (!id || id !== this.who) return; const f = this.f, w = f.g.world, m = this.m = f.craft.pack.clone('u_feast', w.mats.prop); m.position.set(DEN.x + LAID.x, DEN.y, DEN.z + LAID.z); w.stage.cast(m); const F = this.c.folk, V = f.visits, more = this.friends.filter(q => q !== id)[0] ?? this.c.s.folk.find(q => q !== id && V.lot(q));
    [id, more].forEach((q, i) => { const p = q && this.c.person(q); if (!p) return; F.free('~' + q); const n = F.who('~d' + i, p, DEN.x + LAID.x, DEN.z + LAID.z); if (!n) return; const S = seatAt(i + 1); n.seat = () => S; this.L.push(n); });
  }
  private clear() { if (this.m) { this.g.stage.uncast(this.m); this.m.dispose(); this.m = null; } for (const n of this.L) n.seat = null; this.L = []; this.act = null; this.c.folk.free('~d0'); this.c.folk.free('~d1'); }
  get on() { return !!this.m; }
  offers(p: Vector3, add: Add) { if (!this.m || this.busy || !this.s.who) return; if (Math.hypot(p.x - DEN.x - LAID.x, p.z - DEN.z - LAID.z) < 2.6) add(-1, t('dinner.sit'), () => void this.sit()); }
  private async sit() {
    const g = this.g, P = g.player, c = this.c, id = this.s.who; if (!id || this.busy || !this.L.length) return; this.busy = true; const S = seatAt(0), C: Carrier = { name: 'bench', pos: S.pos, rot: S.rot, yaw: S.yaw, speed: 0, move: 'sit', big: 1, focus: S.pos.add(V3(0, 1.2, 0)), drive: () => {} }, up = V3(DEN.x + LAID.x - 1.9, DEN.y, DEN.z + LAID.z + 1.5), name = c.name(id), r = dish(this.s), host = this.L[0]; g.busy = true;
    try {
      await g.ui.fade(() => { P.carry(C); g.cloak.reset(); this.view(); }); const say = async (L: readonly string[], n = host, who = name) => { n.talking = true; await g.ui.say(who, L); n.talking = false; };
      await say([t('dinner.hello'), t('dinner.dish', { dish: t(`dinner.${r.id}.name`) })]); this.act = 'eat'; g.audio.play('ring', S.pos, .4); await say(lines(`dinner.${r.id}.story`)); const k = await g.ui.choose(t('dinner.toast'), t('dinner.toastSub'), TOASTS.map((q, i) => ({ id: q, icon: ['home', 'fire', 'dragon'][i], name: t(`dinner.to.${q}.name`), desc: t(`dinner.to.${q}.do`) })), t('dinner.quiet'));
      this.act = 'cheers'; g.audio.play('chime', S.pos, .5); this.f.hearts(V3(DEN.x + LAID.x, DEN.y + 1.6, DEN.z + LAID.z), 30, [2.4, 1.5, .8]); await say([t(k ? `dinner.to.${k}.say` : 'dinner.fine')], this.L[1] ?? host, this.L[1] ? t('dinner.guest') : name); this.act = null; await say([t('dinner.take', { dish: t(`dinner.${r.id}.name`) })]);
      const e = eaten(this.s, c.day); this.eat(e.r); this.f.visits.closer(id); if (e.fresh) g.adv.say(t(`dinner.${r.id}.name`), t('dinner.recipe'), 'gift'); else { g.adv.j.s.nectar++; g.adv.say(t('dinner.thanks'), t('dinner.again'), 'gift'); } c.deed(1); void g.saveTo('auto', true);
    } finally { await g.ui.fade(() => { g.cam.shot = null; P.drop(up); P.pos.y = DEN.y; P.yaw = 2.2; g.cam.yaw = 2.2; g.cam.snap(P.pos.add(V3(0, 1.4, 0))); g.cloak.reset(); this.act = null; }); g.busy = false; this.busy = false; }
  }
  /** The meal itself works at once, like one from the founder's own kitchen. */
  private eat(r: Recipe) { const s = this.f.pocket.s; if (r.gives === 'tea' || r.gives === 'soup') cookDish(s, r, this.c.day); else s.warm = { id: 'soup', left: 8 }; }
  private view() { const c = V3(DEN.x + LAID.x, DEN.y + 1.05, DEN.z + LAID.z); this.g.cam.shot = { eye: c.add(V3(-2.9, 1.05, 2.1)), look: c.add(V3(.2, -.05, -.15)) }; }
  update() {
    const c = this.c, g = this.g; if (this.m) { const p = V3(DEN.x + LAID.x, DEN.y + 1.05, DEN.z + LAID.z); for (const s of [-.62, .62]) { g.world.fx.sprite(p.x + s, p.y, p.z, .28, [2.4, 1.4, .5], .8, Spr.Puff, 1); } g.world.ambient.lights.push({ p: p.add(V3(0, .3, 0)), r: 5, c: [.55, .36, .18] }); if (!g.adv.house?.inside) { this.clear(); return; } this.L.forEach((n, i) => { const A = this.act; if (A && !n.talking) n.body.overlay = { pose: A === 'eat' ? ACT.eat(G.time, i * 1.7) : ACT.cheers(G.time + i), w: 1, rate: 7 }; else if (n.body.overlay?.w) n.body.overlay = { ...n.body.overlay, w: 0, rate: 5 }; }); const H = g.hero; if (this.act && this.busy) H.overlay = { pose: this.act === 'eat' ? ACT.eat(G.time, .9) : ACT.cheers(G.time), w: 1, rate: 7 }; else if (H.overlay?.w && this.busy) H.overlay = { ...H.overlay, w: 0, rate: 5 }; return; }
    if (!this.f.ready('dinner', 2) || this.busy || this.f.away()) return; const id = this.who ? null : invite(this.s, c.day, G.hour, this.friends); if (id) { g.adv.say(t('dinner.title'), t('dinner.from', { name: c.name(id) }), 'chime'); void g.saveTo('auto', true); }
  }
}
