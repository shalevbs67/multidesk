import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { Constants } from '@babylonjs/core/Engines/constants';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import type { Stage } from './stage';
import { G } from './globals';
import { clamp } from '../core/math';
export enum Spr { Puff, Spark, Petal, Leaf, Ring, Drop, Ember, Rune }
export interface Emit { p: Vector3; v?: Vector3; life?: number; s0?: number; s1?: number; c?: number[]; c1?: number[]; a?: number; spr?: Spr; add?: number; g?: number; drag?: number; spin?: number; stretch?: number; turb?: number; flat?: boolean; fadeIn?: number }
const F = 26;
/** One pooled, CPU-simulated billboard batch. Premultiplied blending lets glow and smoke share a draw call. */
export class Particles {
  private cap: number; private d: Float32Array; private n = 0; private buf: Float32Array; private mesh: Mesh; private imm = 0; scale: number;
  constructor(stage: Stage, cap = 2600) {
    this.cap = cap; this.scale = stage.q.particles; this.d = new Float32Array(cap * F); this.buf = new Float32Array(cap * 16);
    const m = new ShaderMaterial('particles', stage.scene, { vertexSource: `precision highp float;attribute vec3 position;attribute vec4 world0,world1,world2,world3;uniform mat4 view,projection,viewProjection;varying vec2 u;varying vec4 c;varying float ad;varying float dz;
void main(){vec3 p=world0.xyz;float s=world0.w;c=world1;float rot=world3.x;ad=world3.z;float cs=cos(rot),sn=sin(rot);vec2 q=mat2(cs,sn,-sn,cs)*position.xy;vec4 vp=view*vec4(p,1.0);
 if(world3.w>0.5){vec3 w=p+vec3(q.x,0.03,q.y)*s;gl_Position=viewProjection*vec4(w,1.0);}
 else{vec2 vv=(view*vec4(world2.xyz,0.0)).xy;float l=length(vv);if(world2.w>0.0&&l>0.001){vec2 dr=vv/l;q=dr*position.y*(1.0+min(l*world2.w,7.0))+vec2(-dr.y,dr.x)*position.x;}vp.xy+=q*s*smoothstep(0.5,2.4,abs(vp.z));gl_Position=projection*vp;}
 float i=world3.y;u=(position.xy*vec2(0.5,-0.5)*0.96+0.5+vec2(mod(i,4.0),floor(i/4.0)))*vec2(0.25,0.5);dz=-vp.z;}`,
      fragmentSource: `precision highp float;varying vec2 u;varying vec4 c;varying float ad;varying float dz;uniform sampler2D sprites;void main(){vec4 t=texture2D(sprites,u);float a=t.a*c.a*smoothstep(0.15,0.9,dz);if(a<0.004)discard;gl_FragColor=vec4(t.rgb*c.rgb*a,a*(1.0-ad));}` },
      { attributes: ['position', 'world0', 'world1', 'world2', 'world3'], uniforms: ['view', 'projection', 'viewProjection'], samplers: ['sprites'], needAlphaBlending: true });
    m.setTexture('sprites', stage.tex.sprites); m.backFaceCulling = false; m.disableDepthWrite = true; m.alphaMode = Constants.ALPHA_PREMULTIPLIED;
    const q = this.mesh = new Mesh('particles', stage.scene), v = new VertexData(); v.positions = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]; v.indices = [0, 1, 2, 0, 2, 3]; v.applyToMesh(q); q.material = m; q.isPickable = false; q.alwaysSelectAsActiveMesh = true; q.alphaIndex = 50; q.thinInstanceSetBuffer('matrix', this.buf, 16, false); q.doNotSyncBoundingInfo = true;
  }
  emit(e: Emit) {
    if (this.n >= this.cap - 200) return; const o = this.n++ * F, d = this.d, v = e.v, c = e.c ?? [1, 1, 1], k = e.c1 ?? c;
    d[o] = e.p.x; d[o + 1] = e.p.y; d[o + 2] = e.p.z; d[o + 3] = v?.x ?? 0; d[o + 4] = v?.y ?? 0; d[o + 5] = v?.z ?? 0; d[o + 6] = 0; d[o + 7] = e.life ?? 1; d[o + 8] = e.s0 ?? 0.2; d[o + 9] = e.s1 ?? e.s0 ?? 0.2; d[o + 10] = c[0]; d[o + 11] = c[1]; d[o + 12] = c[2]; d[o + 13] = k[0]; d[o + 14] = k[1]; d[o + 15] = k[2]; d[o + 16] = e.a ?? 1; d[o + 17] = e.spr ?? 0; d[o + 18] = e.add ?? 0; d[o + 19] = e.g ?? 0; d[o + 20] = e.drag ?? 0; d[o + 21] = e.spin ?? 0; d[o + 22] = e.stretch ?? 0; d[o + 23] = Math.random() * 6.28; d[o + 24] = e.turb ?? 0; d[o + 25] = (e.flat ? 1 : 0) + (e.fadeIn ?? 0.12) * 0.5;
  }
  /** Immediate sprite, valid for this frame only (lantern halos, targeting rings). */
  sprite(x: number, y: number, z: number, s: number, c: number[], a: number, spr: Spr, add = 1, rot = 0, flat = false) { if (this.n + this.imm >= this.cap) return; const o = (this.cap - 1 - this.imm++) * 16, b = this.buf; b[o] = x; b[o + 1] = y; b[o + 2] = z; b[o + 3] = s; b[o + 4] = c[0]; b[o + 5] = c[1]; b[o + 6] = c[2]; b[o + 7] = a; b[o + 8] = b[o + 9] = b[o + 10] = b[o + 11] = 0; b[o + 12] = rot; b[o + 13] = spr; b[o + 14] = add; b[o + 15] = flat ? 1 : 0; }
  update(dt: number) {
    const d = this.d, b = this.buf; let i = 0; const t = G.time;
    while (i < this.n) {
      const o = i * F; d[o + 6] += dt; const k = d[o + 6] / d[o + 7]; if (k >= 1) { this.n--; d.copyWithin(o, this.n * F, this.n * F + F); continue; }
      const dr = Math.exp(-d[o + 20] * dt), tu = d[o + 24]; d[o + 3] *= dr; d[o + 5] *= dr; d[o + 4] = d[o + 4] * dr - d[o + 19] * dt; if (tu) { const s = d[o + 23]; d[o + 3] += Math.sin(t * 2.1 + s * 7 + d[o + 1]) * tu * dt; d[o + 4] += Math.sin(t * 1.7 + s * 5) * tu * 0.4 * dt; d[o + 5] += Math.cos(t * 1.9 + s * 9 + d[o]) * tu * dt; }
      d[o] += d[o + 3] * dt; d[o + 1] += d[o + 4] * dt; d[o + 2] += d[o + 5] * dt;
      const w = i * 16, fi = (d[o + 25] % 1) * 2, al = d[o + 16] * Math.min(1, k / Math.max(fi, 0.01)) * (k > 0.55 ? (1 - k) / 0.45 : 1), e = 1 - (1 - k) * (1 - k);
      b[w] = d[o]; b[w + 1] = d[o + 1]; b[w + 2] = d[o + 2]; b[w + 3] = d[o + 8] + (d[o + 9] - d[o + 8]) * e; b[w + 4] = d[o + 10] + (d[o + 13] - d[o + 10]) * k; b[w + 5] = d[o + 11] + (d[o + 14] - d[o + 11]) * k; b[w + 6] = d[o + 12] + (d[o + 15] - d[o + 12]) * k; b[w + 7] = clamp(al, 0, 1); b[w + 8] = d[o + 3]; b[w + 9] = d[o + 4]; b[w + 10] = d[o + 5]; b[w + 11] = d[o + 22]; b[w + 12] = d[o + 23] + d[o + 21] * d[o + 6]; b[w + 13] = d[o + 17]; b[w + 14] = d[o + 18]; b[w + 15] = d[o + 25] >= 1 ? 1 : 0; i++;
    }
    if (this.imm) b.copyWithin(this.n * 16, (this.cap - this.imm) * 16, this.cap * 16);
    this.mesh.thinInstanceCount = this.n + this.imm; this.imm = 0; if (this.mesh.thinInstanceCount) this.mesh.thinInstanceBufferUpdated('matrix'); this.mesh.setEnabled(this.mesh.thinInstanceCount > 0);
  }
  get count() { return this.n; }
}
export type EnergyMode = 'flame' | 'water' | 'air' | 'portal' | 'halo' | 'shield' | 'blaze';
const MODES: Record<EnergyMode, number> = { flame: 0, water: 1, air: 2, portal: 3, halo: 4, shield: 5, blaze: 6 };
/** Animated energy surfaces. uv.x runs across, uv.y along; color.a fades. k = life/intensity 0..1. */
export function energy(stage: Stage, mode: EnergyMode) {
  const m = new ShaderMaterial('energy_' + mode, stage.scene, { vertexSource: `precision highp float;attribute vec3 position;attribute vec3 normal;attribute vec2 uv;
#ifdef VERTEXCOLOR
attribute vec4 color;
#endif
#include<instancesDeclaration>
uniform mat4 viewProjection;varying vec2 u;varying vec3 P,N;varying float A,S;void main(){
#include<instancesVertex>
vec4 w=finalWorld*vec4(position,1.0);P=w.xyz;N=normalize(mat3(finalWorld)*normal);u=uv;S=finalWorld[3].x*3.1+finalWorld[3].z*1.7;A=1.0;
#ifdef VERTEXCOLOR
A=color.a;
#endif
gl_Position=viewProjection*w;}`,
    fragmentSource: `precision highp float;varying vec2 u;varying vec3 P,N;varying float A,S;uniform float time,k;uniform vec3 eye,sun,sunCol,amb;uniform sampler2D noise;void main(){vec3 V=normalize(eye-P);float t=time;float nv=abs(dot(normalize(N),V));vec4 o=vec4(0.0);
#if MODE==0||MODE==6
 vec2 w0=texture2D(noise,vec2(u.x*0.6+S,u.y*0.55-t*0.5)).rg-0.5;
#if MODE==6
 vec2 q=vec2(u.x*0.62+S,u.y*0.95-t*1.55)+w0*0.34;
#else
 vec2 q=vec2(u.x*0.62+S,u.y*0.50-t*0.72)+w0*0.22;
#endif
 float a=texture2D(noise,q).r*0.46+texture2D(noise,q*vec2(2.3,1.6)+vec2(0.0,-t*0.55)).r*0.33+texture2D(noise,q*vec2(4.9,3.1)+vec2(0.3,-t*0.9)).g*0.21;float x=abs(u.x*2.0-1.0);
#if MODE==6
 float yy=0.35;float f=(1.0-x*x)*1.02-0.16+(a-0.5)*2.3-(1.0-k*A)*1.3;
#else
 float yy=u.y;float xt=x/max(1.02-0.78*u.y,0.08);float f=(1.0-xt*xt)*0.95-u.y*0.34+(a-0.5)*(1.8+1.5*u.y)-(1.0-k)*1.3;
#endif
 // licking tongues: smoky red skirt, orange body, gold heart, near-white filaments
 float al=smoothstep(0.0,0.30,f)*smoothstep(0.0,0.2,A);float core=smoothstep(0.46,0.86,f),fil=smoothstep(0.80,1.15,f)*smoothstep(0.45,0.62,a);
 vec3 c=mix(vec3(0.40,0.02,0.012),vec3(1.05,0.17,0.012),smoothstep(0.04,0.36,f));c=mix(c,vec3(1.35,0.58,0.05),core);c+=vec3(0.9,0.75,0.35)*fil;c=mix(c,vec3(0.45,0.03,0.06),smoothstep(0.75,1.2,yy)*0.5);o=vec4(c*al,al*mix(0.62,0.92,core));
#elif MODE==1
 vec2 q=vec2(u.x*0.9,u.y*0.16-t*0.85);float a=texture2D(noise,q).b*0.55+texture2D(noise,q*1.9+0.3).r*0.45;float g=texture2D(noise,q*vec2(1.0,2.2)+vec2(0.1,-t*0.3)).g;float fr=pow(1.0-nv,2.0);vec3 L=amb*0.75+sunCol*0.55;vec3 c=mix(vec3(0.02,0.24,0.52),vec3(0.18,0.68,0.86),a)*L;c+=vec3(0.75,0.95,1.05)*L*(smoothstep(0.56,0.72,a)*0.8+fr*0.9);vec3 R=reflect(-V,normalize(N+vec3(a-0.5,g-0.5,0.0)*0.7));c+=sunCol*smoothstep(0.90,0.98,dot(R,sun))*1.8;float al=clamp(0.60+fr*0.4+smoothstep(0.5,0.7,a)*0.4,0.0,1.0);al*=smoothstep(0.0,0.12,A*k*1.25+(a-0.62)*0.9*(1.0-A*k));o=vec4(c*al,al*0.94);
#elif MODE==2
 float x=abs(u.x*2.0-1.0);vec2 q=vec2(u.x*0.35+0.2,u.y*0.11-t*0.55);float a=texture2D(noise,q).b;float b=texture2D(noise,q*vec2(2.6,1.3)+0.4).b;float s=smoothstep(0.42,0.80,a*0.6+b*0.5);float al=s*pow(1.0-x,0.7)*A*k*0.85;vec3 c=mix(vec3(0.45,0.90,0.88),vec3(1.0,1.08,1.05),s)*(amb*0.7+sunCol*0.45+0.25);o=vec4(c*al,al*0.55);
#elif MODE==3
 vec2 p=u*2.0-1.0;p.y*=1.55;float r=length(p*vec2(1.0,0.72));float an=atan(p.y,p.x);float sw=an/6.2832*2.0+r*1.3-t*0.16;float a=texture2D(noise,vec2(sw,r*0.55-t*0.10)).r;float b=texture2D(noise,vec2(sw*2.0+0.3,r*1.1-t*0.21)).g;float v=a*0.65+b*0.45;vec3 c=mix(vec3(0.02,0.14,0.55),vec3(0.16,0.62,1.35),smoothstep(0.35,0.72,v));c+=vec3(0.65,1.05,1.5)*smoothstep(0.66,0.88,v)*1.1;c+=vec3(0.35,0.7,1.3)*exp(-r*r*5.0)*0.9;float al=0.90*A;o=vec4(c*al,al*0.92);
#elif MODE==4
 float a=texture2D(noise,vec2(u.y*0.35-t*0.012,u.x*0.4)).b;float x=abs(u.x*2.0-1.0);float al=(pow(1.0-x,1.6)*0.75+smoothstep(0.10,0.0,abs(x-0.86))*0.5)*(0.40+a)*A*k;vec3 c=mix(vec3(0.45,0.55,1.35),vec3(1.0,0.72,1.5),a);o=vec4(c*al,0.0);
#else
 float fr=pow(1.0-nv,2.4);float a=texture2D(noise,u*vec2(3.0,1.5)+vec2(t*0.05,-t*0.12)).g;float al=(fr*0.9+smoothstep(0.72,0.95,a)*0.35)*k*A;o=vec4(vec3(0.75,0.95,1.35)*al,al*0.1);
#endif
 if(o.a+o.r+o.g+o.b<0.004)discard;gl_FragColor=o;}` },
    { attributes: ['position', 'normal', 'uv', 'color'], uniforms: ['world', 'viewProjection', 'time', 'k', 'eye', 'sun', 'sunCol', 'amb'], samplers: ['noise'], defines: ['#define MODE ' + MODES[mode]], needAlphaBlending: true });
  m.setTexture('noise', stage.tex.noise); m.setFloat('k', 1); m.backFaceCulling = false; m.disableDepthWrite = mode !== 'portal' && mode !== 'water'; m.alphaMode = Constants.ALPHA_PREMULTIPLIED;
  m.onBindObservable.add(() => { const e = m.getEffect(); if (!e) return; e.setFloat('time', G.time); e.setVector3('eye', stage.camera.globalPosition); e.setVector3('sun', G.sun); e.setVector3('sunCol', G.sunCol); e.setVector3('amb', G.sky); }); return m;
}
/** Ribbon/tube with a fixed vertex budget, rebuilt in place every frame without allocations. */
export class Strip {
  mesh: Mesh; private P: Float32Array; private N: Float32Array; private C: Float32Array; private U: Float32Array; private a = new Vector3(); private b = new Vector3(); private t = new Vector3(); private u = new Vector3(1, 0, 0);
  constructor(stage: Stage, mat: ShaderMaterial, public seg: number, public sides: number) {
    const w = sides + 1, n = (seg + 1) * w, I: number[] = []; this.P = new Float32Array(n * 3); this.N = new Float32Array(n * 3).fill(0.577); this.C = new Float32Array(n * 4).fill(1); this.U = new Float32Array(n * 2);
    for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) { const a = i * w + j, b = a + w; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const m = this.mesh = new Mesh('strip', stage.scene), v = new VertexData(); v.positions = this.P; v.normals = this.N; v.colors = this.C; v.uvs = this.U; v.indices = I; v.applyToMesh(m, true); m.material = mat; m.isPickable = false; m.alwaysSelectAsActiveMesh = true; m.alphaIndex = 40; m.setEnabled(false);
  }
  /** pts: centre line; rad(i/seg) width; flat ribbons use up as the width direction. */
  set(pt: (t: number, o: Vector3) => void, rad: (t: number) => number, alpha: (t: number) => number, vScale: number, up?: Vector3) {
    const { a, b, t, u, seg, sides } = this, w = sides + 1; let len = 0; const c = new Vector3(), s = new Vector3(); pt(0, a);
    for (let i = 0; i <= seg; i++) {
      const k = i / seg; pt(k, a); pt(Math.min(k + 0.5 / seg, 1), b); pt(Math.max(k - 0.5 / seg, 0), c); b.subtractToRef(c, t); t.normalize(); if (i) { pt((i - 1) / seg, c); len += Vector3.Distance(a, c); }
      if (up) { Vector3.CrossToRef(t, up, u); if (u.lengthSquared() < 1e-4) u.set(1, 0, 0); u.normalize(); } else { const d = Vector3.Dot(u, t); u.subtractInPlace(t.scale(d)); if (u.lengthSquared() < 1e-4) u.set(0.3, 0.9, 0.1); u.normalize(); } Vector3.CrossToRef(t, u, s); const r = rad(k), al = alpha(k);
      for (let j = 0; j < w; j++) { const o = i * w + j, x = j / sides; let dx: number, dy: number, dz: number; if (up) { const q = (x * 2 - 1); dx = u.x * q; dy = u.y * q; dz = u.z * q; this.N[o * 3] = s.x; this.N[o * 3 + 1] = s.y; this.N[o * 3 + 2] = s.z; } else { const q = x * 6.28318, cs = Math.cos(q), sn = Math.sin(q); dx = u.x * cs + s.x * sn; dy = u.y * cs + s.y * sn; dz = u.z * cs + s.z * sn; this.N[o * 3] = dx; this.N[o * 3 + 1] = dy; this.N[o * 3 + 2] = dz; } this.P[o * 3] = a.x + dx * r; this.P[o * 3 + 1] = a.y + dy * r; this.P[o * 3 + 2] = a.z + dz * r; this.U[o * 2] = x; this.U[o * 2 + 1] = len * vScale; this.C[o * 4 + 3] = al; }
    }
    const m = this.mesh; m.updateVerticesData('position', this.P, false, false); m.updateVerticesData('normal', this.N); m.updateVerticesData('uv', this.U); m.updateVerticesData('color', this.C); m.setEnabled(true);
  }
  hide() { this.mesh.setEnabled(false); }
  dispose() { this.mesh.dispose(); }
}
