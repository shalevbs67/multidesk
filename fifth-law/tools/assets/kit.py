"""Sculpting kit: signed-distance organics, chamfered hard-surface parts, ray-cast AO and a compact GLB writer.

Vertex contract used by the game's single uber-material:
  COLOR_0 rgb = linear albedo, a = ambient occlusion
  TEXCOORD_0  = (emissive 0..1, metalness 0..1)
  TEXCOORD_1  = (wind weight 0..1, painted-detail channel: 0 none, .25 stone, .5 wood, .75 cloth, 1 scales)
                props use the channel as a material family instead: fam(i), see mats.py and shader
  TEXCOORD_2  = metres on the surface divided by the family's tile size (props only; absent parts are projected)
Axes: +Y up, +Z forward (glTF). Rest pose joints carry translation only.
"""
import json, struct, numpy as np
from skimage.measure import marching_cubes
import fast_simplification as fs
from scipy.ndimage import gaussian_filter
STONE,WOOD,CLOTH,SCALE=.25,.5,.75,1.0

def rgb(h):
    h=h.lstrip('#'); c=np.array([int(h[i:i+2],16)/255 for i in (0,2,4)]); return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def V(*a): return np.array(a,float)
def norm(v): return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
def rot(ax,deg):
    a=np.radians(deg);c,s=np.cos(a),np.sin(a)
    return {'x':np.array([[1,0,0],[0,c,-s],[0,s,c]]),'y':np.array([[c,0,s],[0,1,0],[-s,0,c]]),'z':np.array([[c,-s,0],[s,c,0],[0,0,1]])}[ax]
def euler(x=0,y=0,z=0): return rot('y',y)@rot('x',x)@rot('z',z)

# ---------- SDF ----------
def smin(a,b,k):
    if k<=0: return np.minimum(a,b)
    h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k): return -smin(-a,-b,k)
class S:
    """Lazy SDF; f(P)->d with P (N,3) float32."""
    def __init__(s,f): s.f=f
    def __call__(s,p): return s.f(p)
    def u(s,o,k=.02): return S(lambda p:smin(s(p),o(p),k))
    def cut(s,o,k=.01): return S(lambda p:smax(s(p),-o(p),k))
    def also(s,o,k=.01): return S(lambda p:smax(s(p),o(p),k))
    def grow(s,r): return S(lambda p:s(p)-r)
    def mirror(s): return S(lambda p:s(np.stack([np.abs(p[:,0]),p[:,1],p[:,2]],1)))
    def disp(s,g): return S(lambda p:s(p)+g(p))
    def at(s,t,R=None):
        t=np.asarray(t,np.float32)
        return S((lambda p:s(p-t)) if R is None else (lambda p:s((p-t)@np.asarray(R,np.float32))))
def ball(c,r):
    c=np.asarray(c,np.float32); return S(lambda p:np.linalg.norm(p-c,axis=1)-r)
def ell(c,r,R=None):
    c=np.asarray(c,np.float32); r=np.asarray(r,np.float32)
    def f(p):
        q=p-c
        if R is not None: q=q@np.asarray(R,np.float32)
        k0=np.linalg.norm(q/r,axis=1); k1=np.linalg.norm(q/(r*r),axis=1); return k0*(k0-1)/np.maximum(k1,1e-6)
    return S(f)
def cap(a,b,ra,rb=None):
    a=np.asarray(a,np.float32);b=np.asarray(b,np.float32);rb=ra if rb is None else rb;ab=b-a;L=float(ab@ab)+1e-12
    def f(p):
        t=np.clip((p-a)@ab/L,0,1); return np.linalg.norm(p-a-t[:,None]*ab,axis=1)-(ra+(rb-ra)*t)
    return S(f)
def rbox(c,h,r=.01,R=None):
    c=np.asarray(c,np.float32);h=np.asarray(h,np.float32)
    def f(p):
        q=p-c
        if R is not None: q=q@np.asarray(R,np.float32)
        q=np.abs(q)-h+r; return np.linalg.norm(np.maximum(q,0),axis=1)+np.minimum(q.max(1),0)-r
    return S(f)
def chain(pts,rs,k=.02,sx=1.0):
    pts=[np.asarray(p,float) for p in pts]
    def f(p):
        d=None
        for i in range(len(pts)-1):
            e=cap(pts[i],pts[i+1],rs[i],rs[i+1])(p); d=e if d is None else smin(d,e,k)
        return d
    return S(f)
def union(l,k=.02):
    def f(p):
        d=l[0](p)
        for s in l[1:]: d=smin(d,s(p),k)
        return d
    return S(f)
def curve(pts,n):
    """Catmull-Rom through pts, n samples; pts may have any width (xyz+radius)."""
    P=np.asarray(pts,float); P=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]); m=len(P)-3; out=[]
    for t in np.linspace(0,m,n):
        i=min(int(t),m-1); u=t-i; a,b,c,d=P[i:i+4]
        out.append(.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3))
    return np.array(out)

_rng=np.random.default_rng(7); _g=[_rng.normal(size=(32,32,32)).astype(np.float32) for _ in range(2)]
def vnoise(p,scale=1.,seed=0):
    from scipy.ndimage import map_coordinates
    return map_coordinates(_g[seed%2],((np.asarray(p)*scale+seed*7.3)%32).T,order=1,mode='grid-wrap')
def fbm(p,scale=1.,oct=4,seed=0):
    s=0;a=.5
    for i in range(oct): s=s+a*vnoise(p,scale*2**i,seed+i); a*=.5
    return s

TILE_M=[2.2,2.6,3.2,.95,1.7,1.9,8.,6.,4.,3.,.7,1.6] # metres covered by one tile of each family
fam=lambda i:(i+1)*16/255
_uvr=np.random.default_rng(12)
def facemap(v,n,wood=None):
    """Per-part projection in the part's own frame; grain (v) follows the long axis `wood`."""
    a=np.abs(n).argmax(1);o=np.zeros((len(v),2));L=1 if wood is None else wood
    for k in range(3):
        r=[i for i in range(3) if i!=k];vv=L if L in r else r[-1];uu=[i for i in r if i!=vv][0];q=a==k;o[q,0]=v[q,uu];o[q,1]=v[q,vv]
    return o+_uvr.uniform(0,5,2)
class Mesh:
    def __init__(s,v,f,n=None,c=None,e=0.,m=0.,w=0.,d=0.,ao=None,j=None,wt=None):
        s.v=np.asarray(v,float).reshape(-1,3);s.f=np.asarray(f,int).reshape(-1,3);N=len(s.v)
        s.n=normals(s.v,s.f) if n is None else np.asarray(n,float)
        full=lambda x,k=1:(np.broadcast_to(np.asarray(x,float),(N,k)).copy() if k>1 else np.broadcast_to(np.asarray(x,float),(N,)).copy())
        s.c=full(rgb('#ffffff') if c is None else c,3);s.e=full(e);s.m=full(m);s.w=full(w);s.d=full(d);s.ao=full(1. if ao is None else ao)
        s.j=j;s.wt=wt;s.t=np.full((N,2),np.nan)
    def tf(s,t=(0,0,0),R=None,sc=1.):
        sc=np.broadcast_to(np.asarray(sc,float),(3,)); v=s.v*sc; n=s.n/sc; f=s.f
        if np.prod(sc)<0: f=f[:,::-1]
        if R is not None: v=v@R.T;n=n@R.T
        return s._new(v+np.asarray(t,float),f,norm(n))
    def _new(s,v,f,n): m=Mesh(v,f,n,s.c,s.e,s.m,s.w,s.d,s.ao,s.j,s.wt);m.t=s.t.copy();return m
    def copy(s): return s._new(s.v.copy(),s.f.copy(),s.n.copy())
    def paint(s,fn): s.c=np.clip(fn(s.v,s.n,s.c),0,1); return s
    def bind(s,j):
        N=len(s.v); s.j=np.zeros((N,4),int); s.j[:,0]=j; s.wt=np.tile([1.,0,0,0],(N,1)); return s
def normals(v,f):
    n=np.zeros_like(v);fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    for i in range(3): np.add.at(n,f[:,i],fn)
    return norm(n)
def join(l):
    l=[m for m in l if len(m.v)]; o=0;F=[]
    for m in l: F.append(m.f+o);o+=len(m.v)
    cat=lambda k:np.concatenate([getattr(m,k) for m in l])
    m=Mesh(cat('v'),np.concatenate(F),cat('n'),cat('c'),cat('e'),cat('m'),cat('w'),cat('d'),cat('ao'),cat('j') if l[0].j is not None else None,cat('wt') if l[0].wt is not None else None);m.t=cat('t');return m

DETAIL=1. # face budget multiplier; background characters use less than half of the hero's
def sculpt(sdf,lo,hi,h,tris=None,c='#ffffff',e=0.,m=0.,d=0.,w=0.):
    """Mesh an SDF with sparse evaluation and gradient normals (true smooth shading after decimation)."""
    if tris: tris=int(tris*DETAIL)
    lo=np.asarray(lo,np.float32);hi=np.asarray(hi,np.float32)
    n=np.ceil((hi-lo)/h).astype(int)+1; B=6
    # coarse pass, refine only blocks that may contain the surface
    cn=(n+B-1)//B+1; cg=np.stack(np.meshgrid(*[lo[i]+np.arange(cn[i])*h*B for i in range(3)],indexing='ij'),-1).reshape(-1,3).astype(np.float32)
    cd=ev(sdf,cg).reshape(cn); vol=np.repeat(np.repeat(np.repeat(cd,B,0),B,1),B,2)[:n[0],:n[1],:n[2]].astype(np.float32)
    near=np.abs(cd)<h*B*2.6
    from scipy.ndimage import maximum_filter
    near=maximum_filter(near,3); mask=np.repeat(np.repeat(np.repeat(near,B,0),B,1),B,2)[:n[0],:n[1],:n[2]]
    idx=np.argwhere(mask); vol[mask]=ev(sdf,(lo+idx*h).astype(np.float32))
    v,f,_,_=marching_cubes(vol,0.); v=v*h+lo; f=f[:,::-1]
    if np.einsum('ij,ij->',v[f[:,0]],np.cross(v[f[:,1]],v[f[:,2]]))<0: f=f[:,::-1]
    if tris and len(f)>tris: v,f=fs.simplify(v.astype(np.float32),f.astype(np.int32),1-tris/len(f),agg=4); f=np.asarray(f)
    v=v.astype(np.float32); g=np.zeros_like(v); ep=h*.75
    for i in range(3):
        o=np.zeros(3,np.float32);o[i]=ep; g[:,i]=ev(sdf,v+o)-ev(sdf,v-o)
    return Mesh(v,f,norm(g),rgb(c) if isinstance(c,str) else c,e,m,w,d)
def ev(sdf,p,ch=400000): return np.concatenate([sdf(p[i:i+ch]) for i in range(0,len(p),ch)]) if len(p) else np.zeros(0,np.float32)

# ---------- hard surface ----------
def _flat(vs,fs_,**k):
    """Flat-shaded polygons: every face gets its own vertices."""
    v=[];f=[];n=[]
    vs=np.asarray(vs,float)
    for q in fs_:
        p=vs[list(q)];nn=norm(np.cross(p[1]-p[0],p[2]-p[0])[None])[0];o=len(v);v+=list(p);n+=[nn]*len(q)
        f+=[[o,o+i,o+i+1] for i in range(1,len(q)-1)]
    return Mesh(v,f,n,**k)
def box(c,h,b=.02,R=None,col='#ffffff',taper=1.,**k):
    """Chamfered box with smooth bevel normals; h = half extents."""
    h=np.asarray(h,float);b=min(b,h.min()*.9);V_=[];F=[];N=[]
    sg=np.array([[x,y,z] for x in(-1,1) for y in(-1,1) for z in(-1,1)],float); idx={}
    for i,s in enumerate(sg):
        for a in range(3):
            q=s*(h-b);q[a]=s[a]*h[a]; idx[(i,a)]=len(V_); V_.append(q); nn=np.zeros(3);nn[a]=s[a];N.append(nn)
    V_=np.array(V_);N=np.array(N)
    key=lambda x,y,z:(x*4+y*2+z)
    for a in range(3):
        o=[i for i in range(3) if i!=a]
        for s in(0,1):
            cs=[]
            for (i,j) in((0,0),(1,0),(1,1),(0,1)):
                t=[0,0,0];t[a]=s;t[o[0]]=i;t[o[1]]=j;cs.append(idx[(key(*t),a)])
            F.append(cs)
            for j in(0,1): # edge between faces a and o[0], along o[1]
                q=[]
                for l in(0,1):
                    t=[0,0,0];t[a]=s;t[o[0]]=j;t[o[1]]=l;q.append(key(*t))
                if a<o[0]: F.append([idx[(q[0],a)],idx[(q[1],a)],idx[(q[1],o[0])],idx[(q[0],o[0])]])
                t=[0,0,0]
            for l in(0,1):
                q=[]
                for j in(0,1):
                    t=[0,0,0];t[a]=s;t[o[1]]=l;t[o[0]]=j;q.append(key(*t))
                if a<o[1]: F.append([idx[(q[0],a)],idx[(q[1],a)],idx[(q[1],o[1])],idx[(q[0],o[1])]])
    for i in range(8): F.append([idx[(i,0)],idx[(i,1)],idx[(i,2)]])
    T=[]
    for q in F:
        p=V_[q];nn=np.cross(p[1]-p[0],p[2]-p[0])
        if nn@p.mean(0)<0: q=q[::-1]
        T+=[[q[0],q[i],q[i+1]] for i in range(1,len(q)-1)]
    if taper!=1.:
        s=1+(taper-1)*(V_[:,1:2]/h[1]*.5+.5);V_[:,[0,2]]*=s
    m=Mesh(V_,T,N,rgb(col) if isinstance(col,str) else col,**k);m.t=facemap(m.v,m.n,int(h.argmax()));return m.tf(c,R)
def lbox(c,h,R=None,col='#ffffff',**k):
    """12-triangle block whose normals lean to the corners, so it still reads as softly bevelled."""
    m=_flat([[x*h[0],y*h[1],z*h[2]] for x in(-1,1) for y in(-1,1) for z in(-1,1)],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],c=rgb(col) if isinstance(col,str) else col,**k)
    m.t=facemap(m.v,m.n,int(np.argmax(h)));m.n=norm(m.n+.32*norm(m.v/np.asarray(h,float)));return m.tf(c,R)
_ico=None
def blob(c,r,col,sq=(1,1,1),**k):
    """20-triangle smooth ball for leaves, petals and fruit."""
    global _ico
    if _ico is None:
        p=(1+5**.5)/2;v=norm(np.array([[-1,p,0],[1,p,0],[-1,-p,0],[1,-p,0],[0,-1,p],[0,1,p],[0,-1,-p],[0,1,-p],[p,0,-1],[p,0,1],[-p,0,-1],[-p,0,1]],float))
        _ico=(v,np.array([[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]]))
    return Mesh(_ico[0]*r,_ico[1],_ico[0].copy(),rgb(col) if isinstance(col,str) else col,**k).tf(c,None,sq)
def lathe(prof,n=24,col='#ffffff',c=(0,0,0),smooth=True,a0=0,a1=360,**k):
    """prof: [(r,y)...] bottom to top on the outside."""
    P=np.asarray(prof,float);A=np.radians(np.linspace(a0,a1,n+1));M=len(P)
    v=np.array([[r*np.sin(a),y,r*np.cos(a)] for a in A for r,y in P]);f=[]
    for i in range(n):
        for j in range(M-1):
            a,b=i*M+j,(i+1)*M+j;f+=[[a,b,b+1],[a,b+1,a+1]]
    f=np.array(f);ar=np.linalg.norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]),axis=1);f=f[ar>1e-12]
    nn=normals(v,f)
    if a1-a0==360: # weld seam normals
        s=norm(nn[:M]+nn[-M:]);nn[:M]=s;nn[-M:]=s
    m=Mesh(v,f,nn,rgb(col) if isinstance(col,str) else col,**k);al=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]);R_=np.median(P[:,0]);m.t=np.stack([np.repeat(A*R_,M),np.tile(al,n+1)],1);return m.tf(c)
def tube(pts,rad,n=8,col='#ffffff',closed=False,**k):
    P=np.asarray(pts,float);r=np.broadcast_to(np.asarray(rad,float),(len(P),));T=np.gradient(P,axis=0);T=norm(T)
    if closed: T=norm(np.roll(P,-1,0)-np.roll(P,1,0))
    u=np.cross(T[0],[0,1,0]); u=np.cross(T[0],[1,0,0]) if np.linalg.norm(u)<.1 else u;u=norm(u[None])[0];v=[];N=[]
    for i in range(len(P)):
        u=u-T[i]*(u@T[i]);u=u/np.linalg.norm(u);w=np.cross(T[i],u)
        for a in np.linspace(0,2*np.pi,n,endpoint=False):
            d=u*np.cos(a)+w*np.sin(a);v.append(P[i]+d*r[i]);N.append(d)
    f=[];L=len(P)
    for i in range(L if closed else L-1):
        for j in range(n):
            a=i*n+j;b=i*n+(j+1)%n;c=((i+1)%L)*n+j;d=((i+1)%L)*n+(j+1)%n;f+=[[a,b,d],[a,d,c]]
    if not closed:
        for e,s in((0,-1),(L-1,1)):
            o=len(v);v.append(P[e]);N.append(T[e]*s)
            for j in range(n):
                a,b=e*n+j,e*n+(j+1)%n; f.append([o,a,b] if s>0 else [o,b,a])
    m=Mesh(v,f,N,rgb(col) if isinstance(col,str) else col,**k);al=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]);tt=np.stack([np.tile(np.abs(np.arange(n)/n-.5)*2,L)*np.repeat(r,n)*3.1,np.repeat(al,n)],1);m.t=np.vstack([tt,np.zeros((len(v)-len(tt),2))]);return m
def gem(h,r,n=6,col='#5fd0ff',tip=.35,jit=0.,seed=0,**k):
    """Crystal shard standing on the origin, flat facets."""
    g=np.random.default_rng(seed);A=np.linspace(0,2*np.pi,n,endpoint=False)+g.uniform(-jit,jit,n);R=r*(1+g.uniform(-jit,jit,n))
    lo=np.stack([np.cos(A)*R*.72,np.zeros(n),np.sin(A)*R*.72],1);mi=np.stack([np.cos(A)*R,np.full(n,h*(1-tip))+g.uniform(-.06,.06,n)*h,np.sin(A)*R],1)
    v=np.vstack([lo,mi,[[r*.12,h,0]]]);F=[]
    for i in range(n):
        j=(i+1)%n;F+=[[j,i,i+n],[j,i+n,j+n],[j+n,i+n,2*n]]
    m=_flat(v,F,c=rgb(col) if isinstance(col,str) else col,**k);t=m.v[:,1:2]/h
    m.c=np.clip(m.c*(.55+.7*t)+.18*t**3,0,1);m.c=np.clip(m.c*(1+np.repeat(g.uniform(-.18,.22,(len(F),1)),3,0)[:len(m.v)]),0,1);return m
def sheet(fn,nu,nv,col='#ffffff',two=True,**k):
    """Parametric surface fn(u,v)->xyz, u,v in 0..1."""
    U,W=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv),indexing='ij');v=np.array([fn(a,b) for a,b in zip(U.ravel(),W.ravel())])
    f=[]
    for i in range(nu-1):
        for j in range(nv-1):
            a=i*nv+j;f+=[[a,a+nv,a+nv+1],[a,a+nv+1,a+1]]
    m=Mesh(v,f,None,rgb(col) if isinstance(col,str) else col,**k);G=v.reshape(nu,nv,3);mu=np.linalg.norm(np.diff(G,axis=0),axis=2).sum(0).mean();mv=np.linalg.norm(np.diff(G,axis=1),axis=2).sum(1).mean();m.t=np.stack([U.ravel()*mu,W.ravel()*mv],1)
    if two: b=m.copy();b.f=b.f[:,::-1];b.n=-b.n;m=join([m,b])
    m.uv=np.stack([U.ravel(),W.ravel()],1);return m

def bake_ao(m,rays=48,dist=3.,strength=1.,floor=None,seed=1):
    from trimesh.ray.ray_pyembree import RayMeshIntersector
    import trimesh
    g=np.random.default_rng(seed);v,f=m.v,m.f
    if floor is not None:
        o=len(v);S_=200;v=np.vstack([v,[[-S_,floor,-S_],[S_,floor,-S_],[S_,floor,S_],[-S_,floor,S_]]]);f=np.vstack([f,[[o,o+2,o+1],[o,o+3,o+2]]])
    R=RayMeshIntersector(trimesh.Trimesh(v,f,process=False));N=len(m.v);occ=np.zeros(N)
    eps=dist*.004
    for _ in range(rays):
        d=g.normal(size=(N,3));d=norm(norm(d)+m.n*1.02);loc=m.v+m.n*eps
        hit,ray,_x=R.intersects_id(loc,d,multiple_hits=False,return_locations=True)
        t=np.linalg.norm(_x-loc[ray],axis=1);occ[ray]+=np.clip(1-t/dist,0,1)**.6
    m.ao=np.clip(1-strength*occ/rays,.08,1)*m.ao;return m

# ---------- rig ----------
class Rig:
    def __init__(s): s.names=[];s.par=[];s.pos=[];s.tip=[]
    def add(s,name,pos,parent=None,tip=None):
        s.names.append(name);s.par.append(-1 if parent is None else s.names.index(parent));s.pos.append(np.asarray(pos,float));s.tip.append(np.asarray(pos if tip is None else tip,float));return s
    def i(s,n): return s.names.index(n)
    def bind(s,m,bones,p=5.,rad=None):
        """Smooth weights by distance to bone segments, limited to `bones`."""
        ids=[s.i(b) for b in bones];D=[]
        for k,b in enumerate(ids):
            a,ab=s.pos[b],s.tip[b]-s.pos[b];t=np.clip((m.v-a)@ab/max(ab@ab,1e-9),0,1);d=np.linalg.norm(m.v-a-t[:,None]*ab,axis=1)
            D.append(d/(rad[k] if rad else 1.))
        W=1/np.maximum(np.stack(D,1),1e-3)**p
        o=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,o,1);J=np.array(ids)[o]
        if w.shape[1]<4: z=4-w.shape[1];w=np.pad(w,((0,0),(0,z)));J=np.pad(J,((0,0),(0,z)))
        w/=w.sum(1,keepdims=True);w[w<.03]=0;w/=w.sum(1,keepdims=True);m.j,m.wt=J,w;return m

def lite(m,tris):
    """Distant version of a rigged mesh: welded, decimated, attributes taken from the nearest original vertex that faces the same way."""
    from scipy.spatial import cKDTree
    P=np.round(m.v,5);_,a0,i0=np.unique(P,axis=0,return_index=True,return_inverse=True);back=np.sum(m.n*m.n[a0[i0.ravel()]],1)<-.5 # two-sided cloth keeps both faces
    _,first,inv=np.unique(np.column_stack([P,back]),axis=0,return_index=True,return_inverse=True);inv=inv.ravel();f=inv[m.f];f=f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])];f=f[np.unique(np.sort(f,1),axis=0,return_index=True)[1]]
    v,f=fs.simplify(m.v[first].astype(np.float32),f.astype(np.int32),1-tris/len(f),agg=5);f=np.asarray(f,int);n=normals(v,f);k=cKDTree(np.hstack([m.v,m.n*.02])).query(np.hstack([v,n*.02]))[1]
    return Mesh(v,f,norm(n+m.n[k]),m.c[k],m.e[k],m.m[k],m.w[k],m.d[k],m.ao[k],*((m.j[k],m.wt[k]) if m.j is not None else (None,None)))
def write_glb(path,parts,rig=None,empties=None):
    """parts: {name: Mesh}. empties: {name:(x,y,z)} exported as nodes for sockets and anchors."""
    if rig: parts={**parts,**{n+'_lo':lite(m,int(np.clip(len(m.f)*.17,8000,20000)) if len(m.f)>9000 else max(200,len(m.f)//2)) for n,m in parts.items()}}
    buf=bytearray();views=[];acc=[]
    def put(a,ct,ty,norm_=False,target=34962,mm=False):
        while len(buf)%4: buf.append(0)
        o=len(buf);b=a.tobytes();buf.extend(b);v={'buffer':0,'byteOffset':o,'byteLength':len(b),'target':target}
        if target==34962: v['byteStride']=len(b)//len(a)
        views.append(v);x={'bufferView':len(views)-1,'componentType':ct,'count':len(a) if target==34962 else a.size,'type':ty}
        if norm_: x['normalized']=True
        if mm: x['min']=a.min(0).tolist();x['max']=a.max(0).tolist()
        acc.append(x);return len(acc)-1
    u8=lambda a:np.round(np.clip(a,0,1)*255).astype(np.uint8)
    nodes=[];meshes=[];roots=[]
    if rig:
        for i,n in enumerate(rig.names):
            p=rig.par[i];t=rig.pos[i]-(rig.pos[p] if p>=0 else 0);nodes.append({'name':n,'translation':t.tolist()})
            if p>=0: nodes[p].setdefault('children',[]).append(i)
            else: roots.append(i)
    total=0
    for name,m in parts.items():
        assert np.isfinite(m.v).all(),name+': bad vertex'
        N=len(m.v);total+=len(m.f);n=np.zeros((N,4),np.int8);n[:,:3]=np.round(norm(m.n)*127)
        # sqrt-encoded colour keeps dark tones precise in 8 bits; decoded in the shader
        at={'POSITION':put(m.v.astype(np.float32),5126,'VEC3',mm=True),'NORMAL':put(n,5120,'VEC3',True),
            'COLOR_0':put(u8(np.column_stack([np.sqrt(np.clip(m.c,0,1)),m.ao])),5121,'VEC4',True),
            'TEXCOORD_0':put(np.column_stack([u8(np.column_stack([m.e,m.m])),np.zeros((N,2),np.uint8)]),5121,'VEC2',True),
            'TEXCOORD_1':put(np.column_stack([u8(np.column_stack([m.w,m.d])),np.zeros((N,2),np.uint8)]),5121,'VEC2',True)}
        if not rig and np.isfinite(m.t).any() and not hasattr(m,'leaf'):
            li=np.round(m.d*15.9375).astype(int)-1;sz=np.array(TILE_M+[1.]*8)[np.clip(li,0,19)];at['TEXCOORD_2']=put(np.nan_to_num(m.t/sz[:,None],nan=-999.).astype(np.float32),5126,'VEC2')
        if rig:
            w=u8(m.wt).astype(int);w[:,0]+=255-w.sum(1);at['JOINTS_0']=put(m.j.astype(np.uint8),5121,'VEC4');at['WEIGHTS_0']=put(w.astype(np.uint8),5121,'VEC4',True)
        ix=m.f.astype(np.uint16 if N<65536 else np.uint32).ravel();ia=put(ix,5123 if N<65536 else 5125,'SCALAR',target=34963)
        meshes.append({'name':name,'primitives':[{'attributes':at,'indices':ia}]});nd={'name':name,'mesh':len(meshes)-1}
        if rig: nd['skin']=0
        nodes.append(nd);roots.append(len(nodes)-1)
    for k,p in (empties or {}).items(): nodes.append({'name':k,'translation':[float(x) for x in p]});roots.append(len(nodes)-1)
    g={'asset':{'version':'2.0','generator':'THE FIFTH LAW asset kit'},'extensionsUsed':['KHR_mesh_quantization'],'extensionsRequired':['KHR_mesh_quantization'],'scene':0,'scenes':[{'nodes':roots}],'nodes':nodes,'meshes':meshes}
    if rig:
        ibm=np.tile(np.eye(4,dtype=np.float32),(len(rig.names),1,1))
        for i,p in enumerate(rig.pos): ibm[i,3,:3]=-p
        while len(buf)%4: buf.append(0)
        o=len(buf);b=ibm.tobytes();buf.extend(b);views.append({'buffer':0,'byteOffset':o,'byteLength':len(b)});acc.append({'bufferView':len(views)-1,'componentType':5126,'count':len(rig.names),'type':'MAT4'})
        g['skins']=[{'joints':list(range(len(rig.names))),'inverseBindMatrices':len(acc)-1,'skeleton':0}]
    while len(buf)%4: buf.append(0)
    g['bufferViews']=views;g['accessors']=acc;g['buffers']=[{'byteLength':len(buf)}];j=json.dumps(g,separators=(',',':')).encode();j+=b' '*(-len(j)%4)
    with open(path,'wb') as fh: fh.write(struct.pack('<III',0x46546C67,2,12+8+len(j)+8+len(buf))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(buf),0x004E4942)+buf)
    print(f'{path.split("/")[-1]:24s} {total:7d} tris {len(buf)/1024:7.0f} KB');return total
