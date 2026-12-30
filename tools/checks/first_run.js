/* How long a clumsy, a beginner and an average new player last in the first run: node first_run.js */
const W_=require('path').join(__dirname,'../../web/').replace(/\\/g,'/');
const fs=require('fs');let s=fs.readFileSync(W_+'bots.js','utf8');s=s.slice(0,s.indexOf('const mean =')).replace("process.env.GAME || './game.js'","'"+W_+"game.js'");
eval(s.replace(/^const /gm,'var ')+`;
var q=(a,f)=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length*f)];
for(const [n,r,no] of [['clumsy',.42,260],['beginner',.3,120],['average',.2,40]]){PLAYERS.x=()=>player(r,no);const A=Array.from({length:24},()=>play('x','medium',START,400,'dot',{novice:true,teach:true,skill:0}));
console.log(n,'first run seconds 25/50/75%:',[.25,.5,.75].map(f=>Math.round(q(A.map(g=>g.t),f))).join('/'),'| over in 20 s:',A.filter(g=>g.t<20).length+'/24','| coins',q(A.map(g=>g.coins),.5),'| boosts',q(A.map(g=>g.taken),.5),'| crashes',q(A.map(g=>g.kills),.5),'| powers',q(A.map(g=>g.uses||0),.5))}`);
