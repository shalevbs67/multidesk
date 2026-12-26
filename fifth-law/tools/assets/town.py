"""Elyndor town, second art pass: warm ashlar, elegant timber, bell-cast blue and terracotta roofs, domes and arcades.
Every archetype has its own silhouette. usage: town.py"""
import sys,os; sys.path.insert(0,os.path.dirname(__file__))
import props as K
from props import *
OUT=os.path.join(os.path.dirname(__file__),'../../public/assets/')
WARM=['#d9cbb2','#cbbca2','#e2d7c0'];CREAM='#fbeed4';ROSE='#ecd2b4';SAGE='#dfe0c2';OAK=['#6d452a','#5d3a24','#7c5132'];BLUE='#2f63b4';TEAL='#2c7f94';TERRA='#c5603a';PLUM='#6a4aa8';GLOW='#ffbf5c';AZURE='#69cfff'
R=np.random.default_rng(5);g=R;U=lambda *a:g.uniform(*a) if a else g.uniform()
def seed(n):
    global g; g=np.random.default_rng(n);K.g=g;K.U=g.uniform
def tn(c,a=.05): return np.clip(rgb(c)*(1+g.normal()*a),0,1)
def wall(c,h,col=WARM[0],f=MASON,b=.04,R=None,cell=1.0):
    """block with a vertex grid on its large faces, so baked shade falls off naturally"""
    h=np.asarray(h,float);k=tn(col,.03)
    if h.max()<.8: return box(c,h,b,R,k,d=f)
    o=[];x=facemap(np.zeros((1,3)),np.array([[0,0,1.]]),1)[0]
    for a in range(3):
        r=[i for i in range(3) if i!=a];n=[max(2,int(np.ceil(2*h[i]/cell))+1) for i in r]
        for s in(1,-1):
            A,B_=np.meshgrid(np.linspace(-h[r[0]],h[r[0]],n[0]),np.linspace(-h[r[1]],h[r[1]],n[1]),indexing='ij');v=np.zeros((A.size,3));v[:,r[0]]=A.ravel();v[:,r[1]]=B_.ravel();v[:,a]=s*h[a];f_=[]
            for i in range(n[0]-1):
                for j in range(n[1]-1): q=i*n[1]+j;f_+=[[q,q+n[1],q+n[1]+1],[q,q+n[1]+1,q+1]]
            f_=np.array(f_);N=np.zeros(3);N[a]=s
            if np.cross(v[f_[0,1]]-v[f_[0,0]],v[f_[0,2]]-v[f_[0,0]])@N<0: f_=f_[:,::-1]
            m=Mesh(v,f_,np.tile(N,(len(v),1)),k,d=f);m.t=facemap(m.v+np.asarray(c,float),m.n,1)*0+np.stack([(v[:,0]+c[0]) if a!=0 else (v[:,2]+c[2]),(v[:,1]+c[1]) if a!=1 else (v[:,2]+c[2])],1)+x;o.append(m)
    return join(o).tf(c,R)
def disc(r,c,col,e): 
    a=np.linspace(0,2*np.pi,25);return Mesh([(0,0,0)]+[(np.cos(t)*r,np.sin(t)*r,0) for t in a],[[0,i+1,i+2] for i in range(24)],np.tile([0,0,1.],(26,1)),rgb(col),e=e).tf(c)
def up(m,ref=(0,1,0)):
    """make a one-sided sheet face `ref`"""
    if (m.n@np.asarray(ref,float)).mean()<0: m.f=m.f[:,::-1];m.n=-m.n
    return m
def vary(m,amt=.10,s=.6):
    m.c=np.clip(m.c*(1+amt*fbm(m.v,s,3,4)[:,None]*2),0,1);return m
def groof(w,l,h,y,col=BLUE,ov=.55,sag=.22,crest=True,z0=0,fin=True):
    """bell-cast gable roof along z"""
    o=[];hw=w/2+ov;hl=l/2+ov;f=lambda t:.42*t+.58*t**1.9;drop=ov*h/hw*.42
    def P(s,t,u,k=0.): q=2*u-1;return [s*(hw*(1-t)+k*.35),y-drop+(h+drop)*f(t)+sag*q*q*(.35+.65*t)-k,z0+q*hl]
    for s in(1,-1):
        o.append(vary(up(sheet(lambda u,v:P(s,v,u),15 if l>2 else 5,11 if l>2 else 6,col,False,d=TILE)),.09));o.append(up(sheet(lambda u,v:P(s,v,u,.15),3,7,'#5a3d28',False,d=PLANK),(0,-1,0)))
        n=int(2*hl/.31) if l>2 else 0
        for i in range(n): # modelled eave course keeps the silhouette lively
            u=(i+.5)/n;p=V(*P(s,.012,u));o.append(lbox(p+V(s*.05,-.055+U(-.012,.012),0),(.13,.05,.148),rot('z',-s*20),tn(col,.09),d=STONE))
        for i in range(int(2*hl/.8)+1): p=V(*P(s,.03,min(i*.8/(2*hl)+.02,.98)));o.append(box(p+V(-s*.22,-.24,0),(.24,.06,.05),.015,rot('z',-s*18),pick(OAK),d=WOOD))
    for e in(0,1):
        q=(1 if e else -1);Z=z0+q*(hl+.03)
        for s in(1,-1):
            pt=[V(*P(s,t,e))+V(0,-.05,q*.03) for t in np.linspace(0,1,8 if l>2 else 4)]
            for a,b in zip(pt,pt[1:]): o.append(beam(a,b,.085,OAK));o.append(beam(a+V(0,.10,q*.02),b+V(0,.10,q*.02),.03,[GOLD]))
            c=pt[0];o.append(tube([c+V(-s*.02,0,0),c+V(s*.16,-.03,0),c+V(s*.26,.10,0),c+V(s*.20,.22,0)],[.06,.055,.045,.02],6,GOLD,m=.85))
        if fin: top=V(0,y+h+sag,Z-q*.08);o+= [ball_(top+V(0,.16,0),.12,GOLD,12,m=.9),lathe([(.05,0),(.09,.10),(.03,.22),(.0,.62)],8,GOLD,top+V(0,.2,0),m=.9)]
    rg=[V(0,y+h+sag*(2*u-1)**2+.03,z0+(2*u-1)*hl) for u in np.linspace(0,1,9)];o.append(tube(rg,.10,8,tn(col,.05),d=STONE))
    if crest: o+= [ball_(a*.5+b*.5+V(0,.13,0),.055,GOLD,8,m=.9) for a,b in zip(rg,rg[1:])]
    return o
def cone(r,h,y,col=BLUE,c=(0,0),ov=.35,n=22,dome=False,rib=True):
    """tiled turret cap or dome with gold ribs"""
    x,z=c;R0=r+ov;T=np.linspace(0,1,13)
    pr=[(R0*max(np.cos(t*1.5708),0)**.75+.02,y+h*np.sin(t*1.5708)**.92) for t in T] if dome else [(R0*(1-t)**1.0*(1-.30*max(np.sin(t*3.1416),0)**1.2)+.03,y-.12+h*t**.92) for t in T]
    m=vary(lathe(pr,n,col,(x,0,z),d=TILE),.08);o=[m,lathe([(0,y-.14),(R0-.02,y-.14),(R0+.04,y-.06),(R0,y+.03)],n,GOLD,(x,0,z),m=.85)]
    if rib: o+= [tube([(x+np.sin(a)*(q+.02),yy+.01,z+np.cos(a)*(q+.02)) for q,yy in pr[::2]],.045 if r<3 else .10,5,GOLD,m=.9) for a in np.linspace(0,6.283,8 if r<3 else 12,endpoint=False)]
    k=max(.8,r*.32);o+= [ball_((x,y+h+.05*k,z),.16*k,GOLD,12,m=.9),lathe([(.07*k,0),(.13*k,.15*k),(.04*k,.35*k),(0,1.1*k)],8,GOLD,(x,y+h+.12*k,z),m=.9)];return o
def awin(w,h,glow=GLOW,e=.62,box_=False,stone_=True,shut=None):
    """arched window on +z with voussoirs, mullions and deep reveal"""
    o=[panel(w,h,glow,True,e=e).tf((0,0,-.02))];r=w/2
    m=o[0];m.c=np.clip(m.c*(1.15-.45*np.clip(m.v[:,1:2]/(h+r),0,1)),0,1)
    if stone_:
        n=max(7,int(r*11))
        for i in range(n): a=np.pi*(i+.5)/n;o.append(lbox((np.cos(a)*(r+.09),h+np.sin(a)*(r+.09),.05),(.095,np.pi*(r+.1)/n/2*.96,.12 if i!=n//2 else .17),rot('z',np.degrees(a)),pick(WARM),d=STONE))
        for s in(1,-1):
            for j in range(max(2,int(h/.34))): q=h/max(2,int(h/.34));o.append(lbox((s*(r+.09),q*(j+.5),.05),(.10+.03*(j%2),q/2*.95,.12),None,pick(WARM),d=STONE))
        o.append(box((0,-.07,.10),(r+.24,.07,.17),.02,col=pick(WARM),d=STONE))
    else: o.append(tube([(x,y,.03) for x,y in arch_pts(w+.06,h,10)],.055,6,OAK[0],d=WOOD));o.append(box((0,-.05,.08),(r+.16,.05,.14),.02,col=pick(OAK),d=WOOD))
    o+= [box((0,(h+r)/2,.02),(.022,(h+r)/2,.03),.008,col=GOLD,m=.7),box((0,h*.5,.02),(r,.02,.03),.008,col=GOLD,m=.7),box((0,h,.02),(r,.02,.03),.008,col=GOLD,m=.7)]
    if shut: o+= [box((s*(r+.36),h*.52,.07),(.20,h*.52,.03),.015,rot('y',-s*16),tn(shut),d=PLANK) for s in(1,-1)]
    if box_: o+=[q.tf((0,-.24,.22)) for q in fbox(w+.25)]
    return o
BLOOMS=['#ff7fbd','#ffc2e2','#b184ff','#ffffff','#ffd45e','#ff8f6b']
def fbox(w):
    o=[box((0,0,0),(w/2,.11,.12),.02,col=pick(OAK),d=WOOD)]
    for i in range(int(w*16)):
        c=(U(-w/2,w/2),.08+U(0,.14),U(-.10,.15));gr=U()<.45;o.append(ball_(c,U(.05,.085),['#4f9a3a','#5fae45','#3f8433'][g.integers(3)] if gr else BLOOMS[g.integers(6)],6,w=.1))
    return o
def drift(x0,x1,y,z,n,sp=.12,down=.9):
    """trailing flowers over an edge"""
    o=[];x0,x1=min(x0,x1),max(x0,x1)
    for i in range(n): t=U()**1.7;o.append(ball_((U(x0,x1),y-down*t+U(-.05,.06),z+U(-sp,sp)),U(.055,.11)*(1-.4*t),['#4f9a3a','#5fae45','#6fbd4e'][g.integers(3)] if U()<.62 else BLOOMS[g.integers(4)],6,(1,1,.8),w=.12))
    return o
def quoins(hw,hl,y0,y1,dep=.17):
    o=[];n=int((y1-y0)/.36);q=(y1-y0)/n
    for sx in(1,-1):
        for sz in(1,-1):
            for j in range(n): a,b=(.30,.19) if j%2 else (.19,.30);o.append(box((sx*(hw+.03-a+.0),y0+q*(j+.5),sz*(hl+.03-b)),(a+.02,q/2*.95,b+.02),.03,col=pick(WARM),d=STONE))
    return o
def cornice(hw,hl,y,col=WARM[2],s=1.): return [box((0,y,0),(hw+.10*s,.09*s,hl+.10*s),.03,col=tn(col),d=STONE),box((0,y+.15*s,0),(hw+.19*s,.07*s,hl+.19*s),.03,col=tn(col),d=STONE)]
def frame(hw,hl,y0,y1,nx=3,nz=4,f=(1,-1),brace=True):
    """timber frame around a plaster storey"""
    o=[]
    for s in f:
        for y in(y0,y1): o.append(box((0,y,s*(hl+.03)),(hw+.09,.10,.09),.02,col=pick(OAK),d=WOOD))
        X=np.linspace(-hw,hw,nx+1)
        for x in X: o.append(box((x,(y0+y1)/2,s*(hl+.03)),(.085,(y1-y0)/2,.075),.02,col=pick(OAK),d=WOOD))
        if brace:
            for x,q in((X[0],1),(X[-1],-1)):
                w=(X[1]-X[0]);pts=[(x+q*w*t,y0+(y1-y0)*(1-np.cos(t*1.4))/1.0*.62,s*(hl+.04)) for t in np.linspace(0,1,5)]
                for a,b in zip(pts,pts[1:]): o.append(beam(a,b,.055,OAK))
    for s in(1,-1):
        for y in(y0,y1): o.append(box((s*(hw+.03),y,0),(.09,.10,hl+.09),.02,col=pick(OAK),d=WOOD))
        for z in np.linspace(-hl,hl,nz+1): o.append(box((s*(hw+.03),(y0+y1)/2,z),(.075,(y1-y0)/2,.085),.02,col=pick(OAK),d=WOOD))
        for q in(1,-1): o.append(beam((s*(hw+.04),y0+.1,q*hl),(s*(hw+.04),y1-.1,q*(hl-2*hl/nz)),.055,OAK))
    return o
def corbels(hw,hl,y,n,s=1,out=.32):
    o=[]
    for x in np.linspace(-hw+.15,hw-.15,n):
        pts=[(x,y-.52,s*hl),(x,y-.22,s*(hl+out*.45)),(x,y-.04,s*(hl+out))]
        for a,b in zip(pts,pts[1:]): o.append(beam(a,b,.075,OAK))
    return o
def balcony(w,dep,col=OAK,fl=True):
    """projects along +z from the wall at y=0"""
    o=[box((0,-.06,dep/2),(w/2,.06,dep/2),.02,col=pick(col),d=PLANK)];y=.92
    P=[(-w/2+.06,.04),(-w/2+.06,dep-.07),(w/2-.06,dep-.07),(w/2-.06,.04)]
    for (a,b),(c,d_) in zip(P,P[1:]):
        o.append(beam((a,y,b),(c,y,d_),.055,OAK));o.append(beam((a,.16,b),(c,.16,d_),.035,OAK));L_=np.hypot(c-a,d_-b);n=max(2,int(L_/.24))
        for i in range(n+1): t=i/n;x,z=a+(c-a)*t,b+(d_-b)*t;o.append(lathe([(.02,0),(.035,.08),(.05,.20),(.025,.36),(.022,.55),(.035,.70)],6,pick(OAK),(x,.18,z),d=WOOD))
    for x in(-w/2+.06,w/2-.06): o+= [box((x,.5,dep-.07),(.075,.56,.075),.02,col=pick(OAK),d=WOOD),ball_((x,1.14,dep-.07),.085,GOLD,8,m=.9)]
    for x in np.linspace(-w/2+.3,w/2-.3,3):
        pts=[(x,-.95,.02),(x,-.55,.25),(x,-.14,dep-.15)]
        for a,b in zip(pts,pts[1:]): o.append(beam(a,b,.07,OAK))
    if fl: o+=[q.tf((0,.62,dep+.08)) for q in fbox(w*.8)]+drift(-w*.4,w*.4,.6,dep+.12,int(w*20),.10,.75)
    return o
def adoor(w=1.15,h=1.7,col='#3a5fa0'):
    o=[panel(w,h,col,True,d=PLANK).tf((0,0,-.02))]+awin(w,h,GLOW,.6)[1:-3];o=[m for m in o if m.v[:,1].min()>-.02]
    o+= [box((0,y,.02),(w/2-.03,.035,.02),.008,col=GOLD,m=.85) for y in(.35,1.35)]+[ball_((w*.3,.9,.05),.05,GOLD,8,m=.9),panel(.42,.18,GLOW,True,e=.7).tf((0,h-.05,.0))]
    o+= [box((0,-.02-j*.15,.42+j*.26),(w/2+.42,.10,.34),.03,col=pick(WARM),d=STONE) for j in range(2)];return o
def dormer(w,h,y,x,z,ry,col,glow=GLOW):
    b=[wall((0,h/2-.2,-.5),(w/2,h/2+.2,.6),CREAM,PLASTR,.03)]+[q.tf((0,.12,.12)) for q in awin(w*.48,h*.42,glow,.65,stone_=False)]+frame(w/2,.1,0,h,1,1,(1,),False)[:4]+groof(w,1.1,w*.62,h,col,.24,.05,False,-.45,True);return [q.tf((x,y,z),rot('y',ry)) for q in b]
def turret(r,h,capH,col,c,y0=0,plaster=None,win=3,dome=False,glow=GLOW,arc=(0,360)):
    x,z=c;o=[lathe([(r*1.12,y0),(r*1.12,y0+.35),(r,y0+.55),(r,y0+h)],22,tn(WARM[0]),(x,0,z),d=MASON)]
    if plaster: o+= [lathe([(r+.02,y0+h*.42),(r+.16,y0+h*.46),(r+.16,y0+h)],22,plaster,(x,0,z),d=PLASTR)]+[lathe([(r+.05,y0+h*k-.1),(r+.24,y0+h*k-.07),(r+.24,y0+h*k+.07),(r+.05,y0+h*k+.1)],22,OAK[0],(x,0,z),d=WOOD) for k in(.46,)]+[box((x+np.sin(a)*(r+.17),y0+h*.73,z+np.cos(a)*(r+.17)),(.07,h*.27,.06),.02,rot('y',np.degrees(a)),pick(OAK),d=WOOD) for a in np.linspace(0,6.283,10,endpoint=False)]
    o.append(lathe([(r+.04,y0+h-.16),(r+.28,y0+h-.05),(r+.28,y0+h+.06),(r,y0+h+.08)],22,tn(WARM[2]),(x,0,z),d=STONE))
    for i in range(win):
        a=np.radians(arc[0]+(arc[1]-arc[0])*(i+.0)/max(win,1));q=rot('y',np.degrees(a));rr=r+(.17 if plaster else .0);w=min(.62,r*.42)
        for yy in((.60,) if h<5 else (.24,.62)): o+= [m.tf(V(x,y0+h*yy,z)+q@V(0,0,(rr if yy>.4 else r)+.015),q) for m in awin(w,h*.13,glow,.65)]
    return o+cone(r+(.16 if plaster else 0),capH,y0+h+.1,col,c,.32,dome=dome)
def chimney(x,z,y0,y1):
    o=[wall((x,(y0+y1)/2,z),(.36,(y1-y0)/2,.30),WARM[1],MASON)];o+= [box((x,y1+.05,z),(.47,.09,.41),.03,col=pick(WARM),d=STONE)]+[lathe([(.11,0),(.14,.05),(.10,.30),(.13,.34),(.0,.34)],10,'#b5603f',(x+s*.16,y1+.12,z),d=STONE) for s in(1,-1)];return o
def sign(kind,x,y,z,ry=0):
    o=[tube([(0,0,0),(0,.10,.5),(0,.02,.95)],.028,6,'#3a3038',m=.5),tube([(0,-.45,0),(0,-.25,.35),(0,.03,.7)],.022,6,'#3a3038',m=.5),lathe([(0,-.045),(.40,-.045),(.40,.045),(0,.045)],20,'#274a8c',d=WOOD).tf((0,-.52,.72),rot('z',90)),tube([(0,-.52+np.sin(a)*.41,.72+np.cos(a)*.41) for a in np.linspace(0,6.283,20,endpoint=False)],.035,6,GOLD,closed=True,m=.9)]
    for s in(1,-1):
        X=s*.06;L=lambda *p:o.append(tube([(X,-.52+b,.72+a) for a,b in p],.028,5,GOLD,m=.9))
        if kind=='tailor': L((-.2,-.22),(.18,.24));L((.2,-.22),(-.18,.24));o+= [tube([(X,-.52-.25+np.sin(a)*.07,.72+q*.2+np.cos(a)*.07) for a in np.linspace(0,6.283,10,endpoint=False)],.02,5,GOLD,closed=True,m=.9) for q in(1,-1)]
        elif kind=='gear': o+= [tube([(X,-.52+np.sin(a)*.18,.72+np.cos(a)*.18) for a in np.linspace(0,6.283,14,endpoint=False)],.045,5,GOLD,closed=True,m=.9)]+[box((X,-.52+np.sin(a)*.25,.72+np.cos(a)*.25),(.03,.05,.05),.01,rot('x',-np.degrees(a)),GOLD,m=.9) for a in np.linspace(0,6.283,8,endpoint=False)]
        elif kind=='book': L((-.24,.14),(-.22,-.14),(0,-.20),(.22,-.14),(.24,.14),(0,.08),(-.24,.14));L((0,.08),(0,-.2))
        else: L((-.15,.2),(-.15,-.18),(.15,-.18),(.15,.2),(-.15,.2));L((.15,.1),(.27,.05),(.15,-.1))
    return [q.tf((x,y,z),rot('y',ry)) for q in o]
def awn(w,dep,y,z,a,b):
    o=[];n=max(4,int(w/.42))
    for i in range(n):
        x0,x1=-w/2+w*i/n,-w/2+w*(i+1)/n;c=a if i%2==0 else b;o.append(sheet(lambda u,v:[x0+(x1-x0)*u,y-.62*v*dep/1.4-.09*np.sin(v*3.14)+.04*np.sin(u*3.14),z+dep*v],3,6,c,True,d=CLOTH));o.append(sheet(lambda u,v:[x0+(x1-x0)*u,y-.62*dep/1.4-.24*v*np.sqrt(max(1-((u-.5)*2)**2,.05)),z+dep+.01],7,2,c,True,d=CLOTH,w=.12))
    o.append(tube([(-w/2,y-.62*dep/1.4,z+dep),(w/2,y-.62*dep/1.4,z+dep)],.03,6,GOLD,m=.8));return o
# ---------- archetypes (front = +z) ----------
def residence():
    seed(101);o=[];hw,hl=2.7,2.9;o+= [wall((0,1.5,0),(hw,1.5,hl))]+quoins(hw,hl,0,3.0)+[wall((0,.18,0),(hw+.14,.2,hl+.14),WARM[1],STONE)]
    H,L=hw+.28,hl+.28;o+= [wall((0,4.35,0),(H,1.3,L),CREAM,PLASTR)]+frame(H,L,3.05,5.65,4,4)+corbels(hw,hl,3.0,6,1)+corbels(hw,hl,3.0,6,-1)
    h=3.6
    for s in(1,-1): o.append(Mesh([(-H,5.65,s*L),(H,5.65,s*L),(0,5.65+h*.95,s*L)],[[0,1,2]] if s>0 else [[1,0,2]],np.tile([0,0,s],(3,1)),rgb(CREAM),d=PLASTR));o+= [box((0,5.65+h*.42,s*(L+.03)),(.08,h*.42,.07),.02,col=pick(OAK),d=WOOD),box((0,5.65+h*.42,s*(L+.03)),(H*.52,.08,.07),.02,col=pick(OAK),d=WOOD)]
    o+=groof(2*H,2*L,h,5.65,TERRA)+[q.tf((-.9,0,hl+.03)) for q in adoor()]+[q.tf((1.35,1.05,hl+.03)) for q in awin(.95,.85,box_=True)]
    o+=[q.tf((0,3.15,L+.02)) for q in balcony(3.4,1.15)]+[q.tf((x,3.55,L+.05)) for x in(-1.0,1.0) for q in awin(.72,1.05,stone_=False)]+[q.tf((0,6.15,L+.05)) for q in awin(.8,.55,stone_=False)]
    for s in(1,-1):
        for z in(-1.45,1.45): R_=rot('y',90*s);o+= [q.tf((s*(H+.03),3.75,z),R_) for q in awin(.7,.75,stone_=False,box_=z>0,shut=BLUE)]+[q.tf((s*(hw+.03),1.1,z),R_) for q in awin(.75,.75)]
        o+=dormer(1.5,1.35,6.3,s*1.95,.3,90*s,TERRA)
    o+=chimney(1.5,-1.7,6.4,10.2)+[lantern().tf((.1,2.2,hl+.4),None,1.2),beam((.1,2.45,hl),(.1,2.45,hl+.42),.03,OAK)]+drift(-H,H,5.75,L+.35,60,.12,.8);return join(o)
def tailor():
    """corner turret, big shopfront, plum roof"""
    seed(102);o=[];hw,hl=3.1,2.6;o+= [wall((0,1.55,0),(hw,1.55,hl))]+quoins(hw,hl,0,3.1)+[wall((0,.18,0),(hw+.14,.2,hl+.14),WARM[1],STONE)];H,L=hw+.25,hl+.25
    o+= [wall((0,4.4,0),(H,1.25,L),ROSE,PLASTR)]+frame(H,L,3.15,5.65,5,3)+corbels(hw,hl,3.1,7,1);h=3.3
    for s in(1,-1): o.append(Mesh([(s*H,5.65,-L),(s*H,5.65,L),(s*H,5.65+h*.95,0)],[[1,0,2]] if s>0 else [[0,1,2]],np.tile([s,0,0],(3,1)),rgb(ROSE),d=PLASTR))
    o+=[q.tf((0,0,0),rot('y',90)) for q in groof(2*L,2*H,h,5.65,PLUM)]+dormer(1.7,1.5,6.15,-.7,1.75,0,PLUM)
    o+=turret(1.55,7.4,4.6,BLUE,(3.1,2.5),0,ROSE,4,arc=(-20,160))
    o+=[q.tf((-1.75,0,hl+.03)) for q in adoor(1.15,1.75,'#6a3f8f')]
    # shop window with dress forms
    o+= [panel(1.9,1.35,'#ffd58a',True,e=.55).tf((.55,.65,hl+.02))]+[tube([(x+.55,y+.65,hl+.08) for x,y in arch_pts(2.0,1.35,14)],.09,7,OAK[1],d=WOOD),box((.55,.55,hl+.22),(1.2,.08,.28),.02,col=pick(OAK),d=WOOD)]
    for x,c in((.1,'#c0416a'),(.95,'#2f62c4')): o+= [lathe([(.24,0),(.20,.15),(.09,.42),(.13,.62),(.10,.74),(.04,.80),(0,.80)],12,c,(x,.68,hl+.24),d=CLOTH)]
    o+=awn(4.3,1.35,3.05,hl+.1,'#7a45b8','#f3e6fa');o=[*o];o+=sign('tailor',-3.0,3.0,L,0)
    for x in(-2.1,-.3,1.3): o+=[q.tf((x,3.7,L+.05)) for q in awin(.72,.95,stone_=False,box_=True)]
    for s in(-1,): o+= [q.tf((s*(H+.03),3.75,z),rot('y',90*s)) for z in(-1.1,1.1) for q in awin(.72,.85,stone_=False,shut=PLUM)]+[q.tf((s*(hw+.03),1.1,0),rot('y',90*s)) for q in awin(1.,.9)]
    o+=[q.tf((x,3.7,-L-.05),rot('y',180)) for x in(-1.6,1.6) for q in awin(.72,.85,stone_=False)]+chimney(-2.2,-1.2,6.2,9.7)+drift(-H,1.4,5.7,L+.4,60,.12,.7);return join(o)
def archwall(W,H,w,s,D,c=(0,0,0),col=WARM[0],f=MASON,back=None,n=14,R=None,ring=True):
    """wall slab with a round-arched opening; w opening width, s spring height"""
    X=[-W/2,-(W+w)/4,-w/2]+[-np.cos(a)*w/2 for a in np.linspace(0,np.pi,n+1)][1:-1]+[w/2,(W+w)/4,W/2];Y=lambda x:0 if abs(x)>=w/2-1e-9 else s+np.sqrt(max((w/2)**2-x*x,0));o=[];v=[];f_=[];nn=[]
    def quad(p,no): i=len(v);v.extend(p);nn.extend([no]*4);q=np.cross(np.subtract(p[1],p[0]),np.subtract(p[2],p[0]))@np.array(no,float);f_.extend([[i,i+1,i+2],[i,i+2,i+3]] if q>0 else [[i,i+2,i+1],[i,i+3,i+2]])
    for k,(a,b) in enumerate(zip(X,X[1:])):
        ya,yb=(0,0) if k<2 or k>len(X)-4 else (s if k==2 else Y(a),s if k==len(X)-4 else Y(b))
        for z in(1,-1):
            T=np.linspace(0,1,max(2,int((H-min(ya,yb))/1.1)+1))
            for t,u in zip(T,T[1:]): quad([(a,ya+(H-ya)*t,z*D),(b,yb+(H-yb)*t,z*D),(b,yb+(H-yb)*u,z*D),(a,ya+(H-ya)*u,z*D)],(0,0,z))
    A=[(-w/2,0),(-w/2,s)]+[(-np.cos(a)*w/2,s+np.sin(a)*w/2) for a in np.linspace(0,np.pi,n+1)][1:-1]+[(w/2,s),(w/2,0)]
    for (a,ya),(b,yb) in zip(A,A[1:]): m=V((a+b)/2,(ya+yb)/2,0);d=V(-(yb-ya),b-a,0);d=-d if d@(V(0,s*.6,0)-m)<0 else d;quad([(a,ya,D),(b,yb,D),(b,yb,-D),(a,ya,-D)],tuple(norm(d[None])[0]))
    quad([(-W/2,H,D),(W/2,H,D),(W/2,H,-D),(-W/2,H,-D)],(0,1,0))
    for q in(1,-1): quad([(q*W/2,0,D),(q*W/2,H,D),(q*W/2,H,-D),(q*W/2,0,-D)],(q,0,0))
    m=Mesh(v,f_,nn,tn(col,.02),d=f);m.t=facemap(m.v,m.n,1);o.append(m)
    if ring:
        N=max(9,int(w*3.2))
        for i in range(N): a=np.pi*(i+.5)/N;K_=i==N//2;o.append(box((np.cos(a)*(w/2+.16),s+np.sin(a)*(w/2+.16),D),(.19 if not K_ else .27,np.pi*(w/2+.16)/N/2*.97,.13 if not K_ else .20),.03,rot('z',np.degrees(a)),pick(WARM),d=STONE))
        for q in(1,-1): o.append(box((q*(w/2+.14),s-.07,D-.05),(.24,.09,.20),.03,col=pick(WARM),d=STONE))
    if back: o.append(panel(w,s,back,True,e=.12).tf((0,0,-D*.6)))
    return [q.tf(c,R) for q in o]
def market():
    """open arcade below, long balcony above"""
    seed(103);o=[];L=2.7
    for i in range(3): o+=archwall(2.6,3.3,1.9,1.75,.28,((i-1)*2.6,0,L-.28))
    o+= [wall((0,1.65,-1.0),(3.9,1.65,1.7),WARM[1]),wall((0,3.4,0),(4.1,.14,L+.15),WARM[2],STONE),wall((3.62,1.65,1.2),(.28,1.65,1.3)),wall((-3.62,1.65,1.2),(.28,1.65,1.3)),wall((0,.1,0),(4.1,.12,L+.2),WARM[1],STONE)]
    for i,(c1) in enumerate(('#e8553a','#f2a93a','#8fc85a')):
        x=(i-1)*2.6;o.append(box((x,.55,1.9),(.8,.42,.4),.02,col=pick(OAK),d=PLANK));o+= [ball_((x+U(-.65,.65),1.03+U(0,.14),1.9+U(-.3,.3)),U(.07,.11),tn(c1,.12),8) for _ in range(26)]+[lantern().tf((x,2.75,1.9),None,1.25)]
    H,Q=3.95,2.75;o+= [wall((0,4.85,-.1),(H-.05,1.35,Q-.25),SAGE,PLASTR)];o+=[q.tf((0,0,-.1)) for q in frame(H-.05,Q-.25,3.55,6.2,6,4)];h=3.2
    for s in(1,-1): o.append(Mesh([(s*(H-.05),6.2,-Q),(s*(H-.05),6.2,Q-.1),(s*(H-.05),6.2+h*.95,0)],[[1,0,2]] if s>0 else [[0,1,2]],np.tile([s,0,0],(3,1)),rgb(SAGE),d=PLASTR))
    o+=[q.tf((0,0,0),rot('y',90)) for q in groof(2*Q,2*H,h,6.2,TEAL)]+[q.tf((0,3.6,Q-.4)) for q in balcony(7.4,1.3)]+[q.tf((x,3.75,Q-.3)) for x in(-2.6,0,2.6) for q in awin(1.,1.25,box_=False,stone_=False)]
    for x in(-2.1,2.1): o+=dormer(1.6,1.45,6.75,x,1.75,0,TEAL)
    for s in(1,-1): o+= [q.tf((s*(H),4.15,z),rot('y',90*s)) for z in(-1.2,1.) for q in awin(.75,.95,stone_=False,shut=TEAL)]
    o+=chimney(-3.1,-1.2,6.6,10.3)+chimney(3.1,-1.2,6.6,10.0)+sign('mug',3.9,3.1,L+.1);return join(o)
def library():
    """round reading tower, blue dome, armillary"""
    seed(104);o=turret(3.0,8.6,3.4,BLUE,(0,0),0,None,6,True,AZURE);o+= [lathe([(3.02,4.4),(3.3,4.5),(3.3,4.7),(3.02,4.8)],26,tn(WARM[2]),d=STONE)]
    for i in range(8): a=i/8*6.283+.39;q=rot('y',np.degrees(a));o.append(box(q@V(0,4.4,3.08),(.17,4.2,.14),.03,q,tn(WARM[2]),d=STONE))
    o+= [wall((-3.4,1.7,-.4),(1.9,1.7,2.0)),*[q.tf((-3.4,0,-.4)) for q in quoins(1.9,2.0,0,3.4)],*[q.tf((-3.4,0,-.4)) for q in groof(3.8,4.0,2.6,3.4,BLUE)]]+[q.tf((-3.9,1.1,1.63)) for q in awin(1.1,1.1,AZURE)]
    o+= [q.tf((0,.05,3.12)) for q in adoor(1.3,1.9,'#28508f')]+sign('book',1.35,3.6,2.8)
    y=13.9
    for k,(rx,rz) in enumerate(((20,0),(-35,50),(80,20))): o.append(tube([(np.cos(a)*1.05,0,np.sin(a)*1.05) for a in np.linspace(0,6.283,28,endpoint=False)],.05,6,GOLD,closed=True,m=.9).tf((0,y,0),euler(rx,0,rz)))
    o+= [ball_((0,y,0),.36,AZURE,14,e=.75)]
    return join(o+drift(-1.5,1.5,4.9,3.35,40,.1,1.))
def workshop():
    """engineering hall: tall forge chimney, cog, half-timber gable"""
    seed(105);o=[];hw,hl=3.2,3.0;o+= [wall((0,1.8,0),(hw,1.8,hl),WARM[1])]+quoins(hw,hl,0,3.6)+cornice(hw,hl,3.65);h=4.2
    for s in(1,-1): o.append(Mesh([(-hw,3.7,s*hl),(hw,3.7,s*hl),(0,3.7+h*.95,s*hl)],[[0,1,2]] if s>0 else [[1,0,2]],np.tile([0,0,s],(3,1)),rgb(CREAM),d=PLASTR));o+= [beam((x*hw*.62,3.75,s*(hl+.04)),(0,3.7+h*.62,s*(hl+.04)),.08,OAK) for x in(1,-1)]+[box((0,3.7+h*.40,s*(hl+.04)),(.09,h*.40,.07),.02,col=pick(OAK),d=WOOD),box((0,4.9,s*(hl+.04)),(hw*.62,.08,.07),.02,col=pick(OAK),d=WOOD)]
    o+=groof(2*hw,2*hl,h,3.7,TERRA,.7)
    o+= [panel(2.2,1.6,'#ff9a45',True,e=.42).tf((-.6,0,hl+.02)),tube([(x-.6,y,hl+.09) for x,y in arch_pts(2.35,1.6,14)],.12,7,OAK[1],d=WOOD),box((-.6-1.55,1.25,hl+.5),(.06,1.25,.58),.02,rot('y',18),OAK[0],d=PLANK),box((-.6+1.55,1.25,hl+.5),(.06,1.25,.58),.02,rot('y',-18),OAK[0],d=PLANK)]
    c=V(0,6.05,hl+.14);o+= [tube([c+V(np.cos(a)*.72,np.sin(a)*.72,0) for a in np.linspace(0,6.283,26,endpoint=False)],.10,7,GOLD,closed=True,m=.9)]+[box(c+V(np.cos(a)*.90,np.sin(a)*.90,0),(.10,.09,.08),.02,rot('z',np.degrees(a)),GOLD,m=.9) for a in np.linspace(0,6.283,12,endpoint=False)]+[beam(c,c+V(np.cos(a)*.7,np.sin(a)*.7,0),.045,[GOLD]) for a in np.linspace(0,6.283,6,endpoint=False)]+[ball_(c,.2,AZURE,12,e=.7)]
    o+= [wall((2.6,4.6,-1.6),(.85,4.6,.85),WARM[1])]+[box((2.6,y,-1.6),(.97,.12,.97),.03,col=pick(WARM),d=STONE) for y in(3.8,7.6,9.2)]+[lathe([(.6,9.3),(.5,10.1),(.62,10.2),(0,10.2)],14,'#8a4a34',(2.6,0,-1.6),d=STONE)]
    for s in(1,-1): o+= [q.tf((s*(hw+.03),1.2,z),rot('y',90*s)) for z in(-1.3,1.3) for q in awin(.95,1.0)]
    o+=[q.tf((2.0,1.3,hl+.03)) for q in awin(.8,.8)]+sign('gear',-3.1,3.4,hl)+crate((2.9,0,3.8),.42,15)+barrel((3.6,0,2.9));return join(o)
def cottage():
    """small home with a sweeping catslide roof and round window"""
    seed(106);o=[];hw,hl=2.3,2.5;o+= [wall((0,1.35,0),(hw,1.35,hl),CREAM,PLASTR),wall((0,.45,0),(hw+.08,.45,hl+.08),WARM[1])]+frame(hw,hl,.95,2.7,3,3);h=4.1
    for s in(1,-1): o.append(Mesh([(-hw,2.7,s*hl),(hw,2.7,s*hl),(0,2.7+h*.95,s*hl)],[[0,1,2]] if s>0 else [[1,0,2]],np.tile([0,0,s],(3,1)),rgb(CREAM),d=PLASTR))
    o+=groof(2*hw,2*hl,h,2.7,BLUE,.75)+[q.tf((-.95,.0,hl+.1)) for q in adoor(1.05,1.55,'#2c7f94')]+[q.tf((1.1,1.25,hl+.05)) for q in awin(.85,.65,stone_=False,box_=True)]
    c=V(0,4.4,hl+.06);o+= [disc(.62,c,GLOW,.7),tube([c+V(np.cos(a)*.66,np.sin(a)*.66,.03) for a in np.linspace(0,6.283,24,endpoint=False)],.09,7,OAK[0],closed=True,d=WOOD),beam(c+V(0,-.6,.03),c+V(0,.6,.03),.03,[GOLD]),beam(c+V(-.6,0,.03),c+V(.6,0,.03),.03,[GOLD])]
    for s in(1,-1): o+= [q.tf((s*(hw+.04),1.3,z),rot('y',90*s)) for z in(-1.1,1.1) for q in awin(.7,.6,stone_=False,shut=TEAL)]+dormer(1.3,1.2,3.5,s*1.65,0,90*s,BLUE)
    o+=chimney(-1.2,-1.6,4.4,8.2)+drift(-hw,hw,2.7,hl+.55,50,.12,.8);return join(o)
def academy():
    """Hall of the Four Laws: portal arch, great blue dome, twin wings with domed end towers. Depth runs to -z; the road passes under the arch."""
    seed(107);o=[]
    o+=archwall(8.4,10.4,4.4,5.7,.75,(0,0,-.15),WARM[0],n=22)+archwall(8.4,10.4,4.4,5.7,.75,(0,0,-8.6),WARM[0],n=22)
    for s in(1,-1):
        o+= [wall((s*3.2,5.2,-4.4),(1.0,5.2,3.6),WARM[0])]
        for x in(2.75,3.95): # paired columns
            c=(s*x,0,1.05);o+= [box((s*x,.3,1.05),(.42,.32,.42),.04,col=tn(WARM[2]),d=STONE),lathe([(.36,.6),(.30,.75),(.31,3.6),(.26,6.5),(.36,6.7),(.42,7.0),(0,7.0)],16,tn(WARM[2]),c,d=STONE),tube([(s*x+np.sin(a)*.32,6.62,1.05+np.cos(a)*.32) for a in np.linspace(0,6.283,16,endpoint=False)],.05,6,GOLD,closed=True,m=.9)]
        o+= [box((s*3.35,7.15,.95),(1.1,.18,.62),.04,col=tn(WARM[2]),d=STONE),box((s*3.35,7.42,.95),(1.18,.10,.70),.03,col=GOLD,m=.85),banner_cloth(1.25,4.2).tf((s*3.35,6.9,1.62))]
        o+= [q.tf((s*3.35,7.5,.95)) for q in crystal_cluster(6,2.0,.30,['#5fd0ff','#8fb4ff'],8+s,.55,.62)]
    # curved pediment and rose window
    o+= [box((0,10.5,-4.3),(4.5,.16,5.1),.05,col=tn(WARM[2]),d=STONE),box((0,10.72,-4.3),(4.62,.08,5.22),.03,col=GOLD,m=.8)]
    pd=[(np.cos(a)*4.3,10.75+np.sin(a)*2.7) for a in np.linspace(0,np.pi,21)];fan=Mesh([(0,10.75,.55)]+[(x,y,.55) for x,y in pd],[[0,i+1,i+2] for i in range(20)],np.tile([0,0,1.],(22,1)),tn(WARM[0]),d=PLASTR);o+= [fan,tube([(x,y,.6) for x,y in pd],.20,8,tn(WARM[2]),d=STONE),tube([(x*1.03,10.75+(y-10.75)*1.05,.72) for x,y in pd],.07,6,GOLD,m=.9)]
    o+=[vary(up(sheet(lambda u,v:[np.cos(u*np.pi)*4.45,10.8+np.sin(u*np.pi)*2.85,.6-v*9.6],21,5,BLUE,False,d=TILE)),.07)]
    c=V(0,11.7,.66);o+= [disc(.85,c,AZURE,.8),tube([c+V(np.cos(a)*.92,np.sin(a)*.92,.05) for a in np.linspace(0,6.283,26,endpoint=False)],.13,8,GOLD,closed=True,m=.9)]+[beam(c+V(0,0,.05),c+V(np.cos(a)*.85,np.sin(a)*.85,.05),.035,[GOLD]) for a in np.linspace(0,6.283,8,endpoint=False)]
    # drum and dome
    zc=-6.2;o+= [lathe([(4.9,10.7),(4.9,11.0),(4.5,11.1),(4.5,14.2),(4.9,14.4),(4.95,14.8),(4.5,14.9)],32,tn(WARM[0]),(0,0,zc),d=MASON)]
    for i in range(12): a=i/12*6.283+.26;q=rot('y',np.degrees(a));o+= [m.tf(V(0,11.7,zc)+q@V(0,0,4.52),q) for m in awin(.95,1.3,AZURE,.72)]+[lathe([(.17,11.1),(.14,11.3),(.14,13.9),(.20,14.2),(0,14.2)],8,tn(WARM[2]),tuple(V(0,0,zc)+rot('y',np.degrees(a)+15)@V(0,0,4.72)),d=STONE)]
    o+=[m for m in cone(4.7,5.2,14.95,BLUE,(0,zc),.35,32,True)]
    o+= [lathe([(.9,20.0),(.9,21.5),(1.1,21.6),(1.1,21.8),(0,21.8)],14,tn(WARM[2]),(0,0,zc),d=STONE)]+cone(.95,1.5,21.8,BLUE,(0,zc),.2,16,True)+[ball_((0,20.8,zc),.95,AZURE,14,(1,.8,1),e=.55)]
    # wings
    for s in(1,-1):
        o+= [wall((s*9.0,3.6,-4.4),(4.9,3.6,3.3)),wall((s*9.0,.25,-4.4),(5.05,.3,3.5),WARM[1],STONE)]+[m.tf((s*9.0,0,-4.4)) for m in cornice(4.9,3.3,7.2,s=1.5)]
        for i in range(4):
            x=s*(5.5+i*2.35);o+= [m.tf((x,1.5,-1.07)) for m in awin(1.25,2.9,AZURE,.60)]
            o+= [box((x+s*1.17,3.6,-1.05),(.20,3.5,.16),.04,col=tn(WARM[2]),d=STONE),box((x+s*1.17,6.75,-1.0),(.28,.14,.24),.03,col=GOLD,m=.85)]
            o+= [m.tf((x,1.5,-7.73),rot('y',180)) for m in awin(1.25,2.9,AZURE,.5)]
        o+=[vary(up(sheet(lambda u,v:[s*(4.0+v*10.),7.55+1.9*max(np.sin(u*np.pi),0)**.7,-4.4+np.cos(u*np.pi)*3.55],15,5,BLUE,False,d=TILE)),.07)]
        for i in range(11): o.append(lathe([(.05,0),(.09,.12),(.13,.30),(.06,.52),(.09,.62)],7,tn(WARM[2]),(s*(4.7+i*.92),7.55,-.95),d=STONE))
        o.append(box((s*9.2,8.25,-.95),(4.8,.09,.15),.03,col=tn(WARM[2]),d=STONE));o+=drift(s*4.6,s*13.6,8.2,-.8,110,.12,1.5)
        o+=turret(2.5,9.6,3.0,BLUE,(s*15.4,-3.4),0,None,5,True,AZURE)
    return join(o)
def arcade():
    """one retaining-wall bay, 5.2 m wide, 7 m high, balustrade on top"""
    seed(108);o=archwall(5.2,6.5,3.5,2.9,.5,(0,0,0))+[wall((0,3.2,-1.7),(2.6,3.2,.15),'#8d7c66',MASON),box((0,6.65,-.2),(2.62,.17,.85),.05,col=tn(WARM[2]),d=STONE)]
    for s in(1,-1): o+= [wall((s*2.6,3.3,.55),(.30,3.3,.22),WARM[2],STONE),wall((s*2.6,.3,.6),(.42,.3,.32),WARM[1],STONE)]
    for i in range(9): o.append(lathe([(.07,0),(.12,.10),(.17,.32),(.075,.56),(.12,.70)],8,tn(WARM[2]),(-2.3+i*.575,6.82,.25),d=STONE))
    o+= [box((0,7.6,.25),(2.62,.10,.22),.03,col=tn(WARM[2]),d=STONE),box((-2.6,7.35,.25),(.26,.56,.26),.04,col=tn(WARM[2]),d=STONE),ball_((-2.6,8.05,.25),.2,GOLD,12,m=.9),lantern().tf((0,4.0,.2),None,1.5)]
    return join(o+drift(-2.4,2.4,7.6,.55,75,.12,2.2))
def stairs():
    """28 steps: rises 7 m over 14.2 m toward -z, 10 m wide"""
    seed(109);n=28;o=[up(sheet(lambda u,v:[(u*2-1)*4.98,.02+7*v,7.1-14.2*v+.2],2,2,WARM[1],False,d=STONE))]
    for i in range(n):
        x=-5.;y=(i+1)*.25;z=7.1-(i+.5)*14.2/n
        while x<4.98: l=min(U(1.3,2.4),5-x);l=5-x if 5-x-l<.7 else l;o.append(box((x+l/2,y-.14,z-.06),(l/2-.006,.14,14.2/n/2+.07),.025,col=pick(WARM),d=STONE));x+=l
    for s in(1,-1):
        for i in range(7):
            z=7.1-(i+.5)*14.2/7;h=(i+1)*1.0+.75;o+= [wall((s*5.45,h/2-.2,z),(.42,h/2+.2,14.2/14),WARM[0]),box((s*5.45,h+.04,z),(.52,.10,14.2/14+.04),.03,col=tn(WARM[2]),d=STONE)]
            if i%2==0: o+= [box((s*5.45,h+.35,z+.4),(.30,.32,.30),.04,col=tn(WARM[2]),d=STONE),lantern().tf((s*5.45,h+1.15,z+.4),None,1.9)]
            else: o+= [lathe([(.18,0),(.24,.10),(.42,.42),(.46,.50),(.36,.50),(0,.42)],14,tn(WARM[2]),(s*5.45,h+.1,z),d=STONE)]+[ball_((s*5.45+U(-.35,.35),h+.62+U(0,.32),z+U(-.35,.35)),U(.10,.17),['#4f9a3a','#5fae45','#ff8fc4','#ffc2e2','#ffffff'][g.integers(5)],6,w=.1) for _ in range(34)]
    return join(o)
def planter():
    seed(110);o=ringstones(1.35,0,.34,14,.22)+ringstones(1.35,.34,.12,14,.30,b=.04)+[lathe([(0,.38),(1.25,.36)],18,'#5b3d26',d=fam(9))];return join(o)
def pool():
    """basin below a wall fountain"""
    seed(111);o=ringstones(2.3,0,.5,20,.24,a0=-1.75,a1=1.75)+ringstones(2.3,.5,.14,20,.34,b=.05,a0=-1.75,a1=1.75)+[lathe([(0,.36),(2.2,.36)],24,'#2f86b8',a0=-100,a1=100,d=0)];return join(o)
def statue():
    """founder's herald: crystal bearer on a plinth"""
    seed(112);o=[box((0,.2,0),(.9,.2,.9),.05,col=pick(WARM),d=STONE),wall((0,1.0,0),(.62,.65,.62),WARM[2],STONE),box((0,1.7,0),(.75,.1,.75),.04,col=tn(WARM[2]),d=STONE),tube([(np.cos(a)*.64,1.58,np.sin(a)*.64) for a in np.linspace(0,6.283,20,endpoint=False)],.05,6,GOLD,closed=True,m=.9)]+[q.tf((0,1.75,0)) for q in crystal_cluster(7,2.6,.34,['#6fd6ff','#9aa8ff'],21,.5,.6)];return join(o)
def lodge():
    """tall inn: gable front, side turret"""
    seed(113);o=[];hw,hl=2.9,2.6;o+= [wall((0,1.5,0),(hw,1.5,hl))]+quoins(hw,hl,0,3.);y=3.0;H,L=hw,hl
    for k,c in enumerate((CREAM,CREAM)): H+=.2;L+=.2;o+= [wall((0,y+1.25,0),(H,1.2,L),c,PLASTR)]+frame(H,L,y+.05,y+2.45,4,3,brace=k==0)+corbels(H-.2,L-.2,y+.02,6,1,.25);y+=2.45
    h=3.9
    for s in(1,-1): o.append(Mesh([(-H,y,s*L),(H,y,s*L),(0,y+h*.95,s*L)],[[0,1,2]] if s>0 else [[1,0,2]],np.tile([0,0,s],(3,1)),rgb(CREAM),d=PLASTR));o+= [box((0,y+h*.42,s*(L+.03)),(.08,h*.42,.07),.02,col=pick(OAK),d=WOOD)]
    o+=groof(2*H,2*L,h,y+.05,BLUE)+turret(1.25,8.6,4.0,TERRA,(-3.2,1.9),0,ROSE,4,arc=(-150,60))+[q.tf((0,3.1,hl+.2)) for q in balcony(4.2,1.2)]+[q.tf((.2,0,hl+.03)) for q in adoor(1.3,1.8,'#7a2f3c')]
    o+=[q.tf((x,3.55,hl+.25)) for x in(-1.2,.3,1.7) for q in awin(.75,1.05,stone_=False)]+[q.tf((x,6.0,hl+.45)) for x in(-1.3,0,1.3) for q in awin(.72,.8,stone_=False,box_=True)]+[q.tf((0,8.5,hl+.45)) for q in awin(.8,.6,stone_=False)]
    for s in(1,): o+= [q.tf((s*(hw+.4),yy,z),rot('y',90)) for yy in(3.6,6.0) for z in(-1.2,1.2) for q in awin(.72,.85,stone_=False,shut=BLUE)]
    o+=[q.tf((1.9,1.1,hl+.03)) for q in awin(.9,.85,box_=True)]+chimney(1.7,-1.4,y+.8,y+4.9)+sign('mug',1.2,2.85,hl);return join(o)
PARTS=dict(residence=residence,tailor=tailor,market=market,library=library,workshop=workshop,cottage=cottage,lodge=lodge,academy=academy,arcade=arcade,stairs=stairs,planter=planter,pool=pool,statue=statue)
def build(k): m=PARTS[k]();bake_ao(m,30,2.2 if k!='academy' else 3.5,.85,-.02);m.ao=.18+.82*m.ao;return m
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    ks=sys.argv[1].split(',') if len(sys.argv)>1 else list(PARTS)
    with ProcessPoolExecutor(3) as ex: ms=dict(zip(ks,ex.map(build,ks)))
    for k,m in ms.items(): print(k,len(m.f))
    write_glb(OUT+('town.glb' if len(sys.argv)<2 else 'town_test.glb'),ms)
