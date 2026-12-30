import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture';
import { Constants } from '@babylonjs/core/Engines/constants';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Estate } from './index';
import { SHAPES, STREETS } from '../data/land';
import type { Circle } from '../world/collision';
import { heightAt, inLand, outLand, ROADS } from '../world/layout';
import { waterLevel } from '../characters/player';
import { G } from '../rendering/globals';
import { t } from '../localization/he';
const COL = 2, ROW = 8, CW = 256, CH = 78;
interface Sign { n: number; x: number; z: number; ry: number }
/** Names the founder gave to streets, on carved signs. One small picture holds all the lettering. */
export class Signs {
  private L: { m: Mesh; face: Mesh; w: Circle }[] = []; private mat: StandardMaterial | null = null; private tex: RawTexture | null = null; private key = ''; private at = ''; private places = new Map<number, Sign | null>(); private wait = 0;
  constructor(private e: Estate) {}
  private get s() { return this.e.s; }
  private get used() { return new Set([...this.s.areas.map(a => a.street), ...Object.values(this.s.names)]); }
  /** The first name nobody has used yet. */
  next() { const U = this.used; for (let i = 0; i < STREETS; i++) if (!U.has(i)) return i; return -1; }
  /** A dry, open spot beside one of the old roads. */
  private beside(r: number): Sign | null { const old = this.places.get(r); if (old !== undefined) return old; const { p, w } = ROADS[r], col = this.e.g.world.col, W = this.e.g.world.veg.wild(); let out: Sign | null = null; for (let i = 0; i < p.length - 1 && !out; i++) for (const k of [.5, .3, .7, .15, .85]) for (const s of [1, -1]) { if (out) break; const [a, b] = [p[i], p[i + 1]], yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), x = a[0] + (b[0] - a[0]) * k + Math.cos(yaw) * (w + 1.1) * s, z = a[1] + (b[1] - a[1]) * k - Math.sin(yaw) * (w + 1.1) * s, h = heightAt(x, z); if (Math.hypot(x, z) < 18 || waterLevel(x, z) > h - .3 || col.blocks(x, z, 1.4, h + .2, h + 3, new Set()) || col.blocks(x - Math.cos(yaw) * s, z + Math.sin(yaw) * s, .9, h + 1.6, h + 3, W)) continue; out = { n: 0, x, z, ry: s > 0 ? yaw + Math.PI : yaw }; } this.places.set(r, out); return out; }
  private list(): Sign[] { const o: Sign[] = []; for (const a of this.s.areas) { if (a.street < 0) continue; const S = SHAPES[a.kind], r = a.road[0], u0 = r ? Math.sign(inLand(a, r[0], r[1])[0]) || 1 : 1, v = S.lane[S.steps - 1] - 2.3, [x, z] = outLand(a, u0 * (S.hu - .2), v); o.push({ n: a.street, x, z, ry: a.ry + (u0 > 0 ? Math.PI : 0) }); } for (const [k, n] of Object.entries(this.s.names)) { const q = ROADS[+k] && this.beside(+k); if (q && n >= 0) o.push({ ...q, n }); } return o.slice(0, COL * ROW); }
  sync() {
    const L = this.list(), key = JSON.stringify([L, this.s.areas.map(a => a.state)]); if (key === this.key) return; this.key = key; const w = this.e.g.world; for (const q of this.L) { this.e.f.life.drop(q.m); this.e.f.life.drop(q.face); w.col.remove(q.w); } this.L = []; if (!L.length) return; this.paint(L.map(q => q.n));
    L.forEach((q, i) => { const m = this.e.f.life.put('l_sign', q.x, q.z, q.ry, { pack: this.e.pack, far: 110 }), face = this.face(i); face.position.copyFrom(m.position); face.rotation.y = q.ry; w.stage.range(face, 0, 80, m); face.freezeWorldMatrix(); this.L.push({ m, face, w: w.col.circle(q.x, q.z, .22) }); });
  }
  /** The letters. Drawn here, so that every name can be changed at any time. */
  private paint(N: number[]) {
    const c = document.createElement('canvas'), W = c.width = CW * COL, H = c.height = CH * ROW, g = c.getContext('2d', { willReadFrequently: true })!; g.fillStyle = '#2b447e'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; N.forEach((n, i) => { const s = t(`land.street.s${n}`); let f = 46; do { g.font = `700 ${f}px Heebo,sans-serif`; f -= 2; } while (g.measureText(s).width > CW - 26 && f > 14); g.fillStyle = '#ffeec4'; g.fillText(s, (i % COL + .5) * CW, (Math.floor(i / COL) + .5) * CH + 3); });
    const d = new Uint8Array(g.getImageData(0, 0, W, H).data.buffer), sc = this.e.g.stage.scene; this.tex?.dispose(); this.tex = new RawTexture(d, W, H, Constants.TEXTUREFORMAT_RGBA, sc, true, false, Constants.TEXTURE_TRILINEAR_SAMPLINGMODE); this.tex.anisotropicFilteringLevel = 8; if (!this.mat) { this.mat = new StandardMaterial('street', sc); this.mat.disableLighting = true; this.mat.backFaceCulling = true; this.mat.specularColor.set(0, 0, 0); this.mat.fogEnabled = false; } this.mat.emissiveTexture = this.tex; this.mat.emissiveColor.set(0, 0, 0);
  }
  private face(i: number) {
    const m = new Mesh('street' + i, this.e.g.stage.scene), v = new VertexData(), x = .98, y = 1.86, a = .70, b = .205, u0 = (i % COL) / COL + .004, u1 = (i % COL + 1) / COL - .004, v0 = Math.floor(i / COL) / ROW + .003, v1 = (Math.floor(i / COL) + 1) / ROW - .003, P: number[] = [], U: number[] = [], N: number[] = []; for (const s of [1, -1]) { for (const [p, q] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { P.push(x + p * a * s, y + q * b, .041 * s); U.push(p > 0 ? u1 : u0, q > 0 ? v0 : v1); N.push(0, 0, s); } }
    v.positions = P; v.normals = N; v.uvs = U; v.indices = [0, 2, 1, 0, 3, 2, 4, 6, 5, 4, 7, 6]; v.applyToMesh(m); m.material = this.mat; m.isPickable = false; return m;
  }
  /** One of the names. Those in use elsewhere cannot be taken twice. */
  async pick(now: number): Promise<number | null> { const U = this.used, id = await this.e.g.ui.choose(t('land.rename'), t('land.renameSub'), Array.from({ length: STREETS }, (_, i) => ({ id: String(i), icon: 'map', name: t(`land.street.s${i}`), tag: i === now ? t('crew.now') : U.has(i) ? t('land.usedName') : '', on: i === now, off: U.has(i) && i !== now })), t('crew.back')); return id === null ? null : +id; }
  async menu(): Promise<boolean> {
    for (; ;) { const s = this.s, id = await this.e.g.ui.choose(t('land.menu.names'), t('land.namesSub'), [...s.areas.map(a => ({ id: 'a' + a.id, icon: 'plan', name: this.e.name(a), desc: t(`land.zone.${a.zone}.name`) })), ...ROADS.map((_, i) => ({ id: 'r' + i, icon: 'map', name: s.names[i] >= 0 ? t(`land.street.s${s.names[i]}`) : t('land.noName'), desc: t(`land.road.r${i}`), off: !this.beside(i) }))], t('crew.back')); if (!id) return false; const n = +id.slice(1), a = id[0] === 'a' ? s.areas.find(q => q.id === n) : null, k = await this.pick(a ? a.street : s.names[n] ?? -1); if (k === null) continue; if (a) a.street = k; else s.names[n] = k; this.sync(); this.e.g.audio.play('hammer'); this.e.save(); }
  }
  /** The name of the street under these feet. */
  here(p: Vector3): string { for (const a of this.s.areas) { if (a.street < 0 || a.state !== 'ready') continue; const S = SHAPES[a.kind], [u, v] = inLand(a, p.x, p.z); if (Math.abs(u) < S.hu && Math.abs(v) < S.hv) return t(`land.street.s${a.street}`); } for (const [k, n] of Object.entries(this.s.names)) { const L = ROADS[+k]?.p; if (!L || n < 0) continue; for (let i = 0; i < L.length - 1; i++) { const [ax, az] = L[i], dx = L[i + 1][0] - ax, dz = L[i + 1][1] - az, q = Math.max(0, Math.min(1, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz))); if (Math.hypot(p.x - ax - dx * q, p.z - az - dz * q) < 3) return t(`land.street.s${n}`); } } return ''; }
  update(eye: Vector3) {
    void eye; if (this.mat) { const k = .92 - .55 * G.night; this.mat.emissiveTexture!.level = k; } if ((this.wait -= 1) > 0) return; this.wait = 25; const P = this.e.g.player; if (P.state !== 'foot' && P.state !== 'carried') return; const n = this.here(P.pos); if (n && n !== this.at && this.e.f.ready('street:' + n, 90)) this.e.g.ui.toast(n, undefined, true); if (n) this.at = n;
  }
}
