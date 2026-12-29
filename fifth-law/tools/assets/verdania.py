"""Verdania, the forest land: the mother tree, the living root bridge, mushrooms, ferns, homes grown from wood and leaf, and the three hearts of the forest.
usage: verdania.py [name,name]"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from settle import *
import props as P0
BK=['#7d5c40','#6b4c35','#94714f'];MOSS=['#4f9a3a','#6db648','#3f8450'];LIME='#c9f07a';AQUA='#6ff2d8';AMB='#ffc86a'
def bark(m,k=1.,moss=.9):
    def pn(v,n,c):
        a=np.arctan2(v[:,0],v[:,2]);s=(.5+.5*np.sin(a*9+v[:,1]*.8/k+fbm(v,.5/k,3,3)*7))[:,None];q=rgb(BK[1])*(1-s)+rgb(BK[2])*s;up_=np.clip((n[:,1:2]-.25+fbm(v,.7/k,3,5)[:,None]*.5)*2.4,0,1)*moss;return q*(1-up_)+rgb(MOSS[0])*(.8+.4*s)*up_
    return m.paint(pn)
def rootl(pts,r,n=14,seg=9): return tube(curve([V(*p) for p in pts],n),np.linspace(r[0],r[1],n),seg,BK[0],d=BARK)
def leaf(p,d,ln,w,c0,c1,side=(1,0,0),e=.0,cup=.14,nu=5,nv=7):
    d=norm(V(*d));sd=np.asarray(side,float);sd=norm(sd-d*(sd@d));k=np.cross(sd,d);p=V(*p);m=sheet(lambda u,v:p+d*ln*v+k*ln*cup*(v*v-.6*(2*u-1)**2)+sd*w*(2*u-1)*np.sin(np.pi*min(1.,.12+v*.88))**.7,nu,nv,'#ffffff',True,d=TURF);q=np.vstack([m.uv]*2);x=np.abs(q[:,0]*2-1);m.c=np.clip((np.outer(1-q[:,1],rgb(c0))+np.outer(q[:,1],rgb(c1)))*(.78+.42*(1-x)**2)[:,None],0,1);m.e=e*q[:,1];return m
def orbl(c,r,col=AMB,e=.95): return orb(c,r,col,12,e=e)
def tuft(o,c,r,n,s=.35): 
    for i in range(n): a=U(0,6.28);q=r*np.sqrt(U(0,1));d=V(np.cos(a)*.6,1,np.sin(a)*.6);o.append(leaf(V(*c)+V(np.cos(a)*q,0,np.sin(a)*q),d,s*U(.7,1.3),s*.28,MOSS[2],MOSS[1],(np.sin(a),0,-np.cos(a)),nu=3,nv=4))
def cap_(r,h,col,col2,y,c=(0,0),glow=.25,dots='#fff4d8',n=26,flat=False):
    """mushroom cap: bell on top, lit gills below"""
    T=np.linspace(0,1,11);pr=[(r*np.sin(t*1.45)**(.72 if flat else .9)+.0,y+h*max(np.cos(t*1.5708),0)**(.55 if flat else .9)) for t in T]+[(r*1.0,y-h*.10),(r*.93,y-h*.16)];m=lathe(pr[::-1],n,col,(c[0],0,c[1]),d=LEATHER_);k=np.clip((np.hypot(m.v[:,0]-c[0],m.v[:,2]-c[1])/r)[:,None],0,1)**2;m.c=rgb(col)*(1-k)+rgb(col2)*k;m.e=.10*k[:,0];o=[m]
    g_=lathe([(r*.16,y-h*.02),(r*.55,y-h*.16),(r*.95,y-h*.15)],n*2,'#ffe2b8',(c[0],0,c[1]),d=CLOTH);a=np.arange(len(g_.v));g_.c=g_.c*(.72+.28*(np.round(np.arctan2(g_.v[:,0]-c[0],g_.v[:,2]-c[1])/(np.pi/n))%2))[:,None];g_.e=glow*np.ones(len(a));o.append(g_)
    for i in range(int(9+r*3)):
        t=np.sqrt(U(.02,.82));a_=i*2.4;y_=np.interp(t*r,[p[0] for p in pr[:11]],[p[1] for p in pr[:11]]);q=r*U(.04,.095);o.append(orb((c[0]+np.cos(a_)*t*r,y_+.01,c[1]+np.sin(a_)*t*r),q,dots,7,(1,.45,1),e=.25))
    return o
def stem(p,r,col='#f3e4c6'): m=tube(curve([V(*q) for q in p],12),np.interp(np.linspace(0,1,12),[0,.18,.6,1],[r*1.55,r*1.05,r*.8,r]),12,col,d=CLOTH);return m
def shroom_a():
    seed(801);return join([stem([(0,-.2,0),(.10,1.3,.05),(-.05,2.6,0),(0,3.5,0)],.42)]+cap_(2.3,1.5,'#d8486a','#ff9a7a',3.1)+[lathe([(.42,2.5),(.80,2.35),(.86,2.22),(.46,2.42)],16,'#fff0d8',d=CLOTH)])
def shroom_b():
    seed(802);o=[stem([(0,-.2,0),(.3,2.6,.1),(.1,5.4,0),(0,7.2,0)],.46,'#cfe8ea')]+cap_(1.9,2.4,'#3f7fd8','#6ff2e8',6.6,glow=.8,dots='#d8fff8')+[stem([(.3,-.1,.6),(.9,1.6,.9),(1.0,3.2,1.0)],.22,'#cfe8ea')]+cap_(.95,1.2,'#4f8fe0','#7ff2e8',2.95,(1.0,1.0),.8,'#d8fff8',18);return join(o)
def shroom_c():
    seed(803);o=[]
    for x,z,h,r,c in((0,0,.9,.42,'#ff9a4a'),(.5,.2,.55,.28,'#ffb85a'),(-.35,.42,.62,.30,'#ff8a5a'),(-.3,-.38,.40,.22,'#ffc87a'),(.25,-.45,.34,.18,'#ff9a4a')): o+=[stem([(x,-.1,z),(x*1.05,h*.5,z),(x*1.1,h,z*1.1)],r*.24)]+cap_(r,r*.62,c,'#ffe2a0',h*.92,(x*1.1,z*1.1),.7,n=14)
    return join(o)
def bouncer():
    """wide springy cap: jumping on it throws you high"""
    seed(804);return join([stem([(0,-.3,0),(0,.4,0),(0,.95,0)],.95,'#f8e6d0')]+cap_(2.4,.62,'#8a5fe0','#ff9ae0',.95,glow=.55,dots='#ffe9ff',n=30,flat=True)+[hoop(1.25,.05,'#ffd8ff',1.50,e=.7)])
def fern():
    seed(805);o=[]
    for i in range(9):
        a=i*2.4;ln=U(2.2,3.1);d=V(np.cos(a),0,np.sin(a));t=np.linspace(0,1,9);sp=[d*ln*.78*u+V(0,ln*(1.05*u-.72*u*u),0) for u in t];sd=V(-d[2],0,d[0]);o.append(tube(sp,np.linspace(.045,.010,9),5,'#5f8f3a',d=BARK))
        for j in range(1,9):
            u=j/9;p=d*ln*.78*u+V(0,ln*(1.05*u-.72*u*u),0);l=.78*np.sin(np.pi*min(1,.18+u*.80))
            for s in(1,-1): o.append(leaf(p,sd*s+d*.55+V(0,-.10,0),l,.13,'#2f7a3f','#9ade5a',d,.03,.08,3,4))
    return join(o)
def frond():
    """a young curled giant leaf, taller than a person"""
    seed(806);o=[]
    for a,l in((0,1.),(2.1,.8),(4.2,.7)):
        d=V(np.cos(a),0,np.sin(a));t=np.linspace(0,1,26);p=[]
        for u in t: 
            q=np.clip((u-.62)/.38,0,1)*5.2;r=.42*(1-.75*np.clip((u-.62)/.38,0,1));p.append((d*(.5*min(u,.62)+ (np.sin(q)*r if u>.62 else 0))+V(0,3.6*min(u,.62)+((1-np.cos(q))*-r*.9+np.sin(q)*0 if u>.62 else 0)+(.25*np.sin(min(q,1.57)) if u>.62 else 0),0))*l)
        m=tube(p,np.linspace(.10,.05,26)*l,8,'#7cc24a',d=TURF);m.e=np.append(np.repeat(np.clip((t-.6)*1.2,0,1),8),[0,1])*.35;o.append(m)
        for j in range(3,17,2): o.append(leaf(p[j],norm(d+V(0,.5,0)),.42*l,.10,'#3f8f3a','#b8ee6a',(0,0,1) if abs(d[2])<.7 else (1,0,0)))
    return join(o)
def rootseg(lo=False):
    """10 m of the living bridge: twisted roots below the deck, a rail on each side. Ends meet the next piece."""
    seed(807);o=[];L=10.6;z=np.linspace(-L/2,L/2,7 if lo else 12);n=6
    for i in range(n):
        f=i/n*6.283;a=f+(z/10+.5)*6.283/n;x=np.cos(a)*2.75;y=np.minimum(-1.25+np.sin(a)*1.15,-.80);r=.52+.10*np.sin(i*2.2);o.append(tube(np.stack([x,y,z],1),r,6 if lo else 10,BK[i%3],d=BARK))
    o.append(tube(np.stack([z*0,z*0-1.35,z],1),1.05,7 if lo else 10,BK[1],d=BARK))
    for s in(1,-1):
        o.append(tube(np.stack([s*(2.98+.10*np.sin(z/10*6.283)),.98+.10*np.sin(z/10*12.566+s),z],1),.12,5 if lo else 8,BK[0],d=BARK))
        for k in range(4): zz=-3.75+k*2.5;o.append(tube([(s*2.75,-.8,zz),(s*3.12,.2,zz+.15*(-1)**k),(s*2.98,1.0,zz)],[.20,.12,.08],4 if lo else 7,BK[2],d=BARK))
        if not lo:
            o.append(tube(np.stack([s*(3.0+.12*np.sin(z*1.3)),.48+.16*np.cos(z*.9+s),z],1),.05,5,BK[2],d=BARK))
            for k in range(13): zz=-4.8+k*.8;d=(s*U(.3,1),U(-.4,.9),U(-.6,.6));o.append(leaf((s*2.98,.98+.08*np.sin(zz*1.25),zz),d,U(.30,.48),.10,MOSS[2],'#a8e85a',(0,.3,1),.05,nu=3,nv=4))
            zz=2.5*s;o+=[tube([(s*2.98,1.0,zz),(s*3.0,1.75,zz),(s*2.72,2.05,zz),(s*2.50,1.92,zz)],[.07,.055,.04,.025],6,BK[2],d=BARK),orbl((s*2.48,1.68,zz),.16)]+[leaf((s*2.48,1.93,zz),(np.cos(a),-1.1,np.sin(a)),.34,.11,MOSS[0],LIME,(np.sin(a),0,-np.cos(a)),.1,nu=3,nv=4) for a in np.linspace(0,6.283,4,endpoint=False)]
    m=join(o);u=np.clip(m.n[:,1:2]*1.6-.35,0,1)*(m.v[:,1:2]>-.2)*.0;m.c=m.c*(1-u)+rgb(MOSS[0])*u;return m
def rootseg_lo(): return rootseg(True)
def rootgate():
    """the way in: two roots lean together over the road and hold a lantern flower"""
    seed(808);o=[]
    for s in(1,-1):
        o.append(rootl([(s*5.4,-1.2,.4),(s*4.9,2.2,0),(s*4.2,5.0,0),(s*1.9,7.4,0),(-s*.6,8.1,.15*s)],(1.05,.26),22,12));o.append(rootl([(s*6.8,-.6,1.2),(s*5.5,1.4,.5),(s*4.9,3.4,.2),(s*3.8,6.0,-.2),(s*1.2,7.9,-.2)],(.55,.14),18,8));o.append(rootl([(s*4.2,-.6,-1.6),(s*4.7,1.2,-.7),(s*4.9,3.0,-.3)],(.50,.20),12,8));tuft(o,(s*5.4,.1,.3),1.5,14,.7)
        for i in range(12): u=i/11;p=V(s*(4.95-3.0*u**1.6),2.4+5.4*u**.8,.25);o.append(leaf(p,(s*U(.2,1),U(-.2,1),U(.2,1)),U(.55,.95),.20,MOSS[2],LIME if i%3 else '#ffb0d8',(0,1,.3),.05))
        for i in range(4): x=s*(3.9-.95*i);y=6.6+.40*i;l=U(.7,1.7);o+=[tube([(x,y,0),(x,y-l,0)],.02,4,'#8fae5a',d=CLOTH),orbl((x,y-l-.12,0),.13,AQUA)]
    for a in np.linspace(0,6.283,7,endpoint=False): o.append(leaf((0,7.7,0),(np.cos(a),-1.5,np.sin(a)),1.25,.42,'#ff8ab8','#ffe0a0',(np.sin(a),0,-np.cos(a)),.35))
    return join(o+[orbl((0,6.9,0),.42)])
def leaflamp():
    seed(809);o=[rootl([(0,-.3,0),(.06,1.2,.04),(-.08,2.4,0),(.30,3.35,0),(.95,3.35,0)],(.15,.05),16,8)];tuft(o,(0,.02,0),.35,7,.45)
    for a in np.linspace(0,6.283,6,endpoint=False): o.append(leaf((1.0,3.38,0),(np.cos(a)*.75,-1.3,np.sin(a)*.75),.72,.24,'#5fae45',LIME,(np.sin(a),0,-np.cos(a)),.25))
    return join(o+[orbl((1.0,2.92,0),.20)])
def roofleaf(o,y,r,h,c0,c1,n=11,rows=3):
    for k in range(rows):
        for i in range(n-k*2): a=(i+.5*(k%2))/(n-k*2)*6.283;b=k/rows;o.append(leaf((np.cos(a)*r*(.10+.0*b),y+h*(1-.0*b)+.02*k,np.sin(a)*r*.10),(np.cos(a),-h/r*(1.02-.0*b)+.05*k,np.sin(a)),np.hypot(r,h)*(1.08-.30*b),r*.34*(1-.22*b),c0,c1,(np.sin(a),0,-np.cos(a)),.04,-.10,5,8))
    o+=[tube([(0,y+h*.9,0),(.05,y+h*1.22,0),(.22,y+h*1.42,.05)],[.12,.07,.03],7,BK[2],d=BARK),orbl((.24,y+h*1.44,.05),.13,AQUA)]
def doorway(o,r,z0=0,c='#7a4a2a'): o+= [q.tf((0,z0,r)) for q in [lathe([(0,0),(.74,0),(.74,.12),(0,.12)],20,WARM[1],d=STONE).tf((0,-.06,.45)),box((0,.98,.02),(.52,.98,.07),.05,col=c,d=PLANK),tube([(-.62,0,.08),(-.64,1.5,.08),(-.40,2.12,.08),(0,2.30,.08),(.40,2.12,.08),(.64,1.5,.08),(.62,0,.08)],.11,8,BK[0],d=BARK),orb((.34,1.0,.14),.06,GOLD,8,m=.9)]]
def winr(o,r,a,y,s=.42): 
    R_=rot('y',np.degrees(a));f=V(np.sin(a),0,np.cos(a))*r+V(0,y,0);o+=[disc(s,(0,0,0),GLOW,.9).tf(f+R_@V(0,0,.05),R_),hoop(s,.075,BK[2],.06,z=True).tf(f,R_),box((0,0,.06),(s,.035,.03),.01,col=OAK[1],d=WOOD).tf(f,R_),box((0,0,.06),(.035,s,.03),.01,col=OAK[1],d=WOOD).tf(f,R_)]
def trunkhouse():
    """a home inside a living stump, under a roof of leaves"""
    seed(810);P_=[chain([V(0,-.5,0),V(0,1.8,0),V(.1,4.2,0)],[2.75,2.35,2.25],.4)]+[chain([V(np.cos(a)*1.9,1.5,np.sin(a)*1.9),V(np.cos(a)*3.1,.35,np.sin(a)*3.1),V(np.cos(a)*4.1,-.35,np.sin(a)*4.1)],[.75,.50,.22],.2) for a in(.5,2.5,3.5,4.4,5.7)]
    m=bark(sculpt(union(P_,.5).disp(lambda p:(.08*np.sin(np.arctan2(p[:,0],p[:,2])*13+p[:,1])).astype(np.float32)),(-4.5,-.7,-4.5),(4.5,4.9,4.5),.15,4200,BK[0],d=BARK),1.);o=[m];doorway(o,2.42,0,'#3f7fa8')
    for a,y in((1.05,1.7),(-1.05,1.7),(2.4,2.2),(-2.4,2.9),(.62,3.5),(-.62,3.5)): winr(o,2.33,a,y)
    roofleaf(o,3.9,3.7,2.3,'#2f8f4a','#c8f07a');o.append(tube([(1.3,4.6,-1.2),(1.5,6.4,-1.3),(1.45,7.2,-1.3)],[.36,.30,.34],10,BK[1],d=BARK));o+=[tube([(1.35,2.9,2.1),(1.7,3.0,2.7),(1.75,2.75,2.85)],[.06,.045,.03],6,BK[2],d=BARK),orbl((1.75,2.5,2.85),.17)];tuft(o,(-2.4,.05,2.2),.8,10,.5);return join(o)
def capHouse(): 
    """a mushroom home with a round balcony"""
    seed(811);o=[lathe([(2.2,-.4),(2.05,.6),(1.75,2.2),(1.85,3.9),(2.1,4.4)],26,'#f6e6c8',d=PLASTR)]+cap_(4.3,2.7,'#c8506a','#ffa070',4.0,glow=.3,n=34);doorway(o,1.92)
    for a,y in((1.2,1.5),(-1.2,1.5),(0,3.25),(2.6,2.4),(-2.6,2.4)): winr(o,1.80 if y>2 else 1.88,a,y)
    o.append(lathe([(1.8,2.62),(3.05,2.62),(3.05,2.78),(1.8,2.78)],26,OAK[2],d=PLANK,a0=20,a1=160).tf((0,0,0),rot('y',0)));o+=[tube([(np.cos(a)*2.98,3.55,np.sin(a)*2.98) for a in np.radians(np.linspace(20,160,16))],.06,6,BK[2],d=BARK)]+[tube([(np.cos(a)*2.98,2.7,np.sin(a)*2.98),(np.cos(a)*2.98,3.55,np.sin(a)*2.98)],.045,5,BK[0],d=BARK) for a in np.radians(np.linspace(20,160,9))];tuft(o,(2.0,.05,1.4),.7,8,.45);tuft(o,(-2.0,.05,1.2),.7,8,.45);return join(o)
def podhouse():
    """seed pods hang from a bent trunk; a ladder of roots leads up"""
    seed(812);o=[rootl([(-2.6,-.6,-1.2),(-2.7,3.2,-1.0),(-1.9,6.6,-.6),(.2,8.4,0),(2.2,7.9,.2),(2.9,7.0,.3)],(1.0,.22),26,12)]
    for x,y,z,s,c in((.1,3.9,0,1.75,'#d8a24a'),(2.8,5.0,.3,1.05,'#c8784a')):
        pr=[(0,-1.15),(.45,-1.0),(.86,-.45),(1.0,.15),(.82,.8),(.42,1.25),(.12,1.5),(0,1.52)];m=lathe([(r*s,y_*s) for r,y_ in pr],22,c,(x,y,z),d=PLANK);a=np.arctan2(m.v[:,0]-x,m.v[:,2]-z);m.c=m.c*(.82+.22*np.cos(a*11))[:,None];o+=[m,tube([(x,y+1.45*s,z),(x*.98,y+1.45*s+1.0,z)],.10,7,BK[2],d=BARK)]
        for k in range(9): b=k*.698;o.append(leaf((x,y+1.42*s,z),(np.cos(b),-.55,np.sin(b)),s*1.05,s*.32,'#2f8f4a',LIME,(np.sin(b),0,-np.cos(b)),.05,-.1))
        winr(o,s*.94,.55,0,s*.24);o[-4:]=[q.tf((x,y+.12*s,z)) for q in o[-4:]];winr(o,s*.94,-.65,0,s*.24);o[-4:]=[q.tf((x,y+.12*s,z)) for q in o[-4:]]
    for i in range(11): u=i/10;a=-.4+u*2.5;o.append(lbox((.1+np.cos(a)*2.5,.25+u*2.3,np.sin(a)*2.5),(.55,.07,.26),rot('y',-np.degrees(a)),OAK[2],d=PLANK));o.append(tube([(.1+np.cos(a)*2.5,-.2,np.sin(a)*2.5),(.1+np.cos(a)*2.5,.22+u*2.3,np.sin(a)*2.5)],.09,6,BK[0],d=BARK))
    o+=[lathe([(0,2.42),(1.65,2.42),(1.7,2.55),(0,2.55)],20,OAK[2],(.1,0,0),d=PLANK)]+[orbl((-1.2,6.3,.2),.16),tube([(-1.2,7.3,0),(-1.2,6.4,.2)],.02,4,'#8fae5a')];tuft(o,(-2.6,.05,-.6),1.1,12,.55);return join(o)
def hall():
    """the meeting hall: a ring of living pillars under one great leaf crown"""
    seed(813);o=[lathe([(0,-.3),(5.6,-.3),(5.5,.18),(5.2,.28),(0,.28)],36,WARM[1],d=STONE),hoop(3.0,.06,GOLD,.29),disc(1.0,(0,0,0),AQUA,.35).tf((0,.295,0),rot('x',-90))]
    for i in range(9):
        a=(i+.5)/9*6.283;d=V(np.cos(a),0,np.sin(a));o.append(rootl([d*5.0+V(0,-.4,0),d*4.7+V(0,2.0,0),d*4.4+V(0,3.8,0),d*2.4+V(0,5.6,0),d*.5+V(0,6.2,0)],(.46,.16),18,9));o.append(rootl([d*4.4+V(0,3.6,0),d*5.4+V(0,4.7,0)],(.20,.08),6,6));q=d*5.4+V(0,4.6,0);o+=[tube([q,q-V(0,.6,0)],.02,4,'#8fae5a'),orbl(q-V(0,.72,0),.15,AMB if i%2 else AQUA)]
    for k,(r,h,c0,c1) in enumerate(((6.6,2.2,'#2f8f4a','#a8e85a'),(4.9,2.0,'#ff8ab8','#ffe0a0'),(3.0,1.8,'#2f8f4a','#d8f58a'))):
        for i in range(12-k*2): a=(i+.5*(k%2))/(12-k*2)*6.283;o.append(leaf((np.cos(a)*.3,6.4+.75*k,np.sin(a)*.3),(np.cos(a),-h/r+.10,np.sin(a)),r*1.05,r*.30,c0,c1,(np.sin(a),0,-np.cos(a)),.06,-.10,5,9))
    return join(o+[orbl((0,9.1,0),.42)]+[tube([(0,7.6,0),(0,9.0,0)],[.2,.08],8,BK[2],d=BARK)])
def leafstall():
    seed(814);o=[]
    for x,z in((-1.5,-.9),(1.5,-.9),(-1.5,.9),(1.5,.9)): o.append(rootl([(x*1.05,-.2,z),(x,1.4,z),(x*.85,2.6,z*.8)],(.12,.06),9,7))
    o.append(box((0,.92,.7),(1.55,.07,.42),.03,col=OAK[2],d=PLANK));o.append(box((0,.48,.62),(1.45,.42,.05),.02,col=OAK[0],d=PLANK))
    for s in(1,-1): 
        for i in range(4): o.append(leaf((-1.35+.9*i,2.75,0),(0,-.28,s),1.75,.52,'#e0558a' if i%2 else '#3f9a4a','#ffd0b0' if i%2 else LIME,(1,0,0),.06,-.08))
    for i in range(9): o.append(orb((-1.2+.3*i,1.08,.70+.12*(-1)**i),.12,['#ff7a4a','#c8f06a','#b06bff'][i%3],9,e=.15))
    return join(o+[orbl((0,2.35,.5),.13)])
def heartbud():
    """a closed heart of the forest: grey petals asleep"""
    seed(815);o=[rootl([(0,-.4,0),(.1,.6,0),(0,1.3,0)],(.34,.20),10,9)]
    for i in range(5): a=i*1.257;d=V(np.cos(a),0,np.sin(a));o.append(rootl([d*.2+V(0,.5,0),d*1.0+V(0,.20,0),d*1.9+V(0,-.25,0)],(.20,.06),8,7))
    for k in range(2):
        for i in range(6): a=(i+.5*k)*1.047;o.append(leaf((np.cos(a)*.18,1.2,np.sin(a)*.18),(np.cos(a)*.42,1,np.sin(a)*.42),1.55-.15*k,.52,'#6a6a7a','#a8a0a8',(np.sin(a),0,-np.cos(a)),.0,-.42,5,8))
    return join(o)
def heartbloom():
    seed(816);o=[rootl([(0,-.4,0),(.1,.6,0),(0,1.3,0)],(.34,.20),10,9)]
    for i in range(5): a=i*1.257;d=V(np.cos(a),0,np.sin(a));o.append(rootl([d*.2+V(0,.5,0),d*1.0+V(0,.20,0),d*1.9+V(0,-.25,0)],(.20,.06),8,7))
    for k,(t,l,c0,c1) in enumerate(((1.6,1.75,'#e0408a','#ffb8dc'),(.9,1.5,'#ff6aa8','#ffe0c0'),(.4,1.1,'#ffa060','#fff0a0'))):
        for i in range(7): a=(i+.5*k)*.8976;o.append(leaf((np.cos(a)*.16,1.25,np.sin(a)*.16),(np.cos(a)*t,1,np.sin(a)*t),l,.46,c0,c1,(np.sin(a),0,-np.cos(a)),.45,.16,5,8))
    return join(o+[orbl((0,1.62,0),.34,LIME,1.)]+[orbl((np.cos(a)*.42,1.9+.1*(-1)**i,np.sin(a)*.42),.07,'#ffe27a') for i,a in enumerate(np.linspace(0,6.283,8,endpoint=False))])
def rootnest():
    seed(817);o=[]
    for k in range(4):
        for i in range(13): a=i/13*6.283+k*.24;r=5.1+.35*k-.0*i;b=a+.95;o.append(rootl([(np.cos(a)*r,.15+.40*k,np.sin(a)*r),(np.cos((a+b)/2)*(r+.35),.45+.42*k,np.sin((a+b)/2)*(r+.35)),(np.cos(b)*r,.25+.42*k,np.sin(b)*r)],(.34,.16),7,6))
    for i in range(70): a,q=U(0,6.28),4.6*np.sqrt(U(0,1));o.append(leaf((np.cos(a)*q,.18+.05*U(0,1),np.sin(a)*q),(U(-1,1),.22,U(-1,1)),U(.7,1.3),.28,MOSS[2] if i%4 else '#e0708a',LIME if i%4 else '#ffd8c0',(U(-1,1),0,U(-1,1)),.02,nu=3,nv=4))
    for i in range(6): a=i*1.05+.3;o.append(orbl((np.cos(a)*5.5,1.95,np.sin(a)*5.5),.15,AQUA if i%2 else AMB))
    return join(o)
def signroot():
    seed(818);o=[rootl([(0,-.3,0),(.08,1.1,0),(-.04,2.3,0)],(.16,.08),10,8)]
    for y,a,c in((1.95,.35,'#3f9a4a'),(1.45,-2.7,'#3f7fd8')): R_=rot('y',np.degrees(a));o+=[box((.62,y,.10),(.62,.17,.035),.02,R_,OAK[2],d=PLANK) if False else box((0,0,0),(.62,.17,.035),.02,None,OAK[2],d=PLANK).tf(V(0,y,.1)+R_@V(.62,0,0),R_),gem(.5,.17,4,c,.5,e=.3).tf(V(0,y,.1)+R_@V(1.2,0,0),R_@rot('z',-90),(.6,.6,.25))]
    tuft(o,(0,.02,0),.4,7,.4);return join(o+[orbl((-.04,2.45,0),.13)])
def moth(): 
    """everything that hangs on the mother tree: lights on vines, shelf mushrooms, the door in the trunk. Real metres."""
    seed(819);o=[]
    for i in range(15): a=i*2.399;y=2.4+i*1.15;r=9.0-.16*y+U(-.2,.4);d=V(np.sin(a),0,np.cos(a));m=join(cap_(U(1.3,2.0),.7,['#ff8a5c','#ffc06a','#e0607a'][i%3],'#ffe9b0',0,glow=.75,n=20,flat=True));o.append(m.tf(d*r+V(0,y,0)))
    for i in range(34): a=i*2.399;r=8+20*np.sqrt(U(.05,1));y=U(26,34);l=U(5,15);x,z=np.sin(a)*r,np.cos(a)*r;o+=[tube([(x,y,z),(x+.3,y-l*.5,z),(x,y-l,z)],.045,4,'#6f9a4a',d=BARK),orbl((x,y-l-.35,z),U(.35,.6),[AMB,AQUA,'#ffb0e0'][i%3])]+[leaf((x,y-l*q,z),(np.cos(q*20),-.3,np.sin(q*20)),.8,.25,MOSS[0],LIME,(0,1,0),.05,nu=3,nv=4) for q in(.25,.5,.75)]
    return join(o)
OPEN={k:globals()[k] for k in 'shroom_a shroom_b shroom_c bouncer fern frond rootseg rootseg_lo rootgate leaflamp trunkhouse capHouse podhouse hall leafstall heartbud heartbloom rootnest signroot moth'.split()}
def make(k):
    np.random.seed(1)
    try: m=OPEN[k]()
    except Exception:
        import traceback;print('FAIL',k,traceback.format_exc()[-600:],flush=True);return None
    s=float(np.ptp(m.v,0).max());bake_ao(m,18 if s>5 else 24,min(2.2,max(.25,s*.25)),.75,None if k in('rootseg','rootseg_lo','moth') else -.02);m.ao=.30+.70*m.ao;return m
def tree():
    """the mother tree, a quarter of its real size, in the same form as every other tree"""
    w,an=branchy(77,17.5,2.15,.05,13,1.06,BK[0],13);w.paint(lambda v,n,c:c*.55+.45*rgb(BK[2])*(.8+.3*fbm(v,1.2,3,4)[:,None])+0);return w,leafcards(an,3,62,1.75,77)
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    ks=sys.argv[1].split(',') if len(sys.argv)>1 else list(OPEN)
    with ProcessPoolExecutor(3) as ex: ms=dict(zip(ks,ex.map(make,ks)))
    if any(m is None for m in ms.values()): sys.exit(1)
    for k,m in ms.items(): print(k,len(m.f),m.v.min(0).round(2),m.v.max(0).round(2))
    if len(sys.argv)<2:
        w,l=tree();print('mother',len(w.f),len(l.f),w.v.max(0).round(1));ms['wood_mother']=w;ms['leaves_mother']=l;P0.write_foliage(OUT+'verdania.glb',ms)
