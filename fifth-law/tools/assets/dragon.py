"""Aetherion, celestial air dragon, and Aquaris, water dragon on the same skeleton (fins, sail and coral antlers instead of crystal and gold).
~9 m nose to tail before scaling. Layers: hide, belly, crystal feathers, gold horns/claws, wing arms + membranes. usage: dragon.py [aquaris]"""
import sys,os; sys.path.insert(0,os.path.dirname(__file__))
from kit import *
OUT=os.path.join(os.path.dirname(__file__),'../../public/assets/')
HIDE,HIDE2,LAV,GOLD,BLUE,ICE='#e9dcc8','#cfc4dc','#5058b8','#ecbe5a','#1f8cff','#6fdcff'
LEATHER,SM=.625,.125
from kit import _flat
AQ='aquaris' in sys.argv;VE='verdian' in sys.argv
def grove(c,n):
    """The same palette grown over by the forest: cream hide turns moss, blue skin turns to leaves, gold to old bronze bark."""
    import colorsys
    mx=c.max(1);mn=c.min(1);d=np.maximum(mx-mn,1e-6);r,g,b=c.T;h=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))/6;s_=d/np.maximum(mx,1e-6);L=(c@V(.3,.59,.11))[:,None]
    ramp=lambda ks:np.stack([np.interp(L[:,0],[0,.10,.32,.62,1],[rgb(k)[i] for k in ks]) for i in range(3)],1)
    cool=(np.clip((h-.50)/.06,0,1)*np.clip((.95-h)/.08,0,1)*np.clip((s_-.18)/.2,0,1))[:,None];warm=(np.clip((.17-h)/.04,0,1)*np.clip((s_-.52)/.12,0,1))[:,None]
    leaf=ramp(['#0e2a16','#1f6b2c','#4fae3a','#b8e05a','#f4ffc0']);bark=ramp(['#1e120c','#3f2917','#7a5230','#b98a52','#f0dcae']);k=np.clip(-n[:,1:2]*1.2+.25,0,1);hide=ramp(['#10201a','#1c4a36','#2c6a48','#4c8f58','#a8d088'])*(1-k)+ramp(['#2a2418','#6a5a38','#a8985e','#e0d49a','#fff8d8'])*k
    return np.clip(hide*(1-cool)*(1-warm)+leaf*cool*(1-warm)+bark*warm,0,1)
def sea(c):
    """Aetherion's painted palette moved under water: violet and blue become teal, gold becomes coral and pearl."""
    import colorsys
    o=np.empty_like(c)
    mx=c.max(1);mn=c.min(1);d=np.maximum(mx-mn,1e-6);r,g,b=c.T;h=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))/6;s_=d/np.maximum(mx,1e-6)
    cool=np.clip((h-.50)/.06,0,1)*np.clip((.95-h)/.08,0,1);warm=np.clip((.17-h)/.04,0,1)
    h2=np.where(cool>.5,.485+(h-.62)*.35,np.where(warm>.5,np.where(s_>.45,.985,.44),h))%1.;sat=np.where(cool>.5,np.clip(s_*1.12,0,1),np.where(warm>.5,np.where(s_>.45,s_*.72,s_*.9),s_));val=np.where(warm>.5,np.where(s_>.45,mx*.95,mx*.98),mx*np.where(s_>.5,1.05,1.))
    i=np.floor(h2*6).astype(int)%6;f=h2*6-np.floor(h2*6);p=val*(1-sat);q=val*(1-f*sat);t=val*(1-(1-f)*sat)
    return np.clip(np.stack([np.choose(i,[val,q,p,p,t,val]),np.choose(i,[t,val,val,q,p,p]),np.choose(i,[p,p,t,val,val,q])],1),0,1)
def build():
    r=Rig();A=r.add
    A('root',(0,0,0));A('body',(0,1.72,0),'root',(0,1.75,.7))
    A('hipb',(0,1.72,-.25),'body',(0,1.66,-.95));A('chest',(0,1.76,.35),'body',(0,1.92,1.0))
    N=[(0,2.02,1.12),(0,2.33,1.44),(0,2.68,1.66),(0,3.02,1.80),(0,3.33,1.95)];hd=V(0,3.55,2.18)
    for i,p in enumerate(N): A(f'neck{i}',p,'chest' if i==0 else f'neck{i-1}',N[i+1] if i<4 else hd)
    A('head',hd,'neck4',hd+V(0,.02,.8));A('jaw',hd+V(0,-.10,.10),'head',hd+V(0,-.2,.72))
    T=[(0,1.68,-1.0),(0,1.60,-1.5),(0,1.46,-2.02),(0,1.30,-2.55),(0,1.14,-3.08),(0,1.02,-3.6),(0,.96,-4.1),(0,.98,-4.6)];te=(0,1.08,-5.15)
    for i,p in enumerate(T): A(f'tail{i}',p,'hipb' if i==0 else f'tail{i-1}',T[i+1] if i<7 else te)
    for s,k in((1,'L'),(-1,'R')):
        F=[V(s*.40,1.62,.72),V(s*.50,1.02,.42),V(s*.50,.40,.62),V(s*.50,.13,.68)]
        A('fu'+k,F[0],'chest',F[1]);A('fl'+k,F[1],'fu'+k,F[2]);A('fm'+k,F[2],'fl'+k,F[3]);A('fp'+k,F[3],'fm'+k,F[3]+V(0,-.05,.25))
        B=[V(s*.36,1.60,-.72),V(s*.50,1.05,-.38),V(s*.50,.52,-.92),V(s*.50,.13,-.80)]
        A('bu'+k,B[0],'hipb',B[1]);A('bl'+k,B[1],'bu'+k,B[2]);A('bm'+k,B[2],'bl'+k,B[3]);A('bp'+k,B[3],'bm'+k,B[3]+V(0,-.05,.25))
        W=[V(s*.30,2.12,.58),V(s*1.25,2.62,.40),V(s*2.55,2.86,.72)]
        A('w0'+k,W[0],'chest',W[1]);A('w1'+k,W[1],'w0'+k,W[2])
        ft=[V(s*5.05,2.92,-.35),V(s*4.35,2.80,-1.55),V(s*3.2,2.66,-2.1)]
        for i,t in enumerate(ft): A(f'f{i}'+k,W[2],'w1'+k,W[2]+(t-W[2])*.5);A(f'g{i}'+k,W[2]+(t-W[2])*.5,f'f{i}'+k,t)
        A('eye'+k,hd+V(s*.135,.115,.27),'head',hd+V(s*.2,.115,.27))
    P=lambda n:r.pos[r.i(n)];L=[]
    nb=[f'neck{i}' for i in range(5)];tb=[f'tail{i}' for i in range(8)];LG=[a+b for a in('fu','fl','fm','fp','bu','bl','bm','bp') for b in 'LR']
    # ---- spine tube ----
    ctr=[(0,3.50,2.12,.20),(0,3.33,1.95,.245),(0,3.02,1.80,.275),(0,2.68,1.66,.33),(0,2.33,1.44,.41),(0,2.02,1.10,.52),(0,1.80,.62,.62),(0,1.74,.10,.55),(0,1.70,-.42,.45),(0,1.67,-.86,.40),(0,1.60,-1.45,.31),(0,1.46,-2.02,.235),(0,1.30,-2.55,.16),(0,1.14,-3.08,.122),(0,1.02,-3.6,.09),(0,.96,-4.1,.062),(0,.98,-4.6,.04),(0,1.08,-5.12,.016)]
    C=curve(ctr,46);body=chain(C[:,:3],C[:,3],.06)
    limbs=[]
    for s in(1,-1):
        k='L' if s>0 else 'R'
        limbs+=[ell((s*.40,1.62,.62),(.27,.46,.40),euler(x=22)),ell((s*.38,1.50,-.60),(.29,.52,.48),euler(x=-28)),ell((s*.27,2.06,.50),(.25,.27,.40)),ell((s*.26,1.72,1.02),(.24,.30,.22))]
        limbs+=[cap(P('fu'+k),P('fl'+k),.27,.185),ell(P('fu'+k)*.45+P('fl'+k)*.55+V(s*.03,0,.06),(.18,.27,.20)),cap(P('fl'+k),P('fm'+k),.19,.125),ell(P('fl'+k)*.65+P('fm'+k)*.35+V(0,0,.03),(.16,.22,.18)),cap(P('fm'+k),P('fp'+k),.125,.135)]
        limbs+=[cap(P('bu'+k)+V(0,-.05,.02),P('bl'+k),.34,.215),ell(P('bu'+k)*.5+P('bl'+k)*.5+V(s*.03,.04,.02),(.25,.38,.36),euler(x=-24)),cap(P('bl'+k),P('bm'+k),.215,.115),ell(P('bl'+k)*.62+P('bm'+k)*.38+V(0,.02,-.04),(.145,.24,.17),euler(x=38)),cap(P('bm'+k),P('bp'+k),.115,.135)]
        for n in('fp','bp'):
            p=P(n+k);limbs.append(ell(p+V(0,-.025,.08),(.175,.105,.20)))
            for a in(-34,-11,12,34): d=rot('y',a*1.)@V(0,0,1);limbs.append(chain([p+V(0,.02,.08)+d*.06,p+d*.25+V(0,.02,.05),p+d*.37+V(0,-.055,.05)],[.075,.072,.052],.02))
            limbs.append(cap(p+V(0,-.02,0),p+V(-s*.03,-.07,-.17),.07,.04))
    # ---- head: long elegant wedge, brow ridges, cheek plates ----
    h=hd;H=[ell(h+V(0,.03,.06),(.215,.215,.27)),chain([h+V(0,.05,.2),h+V(0,.03,.46),h+V(0,.012,.70),h+V(0,-.005,.84)],[.180,.140,.112,.088],.05),ell(h+V(.115,-.03,.05),(.13,.14,.19)),ell(h+V(-.115,-.03,.05),(.13,.14,.19))]
    H+=[chain([h+V(s*.075,.105,.52),h+V(s*.150,.158,.37),h+V(s*.205,.215,.16),h+V(s*.215,.285,-.14)],[.026,.050,.060,.022],.03) for s in(1,-1)]+[ell(h+V(s*.066,.070,.80),(.042,.040,.060)) for s in(1,-1)]+[chain([h+V(0,.17,.24),h+V(0,.150,.5),h+V(0,.120,.76)],[.034,.036,.028],.03)]+[chain([h+V(s*.12,-.055,.30),h+V(s*.115,-.060,.56),h+V(s*.075,-.055,.82)],[.050,.042,.034],.03) for s in(1,-1)]
    hs=union(H,.045).cut(union([ell(h+V(s*.178,.100,.28),(.050,.042,.080),rot('z',s*18)@rot('x',-14)) for s in(1,-1)],0),.022).cut(union([ell(h+V(s*.078,.075,.858),(.017,.015,.030)) for s in(1,-1)],0),.012).cut(rbox(h+V(0,-.165,.55),(.3,.075,.6),.02,euler(x=3)),.02).cut(union([chain([h+V(s*(.135-.05*u),.045-.01*u,.40+.32*u) for u in(0,.5,1)],[.012,.010,.006]) for s in(1,-1)],0),.02)
    trunk=body.u(union(limbs,.09),.13)
    tr=trunk.disp(lambda p:(.012*vnoise(p,5)+.010*np.abs(np.sin(p[:,2]*9+p[:,1]*6+vnoise(p,2)*2))*(np.abs(p[:,0])>.25)).astype(np.float32))
    m=sculpt(tr,(-1.05,-.02,-5.25),(1.05,3.80,2.5),.028,21000,HIDE,d=SCALE)
    def hide(v,n,c):
        up=np.clip(n[:,1]*.5+.5,0,1);nz=vnoise(v,2.2)*.5+.5;ivory=rgb(HIDE);ind=rgb('#5b62c8');dark=rgb('#39409a');x=np.abs(v[:,0])
        spine=np.interp(v[:,2],C[::-1,2],C[::-1,1]);rel=np.clip((v[:,1]-spine)/.45,-1,1);nk=np.clip((v[:,2]-1.0)/.6,0,1)
        b=np.clip(.10+.95*np.clip(rel+.15,0,1)**.8*(1-.35*nk),0,1);haunch=np.exp(-((x-.42)/.22)**2-((v[:,1]-1.55)/.42)**2)*.62;b=np.clip(np.maximum(b,haunch)*(.72+.5*nz),0,.96)[:,None]
        a=ivory*(1-b)+ind*b;dk=np.exp(-(v[:,0]/.16)**2)[:,None]*(np.clip(rel,0,1)[:,None]);a=a*(1-dk*.7)+dark*dk*.7
        leg=np.clip((1.25-v[:,1])/.5,0,1)*(x>.18);w=(leg*(.20+.40*np.clip(-n[:,2],0,1)))[:,None];a=a*(1-w)+rgb('#e0a552')*w;und=np.clip(-n[:,1]-.1,0,1)[:,None]*.35;a=a*(1-und)+rgb('#8a78b8')*und
        # rune-like marbling
        r_=np.abs(vnoise(v,3.1)+.5*vnoise(v,6.3));line=np.exp(-(r_/.05)**2)*np.clip(b[:,0]*1.4-.3,0,1);return np.clip(a*(.9+.16*nz[:,None])*(1-line[:,None])+rgb('#8fd4ff')*line[:,None],0,1)
    m.paint(hide);r.bind(m,['hipb','chest']+nb+tb+LG,5,None);L.append(m)
    hm=sculpt(hs,h-V(.38,.35,.3),h+V(.38,.45,1.08),.0110,9000,HIDE,d=SCALE);hm.paint(lambda v,n,c:c*(1-(.35*np.clip(-n[:,1],0,1))[:,None])+rgb('#a88fc0')*(.25*np.clip(-n[:,1],0,1))[:,None]);hm.d[:]=SM;hm.paint(lambda v,n,c:c*(1-np.outer(np.clip((np.abs(v[:,0])-.10)/.08,0,1)*np.exp(-((v[:,2]-h[2]-.28)/.13)**2-((v[:,1]-h[1]-.10)/.09)**2),[.72,.62,.38])))
    def bridge(v,n,c):
        g=np.exp(-(v[:,0]/.045)**2)*(v[:,1]>h[1]+.08)*(v[:,2]>h[2]+.1);return c*(1-g[:,None]*.6)+rgb('#e6b862')*g[:,None]*.6
    hm.paint(bridge);r.bind(hm,['head'],2);L.append(hm)
    ju=union([chain([h+V(0,-.135,.06),h+V(0,-.165,.36),h+V(0,-.165,.62),h+V(0,-.15,.77)],[.135,.115,.100,.078],.04),ell(h+V(.1,-.11,.05),(.05,.085,.12)),ell(h+V(-.1,-.11,.05),(.05,.085,.12)),chain([h+V(0,-.22,.62),h+V(0,-.33,.72)],[.045,.010])],.04).cut(rbox(h+V(0,-.045,.55),(.3,.068,.45),.02),.02)
    jm=sculpt(ju,h-V(.3,.35,.15),h+V(.3,.1,.95),.0125,3600,HIDE,d=SM).bind(r.i('jaw'));L.append(jm)
    tg=sculpt(chain([h+V(0,-.115,.15),h+V(0,-.105,.45),h+V(0,-.10,.66)],[.05,.045,.018],.02),h-V(.1,.2,0),h+V(.1,.02,.75),.014,500,'#c0567a').bind(r.i('jaw'));L.append(tg)
    # teeth
    for s in(1,-1):
        for i,z in enumerate(np.linspace(.32,.86,9)):
            w=.150-.075*((z-.3)/.55)**1.6;ln=(.085 if i in(6,) else .060 if i in(3,8) else .046);L.append(lathe([(.0165,-.02),(.011,ln*.5),(0,ln)],7,'#fffaf0',d=SM).tf(h+V(s*w*.92,-.083,z),rot('x',172)@rot('z',s*4)).bind(r.i('head')))
        for i,z in enumerate(np.linspace(.36,.74,7)):
            w=.118-.055*((z-.3)/.5)**1.6;ln=.075 if i==5 else .045;L.append(lathe([(.0145,-.02),(.009,ln*.5),(0,ln)],7,'#fffaf0',d=SM).tf(h+V(s*w*.92,-.105,z),rot('x',-6)).bind(r.i('jaw')))
    # eyes
    for s,k in((1,'L'),(-1,'R')):
        c=P('eye'+k)+V(s*.012,0,.012);t=np.linspace(-np.pi/2,np.pi/2,16);e=lathe([(max(np.cos(a),0)*.046,np.sin(a)*.046) for a in t],24,'#3fc4ff',e=.5);f=norm(V(s*1.,.08,.42));q=e.v/.046;d=q@f;side=norm(np.cross(f,V(0,1,0)));sl=np.abs(q@side)
        e.c=np.where((d<.55)[:,None],rgb('#0b1c4a'),e.c*(1.1-.5*(q[:,1:2]*.5+.5)));e.c=np.where(((sl<.13)&(d>.55))[:,None],rgb('#02040c'),e.c);e.e=np.where((d>.55)&(sl>=.13),.62,0.);L.append(e.tf(c,rot('x',16),(.8,.86,1.40)).bind(r.i('eye'+k)))
    # ---- belly plates ----
    plate_path=curve([(0,3.36,2.10,.12),(0,3.12,1.99,.13),(0,2.80,1.86,.19),(0,2.46,1.68,.25),(0,2.06,1.46,.33),(0,1.66,1.10,.40),(0,1.30,.62,.40),(0,1.22,.10,.34),(0,1.27,-.42,.27),(0,1.33,-.95,.17),(0,1.30,-1.5,.13),(0,1.25,-2.0,.10),(0,1.14,-2.5,.075),(0,1.02,-3.0,.055)],40)
    for i in range(len(plate_path)-1):
        p,q=plate_path[i,:3],plate_path[i+1,:3];d=norm(q-p);w=plate_path[i,3];nn=norm(np.cross(d,V(1,0,0)));ln=np.linalg.norm(q-p)
        # plates sit just outside the hide: march to the surface
        t=np.linspace(-.35,.55,180);pts=(p+t[:,None]*nn).astype(np.float32);dd=body(pts);si=np.argmin(np.abs(dd));base=p+nn*(t[si]+.0)
        def f(u,v,base=base,d=d,nn=nn,w=w,ln=ln): x=(u-.5)*2;return base+V(1,0,0)*x*w+d*(v*ln*1.35-.1*ln*(1-x*x))+nn*(.03+.026*v-.13*w/.25*(x*x)**1.15)
        m=sheet(f,11,5,'#f3dcae',True,d=SM);vv=np.tile(m.uv[:,1:2],(2,1));m.c=np.where(vv>.80,rgb('#d9a04a'),m.c*(.62+.46*vv));r.bind(m,['hipb','chest']+nb+tb[:5],6);L.append(m)
    # ---- crystal feathers along the spine: layered blades pearl -> blue tip ----
    def blade(p,d,ln,w,side,th=.10,c0='#f6f4ff',c1=BLUE,e=.5,n=5):
        """Curved lance-shaped blade with a raised keel."""
        ln=ln*1.42;w=w*1.75;d=norm(np.asarray(d,float));side=norm(np.asarray(side,float)-d*(np.asarray(side,float)@d));k=np.cross(side,d);U=np.linspace(0,1,n+1);v=[];f=[];col=[];em=[]
        for u in U:
            ww=w*(np.sin(np.pi*min(u*.86+.14,1.))**.9)*(1-.25*u);b=p+d*ln*u+k*ln*.12*u*u
            for x,z in((-1,0),(0,1),(1,0),(0,-1)): v.append(b+side*ww*x+k*ww*th*3.2*z)
            t_=np.clip((u-.22)/.6,0,1);gl_=rgb(c1);ke=rgb(c0)*(1-t_)+np.clip(gl_*1.0+.12,0,1)*t_;ed=rgb('#f2c878')*(1-t_)+np.clip(gl_*.8+.30,0,1)*t_
            col+=[ed,ke,ed,ke];em+=[e*t_*.7,e*t_*1.0,e*t_*.7,e*t_*1.0]
        for i in range(n):
            for j in range(4): a=i*4+j;b=i*4+(j+1)%4;f+=[[a,b,b+4],[a,b+4,a+4]]
        m=Mesh(v,f,None,np.array(col));V_=m.v[m.f].reshape(-1,3);fn=norm(np.cross(m.v[m.f[:,1]]-m.v[m.f[:,0]],m.v[m.f[:,2]]-m.v[m.f[:,0]]));
        if np.sum(fn*(m.v[m.f].mean(1)-m.v.mean(0)))<0: m.f=m.f[:,::-1];fn=-fn
        cc=m.c[m.f].reshape(-1,3);ee=np.array(em)[m.f].ravel();return Mesh(m.v[m.f].reshape(-1,3),np.arange(len(m.f)*3),np.repeat(fn,3,0),np.clip(cc*np.repeat(.86+.28*(np.arange(len(m.f))%2),3)[:,None],0,1),ee,.0)
    if VE:
        lance=blade
        def blade(p,d,ln,w,side,th=.10,c0='#f6f4ff',c1=BLUE,e=.5,n=5):
            """A broad living leaf: cupped, with a midrib and side veins."""
            if c0[:2]=='#f' and c0!='#f6f4ff': return lance(p,d,ln,w,side,th,c0,c1,e,n)
            big=p[1]>2.9 and p[2]>1.2 and ln>.5;ln=ln*(.82 if big else 1.30);w=max(w*(1.7 if big else 3.1),ln*.17);d=norm(np.asarray(d,float));side=norm(np.asarray(side,float)-d*(np.asarray(side,float)@d));k=np.cross(side,d);p=np.asarray(p,float)
            f=lambda u,v:p+d*ln*v+k*(ln*.16*v*v-.35*w*(2*u-1)**2+.0)+side*w*(2*u-1)*np.sin(np.pi*min(1.,.10+v*.90))**.75
            m=sheet(f,7,9,'#ffffff',True,d=SM);q=np.vstack([m.uv]*2);x=np.abs(q[:,0]*2-1);ve=np.clip(np.cos((q[:,1]*7-x*1.6)*2*np.pi),0,1)**3;m.c=np.outer(1-q[:,1],rgb('#2b45b0'))+np.outer(q[:,1],rgb(c1));m.c=np.clip(m.c*(.72+.5*(1-x)**3+.25*ve)[:,None],0,1);m.e=.05+.10*e*q[:,1];return m
    top=curve([(0,3.62,1.98,.62),(0,3.34,1.74,.74),(0,3.02,1.54,.74),(0,2.72,1.30,.66),(0,2.56,1.0,.56),(0,2.42,.60,.40),(0,2.28,.16,.32),(0,2.14,-.40,.46),(0,2.05,-.9,.56),(0,1.88,-1.5,.62),(0,1.66,-2.05,.60),(0,1.45,-2.6,.56),(0,1.25,-3.1,.52),(0,1.10,-3.6,.50),(0,1.0,-4.1,.50),(0,1.0,-4.6,.52)],25);sb=['hipb','chest']+nb+tb
    for i in range(0 if AQ else len(top)-1):
        p=top[i,:3];d=norm(top[i+1,:3]-p);ln=top[i,3]*(1+.14*np.sin(i*2.1));up=norm(np.cross(V(1,0,0),d)*-1);up=up if up[1]>-.2 else -up
        L.append(r.bind(blade(p-up*.10,d*1.0+up*.62,ln*1.2,ln*.17,(1,0,0),c1=ICE if i%2 else '#4fb6ff',e=.62),sb,6))
        for s in(1,-1): L.append(r.bind(blade(p-up*.16+V(s*.11,0,0),d+up*.30+V(s*.55,0,0),ln*.95,ln*.15,np.cross(d,up)+up*.4*s,c1=('#4aa8ff' if i%2 else ICE),e=.55),sb,6))
    def fin(root,tip,nu=9,nv=7,joints=None,rays=6,c0='#5058b8',c1=ICE,one=None,ray='#ecbe5a'):
        """Translucent webbed fin between a root curve and a tip curve, with raised rays."""
        f=lambda u,v:V(*root(u))*(1-v)+V(*tip(u))*v+V(0,0,0)
        scal=lambda u:1-.13*abs(np.sin(np.pi*u*rays))**.6
        ff=lambda u,v:f(u,v*(1.13-.26*(1-abs(np.sin(np.pi*u*rays+np.pi/2)))))
        m=sheet(ff,nu,nv,'#ffffff',True);q=np.vstack([m.uv]*2)[:,1];m.c=np.outer(1-q,rgb(c0))+np.outer(q,rgb(c1));m.c*=(.82+.25*np.abs(np.cos(np.pi*np.vstack([m.uv]*2)[:,0]*rays)))[:,None];m.e=.10+.45*q**2;m.d[:]=SM;P_=[m]
        for i in range(rays+1):
            u=i/rays;P_.append(tube([ff(u,x) for x in np.linspace(0,1.0,7)],.020*(1-np.linspace(0,1,7))**.7+.004,5,ray,d=SM))
        for x in P_: L.append(r.bind(x,joints,5) if one is None else x.bind(r.i(one)))
    if AQ:
        n_=len(top);tp=lambda u:np.array([np.interp(u*(n_-1),range(n_),top[:,k]) for k in range(4)])
        upv=lambda u:(lambda d:norm(np.cross(V(1,0,0),d)*-1))(norm(tp(min(u+.02,1))[:3]-tp(max(u-.02,0))[:3]))
        hgt=lambda u:.30+.62*np.exp(-((u-.12)/.10)**2)+.42*np.exp(-((u-.50)/.16)**2)+.25*np.exp(-((u-.8)/.1)**2)
        for a,b,nr in((.0,.30,7),(.30,.42,3),(.42,.74,9),(.74,.97,7)):
            g_=lambda t,a=a,b=b:a+(b-a)*t
            fin(lambda t:tp(g_(t))[:3]-upv(g_(t))*.10,lambda t:tp(g_(t))[:3]+(lambda o:o if o[1]>-.2 else -o)(upv(g_(t)))*hgt(g_(t))+norm(tp(min(g_(t)+.02,1))[:3]-tp(max(g_(t)-.02,0))[:3])*hgt(g_(t))*.55,nr*3+1,6,sb,nr)
        for s in(1,-1):
            # fluke: two broad lobes, side fins on the tail and hips, whisker barbels
            fin(lambda t:V(0,1.0,-4.35-.75*t),lambda t:V(s*(.55+1.05*np.sin(np.pi*min(t*.75+.12,1))),1.02+.16*t,-4.55-1.55*t),16,7,None,5,one='tail7')
            fin(lambda t:V(s*.10,1.30-.05*t,-2.4-.5*t),lambda t:V(s*(.62-.1*t),1.38,-3.0-.55*t),10,6,['tail3','tail4'],3)
            for j in range(2):
                t=np.linspace(0,1,14);a0=h_=hd+V(s*.075,-.05-.03*j,.74-.14*j);q=[a0+V(s*(.50+.18*j)*np.sin(u*1.7),-.10*u-.35*u*u+.22*u**3,-.55*u-(.35+.2*j)*u*u) for u in t];m=tube(q,.022*(1-t)**.7+.004,6,'#ecbe5a',d=SM);m.e=np.append(np.repeat(t,6),[0,1])*.5;L.append(m.bind(r.i('head')))
    for s in(() if AQ else(1,-1)): # long tail plumes
        for j,a in enumerate((6,20,36,54)): L.append(blade(V(0,1.02+.01*j,-4.80-.10*(3-j)),V(s*np.sin(np.radians(a)),.30+.05*j,-np.cos(np.radians(a))),1.25-.16*j,.075,(np.cos(np.radians(a)),0,s*np.sin(np.radians(a))),c1=ICE,e=.65,n=7).bind(r.i('tail7' if j<3 else 'tail6')))
        for j in range(3):
            a0=V(s*.05,1.0,-4.3-.25*j);t=np.linspace(0,1,14);q=[a0+V(s*(.55+.18*j)*np.sin(u*2.3),.10*u+(.45+.2*j)*u*u,-(1.55-.2*j)*u) for u in t];m=tube(q,.030*(1-t)**.8+.003,6,'#f3dfb0',e=0.,d=SM);m.c=np.clip(np.outer(1-np.repeat(t,6).tolist().__len__()*0-np.append(np.repeat(t,6),[0,1]),rgb('#f3dfb0'))+np.outer(np.append(np.repeat(t,6),[0,1]),rgb(ICE)),0,1);m.e=np.append(np.repeat(t,6),[0,1])*.6;L.append(m.bind(r.i('tail7' if j==0 else 'tail6')))
    # crown: swept gold horns + crystal mane + cheek blades
    if AQ:
        h=hd
        for s in(1,-1):
            # coral antlers: a curved beam with forked tines
            for (o,d0,d1,ln,w,forks) in(((.11,.22,.04),(.30,.55,-1),(.42,.95,-.75),.98,.055,(.42,.66,.84)),((.18,.15,-.04),(.60,.10,-1),(.66,.45,-1),.60,.040,(.5,.78))):
                a=h+V(s*o[0],o[1],o[2]);d0=norm(V(s*d0[0],d0[1],d0[2]));d1=norm(V(s*d1[0],d1[1],d1[2]));t=np.linspace(0,1,14);pt=[a-d0*.08+(d0*(u-u*u*.5)+d1*u*u*.5)*ln for u in t];L.append(tube(pt,w*(1-t)**.6+.006,8,GOLD,d=SM).bind(r.i('head')))
                for q,f_ in enumerate(forks):
                    b=pt[int(f_*13)];dd=norm(d1*.5+V(s*(.55 if q%2 else -.10),.75,.35 if q%2 else -.1));u=np.linspace(0,1,7);m=tube([b+dd*.27*(1-.2*q)*x+V(0,.05*x*x,0) for x in u],w*.62*(1-u)**.6+.005,6,GOLD,d=SM);m.e=np.append(np.repeat(u,6),[0,1])*.35;L.append(m.bind(r.i('head')))
            # ear fans and cheek frills
            fin(lambda t:h+V(s*(.19-.03*t),.13-.24*t,-.02-.02*t),lambda t:h+V(s*(.52+.24*np.sin(np.pi*t)),.52-.78*t,-.50-.28*np.sin(np.pi*t)),16,7,None,5,one='head')
            fin(lambda t:h+V(s*.12,-.15-.03*t,.05+.32*t),lambda t:h+V(s*(.33-.10*t),-.46+.06*t,-.26+.36*t),10,5,None,3,one='jaw')
            for pts,w in(([(.070,.150,.56),(.150,.205,.38),(.215,.268,.16),(.235,.345,-.16)],.034),):
                q=curve([h+V(s*a,b,c_) for a,b,c_ in pts],14);u=np.linspace(0,1,len(q));L.append(tube(q,w*np.sin(np.pi*np.clip(u*.8+.16,0,1))**.8+.002,8,'#dfe6ff',d=SM).bind(r.i('head')))
    if VE:
        h=hd
        def raw(m): m.raw=True;return m
        for s in(1,-1): # a young tree's crown: branching antlers with leaves and blossoms
            for (o,d0,d1,ln,w,forks) in(((.12,.22,.02),(.55,.85,-.35),(.30,1.,-.55),1.35,.075,(.30,.48,.66,.82)),((.19,.12,-.06),(.95,.35,-.55),(.85,.75,-.55),.80,.050,(.45,.72))):
                a=h+V(s*o[0],o[1],o[2]);d0=norm(V(s*d0[0],d0[1],d0[2]));d1=norm(V(s*d1[0],d1[1],d1[2]));t=np.linspace(0,1,16);pt=[a-d0*.08+(d0*(u-u*u*.5)+d1*u*u*.5)*ln+V(s*.05*np.sin(u*7),0,.04*np.sin(u*9)) for u in t];L.append(tube(pt,w*(1-t)**.55+.010,8,GOLD,d=SM).bind(r.i('head')))
                tw=[(pt[-1],norm(d1))]
                for q,f_ in enumerate(forks):
                    b=pt[int(f_*15)];dd=norm(d1*.4+V(s*(.85 if q%2 else -.40),.60,.50 if q%2 else -.35));u=np.linspace(0,1,7);l=.46*(1-.12*q)*(ln/1.35)**.5;L.append(tube([b+dd*l*x+V(0,.10*x*x,0) for x in u],w*.62*(1-u)**.6+.007,6,GOLD,d=SM).bind(r.i('head')));tw.append((b+dd*l+V(0,.10,0),dd))
                for q,(b,dd) in enumerate(tw):
                    for j in range(4): a_=j*1.57+q;L.append(blade(b-dd*.05,dd*.5+V(np.cos(a_),.25,np.sin(a_)),.17,.030,(np.sin(a_),0,-np.cos(a_)),c1=ICE if j%2 else BLUE).bind(r.i('head')))
                    if q%2==0:
                        for j in range(5): a_=j*1.2566;L.append(raw(blob(b+V(np.cos(a_)*.062,.05,np.sin(a_)*.062),.052,'#ff9ccb',(1,.6,1),e=.25).bind(r.i('head'))))
                        L.append(raw(blob(b+V(0,.075,0),.034,'#ffe27a',e=.7).bind(r.i('head'))))
    for s in(() if AQ or VE else(1,-1)):
        for (o,dirs,ln,w) in(((.115,.22,.04),[(.25,.35,-1),(.32,.62,-1)],1.10,.062),((.185,.14,-.04),[(.55,.06,-1),(.55,.22,-1)],.80,.050),((.19,.02,-.02),[(.65,-.20,-1),(.60,-.10,-1)],.52,.038)):
            a=h+V(s*o[0],o[1],o[2]);d0=norm(V(s*dirs[0][0],dirs[0][1],dirs[0][2]));d1=norm(V(s*dirs[1][0],dirs[1][1],dirs[1][2]));t=np.linspace(0,1,14);pt=[a-d0*.08+(d0*(u-u*u*.5)+d1*u*u*.5)*ln for u in t];m=tube(pt,w*(1-t)**.75+.002,8,GOLD,m=.85);m.c*=np.where(np.repeat(np.arange(14)%2,8).tolist()+[0,0],.80,1.06)[:,None];L.append(m.bind(r.i('head')))
    for s in(() if AQ else(1,-1)):
        for j in range(8): # swept mane, two rows
            a=-.30+j*.27;L.append(blade(h+V(s*(.13+.05*np.sin(max(a,0))),.17-.060*j,-.02+.012*j),V(s*(.28+.10*j),.62-.17*j,-1.1),.80-.045*j,.075,(0,1,.2),c1=(ICE if j%2 else '#4fb6ff'),e=.6).bind(r.i('head')))
            if j<6: L.append(blade(h+V(s*(.06+.05*np.sin(max(a,0))),.20-.05*j,-.12),V(s*(.16+.09*j),.50-.13*j,-1.1),.98-.05*j,.080,(0,1,.2),c1=(BLUE if j%2 else ICE),e=.6).bind(r.i('neck4')))
        for j in range(4): L.append(blade(h+V(s*.115,-.17,.06+.11*j),V(s*.42,-.60,-.75),.36-.045*j,.044,(0,1,0),c1=ICE,e=.5).bind(r.i('jaw')))
        if VE:
            for j in range(9): b=h+V(s*(.10+.012*j),-.20-.012*j,.62-.10*j);L.append(tube(curve([b,b+V(s*.04,-.14,-.05),b+V(s*(.02+.02*np.sin(j)),-.30-.05*(j%3),-.12)],7),np.linspace(.018,.004,7),5,'#4f7fe6' if j%2 else '#6fdcff',d=SM).bind(r.i('jaw')))
            for x,y,z,q in((.20,.10,-.10,.07),(.17,.18,-.02,.05),(.24,.02,-.22,.06)): L.append(raw(lathe([(0,0),(q*.4,0),(q*.35,q*.8),(q*1.1,q*.9),(q*.7,q*1.4),(0,q*1.6)],10,'#ff8a5c',e=.15).tf(h+V(s*x,y,z),rot('z',-s*50)).bind(r.i('head'))))
            continue
        # gold brow plate, cheek guard and snout filigree
        for pts,w,bn in(([(.070,.150,.56),(.150,.205,.38),(.215,.268,.16),(.235,.345,-.16)],.030,'head'),([(.150,.030,.50),(.215,.030,.24),(.235,.075,-.02),(.215,.16,-.20)],.024,'head'),([(.055,.125,.78),(.098,.085,.66),(.128,.050,.48)],.014,'head')):
            q=curve([h+V(s*a,b,c_) for a,b,c_ in pts],14);u=np.linspace(0,1,len(q));L.append(tube(q,w*np.sin(np.pi*np.clip(u*.8+.16,0,1))**.8+.002,8,GOLD,m=.9).bind(r.i(bn)))
        for j in range(4): L.append(blade(h+V(s*.215,.045-.055*j,.10-.05*j),V(s*.55,-.08-.18*j,-1),.40-.04*j,.058,(0,1,0),c0='#f0be62',c1='#fff0c0',e=0.).bind(r.i('head')))
        # brow armour and nose horn
        for j in range(3): L.append(blade(h+V(s*(.105+.028*j),.205+.004*j,.40-.12*j),V(s*(.10+.12*j),.42,-1),.30+.07*j,.044,(1,0,0),c0='#f2c877',c1='#ffe6a8',e=0.).bind(r.i('head')))
    if not AQ: L.append(blade(h+V(0,.135,.74),V(0,.80,-.55),.15,.060,(1,0,0),c0='#f2c877',c1='#fff0c8',e=0.).bind(r.i('head')));L.append(blade(h+V(0,.165,.55),V(0,.7,-.7),.17,.038,(1,0,0),c0='#f2c877',c1='#fff0c8',e=0.).bind(r.i('head')))
    # limb crystals: shoulders, elbows, hocks
    def armor(pts,w,bones,bend=.02):
        """Gold filigree strip hugging the hide."""
        P_=[];ctr_=lambda q:V(0,np.interp(q[2],C[::-1,2],C[::-1,1]),q[2])
        for q in curve(pts,14):
            q=np.asarray(q,float);o=norm(q-ctr_(q));t=np.linspace(.45,-.35,160);dd=trunk((q+t[:,None]*o).astype(np.float32));i=int(np.argmax(dd<=0));P_.append(q+o*(t[i]+bend))
        u=np.linspace(0,1,14);return r.bind(tube(P_,w*np.sin(np.pi*np.clip(u*.86+.10,0,1))**.7+.004,7,GOLD,m=.85),bones,4)
    for s,k in((1,'L'),(-1,'R')):
        BF=['chest','fu'+k,'fl'+k];BB=['hipb','bu'+k,'bl'+k]
        if AQ:
            for a,b,j_,bn in((P('fl'+k),P('fm'+k),'fl'+k,.40),(P('bl'+k),P('bm'+k),'bl'+k,.44)): fin(lambda t,a=a,b=b:a+(b-a)*(.02+.75*t)+V(s*.03,0,-.10),lambda t,a=a,b=b,bn=bn:a+(b-a)*(.02+.75*t)+V(s*.16,.20-.22*t,-.12-bn*np.sin(np.pi*min(t*.7+.2,1))),13,5,None,4,one=j_)
            for n in('fp','bp'):
                p=P(n+k)
                for a in(-34,-11,12,34):
                    d=rot('y',a*1.)@V(0,0,1);b=p+d*.36+V(0,-.035,.05);u=np.linspace(0,1,7);L.append(tube([b-d*.05+V(0,.025,0)+d*.20*x+V(0,-.08*x*x+.02*x,0) for x in u],.046*(1-u)**.65+.002,8,'#e8f4ff',d=SM).bind(r.i(n+k)))
            # glowing lateral line: rows of light spots, like deep sea animals
            for j,z in enumerate(np.linspace(1.15,-3.4,24)):
                y=np.interp(z,C[::-1,2],C[::-1,1]);R_=np.interp(z,C[::-1,2],C[::-1,3]);L.append(r.bind(blob((s*(R_+.012)*.97,y+R_*.22,z),.030+.014*(j%3==0),'#8fd4ff',(.5,1,1.3),e=.8),['hipb','chest']+nb+tb,5))
            continue
        for j in range(2):
            L.append(blade(P('fu'+k)+V(s*.22,.18-.34*j,-.06-.05*j),V(s*.40,.30-.1*j,-1),.52-.06*j,.085,(0,1,0),c1=ICE,e=.55).bind(r.i('fu'+k)));L.append(blade(P('bu'+k)+V(s*.27,.20-.30*j,-.10),V(s*.36,.22-.08*j,-1),.55-.07*j,.085,(0,1,0),c1='#4fb6ff',e=.55).bind(r.i('bu'+k)))
        for j in range(4): L.append(blade(P('fl'+k)+V(s*.05,.02-.15*j,-.14+.05*j),V(s*.25,.45,-1),.50-.07*j,.062,(1,0,0),c1=ICE,e=.6).bind(r.i('fl'+k)))
        for j in range(3): L.append(blade(P('bm'+k)+V(0,.10-.13*j,-.08+.02*j),V(s*.15,.6,-1),.42-.08*j,.052,(1,0,0),c1=ICE,e=.6).bind(r.i('bm'+k)))
        # chest harness of gold scrollwork around a great blue crystal
        gp=V(s*.44,1.86,1.02);o=norm(V(s*.72,.02,.70));t=np.linspace(.4,-.4,160);dd=trunk((gp+t[:,None]*o).astype(np.float32));gp=gp+o*(t[int(np.argmax(dd<=0))]+.02);Q=np.stack([norm(np.cross(V(0,1,0),o)),norm(np.cross(o,norm(np.cross(V(0,1,0),o)))),o],1)
        dm=_flat(np.array([(0,.20,0),(.115,0,0),(0,-.20,0),(-.115,0,0),(0,.075,.075),(.045,0,.075),(0,-.075,.075),(-.045,0,.075)]),[(0,4,5),(0,5,1),(1,5,6),(1,6,2),(2,6,7),(2,7,3),(3,7,4),(3,4,0),(4,5,6,7)[::-1]],c=rgb('#2a9cff'),e=.55);dm.c=np.clip(dm.c*np.repeat([.7,1.0,.8,.6,.5,.7,1.1,1.5,1.8],[3]*8+[4])[:,None],0,1);L.append(dm.tf(gp+o*.02,Q).bind(r.i('chest')))
        rim=[gp+o*.03+Q@V(x,y,0) for x,y in((0,.225),(.068,.11),(.132,0),(.068,-.11),(0,-.225),(-.068,-.11),(-.132,0),(-.068,.11))];L.append(tube(rim,.026,7,GOLD,closed=True,m=1.).bind(r.i('chest')))
        for (a,b,c_,w) in(((.38,2.06,.95),(.40,2.22,.72),(.34,2.36,.45),.040),((.50,1.86,.88),(.62,1.92,.62),(.60,2.02,.36),.034),((.42,1.64,1.0),(.56,1.50,.80),(.62,1.36,.58),.036),((.30,2.05,1.12),(.24,2.26,1.18),(.12,2.42,1.26),.028),((.30,1.66,1.14),(.20,1.48,1.10),(.06,1.38,1.02),.030)): L.append(armor([V(s*q[0],q[1],q[2]) for q in(a,b,c_)],w,BF))
        for (a,b,c_,w) in(((.60,1.86,-.40),(.70,1.62,-.58),(.66,1.34,-.50),.034),((.58,1.72,-.85),(.70,1.52,-.72),(.72,1.28,-.58),.030),((.52,1.98,-.62),(.58,1.86,-.92),(.48,1.74,-1.16),.028)): L.append(armor([V(s*q[0],q[1],q[2]) for q in(a,b,c_)],w,BB))
        # shin guards
        for (n0,n1,rr) in(('fl','fm',.185),('bl','bm',.205)):
            a,b=P(n0+k),P(n1+k);d=norm(b-a);o=norm(V(s*.35,0,1)-d*(V(s*.35,0,1)@d))
            for j in range(3):
                q=a+(b-a)*(.10+.27*j);L.append(blade(q+o*(rr*(.90-.16*j))-d*.08,d*1.0+o*.10,.30-.03*j,.085-.012*j,np.cross(d,o),c0='#eebb5c',c1='#ffe9b0',e=0.,th=.16).bind(r.i(n0+k)))
        for n in('fp','bp'):
            p=P(n+k)
            for a in(-34,-11,12,34):
                d=rot('y',a*1.)@V(0,0,1);b=p+d*.36+V(0,-.035,.05);u=np.linspace(0,1,7);m=tube([b-d*.05+V(0,.025,0)+d*.24*x+V(0,-.095*x*x+.02*x,0) for x in u],.050*(1-u)**.65+.002,8,'#bfeaff',d=SM);uu=np.append(np.repeat(u,8),[0,1]);m.c=np.outer(1-uu,rgb('#4aa8e8'))+np.outer(uu,rgb('#f2fcff'));m.e=.10+.25*uu;L.append(m.bind(r.i(n+k)));L.append(tube([b-d*.06+np.cross(d,V(0,1,0))*np.cos(t_)*.052+V(0,.02+np.sin(t_)*.048,0) for t_ in np.linspace(0,6.283,10,endpoint=False)],.012,5,GOLD,closed=True,m=.9).bind(r.i(n+k)))
    # ---- wings ----
    for s,k in((1,'L'),(-1,'R')):
        w0,w1,w2=P('w0'+k),P('w1'+k),P('w2'+k) if 'w2'+k in r.names else P('f0'+k);tips=[r.tip[r.i(f'g{i}'+k)] for i in range(3)]
        arm=union([cap(w0-V(s*.12,.14,0),w0,.25,.215),cap(w0,w0+(w1-w0)*.5+V(0,-.03,0),.215,.19),cap(w0+(w1-w0)*.5+V(0,-.03,0),w1,.19,.125),cap(w1,w1+(w2-w1)*.35,.145,.135),cap(w1+(w2-w1)*.35,w2,.135,.115),ball(w2,.135)],.07)
        m=sculpt(arm,np.minimum(w0,w2)-.35,np.maximum(w0,w2)+.35,.026,2200,HIDE,d=SCALE);m.paint(lambda v,n,c:c*(1-.4*np.clip(-n[:,1:2],0,1)));r.bind(m,['chest','w0'+k,'w1'+k],5);L.append(m)
        def fing(i,u,sag=.0): 
            a,b=w2,tips[i];p=a+(b-a)*u;return p+V(0,.34*np.sin(u*np.pi)*(1-.15*i),0)+V(0,0,(.34,.22,.08)[i]*np.sin(u*np.pi))
        for i in range(3):
            u=np.linspace(0,1,12);m=tube([fing(i,x) for x in u],.082*(1-u)**.65+.010,8,GOLD,m=.85);r.bind(m,[f'f{i}'+k,f'g{i}'+k],6);L.append(m)
        # beaked wrist crest
        u=np.linspace(0,1,10);bk=curve([w2+V(-s*.10,.0,-.10),w2+V(s*.0,.16,.08),w2+V(s*.10,.24,.32),w2+V(s*.12,.16,.58),w2+V(s*.11,.02,.70)],10);L.append(tube(bk,.115*(1-u)**.6+.004,9,'#f0cf90',d=SM).bind(r.i('w1'+k)));L.append(tube(bk+V(0,.065,0)*(1-u)[:,None],.050*(1-u)**.6+.004,7,GOLD,m=.9).bind(r.i('w1'+k)))
        for j in range(0 if AQ else 4): L.append(blade(w2+V(s*(.04-.05*j),.08,-.02),V(s*(.55-.25*j),.65,-.75),.62-.07*j,.062,(1,0,.3*s),c1=ICE,e=.6).bind(r.i('w1'+k)))
        for a,b,j_,rr in((w0,w1,'w0'+k,.205),(w1,w2,'w1'+k,.140)):
            q=[a+(b-a)*x+V(0,rr*.62,rr*.60) for x in np.linspace(.04,.98,12)];L.append(tube(q,.040*np.sin(np.pi*np.linspace(.12,.9,12))+.012,7,GOLD,m=.85).bind(r.i(j_)))
        root=V(s*.34,1.86,-.62)
        def tint(m,uv,i0,warm=0.):
            u,v=uv[:,0],uv[:,1];nz=vnoise(np.stack([u*3+i0,v*3,0*u],1),1.7);mid=np.sin(np.pi*u);w=np.clip(warm*(.35+.9*v)+.55*np.clip(v-.78,0,1)*4+.35*(1-mid)**2+.18*nz,0,1)[:,None]
            c=rgb('#3a3aa8')*(1-v)[:,None]+rgb('#4f7fe6')*v[:,None];c=c*(1+.35*nz[:,None])*(.75+.5*mid[:,None]);c=c*(1-w)+rgb('#eba04a')*w;m.c=np.clip(c,0,1);m.e=np.clip(.10+.16*mid*(1-w[:,0]),0,1);m.d[:]=SM
        g=np.random.default_rng(5)
        def trim(f,joints,i0,nb_=7):
            q=np.array([f(x,1.) for x in np.linspace(0,1,17)]);L.append(r.bind(tube(q,.024,6,GOLD,m=.85),joints,3.2))
            # forked lightning veins glowing through the skin
            for b in range(nb_):
                side=b%2;uu=.04 if side else .96;vv=.18+.70*(b+.5)/nb_;hd_=(.10 if side else -.10);pts=[(uu,vv)]
                for j in range(8): uu+=hd_*(.6+.6*g.random());vv+=g.uniform(-.075,.085);pts.append((np.clip(uu,.03,.97),np.clip(vv,.08,.93)))
                for br,(pp,w) in enumerate(((pts,.017),([pts[3]]+[(np.clip(pts[3][0]+hd_*.7*j+g.uniform(-.03,.03),.03,.97),np.clip(pts[3][1]+(.055 if b%3 else -.055)*j+g.uniform(-.02,.02),.05,.95)) for j in(1,2,3)],.010),([pts[5]]+[(np.clip(pts[5][0]+hd_*.6*j,.03,.97),np.clip(pts[5][1]+(-.05 if b%3 else .05)*j+g.uniform(-.02,.02),.05,.95)) for j in(1,2)],.008))):
                    q=np.array([f(a,b_) for a,b_ in pp]);w_=w*np.linspace(1.15,.25,len(q));L.append(r.bind(tube(q,w_,4,'#a8ecff',e=.72),joints,3.2))
        def span(a,b,cu,nu,nv,joints,i0):
            """membrane between edge curves a(v), b(v); v runs shoulder to rim, scalloped"""
            def f(u,v):
                rim=1-.30*np.sin(np.pi*u)**.8*v**2;p=a(v*rim)*(1-u)+b(v*rim)*u;return p+V(0,-cu*np.sin(np.pi*u)*np.sin(np.pi*min(v*.8+.1,1)),0)
            m=sheet(f,nu,nv,'#ffffff',True);uv=np.vstack([m.uv]*2);tint(m,uv,i0);r.bind(m,joints,3.2);trim(f,joints,i0);return m
        f0=lambda v:fing(0,v);f1=lambda v:fing(1,v);f2=lambda v:fing(2,v)
        L.append(span(f0,f1,.10,9,15,[f'f0{k}',f'g0{k}',f'f1{k}',f'g1{k}'],0));L.append(span(f1,f2,.12,9,15,[f'f1{k}',f'g1{k}',f'f2{k}',f'g2{k}'],2))
        armc=lambda u:(w0+(w1-w0)*(u*2) if u<.5 else w1+(w2-w1)*(u*2-1))
        low=lambda u:root*(1-u)+tips[2]*u
        def inner(u,v):
            top_=armc(u);bot=low(u);rim=1-(.10+.13*abs(np.sin(np.pi*2*u)))*np.sin(np.pi*u)**.5*v;p=top_*(1-v*rim)+bot*(v*rim)
            t=f2(v) if u>=.999 else p;b=np.clip((u-.72)/.28,0,1)**2;return p*(1-b)+(f2(v)*b if b>0 else 0)-V(0,.16*np.sin(np.pi*u)*np.sin(np.pi*v),0)
        m=sheet(inner,21,13,'#ffffff',True);tint(m,np.vstack([m.uv]*2),4,.55);J_=['chest','hipb','w0'+k,'w1'+k,'f2'+k,'g2'+k];r.bind(m,J_,3);L.append(m);trim(inner,J_,4,4)
        # crystal flight feathers fringe the rim and leading edge
        for i in range(0 if AQ else 3):
            for u in np.linspace(.40,1.,6):
                p=fing(i,u);d=norm(tips[i]-w2);L.append(blade(p,d*1.+V(0,.12,-.25 if i==0 else -.1),.42+.42*u,.075,V(0,0,1) if i==0 else np.cross(d,V(0,1,0)),c1=(BLUE if i else ICE),e=.55).bind(r.i(f'g{i}'+k if u>.5 else f'f{i}'+k)))
        for u in np.linspace(.05,.95,0 if AQ else 8): p=armc(u);L.append(blade(p+V(0,.08,-.04),V(s*.45,.34,-1),.62,.095,(1,0,.3*s),c1='#58b0ff').bind(r.i('w0'+k if u<.5 else 'w1'+k)))
    # ---- saddle ----
    keep=len(L)
    sd=body.u(union(limbs[:6],.09),.13).grow(.05).also(rbox((0,2.40,.02),(.44,.52,.36),.12),.03);sm=sculpt(sd,(-.62,1.6,-.5),(.62,2.6,.6),.022,1800,'#3a4a9a',d=CLOTH);L.append(r.bind(sm,['chest','hipb'],3))
    st=union([ell((0,2.30,.02),(.24,.085,.34)),ell((0,2.40,-.27),(.22,.13,.07)),ell((0,2.38,.30),(.09,.12,.06))],.09);L.append(r.bind(sculpt(st,(-.4,2.1,-.5),(.4,2.65,.5),.018,1800,'#6a3d22',d=CLOTH),['chest','hipb'],3))
    L.append(r.bind(tube([(np.sin(a)*.215,2.41+.12*max(np.cos(a),0)**.6,-.275-.03*np.cos(a)) for a in np.linspace(-1.5,1.5,16)],.016,6,GOLD,m=1.),['chest','hipb'],3));L.append(lathe([(0,-.03),(.03,-.02),(.036,.0),(.03,.02),(0,.03)],12,GOLD,(0,2.53,.31),m=1.).bind(r.i('chest')))
    # heroic head: scale everything that hangs from the skull about its joint
    hb={r.i(n) for n in('head','jaw','eyeL','eyeR')};HS=1.36
    for m in L:
        if m.wt is not None and np.all(m.wt[:,0]>.99) and set(np.unique(m.j[:,0]))<=hb: m.v=(m.v-hd)*HS+hd
    for n in('jaw','eyeL','eyeR'): r.pos[r.i(n)]=(r.pos[r.i(n)]-hd)*HS+hd
    if AQ: # the saddle is a separate mesh: it appears only once she lets someone ride
        for q in L[:keep]: q.c=sea(q.c)
        M=join(L[:keep]);S_=join(L[keep:]);M.f_=0;print(len(M.f));bake_ao(M,48,.8,.80);write_glb(OUT+'aquaris.glb',{'aquaris_body':M,'aquaris_saddle':S_},r);return
    if VE:
        for q in L[:keep]:
            if not getattr(q,'raw',False): q.c=grove(q.c,q.n)
        for q in L[keep:]: q.c=grove(q.c,q.n)
        M=join(L);print(len(M.f));bake_ao(M,48,.8,.80);write_glb(OUT+'verdian.glb',{'verdian_body':M},r);return
    M=join(L);print(len(M.f));bake_ao(M,48,.8,.80)
    write_glb(OUT+'aetherion.glb',{'aetherion_body':M},r)
build()
