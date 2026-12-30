"""Everything for the land the founder prepares: the house of thirty homes, shops, workshops, gardens, terrace walls, street signs, the wheels a house travels on, the log raft and the dragon's sled.
usage: land.py [name,name]"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from crew import *
from town import awn
import more as MR_
from settle import foliage
DOORS=['#3a5fa0','#7a2f3c','#3f7a4a','#6a4aa8','#c5603a','#2c7f94','#b0506a','#8a6a2a','#4a6fa8','#5d8f4a']
turn=lambda L,a,p=(0,0,0),s=1.:[m.tf(p,rot('y',a),s) for m in L]
# ---------------------------------------------------------------- the house of thirty homes
def pane(w,h,shut=None,box_=False):
    """a light window for a house with a hundred of them"""
    o=[lbox((0,h/2,.0),(w/2,h/2,.02),None,GLOW,e=.6)]+[lbox((x,h/2,.05),(a,b,.05),None,pick(OAK),d=WOOD) for x,a,b in((-w/2,.05,h/2+.05),(w/2,.05,h/2+.05),(0,.022,h/2))]+[lbox((0,y,.05+.03*(y==0)),(w/2+.08*(y==0),.04,.05+.05*(y==0)),None,pick(OAK),d=WOOD) for y in(0,h)]+[lbox((0,h*.55,.04),(w/2,.02,.03),None,OAK[2],d=WOOD)]
    if shut: o+=[lbox((s*(w/2+.23),h/2,.06),(.17,h/2,.03),rot('y',-s*16),tn(shut),d=PLANK) for s in(1,-1)]
    return o+([lbox((0,-.16,.16),(w/2+.06,.10,.11),None,OAK[1],d=PLANK)]+[orb((x,-.02+U(0,.05),.17),.09,pick(BLO_),6,(1,.8,1),w=.2) for x in np.linspace(-w/2,w/2,5)] if box_ else [])
BLO_=['#ff7fbd','#ffc2e2','#ffffff','#ffd45e','#ff8f6b','#79bf52','#5fae45']
def flatdoor(col,i):
    """one home: its own door, a lit window beside it, a pot of flowers"""
    return [lbox((0,.84,.0),(.42,.84,.035),None,tn(col),d=PLANK),lbox((0,1.42,.03),(.2,.12,.02),None,GLOW,e=.7),lbox((.28,.85,.05),(.03,.03,.03),None,GOLD,m=.9),lbox((0,1.74,.05),(.54,.07,.08),None,pick(OAK),d=WOOD)]+[lbox((s*.47,.85,.04),(.06,.87,.07),None,pick(OAK),d=WOOD) for s in(1,-1)]+[lbox((s*.2,.6,.035),(.13,.3,.015),None,tn(col,.12),d=PLANK) for s in(1,-1)]+[q.tf((1.02,.78,0)) for q in pane(.7,.85,None,i%3==0)]+([lathe([(0,0),(.13,0),(.17,.24),(.14,.24)],7,TERRA,(-.72,0,.24))]+[orb((-.72+U(-.12,.12),.32+U(0,.12),.24+U(-.1,.1)),.09,pick(BLO_),6,w=.2) for _ in range(5)] if i%2 else [])
def gallery(x0,x1,z,y,dep=1.15):
    """wooden walk along the doors, with posts, rail and flowers"""
    n=max(2,int(round((x1-x0)/2.4)));X=np.linspace(x0,x1,n+1);c=(x0+x1)/2;w=(x1-x0)/2
    return [box((c,y-.06,z+dep/2),(w,.06,dep/2),.02,col=OAK[2],d=PLANK),box((c,y+.92,z+dep-.06),(w,.05,.06),.02,col=OAK[1],d=WOOD),lbox((c,y+.14,z+dep-.06),(w,.03,.04),None,OAK[0],d=WOOD)]+[lbox((x,y+.52,z+dep-.06),(.028,.38,.022),None,pick(OAK),d=WOOD) for x in np.linspace(x0+.2,x1-.2,int((x1-x0)/.42))]+[lbox((x,y+1.2,z+dep-.06),(.075,1.32,.075),None,pick(OAK),d=WOOD) for x in X]
def l_thirty():
    """a long friendly inn-like house around a court: ten doors on each of three floors"""
    seed(1301);o=[];H=[0,2.75,5.45];W,L=9.9,2.55;zc=-2.25;E=8.15
    o+=[m.tf((0,0,zc)) for m in [wall((0,1.35,0),(W,1.35,L)),wall((0,.16,0),(W+.12,.2,L+.12),WARM[1],STONE),wall((0,5.45,0),(W+.02,2.7,L+.02),CREAM,PLASTR)]+frame(W+.02,L+.02,2.75,8.1,10,3)]
    o+=[m.tf((0,0,zc),rot('y',90)) for m in groof(2*L,2*W,3.3,E,TERRA,.7,.2,False)+[gable(L,W,E,3.2,CREAM,q) for q in(1,-1)]]
    F=zc+L+.04;X=np.linspace(-8.1,7.0,6)
    n=0
    for fl,y in enumerate(H):
        for x in X: o+=[q.tf((x,y+.02,F)) for q in flatdoor(DOORS[n%10],n)];n+=1
        if fl: o+=gallery(-W,W,F,y)
    for y in(0.95,3.75,6.45): o+=[q.tf((x,y,zc-L-.04),rot('y',180)) for x in np.linspace(-8,8,7) for q in pane(.8,1.05,[TEAL,BLUE][int(y)%2])]
    # two wings with their gables towards the street
    for s in(1,-1):
        cx=s*13.3;w,l=3.25,4.6;col=[ROSE,SAGE][s>0];rf=[PLUM,TEAL][s>0];B=[wall((0,1.35,0),(w,1.35,l)),wall((0,.16,0),(w+.12,.2,l+.12),WARM[1],STONE)]+quoins(w,l,0,2.7)+[wall((0,5.45,0),(w+.14,2.7,l+.14),col,PLASTR)]+frame(w+.14,l+.14,2.75,8.1,4,5)+corbels(w,l,2.7,6,1)
        for q in(1,-1): B+=[gable(w+.14,l+.14,8.1,3.9,col,q),box((0,8.1+1.5,q*(l+.18)),(.08,1.5,.07),.02,col=pick(OAK),d=WOOD)]
        B+=groof(2*w+.28,2*l+.28,3.9,8.1,rf,.6,.2)
        for fl,y in enumerate(H):
            z=l+(.04 if fl==0 else .19)
            for x in(-1.75,.75): B+=[q.tf((x,y+.02,z)) for q in flatdoor(DOORS[n%10],n)];n+=1
            if fl: B+=gallery(-w,w,z,y,1.0)
        for y in(1.05,3.8,6.5): B+=[q.tf((s*(w+(.03 if y<2 else .17)),y,z),rot('y',90*s)) for z in(-2.6,0,2.6) for q in pane(.8,1.05,None,y>3)]
        B+=[q.tf((0,9.0,l+.2)) for q in pane(.85,.95)];o+=[m.tf((cx,0,.1)) for m in B]
        # stairs up the inner corner
        for f in(0,1):
            y0,y1=H[f],H[f+1];
            for k in range(9): t=(k+.5)/9;o.append(box((s*(9.55-t*2.6),y0+(y1-y0)*(k+1)/9-.05,F+1.72),(.17,.045,.46),.01,col=OAK[2],d=PLANK))
            o+=[beam((s*9.7,y0+.0,F+z_),(s*6.85,y1-.05,F+z_),.055,OAK) for z_ in(1.26,2.18)]+[beam((s*9.7,y0+.95,F+2.18),(s*6.85,y1+.9,F+2.18),.04,OAK)]+([post(s*6.9,F+2.18,y1+.9,.06),post(s*9.7,F+2.18,y0+.95,.06)])
            if f: o+=[box((s*9.55,y0-.06,F+1.72),(.5,.06,.6),.02,col=OAK[2],d=PLANK)]
            o+=[box((s*6.6,y1-.06,F+1.72),(.45,.06,.6),.02,col=OAK[2],d=PLANK)]
    for x,z in((-6.2,-2.6),(0.4,-1.7),(6.4,-2.6)): o+=chimney(x,z,E+1.4,E+4.2)
    for x in(-4.2,4.2): o+=dormer(1.5,1.3,E+.9,x,zc+L-.55,0,TERRA)
    # shared court: a round well bench, washing on a line, benches, lamps
    o+=drift(-W,W,E+.05,F+.6,46,.13,.9)+[lathe([(0,0),(1.05,0),(1.05,.42),(.8,.46),(.8,.2),(0,.2)],18,WARM[1],(0,0,4.0),d=STONE)]+bush((0,.5,4.0),.62,9)+flowers((0,.78,4.0),.72,26)
    for s in(1,-1): o+=[box((s*3.1,.44,4.2),(.85,.045,.22),.015,col=OAK[2],d=PLANK)]+[box((s*3.1+q*.65,.22,4.2),(.05,.22,.18),.02,col=OAK[0],d=WOOD) for q in(1,-1)]+[m.tf((s*5.6,0,4.0)) for m in lampost_((0,0),2.4)]
    return join(o)
# ---------------------------------------------------------------- trade
def l_shop():
    """corner shop: open counter under a striped awning, bread and fruit"""
    seed(1311);o=[m.tf((0,0,-1.0)) for m in hutch(2.5,2.1,2.75,2.5,'#f3d9b0',TEAL,1311,None,'#7a2f3c',(),shut=TEAL,chim=(1.4,-.9))]
    o+=[box((0,1.75,1.14),(1.9,.72,.05),.02,None,'#4a2f1e'),box((0,1.75,1.18),(1.8,.62,.02),.01,None,GLOW,e=.5)]+[beam((x,1.0,1.2),(x,2.5,1.2),.06,OAK) for x in(-1.9,1.9)]
    a=stripes(cloth_(lambda u,v:[(u-.5)*4.6,2.72-.62*v-.05*abs(np.sin(u*np.pi*7))*v,1.1+1.55*v],29,6,'#fff1d6'),0,.33,'#fff1d6','#2c7f94');a.w=np.zeros(len(a.v));o+=[a]+[beam((s*2.2,1.2,1.15),(s*2.2,2.12,2.6),.035,OAK) for s in(1,-1)]
    o+=[box((0,.92,2.0),(1.9,.05,.42),.02,col=OAK[2],d=PLANK),box((0,.46,2.0),(1.82,.44,.36),.03,col='#2c7f94',d=PLANK)]
    for i in range(5): x=-1.5+.75*i;o+=[box((x,1.02,2.05),(.31,.07,.28),.02,rot('x',12),OAK[0],d=PLANK)]+[blob((x+U(-.2,.2),1.12+U(0,.05),2.05+U(-.18,.18)),.085,['#e0a45a','#e2453c','#ffb52e','#79bf52','#d98a4a'][i],(1.2,.85,1)) for _ in range(11)]
    o+=barrel((-2.5,0,1.9),.9)+crate((2.5,0,1.8),.32,12)+[blob((2.5+U(-.2,.2),.68,1.8+U(-.2,.2)),.10,'#e2453c') for _ in range(8)]
    return join(o+sign_(IC('#7a2f3c',[(-.2,-.04),(-.1,.12),(.1,.12),(.2,-.04),(-.2,-.04)],[(-.08,.0),(-.04,.1)],[(.05,.0),(.09,.1)]),2.35,2.35,1.6)+[m.tf((0,2.3,1.9),None,1.2) for m in[lantern()]])
def l_tea():
    """tea house: round moon door, veranda, two tables under parasols"""
    seed(1312);o=[m.tf((0,0,-1.5)) for m in hutch(2.6,1.9,2.6,2.3,ROSE,'#b0506a',1312,None,shut='#b0506a')]
    o+=[tube([(np.cos(a)*.98,1.12+np.sin(a)*.98,.46) for a in np.linspace(0,6.283,30,endpoint=False)],.10,7,OAK[0],closed=True,d=WOOD),lathe([(0,0),(.94,0)],28,GLOW,e=.55).tf((0,1.12,.44),rot('x',90)),box((0,.95,.5),(.42,.92,.04),.02,None,'#4a2f1e')]
    o+=[box((0,.10,1.1),(2.8,.10,.75),.03,col=OAK[2],d=PLANK)]+[post(x,1.75,2.5,.08) for x in(-2.7,-1.35,1.35,2.7)]+[beam((-2.9,2.5,1.75),(2.9,2.5,1.75),.07,OAK),vary(up(sheet(lambda u,v:[(u-.5)*6.1,2.55+.55*(1-v)+.04*np.sin(v*np.pi),.35+1.75*v],15,6,'#b0506a',False,d=TILE)),.08),up(sheet(lambda u,v:[(u-.5)*6.0,2.47+.55*(1-v),.35+1.75*v],3,3,'#6b4730',False,d=PLANK),(0,-1,0))]
    for i,x in enumerate((-2.0,-.7,.7,2.0)): o+=[tube([(x,2.5,1.75),(x,2.25,1.75)],.01,4,ROPE),lathe([(0,0),(.10,.02),(.18,.16),(.18,.26),(.10,.40),(0,.42)],12,['#ff8f6b','#ffd45e'][i%2],(x,1.85,1.75),e=.85)]
    for s,c in((-1,'#ffd45e'),(1,'#8fd4ff')): x=s*2.6;P=lathe([(0,2.42),(.5,2.28),(1.0,2.02)],10,c,(x,0,2.6),d=CLOTH);o+=[up(P),up(lathe([(1.0,2.0),(.5,2.26),(0,2.40)],10,'#fff1d6',(x,0,2.6),d=CLOTH),(0,-1,0)),tube([(x,0,2.6),(x,2.45,2.6)],.035,6,OAK[2]),lathe([(0,.66),(.5,.66),(.5,.72),(0,.72)],16,OAK[2],(x,0,2.6),d=PLANK)]+[lathe([(0,0),(.17,0),(.19,.42),(0,.42)],10,OAK[0],(x+np.sin(a)*.78,0,2.6+np.cos(a)*.78),d=WOOD) for a in(.6,2.7,4.8)]+[m for q in(-.2,.2) for m in jar((x+q,.72,2.6),.07,.11,'#ffffff')]+jar((x,.72,2.78),.10,.2,'#5fc0a0')
    return join(o+bush((-2.9,.1,.3),.35,5)+flowers((-2.9,.35,.3),.4,10)+bush((2.9,.1,.3),.35,5)+flowers((2.9,.35,.3),.4,10)+sign_(IC('#3f7a4a',[(-.14,.08),(-.10,-.12),(.10,-.12),(.14,.08),(-.14,.08)],[(.14,.04),(.22,.0),(.12,-.06)]),1.0,2.0,2.1))
def l_hall():
    """covered market on six posts, two laden tables"""
    seed(1313);o=[lathe([(0,0),(5.1,0),(5.1,.09),(4.9,.13),(0,.13)],8,WARM[1],d=STONE).tf((0,0,0),rot('y',22.5),(1,1,.8))]
    o+=[m for x in(-3.6,0,3.6) for z in(-2.6,2.6) for m in[lathe([(0,.1),(.30,.1),(.26,.5),(.16,.6),(.14,2.9),(0,2.9)],8,OAK[1],(x,0,z),d=WOOD),beam((x,2.2,z),(x+.7*(1 if x<0 else -1 if x>0 else 1),2.95,z),.06,OAK),beam((x,2.2,z),(x,2.95,z-.6*np.sign(z)),.06,OAK)]]+[beam((-3.9,3.0,z),(3.9,3.0,z),.12,OAK) for z in(-2.6,2.6)]+[beam((x,3.0,-2.8),(x,3.0,2.8),.10,OAK) for x in(-3.6,0,3.6)]
    o+=[m.tf((0,0,0),rot('y',90)) for m in groof(5.4,7.6,2.3,3.05,TERRA,.55,.18)]+[m.tf((0,0,0),rot('y',90)) for s in(1,-1) for m in[gable(2.7,3.8,3.05,2.3,'#8a5a34',s)]]
    for x,c in((-1.8,0),(1.8,1)): o+=table_((x,.1,-1.0),1.2,.5,.84)+[blob((x+U(-1,1),1.05,-1.0+U(-.36,.36)),U(.08,.13),pick([['#ff9a4a','#e2453c','#79bf52','#ffd45e'],['#d8c39a','#8fb8d8','#b184ff','#f6e6c4']][c]),(1,.85,1)) for _ in range(26)]+[cloth_(lambda u,v,x=x,c=c:[x+(u-.5)*2.5,.93-.5*v,-.48+.03*np.sin(u*16)*v],20,4,['#2f63b4','#d8506a'][c])]
    o+=crate((-3.0,.1,1.4),.36,10)+crate((3.0,.1,1.5),.34,-14)+barrel((2.3,.1,1.9),.9)+sack((-2.2,.36,1.7),.3)+banner((-3.6,2.9,2.7),(0,2.9,2.7),['#ff7fbd','#ffd45e','#8fe4ff','#79bf52'],8,.3)+banner((0,2.9,2.7),(3.6,2.9,2.7),['#ffd45e','#8fe4ff','#79bf52','#ff7fbd'],8,.3)
    return join(o+[m.tf((x,2.75,0),None,1.5) for x in(-1.8,1.8) for m in[lantern()]])
# ---------------------------------------------------------------- work
def l_wheel():
    """cartwright: timbered shed with a great wheel, planks and a bench"""
    seed(1321);o=[m.tf((-1.2,0,-1.0)) for m in hutch(2.1,1.8,2.5,2.2,CREAM,'#9a6a3a',1321,.4,'#2c7f94',(-1.0,),chim=(-1.2,-.6))]
    o+=[m.tf((2.5,1.12,.1),rot('y',14),2.1) for m in[wheel(.52)]]+[beam((2.5,0,-.5),(2.5,1.2,.1),.08,OAK),beam((2.5,0,.7),(2.5,1.2,.1),.08,OAK)]
    o+=table_((1.6,0,2.4),1.0,.36,.82)+[m.tf((1.2,1.0,2.4),rot('x',84),.62) for m in[wheel(.52)]]+[box((2.2,.92,2.4),(.22,.05,.09),.01,col='#d9a86a',d=PLANK)]
    o+=[box((-3.4+.02*i,1.1,.6+.16*i),(.03,1.1,.10),.01,rot('z',-6),pick(['#d9a86a','#c49a66','#b58a58']),d=PLANK) for i in range(6)]+[m.tf((-2.6+.55*i,.42,1.55),rot('y',90)@rot('x',14),.78) for i in range(3) for m in[wheel(.52)]]
    for i in range(30): o.append(blob((1.6+U(-1.1,1.1),.03,2.9+U(-.4,.8)),U(.04,.09),'#f0d09a',(1,.2,.6)))
    return join(o+sign_([m.tf((0,0,.03),rot('y',90),.42) for m in[wheel(.52)]],.95,2.15,1.5)+lampost_((3.4,2.6)))
def l_weave():
    """weaving and dye house: vats of colour, bright cloth on tall racks"""
    seed(1322);o=[m.tf((0,0,-1.4)) for m in hutch(2.4,1.8,2.6,2.3,'#e6dcf4',PLUM,1322,0,'#c5603a',(-1.6,1.6),shut=PLUM)]
    for x,c in((-2.6,'#d8506a'),(0,'#3f7fe0'),(2.6,'#ffc04a')): o+=[lathe([(0,0),(.46,0),(.54,.72),(.48,.72),(0,.55)],16,OAK[1],(x,0,2.2),d=PLANK),hoop(.52,.022,STEEL,.2,(x,2.2)),hoop(.55,.022,STEEL,.58,(x,2.2)),lathe([(.48,.62),(0,.62)],16,c,(x,0,2.2),e=.3),tube([(x+.2,.5,2.2),(x+.5,1.5,2.35)],.025,5,OAK[2])]
    for s in(1,-1): o+=[post(s*4.0,-1.8,3.3,.08),post(s*4.0,1.0,3.3,.08),beam((s*4.0,3.25,-2.1),(s*4.0,3.25,1.3),.06,OAK)]+[cloth_(lambda u,v,i=i,s=s:[s*(4.0+.07*np.sin(u*5+v*4)),3.22-2.2*v,-1.65+.92*i+(u-.5)*.72],8,12,['#d8506a','#ffc04a','#3f7fe0','#5fc0a0','#b184ff','#ff8f6b'][i+(3 if s>0 else 0)]) for i in range(3)]
    return join(o+sign_(IC('#6a4aa8',[(-.18,.12),(.18,.12)],[(-.18,.0),(.18,.0)],[(-.18,-.12),(.18,-.12)],[(-.08,.18),(-.08,-.18)],[(.08,.18),(.08,-.18)]),1.0,2.15,.95)+flowers((-1.3,.05,.9),.3,8)+flowers((1.3,.05,.9),.3,8))
def l_barn():
    """store barn with a tall double door, hay loft and hoist"""
    seed(1323);w,l=3.0,2.8;o=[wall((0,.22,0),(w+.12,.34,l+.12),WARM[1],STONE),box((0,1.9,0),(w,1.75,l),.02,col='#a8492f',d=PLANK)]+frame(w,l,.4,3.6,3,3)
    for s in(1,-1): o+=[gable(w,l,3.6,3.2,'#a8492f',s),box((0,4.9,s*(l+.04)),(.07,1.3,.06),.02,col=pick(OAK),d=WOOD)]
    o+=groof(2*w,2*l,3.2,3.6,'#6a5648',.6,.22)+[box((s*.72,1.32,l+.09),(.68,1.24,.06),.02,col='#f4ead4',d=PLANK) for s in(1,-1)]+[beam((s*.1,.12,l+.17),(s*1.32,2.5,l+.17),.06,OAK) for s in(1,-1)]+[box((s*.72,y,l+.16),(.66,.06,.03),.01,col=OAK[0],d=WOOD) for s in(1,-1) for y in(.2,1.32,2.46)]
    o+=[box((0,4.35,l+.08),(.62,.62,.05),.02,None,'#3a2618')]+[blob((U(-.5,.5),4.0+U(0,.5),l+.15),.16,'#e6c264',(1.3,.7,.7),w=.1) for _ in range(14)]+[beam((0,5.5,l),(0,5.5,l+1.5),.08,OAK),tube([(0,5.45,l+1.4),(0,3.0,l+1.4)],.016,4,ROPE)]+sack((0,2.7,l+1.4),.32)
    o+=[q.tf((s*(w+.03),1.5,z),rot('y',90*s)) for s in(1,-1) for z in(-1.4,1.0) for q in awin(.7,.7,stone_=False)]+[lathe([(0,0),(.62,0),(.62,.95),(0,.95)],16,'#e6c264',(3.9,.0,2.0),d=CLOTH).tf((0,0,0))]+[lathe([(0,0),(.55,0),(.55,.9),(0,.9)],16,'#dcb452',d=CLOTH).tf((-3.7,.55,1.9),rot('z',90))]
    return join(o+barrel((-2.0,0,3.5),.95)+crate((2.2,0,3.4),.36,18)+[m.tf((1.75,2.5,l+.35),None,1.3) for m in[lantern()]])
# ---------------------------------------------------------------- fields and gardens
def l_field():
    """vegetable field: six raised rows, a scarecrow and a low fence behind"""
    seed(1331);o=[box((0,.03,0),(4.7,.06,4.4),.05,col='#6b4630')]
    for i in range(6):
        z=-3.7+1.35*i;k=i%3;o.append(vary(up(sheet(lambda u,v,z=z:[(u-.5)*8.8,.09+.22*np.sin(v*np.pi)+.02*np.sin(u*40),z+(v-.5)*.95],31,7,'#5b3a26',False)),.12))
        for j in range(12):
            x=-4.0+.73*j+U(-.08,.08);h=.30
            if k==0: o+=[blob((x,h+.10,z),.23,pick(['#8fcf6a','#79bf52']),(1,.75,1),w=.1),blob((x,h+.17,z),.14,'#c8ecaa',(1,.8,1),w=.1)]
            elif k==1: o+=[tube(curve([(x,h-.05,z),(x+U(-.1,.1),h+.25,z+U(-.1,.1)),(x+U(-.22,.22),h+.38,z+U(-.22,.22))],5),np.linspace(.035,.008,5),4,'#6fae45',w=.4) for _ in range(4)]+[blob((x,h-.02,z),.10,'#ff8a3c',(1,.7,1))]
            else: o+=[tube([(x,h-.1,z),(x,h+1.05,z)],.022,4,OAK[2]),*[blob((x+U(-.14,.14),h+U(.1,.95),z+U(-.14,.14)),.13,pick(LEAFS_),(1,.8,1),w=.15) for _ in range(4)],*[orb((x+U(-.18,.18),h+U(.15,.8),z+U(.05,.2)),.055,'#e2453c',7) for _ in range(3)]]
    o+=[post(x,-4.65,.95,.06) for x in np.linspace(-4.7,4.7,7)]+[beam((-4.8,y,-4.65),(4.8,y,-4.65),.04,OAK) for y in(.45,.8)]
    o+=[m.tf((3.6,0,-1.1)) for m in[post(0,0,2.0,.05),beam((-.75,1.45,0),(.75,1.45,0),.045,OAK),lathe([(0,.75),(.40,.75),(.26,1.2),(.24,1.5),(0,1.58)],12,'#3f7fc0',d=CLOTH,w=.1),blob((0,1.85,0),.22,'#e6c98a',(1,1.1,1),d=CLOTH),up(lathe([(0,2.35),(.14,2.12),(.42,2.0)],14,'#d8b45a',d=CLOTH)),up(lathe([(.42,1.99),(0,2.02)],14,'#c09a42',d=CLOTH),(0,-1,0))]]
    return join(o)
def l_glass():
    """glass house on a stone foot, full of green"""
    seed(1332);w,l=2.5,3.0;o=[wall((0,.32,-.4),(w,.34,l),WARM[1],STONE)];FR='#f4f7f2'
    R=lambda u,s:[s*w*(1-u*.0) if u<.5 else s*w*(1-(u-.5)*2), .62+1.75*min(1,u*2)+(1.35*max(0,(u-.5)*2)),0]
    for z in np.linspace(-3.4,2.6,8): o.append(tube([(-w,.62,z),(-w,2.35,z),(0,3.7,z),(w,2.35,z),(w,.62,z)],.045,5,FR,d=WOOD))
    for s in(1,-1): o+=[tube([(s*a,y,-3.4),(s*a,y,2.6)],.035,5,FR,d=WOOD) for a,y in((w,2.35),(w,1.5),(w*.5,3.02))]+[sheet(lambda u,v,s=s:[s*w*.99,.62+1.73*u,-3.4+6*v],3,3,'#bfe8dc',True,e=.16),sheet(lambda u,v,s=s:[s*w*(1-u)*.99,2.35+1.33*u,-3.4+6*v],3,3,'#cdeee6',True,e=.16)]
    o+=[tube([(0,3.7,-3.5),(0,3.7,2.7)],.06,6,FR,d=WOOD)]+[Mesh([(-w,2.35,z),(w,2.35,z),(0,3.68,z),(-w,.62,z),(w,.62,z)],[[0,1,2],[3,4,1],[3,1,0],[2,1,0],[1,4,3],[0,1,3]],np.tile([0,0,1.],(5,1)),rgb('#c6ebe0'),e=.16) for z in(-3.38,)]+[Mesh([(-w,2.35,2.58),(w,2.35,2.58),(0,3.68,2.58),(-w,.62,2.58),(-.62,.62,2.58),(-.62,2.35,2.58),(.62,.62,2.58),(w,.62,2.58),(.62,2.35,2.58)],[[0,1,2],[2,1,0],[3,4,5],[3,5,0],[5,4,3],[0,5,3],[6,7,1],[6,1,8],[1,7,6],[8,1,6]],np.tile([0,0,1.],(9,1)),rgb('#c6ebe0'),e=.16)]+[q.tf((0,0,2.62)) for q in adoor(1.0,1.8,'#3f7a4a')]
    for s in(1,-1):
        o.append(box((s*1.55,.78,-.4),(.62,.05,2.8),.02,col=OAK[2],d=PLANK))
        for i in range(9): z=-3.0+.64*i;o+=[lathe([(0,0),(.15,0),(.20,.26),(0,.24)],9,TERRA,(s*1.55,.83,z))]+[blob((s*1.55+U(-.12,.12),1.25+U(0,.4),z+U(-.12,.12)),U(.12,.2),pick(LEAFS_),(1,.9,1),w=.1) for _ in range(4)]+[orb((s*1.55+U(-.2,.2),1.4+U(0,.3),z+U(-.2,.2)),.06,pick(['#ff7fbd','#ffd45e','#e2453c','#b184ff']),7) for _ in range(3)]
    return join(o+barrel((2.0,0,3.2),.85)+bush((-1.7,.1,3.1),.35,5)+flowers((-1.7,.35,3.1),.4,12))
def l_orchard():
    """six young fruit trees with ladders and baskets"""
    seed(1333);o=[]
    for i,(x,z) in enumerate([(x,z) for x in(-3,0,3) for z in(-2.6,1.6)]):
        c=['#e2453c','#ffb52e','#ff8a5a'][i%3];o+=[tube(curve([(x,0,z),(x+.08,.8,z),(x-.05,1.6,z+.05)],8),np.linspace(.17,.09,8),8,'#6d4b34',d=BARK)]+[tube(curve([(x,1.2,z),(x+np.sin(a)*.5,1.8,z+np.cos(a)*.5),(x+np.sin(a)*.8,2.2,z+np.cos(a)*.8)],5),np.linspace(.07,.03,5),5,'#6d4b34',d=BARK) for a in(.3,2.4,4.5)]
        o+=foliage((x,2.65,z),(1.25,.85,1.25),18,['#5fae45','#7cc04c','#4f9a3a','#8fd06a'],1333+i)+[orb((x+np.sin(a)*1.22,2.3+U(-.35,.55),z+np.cos(a)*1.22),.11,c,8,e=.05) for a in np.linspace(0,6.283,11,endpoint=False)]+[lathe([(0,.0),(.55,0),(.4,.06),(0,.08)],10,'#5b3d26',(x,0,z))]
    o+=[beam((1.0+s*.22,0,.4),(.45+s*.16,2.2,1.15),.035,OAK) for s in(1,-1)]+[beam((1.0-.25*t-.2,.25+.42*t*1.0,.4+.14*t),(1.0-.25*t+.2,.25+.42*t,.4+.14*t),.025,OAK) for t in range(5)]
    for x,z in((1.6,.6),(-1.6,2.4),(-1.4,-1.0)): o+=[lathe([(0,0),(.26,0),(.34,.32),(.30,.32),(0,.2)],12,'#c49a5a',(x,0,z),d=CLOTH)]+[orb((x+U(-.18,.18),.34,z+U(-.18,.18)),.09,pick(['#e2453c','#ffb52e']),8) for _ in range(9)]
    return join(o)
def l_pond():
    """round pool with lilies, a small fountain, two benches"""
    seed(1341);o=[tube([(np.cos(a)*2.3,.22,np.sin(a)*2.3) for a in np.linspace(0,6.283,34,endpoint=False)],.2,8,WARM[1],closed=True,d=STONE),lathe([(2.25,.26),(0,.26)],34,'#4fb8e8',e=.12),lathe([(3.1,0),(3.1,.05),(2.3,.07)],34,WARM[2],d=STONE)]
    o+=[lathe([(0,.1),(.5,.1),(.3,.4),(.16,.55),(.14,1.0),(.62,1.25),(.66,1.34),(.5,1.32),(0,1.22)],18,WARM[0],d=STONE),lathe([(.6,1.3),(0,1.3)],18,'#7fd4ff',e=.35)]+[tube(curve([(0,1.3,0),(np.sin(a)*.3,1.85,np.cos(a)*.3),(np.sin(a)*.85,1.2,np.cos(a)*.85),(np.sin(a)*1.05,.3,np.cos(a)*1.05)],10),np.linspace(.03,.05,10),5,'#bfeaff',e=.5) for a in np.linspace(0,6.283,7,endpoint=False)]
    for i in range(12): a=U(0,6.28);r=U(1.35,1.95);o+=[lathe([(0,.0),(.24,.01),(.25,.03)],10,'#5fae45',(np.sin(a)*r,.275,np.cos(a)*r))]+(flowers((np.sin(a)*r,.32,np.cos(a)*r),.05,5,cols=['#ff9fc4','#ffffff']) if i%2 else [])
    for s in(1,-1): o+=[m.tf((s*3.6,0,1.6),rot('y',-s*68)) for m in [box((0,.46,0),(.9,.045,.24),.02,col=OAK[2],d=PLANK),box((0,.84,-.25),(.9,.19,.035),.02,rot('x',-10),OAK[2],d=PLANK)]+[box((q*.72,.24,0),(.055,.24,.22),.02,col=OAK[0],d=WOOD) for q in(1,-1)]]
    for a in np.linspace(.6,5.7,9): x,z=np.sin(a+np.pi)*4.0,np.cos(a+np.pi)*4.0;o+=(bush((x,.1,z),.36,5)+flowers((x,.32,z),.42,12) if z<1 else [])
    return join(o)
def l_play():
    """children's corner: a little dragon slide, two swings, a sand ring"""
    seed(1342);o=[];G='#5fc0a0'
    # dragon whose back is a slide
    B=curve([(-2.9,1.7,-3.0),(-2.7,1.75,-2.2),(-2.5,1.35,-1.0),(-2.2,.55,.4),(-2.0,.18,1.5)],18);o+=[tube(B+V(0,-.16,0),np.linspace(.42,.30,18),12,G,(None)) if False else tube(B+V(0,-.2,0),np.linspace(.44,.28,18),12,G)]
    o+=[sheet(lambda u,v:B[int(round(v*17))]+V((u-.5)*.72,.20+.16*(2*abs(u-.5))**2,0),7,18,'#ffd45e',True)]+[blob((-2.95,2.15,-3.3),.46,G,(.9,.95,1.15)),blob((-2.95,2.02,-3.75),.28,G,(.95,.7,1.1))]+[orb((-2.95+s*.24,2.36,-3.56),.09,'#ffffff',9) for s in(1,-1)]+[orb((-2.95+s*.26,2.37,-3.63),.05,'#1a2030',8) for s in(1,-1)]+[lathe([(.10,0),(0,.42)],8,'#fff1d6',(-2.95+s*.2,2.5,-3.15)) for s in(1,-1)]
    o+=[beam((-3.35,0,-2.7),(-3.0,1.4,-2.5),.07,OAK),beam((-2.2,0,-2.7),(-2.6,1.4,-2.5),.07,OAK)]+[box((-2.75,.28+.32*k,-3.35+.12*k),(.34,.035,.10),.01,col=OAK[2],d=PLANK) for k in range(4)]
    o+=[beam((x+s*.55,0,-1.8+s*0),(x,2.6,-1.8),.07,OAK) for x in(1.2,4.2) for s in(1,-1)]+[beam((1.0,2.6,-1.8),(4.4,2.6,-1.8),.085,OAK)]+[tube([(x+s*.24,2.6,-1.8),(x+s*.24,.62,-1.75)],.016,4,ROPE) for x in(2.1,3.3) for s in(1,-1)]+[box((x,.60,-1.75),(.32,.03,.14),.01,col=c,d=PLANK) for x,c in((2.1,'#d8506a'),(3.3,'#3f7fe0'))]
    o+=[tube([(2.4+np.cos(a)*1.4,.12,1.9+np.sin(a)*1.4) for a in np.linspace(0,6.283,20,endpoint=False)],.14,7,OAK[1],closed=True,d=WOOD),lathe([(1.38,.12),(0,.16)],20,'#ecd9a4',(2.4,0,1.9)),lathe([(0,0),(.24,0),(.19,.28),(0,.28)],10,'#ecd9a4',(2.7,.14,1.6)),lathe([(0,0),(.12,0),(.16,.2),(0,.2)],10,'#e2453c',(1.9,.14,2.2))]+banner((1.2,2.6,-1.8),(4.2,2.6,-1.8),['#ff7fbd','#ffd45e','#8fe4ff'],7,.12)
    return join(o)
def l_pavilion():
    """dance floor under a tent roof on six posts"""
    seed(1343);o=[lathe([(0,0),(3.9,0),(3.9,.14),(3.7,.2),(0,.2)],24,WARM[1],d=STONE),lathe([(3.4,.205),(0,.205)],24,OAK[2],d=PLANK)]+[lathe([(1.2,.21),(1.05,.212)],24,GOLD)]
    K=12;roof=sheet(lambda u,v:V(np.sin(u*6.2832),0,np.cos(u*6.2832))*((3.75)*(1-v)**1.2+.12)+V(0,3.0+2.5*v**.85-.10*abs(np.sin(u*K*np.pi))*(1-v),0),73,9,'#3f7fc0',True,d=CLOTH);k=(np.floor((np.arctan2(roof.v[:,0],roof.v[:,2])/6.2832%1)*K+.5)%2)[:,None];roof.c=rgb('#3f7fc0')*(1-k)+rgb('#fff1d6')*k;o.append(roof)
    for i in range(6): a=i*np.pi/3+.52;o+=[tube([(np.sin(a)*3.0,.2,np.cos(a)*3.0),(np.sin(a)*3.0,3.15,np.cos(a)*3.0)],.10,8,'#f6e6c4',d=WOOD),orb((np.sin(a)*3.0,.32,np.cos(a)*3.0),.17,GOLD,9,m=.8)]+flowers((np.sin(a)*3.0,2.7,np.cos(a)*3.0),.22,12)
    for i in range(6): a,b=i*np.pi/3+.52,(i+1)*np.pi/3+.52;o+=banner((np.sin(a)*3.0,2.95,np.cos(a)*3.0),(np.sin(b)*3.0,2.95,np.cos(b)*3.0),['#ff7fbd','#ffd45e','#8fe4ff','#79bf52'],7,.3)
    return join(o+[orb((0,5.6,0),.2,GOLD,10,m=.9),tube([(0,5.5,0),(0,6.4,0)],.035,5,GOLD,m=.9),cloth_(lambda u,v:[.85*u,6.35-.45*v,.07*np.sin(u*6)],8,4,'#d8506a')]+[m.tf((0,3.2,0),None,1.7) for m in[lantern()]])
# ---------------------------------------------------------------- the land itself
def l_wall():
    """two metres of retaining wall; its top is at zero, its foot deep in the ground"""
    seed(1351);o=[];y=0
    for r in range(8):
        h=.56 if r else .24;x=-1.0+(0 if r%2 else .0);cut=np.cumsum([U(.38,.72) for _ in range(5)]);cut=cut/cut[-1]*2
        a=0
        for b in cut: o.append(lbox((-1+(a+b)/2,y-h/2,.02+U(-.03,.03)+.018*r),((b-a)/2-.012,h/2-.012,.30 if r else .38),None,pick(WARM),d=STONE));a=b
        y-=h
    o.append(box((0,-2.2,-.12),(1.0,2.2,.16),.0,None,'#8d8069'))
    return join(o+[blob((U(-.9,.9),-U(.3,2.4),.33),U(.05,.10),pick(LEAFS_),(1.4,.8,.5),w=.1) for _ in range(5)])
def l_tread(): seed(1352);return join([box((x,-.15,0),(.42,.15,.24),.035,None,pick(WARM),d=STONE) for x in(-.44,.44)]+[box((0,-.65,.0),(.86,.42,.22),.02,None,'#a89a80',d=STONE)])
def l_peg():
    """corner of marked ground: a painted post with a ribbon"""
    seed(1353);return join([box((0,.62,0),(.055,.62,.055),.012,col=OAK[2],d=WOOD),box((0,1.12,0),(.062,.13,.062),.012,None,'#e2453c'),cloth_(lambda u,v:[.06+.46*u,1.16-.18*v-.05*u,.05*np.sin(u*6)],8,3,'#ffd45e')])
def l_line(): return join([tube(curve([(-1.6,.92,0),(0,.80,0),(1.6,.92,0)],9),.016,4,ROPE)]+[Mesh([(x-.09,y,0),(x+.09,y,0),(x,y-.2,0)],[[0,1,2],[0,2,1]],np.tile([0,0,1.],(3,1)),rgb(c),w=.3) for x,y,c in((-1.0,.86,'#ff7a5a'),(-.2,.81,'#ffd45e'),(.6,.83,'#8fe4ff'),(1.25,.88,'#79bf52'))])
def board_(col,kind):
    seed(1354);return join([post(s*.82,0,1.9,.07) for s in(1,-1)]+[box((0,1.35,0),(.95,.52,.05),.03,col='#f1dfb4',d=PLANK),box((0,1.35,-.02),(1.02,.59,.04),.03,col=OAK[0],d=WOOD),box((0,2.0,0),(1.1,.06,.26),.03,rot('x',8),col,d=TILE)]+[k.tf((0,1.35,.07),None,1.9) for k in IC(col,*kind)])
def l_board0(): return board_('#c5603a',[[(-.2,-.18),(-.2,.02),(0,.2),(.2,.02),(.2,-.18),(-.2,-.18)],[(-.05,-.18),(-.05,-.04),(.06,-.04),(.06,-.18)]])
def l_board1(): return board_('#2c7f94',[[(-.18,.04),(.18,.04),(.13,-.18),(-.13,-.18),(-.18,.04)],[(-.09,.04),(-.05,.18),(.05,.18),(.09,.04)]])
def l_board2(): return board_('#7a5636',[[(0,-.2),(0,.1)],[(-.14,.1),(.14,.1),(.14,.2),(-.14,.2),(-.14,.1)]])
def l_board3(): return board_('#5d8f4a',[[(0,-.2),(0,.18)],[(0,-.06),(-.14,.06)],[(0,-.06),(.14,.06)],[(0,.06),(-.11,.17)],[(0,.06),(.11,.17)]])
def l_board4(): return board_('#b0506a',[[(np.cos(a)*(.06+.13*abs(np.cos(a*2.5))),np.sin(a)*(.06+.13*abs(np.cos(a*2.5)))) for a in np.linspace(0,6.283,31)]])
def l_sign():
    """street sign: a carved post with a lamp and an empty plate for the name"""
    seed(1355);return join([lathe([(0,0),(.20,0),(.17,.16),(.075,.24),(.06,2.35),(.10,2.40),(.05,2.52),(0,2.60)],12,OAK[0],d=WOOD),beam((0,2.2,0),(1.75,2.2,0),.045,OAK),tube(curve([(0,1.75,0),(.3,1.85,0),(.42,2.18,0)],7),.03,5,GOLD,m=.9),box((.98,1.86,0),(.72,.22,.035),.05,col='#2f4a86',d=PLANK),*[box((.98,1.86+s*.225,0),(.74,.018,.045),.01,None,GOLD,m=.9) for s in(1,-1)],*[box((.98+s*.735,1.86,0),(.018,.24,.045),.01,None,GOLD,m=.9) for s in(1,-1)],*[tube([(.98+s*.55,2.18,0),(.98+s*.55,2.08,0)],.012,4,GOLD,m=.9) for s in(1,-1)],orb((0,2.68,0),.10,'#ffcf7a',10,e=.9)]+flowers((0,.18,0),.26,10))
def l_wild():
    """gate post of the quiet land: a deer carved from a trunk"""
    seed(1356);b='#a8743c';return join([tube(curve([(0,0,0),(.05,.6,0),(0,1.15,0)],7),np.linspace(.34,.26,7),10,'#6d4b34',d=BARK),lathe([(.27,1.15),(0,1.17)],12,'#d9a86a'),tube(curve([(-.32,1.75,0),(0,1.80,0),(.34,1.86,0)],8),np.array([.15,.21,.22,.21,.21,.22,.21,.15]),10,b,d=WOOD),tube(curve([(.30,1.90,0),(.50,2.25,0),(.60,2.55,0)],6),np.linspace(.13,.085,6),8,b,d=WOOD),blob((.72,2.62,0),.13,b,(1.5,.9,.85)),*[tube([(x,1.72,z),(x+.03,1.17,z)],np.array([.055,.035]),6,b,d=WOOD) for x in(-.26,.30) for z in(-.10,.10)],*[tube(curve([(.60,2.68,s*.05),(.52,2.95,s*.18),(.58,3.22,s*.22)],6),.02,5,'#efe0c0') for s in(1,-1)],*[tube([(.53,2.95,s*.18),(.70,3.12,s*.24)],.016,5,'#efe0c0') for s in(1,-1)]]+bush((-.3,.05,.35),.26,4)+flowers((.3,.1,.35),.3,10))
def l_bogie():
    """a low timber frame on eight stout wheels: a whole house rests on it"""
    seed(1357);o=[box((s*2.0,.86,0),(.17,.17,3.4),.03,col=OAK[0],d=WOOD) for s in(1,-1)]+[box((0,.82,z),(2.5,.13,.17),.03,col=pick(OAK),d=WOOD) for z in(-2.9,-1.0,1.0,2.9)]
    o+=[beam((s*1.6,.82,3.4),(0,.72,5.4),.09,OAK) for s in(1,-1)]+[beam((0,.72,5.2),(0,.80,8.2),.07,OAK)]
    for s in(1,-1):
        for z in(-2.9,-1.0,1.0,2.9): o+=[tube([(s*2.45,.5,z),(s*2.86,.5,z)],.07,7,STEEL,m=.8)]
    return join(o)
def l_roller(): return join([m.tf((0,0,0)) for m in[wheel(.5)]]) if False else join([lathe([(0,-.12),(.5,-.12),(.5,.12),(0,.12)],20,OAK[2],d=PLANK).tf((0,0,0),rot('z',90)),*[tube([(x,np.cos(a)*.5,np.sin(a)*.5) for a in np.linspace(0,6.283,20,endpoint=False)],.03,5,STEEL,closed=True,m=.8) for x in(-.1,.1)],lathe([(0,-.17),(.12,-.17),(.12,.17),(0,.17)],10,GOLD,m=.9).tf((0,0,0),rot('z',90)),*[box((s*.125,np.cos(a)*.27,np.sin(a)*.27),(.012,.17,.04),.005,rot('x',np.degrees(a)),OAK[0],d=WOOD) for a in np.linspace(0,3.14,3,endpoint=False) for s in(1,-1)]])
# ---------------------------------------------------------------- wood on the water, stone behind a dragon
def l_raft():
    """six trunks tied together, a steering pole and a small flag"""
    seed(1361);o=[]
    for i in range(6): x=-1.25+.5*i;l=2.7+U(-.25,.25);o+=[tube([(x,0,-l),(x,0,l)],.24+U(-.02,.02),10,pick(['#7a5636','#8a6440','#6d4b34']),d=BARK)]+[lathe([(0,0),(.22,0)],12,'#e0b377').tf((x,0,s*(l+.005)),rot('x',90*s)) for s in(1,-1)]
    o+=[tube([(-1.5,.2,z),(1.5,.2,z)],.07,7,OAK[2],d=WOOD) for z in(-1.8,1.8)]+[tube([(-1.25+.5*i+np.cos(a)*.27,np.sin(a)*.27+.02,z) for a in np.linspace(0,6.283,10,endpoint=False)],.03,4,ROPE,closed=True) for i in range(6) for z in(-1.8,1.8)]
    o+=[tube([(1.3,.1,2.2),(1.3,1.9,2.2)],.035,5,OAK[2]),cloth_(lambda u,v:[1.3-.7*u,1.85-.42*v,2.2+.06*np.sin(u*6)],7,4,'#ffd45e')]+[box((0,.28,-1.95),(.5,.03,.3),.01,col=OAK[2],d=PLANK),coil((-.9,.24,1.0),.24)]
    return join(o)
def l_pole(): return join([tube([(0,-1.6,0),(0,1.4,0)],.035,6,OAK[2],d=WOOD),box((0,-1.75,0),(.12,.28,.02),.01,col=OAK[1],d=PLANK)])
def l_log(): seed(1362);return join([tube([(-1.5,0,0),(1.5,0,0)],.24,10,'#7a5636',d=BARK)]+[lathe([(0,0),(.23,0)],12,'#e0b377').tf((s*1.505,0,0),rot('z',-90*s)) for s in(1,-1)]+[lathe([(.12,.002),(.15,.004)],12,'#b58a58').tf((s*1.505,0,0),rot('z',-90*s)) for s in(1,-1)]+[tube([(.3,.2,0),(.42,.42,.06)],np.array([.06,.03]),5,'#6d4b34',d=BARK)])
def l_pile():
    """trunks ready to be taken away, with a rope for a dragon or a crane"""
    seed(1363);o=[]
    for r in range(3):
        for i in range(4-r): x=-.75+.25*r+.5*i;y=.25+.43*r;l=1.7+U(-.15,.15);o+=[tube([(x,y,-l),(x,y,l)],.245,10,pick(['#7a5636','#8a6440','#6d4b34']),d=BARK)]+[lathe([(0,0),(.225,0)],12,'#e0b377').tf((x,y,s*(l+.005)),rot('x',90*s)) for s in(1,-1)]
    return join(o+[tube([(-1.08,.05,z),(1.08,.05,z),(.62,1.35,z),(-.62,1.35,z)],.03,5,ROPE,closed=True,d=CLOTH) for z in(-.9,.9)]+[tube(curve([(0,1.35,z),(0,1.7,z*.5),(0,1.95,0)],7),.028,5,ROPE,d=CLOTH) for z in(-.9,.9)]+[hoop(.13,.035,GOLD,0).tf((0,2.05,0),rot('x',90))])
def l_sled():
    """a broad iron-shod sled with teeth in front: it ploughs, clears and levels"""
    seed(1364);o=[tube(curve([(s*1.3,.9,1.9),(s*1.3,.25,1.6),(s*1.3,.12,.8),(s*1.3,.12,-1.8)],14),.12,8,OAK[0],d=WOOD) for s in(1,-1)]+[tube(curve([(s*1.3,.8,1.98),(s*1.3,.12,1.66),(s*1.3,.0,.8),(s*1.3,.0,-1.8)],14),.05,6,STEEL,m=.85) for s in(1,-1)]
    o+=[box((0,.34,z),(1.45,.06,.13),.02,col=pick(OAK),d=PLANK) for z in np.linspace(-1.6,1.0,9)]+[box((0,.42,1.45),(1.65,.36,.06),.03,rot('x',-22),STEEL,m=.8)]+[lathe([(.07,0),(0,-.38)],7,STEEL,(x,.12,1.62),m=.85) for x in np.linspace(-1.5,1.5,11)]+[tube([(-1.65,.82,1.32),(1.65,.82,1.32)],.05,6,GOLD,m=.9)]
    o+=[rock_(1370+i,(.3,.24,.28),110,.5,False).tf((U(-.9,.9),.58,U(-1.2,.6))) for i in range(5)]+[tube(curve([(s*1.3,.85,1.9),(s*.7,1.1,2.8),(0,1.25,3.5)],9),.035,5,ROPE,d=CLOTH) for s in(1,-1)]+[hoop(.15,.04,GOLD,0).tf((0,1.25,3.55))]
    return join(o)
def l_furrow(): seed(1366);return vary(up(sheet(lambda u,v:[(u-.5)*3.5,.07+.10*abs(np.sin(u*np.pi*4))+.03*np.sin(v*17+u*9)-.16*max(0,2*abs(v-.5)-.8)-.2*max(0,2*abs(u-.5)-.85),(v-.5)*3.6],17,9,'#6b4630',False)),.16)
def l_heap(): seed(1365);return join([vary(up(lathe([(0,.75),(.5,.62),(1.0,.25),(1.35,0)],14,'#7a5236')),.2)]+[rock_(1380+i,(.22,.18,.2),80,.5,False).tf((U(-.9,.9),.35+U(0,.2),U(-.9,.9))) for i in range(4)]+[tube([(U(-.8,.8),.3,U(-.8,.8)),(U(-1,1),.75,U(-1,1))],.03,4,'#6d4b34',d=BARK) for _ in range(5)])
def trim(m,size):
    """seen from afar: every small separate piece is left out, the shape stays exactly the same"""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    P=np.unique(np.round(m.v,4),axis=0,return_inverse=True)[1].ravel();f=P[m.f];n=P.max()+1;e=np.vstack([f[:,:2],f[:,1:]]);L=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(n,n)),False)[1][P]
    k=L.max()+1;lo=np.full((k,3),1e9);hi=np.full((k,3),-1e9);np.minimum.at(lo,L,m.v);np.maximum.at(hi,L,m.v);big=np.linalg.norm(hi-lo,axis=1)>size;keep=big[L];new=np.cumsum(keep)-1
    return Mesh(m.v[keep],new[m.f[keep[m.f[:,0]]]],m.n[keep],m.c[keep],m.e[keep],m.m[keep],m.w[keep],m.d[keep],m.ao[keep])
def l_hoe(): return join([tube([(0,-.45,0),(0,.95,0)],.022,6,OAK[2],d=WOOD),box((0,.93,.10),(.09,.02,.13),.008,rot('x',24),STEEL,m=.85),box((0,.95,0),(.035,.05,.035),.01,col=STEEL,m=.85)])
LAND={k:v for k,v in list(globals().items()) if callable(v) and k[:2]=='l_' and getattr(v,'__module__','')==__name__}
def make(k):
    np.random.seed(1)
    try: m=LAND[k]()
    except Exception:
        import traceback;print('FAIL',k,traceback.format_exc()[-700:],flush=True);return None
    s=float(np.ptp(m.v,0).max());bake_ao(m,14 if s>12 else 18,min(1.8,max(.25,s*.25)),.75,None if k in('l_wall','l_tread','l_raft','l_pole','l_log','l_roller') else -.02);m.ao=.30+.70*m.ao;return m
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    ks=sys.argv[1].split(',') if len(sys.argv)>1 else list(LAND)
    with ProcessPoolExecutor(4) as ex: ms=dict(zip(ks,ex.map(make,ks)))
    n=0
    for k,m in ms.items():
        if m is not None: n+=len(m.f);print(k,len(m.f),m.v.min(0).round(1),m.v.max(0).round(1))
    if any(m is None for m in ms.values()): sys.exit(1)
    if len(sys.argv)<2:
        for k in list(ms):
            if len(ms[k].f)>4000: ms[k+'_lo']=trim(ms[k],1.3 if k=='l_thirty' else 1.3 if k=='l_orchard' else .95);print(k+'_lo',len(ms[k+'_lo'].f))
        write_glb(OUT+'land.glb',ms);print('land',len(ms),n,os.path.getsize(OUT+'land.glb')//1024,'KB')
