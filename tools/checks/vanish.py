# Looks for figures that blink for one frame on the pages. Compare the number with the last build (about 45 are normal: drops, sparks).
import os
CHROME=os.environ.get('CHROME') or None  # path of Chrome; None: the one of playwright
GAME=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../app/src/main/assets/index.html'))
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'out'); os.makedirs(OUT,exist_ok=True)
URL='file:///'+GAME.replace(os.sep,'/').lstrip('/')
# strict: every character, every page, 480 frames each at full size. Finds what vanishes or jumps for one frame (A,B,A)
import asyncio,sys
from playwright.async_api import async_playwright
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox']); tot=0
    for k in 'dot fire water ice stone slime gilt iron steam mercury diamond'.split():
     for up in (0,5):
      g=await b.new_page(viewport={'width':412,'height':892}); g.on('pageerror',lambda e:print('ERR',e))
      await g.add_init_script("window.Native={all(){return true},buzz(){}};window.__shots=1;localStorage['drift.full']='{\"school\":true,\"taught\":true,\"runs\":9,\"all\":3,\"pal\":\"%s\",\"pals\":[\"fire\",\"water\",\"ice\",\"stone\",\"slime\",\"wood\",\"gilt\",\"iron\",\"steam\",\"mercury\",\"diamond\"],\"up\":{\"%s\":[%d,%d,%d]}}'"%(k,k,up,up,up)); await g.goto(URL); await g.wait_for_timeout(200)
      for pg in ('home','pals','home','pal'):
        await g.evaluate("k=>{if(k==='pal')__d.UI.go('pals');__d.UI.go(k)}",pg)
        r=await g.evaluate("""()=>{const {Game}=__d,c=document.querySelector('canvas'),W=206,H=446,q=document.createElement('canvas');q.width=W;q.height=H;const x=q.getContext('2d',{willReadFrequently:true});let a,b,o=[];for(let i=0;i<200;i++){Game.step(1/60);Game.draw(1/60);x.drawImage(c,0,0,W,H);const n=x.getImageData(0,0,W,H).data;if(a&&i>50){let s=0;for(let j=0;j<n.length;j+=4){const f=(u,v)=>Math.abs(u[j]-v[j])+Math.abs(u[j+1]-v[j+1])+Math.abs(u[j+2]-v[j+2]);if(f(a,b)>90&&f(b,n)>90&&f(a,n)<40)s++}if(s>40)o.push(i+':'+s)}a=b;b=n}return o.join(' ')}""")
        if r: tot+=1; print(k,up,pg,r[:120])
      await g.close()
    print('pages with a blink:',tot); await b.close()
asyncio.run(m())
