import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { Stage } from '../rendering/stage';
import { G, SKY_GLSL } from '../rendering/globals';
import { POOLS } from './village';
import { clamp, smooth } from '../core/math';
import { brookLine, FALL, heightAt, type Isle, ISLES, VEILS, isleHeight, RIVER_S, RIVER_TS } from './layout';
/** Flowing stylised water. uv = metres along/across the current; color = (depth, shore foam, fall amount, edge fade). */
export class Water {
  mat: ShaderMaterial; ripples: number[][] = [];
  constructor(private stage: Stage) {
    this.mat = new ShaderMaterial('water', stage.scene, { vertexSource: `precision highp float;attribute vec3 position;attribute vec3 normal;attribute vec2 uv;attribute vec4 color;uniform mat4 world,viewProjection;uniform float time;varying vec3 vP,vN;varying vec2 vU;varying vec4 vC;
void main(){vec3 p=(world*vec4(position,1.0)).xyz;float calm=1.0-color.z;p.y+=calm*(sin(p.x*0.7+time*1.3)*0.025+sin(p.z*0.9-time*1.1)*0.025);p+=normal*color.z*sin(uv.x*2.3+uv.y*0.35-time*5.0)*0.10;vP=p;vN=normal;vU=uv;vC=color;gl_Position=viewProjection*vec4(p,1.0);}`,
      fragmentSource: `precision highp float;varying vec3 vP,vN;varying vec2 vU;varying vec4 vC;uniform vec3 eye,hor,zen,glow,sun,sunCol,amb;uniform float time,night;uniform vec4 rip[4];uniform sampler2D noise;${SKY_GLSL}
void main(){vec3 V=normalize(eye-vP);float dist=length(eye-vP);float t=time;
 if(vC.z>0.5){vec2 q=vec2(vU.x*0.16,vU.y*0.045-t*0.62);float a=texture2D(noise,q).b;float b=texture2D(noise,q*vec2(2.3,1.6)+vec2(0.3,-t*0.35)).b;float c=texture2D(noise,q*vec2(0.6,2.4)+vec2(0.7,-t*0.25)).r;
  float s=smoothstep(0.36,0.74,a*0.55+b*0.35+c*0.22);float ed=1.0-vC.y;vec3 deep=vec3(0.05,0.36,0.62),lite=vec3(0.62,0.90,1.0);vec3 w=mix(deep,lite,s);w=mix(w,vec3(1.0),smoothstep(0.60,0.80,a*0.5+b*0.5)*0.75+vC.x*0.55);
  vec3 L=amb*0.95+sunCol*0.52;w*=L;w+=vec3(0.10,0.32,0.55)*night*s*0.7;float al=clamp((0.55+0.55*s+vC.x*0.4)*smoothstep(0.0,0.22,ed)*vC.w,0.0,0.97);al*=mix(1.0,smoothstep(0.25,0.6,a+0.25*ed),1.0-smoothstep(0.1,0.5,ed));
  vec3 fc=flSky(normalize(vec3(-V.x,max(-V.y,0.0)*0.6+0.04,-V.z)),hor,zen,glow,sun);w=mix(w,fc,min(1.0-exp(-pow(dist*0.00112,1.25)),0.85));gl_FragColor=vec4(w,al);return;}
 vec2 f=vec2(vU.x,vU.y-t*1.15)*0.10;vec2 g=vP.xz*0.06;float n1=texture2D(noise,f).r,n2=texture2D(noise,g+vec2(t*0.013,-t*0.017)).r,n3=texture2D(noise,f*2.7+0.4).r;
 float lod=1.0/(1.0+dist*0.018);vec2 d=(vec2(n1,n2)+vec2(n3,n1)*0.6-0.8);vec3 N=normalize(vec3(d.x*0.55*lod,1.0,d.y*0.55*lod));
 for(int i=0;i<4;i++){float r=length(vP.xz-rip[i].xy);float w=rip[i].z;float k=rip[i].w*exp(-pow((r-w)*2.6,2.0));N.xz+=(vP.xz-rip[i].xy)/max(r,0.1)*k*0.8;}N=normalize(N);
 float dep=vC.x*4.0;float nv=max(dot(N,V),0.0);float fr=0.04+0.96*pow(1.0-nv,4.0);vec3 R=reflect(-V,N);R.y=abs(R.y)+0.03;vec3 sk=flSky(normalize(R),hor,zen,glow,sun);
 vec3 L=amb*0.8+sunCol*0.62;vec3 sh=vec3(0.16,0.66,0.62),md=vec3(0.03,0.36,0.55),dp=vec3(0.012,0.13,0.36);vec3 b=mix(sh,md,smoothstep(0.15,1.3,dep));b=mix(b,dp,smoothstep(1.4,3.6,dep));b*=L;
 float ca=texture2D(noise,vP.xz*0.21+d*0.05+t*0.02).g*texture2D(noise,vP.zx*0.17-t*0.015).g;b+=sunCol*vec3(0.5,0.8,0.7)*smoothstep(0.42,0.78,ca)*0.42*exp(-dep*0.8);
 vec3 c=mix(b,sk*0.95,clamp(fr,0.0,0.82));float sp=pow(max(dot(normalize(R),sun),0.0),220.0);c+=sunCol*smoothstep(0.25,0.8,sp)*2.6;float gl=step(0.80,texture2D(noise,vP.xz*0.9+t*0.03).r*0.55+texture2D(noise,vP.zx*0.71-t*0.04).r*0.55)*lod;c+=sunCol*gl*0.6;
 float st=texture2D(noise,vec2(vU.x*0.11,vU.y*0.035-t*0.055)).b;float cur=smoothstep(0.60,0.78,st*0.7+n1*0.35);float fo=vC.y;float ln=smoothstep(0.50,0.62,fo+(n3-0.5)*0.62+0.10*sin(fo*16.0-t*1.8));float foam=max(ln,cur*mix(0.30,0.05,smoothstep(2.4,3.6,dep)))*0.92;c=mix(c,(amb*0.7+sunCol*0.62)*vec3(0.93,0.98,1.0),foam);
 vec3 fc=flSky(normalize(vec3(-V.x,max(-V.y,0.0)*0.6+0.04,-V.z)),hor,zen,glow,sun);float fg=min(1.0-exp(-pow(dist*0.00112,1.25)),0.9);c=mix(c,fc,fg);
 float al=mix(clamp(0.50+dep*0.32+fr*0.5,0.0,0.96),1.0,max(foam*0.7,fg))*vC.w;gl_FragColor=vec4(c,al);}` }, { attributes: ['position', 'normal', 'uv', 'color'], uniforms: ['world', 'viewProjection', 'time', 'eye', 'hor', 'zen', 'glow', 'sun', 'sunCol', 'amb', 'night', 'rip'], samplers: ['noise'], needAlphaBlending: true });
    this.mat.setTexture('noise', stage.tex.noise); this.mat.backFaceCulling = false; this.mat.disableDepthWrite = false;
    this.ribbon(RIVER_S); this.brook(); this.ribbon(RIVER_TS.filter(p => p[1] > 104));
    this.fall(FALL.x, 104.6, FALL.top, FALL.bottom - 0.4, FALL.w, 0, -1, 6.5); this.fall(0, -289, 4.5, -170, 9, 0, -1, 9, true); for (const v of VEILS) this.fall(v.x, v.z, v.top, 11, v.w, 0, -1, v.z - v.base + 5.5, 0.72);
    for (const x of POOLS) this.fall(x, 43.1, 16.9, 10.35, 0.95, 0, -1, 1.9);
    this.cascades(ISLES);
  }
  /** Thin falls that spill over the rims of floating isles. */
  cascades(list: Isle[]) { const out: Mesh[] = [];
    for (const I of list) for (let k = 0; k < (I.fall ?? 0); k++) { const a = I.kind === 'castle' ? [-1.57 - 0.62, -1.57 + 0.62, 0.35][k] + (I.seed > 20 ? 1.9 : 0) : I.seed * 1.7 + k * 2.1, x = I.x + Math.cos(a) * I.r * 0.955, z = I.z + Math.sin(a) * I.r * 0.955; out.push(this.fall(x, z, isleHeight(I, I.x + Math.cos(a) * I.r * 0.9, I.z + Math.sin(a) * I.r * 0.9) + 0.4, I.y - I.r * (I.kind === 'castle' ? 1.5 : 1.9), I.r * (I.kind === 'castle' ? 0.075 : 0.085), Math.cos(a), Math.sin(a), I.r * 0.12, true)); } return out;
  }
  private build(name: string, P: number[], N: number[], U: number[], C: number[], I: number[], live = false) { const m = new Mesh(name, this.stage.scene), v = new VertexData(); v.positions = P; v.normals = N; v.uvs = U; v.colors = C; v.indices = I; v.applyToMesh(m, live); m.material = this.mat; m.isPickable = false; m.hasVertexAlpha = false; m.freezeWorldMatrix(); return m; }
  private ribbon(L: number[][], side = 5) {
    const P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], I: number[] = [], K = 22; let s = 0;
    L.forEach((p, i) => { const a = L[Math.max(i - 1, 0)], b = L[Math.min(i + 1, L.length - 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l, W = p[3] + side; if (i) s += Math.hypot(p[0] - L[i - 1][0], p[1] - L[i - 1][1]); for (let k = 0; k <= K; k++) { const o = (k / K * 2 - 1) * W, x = p[0] + nx * o, z = p[1] + nz * o, d = p[2] - heightAt(x, z); P.push(x, p[2], z); N.push(0, 1, 0); U.push(o, s); C.push(clamp(d / 4), 1 - smooth(0, 0.6, d), 0, 1); } });
    for (let i = 0; i < L.length - 1; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + K + 1; if (Math.max(C[a * 4], C[b * 4], C[a * 4 + 4], C[b * 4 + 4]) <= 0) continue; I.push(a, b, a + 1, a + 1, b, b + 1); }
    this.build('river', P, N, U, C, I);
  }
  /** Curved sheet: leaves the lip horizontally, then falls. fx,fz = outward direction. */
  private fall(x: number, z: number, y0: number, y1: number, w: number, fx: number, fz: number, throwD: number, fade: boolean | number = false) {
    const P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], I: number[] = [], K = 14, M = 30, H = y0 - y1;
    for (let layer = 0; layer < 2; layer++) { const o = P.length / 3; for (let j = 0; j <= M; j++) for (let k = 0; k <= K; k++) { const t = j / M, u = k / K * 2 - 1, drop = Math.pow(t, 1.5) * H, out = throwD * (0.15 + Math.pow(t, 0.5) * 0.85) + layer * 0.8, ww = w * (1 + t * 0.16) * (layer ? 0.7 : 1), bulge = (1 - u * u) * 0.9; P.push(x + fx * (out + bulge) - fz * u * ww, y0 - drop + (layer ? -0.1 : 0), z + fz * (out + bulge) + fx * u * ww); N.push(fx, 0.25, fz); U.push(u * ww + layer * 17, drop + t * 4); C.push(smooth(0.82, 1, t) * (fade ? 0 : 1) + (1 - smooth(0, 0.08, t)) * 0.5, Math.abs(u), 1, fade ? 1 - smooth(fade === true ? 0.45 : fade, 1, t) : 1); } for (let j = 0; j < M; j++) for (let k = 0; k < K; k++) { const a = o + j * (K + 1) + k, b = a + K + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } }
    return this.build('fall', P, N, U, C, I);
  }
  /** The brook that leaves the beavers' hollow. */
  brook() { this.ribbon(brookLine(), 1.2); }
  /** Still water at one level over uneven ground: only the cells that really hold water are drawn. Built in slices, so it never holds up a frame. */
  async still(x: number, z: number, r: number, y: number, n: number, rest: () => Promise<unknown>) {
    const H = new Float32Array((n + 1) * (n + 1)), id = new Int32Array(H.length).fill(-1), P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], I: number[] = [], X = (i: number) => x + (i / n * 2 - 1) * r, Z = (j: number) => z + (j / n * 2 - 1) * r; for (let j = 0; j <= n; j++) { for (let i = 0; i <= n; i++) H[j * (n + 1) + i] = heightAt(X(i), Z(j)); if (j % 6 === 5) await rest(); }
    const v = (k: number) => { if (id[k] >= 0) return id[k]; const i = k % (n + 1), j = k / (n + 1) | 0, d = y - H[k], a = X(i), b = Z(j); P.push(a, y, b); N.push(0, 1, 0); U.push(a * .32, b); C.push(clamp(d / 4), 1 - smooth(0, .45, d), 0, H[k] < -50 ? 0 : 1); return id[k] = P.length / 3 - 1; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, L = [a, a + 1, a + n + 1, a + n + 2]; if (Math.min(...L.map(k => H[k])) > y + .05 || Math.max(...L.map(k => H[k])) < -50) continue; const [p, q, s, t] = L.map(v); I.push(p, s, q, q, s, t); }
    return this.build('still', P, N, U, C, I);
  }
  /** Still water in a hollow whose level can change. */
  pool(x: number, z: number, r: number) {
    const n = 34, P: number[] = [], N: number[] = [], U: number[] = [], C: number[] = [], I: number[] = [], H: number[] = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const a = x + (i / n * 2 - 1) * r, b = z + (j / n * 2 - 1) * r; H.push(heightAt(a, b)); P.push(a, 0, b); N.push(0, 1, 0); U.push(a * .32, b); C.push(0, 0, 0, 0); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const m = this.build('pool', P, N, U, C, I, true); return { m, set: (y: number) => { for (let i = 0; i < H.length; i++) { const d = y - H[i], out = Math.hypot(P[i * 3] - x, P[i * 3 + 2] - z) > r; P[i * 3 + 1] = y; C[i * 4] = clamp(d / 4); C[i * 4 + 1] = (1 - smooth(0, .4, d)) * .75; C[i * 4 + 3] = d > -.5 && !out ? 1 : 0; } m.updateVerticesData('position', P); m.updateVerticesData('color', C); m.refreshBoundingInfo(); } };
  }
  ripple(x: number, z: number, k = 1) { this.ripples.unshift([x, z, 0.1, k]); this.ripples.length = Math.min(4, this.ripples.length); }
  update(dt: number) {
    const m = this.mat; m.setFloat('time', G.time); m.setFloat('night', G.night); m.setVector3('eye', this.stage.camera.globalPosition); m.setVector3('hor', G.horizon); m.setVector3('zen', G.zenith); m.setVector3('glow', G.glow); m.setVector3('sun', G.sun); m.setVector3('sunCol', G.sunCol); m.setVector3('amb', G.sky);
    for (const r of this.ripples) { r[2] += dt * 2.6; r[3] *= Math.exp(-dt * 1.5); } const a: number[] = []; for (let i = 0; i < 4; i++) a.push(...(this.ripples[i] ?? [0, 0, 0, 0])); m.setArray4('rip', a);
  }
}
