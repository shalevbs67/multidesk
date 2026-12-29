"""The founder's folding house: every wall and roof half is its own piece with its hinge at the origin, so the game can unfold it.
usage: pocket.py [name,name]"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from more import *
HW,HL,EH,RH=2.35,2.55,2.35,1.95   # half width, half length, eaves, height of the roof
STAR='#8fe4ff'
def filig(w,h,z,n=3): return [tube([(x+np.sin(t*6.28)*.10,y0+t*h,z) for t in np.linspace(0,1,9)],.018,5,GOLD,m=.9) for x in np.linspace(-w,w,n) for y0 in(0,)]
def pk_cube():
    """the house while it is in the pocket: a little chest with a glowing roof"""
    o=[box((0,.13,0),(.15,.12,.16),.02,col=CREAM,d=PLASTR)]+[box((s*.15,.13,t*.16),(.022,.13,.022),.006,col=GOLD,m=.9) for s in(1,-1) for t in(1,-1)]
    o+=[up(sheet(lambda u,v:[s*.21*(1-v),.24+.17*v,(u-.5)*.42],3,3,TERRA,True,d=TILE)) for s in(1,-1)]+[tube([(0,.42,-.21),(0,.42,.21)],.016,6,GOLD,m=.9),box((0,.11,.165),(.045,.08,.01),.004,col=GLOW,e=.95),gem(.12,.035,6,STAR,.5,e=.95).tf((0,.42,0))]
    return join(o)
def pk_base():
    o=[wall((0,-.35,0),(HW+.18,.47,HL+.18),WARM[1],STONE),box((0,.14,0),(HW+.24,.05,HL+.24),.03,col=WARM[2],d=STONE)]
    o+=[box((0,.20,(i-5)*.47),(HW-.05,.03,.225),.01,col=pick(OAK),d=PLANK) for i in range(11)]
    # steps, a little path and boxes of flowers that travel with the house
    o+=[box((0,-.02-.13*j,HL+.50+.32*j),(.80+.14*j,.10,.30),.03,col=pick(WARM),d=STONE) for j in range(2)]
    for x in(-1.62,1.62): o+=[box((x,.13,HL+.52),(.55,.16,.20),.03,col=pick(OAK),d=WOOD)]+[q for i in range(3) for q in bush((x-.34+.34*i,.36,HL+.52),.15,5)]+flowers((x,.50,HL+.52),.34,14)
    o+=[hoop(.055,.012,GOLD,.17,(s*(HW+.05),z)) for s in(1,-1) for z in(-1.4,1.4)]
    return join(o)
def skirt(w): return [box((0,.42,.10),(w,.42,.05),.02,col='#7a5233',d=PLANK),box((0,.87,.12),(w,.05,.07),.02,col=OAK[0],d=WOOD)]
def pk_side():
    """wall of a long side, +z is outside, hinge along its foot"""
    seed(911);w=HL;o=[wall((0,EH/2,0),(w,EH/2,.07),CREAM,PLASTR)]+skirt(w)+[box((x,EH/2,.03),(.10,EH/2,.12),.03,col=pick(OAK),d=WOOD) for x in(-w+.08,0,w-.08)]+[box((0,EH-.07,.03),(w,.09,.13),.03,col=pick(OAK),d=WOOD)]
    for x in(-1.28,1.28): o+=[q.tf((x,1.08,.08)) for q in awin(.78,.66,stone_=False,box_=True,shut=TEAL)]
    return join(o)
def pk_front():
    seed(912);w=HW;o=[wall((0,EH/2,0),(w,EH/2,.07),CREAM,PLASTR),gable(w,.07,EH,RH,CREAM,1),gable(w,-.07,EH,RH,CREAM,-1).tf((0,0,-.14))]+skirt(w)+[box((s*(w-.02),EH/2,.02),(.13,EH/2,.13),.03,col=pick(OAK),d=WOOD) for s in(1,-1)]
    o+=[box((0,EH,.08),(w,.09,.07),.03,col=pick(OAK),d=WOOD),box((0,EH+.62,.10),(w*.62,.06,.05),.02,col=pick(OAK),d=WOOD)]+[beam((s*w*.5,EH+.05,.10),(s*.12,EH+.62,.10),.05,OAK) for s in(1,-1)]
    o+=[q.tf((0,.24,.10)) for q in adoor(1.02,1.36,'#3b6f8a')[:-2]]+[q.tf((x,1.12,.08)) for x in(-1.55,1.55) for q in awin(.52,.58,stone_=False)]
    c=V(0,EH+1.08,.10);o+=[lathe([(0,0),(.27,0)],20,GLOW,e=.8).tf(c,rot('x',90)),tube([c+V(np.cos(a)*.29,np.sin(a)*.29,.02) for a in np.linspace(0,6.283,20,endpoint=False)],.045,7,GOLD,closed=True,m=.9)]
    # small canopy with a hanging lantern
    o+=[up(sheet(lambda u,v:[(u-.5)*1.7,2.42-.30*v+.05*np.sin(u*3.14),.08+.75*v],7,4,TERRA,True,d=TILE)),beam((-.78,1.9,.10),(-.78,2.16,.75),.04,OAK),beam((.78,1.9,.10),(.78,2.16,.75),.04,OAK)]+[lantern().tf((.62,1.86,.62),None,1.15)]
    return join(o)
def pk_back():
    seed(913);w=HW;o=[wall((0,EH/2,0),(w,EH/2,.07),CREAM,PLASTR),gable(w,.07,EH,RH,CREAM,1),gable(w,-.07,EH,RH,CREAM,-1).tf((0,0,-.14))]+skirt(w)+[box((s*(w-.02),EH/2,.02),(.13,EH/2,.13),.03,col=pick(OAK),d=WOOD) for s in(1,-1)]
    o+=[box((0,EH,.08),(w,.09,.07),.03,col=pick(OAK),d=WOOD),box((0,EH+.62,.10),(w*.62,.06,.05),.02,col=pick(OAK),d=WOOD)]+[q.tf((-.9,1.08,.08)) for q in awin(1.0,.72,stone_=False,box_=True,shut=TEAL)]
    for i in range(70): t=U()**1.1;o.append(blob((1.55+U(-.5,.55)*(1-t*.5),t*3.0,.15+U(0,.06)),U(.07,.15),pick(LEAFS),(1,1,.5),w=.1))
    return join(o)
def pk_roof():
    """one half of the roof; the hinge runs along the eaves, the ridge is at -x. Closed as it stands"""
    seed(914);ov=.42;L=HL+.42;S=lambda t,u,k=0:[-(HW)*t+ov*(1-t)*1.0,RH*(.45*t+.55*t**1.7)-ov*.32*(1-t)+.10*(2*u-1)**2*(.4+.6*t)-k,(2*u-1)*L]
    o=[vary(up(sheet(lambda u,v:S(v,u),15,10,TERRA,False,d=TILE)),.09),up(sheet(lambda u,v:S(v,u,.13),5,7,'#6b4730',False,d=PLANK),(0,-1,0))]
    for i in range(19): p=V(*S(.01,(i+.5)/19));o.append(lbox(p+V(.03,-.05+U(-.01,.01),0),(.11,.045,.145),rot('z',-18),tn(TERRA,.09),d=STONE))
    for e in(0,1):
        q=1 if e else -1;pt=[V(*S(t,e))+V(0,-.04,q*.03) for t in np.linspace(0,1,8)]
        for a,b in zip(pt,pt[1:]): o+=[beam(a,b,.07,OAK),beam(a+V(0,.09,q*.02),b+V(0,.09,q*.02),.026,[GOLD])]
        c=pt[0];o.append(tube([c,c+V(.16,-.02,0),c+V(.24,.10,0),c+V(.18,.20,0)],[.055,.05,.04,.018],6,GOLD,m=.85))
    return join(o)
def pk_top():
    """ridge, chimney, weather vane: stands at the height of the ridge"""
    seed(915);L=HL+.42;rg=[V(0,.10*(2*u-1)**2+.03,(2*u-1)*L) for u in np.linspace(0,1,9)];o=[tube(rg,.10,8,WARM[1],d=STONE)]+[ball_(a*.5+b*.5+V(0,.12,0),.05,GOLD,8,m=.9) for a,b in zip(rg,rg[1:])]
    o+=[wall((-1.05,-.25,-1.1),(.26,.82,.24),WARM[1],MASON),box((-1.05,.60,-1.1),(.34,.07,.32),.03,col=WARM[2],d=STONE),lathe([(.11,.66),(.14,.70),(.10,.94),(.13,.98),(0,.98)],10,'#b5603f',(-1.05,0,-1.1),d=STONE)]
    for s in(1,-1): z=s*L;o+=[ball_((0,.28,z),.10,GOLD,12,m=.9),lathe([(.05,.32),(.08,.40),(.02,.52),(0,.80)],8,GOLD,(0,0,z),m=.9)]
    return join(o+[gem(.52,.13,6,STAR,.5,e=.95).tf((0,.30,0)),rim(.24,.02,GOLD,.42)])
POCKET=dict(pk_cube=pk_cube,pk_base=pk_base,pk_side=pk_side,pk_front=pk_front,pk_back=pk_back,pk_roof=pk_roof,pk_top=pk_top)
def make(k):
    np.random.seed(1);m=POCKET[k]();s=float(np.ptp(m.v,0).max());bake_ao(m,20,min(1.4,max(.2,s*.25)),.7,None);m.ao=.34+.66*m.ao;return m
if __name__=='__main__':
    ks=sys.argv[1].split(',') if len(sys.argv)>1 else list(POCKET);ms={k:make(k) for k in ks}
    for k,m in ms.items(): print(k,len(m.f),m.v.min(0).round(2),m.v.max(0).round(2))
    if len(sys.argv)<2: write_glb(OUT+'pocket.glb',ms);print(os.path.getsize(OUT+'pocket.glb')//1024,'KB')
