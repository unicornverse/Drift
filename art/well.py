# Paints what turns round a hole, for web/at_well.js: the gas of the black hole (two rings seen from above and the ring of bent light), the water of the whirlpool, and the swell of the sea. python3 art/well.py
import numpy as np, os
from PIL import Image
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'out'); rng=np.random.default_rng(7)
def noise(h,w,sy,sx,seed,oct=4):
    "Soft noise 0..1 that repeats at its edges; sy, sx: how long its grains are in each direction"
    r=np.random.default_rng(seed); out=np.zeros((h,w)); amp=1; fy=np.fft.fftfreq(h)[:,None]; fx=np.fft.fftfreq(w)[None]
    for i in range(oct):
        f=np.fft.fft2(r.standard_normal((h,w)))*np.exp(-2*np.pi**2*((fy*sy/2**i)**2+(fx*sx/2**i)**2)); n=np.real(np.fft.ifft2(f)); out+=amp*n/n.std(); amp*=.55
    out/=out.std(); return 1/(1+np.exp(-1.5*out))
def st(a,b,v): v=np.clip((v-a)/(b-a),0,1); return v*v*(3-2*v)
def grid(n,R): a=(np.arange(n)+.5)/n*2*R-R; x,y=np.meshgrid(a,a); return x,y,np.hypot(x,y),np.arctan2(y,x)
def polar(N,r,th,r0,r1,wind):
    "Reads a strip (rows: outwards, columns: round) in a circle; wind(r): how far each ring is turned"
    h,w=N.shape; v=np.clip((r-r0)/(r1-r0),0,1)*(h-1); u=((th+wind(r))/(2*np.pi)%1)*w; i=np.floor(v).astype(int); j=np.floor(u).astype(int); fv=v-i; fu=u-j; i1=np.minimum(i+1,h-1)
    return (N[i,j%w]*(1-fu)+N[i,(j+1)%w]*fu)*(1-fv)+(N[i1,j%w]*(1-fu)+N[i1,(j+1)%w]*fu)*fv
def heat(t):
    "Colour of glowing gas, t 0 cold to 1 hot"
    P=np.array([[92,20,30],[176,44,22],[242,104,26],[255,172,60],[255,216,124],[255,250,236]],float); x=np.clip(t,0,1)*5; i=np.minimum(x.astype(int),4); f=(x-i)[...,None]; return P[i]*(1-f)+P[i+1]*f
def save(name,rgb,a,q=62,aq=70):
    im=np.dstack([np.clip(rgb,0,255),np.clip(a,0,1)*255]).astype(np.uint8); p=os.path.join(OUT,name+'.webp'); Image.fromarray(im,'RGBA').save(p,quality=q,alpha_quality=aq,method=6); print(name,im.shape,os.path.getsize(p)//1024,'KB')
def over(c,a,c2,a2):
    "c2 with a2 laid over c with a"
    A=a2+a*(1-a2); return (c2*a2[...,None]+c*(a*(1-a2))[...,None])/np.maximum(A,1e-4)[...,None],A

# ---- gas: radius 1 is the edge of the black. Two rings, so that the inner one can turn faster
def gas(name,n,R,a,b,hot,seed,soft):
    x,y,r,th=grid(n,R); w=lambda r:1.9*np.log(np.maximum(r,.2))*1.0
    N=noise(200,1400,7,95,seed); F=noise(260,1600,2.6,70,seed+1,3); B=noise(60,700,16,120,seed+2,2)
    nn=polar(N,r,th,a,b,w); ff=polar(F,r,th,a,b,w); bb=polar(B,r,th,a,b,w)
    u=(r-a)/(b-a); env=st(0,.10,u)*(1-st(soft,1,u)); line=st(.52,.86,ff); arm=.5+.5*np.cos(3*(th+2.6*np.log(r))+3*(bb-.5)); d=np.clip(.10+.9*nn*(.25+.9*bb)+.30*arm,0,1.2)
    t=hot[0]+(hot[1]-hot[0])*u+.34*(nn-.5)+.30*line*(bb+.2)+.16*(arm-.5)-.10; A=env*np.clip(.18+.95*d*(.45+.55*nn)+.45*line,0,1)
    save(name,heat(t),A)
gas('gas_out',360,3.9,1.95,3.8,(.66,.12),11,.25)
gas('gas_in',300,2.6,1.36,2.5,(.97,.50),21,.45)
# the light of the far side, bent over the hole: a ring that looks at you
x,y,r,th=grid(300,2.1); F=noise(200,1400,3,90,31,3); N=noise(120,900,10,80,32); ff=polar(F,r,th,1.0,2.05,lambda r:.9*r); nn=polar(N,r,th,1.0,2.05,lambda r:.9*r)
u=(r-1.03)/1.0; env=st(0,.06,u)*np.exp(-np.maximum(0,u-.08)*2.9)*(1-st(.75,1,u)); save('gas_bow',heat(.98-1.15*u+.30*(nn-.5)+.16*st(.55,.9,ff)),env*np.clip(.5+.55*nn+.3*st(.5,.85,ff),0,1))

# ---- water that winds down: 1 is where the pull ends. Arms with a steep lit edge that carries torn foam, a shaded back, and fine lace between them
def water(name,n,a,b,seed,arms,wind,deep,q=56):
    x,y,r,th=grid(n,b); w=lambda r:wind*np.log(np.maximum(r,.03))
    G=noise(300,1500,26,13,seed+1,4); B=noise(80,700,16,60,seed+2,3); g=polar(G,r,th,a,b,w); c=polar(B,r,th,a,b,w)
    u=(r-a)/(b-a); env=st(0,.14,u)*(1-st(.42,1,u)); p=(arms*(th+w(r))/(2*np.pi)+.30*(c-.5)+.07*(g-.5))%1
    sh=np.zeros(r.shape+(3,)); A=np.zeros(r.shape); one=np.ones_like(sh); lay=lambda col,al:over(sh,A,np.array(col,float)*one,np.clip(al,0,1))
    sh,A=lay([4,28,96],env*deep*st(.62,.05,p)); sh,A=lay([96,200,255],env*.55*st(.35,.86,p)*(1-st(.95,1,p)))
    crest=st(.74,.90,p)*(1-st(.955,1,p)); torn=np.clip(crest*1.5-(1-g)*1.0,0,1); lace=st(.60,.74,g)*(1-st(.80,.95,g))*st(.25,.8,p)*(1-st(.95,1,p)); drag=st(.66,.8,g)*st(.16,.02,p)
    sh,A=lay([244,253,255],env*np.clip(1.25*st(.05,.5,torn)+.38*lace+.5*drag,0,1)); save(name,sh,A,q,55)
water('whirl_out',330,.30,1.0,41,3,2.5,.50)
water('whirl_in',230,.085,.54,51,4,1.7,.66)

# ---- the swell of the joy of the Sea: one length of it, it repeats to the sides (the first 64 points stand once more at its end)
def swell(n=512,h=300,top=54):
    y,x=np.mgrid[0:h,0:n].astype(float); E=noise(8,n,1,26,61,4)[3]; edge=top+20*(E-.5)*2; d=y-edge
    A1=noise(h,n,7,8,62,2); A2=noise(h,n,15,11,63,2); B=noise(h,n,30,40,64,2); V=noise(h,n,60,9,65,3)
    lace=np.exp(-((A1-.5)/.055)**2); lace2=np.exp(-((A2-.5)/.045)**2)
    u=np.clip(d/(h-top-6),0,1); one=np.ones((h,n,3)); C=np.zeros((h,n,3)); A=np.zeros((h,n)); lay=lambda c,a: over(C,A,np.array(c,float)*one,np.clip(a,0,1))
    C,A=lay([4,30,92],.42*np.exp(-np.maximum(0,-d)/13)*(d<2))          # the trough before it lies in the shade
    inside=st(-1.5,1.5,d)
    C,A=lay([30,168,226],inside*(1-u)**1.5*.88); C,A=lay([120,246,226],inside*.72*np.exp(-((d-58)/40)**2)*(.55+.6*B)) # the light comes through where the water is thin
    C,A=lay([10,92,178],inside*.55*np.exp(-((d-24)/15)**2)*(.4+.9*B))  # the hollow under the lip
    C,A=lay([214,255,250],inside*.55*lace2*np.exp(-d/95)*(1-np.exp(-d/22)))  # light lines on its back
    C,A=lay([196,250,250],inside*.30*st(.62,.9,V)*(1-u)**1.2*st(20,80,d))   # streaks that it draws up
    f=np.exp(-(np.maximum(0,d)/(15+15*B))**2); C,A=lay([255,255,255],inside*np.clip(1.5*f-.9*(1-f)*(1-A1)-.25,0,1)); C,A=lay([255,255,255],inside*.85*lace*np.exp(-d/34))
    C,A=lay([150,214,238],inside*.5*st(.60,.78,A1)*np.exp(-((d-10)/9)**2))  # the foam has lumps
    save('swell',np.concatenate([C,C[:,:64]],1),np.concatenate([A,A[:,:64]],1),58,62)
swell()
