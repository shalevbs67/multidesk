"""Great beasts of the far lands: seven dinosaurs and five giants, all on the joint names of beasts.py, so one motion system drives them.
Every one carries the matter of its land: sun disc, glass plates, ice geode, water sail, moss stone.
usage: colossi.py [rex spino raptor trike brachio ankylo stego tiger lion saber panther gorilla]"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from beasts import *
SC=.97 # wet scales, as on the dragons
def L4(*q): return list(q)
FUR=.75 # velvet: a soft edge and no gloss
CAT=dict(S=1.5,skin=FUR,feet='paw',spine=[(0,1.62,-.90),(0,1.57,-.40),(0,1.57,.05),(0,1.68,.52),(0,1.72,.78)],
 body=[((0,1.27,-.74),.315),((0,1.21,-.32),.325),((0,1.19,.14),.375),((0,1.29,.54),.375)],neck=[((0,1.36,.66),.335),((0,1.53,.90),.290),((0,1.66,1.05),.260)],
 head=(0,1.74,1.12),muz=(0,1.615,1.455),hr=(.262,.140),jaw=(.080,-.125),fore=[(.215,1.22,.54),(.27,.80,.42),(.235,.41,.55),(.235,.13,.52),(.235,.0,.60)],fr=[.205,.150,.112,.098,.140],
 hind=[(.20,1.28,-.70),(.27,.88,-.46),(.235,.47,-.88),(.235,.14,-.78),(.235,.0,-.68)],hrd=[.27,.185,.100,.092,.130],tail=(0,1.44,-.98),tlen=1.45,tdir=(.52,.86),tr=(.082,.052),ear=(.165,1.945,1.05),earL=.125,tris=(8200,4200))
K=dict(
 rex=dict(S=2.6,biped=1,skin=SC,feet='talon',coat='#a8492f',belly='#f3c98d',dark='#4a1c30',mark='#ff9d3c',eye='#ffd23c',spine=[(0,3.02,-.80),(0,3.16,-.20),(0,3.24,.50),(0,3.30,1.10)],
  body=[((0,2.42,-.78),.54),((0,2.46,-.20),.68),((0,2.58,.50),.66),((0,2.80,1.05),.50)],neck=[((0,2.92,1.18),.46),((0,3.32,1.56),.36),((0,3.64,1.92),.33)],head=(0,3.70,2.02),muz=(0,3.52,3.02),hr=(.40,.225),jaw=(.17,-.20),
  fore=[(.34,2.66,1.05),(.48,2.36,1.12),(.44,2.10,1.36),(.42,2.02,1.52),(.42,1.95,1.62)],fr=[.16,.105,.072,.055,.05],hind=[(.40,2.44,-.35),(.52,1.52,.24),(.46,.74,-.56),(.46,.21,-.20),(.46,.0,.02)],hrd=[.52,.30,.150,.120,.13],
  tail=(0,2.50,-1.10),tlen=3.7,tdir=(.05,1.),tr=(.44,.05),ear=(.30,3.98,1.98),earL=.20,tris=(9000,5200)),
 spino=dict(S=2.25,biped=1,skin=SC,feet='talon',coat='#2f7f8c',belly='#e8e2b8',dark='#14344f',mark='#57e0d0',eye='#ffb03c',spine=[(0,2.60,-.80),(0,2.68,-.20),(0,2.74,.50),(0,2.80,1.10)],
  body=[((0,2.10,-.82),.46),((0,2.10,-.20),.57),((0,2.20,.50),.55),((0,2.40,1.10),.41)],neck=[((0,2.50,1.22),.36),((0,2.94,1.62),.265),((0,3.26,1.98),.235)],head=(0,3.32,2.06),muz=(0,3.08,3.22),hr=(.275,.125),jaw=(.10,-.14),
  fore=[(.34,2.20,1.00),(.52,1.78,1.02),(.48,1.34,1.36),(.46,1.16,1.58),(.46,1.04,1.72)],fr=[.19,.135,.095,.075,.07],hind=[(.36,2.08,-.36),(.47,1.30,.16),(.42,.64,-.50),(.42,.19,-.18),(.42,.0,.02)],hrd=[.44,.26,.130,.105,.115],
  tail=(0,2.14,-1.10),tlen=3.6,tdir=(.08,1.),tr=(.37,.05),ear=(.20,3.52,2.00),earL=.14,tris=(9000,5200)),
 raptor=dict(S=1.35,biped=1,skin=SC,feet='talon',coat='#6b8f3a',belly='#f6e3a8',dark='#273a2c',mark='#ff7a3c',eye='#ffe04a',spine=[(0,1.54,-.44),(0,1.60,-.10),(0,1.64,.28),(0,1.70,.55)],
  body=[((0,1.28,-.44),.235),((0,1.30,-.10),.275),((0,1.36,.28),.265),((0,1.48,.55),.200)],neck=[((0,1.55,.62),.170),((0,1.86,.86),.120),((0,2.08,1.00),.110)],head=(0,2.13,1.04),muz=(0,2.02,1.58),hr=(.155,.080),jaw=(.06,-.075),
  fore=[(.18,1.38,.50),(.27,1.14,.40),(.25,1.00,.68),(.24,.96,.84),(.24,.92,.92)],fr=[.085,.058,.042,.034,.03],hind=[(.20,1.26,-.22),(.27,.82,.12),(.24,.40,-.30),(.24,.115,-.10),(.24,.0,.03)],hrd=[.225,.130,.062,.050,.055],
  tail=(0,1.32,-.62),tlen=1.9,tdir=(.02,1.),tr=(.185,.025),ear=(.115,2.26,1.00),earL=.10,tris=(7000,3600)),
 trike=dict(S=1.95,skin=SC,feet='pillar',coat='#c98a3a',belly='#fff0c4',dark='#7a3b24',mark='#ffd65c',eye='#ffb03c',spine=[(0,2.00,-1.00),(0,2.20,-.40),(0,2.22,.20),(0,2.08,.80)],
  body=[((0,1.46,-.98),.54),((0,1.50,-.40),.71),((0,1.50,.20),.73),((0,1.50,.80),.58)],neck=[((0,1.52,.92),.50),((0,1.58,1.20),.42),((0,1.62,1.46),.38)],head=(0,1.66,1.54),muz=(0,1.26,2.30),hr=(.37,.17),jaw=(.16,-.20),
  fore=[(.46,1.22,.72),(.54,.86,.60),(.50,.44,.72),(.50,.15,.72),(.50,.0,.78)],fr=[.28,.21,.165,.155,.19],hind=[(.42,1.46,-.76),(.51,.96,-.50),(.47,.52,-.86),(.47,.17,-.80),(.47,.0,-.72)],hrd=[.41,.27,.185,.165,.20],
  tail=(0,1.52,-1.30),tlen=1.8,tdir=(.32,.90),tr=(.36,.05),ear=(.34,1.72,1.36),earL=.13,tris=(8600,4200)),
 brachio=dict(S=3.4,skin=SC,feet='pillar',coat='#4f8f86',belly='#e9ecc6',dark='#27506a',mark='#a6f0c0',eye='#7a3c14',spine=[(0,3.06,-1.42),(0,3.50,-.60),(0,3.85,.20),(0,3.98,.95)],
  body=[((0,2.36,-1.42),.66),((0,2.58,-.60),.90),((0,2.88,.20),.96),((0,3.20,.95),.76)],neck=[((0,3.52,1.18),.56),((0,4.60,1.86),.38),((0,5.80,2.36),.295),((0,6.72,2.72),.250)],head=(0,6.88,2.80),muz=(0,6.68,3.36),hr=(.265,.165),jaw=(.11,-.15),
  fore=[(.62,2.70,.86),(.68,1.72,.74),(.64,.88,.86),(.64,.24,.82),(.64,.0,.90)],fr=[.43,.29,.225,.215,.27],hind=[(.56,2.20,-1.20),(.64,1.42,-.90),(.60,.78,-1.32),(.60,.24,-1.22),(.60,.0,-1.12)],hrd=[.52,.34,.24,.215,.27],
  tail=(0,2.44,-1.86),tlen=3.4,tdir=(.30,.92),tr=(.50,.05),ear=(.20,7.02,2.66),earL=.16,tris=(9600,3200)),
 ankylo=dict(S=1.3,skin=SC,feet='pillar',coat='#5e78a8',belly='#dfe8f6',dark='#2b3560',mark='#8ff0ff',eye='#8ff0ff',spine=[(0,1.46,-1.10),(0,1.62,-.50),(0,1.62,.20),(0,1.46,.80)],
  body=[((0,1.02,-1.02),.46),((0,1.06,-.40),.56),((0,1.06,.20),.56),((0,1.04,.78),.46)],mass=[((.34,1.02,-.55),(.52,.46,.70)),((.34,1.02,.25),(.52,.46,.70))],neck=[((0,1.04,.92),.40),((0,1.04,1.22),.33),((0,1.04,1.46),.31)],head=(0,1.06,1.54),muz=(0,.88,2.02),hr=(.30,.185),jaw=(.12,-.16),
  fore=[(.58,.86,.74),(.66,.60,.64),(.62,.31,.72),(.62,.11,.70),(.62,.0,.76)],fr=[.24,.19,.15,.14,.17],hind=[(.56,.96,-.82),(.66,.66,-.58),(.62,.36,-.90),(.62,.12,-.84),(.62,.0,-.78)],hrd=[.32,.23,.16,.145,.175],
  tail=(0,1.04,-1.36),tlen=2.1,tdir=(.06,1.),tr=(.30,.085),ear=(.27,1.22,1.46),earL=.10,tris=(8600,3600)),
 stego=dict(S=1.95,skin=SC,feet='pillar',coat='#8a7a3c',belly='#fbeec0',dark='#3f4a2c',mark='#ffc24a',eye='#5a2c12',spine=[(0,2.06,-.90),(0,2.34,-.40),(0,2.20,.20),(0,1.76,.80)],
  body=[((0,1.54,-.88),.50),((0,1.70,-.40),.66),((0,1.58,.20),.63),((0,1.32,.78),.45)],neck=[((0,1.24,.94),.34),((0,1.18,1.32),.245),((0,1.24,1.66),.205)],head=(0,1.27,1.74),muz=(0,1.12,2.24),hr=(.185,.095),jaw=(.075,-.10),
  fore=[(.36,1.12,.70),(.45,.78,.56),(.41,.40,.66),(.41,.13,.63),(.41,.0,.69)],fr=[.235,.175,.135,.125,.155],hind=[(.40,1.62,-.70),(.49,1.06,-.42),(.45,.56,-.78),(.45,.17,-.72),(.45,.0,-.64)],hrd=[.40,.25,.170,.150,.18],
  tail=(0,1.60,-1.20),tlen=2.3,tdir=(.18,.98),tr=(.36,.05),ear=(.13,1.38,1.68),earL=.08,tris=(8600,3000)),
 tiger=dict(CAT,coat='#8c9fbe',belly='#c8d6ea',dark='#1c3558',mark='#6fe3ff',eye='#7fe8ff'),
 lion=dict(CAT,coat='#d59a4c',belly='#fff0cf',dark='#8a5224',mark='#ffd069',eye='#ffb43c'),
 saber=dict(CAT,coat='#6d7893',belly='#b4bfd6',dark='#39425e',mark='#c9f4ff',eye='#ffd76a',tlen=.55,tr=(.080,.055),spine=[(0,1.54,-.90),(0,1.55,-.40),(0,1.64,.05),(0,1.82,.52),(0,1.82,.78)],
  body=[((0,1.22,-.74),.305),((0,1.20,-.32),.330),((0,1.22,.14),.400),((0,1.36,.52),.420)],neck=[((0,1.42,.66),.375),((0,1.56,.90),.315),((0,1.67,1.05),.275)]),
 panther=dict(CAT,coat='#2c2f5c',belly='#4a4f86',dark='#14142e',mark='#9dffb8',eye='#b6ff5c',body=[((0,1.27,-.74),.290),((0,1.21,-.32),.290),((0,1.20,.14),.335),((0,1.28,.54),.330)],tlen=1.7),
 gorilla=dict(S=1.9,skin=FUR,feet='fist',coat='#39433f',belly='#56635a',dark='#20292a',mark='#8fd46a',eye='#8a4a1c',spine=[(0,1.42,-.62),(0,1.72,-.25),(0,2.10,.15),(0,2.26,.45)],
  body=[((0,1.00,-.60),.41),((0,1.18,-.25),.50),((0,1.50,.15),.58),((0,1.74,.42),.50)],neck=[((0,1.92,.55),.37),((0,2.08,.70),.31),((0,2.18,.82),.28)],head=(0,2.26,.90),muz=(0,2.03,1.24),hr=(.310,.205),jaw=(.05,-.13),
  fore=[(.54,1.76,.46),(.72,1.08,.38),(.65,.48,.60),(.63,.16,.66),(.63,.0,.70)],fr=[.31,.215,.185,.140,.155],hind=[(.30,1.02,-.55),(.45,.68,-.18),(.39,.29,-.56),(.39,.11,-.44),(.39,.0,-.32)],hrd=[.31,.235,.150,.125,.14],
  tail=(0,1.10,-1.0),tlen=.12,tdir=(1.,.2),tr=(.05,.03),ear=(.300,2.26,.86),earL=.085,tris=(9000,4200)))
CATS=('tiger','lion','saber','panther')
def cone(a,b,r,col,n=6,sg=5,bend=(0,0,0),**k): a,b=V(*a),V(*b);return tube(curve([a,(a+b)/2+V(*bend),b],sg),np.linspace(r,r*.10,sg),n,col,**k)
def build(name):
    C=K[name];P=lambda q:V(*q);h,mz=P(C['head']),P(C['muz']);sc=C['S']/1.42;bi=C.get('biped');r=Rig();A=r.add;cat=name in CATS;ape=name=='gorilla';sk=C['skin'];g=np.random.default_rng(len(name)*13+ord(name[0]))
    A('root',(0,0,0));hip=V(0,C['hind'][0][1],C['hind'][0][2]);ch=V(0,C['fore'][0][1],C['fore'][0][2]);mid=(hip+ch)/2;A('hips',hip,'root',mid);A('chest',mid,'hips',ch);n0=P(C['neck'][0][0]);n1=P(C['neck'][len(C['neck'])//2][0]);A('neck',n0,'chest',n1);A('neck2',n1,'neck',h);A('head',h,'neck2',mz)
    ax=norm(mz-h);HL=np.linalg.norm(mz-h);jn=h+V(0,C['jaw'][1],0)+ax*C['jaw'][0];A('jaw',jn,'head',mz+V(0,C['jaw'][1]*.6,0))
    for s,k in((1,'L'),(-1,'R')):
        for pre,L_,par in(('f',C['fore'],'chest'),('h',C['hind'],'hips')):
            last=par
            for i,nm in enumerate(['up','lo','can','toe']): p=P(L_[i])*V(s,1,1);A(pre+nm+k,p,last,P(L_[i+1])*V(s,1,1));last=pre+nm+k
        e=P(C['ear'])*V(s,1,1);A('ear'+k,e,'head',e+V(s*.02*sc,C['earL'],0));ey=h+ax*HL*(.42 if cat else .30 if not ape else .52)+V(s*C['hr'][0]*(.60 if cat else .52 if ape else .84),C['hr'][0]*(.36 if cat else .22 if ape else .42),0);A('eye'+k,ey,'head',ey+V(s*.03,0,.02))
    t0=P(C['tail']);TL=C['tlen'];td=C['tdir']
    for i in range(3): A(f'tail{i}',t0+V(0,-TL*.33*i*td[0],-TL*.33*i*td[1]),'hips' if i==0 else f'tail{i-1}',t0+V(0,-TL*.33*(i+1)*td[0],-TL*.33*(i+1)*td[1]))
    L=[];coat,belly,dark,mark=(rgb(C[q]) for q in('coat','belly','dark','mark'));hi=r.i('head');jw=r.i('jaw');B,N=C['body'],C['neck'];SP=C['spine'];ty=lambda z:np.interp(z,[p[2] for p in SP],[p[1] for p in SP]);cy=lambda z:np.interp(z,[p[2] for p,_ in B],[p[1] for p,_ in B]);rx=lambda z:np.interp(z,[p[2] for p,_ in B],[q for _,q in B])
    # ---- one skin: trunk, neck, limbs and feet ----
    parts=[chain([p for p,_ in B],[q for _,q in B],.06*sc),chain([p for p,_ in N],[q for _,q in N],.05*sc),chain([P(p)-V(0,.16*sc,0) for p in SP],[.15*sc]*len(SP),.05*sc)];claws=[]
    for s in(1,-1):
        m_=V(s,1,1);F,H=C['fore'],C['hind'];fr,hr=C['fr'],C['hrd'];parts+=[chain([P(q)*m_ for q in F[:4]],fr[:4],.035*sc),chain([P(q)*m_ for q in H[:4]],hr[:4],.035*sc),ell(P(H[0])*m_+V(s*.02*sc,-.05*sc,.03*sc),(hr[0]*.78,hr[0]*1.22,hr[0]*1.10)),ell(P(F[0])*m_+V(0,-.02*sc,0),(fr[0]*.82,fr[0]*1.45,fr[0]*1.15)),ball(P(F[2])*m_,fr[2]*1.10),ell(P(H[2])*m_+V(0,.012*sc,-.018*sc),(hr[2]*.95,hr[2]*1.25,hr[2]*1.08))]
        parts+=[ell(P(H[0])*.45*m_*V(1,1,1)+P(H[1])*.55*m_+V(0,0,-.04*sc),(hr[1]*.92,hr[1]*1.5,hr[1]*1.18))] # thigh
        for c,e in C.get('mass',[]): parts.append(ell(P(c)*m_,e))
        for pre,Q,z in(('f',F,fr),('h',H,hr)):
            a,t=P(Q[3])*m_,P(Q[4])*m_;Z=z[4];ft=C['feet']
            if ft=='talon' and pre=='h':
                parts.append(ell(t+V(0,Z*.75,-Z*.1),(Z*1.15,Z*.75,Z*1.3)))
                for j,(an,ln) in enumerate(((-.42,2.7),(0,3.2),(.42,2.7))): d=V(np.sin(an)*s,0,np.cos(an));e=t+d*Z*ln+V(0,Z*.38,0);parts.append(chain([t+V(0,Z*.85,0),t+d*Z*ln*.55+V(0,Z*.72,0),e],[Z*.72,Z*.60,Z*.44],Z*.2));claws.append(cone(e+d*Z*.15,e+d*Z*1.35+V(0,-Z*.34,0),Z*.40,'#2c2430',bend=(0,Z*.22,0),d=SM).bind(r.i('htoe'+'LR'[s<0])))
                b=t+V(s*-Z*.9,Z*1.0,-Z*.3);claws.append(cone(b,b+V(-s*Z*.3,Z*(1.1 if name=='raptor' else -.2),Z*(1.6 if name=='raptor' else .9)),Z*(.42 if name=='raptor' else .3),'#2c2430',bend=(0,Z*.5,0),d=SM).bind(r.i('htoe'+'LR'[s<0])))
            elif ft=='talon': # hands
                for j in range(2 if name=='rex' else 3): d=norm(V(s*(j-.8)*.30,-.35,1));e=t+d*Z*1.4;parts.append(chain([a,t,e],[Z*.9,Z*.8,Z*.5],Z*.3));claws.append(cone(e,e+d*Z*1.9+V(0,-Z*1.1,0),Z*.42,'#2c2430',bend=(0,Z*.45,0),d=SM).bind(r.i('ftoe'+'LR'[s<0])))
            elif ft=='pillar':
                parts.append(chain([a,t+V(0,Z*.42,0)],[z[3],Z],Z*.2))
                for an in(-.75,-.25,.25,.75): d=V(np.sin(an),0,np.cos(an));claws.append(orb(t+d*Z*.94+V(0,Z*.24,0),(Z*.24,Z*.26,Z*.16),'#f4e6c4' if name!='ankylo' else '#c9f2ff',8,d=SM).bind(r.i(pre+'toe'+'LR'[s<0])))
            elif ft=='paw':
                parts.append(ell(t+V(0,Z*.58,0),(Z*1.02,Z*.62,Z*1.25)))
                for j in range(4): x=(j-1.5)*.52;q=t+V(x*Z,Z*.40,Z*(1.05-.10*abs(j-1.5)));parts.append(ell(q,(Z*.32,Z*.36,Z*.46)));claws.append(cone(q+V(0,Z*.05,Z*.32),q+V(0,-Z*.22,Z*.66),Z*.10,'#2c2a36' if name!='panther' else '#c8ffd6',4,4,d=SM).bind(r.i(pre+'toe'+'LR'[s<0])))
            else:
                parts.append(ell(t+V(0,Z*.72,Z*(.0 if pre=='f' else .35)),(Z*1.05,Z*.74,Z*(1.0 if pre=='f' else 1.6))))
                if pre=='f':
                    for j in range(4): parts.append(ell(t+V((j-1.5)*Z*.52,Z*.42,Z*.72),(Z*.29,Z*.40,Z*.42)))
    ex=max(max(q for _,q in B),max((abs(c[0])+e[0] for c,e in C.get('mass',[])),default=0),C['fore'][1][0]+C['fr'][0])+.12*sc;zs=[p[2]-q for p,q in B]+[C['hind'][i][2]-C['hrd'][i]*1.7 for i in range(5)];zx=[p[2]+q for p,q in B+N]+[C[a][4][2]+C[b][4]*3.4 for a,b in(('fore','fr'),('hind','hrd'))];yy=max([p[1]+q for p,q in B+N]+[p[1] for p in SP])
    body=union(parts,.055*sc);m=sculpt(body,V(-ex,-.01,min(zs)-.05),V(ex,yy+.05,max(zx)+.05),.0185*sc if sc>.9 else .0165*sc,C['tris'][0],C['coat'],d=sk)
    def skin(v,n,c):
        k=np.clip(-n[:,1]*1.0+.12,0,1)*np.clip((v[:,1]-C['fore'][1][1]*.75)/(.2*sc),0,1);q=c*(1-k[:,None])+belly*k[:,None];lo=np.clip((C['hind'][2][1]*1.05-v[:,1])/(.30*sc),0,1)[:,None]*(.0 if cat and name!='panther' else .7);q=q*(1-lo)+dark*lo
        up=np.clip(n[:,1]*1.3+.55,0,1);W=fbm(v,.9/sc*1.3,2,3)
        if name in('rex','spino','raptor','stego'): b=np.clip(np.sin(v[:,2]*8.6/sc+W*3.4+v[:,1]*1.6/sc)*2.6-1.0,0,1)*up;q=q*(1-.85*b[:,None])+dark*.85*b[:,None];t=np.clip(np.sin(v[:,2]*8.6/sc+W*3.4+v[:,1]*1.6/sc-1.15)*4-3.2,0,1)*up;q=q*(1-t[:,None])+mark*t[:,None]
        if name in('trike','brachio','ankylo'): b=np.clip((fbm(v,1.7/sc,3,8)-.02)*5,0,1)*up;q=q*(1-.62*b[:,None])+dark*.62*b[:,None];t=np.clip((fbm(v,4.6/sc,2,5)-.24)*9,0,1)*np.clip(1-np.abs(n[:,1])*1.3,0,1);q=q*(1-.75*t[:,None])+mark*.75*t[:,None]
        if name=='tiger': # broken stripes that run down the flank
            u=v[:,2]*19/sc*1.05+2.4*fbm(v,2.2,2,4)+np.sign(v[:,0])*.9+v[:,1]*1.2;b=np.clip(np.sin(u)*3.4-1.0+1.8*fbm(v,5.,2,6),0,1)*np.clip(1.15-np.clip(-n[:,1],0,1)*2.2,0,1);q=q*(1-b[:,None])+dark*b[:,None]
        if name=='panther': d=fbm(v,9.,2,8);t=np.clip((d-.27)*12,0,1);q=q*(1-.35*t[:,None])+mark*.35*t[:,None]
        if name=='saber': b=np.clip((fbm(v,4.4,3,8)-.05)*4,0,1)*up;q=q*(1-.55*b[:,None])+dark*.55*b[:,None]
        if ape: b=np.clip((v[:,1]-1.3)/.5,0,1)*np.clip((.25-v[:,2])/.4,0,1)*np.clip(n[:,1]+.5,0,1);q=q*(1-.8*b[:,None])+rgb('#c4d0c8')*.8*b[:,None];t=np.clip(n[:,2]*1.4-.3,0,1)*np.clip((v[:,1]-1.0)/.3,0,1)*np.clip((v[:,2]-.45)/.1,0,1)*np.clip(1-np.abs(v[:,0])/.42,0,1);q=q*(1-.6*t[:,None])+rgb('#7f8a86')*.6*t[:,None]
        return q*(1+.13*fbm(v,8/sc,3,5)[:,None])
    m.paint(skin);legs=[a+b+k for a in'fh' for b in('up','lo','can','toe') for k in'LR'];r.bind(m,['hips','chest','neck','neck2','head']+legs,4.)
    for pre,Q,to in(('f',C['fore'],'chest'),('h',C['hind'],'hips')):
        y0,y1=Q[0][1],Q[1][1];k=np.clip((m.v[:,1]-(y1+.10*(y0-y1)))/((y0-y1)*.95),0,1);k=k*k*(3-2*k);ups=[r.i(pre+'up'+x) for x in'LR'];mv=np.where(np.isin(m.j,ups),m.wt*k[:,None],0);m.wt=m.wt-mv;i=np.argmin(m.wt,1);q=np.arange(len(i));has=(m.j==r.i(to));hx=has.any(1);col=np.where(hx,has.argmax(1),i);tot=mv.sum(1);keep=np.where(hx,m.wt[q,col],0);m.wt[q,col]=keep+tot;m.j[q,col]=np.where(tot+keep>0,r.i(to),m.j[q,col])
    m.wt=m.wt/m.wt.sum(1,keepdims=True);L.append(relax(m,len(r.names),12));L+=claws
    # ---- tail ----
    end=t0+V(0,-TL*td[0],-TL*td[1]);T=curve([t0+V(0,.02*sc,.24*sc),t0,t0*.5+end*.5+V(0,-.05*TL,0),end+V(0,(.12 if cat else .06)*TL,0)],26);tb=['hips','tail0','tail1','tail2']
    if not ape:
        R_=np.interp(np.linspace(0,1,26),[0,.25,1],[C['tr'][0],C['tr'][0]*(.74 if not cat else .82),C['tr'][1]]);tm=tube(T,R_,14,C['coat'],d=sk);tm.paint(skin);L.append(r.bind(tm,tb,3.2))
    # ---- head: upper part, a jaw that opens, teeth, eyes, ears ----
    a,b=C['hr'];thero=bool(bi);U=[chain([h+V(0,.0,-a*.15),h*.62+mz*.38+V(0,a*.06,0),h*.25+mz*.75+V(0,b*.12,0),mz],[a,a*(.80 if not thero else .82),b*1.20,b],.05*sc)]
    if thero: U+=[ell(h*.62+mz*.38+V(s*a*.52,a*.34,0),(a*.34,a*.26,a*.52)) for s in(1,-1)]+[ell(h+V(s*a*.62,-a*.18,a*.06),(a*.48,a*.60,a*.62)) for s in(1,-1)]
    if cat: U+=[ell(mz+V(s*b*.52,-b*.12,-b*.10),(b*.74,b*.66,b*.78)) for s in(1,-1)]+[ell(h+V(s*a*.62,-a*.34,a*.10),(a*.40,a*.52,a*.56)) for s in(1,-1)]+[ell(h*.55+mz*.45+V(0,a*.30,0),(a*.34,a*.24,a*.70))]
    if ape: U+=[ell(h+V(0,.25,-.12),(.15,.23,.25)),ell(h*.55+mz*.45+V(0,.165,.035),(.27,.062,.10)),ell(mz+V(0,.0,-.02),(.215,.145,.15)),ell(h*.3+mz*.7+V(0,.10,.075),(.075,.05,.05))]
    if name in('trike','ankylo','stego','brachio'): U+=[ell(h+V(s*a*.55,-a*.25,a*.2),(a*.45,a*.62,a*.7)) for s in(1,-1)]
    if name=='brachio': U.append(ell(h*.6+mz*.4+V(0,a*.72,0),(a*.42,a*.58,a*.72)))
    eyes=[ell(P(r.pos[r.i('eye'+k)])+V(s*.02*sc,0,.01*sc),V(.040,.040,.055)*a/.16) for s,k in((1,'L'),(-1,'R'))];nos=[ell(mz+ax*b*.66+V(s*b*(.42 if not cat else .30),b*(.52 if not cat else .55),0),(b*.17,b*.17,b*.24)) for s in(1,-1)];w_=a*1.9
    hd=union(U,.045*sc).cut(union(eyes,0),.018*sc).cut(union(nos,0),.01*sc).cut(S(lambda p:np.maximum((p-(jn+V(0,b*.10,0)))@V(0,1,0)+0*p[:,0]-((p-jn)@ax)*ax[1]*1.02,-((p-jn)@V(0,0,1)))),.02*sc) if not ape else union(U,.045*sc).cut(union(eyes,0),.018*sc).cut(union(nos,0),.01*sc)
    um=sculpt(hd,np.minimum(h,mz)-w_,np.maximum(h,mz)+w_,.0105*sc*(.62 if cat else 1),C['tris'][1],C['coat'],d=sk)
    def face(v,n,c):
        q=skin(v,n,c) if name not in('gorilla','spino') else c+0;u=((v-h)@ax)/HL;dn=np.clip(-n[:,1]*1.6-.35,0,1)*np.clip((u-.12)/.1,0,1) if not ape else 0*u;q=q*(1-dn[:,None])+rgb('#8a3542')*dn[:,None]
        if cat: w=np.clip((u-.52)/.18,0,1)*np.clip(1-(v[:,1]-(mz[1]+.02))/.05,0,1);w=np.maximum(w,.8*np.clip(1-np.linalg.norm((np.abs(v)-V(abs(eyx),eyy+.055,eyz))*V(1,1.5,.5),axis=1)/.05,0,1));w=w*(1 if name!='panther' else .2);q=q*(1-w[:,None])+rgb('#fffaf0')*w[:,None]
        if ape: w=np.clip((u-.22)/.18,0,1)*np.clip(1.25-np.abs(v[:,0])/.20,0,1)*np.clip((h[1]+.20-v[:,1])/.05,0,1);q=q*(1-w[:,None])+rgb('#5d6764')*w[:,None]
        if name=='spino': b_=np.clip(-n[:,1]*1.5+.1,0,1)*(1-dn);q=q*(1-b_[:,None])+belly*b_[:,None];t=np.clip(np.sin(u*17)*2.4-1,0,1)*np.clip(n[:,1]+.4,0,1);q=q*(1-.7*t[:,None])+dark*.7*t[:,None]
        return np.clip(q,0,1)
    eyx,eyy,eyz=r.pos[r.i('eyeL')];um.paint(face);L.append(um.bind(hi))
    # the jaw
    ct=mz+V(0,C['jaw'][1]*(.62 if thero else .52 if not cat else .60),-(b*.20 if not cat else b*.35));q0=jn;jr=(a*.34,b*.62) if thero else (a*.42,b*.60) if not cat else (a*.40,b*.50)
    if not ape:
        js=union([chain([q0,q0*.5+ct*.5+V(s*a*.30*(1 if not cat else .8),-.015*sc,0),ct+V(s*b*.28,0,0)],[jr[0],jr[0]*.62+jr[1]*.38,jr[1]],.03*sc) for s in(1,-1)],.05*sc).cut(S(lambda p:-((p-(jn+V(0,b*.06,0)))@V(0,1,0)-((p-jn)@ax)*ax[1]*1.02)),.015*sc)
        jm=sculpt(js,np.minimum(q0,ct)-w_*.8,np.maximum(q0,ct)+w_*.8,.0105*sc*(.62 if cat else 1),1100,C['coat'],d=sk);jm.paint(lambda v,n,c:np.where((n[:,1]>.55)[:,None],rgb('#9c3f4c'),(belly if name!='panther' else coat)*.92+.08*c));L.append(jm.bind(jw));tg=sculpt(chain([q0*.7+ct*.3+V(0,b*.10,0),q0*.15+ct*.85+V(0,b*.16,0)],[b*.32,b*.24],.01),np.minimum(q0,ct)-b,np.maximum(q0,ct)+b,.03*sc,160,'#d8697a',d=SM);L.append(tg.bind(jw))
    if thero or cat:
        nT=(11 if name!='spino' else 15) if thero else 3
        for s in(1,-1):
            for i in range(nT):
                u=.30+.66*i/(nT-1) if thero else .80+.06*i;wd=np.interp(u,[.2,1],[a*.66,b*.78]) if thero else b*(.72-.16*i);p=h+ax*HL*u+V(s*wd,0,0);p[1]=jn[1]+b*.10+(p-jn)@ax*ax[1]*1.02+.015*sc;ln=(.085+.07*np.sin(i*1.9)**2)*sc*.62 if thero else .035
                if cat and i==1: ln=.095 if name!='saber' else .36
                L.append(cone(p,p+V(0,-ln,.02*sc-(.09 if name=='saber' and i==1 else 0)),ln*(.24 if name!='saber' or i!=1 else .10),'#fff6df' if name!='saber' or i!=1 else '#c9f4ff',5,4,d=SM,**(dict(e=.35) if name=='saber' and i==1 else {})).bind(hi))
                if thero and i%2==0: p2=q0+(ct-q0)*(.25+.72*i/(nT-1))+V(s*np.interp(i/(nT-1),[0,1],[a*.50,b*.55]),b*.02,0);p2[1]=jn[1]+b*.02+(p2-jn)@ax*ax[1]*1.02;L.append(cone(p2,p2+V(0,ln*.75,0),ln*.20,'#fff6df',5,3,d=SM).bind(jw))
    if cat:
        L.append(blob(mz+ax*b*.80+V(0,b*.52,0),(b*.40,b*.26,b*.26),'#e58a92' if name!='panther' else '#1a1a30').bind(hi))
        for s in(1,-1):
            for j in range(4): p=mz+V(s*b*.86,-b*.10-.014*j,-b*.05-.012*j);L.append(tube(curve([p,p+V(s*.10,.012-.018*j,.02),p+V(s*.20,-.02-.035*j,.0)],6),np.linspace(.0026,.0008,6),4,'#ffffff' if name!='panther' else '#9dffb8').bind(hi))
    if ape:
        L.append(tube(curve([mz+V(s*x_,-.052-.012*(x_<.05),z_) for s,x_,z_ in((1,.170,.02),(1,.10,.115),(-1,.0,.142),(-1,.10,.115),(-1,.170,.02))],16),.007,5,'#222a2a').bind(hi));jm=sculpt(ell(mz+V(0,-.10,-.03),(.170,.088,.14)),mz-.36,mz+.36,.018,500,'#5d6764',d=sk);L.append(jm.bind(jw))
    for s,k in((1,'L'),(-1,'R')):
        c=P(r.pos[r.i('eye'+k)])-V(s*.10*a,0,0);z=a*(.21 if thero else .24 if cat else .17 if ape else .20);e=orb(c,(z*.72,z*.95,z),'#ffffff',14);f=norm(V(s*(.62 if cat or ape else .95),.04,.62 if cat or ape else .32));q=(e.v-c)/z;d=q@f;gl=rgb(C['eye']);e.c=np.where((d>.38)[:,None],gl*(.70+.5*np.clip(-q[:,1:2]+.3,0,1)),rgb('#2a1a18' if not(cat or ape) else '#fbfbff'));sl=np.abs((q-np.outer(d,f))@norm(np.cross(f,V(0,1,0))));e.c=np.where(((d>.55)&(sl<(.15 if not(cat or ape) else .30))&(d>.62))[:,None],rgb('#0d0a10'),np.clip(e.c,0,1));L.append(e.bind(r.i('eye'+k)));L.append(orb(c+norm(f+V(-s*.1,.42,.15))*z*.92,(z*.20,)*3,'#ffffff',8,e=.6).bind(r.i('eye'+k)))
        L.append(tube([c+V(-s*z*.02,z*.55,z*1.08),c+V(s*z*.46,z*1.0,z*.45),c+V(s*z*.48,z*.96,-z*.40),c+V(s*z*.05,z*.35,-z*1.15)],z*.20,6,C['dark'],d=sk).bind(hi))
        E=P(C['ear'])*V(s,1,1);el=C['earL']
        if cat or ape: # round cups
            for q_,co,off in((1.,C['coat'],0.),(.70,'#d8a7a0' if not ape else '#7f8a86',.010)):
                sh=sheet(lambda u,v:E+V((u-.5)*2*el*.86*np.sin(np.pi*min(1,.30+v*.62))**.7*q_+(s*el*v*.9 if ape else s*el*.22*v),(el*v*q_*(1.25 if cat else .4)-.02),.35*el*((u-.5)*2)**2+off-(0 if cat else el*.3*v)),7,7,co,True,d=HAIR);L.append(sh.bind(r.i('ear'+k)))
        else: L.append(cone(E-V(0,.04*sc,0),E+V(s*el*.5,el*.9,-el*1.1),el*.34,C['mark'],7,6,bend=(0,el*.2,0),d=SM).bind(r.i('ear'+k)))
    # ---- what each one carries ----
    def leaf_(p,d,ln,w,c0,c1,jt=None,side=(1,0,0),e=.10,bn='head',pw=.7,cup=.14,nu=7,nv=8,sk_=SM):
        d=norm(V(*d));sd=norm(V(*side)-d*(V(*side)@d));k_=np.cross(sd,d);m=sheet(lambda u,v:p+d*ln*v+k_*ln*cup*v*v+sd*w*(2*u-1)*np.sin(np.pi*min(1.,.16+v*.84))**pw,nu,nv,c0,True,d=sk_);q=np.vstack([m.uv]*2);x=np.abs(q[:,0]*2-1);ve=np.clip(np.cos((q[:,1]*6-x*1.5)*2*np.pi),0,1)**3;m.c=np.clip((np.outer(1-q[:,1],rgb(c0))+np.outer(q[:,1],rgb(c1)))*(.80+.35*(1-x)**3+.2*ve)[:,None],0,1);m.e=e*q[:,1];return r.bind(m,jt,4) if jt else m.bind(r.i(bn))
    bk=['hips','chest'];top=lambda z,x=0.,o=0.:V(x,ty(z)-.02*sc-abs(x)**2*.55/max(rx(z),.1)+o,z)
    def flank(z,a_,o=0.): R2=rx(z)*(1 if not C.get('mass') else 1.45);y=cy(z);return V(np.sin(a_)*(R2+o),y+np.cos(a_)*((ty(z)-y if np.cos(a_)>0 else rx(z))+o),z)
    if name=='rex': # embers in stone: a crown, brows and a ridge of dark glass with fire inside
        for i,z in [(i,1.10-.13*i) for i in range(17) if abs(1.10-.13*i-.62)>.40]: p=top(z,0,-.03);ln=.20+.26*np.sin(np.pi*min(1,(i+2)/14));L.append(r.bind(gem(ln*1.5,ln*.26,5,'#5a2230' if i%2 else '#ff8a3a',.45,.15,i,e=.0 if i%2 else .55).tf(p,euler(-38+4*(i%3),0,(i%2*2-1)*9)),bk,4))
        for i in range(9): j=3+2*i;p=T[j]+V(0,R_[j]*.86,0);ln=.30-.026*i;L.append(r.bind(gem(ln*1.4,ln*.26,5,'#5a2230' if i%2 else '#ff8a3a',.45,.15,i,e=.0 if i%2 else .5).tf(p,euler(-48,0,(i%2*2-1)*8)),tb,4))
        for s in(1,-1):
            for i,(u,ln) in enumerate(((.16,.40),(.30,.30),(.44,.20))): p=h+ax*HL*u+V(s*a*.62,a*.62-.05*i,0);L.append(gem(ln,ln*.24,5,'#ff9d3c' if i==0 else '#7a2c34',.5,.1,i,e=.5 if i==0 else 0).tf(p,euler(-46,0,-s*30)).bind(hi))
    if name=='spino': # a sail of water held by ribs
        zs_=np.linspace(-1.0,1.05,12);hts=[.55+1.25*np.sin(np.pi*(.10+.84*i/11))**.8 for i in range(12)];pt=[top(z,0,-.06) for z in zs_];tp=[p+V(0,H_,-.10-.10*(i/11)) for i,(p,H_) in enumerate(zip(pt,hts))]
        for i in range(12): L.append(r.bind(tube(curve([pt[i],(pt[i]+tp[i])/2+V(0,0,.05),tp[i]],8),np.linspace(.050,.014,8),6,'#1c5a78',d=SM),bk,4))
        def sail(u,v): f=u*11;i=min(10,int(f));k=f-i;return (pt[i]*(1-k)+pt[i+1]*k)*(1-v)+(tp[i]*(1-k)+tp[i+1]*k)*v+V(.02*np.sin(u*30),-.10*v*np.sin(np.pi*k),0)
        m=sheet(sail,45,9,'#2fb8c8',True,d=SM);q=np.vstack([m.uv]*2);w=.5+.5*np.sin(q[:,1]*14+np.sin(q[:,0]*23)*1.6);m.c=np.clip(np.outer(1-q[:,1],rgb('#1f6f96'))+np.outer(q[:,1],rgb('#8ff5e0'))+w[:,None]*.13,0,1);m.e=.10+.32*q[:,1]*w;L.append(r.bind(m,bk,4))
        for i in range(8): j=5+2*i;L.append(leaf_(T[j]+V(0,R_[j]*.7,0),(0,1,-.7),.46-.035*i,.10,'#1f6f96','#8ff5e0',tb,(0,0,1),.3))
        for s in(1,-1): L.append(leaf_(T[-3],(s*.0,.6*s,-1),.70,.20,'#1f6f96','#8ff5e0',None,(0,1,.3),.3,'tail2'));L.append(leaf_(h+V(s*a*.5,a*.55,-.05),(s*.5,.7,-1),.42,.10,'#1f6f96','#8ff5e0',None,(1,0,0),.3))
    if name=='raptor': # plumes that shift from leaf to flame
        for i in range(12): z=.60-.085*i;L.append(leaf_(top(z,0,-.02),(0,.55,-1),.26+.05*np.sin(i),.050,'#2f5a34','#ff8a3c',bk,(1,0,0),.12,sk_=HAIR))
        for i in range(8): u=i/7;p=N[0][0]*(1-u)+h*u if False else P(N[0][0])*(1-u)+h*u+V(0,.13-.02*u,-.03);L.append(leaf_(p,(0,.8,-1),.24,.040,'#2f5a34','#ff8a3c',['chest','neck','neck2','head'],(1,0,0),.12,sk_=HAIR))
        for i in range(5): an=(i-2)*.32;L.append(leaf_(h+V(np.sin(an)*.05,a*.80,-.02),(np.sin(an)*.8,.9,-.75),.32-.03*abs(i-2),.042,'#c8402c','#ffd24a',None,(1,0,0),.25,sk_=HAIR))
        for s,k in((1,'L'),(-1,'R')):
            e0,w0=P(C['fore'][1])*V(s,1,1),P(C['fore'][3])*V(s,1,1)
            for i in range(9): u=i/8;p=e0*(1-u)+w0*u;L.append(leaf_(p,(s*(.55-.3*u),-.45,-.95+.55*u),.46-.10*abs(u-.6),.052,'#2f5a34' if i%2 else '#4d7a34','#ff8a3c' if i%2 else '#ffd24a',None,(0,0,1),.10,'flo'+k if u<.6 else 'fcan'+k,sk_=HAIR))
            for i in range(7): L.append(leaf_(T[13+i*2 if 13+i*2<26 else 25],(s*.55,.05,-1),.40+.03*i,.062,'#2f5a34','#ff8a3c' if i%2 else '#ffd24a',tb,(1,0,0),.14,sk_=HAIR))
    if name=='trike': # the sun itself behind the head: a gold disc set with amber
        c0=h+V(0,.18,-.10);up=norm(V(0,1,-.42));fw=np.cross(V(1,0,0),up)
        def disc(u,v): an=(u-.5)*np.pi*1.42;q=.22+.92*v;return c0+(V(np.sin(an),0,0)+up*np.cos(an))*q*(1+.05*np.cos(an*9)*(v>.9))-fw*(-.16*v*v)
        m=sheet(disc,41,9,'#e8a03a',True,d=SM);q=np.vstack([m.uv]*2);ry=.5+.5*np.cos((q[:,0]-.5)*np.pi*1.42*9);m.c=np.clip(np.outer(1-q[:,1],rgb('#a8481f'))+np.outer(q[:,1],rgb('#ffcf52'))+ry[:,None]*.14*q[:,1:2],0,1);m.e=.05+.30*ry*q[:,1];L.append(m.bind(hi));L.append(tube([disc(u,1.) for u in np.linspace(0,1,48)],.040,8,'#f2b84a',m=.85).bind(hi))
        for i in range(13): p=disc(i/12,1.0);d=norm(p-c0);L.append(cone(p-d*.03,p+d*(.20+.05*(i%2)),.065,'#fff0c8',6,4,d=SM).bind(hi))
        for i in range(9): p=disc((i+.5)/9,.62);L.append(orb(p+V(0,.02,.05),(.075,.075,.055),'#ff9a2e',10,e=.75).bind(hi))
        for s in(1,-1): bm=curve([h+V(s*.20,.22,.16),h+V(s*.27,.46,.44),h+V(s*.27,.52,.86),h+V(s*.19,.72,1.24)],18);hn=tube(bm,np.linspace(.105,.012,18),10,'#fff2d0',d=SM);hn.c=hn.c*(.72+.28*np.clip(np.repeat(np.linspace(0,1,18),len(hn.v)//18)[:len(hn.v)] if len(hn.v)%18==0 else np.ones(len(hn.v)),0,1))[:,None];L.append(hn.bind(hi))
        L.append(cone(h*.28+mz*.72+V(0,.16,0),h*.12+mz*.88+V(0,.52,.12),.095,'#fff2d0',9,8,bend=(0,0,.05),d=SM).bind(hi));L.append(sculpt(union([ell(mz+V(0,-.02,.06),(.125,.13,.15)),ell(mz+V(0,-.13,.15),(.055,.09,.06))],.05),mz-.32,mz+.36,.018,600,'#5a3428',d=SM).bind(hi))
        for i in range(3,12): z=.55-.15*i;p=top(z,0,-.03) if z>-1.0 else T[int(np.clip((i-10)*5+4,0,25))]+V(0,.26,0);L.append(r.bind(orb(p,(.085,.075,.10),'#ffb84a',8,e=.35),bk+tb[1:],4))
    if name=='brachio': # a walking hill: blossoming garden on the back, vines up the neck, moss veil
        for i in range(46):
            a_=g.uniform(0,6.283);q_=np.sqrt(g.uniform(0,1));z=-.10+np.sin(a_)*q_*1.15;x=np.cos(a_)*q_*.60;L.append(r.bind(orb(top(z,x,.0),(g.uniform(.10,.20),g.uniform(.07,.13),g.uniform(.10,.20)),['#5fae45','#79bf52','#4f9a3a','#a6d860'][i%4],7),bk,4))
        for i in range(20): a_=g.uniform(0,6.283);q_=g.uniform(.2,1);p=top(-.10+np.sin(a_)*q_*1.05,np.cos(a_)*q_*.55,.12);L.append(r.bind(orb(p,(.055,.045,.055),['#ffb3dc','#ffe27a','#ffffff','#b9a0ff'][i%4],7,e=.25),bk,4))
        for tx,tz,th in((.18,-.35,.95),(-.20,.25,.70),(.05,.05,1.15)):
            p=top(tz,tx,-.05);L.append(r.bind(tube(curve([p,p+V(.05,th*.5,0),p+V(-.03,th,.03)],8),np.linspace(.07,.035,8),7,'#7a5236',d=SM),['chest','hips'],4))
            for j in range(7): d=V(np.cos(j*2.4),.25+.10*(j%3),np.sin(j*2.4));L.append(r.bind(orb(p+V(-.03,th,.03)+d*.24,(.24,.18,.24),['#57a84a','#6fbf55','#ffb3dc'][j%3],9),['chest','hips'],4))
        NP=curve([P(q) for q,_ in N],30);nr=np.interp(np.linspace(0,1,30),np.linspace(0,1,len(N)),[q for _,q in N]);vi=[NP[i]+V(np.cos(i*.62)*nr[i]*1.02,np.sin(i*.62)*nr[i]*.30,np.sin(i*.62)*nr[i]*.92) for i in range(30)];nb=['chest','neck','neck2','head'];L.append(r.bind(tube(vi,.030,6,'#3f7a3c',d=SM),nb,4))
        for i in range(1,29): L.append(leaf_(vi[i],(np.cos(i*.62),.4,np.sin(i*.62)),.24,.075,'#3f8f3c','#c8f07a' if i%3 else '#ffb3dc',nb,(0,1,0),.12,nu=5,nv=5))
        for i in range(34): z=g.uniform(-1.0,.75);s=1 if i%2 else -1;p=flank(z,g.uniform(.55,.95))*V(s,1,1);L.append(leaf_(p,(s*.35,-1,0),.34+.3*g.random(),.070,'#2f6a34','#6fa04a',bk,(0,0,1),.05,cup=.02,nu=5,nv=6))
    if name=='ankylo': # a geode on legs
        for row,(a_,n_,k0) in enumerate(((0.,8,1.),(.52,8,.92),(1.0,7,.74),(1.42,7,.52))):
            for i in range(n_):
                z=-1.05+1.95*(i+.5*(row%2))/(n_-.5)
                if row<2 and abs(z-.62)<.40: continue
                for s in((1,-1) if row else (1,)):
                    p=flank(z,a_)*V(s,1,1);d=norm(V(s*np.sin(a_),np.cos(a_),-.25));pl=orb(p-d*.02,(.19*k0,.075,.19*k0),'#3a4a80',8,d=SM).tf((0,0,0));L.append(r.bind(pl,bk,4))
                    for j in range(3): dd=norm(d+V(*g.uniform(-.35,.35,3)));ln=(.20+.16*g.random())*k0*(1.35 if j==0 else .8);R3=np.eye(3);yx=norm(np.cross(V(0,0,1),dd));R3=np.stack([yx,dd,np.cross(yx,dd)],1);L.append(r.bind(gem(ln*1.25,ln*.25,6,['#8ff0ff','#c6b8ff','#5fb8ff'][(i+j+row)%3],.35,.12,i*7+j,e=.42).tf(p+d*.01+V(*g.uniform(-.05,.05,3)),R3),bk,4))
        for s in(1,-1):
            for i in range(6): z=.75-.30*i;p=flank(z,1.72)*V(s,1,1);L.append(r.bind(cone(p,p+V(s*.36,-.02,-.10),.085,'#bfeaff',6,4,e=.15,d=SM),bk,4))
            for u,ln in((-.05,.26),(.22,.18)): p=h+ax*HL*u+V(s*a*.86,a*.30,0);L.append(cone(p,p+V(s*ln,ln*.5,-ln*.6),.07,'#bfeaff',6,4,e=.15,d=SM).bind(hi))
        c=T[-1]+V(0,0,-.10);L.append(orb(c,(.36,.24,.34),'#3a4a80',12,d=SM).bind(r.i('tail2')))
        for j in range(15): e_=np.arcsin(1-2*(j+.5)/15);d=V(np.cos(j*2.4)*np.cos(e_),np.sin(e_)*.8,np.sin(j*2.4)*np.cos(e_));yx=norm(np.cross(V(.3,.2,1),d));L.append(gem(.34,.075,6,['#8ff0ff','#c6b8ff','#5fb8ff'][j%3],.35,.1,j,e=.5).tf(c+d*V(.30,.18,.28),np.stack([yx,d,np.cross(yx,d)],1)).bind(r.i('tail2')))
        for i in range(8): j=3+2*i;L.append(r.bind(cone(T[j]+V(0,R_[j]*.8,0),T[j]+V(0,R_[j]+.20-.012*i,-.12),.06,'#bfeaff',5,4,e=.2,d=SM),tb,4))
    if name=='stego': # panes that drink the sun
        def pane(p,H_,w,s,bn):
            m=sheet(lambda u,v:p+V(s*(.10+.16*v)*H_/.8,H_*v,-.16*H_*v)+V(0,0,(2*u-1)*w*(np.interp(v,[0,.45,1],[.55,1.,.04]))),7,8,'#ffb23c',True,d=SM);q=np.vstack([m.uv]*2);x=np.abs(q[:,0]*2-1);ce=np.clip(1-x*1.1,0,1)*np.sin(np.pi*np.clip(q[:,1]*1.05,0,1));m.c=np.clip(np.outer(1-ce,rgb('#8a4a1c'))+np.outer(ce,rgb('#ffe08a')),0,1);m.e=.12+.60*ce;L.append(r.bind(m,bn,4))
            rim=[p+V(s*(.10+.16*v)*H_/.8,H_*v,-.16*H_*v)+V(0,0,q_*w*np.interp(v,[0,.45,1],[.55,1.,.04])) for q_,vs in((-1,np.linspace(0,1,9)),(1,np.linspace(1,0,9)[1:])) for v in vs];L.append(r.bind(tube(rim,.022,5,'#6a4420',d=SM),bn,4))
        path=[(P(N[2][0])+V(0,.18,0),.24,['neck2','head']),(P(N[1][0])+V(0,.23,0),.34,['neck','neck2'])]+[(top(z,0,-.05),H_,bk+['neck']) for z,H_ in((.62,.60),(.28,.86),(-.08,1.0),(-.45,1.05),(-.82,.92))]+[(T[j]+V(0,R_[j]*.85,0),H_,tb) for j,H_ in((4,.74),(8,.56),(12,.40),(16,.26))]
        for i,(p,H_,bn) in enumerate(path):
            for s in(1,-1): pane(p+V(s*.05,0,(-.11 if s<0 else .03)*H_*1.4),H_,H_*.42,s,bn)
        for j,ln in((21,.62),(24,.56)):
            for s in(1,-1): L.append(cone(T[j],T[j]+V(s*ln*.8,ln*.55,-ln*.42),.065,'#fff0c8',7,6,bend=(0,.05,0),d=SM).bind(r.i('tail2')))
        L.append(sculpt(ell(mz+V(0,-.01,.05),(.075,.075,.10)),mz-.2,mz+.22,.016,260,'#4a3a28',d=SM).bind(hi))
    if name=='lion': # a mane of dune grass and sun
        for row,(u,R3,n_,ln) in enumerate(((1.0,.235,22,.30),(.80,.255,24,.36),(.55,.285,26,.42),(.28,.32,26,.46),(.0,.34,24,.46))):
            c=P(N[0][0])*(1-u)+h*u+V(0,.02,-.02)
            for an in np.linspace(0,2*np.pi,n_,endpoint=False)+row*.2:
                d=norm(V(np.sin(an),np.cos(an),-.12));p=c+d*R3*.80;l=ln*(1.25 if d[1]<-.2 else .95)*g.uniform(.85,1.12);c0,c1=('#8a4a1c','#e8a03c') if row>2 else ('#b8702c','#ffd069') if row else ('#d08a38','#ffe49a');L.append(r.bind(lockk([p,p+d*l*.42+V(0,-.02,-.05),p+d*l*.62+V(0,-l*.42,-.16)],.055,.022,c0,c1,c,7,.55,2.),['chest','neck','neck2','head'] if row>1 else ['head','neck2'],4))
    if name=='saber':
        for i in range(24): u=i/23;z=1.0-1.5*u;p=V((i%3-1)*.05,np.interp(z,[-.5,.05,.52,.78,1.0],[1.53,1.60,1.76,1.76,1.83])-.03,z);L.append(r.bind(lockk([p,p+V(0,.09,-.08),p+V((i%3-1)*.03,.07,-.24)],.06,.022,'#4c5572','#e9f6ff',V(0,1.3,z),7,.55,2.),bk+['neck','neck2'],4))
        for i in range(26): a_=g.uniform(-1.5,1.5);y=g.uniform(1.12,1.42);d=V(np.sin(a_),0,np.cos(a_));p=V(0,y,.66)+d*.27;L.append(r.bind(lockk([p,p+d*.05+V(0,-.08,0),p+d*.02+V(0,-.26,-.02)],.05,.018,'#c9d2e6','#ffffff',V(0,y,.55),6,.55,2.),['neck','chest'],4))
    if name=='tiger':
        for s in(1,-1):
            for j in range(7): p=h+V(s*(.20-.004*j),.02-.045*j,-.02+.004*j);L.append(lockk([p,p+V(s*.05,-.03,-.05),p+V(s*.055,-.11,-.13)],.05,.022,'#dfe8f4','#ffffff' if j%2 else '#5f8fc0',h,6).bind(hi))
        for i in [q for q in range(9) if abs(-.75+.19*q-.12)>.36]: p=top(-.75+.19*i,0,.0);L.append(r.bind(gem(.13+.05*(i%2),.028,5,'#8fecff',.4,.1,i,e=.5).tf(p-V(0,.02,0),euler(-35,0,0)),bk,4))
    if name=='panther': # leaf collar and lights along the spine
        for i in range(13): p=top(-.85+.13*i,0,.004);L.append(r.bind(orb(p,(.030,.014,.042),'#9dffb8',8,e=.8),bk,4))
        for s in(1,-1):
            for i in range(5): p=flank(-.55+.26*i,.95+.12*(i%2),.004)*V(s,1,1);L.append(r.bind(orb(p,(.016,.034,.034),'#9dffb8',8,e=.7),bk,4))
        L.append(leaf_(T[-2],(0,.5,-1),.36,.09,'#2c2f5c','#9dffb8',None,(1,0,0),.4,'tail2'))
    if ape:
        for i in range(150): # long coat on shoulders, arms and back
            z=g.uniform(-.55,.55);a_=g.uniform(-1.9,1.9);p=flank(z,a_,-.03);d=norm(p-V(0,cy(z),z));gr=np.clip((.2-z)/.6,0,1)*(np.cos(a_)>.1);L.append(r.bind(lockk([p,p+d*.05+V(0,-.06,-.03),p+d*.03+V(0,-.24,-.07)],.065,.022,'#aab8ae' if gr>.4 else '#33403a','#dfe8e0' if gr>.4 else '#5b6d62',V(0,cy(z),z),6,.55,2.),bk+['neck'],4))
        for s,k in((1,'L'),(-1,'R')):
            for i in range(46): u=g.uniform(0,1);seg=0 if u<.55 else 1;Q=[P(q)*V(s,1,1) for q in C['fore']];t_=u/.55 if seg==0 else (u-.55)/.45;p0=Q[seg]*(1-t_)+Q[seg+1]*t_;R3=np.interp(u,[0,.55,1],[C['fr'][0]*.95,C['fr'][1],C['fr'][2]]);an=g.uniform(0,6.283);d=V(np.cos(an),0,np.sin(an));p=p0+d*R3*.9;L.append(r.bind(lockk([p,p+d*.05+V(0,-.07,0),p+d*.02+V(0,-.22,-.02)],.055,.02,'#33403a','#5b6d62',p0,6,.55,2.),['fup'+k,'flo'+k]+(['chest'] if u<.2 else []),4))
            for j,(x,y,z,q_) in enumerate(((.42,2.12,.28,.20),(.56,2.00,.46,.15),(.30,2.24,.12,.14))): st=sculpt(ell((s*x,y,z),(q_,q_*.72,q_)).disp(lambda p:.03*fbm(p,6.,2,4)),V(s*x-.3,y-.3,z-.3),V(s*x+.3,y+.3,z+.3),.022,380,'#8b9187',d=SM);st.paint(lambda v,n,c:np.where((n[:,1]>.45)[:,None],rgb('#7fc258'),c*(1+.3*fbm(v,9,2,2)[:,None])));L.append(r.bind(st,['chest'],4))
        for i in range(24): an=(i/23-.5)*3.0;p=h+V(np.sin(an)*.20,.16+np.cos(an)*.16,-.08);L.append(lockk([p,p+V(np.sin(an)*.05,.07,-.08),p+V(np.sin(an)*.08,.0,-.24)],.06,.022,'#33403a','#5b6d62',h,6,.55,2.).bind(hi))
    # ---- a woven seat for the rider ----
    z0=C.get('seat',{'rex':.62,'spino':1.02,'raptor':.18,'trike':.55,'brachio':.92,'ankylo':.62,'stego':.86,'gorilla':.22}.get(name,.12));wd={'raptor':.17,'gorilla':.24}.get(name,.22 if not cat else .20);tk=[]
    if name in('spino','stego'): z0+=.12
    yb=lambda z:np.interp(z,[p[2] for p in SP]+[N[1][0][2]],[p[1] for p in SP]+[N[1][0][1]+N[1][1]])
    for c,off,hw,hl,d in(('#2a4f9e' if name not in('rex','trike','lion','stego') else '#9e2f3a',.018*sc**.3,wd*1.6,.34,CLO),(LEA and '#6b3d22',.05,wd,.24,LEA)): m=sheet(lambda u,v:V((v-.5)*2*hw,yb(z0+(u-.5)*2*hl)+off-(((v-.5)*2)**2)*hw*(.55 if not cat else .8),z0+(u-.5)*2*hl),9,15,c,True,d=d);tk.append(r.bind(m,bk+(['neck'] if z0>.8 else []),4));e=[V(hw*x,yb(z0+q*hl)+off+.004-x*x*hw*(.55 if not cat else .8),z0+q*hl) for x,q in[(-1+2*i/9,-1) for i in range(10)]+[(1,-1+2*i/6) for i in range(1,7)]+[(1-2*i/9,1) for i in range(1,10)]+[(-1,1-2*i/6) for i in range(1,6)]];tk.append(r.bind(tube(e,.012,6,GOLD,closed=True,m=.9),bk+(['neck'] if z0>.8 else []),4))
    for zz,q_ in((-.24,(.17,.085,.055)),(.22,(.09,.095,.05))): tk.append(r.bind(sculpt(ell((0,yb(z0+zz)+.10,z0+zz),q_),V(-.25,yb(z0+zz)-.1,z0+zz-.12),V(.25,yb(z0+zz)+.26,z0+zz+.12),.016,300,'#7d4a2a',d=LEA),bk+(['neck'] if z0>.8 else []),4))
    out={name+'_body':join(L),name+'_tack':join(tk)}
    for k,M in out.items(): bake_ao(M,40,.42*sc,.72,floor=0.)
    write_glb(OUT+name+'.glb',out,r);print(name,{k:len(M.f) for k,M in out.items()},'seat',round(float(yb(z0))+.10,2),round(z0,2),flush=True)
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    N_=sys.argv[1:] or list(K)
    with ProcessPoolExecutor(4) as E_: list(E_.map(build,N_))
