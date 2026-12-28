# python3 view.py KEY[,KEY] MODE OUT.png   MODE: forms (4 forms large) | max (Max very large) | life (Max, 6 moments) | moods (Max: 6 faces) | small (all forms as in the game, 44 points) | sheet
import sys,os
from playwright.sync_api import sync_playwright
D=os.path.dirname(os.path.abspath(__file__)); K=sys.argv[1].split(','); M=sys.argv[2]; OUT=sys.argv[3]
js=open(D+'/kit.js').read().replace('"use strict";','')+'\n'+'\n'.join(open(f'{D}/chars/{k}.js').read() for k in K if os.path.exists(f'{D}/chars/{k}.js'))
W,H={'forms':(1600,470),'max':(760,820),'life':(1500,1000),'moods':(1500,1000),'small':(560,130),'sheet':(1600,240*len(K)),'allmax':(1680,1680),'allsmall':(1120,260)}[M]
page='<body style="margin:0"><canvas id=c width=%d height=%d></canvas><script>{\n%s\nconst c=document.getElementById("c").getContext("2d");const K=%s,M="%s",W=%d,H=%d;'%(W,H,js,str(K),M,W,H)+r'''
const cell=(k,f,x,y,w,h,r,o)=>{c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.fillStyle=ART[k].bg;c.fillRect(x,y,w,h);c.fillStyle='rgba(0,0,0,.16)';c.beginPath();c.ellipse(x+w/2,y+h*.63+r*1.02,r*.95,r*.13,0,0,7);c.fill();Stage.draw(c,k,f,x+w/2,y+h*.63,r,o);c.restore();};
const k=K[0];
if(M=='forms')for(let f=0;f<4;f++)cell(k,f,f*400,0,400,470,130,{t:1.2});
if(M=='max')cell(k,3,0,0,760,820,250,{t:1.2});
if(M=='life')for(let i=0;i<6;i++)cell(k,3,i%3*500,(i/3|0)*500,500,500,145,{t:1+i*.23,go:i>2?1:0});
if(M=='moods')['calm','blink','happy','fierce','wide','scared'].forEach((m,i)=>cell(k,3,i%3*500,(i/3|0)*500,500,500,145,{t:1.2,mood:m,lx:0,ly:0}));
if(M=='small')for(let f=0;f<4;f++)cell(k,f,f*140,0,140,130,34,{t:1.2});
if(M=='sheet')K.forEach((k,j)=>{for(let f=0;f<4;f++)cell(k,f,f*400,j*240,400,240,66,{t:1.2});});
if(M=='allmax')K.forEach((k,j)=>cell(k,3,j%4*420,(j/4|0)*420,420,420,120,{t:1.2}));if(M=='allsmall')K.forEach((k,j)=>cell(k,3,j%8*140,(j/8|0)*130,140,130,32,{t:1.2}));window.done=1;}</script>'''
tmp=f'{D}/out/_{os.getpid()}.html'; open(tmp,'w').write(page)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome'); g=b.new_page(viewport={'width':W,'height':H}); g.on('pageerror',lambda e:print('ERR',e)); g.goto('file://'+tmp); g.wait_for_timeout(100); g.screenshot(path=OUT); b.close()
os.remove(tmp)
