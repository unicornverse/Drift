import asyncio
from playwright.async_api import async_playwright
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); g=await b.new_page(viewport={'width':360,'height':740}); g.on('pageerror',lambda e:print('ERR',(e.stack or '')[:300])); await g.add_init_script("window.Native={all(){return true},buzz(){}};window.__shots=1;localStorage['drift.full']='{\"school\":true,\"taught\":true,\"runs\":9}'")
    await g.goto('file:///home/claude/proj/app/src/main/assets/index.html'); await g.wait_for_timeout(500)
    for i,k in enumerate('dot fire water ice stone slime wood gilt iron mercury diamond'.split()):
      print(k, await g.evaluate("""([k,i])=>{const {Game,S,UI}=__d;S.pal=k;S.place=__d.PLKEYS[i%__d.PLKEYS.length];S.up[k]=[[0,0,0],[2,2,1],[4,3,3],[5,5,5]][i%4].slice();let bad=0,uses=0;Game.start(180,500);const g=Game.g;g.lvl=2+i%6;for(let j=0;j<3600;j++){if(Game.g!==g||g.over)break;g.grace=9;g.move(Math.sin(j/17)*5,Math.cos(j/23)*4);if(g.pw>=1||j%400==399){g.pw=1;if(!(g.act>0)){g.use();uses++}}if(j%700==350)g.take({k:__d.KEYS[(j/350+i)%__d.KEYS.length|0],x:g.p.x,y:g.p.y});if(j%900==0)g.spawn('king');Game.step(1/60);Game.draw(1/60);if([...g.darts,...g.shots,...g.lava].some(d=>!(d.x===d.x&&d.y===d.y)))bad++}g.grace=0;for(let j=0;j<300;j++){if(!g.over)g.darts.push({x:g.p.x,y:g.p.y,vx:0,vy:0,a:1,s:100,r:9,in:true});Game.step(1/60);Game.draw(1/60)}return [bad,uses,g.over,Math.round(g.t),UI.screen].join()}""",[k,i]))
    await b.close()
asyncio.run(m())
