# Plays a run with every character in every place. "bad 0" is right. Run it alone, it takes about 3 minutes.
import os
CHROME=os.environ.get('CHROME') or None  # path of Chrome; None: the one of playwright
GAME=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../app/src/main/assets/index.html'))
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'out'); os.makedirs(OUT,exist_ok=True)
URL='file:///'+GAME.replace(os.sep,'/').lstrip('/')
import asyncio
from playwright.async_api import async_playwright
JS=open(HERE+'/_soak_js.py',encoding='utf-8').read().split('evaluate("""')[1].split('""",[k,i]')[0]
JS=JS.replace("([k,i])=>{","([k,i,sd])=>{let s0=sd;Math.random=()=>{s0=(s0*16807)%2147483647;return s0/2147483647};try{",1)
JS=JS[:JS.rindex('}')]+"}catch(e){return 'CRASH '+e.stack.slice(0,420)}}"
async def one(b,k,i,sd):
  g=await b.new_page(viewport={'width':360,'height':740}); await g.add_init_script("window.Native={all(){return true},buzz(){}};window.__shots=1;localStorage['drift.full']='{\"school\":true,\"taught\":true,\"runs\":9}'")
  await g.goto(URL); await g.wait_for_timeout(300); r=await g.evaluate(JS,[k,i,sd]); await g.close(); return k,i,sd,r
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox']); KE='dot fire water ice stone slime gilt iron steam mercury diamond'.split(); J=[(k,i+q,7+31*q+i) for q in range(1) for i,k in enumerate(KE)]; n=c=0
    for z in range(0,len(J),6):
      for r in await asyncio.gather(*[one(b,*j) for j in J[z:z+6]]):
        n+=1;print(r[:3],r[3][:60],flush=True)
        if 'CRASH' in r[3] or not r[3].startswith('0,'): c+=1; print(r[:3],r[3])
    print('runs',n,'bad',c); await b.close()
asyncio.run(m())
