import { ShaderMaterial } from '@babylonjs/core/Materials/shaderMaterial';
import { CreateSphere } from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import type { Stage } from './stage';
import { G, SKY_GLSL } from './globals';
import { rng } from '../core/math';
/** Sky dome (gradient, sun, moon, stars, aurora, high cirrus) plus a ring of baked, relit cumulus. */
export class Sky {
  private dome: ShaderMaterial; private cloud: ShaderMaterial; private dMesh: Mesh;
  constructor(private stage: Stage) {
    const s = stage.scene; const u = ['world', 'viewProjection', 'hor', 'zen', 'glow', 'sun', 'sunCol', 'amb', 'time', 'night', 'eye'];
    this.dome = new ShaderMaterial('sky', s, { vertexSource: `precision highp float;attribute vec3 position;uniform mat4 world,viewProjection;varying vec3 d;void main(){d=position;vec4 p=viewProjection*world*vec4(position,1.0);gl_Position=p.xyww;gl_Position.z=p.w*0.99999;}`,
      fragmentSource: `precision highp float;varying vec3 d;uniform vec3 hor,zen,glow,sun,sunCol;uniform float time,night;uniform sampler2D noise;${SKY_GLSL}
float h3(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
void main(){vec3 v=normalize(d);vec3 c=flSky(v,hor,zen,glow,sun);float up=max(v.y,0.0);
 if(v.y<0.0){vec3 deep=mix(hor*0.92,mix(zen,hor,0.35),smoothstep(0.0,0.7,-v.y));c=deep;}
 float s=dot(v,sun);float disc=smoothstep(0.99935,0.9996,s);c+=mix(vec3(6.0,4.6,2.6),vec3(1.5,1.6,2.1),night)*disc*(0.3+0.7*max(sunCol.r,sunCol.b)*0.5);c+=mix(vec3(1.0,0.75,0.4),vec3(0.30,0.36,0.62),night)*pow(max(s,0.0),420.0)*0.8;
 if(night>0.01&&v.y>0.0){vec3 q=v*210.0;vec3 id=floor(q);float r=h3(id);vec3 f=fract(q)-0.5;float st=step(0.9925,r)*smoothstep(0.34,0.0,length(f))*(0.65+0.35*sin(time*(0.6+r*0.8)+r*90.0));c+=st*vec3(0.85,0.9,1.1)*1.5*night*smoothstep(0.03,0.35,v.y);
  float band=exp(-pow(dot(v,normalize(vec3(0.5,0.35,-0.75)))*3.4,2.0));vec2 m=v.xz/(0.4+v.y);float n=texture2D(noise,m*0.35).r;c+=band*(0.35+n*n*1.5)*vec3(0.16,0.15,0.34)*night*0.8;
  float a=texture2D(noise,vec2(v.x*0.8+time*0.004,0.2)).r;float y=v.y*2.4-0.45-a*0.7;float cur=exp(-y*y*7.0)*(0.35+0.65*texture2D(noise,vec2(v.x*2.2-time*0.01,v.y*0.25)).b)*smoothstep(-0.2,0.6,v.z);c+=cur*mix(vec3(0.05,0.50,0.42),vec3(0.34,0.16,0.62),clamp(v.y*2.0,0.0,1.0))*night*0.42;}
 if(v.y>0.02){vec2 p=v.xz/(v.y+0.16)*0.17+time*0.0009;float n=texture2D(noise,p).r*0.6+texture2D(noise,p*vec2(3.1,1.7)+0.2).r*0.4;float w=smoothstep(0.55,0.82,n)*smoothstep(0.02,0.3,v.y)*0.5;c=mix(c,hor*0.55+sunCol*0.42,w);}
 gl_FragColor=vec4(c,1.0);}` }, { attributes: ['position'], uniforms: u, samplers: ['noise'] });
    this.dome.setTexture('noise', stage.tex.noise); this.dome.backFaceCulling = false; this.dome.disableDepthWrite = true;
    this.dMesh = CreateSphere('sky', { diameter: 200, segments: 24 }, s); this.dMesh.material = this.dome; this.dMesh.infiniteDistance = true; this.dMesh.isPickable = false; this.dMesh.alwaysSelectAsActiveMesh = true; this.dMesh.renderingGroupId = 0; this.dMesh.alphaIndex = -10;
    // cumulus: camera-independent cards placed on two shells, plus a sea of clouds under the island
    const r = rng(11), P: number[] = [], C: number[] = [], U: number[] = [], K: number[] = [], I: number[] = [];
    const add = (x: number, y: number, z: number, w: number, h: number, k: number, spd: number, tone: number) => { const o = P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push(x, y, z); C.push(a * w, b * h); const cx = (k & 1) * 0.5, cy = (k >> 1) * 0.5, m = 0.004; U.push(cx + (a > 0 ? 0.5 - m : m), cy + (b > 0 ? m : 0.5 - m)); K.push(spd, tone); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    const cards: number[][] = [];
    for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283 + r() * 0.2, d = 1700 + r() * 900, w = 330 + r() * 420; cards.push([Math.cos(a) * d, 60 + r() * 150 + w * 0.22, Math.sin(a) * d, w, w * (0.75 + r() * 0.3), i & 3, 1, 0]); }
    for (let i = 0; i < 26; i++) { const a = r() * 6.283, d = 800 + r() * 900, w = 110 + r() * 190; cards.push([Math.cos(a) * d, 270 + r() * 330, Math.sin(a) * d, w, w * 0.8, (r() * 4) | 0, 1.5, 0]); }
    for (let i = 0; i < 150; i++) { const a = r() * 6.283, d = 330 + Math.sqrt(r()) * 1700, w = 150 + r() * 240 + d * 0.08; cards.push([Math.cos(a) * d, -165 - r() * 50 - d * 0.035, Math.sin(a) * d, w, w * 0.55, (r() * 4) | 0, 0.4, 1]); }
    cards.sort((a, b) => Math.hypot(b[0], b[2]) - Math.hypot(a[0], a[2])); for (const c of cards) (add as any)(...c);
    this.cloud = new ShaderMaterial('clouds', s, { vertexSource: `precision highp float;attribute vec3 position;attribute vec2 uv;attribute vec2 uv2;attribute vec2 uv3;uniform mat4 viewProjection;uniform vec3 eye;uniform float time;varying vec2 vU;varying vec3 vP;varying float vT;
void main(){float a=time*0.00045*uv3.x;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));vec3 p=position;p.xz=R*p.xz;vec3 f=normalize(vec3(eye.x-p.x,0.0,eye.z-p.z)+vec3(0.001));vec3 r=vec3(f.z,0.0,-f.x);float sq=uv3.y>0.5?clamp((eye.y-p.y)/500.0,0.0,0.5):0.0;vec3 u=normalize(mix(vec3(0,1,0),-f,sq));p+=r*uv2.x+u*uv2.y;vU=uv;vP=p;vT=uv3.y;gl_Position=viewProjection*vec4(p,1.0);}`,
      fragmentSource: `precision highp float;varying vec2 vU;varying vec3 vP;varying float vT;uniform sampler2D clouds;uniform vec3 hor,zen,glow,sun,sunCol,amb,eye;uniform float night;${SKY_GLSL}
void main(){vec4 t=texture2D(clouds,vU);if(t.a<0.01)discard;vec3 v=normalize(vP-eye);float l=smoothstep(0.05,0.80,t.r);vec3 c=mix(amb*0.70+hor*0.24+zen*0.16,sunCol*0.40+amb*0.22+hor*0.10+0.06,l);c+=amb*(t.g-0.55)*0.50;
 float back=pow(max(dot(v,sun),0.0),5.0);c+=glow*back*(1.0-t.a*0.6)*0.9;float d=length(vP-eye);vec3 fc=flSky(normalize(vec3(v.x,max(v.y,0.0)*0.6+0.05,v.z)),hor,zen,glow,sun);c=mix(c,fc,clamp(d/4600.0,0.0,vT>0.5?0.74:0.52));
 float a=t.a*smoothstep(12.0,110.0,d);gl_FragColor=vec4(c,a);}` }, { attributes: ['position', 'uv', 'uv2', 'uv3'], uniforms: u, samplers: ['clouds'], needAlphaBlending: true });
    this.cloud.setTexture('clouds', stage.tex.clouds); this.cloud.backFaceCulling = false; this.cloud.disableDepthWrite = true;
    const m = new Mesh('clouds', s), vd = new VertexData(); vd.positions = P; vd.uvs = U; vd.uvs2 = C; vd.uvs3 = K; vd.indices = I; vd.applyToMesh(m); m.material = this.cloud; m.isPickable = false; m.alwaysSelectAsActiveMesh = true; m.alphaIndex = 0;
  }
  update() {
    for (const m of [this.dome, this.cloud]) { m.setVector3('hor', G.horizon); m.setVector3('zen', G.zenith); m.setVector3('glow', G.glow); m.setVector3('sun', G.sun); m.setVector3('sunCol', G.sunCol); m.setVector3('amb', G.sky); m.setFloat('time', G.time); m.setFloat('night', G.night); m.setVector3('eye', this.stage.camera.globalPosition); }
  }
}
