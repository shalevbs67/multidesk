"""Hero, specialists and villagers from one parametric humanoid. usage: humanoid.py name [name...]"""
import sys,os; sys.path.insert(0,os.path.dirname(__file__))
import kit
from kit import *
from face import head,lock,onto,ball_m,ell_m,SKIN,HAIR,LEATHER,GOLD
OUT=os.path.join(os.path.dirname(__file__),'../../public/assets/')
PLAID=.875
BASE=dict(h=1.,wide=1.,belly=0.,arm=1.,fem=0.,skin='#ecb084',hair='#2b1f1b',brow='#231815',iris='#5a3216',shirt='#d9ccb8',plaid=False,vest='#1f1b26',vestd=CLOTH,trouser='#2c2630',boot='#3a2319',belt='#5c3620',
  sleeve='rolled',hairstyle='short',beard=None,hat=None,mantle=None,trim=GOLD,robe=None,bracer='#4a2a1c',ears=0.,scarf=None,goggles=False,flowers=False,potions=False,smile='soft',harness=None,hood=None,sash=None,lapel=None,coat=None,ftris=9000)
CFG={
 'hero':dict(skin='#ecaa7c',plaid=True,shirt='#cdbfae',hat=('fedora','#3a2f31','#5a3624'),under='#4a3833',brim='#7a5442',beard='hero',mantle='#352c3a',potions=True,wide=1.12,arm=1.12,trouser='#352d35',hairstyle='swept',hair='#1c1412',brow='#120c0a',vest='#2f2832',iris='#5b3216',smile='grin',squint=.86,stern=True,browk=1.1,ftris=22000),
 'engineer':dict(h=.98,wide=1.46,arm=1.95,belly=.055,skin='#dd9668',hair='#4b2614',tip='#8a5230',brow='#331a0d',browk=1.35,beard='full',goggles=True,bandana='#5a3322',shirt='#cbbda6',vest='#4a2f20',vestd=LEATHER,sleeve='short',trouser='#3a2c24',harness='#6e4226',hood='#b99a72',hairstyle='swept',iris='#4a5f3a',smile='grin',stern=True,squint=.85),
 'manager':dict(h=1.,wide=1.14,arm=1.05,skin='#e6ac82',hair='#bfc3cc',tip='#ffffff',brow='#aab0ba',browk=1.4,beard='full',shirt='#d8cdbb',vest='#1b2748',robe='#1a2749',mantle='#16213f',sleeve='long',hairstyle='swept',iris='#3f7cc0',stern=True,squint=.85,sash=GOLD),
 'tailor':dict(h=.92,fem=1.,wide=.9,skin='#eaaa7c',hair='#2a1a17',tip='#6a3f2c',goggles=True,shirt='#d9cbb8',vest='#2a262f',trouser='#2b2832',sleeve='none',hairstyle='bun',iris='#2f7fd0',scarf=None,hood='#e6dac6',paintmark=True,smile='grin',earring='#3f8fe0',harness='#5b3524'),
 'researcher':dict(h=.99,fem=1.,wide=.88,skin='#f7d0b6',hair='#aba6d2',tip='#f4f0ff',brow='#8d86b4',shirt='#33235e',vest='#4a3190',robe='#4b2f93',sleeve='bell',hairstyle='long',braid=True,ears=1.,iris='#7b4ff0',trim='#e8c05a',sash='#e0a94a',coat='#231a44',earring='#7fb8ff',lip='#c86a78'),
 'tamer':dict(h=.95,fem=1.,wide=.9,skin='#f3bd92',hair='#c98a34',tip='#ffe09a',brow='#8a5a20',shirt='#e6d8bb',vest='#6a4527',vestd=LEATHER,robe='#d9c9a4',mantle='#2f6a3a',sleeve='rolled',hairstyle='loose',ears=.7,flowers=True,iris='#3f9a4a'),
 'merchant':dict(h=.99,wide=1.,skin='#d99566',hair='#241614',beard='hero',hat=('fedora','#4a2c4f','#8a4fc0'),under='#2e1c33',brim='#7d4e86',shirt='#cdbb9c',vest='#4a2c20',vestd=LEATHER,scarf='#7f45bd',coat='#4a2e28',sleeve='long',hairstyle='long',iris='#6b4a20',smile='grin',stern=False),
 'villager_a':dict(h=.97,wide=1.02,shirt='#d6dade',vest='#35607f',trouser='#4b4036',hair='#4d2c17',tip='#8a5a34',hairstyle='short',beard='short',smile='grin'),
 'villager_b':dict(h=.9,fem=1.,wide=.9,skin='#efb48c',shirt='#efe2cf',vest='#94404f',robe='#b8604f',hair='#6e3419',tip='#c4743e',hairstyle='bun',iris='#5c7f3a',smile='grin'),
}
def flame(x0,y0,ln,amp,turn,n=14):
    """2D filigree stroke: a rising S that curls at the tip."""
    out=[];x,y,a=x0,y0,turn[0]
    for i in range(n):
        u=i/(n-1);a=turn[0]+(turn[1]-turn[0])*u+amp*np.sin(u*np.pi*1.6);x+=np.cos(a)*ln/n;y+=np.sin(a)*ln/n;out.append((x,y,0))
    return out
def build(name):
    C={**BASE,**CFG[name]};W=C['wide'];fem=C['fem'];hero=name=='hero';kit.DETAIL=1. if hero else .62;AR=C['arm'];sh=.190*W*(1-.12*fem);ax=.72
    r=Rig();add=r.add
    add('root',(0,0,0));add('hips',(0,.98,0),'root',(0,1.06,0));add('spine',(0,1.08,0),'hips',(0,1.22,0));add('chest',(0,1.24,-.005),'spine',(0,1.46,-.01))
    add('neck',(0,1.52,-.015),'chest',(0,1.6,0));add('head',(0,1.6,0),'neck',(0,1.8,0))
    for s,k in((1,'L'),(-1,'R')):
        d=norm(V(s*ax,-1,0));S0=V(s*sh,1.455,-.015);E=S0+d*.28;H=E+d*.255
        add('clav'+k,(s*.04,1.46,-.01),'chest',S0);add('uarm'+k,S0,'clav'+k,E);add('farm'+k,E,'uarm'+k,H);add('hand'+k,H,'farm'+k,H+d*.07);add('fing'+k,H+d*.085,'hand'+k,H+d*.17)
        x=s*.098*(.6+.4*W)
        add('thigh'+k,(x,.93,0),'hips',(x,.5,.012));add('shin'+k,(x,.5,.012),'thigh'+k,(x,.095,-.02));add('foot'+k,(x,.095,-.02),'shin'+k,(x,.04,.12))
    P=lambda n:r.pos[r.i(n)]
    ARMS=['clavL','clavR','uarmL','uarmR','farmL','farmR'];TOR=['hips','spine','chest'];LEG=['hips','thighL','thighR','shinL','shinR']
    L=[]
    def layer(sdf,lo,hi,h,t,col,bones,p=5.,**k):
        m=sculpt(sdf,lo,hi,h,t,col,**k);r.bind(m,bones,p);L.append(m);return m
    # ---- anatomy: V-shaped heroic torso ----
    chest_w=.165*W*(1-.17*fem);waist=.116*W*(1-.20*fem)+C['belly']*.6;hipw=.130*W*(1+.10*fem)
    torso=union([ell((0,1.365,-.008),(chest_w,.145,.116*(.62+.38*W))),ell((0,1.17,0),(waist,.16,.094*(.7+.3*W)+C['belly'])),ell((0,.99,-.005),(hipw,.12,.110+C['belly']*.6)),cap((-sh*.82,1.458,-.018),(sh*.82,1.458,-.018),.066*(.6+.4*AR))],.10)
    if fem: torso=torso.u(ell((.058,1.342,.064),(.056,.054,.055)).mirror(),.05)
    else: torso=torso.u(ell((.068*W,1.40,.072*W),(.072*W,.052,.036)).mirror(),.05).u(cap((.03,1.55,-.02),(sh*.70,1.485,-.02),.036).mirror(),.05)
    af=.96 if fem else 1.;aw=AR**.62*af
    e=C['sleeve']
    def sleeves():
        l=[]
        for k in 'LR':
            a,b,c=P('uarm'+k),P('farm'+k),P('hand'+k)
            if e=='none': continue
            if e=='short': l+=[cap(a,a+(b-a)*.58,.068*aw,.071*aw),cap(a+(b-a)*.55,a+(b-a)*.66,.074*aw,.074*aw)]
            elif e=='rolled': l+=[cap(a,a+(b-a)*.5,.066*aw,.074*aw),cap(a+(b-a)*.5,b,.074*aw,.066*aw),cap(b-(b-a)*.10,b+(c-b)*.14,.070*aw,.069*aw)]
            elif e=='bell': l+=[cap(a,b,.066,.060),cap(b,c-(c-b)*.02,.060,.096)]
            else: l+=[cap(a,b,.050,.048),cap(b,c-(c-b)*.02,.050,.074)] if C['coat'] else [cap(a,b,.066*aw,.060*aw),cap(b,c-(c-b)*.02,.058*aw,.076)]
        return l
    def folds(a,f,ang=.5,seed=1):
        """Cloth creases: sharp ridges, soft valleys, flowing diagonally."""
        def g(p):
            q=p[:,1]*f+np.abs(p[:,0])*f*ang+vnoise(p,7,seed)*3.2+p[:,2]*f*.35;w=np.abs(np.sin(q*.5));return (a*(w**.55-.72)*(.35+.65*np.clip(vnoise(p,4.5,seed+1)*.9+.5,0,1))).astype(np.float32)
        return S(g)
    F=lambda s,*a,**k:s.disp(folds(*a,**k))
    # ---- shirt with bunched rolled sleeves ----
    sl=sleeves();shirt=F(union([torso.grow(.003)]+sl,.032),.0105,74,.8)
    if e=='rolled':
        for k in 'LR':
            a,b,c=P('uarm'+k),P('farm'+k),P('hand'+k);d=norm(c-b)
            for q,rr in((-.012,.071),(.012,.0725),(.034,.070)): shirt=shirt.u(ring_sdf(b+d*q,d,rr*aw-.004,.0095),.006)
    if e=='short':
        for k in 'LR': a,b=P('uarm'+k),P('farm'+k);d=norm(b-a);shirt=shirt.u(ring_sdf(a+(b-a)*.655,d,.072*aw,.0085),.006)
    if e in('bell','long'):
        for k in 'LR':
            b,c=P('farm'+k),P('hand'+k);d=norm(c-b);rr=.089 if e=='bell' else .070;shirt=shirt.cut(cap(c-d*.05,c+d*.14,.040 if e=='long' else .062,.060 if e=='long' else .092),.006)
    shirt=shirt.cut(rbox((0,1.66,0),(.078,.13,.16),.02),.01)
    if fem: shirt=shirt.cut(cap((0,1.56,.12),(0,1.44,.15),.05,.012),.012)
    if e=='none': shirt=shirt.cut(cap((sh*1.02,1.50,0),(sh*1.4,1.2,0),.085,.12).mirror(),.012)
    m=layer(shirt,(-.68,.9,-.2),(.68,1.6,.26),.0075,8500,C['shirt'],TOR+ARMS,5,d=PLAID if C['plaid'] else CLOTH);m.paint(lambda v,n,c:c*(.80+.24*np.clip(n[:,1:2]+.2,0,1)))
    # ---- skin: muscular arms, hands with real fingers ----
    skin=[]
    for s,k in((1,'L'),(-1,'R')):
        a,b,c=P('uarm'+k),P('farm'+k),P('hand'+k);d=norm(c-b);fw=V(0,0,1);up=np.cross(d,fw)*s
        big=.90 if fem else 1.10*(1+.25*(AR-1));mus=0 if fem else 1
        skin+=[cap(a,a+(b-a)*.5,.056*aw,.050*aw),cap(a+(b-a)*.45,b,.050*aw,.040*aw),cap(b,b+(c-b)*.35,.043*aw,.046*aw),cap(b+(c-b)*.35,c,.046*aw,.0275*aw**.7)]
        if mus: skin+=[ell(a+(b-a)*.50+fw*.014*AR,np.array([.043,.078,.044])*aw,np.stack([up,d,fw],1)),ell(b+(c-b)*.26+up*.008*s*0+fw*.006,np.array([.043,.075,.046])*aw,np.stack([up,d,fw],1)),ell(a+(b-a)*.05,np.array([.062,.070,.060])*aw,np.stack([up,d,fw],1))]
        pal=c+d*.046;skin+=[rbox(pal,np.array([.0165,.043,.040])*big,.015*big,np.stack([up,d,fw],1)),ell(c+d*.03+fw*.022*big-up*.006,np.array([.018,.032,.018])*big,np.stack([up,d,fw],1))]
        for i,z in enumerate((.0305,.0105,-.0100,-.0290)):
            q=c+d*(.082-.006*abs(i-1.2))*big+fw*z*big;l=(.066,.076,.070,.054)[i]*big;skin+=[chain([q-d*.01,q+d*l*.42+up*.003,q+d*l*.75-up*.002,q+d*l-up*.009],[.0118*big,.0112*big,.0098*big,.0078*big],.004)]
        q=c+d*.022+fw*.030*big;skin+=[chain([q,q+(d*.030+fw*.026)*big,q+(d*.062+fw*.032)*big-up*.004],[.0150*big,.0125*big,.0088*big],.006)]
    if e=='none' or fem: skin+=[torso.grow(-.004).also(rbox((0,1.50,0),(.24,.16,.2),.02),.01)]
    m=sculpt(union(skin,.013),(-.75,.72,-.17),(.75,1.56,.17),.0054,8500,C['skin'],d=SKIN)
    kn=[P('hand'+k)+norm(P('hand'+k)-P('farm'+k))*.083 for k in 'LR'];m.paint(lambda v,n,c:c*(1-np.outer(np.exp(-(np.minimum(*[np.linalg.norm(v-q,axis=1) for q in kn])/.03)**2),[.02,.16,.16])))
    r.bind(m,(['chest'] if e=='none' or fem else [])+['uarmL','uarmR','farmL','farmR','handL','handR','fingL','fingR'],7);L.append(m)
    # nails
    for s,k in((1,'L'),(-1,'R')):
        b,c=P('farm'+k),P('hand'+k);d=norm(c-b);fw=V(0,0,1);up=np.cross(d,fw)*s;big=.90 if fem else 1.10*(1+.25*(AR-1))
        if hero:
            for i,z in enumerate((.0305,.0105,-.0100,-.0290)): q=c+d*(.082-.006*abs(i-1.2))*big+fw*z*big;l=(.066,.076,.070,.054)[i]*big;L.append(ell_m(q+d*l*.96+up*s*0-up*.0005,(.0052,.0062,.0052),'#f0bfa0',d=SKIN).bind(r.i('fing'+k)))
    # ---- vest / bodice: tailored, creased, with real seams ----
    g0=torso.grow(.0165);v=F(g0,.0095,46,1.3,seed=2)
    for k in 'LR': v=v.cut(cap(P('uarm'+k)+V(0,.03,0),P('farm'+k),.082*aw**.5,.09*aw**.5),.010)
    neckV=union([cap((0,1.56,.12),(0,1.30 if not fem else 1.36,.17),.072,.010)],.01);v=v.cut(neckV,.010).cut(rbox((0,1.69,0),(.1,.17,.2),.02),.012).cut(rbox((0,.78,0),(.4,.14,.4),.0),.01)
    layer(v,(-.36,.90,-.22),(.36,1.56,.28),.0075,6000,C['vest'],TOR+['clavL','clavR'],5,d=C['vestd'])
    tb=lambda pts,rad,col,bones=('spine','chest','hips'),sdf=None,off=.0035,sign=1,**k:r.bind(tube(onto(sdf or g0,pts,2,sign,off),rad,6,col,**k),list(bones),4)
    dkv='#0c0a10' if C['vestd']==CLOTH else '#22130b'
    # button placket, seams, hem and stitched V edge
    L.append(tb([(.010,y,0) for y in np.linspace(.99,1.30 if not fem else 1.33,12)],.0020,dkv))
    if not C['robe'] or not fem:
        for s in(1,-1): L.append(tb([(s*(.070+.02*np.sin(u*2)),1.0+.40*u,0) for u in np.linspace(0,1,14)],.0016,dkv))
    for y in np.linspace(1.045,1.285,5 if not fem else 4): q=onto(g0,[(-.004,y,0)],off=.003)[0];L.append(lathe([(0,-.003),(.0072,-.002),(.0076,.001),(.005,.0032),(0,.0026)],12,GOLD,m=1.).tf(q,rot('x',84)).bind(r.i('spine' if y<1.2 else 'chest')))
    if fem and C['lapel']:
        for s in(1,-1):
            A=onto(g0,[(s*.020,1.30,0),(s*.060,1.40,0),(s*.092,1.485,0)],off=.006);B=onto(g0,[(s*.020,1.30,0),(s*.105,1.345,0),(s*.142,1.465,0)],off=.008);m=sheet(lambda a,b:curve(A,9)[int(round(a*8))]*(1-b)+curve(B,9)[int(round(a*8))]*b,9,3,C['lapel'],True,d=CLOTH);L.append(r.bind(m,['chest'],2))
    # ---- legs ----
    tl=[]
    for s,k in((1,'L'),(-1,'R')):
        a,b,c=P('thigh'+k),P('shin'+k),P('foot'+k);w=1. if not fem else .9
        tl+=[cap(a+V(0,-.02,0),b,.098*W**.4*w,.066*w),cap(b,c+V(0,.13,.008),.066*w,.066*w),ell(b+(c-b)*.35+V(0,0,-.012),np.array([.062,.11,.066])*w)]
    tr=F(union(tl,.03).u(ell((0,.97,-.005),(hipw+.004,.1,.115+C['belly']*.6)),.05),.0085,58,.6,seed=3).cut(rbox((0,.0,0),(.5,.24,.5),0),.01)
    layer(tr,(-.3,.2,-.2),(.3,1.08,.24),.0088,5200,C['trouser'],LEG,6,d=CLOTH)
    # ---- tall boots with cuffs, straps and buckles ----
    B=[]
    for s in(1,-1):
        x=P('footL')[0]*s
        B.append(union([cap((x,.10,-.020),(x,.33,-.006),.050,.070),ell((x,.056,.022),(.047,.046,.105)),ell((x,.052,.095),(.046,.037,.058)),ell((x,.072,-.045),(.041,.06,.043))],.045).cut(rbox((x,-.05,.0),(.2,.062,.4),0),.004).cut(rbox((x,.50,0),(.2,.12,.2),0),.008).disp(lambda p:(.0062*np.abs(np.sin(p[:,1]*52+vnoise(p,9)*2.4))*(np.abs(p[:,1]-.155)<.085)*np.clip(1-np.abs(p[:,1]-.155)/.085,0,1)).astype(np.float32)))
    layer(union(B,0),(-.27,.0,-.14),(.27,.42,.19),.0068,4600,C['boot'],['footL','footR','shinL','shinR'],6,d=LEATHER)
    for s,k in((1,'L'),(-1,'R')):
        x=P('foot'+k)[0];A=np.linspace(0,2*np.pi,28,endpoint=False);out=np.stack([x+np.sin(A)*(.050+.004*np.cos(A)),np.full(28,.012),.028+np.cos(A)*(.118+.012*(np.cos(A)>0))],1)
        L.append(tube(out,.0125,6,'#17100c',closed=True,d=LEATHER).bind(r.i('foot'+k)));L.append(lathe([(.0,-.012),(1.,-.012),(1.,.012),(0,.012)],20,'#17100c').tf((x,.012,.032),None,(.048,1,.120)).bind(r.i('foot'+k)));L.append(rbx((x,.020,-.050),(.036,.020,.030),'#17100c').bind(r.i('foot'+k)))
        cuff=lathe([(.076,-.030),(.083,-.026),(.088,.022),(.083,.030),(.074,.026)],28,C['boot'],d=LEATHER).tf((x,.372,-.006),rot('x',-3));cuff.c*=1.25;L.append(cuff.bind(r.i('shin'+k)))
        for y in(-.026,.028): L.append(tube([[x+np.sin(a)*.0865,.372+y,-.006+np.cos(a)*.0865] for a in np.linspace(0,2*np.pi,28,endpoint=False)],.0028,5,GOLD if hero or C['sash'] else '#1c110c',closed=True,m=1. if hero else 0).bind(r.i('shin'+k)))
        for yy in(.125,.255):
            rr=.060+(yy-.125)*.085;st=tube([[x+np.sin(a)*rr,yy+.004*np.sin(a),-.014+(yy-.1)*.03+np.cos(a)*(rr+.002)] for a in np.linspace(0,2*np.pi,24,endpoint=False)],.0072,6,'#22140d',closed=True,d=LEATHER);L.append(st.bind(r.i('shin'+k)));L+=buckle(V(x+s*(rr+.004),yy,.004),rot('y',s*90),.012,.013,r.i('shin'+k))
    # ---- belts ----
    def ring(y,ex,n=40,src=None):
        A=np.linspace(0,2*np.pi,n,endpoint=False);pt=[]
        for a in A:
            d=V(np.sin(a),0,np.cos(a));t=np.linspace(.04,.4,160);q=(V(0,y,0)+t[:,None]*d).astype(np.float32);dd=np.minimum(torso(q)-.0165,tr(q));i=np.argmax(dd>0);pt.append(V(0,y,0)+d*(t[i]+ex))
        return np.array(pt)
    def strap(R,hw,th,col,bone,**k):
        """Flat leather belt with raised edges."""
        n=len(R);o=norm(np.stack([R[:,0],0*R[:,0],R[:,2]],1));pr=[(-hw,0),(-hw,th),(-hw*.72,th),(-hw*.66,th*.75),(hw*.66,th*.75),(hw*.72,th),(hw,th),(hw,0)];v=np.array([R[i]+o[i]*z+V(0,y,0) for i in range(n) for y,z in pr]);q=len(pr);f=[]
        for i in range(n):
            for j in range(q-1): a=i*q+j;b=((i+1)%n)*q+j;f+=[[a,b,b+1],[a,b+1,a+1]]
        m=Mesh(v,f,None,rgb(col),d=LEATHER)
        if np.sum(m.n*np.repeat(o,q,0))<0: m=Mesh(v,np.array(f)[:,::-1],None,rgb(col),d=LEATHER)
        yy=np.tile([p[0] for p in pr],n);m.c*=np.where(np.abs(yy)>hw*.7,.72,1.)[:,None];return m.bind(r.i(bone))
    R=ring(1.0,.002);bw=.031 if not fem else .025;L.append(strap(R,bw,.008,C['belt'],'hips'));fz=R[0][2]
    for q in range(-1,2,2):
        for i in range(0,40,2):
            p=(R[i]+R[(i+1)%40])/2;o=norm(V(p[0],0,p[2]));L.append(ell_m(p+o*.0078+V(0,q*bw*.52,0),(.0022,.0022,.0022),'#d9a86a').bind(r.i('hips'))) if hero else None
    if C['sash'] and C['robe']:
        L.append(strap(ring(1.055,.004),.024,.006,C['sash'],'spine'));L[-1].m[:]=.75;q=V(0,1.03,fz+.020);L+= [lbx(q,(.030,.030,.006),rot('z',45),GOLD,m=1.).bind(r.i('hips')),lbx(q+V(0,0,.007),(.015,.015,.005),rot('z',45),'#6fc3ff',e=.4).bind(r.i('hips'))]
        for s in(-1,0,1): L.append(lathe([(0,-.030),(.006,-.008),(.0045,.006),(0,.012)],8,GOLD,m=1.).tf(q+V(s*.018,-.055-.014*(s==0),.004)).bind(r.i('hips')))
    else: L+=buckle(V(0 if not hero else -.012,1.0,fz+.013),np.eye(3),.036,.030,r.i('hips'),big=True)
    for i,cw in(((7,.9),(31,1.)) if not C['robe'] else ()):
        p=R[i];Q=rot('y',np.degrees(np.arctan2(p[0],p[2])));bl=lambda c,h,col,b=.008,**k:box(p+Q@V(*c),h,b,Q,col,**k).bind(r.i('hips'))
        L+=[bl((0,-.052,.022),(.040*cw,.046,.022),C['belt'],.012,d=LEATHER),bl((0,-.026,.030),(.043*cw,.024,.021),shade(C['belt'],1.2),.010,d=LEATHER),bl((0,-.050,.052),(.009,.012,.004),GOLD,.003,m=1.),bl((0,-.043,.046),(.0045,.030,.004),shade(C['belt'],.7),.002,d=LEATHER)]
    if C['potions']:
        for i,co,ht in((4,'#8a3dff',1.),(36,'#1f9bff',1.18)):
            o=norm(V(R[i][0],0,R[i][2]));p=R[i]+V(0,-.070,0)+o*.036
            gl=lathe([(0,-.058*ht),(.022,-.056*ht),(.0275,-.046*ht),(.0275,.006),(.022,.020),(.0125,.028),(.0125,.046)],16,co,e=.62);t=np.clip((gl.v[:,1]+.055)/.09,0,1);gl.c=np.clip(gl.c*(.55+.9*t[:,None])+np.outer(np.exp(-((t-.55)/.16)**2),[.35,.45,.5]),0,1);L.append(gl.tf(p).bind(r.i('hips')))
            for y,w in((-.052*ht,.0285),(.004,.0290),(.030,.0150)): L.append(tube([p+V(np.sin(a)*w,y,np.cos(a)*w) for a in np.linspace(0,6.2832,20,endpoint=False)],.0030,6,GOLD,closed=True,m=1.).bind(r.i('hips')))
            for a in(.6,2.7,4.8): L.append(tube([p+V(np.sin(a)*w,y,np.cos(a)*w) for y,w in((-.052*ht,.0290),(-.02,.0292),(.004,.0290),(.030,.0150))],.0018,5,GOLD,m=1.).bind(r.i('hips')))
            L+=[lathe([(.0115,.044),(.0145,.050),(.0125,.068),(0,.070)],12,'#a5713f',p).bind(r.i('hips')),tube([p+V(0,.034,0),p+V(0,.060,-.018),R[i]+V(0,.018,0)+o*.012],.0046,6,'#2a1a12',d=LEATHER).bind(r.i('hips')),ell_m(p+V(-.010,-.012,.0255),(.0035,.018,.0020),'#ffffff',e=.6).bind(r.i('hips'))]
    if hero:
        A=ring(.965,.010);A[:,1]+=.026*np.sin(np.linspace(0,2*np.pi,40,endpoint=False)+.7);L.append(strap(A,.016,.007,'#4c2b1b','hips'));q=A[2];L+=buckle(q+norm(V(q[0],0,q[2]))*.010,rot('y',np.degrees(np.arctan2(q[0],q[2]))),.018,.018,r.i('hips'))
        for (x,y0,y1) in((.030,.985,.900),): L.append(r.bind(tube(onto(tr,[(x,y0,0),(x+.004,(y0+y1)/2,0),(x+.006,y1,0)],off=.012),.0085,6,'#5c3620',d=LEATHER),['hips'],2));q=L[-1].v.mean(0);L.append(lathe([(0,-.030),(.010,-.020),(.012,0),(.008,.012),(0,.014)],8,GOLD,m=1.).tf(onto(tr,[(x+.007,y1-.012,0)],off=.016)[0]).bind(r.i('hips')))
    if C['harness']:
        hc=C['harness']
        for s in((1,-1) if not fem else (1,)):
            for sg in(1,-1):
                pts=[(s*(.125*W-.15*W*u*(1 if sg>0 else 1)),1.475-.43*u,0) for u in np.linspace(0,1,16)];Q_=onto(g0,pts,2,sg,.004)
                L.append(r.bind(flat(Q_,.0165 if not fem else .012,.005,hc,LEATHER),TOR,4))
        if not fem:
            q=onto(g0,[(0,1.300,0)],off=.012)[0];L+= [lathe([(.022,-.005),(.034,-.004),(.035,.003),(.030,.006),(.024,.004)],24,GOLD,m=1.).tf(q,rot('x',88)).bind(r.i('chest')),lathe([(0,.006),(.012,.005),(.022,0)][::-1],18,'#19a79a',e=.35).tf(q,rot('x',88)).bind(r.i('chest'))]
            for s in(1,-1): q=onto(g0,[(s*.10*W,1.425,0)],off=.012)[0];L+=buckle(q,rot('z',s*-20),.024,.018,r.i('chest'))
        else: q=onto(g0,[(.045,1.245,0)],off=.009)[0];L+=buckle(q,rot('z',-20),.014,.014,r.i('chest'))
    # ---- bracers / cuffs ----
    for s,k in((1,'L'),(-1,'R')):
        b,c=P('farm'+k),P('hand'+k);d=norm(c-b);Q=np.stack([np.cross(d,V(0,0,1)),d,V(0,0,1)],1)
        if np.linalg.det(Q)<0: Q[:,0]*=-1
        gold=hero or name in('manager','tamer','engineer')
        if e in('rolled','short','none') and C['bracer']:
            f0,f1=(.60,.955) if hero else ((.40,.96) if not fem else (.36,.96));a0=b+(c-b)*f0;ln=.255*(f1-f0);r0=.0455*aw+(.0045 if f0<.5 else -.003);r1=.0325*aw**.75+.0045;n=20
            pr=[(r0-.006,0),(r0+.002,0),(r0+.003,.006),(r0,.012),(r1,ln-.012),(r1+.003,ln-.006),(r1+.002,ln),(r1-.006,ln)];m=lathe(pr,n,C['bracer'],d=LEATHER);L.append(m.tf(a0,Q).bind(r.i('farm'+k)))
            for t in(.009,ln-.009): rr=r0+(r1-r0)*t/ln+.002;L.append(tube([a0+d*t+Q@V(np.sin(a)*rr,0,np.cos(a)*rr) for a in np.linspace(0,2*np.pi,24,endpoint=False)],.0030,6,GOLD if gold else '#1c110c',closed=True,m=1. if gold else 0).bind(r.i('farm'+k)))
            if f0<.5:
                for t in(.33,.66): rr=r0+(r1-r0)*t+.002;m=lathe([(rr-.002,-.009),(rr+.004,-.008),(rr+.0035,.008),(rr-.003,.009)],20,shade(C['bracer'],.7),d=LEATHER);L.append(m.tf(a0+d*ln*t,Q).bind(r.i('farm'+k)));L+=buckle(a0+d*ln*t+V(0,0,rr+.004),Q,.011,.010,r.i('farm'+k))
            else: rr=(r0+r1)/2+.002;L+=buckle(a0+d*ln*.5+V(0,0,rr+.002),Q,.010,.011,r.i('farm'+k))
        if e in('long','bell'):
            rr=.078 if e=='long' else .0945;rr=rr if e=='bell' else .077;q=c-d*(.006 if e=='long' else .0);prof=[(rr-.004,-.028),(rr+.003,-.026),(rr+.0045,.0),(rr,.006),(rr-.008,.004)];L.append(lathe(prof,28,GOLD if e=='bell' else '#c9a45a',m=.55,d=CLOTH).tf(q,Q).bind(r.i('farm'+k)))
        if e=='none':
            a=P('uarm'+k);b2=P('farm'+k);d2=norm(b2-a);Q2=np.stack([np.cross(d2,V(0,0,1)),d2,V(0,0,1)],1);Q2[:,0]*=np.sign(np.linalg.det(Q2));rr=.0515*aw;L.append(lathe([(rr-.004,-.011),(rr+.004,-.010),(rr+.004,.010),(rr-.004,.011)],20,C['bracer'],d=LEATHER).tf(a+(b2-a)*.62,Q2).bind(r.i('uarm'+k)));L+=buckle(a+(b2-a)*.62+V(0,0,rr+.004),Q2,.010,.010,r.i('uarm'+k))
    # ---- robe / skirt with gold borders ----
    if C['robe']:
        nf=11
        def rob(u,v,ex=0.):
            a=u*2*np.pi;y=1.0-.875*v;f=1+(.075*np.sin(a*nf+v*1.2)+.03*np.sin(a*5+1))*v**.8;k=np.clip(1-abs((a+np.pi)%(2*np.pi)-np.pi)/.16,0,1)*.10*v
            rx=(hipw+.018+ex+.135*v**.85)*f*(1-k);rz=(.122+ex+C['belly']*.6+.155*v**.85)*f*(1-k);return [np.sin(a)*rx,y+.010*np.sin(a*nf)*v,np.cos(a)*rz-.005]
        m=sheet(rob,111,22,C['robe'],True,d=CLOTH);uv=np.vstack([m.uv]*2);sha=(.66+.42*(np.sin(uv[:,0]*2*np.pi*nf+uv[:,1]*1.2)*.5+.5))*(1.10-.34*uv[:,1]);m.c=np.clip(m.c*sha[:,None],0,1);r.bind(m,LEG,3);L.append(m)
        def band(v0,v1,ex,col=C['trim'],me=.7):
            m=sheet(lambda u,v:rob(u,v0+(v1-v0)*v,ex),111,3,col,True,d=CLOTH,m=me);r.bind(m,LEG,3);return m
        L.append(band(.945,.985,.004));L.append(band(.905,.918,.004))
        for s in(1,-1):
            q=[rob((s*(.012+.030*v**1.5))%1.,v,.0055) for v in np.linspace(0,.94,24)];L.append(r.bind(tube(q,.0050,6,C['trim'],m=.9),LEG,3))
        if C['coat'] or name=='manager':
            cc=C['coat'] or shade(C['robe'],.8)
            def cot(u,v): return rob(.085+.83*u,v*.965,.020+.022*v)
            m=sheet(cot,91,20,cc,True,d=CLOTH);uv=np.vstack([m.uv]*2);m.c=np.clip(m.c*((.66+.45*(np.sin((.085+.83*uv[:,0])*2*np.pi*nf+uv[:,1]*1.2)*.5+.5))*(1.12-.3*uv[:,1]))[:,None],0,1);r.bind(m,LEG,3);L.append(m)
            for u0 in(.0,1.): L.append(r.bind(flat(np.array([cot(u0,v) for v in np.linspace(0,1,26)]),.011,.004,C['trim'],CLOTH,me=.8,up=norm(np.array([cot(u0,v) for v in np.linspace(0,1,26)])*V(1,0,1))),LEG,3))
            m=sheet(lambda u,v:[a+b for a,b in zip(cot(u,.955+.045*v),(0,0,0))],91,2,C['trim'],True,m=.7);m.v+=norm(m.v*V(1,0,1))*.003;r.bind(m,LEG,3);L.append(m)
    elif C['coat']:
        cot=lambda u,v:[np.sin((.10+.80*u)*2*np.pi)*(hipw+.030+.085*v)*(1+.05*v*np.sin(u*40)),1.02-.52*v,np.cos((.10+.80*u)*2*np.pi)*(.125+.085*v)*(1+.05*v*np.sin(u*40))-.006];m=sheet(cot,61,14,C['coat'],True,d=CLOTH);r.bind(m,LEG,3);L.append(m)
        for u0 in(0,1.): q=np.array([cot(u0,v) for v in np.linspace(0,1,16)]);L.append(r.bind(flat(q,.010,.004,shade(C['coat'],1.8),CLOTH,up=norm(q*V(1,0,1))),LEG,3))
    if C['coat']:
        co=torso.grow(.027).disp(folds(.007,52,.9,seed=4)).cut(cap((0,1.50,.14),(0,.90,.17),.070,.085),.012).cut(rbox((0,1.70,0),(.095,.17,.2),.02),.012).cut(rbox((0,.80,0),(.4,.17,.4),0),.01)
        for k in 'LR': co=co.cut(cap(P('uarm'+k)+V(0,.03,0),P('farm'+k),.086*aw**.5,.09),.010) if e=='bell' else co
        if e=='long': co=co.u(union([cap(P('uarm'+k),P('farm'+k),.083*aw,.078*aw) for k in 'LR']+[cap(P('farm'+k),P('farm'+k)+(P('hand'+k)-P('farm'+k))*.70,.076*aw,.084*aw) for k in 'LR'],0).disp(folds(.009,70,.8)),.03).cut(union([cap(P('farm'+k)+(P('hand'+k)-P('farm'+k))*.72,P('hand'+k),.066*aw,.10*aw) for k in 'LR'],0),.006).cut(cap((0,1.50,.14),(0,.90,.17),.070,.085),.012)
        elif e!='bell': co=co.u(union([cap(P('uarm'+k),P('farm'+k)-(P('farm'+k)-P('uarm'+k))*.2,.079*aw,.080*aw) for k in 'LR'],0).disp(folds(.009,70,.8)),.03).cut(union([cap(P('farm'+k)-(P('farm'+k)-P('uarm'+k))*.18,P('hand'+k),.070*aw,.09*aw) for k in 'LR'],0),.006).cut(cap((0,1.50,.14),(0,.90,.17),.070,.085),.012)
        layer(co,(-.62,.92,-.24),(.62,1.56,.28),.0085,5200,C['coat'],TOR+ARMS,4,d=CLOTH)
        for s in(1,-1): q=onto(torso.grow(.030),[(s*(.050+.036*min(u*4,1)),1.505-.505*u,0) for u in np.linspace(0,1,16)],off=.003);L.append(r.bind(flat(q,.009,.004,C['trim'] if C['robe'] else '#8a5a3a',CLOTH,me=.8 if C['robe'] else 0),TOR,4))
    # ---- neck + head ----
    nw=.061 if not fem else .042;nk=sculpt(union([cap((0,1.44,-.028),(0,1.66,-.006),nw*W**.7,nw*.93*W**.6),cap((.018,1.60,.016),(.012,1.485,.040),.012).mirror()],.03),(-.14,1.36,-.13),(.14,1.74,.13),.008,900,C['skin'],d=SKIN);nk.paint(lambda v,n,c:c*(1-np.outer(np.clip((v[:,1]-1.545)/.07,0,1),[.28,.42,.40])));r.bind(nk,['neck','head','chest'],4);L.append(nk)
    L+=head(C,r,name)
    # ---- hood / mantle, tall collar, filigree, brooch ----
    if C['hood'] and not C['mantle']:
        def hd_(u,v): a=(u-.5)*2*np.pi*.93+np.pi;q=(.100+.085*np.sin(np.pi*v)*.6+.075*v)*(1-.16*fem);return [np.sin(a)*q*W*.98,1.555-.115*v-.05*np.cos(a)*(-1)*(1-v)*.6+.018*np.sin(a*5+v*3)*np.sin(np.pi*v)+(.045*np.sin(np.pi*v)*(np.cos(a)<0)),np.cos(a)*q*.92-.012+(.02 if np.cos(a)>0 else -.030*np.sin(np.pi*v))]
        m=sheet(hd_,61,9,C['hood'],True,d=CLOTH);m.c*=(.78+.35*np.sin(np.pi*np.vstack([m.uv]*2)[:,1:2]));L.append(r.bind(m,['chest','clavL','clavR'],2));e_=np.array([hd_(u,1.) for u in np.linspace(0,1,50)]);L.append(r.bind(tube(e_,.0065,6,shade(C['hood'],.62),d=CLOTH),['chest','clavL','clavR'],2))
    if C['mantle']:
        A2=lambda k,f:P('uarm'+k)+(P('farm'+k)-P('uarm'+k))*f
        shs=union([torso.grow(.030),cap(P('uarmL'),A2('L',.46),.090*aw**.6,.092*aw**.6),cap(P('uarmR'),A2('R',.46),.090*aw**.6,.092*aw**.6)],.075);shd=shs.disp(folds(.017,34,1.9,seed=5))
        hem=S(lambda p:p[:,1]-(1.322+.012*np.sin(np.arctan2(p[:,0],p[:,2])*9)-.30*np.clip(p[:,2],0,.2)+.10*np.abs(p[:,0]))).mirror()
        mt=shd.cut(rbox((0,1.7,0),(.088,.165,.115),.05),.02).cut(hem,.008).cut(cap((0,1.475,.17),(0,1.1,.26),.012,.19),.010)
        m=layer(mt,(-.40,1.18,-.25),(.40,1.62,.30),.0082,6500,C['mantle'],['chest','clavL','clavR','uarmL','uarmR'],3,d=CLOTH);m.paint(lambda v,n,c:c*(.85+.45*np.clip(n[:,1:2],0,1)))
        gl=.34 if hero else .12;MB=['chest','clavL','clavR','uarmL','uarmR']
        # front opening edge and hem piping
        for s in(1,-1):
            pts=[(s*(.016+.012*u+.150*u**2.2),1.492-.180*u,0) for u in np.linspace(0,1,20)];q=onto(shs,pts,off=.006,reach=.40);L.append(r.bind(tube(q,.0052,6,C['trim'],m=.8,e=gl),MB,3))
            def surf(pts,sg=1,wd=.0052,ee=gl):
                q=onto(shs,[(s*x,y,0) for x,y,_ in pts],2,sg,.0065,.34);n=len(q);w=wd*np.sin(np.linspace(.35,np.pi-.10,n))**.8+.0008;t=tube(q,w,6,C['trim'],m=.45,e=ee);return r.bind(t,MB,3)
            FL=[flame(.060,1.452,.20,.75,(-.55,-.10)),flame(.075,1.420,.15,-.9,(-.95,.35)),flame(.120,1.440,.12,1.1,(-.10,-1.3)),flame(.165,1.425,.10,-1.0,(-.9,.5))] if hero else [flame(.060,1.450,.19,.6,(-.55,-.2)),flame(.080,1.415,.12,-.8,(-.95,.2))]
            for f in FL: L.append(surf(f))
            if hero:
                for f in(flame(.020,1.50,.20,.8,(-.35,-.55)),flame(.060,1.455,.17,-.8,(-.95,.0)),flame(.020,1.44,.15,.9,(-1.1,-.3))): L.append(surf(f,-1))
        hemr=[]
        for a in np.linspace(.42,2*np.pi-.42,90):
            # follow the hem: solve hem height along each azimuth on the smooth shell
            d=V(np.sin(a),0,np.cos(a));t=np.linspace(.46,.05,300);y=1.33
            for _ in range(4):
                q=(d*t[:,None]+V(0,y,0)).astype(np.float32);dd=shs(q);i=int(np.argmax(dd<0));p=q[i];y=1.322+.012*np.sin(np.arctan2(abs(p[0]),p[2])*9)-.30*np.clip(p[2],0,.2)+.10*abs(p[0])
            hemr.append(d*(t[i]+.004)+V(0,y+.004,0))
        L.append(r.bind(tube(hemr,.0050,6,C['trim'],m=.8,e=gl),MB,3))
        def col(u,v): a=(u-.5)*2*np.pi*.80+np.pi;R0=.094+.052*v**1.2;return [np.sin(a)*R0*1.06*W**.5,1.500+.125*v-.035*np.cos(a)*(1-v)-.050*(abs(u-.5)*2)**4*v,np.cos(a)*R0*.95-.014+.012*(abs(u-.5)*2)**3*v]
        m=sheet(col,48,8,C['mantle'],True,d=CLOTH);o=norm(m.v-V(0,1.55,-.01));m.v+=np.where((np.sum(m.n*o,1)>0)[:,None],o*.004,0);r.bind(m,['chest','neck'],2);L.append(m);ed=np.array([col(u,v) for u,v in [(0,x) for x in np.linspace(0,1,8)]+[(x,1.) for x in np.linspace(.02,.98,44)]+[(1,x) for x in np.linspace(1,0,8)]]);L.append(r.bind(tube(ed,.0048,6,C['trim'],m=1.,e=gl*.6),['chest','neck'],2))
        q=onto(shs,[(0,1.462,0)],off=.016)[0];cj=r.i('chest');Q=rot('x',-14)
        L+=[x.tf(q,Q).bind(cj) for x in brooch(1.15 if hero else .85,'#2f8cff' if hero else '#58c0ff')]
        for s in(1,-1):
            a=onto(shs,[(s*.060,1.478,0)],off=.010)[0];L+=[ball_m(a,.0125,GOLD,14,(1,1,.55),m=1.).bind(cj),ball_m(a+V(0,0,.006),.0055,'#2f8cff',10,(1,1,.6),e=.5).bind(cj)]
            for dy in(0,-.012): L.append(tube([a+V(0,0,.004),(a+q)/2+V(0,-.012+dy,.010),q+V(s*.022,.002+dy*.4,.004)],.0030,6,GOLD,m=1.).bind(cj))
    if C['scarf']:
        for q in range(4): L.append(r.bind(tube([[np.sin(a)*(.098+.014*np.sin(3*a+q*1.7))*W**.5,1.492+q*.020+.014*np.sin(2*a+q*1.3)-.018*np.cos(a),np.cos(a)*(.092+.012*np.sin(q*2+a))-.012] for a in np.linspace(0,2*np.pi,34,endpoint=False)],.0215-.0018*q,8,shade(C['scarf'],.85+.12*(q%2)),closed=True,d=CLOTH),['chest','neck'],2))
        for s,l in((1,.30),(-1,.20)): q=onto(g0,[(s*.020,1.485,0),(s*.045,1.40,0),(s*(.052+.01*s),1.485-l*.7,0),(s*.044,1.485-l,0)],off=.030);L.append(r.bind(lock(q,.034,.012,C['scarf'],shade(C['scarf'],1.35),14,c=V(0,1.3,0),start=.7,pw=9),TOR,3));L[-1].d[:]=CLOTH
    M=join(L);bake_ao(M,110,.26,.80)
    if C['h']!=1: M.v*=C['h'];r.pos=[p*C['h'] for p in r.pos]
    write_glb(OUT+name+'.glb',{name+'_body':M},r)
def shade(c,k): return np.clip(rgb(c)*k,0,1) if isinstance(c,str) else np.clip(c*k,0,1)
def lbx(c,h,R,col,**k): return box(c,h,min(h)*.45,R,col,**k)
def rbx(c,h,col): return box(c,h,.008,None,col,d=LEATHER)
def ring_sdf(c,ax,R,rr):
    c=np.asarray(c,np.float32);ax=np.asarray(ax,np.float32)
    def f(p): q=p-c;h=q@ax;rad=np.sqrt(np.maximum(np.sum(q*q,1)-h*h,0));return np.sqrt((rad-R)**2+h*h)-rr
    return S(f)
def buckle(c,R,w,h,j,big=False):
    t=.0042 if big else .0028;z=V(0,0,1);o=[]
    for q,hh in(((0,h,0),(w+t,t,t)),((0,-h,0),(w+t,t,t)),((w,0,0),(t,h,t)),((-w,0,0),(t,h,t)),((w*.30,0,.003),(w*.70,t*.7,t*.8))): o.append(box(np.asarray(c)+R@V(*q),hh,t*.6,R,GOLD,m=1.).bind(j))
    if big: o+=[ball_m(np.asarray(c)+R@V(x*w,y*h,.004),.0042,'#ffd98a',8,m=1.).bind(j) for x in(-1,1) for y in(-1,1)]
    return o
def flat(P,hw,th,col,d,me=0.,up=None):
    """Flat ribbon that lies on the body, width across the path."""
    P=np.asarray(P,float);T=norm(np.gradient(P,axis=0));O=norm(P*V(1,0,1)) if up is None else up;O=norm(O-T*np.sum(O*T,1)[:,None]);Sd=np.cross(T,O);n=len(P);pr=[(-1,0),(-.9,1),(.9,1),(1,0),(0,-.4)];v=np.concatenate([P+Sd*x*hw+O*z*th for x,z in pr]);F=[]
    for j in range(5):
        k=(j+1)%5
        for i in range(n-1): a,b,c,e=j*n+i,k*n+i,k*n+i+1,j*n+i+1;F+=[[a,b,c],[a,c,e]]
    m=Mesh(v,F,None,rgb(col) if isinstance(col,str) else col,d=d,m=me)
    if np.sum(m.n[n:3*n]*np.vstack([O,O]))<0: m=Mesh(v,np.array(F)[:,::-1],None,rgb(col) if isinstance(col,str) else col,d=d,m=me)
    return m
def brooch(k,gemc):
    """Oval gold clasp: rim, interlaced spiral crest, blue drop."""
    o=[];E=lambda a,rx,ry,z:V(np.sin(a)*rx*k,np.cos(a)*ry*k,z*k);A=np.linspace(0,2*np.pi,32,endpoint=False)
    o.append(tube([E(a,.0245,.030,.004) for a in A],.0046*k,8,GOLD,closed=True,m=1.));o.append(tube([E(a,.0185,.0235,.006) for a in A],.0018*k,6,'#ffdf8f',closed=True,m=1.));o.append(ball_m((0,0,0),.024*k,'#6a3f12',20,(1,1.22,.28),m=1.))
    for s in(1,-1): t=np.linspace(0,1,18);o.append(tube([V(s*np.sin(u*5.2)*.0135*(1-u*.75),(.017-.030*u),.009)*k for u in t],(.0030*np.sin(np.pi*(.15+.8*t))+.0006)*k,6,'#ffd36a',m=1.))
    o.append(ball_m((0,0,.009*k),.0050*k,gemc,12,(1,1.3,.8),e=.6));o.append(gem(.030*k,.0085*k,6,gemc,.5,e=.55).tf((0,-.033*k,.002*k),rot('z',180)));return o
if __name__=='__main__':
    for n in sys.argv[1:] or CFG: build(n)
