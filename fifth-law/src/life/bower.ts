import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Model } from '../core/assets';
import type { Life } from './index';
import type { Add, Goals, Task } from '../town/settlement';
import type { Side } from '../data/content';
import { LIFE, TINT, TOKENS } from '../data/life';
import { bowerNew, bowerOpen, display, wants } from '../quests/life';
import { Bird, BOWER } from '../creatures/bird';
import { paint } from '../creatures/animal';
import { heightAt } from '../world/layout';
import { G } from '../rendering/globals';
import { Spr } from '../rendering/fx';
import { V3 } from '../core/math';
import { t } from '../localization/he';
const P = LIFE.bower, R = Math.random;
/** A bird that arranges a display in one colour. Everything that is still missing lies in the forest around it. */
export class Bower {
  model!: Model; private b!: Bird; private hut!: Mesh; private shown: Mesh[] = []; private key = ''; private happy = 0; private t = 3; private held: number[] = []; private job = 0;
  constructor(private l: Life) {}
  private at(x: number, z: number) { const s = Math.sin(P.ry), c = Math.cos(P.ry), u = P.x + x * c + z * s, w = P.z - x * s + z * c; return V3(u, heightAt(u, w), w); }
  private slot(i: number) { const a = -1.15 + i * .575; return this.at(Math.sin(a) * 1.15, .75 + Math.cos(a) * 1.05); }
  load() { const g = this.l.g, y = heightAt(P.x, P.z); this.hut = this.l.put('bower', P.x, P.z, P.ry, { far: 110 }); for (const s of [-1, 1]) { const q = this.at(s * .48, 0); g.world.col.box(q.x, q.z, .2, .75, P.ry, y - 1, y + 1.4); } paint(this.model, BOWER); this.b = new Bird(g.world, this.model, .92); this.b.place(this.at(0, 1.1), P.ry); this.b.onFlap = () => g.audio.play('wing', this.b.pos, .4); }
  sync() { this.held = []; this.happy = 0; this.b.place(this.at(0, 1.1), P.ry); this.arrange(); }
  private get left() { const s = this.l.s; return TOKENS.map((_, i) => i).filter(i => !s.bower.hits.includes(i) && !this.held.includes(i)); }
  /** Finished pieces lie in a fan before the arch. */
  private arrange() { const s = this.l.s, c = wants(s), k = c + s.bower.hits.join(); if (k === this.key) return; this.key = k; this.shown.forEach(m => this.l.drop(m)); this.shown = []; for (const i of s.bower.hits) for (let n = 0; n < 3; n++) { const p = this.slot(i), a = n * 2.1 + i, r = n ? .20 : 0; this.shown.push(this.l.put(this.l.tinted(TOKENS[i], c, TINT[c]), p.x + Math.cos(a) * r, p.z + Math.sin(a) * r, a, { y: p.y + .02, s: n ? .75 : 1.05, far: 70 })); } }
  get active() { return this.l.c.track === 'bower' || this.held.length > 0 || this.l.s.bower.hits.length > 0 && bowerOpen(this.l.s, this.l.day); }
  goals(): Goals[] { const l = this.l, s = l.s; if (!bowerOpen(s, l.day) || !this.active) return []; const c = wants(s), S = l.c.spots('bower' + s.bower.done, TOKENS.length, 62, 128); return TOKENS.map((m, i) => ({ q: { id: `~bower.${s.bower.done}m${i}` } as unknown as Side, left: this.left.includes(i) && S[i] ? [{ p: S[i], i }] : [], mesh: l.tinted(m, c, TINT[c]), pack: l.pack })); }
  found(i: number) { if (!this.held.includes(i)) this.held.push(i); const n = this.held.length + this.l.s.bower.hits.length; this.l.g.ui.toast(t('bower.got'), `${n}/${TOKENS.length}`); }
  task(): Task | null { const l = this.l, s = l.s; if (!this.active || !bowerOpen(s, l.day) || s.bower.hits.length >= TOKENS.length) return null; const left = this.left, G0 = l.g.adv.loot.goals.filter(x => !x.done && x.side.startsWith('~bower.')), p = l.g.player.pos, q = G0.sort((a, b) => Vector3.Distance(a.p, p) - Vector3.Distance(b.p, p))[0]; return { id: 'bower', title: t('bower.name'), text: t(left.length ? 'bower.find' : 'bower.back', { c: t('colour.' + wants(s)) }), n: TOKENS.length - left.length, of: TOKENS.length, at: q ? q.p.add(V3(0, .8, 0)) : this.at(0, 1).add(V3(0, 1.4, 0)) }; }
  offers(p: Vector3, add: Add) {
    const l = this.l, s = l.s, d = Math.hypot(p.x - P.x, p.z - P.z), g = l.g; if (d > 3.8) return; if (this.held.length) { add(.2, t('bower.give'), () => this.give()); return; } if (!bowerOpen(s, l.day)) { add(1.4, t('bower.admire'), () => { this.happy = 6; g.audio.play('birds', this.b.pos); g.ui.toast(t('bower.rest')); }); return; }
    add(.9, t('bower.ask'), () => { l.c.track = 'bower'; this.b.body.call = 1; g.audio.play('birds', this.b.pos); g.adv.syncSides(); g.adv.say(t('bower.name'), t('bower.wants', { c: t('colour.' + wants(s)) }), 'chime'); });
  }
  private give() { const l = this.l, g = l.g; g.adv.reach(1.3); let end = 0; for (const i of this.held) { end = Math.max(end, display(l.s, i, l.day)); l.c.sparks(this.slot(i).add(V3(0, .3, 0)), TINT[wants(l.s)].map(v => .3 + v * 2), 16, .7); } this.held = []; this.arrange(); g.audio.play('bead', this.b.pos); if (end !== 2) { this.happy = 3; g.ui.toast(t('bower.more')); g.adv.syncSides(); return; } this.happy = 12; if (l.c.track === 'bower') l.c.track = null; g.audio.play('birds', this.b.pos); if (g.adv.j.owns('dc_bower')) { l.f.pay(14); l.c.gift(R() < .3 ? 'part' : 'nectar'); g.adv.say(t('bower.done'), t('bower.thanks'), 'gift'); } else { g.adv.notes(g.adv.j.give('dc_bower')); g.adv.say(t('bower.done'), t('bower.gift'), 'gift'); } g.adv.syncSides(); l.c.deed(2); }
  update(dt: number, eye: Vector3, sky: boolean, open: boolean) {
    const l = this.l, b = this.b, d = l.dist(P.x, P.z); b.on = open && !sky; if (Vector3.DistanceSquared(this.hut.position, eye) > 130 * 130 || sky) { b.update(dt, eye); return; } if (bowerNew(l.s, l.day)) { this.arrange(); l.g.adv.syncSides(); } this.arrange();
    this.happy = Math.max(0, this.happy - dt); b.body.dance = this.happy > 0 && !b.busy ? 1 : 0; b.look = d < 8 ? l.g.player.pos.add(V3(0, 1.3, 0)) : null; if (this.happy > 0 && R() < dt * 9) { const c = TINT[wants(l.s)]; l.g.world.fx.emit({ p: b.pos.add(V3((R() - .5) * .8, .3, (R() - .5) * .8)), v: V3((R() - .5), 1 + R(), (R() - .5)), life: 1.4, s0: .08, s1: .06, c: [.3 + c[0] * 1.6, .3 + c[1] * 1.6, .3 + c[2] * 1.6], a: .9, spr: Spr.Petal, turb: 2, spin: 5 }); }
    // it keeps moving its treasures about: walks to one, tilts it into place, steps back to judge
    if (!b.busy && this.happy <= 0) { this.t -= dt; const n = this.job % 6, to = n === 5 ? this.at(0, 0) : n % 2 ? this.at(.2, 2.3) : this.slot((this.job >> 1) % 5); if (d < 2.2) { b.body.peck = 0; } else if (b.walk(dt, to.x, to.z)) { b.body.peck = n % 2 === 0 && this.t > .8 ? 1 : 0; if (this.t < 0) { this.t = 2 + R() * 2.4; this.job++; } } else this.t = Math.max(this.t, 1.8); } void G; b.update(dt, eye);
  }
}
