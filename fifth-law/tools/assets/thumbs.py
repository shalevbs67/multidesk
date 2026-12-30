"""Joins the pictures of thumbs.mjs into one transparent atlas. usage: thumbs.py in.json"""
import sys,json,base64,io,os
import numpy as np
from PIL import Image
D=json.load(open(sys.argv[1]));T=112;C=10;ks=[k for k in D if k[:2]!='y_' and k!='a_blades'];R=-(-len(ks)//C);A=Image.new('RGBA',(C*T,R*T))
for i,k in enumerate(ks):
    b,w=[np.asarray(Image.open(io.BytesIO(base64.b64decode(x))).convert('RGB')).astype(float)/255 for x in D[k]]
    a=np.clip(1-(w-b).mean(2)/max(1e-3,(w-b).mean(2).max()),0,1);c=np.where(a[...,None]>.01,b/np.maximum(a[...,None],.01),0)
    A.paste(Image.fromarray((np.clip(np.dstack([c,a]),0,1)*255).astype('uint8'),'RGBA').resize((T,T),Image.LANCZOS),((i%C)*T,i//C*T))
out=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../public/assets/craft.webp');A.save(out,quality=88);print(json.dumps(ks));print(A.size,os.path.getsize(out)//1024,'KB')
