import { lighten } from '../world/lighten';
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
import { SmartArray } from '@babylonjs/core/Misc/smartArray';
import { BoundingInfo } from '@babylonjs/core/Culling/boundingInfo';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent';
import '@babylonjs/core/Rendering/depthRendererSceneComponent';
import '@babylonjs/core/Shaders/default.vertex';
import '@babylonjs/core/Shaders/default.fragment';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { V3 } from '../core/math';
import { G, VIEW } from './globals';
import { QUALITY, type Quality, type QualityName } from './quality';

import { surfaces } from './surfaces';
export const asset = (p: string) => new URL(__ART__ + 'assets/' + p, document.baseURI).href;
/** An installed iPad or iPhone app can report a viewport that is short by the status bar, which leaves a bare strip at the bottom. Use the real screen there. */
const fillScreen = () => { const own = (navigator as any).standalone === true, wide = innerWidth > innerHeight, L = Math.max(screen.width, screen.height), Q = Math.min(screen.width, screen.height), full = wide ? Q : L, gap = full - innerHeight; document.documentElement.style.setProperty('--full', own && innerWidth === (wide ? L : Q) && gap > 0 && gap < 80 ? full + 'px' : '100%'); };
const AHEAD = V3(0, 0, -1), touch = matchMedia('(pointer:coarse)').matches;
/** The most pixels a touch screen is asked to paint. Beyond this the eye gains nothing at arm's length and the graphics memory chokes. */
const BUDGET: Record<QualityName, number> = { low: 1.25e6, medium: 1.9e6, high: 2.6e6, ultra: 3.9e6 };
/** Tells the graphics chip that smoothed samples may be forgotten once they are merged. Tile-based chips, like Apple's, then skip writing and reading them back. */
function lightResolve(e: Engine) {
  const E = e as any, gl = E._gl as WebGL2RenderingContext, blit = gl.blitFramebuffer; if (!blit) return;
  gl.blitFramebuffer = function (...a: Parameters<typeof blit>) { blit.apply(gl, a); if (a[8] & gl.COLOR_BUFFER_BIT) gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); };
}
const HID = 0x10000000, SEEN = 0x0FFFFFFF;
export interface Far { m: AbstractMesh; x0: number; x1: number; z0: number; z1: number; from: number; rest: AbstractMesh[]; on?: boolean }
export class Stage {
  engine: Engine; scene: Scene; camera: FreeCamera; light: DirectionalLight; shadow!: CascadedShadowGenerator; post?: DefaultRenderingPipeline;
  tex: Record<string, Texture> = {}; q: Quality; dyn = 1; private casters: AbstractMesh[] = [];
  constructor(public canvas: HTMLCanvasElement, public qname: QualityName) {
    this.q = { ...QUALITY[qname] };
    this.engine = new Engine(canvas, this.q.msaa > 1 && !this.q.bloom, { preserveDrawingBuffer: false, stencil: false, powerPreference: 'high-performance', audioEngine: false }, false);
    if (this.engine.webGLVersion < 2) throw new Error('webgl2');
    const s = this.scene = new Scene(this.engine); s.useRightHandedSystem = true; s.clearColor = new Color4(0.4, 0.6, 0.9, 1); s.ambientColor = new Color3(0, 0, 0); s.autoClear = true; /* a clear costs tile-based chips nothing, keeping old colours does */ s.skipPointerMovePicking = true; s.fogEnabled = false;
    this.camera = new FreeCamera('cam', V3(0, 20, -30), s); this.camera.fov = 0.95; this.camera.minZ = 0.12; this.camera.maxZ = 4200; this.camera.inputs.clear();
    this.light = new DirectionalLight('sun', V3(0, -1, 0), s); this.light.specular = Color3.Black();
    for (const n of ['grass', 'soil', 'detail', 'leaves', 'clouds', 'noise', 'sprites']) {
      const t = this.tex[n] = new Texture(asset(`tex/${n}.webp`), s, false, false, Texture.TRILINEAR_SAMPLINGMODE); t.anisotropicFilteringLevel = 4; if (n === 'leaves' || n === 'clouds' || n === 'sprites') { t.hasAlpha = true; t.wrapU = t.wrapV = Texture.CLAMP_ADDRESSMODE; }
    }
    { const stale = () => { this.known = -1; }; s.onNewMeshAddedObservable.add(stale); s.onMeshRemovedObservable.add(stale); } /* one mesh out and one in leaves the count as it was: without this a fresh piece of ground stayed unseen for a few pictures */ VIEW.sees = (p, r) => this.sees(p as Vector3, r); s.getActiveMeshCandidates = () => this.candidates(); lightResolve(this.engine);
    this.tex.mats = surfaces(s) as unknown as Texture;
    this.applyQuality(qname); addEventListener('resize', () => { fillScreen(); this.resize(); }); fillScreen();
  }
  resize() { const r = Math.min(Math.min(devicePixelRatio || 1, 2) * this.q.scale, touch ? Math.sqrt(BUDGET[this.qname] / Math.max(1, innerWidth * innerHeight)) : 9) * this.dyn; this.engine.setHardwareScalingLevel(1 / Math.max(0.4, r)); this.engine.resize(); }
  applyQuality(n: QualityName) {
    this.qname = n; const q = this.q = { ...QUALITY[n] }; this.shadow?.dispose();
    const g = this.shadow = new CascadedShadowGenerator(q.shadow, this.light); g.numCascades = q.cascades; g.shadowMaxZ = q.shadowDist; g.lambda = 0.82; g.stabilizeCascades = true; g.cascadeBlendPercentage = 0.08; g.bias = 0.006; g.normalBias = 0.02; g.depthClamp = true; g.autoCalcDepthBounds = false; g.freezeShadowCastersBoundingInfo = true; g.shadowCastersBoundingInfo = new BoundingInfo(V3(-5000, -5000, -5000), V3(5000, 5000, 5000)); this.stagger(g);
    g.usePercentageCloserFiltering = true; g.filteringQuality = n === 'low' ? 2 : n === 'medium' || touch ? 1 : 0; g.transparencyShadow = false; g.frustumEdgeFalloff = 0.3;
    this.post?.dispose(); const p = this.post = new DefaultRenderingPipeline('post', true, this.scene, [this.camera]); p.samples = touch ? Math.min(2, q.msaa) : q.msaa; p.fxaaEnabled = q.msaa < 2;
    p.bloomEnabled = q.bloom; p.bloomThreshold = 1.02; p.bloomWeight = 0.34; const soft = n === 'medium' || touch; p.bloomKernel = soft ? 40 : 72; p.bloomScale = soft ? 0.28 : 0.5;
    const i = p.imageProcessing.imageProcessingConfiguration; i.toneMappingEnabled = true; i.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_KHR_PBR_NEUTRAL; i.exposure = 1.0; i.contrast = 1.2; i.vignetteEnabled = true; i.vignetteWeight = 1.1; i.vignetteColor = new Color4(0.05, 0.05, 0.2, 0); i.vignetteBlendMode = ImageProcessingConfiguration.VIGNETTEMODE_MULTIPLY;
    i.colorCurvesEnabled = true; void import('@babylonjs/core/Materials/colorCurves').then(({ ColorCurves }) => { const c = new ColorCurves(); c.globalSaturation = -12; c.shadowsHue = 222; c.shadowsDensity = 20; c.highlightsHue = 36; c.highlightsDensity = 26; c.midtonesHue = 34; c.midtonesDensity = 8; i.colorCurves = c; });
    this.resize();
  }
  /** Small things with many faces: they cast a shadow only near the viewer. */ close = new Set<AbstractMesh>();
  cast(...L: AbstractMesh[]) { this.casters.push(...L); for (const m of L) if (m instanceof Mesh && !m.skeleton && m.name.endsWith('_i') && m.getTotalIndices() > 7500 && !this.twins.has(m)) { const t = lighten(m, .16); if (!t) continue; t.layerMask = HID; this.twins.set(m, t); m.onDisposeObservable.addOnce(() => this.twins.delete(m)); } }
  /** Heavy buildings and their light doubles: the double throws every shadow but the nearest, and is what one sees from afar. */
  private twins = new Map<AbstractMesh, Mesh>();
  uncast(m: AbstractMesh) { this.twins.get(m)?.dispose(); this.twins.delete(m); if (m.layerMask === HID) m.layerMask = SEEN; this.ranges = this.ranges.filter(r => r.m !== m); this.casters = this.casters.filter(x => x !== m); this.lists.forEach(l => { const i = l.indexOf(m); if (i >= 0) l.splice(i, 1); }); }
  /** Enable a mesh only while its bounds are between a and b metres from the viewer (LOD and distance culling). */
  /** Show m between a and b metres. A light twin measures from its full mesh (of), so the pair never both hide. */
  private ranged = new Set<AbstractMesh>();
  range(m: AbstractMesh, a: number, b: number, of = m) { this.ranged.add(m); this.ranges.push({ m, a, b, of }); }
  private ranges: { m: AbstractMesh; a: number; b: number; of: AbstractMesh; on?: boolean }[] = []; private lists: AbstractMesh[][] = [[], [], [], []]; private tick = 0;
  /** One shape that stands for a whole piece of land from `from` metres on; its members rest meanwhile. */
  far(o: Far) { this.fars.push(o); o.m.setEnabled(false); for (const m of o.rest) this.veiled.set(m, o); }
  refar(a: AbstractMesh, b: AbstractMesh) { for (const o of this.fars) if (o.m === a) { o.m = b; b.setEnabled(!!o.on); } }
  private fars: Far[] = []; private veiled = new Map<AbstractMesh, Far>();
  /** Distance culling, refreshed a few times per second. */
  cull(eye: Vector3, force = false) {
    if (!force && this.tick++ % 8 !== 0) return; const gap = (m: AbstractMesh) => { const s = m.getBoundingInfo().boundingSphere; return Vector3.Distance(s.centerWorld, eye) - s.radiusWorld; }, k = this.qname === 'low' ? 0.6 : this.qname === 'medium' ? 0.8 : 1;
    for (const o of this.fars) { const d = Math.hypot(Math.max(o.x0 - eye.x, eye.x - o.x1, 0), Math.max(o.z0 - eye.z, eye.z - o.z1, 0)), on = d > o.from * k + (o.on ? -3 : 3); if (on !== o.on) { o.on = on; o.m.setEnabled(on); for (const m of o.rest) if (!this.ranged.has(m)) m.setEnabled(!on); } }
    for (const r of this.ranges) { const veil = this.veiled.get(r.m); if (veil?.on) { if (r.m.isEnabled(false)) r.m.setEnabled(false); r.on = undefined; /* no dead zone on the way back, or a tree and its light double would both wait */ continue; } if (r.on === false) r.of.computeWorldMatrix(); /* hidden things may have been moved */ const s = r.of.getBoundingInfo().boundingSphere, d = Math.max(0, Vector3.Distance(s.centerWorld, eye) - s.radiusWorld * 0.5); const on = r.on, w = on === undefined ? 0 : on ? 2.5 : -2.5; /* a small dead zone, so meshes at the limit do not blink */ r.m.setEnabled(r.on = d >= r.a * k - (r.a ? w : 0) && d < r.b * k + w); }
    for (const [m, t] of this.twins) { const b = m.getBoundingInfo().boundingSphere, far = t.layerMask === SEEN, on = Math.max(0, Vector3.Distance(b.centerWorld, eye) - b.radiusWorld * .6) > (far ? 52 : 56) * k; if (on !== far) { t.layerMask = on ? SEEN : HID; m.layerMask = on ? HID : SEEN; } }
    const D = this.q.shadowDist + 12; this.near = this.casters.filter(m => m.isEnabled() && gap(m) < D); this.survey();
  }
  private near: AbstractMesh[] = []; private found = new SmartArray<AbstractMesh>(2048); private pl = new Float32Array(16); private turn = 0; private stand?: Mesh; private fwd = V3(); private drawn = 0;
  private pool: AbstractMesh[] = []; private known = -1; private drawnBones: unknown = null;
  /** Everything that could be seen soon: whatever distance hides is left out until the next look around. */
  private survey() { const off = new Set<AbstractMesh>(); for (const r of this.ranges) if (!r.on) off.add(r.m); this.pool = []; this.fixed = []; for (const m of this.scene.meshes) { if (!m.subMeshes?.length) continue; /* a bare joint has nothing to draw */ if (off.has(m) || !m.isEnabled(false)) { if (!off.has(m)) this.pool.push(m); continue; } (m.isWorldMatrixFrozen && !m.skeleton && !m.alwaysSelectAsActiveMesh && (!m.parent || (m.name === 'twin' && (m.parent as AbstractMesh).isWorldMatrixFrozen && !m.parent.parent)) ? this.fixed : this.pool).push(m); } const F = this.fixed; if (this.ball.length < F.length * 4) this.ball = new Float32Array(F.length * 6); F.forEach((m, i) => { const b = m.getBoundingInfo().boundingSphere, c = b.centerWorld; this.ball[i * 4] = c.x; this.ball[i * 4 + 1] = c.y; this.ball[i * 4 + 2] = c.z; this.ball[i * 4 + 3] = b.radiusWorld + .5; }); this.known = this.scene.meshes.length; }
  /** What never moves, with its bounds side by side, so looking through thousands of them costs next to nothing. */
  private fixed: AbstractMesh[] = []; private ball = new Float32Array(0);
  /** Is a point, with room around it, inside the picture? People and animals outside it move their bodies less often. */
  sees(p: Vector3, r: number) { const P = this.pl; for (let i = 0; i < 16; i += 4) if (P[i] * p.x + P[i + 1] * p.y + P[i + 2] * p.z + P[i + 3] < -r) return false; return true; }
  /** What the engine should look at this frame: enabled meshes whose bounds touch the view. Thousands of hidden or static ones never reach its slower checks. */
  private candidates() {
    const s = this.scene, F = s.frustumPlanes, out = this.found, P = this.pl; out.reset(); for (let i = 0; i < 4; i++) { const p = F[i + 2]; P[i * 4] = p.normal.x; P[i * 4 + 1] = p.normal.y; P[i * 4 + 2] = p.normal.z; P[i * 4 + 3] = p.d; }
    if (this.known !== s.meshes.length) this.survey(); { const B = this.ball, a = P[0], b = P[1], c = P[2], d = P[3], e = P[4], f = P[5], g = P[6], h = P[7], i = P[8], j = P[9], k = P[10], l = P[11], m = P[12], n = P[13], o = P[14], p = P[15], L = this.fixed; for (let q = 0, w = 0; q < L.length; q++, w += 4) { const x = B[w], y = B[w + 1], z = B[w + 2], r = -B[w + 3]; if (a * x + b * y + c * z + d < r || e * x + f * y + g * z + h < r || i * x + j * y + k * z + l < r || m * x + n * y + o * z + p < r) continue; if (L[q].layerMask !== HID && L[q].isEnabled()) out.push(L[q]); } }
    for (const m of this.pool) { if ((m.layerMask === HID && !m.skeleton) || !m.isEnabled()) continue; if (m.skeleton ? m.alwaysSelectAsActiveMesh : m.isWorldMatrixFrozen && !m.alwaysSelectAsActiveMesh) { const k = m.skeleton ? 1.7 : 1; if (k > 1) { m.computeWorldMatrix(); if (m.layerMask === 0x10000000) continue; /* the twin that is not drawn now, though it may still cast the shadow */ } const b = m.getBoundingInfo().boundingSphere, c = b.centerWorld, r = -b.radiusWorld * k - (k > 1 ? 1.2 : .5); let off = false; for (let i = 0; i < 16 && !off; i += 4) off = P[i] * c.x + P[i + 1] * c.y + P[i + 2] * c.z + P[i + 3] < r; if (off) continue; } out.push(m); }
    this.shade(); return out;
  }
  /** One caster list per cascade: only what can throw a shadow into the part of the view that the cascade covers. */
  private shade() {
    const g = this.shadow as any, n = this.q.cascades, P = this.pl, Z = g._viewSpaceFrustumsZ as number[], e = this.camera.globalPosition, f = this.fwd, d = this.light.direction, low = e.y - 28, up = 1 / Math.max(.16, -d.y); this.drawn = this.turn++; this.camera.getDirectionToRef(AHEAD, f); const side = [0, 4, 8, 12].map(i => Math.max(0, P[i] * d.x + P[i + 1] * d.y + P[i + 2] * d.z)), fd = f.x * d.x + f.y * d.y + f.z * d.z;
    this.lists.forEach(l => (l.length = 0)); for (const m of this.near) { if (!m.isEnabled()) continue; const tw = this.twins.get(m), b = m.getBoundingInfo().boundingSphere, c = b.centerWorld, r = b.radiusWorld + .6, L = Math.min(150, Math.max(2, (c.y + r - low) * up)); /* how far its shadow can fall */ let off = false; for (let i = 0; i < 4 && !off; i++) off = P[i * 4] * c.x + P[i * 4 + 1] * c.y + P[i * 4 + 2] * c.z + P[i * 4 + 3] + side[i] * L < -r; if (off) continue;
      const x = c.x - e.x, y = c.y - e.y, z = c.z - e.z, a = f.x * x + f.y * y + f.z * z, lo = a - r + Math.min(0, fd * L), hi = a + r + Math.max(0, fd * L), far = Math.sqrt(x * x + y * y + z * z);
      for (let i = 0; i < n; i++) { if (this.waits(i)) continue; const z0 = i ? Z[i - 1] * .86 : 0, z1 = Z[i]; if (hi < z0 || lo > z1 || (i && (this.close.has(m) || b.radiusWorld < far * .018 || (tw ?? m).getTotalIndices() > 45000 * b.radiusWorld))) continue; if (m.skeleton && this.drawnBones !== m.skeleton) { this.drawnBones = m.skeleton; m.skeleton.prepare(); } this.lists[i].push(tw && (i || m.layerMask === HID) ? tw : m); } }
    const map = this.shadow.getShadowMap(); if (map && !map.getCustomRenderList) { map.renderList = [this.stand ??= new Mesh('stand', this.scene)]; /* the engine watches this array and re-examines every material when it changes, so it never does */ map.getCustomRenderList = layer => this.lists[layer] ?? null; }
  }
  /** The nearest shadows are redrawn every frame; the distant ones take turns, so no frame pays for all of them. */
  private waits(i: number) { const n = this.q.cascades; return i > 0 && this.fresh <= 0 && this.drawn % (n - 1) !== i - 1; }
  private fresh = 8;
  private stagger(g: CascadedShadowGenerator) {
    const G = g as any, map = g.getShadowMap() as any, draw = map._renderToTarget.bind(map), solve = G._computeMatrices.bind(G); this.fresh = 8;
    map._renderToTarget = (face: number, post: boolean, dump: boolean, layer = 0, ...r: unknown[]) => { if (!this.waits(layer)) draw(face, post, dump, layer, ...r); };
    G._computeMatrices = () => { const A = G._transformMatricesAsArray as Float32Array, B = G._depthCorrection as number[], C = G._lightSizeUVCorrection as number[], a = A.slice(), b = B.slice(), c = C.slice(); solve(); for (let i = 1; i < this.q.cascades; i++) if (this.waits(i)) { A.set(a.subarray(i * 16, i * 16 + 16), i * 16); B[i] = b[i]; C[i * 2] = c[i * 2]; C[i * 2 + 1] = c[i * 2 + 1]; } };
    map.onAfterUnbindObservable.add(() => { if (this.fresh > 0) this.fresh--; });
  }
  /** The sun creeps all day; moving the shadow map every frame makes every edge crawl, so it follows in small steps. */
  sync() { const d = this.light.direction, g = G.sun; if (-(d.x * g.x + d.y * g.y + d.z * g.z) < 0.999986) d.copyFrom(g).scaleInPlace(-1); }
}
export const ALPHA_ADD = Constants.ALPHA_ADD;
