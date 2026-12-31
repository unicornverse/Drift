# Paints the wave of Water: out/surge.webp. Needs numpy and pillow. Not on the phone: build.py packs the picture into the page.
# One tongue of water that rushes up the road, seen from above: a foam edge, the swell behind it lit from the upper left, and foam lace that thins out.
import numpy as np
from PIL import Image
rng=np.random.default_rng(5); S=2; W,H=600*S,560*S; y,x=np.mgrid[0:H,0:W].astype(np.float32); x=(x/S-300); y=y/S-46
def grid(n,m,seed): return np.random.default_rng(seed).random((n,m)).astype(np.float32)
def noise(px,py,seed):
    G=grid(64,64,seed); ix=np.floor(px).astype(int); iy=np.floor(py).astype(int); fx=px-ix; fy=py-iy; fx=fx*fx*(3-2*fx); fy=fy*fy*(3-2*fy); g=lambda a,b:G[b%64,a%64]
    return (g(ix,iy)*(1-fx)+g(ix+1,iy)*fx)*(1-fy)+(g(ix,iy+1)*(1-fx)+g(ix+1,iy+1)*fx)*fy
def fbm(px,py,seed,o=4): return sum(noise(px*2**i,py*2**i,seed+i)*0.5**i for i in range(o))/sum(0.5**i for i in range(o))
def cells(px,py,seed):
    A=grid(48,48,seed); B=grid(48,48,seed+1); ix=np.floor(px).astype(int); iy=np.floor(py).astype(int); f1=np.full(px.shape,9.,np.float32); f2=f1.copy()
    for j in (-1,0,1):
        for i in (-1,0,1):
            cx=ix+i; cy=iy+j; d=np.hypot(cx+0.15+0.7*A[cy%48,cx%48]-px,cy+0.15+0.7*B[cy%48,cx%48]-py); f2=np.where(d<f1,f1,np.minimum(f2,d)); f1=np.minimum(f1,d)
    return f1,f2-f1
sm=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
u=x/300
front=96*u*u+260*np.clip(np.abs(u)-0.62,0,1)**1.7*2.2+34*(fbm(x/74+9,x*0+3.3,11,2)-0.5)+13*(noise(x/19,x*0+7,21)-0.5)
d=y-front                       # how far behind the front edge
wx=x+44*(fbm(x/52,y/52,31)-0.5)+13*(fbm(x/15,y/15,33,2)-0.5); wy=y+52*(fbm(x/50+5,y/58,37)-0.5)+13*(fbm(x/15+3,y/15,39,2)-0.5)
side=1-sm(0.80,0.995,np.abs(u)+0.05*(fbm(y/40,x/90,71)-0.5))
# height of the water: the thick swell at the front, a second one behind
h=1.0*np.exp(-((d-34)/30)**2)+0.42*np.exp(-((d-128-14*np.sin(x/60))/40)**2)+0.20*np.exp(-((d-235+16*np.sin(x/48+1))/44)**2)+0.10*fbm(wx/34,wy/22,41)
gy,gx=np.gradient(h,1/S); light=np.clip(0.5+9.5*(-gy*0.85*-1-gx*0.35)*1.0,0,1) if False else np.clip(0.5+7.5*(gy*0.9+gx*0.35),0,1)
body=sm(0,7,d)*(1-sm(210,500,d)); thick=np.clip(h,0,1.2)
c0=np.array([88,214,255.]); c1=np.array([22,122,240.]); c2=np.array([10,66,186.]); k=sm(0.05,0.95,thick)[...,None]
col=(c0*(1-k)+c1*k); col=col*(1-0.55*sm(0.5,0.05,light)[...,None])+c2*0.55*sm(0.5,0.05,light)[...,None]; col=col+(np.array([210,246,255.])-col)*(0.85*sm(0.58,0.98,light)**1.3)[...,None]
al=body*np.clip(0.30+0.62*(1-sm(60,330,d))+0.25*thick,0,0.97)
# foam: a dense edge of bubbles, then lace that stretches backwards and opens
f1,e1=cells(wx/15,wy/(15+0.05*np.clip(d,0,400)),51); f1b,e2=cells(wx/34+3,wy/(38+0.10*np.clip(d,0,400)),61)
far=np.clip(d/330,0,1); wv=fbm(wx/26+8,wy/30,101); lace=np.maximum(sm((0.16+0.30*wv)*(1-far),0.02,e1)*(1-sm(20,150,d))*0.9, sm((0.10+0.34*wv)*(1-far*0.7),0.02,e2)*(1-far)**0.7)
lace*=sm(0.36,0.60,fbm(wx/44+2,wy/62,81)+0.24*(1-far)**2); lace*=0.62+0.38*sm(0.1,0.4,cells(wx/6,wy/7,111)[1]); edgeW=9+30*fbm(x/26,x*0+1.7,91,3)**1.5
rim=sm(-1.5,2.5,d)*(1-sm(edgeW*0.72,edgeW*1.25,d+5*(noise(x/6,y/6,95)-0.5)*2)); bub=0.86+0.14*sm(0.05,0.35,e1)
foam=np.clip(np.maximum(rim,lace*sm(4,14,d)*0.92),0,1); shade=np.clip(0.80+0.25*light,0,1)*np.where(rim>lace,bub,1.0)
fc=np.stack([255*shade**0.8,255*shade**0.35,np.full_like(shade,255)],-1); f=foam[...,None]
A=np.clip(al+(1-al)*foam,0,1); C=np.where(A[...,None]>1e-4,(col*(al*(1-foam))[...,None]+fc*f)/np.maximum(A,1e-4)[...,None],255)
# its shadow just in front of the edge
sh=np.exp(-((d+5)/8)**2)*(d<2)*0.30; C=np.where(((A<0.02)&(d<4))[...,None],np.array([8,18,70.]),C); A=np.maximum(A,sh)
A=A*side; A[d<-30]=0
im=np.dstack([np.clip(C,0,255),A*255]).astype(np.uint8); I=Image.fromarray(im,'RGBA').resize((W//S*5//4,H//S*5//4),Image.LANCZOS); I.save('out/surge.webp',quality=82,alpha_quality=80,method=6)
bg=Image.new('RGBA',I.size,(77,104,255,255)); bg.alpha_composite(I); b2=Image.new('RGBA',I.size,(224,96,40,255)); b2.alpha_composite(I); o=Image.new('RGB',(I.width*2,I.height)); o.paste(bg.convert('RGB'),(0,0)); o.paste(b2.convert('RGB'),(I.width,0)); o.save('/tmp/surge.png')
