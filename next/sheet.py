import os
HERE = os.path.dirname(os.path.abspath(__file__)); URL = 'file:///' + HERE.replace('\\', '/').lstrip('/') + '/'; TMP = os.path.join(HERE, 'out'); os.makedirs(TMP, exist_ok=True)
import asyncio,base64
from playwright.async_api import async_playwright
JS="""K=>{const N={dot:'Dot',fire:'Fire',water:'Water',ice:'Ice',stone:'Stone',slime:'Slime',wood:'Wood',gilt:'Gold',iron:'Iron',steam:'Air',mercury:'Mercury',diamond:'Diamond'},BG=['#f4442a','#2a2f8f','#ff8f6b','#4a3fb0','#e0a53c','#6a3fd0','#2f8fa8','#1f6b5a','#d8574a','#5b6fe0','#8a3f78','#33307f'];
const c=document.createElement('canvas');c.width=1680;c.height=1980;try{for(let q=0;q<80;q++)__cv(c,(X,Pal,V)=>{const P=V.P;V.P=2;V.t+=1/60;K.forEach((k,i)=>{const x=i%2*840,y=Math.floor(i/2)*330;X.globalAlpha=1;X.fillStyle=BG[i];X.fillRect(x,y,840,330);for(let f=0;f<4;f++){const cx=x+110+f*207;Pal.draw(k,cx,y+(k=='dot'&&f<3?175:128),66/Pal.BALL,{t:V.t,form:f});Pal.draw(k,cx,y+262,22/Pal.BALL,{t:V.t,form:f,run:1})}X.fillStyle='#fff';X.font='700 20px Unb';X.textAlign='left';X.fillText(N[k],x+14,y+318)});V.P=P})}catch(e){return 'ERR '+e.stack}return c.toDataURL()}"""
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(**({'executable_path': os.environ['CHROME'], 'args': ['--no-sandbox']} if os.environ.get('CHROME') else {})); pg=await b.new_page(viewport={'width':1600,'height':1200}); pg.on('pageerror',lambda e:print('ERR',(e.stack or str(e))[:500]))
    h=open(os.path.join(HERE,'game.html'),encoding='utf-8').read(); hook="window.__d = {"; h=h.replace(hook,"window.__cv=(c,f)=>{const o=X;X=c.getContext('2d');try{f(X,Pal,V)}finally{X=o}};"+hook,1); open(os.path.join(TMP,'s.html'),'w',encoding='utf-8').write(h)
    await pg.goto(URL+'out/s.html'); await pg.wait_for_timeout(1000)
    r=await pg.evaluate(JS,'dot,fire,water,ice,stone,slime,wood,gilt,iron,steam,mercury,diamond'.split(','))
    if r.startswith('ERR'): print(r[:900])
    else: open(os.path.join(TMP,'sheet.png'),'wb').write(base64.b64decode(r.split(',')[1]))
    await b.close()
asyncio.run(main())
