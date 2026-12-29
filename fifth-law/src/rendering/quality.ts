export type QualityName = 'low' | 'medium' | 'high' | 'ultra';
export interface Quality { scale: number; shadow: number; cascades: number; shadowDist: number; grassDist: number; grassDensity: number; bloom: boolean; msaa: number; particles: number; view: number; leaves: number; /** metres within which characters use their full mesh */ detail: number }
/** Lower profiles cut resolution, reach and density. Colour, silhouettes and animation stay identical. */
export const QUALITY: Record<QualityName, Quality> = {
  low: { scale: 0.8, shadow: 1024, cascades: 2, shadowDist: 50, grassDist: 32, grassDensity: 0.5, bloom: false, msaa: 1, particles: 0.5, view: 1000, leaves: 0.65, detail: 6 },
  medium: { scale: 0.8, shadow: 2048, cascades: 2, shadowDist: 75, grassDist: 44, grassDensity: 0.7, bloom: true, msaa: 4, particles: 0.8, view: 1500, leaves: 0.85, detail: 8 },
  high: { scale: 1, shadow: 2048, cascades: 3, shadowDist: 130, grassDist: 60, grassDensity: 1, bloom: true, msaa: 4, particles: 1, view: 2000, leaves: 1, detail: 8 },
  ultra: { scale: 1.25, shadow: 2048, cascades: 4, shadowDist: 190, grassDist: 84, grassDensity: 1.25, bloom: true, msaa: 4, particles: 1.3, view: 2600, leaves: 1, detail: 24 },
};
/** iPads and other large touch screens have desktop-class GPUs, but Safari reports neither memory nor all cores: screen size decides. The pixel budget in stage.ts keeps high affordable there. */
export const guessQuality = (): QualityName => { const touch = matchMedia('(pointer:coarse)').matches, cores = navigator.hardwareConcurrency || 4, mem = (navigator as any).deviceMemory ?? 8, tablet = Math.min(screen.width, screen.height) >= 700; return touch ? (tablet ? 'high' : mem >= 6 && cores >= 6 ? 'medium' : 'low') : cores >= 8 ? 'high' : 'medium'; };
