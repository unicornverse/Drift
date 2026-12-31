# Pictures of the story, straight from app/src/main/assets/index.html. CHROME=path of chrome if playwright has none of its own.
#   python story.py film out.png [who] 0.5,1.7,2.6,3.4,3.8,4.3,5   the film of the first start (seconds). who: dot, water, ... or new (somebody who has never played)
#   python story.py lose out.png [who] 57,90,112,125,137,150,195,300   the losing scene (frames after the blow, 60 = one second)
#   python story.py begin out.png [who] 2,6,10,16,24,36,48,62   the first second of a run (frames)
import asyncio,io,os,sys
from PIL import Image
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); P=os.path.join(H,'..','..','app','src','main','assets','index.html')
exec([l for l in open(os.path.join(H,'look_run.py'),encoding='utf-8').read().split('\n') if l.startswith('SAVE=')][0])
GO="window.go=n=>{for(let i=0;i<n;i++){__d.Game.step(1/60);__d.Game.draw(1/60)}};"
SET={'film':"()=>{"+GO+"__d.UI.go('tale')}",'begin':"()=>{"+GO+"__d.UI.go('home');go(40);__d.UI.down(200,500)}",
'lose':"()=>{"+GO+"const {Game}=__d;go(120);Game.start(206,560);const G=Game.g;for(let i=0;i<620;i++){G.grace=9;G.move(Math.sin(i/22)*2,0);go(1)}G.orbs=[];for(let k=0;k<2500&&!G.over;k++){G.grace=0;G.shield=0;if(k%30==0)G.fall(G.p.x,420);const d=G.darts.filter(q=>q.in)[0];if(d&&k>20)G.move((d.x-G.p.x)*.2,(d.y-G.p.y)*.2);go(1)}}"}
async def m(what,out,who,cuts):
  async with async_playwright() as p:
    c=os.environ.get('CHROME'); b=await p.chromium.launch(args=['--no-sandbox'],**({'executable_path':c} if c else {})); g=await (await b.new_context(viewport={'width':412,'height':892},device_scale_factor=1.5)).new_page(); g.on('pageerror',lambda e:print('ERR',str(e)[:400]))
    sv='{"runs":0,"coins":0}' if who=='new' else SAVE.replace('"pal":"dot"','"pal":"%s"'%who).replace('"gems":50','"gems":0')
    await g.add_init_script("window.__shots=1;localStorage['drift.full']="+repr(sv)); await g.goto('file:///'+os.path.abspath(P).replace('\\','/').lstrip('/')); await g.wait_for_timeout(700); await g.evaluate(SET[what]); last=0; I=[]
    for q in cuts: await g.evaluate("n=>go(n)",q-last); last=q; I.append(Image.open(io.BytesIO(await g.screenshot())).convert('RGB').resize((309,669)))
    n=min(8,len(I)); o=Image.new('RGB',(309*n,669*-(-len(I)//n)))
    for i,x in enumerate(I): o.paste(x,(i%n*309,i//n*669))
    o.save(out); await b.close()
if __name__=='__main__':
    a=sys.argv; who=a[3] if len(a)>4 else 'dot'; q=a[-1].split(','); asyncio.run(m(a[1],a[2],who,[round(float(x)*(60 if a[1]=='film' else 1)) for x in q]))
