"""The dig: a bed of sand under the northern cliff, the camp next to it, an old giant in seven parts, five small finds and the stand they are shown on.
Skeleton parts share one space: feet on y=0, head towards +z. d_* are the same bones lying on their side, low and small enough for the bed. usage: dig.py [name,name]"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from more import *
from frontier import cloth_,orb,sway
B1,B2,B3,DK='#f1e6c8','#e2cf9f','#cbb27c','#4a3626'
def bone(pts,r,n=8,c=B1): return tube(pts,r,n,c)
def long_(a,b,r,c=B1,bend=(0,0,0)):
    """a limb bone: thick at both ends, thin in the middle"""
    a,b=V(*a),V(*b);t=np.array([0,.06,.16,.35,.6,.82,.94,1.]);k=np.array([.55,1.35,1.15,.72,.68,1.05,1.3,.5]);P=[a+(b-a)*u+V(*bend)*np.sin(u*np.pi) for u in t];return tube(P,r*k,9,c)
def vert(p,r,up=(0,1,0),h=1.,side=1.):
    p=V(*p);u=norm(V(*up)[None])[0];o=[orb(p,r,tn(B1,.03),8,(1,1,.8)),tube([p+u*r*.6,p+u*r*(1.2+.7*h),p+u*r*(1.5+1.5*h)+V(0,0,-r*.5*h)],[r*.42,r*.34,r*.12],5,B2)]
    if side: o+=[tube([p+V(s*r*.6,0,0),p+V(s*r*(1+.9*side),r*.15,-r*.2)],[r*.34,r*.14],5,B2) for s in(1,-1)]
    return o
def along(P,n):
    P=np.array(P,float);d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];from scipy.interpolate import CubicSpline;f=CubicSpline(d,P);u=np.linspace(0,d[-1],n);return f(u),norm(f(u,1))
def upof(t): return norm((V(0,1,0)-t*t[1])[None])[0]
def f_skull():
    seed(1501);c=V(0,3.16,2.34);R=rot('x',14);o=[orb((0,.05,-.02),.25,B1,14,(.92,.80,1.08)),tube([(0,.0,.12),(0,-.02,.36),(0,-.06,.60),(0,-.09,.74)],[.205,.165,.125,.05],12,B1),tube([(0,.13,.10),(0,.09,.40),(0,.02,.68)],[.07,.06,.03],7,B2)]
    for s in(1,-1):
        o+=[orb((s*.175,.07,.13),.085,DK,10,(.55,1,1)),tube([(s*.19,.07+.10*np.sin(a),.13+.10*np.cos(a)) for a in np.linspace(0,2*np.pi,15)],.024,6,B2),orb((s*.05,.015,.68),.022,DK,8),tube([(s*.13,.17,-.08),(s*.22,.33,-.30),(s*.24,.40,-.58),(s*.19,.40,-.80)],[.062,.052,.034,.008],8,B3),tube([(s*.20,-.03,-.02),(s*.23,-.02,-.20),(s*.17,.08,-.30)],[.03,.035,.02],6,B2)]
        for k in range(7): z=.24+k*.068;o+=[tube([(s*(.150-.012*k),-.10-.006*k,z),(s*(.150-.012*k),-.165-.004*k-(.03 if k in(1,4) else 0),z+.012)],[.018,.003],5,'#fff8e4')]
        o+=[tube([(s*.185,-.12,-.10),(s*.165,-.235,.14),(s*.11,-.27,.42),(s*.02,-.27,.64)],[.05,.05,.042,.034],8,B1)]
        for k in range(5): z=.22+k*.085;o+=[tube([(s*(.150-.022*k),-.225-.008*k,z),(s*(.148-.022*k),-.165-.008*k,z+.01)],[.016,.003],5,'#fff8e4')]
    return join(o).tf(c,R)
def f_neck():
    seed(1502);P,T=along([(0,2.02,1.02),(0,2.28,1.42),(0,2.66,1.72),(0,3.03,2.05)],8);return join([q for i,(p,t) in enumerate(zip(P,T)) for q in vert(p,.135-.006*i,upof(t),.7,.7)])
def f_ribs():
    seed(1503);P,T=along([(0,1.86,-.52),(0,2.0,-.1),(0,2.06,.4),(0,2.0,.92)],9);o=[q for p,t in zip(P,T) for q in vert(p,.15,upof(t),1.25,.6)]
    for i,p in enumerate(P):
        if i==0: continue
        k=[0,.55,.8,.95,1.05,1.05,.98,.85,.68][i];lean=-.16+.03*i
        for s in(1,-1): o.append(tube([p+V(s*.10,.02,0),p+V(s*.36*k,-.04,lean*.3),p+V(s*.56*k,-.38*k,lean*.8),p+V(s*.50*k,-.78*k,lean*.9+.02),p+V(s*.20*k,-1.04*k,lean+.12)],[.045,.052,.046,.04,.028],7,tn(B1,.03)))
    o.append(tube([(0,.98,.16),(0,.96,.45),(0,1.08,.78)],[.05,.075,.05],8,B2));return join(o)
def f_hips():
    seed(1504);P,T=along([(0,1.70,-1.22),(0,1.78,-.95),(0,1.85,-.70)],3);o=[q for p,t in zip(P,T) for q in vert(p,.16,upof(t),.9,.8)]
    for s in(1,-1): o+=[tube([(s*.12,1.86,-.72),(s*.30,1.98,-.70),(s*.36,1.88,-.95),(s*.34,1.62,-1.02)],[.05,.095,.11,.10],9,B1),tube([(s*.34,1.62,-1.02),(s*.24,1.34,-1.30),(s*.10,1.20,-1.46)],[.085,.055,.045],8,B1),tube([(s*.34,1.62,-1.0),(s*.22,1.32,-.78),(s*.05,1.24,-.66)],[.08,.055,.045],8,B1)]
    return join(o)
def toes(x,z,s,n=3,l=.26): return [q for k in range(n) for a in[(k-(n-1)/2)*.42] for q in[tube([(x,.10,z),(x+np.sin(a)*l*.55,.075,z+np.cos(a)*l*.55),(x+np.sin(a)*l,.045,z+np.cos(a)*l)],[.042,.036,.03],6,B1),tube([(x+np.sin(a)*l,.05,z+np.cos(a)*l),(x+np.sin(a)*(l+.07),.05,z+np.cos(a)*(l+.07)),(x+np.sin(a)*(l+.13),.004,z+np.cos(a)*(l+.13))],[.03,.022,.003],6,B3)]]
def hind(s): x=s*.42;return [long_((s*.36,1.58,-1.0),(x+s*.02,.92,-.72),.088),long_((x+s*.02,.90,-.74),(x,.34,-1.10),.066),long_((x+s*.06,.88,-.80),(x+s*.05,.36,-1.14),.036,B2),long_((x,.34,-1.10),(x,.09,-.98),.052,B2),orb((x,.34,-1.12),.075,B2,8)]+toes(x,-.98,s)
def fore(s): x=s*.44;return [tube([(s*.30,1.98,.42),(s*.44,1.70,.62),(s*.46,1.42,.86)],[.03,.13,.08],8,B1).tf((0,0,0)),long_((s*.46,1.42,.86),(x+s*.03,.82,.58),.076),long_((x+s*.03,.80,.58),(x,.28,.80),.055),long_((x+s*.07,.78,.54),(x+s*.05,.28,.77),.032,B2),orb((x,.27,.80),.062,B2,8),long_((x,.26,.80),(x,.09,.86),.045,B2)]+toes(x,.86,s,3,.22)
def f_hind(): seed(1505);return join(hind(1)+hind(-1))
def f_fore(): seed(1506);return join(fore(1)+fore(-1))
def f_tail():
    seed(1507);P,T=along([(0,1.64,-1.40),(0,1.42,-1.85),(0,1.18,-2.5),(0,1.10,-3.2),(0,1.30,-3.95)],15);return join([q for i,(p,t) in enumerate(zip(P,T)) for q in vert(p,.145-.0083*i,upof(t),1-.05*i,.75-.05*i)]+[tube([P[-1],P[-1]+V(0,.10,-.16),P[-1]+V(0,.24,-.26)],[.03,.028,.004],6,B3)])
def lie(m,R,L=1.75,W=1.15,H=.30):
    """turned on its side, brought to the size of the bed, and pressed low"""
    m=m.tf((0,0,0),R);m=m.tf((0,0,0),rot('y',90)) if np.ptp(m.v[:,2])>np.ptp(m.v[:,0]) else m;lo,hi=m.v.min(0),m.v.max(0);d=hi-lo;k=min(L/d[0],W/d[2]);ky=min(k,H/d[1]);return m.tf((-(lo[0]+hi[0])/2*k,-lo[1]*ky,-(lo[2]+hi[2])/2*k),None,(k,ky,k))
SIDE=rot('x',-90)@rot('y',90)
def d_skull(): return lie(f_skull(),SIDE,1.35,1.0,.34)
def d_neck(): return lie(f_neck(),SIDE,1.6,1.0,.26)
def d_ribs(): return lie(f_ribs(),SIDE,1.6,1.15,.36)
def d_hips(): return lie(f_hips(),SIDE,1.4,1.05,.32)
def d_hind(): seed(1505);return lie(join(hind(1)),SIDE,1.7,1.12,.24)
def d_fore(): seed(1506);return lie(join(fore(1)),SIDE,1.7,1.12,.24)
def d_tail(): return lie(f_tail(),SIDE,1.95,.9,.22)
# ---------------------------------------------------------------- small finds, on slabs that lie flat, relief upward
SAND='#cdb68c'
def slab(n): seed(n);return [box((0,.035,0),(.27+U(-.02,.02),.035,.21+U(-.01,.02)),.02,rot('y',U(-4,4)),SAND,d=STONE),box((.04,.03,.02),(.25,.03,.22),.02,rot('y',9),'#bfa678',d=STONE)]
def e_shell():
    o=slab(1511);A=np.linspace(0,5.4*np.pi,64);P=[(np.cos(a)*(.018+.0082*a),.075+.0008*a,np.sin(a)*(.018+.0082*a)) for a in A];return join(o+[tube(P,.010+.0024*A,8,'#a8764a')]+[tube([(np.cos(a)*(.018+.0082*a-.026),.094+.002*a,np.sin(a)*(.018+.0082*a-.026)),(np.cos(a)*(.018+.0082*a+.03),.094+.002*a,np.sin(a)*(.018+.0082*a+.03))],.006,4,'#8a5a36') for a in np.linspace(2.2*np.pi,5.3*np.pi,26)])
def e_fern():
    o=slab(1512);c='#5a4a34';S=[(-.20+.40*u,.075,.05*np.sin(u*2.6)-.03) for u in np.linspace(0,1,9)];o+=[tube(S,np.linspace(.012,.004,9),6,c)]
    for i in range(1,14):
        u=i/14;x=-.20+.40*u;z=.05*np.sin(u*2.6)-.03;l=.12*(1-u*.8)
        for s in(1,-1): o.append(tube([(x,.076,z),(x+l*.35,.08,z+s*l*.6),(x+l*.62,.074,z+s*l)],[.006,.013,.002],5,c))
    return join(o)
def e_fish():
    o=slab(1513);c='#7a5638';o+=[tube([(-.12,.078,0),(.02,.082,0),(.17,.076,0)],[.011,.010,.005],6,c),orb((-.165,.078,0),.055,c,10,(1.1,.35,.9)),orb((-.18,.096,.008),.011,'#e8d9b0',8)]+[tube([(x,.08,0),(x+.025,.082,s*l*.6),(x+.045,.076,s*l)],[.006,.006,.002],4,c) for x in np.linspace(-.10,.13,11) for l in[.085*np.cos((x+.03)*7)] for s in(1,-1)]+[tube([(.17,.078,0),(.21,.08,s*.05),(.235,.076,s*.085)],[.008,.010,.003],5,c) for s in(1,-1)];return join(o)
def e_trilobite():
    o=slab(1514);c='#4e4a4c';o+=[orb((-.12,.07,0),.085,c,14,(.8,.55,1.12)),orb((-.115,.095,0),.045,'#625c5e',10,(1.1,.8,.8))]+[orb((-.10,.108,s*.052),.014,'#2a2628',8) for s in(1,-1)]
    for i in range(10): x=-.055+i*.021;w=.092*(1-(i/11)**2*.75);o+=[tube([(x+.018,.072,-w),(x,.092,-w*.4),(x-.002,.102,0),(x,.092,w*.4),(x+.018,.072,w)],[.004,.011,.014,.011,.004],6,c if i%2 else '#5a5558')]
    return join(o+[orb((.165,.072,0),.03,c,8,(1.1,.6,1.2))])
def e_amber():
    seed(1515);o=[box((0,.03,0),(.17,.03,.15),.02,col='#6b4a30',d=WOOD),lathe([(0,0),(.13,.0),(.16,.05),(.13,.14),(.05,.18),(0,.185)],14,'#ffb02e',e=.38,m=.15).tf((0,.055,0),None,(1.1,1,.95))];k='#3a1c08';y=.235
    o+=[orb((-.035,y,0),.016,k,8),orb((0,y+.002,0),.013,k,8),orb((.042,y,0),.022,k,8,(1.3,.8,.9))]+[tube([(x,y,0),(x+s*.0,y+.012,s*.03),(x+dx,y-.012,s*.06)],.003,4,k) for x,dx in((-.01,-.02),(.004,0),(.018,.024)) for s in(1,-1)];return join(o)
# ---------------------------------------------------------------- the place
def f_bed():
    """timber frame, 2.9 by 2.2 inside, floor at .02; the sand itself is alive and belongs to the game"""
    seed(1521);o=[box((0,.0,0),(1.5,.02,1.15),.01,col='#a98d62',d=SOIL_)];W,D=1.52,1.17
    for s in(1,-1): o+=[box((0,.16,s*D),(W+.10,.19,.07),.03,col=pick(OAK),d=PLANK),box((s*W,.16,0),(.07,.19,D),.03,col=pick(OAK),d=PLANK)]
    P=[(s*(W+.02),t*(D+.02)) for s,t in((1,1),(1,-1),(-1,-1),(-1,1))]
    for x,z in P: o+=[box((x,.33,z),(.075,.35,.075),.025,col=pick(OAK),d=WOOD),orb((x,.71,z),.055,GOLD,8,m=.8)]
    for (a,b),(c,d) in((P[1],P[2]),(P[0],P[1]),(P[2],P[3])): o.append(tube([(a+(c-a)*u,.58-.10*np.sin(u*np.pi),b+(d-b)*u) for u in np.linspace(0,1,9)],.016,5,RP,d=CLOTH))
    return join(o+[stone((U(-2.1,2.1),.05,s*1.5+U(-.1,.1)),(U(.10,.2),U(.06,.12),U(.10,.18)),.05) for s in(1,-1,-1) for _ in range(3)])
def f_camp():
    """a sail on poles, a work table with sieve and jars, wrapped finds in a crate, a spade in the ground"""
    seed(1522);W,D=1.5,1.0;o=[box((sx*W,h/2,sz*D),(.05,h/2,.05),.02,col=pick(OAK),d=WOOD) for sx in(1,-1) for sz,h in((1,2.05),(-1,2.55))]
    s=cloth_(lambda u,v:[(u-.5)*3.5,2.62-.52*v-.16*np.sin(u*np.pi)*np.sin(v*np.pi),(v-.5)*2.5],17,11,LINEN);s=stripes(s,0,.44,LINEN,'#d98a4a');o+=[s]
    o+=[box((0,.80,-.35),(1.05,.035,.42),.015,col=OAK[2],d=PLANK)]+[box((x,.40,-.35+z),(.045,.40,.045),.015,col=pick(OAK),d=WOOD) for x in(.95,-.95) for z in(.34,-.34)]
    o+=[lathe([(0,0),(.27,0),(.30,.12),(.27,.12),(.25,.03),(0,.03)],20,OAK[1],d=WOOD).tf((-.45,.84,-.35))]+[tube([(-.45-.25,.875,-.35+z),(-.45+.25,.875,-.35+z)],.004,4,STEEL,m=.7) for z in np.linspace(-.18,.18,7)]
    o+=[lathe([(0,0),(.055,0),(.06,.12),(.04,.15),(.04,.18),(0,.18)],12,c,e=.05).tf((x,.835,-.2)) for x,c in((.15,'#8fd0d8'),(.32,'#d8a45a'),(.48,'#a8c878'))]+[box((.62,.86,-.48),(.17,.02,.13),.01,rot('y',14),'#7a3030',d=CLOTH),box((.62,.885,-.48),(.15,.008,.115),.004,rot('y',14),'#f4ead2')]
    o+=[box((-.75,.24,.55),(.38,.24,.28),.02,col=OAK[1],d=PLANK),orb((-.88,.50,.55),.15,LINEN,10,(1.3,.7,.8),d=CLOTH),orb((-.62,.50,.60),.12,LINEN,10,(1.2,.7,.9),d=CLOTH),tube([(-.88,.60,.44),(-.88,.61,.55),(-.88,.60,.66)],.012,5,RP)]
    o+=[tube([(1.05,.0,.85),(1.12,1.15,.95)],.024,7,OAK[2],d=WOOD),box((1.04,.12,.835),(.11,.16,.018),.01,rot('x',4),STEEL,m=.8),lathe([(0,0),(.14,0),(.17,.26),(.15,.26),(.13,.03),(0,.03)],14,STEEL,m=.7).tf((.62,.0,.62)),lantern().tf((1.36,2.05,.98),None,.9)];return join(o)
def f_plinth():
    """the stand: two low steps of stone, a rim of gold, and the rods that carry the giant"""
    seed(1523);o=[wall((0,.12,-.6),(1.55,.12,4.05),WARM[1],MASON,.05),wall((0,.34,-.6),(1.30,.11,3.80),WARM[0],MASON,.05),box((0,.452,-.6),(1.24,.012,3.74),.006,col='#8f7450',d=SOIL_)]
    o+=[box((s*1.27,.44,-.6),(.035,.035,3.78),.012,col=GOLD,m=.85) for s in(1,-1)]+[box((0,.44,-.6+s*3.77),(1.30,.035,.035),.012,col=GOLD,m=.85) for s in(1,-1)]
    for z,h in((-3.2,1.02),(-1.0,1.66),(.35,1.88),(1.72,2.56)): o+=[tube([(0,.44,z),(0,.45+h,z)],.022,7,'#b98a3a',m=.8),lathe([(0,0),(.11,0),(.09,.03),(.03,.06),(0,.06)],12,'#b98a3a',m=.8).tf((0,.45,z))]
    o+=[stone((s*U(.7,1.1),.50,z),(U(.08,.16),U(.05,.10),U(.08,.16)),.04) for s,z in((1,2.6),(-1,1.7),(1,-3.9),(-1,-3.4),(1,.1))]
    return join(o+[q.tf((x,.46,z)) for x,z in((-1.0,2.7),(1.0,-2.6),(-.95,-4.0)) for q in flowers((0,0,0),.22,7)])
def f_case():
    """a sloped table for the five small finds"""
    seed(1524);R=rot('x',22);o=[box((s*1.5,.42,0),(.05,.42,.24),.02,col=pick(OAK),d=WOOD) for s in(1,-1)]+[box((0,.86,0),(1.72,.03,.36),.012,R,OAK[2],d=PLANK),box((0,.40,0),(1.45,.04,.04),.015,col=OAK[0],d=WOOD)]
    for z in(.37,-.37): o.append(box(V(0,.89,0)+R@V(0,.02,z),(1.74,.03,.025),.01,R,GOLD,m=.8))
    for i in range(5): o.append(box(V(0,.86,0)+R@V((i-2)*.66,.032,0),(.30,.004,.27),.002,R,'#5a2f3c',d=CLOTH))
    return join(o)
def f_brush():
    """tip at the origin, handle leaning back"""
    o=[lathe([(.0,0),(.075,.0),(.085,.07),(.06,.15),(0,.15)],14,'#e8d3a0',d=CLOTH),lathe([(0,.13),(.064,.13),(.064,.21),(.03,.24),(0,.24)],14,GOLD,m=.85),lathe([(0,.23),(.024,.23),(.034,.34),(.026,.52),(.034,.58),(0,.61)],12,'#7a3030',d=WOOD)];return join(o).tf((0,0,0),rot('x',-28))
RP='#c9a46a';LINEN='#f4ead2'
from frontier import stripes
DIG={k:v for k,v in list(globals().items()) if callable(v) and k[:2] in('f_','d_','e_') and getattr(v,'__module__','')==__name__}
def make(k):
    np.random.seed(1)
    try: m=DIG[k]()
    except Exception:
        import traceback;print('FAIL',k,traceback.format_exc()[-700:],flush=True);return None
    s=float(np.ptp(m.v,0).max());bake_ao(m,22,min(1.2,max(.12,s*.22)),.8,None if k[2:] in('skull','neck','ribs','hips','hind','fore','tail','brush') else -.02);m.ao=.25+.75*m.ao;return m
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    ks=sys.argv[1].split(',') if len(sys.argv)>1 else list(DIG)
    with ProcessPoolExecutor(4) as ex: ms=dict(zip(ks,ex.map(make,ks)))
    for k,m in ms.items():
        if m is not None: print(k,len(m.f),m.v.min(0).round(2),m.v.max(0).round(2))
    if any(m is None for m in ms.values()): sys.exit(1)
    if len(sys.argv)<2: write_glb(OUT+'dig.glb',ms);print('dig',len(ms),sum(len(m.f) for m in ms.values()),os.path.getsize(OUT+'dig.glb')//1024,'KB')
