/* Hand models against the long one: how often they make it bite itself */
const W_=require('path').join(__dirname,'../../web/').replace(/\\/g,'/');
const {Drift}=require(W_+'game.js');
const V=[[0,0],...Array.from({length:16},(_,i)=>[Math.cos(i*Math.PI/8),Math.sin(i*Math.PI/8)])];
function plan(g,style,noise){const L=g.long,p=g.p;let best=-1e9,b=V[0];for(const sp of [170,330])for(const v of V){let x=p.x,y=p.y,hx=L.x,hy=L.y,a=L.a,c=0;for(let k=1;k<=10;k++){const dt=.06;x=Math.max(12,Math.min(400,x+v[0]*sp*dt));y=Math.max(60,Math.min(880,y+v[1]*sp*dt));let e=Math.atan2(y-hy,x-hx)-a;e-=Math.round(e/6.2832)*6.2832;a+=Math.max(-(L.w||2.6)*dt,Math.min((L.w||2.6)*dt,e));hx+=Math.cos(a)*L.s*dt;hy+=Math.sin(a)*L.s*dt;const D=Math.hypot(x-hx,y-hy);if(D<48)c-=(48-D)*6;if(k%3===1)for(let i=2;i<L.segs.length;i++){const d=L.segs[i],q=Math.hypot(d.x-x,d.y-y);if(q<34)c-=(34-q)*5}
 if(style==='loop'){c-=Math.abs(D-62)*.12;c+=Math.min(1.6,Math.abs(e))*2.5}else c+=Math.min(D,190)*.05}
 c-=Math.hypot(x-206,y-480)*.045;c+=Math.random()*noise;if(c>best){best=c;b=[v[0]*sp,v[1]*sp]}}return b}
function one(style,seed,react,noise,wait=0){let s=seed;Math.random=()=>{s=(s*16807)%2147483647;return s/2147483647};const g=new Drift(412,892,{mode:'medium',pal:'dot',pool:['rush','freeze','big'],novice:true});for(let i=0;i<60;i++){g.grace=9;g.step(1/60);g.ev=[]}
g.darts=[];g.walls=[];g.plan=[];g.cues=[];g.lvl=2;g.wave={n:6,i:3,kind:'long',t:0,breath:false,T:26};g.kinds=['long'];g.grace=0;g.summon();let out=null,m=[0,0],nx=0,t0=g.t;
for(let i=0;i<60*27&&!g.over;i++){if(g.long&&g.long.segs.length&&g.long.h!=='burst'){nx-=1/60;if(nx<=0){nx=react;m=plan(g,style==='loop'&&g.long.t>=wait?'loop':'run',noise)}g.move(m[0]/60,m[1]/60)}
 g.step(1/60);for(const e of g.ev)if(e.k==='longDown')out=e;g.ev=[];if(out)break}
return out?out.n:g.over?'x':'-'}
const N=24;for(const [n,re,no] of [['clumsy',.4,50],['beginner',.28,22],['average',.18,9],['good',.08,2]])for(const [st,w] of [['run',0],['loop',0],['loop',9]]){const A=Array.from({length:N},(_,i)=>one(st,11+i*7,re,no,w)),k=A.filter(x=>x>0);console.log(n.padEnd(9),st,'wait',w,'dead',A.filter(x=>x==='x').length,'left',A.filter(x=>x==='-').length,'popped',k.length,k.sort((a,b)=>a-b).join(' '))}
