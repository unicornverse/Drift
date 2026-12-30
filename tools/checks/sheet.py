# All four forms of some characters, large and at run size: python sheet.py dot,water,gilt,steam 100
import os
CHROME=os.environ.get('CHROME') or None  # path of Chrome; None: the one of playwright
GAME=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../app/src/main/assets/index.html'))
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'out'); os.makedirs(OUT,exist_ok=True)
URL='file:///'+GAME.replace(os.sep,'/').lstrip('/')
import asyncio,sys,base64
from playwright.async_api import async_playwright
JS="""([K,W])=>{const BG={water:'#ff8f6b',dot:'#f4442a',gilt:'#1f6b5a',steam:'#5b6fe0',ice:'#4a3fb0',slime:'#6a3fd0',diamond:'#33307f',mercury:'#8a3f78',stone:'#e0a53c',iron:'#d8574a'};const c=document.createElement('canvas');c.width=1720;c.height=430*K.length;for(let q=0;q<W;q++)__cv(c,(X,Pal,V)=>{const P=V.P;V.P=2;V.t+=1/60;K.forEach((k,i)=>{const y=i*430;X.globalAlpha=1;X.fillStyle=BG[k]||'#3a4fb0';X.fillRect(0,y,1720,430);for(let f=0;f<4;f++){const cx=200+f*425;Pal.draw(k,cx,y+205,100/Pal.BALL,{t:V.t,form:f});Pal.draw(k,cx+150+Math.sin(V.t*3)*30,y+385,19.5/Pal.BALL,{t:V.t,form:f,run:1})}});V.P=P});return c.toDataURL()}"""
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox']); g=await b.new_page(); g.on('pageerror',lambda e:print('ERR',(e.stack or str(e))[:500]))
    h=open(GAME,encoding='utf-8').read(); k="window.__d = {"; h=h.replace(k,"window.__cv=(c,f)=>{const o=X;X=c.getContext('2d');try{f(X,Pal,V)}finally{X=o}};"+k,1); open(OUT+'/show.html','w',encoding='utf-8').write(h)
    await g.add_init_script("window.__shots=1"); await g.goto('file:///'+(OUT+'/show.html').replace(os.sep,'/').lstrip('/')); await g.wait_for_timeout(600); r=await g.evaluate(JS,[sys.argv[1].split(','),int(sys.argv[2]) if len(sys.argv)>2 else 100]); open(OUT+'/sheet.png','wb').write(base64.b64decode(r.split(',')[1])); await b.close()
asyncio.run(m())
