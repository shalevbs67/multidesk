import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Life } from './index';
import type { Add, Task } from '../town/settlement';
import { LIFE } from '../data/life';
import { canFeed, dawn, feed, takeGift } from '../quests/life';
import { Bird, CROW } from '../creatures/bird';
import { loadHerd, paint } from '../creatures/animal';
import { heightAt } from '../world/layout';
import { G } from '../rendering/globals';
import { Spr } from '../rendering/fx';
import { V3 } from '../core/math';
import { t } from '../localization/he';
const R = Math.random, P = LIFE.crows;
/** Three crows with a perch by the founder's house. Whoever feeds them finds something in the bowl the next morning; a key means there is a chest, and they know the way. */
export class Crows {
  private birds: Bird[] = []; private bowl!: Mesh; private food!: Mesh; private gift: Mesh | null = null; private giftOf = ''; private meal = 0; private calm = 0; private chest: { m: Mesh; p: Vector3; open: number } | null = null; private bringing: Mesh | null = null; private caw = 6; private n = 0;
  constructor(private l: Life) {}
  private at(x: number, y: number, z: number) { const s = Math.sin(P.ry), c = Math.cos(P.ry); return V3(P.x + x * c + z * s, heightAt(P.x, P.z) - .03 + y, P.z - x * s + z * c); }
  private perch(i: number) { return this.at(...([[-.62, 2.05, -.40], [.58, 2.46, -.37], [-.33, 2.90, -.49]] as [number, number, number][])[i]); }
  async load() { const g = this.l.g, y = heightAt(P.x, P.z); this.bowl = this.l.put('crowpost', P.x, P.z, P.ry, { far: 130 }); g.world.col.circle(P.x, P.z, .5, y - 1, y + 2.4); const b = this.at(0, 1.27, 0); this.food = this.l.put('nutbowl', b.x, b.z, 0, { y: b.y, far: 60, live: true }); this.food.isVisible = false; const L = await loadHerd(g.stage, 'bird.glb', 4); L.forEach((m, i) => { g.dressUp(m, .5); if (i === 3) { this.l.bower.model = m; return; } paint(m, CROW); const q = new Bird(g.world, m, [1.25, 1.12, 1.18][i]); q.place(this.perch(i), P.ry + (R() - .5)); q.onFlap = () => g.audio.play('wing', q.pos, .5); this.birds.push(q); }); }
  sync() { this.show(); this.meal = 0; this.food.isVisible = false; this.unchest(); this.l.drop(this.bringing); this.bringing = null; this.birds.forEach((b, i) => { b.place(this.perch(i), P.ry + (i - 1) * .5); b.body.peck = 0; }); }
  private show() { const k = this.l.s.crows.bowl, id = k && k !== 'key' ? 'g_' + k : k ? 'ev_key' : ''; if (id === this.giftOf) return; this.l.drop(this.gift); this.gift = null; this.giftOf = id; if (id) { const p = this.at(.08, 1.40, .06); this.gift = this.l.put(id, p.x, p.z, .6, { y: p.y, far: 70, live: true, s: id === 'ev_key' ? .5 : 1, pack: id === 'ev_key' ? this.l.c.pack : undefined }); } }
  /** Everyone back to the perch, except a crow that is on its way with something. */
  private home(speed = 7.5, lift = 1) { this.birds.forEach((b, i) => { if (i || !this.bringing) b.fly(this.perch(i), P.ry + (i - 1) * .5, null, speed, lift); }); }
  private unchest() { if (!this.chest) return; this.l.drop(this.chest.m); this.chest = null; }
  offers(p: Vector3, add: Add) {
    const l = this.l, s = l.s, g = l.g, d = Math.hypot(p.x - P.x, p.z - P.z); if (d < 2.4 && !this.bringing) { if (s.crows.bowl) add(.2, t('crow.take'), () => this.take()); else if (this.meal <= 0) { if (canFeed(s, l.day)) add(.6, t('crow.feed'), () => this.feed(false)); else if (s.crows.cakes) add(.6, t('crow.cake'), () => this.feed(true)); else add(2, t('crow.greet'), () => { g.adv.reach(1); this.birds.forEach((b, i) => setTimeout(() => { b.body.call = .5; g.audio.play('caw', b.pos, .7); }, i * 320)); g.ui.toast(t(s.crows.bowl === null && s.crows.trust > s.crows.gifts ? 'crow.wait' : 'crow.full')); }); } }
    const c = this.chest; if (c && !c.open && Math.hypot(p.x - c.p.x, p.z - c.p.z) < 2.3) add(.1, t('crow.open'), () => this.unlock());
  }
  private feed(cake: boolean) { const l = this.l, g = l.g; if (!feed(l.s, l.day, cake)) return; g.adv.reach(1.2); g.audio.play('bead', this.food.position); this.meal = 15; this.food.isVisible = true; const m = l.s.crows.trust; g.ui.toast(t(cake ? 'crow.loved' : m > 2 ? 'crow.fedOld' : 'crow.fed')); this.birds.forEach((b, i) => { const a = P.ry + [0, 2.2, 4.1][i], to = i ? V3(P.x + Math.sin(a) * 1.15, 0, P.z + Math.cos(a) * 1.15) : this.at(0, 1.34, .46); if (i) to.y = heightAt(to.x, to.z); setTimeout(() => b.fly(to, i ? a + Math.PI : P.ry + Math.PI, null, 5), g.stepping ? 0 : 500 + i * 650); }); if (cake) this.show(); void g.saveTo('auto', true); }
  private take() { const l = this.l, g = l.g, k = takeGift(l.s); if (!k) return; g.adv.reach(1); const p = this.gift?.position.clone() ?? this.at(0, 1.4, 0); this.show(); l.c.sparks(p, [2, 1.7, .9], 18, .7); g.audio.play('ring', p); this.birds.forEach(b => { if (!b.busy) b.body.call = .4; }); g.audio.play('caw', p, .6); if (k === 'key') g.adv.say(t('crow.key'), t('crow.keySub'), 'gift'); else g.ui.toast(t('crow.' + k), t('crow.kept', { n: l.s.crows.buttons + l.s.crows.beads })); if (k !== 'key') l.f.pay(3); void g.saveTo('auto', true); }
  // ---------------------------------------------------------------- the chest they know about
  private hide() { const l = this.l, [x, z] = l.c.spots('crowkey' + (l.s.crows.gifts % 5), 1, 55, 95)[0] ?? [-120, 20], y = heightAt(x, z); this.chest = { m: l.put('crowbox', x, z, Math.atan2(P.x - x, P.z - z), { far: 120 }), p: V3(x, y, z), open: 0 }; }
  private unlock() { const l = this.l, g = l.g, c = this.chest!; c.open = .01; l.s.crows.key = 0; g.adv.reach(1.4); g.audio.play('gift', c.p); l.c.sparks(c.p.add(V3(0, .6, 0)), [2.4, 1.8, .7], 50, 1.8); l.f.pay(16); l.c.gift(l.s.crows.gifts % 8 === 0 ? 'part' : 'nectar'); g.adv.say(t('crow.chest'), t('crow.chestSub'), 'gift'); if (l.c.track === 'crow') l.c.track = null; this.home(); l.c.deed(1); }
  task(): Task | null { const c = this.chest; return c && !c.open ? { id: 'crow', title: t('crow.key'), text: t('crow.follow'), n: 0, of: 0, at: c.p.add(V3(0, 1.4, 0)) } : null; }
  hit(p: Vector3, r: number) { if (Math.hypot(p.x - P.x, p.z - P.z) < r + 6) this.flush(); }
  private flush() { if (this.calm > 0 || this.meal > 0 || this.bringing) return; this.calm = 16; this.l.g.audio.play('caw', this.birds[0].pos); this.birds.forEach((b, i) => b.soar(V3(P.x - 4, heightAt(P.x, P.z) + 13 + i * 1.6, P.z - 6), 8 + i * 2.5, i === 1 ? -.6 : .62)); }
  update(dt: number, eye: Vector3, sky: boolean, open: boolean) {
    const l = this.l, g = l.g, s = l.s, near = l.dist(P.x, P.z), pl = g.player; const lead = open && !!s.crows.key; for (const b of this.birds) b.on = !sky && open; this.bowl.isVisible = open; if (!open) return;
    if (l.f.ready('dawn', 1) && G.hour > 5.5 && dawn(s, l.day)) { if (near < 70 && !this.birds[0].busy) { const b = this.birds[0], k = s.crows.bowl!, a = R() * 6.28; b.place(V3(P.x + Math.sin(a) * 42, heightAt(P.x, P.z) + 16, P.z + Math.cos(a) * 42)); this.bringing = l.put(k === 'key' ? 'ev_key' : 'g_' + k, b.pos.x, b.pos.z, 0, { y: b.pos.y, live: true, s: .5, pack: k === 'key' ? l.c.pack : undefined }); b.fly(this.at(0, 1.36, .44), P.ry + Math.PI, () => { l.drop(this.bringing); this.bringing = null; this.show(); g.audio.play('bead', b.pos); b.body.call = .5; g.audio.play('caw', b.pos); this.calm = 5; }, 6); } else this.show(); if (l.s.crows.gifts < 3) g.ui.toast(t('crow.morning')); }
    if (!this.bringing) this.show(); if (this.bringing) { const b = this.birds[0], q = b.pos; this.bringing.position.set(q.x + Math.sin(b.yaw) * .28, q.y + .30, q.z + Math.cos(b.yaw) * .28); }
    if (this.gift && near < 40) g.world.fx.sprite(this.gift.position.x, this.gift.position.y + .1, this.gift.position.z, .5, [2, 1.6, .8], .7 + .2 * Math.sin(G.time * 3), Spr.Spark, 1, G.time);
    if (lead && !this.chest) { this.hide(); l.c.track ??= 'crow'; } if (!lead && this.chest) { if (!this.chest.open) this.unchest(); else if ((this.chest.open += dt) > 6) this.unchest(); }
    if (sky || near > 160 && !lead) { for (const b of this.birds) b.update(dt, eye); return; } const look = pl.pos.add(V3(0, 1.4, 0)), v = Math.hypot(pl.vel.x, pl.vel.z);
    if (this.meal > 0) { this.meal -= dt; this.birds.forEach((b, i) => { if (!b.busy) { b.body.peck = Math.sin(G.time * .9 + i * 2) > -.3 ? 1 : 0; if (i && b.body.peck < .5 && Math.random() < dt) b.walk(dt, P.x + Math.sin(i * 2.1 + G.time * .1) * 1.1, P.z + Math.cos(i * 2.1 + G.time * .1) * 1.1); } }); if (this.meal <= 0) { this.food.isVisible = false; this.birds.forEach(b => { b.body.peck = 0; }); this.home(); } }
    else if (this.calm > 0) { this.calm -= dt; if (this.calm <= 0) this.home(7, .3); }
    else if (near < 4.5 && v > (s.crows.trust > 4 ? 7 : 4.2) && !this.bringing) this.flush();
    // the first crow leads the way to the chest: a little ahead, then it waits
    if (this.chest && !this.chest.open && this.calm <= 0 && this.meal <= 0 && !this.bringing) { const b = this.birds[0], c = this.chest.p, d = Math.hypot(b.pos.x - pl.pos.x, b.pos.z - pl.pos.z), left = Math.hypot(c.x - pl.pos.x, c.z - pl.pos.z); if (!b.busy && (near > 14 || left < 50) && (d < 6 || d > 34) && Math.hypot(b.pos.x - c.x, b.pos.z - c.z) > 1.6) { const k = Math.min(1, 15 / Math.max(left, .1)), x = pl.pos.x + (c.x - pl.pos.x) * k + (k < 1 ? (R() - .5) * 3 : .9), z = pl.pos.z + (c.z - pl.pos.z) * k + (k < 1 ? (R() - .5) * 3 : 0); b.fly(V3(x, g.world.col.ground(x, z, 60, 0), z), Math.atan2(pl.pos.x - x, pl.pos.z - z), () => { b.body.call = .5; g.audio.play('caw', b.pos); }, 8.5); } }
    if ((this.caw -= dt) < 0) { this.caw = 9 + R() * 14; const b = this.birds[this.n++ % 3]; if (near < 40 && G.night < .6) { b.body.call = .55; g.audio.play('caw', b.pos, .6); } } for (const b of this.birds) { b.look = near < 9 ? look : null; b.update(dt, eye); }
  }
}
