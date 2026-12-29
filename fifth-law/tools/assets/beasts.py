"""Four-legged animals from one builder: horse, stag, wolf and rabbit, otter, beaver and the great wanderer. Every one shares joint names, so one motion system drives them all.
usage: beasts.py [horse|stag|wolf|rabbit|otter|beaver|giant]"""
import sys,os; sys.path.insert(0,os.path.dirname(__file__))
from kit import *
OUT=os.path.join(os.path.dirname(__file__),'../../public/assets/')
SM,HAIR,LEA,CLO=.125,.375,.625,.8;GOLD='#e0ae4a'
def lockk(pts,w,th,c0,c1,c,n=9,start=.8,pw=3.,d=HAIR):
    P=curve(pts,n);T=norm(np.gradient(P,axis=0));O=norm(P-c);O=norm(O-T*np.sum(O*T,1)[:,None]);Sd=np.cross(T,O);u=np.linspace(0,1,n);f=(start+(1-start)*np.sin(np.pi*np.minimum(u*1.4,.5)))*(1-u**pw)+.01
    R=[(-1,0),(-.6,.62),(0,.95),(.6,.62),(1,0),(0,-.55)];v=np.concatenate([P+Sd*(x*w*f)[:,None]+O*(z*th*f**.8)[:,None] for x,z in R]);F=[]
    for j in range(6):
        k=(j+1)%6
        for i in range(n-1): a,b,q,e=j*n+i,k*n+i,k*n+i+1,j*n+i+1;F+=[[a,b,q],[a,q,e]]
    F=np.array(F);M=Mesh(v,F)
    if np.sum(M.n*np.concatenate([Sd*x+O*z for x,z in R]))<0: M=Mesh(v,F[:,::-1])
    U=np.tile(u,6)[:,None];sh=np.repeat([.74,.95,1.15,.95,.74,.5],n)[:,None];M.c=np.clip((rgb(c0)*(1-U**1.4)+rgb(c1)*U**1.4)*sh,0,1);M.d[:]=d;return M
def orb(c,r,col,n=14,**k):
    t=np.linspace(-np.pi/2,np.pi/2,9);return lathe([(max(np.cos(a),0),np.sin(a)) for a in t],n,col,**k).tf(c,None,V(*r))
def relax(m,nb,it=10,k=.6):
    """smooth skin weights over the surface so no fold can open"""
    from scipy.sparse import coo_matrix,diags
    n=len(m.v);_,inv=np.unique(np.round(m.v,5),axis=0,return_inverse=True);inv=inv.ravel();N=inv.max()+1;W=np.zeros((n,nb))
    for c in range(4): W[np.arange(n),m.j[:,c]]+=m.wt[:,c]
    U=np.zeros((N,nb));U[inv]=W;f=inv[m.f];e=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);e=np.vstack([e,e[:,::-1]]);A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(N,N)).tocsr();A=diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
    for _ in range(it): U=U*(1-k)+(A@U)*k
    W=U[inv];o=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,o,1);w/=w.sum(1,keepdims=True);m.j,m.wt=o,w;return m
KIND=dict(
 # y: withers, hip and belly heights; z runs forward. fore/hind: shoulder/hip, elbow/stifle, knee/hock, fetlock, toe
 horse=dict(coat='#8f6244',belly='#d9b896',dark='#4a2a1c',mane='#f3e3c2',mane2='#c99a5c',eye='#3a2114',
  spine=[(0,1.42,-.66),(0,1.40,-.40),(0,1.36,0),(0,1.40,.36),(0,1.47,.56)],
  body=[((0,1.20,-.60),.285),((0,1.12,-.30),.300),((0,1.09,.05),.305),((0,1.13,.38),.290),((0,1.20,.58),.215)],
  neck=[((0,1.24,.54),.215),((0,1.50,.74),.160),((0,1.76,.90),.120),((0,1.90,.98),.105)],
  head=(0,1.90,.98),muz=(0,1.545,1.375),hr=(.112,.056),jaw=.098,
  fore=[(.155,1.12,.48),(.165,.86,.44),(.160,.50,.47),(.160,.155,.45),(.160,.0,.51)],fr=[.120,.072,.050,.037,.052],
  hind=[(.150,1.20,-.60),(.175,.90,-.47),(.165,.555,-.72),(.160,.165,-.66),(.160,.0,-.60)],hrd=[.175,.105,.058,.040,.054],
  tail=(0,1.34,-.90),ear=(.062,2.02,.945),earL=.125,tris=(6500,3600)),
 stag=dict(coat='#8f6a50',belly='#efdcc0',dark='#5b3722',mane='#e9cfa2',mane2='#b07a48',eye='#22140e',
  spine=[(0,1.12,-.50),(0,1.10,-.30),(0,1.08,0),(0,1.12,.26),(0,1.18,.42)],
  body=[((0,.97,-.44),.195),((0,.92,-.20),.200),((0,.90,.06),.205),((0,.94,.30),.200),((0,1.00,.42),.150)],
  neck=[((0,1.02,.42),.150),((0,1.24,.56),.108),((0,1.48,.66),.080),((0,1.58,.70),.074)],
  head=(0,1.58,.70),muz=(0,1.445,.945),hr=(.092,.042),jaw=.066,
  fore=[(.105,.92,.36),(.110,.72,.33),(.105,.42,.355),(.105,.125,.34),(.105,.0,.38)],fr=[.080,.046,.030,.022,.030],
  hind=[(.100,.98,-.44),(.115,.74,-.34),(.108,.46,-.54),(.105,.135,-.49),(.105,.0,-.45)],hrd=[.120,.070,.036,.024,.031],
  tail=(0,1.08,-.62),ear=(.076,1.650,.655),earL=.165,tris=(5200,3200)),
 wolf=dict(coat='#747d92',belly='#eef1f8',dark='#454e63',mane='#a9b6cd',mane2='#eef3ff',eye='#ffc861',
  spine=[(0,.80,-.42),(0,.79,-.24),(0,.78,0),(0,.82,.22),(0,.85,.36)],
  body=[((0,.68,-.38),.150),((0,.64,-.18),.155),((0,.61,.06),.185),((0,.64,.26),.200),((0,.69,.36),.170)],
  neck=[((0,.73,.34),.175),((0,.85,.46),.155),((0,.93,.55),.128)],
  head=(0,.95,.60),muz=(0,.895,.835),hr=(.118,.040),jaw=.060,
  fore=[(.092,.62,.30),(.096,.45,.25),(.094,.27,.275),(.094,.075,.265),(.094,.0,.32)],fr=[.076,.045,.033,.028,.038],
  hind=[(.086,.66,-.36),(.100,.46,-.26),(.094,.27,-.45),(.094,.075,-.41),(.094,.0,-.35)],hrd=[.105,.062,.034,.027,.038],
  tail=(0,.76,-.52),ear=(.066,1.040,.565),earL=.145,tris=(4600,3200)),
 rabbit=dict(coat='#d2b48c',belly='#fff7e6',dark='#8b6a48',mane='#e6cfa8',mane2='#fff7e6',eye='#2a1810',
  spine=[(0,.235,-.13),(0,.245,-.06),(0,.225,.02),(0,.21,.08),(0,.215,.11)],
  body=[((0,.140,-.10),.098),((0,.140,-.04),.095),((0,.130,.04),.078),((0,.135,.09),.066)],
  neck=[((0,.155,.10),.060),((0,.205,.145),.050)],
  head=(0,.225,.160),muz=(0,.210,.212),hr=(.060,.040),jaw=.030,
  fore=[(.038,.115,.09),(.040,.080,.080),(.038,.048,.095),(.038,.018,.090),(.038,.0,.115)],fr=[.026,.019,.015,.014,.018],
  hind=[(.052,.135,-.09),(.066,.085,-.025),(.060,.045,-.110),(.060,.018,-.080),(.060,.0,-.015)],hrd=[.066,.046,.020,.018,.022],
  tail=(0,.150,-.205),ear=(.026,.275,.140),earL=.150,tris=(2400,2000)),
 otter=dict(coat='#6b4f3e',belly='#f0dcc0',dark='#4a2f20',mane='#8a6244',mane2='#f0dcc0',eye='#1a0f0a',
  spine=[(0,.30,-.24),(0,.31,-.12),(0,.29,.02),(0,.29,.14),(0,.30,.21)],
  body=[((0,.190,-.215),.092),((0,.195,-.10),.100),((0,.185,.03),.090),((0,.190,.14),.088),((0,.205,.20),.076)],
  neck=[((0,.225,.21),.074),((0,.275,.275),.066)],
  head=(0,.300,.325),muz=(0,.278,.408),hr=(.070,.042),jaw=.032,
  fore=[(.056,.165,.165),(.064,.115,.150),(.060,.065,.170),(.060,.024,.160),(.060,.0,.195)],fr=[.040,.031,.024,.021,.027],
  hind=[(.058,.170,-.195),(.072,.110,-.130),(.066,.062,-.205),(.066,.022,-.180),(.066,.0,-.125)],hrd=[.060,.044,.027,.023,.034],
  tail=(0,.185,-.285),tlen=.50,tdir=(.18,1.),ear=(.056,.345,.300),earL=.032,tris=(3000,2400)),
 beaver=dict(coat='#765540',belly='#b99470',dark='#3a2418',mane='#a06c40',mane2='#d8ab74',eye='#160c08',
  spine=[(0,.36,-.22),(0,.40,-.12),(0,.38,.02),(0,.34,.13),(0,.33,.20)],
  body=[((0,.195,-.17),.150),((0,.215,-.07),.160),((0,.200,.05),.138),((0,.190,.14),.112),((0,.205,.19),.092)],
  neck=[((0,.225,.19),.092),((0,.262,.255),.084)],
  head=(0,.285,.300),muz=(0,.262,.395),hr=(.084,.050),jaw=.040,
  fore=[(.070,.165,.150),(.080,.112,.135),(.074,.062,.155),(.074,.023,.145),(.074,.0,.180)],fr=[.044,.034,.026,.022,.028],
  hind=[(.080,.175,-.150),(.100,.110,-.080),(.092,.060,-.155),(.092,.024,-.130),(.092,.0,-.060)],hrd=[.082,.056,.032,.027,.042],
  tail=(0,.120,-.285),tlen=.36,tdir=(.16,1.),ear=(.066,.345,.270),earL=.036,tris=(3200,2600)),
 giant=dict(coat='#66493c',belly='#96705a',dark='#3b2119',mane='#96603c',mane2='#e0ae72',eye='#1c0f0a',
  spine=[(0,2.02,-1.02),(0,2.10,-.62),(0,2.30,-.05),(0,2.62,.52),(0,2.46,.92)],
  body=[((0,1.52,-.92),.46),((0,1.46,-.48),.56),((0,1.50,.02),.66),((0,1.72,.52),.72),((0,1.74,.90),.52)],
  neck=[((0,1.86,.84),.50),((0,1.92,1.16),.38),((0,1.94,1.38),.32)],
  head=(0,1.92,1.46),muz=(0,1.42,2.00),hr=(.255,.145),jaw=.20,
  fore=[(.36,1.36,.66),(.37,1.00,.58),(.36,.58,.63),(.36,.19,.60),(.36,.0,.68)],fr=[.27,.185,.135,.115,.150],
  hind=[(.32,1.42,-.86),(.36,1.02,-.64),(.34,.64,-.96),(.33,.20,-.88),(.33,.0,-.80)],hrd=[.33,.215,.130,.110,.145],
  tail=(0,1.80,-1.36),tlen=.85,ear=(.215,2.06,1.36),earL=.24,tris=(6000,3400)),
 # Verdania: gentle giants of the forest. Neck, back and tail carry what grows on them.
 longneck=dict(coat='#3f9a86',belly='#f1e2a6',dark='#2a6b8c',mane='#ff9a5c',mane2='#ffd873',eye='#2a1408',
  spine=[(0,2.16,-1.10),(0,2.34,-.62),(0,2.40,-.05),(0,2.38,.46),(0,2.42,.86)],
  body=[((0,1.62,-.98),.50),((0,1.60,-.50),.66),((0,1.62,.02),.70),((0,1.74,.50),.62),((0,1.88,.86),.46)],
  neck=[((0,2.00,.84),.42),((0,2.60,1.34),.30),((0,3.34,1.72),.225),((0,4.02,1.98),.185)],
  head=(0,4.10,2.06),muz=(0,3.93,2.52),hr=(.200,.120),jaw=.12,
  fore=[(.40,1.50,.62),(.42,1.06,.56),(.41,.58,.62),(.41,.17,.60),(.41,.0,.68)],fr=[.29,.205,.165,.150,.185],
  hind=[(.38,1.56,-.88),(.42,1.08,-.70),(.40,.62,-.96),(.40,.18,-.90),(.40,.0,-.82)],hrd=[.36,.24,.175,.155,.195],
  tail=(0,1.62,-1.40),tlen=2.6,tdir=(.30,1.),ear=(.150,4.22,1.98),earL=.16,tris=(7000,3000)),
 frillhorn=dict(coat='#d8764e',belly='#ffe3b4',dark='#7a2f5c',mane='#5fd0c0',mane2='#fff0a0',eye='#1c0f0a',
  spine=[(0,1.62,-.94),(0,1.78,-.56),(0,1.80,-.05),(0,1.72,.40),(0,1.66,.72)],
  body=[((0,1.20,-.84),.40),((0,1.18,-.42),.52),((0,1.16,.04),.55),((0,1.18,.46),.48),((0,1.22,.74),.38)],
  neck=[((0,1.28,.72),.37),((0,1.32,.96),.32),((0,1.34,1.14),.28)],
  head=(0,1.36,1.24),muz=(0,1.02,1.80),hr=(.260,.120),jaw=.17,
  fore=[(.36,1.02,.52),(.40,.72,.46),(.38,.42,.52),(.38,.13,.50),(.38,.0,.57)],fr=[.23,.160,.130,.120,.150],
  hind=[(.32,1.14,-.74),(.37,.80,-.56),(.35,.48,-.80),(.35,.14,-.74),(.35,.0,-.66)],hrd=[.29,.190,.135,.120,.155],
  tail=(0,1.26,-1.18),tlen=1.05,tdir=(.42,1.),ear=(.215,1.44,1.12),earL=.13,tris=(6500,3400)))
DINO=('longneck','frillhorn')
def build(name):
    C=KIND[name];r=Rig();A=r.add;P=lambda q:V(*q);h=P(C['head']);mz=P(C['muz']);sp=[P(q) for q in C['spine']];big=name=='horse';sc=h[1]/1.90
    A('root',(0,0,0));hip=V(0,C['hind'][0][1],C['hind'][0][2]);ch=V(0,C['fore'][0][1],C['fore'][0][2]);mid=(hip+ch)/2;A('hips',hip,'root',mid);A('chest',mid,'hips',ch);n0=P(C['neck'][0][0]);n1=P(C['neck'][len(C['neck'])//2][0]);A('neck',n0,'chest',n1);A('neck2',n1,'neck',h);A('head',h,'neck2',mz)
    jw=h*.72+mz*.28+V(0,-C['jaw']*.55,0);A('jaw',jw,'head',mz+V(0,-.03*sc,0))
    for s,k in((1,'L'),(-1,'R')):
        for pre,L_,par in(('f',C['fore'],'chest'),('h',C['hind'],'hips')):
            nm=['up','lo','can','toe'];last=par
            for i in range(4): p=P(L_[i])*V(s,1,1);A(pre+nm[i]+k,p,last,P(L_[i+1])*V(s,1,1));last=pre+nm[i]+k
        e=P(C['ear'])*V(s,1,1);A('ear'+k,e,'head',e+V(s*.02*sc,C['earL'],0))
        ey=h*.70+mz*.30+V(s*C['hr'][0]*.86,C['hr'][0]*.34,0);A('eye'+k,ey,'head',ey+V(s*.03,0,.02))
    t0=P(C['tail']);TL=C.get('tlen') or dict(horse=.95,stag=.18,wolf=.52,rabbit=.05)[name];td=C.get('tdir')
    for i in range(3 if td else 0): A(f'tail{i}',t0+V(0,-TL*.33*i*td[0],-TL*.33*i*td[1]),'hips' if i==0 else f'tail{i-1}',t0+V(0,-TL*.33*(i+1)*td[0],-TL*.33*(i+1)*td[1]))
    for i in range(0 if td else 3): A(f'tail{i}',t0+V(0,-TL*.33*i*(.96 if name!='rabbit' else 0),-TL*.33*i*(.30 if big else .55)),'hips' if i==0 else f'tail{i-1}',t0+V(0,-TL*.33*(i+1),-TL*.33*(i+1)*.35))
    L=[];g=np.random.default_rng(len(name)*11);coat,belly,dark=rgb(C['coat']),rgb(C['belly']),rgb(C['dark']);top=np.interp
    # ---- body, neck and legs as one skin ----
    B=C['body'];N=C['neck'];parts=[chain([p for p,_ in B],[q for _,q in B],.06*sc),chain([p for p,_ in N],[q for _,q in N],.05*sc)]
    for s in(1,-1):
        m_=V(s,1,1);F,H=C['fore'],C['hind'];fr,hr=C['fr'],C['hrd']
        parts+= [chain([P(q)*m_ for q in F[:4]],fr[:4],.035*sc),chain([P(q)*m_ for q in H[:4]],hr[:4],.035*sc),ell(P(H[0])*m_+V(s*.02*sc,-.04*sc,.02*sc),(hr[0]*.80,hr[0]*1.25,hr[0]*1.15)),ell(P(F[0])*m_+V(0,-.02*sc,.0),(fr[0]*.80,fr[0]*1.5,fr[0]*1.12))]
        # knees, hocks and calves give the leg its drawing
        parts+= [ball(P(F[2])*m_,fr[2]*1.10),ell(P(H[2])*m_+V(0,.012*sc,-.018*sc),(hr[2]*.92,hr[2]*1.25,hr[2]*1.05))]
        if name in('wolf','rabbit','otter','beaver'): parts+= [ell(P(q[4])*m_+V(0,z*.62,-z*.2),(z*.95,z*.66,z*1.55)) for q,z in((F,fr[4]),(H,hr[4]*(1. if name=='wolf' else 1.5)))]
        else: parts+= [chain([P(q[3])*m_,P(q[4])*m_+V(0,.075*sc,-.012*sc)],[z[3],z[3]*1.12],.02*sc) for q,z in((F,fr),(H,hr))]
    body=union(parts,.050*sc);lo=V(-.36,-.01,-1.0)*V(1,1,1)*max(sc,.16);hi=V(.36,1.62,1.25)*max(sc,.16)
    ex=max(q for _,q in B)+C['hrd'][0]*.6+.03;zz=[p[2]-q for p,q in B]+[P(C['hind'][i])[2]-C['hrd'][i]*1.6 for i in range(5)];yy=max([p[1]+q for p,q in B+N]);lo=V(-ex,-.01,min(zz)-.03);hi=V(ex,yy+.03,max([p[2]+q for p,q in B+N]+[C['fore'][4][2]+C['fr'][4]*1.6])+.03);m=sculpt(body,lo,hi,.0165*sc,C['tris'][0],C['coat'],d=SM);mb=C['body'][1][0][1]
    def skin(v,n,c):
        k=np.clip(-n[:,1]*.9+.10,0,1)*np.clip((v[:,1]-C['fore'][1][1]*.80)/(.16*sc),0,1);k=k[:,None];q=c*(1-k)+belly*k
        lo_=np.clip((C['fore'][2][1]*1.02-v[:,1])/(.16*sc),0,1)[:,None]*dict(stag=.35,giant=.75,beaver=.8,otter=.35).get(name,0.);q=q*(1-lo_)+dark*lo_
        if name=='horse': w=np.clip((C['fore'][3][1]*1.75-v[:,1])/(.05),0,1)[:,None];q=q*(1-w)+rgb('#fff4df')*w;a=.55*np.clip((C['fore'][2][1]*1.05-v[:,1])/.22,0,1)[:,None]*(1-w);q=q*(1-a)+dark*a
        if name=='wolf': b=np.clip((v[:,1]-(np.interp(v[:,2],[-.5,0,.4,.7],[.735,.72,.80,.98])))/.06,0,1)[:,None]*.75;q=q*(1-b)+dark*b;w=np.clip((C['fore'][1][1]-v[:,1])/.2,0,1)[:,None]*.6;q=q*(1-w)+belly*w
        if name=='stag': # pale rump and dapples
            u=np.clip((-.50*1-v[:,2])/.05,0,1)[:,None]*np.clip((v[:,1]-.78)/.1,0,1)[:,None];q=q*(1-u)+rgb('#fff3da')*u
        if name in DINO: # broad painted bands over the back, spots along the flank, warm throat
            b=np.clip(np.sin(v[:,2]*(5.2 if name=='longneck' else 7.)+v[:,1]*(2.6 if name=='longneck' else 1.)+1.2*fbm(v,.9,2,3))*2.2-.9,0,1)*np.clip(n[:,1]*1.2+.45,0,1);b=b[:,None]*.85;q=q*(1-b)+dark*b
            sp_=np.clip((fbm(v,2.6,2,8)-.20)*9,0,1)*np.clip(1-np.abs(n[:,1])*1.6,0,1);sp_=sp_[:,None]*.7;q=q*(1-sp_)+rgb(C['mane2'])*sp_
        return q*(1+.07*fbm(v,9/sc,3,5)[:,None]*2)
    m.paint(skin)
    if name=='stag':
        for i in range(60):
            s=1 if i%2 else -1;z=g.uniform(-.46,.36);c=V(s*.185,g.uniform(.98,1.10),z);d=np.linalg.norm((m.v-c)*V(.6,1,1),axis=1);k=(np.clip(1-d/.020,0,1)**.5*(np.sign(m.v[:,0])==s))[:,None];m.c=m.c*(1-k)+rgb('#ffeccb')*k
    legs=[a+b+k for a in('f','h') for b in('up','lo','can','toe') for k in 'LR'];r.bind(m,['hips','chest','neck','neck2','head']+legs,4.)
    for pre,Q,to in(('f',C['fore'],'chest'),('h',C['hind'],'hips')):
        y0,y1=Q[0][1],Q[1][1];k=np.clip((m.v[:,1]-(y1+.10*(y0-y1)))/((y0-y1)*.95),0,1);k=k*k*(3-2*k);ups=[r.i(pre+'up'+x) for x in 'LR'];mv=np.where(np.isin(m.j,ups),m.wt*k[:,None],0);m.wt=m.wt-mv;i=np.argmin(m.wt,1);q=np.arange(len(i));has=(m.j==r.i(to));hi_ex=has.any(1);col=np.where(hi_ex,has.argmax(1),i);tot=mv.sum(1);keep=np.where(hi_ex,m.wt[q,col],0);m.wt[q,col]=keep+tot;m.j[q,col]=np.where(tot+keep>0,r.i(to),m.j[q,col])
    m.wt=m.wt/m.wt.sum(1,keepdims=True);L.append(relax(m,len(r.names),dict(horse=14,stag=12,wolf=12,rabbit=16,giant=14,longneck=16,frillhorn=14).get(name,14)))
    # ---- hooves ----
    if name in('horse','stag','giant')+DINO:
        for s,k in((1,'L'),(-1,'R')):
            for pre,Q,z in(('f',C['fore'],C['fr'][4]),('h',C['hind'],C['hrd'][4])):
                t=P(Q[4])*V(s,1,1);hf=lathe([(0,.0),(z*1.10,.0),(z*1.16,.012*sc),(z*.86,.085*sc),(z*.60,.098*sc),(0,.098*sc)],16,'#f2e6c8' if name in DINO else '#3b2c2a' if big or name=='giant' else '#2c211e');hf.v[:,2]*=1.12;hf.v[:,2]+=(.098*sc-hf.v[:,1])*.28;L.append(hf.tf(t).bind(r.i(pre+'toe'+k)))
                if big: # feathered fetlock
                    f=P(Q[3])*V(s,1,1)
                    for a in np.linspace(0,2*np.pi,11,endpoint=False): d=V(np.sin(a),0,np.cos(a));L.append(lockk([f+d*.030+V(0,.02,0),f+d*.062+V(0,-.045,0),f+d*(.080+.015*g.random())+V(0,-.115,.02)],.020,.010,'#fff4df','#e9d3ae',f,6).bind(r.i(pre+'toe'+k)))
    # ---- head ----
    a,b=C['hr'];ax=norm(mz-h);J=C['jaw'];jp=h*.80+mz*.20+V(0,-J*.52,0);bump=[]
    if name=='wolf': bump=[ell(h+V(s*.062,-.030,.03),(.055,.060,.075)) for s in(1,-1)]
    if name=='rabbit': bump=[ell(h+V(s*.026,-.016,.03),(.026,.024,.030)) for s in(1,-1)]
    if name in('otter','beaver'): bump=[ell(mz+V(s*b*.62,-b*.16,-b*.35),(b*.78,b*.66,b*.86)) for s in(1,-1)]+([ell(h+V(s*.040,-.026,.022),(.036,.034,.044)) for s in(1,-1)] if name=='beaver' else [])
    if name=='longneck': bump=[ell(h+V(0,.10,.0),(.12,.10,.17)),ell(mz+V(0,.0,-.04),(.135,.085,.12))]
    if name=='frillhorn': bump=[ell(mz+V(0,.01,-.10),(.13,.15,.19)),ell(jp+V(0,-.02,.10),(.17,.10,.20))]
    if name=='giant': bump=[ell(h+V(0,.16,.02),(.21,.15,.19)),ell(mz+V(0,.0,-.04),(.17,.13,.15))]
    if big: bump=[ell(jp+V(s*.030,.0,-.02),(.052,.098,.105)) for s in(1,-1)]
    if name=='stag': bump=[ell(jp+V(s*.018,.004,-.01),(.034,.050,.060)) for s in(1,-1)]
    snout=chain([h+V(0,.012*sc,0),h*.62+mz*.38+V(0,.006*sc,0),h*.25+mz*.75,mz],[a,a*.80,b*1.18,b*1.10 if big else b],.045*sc);pits=[ell(P(r.pos[r.i('eye'+k)])+V(s*.004*sc,0,0),V(.026,.026,.036)*(a/.112)*(1.25 if name!='horse' else 1.)) for s,k in((1,'L'),(-1,'R'))]
    hd=union([snout]+bump+([ell(mz+V(0,-.012,-.02),(.056,.050,.062))] if big else []),.040*sc).cut(union(pits,0),.016*sc).cut(union([ell(mz+ax*b*.62+V(s*b*.55,b*.30,0),(b*.17,b*.30,b*.30)) for s in(1,-1)],0) if name in('horse','stag','giant')+DINO else ball((0,-9,0),.1),.010*sc)
    w_=a*1.9;m=sculpt(hd,np.minimum(h,mz)-w_,np.maximum(h,mz)+w_,.0085*sc*(1.2 if name=='rabbit' else 1),C['tris'][1],C['coat'],d=SM)
    def face(v,n,c):
        u=((v-h)@ax)/np.linalg.norm(mz-h);
        if name=='horse': b_=np.clip(1-np.abs(v[:,0])/(.030-.008*np.sin(u*6)),0,1)**.4*np.clip(n[:,2]*2+n[:,1]*1.2,0,1)*(u>.05)*(u<1.02);k=np.clip((u-.86)/.22,0,1)
        elif name=='stag': b_=np.clip((u-.45)/.2,0,1)*np.clip(-n[:,1]+.2,0,1);k=np.clip((u-.98)/.10,0,1)
        elif name=='wolf': b_=np.clip(np.abs(v[:,0])/.07-.45+(-n[:,1])*.9,0,1)*np.clip(1-(v[:,1]-h[1]+.035)/.045,0,1)*np.clip((u+.15)/.35,0,1);k=np.clip((u-1.02)/.06,0,1)
        elif name=='otter': b_=np.clip((-n[:,1]*1.1+.15)+np.clip((u-.62)/.25,0,1)*.9,0,1)*np.clip(1-(v[:,1]-h[1]+.004)/.022,0,1);k=u*0
        elif name=='beaver': b_=.55*np.clip(-n[:,1]*1.2+.1+np.clip((u-.70)/.25,0,1)*.6,0,1);k=u*0
        elif name in DINO: b_=.7*np.clip(-n[:,1]*1.5+.2,0,1);k=u*0
        elif name=='giant': b_=.35*np.clip((u-.72)/.2,0,1);k=np.clip((u-.94)/.12,0,1)
        else: b_=np.clip(-n[:,1]*1.4+.1,0,1);k=u*0
        b_=b_[:,None];k=k[:,None]*.75;q=c*(1-b_)+rgb('#fff6e4' if name!='wolf' else '#e6eaf3')*b_;return (q*(1-k)+rgb('#4c3a38')*k)*(1-.12*np.clip(-n[:,1:2],0,1))
    m.paint(face);jaw_=r.i('jaw');hi_=r.i('head');m.bind(hi_)
    # lower lip follows the jaw joint
    u=((m.v-h)@ax)/np.linalg.norm(mz-h);jl=(u>.55)&((m.v-(h+ax*(u*np.linalg.norm(mz-h))[:,None]))[:,1]<-b*.25)
    m.j=np.where(jl[:,None],np.tile(np.array([[jaw_,hi_,0,0]]),(len(m.v),1)),m.j);k=np.clip((u-.55)/.25,0,1)*jl;m.wt=np.where(jl[:,None],np.stack([k,1-k,k*0,k*0],1),m.wt);L.append(m)
    line=[h+ax*np.linalg.norm(mz-h)*u_+V(s*b*(1.06+.25*(1-u_)),-b*.42,0) for s,u_ in((1,.62),(1,.80),(1,.96))]+[mz+ax*b*.98+V(0,-b*.42,0)]+[h+ax*np.linalg.norm(mz-h)*u_+V(-b*(1.06+.25*(1-u_)),-b*.42,0) for u_ in(.96,.80,.62)]
    if name!='horse': L.append(tube(line,.0032*max(sc,.35),4,'#3a2622').bind(hi_))
    else:
        for s in(1,-1): L.append(blob(mz+V(s*.040,.030,.040),(.012,.021,.017),'#1d1210').bind(hi_))
        L.append(tube(curve([mz+V(s*x_,-.028-.010*(x_<.03),z_) for s,x_,z_ in((1,.060,-.075),(1,.057,-.010),(1,.030,.040),(-1,.0,.050),(-1,.030,.040),(-1,.057,-.010),(-1,.060,-.075))],20),.0042,4,'#33201d').bind(jaw_))
    if name in('wolf','stag','rabbit','otter','beaver','giant'): L.append(blob(mz+ax*b*.88+V(0,b*.30,0),(b*.62,b*.46,b*.42),'#1d1720' if name!='rabbit' else '#d88b8b').bind(hi_))
    for s,k in((1,'L'),(-1,'R')):
        c=P(r.pos[r.i('eye'+k)])*V(.93,1,1);z=a*(.27 if big else .33 if name=='stag' else .19 if name=='wolf' else .20 if name=='giant' else .24 if name in DINO else .23 if name in('otter','beaver') else .30);e=orb(c,(z*.62,z*.92,z),'#ffffff');f=norm(V(s*.86,.06,.50));q=(e.v-c)/z;d=q@f
        if name=='wolf': e.c=np.where((d>.35)[:,None],rgb('#ffc861'),rgb('#fdfdff'));e.c=np.where((d>.72)[:,None],rgb('#141018'),e.c)
        else: e.c=rgb('#160d0a')+(rgb('#8a5530')-rgb('#160d0a'))*np.clip(-q[:,1:2]*1.1+.15,0,1)*np.clip(d,0,1)[:,None]
        for hx,hs in((V(s*.62,.52,.42),.30),(V(s*.80,-.22,-.35),.15)): L.append(orb(c+norm(hx)*V(.62,.92,1)*z*.93,V(.5,1,1)*z*hs,'#ffffff',8,e=.55).bind(r.i('eye'+k)))
        L.append(e.bind(r.i('eye'+k)));L.append(tube([c+V(-s*z*.05,z*.55,z*1.05),c+V(s*z*.42,z*.98,z*.45),c+V(s*z*.45,z*.95,-z*.40),c+V(s*z*.05,z*.35,-z*1.12)],z*.17,5,'#241611').bind(hi_))
        # ears
        E=P(C['ear'])*V(s,1,1);el=C['earL'];ew=el*(.62 if name in('otter','beaver') else .42 if name=='giant' else .5 if name in DINO else .34 if big else .40 if name=='stag' else .46 if name=='wolf' else .20);out=dict(horse=.18,stag=.85,wolf=.16,rabbit=.16,otter=.35,beaver=.35,giant=1.5,longneck=1.6,frillhorn=1.2)[name]
        for q_,co,off in((1.,C['coat'],0.),(.72,'#e9b8a4' if name!='wolf' else '#54607c',.006*max(sc,.3))):
            sh=sheet(lambda u,v:E+V(s*(out*el*v)+(u-.5)*2*ew*np.sin(np.pi*min(1,.30+v*.70))**.8*q_,el*v*q_*(1-.35*out)-.012*sc,.40*ew*((u-.5)*2)**2+off-.10*el*v*v),7,8,co,True,d=HAIR);vv=np.tile(sh.uv[:,1:2],(2,1));sh.c=sh.c*(1-.55*vv)+dark*.55*vv;L.append(sh.bind(r.i('ear'+k)))
    # ---- hair ----
    m0,m1=C['mane'],C['mane2']
    if big:
        NP=curve([(0,2.00,.93),(0,1.86,.80),(0,1.66,.63),(0,1.52,.46)],22);nb=['head','neck2','neck','chest']
        for i in range(22):
            u=i/21;p=NP[i]
            for s in((1,-1,1) if i%2 else (1,1,-1)):
                ln=(.30+.16*np.sin(np.pi*u))*(1 if s>0 else .62)*g.uniform(.85,1.1);w=.030;a_=s*(.095+.075*u);q=[p+V(0,.015,0),p+V(s*.055,.030,-.02),p+V(a_+s*.03,-ln*.35,-.035-.02*u),p+V(a_+s*.045+g.uniform(-.02,.02),-ln*.75,-.02),p+V(a_+s*.03+g.uniform(-.03,.03),-ln*1.05,.02)]
                L.append(r.bind(lockk(q,w,.013,m0,m1,p+V(0,-.10,.10),10),nb,5))
        for j in range(7): x=(j-3)*.012;p=V(x,2.02,.985);L.append(lockk([p,p+V(x*1.4,.02,.07),p+V(x*2.6,-.07,.13),p+V(x*3.2+g.uniform(-.01,.01),-.17-.03*(j%3),.155)],.017,.009,m0,m1,h,8).bind(hi_))
        T=curve([t0+V(0,.03,.05),t0+V(0,.02,-.05),t0+V(0,-.22,-.16),t0+V(0,-.55,-.19),t0+V(0,-.92,-.15)],12)
        for i in range(34):
            a_=i*2.399;rr=.055*np.sqrt((i+.5)/34)+.01;ln=g.uniform(.72,1.);d=V(np.cos(a_),0,np.sin(a_));q=[T[0]+d*rr*.35,T[2]+d*rr*.9,T[4]+d*rr*1.5,T[7]+d*rr*2.0,T[7]*(1-ln)+T[11]*ln+d*rr*1.3];L.append(r.bind(lockk(q,.030,.016,m0,m1,(T[4]+T[7])/2,12,.55),['hips','tail0','tail1','tail2'],5))
    if name=='stag':
        for j in range(9): a_=(j-4)*.5;L.append(lockk([t0+V(np.sin(a_)*.02,.03,.03),t0+V(np.sin(a_)*.045,-.01,-.05),t0+V(np.sin(a_)*.040,-.13,-.055)],.024,.012,'#8a5a36' if abs(j-4)<2 else '#fff3da','#fff3da',t0+V(0,-.05,.05),7).bind(r.i('tail0')))
        for i in range(110): # chest ruff
            a_=g.uniform(-1.9,1.9);y=g.uniform(1.02,1.36);z=np.interp(y,[1.02,1.24,1.48],[.44,.55,.65]);R_=np.interp(y,[1.02,1.24,1.48],[.15,.105,.08]);d=V(np.sin(a_),0,np.cos(a_));p=V(0,y,z)+d*R_*.90;L.append(r.bind(lockk([p,p+d*.022+V(0,-.05,.0),p+d*.012+V(0,-.15,-.02)],.017,.007,'#c49a6c','#efdcc0',V(0,y,z-.05),7,.5,2.),['neck','neck2','chest'],5))
        for s in(1,-1): # antlers with gold tips
            b0=h+V(s*.034,.060,-.012);beam=curve([b0,b0+V(s*.10,.13,-.09),b0+V(s*.24,.30,-.12),b0+V(s*.27,.50,-.03),b0+V(s*.19,.66,.06)],18);L.append(tube(beam,np.linspace(.019,.006,18),7,'#e9d6b2',d=.6).bind(hi_))
            for t_,d,l in((2,(s*.15,.35,1),.17),(6,(s*.35,.6,.9),.20),(10,(s*.2,1,-.35),.17),(13,(-s*.5,.9,.4),.13)): q=beam[t_];d=norm(V(*d));e=tube(curve([q,q+d*l*.6,q+d*l+V(0,.03,0)],7),np.linspace(.013,.003,7),6,'#f3e4c4',d=.6);L.append(e.bind(hi_));L.append(blob(q+d*l+V(0,.03,0),.007,'#ffe08a',e=.8).bind(hi_))
    if name=='wolf':
        for row,(y,z,R_,n,ln) in enumerate(((.955,.545,.110,19,.15),(.90,.49,.135,22,.18),(.84,.43,.155,24,.20),(.77,.36,.170,25,.21),(.70,.27,.180,24,.20))):
            for a_ in np.linspace(0,2*np.pi,n,endpoint=False)+row*.3:
                d=norm(V(np.sin(a_),np.cos(a_)*.80,-np.cos(a_)*.15));up_=np.cos(a_);p=V(0,y,z)+d*R_*(.90+.12*(up_<.4));c0,c1=('#4d566b','#7f8aa1') if up_>.35 else ('#c3cbdb','#f4f6fb') if up_>-.3 else ('#e3e8f2','#ffffff');L.append(r.bind(lockk([p,p+d*.035+V(0,-.01,-ln*.45),p+d*.030+V(0,-.035,-ln)],.026,.010,c0,c1,V(0,y,z),7,.55,2.),['neck','neck2','chest','head'] if row<2 else ['neck','chest'],5))
        T=curve([t0+V(0,.03,.06),t0+V(0,-.02,-.10),t0+V(0,-.14,-.24),t0+V(0,-.32,-.33),t0+V(0,-.46,-.32)],16)
        for i in range(15):
            u=i/14;d0=norm(T[min(i+1,15)]-T[max(i-1,0)]);x=V(1,0,0);y_=np.cross(d0,x);w=.030+.055*np.sin(np.pi*min(1,u*.85+.10))
            for a_ in np.linspace(0,6.283,11,endpoint=False)+i*.4: o=x*np.cos(a_)+y_*np.sin(a_);p=T[i];L.append(r.bind(lockk([p+o*w*.25,p+o*w+d0*.05,p+o*w*.9+d0*.19],.024,.011,'#5b6478' if o[1]>0 else '#c3cbdb','#f2f5fc' if u>.75 else '#98a3b8',p,6,.55,2.),['hips','tail0','tail1','tail2'],4))
        for s in(1,-1):
            for j in range(4): p=h+V(s*(.080-.004*j),-.004-.024*j,.025-.012*j);L.append(lockk([p,p+V(s*.030,-.012,-.035),p+V(s*.030,-.045,-.085)],.024,.012,'#e6ecf8','#ffffff',h,6).bind(hi_))
    if name in('otter','beaver'):
        end=t0+V(0,-TL*td[0],-TL*td[1]);T=curve([t0+V(0,.03,.09),t0,t0*.5+end*.5+V(0,-.012,0),end+V(0,.01,0)],18);tb=['hips','tail0','tail1','tail2']
        if name=='otter': m=tube(T,np.linspace(.062,.012,18),12,C['coat'],d=SM);m.c=m.c*(1-.35*np.linspace(0,1,1));L.append(r.bind(m,tb,5))
        else: # the broad scaled paddle
            L.append(r.bind(tube(T[:9],np.linspace(.070,.040,9),12,C['coat'],d=SM),tb,5));w_=lambda u:.118*np.sin(np.pi*min(1.,.16+u*.80))**.7
            for sg in(1,-1):
                m=sheet(lambda u,v:T[6]*(1-u)+T[17]*u+V((v-.5)*2*w_(u),sg*.016*(1-((v-.5)*2)**2),0),15,11,'#4a3630',True,d=LEA);q=m.v;m.c=np.clip(m.c*(.80+.35*((np.floor(q[:,0]*62)+np.floor(q[:,2]*52))%2))[:,None],0,1);L.append(r.bind(m,tb,5))
            for s in(1,-1): L.append(box(mz+V(s*.011,-.048,.012),(.0095,.020,.0055),.003,rot('x',8),'#fff1cf').bind(hi_))
        for s in(1,-1):
            for j in range(4): p=mz+V(s*b*.80,-b*.10-.006*j,-b*.10-.004*j);L.append(tube(curve([p,p+V(s*.030,.004-.007*j,.010),p+V(s*.062,-.004-.013*j,.004)],6),np.linspace(.0013,.0005,6),4,'#fff6e6').bind(hi_))
    if name=='giant':
        K_=lambda y,z,s,k:None
        def side_(z,a): # a point on the flank: a=0 top, 1.57 side
            c=np.array([p for p,_ in B]);R_=np.array([q for _,q in B]);o=np.argsort(c[:,2]);y=np.interp(z,c[o,2],c[o,1]);q=np.interp(z,c[o,2],R_[o]);tp=np.interp(z,[p[2] for p in C['spine']],[p[1] for p in C['spine']]);return V(np.sin(a)*q*.97,y+np.cos(a)*(tp-y if np.cos(a)>0 else q)*.97,z)
        nb=['hips','chest','neck','neck2']
        for row,(a0,ln,wd,c0,c1) in enumerate(((2.05,.62,.105,'#4a2a1e','#8a5636'),(1.55,.62,.110,'#5a3424','#a56d44'),(1.05,.56,.110,'#6d4230','#c08650'),(.52,.44,.105,'#7f4f36','#dba768'))):
            for i in range(17):
                z=-1.12+2.10*(i+.5*(row%2))/16.5
                for s in(1,-1):
                    a=a0+g.uniform(-.13,.13);p=side_(z,a);p=p*V(s,1,1);d=norm(p-V(0,1.62,z));l=ln*g.uniform(.8,1.15)*(1.12 if z>.2 else .9);q=[p-d*.03,p+d*.055+V(0,-l*.25,-.02),p+d*.060+V(0,-l*.65,-.05),p+d*.015+V(g.uniform(-.03,.03),-l,-.05)];L.append(r.bind(lockk(q,wd,.036,c0,c1,V(0,1.6,z),7,.55,2.4),nb,4))
        for i in range(30): # hump and nape crest
            z=np.interp(i/29,[0,1],[-.30,1.34]);y=np.interp(z,[-.30,-.05,.52,.92,1.18,1.38],[2.18,2.28,2.44,2.36,2.28,2.24]);x=((i%3)-1)*.13;p=V(x,y-abs(x)*.35,z);L.append(r.bind(lockk([p-V(0,.05,0),p+V(x*.5,.09,-.08),p+V(x*1.1,.05,-.30)],.10,.04,'#7f4f36','#efc68a',V(0,y-.4,z),7,.55,2.2),nb+['head'],4))
        for i in range(26): # beard
            a=g.uniform(-1.4,1.4);t_=g.uniform(0,1);p=h*(1-t_)+mz*t_*.9+h*.1*t_+V(np.sin(a)*.17,-.17-.03*t_,-.05);L.append(lockk([p,p+V(np.sin(a)*.05,-.16,.0),p+V(np.sin(a)*.03,-.38-.14*np.cos(a),-.05)],.060,.026,'#4a2a1e','#a56d44',h,7,.6,2.2).bind(hi_))
        for i in range(22): # forelock between the horns
            a=(i/21-.5)*2.5;p=h+V(np.sin(a)*.17,.235-.03*abs(a),.06);L.append(lockk([p,p+V(np.sin(a)*.08,.03,.11),p+V(np.sin(a)*.12,-.14,.15+.05*np.cos(a))],.062,.026,'#96603c','#efc68a',h,7,.6,2.2).bind(hi_))
        for s in(1,-1): # great swept horns, ringed and pale at the tips
            b0=h+V(s*.17,.17,-.03);beam=curve([b0,b0+V(s*.24,-.02,-.02),b0+V(s*.48,-.17,.10),b0+V(s*.60,-.10,.36),b0+V(s*.56,.16,.52),b0+V(s*.42,.36,.50)],30);rr=np.linspace(.098,.014,30)*(1+.05*np.sin(np.arange(30)*2.1));m=tube(beam,rr,12,'#e8d3a8',d=.6);u=np.repeat(np.linspace(0,1,30),max(1,len(m.v)//30))[:len(m.v)];u=np.pad(u,(0,len(m.v)-len(u)),mode='edge');k=np.clip((u-.62)/.3,0,1)[:,None];m.c=np.clip(rgb('#b98f63')*(1-k)+rgb('#fff3d4')*k,0,1);L.append(m.bind(hi_))
            for j in(2,5,8): L.append(tube([beam[j]+x_ for x_ in ring_(beam[j+1]-beam[j-1],rr[j]*1.10)],.012,5,'#e0ae4a',closed=True,m=.9).bind(hi_)) if False else None
        T=curve([t0+V(0,.05,.12),t0,t0+V(0,-.40,-.12),t0+V(0,-.78,-.10)],10);L.append(r.bind(tube(T,np.linspace(.07,.03,10),8,C['coat'],d=SM),['hips','tail0','tail1','tail2'],5))
        for i in range(12): a=i*.5236;d=V(np.cos(a),0,np.sin(a));L.append(r.bind(lockk([T[7],T[8]+d*.06,T[9]+d*.05+V(0,-.24,0)],.045,.022,'#5a3424','#c08650',T[8],6,.6,2.),['tail1','tail2'],4))
    if name in DINO:
        end=t0+V(0,-TL*td[0],-TL*td[1]);w0=.40 if name=='longneck' else .30;TP=curve([t0+V(0,.05,.30),t0+V(0,.02,.0),t0*.5+end*.5+V(0,-.10*TL,0),end+V(0,.10*TL,0)],26);m=tube(TP,np.linspace(w0,.045,26),14,C['coat'],d=SM);q=m.v;n_=normals(m.v,m.f);k=np.clip(-n_[:,1]*1.1,0,1)[:,None];b=(np.clip(np.sin(q[:,2]*5.2)*2.2-.9,0,1)*np.clip(n_[:,1]*1.2+.45,0,1))[:,None]*.85;m.c=(m.c*(1-k)+belly*k)*(1-b)+dark*b;L.append(r.bind(m,['hips','tail0','tail1','tail2'],3.2))
        def leaf_(p,d,ln,w,c0,c1,bn,side=(1,0,0),jt=None):
            d=norm(V(*d));sd=norm(V(*side)-d*(V(*side)@d));k_=np.cross(sd,d);m=sheet(lambda u,v:p+d*ln*v+k_*ln*.14*v*v+sd*w*(2*u-1)*np.sin(np.pi*min(1.,.14+v*.86))**.7,7,9,c0,True,d=SM);q=np.vstack([m.uv]*2);x=np.abs(q[:,0]*2-1);ve=np.clip(np.cos((q[:,1]*6-x*1.5)*2*np.pi),0,1)**3;m.c=np.clip((np.outer(1-q[:,1],rgb(c0))+np.outer(q[:,1],rgb(c1)))*(.80+.35*(1-x)**3+.2*ve)[:,None],0,1);m.e=.10*q[:,1];L.append(r.bind(m,jt,4) if jt else m.bind(r.i(bn)))
        SP=C['spine'];ty=lambda z:np.interp(z,[p[2] for p in SP],[p[1] for p in SP])
    if name=='longneck':
        jt=['hips','chest','neck','neck2'];path=[V(0,ty(z)-.02,z) for z in np.linspace(-1.0,.78,9)]+[V(0,2.50,1.02),V(0,2.84,1.24),V(0,3.20,1.44),V(0,3.56,1.62),V(0,3.92,1.80)]
        for i,p in enumerate(path): # a sail of leaves from the hips to the crown
            l=(.34+.42*np.sin(np.pi*min(1,(i+1)/11)))*(.8 if i>10 else 1);up_=V(0,1,-.55) if i<9 else V(0,.55,-1);leaf_(p,up_,l,.15*l/.5+.05,'#2f8f4a' if i%2 else '#4fb65a','#d8f07a' if i%2 else '#ffb06a','',(0,0,1),jt)
            for s in(1,-1): leaf_(p+V(s*.05,-.02,-.04),up_+V(s*.75,0,0),l*.72,.10,'#2a7a48','#a8e06a','',(0,0,1),jt)
        for s in(1,-1):
            b0=h+V(s*.09,.13,-.03);bm=curve([b0,b0+V(s*.03,.16,-.10),b0+V(s*.10,.30,-.24)],10);L.append(tube(bm,np.linspace(.040,.022,10),8,'#ffd08a',d=SM).bind(hi_));L.append(orb(bm[-1],(.050,.050,.050),'#ff9a5c',10,e=.5).bind(hi_))
            L.append(tube([h*(1-u_)+mz*u_+V(s*(.17-.04*u_),-.075-.02*u_,.0) for u_ in np.linspace(.25,1.02,8)],.007,4,'#3a2a24').bind(hi_))
        # a small garden rides on the shoulders
        for i in range(26): a_=g.uniform(0,6.28);q_=g.uniform(0,.34);z=-.10+np.sin(a_)*q_*1.6;x=np.cos(a_)*q_;L.append(r.bind(orb((x,ty(z)-abs(x)*.42+.02,z),(.10,.06,.10),['#5fae45','#79bf52','#4f9a3a','#ffb3dc','#ffe27a'][min(4,int(i%7))],7),['hips','chest'],4))
        T_=TP
        for i in range(9): p=T_[4+2*i]+V(0,.30*(1-i/10),0);leaf_(p,V(0,.9,-.8),.40-.028*i,.12,'#2f8f4a','#d8f07a','',(0,0,1),['hips','tail0','tail1','tail2'])
        for s in(-1,0,1): leaf_(T_[-2],V(s*.8,.15,-1),.62,.17,'#ff9a5c','#ffe27a','tail2')
    if name=='frillhorn':
        fc=h+V(0,.12,-.06) # the great frill: a flower of leaves behind the head
        for row,(n_l,ln,w,c0,c1,tilt) in enumerate(((11,.86,.19,'#2c8f86','#7fe8cf',-.62),(9,.66,.17,'#d84f86','#ffc2d8',-.40),(7,.42,.13,'#ff9a5c','#fff0a0',-.18))):
            for i in range(n_l): a_=(i/(n_l-1)-.5)*np.pi*1.28;d=V(np.sin(a_),np.cos(a_)*.95+.10,tilt);leaf_(fc+V(np.sin(a_)*.10,.02+np.cos(a_)*.08,.02*row),d,ln*(1.-.12*abs(a_)/2),w,c0,c1,'head',(np.cos(a_),-np.sin(a_),0))
        for s in(1,-1):
            b0=h+V(s*.14,.16,.12);bm=curve([b0,b0+V(s*.10,.16,.20),b0+V(s*.12,.24,.46),b0+V(s*.06,.42,.68)],16);L.append(tube(bm,np.linspace(.070,.010,16),9,'#fff0cc',d=.6).bind(hi_))
            L.append(tube([h*(1-u_)+mz*u_+V(s*(.21-.10*u_),-.12+.02*u_,.02) for u_ in np.linspace(.20,1.02,8)],.008,4,'#3a2420').bind(hi_))
        L.append(tube(curve([mz+V(0,.14,-.10),mz+V(0,.26,-.03),mz+V(0,.36,.08)],8),np.linspace(.055,.010,8),8,'#fff0cc',d=.6).bind(hi_));bk=sculpt(union([ell(mz+V(0,-.03,.06),(.095,.10,.12)),ell(mz+V(0,-.10,.13),(.045,.075,.05))],.05),mz-.25,mz+.32,.012,700,'#5a3a3c',d=SM);L.append(bk.bind(hi_))
        for i in range(15): # leaf plates down the back and tail
            z=.60-i*.118;p=V(0,ty(z)-.03,z) if z>-.94 else TP[int(np.clip((i-12)*4+5,0,24))]+V(0,.22-.05*(i-12),0)
            for s in(1,-1): leaf_(p+V(s*.09,0,0),V(s*.35,1,-.55),.24+.16*np.sin(np.pi*i/14),.085,'#2c8f86','#fff0a0' if i%2 else '#7fe8cf','',(0,0,1),['hips','chest','tail0','tail1'])
        for s in(-1,1): leaf_(TP[-2],V(s*.6,.2,-1),.34,.10,'#d84f86','#ffc2d8','tail2')
    if name=='rabbit':
        for i in range(26): a_=i*2.4;e=np.arcsin(1-2*(i+.5)/26);d=V(np.cos(a_)*np.cos(e),np.sin(e),np.sin(a_)*np.cos(e));L.append(lockk([t0+V(0,.01,.01),t0+V(0,.01,-.01)+d*.022,t0+V(0,.01,-.01)+d*.044],.016,.011,'#fffaf0','#ffffff',t0-d*.02,6).bind(r.i('tail0')))
    parts={name+'_body':join(L)}
    if big: parts['horse_tack']=tack(r,C)
    for k,M in parts.items(): bake_ao(M,48,.5*max(sc,.25),.72,floor=0.)
    write_glb(OUT+name+'.glb',parts,r);print(name,{k:len(M.f) for k,M in parts.items()})
def tack(r,C):
    """saddle with blanket, girth, stirrups and bridle"""
    L=[];bk=['hips','chest'];sp=lambda z:np.interp(z,[-.60,-.30,.05,.38],[1.485,1.42,1.395,1.42]);rx=lambda z:np.interp(z,[-.60,-.30,.05,.38],[.285,.300,.305,.290]);cy=lambda z:np.interp(z,[-.60,-.30,.05,.38],[1.20,1.12,1.09,1.13])
    def over(z,a,off): return V(np.sin(a)*(rx(z)+off),cy(z)+np.cos(a)*(sp(z)-cy(z)+off),z)
    for c,off,z0,z1,am,d in(('#2a4f9e',.026,-.34,.30,1.42,CLO),('#6b3d22',.046,-.24,.22,1.02,LEA)):
        m=sheet(lambda u,v:over(z0+(z1-z0)*u,(v-.5)*2*am,off),13,25,c,True,d=d);L.append(r.bind(m,bk,4));e=[over(z0,(v-.5)*2*am,off+.004) for v in np.linspace(0,1,20)]+[over(z0+(z1-z0)*u,am,off+.004) for u in np.linspace(.1,.9,6)]+[over(z1,(.5-v)*2*am,off+.004) for v in np.linspace(0,1,20)]+[over(z1-(z1-z0)*u,-am,off+.004) for u in np.linspace(.1,.9,6)];L.append(r.bind(tube(e,.010 if d==CLO else .007,6,GOLD if d==CLO else '#c98a52',closed=True,m=.9 if d==CLO else 0.),bk,4))
    seat=union([ell((0,1.475,-.04),(.150,.040,.235)),ell((0,1.545,-.245),(.155,.075,.055)),ell((0,1.535,.165),(.070,.085,.050))],.045);L.append(r.bind(sculpt(seat,(-.24,1.36,-.36),(.24,1.68,.28),.012,1500,'#7d4a2a',d=LEA),bk,4))
    L.append(blob((0,1.632,.170),(.030,.028,.030),GOLD,m=1.).bind(r.i('chest')));L.append(r.bind(tube([(np.sin(a)*.158,1.545+.078*np.cos(a),-.262) for a in np.linspace(-1.5,1.5,14)],.011,6,GOLD,m=.9),bk,4))
    L.append(r.bind(tube([over(.10,a,.026) for a in np.linspace(0,6.283,34,endpoint=False)],.020,6,'#5a3420',closed=True,d=LEA),bk,4))
    for s in(1,-1):
        t=[over(-.02,s*q,.052) for q in(.45,.9,1.35)]+[V(s*.385,.90,.0),V(s*.392,.74,.0)];L.append(r.bind(tube(t,.010,5,'#5a3420',d=LEA),['chest'],4));c=V(s*.392,.69,0);L.append(tube([c+V(0,.055,0),c+V(0,.02,.045),c+V(0,-.05,.052),c+V(0,-.05,-.052),c+V(0,.02,-.045)],.009,6,GOLD,closed=True,m=1.).bind(r.i('chest')))
    h=V(*C['head']);mz=V(*C['muz']);ax=norm(mz-h);n=np.linalg.norm(mz-h);side=V(1,0,0);up=np.cross(ax,side);hi=r.i('head')
    ring=lambda u,rr,ry=1.: [h+ax*n*u+side*np.cos(a)*rr+up*np.sin(a)*rr*ry for a in np.linspace(0,6.283,20,endpoint=False)]
    L+= [tube(ring(.66,.088,1.12),.0105,6,'#5a3420',closed=True,d=LEA).bind(hi)]
    for s in(1,-1):
        c=h+ax*n*.68+V(s*.090,-.01,0);L.append(tube([c,h+ax*n*.30+V(s*.118,-.02,0),h+V(s*.115,.03,-.045),h+V(s*.05,.115,-.055)],.009,5,'#5a3420',d=LEA).bind(hi));L.append(tube([c+V(0,np.cos(a)*.022,np.sin(a)*.022) for a in np.linspace(0,6.283,10,endpoint=False)],.0055,5,GOLD,closed=True,m=1.).bind(hi))
        L.append(r.bind(tube(curve([c,V(s*.17,1.52,1.10),V(s*.20,1.50,.72),V(s*.10,1.60,.36),V(0,1.61,.22)],16),.008,5,'#5a3420',d=LEA),['head','neck2','neck','chest'],5))
    L.append(tube([h+V(s*.112,.062,.0) if abs(s)>.5 else h+V(0,.09,.075) for s in(-1,-.4,.4,1)],.009,5,'#5a3420',d=LEA).bind(hi));L.append(blob(h+V(0,.092,.085),.016,'#4cc3ff',(1,1,.7),e=.6).bind(hi));return join(L)
if __name__=='__main__':
    for n in sys.argv[1:] or KIND: build(n)
