import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { makeMaterial } from '../rendering/uber';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Estate } from './index';
import type { Spot } from '../data/crews';
import type { Pack } from '../world/instances';
import type { Add } from '../town/settlement';
import { heightAt } from '../world/layout';
import { Spr } from '../rendering/fx';
import { G } from '../rendering/globals';
import { V3 } from '../core/math';
import { t } from '../localization/he';
interface Show { pack: Pack; mesh: string; at: Spot; r: number; name: string; yes: () => void; other?: () => void }
/** A building as it would stand, full size and see-through, to walk around and into before anything is decided. */
export class Model {
  private q: Show | null = null; private m: Mesh | null = null; private t = 0; private asking = false; private mat: StandardMaterial | null = null; private hull: StandardMaterial | null = null; private shell: Mesh | null = null;
  constructor(private e: Estate) {}
  get on() { return !!this.q; }
  show(q: Show) { this.drop(); const st = this.e.g.stage, mat = (this.mat ??= makeMaterial(st.scene, 'plan', 'prop', st.tex, { ghost: true })), m = q.pack.clone(q.mesh, mat), [x, z, r] = q.at; m.position.set(x, heightAt(x, z) - .04, z); m.rotation.y = r; mat.alpha = .02; m.receiveShadows = false; m.alwaysSelectAsActiveMesh = true; m.alphaIndex = 2; { /* first only its depth, so that the walls behind the front ones do not shine through */ if (!this.hull) { this.hull = makeMaterial(st.scene, 'hull', 'prop', st.tex, { ghost: true }); this.hull.disableColorWrite = true; this.hull.forceDepthWrite = true; this.hull.zOffset = 0; } const h = (this.shell = q.pack.clone(q.mesh, this.hull)); h.parent = m; h.alphaIndex = 1; h.receiveShadows = false; h.alwaysSelectAsActiveMesh = true; } this.q = q; this.m = m; this.t = 0; this.e.g.audio.play('air_gather'); this.e.g.ui.toast(q.name, t('land.model.on')); }
  drop() { this.e.f.life.drop(this.shell); this.shell = null; this.e.f.life.drop(this.m); this.m = null; this.q = null; }
  offers(p: Vector3, add: Add) { const q = this.q; if (!q || this.asking) return; if (Math.hypot(p.x - q.at[0], p.z - q.at[1]) < q.r + 9) add(.05, t('land.model.decide', { name: q.name }), () => void this.ask()); }
  private async ask() { const q = this.q; if (!q) return; this.asking = true; try { const g = this.e.g, id = await g.ui.choose(q.name, t('land.model.sub'), [{ id: 'yes', icon: 'check', name: t('land.model.yes'), on: true }, { id: 'turn', icon: 'rotate', name: t('land.model.turn'), desc: t('land.model.turnDo') }, ...(q.other ? [{ id: 'other', icon: 'plan', name: t('land.model.other') }] : []), { id: 'no', icon: 'close', name: t('land.model.no') }], t('land.model.look')); if (!id || this.q !== q) return; if (id === 'turn') { this.t = -.01; return; } this.drop(); if (id === 'yes') q.yes(); else if (id === 'other') q.other!(); else g.ui.toast(t('crew.stop')); } finally { this.asking = false; } }
  update(dt: number) {
    const q = this.q, m = this.m; if (!q || !m) return; const p = this.e.g.player.pos, [x, z, r] = q.at; if (Math.hypot(p.x - x, p.z - z) > 90 || this.e.f.away()) { this.drop(); return; } const spin = this.t < 0; this.t += dt * (spin ? -1 : 1); if (this.t < -7) this.t = 1; /* a slow turn all the way round */ const k = Math.min(1, Math.max(0, spin ? 1 : this.t / 1.2)), u = spin ? Math.min(1, -this.t / 7) : 0; m.rotation.y = r + (u * u * (3 - 2 * u)) * Math.PI * 2; this.mat!.alpha = k * (.62 + .07 * Math.sin(G.time * 2.2));
    const fx = this.e.g.world.fx; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + G.time * .3, px = x + Math.sin(a) * q.r, pz = z + Math.cos(a) * q.r; fx.sprite(px, heightAt(px, pz) + .3, pz, .4, [.6, 1.7, 2.4], .8, Spr.Spark, 1); } if (Math.random() < dt * 6) fx.emit({ p: V3(x + (Math.random() - .5) * 2 * q.r, m.position.y + .3, z + (Math.random() - .5) * 6), v: V3(0, 1.4, 0), life: 2, s0: .08, s1: .01, c: [.6, 1.6, 2.3], add: 1, spr: Spr.Spark });
  }
}
