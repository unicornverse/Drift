import asyncio,base64,re
from playwright.async_api import async_playwright
BOT=re.search(r'BOT="""(.*?)"""',open('shot.py').read(),re.S).group(1)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':412,'height':892},device_scale_factor=2); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.add_init_script("window.__shots=1;window.Native={buzz(){},share(a,t){window.__s=[a,t]}};Math.random=(()=>{let s=4242;return()=>{s=(s*16807)%2147483647;return s/2147483647}})()")
        await pg.goto('file:///home/claude/drift/index.html'); await pg.evaluate("localStorage.setItem('drift.best','640');localStorage.setItem('drift.stat',JSON.stringify({runs:9,days:2,last:[20,25,31],dots:[0,1,2,4],top:{3:14,5:3,6:9,7:640,8:6,9:31,10:2,11:5}}));localStorage.setItem('drift.skin','2')"); await pg.reload(); await pg.wait_for_timeout(300)
        go=lambda n:pg.evaluate(f"for(let i=0;i<{n};i++){{__d.step(1/60);__d.draw(1/60)}}"); n=0
        async def shot():
            nonlocal n; await pg.screenshot(path=f'/tmp/e{n}.png'); n+=1
        await go(40); await pg.mouse.click(206+(3-2.5)*59.7,745); await go(20); await shot()
        await pg.evaluate("__d.begin(200,500)"); print(await pg.evaluate(f"({BOT})(17)")); 
        await pg.evaluate("(()=>{const g=__d.g;g.over=false;__d.st.mode='play';g.grace=5;g.stars=[{x:110,y:560,t:1,gift:'smash'},{x:300,y:640,t:1,gift:'slow'},{x:210,y:720,t:1.2,gift:'clear'}]})()"); await go(3); await shot()
        await pg.evaluate("(()=>{const g=__d.g;g.p.x=110;g.p.y=560})()"); await go(8); await pg.evaluate("(()=>{const g=__d.g;for(let i=0;i<4;i++)g.dart(g.p.x+30,g.p.y-30+i*20,3.1,150,7);g.score=655})()"); await go(9); await shot()
        await pg.evaluate("(()=>{const g=__d.g;g.power=null;g.grace=0;g.near=17;g.dart(g.p.x,g.p.y,0,0,7);g.dart(g.p.x,g.p.y,0,0,7);g.darts.forEach(d=>d.near=true)})()"); await go(150); print('over', await pg.evaluate("[__d.st.mode,__d.g.score,__d.st.news,JSON.stringify(__d.st.goal)]")); await shot()
        await pg.evaluate("__d.share()"); s=await pg.evaluate("window.__s"); open('/tmp/card.png','wb').write(base64.b64decode(s[0])); print(s[1])
        await pg.evaluate("__d.begin(9,9,true)"); print(await pg.evaluate(f"({BOT})(24)")); await pg.evaluate("(()=>{const g=__d.g;if(g.over)return;g.power=null;g.grace=0;g.near=3;g.t=33;for(let i=0;i<3;i++)g.dart(g.p.x,g.p.y,0,0,7);g.darts.forEach(d=>d.near=true)})()"); await go(150); await shot()
        # same day, same danger
        print('daily equal:', await pg.evaluate("(()=>{const run=mv=>{const g=new __d.g.constructor(412,892,{seed:20261225});const w=[],s=new Set();for(let i=0;i<60*30;i++){g.over=false;g.grace=1;if(mv)g.move(Math.sin(i/9)*4,Math.cos(i/7)*4);g.step(1/60);for(const q of g.walls)if(!s.has(q)){s.add(q);w.push(Math.round(q.gap))}}return w.join()};return run(0)===run(1)&&run(0)})()"))
        print('ERR',errs); await b.close()
asyncio.run(main())
