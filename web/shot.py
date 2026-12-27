import asyncio
from playwright.async_api import async_playwright
from PIL import Image
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':412,'height':892},device_scale_factor=1.5); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:400]))
        await pg.add_init_script("window.__shots=1;window.Native={buzz(){}};Math.random=(()=>{let s=4242;return()=>{s=(s*16807)%2147483647;return s/2147483647}})()"); await pg.goto('file:///home/claude/uni/index.html'); n=0
        async def shot():
            nonlocal n; await pg.screenshot(path=f'/tmp/u{n}.png'); n+=1
        H="""(s)=>{for(let i=0;i<s*60;i++){const g=__d.g,T=g.t;if(__d.st.mode==='play'){g.over=false;const tx=206+Math.sin(T*2.1)*130,ty=600+Math.sin(T*1.5+1)*130,dx=tx-g.p.x,dy=ty-g.p.y,d=Math.hypot(dx,dy)||1,v=Math.min(d*.12,8);g.move(dx/d*v,dy/d*v);g.grace=.06}__d.step(1/60);__d.draw(1/60)}}"""
        await pg.wait_for_timeout(300); await pg.evaluate("Object.assign(__d.S,{runs:9,orbs:19,best:4210,use:{slow:9,gold:27}})"); await pg.evaluate("for(let i=0;i<40;i++){__d.step(1/60);__d.draw(1/60)}"); await shot()
        await pg.evaluate("__d.begin(9,9);__d.g.oo=9e9"); await pg.evaluate(f"({H})(9)"); await pg.evaluate("__d.g.t=27;__d.g.p.y=640;__d.g.offer()"); await pg.evaluate(f"({H})(0.6)"); await shot()
        for k in ['slow','gold','giant','ice','space','ribbon']:
            await pg.evaluate(f"(()=>{{const g=__d.g;g.on={{}};g.orbs=[];g.t=30;g.ww=0;g.take({{k:'{k}',x:g.p.x,y:g.p.y}});g.oo=9e9}})()"); 
            if k=='slow': await pg.evaluate(f"({H})(0.25)"); await shot()
            await pg.evaluate(f"({H})(1.9)"); await shot()
        await pg.evaluate("(()=>{const g=__d.g;g.taken=9;g.on={};g.trail=[];g.grace=0;g.shield=0;g.t=30;g.dart(g.p.x,g.p.y,0,0,7)})()"); await pg.evaluate("for(let i=0;i<130;i++){__d.step(1/60);__d.draw(1/60)}"); await shot()
        await pg.evaluate("__d.begin(9,9);__d.g.taken=2;(()=>{const g=__d.g;g.grace=0;g.dart(g.p.x,g.p.y,0,0,7);for(let i=0;i<130;i++){__d.step(1/60);__d.draw(1/60)}})()"); await shot()
        print('ERR',errs[:3],n); await b.close()
    W=Image.new('RGB',(6*346,2*760),'white'); [W.paste(Image.open(f'/tmp/u{i}.png').convert('RGB').resize((342,740)),((i%6)*346,(i//6)*750)) for i in range(n)]; W.save('/tmp/u.png')
asyncio.run(main())
