import{Ot as e,fr as t}from"./index-CxUsH8JE.js";var n=`grainPixelShader`,r=`#include<helperFunctions>
uniform sampler2D textureSampler; 
uniform float intensity;uniform float animatedSeed;varying vec2 vUV;
#define CUSTOM_FRAGMENT_DEFINITIONS
void main(void)
{gl_FragColor=texture2D(textureSampler,vUV);vec2 seed=vUV*(animatedSeed);float grain=dither(seed,intensity);float lum=getLuminance(gl_FragColor.rgb);float grainAmount=(cos(-PI+(lum*PI*2.))+1.)/2.;gl_FragColor.rgb+=grain*grainAmount;gl_FragColor.rgb=max(gl_FragColor.rgb,0.0);}`;t.ShadersStore[n]||(t.ShadersStore[n]=r);var i=[e];for(let e of i)t.IncludesShadersStore[e.name]||(t.IncludesShadersStore[e.name]=e.shader);var a={name:n,shader:r};export{a as grainPixelShader};