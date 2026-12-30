/* Finds names that are used twice, which breaks things in silence: two functions with one name in the same part, or a field of the run with the name of one of its methods. node names.js */
const fs = require('fs'), files = fs.readFileSync(__dirname + '/build.py', 'utf8').match(/'([a-z_]+\.js)'/g).map(f => f.slice(1, -1)); let bad = 0; const say = s => { bad++; console.log(s); };
for (const f of new Set(files)) {
  const s = fs.readFileSync(__dirname + '/' + f, 'utf8'), seen = {}; for (const m of s.matchAll(/^(  )?(?:async )?function ([\w$]+)\(/gm)) { const k = (m[1] || '') + m[2]; if (seen[k]) say(`${f}: two functions called ${m[2]}`); seen[k] = 1; }
  if (f === 'game.js') { const own = {}; for (const m of s.matchAll(/^  (?:get )?([a-zA-Z_]\w*)\([^)]*\) ?\{/gm)) { if (own[m[1]] && s.indexOf('class Drift') < m.index) say(`${f}: two methods called ${m[1]}`); if (s.indexOf('class Drift') < m.index) own[m[1]] = 1; } for (const m of s.matchAll(/this\.(\w+) = /g)) if (own[m[1]]) { say(`${f}: this.${m[1]} is a field and a method`); own[m[1]] = 0; } }
}
console.log(bad ? bad + ' to look at' : 'no name is used twice'); process.exitCode = bad ? 1 : 0;
