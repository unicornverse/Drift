# Pictures of the real game: python shots.py menu,pow,pow1,over
import os
CHROME=os.environ.get('CHROME') or None  # path of Chrome; None: the one of playwright
GAME=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../app/src/main/assets/index.html'))
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'out'); os.makedirs(OUT,exist_ok=True)
URL='file:///'+GAME.replace(os.sep,'/').lstrip('/')
import asyncio,sys,os
from playwright.async_api import async_playwright
H,O=GAME,OUT
SAVE="{school:true,taught:true,all:3,runs:9,coins:99999,gems:50,orbs:9999,pals:['fire','water','ice','stone','slime','gilt','iron','steam','mercury','diamond'],pal:'%s',up:%s,met:{slid:1},scores:{easy:[],medium:[{s:12345,d:0}],hard:[]}}"
KE='dot fire water ice stone slime gilt iron steam mercury diamond'.split()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox']); err=set()
    c=await b.new_context(viewport={'width':412,'height':892},device_scale_factor=1.5); 
    async def page(pal,up):
      g=await c.new_page(); g.on('pageerror',lambda e:err.add((e.stack or str(e))[:400])); await g.add_init_script("window.__shots=1;localStorage['drift.full']=JSON.stringify(%s)"%(SAVE%(pal,'{'+','.join(k+':'+up for k in KE)+'}'))); await g.goto(URL); await g.wait_for_timeout(500); return g
    RUN="(n)=>{const{Game,V}=__d;for(let i=0;i<n;i++){Game.step(1/60);Game.draw(1/60)}}"
    want=sys.argv[1].split(',') if len(sys.argv)>1 else ['menu','pow','over']
    if 'menu' in want:
      g=await page('water','[5,5,5]'); await g.evaluate(RUN,150); await g.screenshot(path=O+'/home.png'); await g.evaluate("__d.UI.go('pals')"); await g.evaluate(RUN,150); await g.screenshot(path=O+'/pals.png'); await g.evaluate("__d.UI.go('pal')"); await g.evaluate(RUN,90); await g.screenshot(path=O+'/pal.png'); await g.close()
    if 'pow' in want or 'pow1' in want:
      for k in KE:
        up='[5,5,5]' if 'pow' in want else '[1,1,0]'
        g=await page(k,up)
        await g.evaluate("""()=>{let s=9;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647};const{Game,V}=__d;Game.start(206,600);const g=Game.g;g.lvl=3;for(let i=0;i<260;i++){g.grace=9;g.move(Math.sin(i/15)*3,0);Game.step(1/60);Game.draw(1/60)}g.darts=[];const P=[[-120,-190],[-30,-260],[90,-210],[150,-120],[-160,-60],[40,-150],[-80,-330],[120,-340],[10,-420]];P.forEach(([x,y],i)=>g.hunt(i%3?'chase':'pounce',g.p.x+x,g.p.y+y,{in:true,s:60,a:1.6,vx:0,vy:60,hD:9,w:2.4}));for(let i=0;i<4;i++){Game.step(1/60);Game.draw(1/60)}g.pw=1;g.use()}""")
        for j,n in enumerate((9,10,14,30)):
          await g.evaluate("(n)=>{const{Game}=__d;for(let i=0;i<n;i++){Game.g.grace=9;Game.step(1/60);Game.draw(1/60)}}",n); await g.screenshot(path=f'{O}/{k}{j}.png')
        await g.close()
    if 'over' in want:
      for k in KE:
        g=await page(k,'[5,5,5]'); await g.evaluate("""()=>{const{Game}=__d;Game.start(206,600);const g=Game.g;for(let i=0;i<120;i++){g.grace=9;Game.step(1/60);Game.draw(1/60)}g.grace=0;g.score=4000;g.t=4;g.darts.push({x:g.p.x+6,y:g.p.y-6,vx:0,vy:0,a:2,r:9,in:true});for(let i=0;i<150;i++){Game.step(1/60);Game.draw(1/60)}}"""); await g.screenshot(path=f'{O}/over_{k}.png'); await g.close()
    print('errors:',err or 'none'); await b.close()
asyncio.run(main())
