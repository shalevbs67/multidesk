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
  async load() { const g = this.f.g; for (let i = 0; i < 11; i++) { const woman = i % 2 === 1 || i === 10, m = await loadModel(g.stage, woman ? 'villager_b.glb' : 'villager_a.glb', null); g.dressUp(m, 1); const n = new Npc({ id: 'stranger' + i, x: 0, z: 0, face: 0, idle: i % 3, quiet: true }, new Humanoid(m), g.world.col); n.out = false; g.npcs.push(n); this.all.push({ n, woman, key: '', dye: '', paint: dyer(m), used: 0 }); } }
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
  write: (k: number) => { const u = Math.sin(k * 7), look = Math.max(0, Math.sin(k * .5)); return pose({ sx: .10, nx: .34 - .34 * look, ny: .3 * look * Math.sin(k * .9), aLsw: 1.0, aLab: .12, aLel: 1.15, cL: 1.2, iR: 1, Rx: .10 + .03 * u, Ry: -.02 + .015 * Math.sin(k * 11), Rz: .34, uR: .6, cR: 1.5, fLz: .06, fRz: -.05 }); },
  pour: (k: number) => { const u = .5 + .5 * Math.sin(k * .9); return pose({ hy: -.04 - .03 * u, sx: .22 + .12 * u, sy: .16 * Math.sin(k * .45), nx: .22, aRsw: 1.05 + .15 * u, aRab: .12, aRel: .4, wR: .5 * u, cR: 1.7, aLsw: .8, aLab: .06, aLel: .9, cL: 1.2, fLz: .18, fRz: -.14, fLx: .1, fRx: .1 }); },
  saw: (k: number) => { const u = Math.sin(k * 5.2); return pose({ hy: -.09, hz: .02, sx: .42, sy: .14 * u, nx: .10, aRsw: .75 - .42 * u, aRab: .10, aRel: .85 + .42 * u, cR: 1.7, aLsw: .95, aLab: .16, aLel: .35, cL: .7, fLz: .28, fRz: -.24, fLx: .16, fRx: .16 }); },
  stir: (k: number) => { const a = k * 3.4; return pose({ sx: .14, nx: .28, iR: 1, Rx: .07 + .08 * Math.cos(a), Ry: -.22, Rz: .36 + .08 * Math.sin(a), uR: 1, cR: 1.6, aLsw: .3, aLab: .32, aLel: 1.2, cL: .8, fLz: .1, fRz: -.08 }); },
  sew: (k: number) => { const c = (k * .8) % 1, u = c < .6 ? c / .6 : 1 - (c - .6) / .4; return pose({ sx: .12, nx: .40, iL: 1, iR: 1, Lx: .08, Ly: -.10, Lz: .30, Rx: .06 + .20 * u, Ry: -.10 + .16 * u, Rz: .32 - .04 * u, uL: .8, uR: .8, cL: 1.4, cR: 1.5, fLz: .06, fRz: -.05 }); },
  talk: (k: number, s: number) => { const u = Math.sin(k * 1.7 + s), v = Math.max(0, Math.sin(k * .8 + s * 2)); return pose({ sy: .08 * u, hz: .02 * u, nx: .02 + .05 * Math.abs(u), ny: .08 * u, aRsw: .3 + .7 * v, aRab: .2 + .12 * v, aRel: 1.2 - .3 * v, cR: .3, aLsw: .1, aLab: .22, aLel: .5 + .6 * (1 - v), cL: .5, fLz: .06, fRz: -.05, brow: .3 }); },
  sweep: (k: number) => { const u = Math.sin(k * 2.7); return pose({ hy: -.03, hz: .03 * u, sx: .16, sy: .34 * u, nx: .16, ny: -.18 * u, aRsw: .8 + .1 * u, aRab: .14 + .1 * u, aRel: .75, wR: -.35, cR: 1.7, aLsw: .95 - .1 * u, aLab: .06, aLel: .7, cL: 1.7, fLz: .14 + .05 * u, fRz: -.12 + .05 * u }); },
  brush: (k: number) => { const u = Math.sin(k * 3.3); return pose({ sx: .08, sy: -.12 * u, nx: .06, aRsw: 1.35 + .38 * u, aRab: .18, aRel: .45 - .25 * u, cR: 1.4, aLsw: 1.05, aLab: .22, aLel: .35, cL: .2, fLz: .1, fRz: -.1 }); },
  greet: (k: number, s: number) => { const c = (k * .16 + s * .37) % 1, u = c < .3 ? Math.sin(c / .3 * Math.PI) : 0; return pose({ sx: .02 + .10 * u, nx: .02 + .1 * u, aRsw: .15 + 2.1 * u, aRab: .16 + .4 * u, aRel: .5 + .3 * u * (1 + Math.sin(k * 9)), cR: .5 - .4 * u, aLsw: .5, aLab: .05, aLel: 1.4, cL: 1, fLz: .05, fRz: -.05, brow: .4 }); },
  push: (k: number) => pose({ sx: .24, nx: -.10, aLsw: .62, aRsw: .62, aLab: .14, aRab: .14, aLel: .22 + .03 * Math.sin(k * 8), aRel: .22 - .03 * Math.sin(k * 8), cL: 1.7, cR: 1.7 }),
  fish: (k: number, s: number) => { const u = Math.sin(k * .7 + s), j = Math.max(0, Math.sin(k * .33 + s * 2) - .9) * 8; return pose({ sx: .04 - .1 * j, nx: .12, ny: .1 * u, aRsw: 1.05 + .5 * j, aRab: .1, aRel: .75, wR: .15 * u + .5 * j, cR: 1.7, aLsw: .8 + .3 * j, aLab: .05, aLel: 1, cL: 1.4, fLz: .1, fRz: -.08, brow: .2 }); },
  row: (k: number) => { const u = Math.sin(k * 2.1), v = Math.cos(k * 2.1); return pose({ sx: .12 + .36 * u, nx: -.1 - .15 * u, iL: 1, iR: 1, Lx: .26, Rx: .26, Ly: -.14 + .06 * v, Ry: -.14 + .06 * v, Lz: .30 + .14 * u, Rz: .30 + .14 * u, uL: .8, uR: .8, cL: 1.7, cR: 1.7 }); },
  /** on one knee, one hand at work on the ground */
  kneel: (k: number, on: number) => { const u = Math.sin(k * 7) * on; return pose({ hy: -.40, sx: .46, sy: -.08 * u, nx: .26, aRsw: .98 + .12 * u, aRab: .12 + .10 * u, aRel: .42, cR: 1.5, aLsw: .62, aLab: .12, aLel: 1.1, cL: .6, fLz: .26, fRz: -.24 }); },
  eat: (k: number, s: number) => { const c = (k * .23 + s * .31) % 1, u = c < .5 ? Math.sin(c / .5 * Math.PI) : 0; return pose({ sx: .12 + .06 * u, nx: .16 - .06 * u, aRsw: .75 + .55 * u, aRab: .16, aRel: 1.0 + 1.15 * u, wR: .2 * u, cR: 1.3, aLsw: .72, aLab: .14, aLel: 1.05, cL: .8 }); },
  cheers: (k: number) => pose({ sx: -.03, nx: -.06, aRsw: 1.55 + .05 * Math.sin(k * 2.4), aRab: .08, aRel: .55, cR: 1.4, aLsw: .6, aLab: .14, aLel: 1.0, cL: .7, brow: .5 }),
  ride: () => pose({ sx: .10, nx: .02, iL: 1, iR: 1, Lx: .12, Rx: .12, Ly: -.12, Ry: -.12, Lz: .34, Rz: .34, uL: 1, uR: 1, cL: 1, cR: 1 }),
};
export const at = V3;
