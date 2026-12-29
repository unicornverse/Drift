# python3 film.py KEY MODE OUT.png : still (4 forms) | film (Max, 12 moments, 1/15 s apart) | drag (steered right then stop) | moods | small | big
import sys,os
from playwright.sync_api import sync_playwright
D=os.path.dirname(os.path.abspath(__file__)); K,M,OUT=sys.argv[1:4]; F=sys.argv[4] if len(sys.argv)>4 else '3'
js=open(D+'/stage.js').read()+open(f'{D}/chars/{K}.js').read()
W,H={'still':(1600,430),'film':(1560,900),'drag':(1560,900),'moods':(1500,360),'hop':(1560,900),'looks':(1200,400),'small':(560,130),'big':(800,800)}[M]
code='const K="%s",M="%s",F=%s,W=%d,H=%d;'%(K,M,F,W,H)+r'''
const cv=document.getElementById('c'),c=cv.getContext('2d');c.fillStyle=LIVE[K].bg;c.fillRect(0,0,W,H);
const mk=(f,m='calm')=>{const b=new Body(K,1);b.skin=0;b.fo.x=b.fo.to=f;b.mood=m;b.next=9;b.gaze=9;b.idle=false;for(let i=0;i<90;i++)b.step(1/60);return b};
const cell=(b,x,y,w,h,r)=>{c.save();c.beginPath();c.rect(x,y,w,h);c.clip();Paint.draw(c,b,x+w/2,y+h*.62,r,1);c.restore()};
if(M=='still')for(let f=0;f<4;f++)cell(mk(f),f*400,0,400,430,125);
if(M=='big')cell(mk(F),0,0,800,800,235);
if(M=='film'){const b=mk(F);for(let i=0;i<12;i++){cell(b,i%4*390,(i/4|0)*300,390,300,84);for(let j=0;j<4;j++)b.step(1/60)}}
if(M=='drag'){const b=mk(F);let n=0;for(let i=0;i<12;i++){for(let j=0;j<5;j++){n++;b.step(1/60,n<28?5.5*Math.min(1,n/8):0,0)}cell(b,i%4*390,(i/4|0)*300,390,300,84)}}
if(M=='hop'){const b=mk(F);b.poke();for(let i=0;i<12;i++){cell(b,i%4*390,(i/4|0)*300,390,300,84);for(let j=0;j<4;j++)b.step(1/60)}}
if(M=='looks')for(let l=0;l<3;l++){const b=mk(0);b.skin=l;cell(b,l*400,0,400,400,120)}
if(M=='moods')Object.keys(MOODS).forEach((m,i)=>cell(mk(F,m),i*300,0,300,360,92));
if(M=='small')for(let f=0;f<4;f++)cell(mk(f),f*140,0,140,130,32);
'''
t=f'{D}/out/_{os.getpid()}.html'; open(t,'w').write(f'<body style="margin:0"><canvas id=c width={W} height={H}></canvas><script>{js}\n{code}</script>')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); g=b.new_page(viewport={'width':W,'height':H}); g.on('pageerror',lambda e:print('ERR',str(e)[:600])); g.goto('file://'+t); g.wait_for_timeout(100); g.screenshot(path=OUT); b.close()
os.remove(t)
