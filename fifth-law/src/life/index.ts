import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Frontier } from '../frontier';
import { CAMPS, ENDS, LIFE, TRAIL } from '../data/life';
import { type Life as State, newLife, passLife, rollWeek } from '../quests/life';
import type { Add, Goals, Task } from '../town/settlement';
import type { Family } from '../data/spells';
import { Pack } from '../world/instances';
import { loadModel } from '../core/assets';
import { brookLine, heightAt, POND } from '../world/layout';
import { later } from '../world/vegetation';
import { G } from '../rendering/globals';
import { clamp, lerp } from '../core/math';
import { Atelier, BAY } from './atelier';
import { Bower } from './bower';
import { Crows } from './crows';
import { Herd } from './herd';
import { Mail } from './mail';
import { Port } from './port';
import { Beavers, Otters } from './shore';
import { Trek } from './trek';
type Tint = readonly [number, number, number];
/** The quiet life around the town. Every part minds its own place and rests when nobody is near. */
export class Life {
  pack!: Pack; on = false; crows = new Crows(this); otters = new Otters(this); bower = new Bower(this); beavers = new Beavers(this); herd = new Herd(this); trek = new Trek(this); atelier = new Atelier(this); port = new Port(this); mail = new Mail(this);
  constructor(public f: Frontier) {}
  static reserve() {
    const L = LIFE, S = (x: number, z: number, r: number, on = false) => later.push({ x, z, r, on }); S(L.crows.x, L.crows.z, 1.8, true); S(L.mail.x, L.mail.z, 1.4); S(L.bower.x, L.bower.z, 3.4, true); S(L.atelier.x, L.atelier.z, 7, true); S(BAY.x, BAY.z, BAY.r, true); S(L.trek.x, L.trek.z, 3.2, true); S(L.hut.x, L.hut.z, 3.6, true); S(L.jetty.x - 1, L.jetty.z, 3); S(L.otter.x, L.otter.z, 3, true); S(POND.x, POND.z, POND.r + 2); S(L.lodge.x, L.lodge.z, 3);
    for (const p of brookLine()) S(p[0], p[1], p[3] + 2); for (const c of [...CAMPS, ...ENDS.map(e => [e.x, e.z] as const)]) S(c[0], c[1], 4.6, true); for (let i = 0; i < TRAIL.length - 1; i++) { const [a, b] = [TRAIL[i], TRAIL[i + 1]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7); for (let k = 0; k < n; k++) S(lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n), 7.5); }
  }
  get g() { return this.f.g; } get c() { return this.f.settle; } get s(): State { return this.f.s.life ??= newLife(this.f.s.day); } get day() { return this.f.s.day; }
  get open() { return this.on && this.f.past(); }
  async load() { const st = this.g.stage; this.pack = new Pack(st, await loadModel(st, 'life.glb', null)); if (this.g.adv.house) this.g.adv.house.more = this.pack; for (const m of this.parts) { await m.load(); await new Promise(r => setTimeout(r, 0)); } this.on = true; }
  private get parts() { return [this.crows, this.otters, this.bower, this.beavers, this.herd, this.trek, this.atelier, this.port, this.mail]; }
  sync() { if (!this.on) return; for (const m of this.parts) m.sync(); }
  /** One thing from the pack, standing on the ground. */
  put(name: string, x: number, z: number, ry = 0, o: { y?: number; s?: number; far?: number; cast?: boolean; live?: boolean; pack?: Pack; wave?: boolean } = {}): Mesh { const w = this.g.world, m = (o.pack ?? this.pack).clone(name, o.wave ? w.mats.wave : w.mats.prop); m.position.set(x, o.y ?? heightAt(x, z) - .03, z); m.rotation.y = ry; if (o.s) m.scaling.setAll(o.s); if (o.cast !== false) w.stage.cast(m); w.stage.range(m, 0, o.far ?? 150); if (o.live) m.computeWorldMatrix(true); else m.freezeWorldMatrix(); return m; }
  drop(m: Mesh | null) { if (!m) return; this.g.world.stage.uncast(m); m.dispose(); }
  /** The same shape in another colour, made once. */
  tinted(name: string, key: string, c: Tint) { return this.tintedOf(this.pack, name, key, c); }
  tintedOf(P: Pack, name: string, key: string, c: Tint) { const id = `${name}:${key}`; if (!P.proto.has(id)) { const p = P.proto.get(name)!, m = p.clone(id, null, true)!; m.makeGeometryUnique(); const v = new Float32Array(m.getVerticesData(VertexBuffer.ColorKind)!), n = v.length / m.getTotalVertices(); for (let i = 0; i < v.length; i += n) for (let a = 0; a < 3; a++) v[i + a] *= c[a]; m.setVerticesData(VertexBuffer.ColorKind, v, false, n); m.sideOrientation = p.sideOrientation; m.setEnabled(false); P.proto.set(id, m); } return id; }
  dist(x: number, z: number) { const p = this.g.player.pos; return Math.hypot(p.x - x, p.z - z); }
  get foot() { const P = this.g.player; return P.state === 'foot' && !this.f.away(); }
  pass(h: number) { if (!this.on) return; if (passLife(this.s, h)) this.beavers.full(); rollWeek(this.s, this.day); }
  // ---------------------------------------------------------------- shared with the town
  goals(): Goals[] { return this.open ? [...this.bower.goals(), ...this.trek.goals()] : []; }
  touched(kind: string, i: number) { if (kind === 'bower') this.bower.found(i); else if (kind === 'trek') this.trek.found(i); else return false; return true; }
  tasks(): Task[] { return this.open ? [this.trek.task(), this.beavers.task(), this.otters.task(), this.bower.task(), this.herd.task(), this.crows.task()].filter((x): x is Task => !!x) : []; }
  marks() { const o: { x: number; z: number; k: string }[] = []; if (!this.open) return o; const s = this.s, L = LIFE, add = (p: { x: number; z: number }, k: string) => o.push({ x: p.x, z: p.z, k }); add(L.crows, 'air'); add(L.bower, 'gem'); add(L.otter, 'water'); add(POND, 'leaf'); add(L.atelier, 'dragon'); add(L.trek, 'flag'); if (this.port.here) add(L.berth, 'ship'); if (s.mail.box.length) add(L.mail, 'quest'); const h = this.herd.mark; if (h) add(h, 'horse'); const q = this.trek.mark; if (q) add(q, 'medal'); return o; }
  offers(p: Vector3, add: Add) { if (!this.open) return; for (const m of this.parts) m.offers(p, add); }
  hit(f: Family | string, p: Vector3, r: number) { if (!this.open) return; this.crows.hit(p, r); this.herd.hit(p, r); void f; }
  /** Animals that owe the founder a kindness and could come along. */
  get friends(): ['otter' | 'beaver' | 'giant', Vector3][] { const o: ['otter' | 'beaver' | 'giant', Vector3][] = this.herd.close.map(q => ['giant', q] as ['giant', Vector3]), a = this.otters.lead1, b = this.beavers.elder; if (a) o.push(['otter', a]); if (b) o.push(['beaver', b]); return o; }
  /** Doors, portals and rides end whatever is held in the hands. */
  interrupt() { this.beavers.letGo(); }
  update(dt: number, eye: Vector3, sky: boolean) { if (!this.on) return; const open = this.open; for (const m of this.parts) m.update(dt, eye, sky, open); void G; void clamp; }
}
