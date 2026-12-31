import { BindBonesParameters } from '@babylonjs/core/Materials/materialHelper.functions';
import { FAR } from '../world/far';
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
const TEX: Record<Kind, string[]> = { prop: ['mats', 'soil'], char: ['detail'], ink: [], terrain: ['mats', 'grass', 'soil'], leaf: ['leaves'], grass: [] };
class FLDefines extends MaterialDefines { FL_PROP = false; FL_CHAR = false; FL_INK = false; FL_TERRAIN = false; FL_LEAF = false; FL_GRASS = false; FL_WAVE = false; FL_DECAL = false; FL_GHOST = false; }

/** The one surface shader of the game: painted detail + cel ramp + rim + local magic lights + atmosphere.
 *  Rides on StandardMaterial so skinning, instancing and cascaded shadows come from the engine. */
export class FLPlugin extends MaterialPluginBase {
  constructor(mat: StandardMaterial, public kind: Kind, private tex: BaseTexture[], private wave: boolean, decal: FLPlugin['decal'] = null, private ghost = false) { super(mat, 'FL', 90, new FLDefines() as any, false, false); this.decal = decal; this._pluginManager._addPlugin(this); this._enable(true); }
  /** a painted sign on a dragon: 16 by 12 cells laid over the resting body; on props, a whole painted cloth */ decal: { tex: BaseTexture; c: number[] } | null = null;
  getClassName() { return 'FLPlugin'; }
  isCompatible(l: ShaderLanguage) { return l === ShaderLanguage.GLSL; }
  prepareDefinesBeforeAttributes(d: any) { d._needUVs = true; d.FL_PROP = this.kind === 'prop'; d.FL_CHAR = this.kind === 'char'; d.FL_INK = this.kind === 'ink'; d.FL_TERRAIN = this.kind === 'terrain'; d.FL_LEAF = this.kind === 'leaf'; d.FL_GRASS = this.kind === 'grass'; d.FL_WAVE = this.wave; d.FL_DECAL = !!this.decal; d.FL_GHOST = this.ghost; }
  isReadyForSubMesh(_d: MaterialDefines, _s: Scene, _e: AbstractEngine, _m: SubMesh) { return this.tex.every(t => t.isReadyOrNotBlocking()); }
  getSamplers(s: string[]) { TEX[this.kind].forEach(n => s.push('t_' + n)); if (this.decal) s.push('t_decal'); }
  getUniforms() {
    const u: [string, number, string][] = [['flSun', 4, 'vec4'], ['flSunCol', 4, 'vec4'], ['flAmbS', 4, 'vec4'], ['flAmbG', 4, 'vec4'], ['flHor', 4, 'vec4'], ['flZen', 4, 'vec4'], ['flGlow', 4, 'vec4'], ['flFog', 4, 'vec4'], ['flWind', 4, 'vec4'], ['flGust', 4, 'vec4'], ['flPl', 4, 'vec4'], ['flRun', 4, 'vec4']]; if (this.decal) u.push(['flDecal', 4, 'vec4']);
    return { ubo: [...u.map(([name, size, type]) => ({ name, size, type })), { name: 'flLP', size: 4, type: 'vec4', arraySize: MAX_LIGHTS }, { name: 'flLC', size: 4, type: 'vec4', arraySize: MAX_LIGHTS }],
      vertex: u.map(([n, , t]) => `uniform ${t} ${n};`).join('\n'), fragment: u.map(([n, , t]) => `uniform ${t} ${n};`).join('\n') + `\nuniform vec4 flLP[${MAX_LIGHTS}];uniform vec4 flLC[${MAX_LIGHTS}];` };
  }
  bindForSubMesh(u: UniformBuffer) {
    const v = (n: string, a: { x: number; y: number; z: number }, w = 0) => u.updateFloat4(n, a.x, a.y, a.z, w), q = (n: string, a: number[]) => u.updateFloat4(n, a[0], a[1], a[2], a[3]);
    v('flSun', G.sun, G.time); v('flSunCol', G.sunCol, G.night); v('flAmbS', G.sky); v('flAmbG', G.ground); v('flHor', G.horizon); v('flZen', G.zenith); v('flGlow', G.glow);
    q('flFog', G.fog); q('flWind', G.wind); q('flGust', G.gust); q('flPl', G.player); q('flRun', G.run); u.updateArray('flLP', G.lp as any); u.updateArray('flLC', G.lc as any);
    TEX[this.kind].forEach((n, i) => u.setTexture('t_' + n, this.tex[i])); if (this.decal) { u.setTexture('t_decal', this.decal.tex); u.updateFloat4('flDecal', this.decal.c[0], this.decal.c[1], this.decal.c[2], 0); }
  }
  getCustomCode(type: string): Record<string, string> {
    if (type === 'vertex') return {
      CUSTOM_VERTEX_DEFINITIONS: `varying vec4 vC;varying vec4 vX;varying vec3 vR;varying vec3 vRN;varying vec4 vIC;varying vec2 vM;varying vec3 vT0;varying vec3 vT1;varying float vS;
#if defined(FL_LEAF)||defined(FL_GRASS)||defined(FL_WAVE)||defined(FL_CHAR)||defined(FL_INK)
vec3 flWindAt(vec3 wp,float k){float t=flSun.w;float g=sin(dot(wp.xz,flWind.xz)*0.12-t*1.1)*0.5+0.5;g=0.35+g*g*0.9;
 float s=sin(t*2.1+wp.x*0.55+wp.z*0.4)+0.5*sin(t*3.7+wp.x*1.3-wp.z*0.9);vec3 o=vec3(flWind.x,0.0,flWind.z)*(g*0.75+s*0.16)*flWind.y*k;
 vec2 d=wp.xz-flGust.xy;float r=length(d);float b=flGust.w*exp(-pow((r-flGust.z)*0.35,2.0));o.xz+=d/max(r,0.3)*b*k*2.4;return o;}
/* what hangs on the founder trails behind the movement */
vec3 flTrail(vec3 p){return flRun.xyz*(1.0-smoothstep(1.3,2.4,distance(p,flPl.xyz+vec3(0.0,1.0,0.0))));}
#endif`,
      CUSTOM_VERTEX_MAIN_BEGIN: `vX=vec4(0.0);vR=position;vRN=normal;vC=vec4(1.0);vIC=vec4(1.0);vM=vec2(-999.0);
#ifdef UV3
vM=uv3;
#endif
#ifdef VERTEXCOLOR
vC=color;
#endif
#if defined(INSTANCESCOLOR)&&defined(INSTANCES)
vIC=instanceColor;
#endif
#if defined(FL_LEAF)&&defined(VERTEXCOLOR)&&!defined(INSTANCES)
vIC=vec4(color.rgb,1.0);
#endif
#ifdef UV1
vX.xy=uv;
#endif
#ifdef UV2
vX.zw=uv2;
#endif`,
      CUSTOM_VERTEX_UPDATE_WORLDPOS: `vS=length(mat3(finalWorld)[0]);vT0=normalize(mat3(finalWorld)[0]);vT1=normalize(mat3(finalWorld)[1]);
#ifdef FL_INK
{float d=(viewProjection*worldPos).w;worldPos.xyz+=normalize(mat3(finalWorld)*normal)*min(d*0.00078,0.013);}
#endif
#ifdef FL_GRASS
{float k=vX.z;vec3 o=flWindAt(worldPos.xyz,k*0.55);vec2 d=worldPos.xz-flPl.xz;float r=length(d);float p=(1.0-smoothstep(0.25,1.15,r))*k*step(abs(worldPos.y-flPl.y),1.6);o.xz+=d/max(r,0.05)*p*0.55;o.y-=p*0.32+dot(o.xz,o.xz)*0.35;
 float far=length(worldPos.xz-flPl.xz);float keep=clamp(1.25-far/flPl.w*0.85,0.3,1.0)+0.02;worldPos.y-=smoothstep(keep-0.12,keep,1.0-vIC.a)*1.5;worldPos.y-=smoothstep(flPl.w*0.72,flPl.w,far)*0.9;worldPos.xyz+=o;}
#elif defined(FL_LEAF)
{vec3 o=flWindAt(worldPos.xyz,vX.z*0.34);float t=flSun.w;o.y+=sin(t*2.6+worldPos.x*2.1+worldPos.z*1.7)*0.045*vX.z;worldPos.xyz+=o;}
#elif defined(FL_WAVE)
{worldPos.xyz+=flWindAt(worldPos.xyz,vX.z*0.42);worldPos.y+=sin(flSun.w*3.0+worldPos.x*3.0+worldPos.y*2.0)*0.03*vX.z;worldPos.xyz-=flTrail(worldPos.xyz)*vX.z*0.05;}
#elif defined(FL_CHAR)||defined(FL_INK)
if(vX.z>0.003){float k=vX.z,t=flSun.w;vec3 r=flTrail(worldPos.xyz);float v=length(r);vec3 o=flWindAt(worldPos.xyz,k*0.085)-r*k*0.026;float f=sin(t*(4.5+v*0.9)-worldPos.y*16.0+worldPos.x*7.0)*(0.007+0.0016*v)*k;o.x+=f;o.z-=f*0.7;o.y+=dot(o,o)*0.9;worldPos.xyz+=o;}
#endif`,
    };
    const samplers = TEX[this.kind].map(n => n === 'mats' ? 'precision highp sampler2DArray;uniform sampler2DArray t_mats;' : `uniform sampler2D t_${n};`).join('') + (this.decal ? 'uniform sampler2D t_decal;' : '');
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: `varying vec4 vC;varying vec4 vX;varying vec3 vR;varying vec3 vRN;varying vec4 vIC;varying vec2 vM;varying vec3 vT0;varying vec3 vT1;varying float vS;${samplers}vec3 flN;${SKY_GLSL}
#if defined(FL_PROP)||defined(FL_TERRAIN)
// painted relief on three planes; returns tone, and tilts n (object space) by the relief
float flRelief(vec3 p,inout vec3 n,float layer,float k,float s){vec3 w=pow(abs(n),vec3(6.0));w/=w.x+w.y+w.z;vec3 a=texture(t_mats,vec3(p.zy*k,layer)).rgb,b=texture(t_mats,vec3(p.xz*k,layer)).rgb,c=texture(t_mats,vec3(p.xy*k,layer)).rgb;
 vec2 A=(a.xy-0.502)*2.0,B=(b.xy-0.502)*2.0,C=(c.xy-0.502)*2.0;n=normalize(n+s*(w.x*vec3(0.0,A.y,A.x)+w.y*vec3(B.x,0.0,B.y)+w.z*vec3(C.x,C.y,0.0)));return a.z*w.x+b.z*w.y+c.z*w.z;}
#endif
vec3 flTri(sampler2D s,vec3 p,vec3 n,float k){vec3 w=pow(abs(n),vec3(5.0));w/=w.x+w.y+w.z;return texture2D(s,p.zy*k).rgb*w.x+texture2D(s,p.xz*k).rgb*w.y+texture2D(s,p.xy*k).rgb*w.z;}
vec3 sq(vec3 c){return c*c;}`,
      CUSTOM_FRAGMENT_MAIN_BEGIN: `
#if defined(FL_LEAF)||defined(FL_GRASS)
{float nd=length(vEyePosition.xyz-vPositionW);if(nd<1.7&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))>nd*1.1-0.87)discard;}
#endif
#ifdef FL_LEAF
vec4 flLeaf=texture2D(t_leaves,vX.xy);{vec3 fg=normalize(cross(dFdx(vPositionW),dFdy(vPositionW)));float ed=abs(dot(fg,normalize(vEyePosition.xyz-vPositionW)));if(flLeaf.a<0.42+0.6*(1.0-smoothstep(0.10,0.34,ed)))discard;}
#endif`,
      // lights are evaluated with N = L, so diffuseBase.r comes back as the pure shadow term
      CUSTOM_FRAGMENT_BEFORE_LIGHTS: `flN=normalize(normalW);normalW=flSun.xyz;`,
      CUSTOM_FRAGMENT_MAIN_END: `
#ifdef FL_INK
{vec3 k=sq(vC.rgb);k=k*k*0.55+k*0.05+vec3(0.004,0.002,0.004);vec3 vd=-viewDirectionW;float dist=length(vEyePosition.xyz-vPositionW);if(vX.x>0.3)discard;
k*=0.4+0.6*(flAmbS.rgb+flSunCol.rgb*0.35);float f=min(1.0-exp(-pow(dist*flFog.x,1.25)),flFog.z);gl_FragColor=vec4(mix(k,flSky(normalize(vec3(vd.x,max(vd.y,0.0)*0.6+0.04,vd.z)),flHor.rgb,flZen.rgb,flGlow.rgb,flSun.xyz),f),1.0);}
#else
{
float shd=clamp(diffuseBase.r,0.0,1.0);vec3 N=flN,L=flSun.xyz,V=viewDirectionW;vec3 alb;float ao=1.0,emi=0.0,met=0.0,wrap=0.0,trans=0.0,rimK=1.0,gls=0.0;
#ifdef FL_PROP
alb=sq(vC.rgb)*vIC.rgb;ao=vC.a;emi=vX.x;met=vX.y;float li=floor(vX.w*15.9375+0.5)-1.0;vec3 rn=normalize(vRN);float tone=0.5;
#ifdef FL_DECAL
alb=sq(texture2D(t_decal,vX.xy).rgb)*vIC.rgb;emi=0.10;met=0.0;if(dot(N,V)<0.0)N=-N;
#endif
if(li>=0.0&&li<12.0){
 if(vM.x>-900.0){vec3 a=texture(t_mats,vec3(vM,li)).rgb;tone=li<0.5?mix(0.5,a.z,0.62):li<2.5&&li>1.5?mix(0.56,a.z,0.45):a.z;vec2 q=(a.xy-0.502)*2.0;vec3 e1=dFdx(vPositionW),e2=dFdy(vPositionW);vec2 u1=dFdx(vM),u2=dFdy(vM);vec3 r1=cross(e2,N),r2=cross(N,e1);vec3 T=r1*u1.x+r2*u2.x,U=r1*u1.y+r2*u2.y;float m=inversesqrt(max(max(dot(T,T),dot(U,U)),1e-12));N=normalize(N+(li<0.5?0.7:1.15)*m*(T*q.x+U*q.y));}
 else{vec3 on=rn;vec3 rp=vR*max(1.0,vS*0.45);tone=flRelief(rp,on,li,li==6.0?0.115:0.42,li==6.0?1.5:1.1);if(li==6.0){tone=mix(tone,texture(t_mats,vec3(rp.xy*0.37+rp.z*0.21,li)).z,0.35);}vec3 T2=cross(vT0,vT1);N=normalize(vT0*on.x+vT1*on.y+T2*on.z);}
 alb*=mix(vec3(0.30,0.26,0.30),vec3(1.72,1.76,1.72),tone);gls=li==5.0?0.34:li==3.0||li==4.0?0.12:li==0.0?0.10:li==10.0?0.0:0.05;}
if(met<0.1&&emi<0.1){float g1=texture2D(t_soil,vPositionW.xz*0.043+vPositionW.y*0.031).g,g2=texture2D(t_soil,vPositionW.zy*0.11+vPositionW.x*0.05).g;alb*=0.80+0.40*mix(g1,g2,0.4);alb=mix(alb,alb*vec3(1.10,0.98,0.84),smoothstep(0.35,0.7,g1)*0.5);}
#elif defined(FL_CHAR)
alb=sq(vC.rgb)*vIC.rgb;ao=vC.a;emi=vX.x;met=vX.y;float dk=vX.w,scl=0.0;vec3 rn=normalize(vRN);bool skin=dk>0.08&&dk<0.2,hairy=dk>0.3&&dk<0.45,lea=dk>0.55&&dk<0.7,clo=dk>0.7&&dk<0.94;
#ifdef FL_DECAL
{vec2 q;float on=0.0;{vec2 e=vec2(abs(vR.x)-1.86,vR.z+0.30);q=vec2(0.5+(e.x*0.966+e.y*0.259)/1.80,0.5-(e.y*0.966-e.x*0.259)/1.35);on=step(vX.y,0.5)*step(vX.w,0.5);}
on*=step(0.0,q.x)*step(q.x,1.0)*step(0.0,q.y)*step(q.y,1.0);float s=texture2D(t_decal,q).r;float aa=max(fwidth(s),0.02);alb*=1.0-0.62*on*smoothstep(0.20-aa,0.20+aa,s);on*=smoothstep(0.5-aa,0.5+aa,s);vec3 pc=sq(flDecal.rgb)*(0.80+0.35*dot(alb,vec3(0.5)));alb=mix(alb,pc,on*0.94);emi=mix(emi,max(emi*0.35,0.12),on);}
#endif
if(clo){float q=flTri(t_detail,vR,rn,1.4).b;alb*=mix(0.72,1.30,q);}
if(lea){vec3 dt=flTri(t_detail,vR,rn,2.3);alb*=mix(0.70,1.36,dt.r*0.6+dt.g*0.4);}
if(dk>0.8&&dk<0.94){vec2 p=vec2(abs(rn.x)>0.6?vR.z:vR.x,vR.y)*15.0;vec2 a=abs(fract(p)-0.5);float s=max(smoothstep(0.30,0.36,a.x),smoothstep(0.30,0.36,a.y));alb=mix(alb,alb*vec3(0.74,0.72,0.78),s*0.45);}
if(dk>0.94){scl=0.55;vec2 p=vec2(vR.z*11.0,(vR.y+abs(vR.x)*0.6)*13.0);float r0=floor(p.y);p.x+=mod(r0,2.0)*0.5;vec2 f=fract(p)-vec2(0.5,0.0);float sc=length(vec2(f.x*1.1,f.y*0.92));float e=smoothstep(0.42,0.60,sc)-smoothstep(0.60,0.86,sc)*0.6;alb*=1.06-0.42*e+0.18*(0.5-f.y);alb+=vec3(0.035,0.05,0.10)*smoothstep(0.62,0.50,sc)*smoothstep(0.30,0.48,sc)*0.6;scl=0.35+0.65*smoothstep(0.60,0.30,sc);vec3 q1=dFdx(vPositionW),q2=dFdy(vPositionW);vec3 sg=q1*dFdx(sc)+q2*dFdy(sc);float sl=dot(sg,sg);if(sl>1e-12)N=normalize(N+normalize(sg)*smoothstep(0.10,0.50,sc)*0.30*(1.0-smoothstep(12.0,30.0,length(vEyePosition.xyz-vPositionW))));}
if(hairy){float st=sin(vR.x*520.0+vR.z*430.0+sin(vR.y*60.0)*2.0);alb*=1.0+0.045*st;}
#elif defined(FL_TERRAIN)
vec3 p=vPositionW;float ds=length(vEyePosition.xyz-p);vec3 g1=sq(texture2D(t_grass,p.xz*0.17).rgb),g2=sq(texture2D(t_grass,p.zx*0.041+0.3).rgb);vec3 gr=mix(g1,g2,0.35+0.45*smoothstep(20.0,120.0,ds));gr=mix(gr,vec3(dot(gr,vec3(0.33))),0.26);
float n1=texture2D(t_soil,p.xz*0.09).g,n0=texture2D(t_soil,p.xz*0.017).g;float sl=N.y+(n1-0.45)*0.28;float wr=1.0-smoothstep(0.70,0.79,sl);float pk=smoothstep(0.42,0.58,vC.r+(n1-0.45)*0.7),sk=smoothstep(0.42,0.6,vC.g+(n1-0.45)*0.9);
vec3 nG=N,nR=N,nP=N;vec3 tf=texture(t_mats,vec3(p.xz*0.26,8.0)).rgb;float fd=1.0-smoothstep(30.0,90.0,ds);
gr*=vec3(0.70+vC.b*0.40,0.70,0.80-vC.b*0.20)*(0.72+0.40*n0+0.16*vC.b)*mix(1.0,0.45+1.1*tf.z,fd*0.8);float ld=${FAR.map(l => `step(dot(p.xz-vec2(${l.x}.0,${l.z}.0),p.xz-vec2(${l.x}.0,${l.z}.0)),${(l.r + 60) ** 2}.0)*${l.k}.0`).join('+')};
if(ld>0.5){
 if(ld<1.5){vec3 q=texture(t_mats,vec3(p.xz*0.07,9.0)).rgb;float wv=sin(p.x*2.1+p.z*1.0+n1*9.0+n0*14.0)*0.5+0.5;vec3 sd=mix(vec3(0.40,0.22,0.075),vec3(0.64,0.41,0.18),clamp(0.25+n0*0.55+vC.b*0.25+(q.z-0.5)*0.3,0.0,1.0));sd*=mix(1.0,0.86+0.26*wv,fd*0.7);gr=mix(sd,gr*vec3(0.85,1.05,0.7),sk);sk=0.0;tf.xy=vec2(0.502)+vec2(0.89,0.42)*cos(p.x*2.1+p.z*1.0+n1*9.0+n0*14.0)*0.10;}
 else if(ld<2.5){float ic=sk;sk=0.0;vec3 sn=mix(vec3(0.26,0.35,0.56),vec3(0.50,0.57,0.68),clamp(0.35+n0*0.6+vC.b*0.3,0.0,1.0));float gl=step(0.985,texture2D(t_soil,p.xz*1.7).g*0.5+texture2D(t_soil,p.zx*2.3+0.4).g*0.5+0.32*fd)*fd;vec3 q=texture(t_mats,vec3(p.xz*0.11,6.0)).rgb;vec3 ice=mix(vec3(0.10,0.34,0.52),vec3(0.48,0.78,0.92),smoothstep(0.2,0.8,q.z*0.7+n0*0.4));ice=mix(ice,vec3(0.85,0.95,1.0),smoothstep(0.05,0.0,abs(n1-0.47))*0.6);gr=mix(sn+gl*0.35,ice,ic);gls=0.55*ic;tf.xy=mix(vec2(0.502)+(tf.xy-0.502)*0.35,vec2(0.502),ic);}
 else{gr*=mix(vec3(0.78,0.80,0.72),vec3(0.62,0.92,0.86),smoothstep(0.35,0.65,n0));}
}nG=normalize(N+vec3(tf.x-0.502,0.0,tf.y-0.502)*1.1*fd);alb=gr;N=nG;
if(sk>0.01){vec3 s1=texture(t_mats,vec3(p.xz*0.3,9.0)).rgb;vec3 so=mix(vec3(0.15,0.085,0.045),vec3(0.52,0.36,0.21),s1.z*0.75+n1*0.25);if(ld>2.5)so*=vec3(0.50,0.55,0.50);alb=mix(alb,so,sk);N=normalize(mix(N,normalize(flN+vec3(s1.x-0.502,0.0,s1.y-0.502)*2.0),sk));}
if(pk>0.01){vec3 c1=texture(t_mats,vec3(p.xz*0.40,7.0)).rgb;float gap=smoothstep(0.26,0.13,c1.z);vec3 st=mix(vec3(0.19,0.155,0.135),vec3(0.49,0.415,0.325),smoothstep(0.15,0.9,c1.z))*(0.78+0.42*n0+0.1*n1);st*=mix(vec3(0.84,0.90,1.02),vec3(1.10,1.0,0.90),smoothstep(0.35,0.65,texture2D(t_soil,p.xz*0.13+0.4).g));
 vec3 gc=mix(vec3(0.10,0.075,0.05),gr*0.75,smoothstep(0.50,0.72,n0+(1.0-vC.r)*0.45));st=mix(st,gc,gap*0.85);if(ld>0.5)st*=ld<1.5?vec3(1.50,1.08,0.66):ld<2.5?vec3(0.95,1.10,1.36):vec3(0.86,0.92,0.80);alb=mix(alb,st,pk);nP=normalize(flN+vec3(c1.x-0.502,0.0,c1.y-0.502)*2.3);N=normalize(mix(N,nP,pk));gls=0.12*pk*(1.0-gap);}
if(ld>0.5&&ld<2.5)wr=1.0-smoothstep(0.76,0.86,sl);
if(wr>0.01){vec3 on=flN;vec3 q=p+vec3(0.0,sin(p.x*0.07+p.z*0.05)*2.5,0.0);float t1=flRelief(q,on,6.0,0.115,1.4);float t2=texture(t_mats,vec3(p.xy*0.027+p.z*0.012,6.0)).z;float bd=sin(q.y*0.55+n0*5.0)*0.5+0.5;vec3 rk=mix(vec3(0.205,0.165,0.165),vec3(0.60,0.50,0.385),clamp(t1*0.75+t2*0.35-0.05,0.0,1.0))*mix(vec3(0.84,0.86,0.94),vec3(1.10,1.03,0.92),bd);
 float moss=smoothstep(0.42,0.66,flN.y+n1*0.35+(t1-0.5)*0.4)*0.7;if(ld>0.5){if(ld<1.5){rk*=mix(vec3(1.75,1.0,0.60),vec3(1.95,1.32,0.80),smoothstep(0.3,0.7,sin(q.y*0.9+n0*3.0)*0.5+0.5));moss*=0.55;}else if(ld<2.5){rk=rk.ggg*vec3(0.80,0.94,1.20);moss=min(1.0,moss*1.4);}else rk*=vec3(0.80,0.92,0.80);}rk=mix(rk,gr*0.9,moss);alb=mix(alb,rk,wr);N=normalize(mix(N,on,wr));}
ao=vC.a;rimK=0.25;
#elif defined(FL_LEAF)
float tl=dot(flLeaf.rgb,vec3(0.34));alb=sq(vIC.rgb)*mix(vec3(0.40,0.46,0.62),vec3(1.16,1.10,0.96),smoothstep(0.35,1.0,tl))*(0.55+0.55*flLeaf.rgb)*(0.80+0.40*texture2D(t_leaves,vX.xy*0.5+0.1).g);ao=vC.a;wrap=0.38;trans=0.55;rimK=0.35;
if(!gl_FrontFacing&&false)N=-N;
#else
float h=vX.z;alb=mix(sq(vC.rgb)*vIC.rgb,sq(vC.rgb),vX.w);alb*=mix(0.62,1.28,h);ao=mix(0.6,1.0,h);N=normalize(mix(vec3(0.0,1.0,0.0),N,0.25));wrap=0.35;trans=0.6*h;emi=vX.x;float nb=smoothstep(7.5,0.5,length(vPositionW-flPl.xyz))*flSunCol.w;emi=max(emi,nb*smoothstep(0.45,1.0,h)*0.62);alb=mix(alb,alb*vec3(0.55,1.5,1.7)+vec3(0.0,0.02,0.03),nb*h);rimK=0.0;
#endif
float nl=dot(N,L);float w=(nl+wrap)/(1.0+wrap);float ramp=smoothstep(-0.02,0.20,w)*0.62+smoothstep(0.30,0.72,w)*0.38;float lit=ramp*mix(shd,1.0,0.0);

#ifdef FL_CHAR
{ // painted illustration look: two clean tones, warm shadows, ink-friendly contrast and a bright edge light
float t1=smoothstep(0.02,0.13,nl),t2=smoothstep(0.42,0.62,nl);lit=(t1*0.80+t2*0.20)*mix(shd,1.0,0.0);
float nv=clamp(dot(N,V),0.0,1.0);vec3 as=flAmbS.rgb,ag=flAmbG.rgb;vec3 amb=mix(ag,as,N.y*0.5+0.5);float al=dot(amb,vec3(0.33));amb=mix(amb,vec3(al)*vec3(1.08,1.0,0.98),0.82)*mix(ao,1.0,0.10);
vec3 key=flSunCol.rgb*lit*mix(1.0,ao,0.5);vec3 c=alb*(amb*(skin?1.42:dk>0.94?1.30:1.25)+key*1.02);if(dk>0.94)c+=alb*vec3(0.05,0.035,0.11)*(1.0-lit);if(clo){float fz=1.0-nv;c+=(alb*1.5+vec3(0.018,0.015,0.024))*(fz*fz*0.55+t2*shd*0.25)*(amb+key*0.5)*ao;}
float term=smoothstep(-0.10,0.06,nl)*(1.0-smoothstep(0.08,0.30,nl))*shd;c+=alb*(skin?vec3(0.62,0.16,0.06):vec3(0.22,0.07,0.05))*term*flSunCol.r*0.55;
if(skin){float sh=1.0-lit;c*=mix(vec3(1.0),vec3(1.06,0.93,0.92),sh);float sp=pow(max(dot(N,normalize(L+V)),0.0),26.0);c+=flSunCol.rgb*sp*0.07*shd;}
vec3 H=normalize(L+V+vec3(0.0,0.35,0.0));
if(hairy){float th=dot(N,normalize(V+vec3(0.0,0.55,0.0)));float b=smoothstep(0.90,0.955,th)*(1.0-smoothstep(0.965,0.995,th))+smoothstep(0.93,0.99,dot(N,H))*0.5*shd;c+=(alb*1.6+0.035)*b*(amb+key*0.6)*(0.9+0.12*sin(vR.x*700.0+vR.z*600.0));}
if(lea){float sp=smoothstep(0.72,0.95,dot(N,H));c+=(alb*0.9+0.03)*sp*(0.35+shd*lit)*flSunCol.rgb*0.55;}
if(met>0.02){vec3 R=reflect(-V,N);float bandm=smoothstep(-0.15,0.05,R.y)*(1.0-smoothstep(0.30,0.55,R.y));float sp=smoothstep(0.80,0.93,max(dot(R,L),0.0));vec3 mc=alb*alb*(0.55+amb*0.9)+alb*(0.40+0.9*smoothstep(0.10,0.75,R.y))*(amb*0.75+flSunCol.rgb*0.42)-alb*bandm*0.16*al;mc+=(alb*0.7+vec3(0.35,0.30,0.18))*sp*flSunCol.rgb*(0.35+shd);c=mix(c,mc*mix(ao,1.0,0.45),met);}
if(scl>0.0){vec3 R=reflect(-V,N);float g=1.0-nv,s1=pow(max(dot(N,normalize(L+V)),0.0),64.0);vec3 e=flSky(vec3(R.x,abs(R.y),R.z),flHor.rgb,flZen.rgb,flGlow.rgb,L);vec3 ir=0.5+0.5*cos(6.283*(vec3(0.0,0.33,0.62)+nv*0.9+vR.z*0.25));c+=e*(0.06+0.42*g*g)*scl*mix(vec3(1.0),ir*1.5,0.35)*ao;c+=flSunCol.rgb*s1*1.15*scl*(0.12+shd);} // wet scales: sky sheen, faint colour shift, sharp sun glint
// edge light: warm on the sun side, cool sky on the other
float fr=1.0-nv;float side=dot(N,normalize(cross(V,vec3(0.0,1.0,0.0))));vec3 sr=normalize(L-V*dot(L,V)+1e-4);float back=smoothstep(-0.2,0.8,dot(N,sr));float rim=smoothstep(0.56,0.80,fr);
c+=flSunCol.rgb*vec3(1.0,0.86,0.62)*rim*back*(0.05+alb*0.95)*(0.35+0.65*shd)*0.85*mix(ao,1.0,0.25);c+=as*vec3(0.55,0.72,1.25)*smoothstep(0.62,0.88,fr)*(1.0-back)*(0.05+alb*0.55)*0.75*ao;
vec3 pl=vec3(0.0);for(int i=0;i<${MAX_LIGHTS};i++){vec3 d=flLP[i].xyz-vPositionW;float r=length(d);float a=clamp(1.0-r/max(flLP[i].w,0.001),0.0,1.0);pl+=flLC[i].rgb*a*a*(0.35+0.65*max(dot(N,d/max(r,0.01)),0.0));}c+=alb*pl*mix(ao,1.0,0.4);
c+=alb*emi*emi*3.4*flFog.w;
vec3 vd=-V;float dist=length(vEyePosition.xyz-vPositionW);float hf=exp(-max(vPositionW.y-6.0,0.0)*flFog.y);float f=1.0-exp(-pow(dist*flFog.x,1.25)*(0.35+0.65*hf));f=min(f,flFog.z);
c=mix(c,flSky(normalize(vec3(vd.x,max(vd.y,0.0)*0.6+0.04,vd.z)),flHor.rgb,flZen.rgb,flGlow.rgb,L),f);if(!(dot(c,c)<1e6))c=vec3(0.0);gl_FragColor=vec4(min(c,vec3(4.0)),1.0);return;}
#endif
float nv=clamp(dot(N,V),0.0,1.0);vec3 amb=mix(flAmbG.rgb,flAmbS.rgb,N.y*0.5+0.5)*mix(ao,1.0,0.30);
amb*=mix(1.0,0.80+0.35*N.y,0.5);vec3 dir=flSunCol.rgb*lit*mix(1.0,ao,0.55);
float band=smoothstep(0.0,0.14,w)*(1.0-smoothstep(0.14,0.42,w))*shd;vec3 c=alb*(amb+dir);c+=alb*alb*vec3(1.0,0.42,0.30)*flSunCol.r*band*0.30;
c+=alb*flSunCol.rgb*vec3(1.05,1.1,0.45)*trans*pow(clamp(dot(-V,L)*0.5+0.5,0.0,1.0),3.0)*shd*0.9;
if(gls>0.0){float sp=pow(max(dot(N,normalize(L+V)),0.0),28.0);c+=flSunCol.rgb*sp*gls*1.6*shd*ao;c+=flSky(reflect(-V,N)*vec3(1.0,1.0,1.0),flHor.rgb,flZen.rgb,flGlow.rgb,L)*gls*0.35*pow(1.0-nv,3.0)*ao;}
float rim=pow(1.0-nv,3.2)*rimK;c+=(flAmbS.rgb*0.55+flSunCol.rgb*0.16*(0.35+lit))*rim*(0.25+alb*1.1)*ao;
if(met>0.02){vec3 R=reflect(-V,N);vec3 e=flSky(vec3(R.x,abs(R.y),R.z),flHor.rgb,flZen.rgb,flGlow.rgb,L);e=mix(flAmbG.rgb*0.8,e,smoothstep(-0.35,0.25,R.y));float sp=smoothstep(0.72,0.93,max(dot(R,L),0.0));vec3 mc=alb*(e*1.5+flAmbS.rgb*0.4)*mix(ao,1.0,0.3)+alb*flSunCol.rgb*(lit*0.55+sp*shd*2.2);c=mix(c,mc,met);}
vec3 pl=vec3(0.0);for(int i=0;i<${MAX_LIGHTS};i++){vec3 d=flLP[i].xyz-vPositionW;float r=length(d);float a=clamp(1.0-r/max(flLP[i].w,0.001),0.0,1.0);pl+=flLC[i].rgb*a*a*(0.35+0.65*max(dot(N,d/max(r,0.01)),0.0));}c+=alb*pl*mix(ao,1.0,0.4);
#ifdef FL_PROP
if(li>13.0){ // crystal: dark core, light trapped in the edges, drifting inclusions seen through the facet
 vec3 H=normalize(L+V);vec3 rf=refract(-V,N,0.72);vec3 ip=vR*1.0+rf*0.55;float i1=texture2D(t_soil,ip.xy*0.55+ip.z*0.33).g,i2=texture2D(t_soil,ip.zy*1.7-ip.x*0.9+flSun.w*0.006).g;float vein=smoothstep(0.52,0.60,i2)*smoothstep(0.70,0.60,i2);
 float fr=pow(1.0-nv,2.6);vec3 bc=sq(vC.rgb)*vIC.rgb;vec3 deep=bc*bc*0.55+bc*0.10;float th=clamp(dot(rf,-L)*0.5+0.5,0.0,1.0);
 c=mix(deep,bc*1.25,smoothstep(0.25,0.75,i1*0.6+vC.a*0.45))*(0.45+flSunCol.rgb*0.30*(0.35+0.65*shd));c+=bc*pow(th,4.0)*0.85*(0.3+0.7*shd)*flSunCol.rgb;c+=(bc*0.7+0.12)*vein*0.22;
 vec3 e=flSky(reflect(-V,N),flHor.rgb,flZen.rgb,flGlow.rgb,L);c+=e*(0.05+0.62*fr);c+=flSunCol.rgb*pow(max(dot(N,H),0.0),90.0)*1.9*shd;c+=bc*emi*emi*1.1*flFog.w*(0.35+0.75*(1.0-nv))*(0.7+0.6*i1);}
else
#endif
c+=alb*emi*emi*3.4*flFog.w;
vec3 vd=-V;float dist=length(vEyePosition.xyz-vPositionW);float hf=exp(-max(vPositionW.y-6.0,0.0)*flFog.y);float f=1.0-exp(-pow(dist*flFog.x,1.25)*(0.35+0.65*hf));f=min(f,flFog.z);
vec3 fc=flSky(normalize(vec3(vd.x,max(vd.y,0.0)*0.6+0.04,vd.z)),flHor.rgb,flZen.rgb,flGlow.rgb,L);c=mix(c,fc,f);
if(!(dot(c,c)<1e6))c=vec3(0.0);gl_FragColor=vec4(min(c,vec3(4.0)),1.0);
#ifdef FL_GHOST
{float rm=pow(clamp(1.0-abs(dot(N,V)),0.0,1.0),2.0),bd=smoothstep(0.93,1.0,sin(vPositionW.y*5.0-flSun.w*2.2));gl_FragColor=vec4(mix(c,vec3(0.10,0.42,0.80),0.38)+vec3(0.12,0.55,0.95)*(rm*0.55+bd*0.35),clamp(vDiffuseColor.a*(0.75+rm*0.5+bd*0.2),0.0,1.0));}
#endif
}
#endif`,
    };
  }
}
/** The engine asks every surface whether it is ready, every frame. Once it was, nothing has been marked as changed and it is drawn the same way, the answer stands. */
function quick(m: StandardMaterial) { const ask = m.isReadyForSubMesh.bind(m); m.isReadyForSubMesh = (mesh, sub, inst) => { const d = sub.materialDefines as any, w = (sub as any)._drawWrapper; if (d && !d.isDirty && w?.effect && w._wasPreviouslyReady && w._wasPreviouslyUsingInstances === !!inst) return true; const ok = ask(mesh, sub, inst); if (ok) { w._wasPreviouslyReady = true; w._wasPreviouslyUsingInstances = !!inst; } return ok; }; }
/** Light, sky and textures are the same for every mesh drawn in a row with one surface: only the first of them sends them to the graphics chip, the rest send their place and their bones. */
let last: { m: StandardMaterial; e: unknown; f: number; p: number } = { m: null!, e: null, f: -1, p: -1 };
function again(m: StandardMaterial) {
  const full = m.bindForSubMesh.bind(m), S = m.getScene() as any, E = S.getEngine(); m.bindForSubMesh = (world, mesh, sub) => {
    const e = sub.effect as any, f = S.getFrameId(), p = E.currentRenderPassId; if (e && last.m === m && last.e === e && last.f === f && last.p === p && S._cachedMaterial === m && S._cachedEffect === e) { const q = m as any; q._activeEffect = e; mesh.getMeshUniformBuffer().bindToEffect(e, 'Mesh'); mesh.transferToEffect(world); if (mesh.useBones) BindBonesParameters(mesh, e); q._afterBind(mesh, e, sub); return; }
    full(world, mesh, sub); last = { m, e, f, p };
  };
}
export type Mats = Record<string, StandardMaterial>;
export function makeMaterial(scene: Scene, name: string, kind: Kind, tex: Record<string, BaseTexture>, o: { twoSided?: boolean; wave?: boolean; decal?: FLPlugin['decal']; /** see-through, for what is only planned */ ghost?: boolean } = {}) {
  const m = new StandardMaterial(name, scene); m.specularColor.set(0, 0, 0); m.backFaceCulling = !o.twoSided; m.maxSimultaneousLights = 1; m.fogEnabled = false;
  if (kind === 'leaf') { m.diffuseTexture = tex.leaves; m.useAlphaFromDiffuseTexture = false; }
  new FLPlugin(m, kind, TEX[kind].map(n => tex[n]), !!o.wave, o.decal ?? null, !!o.ghost); if (o.ghost) { m.alpha = .5; m.depthFunction = 515; m.zOffset = -1; } quick(m); again(m); return m;
}
export const instanceable = (m: AbstractMesh) => { m.isPickable = false; m.doNotSyncBoundingInfo = true; };
