/* How far from the player shadows crash: node crash_distance.js. Far crashes feel wrong to him (over200 should stay under 15 %). */
const W_=require('path').join(__dirname,'../../web/').replace(/\\/g,'/');
const fs=require('fs');const G=process.argv[2]||W_+'game.js';let s=fs.readFileSync(W_+'bots.js','utf8');s=s.slice(0,s.indexOf('const mean =')).replace("process.env.GAME || './game.js'","'"+G+"'");
eval(s.replace(/^const /gm,'var ')+`;var D=[];var {Drift}=require('${G}');var o=Drift.prototype.wreck;Drift.prototype.wreck=function(x,y,...r){D.push(Math.hypot(x-this.p.x,y-this.p.y));return o.call(this,x,y,...r)};
var q=(a,f)=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length*f)];
for(const [n,r,no] of [['beginner',.3,120],['average',.2,40],['good',.13,10]]){D=[];PLAYERS.x=()=>player(r,no);const A=Array.from({length:40},()=>play('x','medium',START,400,'dot',{skill:0}));
console.log(n,'secs 25/50/75',[.25,.5,.75].map(f=>Math.round(q(A.map(g=>g.t),f))).join('/'),'score',Math.round(q(A.map(g=>g.score),.5)),'crashes/run',(D.length/40).toFixed(1),'dist q',[.25,.5,.75,.9].map(f=>Math.round(q(D,f))).join('/'),'over200',(D.filter(x=>x>200).length/D.length*100).toFixed(0)+'%')}`);
