import asyncio,base64,re
from playwright.async_api import async_playwright
BOT=re.search(r'BOT="""(.*?)"""',open('shot.py').read(),re.S).group(1)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':412,'height':892},device_scale_factor=2); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.add_init_script("window.__shots=1;window.Native={buzz(){},share(a,t){window.__s=[a,t]}};Math.random=(()=>{let s=4242;return()=>{s=(s*16807)%2147483647;return s/2147483647}})()")
        U='file:///home/claude/drift/index.html'; n=0
        go=lambda n:pg.evaluate(f"for(let i=0;i<{n};i++){{__d.step(1/60);__d.draw(1/60)}}")
        async def shot():
            nonlocal n; await pg.screenshot(path=f'/tmp/g{n}.png'); n+=1
        await pg.goto(U); await pg.wait_for_timeout(300); await go(90); await shot()
        await pg.evaluate("localStorage.setItem('drift.me',JSON.stringify({runs:9,last:[20,25,31],best:1640,places:4,told:0,home:1}))"); await pg.reload(); await pg.wait_for_timeout(300); await go(150); await shot()
        await pg.evaluate("__d.begin(200,500);__d.g.place=1;__d.g.T=35.2;__d.g.t=48;__d.g.score=1210;__d.g.mult=5"); await go(12); await shot()
        await pg.evaluate("__d.g.grace=9"); await go(75); await shot(); await go(75); await pg.evaluate("(()=>{const g=__d.g,b=g.birds.find(b=>b.on&&!b.got);if(b){g.p.x=b.x;g.p.y=b.y}})()"); await go(10); await shot()
        await go(330); await pg.evaluate("(()=>{const g=__d.g;g.T=52.4;g.grace=0;g.power=null;g.dart(g.p.x,g.p.y,0,0,7)})()"); await go(130); await shot(); await pg.evaluate("__d.share()"); s=await pg.evaluate("window.__s"); open('/tmp/card.png','wb').write(base64.b64decode(s[0]))
        for i in range(7):
            await pg.evaluate(f"__d.S.places=7;__d.rest({i},200,800);__d.g.p.x=250;__d.g.p.y={400+(i%3)*70}"); await go(130); await shot()
        print('ERR',errs[:3]); await b.close()
asyncio.run(main())
