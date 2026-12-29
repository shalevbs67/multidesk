"""Life around the town: crow post, letter box, bower, beaver works, camp, dragon workshop, small harbour and the sky barge.
usage: life.py [name,name]"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from settle import *
TWIG=['#8a6440','#7a5636','#a07a50','#6d4b30'];SAIL='#fff1d6';ROPE='#c9a46a';PALE='#f6f2ea'
def twig(a,b,w,col=None,bend=.0): a,b=V(*a),V(*b);m=(a+b)/2+V(U(-1,1),U(-.4,1),U(-1,1))*bend;return tube(curve([a,m,b],4),np.linspace(w,w*.45,4),4,pick(TWIG) if col is None else col,d=BARK)
def coil(c,r,n=4,w=.036): return tube([(c[0]+np.cos(a)*(r-.03*k),c[1]+w*2*k,c[2]+np.sin(a)*(r-.03*k)) for k in range(n) for a in np.linspace(0,6.283,16)],w,5,ROPE,d=CLOTH)
# ---------------------------------------------------------------- crows
def crowpost():
    seed(701);o=[lathe([(0,0),(.62,0),(.58,.10),(.40,.16),(0,.18)],14,WARM[1],d=STONE),tube([(0,.1,0),(.03,.7,.02),(-.02,1.25,0)],[.10,.075,.085],9,OAK[1],d=BARK)]
    for i in range(7): a=i*.9;o.append(blob((np.cos(a)*.55,.08,np.sin(a)*.55),U(.09,.15),pick(WARM),(1,.7,1),d=STONE))
    o+=[lathe([(0,1.22),(.52,1.22),(.58,1.34),(.53,1.36),(.48,1.29),(0,1.27)],20,OAK[2],d=WOOD),hoop(.565,.018,GOLD,1.31)]
    for i in range(34): a,r=U(0,6.28),.42*np.sqrt(U(0,1));o.append(blob((np.cos(a)*r,1.295,np.sin(a)*r),U(.016,.026),pick(['#e6c264','#c98a3c','#8a4a2c','#f0dca0']),(1,.7,1)))
    # a branching perch rises behind the dish, with hooks for gifts
    o.append(tube(curve([(-.05,.9,-.12),(-.10,1.6,-.42),(.02,2.25,-.50),(.12,2.95,-.44)],14),np.linspace(.075,.035,14),8,OAK[0],d=BARK))
    for a,b,c in(((-.06,1.75,-.45),(-.55,2.0,-.42),(-1.05,2.02,-.30)),((.02,2.2,-.50),(.50,2.42,-.40),(.98,2.40,-.22)),((.08,2.62,-.47),(-.28,2.86,-.50),(-.62,2.88,-.42))): o.append(tube(curve([a,b,c],10),np.linspace(.045,.022,10),7,OAK[0],d=BARK))
    for x,y,z,c in((-.80,2.01,-.36,'#ff8fb0'),(.74,2.41,-.31,'#7fd8ff'),(-.45,2.87,-.46,'#ffe27a')): o+=[tube([(x,y,z),(x,y-.24,z)],.006,4,ROPE),orb((x,y-.28,z),.05,c,10,e=.35)]
    return join(o)
def g_button(): return join([lathe([(0,-.03),(.13,-.03),(.15,0),(.13,.035),(.10,.02),(0,.02)],20,'#d84a5e',m=.1).tf((0,0,0),rot('x',90))]+[orb((x,y,.02),.018,'#5a1a26',8) for x in(-.035,.035) for y in(-.035,.035)])
def g_bead(): return join([orb((0,0,0),.12,'#4fc8ff',18,e=.35),hoop(.055,.018,GOLD,.105),hoop(.055,.018,GOLD,-.105)]+[orb((np.cos(a)*.115,0,np.sin(a)*.115),.022,'#eafaff',8,e=.5) for a in np.linspace(0,6.283,6,endpoint=False)])
def nutbowl(): return join([lathe([(0,0),(.10,0),(.17,.09),(.155,.09),(0,.03)],16,OAK[2],d=WOOD)]+[blob((U(-.09,.09),.09,U(-.09,.09)),.03,pick(['#e6c264','#c98a3c','#8a4a2c']),(1,.8,1)) for _ in range(14)])
def crowbox():
    """the small locked chest that the crows' key opens"""
    seed(704);o=[wall((0,.20,0),(.36,.18,.24),'#6b4a8a',PLANK,.02),up(sheet(lambda u,v:[(u-.5)*.76,.38+.17*np.sin(v*np.pi),-.25+.5*v],9,9,'#7a569c',False,d=PLANK))]
    for s in(1,-1): o+=[Mesh([(s*.36,.38+.165*np.sin(t),-.24*np.cos(t)) for t in np.linspace(0,np.pi,9)]+[(s*.36,.38,0)],[[9,i,i+1] if s<0 else [9,i+1,i] for i in range(8)],np.tile([s,0,0],(10,1)),rgb('#7a569c'),d=PLANK),tube([(s*.25,.38+.18*np.sin(t),-.255*np.cos(t)) for t in np.linspace(0,np.pi,12)],.018,5,GOLD,m=.9),box((s*.25,.2,.245),(.022,.18,.012),.005,col=GOLD,m=.9)]
    o+=[box((0,.36,.262),(.075,.085,.02),.02,col=GOLD,m=1.),orb((0,.375,.285),.020,'#1a1016',8),box((0,.345,.284),(.008,.022,.004),.002,col='#1a1016')]+[star_((0,.555,.0),.10,'#ffe27a',.7).tf((0,0,0),rot('x',0))];return join(o)
# ---------------------------------------------------------------- letters
def mailbox():
    seed(705);o=[lathe([(0,0),(.26,0),(.24,.08),(.12,.13),(0,.14)],12,WARM[1],d=STONE),tube([(0,.1,0),(0,1.05,0)],.075,8,OAK[1],d=WOOD),beam((0,.72,0),(0,1.04,.26),.04,OAK),box((0,1.10,.02),(.27,.035,.36),.012,col=OAK[2],d=PLANK)]
    body=sheet(lambda u,v:[np.cos(np.pi*(1-u))*.24,1.14+(.22 if .02<u<.98 else 0)+np.sin(np.pi*u)*.20,(v-.5)*.66],15,5,'#2f63b4',True,d=PLASTR);o.append(body);o+=[box((0,1.25,0),(.235,.115,.325),.01,col='#2f63b4')]
    for s in(1,-1): z=s*.33;o+=[Mesh([(0,1.36,z)]+[(np.cos(a)*.24,1.36+np.sin(a)*.20,z) for a in np.linspace(0,np.pi,12)],[[0,i+1,i+2] if s>0 else [0,i+2,i+1] for i in range(11)],np.tile([0,0,s],(13,1)),rgb('#3a74c8')),tube([(np.cos(a)*.245,1.36+np.sin(a)*.205,z) for a in np.linspace(0,np.pi,14)]+[(-.245,1.14,z),(.245,1.14,z)],.014,5,GOLD,closed=True,m=.9)]
    o+=[box((0,1.36,.345),(.15,.016,.008),.004,col='#152a52'),box((0,1.25,.342),(.055,.055,.006),.02,rot('z',45),GOLD,m=.9),orb((0,1.60,0),.05,GOLD,12,m=1.)]
    for a in(-1,1): o+=[blob((a*.22,.16,.12),.10,'#4f9a4a',(1,.8,1),w=.2)]+[blob((a*.22+U(-.08,.08),.24,.14+U(-.06,.06)),.035,pick(['#ff8fb0','#ffe27a','#ffffff']),(1,.7,1),w=.3) for _ in range(5)]
    return join(o)
def mailflag(): return join([tube([(0,0,0),(0,.30,0)],.014,6,GOLD,m=.9),box((0,.25,.075),(.008,.055,.085),.006,col='#e2453c')])
def letter(): return join([box((0,0,0),(.17,.115,.008),.004,col='#fff4dc'),tube([(-.165,.11,.012),(0,-.01,.014),(.165,.11,.012)],.005,4,'#d9b88a'),lathe([(0,0),(.034,0),(.03,.014),(0,.016)],12,'#d8394a',e=.1).tf((0,-.012,.010),rot('x',90))])
# ---------------------------------------------------------------- otter
def heartstone():
    a=np.linspace(0,6.283,26,endpoint=False);P=np.stack([.16*np.sin(a)**3*1.0,(.13*np.cos(a)-.05*np.cos(2*a)-.02*np.cos(3*a)-.01*np.cos(4*a)),a*0],1)*1.0
    return join([sculpt(union([ell((-.055,.035,0),(.085,.080,.055)),ell((.055,.035,0),(.085,.080,.055)),ell((0,-.040,0),(.070,.085,.050))],.05),(-.2,-.2,-.1),(.2,.2,.1),.012,700,'#8fe0d8',d=0,e=.10),tube(P*.62+V(0,.01,.058),.006,4,'#eafffb',closed=True,e=.7)])
def mussel(): return join([sheet(lambda u,v:[(u-.5)*.30*np.sin(np.pi*min(1,.15+v*.8))**.6,s*(.055*np.sin(np.pi*v)*np.cos((u-.5)*2.6)),(v-.5)*.40],9,9,['#33507a','#48689a'][s>0],True) for s in(1,-1)]+[tube([((u-.5)*.30,.0,.02+.16*np.sqrt(max(0,1-((u-.5)*2)**2))) for u in np.linspace(0,1,12)],.008,4,'#cfe0f4')])
# ---------------------------------------------------------------- bower
def bower():
    """two woven walls of twigs that lean together over a swept path"""
    seed(712);o=[]
    for s in(1,-1):
        for i in range(150):
            z=U(-.75,.75);y=U(.95,1.35)*(1-.18*(z/.75)**2);b=V(s*U(.40,.66),-.03,z);t_=V(s*U(-.04,.22),y,z*U(.75,1.05)+U(-.12,.12));o.append(twig(b,t_,U(.008,.015),None,.07))
        for i in range(30): z=U(-.7,.6);y=U(.08,.55);o.append(twig((s*U(.42,.68),y,z),(s*U(.42,.66),y+U(-.05,.12),z+U(.25,.5)),U(.007,.012),None,.05))
    for i in range(110): a,r=U(0,6.28),1.7*np.sqrt(U(0.02,1));p=V(np.cos(a)*r*.80,.012,.35+np.sin(a)*r);q=U(0,6.28);l=U(.10,.24);o.append(twig(p,p+V(np.cos(q)*l,U(0,.02),np.sin(q)*l),U(.005,.009),pick(['#c9a878','#b8925e','#a07a50']),.01))
    return join(o)
def tk_shell(): return join([sheet(lambda u,v:[np.sin((u-.5)*2.3)*.15*v**.8,.03+.05*np.sin(v*np.pi)*(1+.18*np.cos(u*50)),(np.cos((u-.5)*2.3)*v**.8-.5)*.24],22,7,PALE,True),orb((0,.03,-.12),.03,PALE,8)])
def tk_bloom(): return join([sheet(lambda u,v,a=a:V(np.cos(a),0,np.sin(a))*(.02+.15*u)+V(-np.sin(a),0,np.cos(a))*(v-.5)*.13*np.sin(np.pi*min(1,.2+u*.75))+V(0,.03+.05*u-.02*u*u,0),6,4,PALE,True) for a in np.linspace(0,6.283,6,endpoint=False)]+[orb((0,.05,0),.035,'#ffe27a',10,e=.3)])
def tk_glass(): return join([gem(.20,.075,6,PALE,.45,e=.35).tf((0,.07,0),rot('x',68))])
def tk_plume(): return join([feather_((0,.02,-.17),(0,.18,1),.36,.05)])
def feather_(p,d,l,w): d=norm(V(*d)[None])[0];p=V(*p);return sheet(lambda u,v:p+d*l*u+V((v-.5)*2*w*np.sin(np.pi*min(1,.15+u*.78))**.6,.05*np.sin(u*3),0),10,5,PALE,True)
def tk_bead(): return join([lathe([(.03,.0),(.09,.02),(.10,.06),(.09,.10),(.03,.12)],14,PALE,e=.12)])
def dc_bower():
    """gift of the builder: its own display, under glass, in every colour"""
    seed(713);np.random.seed(3);o=[lathe([(0,0),(.46,0),(.44,.07),(.38,.10),(0,.10)],28,OAK[1],d=WOOD),hoop(.42,.018,GOLD,.10),lathe([(0,.70),(.34,.70),(.32,.75),(.10,.80),(0,.80)],22,OAK[2],(0,-.70+.0,0),d=WOOD) if False else lathe([(0,.10),(.36,.10),(.35,.12),(0,.125)],24,'#6fae45',d=CLOTH)]
    for s in(1,-1):
        for i in range(60): z=U(-.20,.16);o.append(twig((s*U(.10,.17),.12,z),(s*U(-.01,.05),U(.38,.50),z+U(-.04,.04)),U(.004,.007),None,.02))
    for i in range(22): a=U(0,6.28);r=U(.20,.32);o.append([orb,lambda c,q,col,n,e:gem(q*3,q*.9,5,col,.5,e=.6).tf(c)][i%2]((np.cos(a)*r,.145,np.sin(a)*r),U(.018,.030),pick(['#4a7cff','#ff5a78','#ffd23f','#b06cff','#3fd0a0']),10,e=.4))
    o+=[tube([(np.cos(a)*.40*np.cos(t),.10+.66*np.sin(t),np.sin(a)*.40*np.cos(t)) for t in np.linspace(0,1.571,14)],.009,5,GOLD,m=.9) for a in np.linspace(0,6.283,6,endpoint=False)]+[orb((0,.79,0),.035,GOLD,12,m=1.),orb((0,.45,.02),.030,'#fff2c0',10,e=1.)];return join(o)
# ---------------------------------------------------------------- beavers
def log_(a,b,r,g=True):
    a,b=V(*a),V(*b);o=[tube(curve([a,(a+b)/2+V(U(-.08,.08),U(-.05,.05),U(-.05,.05)),b],7),[r*k for k in(.96,1.03,1.,.98,1.02,.99,.95)],10,pick(['#7a5a40','#6d4b34','#8a6a4a']),d=BARK)];d=norm((b-a)[None])[0]
    for p,s in((a,-1),(b,1)):
        if g: o.append(tube([p,p+d*s*r*.7,p+d*s*r*1.5],[r*.92,r*.55,r*.04],9,'#ecc88e',d=WOOD)) # gnawed to a point
    return o
def dam(n=46,W=5.2,H=1.5,sd=721):
    seed(sd);o=[]
    for i in range(n):
        y=.05+H*(i/n)**1.0;sp=.75*(1-(i/n)*.65);x=U(-W*.72,W*.72)*(1 if i<n*.8 else .8);l=U(.9,1.7);a=U(-.28,.28);z=U(-sp,sp);o+=log_((x-l*np.cos(a),y+U(-.10,.10),z-l*np.sin(a)),(x+l*np.cos(a),y+U(-.10,.10),z+l*np.sin(a)),U(.075,.15),i%3!=1)
    for i in range(int(n*1.6)): x=U(-W,W);y=U(.1,H*.95);o.append(twig((x,y-.25,U(.3,.8)),(x+U(-.5,.5),y+U(.15,.5),U(-.3,.3)),U(.018,.035),None,.10))
    m=sculpt(union([ell((0,.05,-.25),(W*1.0,H*.72,.72))]+[ell((x,.1,-.2),(1.2,H*(.62+.12*np.sin(x*3)),.75)) for x in np.linspace(-W*.8,W*.8,7)],.2),(-W-1,-.5,-1.3),(W+1,H+.5,.9),.10,1500,'#5f4a38',d=SOIL if 'SOIL' in globals() else BARK);m.c=np.clip(m.c*(.8+.5*fbm(m.v,1.8,3,4)[:,None]+.15),0,1);o.append(m)
    for i in range(26): x=U(-W,W);o.append(blob((x,U(.2,H*.8),U(-.95,-.6)),U(.10,.24),pick(['#5f9a3f','#6fae45','#4f8a3a']),(1.3,.5,1),w=.1))
    return join(o)
def dam_a(): return dam(16,4.0,.7,722)
def lodge():
    seed(723);o=[sculpt(ell((0,.0,0),(1.6,1.25,1.5)),(-1.8,-.1,-1.7),(1.8,1.4,1.7),.10,900,'#5f4a38',d=BARK)]
    for i in range(120):
        a,e=U(0,6.28),U(.05,1.35);d=V(np.cos(a)*np.cos(e)*1.6,np.sin(e)*1.25,np.sin(a)*np.cos(e)*1.5);q=a+1.57+U(-.7,.7);l=U(.35,.8);t_=V(np.cos(q)*l,U(-.15,.15),np.sin(q)*l);o.append(twig(d*1.02-t_,d*1.05+t_,U(.025,.055),None,.05))
    o.append(lathe([(0,0),(.34,0),(.30,.05),(0,.06)],14,'#1d1410').tf((0,.25,1.44),rot('x',82)));o+=[blob((U(-1.2,1.2),U(.3,1.),U(-1,.6)),.16,pick(['#5f9a3f','#6fae45']),(1.3,.6,1),w=.1) for _ in range(8)];return join(o)
def stump():
    seed(724);return join([tube([(0,-.2,0),(0,.10,0),(0,.30,0),(0,.44,0)],[.34,.27,.24,.17],12,'#6d4b34',d=BARK),tube([(0,.42,0),(0,.56,0),(.02,.68,0)],[.175,.11,.01],12,'#ecc88e',d=WOOD)]+[tube([(np.cos(a)*.30,-.02,np.sin(a)*.30),(np.cos(a)*.55,-.12,np.sin(a)*.55)],[.10,.03],6,'#6d4b34',d=BARK) for a in(.3,1.9,3.4,5.)]+[box((U(-.6,.6),.015,U(-.6,.6)),(.045,.008,.022),.003,rot('y',U(0,180)),'#f0d6a4',d=WOOD) for _ in range(16)])
def logb(): seed(725);return join(log_((-.75,0,0),(.75,0,0),.13)+[twig((.2,.08,0),(.42,.36,.10),.03),twig((-.25,.08,0),(-.40,.30,-.12),.025),blob((.44,.38,.11),.10,'#6fae45',(1.2,.6,1),w=.2)])
def lilies():
    seed(726);o=[]
    for i in range(9):
        a,r=i*2.4,.25+.22*np.sqrt(i)*1.4;c=V(np.cos(a)*r,.02,np.sin(a)*r);R_=U(.17,.30);q=U(0,6.28);o.append(sheet(lambda u,v:c+V(np.cos(q+u*5.7),0,np.sin(q+u*5.7))*R_*v+V(0,.012*np.sin(v*3),0),16,3,pick(['#4f9a4a','#6fae45','#3f8a4a']),True,d=CLOTH))
        if i%3==0:
            for ring,(n,l,rise,col) in enumerate(((8,.15,.07,'#ffd0e4'),(6,.11,.12,'#ffe9f4'))): o+=[sheet(lambda u,v,k=k:c+V(np.cos(k),0,np.sin(k))*(.02+l*u)+V(-np.sin(k),0,np.cos(k))*(v-.5)*.08*np.sin(np.pi*min(1,.2+u*.78))+V(0,.03+rise*u,0),5,4,col,True) for k in np.linspace(0,6.283,n,endpoint=False)]
            o.append(orb(c+V(0,.08,0),.03,'#ffd23f',8,e=.3))
    return join(o)
def reeds():
    seed(727);o=[]
    for i in range(22):
        x,z=U(-.5,.5),U(-.5,.5);h=U(.8,1.5);b=U(-.25,.25);o.append(sheet(lambda u,v:[x+(v-.5)*.045*(1-u)+b*u*u,h*u,z+b*.6*u*u],6,2,pick(['#6f9a3f','#8aae4a','#5f8a3a']),True))
        if i%4==0: o+=[tube([(x,0,z),(x+b*.2,h*1.1,z)],.010,4,'#8aae4a'),lathe([(0,0),(.028,.02),(.030,.18),(0,.20)],8,'#6d4326',(x+b*.2,h*1.05,z),d=CLOTH)]
    return sway(join(o),.1,.5)
# ---------------------------------------------------------------- expedition
def tent():
    seed(731);o=[];W,L,H=1.35,1.7,1.9
    for s in(1,-1): o+=[cloth_(lambda u,v,s=s:[s*W*v+s*.04,H*(1-v)+.10*np.sin(v*3.14)*-.7,(u-.5)*2*L*(1+.10*v)],9,9,'#e2c48a' if s>0 else '#d8b87c'),beam((s*.05,H+.12,L+.05),(-s*.9,0,L+.16),.035,OAK),beam((s*.05,H+.12,-L-.05),(-s*.9,0,-L-.16),.035,OAK)]
    o+=[tube([(0,H+.02,-L-.3),(0,H+.02,L+.3)],.035,7,OAK[2],d=WOOD),box((0,.05,0),(1.1,.04,1.5),.02,col='#7a3f4a',d=CLOTH),box((0,.12,-.5),(.55,.08,.75),.07,col='#3f6fae',d=CLOTH),box((0,.20,-1.1),(.35,.07,.17),.06,col='#fff1d6',d=CLOTH)]
    for s in(1,-1):
        for z in(-L,L): o+=[tube([(s*W*.75,H*.32,z),(s*(W+.7),.02,z*1.15)],.012,4,ROPE),tube([(s*(W+.7),.16,z*1.15),(s*(W+.72),-.1,z*1.15)],.03,5,OAK[1])]
    for i in range(7): z=-L+.2+i*.52;o.append(sheet(lambda u,v:[(u-.5)*.30*(1-v),H+.0-.26*v,z+(u-.5)*.30*(1-v)*0+.02],3,3,pick([RED,'#3f8fd0',GOLD]),True)) if False else None
    return join([q for q in o if q is not None])
def campfire():
    seed(732);o=[blob((np.cos(a)*.52,.08,np.sin(a)*.52),U(.13,.18),pick(WARM),(1,.75,1),d=STONE) for a in np.linspace(0,6.283,11,endpoint=False)]
    for a in np.linspace(0,6.283,6,endpoint=False): o.append(tube([(np.cos(a)*.42,.06,np.sin(a)*.42),(np.cos(a)*.05,.36,np.sin(a)*.05)],[.06,.045],7,'#4a3020',d=BARK))
    o+=[lathe([(0,.02),(.38,.03),(0,.05)],14,'#ff7a2c',e=.8)]
    for s in(1,-1): o+=[beam((s*.75,0,0),(s*.62,1.25,0),.035,OAK),beam((s*.75,0,.0),(s*.80,.1,0),.05,OAK)]
    o+=[tube([(-.68,1.22,0),(.68,1.22,0)],.028,6,OAK[2],d=WOOD),tube([(0,1.22,0),(0,.86,0)],.010,4,'#3a3038'),lathe([(0,.52),(.17,.55),(.23,.66),(.21,.82),(.19,.82),(.19,.68),(0,.60)],16,'#3a3a46',m=.6),lathe([(0,.77),(.19,.77)],14,'#e2a04a',e=.2)]
    for a in(.6,2.6,4.4): c=V(np.cos(a)*1.75,.22,np.sin(a)*1.75);t_=V(-np.sin(a),0,np.cos(a))*.75;o+=log_(c-t_,c+t_,.21,False)+[lathe([(0,0),(.205,0),(.205,.01),(0,.012)],12,'#ecc88e',d=WOOD).tf(c+t_*(1.0+.0),euler(0,0,0)) ] if False else log_(c-t_,c+t_,.21,False)
    return join(o)
def trekpost():
    """route table of the expeditions: signpost, map desk, ropes and packed bags"""
    seed(733);o=[lathe([(0,0),(2.0,0),(2.0,.10),(1.85,.15),(0,.15)],9,WARM[1],d=STONE),tube([(-1.1,.1,-.5),(-1.08,1.6,-.5),(-1.12,3.1,-.5)],[.11,.09,.075],8,OAK[0],d=BARK),orb((-1.12,3.18,-.5),.11,GOLD,12,m=.9)]
    for y,a,c in((2.75,20,'#b5553a'),(2.38,-60,'#3f7fae'),(2.02,150,'#5f9a4a')): o+=[m.tf((-1.1,y,-.5),rot('y',a)) for m in [box((.50,0,.07),(.46,.13,.03),.02,col=c,d=PLANK),gem(.22,.13,4,c,.6).tf((.98,0,.07),rot('z',-90)),box((.45,.0,.105),(.28,.016,.006),.003,col=CREAM)]]
    o+=[box((.45,.86,.1),(.85,.045,.52),.02,col=OAK[2],d=PLANK)]+[box((.45+s*.72,.50,.1+t*.38),(.05,.36,.05),.015,col=pick(OAK),d=WOOD) for s in(1,-1) for t in(1,-1)]
    o+=[sheet(lambda u,v:[.45+(u-.5)*1.25,.915+.02*np.sin(u*9)*(abs(u-.5)>.42),.1+(v-.5)*.80],15,6,PARCH,True),tube([(.05,.93,.3),(.3,.93,.05),(.55,.93,.18),(.85,.93,-.12)],.010,4,RED),star_((.85,.95,-.12),.05,RED,.3).tf((0,0,0)),lathe([(0,0),(.07,0),(.07,.04),(0,.05)],14,GOLD,(1.05,.92,.35),m=1.)]
    for x,z,c in((-.45,1.0,'#8a4f2c'),(.10,1.25,'#5a6f3a')): o+=[blob((x,.50,z),.30,c,(1,1.15,.75),d=LEATHER_),blob((x,.42,z+.20),.17,c,(1,.8,.6),d=LEATHER_),tube([(x-.32,.88,z),(x+.32,.88,z)],.085,9,pick([PARCH,'#b5553a']),d=CLOTH),box((x,.62,z+.235),(.05,.09,.02),.01,col=GOLD,m=.9)]
    o+=[coil((1.25,.18,.95),.30)]+[m.tf((1.35,.97,.45),None,.9) for m in [lantern()]];return join(o)
# ---------------------------------------------------------------- dragon workshop
def atelier():
    """open hall big enough for a wing: timber ribs under a great cloth roof, dye vats, saddle racks and a painted sign"""
    seed(741);o=[lathe([(0,0),(5.4,0),(5.4,.08),(5.1,.14),(0,.14)],10,WARM[1],d=STONE)];W,L=3.7,3.3
    for z in(-L,0,L):
        A=np.linspace(0,np.pi,17);o.append(tube([(np.cos(a)*W*(1+.05*np.sin(a*2)*0),.12+np.sin(a)**.8*5.0,z) for a in A],.15,8,OAK[1],d=WOOD));o+=[box((s*W,.35,z),(.26,.32,.26),.06,col=pick(WARM),d=STONE) for s in(1,-1)]
    f=lambda u,v:[np.cos(.42+(np.pi-.84)*u)*(W+.12),.12+np.sin(.42+(np.pi-.84)*u)**.8*5.12-.18*np.sin(abs((v*2)%1)*np.pi),(v-.5)*2*(L+.55)]
    roof=cloth_(f,33,17,'#b03a4a');k=(np.floor((roof.v[:,2]+L+.55)/.96)%2)[:,None];roof.c=rgb('#b03a4a')*(1-k)+rgb('#f6e6c4')*k;roof.w=np.zeros(len(roof.v));o.append(roof)
    o+=[tube([(np.cos(a)*(W+.14),.12+np.sin(a)**.8*5.14,z) for a in np.linspace(.42,np.pi-.42,17)],.06,6,GOLD,m=.9) for z in(-L-.55,L+.55)]
    # wing shaped sign
    for s in(1,-1):
        for i in range(5): a=np.radians(20+i*22);p=V(0,5.35,L+.65);q=p+V(s*np.cos(a)*1.5,np.sin(a)*1.25,0);o.append(tube(curve([p,(p+q)/2+V(0,.15,0),q],8),np.linspace(.07,.02,8),6,GOLD,m=.9))
        o.append(sheet(lambda u,v,s=s:V(0,5.35,L+.65)+V(s*np.cos(np.radians(20+88*u))*1.45,np.sin(np.radians(20+88*u))*1.2,0)*v,12,5,['#4f8fe0','#6fc0ff'][s>0],True,d=CLOTH))
    for i,c in enumerate(('#4a7cff','#ff5a68','#ffd23f','#3fd0a0','#b06cff')):
        x=-2.6;z=-2.5+i*1.05;o+=[lathe([(0,0),(.36,0),(.42,.50),(.38,.50),(.35,.42),(0,.42)],16,OAK[i%3],(x,.14,z),d=PLANK),hoop(.41,.02,GOLD,.52,(x,z)),lathe([(0,.0),(.36,.0)],16,c,(x,.58,z),e=.28),tube([(x+.1,.6,z),(x+.35,1.15,z+.05)],.022,5,OAK[2])]+[blob((x+U(.3,.7),.15,z+U(-.3,.3)),U(.05,.13),c,(1,.12,1)) for _ in range(4)]
    # rack with two dragon saddles
    o+=[tube([(2.45,1.15,-2.4),(2.45,1.15,1.2)],.10,8,OAK[2],d=WOOD)]+[beam((2.45+s*.45,.12,z),(2.45,1.15,z),.06,OAK) for z in(-2.3,1.1) for s in(1,-1)]
    for z,c in((-1.5,'#7d4a2a'),(.2,'#2f5f9e')): o+=[sheet(lambda u,v:[2.45+np.sin((u-.5)*2.6)*.52,1.28+.0+np.cos((u-.5)*2.6)*.10-abs(u-.5)*.75,z+(v-.5)*1.1],15,7,c,True,d=LEATHER_),box((2.45,1.50,z-.46),(.30,.18,.07),.06,col=c,d=LEATHER_),box((2.45,1.46,z+.46),(.16,.16,.06),.05,col=c,d=LEATHER_),hoop(.11,.014,GOLD,.72,(2.98,z),True),hoop(.11,.014,GOLD,.72,(1.92,z),True)]
    o+=[box((2.6,.55,2.4),(.75,.06,.42),.02,col=OAK[2],d=PLANK),box((2.6,.32,2.4),(.55,.20,.30),.03,col=pick(OAK),d=WOOD)]+[sheet(lambda u,v,k=k:[2.2+k*.42+(u-.5)*.34,.62+.01*k,2.4+(v-.5)*.42],3,3,PARCH,True) for k in range(3)]+[star_((2.2,.65,2.4),.11,'#4a7cff',.2),orb((2.62,.65,2.4),.07,'#ff5a68',10,(1,.2,1)),gem(.2,.07,4,'#ffd23f',.5).tf((3.04,.66,2.4),rot('x',90))]
    o+=[m.tf((s*2.2,3.4,L+.2),None,1.3) for m in [lantern()] for s in(1,-1)];return join(o)
# ---------------------------------------------------------------- harbour
def jetty():
    """L shaped pier: 14 m out over the water, a head of 9 m"""
    seed(751);o=[]
    for i in range(34): o.append(box((U(-.03,.03),0,-.8+i*.42),(1.55+U(-.05,.05),.055,.195),.015,rot('y',U(-1.2,1.2)),pick(OAK,.12),d=PLANK))
    for i in range(20): o.append(box((-4.0+i*.42,.0,14.7),(.195,.055,1.45+U(-.05,.05)),.015,rot('y',U(-1.2,1.2)),pick(OAK,.12),d=PLANK))
    for x,z in [(s*1.5,z) for z in(.2,4,8,12) for s in(1,-1)]+[(x,z) for x in(-4,0,4) for z in(13.4,16.0)]: t_=.75 if z in(.2,8) or abs(x)==4 or z==16.0 else .10;o+=[tube([(x,-6,z),(x,0,z),(x,t_,z)],.14,8,pick(OAK),d=WOOD),lathe([(0,0),(.17,0),(.17,.06),(0,.10)],10,GOLD if t_>.5 else OAK[0],(x,t_,z),m=.8 if t_>.5 else 0)]
    for s in(1,-1): o+=[tube([(s*1.5,.62,.2),(s*1.52,.36,2.2),(s*1.5,.62,4.0) if False else (s*1.5,.62,8.0)],.025,5,ROPE),beam((s*1.3,-.14,-.8),(s*1.3,-.14,13.4),.09,OAK)]
    o+=[tube(curve([(-4,.62,16.0),(-2,.42,16.02),(0,.62,16.0)],9),.025,5,ROPE),tube(curve([(0,.62,16.0),(2,.42,16.02),(4,.62,16.0)],9),.025,5,ROPE)]+[m.tf((x,.92,16.0),None,1.5) for m in [lantern()] for x in(-4,4)]+[m.tf((-1.5,.92,.2),None,1.4) for m in [lantern()]]
    # crane, goods
    o+=[tube([(-3.4,0,13.9),(-3.4,3.6,13.9)],.14,8,OAK[1],d=WOOD),beam((-3.4,3.4,13.9),(-1.6,4.1,14.9),.09,OAK),beam((-3.4,2.3,13.9),(-2.4,3.75,14.45),.06,OAK),tube([(-1.65,4.0,14.87),(-1.65,1.9,14.87)],.014,4,ROPE)]+crate((-1.65,1.35,14.87),.30,51)+crate((3.4,.05,14.0),.36,52)+crate((2.6,.05,13.95),.30,53)+crate((3.3,.77,14.05),.27,54)+[lathe([(0,0),(.27,0),(.34,.35),(.27,.70),(0,.70)],14,OAK[1],(-3.1,.05,15.2),d=PLANK),hoop(.33,.018,'#8f9bb0',.25,(-3.1,15.2)),hoop(.33,.018,'#8f9bb0',.55,(-3.1,15.2)),coil((1.0,.09,15.5),.32)];return join(o)
def harbhut():
    """harbour office: small round house with a lamp room and a bell"""
    seed(752);o=[lathe([(2.3,0),(2.3,.35),(2.1,.42),(2.05,2.7),(2.25,2.85)],24,CREAM,d=PLASTR),lathe([(2.35,0),(2.35,.5),(2.12,.56)],24,WARM[1],d=STONE)]
    for a in np.linspace(0,6.283,9,endpoint=False): o.append(beam((np.cos(a)*2.1,.5,np.sin(a)*2.1),(np.cos(a)*2.12,2.8,np.sin(a)*2.12),.08,OAK))
    o+=cone(2.7,2.4,2.8,TEAL,(0,0),.22)+[lathe([(.55,4.7),(.62,4.75),(.62,4.85),(.5,4.9)],14,WARM[2],d=STONE),orb((0,5.25,0),.33,'#ffd070',16,(1,1.15,1),e=1.)]+[tube([(np.cos(a)*.5,4.85,np.sin(a)*.5),(np.cos(a)*.46,5.7,np.sin(a)*.46)],.03,5,GOLD,m=.9) for a in np.linspace(0,6.283,6,endpoint=False)]+cone(.75,.8,5.7,TEAL,(0,0),.1)
    o+=[q.tf((0,0,2.1)) for q in adoor(1.0,1.7,'#2f63b4')]+[q.tf((np.sin(a)*2.12,.95,np.cos(a)*2.12),rot('y',np.degrees(a))) for a in(1.2,-1.2) for q in awin(.8,.9)]
    o+=[beam((1.35,2.6,1.75),(1.75,2.6,2.6),.06,OAK),lathe([(0,.34),(.06,.33),(.10,.18),(.19,.02),(.19,0),(0,.04)],16,GOLD,(1.72,2.15,2.55),m=1.),tube([(1.72,2.15,2.55),(1.72,1.75,2.55)],.012,4,ROPE)]
    # slate with the arrivals
    o+=[box((-1.9,1.05,2.0),(.55,.42,.05),.02,rot('y',-28),'#26323e'),beam((-2.35,0,1.78),(-2.35,1.5,1.78),.05,OAK),beam((-1.45,0,2.24),(-1.45,1.5,2.24),.05,OAK)]+[box((-1.92+.0,1.22-.16*k,2.06),(.36-.07*k,.018,.004),.002,rot('y',-28),'#f2ead8') for k in range(4)];return join(o)
def barge():
    """broad sky-going trader: rounded hull, striped sails, side fins and a deck house. bow at +z, waterline at y=0"""
    seed(753);o=[];Z=7.4;w=lambda t:2.45*np.sin(np.pi*np.clip(.10+.86*t,0,1))**.55;ky=lambda t:-1.0+1.9*np.abs(t-.46)**2.6*4;dk=lambda t:1.25+.95*np.abs(t-.42)**2*3.2
    H=sheet(lambda u,v:(lambda t,a:[np.sin(a)*w(t)*(1.02-.10*np.cos(a)),(ky(t)+(dk(t)-ky(t))*(1-np.cos(a)**1.0 if abs(a)<1.57 else 1.)) ,(t-.5)*2*Z])(v,(u-.5)*np.pi*1.0),19,29,'#9a6236',True,d=PLANK);k=(np.floor(H.v[:,1]*2.6)%2)[:,None];H.c=np.clip(H.c*(.90+.16*k),0,1);b=np.clip((H.v[:,1]+.1)/-.25,0,1)[:,None];H.c=H.c*(1-b)+rgb('#2c6a78')*b;o.append(H)
    T=np.linspace(0,1,29)
    for s in(1,-1): o+=[tube([(s*w(t)*1.03,dk(t)+.02,(t-.5)*2*Z) for t in T],.10,7,GOLD,m=.85),tube([(s*w(t)*1.05,dk(t)-.42,(t-.5)*2*Z) for t in T],.06,6,'#e9dcc0')]+[tube([(s*w(t)*1.0,dk(t),(t-.5)*2*Z),(s*w(t)*1.0,dk(t)+.55,(t-.5)*2*Z)],.035,5,OAK[2]) for t in np.linspace(.12,.88,12)]+[tube([(s*w(t),dk(t)+.55,(t-.5)*2*Z) for t in np.linspace(.12,.88,15)],.045,6,OAK[1],d=WOOD)]
    o+=[tube([(0,ky(t)-.08,(t-.5)*2*Z) for t in T],.13,7,OAK[0],d=WOOD),sheet(lambda u,v:[(u-.5)*2*w(.06+.88*v)*.99,1.12+.55*abs(v-.45)**2*2,(v-.5)*2*Z*.90],7,25,'#c08f58',True,d=PLANK)]
    # figurehead: a heron of gold, lantern at the stern
    o+=[tube(curve([(0,2.2,6.9),(0,3.1,7.7),(0,3.9,7.5),(0,4.2,8.0),(0,4.05,8.7)],16),np.linspace(.22,.03,16),8,GOLD,m=.9),*[m.tf((0,2.95,-6.9),None,2.2) for m in [lantern()]]]
    # masts and sails, billowed forward
    for z,h,wd in((1.4,8.2,2.9),(-2.4,6.6,2.3)):
        o+=[tube([(0,1,z),(0,h*.6,z),(0,h+.6,z)],[.16,.13,.07],9,OAK[1],d=WOOD),orb((0,h+.7,z),.13,GOLD,12,m=1.),tube([(-wd,h-.3,z+.12),(wd,h-.3,z+.12)],.075,7,OAK[2],d=WOOD),tube([(-wd*.92,2.9,z+.12),(wd*.92,2.9,z+.12)],.065,7,OAK[2],d=WOOD)]
        S_=cloth_(lambda u,v:[(u-.5)*2*wd*(1-.06*v),h-.35-(h-3.3)*v,z+.18+1.05*np.sin(np.pi*v)*np.sin(np.pi*(.08+.84*u))],19,15,SAIL);k=(np.floor((S_.v[:,0]+9)/.62)%2)[:,None];S_.c=rgb(SAIL)*(1-k)+rgb('#e2843c')*k;S_.w=np.clip((h-S_.v[:,1])*.06,0,.35);o+=[S_,star_((0,(h+2.9)/2,z+1.32),.55,GOLD,.25)]
        o+=[tube([(s*w(.5+z/2/Z),1.8,z-.6),(0,h,z)],.014,4,ROPE) for s in(1,-1)]+[sheet(lambda u,v,h=h,z=z:[.04,h+.62-.22*v+.05*np.sin(u*6),z-1.1*u],8,3,RED,True,d=CLOTH)]
    # side fins that carry it through the air
    for s in(1,-1):
        for z,l in((2.6,3.0),(-1.6,2.5)):
            R_=[V(s*(2.2),.75,z+.5),V(s*(2.2+l*.6),1.15,z+.15),V(s*(2.2+l),1.35,z-.9)];o.append(tube(curve(R_,10),np.linspace(.10,.03,10),6,GOLD,m=.9));C_=curve(R_,12);o.append(sheet(lambda u,v:C_[int(round(u*11))]+V(0,-.10*v,-(1.7*(1-.55*u))*v),12,6,'#f6e2b4',True,d=CLOTH))
    # deck house, awning, goods
    o+=[wall((0,1.95,-5.0),(1.35,.80,1.25),CREAM,PLANK)]+[q.tf((0,0,-5.0)) for q in groof(2.7,2.5,1.0,2.72,TEAL,.28,.10,False)]+[q.tf((0,1.2,-3.73)) for q in adoor(.8,1.25,'#7a2f3c')]
    o+=crate((1.1,1.2,-.6),.40,61)+crate((1.15,2.0,-.55),.30,62)+crate((-1.2,1.2,.2),.36,63)+crate((-1.0,1.25,4.0),.34,64)+[lathe([(0,0),(.28,0),(.36,.36),(.28,.74),(0,.74)],14,OAK[1],(x,1.2,z),d=PLANK) for x,z in((1.3,3.4),(.7,3.9),(-1.3,-1.6))]+[blob((x,1.42,z),.30,pick(['#d8c39a','#c9ae80']),(1,.8,1),d=CLOTH) for x,z in((-.6,-1.9),(.3,4.6),(1.2,.9))]
    return join(o)
OPEN={k:globals()[k] for k in 'crowpost g_button g_bead nutbowl crowbox mailbox mailflag letter heartstone mussel bower tk_shell tk_bloom tk_glass tk_plume tk_bead dc_bower dam_a lodge stump logb lilies reeds tent campfire trekpost atelier jetty harbhut barge'.split()};OPEN['dam_b']=dam
def make(k):
    np.random.seed(1)
    try: m=OPEN[k]()
    except Exception:
        import traceback;print('FAIL',k,traceback.format_exc()[-600:],flush=True);return None
    s=float(np.ptp(m.v,0).max())
    if not k.startswith(('g_','tk_')) and k!='letter': bake_ao(m,18 if s>5 else 24,min(1.6,max(.25,s*.25)),.75,None if k in('barge','jetty') else -.02);m.ao=.28+.72*m.ao
    return m
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    ks=sys.argv[1].split(',') if len(sys.argv)>1 else list(OPEN)
    with ProcessPoolExecutor(3) as ex: ms=dict(zip(ks,ex.map(make,ks)))
    if any(m is None for m in ms.values()): sys.exit(1)
    for k,m in ms.items(): print(k,len(m.f),m.v.min(0).round(2),m.v.max(0).round(2))
    if len(sys.argv)<2: write_glb(OUT+'life.glb',{k:ms[k] for k in OPEN})
