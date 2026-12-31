import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from '../frontier';
import type { Add } from '../town/settlement';
import { LAND_IDS, LANDS, type LandThings } from '../data/lands';
import { FAR, FAR_ROADS, type FarId, type FarLand, farAt, farOf, farR, SPANS } from '../world/far';
import { newWide, pick, STONE_MAX, tradeLevel, type Wide } from '../quests/wide';
import { groundAtXZ, heightAt } from '../world/layout';
import { later, treeDots } from '../world/vegetation';
import { grove, type Tree } from '../world/grove';
import { Pack, type Put } from '../world/instances';
import { loadModel } from '../core/assets';
import { Npc } from '../characters/npc';
import { Humanoid } from '../characters/humanoid';
import { waterLevel } from '../characters/player';
import { G } from '../rendering/globals';
import { Spr } from '../rendering/fx';
import { clamp, damp, lerp, rng, smooth, V3 } from '../core/math';
import { t } from '../localization/he';
type C3 = [number, number, number];
const R = Math.random, rest = () => new Promise(r => setTimeout(r, 0)), NEAR = 640;
interface Home { m: Mesh; level: number; y: number; t: number; up: boolean; walls: (() => void) | null }
/** One land, as it stands in the world. Nothing of it exists until the founder comes near for the first time. */
interface Land { L: FarLand; D: LandThings; on: boolean; pack: Pack | null; homes: Home[]; gems: { m: Mesh; p: Vector3; i: number; k: number }[]; spots: [number, number, number][]; going: Promise<void> | null }
export class FarLands {
  lands: Land[] = FAR.map(L => ({ L, D: LANDS[L.id], on: false, pack: null, homes: [], gems: [], spots: [], going: null })); on = false; private lamps: [number, number, number, C3][] = [];
  constructor(private f: Frontier) {}
  private get g() { return this.f.g; } get s(): Wide { return this.f.s.wide ??= newWide(); }
  /** Nothing grows on the new roads or at the heads of the bridges. */
  static reserve() { for (const q of FAR_ROADS) for (let i = 0; i < q.p.length - 1; i++) { const [a, b] = [q.p[i], q.p[i + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4); for (let k = 0; k < n; k++) later.push({ x: lerp(a[0], b[0], k / n), z: lerp(a[1], b[1], k / n), r: q.w + 1.8 }); } for (const s of SPANS) later.push({ x: s.P[0].x, z: s.P[0].z, r: 11 }); }
  private put(P: Pack, name: string, x: number, z: number, ry = 0, o: { y?: number; s?: number; far?: number; cast?: boolean; live?: boolean } = {}) { return this.f.life.put(name, x, z, ry, { pack: P, ...o }); }
  // ---------------------------------------------------------------- the ways
  /** The three bridges stand from the beginning, so the lands can be seen to be reachable. */
  async load() {
    const g = this.g, w = g.world, P = new Pack(g.stage, await loadModel(g.stage, 'ways.glb', null)); for (const S of SPANS) {
      const D = LANDS[S.id as FarId], L: Put[] = [], n = Math.round(S.len / 10); for (let i = 0; i <= n; i++) { const q = S.point(i / n * S.len); L.push({ x: q.x, y: q.y + .10, z: q.z, ry: q.yaw, rx: -q.rise, sx: q.w / 2.9 }); } P.stamp(D.seg, w.mats.prop, L, { cell: 70, lod: 62 });
      const b = S.box; w.col.platform({ x: (b[0] + b[1]) / 2, z: (b[2] + b[3]) / 2, r: Math.hypot(b[1] - b[0], b[3] - b[2]) / 2, h: (x, z) => { const q = S.at(x, z); return q && q.d < q.w + .3 ? q.y : null; } });
      for (let i = 0; i < S.P.length - 1; i++) { const a = S.P[i], c = S.P[i + 1], yaw = Math.atan2(c.x - a.x, c.z - a.z), half = (a.w + c.w) / 2 + .2; for (const s of [-1, 1]) w.col.box((a.x + c.x) / 2 + Math.cos(yaw) * half * s, (a.z + c.z) / 2 - Math.sin(yaw) * half * s, .16, (c.s - a.s) / 2 + .15, yaw, Math.min(a.y, c.y) - 2.4, Math.max(a.y, c.y) + 1.15); }
      for (const [s, e] of [[0, -4], [S.len, 4]]) { const q = S.point(s), x = q.x + Math.sin(q.yaw) * e, z = q.z + Math.cos(q.yaw) * e, y = heightAt(x, z); this.put(P, D.gate, x, z, q.yaw, { far: 420, y: y - .1 }); for (const u of [-5.6, 5.6]) w.col.circle(x + Math.cos(q.yaw) * u, z - Math.sin(q.yaw) * u, 1.1, y - 2, y + 7); this.lamps.push([x, y + 5.4, z, D.glow]); } await rest();
    }
    this.on = true;
  }
  // ---------------------------------------------------------------- building a land
  get(id: FarId) { return this.lands.find(l => l.L.id === id)!; }
  /** Builds a land once, in small steps, while the game goes on. */
  raise(id: FarId) { const A = this.get(id); return A.going ??= this.build(A).catch(e => { A.going = null; throw e; }); }
  private async build(A: Land) {
    const { L, D } = A, g = this.g, st = g.stage, w = g.world, P = A.pack = new Pack(st, await loadModel(st, L.id + '.glb', null)); await rest();
    for (const [k, x, z, ry, s, lv, solid] of D.houses) { const y = heightAt(x, z), m = this.put(P, k, x, z, ry, { s, far: 300, y: y - .04, live: true }); A.homes.push({ m, level: lv, y: y - .04, t: 9, up: false, walls: () => this.walls(k, x, z, ry, s, y, solid) }); A.spots.push([x + Math.sin(ry) * 4.6, y + 2.6, z + Math.cos(ry) * 4.6]); } await rest();
    for (const [k, x, z, ry, s, solid] of D.props) { const y = heightAt(x, z); this.put(P, k, x, z, ry, { s, far: k === 'sunarch' || k === 'motherlotus' || k === 'icearch' ? 420 : 240, y: y - .04 }); this.walls(k, x, z, ry, s, y, solid); } await rest();
    D.spots.forEach(([x, z], i) => { const y = Math.max(heightAt(x, z), L.k === 3 ? waterLevel(x, z) - .2 : -99), m = this.put(P, D.gem, x, z, i * 1.7, { y: y - .05, live: true, far: 130, s: 1.1 }); A.gems.push({ m, p: V3(x, y, z), i, k: 1 }); });
    await this.plants(A); if (L.water) st.range(await w.water.still(L.water[0], L.water[1], L.water[2] + 2, L.water[3], L.k === 3 ? 110 : 22, rest), 0, 900); await rest();
    for (const d of D.folk) { const m = await loadModel(st, d.model + '.glb', null, d.dye); g.dressUp(m, 1); g.npcs.push(new Npc(d, new Humanoid(m), w.col)); await rest(); }
    A.on = true; this.show(A); await this.f.zoo.herds(L.id);
  }
  private walls(k: string, x: number, z: number, ry: number, s: number, y: number, r: number) {
    const c = this.g.world.col, sn = Math.sin(ry), cs = Math.cos(ry), at = (u: number, v: number): [number, number] => [x + u * cs + v * sn, z - u * sn + v * cs]; if (r > 0) { c.circle(x, z, r * (r > 3 ? 1 : s), y - 2, y + 9); return; } if (r < 0) { c.box(x, z, 2 * s, 1.1 * s, ry, y - 1, y + 2.4); return; }
    if (k === 'lodge_i') c.box(x, z, 3.3 * s, 2.75 * s, ry, y - 2, y + 7); else if (k === 'longhall') c.box(x, z, 4.6 * s, 6.6 * s, ry, y - 2, y + 9); else if (k === 'sunarch') for (const u of [-5.4, 5.4]) c.circle(...at(u * s, 0), 1.5, y - 2, y + 12); else if (k === 'icearch') for (const u of [-6.3, 6.3]) c.circle(...at(u * s, 0), 1.9, y - 2, y + 7);
    else if (k === 'stilthut') { const Y = y + 2.5 * s; c.circle(x, z, 2.9 * s, y - 3, y + 8); c.platform({ x, z, r: 7 * s, h: (a, b) => { const dx = a - x, dz = b - z, d = Math.hypot(dx, dz) / s; if (d < 4) return Y; const u = (dx * cs - dz * sn) / s, v = (dx * sn + dz * cs) / s; return Math.abs(u) < .9 && v > 3.6 && v < 6.6 ? lerp(Y, y + .1, clamp((v - 3.9) / 2.5)) : null; } }); }
  }
  /** The rocks of Elyndor carry moss. Here the same shapes carry sand, snow or mud. */
  private stone(name: string, k: number) { const P = this.g.world.packs.nature, id = `${name}:land${k}`; if (!P.proto.has(id)) { const p = P.proto.get(name)!, m = p.clone(id, null, true)!; m.makeGeometryUnique(); const v = new Float32Array(m.getVerticesData('color')!), n = v.length / m.getTotalVertices(), top = [[0, 0, 0], [.74, .52, .40], [.88, .90, .92], [.36, .42, .22]][k]; for (let i = 0; i < v.length; i += n) if (v[i + 1] > v[i] * 1.12 && v[i + 1] > v[i + 2] * 1.12) { const u = v[i + 1] * 1.25; for (let a = 0; a < 3; a++) v[i + a] = Math.min(1, top[a] * (.55 + u * .6)); } m.setVerticesData('color', v, false, n); m.sideOrientation = p.sideOrientation; m.setEnabled(false); P.proto.set(id, m); } return id; }
  private async plants(A: Land) {
    const { L, D } = A, g = this.g, w = g.world, P = A.pack!, r = rng(L.seed * 13), S = L.sites, busy = Object.entries(S).map(([k, q]) => [q[0], q[1], k === 'town' ? 29 : k === 'range' || k === 'lake' ? 22 : k === 'pads' ? 0 : 13] as const), used: [number, number, number][] = [...D.spots.map(q => [q[0], q[1], 2] as [number, number, number]), ...D.props.map(q => [q[1], q[2], 4] as [number, number, number])], any = (m = 14) => { for (; ;) { const a = r() * 6.283, d = Math.sqrt(r()) * 320, x = L.x + Math.cos(a) * d, z = L.z + Math.sin(a) * d; if (d < farR(L, a) - m) return [x, z] as const; } }, slope = (x: number, z: number) => Math.hypot(heightAt(x + 1.5, z) - heightAt(x - 1.5, z), heightAt(x, z + 1.5) - heightAt(x, z - 1.5)) / 3, free = (x: number, z: number, m: number) => !used.some(u => Math.hypot(u[0] - x, u[1] - z) < u[2] + m) && !busy.some(b => Math.hypot(b[0] - x, b[1] - z) < b[2] + m * .4) && groundAtXZ(x, z).path < .08 && ![0, 1, 2, 3, 4, 5, 6, 7].some(k => groundAtXZ(x + Math.cos(k * .785) * (m + .8), z + Math.sin(k * .785) * (m + .8)).path > .08), wet = (x: number, z: number) => waterLevel(x, z) - heightAt(x, z);
    const add = (n: number, m: number, ok: (x: number, z: number) => boolean, f: (x: number, z: number) => void, o: { r?: number; tries?: number } = {}) => { let c = 0; for (let i = 0; i < n * (o.tries ?? 12) && c < n; i++) { const [x, z] = any(); if (!free(x, z, m) || !ok(x, z)) continue; used.push([x, z, o.r ?? m]); f(x, z); c++; } }, B: Record<string, Put[]> = {}, one = (k: string, x: number, z: number, s: number, o: Partial<Put> = {}) => { (B[k] ??= []).push({ x, y: heightAt(x, z) - .06, z, s, ry: r() * 6.28, ...o }); }, solid = (x: number, z: number, q: number, h: number) => { const y = heightAt(x, z); w.col.circle(x, z, q, y - 2, y + h); };
    const lamps: Put[] = []; for (const q of L.roads) for (let i = 0; i < q.p.length - 1; i++) { const [a, b] = [q.p[i], q.p[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 18)); for (let k = 0; k < n; k++) { const u = (k + .5) / n, s = (k + i) % 2 ? 1 : -1, x = lerp(a[0], b[0], u) + (b[1] - a[1]) / l * s * (q.w + 1), z = lerp(a[1], b[1], u) - (b[0] - a[0]) / l * s * (q.w + 1); if (Math.hypot(x - S.town[0], z - S.town[1]) < 12) continue; const y = heightAt(x, z); lamps.push({ x, y: y - .05, z, ry: Math.atan2(-(b[0] - a[0]) * s, -(b[1] - a[1]) * s) + 1.57 }); this.lamps.push([x, y + 2.7, z, D.glow]); w.col.circle(x, z, .18, y - 1, y + 3); } } P.stamp(D.lamp, w.mats.prop, lamps, { cell: 90, far: 140 });
    await rest(); const T: Tree[] = [], tint: C3 = L.k === 1 ? [1.35, .86, .56] : L.k === 2 ? [1.05, 1.12, 1.25] : [.74, .86, .66];
    if (L.k === 1) {
      const [ox, oz] = S.oasis, palm = (x: number, z: number, s: number) => { one('palm', x, z, s); used.push([x, z, 2]); solid(x, z, .3 * s, 6); treeDots.push({ x, z, r: 2.4 * s, c: [.36, .56, .26] }); }; for (let i = 0; i < 90 && (B.palm?.length ?? 0) < 26; i++) { const a = r() * 6.283, d = 15 + r() * 12, x = ox + Math.cos(a) * d, z = oz + Math.sin(a) * d; if (wet(x, z) < -.3 && !used.some(u => Math.hypot(u[0] - x, u[1] - z) < 3.4) && groundAtXZ(x, z).path < .05) palm(x, z, .9 + r() * .5); } for (let i = 0; i < 10; i++) { const a = (i * 36 + 20) * Math.PI / 180, x = S.town[0] + Math.sin(a) * 30, z = S.town[1] + Math.cos(a) * 30; if (free(x, z, 1) || groundAtXZ(x, z).path < .05) palm(x, z, .9 + r() * .4); }
      add(26, 3, (x, z) => slope(x, z) < .5, (x, z) => palm(x, z, .75 + r() * .4)); add(120, 1.4, (x, z) => slope(x, z) < .6, (x, z) => { const s = .6 + r() * .8; one('cactus', x, z, s); solid(x, z, .32 * s, 3 * s); });
    } else if (L.k === 2) {
      add(300, 2.2, (x, z) => slope(x, z) < .85 && groundAtXZ(x, z).soil < .3, (x, z) => { const s = 1.3 + r() * 1.5, k = r(), c: C3 = k < .55 ? [.62, .74, .86] : k < .85 ? [.30, .48, .50] : [.80, .88, .96], y = heightAt(x, z); T.push({ kind: 'pine', x, y: y - .3, z, s, ry: r() * 6.28, c, bark: [.72, .72, .82] }); treeDots.push({ x, z, r: 1.5 * s, c }); w.col.circle(x, z, .42 * s, y - 3, y + 9 * s); });
      const spire = (x: number, z: number, s: number) => { one('icespire', x, z, s, { y: heightAt(x, z) - 1.2 * s, rx: (r() - .5) * .14 }); used.push([x, z, 1.6 * s]); solid(x, z, .95 * s, 7 * s); }; for (const [q, n, d] of [[S.crown, 9, 24], [S.lake, 7, 36], [S.cave, 5, 20]] as const) for (let i = 0; i < n; i++) { const a = i / n * 6.283 + .5, x = q[0] + Math.cos(a) * d, z = q[1] + Math.sin(a) * d; if (groundAtXZ(x, z).path < .05) spire(x, z, .7 + r() * .9); } add(46, 2.4, (x, z) => slope(x, z) < 1, (x, z) => spire(x, z, .4 + r() * .9));
    } else {
      const lv = L.water![3], pad = (x: number, z: number, s: number) => { (B.pad ??= []).push({ x, y: lv + .16, z, s, ry: r() * 6.28 }); used.push([x, z, 2.7 * s]); w.col.platform({ x, z, r: 2.8 * s, h: (a, b) => (Math.hypot(a - x, b - z) < 2.7 * s ? lv + .30 : null) }); }; for (let i = 0; i < 260 && (B.pad?.length ?? 0) < 34; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 32, x = S.pads[0] + Math.cos(a) * d, z = S.pads[1] + Math.sin(a) * d, s = .7 + r() * .8; if (wet(x, z) > .35 && !used.some(u => Math.hypot(u[0] - x, u[1] - z) < u[2] + 2.7 * s + .3)) pad(x, z, s); }
      add(34, 3.4, (x, z) => wet(x, z) > .5, (x, z) => pad(x, z, .5 + r() * .8)); add(190, 1.2, (x, z) => wet(x, z) > .3, (x, z) => one('lotus', x, z, .8 + r() * .9, { y: lv, c: r() < .5 ? [1, .78, .95] : [1.05, 1, .8] }), { tries: 14 }); add(420, 1, (x, z) => { const d = wet(x, z); return d > -.3 && d < .9; }, (x, z) => one('reeds', x, z, .8 + r() * .7), { tries: 26 });
      add(190, 3.6, (x, z) => { const d = wet(x, z); return d < 1.1 && slope(x, z) < .8; }, (x, z) => { const s = .95 + r() * .65, y = heightAt(x, z), a = r() * 6.28, c: C3 = [[.30, .52, .34], [.24, .46, .38], [.46, .58, .28], [.62, .40, .62]][r() < .1 ? 3 : (r() * 3) | 0] as C3; one('mangroot', x, z, s, { ry: a }); (B.crown ??= []).push({ x: x + (.5 * Math.cos(a)) * s, y: y + (6.4 - 5.6) * s, z: z - (.5 * Math.sin(a)) * s, s: s * 1.15, ry: a, c }); treeDots.push({ x, z, r: 3 * s, c }); w.col.circle(x, z, 1.15 * s, y - 2, y + 7 * s); });
    }
    await rest(); if (T.length) grove(g.stage, w.packs.trees, T, w.mats.leaf, w.mats.prop, { tile: 76, near: 70 }); await rest(); if (B.crown) w.packs.trees.stamp('leaves_oak', w.mats.leaf, B.crown, { cell: 80, far: 330 }); for (const [k, far] of [['palm', 260], ['cactus', 130], ['icespire', 330], ['pad', 170], ['lotus', 110], ['reeds', 120], ['mangroot', 280]] as const) if (B[k]) { P.stamp(k, k === 'reeds' || k === 'lotus' ? w.mats.wave : w.mats.prop, B[k], { cell: 80, far, cast: k !== 'lotus' && k !== 'reeds' }); await rest(); }
    const N: Put[][] = [[], [], []]; add(L.k === 3 ? 60 : 110, 1.4, (x, z) => wet(x, z) < .3, (x, z) => { const s = .6 + r() * 2.4, y = heightAt(x, z); N[(r() * 3) | 0].push({ x, y, z, s, ry: r() * 6.28, rx: r() * .4, c: tint }); if (s > .8) w.col.circle(x, z, s * .85, y - 2, y + s * .8); }); N.forEach((p, i) => w.packs.nature.stamp(this.stone('rock' + i, L.k), w.mats.prop, p, { cell: 110, far: 240 }));
    const E: Put[][] = [[], [], [], []], hole = S.gate; for (let i = 0; i < 116; i++) { const a = i / 116 * 6.283 + r() * .03, d = farR(L, a) - 1 + r() * 3, x = L.x + Math.cos(a) * d, z = L.z + Math.sin(a) * d; if (Math.hypot(x - hole[0], z - hole[1]) < 26) continue; E[(r() * 4) | 0].push({ x, y: heightAt(L.x + Math.cos(a) * (d - 10), L.z + Math.sin(a) * (d - 10)) - 9 - r() * 5, z, s: 1.4 + r() * .7, ry: Math.PI / 2 - a + (r() - .5) * .6, c: tint }); } E.forEach((p, i) => w.packs.nature.stamp(this.stone('cliff' + i, L.k), w.mats.prop, p, { cell: 200, far: 900 })); await rest();
  }
  // ---------------------------------------------------------------- state
  sync() { for (const A of this.lands) if (A.on) { for (const h of A.homes) h.t = 9; this.show(A); } }
  private show(A: Land) { const l = tradeLevel(this.s, A.L.id); for (const h of A.homes) { h.up = h.level <= l; h.m.isVisible = h.up; h.m.position.y = h.y; h.m.computeWorldMatrix(true); if (h.up) { h.walls?.(); h.walls = null; } } }
  /** A load has arrived: the town may raise another house. */
  grown(id: FarId) { const A = this.get(id); if (!A.on) return; const l = tradeLevel(this.s, id); for (const h of A.homes) if (h.level <= l && !h.up) { h.up = true; h.t = 0; h.m.isVisible = true; h.walls?.(); h.walls = null; } }
  free(id: FarId, i: number) { return this.s.took[id + i] !== this.f.s.day; }
  offers(p: Vector3, add: Add) { const L = farAt(p.x, p.z, 0); if (!L) return; const A = this.get(L.id); if (!A.on) return; for (const q of A.gems) if (this.free(L.id, q.i) && Math.hypot(p.x - q.p.x, p.z - q.p.z) < 2.8 && Math.abs(p.y - q.p.y) < 3) add(.4, t('far.take', { name: t('far.gem.' + L.id) }), () => { if (!pick(this.s, L.id, q.i, this.f.s.day)) return; const g = this.g; g.adv.reach(.6); g.audio.play('gem', q.p); this.f.hearts(q.p.add(V3(0, 1.2, 0)), 22, A.D.glow); g.ui.toast(t('far.got', { name: t('far.gem.' + L.id) }), t('far.count', { n: this.s.stones[L.id], of: STONE_MAX })); void g.saveTo('auto', true); }); }
  marks() { const o: { x: number; z: number; k: string }[] = []; if (!this.on || !this.f.past()) return o; for (const S of SPANS) o.push({ x: S.P[0].x, z: S.P[0].z, k: 'leaf' }); const p = this.g.player.pos, L = farAt(p.x, p.z, 0); if (L) this.get(L.id).D.spots.forEach(([x, z], i) => { if (this.free(L.id, i)) o.push({ x, z, k: 'gem' }); }); return o; }
  // ---------------------------------------------------------------- frame
  update(dt: number, eye: Vector3, sky: boolean) {
    if (!this.on) return; const g = this.g, P = g.player, p = P.state === 'riding' ? g.dragon.pos : P.pos; let k = 0, best: Land | null = null;
    if (!sky) for (const A of this.lands) { const d = Math.hypot(eye.x - A.L.x, eye.z - A.L.z); if (d < NEAR && !A.going) void this.raise(A.L.id).catch(e => console.error(e)); if (d < 420) { best = A; k = 1 - smooth(250, 400, d); } }
    G.clime[0] += ((best?.L.k ?? 0) - G.clime[0]) * (best ? 1 : 0); G.clime[1] += (k - G.clime[1]) * damp(1.2, dt); if (sky) return;
    if (G.night > .2) { const n = G.night; this.lamps.map(q => [(eye.x - q[0]) ** 2 + (eye.y - q[1]) ** 2 + (eye.z - q[2]) ** 2, q] as const).filter(q => q[0] < 45 * 45).sort((a, b) => a[0] - b[0]).slice(0, 4).forEach(([, q]) => g.world.ambient.lights.push({ p: V3(q[0], q[1], q[2]), r: 11, c: q[3].map(v => v * n * .6) })); }
    if (!best || !best.on) return; const { L, D } = best, fx = g.world.fx, id = L.id;
    if (!this.s.seen.includes(id) && farAt(p.x, p.z, 0) === L && P.state !== 'riding' && p.y < heightAt(p.x, p.z) + 8) { this.s.seen.push(id); g.adv.say(t(`regions.${id}.name`), t('far.welcome.' + id), 'gift'); this.f.pay(10); void g.saveTo('auto', true); }
    for (const h of best.homes) if (h.t < 2.4) { h.t += dt; const q = 1 - Math.pow(1 - clamp(h.t / 2.4), 3); h.m.position.y = h.y - 8 * (1 - q); if (R() < dt * 30) g.dust(V3(h.m.position.x + (R() - .5) * 7, h.y, h.m.position.z + (R() - .5) * 7), 2, 2); }
    for (const q of best.gems) { const on = this.free(id, q.i); q.k += ((on ? 1 : .3) - q.k) * damp(3, dt); q.m.scaling.setAll(1.1 * q.k); if (on && Vector3.DistanceSquared(eye, q.p) < 70 * 70) { const u = .7 + .3 * Math.sin(G.time * 2 + q.i); fx.sprite(q.p.x, q.p.y + 1.1, q.p.z, 1.6, D.glow, .32 * u, Spr.Puff, 1); if (R() < dt * 2.5) fx.emit({ p: q.p.add(V3((R() - .5) * 1.2, .8 + R(), (R() - .5) * 1.2)), v: V3(0, .5, 0), life: 1.8, s0: .07, s1: .01, c: D.glow, add: 1, spr: Spr.Spark, turb: 1 }); } }
    // what is in the air: blown sand, slow snow, little lights over the water
    const n = L.k === 1 ? 9 : L.k === 2 ? 26 : 5 + 14 * G.night; for (let i = Math.floor(n * dt + R()); i > 0; i--) { const a = R() * 6.28, d = 3 + R() * 17, x = eye.x + Math.cos(a) * d, z = eye.z + Math.sin(a) * d, y = Math.max(heightAt(x, z), eye.y - 6); if (L.k === 1) fx.emit({ p: V3(x, y + .2 + R() * 1.4, z), v: V3(2.4 + R() * 2, .1, 1), life: 2.2, s0: .3, s1: 1, c: [.95, .74, .46], a: .10, spr: Spr.Puff }); else if (L.k === 2) fx.emit({ p: V3(x, eye.y + 4 + R() * 5, z), v: V3(.5, -1.1 - R() * .5, .3), life: 6, s0: .045, s1: .045, c: [1, 1.05, 1.15], a: .85, spr: Spr.Puff, turb: .8 }); else fx.emit({ p: V3(x, y + .5 + R() * 3, z), v: V3((R() - .5) * .5, .12, (R() - .5) * .5), life: 4, s0: .05, s1: .05, c: R() < .5 ? [1.4, 2, .8] : [1.6, 1.2, 2.2], a: .9, add: 1, spr: Spr.Spark, turb: 1.2 }); }
  }
}
/** Middle of every land, for whoever needs all of them. */
export const landMid = (id: FarId) => { const l = farOf(id); return V3(l.x, 0, l.z); };
export { LAND_IDS };
