import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Quaternion } from '@babylonjs/core/Maths/math.vector';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Crews } from './index';
import type { Add } from '../town/settlement';
import { FREIGHT, type Freight, HULLS, hull, project } from '../data/crews';
import { berthFor, hullWood, lay, nextHull, note, sail, type Sail } from '../quests/crews';
import type { Circle } from '../world/collision';
import { ACT } from '../town/folk';
import { curve } from '../life/port';
import { G } from '../rendering/globals';
import { Spr } from '../rendering/fx';
import { clamp, damp, V3, wrapPi } from '../core/math';
import { t } from '../localization/he';
import type { Row } from '../ui/ui';
const R = Math.random, SLIP = project('slip').fixed!;
/** Ways over water and up into the clouds: x, height over the lake, z. The last point of LAUNCH is the berth. */
const OUT: Record<string, number[][]> = { cargo: [[-33.4, 0, -177], [-30, 1, -188], [-22, 10, -214], [0, 34, -265], [40, 80, -350], [70, 110, -430]], great: [[-3.4, 0, -146], [-5, 0, -168], [0, 12, -205], [20, 45, -280], [60, 100, -400]] };
const LAUNCH: Record<string, number[][]> = { row: [[-59, .5, -153], [-52, .1, -153], [-49.4, 0, -150], [-48.6, 0, -146.4]], cargo: [[-59, .7, -153], [-50, .1, -153], [-44, 0, -160], [-37, 0, -168], [-33.4, 0, -177]], great: [[-59, 1.2, -153], [-49, .1, -153], [-37, 0, -152], [-18, 0, -153], [-3.4, 0, -146]] };
/** half width and the places of the round walls along the keel */
const HULL: Record<string, [number, number[]]> = { row: [0, []], cargo: [1.9, [-2.4, 0, 2.4]], great: [2.9, [-5.2, -1.8, 1.8, 5.2]] };
interface Boat { s: Sail; m: Mesh | null; go: { k: 'launch' | 'out' | 'in'; t: number } | null; yaw: number; roll: number; last: Vector3; walls: Circle[] }
/** The shipyard and its three ships: a skeleton that fills up on the slip, a launch, a berth of her own, and journeys over the clouds. */
export class Fleet {
  private boats = new Map<string, Boat>(); private wl = 4.9; private at = V3();
  constructor(private c: Crews) {}
  private get g() { return this.c.g; }
  async load() { this.wl = this.c.wl; }
  private yawAt(id: string) { return hull(id).berth[2]; }
  sync() { for (const b of this.boats.values()) this.gone(b); this.boats.clear(); for (const s of this.c.s.ships) this.show(s); }
  private gone(b: Boat) { this.c.f.life.drop(b.m); b.m = null; for (const w of b.walls) this.g.world.col.remove(w); b.walls = []; }
  private boat(s: Sail): Boat { let b = this.boats.get(s.id); if (!b) this.boats.set(s.id, b = { s, m: null, go: null, yaw: this.yawAt(s.id), roll: 0, last: V3(0, -999, 0), walls: [] }); b.s = s; return b; }
  private show(s: Sail) {
    const b = this.boat(s), h = hull(s.id); this.gone(b); const P = this.c.pack, L = this.c.f.life; if (s.state === 'build') { const [x, z] = this.c.of(SLIP, 0, 3.4); b.m = L.put('s_ribs', x, z, SLIP[2], { pack: P, live: true, far: 260, y: this.wl + 1.1 }); b.m.scaling.set(h.B, h.D, h.L); return; }
    b.m = L.put(h.mesh, h.berth[0], h.berth[1], h.berth[2], { pack: P, live: true, far: 900, y: this.wl }); this.c.f.emblem.sail(b.m, h.mesh); b.m.rotationQuaternion = null; b.yaw = h.berth[2]; if (s.state === 'home' && !b.go) this.wall(b); if (s.state === 'sea' && s.id !== 'row' && !b.go) b.m.isVisible = false;
  }
  private wall(b: Boat) { const [r, L] = HULL[b.s.id], [x, z, ry] = hull(b.s.id).berth; if (b.walls.length) return; for (const v of L) b.walls.push(this.g.world.col.circle(x + Math.sin(ry) * v, z + Math.cos(ry) * v, r, this.wl - 5, this.wl + 5)); }
  /** Down the rails and across the lake to her berth. */
  launch(id: string) { const s = this.c.s.ships.find(x => x.id === id); if (!s) return; const b = this.boat(s); b.go = { k: 'launch', t: 0 }; this.show(s); b.yaw = Math.PI / 2; b.last.set(0, -999, 0); if (this.close(id, 160)) { this.g.audio.play('horn', undefined, .6); this.g.audio.play('water_gather', V3(-50, this.wl, -153)); } }
  back(id: string) { const s = this.c.s.ships.find(x => x.id === id); if (!s || id === 'row') return; const b = this.boat(s); b.go = { k: 'in', t: 0 }; this.show(s); b.m!.isVisible = true; b.last.set(0, -999, 0); }
  /** Off she goes, by the founder's word or the harbour team's. */
  depart(id: string, quiet = false) { const s = this.c.s.ships.find(x => x.id === id); if (!s) return; const b = this.boat(s); for (const w of b.walls) this.g.world.col.remove(w); b.walls = []; if (id !== 'row') { b.go = { k: 'out', t: 0 }; b.last.set(0, -999, 0); } if (!quiet) { this.g.ui.toast(t('crew.ship.' + id), t('crew.sailed')); this.g.audio.play('horn', undefined, .6); } }
  private close(id: string, r: number) { const [x, z] = hull(id).berth, p = this.g.player.pos; return !this.c.f.away() && Math.hypot(p.x - x, p.z - z) < r; }
  // ---------------------------------------------------------------- choices
  private note(s: Sail) { return t('crew.' + (s.state === 'build' ? 'building' : s.state === 'home' ? 'home' : 'sea'), { n: Math.max(1, Math.ceil(s.left)) }); }
  async menu(): Promise<boolean> {
    const g = this.g, c = this.c; for (; ;) { const s = c.s, n = nextHull(s), L: Row[] = s.ships.map(x => ({ id: x.id, icon: 'ship', name: t('crew.ship.' + x.id), desc: this.note(x), tag: x.state === 'home' ? t('crew.send') : '', off: x.state !== 'home', on: x.state === 'home' })); if (n) { const berth = berthFor(s, n), ok = berth && s.stock.wood >= hullWood(s, n) && s.stock.cloth >= n.cloth; L.push({ id: '+', icon: 'act', name: t('crew.lay', { name: t('crew.ship.' + n.id) }), desc: !berth ? t('crew.needQuay') : t('crew.shipDo.' + n.id), tag: t('crew.shipCost', { w: hullWood(s, n), c: n.cloth }), off: !ok, on: ok }); }
      const id = await g.ui.choose(t('crew.menu.ships'), n || s.ships.length < HULLS.length ? t('crew.stock', { list: `${t('crew.wood', { n: Math.floor(s.stock.wood) })}, ${t('crew.cloth', { n: Math.floor(s.stock.cloth) })}` }) : t('crew.allShips'), L, t('crew.back')); if (!id) return false; if (id === '+') { const h = lay(s); if (h) { this.show(s.ships[s.ships.length - 1]); g.audio.play('hammer'); void g.saveTo('auto', true); } } else if (await this.send(id)) return true; }
  }
  private async send(id: string) { const s = this.c.s, h = hull(id), load: Freight | null = id === 'row' ? 'goods' : await this.g.ui.choose(t('crew.send'), t('crew.shipDo.' + id), FREIGHT.map(k => ({ id: k, icon: ({ goods: 'gem', wood: 'leaf', cloth: 'robe' })[k], name: t('crew.freight.' + k), desc: t('crew.freightDo.' + k, { n: k === 'goods' ? h.pay : Math.round(h.pay / 4) }) })), t('crew.back')) as Freight | null; if (!load || !sail(s, id, load)) return false; note(s, this.c.f.s.day, 'sailed', id); this.depart(id); void this.g.saveTo('auto', true); return true; }
  offers(p: Vector3, add: Add) { const s = this.c.s; if (s.built.slip) { const [x, z] = this.c.of(SLIP, 0, -4.6); if (Math.hypot(p.x - x, p.z - z) < 6) add(1.6, t('crew.menu.ships'), () => void this.menu()); } for (const b of this.boats.values()) if (b.s.state === 'home' && !b.go) { const [x, z, r] = hull(b.s.id).berth, L = HULL[b.s.id][1], d = Math.min(...(L.length ? L : [0]).map(v => Math.hypot(p.x - x - Math.sin(r) * v, p.z - z - Math.cos(r) * v))); if (d < HULL[b.s.id][0] + (b.s.id === 'row' ? 5 : 3.4)) add(1.3, `${t('crew.send')}: ${t('crew.ship.' + b.s.id)}`, () => void this.send(b.s.id)); } }
  marks() { return [...this.boats.values()].filter(b => b.s.state !== 'sea' && b.m).map(b => ({ x: b.m!.position.x, z: b.m!.position.z, k: 'ship' })); }
  get list() { return [...this.boats.values()].filter(b => b.m).map(b => ({ id: b.s.id, x: clamp(b.m!.position.x, -200, 200), z: clamp(b.m!.position.z, -215, 200), yaw: b.yaw, note: this.note(b.s), out: b.s.state === 'sea' && b.s.id !== 'row' && !b.go })); }
  // ---------------------------------------------------------------- frame
  update(dt: number, _eye: Vector3, sky: boolean) {
    const g = this.g, fx = g.world.fx; for (const b of this.boats.values()) {
      const m = b.m, s = b.s, id = s.id, h = hull(id); if (!m) continue; if (s.state === 'build') { const k = clamp(1 - s.left / h.hours, 0, 1); m.scaling.set(h.B, h.D * (.45 + .55 * k), h.L * (.55 + .45 * k)); m.computeWorldMatrix(true); continue; } const big = id === 'great' ? .6 : id === 'cargo' ? .8 : 1.2, sway = Math.sin(G.time * .8 * big + h.L) * .022 * big;
      if (b.go && sky) { b.go = null; this.show(s); continue; }
      if (b.go) { const q = b.go, T = q.k === 'launch' ? 14 + h.L : q.k === 'out' ? 30 : 34; q.t = Math.min(1, q.t + dt / T); const u = q.k === 'launch' ? q.t * q.t * (3 - 2 * q.t) : q.k === 'out' ? Math.pow(q.t, 1.8) : 1 - Math.pow(1 - q.t, 1.9), P = q.k === 'launch' ? LAUNCH[id] : OUT[id]; curve(P, q.k === 'in' ? 1 - u : u, this.at); const dx = this.at.x - b.last.x, dz = this.at.z - b.last.z, first = b.last.y < -900, rest = this.yawAt(id), end = q.k !== 'out' && q.t > .7 ? clamp((q.t - .7) / .28, 0, 1) : 0; if (Math.hypot(dx, dz) > 1e-3) { const w = Math.atan2(dx, dz), a = w + wrapPi(rest - w) * end * end * (3 - 2 * end), e = wrapPi(a - b.yaw); b.yaw = first ? (q.k === 'launch' ? Math.PI / 2 : q.k === 'out' ? rest : a) : wrapPi(b.yaw + e * damp(q.k === 'out' ? .9 : 1.6, dt)); b.roll += (clamp(-e * .6, -.16, .16) - b.roll) * damp(2, dt); } b.last.copyFrom(this.at); if (this.at.y < .6 && R() < dt * 16) { const sn = Math.sin(b.yaw), c = Math.cos(b.yaw), v = (R() < .5 ? 1 : -1) * h.B * .3; fx.emit({ p: V3(this.at.x + sn * h.L * .8 + c * v, this.wl + .2, this.at.z + c * h.L * .8 - sn * v), v: V3(c * v * .8, 1.3, -sn * v * .8), life: 1, s0: .2, s1: .9, c: [.85, 1.15, 1.3], a: .5, spr: Spr.Puff, g: 4 }); if (R() < .3) g.world.water.ripple(this.at.x, this.at.z, 1); } m.isVisible = true; m.position.set(this.at.x, this.wl + Math.max(0, this.at.y) + sway, this.at.z); m.rotation.set(sway * .5 - clamp(this.at.y * .01, 0, .1), b.yaw, b.roll + sway); if (q.t >= 1) { b.go = null; if (q.k === 'out') m.isVisible = false; else { b.yaw = rest; b.roll = 0; this.wall(b); if (this.close(id, 130)) g.audio.play('bell', m.position); } } m.computeWorldMatrix(true); continue; }
      if (s.state === 'sea' && id !== 'row') { m.isVisible = false; continue; } m.isVisible = true;
      if (id === 'row' && s.state === 'sea') { const a = G.time * .09, x = -20 + Math.sin(a) * 10.5, z = -153 + Math.cos(a) * 9, y = Math.atan2(Math.cos(a) * 10.5, -Math.sin(a) * 9); m.position.set(x, this.wl + sway, z); m.rotation.set(sway, y, sway); b.yaw = y; if (!sky && R() < dt * 2) g.world.water.ripple(x, z, .6); this.row(m, sky); } else { m.position.set(h.berth[0], this.wl + sway, h.berth[1]); m.rotation.set(sway * .5, h.berth[2], sway); if (id === 'row') this.c.c.folk.free('~c:row'); } m.computeWorldMatrix(true);
    }
  }
  private row(m: Mesh, sky: boolean) { const F = this.c.c.folk, p = this.g.player.pos; if (sky || Math.hypot(p.x - m.position.x, p.z - m.position.z) > 70 || G.hour < 6 || G.hour > 21) { F.free('~c:row'); return; } const n = F.get('~c:row') ?? (this.c.f.ready('rower', 2) ? F.who('~c:row', { id: 'staff', f: 'water', woman: false, dye: [.6, .9, 1.4] } as never, m.position.x, m.position.z, 0, true) : null); if (!n) return; const q = Quaternion.FromEulerAngles(0, m.rotation.y + Math.PI, 0); n.seat ??= () => ({ pos: V3(m.position.x, m.position.y + .42, m.position.z), rot: Quaternion.FromEulerAngles(m.rotation.x, m.rotation.y + Math.PI, m.rotation.z), yaw: m.rotation.y + Math.PI, speed: 0 }); void q; n.body.overlay = { pose: ACT.row(G.time), w: 1, rate: 9 }; }
}
