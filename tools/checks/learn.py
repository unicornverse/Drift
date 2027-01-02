# learn.py html [native 1/0] [dpr] : programs the chip compiles in each part of a first session
import asyncio,sys,json,collections
from playwright.async_api import async_playwright
SAVE='{"school":true,"taught":true,"all":4,"allLv":1,"runs":9,"coins":500,"gems":5,"orbs":9999,"open":{"sea":1,"storm":1,"lava":1,"space":1,"frost":1,"dune":1,"wild":1},"pals":["fire","water","ice","stone","slime","gilt","iron","mercury","diamond"],"pal":"water","up":{"water":[5,5,5]},"met":{"tale":TALE,"slid":1},"scores":{"easy":[],"medium":[{"s":99999,"d":0}],"hard":[]}}'
JS="""async()=>{const M=n=>performance.mark('SC:'+n),W=ms=>new Promise(r=>setTimeout(r,ms)),{Game,UI,S,Ready}=__d;const F=n=>new Promise(r=>{let i=0;const f=()=>{if(window.tick)window.tick(i);if(++i>=n)r();else requestAnimationFrame(f)};requestAnimationFrame(f)});
while(Ready.on)await W(30);window.__sz=Ready.size;window.__took=Ready.took;const st=Game.step;Game.step=function(d){const g=this.g;if(window.safe&&g){g.grace=9}return st.call(this,d)};
if(UI.screen==='tale'){M('story');await W(1500);while(UI.screen==='tale'){UI.down(200,400);UI.up(200,400);await W(300)}}
M('home');const w0=performance.now();while(window.__idle&&Ready.left&&performance.now()-w0<60000)await W(200);window.__homeT=performance.now()-w0;await F(50);const play=async(n,pl)=>{S.place=pl||'field';Game.start(206,640);window.safe=1;const g=Game.g;window.tick=i=>{g.move(Math.sin(i/22)*5,Math.cos(i/31)*2)};await F(n)};
M('run1');await play(420);M('run2 crash');for(let j=0;j<6;j++){Game.g.duo&&Game.g.duo(true);await F(40)}
M('power');Game.g.pw=1;Game.g.use();await F(90);
for(const k of __d.KEYS){M('boost '+k);try{Game.g.on={};Game.g.take({k,x:Game.g.p.x,y:Game.g.p.y})}catch(e){}await F(60)}
M('king');Game.g.on={};Game.g.spawn('king');await F(150);window.safe=0;window.tick=0;
M('lose');Game.g.grace=0;try{Game.g.armour=0;Game.g.die?Game.g.die():0}catch(e){} Game.g.darts.push&&Game.g.fall(Game.g.p.x,Game.g.p.y-60);let n=0;while(UI.screen==='play'&&n++<20){await F(20);if(Game.g.darts[0]){Game.g.darts[0].x=Game.g.p.x;Game.g.darts[0].y=Game.g.p.y}}await W(3500);window.__end=UI.screen;
UI.go('home');for(const p of ['pals','pal','orbs','orb','finds']){M('page '+p);UI.go(p);await F(60)}
for(const k of __d.PKEYS){M('pal '+k);S.pal=k;UI.go('pal');await F(50)}S.pal='water';
for(const p of __d.PLKEYS.slice(1)){M('place '+p);UI.go('home');await F(4);await play(200,p);window.safe=0;window.tick=0}
M('end');return [__sz,__took,__end,__homeT,Ready.left]}"""
async def main(f,native,dpr,tale):
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/usr/bin/google-chrome'),headless=False,ignore_default_args=['--disable-gpu','--enable-unsafe-swiftshader'],args=['--no-sandbox','--ignore-gpu-blocklist','--enable-gpu-rasterization','--use-gl=angle','--use-angle=gl-egl','--disable-gpu-shader-disk-cache','--disable-gpu-program-cache','--disable-background-networking'])
    g=await b.new_page(viewport={'width':412,'height':892},device_scale_factor=dpr); c=await b.new_browser_cdp_session(); ev=[]; done=asyncio.Event()
    c.on('Tracing.dataCollected',lambda e:ev.extend(x for x in e['value'] if x['name']=='shader_compile' or x['name'].startswith('SC:'))); c.on('Tracing.tracingComplete',lambda e:done.set())
    await c.send('Tracing.start',{'traceConfig':{'includedCategories':['disabled-by-default-skia.shaders','blink.user_timing']},'transferMode':'ReportEvents'})
    await g.add_init_script("localStorage['drift.full']=localStorage['drift.full']||`"+SAVE.replace('TALE',tale)+"`;"+(("window.__ready=1;"+("window.__idle=1;" if native==2 else "")) if native else ''))
    g.on('pageerror',lambda e:print('ERR',e))
    await g.goto('file://'+f); await g.wait_for_timeout(300); print(await g.evaluate(JS)); await c.send('Tracing.end'); await done.wait(); await b.close()
    marks=sorted((e['ts'],e['name'][3:]) for e in ev if e['name'].startswith('SC:')); N=collections.OrderedDict([('ready',0)]+[(m[1],0) for m in marks])
    for e in ev:
      if e['name']!='shader_compile': continue
      k='ready'
      for t,n in marks:
        if t<=e['ts']: k=n
      N[k]+=1
    print('total',sum(N.values()),'after ready',sum(N.values())-N['ready']); print('  '.join(f'{k}:{v}' for k,v in N.items()))
asyncio.run(main(sys.argv[1],int(sys.argv[2]) if len(sys.argv)>2 else 1,float(sys.argv[3]) if len(sys.argv)>3 else 1, sys.argv[4] if len(sys.argv)>4 else '9'))
