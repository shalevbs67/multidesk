"""Goods of the shops: furniture for the house, things for the garden, bows of the smith, armour for a horse and archery targets.
usage: wares.py"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from crew import *
from crew import table_,jar,lampost_
from more import bush,flowers,rim,post,circ
LEAFS=['#5fae45','#4f9a3a','#79bf52','#8fd05a'];DARK='#3a2618'
# ---------------------------------------------------------------- the house
def dc_clock():
    o=[box((0,.16,0),(.30,.16,.20),.03,col=OAK[0],d=PLANK),box((0,1.05,0),(.22,.75,.15),.03,col=OAK[1],d=PLANK),box((0,2.05,0),(.30,.30,.19),.04,col=OAK[0],d=PLANK),gable(.32,.21,2.33,.26,OAK[1],1),box((0,1.05,.152),(.14,.58,.01),.01,col='#1d3a4a',e=.1)]
    o+=[lathe([(0,0),(.22,0),(.22,.02),(0,.025)],26,'#fff4dc',e=.25).tf((0,2.06,.19),rot('x',90)),rim(.225,.02,GOLD).tf((0,2.06,.20),rot('x',90))]+[box((np.sin(a)*.18,2.06+np.cos(a)*.18,.22),(.008,.018,.004),.002,rot('z',-np.degrees(a)),DARK) for a in np.arange(0,6.2,.5236)]+[beam((0,2.06,.225),(.07,2.15,.225),.009,[DARK]),beam((0,2.06,.225),(-.05,2.20,.225),.007,[DARK])]
    return join(o+[tube([(0,1.55,.17),(0,.85,.17)],.010,5,GOLD,m=.9),lathe([(0,0),(.09,0),(.09,.02),(0,.03)],18,GOLD,m=.95).tf((0,.80,.17),rot('x',90)),orb((0,2.64,0),.05,GOLD,10,m=1.)]+[box((s*.25,2.05,.2),(.03,.26,.02),.01,col=GOLD,m=.8) for s in(1,-1)])
def dc_mirror():
    A=np.linspace(0,6.283,34,endpoint=False);P=[(np.cos(a)*.46,1.12+np.sin(a)*.86,0) for a in A];G=lathe([(1.,0),(0,0)],34,'#bfe4f2',e=.22);G=G.tf((0,1.12,.01),rot('x',90)@np.diag([.45,1,.85]))
    return join([G,tube(P,.05,8,GOLD,closed=True,m=.9)]+[box((0,.10,0),(.42,.05,.22),.03,col=OAK[0],d=WOOD)]+[beam((s*.40,.12,0),(s*.52,1.3,0),.035,OAK) for s in(1,-1)]+[orb((s*.52,1.33,0),.05,GOLD,8,m=1.) for s in(1,-1)]+[gem(.16,.07,6,'#8fe4ff',.5,e=.8).tf((0,2.0,.03))]+[blob((np.cos(a)*.52,1.12+np.sin(a)*.94,.02),.05,pick(LEAFS),(1,1.4,.6)) for a in np.arange(3.6,5.9,.22)])
def dc_tea():
    seed(2001);o=[lathe([(0,0),(.30,0),(.12,.08),(.10,.34),(.62,.38),(.62,.43),(0,.43)],24,OAK[2],d=WOOD),lathe([(.0,.435),(.50,.435),(.56,.36)],24,'#f6e6c4',d=CLOTH)]
    o+=[lathe([(0,0),(.09,0),(.13,.07),(.09,.15),(.03,.17),(0,.19)],14,'#2f7fc0',(0,.44,0)),tube(curve([(.11,.52,0),(.19,.55,0),(.22,.62,0)],7),np.linspace(.022,.012,7),6,'#2f7fc0'),tube(curve([(-.11,.58,0),(-.21,.56,0),(-.12,.49,0)],8),.012,5,GOLD,m=.9)]
    for a in(.6,2.4,4.4): x,z=np.cos(a)*.36,np.sin(a)*.36;o+=[lathe([(0,0),(.07,0),(.08,.01),(0,.012)],12,'#fff4e0',(x,.44,z)),lathe([(0,.01),(.03,.01),(.045,.07),(.035,.07),(0,.03)],12,'#8fd0ff',(x,.44,z))]
    for i,a in enumerate((0.,1.57,3.14,4.71)): c=['#d8506a','#3f8a6a','#f2b04a','#6a5ac8'][i];x,z=np.cos(a)*1.0,np.sin(a)*1.0;o+=[blob((x,.13,z),.30,c,(1,.42,1),d=CLOTH),orb((x,.25,z),.03,GOLD,8,m=.9)]
    return join(o)
def dc_books():
    seed(2002);o=[box((0,1.15,-.17),(.95,1.15,.03),.01,col=OAK[0],d=PLANK)]+[box((s*.95,1.15,0),(.04,1.15,.20),.01,col=OAK[1],d=PLANK) for s in(1,-1)]+[box((0,y,0),(.95,.03,.20),.01,col=OAK[1],d=PLANK) for y in(.05,.60,1.15,1.70,2.28)]+[box((0,2.38,0),(1.04,.06,.24),.02,col=OAK[0],d=PLANK)]
    for y in(.08,.63,1.18,1.73):
        x=-.88
        while x<.80:
            if U()<.10: o+=jar((x+.09,y,0),.07,.24,pick(['#ff7fbd','#8fe4ff','#ffd45e']),.4);x+=.22;continue
            w=U(.025,.055);h=U(.30,.44);o+=[box((x+w,y+h/2,.01),(w*.92,h/2,.13),.008,rot('z',U(-3,3)),(pick(['#a8323a','#2f63b4','#3f8a5a','#d8a23a','#6a4aa8','#e8dcc0'])),d=LEATHER_),box((x+w,y+h*.75,.142),(w*.93,.012,.004),.002,None,GOLD,m=.8)];x+=2*w+.006
    return join(o)
def dc_easel():
    P=lambda u,v:[(u-.5)*1.05,1.12+(v-.5)*.78,.10+.10*(.5-v)];m=sheet(P,31,23,'#ffffff',True);x,y=m.v[:,0]*1.9,(m.v[:,1]-1.12)*2.5;sky=np.clip((y+.2)/1.1,0,1)[:,None];c=rgb('#ffd9a0')*(1-sky)+rgb('#5a9fe0')*sky;h1=y<.05+.35*np.exp(-((x+.35)**2)*7)-.05;h2=y<-.25+.10*np.sin(x*4);sea=y<-.60;c=np.where(h1[:,None],rgb('#7a6fb0'),c);c=np.where(h2[:,None],rgb('#4f9a4a'),c);c=np.where(sea[:,None],rgb('#3fa8d8'),c);sun=((x-.5)**2+(y-.45)**2<.025);c=np.where(sun[:,None],rgb('#fff2b0'),c);m.c=c
    return join([m,box((0,1.12,.085),(.56,.42,.012),.005,rot('x',-7),OAK[2],d=PLANK)]+[beam((s*.55,0,.32),(s*.08,1.95,-.04),.028,OAK) for s in(1,-1)]+[beam((0,0,-.55),(0,1.8,-.04),.028,OAK),beam((-.48,.68,.20),(.48,.68,.20),.032,OAK)]+[lathe([(0,0),(.17,0),(.17,.02),(0,.02)],14,OAK[1],(.62,.62,.2),d=WOOD)]+[orb((.62+np.cos(a)*.11,.65,.2+np.sin(a)*.11),.028,c,7) for a,c in zip(np.arange(0,6,1.),['#e2453c','#ffd23f','#3f7fe0','#58b06a','#b06cff','#ffffff'])])
def dc_stove():
    seed(2003);o=[box((0,.10,0),(.52,.10,.40),.03,col='#d8c8a8',d=STONE)];
    for r in range(6):
        for i in range(4): o.append(box((-.345+.23*i,.34+.24*r,.34),(.108,.112,.02),.012,col=['#2f8a9a','#f2ead8'][(r+i)%2]))
        for s in(1,-1):
            for i in range(3): o.append(box((s*.46,.34+.24*r,-.22+.23*i),(.02,.112,.108),.012,col=['#2f8a9a','#f2ead8'][(r+i)%2]))
    o+=[box((0,.95,0),(.46,.75,.33),.02,col='#c9b890',d=PLASTR),box((0,1.74,0),(.54,.06,.42),.03,col='#d8c8a8',d=STONE),lathe([(0,0),(.26,0),(.20,.24),(.10,.36),(.10,1.3),(0,1.3)],16,'#2f8a9a',(0,1.8,-.05))]
    return join(o+[box((0,.55,.372),(.17,.15,.012),.02,col=DARK,m=.6),blob((0,.52,.375),.10,'#ff9a3a',(1.2,1,.2),e=1.),hoop(.20,.018,GOLD,0).tf((0,.55,.385),rot('x',90))]+[tube([(.3+.05*i,.04+.06*(i%2),.5),(.75+.05*i,.05+.06*(i%2),.55)],.04,7,OAK[1],d=BARK) for i in range(4)])
def dc_screen():
    seed(2004);o=[]
    for i in range(4):
        P=[box((0,1.0,0),(.40,.95,.015),.01,col=['#f6e2c0','#f0d8c8'][i%2],d=CLOTH)]+[box((s*.41,1.0,0),(.028,1.0,.028),.01,col=OAK[0],d=WOOD) for s in(1,-1)]+[box((0,y,0),(.42,.028,.026),.01,col=OAK[0],d=WOOD) for y in(.05,1.97)]
        P+=[tube(curve([(-.25+.1*i,.1,.02),(0,.7,.02),(-.12,1.2,.02),(.10,1.7,.02)],12),.014,5,'#6d4b34')]+[blob((U(-.30,.30),U(.5,1.8),.022),U(.035,.07),pick(['#ff8fb0','#ffc2dc','#5a9fe0','#79bf52']),(1,1,.25)) for _ in range(16)]
        o+=[m.tf((-1.13+.75*i,0,.10*(i%2)),rot('y',18 if i%2 else -18)) for m in P]
    return join(o)
def dc_model():
    """the great ship in small, on its stand"""
    s=s_great();s=s.tf((0,.98,0),rot('y',90),.075);return join([s,box((0,.42,0),(.48,.42,.20),.03,col=OAK[0],d=PLANK),box((0,.86,0),(.62,.03,.26),.02,col=OAK[1],d=PLANK)]+[box((x,.90,0),(.03,.05,.14),.01,col=GOLD,m=.9) for x in(-.3,.3)]+[box((0,.45,.205),(.20,.05,.006),.004,None,GOLD,m=.9)])
# ---------------------------------------------------------------- the garden
def gd_fountain():
    o=[lathe([(0,0),(1.25,0),(1.32,.42),(1.12,.44),(1.05,.16),(0,.14)],26,WARM[2],d=STONE),lathe([(1.1,.34),(0,.34)],26,'#4fc0f0',e=.25),lathe([(0,.1),(.24,.1),(.13,.4),(.15,.95),(.62,1.14),(.58,1.20),(0,1.12)],22,WARM[1],d=STONE),lathe([(.56,1.17),(0,1.17)],22,'#5fd0ff',e=.3),lathe([(0,1.1),(.10,1.1),(.07,1.5),(.26,1.62),(0,1.62)],16,WARM[1],d=STONE)]
    for k,(r0,y0,r1,y1) in enumerate(((.58,1.17,.84,.36),(.24,1.62,.42,1.18))): o+=[tube(curve([(np.cos(a)*r0,y0,np.sin(a)*r0),(np.cos(a)*(r0+.15),y0-.05,np.sin(a)*(r0+.15)),(np.cos(a)*r1,y1,np.sin(a)*r1)],7),.022,5,'#bfeaff',e=.55) for a in np.arange(0,6.2,.785)]
    return join(o+[orb((0,1.74,0),.12,'#8fe4ff',12,e=.9)]+sum([bush((np.cos(a)*1.5,.08,np.sin(a)*1.5),.20,3)+flowers((np.cos(a)*1.5,.2,np.sin(a)*1.5),.2,8) for a in np.arange(.4,6.2,1.57)],[]))
def gd_bench():
    o=[tube(curve([(s*.85,0,.25),(s*.85,.42,.22),(s*.92,.66,.26),(s*.85,.68,-.1),(s*.85,1.0,-.28)],14),.032,7,'#e8f0ea',m=.4) for s in(1,-1)]+[box((0,.45,.22-.12*i),(.88,.022,.05),.01,col=OAK[2],d=PLANK) for i in range(4)]+[box((0,.62+.13*i,-.20-.03*i),(.86,.05,.018),.01,rot('x',-14),OAK[2],d=PLANK) for i in range(3)]
    return join(o+[blob((-.5,.56,.02),.20,'#d8506a',(1,.75,.5),d=CLOTH),blob((.42,.56,.02),.20,'#5a9fe0',(1,.75,.5),d=CLOTH)])
def gd_swing():
    seed(2005);o=[beam((s*1.35,0,z),(s*1.15,2.45,0),.07,OAK) for s in(1,-1) for z in(-.75,.75)]+[beam((-1.35,2.45,0),(1.35,2.45,0),.08,OAK)]+[tube([(s*.62,2.4,0),(s*.62,.62,.02)],.016,5,ROPE) for s in(1,-1)]+[box((0,.60,.04),(.70,.03,.24),.02,col=OAK[2],d=PLANK),box((0,.92,-.20),(.70,.22,.025),.02,rot('x',-10),OAK[2],d=PLANK)]
    for s in(1,-1): o+=[blob((s*(1.33-.18*t)+U(-.06,.06),2.35*t,-.70*(1-t)+U(-.06,.06)),U(.07,.13),pick(LEAFS+['#ff9fc4','#ffffff'])) for t in np.linspace(.05,1,14)]
    o+=[blob((x,2.5+U(-.05,.08),U(-.1,.1)),U(.09,.15),pick(LEAFS+['#ff9fc4','#ffc2dc'])) for x in np.linspace(-1.3,1.3,18)];return join(o+[blob((.36,.72,-.05),.17,'#ffd45e',(1,.8,.5),d=CLOTH)])
def gd_arch():
    seed(2006);A=np.linspace(0,np.pi,15);P=lambda a,z:(np.cos(a)*1.0,1.35+np.sin(a)*1.05,z);o=[tube([(1.0*s,0,z),(1.0*s,1.35,z)],.035,6,'#f2f6f2') for s in(1,-1) for z in(-.28,.28)]+[tube([P(a,z) for a in A],.035,6,'#f2f6f2') for z in(-.28,.28)]+[tube([(1.0*s,y,-.28),(1.0*s,y,.28)],.022,5,'#f2f6f2') for s in(1,-1) for y in(.3,.65,1.0,1.35)]+[tube([P(a,-.28),P(a,.28)],.022,5,'#f2f6f2') for a in A[1:-1:2]]
    for i in range(95): t=U(0,1);s=1 if i%2 else -1;q=(s*1.0,t*3.1,0) if t<.43 else P(np.pi/2-s*(1-(t-.43)/.57)*np.pi/2,0);o.append(blob((q[0]+U(-.10,.10),q[1]+U(-.08,.08),U(-.34,.34)),U(.05,.13),pick(LEAFS+['#ff5a78','#ff9fc4','#ffffff'])))
    return join(o)
def gd_lamp(): return join([rock_(2007,(.34,.16,.30),120,.5,False,.05).tf((0,.08,0)),lathe([(0,.15),(.16,.15),(.12,.25),(.10,.62),(.30,.70),(.30,.76),(0,.76)],10,WARM[2],d=STONE)]+[box((s*.17,.92,t*.17),(.035,.16,.035),.01,col=WARM[1],d=STONE) for s in(1,-1) for t in(1,-1)]+[orb((0,.92,0),.13,'#ffc561',12,e=1.),lathe([(0,1.06),(.42,1.08),(.44,1.14),(.16,1.28),(.07,1.32),(.09,1.40),(0,1.44)],10,WARM[1],d=STONE)]+bush((.32,.05,.2),.14,3))
def gd_dragon():
    """stone dragon curled around its own tail"""
    B='#c9c2b4';A=np.linspace(-.5,5.1,26);P=[(np.cos(a)*(.62-.012*i),.36+.10*np.sin(a),np.sin(a)*(.52-.01*i)) for i,a in enumerate(A)];r=.07+.17*np.sin(np.linspace(.12,2.7,26))**.8
    o=[lathe([(0,0),(1.0,0),(1.02,.10),(.92,.17),(0,.17)],18,WARM[1],d=STONE),tube(P,r,10,B,d=STONE),tube(curve([P[-3],V(.36,.62,-.62),V(.10,1.02,-.42),V(.04,1.12,-.02)],12),np.linspace(.17,.12,12),9,B,d=STONE),sculpt(union([ell((.04,1.16,.08),(.15,.13,.19)),ell((.04,1.10,.30),(.09,.07,.15))],.08),(-.25,.9,-.25),(.35,1.4,.55),.03,600,B)]
    o+=[tube(curve([(.04+s*.09,1.25,.02),(.04+s*.16,1.40,-.12),(.04+s*.15,1.45,-.28)],7),np.linspace(.04,.01,7),6,B,d=STONE) for s in(1,-1)]+[orb((.04+s*.105,1.18,.18),.022,'#8fe4ff',7,e=.9) for s in(1,-1)]+[sheet(lambda u,v,s=s:[s*(.15+.95*u),.62+.75*u*(1-.3*u)-.55*v*(1-u*.6),-.25-.35*u-.30*v],8,6,B,True,d=STONE) for s in(1,-1)]
    return join(o+[blob((np.cos(a)*.95,.15,np.sin(a)*.95),.08,'#6fa84f',(1.4,.5,1)) for a in np.arange(0,6,.9)])
def gd_birdbath():
    o=[lathe([(0,0),(.30,0),(.24,.08),(.10,.18),(.09,.72),(.18,.82),(.52,.92),(.50,.98),(.42,.92),(0,.88)],22,WARM[2],d=STONE),lathe([(.46,.95),(0,.95)],22,'#5fd0ff',e=.3)]
    for x,z,c,a in((.38,.12,'#5a9fe0',200),(-.30,.28,'#ff8f6b',40)): o+=[m.tf((x,1.06,z),rot('y',a)) for m in[blob((0,0,0),.09,c,(.8,.85,1.2)),orb((0,.09,.07),.055,c,9),gem(.05,.018,5,'#ffb347',.6).tf((0,.09,.12),rot('x',90)),box((0,.01,-.14),(.03,.008,.07),.004,rot('x',15),c),orb((.03,.11,.11),.010,DARK,5),orb((-.03,.11,.11),.010,DARK,5)]]
    return join(o+flowers((0,.05,0),.42,20))
def gd_parasol():
    seed(2008);o=[lathe([(0,0),(.32,0),(.28,.06),(.05,.10),(.045,2.5),(0,2.52)],14,OAK[1],d=WOOD),lathe([(.0,.70),(.66,.70),(.66,.75),(.0,.75)],24,OAK[2],d=PLANK)]+[orb((0,2.58,0),.05,GOLD,8,m=1.)]
    a=sheet(lambda u,v:(lambda t,r:[np.cos(t)*r,2.52-.42*v**1.3-.05*abs(np.sin(t*4))*v,np.sin(t)*r])(u*6.2832,.05+1.45*v),33,7,'#fff1d6',True,d=CLOTH);k=(np.floor((np.arctan2(a.v[:,2],a.v[:,0])+3.1416)/.7854)%2)[:,None];a.c=rgb('#fff1d6')*(1-k)+rgb('#e8733a')*k;o.append(a)
    for t in(.5,2.6,4.7): x,z=np.cos(t)*1.05,np.sin(t)*1.05;o+=[lathe([(0,0),(.17,0),(.13,.05),(.05,.08),(.05,.38),(.21,.42),(.20,.47),(0,.48)],14,'#5a9fe0',(x,0,z),d=WOOD)]
    return join(o+[lathe([(0,0),(.12,0),(.17,.05),(.14,.05),(0,.02)],14,TEAL,(.28,.75,.15)),*[orb((.28+U(-.07,.07),.83,.15+U(-.07,.07)),.045,pick(['#ff5a4a','#ffd23f','#8fd05a']),8) for _ in range(6)],*jar((-.25,.75,-.1),.07,.26,'#ffb347',.3)])
def gd_pinwheel():
    o=[tube([(0,0,0),(0,1.55,0)],.03,7,'#f2f6f2',d=WOOD),orb((0,1.55,.10),.05,GOLD,9,m=1.)];C=['#ff5a78','#ffd23f','#58b06a','#3f9fe0','#b06cff','#ff8f3a']
    for i in range(6): a=i*np.pi/3;R_=rot('z',np.degrees(a));o.append(sheet(lambda u,v:[.05+.52*u,.26*v*np.sin(np.pi*min(1,u*1.1+.05))**.8,.07+.13*v*u],8,5,C[i],True).tf((0,1.55,0),R_))
    return join(o+flowers((0,.05,0),.28,14)+bush((0,.03,0),.18,4))
def gd_tub():
    seed(2009);o=[lathe([(0,0),(.44,0),(.55,.44),(.49,.44),(.45,.34),(0,.34)],18,OAK[1],d=PLANK),hoop(.475,.022,STEEL,.12),hoop(.535,.022,STEEL,.35)];return join(o+bush((0,.46,0),.44,9)+flowers((0,.66,0),.46,34)+[tube(curve([(0,.4,0),(.02,.9,0),(U(-.1,.1),1.35,0)],6),.02,5,'#4f8a3a')]+[blob((U(-.16,.16),U(1.0,1.5),U(-.16,.16)),.09,pick(['#ff7fbd','#ffc2e2','#ffffff'])) for _ in range(14)])
def gd_pond():
    seed(2010);o=[lathe([(1.35,.05),(0,.05)],26,'#3fb8e0',e=.2)]+[rock_(2020+i,(U(.18,.30),U(.12,.2),U(.18,.28)),70,.6,False,.06).tf((np.cos(a)*1.42,.05,np.sin(a)*1.42),rot('y',i*40)) for i,a in enumerate(np.linspace(0,6.283,17,endpoint=False))]
    for x,z,r in((.4,.5,.26),(-.5,.2,.22),(.1,-.6,.24),(-.3,-.35,.16)): o+=[lathe([(r,.07),(0,.075)],13,'#5fae45',(x,0,z))]+([blob((x+np.cos(a)*.07,.13,z+np.sin(a)*.07),.06,'#ffb8dc',(.7,1.4,.7),w=.05) for a in np.arange(0,6.2,1.05)]+[orb((x,.15,z),.035,'#ffd45e',7,e=.3)] if r>.21 else [])
    for x,z,a in((.7,-.2,40),(-.8,-.6,200)): o+=[m.tf((x,.07,z),rot('y',a)) for m in[blob((0,0,0),.12,'#ff8a3a',(.5,.35,1.2)),sheet(lambda u,v:[(u-.5)*.14,.01,-.12-.10*v],3,3,'#ffb98a',True)]]
    return join(o+[tube([(1.15+U(-.12,.12),0,-.9+U(-.12,.12)),(1.2+U(-.2,.2),U(.7,1.1),-.95+U(-.2,.2))],.014,4,'#4f8a3a',w=.3) for _ in range(9)]+[blob((1.18+U(-.15,.15),U(.75,1.0),-.93+U(-.15,.15)),.045,'#7a4a2a',(.7,2.2,.7),w=.3) for _ in range(5)])
def gd_topiary():
    """a hedge clipped into a horse"""
    seed(2011);G=lambda p,r,s=(1,1,1):blob(p,r,pick(LEAFS),s,w=.05);o=[box((0,.20,0),(.95,.20,.42),.05,col=TERRA,d=STONE)]
    o+=[G((x*.62,1.18+.06*np.cos(x*3),0),.34,(1.1,1,.95)) for x in np.linspace(-1,1,6)]+[G((.62+.34*t,1.35+.75*t,0),.24-.05*t) for t in np.linspace(0,1,5)]+[G((1.12+.16*t,2.08-.12*t,0),.16-.03*t) for t in(0,1,2)]+[G((x,.42+.18*k,s*.18),.115) for x in(-.55,.55) for s in(1,-1) for k in range(4)]+[G((-.78-.10*t,1.25-.18*t,0),.13) for t in range(4)]+[G((.95,2.28,s*.07),.055,(1,1.8,1)) for s in(1,-1)]
    return join(o+[blob((U(-.6,.6),U(1.0,1.5),pick2(.32)),.045,'#ffffff',e=.1) for _ in range(12)])
def pick2(a): return a if U()<.5 else -a
# ---------------------------------------------------------------- bows: limbs along y, the arrow flies to +z
def bow(L,k,w,col,tip,e=0,horn=False):
    f=lambda t:(0,t*L,.10-k*abs(t)**1.7+(.16*max(0,abs(t)-.72)/.28 if horn else 0));T=np.linspace(-1,1,27);r=[w*(1.15-.75*abs(t)) for t in T];o=[tube([f(t) for t in T],np.array(r),8,col,d=WOOD),tube([(0,s*(.03+.075*0),.10) if False else (0,y,.10) for s in(1,) for y in(-.075,.075)],w*1.45,10,'#5a3420',d=LEATHER_)]
    a,b=V(*f(-1)),V(*f(1));o+=[tube([a,b],.0045,4,'#fff6e0',e=.3)]+[hoop(w*1.3,.007,GOLD,0).tf((0,s*.095,.10)) for s in(1,-1)]+[orb(p,w*.62,tip,8,e=e) for p in(a,b)]+[hoop(w*.95,.006,GOLD,0).tf(f(s*.55),rot('x',-s*30)) for s in(1,-1)];return o,f
def bow_ash(): return join(bow(.72,.24,.020,'#a8763c',GOLD)[0])
def bow_ember(): o,f=bow(.78,.26,.022,'#4a2320','#ff7a2e',1.,True);return join(o+[gem(.10,.018,5,'#ff8a3a',.4,e=.9).tf(f(t),rot('x',90)) for t in(-.7,-.45,.45,.7)])
def bow_tide(): o,f=bow(.80,.28,.022,'#3f8a9a','#8ff0ff',1.,True);return join(o+[orb((0,f(t)[1],f(t)[2]+.02),.016,'#f4fbff',7,e=.4) for t in(-.8,-.6,-.4,.4,.6,.8)])
def bow_horse():
    """short war bow with strong recurved horns, made for the saddle"""
    o,f=bow(.56,.30,.027,'#6b3a24',GOLD,0,True);return join(o+[tube([V(*f(t))+V(0,0,.012) for t in np.linspace(s*.2,s*.95,9)],.012,6,'#e8d8b0') for s in(1,-1)]+[gem(.05,.02,6,'#ff5a68',.5,e=.7).tf((0,.0,.135),rot('x',90))]+[tube([(0,s*.13,.11),(0,s*.13,.02)],.006,4,RED) for s in(1,-1)])
def bow_star():
    o,f=bow(.82,.27,.021,'#cfd8f0','#cfe2ff',1.,True);return join(o+[star_((0,.12*s,.13),.035,'#fff6c8',1.) for s in(1,-1)]+[gem(.12,.014,4,'#cfe2ff',.5,e=1.).tf(f(t),rot('x',90+40*np.sign(t))) for t in(-.85,-.65,.65,.85)])
def arrow(): return join([tube([(0,0,-.38),(0,0,.36)],.009,5,'#d8b078'),gem(.10,.024,4,STEEL,.7,m=.9).tf((0,0,.36),rot('x',90))]+[sheet(lambda u,v,a=a:[np.cos(a)*.045*v,np.sin(a)*.045*v,-.38+.13*u-.04*v*(1-u)],3,3,'#ff6a5a',True) for a in(0,2.09,4.19)])
def hammer_war(): return join([handle(-.45,.62,.022),box((0,.62,0),(.085,.10,.17),.02,col=STEEL,m=.85),box((0,.62,0),(.095,.035,.185),.01,col=GOLD,m=.9),gem(.07,.045,6,'#8fe4ff',.5,e=.8).tf((0,.72,0)),hoop(.026,.008,GOLD,-.42),hoop(.026,.008,GOLD,.45)])
# ---------------------------------------------------------------- horse armour, in the horse's own space: neck at (0,1.55,.62), forehead (0,1.93,1.05)
def hb_steel(c='#b9c4d4',g=GOLD): 
    o=[sheet(lambda u,v:(lambda a:[np.sin(a)*(.30+.04*v),1.18-.46*v+.05*np.cos(a),.62+.20*np.cos(a)-.06*v])((u-.5)*2.5),15,8,c,True,m=.8)]+[tube([(np.sin(a)*(.30+.04*v),1.18-.46*v+.05*np.cos(a),.63+.20*np.cos(a)-.06*v) for a in np.linspace(-1.25,1.25,15)],.018,6,g,m=.9) for v in(0,1)]
    return join(o+[gem(.10,.05,6,'#5fc8ff',.5,e=.8).tf((0,1.02,.86),rot('x',80))]+[orb((np.sin(a)*.34,.80,.60+.20*np.cos(a)),.022,g,7,m=.9) for a in np.linspace(-1.1,1.1,7)])
def hb_royal():
    m=hb_steel('#d9a23c','#fff0c0');c=stripes(cloth_(lambda u,v:(lambda a:[np.sin(a)*(.36+.05*v),.78-.34*v-.05*abs(np.sin(u*np.pi*5))*v,.56+.20*np.cos(a)])((u-.5)*2.6),25,7,'#2f3f9a'),0,.12,'#2f3f9a','#a8323a');c.w=np.zeros(len(c.v));return join([m,c])
def butt():
    """a straw target on a stand"""
    o=[lathe([(0,-.10),(.62,-.10),(.66,0),(.62,.10),(0,.10)],24,'#e2bd6a',d=CLOTH).tf((0,1.45,0),rot('x',78))]
    for r,c,k in((.56,'#f6f2e6',0),(.43,'#3f7fe0',1),(.29,'#e2453c',2),(.14,'#ffd23f',3)): o.append(lathe([(r,.103+.004*k),(0,.105+.004*k)],24,c,e=.08).tf((0,1.45,0),rot('x',78)))
    return join(o+[beam((s*.62,0,.12),(s*.16,2.2,-.18),.045,OAK) for s in(1,-1)]+[beam((0,0,-.85),(0,2.0,-.2),.04,OAK),beam((-.55,.78,.05),(.55,.78,.05),.045,OAK)]+flowers((.5,.05,.2),.2,6))
SET={k:v for k,v in list(globals().items()) if callable(v) and getattr(v,'__module__','')==__name__ and (k[:3] in('dc_','gd_','hb_') or k in('bow_ash','bow_ember','bow_tide','bow_horse','bow_star','hammer_war','arrow','butt'))}
def make(k):
    np.random.seed(1);seed(2000)
    try: m=SET[k]()
    except Exception:
        import traceback;print('FAIL',k,traceback.format_exc()[-600:],flush=True);return None
    if k[:3] in('dc_','gd_') or k=='butt': bake_ao(m,18,min(1.4,max(.2,float(np.ptp(m.v,0).max())*.3)),.75,-.02);m.ao=.30+.70*m.ao
    return m
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(3) as ex: ms=dict(zip(SET,ex.map(make,SET)))
    if any(m is None for m in ms.values()): sys.exit(1)
    H=lambda k:k+'@hand' if k[:4]=='bow_' or k=='hammer_war' else k;write_glb(OUT+'wares.glb',{H(k):m for k,m in ms.items()});print('wares',os.path.getsize(OUT+'wares.glb')//1024,'KB')
