# The ground of each place, seen from above, painted once (2 January 2027, third version: PLAYFUL, not real. He: 'places seem too real, make it properly playable, look good'. Large clear shapes in few flat tones with a soft edge, like a good picture book; nothing like a photo). It repeats without a seam in both directions. python beds.py [name ...]
# One picture holds three grey maps side by side: SHADE (how dark), LIGHT (how light), FIRE (its second colour: the glow in the cracks, the sun on the sea, the heart of a nebula).
# web/at_beds.js mixes them with the four colours of a chapter, so one picture is four worlds. No hard edge, nothing that looks as if it could be touched.
# python beds.py [names]
import numpy as np, os, sys
from PIL import Image, ImageDraw
W,H=384,768; HERE=os.path.dirname(os.path.abspath(__file__)); Y,X=np.mgrid[0:H,0:W].astype(float)
FY=np.fft.fftfreq(H)[:,None]; FX=np.fft.fftfreq(W)[None,:]; FR=np.hypot(FX,FY)
def blur(a,s,sy=None): sy=s if sy is None else sy; return np.real(np.fft.ifft2(np.fft.fft2(a)*np.exp(-2*np.pi**2*((FX*s)**2+(FY*sy)**2))))
def norm(a): a=a-a.mean(); return a/a.std()
def noise(seed,s,sy=None): return norm(blur(np.random.RandomState(seed).randn(H,W),s,sy))
def fbm(seed,s,n=5,g=0.55): return norm(sum(noise(seed+i,s/2**i)*g**i for i in range(n)))
def warp(a,dx,dy): # takes a where it lies dx, dy further, round the edges
    x=(X+dx)%W; y=(Y+dy)%H; x0=x.astype(int); y0=y.astype(int); u=x-x0; v=y-y0; x1=(x0+1)%W; y1=(y0+1)%H
    return (a[y0%H,x0%W]*(1-u)+a[y0%H,x1]*u)*(1-v)+(a[y1%H,x0%W]*(1-u)+a[y1%H,x1]*u)*v
def cells(seed,n,dx=0,dy=0,sy=1): # to the nearest edge between two cells, to the middle, and which cell
    r=np.random.RandomState(seed); P=r.rand(n,2)*[W,H]; x=X+dx; y=Y+dy; D=np.stack([np.hypot((x-a+W/2)%W-W/2,((y-b+H/2)%H-H/2)*sy) for a,b in P]); I=D.argmin(0); S=np.sort(D,0); return S[1]-S[0],S[0],I
step=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
dx_=lambda a:(np.roll(a,-1,1)-np.roll(a,1,1))/2
dy_=lambda a:(np.roll(a,-1,0)-np.roll(a,1,0))/2
SS=3
def paper(): im=Image.new('L',(W*SS,H*SS),0); return im,ImageDraw.Draw(im)
def down(im): return np.asarray(im.resize((W,H),Image.BOX)).astype(float)/255
def wraps(x,y,m): # the places where something that is m large must also be drawn, so that it comes round
    return [(x+a,y+b) for a in (-W,0,W) for b in (-H,0,H) if -m<x+a<W+m and -m<y+b<H+m]
OUT={}
Z=1.5 # the picture in the page is so many times finer than the painting
def crisp(a): # larger, and every edge a little steeper, without a halo: the clear look on a sharp screen
    from scipy import ndimage as nd
    p=24; b=np.pad(a,p,'wrap'); b=nd.zoom(b,Z,order=3,grid_mode=True,mode='nearest'); lo=nd.minimum_filter(b,5); hi=nd.maximum_filter(b,5); b=np.clip(b+1.5*(b-nd.gaussian_filter(b,1.7)),lo,hi); q=int(p*Z); return b[q:-q,q:-q]
def save(name,shade,light,fire,q=62):
    a=np.concatenate([crisp(np.clip(m,0,1)) for m in (shade,light,fire)],1); a=(np.clip(a,0,1)*255).round().astype('uint8'); f=os.path.join(HERE,'out','bed_%s.webp'%name); Image.fromarray(a).convert('RGB').save(f,quality=q,method=6); print(name,a.shape,os.path.getsize(f)/1000,'KB'); OUT[name]=f

# ---------- the tools of this style ----------
def flat(a,t,e=0.035): # everything above t: one flat shape with a soft edge. e: how soft
    return step(t-e,t+e,a)
def line(a,t,w): # the line where a is t, about w points wide, the same width everywhere
    g=np.hypot(dx_(a),dy_(a))+1e-4; return 1-step(w*.5,w*.5+1.1,np.abs(a-t)/g)
def soft(a): return blur(np.clip(a,0,1),0.55)
def marks(f,n,seed): # n small drawings f(dr,x,y,i), each also round the edges
    r=np.random.RandomState(seed); im,dr=paper()
    for i in range(n):
        x,y=r.rand()*W,r.rand()*H
        for px,py in wraps(x,y,40): f(dr,px,py,i)
    return down(im)
def curve(dr,P,w,v=255): dr.line([(x*SS,y*SS) for x,y in P],fill=v,width=int(w*SS),joint='curve')
def blob(dr,x,y,r,v=255,k=1): dr.ellipse([(x-r)*SS,(y-r*k)*SS,(x+r)*SS,(y+r*k)*SS],fill=v)

def field(): # a meadow: two soft swells of lighter grass, little tufts, here and there a few tiny flowers
    a=warp(noise(6,64,40),0,X*0.0); b=noise(16,46,30)
    def tuft(dr,x,y,i):
        for k in (-1,0,1): curve(dr,[(x+k*2.6,y),(x+k*4.2,y-5.5-(k==0)*2.5)],1.7)
    t=marks(tuft,62,3); f=marks(lambda dr,x,y,i:[blob(dr,x+4.0*np.cos(k*1.2566+i),y+4.0*np.sin(k*1.2566+i),2.3) for k in range(5)],15,8)
    save('field',soft(0.55*flat(-b,0.55)+0.30*flat(-b,1.25)),soft(0.42*flat(a,0.35)+0.30*flat(a,1.05)+0.55*t),soft(0.85*f),62)

def sea(): # clear water: large deep places, and the light that the waves draw on it, a loose net of thin lines
    d=noise(21,54,46); wx,wy=noise(31,26)*9,noise(32,26)*9; e,c,_=cells(7,17,wx,wy); e2,_,_=cells(9,30,wy*.8,wx*.8)
    net=(1-step(1.1,3.0,e))*flat(noise(33,40),-0.5,0.5); net2=(1-step(0.5,1.8,e2))*flat(noise(34,30),0.2,0.4)
    save('sea',soft(0.45*flat(-d,0.15)+0.40*flat(-d,0.95)),soft(0.40*flat(d,0.75)+0.26*net2),soft(0.52*net),62)

def frost(): # a frozen lake: large plates in three calm tones, thin white cracks, here and there a slanting shine
    wx,wy=noise(41,40)*5,noise(42,40)*5; e,_,i=cells(12,11,wx,wy); tone=np.array([0,.55,.25,.8,0,.4,.15,.65,0,.3,.5])[i%11]; rim=(1-step(0.5,2.0,e))
    shine=np.zeros((H,W)); k=(X*2-Y)%W; m=noise(45,40)
    for a,w in ((60,15),(84,5),(250,10)): shine=np.maximum(shine,(1-step(w*.5,w*.5+1.5,np.abs(k-a)))*flat(m,0.35,0.12))
    save('frost',soft(0.62*tone),soft(0.42*flat(noise(46,50),0.7)+0.30*shine),soft(0.62*rim*flat(noise(47,36),-0.7,0.5)),62)

def storm(): # above the clouds at night: round heaps of cloud, one behind the other, each with a light upper edge
    r=np.random.RandomState(5); S=np.zeros((H,W)); L=np.zeros((H,W)); F=np.zeros((H,W)); S+=0.85
    for layer,(n,q,sh,li) in enumerate(((7,1.0,.50,0.0),(6,.9,.22,.10),(4,.8,.0,.30))):
        im,dr=paper(); up,du=paper()
        for c in range(n):
            x,y=r.rand()*W,(c+.5*r.rand())/n*H; w=(70+50*r.rand())*q
            for px,py in wraps(x,y,190):
                R=np.random.RandomState(c*7+layer); 
                for j in range(9):
                    u=(j/8-.5)*2; rr=w*(0.20+0.24*(1-u*u)+0.10*R.rand()); blob(dr,px+u*w,py-rr*0.25+6*R.randn(),rr,255,.82); blob(du,px+u*w,py-rr*0.25+6*0+4,rr,255,.82)
        a=down(im); S=S*(1-a)+sh*a; L=L*(1-a)+li*a; lit=np.clip(a-np.roll(a,5,0),0,1); L=np.maximum(L*1.0,lit*(0.30+0.18*layer)); F=F*(1-a)+a*(0.35 if layer else 0.15)
    save('storm',soft(S),soft(L),blur(F,9),58)

def wild(): # the floor of a jungle: large calm leaves lying over each other, dark to light, with one pale rib
    r=np.random.RandomState(11); S=np.full((H,W),.80); L=np.zeros((H,W))
    for layer,(n,l,sh,li) in enumerate(((26,86,.52,0.),(20,74,.24,.04),(11,62,.0,.24))):
        for c in range(n):
            x,y=r.rand()*W,r.rand()*H; t=r.rand()*6.28; im,dr=paper(); rb,dq=paper(); ln=l*(.8+.4*r.rand()); wd=ln*(.24+.10*r.rand()); bendy=(r.rand()-.5)*.5
            for px,py in wraps(x,y,ln+8):
                P=[];Q=[];M=[]
                for j in range(17):
                    u=j/16; h=wd*np.sin(np.pi*u**.78)**.9; a=t+bendy*u; cx,cy=px+np.cos(a)*ln*u,py+np.sin(a)*ln*u; P.append(((cx-np.sin(a)*h)*SS,(cy+np.cos(a)*h)*SS)); Q.append(((cx+np.sin(a)*h)*SS,(cy-np.cos(a)*h)*SS)); M.append((cx,cy))
                dr.polygon(P+Q[::-1],fill=255); curve(dq,M[1:14],1.6)
            a=down(im); b=down(rb)*a; S=S*(1-a)+sh*a; L=L*(1-a)+(li+0.16*b)*a
    F=blur(flat(noise(13,30),1.2,.2),7)
    save('wild',soft(S),soft(L),np.zeros((H,W)),58)

def lava(): # a dark crust in large round plates; between them it glows, wide here, thin there
    wx,wy=noise(61,30)*8,noise(62,30)*8; e,c,i=cells(23,15,wx,wy); w=2.2+5.2*flat(noise(63,46),0.25,0.9); top=step(14,17,e-w)
    hot=1-step(w,w+1.6,e); core=1-step(w*.30,w*.30+1.4,e); near=np.exp(-np.maximum(0,e-w)/9.)
    save('lava',soft(0.55*(1-top)*(1-hot)),soft((0.20+0.25*np.array([0,1,0,.5,0,.8,.2])[i%7])*top),np.clip(soft(0.50*hot+0.42*core)+0.20*near*(1-hot),0,1),62)

def dune(): # dunes from above: long bows, one behind the other, each with a bright crest, sun on one side and shade on the other
    q=6; bow=0.62*np.sin(2*np.pi*(X/W)+0.6)*0.5+0.20*np.sin(2*np.pi*(2*X/W+Y/H*1)+1.1)+0.10*noise(72,60); u=Y/H*q+bow; v=u%1.0; n=np.floor(u)%q; fade=flat(noise(75,52),-0.5,.7)
    shade=(1-step(0.26,0.29,v+0.10*noise(76,60)))*step(0,0.015,v); deep=(1-step(0.11,0.14,v))*step(0,0.015,v); lit=step(0.80,0.83,v); crest=step(0.962,0.975,v)
    rip=np.sin((u*13+0.35*noise(73,26))*6.283); wind=flat(rip,0.80,.12)*step(0.36,0.42,v)*(1-step(0.70,0.78,v))*flat(noise(74,34),0.25,.25)
    save('dune',soft((0.48*shade+0.34*deep)*(0.45+0.55*fade)),soft(0.34*lit*(0.5+0.5*fade)+0.26*wind),soft(0.42*crest*fade),62)

def space(): # the night between the stars: two wide ribbons of coloured dust in flat steps, and calm darkness between them (the stars come in the page)
    a=fbm(81,74,2,.35); b=fbm(91,66,2,.35)
    S=0.55*flat(-a,0.1)*flat(-b,0.0)+0.25*flat(-a,0.9); L=0.24*flat(a,0.35)+0.26*flat(a,0.95)+0.26*flat(a,1.55); F=0.20*flat(b,0.65)+0.24*flat(b,1.2)+0.26*flat(b,1.8)
    save('space',soft(S),soft(L*(1-0.6*flat(b,0.65))),soft(F),62)

if __name__=='__main__':
    A=sys.argv[1:]; L=[f for f in [field,sea,frost,storm,wild,lava,dune,space]]; N=[a for a in A if a!='look']
    for f in L:
        if (not N or f.__name__ in N) and '-' not in N: f()
    if 'look' in A: look([n for n in N if n!='-'] or [f.__name__ for f in L])
