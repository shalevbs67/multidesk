import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Life } from './index';
import type { Add } from '../town/settlement';
import { LETTERS, LIFE } from '../data/life';
import { openLetter, post } from '../quests/life';
import { heightAt, POND } from '../world/layout';
import { G } from '../rendering/globals';
import { Spr } from '../rendering/fx';
import { damp, V3 } from '../core/math';
import { lines, t } from '../localization/he';
import type { Row } from '../ui/ui';
const P = LIFE.mail;
/** The letter box by the founder's path: letters, invitations and small gifts. They wait as long as it takes. */
export class Mail {
  private box!: Mesh; private flag!: Mesh; private up = 0; private busy = false; private paper: Mesh | null = null;
  constructor(private l: Life) {}
  load() { const y = heightAt(P.x, P.z); this.box = this.l.put('mailbox', P.x, P.z, P.ry, { far: 110 }); this.l.g.world.col.circle(P.x, P.z, .32, y - 1, y + 2); const s = Math.sin(P.ry), c = Math.cos(P.ry); this.flag = this.l.put('mailflag', P.x + .27 * c + .12 * s, P.z - .27 * s + .12 * c, P.ry, { y: y + 1.18, far: 60, live: true }); this.paper = this.l.put('letter', P.x + .02 * c + .36 * s, P.z - .02 * s + .36 * c, P.ry, { y: y + 1.40, far: 50, live: true }); this.paper.rotation.x = -.5; }
  sync() { this.up = this.l.s.mail.box.length ? 1 : 0; }
  /** Places an invitation can point at. */
  private place(k: string) { const L = LIFE, m: Record<string, { x: number; z: number }> = { crows: L.crows, port: L.jetty, pond: POND, atelier: L.atelier, trek: L.trek }; return m[k]; }
  offers(p: Vector3, add: Add) { const d = Math.hypot(p.x - P.x, p.z - P.z); if (d < 1.9 && !this.busy) add(.5 + d * .2, t(this.l.s.mail.box.length ? 'mail.open' : 'mail.look'), () => void this.read()); }
  async read() {
    const l = this.l, g = l.g, s = l.s; if (this.busy) return; this.busy = true; g.adv.reach(1); try {
      for (; ;) {
        const row = (id: string, old: boolean): Row => { const q = LETTERS.find(x => x.id === id)!; return { id, icon: q.kind === 'invite' ? 'flag' : 'quest', name: t(`letter.${id}.from`), desc: t(old ? 'mail.again' : q.kind === 'invite' ? 'mail.invite' : 'mail.letter'), tag: !old && q.gift ? t('mail.gift') : '', on: !old }; }, L = [...s.mail.box.map(x => row(x, false)), ...s.mail.read.slice(-6).reverse().map(x => row(x, true))]; if (!L.length) { g.ui.toast(t('mail.empty')); return; }
        const id = await g.ui.choose(t('mail.name'), t(s.mail.box.length ? 'mail.sub' : 'mail.none'), L, t('mail.shut')); if (!id) return; const fresh = openLetter(s, id), q = LETTERS.find(x => x.id === id)!; g.audio.play('ui'); await g.ui.say(t(`letter.${id}.from`), lines(`letter.${id}.text`)); if (fresh?.gift) l.c.gift(fresh.gift); if (q.at) { const w = this.place(q.at); g.adv.loot.hint = { p: V3(w.x, heightAt(w.x, w.z) + 1.5, w.z), t: 20 }; if (fresh) g.ui.toast(t('mail.marked')); } if (fresh) void g.saveTo('auto', true);
      }
    } finally { this.busy = false; }
  }
  update(dt: number, _eye: Vector3, sky: boolean, open: boolean) { const l = this.l, s = l.s; this.box.isVisible = this.flag.isVisible = open; this.paper!.isVisible = open && s.mail.box.length > 0; if (!open) return; if (l.f.ready('post', 3) && G.hour > 7 && post(s, l.day) && s.mail.read.length + s.mail.box.length < 4) l.g.ui.toast(t('mail.new')); const n = s.mail.box.length; this.up += ((n ? 1 : 0) - this.up) * damp(4, dt); this.flag.rotation.x = (1 - this.up) * 1.5; if (n && !sky && l.dist(P.x, P.z) < 30) l.g.world.fx.sprite(P.x, this.box.position.y + 2 + .05 * Math.sin(G.time * 2), P.z, .34, [2.2, 1.6, .7], .85, Spr.Spark, 1); }
}
