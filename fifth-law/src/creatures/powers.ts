import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { World } from '../world/world';
import type { Player } from '../characters/player';
import { energy, Spr } from '../rendering/fx';
import { POWERS, type Power, type Wyrm } from '../data/content';
import type { Family } from '../data/spells';
import { G } from '../rendering/globals';
import { clamp, smooth, V3 } from '../core/math';
import { Shots, TONE } from '../magic/shots';
import type { Trick } from '../characters/flight';
import type { Dragon } from './dragon';
/** What a ridden dragon can do: breath, a rolling dash, a wing guard and one great power. */
export class Powers {
  cd: Record<string, number> = {}; private spit = 0; private fire = 0; private storm = 0; private stormN = 0; guard = 0; private bubble: Mesh; private bm; private wave = 0; private waveP = V3(); active: string | null = null; ward = 100; private wardT = 0; private aim: () => Vector3 = () => V3(0, 0, 1); target: () => Vector3 | null = () => null;
  onSound: (n: string, p: Vector3) => void = () => {}; onShake: (k: number) => void = () => {}; onTrick: (k: Trick) => void = () => {}; onWave: (p: Vector3, r: number) => void = () => {};
  constructor(private w: World, private shots: Shots) { this.bm = energy(w.stage, 'shield'); const b = this.bubble = CreateSphere('ward', { diameter: 2, segments: 20 }, w.stage.scene); b.material = this.bm; b.isPickable = false; b.alphaIndex = 45; b.setVerticesData('color', new Float32Array(b.getTotalVertices() * 4).fill(1)); b.setEnabled(false); }
  list(who: Wyrm) { return POWERS[who]; }
  get family(): Family { return this.who === 'aquaris' ? 'water' : this.who === 'verdian' ? 'nature' : 'light'; } who: Wyrm = 'aetherion';
  cast(key: number, d: Dragon, pl: Player, en: { energy: number }, aim: () => Vector3): 'ok' | 'wait' | 'energy' | 'ground' {
    const p: Power | undefined = POWERS[this.who].find(q => q.key === key); if (!p || (this.cd[p.id] ?? 0) > 0) return 'wait'; if (key === 2 && !d.drive.air) return 'ground'; if (en.energy < p.cost) return 'energy'; en.energy -= p.cost; this.cd[p.id] = p.cooldown; this.active = p.id; this.aim = aim;
    if (key === 1) { this.spit = .85; this.fire = 0; this.onSound(this.who === 'aquaris' ? 'water_cast' : this.who === 'verdian' ? 'grow' : 'breath', d.pos); } else if (key === 2) { this.onTrick(pl.dive(d, -d.drive.bank || (Math.random() < .5 ? 1 : -1))); this.onSound('air_cast', d.pos); this.onShake(.25); } else if (key === 3) { this.guard = 2.8; d.roarT = .9; this.onSound('roar', d.pos); } else { d.roar(); this.onSound('roar', d.pos); this.onShake(.6); if (this.who === 'aquaris') { this.wave = .01; this.waveP.copyFrom(d.pos); this.onSound('water_burst', d.pos); } else if (this.who === 'verdian') { this.wave = .01; this.waveP.copyFrom(d.pos); this.storm = 1.7; this.stormN = 0; this.onSound('earth_rise', d.pos); } else { this.storm = 1.7; this.stormN = 0; this.onSound('thunder', d.pos); } } return 'ok';
  }
  /** An orb reached the rider. Returns false when it was avoided or absorbed. */
  hurt(n: number, pl: Player) { if (pl.dash > 0) return false; this.wardT = 4; if (this.guard > 0) { this.bump = 1; return false; } this.ward = Math.max(0, this.ward - n); this.bump = 1; return true; }
  private bump = 0;
  update(dt: number, d: Dragon, riding: boolean) {
    for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt); this.wardT = Math.max(0, this.wardT - dt); if (!this.wardT) this.ward = Math.min(100, this.ward + dt * 9); this.bump = Math.max(0, this.bump - dt * 2.4); const fx = this.w.fx, [a, b] = TONE[this.family], h = d.body.head(V3()); if (!riding) { this.spit = this.storm = this.guard = 0; }
    this.spit = Math.max(0, this.spit - dt); d.drive.spit = this.spit > 0 ? 1 : 0; if (this.spit > 0 && this.spit < .72) { this.fire -= dt; if (this.fire <= 0) { this.fire = .075; const v = this.aim(), s = V3(Math.random() - .5, Math.random() - .5, Math.random() - .5).scale(.05); this.shots.add({ p: h.add(v.scale(1.2)), v: v.add(s).normalize().scale(74).add(d.vel), f: this.family, mine: true, r: 5, power: 5.2, life: 1.5, size: .8, home: this.target, turn: 2.4 }); } fx.sprite(h.x, h.y, h.z, 2.2, a, .7, Spr.Puff, 1); for (let i = 0; i < 2; i++) fx.emit({ p: h.clone(), v: this.aim().scale(26 + Math.random() * 20).add(d.vel), life: .3, s0: .35, s1: .9, c: a, c1: b, a: .6, add: 1, spr: Spr.Puff }); this.w.ambient.lights.push({ p: h.clone(), r: 14, c: a.map(v => v * .7) }); }
    if (this.storm > 0) { this.storm -= dt; const want = Math.floor((1.7 - this.storm) / .13); while (this.stormN < want && this.stormN < 12) { this.stormN++; const t = this.target(), c = t ?? d.pos.add(this.aim().scale(55)), sun = this.who !== 'verdian', q = V3(c.x + (Math.random() - .5) * 26, c.y + (sun ? 34 : -26), c.z + (Math.random() - .5) * 26); this.shots.add({ p: q, v: c.subtract(q).normalize().scale(58), f: sun ? 'electricity' : 'nature', mine: true, r: 6, power: 7, life: 2.4, size: 1.25, home: this.target, turn: 3 }); fx.emit({ p: q, life: .5, s0: .5, s1: 4, c: TONE[sun ? 'electricity' : 'nature'][0], add: 1, spr: Spr.Ring }); } }
    if (this.wave > 0) { this.wave += dt; const R = this.wave * 46, k = smooth(1.5, .6, this.wave); if (this.wave > 1.5) this.wave = 0; else { for (let i = 0; i < 44; i++) { const q = i / 44 * 6.283 + this.wave * 2, y = Math.sin(q * 5 + this.wave * 9) * 1.6; fx.sprite(this.waveP.x + Math.cos(q) * R, this.waveP.y + 2 + y, this.waveP.z + Math.sin(q) * R, 3 + this.wave * 3, i % 3 ? b : a, .55 * k, Spr.Puff, .8); } if (Math.random() < .8) for (let i = 0; i < 4; i++) { const q = Math.random() * 6.28; fx.emit({ p: V3(this.waveP.x + Math.cos(q) * R, this.waveP.y + 2, this.waveP.z + Math.sin(q) * R), v: V3(Math.cos(q) * 20, 4, Math.sin(q) * 20), life: .9, s0: .2, s1: .05, c: [.8, 1.3, 1.5], spr: this.who === 'verdian' ? Spr.Petal : Spr.Drop, g: this.who === 'verdian' ? 2 : 9, stretch: .06 }); } this.onWave(this.waveP, R); } }
    this.guard = Math.max(0, this.guard - dt); const k = Math.max(smooth(0, .3, this.guard), this.bump * .7); this.bubble.setEnabled(k > .01 && riding); if (k > .01) { const S = d.body.scale / 1.4; this.bubble.position.copyFrom(d.pos).addInPlace(V3(0, 2.6 * S, 0)); this.bubble.scaling.setAll((6.6 + .3 * Math.sin(G.time * 5) + this.bump * .5) * S); this.bm.setFloat('k', clamp(k * 1.5, 0, 1.6)); }
    if (this.active && !this.spit && !this.storm && !this.guard && !this.wave) this.active = null;
  }
}
