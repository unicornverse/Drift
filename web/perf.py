# How long every page, boost and place takes: median, p95 and worst frame, in ms of a phone four times slower than this computer. js: without the painting of the browser. cpu: all processes, the steadiest number.
# u-*: the power of each character, at its best, among 24 shadows.
# python perf.py old=/path/old.html,new=/path/new.html home,run,b-*  3  -v   (or all). Every round plays the same frames, the fastest of each frame counts. -v: the slowest frames and the pictures first painted in them.
import asyncio,sys,json,os,statistics as st
from playwright.async_api import async_playwright
V='-v' in sys.argv; A=[a for a in sys.argv[1:] if a!='-v']
B=[b.split('=') for b in A[0].split(',')]; ROUNDS=int(A[2]) if len(A)>2 else 1
BOOSTS='rush boomer big stomp gun bolt rewind decoy swing bombs hole wind crowd beam train'.split()
RUN="""busy=(g,n)=>{while(g.darts.length<n)g.fall(20+Math.random()*(g.W-40),160+Math.random()*80)};
hand=(g,i)=>{g.grace=9;g.move(Math.sin(i/15)*7,Math.cos(i/22)*4)};"""
SC={
 'home':"n=240;UI.go('home')",
 'home-cold':"n=60;cold=1",
 'pals':"n=200;pre=()=>UI.go('pals')",
 'pal':"n=200;pre=()=>UI.go('pal')",
 'orbs':"n=200;pre=()=>UI.go('orbs')",
 'finds':"n=200;pre=()=>UI.go('finds')",
 'scores':"n=100;pre=()=>UI.go('scores')",
 'swipe-finds':"n=300;pre=()=>UI.go('finds');f=i=>{const k=i%60;if(i>40){if(k==0)UI.down(330,420);else if(k<9)UI.move(330-k*28,420);else if(k==9)UI.up(80,420)}}",
 'swipe-pal':"n=420;pre=()=>UI.go('pal');f=i=>{const k=i%50;if(i>40){if(k==0)UI.down(330,300);else if(k<9)UI.move(330-k*28,300);else if(k==9)UI.up(80,300)}}",
 'pick':"n=600;pre=()=>UI.go('pals');f=i=>{UI.debug=true;if(i>=20&&i%50==0){const L=UI.log.filter(q=>q.kind=='hit'&&/^c[a-z]{3,}/.test(q.id)&&q.id!='c'+S.pal);const o=[...new Map(L.map(q=>[q.id,q])).values()];if(o.length){const q=o[(i/50*4)%o.length];UI.down(q.x+q.w/2,q.y+q.h/2);UI.up(q.x+q.w/2,q.y+q.h/2);window.__pk=(window.__pk||'')+q.id}}UI.log.length=0}",
 'scroll-pals':"n=300;pre=()=>UI.go('pals');f=i=>{const k=i%60;if(i>20){if(k==0)UI.down(206,800);else if(k<12)UI.move(206,800-k*22*(i%120<60?1:-1));else if(k==12)UI.up(206,560)}}",
 'open-pal':"n=480;f=i=>{const L=['pals','pal'];if(i%60==0)UI.go(L[(i/60)%2])}",
 'pages':"n=480;const L=['pals','home','pal','home','orbs','home','finds','home','settings','home','scores','home'];f=i=>{if(i%40==0)UI.go(L[(i/40)%L.length])}",
 'start':"n=150;pre=()=>Game.start(206,600);f=i=>hand(Game.g,i)",
 'start-late':"n=150;pre=()=>{for(let i=0;i<450;i++){Game.step(1/60);Game.draw(1/60)};Game.start(206,600)};f=i=>hand(Game.g,i)",
 'run':"n=900;pre=()=>{Game.start(206,600);Game.g.lvl=5};f=i=>hand(Game.g,i)",
 'hot':"n=300;pre=()=>{Game.start(206,600);Game.g.lvl=5};f=i=>{const g=Game.g;hand(g,i);busy(g,22);if(i==30)g.hot=.99,g.warm(1)}",
 'long':"n=400;pre=()=>{Game.start(206,600);Game.g.lvl=2};f=i=>{const g=Game.g;hand(g,i);if(i==20)g.summon()}",
 'king':"n=500;pre=()=>{Game.start(206,600);Game.g.lvl=4};f=i=>{const g=Game.g;hand(g,i);if(i==20)g.spawn('king')}",
 'blow':"n=220;pre=()=>{Game.start(206,600);Game.g.lvl=5;Game.g.gifts=3};f=i=>{const g=Game.g;if(!g)return;if(i<60)hand(g,i);if(i<60)busy(g,14);if(i==60){g.on={};g.shield=0;g.grace=0;g.score=184000;for(let j=0;j<3;j++)g.darts.push({x:g.p.x,y:g.p.y,vx:0,vy:0,a:0,r:9})}}",
 'gifts':"n=420;pre=()=>{Game.start(206,600);S.gifts=6;const g=Game.g;g.gifts=3;g.grace=0;g.t=30;g.score=9000;g.darts.push({x:g.p.x,y:g.p.y,vx:0,vy:0,a:0,r:9});for(let j=0;j<200;j++){Game.step(1/60);Game.draw(1/60)}};f=i=>{UI.debug=true;if(i>90&&i%25==0){const L=UI.log.filter(q=>q.kind=='hit'&&['gift','giftBig','giftNext','more','next'].includes(q.id)||q.kind=='hit'&&/^gift(?!No)/.test(q.id)).pop();window.__ids=[...new Set(UI.log.map(q=>q.id))].slice(-9);if(L){UI.down(L.x+L.w/2,L.y+L.h/2);UI.up(L.x+L.w/2,L.y+L.h/2)}}UI.log.length=0}",
}
for b in BOOSTS: SC['b-'+b]="n=330;pre=()=>{Game.start(206,600);Game.g.lvl=5};f=i=>{const g=Game.g;hand(g,i);busy(g,24);if(i==15)g.take({k:'%s',x:g.p.x,y:g.p.y});if(i==180){g.pw=1;g.use()}}"%b
for b in 'dot fire water ice stone slime gilt iron steam mercury diamond'.split(): SC['u-'+b]="n=200;pre=()=>{S.pal='%s';if(b0)S.up[S.pal]=[5,5,5];Game.start(206,600);Game.g.lvl=5};f=i=>{const g=Game.g;hand(g,i);busy(g,24);if(i==20){g.pw=1;g.use()}}".replace('if(b0)','')%b
for p,e in (('field',''),('sea','tide'),('storm','dark'),('lava','split'),('space','comet')):
  SC['p-'+p]="n=700;pre=()=>{S.place='%s';for(let i=0;i<200;i++){Game.step(1/60);Game.draw(1/60)};Game.start(206,600);Game.g.lvl=5};f=i=>{const g=Game.g;hand(g,i);if(i==200&&'%s'){FORMS['%s'](g,2,(t,h)=>g.cues.push({t,f:h}))}}"%(p,e,e or 'x')
JS="""()=>{const {Game,UI,S,V,Uni,Snd,FORMS}=__d;let n=200,f=()=>{},pre=()=>{},cold=0,busy,hand;let s=7;Math.random=()=>{s=(s*16807)%%2147483647;return s/2147483647};
%s;%s;const x=document.querySelector('canvas').getContext('2d'),t=[],js=[],mk=[],ev=[];const D=1/60;if(!cold)for(let i=0;i<170;i++){Game.step(D);Game.draw(D);if(i%%5==0)x.getImageData(5,5,1,1)}
window.__mk=[];pre();window.__run=()=>{let err=null,a;for(let i=0;i<n;i++){window.__mk.length=0;a=performance.now();try{f(i);Game.step(D);Game.draw(D)}catch(e){err=String(e.stack).slice(0,300);break}js.push(performance.now()-a);x.getImageData(5,5,1,1);const d=performance.now()-a;t.push(d);if(window.__mk.length)mk.push([i,0,[...window.__mk]])}
return {t:t.map(v=>v*4),js:js.map(v=>v*4),mk,err}};return n}"""
def cpu(pid,main=False):
  t=0
  for d in ([str(pid)] if main else os.listdir('/proc/%d/task'%pid)):
    try:t+=int(open('/proc/%d/task/%s/schedstat'%(pid,d)).read().split()[0])
    except OSError:pass
  return t/1e6*4
async def one(b,html,sc):
  c=await b.new_context(viewport={'width':412,'height':892},device_scale_factor=2.5,has_touch=True);g=await c.new_page()
  await g.add_init_script("window.__shots=1;window.Native={buzz(){window.__bz=(window.__bz||0)+1}};localStorage['drift.full']=JSON.stringify({school:true,taught:true,all:2,runs:9,coins:99999,gems:5,open:{sea:1,storm:1,lava:1,space:1},orbs:9999,gifts:0,pals:['fire','water','ice','stone','slime','wood','gilt','iron','steam','mercury','diamond'],pal:'fire',up:{fire:[5,5,5],water:[5,5,5],ice:[3,3,3]},met:{slid:1},scores:{easy:[],medium:[{s:12345,d:0}],hard:[]}})")
  h=open(html).read().replace("s) { s.at = V.t; return s; }","s) { s.at = V.t; return s; } window.__mk&&window.__mk.push(key);",1)
  import tempfile,os
  p='/tmp/perf_%d.html'%abs(hash(html)); open(p,'w').write(h)
  await g.goto('file://'+p);await g.evaluate('__d.Snd.tick({scene:"menu"})');await g.wait_for_timeout(1500)
  ps=[q['id'] for q in (await BS.send('SystemInfo.getProcessInfo'))['processInfo'] if q['type']=='renderer'];c0={q:cpu(q) for q in ps};n=await g.evaluate(JS%(RUN,SC[sc]));R=max(ps,key=lambda q:cpu(q)-c0[q]);G=[q['id'] for q in (await BS.send('SystemInfo.getProcessInfo'))['processInfo'] if q['type']=='GPU'][0]
  s=await c.new_cdp_session(g);ev=lambda e:s.send('Runtime.evaluate',{'expression':e,'returnByValue':True})
  A0=cpu(R)+cpu(G);o=await g.evaluate('__run()');o['cpu']=(cpu(R)+cpu(G)-A0)/n
  o['scr']=await g.evaluate('__d.UI.screen');await c.close();return o
def q(t,k): t=sorted(t);return t[min(len(t)-1,int(len(t)*k))]
async def m():
  async with async_playwright() as p:
    b=await p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    global BS;BS=await b.new_browser_cdp_session()
    L=list(SC) if A[1]=='all' else [s for a in A[1].split(',') for s in SC if (s.startswith(a[:-1]) if a.endswith('*') else s==a)]
    for sc in L:
      R={k:[] for k,_ in B}
      for r in range(ROUNDS):
        for k,h in (B if r%2==0 else B[::-1]):
          o=await one(b,h,sc);R[k].append(o)
          if o['err']:print('ERR',k,sc,o['err'])
      for k,_ in B:
        T=[o['t'] for o in R[k]]; f=lambda g:st.median([g(t) for t in T])
        # frame-wise minimum over rounds takes the noise of the shared machine out
        W=[min(z) for z in zip(*T)]
        J=[min(z) for z in zip(*[o['js'] for o in R[k]])]
        print(f"{sc:12} {k:5} med {q(W,.5):6.1f} p95 {q(W,.95):6.1f} worst {max(W):6.1f} | js {q(J,.5):5.1f} {q(J,.95):5.1f} {max(J):6.1f}  cpu {min(o['cpu'] for o in R[k]):6.1f} >33ms {sum(1 for v in W if v>33):3}  painted {sum(len(m[2]) for m in R[k][0]['mk']):3}  {R[k][0]['scr']}",flush=True)
        if V:
          I=sorted(range(len(W)),key=lambda i:-W[i])[:8]; d={m[0]:m[2] for m in R[k][0]['mk']}
          for i in sorted(I): print('     f%d %.0fms js %.0f %s'%(i,W[i],J[i],d.get(i,'')))
asyncio.run(m())
