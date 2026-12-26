export type QualityName = 'low' | 'medium' | 'high' | 'ultra';
export interface Quality { scale: number; shadow: number; cascades: number; shadowDist: number; grassDist: number; grassDensity: number; bloom: boolean; msaa: number; particles: number; view: number; leaves: number; /** metres within which characters use their full mesh */ detail: number }
/** Lower profiles cut resolution, reach and density. Colour, silhouettes and animation stay identical. */
export const QUALITY: Record<QualityName, Quality> = {
  low: { scale: 0.7, shadow: 1024, cascades: 2, shadowDist: 45, grassDist: 28, grassDensity: 0.4, bloom: false, msaa: 1, particles: 0.45, view: 900, leaves: 0.55, detail: 3.5 },
  medium: { scale: 0.85, shadow: 1024, cascades: 2, shadowDist: 80, grassDist: 42, grassDensity: 0.65, bloom: true, msaa: 1, particles: 0.7, view: 1300, leaves: 0.75, detail: 12 },
  high: { scale: 1, shadow: 2048, cascades: 3, shadowDist: 130, grassDist: 60, grassDensity: 1, bloom: true, msaa: 4, particles: 1, view: 2000, leaves: 1, detail: 18 },
  ultra: { scale: 1.25, shadow: 2048, cascades: 4, shadowDist: 190, grassDist: 84, grassDensity: 1.25, bloom: true, msaa: 4, particles: 1.3, view: 2600, leaves: 1, detail: 30 },
};
export const guessQuality = (): QualityName => { const touch = matchMedia('(pointer:coarse)').matches, mem = (navigator as any).deviceMemory ?? 8, cores = navigator.hardwareConcurrency || 4; return touch ? (mem >= 6 && cores >= 6 ? 'medium' : 'low') : cores >= 8 ? 'high' : 'medium'; };
