import os
HERE = os.path.dirname(os.path.abspath(__file__)); URL = 'file:///' + HERE.replace('\\', '/').lstrip('/') + '/'; TMP = os.path.join(HERE, 'out'); os.makedirs(TMP, exist_ok=True)
import asyncio
from playwright.async_api import async_playwright
K='dot,fire,water,ice,stone,slime,wood,gilt,iron,steam,mercury,diamond'.split(',')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(**({'executable_path': os.environ['CHROME'], 'args': ['--no-sandbox']} if os.environ.get('CHROME') else {})); pg=await b.new_page(viewport={'width':412,'height':860}); L=set(); pg.on('pageerror',lambda e:L.add((e.stack or str(e))[:300]))
    await pg.goto(URL+'play.html'); await pg.wait_for_timeout(1300); await pg.screenshot(path=os.path.join(TMP,'h0.png'))
    await pg.click('#fm button:last-child'); await pg.wait_for_timeout(1200); await pg.screenshot(path=os.path.join(TMP,'h1.png')); print(await pg.evaluate("__d.S.up.gilt+''"))
    await pg.evaluate("__d.UI.go('pals')"); await pg.wait_for_timeout(1500); await pg.screenshot(path=os.path.join(TMP,'h2.png'))
    await pg.evaluate("__d.S.pal='water';__d.UI.go('pal')"); await pg.wait_for_timeout(1500); await pg.screenshot(path=os.path.join(TMP,'h3.png'))
    n=0
    for k in K:
      for u in (0,2,4,5):
        for bo in ['','rush','big','crowd']:
          await pg.evaluate("""([k,u,bo])=>{const{Game,S,V}=__d;S.pal=k;S.up[k]=[u,u,u];Game.start(206,560);const g=Game.g;for(let i=0;i<30;i++){g.grace=9;Game.step(1/60)}if(bo)g.take({k:bo,x:g.p.x,y:g.p.y});for(let i=0;i<150;i++){g.grace=9;if(i==60&&!bo){g.pw=1;g.use()}g.p.x=206+Math.sin(i/9)*90;Game.step(1/60);V.t+=1/60;Game.draw(1/60)}}""",[k,u,bo]); n+=1
    print(n,'runs',L)
    for i,k in enumerate(['fire','stone','wood','gilt']):
      await pg.evaluate("""k=>{const{Game,S,V}=__d;S.pal=k;S.up[k]=[5,5,5];Game.start(206,560);const g=Game.g;for(let i=0;i<500;i++){g.grace=9;g.p.x=206+Math.sin(i/25)*70;if(i==480){g.pw=1;g.use()}Game.step(1/60);V.t+=1/60;Game.draw(1/60)}}""",k); await pg.screenshot(path=os.path.join(TMP,f'r{i}.png'))
    await b.close()
asyncio.run(main())
