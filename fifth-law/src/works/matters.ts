import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Works } from './index';
import { type Matter, MATTERS } from '../data/more';
import { decide, nextMatter } from '../quests/more';
import { heightAt, inVerdania } from '../world/layout';
import type { Add, Task } from '../town/settlement';
import type { Npc } from '../characters/npc';
import { ACT } from '../town/folk';
import { pose } from '../characters/humanoid';
import type { Box, Circle } from '../world/collision';
import { G } from '../rendering/globals';
import { Spr } from '../rendering/fx';
import { clamp, V3 } from '../core/math';
import { lines, t } from '../localization/he';
const R = Math.random, SOLID: Record<string, number> = { m_garden: 1.3, m_stage: 1.7, m_treebench: 1.2, m_carving: .8, m_bookcart: 1, m_globe: .8, m_horse: 1, m_dragon: 1, m_table: 1.1, m_fountain: 1.3, m_trough: .9, m_rootshrine: 1, m_tollbox: .4, m_welcome: .4 };
const HAIL = (k: number) => pose({ sx: -.03, nx: -.06, aRsw: 2.3, aRab: .45 + .28 * Math.sin(k * 11), aRel: .5, wR: .3 * Math.sin(k * 11), cR: .15, aLsw: .1, aLel: .4, fLz: .05, fRz: -.04, brow: .5 });
/** Questions that wait for the founder where they arise. Each answer leaves something standing in the town for good. */
export class Matters {
  now: Matter | null = null; private who: Npc[] = []; private things: { m: Mesh; t: number; y: number }[] = []; private walls: (Box | Circle)[] = []; private called = false; private busy = false; private hail: { n: Npc; t: number } | null = null; private seen = new Map<string, number>(); private wait = 6;
  constructor(private w: Works) {}
  private get f() { return this.w.f; } private get g() { return this.w.f.g; } private get m() { return this.w.f.more; }
  sync() { this.leave(); this.wait = 6; for (const q of this.things) { this.g.world.stage.uncast(q.m); q.m.dispose(); } this.things = []; for (const c of this.walls) this.g.world.col.remove(c); this.walls = []; for (const [k, v] of Object.entries(this.m.matters)) this.set(k, v, true); }
  /** What was chosen now stands there. */
  private set(id: string, way: string, instant: boolean) { const x = MATTERS.find(q => q.id === id)?.ways.find(q => q.id === way); if (!x) return; const y = heightAt(x.x, x.z) - .03, m = this.w.put(x.mesh, x.x, x.z, x.ry, { s: x.s, far: 150, live: true, wave: ['m_garden', 'm_awnings', 'm_swing', 'm_stage'].includes(x.mesh) }); this.things.push({ m, t: instant ? 9 : 0, y }); const r = SOLID[x.mesh]; if (r) this.walls.push(this.g.world.col.circle(x.x, x.z, r, y - 1, y + 2.4)); if (!instant) m.scaling.setAll(.01); }
  get where() { const n = this.now; return n ? V3(n.at[0], heightAt(n.at[0], n.at[1]), n.at[1]) : null; }
  task(): Task | null { const n = this.now; return n ? { id: 'matter', title: t(`matter.${n.id}.name`), text: t('matter.go'), n: 0, of: 1, at: this.where!.add(V3(0, 2.6, 0)) } : null; }
  marks() { const n = this.now; return n ? [{ x: n.at[0], z: n.at[1], k: 'flag' }] : []; }
  /** Called away from work for a question. */
  holds(n: Npc) { return this.who.includes(n); }
  private leave() { for (const n of this.who) { n.post = null; if (n.body.overlay) n.body.overlay = { ...n.body.overlay, w: 0, rate: 5 }; } this.who = []; this.now = null; this.called = false; }
  offers(p: Vector3, add: Add) { const n = this.now; if (n && !this.busy && Math.hypot(p.x - n.at[0], p.z - n.at[1]) < 4.6 && Math.abs(p.y - this.where!.y) < 3) add(.15, t('matter.hear'), () => void this.hear()); }
  private async hear() {
    const n = this.now, g = this.g, c = this.f.settle; if (!n || this.busy) return; this.busy = true; try {
      const L = lines(`matter.${n.id}.say`); for (const [i, q] of this.who.entries()) if (L[i]) await c.chat(q, t(`npc.${q.def.id}.role`), [L[i]]);
      const id = await g.ui.choose(t(`matter.${n.id}.name`), t('matter.sub'), n.ways.map((w, i) => ({ id: w.id, icon: i ? 'leaf' : 'check', name: t(`matter.${n.id}.${w.id}`), desc: t(`matter.${n.id}.${w.id}Do`), tag: w.cost ? t('items.cost', { n: w.cost }) : w.pay ? t('matter.brings', { n: w.pay }) : '' })), t('matter.later')); if (!id) return; const w = n.ways.find(x => x.id === id)!; if (w.cost && !this.f.spend(w.cost)) return;
      if (!decide(this.m, n.id, id, this.f.s.day)) return; g.adv.reach(1.2); this.set(n.id, id, false); g.dust(V3(w.x, heightAt(w.x, w.z), w.z), 24, 2.4); g.audio.play('gift'); this.f.hearts(V3(w.x, heightAt(w.x, w.z) + 1.6, w.z), 30, [2.4, 1.9, .8]); if (w.pay) this.f.pay(w.pay); const who = this.who; g.cam.shake(.12); this.leave(); for (const q of who) { q.post = { x: q.pos.x, z: q.pos.z, face: Math.atan2(w.x - q.pos.x, w.z - q.pos.z) }; q.body.overlay = { pose: ACT.cheer(R(), 0), w: 1, rate: 8 }; setTimeout(() => { if (q.post && !this.who.includes(q)) q.post = null; if (q.body.overlay) q.body.overlay = { ...q.body.overlay, w: 0, rate: 5 }; }, 4200); }
      g.ui.toast(t(`matter.${n.id}.${id}`), t('matter.stays')); if (w.deed) this.f.settle.deed(w.deed); void g.saveTo('auto', true);
    } finally { this.busy = false; }
  }
  update(dt: number, sky: boolean) {
    for (const q of this.things) if (q.t < 3) { q.t += dt; const k = clamp(q.t / 1.4), e = 1 - (1 - k) ** 3 * Math.cos(k * 9); q.m.scaling.setAll(Math.max(.01, e)); }
    if (sky || !this.f.settle.open) return; const g = this.g, P = g.player, p = P.pos, free = P.state === 'foot' && !g.ui.talking && !this.busy;
    if (!this.now) { if ((this.wait -= dt) < 0) { this.wait = 4; const far = inVerdania(p.x, p.z), n = nextMatter(this.m, this.f.settle.s.stage - 1, far, this.f.s.day); if (n && !this.f.town.feast && !this.f.settle.s.trial && Math.hypot(p.x - n.at[0], p.z - n.at[1]) < 85) { const L = n.who.map(id => g.npcs.find(x => x.def.id === id)); if (L.every(x => x && !x.talking && !this.f.settle.crew.includes(x))) { this.now = n; this.who = L as Npc[]; this.called = false; } } } }
    else {
      const n = this.now, W = this.where!, d = Math.hypot(p.x - W.x, p.z - W.z); if (d > 150 && !this.busy) { this.leave(); return; } this.who.forEach((q, i) => { const a = 1.2 + i * 2.6, x = W.x + Math.sin(a) * 1.5, z = W.z + Math.cos(a) * 1.5; if (!this.busy) q.post = { x, z, face: d < 14 ? Math.atan2(p.x - x, p.z - z) : a + Math.PI, speed: 2.8 }; if (!this.busy) this.f.settle.fetch(q, { x, z }, dt * 2.4); if (q.there && !q.talking && !this.busy) q.body.overlay = { pose: d < 16 && d > 4.6 && i === 0 ? HAIL(G.time) : ACT.argue(G.time, i * 2), w: 1, rate: 8 }; else if (q.talking && q.body.overlay?.w) q.body.overlay = { ...q.body.overlay, w: 0, rate: 6 }; });
      if (d < 90) g.world.fx.sprite(W.x, W.y + 3 + .15 * Math.sin(G.time * 2), W.z, .9, [2.4, 1.7, .5], .9, Spr.Spark, 1, G.time * .5); if (!this.called && d < 60 && this.f.ready('matter', 40)) { this.called = true; g.adv.say(t(`matter.${n.id}.name`), t('matter.go'), 'chime'); }
    }
    // people notice the founder walking by
    if (this.hail) { const h = this.hail; h.t += dt; if (h.t > 1.5 || h.n.talking) { if (h.n.body.overlay) h.n.body.overlay = { ...h.n.body.overlay, w: 0, rate: 6 }; this.hail = null; } else h.n.body.overlay = { pose: HAIL(h.t), w: 1, rate: 9 }; }
    else if (free && Math.hypot(P.vel.x, P.vel.z) > .6) for (const n of g.npcs) { if (!n.out || n.talking || n.seat || n.body.overlay?.w || n.speed > .3 || this.who.includes(n)) continue; const d = Math.hypot(n.pos.x - p.x, n.pos.z - p.z); if (d > 6.5 || d < 2.6 || (this.seen.get(n.def.id) ?? -99) > G.time - 70) continue; this.seen.set(n.def.id, G.time); this.hail = { n, t: 0 }; break; }
  }
}
