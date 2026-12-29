"""Architecture and nature kit for Elyndor. Every prop is a named mesh in a pack; the game instances them.
usage: props.py village|nature|landmarks"""
import sys,os; sys.path.insert(0,os.path.dirname(__file__))
from kit import *
STONE,MASON,PLASTR,WOOD,PLANK,TILE,ROCK,TURF,CLOTH,BARK,CRYSTAL=map(fam,(0,1,2,3,4,5,6,8,10,11,14))
OUT=os.path.join(os.path.dirname(__file__),'../../public/assets/')
ST=['#d9cbb0','#cbbb9d','#e3d6bd','#bfae94'];WD=['#7a5232','#6b4529','#8a5f3b'];RF=['#c4603a','#b4502f','#d27448','#a84a30'];BL=['#2f5fb8','#28519f','#3a70cf','#244a94'];GOLD='#e8b142';PLASTER='#f1e4c8'
g=np.random.default_rng(3);U=g.uniform
def tint(c,a=.08): return np.clip(rgb(c)*(1+g.normal()*a),0,1)
def pick(l,a=.07): return tint(l[g.integers(len(l))],a)
def stone(c,h,b=.05,R=None,p=ST): return box(c,h,b,R,pick(p),d=STONE)
def beam(a,b,w=.09,p=WD):
    a,b=V(*a),V(*b);d=b-a;L=np.linalg.norm(d);y=d/L;x=np.cross(y,V(0,0,1));x=np.cross(y,V(1,0,0)) if np.linalg.norm(x)<.1 else x;x/=np.linalg.norm(x);R=np.stack([x,y,np.cross(x,y)],1);return box((a+b)/2,(w,L/2,w),.025,R,pick(p),d=WOOD)
def course(x0,x1,y,z,h=.28,dep=.16,axis='x',p=ST):
    """one row of irregular ashlar"""
    o=[];x=x0
    while x<x1-.02:
        l=min(U(.4,.8),x1-x);l=x1-x if x1-x-l<.22 else l;c=(x+l/2,y+h/2,z+U(-.015,.015));H=(l/2-.008,h/2-.008,dep*U(.95,1.08));o.append(lbox(c if axis=='x' else (c[2],c[1],c[0]),H if axis=='x' else (H[2],H[1],H[0]),None,pick(p),d=STONE));x+=l
    return o
def ringstones(r,y,h,n,dep,p=ST,b=.04,a0=0,a1=2*np.pi):
    o=[]
    for i in range(n):
        a=a0+(a1-a0)*(i+.5)/n;w=r*(a1-a0)/n/2;o.append(stone((np.sin(a)*r,y+h/2,np.cos(a)*r),(w*1.02,h/2-.006,dep),b,rot('y',np.degrees(a)),p))
    return o
def roof(w,l,h,y,ov=.45,pal=RF,curve_=.35,z0=0,tile=.34):
    """gabled roof along z with chunky, slightly crooked tiles and a flared eave"""
    o=[];hw=w/2+ov;hl=l/2+ov;S_=np.hypot(hw,h);rows=max(4,int(S_/tile));cols=max(4,int(2*hl/(tile*1.15)))
    pt=lambda t:(hw*(1-t),y+h*t**1.18-curve_*(1-t)**2.5*.6-(ov*h/hw)*(1-t)*.3)
    for s in(1,-1):
        for r_ in range(rows):
            t0,t1=r_/rows,(r_+1.25)/rows;x0,y0=pt(t0);x1,y1=pt(min(t1,1));ln=np.hypot(x1-x0,y1-y0);a=np.degrees(np.arctan2(y1-y0,x0-x1))
            for c in range(cols):
                z=z0-hl+(c+.5+(r_%2)*.5-.25)*2*hl/cols+U(-.02,.02);R=rot('z',-a*s if s>0 else a)@rot('y',U(-3,3))
                o.append(lbox((s*(x0+x1)/2,(y0+y1)/2+.05+U(0,.02),z),(ln/2,.035,hl/cols*.97),R,pick(pal,.1),d=STONE))
    for s in(1,-1): # bargeboards
        for e in(1,-1):
            P=[(e*pt(t)[0],pt(t)[1]-.03,z0+s*(hl+.02)) for t in np.linspace(0,1,7)]
            for a,b in zip(P,P[1:]): o.append(beam(a,b,.075))
        o.append(ball_((0,y+h+.10,z0+s*(hl+.02)),.12,GOLD,m=.9))
    o.append(tube([(0,y+h+.05,z0-hl),(0,y+h+.09,z0),(0,y+h+.05,z0+hl)],.10,8,pal[1],d=STONE));return o
def ball_(c,r,col,n=12,sq=(1,1,1),**k):
    if n<=8: return blob(c,r,col,sq,**k)
    t=np.linspace(-np.pi/2,np.pi/2,n//2+2);return lathe([(max(np.cos(a),0)*r,np.sin(a)*r) for a in t],n,col,**k).tf(c,None,sq)
def arch_pts(w,h,n=12): return [(-w/2,0)]+[(np.cos(a)*-w/2,h+np.sin(a)*w/2) for a in np.linspace(0,np.pi,n)]+[(w/2,0)]
def panel(w,h,col,arched=True,**k):
    p=np.array(arch_pts(w,h) if arched else [(-w/2,0),(-w/2,h),(w/2,h),(w/2,0)]);c=np.array([[0,h*.6]]);v=np.vstack([c,p]);n=len(p);f=[[0,i+2,i+1] for i in range(n-1)]+[[0,1,n]];return Mesh(np.column_stack([v,np.zeros(len(v))]),f,np.tile([0,0,1.],(len(v),1)),rgb(col),**k)
def window(w=.7,h=.7,arched=True,shut=True,glow=.62):
    o=[panel(w,h,'#ffc55a',arched,e=glow).tf((0,0,.02))];pt=arch_pts(w,h) if arched else [(-w/2,0),(-w/2,h),(w/2,h),(w/2,0)]
    for a,b in zip(pt,pt[1:]): o.append(beam((*a,.05),(*b,.05),.05))
    o+= [beam((0,0,.06),(0,h+(w/2 if arched else 0),.06),.022),beam((-w/2,h*.55,.06),(w/2,h*.55,.06),.022),box((0,-.07,.12),(w/2+.12,.05,.12),.02,col=pick(WD),d=WOOD)]
    # flower box
    o.append(box((0,-.22,.24),(w/2,.10,.11),.02,col=pick(WD),d=WOOD))
    for i in range(int(w*22)):
        c=(U(-w/2,w/2),-.08+U(0,.13),.24+U(-.1,.12));o.append(ball_(c,U(.04,.065),['#ff8fc4','#ffd1ea','#b98bff','#5fa844','#4a9238','#ffd75e'][g.integers(6)],6))
    if shut and not arched: o+= [box((s*(w/2+.2),h/2,.06),(.17,h/2,.025),.015,rot('y',s*-14),pick(BL),d=WOOD) for s in(1,-1)]
    return join(o)
def door(w=1.05,h=1.75):
    o=[panel(w,h,'#6b4226',True,d=WOOD).tf((0,0,.06))]
    for i in range(5): x=-w/2+w*(i+.5)/5;t=h+np.sqrt(max((w/2)**2-x*x,0))-.05;o.append(box((x,t/2,.08),(w/10-.008,t/2,.03),.012,col=pick(WD),d=WOOD))
    for i,a in enumerate(np.linspace(0,np.pi,9)): o.append(stone((np.cos(a)*(w/2+.13),h+np.sin(a)*(w/2+.13),.08),(.13,.12,.14),.03,rot('z',np.degrees(a)-90)))
    for s in(1,-1):
        for j in range(5): o.append(stone((s*(w/2+.13),(j+.5)*h/5,.08),(.13+.03*(j%2),h/10-.01,.14),.03))
    for y in(.4,1.35): o.append(box((0,y,.12),(w/2-.03,.035,.012),.01,col='#3a3a44',m=.6))
    o+= [ball_((w*.32,.95,.15),.05,GOLD,m=1.),stone((0,.04,.4),(w/2+.3,.09,.4)),stone((0,-.10,.72),(w/2+.45,.09,.4))];return join(o)
def lantern(col='#ffb648'):
    return join([box((0,0,0),(.085,.12,.085),.02,col=col,e=.95),box((0,.15,0),(.13,.035,.13),.02,col='#2b2a33',m=.5),box((0,.20,0),(.07,.03,.07),.02,col='#2b2a33',m=.5),box((0,-.14,0),(.11,.025,.11),.015,col='#2b2a33',m=.5)]+[beam((x*.085,-.12,z*.085),(x*.085,.14,z*.085),.012,['#2b2a33']) for x in(1,-1) for z in(1,-1)])
def vine(x,y0,y1,z,n=60,fl=True,wd=.5):
    o=[]
    for i in range(n):
        t=U();c=(x+g.normal()*wd*.4*(1-t*.5),y0+(y1-y0)*t,z+U(0,.10));o.append(ball_(c,U(.07,.13),['#4f9a3a','#5fae45','#3f8433','#79bf52'][g.integers(4)] if not fl or U()<.78 else ['#d99bff','#ffa9d8','#ffffff'][g.integers(3)],6,(1,1,.6),w=.12))
    return o
def house(w=5,l=6,h=2.9,pal=RF,jetty=.35,chim=True,seed=0,two=True):
    global g,U;g=np.random.default_rng(seed);U=g.uniform;o=[];hw,hl=w/2,l/2
    for j in range(5): # stone base courses
        y=j*.28
        for s in(1,-1):
            if s>0: o+=course(-hw,-.75,y,s*hl)+course(.75,hw,y,s*hl)
            else: o+=course(-hw,hw,y,s*hl)
            o+=course(-hl,hl,y,s*hw,axis='z')
    H=h if not two else h*1.0;jt=jetty;y0=1.4;top=y0+H;W2,L2=hw+jt*.5,hl+jt*.5
    o.append(box((0,(y0+top)/2,0),(W2,(top-y0)/2,L2),.05,col=PLASTER,d=STONE))
    # front lower fill beside the door
    o.append(box((0,.7,0),(hw-.12,.75,hl-.1),.03,col='#8d7658',d=STONE))
    for y in(y0,y0+H*.5,top):
        for s in(1,-1): o+= [beam((-W2-.04,y,s*(L2+.03)),(W2+.04,y,s*(L2+.03)),.10),beam((s*(W2+.03),y,-L2-.04),(s*(W2+.03),y,L2+.04),.10)]
    for x in(-W2,-W2/3,W2/3,W2):
        for s in(1,-1): o.append(beam((x,y0,s*(L2+.03)),(x,top,s*(L2+.03)),.09))
    for z in np.linspace(-L2,L2,5):
        for s in(1,-1): o.append(beam((s*(W2+.03),y0,z),(s*(W2+.03),top,z),.09))
    for s in(1,-1):
        for q in(1,-1): o.append(beam((q*W2,y0+.1,s*(L2+.03)),(q*W2/3,y0+H*.5,s*(L2+.03)),.07));o.append(beam((s*(W2+.03),y0+.1,q*L2),(s*(W2+.03),y0+H*.5,q*L2/2),.07))
        for x in np.linspace(-hw+.3,hw-.3,4): o.append(beam((x,y0-.35,s*(hl-.02)),(x,y0-.03,s*(L2+.12)),.06))
    rh=w*.62
    for s in(1,-1): # gable
        v=np.array([(-W2,top,0),(W2,top,0),(0,top+rh,0)]);m=Mesh(v+[0,0,s*L2],[[0,1,2]] if s>0 else [[1,0,2]],np.tile([0,0,s],(3,1)),rgb(PLASTER),d=STONE);o+= [m,beam((0,top,s*(L2+.03)),(0,top+rh-.2,s*(L2+.03)),.08),beam((-W2*.55,top+.05,s*(L2+.03)),(0,top+rh*.5,s*(L2+.03)),.06),beam((W2*.55,top+.05,s*(L2+.03)),(0,top+rh*.5,s*(L2+.03)),.06)]
    o+=roof(w+jt,l+jt,rh,top,.55,pal);o.append(door().tf((0,0,hl+.05)))
    yw=y0+H*.5+.28
    for x in(-W2*.62,W2*.62): o.append(window(.72,.62,False).tf((x,yw-.05,L2+.06)))
    o.append(window(.8,.5,True).tf((0,top+.35,L2+.06)))
    for z in(-L2*.5,L2*.5):
        for s in(1,-1): o.append(window(.72,.62,False).tf((s*(W2+.06),yw-.05,z),rot('y',90*s)))
    o.append(lantern().tf((.98,1.75,hl+.42)));o.append(beam((.98,1.98,hl+.05),(.98,1.98,hl+.45),.03))
    if chim:
        cx,cz=-W2*.55,-L2*.4
        for j in range(int((rh+1.1)/.26)): o+= [stone((cx+q*.2,top+.2+j*.26,cz+(.2 if j%2 else -.2)*e),(.2,.125,.2),.03) for q in(1,-1) for e in(1,-1)]
        o.append(stone((cx,top+rh+1.35,cz),(.5,.08,.5)))
    o+=vine(W2*.85*(1 if seed%2 else -1),.1,top-.4,L2+.02,85);return join(o)
def awning(w,d_,y,cols):
    o=[];n=8
    for i in range(n):
        x0,x1=-w/2+w*i/n,-w/2+w*(i+1)/n
        def f(u,v): x=x0+(x1-x0)*u;return [x,y-.55*v-.10*np.sin(v*np.pi)+.05*np.sin(u*np.pi),-d_*.35+d_*v]
        o.append(sheet(f,3,7,cols[i%2],True,d=CLOTH));xm=(x0+x1)/2;r=(x1-x0)/2
        o.append(sheet(lambda u,v:[x0+(x1-x0)*u,y-.55-.22*v*np.sqrt(max(1-((u-.5)*2)**2,0.05)),d_*.65],7,2,cols[i%2],True,d=CLOTH,w=.12))
    return o
def stall(cols,goods,seed):
    global g,U;g=np.random.default_rng(seed);U=g.uniform;o=[];w=3.2
    for x in(-w/2+.08,w/2-.08): o+= [beam((x,0,-.75),(x,2.75,-.75),.07),beam((x,0,.8),(x,2.35,.8),.07),beam((x,2.75,-.75),(x,2.3,.85),.05)]
    o+= [beam((-w/2,2.72,-.75),(w/2,2.72,-.75),.06),beam((-w/2,2.32,.8),(w/2,2.32,.8),.06)]
    for i in range(9): o.append(box((-w/2+.2+i*(w-.4)/8,.5,.72),(.17,.47,.03),.012,col=pick(WD),d=WOOD))
    for i in range(3): o.append(box((0,.98,.05+i*.33),(w/2+.08,.035,.16),.015,col=pick(WD),d=WOOD))
    for i in range(6):
        x=-w/2+.3+i*(w-.6)/5;o.append(box((x,1.10,.42),(.21,.09,.26),.02,rot('x',12),pick(WD),d=WOOD));c=goods[i%len(goods)]
        for k in range(12): o.append(ball_((x+U(-.15,.15),1.2+U(0,.07),.42+U(-.2,.2)),U(.045,.075),tint(c,.12),7))
    o+=awning(w+.5,2.3,2.95,cols);o.append(lantern().tf((w/2-.3,2.1,.95)));o.append(lantern('#9fdcff').tf((-w/2+.3,2.1,.95)))
    for s in(1,-1): o+=barrel((s*(w/2+.45),0,.4))
    return join(o)
def barrel(c,s=1.):
    m=[lathe([(0,0),(.27,.0),(.33,.22),(.345,.42),(.33,.62),(.27,.84),(0,.84)],14,pick(WD),d=WOOD)]+[lathe([(r,y-.03),(r+.012,y-.03),(r+.012,y+.03),(r,y+.03)],14,'#4a4a55',m=.7) for r,y in((.30,.13),(.343,.34),(.343,.52),(.30,.72))];return [q.tf(c,rot('y',U(0,90)),s) for q in m]
def crate(c,s=.4,a=0):
    R=rot('y',a);o=[box((0,s,0),(s-.03,s-.03,s-.03),.01,col=pick(WD),d=WOOD)]
    for x in(1,-1):
        for z in(1,-1): o.append(box((x*(s-.04),s,z*(s-.04)),(.05,s,.05),.015,col=pick(WD),d=WOOD))
        for y in(.05,2*s-.05): o+= [box((0,y,x*(s-.02)),(s,.05,.04),.012,col=pick(WD),d=WOOD),box((x*(s-.02),y,0),(.04,.05,s),.012,col=pick(WD),d=WOOD)]
    return [q.tf(c,R) for q in o]
def crystal_cluster(n,h,r,cols,seed,spread=.5,e=.55):
    """a grown formation: slim leader, a twinned partner, leaning ring, and a crust of small points at the foot"""
    q=np.random.default_rng(seed);G_=lambda l,w,c,s,x,z,a,t,y=0:gem(l,w,6,c,q.uniform(.20,.34),.17,s,e=e,d=CRYSTAL).tf((x,y,z),rot('y',a)@rot('x',t))
    o=[gem(h,r*.86,6,cols[0],.24,.14,seed,e=e,d=CRYSTAL),G_(h*.74,r*.55,cols[0],seed+90,r*.75,r*.25,75,7,-.04*h)]
    for i in range(n):
        a=i/n*6.283+q.uniform(-.3,.3);k=q.uniform();l=h*(.24+.40*k*k);o.append(G_(l,r*(.24+.34*k),cols[q.integers(len(cols))],seed+i+1,np.sin(a)*r*spread*(2.5-k),np.cos(a)*r*spread*(2.5-k),np.degrees(a),q.uniform(10,34)-6*k,-.06*h))
    for i in range(int(n*1.6)):
        a=q.uniform(0,6.283);R=r*spread*q.uniform(2.6,4.2);o.append(G_(h*q.uniform(.06,.15),r*q.uniform(.12,.22),cols[q.integers(len(cols))],seed+i+200,np.sin(a)*R,np.cos(a)*R,np.degrees(a),q.uniform(15,48),-.02*h))
    return o
def fountain():
    o=[]
    for r,y,h,n,d_ in((4.6,-.12,.28,34,.5),(4.05,.14,.26,30,.45)): o+=ringstones(r,y,h,n,d_)
    o+=ringstones(3.55,.36,.62,28,.2);o+=ringstones(3.55,.96,.14,28,.32,b=.05);o.append(lathe([(0,.42),(3.4,.42)],36,'#3a7fae'))
    o+= [lathe([(1.5,.4),(1.35,.7),(.9,.95),(.8,1.35),(1.15,1.6),(1.75,1.78),(1.85,1.92),(1.7,1.98),(0,1.9)],28,ST[0],d=STONE),lathe([(1.86,1.86),(1.93,1.9),(1.93,1.97),(1.84,2.0)],28,GOLD,m=.9)]
    o+= [q.tf((0,1.85,0)) for q in crystal_cluster(13,4.9,.50,['#36bff0','#5b9dff','#8f7bff','#5fe0e6'],5,.60,.55)]
    for i in range(8):
        a=i/8*6.283+.39;o+= [stone((np.sin(a)*3.55,.8,np.cos(a)*3.55),(.24,.5,.24),.05,rot('y',np.degrees(a))),lathe([(.17,0),(.18,.04),(.07,.08),(.10,.14),(.12,.20),(.10,.27),(.04,.32),(0,.38)],14,GOLD,(np.sin(a)*3.55,1.28,np.cos(a)*3.55),m=.9)]
    return join(o)
def gate():
    """arched portal; the swirling surface itself is a shader plane in the engine"""
    o=[]
    for s in(1,-1):
        for j in range(11): k=1.0 if j else 1.25;o+= [stone((s*2.75+q*.42*k,j*.52+.26,e*.36*k),(.42*k-.01,.25,.36*k),.06) for q in(1,-1) for e in(1,-1)]
        o+= [stone((s*2.75,5.86,0),(1.12,.16,.95),.06),box((s*2.75,6.06,0),(1.0,.05,.85),.03,col=GOLD,m=.9)]
        o+= [q.tf((s*2.75,6.1,0)) for q in crystal_cluster(5,1.7,.26,['#5fd0ff','#8fb4ff'],8+s,.6,.6)]
        o.append(banner_cloth(1.0,2.7).tf((s*2.75,5.1,.86)))
    for i in range(17):
        a=np.pi*(i+.5)/17;c=(np.cos(a)*2.72,5.7+np.sin(a)*2.72,0);o.append(stone(c,(.30,.52,.62+.12*(i==8)),.05,rot('z',np.degrees(a)-90)))
    for a in np.linspace(0,np.pi,30): o.append(box((np.cos(a)*2.14,5.7+np.sin(a)*2.14,.6),(.04,.12,.05),.02,rot('z',np.degrees(a)),GOLD,m=.9,e=.12))
    o+= [ball_((0,8.62,.55),.42,GOLD,16,(1,1,.4),m=.9),ball_((0,8.62,.7),.27,'#6fd6ff',14,(1,1,.5),e=.8)]
    for j in range(3): o+= [stone((-3.6+i*.8,-.12-j*.24,1.1+j*.42),(.39,.13,.55),.04) for i in range(10)]
    o+=vine(-2.9,.2,5.4,.95,120,True,.9);o+=vine(2.9,2.5,6,.95,70,True,.9);return join(o)
def banner_cloth(w,h):
    def f(u,v): return [(u-.5)*w,-h*v*(1-.0*abs(u-.5))-(.22*w*(1-abs(u-.5)*2) if v>.99 else 0),.06*np.sin(v*5+u*2)*v]
    m=sheet(f,9,13,'#ffffff',True,d=CLOTH);uv=np.vstack([m.uv]*2);u,v=uv[:,0],uv[:,1];ed=(np.abs(u-.5)>.40)|(v>.93)|(v<.05);x=(u-.5)*w;y=(v-.45)*h;r=np.hypot(x,y);th=np.arctan2(y,x);k=w*.27
    m.c=np.where(ed[:,None],rgb(GOLD),rgb('#2350b4')*(1.1-.35*v[:,None]));m.m=np.where(ed,.5,0.);m.w=v**1.4*.9
    e=[tube([(np.cos(t)*k*(1-t/9.),-.45*h+np.sin(t)*k*(1-t/9.),.045+.06*np.sin(.45*5+.5*2)*.45) for t in np.linspace(0,7.2,30)],.024*w,5,'#9fdcff',e=.45,w=.3)];return join([m]+e)
def bannerpole():
    o=[beam((0,0,0),(0,5.2,0),.07),stone((0,.14,0),(.34,.16,.34)),stone((0,.4,0),(.22,.14,.22)),beam((-.75,4.8,.06),(.75,4.8,.06),.045),ball_((0,5.32,0),.14,GOLD,m=.9)]+[ball_((s*.78,4.8,.06),.08,GOLD,m=.9) for s in(1,-1)]
    return join(o+[banner_cloth(1.2,3.1).tf((0,4.74,.13))])
def lamppost():
    o=[stone((0,.12,0),(.28,.14,.28)),beam((0,.2,0),(0,2.75,0),.065,['#3a3038']),tube([(0,2.6,0),(0,3.0,.08),(0,3.08,.38),(0,2.95,.55)],.035,6,'#3a3038',m=.4),ball_((0,2.8,0),.09,GOLD,m=.9),lantern().tf((0,2.68,.55),None,1.35)];return join(o)
def bridge(L=13,w=3.4):
    o=[];Y=lambda z:1.55*(1-(2*z/L)**2)
    for z in np.linspace(-L/2,L/2,30):
        a=np.degrees(np.arctan(-1.55*8*z/L/L));x=-w/2
        while x<w/2-.05: l=min(U(.45,.8),w/2-x);o.append(stone((x+l/2,Y(z)-.1+U(-.015,.015),z),(l/2-.01,.12,L/60-.006),.03,rot('x',-a)));x+=l
    for s in(1,-1):
        for i in range(19):
            a=np.pi*(i+.5)/19;o.append(stone((s*(w/2+.02),-1.7+np.sin(a)*2.75,np.cos(a)*4.2),(.26,.40,.36),.04,rot('x',90-np.degrees(a))))
        for z in np.linspace(-L/2,L/2,11):
            o+= [stone((s*(w/2+.1),Y(z)+.42,z),(.16,.5,.16),.04)]
            if abs(z)<L/2-.1: o.append(stone((s*(w/2+.1),(Y(z)+Y(z+L/10))/2+.92,z+L/20),(.19,.09,L/20+.02),.03,rot('x',np.degrees(-np.arctan((Y(z+L/10)-Y(z))/(L/10))))))
        for z in(-L/2,L/2): o+= [stone((s*(w/2+.1),.75,z),(.32,.95,.32),.06),lantern().tf((s*(w/2+.1),1.92,z),None,1.5)]
    return join(o)
def fence():
    o=[beam((x,0,0),(x,1.05+U(-.05,.05),0),.075) for x in(-1.25,1.25)]+[beam((-1.35,y+U(-.03,.03),.05),(1.35,y+U(-.03,.03),.05),.05) for y in(.4,.8)];return join(o)
def well():
    o=[]
    for j in range(4): o+=ringstones(.95,j*.24,.24,14,.16)
    o+=ringstones(.95,.96,.1,14,.24);o.append(lathe([(0,.55),(.85,.55)],16,'#2f78a8'));o+= [beam((s*.95,.9,0),(s*.95,2.4,0),.07) for s in(1,-1)];o.append(beam((-1,2.0,0),(1,2.0,0),.05));o+=roof(1.7,1.6,.75,2.35,.25,BL,.15,tile=.24);return join(o)
def brazier():
    o=ringstones(.62,0,.22,10,.28)+ringstones(.42,.22,.75,8,.16);o+= [stone((0,.6,0),(.35,.4,.35)),lathe([(.35,.95),(.62,1.12),(.78,1.38),(.80,1.46),(.70,1.46),(.55,1.3),(0,1.25)],18,'#c8923a',m=.85)]
    for i in range(7): a=U(0,6.28);o.append(beam((np.sin(a)*.4,1.3,np.cos(a)*.4),(-np.sin(a)*.2,1.62,-np.cos(a)*.2),.05,['#3a2418','#4d3020']))
    for i in range(4): a=i*np.pi/2;o.append(ball_((np.sin(a)*.77,1.32,np.cos(a)*.77),.09,'#ff9a3a',e=.35))
    return join(o)
def windmill():
    o=[]
    for j in range(20): y=j*.42;r=2.6-.055*j;o+=ringstones(r,y,.42,max(10,int(r*9)),.14) if j<7 else []
    o.append(lathe([(2.15,2.9),(1.95,5.5),(1.75,8.4)],24,PLASTER,d=STONE))
    for i in range(8): a=i/8*6.283;o.append(beam((np.sin(a)*2.17,2.9,np.cos(a)*2.17),(np.sin(a)*1.78,8.4,np.cos(a)*1.78),.10))
    for y,r in((2.95,2.22),(5.6,1.98),(8.35,1.82)): o.append(tube([(np.sin(a)*r,y,np.cos(a)*r) for a in np.linspace(0,6.283,24,endpoint=False)],.11,6,WD[0],closed=True,d=WOOD))
    n=9
    for j in range(n):
        t=j/n;r=2.35*(1-t)**.8+.1;y=8.4+2.9*t
        for i in range(max(5,int(r*8))): a=(i+.5*(j%2))/max(5,int(r*8))*6.283;o.append(lbox((np.sin(a)*r,y+.12,np.cos(a)*r),(np.pi*r/max(5,int(r*8))*.98,.24,.04),rot('y',np.degrees(a))@rot('x',-38),pick(RF,.1),d=STONE))
    o+= [ball_((0,11.4,0),.22,GOLD,m=.9),door().tf((0,0,2.72)),window(.7,.6).tf((0,4.6,2.06),rot('x',-4)),window(.7,.6).tf((2.06,4.2,0),rot('y',90)),beam((0,8.0,1.2),(0,8.0,2.75),.16)];o+=vine(-1.6,.1,4,1.9,70);return join(o)
def sails():
    o=[ball_((0,0,0),.32,WD[0],12,(1,1,.7),d=WOOD),ball_((0,0,.2),.16,GOLD,m=.9)]
    for k in range(4):
        R=rot('z',k*90);s=[beam((0,.1,0),(0,5.2,0),.075)]
        for y in np.linspace(1,5.1,8): s.append(beam((0,y,.02),(1.15,y,.12),.03))
        s+= [beam((1.15,1,.12),(1.15,5.1,.12),.035),sheet(lambda u,v:[.06+1.06*u,1.05+4*v,.05+.1*u+.09*np.sin(u*3.14)*np.sin(v*3.14)],5,9,'#f3e7cf',True,d=CLOTH)];o+= [q.tf((0,0,0),R) for q in s]
    return join(o)
def crops(col,kind):
    o=[]
    for i in range(6):
        for z in(-.45,.45):
            c=V(-1.9+i*.76+U(-.06,.06),.05,z+U(-.05,.05));o.append(ball_(c,.24,'#6d4a2c',8,(1.4,.45,1.),d=STONE))
            for k in range(8):
                a=k/8*6.283+U(-.2,.2);d=V(np.sin(a),U(.7,1.4),np.cos(a));d/=np.linalg.norm(d);L_=U(.32,.46);sd=np.cross(d,V(0,1,0))
                o.append(sheet(lambda u,v:c+V(0,.05,0)+d*L_*v+V(0,-.2*v*v*L_,0)+sd*(u-.5)*.16*np.sin(np.pi*min(v+.08,1)),3,4,tint('#58a83c',.12),True,w=.25))
            if kind=='gem': o+= [gem(.42,.075,5,col,.4,.1,i,e=.55).tf(c+V(U(-.05,.05),.1,U(-.05,.05)),rot('x',U(-14,14)))]
            else: o+= [ball_(c+V(U(-.1,.1),.17,U(-.1,.1)),.12,col,10,(1,.85,1)) for _ in range(2)]
    return join(o)
def home():
    """The founder's first house: round glowing window, grass-topped porch, under the great tree."""
    global g,U;g=np.random.default_rng(77);U=g.uniform
    b=house(6.2,7.4,2.7,RF,.4,True,41);o=[b];X=3.35
    # round tower with conical blue roof
    for j in range(17): o+=[lbox((np.sin(a)*1.75,j*.3+.15,np.cos(a)*1.75),(.275,.143,.14),rot('y',np.degrees(a)),pick(ST),d=STONE) for a in (np.arange(20)+.5*(j%2))/20*6.283]
    tw=[]
    for j in range(9):
        t=j/9;r=2.25*(1-t)**.85+.06;y=5.1+3.1*t;n=max(5,int(r*8))
        for i in range(n): a=(i+.5*(j%2))/n*6.283;tw.append(lbox((np.sin(a)*r,y+.12,np.cos(a)*r),(np.pi*r/n*.98,.27,.04),rot('y',np.degrees(a))@rot('x',-40),pick(BL,.1),d=STONE))
    tw+= [ball_((0,8.4,0),.2,GOLD,m=.9),beam((0,8.4,0),(0,9.3,0),.03),window(.75,.7).tf((0,3.3,1.9)),window(.6,.5).tf((1.9,3.2,0),rot('y',90))]
    n0=len(o)-17*20;o=[o[0]]+[q.tf((-4.4,0,1.6)) for q in o[1:]]+[q.tf((-4.4,0,1.6)) for q in tw]
    # great round window
    c=V(3.62,2.95,-.9);R=rot('y',90)
    rw=[lathe([(0,.0),(.98,.0)],32,'#ffb84a',e=.75).tf((0,0,.1),rot('x',90)),tube([(np.cos(a)*1.02,np.sin(a)*1.02,.12) for a in np.linspace(0,6.283,32,endpoint=False)],.12,8,WD[0],closed=True,d=WOOD),tube([(np.cos(a)*.5,np.sin(a)*.5,.14) for a in np.linspace(0,6.283,24,endpoint=False)],.035,6,GOLD,closed=True,m=.9)]
    rw+= [beam((np.cos(a)*.5,np.sin(a)*.5,.14),(np.cos(a)*1.,np.sin(a)*1.,.14),.028,[GOLD]) for a in np.linspace(0,6.283,8,endpoint=False)];o+= [q.tf(c+V(.05,0,0),R) for q in rw]
    # porch with living roof
    for x in(-2.6,2.6): o+= [beam((x,0,6.2),(x,2.55,6.2),.11),beam((x,2.5,3.7),(x,2.5,6.5),.10)]
    o.append(beam((-3,2.6,6.2),(3,2.6,6.2),.12))
    o.append(box((0,2.86,5.1),(3.2,.12,1.75),.06,rot('x',7),'#6b4a2c',d=WOOD))
    for i in range(210): x,z=U(-3.2,3.2),U(3.4,6.8);o.append(ball_((x,3.0-(z-5.1)*.12+U(-.05,.08),z),U(.12,.24),['#5fae45','#4f9a3a','#79bf52','#8fcf5f','#ffb3dc','#fff0a8'][g.choice(6,p=[.3,.27,.2,.13,.06,.04])],6,(1,.6,1),w=.08))
    for i in range(9): o.append(box((-3+i*.75,.08,5.1),(.36,.06,1.75),.02,col=pick(WD),d=WOOD))
    for s in(1,-1): o.append(lantern().tf((s*2.6,2.15,6.45)))
    o.append(banner_cloth(.8,1.9).tf((2.05,4.75,4.35)));o+=barrel((3.3,0,4.6))+crate((3.9,0,3.6),.35,12)
    return join(o)
def bench():
    return join([box((0,.5,z),(1.,.04,.1),.02,col=pick(WD),d=WOOD) for z in(-.16,.06)]+[box((0,.85,-.32),(1.,.1,.03),.02,rot('x',-10),pick(WD),d=WOOD)]+[stone((s*.78,.23,-.05),(.12,.24,.22)) for s in(1,-1)])
# ---------- nature ----------
def rock_(seed,r=(1.,.8,.9),tris=900,flat=.5,moss=True,h=.05):
    q=np.random.default_rng(seed);pl=norm(q.normal(size=(15,3))+[0,.25,0]);ds=q.uniform(.72,1.,15)
    def f(p):
        s=p/np.array(r,np.float32);d=(s@pl.T.astype(np.float32)-ds.astype(np.float32));k=.12;m=d.max(1);return (m+k*.0)*min(r)+(.10*fbm(p,1.6/max(r),4,seed)*max(r)).astype(np.float32)*.55
    m=sculpt(S(f),(-1.35*r[0],-1.35*r[1],-1.35*r[2]),(1.35*r[0],1.35*r[1],1.35*r[2]),max(r)*h,tris,'#a99a8c',d=ROCK)
    def pnt(v,n,c):
        nz=fbm(v,.9/max(r),3,seed)[:,None];a=rgb('#8f8494')*(1-np.clip(.5+nz,0,1))+rgb('#d3c1a4')*np.clip(.5+nz,0,1);a*=(.72+.38*np.clip(n[:,1:2]*.5+.6,0,1))
        if moss: k=np.clip((n[:,1:2]-.55+nz*.35)*5,0,1);a=a*(1-k)+rgb('#6fae3f')*k*(.9+.3*nz)
        return a
    return m.paint(pnt)
def branchy(seed,h,r0,lean=.1,forks=5,spread=1.,col='#6d4b34',roots=5,low=False):
    """Tree skeleton; returns wood mesh and canopy anchors (x,y,z,radius)."""
    q=np.random.default_rng(seed);T=[];an=[]
    ln=V(q.uniform(-1,1)*lean*h,0,q.uniform(-1,1)*lean*h);tr=lambda t:V(0,h*t,0)+ln*t**1.6+V(np.sin(t*3.2+seed)*.045*h,0,np.cos(t*2.7+seed)*.045*h)*t
    pts=[tr(t) for t in np.linspace(0,1,9)];rs=[r0*(1.0-.62*t)+r0*.75*np.exp(-t*13) for t in np.linspace(0,1,9)];T.append((pts,rs))
    for i in range(roots): a=i/roots*6.283+q.uniform(-.3,.3);d=V(np.sin(a),0,np.cos(a));T.append(([d*r0*.4+V(0,r0*1.5,0),d*r0*1.5+V(0,r0*.45,0),d*r0*2.8+V(0,-r0*.25,0)],[r0*.55,r0*.36,r0*.12]))
    for i in range(forks):
        t0=.48+.5*i/forks;a=i*2.4+q.uniform(-.4,.4);d=V(np.sin(a),0,np.cos(a));L_=h*spread*q.uniform(.34,.5)*(1.25-.5*t0);b=tr(t0);e=b+d*L_+V(0,L_*q.uniform(.35,.75),0);m=b+d*L_*.55+V(0,L_*.16,0);rr=r0*(.62-.32*t0);T.append(([b,m,e],[rr,rr*.62,rr*.25]));an.append((*e,L_*.72))
        for s in(1,-1): d2=rot('y',s*q.uniform(35,60))@d;e2=m+d2*L_*.5+V(0,L_*.35,0);T.append(([m,(m+e2)/2+V(0,L_*.02,0),e2],[rr*.5,rr*.33,rr*.14]));an.append((*e2,L_*.5))
    an.append((*(tr(1)+V(0,h*.08,0)),h*spread*.30));sd=union([chain(p,r_,r0*.35) for p,r_ in T],r0*.45)
    sd=sd.disp(lambda p:(r0*.07*np.sin(np.arctan2(p[:,0],p[:,2])*7+p[:,1]*(1.2/r0*.3)+vnoise(p,1.2/r0)*2.)).astype(np.float32));P_=np.vstack([p for p,_ in T]);m=sculpt(sd,P_.min(0)-r0*1.8,P_.max(0)+r0*1.5,max(r0*.22,.035),(2200 if r0<1 else 7000) if not low else 260,col,d=BARK)
    m.paint(lambda v,n,c:c*(.82+.4*np.clip(n[:,1:2],0,1))+rgb('#5f8f3a')*np.clip(n[:,1:2]-.55,0,1)*np.clip(1-v[:,1:2]/h*1.6,0,1)*.9);bake_ao(m,24,r0*3,.7,0.);return m,np.array(an)
def leafcards(an,tile,n_per,size,seed,sq=.78,droop=0.):
    """Fluffy canopy: leaf-cluster cards on blob shells, normals taken from the blob so it shades as one volume."""
    q=np.random.default_rng(seed);v=[];f=[];n=[];uv=[];uv2=[];col=[];cen=an[:,:3].mean(0);tx,ty=(tile&1)*.5,(tile>>1)*.5;R_=np.linalg.norm(an[:,:3]-cen,axis=1).max()+an[:,3].max()
    for x,y,z,r in an:
        k=max(6,int(n_per*(r/an[:,3].max())**1.6))
        for i in range(k):
            t=(i+.5)/k;yy=1-1.55*t;ph=i*2.39996+q.uniform(-.2,.2);s=np.sqrt(max(1-yy*yy,0));d=V(np.cos(ph)*s,yy,np.sin(ph)*s);c=V(x,y,z)+d*r*V(1,sq,1)*q.uniform(.72,1.);w=size*q.uniform(.8,1.25)*(r/an[:,3].max())**.35
            nn=norm(d*.62+norm(c-cen)*.6+V(0,.15,0));fc=norm(d+q.normal(size=3)*.45);a=norm(np.cross(fc,q.normal(size=3)));b=np.cross(fc,a);o=len(v);v+= [c-a*w-b*w,c+a*w-b*w,c+a*w+b*w,c-a*w+b*w];n+=[nn]*4;f+= [[o,o+1,o+2],[o,o+2,o+3]]
            uv+= [(tx+.004,1-ty-.496),(tx+.496,1-ty-.496),(tx+.496,1-ty-.004),(tx+.004,1-ty-.004)];h=np.linalg.norm(c-cen)/R_;ao=np.clip(.42+.55*h+.18*nn[1],.35,1);tn=q.uniform(.86,1.14);col+= [(tn,tn,tn,ao)]*4;uv2+=[(np.clip(.35+.65*h,0,1),0)]*4
    m=Mesh(v,f,n);m.leaf=(np.array(uv),np.array(uv2),np.array(col));return m
def foliage_pack():
    """trees.glb: wood_*, plus leaves_* with real UVs (written through the same contract, uv = atlas)"""
    P={};
    sp={'oak':(11,6.2,.42,.10,6,.95,0,30,1.15),'oak2':(12,7.4,.5,.12,7,.9,3,30,1.3),'blossom':(21,4.8,.36,.16,6,1.05,1,30,.98),'blossom2':(23,5.8,.42,.2,7,1.,1,30,1.1),'pine':(31,0,0,0,0,0,2,0,0),'great':(41,17.,1.75,.10,11,1.02,3,44,2.5)}
    for k,(sd,h,r0,ln,fk,spr,tile,np_,sz) in sp.items():
        if k=='pine':
            tk=sculpt(cap((0,-.3,0),(0,8.6,0),.30,.05).disp(lambda p:(.03*np.sin(np.arctan2(p[:,0],p[:,2])*6+p[:,1]*2)).astype(np.float32)),(-.7,-.6,-.7),(.7,9,.7),.07,700,'#5d4132',d=BARK);q=np.random.default_rng(5);an=[]
            v=[];f=[];n=[];uv=[];uv2=[];col=[]
            for L_ in range(9):
                y=1.7+L_*.83;R0=2.5*(1-L_/9.6)**.85;k_=max(6,int(15*R0/2.5))
                for i in range(k_):
                    a=i/k_*6.283+L_*.7+q.uniform(-.15,.15);d=V(np.sin(a),0,np.cos(a));w=R0*.60;c=d*R0*.55+V(0,y-.18*R0,0);o_=norm(d+V(0,-.42,0));sd2=np.cross(o_,V(0,1,0));sd2/=np.linalg.norm(sd2);o=len(v);v+= [c-sd2*w-o_*w,c+sd2*w-o_*w,c+sd2*w+o_*w,c-sd2*w+o_*w];n+=[norm(d*.8+V(0,.7,0))]*4;f+= [[o,o+1,o+2],[o,o+2,o+3]];uv+= [(.004,.004),(.496,.004),(.496,.496),(.004,.496)];col+= [(.9,.9,.9,.5)]*2+[(1.05,1.05,1.05,1)]*2;uv2+= [(.15,0)]*2+[(.6,0)]*2
            m=Mesh(v,f,n);m.leaf=(np.array(uv),np.array(uv2),np.array(col));P['wood_pine']=tk;P['leaves_pine']=m;continue
        w,an=branchy(sd,h,r0,ln,fk,spr,'#6d4b34' if 'bl' not in k else '#5b3f3a',6 if k!='great' else 9);P['wood_'+k]=w;P['leaves_'+k]=leafcards(an,tile,np_,sz,sd)
        if k!='great': P['wood_'+k+'_lo']=branchy(sd,h,r0,ln,fk,spr,'#6d4b34' if 'bl' not in k else '#5b3f3a',0,True)[0];P['leaves_'+k+'_lo']=leafcards(an[np.argsort(-an[:,3])[:max(5,len(an)//2)]],tile,11,sz*1.75,sd)
    q=np.random.default_rng(9)
    for i,(t,s) in enumerate(((0,.62),(3,.62),(1,.55))): P[f'leaves_bush{i}']=leafcards(np.array([(q.uniform(-.6,.6),.45+q.uniform(0,.25),q.uniform(-.6,.6),q.uniform(.5,.75)) for _ in range(4)]),t,15,s,50+i)
    write_foliage(OUT+'trees.glb',P)
def write_foliage(path,P):
    """like write_glb, but leaf meshes carry float-precision atlas UVs in TEXCOORD_0"""
    Q={}
    for k,m in P.items():
        if hasattr(m,'leaf'): uv,uv2,col=m.leaf;m.c=np.clip(col[:,:3]*.8,0,1)**2;m.ao=col[:,3];m.e=uv[:,0];m.m=1-uv[:,1];m.w=uv2[:,0]
        Q[k]=m
    write_glb(path,Q)
def ground_pack():
    P={}
    q=np.random.default_rng(1)
    for k,(cnt,h,w,sp) in {'grass0':(9,.62,.045,.30),'grass1':(7,.44,.05,.28)}.items():
        v=[];f=[];hs=[];n=[]
        for i in range(cnt):
            a=q.uniform(0,6.283);p=V(np.cos(a),0,np.sin(a))*sp*np.sqrt(q.uniform());fa=q.uniform(0,6.283);s=V(np.cos(fa),0,np.sin(fa));bd=V(-s[2],0,s[0])*q.uniform(.1,.42);H=h*q.uniform(.65,1.15);o=len(v)
            for t in(0,.45,.8): c=p+V(0,H*t,0)+bd*H*t*t;ww=w*(1-t**1.6*.75);v+= [c-s*ww,c+s*ww];hs+=[t,t]
            v.append(p+V(0,H,0)+bd*H);hs.append(1.);n+=[V(-s[2],.5,s[0])]*7;f+= [[o,o+1,o+3],[o,o+3,o+2],[o+2,o+3,o+5],[o+2,o+5,o+4],[o+4,o+5,o+6]]
        m=Mesh(v,f,norm(np.array(n)));m.w=np.array(hs);P[k]=m
    def flower(kind):
        o=[]
        for i in range(5 if kind!='lily' else 3):
            a=i*2.4;p=V(np.cos(a),0,np.sin(a))*q.uniform(.05,.26);H=q.uniform(.34,.62)*(1.25 if kind=='bell' else 1);t=q.uniform(-.08,.08,2);tip=p+V(t[0],H,t[1]);sd=.011
            st=tube([p,p+V(t[0]*.3,H*.5,t[1]*.3),tip],[sd,sd*.9,sd*.8],4,'#4f9a34');st.w=np.clip(st.v[:,1]/.62,0,1);st.d[:]=1;o.append(st)
            for s in(0,1): b=q.uniform(0,6.28);dd=V(np.cos(b),.9,np.sin(b));lf=sheet(lambda u,v:p+dd*v*.22+V(-dd[2],0,dd[0])*(u-.5)*.07*np.sin(np.pi*min(v+.1,1)),3,4,'#5aa83a',False);lf.w=np.clip(lf.v[:,1]/.62,0,1);lf.d[:]=1;o.append(lf)
            if kind in('daisy','glow'):
                np_=6 if kind=='daisy' else 5;R=rot('x',q.uniform(5,30))@rot('y',q.uniform(0,360))
                for k in range(np_):
                    b=k/np_*6.283;d=V(np.cos(b),0,np.sin(b));s=V(-d[2],0,d[0]);L_=.105 if kind=='daisy' else .13
                    pv=np.array([[0,0,0],d*L_*.55-s*L_*.36+V(0,.018,0),d*L_+V(0,.012,0),d*L_*.55+s*L_*.36+V(0,.018,0)])@R.T+tip;m=Mesh(pv,[[0,2,1],[0,3,2]],np.tile(R@V(0,1,0),(4,1)),np.array([[.8,.7,.8],[1,1,1],[1,1,1],[1,1,1.]]));m.w=np.full(4,min(H/.62,1));m.e=np.full(4,.0 if kind=='daisy' else .5);o.append(m)
                c=ball_(tip+R@V(0,.012,0),.026,'#ffc93a',6,(1,.6,1));c.w[:]=min(H/.62,1);c.d[:]=1;o.append(c)
            else: # bell spikes
                for k in range(9): h_=H*(.42+.6*k/9);b=k*2.4;m=ball_(p+V(t[0]*h_/H+np.cos(b)*.035,h_,t[1]*h_/H+np.sin(b)*.035),.034*(1.25-k/11),'#ffffff',5,(1,1.15,1));m.c=np.tile([.72+.03*k]*3,(len(m.v),1));m.w[:]=min(h_/.62,1);m.e[:]=.18;o.append(m)
        return join(o)
    for k in('daisy','glow','bell'): P['flower_'+k]=flower(k)
    # fern
    o=[]
    for i in range(9):
        a=i/9*6.283;d=V(np.cos(a),0,np.sin(a));s=V(-d[2],0,d[0]);m=sheet(lambda u,v:d*.62*v+V(0,.55*np.sin(v*2.2),0)+s*(u-.5)*.26*np.sin(np.pi*(v*.92+.06))*(1-.35*(int(v*12)%2)),3,13,'#4a9a3c',True);m.w=np.tile(m.uv[:,1],2)*.8;m.d[:]=1;m.c*=(.7+.6*np.tile(m.uv[:,1:2],(2,1)));o.append(m)
    P['fern']=join(o)
    for k,t in(('flower_daisy',120),('flower_glow',120),('flower_bell',240),('fern',220)): P[k+'_lo']=lite(P[k],t)
    write_glb(OUT+'ground.glb',P)
def nature():
    P={}
    def carved(k,scale,low=False):
        """paint a Blender sculpt (tools/blender/rocks.py): strata, cool cavities, moss on ledges"""
        z=np.load(os.path.join(os.path.dirname(__file__),'sculpts',k+'.npz'));v=z['v'].astype(float);f=z['f'];n=normals(v,f);fn=norm(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]))
        # split hard creases so chiselled planes stay crisp
        key={};V_=[];N_=[];F_=np.zeros_like(f)
        for i,t in enumerate(f):
            for c,j in enumerate(t):
                L=key.setdefault(j,[]);hit=next((q for q in L if N0[q]@fn[i]>.80),None) if L else None
                if hit is None: hit=len(V_);V_.append(v[j]);N0[hit]=fn[i];N_.append(np.zeros(3));L.append(hit)
                N_[hit]+=fn[i];F_[i,c]=hit
        m=Mesh(np.array(V_),F_,norm(np.array(N_)),rgb('#ffffff'),d=ROCK);v,n=m.v,m.n;st=np.sin(v[:,1:2]*scale+fbm(v,.35/ (1 if scale<3 else .4),3,2)[:,None]*2.6)*.5+.5
        a=rgb('#7f7a88')*(1-st)+rgb('#d0b793')*st;a=a*(.80+.30*np.clip(n[:,1:2]*.5+.6,0,1))+.03*fbm(v,.5*scale**.3,3,7)[:,None];k_=np.clip((n[:,1:2]-.66+fbm(v,.8*scale**.3,3,5)[:,None]*.30)*7,0,1);m.c=np.clip(a*(1-k_)+rgb('#5f9a3c')*(.85+.3*st)*k_,0,1);return m
    from collections import defaultdict
    global N0;N0={}
    for i in range(3): N0.clear();P[f'rock{i}']=bake_ao(carved(f'rock{i}',3.4),24,1.2,.7,-.5)
    for i in range(4): N0.clear();P[f'cliff{i}']=bake_ao(carved(f'cliff{i}',1.1),30,4.5,.9)
    def pillar(seed): # stepping stone raised by the earth spell: flat mossy top at y=0, broken strata below
        q=np.random.default_rng(seed);cs=[(V(np.cos(a)*q.uniform(.2,.5),-3.6+q.uniform(-.25,.0),np.sin(a)*q.uniform(.2,.5)),V(q.uniform(.42,.6),3.6,q.uniform(.42,.6)),np.degrees(a)) for a in np.linspace(0,6.28,6,endpoint=False)]
        s=union([rbox(c,h,.07,rot('y',a)) for c,h,a in cs]+[rbox((0,-3.62,0),(.62,3.6,.62),.08,rot('y',20))],.06).disp(lambda p:(.10*fbm(p*np.array([1.4,1.1,1.4],np.float32),1.5,4,seed)*np.clip(-p[:,1]*3,0,1)+.05*np.sin(p[:,1]*5.2+vnoise(p,1.2)*3)*np.clip(-p[:,1]*2,0,1)).astype(np.float32))
        m=sculpt(s,(-1.5,-7.6,-1.5),(1.5,.3,1.5),.05,2200,'#a99a8c',d=ROCK)
        def pn(v,n,c):
            st=np.sin(v[:,1:2]*5.2+fbm(v,.8,3,2)[:,None]*2.4)*.5+.5;a=rgb('#7d7488')*(1-st)+rgb('#c4b4a8')*st;k=np.clip((n[:,1:2]-.62+fbm(v,2.5,3,5)[:,None]*.35)*6,0,1)*(v[:,1:2]>-.6);return a*(1-k)+rgb('#5f9a3c')*k
        return bake_ao(m.paint(pn),24,2,.6)
    P['pillar0']=pillar(4);P['pillar1']=pillar(11)
    P['crystal_blue']=join(crystal_cluster(8,2.3,.30,['#45bdff','#79d8ff','#6a8bff'],3,.7));P['crystal_violet']=join(crystal_cluster(9,2.0,.28,['#b06bff','#8f5bff','#e08bff'],9,.75));P['crystal_pink']=join(crystal_cluster(7,1.5,.22,['#ff8fd8','#c98bff','#ffb3e6'],17,.8))
    # island underside: long inverted rock cone, unit radius
    u=S(lambda p:((np.hypot(p[:,0],p[:,2])-(1.02*np.clip(1+p[:,1]/1.35,0,1)**.72))*.6+.17*fbm(p*np.array([1,.55,1],np.float32),2.3,5,4)).astype(np.float32)).also(S(lambda p:p[:,1]-.0),.02);m=sculpt(u,(-1.35,-1.5,-1.35),(1.35,.06,1.35),.030,9000,'#9a8c94',d=ROCK)
    def pu(v,n,c): st=np.clip(.5+.9*fbm(v*np.array([1,.45,1]),3.2,4,2)[:,None]+.18*np.sin(v[:,1:2]*30+fbm(v,2,3,2)[:,None]*5),0,1);a=rgb('#7d7384')*(1-st)+rgb('#cdb594')*st;return a*(.75+.5*np.clip(1+v[:,1:2],0,1))
    P['underside']=bake_ao(m.paint(pu),24,.5,.6)
    for i in range(4): P[f'cliff{i}_lo']=lite(P[f'cliff{i}'],1100)
    for i in range(3): P[f'rock{i}_lo']=lite(P[f'rock{i}'],220)
    P['underside_lo']=lite(P['underside'],2600)
    write_glb(OUT+'nature.glb',P)
def village():
    P={'house_a':house(5,6,2.9,RF,.4,True,1),'house_b':house(4.6,5.2,2.6,BL,.35,True,2),'house_c':house(6.4,5.4,3.3,RF,.5,True,4),'home':home(),'stall_a':stall(['#8a3fb8','#f1e4f6'],['#e8553a','#f2a93a','#7fb83a','#f4d35e'],5),'stall_b':stall(['#e08a2e','#fbf0dc'],['#5fc8ff','#b07bff','#ff8fd0','#9fe88f'],6),'stall_c':stall(['#2f62c4','#eef2fb'],['#c98a4a','#e9d9b0','#b5653a'],7)}
    P.update(fountain=fountain(),gate=gate(),banner=bannerpole(),lamp=lamppost(),bridge=bridge(),fence=fence(),well=well(),brazier=brazier(),windmill=windmill(),sails=sails(),crop_a=crops('#ff9a3a','veg'),crop_b=crops('#5fd6ff','gem'),bench=bench(),barrel=join(barrel((0,0,0))),crate=join(crate((0,0,0))+crate((.75,0,.2),.3,25)))
    for k,m in P.items(): bake_ao(m,26,1.6 if k not in('sails',) else .8,.9,-.02 if k not in('sails','gate','fountain','bridge') else None)
    write_glb(OUT+'village.glb',{k:m for k,m in P.items() if not k.startswith('house') and k!='gate'})
def tower(r,h,pal=BL,y0=0,win=True,k=1.):
    o=[lathe([(r*1.12,y0),(r*1.1,y0+.05*h),(r,y0+.1*h),(r*.94,y0+.86*h),(r*1.16,y0+.92*h),(r*1.18,y0+h),(r*.9,y0+h)],20,'#efe3cc',d=STONE),lathe([(r*1.2,y0+h*.985),(r*1.24,y0+h),(r*1.2,y0+h+.05*r)],20,GOLD,m=.9)]
    n=8;m=9
    for j in range(m):
        t=j/m;rr=r*1.28*(1-t)**.8+.04*r;y=y0+h+r*2.9*t*k;c=pick(pal,.07);t2=(j+1.15)/m;r2=r*1.28*max(1-t2,0)**.8+.03*r;o.append(lathe([(rr,y),(rr*1.02,y+.04*r),(r2,y0+h+r*2.9*t2*k)],18,c,d=STONE))
    o+= [ball_((0,y0+h+r*2.95*k,0),r*.14,GOLD,m=.9),lathe([(r*.05,0),(r*.01,r*.7)],6,GOLD,(0,y0+h+r*2.95*k,0),m=.9)]
    if win:
        for i in range(5):
            a=i/5*6.283+.3
            for yy in(.45,.7): R=rot('y',np.degrees(a));w=r*.22;o+= [panel(w,w*1.6,'#8fdcff' if i%2 else '#ffd07a',True,e=.6).tf(R@V(0,y0+h*yy,r*1.005),R),tube([(x,y,.02*r) for x,y in arch_pts(w*1.25,w*1.6,8)],w*.10,5,GOLD,m=.9).tf(R@V(0,y0+h*yy,r*1.0),R)]
    return o
def castle():
    global g,U;g=np.random.default_rng(12);U=g.uniform;o=[]
    T=lambda l,x,z:[q.tf((x,0,z)) for q in l]
    o+=tower(7,46);o+=T(tower(4.2,34),11,-3)+T(tower(4.2,37),-11,-4)+T(tower(3.4,28),7.5,9)+T(tower(3.4,28),-7.5,9)+T(tower(3.8,41),1,-12)+T(tower(3.,24),19,3)+T(tower(3.,26),-19,2)
    for (x,z,r,h) in((27,14,3.4,17),(-27,14,3.4,17),(29,-12,3.4,18),(-29,-12,3.4,18),(0,-27,3.6,20)): o+=T(tower(r,h,k=.85),x,z)
    # great hall with arched crystal window
    for w,h,d_,y in((15,15,10,0),(12,20,8.5,0)): o.append(box((0,h/2,2),(w,h/2,d_),.5,col='#efe3cc',d=STONE))
    dome=lathe([(9.5,20),(9.7,20.8),(9.0,24),(6.8,27.6),(3.6,29.9),(0,30.8)],26,BL[0],(0,0,3),d=STONE);dome.c*=np.where(np.repeat(np.arange(27)%2,6)[:,None],1.12,.92);o.append(dome)
    for i in range(13): a=i/13*6.283;o.append(tube([(np.sin(a)*r,y,3+np.cos(a)*r) for r,y in((9.75,20.8),(9.1,24),(6.9,27.7),(3.7,30),(0,31))],.16,5,GOLD,m=.9))
    o+= [panel(9,9,'#7fdcff',True,e=.55).tf((0,2.5,12.3)),tube([(x,y+2.5,12.4) for x,y in arch_pts(9.6,9,16)],.4,8,GOLD,m=.9)]+[beam((x,2.5,12.4),(x,11.5+np.sqrt(max(4.5**2-x*x,0)),12.4),.12,[GOLD]) for x in(-2.4,0,2.4)]+[tube([(np.cos(a)*2,11.5+np.sin(a)*2,12.45) for a in np.linspace(0,6.283,20,endpoint=False)],.14,6,GOLD,closed=True,m=.9)]
    # curtain wall
    W=[(27,14),(29,-12),(0,-27),(-29,-12),(-27,14)]
    for (a,b),(c,d_) in list(zip(W,W[1:]))+[((-27,14),(-8,20)),((8,20),(27,14))]:
        L_=np.hypot(c-a,d_-b);R=rot('y',np.degrees(np.arctan2(c-a,d_-b)));m=V((a+c)/2,0,(b+d_)/2);o.append(box(m+V(0,5,0),(1.2,6,L_/2),.2,R,'#e4d6bc',d=STONE));o.append(box(m+V(0,11.1,0),(1.45,.25,L_/2),.1,R,GOLD,m=.8))
        for i in range(int(L_/2.4)): o.append(box(m+R@V(.7,11.9,-L_/2+1.2+i*2.4),(.35,.7,.65),.1,R,'#efe3cc',d=STONE))
    for i in range(16): o.append(box((0,1.2-i*.5,20+i*1.1),(6-.05*i,.5,1.),.08,col=pick(ST),d=STONE))
    for s in(1,-1):
        o+= [banner_cloth(3,11).tf((s*7.5,19,12.4))]
    return join(o)
def temple():
    """Wind shrine: broken ring of arches around a crystal dais"""
    global g,U;g=np.random.default_rng(31);U=g.uniform;o=[]
    for r,y in((9.5,-.5),(8.6,-.1),(7.7,.3)): o+=ringstones(r,y,.42,44,.6)
    o.append(lathe([(0,.70),(7.6,.70)],40,'#d9cbb0',d=STONE))
    for i in range(8):
        a=i/8*6.283+.39;R=rot('y',np.degrees(a));hh=7 if i not in(2,5) else 3.6+i*.2;c=V(np.sin(a)*6.7,.7,np.cos(a)*6.7);o+= [lathe([(.75,0),(.75,.35),(.58,.45),(.52,hh*.5),(.5,hh-.4),(.78,hh-.15),(.78,hh+.1),(0,hh+.1)],14,pick(ST),d=STONE).tf(c,R)];o.append(tube([(np.sin(t)*.6,.5,np.cos(t)*.6) for t in np.linspace(0,6.283,14,endpoint=False)],.05,5,GOLD,closed=True,m=.9).tf(c))
        if i not in(1,2,4,5):
            a2=(i+1)/8*6.283+.39;c2=V(np.sin(a2)*6.7,.7,np.cos(a2)*6.7);n=11
            for k in range(n): t=(k+.5)/n;p=c*(1-t)+c2*t;p=p+V(0,hh+.2+1.7*np.sin(np.pi*t),0);sl=np.degrees(np.arctan2(1.7*np.pi*np.cos(np.pi*t),np.linalg.norm(c2-c)));dd=c2-c;o.append(stone(p,(.36,.36,.42),.05,rot('y',np.degrees(np.arctan2(dd[0],dd[2]))-90)@rot('z',sl)))
    o+= [lathe([(1.7,.7),(1.7,1.0),(1.2,1.1),(1.1,1.6),(1.4,1.8),(0,1.8)],20,ST[0],d=STONE),lathe([(1.42,1.74),(1.46,1.8),(1.42,1.86)],20,GOLD,m=.9)]
    for i in range(5): a=U(0,6.28);o.append(stone((np.sin(a)*U(3,5),.95,np.cos(a)*U(3,5)),(U(.3,.6),.3,U(.3,.5)),.08,euler(U(-20,20),U(0,90),U(-20,20))))
    o+=vine(-5,1,6,4.9,70,True,1.2)+vine(4.6,1,5.5,5,60,True,1.);return join(o)
def airship():
    global g,U;g=np.random.default_rng(44);U=g.uniform;o=[];L_=13
    def env(u,v): a=v*2*np.pi;z=(u-.5)*2;r=3.9*max(1-abs(z)**2.4,0)**.62;f=1+.035*abs(np.sin(a*6));return [np.sin(a)*r*f,8.4+np.cos(a)*r*f,z*L_]
    m=sheet(env,35,49,'#f4ead6',False,d=CLOTH);m.f=m.f if np.einsum('ij,ij->',m.n,m.v-V(0,8.4,0))>0 else m.f[:,::-1];m.n=normals(m.v,m.f);a=np.arctan2(m.v[:,0],m.v[:,1]-8.4);bl=(np.abs(np.abs(a)-1.57)<.42)&(np.abs(m.v[:,2])<3.6);m.c=np.where(bl[:,None],rgb('#2456bd'),m.c*(.9+.14*np.cos(a*12)[:,None]));o.append(m)
    for z in(-8.5,-4,0,4,8.5): r=3.9*(1-abs(z/L_)**2.4)**.62*1.03;o.append(tube([(np.sin(t)*r,8.4+np.cos(t)*r,z) for t in np.linspace(0,6.283,28,endpoint=False)],.09,6,GOLD,closed=True,m=.8))
    o+= [ball_((0,8.4,s*L_*1.0),.5,GOLD,12,(1,1,1.4),m=.9) for s in(1,-1)]
    for a_ in(0,90,180,270): o.append(sheet(lambda u,v:[0,1.6+u*2.6,-L_*.68-v*3.6-u*1.2],4,4,'#2f62c4',True,d=CLOTH).tf((0,8.4,0),rot('z',a_)))
    hull=ell((0,1.7,0),(1.75,1.7,6.3)).cut(rbox((0,3.3,0),(3,1.35,9),.05),.1).u(cap((0,1.5,5.4),(0,2.6,7.8),.28,.10),.5);hm=sculpt(hull,(-2.2,-.4,-7),(2.2,3.2,8.4),.11,3500,WD[0],d=WOOD);hm.paint(lambda v,n,c:c*(.85+.25*(np.floor(v[:,1:2]*3.2)%2))*1.15);o.append(hm)
    for s in(1,-1):
        rl=[(s*1.72*np.sqrt(max(1-(z/6.3)**2,0)),2.05+.018*z*z,z) for z in np.linspace(-5.9,5.9,15)];o+= [tube(rl,.09,6,GOLD,m=.7),tube([(x,y+.75,z) for x,y,z in rl],.055,6,WD[2],d=WOOD)]+[beam((x,y,z),(x,y+.75,z),.04) for x,y,z in rl]
        for z in(-4.5,-1.5,1.5,4.5): o.append(tube([(s*1.45,2.6,z),(s*3.4,7,z*1.15)],.035,4,'#d9c39a'))
        for i in range(4): o.append(window(.35,.3,True).tf((s*1.62,1.15,-2.6+i*1.7),rot('y',90*s)@rot('x',18),.9))
        o+= [lantern().tf((s*1.3,3.1,4.8),None,1.6),lantern().tf((s*1.3,3.1,-4.8),None,1.6)]
    o+= [box((0,2.75,-4.3),(1.05,.75,1.1),.05,col=WD[1],d=WOOD)]+[q.tf((0,0,-4.3)) for q in roof(1.9,2.2,.7,3.5,.25,BL,.1,tile=.28)]+crate((0,2,1),.4,10)+crate((.6,2,2.1),.3,40);return join(o)
def prop(): # airship screw
    return join([ball_((0,0,0),.22,GOLD,m=.9)]+[sheet(lambda u,v:[(u-.5)*.5*(1-.4*v),.1+1.5*v,(u-.5)*.3],3,5,WD[2],True,d=WOOD).tf((0,0,0),rot('z',k*120)) for k in range(3)])
def bird():
    b=sculpt(union([ell((0,0,0),(.07,.075,.19)),ball((0,.055,.17),.058)],.05),(-.2,-.2,-.4),(.2,.2,.4),.018,400,'#fbfbff');b.paint(lambda v,n,c:np.where(v[:,2:3]<-.1,rgb('#7fa8d8'),c));w=[]
    for s in(1,-1):
        m=sheet(lambda u,v:[s*(.04+.62*v),.03+.03*np.sin(v*3),.10-.20*u*(1-.55*v)-.16*v*v],4,8,'#eef4ff',True);m.c=np.where((np.abs(m.v[:,0:1])>.42),rgb('#5f8fd0'),m.c);m.w=np.clip(np.abs(m.v[:,0])/.66,0,1);w.append(m)
    t=sheet(lambda u,v:[(u-.5)*.16*(1+v),0,-.15-.2*v],3,3,'#7fa8d8',True);return join([b,lathe([(.02,0),(0,.06)],6,'#ffb03a').tf((0,.05,.22),rot('x',90)),t]+w)
def landmarks():
    P={'castle':castle(),'temple':temple(),'airship':airship(),'screw':prop(),'bird':bird()}
    for k,s in(('castle',7.),('temple',2.2),('airship',2.)): bake_ao(P[k],24,s,.85)
    write_glb(OUT+'landmarks.glb',P)
if __name__=='__main__':
    for n in sys.argv[1:]: globals()[{'trees':'foliage_pack','ground':'ground_pack'}.get(n,n)]()
