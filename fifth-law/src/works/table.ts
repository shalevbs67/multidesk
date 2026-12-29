import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Works } from './index';
import { HOUSE } from '../world/house';
import { BRIDGE, groundAtXZ, heightAt, islandR, SPOTS, VERD, verdR } from '../world/layout';
import { waterLevel } from '../characters/player';
import type { Wyrm } from '../data/content';
import { DOOR } from '../data/more';
import { Overview } from './overview';
import type { Add } from '../town/settlement';
import { G } from '../rendering/globals';
import { clamp, damp, noise2, rng, V3 } from '../core/math';
import { t } from '../localization/he';
/** Where the table stands in the hall, and how the world is shrunk onto it. North is away from the door, east to the right. */
const AT = { x: 0, z: -.7, y: .87 }, CX = -337, CZ = -244, S = 1.52 / 700, UP = S * 2.4;
const px = (x: number) => -(x - CX) * S, pz = (z: number) => -(z - CZ) * S, py = (y: number) => .035 + Math.max(0, y) * UP;
/** The living table: both islands carved from the same ground the founder walks on, with everyone in their true place. */
export class WorldTable {
  private made = false; private pins: { m: Mesh; at: () => Vector3 | null; lift: number }[] = []; private root: Mesh | null = null; /** who was asked to wait outside */ waits: string[] = []; /** the living map is open */ live = false;
  constructor(private w: Works) {}
  private get f() { return this.w.f; } private get g() { return this.w.f.g; }
  /** Built the first time the founder comes home. */
  private build() {
    this.made = true; const g = this.g, w = g.world, P = this.w.pack, prop = w.mats.prop, tb = this.root = P.clone('worldtable', prop); tb.position.set(HOUSE.x + AT.x, HOUSE.y, HOUSE.z + AT.z); w.stage.cast(tb); w.col.circle(HOUSE.x + AT.x, HOUSE.z + AT.z, 1.72, HOUSE.y - 1, HOUSE.y + 1.1);
    const p: number[] = [], c: number[] = [], I: number[] = [], sq = (a: number[]) => c.push(...a.map(Math.sqrt), 1), r = rng(77);
    const island = (ox: number, oz: number, R: (a: number) => number, forest: boolean) => {
      const A = 64, N = 26, base = p.length / 3; for (let j = 0; j <= N; j++) for (let i = 0; i < A; i++) { const a = i / A * 6.28318, q = R(a) * .985 * (j / N) ** .8, x = ox + Math.cos(a) * q, z = oz + Math.sin(a) * q, h = Math.max(0, heightAt(x, z)), wl = waterLevel(x, z), wet = wl > h + .3, m = groundAtXZ(x, z), n = noise2(x * .05, z * .05, 5) * .5 + .5; p.push(px(x), py(wet ? wl : h), pz(z)); sq(wet ? [.05, .34, .62] : m.path > .4 ? [.58, .42, .24] : h > 34 ? [.34, .27, .24] : forest ? [.05 + .05 * n, .20 + .10 * n, .07] : [.13 + .10 * n, .36 + .10 * n, .06]); }
      for (let j = 0; j < N; j++) for (let i = 0; i < A; i++) { const a = base + j * A + i, b = base + j * A + (i + 1) % A; I.push(a, a + A, b, b, a + A, b + A); }
      const rim = p.length / 3; for (let i = 0; i < A; i++) { const k = (base + N * A + i) * 3, e = noise2(i * .9, 3, 8) * .5 + .5; p.push(p[k], p[k + 1], p[k + 2]); sq([.30, .22, .16]); p.push(px(ox) + (p[k] - px(ox)) * .82, .012 - .02 * e, pz(oz) + (p[k + 2] - pz(oz)) * .82); sq([.12, .09, .09]); } for (let i = 0; i < A; i++) { const a = rim + i * 2, b = rim + ((i + 1) % A) * 2; I.push(a, a + 1, b, b, a + 1, b + 1); }
    };
    const cone = (x: number, z: number, h: number, w2: number, col: number[], n = 6, y = heightAt(x, z)) => { const b = p.length / 3, X = px(x), Z = pz(z), Y = py(y); p.push(X, Y + h, Z); sq(col); for (let i = 0; i < n; i++) { const a = i / n * 6.283; p.push(X + Math.cos(a) * w2, Y + h * .12, Z + Math.sin(a) * w2); sq(col.map(v => v * .55)); } for (let i = 0; i < n; i++) I.push(b, b + 1 + i, b + 1 + (i + 1) % n); };
    const hut = (x: number, z: number, s: number, roof: number[]) => { const b = p.length / 3, X = px(x), Z = pz(z), Y = py(heightAt(x, z)) - .003; for (const y of [0, s]) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(X + u * s * .6, Y + y, Z + v * s * .6); sq([.62, .50, .34]); } for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; I.push(b + i, b + i + 4, b + n, b + n, b + i + 4, b + n + 4); } const k = p.length / 3; p.push(X, Y + s * 2, Z); sq(roof); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(X + u * s * .8, Y + s * .95, Z + v * s * .8); sq(roof.map(q => q * .7)); } for (let i = 0; i < 4; i++) I.push(k, k + 1 + i, k + 1 + (i + 1) % 4); };
    island(0, 0, a => Math.min(islandR(a), 262), false); island(VERD.x, VERD.z, verdR, true);
    for (let i = 0; i < 420; i++) { const far = i > 170, a = r() * 6.283, q = Math.sqrt(r()), x = (far ? VERD.x : 0) + Math.cos(a) * q * 215, z = (far ? VERD.z : 0) + Math.sin(a) * q * 215, h = heightAt(x, z), T = VERD.town; if (h < 1 || waterLevel(x, z) > h || groundAtXZ(x, z).path > .1 || (!far && Math.hypot(x, z) < 52) || (far && Math.hypot(x - T[0], z - T[1]) < 24)) continue; const k = .7 + r() * .7; cone(x, z, (far ? .062 : .034) * k, (far ? .017 : .013) * k, far ? [.06, .30, .10] : r() < .16 ? [.80, .30, .52] : [.16, .42, .07]); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; hut(Math.cos(a) * 30, Math.sin(a) * 30, .017, i % 2 ? [.55, .12, .06] : [.08, .22, .50]); } hut(SPOTS.home[0], SPOTS.home[1], .026, [.62, .12, .06]); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; hut(VERD.town[0] + Math.cos(a) * 17, VERD.town[1] + Math.sin(a) * 17, .017, [.10, .34, .20]); } cone(VERD.tree[0], VERD.tree[1], .17, .06, [.12, .46, .14], 9); cone(0, 0, .03, .012, [.7, .55, .2], 6);
    { const b = p.length / 3; for (const q of BRIDGE) { const y = .035 + q.y * UP, W = .011; for (const s of [-1, 1]) { p.push(px(q.x) + s * W * .7, y, pz(q.z) + s * W * -.7); sq([.36, .20, .09]); } } for (let i = 0; i < BRIDGE.length - 1; i++) { const a = b + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    const d = new VertexData(), n: number[] = [], m = new Mesh('worldmap', w.stage.scene); VertexData.ComputeNormals(p, I, n); let up = 0; for (let i = 0; i < 26 * 64; i++) up += n[i * 3 + 1]; if (up < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; } n.length = 0; VertexData.ComputeNormals(p, I, n); d.positions = p; d.indices = I; d.normals = n; d.colors = c; d.uvs = new Array(p.length / 3 * 2).fill(0); d.uvs2 = new Array(p.length / 3 * 2).fill(0); d.applyToMesh(m); m.material = w.mats.bird; m.hasVertexAlpha = false; m.isPickable = false; m.receiveShadows = true; m.parent = tb; m.position.y = AT.y - .03; m.sideOrientation = tb.sideOrientation;
    const A = g.adv, H = this.f.horses, pin = (name: string, tint: [number, number, number] | null, at: () => Vector3 | null, lift = .05) => { const q = P.clone(tint ? this.f.life.tintedOf(P, name, tint.join(), tint) : name, prop); q.parent = tb; q.setEnabled(false); this.pins.push({ m: q, at, lift }); };
    for (const [k, c2] of [['aetherion', [1.2, 1.15, 1.3]], ['aquaris', [.4, .9, 1.7]], ['verdian', [.45, 1.4, .5]]] as [Wyrm, [number, number, number]][]) pin('tb_dragon', c2, () => (A.known().includes(k) ? A.wyrm(k)!.pos : null), .10); for (let i = 0; i < 3; i++) pin('tb_horse', null, () => (this.f.s.horses[i] ? H.mine[i].a.pos : null)); pin('tb_cart', null, () => (this.f.more.run ? this.w.carts.pos : null)); pin('tb_flag', null, () => this.w.matters.where); pin('tb_flag', [.5, .9, 1.8], () => this.f.settle.task?.at ?? null); pin('tb_you', null, () => { const b = w.placed.bed; return V3(b.x, b.y, b.z); });
  }
  offers(p: Vector3, add: Add) { if (this.root && Math.hypot(p.x - HOUSE.x - AT.x, p.z - HOUSE.z - AT.z) < 2.9 && p.y < HOUSE.y + 2) add(.6, t('table.use'), () => void this.open()); }
  /** The whole world from above, going on by itself, until the founder has seen enough. */
  async open() {
    const g = this.g, f = this.f; if (this.live || g.busy) return; const view = new Overview(this.w); for (; ;) {
      let next: string | null = null; this.live = true; g.busy = true; const day = () => `${String(Math.floor(G.hour)).padStart(2, '0')}:${String(Math.floor(G.hour % 1 * 60)).padStart(2, '0')}`;
      try { await g.ui.liveMap({ read: () => view.items(), houses: () => view.houses(), night: () => G.night, clock: day, act: (id, act) => { if (act === 'cart' || act === 'plan') { next = id; return true; } this.act(id, act); return false; } }); } finally { this.live = false; g.busy = false; } if (!next) return; if (next === 'plan') { await f.crews.plan(); return; } await this.w.carts.menu(); void f;
    }
  }
  /** An order given over the map. The rest of the world keeps moving meanwhile. */
  act(id: string, act: string) {
    const f = this.f, g = this.g, A = g.adv, drop = () => { this.waits = this.waits.filter(x => x !== id); }; if (act === 'follow') { f.settle.track = id.slice(5); g.audio.play('chime'); g.ui.toast(t('table.follow')); return; } if (act === 'fold') { f.pocket.recall(); return; }
    if (act === 'home') { drop(); f.dismiss([id]); return; } if (act !== 'call') return; drop(); this.waits.push(id); if (id[0] === 'h') f.horses.toDoor(+id[1]); else { const D = A.wyrm(id as Wyrm)!, n = A.known().indexOf(id as Wyrm); D.summon(V3(DOOR.x - 3 - n * 2, heightAt(DOOR.x, DOOR.z), DOOR.z - 4 + n * 9), DOOR.ry + n * 2.1, true); g.audio.play('roar', undefined, .4); } g.ui.toast(t('table.coming'), t('table.comingSub'));
  }
  /** Out of the door: whoever was called at the table is there. The last dragon called is the one to ride. */
  left() { const L = this.waits, f = this.f, g = this.g, A = g.adv, p = g.player.pos, W = L.filter(x => x[0] !== 'h') as Wyrm[], last = W[W.length - 1]; this.waits = []; for (const id of L) if (id[0] === 'h') { if (!f.horses.near(+id[1])) f.horses.call(+id[1]); } if (last && last !== A.j.s.rider) A.companion(last, true); W.forEach((w, i) => { const D = A.wyrm(w)!; if (Vector3.Distance(D.pos, p) > 40 || D.leaving || D.mode === 'perch') D.summon(p, g.player.yaw + i * 2.1); }); }
  update(dt: number) {
    if (!this.g.adv.house?.inside || this.g.adv.house.small) { if (this.root?.isEnabled()) this.root.setEnabled(false); return; } if (!this.made) this.build(); this.root!.setEnabled(true); this.g.world.ambient.lights.push({ p: V3(HOUSE.x + AT.x, HOUSE.y + 2.4, HOUSE.z + AT.z), r: 5, c: [.9, .85, .7] }); this.pins.forEach((q, i) => { const p = q.at(); q.m.setEnabled(!!p); if (!p) return; const x = clamp(px(p.x), -1.5, 1.5), z = clamp(pz(p.z), -1.5, 1.5), y = AT.y - .03 + py(Math.min(p.y, 90)) + q.lift + .008 * Math.sin(G.time * 2 + i), o = q.m.position; if (o.lengthSquared() < 1e-6) o.set(x, y, z); const dx = x - o.x, dz = z - o.z; if (Math.hypot(dx, dz) > .002) q.m.rotation.y = Math.atan2(dx, dz); o.x += dx * damp(4, dt); o.z += dz * damp(4, dt); o.y = y; });
  }
}
