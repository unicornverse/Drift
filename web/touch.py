# Checks the fixes and the whole menu flow with a real pointer.
import asyncio,json
from playwright.async_api import async_playwright
U='file://'+__import__('os').path.abspath('../app/src/main/assets/index.html')+''
async def page(b,w=412,h=892,save=None):
    c=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=1); pg=await c.new_page(); pg.errs=[]; pg.on('pageerror',lambda e:pg.errs.append(str(e)[:200]))
    if save is not None: await pg.add_init_script("if(!sessionStorage.x){sessionStorage.x=1;%s}"%save)
    await pg.goto(U); await pg.wait_for_timeout(1100); return pg
async def drag(pg,k): # k: how far the ground of the characters is moved, in screens
    w,h=await pg.evaluate("[__d.V.W,__d.V.H]"); y=h*(.95 if k<0 else .55); await pg.mouse.move(w/2,y); await pg.mouse.down()
    for i in range(1,9): await pg.mouse.move(w/2,y+h*k*i/8); await pg.wait_for_timeout(16)
    await pg.mouse.up(); await pg.wait_for_timeout(1500)
async def tap(pg,id):
    if id in('down','up'): return await drag(pg,-.4 if id=='down' else .4)
    p=await pg.evaluate("i=>{const h=__d.UI.hits.find(h=>h.id===i);return h&&[h.x+h.w/2,h.y+h.h/2]}",id)
    if not p: print('  !! no button',id); return
    await pg.mouse.move(*p); await pg.mouse.down(); await pg.wait_for_timeout(40); await pg.mouse.up(); await pg.wait_for_timeout(650)
scr=lambda pg: pg.evaluate("__d.UI.view")
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=__import__('os').environ.get('CHROME') or None,args=['--autoplay-policy=no-user-gesture-required'])
        full=json.dumps({'runs':5,'orbs':20,'use':{'rush':9},'fresh':'shield','pals':['fire'],'coins':300,'gifts':2,'hearts':1,'finds':{'key':1,'moon':1},'mode':'easy','music':True,'sound':True,'buzz':True,'taught':True,'scores':{'easy':[{'s':900,'d':1}],'medium':[],'hard':[]}})
        for w,h in [(412,892),(320,568)]:
            pg=await page(b,w,h,"localStorage['drift.full']=`%s`"%full); await pg.screenshot(path=f'shots-home{w}.png'); r=[await scr(pg)]
            for t in ['mode2','orbs','o1','o5','o11','o0','try','back','finds','t0','t5','bigF','next','prev','here','back','mode0','scores','back','settings','back','pals','cfire','big','more','up0','f0','f3','back','cdot','down','down','cdiamond','more','up','up','cdot','big','more','next','prev','back','back','coins','back']: await tap(pg,t); r.append(t+':'+await scr(pg))
            await pg.mouse.move(w/2,h*.35); await pg.mouse.down(); await pg.mouse.up(); await pg.wait_for_timeout(1500); r.append('starts at %.2f'%await pg.evaluate('__d.Game.g.p.y/__d.V.H')); r.append(await scr(pg)); await pg.evaluate("__d.Game.g.grace=99;__d.Game.g.score=5000")
            await tap(pg,'pause'); r.append(await scr(pg)); await tap(pg,'resume'); r.append(await scr(pg)); a=await pg.evaluate("__d.Game.g.p.x"); await pg.mouse.move(w/2,h*.7); await pg.mouse.down(); await pg.wait_for_timeout(2600); r.append(await scr(pg)); await pg.mouse.move(w/2+50,h*.7,steps=5); await pg.wait_for_timeout(100); c=await pg.evaluate("__d.Game.g.p.x"); await pg.mouse.up()
            fr=await pg.evaluate("__d.S.fresh"); await pg.evaluate("__d.Game.g.taken=3"); await tap(pg,'pause'); print('  ids',await pg.evaluate('__d.UI.hits.map(h=>h.id)')); await tap(pg,'pHome' if await pg.evaluate("!!__d.UI.hits.find(h=>h.id==='pHome')") else 'quit'); sv=await pg.evaluate("[__d.UI.view,__d.S.orbs,__d.S.scores.hard.length,__d.S.fresh]")
            print(w,r,'moved after count',round(c-a),'| fresh',fr,'| after home',sv,pg.errs)
            # the end: one gift floats there and never opens by itself. Look and go away, then open both one by one, then one more chance
            await pg.evaluate("()=>{__d.Game.start();const g=__d.Game.g;g.t=20;g.score=800;g.shield=0;g.grace=0;g.darts=[{x:g.p.x,y:g.p.y,vx:0,vy:0,a:1,r:9,in:true}]}"); await pg.wait_for_timeout(1700); await tap(pg,'askNo'); await pg.wait_for_timeout(2200); gifts=lambda: pg.evaluate("__d.S.gifts"); q=[await scr(pg),await gifts()]; await tap(pg,'gift'); await tap(pg,'giftNo'); q.append(await gifts()); await tap(pg,'gift'); await pg.wait_for_timeout(300); await tap(pg,'giftBig'); await pg.wait_for_timeout(2600); q.append(await gifts()); await pg.wait_for_timeout(2500); q.append(await gifts()); n=0
            while await pg.evaluate("!!__d.UI.hits.find(h=>h.id==='giftNext')") and n<6: n+=1; await tap(pg,'giftNext'); await pg.wait_for_timeout(2900)
            q+=[await scr(pg),await pg.evaluate("[__d.S.gifts,__d.S.hearts]")]; await pg.evaluate("()=>{__d.S.hearts=1;__d.Game.start();const g=__d.Game.g;g.t=20;g.score=800;g.shield=0;g.grace=0;g.darts=[{x:g.p.x,y:g.p.y,vx:0,vy:0,a:1,r:9,in:true}]}"); await pg.wait_for_timeout(1700); q.append('asked' if await pg.evaluate("!!__d.UI.asking") else '!! not asked'); await tap(pg,'goon'); await pg.wait_for_timeout(900); print('  gifts and go on',q,await scr(pg),await pg.evaluate("[!!__d.Game.g&&__d.Game.g.over,__d.S.hearts,__d.Game.g&&__d.Game.g.score>=800]")); await pg.evaluate("__d.Game.quit()"); await pg.wait_for_timeout(300)
            for _ in range(2): await pg.evaluate("__d.Game.start()"); await pg.wait_for_timeout(300)
            await pg.set_viewport_size({'width':w-40,'height':500}); await pg.wait_for_timeout(300); print('  resized, dot y',await pg.evaluate("[__d.Game.g.p.y,__d.V.H]")); 
            for s in ['play','pause','home']: print('  back from',await scr(pg),await pg.evaluate("window.onBack()"),end=''); await pg.wait_for_timeout(500)
            print(); await pg.context.close()
        for s in ["localStorage['drift.full']='{bad'","localStorage['drift.full']='{\"mode\":7,\"scores\":null,\"use\":null,\"orbs\":\"x\",\"runs\":3}'","localStorage['drift.full']='{\"runs\":2,\"scores\":{\"medium\":[null,{\"s\":\"a\"},{\"s\":50}]}}'","localStorage['drift.uni']='{\"best\":70,\"orbs\":5,\"use\":{\"gold\":\"q\"}}'","localStorage['drift.full']='{\"pals\":7,\"pal\":[],\"up\":{\"fire\":[9,\"x\",-2],\"zip\":1},\"coins\":-5,\"met\":3,\"gifts\":null}'","localStorage['drift.full']='{\"up\":[1,2],\"pals\":[\"fire\",\"fire\",null],\"pal\":\"water\",\"coins\":\"90\"}'","localStorage['drift.full']='[]'","localStorage['drift.full']='5'"]:
            pg=await page(b,save=s); await pg.evaluate("__d.Game.start()"); await pg.wait_for_timeout(300); await pg.evaluate("__d.Game.finish();__d.Game.quit();__d.UI.go('scores')"); await pg.wait_for_timeout(700); await pg.evaluate("__d.UI.go('pals')"); await pg.wait_for_timeout(500); await tap(pg,'cfire'); await tap(pg,'big'); await pg.evaluate("__d.UI.go('orbs')"); await pg.wait_for_timeout(500); print('save',s[13:55],'->',await scr(pg),pg.errs); await pg.context.close()
        await b.close()
asyncio.run(main())
