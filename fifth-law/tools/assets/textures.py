"""Hand-painted looking tiles made by stamping thousands of brush strokes. usage: textures.py [name...]"""
import os,sys; sys.path.insert(0,os.path.dirname(__file__))
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,map_coordinates
OUT=os.path.join(os.path.dirname(__file__),'../../public/assets/tex/')
hx=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)])
def noise(n,cell,oct=4,seed=0,wrap=True):
    g=np.random.default_rng(seed);out=np.zeros((n,n));a=1.;s=0
    for o in range(oct):
        c=min(cell*2**o,n);G=g.normal(size=(c,c));y,x=np.meshgrid(np.arange(n)*c/n,np.arange(n)*c/n,indexing='ij')
        out+=a*map_coordinates(G,[y.ravel(),x.ravel()],order=3,mode='grid-wrap').reshape(n,n);s+=a*a;a*=.5
    return out/np.sqrt(s)
def worley(n,k,seed=0,jit=.9):
    g=np.random.default_rng(seed);c=(np.stack(np.meshgrid(np.arange(k),np.arange(k),indexing='ij'),-1).reshape(-1,2)+.5+g.uniform(-.5,.5,(k*k,2))*jit)/k
    from scipy.spatial import cKDTree
    P=np.vstack([c+[i,j] for i in(-1,0,1) for j in(-1,0,1)]);y,x=np.meshgrid((np.arange(n)+.5)/n,(np.arange(n)+.5)/n,indexing='ij')
    d,i=cKDTree(P).query(np.stack([y.ravel(),x.ravel()],1),k=2);return (d*k).reshape(n,n,2),(i[:,0]%(k*k)).reshape(n,n)
def brush(img,count,L,W,ang,jit=.05,seed=0,alpha=.75,ajit=.35,src=None):
    """Stamp tileable strokes; colour is picked from src (default: the image itself) and jittered."""
    n=img.shape[0];g=np.random.default_rng(seed);src=img.copy() if src is None else src
    for i in range(count):
        cy,cx=g.integers(0,n,2);l=L*g.uniform(.6,1.4);w=W*g.uniform(.6,1.4);a=(ang[cy,cx] if isinstance(ang,np.ndarray) else ang)+g.normal()*ajit
        r=int(max(l,w))+2;y,x=np.mgrid[-r:r+1,-r:r+1];u=x*np.cos(a)+y*np.sin(a);v=-x*np.sin(a)+y*np.cos(a)+.12*u*u/l*g.uniform(-1,1)
        m=np.clip(1.4*(1-(np.abs(u)/l)**2.5),0,1)*np.clip(2.2*(1-(np.abs(v)/w)**2),0,1);m*=.78+.22*np.sin(v*g.uniform(1.6,2.6)+g.uniform(0,6));m=m*alpha
        c=src[cy,cx]*(1+g.normal()*jit)+g.normal(size=img.shape[2])*jit*.25;c=c+(v/w)[...,None]*-.018
        yy=(y+cy)%n;xx=(x+cx)%n;img[yy,xx]=img[yy,xx]*(1-m[...,None])+c*m[...,None]
    return img
def save(a,name,q=90):
    a=np.clip(a*255+.5,0,255).astype(np.uint8);Image.fromarray(a).save(OUT+name+'.webp',quality=q,method=6,exact=True);print(name,os.path.getsize(OUT+name+'.webp')//1024,'KB')
def lerpc(cols,t):
    t=np.clip(t,0,1)*(len(cols)-1);i=np.minimum(t.astype(int),len(cols)-2);f=(t-i)[...,None];C=np.array([hx(c) for c in cols]);return C[i]*(1-f)+C[i+1]*f
def grass(n=512):
    b=lerpc(['#3f8a2c','#58a636','#74bc3f','#97cc4c'],.5+.22*noise(n,4,5,1));ang=noise(n,3,2,2)*.8+np.pi/2
    brush(b,2600,17,6,ang,.07,3);brush(b,5200,11,2.6,ang,.13,4,.8,.5);save(b,'grass')
def rock(n=512):
    y=np.arange(n)[:,None]/n;w=noise(n,3,4,11);s=np.sin((y*7+w*.16)*2*np.pi)*.5+np.sin((y*17+w*.22)*2*np.pi)*.28;d,_=worley(n,7,3);cr=np.clip((d[...,1]-d[...,0])*3.2,0,1)
    b=lerpc(['#5b5266','#7f7480','#a4978f','#c9b9a2','#e0d2b8'],.46+.2*s+.14*noise(n,6,4,12))*(.62+.38*cr[...,None]);ang=noise(n,4,2,13)*.4
    brush(b,1900,24,10,ang,.05,14);brush(b,3400,15,4.5,ang,.09,15,.75,.5);save(b,'rock')
def path(n=512):
    d,i=worley(n,8,21,.75);g=np.random.default_rng(5);e=np.clip((d[...,1]-d[...,0]-.07)*5,0,1);t=g.uniform(.2,.9,64)[i]
    st=lerpc(['#a8906f','#c4ab84','#dcc69c','#efe0bd'],t+.1*noise(n,8,4,22));dome=gaussian_filter(e,5,mode='wrap');st*=(.72+.33*dome)[...,None]
    b=st*e[...,None]+lerpc(['#6d6a3c','#86803f','#8d7250'],.5+.3*noise(n,8,3,23))*(1-e[...,None]);s0=b.copy();brush(b,4200,9,4,noise(n,4,2,24),.05,25,.6,.8);b=b*.75+s0*.25;save(b,'path')
def soil(n=512):
    b=lerpc(['#7a5636','#96703f','#b38c55','#cfae74'],.5+.2*noise(n,5,5,31));brush(b,2600,16,6,noise(n,3,2,32),.06,33);brush(b,3000,7,3,noise(n,3,2,34),.12,35,.7,.9);save(b,'soil')
def detail(n=512):
    # R stone, G wood, B cloth; 0.5 = neutral
    d,_=worley(n,6,41);st=.52+.10*noise(n,5,5,42)-.16*np.exp(-((d[...,1]-d[...,0])/.05)**2)*np.clip(noise(n,4,2,49),0,1);st=brush(st[...,None].repeat(3,2),2600,18,7,noise(n,3,2,43),.07,44)[...,0]
    y,x=np.meshgrid(np.arange(n)/n,np.arange(n)/n,indexing='ij');w=noise(n,2,3,45);wd=.52+.07*np.sin((x*22+w*.5)*2*np.pi)+.05*np.sin((x*57+w*.9)*2*np.pi)+.05*noise(n,8,3,46);wd=brush(wd[...,None].repeat(3,2),2800,34,2.4,np.pi/2,.10,47,.6,.05)[...,0]
    cl=.52+.05*noise(n,6,4,48);cl=brush(cl[...,None].repeat(3,2),3000,14,4.5,noise(n,3,2,50)+.8,.06,51,.6)[...,0]
    save(np.stack([st,wd,cl],-1),'detail',92)
def shade_leaf(can,al,cx,cy,l,w,a,tone,g,kind):
    n=can.shape[0];r=int(l)+3;y0,y1,x0,x1=max(cy-r,0),min(cy+r,n),max(cx-r,0),min(cx+r,n)
    if y1<=y0 or x1<=x0: return
    y,x=np.mgrid[y0:y1,x0:x1];dx,dy=x-cx,y-cy;u=(dx*np.cos(a)+dy*np.sin(a))/l;v=(-dx*np.sin(a)+dy*np.cos(a))/w
    if kind=='petal':
        t=np.arctan2(v*w/l,u);rr=np.hypot(u,v*w/l);R=.55+.42*np.abs(np.cos(t*2.5));m=np.clip((R-rr)*l*.9,0,1);sh=.80+.32*rr/R-.10*np.abs(np.sin(t*2.5));cen=np.clip((.20-rr)*9,0,1);col=np.stack([tone*sh]*3,-1);col=col*(1-cen[...,None])+np.array([1.,.78,.42])*cen[...,None]
    else:
        prof=np.sqrt(np.clip(1-u*u,0,1))*(1-.35*u);m=np.clip((prof-np.abs(v))*w*.8,0,1);sh=.86+.18*np.clip(-v,-1,1)-.16*np.exp(-(v*w/1.1)**2)+.12*u;col=np.stack([tone*sh*1.02,tone*sh,tone*sh*.93],-1)
    m=m[...,None];can[y0:y1,x0:x1]=can[y0:y1,x0:x1]*(1-m)+col*m;al[y0:y1,x0:x1]=np.maximum(al[y0:y1,x0:x1],m[...,0])
def leaves(n=512):
    T=[]
    for kind,cnt,l,w,sd in(('leaf',300,33,17,1),('petal',250,31,31,2),('leaf',330,46,10,3),('leaf',240,52,27,4)):
        g=np.random.default_rng(sd);c=np.full((n,n,3),.55);a=np.zeros((n,n))
        for i in range(cnt):
            th=g.uniform(0,2*np.pi);r=np.sqrt(g.uniform())*(1-.55*i/cnt)*(n*.5-l*1.05)*(1+.12*np.sin(th*5+sd));x,y=int(n/2+r*np.cos(th)),int(n/2+r*np.sin(th));tone=(.46+.5*i/cnt)*g.uniform(.86,1.12)*(1-.16*(y/n-.5))
            shade_leaf(c,a,x,y,l*g.uniform(.7,1.15),w*g.uniform(.75,1.15),th+g.normal()*.55,tone,g,kind)
        # bleed colour under transparent texels so mips never go dark
        cc=c.copy();k=a[...,None]
        for s in(4,12,40): b=gaussian_filter(c*k,(s,s,0))/np.maximum(gaussian_filter(k,(s,s,0)),1e-4);cc=np.where(k>.5,cc,b);
        T.append(np.dstack([cc,a]))
    save(np.vstack([np.hstack(T[:2]),np.hstack(T[2:])]),'leaves',88)
def clouds(n=512):
    """Ray-marched cumulus sprites: R direct light, G ambient, A coverage. Billows grow billows: each puff carries smaller ones on its sunward shell."""
    from kit import fbm
    T=[];m=200;D=64
    for sd in range(4):
        g=np.random.default_rng(160+sd);y,x,z=np.meshgrid(np.linspace(1,-1,m),np.linspace(-1,1,m),np.linspace(-.7,.7,D),indexing='ij');B=[]
        for i in range(15):
            px=np.clip(g.normal()*.34,-.66,.66);h=(.62+.2*g.uniform())*np.exp(-(px/.40)**2);r=g.uniform(.12,.20)*(1.05-.55*abs(px));B.append((px,-.46+g.uniform()**.75*h,g.uniform(-.22,.22),r))
        for px,py,pz,r in list(B):
            for j in range(9):
                v=g.normal(size=3);v[1]=abs(v[1])*.9-.15;v/=np.linalg.norm(v);k=g.uniform(.30,.55);B.append((px+v[0]*r*.92,py+v[1]*r*.92,pz+v[2]*r*.9,r*k))
        d=np.full(x.shape,9.,np.float32)
        for px,py,pz,r in B:
            i0,i1=np.searchsorted(-np.linspace(1,-1,m),[-(py+r+.25),-(py-r-.25)]);j0,j1=np.searchsorted(np.linspace(-1,1,m),[px-r-.25,px+r+.25]);S_=np.s_[i0:i1,j0:j1];q=np.sqrt((x[S_]-px)**2+(y[S_]-py)**2+(z[S_]-pz)**2)-r;h=np.clip(.5+.5*(d[S_]-q)/.03,0,1);d[S_]=d[S_]*(1-h)+q*h-.03*h*(1-h)
        P=np.stack([x.ravel()+sd*5,y.ravel(),z.ravel()],1);f=fbm(P,4.5,5,sd).reshape(x.shape);w=np.clip((-.18-y)*2.2,0,1)
        den=np.clip((-d+.045*f-.05*np.abs(f)+.01)*(22-14*w),0,1)*np.clip((y+.56+.10*f)*6,0,1);den*=np.clip((1-np.abs(x))*7,0,1)*np.clip((1-np.abs(y))*7,0,1)
        den=gaussian_filter(den,.5);acc=np.zeros_like(den);L=np.array([-.55,.72,.45])
        for s_ in range(1,17):
            q=gaussian_filter(den,.10*s_) if s_%2 else q;acc+=np.roll(np.roll(np.roll(q,int(round(s_*L[1]*3.2)),0),int(round(-s_*L[0]*3.2)),1),int(round(-s_*L[2]*1.6)),2)*.32
        lit=np.exp(-acc*.62)*.86+np.exp(-acc*.16)*.14;amb=np.clip(.30+.7*(y+.55)/1.2,0,1)*np.exp(-gaussian_filter(den,4)*.75+.35)
        T_=np.ones((m,m));R=np.zeros((m,m));G=np.zeros((m,m))
        for k in range(D-1,-1,-1): a=1-np.exp(-den[:,:,k]*.75);R+=T_*a*lit[:,:,k];G+=T_*a*amb[:,:,k];T_*=1-a
        A=1-T_;R/=np.maximum(A,1e-3);G/=np.maximum(A,1e-3);im=np.dstack([R,G,R*0,A]);im[...,:2]=np.where(A[...,None]>.03,im[...,:2],.7)
        T.append(np.stack([np.asarray(Image.fromarray(im[...,c].astype(np.float32)).resize((n,n),Image.BICUBIC)) for c in range(4)],-1))
    save(np.vstack([np.hstack(T[:2]),np.hstack(T[2:])]),'clouds',88)
def noisetex(n=256):
    a=noise(n,4,6,71);d,_=worley(n,8,72);d2,_=worley(n,5,74);y,x=np.meshgrid(np.arange(n)/n,np.arange(n)/n,indexing='ij')
    g=np.random.default_rng(73);st=gaussian_filter(g.normal(size=(n,n)),(26,1.3),mode='wrap');st/=st.std()
    save(np.stack([.5+a*.19,np.clip(1-d[...,0],0,1),.5+st*.2],-1),'noise',95)
def sprites(n=128):
    """4x2 atlas: puff, spark, petal, leaf / ring, drop, ember, rune"""
    y,x=np.mgrid[-1:1:n*1j,-1:1:n*1j];r=np.hypot(x,y);t=np.arctan2(y,x);N=noise(n,4,4,81);one=np.ones((n,n))
    C=[];puff=np.clip(1-r-.0+.16*N*(1-r),0,1)**1.3;C.append((.82+.18*np.clip(-y+N*.3,-1,1),puff))
    sp=np.exp(-r*r*26)+.55*np.exp(-np.abs(x*y)*320)*np.exp(-r*3.4);C.append((one,np.clip(sp,0,1)*np.clip((1-r)*5,0,1)))
    u=(y+.75)/1.5;w=.62*np.sin(np.pi*np.clip(u,0,1)**.75)*(1-.25*np.exp(-(x/.1)**2)*(u>.9));C.append((.82+.2*u-.12*np.exp(-(x/.05)**2),np.clip((w-np.abs(x))*18,0,1)*(u>0)*(u<1)))
    w=.42*np.sin(np.pi*np.clip(u,0,1))**.8;C.append((.8+.2*(x>0)-.25*np.exp(-(x/.03)**2),np.clip((w-np.abs(x))*18,0,1)*(u>0)*(u<1)))
    C.append((one,np.exp(-((r-.78)/.05)**2)+.35*np.exp(-((r-.7)/.13)**2)))
    dr=np.hypot(x,(y-.2)/(1+.9*(y<.2)));C.append((.75+.25*np.exp(-((x+.15)**2+(y-.1)**2)*40),np.clip((.45-dr)*14,0,1)))
    C.append((one,np.clip(1-r*1.6+.35*N*(1-r),0,1)**.8))
    ru=np.exp(-((r-.8)/.025)**2)+np.exp(-((r-.62)/.018)**2)+np.exp(-(np.sin(t*4)*r/.03)**2)*(r>.3)*(r<.62)*.7+np.exp(-((r-.3)/.02)**2);C.append((one,np.clip(ru,0,1)))
    T=[np.dstack([c,c,c,np.clip(a,0,1)]) for c,a in C];save(np.vstack([np.hstack(T[:4]),np.hstack(T[4:])]),'sprites',92)
if __name__=='__main__':
    for n in sys.argv[1:] or ['grass','rock','path','soil','detail','leaves','clouds','noisetex','sprites']: globals()[n]()
