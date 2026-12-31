# python art/king.py [layer ...] : paints the king of the shadows and the small ones for the story, in layers, into art/out/k_*.webp. Needs numpy and pillow.
# Smooth, simple, black, like every shadow of the game. (Fur was tried on 31 December 2026 and refused: "it's not even matching with our entire game".)
# Each layer: the shape, nearly black with a quiet edge of night light, and *_lit: only the light that falls on it (white; web/story.js gives it its colour).
import os,sys,numpy as np
from PIL import Image
D=os.path.dirname(os.path.abspath(__file__)); Q=2   # Q: painted twice as large, then made small: clean edges
def oval(x,y,a,b): return lambda X,Y:(lambda u,v:(lambda k,m:k*(k-1)/np.maximum(m,1e-6))(np.hypot(u,v),np.hypot(u/a,v/b)))((X-x)/a,(Y-y)/b)
def tube(P,n=26):  # a round tube through points (x, y, radius), smooth
    P=np.array(P,float); C=[]
    for i in range(len(P)-1):
        p,a,b,q=P[max(0,i-1)],P[i],P[i+1],P[min(len(P)-1,i+2)]
        for u in np.linspace(0,1,n,endpoint=i==len(P)-2): C.append(.5*(2*a+(b-p)*u+(2*p-5*a+4*b-q)*u*u+(3*a-p-3*b+q)*u**3))
    def f(X,Y):
        d=np.full(X.shape,1e9)
        for x,y,r in C: d=np.minimum(d,np.hypot(X-x,Y-y)-r)
        return d
    return f
def melt(F,k):  # they flow into each other like ink, k: how softly
    def f(X,Y):
        d=F[0](X,Y)
        for g in F[1:]:
            e=g(X,Y); h=np.clip(.5+.5*(e-d)/k,0,1); d=e+(d-e)*h-k*h*(1-h)
        return d
    return f
step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def paint(W,H,ox,oy,S,round_,high,L,cold=1.,fade=None,low=None):
    """round_: how far from the edge it curves. high: how thick. L: the light x, y, z, reach, strength. fade(X, Y): where the edge light may be seen"""
    Y,X=np.mgrid[0:H*Q,0:W*Q].astype(float); X=(X+.5)/Q-ox; Y=(Y+.5)/Q-oy; d=-S(X,Y); a=np.clip(d*Q+.5,0,1); t=np.clip(d/round_,0,1); z=high*np.sqrt(np.maximum(0,1-(1-t)**2))
    from PIL import ImageFilter
    def soft(m,r):  # a small blur, so no crease is seen in the light
        k=np.exp(-.5*(np.arange(-3*r,3*r+1)/r)**2); k/=k.sum(); m=np.apply_along_axis(lambda v:np.convolve(np.pad(v,3*r,'edge'),k,'valid'),0,m); return np.apply_along_axis(lambda v:np.convolve(np.pad(v,3*r,'edge'),k,'valid'),1,m)
    z=soft(z,5*Q); gy,gx=np.gradient(z,1/Q); n=np.stack([-gx,-gy,np.ones_like(z)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); nx,ny,nz=n[...,0],n[...,1],n[...,2]
    rim=(1-nz)**1.6*np.clip(-ny*.8+.25-nx*.25,0,1)*cold
    if fade is not None: rim=rim*fade(X,Y)
    A=np.array([9,6,20.]); B=np.array([74,58,150.]); base=A+(B-A)*np.clip(rim*.9,0,1)[...,None]
    lx,ly,lz=L[0]-X,L[1]-Y,L[2]-z; r=np.sqrt(lx*lx+ly*ly+lz*lz); dot=(nx*lx+ny*ly+nz*lz)/r; f=L[3]**2/(r*r+L[3]**2); lit=np.clip(((np.clip(dot+.15,0,None)/1.15)**1.3*f*1.3+(1-nz)**1.4*.35*f*np.clip(dot+.4,0,1))*L[4],0,1); lit=lit*step(.03,.22,lit); lit=lit if low is None else lit*low(X,Y)
    im=lambda rgb,al:Image.fromarray(np.dstack([rgb,al*255]).round().clip(0,255).astype('uint8'),'RGBA').resize((W,H),Image.LANCZOS)
    return im(base,a),im(np.full(base.shape,255.),lit*a)
mir=lambda F:[f for x,y,a,b in F for f in ([oval(x,y,a,b)] if x==0 else [oval(x,y,a,b),oval(-x,y,a,b)])]
HOLD=(0,110,370,215,1.0)
small=lambda L:paint(260,380,130,268,melt([oval(0,8,100,92),tube([[0,-10,84],[8,-72,60],[14,-122,34],[2,-168,17],[-16,-206,4]]),tube([[-56,-20,40],[-76,-66,22],[-84,-108,4]]),tube([[56,-20,40],[76,-60,20],[86,-94,4]])],16),70,70,L)
LAYERS={
 'body':lambda:paint(960,790,480,380,melt([oval(0,-120,222,205),oval(0,70,262,240),oval(0,250,330,118)]+mir([[330,326,78,42],[200,340,100,44],[64,348,92,44]]),46),150,150,HOLD,1.,lambda X,Y:1-step(120,290,Y),lambda X,Y:(1-step(150,330,Y))*(1-step(200,300,np.abs(X)))),
 'arm':lambda:paint(440,420,320,120,melt([tube([[-196,-14,56],[-228,72,58],[-186,168,54],[-92,208,48]]),oval(-52,204,62,50)],22),50,64,(40,140,190,120,1.35),1.1,lambda X,Y:step(-20,90,Y)),
 'lock':lambda:paint(170,330,85,290,melt([tube([[0,20,50],[0,-50,33],[3,-112,20],[6,-170,14]]),oval(8,-204,32,32)],16),30,34,(0,330,120,170,.9),1.3),
 'smallL':lambda:small((-330,-10,90,170,1.1)),'smallR':lambda:small((330,-10,90,170,1.1)),'smallT':lambda:small((0,-400,40,210,1.1)),'smallF':lambda:small((0,30,190,90,1.15)),
}
if __name__=='__main__':
    os.makedirs(D+'/out',exist_ok=True)
    for n in sys.argv[1:] or LAYERS:
        b,l=LAYERS[n](); small_=n.startswith('small')
        if not small_ or n=='smallR': b.save(D+'/out/k_%s.webp'%('small' if small_ else n),quality=90,alpha_quality=95,method=6)
        l.resize((l.width*6//10,l.height*6//10),Image.LANCZOS).save(D+'/out/k_%s_lit.webp'%n,quality=80,alpha_quality=100,method=6); print(n)
