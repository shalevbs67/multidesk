import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Matrix, Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Estate } from './index';
import { SHAPES } from '../data/land';
import type { Area } from '../quests/land';
import { Line } from '../craft/rope';
import type { Add } from '../town/settlement';
import { heightAt, inLand, outLand } from '../world/layout';
import { Spr } from '../rendering/fx';
import { damp, V3, wrapPi } from '../core/math';
import { t } from '../localization/he';
const CELL = 3.3, TOW = 7.2;
/** A dragon pulls a broad sled over marked land: it ploughs, clears and levels. Every new strip saves the builders time. */
export class Sled {
  private m: Mesh | null = null; private a: Area | null = null; private line: Line | null = null; tied = false; private pos = V3(); private yaw = 0; private done = new Set<number>(); private earth: Mesh | null = null; private M: number[] = []; private all = 1; private rot = new Quaternion();
  constructor(private e: Estate) {}
  private get g() { return this.e.g; }
  reset() { this.untie(); this.e.f.life.drop(this.m); this.e.f.life.drop(this.earth); this.m = this.earth = null; this.a = null; this.done.clear(); this.M = []; }
  private untie() { this.tied = false; this.line?.drop(); this.line = null; this.g.player.burden = 1; }
  /** The land it waits beside: the first that still has to be prepared. */
  private get next() { const s = this.e.s.todo.find(q => q.i < 0); return s ? this.e.s.areas.find(a => a.id === s.a) ?? null : null; }
  private lay(a: Area) { this.reset(); this.a = a; const S = SHAPES[a.kind], [x, z] = outLand(a, -S.hu + 4, S.hv - 3), P = this.e.pack, w = this.g.world, m = (this.m = P.clone('l_sled', w.mats.prop)); this.pos.set(x, heightAt(x, z), z); this.yaw = a.ry + 1.57; m.rotationQuaternion = new Quaternion(); w.stage.cast(m); w.stage.range(m, 0, 170); this.all = Math.ceil(2 * S.hu / CELL) * Math.ceil(2 * S.hv / CELL); this.set(); }
  private set() { const s = Math.sin(this.yaw), c = Math.cos(this.yaw), p = this.pos, H = (u: number, v: number) => heightAt(p.x + u * c + v * s, p.z - u * s + v * c); p.y = (H(1.2, 0) + H(-1.2, 0) + H(0, 1.6) + H(0, -1.6)) / 4; Quaternion.RotationYawPitchRollToRef(this.yaw, -Math.atan2(H(0, 1.6) - H(0, -1.6), 3.2), Math.atan2(H(1.2, 0) - H(-1.2, 0), 2.4), this.rot); this.m!.position.copyFrom(p); this.m!.rotationQuaternion!.copyFrom(this.rot); }
  offers(p: Vector3, add: Add) { if (this.m && !this.tied && this.g.player.state === 'foot' && Math.hypot(p.x - this.pos.x, p.z - this.pos.z) < 4) add(1.1, t('land.sled.about'), () => this.g.ui.toast(t('land.sled.name'), t('land.sled.how'))); }
  /** While riding: take hold, or let go. */
  get prompt(): { text: string; run: () => void } | null { if (!this.m || !this.e.open) return null; if (this.tied) return { text: t('land.sled.free'), run: () => { this.untie(); this.g.audio.play('thud', this.pos, .5); } }; const D = this.g.dragon; return Math.hypot(D.pos.x - this.pos.x, D.pos.z - this.pos.z) < 7 && D.pos.y - this.pos.y < 6 ? { text: t('land.sled.tie'), run: () => { this.tied = true; this.line = new Line(this.e.f.parts, this.g.world.mats.prop); this.g.player.burden = .85; this.g.audio.play('ratchet', this.pos); this.g.ui.toast(t('land.sled.name'), t('land.sled.on')); } } : null; }
  private furrow() { const w = this.g.world, q = this.earth; if (!q) { const m = (this.earth = this.e.pack.clone('l_furrow', w.mats.prop)); m.alwaysSelectAsActiveMesh = true; } const b = new Float32Array(this.M); this.earth!.thinInstanceSetBuffer('matrix', b, 16, true); this.earth!.thinInstanceSetBuffer('color', new Float32Array(b.length / 4).fill(1), 4, true); this.earth!.hasVertexAlpha = false; }
  /** The strip under the sled. Returns true when it had not been worked before. */
  private plough() {
    const a = this.a!, S = SHAPES[a.kind], [u, v] = inLand(a, this.pos.x, this.pos.z); if (Math.abs(u) > S.hu || Math.abs(v) > S.hv) return; let fresh = 0; for (const o of [-1.1, 1.1]) { const [p, q] = inLand(a, this.pos.x + Math.cos(this.yaw) * o, this.pos.z - Math.sin(this.yaw) * o); if (Math.abs(p) > S.hu || Math.abs(q) > S.hv) continue; const k = Math.floor((p + S.hu) / CELL) * 100 + Math.floor((q + S.hv) / CELL); if (!this.done.has(k)) { this.done.add(k); fresh++; } }
    if (!fresh) return; const s = this.e.s.todo.find(x => x.a === a.id && x.i < 0); if (!s) return; s.begun = true; s.left = Math.max(.02, s.left - S.hours * fresh / this.all * 1.15); const M = Matrix.Compose(Vector3.One(), this.rot, this.pos.add(V3(0, .02, 0))); this.M.push(...M.asArray()); this.furrow(); for (let i = 0; i < 7; i++) this.g.world.fx.emit({ p: this.pos.add(V3((Math.random() - .5) * 2.6, .3, (Math.random() - .5) * 2)), v: V3((Math.random() - .5) * 3, 1.6 + Math.random() * 1.6, (Math.random() - .5) * 3), life: .9, s0: .11, s1: .05, c: [.34, .2, .1], spr: Spr.Puff, g: 8 });
    if (this.done.size >= this.all * .84) { s.left = .02; this.untie(); this.e.f.pay(10); this.g.adv.say(t('land.sled.name'), t('land.sled.done'), 'gift'); } else if (this.done.size % 12 === 0) this.g.ui.toast(t('land.sled.name'), t('land.sled.part', { n: Math.round(this.done.size / this.all / .84 * 100) }), true);
  }
  update(dt: number) {
    const n = this.next; if (this.a && (!n || n.id !== this.a.id || n.state === 'ready')) { this.reset(); return; } if (!n) return; if (!this.m) { if (Math.hypot(this.g.player.pos.x - n.x, this.g.player.pos.z - n.z) < 190) this.lay(n); return; } if (!this.tied) return;
    const g = this.g, D = g.dragon; if (g.player.state !== 'riding') { this.untie(); return; } const hi = D.pos.y - heightAt(D.pos.x, D.pos.z); if (hi > 9) { this.untie(); g.ui.toast(t('land.sled.high')); return; } const dx = D.pos.x - this.pos.x, dz = D.pos.z - this.pos.z, d = Math.hypot(dx, dz); if (d > TOW) { const k = (d - TOW) / d * Math.min(1, dt * 9), was = this.pos.clone(); this.pos.x += dx * k; this.pos.z += dz * k; if (heightAt(this.pos.x, this.pos.z) < 2) { this.pos.copyFrom(was); this.untie(); return; } this.yaw += wrapPi(Math.atan2(dx, dz) - this.yaw) * damp(4, dt); this.set(); const v = Vector3.Distance(was, this.pos) / Math.max(dt, 1e-3); if (v > .6) { this.plough(); if (Math.random() < dt * 8) g.dust(this.pos, 2, 1.1); } }
    if (!this.line) return; /* the last strip may just have let it go */
    const hook = Vector3.TransformCoordinates(V3(0, 1.25, 3.5), Matrix.Compose(Vector3.One(), this.rot, this.pos)); this.line!.set([hook.x, hook.y, hook.z], [D.pos.x - Math.sin(D.yaw) * 1.2, D.pos.y + 1.3, D.pos.z - Math.cos(D.yaw) * 1.2], TOW - 2);
  }
  /** Where it waits, for the hints of the interface. */
  get at() { return this.m ? this.pos : null; }
}
