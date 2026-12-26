"""Surface library: one 512px tile per material family. R,G = tangent normal, B = painted tone (0.5 neutral).
Heights are modelled first, so normal, cavity shading and paint always agree. usage: mats.py [layer...]"""
import os,sys; sys.path.insert(0,os.path.dirname(__file__))
from textures import *
from scipy.ndimage import gaussian_filter as gf, distance_transform_edt
N=512
FAMILIES=['cutstone','masonry','plaster','grain','planks','tiles','rock','cobble','turf','soil','cloth','bark']
B=lambda a,s: gf(a,s,mode='wrap')
Y,X=np.meshgrid((np.arange(N)+.5)/N,(np.arange(N)+.5)/N,indexing='ij')
nz=lambda c,o=4,s=0: noise(N,c,o,s)
def cells(k,seed,jit=.8,relax=2,asp=1.):
    """Relaxed voronoi: distance to the border and a random value per stone."""
    from scipy.spatial import cKDTree
    g=np.random.default_rng(seed);c=(np.stack(np.meshgrid(np.arange(k),np.arange(k),indexing='ij'),-1).reshape(-1,2)+.5+g.uniform(-.5,.5,(k*k,2))*jit)/k
    wx=X+.010*nz(6,3,seed+1);wy=Y+.010*nz(6,3,seed+2);Q=np.stack([wy.ravel(),wx.ravel()],1)
    P=np.vstack([c+[i,j] for i in(-1,0,1) for j in(-1,0,1)]);d,i=cKDTree(P).query(Q,k=3);a,b=P[i[:,0]],P[i[:,1]];m=(a+b)/2;n=b-a;n/=np.linalg.norm(n,axis=1,keepdims=True)
    e=np.abs(((m-Q)*n).sum(1));b2=P[i[:,2]];n2=b2-a;n2/=np.linalg.norm(n2,axis=1,keepdims=True);e=np.minimum(e,np.abs((((a+b2)/2-Q)*n2).sum(1)));id_=i[:,0]%(k*k)
    return (e*k).reshape(N,N),g.uniform(0,1,k*k)[id_].reshape(N,N),((Q-a)*k).reshape(N,N,2)
def out(name,h,tone,depth):
    """h in 0..1, depth = relief in tile widths"""
    H=h*depth*N;nx=(np.roll(H,1,1)-np.roll(H,-1,1))/2;ny=(np.roll(H,-1,0)-np.roll(H,1,0))/2 # +y is up in the image
    l=np.sqrt(nx*nx+ny*ny+1);cav=np.clip((h-B(h,10))*1.3,-.34,.2)+np.clip((h-B(h,3))*1.6,-.26,.22)
    t=np.clip(tone+cav,.05,.98);t=t+(.5-t.mean())*.8;save(np.stack([nx/l*.5+.5,ny/l*.5+.5,t],-1),'m_'+name,88)
def chips(seed,k=22,a=.5): d,_=worley(N,k,seed);return np.clip(1-(d[...,0]/a),0,1)**2*np.clip(nz(5,2,seed)*2-1.2,0,1)
def cutstone():
    h=.6+.10*nz(5,5,1)+.05*nz(28,3,2)-.35*chips(3,16);d,_,_=cells(3,9,.9);crack=np.exp(-(d/.012)**2)*np.clip(nz(4,2,4),0,1);h=h-.3*crack;out('cutstone',B(h,.8),.5+.07*nz(4,4,5)+.05*nz(16,3,6),.030)
def masonry():
    g=np.random.default_rng(4);h=np.zeros((N,N));t=np.zeros((N,N));rows=[0,.13,.29,.42,.58,.70,.86,1.];q=X+.004*nz(9,2,7);r=Y+.004*nz(9,2,8)
    for i in range(7):
        a,b=rows[i],rows[i+1];x=g.uniform(0,.2);cuts=[x]
        while cuts[-1]<x+1-.16: cuts.append(cuts[-1]+g.uniform(.15,.34))
        cuts=[c for c in cuts if c<x+1-.10]+[x+1]
        for c0,c1 in zip(cuts,cuts[1:]):
            u=((q-c0)%1.)/(c1-c0);v=(r-a)/(b-a);w,hh=c1-c0,b-a;dx=np.minimum(u,1-u)*w;dy=np.minimum(v,1-v)*hh;rr=.022;dd=np.where((dx<rr)&(dy<rr),rr-np.hypot(rr-dx,rr-dy),np.minimum(dx,dy));ins=(u<1)&(v>=0)&(v<1)
            k=np.clip((dd-.006)/.020,0,1);k=1-(1-k)**2;lv=g.uniform(.72,1);sl=(u-.5)*g.uniform(-.12,.12)+(v-.5)*g.uniform(-.1,.1);h=np.where(ins,k*(lv+sl),h);t=np.where(ins,k*g.uniform(-.13,.13)-(1-k)*.12,t)
    out('masonry',B(h+(.05*nz(12,4,9)+.02*nz(40,2,1))*(h>.3)-.15*chips(6,26),.7),.5+t+.05*nz(7,4,10),.020)
def plaster():
    h=.5+.14*nz(4,5,11)+.05*nz(18,3,12);b=np.clip(h,0,1)[...,None].repeat(3,2);brush(b,1500,26,9,nz(3,2,13),.05,14,.5);d,_,_=cells(3,15,1.);cr=np.exp(-(d/.010)**2)*np.clip(nz(3,2,16)-.2,0,1);out('plaster',B(b[...,0]-.25*cr,1),.5+.09*nz(3,4,17)+.03*nz(16,3,18),.012)
def grain(save_=True,seed=20):
    w=nz(2,3,seed)*.05;q=X+w*.55;h=.5+.10*np.sin((q*9+.35*nz(2,2,seed+1))*2*np.pi)+.10*np.sin((q*23+.5*nz(2,2,seed+2))*2*np.pi);b=np.clip(h,0,1)[...,None].repeat(3,2);brush(b,2600,44,2.2,np.pi/2+w*1.2,.16,seed+3,.6,.04);h=b[...,0]
    g=np.random.default_rng(seed)
    for _ in range(3): cx,cy=g.uniform(0,1,2);dx=(X-cx+.5)%1-.5;dy=((Y-cy+.5)%1-.5)*.45;r=np.hypot(dx,dy);h=h+.22*np.sin(r*260)*np.exp(-(r/.035)**2)-.3*np.exp(-(r/.010)**2)
    if save_: out('grain',B(h,.6),.5+.10*nz(2,3,24)+.25*(h-.5),.012)
    return h
def planks():
    h=grain(False,30);n=6;u=(X*n)%1;i=(X*n).astype(int);g=np.random.default_rng(3);off=g.uniform(0,1,n)[i];e=np.minimum(u,1-u)/n;ed=np.clip(e/.012,0,1);v=(Y+off)%1;ed=np.minimum(ed,np.clip(np.minimum(v,1-v)/.010,0,1));nail=np.zeros((N,N))
    for vy in(.045,.955):
        for ux in(.25,.75): nail+=np.exp(-((np.hypot((u-ux)/n,(v-vy)))/.0075)**4)
    out('planks',B((.45+.4*h+g.uniform(-.1,.1,n)[i])*(1-(1-ed)**2)+.12*nail,.7),.5+g.uniform(-.13,.13,n)[i]+.2*(h-.5)-.22*np.clip(nail,0,1),.016)
def tiles():
    n=6;h=np.full((N,N),-9.);t=np.zeros((N,N));g=np.random.default_rng(8);rt=g.uniform(-1,1,(n,n));y=(1-Y)*n # up the slope
    for r in range(-1,n+1):
        for lay in(0,):
            vv=y-r;off=.5*(r%2);u=(X*n+off)%1-.5;c=((X*n+off)//1).astype(int)%n;L=1.42;bot=-.30*np.sqrt(np.clip(1-(u/.5)**2,0,1))+.30;ins=(vv>=bot-.02)&(vv<L);e=np.clip(np.minimum((.5-np.abs(u))/.07,(vv-bot+.02)/.09),0,1);prof=(1-(1-e)**2)*(.62-.40*vv/L+.10*(1-(2*u)**2)+.04*rt[r%n,c]);prof=np.where(ins,prof+.05,-9);k=prof>h;h=np.where(k,prof,h);t=np.where(k,.13*rt[r%n,c]-.12*(1-e),t)
    h=np.clip(h,0,1);out('tiles',B(h+.025*nz(14,3,41),.7),.5+t+.05*nz(6,3,42),.050)
def rock():
    s=nz(3,4,50);q=(Y*5+.55*s);st=np.abs(((q)%1)-.5)*2;d,i,_=cells(6,51,1.);d2,i2,_=cells(14,52,1.);fac=np.clip(d*2.6,0,1)*.40+.30*i+np.clip(d2*2.4,0,1)*.12+.12*i2;h=.60*fac+.20*st**.6+.15*nz(5,5,53)+.04*nz(30,2,54);h=(h-h.min())/(np.ptp(h));b=h[...,None].repeat(3,2);brush(b,900,26,12,.35*nz(3,2,55),.03,56,.38);out('rock',B(b[...,0],.7),.5+.10*(i-.5)+.09*nz(4,4,57),.085)
def cobble():
    d,i,p=cells(9,60,.72);e=np.clip((d-.045)/.17,0,1);k=1-(1-e)**2.4;g=np.random.default_rng(6);tl=(p*np.stack([i*2-1,((i*7.7)%1)*2-1],-1)).sum(-1);h=k*(.70+.22*i+.16*tl)+(.05*nz(18,4,61))*k+(1-e)*(.10+.10*nz(24,3,62))-.12*chips(63,24)*k
    out('cobble',B(h,.8),.5+(i-.5)*.24*k-.17*(1-k)+.05*nz(5,3,64),.034)
def turf():
    g=np.random.default_rng(70);b=np.clip(.35+.14*nz(5,4,71),0,1)[...,None].repeat(3,2);a=np.pi/2+nz(4,2,72)*.9;brush(b,5000,16,3.0,a,.30,73,.75,.6);brush(b,5200,11,1.7,a,.45,74,.8,.7);h=b[...,0];out('turf',B(h,.6),.38+.32*h+.07*nz(4,3,75),.030)
def soil():
    d,i,_=cells(20,80,1.);e=np.clip((d-.1)*3.5,0,1)*(i>.55);h=.35+.16*nz(6,5,81)+.35*(1-(1-e)**2)*i;out('soil',B(h,.8),.46+.16*e*(i-.3)+.08*nz(5,4,82),.030)
def cloth():
    n=64;w=.5+.25*np.sin(X*n*2*np.pi)*np.cos(Y*n*np.pi)+.25*np.sin(Y*n*2*np.pi);f=.5*np.sin((X*3+.25*nz(2,2,90))*2*np.pi);h=.5+.10*(w-.5)+.18*f+.10*nz(4,4,91);out('cloth',h,.5+.06*nz(5,4,92)+.08*(w-.5),.016)
def bark():
    q=X+.05*nz(3,3,100);r=np.abs(((q*9+.7*nz(4,3,101))%1)-.5)*2;h=.55*r**.7+.16*nz(8,4,102);b=np.clip(h,0,1)[...,None].repeat(3,2);brush(b,2200,30,4,np.pi/2+.2*nz(3,2,103),.18,104,.55,.1);out('bark',B(b[...,0],.8),.5+.08*nz(4,4,105),.045)
if __name__=='__main__':
    for f in(sys.argv[1:] or FAMILIES): globals()[f]()
