/* Automatic players that measure how hard the game is. node bots.js [runs] [only this mode] */
const { Drift, KEYS, ORBS, MODES, PKEYS, clamp } = require('./game.js'), W = 412, H = 892, RUNS = +process.argv[2] || 80, ONLY = process.argv[3];
const START = KEYS.slice(0, 3), MOVES = [...Array(16).keys()].map(k => [Math.cos(k * Math.PI / 8) * 330, Math.sin(k * Math.PI / 8) * 330]).concat([[0, 0]]);

/* How good it is to be moving by cx, cy: danger a little ahead costs, orbs, stars and coins attract. */
function worth(g, cx, cy, hunt) {
  const p = g.p, z = 1; let v = 0, x, y;
  for (const T of [0.1, 0.2, 0.35, 0.5]) {
    x = clamp(p.x + cx * Math.min(T, 0.25), 10, W - 10); y = clamp(p.y + cy * Math.min(T, 0.25), 60, H - 10); if (hunt) continue;
    for (const q of g.darts) { const e = Math.hypot(q.x + q.vx * T * z - x, q.y + q.vy * T * z - y); if (e < 34) v -= (34 - e) * 3; }
    for (const w of g.walls) { const e = Math.abs(w.y + w.v * T - y); if (w.y < p.y + 30 && e < 160) v -= Math.max(0, Math.abs(x - w.gap) - w.gw / 2 + 22) * (e < 40 ? 4 : 0.5); }
    for (const m of g.booms) if (!m.done) { const e = Math.hypot(m.x - x, m.y - y); if (e < m.R + 22) v -= (m.R + 22 - e) * 2; }
  }
  if (hunt && g.darts.length) v -= Math.min(...g.darts.map(q => Math.hypot(q.x - x, q.y - y))) * 0.06;
  for (const s of g.stars) v -= Math.hypot(s.x - x, s.y - y) * 0.02;
  if (g.orbs[0]) v -= Math.hypot(g.orbs[0].x - x, g.orbs[0].y - y) * 0.05;
  return v - Math.hypot(x - W / 2, y - H * 0.6) * 0.012;
}
/* react: seconds between decisions. noise: how wrong each judgement can be. */
const player = (react, noise) => { let next = 0, m = [0, 0]; return g => { next -= 1 / 60; if (next <= 0) { next = react; const hunt = g.safe && Object.keys(g.on).some(k => ORBS[k].safe && g.on[k] > 0.7); let best = -1e9; for (const c of MOVES) { const v = worth(g, c[0], c[1], hunt) + Math.random() * noise; if (v > best) { best = v; m = c; } } } g.move(m[0] / 60, m[1] / 60); }; };
const PLAYERS = {
  beginner: () => player(0.3, 120), average: () => player(0.2, 40), good: () => player(0.08, 0),
  random: () => { let a = 0; return g => { if (Math.random() < 0.05) a = Math.random() * 6.28; g.move(Math.cos(a) * 4, Math.sin(a) * 4); }; }, idle: () => () => {}, corner: () => g => g.move(-9, 9), top: () => g => g.move(0, -9),
};
/* A player who knows the trick of the character: Zip dashes out of trouble, Tank ducks, Mix aims, Kit draws circles. True when it used this moment. */
function useTrick(g) {
  const p = g.p, near = g.darts.filter(d => d.in && Math.hypot(d.x - p.x, d.y - p.y) < 75 && (d.x - p.x) * d.vx + (d.y - p.y) * d.vy < 0)[0]; if (g.safe) return false;
  if (g.pal === 'zip') { if (g.dash > 0) { g.dash--; g.move(g.dx, g.dy); return true; } if (g.pw >= 1 && near) { const a = Math.atan2(H * 0.55 - p.y, W / 2 - p.x) + (Math.random() - 0.5); g.dx = Math.cos(a) * 27; g.dy = Math.sin(a) * 27; g.dash = 6; } }
  if (g.pal === 'tank') { if (g.hide) return true; if (g.pw > 0.8 && g.darts.some(d => d.in && Math.hypot(d.x - p.x, d.y - p.y) < 130) && !g.booms.length && !g.walls.length) return true; }
  if (g.pal === 'mix' && g.pw >= 1 && near && Math.random() < 0.5) { const a = Math.atan2(near.y - p.y, near.x - p.x); g.move(Math.cos(a) * 4, Math.sin(a) * 4); return true; }
  if (g.pal === 'kit') { const q = g.darts.find(d => { const x = d.x - p.x, y = d.y - p.y, l = Math.hypot(x, y); return d.in && l < 75 && l > 24 && x * d.vx + y * d.vy > 0 && Math.abs(d.sw) > 1.8; }); if (q && g.pw >= 1) { const s = (q.x - p.x) * -q.vy + (q.y - p.y) * q.vx > 0 ? 1 : -1; g.move(-q.vy / q.s * s * 6, q.vx / q.s * s * 6); return true; } /* cut in behind it */ if (g.turn > 0) { g.turn--; const a = g.a0 + (34 - g.turn) * 0.2; g.move(Math.cos(a) * 9, Math.sin(a) * 9); return true; } if (g.pw >= 1 && g.darts.filter(d => d.in && Math.hypot(d.x - p.x, d.y - p.y) < 150).length > 1 && Math.random() < 0.002 && !near) { g.turn = 34; g.a0 = Math.random() * 6; } }
  return false;
}
function play(who, mode, pool, cap = 300, pal = null) { const g = new Drift(W, H, { mode, pool, pal }), act = PLAYERS[who](); g.kills = 0; while (!g.over && g.t < cap) { if (!g.pal || !useTrick(g)) act(g); g.step(1 / 60); for (const e of g.ev) { if (e.k === 'pop') g.kills++; if (e.k === 'trick') g.tricks = (g.tricks || 0) + 1; } g.ev.length = 0; } return g; }
const at = (a, f) => a.slice().sort((x, y) => x - y)[Math.floor(a.length * f)], thirds = (a, k) => [0.25, 0.5, 0.75].map(f => Math.round(at(a.map(g => g[k]), f))).join(' / ');

const deaths = {}, lived = {};
for (const mode in MODES) if (!ONLY || ONLY === mode) for (const [name, pool] of [['3 orbs', START], ['all orbs', KEYS]]) for (const who of ['beginner', 'average', 'good', 'random', 'idle', 'corner', 'top']) {
  if (name === 'all orbs' && 'randomidlecornertop'.includes(who)) continue;
  const a = Array.from({ length: RUNS }, () => play(who, mode, pool));
  console.log(mode.padEnd(7), who.padEnd(9), name.padEnd(8), 'secs', thirds(a, 't').padEnd(17), 'score', thirds(a, 'score').padEnd(22), 'orbs', thirds(a, 'taken').padEnd(13), 'pops', thirds(a, 'kills').padEnd(14), 'coins', thirds(a, 'coins'));
  if (mode === 'medium' && ['beginner', 'average', 'good'].includes(who)) for (const g of a) { const kinds = g.wave.kind.split('+'); if (g.over) for (const k of kinds) deaths[k] = (deaths[k] || 0) + 1 / kinds.length; for (const m of g.past) for (const k of m.split('+')) lived[k] = (lived[k] || 0) + 1 / m.split('+').length; }
}
const sum = Object.values(deaths).reduce((a, b) => a + b, 0);
if (sum) { console.log('\nmedium, per wave kind: share of deaths, and deaths for each wave of it met'); for (const k in lived) console.log(k.padEnd(7), (Math.round((deaths[k] || 0) / sum * 100) + '%').padStart(4), ((deaths[k] || 0) / lived[k]).toFixed(2).padStart(7)); }

/* Every character: how long an average player lives with it, and how often the trick works in a run. */
console.log('\ncharacters, average player, medium'); for (const pal of [null, ...PKEYS]) { const a = Array.from({ length: RUNS * 2 }, () => play('average', 'medium', KEYS, 300, pal)); console.log(String(pal || 'nobody').padEnd(7), 'secs', thirds(a, 't').padEnd(17), 'score', thirds(a, 'score').padEnd(22), 'coins', thirds(a, 'coins').padEnd(14), 'tricks', thirds(a.map(g => ({ n: g.tricks || 0 })), 'n')); }
/* The practice: a player who moves finishes it, one who does nothing is never thrown out. */
for (const lazy of [0, 1]) { const g = new Drift(W, H, { lesson: true }); let done = 0, oops = 0; for (let i = 0; i < 60 * 90 && !done; i++) { const L = g.les; if (!lazy) { if (L.spot) g.move(clamp(L.spot.x - g.p.x, -5, 5), clamp(L.spot.y - g.p.y, -5, 5)); else if (L.n > 1 && g.stars[0]) g.move(clamp(g.stars[0].x - g.p.x, -5, 5), clamp(g.stars[0].y - g.p.y, -5, 5)); else if (L.n === 1 || L.n === 4) { const d = g.darts.find(d => Math.hypot(d.x - g.p.x, d.y - g.p.y) < 140); if (d) { const q = (g.p.x - d.x) * d.vy - (g.p.y - d.y) * d.vx >= 0 ? 3 : -3; g.move(q * d.vy / d.s, -q * d.vx / d.s); } } else if (g.orbs[0]) g.move(clamp(g.orbs[0].x - g.p.x, -5, 5), clamp(g.orbs[0].y - g.p.y, -5, 5)); } g.step(1 / 60); for (const e of g.ev) { if (e.k === 'ready') done = g.t; if (e.k === 'oops') oops++; } g.ev.length = 0; } console.log('practice', lazy ? 'without moving:' : 'played:', done ? 'finished in ' + done.toFixed(0) + ' s' : 'still at lesson ' + g.les.n, 'hits', oops, 'over', g.over); }

/* Every orb alone and with each other one, held for 60 s on two screen sizes: its events come, nothing throws, no number breaks. */
let bad = 0; const made = {};
for (const a of KEYS) for (const b of KEYS) for (const [w, h] of [[412, 892], [320, 568]]) {
  const g = new Drift(w, h, { mode: 'hard', pool: KEYS, pal: PKEYS[(KEYS.indexOf(a) + KEYS.indexOf(b)) % PKEYS.length] }), act = PLAYERS.average(), saw = {}; let next = 0;
  try {
    for (let i = 0; i < 3600; i++) {
      if ((next -= 1 / 60) <= 0) { next = 10; for (const k of [a, b]) g.take({ k, x: 100, y: 200 }); }
      act(g); if (g.by) { g.over = false; g.by = null; } g.step(1 / 60);
      for (const e of g.ev) { saw[e.k + (e.orb || '')] = 1; if (e.k === 'pop') { made[e.how] = (made[e.how] || 0) + 1; if (!e.how) throw Error('pop without how'); } if ([e.x, e.y].some(v => v !== undefined && !isFinite(v))) throw Error('bad event ' + JSON.stringify(e)); } g.ev.length = 0;
      if (![g.score, g.p.x, ...g.darts.flatMap(d => [d.x, d.y, d.a]), ...g.walls.flatMap(d => [d.y, d.gap, d.gw])].every(isFinite)) throw Error('a number broke');
    }
    for (const k of [a, b]) if (!saw['orb' + k] || (ORBS[k].d && !saw['orbEnd' + k])) throw Error('missing event of ' + k);
  } catch (e) { bad++; console.log('FAIL', a, b, w, e.message); }
}
for (const k of ['giant', 'ice', 'gold', 'reverse', 'mirror', 'ribbon', 'blast', 'storm', 'hole', 'beat', 'beam']) if (!made[k]) { bad++; console.log('FAIL', k, 'never destroyed anything'); }
console.log('\npairs:', KEYS.length ** 2 * 2, 'runs,', bad, 'failed. pops', JSON.stringify(made));
