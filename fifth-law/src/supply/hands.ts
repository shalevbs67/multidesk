import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Supply } from './index';
import { type Good, SOURCES } from '../data/orders';
import { ACT } from '../town/folk';
import type { Add } from '../town/settlement';
import { heightAt } from '../world/layout';
import { V3 } from '../core/math';
import { t } from '../localization/he';
type Kind = 'hammer' | 'saw' | 'quarry' | 'pick';
const BEAT: Record<Kind, number> = { hammer: .85, saw: 1.21, quarry: .82, pick: 1.1 }, BLOWS: Record<Kind, number> = { hammer: 6, saw: 5, quarry: 5, pick: 5 }, HOURS = .5, GOOD: Partial<Record<Kind, Good>> = { saw: 'wood', quarry: 'stone', pick: 'food' };
/** The founder rolls up their sleeves: hammering beside the builders, sawing in the forest, breaking stone and gathering in the field. */
export class Hands {
  private job: { kind: Kind; id: string; at: Vector3; t: number; hits: number } | null = null; private tools = new Map<Kind, Mesh>();
  constructor(private s: Supply) {}
  private get f() { return this.s.f; } private get g() { return this.s.f.g; } get busy() { return !!this.job; }
  private tool(k: Kind) { let m = this.tools.get(k); if (!m) { const f = this.f, p = f.g.world.mats.prop; m = k === 'hammer' ? f.pack.clone('hammer@tool', p) : k === 'saw' ? f.crews.pack.clone('t_saw@tool', p) : k === 'quarry' ? f.land.pack.clone('l_hoe', p) : f.crews.pack.clone('t_basket@tool', p); m.alwaysSelectAsActiveMesh = true; m.position.set(-.045, -.065, .01); m.rotation.set(Math.PI / 2, 0, 0); f.g.world.stage.cast(m); this.tools.set(k, m); } return m; }
  offers(p: Vector3, add: Add) {
    if (this.job) return; for (const q of this.f.haul.places()) { const d = Math.hypot(p.x - q.p.x, p.z - q.p.z); if (d < 9.5 && q.p.x < 1500) { add(2.2 + d * .1, t('supply.do.hammer'), () => this.start('hammer', q.id, q.p)); break; } }
    for (const k of ['saw', 'quarry', 'pick'] as Kind[]) { const [x, z] = SOURCES[GOOD[k]!].at!; if (Math.hypot(p.x - x, p.z - z) < 5) add(1.6, t('supply.do.' + k), () => { if (this.s.room(GOOD[k]!) < 1) { this.g.ui.toast(t('supply.state.full')); return; } this.start(k, k, V3(x + (k === 'quarry' ? 3.6 : -3.4), heightAt(x, z), z + 1)); }); }
  }
  private start(kind: Kind, id: string, at: Vector3) { const P = this.g.player; if (P.state !== 'foot') return; this.job = { kind, id, at: at.clone(), t: 0, hits: 0 }; P.lock = 1; P.face = Math.atan2(at.x - P.pos.x, at.z - P.pos.z); const m = this.tool(kind); m.parent = this.g.hero.model.joints.handR; m.setEnabled(true); }
  stop() { const J = this.job; if (!J) return; this.job = null; const g = this.g; g.player.lock = 0; g.player.face = null; this.tools.get(J.kind)?.setEnabled(false); if (g.hero.overlay) g.hero.overlay = { ...g.hero.overlay, w: 0, rate: 7 }; }
  update(dt: number) {
    const J = this.job, g = this.g, P = g.player; if (!J) return; if (P.state !== 'foot' || g.ui.modal) { this.stop(); return; } P.lock = 1; const was = J.t, b = BEAT[J.kind]; J.t += dt; g.hero.overlay = { pose: J.kind === 'hammer' ? ACT.hammer(J.t) : J.kind === 'saw' ? ACT.saw(J.t) : J.kind === 'quarry' ? ACT.dig(J.t / b) : ACT.stir(J.t), w: 1, rate: 15 };
    const hit = (k: number) => Math.floor(k / b + .36); if (hit(J.t) === hit(was)) return; J.hits++; const o = P.pos.add(V3(Math.sin(P.yaw) * .9, .9, Math.cos(P.yaw) * .9)); g.audio.play(J.kind === 'saw' ? 'ratchet' : J.kind === 'pick' ? 'ui' : 'hammer', o, J.kind === 'pick' ? .3 : .5); g.dust(o, J.kind === 'pick' ? 1 : 4, J.kind === 'quarry' ? .8 : .5); if (J.hits < BLOWS[J.kind]) return;
    const good = GOOD[J.kind]; this.stop(); if (good) { this.s.put(good, 1); g.ui.toast(t('supply.did.' + J.kind), this.s.amount(good, Math.floor(this.s.has(good)))); } else { this.f.haul.aid(J.id, HOURS); this.f.hearts(P.pos.add(V3(0, 1.5, 0)), 8, [2.4, 1.9, .7]); g.ui.toast(t('supply.did.hammer')); } if (this.f.ready('sleeves', 300)) this.f.settle.deed(1);
  }
}
