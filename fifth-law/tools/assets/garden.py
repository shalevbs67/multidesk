"""The great garden: glazed beds in six colours, a flower fountain, rainbow arches, bright pots, path tiles, and sixteen kinds of plants as full beds.
usage: garden.py [name,name]"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from more import *
from frontier import *
G1,G2,G3='#4f9a3a','#66b048','#8fd05a'
def oval(a,rx,rz): return V(np.cos(a)*rx,0,np.sin(a)*rz)
def petals(c,n,r,w,col,up=.35,droop=.3,z=.0,e=0.): return [sheet(lambda u,v,a=i/n*2*np.pi+z:V(*c)+V(np.cos(a),0,np.sin(a))*(r*u)+V(-np.sin(a),0,np.cos(a))*(v-.5)*w*np.sin(np.pi*min(1,u*.86+.14))**.7+V(0,r*(up*u-droop*u*u),0),4,3,tn(col,.03) if isinstance(col,str) else col,True,e=e) for i in range(n)]
def bed_(c1,c2,k):
    seed(1600+k);o=[];n=40;A=np.linspace(0,2*np.pi,n,endpoint=False)
    o+=[lathe([(0,-.32),(.99,-.32),(1.0,0),(1.05,.10),(1.03,.34),(1.09,.40),(1.07,.46),(.97,.46),(.95,.36)],36,c1).tf((0,0,0),None,(1.48,1,.92))]
    o+=[tube([oval(a,1.56,.97)+V(0,.41,0) for a in A],.055,7,c2,closed=True),tube([oval(a,1.54,.96)+V(0,.08,0) for a in A],.045,6,c2,closed=True)]
    for i in range(18): a=i/18*2*np.pi;p=oval(a,1.555,.965)+V(0,.23,0);o+=[orb(p,.052,GOLD if i%2 else c2,8,(1,1,1),m=.8 if i%2 else 0)]+([] if i%3 else [orb(p+V(0,.085,0),.026,'#ffffff',6),orb(p-V(0,.085,0),.026,'#ffffff',6)])
    o+=[ball_((0,.33,0),1.,'#4a2f1e',22,(1.40,.11,.87))]+[blob((np.cos(a)*r*1.25,.415-.05*r,np.sin(a)*r*.75),U(.025,.05),pick(['#6d4a32','#5a3a26'])) for a,r in((U(0,6.28),np.sqrt(U(0,1))*.9) for _ in range(26))]
    return join(o)
PAL=[('#e0486e','#ffd1dc'),('#2f8fd8','#bfe8ff'),('#f0a020','#fff0b0'),('#8a55d8','#e2ccff'),('#18a890','#b8ffe8'),('#f06a3a','#ffe0c0')]
# ---------------------------------------------------------------- sixteen plants, each about .5 to 1 m
def stem(h,c=G1,w=.016,b=.03): return tube([(0,0,0),(b,h*.5,0),(0,h,0)],w,4,c)
def lf(n,l,w,c=(G1,G2),y=.03,rise=.7,droop=.5): return [leaf_((0,y,0),i*2.4+.4,l,w,pick(c),rise,droop) for i in range(n)]
def q_tulip(i): c=['#ff4d6d','#ffb02e','#c86aff','#ff8fc0','#ffffff'][i%5];h=.42+.06*(i%3);return sway(join([stem(h)]+lf(3,.32,.09,y=.02,rise=1.2)+[sheet(lambda u,v,a=k*1.047:V(np.cos(a+(v-.5)*1.3),0,np.sin(a+(v-.5)*1.3))*(.075*np.sin(np.pi*min(1,.25+u*.62))+.012)+V(0,h+.17*u,0),5,4,tn(c,.05),True) for k in range(6)]),0,.7)
def q_rose(i): c=['#e0284a','#ff7fa8','#fff0d8','#ff9a5a'][i%4];o=[stem(.5,'#4a7a34',.018),stem(.42,'#4a7a34',.012,.12)]+lf(6,.24,.14,('#357a3a','#4a9048'),.14);[o.extend(petals((x,y,z),n,r,.13,tn(c,.05),u,.35,s)) for x,y,z in((0,.5,0),(.10,.36,.08),(-.10,.40,-.06)) for n,r,u,s in((6,.115,.6,0),(5,.08,1.1,.5),(3,.045,1.7,.2))];return sway(join(o),0,.5)
def q_lavender(i): return sway(join([m for k in range(7) for a in[k*2.4] for x,z in[(np.cos(a)*.05*np.sqrt(k),np.sin(a)*.05*np.sqrt(k))] for m in [tube([(x,0,z),(x*2.4,.55,z*2.4)],.009,4,'#7a9a6a')]+[orb((x*(2+.12*j),.40+.055*j,z*(2+.12*j)),.036-.004*j,pick(['#9a6af0','#b48aff','#7a4ad8']),6,(1,1.1,1)) for j in range(5)]]),0,.9)
def q_poppy(i): c=['#ff5a3a','#ffd23a','#4ac8ff','#ff6ac8','#7ae07a'][i%5];h=.40+.08*(i%3);return sway(join([stem(h,'#6f9a4a',.011)]+lf(4,.22,.07,y=.01)+petals((0,h,0),5,.15,.17,c,.55,.35)+petals((0,h+.01,0),5,.10,.12,'#ffffff',.6,.3,.6)+[orb((0,h+.035,0),.035,'#2a2030',8)]),0,.8)
def q_hydrangea(i): C=[['#6aa8ff','#8ac0ff','#b48aff'],['#ff8fc0','#ffb0d8','#d88aff']][i%2];return join([stem(.35,'#6b4a2a',.024)]+lf(7,.30,.20,('#357a45','#4a9a52'),.10,.5)+[orb((.0+.13*x,.42+.03*(x==0),.13*z),.13,C[0],10,(1,.8,1)) for x,z in((0,0),(1,.4),(-.8,.7),(.1,-1))]+[m for j in range(26) for a,y in[(j*2.4,1-(j+.5)/26*1.2)] for r in[np.sqrt(max(0,1-y*y))] for m in petals((np.cos(a)*r*.25,.44+y*.13,np.sin(a)*r*.25),4,.045,.05,pick(C),.2,.1,j)])
def q_melon(i): m=lathe([(0,0),(.12,.01),(.22,.10),(.24,.20),(.18,.33),(.07,.39),(0,.38)],28,'#3f9a48');a=np.arctan2(m.v[:,0],m.v[:,2]);k=(np.cos(a*7+np.sin(m.v[:,1]*26)*.4)>.1)[:,None];m.c=rgb('#8fd86a')*k+rgb('#2a7a3c')*(1-k);return join([m.tf((0,.22,.16),rot('x',90),(1,1,1)).tf((0,0,-.35))]+lf(5,.34,.24,y=.06,rise=.6)+[tube([(0,.1,0),(.25,.06,.2),(.4,.05,-.05)],.012,4,G2),q_slice()])
def q_slice(): return join([sheet(lambda u,v:V((u-.5)*.30*(1-v*.0)*np.sqrt(max(0,1-(1-v)**2))*1.0,.20*(v)-.0,.0)+V(.26,.10,-.16),9,5,'#ff4a5a',True)]+[tube([(.26+np.cos(t)*.15*0+x,.30,-.16) for x in(-.15,0,.15) for t in(0,)],.018,5,'#7ad05a')]+[orb((.26+x,.25,-.15),.010,'#2a1810',5) for x in(-.07,0,.07)])
def q_straw(i): return join(lf(7,.24,.17,('#3f9a3a','#5ab048'),.03,.9,.8)+[m for k in range(5) for a in[k*1.26+.3] for p in[V(np.cos(a)*.20,.10+.04*(k%2),np.sin(a)*.20)] for m in [tube([(0,.10,0),p+V(0,.12,0),p+V(0,.05,0)],.007,4,G2),lathe([(0,-.075),(.028,-.045),(.05,.0),(.042,.035),(0,.045)],10,'#f0304a',tuple(p))]+[orb(p+V(np.cos(b)*.045,-.01-.02*(j%2),np.sin(b)*.045),.007,'#ffe27a',4) for j in range(6) for b in[j*1.05]]]+[m for x in(.06,-.08) for m in petals((x,.24,x),5,.05,.05,'#ffffff',.3,.2)+[orb((x,.25,x),.017,'#ffd23a',6)]])
def q_corn(i): 
    C=['#ffd23a','#ff7a3a','#c86aff','#4ac8ff','#ff5a7a'];o=[tube([(0,0,0),(.02,.5,0),(0,1.02,0)],.022,5,G2)]+[leaf_((0,.12+.15*k,0),k*2.4,.42,.08,pick((G1,G2)),1.1,1.2) for k in range(5)]
    for s in(1,-1): R=rot('z',-22*s);o+=[q.tf((s*.05,.44+.12*(s>0),0),R) for q in [orb((0,.13,0),.048,'#ffd23a',8,(1,2.6,1))]+[orb((np.cos(a)*.05,.02+.045*j,np.sin(a)*.05),.021,C[(j+b)%5],5) for j in range(6) for b in range(7) for a in[b*.9]]+[leaf_((0,0,0),a,.20,.10,G3,1.5,.4) for a in(1.,3.1,5.2)]]
    return sway(join(o+[tube([(0,1.0,0),(np.cos(a)*.10,1.18,np.sin(a)*.10)],.007,3,'#e6c264') for a in range(6)]),0,.4)
def q_dragon(i): 
    o=[tube([(0,0,0),(0,.3,0),(0,.52,0)],[.05,.045,.05],6,'#4a8a4a')]+[tube([(0,.50,0),(np.cos(a)*.22,.66,np.sin(a)*.22),(np.cos(a)*.40,.40,np.sin(a)*.40)],[.04,.045,.02],5,pick(['#3f9a5a','#57b06a'])) for a in np.arange(6)*1.047]
    for k in range(4): a=k*1.57+.5;c=V(np.cos(a)*.34,.38,np.sin(a)*.34);o+=[orb(c,.085,'#ff3a8a',10,(1,1.25,1),e=.12)]+[leaf_(tuple(c+V(0,-.04+.05*j,0)),j*2.1+a,.12,.06,'#8fe05a',.8,.2) for j in range(5)]
    return join(o)
def q_bell(i): return sway(join([tube([(0,0,0),(.02,.45,0),(.14,.72,0),(.26,.68,0)],.014,5,'#5a8a7a')]+lf(5,.34,.09,('#3f7a8a','#57a0a0'),y=.02,rise=1.)+[m for x,y in((.26,.66),(.15,.70),(.05,.56)) for m in [lathe([(.0,0),(.045,-.02),(.055,-.08),(.095,-.135),(.080,-.13),(.04,-.07),(0,-.03)],12,['#a8d8ff','#d8b8ff','#fff0b8'][i%3],(x,y,.0),e=.7),orb((x,y-.13,0),.018,'#fff6c0',6,e=1.)]]),0,.5)
def q_star(i): c=['#5ad8ff','#ff9af0','#ffe27a'][i%3];return sway(join([stem(.55,'#6a7ab0',.013)]+lf(5,.26,.08,('#4a6ab0','#6a8ad0'),y=.02,rise=.8)+[m for y,r in((.55,.22),(.57,.13)) for m in petals((0,y,0),5,r,.10,c,.25,.1,y*9,e=.35)]+[orb((0,.585,0),.035,'#ffffff',8,e=1.)]+[orb((np.cos(a)*.25,.62+.04*np.sin(a*3),np.sin(a)*.25),.014,c,5,e=1.) for a in np.arange(5)*1.257]),0,.6)
def q_shroom(i): return join([m for k,(x,z,h,r) in enumerate(((0,0,.46,.21),(.19,.10,.28,.13),(-.17,.12,.22,.11),(.04,-.19,.18,.09))) for c in[['#ff6a8a','#6ad8ff','#c88aff','#ffb84a'][(k+i)%4]] for m in [tube([(x,0,z),(x*1.1,h*.6,z*1.1),(x,h,z)],[.045*r/.15,.03*r/.15,.034*r/.15],7,'#fff0dc'),lathe([(0,h+r*.62),(r*.55,h+r*.50),(r*.92,h+r*.18),(r,h-.02),(r*.5,h+.01),(0,h+.02)],20,c,(x,0,z),e=.25)]+[orb((x+np.cos(a)*r*.62,h+r*.42,z+np.sin(a)*r*.62),r*.12,'#ffffff',6,(1,.6,1),e=.4) for a in np.arange(5)*1.257]])
def q_flame(i): return sway(join([stem(.5,'#7a5a3a',.018)]+lf(6,.30,.10,('#8a3a4a','#a85a3a'),y=.02,rise=1.)+[sheet(lambda u,v,a=k*.7+j*.3,r=r,h=h,c=c:V(np.cos(a),0,np.sin(a))*r*np.sin(np.pi*min(1,.2+u*.8))+V(-np.sin(a),0,np.cos(a))*(v-.5)*.10*(1-u)**.6+V(0,.46+h*u,0),6,3,c,True,e=.45) for j,(r,h,c) in enumerate(((.12,.26,'#ff5a2a'),(.08,.33,'#ff9a2a'),(.04,.40,'#ffe27a'))) for k in range(9-2*j)]),0,.6)
KIND=dict(sun=(lambda i:pl_sun(),.92),berry=(lambda i:pl_berry(),1.),pumpkin=(lambda i:pl_pumpkin(),.95),lily=(lambda i:pl_lily(),1.),tulip=(q_tulip,1.),rose=(q_rose,1.),lavender=(q_lavender,.95),poppy=(q_poppy,1.),hydrangea=(q_hydrangea,.95),melon=(q_melon,1.),straw=(q_straw,1.),corn=(q_corn,.85),dragon=(q_dragon,1.),bell=(q_bell,1.),star=(q_star,1.),shroom=(q_shroom,1.))
BIG={'pumpkin','melon','hydrangea','dragon','shroom','berry'}
def full(k):
    f,s=KIND[k];seed(1700+len(k)*7);P=[(-.92,-.08),(-.42,.34),(-.30,-.36),(.16,.06),(.62,-.32),(.60,.36),(1.02,.04)] if k in BIG else [(-1.04,.0),(-.72,.36),(-.66,-.34),(-.32,.08),(-.05,.44),(-.02,-.42),(.32,.02),(.62,.38),(.66,-.36),(1.04,.02),(-.30,-.50),(.30,.52)]
    if k in('corn','straw','sun','hydrangea','rose'): P=P[::2] if k!='hydrangea' else P[1:6]
    return join([f(i).tf((x+U(-.04,.04),.0-.05*(x*x),z+U(-.03,.03)),rot('y',U(0,360)),s*U(1.18,1.42)) for i,(x,z) in enumerate(P)]+[leaf_((np.cos(a)*r*1.22,-.02,np.sin(a)*r*.72),a*3.7,U(.20,.32),U(.12,.17),pick(['#4f9a3a','#66b048','#7cc04c','#3f8a3a']),U(.5,.9),.5) for j in range(44) for a,r in [(j*2.4,np.sqrt((j+.5)/44))]])
def g_sprout(): seed(1750);return join([sprout().tf((x,0,z),rot('y',U(0,360)),U(1.,1.5)) for x in(-.95,-.5,0,.5,.95) for z in(-.34,.0,.34)])
# ---------------------------------------------------------------- around the beds
FL=['#ff5a7a','#ffb02e','#ffe27a','#6ad070','#4ab8ff','#b07aff','#ff8fd0']
def bloom(p,r,c,n=5): return petals(p,n,r,r*1.1,c,.35,.2,U(0,1))+[orb(V(*p)+V(0,r*.2,0),r*.28,'#fff0a0',6)]
def g_heart():
    """three glazed bowls, water falling between them, flowers pouring over every rim"""
    seed(1800);o=[lathe([(0,0),(1.95,0),(2.0,.12),(1.92,.46),(2.02,.54),(1.98,.62),(1.80,.62),(1.76,.40),(0,.38)],48,'#2f8fd8'),lathe([(0,.50),(1.78,.50)],40,'#7fe0ff',e=.3),tube([(np.cos(a)*1.97,.33,np.sin(a)*1.97) for a in np.linspace(0,2*np.pi,48,endpoint=False)],.05,6,GOLD,closed=True,m=.9),lathe([(0,.4),(.42,.4),(.26,.7),(.20,1.3),(.30,1.55),(.16,1.9),(.13,2.5),(.2,2.7),(0,2.75)],24,'#fff4e0',d=STONE)]
    for y,r,c in((1.50,1.10,'#e0486e'),(2.62,.62,'#f0a020')):
        o+=[lathe([(0,y-.10),(r*.55,y),(r*.95,y+.24),(r*1.02,y+.34),(r*.94,y+.35),(r*.6,y+.20),(0,y+.16)],36,c),tube([(np.cos(a)*r*1.0,y+.35,np.sin(a)*r*1.0) for a in np.linspace(0,2*np.pi,36,endpoint=False)],.035,6,GOLD,closed=True,m=.9),ball_((0,y+.22,0),1.,'#3f8a3a',14,(r*.85,.20,r*.85))]
        n=int(30*r+8)
        for i in range(n):
            a=i*2.4;q=np.sqrt((i+.5)/n)*r*.95;o+=bloom((np.cos(a)*q,y+.44-.10*(q/r)**2,np.sin(a)*q),.12,FL[i%7])
        for i in range(int(14*r)):
            a=i/int(14*r)*2*np.pi+.1;L=U(.3,.62);o+=[tube([(np.cos(a)*r*1.02,y+.36,np.sin(a)*r*1.02),(np.cos(a)*r*1.12,y+.20,np.sin(a)*r*1.12),(np.cos(a)*r*1.12,y+.2-L,np.sin(a)*r*1.12)],.014,4,G2)]+[m for j in range(3) for m in bloom((np.cos(a)*r*1.14,y+.18-L*j/2.4,np.sin(a)*r*1.14),.065,FL[(i+j)%7],4)]
    o+=[orb((0,3.18,0),.15,GOLD,14,m=.9)]
    for s in(1,-1):
        for u0,l,w,c in((.6,.62,.52,'#4ab8ff'),(-.45,.42,.40,'#ff8fd0')): o+=[sheet(lambda u,v,s=s,u0=u0,l=l,w=w:V(s*(.05+l*u),3.36+u0*l*u*.9+(v-.5)*w*np.sin(np.pi*min(1,.15+u*.75)),-.18*u),7,5,c,True,e=.25),orb((s*(.05+l*.62),3.36+u0*l*.56,-.11),.07,'#fff0a0',8,(1,1,.5),e=.4)]
    o+=[orb((0,3.36,0),.06,'#5a3a7a',8,(1,3.4,1))]+[tube([(0,3.52,0),(s*.08,3.72,.02),(s*.16,3.78,.02)],.010,4,'#5a3a7a') for s in(1,-1)]
    return join(o)
def g_arch():
    """a rainbow of climbing flowers on a white frame, 3 m wide, the path runs along z"""
    seed(1810);A=np.linspace(0,np.pi,25);o=[]
    for z in(-.35,.35): o+=[tube([(1.55,0,z),(1.55,1.4,z)]+[(np.cos(a)*1.55,1.6+np.sin(a)*1.45,z) for a in A]+[(-1.55,1.4,z),(-1.55,0,z)],.05,7,'#fff4e0',d=WOOD)]
    for a in A[::3]: o+=[beam((np.cos(a)*1.55,1.6+np.sin(a)*1.45,-.35),(np.cos(a)*1.55,1.6+np.sin(a)*1.45,.35),.03,['#fff4e0'])]
    S=[(s*1.55,y) for s in(1,-1) for y in np.arange(.15,1.6,.17)]+[(np.cos(a)*1.55,1.6+np.sin(a)*1.45) for a in np.linspace(0,np.pi,30)]
    for i,(x,y) in enumerate(S): o+=[orb((x,y,U(-.2,.2)),U(.13,.19),pick(['#4f9a3a','#5fae45','#3f8a3a']),7,(1,1,1.7))]
    for i in range(130):
        x,y=S[i%len(S)];d=norm(V(x,max(0,y-1.6),0)[None]+V(1e-6,0,0))[0];z=U(-.5,.5);c=FL[int(np.clip((np.arctan2(max(0,y-1.6),x)/np.pi if y>1.6 else (0 if x>0 else 1))*7+U(-.3,.3),0,6.99))];s=1 if i%3 else -1;o+=bloom((x+d[0]*.19*s+U(-.06,.06),y+d[1]*.19*s+U(-.08,.08),z),U(.11,.165),c)
    o+=[lathe([(0,0),(.34,0),(.38,.30),(.44,.34),(.42,.42),(.33,.42),(0,.36)],16,c,(s*1.55,0,0)) for s,c in((1,'#e0486e'),(-1,'#8a55d8'))];return join(o)
def pot(c1,c2,k):
    seed(1820+k);o=[lathe([(0,0),(.26,0),(.40,.30),(.38,.52),(.46,.58),(.44,.66),(.34,.66),(0,.58)],22,c1),tube([(np.cos(a)*.41,.38,np.sin(a)*.41) for a in np.linspace(0,2*np.pi,22,endpoint=False)],.03,5,c2,closed=True),tube([(0,.6,0),(.02,1.1,0),(0,1.5,0)],.045,6,'#7a5232',d=WOOD),orb((0,1.72,0),.46,'#4a9a42',14)]
    for i in range(44): y=1-(i+.5)/44*2;r=np.sqrt(1-y*y);a=i*2.4;o+=bloom((np.cos(a)*r*.47,1.72+y*.47,np.sin(a)*r*.47),.125,FL[(i+k*2)%7] if k else pick(['#ff8fd0','#ffffff','#ff5a7a']))
    return join(o)
def g_tile(k): seed(1830+k);c=['#ffd9a8','#ffc4d0','#c8e8ff','#e0d0ff','#d0f4d8'][k];return join([lathe([(0,-.12),(.42,-.12),(.43,.02),(.38,.05),(0,.055)],7,c,d=STONE)]+[lathe([(0,.055),(.13,.055),(.12,.062),(0,.064)],8,'#fff8ea')]+[orb((np.cos(a)*.24,.05,np.sin(a)*.24),.05,FL[(k*2+1)%7],5,(1,.3,1)) for a in np.arange(5)*1.257])
GARD={**{f'g_bed{i}':(lambda i=i:bed_(*PAL[i],i)) for i in range(6)},**{'g_'+k:(lambda k=k:full(k)) for k in KIND},'g_sprout':g_sprout,'g_heart':g_heart,'g_arch':g_arch,'g_pot0':lambda:pot('#e0486e','#ffd1dc',0),'g_pot1':lambda:pot('#18a890','#fff0b0',1),**{f'g_tile{i}':(lambda i=i:g_tile(i)) for i in range(5)}}
def make(k):
    try: m=GARD[k]()
    except Exception:
        import traceback;print('FAIL',k,traceback.format_exc()[-700:],flush=True);return None
    sz=float(np.ptp(m.v,0).max());bake_ao(m,16,min(.8,max(.12,sz*.2)),.8,-.02);m.ao=.35+.65*m.ao;return m
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    ks=sys.argv[1].split(',') if len(sys.argv)>1 else list(GARD)
    with ProcessPoolExecutor(4) as ex: ms=dict(zip(ks,ex.map(make,ks)))
    if any(m is None for m in ms.values()): sys.exit(1)
    print({k:len(m.f) for k,m in ms.items()})
    if len(sys.argv)<2: write_glb(OUT+'garden.glb',ms);print('garden',len(ms),sum(len(m.f) for m in ms.values()),os.path.getsize(OUT+'garden.glb')//1024,'KB')
