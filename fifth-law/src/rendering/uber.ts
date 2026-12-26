import { MaterialPluginBase } from '@babylonjs/core/Materials/materialPluginBase';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { MaterialDefines } from '@babylonjs/core/Materials/materialDefines';
import { ShaderLanguage } from '@babylonjs/core/Materials/shaderLanguage';
import type { UniformBuffer } from '@babylonjs/core/Materials/uniformBuffer';
import type { BaseTexture } from '@babylonjs/core/Materials/Textures/baseTexture';
import type { Scene } from '@babylonjs/core/scene';
import type { AbstractEngine } from '@babylonjs/core/Engines/abstractEngine';
import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh';
import type { SubMesh } from '@babylonjs/core/Meshes/subMesh';
import { G, MAX_LIGHTS, SKY_GLSL } from './globals';

export type Kind = 'prop' | 'char' | 'ink' | 'terrain' | 'leaf' | 'grass';
const TEX: Record<Kind, string[]> = { prop: ['detail'], char: ['detail'], ink: [], terrain: ['grass', 'rock', 'path', 'soil'], leaf: ['leaves'], grass: [] };
class FLDefines extends MaterialDefines { FL_PROP = false; FL_CHAR = false; FL_INK = false; FL_TERRAIN = false; FL_LEAF = false; FL_GRASS = false; FL_WAVE = false; }

/** The one surface shader of the game: painted detail + cel ramp + rim + local magic lights + atmosphere.
 *  Rides on StandardMaterial so skinning, instancing and cascaded shadows come from the engine. */
export class FLPlugin extends MaterialPluginBase {
  constructor(mat: StandardMaterial, public kind: Kind, private tex: BaseTexture[], private wave: boolean) { super(mat, 'FL', 90, new FLDefines() as any, false, false); this._pluginManager._addPlugin(this); this._enable(true); }
  getClassName() { return 'FLPlugin'; }
  isCompatible(l: ShaderLanguage) { return l === ShaderLanguage.GLSL; }
  prepareDefinesBeforeAttributes(d: any) { d._needUVs = true; d.FL_PROP = this.kind === 'prop'; d.FL_CHAR = this.kind === 'char'; d.FL_INK = this.kind === 'ink'; d.FL_TERRAIN = this.kind === 'terrain'; d.FL_LEAF = this.kind === 'leaf'; d.FL_GRASS = this.kind === 'grass'; d.FL_WAVE = this.wave; }
  isReadyForSubMesh(_d: MaterialDefines, _s: Scene, _e: AbstractEngine, _m: SubMesh) { return this.tex.every(t => t.isReadyOrNotBlocking()); }
  getSamplers(s: string[]) { TEX[this.kind].forEach(n => s.push('t_' + n)); }
  getUniforms() {
    const u: [string, number, string][] = [['flSun', 4, 'vec4'], ['flSunCol', 4, 'vec4'], ['flAmbS', 4, 'vec4'], ['flAmbG', 4, 'vec4'], ['flHor', 4, 'vec4'], ['flZen', 4, 'vec4'], ['flGlow', 4, 'vec4'], ['flFog', 4, 'vec4'], ['flWind', 4, 'vec4'], ['flGust', 4, 'vec4'], ['flPl', 4, 'vec4']];
    return { ubo: [...u.map(([name, size, type]) => ({ name, size, type })), { name: 'flLP', size: 4, type: 'vec4', arraySize: MAX_LIGHTS }, { name: 'flLC', size: 4, type: 'vec4', arraySize: MAX_LIGHTS }],
      vertex: u.map(([n, , t]) => `uniform ${t} ${n};`).join('\n'), fragment: u.map(([n, , t]) => `uniform ${t} ${n};`).join('\n') + `\nuniform vec4 flLP[${MAX_LIGHTS}];uniform vec4 flLC[${MAX_LIGHTS}];` };
  }
  bindForSubMesh(u: UniformBuffer) {
    const v = (n: string, a: { x: number; y: number; z: number }, w = 0) => u.updateFloat4(n, a.x, a.y, a.z, w), q = (n: string, a: number[]) => u.updateFloat4(n, a[0], a[1], a[2], a[3]);
    v('flSun', G.sun, G.time); v('flSunCol', G.sunCol, G.night); v('flAmbS', G.sky); v('flAmbG', G.ground); v('flHor', G.horizon); v('flZen', G.zenith); v('flGlow', G.glow);
    q('flFog', G.fog); q('flWind', G.wind); q('flGust', G.gust); q('flPl', G.player); u.updateArray('flLP', G.lp as any); u.updateArray('flLC', G.lc as any);
    TEX[this.kind].forEach((n, i) => u.setTexture('t_' + n, this.tex[i]));
  }
  getCustomCode(type: string): Record<string, string> {
    if (type === 'vertex') return {
      CUSTOM_VERTEX_DEFINITIONS: `varying vec4 vC;varying vec4 vX;varying vec3 vR;varying vec3 vRN;varying vec4 vIC;
#if defined(FL_LEAF)||defined(FL_GRASS)||defined(FL_WAVE)
vec3 flWindAt(vec3 wp,float k){float t=flSun.w;float g=sin(dot(wp.xz,flWind.xz)*0.12-t*1.1)*0.5+0.5;g=0.35+g*g*0.9;
 float s=sin(t*2.1+wp.x*0.55+wp.z*0.4)+0.5*sin(t*3.7+wp.x*1.3-wp.z*0.9);vec3 o=vec3(flWind.x,0.0,flWind.z)*(g*0.75+s*0.16)*flWind.y*k;
 vec2 d=wp.xz-flGust.xy;float r=length(d);float b=flGust.w*exp(-pow((r-flGust.z)*0.35,2.0));o.xz+=d/max(r,0.3)*b*k*2.4;return o;}
#endif`,
      CUSTOM_VERTEX_MAIN_BEGIN: `vX=vec4(0.0);vR=position;vRN=normal;vC=vec4(1.0);vIC=vec4(1.0);
#ifdef VERTEXCOLOR
vC=color;
#endif
#if defined(INSTANCESCOLOR)&&defined(INSTANCES)
vIC=instanceColor;
#endif
#ifdef UV1
vX.xy=uv;
#endif
#ifdef UV2
vX.zw=uv2;
#endif`,
      CUSTOM_VERTEX_UPDATE_WORLDPOS: `
#ifdef FL_INK
{float d=(viewProjection*worldPos).w;worldPos.xyz+=normalize(mat3(finalWorld)*normal)*min(d*0.00125,0.02);}
#endif
#ifdef FL_GRASS
{float k=vX.z;vec3 o=flWindAt(worldPos.xyz,k*0.55);vec2 d=worldPos.xz-flPl.xz;float r=length(d);float p=(1.0-smoothstep(0.25,1.15,r))*k*step(abs(worldPos.y-flPl.y),1.6);o.xz+=d/max(r,0.05)*p*0.55;o.y-=p*0.32+dot(o.xz,o.xz)*0.35;
 float far=length(worldPos.xz-flPl.xz);worldPos.y-=smoothstep(flPl.w*0.72,flPl.w,far)*0.9;worldPos.xyz+=o;}
#elif defined(FL_LEAF)
{vec3 o=flWindAt(worldPos.xyz,vX.z*0.34);float t=flSun.w;o.y+=sin(t*2.6+worldPos.x*2.1+worldPos.z*1.7)*0.045*vX.z;worldPos.xyz+=o;}
#elif defined(FL_WAVE)
{worldPos.xyz+=flWindAt(worldPos.xyz,vX.z*0.42);worldPos.y+=sin(flSun.w*3.0+worldPos.x*3.0+worldPos.y*2.0)*0.03*vX.z;}
#endif`,
    };
    const samplers = TEX[this.kind].map(n => `uniform sampler2D t_${n};`).join('');
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `varying vec4 vC;varying vec4 vX;varying vec3 vR;varying vec3 vRN;varying vec4 vIC;${samplers}vec3 flN;${SKY_GLSL}
vec3 flTri(sampler2D s,vec3 p,vec3 n,float k){vec3 w=pow(abs(n),vec3(5.0));w/=w.x+w.y+w.z;return texture2D(s,p.zy*k).rgb*w.x+texture2D(s,p.xz*k).rgb*w.y+texture2D(s,p.xy*k).rgb*w.z;}
vec3 sq(vec3 c){return c*c;}`,
      CUSTOM_FRAGMENT_MAIN_BEGIN: `
#if defined(FL_LEAF)||defined(FL_GRASS)
{float nd=length(vEyePosition.xyz-vPositionW);if(nd<1.7&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))>nd*1.1-0.87)discard;}
#endif
#ifdef FL_LEAF
vec4 flLeaf=texture2D(t_leaves,vX.xy);if(flLeaf.a<0.42)discard;
#endif`,
      // lights are evaluated with N = L, so diffuseBase.r comes back as the pure shadow term
      CUSTOM_FRAGMENT_BEFORE_LIGHTS: `flN=normalize(normalW);normalW=flSun.xyz;`,
      CUSTOM_FRAGMENT_MAIN_END: `
#ifdef FL_INK
{vec3 k=sq(vC.rgb);k=k*k*0.55+k*0.05+vec3(0.004,0.002,0.004);vec3 vd=-viewDirectionW;float dist=length(vEyePosition.xyz-vPositionW);if(vX.x>0.3)discard;
k*=0.4+0.6*(flAmbS.rgb+flSunCol.rgb*0.35);float f=min(1.0-exp(-pow(dist*flFog.x,1.25)),flFog.z);gl_FragColor=vec4(mix(k,flSky(normalize(vec3(vd.x,max(vd.y,0.0)*0.6+0.04,vd.z)),flHor.rgb,flZen.rgb,flGlow.rgb,flSun.xyz),f),1.0);}
#else
{
float shd=clamp(diffuseBase.r,0.0,1.0);vec3 N=flN,L=flSun.xyz,V=viewDirectionW;vec3 alb;float ao=1.0,emi=0.0,met=0.0,wrap=0.0,trans=0.0,rimK=1.0;
#ifdef FL_PROP
alb=sq(vC.rgb)*vIC.rgb;ao=vC.a;emi=vX.x;met=vX.y;float dk=vX.w;vec3 rn=normalize(vRN);vec3 dt=vec3(0.5);
if(dk>0.1){dt=flTri(t_detail,vR,rn,dk<0.3?0.42:dk<0.6?0.5:1.4);float q=dk<0.3?dt.r:dk<0.6?dt.g:dt.b;alb*=mix(0.42,1.62,q);}
if(dk>0.8&&dk<0.94){vec2 p=vec2(abs(rn.x)>0.6?vR.z:vR.x,vR.y)*15.0;vec2 a=abs(fract(p)-0.5),b=abs(fract(p+vec2(0.27,0.22))-0.5);float s=max(smoothstep(0.30,0.34,a.x),smoothstep(0.30,0.34,a.y));float th=max(smoothstep(0.455,0.475,b.x),smoothstep(0.455,0.475,b.y));alb=mix(alb,alb*vec3(0.46,0.44,0.52),s*0.62);alb=mix(alb,vec3(0.35,0.10,0.09),th*0.5);}
if(dk>0.94){vec2 p=vec2(vR.z*7.0,(vR.y+abs(vR.x)*0.6)*8.0);float r0=floor(p.y);p.x+=mod(r0,2.0)*0.5;vec2 f=fract(p)-vec2(0.5,0.0);float sc=length(vec2(f.x*1.1,f.y*0.92));float e=smoothstep(0.42,0.60,sc)-smoothstep(0.60,0.86,sc)*0.6;alb*=1.12-0.42*e+0.10*(0.5-f.y);}
#elif defined(FL_CHAR)
alb=sq(vC.rgb)*vIC.rgb;ao=vC.a;emi=vX.x;met=vX.y;float dk=vX.w;vec3 rn=normalize(vRN);bool skin=dk>0.08&&dk<0.2,hairy=dk>0.3&&dk<0.45,lea=dk>0.55&&dk<0.7,clo=dk>0.7&&dk<0.94;
if(clo){float q=flTri(t_detail,vR,rn,1.4).b;alb*=mix(0.72,1.30,q);}
if(lea){vec3 dt=flTri(t_detail,vR,rn,2.3);alb*=mix(0.70,1.36,dt.r*0.6+dt.g*0.4);}
if(dk>0.8&&dk<0.94){vec2 p=vec2(abs(rn.x)>0.6?vR.z:vR.x,vR.y)*15.0;vec2 a=abs(fract(p)-0.5);float s=max(smoothstep(0.30,0.36,a.x),smoothstep(0.30,0.36,a.y));alb=mix(alb,alb*vec3(0.74,0.72,0.78),s*0.45);}
if(dk>0.94){vec2 p=vec2(vR.z*11.0,(vR.y+abs(vR.x)*0.6)*13.0);float r0=floor(p.y);p.x+=mod(r0,2.0)*0.5;vec2 f=fract(p)-vec2(0.5,0.0);float sc=length(vec2(f.x*1.1,f.y*0.92));float e=smoothstep(0.42,0.60,sc)-smoothstep(0.60,0.86,sc)*0.6;alb*=1.10-0.34*e+0.16*(0.5-f.y);alb+=vec3(0.035,0.05,0.10)*smoothstep(0.62,0.50,sc)*smoothstep(0.30,0.48,sc)*0.6;}
if(hairy){float st=sin(vR.x*520.0+vR.z*430.0+sin(vR.y*60.0)*2.0);alb*=1.0+0.045*st;}
#elif defined(FL_TERRAIN)
vec3 p=vPositionW;vec3 g1=sq(texture2D(t_grass,p.xz*0.17).rgb),g2=sq(texture2D(t_grass,p.zx*0.041+0.3).rgb);float ds=length(vEyePosition.xyz-p);vec3 gr=mix(g1,g2,0.35+0.45*smoothstep(20.0,120.0,ds));gr=mix(gr,vec3(dot(gr,vec3(0.33))),0.16)*vec3(0.80+vC.b*0.55,0.86,0.95-vC.b*0.30)*(0.80+0.25*vC.b);
vec3 rk=sq(flTri(t_rock,p+vec3(0.0,sin(p.x*0.07+p.z*0.05)*2.5,0.0),N,0.075));vec3 rk2=sq(flTri(t_rock,p.zyx,N,0.019));rk=mix(rk,rk2,0.45)*vec3(1.06,1.0,0.97)*1.12;
vec3 pt=sq(texture2D(t_path,p.xz*0.23).rgb)*1.05;vec3 so=sq(texture2D(t_soil,p.xz*0.2).rgb);
float n1=texture2D(t_soil,p.xz*0.09).g;float sl=N.y+(n1-0.45)*0.28;float wr=1.0-smoothstep(0.70,0.79,sl);
alb=mix(gr,so*vec3(1.05,1.0,0.9),smoothstep(0.42,0.6,vC.g+(n1-0.45)*0.9));alb=mix(alb,pt,smoothstep(0.42,0.58,vC.r+(n1-0.45)*0.7));alb=mix(alb,rk,wr);
float moss=wr*smoothstep(0.52,0.70,N.y+n1*0.3)*0.55;alb=mix(alb,gr*0.8,moss);ao=vC.a;rimK=0.25;
#elif defined(FL_LEAF)
float tl=dot(flLeaf.rgb,vec3(0.34));alb=sq(vIC.rgb)*mix(vec3(0.52,0.62,0.72),vec3(1.28,1.22,1.0),smoothstep(0.35,1.0,tl))*(0.55+0.6*flLeaf.rgb);ao=vC.a;wrap=0.38;trans=0.55;rimK=0.35;
if(!gl_FrontFacing&&false)N=-N;
#else
float h=vX.z;alb=mix(sq(vC.rgb)*vIC.rgb,sq(vC.rgb),vX.w);alb*=mix(0.62,1.28,h);ao=mix(0.6,1.0,h);N=normalize(mix(vec3(0.0,1.0,0.0),N,0.25));wrap=0.35;trans=0.6*h;emi=vX.x;rimK=0.0;
#endif
float nl=dot(N,L);float w=(nl+wrap)/(1.0+wrap);float ramp=smoothstep(-0.02,0.20,w)*0.62+smoothstep(0.30,0.72,w)*0.38;float lit=ramp*mix(shd,1.0,0.0);

#ifdef FL_CHAR
{ // painted illustration look: two clean tones, warm shadows, ink-friendly contrast and a bright edge light
float t1=smoothstep(0.02,0.13,nl),t2=smoothstep(0.42,0.62,nl);lit=(t1*0.80+t2*0.20)*mix(shd,1.0,0.0);
float nv=clamp(dot(N,V),0.0,1.0);vec3 as=flAmbS.rgb,ag=flAmbG.rgb;vec3 amb=mix(ag,as,N.y*0.5+0.5);float al=dot(amb,vec3(0.33));amb=mix(amb,vec3(al)*vec3(1.08,1.0,0.98),0.82)*mix(ao,1.0,0.10);
vec3 key=flSunCol.rgb*lit*mix(1.0,ao,0.5);vec3 c=alb*(amb*(skin?1.42:dk>0.94?1.55:1.25)+key*1.02);if(dk>0.94)c+=alb*vec3(0.05,0.035,0.11)*(1.0-lit);if(clo){float fz=1.0-nv;c+=(alb*1.5+vec3(0.018,0.015,0.024))*(fz*fz*0.55+t2*shd*0.25)*(amb+key*0.5)*ao;}
float term=smoothstep(-0.10,0.06,nl)*(1.0-smoothstep(0.08,0.30,nl))*shd;c+=alb*(skin?vec3(0.62,0.16,0.06):vec3(0.22,0.07,0.05))*term*flSunCol.r*0.55;
if(skin){float sh=1.0-lit;c*=mix(vec3(1.0),vec3(1.06,0.93,0.92),sh);float sp=pow(max(dot(N,normalize(L+V)),0.0),26.0);c+=flSunCol.rgb*sp*0.07*shd;}
vec3 H=normalize(L+V+vec3(0.0,0.35,0.0));
if(hairy){float th=dot(N,normalize(V+vec3(0.0,0.55,0.0)));float b=smoothstep(0.90,0.955,th)*(1.0-smoothstep(0.965,0.995,th))+smoothstep(0.93,0.99,dot(N,H))*0.5*shd;c+=(alb*1.6+0.035)*b*(amb+key*0.6)*(0.9+0.12*sin(vR.x*700.0+vR.z*600.0));}
if(lea){float sp=smoothstep(0.72,0.95,dot(N,H));c+=(alb*0.9+0.03)*sp*(0.35+shd*lit)*flSunCol.rgb*0.55;}
if(met>0.02){vec3 R=reflect(-V,N);float bandm=smoothstep(-0.15,0.05,R.y)*(1.0-smoothstep(0.30,0.55,R.y));float sp=smoothstep(0.80,0.93,max(dot(R,L),0.0));vec3 mc=alb*alb*(0.55+amb*0.9)+alb*(0.40+0.9*smoothstep(0.10,0.75,R.y))*(amb*0.75+flSunCol.rgb*0.42)-alb*bandm*0.16*al;mc+=(alb*0.7+vec3(0.35,0.30,0.18))*sp*flSunCol.rgb*(0.35+shd);c=mix(c,mc*mix(ao,1.0,0.45),met);}
// edge light: warm on the sun side, cool sky on the other
float fr=1.0-nv;float side=dot(N,normalize(cross(V,vec3(0.0,1.0,0.0))));vec3 sr=normalize(L-V*dot(L,V)+1e-4);float back=smoothstep(-0.2,0.8,dot(N,sr));float rim=smoothstep(0.56,0.80,fr);
c+=flSunCol.rgb*vec3(1.0,0.86,0.62)*rim*back*(0.05+alb*0.95)*(0.35+0.65*shd)*0.85*mix(ao,1.0,0.25);c+=as*vec3(0.55,0.72,1.25)*smoothstep(0.62,0.88,fr)*(1.0-back)*(0.05+alb*0.55)*0.75*ao;
vec3 pl=vec3(0.0);for(int i=0;i<${MAX_LIGHTS};i++){vec3 d=flLP[i].xyz-vPositionW;float r=length(d);float a=clamp(1.0-r/max(flLP[i].w,0.001),0.0,1.0);pl+=flLC[i].rgb*a*a*(0.35+0.65*max(dot(N,d/max(r,0.01)),0.0));}c+=alb*pl*mix(ao,1.0,0.4);
c+=alb*emi*emi*3.4*flFog.w;
vec3 vd=-V;float dist=length(vEyePosition.xyz-vPositionW);float hf=exp(-max(vPositionW.y-6.0,0.0)*flFog.y);float f=1.0-exp(-pow(dist*flFog.x,1.25)*(0.35+0.65*hf));f=min(f,flFog.z);
c=mix(c,flSky(normalize(vec3(vd.x,max(vd.y,0.0)*0.6+0.04,vd.z)),flHor.rgb,flZen.rgb,flGlow.rgb,L),f);gl_FragColor=vec4(c,1.0);return;}
#endif
float nv=clamp(dot(N,V),0.0,1.0);vec3 amb=mix(flAmbG.rgb,flAmbS.rgb,N.y*0.5+0.5)*mix(ao,1.0,0.12);
vec3 dir=flSunCol.rgb*lit*mix(1.0,ao,0.45);
float band=smoothstep(0.0,0.14,w)*(1.0-smoothstep(0.14,0.42,w))*shd;vec3 c=alb*(amb+dir);c+=alb*alb*vec3(1.0,0.42,0.30)*flSunCol.r*band*0.30;
c+=alb*flSunCol.rgb*vec3(1.05,1.1,0.45)*trans*pow(clamp(dot(-V,L)*0.5+0.5,0.0,1.0),3.0)*shd*0.9;
float rim=pow(1.0-nv,3.2)*rimK;c+=(flAmbS.rgb*0.55+flSunCol.rgb*0.16*(0.35+lit))*rim*(0.25+alb*1.1)*ao;
if(met>0.02){vec3 R=reflect(-V,N);vec3 e=flSky(vec3(R.x,abs(R.y),R.z),flHor.rgb,flZen.rgb,flGlow.rgb,L);e=mix(flAmbG.rgb*0.8,e,smoothstep(-0.35,0.25,R.y));float sp=smoothstep(0.72,0.93,max(dot(R,L),0.0));vec3 mc=alb*(e*1.5+flAmbS.rgb*0.4)*mix(ao,1.0,0.3)+alb*flSunCol.rgb*(lit*0.55+sp*shd*2.2);c=mix(c,mc,met);}
vec3 pl=vec3(0.0);for(int i=0;i<${MAX_LIGHTS};i++){vec3 d=flLP[i].xyz-vPositionW;float r=length(d);float a=clamp(1.0-r/max(flLP[i].w,0.001),0.0,1.0);pl+=flLC[i].rgb*a*a*(0.35+0.65*max(dot(N,d/max(r,0.01)),0.0));}c+=alb*pl*mix(ao,1.0,0.4);
c+=alb*emi*emi*3.4*flFog.w;
vec3 vd=-V;float dist=length(vEyePosition.xyz-vPositionW);float hf=exp(-max(vPositionW.y-6.0,0.0)*flFog.y);float f=1.0-exp(-pow(dist*flFog.x,1.25)*(0.35+0.65*hf));f=min(f,flFog.z);
vec3 fc=flSky(normalize(vec3(vd.x,max(vd.y,0.0)*0.6+0.04,vd.z)),flHor.rgb,flZen.rgb,flGlow.rgb,L);c=mix(c,fc,f);
gl_FragColor=vec4(c,1.0);}
#endif`,
    };
  }
}
export type Mats = Record<string, StandardMaterial>;
export function makeMaterial(scene: Scene, name: string, kind: Kind, tex: Record<string, BaseTexture>, o: { twoSided?: boolean; wave?: boolean } = {}) {
  const m = new StandardMaterial(name, scene); m.specularColor.set(0, 0, 0); m.backFaceCulling = !o.twoSided; m.maxSimultaneousLights = 1; m.fogEnabled = false;
  if (kind === 'leaf') { m.diffuseTexture = tex.leaves; m.useAlphaFromDiffuseTexture = false; }
  new FLPlugin(m, kind, TEX[kind].map(n => tex[n]), !!o.wave); return m;
}
export const instanceable = (m: AbstractMesh) => { m.isPickable = false; m.doNotSyncBoundingInfo = true; };
