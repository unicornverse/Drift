# Pictures of the story, straight from app/src/main/assets/index.html. CHROME=path of chrome if playwright has none of its own.
#   python story.py film out.png [who[:form]] 0.5,1.4,1.7,2.1,2.6,3.2,3.4,3.7   the start (seconds). who: dot, water, ... or new (somebody who has never played)
#   python story.py lose out.png [who[:form]] 56,64,74,82,90,104,120,190   the losing moment (frames after the blow, 60 = one second)
#   python story.py back out.png [who[:form]] 1,5,9,13,16,20,26,32         play is pressed: the light jumps back (frames)
#   python story.py begin out.png [who[:form]] 2,6,10,16,24,36,48,62       the first second of a run (frames)
#   python story.py all out.png lose 150    all ten characters at one moment (lose, back or film). SIZE=360x640 another screen. FROM=dart, below, wall: what hits you
import asyncio,io,os,sys
from PIL import Image
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); P=os.path.join(H,'..','..','app','src','main','assets','index.html'); KE='dot fire water ice stone slime gilt iron mercury diamond'.split()
VW,VH=[int(q) for q in os.environ.get('SIZE','412x892').split('x')]; FROM=os.environ.get('FROM','dart')
exec([l for l in open(os.path.join(H,'look_run.py'),encoding='utf-8').read().split('\n') if l.startswith('SAVE=')][0])
GO="window.go=n=>{for(let i=0;i<n;i++){__d.Game.step(1/60);__d.Game.draw(1/60)}};"
LOSE="const {Game,V}=__d;go(60);Game.start(V.W/2,V.H*.65);const G=Game.g;for(let i=0;i<150;i++){G.grace=9;G.move(Math.sin(i/22)*2,0);go(1)}G.orbs=[];G.darts=[];G.walls=[];G.booms=[];G.score=%d;G.grace=0;G.shield=0;G.t=9;"%int(os.environ.get('SCORE','4210'))+{'dart':"G.darts.push({x:G.p.x+6,y:G.p.y-6,vx:0,vy:0,a:2.2,r:9,in:true});",'below':"G.darts.push({x:G.p.x+2,y:G.p.y+7,vx:0,vy:0,a:-1.57,r:9,in:true});",'wall':"G.walls.push({y:G.p.y-8,gap:G.p.x+130,gw:80,v:0});"}[FROM]+"for(let i=0;i<40&&!G.over;i++)go(1);while(Game.hold>0)go(1);window.t0=Game.endT;"
SET={'film':"()=>{"+GO+"__d.S.met.tale=0;__d.UI.go('tale',1)}",'begin':"()=>{"+GO+"__d.UI.go('home');go(40);const s=__d.UI.hits.filter(h=>h.id==='start').pop();__d.UI.down(s.x+s.w/2,s.y+s.h/2)}",'lose':"()=>{"+GO+LOSE+"}",'back':"()=>{"+GO+LOSE+"go(+'%s');__d.UI.down(__d.V.W/2,__d.V.H-90);}"%os.environ.get('WAIT','170')}
async def page(b,what,who):
    q=(who+':0').split(':'); f=int(q[1]); g=await (await b.new_context(viewport={'width':VW,'height':VH},device_scale_factor=float(os.environ.get('DPR','1.5')))).new_page(); g.on('pageerror',lambda e:print('ERR',who,str(e)[:400]))
    sv='{"runs":0,"coins":0}' if q[0]=='new' else SAVE.replace('"pal":"dot"','"pal":"%s"'%q[0]).replace('"gems":50','"gems":0').replace('"up":{"dot":[5,5,5]}','"up":{"%s":%s}'%(q[0],['[0,0,0]','[2,2,1]','[4,3,3]','[5,5,5]'][f])).replace('"s":12345','"s":912345').replace('"all":4','"all":9')
    await g.add_init_script("window.__shots=1;localStorage['drift.full']="+repr(sv)); await g.goto('file:///'+os.path.abspath(P).replace('\\','/').lstrip('/')); await g.wait_for_timeout(500); await g.evaluate(SET[what]); return g
async def pic(g): return Image.open(io.BytesIO(await g.screenshot())).convert('RGB')
async def m(what,out,who,cuts):
  async with async_playwright() as p:
    c=os.environ.get('CHROME'); b=await p.chromium.launch(args=['--no-sandbox'],**({'executable_path':c} if c else {})); I=[]; w=int(os.environ.get('W','309')); h=w*VH//VW
    if what=='all':
      for k in KE: g=await page(b,who,k+':'+os.environ.get('FORM','0')); await g.evaluate("n=>go(n)",cuts[0]); I.append((await pic(g)).resize((w,h))); await g.close()
    else:
      g=await page(b,what,who); last=0
      for q in cuts: await g.evaluate("n=>go(n)",q-last); last=q; I.append((await pic(g)).resize((w,h)))
    n=min(5 if what=='all' else int(os.environ.get('N','8')),len(I)); o=Image.new('RGB',(w*n,h*-(-len(I)//n)))
    for i,x in enumerate(I): o.paste(x,(i%n*w,i//n*h))
    o.save(out); await b.close()
if __name__=='__main__':
    a=sys.argv; who=a[3] if len(a)>4 else 'dot'; q=a[-1].split(','); film=a[1]=='film' or a[1]=='all' and who=='film'; asyncio.run(m(a[1],a[2],who,[round(float(x)*(60 if film else 1)) for x in q]))
