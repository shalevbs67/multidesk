import type { Frontier } from '../frontier';
import type { Dragon } from '../creatures/dragon';
import { smooth, V3 } from '../core/math';
import { G } from '../rendering/globals';
import { BEDS } from '../data/home';
const R = Math.random, LONG = 27;
/** When the yard is quiet, two dragons that rest there rise and chase one another above the house. A young one that can fly comes along. */
export class Play {
  private L: Dragon[] = []; private t = 0; wait = 90 + R() * 80; private turnAt = 0; private c = V3(); private roll = [0, 0, 0];
  constructor(private f: Frontier) {}
  get on() { return this.L.length > 0; }
  private get calm() { const f = this.f, A = f.g.adv, P = f.g.player.pos; return f.on && !f.away() && G.hour > 7 && G.hour < 19.5 && !A.race && !A.foeAt && !f.craft.on && !f.town.feast && Math.hypot(P.x - BEDS.aetherion[0][0], P.z - BEDS.aetherion[0][1]) < 190; }
  /** Who could play now: at home and idle. */
  private who() { const A = this.f.g.adv, big = A.known().map(w => A.wyrm(w)!).filter(D => D.atHome && D.mode === 'perch' && D.home); return big.length < 2 ? [] : [...big.slice(0, 2), ...this.f.brood.flyers()].slice(0, 3); }
  start() { const L = this.who(); if (L.length < 2) return false; this.L = L; this.t = 0; this.roll = [0, 0, 0]; const h = L[0].home!; this.c.set(h.x + 6, h.y + 19, h.z + 4); this.turnAt = 11 + R() * 4; for (const [i, D] of L.entries()) { D.vel.set(0, 6 - i, 0); } this.f.g.audio.play('flap', L[0].pos); return true; }
  stop() { for (const D of this.L) if (D.mode === 'play') { D.spin = 0; if (!D.goHome()) D.mode = 'perch'; } this.L = []; this.wait = 240 + R() * 220; }
  update(dt: number) {
    if (!this.L.length) { if ((this.wait -= dt) < 0) { this.wait = 20; if (this.calm) this.start(); } return; } if (!this.calm) { this.stop(); return; }
    this.t += dt; const t = this.t, two = t > this.turnAt; this.L = this.L.filter((D, i) => t < .1 || D.mode === 'play' || (i > 1 && false)); if (this.L.length < 2 || t > LONG) { this.stop(); return; }
    // the first leads in wide loops, the others are after its tail; halfway they change places
    const lead = two ? this.L[1] : this.L[0], a = t * .30 + .6, C = this.c, up = smooth(0, 4, t); lead.chase(V3(C.x + Math.sin(a * 1.0) * 40, C.y - 12 + up * 12 + Math.sin(t * .8) * 5.5, C.z + Math.sin(a * 2) * 24), this.twist(lead, dt)); let q = lead; for (const D of this.L) { if (D === lead) continue; const s = Math.sin(q.yaw), c = Math.cos(q.yaw), w = Math.sin(t * 1.1) * 2.2; D.chase(V3(q.pos.x - s * 9 + c * w, q.pos.y + 1.4 + Math.sin(t * 1.4) * 1.6, q.pos.z - c * 9 - s * w), this.twist(D, dt)); q = D; }
  }
  /** Now and then a full roll, one dragon at a time. */
  private twist(D: Dragon, dt: number) { const i = this.L.indexOf(D), when = [6.5, 9.2, 13][i] + (this.t > 15 ? 12 : 0); if (Math.abs(this.t - when) < dt && !this.roll[i]) { this.roll[i] = 1e-3; } if (this.roll[i]) { this.roll[i] += dt / .95; if (this.roll[i] >= 1) this.roll[i] = 0; } const u = this.roll[i]; return u * u * (3 - 2 * u) * 6.28318 * (i % 2 ? 1 : -1); }
}
