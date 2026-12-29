"""The founder's great house and hall, the race track, cargo wagon, living table, later quarters of the town and the marks of decisions.
home.glb stands in the first view, hall.glb is the inside of the house, more.glb is loaded later. usage: more.py [name,name]"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from settle import *
import settle as ST_
LEAFS=['#5fae45','#4f9a3a','#79bf52'];BLO=['#ff8fb0','#ffe27a','#ffffff','#b99bff','#ffb347']
def circ(r,y=0,n=28,c=(0,0),a0=0,a1=6.2832): return [(c[0]+np.sin(a)*r,y,c[1]+np.cos(a)*r) for a in np.linspace(a0,a1,n)]
def rim(r,w,col=GOLD,y=0,n=36,c=(0,0),**k): return tube(circ(r,y,n+1,c)[:-1],w,6,col,closed=True,**({'m':.9}|k))
def bush(c,r,n=7,cols=LEAFS): return [blob((c[0]+U(-r,r)*.7,c[1]+U(0,r)*.7,c[2]+U(-r,r)*.7),r*U(.45,.7),pick(cols),(1,.8,1),w=.12) for _ in range(n)]
def flowers(c,r,n=12,y=.0,cols=BLO): return [orb((c[0]+np.cos(a)*q,c[1]+y+U(0,.08),c[2]+np.sin(a)*q),U(.035,.06),pick(cols),7,(1,.8,1),w=.25) for a,q in((U(0,6.28),r*np.sqrt(U(0,1))) for _ in range(n))]
def sidegable(H,L,y,h,col,s): return Mesh([(s*H,y,-L),(s*H,y,L),(s*H,y+h*.95,0)],[[1,0,2]] if s>0 else [[0,1,2]],np.tile([s,0,0],(3,1)),rgb(col),d=PLASTR)
_groof=groof
def groof(*a,**k):
    """the coarse lining of a large curved roof is lowered, so it never cuts through the tiles"""
    return [m.tf((0,-.045*max(a[2] if len(a)>2 else 3,1)-.02,0)) if len(m.v)==21 and np.allclose(m.c[0],rgb('#5a3d28')) else m for m in _groof(*a,**k)]
def post(x,z,h,w=.10): return box((x,h/2,z),(w,h/2,w),.03,col=pick(OAK),d=WOOD)
# ---------------------------------------------------------------- the founder's great house, twice the first one
def home2():
    """12.4 x 13 m with a round tower, two gables, a terrace over the porch and a crystal lamp; front is +z"""
    seed(801);o=[];hw,hl=5.6,5.9
    o+=[wall((0,2.05,0),(hw,2.05,hl)),wall((0,.24,0),(hw+.2,.26,hl+.2),WARM[1],STONE)]+quoins(hw,hl,0,4.1)+cornice(hw,hl,4.1);H,L=hw+.35,hl+.35
    o+=[wall((0,5.95,0),(H,1.75,L),CREAM,PLASTR)]+frame(H,L,4.3,7.7,6,6)+corbels(hw,hl,4.15,10,1)+corbels(hw,hl,4.15,10,-1)
    h=7.2
    for s in(1,-1):
        o.append(gable(H,L,7.7,h,CREAM,s));z=s*(L+.04)
        o+=[box((0,7.7+h*.42,z),(.10,h*.42,.08),.02,col=pick(OAK),d=WOOD),box((0,7.7+h*.30,z),(H*.64,.10,.08),.02,col=pick(OAK),d=WOOD),box((0,7.7+h*.58,z),(H*.38,.09,.08),.02,col=pick(OAK),d=WOOD)]+[beam((q*H*.60,7.75,z),(q*H*.30,7.7+h*.58,z),.07,OAK) for q in(1,-1)]
    o+=groof(2*H,2*L,h,7.7,'#b5533c',.75,.34)
    # cross gable to the east and dormers: the roof is full of rooms
    for s in(1,-1):
        for z in(-3.4,3.0): o+=dormer(2.0,1.8,8.6,s*4.3,z,90*s,BLUE)
    # great rose window over the terrace
    c=V(0,10.35,L+.06);o+=[lathe([(0,0),(1.18,0)],36,'#ffb84a',e=.75).tf(c,rot('x',90)),tube([c+V(np.cos(a)*1.22,np.sin(a)*1.22,.04) for a in np.linspace(0,6.283,36,endpoint=False)],.13,8,OAK[0],closed=True,d=WOOD),tube([c+V(np.cos(a)*.6,np.sin(a)*.6,.06) for a in np.linspace(0,6.283,26,endpoint=False)],.04,6,GOLD,closed=True,m=.9)]+[beam(c+V(np.cos(a)*.6,np.sin(a)*.6,.06),c+V(np.cos(a)*1.2,np.sin(a)*1.2,.06),.032,[GOLD]) for a in np.linspace(0,6.283,10,endpoint=False)]+[star_(c+V(0,0,.09),.40,GOLD,.3)]
    # porch: four stone columns carry a terrace with a green edge
    P=hl+3.1
    o+=[box((0,.12,hl+1.7),(4.5,.13,1.75),.04,col=WARM[2],d=STONE)]+[box((0,-.02-.12*j,P+.35+.34*j),(1.9+.25*j,.11,.42),.04,col=pick(WARM),d=STONE) for j in range(2)]
    for x in(-4.1,-1.7,1.7,4.1): o+=[lathe([(0,.22),(.36,.22),(.36,.42),(.25,.52),(.22,2.0),(.21,3.2),(.33,3.42),(.36,3.58),(0,3.58)],16,WARM[0],(x,0,P-.1),d=STONE),hoop(.24,.03,GOLD,3.28,(x,P-.1))]
    o+=[box((0,3.72,hl+1.75),(4.75,.16,1.95),.05,col=WARM[2],d=STONE)]+[q.tf((0,3.90,hl+.05)) for q in balcony(9.2,3.45,OAK,False)[1:]]+drift(-4.6,4.6,3.95,P+.55,150,.16,1.0)
    for x in(-4.3,4.3): o+=[lathe([(0,3.9),(.40,3.9),(.52,4.5),(.44,4.5),(0,4.4)],14,TERRA,(x,0,P-.05),d=STONE)]+bush((x,4.75,P-.05),.55,8)+flowers((x,5.1,P-.05),.45,10)
    o+=[q.tf((0,.25,hl+.04)) for q in adoor(1.9,2.35,'#2c5a96')]+[q.tf((x,1.25,hl+.04)) for x in(-3.6,3.6) for q in awin(1.35,1.35,box_=True)]+[q.tf((0,4.05,L+.05)) for q in adoor(1.4,1.9,'#8a3f4c')[:-2]]+[q.tf((x,4.95,L+.05)) for x in(-3.6,3.6) for q in awin(1.1,1.35,stone_=False,shut=BLUE)]
    o+=[m.tf((x,2.95,P-.5),None,1.6) for m in[lantern()] for x in(-2.9,2.9)]
    for s in(1,-1):
        R_=rot('y',90*s)
        for z in(-3.9,0,3.9):
            if s<0 and z>3: continue
            o+=[q.tf((s*(hw+.03),1.25,z),R_) for q in awin(1.15,1.3)]+[q.tf((s*(H+.03),4.95,z),R_) for q in awin(1.0,1.25,stone_=False,box_=True,shut=BLUE)]
    for x in(-3.4,0,3.4): o+=[q.tf((x,4.95,-L-.05),rot('y',180)) for q in awin(1.0,1.25,stone_=False,box_=True)]
    # round tower with an open lantern room
    T_=(-6.6,3.6);tw=turret(2.35,12.6,.1,BLUE,T_,0,CREAM,5,False,arc=(-150,60));o+=tw[:-1]
    y=12.7;o+=[lathe([(2.6,y),(2.9,y+.1),(2.9,y+.32),(2.5,y+.38)],28,WARM[2],(T_[0],0,T_[1]),d=STONE)]+[lathe([(.14,y+.3),(.11,y+1.4),(.12,y+2.4),(.18,y+2.6)],9,GOLD,(T_[0]+np.cos(a)*1.95,0,T_[1]+np.sin(a)*1.95),m=.9) for a in np.linspace(0,6.283,8,endpoint=False)]
    o+=[tube(circ(2.15,y+1.0,29,T_)[:-1],.05,6,GOLD,closed=True,m=.9)]+[q.tf((T_[0],y+.5,T_[1])) for q in[gem(2.0,.50,7,'#7fe0ff',.5,e=.95),rim(.72,.035,GOLD,1.0),rim(.90,.025,GOLD,.75)]]+cone(2.3,4.6,y+2.6,BLUE,T_,.45)
    # small garden turret on the other corner, chimneys, ivy
    o+=turret(1.15,8.6,3.4,BLUE,(5.7,5.7),0,CREAM,3,False,arc=(0,150))+chimney(2.8,-3.2,10,15.6)+chimney(-2.9,-1.6,10,15.9)
    for i in range(170): t=U()**1.2;a=U(0,1);x=-5.6+U(-.5,1.3)*(1-t*.6);o.append(blob((5.72+U(0,.12),t*6.6,-5.4+a*2.4*(1-t*.5)),U(.11,.24),pick(LEAFS+['#8fcf5f']),(.5,1,1),w=.1))
    for x,z in((3.2,P+.2),(-3.2,P+.2),(6.3,-1.9),(6.3,1.9),(2.4,-6.4),(-2.4,-6.4)): o+=bush((x,.25,z),.55,8)+flowers((x,.75,z),.5,10)
    # weather vane: a little dragon
    p=V(0,15.6,L+.5);return join(o)
# ---------------------------------------------------------------- inside: hall with a gallery
def hall():
    """22 x 18 m, 7 m to the eaves. Gallery 4 m deep along the back at y=3.5, stair along +x, hearth on -x, door in the +z wall"""
    seed(802);W,Z,H=11.,9.,7.;o=[];G_=3.5
    for i in range(44):
        x=-W+(i+.5)*.5;a=(i*7%5)*.9
        for z0,l in((-Z+(2.6+a)/2,(2.6+a)/2),(-Z+2.6+a+3.0,3.0),((-Z+8.6+a+Z)/2,(Z+Z-8.6-a)/2)): o.append(box((x,-.05,z0),(.245,.05,l-.01),.012,col=pick(OAK,.12),d=PLANK))
    o.append(box((0,-.18,0),(W,.05,Z),.01,col='#3a2417',d=PLANK))
    def side(L_,op,R_,t):
        """op: (centre, half width, sill, top) of true openings, two rows"""
        q=[];ed=sorted({-L_,L_}|{c+s*w for c,w,_,_ in op for s in(1,-1)})
        for a,b in zip(ed,ed[1:]):
            m=(a+b)/2;ys=[0]+[y for c,w,lo,hi in sorted(op,key=lambda r:r[2]) if abs(m-c)<w for y in(lo,hi)]+[H]
            for lo,hi in zip(ys[::2],ys[1::2]):
                if hi-lo>.05: q.append(wall((m,(lo+hi)/2,0),((b-a)/2,(hi-lo)/2,.14),CREAM,PLASTR))
        for c,w,a,b in op:
            q+=[box((c,b+.08,.10),(w+.20,.10,.14),.03,col=pick(OAK),d=WOOD)]+[box((c+s*(w+.07),(a+b)/2,.10),(.09,(b-a)/2+.02,.13),.03,col=pick(OAK),d=WOOD) for s in(1,-1)]
            if a>.05: q+=[box((c,a-.06,.18),(w+.26,.07,.24),.03,col=pick(OAK),d=WOOD),box((c,(a+b)/2,0),(.035,(b-a)/2,.05),.01,col=pick(OAK),d=WOOD)]+[box((c,a+(b-a)*k,0),(w,.03,.05),.01,col=pick(OAK),d=WOOD) for k in(.35,.70)]
        X=np.linspace(-L_,L_,int(L_*2/3.6)+1)
        for x in X[1:-1]:
            if all(abs(x-c)>w+.2 for c,w,*_ in op): q.append(box((x,H/2,.13),(.13,H/2,.10),.03,col=pick(OAK),d=WOOD))
        lo=[r for r in op if r[2]<1.0]
        for a,b in zip([-L_]+[c+w for c,w,*_ in sorted(lo)],[c-w for c,w,*_ in sorted(lo)]+[L_]): q+=[wall(((a+b)/2,.48,.16),((b-a)/2-.1,.48,.05),'#6b4326',PLANK),box(((a+b)/2,.99,.19),((b-a)/2-.1,.055,.08),.02,col=OAK[0],d=WOOD)]
        q.append(box((0,H-.12,.14),(L_,.14,.12),.03,col=pick(OAK),d=WOOD));return [m.tf(t,R_) for m in q]
    o+=side(W,[(-7.2,1.0,4.6,6.3),(0,1.5,4.4,6.6),(7.2,1.0,4.6,6.3),(-7.8,.9,1.2,2.7),(5.4,.9,1.2,2.7)],None,(0,0,-Z))
    o+=side(W,[(0,.95,0,2.75),(-6.2,1.5,1.2,3.4),(6.2,1.5,1.2,3.4),(0,1.6,4.3,6.4)],rot('y',180),(0,0,Z))
    o+=side(Z,[(-5.8,1.1,1.2,3.4),(2.8,1.0,4.5,6.2),(-5.8,1.0,4.5,6.2)],rot('y',90),(-W,0,0))
    o+=side(Z,[(-6.8,1.1,1.2,3.4),(0,1.2,4.5,6.4)],rot('y',-90),(W,0,0))
    o+=[q.tf((0,0,Z+.02),rot('y',180)) for q in adoor(1.8,2.0,'#2c5a96')]
    # roof
    R=3.6
    for s in(1,-1): o.append(up(sheet(lambda u,v:[(u-.5)*2*W,H+v*R,s*Z*(1-v)],9,5,'#8a5a34',True,d=PLANK),(0,-1,0)))
    for x,s in((-W,1),(W,-1)): o.append(up(Mesh([(x,H,-Z),(x,H,Z),(x,H+R,0)],[[0,1,2]],np.array([[s,0,0]]*3,float),rgb(CREAM),d=PLASTR),(s,0,0)))
    for i in range(6):
        x=-W+.4+i*(2*W-.8)/5;o+=[beam((x,H,-Z+.1),(x,H+R-.1,0),.15,OAK),beam((x,H,Z-.1),(x,H+R-.1,0),.15,OAK),beam((x,H,-Z),(x,H,Z),.17,OAK),beam((x,H,0),(x,H+R-.2,0),.11,OAK)]+[beam((x,H+.1,s*4.6),(x,H+R*.52,s*2.0),.08,OAK) for s in(1,-1)]
    o.append(beam((-W,H+R-.12,0),(W,H+R-.12,0),.19,OAK))
    # gallery on turned posts
    o+=[box((-W+(i+.5)*.55,G_-.06,-Z+2.05),(.27,.06,2.05),.012,col=pick(OAK,.12),d=PLANK) for i in range(40)]+[beam((-W,G_-.24,-Z+4.0),(W,G_-.24,-Z+4.0),.15,OAK)]
    for x in(-10.6,-6.2,-2.1,2.1,6.2): o+=[lathe([(0,0),(.26,0),(.26,.28),(.15,.36),(.13,1.5),(.18,1.6),(.13,1.72),(.14,2.9),(.24,3.04),(.26,G_-.36),(0,G_-.36)],14,OAK[1],(x,0,-Z+4.0),d=WOOD)]+[beam((x,2.6,-Z+4.0),(x+s*.75,G_-.3,-Z+4.0),.07,OAK) for s in(1,-1)]
    def railing(a,b,n):
        a,b=V(*a),V(*b);q=[beam(a+V(0,1.02,0),b+V(0,1.02,0),.07,OAK),beam(a+V(0,.14,0),b+V(0,.14,0),.04,OAK)]
        for i in range(n+1): p=a+(b-a)*i/n;q.append(lathe([(.03,.12),(.05,.22),(.075,.38),(.035,.56),(.03,.78),(.05,1.0)],7,pick(OAK),p,d=WOOD))
        return q
    o+=railing((-W+.2,G_,-Z+4.0),(8.0,G_,-Z+4.0),46)+[m for x in(-6.2,-2.1,2.1,6.2,8.0) for m in[box((x,G_+.56,-Z+4.0),(.10,.58,.10),.03,col=OAK[0],d=WOOD),orb((x,G_+1.22,-Z+4.0),.11,GOLD,12,m=.9)]]
    # stair along +x: from z=4.6 up to the gallery at z=-5
    n=20;z1,z0=-Z+4.0,4.6
    for i in range(n): z=z0+(z1-z0)*(i+.5)/n;y=G_*(i+1)/n;o+=[box((9.5,y-.04,z),(1.45,.04,.27),.012,col=pick(OAK,.12),d=PLANK),box((9.5,y-.13,z+.22),(1.42,.09,.02),.006,col=OAK[0],d=PLANK)]
    for x in(8.05,10.92): o.append(beam((x,-.05,z0+.15),(x,G_-.12,z1+.1),.13,OAK))
    o+=railing((8.05,.12,z0-.05),(8.05,G_,z1),22)+[box((8.05,.62,z0+.1),(.13,.62,.13),.03,col=OAK[0],d=WOOD),orb((8.05,1.36,z0+.1),.16,'#7fe0ff',14,e=.8),hoop(.12,.02,GOLD,1.26,(8.05,z0+.1))]
    # hearth on -x
    q=archwall(3.4,2.3,1.9,.85,.45,(0,0,0),WARM[1])+[wall((0,3.6,-.02),(1.05,1.35,.42),WARM[1]),wall((0,5.9,-.1),(.8,1.4,.34),WARM[0]),box((0,2.42,.10),(1.9,.11,.66),.04,col=pick(OAK),d=WOOD),wall((0,.9,-.42),(1.3,.9,.06),'#2b2320',MASON),box((0,.05,.9),(1.7,.06,.6),.03,col=WARM[2],d=STONE)]+[beam((-.6+.12*i,.12+.08*i,-.1+.07*i),(.6-.10*i,.14+.09*i,.02-.05*i),.085,['#5a3a24']) for i in range(4)]+[blob((U(-.4,.4),.24+U(0,.12),U(-.15,.15)),.10,'#ff7a2e',e=1.) for _ in range(12)]
    q+=[m.tf((0,3.55,.46)) for m in[rim(.62,.06,GOLD,0),star_((0,0,.03),.42,GOLD,.4)] ][1:]+[tube([(np.cos(a)*.66,3.55+np.sin(a)*.66,.44) for a in np.linspace(0,6.283,30,endpoint=False)],.06,6,GOLD,closed=True,m=.9)]+[orb((x,2.62,.25),.09,c,10,e=.4) for x,c in((-1.4,'#ff8fb0'),(1.35,'#7fd8ff'))]+[lathe([(0,0),(.05,0),(.05,.34),(0,.36)],8,'#fff2d0',(x,2.53,.2),e=.25) for x in(-1.0,-.8,.95)]
    o+=[m.tf((-W+.48,0,1.0),rot('y',90)) for m in q]
    # library under the gallery
    def shelf(x0,x1,y0,rows,z):
        s=[box(((x0+x1)/2,y0+.12+k*.62,z+.30),((x1-x0)/2,.035,.28),.01,col=OAK[0],d=WOOD) for k in range(rows+1)]+[box((x,y0+rows*.31+.1,z+.30),(.06,rows*.31+.12,.31),.02,col=OAK[0],d=WOOD) for x in(x0,x1)]
        for k in range(rows):
            x=x0+.12
            while x<x1-.15:
                w=U(.03,.07);h=U(.30,.48)
                if U()<.10: x+=.2;continue
                s.append(box((x+w,y0+.16+k*.62+h/2,z+.32),(w*.95,h/2,.19),.01,rot('z',U(-3,3)),pick(['#8a2f3a','#2f5f8a','#3f7a4a','#c9963f','#5a3a86','#d8c8a4']),d=CLOTH));x+=2*w+.006
        return s
    o+=shelf(-6.5,-2.4,0,5,-Z)+shelf(-2.0,2.0,0,5,-Z)+shelf(-5.9,-1.8,G_,4,-Z) if False else shelf(-6.5,-2.4,0,5,-Z)+shelf(-2.0,2.0,0,5,-Z)
    o+=shelf(2.6,5.6,G_,3,-Z)
    # writing desk under the left gallery
    o+=[box((-8.6,.80,-6.2),(1.1,.05,.62),.02,col=OAK[1],d=PLANK)]+[box((-8.6+s*.95,.40,-6.2+t*.48),(.06,.38,.06),.02,col=OAK[0],d=WOOD) for s in(1,-1) for t in(1,-1)]+[sheet(lambda u,v:[-8.6+(u-.5)*.8,.862+.015*np.sin(u*9),-6.2+(v-.5)*.55],9,5,PARCH,True),lathe([(0,0),(.07,0),(.05,.08),(.02,.1),(0,.1)],10,'#27407a',(-7.9,.85,-6.4))]+[m.tf((-9.35,.85,-6.4),None,1.1) for m in[lantern()]]+[lathe([(0,.46),(.30,.46),(.32,.53),(0,.57)],16,'#6d2f62',(-8.6,0,-5.1),d=CLOTH)]+[beam((-8.6+np.cos(b)*.24,.48,-5.1+np.sin(b)*.24),(-8.6+np.cos(b)*.30,0,-5.1+np.sin(b)*.30),.035,OAK) for b in(0,1.57,3.14,4.71)]
    # bedroom on the gallery
    B=(-8.4,G_,-6.7);o+=[box((B[0],G_+.36,B[2]),(1.25,.20,1.65),.05,col=pick(OAK),d=WOOD),box((B[0],G_+.62,B[2]+.05),(1.18,.16,1.55),.12,col='#f2e6d2',d=CLOTH),box((B[0],G_+.76,B[2]+.55),(1.26,.10,1.10),.08,col='#2f5a9e',d=CLOTH)]+[box((B[0]+s*.55,G_+.86,B[2]-1.2),(.45,.12,.28),.11,col='#fff6e4',d=CLOTH) for s in(1,-1)]+[box((B[0]+s*1.2,G_+1.25,B[2]+t*1.6),(.08,1.25,.08),.03,col=OAK[0],d=WOOD) for s in(1,-1) for t in(1,-1)]
    o+=[cloth_(lambda u,v:[B[0]+(u-.5)*2.7,G_+2.50+.30*np.sin(v*np.pi)-.05*np.sin(u*np.pi),B[2]+(v-.5)*3.5],9,9,'#3f6fb8')]+[tube([(B[0]+s*1.2,G_+2.5,B[2]-1.6),(B[0]+s*1.2,G_+2.52,B[2]+1.6)],.05,6,GOLD,m=.9) for s in(1,-1)]
    # sitting corner by the fire
    for x,z,a in((-7.4,-1.1,200),(-7.4,3.1,-20)): o+=[m.tf((x,0,z),rot('y',a)) for m in[box((0,.36,0),(.62,.18,.58),.12,col='#8a3340',d=CLOTH),box((0,.86,-.50),(.62,.55,.16),.14,col='#8a3340',d=CLOTH)]+[box((s*.62,.55,0),(.14,.26,.56),.11,col='#a04452',d=CLOTH) for s in(1,-1)]+[lathe([(0,0),(.05,0),(.07,.18),(0,.18)],8,OAK[0],(s*.5,0,t*.45),d=WOOD) for s in(1,-1) for t in(1,-1)]]
    o+=[sheet(lambda u,v:V(-7.4,.02,1.0)+V(np.cos(u*6.283)*2.1*v,0,np.sin(u*6.283)*1.7*v),36,4,'#b5553a',True,d=CLOTH),tube([(-7.4+np.cos(a)*2.05,.03,1.0+np.sin(a)*1.65) for a in np.linspace(0,6.283,36,endpoint=False)],.03,5,GOLD,closed=True,d=CLOTH)]
    # long carpet from the door, banners, chandeliers
    o+=[sheet(lambda u,v:[(u-.5)*2.6,.015,1.4+v*7.2],3,9,'#2c4f8f',True,d=CLOTH)]+[box((s*1.24,.022,5.0),(.05,.006,3.6),.003,col=GOLD,d=CLOTH) for s in(1,-1)]
    o+=[banner_cloth(1.1,2.6).tf((x,6.5,Z-.25),rot('y',180)) for x in(-3.6,3.6)]+[banner_cloth(.9,2.0).tf((-W+.25,6.2,s),rot('y',90)) for s in(-1.6,6.2)]
    for x in(-5.0,3.0):
        o+=[tube([(x,H+R-.6,.6),(x,6.0,.6)],.03,5,'#3a3038'),*[q.tf((x,0,.6)) for q in[tube(circ(1.15,5.6,33)[:-1],.06,7,GOLD,closed=True,m=.9),tube(circ(.55,5.95,21)[:-1],.045,6,GOLD,closed=True,m=.9)]]]
        for a in np.linspace(0,6.283,8,endpoint=False): p=(x+np.cos(a)*1.15,5.66,.6+np.sin(a)*1.15);o+=[orb((p[0],p[1]+.16,p[2]),.12,'#ffe0a0',10,(1,1.2,1),e=1.),beam((x,6.05,.6),p,.018,[GOLD])]
    for x,z in((10.2,7.8),(-10.2,7.9),(10.2,-4.2)): o+=[lathe([(0,0),(.34,0),(.46,.62),(.38,.62),(0,.52)],16,TERRA,(x,0,z),d=STONE)]+[sheet(lambda u,v,a=a:V(x+np.cos(a)*u*.95+(v-.5)*.22*np.sin(np.pi*min(1,u+.1))*-np.sin(a),.6+1.7*u-.9*u*u,z+np.sin(a)*u*.95+(v-.5)*.22*np.sin(np.pi*min(1,u+.1))*np.cos(a)),7,3,pick(LEAFS),True,w=.1) for a in np.linspace(0,6.283,13,endpoint=False)]
    m=join(o);bake_ao(m,20,2.2,.75);m.ao=.32+.68*m.ao;return m
# ---------------------------------------------------------------- living table
def worldtable():
    """round table of dark wood with a brass ring; the land itself is laid on it by the game"""
    seed(803);o=[lathe([(0,0),(.75,0),(.78,.08),(.42,.20),(.26,.36),(.30,.52),(.70,.66),(1.62,.74),(1.80,.80),(1.80,.94),(1.70,.98),(1.66,.86),(0,.86)],44,OAK[0],d=WOOD),rim(1.75,.045,GOLD,.97,48),rim(.80,.03,GOLD,.08),rim(1.62,.022,'#7fe0ff',.89,48,e=.9,m=0)]
    for a in np.linspace(0,6.283,16,endpoint=False): o.append(box((np.sin(a)*1.75,.98,np.cos(a)*1.75),(.02,.012,.06),.004,rot('y',np.degrees(a)),GOLD,m=.9))
    for i,(a,c) in enumerate(zip(np.linspace(.39,.39+4.713,4),('#ff7a4a','#6fd0ff','#8fd06a','#e8f0ff'))): o+=[gem(.24,.07,6,c,.5,e=.8).tf((np.sin(a)*1.86,.86,np.cos(a)*1.86)),rim(.09,.016,GOLD,.86,14,(np.sin(a)*1.86,np.cos(a)*1.86))]
    for a in(.0,2.094,4.189): o.append(tube(curve([(np.sin(a)*.3,.45,np.cos(a)*.3),(np.sin(a)*.75,.30,np.cos(a)*.75),(np.sin(a)*1.05,.03,np.cos(a)*1.05),(np.sin(a)*1.2,.08,np.cos(a)*1.2)],14),np.linspace(.12,.05,14),8,OAK[1],d=WOOD))
    return join(o)
def tb_dragon(): return join([tube(curve([(0,.02,-.09),(0,.05,-.03),(0,.055,.03),(0,.075,.07)],10),np.array([.004,.008,.013,.016,.018,.017,.013,.009,.010,.007]),7,PALE_)]+[sheet(lambda u,v,s=s:[s*(.01+.13*u),.06+.035*np.sin(u*2.6),.02+(v-.5)*.09*(1-u*.7)-u*.03],7,4,PALE_,True,e=.2) for s in(1,-1)])
PALE_='#f4f0e6'
def tb_horse(): return join([ell_b((0,.055,0),(.016,.018,.036)),tube([(0,.06,.03),(0,.095,.05),(0,.09,.075)],[.011,.009,.006],6,PALE_)]+[tube([(s*.01,.05,z),(s*.011,0,z+.006)],.005,5,PALE_) for s in(1,-1) for z in(.024,-.024)]+[tube([(0,.065,-.034),(0,.04,-.055)],[.006,.002],5,PALE_)])
def ell_b(c,r): return blob(c,1.,PALE_,r)
def tb_cart(): return join([box((0,.045,0),(.028,.018,.042),.006,col='#c98a4a',d=PLANK),blob((0,.07,0),.026,'#ffd88a',(1,.7,1.3))]+[lathe([(0,-.004),(.022,-.004),(.022,.004),(0,.004)],12,'#7a4a2a').tf((s*.034,.022,z),rot('z',90)) for s in(1,-1) for z in(.024,-.024)])
def tb_flag(): return join([tube([(0,0,0),(0,.15,0)],.005,5,GOLD,m=.9),sheet(lambda u,v:[.002+u*.075,.145-v*.05,.008*np.sin(u*6)],6,3,PALE_,True,e=.3),orb((0,.155,0),.010,GOLD,8,m=.9)])
def tb_you(): return join([lathe([(0,0),(.034,0),(.030,.012),(.012,.035),(.016,.075),(0,.085)],12,'#ffd23f',e=.45),orb((0,.105,0),.022,'#ffd23f',10,e=.6)])
# ---------------------------------------------------------------- race track
def racegate():
    """start and finish: two timber towers, a painted beam, banners and a great horseshoe. 13 m wide, looks along z"""
    seed(811);o=[]
    for s in(1,-1):
        x=s*6.4;o+=[box((x,.35,0),(1.0,.36,1.0),.08,col=WARM[1],d=STONE)]+[box((x+a*.7,3.0,b*.7),(.13,2.7,.13),.03,col=pick(OAK),d=WOOD) for a in(1,-1) for b in(1,-1)]+[box((x,y,0),(.88,.09,.88),.03,col=pick(OAK),d=PLANK) for y in(2.4,5.6)]
        for b in(1,-1): o+=[beam((x-.7,.7,b*.7),(x+.7,2.35,b*.7),.055,OAK),beam((x+.7,2.5,b*.7),(x-.7,5.5,b*.7),.055,OAK)]
        o+=cone(1.05,2.2,5.75,BLUE if s>0 else '#b5533c',(x,0),.35,n=16)+[m.tf((x,4.6,.9),None,1.0) for m in[banner_cloth(1.0,2.0)]]+[m.tf((x-s*1.1,5.0,.3),None,1.3) for m in[lantern()]]
    o+=[beam((-6,5.2,0),(6,5.2,0),.20,OAK),beam((-6,4.3,0),(6,4.3,0),.12,OAK)]
    for i in range(12): x=-5.05+i*.92;o.append(box((x,4.75,0),(.46,.40,.06),.02,col=['#f6ecd6','#2f63b4'][i%2],d=PLANK))
    o+=[m.tf((0,5.35,.18),None,3.1) for m in[horseshoe()]]+[star_((0,5.35,.30),.36,'#ffe27a',.7)]
    for i in range(30): t=(i+.5)/30;x=-6+12*t;y=4.2-.9*np.sin(np.pi*((t*3)%1));o.append(sheet(lambda u,v:[x+(u-.5)*.30*(1-v),y-.36*v,.18],3,3,pick([RED,'#3f8fd0',GOLD,'#6fae45','#fff1d6']),True,d=CLOTH,w=.2))
    return join(o)
def trackfence():
    seed(812);o=[]
    for x in(-2,0): o+=[box((x,.55,0),(.08,.62,.08),.025,col='#f4ead6',d=WOOD),orb((x,1.22,0),.09,RED,8)]
    return join(o+[beam((-2.02,y,.05),(2.02,y,.05),.055,['#fff4e0','#f0e2c8']) for y in(.98,.52)])
def hurdle():
    seed(813);o=[];W=2.6
    for s in(1,-1): o+=[box((s*W,.62,0),(.10,.66,.10),.03,col='#f4ead6',d=WOOD),box((s*W,.08,0),(.14,.08,.55),.03,col=OAK[0],d=WOOD),orb((s*W,1.36,0),.13,GOLD,10,m=.9)]
    for i in range(7): x=-W+.38+i*(2*W-.76)/6;o.append(tube([(x-.36,.80,0),(x+.36,.80,0)],.07,8,[RED,'#fff4e0'][i%2],d=WOOD))
    for i in range(60): o.append(blob((U(-W+.2,W-.2),U(.05,.55),U(-.16,.16)),U(.10,.18),pick(LEAFS),(1,.9,1),w=.1))
    return join(o+flowers((0,.55,0),.1,0)+[orb((U(-W+.3,W-.3),U(.5,.68),U(-.15,.15)),.05,pick(BLO),7,w=.2) for _ in range(26)])
def slalom(): seed(814);return join([lathe([(0,0),(.24,0),(.20,.10),(0,.12)],14,OAK[0],d=WOOD),stripes(tube([(0,.1,0),(0,1.0,0),(0,2.0,0)],.055,8,RED,d=WOOD),1,.33,RED,'#fff4e0'),orb((0,2.08,0),.11,GOLD,10,m=.9),sheet(lambda u,v:[.05+u*.6*(1-.0),1.95-v*.36*(1-u*.9)-u*.18,.03*np.sin(u*7)],8,4,'#ffd23f',True,d=CLOTH,w=.3)])
def stands():
    """three rows of benches under a striped awning; people sit looking to +z"""
    seed(815);o=[];W=4.6
    for k in range(3): z=-.2-k*1.0;y=.42+k*.48;o+=[box((0,y,z),(W,.05,.26),.02,col=OAK[2],d=PLANK),box((0,y-.30,z-.5),(W,.05,.28),.02,col=OAK[1],d=PLANK)]+[box((x,y/2,z),(.06,y/2,.20),.02,col=pick(OAK),d=WOOD) for x in np.linspace(-W+.2,W-.2,4)]
    o+=[box((s*W,1.75,z),(.09,1.75,.09),.03,col=pick(OAK),d=WOOD) for s in(1,-1) for z in(.35,-2.8)]
    for i in range(12): x0=-W-.2+i*(2*W+.4)/12;c=['#3f6fb8','#fff1d6'][i%2];o.append(sheet(lambda u,v:[x0+u*(2*W+.4)/12,3.35+v*.75-.10*np.sin(v*3.14),.75-3.9*v],3,6,c,True,d=CLOTH));o.append(sheet(lambda u,v:[x0+u*(2*W+.4)/12,3.35-.3*v*np.sqrt(max(.05,1-((u-.5)*2)**2)),.76],7,2,c,True,d=CLOTH,w=.12))
    return join(o+[orb((s*W,3.55,.35),.12,GOLD,10,m=.9) for s in(1,-1)])
def tackshed():
    """open shed of the track: saddles, horseshoes, a forge corner and prize ribbons"""
    seed(816);o=[box((0,.06,0),(3.2,.08,2.1),.03,col=WARM[1],d=STONE),wall((0,1.45,-1.9),(3.0,1.4,.08),'#a8794a',PLANK)]+[post(s*2.95,1.8,2.9,.12) for s in(1,-1)]+[wall((s*2.95,1.45,-.9),(.07,1.4,1.0),'#a8794a',PLANK) for s in(1,-1)]
    o+=[q.tf((0,0,0),rot('y',90)) for q in groof(4.4,6.2,1.7,2.95,'#b5533c',.5,.12)]
    for x,c in((-1.9,'#7d4a2a'),(-.7,'#2f5f9e'),(.5,'#8a2f3a')): o+=[tube([(x,1.05,-1.8),(x,1.05,-1.0)],.07,7,OAK[2],d=WOOD),sheet(lambda u,v:[x+np.sin((u-.5)*2.6)*.34,1.16+np.cos((u-.5)*2.6)*.07-abs(u-.5)*.55,-1.75+v*.75],13,6,c,True,d=LEATHER_),box((x,1.32,-1.68),(.18,.13,.05),.04,col=c,d=LEATHER_),hoop(.08,.012,GOLD,.70,(x+.36,-1.4),True)]
    o+=[m.tf((-2.4+i*.55,2.2,-1.78),None,.62) for i in range(6) for m in[horseshoe(.3,STEEL)]]+[box((1.95,.55,.2),(.62,.05,.38),.02,col=OAK[2],d=PLANK),box((1.95,.28,.2),(.45,.24,.26),.03,col=OAK[0],d=WOOD),lathe([(0,.6),(.05,.6),(.04,.72),(.13,.82),(.15,1.0),(.12,1.0),(0,.86)],14,GOLD,(1.7,0,.2),m=1.),m_ribbon((2.25,.95,.2))]
    return join(o+[m.tf((2.3,2.5,1.6),None,1.2) for m in[lantern()]]+[m.tf((-2.3,.0,1.2),rot('y',20),.7) for m in[hay()]])
def m_ribbon(c): return join([lathe([(0,0),(.12,0),(.10,.03),(0,.04)],16,'#3f7fe0',d=CLOTH).tf(c,rot('x',90))]+[sheet(lambda u,v,s=s:[c[0]+s*.05*v+(u-.5)*.07,c[1]-.05-.22*v,c[2]+.01],3,4,'#3f7fe0',True,d=CLOTH) for s in(1,-1)])
def hitchpost():
    """beside the founder's door: rail, ring, trough and a lamp"""
    seed(817);o=[]
    for x in(-1.1,1.1): o+=[lathe([(0,0),(.20,0),(.18,.12),(.09,.18),(.085,1.05),(.13,1.12),(0,1.14)],12,OAK[0],(x,0,0),d=WOOD),orb((x,1.22,0),.10,GOLD,12,m=.9)]
    o+=[beam((-1.1,.95,0),(1.1,.95,0),.075,OAK)]+[tube([(x+np.cos(a)*.09,.82+np.sin(a)*.09,.09) for a in np.linspace(0,6.283,16,endpoint=False)],.016,5,GOLD,closed=True,m=.9) for x in(-.4,.4)]+[tube([(1.1,1.1,0),(1.1,2.3,0),(1.45,2.62,0)],[.05,.04,.03],7,OAK[1],d=WOOD),*[m.tf((1.45,2.35,0),None,1.1) for m in[lantern()]]]
    return join(o+[m.tf((-2.2,0,.1),rot('y',90),.55) for m in[trough()]]+flowers((-1.1,.05,.1),.35,10)+flowers((1.1,.05,.1),.35,10))
# ---------------------------------------------------------------- cargo
def wagon():
    """long-haul wagon without wheels: bed at .95 m, shafts to +z, arched frame at the back"""
    seed(821);o=[box((0,.92,0),(.84,.06,1.65),.02,col=OAK[1],d=PLANK)]+[box((s*.86,1.20,0),(.04,.26,1.65),.02,col=pick(['#2f63b4','#3a74c8']),d=PLANK) for s in(1,-1)]+[box((0,1.20,z),(.84,.26,.04),.02,col='#2f63b4',d=PLANK) for z in(-1.65,1.65)]+[beam((s*.86,1.48,-1.68),(s*.86,1.48,1.68),.045,[GOLD]) for s in(1,-1)]
    o+=[beam((-.98,.60,z),(.98,.60,z),.06,OAK) for z in(-1.05,1.05)]+[box((s*.5,.76,z),(.06,.14,.10),.02,col=OAK[0],d=WOOD) for s in(1,-1) for z in(-1.05,1.05)]
    o+=[tube(curve([(s*.46,.82,1.55),(s*.52,.92,2.3),(s*.46,1.08,3.7)],10),.045,7,OAK[2],d=WOOD) for s in(1,-1)]+[box((0,1.55,1.30),(.72,.05,.24),.02,col='#7d4a2a',d=LEATHER_),beam((-.6,1.2,1.3),(-.6,1.52,1.3),.05,OAK),beam((.6,1.2,1.3),(.6,1.52,1.3),.05,OAK)]
    o+=[m.tf((s*.98,1.75,1.5),None,.9) for m in[lantern()] for s in(1,-1)]+[beam((s*.90,1.2,1.5),(s*.98,1.98,1.5),.025,OAK) for s in(1,-1)];return join(o)
def wagonwheel(): seed(822);return wheel(.60)
def tonneau():
    seed(823);A=np.linspace(0,np.pi,14);o=[tube([(np.cos(a)*.88,1.46+np.sin(a)*1.02,z) for a in A],.032,6,OAK[2],d=WOOD) for z in(-1.6,-.75,.1,.95)]
    return join(o+[stripes(cloth_(lambda u,v:[np.cos(u*np.pi)*.92,1.46+np.sin(u*np.pi)*(1.06-.05*abs(np.sin(v*np.pi*3))),-1.72+v*2.8],17,13,'#f4ead6'),2,.40,'#f4ead6','#e8b04a')])
def load():
    """barrels, crates and sacks, pale so that a tint names the goods"""
    seed(824);W_=['#f2ece0','#e6dccb','#fff7ea'];o=[]
    for x,z in((-.42,-1.1),(.42,-1.1),(-.42,-.3)): o+=[lathe([(0,.0),(.27,.0),(.34,.28),(.34,.42),(.27,.70),(0,.70)],16,pick(W_),(x,.98,z),d=PLANK),hoop(.325,.015,'#8a8078',1.16,(x,z)),hoop(.325,.015,'#8a8078',1.50,(x,z))]
    o+=crate_((.42,1.28,-.3),.29)+crate_((-.2,1.24,.6),.26)
    for x,z in((.35,.45),(.45,.85),(.1,.95)): o+=[blob((x,1.20,z),.27,pick(W_),(1,.85,.9),d=CLOTH),blob((x,1.44,z),.09,pick(W_),d=CLOTH)]
    return join(o)
def crate_(c,s): return [box(c,(s,s,s),.03,None,'#efe6d6',d=PLANK)]+[box((c[0]+a*s*.86,c[1],c[2]+s),(.05,s,.02),.01,col='#dccfb8',d=WOOD) for a in(1,-1)]
def yard():
    """wagon yard: loading platform, small crane, stacked goods and a route board"""
    seed(825);o=[box((0,.45,0),(1.7,.06,1.1),.02,col=OAK[2],d=PLANK)]+[box((x,.22,z),(.09,.22,.09),.02,col=pick(OAK),d=WOOD) for x in(-1.6,0,1.6) for z in(-1,1)]+[box((-1.95-.28*j,.33-.14*j,0),(.18,.04,.8),.01,col=OAK[1],d=PLANK) for j in range(2)]
    o+=[tube([(1.3,.5,-.7),(1.3,3.3,-.7)],.12,9,OAK[0],d=WOOD),beam((1.3,3.1,-.7),(1.3,3.6,1.5),.09,OAK),beam((1.3,2.1,-.7),(1.3,3.35,.6),.06,OAK),tube([(1.3,3.55,1.4),(1.3,2.0,1.4)],.018,5,'#d9c08a'),box((1.3,1.75,1.4),(.32,.26,.32),.03,rot('y',15),'#d8a860',d=PLANK),orb((1.3,3.4,-.7),.15,GOLD,10,m=.9)]
    for x,z,s in((-1.0,-.5,.34),(-.35,-.6,.27),(-.95,.15,.26)): o+=crate((x,.51+s,z),s,int(x*10+60))
    o+=[lathe([(0,.5),(.26,.5),(.32,.80),(.26,1.12),(0,1.12)],14,OAK[1],(.35,0,-.5),d=PLANK),box((0,1.9,-1.12),(1.1,.62,.05),.03,col='#2f4a3a',d=PLANK),post(-1.0,-1.12,2.7,.07),post(1.0,-1.12,2.7,.07),tube([(-.8,1.6,-1.05),(-.3,1.9,-1.05),(.2,1.8,-1.05),(.8,2.25,-1.05)],.018,4,'#ffe9a8',e=.4),star_((.8,2.25,-1.03),.10,'#8fe07a',.6),orb((-.8,1.6,-1.03),.05,'#ff8a5a',8,e=.4)]
    return join(o)
# ---------------------------------------------------------------- the marks of decisions
def m_garden():
    seed(831);o=[rim(1.7,.13,WARM[1],.12,30,m=0,d=STONE),lathe([(0,.12),(1.62,.12),(0,.2)],26,'#5a4030',d=SOIL_)]
    for k,c in enumerate(BLO): 
        for i in range(16): a=k*1.2566+U(0,1.15);r=U(.25,1.5);p=(np.cos(a)*r,.16,np.sin(a)*r);h=U(.22,.42);o+=[tube([p,(p[0],p[1]+h,p[2])],.012,4,'#5fae45',w=.1),orb((p[0],p[1]+h,p[2]),U(.06,.09),c,8,(1,.7,1),w=.3)]
    return join(o+bush((0,.35,0),.4,6)+[lathe([(0,.2),(.10,.2),(.07,.9),(.30,1.0),(.36,1.12),(0,1.08)],16,WARM[2],d=STONE),orb((0,1.14,0),.10,'#7fd8ff',10,e=.4)])
SOIL_=globals().get('SOIL',STONE)
def m_stage():
    seed(832);o=[box((0,.36,0),(1.9,.07,1.4),.03,col=OAK[2],d=PLANK),wall((0,.17,0),(1.8,.17,1.3),OAK[0],PLANK)]+[post(s*1.8,-1.2,3.0,.08) for s in(1,-1)]+[box((s*.55,.10,1.62),(.0+.42,.09,.20),.02,col=OAK[1],d=PLANK) for s in(0,)]
    for i in range(9): x=-1.8+i*.45;o.append(sheet(lambda u,v:[x+(u-.5)*.46,2.85-v*2.45,-1.18+.10*np.sin(u*3.14)],5,7,pick(['#a8344a','#b83f55']),True,d=CLOTH,w=.05))
    return join(o+[beam((-1.95,2.92,-1.2),(1.95,2.92,-1.2),.08,OAK),star_((0,3.15,-1.1),.30,'#ffe27a',.6)]+[m.tf((s*1.8,2.5,-.9),None,1.1) for m in[lantern()] for s in(1,-1)]+[m.tf((-1.1,.43,-.4),None,.8) for m in[drum()]])
def lampost(c,star=False):
    seed(833);o=[lathe([(0,0),(.26,0),(.24,.12),(.11,.22),(.07,.5),(.055,2.5),(.10,2.6),(.05,2.7),(0,2.7)],14,'#3a3a4a',m=.6)]+[tube(curve([(0,2.55,0),(s*.35,2.85,0),(s*.62,2.62,0)],10),.03,6,GOLD,m=.9) for s in(1,-1)]
    for s in(1,-1): o+=[star_((s*.62,2.32,0),.24,c,1.)] if star else [orb((s*.62,2.36,0),.20,c,14,(1,1.2,1),e=1.),hoop(.12,.02,GOLD,2.58,(s*.62,0))]
    return join(o+flowers((0,.05,0),.42,14))
def m_lampgold(): return lampost('#ffd070')
def m_lampstar(): return lampost('#a9dcff',True)
def m_treebench():
    seed(834);o=[trunk([(0,-.3,0),(.05,1.2,0),(-.1,2.6,.1),(.05,3.8,0)],(.52,.26))]+[tube(curve([(np.sin(a)*.3,.35,np.cos(a)*.3),(np.sin(a)*.8,.05,np.cos(a)*.8),(np.sin(a)*1.1,-.12,np.cos(a)*1.1)],7),np.linspace(.18,.05,7),7,'#6d4b34',d=BARK) for a in np.linspace(0,6.283,6,endpoint=False)]
    for i in range(12): a=i/12*6.283;o.append(box((np.sin(a)*1.25,.52,np.cos(a)*1.25),(.32,.04,.22),.015,rot('y',np.degrees(a)),pick(OAK),d=PLANK))
    o+=[beam((np.sin(a)*1.25,0,np.cos(a)*1.25),(np.sin(a)*1.25,.5,np.cos(a)*1.25),.05,OAK) for a in np.linspace(.26,6.54,6,endpoint=False)]+foliage((0,4.7,0),(1.9,1.5,1.9),150,['#5fae45','#79bf52','#4f9a3a','#ffd0e4'],835)
    return join(o+[m.tf((np.sin(a)*1.1,3.1,np.cos(a)*1.1),None,.8) for m in[lantern()] for a in(.5,2.6,4.7)])
def m_carving(): seed(836);return join([trunk([(0,-.2,0),(0,.6,0),(0,1.2,0)],(.55,.42)),lathe([(0,1.15),(.50,1.15),(.46,1.25),(0,1.28)],14,'#ecc88e',d=WOOD),sculpt(union([ell((0,1.75,0),(.34,.52,.30)),ell((0,2.35,.06),(.26,.26,.25)),ell((.10,2.62,0),(.07,.16,.05)),ell((-.10,2.62,0),(.07,.16,.05)),ell((0,2.28,.28),(.09,.08,.12)),cap((0,1.5,-.2),(.45,1.35,-.35),.13,.06)],.10),(-.6,1.2,-.6),(.7,2.9,.6),.045,1800,'#c08a50',d=WOOD)]+[orb((s*.10,2.40,.27),.032,'#2a1a10',8) for s in(1,-1)]+[box((U(-.8,.8),.02,U(-.8,.8)),(.05,.01,.03),.004,rot('y',U(0,180)),'#ecc88e',d=WOOD) for _ in range(24)])
def m_welcome():
    seed(837);o=[post(s*1.1,0,2.6,.09) for s in(1,-1)]+[box((0,2.25,0),(1.35,.40,.06),.05,col='#3f7a4a',d=PLANK)]+[beam((-1.3,2.72,0),(1.3,2.72,0),.06,OAK)]
    for p in([(-.8,2.35),(-.65,2.12),(-.5,2.3),(-.35,2.12),(-.2,2.35)],[(.15,2.2),(.35,2.38),(.6,2.2),(.8,2.35)]): o.append(tube([(x,y,.08) for x,y in p],.026,5,GOLD,m=.9))
    return join(o+[lathe([(0,0),(.3,0),(.36,.3),(.30,.3),(0,.24)],12,TERRA,(s*1.1,0,.35),d=STONE) for s in(1,-1)]+sum([flowers((s*1.1,.36,.35),.28,14) for s in(1,-1)],[])+drift(-1.2,1.2,2.75,.05,40,.08,.45))
def m_tollbox(): seed(838);return join([box((0,.55,0),(.75,.55,.55),.04,col='#7a4a2c',d=PLANK),box((0,1.14,0),(.85,.05,.65),.02,col=OAK[2],d=PLANK),box((0,1.32,0),(.26,.14,.18),.03,col=GOLD,m=.9),box((0,1.47,0),(.09,.012,.02),.004,col='#2a1a10'),post(-.8,-.5,2.5,.06),post(.8,-.5,2.5,.06)]+awn(2.1,1.5,2.7,-.65,'#c0395a','#fff1d6')+[stripes(tube([(1.0,.95,.2),(3.6,1.05,.2)],.06,8,RED,d=WOOD),0,.4,RED,'#fff4e0'),post(3.6,.2,1.0,.07)])
def m_bookcart():
    seed(839);o=[box((0,.55,0),(.85,.05,.42),.02,col=OAK[1],d=PLANK)]+[box((0,y,-.02),(.82,.03,.34),.01,col=OAK[0],d=WOOD) for y in(1.0,1.42)]+[box((s*.83,1.0,0),(.03,.46,.36),.01,col=OAK[0],d=WOOD) for s in(1,-1)]+[wheel(.30).tf((s*.95,.30,0)) for s in(1,-1)]
    for y in(.62,1.05):
        x=-.75
        while x<.72: w=U(.025,.05);h=U(.24,.34);o.append(box((x+w,y+h/2,.05),(w*.95,h/2,.17),.008,rot('z',U(-4,4)),pick(['#8a2f3a','#2f5f8a','#3f7a4a','#c9963f','#5a3a86']),d=CLOTH));x+=2*w+.005
    return join(o+awn(1.9,.9,2.0,-.45,'#4a8f5a','#fff1d6')+[beam((s*.83,1.4,-.35),(s*.83,1.95,-.4),.03,OAK) for s in(1,-1)])
def m_globe(): seed(840);return join([lathe([(0,0),(.62,0),(.60,.14),(.30,.26),(.16,.6),(.22,.8),(0,.82)],18,WARM[1],d=STONE),orb((0,1.65,0),.62,'#24346e',28,e=.12),rim(.74,.04,GOLD,1.65),tube([(np.cos(a)*.76,1.65+np.sin(a)*.76,0) for a in np.linspace(0,6.283,34,endpoint=False)],.035,6,GOLD,closed=True,m=.9)]+[star_(tuple(V(0,1.65,0)+d*.63),U(.03,.07),'#ffe9a8',1.) for d in norm(T.g.normal(size=(34,3)))])
def m_horse(): return join([lathe([(0,0),(1.05,0),(1.0,.25),(.8,.35),(.75,1.0),(.9,1.1),(0,1.12)],8,WARM[1],d=STONE),sculpt(union([ell((0,2.35,-.05),(.30,.36,.62)),cap((0,2.5,.42),(0,3.15,.78),.24,.15),cap((0,3.2,.76),(0,3.0,1.16),.15,.085)]+[cap((s*.17,2.2,-.45),(s*.17,1.12,-.55),.13,.06) for s in(1,-1)]+[cap((.15,2.2,.42),(.15,1.75,.85),.11,.07),cap((.15,1.75,.85),(.15,1.55,.6),.065,.05),cap((-.15,2.2,.42),(-.15,1.95,.95),.11,.07),cap((-.15,1.95,.95),(-.15,1.6,.98),.065,.05),cap((0,2.5,-.62),(0,1.9,-1.0),.12,.04)]+[ell((0,2.8+.16*k,.40+.10*k),(.05,.16,.16)) for k in range(4)]+[cap((s*.07,3.3,.72),(s*.08,3.48,.70),.05,.02) for s in(1,-1)],.10),(-.6,1.05,-1.3),(.6,3.6,1.4),.05,3600,'#c9984a',m=.75)]+[star_((0,.68,.83),.24,GOLD,.4)])
def m_dragon():
    b=[ell((0,2.0,0),(.34,.42,.60)),cap((0,2.25,.4),(0,2.95,.75),.24,.14),cap((0,2.98,.74),(0,2.86,1.16),.16,.09),cap((0,1.85,-.5),(.35,1.4,-1.0),.20,.12),cap((.35,1.4,-1.0),(.85,1.25,-.7),.12,.03)]+[cap((s*.22,1.8,z),(s*.34,1.12,z+.08),.15,.09) for s in(1,-1) for z in(-.35,.35)]+[cap((s*.08,3.08,.62),(s*.18,3.45,.38),.05,.015) for s in(1,-1)]
    o=[lathe([(0,0),(1.05,0),(1.0,.25),(.8,.35),(.75,1.0),(.9,1.1),(0,1.12)],8,WARM[1],d=STONE),sculpt(union(b,.12),(-.8,1.05,-1.4),(1.1,3.6,1.4),.05,3600,'#5f8fc8',m=.6)]
    for s in(1,-1):
        o+=[tube(curve([(s*.25,2.3,.05),(s*.9,3.1,-.1),(s*1.7,3.0,-.5)],12),np.linspace(.08,.03,12),6,GOLD,m=.9),sheet(lambda u,v,s=s:V(s*(.25+1.45*u),2.3+np.sin(u*2.2)*.85-v*(.75+.25*np.sin(u*9))*(1-u*.4),.05-.55*u*u-.35*v),13,7,'#8fc0f0',True,m=.4)]
    return join(o+[star_((0,.68,.83),.24,GOLD,.4)])
def m_table():
    seed(841);o=[box((0,.78,0),(2.4,.05,.55),.02,col=OAK[2],d=PLANK),sheet(lambda u,v:[(u-.5)*4.4,.845+.0*u,(v-.5)*.7],3,3,'#fff1d6',True,d=CLOTH)]+[beam((x+s*.2,0,s2*.4),(x,.75,s2*.3),.05,OAK) for x in(-1.8,1.8) for s in(1,-1) for s2 in(1,-1)]+[box((0,.44,s*1.0),(2.3,.045,.19),.015,col=OAK[1],d=PLANK) for s in(1,-1)]+[box((x,.21,s*1.0),(.05,.21,.14),.01,col=OAK[0],d=WOOD) for x in(-1.9,1.9) for s in(1,-1)]
    for i in range(9): x=-2.0+i*.5;o+=[lathe([(0,0),(.15,0),(.17,.03),(0,.035)],14,['#e8d8b8','#8fc0d8'][i%2],(x,.85,U(-.25,.25)))]+[orb((x+U(-.06,.06),.90,U(-.2,.2)),U(.05,.08),pick(['#e8553a','#f2a93a','#8fc85a','#c9853f']),8) for _ in range(3)]
    return join(o+[m.tf((x,.85,0),None,.8) for m in[lantern()] for x in(-1.3,1.3)]+[post(s*2.7,0,2.7,.06) for s in(1,-1)]+[sheet(lambda u,v,i=i:[-2.7+(i+.5)*.45+(u-.5)*.3*(1-v),2.65-.35*np.sin((i+.5)/12*3.14)-.3*v,0],3,3,pick([RED,'#3f8fd0',GOLD,'#6fae45']),True,d=CLOTH,w=.25) for i in range(12)])
def m_awnings():
    seed(842);o=[]
    for x,a,b in((-1.5,'#3f8fd0','#fff1d6'),(1.5,'#e8a030','#fff1d6')): o+=[q.tf((x,0,0)) for q in[box((0,.45,.1),(1.1,.45,.45),.03,col=pick(OAK),d=PLANK),box((0,.93,.1),(1.2,.04,.55),.015,col=OAK[2],d=PLANK)]+[post(s*1.15,z,2.4,.05) for s in(1,-1) for z in(-.6,.75)]+awn(2.6,1.7,2.75,-.75,a,b)+[orb((U(-1,1),1.03,U(-.2,.4)),U(.06,.10),pick(['#e8553a','#f2a93a','#8fc85a','#b06cff']),8) for _ in range(24)]]
    return join(o)
def m_fountain():
    seed(843);return join([lathe([(0,0),(1.7,0),(1.75,.12),(1.7,.50),(1.5,.50),(1.48,.2),(0,.2)],30,WARM[1],d=STONE),lathe([(0,.40),(1.48,.40)],30,'#4fb8e8',e=.25),lathe([(0,.2),(.26,.2),(.18,.5),(.16,1.2),(.75,1.42),(.80,1.52),(.62,1.50),(0,1.40)],22,WARM[2],d=STONE),lathe([(0,1.46),(.62,1.46)],20,'#6fd0ff',e=.3),lathe([(0,1.4),(.10,1.4),(.09,1.9),(.34,2.0),(.36,2.06),(0,2.02)],16,WARM[2],d=STONE),gem(.42,.13,6,'#9fe8ff',.5,e=.9).tf((0,2.04,0)),rim(1.62,.03,GOLD,.52)]+[tube(curve([(np.cos(a)*.74,1.50,np.sin(a)*.74),(np.cos(a)*.95,1.45,np.sin(a)*.95),(np.cos(a)*1.10,.42,np.sin(a)*1.10)],8),[.03,.03,.028,.026,.024,.022,.02,.018],5,'#bfeeff',e=.45) for a in np.linspace(0,6.283,8,endpoint=False)])
def m_trough(): seed(844);return join([m.tf((0,0,0),None,1.1) for m in[trough()]]+[lathe([(0,0),(.34,0),(.30,.12),(.14,.2),(.12,1.3),(.22,1.4),(0,1.5)],12,WARM[1],(-1.9,0,0),d=STONE),tube(curve([(-1.9,1.2,0),(-1.6,1.32,0),(-1.35,1.05,0)],8),.05,7,GOLD,m=.9),tube([(-1.35,1.02,0),(-1.33,.7,0)],.03,5,'#bfeeff',e=.4)]+flowers((1.7,.05,.5),.4,14)+[m.tf((1.8,0,-.6),None,.5) for m in[hay()]])
def m_rootshrine(): seed(845);return join([tube(curve([(s*1.2,-.2,0),(s*1.15,1.2,.1),(s*.5,2.3,0),(-s*.3,2.5,0)],16),np.linspace(.26,.09,16),9,'#6d4b34',d=BARK) for s in(1,-1)]+[lathe([(0,0),(1.1,0),(1.0,.14),(0,.18)],10,WARM[1],d=STONE),lathe([(0,.18),(.30,.18),(.22,.7),(.40,.82),(.42,.92),(0,.88)],14,WARM[2],d=STONE),gem(.55,.16,6,'#a8f07a',.5,e=.95).tf((0,.95,0))]+bush((1.2,.3,.2),.35,6)+bush((-1.2,.3,.2),.35,6)+[orb((x,y,.1),.07,c,8,e=.9) for x,y,c in((-.5,2.1,'#ffe27a'),(.45,2.05,'#7fe8d0'),(0,2.2,'#ff9ad0'))]+drift(-.9,.9,2.5,.1,40,.1,.5))
def m_swing(): seed(846);return join([tube(curve([(s*1.5,-.2,s*.3),(s*1.45,1.6,s*.15),(s*.8,2.9,0),(-s*.4,3.1,0)],16),np.linspace(.24,.10,16),9,'#6d4b34',d=BARK) for s in(1,-1)]+[tube([(s*.42,3.0,0),(s*.42,.65,.0)],.022,5,ROPE_) for s in(1,-1)]+[box((0,.62,0),(.55,.035,.20),.015,col=OAK[2],d=PLANK)]+[orb((s*.42,U(1.,2.8),.02),.05,pick(BLO),7,w=.1) for s in(1,-1) for _ in range(7)]+bush((0,3.25,0),.7,14)+flowers((0,3.6,0),.6,12))
ROPE_='#c9a46a'
def m_caplights():
    seed(847);o=[]
    for i in range(9): a=i*.72;r=1.5+.25*(i%2);h=U(.35,.8);c=pick(['#7fe8ff','#ffd27a','#ff9ad0','#a8f07a']);p=(np.cos(a)*r,0,np.sin(a)*r);q=U(.16,.28);o+=[lathe([(0,0),(q*.35,0),(q*.22,h*.5),(q*.25,h),(0,h)],9,PALE_,p,d=0),up(lathe([(0,h+q*.75),(q*.6,h+q*.55),(q,h+q*.05),(q*.9,h-.02)],14,c,p,e=.75))]
    return join(o+[lathe([(0,0),(.9,0),(.8,.08),(0,.1)],14,WARM[1],d=STONE),star_((0,.62,0),.34,'#ffe9a8',.8).tf((0,0,0))])
def m_moths(): seed(848);o=[post(0,0,2.4,.08),beam((0,2.3,0),(.9,2.5,0),.05,OAK),tube([(.8,2.45,0),(.8,1.95,0)],.012,4,ROPE_),lathe([(0,1.35),(.24,1.42),(.30,1.65),(.2,1.92),(0,1.97)],14,'#cfe6ff',(.8,0,0),e=.18)];o+=[m for i in range(7) for m in[sheet(lambda u,v,s=s,i=i:V(.8+np.cos(i*.9)*(.35+.1*(i%3)),1.4+.1*i,np.sin(i*.9)*(.35+.1*(i%3)))+V(s*u*.12,.05*u,(v-.5)*.12*np.sin(np.pi*min(1,u+.2))),4,3,['#e8f4ff','#cfe0ff'][i%2],True,e=.8,w=.3) for s in(1,-1)]];return join(o+bush((0,.2,0),.4,7))
# ---------------------------------------------------------------- later quarters
def rowhouse(col,rf,sd,gx=0):
    """narrow town house, three storeys, stepped out over the street"""
    seed(sd);o=[];hw,hl=2.1,2.7;o+=[wall((0,1.5,0),(hw,1.5,hl))]+quoins(hw,hl,0,3.0)+[wall((0,.16,0),(hw+.12,.18,hl+.12),WARM[1],STONE)];a,b=hw+.2,hl+.25;o+=[wall((0,4.25,0),(a,1.2,b),col,PLASTR)]+frame(a,b,3.05,5.45,3,3)+corbels(hw,hl,3.0,5,1);c,d_=a+.18,b+.25;o+=[wall((0,6.6,0),(c,1.1,d_),col,PLASTR)]+frame(c,d_,5.5,7.7,3,3)+corbels(a,b,5.5,5,1);h=3.9
    for s in(1,-1): o+=[gable(c,d_,7.7,h,col,s),box((0,7.7+h*.4,s*(d_+.03)),(.08,h*.4,.07),.02,col=pick(OAK),d=WOOD)]
    o+=groof(2*c,2*d_,h,7.7,rf,.45,.18)+[q.tf((-.75,0,hl+.03)) for q in adoor(1.05,1.7,['#3a5fa0','#7a2f3c','#3f7a4a'][sd%3])]+[q.tf((1.0,1.05,hl+.03)) for q in awin(.9,.95,box_=True)]
    for y,z in((3.65,b),(5.95,d_)): o+=[q.tf((x,y,z+.05)) for x in(-.95,.95) for q in awin(.7,.95,stone_=False,box_=y>5,shut=rf)]
    return join(o+[q.tf((0,8.4,d_+.05)) for q in awin(.7,.7,stone_=False)]+[q.tf((s*(c+.03),5.95,z),rot('y',90*s)) for s in(1,-1) for z in(-1.3,1.3) for q in awin(.65,.8,stone_=False)]+chimney(1.1,-1.4,8.6,12.3)+drift(-c,c,7.75,d_+.3,40,.12,.7))
def h_row1(): return rowhouse('#f3d9b0',TERRA,851)
def h_row2(): return rowhouse('#cfe0d8',TEAL,852)
def h_row3(): return rowhouse(ROSE,PLUM,853)
def theatre():
    """round playhouse with a striped tent roof, open arches and painted masks"""
    seed(854);R=4.7;o=[lathe([(0,0),(R+.5,0),(R+.5,.22),(R+.1,.30),(0,.30)],32,WARM[1],d=STONE)];n=12
    for i in range(n):
        a=i/n*6.283+.2618;Q=rot('y',np.degrees(a));w=2*R*np.tan(np.pi/n)
        if i in(0,n-1): o+=[q.tf(Q@V(0,.25,R),Q) for q in archwall(w+.05,3.9,1.7,2.0,.22,(0,0,0),ROSE,PLASTR)]
        else: o+=[q.tf(Q@V(0,.25,R),Q) for q in[wall((0,1.95,0),(w/2+.03,1.95,.2),ROSE,PLASTR)]]+[q.tf(Q@V(0,1.35,R+.22),Q) for q in awin(.85,1.2)]
        o.append(lathe([(0,.25),(.22,.25),(.17,.6),(.15,3.6),(.26,3.9),(.26,4.15),(0,4.15)],10,WARM[2],tuple(rot('y',np.degrees(a+.2618))@V(0,0,R+.22)),d=STONE))
    o+=[lathe([(R-.2,4.1),(R+.55,4.15),(R+.55,4.45),(R-.2,4.5)],36,WARM[2],d=STONE),rim(R+.56,.05,GOLD,4.30,48)]
    K=24;roof=sheet(lambda u,v:V(np.sin(u*6.2832),0,np.cos(u*6.2832))*((R+.75)*(1-v)**1.25+.25)+V(0,4.35+4.6*v**.85-.12*abs(np.sin(u*K/2*6.2832/2))*(1-v),0),97,10,'#c0395a',True,d=CLOTH);k=(np.floor((np.arctan2(roof.v[:,0],roof.v[:,2])/6.2832%1)*K+.5)%2)[:,None];roof.c=rgb('#c0395a')*(1-k)+rgb('#fff1d6')*k;o.append(roof)
    o+=[orb((0,9.0,0),.32,GOLD,14,m=.9),sheet(lambda u,v:[u*1.3,9.9-v*.5*(1-u*.6),.10*np.sin(u*6)],9,4,'#ffd23f',True,d=CLOTH,w=.5),tube([(0,9.0,0),(0,10.1,0)],.04,6,GOLD,m=.9)]
    for s in(1,-1): c=V(s*.62,4.95,R+.62);o+=[blob(c,.46,'#fff4e0',(1,1.15,.35)),tube([c+V(np.cos(t)*.22,-.10+s*np.sin(t)*-.14,.17) for t in np.linspace(.2,2.94,9)],.035,5,'#7a2f3c'),blob(c+V(-.16,.14,.15),.07,'#2a1a20',(1,.7,.5)),blob(c+V(.16,.14,.15),.07,'#2a1a20',(1,.7,.5))]
    return join(o+[box((0,.12-.12*j,R+.75+.32*j),(1.7,.10,.36),.03,col=pick(WARM),d=STONE) for j in range(2)]+[m.tf((s*1.5,2.9,R+.6),None,1.3) for m in[lantern()] for s in(1,-1)])
def bathhouse():
    """warm baths: blue dome, two half domes, columns and a steaming open pool"""
    seed(855);o=[wall((0,1.9,-1.2),(3.4,1.9,2.4),'#e8efe8',PLASTR),wall((0,.2,.8),(4.3,.2,4.4),WARM[1],STONE)]+cornice(3.4,2.4,3.85)
    o=[q if q.v[:,1].max()<.5 or i==0 else q.tf((0,0,-1.2)) for i,q in enumerate(o)]+cone(2.0,2.3,4.1,'#3f9fc0',(0,-1.2),.2,dome=True)
    for s in(1,-1): o+=[lathe([(1.5,.3),(1.5,2.9),(1.6,3.0)],20,'#e8efe8',(s*3.3,0,-1.2),d=PLASTR)]+cone(1.45,1.3,3.0,'#5fc0c8',(s*3.3,-1.2),.18,dome=True)
    o+=[q.tf((0,.4,1.24)) for q in adoor(1.3,1.9,'#2f7f9f')[:-2]]+[q.tf((x,1.3,1.24)) for x in(-2.1,2.1) for q in awin(.9,1.2,AZURE)]
    o+=[lathe([(1.7,.4),(2.2,.4),(2.25,.62),(1.7,.62),(1.68,.42)],32,WARM[2],(0,0,3.2),d=STONE),lathe([(0,.52),(1.7,.52)],32,'#4fd0d8',(0,0,3.2),e=.3)]+[lathe([(0,.4),(.22,.4),(.16,.6),(.14,2.6),(.24,2.8),(.24,2.95),(0,2.95)],12,PALE_,(np.sin(a)*2.75,0,3.2+np.cos(a)*1.95),d=STONE) for a in(-2.2,-1.35,1.35,2.2)]+[orb((np.sin(a)*2.75,3.08,3.2+np.cos(a)*1.95),.15,'#8ff0ff',12,e=.8) for a in(-2.2,-1.35,1.35,2.2)]
    return join(o+sum([bush((s*3.9,.5,4.6),.4,7)+flowers((s*3.9,.85,4.6),.35,8) for s in(1,-1)],[]))
def guildhall():
    """hall of the crafts: long arcade, clockless clock-tower with a great compass, twin roofs"""
    seed(856);o=[];L=2.9
    for i in range(4): o+=archwall(2.6,3.4,1.8,1.8,.28,((i-1.5)*2.6,0,L-.28))
    o+=[wall((0,1.7,-1.1),(5.2,1.7,1.8),WARM[1]),wall((0,3.52,0),(5.45,.14,L+.18),WARM[2],STONE),wall((0,.1,0),(5.45,.12,L+.25),WARM[1],STONE)]+[wall((s*4.95,1.7,1.2),(.25,1.7,1.4)) for s in(1,-1)];H,Q=5.25,2.85
    o+=[wall((0,5.0,-.1),(H,1.35,Q-.2),'#f0dcae',PLASTR)]+[q.tf((0,0,-.1)) for q in frame(H,Q-.2,3.68,6.35,8,4)]+[sidegable(H,Q-.2,6.35,3.3,'#f0dcae',s) for s in(1,-1)]+[q.tf((0,0,0),rot('y',90)) for q in groof(2*Q,2*H,3.3,6.35,'#3f7a5a')]+[q.tf((x,3.95,Q-.25)) for x in(-3.9,-2.0,2.0,3.9) for q in awin(1.,1.25,stone_=False,box_=True)]
    # tower
    o+=[wall((0,5.5,.75),(1.45,5.5,1.9),WARM[0])]+[q.tf((0,0,.75)) for q in quoins(1.45,1.9,3.7,11.)]+[q.tf((0,0,.75)) for q in cornice(1.45,1.9,11.05)]+[q.tf((0,0,.75),None,(1,1,1.2)) for q in cone(1.55,4.2,11.25,'#3f7a5a',(0,0),.35,n=8)]+[q.tf((0,.2,2.70)) for q in adoor(1.4,2.1,'#7a4a2c')]
    c=V(0,8.6,2.72);o+=[lathe([(0,0),(1.08,0),(1.08,.08),(0,.10)],32,'#24346e').tf(c,rot('x',90)),tube([c+V(np.cos(a)*1.10,np.sin(a)*1.10,.08) for a in np.linspace(0,6.283,32,endpoint=False)],.09,7,GOLD,closed=True,m=.9),star_(c+V(0,0,.12),.85,GOLD,.45),star_(c+V(0,0,.16),.40,'#ffe9a8',.8)]
    return join(o+[m.tf((x,2.8,L+.1),None,1.3) for m in[lantern()] for x in(-2.6,0,2.6) if x]+[banner_cloth(.8,1.9).tf((s*3.0,5.9,L+.05)) for s in(1,-1)])
def stairtower():
    """a home that climbs: four round rooms stacked askew around an outer stair"""
    seed(857);o=[];y=0
    for i,(r,h,c,x,z) in enumerate(((2.6,3.0,CREAM,0,0),(2.25,2.6,'#e8c9b0',.45,.15),(1.95,2.5,'#cfe0d8',-.10,.35),(1.7,2.4,ROSE,.30,-.05))):
        o+=[lathe([(r,y),(r+.05,y+h*.5),(r,y+h)],26,c,(x,0,z),d=PLASTR if i else MASON),lathe([(r,y+h-.1),(r+.38,y+h-.02),(r+.38,y+h+.12),(r-.2,y+h+.16)],26,OAK[1],(x,0,z),d=WOOD)]+[m.tf(V(x,y+h*.36,z)+rot('y',a)@V(0,0,r+.04),rot('y',a)) for a in((35,-60,150) if i else (75,-75,170)) for m in awin(.72,h*.32,stone_=i==0,box_=i>0)]
        y+=h+.12
    o+=cone(1.75,3.6,y,'#e0883a',(.30,-.05),.5)+[q.tf((0,0,2.62)) for q in adoor(1.1,1.75,'#7a3f8f')]
    for i in range(34): a=.6+i*.19;yy=.25+i*.235;r=3.05-.022*i;o+=[box((np.sin(a)*r,yy,np.cos(a)*r),(.50,.05,.26),.015,rot('y',np.degrees(a)),pick(OAK),d=PLANK),tube([(np.sin(a)*(r+.45),yy,np.cos(a)*(r+.45)),(np.sin(a)*(r+.45),yy+.85,np.cos(a)*(r+.45))],.025,5,OAK[0],d=WOOD)]
    o.append(tube([(np.sin(.6+i*.19)*(3.5-.022*i),1.1+i*.235,np.cos(.6+i*.19)*(3.5-.022*i)) for i in range(34)],.045,6,OAK[2],d=WOOD));return join(o+drift(-1.4,1.8,5.85,2.6,40,.15,.8))
HOME=dict(home=home2);HALL=dict(hall=hall)
MORE=dict(worldtable=worldtable,tb_dragon=tb_dragon,tb_horse=tb_horse,tb_cart=tb_cart,tb_flag=tb_flag,tb_you=tb_you,racegate=racegate,trackfence=trackfence,hurdle=hurdle,slalom=slalom,stands=stands,tackshed=tackshed,hitchpost=hitchpost,wagon=wagon,wagonwheel=wagonwheel,tonneau=tonneau,load=load,yard=yard,h_row1=h_row1,h_row2=h_row2,h_row3=h_row3,theatre=theatre,bathhouse=bathhouse,guildhall=guildhall,stairtower=stairtower)
MORE.update({k:v for k,v in globals().items() if k.startswith('m_') and callable(v) and k!='m_ribbon'});ALL={**HOME,**HALL,**MORE}
def make(k):
    np.random.seed(1)
    try: m=ALL[k]()
    except Exception:
        import traceback;print('FAIL',k,traceback.format_exc()[-700:],flush=True);return None
    s=float(np.ptp(m.v,0).max())
    if k!='hall' and not k.startswith('tb_'): bake_ao(m,16 if s>9 else 20,min(2.0,max(.25,s*.25)),.75,-.02);m.ao=.28+.72*m.ao
    return m
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    ks=sys.argv[1].split(',') if len(sys.argv)>1 else list(ALL)
    with ProcessPoolExecutor(3) as ex: ms=dict(zip(ks,ex.map(make,ks)))
    for k,m in ms.items():
        if m is not None: print(k,len(m.f),m.v.min(0).round(2),m.v.max(0).round(2))
    if any(m is None for m in ms.values()): sys.exit(1)
    if len(sys.argv)<2 or os.environ.get('WRITE'):
        for f,S_ in(('home',HOME),('hall',HALL),('more',MORE)):
            if all(k in ms for k in S_): write_glb(OUT+f+'.glb',{k:ms[k] for k in S_})
