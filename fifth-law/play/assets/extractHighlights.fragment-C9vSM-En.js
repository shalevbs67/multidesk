import{Ot as e,fr as t}from"./index-LEWKnEXn.js";var n=`extractHighlightsPixelShader`,r=`#include<helperFunctions>
varying vec2 vUV;uniform sampler2D textureSampler;uniform float threshold;uniform float exposure;
#define CUSTOM_FRAGMENT_DEFINITIONS
void main(void) 
{gl_FragColor=texture2D(textureSampler,vUV);float luma=dot(LuminanceEncodeApprox,gl_FragColor.rgb*exposure);gl_FragColor.rgb=step(threshold,luma)*gl_FragColor.rgb;}`;t.ShadersStore[n]||(t.ShadersStore[n]=r);var i=[e];for(let e of i)t.IncludesShadersStore[e.name]||(t.IncludesShadersStore[e.name]=e.shader);var a={name:n,shader:r};export{a as extractHighlightsPixelShader};