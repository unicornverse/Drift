# One danger of moves.js as a row of pictures: python danger.py grab out.png 20,40,60,80   (frames after it was sent). LVL=3 how far. MOVE=0 you stand still, 1 you get away
import asyncio,io,os,sys
from PIL import Image
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); import story as S
JS="""([f,lv])=>{let s=11;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647};const {Game,V}=__d;go(40);Game.start(V.W/2,V.H*.6);const g=Game.g;g.lvl=lv;for(let i=0;i<90;i++){g.grace=9;go(1)}g.wave.breath=false;g.wave.T=99;g.kinds=[];g.darts=[];g.stars=[];g.orbs=[];g.cues=[];__d.FORMS[f](g,2,(t,q)=>g.cues.push({t,f:q,o:g.cues.length}));g.plan=[f];g.formT=99;window.step=n=>{for(let i=0;i<n;i++){g.grace=9;if(window.mv)window.mv(g,i);go(1)}}}"""
async def m():
  async with S.async_playwright() as p:
    c=os.environ.get('CHROME'); b=await p.chromium.launch(args=['--no-sandbox'],**({'executable_path':c} if c else {})); g=await S.page(b,'begin','water:1'); await g.evaluate(JS,[sys.argv[1],int(os.environ.get('LVL','3'))]); last=0; I=[]
    if os.environ.get('MOVE')=='1': await g.evaluate("window.mv=(g)=>{const q=g.fist;if(q&&q.up>.9&&q.h!='sink')g.move(0,-2.6)};0")
    for q in [int(x) for x in sys.argv[3].split(',')]: await g.evaluate("n=>step(n)",q-last); last=q; I.append((await S.pic(g)).resize((int(os.environ.get("W","240")),int(os.environ.get("W","240"))*520//240)))
    n=min(int(os.environ.get('N','10')),len(I)); o=Image.new('RGB',(int(os.environ.get("W","240"))*n,int(os.environ.get("W","240"))*520//240*-(-len(I)//n)))
    for i,x in enumerate(I): o.paste(x,(i%n*x.width,i//n*x.height))
    o.save(sys.argv[2]); await b.close()
asyncio.run(m())
