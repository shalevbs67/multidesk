"""What the other lands raise as they grow: two great works and a finer house for each of them, with their steps.
rise_<land>.glb is read only when that land has something of it to show. Floors are at y=0, the way in is on +z.
usage: rise.py [name,name]"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from estate import *
import lands as LS
import verdania as VD
orb=LS.orb
from verdania import bark,rootl,leaf,orbl,tuft,cap_,doorway,winr,AMB,AQUA,LIME,WARM
from lands import ADOBE,SAND_S,TURQ,AMBER,ICE,ICE2,PINE,JADE,door_,glowin,ring_,snowcap
CARP='#a8323c';SNOW='#eaf3ff';ROCK='#8d97a8'
def arch(w,h,z,col,t=.13,y=0,a=0,p=(0,0,0),pt=.30):
    """pointed arch frame standing at depth z"""
    A=[(-w,y)]+[(-w,y+h*.6)]+[(-w*np.cos(u*np.pi/2),y+h*.6+h*.4*np.sin(u*np.pi/2)**(1-pt)) for u in np.linspace(.2,1,6)];A+= [(-x,q) for x,q in A[-2::-1]];return tube([(x,q,z) for x,q in A],t,6,col,d=STONE).tf(p,rot('y',a))
def awin(w,h,p,a,frame=None,lit=.9):
    """pointed window with a wooden lattice"""
    d=V(np.sin(np.radians(a)),0,np.cos(np.radians(a)));T=np.linspace(0,1,7);P=[(-w,0),(w,0)]+[(w*np.cos(t*np.pi/2),h*.6+h*.4*np.sin(t*np.pi/2)**.7) for t in T]+[(-w*np.sin(t*np.pi/2),h*.6+h*.4*np.cos(t*np.pi/2)**.7) for t in T[1:]]
    m=Mesh([(x,y,0) for x,y in P],[[0,i,i+1] for i in range(1,len(P)-1)],np.tile([0,0,1.],(len(P),1)),rgb('#ffd98a' if U()<.6 else '#44596a'));m.e=np.full(len(m.v),lit*.7 if m.c[0][0]>.6 else .03)
    return put([m.tf((0,0,.02)),arch(w,h,.04,frame or TURQ,.07),lbox((0,-.07,.10),(w*1.3,.07,.14),None,SAND_S[2],d=STONE)]+[lbox((x,h*.42,.05),(.022,h*.42,.02),None,OAK[1]) for x in(-w*.45,0,w*.45)]+[lbox((0,y,.05),(w,.022,.02),None,OAK[1]) for y in(h*.25,h*.5)],p,a)
def cren(a,b,y,col,s=.30,gap=.95):
    a,b=V(a[0],y,a[1]),V(b[0],y,b[1]);n=max(2,int(np.linalg.norm(b-a)/gap));ry=np.degrees(np.arctan2((b-a)[0],(b-a)[2]));return [box(tuple(a+(b-a)*((i+.5)/n)+V(0,s,0)),(.20,s,.24),.05,rot('y',ry),col,d=PLASTR,taper=.75) for i in range(n)]
def cup(r,h,col,p,ribs=8,n=26):
    """glazed dome with gold ribs and a finial"""
    f=lambda t:(r*np.cos(t*1.5706)**.8+.001,h*np.sin(t*1.5708));o=[lathe([f(t) for t in np.linspace(0,1,11)],n,col,d=STONE)]+[tube([(np.cos(a)*(f(t)[0]+.02),f(t)[1]+.02,np.sin(a)*(f(t)[0]+.02)) for t in np.linspace(0,.97,7)],.03+.012*r,4,GOLD,m=.8) for a in np.linspace(0,6.283,ribs,endpoint=False)]
    return [m.tf(p) for m in o+[ring_(r+.02,.04,.05+.02*r,GOLD,n,m=.8),orb((0,h+.10*r,0),.09*r+.05,GOLD,8,m=.9),gem(.34*r+.1,.045*r+.02,4,GOLD,.6,m=.9).tf((0,h+.16*r+.03,0))]]
def palm_l():
    """the desert palm with whole fronds, light enough to plant eight in one garden"""
    seed(914);t=np.linspace(0,1,9);P_=[V(1.3*u**1.8,6.6*u,.25*np.sin(u*2)) for u in t];o=[tube(P_,.34-.15*t+.05*(-1.)**np.arange(9),8,'#9a7146',d=BARK)];c=P_[-1]
    for i in range(14):
        a=i*2.399;dn=.55+.5*(i%3)/2;d=V(np.cos(a),0,np.sin(a));sd=V(-d[2],0,d[0]);ln=U(2.8,3.6)
        for s in(1,-1): q=sheet(lambda u,v:c+d*ln*u+V(0,ln*(.55*u-dn*u*u)-.42*v,0)+sd*s*v*.95*np.sin(np.pi*min(1,.18+u*.80))*(1 if int(round(u*12))%2 else .62)+d*.35*v,13,3,'#ffffff',True,d=TURF);k=np.vstack([q.uv]*2)[:,1:2];q.c=rgb('#3f7f3a')*(1-k)+rgb('#a8d05a')*k;q.w=np.full(len(q.v),.35);o.append(q)
    return join(o+[orb(c+V(np.cos(a)*.27,-.25,np.sin(a)*.27),(.16,.20,.16),'#e08a2c',7) for a in np.linspace(0,5.2,6)])
def pot(x,z,y=0,k=1.,c=None): return [lathe([(0,0),(.26,0),(.40,.28),(.30,.58),(.36,.66),(0,.66)],12,c or pick(['#c4643c','#2f8f9a','#d8a24a']),d=STONE).tf((x,y,z),None,k)]+[m.tf((x,y+.62*k,z),None,k) for m in bush((0,.1,0),.42,5)+MR_.flowers((0,.34,0),.32,6)]
def lantern(p,col=AMBER,k=1.): p=V(*p);return [tube([p,p-V(0,.35*k,0)],.015,4,GOLD),orb(p-V(0,.55*k,0),(.13*k,.19*k,.13*k),col,9,e=.9),lathe([(.10*k,0),(.03*k,.10*k),(0,.12*k)],7,GOLD,tuple(p-V(0,.40*k,0)),m=.7)]
def festoon(a,b,n=7,sag=.5,col=AMBER):
    a,b=V(*a),V(*b);f=lambda t:a+(b-a)*t-V(0,sag*4*t*(1-t),0);return [tube([f(t) for t in np.linspace(0,1,9)],.018,4,OAK[0])]+[orb(f((i+.5)/n)-V(0,.13,0),.09,col if i%2 else '#fff0c8',7,e=.8) for i in range(n)]
def rug(x,z,w,l,y=.01,a=0,c=CARP): return put([lbox((0,.015,0),(w,.015,l),None,c,d=CLOTH),lbox((0,.02,0),(w*.82,.016,l*.86),None,'#e8c890',d=CLOTH),lbox((0,.025,0),(w*.70,.016,l*.76),None,c,d=CLOTH)]+[lbox((0,.03,q*l*.4),(w*.22,.016,l*.10),rot('y',45),TURQ,d=CLOTH) for q in(-1,0,1)],(x,y,z),a)
def cush(x,z,y=0,c=None): return box((x,y+.14,z),(.32,.12,.32),.10,rot('y',U(0,60)),c or pick([CARP,TURQ,'#e0a03a','#7a4a9a']),d=CLOTH)
def floor_(w,l,col,deep=3.2,edge=None): return [flat((0,-.10,0),(w,.10,l),edge or col,b=.05),wall((0,-deep/2-.15,0),(w-.12,deep/2,l-.12),col,MASON,.03,cell=2.2),up(sheet(lambda u,v:[(u-.5)*2*(w-.3),.006,(v-.5)*2*(l-.3)],int(w),int(l),col,False,d=STONE))]
def step_(c,trim=None): return join([flat((0,-.085,.02),(2.1,.095,.20),c,b=.025)]+[flat((s*2.28,.03,.02),(.16,.16,.21),trim or c,b=.03) for s in(1,-1)])
# ---------------------------------------------------------------- the gold desert
def s_house():
    """a merchant's house: two floors round a roof garden under a blue dome"""
    seed(1601);A,B=ADOBE[0],ADOBE[2];o=[box((0,1.6,0),(3.5,2.2,3.3),.16,col=A,d=PLASTR,taper=.97),box((-.7,5.2,-.5),(2.6,1.55,2.6),.14,col=B,d=PLASTR,taper=.97),flat((0,3.86,0),(3.56,.10,3.36),TURQ),flat((-.7,6.78,-.5),(2.68,.10,2.68),TURQ)]
    o+=[lathe([(1.95,0),(1.95,.5),(1.82,.6),(0,.6)],26,B,(-.7,6.85,-.5),d=PLASTR)]+cup(1.8,1.9,TURQ,(-.7,7.42,-.5))+cren((3.4,-3.2),(3.4,3.2),3.94,A,.24)+cren((-3.3,3.2),(3.3,3.2),3.94,A,.24)
    o+=door_(1.3,2.2,3.34,'#1f6f8a')+[arch(1.05,2.95,3.40,TURQ,.13)]
    for x in(-2.35,2.35): o+=awin(.42,1.25,(x,1.2,3.33),0)
    for s in(1,-1):
        for z in(-1.7,.2,2.0): o+=awin(.40,1.2,(s*3.47,1.2,z),90*s)
    for x in(-2.1,-.7,.7): o+=awin(.44,1.5,(x,4.5,2.12),0)+awin(.36,1.2,(x,4.6,-3.12),180)
    for z in(-1.4,.4): o+=awin(.44,1.4,(-3.32,4.5,z),-90)
    # terrace: awning, rug, cushions
    o+=[tube([(x,3.95,z),(x,6.0,z)],.05,5,OAK[1],d=WOOD) for x,z in((3.1,2.9),(3.1,.0))]+[stripes(cloth_(lambda u,v:[1.9+1.35*v,6.55-.55*v-.10*np.sin(np.pi*v),-.1+3.1*u],8,6,'#e85a3a'),2,.40,'#e85a3a','#ffe6b8')]+rug(2.5,1.4,.55,1.2,3.97)+[cush(2.3,1.0,3.97),cush(2.7,1.7,3.97),cush(2.3,2.1,3.97)]
    o+=pot(1.5,3.8)+pot(-1.5,3.8)+pot(3.0,-2.6,3.96,.9)+pot(1.0,2.9,3.96,.7)+pot(-3.1,2.7,3.96,.9)
    for i in range(6): o.append(box((-2.9+1.16*i,3.45,3.42),(.08,.08,.28),.02,col=OAK[1],d=WOOD))
    return join(o)
def s_caravan():
    """a caravanserai: high clay walls, a gate under a dome, and a cool court with a pool"""
    seed(1602);W,L=9.4,8.4;H=4.0;A,B=ADOBE[0],ADOBE[1];o=floor_(W+.2,L+.2,SAND_S[1],3.4,SAND_S[2])
    o+=[box((0,H/2,-L+.35),(W,H/2,.35),.06,col=A,d=PLASTR)]+[box((s*(W-.35),H/2,0),(.35,H/2,L),.06,col=A,d=PLASTR) for s in(1,-1)]+[box((s*(W+2.6)/2,H/2,L-.35),((W-2.6)/2,H/2,.35),.06,col=A,d=PLASTR) for s in(1,-1)]
    # rooms behind arcades, on three sides
    o+=[box((0,3.55,-L+2.1),(W-.5,.45,1.75),.06,col=B,d=PLASTR)]+[box((s*(W-2.1),3.55,.4),(1.75,.45,L-2.2),.06,col=B,d=PLASTR) for s in(1,-1)]+[flat((0,4.05,-L+2.1),(W-.5,.07,1.85),TURQ)]+[flat((s*(W-2.1),4.05,.4),(1.85,.07,L-2.2),TURQ) for s in(1,-1)]
    def bay(p,a,w): return put([lathe([(.17,0),(.21,0),(.21,.16),(.14,.22),(.13,2.0),(.22,2.2),(.22,2.35),(0,2.35)],9,SAND_S[2],(-w,0,0),d=STONE),arch(w,1.35,0,SAND_S[2],.13,1.95)],p,a)
    for x in np.linspace(-4.5,4.5,6): o+=bay((x,0,-L+3.85),0,.9)
    for s in(1,-1):
        for z in np.linspace(-3.0,5.4,6): o+=bay((s*(W-3.85),0,z),90,.84)
    for x in(-4.6,-1.5,1.5,4.6): o+=put(door_(1.05,2.0,.04,pick(['#1f6f8a','#8a3a2a'])),(x,0,-L+.72))
    for s in(1,-1):
        for z in(-2.2,1.6,5.2): o+=awin(.42,1.2,(s*(W-.72),1.1,z),-90*s)
    # gate house and towers
    o+=[box((s*2.55,3.4,L-.2),(.85,3.4,1.15),.08,col=B,d=PLASTR,taper=.95) for s in(1,-1)]+[box((0,5.45,L-.2),(2.6,1.35,1.05),.08,col=A,d=PLASTR)]+[arch(1.68,4.1,L-.2+q,TURQ,.20) for q in(1.02,-1.02)]+[box((0,4.62,L+.92),(1.5,.20,.05),.02,col=GOLD,m=.7),flat((0,6.86,L-.2),(2.85,.12,1.25),TURQ)]+cren((-2.7,L+.8),(2.7,L+.8),6.95,A,.22,.8)+[lathe([(1.35,0),(1.35,.55),(1.25,.65),(0,.65)],24,A,(0,6.95,L-.3),d=PLASTR)]+cup(1.28,1.5,TURQ,(0,7.58,L-.3))
    for s in(1,-1): o+=[orb((s*1.95,3.0,L+1.08),.02,GOLD,6)]+lantern((s*2.55,3.6,L+1.15),AMBER,1.6)+[box((s*2.55,5.2,L+.98),(.42,.62,.05),.02,rot('z',45),TURQ,d=STONE),box((s*2.55,5.2,L+1.02),(.22,.34,.05),.02,rot('z',45),GOLD,m=.8)]
    for sx in(1,-1):
        for sz in(1,-1): x,z=sx*(W-1.1),sz*(L-1.1);o+=[lathe([(1.45,0),(1.30,.5),(1.18,5.3),(1.34,5.5),(1.34,5.9),(0,5.9)],20,B,(x,0,z),d=PLASTR)]+cup(1.12,1.25,TURQ if sz>0 else '#d8a24a',(x,5.95,z),6,20)+[q.tf((x,0,z)) for q in glowin(4.4,1.22,.20,.36,np.radians(45 if sx>0 else -45) if sz>0 else np.radians(135 if sx>0 else -135))]
    o+=cren((-W+.3,-L+.3),(W-.3,-L+.3),H,A)+cren((-W+.3,-L+2),(-W+.3,L-2),H,A)+cren((W-.3,-L+2),(W-.3,L-2),H,A)+cren((-W+2.4,L-.3),(-3.4,L-.3),H,A)+cren((3.4,L-.3),(W-2.4,L-.3),H,A)
    # court: star pool, palms in tubs, rugs, a cloth against the sun
    o+=[lathe([(0,0),(1.75,0),(1.8,.34),(1.62,.42),(1.45,.40),(1.45,.24),(0,.24)],8,SAND_S[2],(0,0,.3),d=STONE,smooth=False),lathe([(1.46,.33),(0,.33)],8,'#38c0cc',(0,0,.3),e=.12),lathe([(.16,.2),(.10,.9),(.50,1.05),(.52,1.12),(0,1.08)],14,TURQ,(0,0,.3),d=STONE)]+[tube([(np.sin(a)*(.48+.55*t),1.10+.1*np.sin(t*3)-.75*t*t,.3+np.cos(a)*(.48+.55*t)) for t in np.linspace(0,1,5)],.025,4,'#dff6ff',e=.12) for a in np.linspace(0,6.283,8,endpoint=False)]
    for x,z in((-3.6,-2.9),(3.6,-2.9),(-3.6,4.6),(3.6,4.6)): o+=[box((x,.32,z),(.55,.34,.55),.06,col=TURQ,d=STONE)]+[m.tf((x,.4,z),rot('y',U(0,360)),.62) for m in PALM_]
    for x,z,a in((-3.4,.6,0),(3.4,.6,0),(0,-3.0,90)): o+=rug(x,z,.85,1.5,.012,a,pick([CARP,'#2f6f8a']))+[lathe([(0,0),(.34,0),(.36,.26),(0,.28)],14,GOLD,(x,0,z),m=.6)]+[cush(x+q*.75,z+r) for q in(-1,1) for r in(-.7,.5)]
    for s in(1,-1): o.append(stripes(cloth_(lambda u,v:[s*(1.2+4.4*v),3.55-.75*np.sin(np.pi*v)+.25*v,-2.2+4.9*u],10,10,'#e0a03a'),2,.55,'#e85a3a' if s>0 else '#1f8f9a','#ffe9c0'))
    for z in(-2.6,3.4): o+=festoon((-5.4,3.4,z),(5.4,3.4,z),11,.8)
    return join(o)
def s_dates():
    """a walled garden of dates and oranges, cut in four by running water"""
    seed(1603);W,L=8.6,7.4;A=ADOBE[2];o=floor_(W+.1,L+.1,SAND_S[1],3.2,SAND_S[2])
    o+=[box((0,.75,-L+.2),(W,.75,.2),.05,col=A,d=PLASTR)]+[box((s*(W-.2),.75,0),(.2,.75,L),.05,col=A,d=PLASTR) for s in(1,-1)]+[box((s*(W+1.9)/2,.75,L-.2),((W-1.9)/2,.75,.2),.05,col=A,d=PLASTR) for s in(1,-1)]+[flat((0,1.55,-L+.2),(W+.06,.07,.28),TURQ)]+[flat((s*(W-.2),1.55,0),(.28,.07,L),TURQ) for s in(1,-1)]+[flat((s*(W+1.9)/2,1.55,L-.2),((W-1.9)/2,.07,.28),TURQ) for s in(1,-1)]
    for s in(1,-1): o+=[box((s*1.95,1.7,L-.2),(.32,1.7,.36),.05,col=ADOBE[1],d=PLASTR)]+cup(.40,.5,TURQ,(s*1.95,3.42,L-.2),4,14)
    o.append(arch(1.65,3.1,L-.2,TURQ,.15))
    # channels: the long one, the cross one
    o+=[flat((s*.62,0,0),(.12,.05,L-.6),SAND_S[2]) for s in(1,-1)]+[flat((s*(W+.9)/2-.1*s,0,q*.62),((W-1.5)/2,.05,.12),SAND_S[2]) for s in(1,-1) for q in(1,-1)]
    o+=[up(sheet(lambda u,v:[(u-.5)*1.04,.022,(v-.5)*2*(L-.7)],2,14,'#38c0cc',False,e=.12)),up(sheet(lambda u,v:[(u-.5)*2*(W-.7),.025,(v-.5)*1.04],14,2,'#38c0cc',False,e=.12))]
    for sx in(1,-1):
        for sz in(1,-1):
            cx,cz=sx*4.6,sz*3.9;o+=[flat((cx,.16,cz),(3.2,.17,2.55),'#7a5236',d=TURF,b=.06),hedge((cx,.25,cz-sz*2.45),(3.2,.17,.14)),hedge((cx-sx*3.1,.25,cz),(.14,.17,2.45))]
            for i,(u,v) in enumerate(((-1.9,-1.2),(1.7,1.2))): o+=[m.tf((cx+u*sx,.2,cz+v*sz),rot('y',U(0,360)),.72+.12*(i%2)) for m in PALM_]
            for u,v in((1.5,-1.1),(-1.5,1.3),(0,0)):
                x,z=cx+u*sx,cz+v*sz;o+=[tube([(x,.2,z),(x+.04,1.2,z)],[.10,.06],6,OAK[1],d=BARK)]+bush((x,1.65,z),.72,9)+[orb((x+np.cos(a)*.62,1.6+.42*np.sin(a*2.3),z+np.sin(a)*.62),.11,'#ff9a2c',7,e=.08) for a in np.linspace(0,6,8)]
            o+=MR_.flowers((cx-sx*1.2,.36,cz-sz*1.8),1.2,20)+MR_.flowers((cx+sx*1.9,.36,cz-sz*.4),.7,12)
    # the kiosk over the crossing
    o+=[flat((x*1.5,.30,z*1.5),(.34,.32,.34),SAND_S[2]) for x in(1,-1) for z in(1,-1)]+[lathe([(.17,.6),(.12,.8),(.11,2.7),(.2,2.95),(0,2.95)],9,'#f0e2c4',(x*1.5,0,z*1.5),d=STONE) for x in(1,-1) for z in(1,-1)]+[flat((0,3.35,0),(1.95,.16,1.95),A)]+[arch(1.32,1.15,q*1.5,TURQ,.09,2.0) for q in(1,-1)]+[arch(1.32,1.15,1.5,TURQ,.09,2.0,90*q) for q in(1,-1)]+cup(1.6,1.5,TURQ,(0,3.5,0))+lantern((0,3.2,0),AMBER,1.5)
    return join(o)
# ---------------------------------------------------------------- the white mountains
def snowroof(w,l,y,h,over=.55,t=.26,z=0,x=0):
    """a steep roof under thick snow, ridge along z"""
    a=np.degrees(np.arctan2(h,w));L_=np.hypot(w,h)+over;o=[]
    for s in(1,-1): c=V(x+s*(w+over*.7)/2,y+h/2-over*.35,z);R_=rot('z',-s*a);o+=[box(tuple(c),(L_/2,.09,l+over),.03,R_,PINE[2],d=PLANK),sculpt(rbox((0,0,0),(L_/2+.10,t,l+over+.10),.15).disp(lambda p:.08*fbm(p,1.1,2,5)),V(-L_/2-.6,-.6,-l-over-.5),V(L_/2+.6,.6,l+over+.5),.20,1100,SNOW).tf(tuple(c+R_@V(0,t+.04,0)),R_)]
    return o+[beam((x+s*(w+over*.62),y-over*.7,z+q*(l+over)),(x-s*.25,y+h+.30,z+q*(l+over)),.10,PINE) for s in(1,-1) for q in(1,-1)]
def logs(w,l,y0,y1,p=(0,0)): return sum([[rod_((p[0]-w-.25,y,p[1]+s*l),(p[0]+w+.25,y,p[1]+s*l),.19,tn(PINE[int(y*7)%3]),7,d=BARK) for s in(1,-1)]+[rod_((p[0]+s*w,y+.17,p[1]-l-.25),(p[0]+s*w,y+.17,p[1]+l+.25),.19,tn(PINE[int(y*5)%3]),7,d=BARK) for s in(1,-1)] for y in np.arange(y0+.18,y1,.35)],[])
def nwin(w,h,p,a,lit=True): return put([lbox((0,h/2,0),(w,h/2,.05),None,'#ffd98a' if lit else '#44596a',e=.75 if lit else .04),lbox((0,h/2,.05),(.03,h/2,.03),None,PINE[0]),lbox((0,h*.55,.05),(w,.03,.03),None,PINE[0]),lbox((0,-.08,.12),(w*1.3,.07,.20),None,SNOW),lbox((0,h+.08,.06),(w*1.2,.08,.10),None,PINE[0],d=WOOD)]+[lbox((s*w*1.5,h/2,.05),(w*.42,h/2,.04),None,'#2f5f9a',d=PLANK) for s in(1,-1)],p,a)
def gab(w,h,y,z,col,s): return [Mesh([(-w,y,z),(w,y,z),(0,y+h,z)],[[0,1,2]] if s>0 else [[0,2,1]],np.tile([0,0,float(s)],(3,1)),rgb(col),d=PLANK)]
def f_house():
    """a tall mountain house with a balcony full of flowers"""
    seed(1611);o=[box((0,.35,0),(3.2,1.25,2.9),.10,col=ROCK,d=MASON),box((0,3.2,0),(3.0,1.7,2.7),.05,col=PINE[1],d=PLANK)]+logs(3.0,2.7,1.6,4.9)+gab(3.0,3.0,4.85,2.78,PINE[1],1)+gab(3.0,3.0,4.85,-2.78,PINE[1],-1)+snowroof(3.0,2.8,4.85,3.0)
    o+=[flat((0,3.05,3.35),(3.1,.09,.75),PINE[2],d=PLANK)]+[beam((x,1.7,2.8),(x,2.95,3.9),.09,PINE) for x in(-2.6,0,2.6)]+[lbox((x,3.55,4.02),(.05,.46,.04),None,PINE[0]) for x in np.linspace(-3,3,15)]+[lbox((0,4.02,4.02),(3.1,.06,.08),None,PINE[0],d=WOOD),box((0,3.62,4.15),(2.9,.13,.13),.04,col='#a83a44',d=PLANK)]+sum([MR_.flowers((x,3.80,4.15),.30,7) for x in np.linspace(-2.6,2.6,9)],[])
    o+=door_(1.2,2.1,2.98,'#a83a44',0)+nwin(.45,1.0,(-2.0,.6,2.98),0)+nwin(.45,1.0,(2.0,.6,2.98),0)+nwin(.42,1.25,(-1.7,3.3,2.92),0)+nwin(.42,1.25,(1.7,3.3,2.92),0)+nwin(.40,1.0,(0,5.7,2.82),0)
    for s in(1,-1): o+=nwin(.42,1.1,(s*3.22,2.6,-1.2),90*s,s>0)+nwin(.42,1.1,(s*3.22,2.6,1.2),90*s,s<0)
    o+=nwin(.45,1.1,(-1.3,2.6,-2.95),180)+nwin(.45,1.1,(1.3,2.6,-2.95),180,False)+[box((1.7,7.2,-1.3),(.45,1.7,.45),.06,col=ROCK,d=MASON),box((1.7,8.95,-1.3),(.58,.13,.58),.05,col=SNOW)]
    for i in range(12): o.append(rod_((3.5,.18+.24*(i//4),-2+0*i),(3.5,.18+.24*(i//4),-.6),.12,PINE[i%3],6,d=BARK).tf((.26*(i%4)-.1,0,0)))
    return join(o)
def rockrim(P,r,y=0):
    """boulders with snow on them round a pool"""
    o=[]
    for x,z in P: k=U(.75,1.25)*r;o.append(snowcap(sculpt(ell((0,0,0),(k,k*.72,k*.9)).disp(lambda p:.10*fbm(p,2.2,2,int(x*7+z*3)%97)),V(-1.7*r,-1.4*r,-1.7*r),V(1.7*r,1.4*r,1.7*r),.13,150,ROCK,d=STONE)).tf((x,y,z),rot('y',U(0,360))))
    return o
def f_baths():
    """hot springs: three steaming pools on a stone terrace before a long timber hall"""
    seed(1612);W,L=10.0,8.6;o=floor_(W,L,'#7f8898',3.6,'#aab4c4')
    # hall at the back
    hz,hw,hl=-5.4,6.6,2.6;o+=[box((0,1.75,hz),(hw,1.75,hl),.05,col=PINE[1],d=PLANK)]+[lathe([(.24,0),(.26,0),(.20,.12),(.19,3.35),(.27,3.5),(0,3.5)],9,PINE[0],(x,0,hz+hl+1.1),d=BARK) for x in np.linspace(-hw+.3,hw-.3,8)]+[flat((0,3.55,hz+.55),(hw+.3,.10,hl+.75),PINE[2],d=PLANK)]
    for s,r_ in((1,1),(-1,1)):
        c=V(0,5.0,hz+.55+s*1.85);R_=rot('x',s*38);o+=[box(tuple(c),(hw+.7,.10,2.55),.03,R_,PINE[2],d=PLANK),sculpt(rbox((0,0,0),(hw+.8,.28,2.65),.16).disp(lambda p:.09*fbm(p,.9,2,5)),V(-hw-1.4,-.7,-3.2),V(hw+1.4,.7,3.2),.24,1500,SNOW).tf(tuple(c+R_@V(0,.33,0)),R_)]
    for s in(1,-1): o+=[Mesh([(s*hw,3.6,hz-hl-.2),(s*hw,3.6,hz+hl+1.1),(s*hw,6.35,hz+.55)],[[0,1,2]] if s<0 else [[0,2,1]],np.tile([float(s),0,0],(3,1)),rgb(PINE[1]),d=PLANK)]+[beam((s*(hw+.72),3.2,hz+.55+q*4.05),(s*(hw+.72),6.75,hz+.55-q*.3),.12,PINE) for q in(1,-1)]+nwin(.5,1.5,(s*(hw+.03),1.1,hz),90*s)
    z=hz+hl+.03;o+=door_(1.7,2.5,z,'#2f5f9a')
    for x in(-5.2,-3.4,3.4,5.2): o+=put([lbox((0,1.15,0),(.72,1.05,.05),None,'#ffd98a',e=.7),lbox((0,1.15,.05),(.035,1.05,.04),None,PINE[0]),lbox((0,1.5,.05),(.72,.035,.04),None,PINE[0])]+[lbox((q*.75,1.15,.04),(.07,1.12,.08),None,PINE[0],d=WOOD) for q in(1,-1)]+[lbox((0,2.25,.04),(.85,.09,.10),None,PINE[0],d=WOOD)],(x,.1,z))
    for x in np.linspace(-hw,hw,7)[1:-1]: o+=lantern((x,3.4,hz+hl+1.35),'#ffb04a',1.3)
    # pools: one great, two small and raised, water runs from one to the next
    G_='#58c8d4'
    def pool(cx,cz,rx,rz,y,n,seed_):
        q=[(cx+np.cos(a)*(rx+.25),cz+np.sin(a)*(rz+.25)) for a in np.linspace(0,6.283,n,endpoint=False)];m=lathe([(1,0),(0,0)],30,G_,e=.20);m.v=m.v*V(rx+.2,1,rz+.2)+V(cx,y+.24,cz);r_=np.clip(np.hypot((m.v[:,0]-cx)/rx,(m.v[:,2]-cz)/rz),0,1)[:,None];m.c=rgb('#2a93b4')*(1-r_)+rgb('#a8ecec')*r_;return [m]+rockrim(q,.46,y+.12)
    o+=pool(0,2.6,4.1,2.5,0,24,1)+pool(-6.9,1.4,1.75,1.6,.35,13,2)+pool(6.9,1.4,1.75,1.6,.35,13,3)
    for s in(1,-1): o+=[lathe([(2.15,0),(2.05,.42),(0,.42)],20,ROCK,(s*6.9,0,1.4),d=MASON),up(sheet(lambda u,v:[s*(5.1-1.0*u),.56-.30*u*u,2.1+.5*(v-.5)],5,3,'#dff6ff',True,e=.2))]
    # wood benches, towels, torches, a snow lantern row
    for s in(1,-1):
        o+=[lbox((s*4.6,.42,-1.1),(1.1,.06,.32),None,PINE[1],d=PLANK)]+[lbox((s*4.6+q*.9,.2,-1.1),(.07,.2,.28),None,PINE[0],d=WOOD) for q in(1,-1)]+[box((s*4.6+q*.5,.54,-1.1),(.24,.06,.20),.05,col=c,d=CLOTH) for q,c in((-1,WHITE),(0,'#a83a44'),(1,WHITE))]+put(lounger(0,0,0,0,'#a83a44'),(s*8.7,0,5.2),180+s*24)+put(lounger(0,0,0,0,'#2f5f9a'),(s*7.2,0,6.0),180+s*14)
        for x_,z_ in((s*(W-.5),L-.5),(s*(W-.5),-1.2),(s*2.7,L-.5)): o+=[lathe([(.34,0),(.28,.2),(.20,1.5),(.40,1.75),(.42,1.95),(0,1.85)],10,ROCK,(x_,0,z_),d=STONE),orb((x_,2.12,z_),(.24,.34,.24),'#ffb04a',9,e=1.)]
        o+=baluster_row((s*2.7,L-.25),(s*(W-.25),L-.25),0,.80)+baluster_row((s*(W-.25),-1.2),(s*(W-.25),L-.25),0,.80)
        o+=[lathe([(0,0),(.16,.1),(.62,.1),(.62,.0)],14,SNOW,(s*8.4,0,-2.6)),lathe([(1.1-.13*i,.1+.42*i) for i in range(1)]+[(1.05,.0),(.85,.75),(.60,.75),(.70,.0)],14,'#3f6f5a',(s*8.4,.2,-2.6),w=.02)]+[snowcap(lathe([(1.35-.28*i,1.0+.85*i),(.55-.12*i,1.75+.85*i),(0,1.8+.85*i)],12,'#3f6f5a',(s*8.4,-.2,-2.6),w=.02),.8) for i in range(4)]
    return join(o)
def f_glass():
    """a palace of iron and glass where summer stays all winter"""
    seed(1613);W,L=7.2,4.2;o=floor_(W+.5,L+.5,'#7f8898',3.2,'#aab4c4');IR='#cdd2cf';GL='#bfe6ee'
    o+=[box((q[0],.38,q[1]),(q[2],.40,q[3]),.04,col=ROCK,d=MASON) for q in((0,-L,W,.16),(W,0,.16,L),(-W,0,.16,L),(-(W+1.3)/2,L,(W-1.3)/2,.16),((W+1.3)/2,L,(W-1.3)/2,.16))]
    rf=lambda t:(np.cos(t)*L,3.1+np.sin(t)*2.3) # the vault
    for x in np.linspace(-W,W,11): o+=[lbox((x,1.9,s*L),(.055,1.25,.055),None,IR,m=.2) for s in(1,-1)]+[tube([(x,rf(t)[1],rf(t)[0]) for t in np.linspace(0,np.pi,15)],.06,5,IR,m=.2)]
    for t in np.linspace(0,np.pi,9): o.append(tube([(-W,rf(t)[1],rf(t)[0]),(W,rf(t)[1],rf(t)[0])],.035,4,IR,m=.2))
    o+=[lbox((0,y,s*L),(W,.045,.05),None,IR,m=.2) for y in(3.1,) for s in(1,-1)]
    # panes: only narrow lit strips near the frames, so one looks inside
    def strip(f,n,m_): o.append(sheet(f,n+1,m_+1,GL,True,e=.18))
    for i,(a,b) in enumerate(zip(np.linspace(-W,W,11)[:-1],np.linspace(-W,W,11)[1:])):
        for q in((.05,.15),(.27,.34)): strip(lambda u,v:[a+(b-a)*(q[0]+(q[1]-q[0])*u+.45*v),rf(.12+v*2.9)[1]*.995,rf(.12+v*2.9)[0]*.985],1,10)
        if abs((a+b)/2)>1.4: strip(lambda u,v:[a+(b-a)*(.10+.12*u+.5*v),.8+2.25*v,L-.03],1,2)
        strip(lambda u,v:[a+(b-a)*(.10+.12*u+.5*v),.8+2.25*v,-L+.03],1,2)
    for s in(1,-1):
        for z in np.linspace(-L,L,7)[1:-1]: h=rf(np.arccos(z/L))[1];o.append(lbox((s*W,.75+(h-.75)/2,z),(.05,(h-.75)/2,.05),None,IR,m=.2))
        o+=[lbox((s*W,3.1,0),(.05,.05,L),None,IR,m=.2),tube([(s*(W+.02),3.1+np.sin(t)*1.2,np.cos(t)*1.2) for t in np.linspace(0,np.pi,12)],.05,5,GOLD,m=.8)]+[beam((s*W,3.1,0),(s*W,3.1+np.sin(t)*2.2,np.cos(t)*2.2),.035,[IR]) for t in(.6,1.05,1.57,2.1,2.55)]
    # porch and lantern on top
    o+=[lbox((s*1.3,1.7,L+.05),(.10,1.7,.12),None,IR,d=WOOD) for s in(1,-1)]+[tube([(np.cos(t)*1.3,3.3+np.sin(t)*.9,L+.10) for t in np.linspace(0,np.pi,12)],.09,6,GOLD,m=.8)]+[lbox((0,3.3,L+.05),(1.35,.07,.10),None,IR)]+[lbox((0,5.62,0),(2.4,.24,.75),None,IR,m=.2),lbox((0,6.0,0),(2.3,.16,.66),None,GL,e=.3)]+[snowcap(box((0,6.24,0),(2.6,.12,.95),.08,col=SNOW))]+[tube([(-W,5.46,0),(W,5.46,0)],.08,5,GOLD,m=.8)]+[gem(.8,.10,4,GOLD,.6,m=.9).tf((s*W,5.9,0)) for s in(1,-1)]
    # inside: beds of green, fruit trees, flowers, a small round pool
    for s in(1,-1):
        for x in(-4.4,4.4): 
            o+=[flat((x,.26,s*2.35),(2.35,.28,.85),'#9a5f3a',d=PLANK),flat((x,.50,s*2.35),(2.2,.07,.72),'#4a3020',d=TURF)]
            for i in range(6): u=x-1.9+.76*i;o+=(bush((u,.75,s*2.35),.42,5) if i%2 else [tube([(u,.5,s*2.35),(u,1.6,s*2.35)],.05,5,OAK[1],d=BARK)]+bush((u,1.9,s*2.35),.55,6)+[orb((u+np.cos(a)*.5,1.85+.3*np.sin(a*2),s*2.35+np.sin(a)*.5),.10,'#ff7a3a' if x>0 else '#f0d04a',6,e=.1) for a in np.linspace(0,5.6,6)])
            o+=MR_.flowers((x,.62,s*1.75),1.0,14)+MR_.flowers((x+1.2,.62,s*1.8),.8,10)
    o+=[lathe([(0,0),(1.05,0),(1.1,.36),(.92,.42),(.9,.2),(0,.2)],22,'#d8ccb4',(0,0,0),d=STONE),lathe([(.92,.32),(0,.32)],20,'#46c3dc',(0,0,0),e=.1)]+[m.tf((q*2.2,.1,-1.6),rot('y',40*q),.60) for q in(1,-1) for m in PALM_]
    for s in(1,-1): o+=lantern((s*3.6,5.0,0),AMBER,1.6)+[lathe([(.34,0),(.28,.2),(.20,1.3),(.40,1.55),(0,1.6)],10,ROCK,(s*2.3,0,L+.25),d=STONE),orb((s*2.3,1.85,L+.25),(.22,.30,.22),'#ffb04a',9,e=1.)]
    return join(o)
# ---------------------------------------------------------------- the wide marsh
def petalroof(o,y,r,h,c0,c1,n=12,c=(0,0),lift=.10):
    """a roof of long petals that turn up at the tip"""
    for i in range(n): a=(i+.5)/n*6.283;d=V(np.cos(a),0,np.sin(a));sd=V(-d[2],0,d[0]);w=r*np.sin(np.pi/n)*1.55;m=sheet(lambda u,v:V(c[0],y,c[1])+d*(r*(.05+.95*v))+V(0,h*(1-v)**1.35+lift*r*max(0,v-.72)**2*13,0)+sd*w*(2*u-1)*np.sin(np.pi*min(.93,.16+v*.72))**.8+V(0,.10*(1-(2*u-1)**2),0),5,8,'#ffffff',True,d=TURF);q=np.vstack([m.uv]*2)[:,1:2];m.c=np.clip((rgb(c0)*(1-q)+rgb(c1)*q)*(1-.16*np.abs(np.vstack([m.uv]*2)[:,0:1]*2-1)),0,1);o.append(m)
def pier_(P,y=0,deep=4.6): return [rootl([(x*1.03,y-deep,z*1.03),(x*1.01,y-deep/2,z*1.01),(x,y-.05,z)],(.24,.17),6,7) for x,z in P]
def plank(w,l,y=0,step=.42): return [lbox((0,y-.05,z),(w,.05,step*.46),None,pick(OAK,.05),d=PLANK) for z in np.arange(-l+step/2,l,step)]+[lbox((x,y-.18,0),(.10,.10,l),None,OAK[0],d=WOOD) for x in np.linspace(-w+.3,w-.3,5)]
def rope(P,y=.95): return [rootl([(x,-.25,z),(x,y+.1,z)],(.09,.07),4,6) for x,z in P]+[tube([V(a[0],y,a[1])+(V(b[0],y,b[1])-V(a[0],y,a[1]))*t-V(0,.28*4*t*(1-t),0) for t in np.linspace(0,1,7)],.035,5,'#c8a86a',d=CLOTH) for a,b in zip(P[:-1],P[1:])]
def n_house():
    """two round floors on tall legs, each under its own flower"""
    seed(1621);F=1.6;o=[rootl([(np.cos(a)*3.5,-2.4,np.sin(a)*3.5),(np.cos(a)*3.1,.4,np.sin(a)*3.1),(np.cos(a)*2.9,F,np.sin(a)*2.9)],(.24,.16),8,7) for a in np.linspace(0,6.283,9,endpoint=False)]
    o+=[lathe([(0,F-.2),(3.9,F-.2),(3.9,F),(0,F)],28,OAK[1],d=PLANK),lathe([(2.6,F),(2.75,F+.9),(2.65,F+2.6),(0,F+2.6)],26,'#e8d8b0',d=PLASTR),lathe([(1.7,F+3.4),(1.85,F+4.0),(1.75,F+5.4),(0,F+5.4)],22,'#f0e0c0',d=PLASTR)]
    petalroof(o,F+2.5,4.3,1.6,'#2f8a56','#a8d86a',13);petalroof(o,F+5.3,3.1,2.0,'#c8508e','#ffc0e0',11);petalroof(o,F+6.6,1.3,1.5,'#ff8fc4','#fff0f8',8)
    o+=[orb((0,F+8.3,0),.24,'#ffe27a',10,e=.9)]+[m.tf((0,F,0)) for m in door_(1.2,2.0,2.72,'#2f8f7a')]
    for a in(.95,-.95,1.9,-1.9,3.14): o+=glowin(F+1.4,2.72,.30,.45,a)
    for a in(0,1.25,-1.25,2.5,-2.5): o+=glowin(F+4.5,1.80,.24,.36,a)
    Q=[(np.sin(a)*3.7,np.cos(a)*3.7) for a in np.linspace(.40,5.88,15)];o+=[tube([(x,F,z),(x,F+.9,z)],.05,5,OAK[0],d=BARK) for x,z in Q]+[tube([(x,F+.9,z) for x,z in Q],.06,6,OAK[2],d=BARK)]
    o+=[box((0,F-.12-.24*i,4.0+.28*i),(.85,.06,.17),.02,col=pick(OAK),d=PLANK) for i in range(8)]+[rod_((s*.9,F+.05,3.9),(s*.9,-.4,6.1),.08,OAK[0],6,d=BARK) for s in(1,-1)]
    for i in range(6): a=.8+i*.95;o+=lantern((np.cos(a)*3.75,F+2.55,np.sin(a)*3.75),'#8ff0d0' if i%2 else '#ffd98a',1.1)
    return join(o)
def lilytub(x,z,y=0,k=1.): return [lathe([(0,0),(.42*k,0),(.50*k,.40*k),(.40*k,.42*k),(0,.34*k)],14,JADE,(x,y,z),d=STONE)]+[leaf((x,y+.35*k,z),(np.cos(a)*t,1,np.sin(a)*t),.55*k,.17*k,'#d8508e','#ffd8ec',(np.sin(a),0,-np.cos(a)),.12,.14,3,5) for t,n in((1.5,7),(.6,6)) for a in np.linspace(0,6.283,n,endpoint=False)+t]+[orb((x,y+.55*k,z),.10*k,'#ffe27a',7,e=.8)]
def n_pearls():
    """the pearl market: a wide deck, a ring of stalls and a two storeyed flower over the middle"""
    seed(1622);W,L=9.4,8.4;o=plank(W,L)+[lbox((0,-.16,s*L),(W,.16,.10),None,OAK[0],d=WOOD) for s in(1,-1)]+[lbox((s*W,-.16,0),(.10,.16,L),None,OAK[0],d=WOOD) for s in(1,-1)]+pier_([(x,z) for x in np.linspace(-W+.4,W-.4,6) for z in(-L+.4,-L/3,L/3,L-.4)])
    for i in range(8): a=(i+.5)/8*6.283;x,z=np.sin(a)*3.7,np.cos(a)*3.7-.6;o+=[rootl([(x,0,z),(x*1.02,2.0,z*1.02),(x*.92,3.8,z*.92)],(.24,.15),8,8),rootl([(x*.98,2.7,z*.98),(x*1.25,3.6,z*1.25)],(.12,.06),5,6)]+lantern((x*1.22,3.6,z*1.22),'#ffd98a' if i%2 else '#8ff0d0',1.4)
    petalroof(o,3.7,5.6,1.9,'#1f7a5a','#9fd86a',15,(0,-.6),.08);o.append(lathe([(2.1,0),(2.1,1.3),(0,1.3)],24,'#f0e0c0',(0,5.0,-.6),d=PLASTR));o+=[m.tf((0,0,-.6)) for a in np.arange(6)*1.047 for m in glowin(5.7,2.12,.28,.36,a)];petalroof(o,6.2,3.7,2.0,'#c8508e','#ffc8e4',12,(0,-.6),.09);petalroof(o,7.7,1.6,1.6,'#ff8fc4','#fff2fa',8,(0,-.6));o.append(orb((0,9.5,-.6),.34,'#e8fcff',14,e=.8))
    # the great shell in the middle
    o+=[lathe([(0,0),(1.25,0),(1.2,.5),(.95,.58),(0,.58)],20,JADE,(0,0,-.6),d=STONE)]+[m.tf((0,.55,-.6),None,1.25) for m in [LS.pearl()]]
    # stalls
    def stall(x,z,a,c0,c1,g0):
        q=[lbox((0,.84,.35),(1.35,.06,.48),None,OAK[2],d=PLANK),box((0,.42,.35),(1.28,.40,.42),.03,col=OAK[0],d=PLANK)]+[rootl([(s*1.3,-.05,t),(s*1.25,2.5,t*.9)],(.09,.07),4,6) for s in(1,-1) for t in(-.8,.8)]
        for s in(1,-1): q+=[leaf((-1.3+.65*i,2.75,0),(0,-.36,s),1.5,.44,c0 if i%2 else c1,'#fff0d8',(1,0,0),.05,-.05) for i in range(5)]
        for i in range(5): u=-1.05+.52*i;q+=[lathe([(0,0),(.20,0),(.24,.13),(.20,.13),(0,.07)],9,'#c8a86a',(u,.90,.35),d=CLOTH)]+[orb((u+.09*np.cos(b),1.02,.35+.09*np.sin(b)),.07,g0[(i+j)%len(g0)],7,e=.15,m=.2) for j,b in enumerate((0,2.1,4.2))]
        return put(q+lantern((0,2.55,.5),'#ffd98a',1.0),(x,0,z),a)
    for x,z,a,c0,c1,g0 in((-7.6,-4.6,70,'#2f8a56','#a8e08a',['#e8f4ff','#ffd8ec']),(-7.6,.4,90,'#d8508e','#ffd0e6',['#8ff0d0','#e8f4ff']),(-7.2,5.2,115,'#e0a03a','#fff0c0',['#ff9a4a','#f0d04a']),(7.6,-4.6,-70,'#d8508e','#ffd0e6',['#ff8a7a','#ffe27a']),(7.6,.4,-90,'#2f8a56','#a8e08a',['#b08aff','#e8f4ff']),(7.2,5.2,-115,'#1f8f9a','#c0f0ec',['#7fb8c8','#c8e8f0'])): o+=stall(x,z,a,c0,c1,g0)
    o+=rope([(-2.4,L-.15),(-5.0,L-.15),(-W+.15,L-.15),(-W+.15,L/2),(-W+.15,0),(-W+.15,-L/2),(-W+.15,-L+.15),(-4.6,-L+.15),(0,-L+.15),(4.6,-L+.15),(W-.15,-L+.15),(W-.15,-L/2),(W-.15,0),(W-.15,L/2),(W-.15,L-.15),(5.0,L-.15),(2.4,L-.15)])
    for s in(1,-1): o+=lilytub(s*2.9,L-1.0,0,1.2)+lilytub(s*4.6,-L+1.2,0,1.2)+festoon((s*W*.98,3.0,-L+.2),(s*3.2,3.9,-3.6),9,.5,'#8ff0d0')+festoon((s*W*.98,3.0,L-.2),(s*3.2,3.9,2.4),9,.5,'#ffd98a')+[rootl([(s*W*.98,-.2,q*(L-.2)),(s*W*.98,3.1,q*(L-.2))],(.12,.08),5,7) for q in(1,-1)]
    return join(o)
def n_weave():
    """the silk house: looms under a long leaf, dye pots, and cloth drying in the wind"""
    seed(1623);W,L=8.2,7.0;o=plank(W,L)+[lbox((0,-.16,s*L),(W,.16,.10),None,OAK[0],d=WOOD) for s in(1,-1)]+[lbox((s*W,-.16,0),(.10,.16,L),None,OAK[0],d=WOOD) for s in(1,-1)]+pier_([(x,z) for x in np.linspace(-W+.4,W-.4,5) for z in(-L+.4,0,L-.4)])
    # long open hall
    for x in np.linspace(-6.6,6.6,6):
        for z in(-6.0,-1.4): o.append(rootl([(x,0,z),(x,1.8,z),(x*.99,3.3,z)],(.19,.13),6,7))
    o+=[lbox((0,1.5,-6.05),(6.7,1.5,.08),None,'#e8d8b0',d=PLASTR)]+[m.tf((0,0,-6.05+.0)) for x in(-5.2,-2.6,0,2.6,5.2) for m in put(glowin(1.75,.1,.42,.5,0),(x,0,0))]
    for k,(s,y,l,c0,c1) in enumerate(((1,4.7,3.9,'#1f7a5a','#a8d86a'),(-1,4.7,3.4,'#1f7a5a','#8fc85a'))):
        for i in range(12): o.append(leaf((-7.0+1.27*i,y+.05*(i%2),-3.7),(0,-.42,s),l,.86,c0 if i%2 else '#2f8a56',c1,(1,0,0),.04,-.08,5,7))
    o+=[rootl([(-7.6,4.75,-3.7),(0,4.95,-3.7),(7.6,4.75,-3.7)],(.20,.20),14,8)]+[orb((s*7.7,4.85,-3.7),.26,'#ffe27a',9,e=.8) for s in(1,-1)]
    COL=['#d8508e','#1f9a9a','#e0a03a','#7a5ac8','#e85a3a']
    for i,x in enumerate((-4.9,-1.7,1.7,4.9)): # looms
        c=COL[i];o+=[lbox((x+s*.95,.95,-4.4),(.07,.95,.07),None,OAK[1],d=WOOD) for s in(1,-1)]+[lbox((x+s*.95,.55,-3.6),(.07,.55,.07),None,OAK[1],d=WOOD) for s in(1,-1)]+[rod_((x-1,1.85,-4.4),(x+1,1.85,-4.4),.09,OAK[2],d=WOOD),rod_((x-1,.95,-3.6),(x+1,.95,-3.6),.09,OAK[2],d=WOOD),stripes(sheet(lambda u,v:[x-.8+1.6*u,1.86-.90*v,-4.33+.72*v],10,6,c,True,d=CLOTH),0,.32,c,'#fff0d8'),lbox((x,.42,-2.9),(.55,.05,.20),None,OAK[2],d=PLANK)]+[lbox((x+s*.45,.2,-2.9),(.05,.2,.15),None,OAK[0]) for s in(1,-1)]
    for i,(x,z) in enumerate(((-6.6,1.0),(-5.1,1.5),(-6.4,2.7))): o+=[lathe([(0,0),(.55,0),(.66,.55),(.62,.72),(.54,.70),(0,.66)],16,'#b8784a',(x,0,z),d=STONE),lathe([(.55,.67),(0,.67)],14,COL[i],(x,0,z),e=.08),rod_((x+.2,.6,z),(x+.55,1.5,z+.2),.03,OAK[2],d=WOOD)]
    # drying lines
    for j,z in enumerate((1.4,3.2,5.0)):
        if j==0: X=(1.0,7.2)
        elif j==1: X=(2.4,7.4)
        else: X=(3.0,7.4)
        o+=[rootl([(x,0,z),(x,2.75,z)],(.10,.07),5,6) for x in X]+[tube([(X[0],2.7,z),((X[0]+X[1])/2,2.6,z),(X[1],2.7,z)],.025,4,'#c8a86a')]
        n=int((X[1]-X[0])/1.35)
        for i in range(n): a=X[0]+.25+i*1.35;c=COL[(i+j*2)%5];m=sheet(lambda u,v:[a+1.1*u,2.62-1.75*v,z+.10*np.sin(u*5+i)*v],6,8,c,True,d=CLOTH);m.w=np.clip((2.62-m.v[:,1])*.25,0,.45);q=np.vstack([m.uv]*2);m.c=m.c*(1+.35*(np.abs(q[:,1:2]-.86)<.05));m.c=np.clip(m.c,0,1);o.append(m)
    # rolls on a rack, tubs, lamps, rope
    o+=[lbox((-3.6,.5+.5*k,5.7),(1.3,.05,.42),None,OAK[1],d=PLANK) for k in range(3)]+[lbox((-3.6+s*1.3,.85,5.7),(.06,.85,.42),None,OAK[0],d=WOOD) for s in(1,-1)]+[rod_((-4.6+.5*i,.68+.5*k,5.4),(-4.6+.5*i,.68+.5*k,6.0),.16,COL[(i*2+k)%5],8,d=CLOTH) for i in range(5) for k in range(2)]
    o+=rope([(-1.9,L-.15),(-5.2,L-.15),(-W+.15,L-.15),(-W+.15,2.8),(-W+.15,-1.8),(-W+.15,-L+.15)])+rope([(1.9,L-.15),(5.2,L-.15),(W-.15,L-.15),(W-.15,2.8),(W-.15,-1.8),(W-.15,-L+.15)])+lilytub(-2.3,L-.9)+lilytub(2.3,L-.9)
    for x in(-5.3,-1.7,1.7,5.3): o+=lantern((x,3.7,-1.5),'#ffd98a',1.3)
    return join(o)
# ---------------------------------------------------------------- the forest land
def v_house():
    """a tall twin home: two mushrooms leaning on each other, joined by a bridge"""
    seed(1631);o=[lathe([(1.9,-.5),(1.75,.6),(1.5,2.6),(1.6,4.6),(1.9,5.2)],24,'#f6e6c8',(-1.2,0,-.3),d=PLASTR)]+cap_(3.5,2.3,'#5a8fd0','#b8ecff',4.8,(-1.2,-.3),.3,n=30)+[lathe([(1.45,-.5),(1.3,.6),(1.1,1.9),(1.2,2.9),(1.4,3.3)],20,'#f8ead0',(2.3,0,.5),d=PLASTR)]+cap_(2.2,1.6,'#d8507a','#ffb090',3.1,(2.3,.5),.3,n=24)
    q=[];doorway(q,1.62);o+=[m.tf((-1.2,0,-.3)) for m in q];q=[]
    for a,y in((1.0,1.6),(-1.0,1.6),(0,3.6),(1.9,3.7),(-1.9,3.4),(2.9,2.4)): winr(q,1.56 if y>2 else 1.66,a,y)
    o+=[m.tf((-1.2,0,-.3)) for m in q];q=[]
    for a,y in((.2,1.5),(1.5,1.8),(2.8,1.7)): winr(q,1.17,a,y,.36)
    o+=[m.tf((2.3,0,.5)) for m in q];tuft(o,(-2.6,.05,1.4),.7,8,.45);tuft(o,(1.0,.05,1.7),.6,7,.4);tuft(o,(3.6,.05,1.4),.5,6,.4);return join(o+[orbl((.5,2.6,1.4),.15),tube([(.2,3.3,1.0),(.45,3.2,1.3),(.5,2.8,1.4)],.03,4,BK[2],d=BARK)])
BK=VD.BK
def v_inn():
    """the inn in the great tree: round rooms in the crown, a stair that winds up the trunk"""
    seed(1632);P_=[chain([V(0,-1,0),V(0,3,0),V(.3,7,.1),V(.1,11,0)],[2.5,1.9,1.65,1.2],.4)]+[chain([V(np.cos(a)*1.6,1.7,np.sin(a)*1.6),V(np.cos(a)*3.2,.4,np.sin(a)*3.2),V(np.cos(a)*5.0,-.7,np.sin(a)*5.0)],[.8,.55,.25],.2) for a in(.9,1.9,2.9,3.9,4.9,5.7)]+[chain([V(0,8.6,0),V(np.cos(a)*2.2,10.2,np.sin(a)*2.2),V(np.cos(a)*4.3,11.0+.4*(i%2),np.sin(a)*4.3)],[.75,.5,.28],.2) for i,a in enumerate((.3,1.6,2.8,4.0,5.2))]
    m=bark(sculpt(union(P_,.5).disp(lambda p:(.09*np.sin(np.arctan2(p[:,0],p[:,2])*11+p[:,1]*.8)).astype(np.float32)),(-6,-1.2,-6),(6,12.2,6),.20,6500,BK[0],d=BARK),1.);o=[m];doorway(o,2.18,0,'#3f7fa8')
    # rooms: angle, distance, height, size, roof colours
    R_=[(.35,4.9,3.4,1.75,'#c8506a','#ffa070'),(2.45,4.9,5.0,1.65,'#5a8fd0','#b8ecff'),(4.45,4.8,6.6,1.7,'#e0a03a','#ffe9a0')]
    for a,d,y,s,c0,c1 in R_:
        x,z=np.sin(a)*d,np.cos(a)*d;q=[lathe([(0,-.9),(.5,-.8),(s*1.05,-.12),(s*1.55,-.12),(s*1.55,.06),(0,.06)],26,OAK[1],d=PLANK),lathe([(s*.98,.05),(s*1.06,.9),(s*.98,2.2),(0,2.2)],24,'#f6e6c8',d=PLASTR)]+cap_(s*1.72,1.75,c0,c1,2.15,glow=.3,n=28)
        for b in(0,.85,-.85,1.8,-1.8): winr(q,s*1.02,b,1.15,.36)
        q+=[tube([(np.sin(b)*s*1.48,.06,np.cos(b)*s*1.48),(np.sin(b)*s*1.48,.92,np.cos(b)*s*1.48)],.04,5,BK[0],d=BARK) for b in np.linspace(-2.3,2.3,13)]+[tube([(np.sin(b)*s*1.48,.92,np.cos(b)*s*1.48) for b in np.linspace(-2.3,2.3,20)],.055,5,BK[2],d=BARK)]+[orbl((np.sin(b)*s*1.6,1.55,np.cos(b)*s*1.6),.13,AMB if b>0 else AQUA) for b in(.45,-.45)]
        o+=put(q,(x,y,z),np.degrees(a))+[rootl([(np.sin(a)*1.2,y-2.6,np.cos(a)*1.2),(np.sin(a)*2.9,y-1.5,np.cos(a)*2.9),(x*.97,y-.6,z*.97)],(.45,.28),8,8)]+[lbox((np.sin(a)*2.5,y-.02,np.cos(a)*2.5),(.55,.06,1.0),rot('y',np.degrees(a)),OAK[2],d=PLANK)]
    # winding stair
    n=46
    for i in range(n): u=i/(n-1);a=-.9-u*5.4+.0;y=.15+u*6.4;r=2.75-.35*u;o.append(lbox((np.sin(a)*r,y,np.cos(a)*r),(.62,.055,.20),rot('y',np.degrees(a)+90),tn(OAK[1],.05),d=PLANK))
    o.append(tube([(np.sin(-.9-u*5.4)*(3.3-.35*u),1.05+u*6.4,np.cos(-.9-u*5.4)*(3.3-.35*u)) for u in np.linspace(0,1,44)],.055,6,BK[2],d=BARK))
    # crown of great leaves
    for k,(r,y,nn,c0,c1) in enumerate(((7.2,10.6,13,'#2f8f4a','#a8e85a'),(5.6,11.6,11,'#3fa04a','#c8f07a'),(3.8,12.6,9,'#5fae45','#e0f59a'))):
        for i in range(nn): a=(i+.5*(k%2))/nn*6.283;o.append(leaf((np.cos(a)*.6,y,np.sin(a)*.6),(np.cos(a),.16+.16*k,np.sin(a)),r,r*.25,c0,c1,(np.sin(a),0,-np.cos(a)),.06,-.22,6,9))
    for i in range(9): a=i*.698;o+=[tube([(np.cos(a)*5.2,11.0,np.sin(a)*5.2),(np.cos(a)*5.3,9.6-.5*(i%3),np.sin(a)*5.3)],.02,4,'#8fae5a'),orbl((np.cos(a)*5.3,9.45-.5*(i%3),np.sin(a)*5.3),.16,AMB if i%2 else AQUA)]
    for x,z in((-2.0,4.4),(2.0,4.4)): tuft(o,(x,.0,z),.7,8,.5);o+=[rootl([(x*1.3,-.5,z+.6),(x*1.3,1.5,z+.6),(x*1.05,2.2,z+.8)],(.12,.06),8,7),orbl((x*1.05,1.95,z+.8),.2)]
    return join(o)
def v_nectar():
    """the nectar garden: flowers taller than people round a pool that never freezes, with a pergola of roots"""
    seed(1633);o=[lathe([(8.25,-3.4),(8.35,-.12),(8.1,0),(0,0)],44,WARM[1],d=MASON),lathe([(7.9,.012),(5.6,.012)],44,'#7fae5a',d=TURF),lathe([(3.4,.014),(2.6,.014)],36,'#d8c49a',d=STONE),lathe([(2.55,-1.2),(2.7,.18),(2.5,.36),(2.25,.34),(2.2,.1),(0,.1)],30,WARM[1],d=STONE),lathe([(2.26,.24),(0,.24)],28,'#5fe0d8',e=.22)]+[lathe([(0,0),(.5,0),(.4,.3),(.16,.5),(.13,1.2),(0,1.2)],12,WARM[1],(0,.1,0),d=STONE)]
    for k,(t,l,w,c0,c1) in enumerate(((1.8,1.5,.46,'#e0408a','#ffb8dc'),(.9,1.3,.42,'#ff8ab8','#ffe0c0'),(.35,1.0,.36,'#ffc070','#fff6c0'))):
        for i in range(9): a=(i+.5*k)*.698;o.append(leaf((np.cos(a)*.1,1.2,np.sin(a)*.1),(np.cos(a)*t,1,np.sin(a)*t),l,w,c0,c1,(np.sin(a),0,-np.cos(a)),.25,.14,4,7))
    o+=[orbl((0,1.7,0),.30,'#ffe27a',1.)]+[tube([(np.sin(a)*(.6+1.1*t),1.3+.35*np.sin(t*3)-1.05*t*t,np.cos(a)*(.6+1.1*t)) for t in np.linspace(0,1,5)],.03,4,'#e0fff8',e=.2) for a in np.linspace(0,6.283,7,endpoint=False)]
    # tall bells
    for i in range(12):
        a=(i+.5)/12*6.283
        if np.cos(a)>.93: continue
        r=6.0+.9*(i%2);x,z=np.sin(a)*r,np.cos(a)*r;h=2.7+1.1*(i%3)/2;c0,c1=(('#8a5fe0','#ffd8ff'),('#ff8a4a','#ffe9a0'),('#3f8fd8','#c8f4ff'))[i%3];y0=0.;o+=[rootl([(x,y0-.6,z),(x*1.04,h*.6,z*1.04),(x*.95,h,z*.95),(x*.84,h-.12,z*.84)],(.15,.06),12,7)]
        q=lathe([(.08,.55),(.30,.40),(.46,.05),(.62,-.38),(.80,-.55)],14,c0,d=CLOTH);k=np.clip((.55-q.v[:,1:2])/1.1,0,1);q.c=rgb(c0)*(1-k)+rgb(c1)*k;q.e=.18*k[:,0];o+=[q.tf((x*.82,h-.55,z*.82)),orbl((x*.82,h-.95,z*.82),.13,'#ffe27a')]
        for j in range(3): b=j*2.1+i;o.append(leaf((x,y0+.05,z),(np.cos(b),.7,np.sin(b)),1.5,.38,'#2f8f4a','#c8f07a',(np.sin(b),0,-np.cos(b)),.0,-.25,4,6))
    # pergola of roots over the way in
    for z in(4.4,5.9,7.4): o+=[rootl([(-1.75,-.5,z),(-1.65,1.6,z),(-.9,2.8,z),(0,3.05,z),(.9,2.8,z),(1.65,1.6,z),(1.75,-.5,z)],(.17,.17),18,7)]
    for x,y in((-1.3,2.35),(0,3.1),(1.3,2.35)): o.append(rootl([(x,y,4.2),(x,y+.06,5.9),(x,y,7.6)],(.08,.08),8,6))
    for i in range(34): u=U(-1,1);z=U(4.2,7.6);o.append(leaf((u*1.45,3.1-.85*u*u,z),(U(-1,1),-.7,U(-1,1)),U(.35,.7),.13,'#2f8f4a',LIME,(1,0,0),.05,.0,3,4) if i%2 else orb((u*1.45,3.0-.85*u*u,z),.13,pick(['#ff8ab8','#fff0a0','#b08aff']),7,(1,.8,1),e=.1))
    # root benches and nectar jars
    for a in(1.35,-1.35,2.6,-2.6): x,z=np.sin(a)*3.9,np.cos(a)*3.9;o+=put([rootl([(-.95,.0,0),(-.7,.45,0),(.7,.45,0),(.95,.0,0)],(.12,.12),12,7),box((0,.50,0),(.85,.06,.26),.05,col=OAK[2],d=PLANK)],(x,0,z),np.degrees(a))
    for i in range(6): a=2.0+i*.22;x,z=np.sin(a)*4.8,np.cos(a)*4.8;o+=[lathe([(0,0),(.20,0),(.27,.20),(.16,.42),(.19,.50),(0,.50)],11,'#ffcf6a' if i%2 else '#ff9ad0',(x,0,z),e=.18),lathe([(0,.49),(.17,.49),(.13,.60),(0,.62)],9,OAK[1],(x,0,z),d=WOOD)]
    return join(o)
def s_step(): seed(1640);return step_(SAND_S[2],TURQ)
def f_step(): seed(1641);return step_('#98a2b2','#c4d0e0')
def v_step(): seed(1643);return step_(WARM[1])
def n_step(): seed(1642);return join([box((0,-.06,.02),(2.1,.06,.21),.02,col=OAK[2],d=PLANK)]+[box((s*2.0,-.22,.02),(.08,.14,.22),.02,col=OAK[0],d=WOOD) for s in(1,-1)])
PALM_=[palm_l()]
PACKS=dict(rise_solmara='s_house s_caravan s_dates s_step',rise_frostveil='f_house f_baths f_glass f_step',rise_nympha='n_house n_pearls n_weave n_step',rise_verdania='v_house v_inn v_nectar v_step')
PACKS={k:v.split() for k,v in PACKS.items()}
def make(k):
    np.random.seed(1)
    try: m=globals()[k]()
    except Exception:
        import traceback;print('FAIL',k,traceback.format_exc()[-900:],flush=True);return None
    s=float(np.ptp(m.v,0).max());bake_ao(m,14 if s>12 else 18,min(2.0,max(.25,s*.25)),.75,None);m.ao=.32+.68*m.ao;return m
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    ks=sys.argv[1].split(',') if len(sys.argv)>1 else sum(PACKS.values(),[])
    with ProcessPoolExecutor(4) as ex: ms=dict(zip(ks,ex.map(make,ks)))
    for k,m in ms.items():
        if m is not None: print(k,len(m.f),m.v.min(0).round(1),m.v.max(0).round(1))
    if any(m is None for m in ms.values()): sys.exit(1)
    for p,L in PACKS.items():
        if all(k in ms for k in L): write_glb(OUT+p+'.glb',{k:ms[k] for k in L})
