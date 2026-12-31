"""The three far lands and the ways to them: gold desert, white mountains, wide marsh.
ways.glb holds the bridges and gates; solmara.glb, frostveil.glb and nympha.glb are read only when the founder comes near.
usage: lands.py [name,name]"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from verdania import *
ADOBE=['#e2b074','#d59a5c','#edc48e'];SAND_S=['#d9a968','#c9925a','#e6bd84'];TURQ='#1fa7a0';AMBER='#ffae35';ICE='#a9e4ff';ICE2='#d8f4ff';FUR_='#efe6d6';PINE=['#5a3d2e','#6b4a36','#4a3228'];LILY='#ff9fd0';JADE='#3fae8a'
_orb=orb
def orb(c,r,col,n=16,sq=(1,1,1),**k): return _orb(c,1.,col,n,r,**k) if isinstance(r,tuple) else _orb(c,r,col,n,sq,**k)
def door_(w,h,z,col,y=0.): return [box((0,y+h*.5,z),(w*.5,h*.5,.07),.03,col=col,d=PLANK),tube([(np.cos(a)*w*.62,y+h*.62+np.sin(a)*w*.62*(1 if np.sin(a)>0 else 0)-(0 if np.sin(a)>=0 else 0),z+.05) for a in np.linspace(0,np.pi,12)],.09,7,GOLD,m=.7),box((-w*.62,y+h*.30,z+.05),(.09,h*.32,.09),.02,col=GOLD,m=.7),box((w*.62,y+h*.30,z+.05),(.09,h*.32,.09),.02,col=GOLD,m=.7),orb((w*.30,y+h*.45,z+.10),.05,GOLD,8,m=.9)]
def ring_(r,y,t,col,n=30,**k): return tube([(np.cos(a)*r,y,np.sin(a)*r) for a in np.linspace(0,6.283,n,endpoint=False)],t,7,col,closed=True,**k)
def glowin(p,r,w,h,a,col='#ffd98a'): # an arched lit window on a round wall
    d=V(np.sin(a),0,np.cos(a));R_=rot('y',np.degrees(a));return [box(d*r+V(0,p,0),(w,h,.05),.03,R_,col,e=.75),box(d*(r+.03)+V(0,p-h-.06,0),(w*1.35,.06,.13),.02,R_,OAK[1],d=WOOD)]+[box(d*(r+.05)+V(0,p,0)+R_@V(x,0,0),(.035,h,.04),.01,R_,OAK[1],d=WOOD) for x in(-w,0,w)]
def stand(p,h,col,wood,glow,kind): # a lamp post of the land
    return join([rootl([(0,-.3,0),(.04,h*.5,0),(0,h,0)],(.13,.07),9,7) if kind=='m' else box((0,h*.5-.1,0),(.09,h*.5+.1,.09),.03,col=wood,d=WOOD if kind=='i' else STONE,taper=.8),box((.28,h-.05,0),(.34,.05,.05),.02,col=wood,d=WOOD),orb((.54,h-.42,0),(.17,.22,.17),glow,12,e=1.),lathe([(0,.0),(.20,0),(.14,.10),(0,.18)],10,col,(.54,h-.24,0),m=.6),lathe([(0,0),(.12,0),(.16,.06),(0,.06)],10,col,(.54,h-.68,0),m=.6)])
# ---------------------------------------------------------------- ways
def seg_sand(lo=False):
    """10 m of sandstone causeway: an arch below, a low wall with sun discs"""
    seed(901);L=5.3;o=[box((0,-.62,0),(3.1,.50,L),.06,col=SAND_S[0],d=MASON),box((0,-1.35,0),(2.4,.30,L),.08,col=SAND_S[1],d=MASON)]
    for s in(1,-1):
        o.append(box((s*2.92,.30,0),(.20,.46,L),.05,col=SAND_S[2],d=MASON));o.append(box((s*2.92,.80,0),(.27,.07,L),.03,col=SAND_S[0],d=STONE))
        if not lo:
            for z in(-3.4,0,3.4): o+=[box((s*2.92,.55,z),(.30,.62,.30),.05,col=SAND_S[0],d=STONE,taper=.86),orb((s*2.92,1.40,z),.17,AMBER,10,e=.9) if z==0 else gem(.36,.13,4,TURQ,.5,e=.2).tf((s*2.92,1.18,z))]
            for z in(-1.7,1.7): o.append(lathe([(0,0),(.24,0),(.24,.06),(0,.10)],16,GOLD,m=.8).tf((s*3.13,.30,z),rot('z',-90*s)))
    if not lo:
        for z in np.linspace(-4.4,4.4,7): o.append(box((0,-1.9-.55*np.cos(z/4.4*1.5)*0-abs(z)*.22,z),(2.2,.55,.60),.08,col=pick(SAND_S),d=STONE))
    return join(o)
def seg_ice(lo=False):
    seed(902);L=5.3;o=[box((0,-.55,0),(3.05,.42,L),.10,col=ICE,e=.08),box((0,-1.25,0),(1.9,.42,L),.10,col='#7fc6f0',e=.05)]
    for s in(1,-1):
        o.append(box((s*2.92,.62,0),(.10,.08,L),.03,col=PINE[1],d=WOOD))
        for i,z in enumerate((-4.3,-2.1,0,2.1,4.3)): o.append(gem(1.25+.35*(i%2),.17,6,ICE2 if i%2 else ICE,.4,.10,i,e=.22).tf((s*2.92,.42,z),euler(0,i*30,-s*4)))
        if not lo:
            o.append(orb((s*2.92,1.38,0),.17,'#ffd27a',10,e=1.));o.append(tube(curve([V(s*2.92,.95,-4.3),V(s*2.92,.70,-2.1),V(s*2.92,.98,0),V(s*2.92,.70,2.1),V(s*2.92,.95,4.3)],14),.045,5,RED,d=CLOTH))
            for z in np.linspace(-4.8,4.8,7): l=U(.8,2.2);o.append(tube([(s*2.6,-.9,z),(s*2.6,-.9-l*.5,z+.05),(s*2.62,-.9-l,z)],[.20,.11,.01],6,ICE2,e=.10))
    if not lo:
        for z in(-3.2,0,3.2): o.append(gem(2.6,.62,6,'#8fd4f6',.6,.12,int(z)+5,e=.10).tf((0,-1.9,z),euler(180,0,0)))
    return join(o)
def seg_plank(lo=False):
    seed(903);L=5.3;o=[box((s*2.2,-.42,0),(.16,.20,L),.04,col=OAK[1],d=WOOD) for s in(1,-1)]
    for i in range(7 if lo else 20): z=-5.2+(i+.5)*10.4/(7 if lo else 20);o.append(box((U(-.08,.08),-.17+U(-.015,.015),z),(3.05,.055,5.2/(7 if lo else 20)-.025),.02,rot('y',U(-1.4,1.4)),tn(OAK[i%3],.10),d=PLANK))
    for s in(1,-1):
        o.append(tube(curve([V(s*2.95,1.05,-5.3),V(s*2.98,.72,-2.65),V(s*2.95,1.05,0),V(s*2.98,.72,2.65),V(s*2.95,1.05,5.3)],14),.055,6,'#caa870',d=CLOTH))
        for z in(-2.65*0,-5.2): o.append(rootl([(s*2.95,-1.9,z),(s*3.0,0,z),(s*2.93,1.25,z)],(.17,.11),8,7))
        if not lo:
            o+=[orb((s*2.95,1.42,0),(.20,.24,.20),'#8ff0d0',10,e=1.)]+[leaf((s*2.95,1.25,0),(np.cos(a)*.9,.45,np.sin(a)*.9),.42,.14,'#d85f9e','#ffd0ea',(np.sin(a),0,-np.cos(a)),.2,nu=4,nv=5) for a in np.linspace(0,6.28,6,endpoint=False)]
            for z in(-4,-1.6,1.4,3.9): o.append(leaf((s*2.6,-.45,z),(s*.5,-1,.1),U(.9,1.8),.12,MOSS[0],LIME,(0,0,1),cup=.02,nu=3,nv=5))
    return join(o)
def gate_sand():
    seed(904);o=[]
    for s in(1,-1): o+=[box((s*5.2,3.1,0),(1.10,3.4,1.10),.10,col=SAND_S[0],d=MASON,taper=.80),box((s*5.2,6.55,0),(1.15,.20,1.15),.05,col=TURQ,d=STONE),gem(1.9,.62,4,AMBER,.6,.0,3,e=.55).tf((s*5.2,7.6,0)),box((s*5.2,.10,0),(1.5,.35,1.5),.08,col=SAND_S[1],d=STONE)]
    A=np.linspace(.12,np.pi-.12,20);o.append(tube([(np.cos(a)*4.5,4.2+np.sin(a)*2.5,0) for a in A],.52,8,SAND_S[2],d=STONE));c=(0,7.55,0)
    o+=[lathe([(0,-.16),(1.35,-.16),(1.45,0),(1.35,.16),(0,.22)],30,GOLD,m=.85).tf(c,rot('x',90)),orb(c,(.62,.62,.34),AMBER,16,e=.9)]
    for i in range(14): a=i/14*6.283;o.append(box((np.cos(a)*1.95,c[1]+np.sin(a)*1.95,0),(.42 if i%2 else .62,.10,.08),.02,rot('z',np.degrees(a)),GOLD,m=.85,taper=1))
    return join(o)
def gate_ice():
    seed(905);o=[]
    for s in(1,-1):
        for j,(x,z,h,r) in enumerate(((5.2,0,6.6,.80),(6.0,.6,4.2,.55),(4.5,-.5,3.4,.42),(5.7,-.8,2.6,.5))): o.append(gem(h*1.25,r,6,[ICE,ICE2,'#8fd0f4','#c8c0ff'][j],.42,.10,j+int(s+1)*7,e=.16).tf((s*x,h*.50,z),euler(4*(j%2),j*20,-s*(4+3*j))))
        o+=[box((s*3.7,2.0,0),(.17,2.3,.17),.05,col=PINE[1],d=WOOD),orb((s*3.7,4.45,0),.26,'#ffd27a',12,e=1.)]
    o+=[tube(curve([V(-5.1,6.0,0),V(-2.6,7.6,0),V(0,8.0,0),V(2.6,7.6,0),V(5.1,6.0,0)],22),np.interp(np.linspace(0,1,22),[0,.5,1],[.62,.42,.62]),7,ICE,e=.12)]
    for i in range(9): x=-3.6+.9*i;l=U(.7,1.7);y=8.0-abs(x)**1.7*.085;o.append(tube([(x,y,0),(x,y-l*.5,0),(x,y-l,0)],[.20,.10,.01],6,ICE2,e=.15))
    return join(o)
def gate_marsh():
    seed(906);o=[]
    for s in(1,-1):
        o+=[rootl([(s*6.2,-.8,.8),(s*5.2,2.6,.1),(s*4.6,5.4,0),(s*2.2,7.4,0),(0,7.9,0)],(.80,.26),18,9),rootl([(s*4.5,-.6,-.9),(s*5.0,2.0,-.2),(s*5.0,4.6,0),(s*3.0,6.6,.2)],(.45,.16),14,8),rootl([(s*5.6,1.8,.2),(s*7.0,.9,-.4),(s*7.7,-.6,-.7)],(.38,.18),9,7)]
        for i in range(8): u=i/8;p=(s*(4.9-3.6*u),5.0+2.6*u,.2);o.append(leaf(p,(s*.2,-1,.1),U(.9,2.1),.15,MOSS[0],LIME,(0,0,1),cup=.02,nu=3,nv=5))
        for i,(x,y) in enumerate(((3.4,6.0),(1.6,6.7))): o+=[tube([(s*x,y+.8,0),(s*x,y,0)],.03,4,OAK[0]),orb((s*x,y-.25,0),(.30,.36,.30),'#8ff0d0' if i else '#ffd98a',12,e=1.)]
    for k,(n,t,l,c0,c1) in enumerate(((9,1.4,1.7,'#d85f9e','#ffd0ea'),(7,.6,1.4,'#ff9fd0','#fff0f8'))):
        for i in range(n): a=i/n*6.283+k*.3;o.append(leaf((0,7.9,0),(np.cos(a)*t,1,np.sin(a)*t),l,.46,c0,c1,(np.sin(a),0,-np.cos(a)),.2,.14))
    return join(o+[orb((0,8.45,0),.34,'#ffe27a',12,e=.9)])
# ---------------------------------------------------------------- the gold desert
def dome():
    """round house of warm clay under a glazed dome"""
    seed(911);o=[lathe([(0,-.6),(3.55,-.6),(3.45,.0),(3.25,.12),(3.12,2.5),(3.0,3.3),(3.2,3.42),(3.2,3.62),(0,3.62)],34,ADOBE[0],d=PLASTR),lathe([(3.22,2.55),(3.30,2.62),(3.22,2.95),(3.10,2.95)],34,TURQ,d=STONE)];T=np.linspace(0,1,14);o.append(lathe([(2.85*np.cos(t*1.5706)**.82+.001,3.6+3.0*np.sin(t*1.5708)**1.0) for t in T],34,TURQ,d=STONE))
    for i in range(12): a=i/12*6.283;o.append(tube([(np.cos(a)*(2.90*np.cos(t*1.5)**.82),3.62+3.02*np.sin(t*1.5),np.sin(a)*(2.90*np.cos(t*1.5)**.82)) for t in np.linspace(0,.97,9)],.055,5,GOLD,m=.8))
    o+=[orb((0,6.75,0),.24,GOLD,12,m=.9),gem(.9,.13,4,GOLD,.6,m=.9).tf((0,7.25,0)),ring_(2.95,3.66,.10,GOLD,m=.8)]+door_(1.25,2.2,3.18,'#1f6f8a')
    for a in(1.15,-1.15,2.3,-2.3,3.14): o+=glowin(1.75,3.10,.34,.50,a)
    for s in(1,-1): o+=[lathe([(0,0),(.32,0),(.42,.32),(.30,.62),(.36,.70),(0,.70)],14,pick(['#c4643c','#2f8f9a']),(s*1.35,0,3.75),d=STONE),orb((s*1.35,.95,3.75),(.42,.34,.42),'#79a84a',9,w=.1)]+[orb((s*1.35+np.cos(q)*.3,1.15,3.75+np.sin(q)*.3),.09,'#ff8fb0',7) for q in(0,2,4)]
    aw=cloth_(lambda u,v:[(u-.5)*3.0,2.95-.55*v-.10*np.sin(np.pi*u)*0,3.1+1.5*v],12,5,'#e85a3a');o+=[stripes(aw,0,.42,'#e85a3a','#ffe6b8')]+[box((s*1.45,1.2,4.55),(.06,1.2,.06),.02,col=OAK[1],d=WOOD) for s in(1,-1)]
    for i in range(7): a=.8+i*.72;o.append(box((np.sin(a)*3.25,3.05,np.cos(a)*3.25),(.09,.09,.32),.02,rot('y',np.degrees(a)),OAK[1],d=WOOD))
    return join(o)
def windtower():
    """catches the wind for the whole quarter"""
    seed(912);o=[box((0,3.6,0),(1.75,4.2,1.75),.12,col=ADOBE[1],d=PLASTR,taper=.80),box((0,7.95,0),(1.62,.16,1.62),.05,col=TURQ,d=STONE),box((0,10.2,0),(1.62,.18,1.62),.05,col=ADOBE[2],d=STONE),box((0,9.05,0),(.75,1.0,.75),.05,col='#7a4a2c',d=PLASTR)]
    for x in(-1.3,1.3):
        for z in(-1.3,1.3): o.append(box((x,9.05,z),(.22,1.05,.22),.04,col=ADOBE[2],d=STONE))
    for i in range(4):
        R_=rot('y',90*i)
        for x in(-.62,0,.62): o.append(box(R_@V(x,9.05,1.30),(.07,1.0,.10),.02,R_,ADOBE[2],d=STONE))
        sl=cloth_(lambda u,v:[(u-.5)*2.3,8.05+(.9*v),1.62+.9*(1-v)*.9],8,5,'#ffe6b8' if i%2 else '#e85a3a');o.append(sl.tf((0,0,0),R_))
    o+=[lathe([(0,10.3),(1.3,10.3),(1.0,11.0),(.4,11.5),(0,11.7)],20,TURQ,d=STONE),gem(1.1,.14,4,GOLD,.6,m=.9).tf((0,12.2,0))]+door_(1.1,2.1,1.68,'#1f6f8a')
    for y in(3.9,5.9): 
        for i in range(4): R_=rot('y',90*i);o.append(box(R_@V(0,y,1.66-.07*(y-3)),(.30,.48,.10),.03,R_,'#ffd98a',e=.7))
    for y in(3.0,5.0,7.0): 
        for x in(-1,0,1): o.append(box((x*.8,y,1.72-.075*(y-3.0)),(.07,.07,.30),.02,None,OAK[1],d=WOOD))
    return join(o)
def bazaar():
    """long tent stall of the market"""
    seed(913);o=[]
    for x in(-2,2):
        for z in(-1.3,1.3): o.append(box((x,1.4,z),(.08,1.5,.08),.02,col=OAK[0],d=WOOD))
    for s in(1,-1): m=cloth_(lambda u,v:[(u-.5)*4.9,3.75-1.15*v-.16*np.sin(np.pi*v),s*1.75*v],20,7,'#1fa7a0');o.append(stripes(m,0,.49,'#1f8f9a','#fff0cf'))
    o+=[rod_((-2.45,3.76,0),(2.45,3.76,0),.06,GOLD,m=.8),box((0,.85,.75),(1.95,.06,.48),.02,col=OAK[2],d=PLANK),box((0,.42,.75),(1.85,.40,.40),.03,col='#c4643c',d=CLOTH)]
    for i in range(13): x=-1.75+.29*i;o.append(orb((x,1.0,.75+.18*(-1)**i),(.12,.11+.04*(i%3),.12),['#ffae35','#e0553a','#8fc04a','#9f5fd0'][i%4],9,e=.05))
    for x in(-1.6,0,1.6): o+=[tube([(x,3.55,.0),(x,2.95,0)],.02,4,GOLD),orb((x,2.80,0),(.15,.20,.15),AMBER,10,e=1.)]
    return join(o)
def palm():
    seed(914);t=np.linspace(0,1,16);P_=[V(1.3*u**1.8,6.6*u,.25*np.sin(u*2)) for u in t];tr=tube(P_,.34-.15*t+.045*np.sin(t*70),11,'#9a7146',d=BARK);tr.w=np.append(np.repeat(t*.10,11),[0,.1])[:len(tr.v)];o=[tr];c=P_[-1]
    for i in range(13):
        a=i*2.399;dn=.55+.5*(i%3)/2;d=V(np.cos(a),0,np.sin(a));ln=U(2.7,3.5);sp=[c+d*ln*u+V(0,ln*(.55*u-dn*u*u),0) for u in np.linspace(0,1,8)];sd=V(-d[2],0,d[0]);q=tube(sp,np.linspace(.05,.012,8),4,'#7f9a3a',d=BARK);q.w=np.full(len(q.v),.35);o.append(q)
        for j in range(1,8):
            u=j/8;p=c+d*ln*u+V(0,ln*(.55*u-dn*u*u),0);l=1.05*np.sin(np.pi*min(1,.25+u*.72))
            for s in(1,-1): f=leaf(p,sd*s*.9+d*.7+V(0,-.45,0),l*1.1,.23,'#3f7f3a','#a8d05a',d,.0,.05,3,4);f.w=np.full(len(f.v),.45);o.append(f)
    for i in range(6): a=i*1.05;o.append(orb(c+V(np.cos(a)*.27,-.25,np.sin(a)*.27),(.16,.20,.16),'#e08a2c',9))
    return join(o)
def cactus():
    seed(915);o=[];G_=['#4f9a6a','#5fae74']
    def rib(p,r,n=14):
        p=curve([V(*q) for q in p],n);L_=np.linspace(0,1,n);m=tube(p,r*np.minimum(1,np.sqrt(np.clip(1-((L_-.0)**6),.02,1)))*np.where(L_>.93,np.sqrt(np.clip(1-((L_-.93)/.071)**2,.02,1)),1),18,G_[0],d=TURF);k=np.arange(len(m.v))%18%2;m.c=m.c*(.72+.34*k)[:,None];return m
    o+=[rib([(0,-.3,0),(0,1.6,0),(0,3.4,0)],.42),rib([(.2,1.3,0),(1.05,1.45,0),(1.15,2.7,0)],.27),rib([(-.2,1.9,0),(-.95,2.05,.1),(-1.0,3.0,.1)],.24)]
    for p,q in(((0,3.45,0),.22),((1.15,2.78,0),.17),((-1.0,3.08,.1),.17)):
        for i in range(6): a=i*1.047;o.append(leaf(p,(np.cos(a)*.8,.7,np.sin(a)*.8),q*1.5,q*.45,'#e0408a','#ffd06a',(np.sin(a),0,-np.cos(a)),.2,nu=3,nv=4))
    return join(o)
def column(h=6.5,broken=False,sd=916):
    seed(sd);o=[box((0,.05,0),(.95,.35,.95),.08,col=SAND_S[1],d=STONE)];n=int(h/1.1)
    for i in range(n): m=lathe([(0,0),(.66,0),(.70,.06),(.68,1.0),(.64,1.06),(0,1.06)],16,tn(SAND_S[i%3]),d=STONE);k=np.round(np.arctan2(m.v[:,0],m.v[:,2])/(np.pi/8))%2;m.c=m.c*(.84+.2*k)[:,None];o.append(m.tf((U(-.04,.04),.38+i*1.08,U(-.04,.04)),euler(0,U(0,40),U(-1.5,1.5) if not broken else U(-3,3))))
    y=.38+n*1.08
    if not broken: o+=[box((0,y+.22,0),(.95,.24,.95),.06,col=SAND_S[2],d=STONE),ring_(.74,y-.5,.09,TURQ,20,d=STONE),box((0,y+.55,0),(1.1,.14,1.1),.04,col=SAND_S[0],d=STONE)]
    else: o+=[sculpt(ell((0,y,0),(.62,.35,.62)).disp(lambda p:.14*fbm(p,3,2,4)),V(-.9,y-.6,-.9),V(.9,y+.6,.9),.09,200,SAND_S[0],d=STONE),lathe([(0,0),(.66,0),(.66,2.1),(0,2.1)],14,SAND_S[1],d=STONE).tf((1.9,.35,.6),euler(90,40,0))]
    return join(o)
def column_b(): return column(3.3,True,917)
def sunarch():
    """what is left of the great hall of the sun: a ring of stone with a disc that still glows"""
    seed(918);o=[box((s*5.4,3.6,0),(1.5,4.4,1.7),.14,col=SAND_S[0],d=MASON,taper=.82) for s in(1,-1)];A=np.linspace(-.5,np.pi+.5,30);C0=(0,8.6,0);o.append(tube([(np.cos(a)*4.9,C0[1]+np.sin(a)*4.9,0) for a in A],.95,9,SAND_S[2],d=STONE));o.append(tube([(np.cos(a)*3.85,C0[1]+np.sin(a)*3.85,0) for a in np.linspace(0,6.283,36,endpoint=False)],.22,7,GOLD,closed=True,m=.85));o.append(lathe([(0,-.12),(2.2,-.12),(2.3,0),(2.2,.12),(0,.16)],34,AMBER,e=.55).tf(C0,rot('x',90)))
    for i in range(12): a=i/12*6.283;o.append(box((np.cos(a)*3.05,C0[1]+np.sin(a)*3.05,0),(.72,.12,.10),.03,rot('z',np.degrees(a)),GOLD,m=.85))
    for s in(1,-1): o+=[box((s*5.4,8.15,0),(1.45,.22,1.6),.05,col=TURQ,d=STONE)]+[box((s*5.4,y,1.62-.06*y),(.55,.55,.06),.03,rot('z',45),GOLD if y<4 else TURQ,m=.5) for y in(2.4,4.6,6.6)]
    for i in range(3): o.append(box((0,.12+.30*i,-.2),(4.4-.7*i,.17,3.0-.6*i),.04,col=SAND_S[i],d=MASON))
    return join(o)
def well():
    seed(919);o=[lathe([(1.05,0),(1.25,0),(1.22,.85),(1.32,.95),(1.0,.95),(.98,0)],24,SAND_S[0],d=MASON),lathe([(0,.62),(1.0,.62),(1.0,.60)],20,'#2fb8c8',e=.25)]+[box((s*1.1,1.6,0),(.09,1.6,.09),.02,col=OAK[0],d=WOOD) for s in(1,-1)]+[rod_((-1.15,2.7,0),(1.15,2.7,0),.10,OAK[1],d=WOOD),tube([(0,2.7,.1),(0,1.5,.1)],.025,5,'#caa870'),bucket().tf((0,1.15,.1))]
    for s in(1,-1): m=cloth_(lambda u,v:[(u-.5)*3.0,3.65-.75*v,s*1.15*v],10,5,TURQ);o.append(stripes(m,0,.38,'#e85a3a','#fff0cf'))
    return join(o)
def amber():
    seed(920);o=[]
    for i in range(7): a=i*2.4;q=.0 if i==0 else .42;h=1.7 if i==0 else U(.7,1.25);o.append(gem(h*1.2,h*.17,6,[AMBER,'#ffcf6a','#ff8a2c'][i%3],.4,.12,i,e=.5).tf((np.cos(a)*q,h*.42,np.sin(a)*q),euler(np.sin(a)*22,i*30,-np.cos(a)*22)))
    o.append(sculpt(ell((0,-.05,0),(.85,.28,.8)).disp(lambda p:.10*fbm(p,3,2,4)),V(-1.1,-.5,-1.1),V(1.1,.5,1.1),.10,260,SAND_S[1],d=STONE));return join(o)
def ribs():
    """an ancient giant sleeps under the sand"""
    seed(921);o=[];B_='#f1dfc0'
    for i in range(7):
        z=-6+i*2;h=3.2+2.4*np.sin((i+1)/8*np.pi);w=2.0+1.3*np.sin((i+1)/8*np.pi)
        for s in(1,-1): o.append(tube(curve([V(s*w*1.05,-.8,z),V(s*w*1.25,h*.45,z+.2),V(s*w*.65,h*.92,z+.3),V(s*.15,h,z+.2)],14),np.linspace(.14,.30,14),8,B_,d=STONE))
        o.append(sculpt(ell((0,h+.1,z+.2),(.45,.42,.75)),V(-.8,h-.6,z-.9),V(.8,h+.8,z+1.2),.14,160,B_,d=STONE))
    sk=sculpt(union([ell((0,1.0,10.2),(1.35,1.15,1.7)),ell((0,.62,12.3),(.85,.62,1.6))],.4).cut(union([ell((s*.95,1.45,10.6),(.42,.42,.52)) for s in(1,-1)],0),.1).cut(union([ell((s*.32,1.10,13.4),(.16,.14,.3)) for s in(1,-1)],0),.05),V(-1.7,-.4,8.2),V(1.7,2.5,14.2),.13,1500,B_,d=STONE);o.append(sk)
    for s in(1,-1): o.append(tube(curve([V(s*.7,1.9,9.6),V(s*1.5,2.9,9.1),V(s*1.7,4.0,9.9)],10),np.linspace(.26,.03,10),8,'#d9b98a',d=STONE))
    return join(o)
def lamp_s(): seed(922);return stand(0,2.9,TURQ,SAND_S[1],AMBER,'s')
# ---------------------------------------------------------------- the white mountains
def snowcap(m,k=1.): # snow on everything that faces up
    m.v,m.c;n=normals(m.v,m.f);q=np.clip((n[:,1:2]-.45)*3.5,0,1)*k;m.c=m.c*(1-q)+rgb('#eef6ff')*q;return m
def lodge_i():
    """log house with a steep roof under a thick blanket of snow"""
    seed(931);o=[box((0,.1,0),(3.3,.55,2.75),.10,col='#8d97a8',d=MASON)]
    for y in np.arange(.85,3.3,.42):
        for s in(1,-1): o+=[rod_((-3.3,y,s*2.45),(3.3,y,s*2.45),.225,tn(PINE[int(y*7)%3]),9,d=BARK),rod_((s*2.95,y+.21,-2.8),(s*2.95,y+.21,2.8),.225,tn(PINE[int(y*5)%3]),9,d=BARK)]
    o+=[gable(2.95,2.45,3.3,3.2,PINE[1],s) for s in(1,-1)]
    for s in(1,-1):
        o.append(sculpt(rbox((0,0,0),(3.55*.5+.55,.24,3.35),.16).disp(lambda p:.10*fbm(p,1.4,2,5)),V(-2.7,-.6,-3.7),V(2.7,.6,3.7),.16,900,'#eaf3ff').tf((s*1.72,4.98,0),rot('z',-s*46)));o.append(box((0,0,0),(2.45,.09,3.25),.03,None,PINE[2],d=PLANK).tf((s*1.62,4.75,0),rot('z',-s*46)))
        o+=[beam((s*3.35,2.95,z),(0,6.45,z),.11,PINE) for z in(3.3,-3.3)]
    o+=door_(1.15,2.0,2.72,'#a83a44',.55)+[box((x,2.0,2.70),(.42,.42,.06),.03,col='#ffd98a',e=.85) for x in(-1.8,1.8)]+[box((0,4.5,2.52),(.36,.42,.06),.03,col='#ffd98a',e=.85)]
    for x in(-1.8,1.8): o+=[box((x+s*.60,2.0,2.74),(.15,.46,.05),.02,col='#2f5f9a',d=PLANK) for s in(1,-1)]+[box((x,1.45,2.86),(.55,.09,.18),.03,col='#f2f8ff')]
    o+=[box((1.9,5.6,-1.0),(.48,1.6,.48),.06,col='#8d97a8',d=MASON),box((1.9,7.25,-1.0),(.60,.14,.60),.05,col='#f2f8ff'),box((0,.42,3.4),(1.2,.18,.55),.05,col='#8d97a8',d=STONE),box((0,.10,3.9),(1.2,.18,.45),.05,col='#8d97a8',d=STONE)]
    for x in np.linspace(-2.9,2.9,11): l=U(.2,.65);o+=[tube([(s*3.55,2.95,x*1.1),(s*3.55,2.95-l,x*1.1)],[.07,.005],5,ICE2,e=.1) for s in(1,-1)]
    for i in range(9): o.append(rod_((-3.9,.20+.24*(i//3),-1.4+.0*i),( -3.9,.20+.24*(i//3),.4),.12,PINE[i%3],7,d=BARK).tf((.26*(i%3)-.1,0,0)))
    return join(o)
def longhall():
    """the hall where everyone sits when the storm comes"""
    seed(932);o=[box((0,.1,0),(4.2,.6,6.6),.12,col='#8d97a8',d=MASON),box((0,2.0,0),(3.5,1.6,6.0),.06,col=PINE[1],d=PLANK)]
    for z in np.linspace(-6,6,7):
        for s in(1,-1): o+=[tube(curve([V(s*4.6,.2,z),V(s*4.1,2.9,z),V(s*2.1,5.9,z),V(0,7.4,z)],14),np.linspace(.24,.16,14),7,PINE[0],d=WOOD)]
    for s in(1,-1):
        def rf(u,v): a=v*1.18;x=4.35-4.35*v**1.25;return V(s*x,3.0+4.35*np.sin(v*1.5708)**.9,(u-.5)*13.0)
        m=sheet(rf,22,11,'#eaf3ff',True);m.v=m.v+(.16*fbm(m.v,.9,3,4))[:,None]*V(s*.5,1,0);o.append(m)
    for z,s in((6.05,1),(-6.05,-1)): o.append(sheet(lambda u,v:V((u-.5)*2*(3.9*(1-v**1.6)+.02),1.0+6.0*v,z),13,8,PINE[2],True,d=PLANK));
    o+=[m.tf((0,0,3.55)) for m in door_(1.9,2.8,2.6,'#2f5f9a',.5)]+[box((s*2.3,2.4,6.12),(.34,.55,.06),.03,col='#ffd98a',e=.9) for s in(1,-1)]+[orb((0,5.3,6.15),(.55,.55,.10),'#8ff0ff',14,e=.6),tube([(np.cos(a)*.66,5.3+np.sin(a)*.66,6.16) for a in np.linspace(0,6.28,18,endpoint=False)],.08,6,GOLD,closed=True,m=.8)]
    for s in(1,-1):
        for z in(6.4,-6.4): o.append(tube(curve([V(0,7.3,z),V(s*.7,8.2,z),V(s*.5,9.1,z*1.02)],10),np.linspace(.24,.05,10),7,GOLD,d=WOOD))
        for z in(-3.6,0,3.6): o.append(box((s*3.55,2.3,z),(.06,.45,.42),.03,col='#ffd98a',e=.85))
        o+=[box((s*1.7,1.3,6.9),(.10,1.3,.10),.02,col=PINE[0],d=WOOD),orb((s*1.7,2.85,6.9),.24,'#ffb04a',12,e=1.)]
    return join(o+[box((0,.38,6.95),(1.6,.18,.5),.05,col='#8d97a8',d=STONE)])
def snowdome():
    """round house of packed snow with a warm heart"""
    seed(933);T=np.linspace(0,1,12);m=lathe([(2.7*np.cos(t*1.5706)**.75+.001,-.2+2.75*np.sin(t*1.5708)) for t in T],30,'#dcecfb');k=(np.floor(m.v[:,1]/.42)+np.floor(np.arctan2(m.v[:,0],m.v[:,2])*4+np.floor(m.v[:,1]/.42)*.5))%2;m.c=m.c*(.90+.12*k)[:,None];o=[m]
    A=np.linspace(0,np.pi,14)
    for i in range(4): o.append(tube([(np.cos(a)*1.05,np.sin(a)*1.75-.05,2.1+.42*i) for a in A],.30,7,['#c6def4','#e6f2ff'][i%2]))
    o+=[box((0,.75,2.35),(.80,.90,.05),.05,col='#ffb86a',e=.8),box((0,.75,2.42),(.10,.90,.05),.02,col=RED,d=CLOTH)]
    for a in(1.5,-1.5,3.14): d=V(np.sin(a),0,np.cos(a));o.append(orb(d*2.45+V(0,1.15,0),(.30,.36,.30),'#ffd98a',12,e=.85))
    for i in range(5): o.append(gem(.9+.3*(i%2),.12,6,ICE,.4,.1,i,e=.3).tf((np.cos(i*1.26)*.35,2.75,np.sin(i*1.26)*.35),euler(np.sin(i*1.26)*25,0,-np.cos(i*1.26)*25)))
    return join(o)
def furstall():
    seed(934);o=[]
    for x in(-1.8,1.8): o+=[tube(curve([V(x,-.1,1.2),V(x*.98,1.8,.9),V(x*.9,3.2,0)],10),np.linspace(.13,.08,10),7,PINE[0],d=WOOD),tube(curve([V(x,-.1,-1.2),V(x*.98,1.8,-.9),V(x*.9,3.2,0)],10),np.linspace(.13,.08,10),7,PINE[0],d=WOOD)]
    for s in(1,-1): m=cloth_(lambda u,v:[(u-.5)*4.2,3.3-1.35*v**1.2,s*1.45*v],14,7,'#a83a44');o.append(stripes(m,0,.6,'#a83a44','#efe6d6'))
    for i in range(15): o.append(orb((-2.0+.286*i,1.96,1.46),(.18,.13,.13),FUR_,7))
    o+=[box((0,.80,.75),(1.7,.07,.45),.02,col=PINE[1],d=PLANK),box((0,.4,.75),(1.6,.38,.36),.03,col=PINE[2],d=PLANK)]+[orb((-1.45+.36*i,.98,.75),(.14,.13,.14),['#8ff0ff','#ffd06a','#ff8a7a'][i%3],9,e=.3 if i%3==0 else 0) for i in range(9)]+[orb((x,2.55,0),.17,'#ffb04a',10,e=1.) for x in(-1,1)]
    return join(o)
def icespire():
    seed(935);o=[]
    for i in range(9): a=i*2.4;q=0 if i==0 else U(.7,1.5);h=6.4 if i==0 else U(1.8,4.2);o.append(gem(h*1.2,h*.13+.12,6,[ICE,ICE2,'#8fd0f4','#c8c0ff'][i%4],.36,.12,i,e=.16).tf((np.cos(a)*q,h*.46,np.sin(a)*q),euler(np.sin(a)*14,i*37,-np.cos(a)*14)))
    return join(o)
def icegem():
    seed(936);o=[]
    for i in range(7): a=i*2.4;q=.0 if i==0 else .42;h=1.6 if i==0 else U(.6,1.2);o.append(gem(h*1.2,h*.16,6,['#7fe8ff','#c6b8ff','#e8fbff'][i%3],.4,.12,i,e=.55).tf((np.cos(a)*q,h*.42,np.sin(a)*q),euler(np.sin(a)*22,i*30,-np.cos(a)*22)))
    o.append(sculpt(ell((0,-.05,0),(.85,.26,.8)).disp(lambda p:.08*fbm(p,3,2,4)),V(-1.1,-.5,-1.1),V(1.1,.5,1.1),.10,240,'#e6f1fc'));return join(o)
def icearch():
    """a natural arch of old ice, wide enough for a caravan"""
    seed(937);P_=[V(-6.4,-1.2,0),V(-6.0,2.6,.3),V(-3.9,6.0,.2),V(0,7.6,0),V(3.9,6.2,-.3),V(6.2,2.8,-.2),V(6.5,-1.2,0)];p=curve(P_,16);m=sculpt(chain(list(p),list(1.35+.5*np.abs(np.linspace(-1,1,16))**1.5),.4).disp(lambda q:.34*fbm(q,.62,3,8)),V(-9.2,-1.6,-2.8),V(9.2,10,2.8),.30,3400,ICE);n=normals(m.v,m.f);k=np.clip((n[:,1:2]-.35)*3,0,1);m.c=(rgb('#7cc0ea')*(1-np.clip(m.v[:,1:2]/9,0,1))+rgb('#b6e2fb')*np.clip(m.v[:,1:2]/9,0,1))*(1-k)+rgb('#f0f8ff')*k;m.e=.10*(1-k[:,0]);o=[m]
    for i in range(13): x=U(-4.4,4.4);l=U(.6,1.8);y=6.3-abs(x)**2*.15;o.append(tube([(x,y,U(-.6,.6)),(x,y-l*.5,0),(x,y-l,0)],[.20,.10,.01],6,ICE2,e=.12))
    return join(o)
def totem_i():
    """a cairn with a light that never goes out"""
    seed(938);o=[]
    for i,(r,y) in enumerate(((.95,.25),(.78,.85),(.60,1.38),(.46,1.84))): o.append(snowcap(sculpt(ell((U(-.08,.08),y,U(-.08,.08)),(r,.36,r*.92)).disp(lambda p:.08*fbm(p,2,2,i)),V(-1.3,y-.6,-1.3),V(1.3,y+.6,1.3),.11,300,['#7f8da4','#93a0b5'][i%2],d=STONE),.8))
    return join(o+[orb((0,2.55,0),(.30,.38,.30),'#8ff0ff',12,e=1.)]+[box((np.cos(a)*.38,2.55,np.sin(a)*.38),(.04,.45,.04),.01,None,GOLD,m=.8) for a in(.8,2.36,3.93,5.5)]+[lathe([(0,0),(.52,0),(.34,.26),(0,.50)],8,GOLD,(0,2.98,0),m=.8)])
def lamp_i(): seed(939);return stand(0,2.8,GOLD,PINE[1],'#ffc06a','i')
# ---------------------------------------------------------------- the wide marsh
def stilthut():
    """house on tall legs, thatched, with a round porch over the water"""
    seed(951);F=2.3;o=[]
    for i in range(9): a=i*.698;o.append(rootl([(np.cos(a)*3.9,-2.2,np.sin(a)*3.9),(np.cos(a)*3.3,.6,np.sin(a)*3.3),(np.cos(a)*3.2,F,np.sin(a)*3.2)],(.20,.13),8,7))
    o+=[lathe([(0,F),(4.0,F),(4.0,F+.20),(0,F+.20)],26,OAK[1],d=PLANK),lathe([(0,F+.2),(2.65,F+.2),(2.75,F+1.4),(2.55,F+2.7),(0,F+2.7)],26,'#cfae72',d=PLASTR)]
    for i in range(13): a=i/13*6.283;o.append(rod_((np.cos(a)*2.72,F+.2,np.sin(a)*2.72),(np.cos(a)*2.60,F+2.75,np.sin(a)*2.60),.075,OAK[0],6,d=BARK))
    for k,(r,y,h) in enumerate(((4.1,F+2.35,1.5),(3.1,F+3.25,1.5),(2.0,F+4.2,1.7))):
        m=lathe([(r,y),(r*.98,y+.12),(r*.62,y+h*.62),(r*.25 if k<2 else .05,y+h)],40,['#b98d4a','#c99d55','#d8ae66'][k],d=TURF);q=np.arange(len(m.v));m.c=m.c*(.78+.34*g.random((len(m.v),1)));m.v[:,1]+=np.where(m.v[:,1]<y+.05,g.uniform(-.16,.05,len(m.v)),0);o.append(m)
    R_=lambda m:[x.tf((0,F+.2,0)) for x in m];o+=R_(door_(1.15,1.95,2.72,'#2f8f7a'))
    for a in(1.2,-1.2,2.4,-2.4): o+=glowin(F+1.55,2.70,.30,.40,a)
    for i in range(16):
        a=.42+i/15*5.44;o.append(rod_((np.sin(a)*3.85,F+.2,np.cos(a)*3.85),(np.sin(a)*3.85,F+1.05,np.cos(a)*3.85),.05,OAK[2],6,d=BARK))
    o.append(tube([(np.sin(a)*3.85,F+1.05,np.cos(a)*3.85) for a in np.linspace(.42,5.86,34)],.065,6,OAK[0],d=BARK))
    for i in range(9): o.append(box((0,F-.02-.27*i,4.15+.24*i),(.75,.055,.15),.02,col=pick(OAK,.08),d=PLANK))
    for s in(1,-1): o+=[rod_((s*.80,F+.1,4.0),(s*.80,-.4,6.35),.07,OAK[0],6,d=BARK),orb((s*1.5,F+1.35,3.65),(.18,.24,.18),'#8ff0d0',10,e=1.)]
    for i in range(12): a=i*.55;o.append(leaf((np.cos(a)*3.9,F+2.4,np.sin(a)*3.9),(np.cos(a)*.1,-1,np.sin(a)*.1),U(.5,1.2),.12,MOSS[0],LIME,(-np.sin(a),0,np.cos(a)),cup=.02,nu=3,nv=4))
    return join(o)
def bloomhut():
    """home inside a giant closed lily"""
    seed(952);o=[lathe([(0,-.4),(3.4,-.4),(3.5,.10),(3.2,.22),(0,.22)],30,'#3f8f5a',d=TURF)]
    for k,(n,t,l,w,c0,c1) in enumerate(((8,.62,4.4,1.45,'#4f9a5a','#a8d86a'),(7,.42,5.0,1.55,'#c8508e','#ffc0e0'),(7,.30,5.4,1.35,'#e07ab0','#fff0f8'))):
        for i in range(n):
            a=(i+.5*k)/n*6.283
            if k<2 and abs((a+np.pi)%6.283-np.pi)<.34: continue
            d=V(np.sin(a),0,np.cos(a));p0=d*(2.7-.28*k)+V(0,.15,0);sd=V(np.cos(a),0,-np.sin(a));m=sheet(lambda u,v:p0+V(0,l*v*(.98 if k else .72),0)+d*(1.15*np.sin(v*1.9)*(1-.2*k)-(1.9+.25*k)*v**2.1*(1 if k else .2))+sd*w*(2*u-1)*np.sin(np.pi*min(1.,.22+v*.76))**.7-d*.30*(2*u-1)**2,8,12,'#ffffff',True,d=TURF);q=np.vstack([m.uv]*2);x=np.abs(q[:,0]*2-1);m.c=np.clip((np.outer(1-q[:,1],rgb(c0))+np.outer(q[:,1],rgb(c1)))*(.84+.26*(1-x)**2)[:,None],0,1);m.e=.10*q[:,1];o.append(m)
    o+=[x.tf((0,.2,-.02)) for x in door_(1.15,1.95,2.88,'#2f8f7a')]
    for a in(1.0,-1.0,2.2,-2.2): d=V(np.sin(a),0,np.cos(a));o.append(orb(d*3.05+V(0,2.0,0),(.34,.42,.34),'#ffd98a',12,e=.85))
    for i in range(7): a=i*.9;o+=[tube([(np.cos(a)*.5,4.6,np.sin(a)*.5),(np.cos(a)*1.0,6.0,np.sin(a)*1.0)],.035,5,'#ffe27a'),orb((np.cos(a)*1.02,6.05,np.sin(a)*1.02),.15,'#ffe27a',8,e=.9)]
    return join(o)
def pad():
    """a leaf that carries a horse and its rider. Radius 3."""
    seed(953);n=44;P_=[];o=[]
    m=sheet(lambda u,v:V(np.cos(.16+u*5.96)*3*v,.04+.34*max(0,(v-.86)/.14)**2-.05*(1-v),np.sin(.16+u*5.96)*3*v),n,9,'#ffffff',True,d=TURF);q=np.vstack([m.uv]*2);ve=np.clip(np.cos(q[:,0]*17*2*np.pi),0,1)**7;m.c=np.clip((np.outer(1-q[:,1],rgb('#8fd06a'))+np.outer(q[:,1],rgb('#2f8a56')))*(.90+.32*ve*(1-.4*q[:,1]))[:,None],0,1);r_=np.clip((q[:,1]-.90)/.08,0,1)[:,None];m.c=m.c*(1-r_)+rgb('#d0608a')*r_;o.append(m);o.append(rootl([(0,0,0),(.3,-1.5,.2),(0,-3.4,0)],(.22,.14),7,6));return join(o)
def lotus():
    seed(954);o=[]
    for k,(n,t,l,c0,c1) in enumerate(((9,1.5,1.05,'#d8508e','#ffc0e0'),(8,.8,.98,'#ff8fc4','#ffe4f2'),(6,.35,.8,'#ffb8d8','#ffffff'))):
        for i in range(n): a=(i+.5*k)/n*6.283;o.append(leaf((np.cos(a)*.10,.10,np.sin(a)*.10),(np.cos(a)*t,1,np.sin(a)*t),l,.30,c0,c1,(np.sin(a),0,-np.cos(a)),.14,.16))
    return join(o+[orb((0,.34,0),(.24,.20,.24),'#ffe27a',12,e=.9)])
def reeds():
    seed(955);o=[]
    for i in range(15):
        a,r=U(0,6.28),.75*np.sqrt(U(0,1));x,z=np.cos(a)*r,np.sin(a)*r;h=U(1.5,2.9);lx,lz=U(-.3,.3),U(-.3,.3);m=tube(curve([V(x,-.8,z),V(x+lx*.3,h*.5,z+lz*.3),V(x+lx,h,z+lz)],6),np.linspace(.030,.012,6),4,'#5f9a4a',d=TURF);m.w=np.clip(m.v[:,1]*.25,0,.6);o.append(m)
        if i%2: q=tube([(x+lx,h-.10,z+lz),(x+lx*1.05,h+.18,z+lz*1.05),(x+lx*1.1,h+.42,z+lz*1.1)],[.055,.075,.045],7,'#8a5a34',d=TURF);q.w=np.full(len(q.v),.6);o.append(q)
        else: f=leaf((x,.2,z),(lx*2,1,lz*2),h*.85,.055,'#3f7f3f','#a8d86a',(np.sin(a),0,-np.cos(a)),cup=.12,nu=3,nv=6);f.w=np.clip(f.v[:,1]*.25,0,.6);o.append(f)
    return join(o)
def mangroot():
    """the legs of a tree that walks into the water; the crown is stamped above it"""
    seed(956);o=[rootl([(0,2.4,0),(.15,4.4,.1),(-.05,6.4,0)],(.52,.34),10,11)]
    for i in range(9): a=i*.698+U(-.2,.2);r=U(1.7,2.7);o.append(rootl([(np.cos(a)*r,-1.8,np.sin(a)*r),(np.cos(a)*r*.86,.8,np.sin(a)*r*.86),(np.cos(a)*.62,2.3,np.sin(a)*.62),(np.cos(a)*.18,3.3,np.sin(a)*.18)],(.13,.27),12,7))
    for i in range(9): a=i*2.4;o.append(leaf((np.cos(a)*.7,2.9-.1*i*.5,np.sin(a)*.7),(np.cos(a)*.3,-1,np.sin(a)*.3),U(.6,1.5),.14,MOSS[0],LIME,(np.sin(a),0,-np.cos(a)),cup=.02,nu=3,nv=5))
    return join(o)
def netstall():
    seed(957);o=[]
    for x in(-1.7,1.7):
        for z in(-1.1,1.1): o.append(rootl([(x*1.05,-.8,z),(x,1.4,z),(x*.95,2.7,z*.9)],(.11,.08),8,7))
    for s in(1,-1):
        for i in range(5): o.append(leaf((-1.65+.82*i,3.15,0),(0,-.42,s),1.85,.55,'#2f8a56' if i%2 else '#d8508e','#a8e08a' if i%2 else '#ffd0e6',(1,0,0),.05,-.05))
    o+=[box((0,.88,.65),(1.7,.06,.45),.02,col=OAK[2],d=PLANK),box((0,.45,.65),(1.6,.40,.36),.03,col=OAK[0],d=PLANK)]+[orb((-1.4+.31*i,1.03,.65+.14*(-1)**i),(.13,.11,.13),['#e8f4ff','#8ff0d0','#ffb0d8'][i%3],10,e=.25,m=.2) for i in range(10)]+[orb((x,2.5,.6),(.14,.18,.14),'#8ff0d0',10,e=1.) for x in(-1.1,1.1)]
    return join(o)
def pearl():
    """a shell with a light in it"""
    seed(958);o=[]
    for s,a in((1,-52),(-1,8)): m=sheet(lambda u,v:V(np.sin((u-.5)*2.6)*1.0*v,.26*np.sin(v*2.6)*(1 if s>0 else -1),(np.cos((u-.5)*2.6)*1.0)*v-.5),19,9,'#ffffff',True,d=STONE);q=np.vstack([m.uv]*2);r_=.5+.5*np.cos(q[:,0]*11*2*np.pi);m.c=np.clip((np.outer(1-q[:,1],rgb('#9a6fd0'))+np.outer(q[:,1],rgb('#f4d8f2')))*(.78+.30*r_)[:,None],0,1);o.append(m.tf((0,.32,0),rot('x',a)))
    o+=[orb((0,.52,.12),.30,'#dffcff',14,e=.85,m=.2)]+[orb((np.cos(a)*.75,.10,np.sin(a)*.75),.10,'#8ff0d0',8,e=.8) for a in(1,2.4,4.2,5.3)]
    return join(o)
def motherlotus():
    """the oldest flower of the marsh: twenty metres of petals on a crown of roots"""
    seed(959);o=[]
    for i in range(11): a=i/11*6.283;d=V(np.cos(a),0,np.sin(a));o.append(rootl([d*11+V(0,-1.4,0),d*7.5+V(0,1.7,0),d*3.6+V(0,2.6,0),d*1.2+V(0,1.4,0)],(.34,.72),14,8))
    for k,(n,t,l,w,c0,c1) in enumerate(((11,1.7,10.,2.5,'#b0407e','#ff9fd0'),(9,.95,9.4,2.4,'#d8609e','#ffc8e6'),(8,.45,8.4,2.1,'#f08fc0','#fff0fa'))):
        for i in range(n): a=(i+.5*k)/n*6.283;o.append(leaf((np.cos(a)*1.2,2.4,np.sin(a)*1.2),(np.cos(a)*t,1,np.sin(a)*t),l,w,c0,c1,(np.sin(a),0,-np.cos(a)),.16,.18,9,14))
    o+=[orb((0,4.6,0),(1.7,1.5,1.7),'#ffe27a',20,e=.75)]+[orb((np.cos(i*2.4)*(1.9+.1*(i%3)),5.4+.5*(i%3),np.sin(i*2.4)*(1.9+.1*(i%3))),.24,'#fff2b0',8,e=1.) for i in range(18)]
    return join(o)
def lamp_m(): seed(960);return stand(0,2.7,'#d8508e',OAK[1],'#8ff0d0','m')
PACKS=dict(ways='seg_sand seg_sand_lo seg_ice seg_ice_lo seg_plank seg_plank_lo gate_sand gate_ice gate_marsh',solmara='dome windtower bazaar palm cactus column column_b sunarch well amber ribs lamp_s',frostveil='lodge_i longhall snowdome furstall icespire icegem icearch totem_i lamp_i',nympha='stilthut bloomhut pad lotus reeds mangroot netstall pearl motherlotus lamp_m')
PACKS={k:v.split() for k,v in PACKS.items()}
def make(k):
    np.random.seed(1)
    try: m=globals()[k[:-3]](True) if k.endswith('_lo') else globals()[k]()
    except Exception:
        import traceback;print('FAIL',k,traceback.format_exc()[-600:],flush=True);return None
    s=float(np.ptp(m.v,0).max());bake_ao(m,16 if s>7 else 24,min(2.2,max(.25,s*.25)),.75,None if k.startswith('seg') or k in('pad','mangroot','motherlotus') else -.02);m.ao=.30+.70*m.ao;return m
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    ks=sys.argv[1].split(',') if len(sys.argv)>1 else sum(PACKS.values(),[])
    with ProcessPoolExecutor(4) as ex: ms=dict(zip(ks,ex.map(make,ks)))
    if any(m is None for m in ms.values()): sys.exit(1)
    for k,m in ms.items(): print(k,len(m.f),m.v.min(0).round(1),m.v.max(0).round(1))
    for p,L in PACKS.items():
        if all(k in ms for k in L): write_glb(OUT+p+'.glb',{k:ms[k] for k in L})
