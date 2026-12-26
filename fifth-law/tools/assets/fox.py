"""White-blue sky fox: the tamer's companion in the concept art. Sits, breathes, sways its plume tail and watches the player. Also bakes the hand trinkets (orb, coin)."""
import sys,os; sys.path.insert(0,os.path.dirname(__file__))
from kit import *
OUT=os.path.join(os.path.dirname(__file__),'../../public/assets/')
FUR,SHADE,BLUE,PINK,GOLD='#f6f4ff','#b9c4f4','#58a8ff','#c98fd0','#ecbe5a'
SM,HAIR=.125,.375
def tuft(a,d,ln,w,c0=FUR,c1='#8fb4ff',droop=.25,e=0.,flat=.55):
    a=np.asarray(a,float);d=norm(np.asarray(d,float));u=np.linspace(0,1,6);p=[a+d*ln*x+V(0,-droop*ln*x*x,0) for x in u];side=norm(np.cross(d,V(0,1,.01)));m=tube(p,w*np.array([.75,1.,.85,.6,.32,.02]),6,c0,d=HAIR)
    t=np.append(np.repeat(u,6),[0,1]);m.c=np.outer(1-t**1.6,rgb(c0))+np.outer(t**1.6,rgb(c1));m.e=e*t;return m
def fox():
    r=Rig();A=r.add;P={'root':(0,0,0),'body':(0,.30,-.16),'chest':(0,.62,.06),'neck':(0,.86,.15),'head':(0,1.03,.20)}
    A('root',(0,0,0));A('body',P['body'],'root',P['chest']);A('chest',P['chest'],'body',P['neck']);A('neck',P['neck'],'chest',P['head']);A('head',P['head'],'neck',(0,1.03,.5))
    T=[(0,.14,-.40),(.10,.12,-.64),(.30,.13,-.80),(.52,.20,-.80),(.66,.36,-.66)]
    for i in range(4): A(f'tail{i}',T[i],'body' if i==0 else f'tail{i-1}',T[i+1])
    for s,k in((1,'L'),(-1,'R')): A('ear'+k,(s*.10,1.17,.16),'head',(s*.16,1.42,.12));A('eye'+k,(s*.098,1.075,.335),'head',(s*.12,1.075,.36))
    L=[];g=np.random.default_rng(3)
    body=union([chain([(0,.22,-.26),(0,.36,-.16),(0,.56,.00),(0,.74,.10),(0,.90,.16)],[.20,.215,.20,.155,.115],.05)]+[ell((s*.15,.20,-.16),(.115,.17,.20)) for s in(1,-1)]+[ell((s*.10,.58,.06),(.10,.15,.12)) for s in(1,-1)]+[chain([(s*.10,.52,.10),(s*.105,.28,.16),(s*.10,.06,.19)],[.075,.056,.050],.03) for s in(1,-1)]+[ell((s*.10,.045,.225),(.060,.045,.085)) for s in(1,-1)]+[ell((s*.18,.045,.02),(.062,.045,.12)) for s in(1,-1)],.05)
    m=sculpt(body,(-.4,-.02,-.6),(.4,1.0,.4),.014,5200,FUR,d=SM)
    m.paint(lambda v,n,c:c*(1-(.55*np.clip(-n[:,1]*.5+.35-.5*(v[:,2]>.1),0,1))[:,None])+rgb(SHADE)*(.55*np.clip(-n[:,1]*.5+.35-.5*(v[:,2]>.1),0,1))[:,None]);L.append(r.bind(m,['body','chest','neck'],4))
    h=V(*P['head']);hd=union([ell(h+V(0,.035,.03),(.150,.135,.140)),chain([h+V(0,.0,.10),h+V(0,-.025,.20),h+V(0,-.038,.285)],[.082,.052,.030],.04),ell(h+V(.095,-.025,.05),(.075,.075,.085)),ell(h+V(-.095,-.025,.05),(.075,.075,.085))],.045).cut(union([ell(h+V(s*.112,.045,.145),(.030,.026,.040)) for s in(1,-1)],0),.012)
    m=sculpt(hd,h-V(.25,.2,.2),h+V(.25,.25,.36),.0085,4200,FUR,d=SM);m.paint(lambda v,n,c:c*(1-(.6*np.exp(-(v[:,0]/.022)**2)*(v[:,1]>h[1]+.03))[:,None])+rgb(BLUE)*(.6*np.exp(-(v[:,0]/.022)**2)*(v[:,1]>h[1]+.03))[:,None]);L.append(m.bind(r.i('head')))
    L.append(blob(h+V(0,-.022,.312),(.018,.014,.014),'#2a2140').bind(r.i('head')))
    L.append(tube([h+V(s*x*.062,-.062+.012*abs(x)**2,.275-.055*abs(x)) for s,x in[(1,t) for t in np.linspace(-1,1,9)]],.0035,5,'#5a3f78').bind(r.i('head')))
    for s,k in((1,'L'),(-1,'R')):
        c=V(*r.pos[r.i('eye'+k)])
        e=blob(c,(.027,.030,.022),'#ffffff');f=norm(V(s*.75,.02,.66));q=(e.v-c)/np.array([.027,.030,.022]);d=q@f;e.c=np.where((d>.55)[:,None],rgb('#38b6ff'),rgb('#eef4ff'));e.c=np.where((d>.86)[:,None],rgb('#07102e'),e.c);hl=(q-norm(V(s*.45,.6,.66)));e.c=np.where((np.linalg.norm(hl,axis=1)<.34)[:,None],1.,e.c);e.e=np.where((d>.55)&(d<=.86),.45,0.);L.append(e.bind(r.i('eye'+k)))
        L.append(tube([c+V(-s*.030,.012,.030),c+V(s*.004,.034,.022),c+V(s*.036,.030,-.022)],.0055,6,'#2b2350').bind(r.i('head')))
        # cheek marks that glow
        for j in range(2): L.append(tube([h+V(s*(.150-.02*j),-.01-.035*j,.10),h+V(s*(.168-.018*j),.005-.035*j,.055),h+V(s*(.165-.012*j),.03-.035*j,.0)],[.004,.008,.002],5,'#7fd0ff',e=.7).bind(r.i('head')))
        L.append(tube([h+V(s*.03,.130,.13),h+V(s*.055,.172,.06),h+V(s*.05,.180,-.02)],[.003,.009,.002],5,'#7fd0ff',e=.7).bind(r.i('head')))
        b=V(*r.pos[r.i('ear'+k)])
        def ear(u,v,sc=1.,z=0.):
            a=(u-.5)*2;w=.080*(1-v)**.75*sc;return b+V(s*(.065*v)+a*w,(.30*v*sc)-.02,-.02*v+.035*a*a*(1-v)+z)
        for sc,c0,z in((1.,FUR,0.),(.74,PINK,.007)):
            m=sheet(lambda u,v:ear(u,v,sc,z),7,9,c0,True,d=HAIR);vv=np.tile(m.uv[:,1:2],(2,1));m.c=m.c*(1-vv*.75)+rgb('#5a6ee8' if z==0 else '#7a3f98')*vv*.75;L.append(m.bind(r.i('ear'+k)))
        for j in range(5): L.append(tuft(h+V(s*.135,-.01-.028*j,.045-.012*j),V(s*.85,-.42-.10*j,-.42),.15-.010*j,.030,c1='#a9c4ff').bind(r.i('head')))
        for j in range(4): L.append(tuft(b+V(s*(-.03+.02*j),.0,.03),V(s*(.1+.12*j),1,.2),.10,.014).bind(r.i('ear'+k)))
    # crest and layered ruff
    for j in range(7): L.append(tuft(h+V(.02*np.sin(j*2.),.15-.012*j,.05-.045*j),V(.12*np.sin(j*2.4),.75-.12*j,-1),.17,.030,c1='#6f9cff',e=.25).bind(r.i('head')))
    for row,(y,z,R_,n,ln) in enumerate(((.93,.17,.125,15,.20),(.84,.15,.150,17,.23),(.74,.11,.175,18,.25),(.63,.07,.195,16,.24))):
        for a in np.linspace(0,2*np.pi,n,endpoint=False)+row*.2:
            d=V(np.sin(a),0,np.cos(a));f=max(np.cos(a),0);L.append(tuft(V(0,y,z)+d*R_*.72*V(1,1,.9),d*.62+V(0,-.85+.1*g.random(),0),ln*(1+.25*f)*(.9+.2*g.random()),.040,c1=('#a8c0ff' if g.random()<.7 else '#7fb8ff')).bind(r.i('neck' if row<2 else 'chest')))
    for i in range(46):
        a=g.uniform(-2.4,2.4);y=g.uniform(.16,.56);z=-.05-.30*(1-y);d=V(np.sin(a),0,-np.cos(a));p=V(0,y,z)+d*(.185+.02*g.random());L.append(tuft(p,d*.45+V(0,-.9,-.15),.15,.030,c1='#9db8ff').bind(r.i('body')))
    # plume tail
    c=curve(T,30);bones=['body']+[f'tail{i}' for i in range(4)]
    for i in range(30):
        u=i/29;p=c[i];d=norm(c[min(i+1,29)]-c[max(i-1,0)]);x=norm(np.cross(d,V(0,1,0)));y_=np.cross(x,d);w=.050+.105*np.sin(np.pi*min(1,u*.9+.06))
        for a in np.linspace(0,2*np.pi,9,endpoint=False)+i*.35:
            o=x*np.cos(a)+y_*np.sin(a);L.append(r.bind(tuft(p+o*w*.35,d*1.05+o*.62,.20+.13*np.sin(np.pi*u),.036,c0=(FUR if u<.7 else '#cfe0ff'),c1='#4f8cff' if u>.45 else '#a4bcff',droop=.05,e=.30*u),bones,4))
    M=join(L);bake_ao(M,40,.5,.75,floor=0.);write_glb(OUT+'fox.glb',{'fox_body':M},r)
def trinkets():
    c=lathe([(0,-.010),(.060,-.010),(.072,-.006),(.074,0),(.072,.006),(.060,.010),(.056,.007),(0,.007)],28,GOLD,m=1.);star=[gem(.012,.030,4,'#fff0b8') .tf(V(0,.008,0))]
    orb=[gem(.17,.055,6,'#7fd8ff',e=.7).tf((0,-.085,0))]
    for k in range(3): orb.append(tube([rot('x',62*k+18)@rot('z',25*k)@V(np.cos(a),0,np.sin(a))*(.125+.012*k) for a in np.linspace(0,2*np.pi,40,endpoint=False)],.0045,6,GOLD,closed=True,m=1.))
    write_glb(OUT+'trinkets.glb',{'coin':join([c]+star),'orb':join(orb)})
fox();trinkets()
