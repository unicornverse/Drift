# Films a chase with the long one and puts 16 moments in one picture: python long.py dot
import os
CHROME=os.environ.get('CHROME') or None  # path of Chrome; None: the one of playwright
GAME=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../app/src/main/assets/index.html'))
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'out'); os.makedirs(OUT,exist_ok=True)
URL='file:///'+GAME.replace(os.sep,'/').lstrip('/')
import asyncio,sys
from playwright.async_api import async_playwright
from PIL import Image
src=open(HERE+'/long_hands.js',encoding='utf-8').read(); POL=src[src.index('const V=['):src.index('function one(')]
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox']); g=await b.new_page(viewport={'width':412,'height':892},device_scale_factor=2); g.on('pageerror',lambda e:print('ERR',(e.stack or '')[:300]))
    await g.add_init_script("window.__shots=1;localStorage['drift.full']=JSON.stringify({school:true,taught:true,runs:4,pal:'%s',pals:['fire','water'],scores:{easy:[],medium:[{s:90000,d:0}],hard:[]}})"%(sys.argv[1] if len(sys.argv)>1 else 'dot')); await g.goto(URL); await g.wait_for_timeout(500)
    await g.evaluate("()=>{"+POL+"""let s=25;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647};const{Game}=__d;Game.start(206,600);let g=Game.g;for(let i=0;i<90;i++){g.grace=9;Game.step(1/60);Game.draw(1/60)}g.darts=[];g.walls=[];g.plan=[];g.cues=[];g.lvl=2;g.wave={n:6,i:3,kind:'long',t:0,breath:false,T:26};g.kinds=['long'];g.grace=0;g.summon();let m=[0,0],nx=0;window.hist=[];
      window.go=n=>{for(let i=0;i<n;i++){const L=g.long;if(L&&L.segs.length&&L.h!=='burst'){nx-=1/60;if(nx<=0){nx=.12;m=plan(g,L.t>=5?'loop':'run',3)}g.move(m[0]/60,m[1]/60)}Game.step(1/60);Game.draw(1/60)}return [g.long?g.long.h+g.long.segs.length:'none',g.over]}}""")
    F=[];burst=0
    for i in range(140):
      st=await g.evaluate("go(6)"); f=f'{OUT}/L{i:03d}.png'; await g.screenshot(path=f); F.append((f,st))
      if st[0].startswith('none') and i>5: burst+=1
      if burst>9: break
    k=next((i for i,(f,s) in enumerate(F) if s[0].startswith('burst')),len(F)-1); pick=[3,8,14,22,30,38]+[max(0,k-4),k-1]+[k+j for j in (0,2,4,6,8,10,12,15)]; pick=[x for x in pick if x<len(F)]
    im=Image.new('RGB',(8*240,2*520)); [im.paste(Image.open(F[x][0]).convert('RGB').resize((238,515)),(j%8*240,j//8*520)) for j,x in enumerate(pick[:16])]; im.save(OUT+'/long.png'); print(k,F[k][1],F[-1][1]); await b.close()
asyncio.run(m())
