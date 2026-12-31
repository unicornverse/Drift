# python look_run.py game.html out.png "place:sec|b-boost:sec|page:finds:place|page:orbs:boost" ... : a sheet of real pictures
import asyncio,sys,io,math
from PIL import Image
from playwright.async_api import async_playwright
JS="""([w])=>{const {Game,UI,S,V,KEYS}=__d,D=1/60;let s=11;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647};const q=w.split(':');const st=()=>{Game.step(D);Game.draw(D)};
if(q[0]=='page'){if(q[1]=='finds')S.place=q[2];UI.go(q[1]);if(q[1].startsWith('orb')&&UI.pickBoost)UI.pickBoost(q[2]);for(let i=0;i<(+q[3]||90);i++)st();return}
const b=q[0].startsWith('b-')?q[0].slice(2):null;S.place=b?(q[2]||'field'):q[0];S.pal=q[3]||'dot';for(let i=0;i<90;i++)st();Game.start(206,640);const g=Game.g;g.lvl=q[4]?+q[4]:3;
const n=(b?4+ +q[1]:+q[1])*60;for(let i=0;i<n;i++){g.grace=9;g.move(Math.sin(i/22)*3.2,Math.cos(i/31)*1.2);if(b){while(g.darts.length<9)g.fall(20+Math.random()*(g.W-40),160);if(i==240)g.take({k:b,x:g.p.x,y:g.p.y})}st()}}"""
SAVE='{"school":true,"taught":true,"all":4,"runs":9,"coins":99999,"gems":50,"orbs":9999,"open":{"sea":1,"storm":1,"lava":1,"space":1,"frost":1,"dune":1,"wild":1},"pals":["fire","water","ice","stone","slime","gilt","iron","mercury","diamond"],"pal":"dot","up":{"dot":[5,5,5]},"met":{"slid":1},"scores":{"easy":[],"medium":[{"s":12345,"d":0}],"hard":[]}}'
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=__import__('os').environ.get('CHROME') or None,args=['--no-sandbox']); I=[]
    for w in sys.argv[3].split('|'):
      c=await b.new_context(viewport={'width':412,'height':892},device_scale_factor=1.5); g=await c.new_page(); g.on('pageerror',lambda e:print('ERR',w,str(e)[:300]))
      await g.add_init_script("window.__shots=1;window.__test=1;localStorage['drift.full']="+repr(SAVE)); await g.goto('file://'+sys.argv[1]); await g.wait_for_timeout(300)
      await g.evaluate("([w])=>{if(!__d.Ground||!__d.Ground.load)return;const q=w.split(':');for(const k of __d.PLKEYS)if(w.includes(k)||q[0]=='page'){__d.Ground.load(k);for(const s of ['_ball','_air'])__d.Ground.pic(k+s)}}",[w]); await g.wait_for_timeout(900)
      try: await g.evaluate(JS,[w])
      except Exception as e: print('ERR',w,str(e)[:300])
      I.append(Image.open(io.BytesIO(await g.screenshot())).convert('RGB')); await c.close()
    n=int(sys.argv[4]) if len(sys.argv)>4 else 6; W=int(sys.argv[5]) if len(sys.argv)>5 else 330; H=int(W*892/412); o=Image.new('RGB',(W*min(n,len(I)),H*math.ceil(len(I)/n)))
    for i,x in enumerate(I): o.paste(x.resize((W,H)),(i%n*W,i//n*H))
    o.save(sys.argv[2]); await b.close()
asyncio.run(m())
