# Plays the joined game with a real pointer and photographs the whole journey.
import asyncio,sys
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw
OUT=sys.argv[1] if len(sys.argv)>1 else 'shots'
HAND="""()=>{const G=__d.Game;window.__h=setInterval(()=>{const g=G.g;if(!g||!G.running||g.over)return;const T=g.t;let tx=V_.W/2+Math.sin(T*1.7)*V_.W*.3,ty=V_.H*.62+Math.sin(T*1.2+1)*V_.H*.14;const o=g.orbs[0];if(o){tx=o.x;ty=o.y}let bx=0,by=0;for(const d of g.darts){const X=d.x+d.vx*.15-g.p.x,Y=d.y+d.vy*.15-g.p.y,D=Math.hypot(X,Y)||1;if(D<90&&!g.safe){bx-=X/D*(90-D)*.35;by-=Y/D*(90-D)*.35}}const dx=tx-g.p.x,dy=ty-g.p.y,d=Math.hypot(dx,dy)||1,v=Math.min(d*.1,7);g.move(dx/d*v+bx,dy/d*v+by);if(window.__god)g.grace=Math.max(g.grace,.06)},16)}""".replace('V_','__d.V')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=__import__('os').environ.get('CHROME') or None,args=['--autoplay-policy=no-user-gesture-required']); pg=await b.new_page(viewport={'width':412,'height':892},device_scale_factor=1.5); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)[:300])); pg.on('console',lambda m:m.type=='error' and errs.append(m.text[:200])); await pg.add_init_script("if(!localStorage['drift.full'])localStorage['drift.full']='{\"school\":true,\"pals\":[\"fire\"],\"pal\":\"fire\",\"coins\":140}'"); await pg.add_init_script("window.Native={buzz(){},share(a,t){window.__share=a}}"); await pg.goto('file://'+__import__('os').path.abspath('../app/src/main/assets/index.html')+''); await pg.wait_for_timeout(900); S=[]
        async def shot(l): f=f'{OUT}{len(S)}.png'; await pg.screenshot(path=f); S.append((f,l))
        await shot('first launch'); await pg.mouse.move(206,600); await pg.mouse.down(); await pg.mouse.up(); await pg.evaluate("window.__god=1"); await pg.evaluate(f"({HAND})()"); await pg.wait_for_timeout(1500); await shot('start'); await pg.wait_for_timeout(5000); await shot('teach'); await pg.wait_for_timeout(5000); await shot('play')
        print(await pg.evaluate("[__d.UI.screen,__d.Game.g.t,__d.Game.g.taken,JSON.stringify(__d.Game.g.wave)]"))
        for k in await pg.evaluate("__d.KEYS"):
            await pg.evaluate(f"(()=>{{const g=__d.Game.g;g.on={{}};g.ball=g.hole=g.crowdOf=null;g.mines=[];g.orbs=[];g.t=Math.max(g.t,40);g.take({{k:'{k}',x:g.p.x,y:g.p.y}})}})()"); await pg.wait_for_timeout(420); await shot(k+' .4s'); await pg.wait_for_timeout(1700); await shot(k+' 2s'); await pg.wait_for_timeout(600)
        for k in ['magnet','shield']:
            await pg.evaluate(f"(()=>{{const g=__d.Game.g;g.on={{}};g.ball=g.hole=g.crowdOf=null;g.mines=[];g.twin=null;g.orbs=[];g.tools=[];g.toolN='{k}'=='shield'?2:0;g.shield=0;g.tool();g.row();g.row()}})()"); await pg.wait_for_timeout(500); await shot(k+' lies'); await pg.evaluate(f"__d.Game.g.get('{k}')"); await pg.wait_for_timeout(500); await shot(k+' works')
        for k in await pg.evaluate("Object.keys(__d.S.up)"):
            await pg.evaluate(f"(()=>{{const g=__d.Game.g;g.on={{}};g.ball=g.hole=g.crowdOf=null;g.mines=[];g.twin=null;g.orbs=[];g.act=0;g.pal='{k}';g.pw=1;for(let i=0;i<9;i++)g.dart(40+i*40,60+i%3*40,1.57,150,7,{{in:true}})}})()"); await pg.wait_for_timeout(400); await pg.evaluate("__d.Game.g.use()"); await pg.wait_for_timeout(260); await shot('power '+k); await pg.wait_for_timeout(1500)
        for k in ['chase','pounce','pack']:
            await pg.evaluate(f"(()=>{{const g=__d.Game.g;g.on={{}};g.ball=g.hole=g.crowdOf=null;g.mines=[];g.twin=null;g.orbs=[];g.darts=[];g.p.y=g.H*.7;for(let i=0;i<4;i++)g.hunt('{k}',60+i*90,120,{{in:true,turn:i*1.5,pack:'{k}'=='pack'?1:0,late:i*.09}})}})()"); await pg.wait_for_timeout(900); await shot('hunt '+k)
        await pg.evaluate("(()=>{const g=__d.Game.g;g.maw={y:g.H+70,t:0,T:6,h:'rise',arms:[],next:1,hurt:0}})()"); await pg.wait_for_timeout(2600); await shot('great shadow')
        await pg.evaluate("__d.Game.pause()"); await pg.wait_for_timeout(700); await shot('pause'); await pg.evaluate("__d.Game.resume()"); await pg.wait_for_timeout(200)
        await pg.evaluate("(()=>{window.__god=0;const g=__d.Game.g;g.on={};g.shield=0;g.grace=0;g.score=1840;for(let i=0;i<3;i++)g.darts.push({x:g.p.x,y:g.p.y,vx:0,vy:0,a:0,r:9})})()"); await pg.wait_for_timeout(350); await shot('hit'); await pg.wait_for_timeout(2600); await shot('over'); print('over',await pg.evaluate("[__d.UI.screen,JSON.stringify(__d.Game.result)]"))
        await pg.evaluate("__d.Game.quit()"); await pg.wait_for_timeout(900); await shot('home')
        for s in ['pals','pal','scores','orbs','finds','settings']: await pg.evaluate(f"__d.UI.go('{s}')"); await pg.wait_for_timeout(900); await shot(s)
        print('ERR',list(dict.fromkeys(errs))[:6]); await b.close()
    n=len(S); c=9; W=Image.new('RGB',(c*232,((n+c-1)//c)*510),'white'); d=ImageDraw.Draw(W)
    for i,(f,l) in enumerate(S): W.paste(Image.open(f).convert('RGB').resize((226,489)),((i%c)*232,(i//c)*510+16)); d.text(((i%c)*232+3,(i//c)*510+2),l,fill='black')
    W.save(OUT+'.png')
asyncio.run(main())
