import asyncio
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':412,'height':892},device_scale_factor=1); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.add_init_script("window.__shots=1;window.Native={buzz(){},share(){}};Math.random=(()=>{let s=4242;return()=>{s=(s*16807)%2147483647;return s/2147483647}})()")
        await pg.goto('file:///home/claude/drift/index.html'); await pg.wait_for_timeout(300); shots=[]
        async def at(label):
            f=f'/tmp/m{len(shots)}.png'; await pg.screenshot(path=f); shots.append((f,label))
        # a safe hand: circles gently, cannot be hit, collects light
        go=lambda s:pg.evaluate("(s)=>{for(let i=0;i<s*60;i++){const g=__d.g;if(__d.st.mode==='play'){g.grace=1;const l=g.stars.find(q=>q.light)||g.stars[0];const tx=l?l.x:206+Math.sin(g.t)*90,ty=l?l.y:560+Math.cos(g.t*1.3)*80;const dx=tx-g.p.x,dy=ty-g.p.y,d=Math.hypot(dx,dy)||1,v=Math.min(d,5);g.move(dx/d*v,dy/d*v)}__d.step(1/60);__d.draw(1/60)}}",s)
        await go(1.5); await at('home'); await pg.evaluate("__d.begin(200,500)")
        T=0
        for t in [0.1,0.3,0.6,1,18.2,18.4,18.6,18.9,22.4,22.55,22.7,22.85,23,23.3,24,41,42,45,45.3,45.8,47]:
            await go(t-T); T=t; await at(f'{t}s')
        await pg.evaluate("(()=>{const g=__d.g;g.T=52.3;g.grace=0;g.power=null;g.dart(g.p.x,g.p.y,0,0,7);for(let i=0;i<14;i++){__d.step(1/60);__d.draw(1/60)}})()"); await at('hit')
        await pg.evaluate("for(let i=0;i<110;i++){__d.step(1/60);__d.draw(1/60)}"); await at('end')
        W=Image.new('RGB',(8*260,3*590),'white'); d=ImageDraw.Draw(W)
        for i,(f,l) in enumerate(shots): W.paste(Image.open(f).convert('RGB').resize((254,550)),((i%8)*260,(i//8)*590+20)); d.text(((i%8)*260+4,(i//8)*590+4),l,fill='black')
        W.save('/tmp/film.png'); print('ERR',errs[:3]); await b.close()
asyncio.run(main())
