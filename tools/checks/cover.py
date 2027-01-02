# which steps of Ready teach the chip something: cover.py html dpr [hidden]
import asyncio,sys,json,collections
from playwright.async_api import async_playwright
src=open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'learn.py')).read(); SAVE=src.split("SAVE='")[1].split("'\n")[0]
JS="""async([hid])=>{const {Ready,UI,Game}=__d,fr=()=>new Promise(requestAnimationFrame);const [A,B,show]=Ready.all;const X0=document.querySelector('canvas').getContext('2d');
Game.step=()=>{};Game.draw=()=>{};Ready.step=()=>{};const L=[...A.map((f,i)=>['A'+i+'_'+(f.tag||'?'),f]),...B.map((f,i)=>['B'+i+'_'+(f.tag||'?'),f])];
for(const [n,f] of L){performance.mark('SC:'+n);X0.setTransform(__d.V.D,0,0,__d.V.D,0,0);__d.V.t+=.02;try{show(f)}catch(e){console.log('ERR '+n+' '+e)}await fr();await fr();await new Promise(r=>setTimeout(r,12))}performance.mark('SC:end');return [A.length,B.length]}"""
async def main(f,dpr):
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=__import__('os').environ.get('CHROME','/usr/bin/google-chrome'),headless=False,ignore_default_args=['--disable-gpu','--enable-unsafe-swiftshader'],args=['--no-sandbox','--ignore-gpu-blocklist','--enable-gpu-rasterization','--use-gl=angle','--use-angle=gl-egl','--disable-gpu-shader-disk-cache','--disable-gpu-program-cache','--disable-background-networking'])
    g=await b.new_page(viewport={'width':412,'height':892},device_scale_factor=dpr); c=await b.new_browser_cdp_session(); ev=[]; done=asyncio.Event()
    c.on('Tracing.dataCollected',lambda e:ev.extend(x for x in e['value'] if x['name']=='shader_compile' or x['name'].startswith('SC:'))); c.on('Tracing.tracingComplete',lambda e:done.set())
    await c.send('Tracing.start',{'traceConfig':{'includedCategories':['disabled-by-default-skia.shaders','blink.user_timing']},'transferMode':'ReportEvents'})
    await g.add_init_script("localStorage['drift.full']=`"+SAVE.replace('TALE','1')+"`;window.__ready=1;window.__hold=1;"); g.on('pageerror',lambda e:print('ERR',e)); g.on('console',lambda m:print(m.text) if 'ERR' in m.text else 0)
    await g.goto('file://'+f); await g.wait_for_function('__d.Ready.on||__d.Ready.took',timeout=9000); print(await g.evaluate(JS,[0])); await g.wait_for_timeout(300); await c.send('Tracing.end'); await done.wait(); await b.close()
    marks=sorted((e['ts'],e['name'][3:]) for e in ev if e['name'].startswith('SC:')); N=collections.OrderedDict()
    for e in ev:
      if e['name']=='shader_compile':
        k='pre'
        for t,n in marks:
          if t<=e['ts']: k=n
        N[k]=N.get(k,0)+1
    print('total',sum(N.values()),'steps',len(N)); print(' '.join(f'{k}:{v}' for k,v in sorted(N.items(),key=lambda q:(q[0][0],int(q[0][1:].split('_')[0]) if '_' in q[0] else 0))))
asyncio.run(main(sys.argv[1],float(sys.argv[2])))
