"""Painterly world map: eight floating regions rendered from height fields in an oblique projection. No text is baked in."""
import numpy as np,os
from PIL import Image,ImageFilter
from scipy.ndimage import gaussian_filter as G,zoom
W,H=1920,1200; SX,SZ=W,1500; TH=.70 # map plane is SX x SZ, compressed by TH on screen
R=np.random.default_rng(7)
def noise(scale,seed,oct=5,w=SX,h=SZ):
    r=np.random.default_rng(seed);o=np.zeros((h,w),np.float32);a=1.
    for i in range(oct):
        s=scale/2**i;g=r.standard_normal((int(h/s)+4,int(w/s)+4)).astype(np.float32);z=zoom(g,(h/(g.shape[0]-3),w/(g.shape[1]-3)),order=3)[:h,:w];o+=a*z;a*=.5
    return o/1.6
canT=np.full((SZ,SX),-999.,np.float32);canC=np.zeros((SZ,SX,3),np.float32);trunk=[]
X,Z=np.meshgrid(np.arange(SX),np.arange(SZ));N1=noise(150,1);N2=noise(34,2,4);N3=noise(9,3,3)
rgb=lambda h:np.array([int(h[i:i+2],16)/255 for i in(1,3,5)],np.float32)
top=np.full((SZ,SX),-999.,np.float32);bot=np.zeros((SZ,SX),np.float32);col=np.zeros((SZ,SX,3),np.float32);em=np.zeros((SZ,SX,3),np.float32)
mix=lambda a,b,k:a*(1-k[...,None])+b*k[...,None]
st=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def region(cx,cz,rx,rz,kind,seed,lift=0):
    x0,x1,z0,z1=max(0,int(cx-rx*1.5)),min(SX,int(cx+rx*1.5)),max(0,int(cz-rz*1.5)),min(SZ,int(cz+rz*1.5));s=np.s_[z0:z1,x0:x1]
    dx,dz=(X[s]-cx)/rx,(Z[s]-cz)/rz;n1=np.roll(N1,seed*173,1)[s];n2=np.roll(N2,seed*97,0)[s];n3=N3[s];d=np.hypot(dx,dz)+n1*.10+n2*.05;ins=d<1;e=st(1,.72,d)
    h=8+14*e+n2*3+n1*4;g=rgb('#5d9a3c');g2=rgb('#86bf4a');rock=rgb('#77727f');snow=0;c=None;E=np.zeros(d.shape+(3,),np.float32)
    ridge=1-np.abs(np.roll(N1,seed*61+40,0)[s]);ridge2=1-np.abs(np.roll(N2,seed*31,1)[s]);mt=np.zeros_like(d)
    def mount(mx,mz,r,ht,sharp=1.3): 
        q=np.clip(1-np.hypot((dx-mx)*rx,(dz-mz)*rz)/r+n2*.10,0,1);return ht*q**sharp*(.72+.36*ridge2)
    if kind=='elyndor': mt=mount(-.55,-.55,90,85)+mount(-.2,-.72,80,60)+mount(.62,-.5,85,70)
    if kind=='aetheria': mt=mount(-.4,-.5,85,120)+mount(.45,-.45,70,95);rock=rgb('#a9a6c8');g,g2=rgb('#74ae62'),rgb('#a8d17a')
    if kind=='drakoria': mt=np.maximum(mount(.05,-.2,175,190,1.15),mount(-.6,.05,70,70));rock=rgb('#4a3a42');g,g2=rgb('#5a3b40'),rgb('#7a4a40')
    if kind=='aquarion': h=5+7*e+n2*2;g,g2=rgb('#6fb357'),rgb('#e8d79a');rock=rgb('#6d93a8');mt=mount(-.2,-.4,50,45)
    if kind=='solmara': h=9+10*e+6*np.sin((dx*3+dz*5+n1*1.3)*7)*e;g,g2=rgb('#dfb062'),rgb('#f3d48c');rock=rgb('#b9713f');mt=mount(-.5,-.35,70,65,.7)+mount(.55,-.45,60,55,.7)
    if kind=='frostveil': g,g2=rgb('#cfe2f2'),rgb('#f6fbff');rock=rgb('#7f93b4');mt=mount(-.3,-.35,115,140)+mount(.3,-.45,95,110)+mount(.62,.05,55,60)
    if kind=='verdania': g,g2=rgb('#2f7d3b'),rgb('#5fae46');rock=rgb('#5b6b53');mt=mount(.55,-.5,70,55)
    if kind=='titanis': g,g2=rgb('#7d9a52'),rgb('#a7ad68');rock=rgb('#8c7a6c');mt=np.maximum.reduce([mount(-.45,-.3,125,150,1.0),mount(.15,-.5,110,125,1.0),mount(.6,-.1,80,85,1.)])
    h=h+mt*st(1,.8,d);gz,gx=np.gradient(G(h,.8));sl=np.hypot(gx,gz);c=mix(np.broadcast_to(g,d.shape+(3,)),g2,np.clip(.5+n1*.45+n3*.18,0,1))
    c=mix(c,rock*(1+.0*n3[...,None]),np.clip(st(.55,1.15,sl)+st(40,80,mt)*.75,0,1));c*=(1+.10*n3[...,None])
    if kind in('elyndor','aetheria','frostveil','titanis'): c=mix(c,rgb('#f7faff'),st(62,88,h+n2*8)*st(1.9,.9,sl))
    if kind=='aquarion':
        lag=st(.30,.0,np.abs(np.hypot(dx*1.05,dz*1.2)-.40)+n2*.03)*st(-.2,.5,dz+.3);h=h*(1-lag)-2*lag;c=mix(c,rgb('#35c4d6'),lag);c=mix(c,rgb('#f2e2ae'),st(.80,.95,d))
    if kind=='drakoria':
        q=np.hypot((dx-.05)*rx,(dz+.2)*rz);h-=70*st(34,8,q);lv=np.maximum(st(30,16,q),st(.10,.02,np.abs(dx-.05+.12*np.sin(dz*7)+n2*.02))*st(-.2,.0,dz)*st(.95,.8,d));c=mix(c,rgb('#ff8a2a'),lv);E+=lv[...,None]*np.array([1.6,.55,.10]);c=mix(c,rgb('#8c5bd0'),.8*st(.6,1.,np.roll(N2,300,1)[s])*(mt<20))
    # lakes and rivers
    if kind in('elyndor','verdania','titanis','aetheria','frostveil'):
        rv=st(.035,.012,np.abs(dx-.10-.18*np.sin(dz*3.3+seed)+n2*.012))*st(-.35,-.2,dz)*st(1.1,1.,d);h-=5*rv;c=mix(c,rgb('#3fb4ea') if kind!='frostveil' else rgb('#8fdcf5'),rv)
        lk=st(.17,.12,np.hypot(dx-.32,(dz-.28)*1.2)+n2*.03);h=h*(1-lk)+8*lk;c=mix(c,rgb('#39a9e2') if kind!='frostveil' else rgb('#a8e6f7'),lk)
    # trees: soft domes scattered by density
    dens={'elyndor':900,'aetheria':500,'drakoria':60,'aquarion':220,'solmara':50,'frostveil':420,'verdania':2600,'titanis':520}[kind];tc={'frostveil':['#5f8fa0','#dfeefa'],'drakoria':['#5b2f6e','#3b2a3a'],'solmara':['#5f8f3c','#7fae49'],'verdania':['#1f6a34','#2f8c3e','#4fa844'],'aetheria':['#e59ad0','#4f9a4a','#f0b6dd']}.get(kind,['#2f7a35','#4a9a3c','#3c8a3a','#e58fc4']);r=np.random.default_rng(seed+50);yy,xx=np.mgrid[-9:10,-9:10]
    base=h.copy();done=0;tcl=np.array([rgb(t) for t in tc])
    for _ in range(dens*4):
        i,j=int(r.integers(12,d.shape[0]-12)),int(r.integers(12,d.shape[1]-12))
        if d[i,j]>.93 or mt[i,j]>38 or sl[i,j]>1. or (kind!='verdania' and n1[i,j]+r.random()*.9<.35) or c[i,j,2]>c[i,j,1]*1.12: continue
        if np.hypot(dx[i,j],(dz[i,j]-.12)*1.2)<.24: continue
        rr=r.uniform(3.6,6.5)*(1.25 if kind=='verdania' else 1);q=np.clip(1-(xx*xx+yy*yy)/rr**2,0,1);dome=np.sqrt(q)*rr*1.5;b=np.s_[i-9:i+10,j-9:j+10];new=base[i,j]+dome;m=(q>0)&(new>h[b]);h[b][m]=new[m];c[b][m]=(tcl[r.integers(len(tcl))]*(.75+.5*np.sqrt(q[m]))[:,None]*r.uniform(.85,1.15));done+=1
        if done>=dens:break
    if kind=='verdania': # the great tree
        i0,j0=int(d.shape[0]*.40),int(d.shape[1]*.38);trunk.append((z0+i0,x0+j0,float(base[i0,j0])+lift))
        for k in range(230):
            a,q=r.uniform(0,6.28),r.uniform(0,1)**.6*86;i,j=i0+int(np.sin(a)*q*.8),j0+int(np.cos(a)*q);m2=np.clip(1-(xx*xx+yy*yy)/81,0,1);b=np.s_[z0+i-9:z0+i+10,x0+j-9:x0+j+10];new=lift+base[i0,j0]+118-q*.62+np.sqrt(m2)*13;m=(m2>0)&(new>canT[b]);canT[b][m]=new[m];canC[b][m]=rgb('#62bd48')*(.62+.55*np.sqrt(m2[m]))[:,None]*r.uniform(.85,1.2)
    # settlements: little gabled houses, towers and keeps
    def house(i,j,w,l,ht,roof,wall='#efe2c8',tower=False):
        b=np.s_[i-l:i+l+1,j-w:j+w+1]
        if h[b].shape!=(2*l+1,2*w+1):return
        y,x=np.mgrid[-l:l+1,-w:w+1];bb=np.median(base[b]);rf=(1-np.hypot(x/w,y/l)*.95)*ht*1.1 if tower else (1-np.abs(y)/(l+.5))*ht*.75
        ok=np.hypot(x/w,y/l)<=1.02 if tower else np.ones_like(x,bool);h[b][ok]=(bb+ht+np.maximum(rf,0))[ok];c[b][ok]=rgb(roof)*(1.08 if True else 1)*(1-.28*(y>0))[ok][:,None];walls[b][ok]=1;wallc[b][ok]=rgb(wall)
    walls=np.zeros_like(d);wallc=np.zeros_like(c);roofs={'elyndor':['#c8643c','#b9532f','#4a6fc0'],'aetheria':['#5f86dc','#7fa0ea'],'drakoria':['#7a2f2a','#5a2a3a'],'aquarion':['#2f8fb8','#3fb0b0'],'solmara':['#d2763a','#e0a050'],'frostveil':['#5a7ab8','#86a8d8'],'verdania':['#4b7d3b','#8a6a3a'],'titanis':['#9a6a4a','#7d6a5a']}[kind];ci,cj=(int((cz-z0)+rz*.12),int(cx-x0)) if kind!='drakoria' else (int((cz-z0)+rz*.42),int(cx-x0-rx*.42))
    for _ in range(46 if kind=='elyndor' else 30):
        a,q=r.uniform(0,6.28),r.uniform(.25,1)**.8;house(int(ci+np.sin(a)*q*rz*.20),int(cj+np.cos(a)*q*rx*.24),int(r.integers(5,8)),int(r.integers(4,7)),int(r.integers(8,12)),roofs[r.integers(len(roofs))])
    big={'elyndor':1.35,'aetheria':1.1}.get(kind,.8);blue='#3f6fd6' if kind in('elyndor','aetheria','frostveil') else roofs[0]
    for ox,oz,w,ht in[(-22,6,6,26),(22,6,6,26),(-12,-6,8,38),(12,-6,8,38),(0,-10,11,56),(0,8,9,24)]: house(int(ci+oz*big),int(cj+ox*big),max(3,int(w*big*.8)),max(3,int(w*big*.8)),int(ht*big),blue,'#f6ecd6',True)
    if kind=='drakoria':E*=(1-walls[...,None])
    ins=ins&(h>-50);T=top[s];m=ins;T[m]=(h+lift)[m];col[s][m]=c[m];em[s][m]=E[m]
    under=lift-(34+46*np.clip(1-d,0,1)**.6*2+ridge2*16);bot[s][m]=under[m];isw[s][m]=walls[m];wcol[s][m]=wallc[m];rk[s][m]=rock;regs.append((cx,cz,rx,rz,kind,lift))
isw=np.zeros((SZ,SX),np.float32);wcol=np.zeros((SZ,SX,3),np.float32);rk=np.zeros((SZ,SX,3),np.float32);regs=[]
for a in[(960,770,300,235,'elyndor',1,34),(800,330,235,150,'aetheria',2,88),(1540,345,265,185,'drakoria',3,40),(330,360,265,180,'frostveil',4,40),(1580,800,250,180,'solmara',5,34),(320,820,250,185,'titanis',6,34),(1330,1215,285,170,'verdania',7,34),(630,1235,260,150,'aquarion',8,18)]: region(*a)
r=np.random.default_rng(3)
for _ in range(26): # tiny satellites
    x,z=int(r.uniform(60,SX-60)),int(r.uniform(90,SZ-90));q=r.uniform(18,34);b=np.s_[max(0,z-40):z+41,max(0,x-40):x+41]
    if (top[b]>-900).any():continue
    dd=np.hypot(X[b]-x,(Z[b]-z)*1.15)/q+N2[b]*.12;m=dd<1;l=r.uniform(20,80);top[b][m]=(l+8*(1-dd)+N3[b]*2)[m];bot[b][m]=(l-26-60*(1-dd))[m];col[b][m]=mix(np.broadcast_to(rgb('#5d9a3c'),dd.shape+(3,)),rgb('#a5cf62'),np.clip(.5+N3[b]*.5,0,1))[m];rk[b][m]=rgb('#8b8294')
land=top>-900;h=np.where(land,top,0);gz,gx=np.gradient(G(h,.7));L=np.clip((-gx*-.62+-gz*-.18*0+ .0)+0,-9,9);nz=1/np.sqrt(1+gx**2*.5+gz**2*.5);lit=np.clip((gx*.55+gz*.30)*nz+.78*nz,0,1.5);ao=np.clip(1-(G(h,9)-h)*.013,.55,1.15);sun=np.array([1.12,1.02,.86],np.float32);amb=np.array([.30,.36,.52],np.float32)
top_c=col*(lit[...,None]*sun+amb)*ao[...,None]*.92+em
# ---- sea of cloud and water ----
OY=130;img=np.zeros((H,W,3),np.float32);yy,xx=np.mgrid[0:H,0:W];sz=np.clip(((yy)*SZ/H).astype(int)+0,0,SZ-1);n=N1[sz,xx];n2=N2[sz,xx];n3=N3[sz,xx]
sh=G(np.where(land,1.,0).astype(np.float32),16);lz=np.clip(((yy-OY)/TH).astype(int),0,SZ-1);near=G(np.where(land,1.,0).astype(np.float32),30)[lz,xx];img[:]=rgb('#1c62b8');img=mix(img,rgb('#2f8fdc'),np.clip(.5+n*.5,0,1));img=mix(img,rgb('#45c6e6'),np.clip(near*1.1,0,.75));img*=(1+.10*n3+.06*n2)[...,None];shadow=np.roll(np.roll(sh,46,0),-30,1)[lz,xx];img*=(1-.42*np.clip(shadow*1.3,0,1))[...,None]
glint=(N3[sz,xx]>1.45)&(n>-.2);img[glint]=img[glint]*.5+.5
cl=np.clip(st(.55,1.5,n+.45*n2+.6*st(.42,.5,np.maximum(np.abs(xx/W-.5),np.abs(yy/H-.5)*.98))),0,1);img=mix(img,rgb('#eaf2ff')*(1+.07*n2[...,None]),cl*.9)
def fall(x,z):
    y0=int(OY+z*TH-top[z,x]*.8);ln=int(R.uniform(60,100));wd=int(R.uniform(4,8))
    for k in range(ln):
        y=y0+k
        if y>=H:break
        q=wd*(1+k/ln*.7);xs=np.arange(int(x-q),int(x+q)+1);xs=xs[(xs>=0)&(xs<W)];a=np.clip(1.25-np.abs(xs-x)/q,0,1)*(.92-.5*(k/ln)**2);v=.82+.18*np.sin(xs*2.1+k*.12);img[y,xs]=img[y,xs]*(1-a[:,None])+np.stack([v*.93,v*.98,np.ones_like(v)],-1)*a[:,None]
    yb,xb=np.mgrid[-26:27,-40:41];q=np.exp(-(xb/22)**2-(yb/11)**2)*.8;y1,x1=y0+ln,x
    if 27<y1<H-27 and 41<x1<W-41: b=np.s_[y1-26:y1+27,x1-40:x1+41];img[b]=mix(img[b],np.ones(3),q)
falls={}
for cx,cz,rx,rz,kind,l in regs:
    if kind in('solmara','drakoria'):continue
    for off in(.10,-.42,.5):
        x=int(cx+rx*off);zs=np.nonzero(land[:,x]&(np.abs(np.arange(SZ)-cz)<rz*1.4))[0]
        if len(zs): falls.setdefault(int(zs[-1]),[]).append(x)
# ---- oblique heightfield, far to near ----
for z in range(SZ):
    m=np.nonzero(land[z])[0]
    y0=OY+z*TH
    if len(m)==0:continue
    t=(y0-top[z,m]*.80).astype(int);front=np.where(z+1<SZ and True,np.where(land[min(z+1,SZ-1),m],top[min(z+1,SZ-1),m],bot[z,m]),bot[z,m]);b=(y0+TH-front*.80).astype(int);b=np.maximum(b,t+1);c=top_c[z,m];w=isw[z,m]>0;edge=~land[min(z+1,SZ-1),m];rock=rk[z,m]
    for k in range(int((b-t).max())):
        a=k<(b-t);y=t[a]+k;ok=(y>=0)&(y<H);xs=m[a][ok];y=y[ok];cc=c[a][ok]
        if k>1:
            side=(top[z,xs]-front[a][ok])>3;e2=edge[a][ok]&(k>4);s_=.62+.22*N3[(y*2)%SZ,(xs//2)%SX]+.16*N2[(y)%SZ,xs]-k*.0022;rc=rock[a][ok]*s_[:,None]*np.array([.92,.92,1.08]);cc=np.where(e2[:,None],rc,cc*np.where(side,.93,1)[:,None]);ww=w[a][ok]&side&~e2;win=((xs%5<2)&(y%7<3));wc=wcol[z,xs]*np.where(win,.45,.92)[:,None];wc=np.where(win[:,None],np.array([1.,.78,.36])*.85,wc);cc=np.where((ww&(k>2))[:,None],wc,cc)
            wf=e2&(np.abs(((xs*7+int(z*0))%997))<0);cc=np.where(wf[:,None],1,cc)
        img[y,xs]=cc
    for x in falls.get(z,[]):fall(x,z)
    for tz,tx,tb in trunk:
        if tz==z:
            yb=int(y0-tb*.8)
            for k in range(96):
                q=9+16*np.exp(-k/9.)+10*np.clip((k-60)/36,0,1);xs=np.arange(int(tx-q),int(tx+q)+1);u=(xs-tx)/q;img[yb-k,xs]=rgb('#8a6242')*(.75-.5*u+.16*np.sin(u*13+k*.05))[:,None]
    m=np.nonzero(canT[z]>-900)[0]
    if len(m):
        t=(y0-canT[z,m]*.8).astype(int)
        for k in range(15): img[t+k,m]=canC[z,m]*(1.12-k*.05)
for z in[]:pass
g=np.clip(img,0,None);bl=np.stack([G(np.clip(g[...,i]-.8,0,1),12) for i in range(3)],-1);g=g+bl*.7;v=1-.30*np.clip(np.hypot((xx/W-.5)*1.15,(yy/H-.5)*1.2)*1.5-.35,0,1);g*=v[...,None];lum=g.mean(-1,keepdims=True);g=lum+(g-lum)*1.18
im=Image.fromarray((np.clip(g,0,1)**.96*255).astype(np.uint8)).crop((0,60,W,H)).filter(ImageFilter.UnsharpMask(1.2,60,2));im=im.resize((1600,950),Image.LANCZOS);im.save(os.path.join(os.path.dirname(__file__),'../../public/assets/world-map.webp'),quality=84);print(im.size)
print([(k,round(cx/W*100,1),round((OY+cz*TH-l*.8-60)/(H-60)*100,1)) for cx,cz,rx,rz,k,l in regs])
