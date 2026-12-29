import sys,os,base64
D=os.path.dirname(os.path.abspath(__file__)); K=[k for k in 'dot,fire,water,stone'.split(',')]
font=base64.b64encode(open(D+'/../web/font.woff2','rb').read()).decode()
js=open(D+'/stage.js').read()+''.join(open(f'{D}/chars/{k}.js').read() for k in K)
open(sys.argv[1],'w').write('''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Drift dots</title><meta name="claude:search" content="Four living dots of the phone game Drift: Dot, Fire, Water and Stone, each a round dot made of its own material, moving in real time. Drag one, tap it to make it hop, change its mood or set off its power."><style>
@font-face{font-family:Unb;src:url(data:font/woff2;base64,'''+font+''')}
*{box-sizing:border-box}[hidden]{display:none!important}html,body{margin:0;height:100%;font-family:Unb,system-ui,sans-serif;color:#fff;background:#3a1f85;-webkit-tap-highlight-color:transparent;overflow:hidden}
body{display:flex;flex-direction:column;transition:background .45s}#hero{flex:1;min-height:0;position:relative;touch-action:none;cursor:grab}#hero canvas{position:absolute;inset:0;width:100%;height:100%}
h1{position:absolute;left:20px;top:calc(14px + env(safe-area-inset-top,0px));margin:0;font-size:clamp(26px,7vw,40px);z-index:1;pointer-events:none}p{position:absolute;left:0;right:0;bottom:6px;margin:0;text-align:center;font-size:13px;z-index:1;pointer-events:none;transition:opacity .5s}
.row{display:flex;gap:8px;justify-content:center;padding:0 12px 10px;flex-wrap:wrap}button{font:inherit;color:inherit;border:0;background:rgba(0,0,0,.22);border-radius:99px;min-height:44px;padding:0 15px;font-size:13px;cursor:pointer}button[aria-pressed=true]{background:#fff;color:#14101f}button:focus-visible{outline:3px solid #fff;outline-offset:2px}
#all{display:flex;gap:10px;justify-content:center;padding:4px 12px calc(14px + env(safe-area-inset-bottom,0px))}#all button{padding:0;width:76px;height:76px;border-radius:50%;overflow:hidden}#all button[aria-pressed=true]{box-shadow:0 0 0 4px #fff}#all canvas{width:76px;height:76px;display:block}
</style></head><body><div id="hero"><h1></h1><canvas></canvas><p>Drag it. Tap it.</p></div><div class="row" id="forms" hidden></div><div class="row" id="moods"></div><div id="all"></div><script>{
'''+js+'''
const K='''+str(K)+''',MO=Object.keys(MOODS),FN=['First','Second','Third','Max'],$=s=>document.querySelector(s),cv=$('#hero canvas'),c=cv.getContext('2d'),H=$('#hero');
let k='fire',f=0,mood='calm',B=new Body(k,1),x=0,y=0,vx=0,vy=0,tx=0,ty=0,drag=null;
const btn=(p,t,fn)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{fn();sync()};p.append(b);return b};
const FB=FN.map((n,i)=>btn($('#forms'),n,()=>{f=i;B.fo.to=i;B.st.v-=2.5;B.wo.v+=3})),MB=MO.map(m=>btn($('#moods'),m[0].toUpperCase()+m.slice(1),()=>mood=B.mood=m));btn($('#moods'),'Power',()=>{B.power=2.2;B.st.v+=4;B.wo.v+=3});
const AB=K.map((q,i)=>{const b=btn($('#all'),'',()=>{k=q;B=new Body(q,1);B.fo.x=B.fo.to=f;B.mood=mood;B.st.v=3});b.setAttribute('aria-label',LIVE[q].name);const e=document.createElement('canvas');e.width=e.height=160;b.style.background=LIVE[q].bg;b.append(e);b.q=q;b.c=e.getContext('2d');b.B=new Body(q,i+2);return b});
const sync=()=>{$('h1').textContent=LIVE[k].name;document.body.style.background=LIVE[k].bg;FB.forEach((b,i)=>b.setAttribute('aria-pressed',i===f));MB.forEach((b,i)=>b.setAttribute('aria-pressed',MO[i]===mood));AB.forEach(b=>b.setAttribute('aria-pressed',b.q===k))};
H.onpointerdown=e=>{H.setPointerCapture(e.pointerId);drag={x:e.clientX-tx,y:e.clientY-ty,a:e.clientX,b:e.clientY,t:performance.now()};$('p').style.opacity=0};H.onpointermove=e=>{if(drag){tx=e.clientX-drag.x;ty=e.clientY-drag.y}};H.onpointerup=H.onpointercancel=e=>{if(drag&&Math.hypot(e.clientX-drag.a,e.clientY-drag.b)<9&&performance.now()-drag.t<350)B.poke();drag=null};
let last=0,fr=0;const frame=n=>{const ms=n-last,dt=Math.min(.05,Math.max(.001,ms/1000));last=n;Paint.pace(ms);const w=H.clientWidth,h=H.clientHeight,d=Math.min(3,devicePixelRatio||1),W=Math.round(w*d),Q=Math.round(h*d);if(cv.width!==W||cv.height!==Q){cv.width=W;cv.height=Q}
const r=Math.min(w/3.1,h/4.1),ox=x,oy=y;if(drag){x+=(tx-x)*(1-Math.exp(-dt*30));y+=(ty-y)*(1-Math.exp(-dt*30));vx=(x-ox)/dt;vy=(y-oy)/dt}else{vx+=(-x*70-vx*12)*dt;vy+=(-y*70-vy*12)*dt;x+=vx*dt;y+=vy*dt;tx=x;ty=y}
B.idle=!drag&&Math.hypot(vx,vy)<20;B.step(dt,vx/r,vy/r);c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);if(!Paint.draw(c,B,w/2+x,h*.63+y,r,d))$('p').textContent='This browser cannot show it',$('p').style.opacity=1;
const b=AB[fr++%AB.length];b.B.step(Math.min(.09,dt*AB.length),0,0);b.c.fillStyle=LIVE[b.q].bg;b.c.fillRect(0,0,160,160);Paint.draw(b.c,b.B,80,96,62,1);requestAnimationFrame(frame)};
sync();for(const q of K)Paint.start()&&Paint.prog(q);requestAnimationFrame(frame)}</script></body></html>''')
