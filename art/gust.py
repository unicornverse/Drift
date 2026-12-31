# Paints one gust of Wind: out/gust.webp, white only. It leaves its left middle and runs to the right: a front of pressed air, and fine threads of wind behind it.
import numpy as np
from PIL import Image
S=2; W,H=300*S,300*S; y,x=np.mgrid[0:H,0:W].astype(np.float32); x=x/S-6; y=y/S-150; r=np.hypot(x,y)/280; a=np.arctan2(y,x)
def grid(s): return np.random.default_rng(s).random((64,64)).astype(np.float32)
def noise(px,py,s):
    G=grid(s); ix=np.floor(px).astype(int); iy=np.floor(py).astype(int); fx=px-ix; fy=py-iy; fx=fx*fx*(3-2*fx); fy=fy*fy*(3-2*fy); g=lambda i,j:G[j%64,i%64]
    return (g(ix,iy)*(1-fx)+g(ix+1,iy)*fx)*(1-fy)+(g(ix,iy+1)*(1-fx)+g(ix+1,iy+1)*fx)*fy
sm=lambda p,q,v:(lambda t:t*t*(3-2*t))(np.clip((v-p)/(q-p),0,1))
b=a+0.10*np.sin(r*7)+0.05*np.sin(r*15+1); wide=1-sm(0.42,0.98,np.abs(a)/0.98); R=0.93-0.10*(a/0.98)**2+0.012*np.sin(a*19)
front=sm(R-0.17,R-0.012,r)**2.2*(1-sm(R-0.004,R+0.008,r)); second=0.45*sm(R-0.36,R-0.25,r)**2*(1-sm(R-0.245,R-0.225,r))
th=np.clip(noise(b*30+40,r*2.2,3)*0.62+noise(b*62+80,r*3.1,5)*0.38,0,1); threads=sm(0.56,0.84,th)*sm(0.10,0.42,r)*(1-sm(R-0.10,R,r))
A=np.clip(front*0.92+second*0.7+threads*0.62+0.10*sm(0.2,0.8,r)*(r<R),0,1)*wide*(r<1); im=np.dstack([np.full_like(A,255)]*3+[A*255]).astype(np.uint8)
I=Image.fromarray(im,'RGBA').resize((450,450),Image.LANCZOS); I.save('out/gust.webp',quality=70,alpha_quality=75,method=6); bg=Image.new('RGBA',I.size,(196,71,106,255)); bg.alpha_composite(I); bg.convert('RGB').save('/tmp/gust.png')
