"""Treasures, home interior, dragon meadow, town buildings the founder can choose, and the sky region. extras.glb (small things) and realm.glb (large things, loaded later)."""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import town as T
from town import *
seed=T.seed
mix=lambda a,b,t:a*(1-t)+b*t
SKY='#dfe8f4';SILV='#aebfd6';VIO='#8f7fe0'
def circ(r,y=0,n=28,c=(0,0),z=False): return [(c[0]+np.cos(a)*r,y,c[1]+np.sin(a)*r) if not z else (c[0]+np.cos(a)*r,c[1]+np.sin(a)*r,y) for a in np.linspace(0,6.2832,n,endpoint=False)]
hoop=lambda r,t,col=GOLD,y=0,c=(0,0),z=False,n=28,**k: tube(circ(r,y,n,c,z),t,7,col,closed=True,m=.9,**k)
def lightcrystal(): return join([gem(.95,.24,6,'#7fe0ff',.42,e=.85).tf((0,-.35,0)),gem(.5,.24,6,'#7fe0ff',.8,e=.85).tf((0,-.34,0),rot('x',180)),hoop(.46,.018),hoop(.46,.012,GOLD).tf((0,0,0),rot('x',62))])
def geode():
    seed(301);o=[]
    for i in range(3): m=rock_(310+i,(.75-.18*i,.42,.62),700,.3,False);o.append(m.tf((.5*np.cos(i*2.1),.12,.5*np.sin(i*2.1))))
    return join(o+[q.tf((0,.12,0)) for q in crystal_cluster(13,1.5,.20,['#ff9fd0','#b99bff','#7fd4ff'],33,.6,.62)])
def page(): return join([sheet(lambda u,v:[(u-.5)*.55+.03*np.sin(v*5),(v-.5)*.72,.05*np.sin(u*4)+.04*np.cos(v*5)],8,8,'#f6e6bd',e=.25)]+[box((U(-.03,.03),.24-i*.085,.045),(.19-U(0,.06),.010,.004),.002,col='#7a4f2b') for i in range(6)]+[disc(.05,(.14,-.27,.06),'#ff6f61',.6)])
def petal():
    o=[tube([(0,-.5,0),(.03,-.2,0),(0,0,0)],.018,5,'#4f9a3a')]
    for k in range(3):
        for i in range(6+k): a=i/(6+k)*6.283+k*.4;d=.10+.09*(2-k);o.append(blob((np.cos(a)*d,.05+k*.055,np.sin(a)*d),.13-.02*k,['#ff7ab8','#ff9ccb','#ffc4e0'][k],(1,.35,1),e=.28))
    return join(o+[blob((0,.2,0),.06,'#ffe27a',e=.8)])
def parcel(): return join([box((0,0,0),(.42,.32,.42),.03,col=pick(OAK),d=PLANK),box((0,0,0),(.44,.335,.06),.01,col='#c0395a',d=CLOTH),box((0,0,0),(.06,.335,.44),.01,col='#c0395a',d=CLOTH)]+[tube([(0,.33,0),(s*.16,.47,.02),(s*.24,.40,0),(0,.33,0)],.03,6,'#e0506f',d=CLOTH) for s in(1,-1)]+[hoop(.62,.02,'#8fe4ff',.0,e=.6)])
def chime():
    """sky bell held by three crystal petals"""
    return join([lathe([(.0,.62),(.16,.60),(.26,.42),(.32,.10),(.46,-.22),(.50,-.30),(.44,-.30),(.30,-.02),(.0,.40)],26,GOLD,m=.95),ball_((0,-.34,0),.10,'#8fe4ff',10,e=.8),hoop(.16,.025,GOLD,.62),hoop(.40,.02,'#8fe4ff',-.10,e=.7)]+[gem(.55,.09,5,'#9adfff',.5,e=.6).tf((np.cos(a)*.62,.05,np.sin(a)*.62),rot('y',-np.degrees(a))@rot('z',-22)) for a in np.linspace(0,6.283,3,endpoint=False)])
def rune(): return join([lathe([(0,.0),(1.05,.0),(1.12,.06),(1.05,.11),(0,.11)],26,WARM[2],d=STONE),hoop(.86,.03,GOLD,.115),hoop(.52,.02,GOLD,.115)]+[beam((np.cos(a)*.52,.12,np.sin(a)*.52),(np.cos(a)*.86,.12,np.sin(a)*.86),.022,[GOLD]) for a in np.linspace(0,6.283,8,endpoint=False)]+[disc(.30,(0,0,0),'#ffffff',.85).tf((0,.125,0),rot('x',-90))])
# ---- home decor, all standing on y=0 and facing +z ----
def dc_rug():
    o=[]
    for i,(r,c) in enumerate(((1.6,'#4a2350'),(1.42,'#d9a43c'),(1.34,'#6d2f62'),(.92,'#d9a43c'),(.84,'#2f4a86'),(.36,'#d9a43c'),(.29,'#7fe0ff'))): o.append(lathe([(r+.01,.0),(r,.012+.004*i),(0,.018+.004*i)],36,c,d=CLOTH))
    for i in range(12): a=i/12*6.283;o.append(gem(.36,.09,4,'#d9a43c',.5).tf((np.sin(a)*.92,.042,np.cos(a)*.92),rot('y',np.degrees(a))@rot('x',88)))
    return join(o+[tube([(np.sin(a)*1.6,.01,np.cos(a)*1.6),(np.sin(a)*1.72,.006,np.cos(a)*1.72)],.014,4,'#d9a43c') for a in np.linspace(0,6.283,60,endpoint=False)])
def dc_globe(): return join([lathe([(0,0),(.34,.0),(.36,.05),(.14,.10),(.07,.30),(.10,.52),(.05,.62),(0,.62)],18,OAK[0],d=WOOD),ball_((0,1.02,0),.36,'#2f6fae',22,e=.12)]+[blob(norm(np.array([[np.sin(a)*np.cos(b),np.sin(b),np.cos(a)*np.cos(b)]]))[0]*.345+V(0,1.02,0),r,c,(1,1,1)) for a,b,r,c in((.3,.3,.12,'#69a84a'),(.9,-.1,.10,'#7ab356'),(2.4,.2,.14,'#c9b06a'),(3.6,-.3,.12,'#69a84a'),(5.2,.4,.12,'#8cc46a'),(4.4,.0,.08,'#e8e0c4'))]+[tube([(0,1.02+np.cos(a)*.45,np.sin(a)*.45) for a in np.linspace(-.2,3.4,24)],.022,7,GOLD,m=.9),hoop(.50,.016,GOLD,1.02),beam((0,.6,0),(0,.62,0),.03,[GOLD])]+[gem(.09,.025,5,'#8fe4ff',.5,e=.8).tf((np.cos(a)*.5,1.0,np.sin(a)*.5)) for a in np.linspace(0,6.283,4,endpoint=False)])
def dc_lamp(): return join([lathe([(0,0),(.26,0),(.28,.05),(.07,.12),(.045,.5),(.07,.9),(.04,1.35),(0,1.36)],16,GOLD,m=.9)]+[tube(curve([(0,1.3,0),(np.cos(a)*.2,1.42,np.sin(a)*.2),(np.cos(a)*.30,1.62,np.sin(a)*.30),(np.cos(a)*.22,1.78,np.sin(a)*.22)],12),.016,6,GOLD,m=.9) for a in np.linspace(0,6.283,5,endpoint=False)]+[ball_((0,1.62,0),.17,'#ffe2a0',16,e=1.)]+[blob((np.cos(a)*.22,1.8,np.sin(a)*.22),.035,'#8fe4ff',e=.9) for a in np.linspace(0,6.283,5,endpoint=False)])
def dc_plants():
    seed(320);o=[lathe([(0,0),(.30,0),(.36,.12),(.42,.48),(.46,.52),(.40,.52),(.36,.46),(0,.46)],20,'#c9764a'),hoop(.43,.022,GOLD,.36)]
    for i in range(16):
        a=i*2.4;l=U(.55,1.05);p=curve([(0,.45,0),(np.cos(a)*l*.25,.45+l*.6,np.sin(a)*l*.25),(np.cos(a)*l*.62,.45+l*.72,np.sin(a)*l*.62)],7);o.append(tube(p,np.linspace(.014,.006,7),4,'#4f8f3a'));t=p[-1];d=norm((p[-1]-p[-2])[None])[0];s_=norm(np.cross(d,V(0,1,0))[None])[0];o.append(up(sheet(lambda u,v:t-d*.10+d*u*.42+s_*(v-.5)*.30*np.sin(u*3.0)**.8-V(0,.16*u*u,0),7,4,['#4fa33f','#6cc04c','#3f8f52'][i%3],True)))
    return join(o+[q.tf((np.cos(i*1.7)*.32,U(.75,1.15),np.sin(i*1.7)*.32),None,.7) for i in range(5) for q in [petal()]])
def dc_scope():
    R_=rot('x',-32);o=[beam((0,1.05,0),(np.cos(a)*.52,0,np.sin(a)*.52),.028,OAK) for a in(.5,2.6,4.7)]+[lathe([(.06,.98),(.09,1.02),(.09,1.12),(.05,1.16)],12,GOLD,m=.9)]
    for r,a,b,c,m_ in((.125,.0,.75,GOLD,.9),(.10,-.45,.0,'#3b2f63',0),(.075,-.78,-.45,GOLD,.9)): o.append(lathe([(r,a),(r*1.06,a+.02),(r,a+.05),(r,b-.05),(r*1.06,b-.02),(r,b)],18,c,m=m_).tf((0,1.28,0),R_@rot('x',90)))
    return join(o+[disc(.12,(0,0,0),'#9fe4ff',.7).tf(V(0,1.28,0)+R_@V(0,0,.74),R_)])
def dc_statue():
    """silver dragon rearing on a plinth"""
    b=curve([(0,.75,-.25,.10),(0,.86,-.05,.15),(0,1.05,.10,.15),(0,1.28,.06,.10),(0,1.46,.10,.075),(0,1.52,.24,.075),(0,1.47,.38,.045)],26);t=curve([(0,.78,-.2,.10),(.12,.68,-.42,.06),(.02,.66,-.62,.035),(-.18,.72,-.60,.02),(-.26,.84,-.46,.005)],20);o=[lathe([(0,0),(.52,0),(.52,.10),(.42,.16),(.40,.52),(.50,.58),(.50,.64),(0,.64)],24,'#3f3a5c',d=STONE),hoop(.43,.022,GOLD,.22),hoop(.43,.022,GOLD,.46),tube(b[:,:3],b[:,3],12,SILV,m=.85),tube(t[:,:3],t[:,3],10,SILV,m=.85)]
    for s in(1,-1):
        o+= [tube(curve([(s*.08,1.12,.02),(s*.34,1.55,-.12),(s*.70,1.50,-.22)],10),np.linspace(.03,.01,10),7,SILV,m=.85),sheet(lambda u,v:V(s*.08,1.12,.02)*(1-u)+V(s*.70,1.50,-.22)*u+V(0,.34*np.sin(u*np.pi)-v*(.55*np.sin(u*2.4+.4)*(1+.14*abs(np.sin(u*9)))),-.12*v),16,6,'#c3cfe6',True,m=.7)]
        o+= [tube(curve([(s*.10,.95,.12),(s*.16,1.0,.30),(s*.10,.92,.40)],8),np.linspace(.045,.018,8),7,SILV,m=.85),tube(curve([(s*.11,.86,-.10),(s*.17,.74,.06),(s*.13,.66,.12)],8),np.linspace(.065,.03,8),7,SILV,m=.85),gem(.20,.022,5,GOLD,.7,m=.9).tf((s*.045,1.57,.17),rot('x',-60)),blob((s*.055,1.545,.27),.014,'#7fe0ff',e=1.)]
    return join(o)
def dc_trophy():
    o=[box((0,.55,0),(.62,.55,.30),.03,col=pick(OAK),d=WOOD),box((0,1.13,0),(.68,.04,.35),.02,col=OAK[0],d=WOOD),box((0,.55,.29),(.50,.40,.03),.02,col='#5a2b52',d=CLOTH)]
    for i,(x,h,c) in enumerate(((0,.62,GOLD),(-.40,.44,'#cfd8e6'),(.40,.40,'#c98a55'))): o+= [lathe([(0,0),(h*.22,0),(h*.22,h*.08),(h*.06,h*.16),(h*.06,h*.40),(h*.24,h*.56),(h*.30,h),(h*.26,h),(h*.18,h*.6),(0,h*.52)],18,c,(x,1.17,0),m=.95)]+[tube(curve([(x+s*h*.25,1.17+h*.62,0),(x+s*h*.42,1.17+h*.72,0),(x+s*h*.40,1.17+h*.90,0),(x+s*h*.28,1.17+h*.94,0)],10),h*.022,6,c,m=.95) for s in(1,-1)]+[blob((x,1.17+h*.80,h*.28),h*.05,'#7fe0ff',e=.9)]
    return join(o)
def dc_aquarium():
    seed(330);o=[box((0,.36,0),(.85,.36,.36),.03,col=pick(OAK),d=WOOD),box((0,.76,0),(.90,.04,.40),.02,col=GOLD,m=.8),box((0,1.86,0),(.90,.04,.40),.02,col=GOLD,m=.8),box((0,1.30,-.30),(.82,.50,.02),.01,col='#1f6f9c',e=.55),box((0,.84,0),(.82,.05,.32),.02,col='#e8d5a0')]+[box((x,1.3,z),(.03,.52,.03),.01,col=GOLD,m=.8) for x in(-.86,.86) for z in(-.36,.36)]
    for i in range(9): x=U(-.7,.7);h=U(.3,.75);o.append(tube(curve([(x,.86,-.1),(x+U(-.08,.08),.86+h*.5,-.1),(x+U(-.1,.1),.86+h,-.1)],7),np.linspace(.024,.006,7),5,['#3fae78','#ff8a7a','#58c8a8'][i%3],e=.25))
    for i in range(6): x,y=U(-.6,.6),U(1.05,1.65);c=['#ffb347','#ff6f91','#8fe4ff'][i%3];s=g_.choice([1,-1]);o+= [blob((x,y,.05),.07,c,(1.5,.9,.45),e=.5),blob((x-s*.12,y,.05),.05,c,(.5,1.1,.2),e=.5)]
    return join(o+[blob((U(-.7,.7),U(1.,1.75),.1),.018,'#dff8ff',e=.8) for _ in range(14)])
g_=np.random.default_rng(5)
def dc_throne():
    o=[box((0,.42,.05),(.50,.12,.46),.05,col='#6d2f62',d=CLOTH),box((0,.30,.05),(.56,.07,.50),.03,col=GOLD,m=.85)]+[lathe([(.05,0),(.07,.05),(.04,.12),(.06,.28)],10,GOLD,(x,0,z),m=.9) for x in(-.46,.46) for z in(-.36,.46)]
    o+= [up(sheet(lambda u,v:[(u-.5)*(1.0+.16*v),.5+1.25*v+.28*np.cos((u-.5)*np.pi)*v,-.40-.05*v+.05*np.sin(u*np.pi)],15,9,'#7a3a70',True,d=CLOTH))]+[tube([(s*(.5+.08*v),.5+1.25*v,-.40-.05*v) for v in np.linspace(0,1,8)],.045,8,GOLD,m=.9) for s in(1,-1)]+[tube([((u-.5)*1.16,1.75+.28*np.cos((u-.5)*np.pi),-.43) for u in np.linspace(0,1,17)],.05,8,GOLD,m=.9)]
    for s in(1,-1): o+= [box((s*.54,.78,.05),(.06,.05,.44),.03,col=GOLD,m=.85),ball_((s*.54,.80,.50),.08,GOLD,12,m=.9),lathe([(.04,.42),(.05,.55),(.035,.74)],8,GOLD,(s*.54,0,.40),m=.9)]+[gem(.30-.05*i,.05,5,'#8fe4ff',.5,e=.7).tf((s*(.10+.18*i),1.95-.07*i,-.43),rot('z',-s*(6+12*i))) for i in range(3)]
    return join(o+[gem(.42,.07,6,'#8fe4ff',.5,e=.75).tf((0,1.98,-.43))])
def dc_crystal(): return join([lathe([(0,0),(.40,0),(.44,.06),(.30,.14),(.24,.30),(.34,.40),(0,.40)],22,'#3f3a5c',d=STONE),hoop(.31,.02,GOLD,.36)]+[q.tf((0,.36,0)) for q in crystal_cluster(11,1.15,.16,['#7fe0ff','#b99bff','#ffc2e2'],41,.42,.75)])
# ---- room: 11 x 9 m, floor at y=0, door in +z wall ----
def room():
    seed(340);W,Z,H=5.5,4.5,3.3;o=[]
    for i in range(22): x=-W+(i+.5)*.5;o+= [box((x,-.05,z0),(.245,.05,l),.012,col=pick(OAK,.12),d=PLANK) for z0,l in((-2.6+(i%3)*.5,1.9+(i%3)*.5),(1.95+(i%3)*.5,2.55-(i%3)*.5))]
    # walls with true openings: list of (centre, half width, sill, top)
    def side(L_,op,R_,t):
        cuts=sorted(op);x=-L_;q=[]
        for c,w,a,b in cuts: q+= [wall(((x+c-w)/2,H/2,0),((c-w-x)/2,H/2,.12),CREAM,PLASTR),wall((c,(b+H)/2,0),(w,(H-b)/2,.12),CREAM,PLASTR)]+([wall((c,a/2,0),(w,a/2,.12),CREAM,PLASTR)] if a>.05 else []);x=c+w
        q.append(wall(((x+L_)/2,H/2,0),((L_-x)/2,H/2,.12),CREAM,PLASTR))
        for c,w,a,b in cuts: q+= [box((c,b+.06,.10),(w+.14,.08,.10),.03,col=pick(OAK),d=WOOD),*([box((c,a-.05,.16),(w+.18,.06,.20),.03,col=pick(OAK),d=WOOD)] if a>.05 else [])]+[box((c+s*(w+.05),(a+b)/2,.10),(.08,(b-a)/2,.10),.03,col=pick(OAK),d=WOOD) for s in(1,-1)]+([box((c,(a+b)/2,0),(.03,(b-a)/2,.04),.01,col=pick(OAK),d=WOOD),box((c,a+(b-a)*.62,0),(w,.03,.04),.01,col=pick(OAK),d=WOOD)] if a>.05 else [])
        q+= [wall((0,.42,.13),(L_,.42,.04),'#6b4326',PLANK)] if not any(a<.05 for *_,a,_b in cuts) else []
        q+= [box((0,.88,.16),(L_,.05,.07),.02,col=OAK[0],d=WOOD)] if not any(a<.05 for *_,a,_b in cuts) else [];return [m.tf(t,R_) for m in q]
    o+=side(W,[(-2.6,.8,1.1,2.5),(2.6,.8,1.1,2.5)],None,(0,0,-Z));o+=side(W,[(0,.75,.0,2.35)],rot('y',180),(0,0,Z));o+=side(Z,[(0,1.0,1.0,2.6)],rot('y',90),(-W,0,0));o+=side(Z,[(1.9,.7,1.1,2.5)],rot('y',-90),(W,0,0))
    # door leaf, posts, sloped timber ceiling
    o+=[q.tf((0,0,Z+.02),rot('y',180)) for q in adoor(1.4,1.75,'#3d6f8f')]
    for x in(-W+.12,W-.12):
        for z in(-Z+.12,Z-.12): o.append(box((x,H/2,z),(.16,H/2,.16),.04,col=pick(OAK),d=WOOD))
    for s in(1,-1): o.append(up(sheet(lambda u,v:[(u-.5)*2*W,H+v*2.0,s*Z*(1-v)],3,3,'#8a5a34',True,d=PLANK)))
    for x,s in((-W,1),(W,-1)): o.append(up(Mesh([(x,H,-Z),(x,H,Z),(x,H+2.0,0)],[[0,1,2]],np.array([[s,0,0]]*3,float),rgb(CREAM),d=PLASTR),(s,0,0)))
    o.append(box((0,-.16,0),(W,.04,Z),.01,col='#3a2417',d=PLANK))
    for i in range(5): x=-W+.3+i*(2*W-.6)/4;o+= [beam((x,H,-Z+.1),(x,H+1.95,0),.10,OAK),beam((x,H,Z-.1),(x,H+1.95,0),.10,OAK),beam((x,H,-Z),(x,H,Z),.12,OAK)]
    o.append(beam((-W,H+1.92,0),(W,H+1.92,0),.13,OAK))
    # hearth on the +x wall
    o+=[q.tf((W-.40,0,-1.0),rot('y',-90)) for q in archwall(2.3,1.55,1.25,.55,.35,(0,0,0),WARM[1])]+[wall((W-.12,.8,-1.),(.12,.8,1.0),'#2b2320',MASON),wall((W-.35,2.6,-1.0),(.34,1.1,.75),WARM[1]),box((W-.45,1.62,-1.0),(.50,.08,1.28),.03,col=pick(OAK),d=WOOD)]+[beam((W-.45,.10+.07*i,-1.35+.1*i),(W-.40,.12+.07*i,-.62-.1*i),.06,['#5a3a24']) for i in range(3)]+[blob((W-.42+U(-.1,.1),.18+U(0,.1),-1+U(-.25,.25)),.07,'#ff7a2e',e=1.) for _ in range(9)]
    # bed, bookshelf, table
    o+=[box((-4.1,.32,-3.05),(.95,.18,1.25),.05,col=pick(OAK),d=WOOD),box((-4.1,.56,-3.0),(.90,.14,1.18),.10,col='#f2e6d2',d=CLOTH),box((-4.1,.66,-2.62),(.95,.08,.85),.06,col='#5a3a86',d=CLOTH),box((-4.1,.76,-3.9),(.60,.10,.22),.09,col='#fff6e4',d=CLOTH),box((-4.1,.85,-4.25),(1.02,.75,.07),.04,col=OAK[0],d=WOOD),hoop(.30,.03,GOLD,.09,(0,0),True).tf((-4.1,1.05,-4.25))]
    for k in range(4):
        y=.25+k*.62;o.append(box((0,y,-Z+.42),(1.25,.035,.26),.01,col=OAK[0],d=WOOD));x=-1.15
        while x<1.1:
            w=U(.03,.07);h=U(.30,.48)
            if g_.random()<.12: x+=.16;continue
            o.append(box((x+w,y+.04+h/2,-Z+.44),(w*.95,h/2,.18),.01,rot('z',U(-3,3)),tn(['#8a2f3a','#2f5f8a','#3f7a4a','#c9963f','#5a3a86','#d8c8a4'][g_.integers(6)]),d=CLOTH));x+=2*w+.006
    o+=[box((s*1.28,1.32,-Z+.42),(.05,1.32,.28),.02,col=OAK[0],d=WOOD) for s in(1,-1)]+[box((0,2.66,-Z+.42),(1.38,.06,.32),.02,col=OAK[0],d=WOOD)]
    o+=[lathe([(0,.0),(.36,.0),(.10,.10),(.08,.6),(.18,.70)],14,OAK[0],(-3.4,0,1.7),d=WOOD),lathe([(0,.70),(.85,.70),(.88,.74),(.85,.78),(0,.78)],26,OAK[1],(-3.4,0,1.7),d=WOOD),lathe([(.05,.78),(.13,.80),(.15,.92),(.13,.92),(.09,.82)],12,'#d0a45a',(-3.2,0,1.5),m=.7),box((-3.62,.80,1.8),(.24,.02,.17),.01,rot('y',25),'#f1e3c0')]
    for a in(.6,2.7,4.6): c=(-3.4+np.cos(a)*1.25,0,1.7+np.sin(a)*1.25);o+= [lathe([(0,.40),(.26,.40),(.28,.46),(0,.50)],14,'#6d2f62',c,d=CLOTH)]+[beam((c[0]+np.cos(b)*.2,.42,c[2]+np.sin(b)*.2),(c[0]+np.cos(b)*.25,0,c[2]+np.sin(b)*.25),.03,OAK) for b in(0,2.1,4.2)]
    o+=[lantern().tf((x,2.95,0),None,1.5) for x in(-2.7,2.7)]+[banner_cloth(.8,1.5).tf((-W+.18,3.0,s*3.0),rot('y',90)) for s in(1,-1)]
    m=join(o);bake_ao(m,30,1.6,.75);m.ao=.30+.70*m.ao;return m
# ---- meadow ----
def nest():
    seed(350);o=[]
    for i in range(95): a=U(0,6.283);r=U(1.75,2.35);y=.12+.55*(1-((r-2.05)/.32)**2)*g_.random();b=a+U(.35,.75);o.append(tube(curve([(np.cos(a)*r,y,np.sin(a)*r),(np.cos((a+b)/2)*(r+.12),y+.1,np.sin((a+b)/2)*(r+.12)),(np.cos(b)*r,y+U(-.1,.15),np.sin(b)*r)],5),np.linspace(.055,.022,5),5,tn(['#8a6238','#a87c48','#6d4b2b'][i%3])))
    o.append(lathe([(0,.18),(1.2,.14),(1.9,.30)],24,'#d8c07a',d=fam(9)));return join(o+[q.tf((np.cos(a)*2.45,0,np.sin(a)*2.45)) for a in(.4,2.4,4.6) for q in crystal_cluster(4,.8,.11,['#8fe4ff','#b99bff'],int(a*10),.2,.6)])
def trough(): return join([up(sheet(lambda u,v:[(v-.5)*3.0,.75-.55*np.sin(u*np.pi),np.cos(u*np.pi)*.62],9,2,OAK[0],True,d=PLANK))]+[box((x,.38,0),(.08,.40,.70),.03,col=pick(OAK),d=WOOD) for x in(-1.5,1.5)]+[blob((U(-1.3,1.3),.55+U(0,.22),U(-.4,.4)),U(.13,.2),['#ff8a5c','#ffc24d','#ff6f91','#a8e06a'][i%4],e=.22) for i in range(46)])
def skyarch():
    o=[]
    for s in(1,-1): o+= [lathe([(0,0),(.75,0),(.80,.20),(.50,.45),(.42,3.8),(.62,4.1),(0,4.1)],16,tn(WARM[2]),(s*3.4,0,0),d=STONE)]+[q.tf((s*3.4,4.1,0)) for q in crystal_cluster(5,1.7,.24,['#8fe4ff','#b99bff'],int(60+s),.3,.65)]
    o+= [tube(curve([(s*3.2,3.7,0),(s*2.7,5.4,0),(s*1.2,6.5,.1),(0,6.7,.2)],18),np.linspace(.34,.18,18),10,'#e8dfc8',d=STONE) for s in(1,-1)]+[tube(curve([(s*3.2,3.9,.28),(s*2.7,5.5,.24),(s*1.2,6.6,.26),(0,6.8,.3)],18),.05,6,GOLD,m=.9) for s in(1,-1)];return join(o+[gem(1.1,.26,6,'#8fe4ff',.5,e=.8).tf((0,6.6,.2)),gem(.7,.26,6,'#8fe4ff',.7,e=.8).tf((0,6.62,.2),rot('x',180))])
# ---- buildings to choose from (radius about 4 m, front +z) ----
def base(r=3.6): return [lathe([(0,.0),(r+.35,.0),(r+.35,.22),(r,.26),(0,.26)],30,WARM[1],d=STONE)]
def b_observatory():
    seed(360);o=base(3.9)+turret(3.0,5.2,.1,BLUE,(0,0),0,None,5,False,AZURE)[:-1];o+= [lathe([(3.3,5.2),(3.4,5.35),(3.1,5.5)],28,WARM[2],d=STONE)]
    R_=[(3.05*np.cos(a),5.5+3.0*np.sin(a)) for a in np.linspace(0,1.57,12)];o+= [lathe([(max(r,.001),y) for r,y in R_],36,'#3d5fa8',a0=24,a1=336,m=.35,d=TILE),hoop(3.08,.09,GOLD,5.55)]+[tube([(np.sin(a0)*3.08*np.cos(a),5.5+3.03*np.sin(a),np.cos(a0)*3.08*np.cos(a)) for a in np.linspace(0,1.55,14)],.08,6,GOLD,m=.9) for a0 in(np.radians(24),-np.radians(24),1.57,-1.57,3.14)]
    return join(o+[q.tf((0,5.0,.2),None,2.4) for q in [dc_scope()]]+[q.tf((0,.2,3.05)) for q in adoor(1.3,1.9,'#28508f')])
def b_glasshouse():
    seed(361);o=base(4.0);r=3.5
    for i in range(12): a=i/12*6.283;d=V(np.cos(a),0,np.sin(a));o+= [tube([d*r+V(0,.2,0),d*r+V(0,2.6,0)]+[d*r*np.cos(b)+V(0,2.6+2.6*np.sin(b),0) for b in np.linspace(.2,1.5,8)],.07,6,GOLD,m=.85)]
    for y,q in((1.3,r),(2.6,r),(4.2,r*.79)): o.append(hoop(q,.06,GOLD,y))
    for i in range(12):
        if i==2: continue
        a=(i+.5)/12*6.283;d=V(np.cos(a),0,np.sin(a));o.append(box(d*r*.95+V(0,.75,0),(.06,.50,.80),.02,rot('y',-np.degrees(a)),'#a9e8e0',e=.35))
    for i in range(16): a=U(0,6.283);q=U(.4,2.6);o+= [m.tf((np.cos(a)*q,.2,np.sin(a)*q),rot('y',U(0,360)),U(1.,1.9)) for m in [dc_plants()]] if i<3 else [m.tf((np.cos(a)*q,.7,np.sin(a)*q),None,1.5) for m in [petal()]]
    return join(o+[q.tf((0,5.0,0)) for q in crystal_cluster(4,1.2,.2,['#9dffb8','#8fe4ff'],71,.2,.7)])
def b_forge():
    seed(362);o=base(3.9)+[wall((0,1.9,-.6),(2.7,1.7,2.0),WARM[1])]+[q.tf((0,.2,-.6)) for q in quoins(2.7,2.0,0,3.4)]+[q.tf((0,0,-.6)) for q in groof(5.4,4.0,2.8,3.6,PLUM)]+[panel(1.7,1.2,'#ff8a3a',True,e=.6).tf((0,.25,1.44))]
    for x in(-2.9,2.9): o+=[q.tf((x,.2,1.2)) for q in crystal_cluster(9,2.6,.36,['#ff9a5c','#ffcf6a','#b99bff'],int(80+x),.55,.65)]
    o+= [box((1.4,.75,2.6),(.42,.16,.20),.05,col='#6d7488',m=.8),box((1.4,.45,2.6),(.18,.30,.16),.04,col='#4b5163',m=.8),lathe([(.7,3.4),(.6,6.3),(.75,6.5),(.0,6.5)],16,WARM[1],(-1.5,0,-1.6),d=STONE)]+[q.tf((-1.5,6.3,-1.6)) for q in crystal_cluster(3,.9,.16,['#ff9a5c'],82,.15,.8)];return join(o+sign('gear',2.6,3.2,1.5))
def b_belltower():
    seed(363);o=base(3.2)+[wall((0,4.1,0),(1.6,3.9,1.6),WARM[0])]+quoins(1.6,1.6,.2,8.0)+cornice(1.6,1.6,8.05)+[lathe([(.24,8.2),(.22,10.6),(.32,10.8)],10,WARM[2],(x,0,z),d=STONE) for x in(-1.35,1.35) for z in(-1.35,1.35)]+[wall((0,10.9,0),(1.75,.14,1.75),WARM[2],STONE)]+cone(2.35,3.4,11.0,AZURE and BLUE,(0,0),.35,20,True)+[q.tf((0,9.7,0),None,2.1) for q in [chime()]]+[q.tf((0,.2,1.63)) for q in adoor(1.1,1.7,'#7a2f3c')]
    for k in range(4): o+= [q.tf(rot('y',90*k)@V(0,5.2,1.63),rot('y',90*k)) for q in awin(.8,1.3,AZURE)]
    return join(o)
def b_aviary():
    seed(364);o=base(3.7)+turret(1.9,6.2,3.2,TERRA,(0,0),0,CREAM,4,True,AZURE)
    for i,(a,y) in enumerate(((.3,3.0),(2.4,4.4),(4.4,5.6))): d=V(np.cos(a),0,np.sin(a));o+= [lathe([(0,y),(1.5,y),(1.55,y+.10),(0,y+.14)],20,pick(OAK),tuple(d*2.7),d=PLANK),beam(tuple(d*1.8+V(0,y-1.2,0)),tuple(d*3.3+V(0,y,0)),.10,OAK),tube([tuple(d*2.7+V(np.cos(b)*1.4,y+.45,np.sin(b)*1.4)) for b in np.linspace(a-1.9,a+1.9,14)],.04,6,GOLD,m=.9)]+[m.tf(d*2.7+V(0,y+.1,0),None,.42) for m in [nest()]]
    return join(o+[banner_cloth(.9,2.6).tf((0,5.6,2.0))])
# ---- Aetheria ----
def spire():
    """wind spire: three rings float around a crystal needle"""
    seed(370);o=[lathe([(0,0),(3.4,0),(3.4,.30),(2.8,.36),(2.8,.75),(2.1,.82),(2.1,1.25),(0,1.25)],36,SKY,d=STONE),hoop(3.1,.05,GOLD,.34),hoop(2.45,.05,GOLD,.80)]
    o+= [gem(9.5,.85,7,'#9fdcff',.55,e=.42).tf((0,1.1,0))]+[gem(U(1.6,3.2),.3,5,'#b9a6ff',.45,e=.5).tf((np.cos(a)*1.2,1.1,np.sin(a)*1.2),rot('y',-np.degrees(a))@rot('z',-16)) for a in np.linspace(0,6.283,7,endpoint=False)]
    for a in np.linspace(0,6.283,4,endpoint=False)+.78: o+= [tube(curve([(np.cos(a)*2.9,.3,np.sin(a)*2.9),(np.cos(a)*3.3,2.6,np.sin(a)*3.3),(np.cos(a)*2.4,4.6,np.sin(a)*2.4)],14),np.linspace(.26,.06,14),8,SKY,d=STONE),ball_((np.cos(a)*2.4,4.75,np.sin(a)*2.4),.16,'#ffe2a0',10,e=.9)]
    return join(o)
def spirering(): return join([hoop(2.2,.13,GOLD,0,n=44),hoop(2.2,.05,'#bfeaff',.16,n=44,e=.8)]+[gem(.7,.13,5,'#bfeaff',.6,e=.7).tf((np.cos(a)*2.2,-.1,np.sin(a)*2.2)) for a in np.linspace(0,6.283,6,endpoint=False)])
def crystaltree():
    seed(371);o=[]
    def br(p,d,l,r,k):
        q=p+d*l;o.append(tube(curve([p,p+d*l*.5+V(U(-.1,.1),U(-.05,.1),U(-.1,.1))*l*.4,q],7),np.linspace(r,r*.62,7),7,mix(rgb('#6f6a9c'),rgb('#cfd6f2'),k/3)))
        if k==3: o.extend(m.tf(q-V(0,.1,0),euler(U(-40,40),U(0,360),U(-40,40))) for m in crystal_cluster(5,U(.8,1.3),.13,['#9fe8ff','#c6b4ff','#ffc9e6'],int(U(0,900)),.28,.6));return
        for i in range(3): a=U(0,2.1)+i*2.09;e=norm((d*1.0+V(np.cos(a),U(.1,.5),np.sin(a))*.85)[None])[0];br(q,e,l*U(.62,.78),r*.6,k+1)
    br(V(0,-.2,0),V(0,1,0),2.2,.30,0);return join(o)
def skyhouse():
    """round white house with a wing-shaped roof"""
    seed(372);r=2.6;o=[lathe([(r+.3,0),(r+.3,.3),(r,.36),(r,3.2),(r+.25,3.35),(r+.25,3.55),(r,3.6)],32,SKY,d=PLASTR),hoop(r+.26,.05,GOLD,3.45)]
    o+= [up(sheet(lambda u,v:[(r+.9)*(1-v**1.4)*np.cos(u*6.2832)*(1+.10*np.cos(u*6.2832*5)*(1-v)),3.5+3.6*v**.85-.35*np.cos(u*6.2832*5)*(1-v),(r+.9)*(1-v**1.4)*np.sin(u*6.2832)*(1+.10*np.cos(u*6.2832*5)*(1-v))],61,12,'#5d7fd0',True,d=TILE))]
    for i in range(5): a=np.radians(90+72*i);o+= [m.tf((np.cos(a)*r,1.2,np.sin(a)*r),rot('y',90-np.degrees(a))) for m in awin(.9,1.2,AZURE)] if i else [m.tf((0,.2,r+.03)) for m in adoor(1.2,1.8,'#6b5fc0')]
    return join(o+[gem(1.5,.22,6,'#9fe8ff',.6,e=.75).tf((0,6.9,0))])
def skyhall():
    """open temple of the four winds"""
    seed(373);o=[lathe([(0,0),(6.6,0),(6.6,.25),(6.0,.30),(6.0,.60),(0,.60)],44,SKY,d=STONE),hoop(6.3,.06,GOLD,.28)]
    for i in range(10): a=i/10*6.2832+.31;o.append(lathe([(.42,.6),(.46,.7),(.32,.95),(.28,5.2),(.46,5.5),(.46,5.7),(0,5.7)],14,SKY,(np.cos(a)*5.2,0,np.sin(a)*5.2),d=STONE))
    o+= [lathe([(4.6,5.7),(5.8,5.7),(5.9,5.95),(5.8,6.2),(5.4,6.25)],44,SKY,d=STONE),hoop(5.88,.07,GOLD,5.95),up(lathe([(5.5,6.2),(4.9,7.8),(3.6,9.2),(1.9,10.1),(.2,10.5)],44,'#5d7fd0',d=TILE)),lathe([(.2,10.4),(.6,10.9),(0,11.0)],14,GOLD,m=.9),gem(2.2,.34,6,'#9fe8ff',.6,e=.75).tf((0,10.8,0))]+[tube([(np.cos(a)*np.cos(b)*5.6,6.2+np.sin(b)*4.35,np.sin(a)*np.cos(b)*5.6) for b in np.linspace(0,1.5,10)],.07,6,GOLD,m=.9) for a in np.linspace(0,6.2832,10,endpoint=False)]
    return join(o+[q.tf((0,.6,0),None,1.7) for q in [dc_crystal()]])
def skygate(): return join([tube(circ(3.1,0,44,(0,3.4),True),.32,10,SKY,closed=True,d=STONE),tube(circ(3.42,.0,44,(0,3.4),True),.07,6,GOLD,closed=True,m=.9),lathe([(0,0),(4.0,0),(4.0,.22),(3.5,.26),(0,.26)],36,SKY,d=STONE)]+[gem(.9,.17,5,'#9fe8ff',.6,e=.7).tf((np.cos(a)*3.35,3.4+np.sin(a)*3.35,0),rot('z',np.degrees(a)-90)) for a in np.linspace(-.6,3.74,9)])
def cloudstone(): seed(374);m=rock_(380,(1.6,.7,1.3),900,.5,True);return join([m]+[q.tf((.2,.4,.1)) for q in crystal_cluster(5,1.1,.15,['#9fe8ff','#c6b4ff'],72,.3,.55)])
SMALL=dict(lightcrystal=lightcrystal,geode=geode,page=page,petal=petal,parcel=parcel,chime=chime,rune=rune,**{k:v for k,v in list(globals().items()) if k.startswith('dc_')},nest=nest,trough=trough,skyarch=skyarch)
BIG=dict(room=room,b_observatory=b_observatory,b_glasshouse=b_glasshouse,b_forge=b_forge,b_belltower=b_belltower,b_aviary=b_aviary,spire=spire,spirering=spirering,crystaltree=crystaltree,skyhouse=skyhouse,skyhall=skyhall,skygate=skygate,cloudstone=cloudstone)
ALL={**SMALL,**BIG}
def make(k):
    m=ALL[k]()
    if k!='room': bake_ao(m,24,1.6 if k in BIG else .7,.75,None if k in('lightcrystal','page','petal','parcel','chime','spirering') else -.02);m.ao=.25+.75*m.ao
    return m
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    ks=sys.argv[1].split(',') if len(sys.argv)>1 else list(ALL)
    with ProcessPoolExecutor(3) as ex: ms=dict(zip(ks,ex.map(make,ks)))
    for k,m in ms.items(): print(k,len(m.f),m.v.min(0).round(2),m.v.max(0).round(2))
    if len(sys.argv)<2: write_glb(OUT+'extras.glb',{k:ms[k] for k in SMALL});write_glb(OUT+'realm.glb',{k:ms[k] for k in BIG})
