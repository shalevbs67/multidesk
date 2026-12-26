import{Ot as e,fr as t}from"./index-CxUsH8JE.js";var n=`rgbdEncodePixelShader`,r=`varying vec2 vUV;uniform sampler2D textureSampler;
#include<helperFunctions>
#define CUSTOM_FRAGMENT_DEFINITIONS
void main(void) 
{gl_FragColor=toRGBD(texture2D(textureSampler,vUV).rgb);}`;t.ShadersStore[n]||(t.ShadersStore[n]=r);var i=[e];for(let e of i)t.IncludesShadersStore[e.name]||(t.IncludesShadersStore[e.name]=e.shader);var a={name:n,shader:r};export{a as rgbdEncodePixelShader};