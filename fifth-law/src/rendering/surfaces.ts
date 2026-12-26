import { RawTexture2DArray } from '@babylonjs/core/Materials/Textures/rawTexture2DArray';
import { Constants } from '@babylonjs/core/Engines/constants';
import '@babylonjs/core/Engines/Extensions/engine.rawTexture';
import type { Scene } from '@babylonjs/core/scene';
import { asset } from './stage';
/** Material families, in layer order. Must match FAMILIES in tools/assets/mats.py. */
export const FAMILIES = ['cutstone', 'masonry', 'plaster', 'grain', 'planks', 'tiles', 'rock', 'cobble', 'turf', 'soil', 'cloth', 'bark'] as const;
const N = 512;
/** One texture array holds every surface: relief in RG, painted tone in B. A single sampler serves the whole world. */
export function surfaces(scene: Scene) {
  const flat = new Uint8Array(N * N * 4 * FAMILIES.length).fill(128), t = new RawTexture2DArray(flat, N, N, FAMILIES.length, Constants.TEXTUREFORMAT_RGBA, scene, true, false, Constants.TEXTURE_TRILINEAR_SAMPLINGMODE);
  t.wrapU = t.wrapV = Constants.TEXTURE_WRAP_ADDRESSMODE; t.anisotropicFilteringLevel = 8;
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d', { willReadFrequently: true })!;
  ready = Promise.all(FAMILIES.map(async (n, i) => { const im = new Image(); im.src = asset(`tex/m_${n}.webp`); await im.decode(); g.setTransform(1, 0, 0, -1, 0, N); g.drawImage(im, 0, 0, N, N); flat.set(g.getImageData(0, 0, N, N).data, i * N * N * 4); })).then(() => t.update(flat));
  return t;
}
export let ready: Promise<void> = Promise.resolve();
