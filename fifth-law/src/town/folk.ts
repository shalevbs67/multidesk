import type { Frontier } from '../frontier';
import type { Dye, Stranger } from '../data/settle';
import { Humanoid, pose } from '../characters/humanoid';
import { Npc } from '../characters/npc';
import { loadModel, type Model } from '../core/assets';
import { G } from '../rendering/globals';
import { V3 } from '../core/math';
type Body = { n: Npc; woman: boolean; key: string; dye: string; paint: (d: Dye) => void; used: number };
/** Changes the cloth of a body that is already in the scene. Skin and hair keep their colours. */
function dyer(m: Model) {
  const L = [...m.meshes, ...m.lows].map(x => { x.makeGeometryUnique(); return { x, c: new Float32Array(x.getVerticesData('color')!), k: x.getVerticesData('uv2') }; });
  return (d: Dye) => { for (const { x, c, k } of L) { const n = c.length / x.getTotalVertices(), o = new Float32Array(c); if (k) for (let i = 0; i < k.length / 2; i++) if (k[i * 2 + 1] > .55) for (let j = 0; j < 3; j++) o[i * n + j] = Math.min(1, c[i * n + j] * d[j]); x.setVerticesData('color', o, false, n); const ink = m.inks.find(q => q.name === x.name + '_ink'); if (ink) x.geometry!.applyToMesh(ink); } };
}
/** A few bodies shared by every stranger, guest and newcomer. Whoever is near the founder gets one; a body far out of sight may be handed on. */
export class Folk {
  private all: Body[] = [];
  constructor(private f: Frontier) {}
  async load() { const g = this.f.g; for (let i = 0; i < 6; i++) { const woman = i % 2 === 1, m = await loadModel(g.stage, woman ? 'villager_b.glb' : 'villager_a.glb', null); g.dressUp(m, 1); const n = new Npc({ id: 'stranger' + i, x: 0, z: 0, face: 0, idle: i % 3, quiet: true }, new Humanoid(m), g.world.col); n.out = false; g.npcs.push(n); this.all.push({ n, woman, key: '', dye: '', paint: dyer(m), used: 0 }); } }
  get(key: string) { return this.all.find(b => b.key === key)?.n ?? null; }
  /** The body of this person, placed at the given spot when it has just been taken. weak: residents, who give way to anyone with a story. */
  who(key: string, p: Stranger, x: number, z: number, face = 0, weak = false): Npc | null {
    const old = this.all.find(b => b.key === key); if (old) { old.used = G.time; return old.n; } const eye = this.f.g.player.pos, L = this.all.filter(b => b.woman === p.woman), far = (b: Body) => Math.hypot(b.n.pos.x - eye.x, b.n.pos.z - eye.z);
    const b = L.find(q => !q.key) ?? (weak ? undefined : L.filter(q => q.key.startsWith('~') || (q.key.startsWith('visit') && !key.startsWith('visit')) || far(q) > 90).sort((a, c) => far(c) - far(a))[0]); if (!b) return null;
    const n = b.n, d = p.dye.join(); if (b.dye !== d) { b.paint(p.dye); b.dye = d; } b.key = key; b.used = G.time; n.post = n.seat = null; n.body.overlay = null; n.talking = false; n.pos.set(x, this.f.g.world.col.ground(x, z, 60, 0), z); n.def.x = x; n.def.z = z; n.def.face = n.yaw = face; n.away = true; n.there = false; n.speed = 0; n.post = { x, z, face }; n.out = true; return n;
  }
  free(key: string) { const b = this.all.find(q => q.key === key); if (!b) return; b.key = ''; b.n.out = false; b.n.post = b.n.seat = null; b.n.talking = false; if (b.n.body.overlay) b.n.body.overlay = null; b.n.body.model.root.setEnabled(false); }
  clear(prefix = '') { for (const b of this.all) if (b.key && b.key.startsWith(prefix)) this.free(b.key); }
}
/** Small performances for people with a story. k is time in seconds. */
export const ACT = {
  argue: (k: number, s: number) => { const u = Math.sin(k * 3.1 + s), v = Math.max(0, Math.sin(k * 1.3 + s * 2)); return pose({ sx: .10 + .08 * v, sy: .16 * u * v, hz: .03 * v, nx: .04, ny: .10 * u, aRsw: .5 + .9 * v, aRab: .24 + .1 * u, aRel: 1.1 - .5 * v, wR: .3 * u, cR: .4, aLsw: .25, aLab: .30, aLel: .6 + .4 * (1 - v), cL: .9, fLz: .14, fRz: -.12, brow: -1 }); },
  sulk: () => pose({ sx: .10, nx: .32, hy: -.02, iL: 1, iR: 1, Lx: -.10, Rx: -.10, Ly: -.02, Ry: .02, Lz: .22, Rz: .25, uL: 1, uR: 1, cL: 1, cR: 1, fLz: .06, fRz: -.04, brow: .9 }),
  think: (k: number) => pose({ sx: .04, nx: .10 + .04 * Math.sin(k * .8), ny: .12 * Math.sin(k * .5), aLsw: .55, aLab: .05, aLel: 1.5, cL: .8, aRsw: .95, aRab: .02, aRel: 2.1, cR: .7, fLz: .05, fRz: -.05, brow: -.3 }),
  cheer: (k: number, s: number) => { const u = Math.abs(Math.sin(k * 4.4 + s)); return pose({ hy: -.03 + .06 * u, sx: -.08, nx: -.14, aLsw: 2.5 + .3 * u, aRsw: 2.5 + .3 * u, aLab: .35, aRab: .35, aLel: .35, aRel: .35, cL: .5, cR: .5, fLx: .1, fRx: .1, brow: .5 }); },
  hammer: (k: number) => { const c = (k / .85) % 1, u = c < .5 ? c * 2 : Math.max(0, 1 - (c - .5) / .14), d = 1 - u; return pose({ hy: -.05, sx: .18 + .12 * d, sy: -.24 * u, nx: .16, aRsw: .9 + 1.3 * u, aRab: .22, aRel: .55 + 1.1 * u, wR: -.9 * d + .3 * u, aLsw: .7, aLab: .16, aLel: .8, cR: 1.7, cL: 1.3, fLz: .2, fRz: -.18, fLx: .15, fRx: .15 }); },
  dig: (k: number) => { const c = k % 1, u = c < .55 ? Math.sin(c / .55 * Math.PI / 2) : Math.max(0, 1 - (c - .55) / .13), d = 1 - u; return pose({ hy: -.06 - .05 * d, hz: .04 * d, sx: -.10 * u + .42 * d, sy: -.30 * u + .10 * d, nx: .10, aRsw: .75 + 1.75 * u, aRab: .16, aRel: .35 + .85 * u, wR: -.5 * d, aLsw: .85 + 1.35 * u, aLab: .05, aLel: .45 + .8 * u, cR: 1.7, cL: 1.7, fLz: .26, fRz: -.22, fLx: .14, fRx: .14, brow: -.5 }); },
  carry: (k: number) => pose({ sx: -.06, iL: 1, iR: 1, Lx: .16, Rx: .16, Ly: -.10 + .01 * Math.sin(k * 9), Ry: -.10 + .01 * Math.sin(k * 9), Lz: .30, Rz: .30, uL: 1, uR: 1, cL: .9, cR: .9 }),
  ride: () => pose({ sx: .10, nx: .02, iL: 1, iR: 1, Lx: .12, Rx: .12, Ly: -.12, Ry: -.12, Lz: .34, Rz: .34, uL: 1, uR: 1, cL: 1, cR: 1 }),
};
export const at = V3;
