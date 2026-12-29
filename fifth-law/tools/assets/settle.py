"""The growing town: notice board, scaffold, inn, three quarters, town works, mine and the marks of strange animals.
settle.glb holds what stands in the open, mine.glb the hall under the mountain. usage: settle.py [name,name]"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from frontier import *
STEEL='#8f9bb0';PARCH='#f3e2b8'
def gear_(r,c,ax='z',col=GOLD,n=12,t=.09):
    a=np.linspace(0,6.283,26,endpoint=False);o=[tube([(np.cos(q)*r,np.sin(q)*r,0) for q in a],t,7,col,closed=True,m=.9)]+[box((np.cos(q)*r*1.2,np.sin(q)*r*1.2,0),(r*.13,t*.95,t*.9),.02,rot('z',np.degrees(q)),col,m=.9) for q in np.linspace(0,6.283,n,endpoint=False)]+[beam((0,0,0),(np.cos(q)*r,np.sin(q)*r,0),t*.5,[col]) for q in np.linspace(0,6.283,6,endpoint=False)]+[orb((0,0,0),r*.24,AZURE,12,e=.6)]
    return [m.tf(c,rot('y',90) if ax=='x' else None) for m in o]
def gable(H_,L,y,h,col,s): return Mesh([(-H_,y,s*L),(H_,y,s*L),(0,y+h*.95,s*L)],[[0,1,2]] if s>0 else [[1,0,2]],np.tile([0,0,s],(3,1)),rgb(col),d=PLASTR)
def trunk(p,r,col=None): return tube(curve([V(*q) for q in p],16),np.linspace(r[0],r[1],16),12,col or '#6d4b34',d=BARK)
def foliage(c,r,n,cols,sd):
    q=np.random.default_rng(sd);o=[]
    for i in range(n):
        d=q.normal(size=3);d/=np.linalg.norm(d);p=V(*c)+d*V(r[0],r[1],r[2])*q.uniform(.45,.98);top=.72+.34*np.clip(d[1]*.6+.4,0,1);o.append(ball_(p,q.uniform(.34,.52)*min(r),np.clip(rgb(cols[int(q.integers(len(cols)))])*top,0,1),9,(1.2,.72,1.2),w=.10))
    core=sculpt(ell(tuple(c),tuple(V(*r)*.80)),V(*c)-V(*r),V(*c)+V(*r),min(r)*.16,700,'#3f7f33',w=.08);core.c=np.clip(core.c*(.75+.8*fbm(core.v,1.6,3,sd)[:,None]+.12),0,1);o.append(core)
    return o
# ---------------------------------------------------------------- notices and building sites
def board():
    seed(601);o=[lathe([(0,0),(1.75,0),(1.75,.14),(1.6,.18),(0,.18)],8,WARM[1],d=STONE)]
    for s in(1,-1): o+=[box((s*1.25,1.35,0),(.11,1.25,.11),.03,col=pick(OAK),d=WOOD),box((s*1.25,.30,0),(.18,.18,.18),.04,col=pick(WARM),d=STONE),beam((s*1.25,2.2,.0),(s*.85,2.62,0),.05,OAK)]+[m.tf((s*1.55,1.95,.12),None,1.05) for m in [lantern()]]+[beam((s*1.25,2.22,.12),(s*1.6,2.22,.12),.03,OAK)]
    for i in range(5): o.append(box((0,.92+.27*i,0),(1.18,.128,.045),.015,col=pick(OAK,.10),d=PLANK))
    o+=[m.tf((0,2.55,0),rot('y',90)) for m in groof(1.1,3.1,.55,0,BLUE,.18,.05,False)]
    for i,(x,y,w,h,a) in enumerate(((-.78,1.72,.26,.32,5),(-.12,1.62,.30,.40,-4),(.60,1.74,.27,.30,3),(-.62,1.08,.30,.24,-6),(.22,1.02,.24,.26,7),(.80,1.14,.20,.30,-3))):
        q=cloth_(lambda u,v:[(u-.5)*2*w,(v-.5)*2*h,.012+.018*np.sin(v*3+u*2)],6,6,PARCH);o+=[q.tf((x,y,.06),rot('z',a)),orb((x,y+h*.84,.09),.028,[RED,GOLD,'#3f8fd0'][i%3],8,m=.4)]
        for k in range(3): o.append(box((x-.02,y+h*.35-k*h*.34,.088),(w*(.66-.14*(k%2)),.012,.004),.002,rot('z',a),'#7a5a3a'))
        if i<3: o.append(m if False else star_((x+w*.55,y-h*.62,.10),.055,[('#8fd06a'),('#ffb347'),('#b77bff')][i],.6))
    return join(o)
def scaffold():
    """timber frame round a site, 7.4 m wide and 7 m high; the house rises inside it"""
    seed(602);o=[];W=3.9;L=[-W,0,W]
    for x in L:
        for z in L:
            if x==0 and z==0: continue
            o.append(tube([(x,-.4,z),(x+U(-.03,.03),3.4,z),(x,7.0,z)],.075,7,pick(OAK),d=WOOD))
    for y in(2.1,4.3,6.4):
        for s in(1,-1):
            o+=[tube([(-W-.35,y,s*W),(0,y+.02,s*W),(W+.35,y,s*W)],.06,6,pick(OAK),d=WOOD),tube([(s*W,y+.06,-W-.35),(s*W,y+.08,0),(s*W,y+.06,W+.35)],.06,6,pick(OAK),d=WOOD)]
            if y<6:
                for k in range(3): o.append(box((U(-.2,.2),y+.13,s*(W+.16-.30*k)),(W+.1,.028,.135),.01,rot('y',U(-.6,.6)),pick(['#b58a58','#a87c4a','#c49a66']),d=PLANK))
    for s in(1,-1): o+=[beam((-W,.2,s*W),(0,4.2,s*W),.045,OAK),beam((W,.2,s*W),(0,4.2,s*W),.045,OAK),beam((s*W,.2,-W),(s*W,4.2,0),.045,OAK)]
    for (x,y,z),(a,b,c) in(((-W+.8,0,W+1.05),(-W+.8,4.45,W+.28)),): 
        for q in(-.22,.22): o.append(tube([(x+q,y,z),(x+q,2.2,(z+c)/2),(a+q,b,c)],.035,6,OAK[2],d=WOOD))
        for k in range(12): t=(k+.6)/12.6;o.append(tube([(x-.24,y+(b-y)*t,z+(c-z)*t),(x,y+(b-y)*t,z+(c-z)*t),(x+.24,y+(b-y)*t,z+(c-z)*t)],.022,5,OAK[2],d=WOOD))
    # hoist, planks, stones and sacks
    o+=[beam((W,6.9,W),(W,7.7,W-1.0),.08,OAK),beam((W,7.7,W-1.0),(W,7.9,W+1.3),.08,OAK),tube([(W,7.85,W+1.2),(W,5,W+1.2),(W,3.1,W+1.2)],.014,4,'#d9c08a'),lathe([(0,0),(.22,0),(.27,.34),(.22,.34),(0,.06)],14,OAK[1],(W,2.75,W+1.2),d=PLANK)]
    for k in range(7): o.append(box((2.2+U(-.05,.05),.09+.085*k if k<4 else .09+.085*(k-4),W+1.1+(.42 if k>3 else 0)),(1.25,.035,.17),.01,rot('y',U(-3,3)),pick(['#b58a58','#c49a66']),d=PLANK))
    for i in range(9): o.append(box((-W-.95+.42*(i%3),.14+.27*(i//3>1 and 1 or 0),-1.2+.36*(i//3)),(.19,.13,.16),.04,rot('y',U(-9,9)),pick(WARM),d=STONE))
    for i in range(3): o.append(blob((-W-.8,.24+.02*i,.8+.52*i),.30,'#d8c39a',(1,.75,.9),d=CLOTH))
    return join(o)
# ---------------------------------------------------------------- inn
def inn():
    """the Lantern Inn: long timbered house, covered porch, corner tower with a lamp that is seen from the road"""
    seed(603);o=[];hw,hl=4.3,3.0;o+=[wall((0,1.55,0),(hw,1.55,hl),WARM[1])]+quoins(hw,hl,0,3.1)+[wall((0,.18,0),(hw+.14,.2,hl+.14),WARM[1],STONE)];H,L=hw+.3,hl+.3
    o+=[wall((0,4.4,0),(H,1.28,L),CREAM,PLASTR)]+frame(H,L,3.12,5.68,6,3)+corbels(hw,hl,3.1,8,1);h=3.5
    for s in(1,-1): o.append(Mesh([(s*H,5.68,-L),(s*H,5.68,L),(s*H,5.68+h*.95,0)],[[1,0,2]] if s>0 else [[0,1,2]],np.tile([s,0,0],(3,1)),rgb(CREAM),d=PLASTR))
    o+=[q.tf((0,0,0),rot('y',90)) for q in groof(2*L,2*H,h,5.68,TERRA)]
    for x in(-2.5,0,2.5): o+=dormer(1.5,1.4,6.2,x,2.0,0,TERRA)
    for x in(-3.1,-1.1,1.1): o+=[q.tf((x,3.72,L+.05)) for q in awin(.8,1.0,stone_=False,box_=True,shut=TEAL)]
    o+=[q.tf((-.2,0,hl+.03)) for q in adoor(1.5,2.0,'#7a2f3c')]+[q.tf((x,1.0,hl+.03)) for x in(-2.9,2.0) for q in awin(1.25,1.0)]
    # porch
    for x in(-4.2,-2.1,1.7,4.2): o+=[box((x,1.35,hl+2.0),(.10,1.35,.10),.03,col=pick(OAK),d=WOOD),beam((x,2.0,hl+2.0),(x+.55*(1 if x<0 else -1),2.62,hl+2.0),.05,OAK)]
    o+=[beam((-4.4,2.68,hl+2.0),(4.4,2.68,hl+2.0),.10,OAK),box((0,.05,hl+1.1),(4.6,.07,1.2),.03,col=WARM[2],d=STONE),up(vary(sheet(lambda u,v:[(u-.5)*9.3,3.35-.62*v-.05*np.sin(v*3),hl+.1+2.4*v],25,7,TERRA,False,d=TILE),.08)),up(sheet(lambda u,v:[(u-.5)*9.3,3.24-.62*v,hl+.1+2.4*v],3,3,OAK[1],False,d=PLANK),(0,-1,0))]
    for x in(-3.2,3.0): o+=[box((x,.62,hl+1.25),(.75,.04,.42),.02,col=OAK[2],d=WOOD),lathe([(0,0),(.22,.12),(.07,.18),(.06,.60),(0,.60)],12,OAK[1],(x,0,hl+1.25),d=WOOD)]+[lathe([(0,.12),(.20,.12),(.20,.50),(0,.50)],12,pick(OAK),(x+q*.95,0,hl+1.25),d=PLANK) for q in(1,-1)]+[lathe([(0,.66),(.05,.66),(.06,.80),(.05,.80),(0,.70)],10,GOLD,(x+q,0,hl+1.2),m=.7) for q in(-.3,.2)]
    for x in(-2.9,.0,2.9): o+=[m.tf((x,2.42,hl+1.9),None,1.15) for m in [lantern()]]
    # tower with the beacon lantern
    T_=(H+.35,-1.2);o+=turret(1.45,8.4,.1,BLUE,T_,0,ROSE,5,False,arc=(-40,150))[:-1]
    o+=[lathe([(1.75,8.5),(1.9,8.6),(1.9,8.8),(1.6,8.86)],24,WARM[2],(T_[0],0,T_[1]),d=STONE)]+[lathe([(.10,8.8),(.09,10.6),(.14,10.7)],8,GOLD,(T_[0]+np.cos(a)*1.25,0,T_[1]+np.sin(a)*1.25),m=.9) for a in np.linspace(0,6.283,6,endpoint=False)]+[orb((T_[0],9.6,T_[1]),.62,'#ffd070',20,(1,1.2,1),e=1.)]+cone(1.55,2.5,10.7,BLUE,T_,.3)
    o+=chimney(-3.3,-1.3,6.4,10.6)+drift(-H,H,5.75,L+.35,90,.12,.8)
    # sign: a lantern in a ring
    s=[tube([(0,0,0),(0,.12,.7),(0,.02,1.25)],.035,6,'#3a3038',m=.5),hoop(.44,.045,GOLD,0,z=True,n=26).tf((0,-.60,.95),rot('y',90)),gem(.40,.17,6,'#ffcf6a',.5,e=.9).tf((0,-.76,.95))];o+=[m.tf((-H,3.5,L)) for m in s];return join(o)
# ---------------------------------------------------------------- the three quarters, two steps each
def q_craft():
    """hall of makers: open front, great cog, crane, raw timber and stone"""
    seed(610);o=[box((0,.08,.4),(4.8,.10,4.4),.04,col=WARM[1],d=STONE)];W,Z,H=4.0,3.2,3.6
    o+=[wall((0,H/2,-Z),(W,H/2,.25),WARM[0]),wall((-W,H/2,0),(.25,H/2,Z),WARM[0]),wall((W,H/2,0),(.25,H/2,Z),WARM[0])]+quoins(W+.1,Z+.1,.1,H)
    for x in(-W,-1.35,1.35,W): o+=[box((x,H/2,Z),(.22,H/2,.22),.05,col=pick(OAK),d=WOOD),box((x,.3,Z),(.32,.28,.32),.05,col=pick(WARM),d=STONE)]
    for a,b in((-W,-1.35),(-1.35,1.35),(1.35,W)): c=(a+b)/2;o.append(tube([(a+(b-a)*t,H-1.0+.85*np.sin(np.pi*t),Z) for t in np.linspace(0,1,12)],.11,7,OAK[1],d=WOOD))
    o+=[beam((-W,H,Z),(W,H,Z),.17,OAK)]+groof(2*W,2*Z,3.3,H+.05,TERRA,.7,.22)+[gable(W,Z,H,3.3,CREAM,1),gable(W,Z,H,3.3,CREAM,-1)]+gear_(1.05,(0,H+1.35,Z+.16),n=14,t=.11)+gear_(.52,(1.42,H+.62,Z+.18),n=9,t=.07)
    o+=[box((-2.4,.92,-1.2),(1.1,.08,.55),.02,col=OAK[2],d=WOOD),box((-2.4,.45,-1.2),(.9,.40,.42),.04,col=pick(OAK),d=PLANK),box((-2.4,1.10,-1.2),(.35,.10,.22),.02,col='#d8c39a',d=WOOD)]+[m.tf((2.2,.12,-.4),rot('y',40)) for m in [anvil()]]
    o+=[wall((2.7,1.2,-2.2),(.85,1.2,.75),WARM[1]),panel(.95,.55,'#ff8a3a',True,e=.8).tf((2.7,.55,-1.42)),wall((2.7,4.2,-2.6),(.5,3.6,.5),WARM[1])]+[box((2.7,7.8,-2.6),(.62,.14,.62),.03,col=pick(WARM),d=STONE)]
    o+=[tube([(-5.2,0,2.6),(-5.2,3.0,2.6),(-5.15,5.8,2.6)],[.2,.16,.12],9,OAK[1],d=WOOD),beam((-5.2,5.5,2.6),(-5.2,6.1,5.2),.10,OAK),beam((-5.2,4.2,2.6),(-5.2,5.7,4.0),.07,OAK),tube([(-5.2,6.05,5.1),(-5.2,3,5.1),(-5.2,1.5,5.1)],.018,4,'#d9c08a'),box((-5.2,1.15,5.1),(.36,.32,.34),.05,col=pick(WARM),d=STONE)]
    for i in range(6): o.append(tube([(4.9+.34*(i%3)-.17*(i//3),.22+.30*(i//3),-2.0),(4.9+.34*(i%3)-.17*(i//3),.22+.30*(i//3),0),(4.9+.34*(i%3)-.17*(i//3),.22+.30*(i//3),2.0)],.165,9,pick(OAK,.12),d=BARK))
    return join(o+[m.tf((x,2.75,Z+.1),None,1.2) for x in(-2.7,2.7) for m in [lantern()]])
def q_craft2():
    """windmill saw: a tower whose cogs drive a saw bench"""
    seed(611);o=base(3.3)+turret(2.0,6.4,3.4,TERRA,(0,0),0,CREAM,4,arc=(40,320))+gear_(1.25,(0,4.6,2.36),n=14,t=.12)+[q.tf((0,.22,2.05)) for q in adoor(1.2,1.8,'#28508f')]
    o+=[box((3.0,.80,1.2),(.55,.06,1.5),.02,col=OAK[2],d=WOOD)]+[box((3.0+s*.42,.42,1.2+t*1.3),(.07,.40,.07),.02,col=pick(OAK),d=WOOD) for s in(1,-1) for t in(1,-1)]+[m.tf((3.0,.95,1.2),rot('y',90),.45) for m in gear_(1.,(0,0,0),col='#c9d4e2',n=22,t=.05)]+[tube([(3.0,1.0,-.1),(3.0,1.0,.4),(3.0,1.0,.75)],.15,9,OAK[2],d=BARK)];return join(o)
def q_trade():
    """caravan hall: round domed exchange with striped awnings on every side"""
    seed(612);o=[lathe([(0,0),(5.1,0),(5.1,.16),(4.8,.22),(0,.22)],36,WARM[1],d=STONE)];r=3.2
    o+=[lathe([(r,.2),(r,3.6),(r+.25,3.75),(r+.25,3.95),(r,4.0),(r-.1,5.2),(r+.12,5.3),(r+.12,5.45)],36,CREAM,d=PLASTR),hoop(r+.27,.06,GOLD,3.86,n=36)]+cone(r-.05,3.0,5.4,TEAL,(0,0),.4,36,True)
    for i in range(8):
        a=i*np.pi/4;R_=rot('y',np.degrees(a));d=R_@V(0,0,1)
        if i%2==0: o+=[q.tf(d*(r+.03)+V(0,.2,0),R_) for q in(adoor(1.4,2.0,'#7a2f3c') if i==0 else awin(1.2,1.5))]+[q.tf((0,0,0),R_) for q in awn(2.7,1.35,3.4,r+.12,['#c0395a','#2f62c4','#e0a030','#2f62c4'][i//2],'#fff2da')]
        o+=[q.tf(d*(r-.02)+V(0,4.25,0),R_) for q in awin(.62,.5,AZURE,stone_=False)]
        if i%2: o+=[lathe([(.18,.2),(.2,.35),(.13,.5),(.12,3.4),(.2,3.6)],12,WARM[2],tuple(d*(r+.45)),d=STONE),ball_(tuple(d*(r+.45)+V(0,3.75,0)),.17,GOLD,12,m=.9)]
    for i in range(3): a=np.radians(35+i*110);o+=crate((np.cos(a)*4.3,.22,np.sin(a)*4.3),.36,60+i)+barrel((np.cos(a+.25)*4.3,.22,np.sin(a+.25)*4.3))
    return join(o)
def q_trade2():
    """caravan yard: a great cart under a sail, sacks, scales"""
    seed(613);o=[box((0,.05,0),(3.7,.07,3.3),.03,col=WARM[1],d=STONE)]
    for x in(-3.3,3.3):
        for z in(-2.8,2.8): o+=[tube([(x,0,z),(x,2,z),(x*.98,3.6,z*.98)],.10,8,pick(OAK),d=WOOD),orb((x*.98,3.72,z*.98),.14,GOLD,10,m=.9)]
    sail=stripes(cloth_(lambda u,v:[(u-.5)*6.9,3.55-.75*np.sin(u*np.pi)*np.sin(v*np.pi),(v-.5)*5.9],25,21,'#fff2da'),0,.57,'#fff2da','#c0395a');o+=[sail]
    o+=[m.tf((-1.3,.1,-.2),rot('y',12)) for m in [cart()]]+crate((2.3,.1,-1.6),.42,71)+crate((2.4,.1,-.6),.36,72)+crate((2.3,.94,-1.6),.30,73)+barrel((2.7,.1,.6))+barrel((2.1,.1,.9))
    o+=[lathe([(0,.1),(.3,.1),(.08,.2),(.06,1.6),(0,1.7)],12,GOLD,(1.6,0,2.1),m=.9),tube([(1.0,1.62,2.1),(1.6,1.72,2.1),(2.2,1.58,2.1)],.035,6,GOLD,m=.9)]+[lathe([(0,0),(.22,.02),(.26,.10),(.22,.08),(0,.03)],14,GOLD,(1.6+s*.6,.95,2.1),m=.9) for s in(1,-1)]+[tube([(1.6+s*.6,1.6,2.1),(1.6+s*(.6+q*.1),1.3,2.1),(1.6+s*.6+q*.22,1.04,2.1)],.008,4,GOLD) for s in(1,-1) for q in(1,-1)];return join(o)
def q_nature():
    """the keeper's tree: a living trunk with round rooms, stairs and flower crowns"""
    seed(614);o=[lathe([(0,0),(4.2,0),(4.0,.14),(3.6,.2),(0,.2)],30,'#5f8f3c',d=0.)]
    o+=[trunk([(0,-.4,0),(.1,2,0),(-.2,4.4,.1),(.2,7.2,0)],(1.55,.55))]
    for i in range(7): a=i*.9;d=V(np.cos(a),0,np.sin(a));o.append(tube(curve([V(0,1.2,0)+d*.9,V(0,.5,0)+d*1.9,V(0,-.1,0)+d*(3.0+U(0,.6))],8),np.linspace(.5,.12,8),8,'#6d4b34',d=BARK))
    for a,y,l,sd in((.4,5.6,3.0,1),(2.3,6.2,2.9,2),(4.1,5.2,3.1,3),(5.5,6.8,2.4,4)):
        d=V(np.cos(a),0,np.sin(a));e=d*l+V(0,y+1.6,0);o.append(tube(curve([V(0,y-.6,0),d*l*.5+V(0,y+.5,0),e],8),np.linspace(.42,.14,8),8,'#6d4b34',d=BARK));o+=foliage(e+V(0,.5,0),(1.75,1.1,1.75),46,['#5fae45','#7cc04c','#4f9a3a','#ff9fd0','#ffc2e2'],620+sd)
    o+=foliage((0.1,8.6,0),(2.2,1.5,2.2),60,['#6fbd4e','#5fae45','#8fd06a','#ff9fd0','#fff0f6'],640)
    # round rooms on the trunk
    for a,y,r in((1.2,3.0,1.15),(3.6,4.1,1.0)):
        d=V(np.cos(a),0,np.sin(a));c=d*1.75;R_=rot('y',90-np.degrees(a));o+=[lathe([(r*.8,y-.75),(r,y-.5),(r,y+.75),(r+.1,y+.85)],20,CREAM,(c[0],0,c[2]),d=PLASTR),*cone(r,1.2,y+.8,'#4f9a3a',(c[0],c[2]),.3,20),disc(.42,(0,0,0),GLOW,.8).tf(c+d*(r+.02)+V(0,y+.1,0),R_)]+[q.tf(c+d*(r+.03)+V(0,y+.1,0),R_) for q in [hoop(.46,.06,OAK[0],0,z=True,n=20)]]+[beam(tuple(d*.7+V(0,y-1.7,0)),tuple(c+d*.5+V(0,y-.75,0)),.10,OAK)]
    for i in range(15): a=5.6-i*.32;y=.35+i*.24;d=V(np.cos(a),0,np.sin(a));o+=[box(d*1.95+V(0,y,0),(.42,.045,.17),.02,rot('y',-np.degrees(a)),pick(OAK),d=PLANK)]
    o+=[tube([(np.cos(5.6-t*4.5)*2.35,.95+t*3.36,np.sin(5.6-t*4.5)*2.35) for t in np.linspace(0,1,24)],.035,6,GOLD,m=.8)]
    o+=[m.tf((np.cos(a)*3.1,y,np.sin(a)*3.1),None,1.1) for a,y in((.4,5.9),(2.3,6.3),(4.1,5.6)) for m in [lantern()]]
    for i in range(26): a=U(0,6.283);q=U(2.4,3.7);o.append(orb((np.cos(a)*q,.26,np.sin(a)*q),U(.06,.12),BLOOMS[int(g_(6))],7,w=.05))
    return join(o)
def g_(n): return T.g.integers(n)
def q_nature2():
    """arbour with a pond, bee hives and seed beds"""
    seed(615);o=[lathe([(0,0),(3.5,0),(3.4,.10),(0,.12)],30,'#5f8f3c')]
    o+=[lathe([(1.1,.10),(1.45,.10),(1.5,.34),(1.3,.36),(1.12,.24)],26,WARM[2],(0,0,-.9),d=STONE),up(lathe([(0,.24),(1.18,.24)],26,'#3f9fd0',(0,0,-.9),e=.12))]+[lathe([(0,.27),(.22,.27),(.24,.28)],10,'#5fae45',(np.cos(a)*.7,0,-.9+np.sin(a)*.6)) for a in(.3,2.2,4.4)]+[m.tf((.55,.28,-.6),None,.5) for m in [petal()]]
    for s in(1,-1):
        for z in(-1.9,.2,2.3): o.append(tube([(s*2.5,0,z),(s*2.5,1.5,z),(s*2.35,2.6,z)],.07,7,OAK[1],d=WOOD))
        o.append(tube([(s*2.35,2.6,-2.2),(s*2.35,2.65,0),(s*2.35,2.6,2.6)],.06,6,OAK[1],d=WOOD))
        for i in range(2): c=(s*1.9,0,1.5+i*.85);o+=[lathe([(.0,.45),(.30,.45),(.36,.62),(.33,.82),(.22,.98),(0,1.04)],14,'#e2b04a',c,d=CLOTH),box((c[0],.22,c[2]),(.30,.05,.28),.02,col=pick(OAK),d=WOOD),orb((c[0],.60,c[2]+.33),.05,'#3a2417',8)]+[box((c[0]+q*.22,.1,c[2]+w*.2),(.03,.1,.03),.01,col=OAK[0]) for q in(1,-1) for w in(1,-1)]
    for z in np.linspace(-2.0,2.4,7): o.append(tube([(x,2.62+.75*np.cos(x/2.35*1.57),z) for x in np.linspace(-2.35,2.35,9)],.04,6,OAK[2],d=WOOD))
    for i in range(300): x=U(-2.45,2.45);z=U(-2.1,2.5);o.append(orb((x,2.62+.78*np.cos(x/2.35*1.57)+U(-.1,.08),z),U(.13,.24),['#5fae45','#7cc04c','#4f9a3a'][i%3] if i%5 else BLOOMS[i%6],6,(1.2,.6,1.2),w=.08))
    return join(o)
def monument():
    """for the capital: four rings turn round a column, and the place of the fifth stays open"""
    seed(616);o=[lathe([(0,0),(3.0,0),(3.0,.25),(2.5,.3),(2.5,.6),(1.9,.66),(1.9,1.0),(0,1.0)],40,WARM[2],d=STONE),hoop(2.75,.05,GOLD,.3,n=36),hoop(2.2,.05,GOLD,.66,n=36),lathe([(.75,1.0),(.85,1.2),(.52,1.6),(.42,5.0),(.62,5.4),(.80,5.5),(.80,5.75),(0,5.75)],24,CREAM,d=STONE),hoop(.72,.06,GOLD,5.45)]
    for i,c in enumerate(('#ff7a3c','#4fc8ff','#dff6ff','#8fd06a')): a=i*np.pi/2+.785;o+=[gem(1.5,.24,6,c,.6,e=.75).tf((np.cos(a)*2.15,.95,np.sin(a)*2.15)),hoop(.34,.04,GOLD,1.02,(np.cos(a)*2.15,np.sin(a)*2.15),n=18),tube(curve([(np.cos(a)*.45,1.7,np.sin(a)*.45),(np.cos(a+1.4)*.52,3.2,np.sin(a+1.4)*.52),(np.cos(a+2.8)*.5,4.9,np.sin(a+2.8)*.5)],14),.035,6,c,e=.7)]
    q=[tube([(np.cos(a)*r,np.sin(a)*r,0) for a in np.linspace(0,6.283,40,endpoint=False)],w,7,GOLD,closed=True,m=.95) for r,w in((1.35,.09),(1.05,.07))]
    o+=[q[0].tf((0,7.2,0),rot('x',22)),q[1].tf((0,7.2,0),rot('y',62)@rot('x',-30)),*[m.tf((0,7.2,0),rot('y',30)) for m in(tube([(np.cos(a)*.72,np.sin(a)*.72,0) for a in np.linspace(.6,5.9,26)],.055,7,'#dfe9ff',m=.6),)],lathe([(.06,5.7),(.05,6.0),(0,6.0)],8,GOLD,m=.9)];return join(o)
def archgate():
    """town arch for the road: two towers and a beam with banners"""
    seed(617);o=[]
    for s in(1,-1): o+=[wall((s*3.5,1.9,0),(.62,1.9,.62),WARM[0])]+[m.tf((s*3.5,0,0)) for m in quoins(.62,.62,0,3.8)+cornice(.62,.62,3.85)]+cone(.85,1.9,4.05,BLUE,(s*3.5,0),.2,16)+[m.tf((s*3.5,2.6,.72),None,1.2) for m in [lantern()]]
    o+=[tube([(x,4.3+.9*np.cos(x/3.5*1.57),0) for x in np.linspace(-3.0,3.0,15)],.16,8,OAK[1],d=WOOD),tube([(x,4.55+.9*np.cos(x/3.5*1.57),0) for x in np.linspace(-3.0,3.0,15)],.05,6,GOLD,m=.9),star_((0,5.55,.1),.38,GOLD,.5)]
    for x in(-1.7,1.7): o+=[m for m in banner_(x,4.75,.06)]
    return join(o)
# ---------------------------------------------------------------- what verdicts leave behind
def wk_paddock():
    seed(620);o=[]
    for i in range(9): a=.7+i*.61;b=a+.61;p=V(np.cos(a)*2.7,0,np.sin(a)*2.7);q=V(np.cos(b)*2.7,0,np.sin(b)*2.7);o+=[box(p+V(0,.6,0),(.08,.62,.08),.03,col=pick(OAK),d=WOOD),beam(p+V(0,.55,0),q+V(0,.55,0),.045,OAK),beam(p+V(0,1.05,0),q+V(0,1.05,0),.045,OAK)]
    o+=[m.tf((.3,0,-.9),rot('y',30)) for m in [hay()]]+[m.tf((-1.0,0,.6),rot('y',70),.42) for m in [trough()]];return join(o+[m.tf((2.05,1.7,1.75),rot('y',-50),1.3) for m in [horseshoe(.3)]]+[tube([(2.05,0,1.7),(2.05,1,1.7),(2.05,2.0,1.7)],.06,7,OAK[1],d=WOOD)])
def wk_maps():
    seed(621);o=[box((0,.55,0),(1.3,.5,.55),.03,col=pick(OAK),d=PLANK),box((0,1.08,0),(1.4,.05,.65),.02,col=OAK[2],d=WOOD)]+[box((s*1.25,1.5,-.45),(.07,1.5,.07),.02,col=pick(OAK),d=WOOD) for s in(1,-1)]+awn(3.0,1.5,3.05,-.55,'#2c7f94','#fff2da')
    o+=[cloth_(lambda u,v:[(u-.5)*2.2,2.5-1.2*v,-.44+.03*np.sin(u*6)],13,8,PARCH),tube([(-1.15,2.52,-.44),(0,2.52,-.44),(1.15,2.52,-.44)],.04,6,GOLD,m=.9),tube([(-.8,1.6,-.38),(-.3,2.0,-.36),(.2,1.7,-.38),(.8,2.2,-.36)],.02,4,RED),star_((.8,2.2,-.35),.07,RED,.3)]
    o+=[lathe([(0,0),(.045,0),(.045,.7),(0,.7)],8,PARCH,(-.9+i*.16,1.12,.1)).tf((0,0,0)) for i in range(4)]+[m.tf((.75,1.1,.05),None,.55) for m in [dc_globe()]];return join(o)
def wk_well():
    seed(622);o=[lathe([(1.0,0),(1.25,0),(1.25,.75),(1.35,.8),(1.35,.92),(1.0,.92),(1.0,.3)],26,WARM[0],d=MASON),up(lathe([(0,.45),(1.02,.45)],24,'#3f9fd0',e=.12))]+[box((s*1.12,1.7,0),(.09,1.0,.09),.03,col=pick(OAK),d=WOOD) for s in(1,-1)]+[tube([(-1.2,2.15,0),(0,2.15,0),(1.45,2.15,0)],.07,8,OAK[1],d=WOOD),tube([(1.45,2.15,0),(1.45,1.9,.0),(1.65,1.9,0)],.03,5,STEEL,m=.8),tube([(.2,2.1,0),(.2,1.6,0),(.2,1.25,0)],.018,4,'#d9c08a')]+[m.tf((.2,.92,0)) for m in [bucket()]]+[m.tf((0,2.65,0),rot('y',90)) for m in groof(1.9,2.3,.95,0,TERRA,.25,.06)]
    for s in(1,-1): o.append(tube(curve([(s*1.3,.7,.2),(s*1.7,.62,.3),(s*1.95,.35,.35)],8),.07,7,GOLD,m=.8));o.append(lathe([(0,.0),(.42,0),(.5,.32),(.42,.32),(0,.06)],16,WARM[1],(s*2.0,0,.36),d=STONE))
    return join(o)
def wk_invent():
    """a wind machine that sorts seeds: cogs, sails, brass"""
    seed(623);o=[lathe([(0,0),(1.7,0),(1.7,.16),(0,.16)],10,WARM[1],d=STONE),lathe([(.75,.16),(.85,.5),(.60,1.7),(.75,1.95),(0,2.1)],18,'#b9824a',m=.5,d=PLANK),hoop(.80,.05,GOLD,.55),hoop(.66,.05,GOLD,1.55)]+gear_(.55,(0,1.15,.86),n=10,t=.06)+gear_(.30,(.70,1.62,.72),n=8,t=.045)+[tube([(0,2.0,0),(0,3.0,0),(0,4.0,0)],.06,8,GOLD,m=.9)]
    for i in range(6): a=i*np.pi/3;d=V(np.cos(a),0,np.sin(a));o+=[tube([V(0,3.8,0),d*.8+V(0,3.75,0),d*1.35+V(0,3.6,0)],.03,5,GOLD,m=.9),orb(tuple(d*1.35+V(0,3.6,0)),.24,['#c0395a','#fff2da'][i%2],12,(1,1,.55))]
    o+=[tube(curve([(-.6,1.4,.2),(-1.2,1.5,.3),(-1.3,.9,.35)],9),.10,8,GOLD,m=.9),lathe([(0,0),(.34,0),(.38,.35),(.32,.35),(0,.08)],14,OAK[1],(-1.3,.16,.35),d=PLANK)];return join(o+[orb((0,4.1,0),.16,'#8fe8ff',12,e=.9)])
def wk_nest():
    seed(624);o=[m.tf((0,.1,0),None,1.15) for m in [nest()]]+[lathe([(0,0),(2.5,0),(2.4,.12),(0,.14)],24,WARM[1],d=STONE)]
    for a in np.linspace(0,6.283,5,endpoint=False)+.3: o+=[tube(curve([(np.cos(a)*2.2,0,np.sin(a)*2.2),(np.cos(a)*2.3,1.7,np.sin(a)*2.3),(np.cos(a)*1.2,2.9,np.sin(a)*1.2),(0,3.1,0)],14),np.linspace(.12,.05,14),7,OAK[1],d=WOOD)]
    for i,a in enumerate((.4,2.5,4.5)): o.append(orb((np.cos(a)*.45,.62,np.sin(a)*.45),.26,['#8fe4ff','#ffb08a','#c9a8ff'][i],16,(1,1.35,1),e=.35))
    return join(o+[orb((0,3.15,0),.2,'#ffd070',14,e=1.)])
# ---------------------------------------------------------------- the mountain
def slabs(o,pts,cols=None): 
    for i,(c,r,s) in enumerate(pts): o.append(rock_(660+i+int(s),r,420,.5,False,.09).tf(c,rot('y',s*37)))
def mineportal():
    """timbered mouth in the cliff with rails, a cart and lamps; the opening looks to +z"""
    seed(630);o=[];slabs(o,(((-3.6,1.3,-1.0),(2.0,2.2,1.7),1),((3.6,1.2,-1.1),(2.0,2.1,1.8),2),((0,4.9,-1.5),(3.4,1.5,1.9),3),((-2.7,3.7,-1.2),(1.7,1.4,1.5),4),((2.8,3.7,-1.3),(1.8,1.5,1.6),5),((-4.9,.5,.2),(1.3,1.1,1.1),6),((4.9,.4,.1),(1.2,1.,1.1),7)))
    o+=[Mesh([(-1.7,0,-1.6),(1.7,0,-1.6),(1.7,3.4,-1.6),(-1.7,3.4,-1.6)],[[0,1,2],[0,2,3]],np.tile([0,0,1.],(4,1)),rgb('#140f16'))]
    for z in(.5,-.6): o+=[box((s*1.75,1.6,z),(.18,1.65,.18),.05,col=pick(OAK),d=WOOD) for s in(1,-1)]+[box((0,3.35,z),(2.25,.20,.20),.05,col=pick(OAK),d=WOOD)]+[beam((s*1.75,2.5,z),(s*1.05,3.2,z),.09,OAK) for s in(1,-1)]
    for s in(1,-1): o.append(tube([(s*.48,.12,-1.5),(s*.48,.12,1.5),(s*.48,.10,5.0)],.045,6,STEEL,m=.85))
    for i in range(9): o.append(box((0,.05,-1.2+i*.72),(.85,.05,.13),.02,rot('y',U(-3,3)),pick(OAK),d=WOOD))
    o+=[m.tf((0,.14,3.3)) for m in orecart(['#b9b2a8','#8fa6c9','#9fe0ff'])]+[m.tf((s*1.75,2.45,.78),None,1.35) for s in(1,-1) for m in [lantern()]]+gear_(.42,(0,3.55,.78),n=9,t=.06)
    for i in range(12): o.append(rock_(690+i,(U(.18,.34),U(.14,.24),U(.18,.3)),90,.5,False,.12).tf((U(1.6,3.8)*(1 if i%2 else -1),.08,U(1.0,4.2))))
    return join(o)
def orecart(cols):
    o=[box((0,.50,0),(.52,.05,.74),.02,col=OAK[0],d=PLANK)]+[box((s*.55,.78,0),(.04,.30,.78),.02,rot('z',-s*9),pick(OAK),d=PLANK) for s in(1,-1)]+[box((0,.78,s*.76),(.52,.30,.04),.02,rot('x',s*7),pick(OAK),d=PLANK) for s in(1,-1)]
    for x in(.42,-.42):
        for z in(.42,-.42): o.append(tube([(x,.24+np.sin(a)*.18,z+np.cos(a)*.18) for a in np.linspace(0,6.283,16,endpoint=False)],.045,6,STEEL,closed=True,m=.8))
    for i in range(11): c=cols[i%len(cols)];o.append((gem(.34,.13,5,c,.6,e=.5) if c=='#9fe0ff' else rock_(700+i,(.2,.17,.18),70,.5,False,.14)).tf((U(-.34,.34),.98+U(0,.12),U(-.5,.5)),euler(U(-30,30),U(0,360),U(-30,30))))
    return o
def cavemouth():
    """place of the landslide: a dark mouth under a leaning slab"""
    seed(631);o=[];slabs(o,(((-3.4,1.2,-.8),(1.9,2.0,1.6),8),((3.3,1.4,-.9),(1.9,2.3,1.7),9),((.2,4.5,-1.1),(3.6,1.3,2.0),10),((-2.4,3.4,-1.2),(1.6,1.3,1.5),11)));o+=[Mesh([(-2.2,0,-1.5),(2.2,0,-1.5),(2.2,3.6,-1.5),(-2.2,3.6,-1.5)],[[0,1,2],[0,2,3]],np.tile([0,0,1.],(4,1)),rgb('#120d14'))]
    o+=[box((-1.7,1.5,.2),(.16,1.7,.16),.05,rot('z',9),pick(OAK),d=WOOD),box((1.6,1.2,.3),(.16,1.3,.16),.05,rot('z',-16),pick(OAK),d=WOOD),box((.1,2.95,.3),(2.0,.17,.17),.05,rot('z',-10),pick(OAK),d=WOOD)];return join(o)
def boulder(): seed(632);return rock_(640,(1.25,1.05,1.1),1100,.5,True,.05)
def vein(sd,c,cr,n):
    seed(sd);o=[rock_(sd,(1.0,.85,.8),800,.45,False,.055)];q=np.random.default_rng(sd)
    for i in range(n):
        a=q.uniform(-2.2,2.2);y=q.uniform(-.05,.8);d=norm(V(np.sin(a),y,np.cos(a))[None])[0];x=norm(np.cross(d,V(0,0,1.01))[None])[0];Q=np.stack([x,d,np.cross(x,d)],1);p=d*V(.78,.68,.62)
        o.append(gem(q.uniform(.35,.7),q.uniform(.08,.14),6,c,.55,e=.75).tf(p,Q) if cr else rock_(sd+20+i,(.24,.17,.2),90,.5,False,.12).tf(p*1.12,Q))
        if not cr: o[-1].c=np.clip(rgb(c)*(.75+.5*o[-1].c.mean(1,keepdims=True)),0,1);o[-1].m=np.full(len(o[-1].v),.7) if not np.isscalar(o[-1].m) else .7
    return join(o)
def v_stone(): return vein(650,'#d9cbb2',False,7)
def v_iron(): return vein(651,'#9fb6dc',False,9)
def v_star(): return vein(652,'#9fe0ff',True,9)
def pick_t(): return join([handle(-.12,.42,.017),tube(curve([(0,.36,-.26),(0,.44,-.10),(0,.45,.02),(0,.42,.14),(0,.34,.28)],12),np.array([.008,.018,.026,.026,.028,.028,.028,.026,.024,.020,.014,.006]),7,STEEL,m=.85),hoop(.024,.009,GOLD,.38)])
def minehall():
    """one great hall with three galleries: stone, iron, star crystal. x across, z from the door (+) inward (-)"""
    seed(640);o=[];R0,Z0,Z1=9.0,9.0,-31.0;N,M_=33,56;P=np.zeros((M_,N,3));A=np.linspace(-.32,np.pi+.32,N)
    for i in range(M_):
        z=Z0+(Z1-Z0)*i/(M_-1);t=i/(M_-1);r=(5.4+3.6*np.sin(np.pi*min(1,t*1.15))**.7+1.2*np.sin(t*19));r*=(.42 if t<.5 else .76)+(.58 if t<.5 else .24)*min(1,min(t,1-t)*9)**.6
        for j,a in enumerate(A): k=1+.13*fbm(np.array([[np.cos(a)*r*.35,np.sin(a)*r*.35,z*.3]]),1.,3,9)[0]*2;P[i,j]=(np.cos(a)*r*k*1.1,max(-.6,np.sin(a)*r*k*.82),z)
    h=sheet(lambda u,v:P[int(round(u*(M_-1))),int(round(v*(N-1)))],M_,N,'#8b7f92',False,d=ROCK);
    if (h.n*(V(0,2,-11)-h.v)).sum(1).mean()<0: h.f=h.f[:,::-1];h.n=-h.n
    z=h.v[:,2];nz=fbm(h.v,.5,4,3)[:,None];k1=np.clip((z+2)/-7.,0,1)[:,None];k2=np.clip((z+14)/-7.,0,1)[:,None];c=rgb('#a2917f')*(1-k1)+rgb('#66749a')*k1;c=c*(1-k2)+rgb('#5a4f92')*k2;h.c=np.clip(c*(.78+.75*nz),0,1);o.append(h)
    fl=sheet(lambda u,v:[(u-.5)*20,.02+.05*np.sin(u*31+v*17)*np.sin(v*41),Z0+(Z1-1.2-Z0)*v],23,45,'#7a6a5e',False,d=ROCK);o.append(up(fl));k=np.clip((fl.v[:,2]+14)/-8.,0,1)[:,None];fl.c=np.clip((rgb('#8a7763')*(1-k)+rgb('#544c80')*k)*(.85+.6*fbm(fl.v,.7,3,5)[:,None]),0,1)
    # door, frames, rails
    for q in(8.2,3.2,-3.4,-10.2,-17.4): 
        w=3.0 if q>6 else 4.7;H_=3.4 if q>6 else 5.0;o+=[box((s*w,H_/2,q),(.22,H_/2+.1,.22),.06,col=pick(OAK),d=WOOD) for s in(1,-1)]+[box((0,H_+.1,q),(w+.5,.24,.24),.06,col=pick(OAK),d=WOOD)]+[beam((s*w,H_-1.1,q),(s*(w-1.1),H_,q),.11,OAK) for s in(1,-1)]+[m.tf((s*(w-.35),H_-.7,q+.3),None,1.7) for s in(1,-1) for m in [lantern()]]
    o+=[Mesh([(-2.4,0,8.7),(2.4,0,8.7),(2.4,3.6,8.7),(-2.4,3.6,8.7)],[[0,2,1],[0,3,2]],np.tile([0,0,-1.],(4,1)),rgb('#cfe9ff'),e=.9)]
    for s in(1,-1): o.append(tube([(s*.48,.12,q) for q in np.linspace(8.5,-31.4,26)],.045,6,STEEL,m=.85))
    for i in range(54): o.append(box((0,.06,8.2-i*.74),(.85,.045,.12),.02,None,pick(OAK),d=WOOD))
    o+=[m.tf((0,.14,-1.0)) for m in orecart(['#d9cbb2','#b9b2a8'])]+[m.tf((0,.14,-13.0)) for m in orecart(['#9fb6dc','#8fa6c9'])]
    # stalactites and crystals
    for i in range(34): q=U(-27,2);x=U(-6,6);o.append(gem(U(.5,1.7),U(.10,.26),6,'#8b7f92',.7).tf((x,6.4-.10*x*x*.6-U(0,.4),q),rot('x',180)))
    for i in range(20):
        s=1 if i%2 else -1;q=-16-U(0,12);o+=[m.tf((s*U(5.2,7.2),U(-.1,.2),q),rot('z',s*U(4,24)),U(.9,1.6)) for m in crystal_cluster(6,1.7,.24,['#9fe0ff','#c9a8ff','#8ff0ff'],700+i,.45,.75)]
    o+=[m.tf((-6.2,-.1,-28.2),None,2.0) for m in crystal_cluster(13,1.9,.24,['#bff0ff','#c9a8ff','#ffe9b0'],760,.7,.9)]
    # foreman's corner and stores
    o+=[box((-4.3,.85,4.6),(1.0,.06,.6),.02,col=OAK[2],d=WOOD)]+[box((-4.3+s*.85,.42,4.6+t*.45),(.07,.42,.07),.02,col=pick(OAK),d=WOOD) for s in(1,-1) for t in(1,-1)]+[box((-4.3,.92,4.6),(.55,.008,.38),.004,rot('y',8),PARCH),orb((-3.7,1.0,4.4),.09,'#ffd070',10,e=1.)]+crate((4.4,0,4.6),.42,81)+crate((4.5,0,3.6),.36,82)+crate((4.4,.84,4.5),.30,83)+barrel((4.0,0,5.7))+barrel((-5.0,0,2.7))
    return join(o)
# ---------------------------------------------------------------- marks and small things
def print_(toes,r,l,col='#ffe9a8'):
    o=[lathe([(0,0),(r,0),(r*.92,.025),(0,.035)],14,col,e=.75).tf((0,0,-r*.3),None,(1,1,l))]
    return join(o+[lathe([(0,0),(r*.42,0),(r*.36,.022),(0,.03)],10,col,e=.75).tf((np.sin(a)*r*1.35,0,np.cos(a)*r*1.35),None,(1,1,1.35)) for a in np.linspace(-.8,.8,toes)])
def tr_paw(): return print_(4,.16,1.)
def tr_hoof(): return join([m.tf((s*.075,0,0),rot('y',s*6)) for s in(1,-1) for m in [lathe([(0,0),(.075,0),(.066,.025),(0,.035)],12,'#ffe9a8',e=.75).tf((0,0,0),None,(1,1,2.1))]])
def tr_ring(): return join([tube([(np.sin(a)*.15,.018,np.cos(a)*.17) for a in np.linspace(.6,5.7,18)],.03,6,'#ffe9a8',e=.75)])
def tr_small(): return join([lathe([(0,0),(.05,0),(.045,.02),(0,.026)],10,'#ffe9a8',e=.8).tf((x,0,z),None,(1,1,q)) for x,z,q in((-.09,.05,2.2),(.09,.05,2.2),(-.03,-.14,1.1),(.04,-.22,1.1))])
def ev_rope(): return join([tube([(np.cos(a)*(.26+.02*np.sin(a*5)),.04*k,np.sin(a)*.26) for k in range(3) for a in np.linspace(0,6.283,20)],.035,6,'#d9b98a',d=CLOTH),orb((.27,.08,.02),.06,RED,8)])
def ev_gear(): return join([m.tf((0,0,0)) for m in gear_(.26,(0,0,0),n=9,t=.05)])
def ev_scale(): return join([sheet(lambda u,v:[(u-.5)*.5*np.sin(np.pi*min(1,v*.8+.2)),(v-.5)*.62,.09*np.cos((u-.5)*3)],9,9,'#7fd0ff',True,e=.45,m=.4),tube([(0,-.3,.09),(0,0,.10),(0,.3,.09)],.012,5,GOLD,m=.9)])
def ev_key(): return join([tube([(np.cos(a)*.11,.22+np.sin(a)*.11,0) for a in np.linspace(0,6.283,18,endpoint=False)],.03,6,GOLD,closed=True,m=1.),tube([(0,.11,0),(0,-.1,0),(0,-.32,0)],.028,6,GOLD,m=1.),box((.06,-.28,0),(.06,.03,.02),.01,col=GOLD,m=1.),box((.05,-.18,0),(.05,.025,.02),.01,col=GOLD,m=1.)])
def ev_cup(): return join([lathe([(0,-.2),(.14,-.2),(.05,-.12),(.04,0),(.16,.10),(.18,.28),(.15,.28),(.12,.12),(0,.06)],18,'#8fd8e8',m=.4,e=.15),hoop(.175,.015,GOLD,.27)])
def bag(): return join([orb((0,.24,0),.30,'#8a4f2c',18,(1,.85,.8),d=LEATHER_),lathe([(.10,.44),(.14,.56),(.05,.52)],14,'#8a4f2c',d=LEATHER_),hoop(.11,.02,GOLD,.46),tube(curve([(-.2,.35,.1),(-.32,.62,.1),(.1,.78,0),(.24,.4,0)],14),.022,6,'#5a3018',d=LEATHER_)])
def wayhat(): return join([up(lathe([(0,.16),(.10,.15),(.13,.10),(.135,.02),(.27,-.02)],24,'#3f8fd0',d=CLOTH)),up(lathe([(.0,.0),(.13,.0),(.27,-.03)],24,'#2f6fb0',d=CLOTH),(0,-1,0)),hoop(.137,.018,GOLD,.035),tube(curve([(.12,.06,0),(.2,.2,-.05),(.16,.3,-.16)],10),np.linspace(.02,.006,10),6,RED)])
OPEN=dict(board=board,scaffold=scaffold,inn=inn,q_craft=q_craft,q_craft2=q_craft2,q_trade=q_trade,q_trade2=q_trade2,q_nature=q_nature,q_nature2=q_nature2,monument=monument,archgate=archgate,wk_paddock=wk_paddock,wk_maps=wk_maps,wk_well=wk_well,wk_invent=wk_invent,wk_nest=wk_nest,mineportal=mineportal,cavemouth=cavemouth,boulder=boulder,tr_paw=tr_paw,tr_hoof=tr_hoof,tr_ring=tr_ring,tr_small=tr_small,ev_rope=ev_rope,ev_gear=ev_gear,ev_scale=ev_scale,ev_key=ev_key,ev_cup=ev_cup,bag=bag,wayhat=wayhat)
OPEN['pick@tool']=pick_t;UNDER=dict(minehall=minehall,v_stone=v_stone,v_iron=v_iron,v_star=v_star);ALL={**OPEN,**UNDER}
def make(k):
    np.random.seed(1)
    try: m=ALL[k]()
    except Exception:
        import traceback;print('FAIL',k,traceback.format_exc()[-500:],flush=True);return None
    s=float(np.ptp(m.v,0).max())
    if '@' not in k and not k.startswith(('tr_','ev_')): bake_ao(m,18 if s>5 else 24,min(1.6,max(.25,s*.25)),.75,None if k=='minehall' else -.02);m.ao=.28+.72*m.ao
    return m
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    ks=sys.argv[1].split(',') if len(sys.argv)>1 else list(ALL)
    with ProcessPoolExecutor(3) as ex: ms=dict(zip(ks,ex.map(make,ks)))
    if any(m is None for m in ms.values()): sys.exit(1)
    for k,m in ms.items(): print(k,len(m.f),m.v.min(0).round(2),m.v.max(0).round(2))
    if len(sys.argv)<2: write_glb(OUT+'settle.glb',{k:ms[k] for k in OPEN});write_glb(OUT+'mine.glb',{k:ms[k] for k in UNDER})
