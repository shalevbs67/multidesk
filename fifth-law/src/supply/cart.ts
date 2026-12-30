import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Rig, type Supply } from './index';
import { DEPOT, GOODS, type Good, OWN_LOAD, SOURCES } from '../data/orders';
import type { Task } from '../town/settlement';
import { heightAt } from '../world/layout';
import { damp, V3, wrapPi } from '../core/math';
import { t } from '../localization/he';
const BACK = 4.1, TIP = 6;
/** The founder's own horse pulls a wagon: out empty, back full. It follows as a real trailer does, and turns slowly. */
export class OwnCart {
  private rig: Rig | null = null; private good: Good | null = null; private full = false; private tied = false; private at = V3(); private yaw = 0; private idle = 0; private v = 0;
  constructor(private s: Supply) {}
  private get f() { return this.s.f; } private get g() { return this.s.f.g; } get busy() { return !!this.good; }
  /** A loaded horse does not race. */
  get drag() { return this.tied ? (this.full ? .5 : .62) : 1; }
  reset() { this.good = null; this.tied = this.full = false; this.rig?.fill(''); this.rig?.show(false); }
  leave() { this.tied = false; this.idle = 0; }
  private get goal() { const S = this.good && !this.full ? SOURCES[this.good].at : null; return this.full || !this.good ? DEPOT : S ?? this.far; }
  private get far(): [number, number] { const C = this.f.works.carts, p = C.point(C.length); return [p.x, p.z]; }
  /** Offers while riding a horse. */
  get prompt(): { text: string; run: () => void } | null {
    const m = this.f.horses.ride; if (!m || !this.s.open || this.f.works.track.go) return null; const p = m.a.pos, d = (q: [number, number]) => Math.hypot(p.x - q[0], p.z - q[1]); if (m.a.v > 4 || m.a.aloft) return null;
    if (!this.good) return d(DEPOT) < TIP && !this.taken ? { text: t('supply.cart.tie'), run: () => void this.tie() } : null; if (!this.tied) return Math.hypot(p.x - this.at.x, p.z - this.at.z) < 6 ? { text: t('supply.cart.again'), run: () => this.hitch() } : null;
    if (d(this.goal as [number, number]) < TIP + 2) return this.full ? { text: t('supply.cart.unload'), run: () => this.unload() } : { text: t('supply.cart.load'), run: () => { this.full = true; this.rig!.fill(this.good!); this.g.audio.play('thud', this.at); this.g.dust(this.at, 12, 1.6); this.g.ui.toast(t('supply.cart.loaded'), t('supply.cart.home')); } }; return null;
  }
  private get taken() { return this.s.s.list.reduce((n, q) => n + (q.by === 'carts' ? q.out : 0), 0) >= 3; }
  private async tie() { const g = this.g, id = await g.ui.choose(t('supply.cart.name'), t('supply.cart.sub'), GOODS.map(x => ({ id: x, icon: SOURCES[x].icon, name: t('supply.good.' + x), desc: x === 'cloth' ? t('supply.cart.far') : `${t('supply.inStore', { n: Math.floor(this.s.has(x)), all: Math.floor(this.s.has(x) + this.s.room(x)) })}`, tag: `${OWN_LOAD[x]}`, off: this.s.room(x) < 1 }))) as Good | null; const m = this.f.horses.ride; if (!id || !m) return; this.good = id; this.full = false; this.rig ??= new Rig(this.f); this.rig.fill(''); this.yaw = m.a.yaw; this.at.set(m.a.pos.x - Math.sin(this.yaw) * BACK, m.a.pos.y, m.a.pos.z - Math.cos(this.yaw) * BACK); this.hitch(); this.f.agenda.track = 'mycart'; g.ui.quest(g.log, true); g.ui.toast(t('supply.cart.name'), t('supply.cart.go')); }
  private hitch() { this.tied = true; this.g.audio.play('ratchet', this.at); }
  private unload() { const g = this.g, x = this.good!, n = Math.min(OWN_LOAD[x], Math.max(0, Math.floor(this.s.room(x)))); this.s.put(x, n); this.reset(); this.f.pay(x === 'cloth' ? 8 : 4); this.f.settle.deed(1); this.f.hearts(g.player.pos.add(V3(0, 1.4, 0)), 18, [2.4, 1.9, .7]); if (this.f.agenda.track === 'mycart') this.f.agenda.track = null; g.adv.say(t('supply.cart.done'), t('supply.doneSub', { what: this.s.amount(x, n) }), 'gift'); void g.saveTo('auto', true); }
  task(): Task | null { if (!this.good) return null; const [x, z] = this.tied ? this.goal : [this.at.x, this.at.z]; return { id: 'mycart', title: t('supply.cart.name'), text: t(!this.tied ? 'supply.cart.waits' : this.full ? 'supply.cart.home' : 'supply.cart.go'), n: this.full ? 1 : 0, of: 2, at: V3(x, heightAt(x, z) + 3, z) }; }
  update(dt: number, eye: Vector3) {
    const r = this.rig; if (!r || !this.good) return; const m = this.f.horses.ride, p = this.at; if (this.tied && !m) this.leave(); if (!this.tied && (this.idle += dt) > 240 && Vector3.Distance(eye, p) > 90) { this.reset(); return; }
    let v = 0; if (this.tied && m) { const a = m.a.pos, dx = a.x - p.x, dz = a.z - p.z, d = Math.hypot(dx, dz) || 1; const want = Math.atan2(dx, dz), px = p.x, pz = p.z; if (Vector3.Distance(a, p) > 30) { this.yaw = m.a.yaw; p.set(a.x - Math.sin(this.yaw) * BACK, a.y, a.z - Math.cos(this.yaw) * BACK); } else { const k = (d - BACK) / d; p.x += dx * k; p.z += dz * k; this.yaw = want; } v = Math.hypot(p.x - px, p.z - pz) / Math.max(dt, 1e-3); v *= Math.sign((p.x - px) * Math.sin(this.yaw) + (p.z - pz) * Math.cos(this.yaw)) || 1; this.v += (v - this.v) * damp(8, dt); if (m.a.v > 4 && Math.random() < dt * 5) this.g.dust(p, 1, .7); if (Math.abs(this.v) > 1 && this.f.ready('wheels', 5)) this.g.audio.play('ratchet', p, .1); } else this.v = 0;
    const on = Vector3.DistanceSquared(p, eye) < 190 * 190; r.show(on); if (!on) return; const col = this.g.world.col, Y = (x: number, z: number, y: number) => col.ground(x, z, y + 1.4, 1), s = Math.sin(this.yaw), c = Math.cos(this.yaw), y = Y(p.x, p.z, p.y), hi = Y(p.x + s * 1.2, p.z + c * 1.2, y), lo = Y(p.x - s * 1.2, p.z - c * 1.2, y); p.y += (y - p.y) * damp(14, dt); if (Math.abs(y - p.y) > 2) p.y = y; r.put(p.x, p.y, p.z, this.yaw, Math.atan2(hi - lo, 2.4), this.v, dt); void wrapPi;
  }
}
