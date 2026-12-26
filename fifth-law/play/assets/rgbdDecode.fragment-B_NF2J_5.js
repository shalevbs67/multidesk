import{Ot as e,fr as t}from"./index-CxUsH8JE.js";var n=`rgbdDecodePixelShader`,r=`varying vec2 vUV;uniform sampler2D textureSampler;
#include<helperFunctions>
#define CUSTOM_FRAGMENT_DEFINITIONS
void main(void) 
{gl_FragColor=vec4(fromRGBD(texture2D(textureSampler,vUV)),1.0);}`;t.ShadersStore[n]||(t.ShadersStore[n]=r);var i=[e];for(let e of i)t.IncludesShadersStore[e.name]||(t.IncludesShadersStore[e.name]=e.shader);var a={name:n,shader:r};export{a as rgbdDecodePixelShader};