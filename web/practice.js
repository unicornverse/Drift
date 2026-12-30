/* Plays the practice with a simple hand. It must come to its end: a new player who is stuck there is lost. node practice.js */
const { Drift, LESSONS } = require('./game.js'); let bad = 0;
for (let r = 0; r < 12; r++) {
  const g = new Drift(412, 892, { lesson: true, teach: true }); while (g.les.n <= LESSONS.length && g.t < 90) {
    const L = g.les, n = L.n; let tx = 206, ty = 600; if (L.spot) { tx = L.spot.x; ty = L.spot.y; } if (n === 1 || n === 2) { const d = g.darts.find(d => Math.hypot(d.x - g.p.x, d.y - g.p.y) < 110); if (d) { tx = g.p.x * 2 - d.x; ty = g.p.y * 2 - d.y; } } if (n === 3 && g.stars[0]) { tx = g.stars[0].x; ty = g.stars[0].y; } if (n === 4 && L.t > 1.2) g.use(); if (n === 5 && g.orbs[0]) { tx = g.orbs[0].x; ty = g.orbs[0].y; }
    const x = tx - g.p.x, y = ty - g.p.y, D = Math.hypot(x, y) || 1, v = Math.min(4, D); g.move(x / D * v, y / D * v); g.step(1 / 60); g.ev = []; }
  if (g.les.n <= LESSONS.length) { bad++; console.log('stuck at step', g.les.n, LESSONS[g.les.n] && LESSONS[g.les.n].say); } else if (!r) console.log('done after', g.t.toFixed(0), 'seconds');
}
console.log(bad ? bad + ' of 12 stuck' : 'all 12 came through'); process.exitCode = bad ? 1 : 0;
