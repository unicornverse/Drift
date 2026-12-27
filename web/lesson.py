# Plays the practice of a new player with a real pointer, then the characters and boosts, and photographs it all.
import asyncio,sys,json
from playwright.async_api import async_playwright
from PIL import Image
OUT=sys.argv[1] if len(sys.argv)>1 else 'lesson'; W=int(sys.argv[2]) if len(sys.argv)>2 else 412; H=int(sys.argv[3]) if len(sys.argv)>3 else 892
U='file://'+__import__('os').path.abspath('../app/src/main/assets/index.html')
AIM="""()=>{const g=__d.Game.g,p=g.p,L=g.les;if(!L)return null;let t=null;if(L.spot)t=L.spot;else if(L.n==1||L.n==5){const d=g.darts.find(d=>Math.hypot(d.x-p.x,d.y-p.y)<150);if(d&&!g.safe){const q=(p.x-d.x)*d.vy-(p.y-d.y)*d.vx>=0?1:-1;t={x:p.x+q*d.vy/d.s*26,y:p.y-q*d.vx/d.s*26}}}else if(L.n==2)t=g.stars[0];else if(L.n==4)t=g.orbs[0];return t?[t.x-p.x,t.y-p.y,L.n]:[0,0,L.n]}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=__import__('os').environ.get('CHROME') or None,args=['--autoplay-policy=no-user-gesture-required']); S=[]; errs=[]
        async def new(save=None):
            c=await b.new_context(viewport={'width':W,'height':H}); pg=await c.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
            if save: await pg.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;localStorage['drift.full']=`%s`}"%json.dumps(save))
            await pg.goto(U); await pg.wait_for_timeout(1100); return pg
        async def shot(pg): f=f'{OUT}{len(S)}.png'; await pg.screenshot(path=f); S.append(f)
        async def tap(pg,id):
            q=await pg.evaluate("i=>{const h=__d.UI.hits.find(h=>h.id===i);return h&&[h.x+h.w/2,h.y+h.h/2]}",id)
            if not q: print('  !! no button',id); return
            await pg.mouse.move(*q); await pg.mouse.down(); await pg.wait_for_timeout(40); await pg.mouse.up(); await pg.wait_for_timeout(800)
        pg=await new(); await pg.mouse.move(W/2,H*.7); await pg.mouse.down(); x,y=W/2,H*.7; await pg.wait_for_timeout(1100); await shot(pg); last=0; seen={0}; held=0
        for i in range(1500):
            a=await pg.evaluate(AIM)
            if a is None: break
            if a[2]==1 and not held: # stand still for the first dart: it must only teach
                await pg.wait_for_function("__d.Game.g.les.oops>1.0",timeout=15000); await pg.wait_for_timeout(150); await shot(pg); held=1; continue
            if a[2] not in seen and a[2]<6: seen.add(a[2]); await pg.wait_for_timeout(700); await shot(pg)
            if a[2]==3 and not await pg.evaluate("__d.Game.g.uses"): # two short taps, as a person does it
                await pg.wait_for_timeout(500); await pg.mouse.up(); x,y=W/2,H*.7; await pg.mouse.move(x,y) # the pointer may have left the screen
                for _ in range(2): await pg.mouse.down(); await pg.wait_for_timeout(50); await pg.mouse.up(); await pg.wait_for_timeout(70)
                await pg.mouse.down(); held+=1
                if held==2: print('double tap',await pg.evaluate("[__d.Game.g.uses,__d.Game.g.les.n]")); await shot(pg)
                if held>6: print('  !! the double tap never works'); break
            d=max(1,(a[0]**2+a[1]**2)**.5); k=min(1,14/d); x+=a[0]*k; y+=a[1]*k; await pg.mouse.move(x,y); await pg.wait_for_timeout(16)
        await pg.wait_for_timeout(350); await shot(pg); print('after practice',await pg.evaluate("[__d.UI.view,!!__d.Game.g.les,__d.Game.g.coins,__d.S.school,__d.S.taught]")); await pg.context.close()
        pg=await new({'runs':9,'orbs':20,'taught':True,'coins':330,'pals':['tug','zip','bad'],'pal':'zip','places':['storm','bad'],'magnet':9,'mode':'medium','scores':{'easy':[],'medium':[{'s':18400,'d':1}],'hard':[]}}); st="[__d.S.coins,__d.S.pals.join(),__d.S.pal,JSON.stringify(__d.S.up.fire)]"; print('coins back: 330 + 40 + 100 + 600 + 3500 =',await pg.evaluate(st)); await pg.evaluate("__d.S.coins=230"); await shot(pg)
        await tap(pg,'pals'); await shot(pg); await tap(pg,'cfire'); await shot(pg); await tap(pg,'more'); await shot(pg); await pg.wait_for_timeout(900); await tap(pg,'big'); print('bought Fire',await pg.evaluate(st)); await tap(pg,'up0'); print('Power',await pg.evaluate(st)); await tap(pg,'up1'); await shot(pg); print('Lasts',await pg.evaluate(st)); await tap(pg,'up2'); print('too dear',await pg.evaluate(st)); await tap(pg,'f3'); await shot(pg); await pg.wait_for_timeout(1900); await tap(pg,'try'); await pg.wait_for_timeout(1500); await shot(pg); await tap(pg,'back'); await tap(pg,'cwater'); print('looks at Water, plays',await pg.evaluate(st)); await shot(pg); await tap(pg,'cdot'); print('Dot again',await pg.evaluate(st)); await tap(pg,'back'); print(await pg.evaluate("__d.UI.view"))
        # all sixteen: bought on the page, looked at with the scene of what it does, played, its double tap used once
        await pg.evaluate("__d.S.coins=40000"); bad=[]
        for i,k in enumerate(await pg.evaluate("Object.keys(__d.S.up)")):
            await tap(pg,'pals'); await tap(pg,'c'+k)
            if not await pg.evaluate("k=>__d.S.pals.includes(k)",k): await tap(pg,'more'); await pg.wait_for_timeout(700)
            if await pg.evaluate("__d.UI.view")=='pals': await tap(pg,'big')
            await tap(pg,'try'); await pg.wait_for_timeout(1500); await shot(pg)
            if await pg.evaluate("__d.UI.view")!='pal': bad.append(k+' page'); await pg.evaluate("k=>{__d.UI.go('pal')}",k)
            await tap(pg,'get'); await pg.wait_for_timeout(300); ok=await pg.evaluate("k=>{const g=__d.Game.g;if(!g||g.pal!==k)return false;g.grace=9;g.pw=1;for(let i=0;i<7;i++){const a=i*.9;g.dart(g.p.x+Math.cos(a)*90,g.p.y+Math.sin(a)*90,a+3.14,40,7,{in:true})}return g.use()}",k); await pg.wait_for_timeout(500); await shot(pg)
            if not ok: bad.append(k)
            await pg.evaluate("__d.Game.quit()"); await pg.wait_for_timeout(500)
        print('sixteen owned',await pg.evaluate("__d.S.pals.length"),'coins left',await pg.evaluate("__d.S.coins"),'not played:',bad)
        await tap(pg,'orbs'); await shot(pg); await tap(pg,'o4'); await pg.wait_for_timeout(2600); await shot(pg); await tap(pg,'back'); print('home again',await pg.evaluate('__d.UI.view'))
        await pg.mouse.move(W/2,H*.35); await pg.mouse.down(); await pg.mouse.up(); await pg.wait_for_timeout(900); await pg.evaluate("(()=>{const g=__d.Game.g;g.grace=9;g.row();g.coins=33})()"); await pg.wait_for_timeout(500); await shot(pg)
        for k in ['freeze','bolt','decoy','rush']:
            await pg.evaluate("k=>{const g=__d.Game.g;g.on={};g.twin=null;g.grace=9;g.darts=[];for(let i=0;i<5;i++)g.dart(60+i*70,300+i*20,1.57,60,7,{in:true});g.take({k,x:g.p.x,y:g.p.y})}",k); await pg.wait_for_timeout(1100); await shot(pg)
        for coins,name in [(9,'goal'),(530,'ready')]:
            await pg.evaluate("n=>{const g=__d.Game.g;g.on={};g.twin=null;g.coins=n;g.score=900;g.shield=0;g.grace=0;g.darts=[];for(let i=0;i<3;i++)g.darts.push({x:g.p.x,y:g.p.y,vx:0,vy:0,a:0,r:9,in:true})}",coins); await pg.wait_for_timeout(2600); await shot(pg); print(name,await pg.evaluate("[__d.UI.view,JSON.stringify(__d.Game.result&&__d.Game.result.rows)]"))
            if name=='goal': await pg.mouse.move(W/2,H*.95); await pg.mouse.down(); await pg.mouse.up(); await pg.wait_for_timeout(800)
        await tap(pg,'meet'); await shot(pg); print('meet',await pg.evaluate("__d.UI.view")); await tap(pg,'back'); await tap(pg,'back'); await tap(pg,'settings'); await tap(pg,'how'); print('how',await pg.evaluate("[__d.UI.view,!!__d.Game.g.les]")); r=await pg.evaluate("__d.S.runs"); await tap(pg,'pause'); await tap(pg,'restart'); print('again',await pg.evaluate("[__d.UI.view,!!__d.Game.g.les]")); await tap(pg,'skip'); print('skip',await pg.evaluate("[__d.UI.view,!!__d.Game.g.les]"),'runs unchanged',r==await pg.evaluate("__d.S.runs"))
        print('ERR',errs[:5]); await b.close(); c=8; I=Image.new('RGB',(c*250,((len(S)+c-1)//c)*(250*H//W+8)),'white')
        for i,f in enumerate(S): I.paste(Image.open(f).convert('RGB').resize((244,244*H//W)),(i%c*250,i//c*(250*H//W+8)))
        I.save(OUT+'.png')
asyncio.run(main())
