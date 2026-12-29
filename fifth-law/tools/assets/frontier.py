"""Second expansion: stable and hitching rail, woven paths, fishing, lake floor, road encounters, garden, festival, glassworks, and the tools townspeople work with.
frontier.glb holds the things of the world, ship.glb the founder's airship cabin and dock. usage: frontier.py [name,name]"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from extras import *
import extras as X
LEA='#6b3d22';RED='#c0395a';NAVY='#26427f';WHITE='#fff4e0';PINK='#ff8fc0';MINT='#7fe0c0'
def orb(c,r,col,n=16,sq=(1,1,1),**k): return ball_(c,r,col,n,sq,**k)
def rod_(a,b,w,col,n=8,**k): return tube([a,(V(*a)+V(*b))/2,b],w,n,col,**k)
def cloth_(fn,nu,nv,col,**k): return sheet(fn,nu,nv,col,True,d=CLOTH,**k)
def stripes(m,ax,w,c1,c2): k=(np.floor(m.v[:,ax]/w)%2)[:,None];m.c=rgb(c1)*(1-k)+rgb(c2)*k;return m
def sway(m,y0=0.,k=.6): m.w=np.clip((m.v[:,1]-y0)*k,0,1);return m
# ---------------------------------------------------------------- horses
def stable():
    seed(401);o=[];W,Z,H=3.6,2.6,2.7
    o+=[lathe([(0,0),(6.1,0),(6.1,.10),(5.8,.14),(0,.14)],8,WARM[1],d=STONE)] if 0 else [box((0,.04,0),(W+.35,.08,Z+.5),.03,col=WARM[1],d=STONE)]
    for x in(-W,0,W):
        for z in(-Z,Z): o+=[box((x,H/2,z),(.15,H/2,.15),.04,col=pick(OAK),d=WOOD),box((x,.14,z),(.24,.14,.24),.04,col=pick(WARM),d=STONE)]
        o+=[beam((x,H,-Z),(x,H,Z),.12,OAK)]
        for s in(1,-1): o.append(beam((x,H-.75,s*Z),(x,H-.05,s*(Z-.7)),.07,OAK))
    for z in(-Z,Z): o.append(beam((-W,H,z),(W,H,z),.13,OAK))
    for i in range(18): x=-W+(i+.5)*.4;o.append(box((x,1.32,-Z),(.19,1.25,.045),.012,col=pick(OAK,.10),d=PLANK))
    for s in(-1,0,1):
        for i in range(9 if s else 6): z=-Z+.28+i*.5;o.append(box((s*W,.72 if not s else .82,z),(.045,.62 if not s else .74,.22),.012,col=pick(OAK,.10),d=PLANK))
        o.append(beam((s*W,1.40 if not s else 1.62,-Z),(s*W,1.40 if not s else 1.62,Z if s else .5),.08,OAK))
    o+=[q.tf((0,0,0),rot('y',90)) for q in groof(2*Z,2*W,1.55,H+.05,BLUE,.55,.12)]
    for s in(1,-1):
        o+=[box((s*W/2,.62,-Z+.42),(1.35,.10,.30),.03,col=pick(OAK),d=WOOD),box((s*W/2,.84,-Z+.70),(1.35,.16,.05),.02,col=pick(OAK),d=WOOD)]
        for i in range(46): a=V(s*W/2+U(-1.25,1.25),.76,-Z+.42+U(-.2,.2));o.append(tube([a,a+V(U(-.16,.16),U(.10,.26),U(-.14,.14)),a+V(U(-.3,.3),U(.02,.22),U(-.2,.2))],.012,3,pick(['#e6c264','#d2a748','#f0d88a'])))
        for i in range(60): a=V(s*W/2+U(-1.6,1.6),.13,U(-2.2,2.4));o.append(tube([a,a+V(U(-.25,.25),.03,U(-.25,.25))],.011,3,pick(['#e0bb5c','#caa044'])))
        o+=[m.tf((s*W/2,H-.10,Z+.12),None,.9) for m in [lantern()]]
    o+=[m.tf((0,H+.42,Z+.62)) for m in [horseshoe(.34)]]
    return join(o)
def horseshoe(r=.3,col=GOLD): a=np.linspace(-2.45,2.45,26);return join([tube([(np.sin(t)*r,-np.cos(t)*r*1.12,0) for t in a+np.pi],[r*.16*(1-.25*abs(t)/2.45) for t in a],7,col,m=1.)]+[orb((np.sin(t+np.pi)*r,-np.cos(t+np.pi)*r*1.12,r*.13),r*.045,'#5a3a1a',8) for t in np.linspace(-2,2,6)])
def rail():
    seed(402);o=[beam((s*1.5,0,0),(s*1.5,1.16,0),.09,OAK) for s in(1,-1)]+[beam((-1.75,1.02,0),(1.75,1.02,0),.07,OAK)]+[orb((s*1.5,1.24,0),.10,GOLD,12,m=.9) for s in(1,-1)]
    o+=[tube([(x+np.cos(a)*.09,1.0+np.sin(a)*.12,np.sin(a*2)*.02) for a in np.linspace(0,6.283,12,endpoint=False)],.018,5,'#c9a46a',closed=True) for x in(-.7,.6)]
    o+=[box((0,.30,.62),(.85,.045,.26),.02,col=OAK[0],d=PLANK)]+[box((0,.42,.62+s*.28),(.92,.17,.04),.02,col=pick(OAK),d=PLANK) for s in(1,-1)]+[box((s*.90,.42,.62),(.04,.17,.30),.02,col=pick(OAK),d=PLANK) for s in(1,-1)]+[box((s*.7,.13,.62),(.07,.13,.30),.02,col=pick(OAK),d=WOOD) for s in(1,-1)]+[box((0,.49,.62),(.84,.02,.24),.005,col='#58b8e8',e=.12)]
    return join(o)
def hay(): 
    seed(403);o=[box((0,.34,0),(.62,.34,.42),.07,col='#dcb552',d=CLOTH)]+[tube([(x,.0,.43),(x,.69,.43),(x,.69,-.43),(x,0,-.43)],.016,4,'#a8794a') for x in(-.3,.3)]
    for i in range(80): a=norm(np.random.default_rng(i).normal(size=(1,3)))[0]*V(1,.6,1);p=V(0,.34,0)+np.clip(a*2,-1,1)*V(.62,.34,.42);o.append(tube([p,p+a*.10+V(0,U(-.05,.06),0)],.011,3,pick(['#e6c264','#caa044','#f0d88a'])))
    return join(o)
# ---------------------------------------------------------------- woven paths: one step, 1.6 long on z, walkable top at y = 0
def w_earth():
    seed(410);o=[]
    for i in range(3):
        for j in range(3): o.append(lbox((-.62+.62*i+U(-.02,.02),-.11+U(-.012,.012),-.54+.54*j),(.295+U(-.015,.015),.11,.255),rot('y',U(-3,3)),tn(WARM[(i+j)%3],.08),d=STONE))
    for s in(1,-1):
        o+=[lbox((s*.98,-.06+U(-.02,.02),-.4+.8*j),(.10,.17,.38),None,tn(WARM[1],.08),d=STONE) for j in range(2)]
        for j in range(9): p=V(s*(1.02+U(-.05,.06)),.10+U(-.03,.03),U(-.75,.75));o.append(sheet(lambda u,v,p=p,a=U(0,6.28):p+V(np.sin(a)*(u-.5)*.13+np.cos(a)*v*.12,-.10*v*v+.04*v,np.cos(a)*(u-.5)*.13-np.sin(a)*v*.12),3,3,pick(['#5da544','#79bd55','#4a8f3e']),True))
    m=rock_(411,(.85,.34,.72),500,.4,False);o.append(m.tf((0,-.42,0)));o+=[q.tf((0,-.55,0),rot('x',180)) for q in crystal_cluster(4,.55,.09,['#ffb45a','#ffd88a'],12,.3,.55)];return join(o)
def w_air():
    seed(412);o=[]
    for i in range(15): a=i*2.4;r=.86*np.sqrt((i+.5)/15);o.append(orb((np.cos(a)*r*1.1,-.27+U(-.04,.04),np.sin(a)*r*.92),U(.27,.38),pick(['#ffffff','#eef6ff','#dbeaff'],.02),12,(1,.72,1),e=.18))
    o+=[lathe([(0,-.03),(.72,-.03),(.80,-.015),(.72,0),(0,0)],26,'#f6fbff',e=.35),hoop(.80,.018,GOLD,-.005),hoop(.52,.012,'#9fdcff',.004,e=.8)];return join(o)
def w_water():
    seed(413);top=sheet(lambda u,v:[(u-.5)*1.96,.10*abs((u-.5)*2)**4,(v-.5)*1.66],13,3,'#a9e6ff',True,e=.16);o=[top]
    for s in(1,-1): o+=[tube([(s*(1.0+.02*np.sin(j)),.12+.03*np.sin(j*2.1),-.83+j*.166*1.0) for j in range(11)],[.075+.02*np.sin(j*1.7) for j in range(11)],7,'#e6faff',e=.25)]+[gem(U(.18,.5),.055,5,'#c9f2ff',.75,e=.25).tf((s*U(.55,1.0),-.03,U(-.75,.75)),rot('x',180)) for _ in range(6)]
    for i in range(9): x=U(-.7,.7);o.append(tube([(x,.012,U(-.8,-.1)),(x+U(-.15,.15),.014,U(0,.8))],.008,3,'#ffffff',e=.5))
    o.append(box((0,-.08,0),(.93,.06,.82),.03,col='#6cc4ee',e=.10));return join(o)
def w_fire():
    seed(414);o=[]
    P=[(-.55,-.45),(.05,-.52),(.60,-.40),(-.62,.12),(-.02,.05),(.55,.18),(-.45,.60),(.12,.58),(.66,.66)]
    for i,(x,z) in enumerate(P): n=6;a0=U(0,1);v=[(x+np.cos(a0+k/n*6.283)*U(.26,.34),0,z+np.sin(a0+k/n*6.283)*U(.24,.31)) for k in range(n)];c=(x,.015,z);V_=np.array([c]+v+[(p[0],-.16,p[2]) for p in v]);F=[[0,1+(k+1)%n,1+k] for k in range(n)]+[q for k in range(n) for q in([1+k,1+(k+1)%n,n+1+(k+1)%n],[1+k,n+1+(k+1)%n,n+1+k])];m=Mesh(V_[np.array(F)].reshape(-1,3),np.arange(len(F)*3).reshape(-1,3),None,rgb('#4a2430')*U(.9,1.3),m=.3);o.append(m)
    o+=[box((0,-.12,0),(.94,.05,.80),.03,col='#ff7a24',e=.95)]+[tube([(s*.98,-.02+.02*np.sin(j*2),-.8+j*.2) for j in range(9)],.05,6,'#3a1a20') for s in(1,-1)]+[gem(U(.12,.26),.05,5,'#ff9a3c',.5,e=.9).tf((s*.98,.0,U(-.7,.7)),rot('z',-s*U(5,25))) for s in(1,-1) for _ in range(3)];return join(o)
def w_leg(): return join([lathe([(0,0),(.20,0),(.17,.03),(.115,.07),(.095,.5),(.115,.90),(.19,.96),(.24,1.),(0,1.)],10,'#efe4cc',d=STONE)])
def w_post(): return join([lathe([(0,-.5),(.16,-.5),(.10,-.1),(.13,0),(.07,.1),(.055,.75),(.10,.82),(.03,.9),(0,.9)],10,'#f2ede2',d=STONE),gem(.42,.11,6,'#ffffff',.55,e=.9).tf((0,.92,0)),hoop(.12,.018,GOLD,.84)])
def w_dome():
    """the pavilion that grows inside a closed loop"""
    seed(415);o=[lathe([(0,0),(2.9,0),(2.9,.14),(2.6,.18),(2.6,.32),(0,.32)],30,WARM[2],d=STONE),hoop(2.45,.03,GOLD,.33),hoop(1.2,.025,GOLD,.33)]
    for i in range(6):
        a=i/6*6.2832+.52;c=V(np.cos(a)*2.3,.32,np.sin(a)*2.3);o+=[lathe([(.22,0),(.24,.06),(.15,.16),(.12,2.5),(.20,2.66),(.22,2.76),(0,2.76)],12,'#f7efe0',c,d=STONE),*[m.tf(c+V(0,1.2+.4*j,0)) for j in(0,1) for m in [hoop(.135,.014,GOLD)]]]
        b=i/6*6.2832+1.047+.52;o.append(tube(curve([(np.cos(a)*2.3,3.0,np.sin(a)*2.3),(np.cos((a+b)/2)*2.15,3.32,np.sin((a+b)/2)*2.15),(np.cos(b)*2.3,3.0,np.sin(b)*2.3)],10),.055,6,GOLD,m=.9))
        t=curve([(np.cos(a)*2.45,3.05,np.sin(a)*2.45),(np.cos(a)*1.9,4.0,np.sin(a)*1.9),(np.cos(a)*.7,4.7,np.sin(a)*.7),(0,5.1,0)],12);o.append(tube(t,.05,6,GOLD,m=.9))
    d_=up(lathe([(2.40,3.02),(2.05,3.72),(1.45,4.30),(.7,4.72),(.0,4.98)],30,'#ffffff',e=.35));o+=[d_,gem(.8,.2,6,'#ffffff',.6,e=.95).tf((0,5.0,0)),hoop(2.36,.06,GOLD,3.02)]
    o+=[box((np.cos(a)*1.6,.62,np.sin(a)*1.6),(.55,.06,.20),.03,rot('y',90-np.degrees(a)),OAK[2],d=WOOD) for a in(1.05,3.14,5.23)]+[box((np.cos(a)*1.6,.45,np.sin(a)*1.6),(.40,.13,.12),.03,rot('y',90-np.degrees(a)),WARM[1],d=STONE) for a in(1.05,3.14,5.23)];return join(o)
# ---------------------------------------------------------------- water
def pier():
    seed(420);o=[]
    for i in range(26): o.append(box((U(-.03,.03),.0,-5.0+i*.40),(1.15+U(-.04,.05),.05,.185),.015,rot('y',U(-1.5,1.5)),pick(OAK,.12),d=PLANK))
    for z in(-4.6,-1.6,1.4,4.6):
        for s in(1,-1): o+=[tube([(s*1.12,-5.5,z),(s*1.12,.0,z),(s*1.12,.62 if z in(-4.6,4.6) else .16,z)],.11,8,pick(OAK),d=WOOD),orb((s*1.12,.64 if z in(-4.6,4.6) else .18,z),.12,pick(OAK),8)]
    o+=[beam((s*.95,-.12,-5.1),(s*.95,-.12,5.2),.08,OAK) for s in(1,-1)]+[m.tf((1.12,.92,4.6),None,1.) for m in [lantern()]]+[m.tf((-.78,.05,4.2),None,.75) for m in [bucket()]];return join(o)
def bucket(): return join([lathe([(0,0),(.17,0),(.22,.36),(.19,.36),(.15,.06),(0,.06)],16,OAK[1],d=PLANK),hoop(.185,.012,STEEL_,.10),hoop(.21,.012,STEEL_,.28),lathe([(0,.27),(.185,.27)],16,'#5ec2ee',e=.1),tube([(np.cos(a)*.21,.36+np.sin(a)*.20,0) for a in np.linspace(0,np.pi,10)],.010,5,STEEL_,m=.8)])
STEEL_='#b8c4d6'
def fish_(L_,h,w,c0,c1,c2,fins=1.,glow=0.,tail=1.,eye=.09):
    """swims along +z; vertices sway more toward the tail"""
    n=17;N=12;P=np.linspace(0,1,n);R_=np.sin(np.pi*np.clip(P*.93+.05,0,1)**.72)**.85;o=[]
    b=sheet(lambda u,v:[np.sin(v*6.2832)*w*R_[int(round(u*(n-1)))],np.cos(v*6.2832)*h*R_[int(round(u*(n-1)))]*(1.05 if np.cos(v*6.2832)>0 else .92),L_*(.5-u)],n,N+1,c0,False);
    if np.mean(np.sum(b.n*(b.v*V(1,1,0)),1))<0: b.f=b.f[:,::-1];b.n=-b.n
    y=np.clip(b.v[:,1]/h*.5+.5,0,1)[:,None];b.c=rgb(c1)*(1-y)+rgb(c0)*y;b.c*=1+.10*np.sin(b.v[:,2:3]/L_*70)*np.sin(b.v[:,1:2]/h*9);b.e=np.full(len(b.v),glow*.35);o.append(b)
    f=lambda fn,a=7,c=5,g_=glow:(lambda m:(setattr(m,'e',np.full(len(m.v),g_*.8)),m)[1])(sheet(fn,a,c,c2,True))
    z=-L_*.47
    o.append(f(lambda u,v:[.0,(u-.5)*2*h*1.25*tail*(.25+.95*v)*(1-.0),z-L_*.30*tail*v*(.45+.75*abs((u-.5)*2)**1.3)+.02*L_],9,6))
    o.append(f(lambda u,v:[0,h*.80*np.sin(np.pi*np.clip(.12+u*.80,0,1))+v*h*.85*fins*np.sin(np.pi*(u*.8+.12))**.6,L_*(.24-.52*u)-v*L_*.10],9,4));o.append(f(lambda u,v:[0,-h*.72*np.sin(np.pi*np.clip(.2+u*.6,0,1))-v*h*.55*fins,L_*(-.06-.24*u)-v*L_*.09],6,4))
    for s in(1,-1): o.append(f(lambda u,v:[s*(w*.80+v*w*1.5*fins),-h*.22-v*h*.35+(u-.5)*h*.55*(.4+v),L_*(.17-v*.17)],5,5));o+= [orb((s*w*.56,h*.20,L_*.355),eye*h*2.4,'#fff7e0',12,(.45,1,1)),orb((s*w*.72,h*.20,L_*.360),eye*h*1.5,'#15101c',10,(.45,1,1)),orb((s*w*.84,h*.27,L_*.372),eye*h*.45,'#ffffff',8,e=.6)]
    m=join(o);m.w=np.clip(.5-m.v[:,2]/L_,0,1)**1.6*.55;return m
def fish_slim(): return fish_(.62,.085,.045,'#6f93b8','#f1f6fb','#8fb4d8')
def fish_round(): return fish_(.46,.155,.070,'#ffb347','#fff0cc','#ff8a3c',1.2)
def fish_long(): return fish_(1.05,.070,.050,'#4f8f6a','#e6f0c0','#7fc48a',.7,0,.8,.11)
def fish_moon(): return join([fish_(1.15,.24,.11,'#3b4d9c','#dfe6ff','#a9c4ff',1.7,.9,1.35)]+[orb((s*.105,.06-.05*j,.12-.17*j),.022,'#fff2b8',8,(.5,1,1),e=1.) for s in(1,-1) for j in range(3)])
def fish_king(): 
    m=fish_(1.5,.25,.14,'#e0a030','#fff0c0','#ff6a3c',1.6,.6,1.4);o=[m]
    for i in range(5): a=(i-2)*.35;q=gem(.16-.02*abs(i-2),.022,5,'#ffe9a0',.5,e=.7).tf((0,.21,.47),rot('x',12)@rot('z',np.degrees(a)*.55));o.append(q)
    for s in(1,-1): o.append(tube(curve([(s*.05,-.05,.70),(s*.16,-.10,.80),(s*.26,-.02,.62),(s*.36,-.10,.45)],12),np.linspace(.012,.003,12),5,'#ffd46a',e=.5))
    return join(o)
def fish_storm(): return join([fish_(1.3,.17,.10,'#5a4a9e','#cfe8ff','#7fe0ff',1.5,1.,1.2)]+[gem(.20,.028,4,'#bff0ff',.6,e=1.).tf((0,.15,.30-.18*j),rot('x',-35)) for j in range(4)])
def rod():
    P=[(0,-.16,0),(0,.4,0),(0,1.0,.02),(0,1.75,.10),(0,2.3,.24)];return join([tube(curve(P,18),np.linspace(.019,.004,18),7,'#8a5a30',d=WOOD),lathe([(.022,-.17),(.026,-.12),(.024,.02),(.018,.10)],10,'#e9d3a8',d=CLOTH),lathe([(0,0),(.045,0),(.045,.05),(0,.05)],14,GOLD,m=1.).tf((.02,.13,.05),rot('z',90)),orb((.09,.13,.05),.014,RED,8)]+[hoop(.014,.003,GOLD).tf(p) for p in((0,.7,.02),(0,1.25,.055),(0,1.8,.12),(0,2.28,.236))])
def bobber(): return join([orb((0,.02,0),.075,WHITE,14),stripes(lathe([(.0755,.02),(.066,.058),(.04,.085),(0,.097)],14,RED),0,9,RED,RED),rod_((0,.08,0),(0,.20,0),.010,GOLD,m=1.),orb((0,.21,0),.018,'#ff6f61',8,e=.7)])
def kelp():
    seed(424);o=[]
    for i in range(6):
        a=i*2.4;r=.14*np.sqrt(i);l=U(2.0,3.4);x,z=np.cos(a)*r,np.sin(a)*r;f=U(0,6);c=pick(['#3f8f5a','#57a86a','#2f7a58']);S_=lambda u:V(x+.22*np.sin(u*4+f)*u,u*l,z+.18*np.cos(u*3.4+f)*u);o.append(tube([S_(u) for u in np.linspace(0,1,14)],np.linspace(.022,.006,14),4,c))
        for j in range(17): u=.06+j*.054;p=S_(u);b=j*2.4+f;d=V(np.cos(b),.55,np.sin(b));sd=V(-np.sin(b),0,np.cos(b));o.append(sheet(lambda s,t:p+d*s*.62*(1.1-u*.5)+sd*(t-.5)*.19*np.sin(np.pi*min(1,s*.9+.12))+V(0,-.10*s*s,0),6,3,c*U(.9,1.25),True,e=.06))
    return sway(join(o),.1,.32)
def coral(c0,c1,sd):
    seed(sd);o=[]
    def br(p,d,l,r,k):
        q=p+d*l;o.append(tube(curve([p,p+d*l*.5+V(U(-.05,.05),0,U(-.05,.05)),q],6),np.linspace(r,r*.7,6),6,mix(rgb(c0),rgb(c1),k/3)))
        if k==3: o.append(orb(q,r*.95,c1,8,e=.45));return
        for i in range(3): a=i*2.09+U(0,1.2);br(q,norm((d+V(np.cos(a),U(.1,.6),np.sin(a))*.75)[None])[0],l*U(.65,.85),r*.70,k+1)
    br(V(0,-.05,0),V(0,1,0),.32,.085,0);o.append(rock_(sd,(.42,.16,.38),260,.3,False));return join(o)
def coral_a(): return coral('#e0567a','#ffb3c8',425)
def coral_b(): return coral('#5a6ad8','#9ff0ff',427)
def clam():
    o=[]
    for s,a in((1,0),(-1,-62)):
        def f(u,v): q=(u-.5)*2.5;r=.52*v*(1+.045*np.cos(q*9));return [np.sin(q)*r,.20*np.sin(np.pi*min(v*.62,1))*(1+.15*np.cos(q*9)),np.cos(q)*r-.24]
        m=sheet(f,31,9,'#f2d8e6',True);m.c=np.where((m.n[:,1]<0)[:,None],rgb('#fff2f8'),rgb('#c98fb4')+(rgb('#f4dcea')-rgb('#c98fb4'))*np.clip(np.linalg.norm(m.v-V(0,0,-.24),axis=1)/.55,0,1)[:,None]);o.append(m.tf((0,0,0),rot('z',180)) if s==1 else m.tf(V(0,.02,-.24),rot('x',-52)).tf((0,0,.0)) )
    return join(o+[orb((0,.05,.02),.125,'#fdf6ff',18,e=.35)])
def chest():
    seed(429);o=[box((0,.24,0),(.52,.24,.34),.03,col=OAK[0],d=PLANK)];o+=[up(sheet(lambda u,v:[(u-.5)*1.04,.48+np.sin(v*np.pi)*.335,np.cos(v*np.pi)*.335],3,15,OAK[1],True,d=PLANK))]+[Mesh([(s*.52,.48,0)]+[(s*.52,.48+np.sin(a)*.335,np.cos(a)*.335) for a in np.linspace(0,np.pi,13)],[[0,i+1,i+2][::s] for i in range(12)],np.tile([s,0,0.],(14,1)),rgb(OAK[1]),d=PLANK) for s in(1,-1)]
    for x in(-.40,0,.40): o+=[tube([(x,.0,.355),(x,.48,.355)]+[(x,.48+np.sin(a)*.355,np.cos(a)*.355) for a in np.linspace(.2,2.95,10)]+[(x,.0,-.355)],.032,5,GOLD,m=.9)]
    return join(o+[box((0,.46,.37),(.10,.12,.03),.02,col=GOLD,m=1.),gem(.12,.04,6,'#7fe0ff',.5,e=.9).tf((0,.40,.41),rot('x',0)),box((0,.48,.0),(.535,.03,.355),.01,col=GOLD,m=.8)])
def ruin():
    seed(431);o=ringstones(1.35,0,.0,1,.1)[:0]
    for i,a in enumerate(np.linspace(0,np.pi,13)):
        if i in(4,5): continue
        o.append(lbox((np.cos(a)*1.7,1.9+np.sin(a)*1.7,U(-.04,.04)),(.32,.21,.34),rot('z',np.degrees(a)+U(-4,4)),pick(['#b8c4b0','#a7b8a8','#c8d0bc']),d=STONE))
    for s in(1,-1):
        for j in range(4): o.append(lbox((s*1.7+U(-.05,.05),.22+.47*j,U(-.05,.05)),(.34,.225,.36),rot('y',U(-6,6)),pick(['#b8c4b0','#a7b8a8','#c8d0bc']),d=STONE))
    o+=[lbox((.6,.18,.9),(.32,.21,.34),euler(12,30,20),'#a7b8a8',d=STONE),lbox((-.5,.14,1.1),(.30,.2,.3),euler(-14,70,8),'#b8c4b0',d=STONE)]+[orb((np.cos(a)*1.7,1.9+np.sin(a)*1.7,.38),.07,'#7fe8ff',8,e=.9) for a in(.4,1.1,2.4,2.9)];return join(o)
# ---------------------------------------------------------------- road encounters
def wheel(r=.55):
    A=np.linspace(0,6.2832,24,endpoint=False);return join([tube([(0,np.sin(a)*r,np.cos(a)*r) for a in A],.055,7,OAK[0],closed=True,d=WOOD),tube([(0,np.sin(a)*(r+.045),np.cos(a)*(r+.045)) for a in A],.022,5,STEEL_,closed=True,m=.8),orb((0,0,0),.12,OAK[2],12),orb((.09,0,0),.05,GOLD,10,m=1.)]+[beam((0,0,0),(0,np.sin(a)*r*.96,np.cos(a)*r*.96),.032,OAK) for a in np.linspace(0,6.2832,8,endpoint=False)])
def cart():
    seed(440);o=[box((0,.72,0),(.72,.05,1.25),.02,col=OAK[1],d=PLANK)]+[box((s*.74,.98,0),(.035,.24,1.25),.015,col=pick(OAK),d=PLANK) for s in(1,-1)]+[box((0,.98,-1.25),(.72,.24,.035),.015,col=pick(OAK),d=PLANK)]
    for s in(1,-1): o+=[wheel().tf((s*.92,.57,-.35)),beam((s*.42,.70,1.1),(s*.40,.85,2.9),.05,OAK)]
    o.append(beam((-.95,.57,-.35),(.95,.57,-.35),.05,OAK))
    for i in range(4): a=(i%2-.5)*.62;o+=crate((a,.78,-.75+.72*(i//2)),.27,20+i)
    o+=[orb((x,1.02+.10*(i%2),.85+U(-.1,.1)),.17,pick(['#ff9a3c','#ffb347']),12,(1,.82,1)) for i,x in enumerate((-.45,-.1,.25,.5))]
    A=np.linspace(-1.25,1.25,5);o+=[tube([(np.cos(a)*.74,1.2+np.sin(a)*.95,z) for a in np.linspace(0,np.pi,12)],.028,5,OAK[2],d=WOOD) for z in(-1.2,-.4)]+[stripes(cloth_(lambda u,v:[np.cos(u*np.pi)*.77,1.2+np.sin(u*np.pi)*(.99-.03*np.sin(v*np.pi)),-1.28+v*.96],15,7,'#f4ead6'),2,.32,'#f4ead6','#3f6fb8')]
    return join(o)
def skylantern():
    m=lathe([(.24,0),(.36,.18),(.40,.42),(.33,.68),(.14,.80),(0,.81)],20,'#ffcf7a',e=.75);m.c*=(.72+.5*np.clip(1-m.v[:,1:2]/.8,0,1));o=[m,hoop(.25,.014,'#a5562a',.0),orb((0,.06,0),.06,'#fff2b0',10,e=1.)]+[tube([(np.cos(a)*.245,0,np.sin(a)*.245),(np.cos(a)*.37,.18,np.sin(a)*.37),(np.cos(a)*.41,.42,np.sin(a)*.41),(np.cos(a)*.335,.68,np.sin(a)*.335),(np.cos(a)*.14,.805,np.sin(a)*.14)],.010,4,'#a5562a') for a in np.linspace(0,6.283,8,endpoint=False)];return join(o+[tube([(0,-.02,0),(0,-.3,0)],.008,4,RED),orb((0,-.32,0),.035,GOLD,8)])
def riddle():
    """carved stone face that speaks in riddles"""
    seed(441);b=union([ell((0,1.0,0),(.82,1.12,.62)),rbox((0,.25,0),(.95,.30,.78),.12)],.18);f=[ell((s*.30,1.32,.58),(.17,.10,.14)) for s in(1,-1)]
    S_=b.cut(union(f,0),.05).u(cap((0,1.38,.58),(0,1.02,.72),.075,.12),.06).u(cap((-.36,1.54,.50),(-.08,1.48,.63),.07),.05).u(cap((.36,1.54,.50),(.08,1.48,.63),.07),.05).cut(cap((-.24,.72,.66),(.24,.72,.66),.045),.04);m=sculpt(S_,(-1.1,-.02,-.95),(1.1,2.3,1.0),.05,2600,WARM[1],d=ROCK);vary(m,.12)
    o=[m]+[orb((s*.30,1.32,.52),.075,'#8fe8ff',10,e=1.) for s in(1,-1)]+[blob((U(-.7,.7),1.95-abs(U(-.3,.3)),U(-.3,.3)),U(.10,.2),pick(['#5da544','#79bd55']),(1.4,.5,1.3)) for _ in range(16)]
    return join(o+[q.tf((.62,.1,.62),None,.6) for q in crystal_cluster(4,.8,.13,['#8fe8ff','#b9a6ff'],44,.3,.5)])
def meteor():
    m=rock_(442,(.75,.62,.7),900,.55,False);k=np.clip(fbm(m.v,2.6,3,8)*3.2+.15,0,1)[:,None]**2;m.c=rgb('#33242c')*(1-k)+rgb('#ff8a2a')*k;m.e=k[:,0]*.95;return join([m.tf((0,.35,0))]+[q.tf((0,.65,0)) for q in crystal_cluster(6,.8,.13,['#ffe08a','#ffb0e0','#9fe8ff'],45,.35,.7)])
def easel():
    seed(443);o=[beam((s*.42,0,.12),(s*.10,1.75,-.05),.035,OAK) for s in(1,-1)]+[beam((0,0,-.65),(0,1.65,-.08),.035,OAK),beam((-.45,.82,.14),(.45,.82,.14),.04,OAK),box((0,1.26,.07),(.46,.36,.025),.01,rot('x',-6),WHITE,d=CLOTH)]
    P=sheet(lambda u,v:[(u-.5)*.82,1.26+(v-.5)*.62,.105-(v-.5)*.065],25,17,'#ffffff');y=(P.v[:,1]-.95)/.62;h=.42+.12*np.sin(P.v[:,0]*9)+.06*np.sin(P.v[:,0]*23);P.c=np.where((y<h)[:,None],rgb('#5fa84a')+(rgb('#2f7a58')-rgb('#5fa84a'))*np.clip(h-y,0,1)[:,None]*2,rgb('#ffd9a0')*(1-y[:,None])+rgb('#6fb4ee')*y[:,None]);s=np.hypot(P.v[:,0]-.18,P.v[:,1]-1.38);P.c=np.where((s<.075)[:,None],rgb('#fff3b0'),P.c);o.append(P)
    return join(o+[lathe([(0,0),(.17,0),(.17,.018),(0,.018)],16,OAK[2],(.38,.87,.24),d=WOOD)]+[orb((.38+np.cos(a)*.10,.90,.24+np.sin(a)*.10),.028,c,8) for a,c in zip(np.linspace(0,5.5,6),(RED,'#ffb347','#ffe27a','#5fa84a','#4a8fe0','#9a6ad8'))])
def mystbox(): 
    o=[box((0,.34,0),(.34,.34,.34),.05,col='#5a3f9e',d=PLANK),box((0,.72,0),(.38,.07,.38),.04,col='#7a5cc8',d=PLANK)]+[box((0,.36,0),(.36,.36,.07),.02,col=GOLD,m=.9),box((0,.36,0),(.07,.36,.36),.02,col=GOLD,m=.9)]
    q=tube([(np.sin(a)*.085*(1 if a<3.6 else 0),.42-np.cos(a)*.085,.365) for a in np.linspace(2.2,6.2,12)],.020,6,'#fff2b8',e=.9);return join(o+[tube(curve([(-.09,.46,.375),(-.05,.55,.38),(.07,.53,.38),(.07,.44,.38),(.0,.39,.38),(.0,.32,.38)],16),.022,6,'#fff2b8',e=.95),orb((0,.25,.38),.028,'#fff2b8',8,e=.95),star_((0,.93,0),.16)])
def star_(c,r,col='#ffe27a',e=.9): 
    v=[(np.sin(i*np.pi/5)*r*(1 if i%2==0 else .45),np.cos(i*np.pi/5)*r*(1 if i%2==0 else .45),0) for i in range(10)];P=np.array(v+[(0,0,r*.28),(0,0,-r*.28)]);F=[[10,(i+1)%10,i] for i in range(10)]+[[11,i,(i+1)%10] for i in range(10)];return Mesh(P[np.array(F)].reshape(-1,3),np.arange(60).reshape(-1,3),None,rgb(col),e=e).tf(c)
def singstone(): 
    seed(444);m=sculpt(ell((0,.75,0),(.42,.95,.36)).cut(ball((0,1.05,.0),.0001),.01).cut(cap((0,1.12,-.6),(0,1.12,.6),.15),.04),(-.6,-.05,-.6),(.6,1.85,.6),.045,1200,'#cfd4e6',d=ROCK);return join([vary(m,.10),hoop(.165,.020,'#ffffff',.34,(0,1.12),True,20,e=.95),hoop(.165,.020,'#ffffff',-.34,(0,1.12),True,20,e=.95)]+[tube([(np.cos(a)*.40,.42+.06*np.sin(a*4),np.sin(a)*.345) for a in np.linspace(0,6.283,30,endpoint=False)],.014,4,'#ffffff',closed=True,e=.9)])
def aircrate():
    seed(445);b=lathe([(.10,1.35),(.42,1.72),(.62,2.18),(.56,2.68),(.30,2.98),(0,3.06)],24,WHITE,d=CLOTH);a=np.arctan2(b.v[:,0],b.v[:,2]);b.c=np.where((np.floor(a/6.2832*8)%2==0)[:,None],rgb('#ff8f6a'),rgb('#fff2d8'));return join([b,*crate((0,.0,0),.36,3)]+[rod_((np.cos(t)*.34,.72,np.sin(t)*.34),(np.cos(t)*.13,1.38,np.sin(t)*.13),.012,'#c9a46a',4) for t in np.linspace(.78,7.06,4,endpoint=False)]+[hoop(.12,.02,GOLD,1.36)])
def lonedoor():
    seed(446);o=[m for m in adoor(1.3,1.9,'#7a4ac0')];o+=[lathe([(0,0),(1.7,0),(1.7,.08),(1.4,.12),(0,.12)],26,WARM[0],d=STONE)]+[orb((np.cos(a)*.95,1.95+np.sin(a)*.95,.1),.05,'#ffe27a',8,e=1.) for a in np.linspace(.2,2.94,7)]+[m.tf((s*1.25,.32,.4),None,1.2) for s in(1,-1) for m in [lantern()]];return join(o)
def kite():
    P=[(0,.75),(.55,.15),(0,-.75),(-.55,.15)];o=[];C=[RED,'#ffb347','#4a8fe0','#ffe27a']
    for i in range(4): a,b=P[i],P[(i+1)%4];v=np.array([(0,.15,.05),(*a,0),(*b,0)]);m=Mesh(np.vstack([v,v]),[[0,1,2],[3,5,4]],None,rgb(C[i]),d=CLOTH);o.append(m)
    o+=[rod_((0,.75,.01),(0,-.75,.01),.012,OAK[2],5),rod_((-.55,.15,.01),(.55,.15,.01),.012,OAK[2],5)]+[tube([(.07*np.sin(u*9),-.75-u*1.5,.06*np.cos(u*7)) for u in np.linspace(0,1,14)],.008,3,WHITE)]
    for j in range(4): y=-1.0-.33*j;x=.07*np.sin((-.75-y)/1.5*-9);o+=[sheet(lambda u,v,s=s:[x+s*u*.13,y+(v-.5)*.12*u,0],3,3,C[j],True,d=CLOTH) for s in(1,-1)]
    m=join(o);m.w=np.clip(-m.v[:,1]*.4,0,.8);return m
def whale():
    """gentle giant of the high air, 14 m long, swims along +z"""
    S_=union([ell((0,0,1.2),(1.75,1.5,4.0)),chain([(0,.1,-1.5),(0,.35,-4.0),(0,.65,-6.0)],[1.15,.60,.26],.5),ell((0,-.35,3.4),(1.35,.95,1.9))],.6);m=sculpt(S_,(-2.4,-2.2,-6.8),(2.4,2.2,6.0),.14,4200,'#5f86c9');m.paint(lambda v,n,c:c*(1-(q:=np.clip(-n[:,1:2]*1.3+.1-(v[:,1:2]+.2)*.6,0,1)))+rgb('#f2f6ff')*q);g_=np.random.default_rng(3);o=[m]
    for i in range(60): a=g_.uniform(-1.2,1.2);z=g_.uniform(-3.2,4.2);r=np.sqrt(max(0,1-((z-1.2)/4.05)**2)) if z>-1.5 else .28+(z+3.2)*.13;o.append(orb((np.sin(a)*1.76*r,np.cos(a)*1.51*r,z),g_.uniform(.05,.13),'#cfe8ff',8,(1,.35,1),e=.7))
    for s in(1,-1):
        o+=[orb((s*1.42,-.18,3.5),.13,'#1a1430',12),orb((s*1.50,-.13,3.58),.045,'#ffffff',8,e=.6)];f=sheet(lambda u,v:[s*(1.3+2.9*v),-.55-.9*v+.35*v*v*1.2,1.9-1.5*v-(u-.5)*1.5*(1-.55*v)*np.sin(np.pi*min(1,.62+v*.38))],7,9,'#4f76ba',True);f.w=f.uv[:,1].tolist()*1 if 0 else np.clip((np.abs(f.v[:,0])-1.3)/2.9,0,1);o.append(f)
        t=sheet(lambda u,v:[s*2.3*v,.70+.15*v,-6.0-1.0*v**1.5-(u-.5)*1.4*(1-.6*v)],6,7,'#4f76ba',True);t.w=np.full(len(t.v),.6);o.append(t)
    o+=[tube([(np.sin(a)*1.25*k,-.72-.10*k-abs(np.cos(a))*.5,3.4+np.cos(a)*1.75) for a in np.linspace(-1.35,1.35,16)],.022,4,'#c3d2ec') for k in(.55,.75,.95)];return join(o)
def bottle(): return join([lathe([(0,0),(.11,0),(.125,.03),(.12,.24),(.045,.33),(.045,.42),(.055,.43),(.03,.44)],16,'#9fe6d8',e=.12),lathe([(0,.40),(.036,.40),(.040,.50),(0,.50)],10,'#b98a58'),tube([(0,.05,0),(0,.28,0)],.055,10,'#f4e4bc',e=.25),hoop(.058,.010,RED,.17)])
def fairyring():
    seed(447);o=[]
    for i in range(14): a=i/14*6.283+U(-.1,.1);r=1.5+U(-.1,.1);h=U(.18,.42);c=V(np.cos(a)*r,0,np.sin(a)*r);k=pick(['#ff7ab8','#7fd0ff','#b98cff','#ffd46a']);o+=[lathe([(.035,0),(.028,h*.8),(.02,h)],8,WHITE,c),lathe([(0,h*.80),(.13*h/.3,h*.82),(.12*h/.3,h*1.0),(.07*h/.3,h*1.22),(0,h*1.28)],12,k,c,e=.5)]+[orb(c+V(np.cos(b)*.07*h/.3,h*1.12,np.sin(b)*.07*h/.3),.014,'#ffffff',8,e=.6) for b in(0,2.1,4.2)]
    return join(o)
def scarecrow():
    seed(448);o=[beam((0,0,0),(0,1.85,0),.05,OAK),beam((-.8,1.35,0),(.8,1.35,0),.04,OAK),orb((0,1.82,0),.24,'#e6c07a',16,(1,1.05,.95),d=CLOTH),lathe([(.42,1.96),(.44,1.98),(.22,2.02),(.17,2.30),(0,2.36)],18,'#8a5a30',d=CLOTH),hoop(.215,.025,RED,2.04)]+[orb((s*.085,1.86,.21),.032,'#2a1810',8) for s in(1,-1)]+[tube([(x,1.735-.035*np.cos(x*14),.222) for x in np.linspace(-.1,.1,7)],.009,4,'#7a3a20')]
    c=cloth_(lambda u,v:[np.sin(u*6.283)*(.20+.16*v),1.52-.85*v+.03*np.sin(u*40)*v,np.cos(u*6.283)*(.15+.13*v)],25,6,'#4a7fc0');o.append(c)
    for s in(1,-1): o.append(cloth_(lambda u,v:[s*(.12+.60*v),1.36+np.cos(u*6.283)*.09,np.sin(u*6.283)*.085],13,4,'#5a8fd0'));o+=[tube([(s*.72,1.35,0),(s*(.88+.03*j),1.35+(j-2)*.05,(j%3-1)*.04)],.012,3,'#e6c264') for j in range(5)]
    return join(o)
# ---------------------------------------------------------------- garden
def bed(): 
    seed(450);o=[box((0,.16,0),(1.25,.14,.70),.03,col='#4a3020',d=0)]+[box((s*1.30,.16,0),(.07,.17,.80),.03,col=pick(OAK),d=WOOD) for s in(1,-1)]+[box((0,.16,s*.76),(1.36,.17,.07),.03,col=pick(OAK),d=WOOD) for s in(1,-1)]
    for i in range(3): o.append(tube([(-1.18,.29,-.42+.42*i),(0,.33,-.42+.42*i+U(-.02,.02)),(1.18,.29,-.42+.42*i)],.10,7,'#5a3a26'))
    o+=[blob((U(-1.1,1.1),.32,U(-.6,.6)),U(.02,.05),'#6d4a32') for _ in range(24)];return join(o)
def leaf_(p,a,l,w,c,rise=.6,droop=.5): d=V(np.cos(a),0,np.sin(a));sd=V(-np.sin(a),0,np.cos(a));p=V(*p);return sheet(lambda u,v:p+d*l*u+sd*(v-.5)*w*np.sin(np.pi*min(1,u*.88+.12))**.8+V(0,l*(rise*u-droop*u*u)-.3*w*abs(v-.5)*0,0),6,3,c,True)
def sprout(): return sway(join([rod_((0,0,0),(0,.13,0),.010,'#6fae45',5)]+[leaf_((0,.12,0),a,.14,.08,c) for a,c in((.3,'#7cc04c'),(3.4,'#6fae45'))]),0,.9)
def pl_sun(): 
    o=[tube([(0,0,0),(.02,.45,0),(0,.95,.05)],.022,6,'#5a9a3c')]+[leaf_((0,.18+.17*i,0),i*2.4,.34,.20,pick(['#4f9a3a','#66b048']),.35,.45) for i in range(5)];f=[]
    for k,(n,r,c) in enumerate(((16,.27,'#ffc93c'),(13,.21,'#ffb02e'))):
        for i in range(n): a=i/n*6.283+k*.2;d=V(np.cos(a),np.sin(a),0);s_=V(-np.sin(a),np.cos(a),0);f.append(sheet(lambda u,v:d*(.08+r*u*.8)+s_*(v-.5)*.085*np.sin(np.pi*min(1,u*.85+.15))+V(0,0,.02+.02*k-.05*u*u),5,3,c,True,e=.10))
    f.append(orb((0,0,.03),.105,'#6b3d1a',14,(1,1,.4)));return sway(join(o+[m.tf((0,.98,.07),rot('x',-18)) for m in f]),0,.35)
def pl_pumpkin():
    m=lathe([(0,.0),(.16,.01),(.25,.09),(.27,.17),(.22,.27),(.10,.31),(0,.29)],32,'#ff8a2a');a=np.arctan2(m.v[:,0],m.v[:,2]);k=1-.10*(np.cos(a*8)*-1+1)/2;m.v[:,0]*=k;m.v[:,2]*=k;m.c=m.c*(.70+.38*(np.cos(a*8)*.5+.5))[:,None];return join([m,tube([(0,.28,0),(.01,.37,0),(.05,.42,.01)],[.032,.022,.016],6,'#5a8a3c')]+[leaf_((.12*np.cos(q),.05,.12*np.sin(q)),q,.34,.28,pick(['#4f9a3a','#66b048']),.5,.6) for q in(.6,2.2,3.9,5.3)]+[tube([(np.cos(q)*.12,.30,np.sin(q)*.12),(np.cos(q+.6)*.3,.34,np.sin(q+.6)*.3),(np.cos(q+1)*.42,.12,np.sin(q+1)*.42)],.010,4,'#6fae45') for q in(1.2,4.4)])
def pl_berry():
    o=[tube([(0,0,0),(.02,.25,.01),(0,.45,0)],.022,5,'#6b4a2a')]+[orb((np.cos(i*2.4)*.17*np.sqrt(i/9),.34+.24*np.sin(i*1.7)*.6,np.sin(i*2.4)*.17*np.sqrt(i/9)),U(.12,.17),pick(['#3f8a4a','#52a055','#357a45']),10,(1,.9,1)) for i in range(12)]
    return join(o+[orb((np.cos(i*2.4)*.27*np.cos((i%5-2)*.3),.36+(i%5-2)*.09,np.sin(i*2.4)*.27*np.cos((i%5-2)*.3)),.037,pick(['#8a4ae0','#b06aff']),8,e=.35) for i in range(18)])
def pl_lily():
    o=[tube([(0,0,0),(.03,.30,0),(.0,.62,.02)],.015,5,'#5a9a6a')]+[leaf_((0,.02,0),i*1.57,.42,.09,pick(['#3f8a6a','#57a88a']),.9,.6) for i in range(4)]
    for k,(n,l,c) in enumerate(((6,.24,'#bfe4ff'),(5,.17,'#ffffff'))):
        for i in range(n): a=i/n*6.283+k*.5;o.append(leaf_((0,.62,.02),a,l,.11,c,1.05-.2*k*-1,.55));o[-1].e[:]=.45
    return sway(join(o+[orb((0,.68,.02),.035,'#ffe27a',8,e=1.)]),0,.6)
def weed(): seed(455);return sway(join([leaf_((U(-.05,.05),0,U(-.05,.05)),i*2.4,U(.16,.28),.05,pick(['#8a9a3a','#a0a84a','#6f8a3a']),1.4,.8) for i in range(9)]+[orb((.08,.22,.02),.018,'#e6d06a',8),orb((-.07,.19,-.04),.016,'#e6d06a',8)]),0,.9)
# ---------------------------------------------------------------- festival and night market
def bunting():
    """8 m line of flags and lanterns between two dressed poles"""
    seed(460);o=[];C=[RED,'#ffb347','#4a8fe0','#ffe27a','#7fc48a','#b98cff'];L_=lambda x:3.3-.62*(1-(x/4)**2)
    for s in(1,-1): o+=[tube([(s*4,0,0),(s*4,1.7,0),(s*4,3.4,0)],[.085,.07,.055],8,OAK[2],d=WOOD),orb((s*4,3.5,0),.13,GOLD,12,m=.9),lathe([(0,0),(.32,0),(.26,.16),(0,.18)],10,WARM[1],(s*4,0,0),d=STONE),tube([(s*4+np.cos(a*6)*.085,.3+a*2.9,np.sin(a*6)*.085) for a in np.linspace(0,1,50)],.022,4,RED,d=CLOTH)]
    o.append(tube([(x,L_(x),0) for x in np.linspace(-4,4,33)],.014,4,WHITE))
    for i in range(17):
        x=-3.6+i*.45;y=L_(x)
        if i%4==2: o+=[lathe([(.05,-.34),(.13,-.29),(.17,-.18),(.13,-.07),(.05,-.02)],14,pick(['#ffcf7a','#ffb0a0','#bfe0ff']),(x,y,0),e=.85),hoop(.055,.010,GOLD,y-.02,(x,0),n=10),orb((x,y-.40,0),.02,RED,8)]
        else: v=np.array([(x-.15,y,0),(x+.15,y,0),(x,y-.36,.02)]);m=Mesh(np.vstack([v,v]),[[0,2,1],[3,4,5]],None,rgb(C[i%6]),d=CLOTH);m.w=np.array([0,0,.8]*2);o.append(m)
    return join(o)
def nightstall():
    seed(461);o=[box((0,.48,.55),(1.35,.46,.42),.04,col=pick(OAK),d=PLANK),box((0,.97,.55),(1.48,.045,.54),.02,col=OAK[2],d=WOOD)]+[tube([(s*1.42,0,z),(s*1.42,2.35,z)],.055,7,OAK[0],d=WOOD) for s in(1,-1) for z in(-.75,1.0)]
    for i in range(7): x0=-1.6+i*3.2/7;o.append(cloth_(lambda u,v:[x0+u*3.2/7,2.36+.55*np.sin(np.pi*np.clip(v*.80+.10,0,1))-.10*np.sin(u*np.pi)*(v>.9)*1-(.22*(v-.9)*10 if v>.9 else 0),-1.05+v*2.45],5,12,['#2a2350','#5a3f9e'][i%2]))
    o+=[star_((x,2.10-.05*(i%2),1.44),.10) for i,x in enumerate(np.linspace(-1.3,1.3,6))]+[m.tf((x,2.05,.9),None,.62) for x in(-.9,0,.9) for m in [skylantern()]]
    G_=[gem(.34,.10,6,c,.5,e=.8).tf((x,1.02,z)) for x,z,c in((-1.05,.45,'#7fe0ff'),(-.78,.68,'#ff9fd0'),(.15,.72,'#b99bff'))]+[lathe([(0,0),(.09,0),(.12,.08),(.05,.18),(.05,.25),(0,.25)],12,c,(x,1.01,z),e=.4) for x,z,c in((-.35,.42,'#ff8f6a'),(-.12,.52,'#7fe0c0'),(.92,.42,'#ffd46a'),(1.12,.62,'#a9c4ff'))]
    return join(o+G_+[m.tf((.52,1.01,.52),rot('y',25),.42) for m in [chest()]]+[cloth_(lambda u,v:[(u-.5)*2.9,.99-.62*v+.03*np.sin(u*30)*v,1.10+.02*np.sin(u*22)],31,5,'#4a3580')]+[tube([((u-.5)*2.9,.40,1.115) for u in np.linspace(0,1,12)],.018,4,GOLD,m=.9)])
def drum(): 
    o=[lathe([(0,0),(.34,0),(.40,.12),(.42,.35),(.40,.58),(.36,.68)],24,RED,d=PLANK),up(lathe([(0,.70),(.36,.70),(.37,.67)],24,'#f6e6c4',d=CLOTH)),hoop(.375,.028,GOLD,.68),hoop(.355,.028,GOLD,.02)];return join(o+[tube([(np.cos(a)*.38,.66,np.sin(a)*.38),(np.cos(a+.2)*.425,.35,np.sin(a+.2)*.425),(np.cos(a+.4)*.36,.04,np.sin(a+.4)*.36)],.011,4,WHITE) for a in np.linspace(0,6.283,12,endpoint=False)])
# ---------------------------------------------------------------- glassworks
def glassworks():
    seed(470);W,Z,H=3.4,2.8,2.9;o=[box((0,.07,.3),(W+.5,.09,Z+1.0),.03,col=WARM[1],d=STONE)]
    o+=[wall((0,H/2,-Z),(W,H/2,.18),WARM[0]),wall((-W,H/2,0),(.18,H/2,Z),CREAM,PLASTR),wall((W,H/2,0),(.18,H/2,Z),CREAM,PLASTR)]
    for s in(1,-1): o+=[m.tf((s*(W+.20),1.0,.2),rot('y',90*s)) for m in awin(1.0,1.0,AZURE)]+[box((s*W,H/2,Z),(.20,H/2,.20),.05,col=pick(OAK),d=WOOD)]
    o+=[beam((-W,H,Z),(W,H,Z),.15,OAK),beam((-W,H-.7,Z),(-W+.75,H-.05,Z),.09,OAK),beam((W,H-.7,Z),(W-.75,H-.05,Z),.09,OAK)]+groof(2*W,2*Z,2.0,H+.05,TEAL,.6,.18)
    # kiln: domed, with a glowing mouth and a tall chimney of coloured glass
    k=sculpt(ell((0,.9,0),(1.15,1.25,1.0)).cut(rbox((0,.86,.95),(.42,.36,.6),.12),.05).also(S(lambda p:-(p[:,1]-.05)),.02),(-1.3,0,-1.2),(1.3,2.3,1.2),.06,2200,'#c9714a',d=MASON);o+=[m.tf((-1.35,.14,-1.45)) for m in [vary(k,.1),box((0,.86,.45),(.40,.34,.05),.02,col='#ffb03c',e=1.),hoop(.52,.05,GOLD,1.0,(0,.88),True,24)]+[blob((U(-.3,.3),.60+U(0,.1),.58),.10,'#ff7a24',e=1.) for _ in range(7)]]
    o+=[lathe([(.42,1.9),(.36,3.0),(.32,5.6),(.42,5.7),(.42,5.95),(.30,5.95)],14,WARM[1],(-1.35,.1,-1.6),d=MASON)]+[hoop(.36-.02*i,.05,c,3.4+.6*i,(-1.35,-1.6),e=.6) for i,c in enumerate(('#ff8fc0','#7fe0ff','#ffe27a','#b99bff'))]
    o+=[box((1.35,.55,-1.2),(1.15,.06,.55),.03,col=OAK[2],d=WOOD)]+[box((1.35+s*.95,.30,-1.2+t*.4),(.07,.26,.07),.02,col=pick(OAK),d=WOOD) for s in(1,-1) for t in(1,-1)]
    for i in range(9): x=.45+i*.23;c=['#7fe0ff','#ff9fd0','#ffe27a','#b99bff','#7fe0c0'][i%5];h=U(.16,.36);o.append(lathe([(0,0),(.05,0),(.075,h*.35),(.035,h*.7),(.055,h),(.04,h)],12,c,(x,.61,-1.2+U(-.3,.3)),e=.45))
    for j in range(3):
        for i in range(8): o.append(orb((-.05+i*.40+.0,1.55+.5*j,-Z+.34),.085,['#7fe0ff','#ff9fd0','#ffe27a','#b99bff','#7fe0c0'][(i+j*2)%5],10,(1,1.2,1),e=.55))
        o.append(box((1.35,1.42+.5*j,-Z+.32),(1.65,.03,.16),.01,col=OAK[0],d=WOOD))
    return join(o+[m.tf((0,H+.75,Z+.68),None,1.4) for m in [star_((0,0,0),.30,'#8fe8ff')]])
def gblade(kind,col,e):
    t=np.linspace(0,1,28);L_=.76;X=0*t;Wd=.034*np.ones(28)
    if kind=='a': Wd=.034*(1-.25*t)
    if kind=='b': X=.10*t*t;Wd=.040*(1-.35*t)
    if kind=='c': X=.026*np.sin(t*14)*(1-t*.3);Wd=.033*(1-.2*t)
    if kind=='d': Wd=.030+.026*np.sin(np.pi*t)**2
    Wd=Wd*np.where(t>.84,np.sqrt(np.clip((1-t)/.16,0,1)),1);v=[];f=[]
    for i in range(28): y=.13+L_*t[i];v+=[(X[i]-Wd[i],y,0),(X[i],y,.012*(1-t[i]*.6)),(X[i]+Wd[i],y,0),(X[i],y,-.012*(1-t[i]*.6))]
    for i in range(27):
        for k in range(4): a,b=i*4+k,i*4+(k+1)%4;f+=[[a,b,b+4],[a,b+4,a+4]]
    q=np.array(v)[np.array(f)].reshape(-1,3);m=Mesh(q,np.arange(len(q)).reshape(-1,3),None,rgb(col),m=.15);y=(q[:,1]-.13)/L_;m.c=rgb(col)*(1-.45*y[:,None])+.45*y[:,None];m.e=.30+.25*y;return join([m,tube([(X[i],.15+(L_-.12)*t[i],0) for i in range(25)],np.linspace(.0085,.002,25),5,e,e=1.)]+[orb((X[i],.15+(L_-.12)*t[i],.012),.0055,'#ffffff',8,e=.9) for i in(5,11,16)])
GRIP=lambda c:[lathe([(.014,-.10),(.018,-.02),(.016,.10)],10,c,d=LEATHER_)]+[tube([(np.cos(a*22)*.0175,-.095+a*.185,np.sin(a*22)*.0175) for a in np.linspace(0,1,40)],.0028,4,GOLD,m=1.)]
LEATHER_=.625
def guard_a(): return join(GRIP('#3a2018')+[tube(curve([(0,.115,0),(s*.06,.115,0),(s*.12,.15,0),(s*.135,.20,0)],12),np.linspace(.016,.004,12),7,GOLD,m=1.) for s in(1,-1)]+[lathe([(0,.10),(.030,.10),(.030,.13),(0,.13)],12,GOLD,m=1.)])
def guard_b(): return join(GRIP('#26345f')+[gem(.14,.022,5,'#dfe9ff',.6,m=.6).tf((s*.014,.118,0),rot('z',-s*80)) for s in(1,-1)]+[gem(.09,.016,5,'#dfe9ff',.6,m=.6).tf((s*.014,.115,0),rot('z',-s*122)) for s in(1,-1)]+[orb((0,.118,0),.030,'#c9d4e6',12,m=.8)])
def guard_c(): return join(GRIP('#4a2a1c')+[hoop(.075,.009,GOLD,.118)]+[sheet(lambda u,v,s=s,k=k:[s*(.02+.13*u),.115+.05*np.sin(u*2.4)+(k-.5)*.03,(v-.5)*.05*np.sin(np.pi*min(1,u*.9+.1))],7,3,'#e9b24a' if k else '#ff9f7a',True,m=.6) for s in(1,-1) for k in(0,1)])
def core_(c,k): 
    b=dict(a=[gem(.052,.026,6,c,.5,e=1.).tf((0,-.105,0),rot('x',180)),gem(.030,.026,6,c,.7,e=1.).tf((0,-.107,0))],b=[orb((0,-.135,0),.030,c,16,e=1.)],c=[star_((0,-.140,0),.042,c,1.)],d=[orb((np.cos(a)*.016,-.132+.012*np.sin(a*2),np.sin(a)*.016),.017,c,10,e=1.) for a in(0,2.1,4.2)])[k];return join(b+[orb((0,.118,z),.013,c,10,e=1.) for z in(.024,-.024)]+[hoop(.020,.005,GOLD,-.098)])
# ---------------------------------------------------------------- tools of the trades (grip at the origin, along +y)
def handle(a,b,w=.016,c='#8a5a34'): return tube([(0,a,0),(0,(a+b)/2,0),(0,b,0)],w,8,c,d=WOOD)
def t_hammer(): return join([handle(-.10,.34,.017),box((0,.36,0),(.045,.05,.11),.012,col='#8f9bb0',m=.8),hoop(.022,.008,GOLD,.30)])
def t_needle(): return join([cloth_(lambda u,v:[(u-.5)*.34+.02*np.sin(v*6),.02-.30*v,.10+.04*np.sin(u*7+v*4)],11,9,NAVY),tube([(0,.02,.0),(.0,.02,.12)],.0035,4,'#dfe6f2',m=1.),tube([((u-.5)*.30,-.02,.115+.04*np.sin(u*7)) for u in np.linspace(0,1,14)],.005,4,GOLD,e=.2)])
def t_broom():
    seed(480);return join([handle(-.95,.55,.015),lathe([(.02,-.90),(.05,-.96),(.06,-1.0),(.03,-.94)],10,RED,d=CLOTH)]+[tube([(np.cos(i*2.4)*.03,-.95,np.sin(i*2.4)*.03),(np.cos(i*2.4)*.09*np.sqrt(i/50),-1.12,np.sin(i*2.4)*.05),(np.cos(i*2.4)*.17*np.sqrt(i/50)+U(-.02,.02),-1.32+U(-.02,.02),np.sin(i*2.4)*.07)],.009,4,pick(['#d9b25a','#c49a40','#e6c67a'])) for i in range(50)])
def t_pin(): return join([lathe([(.030,-.13),(.034,-.11),(.034,.11),(.030,.13)],14,'#c89a62',d=WOOD),lathe([(0,-.20),(.012,-.19),(.013,-.13)],8,'#8a5a34'),lathe([(.013,.13),(.012,.19),(0,.20)],8,'#8a5a34')]).tf((0,0,0),rot('z',90))
def t_wrench(): return join([box((0,.12,0),(.014,.17,.009),.006,col='#aab6c8',m=.9),tube([(np.cos(a)*.042,.335+np.sin(a)*.042,0) for a in np.linspace(2.3,7.1,12)],.014,6,'#aab6c8',m=.9),hoop(.028,.010,'#aab6c8',.0,(0,-.07),True,14,)])
def t_hoe(): return join([handle(-1.0,.50,.015),box((0,-1.02,.07),(.085,.012,.075),.005,rot('x',22),'#8f9bb0',m=.8),tube([(0,-.96,0),(0,-1.02,.02)],.016,6,'#8f9bb0',m=.8)])
def t_can(): return join([lathe([(0,-.34),(.10,-.34),(.115,-.31),(.105,-.12),(.085,-.10),(0,-.10)],18,'#5aa0c8',m=.4),tube(curve([(0,-.28,.09),(0,-.20,.20),(0,-.10,.29)],8),np.linspace(.022,.013,8),7,'#5aa0c8',m=.4),lathe([(0,0),(.035,0),(.045,.02),(0,.025)],12,GOLD,m=.8).tf((0,-.10,.29),rot('x',50)),tube([(0,-.11,-.085),(0,0,-.05),(0,.01,.03),(0,-.10,.08)],.012,6,GOLD,m=.9)])
def t_basket(): 
    o=[lathe([(0,-.34),(.14,-.34),(.19,-.18),(.18,-.18),(.13,-.32)],20,'#c9985a',d=CLOTH),hoop(.187,.016,'#a87840',-.18),tube([(np.cos(a)*.185,-.18+np.sin(a)*.19,0) for a in np.linspace(0,np.pi,14)],.013,6,'#a87840')];return join(o+[orb((np.cos(i*2.4)*.09*np.sqrt(i/6)*1.2,-.17+.03*(i%2),np.sin(i*2.4)*.09*np.sqrt(i/6)*1.2),.052,['#e0503c','#ffb347','#8fc048'][i%3],10) for i in range(7)])
def t_brush(): return join([handle(-.10,.17,.006,'#c9985a'),lathe([(.007,.17),(.012,.20),(.009,.235),(0,.26)],10,'#4a8fe0')])
def anvil():
    b=union([rbox((0,.78,0),(.13,.085,.30),.02),cap((0,.80,.26),(0,.83,.58),.085,.015),rbox((0,.62,0),(.075,.12,.13),.03),rbox((0,.50,0),(.15,.045,.20),.02)],.05);return join([sculpt(b,(-.3,.4,-.45),(.3,.95,.7),.02,900,'#6f7a90',m=.75),lathe([(0,0),(.27,0),(.25,.46),(0,.46)],16,OAK[0],d=BARK),box((.02,.875,-.02),(.022,.012,.20),.004,col='#ff9a3c',e=.95)])
def worktable():
    seed(482);return join([box((0,.80,0),(.62,.035,.36),.02,col=OAK[2],d=WOOD)]+[box((s*.52,.39,t*.27),(.045,.39,.045),.015,col=pick(OAK),d=WOOD) for s in(1,-1) for t in(1,-1)]+[orb((.02,.86,.02),.15,'#f6e2b8',18,(1.25,.38,1)),orb((-.40,.88,.10),.075,'#f0d8a4',14,(1,.7,1)),orb((-.42,.88,-.12),.075,'#f0d8a4',14,(1,.7,1)),*[m.tf((.42,.835,-.10),None,.45) for m in [bucket()]]])
# ---------------------------------------------------------------- the founder's airship
def shiproom():
    """bridge, saloon and winter garden in one long hull: x is width, the bow looks to +z"""
    seed(490);W,Z,H=3.2,9.0,2.9;o=[];Y=lambda x:0
    for i in range(16): x=-W+.2+i*.4;o+=[box((x,-.05,z0),(.195,.05,l),.012,col=pick(OAK,.12),d=PLANK) for z0,l in((-6.2+(i%3)*.6,2.8+(i%3)*.6),(0+(i%3)*.6,2.9),(6.1+(i%3)*.3,2.9-(i%3)*.3))]
    o.append(box((0,-.17,0),(W,.05,Z),.01,col='#3a2417',d=PLANK))
    sec=lambda u:(lambda a:(np.cos(a)*(W+.05)*(1+.10*np.sin(a)),1.05+np.sin(a)*(H-.95) if np.sin(a)>0 else 1.05+np.sin(a)*1.10))(u)
    hull=up(sheet(lambda u,v:[sec(-.72+u*(np.pi+1.44))[0],sec(-.72+u*(np.pi+1.44))[1],(v-.5)*2*Z],25,19,'#a9743f',False,d=PLANK),(0,-1,0))
    hull.n=normals(hull.v,hull.f);
    if np.mean(np.sum(hull.n*(hull.v-V(0,1.2,0))*V(1,1,0),1))>0: hull.f=hull.f[:,::-1];hull.n=-hull.n
    o.append(hull)
    for z in np.linspace(-Z,Z,10): A=np.linspace(-.72,np.pi+.72,20);o+=[tube([(sec(a)[0]*.985,1.05+(sec(a)[1]-1.05)*.985,z) for a in A],.09,7,OAK[0],d=WOOD),tube([(sec(a)[0]*.955,1.05+(sec(a)[1]-1.05)*.955,z) for a in A],.022,5,GOLD,m=.9)]
    for s in(1,-1):
        for z in(-7,-5,-1,1,5,7): 
            q=V(s*(W-.02),1.45,z);R_=rot('y',-90*s);o+=[disc(.46,(0,0,0),'#bfe6ff',.80).tf(q+V(-s*.04,0,0),R_),*[m.tf(q+V(-s*.06,0,0),R_) for m in [hoop(.49,.055,GOLD,0,z=True,n=26),rod_((-.46,0,.0),(.46,0,.0),.018,GOLD,5,m=.9),rod_((0,-.46,0),(0,.46,0),.018,GOLD,5,m=.9)]]]
        o.append(tube([(s*(W-.10),.52,z) for z in np.linspace(-Z,Z,9)],.045,6,GOLD,m=.9))
    # bulkheads with round openings
    for z in(-3.05,3.05):
        fr=[(np.cos(a)*1.05,1.12+np.sin(a)*1.25 if np.sin(a)>-.85 else 0.,z) for a in np.linspace(-1.02,np.pi+1.02,30)]
        for k in range(29): a,b=np.linspace(-1.02,np.pi+1.02,30)[k:k+2];p,q=V(*fr[k]),V(*fr[k+1]);a2,b2=[np.clip(t,-.72,np.pi+.72) for t in(a,b)];P,Q=V(*sec(a2),z),V(*sec(b2),z);v=np.array([p,q,Q,P]);n_=np.array([[0,0,1.]]*4);o+=[Mesh(v,[[0,1,2],[0,2,3]] if np.cross(q-p,Q-p)[2]>0 else [[0,2,1],[0,3,2]],n_,rgb('#c98f55'),d=PLANK),Mesh(v,[[0,2,1],[0,3,2]] if np.cross(q-p,Q-p)[2]>0 else [[0,1,2],[0,2,3]],-n_,rgb('#c98f55'),d=PLANK)]
        o.append(tube(fr,.085,8,GOLD,m=.9))
    # end walls: great bow window, stern panelling
    for e in(1,-1):
        A=np.linspace(-.72,np.pi+.72,30);c=V(0,1.1,e*Z);v=[c]+[V(*sec(a),e*Z) for a in A];F=[[0,i+1,i+2] for i in range(29)]+[[0,30,1]];n_=V(0,0,-e);F=F if np.cross(v[1]-c,v[2]-c)@n_>0 else [f[::-1] for f in F];o.append(Mesh(v,F,np.tile(n_,(31,1)),rgb('#bfe6ff' if e>0 else '#b9824a'),e=.75 if e>0 else 0,d=0 if e>0 else PLANK))
    for a in np.linspace(.0,np.pi,7): o.append(rod_((0,1.1,Z-.06),(sec(a)[0]*.98,1.05+(sec(a)[1]-1.05)*.98,Z-.06),.045,GOLD,6,m=.9))
    o+=[hoop(1.05,.05,GOLD,Z-.06,(0,1.1),True,30),box((0,.28,Z-.08),(W*.80,.30,.10),.03,col=OAK[0],d=WOOD)]
    o+=[box((0,.16,-Z+.02),(W*.92,.24,.06),.02,col=OAK[0],d=WOOD)]
    # bridge: wheel, chart table, compass
    wh=[hoop(.52,.045,OAK[0],0,z=True,n=30),hoop(.42,.018,GOLD,.0,z=True,n=26),orb((0,0,0),.11,GOLD,14,m=1.)]+[rod_((0,0,0),(np.cos(a)*.68,np.sin(a)*.68,0),.026,OAK[2],7,d=WOOD) for a in np.linspace(0,6.283,8,endpoint=False)]+[orb((np.cos(a)*.70,np.sin(a)*.70,0),.045,GOLD,10,m=.9) for a in np.linspace(0,6.283,8,endpoint=False)]
    o+=[m.tf((0,1.12,7.0)) for m in wh]+[lathe([(.0,0),(.34,0),(.30,.10),(.13,.22),(.11,.95),(.18,1.06),(0,1.08)],14,OAK[1],(0,0,7.10),d=WOOD),lathe([(0,0),(.30,0),(.26,.10),(.08,.2),(.07,.75),(.24,.85),(.24,.95),(0,.95)],16,OAK[1],(1.6,0,6.6),d=WOOD),ball_((1.6,1.05,6.6),.20,'#9fe0ff',16,e=.5),hoop(.23,.022,GOLD,1.02,(1.6,6.6))]
    o+=[box((-1.75,.78,5.6),(.60,.045,1.0),.02,col=OAK[2],d=WOOD),box((-1.75,.84,5.6),(.48,.008,.78),.003,rot('y',6),'#f3e4c0'),tube([(-1.95,.855,5.1),(-1.6,.855,5.5),(-1.8,.855,6.0)],.010,4,RED)]+[box((-1.75+s*.45,.38,5.6+t*.8),(.06,.38,.06),.02,col=pick(OAK),d=WOOD) for s in(1,-1) for t in(1,-1)]
    # saloon: sofa, rug, fire bowl, shelves
    o+=[m.tf((0,0,0),None,1.0) for m in [dc_rug()]]+[box((-2.15,.30,0),(.48,.24,1.45),.10,col='#7a3f8a',d=CLOTH),box((-2.55,.78,0),(.16,.42,1.50),.10,col='#8a4a9a',d=CLOTH)]+[box((-2.15,.52,s*1.50),(.48,.34,.14),.08,col='#8a4a9a',d=CLOTH) for s in(1,-1)]+[box((-2.25,.68,z),(.10,.20,.22),.08,euler(0,8,14),c,d=CLOTH) for z,c in((-.9,'#ffb347'),(.0,'#7fc4f2'),(.9,'#ffe27a'))]
    o+=[lathe([(0,0),(.40,0),(.34,.08),(.10,.18),(.10,.42),(.46,.52),(.50,.62),(.42,.60),(0,.50)],20,GOLD,(1.55,0,0),m=.9)]+[gem(U(.22,.40),.08,5,'#8fe8ff',.5,e=.95).tf((1.55+np.cos(a)*.17,.50,np.sin(a)*.17)) for a in np.linspace(0,6.283,6,endpoint=False)]
    for k in range(3): o.append(box((2.62,.95+.42*k,-1.7),(.22,.025,.85),.01,col=OAK[0],d=WOOD));o+=[box((2.62,1.10+.42*k,-2.4+.13*j),(.16,U(.11,.15),U(.03,.05)),.01,col=pick(['#8a2f3a','#2f5f8a','#3f7a4a','#c9963f','#5a3a86']),d=CLOTH) for j in range(10)]
    # winter garden at the stern with a bed under glass lamps
    o+=[box((1.7,.30,-7.2),(.90,.20,1.25),.06,col=pick(OAK),d=WOOD),box((1.7,.54,-7.2),(.86,.12,1.2),.10,col='#f2e6d2',d=CLOTH),box((1.7,.64,-6.8),(.90,.08,.85),.06,col='#2f5f9e',d=CLOTH),box((1.7,.72,-8.1),(.55,.10,.22),.09,col='#fff6e4',d=CLOTH)]
    for i,(x,z) in enumerate(((-2.1,-4.2),(-2.2,-5.6),(-2.1,-7.0),(-1.9,-8.2),(2.2,-4.2))): o+=[lathe([(0,0),(.30,0),(.36,.30),(.40,.34),(.34,.34),(0,.30)],16,'#c9764a',(x,0,z))]+[m.tf((x,.30,z),None,1.15 if i%2 else 1.) for m in [[pl_sun,pl_berry,pl_lily,pl_sun,pl_lily][i]()]]
    for z in(-6,0,6): o+=[rod_((0,2.86,z),(0,2.35,z),.015,GOLD,5,m=.9),ball_((0,2.22,z),.17,'#ffe2a0',14,e=1.),hoop(.20,.018,GOLD,2.22,(0,z))]
    m=join(o);return m
def dock():
    seed(491);o=[lathe([(0,0),(3.4,0),(3.4,.18),(3.1,.24),(3.1,.42),(0,.42)],28,WARM[1],d=STONE),hoop(3.12,.05,GOLD,.42)]
    o+=[tube([(0,.3,-2.3),(0,5,-2.3),(0,9.0,-2.3)],[.30,.24,.18],10,OAK[1],d=WOOD),beam((0,8.4,-2.3),(0,8.4,.6),.12,OAK),beam((0,7.0,-2.3),(0,8.3,-.4),.09,OAK),orb((0,9.2,-2.3),.30,GOLD,14,m=.9),*banner_(0,6.2,-1.95)]
    for i in range(4): a=np.radians(45+90*i);o+=[m.tf((np.cos(a)*2.7,.68,np.sin(a)*2.7),None,1.6) for m in [lantern()]]
    o+=crate((1.9,.42,-.9),.38,31)+crate((1.4,.42,-1.7),.32,32)+crate((1.8,1.18,-1.0),.28,33);o+=[tube([(-1.7+np.cos(a)*(.34-.03*k),.46+.07*k,-1.2+np.sin(a)*(.34-.03*k)) for k in range(4) for a in np.linspace(0,6.283,16)],.036,5,'#c9a46a',d=CLOTH)];return join(o)
def banner_(x,y,z): 
    m=cloth_(lambda u,v:[x+(u-.5)*1.1,y-2.2*v-(.30*abs(u-.5)*2 if v>.85 else 0)*-1,z+.06*np.sin(v*5+u*2)],7,11,'#2456bd');m.w=np.clip((y-m.v[:,1])*.3,0,.6);return [m,beam((x-.62,y+.03,z),(x+.62,y+.03,z),.035,[GOLD]),m2:=star_((x,y-.9,z+.12),.24,GOLD,.3)]
H=lambda f:f
SMALL=dict(stable=stable,rail=rail,hay=hay,w_earth=w_earth,w_air=w_air,w_water=w_water,w_fire=w_fire,w_post=w_post,w_leg=w_leg,w_dome=w_dome,pier=pier,bucket=bucket,fish_slim=fish_slim,fish_round=fish_round,fish_long=fish_long,fish_moon=fish_moon,fish_king=fish_king,fish_storm=fish_storm,bobber=bobber,kelp=kelp,coral_a=coral_a,coral_b=coral_b,clam=clam,chest=chest,ruin=ruin,
 cart=cart,skylantern=skylantern,riddle=riddle,meteor=meteor,easel=easel,mystbox=mystbox,singstone=singstone,aircrate=aircrate,lonedoor=lonedoor,kite=kite,whale=whale,bottle=bottle,fairyring=fairyring,scarecrow=scarecrow,bed=bed,sprout=sprout,pl_sun=pl_sun,pl_pumpkin=pl_pumpkin,pl_berry=pl_berry,pl_lily=pl_lily,weed=weed,bunting=bunting,nightstall=nightstall,drum=drum,glassworks=glassworks,anvil=anvil,worktable=worktable,horseshoe=horseshoe)
SMALL.update({'rod@hand':rod,**{f'{k[2:]}@tool':globals()[k] for k in list(globals()) if k.startswith('t_')},**{f'blade_{k}@hand':(lambda k=k,c=c,e=e:gblade(k,c,e)) for k,c,e in(('a','#8fdcff','#e6faff'),('b','#ffb08a','#fff0c0'),('c','#8ff0d0','#eafff4'),('d','#c9a8ff','#f4eaff'))},'guard_a@hand':guard_a,'guard_b@hand':guard_b,'guard_c@hand':guard_c,**{f'core_{k}@hand':(lambda k=k,c=c:core_(c,k)) for k,c in(('a','#ff7a3c'),('b','#4fc8ff'),('c','#ffe27a'),('d','#7fe08a'))}})
SHIP=dict(shiproom=shiproom,dock=dock);ALL={**SMALL,**SHIP}
def make(k):
    np.random.seed(1)
    try: m=ALL[k]()
    except Exception as e:
        import traceback;print('FAIL',k,traceback.format_exc().splitlines()[-3:],flush=True);return None
    s=float(np.ptp(m.v,0).max())
    if '@' not in k and k not in('whale','kite','skylantern','bobber') and not k.startswith('fish'): bake_ao(m,20 if s>3 else 24,min(1.6,max(.25,s*.25)),.72,None if k in('w_air','w_water','w_fire','w_earth','aircrate','shiproom') else -.02);m.ao=.28+.72*m.ao
    return m
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    ks=sys.argv[1].split(',') if len(sys.argv)>1 else list(ALL)
    with ProcessPoolExecutor(3) as ex: ms=dict(zip(ks,ex.map(make,ks)))
    if any(m is None for m in ms.values()): sys.exit(1)
    for k,m in ms.items(): print(k,len(m.f),m.v.min(0).round(2),m.v.max(0).round(2))
    if len(sys.argv)<2: write_glb(OUT+'frontier.glb',{k:ms[k] for k in SMALL});write_glb(OUT+'ship.glb',{k:ms[k] for k in SHIP})
