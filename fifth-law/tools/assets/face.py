"""Heads for every human: painted anime-style faces, lock-by-lock hair, beards and hats. Built in head-local units, then scaled onto the head joint."""
from kit import *
SKIN,HAIR,LEATHER=.125,.375,.625
GOLD='#e2a63c'
def ball_m(c,rad,col,n=12,sq=(1,1,1),**k):
    t=np.linspace(-np.pi/2,np.pi/2,n//2+2);return lathe([(max(np.cos(a),0)*rad,np.sin(a)*rad) for a in t],n,col,**k).tf(c,None,sq)
def ell_m(c,rr,col,**k): return ball_m(c,1.,col,10,rr,**k)
def onto(sdf,pts,ax=2,sign=1,off=.0,reach=.45,start=0.):
    """Drop 2D points onto a sculpted surface by marching from outside; ax = marching axis."""
    P=np.asarray(pts,float);t=np.linspace(reach,start,420).astype(np.float32);out=[]
    for p in P:
        q=np.tile(p,(len(t),1)).astype(np.float32);q[:,ax]=t*sign;d=sdf(q);i=int(np.argmax(d<=0)) if (d<=0).any() else int(np.argmin(d));r=np.array(p,float);r[ax]=(t[i]+off)*sign;out.append(r)
    return np.array(out)
KC=V(0,.165,-.02);KR=V(.094,.112,.113)
def scalp(a,e,k=1.):
    """Point above the skull. a: azimuth from the face, e: elevation, radians."""
    return KC+KR*k*V(np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e))
def lock(pts,w,th,col,tip=None,n=9,c=KC,start=.75,pw=2.6,sw=0.):
    """One flattened, tapering clump of hair that hugs the head and ends in a point."""
    P=curve(pts,n);T=norm(np.gradient(P,axis=0));O=norm(P-c);O=norm(O-T*np.sum(O*T,1)[:,None]);Sd=np.cross(T,O);u=np.linspace(0,1,n);f=(start+(1-start)*np.sin(np.pi*np.minimum(u*1.4,.5)))*(1-u**pw)+.01
    R=[(-1,0),(-.6,.62),(0,.95),(.6,.62),(1,0),(0,-.55)];v=np.concatenate([P+Sd*(x*w*f)[:,None]+O*(z*th*f**.8)[:,None] for x,z in R]);m=len(R);F=[]
    for j in range(m):
        k=(j+1)%m
        for i in range(n-1): a,b,d,e=j*n+i,k*n+i,k*n+i+1,j*n+i+1;F+=[[a,b,d],[a,d,e]]
    F=np.array(F);M=Mesh(v,F)
    if np.sum(M.n*np.concatenate([Sd*x+O*z for x,z in R]))<0: M=Mesh(v,F[:,::-1])
    b=rgb(col) if isinstance(col,str) else np.asarray(col,float);t=(rgb(tip) if isinstance(tip,str) else tip) if tip is not None else np.minimum(b*1.5+.004,1);U=np.tile(u,m)[:,None];sh=np.repeat([.72,.95,1.18,.95,.72,.5],n)[:,None];M.c=np.clip((b*(1-U**1.5)+t*U**1.5)*sh,0,1);M.d[:]=HAIR;M.w=sw*U[:,0]**1.7;return M # w: how far the wind may carry it, nothing at the root
def shade_(c,k): return np.clip(rgb(c)*np.asarray(k),0,1)
def head(C,r,name):
    L=[];soft=[];H=V(0,1.585,.0);fem=C['fem'];sc=1.27 if not fem else 1.25;hd=r.i('head');W=min(C['wide'],1.14);rng=np.random.default_rng(len(name)*7+3);jit=lambda s:rng.uniform(-s,s)
    # ---------------- skull and face ----------------
    ex,ey=.0365,.1285-.001*fem;er=.0265+.0025*fem;ew,eu,ed=(.0215,.0098,.0072) if not fem else (.0258,.0158,.0100)
    if C.get('squint'): eu*=C['squint']
    face=union([ell((0,.165,-.02),(.089,.108,.108)),ell((0,.092+.010*fem,.014),(.0765*W**.5*(1-.035*fem),.098-.012*fem,.083))],.03)
    if fem: face=face.u(cap((.040,.066,.0),(.006,.0255,.062),.021,.0150).mirror(),.045)
    else: face=face.u(cap((.0565*W,.046,-.012),(.021*W,.009,.062),.027,.021).mirror(),.034).u(ell((0,.012,.071),(.024*W,.0165,.018)),.02)
    face=face.u(ell((.046,.095,.054),(.025,.019 if not fem else .022,.024)).mirror(),.028)
    if not fem: face=face.u(cap((.014,.156,.088),(.055,.158,.066),.0105).mirror(),.022)
    zs=onto(face,[(ex,ey,0)])[0][2];EC=V(ex,ey,zs-er-.0008)
    sk=face.u(ball(EC,er+.0026).mirror(),.012)
    nz=.121 if not fem else .1135
    sk=sk.u(chain([(0,.150,.083),(0,.122,nz-.017),(0,.0945 if not fem else .0965,nz)],[.0078,.0084-.0022*fem,.0122-.0042*fem],.008),.016).u(ball((.0112-.003*fem,.090+.003*fem,nz-.0125),.0086-.0025*fem).mirror(),.008)
    e_=0.;sk=sk.u(chain([(.083,.098,-.006),(.095,.122,-.014),(.098+.055*e_,.146+.045*e_,-.018-.05*e_)],[.0125,.016-.002*e_,.0125-.0095*e_],.012).mirror(),.010).cut(ell((.1035,.122,.0005),(.009,.018,.0105)).mirror(),.007)
    # almond eye openings
    def almond(p,g=0.):
        x=(np.abs(p[:,0])-ex)/(ew+g);tilt=(.0022+.0016*fem)*x;y=p[:,1]-ey-tilt;q=np.clip(1-x*x,-4,1);top=eu*np.sign(q)*np.abs(q)**(.62 if fem else .72)+g;bot=ed*np.sign(q)*np.abs(q)**.85+g
        return np.maximum(np.maximum(y-top,-y-bot)*.8,-(p[:,2]-.04)).astype(np.float32)
    sk0=sk;sk=sk.cut(S(almond),.0016)
    # mouth
    grin=C['smile']=='grin';mw,my=(.0335*W**.5*(1-.16*fem),.0615+.003*fem) if grin else (.0235,.0600)
    mu_=lambda x:my+.0135*np.clip(np.abs(x)/mw,0,1.3)**2;ml_=lambda x:mu_(x)-.0205*np.clip(1-(x/mw)**2,0,1)**.62
    if grin:
        reg=lambda g:S(lambda p:np.maximum(np.maximum(np.maximum(p[:,1]-mu_(p[:,0])-g,ml_(p[:,0])-g-p[:,1]),np.abs(p[:,0])-mw-g)*.8,-(p[:,2]-.04)).astype(np.float32))
        base=sk;sk=sk.u(S(lambda p:np.maximum(np.abs(p[:,1]-ml_(p[:,0])+.0035)-.0028,np.maximum(np.abs(p[:,0])-mw*.72,np.abs(base(p))-.0022)).astype(np.float32)),.006).cut(reg(0).also(S(lambda p:-base(p)-.016)),.0014)
        teeth=S(lambda p:np.maximum(np.abs(base(p)+.0068)-.0028,reg(.0025)(p)))
        te=sculpt(teeth,(-.05,.03,.05),(.05,.09,.13),.0018,1500,'#fffaf0',e=.10);te.paint(lambda v,n,c:c*(1-.16*(np.abs(((v[:,0]+.0042)/.0084)%1-.5)>.44)*(np.abs(v[:,0])<.028))[:,None]*(1-.30*np.clip((ml_(v[:,0])+.0045-v[:,1])/.004,0,1))[:,None]);te.d[:]=SKIN;L.append(te.bind(hd))
    else:
        ly=lambda x:my+(.0062)*(np.clip(np.abs(x)/mw,0,1.4))**2
        base=sk;sk=sk.u(S(lambda p:np.maximum(np.abs(p[:,1]-ly(p[:,0])-.0040)-.0030*np.clip(1.05-(p[:,0]/mw)**2,0,1),np.maximum(np.abs(p[:,0])-mw*.9,np.abs(base(p))-.0020)).astype(np.float32)),.004).u(S(lambda p:np.maximum(np.abs(p[:,1]-ly(p[:,0])+.0050)-.0042*np.clip(1-(p[:,0]/(mw*.85))**2,0,1),np.maximum(np.abs(p[:,0])-mw*.8,np.abs(base(p))-.0030)).astype(np.float32)),.005)
        ln=onto(sk,[(x,ly(x),0) for x in np.linspace(-mw*1.06,mw*1.06,17)],off=.0002);L.append(tube(ln,.0014*np.sin(np.linspace(.35,np.pi-.35,17))+.0003,6,'#6b231f',d=SKIN).bind(hd))
    m=sculpt(sk,(-.18,-.03,-.135),(.18,.29,.145),.0026 if name=='hero' else .0029,C.get('ftris',15000),C['skin'],d=SKIN)
    lipc=rgb('#b4574a') if not fem else rgb(C.get('lip','#c4505a'))
    def paint(v,n,c):
        x,y,z=v.T;ax=np.abs(x);fr=z>.03;g=lambda cx,cy,sx,sy:np.exp(-(((ax-cx)/sx)**2+((y-cy)/sy)**2))*fr;sh=np.array
        blush=g(.047,.095,.020,.014)*(.55 if fem else .38);nose=g(0,.0945,.013,.012)*(z>.09)*.42
        c=c*(1+np.outer(blush+nose,[.10,-.30,-.26]))
        lid=np.exp(-(np.maximum(almond(v),0)/(.0052-.0014*fem))**2)*(z>.045)*(y>ey-.004);c=c*(1-np.outer(lid,sh([.38,.52,.50])*(1. if not fem else .8)))
        crease=np.exp(-((y-ey-eu-.0070-.0015*(ax-ex)/ew)/.0014)**2)*np.exp(-((ax-ex)/(ew*.95))**4)*(z>.045);c=c*(1-np.outer(crease,[.38,.55,.55]))
        under=g(0,.082,.013,.004)*(z>.085)+g(.0125-.003*fem,.088,.0045,.004)*(z>.09);c=c*(1-np.outer(np.clip(under,0,1),[.24,.38,.38]))
        if grin:
            edge=np.exp(-((y-ml_(x)+.0040)/.0032)**2)*(ax<mw*.80)*(z>.07);c=c*(1-edge[:,None]*.75)+lipc*edge[:,None]*.75
            ins=(np.maximum(y-mu_(x),ml_(x)-y)<.0004)*(ax<mw*1.0)*(z>.05)*(base(v.astype(np.float32))<-.0012);c=np.where(ins[:,None],rgb('#4a1512'),c)
            fold=np.exp(-((ax-(mw+.0085+.35*(.075-y)))/.0024)**2)*(y>.048)*(y<.090)*(z>.05);c=c*(1-np.outer(fold,[.20,.34,.34]))
        else:
            lp=np.exp(-((x/mw)**2)**2)*np.exp(-((y-ly(x)+.0012)/(.0078))**4)*(z>.07);k=(.85 if fem else .55);c=c*(1-lp[:,None]*k)+lipc*lp[:,None]*k
        if C['beard'] in('hero','short'):
            st=np.clip((.080-y)/.03,0,1)*(z>-.03)*(y>-.02);c=c*(1-np.outer(st,[.24,.20,.13]))
        inner=np.exp(-(((ax-.1035)/.010)**2+((y-.122)/.018)**2+((z-.002)/.012)**2));c=c*(1-np.outer(inner,[.22,.45,.42]))
        jaw=np.clip(-n[:,1]-.25,0,1)*(y<.05);c=c*(1-np.outer(jaw,[.22,.36,.34]))
        if C.get('paintmark'):
            for (px,py,rx,ry,an) in((.050,.088,.013,.0032,-.35),(.047,.0785,.0085,.0026,-.35)):
                u=(x-px)*np.cos(an)+(y-py)*np.sin(an);w=-(x-px)*np.sin(an)+(y-py)*np.cos(an);k=((u/rx)**2+(w/ry)**2<1)*(z>.03);c=np.where(k[:,None],rgb('#2d62b8'),c)
        return c
    m.paint(paint);L.append(m.bind(hd))
    if C['ears']:
        q=C['ears']
        for s in(1,-1):
            for (w,t,co,o) in((.0215,.0080,C['skin'],0),(.0120,.0040,shade_(C['skin'],[.95,.70,.66]),.0050)):
                E_=lock([(.080,.094,-.004),(.103,.128,-.014),(.118+.022*q,.150+.026*q,-.030-.012*q),(.128+.050*q,.166+.058*q,-.044-.026*q)],w,t,co,co,12,c=V(.10,.12,-.10),start=.62,pw=1.7);E_.v+=V(0,0,o);E_.d[:]=SKIN;L.append(E_.tf((0,0,0),None,(s,1,1)).bind(hd))
    # ---------------- eyes ----------------
    ia=np.radians(25 if not fem else 34);ir=rgb(C['iris']);pa=ia*.46;dark='#1a0f0c' if not fem else '#170c0e'
    for s,k in((1,'L'),(-1,'R')):
        c=EC*V(s,1,1);prof=[0,pa*.5,pa*.98,pa*1.02,(pa+ia)*.5,ia*.86,ia*.90,ia*1.0,ia*1.03,ia*1.5,1.2,1.7,2.4,np.pi]
        b=lathe([(np.sin(a)*er,-np.cos(a)*er) for a in prof][::1],40,'#fdf8f2').tf((0,0,0),rot('x',-90));f=V(0,0,1);an=np.arccos(np.clip(b.v[:,2]/er,-1,1));up=b.v[:,1]/(er*np.sin(ia))
        q=np.clip((an-pa)/(ia-pa),0,1);col=ir*(1.75-1.35*np.clip(up*.7+.5,0,1))[:,None]*(.75+.5*q[:,None])+ir*np.clip(-up-.15,0,1)[:,None]*1.2;cc=np.where((an<ia*.88)[:,None],col,np.where((an<ia*1.015)[:,None],ir*.16,b.c*np.clip(1.02-.42*np.clip(b.v[:,1]/er*3.2-.35,0,1),0,1)[:,None]*[1,.985,.97]));cc=np.where((an<pa*1.0)[:,None],rgb('#060304'),cc)
        b.c=np.clip(cc,0,1);b.e=np.where(an<pa*1.0,0,np.where(an<ia*.88,.22+.18*np.clip(-up,0,1),.10));b.d[:]=SKIN;gz=rot('y',s*2.5)@rot('x',1.5);L.append(b.tf(c,gz).bind(hd))
        for (dx,dy,rr) in((.33,.40,.23 if not fem else .27),(-.36,-.42,.10 if not fem else .15)):
            p=norm(V(dx*np.sin(ia),dy*np.sin(ia),1.));a0=rr*ia;disc=lathe([(np.sin(a)*er*1.004,-np.cos(a)*er*1.004) for a in(0,a0*.6,a0)],14,'#ffffff',e=.75).tf((0,0,0),rot('x',-90));ax_=np.degrees(np.arctan2(p[0],p[2]));ay=np.degrees(np.arcsin(p[1]));L.append(disc.tf((0,0,0),rot('y',ax_)@rot('x',-ay)).tf(c,gz).bind(hd))
        r.add('lid'+k,H+c*sc,'head',H+c*sc+V(0,0,.02));li=r.i('lid'+k);R0=er*1.035;rest=-33 if not fem else -41
        lid=lathe([(max(np.cos(a),0)*R0,np.sin(a)*R0) for a in np.linspace(np.radians(3),np.pi/2,9)],28,C['skin'],d=SKIN).tf((0,0,0),rot('x',rest));lid.c*=[.82,.68,.68]
        rim=tube([(np.sin(a)*R0*1.012,np.sin(np.radians(3))*R0,np.cos(a)*R0*1.012) for a in np.radians(np.linspace(-85,85,18))],.0013,5,dark,d=SKIN).tf((0,0,0),rot('x',rest));L+=[q.tf(c).bind(li) for q in(lid,rim)]
        # lash line drawn along the opening, heavier outward, with a small wing
        X=np.linspace(-1.02,1.10 if fem else 1.05,18);qq=np.clip(1-X*X,0,1);yy=ey+(.0022+.0016*fem)*X+eu*qq**(.62 if fem else .72)+.0006+np.where(X>.96,(X-.96)*(.030 if fem else .01),0)
        pt=onto(sk0,[(ex+x*ew,y,0) for x,y in zip(X,yy)],off=.0006);wd=(.0014+.0014*np.linspace(0,1,18))*(1.35 if fem else 1.12);wd[0]=wd[-1]=.0004;wd[-2]*=.6;t=tube(pt,wd,6,dark,d=SKIN)
        yl=ey+(.0022+.0016*fem)*X-ed*qq**.85-.0004;pl=onto(sk0,[(ex+x*ew,y,0) for x,y in zip(X[3:-1],yl[3:-1])],off=.0002);t2=tube(pl,.0006*np.sin(np.linspace(.2,np.pi*.9,14))+.0002,5,'#5a2c22',d=SKIN)
        L+=[q.tf((0,0,0),None,(s,1,1)).bind(hd) for q in(t,t2)]
        if fem:
            for j,x in enumerate((.70,.90,1.05)):
                p0=pt[int(round((x+1.02)/2.12*17))];L.append(lock([p0,p0+V(.0035+.0015*j,.0040,.0012),p0+V(.0075+.0025*j,.0065+.001*j,-.0006)],.0011,.0008,dark,dark,5).tf((0,0,0),None,(s,1,1)).bind(hd))
        # brows: tapered painted strokes
        r.add('brow'+k,H+V(s*.037,.160,.088)*sc,'head',H+V(s*.05,.160,.088)*sc);by=(.1545,.1610,.1660,.1585) if not fem else (.1665,.1735,.1755,.1670)
        if C.get('stern'): by=(by[0]-.0035,by[1]-.0005,by[2]+.002,by[3])
        bp=onto(sk0,[(.0125,by[0],0),(.029,by[1],0),(.047,by[2],0),(.0640,by[3],0)],off=.0012);q=curve(bp,14);u=np.linspace(0,1,14);wb=(.0056 if not fem else .0029)*C.get('browk',1.)
        bm=lock(bp,wb,.0030 if not fem else .0016,C['brow'],C['brow'],12,start=.62,pw=2.2);L.append(bm.tf((0,0,0),None,(s,1,1)).bind(r.i('brow'+k)))
    # ---------------- facial hair ----------------
    hc=C['hair'];tipc=C.get('tip')
    on=lambda P,o=.001:onto(sk0,P,off=o)
    if C['beard']=='hero':
        for s in(1,-1):
            for j,(dy,w,l) in enumerate(((.0,.0072,1.),(.0042,.0054,.95),(-.0036,.0046,.92))):
                P=on([(.0010,.0775+dy*.5,0),(.013,.0785+dy,0),(.028,.0735+dy*.8,0),(.028+.0155*l,.0705+dy*.2+.002,0),(.028+.021*l,.0765+dy*.2,0)],.0026-.0004*j);L.append(lock(P,w,.0040,hc,hc,12,start=.72,pw=3.2).tf((0,0,0),None,(s,1,1)).bind(hd))
        go=sk0.grow(.0042).also(S(lambda p:np.maximum(np.maximum(p[:,1]-(.0265-.25*np.clip(np.abs(p[:,0])-.010,0,1)+.0035*np.cos(p[:,0]*330)),np.abs(p[:,0])-.0285+.12*np.clip(.01-p[:,1],0,1)),-(p[:,2]-.045)).astype(np.float32)),.003).disp(lambda p:(.0009*np.sin(p[:,0]*620+vnoise(p,30)*2)).astype(np.float32))
        g=sculpt(go,(-.045,-.035,.03),(.045,.05,.12),.0021,1500,hc,d=HAIR);L.append(g.bind(hd))
        for x in np.linspace(-.018,.018,7): P=on([(x,.018,0),(x*.9,.004,0)],.003);P=np.vstack([P,P[-1]+V(-x*.25,-.013,-.006)]);L.append(lock(P,.0050,.0036,hc,hc,6).bind(hd))
        P=on([(0,.0385,0),(0,.0335,0),(0,.0285,0)],.0014);L.append(lock(P,.0050,.0026,hc,hc,6).bind(hd))
        for s in(1,-1):
            for j in range(3): P=onto(sk0,[(0,.172-.004*j,.030-.010*j),(0,.135,.029-.010*j),(0,.098-.006*j,.026-.008*j)],0,1,.0016,.16);L.append(lock(P,.0062,.0034,hc,hc,7,start=.95).tf((0,0,0),None,(s,1,1)).bind(hd))
    elif C['beard']:
        kind=C['beard'];ln={'full':.105,'long':.120,'short':.012}[kind];gr={'full':.009,'long':.009,'short':.0048}[kind];top=lambda x:.0405+.62*np.clip(np.abs(x)-.026,0,.085)
        be=sk0.grow(gr).also(S(lambda p:np.maximum(p[:,1]-top(p[:,0]),-p[:,2]-.004).astype(np.float32)),.008)
        if ln>.05: be=be.u(chain([(0,.02,.050),(0,-.02-ln*.25,.062),(0,-.015-ln*.62,.054)],[.050*W,.042*W,.014],.03),.035)
        if grin: be=be.cut(S(lambda p:np.maximum(np.maximum(p[:,1]-mu_(p[:,0])-.006,ml_(p[:,0])-.0050-p[:,1]),np.abs(p[:,0])-mw-.002).astype(np.float32)*.8),.004)
        L.append(sculpt(be,(-.15,-.17,-.05),(.15,.13,.15),.0045,1500,hc,d=HAIR).bind(hd));L[-1].c*=.7
        if ln>.05:
            for lay,(nr,y0) in enumerate(((13,.030),(10,-.004))):
                for i,a in enumerate(np.linspace(-1.42+.16*lay,1.42-.16*lay,nr)):
                    x=np.sin(a)*(.074-.008*lay)*W;yt=y0+.72*np.clip(abs(x)-.026,0,.07)*(1 if lay<2 else .3);l=ln*(.62+.40*np.cos(a))*(.92-.10*lay)+jit(.012)
                    ph=np.arctan2(x,.075*np.cos(a)+.02);d_=V(np.sin(a),0,np.cos(a)*.9+.1);d_=norm(d_);t=np.linspace(.18,.0,120);q=(V(0,yt,.0)+t[:,None]*d_).astype(np.float32);dd=be(q);k=int(np.argmax(dd<=0));p0=V(0,yt,0)+d_*(t[k]-.002);side=1 if i%2 else -1
                    pm=p0+d_*.012+V(side*.004,-l*.45,0);p1=p0+d_*(-.002-.014*abs(np.sin(a)))+V(-x*.32+side*.009,-l,-.006);L.append(lock([p0,p0+d_*.007+V(0,-l*.15,0),pm,p1],.0165,.0085,hc,tipc,11,c=p0-d_*.1,start=.45,pw=2.1,sw=.22).bind(hd))
            for s in(1,-1):
                for j in range(4): P=on([(.002,.0785-.002*j,0),(.018,.0790-.003*j,0),(.038+.002*j,.0705-.004*j,0)],.006-.0006*j);P=np.vstack([P,P[-1]+V(.010,-.012-.004*j,-.010)]);L.append(lock(P,.0072,.0058,hc,tipc,9,start=.7).tf((0,0,0),None,(s,1,1)).bind(hd))
                for j in range(4): P=onto(sk0,[(0,.165,.030-.010*j),(0,.115,.034-.011*j),(0,.055,.036-.010*j)],0,1,.004,.17);L.append(lock(P,.0085,.0060,hc,tipc,7,start=.9,pw=4).tf((0,0,0),None,(s,1,1)).bind(hd))
        else:
            for s in(1,-1): P=on([(.001,.076,0),(.015,.0755,0),(.034,.066,0)],.003);L.append(lock(P,.0058,.004,hc,tipc,8).tf((0,0,0),None,(s,1,1)).bind(hd))
    # ---------------- hair ----------------
    st=C['hairstyle'];hat=C['hat'];cap_=ell(KC,KR*.985).also(S(lambda p:-(p[:,1]-(.205-1.35*np.clip(-p[:,2]+.060,0,.12)-.40*np.clip(np.abs(p[:,0])-.055,0,.05))).astype(np.float32)),.010)
    bs=sculpt(cap_,(-.12,.03,-.16),(.12,.30,.13),.006,900,hc,d=HAIR);bs.c*=.6;L.append(bs.bind(hd))
    def path(a,e,out=1.03): return [scalp(x,y,out+o) for x,y,o in zip(a,e,np.linspace(0,.05,len(a)))]
    lk=lambda P,w=.016,t=.009,**k:lock(P,w,t,hc,tipc,**{'sw':.24,**k})
    back=[]
    if st in('swept','short'):
        if not hat:
            for lay in range(2):
                for x in np.linspace(-1,1,9-lay)*(1-.06*lay):
                    lift=1.06-.01*lay+(.05 if st=='swept' else .03)*np.cos(x*1.3);ph=np.radians([30+7*lay-6*abs(x),48+4*lay,88,136,186-10*abs(x)]);P=[KC+KR*V(x*.70*np.cos((q-1.6)*.45),np.sin(q)*(1-.10*x*x),np.cos(q)*(1-.10*x*x))*(lift if i else .97) for i,q in enumerate(ph)];P=[p+V(jit(.004),jit(.003),0) for p in P];L.append(lk(P,(.0195 if st=='swept' else .0165),.0150,n=12,start=.35,pw=4).bind(hd))
        for s in(1,-1):
            for j in range(6):
                a0=np.radians(62+14*j);y0=.45-.05*j;P=path([s*a0,s*(a0+.22),s*(a0+.42),s*(a0+.55)],[y0,.12,-.28,-.62-.06*j],1.02+.02*(j%2));L.append(lk(P,.0135,.008).bind(hd))
        for j in range(7): a=np.pi+(j-3)*.24;P=path([a,a,a+jit(.12)],[.2,-.45,-.98+jit(.08)],1.02);P[-1]=P[-1]+V(0,-.012,-.012+jit(.006));L.append(lk(P,.0150,.009).bind(hd))
        if hat:
            for s in(1,-1):
                for j in range(4): a=2.05+.30*j;p0=scalp(s*a,-.15,1.03);L.append(lk([p0,p0+V(s*.004,-.045,-.010),p0+V(s*(.014+jit(.006)),-.088-.010*(j%2),-.014)],.0125,.0085).bind(hd))
            for s in(1,-1): L.append(lk(onto(sk0,[(s*.045,.205,0),(s*.062,.185,0),(s*.070,.160,0)],off=.004),.010,.005,n=7).bind(hd))
    if st in('long','bun','loose'):
        # bangs from a centre-left part, sweeping to both temples
        px=.010
        for s in(1,-1):
            for j in range(6):
                pr=.55-.13*j;p0=KC+KR*1.03*norm(V(px/.094+s*.05,1.,pr));xe=[.086,.090,.092,.094,.095,.096][j];ye=[.158,.135,.112,.090,.066,.040][j]-(.0 if s>0 else .008)
                p1=KC+KR*(1.10-.01*j)*norm(V(s*(.36+.07*j),.80-.05*j,.92-.17*j));p2=KC+KR*1.09*norm(V(s*(.80+.02*j),.36-.05*j,.74-.13*j));pe=V(s*xe,ye,.046-.010*j);P=[p0,p1,p2,pe]
                if j>=2: P.append(pe+V(s*(.004+.002*j),-.030-.016*(j-2)*(st!='bun'),.004))
                L.append(lk(P,.0185-.001*j,.0095,n=12,start=.6,pw=3.4).bind(hd))
        for (x0,x1_,y1_) in((.018,.030,.158),(.030,.054,.150),(-.014,-.050,.152)):
            p0=KC+KR*1.04*norm(V(px/.094,1.,.62));L.append(lk([p0,KC+KR*1.12*norm(V(x0/.094,.62,.95)),onto(sk0,[(x1_,y1_,0)],off=.007)[0]],.0075,.0050,n=10,start=.5).bind(hd))
        for lay in range(2):
            for i,a in enumerate(np.linspace(1.15,2*np.pi-1.15,13)):
                if st=='bun': P=[scalp(a,-.75 if 1.7<a<4.6 else -.45,1.02),scalp(a,-.05,1.04+.02*lay),scalp(a+(np.pi-a)*.25,.55,1.05+.02*lay),V(0,.275,-.085)+V(np.sin(a)*.02,0,np.cos(a)*.02)];L.append(lk(P,.0165,.0085,n=10,start=.6).bind(hd))
                else: P=[scalp(a*.35+np.pi*.65,1.25,1.03),scalp(a,.62,1.05+.02*lay),scalp(a,.0,1.07+.03*lay),scalp(a,-.62,1.10+.03*lay)];L.append(lk(P,.0215,.0095,n=10,start=.7,pw=5).bind(hd))
        if st=='bun':
            bc=V(0,.292,-.088);L.append(sculpt(ball(bc,.036),bc-.06,bc+.06,.006,400,hc,d=HAIR).bind(hd))
            for i in range(26):
                a=i*2.399;e=np.arcsin(1-2*(i+.5)/26);d=V(np.cos(a)*np.cos(e),abs(np.sin(e))*.9+.15,np.sin(a)*np.cos(e)-.35);d=norm(d);sd=norm(np.cross(d,V(0,1,.2)));l=.075+jit(.018);L.append(lock([bc+d*.018,bc+d*l*.6+sd*.012,bc+d*l+sd*(.032+jit(.012))-V(0,.022,0)],.0155,.0085,hc,tipc,8,c=bc-d*.05,start=.8,sw=.26).bind(hd))
            for s in(1,-1):
                for j in range(2): p0=onto(sk0,[(0,.165,.034-.02*j)],0,s,.008,.17)[0];L.append(lk([p0,p0+V(s*.012,-.045,.004),p0+V(s*(.002+.012*j),-.092-.014*j,.002)],.0068,.0045).bind(hd))
        else:
            wav=.018 if st=='loose' else .008;ln=.30 if st=='loose' else .27
            for lay in range(2):
                for i,a in enumerate(np.linspace(1.42,2*np.pi-1.42,12-lay)):
                    p0=scalp(a,.10,1.05);R=.108+.010*lay;dirs=V(np.sin(a),0,np.cos(a));P=[p0]
                    for q in range(1,6): t=q/5;fl=R*(1+.10*np.sin(np.pi*t))*(1-.22*t);P.append(V(dirs[0]*fl+wav*np.sin(t*8+i*1.7),.165-ln*t-.02*lay*t,-.02+dirs[2]*fl*(.86)-.024*t+wav*.7*np.cos(t*8+i*1.7)-.01))
                    soft.append(lk(P,.0245,.0125,n=16,start=.8,pw=4,c=V(0,.0,-.01)))
            for s in(1,-1):
                for j in range(3):
                    p0=V(s*.090,.115-.01*j,.024-.012*j);P=[p0]+[p0+V(s*(.014*np.sin(t*2.6)+wav*np.sin(t*7+j*2)*.8),-.23*t-.02*j*t,.018*np.sin(t*2.2)+.006*j) for t in(.25,.5,.75,1.)];soft.append(lk(P,.0115,.0075,n=16,start=.8,pw=4,c=V(0,.0,-.02)))
            if C.get('braid'):
                BP=curve([(.075,.115,-.055),(.112,.030,-.020),(.112,-.055,.052),(.090,-.150,.092),(.074,-.250,.098)],26);TT=norm(np.gradient(BP,axis=0))
                for i in range(0,24):
                    s=1 if i%2 else -1;p=BP[i];T=TT[i];o=norm(V(.55,0,.85)-T*(V(.55,0,.85)@T));sd=np.cross(T,o);w=.0215*(1-.45*i/24);L_=.030*(1-.3*i/24);soft.append(lock([p+sd*s*w*.95-T*L_*.5,p+sd*s*w*.80+T*L_*.25+o*w*.6,p-sd*s*w*.35+T*L_*1.25+o*w*.25],w*.62,w*.55,hc,tipc,7,c=p-o*.05,start=.7,pw=3.4))
                pe=BP[-1];soft.append(tube([pe+V(np.sin(a)*.0115,.004,np.cos(a)*.0115) for a in np.linspace(0,6.28,12,endpoint=False)],.0045,6,GOLD,closed=True,m=1.))
                for j in range(5): soft.append(lk([pe,pe+V((j-2)*.004,-.03,.004),pe+V((j-2)*.007,-.062-.006*(j%2),0)],.0085,.006,n=7,c=pe-V(0,0,.05)))
                for s in(1,-1):
                    P=[scalp(s*(.85+.30*j),.62-.14*j,1.07) for j in range(6)]
                    for j in range(11):
                        q=curve(P,12);p=q[j];T=norm(q[j+1]-p);o=norm(p-KC);sd=np.cross(T,o);z=1 if j%2 else -1;L.append(lock([p+sd*z*.008,p+T*.010+sd*z*.004+o*.004,p+T*.024-sd*z*.005],.0070,.0055,hc,tipc,6).bind(hd))
    # ---------------- hats and headgear ----------------
    if hat:
        _,c1,c2=hat;hero=name=='hero';Rb=.292 if hero else .262;Q=rot('x',-9 if hero else -5)@rot('z',3 if hero else -7);o=V(0,.218,-.014)
        def warp(m):
            a=np.arctan2(m.v[:,0],m.v[:,2]);q=np.hypot(m.v[:,0],m.v[:,2]);k=np.clip((q-.1)/(Rb-.1),0,1);m.v[:,1]+=k**1.6*(.034*np.sin(a)**2-.020*np.cos(a)*(np.cos(a)>0)-.010+.005*np.sin(a*3+1));m.v[:,0]*=.97;m.v[:,2]*=1.04
            top=np.clip((m.v[:,1]-.05)/.10,0,1)*(q<.13);m.v[:,1]-=top*.036*np.exp(-(m.v[:,0]/.026)**2)*np.clip(.6+m.v[:,2]*6,0,1.2);m.v[:,0]*=1-.34*top*np.clip((m.v[:,2]+.01)/.08,0,1);m.v[:,1]+=top*.012*np.clip(-m.v[:,2]/.08,0,1);m.n=normals(m.v,m.f);return m
        nn=72;top_=[(.100,.0045),(.14,.0040),(.18,.0038),(.22,.0038),(Rb-.016,.0042),(Rb-.004,.003)];un=[(Rb-.004,-.003),(Rb-.016,-.0042),(.22,-.0045),(.18,-.0045),(.14,-.0045),(.09,-.0045)]
        hx=[warp(lathe(top_[::-1],nn,c1,d=CLOTH)),warp(lathe(un[::-1],nn,C.get('under','#3a2a27'),d=CLOTH)),warp(lathe([(.1055,.0),(.106,.02),(.1035,.045),(.099,.076),(.092,.100),(.080,.117),(.060,.127),(.034,.130),(.0,.131)],nn,c1,d=CLOTH)),lathe([(.107,.004),(.1105,.006),(.1095,.036),(.106,.038)],48,c2,d=LEATHER).tf(sc=(.97,1,1.05))]
        for m_ in hx[:2]:
            q=np.hypot(m_.v[:,0],m_.v[:,2]);m_.c=np.clip(m_.c*(.72+.55*np.clip((q-.1)/(Rb-.1),0,1))[:,None],0,1)
        ed_=[(np.sin(a)*Rb,0,np.cos(a)*Rb) for a in np.linspace(0,2*np.pi,72,endpoint=False)];hx.append(warp(tube(ed_,.0052,7,C.get('brim','#6a4a3a'),closed=True,d=LEATHER)))
        for y in(.0062,.0365): hx.append(tube([(np.sin(a)*.1095*.97,y,np.cos(a)*.1095*1.05) for a in np.linspace(0,2*np.pi,48,endpoint=False)],.0021,6,GOLD,closed=True,m=1.))
        if hero:
            for a in(np.radians(58),): p=V(np.sin(a)*.1085,.021,np.cos(a)*.1165);R=rot('y',58);hx+=[box(p+R@V(x,y,.003),h,.0018,R,GOLD,m=1.) for x,y,h in((0,.0145,(.017,.0032,.003)),(0,-.0145,(.017,.0032,.003)),(.0145,0,(.0032,.0145,.003)),(-.0145,0,(.0032,.0145,.003)))]
        else:
            p=V(.095,.030,.062)
            for i in range(7): a=i/7*6.283;hx.append(ell_m(p+V(np.cos(a)*.014*.5,np.sin(a)*.020,-np.cos(a)*.014)*1.15+V(.006,0,.004),(.012,.014,.012),'#9b5fd0' if i%2 else '#b27be6',d=CLOTH))
            hx.append(ell_m(p+V(.014,0,.009),(.009,.010,.009),GOLD,m=1.));hx.append(lock([p,p+V(.030,.010,-.045),p+V(.050,-.012,-.10)],.014,.004,'#8a4fc0','#b27be6',8));hx.append(lock([p,p+V(.024,-.008,-.035),p+V(.038,-.036,-.075)],.012,.004,'#7a41b0','#a56bdc',8))
        L+=[h.tf(o,Q,(1.,1.04,1.)).bind(hd) for h in hx]
    if C['goggles']:
        y=.212;bandc='#4a2d1c';band=[(np.sin(a)*.103,y-.014*(1-np.cos(a))*.9,-.020+np.cos(a)*.126) for a in np.linspace(0,2*np.pi,40,endpoint=False)]
        for dy in(-.007,.0,.007): L.append(tube(np.array(band)+V(0,dy,0),.0062,6,bandc,closed=True,d=LEATHER).bind(hd))
        for s in(1,-1):
            Q=rot('y',s*17)@rot('x',66);c=V(s*.038,y+.014,.108);L+=[lathe([(.028,-.014),(.035,-.012),(.0365,-.002),(.034,.002),(.0365,.006),(.035,.013),(.030,.016),(.027,.012)],28,'#c98a34',m=1.).tf(c,Q).bind(hd),lathe([(.0275,.0105),(.018,.0150),(.008,.0165),(0,.0168)],24,'#1f6fc4',e=.10,m=.45).tf(c,Q).bind(hd),lock([c+Q@V(-.012,.0175,-.010),c+Q@V(-.002,.0190,-.012),c+Q@V(.010,.0175,-.008)],.0028,.0006,'#e8f8ff','#e8f8ff',5,c=c-Q@V(0,.1,0)).bind(hd)]
            for i in range(6): a=i/6*6.283;L.append(ball_m(c+Q@V(np.sin(a)*.0325,.0145,np.cos(a)*.0325),.0026,'#7a4d1c',8,m=1.).bind(hd))
        L.append(tube([(-.010,y+.016,.121),(0,y+.018,.123),(.010,y+.016,.121)],.0042,6,'#c98a34',m=1.).bind(hd))
        if C.get('bandana'):
            bn=ell(KC,KR*1.10).also(S(lambda p:-(p[:,1]-(.206-.55*np.clip(-p[:,2]+.05,0,.14))).astype(np.float32)),.008).disp(lambda p:(.0016*np.sin(p[:,2]*90+p[:,0]*50+vnoise(p,20)*3)).astype(np.float32));L.append(sculpt(bn,(-.13,.08,-.16),(.13,.32,.14),.005,1500,C['bandana'],d=CLOTH).bind(hd))
            kn=V(-.02,.115,-.142)
            for j,(dx,dy) in enumerate(((-.05,-.045),(-.075,-.015),(-.03,-.075))): L.append(lock([kn,kn+V(dx*.5,dy*.3,-.022),kn+V(dx,dy,-.030-.01*j)],.015,.005,C['bandana'],None,8,c=kn+V(0,0,.1),sw=.55).bind(hd))
    if C['flowers']:
        for i,a in enumerate(np.linspace(-2.5,2.5,21)):
            c=scalp(a,.62-.10*abs(a)/2.4,1.12)
            for q in(-.6,.6): d=V(np.cos(a)*np.sign(q),.45,-np.sin(a)*np.sign(q));L.append(lock([c-d*.004,c+d*.013+norm(c-KC)*.004,c+d*.026],.0062,.0022,'#4f8f3a','#86c558',6).bind(hd))
            if i%4==1:
                o=norm(c-KC);t=norm(np.cross(o,V(0,1,0)));w=np.cross(o,t);co=['#fff6fa','#ffd9ea','#fff1c4'][i%3]
                for q in np.linspace(0,6.283,6)[:-1]: d=t*np.cos(q)+w*np.sin(q);L.append(lock([c+o*.007,c+o*.012+d*.010,c+o*.009+d*.021],.0078,.0022,co,'#ffffff',6,c=c-o*.02,start=.5).bind(hd))
                L.append(ell_m(c+o*.012,(.0052,.0052,.0052),'#f7b52f').bind(hd))
    if C.get('earring'):
        for s in(1,-1): p=V(s*.098,.088,-.002);L+=[lathe([(0,-.014),(.0042,-.006),(.0032,.002),(0,.006)],8,C['earring'],e=.3).tf(p-V(0,.012,0)).bind(hd),ball_m(p,.0028,GOLD,8,m=1.).bind(hd)]
    for m in L: m.v=m.v*sc+H
    for m in soft: m.w=np.clip((.085-m.v[:,1])/.30,0,1)**1.25;m.v=m.v*sc+H;r.bind(m,['head','neck','chest'],2.4)
    return L+soft
