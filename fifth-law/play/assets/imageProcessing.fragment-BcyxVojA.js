import{B as e,Ot as t,V as n,fr as r}from"./index-CxUsH8JE.js";var i=`imageProcessingPixelShader`,a=`varying vec2 vUV;uniform sampler2D textureSampler;
#include<imageProcessingDeclaration>
#include<helperFunctions>
#include<imageProcessingFunctions>
#define CUSTOM_FRAGMENT_DEFINITIONS
void main(void)
{vec4 result=texture2D(textureSampler,vUV);result.rgb=max(result.rgb,vec3(0.));
#ifdef IMAGEPROCESSING
#ifndef FROMLINEARSPACE
result.rgb=toLinearSpace(result.rgb);
#endif
result=applyImageProcessing(result);
#else
#ifdef FROMLINEARSPACE
result=applyImageProcessing(result);
#endif
#endif
gl_FragColor=result;}`;r.ShadersStore[i]||(r.ShadersStore[i]=a);var o=[n,t,e];for(let e of o)r.IncludesShadersStore[e.name]||(r.IncludesShadersStore[e.name]=e.shader);var s={name:i,shader:a};export{s as imageProcessingPixelShader};