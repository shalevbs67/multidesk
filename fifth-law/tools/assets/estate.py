"""The founder's villa and the grand hotel by the lake with its bathing deck, pool and shore restaurant.
Inspired by the great lake hotels of about 1910: a long pale front, slate mansards, awnings, a garden terrace above the water.
usage: estate.py [name,name]"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from crew import *
from town import awn
from land import trim
import more as MR_
STUC='#c9a877';TRIM='#d8ccb4';SLATE='#46607f';CORAL='#b5502f';IRON='#2e3440';SAND='#b89d72';GLASS='#a9d8e6';POOL='#46c3dc';WHITE='#ddd6c8';NAVY='#28527f';VST='#e3cfa9';VSN='#cdb48a';LEAF_=['#3f7d38','#4f9a3a','#5fae45']
R90=lambda s:rot('y',90*s)
def put(L,p=(0,0,0),a=0,s=1.): return [m.tf(p,rot('y',a),s) for m in L]
def flat(c,h,col,d=STONE,b=.03,**k): return box(c,h,b,col=tn(col,.02) if isinstance(col,str) else col,d=d,**k)
# ---------------------------------------------------------------- parts of a noble front, light enough to repeat a hundred times
def pane_c():
    """most rooms show dark glass, some have a lamp on"""
    return (GLOW,.5) if U()<.34 else (pick(['#3d5468','#46607a','#35495c']),.04)
def fwin(w,h,top=0,sill=True,shut=None):
    """tall window on +z: warm glass, white frame; top 1 a flat hood, 2 a small gable, 3 an arch"""
    C,e_=pane_c();o=[lbox((0,h/2,0),(w/2,h/2,.03),None,C,e=e_)]+[lbox((s*(w/2+.09),h/2,.05),(.10,h/2+.06,.08),None,TRIM,d=STONE) for s in(1,-1)]+[lbox((0,h+.08,.05),(w/2+.19,.10,.09),None,TRIM,d=STONE),lbox((0,h/2,.05),(.028,h/2,.02),None,WHITE),lbox((0,h*.70,.05),(w/2,.028,.02),None,WHITE)]
    if sill: o.append(lbox((0,-.06,.10),(w/2+.22,.07,.15),None,TRIM,d=STONE))
    if top==1: o.append(lbox((0,h+.26,.13),(w/2+.28,.06,.18),None,TRIM,d=STONE))
    if top==2: a=w/2+.32;o+=[Mesh([(-a,h+.2,.24),(a,h+.2,.24),(0,h+.62,.24)],[[0,1,2]],np.tile([0,0,1.],(3,1)),rgb(TRIM),d=STONE)]+[beam((s*a,h+.2,.13),(0,h+.66,.13),.10,[TRIM]) for s in(1,-1)]+[lbox((0,h+.2,.13),(a,.05,.16),None,TRIM,d=STONE)]
    if top==3: o+=[lathe([(0,0),(w/2,0)],16,C,a0=0,a1=180,e=e_).tf((0,h+.12,.0),rot('x',90)@rot('y',90)),tube([(np.cos(a)*(w/2+.09),h+.1+np.sin(a)*(w/2+.09),.07) for a in np.linspace(0,np.pi,11)],.10,5,TRIM,d=STONE),lbox((0,h+w/2+.2,.10),(.11,.17,.13),None,TRIM,d=STONE)]
    if shut: o+=[lbox((s*(w/2+.42),h/2,.05),(.22,h/2,.03),rot('y',-s*9),tn(shut,.03),d=PLANK) for s in(1,-1)]
    return o
def rail_(w,dep=.62,gold=True):
    """iron balcony with a swollen front"""
    o=[flat((0,-.07,dep/2),(w/2,.08,dep/2),TRIM)]+[lbox((s*w*.36,-.28,dep*.32),(.08,.16,dep*.30),None,TRIM,d=STONE) for s in(1,-1)]
    P=[(-w/2+.04,.02),(-w/2+.04,dep-.04),(w/2-.04,dep-.04),(w/2-.04,.02)];o+=[tube([(x,.92,z) for x,z in P],.032,5,IRON,m=.4),tube([(x,.10,z) for x,z in P],.022,4,IRON,m=.4)]
    n=int(w/.2);o+=[lbox((x,.5,dep-.04),(.011,.40,.011),None,IRON,m=.4) for x in np.linspace(-w/2+.04,w/2-.04,n+1)]
    return o+([orb((0,.52,dep-.02),.09,GOLD,7,(1.3,1,.4),m=.85)] if gold else [])
def baluster_row(a,b,y=0,h=.86,posts=None,gap=.40):
    """stone balustrade between two points, with a pier at both ends"""
    a,b=V(a[0],0,a[1]),V(b[0],0,b[1]);L_=np.linalg.norm(b-a);ry=np.degrees(np.arctan2((b-a)[0],(b-a)[2]));c=(a+b)/2;n=max(1,int(L_/gap));k=max(1,int(round(L_/3.4)))
    o=[flat((c[0],y+.08,c[2]),(.15,.09,L_/2),TRIM,R=rot('y',ry)),flat((c[0],y+h,c[2]),(.17,.07,L_/2),TRIM,R=rot('y',ry))]
    for i in range(n): p=a+(b-a)*((i+.5)/n);o.append(lathe([(.045,.16),(.095,.32),(.05,.56),(.075,h-.06)],6,TRIM,(p[0],y,p[2]),d=STONE))
    for i in range(k+1): p=a+(b-a)*(i/k);o+=[flat((p[0],y+h/2+.02,p[2]),(.20,h/2+.06,.20),TRIM,R=rot('y',ry)),flat((p[0],y+h+.11,p[2]),(.25,.05,.25),TRIM,R=rot('y',ry))]
    return o
def mansard(w,l,y,h,inn=1.15,col=SLATE,cap=True,c=(0,0),conc=.35):
    """steep curved slate roof on a w x l (half sizes) block, with a lead edge"""
    o=[];f=lambda t:inn*(t+conc*np.sin(np.pi*t)*(1-t))
    for ax,(p,q) in(('z',(w,l)),('x',(l,w))):
        for s in(1,-1):
            def g(u,v,s=s,p=p,q=q,ax=ax): k=f(v);a=(u-.5)*2*(p-k)*(1 if s>0 else -1);b=s*(q-k);return [c[0]+a,y+h*v,c[1]+b] if ax=='z' else [c[0]+b,y+h*v,c[1]-a]
            m=sheet(g,max(3,int(p*1.3)),7,col,False,d=TILE);out=V(0,.3,s) if ax=='z' else V(s,.3,0)
            if (m.n@out).mean()<0: m=Mesh(m.v,m.f[:,::-1],-m.n,m.c,m.e,m.m,m.w,m.d,m.ao)
            o.append(vary(m,.10))
    o+=[flat((c[0],y+h+.06,c[1]),(w-inn+.12,.10,l-inn+.12),'#8fa3b5',b=.04)]
    if cap: o+=[lbox((c[0],y+h+.24,c[1]+s*(l-inn+.05)),(w-inn,.10,.02),None,GOLD,m=.85) for s in(1,-1)]
    return o
def lucarne(x,y,z,ry=0,w=.82,h=1.25):
    """round headed window in a slate roof"""
    q=[flat((0,h/2,-.45),(w/2+.16,h/2+.12,.6),TRIM)]+[m.tf((0,.05,.17)) for m in fwin(w,h*.72,3,False)]+[lathe([(w/2+.26,-1.05),(w/2+.26,.28)],14,SLATE,a0=-90,a1=90,d=TILE).tf((0,h*.80,0),rot('x',90))];return put(q,(x,y,z),ry)
def urn(x,z,y=0,k=1.,plant=1):
    o=[lathe([(0,0),(.26,0),(.26,.10),(.12,.18),(.14,.30),(.38,.52),(.44,.72),(.34,.74),(0,.68)],12,TRIM,(x,y,z),d=STONE)]
    return [m if k==1 else m.tf((x*(1-k),y*(1-k),z*(1-k)),None,k) for m in o]+([orb((x,y+1.08*k,z),.46*k,LEAF_[1],11,w=.03)] if plant==1 else MR_.flowers((x,y+.74*k,z),.38*k,16)+bush((x,y+.70*k,z),.36*k,5))
def cypress(x,z,y=0,h=4.2):
    """a dark flame of a tree"""
    T=np.linspace(0,1,13);m=lathe([(max(.02,.60*np.sin(np.pi*min(1,t*.80+.16))**.75*(1+.10*(-1)**i)),y+.35+(h-.35)*t) for i,t in enumerate(T)],11,'#2f6b3a',(x,0,z),w=.0)
    a=np.arctan2(m.v[:,2]-z,m.v[:,0]-x);k=1+.10*np.sin(a*5+m.v[:,1]*3.1)+.06*np.sin(a*9-m.v[:,1]*5);m.v[:,0]=x+(m.v[:,0]-x)*k;m.v[:,2]=z+(m.v[:,2]-z)*k;m.w=.06*np.clip((m.v[:,1]-y)/h,0,1)
    return [tube([(x,y-.3,z),(x,y+.6,z)],.09,6,OAK[1],d=BARK),vary(m,.30,.35)]
def lamp2(x,z,y=0,h=2.7):
    """iron lamp with a glass globe"""
    return [lathe([(0,0),(.17,0),(.15,.12),(.07,.22),(.05,.5),(.045,h-.3),(.10,h-.24),(.05,h-.16),(0,h-.12)],8,IRON,(x,y,z),m=.4),orb((x,y+h+.02,z),.19,'#ffe2ac',10,e=.6),lathe([(.14,h+.14),(.05,h+.26),(0,h+.36)],8,IRON,(x,y,z),m=.4)]
def hedge(c,h,b=.10): return box((c[0],c[1]+h[1],c[2]),h,b,col=tn('#3f7d38',.03),w=.02)
def lounger(x,z,ry=0,y=0,col=NAVY):
    o=[lbox((0,.30,.12),(.33,.04,.70),None,WHITE,d=PLANK),box((0,.38,.14),(.30,.05,.68),.03,col=col,d=CLOTH),lbox((0,.58,-.82),(.33,.04,.38),rot('x',38),WHITE,d=PLANK),box((0,.64,-.80),(.30,.05,.36),.03,rot('x',38),col,d=CLOTH),box((0,.83,-.98),(.24,.06,.10),.04,rot('x',38),WHITE,d=CLOTH)]+[lbox((s*.28,.15,z_),(.03,.15,.03),None,WHITE) for s in(1,-1) for z_ in(-.55,.72)]
    return put(o,(x,y,z),ry)
def parasol(x,z,y=0,r=1.35,a=CORAL,b=WHITE,h=2.35):
    o=[tube([(x,y,z),(x,y+h+.28,z)],.035,6,OAK[2],d=WOOD),lathe([(0,0),(.30,0),(.26,.10),(0,.10)],10,TRIM,(x,y,z),d=STONE),orb((x,y+h+.34,z),.06,GOLD,6,m=.9)]
    for i in range(8):
        A,B=i*np.pi/4,(i+1)*np.pi/4;f=lambda u,v:[x+np.cos(A+(B-A)*u)*r*v,y+h+.28-.50*v**1.35-.05*np.sin(np.pi*u)*v,z+np.sin(A+(B-A)*u)*r*v];o+=[sheet(f,3,4,a if i%2 else b,True,d=CLOTH),sheet(lambda u,v:[*V(*f(u,1))+V(0,-.17*v*np.sqrt(max(.1,1-(2*u-1)**2)),0)],4,2,a if i%2 else b,True,d=CLOTH,w=.10)]
    return o
def cafe(x,z,y=0,n=3,ry=0,cloth=WHITE):
    """round table laid for guests and its chairs"""
    o=[lathe([(0,0),(.26,0),(.05,.08),(.05,.70),(.50,.72),(.52,.76),(0,.77)],16,WHITE,d=PLASTR),lathe([(.53,.775),(.56,.60),(.55,.52)],16,cloth,d=CLOTH),lathe([(0,.78),(.05,.78),(.065,.92),(0,.92)],8,GLASS,(.08,0,0))]+MR_.flowers((.08,.94,0),.07,5)+[lathe([(0,.782),(.12,.79),(.13,.80),(0,.795)],10,'#ffffff',(np.sin(a)*.32,0,np.cos(a)*.32)) for a in np.arange(n)*6.283/n]
    for i in range(n):
        a=i*360/n;C=[lathe([(0,.44),(.21,.44),(.21,.49),(0,.49)],10,CORAL,d=CLOTH),tube([(np.sin(t)*.21,.49+.42*max(0,np.cos(t*1.04))**.6,.0-np.cos(t)*.21) for t in np.linspace(-1.5,1.5,7)],.018,5,IRON,m=.4)]+[lbox((s*.15,.22,q*.15),(.014,.22,.014),None,IRON,m=.4) for s in(1,-1) for q in(1,-1)];o+=put(C,(np.sin(np.radians(a))*.86,0,np.cos(np.radians(a))*.86),a+180)
    return put(o,(x,y,z),ry)
def shell(p,r):
    """golden scallop"""
    return [beam(V(*p)+V(0,-r*.55,0),V(*p)+V(np.sin(a)*r,np.cos(a)*r*.72,.02),r*.13,[GOLD]) for a in np.linspace(-1.25,1.25,9)]+[orb(V(*p)+V(0,-r*.6,.03),r*.2,GOLD,7,m=.9)]
def fount(y=0):
    """three basins of pale stone"""
    o=[lathe([(0,0),(2.3,0),(2.35,.14),(2.22,.20),(2.22,.50),(2.36,.58),(2.02,.60),(2.0,.30),(0,.28)],28,TRIM,(0,y,0),d=STONE),lathe([(2.01,.46),(0,.46)],24,POOL,(0,y,0),e=.10),lathe([(.42,.3),(.24,.6),(.20,1.1),(.30,1.28),(1.15,1.50),(1.20,1.60),(1.06,1.60),(0,1.44)],20,TRIM,(0,y,0),d=STONE),lathe([(1.07,1.56),(0,1.56)],18,POOL,(0,y,0),e=.10),lathe([(.16,1.5),(.11,2.1),(.18,2.2),(.58,2.36),(.60,2.44),(0,2.36)],16,TRIM,(0,y,0),d=STONE),lathe([(.53,2.42),(0,2.42)],14,POOL,(0,y,0),e=.10),orb((0,y+2.66,0),.2,GOLD,9,(1,1.3,1),m=.85)]
    for k,(r0,y0,r1,y1) in enumerate(((.60,2.43,.92,1.60),(1.20,1.59,1.72,.50))):
        for a in np.linspace(0,6.283,10,endpoint=False)+k*.3: o.append(tube([(np.sin(a)*(r0+(r1-r0)*t),y+y0+.05*np.sin(t*3)-(y0-y1)*t**2,np.cos(a)*(r0+(r1-r0)*t)) for t in np.linspace(0,1,5)],[.02,.03,.03,.035,.05],4,'#dff6ff',e=.12,w=.05))
    return o
# ---------------------------------------------------------------- the grand hotel. y=0 is the garden terrace, +z looks at the lake
def e_hotel():
    """34 x 14 m, three high floors under a slate mansard; terrace of 13 m in front"""
    seed(1501);o=[];W,L=17.,7.;F=[0,4.3,8.0];E=11.5
    # terrace on its stone wall
    o+=[wall((0,-2.6,6.5),(W+.7,2.44,13.8),SAND,MASON,.05,cell=2.2),flat((0,-.10,6.5),(W+.95,.10,14.05),TRIM)]
    o.append(up(sheet(lambda u,v:[(u-.5)*2*(W+.6),.012,7.1+v*13.0],9,5,'#bfae8c',False,d=STONE)))
    # main block
    o+=[wall((0,F[1]/2,0),(W,F[1]/2,L),STUC,MASON,.04,cell=2.4),wall((0,(F[1]+E)/2,0),(W-.05,(E-F[1])/2,L-.05),STUC,PLASTR)]+[flat((0,.22,0),(W+.12,.24,L+.12),SAND)]
    for y,s in((F[1],1.),(F[2],.7),(E,1.5)): o+=cornice(W,L,y,TRIM,s)
    # middle and end pavilions step forward
    P=[(0,5.0,1.5,E+1.1),(-W+3.3,3.4,.9,E),(W-3.3,3.4,.9,E)]
    for x,w,d,e in P:
        o+=[wall((x,F[1]/2,L-1+d/2),(w,F[1]/2,1+d/2),STUC,MASON,.04,cell=2.4),wall((x,(F[1]+e)/2,L-1+d/2),(w-.05,(e-F[1])/2,1+d/2-.05),STUC,PLASTR),flat((x,.22,L-1+d/2),(w+.12,.24,1.1+d/2),SAND)]
        for y,s in((F[1],1.),(F[2],.7),(e,1.5)): o+=[m.tf((x,0,L-1+d/2)) for m in cornice(w,1+d/2,y,TRIM,s)]
        for s in(1,-1):
            for f0,f1 in((F[1]+.25,F[2]-.12),(F[2]+.14,e-.15)): o+=[lbox((x+s*(w-.30),(f0+f1)/2,L+d+.02),(.24,(f1-f0)/2,.08),None,TRIM,d=STONE),lbox((x+s*(w-.30),f1-.14,L+d+.05),(.32,.10,.12),None,TRIM,d=STONE)]
    # windows and balconies of the front
    front=lambda x: next((L+d for px,w,d,_ in P if abs(x-px)<w),L)
    X=[-15.1,-12.3,-9.0,-6.6,6.6,9.0,12.3,15.1];C_=[-3.0,0,3.0]
    for x in X:
        z=front(x)+.03;o+=[q.tf((x,.46,z)) for q in fwin(1.35,2.5,3,False)]+[q.tf((x,F[1]+.36,z)) for q in fwin(1.15,2.35,2,False)]+[q.tf((x,F[2]+.62,z)) for q in fwin(1.05,1.85,1)]+[q.tf((x,F[1]+.32,z-.02)) for q in rail_(1.9)]
    for x in C_: z=L+1.53;o+=[q.tf((x,F[1]+.36,z)) for q in fwin(1.35,2.5,3,False)]+[q.tf((x,F[2]+.66,z)) for q in fwin(1.2,2.1,1)]
    o+=[q.tf((0,F[2]+.6,L+1.5)) for q in rail_(8.4,.8,False)]
    for x in(-9.0,-6.6,6.6,9.0): o+=[q.tf((x,0,0)) for q in awn(1.95,1.15,3.75,L+.12,CORAL,WHITE)]
    for x in(-13.7,13.7): o+=[q.tf((x,0,0)) for q in awn(5.0,1.25,3.95,L+.98,CORAL,WHITE)]
    # sides and back, calmer
    for s in(1,-1):
        for z in(-4.6,-1.5,1.6,4.7):
            for y,h,t in((.6,2.2,1),(F[1]+.55,2.1,1),(F[2]+.62,1.85,0)): o+=put(fwin(1.1,h,t),(s*(W+.03),y,z),90*s)
    for x in np.linspace(-15,15,11):
        for y,h,t in((.6,2.2,1),(F[1]+.55,2.1,1),(F[2]+.62,1.85,0)): o+=put(fwin(1.1,h,t),(x,y,-L-.03),180)
    # roofs
    o+=mansard(W+.1,L+.1,E+.35,3.1,1.7)
    for x in(-W+3.3,W-3.3): o+=mansard(3.5,2.6,E+.35,4.4,1.5,c=(x,L-1.55))+[lathe([(.10,0),(.17,.2),(.05,.5),(0,1.7)],8,GOLD,(x+q,E+4.95,L-1.55),m=.9) for q in(-1.7,1.7)]
    o+=mansard(5.1,3.3,E+1.45,2.4,1.1,c=(0,L-1.7),cap=False)
    for x in(-10.0,-7.4,7.4,10.0): o+=lucarne(x,E+.75,L-.35)
    for x in(-W+3.3,W-3.3): o+=lucarne(x,E+1.0,L+.72,0,1.0,1.5)
    for x in np.linspace(-13.5,13.5,8): o+=lucarne(x,E+.75,-L+.35,180)
    for s in(1,-1):
        for z in(-3.6,0): o+=lucarne(s*(W-.35),E+.75,z,90*s)
    # the lantern dome above the hall
    dz=L-1.7;y=E+3.9;o+=[lathe([(3.0,y),(3.0,y+.3),(2.7,y+.4),(2.7,y+2.3),(3.0,y+2.45),(3.1,y+2.7),(2.7,y+2.75)],24,TRIM,(0,0,dz),d=STONE)]
    for a in np.linspace(0,360,8,endpoint=False): q=rot('y',a+22.5);o+=[m.tf(V(0,y+.55,dz)+q@V(0,0,2.70),q) for m in fwin(.85,1.15,0,False)]
    o+=[m for m in cone(2.6,3.1,y+2.7,SLATE,(0,dz),.30,26,True)]
    # gable with the golden shell
    o+=[Mesh([(-5.2,E+1.45,L+1.75),(5.2,E+1.45,L+1.75),(0,E+3.35,L+1.75)],[[0,1,2]],np.tile([0,0,1.],(3,1)),rgb(STUC),d=PLASTR)]+[beam((s*5.35,E+1.42,L+1.6),(0,E+3.48,L+1.6),.17,[TRIM]) for s in(1,-1)]+[flat((0,E+1.42,L+1.62),(5.45,.10,.32),TRIM)]+shell((0,E+2.35,L+1.85),.72)
    for x,z in((-11.5,-3.),(-4.5,-4.),(4.5,-4.),(11.5,-3.)): o+=[flat((x,E+3.9,z),(.62,1.6,.36),STUC,MASON),flat((x,E+5.5,z),(.74,.12,.48),TRIM)]+[lathe([(.13,0),(.10,.4),(0,.4)],8,'#b5603f',(x+q,E+5.6,z),d=STONE) for q in(-.32,0,.32)]
    # entrance: four columns, a balcony for the great suite, doors of glass
    z=L+4.1;o+=[flat((0,.10,L+2.8),(4.7,.12,1.75),TRIM)]
    for x in(-4.1,-1.75,1.75,4.1): o+=[lathe([(0,.2),(.42,.2),(.42,.38),(.31,.48),(.28,3.5),(.40,3.72),(.44,3.95),(0,3.95)],14,TRIM,(x,0,z),d=STONE)]
    o+=[flat((0,4.12,L+2.95),(4.75,.20,1.60),TRIM),flat((0,4.36,L+2.95),(4.95,.07,1.78),TRIM)]+baluster_row((-4.6,L+4.45),(4.6,L+4.45),4.4,.80)+baluster_row((-4.6,L+1.7),(-4.6,L+4.45),4.4,.80)+baluster_row((4.6,L+1.7),(4.6,L+4.45),4.4,.80)
    o+=[q.tf((0,.22,L+1.53)) for q in fwin(2.3,2.75,3,False)]+[lbox((s*.55,1.45,L+1.60),(.05,1.2,.04),None,GOLD,m=.85) for s in(1,-1)]+[q.tf((x,.46,L+1.53)) for x in(-3.0,3.0) for q in fwin(1.2,2.4,3,False)]+[m.tf((x,3.05,L+2.9),None,1.7) for m in[lantern()] for x in(-2.9,2.9)]
    o+=[up(sheet(lambda u,v:[(u-.5)*2.6,.235+.012*np.sin(v*30),L+1.6+v*3.0],3,9,'#a8323f',False,d=CLOTH))]+[urn(x,L+4.95,0,1.25)[i] for x in(-4.95,4.95) for i in range(2)]
    # terrace: balustrade, fountain, box gardens, tables under parasols, lamps
    Z=20.;B=W+.6;o+=baluster_row((-B,Z),(-3.4,Z))+baluster_row((3.4,Z),(B,Z))+baluster_row((-B,7.4),(-B,Z))+baluster_row((B,16.2),(B,Z))+baluster_row((B,7.4),(B,11.4))
    o+=[m.tf((0,0,15.2)) for m in fount()]
    for s in(1,-1):
        for x,w in((s*6.3,1.9),): o+=[hedge((x,.0,q),(w,.24,.16)) for q in(13.2,17.2)]+[hedge((x+t*(w-.16),.0,15.2),(.16,.24,2.0)) for t in(1,-1)]+[up(lathe([(0,.10),(1.0,.10)],4,'#7a5236',(x,0,15.2)))]+bush((x,.25,15.2),.8,9)+MR_.flowers((x,.55,15.2),1.35,44)+[orb((x,1.0,15.2),.58,LEAF_[0],12),orb((x,1.80,15.2),.38,LEAF_[1],10)]
        for x,z in((10.4,11.6),(14.0,12.9),(10.8,17.2),(14.6,17.6)): o+=cafe(s*x,z)+parasol(s*x+.0,z,.0,1.5)
        o+=urn(s*3.4,Z,.97,.95,2)+lamp2(s*8.6,19.2)+lamp2(s*16.4,9.0)
    # steps to the garden and to the road
    for j in range(5): o.append(flat((0,-.12-.15*j,Z+.62+.40*j),(3.3+.12*j,.12,.36),TRIM))
    for j in range(15): o.append(flat((B+.55+.33*j,-.10-.16*j,13.8),(.30,.12,2.2),TRIM))
    for s in(1,-1): o+=[beam((B+.4,.55,13.8+s*2.3),(B+5.3,-1.75,13.8+s*2.3),.14,[TRIM]),flat((B+2.7,-1.95,13.8+s*2.3),(2.6,.9,.16),SAND,MASON)]
    return join(o)
def e_step(): seed(1510);return join([flat((0,-.09,0),(1.75,.10,.30),'#c4b390')]+[flat((s*1.92,.02,0),(.14,.12,.31),TRIM) for s in(1,-1)])
def e_pave(): seed(1511);return join([flat((U(-.12,.12)+x,-.06,z),(U(.38,.5),.08,U(.36,.44)),pick(['#b9a67f','#ac9870','#c4b390']),R=rot('y',U(-6,6)),b=.05) for x in(-.95,0,.95) for z in(-.44,.44)])
def e_cypress(): seed(1512);return join(cypress(0,0,0,4.6))
def e_bed(): seed(1513);return join([hedge((0,0,0),(.42,.26,1.35))]+MR_.flowers((0,.56,0),.40,14)+MR_.flowers((0,.56,.8),.38,12)+MR_.flowers((0,.56,-.8),.38,12))
def deck(x0,x1,z0,z1,y=0,col=None,w=.30):
    n=int(round((x1-x0)/w));return [lbox((x0+(i+.5)*(x1-x0)/n,y-.05,(z0+z1)/2),((x1-x0)/n/2-.012,.05,(z1-z0)/2),None,tn(col or '#c9a878',.05),d=PLANK) for i in range(n)]+[lbox(((x0+x1)/2,y-.18,z),((x1-x0)/2,.09,.08),None,OAK[1],d=WOOD) for z in np.linspace(z0+.2,z1-.2,4)]
def piles(X,Z_,y=0,deep=4.5): return [tube([(x,y-deep,z),(x,y-.1,z)],.13,7,OAK[1],d=WOOD) for x in X for z in Z_]
def e_lido():
    """bathing deck of the hotel: sun beds, parasols, three striped cabins, a pier with steps into the water"""
    seed(1520);o=deck(-7,7,-1.5,8.5)+deck(-1.4,1.4,8.5,16.)+piles((-6.6,-2.2,2.2,6.6),(1.5,5,8.2))+piles((-1.2,1.2),(12,15.7))
    for i,x in enumerate((-5.9,-4.1,4.1,5.9)): o+=lounger(x,6.2,0,0,[NAVY,CORAL][i//2])
    for x in(-5.0,5.0): o+=parasol(x,5.2,0,1.55,NAVY if x<0 else CORAL)+[lathe([(0,.0),(.16,0),(.03,.05),(.03,.42),(.24,.44),(0,.46)],10,WHITE,(x,0,6.4))]
    for i,c in enumerate((NAVY,CORAL,'#3f8f7a')):
        x=-5.7+i*1.75;q=[lbox((s*.72,1.0,0),(.03,1.0,.70),None,WHITE,d=PLANK) for s in(1,-1)]+[lbox((0,1.0,-.70),(.72,1.0,.03),None,WHITE,d=PLANK),box((0,.95,.70),(.70,.95,.03),.01,col=c,d=PLANK),orb((.45,1.0,.76),.04,GOLD,6,m=.9)]+[lbox((-.6+.3*j,1.0,.735),(.07,.95,.012),None,WHITE,d=PLANK) for j in range(5)]+groof(1.5,1.46,.62,2.0,c,.18,.03,False)+[gable(.75,.72,2.0,.6,WHITE,s) for s in(1,-1)];o+=[m.tf((x,0,-.5)) for m in q]
    o+=[tube([(s*1.3,.0,z),(s*1.3,1.0,z)],.05,6,WHITE,d=WOOD) for s in(1,-1) for z in(8.6,11,13.4,15.8)]+[tube([(s*1.3,.95-.14*np.sin(np.pi*((z-8.6)%2.4)/2.4),z) for z in np.linspace(8.6,15.79,19)],.022,5,ROPE,d=CLOTH) for s in(1,-1)]+[tube([(s*.4,-1.6,16.2),(s*.4,.8,16.2),(s*.4,.8,15.7)],.035,6,STEEL,m=.8) for s in(1,-1)]+[lbox((0,-.3*i-.1,16.2),(.4,.03,.09),None,OAK[2],d=PLANK) for i in range(5)]
    o+=lamp2(6.6,8.0,0,2.5)+lamp2(-6.6,8.0,0,2.5)+urn(-6.5,.9,0,1,2)+urn(6.5,-1.0,0,1,2)+[tube([(x,0,.4),(x,1.3,.4)],.04,5,OAK[1],d=WOOD) for x in(1.2,5.6)]+[tube([(1.2,1.25,.4),(3.4,1.12,.4),(5.6,1.25,.4)],.012,4,ROPE)]
    for i,x in enumerate((1.9,2.9,3.9,4.9)): o.append(sheet(lambda u,v:[x+(u-.5)*.7,1.18-.75*v,.4+.03*np.sin(u*6+i)*v],5,4,[WHITE,NAVY,CORAL,WHITE][i],True,d=CLOTH,w=.10))
    return join(o)
def e_pool():
    """raised pool with mosaic rim, sun beds, two pavilions with curtains and a wall of flowers"""
    seed(1530);o=[flat((0,-.25,0),(8.4,.51,6.2),'#c4b390')]
    R_=lambda t,k:(np.sign(np.cos(t))*(3.1+k)+np.cos(t)*1.7,np.sin(t)*(2.6+k))
    T=np.linspace(0,6.283,41)[:-1];o+=[tube([(R_(t,.18)[0],.42,R_(t,.18)[1]) for t in T],.20,6,TRIM,closed=True,d=STONE)]
    Pw=[(R_(t,0)[0],.46,R_(t,0)[1]) for t in T];o+=[Mesh([(0,.46,0)]+Pw,[[0,i%40+1+1 if i<39 else 1,i+1] for i in range(40)],np.tile([0,1.,0],(41,1)),rgb(POOL),e=.14)]+[tube([(R_(t,-.22)[0],.468,R_(t,-.22)[1]) for t in T],.05,4,'#9fe8f2',closed=True,e=.15)]
    for x in(-6.6,6.6):
        for z in(-1.9,1.5): o+=lounger(x,z,90 if x<0 else -90,.26,CORAL if z>0 else NAVY)
        o+=parasol(x,-.2,.26,1.35,CORAL)
    for s in(1,-1):
        q=[tube([(a*1.3,0,b*1.0),(a*1.3,2.5,b*1.0)],.055,6,WHITE,d=WOOD) for a in(1,-1) for b in(1,-1)]+[flat((0,2.55,0),(1.5,.07,1.2),WHITE,PLANK),box((0,.32,-.1),(1.1,.20,.72),.06,col=WHITE,d=CLOTH),box((0,.62,-.72),(1.1,.22,.12),.06,col=CORAL,d=CLOTH)]+[blob((x,.62,.0-.4),.2,c,(1,.7,.6),d=CLOTH) for x,c in((-.6,NAVY),(.0,WHITE),(.6,CORAL))]+[sheet(lambda u,v:[a*1.3+.10*np.sin(v*9+u*5)*(.3+v*.4)-a*.45*u,2.48-2.3*v,b*1.0+.05*np.sin(u*14)],5,7,'#fff7e8',True,d=CLOTH,w=.10) for a in(1,-1) for b in(1,-1)];o+=[m.tf((s*4.6,.26,-4.7)) for m in q]
        o+=urn(s*7.7,5.4,.26,1.15)+urn(s*7.7,-5.4,.26,1.15)
    o+=[hedge((0,.26,-5.6),(2.4,.75,.35))]+MR_.flowers((0,1.4,-5.2),.9,22)+lamp2(0,5.2,.26,2.6);return join(o)
def e_bistro():
    """shore restaurant: a white wooden pavilion with a kitchen, a stone oven and a deck over the water"""
    seed(1540);o=[];w,l=4.2,2.3
    o+=[wall((0,1.45,0),(w,1.45,l),'#d0c2a4',PLANK),flat((0,-.6,0),(w+.2,.75,l+.2),SAND,MASON)]+[lbox((s*w,1.45,q*l),(.12,1.5,.12),None,WHITE,d=WOOD) for s in(1,-1) for q in(1,-1)]
    # hipped roof of sea green tiles with a lantern
    f=lambda a,b,t:(a*(1-t*.78),2.95+1.9*t**.92,b*(1-t*.90));H=[]
    for ax,p,q in(('z',w+.9,l+.9),('x',l+.9,w+.9)):
        for s in(1,-1):
            def g(u,v,ax=ax,p=p,q=q,s=s): a=(u-.5)*2*p*s;x,z=(a,s*q) if ax=='z' else (s*q,-a);X,Y,Z=f(x,z,v);return [X,Y-.10*np.sin(np.pi*v),Z]
            m=sheet(g,15,8,'#2f8f8a',False,d=TILE);out=V(0,.5,s) if ax=='z' else V(s,.5,0);m=Mesh(m.v,m.f[:,::-1],-m.n,m.c,m.e,m.m,m.w,m.d,m.ao) if (m.n@out).mean()<0 else m;H.append(vary(m,.10))
    o+=H+[flat((0,2.90,0),(w+.86,.06,l+.86),WHITE,PLANK),flat((0,5.0,0),(1.1,.34,.45),WHITE,PLANK)]+[lbox((0,5.0,s*.47),(.9,.22,.01),None,GLOW,e=.7) for s in(1,-1)]+groof(2.2,.9,.5,5.34,'#2f8f8a',.2,.03,False)
    # open bar towards the water
    o+=[lbox((-1.1,1.55,l+.02),(2.4,.72,.02),None,'#4a3626',e=.0),lbox((-1.1,2.05,l-.1+.14),(2.3,.16,.01),None,GLOW,e=.7),box((-1.1,.98,l+.30),(2.7,.06,.36),.02,col='#a9784a',d=PLANK),flat((-1.1,.48,l+.14),(2.6,.48,.14),'#2f8f8a',PLANK)]+sum([jar((-3.1+.42*i,1.05,l+.10),.075,.26,pick(['#7fd8a8','#e08a5a','#ffe27a','#b04a5a']),.12) for i in range(10)],[])+[q.tf((2.6,.02,l+.03)) for q in fwin(1.0,2.1,1,False)]+[q.tf((0,0,0)) for q in awn(5.6,1.5,2.86,l+.10,NAVY,WHITE)]
    for s in(1,-1): o+=put(fwin(1.3,1.2,1,True,'#2f8f8a'),(s*(w+.03),1.05,0),90*s)
    for x in(-2.4,2.4): o+=put(fwin(1.2,1.1,1,True,'#2f8f8a'),(x,1.1,-l-.03),180)
    for i in range(4): x=-3.1+i*1.35;o+=[lathe([(0,.68),(.19,.68),(.19,.74),(0,.75)],10,CORAL,(x,0,l+1.15),d=CLOTH)]+[tube([(x+np.cos(a)*.2,0,l+1.15+np.sin(a)*.2),(x+np.cos(a)*.1,.68,l+1.15+np.sin(a)*.1)],.018,4,OAK[2],d=WOOD) for a in np.arange(3)*2.09]
    # deck over the lake
    D=11.4;o+=deck(-4.7,4.7,l+.0,D,0)+piles((-4.4,0,4.4),(6.0,8.6,11.0),0,5.)
    for x,z in((-3.0,6.0),(.2,6.6),(3.2,6.0),(-3.1,9.3),(.1,9.8),(3.2,9.3)): o+=cafe(x,z,0,3,0,[WHITE,'#f7e3da'][int(z)%2])
    for x in(-1.5,1.7): o+=parasol(x,7.9,0,1.6,NAVY)
    P=[(-4.6,3.6),(-4.6,7.4),(-4.6,D-.1),(0,D-.1),(4.6,D-.1),(4.6,7.4),(4.6,3.6)]
    for x,z in P: o+=[box((x,1.5,z),(.07,1.5,.07),.02,col=WHITE,d=WOOD)]
    for (a,b),(c,d_) in zip(P,P[1:]):
        o+=[tube([(a+(c-a)*t,.92-.0*t,b+(d_-b)*t) for t in(0,1)],.035,5,WHITE,d=WOOD),tube([(a+(c-a)*t,.45,b+(d_-b)*t) for t in(0,1)],.022,4,ROPE)];Q=[(a+(c-a)*t,2.92-.42*np.sin(np.pi*t),b+(d_-b)*t) for t in np.linspace(0,1,9)];o+=[tube(Q,.012,4,IRON)]+[orb(V(*Q[i])-V(0,.10,0),.075,'#ffd98a',6,e=.95) for i in(1,3,5,7)]
    # stone oven and wood on the land side, herbs, a rowing boat sign of the house
    o+=[flat((5.6,.45,-.6),(.95,.48,.85),SAND,MASON),lathe([(1.0,0),(.94,.42),(.62,.86),(0,1.02)],16,'#e8d9bd',(5.6,.93,-.6),d=PLASTR),lbox((5.6,1.18,.36),(.34,.20,.03),None,'#ff9a3c',e=.8),tube([(5.6,1.8,-.9),(5.6,3.0,-.9)],.15,8,'#d8c39a',d=STONE)]+[tube([(5.0+.2*i,.12+.16*j,.8),(5.0+.2*i,.12+.16*j,1.5)],.085,6,pick(OAK),d=BARK) for i in range(6) for j in range(2)]
    return join(o+urn(-4.8,2.9,0,1,2)+urn(4.8,-2.6,0,.9,2))
# ---------------------------------------------------------------- the founder's villa: the rooms, porch and tower of the old house in a nobler dress
def villa():
    """18 x 13 m; front is +z. The porch, the terrace over it, the door and the tower keep their places"""
    seed(1550);o=[];hw,hl=5.6,5.9;H,L=hw+.15,hl+.15;E=8.2
    o+=[wall((0,2.05,0),(hw,2.05,hl),VSN,MASON,.04,cell=1.7),wall((0,.24,0),(hw+.2,.26,hl+.2),WARM[1],STONE),wall((0,(4.1+E)/2,0),(H,(E-4.1)/2,L),VST,PLASTR)]+cornice(hw,hl,4.1,TRIM)+cornice(H,L,E,TRIM,1.4)+quoins(H,L,4.35,E-.15,.1)
    # low roof of clay tiles with deep eaves and a belvedere on top
    def hip(w,l,y,h,top,ov=.95,col=CORAL,c=(0,0)):
        q=[]
        for ax,p,r in(('z',w+ov,l+ov),('x',l+ov,w+ov)):
            for s in(1,-1):
                def g(u,v,ax=ax,p=p,r=r,s=s): a=(u-.5)*2*p*s;x,z=(a,s*r) if ax=='z' else (s*r,-a);k=1-v*(1-top);return [c[0]+x*k,y+h*v-.20*np.sin(np.pi*v),c[1]+z*k]
                m=sheet(g,17,10,col,False,d=TILE);out=V(0,.5,s) if ax=='z' else V(s,.5,0);q.append(vary(Mesh(m.v,m.f[:,::-1],-m.n,m.c,m.e,m.m,m.w,m.d,m.ao) if (m.n@out).mean()<0 else m,.12))
        return q+[flat((c[0],y-.05,c[1]),(w+ov-.04,.07,l+ov-.04),'#a9784a',PLANK)]+[beam((c[0]+x*(w+ov)*top,y+h+.02,c[1]+z*(l+ov)*top),(c[0]+x*(w+ov),y+.04,c[1]+z*(l+ov)),.09,[CORAL]) for x in(1,-1) for z in(1,-1)]
    o+=hip(H,L,E+.30,2.7,.30)+[lbox((s*(H+.45),E+.12,z),(.45,.08,.07),None,OAK[1],d=WOOD) for s in(1,-1) for z in np.linspace(-L,L,13)]+[lbox((x,E+.12,s*(L+.45)),(.07,.08,.45),None,OAK[1],d=WOOD) for s in(1,-1) for x in np.linspace(-H,H,12)]
    b=E+2.95;o+=[wall((0,b+.85,0),(1.95,1.0,2.0),VST,PLASTR)]+cornice(1.95,2.0,b+1.75,TRIM,.8)+hip(1.95,2.0,b+1.95,1.15,.05,.5)+[lathe([(.10,0),(.16,.2),(.05,.5),(0,1.4)],8,GOLD,(0,b+3.05,0),m=.9)]
    for a in range(4): o+=put([m for x in(-.85,.85) for m in[q.tf((x,b+.38,(2.03 if a%2==0 else 1.98))) for q in fwin(.8,.95,3,False)]],(0,0,0),a*90)
    # porch: stone columns, terrace with a balustrade, steps
    P=hl+3.1;o+=[flat((0,.12,hl+1.7),(4.5,.13,1.75),TRIM)]+[flat((0,-.02-.12*j,P+.35+.34*j),(1.9+.25*j,.11,.42),TRIM) for j in range(2)]
    for x in(-4.1,-1.7,1.7,4.1): o+=[lathe([(0,.22),(.38,.22),(.38,.40),(.27,.52),(.24,3.1),(.35,3.32),(.38,3.56),(0,3.56)],16,TRIM,(x,0,P-.1),d=STONE)]
    o+=[flat((0,3.72,hl+1.75),(4.75,.17,1.95),TRIM)]+[tube([(x+(2.4 if abs(x)>2 else 3.4)*0+np.cos(a)*r+m_,3.05+np.sin(a)*.5,P-.1) for a in np.linspace(np.pi,0,9)],.09,5,TRIM,d=STONE) for x,r,m_ in((0,1.42,0),(0,.92,2.9),(0,.92,-2.9))]
    o+=baluster_row((-4.55,P+.40),(4.55,P+.40),3.88,.78)+baluster_row((-4.55,hl+.4),(-4.55,P+.40),3.88,.78)+baluster_row((4.55,hl+.4),(4.55,P+.40),3.88,.78)
    for x in(-4.55,4.55): o+=urn(x,P+.40,4.80,.85,2)
    o+=[q.tf((0,.25,hl+.04)) for q in adoor(1.9,2.35,'#2c5a96')]+[q.tf((x,.9,hl+.04)) for x in(-3.5,3.5) for q in fwin(1.35,1.75,3)]+[q.tf((0,4.0,L+.04)) for q in fwin(1.7,2.35,3,False)]+[q.tf((x,4.35,L+.04)) for x in(-3.6,3.6) for q in fwin(1.15,2.0,1,True,NAVY)]+[m.tf((x,2.95,P-.5),None,1.6) for m in[lantern()] for x in(-2.9,2.9)]+shell((0,7.35,L+.10),.42)
    for s in(1,-1):
        for z in(-3.9,0,3.9):
            if s<0 and z>3: continue
            o+=put(fwin(1.05,1.9,1,True,NAVY),(s*(H+.03),4.9,z),90*s)
            if s>0 and z<-3 or s<0 and z>3: o+=put(fwin(1.15,1.6,3),(s*(hw+.03),1.0,z),90*s)
    for x in(-3.4,0,3.4): o+=put(fwin(1.05,1.9,1,True,NAVY),(x,4.9,-L-.03),180)+put(fwin(1.2,1.7,3),(x,.95,-hl-.03),180)
    # round tower with the open lantern room
    T_=(-6.6,3.6);R=2.3;o+=[lathe([(R*1.10,0),(R*1.10,.4),(R,.55),(R,4.1),(R+.10,4.15),(R+.10,4.45),(R-.04,4.5),(R-.04,11.2)],28,VST,(T_[0],0,T_[1]),d=PLASTR)]+[lathe([(R-.02,y),(R+.16,y+.06),(R+.16,y+.24),(R-.02,y+.30)],28,TRIM,(T_[0],0,T_[1]),d=STONE) for y in(4.05,7.7,11.0)]
    for y,h in((1.2,1.5),(5.0,1.7),(8.4,1.6)):
        for a in(-150,-95,-35,20): q=rot('y',a);o+=[m.tf(V(T_[0],y,T_[1])+q@V(0,0,R+(.0 if y<4 else -.03)),q) for m in fwin(.72,h,3)]
    y=11.3;o+=[lathe([(2.5,y),(2.8,y+.1),(2.8,y+.32),(2.4,y+.38)],28,TRIM,(T_[0],0,T_[1]),d=STONE)]+[lathe([(.17,y+.3),(.13,y+.5),(.12,y+2.4),(.19,y+2.6)],9,TRIM,(T_[0]+np.cos(a)*1.95,0,T_[1]+np.sin(a)*1.95),d=STONE) for a in np.linspace(0,6.283,8,endpoint=False)]+[tube(MR_.circ(2.1,y+1.0,29,T_)[:-1],.05,6,GOLD,closed=True,m=.9)]+[q.tf((T_[0],y+.5,T_[1])) for q in[gem(2.0,.50,7,'#7fe0ff',.5,e=.95),MR_.rim(.72,.035,GOLD,1.0),MR_.rim(.90,.025,GOLD,.75)]]+cone(2.2,3.0,y+2.6,BLUE,T_,.5,26,True)
    # winter garden of glass on the east, with a palm inside
    gx,gz,gw,gl=7.35,1.7,1.75,3.2;o+=[flat((gx,.30,gz),(gw+.08,.34,gl+.08),SAND,MASON)]
    for z in np.linspace(-gl,gl,7): o+=[lbox((gx+gw,2.0,gz+z),(.05,1.45,.05),None,WHITE,d=WOOD),beam((gx+gw,3.45,gz+z),(gx-gw+.2,4.35,gz+z),.045,[WHITE])]
    for z in(-gl,gl): o+=[lbox((gx-gw+q*gw*2/3,2.0+.25*(1-q/3),gz+z),(.05,1.45+.25*(1-q/3),.05),None,WHITE,d=WOOD) for q in range(1,3)]+[lbox((gx,y_,gz+z),(gw,.05,.05),None,WHITE,d=WOOD) for y_ in(1.6,3.42)]+[lbox((gx,2.05,gz+z),(gw,1.42,.012),None,GLASS,e=.22)]
    o+=[lbox((gx+gw,y_,gz),(.05,.05,gl),None,WHITE,d=WOOD) for y_ in(1.6,3.45)]+[lbox((gx+gw,2.05,gz),(.012,1.42,gl),None,GLASS,e=.22),up(sheet(lambda u,v:[gx+gw-(2*gw-.2)*u,3.46+.90*u,gz-gl+2*gl*v],3,3,GLASS,True,e=.20))]+bush((gx+.9,1.0,gz+1.6),.6,6)+bush((gx+.9,1.0,gz-1.4),.6,6)+MR_.flowers((gx+1.0,1.3,gz),1.0,18)
    # low west wing with a roof garden under a pergola
    kx,kz,kw,kl=-6.95,-2.6,1.35,2.75;o+=[wall((kx,1.75,kz),(kw,1.75,kl),VSN,MASON,.04,cell=1.7)]+[m.tf((kx,0,kz)) for m in cornice(kw,kl,3.5,TRIM)]+put(fwin(1.1,1.6,3),(kx-kw-.03,1.0,kz+1.3),-90)+put(fwin(1.1,1.6,3),(kx-kw-.03,1.0,kz-1.3),-90)+put(fwin(1.1,1.6,3),(kx,1.0,kz-kl-.03),180)
    o+=baluster_row((kx-kw+.1,kz-kl+.1),(kx-kw+.1,kz+kl-.1),3.7,.72)+baluster_row((kx-kw+.1,kz-kl+.1),(kx+kw,kz-kl+.1),3.7,.72)+[post(kx+x,kz+z,2.5,.07).tf((0,3.7,0)) for x in(-1.0,1.0) for z in(-2.2,0,2.2)]+[lbox((kx,6.25,kz+z),(1.5,.06,.05),None,OAK[1],d=WOOD) for z in np.linspace(-2.6,2.6,9)]+sum([bush((kx+U(-1.2,1.2),6.35,kz+U(-2.4,2.4)),.42,3) for _ in range(7)],[])
    # chimneys, ivy, clipped green
    o+=[flat((x,E+2.2,z),(.42,1.5,.36),STUC,PLASTR) for x,z in((2.8,-3.2),(-2.9,-1.6))]+[flat((x,E+3.75,z),(.54,.10,.48),TRIM) for x,z in((2.8,-3.2),(-2.9,-1.6))]+[lathe([(.13,0),(.10,.36),(0,.36)],8,CORAL,(x+q,E+3.85,z),d=STONE) for x,z in((2.8,-3.2),(-2.9,-1.6)) for q in(-.18,.18)]
    for i in range(130): t=U()**1.2;a=U(0,1);o.append(blob((5.72+U(0,.12),t*6.2,-5.4+a*2.0*(1-t*.5)),U(.11,.24),pick(LEAF_+['#8fcf5f']),(.5,1,1),w=.1))
    for s in(1,-1): o+=[hedge((s*3.6,0,P+1.15),(1.35,.28,.30))]+cypress(s*5.55,P+.1,0,3.4)+MR_.flowers((s*3.6,.58,P+1.15),.9,18)+urn(s*2.5,P+1.1,0,.9)
    for x,z in((2.4,-6.4),(-2.4,-6.4),(6.2,-3.6)): o+=bush((x,.25,z),.5,7)+MR_.flowers((x,.7,z),.45,9)
    return join(o)
ESTATE={k:v for k,v in list(globals().items()) if callable(v) and k[:2]=='e_' and getattr(v,'__module__','')==__name__}
ALL_={**ESTATE,'home':villa}
def make(k):
    np.random.seed(1)
    try: m=ALL_[k]()
    except Exception:
        import traceback;print('FAIL',k,traceback.format_exc()[-900:],flush=True);return None
    s=float(np.ptp(m.v,0).max());bake_ao(m,12 if s>25 else 16,min(2.0,max(.25,s*.25)),.75,None);m.ao=.32+.68*m.ao;return m
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    ks=sys.argv[1].split(',') if len(sys.argv)>1 else list(ALL_)
    with ProcessPoolExecutor(4) as ex: ms=dict(zip(ks,ex.map(make,ks)))
    for k,m in ms.items():
        if m is not None: print(k,len(m.f),m.v.min(0).round(1),m.v.max(0).round(1))
    if any(m is None for m in ms.values()): sys.exit(1)
    if len(sys.argv)<2:
        write_glb(OUT+'home.glb',{'home':ms.pop('home')})
        for k in list(ms):
            if len(ms[k].f)>5000: ms[k+'_lo']=trim(ms[k],2.05 if k=='e_hotel' else 1.25);print(k+'_lo',len(ms[k+'_lo'].f))
        write_glb(OUT+'estate.glb',ms);print('estate',len(ms),os.path.getsize(OUT+'estate.glb')//1024,'KB',os.path.getsize(OUT+'home.glb')//1024,'KB')
