"""The twin towns: what grows in Verdania as the friendship grows, and what the forest sends home to Elyndor.
usage: kin.py [name,name]"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from verdania import *
import verdania as VD
def steps_(o,a0,a1,r,y0,y1,n,w=.62):
    """living steps that wind around a trunk"""
    for i in range(n):
        u=(i+.5)/n;a=a0+(a1-a0)*u;y=y0+(y1-y0)*u;d=V(np.sin(a),0,np.cos(a));o+=[lbox(d*r+V(0,y,0),(w,.07,.30),rot('y',np.degrees(a)-90),OAK[2],d=PLANK),tube([d*(r-w)+V(0,y-.5,0),d*(r+w*.6)+V(0,y-.08,0)],.07,5,BK[0],d=BARK)]
def rail_(o,r,y,a0,a1,n,h=.95):
    A=np.linspace(a0,a1,n);o.append(tube([(np.sin(a)*r,y+h+.04*np.sin(a*7),np.cos(a)*r) for a in A],.06,6,BK[2],d=BARK))
    for a in A[::2]: o.append(tube([(np.sin(a)*r,y,np.cos(a)*r),(np.sin(a)*r,y+h,np.cos(a)*r)],.05,5,BK[0],d=BARK))
def deck_(o,r,y,ri=0): o.append(lathe([(ri,y-.16),(r,y-.16),(r+.06,y-.02),(r,y),(ri,y)],28,OAK[2],d=PLANK));o.append(hoop(r+.02,.09,BK[0],y-.08))
def leaftent():
    """a tent of three giant leaves folded over a bent root"""
    seed(901);o=[rootl([(0,-.2,-1.9),(0,1.6,-1.7),(0,2.5,-.2),(0,2.35,1.3),(0,1.9,1.9)],(.13,.05),18,8)]
    for z,l,c in((-1.25,2.7,'#2f8f4a'),(-.1,2.95,'#4fa84a'),(1.0,2.7,'#7cc24a')):
        for s in(1,-1): o.append(leaf((0,2.45-.12*abs(z),z*.8),(s*.80,-1.0,.05*z),l*.98,1.05,c,LIME,(0,0,1),.04,-.22,7,11))
    o+=[lathe([(0,.02),(1.5,.02),(1.45,.10),(0,.12)],22,'#c8506a',(0,0,0),d=CLOTH),blob((-.55,.24,-.4),.4,'#3f7fd8',(1,.4,1.2),d=CLOTH),blob((.6,.24,-.3),.38,'#ffb85a',(1,.4,1.1),d=CLOTH),tube([(0,2.0,1.85),(0,1.6,1.95)],.018,4,'#8fae5a'),orbl((0,1.48,1.95),.13)];return join(o)
def campring():
    """the fire of the forest people: a ring of stones, four root seats and a pot"""
    seed(902);o=[rock_(1910+i,(.24,.18,.22),70,.5,False,.08).tf((np.sin(a)*.86,.06,np.cos(a)*.86)) for i,a in enumerate(np.linspace(0,6.283,10,endpoint=False))]
    for a in(0,1.05,2.09): d=V(np.sin(a),0,np.cos(a));o.append(tube([d*-.6+V(0,.10,0),d*.55+V(0,.30,0)],.10,8,BK[0],d=BARK))
    o.append(lathe([(0,.04),(.55,.04),(.5,.10),(0,.12)],14,'#ff8a3a',e=.8))
    for a in(.8,2.3,3.9,5.4): d=V(np.sin(a),0,np.cos(a));s=V(d[2],0,-d[0]);o+=[tube(curve([d*2.5-s*.95+V(0,.05,0),d*2.45-s*.5+V(0,.46,0),d*2.45+s*.5+V(0,.46,0),d*2.5+s*.95+V(0,.05,0)],10),.19,9,BK[2],d=BARK),blob(d*2.45+V(0,.62,0),.42,['#c8506a','#3f9a4a','#3f7fd8','#ffb85a'][int(a)%4],(1.3,.22,.7),d=CLOTH)]
    for s in(1,-1): o.append(rootl([(s*1.05,-.1,-.3),(s*.8,1.1,-.15),(s*.1,1.75,0)],(.07,.045),8,6))
    o+=[tube([(0,1.72,0),(0,1.2,0)],.02,4,'#8b94a8'),lathe([(0,.72),(.26,.74),(.34,.92),(.30,1.14),(.33,1.18)],18,'#5a5468',m=.5)];return join(o)
def guesttree():
    """the founder's room: a low treehouse open to the view, with a bed, a desk and a rail for a horse. Front is +z."""
    seed(903);T_=[(0,-.6,-1.5),(.1,2.0,-1.6),(-.1,4.6,-1.3),(.3,7.0,-1.2)];m=bark(sculpt(union([chain([V(*p) for p in T_],[1.25,.85,.75,.5],.3)]+[chain([V(np.cos(a)*.6,.7,-1.5+np.sin(a)*.6),V(np.cos(a)*1.9,.0,-1.5+np.sin(a)*1.9),V(np.cos(a)*2.8,-.4,-1.5+np.sin(a)*2.8)],[.5,.3,.12],.2) for a in(.2,1.5,2.7,3.9,5.2)],.4),(-3.3,-.8,-4.6),(3.3,7.4,1.8),.13,2600,BK[0],d=BARK),1.);o=[m]
    deck_(o,3.5,2.2)
    for a in(.6,1.6,4.6,5.7,3.1): d=V(np.sin(a),0,np.cos(a));o.append(rootl([d*3.1+V(0,-.3,0),d*3.3+V(0,1.1,0),d*3.0+V(0,2.1,0)],(.17,.10),8,7))
    rail_(o,3.35,2.2,.62,5.65,28)
    for i in range(7): o+=[lbox((0,.18+i*.30,5.55-i*.36),(.95,.07,.24),None,OAK[2],d=PLANK)]
    for s in(1,-1): o.append(tube([(s*.9,-.2,5.8),(s*.9,.10,5.6),(s*.9,2.12,3.35)],.09,6,BK[0],d=BARK));o.append(tube([(s*.95,1.0,5.5),(s*.95,3.1,3.3)],.05,6,BK[2],d=BARK));o.append(tube([(s*.95,.0,5.5),(s*.95,1.02,5.5)],.06,6,BK[0],d=BARK))
    for i in range(13): a=2.05+i*.182;o.append(lbox((np.sin(a)*2.95,3.15,np.cos(a)*2.95),(.30,.95,.05),rot('y',np.degrees(a)),OAK[(i%2)+1],d=PLANK))
    for k in range(2):
        for i in range(11-2*k): a=(i+.5*k)/(11-2*k)*6.283;o.append(leaf((np.cos(a)*.3,5.6+.25*k,-.5+np.sin(a)*.3),(np.cos(a),-.34,np.sin(a)),4.35-1.3*k,1.25-.25*k,'#2f8f4a' if k==0 else '#5fae45',LIME,(np.sin(a),0,-np.cos(a)),.05,-.12,5,9))
    # bed, desk, chest, lamp
    o+=[box((-1.75,2.42,-.4),(.72,.16,1.2),.06,rot('y',18),BK[2],d=PLANK),box((-1.75,2.66,-.4),(.66,.12,1.12),.10,rot('y',18),'#f4ead2',d=CLOTH),box((-1.66,2.80,-.10),(.68,.07,.80),.06,rot('y',18),'#2f63b4',d=CLOTH),blob((-2.02,2.86,-1.18),.30,'#ffffff',(1.3,.42,.8),d=CLOTH)]
    o+=[box((1.95,2.95,-.55),(.42,.05,.85),.03,rot('y',-14),OAK[2],d=PLANK)]+[tube([(1.95+x,2.2,-.55+z),(1.95+x,2.95,-.55+z)],.05,6,BK[0],d=BARK) for x,z in((-.25,-.65),(.25,-.65),(-.25,.65),(.25,.65))]+[box((1.9,3.02,-.35),(.18,.02,.25),.01,rot('y',-24),PARCH),lathe([(0,3.0),(.09,3.0),(.07,3.16),(.03,3.2)],10,'#3f7fd8',(2.0,0,-.95),m=.3),lathe([(0,2.2),(.27,2.2),(.27,2.62),(.22,2.66),(0,2.66)],14,BK[2],(1.25,0,-.6),d=PLANK)]
    o+=[tube([(0,5.4,.3),(0,4.5,.4)],.02,4,'#8fae5a'),orbl((0,4.32,.4),.2),lathe([(0,2.21),(1.25,2.21),(1.2,2.24),(0,2.245)],24,'#c8506a',(0,0,.9),d=CLOTH),hoop(1.0,.035,GOLD,2.25).tf((0,0,.9))]
    # rail for a horse
    o+=[rootl([(x,-.3,3.9),(x,1.1,3.9)],(.12,.09),6,7) for x in(3.1,5.1)]+[tube([(2.8,1.02,3.9),(4.1,.96,3.9),(5.4,1.02,3.9)],.08,7,BK[2],d=BARK),lathe([(.0,.05),(.42,.05),(.52,.42),(.45,.42),(.38,.16),(0,.14)],16,BK[2],(4.1,0,3.1),d=PLANK),lathe([(.44,.33),(0,.33)],16,'#6fd0ff',(4.1,0,3.1),e=.15)]
    tuft(o,(-2.6,.02,2.4),.8,9,.45);tuft(o,(2.4,.02,-3.2),.8,9,.45);return join(o)
def council():
    """the council of two towns: a sunken round house of roots, with two high seats side by side. Front is +z."""
    seed(904);o=[lathe([(0,-.4),(5.0,-.4),(4.9,.10),(4.6,.16),(0,.16)],36,WARM[1],d=STONE),lathe([(0,.17),(2.1,.17),(2.05,.19),(0,.195)],28,'#2f63b4',(0,0,-.2),d=CLOTH),hoop(1.7,.05,GOLD,.20).tf((0,0,-.2)),hoop(1.1,.04,LIME,.20,e=.4).tf((0,0,-.2))]
    for i in range(10):
        a=.62+i*(6.283-1.24)/9;d=V(np.sin(a),0,np.cos(a));o.append(rootl([d*5.1+V(0,-.5,0),d*4.75+V(0,1.7,0),d*3.8+V(0,3.5,0),d*1.9+V(0,4.7,0),d*.3+V(0,5.0,0)],(.40,.15),18,9))
        if 0<i<9: o.append(tube([d*4.62+V(0,1.05,0),V(np.sin(a+.27),0,np.cos(a+.27))*4.62+V(0,1.0,0)],.10,6,BK[2],d=BARK))
    for i in range(16):
        a=(i+.5)/16*6.283
        if np.cos(a)<.80: o.append(leaf((np.sin(a)*.4,5.15,np.cos(a)*.4),(np.sin(a),-.52,np.cos(a)),5.0,1.05,'#2f8f4a' if i%2 else '#4fa84a',LIME,(np.cos(a),0,-np.sin(a)),.05,-.10,5,9))
        else: o.append(leaf((np.sin(a)*.4,5.15,np.cos(a)*.4),(np.sin(a),-.18,np.cos(a)),4.2,1.0,'#ff8ab8','#ffe0a0',(np.cos(a),0,-np.sin(a)),.05,-.10,5,9))
    for s,c in((1,'#2f63b4'),(-1,'#3f9a4a')):
        o+=[box((s*1.15,.62,-2.7),(.62,.10,.55),.05,col=OAK[2],d=PLANK),box((s*1.15,1.5,-3.2),(.62,.95,.08),.06,col=OAK[1],d=PLANK),box((s*1.15,.76,-2.65),(.54,.07,.48),.05,col=c,d=CLOTH),box((s*1.15,1.55,-3.09),(.46,.62,.05),.05,col=c,d=CLOTH),orb((s*1.15,2.62,-3.2),.16,GOLD if s>0 else LIME,10,m=.9 if s>0 else 0,e=0 if s>0 else .5)]
        for x in(.7,1.6): o.append(tube([(s*x,.1,-2.35),(s*x,.6,-2.35)],.06,6,BK[0],d=BARK))
        for z in(0,1.35): a=s*(1.45+z*-.45);d=V(np.sin(a),0,np.cos(a));o.append(tube(curve([d*3.4+V(-d[2],0,d[0])*q+V(0,h,0) for q,h in((-.9,.15),(-.55,.56),(.55,.56),(.9,.15))],9),.17,8,BK[2],d=BARK))
    o+=[lathe([(0,.16),(.35,.16),(.22,.4),(.20,.85),(.95,.92),(.95,1.0),(0,1.0)],24,OAK[2],(0,0,-.2),d=PLANK),box((0,1.03,-.2),(.5,.012,.36),.005,rot('y',8),PARCH),orbl((0,5.35,0),.34),tube([(0,4.9,0),(0,3.7,0)],.025,5,'#8fae5a'),orbl((0,3.45,0),.28,LIME)];return join(o)
def cdeck_(sd,r,hut=False,top=False):
    """a deck high in the trees. Height 0 is the floor; the trunk goes far down, into whatever ground there is"""
    seed(sd);b=-19.;m=tube(curve([V(.3,b,.2),V(-.2,b*.6,-.1),V(.15,b*.25,.1),V(0,0,0),V(.1,3.2,0),V(0,4.9,0)],20),np.interp(np.linspace(0,1,20),[0,.25,.8,1],[1.5,.95,.62,.34]),12,BK[0],d=BARK);bark(m,1.);o=[m];deck_(o,r,0,.3)
    for a in np.linspace(0,6.283,6,endpoint=False): d=V(np.sin(a),0,np.cos(a));o.append(rootl([d*.6+V(0,-2.8,0),d*r*.62+V(0,-1.2,0),d*r*.94+V(0,-.14,0)],(.22,.10),8,7))
    for k in range(3 if top else 2):
        for i in range(10-2*k): a=(i+.5*k)/(10-2*k)*6.283;o.append(leaf((np.cos(a)*.3,4.2+.8*k,np.sin(a)*.3),(np.cos(a),-.26+.22*k,np.sin(a)),r*1.30-.75*k,1.30-.2*k,['#2f8f4a','#4fa84a','#ff9ac0'][k],[LIME,LIME,'#ffe0c0'][k],(np.sin(a),0,-np.cos(a)),.06,-.12,5,8))
    for i in range(5): a=.6+i*1.257;d=V(np.sin(a),0,np.cos(a))*(r-.05);o+=[tube([d+V(0,-.1,0),d+V(0,-.9,0)],.02,4,'#8fae5a'),orbl(d+V(0,-1.05,0),.16,AMB if i%2 else AQUA)]
    if hut:
        c=(0,0,0);o.append(lathe([(1.45,.0),(1.62,.9),(1.50,1.9),(1.05,2.5)],22,'#d8b27a',d=PLANK));o+=[q for q in (disc(.52,(0,0,0),'#5a3a28',0.).tf((0,.92,1.60),None,(1,1.55,1)),hoop(.56,.08,BK[2],.0,z=True).tf((0,.92,1.60),None,(1,1.5,1)))]
        for a in(1.5,-1.5,3.14): winr(o,1.56,a,1.25,.32)
        for i in range(10): a=i*.628;o.append(leaf((np.cos(a)*.1,3.15,np.sin(a)*.1),(np.cos(a),-.55,np.sin(a)),2.35,.62,'#c8506a' if i%2 else '#e07a5a','#ffd0a0',(np.sin(a),0,-np.cos(a)),.04,-.10,4,7))
    if top: o+=[lathe([(0,0),(.5,0),(.32,.5),(.70,.78),(.62,.80),(0,.62)],18,WARM[1],(1.6,0,-.6),d=STONE),orbl((1.6,1.05,-.6),.27,LIME,1.)]+[tube([(-1.5,0,1.2),(-1.45,1.2,1.1)],.05,6,BK[0],d=BARK),tube([(-1.45,1.25,.85),(-1.5,1.45,1.75)],[.10,.15],10,GOLD,m=1.)]
    return join(o)
def cdeck(): return cdeck_(905,2.7)
def cdeckhut(): return cdeck_(906,3.3,True)
def csummit(): return cdeck_(907,3.5,False,True)
def cplank():
    """one metre of a rope bridge, along z"""
    seed(908);o=[box((0,-.05,z),(.78+U(-.04,.04),.045,.145),.02,rot('y',U(-3,3)),OAK[i%3],d=PLANK) for i,z in enumerate((-.34,0,.34))]
    for s in(1,-1): o+=[tube([(s*.80,-.10,-.52),(s*.80,-.10,.52)],.045,5,'#d9b98a',d=CLOTH),tube([(s*.88,.92,-.52),(s*.88,.90,0),(s*.88,.92,.52)],.04,5,'#d9b98a',d=CLOTH),tube([(s*.80,-.1,0),(s*.88,.90,0)],.022,4,'#d9b98a',d=CLOTH)]
    return join(o)
def cstairs():
    """stairs to the first deck: 3.2 m up, 5.6 m long. The top is at z=0, the foot at +z."""
    seed(909);o=[lbox((0,-.12-i*.32,.28+i*.56),(.95,.07,.30),None,OAK[2],d=PLANK) for i in range(10)]
    for s in(1,-1): o+=[tube([(s*.95,-3.7,5.9),(s*.95,-3.2,5.6),(s*.95,-.2,.2)],.11,7,BK[0],d=BARK),tube([(s*1.0,-2.2,5.5),(s*1.0,.9,.1)],.05,6,BK[2],d=BARK)]+[tube([(s*.98,-.3-i*1.0,.4+i*1.72),(s*1.0,.75-i*1.0,.4+i*1.72)],.05,5,BK[0],d=BARK) for i in range(4)]
    return join(o)
def tile_(n,lit):
    """one tile of the root board; arms lead to the sides: 0=+z, 1=+x, 2=-z, 3=-x"""
    seed(930);o=[box((0,-.10,0),(.60,.10,.60),.05,col='#6a5a4c' if not lit else '#7a6a50',d=STONE)];c='#7a5c40' if not lit else '#c9f07a';e=0 if not lit else .9
    for a in {'end':[0],'line':[0,2],'bend':[0,1],'tee':[0,1,3],'cross':[0,1,2,3]}[n]: d=rot('y',90*a)@V(0,0,1);t=tube(curve([V(0,.06,0),d*.3+V(0,.09,0),d*.62+V(0,.05,0)],6),[.13,.12,.12,.11,.11,.10],8,c,d=BARK);t.e=np.full(len(t.v),e);o.append(t)
    k=orb((0,.08,0),.20 if n=='end' else .16,'#ffb84a' if n=='end' else c,10,e=e if lit else (.15 if n=='end' else 0));o.append(k);return join(o)
for _n in('end','line','bend','tee','cross'):
    for _l in(0,1): globals()[f'b_{_n}{_l}']=(lambda n=_n,l=_l:tile_(n,l))
def boardrim():
    """the frame of the board and the spring it drinks from"""
    seed(931);o=[]
    for s in(1,-1):
        for ax in(0,1): p=[V(s*3.55,.05+.06*np.sin(q*2),q) if ax else V(q,.05+.06*np.sin(q*2+1),s*3.55) for q in np.linspace(-3.6,3.6,12)];o.append(tube(p,.20,8,BK[0],d=BARK))
    for x in(1,-1):
        for z in(1,-1): o+=[rootl([(x*3.55,-.3,z*3.55),(x*3.6,1.0,z*3.6),(x*3.2,1.7,z*3.2)],(.24,.10),9,7),orbl((x*3.15,1.55,z*3.15),.17,LIME)]
    return join(o)
def pot():
    seed(932);return join([lathe([(0,0),(.30,0),(.42,.30),(.40,.52),(.46,.56),(.46,.62),(.36,.62),(.34,.50),(0,.50)],18,'#c8784a',d=STONE),lathe([(.35,.53),(0,.55)],14,'#5a4030',d=TURF)])
def flower_(i):
    """six flowers that cannot be mistaken for one another: poppy, bellflower, sunflower, lily, orchid, chrysanthemum"""
    seed(933+i);h=[1.25,1.45,1.70,1.40,1.35,1.20][i];o=[tube([(0,.5,0),(.03,h*.7,0),(0,h,0)],[.05,.04,.035],6,'#4f8f3a')]
    def ring(n,y,up,l,w,c,tip,curl=.12,ph=0): return [leaf((0,y,0),(np.cos(b),up,np.sin(b)),l,w,c,tip,(np.sin(b),0,-np.cos(b)),curl,nu=3,nv=5) for b in np.linspace(0,6.283,n,endpoint=False)+ph]
    if i==0: o+=ring(4,h,.75,.50,.36,'#a01020','#ff3040')+ring(4,h,.5,.52,.36,'#a01020','#f02838',ph=.78)+[orb((0,h+.1,0),.13,'#2a1a24',9)]
    if i==1:
        for k in range(5): y=h-.17*k;x=.16*(1 if k%2 else -1);z=.13*(1 if k%4<2 else -1);o+=[tube([(0,y,0),(x*1.5,y+.05,z)],.02,5,'#4f8f3a'),lathe([(.02,.0),(.09,-.03),(.12,-.17),(.19,-.27),(.16,-.26),(.09,-.12),(0,-.06)],12,'#2f6ff0',e=.08).tf((x*1.5,y+.05,z))]
    if i==2: o+=ring(13,h,.10,.50,.13,'#f0a010','#ffd820')+ring(13,h-.02,.25,.44,.12,'#e89000','#ffc810',ph=.24)+[orb((0,h+.03,0),.27,'#5a3014',12,(1,.45,1))]
    if i==3: o+=ring(6,h,1.15,.66,.17,'#d8f0a0','#ffffff',-.25)+[tube([(0,h,0),(np.cos(b)*.12,h+.45,np.sin(b)*.12)],[.015,.03],5,'#ff9a20') for b in(0,2.1,4.2)]
    if i==4: o+=[leaf((0,h,0),d,l,w,'#6a20c0','#c060ff',n,.10,nu=3,nv=5) for d,l,w,n in(((0,1,.1),.46,.20,(0,0,1)),((1,.35,.1),.52,.30,(0,0,1)),((-1,.35,.1),.52,.30,(0,0,1)),((.7,-.8,.1),.40,.17,(0,0,1)),((-.7,-.8,.1),.40,.17,(0,0,1)))]+[orb((0,h-.05,.10),.15,'#ff50a0',9,(.85,1.1,.7),e=.1)]
    if i==5:
        for q,(up,l) in enumerate(((-.15,.40),(.25,.38),(.8,.34),(1.9,.28))): o+=ring(12-q*2,h,up,l,.085,'#d84a00','#ff8a10',ph=q*.3)
    for b in(.4,2.6,4.6): o.append(leaf((0,.6,0),(np.cos(b),.7,np.sin(b)),.5,.13,'#3f8f3a',LIME,(np.sin(b),0,-np.cos(b)),nu=3,nv=4))
    return join(o)
for _i in range(6): globals()[f'fl{_i}']=(lambda i=_i:flower_(i))
def roothall():
    """the hall under the great root: open on +z, glowing mushrooms inside"""
    seed(940);o=[lathe([(0,-.5),(5.2,-.5),(5.1,.06),(0,.10)],32,'#7a5a40',d=TURF)]
    for i in range(9): a=.75+i*(6.283-1.5)/8;d=V(np.sin(a),0,np.cos(a));o.append(rootl([d*6.2+V(0,-.8,0),d*5.3+V(0,1.7,0),d*4.2+V(0,3.9,0),d*2.+V(0,5.4,0),d*-.6+V(0,6.0,0)],(.85,.32),20,10))
    for i in range(12):
        a=(i+.5)/12*6.283
        if np.cos(a)<.72: o.append(leaf((np.sin(a)*.3,6.1,np.cos(a)*.3),(np.sin(a),-.60,np.cos(a)),5.6,1.35,'#4f7a3a','#b8c25a',(np.cos(a),0,-np.sin(a)),.02,-.12,5,8))
    for i in range(7): a=1.2+i*.65;d=V(np.sin(a),0,np.cos(a))*3.7;h=U(.7,1.7);r=U(.5,.85);c=['#5fa0f0','#b06bff','#ff9a5a'][i%3];o+=[q.tf(d) for q in [stem([(0,0,0),(.05,h*.6,0),(0,h,0)],r*.22,'#e8e0f0')]+cap_(r,r*.7,c,'#e8fff8',h*.92,glow=.9,n=14)[:2]]
    o+=[lathe([(0,.1),(.9,.1),(.7,.5),(1.0,.72),(.9,.74),(0,.6)],22,WARM[1],d=STONE),lathe([(.88,.68),(0,.68)],20,LIME,e=.7),orbl((0,4.3,0),.34,LIME),tube([(0,5.8,0),(0,4.6,0)],.03,5,'#8fae5a')];return join(o)
def bloomhall():
    """the flower pavilion: one giant open flower on five stems, with a floor to dance on"""
    seed(941);o=[lathe([(0,-.5),(4.6,-.5),(4.5,.08),(0,.12)],32,'#f0d8b8',d=PLANK),hoop(3.6,.06,GOLD,.13),hoop(2.0,.05,'#ff8ab8',.13)]
    for i in range(5): a=.628+i*1.257;d=V(np.sin(a),0,np.cos(a));o+=[rootl([d*4.0+V(0,-.4,0),d*4.2+V(0,1.8,0),d*3.0+V(0,3.8,0),d*.5+V(0,4.6,0)],(.26,.14),16,8),orbl(d*3.6+V(0,2.3,0),.18,'#ffd0f0')]
    for k,(l,w,t,c0,c1) in enumerate(((6.0,1.7,-.10,'#ff7aa8','#ffe0ec'),(4.4,1.4,.28,'#ff9a6a','#fff0c8'),(2.8,1.0,.85,'#ffd27a','#fffbe8'))):
        for i in range(8): a=(i+.5*k)*.7854;o.append(leaf((np.cos(a)*.3,4.6+.15*k,np.sin(a)*.3),(np.cos(a),t,np.sin(a)),l,w,c0,c1,(np.sin(a),0,-np.cos(a)),.06,.12,5,8))
    return join(o+[orbl((0,5.3,0),.5,'#ffe27a',.9)])
def bloomarch():
    """a small house between two flower beds"""
    o=bloom_(942,2.7,'#fff0d8',['#ffd23a','#ff9a4a','#ffffff'],14);return join(o+[orbl((0,4.2,0),.16)])
def root3():
    """a low long burrow with three windows"""
    o,zf=mound_(943,3.6,2.5,'#5a9a4a','#c9d86a')
    for a in(1.9,2.7,3.5,4.4): d=V(np.sin(a),0,np.cos(a));o.append(rootl([V(0,2.6,-.6)+d*.3,d*2.2+V(0,2.3,-.6),d*3.8+V(0,.8,-.6),d*4.6+V(0,-.4,-.6)],(.30,.12),14,8))
    for i in range(9): a=i*.698;d=V(np.cos(a),0,np.sin(a))*1.3;o+=[orb(d+V(0,2.35,-.6),.16,['#ff8ab8','#ffd23a','#8fd8ff'][i%3],8,e=.2)]
    return join(o+[orbl((1.0,2.1,zf+.1),.14)])
def mound_(sd,r,h,c0,c1):
    seed(sd);m=sculpt(union([ell((0,0,-.6),(r,h,r*.95)),ball((0,h*.35,r*.42),r*.42)],.7),(-r-1,-.5,-r-1.6),(r+1,h+1,r+1),.16,2600,'#ffffff',d=TURF)
    def pn(v,n,c): q=np.clip(n[:,1:2]*1.6+.1+fbm(v,.8,3,5)[:,None]*.6,0,1);return rgb('#7a5a40')*(1-q)+(rgb(c0)+(rgb(c1)-rgb(c0))*np.clip(.5+fbm(v,.35,3,8)[:,None],0,1))*q
    m.paint(pn);o=[m];zf=r*.42+r*.40;doorway(o,zf,0,'#c8784a');return o,zf
def root1():
    """a home under the roots: a green mound with a round door"""
    o,zf=mound_(907,3.9,2.9,'#3f8a3a','#7cc24a')
    for a in(2.2,2.9,3.6,4.3,1.5,4.9): d=V(np.sin(a),0,np.cos(a));o.append(rootl([V(0,3.0,-.6)+d*.3,d*2.4+V(0,2.6,-.6),d*4.2+V(0,.9,-.6),d*5.0+V(0,-.4,-.6)],(.34,.14),16,8))
    for s in(1,-1): o+=[disc(.30,(0,0,0),GLOW,.9).tf((s*1.35,1.25,zf-.18),rot('y',s*28)),hoop(.31,.07,BK[2],.0,z=True).tf((s*1.35,1.25,zf-.18),rot('y',s*28))]
    o+=[tube([(.6,2.7,-1.2),(.7,3.9,-1.2),(.65,4.3,-1.2)],[.24,.20,.24],9,BK[1],d=BARK),lathe([(.0,.05),(.30,.05),(.36,.5),(.0,.52)],12,BK[2],(2.1,0,zf-.2),d=PLANK),orbl((-1.1,2.35,zf+.1),.15)];tuft(o,(-1.9,.02,zf-.2),.6,8,.4);return join(o)
def root2():
    """the seed cellar: a wide burrow with shelves of glowing jars by the door"""
    o,zf=mound_(908,4.5,3.3,'#4f7a3a','#b8c25a')
    for i in range(8): a=1.0+i*.62;d=V(np.sin(a),0,np.cos(a));o.append(rootl([V(0,3.4,-.6)+d*.3,d*2.8+V(0,3.0,-.6),d*4.8+V(0,1.0,-.6),d*5.5+V(0,-.4,-.6)],(.36,.14),16,8))
    for s in(1,-1):
        o+=[box((s*2.0,y,zf+.35),(.85,.05,.26),.02,col=OAK[2],d=PLANK) for y in(.5,1.15,1.8)]+[tube([(s*2.0+x,-.1,zf+.35),(s*2.0+x,1.95,zf+.35)],.06,6,BK[0],d=BARK) for x in(-.8,.8)]
        for j,y in enumerate((.55,1.2)): o+=[lathe([(0,y),(.15,y),(.17,y+.24),(.09,y+.32),(0,y+.33)],11,[LIME,AMB,AQUA,'#ff9ac0'][(i+j)%4],(s*2.0-.58+i*.39,0,zf+.35),e=.4) for i in range(4)]
    o+=[orb((0,3.75,-.6),.55,'#c8a24a',12,(1,1.3,1),d=PLANK)]+[leaf((0,4.2,-.6),(np.cos(b),.4,np.sin(b)),1.2,.35,'#3f9a4a',LIME,(np.sin(b),0,-np.cos(b)),.1) for b in np.linspace(0,6.283,6,endpoint=False)];return join(o)
def bloom_(sd,r,wall,cols,n):
    seed(sd);o=[lathe([(r*.98,-.4),(r,.3),(r*.93,2.5),(r*.98,2.75)],28,wall,d=PLASTR),lathe([(0,2.72),(r*1.22,2.72),(r*1.26,2.95),(r*1.12,3.05),(0,3.12)],30,'#5a8f3a',d=TURF)];doorway(o,r*.96,0,'#3f7fa8')
    for a in(1.15,-1.15,2.2,-2.2): winr(o,r*.95,a,1.55)
    for i in range(n):
        a=i*2.4;q=r*1.08*np.sqrt((i+.5)/n);p=V(np.cos(a)*q,3.08,np.sin(a)*q);h=U(.45,.95);c=cols[i%len(cols)];o.append(tube([p,p+V(U(-.1,.1),h,U(-.1,.1))],.025,4,'#5f8f3a'));o.append(orb(p+V(0,h,0),.10,'#ffe27a',6,e=.3))
        for b in np.linspace(0,6.283,5,endpoint=False): o.append(leaf(p+V(0,h,0),(np.cos(b),.35,np.sin(b)),.34,.15,c,'#fff0e0',(np.sin(b),0,-np.cos(b)),.12,nu=3,nv=3))
    for i in range(14): a=i/14*6.283;d=V(np.cos(a),0,np.sin(a))*r*1.22;l=U(.5,1.2);o.append(leaf(d+V(0,2.95,0),(d[0]*.1,-1,d[2]*.1),l,.20,'#3f8f3a',LIME,(np.sin(a),0,-np.cos(a)),.0,nu=3,nv=4))
    return o
def bloom1(): 
    """a round house that wears a garden"""
    o=bloom_(909,3.2,'#f6e6c8',['#ff7aa8','#ffb85a','#b98af0'],22);o+=[orbl((0,4.6,0),.2),tube([(0,3.0,0),(0,4.5,0)],.05,6,BK[2],d=BARK)];return join(o)
def bloom2():
    """the flower house: a glassy dome of petals over a garden"""
    o=bloom_(910,3.5,'#ffe8dc',['#ffffff','#ff9ac0','#8fd8ff'],16)
    for i in range(10): a=i*.6283;d=V(np.cos(a),0,np.sin(a));o.append(tube(curve([d*3.6+V(0,3.0,0),d*3.3+V(0,4.7,0),d*1.9+V(0,6.0,0),V(0,6.4,0)],12),np.linspace(.10,.05,12),6,'#e0c07a' if i%2 else BK[2],d=BARK))
    for i in range(10): a=(i+.5)*.6283;o.append(leaf((np.cos(a)*.2,6.35,np.sin(a)*.2),(np.cos(a),-.25,np.sin(a)),2.3,.62,'#ff8ab8','#fff0d0',(np.sin(a),0,-np.cos(a)),.2,-.10,5,8))
    return join(o+[orbl((0,6.7,0),.28,'#ffd0f0',1.)])
def half_(sd,stone):
    """one half of the ring of the twins: seven metres high, leaning towards the other town. The open side is +x."""
    seed(sd);o=[lathe([(0,-.5),(1.7,-.5),(1.6,.35),(1.3,.55),(0,.6)],24,WARM[1],(-1.8,0,0),d=STONE)];A=np.linspace(-1.35,1.42,15);P=[V(-np.cos(a)*3.1+.4,3.9+np.sin(a)*3.4,0) for a in A]
    if stone:
        for i in range(14): c=(P[i]+P[i+1])/2;d=norm(P[i+1]-P[i]);o.append(box(c,(.42,.40,.36),.07,rot('z',np.degrees(np.arctan2(d[1],d[0]))),WARM[i%2],d=STONE))
        o+=[tube([p+V(0,0,s*.40) for p in P],.05,6,GOLD,m=1.) for s in(1,-1)]
    else:
        for k in range(4): b=k*1.571;o.append(tube([p+V(np.cos(b+i*.55)*.27,np.sin(b+i*.55)*.18,np.sin(b+i*.55)*.27) for i,p in enumerate(P)],np.linspace(.27,.15,15),8,BK[k%3],d=BARK))
        for i in range(2,14): o.append(leaf(P[i],(-np.cos(A[i])*.8,np.sin(A[i])+.4,(-1)**i*.7),.8,.24,'#2f8f4a',LIME,(0,0,1),.05,nu=3,nv=5))
    o+=[orbl(P[-1]+V(.35,0,0),.34,AQUA if stone else LIME,1.),gem(.9,.26,6,'#6ff2ff' if stone else '#c9f07a',.4,e=.6).tf((-1.8,.7,.9))];return join(o)
def twin_e(): return half_(911,True)
def twin_v(): return half_(912,False)
def h_meadow():
    """forest seeds in Elyndor: a patch of tall forest flowers"""
    seed(913);o=[]
    for i in range(26):
        a=i*2.4;q=2.7*np.sqrt((i+.5)/26);p=V(np.cos(a)*q,-.05,np.sin(a)*q);h=U(.7,1.7);c=['#ff7aa8','#8fd8ff','#ffd27a','#c9a0ff'][i%4];top=p+V(U(-.15,.15),h,U(-.15,.15));o+=[tube([p,(p+top)/2+V(.05,0,0),top],[.04,.03,.02],5,'#4f8f3a'),orb(top,.10,'#ffe27a',7,e=.4)]
        for b in np.linspace(0,6.283,6,endpoint=False): o.append(leaf(top,(np.cos(b),.5,np.sin(b)),.40,.16,c,'#fff6e8',(np.sin(b),0,-np.cos(b)),.18,nu=3,nv=4))
        o.append(leaf(p,(np.cos(a),1.2,np.sin(a)),h*.7,.15,'#3f8f3a',LIME,(np.sin(a),0,-np.cos(a)),nu=3,nv=4))
    return join(o)
def h_lamp(): 
    """glowing resin in a twig cage"""
    seed(914);o=[rootl([(0,-.3,0),(.05,1.3,0),(-.03,2.5,0)],(.12,.06),10,7),orb((-.03,2.86,0),.27,'#ffb84a',12,(1,1.25,1),e=1.)]
    for a in np.linspace(0,6.283,5,endpoint=False): d=V(np.cos(a),0,np.sin(a));o.append(tube(curve([V(-.03,2.45,0),V(-.03,2.75,0)+d*.33,V(-.03,3.05,0)+d*.27,V(-.03,3.3,0)],8),.03,5,BK[2],d=BARK))
    tuft(o,(0,.02,0),.3,5,.3);return join(o)
def h_arch():
    """an arch of living wood over the road"""
    seed(915);o=[]
    for s in(1,-1):
        for k in range(3): o.append(rootl([(s*(3.4+.25*k),-.5,(k-1)*.35),(s*3.3,1.8,(1-k)*.25),(s*2.5,3.9,(k-1)*.22),(s*.9,5.0,(1-k)*.2),(-s*.5,5.15+.12*k,0)],(.30,.12),18,8))
    for i in range(26): a=.25+i/25*2.64;o.append(leaf((np.cos(a)*3.25,.4+np.sin(a)*4.7,0),(np.cos(a)*.5,.5,(-1)**i*.8),U(.6,1.0),.24,'#3f9a4a' if i%3 else '#ff8ab8',LIME if i%3 else '#ffe8d0',(1,0,0),.06,nu=3,nv=5))
    return join(o+[tube([(0,5.0,0),(0,4.3,0)],.02,4,'#8fae5a'),orbl((0,4.1,0),.22)])
def lamp_(sd,c0,wisp):
    seed(sd);o=[rootl([(0,-.1,0),(0,.65,0),(-.12,1.15,0),(-.42,1.35,0)],(.07,.035),9,6),orb((-.44,1.12,0),.17,c0,10,(1,1.2,1),e=1.)]
    if wisp: o+=[leaf((-.44,1.32,0),(np.cos(b),-.9,np.sin(b)),.36,.12,MOSS[1],LIME,(np.sin(b),0,-np.cos(b)),.3,nu=3,nv=4) for b in np.linspace(0,6.283,5,endpoint=False)]
    else: o+=[lathe([(.02,1.40),(.20,1.30),(.22,1.27),(.05,1.33)],10,GOLD,(-.44,0,0),m=1.)]
    return join(o)
def k_lamp0(): return lamp_(916,'#ffc05a',False)
def k_lamp1(): return lamp_(917,'#8ff2d0',True)
def k_path0(): 
    seed(918);o=[]
    for i in range(7): a=i*2.4;q=.5*np.sqrt(i/7);p=V(np.cos(a)*q,0,np.sin(a)*q);h=U(.3,.55);o+=[tube([p,p+V(0,h,0)],.018,4,'#4f8f3a'),orb(p+V(0,h,0),.05,'#ffe27a',6,e=.4)]+[leaf(p+V(0,h,0),(np.cos(b),.4,np.sin(b)),.20,.09,['#ff8ab8','#ffffff','#ffc85a'][i%3],'#fff4e0',(np.sin(b),0,-np.cos(b)),.15,nu=3,nv=3) for b in np.linspace(0,6.283,5,endpoint=False)]
    return join(o)
def k_path1(): 
    seed(919);return join(sum([[stem([(x,-.05,z),(x,h*.6,z),(x,h,z)],r*.26)]+cap_(r,r*.7,c,'#ffe2f0',h,(x,z),glow=.8,n=10,dots='#ffffff')[:2] for x,z,h,r,c in((0,0,.42,.24,'#8a5fe0'),(.35,.15,.28,.17,'#5fa0f0'),(-.25,.28,.22,.14,'#e07ad0'))],[]))
def k_hail0():
    """a greeting bell on a bent root"""
    seed(920);return join([rootl([(0,-.4,0),(.1,1.6,0),(-.2,3.1,0),(-1.0,3.5,0),(-1.5,3.2,0)],(.20,.09),16,8),lathe([(0,2.95),(.10,2.95),(.22,2.75),(.27,2.35),(.42,2.12),(.36,2.12),(.0,2.6)],18,GOLD,(-1.5,0,0),m=1.),orb((-1.5,2.12,0),.09,'#8a6a2a',8,m=.8),tube([(-1.5,3.2,0),(-1.5,2.9,0)],.03,5,'#8fae5a'),tube([(-1.5,2.1,0),(-1.5,1.4,0)],.018,4,'#d9b98a',d=CLOTH)])
def k_hail1():
    """long ribbons of both towns"""
    seed(921);o=[rootl([(0,-.4,0),(.05,1.8,0),(0,3.9,0)],(.18,.07),12,8),hoop(.55,.05,BK[2],3.7)]
    for i in range(8): a=i*.785;c=['#2f63b4','#3f9a4a','#ffc85a','#ff8ab8'][i%4];o.append(sheet(lambda u,v,a=a:[np.sin(a)*(.55+.35*v+.08*np.sin(v*9+a))+(u-.5)*.20*np.cos(a),3.7-2.1*v,np.cos(a)*(.55+.35*v+.08*np.sin(v*9+a))-(u-.5)*.20*np.sin(a)],3,9,c,True,d=CLOTH))
    return join(o+[orbl((0,4.05,0),.16)])
SET={k:globals()[k] for k in 'leaftent campring guesttree council cdeck cdeckhut csummit cplank cstairs boardrim pot roothall bloomhall bloomarch root1 root2 root3 bloom1 bloom2 twin_e twin_v h_meadow h_lamp h_arch k_lamp0 k_lamp1 k_path0 k_path1 k_hail0 k_hail1'.split()+[f'fl{i}' for i in range(6)]+[f'b_{n}{l}' for n in('end','line','bend','tee','cross') for l in(0,1)]}
def make(k):
    np.random.seed(1)
    try: m=SET[k]()
    except Exception:
        import traceback;print('FAIL',k,traceback.format_exc()[-700:],flush=True);return None
    s=float(np.ptp(m.v,0).max());bake_ao(m,16 if s>5 else 18,min(2.0,max(.25,s*.25)),.75,-.02);m.ao=.30+.70*m.ao;return m
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    ks=sys.argv[1].split(',') if len(sys.argv)>1 else list(SET)
    with ProcessPoolExecutor(4) as ex: ms=dict(zip(ks,ex.map(make,ks)))
    for k,m in ms.items():
        if m is not None: print(k,len(m.f),m.v.min(0).round(1),m.v.max(0).round(1))
    if any(m is None for m in ms.values()): sys.exit(1)
    write_glb(OUT+'kin.glb',ms) if len(sys.argv)<2 else None
    if len(sys.argv)<2: print('kin',os.path.getsize(OUT+'kin.glb')//1024,'KB')
