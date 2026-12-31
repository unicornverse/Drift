# python story_sketch.py out.png light-away 3 : photographs the pictures of next/light-away.js (a sketch, not in the game; good-story 6 is the refused one). CHROME= as in story.py
import asyncio,io,os,sys
from PIL import Image,ImageDraw
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,'..','..'); rd=lambda p:open(os.path.join(R,p),encoding='utf-8').read()
h=rd('app/src/main/assets/index.html'); a='return { film, begin, lose, warm,'; assert h.count(a)==1; T=os.path.join(H,'out','sketch.html'); os.makedirs(os.path.dirname(T),exist_ok=True); open(T,'w',encoding='utf-8',newline='\n').write(h.replace(a,rd('next/'+sys.argv[2]+'.js')+'\n'+a)); N=int(sys.argv[3]); W,HH,g=412,730,22
async def m():
  async with async_playwright() as p:
    c=os.environ.get('CHROME'); b=await p.chromium.launch(args=['--no-sandbox'],**({'executable_path':c} if c else {})); q=await (await b.new_context(viewport={'width':W,'height':892},device_scale_factor=1.6)).new_page(); q.on('pageerror',lambda e:print('ERR',str(e)[:500])); await q.add_init_script("window.__shots=1;localStorage['drift.full']='{\"runs\":3}'"); await q.goto('file:///'+os.path.abspath(T).replace('\\','/').lstrip('/')); await q.wait_for_timeout(1500); I=[]
    for i in range(N) if sys.argv[2]!='alive' else range(3): await q.evaluate("([i,w,h])=>{for(let k=0;k<3;k++){__d.Game.draw(0);SK(i,w,h)}}",[i,W,HH]); I.append(Image.open(io.BytesIO(await q.screenshot(clip={'x':0,'y':0,'width':W,'height':HH}))).convert('RGB'))
    if sys.argv[2]=='alive': # the fourth is one wide picture
      await q.set_viewport_size({'width':1340,'height':892}); await q.wait_for_timeout(500); await q.evaluate("()=>{for(let k=0;k<3;k++)__d.Game.draw(0);const c=document.querySelector('canvas');window.innerWidth;SK(3,412,260)}"); L=Image.open(io.BytesIO(await q.screenshot(clip={'x':0,'y':0,'width':1336,'height':260}))).convert('RGB')
    w,k=I[0].size; o=Image.new('RGB',(3*w+4*g,-(-N//3)*(k+g)+g),'#ffffff')
    for i,x in enumerate(I): M=Image.new('L',(w,k),0); ImageDraw.Draw(M).rounded_rectangle((0,0,w-1,k-1),40,fill=255); o.paste(x,(g+i%3*(w+g),g+i//3*(k+g)),M)
    if sys.argv[2]=='alive': L=L.resize((o.width-2*g,round(L.height*(o.width-2*g)/L.width)),Image.LANCZOS); M=Image.new('L',L.size,0); ImageDraw.Draw(M).rounded_rectangle((0,0,L.width-1,L.height-1),40,fill=255); p2=Image.new('RGB',(o.width,k+3*g+L.height),'#ffffff'); p2.paste(o,(0,0)); p2.paste(L,(g,k+2*g),M); o=p2
    o.save(sys.argv[1]); await b.close()
asyncio.run(m())
