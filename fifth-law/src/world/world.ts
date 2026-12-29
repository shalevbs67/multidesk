import type { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Stage } from '../rendering/stage';
import { Sky } from '../rendering/sky';
import { makeMaterial } from '../rendering/uber';
import { G, updateAtmosphere } from '../rendering/globals';
import { Particles } from '../rendering/fx';
import { loadModel } from '../core/assets';
import { Pack } from './instances';
import { Terrain } from './terrain';
import { Vegetation } from './vegetation';
import { Water } from './water';
import { Collision } from './collision';
import { buildSettlement, type Placed } from './village';
import { buildIsles } from './isles';
import { Ambient } from './ambient';
/** Composition root of the environment. Gameplay talks to it through collision, fx, water and ambient. */
export class World {
  sky!: Sky; terrain!: Terrain; veg!: Vegetation; water!: Water; col = new Collision(); placed!: Placed; ambient!: Ambient; fx!: Particles; mats!: Record<'prop' | 'wave' | 'skin' | 'ink' | 'terrain' | 'leaf' | 'grass' | 'bird', StandardMaterial>; packs!: Record<'home' | 'village' | 'town' | 'landmarks' | 'nature' | 'trees' | 'ground' | 'home', Pack>;
  /** false while the player is indoors or in the sky region: ground and plants of Elyndor stay as they are */ outside = true;
  constructor(public stage: Stage) {}
  async load(progress: (k: number) => void) {
    const st = this.stage, t = st.tex, s = st.scene, mk = (n: string, k: 'prop' | 'char' | 'ink' | 'terrain' | 'leaf' | 'grass', o = {}) => makeMaterial(s, n, k, t, o);
    this.mats = { prop: mk('prop', 'prop'), skin: mk('skin', 'char'), ink: mk('ink', 'ink'), wave: mk('wave', 'prop', { wave: true }), bird: mk('bird', 'prop', { wave: true, twoSided: true }), terrain: mk('terrain', 'terrain'), leaf: mk('leaf', 'leaf', { twoSided: true }), grass: mk('grass', 'grass', { twoSided: true }) };
    this.fx = new Particles(st); this.sky = new Sky(st); let done = 0; const names = ['village', 'town', 'landmarks', 'nature', 'trees', 'ground', 'home'] as const;
    const models = await Promise.all(names.map(async n => { const m = await loadModel(st, n + '.glb', null); progress(++done / 8); return m; })); this.packs = Object.fromEntries(names.map((n, i) => [n, new Pack(st, models[i])])) as World['packs'];
    this.terrain = new Terrain(st, this.mats.terrain); this.water = new Water(st); this.placed = buildSettlement(this.packs.village, this.packs.town, this.packs.landmarks, this.packs.home, this.mats.prop, this.mats.wave, this.col); buildIsles(st, this.packs.nature, this.mats.terrain, this.mats.prop);
    this.veg = new Vegetation(st, this.packs.trees, this.packs.ground, this.packs.nature, this.mats.leaf, this.mats.prop, this.mats.grass, this.mats.prop, this.col); this.veg.populate(); this.ambient = new Ambient(st, this.placed, this.packs.landmarks, this.mats.prop, this.mats.bird, this.fx); progress(1);
  }
  update(dt: number, player: Vector3) {
    G.time += dt; updateAtmosphere(G.hour); const e = this.stage.camera.globalPosition; if (dt > 0) { const k = 1 - Math.exp(-5 * dt), d = [player.x - G.player[0], player.y - G.player[1], player.z - G.player[2]], jump = Math.hypot(d[0], d[1], d[2]) > 3 + 60 * dt; for (let i = 0; i < 3; i++) G.run[i] += ((jump ? 0 : Math.max(-14, Math.min(14, d[i] / dt))) - G.run[i]) * k; G.wind[1] += ((this.outside ? 1 : .12) - G.wind[1]) * k; } G.player[0] = player.x; G.player[1] = player.y; G.player[2] = player.z; G.player[3] = this.stage.q.grassDist;
    this.stage.sync(); this.stage.cull(e); this.sky.update(); this.water.update(dt); if (this.outside) { this.terrain.update(e.x, e.z, this.stage.q.view); this.veg.update(player.x, player.z, player.y); } this.ambient.update(dt, e, player); this.fx.update(dt);
  }
}
