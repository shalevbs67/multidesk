import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { CascadedShadowGenerator } from '@babylonjs/core/Lights/Shadows/cascadedShadowGenerator';
import { DefaultRenderingPipeline } from '@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline';
import { ImageProcessingConfiguration } from '@babylonjs/core/Materials/imageProcessingConfiguration';
import { Texture } from '@babylonjs/core/Materials/Textures/texture';
import { Constants } from '@babylonjs/core/Engines/constants';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent';
import '@babylonjs/core/Rendering/depthRendererSceneComponent';
import '@babylonjs/core/Shaders/default.vertex';
import '@babylonjs/core/Shaders/default.fragment';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { V3 } from '../core/math';
import { G } from './globals';
import { QUALITY, type Quality, type QualityName } from './quality';

import { surfaces } from './surfaces';
export const asset = (p: string) => new URL(__ART__ + 'assets/' + p, document.baseURI).href;
/** An installed iPad or iPhone app can report a viewport that is short by the status bar, which leaves a bare strip at the bottom. Use the real screen there. */
const fillScreen = () => { const own = (navigator as any).standalone === true, wide = innerWidth > innerHeight, L = Math.max(screen.width, screen.height), Q = Math.min(screen.width, screen.height), full = wide ? Q : L, gap = full - innerHeight; document.documentElement.style.setProperty('--full', own && innerWidth === (wide ? L : Q) && gap > 0 && gap < 80 ? full + 'px' : '100%'); };
export class Stage {
  engine: Engine; scene: Scene; camera: FreeCamera; light: DirectionalLight; shadow!: CascadedShadowGenerator; post?: DefaultRenderingPipeline;
  tex: Record<string, Texture> = {}; q: Quality; dyn = 1; private casters: AbstractMesh[] = [];
  constructor(public canvas: HTMLCanvasElement, public qname: QualityName) {
    this.q = { ...QUALITY[qname] };
    this.engine = new Engine(canvas, this.q.msaa > 1 && !this.q.bloom, { preserveDrawingBuffer: false, stencil: false, powerPreference: 'high-performance', audioEngine: false }, false);
    if (this.engine.webGLVersion < 2) throw new Error('webgl2');
    const s = this.scene = new Scene(this.engine); s.useRightHandedSystem = true; s.clearColor = new Color4(0.4, 0.6, 0.9, 1); s.ambientColor = new Color3(0, 0, 0); s.autoClear = false; s.skipPointerMovePicking = true; s.fogEnabled = false;
    this.camera = new FreeCamera('cam', V3(0, 20, -30), s); this.camera.fov = 0.95; this.camera.minZ = 0.12; this.camera.maxZ = 4200; this.camera.inputs.clear();
    this.light = new DirectionalLight('sun', V3(0, -1, 0), s); this.light.specular = Color3.Black();
    for (const n of ['grass', 'soil', 'detail', 'leaves', 'clouds', 'noise', 'sprites']) {
      const t = this.tex[n] = new Texture(asset(`tex/${n}.webp`), s, false, false, Texture.TRILINEAR_SAMPLINGMODE); t.anisotropicFilteringLevel = 4; if (n === 'leaves' || n === 'clouds' || n === 'sprites') { t.hasAlpha = true; t.wrapU = t.wrapV = Texture.CLAMP_ADDRESSMODE; }
    }
    this.tex.mats = surfaces(s) as unknown as Texture;
    this.applyQuality(qname); addEventListener('resize', () => { fillScreen(); this.resize(); }); fillScreen();
  }
  resize() { const r = Math.min(devicePixelRatio || 1, 2) * this.q.scale * this.dyn; this.engine.setHardwareScalingLevel(1 / Math.max(0.4, r)); this.engine.resize(); }
  applyQuality(n: QualityName) {
    this.qname = n; const q = this.q = { ...QUALITY[n] }; this.shadow?.dispose();
    const g = this.shadow = new CascadedShadowGenerator(q.shadow, this.light); g.numCascades = q.cascades; g.shadowMaxZ = q.shadowDist; g.lambda = 0.82; g.stabilizeCascades = true; g.cascadeBlendPercentage = 0.08; g.bias = 0.006; g.normalBias = 0.02; g.depthClamp = true; g.autoCalcDepthBounds = false;
    g.usePercentageCloserFiltering = true; g.filteringQuality = n === 'low' ? 2 : n === 'medium' ? 1 : 0; g.transparencyShadow = false; g.frustumEdgeFalloff = 0.3;
    this.post?.dispose(); const p = this.post = new DefaultRenderingPipeline('post', true, this.scene, [this.camera]); p.samples = q.msaa; p.fxaaEnabled = q.msaa < 2;
    p.bloomEnabled = q.bloom; p.bloomThreshold = 1.02; p.bloomWeight = 0.34; p.bloomKernel = n === 'medium' ? 40 : 72; p.bloomScale = n === 'medium' ? 0.28 : 0.5;
    const i = p.imageProcessing.imageProcessingConfiguration; i.toneMappingEnabled = true; i.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_KHR_PBR_NEUTRAL; i.exposure = 1.0; i.contrast = 1.16; i.vignetteEnabled = true; i.vignetteWeight = 1.1; i.vignetteColor = new Color4(0.05, 0.05, 0.2, 0); i.vignetteBlendMode = ImageProcessingConfiguration.VIGNETTEMODE_MULTIPLY;
    i.colorCurvesEnabled = true; void import('@babylonjs/core/Materials/colorCurves').then(({ ColorCurves }) => { const c = new ColorCurves(); c.globalSaturation = 6; c.shadowsHue = 232; c.shadowsDensity = 14; c.highlightsHue = 38; c.highlightsDensity = 16; i.colorCurves = c; });
    this.resize();
  }
  cast(...m: AbstractMesh[]) { this.casters.push(...m); }
  uncast(m: AbstractMesh) { this.ranges = this.ranges.filter(r => r.m !== m); this.casters = this.casters.filter(x => x !== m); this.lists.forEach(l => { const i = l.indexOf(m); if (i >= 0) l.splice(i, 1); }); }
  /** Enable a mesh only while its bounds are between a and b metres from the viewer (LOD and distance culling). */
  /** Show m between a and b metres. A light twin measures from its full mesh (of), so the pair never both hide. */
  range(m: AbstractMesh, a: number, b: number, of = m) { this.ranges.push({ m, a, b, of }); }
  private ranges: { m: AbstractMesh; a: number; b: number; of: AbstractMesh; on?: boolean }[] = []; private lists: AbstractMesh[][] = [[], [], [], []]; private tick = 0;
  /** Distance culling plus one caster list per cascade, refreshed a few times per second. */
  cull(eye: Vector3, force = false) {
    if (!force && this.tick++ % 8 !== 0) return; const gap = (m: AbstractMesh) => { const s = m.getBoundingInfo().boundingSphere; return Vector3.Distance(s.centerWorld, eye) - s.radiusWorld; }, k = this.qname === 'low' ? 0.6 : this.qname === 'medium' ? 0.8 : 1;
    for (const r of this.ranges) { if (r.on === false) r.of.computeWorldMatrix(); /* hidden things may have been moved */ const s = r.of.getBoundingInfo().boundingSphere, d = Math.max(0, Vector3.Distance(s.centerWorld, eye) - s.radiusWorld * 0.5); const on = r.on, w = on === undefined ? 0 : on ? 2.5 : -2.5; /* a small dead zone, so meshes at the limit do not blink */ r.m.setEnabled(r.on = d >= r.a * k - (r.a ? w : 0) && d < r.b * k + w); }
    const n = this.q.cascades, D = this.q.shadowDist, reach = (i: number) => (i === n - 1 ? D : Math.max(14, D * Math.pow((i + 1) / n, 2.1))) + 10; this.lists.forEach(l => (l.length = 0));
    for (const m of this.casters) { if (!m.isEnabled()) continue; const g = gap(m); for (let i = 0; i < n; i++) if (g < reach(i)) this.lists[i].push(m); }
    const map = this.shadow.getShadowMap(); if (map) { map.renderList = this.lists[n - 1]; map.getCustomRenderList = layer => this.lists[layer] ?? null; }
  }
  /** The sun creeps all day; moving the shadow map every frame makes every edge crawl, so it follows in small steps. */
  sync() { const d = this.light.direction, g = G.sun; if (-(d.x * g.x + d.y * g.y + d.z * g.z) < 0.999986) d.copyFrom(g).scaleInPlace(-1); }
}
export const ALPHA_ADD = Constants.ALPHA_ADD;
