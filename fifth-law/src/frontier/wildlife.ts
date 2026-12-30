import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from './index';
import { Animal, loadHerd } from '../creatures/animal';
import type { Kind } from '../creatures/beast';
import { waterLevel } from '../characters/player';
import { groundAtXZ, heightAt } from '../world/layout';
import { G } from '../rendering/globals';
import { clamp, V3 } from '../core/math';
const R = Math.random;
type Mood = 'graze' | 'walk' | 'rest' | 'alert' | 'flee' | 'drink' | 'stalk' | 'chase' | 'watch' | 'howl';
interface One { a: Animal; mood: Mood; t: number; to: Vector3; fear: Vector3 | null; hops: number; head?: number | null }
interface Pack { kind: Kind; L: One[]; at: Vector3; /** spacing inside the group */ gap: number; prey: One | null; rest: number; t: number }
/** Walking, running and startle distances, metres and metres per second. */
const TUNE: Record<string, { walk: number; run: number; shy: number; r: number }> = { stag: { walk: 1.2, run: 10, shy: 13, r: 16 }, wolf: { walk: 1.6, run: 9.4, shy: 9, r: 10 }, rabbit: { walk: .7, run: 6.4, shy: 6.5, r: 7 } };
/** Deer, wolves and rabbits. The world keeps one group of each near the founder, never appearing in view. A chase always ends with the prey getting away. */
export class Wildlife {
  packs: Pack[] = []; /** set by a meeting: a hunt close to the founder */ hunt = 0; onSaved: (() => void) | null = null; hurry = 0;
  constructor(private f: Frontier) {}
  async load() { const g = this.f.g; for (const [kind, n, gap] of [['rabbit', 3, 3], ['stag', 3, 6], ['wolf', 2, 5]] as [Kind, number, number][]) { const M = await loadHerd(g.stage, kind + '.glb', n), P: Pack = { kind, L: [], at: V3(0, -999, 0), gap, prey: null, rest: 40 + R() * 40, t: 0 }; M.forEach((m, i) => { g.dressUp(m, kind === 'rabbit' ? .5 : 1.2); const a = new Animal(g.world, m, kind, ({ rabbit: 1.5, stag: [1.16, 1, .82][i], wolf: [1.08, .96][i] } as Record<string, number>)[kind] ?? 1); a.body.onStep = (_x, _z, v) => { if (kind === 'stag' && v > 4) g.audio.play('hoof', a.pos, .3); }; a.body.onSpray = () => this.f.spray(a.pos.add(V3(0, .7, 0)), 3, .7); P.L.push({ a, mood: 'graze', t: R() * 5, to: V3(), fear: null, hops: 0 }); }); this.packs.push(P); } }
  private pack(k: Kind) { return this.packs.find(p => p.kind === k); }
  /** A dry, gentle place in a ring around the founder and behind the camera. */
  private find(p: Vector3, a0: number, a1: number, r: number, water = false): Vector3 | null { const e = this.f.g.stage.camera.position, yaw = this.f.g.cam.yaw; const W = this.f.land.s.wild.filter(w => { const d = Math.hypot(w.x - p.x, w.z - p.z); return d < a1 + w.r && d > a0 * .6; }); for (let i = 0; i < 26; i++) { const k = i < 16 && W.length ? W[i % W.length] : null /* the land kept for them comes first */, a = R() * 6.28, d = k ? R() * (k.r - 5) : a0 + R() * (a1 - a0), x = (k ?? p).x + Math.sin(a) * d, z = (k ?? p).z + Math.cos(a) * d, front = Math.cos(Math.atan2(x - e.x, z - e.z) - yaw) > .55; if (front && d < 95 && i < 20) continue; const h = heightAt(x, z); if (h < 3 || h > 60 || Math.hypot(x, z) < 44) continue; const w = waterLevel(x, z); if (w > h - .3) continue; const s = Math.max(...[[r, 0], [-r, 0], [0, r], [0, -r]].map(([u, v]) => Math.abs(heightAt(x + u, z + v) - h))); if (s > r * .34 || groundAtXZ(x, z).path > .5 || this.f.g.world.col.resolve({ x, y: h + .3, z }, 1.4, 2)) continue; void water; return V3(x, h, z); } return null; }
  private bring(P: Pack, c: Vector3) { P.at.copyFrom(c); P.prey = null; P.L.forEach((o, i) => { const a = i * 2.3; o.a.on = true; const x = c.x + Math.sin(a) * P.gap * .6, z = c.z + Math.cos(a) * P.gap * .6; o.a.place(x, z, R() * 6.28); if (!o.a.safe(x, z)) o.a.place(c.x, c.z, 0); o.mood = 'graze'; o.t = 2 + R() * 5; o.fear = null; }); }
  /** Something loud or bright happened: everyone near it runs. Wolves give up their chase. */
  scare(p: Vector3, r: number) { for (const P of this.packs) for (const o of P.L) if (o.a.on && Math.hypot(o.a.pos.x - p.x, o.a.pos.z - p.z) < r) { if (P.kind === 'wolf' && P.prey) { this.saved(P); } this.run(o, p, P.kind === 'wolf' ? 6 : 4); } }
  private saved(P: Pack) { P.prey = null; P.rest = 90 + R() * 60; const f = this.onSaved; this.onSaved = null; f?.(); }
  private run(o: One, from: Vector3, s: number) { o.mood = 'flee'; o.t = s * (.8 + R() * .5); o.fear = from.clone(); }
  /** Starts a hunt right here, for a meeting on the road. */
  stage(p: Vector3) { const W = this.pack('wolf'), S = this.pack('stag'); if (!W || !S) return null; const c = this.find(p, 24, 38, 8); if (!c) return null; this.bring(S, c); const d = V3(c.x - p.x, 0, c.z - p.z).normalize(), w = V3(c.x + d.x * 17, 0, c.z + d.z * 17); w.y = heightAt(w.x, w.z); if (w.y < 3 || waterLevel(w.x, w.z) > w.y - .3) return null; this.bring(W, w); this.begin(W, S); return c; }
  private begin(W: Pack, S: Pack) { W.prey = S.L.reduce((a, b) => (V3(a.a.pos.x - W.at.x, 0, a.a.pos.z - W.at.z).length() < V3(b.a.pos.x - W.at.x, 0, b.a.pos.z - W.at.z).length() ? a : b)); W.t = 0; W.L.forEach(o => { o.mood = 'stalk'; o.t = 9; }); }
  /** Where each of them is, for the living map. */
  get roaming() { return this.packs.flatMap(P => P.L.filter(o => o.a.on).map((o, i) => ({ id: P.kind + i, kind: P.kind, x: o.a.pos.x, z: o.a.pos.z, yaw: o.a.yaw }))); }
  /** While the founder watches the map indoors they keep strolling where they are. */
  stroll(dt: number, eye: Vector3) { for (const P of this.packs) { if (!P.L[0].a.on) { const c = this.find(V3(P.kind === 'wolf' ? -120 : 30, 10, P.kind === 'rabbit' ? 40 : -90), 10, 70, 6); if (c) this.bring(P, c); continue; } for (const o of P.L) { o.t -= dt; if (o.t < 0) { o.t = 3 + R() * 7; o.fear = null; o.mood = 'graze'; o.head = R() < .45 ? null : Math.atan2(P.at.x - o.a.pos.x, P.at.z - o.a.pos.z) + (R() - .5) * 3; } let y = o.head ?? null; const p = o.a.pos; if (y !== null && !o.a.safe(p.x + Math.sin(y) * 3, p.z + Math.cos(y) * 3)) y = o.head = y + 1.9; o.a.go(dt, y, y === null ? 0 : P.kind === 'rabbit' ? 2.2 : 1.5); } } void eye; }
  update(dt: number, eye: Vector3, sky: boolean) {
    const g = this.f.g, P0 = g.player, p = P0.pos, flying = P0.state === 'riding' && g.dragon.drive.air > 0, pv = flying ? 12 : P0.state === 'foot' ? Math.hypot(P0.vel.x, P0.vel.z) : P0.airspeed, high = p.y - Math.max(heightAt(p.x, p.z), 0) > 45; if (sky) { this.packs.forEach(P => P.L.forEach(o => o.a.model.root.setEnabled(false))); return; }
    for (const P of this.packs) {
      const T = TUNE[P.kind], gone = Math.hypot(P.at.x - p.x, P.at.z - p.z), lim = P.kind === 'rabbit' ? 75 : 130; P.rest -= dt; P.t += dt;
      if (gone > lim && !high && this.f.ready('bring' + P.kind, 2.5)) { const c = P.kind === 'rabbit' ? this.find(p, 24, 50, 4) : this.find(p, 52, 95, 9); if (c) this.bring(P, c); else P.L.forEach(o => (o.a.on = gone < 200 && o.a.on)); }
      if (P.kind === 'wolf' && !P.prey && P.rest < 0 && P.L[0].a.on) { const S = [this.pack('stag'), this.pack('rabbit')].find(q => q && q.L[0].a.on && Math.hypot(q.at.x - P.at.x, q.at.z - P.at.z) < 70); if (S) this.begin(P, S); else P.rest = 20; }
      let cx = 0, cz = 0; for (const o of P.L) { cx += o.a.pos.x; cz += o.a.pos.z; } P.at.set(cx / P.L.length, P.L[0].a.pos.y, cz / P.L.length); if (gone > 170) { P.L.forEach(o => o.a.model.root.setEnabled(false)); continue; }
      for (const o of P.L) {
        const a = o.a, B = a.body.p; if (!a.on) continue; const dx = p.x - a.pos.x, dz = p.z - a.pos.z, d = Math.hypot(dx, dz), dy = Math.abs(p.y - a.pos.y); o.t -= dt; B.graze = B.lie = B.alert = B.prowl = B.calm = 0; let yaw: number | null = null, sp = 0, look: Vector3 | null = null;
        const shy = flying ? 22 : T.shy * clamp(.35 + pv * .22, .35, 1.6); if (o.mood !== 'flee' && d < shy && dy < 14) this.run(o, p, 3); else if (o.mood !== 'flee' && o.mood !== 'chase' && o.mood !== 'stalk' && d < shy + T.r * .6 && dy < 9) { o.mood = 'alert'; o.t = 1.2; }
        switch (o.mood) {
          case 'flee': { const q = o.fear!; yaw = Math.atan2(a.pos.x - q.x, a.pos.z - q.z) + Math.sin(o.t * (P.kind === 'rabbit' ? 5 : 1.4)) * (P.kind === 'rabbit' ? .8 : .3); sp = T.run; if (P.kind !== 'wolf' && !a.aloft && (o.hops -= dt) < 0) { o.hops = P.kind === 'stag' ? .9 + R() * 1.6 : .5 + R(); if (a.v > 4) a.leap(P.kind === 'stag' ? 4.2 : 2.6); } if (o.t < 0) { o.mood = 'alert'; o.t = 2; } break; }
          case 'alert': B.alert = 1; look = p.add(V3(0, 1.3, 0)); if (o.t < 0) { o.mood = 'graze'; o.t = 4 + R() * 5; } break;
          case 'stalk': case 'chase': { const q = P.prey; if (!q || P.kind !== 'wolf') { o.mood = 'walk'; o.t = 3; break; } const qx = q.a.pos.x - a.pos.x, qz = q.a.pos.z - a.pos.z, l = Math.hypot(qx, qz), side = P.L.indexOf(o) ? 1 : -1; yaw = Math.atan2(qx, qz) + (l > 7 ? side * .5 : 0); look = q.a.pos.add(V3(0, .8, 0)); if (o.mood === 'stalk') { B.prowl = 1; sp = 1.5; if (l < 9.5 || P.t > 9) { P.L.forEach(x => { x.mood = 'chase'; x.t = 9; }); P.t = 0; g.audio.play('snarl', a.pos); } } else { sp = T.run; for (const x of this.packs.find(k => k.L.includes(q))!.L) if (x.mood !== 'flee') this.run(x, a.pos, 5); else x.fear = a.pos.clone(); if (P.t > 9.5) { P.prey = null; P.rest = 110 + R() * 70; o.mood = 'watch'; P.L.forEach(x => { x.mood = 'watch'; x.t = 5; }); this.onSaved = null; } } break; }
          case 'watch': B.alert = .4; if (o.t < 0) { o.mood = 'walk'; o.t = 4; } break;
          case 'howl': B.alert = 1; look = a.pos.add(V3(Math.sin(a.yaw) * 2, 6, Math.cos(a.yaw) * 2)); if (o.t < 0) { o.mood = 'walk'; o.t = 5; } break;
          case 'rest': B.lie = 1; if (o.t < 0) { o.mood = 'graze'; o.t = 5; } break;
          case 'walk': { const l = Math.hypot(o.to.x - a.pos.x, o.to.z - a.pos.z); yaw = Math.atan2(o.to.x - a.pos.x, o.to.z - a.pos.z); sp = l > P.gap * 3 ? T.run * .5 : T.walk; if (l < .8 || o.t < 0) { o.mood = 'graze'; o.t = 4 + R() * 7; } break; }
          default: if (P.kind !== 'wolf') B.graze = P.kind === 'rabbit' ? (Math.sin(G.time * .7 + a.scale * 40 + P.L.indexOf(o)) > .2 ? 1 : 0) : 1; else B.alert = .2; if (o.t < 0) { const n = R(), night = G.night > .5; if (P.kind === 'wolf' && night && n < .16 && this.f.ready('howl', 45)) { o.mood = 'howl'; o.t = 3.4; g.audio.play('howl', a.pos); } else if (P.kind !== 'rabbit' && (P.kind === 'wolf') !== night && n < .4) { o.mood = 'rest'; o.t = 12 + R() * 14; } else { o.mood = 'walk'; o.t = 9; const q = R() * 6.28, r = P.gap * (.5 + R()); o.to.set(P.at.x + Math.sin(q) * r, 0, P.at.z + Math.cos(q) * r); } }
        }
        a.look(look); a.go(dt, yaw, sp, { rate: o.mood === 'flee' ? 5 : 2.4, accel: o.mood === 'flee' ? 5 : 2.4, swim: P.kind === 'stag' && o.mood === 'flee' }); a.draw(dt, eye, P.kind === 'rabbit' ? 80 : 100);
      }
    }
  }
  get shown() { return this.packs.flatMap(P => P.L).filter(o => o.a.model.root.isEnabled()).length; }
}
