import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Model } from '../core/assets';
import type { World } from '../world/world';
import type { Pack } from '../world/instances';
import { item, type Item, type SlotId } from '../data/content';
import { V3 } from '../core/math';
import type { Humanoid } from './humanoid';
import { pose } from './humanoid';
import type { Cloak } from './cloak';
type On = Partial<Record<SlotId, string>>;
/** Repaints cloth or scales from the untouched original colours, so any number of changes never drifts. */
class Paint {
  private src = new Map<Mesh, { c: Float32Array; k: Float32Array; n: number }>(); private now = '';
  constructor(m: Model, private lo: number, private hi: number) { for (const x of [...m.meshes, ...m.lows]) { const c = x.getVerticesData('color'), k = x.getVerticesData('uv2'); if (c && k) this.src.set(x, { c: new Float32Array(c), k: new Float32Array(k), n: c.length / x.getTotalVertices() }); } }
  apply(dye?: [number, number, number]) { const key = dye ? dye.join() : ''; if (key === this.now) return; this.now = key; for (const [m, { c, k, n }] of this.src) { const o = new Float32Array(c); if (dye) for (let i = 0; i < k.length / 2; i++) { const v = k[i * 2 + 1]; if (v > this.lo && v < this.hi) for (let a = 0; a < 3; a++) o[i * n + a] = Math.min(1, c[i * n + a] * dye[a]); } m.setVerticesData('color', o, false, n); } }
}
/** Rigid pieces hang on joints; cloth and scales are repainted. One set for the founder, one shared by both dragons. */
export class Wardrobe {
  private robe: Paint; private scales = new Map<Model, Paint>(); private worn = new Map<string, Mesh[]>(); weapon: Item | null = null; /** builds the blade assembled in the glassworks */ custom: (() => Mesh) | null = null; private wm: Mesh | null = null; private inHand = false; /** seconds the weapon stays drawn */ drawn = 0; private swing = 0; private combo = 0; busy = 0;
  constructor(private w: World, private pack: Pack, private hero: Humanoid, private cloak: Cloak) { this.robe = new Paint(hero.model, .7, .94); }
  private mount(m: Model, id: string, tag: string) { const key = tag + id; if (this.worn.has(key)) { for (const x of this.worn.get(key)!) x.setEnabled(true); return; } const L: Mesh[] = []; for (const name of this.pack.proto.keys()) { const [n, joint] = name.split('@'); if (n !== id || !m.joints[joint]) continue; const x = this.pack.clone(name, n === 'head_plume' ? this.w.mats.wave : this.w.mats.prop); x.parent = m.joints[joint]; x.alwaysSelectAsActiveMesh = true; this.w.stage.cast(x); L.push(x); } this.worn.set(key, L); }
  private off(tag: string, keep: string[]) { for (const [k, L] of this.worn) if (k.startsWith(tag) && !keep.includes(k.slice(tag.length))) for (const x of L) x.setEnabled(false); }
  dress(on: On, again = false) {
    this.robe.apply(item(on.robe ?? '')?.dye); const c = item(on.cape ?? '')?.cape; if (c) this.cloak.colours(c); const L = [on.head, on.shoulders].filter(Boolean) as string[]; this.off('h:', L); for (const id of L) this.mount(this.hero.model, id, 'h:');
    const w = item(on.hand ?? '') ?? null; if (w !== this.weapon || (again && w)) { this.weapon = w; if (this.wm) { this.w.stage.uncast(this.wm); this.wm.dispose(); this.wm = null; } if (w) { this.wm = w.id === 'sword_glass' && this.custom ? this.custom() : this.pack.clone((w.id === 'sword_glass' ? 'sword_dawn' : w.mesh) + '@hand', this.w.mats.prop); this.wm.alwaysSelectAsActiveMesh = true; this.w.stage.cast(this.wm); this.inHand = true; this.place(false); } }
  }
  /** Sheathed on the back or hip, or gripped in the right hand. */
  private place(hand: boolean) { const m = this.wm, w = this.weapon; if (!m || !w || hand === this.inHand) return; this.inHand = hand; const J = this.hero.model.joints; m.rotationQuaternion = null; if (hand) { m.parent = J.handR; m.position.set(-.045, -.065, .01); m.rotation.set(Math.PI / 2, 0, 0); } else if (w.kind === 'staff') { m.parent = J.chest; m.position.set(.03, -.12, -.235); m.rotation.set(.06, 0, .52); } else { m.parent = J.hips; m.position.set(.205, .05, .06); m.rotation.set(Math.PI + .62, 0, .10); } }
  dressDragon(m: Model, on: On, who: string) { let p = this.scales.get(m); if (!p) this.scales.set(m, p = new Paint(m, .94, 2)); p.apply(item(on.scales ?? '')?.dye); const L = [on.armor, on.crown, on.charm].filter(Boolean) as string[]; this.off(who, L); for (const id of L) this.mount(m, id, who); }
  /** Starts a blow. Returns the moment, in seconds, when it lands; 0 when it cannot start. */
  strike() { if (!this.weapon || this.busy > 0) return 0; const S = this.weapon.kind === 'sword'; this.drawn = 5; this.place(true); this.combo = this.swing > -.5 ? (this.combo + 1) % 2 : 0; this.swing = S ? .46 : .6; this.busy = S ? .38 : .5; const h = this.hero, b = this.combo; h.overlay = { pose: S ? (b ? pose({ hy: -.05, sy: -.75, hry: -.3, sx: .06, aRsw: 1.0, aRab: -.35, aRel: .9, aLsw: -.3, aLab: .5, aLel: .9, fLz: .22, fRz: -.16, cR: 1.7, brow: -1 }) : pose({ hy: -.03, sy: .75, hry: .3, sx: -.06, aRsw: 1.7, aRab: 1.15, aRel: 1.1, aLsw: .7, aLab: .35, aLel: .8, fLz: .16, fRz: -.18, cR: 1.7, brow: -1 })) : pose({ hy: -.04, sy: .45, hry: .2, sx: -.08, aRsw: .3, aRab: .7, aRel: 1.5, aLsw: .7, aLab: .3, aLel: .6, fLz: .15, fRz: -.18, cR: 1.7, brow: -1 }), w: 1, rate: 24 }; return S ? .17 : .24; }
  follow() { const S = this.weapon?.kind === 'sword', b = this.combo; this.hero.overlay = { pose: S ? (b ? pose({ hy: -.1, sy: .7, hry: .3, sx: .14, aRsw: 1.35, aRab: 1.25, aRel: .15, aLsw: -.4, aLab: .5, aLel: 1, fLz: .32, fRz: -.25, cR: 1.7, brow: -1 }) : pose({ hy: -.12, sy: -.8, hry: -.35, sx: .22, aRsw: .75, aRab: -.3, aRel: .2, aLsw: -.5, aLab: .6, aLel: 1.1, fLz: .34, fRz: -.27, cR: 1.7, brow: -1 })) : pose({ hy: -.09, sy: -.4, hry: -.25, sx: .12, hz: .07, aRsw: 1.5, aRab: .15, aRel: .15, aLsw: -.4, aLab: .5, aLel: 1.1, fLz: .3, fRz: -.25, cR: 1.7, brow: -1 }), w: 1, rate: 30 }; }
  /** World position of the weapon's tip. */
  tip() { const m = this.wm; if (!m) return this.hero.model.root.position.add(V3(0, 1.4, 0)); m.computeWorldMatrix(true); return V3(0, this.weapon?.kind === 'sword' ? .85 : .95, 0).applyRotationQuaternionInPlace(m.absoluteRotationQuaternion).addInPlace(m.getAbsolutePosition()); }
  update(dt: number, casting: boolean, foot: boolean) { this.busy = Math.max(0, this.busy - dt); const was = this.swing; this.swing -= dt; if (was > 0 && this.swing <= 0 && !casting && this.hero.overlay) this.hero.overlay = { ...this.hero.overlay, w: 0, rate: 8 }; this.drawn = Math.max(0, this.drawn - dt); if (this.drawn > 0 && !this.inHand && foot) this.place(true); if ((this.drawn <= 0 || !foot) && this.inHand) this.place(false); }
}
