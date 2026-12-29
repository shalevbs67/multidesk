"""Workplaces of the village teams, the shipyard with its three ships, small tools, and the deep halls of the mine.
usage: crew.py [name,name]"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from life import *
import more as MR_
from more import bush,flowers,rim,post,groof,circ,crate_
SHUT=['#2c7f94','#3f7a4a','#7a2f3c','#6a4aa8']
# ---------------------------------------------------------------- small buildings
def hutch(w,l,eh,rh,col,roof,sd,door=0,dcol='#3b6f8a',wins=(),back=True,ov=.5,shut=None,chim=None):
    """a low timbered house: w,l half sizes, eh eaves, rh roof. Door on +z"""
    seed(sd);o=[wall((0,.22,0),(w+.10,.32,l+.10),WARM[1],STONE),wall((0,eh/2,0),(w,eh/2,l),col,PLASTR)]+frame(w,l,.52,eh,3,3)
    for s in(1,-1): o+=[gable(w,l,eh,rh,col,s),box((0,eh+rh*.36,s*(l+.03)),(.07,rh*.36,.06),.02,col=pick(OAK),d=WOOD)]
    o+=groof(2*w,2*l,rh,eh,roof,ov,.16,False)
    if door is not None: o+=[q.tf((door,0,l+.04)) for q in adoor(.98,1.55,dcol)]
    for x in wins: o+=[q.tf((x,1.0,l+.04)) for q in awin(.72,.70,stone_=False,box_=True,shut=shut)]
    for s in(1,-1): o+=[q.tf((s*(w+.03),1.0,0),rot('y',90*s)) for q in awin(.72,.70,stone_=False,shut=shut)]
    if chim: o+=chimney(chim[0],chim[1],eh+.5,eh+rh+.9)
    return o+drift(-w,w,eh+.05,l+.35,26,.10,.6)
def shed(w,l,h0,h1,roof,sd,ny=2):
    """open shelter: high side towards +z"""
    seed(sd);o=[post(x,z,h1 if z>0 else h0,.10) for x in(-w,0,w) for z in(-l,l)]+[beam((-w-.2,h1,l),(w+.2,h1,l),.10,OAK),beam((-w-.2,h0,-l),(w+.2,h0,-l),.10,OAK)]+[beam((s*w,h1-.5,l),(s*(w-.6),h1,l),.055,OAK) for s in(1,-1)]
    a,b=l+.45,l+.6;f=lambda u,v,k=0:[(u-.5)*2*(w+.42),h0-.12+(h1-h0+.24)*v+.10-k+.05*np.sin(v*np.pi),-a+(a+b)*v];o+=[vary(up(sheet(lambda u,v:f(u,v),13,9,roof,False,d=TILE)),.08),up(sheet(lambda u,v:f(u,v,.10),3,3,'#6b4730',False,d=PLANK),(0,-1,0))]
    for s in(0,1): p,q=V(*f(s,0,.05)),V(*f(s,1,.05));o.append(beam(p,q,.06,OAK))
    return o
def sack(c,r=.27,col=None): return [blob(c,r,col or pick(['#d8c39a','#c9ae80','#e2d2ac']),(1,.85,.9),d=CLOTH),blob((c[0],c[1]+r*.85,c[2]),r*.32,'#c9ae80',d=CLOTH)]
def jar(c,r,h,col,e=0): return [lathe([(0,0),(r*.7,0),(r,h*.35),(r*.85,h*.75),(r*.5,h*.9),(r*.55,h),(0,h)],12,col,c,e=e)]
def shelf(x,y,z,w,cols,n=5): return [box((x,y,z),(w,.035,.17),.01,col=OAK[2],d=PLANK)]+[m for i in range(n) for m in jar((x-w+.14+i*(2*w-.28)/max(1,n-1),y+.03,z),.085,.24,cols[i%len(cols)],.15)]
def banner(p,q,cols,n=9,sag=.35): p,q=V(*p),V(*q);L=[p+(q-p)*t-V(0,sag*np.sin(np.pi*t),0) for t in np.linspace(0,1,n*2+1)];return [tube(L,.012,4,ROPE)]+[Mesh([a:=L[2*i],b:=L[2*i+2],(V(*a)+V(*b))/2-V(0,.26,0)],[[0,1,2],[0,2,1]],np.tile(norm(np.cross(V(*b)-V(*a),V(0,1,0))[None])[0],(3,1)),rgb(cols[i%len(cols)]),w=.3) for i in range(n)]
def table_(c,w,d,h=.82,col=None): x,y,z=c;return [box((x,y+h,z),(w,.045,d),.015,col=col or OAK[2],d=PLANK)]+[box((x+s*(w-.10),y+h/2,z+t*(d-.10)),(.055,h/2,.055),.02,col=pick(OAK),d=WOOD) for s in(1,-1) for t in(1,-1)]
def lampost_(p,h=2.3,ry=0): return [tube([(p[0],0,p[1]),(p[0],h,p[1])],.06,8,OAK[1],d=WOOD),beam((p[0],h-.1,p[1]),(p[0]+.42,h,p[1]),.035,OAK)]+[m.tf((p[0]+.40,h-.34,p[1]),None,1.15) for m in[lantern()]]
def sign_(kind,x,y,z):
    o=[beam((x,y+.52,z-.55),(x,y+.52,z+.42),.045,OAK),lathe([(0,-.045),(.36,-.045),(.36,.045),(0,.045)],22,'#f3e2b8',d=PLANK).tf((x,y,z),rot('x',90)),rim(.36,.035,GOLD).tf((x,y,z),rot('x',90))]+[tube([(x+s*.2,y+.3,z),(x+s*.2,y+.52,z)],.010,4,GOLD) for s in(1,-1)]
    return o+[k.tf((x,y,z+.05)) for k in kind]
IC=lambda col,*l:[tube([(a,b,.02) for a,b in p],.035,6,col,e=.1) for p in l]
def w_table():
    """planning table: a relief of the village under a striped awning, scrolls, a board with three frames"""
    seed(1001);o=[lathe([(0,0),(2.15,0),(2.15,.08),(2.0,.12),(0,.12)],10,WARM[1],d=STONE)]+table_((0,.1,0),1.25,.82,.86)
    H=lambda x,z:.99+.06*np.sin(x*3.1+1)*np.cos(z*3.7)+.05*np.exp(-((x-.7)**2+(z+.3)**2)*6);g=up(sheet(lambda u,v:[(u-.5)*2.2,H((u-.5)*2.2,(v-.5)*1.34),(v-.5)*1.34],23,15,'#7fbf5a',False));k=(np.abs(g.v[:,2]+.12*np.sin(g.v[:,0]*3)+.25)<.09)[:,None];g.c=np.where(k,rgb('#4fb4e8'),rgb('#7fbf5a')*(1+.25*fbm(g.v,2.5,3,4)[:,None]-.1));o.append(g)
    for i in range(9): x,z=U(-.9,.9),U(-.1,.55);y=H(x,z);o+=[box((x,y+.05,z),(.055,.05,.05),.008,None,CREAM),lathe([(.085,.10),(0,.19)],4,pick([TERRA,BLUE,TEAL]),(x,y,z))]
    for i in range(12): x,z=U(-1,1),U(-.62,.62);o.append(blob((x,H(x,z)+.05,z),.045,pick(LEAFS_),(1,1.2,1)))
    for x,z,c in((-.55,.32,'#ff5a68'),(.5,.12,'#ffd23f'),(.1,-.45,'#8fe4ff')): y=H(x,z);o+=[tube([(x,y,z),(x,y+.30,z)],.010,4,GOLD),sheet(lambda u,v:[x+.14*u,y+.30-.09*v,z],3,2,c,True,e=.3)]
    o+=[post(s*1.75,z,2.5 if z<0 else 2.15,.07) for s in(1,-1) for z in(-1.25,1.25)];a=stripes(cloth_(lambda u,v:[(u-.5)*3.9,2.62-.42*v+.10*np.sin(u*np.pi)-.03*abs(np.sin(u*np.pi*6))*v,-1.45+2.9*v],25,9,'#f6e6c4'),0,.39,'#2f63b4','#f6e6c4');a.w=np.zeros(len(a.v));o.append(a)
    o+=[box((0,1.75,-1.28),(1.45,.52,.04),.02,col='#7c5132',d=PLANK)]+[sheet(lambda u,v,i=i:[-.95+i*.95+(u-.5)*.72,1.78+(v-.5)*.72,-1.22+.01*np.sin(v*5)],4,4,PARCH,True) for i in range(3)]+[m.tf((-.95+i*.95,1.78,-1.20)) for i in range(3) for m in IC(['#c5603a','#3f7a4a','#2f63b4'][i],[[(-.2,-.15),(-.2,.05),(0,.22),(.2,.05),(.2,-.15),(-.2,-.15)],[(-.22,-.15),(-.05,.1),(.08,-.02),(.22,.18)],[(-.2,-.08),(0,-.2),(.2,-.08),(-.2,-.08)]][i])]
    o+=[tube([(-1.45+i*.12,.12,1.0),(-1.42+i*.10,.98,.95)],.05,8,PARCH) for i in range(3)]+[lathe([(0,.1),(.22,.1),(.26,.5),(.22,.5),(0,.2)],12,OAK[0],(-1.35,0,.98),d=PLANK)];return join(o+lampost_((1.9,1.35)))
LEAFS_=['#5fae45','#4f9a3a','#79bf52']
def w_store():
    seed(1002);o=hutch(2.7,3.0,2.7,2.5,CREAM,TERRA,1002,0,'#7a4a2c',(),shut=TEAL)
    o+=[box((s*.62,1.02,3.10),(.56,.98,.06),.02,col=['#8a5a34','#7c5132'][s>0],d=PLANK) for s in(1,-1)]+[beam((s*.15,.15,3.18),(s*1.05,1.9,3.18),.05,OAK) for s in(1,-1)]
    o+=crate((-1.95,0,3.75),.38,8)+crate((-2.0,.76,3.7),.30,24)+crate((-1.2,0,3.95),.30,-12)+barrel((2.0,0,3.7))+barrel((2.55,0,3.35),.9)+sum([sack((1.55+.42*i,.24,4.2-.12*i)) for i in range(2)],[])+[box((2.95,.10+.16*(i//4),-1.4+.30*(i%4)),(.10,.07,1.1),.02,rot('y',90),pick(OAK),d=WOOD) for i in range(8)]
    o+=[beam((0,4.3,2.7),(0,4.3,4.2),.08,OAK),tube([(0,4.25,4.1),(0,2.75,4.1)],.014,4,ROPE)]+sack((0,2.5,4.1),.30)+sign_(IC('#8a5a34',[(-.16,-.16),(.16,-.16),(.16,.12),(-.16,.12),(-.16,-.16)],[(-.16,-.02),(.16,-.02)]),2.0,2.35,3.55);return join(o)
def w_joinery():
    seed(1003);o=hutch(1.7,1.5,2.3,1.8,CREAM,BLUE,1003,None,back=True);o=[m.tf((0,0,-1.45)) for m in o]+[m.tf((0,0,1.35)) for m in shed(2.3,1.15,2.15,2.65,TERRA,1004)]
    o+=table_((-.7,0,1.35),1.15,.40,.84)+[box((-.7,.94,1.35),(1.0,.04,.13),.01,None,'#e0b377',d=PLANK),box((-1.55,.98,1.35),(.10,.09,.10),.02,col=STEEL,m=.8)]+[tube([(-.2+.12*i,.92,1.62),(-.14+.12*i,1.0,1.66),(-.2+.12*i,1.02,1.70)],.014,4,'#f0d09a') for i in range(6)]
    # half finished chair, wheel, planks
    o+=[box((1.35,.48,1.75),(.24,.03,.24),.01,None,'#d9a86a',d=PLANK)]+[box((1.35+s*.2,.24,1.75+t*.2),(.028,.24,.028),.01,col='#c98f52',d=WOOD) for s in(1,-1) for t in(1,-1)]+[box((1.35+s*.2,.78,1.55),(.028,.30,.028),.01,col='#c98f52',d=WOOD) for s in(1,-1)]+[box((1.35,.86+.13*k,1.55),(.2,.035,.016),.01,col='#d9a86a',d=WOOD) for k in(0,1)]
    o+=[m.tf((2.15,.52,.7),rot('y',70),.9) for m in[wheel(.52)]]+[box((-2.35+.05*i,1.0,.35+.12*i),(.03,1.0,.12),.01,rot('z',-7),pick(['#d9a86a','#c49a66','#b58a58']),d=PLANK) for i in range(4)]
    for i in range(26): o.append(blob((U(-1.6,.6),.03,U(.8,2.3)),U(.04,.09),'#f0d09a',(1,.2,.6)))
    return join(o+sign_(IC('#7c5132',[(-.2,-.1),(.05,.12),(.2,.05)],[(-.12,.12),(.12,-.16)]),1.9,1.7,2.75))
def w_hives():
    seed(1005);o=[]
    for i,(x,z,a) in enumerate(((-1.7,-.4,12),(-.55,-.9,4),(.65,-.9,-4),(1.8,-.4,-12))):
        c=['#f2c14e','#f6e6c4','#9fd0c4','#f0a878'][i];B=[box((0,.62+.40*k,0),(.36,.19,.32),.03,None,tn(c),d=PLANK) for k in range(2)]+[box((0,.24,0),(.40,.05,.36),.02,col=OAK[0],d=WOOD),box((0,.46,.36),(.16,.03,.03),.01,None,'#3a2618')]+[box((s*.3,.12,t*.26),(.04,.12,.04),.01,col=pick(OAK),d=WOOD) for s in(1,-1) for t in(1,-1)]+[box((0,1.24,0),(.42,.05,.38),.03,col=TERRA,d=TILE)]
        o+=[m.tf((x,0,z),rot('y',a)) for m in B]
    # straw skep on a stump, honey table, flower rows
    o+=[lathe([(0,0),(.42,0),(.40,.55),(0,.57)],12,OAK[1],(0,0,.9),d=BARK)]+[tube(circ(.36*np.sqrt(max(.02,1-(k/7)**2)),.62+.10*k,18,(0,.9))[:-1],.062,6,['#e6bb62','#d8a94e'][k%2],closed=True) for k in range(7)]+[orb((0,.80,1.26),.07,'#3a2618',8)]
    o+=table_((2.1,0,1.3),.62,.34,.74)+[m for i in range(4) for m in jar((1.7+.27*i,.79,1.3),.10,.24,'#ffb52e',.45)]+[m for i in range(2) for m in jar((1.85+.27*i,.79,1.12),.10,.24,'#ffd070',.45)]
    for x in np.linspace(-2.6,2.6,8): o+=bush((x,.10,-1.95),.26,4)+flowers((x,.28,-1.95),.34,9)
    for x in(-2.5,-1.9): o+=bush((x,.10,1.3),.28,4)+flowers((x,.30,1.3),.34,10)
    return join(o+[m.tf((-.1,0,-2.4)) for m in lampost_((2.6,.0))])
def w_nursery():
    """glass house for young trees and rows of seedlings"""
    seed(1006);o=[wall((0,.30,-.9),(1.9,.32,1.35),WARM[1],STONE)];A=np.linspace(0,np.pi,9)
    for z in np.linspace(-2.2,.4,5): o.append(tube([(np.cos(a)*1.85,.6+np.sin(a)*1.9,z) for a in A],.045,6,'#f2f6f2',d=WOOD))
    for a in A[1:-1]: o.append(tube([(np.cos(a)*1.85,.6+np.sin(a)*1.9,-2.2),(np.cos(a)*1.85,.6+np.sin(a)*1.9,.4)],.03,5,'#f2f6f2',d=WOOD))
    o.append(sheet(lambda u,v:[np.cos(u*np.pi)*1.80,.6+np.sin(u*np.pi)*1.85,-2.2+2.6*v],15,3,'#bfe8dc',True,e=.18))
    o+=[q.tf((0,0,.42)) for q in adoor(.9,1.6,'#3f7a4a')]
    for r in range(2):
        z=1.35+.85*r;o.append(box((0,.12,z),(2.5,.12,.26),.03,col='#5b3d26'));o+=[beam((-2.5,.16,z+s*.28),(2.5,.16,z+s*.28),.04,OAK) for s in(1,-1)]
        for i in range(8): x=-2.2+.63*i;h=.35+.09*((i*3+r)%4);o+=[tube([(x,.2,z),(x,.2+h,z)],.018,5,'#6d4b34')]+[blob((x+U(-.06,.06),.2+h+.08*k,z+U(-.06,.06)),.15-.03*k,pick(LEAFS_ if r else ['#ff9fc4','#ffc2dc','#79bf52']),(1,.8,1),w=.2) for k in range(3)]
    o+=[lathe([(0,0),(.16,0),(.18,.30),(.13,.32),(0,.30)],12,TEAL,(2.4,0,.6),m=.5),tube([(2.55,.12,.6),(2.85,.34,.6)],.02,5,TEAL,m=.5)]+barrel((-2.45,0,.4),.9);return join(o)
def w_fishhut():
    seed(1007);o=hutch(1.55,1.7,2.2,1.9,'#dfe6e4',TEAL,1007,0,'#2f63b4',(),chim=(-.9,-.8));o=[m.tf((-1.2,0,-.7)) for m in o]
    # racks of drying nets with floats, a table of fish, buckets
    for x in(1.0,3.0): o+=[beam((x,0,-1.4),(x,2.1,-1.1),.05,OAK),beam((x,0,-.8),(x,2.1,-1.1),.05,OAK)]
    o+=[beam((.8,2.1,-1.1),(3.2,2.1,-1.1),.05,OAK)];N=lambda u,v:V(1.05+1.9*u,2.05-1.5*v+.10*np.sin(u*9),-1.1+.35*v*np.sin(u*5+1))
    o+=[tube([N(u,v) for v in np.linspace(0,1,7)],.010,4,'#d9c9a0') for u in np.linspace(0,1,13)]+[tube([N(u,v) for u in np.linspace(0,1,14)],.010,4,'#d9c9a0') for v in np.linspace(0,1,8)]+[orb(N(u,1),.07,pick(['#ff7a5a','#ffd23f','#8fe4ff']),8) for u in np.linspace(.04,.96,7)]
    o+=table_((2.1,0,1.0),.80,.38,.80)+[m.tf((1.6+.34*i,.93,1.0+.06*(i%2)),rot('y',70+9*i),1.) for i in range(4) for m in[blob((0,0,0),.17,['#8fb8d8','#ff9a76','#9fd0c4','#d8c060'][i],(.42,.35,1.)),sheet(lambda u,v:[0,(u-.5)*.16,-.17-.10*v],3,3,'#7fa8c8',True)]]
    for x,z in((3.15,.5),(3.2,1.0)): o+=[lathe([(0,0),(.17,0),(.22,.34),(.19,.34),(0,.06)],12,OAK[2],(x,0,z),d=PLANK),lathe([(.19,.27),(0,.27)],12,'#5fc0e8',(x,0,z),e=.1)]
    o+=[tube([(-.1+.14*i,.05,1.35),(-.35+.12*i,2.3,1.02)],.016,5,OAK[2]) for i in range(3)];return join(o+[m.tf((3.0,0,1.9)) for m in lampost_((0,0))]+[coil((.9,.06,1.9),.28)])
def w_herbhut():
    seed(1008);o=hutch(1.7,1.6,2.25,2.1,SAGE,'#5d8f4a',1008,-.55,'#6a4aa8',(.85,),chim=(.9,-.7));o=[m.tf((0,0,-1.0)) for m in o]
    o+=[beam((-1.9,2.15,.85),(1.9,2.15,.85),.05,OAK),post(-1.9,.95,2.2,.07),post(1.9,.95,2.2,.07)]
    for i in range(9): x=-1.65+.41*i;c=pick(['#b184ff','#79bf52','#ff8fb0','#ffd45e','#8fc8a0']);o+=[tube([(x,2.15,.9),(x,1.9,.9)],.010,4,ROPE)]+[blob((x+U(-.04,.04),1.82-.11*k,.9+U(-.04,.04)),.10+.02*k,c,(1,1,.8),w=.3) for k in range(3)]
    o+=table_((1.25,0,1.6),.75,.36,.78)+[m for i in range(5) for m in jar((.7+.27*i,.83,1.6),.09,.24,['#b184ff','#ff7fbd','#5fc0a0','#ffd45e','#5a9fe0'][i],.3)]
    for i,c in enumerate(('#3f7fe0','#e05a7a','#58b06a')): x=-1.6+.72*i;o+=[lathe([(0,0),(.28,0),(.33,.42),(.29,.42),(0,.30)],14,OAK[i],(x,0,1.75),d=PLANK),hoop(.32,.018,STEEL,.22,(x,1.75)),lathe([(.29,.36),(0,.36)],14,c,(x,0,1.75),e=.25)]
    for i in range(3): o+=bush((-2.3,.1,-1.6+.8*i),.28,4,['#8fc8a0','#6fae8a'])+flowers((-2.3,.30,-1.6+.8*i),.30,8,cols=['#b184ff','#d8c0ff'])
    return join(o)
def w_drakepad():
    """a broad warm stone ring where dragons are washed, brushed and fed"""
    seed(1009);o=[lathe([(0,0),(4.6,0),(4.6,.10),(4.4,.16),(0,.16)],28,WARM[1],d=STONE),lathe([(3.3,.165),(0,.165)],28,'#c9a27a',d=MASON)]+ringstones_(4.45,.16,.30,22)
    for i in range(8): a=i*.785;o+=[m.tf((np.sin(a)*3.3,.17,np.cos(a)*3.3),rot('y',np.degrees(a))) for m in[gem(.03,.18,4,'#8fe4ff',.5,e=.7)]]
    # basin with water, brush rack, fish barrels, big brush gate
    o+=[lathe([(0,0),(1.0,0),(1.12,.62),(.98,.62),(.92,.20),(0,.16)],20,WARM[2],(-4.2,0,-2.8),d=STONE),lathe([(.96,.52),(0,.52)],20,'#4fb8e8',(-4.2,0,-2.8),e=.2),tube(curve([(-5.1,0,-3.4),(-5.1,1.7,-3.4),(-4.7,1.95,-3.1),(-4.4,1.7,-2.9)],14),.06,7,GOLD,m=.9)]
    for s in(1,-1): o+=[tube(curve([(s*3.5,0,-3.4),(s*3.4,2.2,-3.4),(s*2.4,3.9,-3.4),(0,4.5,-3.4)],14),np.linspace(.20,.13,14),9,OAK[1],d=WOOD)]
    for i in range(26): t=(i+.5)/26;a=np.pi*t;p=V(np.cos(a)*3.1,.6+np.sin(a)**.8*3.65,-3.4);n=norm(V(-np.cos(a),-np.sin(a),0)[None])[0];o+=[tube([p,p+n*.36],np.array([.10,.03]),5,['#f2c14e','#f6e6c4'][i%2],w=.1)]
    o+=barrel((4.6,0,-2.6),1.15)+barrel((4.9,0,-1.7),1.0)+[blob((4.6+U(-.2,.2),1.02,-2.6+U(-.2,.2)),.13,'#8fb8d8',(.6,.5,1.3)) for _ in range(5)]+[orb((-4.6,.55,1.4),.52,'#ff7a5a',18),*[m.tf((-4.6,.55,1.4),rot('z',90*k)) for k in range(2) for m in[rim(.525,.03,'#fff4e0',m=0)]]]
    return join(o+[q.tf((0,0,0)) for q in lampost_((4.7,2.2),2.6)+lampost_((-5.0,3.0),2.6)])
def ringstones_(r,y,h,n): return [box((np.sin(a)*r,y+h/2,np.cos(a)*r),(r*np.pi/n*.46*2*.5,h/2,.17),.04,rot('y',np.degrees(a)),pick(WARM),d=STONE) for a in np.linspace(0,6.283,n,endpoint=False) if abs(np.sin(a/2))>.22]
def w_salon():
    seed(1010);o=[m.tf((0,0,-.6)) for m in shed(2.4,1.5,2.3,2.8,'#b0506a',1010)]+[box((0,1.0,-2.1),(2.4,1.0,.06),.02,col='#8a5a34',d=PLANK)]
    o+=[box((-1.3,1.45,-1.98),(.52,.62,.03),.02,col=GOLD,m=.8),sheet(lambda u,v:[-1.3+(u-.5)*.86,1.45+(v-.5)*1.06,-1.93],3,3,'#cfeaf6',True,e=.25)]+shelf(1.0,1.15,-1.9,.9,['#ff7fbd','#ffd45e','#5a9fe0','#79bf52'])+shelf(1.0,1.65,-1.9,.9,['#b184ff','#f6e6c4','#ff8f6b'])
    for i,c in enumerate(('#e2453c','#3f7fe0','#ffd23f','#58b06a','#b06cff')): o.append(sheet(lambda u,v,i=i:[-.35+.17*i+(u-.5)*.09,2.0-.75*v,-1.94+.04*np.sin(v*7+i)],3,8,c,True,d=CLOTH))
    o+=[beam((-1.6,.95,.9),(-.1,.95,.9),.06,OAK),post(-1.6,.9,1.05,.07),post(-.1,.9,1.05,.07)]+[m.tf((1.7,0,.6),rot('y',90),.62) for m in[MR_.trough()]]+flowers((1.7,.4,.6),.0,1)+[lathe([(0,0),(.20,0),(.22,.4),(0,.42)],12,'#b0506a',(.6,0,.7),d=LEATHER_)]
    return join(o+banner((-2.5,2.9,1.1),(2.5,2.9,1.1),['#ff7fbd','#ffd45e','#8fe4ff','#79bf52'],11,.25))
def w_atelier():
    seed(1011);o=hutch(1.8,1.7,2.5,2.2,'#f3d9e4','#7a4fa8',1011,.6,'#2c7f94',(-.75,),shut='#7a4fa8');o=[m.tf((0,0,-.9)) for m in o]
    # two dress forms, cloth on lines, thread wheel
    for x,c,k in((-2.35,'#2f7fc0','#ffd45e'),(2.35,'#d8506a','#f6e6c4')): o+=[tube([(x,0,1.2),(x,.75,1.2)],.04,6,OAK[1]),lathe([(0,.62),(.36,.62),(.27,.95),(.17,1.16),(.23,1.42),(.20,1.58),(.07,1.66),(0,1.68)],18,c,(x,0,1.2),d=CLOTH),hoop(.185,.022,k,1.16,(x,1.2)),orb((x,1.75,1.2),.06,GOLD,8,m=.9),lathe([(0,0),(.25,0),(.22,.05),(0,.07)],12,OAK[0],(x,0,1.2))]
    o+=[post(-1.5,2.2,2.0,.06),post(1.5,2.2,2.0,.06),tube(curve([(-1.5,1.95,2.2),(0,1.8,2.2),(1.5,1.95,2.2)],9),.012,4,ROPE)]+[cloth_(lambda u,v,i=i:[-1.1+.74*i+(u-.5)*.55,1.84-.95*v,2.2+.05*np.sin(u*7+v*3)],8,8,c) for i,c in enumerate(('#5fc0a0','#ffd45e','#ff8f6b','#b184ff'))]
    return join(o+sign_(IC('#d8506a',[(-.18,.16),(.16,-.14)],[(.16,.16),(-.16,-.14)]),-1.0,2.0,1.35))
def w_lodge():
    """guest house: two gables, long balcony, lit windows, a bench and luggage"""
    seed(1012);hw,hl=3.2,2.5;o=[wall((0,1.3,0),(hw,1.3,hl),WARM[0],MASON),wall((0,.18,0),(hw+.14,.22,hl+.14),WARM[1],STONE),wall((0,3.75,0),(hw+.16,1.15,hl+.16),CREAM,PLASTR)]+frame(hw+.16,hl+.16,2.62,4.9,5,3)+corbels(hw,hl,2.58,6,1)
    R=[m for s in(1,-1) for m in [gable(hw+.16,hl+.16,4.9,3.1,CREAM,s)]]+groof(2*hw+.32,2*hl+.32,3.1,4.9,TERRA,.6,.2);o+=R
    o+=[q.tf((0,0,hl+.04)) for q in adoor(1.25,1.85,'#7a2f3c')]+[q.tf((x,1.05,hl+.04)) for x in(-2.1,2.1) for q in awin(.95,.9,box_=True)]+[q.tf((x,3.25,hl+.20)) for x in(-2.2,-.75,.75,2.2) for q in awin(.7,1.0,stone_=False,shut=TEAL)]+[q.tf((s*(hw+.18),y,z),rot('y',90*s)) for s in(1,-1) for y in(3.25,) for z in(-1.2,1.2) for q in awin(.7,.95,stone_=False,shut=TEAL)]+[q.tf((0,5.55,hl+.18)) for q in awin(.85,.9,stone_=False)]
    # balcony with flowers
    o+=[box((0,2.72,hl+.62),(hw+.1,.05,.46),.02,col=OAK[2],d=PLANK),beam((-hw-.1,3.42,hl+1.05),(hw+.1,3.42,hl+1.05),.05,OAK)]+[box((x,3.08,hl+1.05),(.035,.34,.035),.01,col=pick(OAK),d=WOOD) for x in np.linspace(-hw,hw,17)]+[beam((x,2.0,hl+.1),(x,2.7,hl+.95),.07,OAK) for x in(-3.1,-1.15,1.15,3.1)]
    for x in np.linspace(-2.9,2.9,9): o+=flowers((x,3.40,hl+1.14),.24,8)+bush((x,3.30,hl+1.14),.15,2)
    o+=chimney(1.7,-1.0,6.0,8.9)+drift(-hw,hw,5.0,hl+.7,50,.12,.8)+[box((-2.1,.44,hl+.75),(.75,.04,.22),.02,col=OAK[2],d=PLANK)]+[box((-2.1+s*.6,.22,hl+.75),(.05,.22,.18),.02,col=OAK[0],d=WOOD) for s in(1,-1)]+[box((1.75,.24,hl+.9),(.34,.24,.20),.05,None,'#a8522f',d=LEATHER_),box((1.85,.62,hl+.9),(.26,.15,.17),.05,rot('y',12),'#2f7f94',d=LEATHER_),box((2.45,.20,hl+.8),(.26,.20,.18),.05,rot('y',-15),'#d8a24a',d=LEATHER_)]
    o+=sign_(IC('#7a2f3c',[(-.2,-.1),(.2,-.1)],[(-.2,-.1),(-.2,.14)],[(-.12,.0),(.18,.0)]),1.15,2.05,hl+.65)+[m.tf((s*.95,2.05,hl+.35),None,1.5) for s in(1,-1) for m in[lantern()]];return join(o)
def w_roadhut():
    seed(1013);o=hutch(1.4,1.3,2.1,1.7,CREAM,'#9a6a3a',1013,0,'#3f7a4a',());o=[m.tf((-.9,0,-.8)) for m in o]
    o+=[tube([(1.9,0,-.6),(1.9,2.7,-.6)],.08,8,OAK[1],d=WOOD),orb((1.9,2.8,-.6),.11,GOLD,10,m=.9)]
    for i,(a,c) in enumerate(((20,'#c5603a'),(-35,'#2f63b4'),(100,'#3f7a4a'))): o+=[m.tf((1.9,2.35-.36*i,-.6),rot('y',a)) for m in[box((.48,0,0),(.46,.12,.03),.02,col='#e8d0a0',d=PLANK),box((.98,0,0),(.09,.085,.03),.02,rot('z',45),'#e8d0a0',d=PLANK),box((.42,0,.035),(.28,.02,.005),.002,col=c)]]
    B=[box((0,.46,0),(.36,.05,.52),.02,col=OAK[2],d=PLANK)]+[box((s*.40,.62,0),(.03,.16,.52),.02,rot('z',-s*10),pick(OAK),d=PLANK) for s in(1,-1)]+[beam((s*.34,.42,-.4),(s*.34,.62,-1.35),.035,OAK) for s in(1,-1)]+[m.tf((0,.30,.62),rot('y',90)) for m in[wheel(.29)]]+[rock_(1300+i,(.16,.12,.14),70,.5,False).tf((U(-.22,.22),.60+U(0,.1),U(-.35,.35))) for i in range(7)]
    o+=[m.tf((1.0,0,1.3),rot('y',-35)) for m in B]+[box((-2.2+.36*(i%3),.10+.18*(i//3),1.1),(.17,.085,.13),.03,rot('y',U(-6,6)),pick(WARM),d=STONE) for i in range(6)]+[tube([(.15+.12*i,.0,.75),(-.05+.10*i,1.5,.58)],.022,6,OAK[2]) for i in range(3)];return join(o)
def w_arbor():
    """two benches facing each other under a round pergola of blossom"""
    seed(1014);o=[lathe([(0,0),(2.3,0),(2.3,.08),(2.15,.12),(0,.12)],20,WARM[1],d=STONE)]
    for i in range(6): a=i*np.pi/3+.52;p=V(np.sin(a)*1.95,0,np.cos(a)*1.95);o+=[tube([p,p+V(0,2.5,0)],.085,8,OAK[1],d=WOOD),tube(curve([p+V(0,2.45,0),p*.55+V(0,3.15,0),V(0,3.35,0)],9),.055,6,OAK[2],d=WOOD)]
    o+=[rim(1.97,.07,OAK[0],2.48,m=0),rim(1.1,.05,OAK[2],3.12,m=0)]
    for i in range(80): a=U(0,6.28);t=U();r=1.97*(1-t*.55);o.append(blob((np.sin(a)*r,2.5+.62*t+U(-.05,.15),np.cos(a)*r),U(.10,.19),pick(LEAFS_+['#ff9fc4','#ffc2dc','#ffffff']),(1,.7,1),w=.2))
    for s in(1,-1): o+=[box((s*1.15,.55,0),(.24,.045,.85),.02,col=OAK[2],d=PLANK),box((s*1.38,.92,0),(.04,.24,.85),.02,rot('z',-s*10),OAK[2],d=PLANK)]+[box((s*1.15,.30,z),(.20,.22,.06),.02,col=OAK[0],d=WOOD) for z in(-.65,.65)]
    return join(o+[lathe([(0,.1),(.30,.1),(.24,.18),(.07,.24),(.07,.62),(.36,.66),(0,.70)],14,OAK[1],d=WOOD),*jar((0,.70,0),.10,.22,'#5a9fe0')]+flowers((0,.95,0),.10,9))
def w_camp():
    """explorers' camp: tent, map stand, packs, telescope"""
    seed(1015);o=[];f=lambda s:(lambda u,v:[s*1.35*(1-v)**1.05,2.25*v+.03,(u-.5)*3.0]);o+=[stripes(cloth_(f(s),13,8,'#e8d8b0'),2,.5,'#e8d8b0','#3f7a4a') for s in(1,-1)]
    for m in o: m.w=np.zeros(len(m.v))
    o+=[beam((0,2.28,-1.65),(0,2.28,1.65),.045,OAK)]+[beam((s*1.0,0,z),(-s*.12,2.45,z),.045,OAK) for s in(1,-1) for z in(-1.52,1.52)];o=[m.tf((-1.2,0,-.4),rot('y',18)) for m in o]
    o+=table_((1.7,0,-.7),.70,.46,.76)+[up(sheet(lambda u,v:[1.7+(u-.5)*1.1,.815+.012*np.sin(u*9),-.7+(v-.5)*.7],5,4,PARCH,False)),tube([(1.35,.83,-.85),(1.6,.83,-.6),(1.8,.83,-.8),(2.0,.83,-.55)],.012,4,RED),orb((2.0,.85,-.55),.035,RED,8)]
    o+=[beam((1.5+np.cos(a)*.42,0,1.2+np.sin(a)*.42),(1.5,1.15,1.2),.035,OAK) for a in(0,2.1,4.2)]+[tube([(1.15,1.0,1.55),(1.5,1.22,1.2),(1.95,1.50,.75)],np.array([.06,.075,.10]),10,GOLD,m=.9),orb((1.97,1.52,.73),.09,'#bfe8ff',10,e=.3)]
    for x,c in((.35,'#a8522f'),(.75,'#2f63b4')): o+=[box((x,.32,1.5),(.18,.28,.15),.08,col=c,d=LEATHER_),tube([(x-.2,.66,1.5),(x+.2,.66,1.5)],.085,9,'#d8c39a',d=CLOTH)]
    return join(o+[tube([(-2.6,0,1.4),(-2.6,3.4,1.4)],.045,6,OAK[2]),cloth_(lambda u,v:[-2.6+.95*u,3.3-.55*v,1.4+.07*np.sin(u*6)],8,5,'#2f63b4'),star_((-2.15,3.02,1.5),.15,GOLD,.4)])
def w_trader():
    """a painted travelling shop on wheels, its side open"""
    seed(1016);o=[box((0,.85,0),(1.0,.07,1.75),.03,col=OAK[1],d=PLANK)]+[m.tf((s*1.05,.55,z),rot('y',90)) if False else m.tf((s*1.05,.55,z)) for s in(1,-1) for z in(-1.05,1.05) for m in[MR_.wagonwheel()]]
    o+=[box((-.98,1.72,0),(.04,.82,1.7),.02,col='#2c7f94',d=PLANK),box((0,1.72,-1.7),(.98,.82,.04),.02,col='#2c7f94',d=PLANK),box((0,1.72,1.7),(.98,.82,.04),.02,col='#2c7f94',d=PLANK),box((.98,1.20,0),(.04,.30,1.7),.02,col='#c5603a',d=PLANK)]+[beam((s*.98,.9,z),(s*.98,2.55,z),.06,[GOLD]) for s in(1,-1) for z in(-1.7,1.7)]
    A=np.linspace(0,np.pi,13);o+=[vary(up(sheet(lambda u,v:[np.cos(u*np.pi)*1.22,2.50+np.sin(u*np.pi)*.62,(v-.5)*3.9],13,11,'#c5603a',False,d=TILE)),.08),up(sheet(lambda u,v:[np.cos(u*np.pi)*1.18,2.46+np.sin(u*np.pi)*.58,(v-.5)*3.9],9,3,'#6b4730',False,d=PLANK),(0,-1,0))]+[tube([(np.cos(a)*1.23,2.50+np.sin(a)*.64,z) for a in A],.05,6,GOLD,m=.9) for z in(-1.95,1.95)]
    a=stripes(cloth_(lambda u,v:[1.0+1.1*v,2.48-.35*v-.04*abs(np.sin(u*np.pi*5))*v,(u-.5)*3.4],21,6,'#fff1d6'),2,.34,'#fff1d6','#d8506a');a.w=np.zeros(len(a.v));o+=[a]+[beam((1.0,1.5,z),(2.05,2.12,z),.03,OAK) for z in(-1.6,1.6)]
    o+=[box((1.12,1.52,0),(.22,.03,1.62),.01,col=OAK[2],d=PLANK)]+[m for i in range(7) for m in jar((1.12,1.55,-1.35+.45*i),.10,.26,['#ff7fbd','#ffd45e','#5a9fe0','#79bf52','#b184ff'][i%5],.25)]
    for i in range(5): z=-1.3+.65*i;o+=[tube([(1.0,2.42,z),(1.0,2.2,z)],.008,3,ROPE),orb((1.0,2.12,z),.09,'#ffb648',8,e=.8) if i%2 else gem(.22,.06,5,'#8fe4ff',.5,e=.7).tf((1.0,2.0,z))]
    return join(o+[m.tf((.6,2.0,1.95),None,1.2) for m in[lantern()]]+[box((1.75,.16,0),(.32,.05,.5),.02,col=OAK[2],d=PLANK)]+crate((1.7,0,1.35),.27,15)+sack((1.75,.22,-1.25)))
def nook(cols,cup):
    seed(1017);o=[box((0,.50,-.55),(.95,.045,.24),.02,col=OAK[2],d=PLANK),box((0,.88,-.80),(.95,.20,.035),.02,rot('x',-10),OAK[2],d=PLANK)]+[box((s*.8,.26,-.6),(.055,.26,.22),.02,col=OAK[0],d=WOOD) for s in(1,-1)]
    for s in(1,-1): o+=[lathe([(0,0),(.30,0),(.40,.42),(.34,.42),(0,.34)],14,cup,(s*1.4,0,-.5))]+bush((s*1.4,.50,-.5),.26,5)+flowers((s*1.4,.66,-.5),.30,16,cols=cols)
    for i in range(14): a=-1.2+2.4*i/13;o+=flowers((np.sin(a)*1.7,.10,.45-np.cos(a)*.2+.4),.14,3,cols=cols)
    return join(o+[lathe([(0,0),(1.15,0),(1.1,.05),(0,.05)],14,WARM[1],(0,0,.0),d=STONE)])
def k_nook0(): return nook(['#ff8f6b','#ffd45e','#ffb347'],'#c5603a')
def k_nook1(): return nook(['#5a9fe0','#8fe4ff','#ffffff'],'#2f63b4')
def k_nook2(): return nook(['#ff7fbd','#b184ff','#ffc2e2'],'#7a4fa8')
def lamp_(c):
    seed(1018);return join([lathe([(0,0),(.24,0),(.20,.16),(.08,.26),(.065,1.2),(.09,1.25),(.055,1.32),(.05,2.25),(0,2.27)],12,OAK[0],d=WOOD),tube(curve([(0,2.2,0),(.10,2.55,0),(.42,2.62,0),(.52,2.42,0)],12),.032,6,GOLD,m=.9),lathe([(0,0),(.10,.02),(.17,.16),(.17,.34),(.08,.46),(0,.50)],12,c,(.52,1.90,0),e=.95),lathe([(.19,.38),(.10,.50),(0,.56)],12,GOLD,(.52,1.90,0),m=.9),hoop(.165,.018,GOLD,2.02,(.52,0))]+flowers((0,.12,0),.34,12)+bush((0,.05,0),.24,4))
def k_lamp0(): return lamp_('#ffc561')
def k_lamp1(): return lamp_('#8fd4ff')
def k_lamp2(): return lamp_('#ff9fd0')
def k_step0():
    seed(1021);return join([rock_(1400+i,(U(.20,.30),.07,U(.18,.26)),70,.9,False,.05).tf((x,.0,z),rot('y',U(0,180))) for i,(x,z) in enumerate(((-.30,-.22),(.28,-.26),(-.02,.12),(.42,.24),(-.44,.30)))])
def k_step1(): seed(1022);return join([box((U(-.05,.05),.045,-.36+.24*i),(.55+U(-.06,.06),.035,.10),.02,rot('y',U(-5,5)),pick(OAK),d=PLANK) for i in range(4)])
def k_step2(): seed(1023);return join([lathe([(0,0),(.25,0),(.24,.05),(0,.06)],9,pick(['#c9a27a','#b58a58']),(x,0,z),d=WOOD) for x,z in((-.28,-.24),(.24,-.10),(-.12,.28))]+flowers((.45,.05,.3),.12,5)+flowers((-.5,.05,.05),.12,5))
def sap(leaf,h,kind):
    seed(1030+kind);o=[tube(curve([(0,-.1,0),(.03,h*.4,0),(0,h*.8,.02)],7),np.linspace(.06,.02,7),6,'#6d4b34',d=BARK)]
    if kind==0: o+=[lathe([(.0,h*(.28+.22*k)),(.55-.13*k,h*(.28+.22*k)),(.05,h*(.62+.22*k)),(0,h*(.64+.22*k))],10,pick(leaf),w=.15) for k in range(3)]
    else: o+=[blob((U(-.35,.35),h*U(.6,1.0),U(-.35,.35)),U(.20,.34),pick(leaf),(1,.8,1),w=.2) for _ in range(11)]
    return join(o)
def k_tree0(): return sap(['#3f8a4a','#4f9a54'],2.0,0)
def k_tree1(): return sap(LEAFS_,1.9,1)
def k_tree2(): return sap(['#ff9fc4','#ffc2dc','#ffd6e8'],1.9,2)
def k_stake(): return join([box((0,.42,0),(.04,.46,.04),.01,col='#e8d0a0',d=WOOD),sheet(lambda u,v:[.04+.42*u,.84-.24*v*(1-.5*u),.05*np.sin(u*5)],7,3,'#ff5a68',True,e=.25,w=.3),orb((0,.92,0),.05,GOLD,8,m=.9)])
def rail(brk):
    seed(1035);o=[post(x,0,.95,.07) for x in(-1.1,1.1)]
    if brk: o+=[beam((-1.1,.7,.05),(.2,.25,.12),.05,OAK),beam((1.1,.40,.05),(.2,.05,.3),.05,OAK),box((.5,.06,.5),(.5,.03,.07),.01,rot('y',25),OAK[2],d=PLANK)]+[orb((-.4+.3*i,.05,.4),.03,STEEL,6) for i in range(3)]
    else: o+=[beam((-1.2,y,.05),(1.2,y,.05),.05,OAK) for y in(.35,.72)]+flowers((-1.1,.1,.1),.25,8)+flowers((1.1,.1,.1),.25,8)
    return join(o)
def k_broken(): return rail(True)
def k_mended(): return rail(False)
def k_barrow():
    seed(1036);o=[box((0,.55,0),(.42,.045,.70),.02,col=OAK[2],d=PLANK)]+[box((s*.44,.70,0),(.03,.13,.70),.01,col=pick(OAK),d=PLANK) for s in(1,-1)]+[beam((s*.38,.55,.6),(s*.30,.92,1.55),.032,OAK) for s in(1,-1)]+[beam((-.30,.92,1.52),(.30,.92,1.52),.03,OAK)]+[m.tf((s*.5,.40,-.1)) for s in(1,-1) for m in[wheel(.38)]]
    return join(o+crate((-.12,.60,-.25),.24,8)+sack((.12,.80,.30),.22)+barrel((.22,.6,-.32),.45))
def k_stall():
    seed(1037);o=table_((0,0,.1),1.0,.42,.85,'#c98a4a')+[post(s*1.0,z,2.25 if z<0 else 1.95,.055) for s in(1,-1) for z in(-.5,.6)];a=stripes(cloth_(lambda u,v:[(u-.5)*2.4,2.36-.40*v-.05*abs(np.sin(u*np.pi*4))*v,-.7+1.55*v],17,7,'#fff1d6'),0,.30,'#fff1d6','#e2843c');a.w=np.zeros(len(a.v));o.append(a)
    for i in range(3): o+=[lathe([(0,0),(.20,0),(.25,.10),(.21,.10),(0,.03)],12,OAK[i],(-.62+.62*i,.89,.1),d=WOOD)]+[orb((-.62+.62*i+U(-.12,.12),1.0+U(0,.05),.1+U(-.12,.12)),.075,['#ff6a4a','#ffd23f','#b06cff'][i],8,e=.1) for _ in range(6)]
    return join(o+banner((-1.0,2.25,.65),(1.0,2.25,.65),['#ff7fbd','#ffd45e','#8fe4ff'],7,.12))
def k_cairn(): seed(1038);return join([rock_(1500+i,(.55-.12*i,.24-.03*i,.5-.11*i),160,.7,i<2,.05).tf((U(-.04,.04),.18+.38*i,U(-.04,.04)),rot('y',i*50)) for i in range(4)]+[gem(.55,.14,6,'#8fe4ff',.45,e=.9).tf((0,1.42,0)),sheet(lambda u,v:[.4+.6*u,1.75-.4*v,.05*np.sin(u*6)],6,3,'#2f63b4',True,w=.3),tube([(.4,0,0),(.4,1.8,0)],.03,5,OAK[2])])
# ---------------------------------------------------------------- dress for horses
def h_flowers(): seed(1040);return join([tube([(np.cos(a)*.36,np.sin(a)*.46,0) for a in np.linspace(0,6.283,20,endpoint=False)],.035,6,'#4f9a3a',closed=True)]+[orb((np.cos(a)*.37,np.sin(a)*.47,U(-.04,.04)),U(.05,.085),pick(BLOOMS),8,(1,1,.7)) for a in np.linspace(0,6.283,22,endpoint=False)])
def h_ribbon(): return join([tube([(np.cos(a)*.35,np.sin(a)*.45,0) for a in np.linspace(0,6.283,20,endpoint=False)],.045,6,'#f4f0e8',closed=True,d=CLOTH)]+[sheet(lambda u,v,s=s:[s*(.03+.07*v)+(u-.5)*.09,-.45-.42*v,.05+.05*np.sin(v*5)],3,6,'#f4f0e8',True,d=CLOTH) for s in(1,-1)]+[lathe([(0,0),(.11,0),(.09,.03),(0,.05)],14,GOLD,m=.9).tf((0,-.46,.05),rot('x',90))])
def h_bells(): return join([tube([(np.cos(a)*.35,np.sin(a)*.45,0) for a in np.linspace(0,6.283,20,endpoint=False)],.04,6,'#8a4f2c',closed=True,d=LEATHER_)]+[orb((np.cos(a)*.38,np.sin(a)*.48,0),.055,GOLD,9,m=.95) for a in np.linspace(3.5,5.95,8)])
# ---------------------------------------------------------------- tools in the hand
def t_rod(): return join([tube(curve([(0,-.3,0),(0,.6,.02),(0,1.4,.10),(0,2.1,.34)],12),np.linspace(.020,.006,12),6,'#a8763c'),lathe([(0,-.02),(.045,-.02),(.045,.02),(0,.02)],10,GOLD,(0,-.05,.05),m=.9),tube([(0,2.1,.34),(0,.4,1.35)],.004,3,'#ffffff'),orb((0,.4,1.35),.05,RED,8)])
def t_broom(): return join([handle(-.55,.95),lathe([(.03,-.55),(.13,-.95),(0,-.95)],10,'#d9b46a',d=CLOTH),hoop(.04,.012,RED,-.58)])
def t_saw(): return join([box((0,.10,.42),(.004,.075,.34),.002,None,STEEL,m=.85),box((0,.08,.02),(.018,.08,.07),.02,None,OAK[1],d=WOOD)])
def t_basket(): seed(1050);return join([lathe([(0,0),(.17,0),(.22,.20),(.20,.20),(0,.05)],14,'#d8a95a',d=CLOTH),tube(curve([(-.21,.18,0),(-.14,.42,0),(.14,.42,0),(.21,.18,0)],10),.014,5,'#b98a42')]+flowers((0,.20,0),.15,12))
def t_pole(): return join([handle(-.7,1.75,.016),orb((0,1.82,0),.055,'#ffc561',8,e=1.),tube([(0,1.62,0),(.12,1.72,0),(.06,1.84,0)],.010,4,GOLD,m=.9)])
def t_scroll(): return join([sheet(lambda u,v:[(u-.5)*.36,(v-.5)*.28,.02*np.sin(u*4)],5,4,PARCH,True),box((0,0,-.01),(.19,.15,.008),.004,col=OAK[2],d=PLANK)]+[box((-.02,.07-.05*i,.022),(.12-.02*i,.006,.002),.001,None,'#7a5a3a') for i in range(4)])
def t_brush(): return join([box((0,0,.05),(.045,.02,.10),.012,col=OAK[2],d=WOOD),box((0,-.035,.05),(.04,.022,.09),.004,None,'#f2e4c4')])
def t_can(): return join([lathe([(0,0),(.11,0),(.12,.20),(.08,.23),(0,.22)],12,TEAL,m=.5),tube([(0,.05,.10),(0,.20,.30)],.018,5,TEAL,m=.5),orb((0,.21,.31),.04,TEAL,7,m=.5),tube(curve([(0,.22,-.05),(0,.34,-.02),(0,.24,.09)],7),.012,4,GOLD,m=.9)])
# ---------------------------------------------------------------- ships
def hull(L,B,D,F,col,stripe,plank=9,sheer=.35,two=True):
    """L half length, B half beam, D draught, F freeboard. Returns pieces and the outline functions"""
    w=lambda t:B*np.sin(np.pi*np.clip(.06+.90*t,0,1))**.62;ky=lambda t:-D+D*1.9*abs(t-.47)**2.6*4;dk=lambda t:F+sheer*F*abs(t-.42)**2*7
    H=sheet(lambda u,v:(lambda t,a:[np.sin(a)*w(t)*(1.03-.10*np.cos(a)),ky(t)+(dk(t)-ky(t))*(1-np.cos(a)),(t-.5)*2*L])(v,(u-.5)*np.pi),15,23,col,True,d=PLANK);k=(np.floor(H.v[:,1]*plank/max(.5,F+D))%2)[:,None];H.c=np.clip(H.c*(.88+.18*k),0,1);b=np.clip((H.v[:,1]+.02)/-.12,0,1)[:,None];H.c=H.c*(1-b)+rgb(stripe)*b
    T=np.linspace(0,1,21);o=[H]+[tube([(s*w(t)*1.03,dk(t)+.02,(t-.5)*2*L) for t in T],.03+.022*B,6,GOLD,m=.85) for s in(1,-1)]+[tube([(0,ky(t)-.05,(t-.5)*2*L) for t in T],.05+.025*B,6,OAK[0],d=WOOD)]
    return o,w,ky,dk
def deck_(w,dk,L,y,col='#c08f58'): return sheet(lambda u,v:[(u-.5)*2*w(.06+.88*v)*.97,dk(.06+.88*v)-y,(v-.5)*2*L*.88],5,15,col,True,d=PLANK)
def s_row():
    seed(1060);o,w,ky,dk=hull(1.9,.72,.28,.42,'#c98a4a','#2c6a78',5);o+=[up(sheet(lambda u,v:[(u-.5)*2*w(.12+.76*v)*.8,-.02,(v-.5)*2*1.45],3,9,'#a8763c',False,d=PLANK))]+[box((0,.26,z),(w(.5+z/3.8)*.95,.03,.13),.01,col=OAK[2],d=PLANK) for z in(-.95,0,.85)]
    for s in(1,-1): o+=[tube([(s*.25,.50,-.1),(s*1.1,.34,.15),(s*1.75,.05,.35)],.025,6,'#e8d0a0',d=WOOD),box((s*1.85,.02,.38),(.20,.012,.08),.01,rot('y',s*-20),'#5a9fe0',d=WOOD)]
    return join(o+[m.tf((0,.95,-1.6),None,.9) for m in[lantern()]]+[tube([(0,.5,-1.65),(0,1.2,-1.65)],.025,5,OAK[1]),coil((0,.33,1.35),.15,3,.022)])
def mast(z,h,wd,y0,cols,w,L,low): 
    o=[tube([(0,y0,z),(0,h*.6,z),(0,h+.5,z)],[.05*wd+.02,.045*wd,.022*wd],8,OAK[1],d=WOOD),orb((0,h+.58,z),.05*wd,GOLD,10,m=1.),tube([(-wd,h-.25,z+.1),(wd,h-.25,z+.1)],.028*wd,6,OAK[2]),tube([(-wd*.94,low,z+.1),(wd*.94,low,z+.1)],.025*wd,6,OAK[2])]
    S_=cloth_(lambda u,v:[(u-.5)*2*wd*(1-.05*v),h-.28-(h-.28-low)*v,z+.14+.36*wd*np.sin(np.pi*v)*np.sin(np.pi*(.08+.84*u))],17,12,cols[0]);k=(np.floor((S_.v[:,0]+9)/(wd*.25))%2)[:,None];S_.c=rgb(cols[0])*(1-k)+rgb(cols[1])*k;S_.w=np.clip((h-S_.v[:,1])*.05,0,.3)
    return o+[S_]+[tube([(s*w(.5+z/2/L)*.98,low*.42,z-.4),(0,h,z)],.012,4,ROPE) for s in(1,-1)]+[sheet(lambda u,v:[.03,h+.52-.16*v+.05*np.sin(u*6),z-.8*u],7,3,RED,True,d=CLOTH)]
def s_cargo():
    seed(1061);L=4.6;o,w,ky,dk=hull(L,1.65,.75,.95,'#8f5a32','#3f7a4a',8);o+=[deck_(w,dk,L,.16)]+mast(.5,6.0,1.95,.8,['#fff1d6','#4f9a6a'],w,L,2.2)
    o+=[wall((0,1.35,-2.9),(.85,.55,.75),CREAM,PLANK)]+[q.tf((0,0,-2.9)) for q in groof(1.7,1.5,.7,1.9,'#3f7a4a',.2,.08,False)]+[q.tf((0,.82,-2.12)) for q in adoor(.6,.95,'#c5603a')]+crate((.7,.85,1.7),.32,9)+crate((-.55,.85,2.2),.28,-14)+crate((.0,.85,2.9),.24,30)+barrel((-.85,.85,-.7),.85)+barrel((.85,.85,-.9),.85)+sack((-.7,1.02,1.4),.26)+sack((.25,1.02,2.2),.24)
    return join(o+[m.tf((0,2.1,-4.2),None,1.5) for m in[lantern()]]+[tube([(0,1.4,-4.25),(0,2.4,-4.25)],.035,5,OAK[1])]+fins(1.5,((1.2,1.7),),.55))
def fins(b,L_,y):
    o=[]
    for s in(1,-1):
        for z,l in L_: C_=curve([V(s*b,y,z+.4),V(s*(b+l*.6),y+.35,z+.1),V(s*(b+l),y+.55,z-.7)],10);o+=[tube(C_,np.linspace(.08,.025,10),6,GOLD,m=.9),sheet(lambda u,v:C_[int(round(u*9))]+V(0,-.08*v,-(1.35*(1-.55*u))*v),10,5,'#f6e2b4',True,d=CLOTH)]
    return o
def s_great():
    """the pride of the yard: three masts, stern castle, a dragon at the bow"""
    seed(1062);L=8.6;o,w,ky,dk=hull(L,2.75,1.35,1.75,'#7a4a2c','#2f63b4',11,.42);o+=[deck_(w,dk,L,.22)]+[tube([(s*w(t)*1.05,dk(t)-.55,(t-.5)*2*L) for t in np.linspace(.02,.98,21)],.07,6,'#f0e2c0') for s in(1,-1)]
    for s in(1,-1): o+=[tube([(s*w(t),dk(t),(t-.5)*2*L),(s*w(t),dk(t)+.6,(t-.5)*2*L)],.04,5,OAK[2]) for t in np.linspace(.10,.90,16)]+[tube([(s*w(t),dk(t)+.6,(t-.5)*2*L) for t in np.linspace(.10,.90,17)],.055,6,OAK[1],d=WOOD)]+[orb((s*w(t)*1.0,dk(t)-1.0,(t-.5)*2*L),.17,'#ffc561',10,(.4,1,1),e=.9) for t in(.30,.42,.54,.66)]
    o+=mast(4.0,9.6,2.7,1.6,['#fff6e4','#3f7fe0'],w,L,3.3)+mast(.2,11.6,3.3,1.5,['#fff6e4','#3f7fe0'],w,L,3.4)+mast(-3.6,9.0,2.5,1.6,['#fff6e4','#3f7fe0'],w,L,4.6)+[star_((0,7.3,1.62),.75,GOLD,.3)]
    o+=[wall((0,2.6,-6.2),(1.9,.95,1.5),CREAM,PLASTR)]+[m.tf((0,1.65,-6.2)) for m in frame(1.9,1.5,.05,1.85,4,3)]+[box((0,3.62,-6.2),(2.15,.07,1.8),.03,col=OAK[2],d=PLANK)]+[beam((s*2.1,4.25,-7.9),(s*2.1,4.25,-4.5),.055,OAK) for s in(1,-1)]+[beam((-2.1,4.25,-7.9),(2.1,4.25,-7.9),.055,OAK)]+[box((s*2.1,3.95,z),(.035,.30,.035),.01,col=OAK[1],d=WOOD) for s in(1,-1) for z in np.linspace(-7.9,-4.5,7)]
    o+=[q.tf((x,2.15,-7.72),rot('y',180)) for x in(-1.0,0,1.0) for q in awin(.6,.8,stone_=False)]+[q.tf((0,1.65,-4.68)) for q in adoor(.85,1.4,'#7a2f3c')]+[m.tf((s*2.0,4.7,-7.8),None,2.0) for s in(1,-1) for m in[lantern()]]+[m.tf((0,4.35,-5.2),rot('y',90)) for m in[rim(.42,.05,OAK[0],m=0).tf((0,0,0),rot('z',90))]]
    # figurehead and bowsprit
    o+=[tube(curve([(0,2.6,8.0),(0,3.6,8.9),(0,4.7,8.8),(0,5.3,9.4),(0,5.15,10.3)],18),np.linspace(.34,.05,18),9,GOLD,m=.9),orb((0,5.25,9.65),.27,GOLD,12,(1,.8,1.3),m=.9)]+[tube(curve([(s*.12,5.4,9.45),(s*.3,5.9,9.1),(s*.35,6.2,8.6)],8),np.linspace(.07,.015,8),6,GOLD,m=.9) for s in(1,-1)]+[orb((s*.17,5.34,9.85),.05,'#8fe4ff',7,e=1.) for s in(1,-1)]+[sheet(lambda u,v,s=s:[s*(.25+1.5*u),4.1+.9*u-1.2*v*(1-u),8.7-1.6*u],7,5,GOLD,True,m=.6) for s in(1,-1)]
    return join(o+fins(2.5,((3.2,3.4),(-1.4,3.0)),1.0)+crate((1.1,1.7,1.9),.40,8)+crate((-1.2,1.7,2.3),.36,20)+barrel((1.5,1.7,-1.6),1.1)+barrel((-1.5,1.7,-1.4),1.1)+[coil((.4,1.75,5.6),.36,4,.05)])
def ribs():
    """skeleton of a ship on the slip, one metre of half length: scaled for each of them"""
    seed(1063);w=lambda t:.36*np.sin(np.pi*np.clip(.06+.90*t,0,1))**.62;ky=lambda t:-.12+.9*abs(t-.47)**2.6;dk=lambda t:.21+.09*abs(t-.42)**2*7
    o=[tube([(0,ky(t)-.01,(t-.5)*2) for t in np.linspace(0,1,17)],.022,6,OAK[0],d=WOOD)]
    for t in np.linspace(.07,.93,13): o.append(tube([(np.sin(a)*w(t)*1.02,ky(t)+(dk(t)-ky(t))*(1-np.cos(a)),(t-.5)*2) for a in np.linspace(-1.57,1.57,13)],.012,5,pick(['#d9a86a','#c49a66']),d=WOOD))
    return join(o+[tube([(s*w(t)*1.0,dk(t),(t-.5)*2) for t in np.linspace(.03,.97,17)],.011,5,OAK[2]) for s in(1,-1)]+[tube([(s*w(t)*.88,ky(t)+(dk(t)-ky(t))*.45,(t-.5)*2) for t in np.linspace(.06,.94,17)],.009,5,OAK[2]) for s in(1,-1)])
def s_ribs(): return ribs()
def w_slip():
    """slipway: two long rails down into the water (+z), cradle blocks, a crane, a timber pile and an open workshop"""
    seed(1064);S=lambda z:.55-.085*(z+6) if z>-6 else .55
    o=[beam((s*1.15,S(z)-.35,z),(s*1.15,S(z+3.2)-.35,z+3.2),.15,OAK) for s in(1,-1) for z in np.arange(-6,9,3)]+[box((0,S(z)-.55,z),(1.7,.09,.13),.02,None,pick(OAK),d=WOOD) for z in np.arange(-5.8,11.6,1.15)]+[box((s*1.5,S(z)-1.6,z),(.13,1.1,.13),.02,None,pick(OAK),d=WOOD) for s in(1,-1) for z in np.arange(-1,12,2.6)]
    o+=[tube([(-3.6,-.3,1.0),(-3.6,6.4,1.0)],.17,9,OAK[1],d=WOOD),beam((-3.6,5.9,1.0),(.6,7.2,1.0),.12,OAK),beam((-3.6,4.2,1.0),(-1.4,6.55,1.0),.08,OAK),tube([(.5,7.1,1.0),(.5,4.7,1.0)],.02,4,ROPE),orb((.5,4.6,1.0),.12,GOLD,8,m=.9),lathe([(0,0),(.40,0),(.40,.55),(0,.55)],14,OAK[2],(-3.6,.9,1.35),d=WOOD)]+[tube([(-3.6+np.cos(a)*.0,1.2,1.9),(-3.6+np.cos(a)*.55,1.2+np.sin(a)*.55,1.95)],.03,5,OAK[0]) for a in np.arange(0,6.2,1.57)]
    o+=[m.tf((4.2,.3,-4.6),rot('y',-90)) for m in shed(2.2,1.3,2.3,2.9,TEAL,1065)]+table_((4.2,.3,-4.6),.42,1.3,.84)+[box((4.2,1.2,-4.6+.5*i),(.10,.03,.22),.01,rot('y',20*i),'#e0b377',d=PLANK) for i in range(-2,3)]
    for i in range(12): o.append(tube([(-4.4+.36*(i%4)+.18*(i//4),.22+.30*(i//4),-6.2),(-4.4+.36*(i%4)+.18*(i//4),.22+.30*(i//4),-2.9)],.16,8,pick(['#c49a66','#b58a58']),d=BARK))
    return join(o+barrel((3.0,.3,-2.6))+[coil((2.6,.36,-1.8),.36,4,.05)]+[m.tf((-2.6,.2,-5.6)) for m in lampost_((0,0),2.7)]+sum([[box((x,.36+.07*i,-6.6),(.9,.03,.14),.01,rot('y',U(-3,3)),pick(['#e0b377','#d9a86a']),d=PLANK) for i in range(5)] for x in(1.6,)],[]))
# ---------------------------------------------------------------- the deep mine
DW,DL=17.0,62.0
def dy(z):
    """floor height of the deep hall by distance from its mouth: three terraces joined by ramps"""
    z=np.asarray(z,float);return -np.interp(z,[0,9,18,25,33,40,48,55,70],[0,3.5,7,7,14,14,14,21,21]) if False else np.interp(z,[0,3,13,25,33,44,52,70],[0,0,-7,-7,-13,-13,-19,-19])
def deephall():
    """great cavern below the old mine. The mouth is at the origin, the hall runs to -z and steps down 19 m"""
    seed(1070);N,M_=41,64;A=np.linspace(-.20,np.pi+.20,N);P=np.zeros((M_,N,3))
    for i in range(M_):
        z=DL*i/(M_-1);t=i/(M_-1);r=3.2+(DW-3.2)*min(1,max(0,(z-1.5)/11))**.7;r*=(1 if t<.90 else np.sqrt(max(.04,1-((t-.90)/.10)**2*.95)))*(1+.05*np.sin(z*.55));h=4.4+(15.5-4.4)*min(1,max(0,(z-3)/16))**.8;h*=1 if t<.88 else .55+.45*(1-(t-.88)/.12)
        for j,a in enumerate(A): k=1+.17*(fbm(np.array([[np.cos(a)*r*.22,np.sin(a)*h*.22,z*.2]]),1.,3,19)[0]*2-.6);P[i,j]=(np.cos(a)*r*k,max(-1.2,np.sin(a)*h*k)+dy(z),-z)
    H=sheet(lambda u,v:P[int(round(u*(M_-1))),int(round(v*(N-1)))],M_,N,'#7d7298',False,d=ROCK)
    if (H.n*(V(0,-4,-30)-H.v)).sum(1).mean()<0: H.f=H.f[:,::-1];H.n=-H.n
    z=-H.v[:,2];nz=fbm(H.v,.35,4,3)[:,None];C=[rgb('#66749a'),rgb('#a5694c'),rgb('#9a7a3c'),rgb('#4a4f9a')];tone=lambda z:(lambda a,b,c:C[0]*(1-a)+(C[1]*(1-b)+(C[2]*(1-c)+C[3]*c)*b)*a)(np.clip((z-3)/9,0,1)[:,None],np.clip((z-24)/8,0,1)[:,None],np.clip((z-43)/8,0,1)[:,None]);H.c=np.clip(tone(z)*(.72+.75*nz),0,1);o=[H]
    F=up(sheet(lambda u,v:[(u-.5)*2*(DW+1.5),dy(v*DL)+.04+.05*np.sin(u*37+v*19)*np.sin(v*61),-v*DL],33,63,'#7a6a5e',False,d=ROCK));zf=-F.v[:,2];F.c=np.clip(tone(zf)*.95*(.82+.55*fbm(F.v,.6,3,5)[:,None]),0,1);o.append(F)
    # kerbs and rails of the road, timber gates at each terrace, lamps on chains
    Z=np.linspace(-1,57,59);o+=[tube([(s*.48,dy(max(0,z))+.13,-z) for z in Z],.045,6,STEEL,m=.85) for s in(1,-1)]+[box((0,float(dy(max(0,z)))+.07,-z),(.85,.045,.12),.02,None,pick(OAK),d=WOOD) for z in np.arange(-1,57,.95)]
    for q,w_,h_ in((1.2,2.9,3.9),(13.5,5.2,5.6),(32.6,5.2,5.6),(51.6,5.2,5.6)): y=dy(q);o+=[box((s*w_,y+h_/2,-q),(.24,h_/2+.1,.24),.06,col=pick(OAK),d=WOOD) for s in(1,-1)]+[box((0,y+h_+.1,-q),(w_+.6,.26,.26),.06,col=pick(OAK),d=WOOD)]+[beam((s*w_,y+h_-1.2,-q),(s*(w_-1.2),y+h_,-q),.12,OAK) for s in(1,-1)]+[m.tf((s*(w_-.4),y+h_-.7,-q+.3),None,1.8) for s in(1,-1) for m in[lantern()]]
    # stalactites, pillars where roof meets floor, boulders by the walls
    for i in range(46): z=U(8,56);x=U(-11,11);o.append(gem(U(.8,3.2),U(.16,.42),6,pick(['#8b7f92','#7a7098']),.75).tf((x,dy(z)+14.2-.055*x*x-U(0,.6),-z),rot('x',180)))
    for x,z,r in((-9.5,20,1.1),(10,38,1.2),(-10.5,41,1.0),(9.0,22,.9)): y=dy(z);o.append(lathe([(r*1.9,-.4),(r*1.15,1.6),(r*.75,4.5),(r*.62,7),(r*.9,10),(r*2.0,13.5)],14,'#7f7390',(x,y,-z),d=ROCK))
    for i in range(34): s=1 if i%2 else -1;z=U(6,55);x=s*U(11,14.5);r=U(.5,1.3);o.append(rock_(1600+i,(r,r*.8,r),150,.5,False,.10).tf((x,dy(z)+r*.2,-z),rot('y',U(0,180))))
    # a little underground stream with glowing mushrooms on the second terrace
    o.append(up(sheet(lambda u,v:[-7.4+(u-.5)*1.7+.7*np.sin(v*7),dy(26+v*5)+.10,-(25.5+v*17)],5,19,'#3fb8d8',False,e=.55)))
    for i in range(30): z=U(25,43);x=-7.4+.7*np.sin((z-25.5)/17*7)+(1 if i%2 else -1)*U(1.1,2.0);h=U(.18,.55);o+=[tube([(x,dy(z),-z),(x,dy(z)+h,-z)],.03,5,'#e8e0f0'),lathe([(h*.45,0),(h*.3,h*.22),(0,h*.32)],9,pick(['#8ff0ff','#ffc561','#c9a8ff']),(x,dy(z)+h,-z),e=.8)]
    for i in range(16): s=1 if i%2 else -1;z=U(45,57);o+=[m.tf((s*U(8,13),dy(z)-.1,-z),rot('z',s*U(4,20)),U(1.2,2.4)) for m in crystal_cluster(6,1.7,.24,['#a9b4ff','#c9d4ff','#8ff0ff'],1700+i,.45,.8)]
    # work places: table, stores, hoist
    o+=[m.tf((6.4,dy(16),-16.5)) for m in table_((0,0,0),1.0,.5)+crate((1.8,0,.1),.42,9)+crate((1.9,.84,.1),.32,30)+barrel((-1.6,0,.2))]+[m.tf((-4.2,dy(36),-36)) for m in crate((0,0,0),.45,4)+barrel((.9,0,.2))+barrel((1.4,0,-.5))]
    return join(o)
def v_copper(): return vein(1080,'#ff9a5a',False,10)
def v_amber():
    seed(1081);o=[rock_(1081,(1.0,.85,.8),700,.45,False,.055)];q=np.random.default_rng(1081)
    for i in range(9): a=q.uniform(-2.2,2.2);y=q.uniform(-.05,.8);d=norm(V(np.sin(a),y,np.cos(a))[None])[0];o.append(blob(d*V(.86,.76,.70),q.uniform(.13,.27),'#ffb02e',(1,1.15,1),e=.7))
    return join(o)
def v_moon(): return vein(1082,'#c4ccff',True,11)
def ore_big(c): return join([m.tf((0,0,0),None,1.0) for m in crystal_cluster(8,1.5,.24,c,1090,.4,.9)]+[rock_(1091,(.7,.3,.6),180,.5,False,.08)])
def fossil():
    """an ancient dragon asleep in the stone: skull, neck, ribs, tail. Curled along +x"""
    seed(1092);o=[];B='#f0e2c4';P=curve([V(4.6,.55,-.2),V(3.6,.75,.6),V(2.4,.70,.9),V(1.0,.80,.5),V(-.8,.85,0),V(-2.6,.65,.1),V(-4.0,.45,.8),V(-4.6,.30,1.9),V(-4.0,.20,2.9)],34)
    for i,p in enumerate(P): t=i/33;r=.10+.13*np.sin(np.pi*min(1,t*1.15));o+=[orb(p,r,B,8,(1,.9,1)),gem(.24+.2*np.sin(np.pi*t),r*.45,4,B,.8).tf(p+V(0,r*.6,0))]
    for i in range(9): c=P[11+i];l=1.0+.55*np.sin(np.pi*(i+.5)/9);o+=[tube(curve([c,c+V(-.10,.10,s*l*.6),c+V(-.05,-.35,s*l*.95),c+V(.05,-.75,s*l*.72)],9),np.linspace(.075,.03,9),6,B) for s in(1,-1)]
    o+=[sculpt(union([ell((5.2,.62,-.45),(.55,.32,.36)),ell((5.85,.50,-.72),(.52,.20,.24))],.12),(4.4,0,-1.4),(6.6,1.2,.2),.05,700,B)]+[tube(curve([(4.95,.80,-.45+s*.25),(4.5,1.15,-.35+s*.45),(4.0,1.25,-.2+s*.5)],8),np.linspace(.09,.02,8),6,B) for s in(1,-1)]+[orb((5.38,.72,-.50+s*.26),.09,'#8fe4ff',8,e=.9) for s in(1,-1)]
    for s in(1,-1):
        q=V(1.6,.6,.7);e=q+V(-.6,.35,s*2.0);o.append(tube([q,e],.10,7,B))
        for k in range(4): f=e+V(-1.9+.75*k,-.45,s*(1.1+.45*np.sin(k*1.1)));o.append(tube(curve([e,(e+f)/2+V(0,.2,0),f],8),np.linspace(.07,.02,8),6,B))
    return join(o)
def k_rubble(): seed(1093);return join([rock_(1800+i,(U(.5,1.0),U(.4,.7),U(.5,.9)),130,.5,False,.08).tf((U(-2.0,2.0),U(.0,.5),U(-1.4,1.4)),rot('y',U(0,180))) for i in range(15)])
def geode(opn):
    seed(1094);o=[]
    for s in(1,-1):
        S_=sheet(lambda u,v:(lambda a,b:[s*(.12+np.sin(b)*np.cos(a)*2.3)*1. if np.cos(a)>0 else s*.12,2.0+np.cos(b)*2.3,np.sin(b)*np.sin(a)*2.0])((u-.5)*np.pi,v*np.pi),15,15,'#6d6480',True,d=ROCK);Q=rot('z',-s*(38 if opn else 0));part=[S_]
        if opn:
            q=np.random.default_rng(1095+s)
            for i in range(44): a=q.uniform(0,6.28);r=2.0*np.sqrt(q.uniform());part.append(gem(q.uniform(.4,1.1)*(1.25-r*.35),q.uniform(.10,.2),6,['#c9a8ff','#8ff0ff','#ffd6f4','#a9b4ff'][i%4],.5,e=.85).tf((s*.45,2.0+np.cos(a)*r,np.sin(a)*r*.86),rot('z',s*90)@rot('x',q.uniform(-16,16))))
        o+=[m.tf((s*(1.5 if opn else 0),(-.25 if opn else 0),0),Q) for m in part]
    if not opn: o+=[tube([(.0,2.0+np.cos(a)*(2.34+.05*np.sin(a*9)),np.sin(a)*2.04) for a in np.linspace(0,6.283,40,endpoint=False)],.05,5,'#c9a8ff',closed=True,e=1.)]
    else: o+=[m.tf((0,-.2,0),None,3.0) for m in crystal_cluster(11,1.5,.22,['#ffffff','#ffd6f4','#c9f4ff'],1096,.5,1.)]
    return join(o+[rock_(1820+i,(U(.4,.8),U(.3,.5),U(.4,.8)),100,.5,False,.08).tf((np.sin(a)*2.4,.1,np.cos(a)*2.2)) for i,a in enumerate(np.linspace(0,6.28,9,endpoint=False))])
def k_geode0(): return geode(False)
def k_geode1(): return geode(True)
def k_cart():
    seed(1097);o=[box((0,.42,0),(.56,.06,.86),.03,col=OAK[0],d=PLANK)]+[box((s*.60,.74,0),(.045,.32,.90),.02,rot('z',-s*8),'#2f63b4',d=PLANK) for s in(1,-1)]+[box((0,.74,s*.88),(.56,.32,.045),.02,rot('x',s*7),'#2f63b4',d=PLANK) for s in(1,-1)]+[tube([(-.66,1.05,-.94),(.66,1.05,-.94),(.66,1.05,.94),(-.66,1.05,.94)],.04,6,GOLD,closed=True,m=.9),box((0,.62,-.25),(.48,.05,.26),.03,None,'#a8522f',d=LEATHER_)]+[tube([(x,.18+np.sin(a)*.17,z+np.cos(a)*.17) for a in np.linspace(0,6.283,16,endpoint=False)],.045,6,STEEL,closed=True,m=.8) for x in(.46,-.46) for z in(.5,-.5)]
    return join(o+[m.tf((0,1.05,1.05),None,1.3) for m in[lantern()]])
def k_deeplamp(): seed(1098);return join([tube([(0,0,0),(0,3.4,0)],.09,8,OAK[1],d=WOOD),lathe([(0,0),(.32,0),(.24,.2),(0,.24)],12,WARM[1],d=STONE),blob((0,3.75,0),.42,'#ffb02e',(1,1.15,1),e=1.),rim(.44,.03,GOLD,3.45),rim(.30,.03,GOLD,4.15)]+[tube([(np.cos(a)*.44,3.45,np.sin(a)*.44),(np.cos(a)*.30,4.15,np.sin(a)*.30)],.02,5,GOLD,m=.9) for a in np.arange(0,6.2,1.57)])
def k_moonwell(): seed(1099);return join([lathe([(1.3,0),(1.3,.65),(1.05,.65),(1.0,.35),(0,.33)],20,'#8b86b0',d=STONE),lathe([(1.04,.52),(0,.52)],20,'#a9b8ff',e=.8)]+[m.tf((np.cos(a)*1.15,.6,np.sin(a)*1.15),rot('z',-np.cos(a)*14)@rot('x',np.sin(a)*14),.8) for a in np.arange(0,6.2,1.05) for m in crystal_cluster(3,1.4,.18,['#c4ccff','#ffffff'],int(1200+a*10),.2,.9)])
ALL={k:v for k,v in list(globals().items()) if callable(v) and k[:2] in('w_','k_','h_','t_','s_') and v.__module__==__name__}
ALL={(k+'@tool' if k[:2]=='t_' else k):v for k,v in ALL.items()};DEEP=dict(deephall=deephall,v_copper=v_copper,v_amber=v_amber,v_moon=v_moon,fossil=fossil,k_rubble=ALL.pop('k_rubble'),k_geode0=ALL.pop('k_geode0'),k_geode1=ALL.pop('k_geode1'),k_cart=ALL.pop('k_cart'),k_deeplamp=ALL.pop('k_deeplamp'),k_moonwell=ALL.pop('k_moonwell'));SET={**ALL,**DEEP}
def make(k):
    np.random.seed(1)
    try: m=SET[k]()
    except Exception:
        import traceback;print('FAIL',k,traceback.format_exc()[-600:],flush=True);return None
    s=float(np.ptp(m.v,0).max())
    if '@' not in k: bake_ao(m,14 if s>12 else 18,min(1.8,max(.25,s*.25)),.75,None if k in('deephall','s_ribs','w_slip') or k.startswith('s_') else -.02);m.ao=.30+.70*m.ao
    return m
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    ks=sys.argv[1].split(',') if len(sys.argv)>1 else list(SET)
    with ProcessPoolExecutor(3) as ex: ms=dict(zip(ks,ex.map(make,ks)))
    for k,m in ms.items():
        if m is not None: print(k,len(m.f),m.v.min(0).round(1),m.v.max(0).round(1))
    if any(m is None for m in ms.values()): sys.exit(1)
    if len(sys.argv)<2 or os.environ.get('WRITE'):
        for f,S_ in(('crew',ALL),('deep',DEEP)): write_glb(OUT+f+'.glb',{k:ms[k] for k in S_});print(f,os.path.getsize(OUT+f+'.glb')//1024,'KB')
