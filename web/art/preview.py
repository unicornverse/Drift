# python3 preview.py OUT.html : all characters, moving, tap one to see it large
import sys,os,base64
D=os.path.dirname(os.path.abspath(__file__)); K='dot,fire,water,ice,stone,slime,wood,gilt,happy,iron,angry,steam,sad,scared,mercury,diamond'.split(',')
K=[k for k in K if os.path.exists(f'{D}/chars/{k}.js')]
font=base64.b64encode(open(D+'/../web/font.woff2','rb').read()).decode()
js=open(D+'/kit.js').read().replace('"use strict";','')+'\n'.join(open(f'{D}/chars/{k}.js').read() for k in K)
open(sys.argv[1],'w').write('''<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Drift characters</title><meta name="claude:search" content="The sixteen new characters of the phone game Drift, drawn and moving. Tap one to see it large, switch between its four forms and moods, drag it round, or set off its power."><style>
@font-face{font-family:Unb;src:url(data:font/woff2;base64,'''+font+''')}
*{box-sizing:border-box}html,body{margin:0;height:100%;font-family:Unb,system-ui,sans-serif;color:#fff;background:#3a1f85;-webkit-tap-highlight-color:transparent}
body{display:flex;flex-direction:column;transition:background .3s}#hero{flex:1;min-height:0;position:relative;touch-action:none}#hero canvas{position:absolute;inset:0;width:100%;height:100%}
h1{position:absolute;left:20px;top:calc(14px + env(safe-area-inset-top,0px));margin:0;font-size:clamp(26px,7vw,40px);z-index:1;pointer-events:none}
.row{display:flex;gap:8px;justify-content:center;padding:0 12px 12px;flex-wrap:wrap}button{font:inherit;color:inherit;border:0;background:rgba(0,0,0,.2);border-radius:99px;min-height:44px;padding:0 16px;font-size:13px;cursor:pointer}button[aria-pressed=true]{background:#fff;color:#14101f}button:focus-visible{outline:3px solid #fff;outline-offset:2px}
#all{display:flex;gap:10px;overflow-x:auto;padding:4px 16px calc(16px + env(safe-area-inset-bottom,0px));scrollbar-width:none}#all button{padding:0;width:72px;height:72px;min-width:72px;border-radius:50%;overflow:hidden}#all button[aria-pressed=true]{box-shadow:0 0 0 4px #fff}#all canvas{width:72px;height:72px;display:block}
</style></head><body><div id="hero"><h1></h1><canvas></canvas></div><div class="row" id="forms"></div><div class="row" id="moods"></div><div id="all"></div><script>{
'''+js+'''
const NAMES={gilt:'Gold'},K='''+str(K)+''',MO=['calm','happy','fierce','wide','scared'],FN=['First','Second','Third','Max'];let k=K.includes('fire')?'fire':K[0],f=3,mood='calm',act=0,go=0,px=0,py=0,ty=0,tx=0;
const $=s=>document.querySelector(s),cv=$('#hero canvas'),c=cv.getContext('2d'),nm=q=>NAMES[q]||q[0].toUpperCase()+q.slice(1);
const btn=(p,t,fn)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{fn();sync()};p.append(b);return b};
const FB=FN.map((n,i)=>btn($('#forms'),n,()=>f=i)),MB=MO.map(m=>btn($('#moods'),m[0].toUpperCase()+m.slice(1),()=>mood=m)),PB=btn($('#moods'),'Power',()=>act=1.6);
const AB=K.map(q=>{const b=btn($('#all'),'',()=>{k=q;Stage.cache.clear()});b.setAttribute('aria-label',nm(q));const e=document.createElement('canvas');e.width=e.height=180;b.style.background=ART[q].bg;b.append(e);b.q=q;b.e=e;return b});
const sync=()=>{$('h1').textContent=nm(k);document.body.style.background=ART[k].bg;FB.forEach((b,i)=>b.setAttribute('aria-pressed',i===f));MB.forEach((b,i)=>b.setAttribute('aria-pressed',MO[i]===mood));AB.forEach(b=>b.setAttribute('aria-pressed',b.q===k))};
let i=0;const thumbs=()=>{if(i>=AB.length)return;const b=AB[i++],q=b.e.getContext('2d');q.fillStyle=ART[b.q].bg;q.fillRect(0,0,180,180);const keep=new Map(Stage.cache);Stage.draw(q,b.q,3,90,108,50,{t:1.2});Stage.cache=keep;setTimeout(thumbs,30)};
const H=$('#hero');H.onpointerdown=e=>{H.setPointerCapture(e.pointerId);H.d=[e.clientX,e.clientY,tx,ty]};H.onpointermove=e=>{if(H.d){tx=H.d[2]+e.clientX-H.d[0];ty=H.d[3]+e.clientY-H.d[1]}};H.onpointerup=H.onpointercancel=()=>{H.d=null;tx=ty=0};
let last=0;const frame=n=>{const t=n/1000,dt=Math.min(.05,t-last);last=t;const w=H.clientWidth,h=H.clientHeight,d=Math.min(2,devicePixelRatio||1);if(cv.width!==Math.round(w*d)||cv.height!==Math.round(h*d)){cv.width=Math.round(w*d);cv.height=Math.round(h*d);Stage.cache.clear()}
const ox=px;px+=(tx-px)*Math.min(1,dt*14);py+=(ty-py)*Math.min(1,dt*14);go+=((dt?Math.max(-1,Math.min(1,(px-ox)/dt/500)):0)-go)*Math.min(1,dt*10);act=Math.max(0,act-dt);const r=Math.min(w/3.3,h/3.3);c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);const x=w/2+px,y=h*.6+py;c.fillStyle='rgba(0,0,0,.16)';c.beginPath();c.ellipse(x,y+r*1.02,r*.95,r*.12,0,0,7);c.fill();c.save();c.translate(x,y);c.rotate(go*.14);c.translate(-x,-y);Stage.draw(c,k,f,x,y,r,{t,mood,act:Math.min(1,act*2),go,dpr:d});c.restore();requestAnimationFrame(frame)};
sync();requestAnimationFrame(frame);setTimeout(thumbs,300)}</script></body></html>''')
