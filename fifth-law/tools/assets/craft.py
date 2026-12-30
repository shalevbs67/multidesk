"""Everything the founder can place by hand, and the furniture of the home yard. One unit is one metre; floors and walls fit a two metre module, a storey is 2.5 m.
Every piece stands on y=0 and faces +z. usage: craft.py [name,name]"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from more import *
from frontier import cloth_,orb,sway
RP='#c9a46a';SL='#6f8fb8';LINEN='#f4ead2'
def tintm(m,c): m.c=m.c*rgb(c)*1.15;return m
def fz(c,r,n,sz): return [q.tf((0,0,c[2]*(1-sz)),None,(1,1,sz)) for q in flowers(c,r,n)]
def pl(c,h,ax=0,**k): return box(c,h,.025,col=pick(OAK),d=PLANK,**k)
def fr(w,h,z=0,t=.09): return [box((s*(w-t),h/2,z),(t,h/2,t*1.15),.025,col=pick(OAK),d=WOOD) for s in(1,-1)]+[box((0,y,z),(w,t*.9,t*1.1),.025,col=pick(OAK),d=WOOD) for y in(t*.9,h-t*.9)]
def skin(x0,x1,y0,y1,t=.09,col=CREAM,f=PLASTR): return wall(((x0+x1)/2,(y0+y1)/2,0),((x1-x0)/2,(y1-y0)/2,t),col,f)
# ---------------------------------------------------------------- blocks
def b_stone(): return wall((0,.5,0),(.5,.5,.5),WARM[0],MASON,.045)
def b_half(): return wall((0,.25,0),(.5,.25,.5),WARM[2],MASON,.04)
def b_wood():
    seed(1101);return join([box((0,.5,0),(.46,.46,.46),.02,col=OAK[2],d=PLANK)]+[box((s*.45,.5,t*.45),(.05,.5,.05),.02,col=OAK[0],d=WOOD) for s in(1,-1) for t in(1,-1)]+[box((0,y,t*.45),(.45,.05,.05),.02,col=OAK[0],d=WOOD) for y in(.05,.95) for t in(1,-1)]+[box((t*.45,y,0),(.05,.05,.45),.02,col=OAK[0],d=WOOD) for y in(.05,.95) for t in(1,-1)])
def b_round(): return join([lathe([(0,0),(.5,0),(.5,.06),(.47,.10),(.47,.90),(.5,.94),(.5,1.),(0,1.)],20,WARM[0],d=MASON)])
def b_glass(): return join([box((0,.5,0),(.44,.44,.44),.05,col='#bfe6f2',e=.30,m=.15)]+[box((s*.45,.5,t*.45),(.045,.5,.045),.02,col=GOLD,m=.85) for s in(1,-1) for t in(1,-1)]+[box((0,y,t*.45),(.45,.045,.045),.02,col=GOLD,m=.85) for y in(.045,.955) for t in(1,-1)]+[box((t*.45,y,0),(.045,.045,.45),.02,col=GOLD,m=.85) for y in(.045,.955) for t in(1,-1)])
def b_pillar():
    return join([lathe([(0,0),(.30,0),(.30,.14),(.24,.20),(.19,.28),(.17,1.2),(.18,2.16),(.24,2.26),(.30,2.32),(.30,2.5),(0,2.5)],18,WARM[2],d=STONE),hoop(.20,.022,GOLD,.28),hoop(.20,.022,GOLD,2.20)])
def b_post(): seed(1102);return join([box((0,1.25,0),(.11,1.25,.11),.03,col=OAK[1],d=WOOD),box((0,.10,0),(.16,.10,.16),.03,col=WARM[1],d=STONE),box((0,2.42,0),(.15,.08,.15),.03,col=OAK[2],d=WOOD)])
def b_beam(): seed(1103);return join([box((0,.12,0),(1.0,.12,.12),.03,col=OAK[1],d=WOOD)]+[box((s*.92,.12,0),(.05,.14,.14),.015,col=GOLD,m=.7) for s in(1,-1)])
# ---------------------------------------------------------------- walls, two metres wide
def w_plain(): seed(1110);return join([skin(-1,1,0,2.5)]+fr(1,2.5))
def w_stone(): return join([wall((0,1.25,0),(1,1.25,.16),WARM[0],MASON,.03),box((0,.12,0),(1,.12,.21),.03,col=WARM[1],d=STONE),box((0,2.42,0),(1,.08,.20),.03,col=WARM[2],d=STONE)])
def w_timber(): seed(1111);return join([skin(-1,1,0,2.5)]+fr(1,2.5)+[beam((-.85,.2,.02),(.85,2.3,.02),.075,OAK),beam((-.85,1.25,.03),(.85,1.25,.03),.07,OAK)])
def w_low(): seed(1112);return join([wall((0,.45,0),(1,.45,.15),WARM[0],MASON,.03),box((0,.95,0),(1,.06,.20),.03,col=WARM[2],d=STONE)])
def opening(w,y0,y1): return [skin(-1,-w,0,2.5),skin(w,1,0,2.5)]+([skin(-w,w,0,y0)] if y0>0 else [])+[skin(-w,w,y1,2.5)]
def pane(w,y0,y1):
    o=[box((0,(y0+y1)/2,0),(w,(y1-y0)/2,.02),.005,col='#ffd98a',e=.55)]
    for s in(1,-1): o+=[box((s*w,(y0+y1)/2,0),(.05,(y1-y0)/2+.05,.13),.02,col=pick(OAK),d=WOOD)]
    o+=[box((0,y,0),(w+.05,.05,.13),.02,col=pick(OAK),d=WOOD) for y in(y0,y1)]+[box((0,(y0+y1)/2,0),(.025,(y1-y0)/2,.05),.01,col=OAK[0],d=WOOD),box((0,(y0+y1)/2,0),(w,.025,.05),.01,col=OAK[0],d=WOOD)]
    return o
def w_window(): seed(1113);return join(opening(.45,.95,1.95)+fr(1,2.5)+pane(.45,.95,1.95)+[q for s in(1,-1) for q in[box((s*.68,1.45,.12),(.20,.50,.025),.01,col=TEAL,d=PLANK)]]+[box((0,.84,.20),(.52,.07,.11),.02,col=OAK[2],d=WOOD)]+[blob((x,.95,.20),.11,pick(LEAFS),(1,.8,1),w=.1) for x in(-.36,-.12,.12,.36)]+fz((0,1.02,.22),.36,10,.3))
def w_big(): seed(1114);return join(opening(.72,.35,2.15)+fr(1,2.5)+pane(.72,.35,2.15))
def w_door(): seed(1115);return join([skin(-1,-.62,0,2.5),skin(.62,1,0,2.5),skin(-.62,.62,2.15,2.5)]+fr(1,2.5)[:2]+[box((0,2.41,0),(1,.08,.10),.025,col=OAK[1],d=WOOD)]+[box((s*.62,1.08,0),(.08,1.08,.15),.025,col=OAK[2],d=WOOD) for s in(1,-1)]+[box((0,2.18,0),(.74,.08,.16),.025,col=OAK[2],d=WOOD),box((0,.03,.02),(.58,.03,.24),.01,col=WARM[1],d=STONE)])
def w_arch():
    a=np.linspace(0,np.pi,9);o=[wall((s*.82,.8,0),(.18,.8,.18),WARM[0],MASON,.03) for s in(1,-1)]+[box((s*.82,1.62,0),(.22,.06,.22),.02,col=WARM[2],d=STONE) for s in(1,-1)]
    for i in range(8): q=(a[i]+a[i+1])/2;o.append(box((np.cos(q)*.82,1.66+np.sin(q)*.66,0),(.17,.155,.18),.03,rot('z',np.degrees(q)-90) ,col=pick(WARM),d=STONE))
    return join(o+[gem(.26,.07,6,'#8fe4ff',.5,e=.9).tf((0,2.24,.16))])
def w_lattice(): seed(1116);return join(fr(1,2.5,0,.06)+[beam((-.94+max(0,k-2.4),min(2.4,k)+.05,s*.02),(-.94+min(1.88,k),max(.05,k-1.88)+.05,s*.02),.022,OAK) for k in np.arange(.4,4.2,.42) for s in(1,)]+[beam((.94-max(0,k-2.4),min(2.4,k)+.05,-.02),(.94-min(1.88,k),max(.05,k-1.88)+.05,-.02),.022,OAK) for k in np.arange(.4,4.2,.42)]+[blob((U(-.9,.9),U(.1,1.0)**1.4*2.0,.05),U(.09,.17),pick(LEAFS),(1,.9,.5),w=.12) for _ in range(20)])
# ---------------------------------------------------------------- floors, 2 x 2 x .2
def f_wood(): seed(1120);return join([box((0,.09,-.8+.4*i),(1,.09,.19),.02,col=pick(OAK),d=PLANK) for i in range(5)])
def f_stone(): seed(1121);return join([box((x*.5,.10,z*.5),(.49,.10,.49),.035,col=pick(WARM),d=STONE) for x in(-1,1) for z in(-1,1)])
def f_round(): return join([lathe([(0,0),(1,0),(1,.17),(.96,.20),(0,.20)],28,WARM[2],d=STONE),hoop(.82,.03,GOLD,.20),hoop(.42,.025,GOLD,.20)])
def f_rug(): return join([box((0,.02,0),(1.0,.02,.7),.01,col='#b8405a',d=CLOTH),box((0,.028,0),(.86,.02,.56),.01,col='#f0c464',d=CLOTH),box((0,.034,0),(.80,.02,.50),.01,col='#2f63b4',d=CLOTH)]+[box((s*1.04,.012,-.6+.2*i),(.05,.01,.02),.004,col=LINEN) for s in(1,-1) for i in range(7)])
# ---------------------------------------------------------------- going up
def s_stone(): seed(1130);return join([wall((0,.125+.25*i,-.875+.25*i*1.0+ (0 if i<8 else 0)),(1,.125,.125+0),WARM[0],STONE,.02) if 0 else box((0,(.25*(i+1))/2,.875-.25*i),(1,.125*(i+1),.125),.02,col=pick(WARM),d=MASON if i>1 else STONE) for i in range(8)])
def s_wood():
    seed(1131);o=[box((0,.25*(i+1)-.035,.875-.25*i),(.94,.035,.145),.015,col=pick(OAK),d=PLANK) for i in range(8)]
    for s in(1,-1): o+=[beam((s*.92,.02,1.0),(s*.92,1.92,-.95),.06,OAK),beam((s*.92,.95,1.0),(s*.92,2.85,-.95),.045,OAK)]+[box((s*.92,.48+z*.97+0,1.0-z),(.035,.48,.035),.01,col=OAK[0],d=WOOD) for z in(.05,.98,1.9)]
    return join(o)
def s_ramp():
    seed(1132);R=rot('x',np.degrees(np.arctan2(1,2)));L=np.hypot(1,2)/2
    return join([box((0,.44,0)+R@V(0,0,0),(.98,.05,L),.02,R,col=OAK[2],d=PLANK)]+[box((s*.92,.24,-.5),(.06,.24,.06),.02,col=OAK[0],d=WOOD) for s in(1,-1)]+[box((0,.505-(z*.5),z),(.94,.018,.025),.006,R,col=OAK[0],d=WOOD) for z in(-.75,-.4,-.05,.3,.65)])
# ---------------------------------------------------------------- roofs, two metres wide
def r_slope():
    seed(1140);S=lambda t,u,k=0:[(u-.5)*2.0,1.5*t+.10*np.sin(t*np.pi)*-1+.06-k,1.18-2.18*t]
    o=[vary(up(sheet(lambda u,v:S(v,u),5,8,TERRA,False,d=TILE)),.09),up(sheet(lambda u,v:S(v,u,.13),3,5,'#6b4730',False,d=PLANK),(0,-1,0)),box((0,.0,1.18),(1.0,.07,.05),.02,col=OAK[0],d=WOOD)]
    for i in range(6): o.append(lbox((-.84+.335*i,.06,1.16),(.155,.05,.10),rot('x',35),tn(TERRA,.09),d=STONE))
    return join(o)
def r_gable():
    seed(1141);o=[Mesh([(-1,0,z),(1,0,z),(1,1.5,z)],[[0,1,2]] if z>0 else [[1,0,2]],np.tile([0,0,np.sign(z)],(3,1)),rgb(CREAM),d=PLASTR) for z in(.09,-.09)]
    return join(o+[box((0,.08,0),(1,.08,.12),.02,col=OAK[1],d=WOOD),beam((-1,.0,0),(1,1.46,0),.09,OAK),box((.92,.72,0),(.08,.72,.11),.02,col=OAK[0],d=WOOD),beam((.05,.1,.02),(.05,.76,.02),.06,OAK)])
def r_ridge(): return join([lathe([(.16,-1.0),(.16,1.0)],10,'#b5603f',d=STONE).tf((0,.02,0),rot('z',90),(1,1,1))]+[hoop(.165,.025,'#a5522f',0).tf((x,.02,0),rot('z',90)) for x in(-.98,-.33,.33,.98)])
def r_cone():
    o=[lathe([(1.34,.0),(1.22,.10),(.86,.62),(.46,1.45),(.16,2.2),(0,2.5)],20,SL,d=TILE),lathe([(1.34,0),(1.0,-.02),(0,.05)],20,OAK[0],d=PLANK),hoop(1.33,.05,GOLD,.02),orb((0,2.56,0),.11,GOLD,12,m=.9),lathe([(.05,2.62),(.02,2.85),(0,3.05)],8,GOLD,m=.9)]
    return join(o)
def r_flat():
    seed(1142);return join([cloth_(lambda u,v:[(u-.5)*2.2,.34-.42*v-.05*np.sin(u*np.pi)+.02*np.sin(u*25),-1.0+2.1*v],15,6,'#f4e3c0')]+[box((0,-.02,1.1),(1.1,.03,.03),.01,col=OAK[2],d=WOOD),box((0,.32,-1.0),(1.1,.04,.04),.01,col=OAK[1],d=WOOD)]+[cloth_(lambda u,v,i=i:[-1.1+.275*(i+u),-.06-.16*v*np.sin(np.pi*min(1,u*.9+.05))**.5,1.12],4,3,['#c8404f','#f4e3c0'][i%2]) for i in range(8)])
def r_dome(): return join([lathe([(1.12,0),(1.10,.35),(.92,.78),(.58,1.10),(.22,1.26),(0,1.30)],24,'#3b6ec2',d=TILE,m=.1),lathe([(1.12,0),(.9,.02),(0,.05)],20,OAK[0],d=PLANK),hoop(1.12,.06,GOLD,.02),orb((0,1.42,0),.13,GOLD,12,m=.9)]+[tube([(np.cos(a)*r,y,np.sin(a)*r) for r,y in((1.12,.02),(1.11,.35),(.93,.79),(.59,1.11),(.1,1.28))],.025,5,GOLD,m=.9) for a in np.linspace(0,6.283,8,endpoint=False)])
# ---------------------------------------------------------------- fences and gates
def n_fence(): seed(1150);return join([box((x,.5,0),(.055,.5,.03),.015,col=pick(['#f2e8d4','#e8dcc4']),d=WOOD) for x in(-.86,-.52,-.17,.17,.52,.86)]+[gem(.10,.06,4,'#f2e8d4',.1).tf((x,1.0,0)) for x in(-.86,-.52,-.17,.17,.52,.86)]+[box((0,y,-.035),(1,.045,.025),.01,col='#e0d2b8',d=WOOD) for y in(.28,.74)])
def n_rail(): seed(1151);return join([box((x,.6,0),(.09,.6,.09),.025,col=OAK[1],d=WOOD) for x in(-.9,.9)]+[beam((-1,y,0),(1,y+U(-.03,.03),0),.06,OAK) for y in(.45,.92)])
def n_hedge(): seed(1152);return join([blob((U(-.85,.85),U(.2,.9),U(-.14,.14)),U(.24,.34),pick(LEAFS),(1,.9,.9),w=.06) for _ in range(15)]+[blob((x,.5,0),.42,LEAFS[1],(1,1.15,.72)) for x in(-.62,0,.62)]+fz((0,.94,0),.8,12,.25))
def n_gate(): seed(1153);return join([box((s*1.02,.75,0),(.12,.75,.12),.03,col=WARM[0],d=MASON) for s in(1,-1)]+[orb((s*1.02,1.62,0),.15,GOLD,12,m=.9) for s in(1,-1)]+[tube(circ_v(1.0,1.5,.55),.05,7,OAK[1],d=WOOD),tube(circ_v(.92,1.42,.5),.03,6,GOLD,m=.9)])
def circ_v(r,y,h): return [(np.cos(a)*r,y+np.sin(a)*h,0) for a in np.linspace(0,np.pi,13)]
def n_rope(): seed(1154);return join([box((s*.95,.45,0),(.06,.45,.06),.02,col=OAK[1],d=WOOD) for s in(1,-1)]+[orb((s*.95,.95,0),.075,GOLD,10,m=.9) for s in(1,-1)]+[tube([(x*.95,.80-.22*(1-x*x),0) for x in np.linspace(-1,1,9)],.03,6,RP,d=CLOTH)])
# ---------------------------------------------------------------- light
def l_post(): return join([lathe([(0,0),(.20,0),(.16,.12),(.07,.22),(.055,1.6),(.075,2.2),(0,2.25)],12,'#4a4f63',m=.55),tube(curve([(0,2.2,0),(0,2.55,.05),(0,2.62,.30),(0,2.42,.46)],10),.035,6,'#4a4f63',m=.55),orb((0,2.18,.46),.19,'#ffc561',14,(1,1.15,1),e=1.),lathe([(.05,2.44),(.24,2.32),(.22,2.29),(0,2.36)],12,GOLD,(0,0,.46),m=.9)])
def l_lantern(): return join([m.tf((0,.26,0),None,1.5) for m in[lantern()]]) 
def l_crystal(): return join([rock_(1890,(.34,.16,.30),90,.5,True,.05)]+crystal_cluster(6,1.0,.14,['#8fe4ff','#b99bff','#ff9fd0'],1160,.18,.85))
def l_string():
    o=[box((s*1.9,1.3,0),(.055,1.3,.055),.02,col=OAK[1],d=WOOD) for s in(1,-1)]+[tube([(x*1.9,2.52-.55*(1-x*x),0) for x in np.linspace(-1,1,13)],.014,4,'#4a3a30')]
    return join(o+[orb((x*1.9,2.42-.55*(1-x*x),0),.085,['#ffc561','#ff8fb0','#8fe4ff','#b8f07a'][i%4],9,(1,1.2,1),e=1.) for i,x in enumerate(np.linspace(-.86,.86,9))])
def l_fire(): seed(1161);return join([lathe([(0,0),(.36,0),(.26,.12),(.13,.24),(.12,.62),(.34,.80),(.44,.98),(.38,.98),(0,.86)],14,'#5a5468',m=.55),lathe([(0,.88),(.35,.88),(.30,.94),(0,.96)],12,'#ff7a2a',e=1.)]+[sway(gem(U(.4,.6),.10,5,pick(['#ffb23a','#ff8a2a','#ffe07a']),.5,e=1.).tf((U(-.15,.15),.90,U(-.15,.15))),.9,.8) for _ in range(6)])
def l_floor(): return join([lathe([(0,0),(.22,0),(.20,.05),(0,.055)],14,WARM[1],d=STONE),orb((0,.07,0),.13,'#ffdf9a',12,(1,.55,1),e=1.),hoop(.16,.02,GOLD,.055)])
# ---------------------------------------------------------------- garden
def g_planter(): seed(1170);return join([box((0,.24,0),(.9,.24,.28),.04,col=OAK[1],d=PLANK),box((0,.47,0),(.94,.04,.32),.02,col=OAK[2],d=WOOD),box((0,.47,0),(.84,.03,.22),.01,col='#5b3d26',d=fam(9))]+[q for x in(-.55,0,.55) for q in bush((x,.55,0),.24,5)]+fz((0,.80,0),.78,24,.3))
def g_bed(): seed(1171);return join([rock_(1900+i,(.17,.13,.15),40,.5,False,.04).tf((np.sin(a)*.92,.05,np.cos(a)*.92)) for i,a in enumerate(np.linspace(0,6.283,14,endpoint=False))]+[lathe([(.9,.0),(.86,.05),(0,.10)],18,'#5b3d26',d=fam(9))]+[sway(join([tube([(x,.05,z),(x,h,z)],.012,4,'#4f8f3a'),orb((x,h,z),.085,pick(BLO),8,(1,.7,1))]),.1,.8) for x,z,h in((np.cos(a)*q,np.sin(a)*q,U(.28,.52)) for a,q in((i*2.4,.8*np.sqrt((i+.5)/20)) for i in range(20)))])
def g_tub(): seed(1172);return join([lathe([(0,0),(.36,0),(.46,.55),(.40,.55),(0,.48)],16,'#c8704a',d=STONE),hoop(.46,.03,'#b5603f',.55),tube([(0,.45,0),(.02,1.1,0),(0,1.5,0)],.055,7,'#6d4b34',d=BARK)]+[blob((U(-.35,.35),1.75+U(-.3,.4),U(-.35,.35)),U(.26,.38),pick(LEAFS),(1,.9,1),w=.12) for _ in range(9)]+[orb((np.cos(a)*.52,1.75+U(-.3,.4),np.sin(a)*.52),.075,'#ff9a3a',8) for a in np.linspace(0,6.283,9,endpoint=False)])
def g_arch(): seed(1173);A=np.linspace(0,np.pi,15);P=[(np.cos(a)*1.05,1.25+np.sin(a)*1.15 if 0<a<np.pi else 1.25,0) for a in A];o=[box((s*1.05,.62,z),(.05,.64,.05),.015,col='#efe4d0',d=WOOD) for s in(1,-1) for z in(.3,-.3)]+[tube([(p[0],p[1],z) for p in P],.05,6,'#efe4d0',d=WOOD) for z in(.3,-.3)]+[beam((P[i][0],P[i][1],-.3),(P[i][0],P[i][1],.3),.03,['#efe4d0']) for i in range(1,14,2)];return join(o+[blob((p[0]*1.03+U(-.08,.08),p[1]+U(-.08,.1),U(-.36,.36)),U(.11,.2),pick(LEAFS),(1,.8,1),w=.1) for p in P for _ in range(2)]+[orb((p[0]*1.07,p[1]+.08,U(-.36,.36)),.07,pick(['#ff8fb0','#ffd0e0','#ff6f91']),8) for p in P for _ in range(2)]+[blob((s*1.05,U(.1,1.1),U(-.3,.3)),U(.10,.17),pick(LEAFS),w=.1) for s in(1,-1) for _ in range(5)])
def g_pond(): seed(1174);return join([rock_(1920+i,(.26,.17,.22),50,.5,True,.05).tf((np.sin(a)*1.42,.05,np.cos(a)*1.42),rot('y',i*50)) for i,a in enumerate(np.linspace(0,6.283,17,endpoint=False))]+[lathe([(1.34,.07),(0,.07)],24,'#3fa4c8',e=.12,m=.35)]+[lathe([(0,.085),(.22,.085),(.21,.095),(0,.09)],12,'#4f9a3a',(x,0,z)) for x,z in((.6,.5),(-.5,.7),(-.7,-.4),(.3,-.8))]+[gem(.16,.10,7,'#ffc2e0',.4).tf((.6,.09,.5)),gem(.14,.09,7,'#ffffff',.4).tf((-.7,.09,-.4))]+[sway(tube([(x,.0,z),(x+.03,.55,z),(x+.10,.95,z)],[.02,.016,.006],4,'#6fae45'),.1,.8) for x,z in((1.1,.6),(1.2,.45),(1.0,.75),(-1.1,-.7),(-1.2,-.5))])
def g_fount(): return join([lathe([(0,0),(1.3,0),(1.3,.42),(1.14,.46),(1.10,.30),(0,.28)],28,WARM[2],d=STONE),lathe([(1.11,.36),(0,.36)],24,'#4fb8dc',e=.18,m=.3),lathe([(0,.3),(.26,.3),(.14,.55),(.13,1.0),(.62,1.18),(.66,1.28),(.10,1.22),(.09,1.6),(.30,1.70),(.31,1.76),(0,1.74)],20,WARM[1],d=STONE),lathe([(.60,1.255),(0,1.255)],20,'#6fd0ee',e=.25),orb((0,1.92,0),.15,GOLD,12,m=.9)]+[tube(curve([(np.cos(a)*.60,1.26,np.sin(a)*.60),(np.cos(a)*.80,1.18,np.sin(a)*.80),(np.cos(a)*.88,.38,np.sin(a)*.88)],8),.03,5,'#d4f2ff',e=.35) for a in np.linspace(0,6.283,8,endpoint=False)])
def g_tree(): seed(1175);return join([trunk([(0,-.2,0),(.05,.9,0),(-.03,1.8,.04)],(.16,.07))]+[blob((np.cos(a)*q,2.0+y,np.sin(a)*q),r,pick(['#ff9fc4','#ffc2dc','#ffd6e8','#f58ab4']),(1,.85,1),w=.14) for a,q,y,r in((i*2.4,.62*np.sqrt(i/14),U(-.15,.75),U(.34,.50)) for i in range(14))])
def g_rock(): return join([rock_(1940,(.75,.55,.6),260,.6,True,.08).tf((0,.25,0)),rock_(1941,(.36,.28,.32),110,.6,True,.06).tf((.72,.10,.30))])
# ---------------------------------------------------------------- furniture
def u_bench(): seed(1180);return join([box((0,.46,z),(.9,.035,.085),.015,col=pick(OAK),d=PLANK) for z in(-.10,.09,.28)]+[box((0,y,-.23),(.9,.075,.03),.015,rot('x',-8),pick(OAK),d=PLANK) for y in(.68,.88)]+[tube(curve([(s*.76,0,.32),(s*.76,.42,.26),(s*.76,.46,-.12),(s*.76,.98,-.28)],10),.035,6,'#4a4f63',m=.5) for s in(1,-1)]+[tube([(s*.76,0,-.30),(s*.76,.45,-.14)],.035,6,'#4a4f63',m=.5) for s in(1,-1)])
def u_table(): seed(1181);return join(table2(.95,.55))
def table2(w,d): return [box((0,.76,z),(w,.04,d/3-.01),.015,col=pick(OAK),d=PLANK) for z in(-d*.66,0,d*.66)]+[box((s*(w-.14),.36,t*(d-.12)),(.05,.36,.05),.02,col=OAK[0],d=WOOD) for s in(1,-1) for t in(1,-1)]
def u_feast():
    """the long laid table of a dinner invitation"""
    seed(1182);o=table2(1.35,.58)+[box((0,.81,0),(1.25,.008,.36),.004,col=LINEN,d=CLOTH),box((0,.815,0),(1.25,.008,.10),.004,col='#c8404f',d=CLOTH)]
    for x in(-.85,-.0,.85):
        for z in(.36,-.36): o+=[lathe([(0,0),(.09,0),(.13,.02),(0,.012)],14,'#ffffff',(x,.815,z)),lathe([(0,0),(.035,0),(.045,.10),(.038,.10),(0,.03)],10,'#8fc4e8',(x+.2,.815,z*.8))]
    o+=[lathe([(0,0),(.20,0),(.25,.13),(.22,.13),(0,.09)],16,'#3f7fd8',(0,.82,0)),blob((0,.93,0),.18,'#e8a03a',(1,.45,1))]+[blob((-.45+U(-.1,.1),.87,U(-.06,.06)),.09,'#c98a4a',(1.3,.7,1)) for _ in range(4)]+[orb((.45+np.cos(a)*.07,.87,np.sin(a)*.07),.05,c,8) for a,c in zip((0,1.6,3.1,4.7),('#e0404a','#f0b030','#7cc04c','#e0404a'))]
    for x in(-.62,.62): o+=[lathe([(0,0),(.05,0),(.02,.03),(.015,.16),(.03,.18),(0,.18)],10,GOLD,(x,.82,0),m=.9),gem(.09,.022,6,'#ffd070',.5,e=1.).tf((x,1.0,0))]
    for s in(1,-1): o+=[box((0,.44,s*.92),(1.2,.035,.15),.015,col=OAK[2],d=PLANK)]+[box((x,.21,s*.92),(.05,.21,.12),.02,col=OAK[0],d=WOOD) for x in(-1.,1.)]
    return join(o)
def u_chair(): seed(1183);return join([box((0,.45,0),(.24,.03,.23),.015,col=OAK[2],d=PLANK),box((0,.49,0),(.21,.03,.20),.02,col='#c8506a',d=CLOTH)]+[box((s*.20,.22,t*.19),(.028,.22,.028),.01,col=OAK[0],d=WOOD) for s in(1,-1) for t in(1,-1)]+[box((s*.20,.76,-.21),(.028,.32,.028),.01,col=OAK[0],d=WOOD) for s in(1,-1)]+[box((0,y,-.21),(.19,.05,.018),.01,col=OAK[1],d=WOOD) for y in(.70,.92)])
def u_shelf(): seed(1184);return join([box((s*.72,.95,0),(.04,.95,.20),.015,col=OAK[0],d=WOOD) for s in(1,-1)]+[box((0,y,0),(.70,.03,.19),.01,col=OAK[2],d=PLANK) for y in(.12,.72,1.32,1.88)]+[box((-.60+.105*i,.15+k*.60+h/2,.02),(.042,h/2,.13),.008,col=pick(['#c8404f','#2f63b4','#3f9a5a','#e8a03a','#6a4aa8']),d=CLOTH) for k in range(3) for i,h in enumerate(np.random.default_rng(k).uniform(.28,.42,10))])
def u_barrel(): return join([m.tf((0,0,0)) for m in[join(barrel((0,0,0),1.)) if isinstance(barrel((0,0,0),1.),list) else barrel((0,0,0),1.)]])
def u_crate(): seed(1185);return join([tintm(m,'#c9925a') for m in crate_((0,.36,0),.36)]+[orb((U(-.22,.22),.74,U(-.22,.22)),.10,pick(['#e0404a','#ff9a3a','#7cc04c']),9) for _ in range(9)])
def u_sign(): seed(1186);return join([box((0,.8,0),(.07,.8,.07),.02,col=OAK[0],d=WOOD),box((.12,1.35,.06),(.55,.15,.03),.015,col=OAK[2],d=PLANK),gem(.24,.15,4,OAK[2],0).tf((.66,1.35,.06),rot('z',-90)),box((-.10,1.0,.06),(.48,.13,.03),.015,col=OAK[1],d=PLANK),orb((0,1.66,0),.09,GOLD,10,m=.9)])
def u_stall():
    seed(1187);o=[box((0,.45,.42),(1.0,.45,.05),.02,col=OAK[2],d=PLANK),box((0,.93,.18),(1.06,.04,.40),.02,col=OAK[1],d=PLANK)]+[box((s*.98,1.15,z),(.05,1.15,.05),.02,col=OAK[0],d=WOOD) for s in(1,-1) for z in(.5,-.6)]
    o+=[cloth_(lambda u,v,i=i:[-1.15+.2875*(i+u),2.55-.45*v**1.3,-.72+1.65*v],3,6,['#2f8f9a','#f7ecd4'][i%2]) for i in range(8)]
    for x,cs in((-.66,['#e0404a','#c8303a']),(0,['#ff9a3a','#ffc24d']),(.66,['#7cc04c','#a8d85a'])): o+=[box((x,1.02,.18),(.27,.06,.24),.015,rot('x',12),OAK[2],d=PLANK)]+[orb((x+U(-.2,.2),1.12,.18+U(-.17,.17)),.075,pick(cs),8) for _ in range(9)]
    return join(o)
def u_swing(): seed(1188);return join([beam((s*1.0,0,t*.6),(s*.92,2.35,0),.06,OAK) for s in(1,-1) for t in(1,-1)]+[beam((-1.15,2.35,0),(1.15,2.35,0),.07,OAK)]+[tube([(s*.36,2.3,0),(s*.36,.58,0)],.018,5,RP) for s in(1,-1)]+[box((0,.55,0),(.44,.03,.17),.015,col=OAK[2],d=PLANK)])
def u_cart(): seed(1189);return join([box((0,.62,0),(.62,.05,.95),.02,col=OAK[2],d=PLANK)]+[box((s*.62,.80,0),(.035,.18,.95),.015,col=OAK[1],d=PLANK) for s in(1,-1)]+[box((0,.80,s*.93),(.62,.18,.035),.015,col=OAK[1],d=PLANK) for s in(1,-1)]+[wheel(.46).tf((s*.74,.46,-.2)) for s in(1,-1)]+[q for z in(-.5,0,.5) for q in bush((0,.82,z),.30,5)]+fz((0,1.12,0),.75,26,1.)+[beam((s*.4,.6,.95),(s*.3,.35,1.75),.04,OAK) for s in(1,-1)])
# ---------------------------------------------------------------- aids
def a_bridge(): seed(1190);Y=lambda z:.34*(1-(z/2)**2)+.10;return join([box((0,Y(z),z),(.95,.045,.115),.015,rot('x',np.degrees(np.arctan(.34*z/2))),pick(OAK),d=PLANK) for z in np.linspace(-1.88,1.88,16)]+[tube([(s*.92,Y(z)-.10,z) for z in np.linspace(-2,2,9)],.075,6,OAK[0],d=WOOD) for s in(1,-1)]+[tube([(s*.95,Y(z)+.88,z) for z in np.linspace(-1.95,1.95,9)],.045,6,OAK[2],d=WOOD) for s in(1,-1)]+[box((s*.95,Y(z)+.44,z),(.045,.46,.045),.015,col=OAK[1],d=WOOD) for s in(1,-1) for z in(-1.9,-.95,0,.95,1.9)])
def a_spring(): return join([lathe([(0,0),(.95,0),(1.0,.20),(.92,.30),(.80,.30),(0,.26)],24,'#7a5ae0',d=CLOTH),lathe([(.80,.31),(0,.31)],24,'#c9f0ff',e=.35)]+[hoop(.88,.05,GOLD,.31)]+[orb((np.cos(a)*.88,.34,np.sin(a)*.88),.06,'#ffc561',8,e=1.) for a in np.linspace(0,6.283,8,endpoint=False)])
def a_flag(): return join([lathe([(0,0),(.20,0),(.16,.12),(.05,.18),(.04,4.2),(0,4.22)],10,'#e8dcc4',d=WOOD),orb((0,4.28,0),.10,GOLD,12,m=.9)]+[tube([(0,4.0,0),(.55,4.0,0),(1.08,4.0,0)],.022,5,GOLD,m=.9)])
def a_scope(): return join([beam((0,1.05,0),(np.cos(a)*.42,0,np.sin(a)*.42),.03,OAK) for a in(.5,2.6,4.7)]+[lathe([(.07,-.62),(.075,-.1),(.10,-.08),(.10,.42),(.13,.44),(.13,.60),(.10,.60),(0,.55)],16,GOLD,m=.85).tf((0,1.25,0),rot('x',62)),lathe([(.115,.605),(0,.605)],14,'#8fe4ff',e=.5).tf((0,1.25,0),rot('x',62)),orb((0,1.10,0),.09,OAK[0],10)])
def a_vane():
    return join([lathe([(0,0),(.34,0),(.28,.10),(.12,.3),(.07,2.4),(0,2.45)],14,OAK[1],d=WOOD),box((0,2.5,-.10),(.13,.13,.26),.04,col=OAK[2],d=WOOD),orb((0,2.5,.20),.10,GOLD,10,m=.9)])
def a_blades(): return join([box(tuple(rot('z',90*i)@V(0,.62,0)),(.035,.55,.02),.01,rot('z',90*i),OAK[0],d=WOOD) for i in range(4)]+[cloth_(lambda u,v,i=i:rot('z',90*i)@V(.04+.26*u,.22+.90*v,.03*np.sin(u*3)),3,4,['#c8404f','#f4e3c0','#2f63b4','#ffc85a'][i]) for i in range(4)])
def a_statue(): return join([wall((0,.35,0),(.62,.35,.62),WARM[1],STONE),box((0,.74,0),(.70,.05,.70),.03,col=WARM[2],d=STONE)]+[tube(curve([(-.30,.85,-.35),(.10,1.1,-.40),(.28,1.5,-.05),(.0,1.75,.20),(-.10,2.05,.28),(.0,2.30,.42)],22),np.interp(np.linspace(0,1,22),[0,.25,.5,.75,1],[.04,.20,.26,.15,.11]),10,'#d8d2c4',d=STONE),blob((0,2.36,.55),.14,'#d8d2c4',(1,.8,1.6),d=STONE)]+[sheet(lambda u,v,s=s:[s*(.16+.92*u),1.62+.95*u**.8-(.80-.45*u)*v*(1-.18*np.cos(u*12.5)),-.05-.22*u-.10*v],12,5,'#d8d2c4',True,d=STONE) for s in(1,-1)]+[gem(.20,.05,6,'#8fe4ff',.5,e=.9).tf((0,.45,.62))])
def a_pole(): seed(1191);return join([box((0,1.6,0),(.09,1.6,.09),.03,col=OAK[1],d=WOOD),beam((0,3.05,0),(0,3.05,1.1),.07,OAK),beam((0,2.35,.05),(0,3.0,.75),.05,OAK),hoop(.09,.022,'#8b94a8',0).tf((0,2.92,1.0),rot('z',90)),box((0,.1,0),(.26,.10,.26),.03,col=WARM[1],d=STONE)])
def a_deck(): seed(1192);return join([box((x,1.16,z),(.09,1.16,.09),.03,col=OAK[0],d=WOOD) for x in(-.88,.88) for z in(-.88,.88)]+[box((0,2.43,-.8+.4*i),(1,.07,.19),.02,col=pick(OAK),d=PLANK) for i in range(5)]+[box((0,2.31,s*.88),(1,.06,.06),.02,col=OAK[1],d=WOOD) for s in(1,-1)]+[beam((s*.88,1.6,.88),(s*.3,2.2,.88),.04,OAK) for s in(1,-1)])
# ---------------------------------------------------------------- the home yard and what hangs on ropes
def y_bed():
    """a wide straw bed for a dragon, open in front"""
    seed(1200);o=[lathe([(3.1,0),(3.0,.05),(2.6,.12),(0,.10)],34,'#e3cf96',d=CLOTH)]
    for i in range(46): a=.62+i/45*5.04;r=2.95+U(-.18,.18);o.append(tube([(np.sin(a-.16)*r,.10+U(0,.32),np.cos(a-.16)*r),(np.sin(a)*(r+.05),.18+U(0,.36),np.cos(a)*(r+.05)),(np.sin(a+.16)*r,.10+U(0,.32),np.cos(a+.16)*r)],U(.09,.15),5,pick(['#e8d49a','#cdb070','#f2e2b4']),d=CLOTH))
    for a in np.linspace(1.0,5.28,7): o.append(rock_(int(1950+a*10),(.34,.24,.30),60,.5,True,.05).tf((np.sin(a)*3.35,.08,np.cos(a)*3.35)))
    return join(o)
def y_rail():
    """tying rail with a water trough and hay for the founder's horses"""
    seed(1201);o=[box((x,.62,0),(.10,.62,.10),.03,col=OAK[0],d=WOOD) for x in(-2.3,0,2.3)]+[beam((-2.5,1.08,0),(2.5,1.08,0),.075,OAK)]+[orb((x,1.30,0),.11,GOLD,10,m=.9) for x in(-2.3,0,2.3)]
    for x in(-1.15,1.15): o+=[lathe([(0,0),(.12,0),(.12,.03)],10,GOLD,(x,1.0,.06),m=.9)]
    o+=[box((-1.15,.30,.45),(.75,.26,.26),.05,col=OAK[1],d=PLANK),box((-1.15,.56,.45),(.80,.04,.31),.02,col=OAK[2],d=WOOD),box((-1.15,.565,.45),(.66,.03,.18),.01,col='#5ec2ee',e=.15)]
    o+=[box((1.15,.22,.45),(.75,.18,.28),.05,col=OAK[1],d=PLANK)]+[blob((1.15+U(-.55,.55),.44+U(0,.10),.45+U(-.14,.14)),U(.13,.2),pick(['#e2bc58','#c99a3a','#f0d07a']),(1.3,.6,1),d=CLOTH) for _ in range(9)]
    return join(o)
def y_nest():
    seed(1202);o=[lathe([(.78,.0),(.72,.28),(.62,.30),(.42,.12),(0,.10)],22,'#a8763c',d=BARK)]
    for i in range(34): a=i*.46;r=.60+U(-.06,.12);y=.08+U(0,.26);o.append(tube([(np.sin(a-.35)*r,y,np.cos(a-.35)*r),(np.sin(a)*(r+.06),y+U(.0,.08),np.cos(a)*(r+.06)),(np.sin(a+.35)*r,y+U(-.03,.05),np.cos(a+.35)*r)],U(.02,.04),4,pick(['#a8763c','#8a5c34','#c99a5a']),d=BARK))
    return join(o+[blob((np.cos(a)*.28,.16,np.sin(a)*.28),.16,'#f4e8c8',(1,.5,1),d=CLOTH) for a in np.linspace(0,6.283,5,endpoint=False)]+flowers((.72,.10,.1),.12,5))
def y_egg():
    """white, so each clutch can carry its own colour"""
    prof=[(0,0)]+[(.235*np.sin(t)*(1-.16*np.cos(t+np.pi)*-1),.32-.32*np.cos(t)*(1.0 if t<1.57 else 1.18)) for t in np.linspace(.2,np.pi-.06,14)]+[(0,.70)]
    m=lathe(prof,22,'#ffffff');o=[m]
    for r in range(5):
        y=.12+.115*r;q=np.interp(y,[p[1] for p in prof],[p[0] for p in prof])
        for i in range(9): a=i/9*6.283+r*.35;o.append(blob((np.sin(a)*(q-.012),y,np.cos(a)*(q-.012)),.045,'#ffffff',(1,1.2,1),e=.10))
    return join(o)
def y_shell(): 
    o=[]
    for i in range(7): a=i*.9;o.append(sheet(lambda u,v,a=a:[np.sin(a+(u-.5)*.75)*.23*(1-.15*v),.02+.22*v*(1-.7*abs(u-.5)),np.cos(a+(u-.5)*.75)*.23*(1-.15*v)],4,4,'#ffffff',True))
    return join(o)
def y_rope(): return join([tube([(-1,0,0),(1,0,0)],.13,7,'#c9a266',d=CLOTH)]+[tube([(x,.10*np.cos(x*9+k*2.09),.10*np.sin(x*9+k*2.09)) for x in np.linspace(-1,1,14)],.06,4,'#e0bd82',d=CLOTH) for k in range(3)])
def y_beams():
    """a bundle of roof beams, tied for the rope"""
    seed(1203);return join([box((-.42+.28*(i%4),.16+.27*(i//4),U(-.12,.12)),(.13,.125,1.9),.025,col=pick(OAK),d=WOOD) for i in range(8)]+[tube([(-.62,0,z),(.62,0,z),(.62,.60,z),(-.62,.60,z)],.03,5,RP,closed=True,d=CLOTH) for z in(-1.1,1.1)]+[tube(curve([(0,.6,z),(0,1.25,z*.5),(0,1.7,0)],8),.028,5,RP,d=CLOTH) for z in(-1.1,1.1)]+[hoop(.13,.035,GOLD,0).tf((0,1.80,0),rot('x',90))])
def y_roof():
    """a finished piece of roof hanging from its ropes"""
    seed(1204);S=lambda t,u,s,k=0:[s*1.35*(1-t),.95*t+.05-k,(u-.5)*2.9];o=[]
    for s in(1,-1): o+=[vary(up(sheet(lambda u,v,s=s:S(v,u,s),10,6,TERRA,False,d=TILE)),.09),up(sheet(lambda u,v,s=s:S(v,u,s,.10),4,4,'#6b4730',False,d=PLANK),(0,-1,0))]
    o+=[tube([(0,.98,(u-.5)*3.0) for u in np.linspace(0,1,5)],.09,8,WARM[1],d=STONE)]+[beam((-1.35,-.03,z),(1.35,-.03,z),.06,OAK) for z in(-1.3,0,1.3)]+[tube(curve([(s*.7,.55,z),(s*.4,1.5,z*.55),(0,2.1,0)],8),.026,5,RP,d=CLOTH) for s in(1,-1) for z in(-1.0,1.0)]+[hoop(.13,.035,GOLD,0).tf((0,2.2,0),rot('x',90))]
    return join(o)
CRAFT={k:v for k,v in list(globals().items()) if callable(v) and k[:2] in('b_','w_','f_','s_','r_','n_','l_','g_','u_','a_','y_') and getattr(v,'__module__','')==__name__}
def make(k):
    np.random.seed(1)
    try: m=CRAFT[k]()
    except Exception:
        import traceback;print('FAIL',k,traceback.format_exc()[-700:],flush=True);return None
    s=float(np.ptp(m.v,0).max());bake_ao(m,18,min(1.2,max(.25,s*.3)),.7,-.02);m.ao=.34+.66*m.ao;return m
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    ks=sys.argv[1].split(',') if len(sys.argv)>1 else list(CRAFT)
    with ProcessPoolExecutor(4) as ex: ms=dict(zip(ks,ex.map(make,ks)))
    n=0
    for k,m in ms.items():
        if m is not None: n+=len(m.f);print(k,len(m.f),m.v.min(0).round(2),m.v.max(0).round(2))
    if any(m is None for m in ms.values()): sys.exit(1)
    if len(sys.argv)<2: write_glb(OUT+'craft.glb',ms);print('craft',len(ms),n,os.path.getsize(OUT+'craft.glb')//1024,'KB')
