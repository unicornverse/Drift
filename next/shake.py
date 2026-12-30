import os
HERE = os.path.dirname(os.path.abspath(__file__)); URL = 'file:///' + HERE.replace('\\', '/').lstrip('/') + '/'; TMP = os.path.join(HERE, 'out'); os.makedirs(TMP, exist_ok=True)
import asyncio
from playwright.async_api import async_playwright
JS="""k=>{const{Game,S}=__d;S.pal=k;S.pals=[k];Game.start(206,560);const g=Game.g;let s=5;const r=()=>(s=s*16807%2147483647)/2147483647-.5;let w=null,wv=0,sum=0,fl=0,n=0;for(let i=0;i<420;i++){g.grace=9;g.pw=.3;g.darts=[];g.booms=[];g.walls=[];g.p.x=206+110*Math.sin(i/28)+r()*3.2;g.p.y=560+r()*3.2;Game.step(1/60);__d.V.t+=1/60;Game.draw(1/60);const b=__sp.get(k+'me');if(!b)continue;const a=b.lb;if(w!==null&&i>60){const v=(a-w)*60;if(v*wv<0&&Math.abs(v-wv)>.4)fl++;sum+=Math.abs(v-wv);wv=v;n++}w=a}return k+' '+fl+' '+(sum/n).toFixed(3)}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(**({'executable_path': os.environ['CHROME'], 'args': ['--no-sandbox']} if os.environ.get('CHROME') else {})); pg=await b.new_page(viewport={'width':412,'height':860}); E=set(); pg.on('pageerror',lambda e:E.add(str(e)[:200])); await pg.goto(URL+'game.html'); await pg.wait_for_timeout(900)
    for k in 'dot,fire,water,ice,stone,slime,wood,gilt,iron,steam,mercury,diamond'.split(','): print(await pg.evaluate(JS,k),end=' | ')
    print(E); await b.close()
asyncio.run(main())
