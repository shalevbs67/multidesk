"""One small bird body: the crow. Its feathers are light grey-blue on purpose, so the game can paint it as a crow or as the bower builder.
usage: birds.py"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from beasts import *
def feather(p,d,l,w,up,c0,c1,n=6):
    """one flat vane with a raised quill: p root, d direction"""
    d=norm(V(*d)[None])[0];up=V(*up);sd=norm(np.cross(up,d)[None])[0];f=lambda u:np.sin(np.pi*min(1,.18+u*.72))**.6*(1-u**7)
    m=sheet(lambda u,v:p+d*l*u+sd*((v-.5)*2*w*f(u))+up*(.012*l*4*(1-((v-.5)*2)**2)-.05*l*u*u),n,4,c0,True,d=HAIR);t=np.tile(m.uv[:,:1],(2,1))[:len(m.v)];m.c=np.clip(rgb(c0)*(1-t)+rgb(c1)*t,0,1);return m
def bird():
    r=Rig();A=r.add;A('root',(0,0,0));A('body',(0,.185,0),'root',(0,.20,.08));A('neck',(0,.225,.085),'body',(0,.275,.115));A('head',(0,.285,.115),'neck',(0,.285,.20));A('jaw',(0,.268,.165),'head',(0,.258,.235))
    for s,k in((1,'L'),(-1,'R')):
        A('w0'+k,(s*.052,.228,.050),'body',(s*.17,.232,.055));A('w1'+k,(s*.17,.232,.055),'w0'+k,(s*.36,.232,.02));A('leg'+k,(s*.034,.120,-.005),'body',(s*.036,.058,.0));A('foot'+k,(s*.036,.058,.0),'leg'+k,(s*.036,.0,.02));A('eye'+k,(s*.034,.300,.142),'head',(s*.05,.300,.15))
    A('tail',(0,.180,-.110),'body',(0,.155,-.30));L=[];C0,C1='#8c97ad','#5a6478'
    B=union([chain([V(0,.165,-.115),V(0,.178,-.03),V(0,.198,.050),V(0,.250,.098)],[.034,.068,.066,.046],.03),ball((0,.287,.128),.046),ell(V(0,.170,.030),(.060,.066,.080))]+[ell(V(s*.034,.135,-.008),(.026,.040,.032)) for s in(1,-1)],.022)
    m=sculpt(B,(-.13,.05,-.20),(.13,.36,.22),.0048,1900,C0,d=SM);m.paint(lambda v,n,c:np.clip(c*(.92+.22*n[:,1:2])*(1+.18*fbm(v,42,3,3)[:,None]),0,1));L.append(relax(r.bind(m,['body','neck','head'],5.),len(r.names),8))
    # beak
    top=curve([V(0,.300,.158),V(0,.302,.195),V(0,.288,.228),V(0,.268,.246)],12);b=tube(top,np.linspace(.0215,.0025,12),9,'#3a3f4a',d=SM);L.append(b.bind(r.i('head')));L.append(tube(curve([V(0,.276,.158),V(0,.272,.195),V(0,.265,.230)],9),np.linspace(.0150,.0025,9),8,'#2d313b',d=SM).bind(r.i('jaw')))
    for s,k in((1,'L'),(-1,'R')):
        c=V(s*.0385,.300,.146);L+= [orb(c,(.0085,.0115,.0115),'#140f16',12).bind(r.i('eye'+k)),orb(c+V(s*.006,.005,.004),(.003,.0036,.0036),'#ffffff',8,e=.6).bind(r.i('eye'+k)),tube([c+V(s*.002,np.cos(a)*.0128,np.sin(a)*.0128) for a in np.linspace(0,6.283,14,endpoint=False)],.0018,4,'#5a6478',closed=True).bind(r.i('head'))]
        # wing: arm, then two rows of flight feathers and coverts
        L.append(r.bind(tube(curve([V(s*.040,.226,.048),V(s*.105,.236,.062),V(s*.170,.233,.056),V(s*.260,.232,.036),V(s*.330,.231,.012)],14),np.linspace(.020,.006,14),7,C0,d=SM),['w0'+k,'w1'+k],5))
        for row,(n,l,w,y,a0,a1) in enumerate(((13,.165,.021,.226,-1.62,-.42),(11,.095,.020,.233,-1.62,-.55),(9,.055,.018,.239,-1.60,-.75))):
            for i in range(n):
                u=i/(n-1);x=.058+u*(.262-.03*row);z=.050+.012*np.sin(u*3.1)-.034*max(0,u-.5)*2;a=a0+(a1-a0)*max(0,u-.32)/.68;ln=l*(1+.42*np.sin(np.pi*min(1,.12+u*.80))*(1 if row==0 else .3));d=(s*np.cos(a),0,np.sin(a));L.append(feather(V(s*x,y,z),d,ln,w,(0,1,0),C1 if row==0 else C0 if row==1 else '#a3aec4','#39404f' if row==0 else C1).bind(r.i(('w0' if x<.165 else 'w1')+k)))
        for i in range(3): # thigh feathers
            p=V(s*(.040+.006*i),.120-.010*i,.012-.014*i);L.append(feather(p,(s*.05,-1,-.1),.055,.016,(s,0,0),C0,C1,5).bind(r.i('leg'+k)))
        kn=V(s*.036,.058,0);L.append(tube([V(s*.035,.105,-.004),kn],.0062,6,'#30343d',d=SM).bind(r.i('leg'+k)));an=V(s*.036,.007,.012);L.append(tube([kn,an],.0050,6,'#30343d',d=SM).bind(r.i('foot'+k)));
        for a,l in((-.45,.040),(0,.046),(.45,.040),(3.14,.032)): e=an+V(np.sin(a)*l,-.004,np.cos(a)*l);L.append(tube(curve([an,(an+e)/2+V(0,.005,0),e],6),np.linspace(.0048,.0018,6),5,'#30343d',d=SM).bind(r.i('foot'+k)))
    for i in range(7): a=(i-3)*.085;L.append(feather(V((i-3)*.006,.176-.002*abs(i-3),-.098),(np.sin(a),-.13,-np.cos(a)),.185-.008*abs(i-3),.020,(0,1,0),C1,'#39404f').bind(r.i('tail')))
    g=np.random.default_rng(5)
    for i in range(46): # small overlapping feathers on back and breast
        a=g.uniform(-2.6,2.6);z=g.uniform(-.08,.075);q=np.interp(z,[-.11,-.03,.05,.10],[.040,.069,.067,.050]);y=np.interp(z,[-.11,-.03,.05,.10],[.165,.178,.198,.245]);n_=V(np.sin(a),np.cos(a),0);p=V(0,y,z)+n_*q*.99;L.append(feather(p,n_*.16+V(0,-.12,-1),.050,.013,n_,'#98a4ba',C1,4).bind(r.i('body')))
    for i in range(14): a=(i/13-.5)*4.4;n_=V(np.sin(a),np.cos(a)*.6,.35);p=V(0,.236,.098)+n_*.042;L.append(feather(p,n_*.35+V(0,-1,.0),.046,.011,n_,'#98a4ba',C1,4).bind(r.i('neck')))
    M=join(L);bake_ao(M,48,.07,.72,floor=0.);write_glb(OUT+'bird.glb',{'bird_body':M},r);print('bird',len(M.f))
if __name__=='__main__': bird()
