import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Life } from './index';
import type { Add } from '../town/settlement';
import { LIFE } from '../data/life';
import { type Look, lookOf, ownsLook } from '../quests/life';
import { heightAt } from '../world/layout';
import { G } from '../rendering/globals';
import { Spr } from '../rendering/fx';
import { V3 } from '../core/math';
import { t } from '../localization/he';
const A = LIFE.atelier, S = Math.sin(A.ry), C = Math.cos(A.ry), at = (x: number, z: number) => V3(A.x + x * C + z * S, 0, A.z - x * S + z * C);
/** Where a dragon stands while it is being dressed: the open yard before the hall. */
export const BAY = { x: at(0, 13).x, z: at(0, 13).z, r: 9 };
type Who = 'aetherion' | 'aquaris';
/** The dragon workshop: saddle cloth, wing colours and stencils painted by the player's own hand. */
export class Atelier {
  open = false;
  constructor(private l: Life) {}
  load() { const y = heightAt(A.x, A.z), c = this.l.g.world.col; this.l.put('atelier', A.x, A.z, A.ry, { far: 260 }); for (const z of [-3.3, 0, 3.3]) for (const s of [-1, 1]) { const q = at(s * 3.7, z); c.circle(q.x, q.z, .34, y - 1, y + 3.4); } { const q = at(-2.6, -.4); c.box(q.x, q.z, .4, 2.5, A.ry, y - 1, y + .8); } { const q = at(2.45, -.6); c.box(q.x, q.z, .5, 1.9, A.ry, y - 1, y + 1.4); } c.platform({ x: A.x, z: A.z, r: 5.3, h: (x, z) => (Math.hypot(x - A.x, z - A.z) < 5.25 ? y + .10 : null) }); }
  sync() { this.open = false; }
  offers(p: Vector3, add: Add) { if (this.open || !this.l.g.bonded || Math.hypot(p.x - A.x, p.z - A.z) > 6.5) return; add(1.3, t('atelier.enter'), () => void this.work()); }
  async work() {
    const l = this.l, g = l.g, s = l.s; if (this.open) return; this.open = true; try {
      let who: Who = 'aetherion'; if (g.adv.j.s.aqua.trust >= 3 && g.adv.wyrm('aquaris')) { const id = await g.ui.choose(t('atelier.name'), t('atelier.who'), [{ id: 'aetherion', icon: 'dragon', name: t('creature.name') }, { id: 'aquaris', icon: 'dragon', name: t('aqua.name') }]); if (!id) return; who = id as Who; }
      const D = g.adv.wyrm(who)!, was: Look = { ...lookOf(s, who) }, yaw = A.ry, put = () => { D.leaving = false; D.place(BAY.x, BAY.z, heightAt(BAY.x, BAY.z) + 2, yaw); D.attend = false; D.drive.show = 1; };
      // wings are seen from above and behind, the flank from the side; the panel covers the right, so the dragon stands to the left of it
      const view = (k: Look) => { const o = V3(BAY.x, D.pos.y + 2.2, BAY.z), side = k.on === 'sides' && !!k.stencil, w = Math.sin(yaw), q = Math.cos(yaw), wide = innerWidth > innerHeight, r = side ? 10 : wide ? 17 : 24, e = side ? V3(o.x + q * r, o.y + 1.6, o.z - w * r) : V3(o.x - w * r * .72, o.y + r * .72, o.z - q * r * .72), look = o.clone(), dx = look.x - e.x, dz = look.z - e.z, m = Math.hypot(dx, dz) || 1, off = wide ? (side ? 2.6 : 4.6) : 0; look.x -= dz / m * off; look.z += dx / m * off; if (!wide) look.y -= side ? 2.4 : 5; g.cam.shot = { eye: e, look }; };
      let look = was; const try_ = (k: Look) => { s.looks[who] = k; g.adv.dress(); view(k); }; await g.ui.fade(async () => { put(); view(was); }); const keep = await g.ui.studio({ title: t('atelier.name'), look: was, owns: (kind, id) => ownsLook(s, kind, id), change: k => { look = k; try_(k); } }); g.cam.shot = null; D.drive.show = 0; D.mode = 'follow'; if (!keep) { s.looks[who] = was; g.adv.dress(); return; }
      s.looks[who] = look; g.adv.dress(); if (JSON.stringify(look) !== JSON.stringify(was)) { D.roar(); g.audio.play('roar', D.pos, .4); for (let i = 0; i < 5; i++) l.c.sparks(D.pos.add(V3(Math.sin(i * 1.26) * 3, 2, Math.cos(i * 1.26) * 3)), [2.2, 1.7, .8], 14, 2); g.adv.say(t('atelier.done'), t('atelier.doneSub'), 'gift'); } void g.saveTo('auto', true);
    } finally { this.open = false; }
  }
  update(_dt: number, eye: Vector3, sky: boolean, open: boolean) { if (sky || !open || Math.hypot(eye.x - A.x, eye.z - A.z) > 90) return; const w = this.l.g.world, y = heightAt(A.x, A.z), k = .25 + .75 * G.night; for (const s of [-1, 1]) { const q = at(s * 2.2, 3.4); w.fx.sprite(q.x, y + 3.3, q.z, 1.6, [2, 1.3, .55], .3 * k, Spr.Puff, 1); } if (G.night > .2) w.ambient.lights.push({ p: V3(A.x, y + 3.2, A.z), r: 11, c: [1.6 * G.night, 1.05 * G.night, .5 * G.night] }); }
}
