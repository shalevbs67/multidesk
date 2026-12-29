"""Things that are worn or carried. Every mesh is stored in the space of the joint it hangs on: `item@joint`."""
import sys,os,json,struct
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
import trimesh
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','public','assets','')
V=lambda *a:np.array(a,float)
LEATHER,CLOTH,WOOD=.625,.8,.6;fam=lambda i:0.
GOLD='#d9a43c';DARK='#4a2c1c';ICE='#8fe4ff';STEEL='#c9d4e2'
def load(name,first):
    b=open(OUT+name+'.glb','rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);B=b[28+n:];P={}
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];ty={5126:np.float32,5123:np.uint16,5125:np.uint32}[a['componentType']];k={'VEC3':3,'SCALAR':1}[a['type']];return np.frombuffer(B,ty,a['count']*k,v.get('byteOffset',0)).reshape(-1,k)
    N=j['nodes'];par={c:i for i,q in enumerate(N) for c in q.get('children',[])}
    def pos(i): t=V(*N[i].get('translation',(0,0,0)));return t+(pos(par[i]) if i in par else 0)
    for i,q in enumerate(N):
        if 'mesh' not in q: P[q['name']]=pos(i)
    m=next(m for m in j['meshes'] if m['name'].startswith(first) and not m['name'].endswith('_lo'))['primitives'][0];return P,trimesh.Trimesh(acc(m['attributes']['POSITION']),acc(m['indices']).reshape(-1,3),process=False)
def hits(T,o,d,last=False):
    """distance to the surface along rays; NaN gaps are filled from neighbours"""
    from trimesh.ray.ray_pyembree import RayMeshIntersector
    o=np.broadcast_to(o,d.shape).astype(float);tri,ray,loc=RayMeshIntersector(T).intersects_id(o,d,multiple_hits=last,return_locations=True);t=np.linalg.norm(loc-o[ray],axis=1);r=np.full(len(d),np.nan)
    for a,b in zip(ray,t): r[a]=b if np.isnan(r[a]) else (max if last else min)(r[a],b)
    return r
from scipy.ndimage import median_filter,gaussian_filter
def shell(T,org,dirs,shape,off,col,last=False,sm=1.,rim=True,cap=9.,**k):
    """plate that follows a body: ray grid, smoothed, lifted off the skin, with a raised gold edge"""
    r=hits(T,org,dirs,last);r=np.where(np.isnan(r),np.nanmedian(r),r);r=np.minimum(r,cap).reshape(shape);r=gaussian_filter(median_filter(r,5,mode='nearest'),sm,mode='nearest')+off;P=(np.broadcast_to(org,dirs.shape)+dirs*r.reshape(-1,1)).reshape(*shape,3)
    a,b=shape;fn=lambda u,v:P[int(round(u*(a-1))),int(round(v*(b-1)))];L=[sheet(fn,a,b,col,True,**k)]
    if rim: e=np.vstack([P[0],P[1:,-1],P[-1,::-1][1:],P[::-1,0][1:-1]]);L.append(tube(e,rim if isinstance(rim,float) else .012,6,GOLD,closed=True,m=1.))
    return L,P
def star(c,r,n=5,col=GOLD,th=.3,**k):
    v=[];
    for i in range(2*n): a=i*np.pi/n+np.pi/2;q=r if i%2==0 else r*.42;v.append((np.cos(a)*q,np.sin(a)*q,0))
    A=[];F=[]
    for s in(1,-1): o=len(A);A+=v+[(0,0,r*th*s)];F+=[[o+i,o+(i+1)%(2*n),o+2*n][::s] for i in range(2*n)]
    return Mesh(A,F,None,rgb(col),**k).tf(c)
def jewel(c,r,col=ICE,sq=(1,1.25,.7),e=.7): return [Mesh(*(lambda b:(b.v,b.f))(blob((0,0,0),r,col)),None,rgb(col),e=e).tf(c,None,sq)]
R={}
def put(name,joint,L,P): R[f'{name}@{joint}']=join(L).tf(-P[joint])
def hero():
    P,T=load('hero','hero');print({k:v.round(3).tolist() for k,v in P.items() if k in('head','chest','handR','clavL','uarmL','spine','hips')})
    H=P['head'];top=T.vertices[:,1].max();ax=V(0,0,0);q=T.vertices[T.vertices[:,1]>top-.10];ax[[0,2]]=q[:,[0,2]].mean(0)
    def ring(y,off,n=48,a0=0,a1=2*np.pi):
        A=np.linspace(a0,a1,n,endpoint=a1-a0<6.2);D=np.stack([np.sin(A),A*0,np.cos(A)],1);r=hits(T,V(ax[0],y,ax[2]),D,True);r=np.where(r>.24,np.nan,r);r=np.where(np.isnan(r),np.nanmedian(r),r);r=gaussian_filter(r,1.5,mode='wrap' if a1-a0>6.2 else 'nearest')+off;return V(ax[0],y,ax[2])+D*r[:,None]
    by=top-.135;print('hat top',top,'axis',ax)
    # plume: quill with split vanes, swept back
    a=2.0;p0=ring(by,.01,1,a,a+.01)[0];K=curve([p0,p0+V(.06,.16,-.06),p0+V(.09,.30,-.22),p0+V(.06,.33,-.42),p0+V(.02,.24,-.58)],26);q_=tube(K,np.linspace(.007,.002,26),6,'#f4ead2');sway=lambda m:setattr(m,'w',.34*np.clip(np.argmin(np.linalg.norm(m.v[:,None]-K[None],axis=2),1)/25,0,1)**1.5) or m;L=[sway(q_)]
    T_=norm(np.gradient(K,axis=0));S_=norm(np.cross(T_,V(1,.2,0)))
    for s in(1,-1):
        for i in range(1,26):
            for h in(0,.5):
                u=min(i+h,25);k0=int(u);b=K[k0];w=.085*np.sin(np.pi*min(1,u/25*.92+.06))**.7;t=b+S_[k0]*s*w+T_[k0]*.055+V(.012*s,-.02,0);c=rgb('#e8503a')*(1-u/25)+rgb('#ffb347')*(u/25);L.append(sway(tube([b,(b+t)/2+T_[k0]*.004,t],[.0115,.0105,.002],4,c)))
    L+=jewel(p0,.022,'#ffcf6a')+[tube(ring(by,.006),.007,6,GOLD,closed=True,m=1.)];put('head_plume','head',L,P)
    L=[tube(ring(by+y,.008),.007,6,GOLD,closed=True,m=1.) for y in(-.012,.018)]
    for i,p in enumerate(ring(by,.012,11)): d=norm((p-V(ax[0],by,ax[2]))[None])[0];an=np.degrees(np.arctan2(d[0],d[2]));h=.115 if i==0 else (.07 if i%2 else .05);L+= [gem(h,h*.20,5,ICE,.45,e=.65).tf(p,rot('y',an)@rot('x',-8))]+[blob(p+V(0,.004,0),.012,GOLD,m=1.)]
    put('head_circlet','head',L,P)
    L=[tube(ring(by+.030,.006),.012,6,DARK,closed=True,d=LEATHER)]
    for s in(1,-1):
        p=ring(by+.034,.016,1,s*.40,s*.40+.01)[0];Q=rot('y',s*23)@rot('x',-14);L+= [q.tf(p,Q@rot('x',90)) for q in(lathe([(.050,-.02),(.054,-.005),(.054,.022),(.046,.030),(.041,.026)],20,GOLD,m=1.),lathe([(.044,.018),(.030,.027),(0,.031)],18,'#58c8f0',e=.35))]
    L.append(tube([ring(by+.034,.03,1,x,x+.01)[0] for x in(-.14,0,.14)],.008,6,GOLD,m=1.));put('head_goggles','head',L,P)
    # gifts of the wanted creatures: antlers of dawn silver and a moon crescent
    L=[tube(ring(by+y,.008),.008,6,'#dfe6f2',closed=True,m=1.) for y in(-.010,.016)]
    for s in(1,-1):
        p=ring(by+.004,.012)[int(round((s*.95%6.2832)/6.2832*48))%48];K=curve([p,p+V(s*.05,.09,0),p+V(s*.13,.17,-.02),p+V(s*.15,.29,.0),p+V(s*.10,.40,.03)],22);L.append(tube(K,np.linspace(.015,.004,22),7,'#e6ecf6',m=.8))
        for i,d,l in((6,V(s*.25,.7,.75),.10),(11,V(s*.9,.55,-.1),.11),(16,V(s*-.35,.8,.3),.08)): e=K[i]+norm(d[None])[0]*l;L.append(tube(curve([K[i],(K[i]+e)/2+V(0,.012,0),e],8),np.linspace(.010,.003,8),6,'#e6ecf6',m=.8));L.append(blob(e,.009,ICE,e=.9))
    L+=jewel(ring(by+.004,.016,1,0,.01)[0],.022,ICE);put('head_antlers','head',L,P)
    L=[tube(ring(by,.007),.008,6,GOLD,closed=True,m=1.)];c=ring(by+.045,.022,1,0,.01)[0];A=np.linspace(-2.25,2.25,24);L.append(tube([c+V(np.sin(a+np.pi)*.055,np.cos(a+np.pi)*.055+.02,0) for a in A],.0135*(np.cos(A/2.25*1.45)+.10),7,'#fff2c4',e=.85))
    for i,p in enumerate(ring(by,.012,13)[1:]): L.append(blob(p,.009,'#cfe0ff',e=.7))
    put('head_moon','head',L,P)
    # shoulders: three overlapping plates that follow the mantle
    for name,cols,leaf in(('sh_leaf',('#5d8f3c','#79ad4c','#a5cf6a'),True),('sh_drake',('#3a3f72','#54589a','#7f86cf'),False),('sh_frost',('#4f86c8','#8fc4f0','#dff2ff'),False)):
        for s,j in((1,'uarmL'),(-1,'uarmR')):
            o=P[j]+V(-s*.055,-.045,0);L=[]
            for k in range(3):
                e0,e1=.30+k*.36,.80+k*.36;E=np.linspace(e0,e1,9);A=np.linspace(-1.05,1.05,17);D=[]
                for x in A:
                    for e in E: t=1.42-e*(1-.28*(x/1.05)**2) if True else 0;D.append((s*np.cos(t)*np.cos(x)+0,np.sin(t),np.cos(t)*np.sin(x)+.62*np.sin(x)*.4))
                D=norm(np.array(D));l,G_=shell(T,o,D,(17,9),.040-.010*k,cols[k],True,1.2,.006,.24,d=LEATHER if leaf else fam(6));L+=l
                if not leaf:
                    for i in(4,8,12): p=G_[i,-2];d=norm((p-o)[None])[0];L.append(gem(.05,.012,5,'#c9b8ff',.7,e=.3).tf(p-d*.004,np.stack([np.cross(d,V(0,0,1)),d,np.cross(np.cross(d,V(0,0,1)),d)],1)))
            L+=jewel(o+norm(V(s*.8,.75,.25)[None])[0]*float(np.nanmedian(np.linalg.norm(G_-o,axis=2)))*1.02,.022,'#8dffb0' if leaf else '#b79bff');jt='chest';R.setdefault(f'{name}@{jt}',[]).append(join(L).tf(-P[jt]))
    for k in list(R):
        if isinstance(R[k],list): R[k]=join(R[k])
def weapons():
    def twist(y0,y1,r,n=40,col=DARK,sw=.012,turns=3): t=np.linspace(0,1,n);return tube(np.stack([np.sin(t*turns*6.28)*sw,y0+(y1-y0)*t,np.cos(t*turns*6.28)*sw],1),r*(1-.25*t)*(1+.12*np.sin(t*37)),9,col,d=WOOD)
    grip=lambda c=DARK:[tube([(np.sin(a)*.021,-.09+a/50*.18,np.cos(a)*.021) for a in np.linspace(0,50,120)],.0045,4,c,d=LEATHER)]
    def staff(name,wood,col,top): R[name]=join([twist(-.62,.72,.021,col=wood)]+grip()+[lathe([(.0,-.67),(.018,-.65),(.024,-.60),(.020,-.57)],12,GOLD,m=1.),lathe([(.022,.66),(.031,.68),(.031,.71),(.020,.73)],14,GOLD,m=1.)]+top(col))
    def oak(c): return [tube(curve([(s*.004,.70,0),(s*.075,.79,.01*s),(s*.085,.90,0),(s*.02,.985,-.02*s)],14),np.linspace(.017,.005,14),7,'#7a5230',d=WOOD) for s in(1,-1)]+jewel((0,.86,0),.042,c,(1,1.3,1),.9)+[sheet(lambda u,v:[.06+.06*u,.80+.05*u+.02*np.sin(v*3.14),(v-.5)*.05*np.sin(u*3.14)],5,4,'#6fae45')]
    def ember(c): L=[];[L.append(tube(curve([(np.sin(a)*.012,.70,np.cos(a)*.012),(np.sin(a+.5)*.085,.80,np.cos(a+.5)*.085),(np.sin(a+1.1)*.075,.93,np.cos(a+1.1)*.075),(np.sin(a+1.7)*.02,1.05,np.cos(a+1.7)*.02)],14),np.linspace(.013,.002,14),6,GOLD,m=1.)) for a in np.linspace(0,6.283,5,endpoint=False)];return L+[gem(.20,.045,6,c,.55,e=.95).tf((0,.76,0))]
    def tide(c): return [tube(curve([(0,.70,0),(.10,.78,0),(.12,.90,0),(.04,1.0,0),(-.06,.97,0),(-.075,.88,0),(-.02,.84,0)],30),np.linspace(.018,.007,30),8,'#bfe9ee',m=.35)]+jewel((.018,.895,0),.040,c,(1,1,1),.9)+[blob((.12*np.cos(a),.88+.12*np.sin(a),.0),.009,'#f2fbff') for a in np.linspace(-.9,1.6,7)]
    def starry(c): return [tube([(np.cos(a)*.105,.88+np.sin(a)*.105,0) for a in np.linspace(0,6.283,30,endpoint=False)],.008,6,GOLD,closed=True,m=1.),tube([(np.cos(a)*.085,.88+np.sin(a)*.05,np.sin(a)*.07) for a in np.linspace(0,6.283,26,endpoint=False)],.005,5,STEEL,closed=True,m=1.),star((0,.88,0),.070,5,c,.35,e=.9),lathe([(.012,.70),(.010,.775)],8,GOLD,m=1.)]
    staff('staff_oak@hand','#6d4b2d','#ffe08a',oak);staff('staff_ember@hand','#3a2320','#ff7a2e',ember);staff('staff_tide@hand','#41717c','#4fd8ec',tide);staff('staff_star@hand','#2f2f57','#cfe2ff',starry)
    def bloom(c): return [tube(curve([(0,.70,0),(s*.07,.80,.02*s),(s*.095,.92,0),(s*.05,1.04,-.02*s)],14),np.linspace(.015,.004,14),7,'#dfe6ee',m=.5) for s in(1,-1)]+[gem(.17,.036,6,c,.55,e=.95).tf((0,.80,0))]+[gem(.075,.016,5,c,.6,e=.8).tf((s*.095,.90,0),rot('z',-s*35)) for s in(1,-1)]+[sheet(lambda u,v,a=a:[np.cos(a)*(.03+.07*u),.75+.05*np.sin(u*2.6),np.sin(a)*(.03+.07*u)+(v-.5)*.045*np.sin(u*3.14)],6,4,'#8fd06a') for a in(.4,2.0,3.6,5.2)]
    staff('staff_bloom@hand','#cfd8e0','#7fffc0',bloom)
    def blade(L_,w,col,e,wavy=0.):
        n=26;t=np.linspace(0,1,n);W=w*(1-.25*t)*np.where(t>.86,np.sqrt(np.clip((1-t)/.14,0,1)),1);X=wavy*np.sin(t*12);v=[];f=[]
        for i in range(n): y=.13+L_*t[i];v+=[(X[i]-W[i],y,0),(X[i],y,.008*(1-t[i]*.6)),(X[i]+W[i],y,0),(X[i],y,-.008*(1-t[i]*.6))]
        for i in range(n-1):
            for k in range(4): a,b=i*4+k,i*4+(k+1)%4;f+=[[a,b,b+4],[a,b+4,a+4]]
        v=np.array(v);f=np.array(f);q=v[f].reshape(-1,3);m=Mesh(q,np.arange(len(q)).reshape(-1,3),None,rgb(col),m=1.);m.e=np.full(len(q),.05);r=Mesh(*(lambda z:(z.v,z.f))(tube([(wavy*np.sin(u*12),.15+(L_-.18)*u,0) for u in np.linspace(0,1,24)],.0095,4)),None,rgb(e),e=.95);r.v[:,0]=r.v[:,0];r.v[:,2]*=1.05;return [m,r]
    def sword(name,L_,w,col,e,guard,wavy=0.): R[name+'@hand']=join(blade(L_,w,col,e,wavy)+[lathe([(.014,-.10),(.017,0),(.014,.10)],10,DARK,d=LEATHER)]+grip('#2a1812')+[lathe([(0,-.145),(.022,-.13),(.026,-.115),(.018,-.10)],12,GOLD,m=1.)]+jewel((0,-.128,.0),.018,e,(1,1,1.5))+guard)
    wing=lambda c:[tube(curve([(0,.115,0),(s*.06,.12,0),(s*.115,.155,0),(s*.13,.20,0)],12),np.linspace(.015,.004,12),7,c,m=1.) for s in(1,-1)]
    sword('sword_dawn',.72,.030,'#eee6d2','#ffd46a',wing(GOLD)+[star((0,.125,0),.045,8,GOLD,.5,m=1.)]);sword('sword_tide',.70,.032,'#cfeef2','#4fdcef',[tube(curve([(0,.115,0),(s*.07,.10,0),(s*.12,.13,0),(s*.09,.17,0),(s*.06,.145,0)],16),np.linspace(.015,.005,16),7,'#e9c26a',m=1.) for s in(1,-1)]+jewel((0,.12,.012),.026,'#58e0e6'),.010)
    sword('sword_ember',.76,.036,'#ffcfa0','#ff6a24',[tube(curve([(0,.115,0),(s*.06,.13,0),(s*.12,.12,0),(s*.17,.19,0)],14),np.linspace(.017,.003,14),7,'#c9542a',m=1.) for s in(1,-1)]+jewel((0,.12,.014),.024,'#ff8a3a'),.013)
    sword('sword_storm',.80,.034,'#aab6d8','#7fb4ff',[gem(.13,.020,4,'#7f8fd0',.6,m=.8).tf((s*.012,.115,0),rot('z',-s*72)) for s in(1,-1)]+[gem(.07,.014,4,'#a9c4ff',.6,e=.6).tf((s*.012,.11,0),rot('z',-s*118)) for s in(1,-1)]+jewel((0,.12,.014),.022,'#bfe0ff'))
def dragon():
    P,T=load('aetherion','aetherion');nk=[f'neck{i}' for i in range(5)];tl=[f'tail{i}' for i in range(8)]
    def ringat(c,ax,off,n=36,cap=9.,last=False):
        ax=norm(ax[None])[0];u=norm(np.cross(ax,V(1,0,0))[None])[0];w=np.cross(ax,u);A=np.linspace(0,2*np.pi,n,endpoint=False);D=np.outer(np.cos(A),u)+np.outer(np.sin(A),w);r=hits(T,c,D,last);r=np.where(np.isnan(r),np.nanmedian(r),r);r=np.minimum(r,cap);r=gaussian_filter(median_filter(r,7,mode='wrap'),1.6,mode='wrap')+off;return c+D*r[:,None],D
    for name,plate,edge,jw,m_ in(('armor_gold','#e2b04a',GOLD,'#ff6f61',1.),('armor_crystal','#7fc4f2','#dfe9ff','#b8f2ff',.25)):
        # collars down the neck
        for i,k in enumerate(nk[:4]):
            nx=P[nk[i+1]] if i+1<len(nk) else P['head'];ax=nx-P[k];c=P[k]+ax*.45;L=[]
            for o,rr in((-.05,.020),(.05,.020)): L.append(tube(ringat(c+ax*o*1.4,ax,.018)[0],rr,6,edge,closed=True,m=1.))
            a,D=ringat(c-ax*.05*1.4,ax,.022);b,_=ringat(c+ax*.05*1.4,ax,.022);n=len(a);Q=np.stack([a,b],1);fn=lambda u,v:Q[int(round(u*n))%n,int(round(v))];L.append(sheet(fn,n+1,2,plate,True,m=m_,e=.15 if m_<.5 else 0))
            f=int(np.argmin((a@V(0,1,0))-(a@V(0,0,1))*.6));L+=jewel((a[f]+b[f])/2+D[f]*.03,.055,jw,(1,1.3,.8));put(name,k,L,P)
        # flank plates and breast strap
        L=[]
        for s in(1,-1):
            z=np.linspace(-.30,.78,18);A=np.linspace(-.62,.42,12);O=[];D=[]
            for zz in z:
                for a in A*(1-.35*((zz-.25)/.55)**2): O.append((0,1.72,zz));D.append((s*np.cos(a),np.sin(a),0))
            l,G_=shell(T,np.array(O),np.array(D),(18,12),.035,plate,False,1.6,.020,.72,m=m_,e=.12 if m_<.5 else 0,d=0);L+=l
            for i,sz in((5,.05),(9,.075),(13,.05)): p=G_[i,6];L+=jewel(p+V(s*.02,0,0),sz,jw,(.7,1.2,1))
            for i in range(2,17,2): L.append(blob(G_[i,1]+V(s*.012,0,0),.018,edge,m=1.))
        put(name,'chest',L,P)
    # crown between the horns
    H=P['head'];S=1.36
    for name,c1,c2,n in(('crown_gold',GOLD,'#ff6f61',7),('crown_star','#dfe9ff','#9fd8ff',9),('crown_storm','#5b6aa8','#d9c8ff',11)):
        A=np.linspace(-.95,.95,25);o=H+V(0,.02,.16)*S;D=np.stack([np.sin(A),np.cos(A),A*0+.30],1);D=norm(D);r=hits(T,o,D);r=np.where(np.isnan(r),np.nanmedian(r),r);r=gaussian_filter(median_filter(r,9,mode='nearest'),2,mode='nearest')+.02;B=o+D*r[:,None];L=[tube(B+V(0,0,d),.018,6,c1,m=1.) for d in(-.03,.03)]
        for i,k in enumerate(np.linspace(2,22,n)): k=int(round(k));h=(.34-.045*abs(i-n//2)*(7/n))*1.05;d=norm((D[k]*.6+V(0,.55,.12))[None])[0];x=norm(np.cross(d,V(0,0,1))[None])[0];Q=np.stack([x,d,np.cross(x,d)],1);L+= [gem(h,h*.15,5,c1 if name=='crown_gold' else c2,.6,m=1. if name=='crown_gold' else .2,e=0. if name=='crown_gold' else .5).tf(B[k]-d*.02,Q)]+jewel(B[k]+D[k]*.02+V(0,0,.03),.034,c2)
        if name=='crown_star': k=12;L.append(star(B[k]+V(0,.44,.03),.13,5,'#fff2c4',.35,e=.8))
        put(name,'head',L,P)
    k=tl[-3];nx=P[tl[-2]];ax=nx-P[k];r,D=ringat(P[k],ax,.02);T_=int(np.argmax(r[:,1]))
    L=[tube(r,.030,7,'#c0395a',closed=True,d=CLOTH),*jewel(r[T_]+V(0,.02,0),.055,'#ffd46a')]
    for s in(1,-1): L+= [sheet(lambda u,v:r[T_]+V(s*(.02+.26*np.sin(u*np.pi)),.05+.12*np.sin(u*2*np.pi)*.8+.03,(v-.5)*.16*(.4+np.sin(u*np.pi))),14,5,'#d84a6b',True,d=CLOTH),sheet(lambda u,v:r[T_]+V(s*(.03+.16*u+.02*np.sin(u*7)),.02-.10*u,-.05-.55*u+(v-.5)*.05)+V((v-.5)*.13,0,0),12,4,'#c0395a',True,d=CLOTH)]
    put('charm_ribbon',k,L,P);L=[tube(r,.022,7,GOLD,closed=True,m=1.)]
    for i in range(0,36,6): p=r[i];d=D[i];L+= [tube([p,p+d*.05+V(0,-.05,0)],.006,4,GOLD,m=1.),star(p+d*.06+V(0,-.13,0),.075,5,'#ffe9a8',.35,e=.75)]
    put('charm_star',k,L,P)
def suits():
    """four full suits: breastplate, back piece, belt with tassets, bracers and greaves. Each carries the sign of what it can do"""
    P,T=load('hero','hero')
    def band(j,y0,y1,x,z,off,col,n=30,m=6,cap=.30,**k):
        A=np.linspace(0,2*np.pi,n);Y=np.linspace(y0,y1,m);O=[];D=[]
        for a in A:
            for y in Y: O.append((x,y,z));D.append((np.sin(a),0,np.cos(a)))
        return shell(T,np.array(O),np.array(D),(n,m),off,col,True,1.1,False,cap,**k)
    def limb(j,k,t0,t1,off,col,n=22,m=5,cap=.16,**kw):
        a,b=P[j],P[k];ax=norm((b-a)[None])[0];u=norm(np.cross(ax,V(0,0,1))[None])[0];w=np.cross(ax,u);O=[];D=[]
        for q in np.linspace(0,2*np.pi,n):
            for t in np.linspace(t0,t1,m): O.append(a+(b-a)*t);D.append(u*np.cos(q)+w*np.sin(q))
        L,G_=shell(T,np.array(O),np.array(D),(n,m),off,col,False,1.,False,cap,**kw);return L+[tube(G_[:-1,i],.008,6,GOLD,closed=True,m=1.) for i in(0,-1)],G_
    def plate(a0,a1,y0,y1,off,col,rimw=.009,**k):
        A=np.linspace(a0,a1,21);Y=np.linspace(y0,y1,11);O=[];D=[]
        for a in A:
            for y in Y: h=(y-y0)/(y1-y0);m_=(a0+a1)/2;b=m_+(a-m_)*(.55+.45*np.sin(min(1,h*1.25)*1.571));O.append((0,y-.035*(1-h)*np.cos((a-m_)/(a1-a0)*3.14)*0,0));D.append((np.sin(b),.0,np.cos(b)))
        return shell(T,np.array(O),np.array(D),(21,11),off,col,True,1.5,rimw,.24,**k)
    for name,c0,c1,jw,kind in(('suit_wind','#e6edf7','#8fb8e6','#bfe8ff','wind'),('suit_tide','#1f6f8c','#4fd0d8','#7ff0ff','tide'),('suit_leaf','#4f7a34','#9cc85a','#b8ff8a','leaf'),('suit_ember','#5a2a26','#d8622a','#ffb04a','ember')):
        met=.45 if kind in('wind','ember') else .15;L,G_=plate(-1.0,1.0,1.20,1.43,.030,c0,m=met);c=G_[10,6]
        L+=[gem(.075,.030,6,jw,.5,e=.95).tf(c+V(0,-.035,.012),rot('x',0)),tube([c+V(np.sin(a)*.052,np.cos(a)*.052,.012) for a in np.linspace(0,6.283,20,endpoint=False)],.007,6,GOLD,closed=True,m=1.)]
        for s_ in(1,-1):
            for i in range(3): p=[G_[10+s_*k,8-i*2-abs(k-5)//2] for k in(3,5,7,9)];L.append(tube([q+V(0,0,.006) for q in p],[.010,.009,.007,.003],6,c1,m=met,e=.25 if kind=='ember' else 0))
        B,Q=plate(np.pi-.85,np.pi+.85,1.20,1.43,.030,c0,m=met);L+=B;b=Q[10,7]
        if kind=='wind': # four folded vanes, a glider at rest
            for s_ in(1,-1):
                for k in range(3): r_=V(s_*(.05+.02*k),.03-.05*k,-.03);L+=[sheet(lambda u,v:b+r_+V(s_*(.34-.05*k)*u,.16*u*(1-u)*2+.05*u-.12*k*u,-.05-.12*u)+V(0,-(.13-.02*k)*v*np.sin(np.pi*min(1,.25+u*.72)),-.02*v),10,4,[c0,'#cfe0f6',c1][k],True,m=.2),tube([b+r_+V(s_*(.34-.05*k)*u,.16*u*(1-u)*2+.05*u-.12*k*u,-.05-.12*u) for u in np.linspace(0,1,9)],np.linspace(.010,.003,9),5,GOLD,m=1.)]
        if kind=='tide': # a sail fin on the back
            L+=[sheet(lambda u,v:b+V(.012*np.sin(v*9),-.20+.34*u,-.02-(.20*np.sin(np.pi*min(1,u*.9+.12)))*v),12,6,c1,True,e=.12)]+[tube([b+V(0,-.20+.34*u,-.02),b+V(0,-.17+.34*u,-.02-.20*np.sin(np.pi*min(1,u*.9+.12)))],[.007,.002],5,GOLD,m=1.) for u in np.linspace(.05,.95,7)]
        if kind=='leaf': # a mantle of leaves
            for k,a in enumerate(np.linspace(1.9,4.38,9)): o=V(np.sin(a)*.15,1.44,np.cos(a)*.15);L.append(sheet(lambda u,v:o+V(np.sin(a),0,np.cos(a))*(.05+.12*u*(1-.3*u))+V(0,.03-.24*u,0)+V(np.cos(a),0,-np.sin(a))*(v-.5)*.13*np.sin(np.pi*min(1,.12+u*.88)),9,5,[c1,'#6fa844','#c8dc6a'][k%3],True,w=.1))
        if kind=='ember': # coals along the spine
            L+=[gem(.13-.015*k,.030,5,c1,.45,e=.55,m=.2).tf(b+V(0,.03-.065*k,-.03),rot('x',-125)) for k in range(4)]+[gem(.09,.022,5,jw,.45,e=.8).tf(b+V(s_*.07,.02-.07*k,-.02),rot('x',-120)@rot('z',s_*20)) for s_ in(1,-1) for k in range(2)]
        put(name,'chest',L,P)
        L,G_=band('hips',.985,1.06,0,0,.022,c0,m=6,cap=.25);L+=[tube(G_[:-1,i],.008,6,GOLD,closed=True,m=1.) for i in(0,-1)]+jewel(G_[0,3]+V(0,0,.012),.028,jw);n=len(G_)
        for i in range(3,n-3,3): p=G_[i,1];d=norm((p-V(0,p[1],0))[None])[0];t_=V(d[2],0,-d[0]);h=.17 if kind!='leaf' else .20;L.append(sheet(lambda u,v:p+d*(.012+.045*u)+V(0,-h*u,0)+t_*(v-.5)*.085*(1 if kind in('wind','ember') else np.sin(np.pi*min(1,.3+u*.68)))*(1-.35*u),6,4,[c0,c1][(i//3)%2],True,m=met*.6,w=.04))
        put(name,'hips',L,P)
        for sd in('L','R'):
            l,G_=limb('farm'+sd,'hand'+sd,.18,.80,.016,c0,m=5,cap=.12);l[0].m[:]=met;q=G_[5,2];put(name,'farm'+sd,l+jewel(q,.018,jw),P)
            l,G_=limb('shin'+sd,'foot'+sd,.30,.72,.014,c0,cap=.13);l[0].m[:]=met;put(name,'shin'+sd,l,P)
hero();weapons();suits();dragon()
for k,m in R.items():
    if m.j is not None: m.j=m.wt=None
    print(k,len(m.f),m.v.min(0).round(2),m.v.max(0).round(2))
write_glb(OUT+'gear.glb',R)
