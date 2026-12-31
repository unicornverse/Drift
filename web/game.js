"use strict";
/* Drift, the rules. Danger comes in waves, each with one clear character, then a breath in which two boosts are offered.
   The world always comes towards you (road). You are a dot made of something: a ring round you fills by itself, and a double tap lets your element loose. Coins buy characters and make them stronger. No drawing here. */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
/* The boosts (called orbs in the code). d: seconds. add: seconds more for each of the five steps you can buy. more: what gets stronger at the third and at the fifth step. need: how many you took in your life before it joins the game. safe: nothing can hurt you while it lasts. */
const ORBS = {
  rush: { name: 'Rush', say: 'Smash through everything', d: 4.5, add: 0.5, more: ['Smashes wider', 'Even wider'], need: 0, safe: 1 },
  boomer: { name: 'Boomerang', say: 'It always comes back to you', d: 8, add: 1, more: ['Flies further', 'Two at once'], need: 0 },
  big: { name: 'Big', say: 'Knock them all over', d: 6.5, add: 0.5, more: ['Bigger', 'Giant'], need: 0, safe: 1 },
  fly: { name: 'Fly', say: 'Up and away, grab the coins', d: 6, add: 0.5, more: ['Two coin roads', 'Coins fly to you'], need: 6, safe: 1 },
  gun: { name: 'Shots', say: 'You shoot back', d: 8, add: 1, more: ['Two at once', 'Four at once'], need: 10 },
  bolt: { name: 'Bolt', say: 'Lightning strikes for you', d: 8, add: 1, more: ['Strikes four', 'Strikes five'], need: 14 },
  decoy: { name: 'Decoy', say: 'They chase your double', d: 8, add: 1, more: ['Blast at the end', 'Big blast'], need: 22 },
  swing: { name: 'Swing', say: 'Swing the ball, smash them', d: 8, add: 1, more: ['Bigger ball', 'Giant ball'], need: 32 },
  bombs: { name: 'Bombs', say: 'You drop them behind you', d: 8, add: 1, more: ['Bigger blasts', 'Huge blasts'], need: 44 },
  hole: { name: 'Hole', say: 'It swallows them all', d: 6, add: 0.5, more: ['Pulls further', 'Even further'], need: 57 },
  wind: { name: 'Wind', say: 'Move fast, blow them away', d: 8, add: 1, more: ['Blows further', 'Even further'], need: 71 },
  crowd: { name: 'Crowd', say: 'Little ones fight for you', d: 8, add: 1, more: ['Eight of you', 'Ten of you'], need: 86 },
  beam: { name: 'Beam', say: 'Sweep them all away', d: 6.2, add: 0.5, more: ['Wider', 'Very wide'], need: 102 },
  works: { name: 'Fireworks', say: 'Touch one, they all go off', d: 6.5, add: 0.5, more: ['Bigger bursts', 'Huge bursts'], need: 118, safe: 1 },
};
/* The five steps of a boost: what they cost, how long it lasts with n of them, and how strong it is then (0, 1 from the third, 2 at the fifth). */
const LVCOST = [80, 160, 300, 500, 800], lastsFor = (k, n = 0) => ORBS[k].d + ORBS[k].add * n, strongAt = n => n >= 5 ? 2 : n >= 3 ? 1 : 0;
/* the middle of the road, or of the small stage of a preview */ const mid_ = g => g.box ? (g.box.x0 + g.box.x1) / 2 : g.W / 2;
/* Characters: what you are made of. One rule for all: the ring is full, you double tap, your power works, and while it works nothing can hurt you. say: what the double tap does. 'dot' is where everyone starts. */
const PALS = {
  dot: { name: 'Dot', say: 'A line cuts them in half', cost: 0 },
  fire: { name: 'Fire', say: 'You burn all you touch', cost: 100 },
  water: { name: 'Water', say: 'A big wave rolls up the road', cost: 300 },
  ice: { name: 'Ice', say: 'Cold light freezes them', cost: 500 },
  stone: { name: 'Stone', say: 'You throw lava at them', cost: 700 },
  slime: { name: 'Slime', say: 'You grab and swallow them', cost: 900 },
  gilt: { name: 'Gold', say: 'They turn to gold, then coins', cost: 1400 },
  iron: { name: 'Iron', say: 'You pull them in and shoot them', cost: 2000 },
  mercury: { name: 'Mercury', say: 'Your other half hunts them', cost: 4200 },
  diamond: { name: 'Diamond', say: 'You shine a rainbow at them', cost: 5000 },
};
const PKEYS = Object.keys(PALS);
/* The powers. time: seconds it works, from the steps of Lasts. reach: how far, from the steps of Power. start: at the double tap. run: every moment while it works. end: what is left when it ends.
   One idea each, the same at every step: more steps reach further and last longer. While any power works nothing can hurt you. What they look like is in magic.js. */
const POWERS = {
  /* a line jumps from one to the next and cuts them in half */
  dot: { time: l => 0.95 + 0.15 * l, reach: b => 175 + 26 * b,
    start(g, R) { g.blow(g.p.x, g.p.y, 64, 'pal', 6, true); const n = 5 + Math.round(1.8 * g.up[0]), left = g.around(R), at = { x: g.p.x, y: g.p.y }, go = []; while (go.length < n && left.length) { let b = 0, m = 1e9; left.forEach((o, i) => { const D = Math.hypot(o.x - at.x, o.y - at.y); if (D < m) { m = D; b = i; } }); const o = left.splice(b, 1)[0]; go.push(o); at.x = o.x; at.y = o.y; } g.slash = { P: [[g.p.x, g.p.y]], go, t: 0, next: 0 }; g.bars(R * 0.6); },
    run(g, dt) { const q = g.slash; if (!q) return; q.next -= dt; while (q.next <= 0 && q.go.length) { const o = q.go.shift(); if (o.gone) continue; q.next += 0.05; q.P.push([o.x, o.y]); q.t = 0; g.kill(o, 'pal', 7); } } },
  /* a burning path behind you */
  fire: { time: l => 2.6 + 0.4 * l, reach: b => 24 + 4 * b,
    run(g) { const l = g.flames[g.flames.length - 1]; if (!l || g.t - l.t > 0.03) g.flames.push({ x: g.p.x, y: g.p.y, t: g.t, r: g.reach }); } },
  /* waves come up from below and take all with them */
  water: { time: l => 1.05 + 0.5 * l, reach: b => 145 + 32 * b,
    start(g) { g.nextCrest = 0; },
    run(g, dt) { if ((g.nextCrest -= dt) > 0) return; g.nextCrest = 1; const y = g.demo ? g.p.y + 170 : g.H + 30; g.crests.push({ x: g.p.x, y, y0: y, w: g.reach, t: 0 }); } },
  /* all near you freezes, and breaks at the end */
  ice: { time: l => 1.6 + 0.3 * l, reach: b => 135 + 18 * b,
    run(g) { for (const d of g.darts) if (!d.gone && d.in && !d.stun && g.near_(d, g.reach)) d.stun = g.act; g.sweep(g.reach, 0.7); },
    end(g) { for (const d of g.darts) if (d.stun > 0 && !d.gone) g.kill(d, 'pal', 7); } },
  /* lumps of lava fly to the nearest and burst */
  stone: { time: l => 0.85 + 0.35 * l, reach: b => 200 + 26 * b,
    start(g) { g.lavaT = 0; g.blow(g.p.x, g.p.y, 74, 'pal', 6, true); g.bars(g.reach * 0.55); },
    run(g, dt) { if ((g.lavaT -= dt) > 0) return; g.lavaT = 0.62; const L = g.around(g.reach).filter(o => !o.aimed).slice(0, 3 + g.up[0]); L.forEach((o, i) => { o.aimed = true; g.lava.push({ x0: g.p.x, y0: g.p.y, x: o.x, y: o.y, o, t: -0.05 * i, T: 0.4, R: 46 + 4 * g.up[0], s: i % 2 ? 1 : -1 }); }); } },
  /* a tongue pulls them in, one after the other */
  slime: { time: l => 1.9 + 0.35 * l, reach: b => 135 + 16 * b,
    run(g) { let n = 0; for (const d of g.darts) if (d.lick) n++; const most = 2 + Math.floor(g.up[0] / 2); if (n < most) for (const d of g.around(g.reach, true)) { if (d.lick || d.kind === 'king') continue; d.lick = { t: 0, x: d.x, y: d.y }; if (++n >= most) break; } g.sweep(g.reach * 0.6, 0.8); },
    end(g) { for (const d of g.darts) if (d.lick && !d.gone) g.kill(d, 'pal', 7); } },
  /* they turn to gold and stand still for a blink, then they are coins */
  gilt: { time: l => 2.4 + 0.4 * l, reach: b => 110 + 15 * b,
    run(g, dt) { for (const d of g.darts) { if (d.gone) continue; if (d.gold > 0) { if ((d.gold -= dt) <= 0) g.kill(d, 'pal', 6); } else if (g.near_(d, g.reach)) { if (d.kind === 'king') g.smack(d, 'pal'); else { d.gold = 0.34; d.stun = 9; } } } g.sweep(g.reach, 0.7); },
    end(g) { for (const d of g.darts) if (d.gold > 0 && !d.gone) g.kill(d, 'pal', 6); } },
  /* it pulls them to you, they turn round you, and it shoots them away */
  iron: { time: l => 2.4 + 0.4 * l, reach: b => 130 + 17 * b,
    start(g) { g.holdT = 0; },
    run(g, dt) { let n = 0; for (const d of g.darts) if (d.stuck) n++; for (const d of g.darts) if (!d.gone && d.in && !d.stuck && d.kind !== 'king' && n < 12 && g.near_(d, g.reach)) { d.stuck = { a: Math.atan2(d.y - g.p.y, d.x - g.p.x), R: Math.hypot(d.x - g.p.x, d.y - g.p.y) }; n++; } g.holdT = n ? g.holdT + dt : 0; if (g.holdT > 0.95) { g.holdT = 0; g.release(); } g.sweep(g.reach * 0.7, 0.7); },
    end(g) { g.release(); } },
  /* your other half flies to the nearest one, and the next. What gets between you two is crushed */
  mercury: { time: l => 2.8 + 0.5 * l, reach: b => 175 + 22 * b,
    start(g) { g.half = { x: g.p.x, y: g.p.y, a: 0 }; },
    run(g, dt) { const { p } = g, h = g.half, t = g.around(g.reach)[0]; h.a += dt * 4; const x = t ? t.x : p.x + Math.cos(h.a) * 58, y = t ? t.y : p.y + Math.sin(h.a) * 58, dx = x - h.x, dy = y - h.y, D = Math.hypot(dx, dy) || 1, v = Math.min(D, (t ? 900 : 420) * dt); h.x = clamp(h.x + dx / D * v, 12, g.W - 12); h.y = clamp(h.y + dy / D * v, 12, g.H - 12);
      const ux = h.x - p.x, uy = h.y - p.y, L = ux * ux + uy * uy || 1, line = (o, r) => { const u = clamp(((o.x - p.x) * ux + (o.y - p.y) * uy) / L, 0, 1); return Math.hypot(o.x - p.x - ux * u, o.y - p.y - uy * u) < r; }, wide = 11 + g.up[0]; for (const d of g.darts) if (!d.gone && (line(d, wide + d.r) || Math.hypot(d.x - h.x, d.y - h.y) < 22 + d.r)) g.kill(d, 'pal', 7); for (const b of g.booms) if (!b.gone && !b.done && (line(b, 26) || Math.hypot(b.x - h.x, b.y - h.y) < 40)) g.kill(b, 'pal', 10); for (const w of g.walls) if (!w.gone && Math.min(Math.abs(w.y - h.y), Math.abs(w.y - p.y)) < 40) g.kill(w, 'pal', 5); } },
  /* a fan of light in front of you, it swings from side to side */
  diamond: { time: l => 2.2 + 0.4 * l, reach: b => 260 + 48 * b,
    start(g) { g.ray = -Math.PI / 2; g.fan = 0.42 + 0.07 * g.up[0]; },
    run(g) { const { p } = g, R = g.reach; g.ray = -Math.PI / 2 + 0.42 * Math.sin((g.actFull - g.act) * 3.1); const lit = (o, r) => { const D = Math.hypot(o.x - p.x, o.y - p.y); if (D > R + r) return false; let a = Math.atan2(o.y - p.y, o.x - p.x) - g.ray; a -= Math.round(a / 6.283185307) * 6.283185307; return Math.abs(a) < g.fan + r / Math.max(D, 20); }; for (const d of g.darts) if (!d.gone && d.in && lit(d, d.r)) g.kill(d, 'pal', 7); for (const b of g.booms) if (!b.gone && !b.done && lit(b, 16)) g.kill(b, 'pal', 10); for (const w of g.walls) if (!w.gone && w.y < p.y + 20 && p.y - w.y < R * 0.8) g.kill(w, 'pal', 5); } },
};
/* Three bars for every character, five steps each. big: how far the power reaches. long: how long it works. soon: seconds until the ring is full. */
const UPS = [{ k: 'big', name: 'Power' }, { k: 'long', name: 'Lasts' }, { k: 'soon', name: 'Ready' }], UPCOST = [60, 120, 220, 380, 600], SOON = [12, 10.5, 9, 8, 7, 6];
/* 0 to 3: how grown a character looks, from the steps bought (15 is the Max form). */
const formOf = u => { const n = (u || []).reduce((a, b) => a + b, 0); return n >= 15 ? 3 : n >= 10 ? 2 : n >= 5 ? 1 : 0; };
/* The two helpers you find in the middle of a run. */
const TOOLS = { magnet: { name: 'Magnet', d: 8 }, shield: { name: 'Shield' } };
/* Everything you could buy in older versions and that is gone, and what it cost: whoever has one gets the coins back. MAGS: the magnet levels of 2.0. */
const GONE = { wood: 1100, steam: 2800, happy: 1700, angry: 2400, sad: 3200, scared: 3600,  tug: 40, chip: 160, nut: 250, trey: 300, bub: 370, hoot: 700, penny: 800, dawn: 1000, zip: 100, lull: 300, kit: 700, nib: 1400, tank: 2200, puff: 3200, wisp: 4400, mix: 6000, storm: 600, tiny: 1500, beat: 2800, hole: 4500, space: 6500 }, MAGS = [0, 200, 700, 1700, 3500];
/* POINTS: every score is multiplied by this. HUNTS: the kinds that come after you. */
const BEAM = 0.4, WIND = 0.2; /* seconds: how long Beam gathers, how long you crouch before Rush throws you forward */
const POINTS = 20, HUNTS = { chase: 1, pounce: 1, pack: 1, king: 1 };
/* The practice: what is asked, and how many times. */
const LESSONS = [{ say: 'Drag to move', sub: 'Go to the ring', of: 2 }, { say: 'Dodge black', sub: 'One hit ends a run', of: 2 }, { say: 'Trick them', sub: 'Slip away, and they crash', of: 1 }, { say: 'Grab coins', sub: 'They make you stronger', of: 3 }, { say: 'Double tap', sub: 'When the ring is full', of: 1 }, { say: 'Take a boost', sub: 'Pick the one you like', of: 1 }];
/* The chapters of a run (lvl is their number). Each has a name, and their order is mixed anew in every run (order). A new player meets them in the written order. In every fourth one the third wave is the king.
   A run is a row of levels: three waves each, then a rest. say: what is new. plan: the formations of each wave (FORMS), the last one is its finale. 'a|b': one of them. After the last level comes one of TWISTS, and every fourth level the king. */
const LEVELS = [
  { name: 'Arrows', say: 'Find the gap', waves: ['rain', 'walls', 'rain'], plan: [['snake|cup', 'vee', 'cup|stairs'], ['slalom', 'pipe|slalom'], ['stairs|vee', 'comb', 'clock|vee']] },
  { name: 'Hunters', say: 'They chase you', waves: ['chase', 'walls', 'chase+rain'], plan: [['trail', 'scissors', 'trail'], ['pipe', 'slalom'], ['snake|vee', 'scissors', 'cup|comb', 'arrow|scissors']] },
  { name: 'Boom', say: 'Get out of the rings', waves: ['blasts', 'chase', 'blasts+rain'], plan: [['steps', 'eye', 'steps'], ['trail', 'scissors', 'arrow'], ['steps', 'snake|stairs', 'eye']] },
  { name: 'Jumpers', say: 'They aim, then leap', waves: ['pounce', 'chase+walls', 'pounce+rain'], plan: [['beat', 'flank', 'beat'], 0, 0] },
  { name: 'The pack', say: 'Break out of the circle', waves: ['pack', 'blasts+chase', 'pack+rain'], plan: [['circle', 'circle', 'circle|jaws'], ['steps', 'scissors', 'eye', 'steps'], ['cup|stairs', 'circle', 'braid', 'jaws']] },
  { name: 'The deep', say: 'It is behind you', waves: ['maw', 'sides', 'maw+rain'], plan: [0, ['zip', 'shutter', 'zip'], 0] },
  { name: 'Both sides', say: 'They cross the road', waves: ['sides+chase', 'ring', 'pounce+sides'], plan: [['zip', 'scissors', 'shutter', 'zip'], ['rings', 'rings'], ['shutter', 'beat', 'zip', 'flank']] },
  { name: 'Crossfire', say: 'Keep moving', waves: ['cross', 'fan+chase', 'cross+chase'], plan: [['lattice', 'corners', 'lattice'], ['fans', 'scissors', 'corners', 'fans'], 0] },
];
/* The first chapter of a new player: a crash to see at once, a boost after eight seconds, and no coins among shadows. */
const YOURS = 185; // two shadows crash only this close to you
const FIRST = { name: 'Hunters', say: 'Trick them into each other', waves: ['chase', 'walls', 'chase+rain'], plan: [['duo', 'duo'], ['slalom'], ['snake|cup', 'scissors', 'vee|cup']] };
/* What the levels after the last one are like: each has one idea you can feel, and none comes twice before the others have come. pause: how long a breath is. gap: added to the openings. gold: more coins. */
const TWISTS = [
  { name: 'Double trouble', say: 'Two at a time' },
  { name: 'Gold rain', say: 'Take all you can', gold: 1, waves: ['rain+chase', 'walls', 'rain+blasts'] },
  { name: 'Jump jump', say: 'Only jumpers', waves: ['pounce', 'pounce+blasts', 'pounce+rain'] },
  { name: 'No rest', say: 'Breathe later', pause: 0.9 },
  { name: 'Narrow', say: 'Small gates, big gold', gap: -14, gold: 1, waves: ['walls', 'walls+chase', 'walls'] },
  { name: 'The deep again', say: 'It is back', waves: ['maw+rain', 'chase+sides', 'maw+blasts'] },
];
/* Pairs that would not be fair together. */
const NEVER = ['walls+ring', 'fan+ring', 'maw+ring', 'maw+walls', 'maw+pounce', 'maw+pack', 'maw+sides', 'maw+cross', 'pack+ring', 'pounce+pack', 'walls+blasts', 'walls+sides', 'walls+cross', 'walls+fan', 'walls+pack', 'ring+blasts', 'ring+sides', 'ring+cross', 'cross+sides', 'cross+fan'].map(m => m.split('+'));
/* Formations: authored figures with one clear shape, and always a way through. g: the run, h: how hot, at(t, f): do f after t seconds. Each gives back after how many seconds the next one may begin. Coins lie on the brave line: closer to danger than you would have to go. need: the least heat for it. */
/* room: how far apart the pieces of a figure are. While it is gentle you can slip through anywhere, later only where it is meant. */
const HALF = Math.PI / 2, room = (h, far, near, hot = 1.7) => far + (near - far) * clamp(h / hot, 0, 1), FORMS = {
  /* An arrow that points at you. Step aside. Coins fly beside its wings. */
  vee(g, h, at) { const n = clamp(Math.round(2 + 1.2 * h), 2, 5), w = room(h, 58, 29), x = clamp(g.p.x + g.rnd(-20, 20), 50, g.W - 50), v = g.speed(h), d = w * 0.7 / v; for (let i = 0; i <= n; i++) at(i * d, () => { for (const q of i ? [-1, 1] : [0]) g.fall(x + q * i * w, v); }); const q = x < g.W / 2 ? 1 : -1; for (let i = 0; i < 4; i++) at((n - 1) * d + i * 0.1, () => g.gold(x + q * (n * w + 26), v)); return n * d + 1; },
  /* A funnel: its arms come first and close to one opening. The coins go through it. */
  cup(g, h, at) { const v = g.speed(h), w = room(h, 60, 30), hole = clamp(46 - 5 * h, 32, 48) + g.M.gap * 0.4, x = clamp(g.p.x + g.rnd(-70, 70), 90, g.W - 90), n = Math.round(180 / w), d = w * 0.75 / v; for (let i = n; i >= 0; i--) at((n - i) * d, () => { for (const q of [-1, 1]) g.fall(x + q * (hole + i * w), v); }); for (let i = 0; i < 5; i++) at(Math.max(0, n * d - 0.25) + i * 0.1, () => g.gold(x + (hole - 24) * (i % 2 ? 1 : -1) * 0.6, v)); return n * d + 1.05; },
  /* A line that runs down across the whole road like stairs, with one door in it. */
  stairs(g, h, at) { const v = g.speed(h), w = room(h, 64, 40), s = g.one([-1, 1]), n = Math.ceil(g.W / w), door = clamp(1 + Math.floor(g.rnd(0, n - 2)), 1, n - 2), wide = 2, d = clamp(w * 0.38 / v, 0.06, 0.16), one = (t0, s, door) => { for (let i = 0; i <= n; i++) at(t0 + i * d, () => { const x = s > 0 ? i * w : g.W - i * w; if (i >= door && i <= door + wide - 1) { if (i === door) for (let j = 0; j < 3; j++) g.gold(x + s * (wide > 1 ? w / 2 : 0), v, j * 26); } else g.fall(x, v); }); }; one(0, s, door); if (h > 0.9) { one(n * d + 0.85, -s, clamp(n - door + (h > 1.8 ? g.one([-2, 0, 2]) : 0), 1, n - 2)); return n * d * 2 + 1.65; } return n * d + 0.95; },
  /* Rows with gaps, and every row stands in the gaps of the one before. The coins weave through. */
  comb(g, h, at) { const v = g.speed(h) * 0.92, gap = clamp(112 - 16 * h, 74, 114), n = clamp(Math.round(2 + h), 2, 5), d = clamp(0.66 - 0.05 * h, 0.5, 0.66), x0 = g.p.x % gap; for (let j = 0; j < n; j++) at(j * d, () => { for (let x = x0 + (j % 2 ? gap / 2 : 0) - gap; x < g.W + 10; x += gap) if (x > -10) g.fall(x, v); g.gold(clamp(x0 + Math.round((g.p.x - x0) / gap) * gap + (j % 2 ? 0 : gap / 2), 14, g.W - 14), v); }); return n * d + 0.7; },
  /* A chain that winds down the road. Coins lie in its bends. */
  snake(g, h, at) { const v = g.speed(h) * 0.96, n = Math.round(room(h, 8, 18)), A = g.W * 0.2, x = clamp(g.p.x, A + 30, g.W - A - 30), s = g.one([-1, 1]), d = 1.4 / n; for (let i = 0; i < n; i++) at(i * d, () => { const u = Math.sin(i / n * 12.566) * s; g.fall(x + A * u, v); if (Math.abs(u) > 0.8) g.gold(x + A * u * 0.12, v); }); return n * d + 0.6; },
  /* Two chains that cross again and again. The eyes between them are full of coins. */
  braid(g, h, at) { const v = g.speed(h) * 0.94, n = Math.round(room(h, 10, 21)), A = g.W * 0.24, x = g.W / 2 + g.rnd(-30, 30), d = 1.7 / n; for (let i = 0; i < n; i++) at(i * d, () => { const u = Math.sin(i / n * 9.425); if (Math.abs(u) > 0.18) for (const q of [-1, 1]) g.fall(x + A * u * q, v); if (Math.abs(u) > 0.9) g.gold(x, v); }); return n * d + 0.6; },
  /* They come one after the other round the clock, each where you are now. Walk against the hand. */
  clock(g, h, at) { const n = clamp(Math.round(6 + 3.4 * h), 6, 16), d = room(h, 0.3, 0.14, 2.4), s = g.one([-1, 1]), v = g.speed(h) * 0.98; for (let i = 0; i < n; i++) at(i * d, () => { const a = -HALF + s * (i / (n - 1) - 0.5) * 3.3, [x, y] = g.rim(a); g.dart(x, y, a + Math.PI, v, 6.5, { form: 1 }); }); return n * d + 0.8; },
  /* Both upper corners send a spread. The rays make a lattice with calm places in it. */
  corners(g, h, at) { const n = h > 1.8 ? 6 : 5, v = g.speed(h) * 0.9, one = o => { for (const q of [0, 1]) for (let i = 0; i < n; i++) { const a = 0.2 + (i + o) / n * 1.3; g.dart(q ? g.W + 12 : -12, -12, q ? Math.PI - a : a, v, 6.5, { form: 1 }); } g.ev.push({ k: 'fan' }); }; one(0.2); at(0.8, () => one(0.7)); if (h > 1.2) at(1.6, () => one(0.2)); return h > 1.2 ? 2.7 : 1.9; },
  /* Gates left and right in turn. The coins hug the inner posts. */
  slalom(g, h, at) { const n = clamp(Math.round(3.2 + h), 3, 6), gw = g.gate(h), side = g.W * clamp(0.15 + 0.06 * h, 0.13, 0.29); let s = g.p.x < g.W / 2 ? 1 : -1, t = 0; const d = clamp(1.8 - 0.4 * h, 0.98, 1.9); for (let i = 0; i < n; i++) { const q = s; at(t, () => { const x = g.gateAt(g.W / 2 + q * side, gw); g.pathGold(x - q * (gw / 2 - 24)); }); s = -s; t += d; } return t + 0.5; },
  /* A winding pipe: many gates close together, each a little beside the last. */
  pipe(g, h, at) { const n = clamp(Math.round(5 + 1.5 * h), 5, 9), gw = g.gate(h) + 10; let x = g.p.x, w = g.rnd(0, 6); const d = 0.42; for (let i = 0; i < n; i++) at(0.2 + i * d, () => { x = g.gateAt(x + Math.sin(w + i * 0.9) * clamp(34 + 10 * h, 34, 62), gw); if (i % 2) g.pathGold(x); }); return n * d + 0.9; },
  /* Two hunters from both sides at once. Slip through between them and they crash. */
  scissors(g, h, at) { const n = h > 1.4 ? 2 : 1, y = clamp(g.p.y - 330, 60, g.H * 0.4); for (let i = 0; i < n; i++) at(i * 0.9, () => { for (const q of [0, 1]) g.hunt('chase', q ? g.W + 12 : -12, y + i * 70, { pair: 1 }); }); return 1.7 + n * 0.75; },
  /* The same, slow. easy: they aim at a place ahead of you, so they crash even if you do nothing. */
  duo(g, h, at) { g.duo(g.first_ && !g.duos); g.duos++; g.hush = 5; return 2.2; },
  /* They come down one behind the other. */
  trail(g, h, at) { const n = clamp(Math.round(2 + 0.8 * h), 2, 4), x = clamp(g.p.x + g.one([-1, 1]) * 90, 30, g.W - 30); const d = room(h, 1.35, 0.42); for (let i = 0; i < n; i++) at(i * d, () => g.hunt('chase', x, -14)); return 1.6 + n * d; },
  /* Three to five hunters as an arrow. */
  arrow(g, h, at) { const n = h > 1.9 ? 2 : 1, x = g.W / 2, d = room(h, 0.45, 0.18, 2); for (let i = 0; i <= n; i++) at(i * d, () => { for (const q of i ? [-1, 1] : [0]) g.hunt('chase', x + q * i * 78, -14); }); return 2.4 + 0.3 * n; },
  /* Blasts like footsteps that walk over you in a straight line. */
  steps(g, h, at) { const n = clamp(Math.round(3 + h), 3, 7), a = g.one([0, 0.5, -0.5, 1.2, -1.2]), s = g.one([-1, 1]), d = room(h, 0.5, 0.22, 3); for (let i = 0; i < n; i++) at(i * d, () => { const u = (i - (n - 1) / 2) * 92 * s; g.mine(g.p.x + Math.cos(a) * u, g.p.y + Math.sin(a) * u, room(h, 46, 56, 2), h); }); return n * d + 1.15; },
  /* A flower of blasts with a safe middle, and that is where the coins are. */
  eye(g, h) { const x = clamp(g.p.x, 130, g.W - 130), y = clamp(g.p.y, 230, g.H - 170), R = 126, a = g.rnd(0, 1), n = h > 1.8 ? 7 : 5; for (let i = 0; i < n; i++) g.mine(x + Math.cos(a + i / n * 6.2832) * R, y + Math.sin(a + i / n * 6.2832) * R, room(h, 46, 58, 2.4), h, 1); for (let i = 0; i < 5; i++) { const s = { x: x + Math.cos(i * 1.2566) * 21, y: y + Math.sin(i * 1.2566) * 21 - g.fuse(h) * g.vy * 0.5, t: 0, row: -1, ride: g.vy * 0.5 }; g.stars.push(s); } return 2.2; },
  /* One half of the road blows up, then the other. */
  halves(g, h, at) { const s = g.p.x < g.W / 2 ? 0 : 1, one = q => { for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) g.mine(g.W * (q * 0.5 + 0.12 + i * 0.25), g.H * (0.36 + j * 0.165), 60, h, 2); }; one(s); at(clamp(1.6 - 0.1 * h, 1.25, 1.6), () => one(1 - s)); return 3.2; },
  /* Jumpers all round you, and they jump one after the other, like a drum. */
  beat(g, h) { const n = clamp(Math.round(2 + 0.7 * h), 2, 4), a = g.rnd(-0.4, 0.4); for (let i = 0; i < n; i++) { const [x, y] = g.rim(-HALF + a + (i - (n - 1) / 2) * 1.15); g.hunt('pounce', x, y, { more: i * 0.42 }); } return 2.6 + n * 0.42; },
  /* Two jumpers from both sides, together. */
  flank(g, h) { for (const q of [0, 1]) g.hunt('pounce', q ? g.W + 12 : -12, clamp(g.p.y - 60, 80, g.H * 0.62)); if (h > 1.4) g.hunt('pounce', g.p.x, -14, { more: 0.5 }); return 3; },
  circle(g, h) { g.spawn('pack'); return clamp(3.6 - 0.4 * h, 2.6, 3.6); },
  /* Two packs from both sides: between them is the place to be, and then not any more. */
  jaws(g, h) { const n = h > 2.6 ? 4 : 3; for (const q of [0, 1]) g.swarm(q ? g.W + 12 : -12, g.H * 0.22, n); return 3.8; },
  /* Lanes from left and right in turn, from top to bottom, like a zip. */
  zip(g, h, at) { const v = g.speed(h) * 0.95, gap = clamp(86 - 6 * h, 68, 86), n = Math.floor((g.H - 130) / gap), d = clamp(0.17 - 0.015 * h, 0.12, 0.17), s = g.one([0, 1]), o = g.rnd(0, gap / 2); for (let i = 0; i < n; i++) at(i * d, () => { const q = (i + s) % 2; for (let j = 0; j < 2; j++) g.dart(q ? g.W + 12 + j * 34 : -12 - j * 34, 84 + o + i * gap, q ? Math.PI : 0, v, 6.5, { form: 1 }); }); return n * d + 1; },
  /* A row of them sweeps across like a shutter, with one opening. Then one from the other side. */
  shutter(g, h, at) { const v = g.speed(h) * 0.74, one = q => { const door = clamp(g.p.y + g.rnd(-150, 150), 170, g.H - 110), half = clamp(76 - 7 * h, 50, 78) + g.M.gap * 0.4; for (let y = 70; y < g.H; y += 42) if (Math.abs(y - door) > half) g.dart(q ? g.W + 12 : -12, y, q ? Math.PI : 0, v, 6.5, { form: 1, wall: 1 }); for (let i = 0; i < 4; i++) g.stars.push({ x: q ? g.W + 12 + i * 24 : -12 - i * 24, y: door + (half - 26) * (i % 2 ? 1 : -1), t: 0, row: -1, ride: 0, side: q ? -v : v }); g.ev.push({ k: 'fan' }); }, s = g.p.x < g.W / 2 ? 1 : 0; one(s); at(1.5, () => one(1 - s)); return 3.1; },
  rings(g, h, at) { const n = h > 1.5 ? 3 : 2, d = clamp(1.9 - 0.2 * h, 1.4, 1.9); for (let i = 0; i < n; i++) at(i * d, () => g.spawn('ring')); return n * d + 1; },
  /* Straight lanes down and across at the same time. Stand in a square. */
  lattice(g, h, at) { const v = g.speed(h) * 0.88, gap = clamp(108 - 8 * h, 84, 108), n = clamp(Math.round(2 + 0.6 * h), 2, 4); for (let j = 0; j < n; j++) at(j * 0.85, () => { const o = (j % 2) * gap / 2, x0 = g.p.x % gap; for (let x = x0 + o - gap; x < g.W; x += gap) if (x > 0) g.fall(x, v); const q = j % 2; for (let y = 90 + o; y < g.H * 0.95; y += gap * 1.25) g.dart(q ? g.W + 12 : -12, y, q ? Math.PI : 0, v, 6.5, { form: 1 }); }); return n * 0.85 + 1; },
  fans(g, h, at) { const n = h > 1.2 ? 3 : 2; for (let i = 0; i < n; i++) at(i * 0.75, () => g.spawn('fan')); return n * 0.75 + 0.9; },
};
/* The figures of each place are made for its toy: the thing that kills you there, and shadows too, if you bring them to it. toy: what it is. figs: the figures. event: the great moment, in the middle of every second level. hot: added to the heat, so that every place is a step harder. */
const WORLD = {
  sea: { toy: 'whirl', figs: ['mill', 'swell', 'twins', 'school'], event: 'tide', hot: 0.12 },
  storm: { toy: 'bolt', figs: ['volley', 'rods', 'cage', 'march'], event: 'dark', hot: 0.3 },
  lava: { toy: 'crack', figs: ['seams', 'delta', 'grate', 'vents'], event: 'split', hot: 0 },
  space: { toy: 'planet', figs: ['sling', 'arcs', 'belt', 'eight'], event: 'comet', hot: 0.6 },
  /* These three have their rules at the end of this file (LANDS). */
  frost: { toy: 'ball', figs: ['alley', 'skate', 'pins', 'hail'], event: 'slide', hot: 0.4 },
  wild: { toy: 'trap', figs: ['garden', 'teeth', 'timber', 'feast'], event: 'python', hot: 0.15 },
  dune: { toy: 'twister', figs: ['funnel', 'dance', 'caravan', 'hops'], event: 'worm', hot: 0.2 },
};
Object.assign(FORMS, {
  /* The first seconds in a place: its toy alone, far ahead of you, and shadows that run into it. Nobody has to explain it. */
  lesson(g, h, at) {
    const { W, H } = g, x = W * (g.p.x < W / 2 ? 0.7 : 0.3), k = g.place; g.hush = 5; // beside you, never over you
    if (k === 'sea') { g.peril({ x, r: 17, R: 125 }); for (let i = 0; i < 6; i++) at(1.1 + i * 0.22, () => g.fall(x + (i % 2 ? 1 : -1) * (30 + i * 9), 330)); return 4.2; }
    if (k === 'storm') { for (const o of [0, 1.9]) at(o, () => { const X_ = o ? W - x : x; g.peril({ x: X_, y: H * 0.36, T: 1.9 }); for (let i = 0; i < 4; i++) g.fall(X_ + (i - 1.5) * 34, 165 - 14 * (i % 2)); }); return 4.4; }
    if (k === 'lava') { for (const i of [0, 1]) at(i * 1.7, () => { g.peril({ x: W * (i ? 0.76 : 0.24), a: i ? -0.3 : 0.3, L: W * 0.16, open: H * 0.5 }); at(1.3, () => { for (const q of [-1, 0, 1]) Object.assign(g.dart(W * (i ? 0.76 : 0.24) + q * 34, -14, HALF, 330, 6.5, { form: 1 }), q ? {} : { key: 1, id: ++g.ids }); }); }); return 4.6; }
    g.peril({ x, r: 23, R: 185, ring: 6 }); for (let i = 0; i < 8; i++) at(0.7 + i * 0.2, () => g.fall(x + (i % 2 ? 84 : -84), 250)); return 4.4;
  },
  /* ---- Sea: everything comes in swells ---- */
  /* A mill: a whirlpool with a chain of shadows on both sides, and two hunters. */
  mill(g, h, at) { const { W } = g, x = W * g.one([0.32, 0.5, 0.68]), n = Math.round(room(h, 8, 16)), v = g.speed(h) * 1.2; g.peril({ x }); for (let i = 0; i < n; i++) at(0.5 + i * 1.5 / n, () => g.fall(x + (i % 2 ? 1 : -1) * (74 + 26 * Math.sin(i * 0.9)), v)); at(1.1, () => { for (const q of [0, 1]) if (q || h > 0.8) g.hunt('chase', q ? W + 12 : -12, 80 + q * 60); }); return 3.6; },
  /* Swells: rows that are bent like waves, each with two openings. */
  swell(g, h, at) { const { W } = g, v = g.speed(h) * 0.88, w = room(h, 66, 37), n = clamp(Math.round(2 + 0.8 * h), 2, 4), d = room(h, 1.35, 0.95, 3); for (let j = 0; j < n; j++) { const a = clamp(g.p.x + g.rnd(-90, 90), 60, W - 60), b = a < W / 2 ? a + g.rnd(130, 180) : a - g.rnd(130, 180); for (let x = 10; x < W; x += w) at(j * d + 0.17 * (1 + Math.sin(x / W * 6.283 + j * 2.1)), () => { if (Math.abs(x - a) > 46 && Math.abs(x - b) > 46) g.fall(x, v); }); at(j * d + 0.17, () => { for (const [x, m] of [[a, 1], [b, 3]]) for (let i = 0; i < m; i++) g.gold(x, v, i * 24); }); } return n * d + 0.8; },
  /* Two whirlpools and hunters behind you: lead them through between. */
  twins(g, h, at) { const { W } = g, s = g.one([0, 1]); g.peril({ x: W * (s ? 0.22 : 0.78) }); g.peril({ x: W * (s ? 0.78 : 0.22), y: -250 }); const n = clamp(Math.round(1.4 + h * 0.7), 2, 4); for (let i = 0; i < n; i++) at(0.9 + i * 0.5, () => g.hunt('chase', W * (i % 2 ? 0.35 : 0.65), -14)); for (let i = 0; i < 5; i++) at(0.5 + i * 0.16, () => g.pathGold(W / 2)); return 4; },
  /* A shoal round a whirlpool. */
  school(g, h, at) { const { W } = g, x = W * g.one([0.36, 0.64]); g.peril({ x, R: 150 }); at(1, () => g.swarm(x < W / 2 ? W + 12 : -12, g.H * 0.2, h > 1.4 ? 6 : 4)); if (h > 1.8) at(2, () => g.swarm(x, -14, 4)); return 4; },
  /* The great wave: one crest over the whole road, with two openings. First only its light is seen. */
  tide(g, h, at) { const { W, H } = g, gw = clamp(104 - 7 * h, 80, 104), one = () => { const a = W * g.rnd(0.18, 0.4), b = W * g.rnd(0.64, 0.82); g.peril({ kind: 'tide', x: W / 2, y: -H * 0.32, gaps: g.one([[a, b], [b, a]]), gw, r: 23 }); }; g.hush = 6; g.ev.push({ k: 'event', event: 'tide' }); one(); for (let i = 0; i < 6; i++) at(0.2 + i * 0.3, () => g.fall(30 + (W - 60) * ((i * 0.37) % 1), 190)); if (h > 1.3) at(2.1, one); return h > 1.3 ? 6.6 : 5; },
  /* ---- Storm: silence, and then it strikes ---- */
  /* Lightning walks over the road from one side to the other, and back beside it. */
  volley(g, h, at) { const { W } = g, s = g.one([0, 1]), n = 5, d = room(h, 0.26, 0.15, 3), row = (y, s) => { for (let i = 0; i < n; i++) at(i * d, () => g.peril({ x: W * (0.1 + 0.2 * (s ? n - 1 - i : i)), y })); }; row(clamp(g.p.y, 200, g.H - 90), s); at(n * d + 0.75, () => { row(clamp(g.p.y, 200, g.H - 90), 1 - s); if (h > 0.7) g.hunt('chase', W / 2, -14); }); if (h > 2) at(n * d * 2 + 1.5, () => row(clamp(g.p.y, 200, g.H - 90), s)); return n * d * (h > 2 ? 3 : 2) + (h > 2 ? 3 : 2.4); },
  /* Three marks close together, and an arrow of hunters: keep the marks between you and them. */
  rods(g, h, at) { const { W, H } = g, x = clamp(g.p.x, 110, W - 110), n = h > 1.6 ? 4 : 3; for (let i = 0; i < n; i++) at(1.15, () => g.hunt('chase', x + (i - (n - 1) / 2) * 62, -14)); const y = clamp(g.p.y - 170, 180, H * 0.55); at(1.5, () => { for (const [a, b] of [[-62, 0], [62, 0], [0, -84]]) g.peril({ x: x + a, y: y + b, T: 1.7, soft: 1 }); }); return 4; },
  /* Six marks round you and one under you that is late: stay, take the coins, then go. */
  cage(g, h, at) { const x = clamp(g.p.x, 130, g.W - 130), y = clamp(g.p.y, 240, g.H - 160), T = g.boltT() + 0.15; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.2832; g.peril({ x: x + Math.cos(a) * 112, y: y + Math.sin(a) * 112, r: 40, T, soft: 1 }); } for (let i = 0; i < 6; i++) g.stars.push({ x: x + Math.cos(i * 1.047) * 20, y: y + Math.sin(i * 1.047) * 20 - T * g.vy * 0.5, t: 0, row: -1, ride: g.vy * 0.5 }); at(T * 0.45, () => g.peril({ x, y, r: 48, T: T * 0.55 + clamp(0.95 - 0.08 * h, 0.7, 0.95), soft: 1 })); if (h > 1) at(T + 0.6, () => g.hunt('chase', g.p.x, -14)); g.hush = T + 0.8; return T + 2; },
  /* It comes down the road towards you, step by step. */
  march(g, h, at) { const { W, H } = g, n = clamp(Math.round(5 + h), 5, 8), x0 = g.rnd(0.2, 0.8) * W, d = room(h, 0.3, 0.19, 3); for (let i = 0; i < n; i++) at(i * d, () => { const u = i / (n - 1); g.peril({ x: x0 + (g.p.x - x0) * Math.min(1, u * 1.2), y: H * 0.16 + (g.p.y + 40 - H * 0.16) * u }); }); at(0.5, () => { for (let i = 0; i < (h > 1.2 ? 5 : 3); i++) g.fall(g.p.x + (i - 1) * 62, g.speed(h)); }); return n * d + 2; },
  /* The lights go out. Only you and the flashes give light. */
  dark(g, h, at) { const { W, H } = g; g.darkT = 8.4; g.hush = 9; g.ev.push({ k: 'event', event: 'dark' }); const n = h > 1.4 ? 5 : 4; for (let i = 0; i < n; i++) at(1.2 + i * 1.45, () => { const x = g.p.x, y = g.p.y; g.peril({ x, y }); g.peril({ x: clamp(x + g.one([-1, 1]) * 120, 40, W - 40), y: clamp(y - g.rnd(-90, 130), 130, H - 80) }); g.hunt('chase', g.rnd(0.2, 0.8) * W, -14); if (h > 1) for (const q of [-1, 1]) g.fall(x + q * 74, g.speed(h) * 0.85); g.gold(clamp(x + 60, 30, W - 30), 200); }); return 8.6; },
  /* ---- Lava: the pressure grows ---- */
  /* Three cracks that are still closed, and hunters behind you. Cross one, and it opens under them. */
  seams(g, h, at) { g.hush = 3.4; const { W } = g, s = g.one([-1, 1]), n = clamp(Math.round(1.6 + 0.6 * h), 2, 3); for (let i = 0; i < 3; i++) g.peril({ x: W * (0.5 + 0.2 * s * (i % 2 ? 1 : -1)), y: -60 - i * 170, a: 0.22 * s * (i % 2 ? 1 : -1), L: W * room(h, 0.17, 0.2), open: 1e9 }); for (let i = 0; i < n; i++) at(1 + i * 0.6, () => g.hunt('chase', W * (0.5 - 0.3 * s * (i % 2 ? 1 : -1)), -14)); return 4.4; },
  /* Two cracks like a funnel. The way is between them, and so are the coins. */
  delta(g, h, at) { g.hush = 2.4; const { W, H } = g, one = (o, d) => at(d, () => { const m = W / 2 + o, hole = clamp(90 - 6 * h, 70, 90); for (const q of [-1, 1]) { const L = W * room(h, 0.12, 0.17); g.peril({ x: m + q * (hole + L * Math.cos(0.5)), y: -90, a: -q * 0.5, L, open: H * 0.1 }); } for (let i = 0; i < 4; i++) g.stars.push({ x: m + (i % 2 ? 14 : -14), y: -40 - i * 26, t: 0, row: -1 }); }); one(g.rnd(-40, 40), 0); if (h > 0.4) one(g.rnd(-60, 60), 1.7); at(0.8, () => g.hunt('chase', W / 2, -14)); return h > 0.4 ? 4.6 : 3.4; },
  /* Slanting cracks one behind the other: a lane that runs across the road. */
  grate(g, h, at) { g.hush = 3; const { W, H } = g, s = g.one([-1, 1]), n = h > 1.8 ? 4 : 3, d = room(h, 1.5, 1.25, 3); for (let i = 0; i < n; i++) at(i * d, () => g.peril({ x: W * (0.5 + s * (i % 2 ? 0.27 : -0.27)), y: -90, a: s * 0.75, L: W * room(h, 0.14, 0.185), open: H * 0.16 })); at(d * 0.5, () => g.hunt('chase', W / 2, -14)); return n * d + 1.6; },
  /* The ground swells and bursts beside a crack. */
  vents(g, h, at) { const { W, H } = g, x = W * (g.p.x < W / 2 ? 0.74 : 0.26); g.peril({ x, y: -70, a: g.rnd(-0.3, 0.3), L: W * room(h, 0.15, 0.22), open: H * 0.22 }); at(0.4, () => FORMS.steps(g, h - 0.3, at)); at(1.3, () => g.hunt('chase', W - x, -14)); return 4.2; },
  /* The road splits: one side is full of coins and shadows, the other is empty. */
  split(g, h, at) { const { W, H } = g, s = g.one([-1, 1]), v = g.speed(h) * 0.9, c = W * (0.5 + 0.25 * s); g.hush = 6.5; g.ev.push({ k: 'event', event: 'split' }); g.peril({ x: W / 2, y: -H * 0.62, a: HALF, L: H * 0.52, open: -1e9, split: 1 }); const n = Math.round(room(h, 5, 9)); for (let i = 0; i < 9; i++) at(0.9 + i * 0.36, () => { const y = -20; for (const o of [-34, 0, 34]) g.stars.push({ x: c + o * Math.cos(i * 0.9), y: y - Math.abs(o) * 0.4, t: 0, row: -1 }); }); for (let i = 0; i < n; i++) at(1.9 + i * 3.1 / n, () => g.fall(c + W * 0.17 * Math.sin(i * 1.9), v)); at(2.4, () => g.hunt('chase', W * (0.5 - 0.25 * s), -14)); return 6.4; },
  /* ---- Space: nothing has weight, all ways are wide curves ---- */
  /* A stream that a planet bends round itself. */
  sling(g, h, at) { const { W } = g, x = W * g.one([0.34, 0.66]), n = Math.round(room(h, 8, 17)), v = g.speed(h) * 1.1, s = x < W / 2 ? 1 : -1; g.peril({ x, ring: 5, moon: h > 0.5 }); for (let i = 0; i < n; i++) at(0.55 + i * 1.7 / n, () => g.fall(x + s * (96 + 8 * (i % 3)), v)); if (h > 0.9) at(1.4, () => g.hunt('chase', W - x, -14)); return 3.9; },
  /* Two arms that curl over the road in wide bows, and cross. */
  arcs(g, h, at) { const { W, H } = g, n = Math.round(room(h, 7, 13)), v = g.speed(h) * 0.86; for (const q of [0, 1]) for (let i = 0; i < n; i++) at(q * (h > 1.8 ? 0.7 : 1.5) + i * 1.5 / n, () => { const a = q ? Math.PI - 0.12 : 0.12; g.dart(q ? W + 12 : -12, H * (0.1 + 0.13 * q), a, v, 6.5, { form: 1, bend: (q ? -1 : 1) * 0.5 * v / 240 }); }); for (let i = 0; i < 6; i++) at(0.9 + i * 0.25, () => g.gold(W / 2 + 60 * Math.sin(i), v)); return h > 1.8 ? 3.6 : 4.3; },
  /* A belt of shadows between two planets. */
  belt(g, h, at) { const { W, H } = g, n = Math.round(room(h, 6, 12)), v = g.speed(h) * 0.85, s = g.one([0, 1]); g.peril({ x: W * (s ? 0.2 : 0.8), ring: 5, moon: h > 1.2 }); at(1.5, () => g.peril({ x: W * (s ? 0.76 : 0.24), ring: 5 })); for (let i = 0; i < n; i++) at(0.4 + i * 2.2 / n, () => g.dart(s ? W + 12 : -12, 60 + H * 0.05 * (i % 4), s ? Math.PI - 0.5 : 0.5, v, 6.5, { form: 1, bend: (s ? -1 : 1) * 0.22 })); return 4.2; },
  /* Two planets and hunters from both sides, who fly in eights round them. */
  eight(g, h, at) { const { W } = g; g.peril({ x: W * 0.3, ring: 5 }); g.peril({ x: W * 0.72, y: -230, ring: h > 1 ? 0 : 5, moon: h > 1 }); at(0.9, () => { for (const q of [0, 1]) g.hunt('chase', q ? W + 12 : -12, 90 + 60 * q); }); if (h > 1.3) at(1.9, () => g.hunt('chase', W / 2, -14)); return 4; },
  /* A comet in a wide bow. What falls off its tail are coins. */
  comet(g, h, at) { const { W, H } = g; g.hush = 7; g.ev.push({ k: 'event', event: 'comet' }); at(0.7, () => g.peril({ kind: 'comet', x: -40, y: 60, r: 12, T: 7, side: g.one([-1, 1]) })); const n = Math.round(room(h, 5, 11)); for (let i = 0; i < n; i++) at(1.6 + i * 4.4 / n, () => { const x = g.p.x + g.one([-1, 1]) * g.rnd(40, 150); g.dart(clamp(x, 16, W - 16), -14, HALF, g.speed(h) * 0.8, 6.5, { form: 1, bend: g.rnd(-0.12, 0.12) }); }); return 7.2; },
});
/* Which formations belong to which kind, for the levels that are mixed anew every time. */
const OF = { rain: ['vee', 'cup', 'stairs', 'comb', 'snake', 'braid', 'clock', 'corners'], walls: ['slalom', 'pipe'], chase: ['scissors', 'trail', 'arrow'], blasts: ['steps', 'eye', 'halves'], pounce: ['beat', 'flank'], pack: ['circle', 'jaws'], sides: ['zip', 'shutter'], ring: ['rings'], place: ['lesson', ...Object.values(WORLD).flatMap(q => [...q.figs, q.event])], cross: ['lattice'], fan: ['fans', 'corners'], maw: ['cup', 'snake', 'clock'], king: [] };
/* How much of a kind still comes by itself between its formations: more is less often. 0: nothing. */
const LOOSE = { rain: 2.4, chase: 2.2, blasts: 2.6, pounce: 2.2, pack: 0, sides: 2.6, cross: 0, fan: 0, ring: 0, walls: 0, maw: 2.4, place: 2.6 };
/* One small goal in every level. Reached: a gift comes down in the rest. n: how many at this level. */
const GOALS = {
  coins: { say: n => `Grab ${n} coins`, n: l => Math.min(26, 10 + 2 * l) },
  crash: { say: n => n > 1 ? `Make ${n} shadows crash` : 'Make two shadows crash', n: l => 1 + Math.floor(l / 3) },
  near: { say: n => `${n} close calls`, n: l => Math.min(9, 3 + Math.floor(l / 2)) },
  boost: { say: n => `Take ${n} boosts`, n: () => 2 },
  power: { say: n => `Double tap ${n} times`, n: l => l > 7 ? 3 : 2 },
  break: { say: n => `Break ${n} shadows`, n: l => Math.min(30, 10 + 2 * l) },
};
/* Hidden treasures, four sets of six. hint: where to look. The conditions are in seek(). */
/* Where you race. A place opens when its set of six treasures is full: that is what treasures are for. Each has one danger of its own (which also breaks shadows: lure them in), its own colours, and pays more coins. pay: coins are multiplied by this. */
/* gems: what it costs to open, if you have not found its six treasures. No gems: open from the start. set: null and gems: only gems open it. jewel: gems lie on the road there. The others pay more coins instead. */
const PLACES = {
  field: { name: 'Field', say: 'Where it all starts', set: null, pay: 1 },
  sea: { name: 'Sea', say: 'Whirlpools pull shadows in', set: 'road', pay: 1.5, gems: 3, jewel: 1 },
  frost: { name: 'Ice', say: 'Boulders roll shadows up', set: null, pay: 2, gems: 5 },
  storm: { name: 'Storm', say: 'Lightning hits the ground', set: 'boost', pay: 2, gems: 8 },
  wild: { name: 'Jungle', say: 'Flowers eat what comes near', set: null, pay: 2, gems: 11 },
  lava: { name: 'Lava', say: 'The ground cracks open', set: 'shadow', pay: 2, gems: 15, jewel: 1 },
  dune: { name: 'Desert', say: 'Sand whirls throw shadows', set: null, pay: 2.5, gems: 20 },
  space: { name: 'Space', say: 'Planets bend every path', set: 'brave', pay: 3, gems: 25 },
}, PLKEYS = Object.keys(PLACES);
const FSETS = { road: 'On the way', boost: 'Inside a boost', shadow: 'From the shadows', brave: 'For the brave' };
const FINDS = [
  ['acorn', 'Acorn', 'road', 'Lies in the rest after level 1'], ['shell', 'Shell', 'road', 'Lies in the rest after level 1'], ['feather', 'Feather', 'road', 'Lies in the rest after level 1'], ['key', 'Key', 'road', 'Lies in the rest after level 2'], ['bell', 'Bell', 'road', 'Lies in the rest after level 2'], ['kite', 'Kite', 'road', 'Lies in the rest after level 3'],
  ['wheel', 'Wheel', 'boost', 'Rolls past in Rush'], ['crystal', 'Crystal', 'boost', 'The Boomerang brings it'], ['cookie', 'Cookie', 'boost', 'Something to eat in Big'], ['mask', 'Mask', 'boost', 'Found while you Fly'], ['bulb', 'Light bulb', 'boost', 'Glows in Bolt'], ['mirror', 'Mirror', 'boost', 'Shows two of you in Decoy'],
  ['tooth', 'Tooth', 'shadow', 'Three crashes in a row'], ['hook', 'Hook', 'shadow', 'Make a jumper crash'], ['bone', 'Fish bone', 'shadow', 'Break a whole pack'], ['pearl', 'Pearl', 'shadow', 'Survive the great shadow'], ['chain', 'Chain', 'shadow', 'Go through eight gates in a run'], ['crown', 'Crown', 'shadow', 'Beat the king'],
  ['clover', 'Clover', 'brave', 'Six close calls in one level'], ['hourglass', 'Hourglass', 'brave', 'A level without a boost'], ['candle', 'Candle', 'brave', 'A level without your power'], ['compass', 'Compass', 'brave', 'Finish level 3'], ['dice', 'Dice', 'brave', 'Finish level 1 on Hard'], ['moon', 'Moon', 'brave', 'Finish level 4'],
].map(([id, name, set, hint]) => ({ id, name, set, hint }));
/* From which level's rest each of the six on the way can lie there. */
const ROAD = [1, 1, 1, 2, 2, 3];
const KEYS = Object.keys(ORBS), FAMS = []; // FAMS: empty, the families are gone
/* heat: where it starts, what each level adds, what each wave inside a level adds. A level starts softer than the last one ended. 0 is gentle, 1 is lively, 3 is fierce. gap: added to wall gaps. warn: added to blast warnings. solo: up to this level only one kind comes at a time. */
const MODES = {
  easy: { name: 'Easy', say: 'Slow and wide. Just relax', heat: [-0.4, 0.62, 0.12], gap: 30, warn: 0.3, solo: 1 },
  medium: { name: 'Medium', say: 'The real game', heat: [-0.1, 0.72, 0.15], gap: 14, warn: 0.2, solo: 0 },
  hard: { name: 'Hard', say: 'Fast from the first second', heat: [0.75, 0.88, 0.2], gap: 6, warn: 0.05, solo: 0 },
};
class Drift {
  constructor(W, H, { mode = 'medium', pool = KEYS.slice(0, 3), first = null, teach = false, pal = 'dot', up = [0, 0, 0], lesson = false, demo = false, knows = () => true, has = {}, armour = 0, place = 'field', skill = 0, novice = false, best = 0, steps = {} } = {}) {
    /* skill 0..1: how far the last runs went, so a good player does not start in the slow part. novice: the first runs, in the written order. hot, dbl: the hot streak. bestAt: the score to beat. */
    this.skill = skill; this.novice = novice || teach; this.first_ = teach; /* only in the very first run a pair shows by itself how it goes */ this.hot = 0; this.hotT = 0; this.dbl = 0; this.dblT = 7; this.dbls = 0; this.bestAt = best; this.name = ''; this.closed = false; this.order = [];
    this.place = PLACES[place] ? place : 'field';
    this.steps = steps; this.rangs = []; this.cutN = 0; this.pellets = []; this.gunN = 0; this.gunK = 0; this.fws = []; this.flyT = 0; /* steps: how many you bought for each boost. rangs: boomerangs in the air. pellets: what you fire in Shots. fws: fireworks on their way up. flyT: how long you have been up */
    Object.assign(this, { W, H, mode, pool, first, teach, p: { x: W / 2, y: H * 0.65 }, r: 9, t: 0, score: 0, darts: [], walls: [], booms: [], stars: [], orbs: [], twin: null, on: {}, full: {}, shield: 0, grace: 0, near: 0, taken: 0, used: {}, over: false, by: null, ev: [] });
    this.M = MODES[mode] || MODES.medium; this.size = clamp(Math.pow(W * H / (412 * 892), 0.25), 0.8, 1.06); // small screens get slower, fewer darts
    this.wave = { n: 0, i: 0, kind: 'calm', t: 0, breath: true, T: teach ? 0.4 : 1.1 }; this.lvl = 1; this.plan = []; this.cues = []; this.formT = 0; this.bags = {}; this.twist = null; this.perils = []; this.perT = 1.5; this.hush = 0; this.darkT = 0; this.dark = 0; this.flash = 0; this.trickT = 3; this.ball = null; this.beamT = 0; this.beamH = null; this.beamTop = -20; this.rushT = 0; this.gale = 0; this.windy = 0; this.rich = 0; // n: waves so far. i: which of the three of this level. T: how long this wave, breath or rest lasts. A run starts with a few calm seconds
    this.seen = []; this.past = []; this.kinds = []; this.next = {}; this.ate = 0; this.eatT = 0; this.feedT = 0; this.offerT = 0; this.giftT = 0; this.quiet = 0; this.starT = teach ? 3 : 0.1; this.won = 0; this.last = null;
    this.huntT = this.rnd(4, 5.5); this.maw = null; this.fear = 0; this.wrecks = 0; this.wreckT = 0; this.streak = 0; this.longest = 0; this.long = null; this.duos = 0; this.ids = 0; this.zapT = 0; this.did = {}; this.pal = PALS[pal] ? pal : 'dot'; this.up = up; this.demo = demo; this.knows = knows; this.coins = 0; this.rowN = 0;
    /* tools: helpers lying on the field. mag: seconds the magnet still pulls. bites: eaten in Big. maw: the great shadow behind you. fear: 0..1, how close the hunters are. */
    this.tools = []; this.toolT = teach ? 12 : this.rnd(5, 9); this.toolN = 0; this.mag = 0; this.magFull = 1; this.bites = 0; this.fileT = 0; this.rings = [];
    /* road: how fast the world comes towards you. way: how far you have come. pw: how full your ring is, 1 is ready. act: seconds your power still works, of actFull. flames: the burning trail of Fire. crests: the waves of Water. lava, bolts, slash, half, ray and fan, ringR: what the other powers have in the air, see POWERS. */
    this.road = 90; this.way = 0; this.pw = lesson ? 0 : 0.35; this.act = 0; this.actFull = 1; this.flames = []; this.crests = []; this.nextCrest = 0; this.uses = 0; this.shots = []; this.lava = []; this.bolts = []; this.slash = null; this.lavaT = 0; this.stormT = 0; this.holdT = 0; this.ringR = 0; this.fan = 0; this.goal = null; this.presents = []; this.jewels = []; this.jewelT = 0; this.gems = 0; this.presentT = 0; this.gifts = 0; this.has = has; this.finds = []; this.findN = 0; this.findQ = []; this.walled = 0; this.lv = { near: 0, boost: 0, power: 0, pack: 0 }; this.prey = null; this.mines = []; this.mineT = 0; this.hole = null; this.crowdOf = null; this.crowdT = 0; this.gustT = 0; this.pv = { x: 0, y: 0, ox: W / 2, oy: H * 0.65 }; this.shield = armour; this.half = null; this.ray = 0; // see use()
    this.dancers = []; this.river = null; this.fist = null; this.wonder = 0; this.wonderAt = 99; this.trip = 0; this.gunFirst = null; /* moves.js: the pairs that turn round, the two banks, the hand; wonder: the one surprise of a run */
    this.les = lesson ? { n: -1, got: 0, of: 0, t: 0, done: 0.01, next: 0, spot: null, oops: 0 } : null;
  }
  rnd(a, b) { return a + Math.random() * (b - a); }
  one(a) { return a[Math.floor(Math.random() * a.length)]; }
  add(n) { this.score += n * POINTS * (this.dbl > 0 ? 2 : 1); }
  /* The hot streak: what you do well makes it rise, doing nothing lets it fall. Full: for a while all points are double. */
  warm(n) { if (this.les || this.demo || this.dbl > 0) return; this.hotT = 2.2; this.hot = Math.min(1, this.hot + n * 0.55); if (this.hot >= 1) { this.hot = 0; this.dbl = this.dblT; this.dbls++; this.ev.push({ k: 'dbl', x: this.p.x, y: this.p.y }); } }
  heatUp(dt) {
    if (this.dbl > 0) { this.dbl -= dt; if (this.dbl <= 0) { this.dbl = 0; this.ev.push({ k: 'dblEnd' }); } } else if ((this.hotT -= dt) < 0 && !this.wave.rest) this.hot = Math.max(0, this.hot - 0.05 * dt);
    if (!this.closed && this.bestAt > 5000 && this.score > this.bestAt * 0.88 && this.score < this.bestAt) { this.closed = true; this.ev.push({ k: 'closing', left: Math.ceil(this.bestAt - this.score) }); }
  }
  get safe() { for (const k in this.on) if (ORBS[k].safe) return true; return false; }
  move(dx, dy) { if (this.over) return; const p = this.p; p.x = clamp(p.x + dx, 10, this.W - 10); p.y = clamp(p.y + dy, 60, this.H - 10); }

  /* Coins: one kind, worth one each. They lie in lines and curves that one sweep of the finger takes. */
  coin(n) { this.rich += n * PLACES[this.place].pay; this.coins += Math.floor(this.rich); this.rich %= 1; this.mark('coins', n); }
  /* ---- goals, gifts and treasures ---- */
  mark(k, n = 1) { const g = this.goal; if (!g || g.k !== k || g.done || this.demo) return; g.got = Math.min(g.n, g.got + n); this.ev.push({ k: 'goalStep', goal: k, got: g.got, n: g.n, x: this.p.x, y: this.p.y }); if (g.got >= g.n) { g.done = true; this.add(20 * this.lvl); this.ev.push({ k: 'goalDone', goal: k, x: this.p.x, y: this.p.y }); } }
  aimGoal() { const l = this.lvl, hunts = (this.now_.waves || []).join('+').split('+').some(k => HUNTS[k] && k !== 'king'), can = Object.keys(GOALS).filter(k => (!this.goal || k !== this.goal.k) && (k !== 'crash' || hunts)), k = l === 1 && this.novice ? 'crash' : this.pick('goal', can); this.goal = { k, n: GOALS[k].n(l), got: 0, done: false }; this.lv = { near: 0, boost: 0, power: 0, pack: 0 }; this.ev.push({ k: 'goal', goal: k, n: this.goal.n, say: GOALS[k].say(this.goal.n) }); }
  present(x = clamp(this.p.x + this.one([-1, 1]) * this.rnd(60, 120), 50, this.W - 50), y = -40) { this.presents.push({ x, y, t: 0 }); }
  /* A gem: rare, worth more than coins, it opens places. The king leaves one, and in some places (jewel) one lies on the road in every chapter, always on the side where you are not. from: it jumps out of something there. */
  jewel(from) { const { p, W } = this; this.jewels.push(from ? { x: from.x, y: from.y, t: 0, vx: this.rnd(-50, 50), vy: -150, hop: 0.6 } : { x: p.x < W / 2 ? W - 44 : 44, y: -30, t: 0, hop: 0 }); }
  /* A treasure comes, if you do not have it yet: at most one at a time and three a run. */
  seek(id, chance = 1, wait = 0.6) { if (this.les || this.demo || this.has[id] || this.findN >= 3 || this.findQ.length || this.finds.length || Math.random() > chance) return false; this.findQ.push({ id, t: wait }); this.findN++; return true; }
  things(dt, go) {
    const { p, W, H } = this; if (this.presentT > 0) { this.presentT -= dt; if (this.presentT <= 0) this.present(); }
    for (const q of this.findQ) { q.t -= dt; if (q.t <= 0) { let x = 0; for (let i = 0; i < 9; i++) { x = this.rnd(36, W - 36); if (Math.abs(x - p.x) > 90) break; } this.finds.push({ id: q.id, x, y: -30, t: 0 }); } } this.findQ = this.findQ.filter(q => q.t > 0);
    for (const o of this.presents) { o.t += dt; o.y += go * 0.75 + (go ? 0 : dt * 40); if (o.t > 0.15 && Math.hypot(o.x - p.x, o.y - p.y) < 38) { o.got = 1; this.gifts++; this.add(10); this.ev.push({ k: 'gift', x: o.x, y: o.y }); } } this.presents = this.presents.filter(o => !o.got && o.y < H + 40);
    if (this.jewelT > 0 && !this.wave.breath) { this.jewelT -= dt; if (this.jewelT <= 0) this.jewel(); }
    for (const o of this.jewels) { o.t += dt; if (o.hop > 0) { o.hop -= dt; o.x = clamp(o.x + o.vx * dt, 26, W - 26); o.y += o.vy * dt; o.vy += 420 * dt; } else o.y += go * 0.7 + (go ? 0 : dt * 40); if (o.t > 0.3 && Math.hypot(o.x - p.x, o.y - p.y) < 36) { o.got = 1; this.gems++; this.add(25); this.warm(0.15); this.ev.push({ k: 'gem', x: o.x, y: o.y, n: this.gems }); } } this.jewels = this.jewels.filter(o => !o.got && o.y < H + 40);
    for (const o of this.finds) { o.t += dt; o.y += go * 0.75 + (go ? 0 : dt * 40); if (o.t > 0.15 && Math.hypot(o.x - p.x, o.y - p.y) < 34) { o.got = 1; this.has = { ...this.has, [o.id]: 1 }; this.add(25); this.ev.push({ k: 'find', id: o.id, x: o.x, y: o.y }); } } this.finds = this.finds.filter(o => !o.got && o.y < H + 40);
  }
  row(up = 0) { // up: how much further ahead it starts
    const { W, p } = this, id = ++this.rowN, n = 8, gap = 36, wave = this.perils.find(q => q.kind === 'tide' && q.y < 40 && q.y > -340 - up), kind = wave ? 0 : Math.floor(Math.random() * 3), amp = this.rnd(30, 70) * this.one([-1, 1]), x = wave ? wave.gaps.slice().sort((a, b) => Math.abs(a - p.x) - Math.abs(b - p.x))[0] : clamp(p.x + this.one([-1, 1]) * this.rnd(30, 150), 60 + Math.abs(amp), W - 60 - Math.abs(amp)); /* through the opening of the great wave, never into it */
    for (let i = 0; i < n; i++) { const u = i / (n - 1), sx = kind === 0 ? x : kind === 1 ? x + amp * Math.sin(u * 3.1416) : x + amp * Math.sin(u * 6.2832); const s = { x: sx, y: -20 - up - i * gap, t: 0, row: id }; if (this.clear(s)) this.stars.push(s); }
  }
  /* A helper comes from ahead. The magnet comes about twice as often as the shield, and never two things that save you at once. */
  tool() { const { W } = this, k = this.toolN % 3 === 2 && !this.shield ? 'shield' : 'magnet', o = { k, x: this.rnd(50, W - 50), y: -30, t: 0, life: 20 }; if (this.clear(o)) { this.tools.push(o); this.toolN++; this.ev.push({ k: 'tool', tool: k, x: o.x, y: o.y }); } }
  get(k, x = this.p.x, y = this.p.y) { if (k === 'magnet') this.mag = this.magFull = TOOLS.magnet.d; else { this.shield = 1; } this.ev.push({ k: 'got', tool: k, x, y }); }
  /* ---- your element ---- */
  get grown() { return formOf(this.up); }
  /* The double tap. Returns true if the power went off. */
  use() {
    if (this.over || this.pw < 1 || (this.les && this.les.n < 4)) return false;
    const { p } = this, [big, long] = this.up, P = POWERS[this.pal]; this.pw = 0; this.uses++; this.lv.power++; this.mark('power');
    this.act = this.actFull = P.time(long); this.reach = P.reach(big); this.ev.push({ k: 'power', pal: this.pal, x: p.x, y: p.y, R: this.reach, d: this.act, form: this.grown });
    if (P.start) P.start(this, this.reach); if (this.maw && this.maw.y - p.y < 330) this.push(110, 'pal'); if (this.les && this.les.n === 4) this.win(); return true;
  }
  /* ---- what the powers are made of ---- */
  near_(o, R) { return Math.hypot(o.x - this.p.x, o.y - this.p.y) < R + (o.r || 0); }
  /* Shadows (and blasts, unless only) within R of you that can be seen, the nearest first. */
  around(R, only) { const { p } = this, L = this.darts.filter(d => !d.gone && d.in && !d.stuck); if (!only) for (const b of this.booms) if (!b.gone && !b.done) L.push(b); return L.map(o => [Math.hypot(o.x - p.x, o.y - p.y), o]).filter(q => q[0] < R).sort((a, b) => a[0] - b[0]).map(q => q[1]); }
  /* Breaks the walls that are nearer than R above or below you. */
  bars(R) { for (const w of this.walls) if (!w.gone && Math.abs(w.y - this.p.y) < R) this.kill(w, 'pal', 5); }
  /* Blasts within R, and walls within a part of it. */
  sweep(R, part) { for (const b of this.booms) if (!b.gone && !b.done && this.near_(b, R)) this.kill(b, 'pal', 10); this.bars(R * part); }
  /* Iron lets go of all it holds: each flies out and breaks what it hits. */
  release() { let n = 0; for (const d of this.darts) if (d.stuck && !d.gone) { d.gone = true; n++; this.shot(d.x, d.y, d.stuck.a, d.r, 640); this.add(1.5); this.did.pal = (this.did.pal || 0) + 1; } if (n) this.ev.push({ k: 'bounce', x: this.p.x, y: this.p.y, a: 0, n }); }
  /* A shadow that is yours now: it flies on and breaks what it hits. */
  shot(x, y, a, r, v = 560, how = 'pal') { if (this.shots.length < 30) this.shots.push({ x, y, a, r, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, how }); }
  /* Every moment: the ring fills, or the power works; and what it threw flies on. */
  element(dt) {
    const { p, W } = this, P = POWERS[this.pal];
    if (this.act <= 0) { if (!this.les && !this.demo) { const was = this.pw; this.pw = Math.min(1, this.pw + dt / SOON[this.up[2]]); if (was < 1 && this.pw >= 1) this.ev.push({ k: 'full', pal: this.pal, x: p.x, y: p.y }); } }
    else { this.act -= dt; if (this.act > 0) { if (P.run) P.run(this, dt); } else { this.act = 0; this.grace = Math.max(this.grace, 0.5); if (P.end) P.end(this); this.half = null; this.ev.push({ k: 'powerEnd', pal: this.pal, x: p.x, y: p.y }); } }
    if (this.slash && (this.slash.t += dt) > 0.45 && !this.slash.go.length) this.slash = null;
    if (this.bolts.length) { for (const q of this.bolts) q.t += dt; this.bolts = this.bolts.filter(q => q.t < 0.3); }
    if (this.lava.length) this.lavas(dt); if (this.shots.length) this.shotsFly(dt, W); if (this.flames.length) this.burn(dt); if (this.crests.length) this.waves(dt);
  }
  /* Lumps of lava in the air: each follows the one it was thrown at, and bursts there. */
  lavas(dt) { for (const q of this.lava) { q.t += dt; if (q.o && !q.o.gone) { q.x = q.o.x; q.y = q.o.y; } if (q.t >= q.T) { q.end = 1; this.blow(q.x, q.y, q.R, 'pal', 6, true); if (q.o && !q.o.gone) q.o.aimed = false; this.ev.push({ k: 'lava', x: q.x, y: q.y, R: q.R }); } } this.lava = this.lava.filter(q => !q.end); }
  shotsFly(dt, W) {
    const { darts, booms, walls } = this;
    for (const q of this.shots) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; const hits = (x, y, r) => Math.hypot(x - q.x, y - q.y) < r + q.r + 5;
      for (const d of darts) if (!q.end && !d.gone && !d.stuck && hits(d.x, d.y, d.r)) { this.kill(d, q.how, 9); if (q.line && (q.n = (q.n || 0) + 1) < 3) { /* sent back: straight through */ } else if (q.how === 'bowl' && !q.line && (q.n = (q.n || 0) + 1) < 3) { q.a = Math.atan2(q.vy + (d.y - q.y) * -9, q.vx + (d.x - q.x) * -9); const v = Math.hypot(q.vx, q.vy) * 0.9; q.vx = Math.cos(q.a) * v; q.vy = Math.sin(q.a) * v; } else q.end = 1; }
      for (const b of booms) if (!q.end && !b.gone && !b.done && hits(b.x, b.y, 16)) { this.kill(b, q.how, 10); q.end = 1; }
      for (const w of walls) if (!q.end && !w.gone && Math.abs(w.y - q.y) < 14 && Math.abs(q.x - w.gap) > w.gw / 2) { this.kill(w, q.how, 5); q.end = 1; }
      if (q.end) this.ev.push({ k: 'shot', x: q.x, y: q.y }); }
    this.shots = this.shots.filter(q => !q.end && q.t < 2 && q.x > -30 && q.x < W + 30 && q.y > -30 && q.y < this.H + 30);
  }
  /* The burning path of Fire. It goes out after 1.1 seconds. */
  burn(dt) {
    const go = this.vy * dt; for (const f of this.flames) f.y += go; this.flames = this.flames.filter(f => this.t - f.t < 1.1);
    const hot = (x, y, r) => { for (const f of this.flames) { const a = f.x - x, b = f.y - y, R = f.r * (1 - 0.6 * (this.t - f.t) / 1.1) + r; if (a * a + b * b < R * R) return true; } return false; };
    for (const d of this.darts) if (!d.gone && hot(d.x, d.y, d.r)) this.kill(d, 'pal', 6); for (const b of this.booms) if (!b.gone && !b.done && hot(b.x, b.y, 14)) this.kill(b, 'pal', 10); for (const w of this.walls) if (!w.gone && this.flames.some(f => Math.abs(f.y - w.y) < 16 && Math.abs(f.x - w.gap) > w.gw / 2 - 8)) this.kill(w, 'pal', 5);
  }
  /* The waves of Water: from below you up the whole road. What they touch rides away on them. */
  waves(dt) {
    for (const c of this.crests) { const y0 = c.y; c.t += dt; c.y -= 900 * dt; const at = (x, y) => y < y0 + 60 && y > c.y - 14 && Math.abs(x - c.x) < c.w; for (const d of this.darts) if (!d.gone && at(d.x, d.y)) this.kill(d, 'pal', 6); for (const b of this.booms) if (!b.gone && !b.done && at(b.x, b.y)) this.kill(b, 'pal', 10); for (const w of this.walls) if (!w.gone && w.y < y0 + 60 && w.y > c.y - 14) this.kill(w, 'pal', 5); if (this.maw && !c.hit && c.t < 0.1) { c.hit = 1; this.push(110, 'pal'); } }
    this.crests = this.crests.filter(c => c.y > (this.demo ? c.y0 - 430 : -160));
  }
  /* Not used by any button yet: one more chance after a hit. Everything near is gone and you are safe for a moment. */
  revive() { if (!this.over) return; this.over = false; this.by = null; this.again = 1; this.grace = 2.2; this.blow(this.p.x, this.p.y, 260, 'shield', 0); this.ev.push({ k: 'revive', x: this.p.x, y: this.p.y }); }
  /* Destroys everything within R of a place. mute: without the white ring, because a power shows it in its own way. */
  blow(x, y, R, how, n = 5, mute = false) { for (const d of this.darts) if (Math.hypot(d.x - x, d.y - y) < R) this.kill(d, how, n); for (const w of this.walls) if (Math.abs(w.y - y) < R * 0.6) this.kill(w, how, n); for (const b of this.booms) if (!b.done && Math.hypot(b.x - x, b.y - y) < R) this.kill(b, how, n); for (const q of this.perils) if (q.kind !== 'tide' && q.kind !== 'comet' && !q.split && this.far(q, x, y) < R * 0.8) this.kill(q, how, n); if (!mute) this.rings.push({ x, y, R, t: 0 }); if (this.maw && this.maw.y - y < R + 60) this.push(90, how); }
  /* Throws the great shadow back. */
  push(by, how) { const m = this.maw; if (!m || m.hurt > this.t) return; m.hurt = this.t + 0.5; m.y = Math.min(this.H + 50, m.y + by); m.arms = []; m.next = 1.1; for (let i = 0; i < 3; i++) this.pop(this.W * (0.2 + 0.3 * i), m.y, 8, how); }
  /* ---- the practice: move, dodge, coins, an orb. Nothing here can end it ---- */
  win() { const L = this.les; L.got++; this.ev.push({ k: 'good', x: this.p.x, y: this.p.y, n: L.got }); if (L.got >= L.of) { L.done = 1; this.ev.push({ k: 'learned', x: this.p.x, y: this.p.y }); } }
  school(dt) {
    const L = this.les, { W, H, p } = this; L.t += dt; L.oops = Math.max(0, L.oops - dt); L.next -= dt;
    if (L.done > 0) { L.done -= dt; if (L.done > 0) return; L.done = 0; L.n++; L.got = 0; L.t = 0; L.next = 0.5; L.of = (LESSONS[L.n] || { of: 1 }).of; L.oops = 0; L.spot = null; this.darts = [];
      const far = y => Math.abs(y - p.y) < 100 ? (p.y > H / 2 ? p.y - 150 : p.y + 150) : y;
      if (L.n === 3) for (const [x, y] of [[0.24, 0.62], [0.74, 0.5], [0.4, 0.76]]) this.stars.push({ x: W * x, y: H * y, t: 0, stay: 1, row: 1 });
      if (L.n === 4) { this.pw = 1; this.ev.push({ k: 'full', pal: this.pal, x: p.x, y: p.y }); }
      if (L.n === 5) ['rush', 'boomer'].forEach((k, i) => this.orbs.push({ k, x: W * (i ? 0.74 : 0.26), y: far(H * 0.55), t: 0, life: 1e9 })), this.ev.push({ k: 'offer' }); }
    if (L.n === 0) { if (!L.spot) { const [x, y] = [[0.24, 0.5], [0.76, 0.6], [0.3, 0.76]][L.got % 3]; L.spot = { x: W * x, y: H * y, t: 0 }; if (Math.hypot(L.spot.x - p.x, L.spot.y - p.y) < 80) L.spot.y -= 130; } L.spot.t += dt; if (Math.hypot(L.spot.x - p.x, L.spot.y - p.y) < 26) { L.spot = null; this.win(); } }
    if (L.n === 1) { if (!this.darts.some(d => d.ask) && L.next <= 0) { this.shoot([0, 3, 1, 0][L.got % 4], 215 * this.size, 0.02, 9, { ask: 1 }); L.next = 0.5; }
      for (const d of this.darts) if (d.ask && ((d.x - p.x) * d.vx + (d.y - p.y) * d.vy) / d.s > 30) { d.ask = 0; if (!L.done) this.win(); } }
    /* two slow hunters, one from each side. The first pair crashes ahead of you by itself, so that you see it; after a miss they do it again */
    if (L.n === 2 && !L.done && L.next <= 0 && !this.darts.some(d => d.kind === 'chase' && d.h !== 'tired')) { L.next = 1; this.duo(L.oops > 0 || !L.duos); L.duos = 1; }
    if (L.n === 4 && !L.done && L.next <= 0) { L.next = 1.5; for (let i = 0; i < 6; i++) { const a = -2.9 + i * 0.53; this.dart(p.x + Math.cos(a) * 260, p.y + Math.sin(a) * 260, a + Math.PI, 95, 7, { in: true, shy: 1 }); } } // slow ones that stop before they reach you
    if (L.n === 4) for (const d of this.darts) if (d.shy && Math.hypot(d.x - p.x, d.y - p.y) < 74) { d.vx *= 0.9; d.vy *= 0.9; }
    if (L.n === 5 && this.taken) { L.n = 6; L.t = 0; for (const k in this.on) this.on[k] = this.full[k] = 4.5; }
    if (L.n === 6) { if (!Object.keys(this.on).length && L.t > 1) { L.n = 7; this.darts = []; this.ev.push({ k: 'ready' }); } }
  }

  /* ---- waves ---- */
  /* How hot this wave is: from the level, and from the wave inside it. So it climbs, falls back a little after each rest, and climbs again. A second boost pool makes it only slightly hotter. */
  get heat() { const [a, b, c] = this.M.heat, h = a + b * (Math.min(4, this.lvl - 1) + 0.5 * Math.max(0, this.lvl - 5)) + (this.fresh_ ? -0.22 : 0) + c * (this.novice ? Math.max(0, (this.wave.i || 1) - 1) : [this.M === MODES.hard ? 0.3 : 1.7, 0.3, 2.5][(this.wave.i || 1) - 1]) + (this.novice ? 0 : (0.16 + 0.62 * this.skill) * clamp((6 - this.lvl) / 5, 0, 1)) + 0.03 * Math.min(3, this.pool.length - 3) + (WORLD[this.place] ? WORLD[this.place].hot * Math.min(1, (this.lvl - 1) / 2) : 0); return this.teach ? -0.35 + (h + 0.35) * clamp((this.t - 14) / 30, 0, 1) : h; }
  /* 0..1: how far you are in this level. */
  get prog() { const w = this.wave; return w.rest ? 1 : clamp(((w.i || 1) - 1 + (w.breath ? w.i ? 1 : 0 : clamp(w.t / w.T, 0, 1))) / 3, 0, 1); }
  /* The first chapter of a new player: coins never lie among shadows. */
  get fresh_() { return this.novice && this.lvl === 1; }
  /* Seconds between darts and their speed at the present heat. */
  gapT() { const h = this.heat; return (h < 1 ? 0.62 - 0.36 * h : 0.26 / (1 + (h - 1) * 0.45)) / this.size; }
  speed(h = this.heat) { return clamp(165 + 88 * h, 125, 430) * this.size; }
  /* The order of the first eight chapters: first a lively one that needs no explaining, one of the wilder half among the first four, the rest behind. */
  shuffle_() { const mix = a => a.slice().sort(() => Math.random() - 0.5), A = mix([0, 1, 2, 3]), B = mix([4, 5, 6, 7]), head = [A[1], A[2], B[0]]; this.order = this.novice ? [1, 0, 2, 3, 4, 5, 6, 7] : [A[0], ...mix(head), ...mix([A[3], B[1], B[2], B[3]])]; }
  /* The Long One comes at the end of the second chapter and of every fourth after it (the king has the fourth, the eighth ...). */
  chapter() { const q = this.chapter_(); return this.lvl % 4 !== 2 || this.place !== 'field' && this.lvl < 3 ? q : { ...q, waves: [q.waves[0], q.waves[1], 'long'], plan: q.plan ? [q.plan[0], q.plan[1], 0] : undefined }; }
  chapter_() { if (!this.order.length) this.shuffle_(); const q = this.novice && this.lvl === 1 ? FIRST : LEVELS[this.order[this.lvl - 1]]; if (!q) return this.mixed(); if (this.lvl % 4) return q; return { ...q, waves: [q.waves[0], q.waves[1], 'king'], plan: [q.plan[0], q.plan[1], 0] }; }
  /* Whose turn it is in every fourth chapter: the king or the gunner. Without the crown the king comes first, you find it with him. */
  gunNow() { if (this.gunFirst === null) this.gunFirst = this.has.crown && Math.random() < 0.5 ? 0 : 1; return Math.round(this.lvl / 4) % 2 === (this.gunFirst ? 0 : 1); }
  /* What a level is made of: the first eight are written down, every later one is mixed anew round one idea. */
  mixed() {
    const l = this.lvl, seen = this.seen.filter(k => k !== 'king' && k !== 'long'), ok = (a, b) => a !== b && !NEVER.some(m => m.includes(a) && m.includes(b)), pair = () => { const all = []; seen.forEach((a, i) => seen.slice(i + 1).forEach(b => { if (ok(a, b)) all.push(a + '+' + b); })); return this.pick('pairs', all); };
    this.twist = l % 4 ? this.pick('twist', TWISTS) : null; const t = this.twist; return { name: t ? t.name : this.gunNow() ? 'The gunner' : 'The king', say: t ? t.say : 'He is back', waves: t && t.waves || [pair(), this.pick('solo', seen.filter(k => k !== 'maw')), l % 4 ? pair() : 'king'] };
  }
  /* One of a list, and none twice before all others have come. */
  pick(id, all) { let b = (this.bags[id] || []).filter(k => all.includes(k)); if (!b.length) { b = all.slice().sort(() => Math.random() - 0.5); if (b.length > 1 && b[0] === this.bags[id + '!']) b.push(b.shift()); } const k = b.shift(); this.bags[id] = b; this.bags[id + '!'] = k; return k; }
  /* The formations of a wave. With gates only the gates are figures, the other kind comes by itself. */
  plot(kinds, plan) {
    if (kinds[0] === 'king' || kinds[0] === 'long') return []; if (plan) return plan.map(f => this.one(this.allowed(f))); const h = this.heat, own = kinds.includes('walls') ? ['walls'] : kinds.includes('maw') ? ['maw'] : kinds, n = own[0] === 'walls' ? 2 : own[0] === 'maw' ? 2 : h > 1.6 ? 4 : 3;
    return Array.from({ length: n }, (_, i) => { const k = own[i % own.length]; return this.pick(k, OF[k].filter(f => (f !== 'corners' || h > 0.5) && (this.kinds.length < 2 || f !== 'canyon') && this.allowed(f + '|slalom').includes(f))); });
  }
  startWave() {
    const w = this.wave, n = w.n + 1; let i = w.i + 1; if (w.rest) { i = 1; this.lvl++; } if (i === 1 || !this.now_) { this.now_ = this.chapter(); } const L = this.now_; if (i === 1) { this.name = L.name; { const W_ = this.lvl === 1 && WORLD[this.place] && !this.demo ? PLACES[this.place] : L; /* in a place the first words say where you are, and what its toy does */ this.ev.push({ k: 'level', n: this.lvl, name: W_.name, say: W_.say, x: this.p.x, y: this.p.y }); } this.aimGoal(); }
    let kinds = L.waves[i - 1].split('+'), plan = L.plan && L.plan[i - 1]; if (this.lvl <= (this.novice ? 3 : this.M.solo) && kinds.length > 1) { kinds = kinds.slice(0, 1); if (plan) plan = plan.filter(f => f.split('|').some(q => OF[kinds[0]].includes(q))); if (!plan || plan.length < 2) plan = null; } if (!this.novice && (this.M !== MODES.easy || this.lvl > 1) && kinds.length < 2 && i === 2 && kinds[0] !== 'king' && kinds[0] !== 'long') { const b = this.pick('add', [...new Set([...this.seen, 'rain', 'chase', ...(this.lvl > 1 ? ['blasts', 'pounce'] : [])])].filter(k => k !== 'king' && k !== 'long' && k !== kinds[0] && !NEVER.some(m => m.includes(k) && m.includes(kinds[0])))); if (b) { kinds = [kinds[0], b]; plan = null; } }
    const P = WORLD[this.place]; if (P && kinds[0] !== 'king' && (i === 2 || this.lvl === 1 && i === 1)) { kinds = ['place']; const f = () => this.pick('figs', P.figs); plan = i === 1 ? ['lesson', 'snake|vee'] : this.lvl % 2 ? [f(), f(), ...(this.lvl > 2 ? [f()] : [])] : [f(), P.event]; } // the middle wave belongs to the place, and in every second level its great moment
    for (const k of kinds) if (!this.seen.includes(k) && k !== 'place') this.seen.push(k);
    const kind = kinds.join('+'); this.past.unshift(kind); this.kinds = kinds; this.next = {}; kinds.forEach((k, i) => this.next[k] = 0.6 + i * 1.2); this.plan = this.plot(kinds, plan); if (!this.wonder && !this.demo && !this.les && i < 3 && this.lvl >= this.wonderAt && this.plan.length && !kinds.some(k => ['maw', 'flood', 'hand', 'ring', 'place'].includes(k))) { this.wonder = 1; this.plan.push('giant'); } /* the surprise of this run comes at the end of the wave */ this.cues = []; this.formT = n === 1 && !this.teach ? 0 : 0.15; this.perT = Math.min(this.perT, 1);
    if (i === 1) { this.crowned = 0; this.jewelT = PLACES[this.place].jewel ? this.rnd(9, 15) : 0; } this.wave = { n, i, kind, t: 0, breath: false, T: kinds.includes('maw') ? 9.5 : this.plan.length ? 1 + 2.5 * this.plan.length : 8 };
    this.wallV = clamp(185 + 42 * this.heat, 150, 300) * this.size; if (this.fresh_ && n === 1) { this.formT = 0.2; this.hush = 9; }
    if (kinds.includes('maw')) { this.maw = { y: this.H + 70, t: 0, T: this.wave.T - 1.6, h: 'rise', arms: [], next: 2, hurt: 0 }; this.ev.push({ k: 'maw', on: true }); }
    if (i === 1 && kinds[0] === 'spit') this.formT = 1.3; /* first the name of the chapter: they stand where the words are */ if (kinds.includes('flood')) { this.maw = { y: this.H + 70, t: 0, T: 99, h: 'rise', arms: [], next: 99, hurt: 0, flood: 1, surge: null, gather: 0, rise: 0 }; this.formT = 0.9; this.ev.push({ k: 'maw', on: true }); }
    if (kind === 'long') { this.wave.T = 26; this.summon(); }
    if (kind === 'king' && this.gunNow()) { this.name = 'The gunner'; this.wave.T = 30; this.dart(this.W / 2, -150, HALF, 150, 30, { kind: 'king', boss: 'gun', h: 'hunt', hT: 0, hp: 3, hpMax: 3, hurt: 0, n: 0, next: 1.1, what: 'fan', aim: HALF, load: 0, kick: 0, id: ++this.ids, w: 1, in: true }); this.ev.push({ k: 'king', boss: 'gun', x: this.W / 2, y: 0 }); }
    else if (kind === 'king') { this.name = 'The king'; this.wave.T = 24; const h = clamp(this.heat, 0, 4); this.dart(this.W / 2, -44, Math.PI / 2, (78 + 16 * h) * this.size, 30, { kind: 'king', h: 'hunt', hT: 0, hp: 5, hpMax: 5, hurt: 0, spitT: 2.2, id: ++this.ids, w: 0.75 + 0.12 * h, in: true }); this.ev.push({ k: 'king', x: this.W / 2, y: 0 }); }
    this.huntT = this.rnd(3, 6); this.ev.push({ k: 'wave', n, i, kind });
  }
  startBreath() {
    const w = this.wave, rest = w.i >= 3; this.wave = { n: w.n, i: w.i, kind: w.kind, t: 0, breath: true, rest, T: rest ? 4.8 : this.twist && this.twist.pause || this.rnd(2.5, 2.9) }; this.plan = []; this.cues = []; this.hush = 0; this.darkT = 0; if (!rest) { this.offerT = 0.05; this.ev.push({ k: 'breath' }); return; }
    // a level is done: nothing dangerous comes for a while, coins do, and a shield after the first level and every second one after it
    if (this.long && this.long.h !== 'burst') this.long.h = 'leave';
    for (const d of this.darts) if (d.kind === 'king' && !d.gone) this.ev.push({ k: 'kingGone', x: d.x, y: d.y }); if (this.goal && this.goal.done) { if (this.presentT > 0) this.present(); this.presentT = 1.1; }
    { const l = this.lvl, road = FINDS.filter(f => f.set === 'road').find((f, i) => ROAD[i] <= l && !this.has[f.id]); if (this.M === MODES.hard && this.seek('dice', 1, 1.6) || l >= 4 && this.seek('moon', 1, 1.6) || l >= 3 && this.seek('compass', 1, 1.6) || !this.lv.boost && this.seek('hourglass', 1, 1.6) || !this.lv.power && l > 1 && this.seek('candle', 1, 1.6) || road && this.seek(road.id, 0.9, 1.6)) { /* one at most */ } }
    this.add(25 * this.lvl); this.ev.push({ k: 'levelUp', n: this.lvl, name: this.name, fled: w.kind === 'king' && !this.crowned,  x: this.p.x, y: this.p.y }); for (const d of this.darts) { if (d.seg) continue; d.a = Math.atan2(d.y - this.p.y, d.x - this.p.x); const v = 420; d.vx = Math.cos(d.a) * v; d.vy = Math.sin(d.a) * v; d.h = 'tired'; d.hT = 0; d.swept = 1; } for (const b of this.booms) if (!b.done) b.gone = true; this.perils = []; this.grace = Math.max(this.grace, 1.6); this.restT = 0.3; this.rests = 3; if (this.lvl % 2 && !this.shield) this.toolT = 1.3; this.prize = this.lvl % 2 && !this.shield;
  }

  /* ---- danger. Everything enters from outside the screen ---- */
  dart(x, y, a, v, r = this.rnd(5, 8), more) { const d = { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a, r, near: false, s: v, in: false }; if (more) Object.assign(d, more); this.darts.push(d); return d; }
  /* A place just outside one side: 0 ahead, 1 right, 2 behind, 3 left (the sides only in their upper part, because you move forward), and far enough from you. */
  edge(side, far = 170) { const { W, H, p } = this; let x, y; for (let i = 0; i < 8; i++) { const u = Math.random(); [x, y] = side === 0 ? [u * W, -12] : side === 1 ? [W + 12, u * H * 0.62] : side === 2 ? [u * W, H + 12] : [-12, u * H * 0.62]; if (Math.hypot(x - p.x, y - p.y) > far) break; } return [x, y]; }
  /* A dart from a side towards you . */
  shoot(side, v, spread, r, more) { const [x, y] = this.edge(side), q = this.p; return this.dart(x, y, Math.atan2(q.y - y, q.x - x) + this.rnd(-spread, spread), v, r, more); }
  /* ---- what formations are made of ---- */
  /* One that falls straight down with the others of its figure. */
  fall(x, v) { if (x > -8 && x < this.W + 8) this.dart(x, -14, HALF, v, 6.5, { form: 1 }); }
  /* A coin that flies with a figure. */
  gold(x, v, up = 0) { if (this.fresh_) return; if (x > 12 && x < this.W - 12 && this.stars.length < 26) { const s = { x, y: -14 - up, t: 0, row: -1, ride: v }; if (this.clear(s)) this.stars.push(s); if (this.twist && this.twist.gold) this.stars.push({ ...s, y: s.y - 26 }); } }
  /* Coins on the ground, beside the gate that comes now. */
  pathGold(x) { for (let i = 0; i < (this.twist && this.twist.gold ? 4 : 3); i++) this.stars.push({ x: clamp(x, 16, this.W - 16), y: -14 + (1 - i) * 30, t: 0, row: -1 }); }
  /* The place just outside the screen in the direction a from you. */
  rim(a) { const { p, W, H } = this, c = Math.cos(a), s = Math.sin(a), k = Math.min(c > 0.001 ? (W + 13 - p.x) / c : c < -0.001 ? (-13 - p.x) / c : 1e9, s > 0.001 ? (H + 13 - p.y) / s : s < -0.001 ? (-13 - p.y) / s : 1e9); return [p.x + c * k, p.y + s * k]; }
  gate(h) { return clamp(142 - 26 * h, 88, 150) + this.M.gap + (this.lvl < 2 ? 34 : 0) + (this.twist && this.twist.gap || 0); }
  /* A bar with its opening near x: always one that can be reached from where you are, and from the bar before it. */
  gateAt(x, gw) { const p = this.p, y = -14, a = gw / 2 + 10, last = this.walls[this.walls.length - 1], reach = gw / 2 - 16 + (p.y - y) / this.wallV * 130; x = clamp(x, p.x - reach, p.x + reach); if (last && last.y < p.y) { const q = gw / 2 - 12 + (last.y - y) / this.wallV * 210; x = clamp(x, last.gap - q, last.gap + q); } x = clamp(x, a, this.W - a); this.walls.push({ y, gap: x, gw, v: this.wallV }); return x; }
  fuse(h) { return clamp(1.38 - h * 0.13, 1, 1.4) + this.M.warn; }
  /* A blast that ends at x, y. It slides with the ground. still: exactly there, not only when it fits. */
  mine(x, y, R, h, still = 0) { const T = this.fuse(h) + (still > 1 ? 0.3 : 0), v = this.vy * 0.5; x = still ? x : clamp(x, 30, this.W - 30); if (x < -20 || x > this.W + 20 || y > this.H + 30 || y < 60) return; this.booms.push({ x, y: y - v * T, v, t: 0, T, R: R * Math.sqrt(this.size), done: false, at: this.t }); this.ev.push({ k: 'warn', x, y }); }
  swarm(x, y, n) { const id = ++this.ids; for (let i = 0; i < n; i++) this.hunt('pack', x + this.rnd(-34, 34) * (x < 0 || x > this.W ? 0.2 : 1), y + this.rnd(-40, 40), { pack: id, turn: i / n * 6.283, late: i * 0.09 }); }
  duo(easy) { const { W, H, p } = this, y = clamp(p.y - 330, 70, H * 0.34); for (const q of [0, 1]) { const d = this.hunt('chase', q ? W + 12 : -12, y, { pair: 1, w: 1 }), mx = W / 2 + (p.x - W / 2) * 0.86, my = clamp(p.y - 104, y + 60, H), a = Math.atan2(my - d.y, mx - d.x); d.s = 150 * this.size; if (easy) { d.s = Math.hypot(mx - d.x, my - d.y) / 1.9; /* both are there at the same moment */ d.h = 'fly'; d.a = a; d.vx = Math.cos(a) * d.s; d.vy = Math.sin(a) * d.s; } } }
  /* The next formation of this wave, and what of the last ones is still to come. */
  form(d_) {
    if (this.cues.length) { const now = []; this.cues = this.cues.filter(c => (c.t -= d_) > 0 || (now.push(c), false)); now.sort((a, b) => a.o - b.o); for (const c of now) c.f(); } this.formT -= d_; if (this.formT > 0 || !this.plan.length) return;
    if (this.darts.length > 60) { this.formT = 0.4; return; } const w = this.wave, f = this.plan.shift(), last = !this.plan.length, h = this.kinds[0] === 'maw' ? clamp(this.heat - 0.7, 0, 1.5) : this.heat + (last && w.i > 1 ? 0.25 : w.n < 2 ? -0.25 : 0); w.form = f; this.formT = FORMS[f](this, h, (t, f) => this.cues.push({ t, f, o: this.cues.length })) * clamp(1.08 - 0.05 * h, 0.86, 1.1) * (this.teach ? 1.4 : 1); if (!this.kinds.includes('maw')) w.T = last ? w.t + this.formT + clamp(1 - 0.35 * h, 0.4, 1) : Math.max(w.T, w.t + this.formT + 1.5); this.ev.push({ k: 'form', form: f, last });
  }
  /* Adds one piece of a kind and returns the seconds until its next one. */
  spawn(kind) {
    const { W, H, p, M } = this, h = this.heat, g = this.gapT(), v = this.speed(), soft = this.wave.n <= 2 ? 1.25 : 1;
    if (kind === 'rain') { this.shoot(0, v * this.rnd(0.85, 1.2), 0.32); return g * soft; }
    if (kind === 'sides') { this.shoot(Math.random() < 0.5 ? 1 : 3, v * this.rnd(0.85, 1.15), 0.34); return g * soft; }
    if (kind === 'chase') { if (this.hunters('chase') >= clamp(0.8 + 1.4 * h, 1, 6)) return 0.5; this.hunt('chase'); return clamp(2.5 - 0.55 * h, 0.9, 2.8) / this.size; }
    if (kind === 'king') return 99; if (kind === 'spit') { if (this.hunters('spit') >= clamp(0.6 + 0.7 * h, 1, 3)) return 0.5; this.spit(this.rnd(0.2, 0.8) * W, this.one([112, 134, 156]), { rounds: 1 }); return clamp(1.3 - 0.2 * h, 0.7, 1.4); } if (kind === 'sow') { if (this.hunters('sow')) return 0.5; this.sow(this.one([0, 1]), h); return 1.3; } if (kind === 'place') { if (this.hunters('chase') < 0.6 + 0.7 * h && (this.fed = !this.fed)) this.hunt('chase'); else this.shoot(0, v * this.rnd(0.85, 1.1), 0.3); return Math.max(g, 0.2) * 1.2; }
    if (kind === 'pounce') { if (this.hunters('pounce') >= clamp(0.4 + 0.8 * h, 1, 4)) return 0.5; this.hunt('pounce'); return clamp(1.9 - 0.32 * h, 0.85, 2.2) / this.size; }
    if (kind === 'pack') { if (this.hunters('pack') > (h > 1.2 ? 6 : 0)) return 0.8; const [x, y] = this.edge(this.one([0, 0, 1, 3]), 240); this.swarm(x, y, h > 1.4 ? 5 : h > 0.8 ? 4 : 3); return clamp(4.6 - 0.8 * h, 2.4, 5); }
    if (kind === 'maw') { this.shoot(0, Math.min(v, this.speed(1.6)) * this.rnd(0.8, 1), 0.4); return Math.max(g, 0.24) * 2.1; }
    if (kind === 'cross') { // straight lanes, two at a time, now across (from the side further from you), now down
      this.flip = !this.flip; const back = p.x < W / 2, c = (this.flip ? p.y : p.x) + this.rnd(-70, 70);
      for (const o of [-45, 45]) { const u = c + o; if (this.flip) this.dart(back ? W + 12 : -12, clamp(u, 70, H - 15), back ? Math.PI : 0, v * 0.95, 7); else this.dart(clamp(u, 15, W - 15), -12, Math.PI / 2, v * 0.95, 7); } return g * 2.1; }
    if (kind === 'fan') { const [x, y] = this.edge(this.one([0, 0, 1, 3]), 260), a = Math.atan2(p.y - y, p.x - x), n = h > 0.6 ? 3 : 2; for (let i = -n; i <= n; i++) this.dart(x, y, a + i * 0.25, v * 0.9, 6.5); this.ev.push({ k: 'fan' }); return g * 4.4; }
    if (kind === 'ring') { // closes on a point near you; two opposite gaps, so the way out is clear before and after it meets
      const cx = clamp(p.x, W * 0.3, W * 0.7), cy = clamp(p.y, H * 0.3, H * 0.7), R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 16, gap = this.rnd(0, Math.PI), n = 16, wide = clamp(0.62 - h * 0.1, 0.42, 0.7) + M.gap * 0.004;
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, d = Math.abs(((a - gap) % Math.PI + Math.PI * 1.5) % Math.PI - Math.PI / 2); if (d > wide) this.dart(cx + Math.cos(a) * R, cy + Math.sin(a) * R, a + Math.PI, v * 1.05, 6.5); } this.ev.push({ k: 'fan', ring: 1 }); return clamp(3.4 - h * 0.9, 1.7, 3.8); }
    if (kind === 'walls') {
      const gw = clamp(142 - 32 * h, 88, 150) + M.gap + (this.lvl < 2 ? 26 : 0), a = gw / 2 + 10, y = -14, reach = gw / 2 - 16 + (p.y - y) / this.wallV * 130; let x = this.gapX == null ? this.rnd(a, W - a) : this.gapX; x = clamp(clamp(x, p.x - reach, p.x + reach), a, W - a); // you can always get there, even from the top
      this.walls.push({ y, gap: x, gw, v: this.wallV }); this.gapX = clamp(x + this.rnd(-1, 1) * W * 0.62, a, W - a); return Math.max(clamp(2.3 - 0.75 * h, 1.15, 2.7), Math.abs(this.gapX - x) / 230 + 0.7); }
    if (kind === 'blasts') { const wide = Math.random() < 0.65 ? 50 : 150, x = clamp(p.x + this.rnd(-wide, wide), 40, W - 40), T = clamp(1.25 - h * 0.1, 1.1, 1.3) + M.warn, v = this.vy * 0.5, y = clamp(p.y + this.rnd(-wide, wide), 100, H - 40) - v * T; this.booms.push({ x, y, v, t: 0, T, // it slides with the ground and ends where it was meant
         R: this.rnd(58, 78 + 10 * clamp(h, 0, 2)) * Math.sqrt(this.size), done: false, at: this.t }); this.ev.push({ k: 'warn', x, y }); return clamp(1.45 - 0.5 * h, 0.42, 1.8); }
    return 1;
  }
  /* ---- the hunters. They come after you with a limited turning speed, so a sharp turn shakes them off, and two that cross each other crash ---- */
  hunters(kind) { let n = 0; for (const d of this.darts) if (d.kind === kind && d.h !== 'tired') n++; return n; }
  hunt(kind, x, y, more) {
    const { p } = this, h = this.heat; if (x === undefined) [x, y] = this.edge(this.lvl > 6 && Math.random() < 0.16 ? 2 : this.one([0, 0, 0, 1, 3]), 230);
    const v = { chase: clamp(138 + 56 * h, 132, 330), pounce: clamp(205 + 36 * h, 200, 330), pack: clamp(142 + 44 * h, 138, 300) }[kind] * this.size, a = Math.atan2(p.y - y, p.x - x) + this.rnd(-0.3, 0.3);
    return this.dart(x, y, a, v * this.rnd(0.92, 1.08), kind === 'pack' ? 5.5 : kind === 'chase' ? 9 : 8.5, { kind, h: 'come', hT: 0, hD: kind === 'chase' ? this.rnd(3.4, 4.4) + 0.6 * clamp(h, 0, 3) : kind === 'pack' ? this.rnd(3.8, 4.6) : clamp(0.95 - 0.12 * h, 0.58, 1), id: ++this.ids, jumps: h > 1.5 ? 2 : 1, more: 0, w: clamp((kind === 'pack' ? 1.8 : 1.35) + 0.32 * h, 1.3, 3) * (this.place === 'space' ? 0.74 : 1), ...more });
  }
  /* What a hunter does now. d_ is the time of the world. */
  think(d, d_) {
    const { W, H, twin } = this, p = twin || this.p; d.hT += d_; const to = Math.atan2(p.y - d.y, p.x - d.x), D = Math.hypot(p.x - d.x, p.y - d.y), turn = w => { let e = to - d.a; e -= Math.round(e / 6.283185307) * 6.283185307; d.a += clamp(e, -w * d_, w * d_); return Math.abs(e); };
    const go = v => { d.vx = Math.cos(d.a) * v; d.vy = Math.sin(d.a) * v; }, rest = () => { d.h = 'tired'; d.hT = 0; this.ev.push({ k: 'tired', x: d.x, y: d.y, id: d.id }); };
    if (d.swept) return; // sent away at the end of a level
    if (d.blown > 0) { d.blown -= d_; return; }
    if (d.boss) return this.gunner(d, d_, p);
    if (d.kind === 'king') { // slow and heavy. It spits small hunters, and those are what you beat it with
      d.hurt = Math.max(0, d.hurt - d_); d.spitT -= d_; if (d.y < 90 && d.hT < 3) { d.a = 1.5708; go(d.s * 1.5); } else { turn(d.w * (1 + 0.1 * (d.hpMax - d.hp))); go(d.hurt > 0 ? -d.s * 1.6 : d.s * (D > 260 ? 1.5 : 1) * (1 + 0.13 * (d.hpMax - d.hp))); }
      if (d.spitT <= 0 && this.hunters('chase') < 3) { d.spitT = clamp(2.5 - 0.25 * this.heat, 1.5, 2.5); const a = to + this.one([-1, 1]) * this.rnd(1.3, 2.1), q = this.hunt('chase', d.x + Math.cos(a) * d.r, d.y + Math.sin(a) * d.r, { a, h: 'hunt', in: true, kin: 1 }); q.vx = Math.cos(a) * q.s; q.vy = Math.sin(a) * q.s; this.ev.push({ k: 'kingSpit', x: d.x, y: d.y, a }); } return; }
    if (d.h === 'tired') { const k = Math.min(1, d_ * 2.4); d.vx += (0 - d.vx) * k; d.vy += (this.vy * 0.8 + 60 - d.vy) * k; if (d.hT > 0.3) d.a += clamp(1.5708 - d.a, -2 * d_, 2 * d_); return; }
    if (d.kind === 'spit') return this.spitter(d, d_, p); if (d.kind === 'sow') return this.sower(d, d_); if (d.kind === 'heavy') return this.heavy(d, d_, p);
    if (d.h === 'fly') { if (d.hT > 2.6) rest(); return; }
    if (d.kind === 'chase') {
      if (d.h === 'come') { if (d.in && d.hT > 0.35) { d.h = 'hunt'; d.hT = 0; this.ev.push({ k: 'lock', x: d.x, y: d.y, id: d.id }); } return; }
      const e = turn(d.w * clamp(0.3 + d.hT * 1.6, 0.3, 1)), end = d.hD - d.hT; go(d.s * (1.08 - 0.42 * Math.min(1, e / 1.6)) * (end < 0.8 ? 1.12 : 1) * (this.place === 'storm' ? 1 + 0.26 * Math.sin(d.hT * 7 + d.id) : this.place === 'lava' ? 0.9 + 0.07 * d.hT : this.place === 'space' ? 1.1 : 1)); /* storm: in jerks. lava: hotter and hotter. space: fast and wide */ if (end <= 0) rest(); return; // slower in a sharp turn, a last effort at the end
    }
    if (d.kind === 'pack') { // each one wants its own place round you, and the circle closes
      if (d.h === 'come') { if (d.in && d.hT > 0.3) { d.h = 'hunt'; d.hT = 0; if (!d.late) this.ev.push({ k: 'lock', x: d.x, y: d.y, id: d.id, pack: 1 }); } return; }
      const u = clamp(d.hT / 2.6, 0, 1), R = 120 * (1 - u), q = d.turn + d.hT * 0.5, tx = p.x + Math.cos(q) * R, ty = p.y + Math.sin(q) * R; let e = Math.atan2(ty - d.y, tx - d.x) - d.a; e -= Math.round(e / 6.283185307) * 6.283185307; d.a += clamp(e, -d.w * d_, d.w * d_); go(d.s * (1.05 - 0.35 * Math.min(1, Math.abs(e) / 1.6))); if (d.hT > d.hD) rest(); return;
    }
    if (d.h === 'come') { turn(2.4); go(d.s * clamp((D - 120) / 140, 0.25, 1)); if (d.in && d.x > 16 && d.x < W - 16 && d.y > 50 && d.y < H - 16 && (D < 215 || d.hT > 2.4)) { d.h = 'aim'; d.hT = 0; this.ev.push({ k: 'aim', x: d.x, y: d.y, id: d.id }); } return; }
    if (d.h === 'aim') { const k = Math.min(1, d_ * 9); d.vx -= d.vx * k; d.vy -= d.vy * k; if (d.more > 0) { d.more -= d_; d.hT = Math.min(d.hT, 0.05); } if (d.hT < d.hD - 0.17) turn(9); if (d.hT >= d.hD) { d.h = 'leap'; d.hT = 0; d.near = false; go(clamp(440 + 80 * this.heat, 430, 760) * this.size); this.ev.push({ k: 'leap', x: d.x, y: d.y, a: d.a, id: d.id }); } return; }
    if (d.h === 'leap' && d.hT > 0.5) { const v = Math.hypot(d.vx, d.vy) * (1 - Math.min(1, d_ * 6)); go(v); if (v < 130) { if (--d.jumps > 0 && d.x > 0 && d.x < W && d.y > 40 && d.y < H) { d.h = 'aim'; d.hT = 0; d.hD = 0.55; this.ev.push({ k: 'aim', x: d.x, y: d.y, id: d.id }); } else rest(); } }
  }
  /* ---- The Long One: shadows that have joined head to tail. It follows you, and its body goes exactly where its head went. Draw a loop: its head hits its own body, and it bursts from there to the tail.
     Every second it grows by two or three, so it is worth more, and there is less room. Its body is made of darts with `seg`, so everything that breaks a shadow also cuts it. */
  summon() {
    const x = clamp(this.p.x + this.one([-1, 1]) * 90, 60, this.W - 60), L = this.long = { x, y: -20, a: HALF, way: [], n: 13, t: 0, h: 'hunt', s: (this.novice ? 146 : 164 + 9 * clamp(this.heat, 0, 4)) * this.size, segs: [], cut: 0 };
    for (let i = 0; i < 80; i++) L.way.push([x, -20 - i * 5]); this.ev.push({ k: 'long', x, y: 0 });
  }
  /* It lets go: what is left of it are loose shadows that fall behind. */
  loose() { for (const d of this.long.segs) { d.seg = 0; d.kind = undefined; d.a = HALF; d.vy = 120; d.s = 120; } this.long = null; this.wave.T = Math.min(this.wave.T, this.wave.t + 1.4); }
  longStep(dt, d_) {
    const L = this.long, { p, W, H } = this, STEP = 5, GAP = 18; if (!L) return;
    if (L.h === 'burst') { /* one after the other, from the bite to the tail, then the head */
      L.t += dt; while (L.next.length && L.t > L.at) { const d = L.next.shift(); L.at += Math.max(0.022, 0.05 - 0.001 * L.i); L.i++; if (d.gone) continue; d.gone = true; this.ev.push({ k: 'bite', x: d.x, y: d.y, i: L.i, n: L.pops, r: d.r }); if (L.i % 2) this.stars.push({ x: d.x, y: d.y, t: -0.1, fly: 1, v: 30 }); }
      if (!L.next.length) { const n = L.pops, pts = 0.25 * n * n; this.add(pts); this.longest = Math.max(this.longest, n); this.did.long = (this.did.long || 0) + 1; this.warm(0.4); this.long = null; this.grace = Math.max(this.grace, 0.8); this.presentT = 1.2; this.ev.push({ k: 'longDown', x: L.x, y: L.y, n, pts: pts * POINTS * (this.dbl > 0 ? 2 : 1) }); this.wave.T = Math.min(this.wave.T, this.wave.t + 1.8); }
      return; }
    const S = L.segs, busy = this.on.fly > 0 || this.on.works > 0 || this.on.rush > 0 || this.on.big > 0 || this.hole; if (busy && !S.length) { this.wave.t = 0; return; } /* it waits until your boost is over */ if (this.hole) return this.loose();
    for (let i = 0; i < S.length && i < 8; i++) { const d = S[i]; d.stun = d.blown = d.gold = 0; d.stuck = d.lick = d.spin = d.aimed = null; } /* its neck is too strong for a boost or a power: only its own bite ends it */
    let cut = S.findIndex(d => d.gone || d.stun > 0 || d.stuck || d.lick || d.spin || d.blown > 0); /* a boost or a power took a piece: all behind it is gone too */
    if (cut >= 0) { for (const d of S.splice(cut)) { if (!d.gone && !d.stun && !d.stuck && !d.lick) this.kill(d, 'pal', 4); d.seg = 0; } L.n = S.length; }
    L.t += d_; if (this.wave.breath || L.t > 24) L.h = 'leave'; const T = this.twin || p, leave = L.h === 'leave'; let e = (leave ? Math.atan2(-200 - L.y, L.x < W / 2 ? -60 : 60) : Math.atan2(T.y - L.y, T.x - L.x)) - L.a; e -= Math.round(e / 6.283185307) * 6.283185307;
    const w = L.w = L.s / 62; /* how sharply it can turn: slow or fast, its loop is always as wide */ L.a += clamp(e, -w * d_, w * d_); L.e = e; const v = L.s * (leave ? 1.5 : 1 + 0.028 * L.t) * d_; L.x += Math.cos(L.a) * v; L.y += Math.sin(L.a) * v; L.cut += v;
    const go = this.vy * 0.1 * d_; if (go) for (const q of L.way) q[1] += go; L.y += go; while (L.cut >= STEP) { L.cut -= STEP; L.way.unshift([L.x - Math.cos(L.a) * L.cut, L.y - Math.sin(L.a) * L.cut]); }
    if (!leave && L.t > 1.2) L.n = Math.min(50, L.n + 2.2 * d_); const n = Math.floor(L.n), far = Math.ceil(n * GAP / STEP) + 4; if (L.way.length > far) L.way.length = far;
    while (S.length < n) { const q = L.way[Math.min(L.way.length - 1, Math.round(S.length * GAP / STEP))], d = this.dart(q[0], q[1], 0, 0, 10, { seg: 1, kind: 'long', in: true, near: true, i: S.length }); S.push(d); if (L.t > 0.2) this.ev.push({ k: 'join', x: d.x, y: d.y, n: S.length }); }
    for (let i = 0; i < S.length; i++) { const d = S[i], u = i * GAP / STEP + L.cut / STEP - (i ? 0 : L.cut / STEP), k = Math.floor(u), f = u - k, a = L.way[Math.min(k, L.way.length - 1)], b = L.way[Math.min(k + 1, L.way.length - 1)]; d.x = i ? a[0] + (b[0] - a[0]) * f : L.x; d.y = i ? a[1] + (b[1] - a[1]) * f : L.y; d.a = Math.atan2(a[1] - b[1], a[0] - b[0]); d.vx = i ? 0 : Math.cos(L.a) * L.s; d.vy = i ? 0 : Math.sin(L.a) * L.s; d.r = i ? 13.5 - 7 * i / S.length : 21; }
    if (leave) { if (S.every(d => d.y < -20 || d.x < -20 || d.x > W + 20)) { for (const d of S) d.gone = true; this.long = null; this.ev.push({ k: 'longGone' }); this.wave.T = Math.min(this.wave.T, this.wave.t + 0.6); } return; }
    if (L.t > 1) for (let i = 6; i < S.length; i++) if (Math.hypot(S[i].x - L.x, S[i].y - L.y) < S[i].r + 12) { /* the bite */ L.h = 'burst'; L.t = L.at = 0; L.i = 0; L.pops = S.length; L.next = [...S.slice(i), ...S.slice(0, i).reverse()]; for (const d of S) d.done_ = 1; this.grace = Math.max(this.grace, 1.6); this.ev.push({ k: 'loop', x: L.x, y: L.y, n: S.length }); return; }
  }
  /* Two shadows meet: both are gone. The reward grows with every crash in a row. */
  wreck(x, y, a, ...all) { this.wrecks = this.wreckT > 0 ? this.wrecks + 1 : 1; this.wreckT = 2.2; const n = this.wrecks, m = Math.min(7, n), worth = 2.5 * m * (m + 1); this.streak = Math.max(this.streak, n); for (const d of all) d.gone = true; this.did.crash = (this.did.crash || 0) + 1; this.mark('crash'); if (this.les && this.les.n === 2 && !this.les.done) this.win(); if (n >= 3) this.seek('tooth'); if (all.some(d => d.kind === 'pounce')) this.seek('hook', 0.7); if (all.some(d => d.kind === 'pack')) this.packed(); this.add(worth); this.charge(0.08); this.warm(0.11 + 0.02 * Math.min(4, n)); for (let i = 0; i < Math.min(4, 1 + n); i++) this.stars.push({ x: x + this.rnd(-12, 12), y: y + this.rnd(-12, 12), t: -0.12 - i * 0.05, fly: 1, v: 40 }); this.ev.push({ k: 'crash', x, y, a, n, pts: worth * POINTS }); }
  packed() { if (++this.lv.pack >= 4) this.seek('bone', 0.6); }
  /* The king takes a blow: five and he is beaten. */
  smack(k, how) {
    if (k.gone || k.hurt > 0) return; k.hurt = 0.55; k.hp--; k.r = (k.boss ? 24 : 20) + 2 * k.hp; const a = Math.atan2(k.y - this.p.y, k.x - this.p.x); this.add(8); if (k.hp > 0) { this.ev.push({ k: 'kingHit', x: k.x, y: k.y, hp: k.hp, a, how, boss: k.boss }); return; }
    k.gone = true; this.crowned = 1; this.warm(0.3); this.did.king = (this.did.king || 0) + 1; this.add(40 + 10 * this.lvl); for (let i = 0; i < 18; i++) this.stars.push({ x: k.x + this.rnd(-34, 34), y: k.y + this.rnd(-34, 34), t: -0.25 - i * 0.03, fly: 1, v: 30 }); this.ev.push({ k: 'kingDown', x: k.x, y: k.y, boss: k.boss }); this.jewel(k); this.presentT = 1.5; if (!k.boss) this.seek('crown', 1, 1.4); this.wave.T = Math.min(this.wave.T, this.wave.t + 1.6); this.grace = Math.max(this.grace, 0.8);
  }
  charge(n) { if (this.act > 0 || this.les || this.demo || this.pw >= 1) return; this.pw = Math.min(1, this.pw + n); if (this.pw >= 1) this.ev.push({ k: 'full', pal: this.pal, x: this.p.x, y: this.p.y }); }
  /* He said (30 December): "they crash themselves without any reason even if i am not there". 4 of 10 crashes were further than 200 from the finger. Now two shadows only crash when you made them: close to you, after your own throw or gust, or on your decoy. Further away they swerve and miss each other. */
  yours(x, y, ...all) { if (this.on.fly > 0) return false; /* you are up in the sky */ return Math.hypot(x - this.p.x, y - this.p.y) < YOURS || !!this.twin || all.some(d => d.slung > this.t || d.blown > 0 || d.shoved || d.h === 'fly'); }
  /* Hunters keep a little apart when they swim side by side, and crash when their ways cross. */
  crowd(d_) {
    const A = this.darts; this.wreckT -= d_; for (let i = 0; i < A.length; i++) { const d = A[i]; if (d.gone || d.spin || !d.in || !HUNTS[d.kind] && !(d.slung > this.t) || d.h === 'tired' && !d.shoved && !(d.blown > 0) || d.stuck || d.stun > 0) continue;
      for (let j = 0; j < A.length; j++) { const o = A[j]; if (o === d || o.gone || o.spin || !o.in || d.gone || o.stuck || o.from === d && this.t - o.born < 0.9 || d.from === o && this.t - d.born < 0.9) continue; const x = d.x - o.x, y = d.y - o.y; if ((x > 90 || x < -90 || y > 90 || y < -90) && !d.kin && !o.kin) continue; const R = Math.hypot(x, y); if (d.kin && o.kind === 'king') { if (R > 82) d.kin = 0; continue; } if (o.kin && d.kind === 'king') { if (R > 82) o.kin = 0; continue; } const mine = d.kind === 'king' || o.kind === 'king' || this.yours((d.x + o.x) / 2, (d.y + o.y) / 2, d, o); if (!mine && R < 90 && HUNTS[d.kind] && HUNTS[o.kind]) { /* both turn to their right, so they pass */ const q = (90 - R) / 90, w = Math.atan2(-y, -x) - d.a, e = Math.atan2(Math.sin(w), Math.cos(w)); if (Math.abs(e) < 1.6) d.a -= (e > -0.15 ? 5 : -5) * q * d_; d.x += (x * 60 - y * 90) / (R || 1) * q * d_; d.y += (y * 60 + x * 90) / (R || 1) * q * d_; }
        if (R > 52) continue;
        if (d.kind === 'king' || o.kind === 'king') { const K = d.kind === 'king' ? d : o, q = K === d ? o : d; if (R < K.r + q.r + 2 && !(K.hurt > 0)) { this.wreck(q.x, q.y, Math.atan2(q.y - K.y, q.x - K.x), q); this.smack(K, 'crash'); } if (d.gone) break; continue; } const same = d.pack && d.pack === o.pack, rel = Math.hypot(d.vx - o.vx, d.vy - o.vy);
        if (mine && R < d.r + o.r + 6 && !same && (rel > d.s * 0.42 || this.twin)) { this.wreck((d.x + o.x) / 2, (d.y + o.y) / 2, Math.atan2(y, x), d, o); break; }
        if (R < 40 && HUNTS[o.kind]) { const k = (40 - R) / 40 * (same ? 210 : 120) * d_ / (R || 1); d.x += x * k; d.y += y * k; } }
      if (d.gone) continue; for (const w of this.walls) if (!w.gone && Math.abs(w.y - d.y) < 12 && Math.abs(d.x - w.gap) > w.gw / 2 - 2) { if (this.yours(d.x, d.y, d)) { this.wreck(d.x, d.y, d.a, d); break; } /* far from you it waits behind the wall */ d.y = w.y + (d.y < w.y ? -13 : 13); d.x += Math.sign(w.gap - d.x) * 60 * d_; } }
  }
  /* The great shadow behind you: it follows from below and its arms reach for you. */
  rear(dt, d_) {
    const m = this.maw, { H, p } = this; if (!m) return; m.t += d_; if (m.h !== 'sink' && (m.t > m.T || (this.wave.breath && m.t > 1 && !m.surge))) { m.h = 'sink'; m.arms = m.arms.filter(q => q.t > q.T); this.ev.push({ k: 'maw', on: false }); }
    if (m.h === 'sink') { m.y += 240 * dt; if (m.y > H + 80) { this.maw = null; this.seek('pearl', 0.8); return; } }
    else if (m.flood) this.floodStep(m, dt, d_); else { const top = clamp(p.y + 200 - 13 * clamp(this.heat, 0, 4), H * 0.62, H * 0.88), v = 78 + 12 * this.heat; if (d_ > 0) m.y += clamp(top - m.y, -v * d_, 60 * d_); if (m.y < H * 0.9) m.h = 'stay';
      m.next -= d_; if (m.next <= 0 && m.y < H * 0.92 && m.t < m.T - 1) { m.next = clamp(2.1 - 0.25 * this.heat, 1.45, 2.1); const n = this.heat > 1.8 && Math.random() < 0.4 ? 2 : 1; for (let i = 0; i < n; i++) { const x = clamp(p.x + (i ? this.one([-95, 95]) : this.rnd(-28, 28)), 24, this.W - 24); m.arms.push({ x, t: 0, T: clamp(1.05 - 0.1 * this.heat, 0.76, 1.05), v: 0, up: clamp(m.y - p.y + this.rnd(50, 120), 170, 380) }); this.ev.push({ k: 'arm', x, y: m.y }); } } }
    for (const q of m.arms) { const was = q.t < q.T; q.t += d_; const u = q.t - q.T; if (was && u >= 0) this.ev.push({ k: 'armUp', x: q.x, y: m.y, up: q.up }); q.v = u < 0 ? 0 : u < 0.17 ? 1 - Math.pow(1 - u / 0.17, 3) : u < 0.36 ? 1 : Math.max(0, 1 - (u - 0.36) / 0.4); q.done = u > 0.78; } if (m.arms.some(q => q.done)) m.arms = m.arms.filter(q => !q.done);
  }
  /* Does it touch you? */
  caught() { const m = this.maw, { p, r } = this; if (!m) return null; if (p.y + r - 4 > m.y) return { x: p.x, y: p.y + 14, a: -Math.PI / 2, r: 11, maw: 1 }; for (const q of m.arms) if (q.v > 0.1 && Math.abs(q.x - p.x) < 7 + 9 * Math.min(1, Math.max(0, p.y - (m.y - q.up * q.v)) / 70) + r - 3 && p.y + r > m.y - q.up * q.v) return { x: q.x, y: p.y + 14, a: -Math.PI / 2, r: 11, maw: 1 }; return null; }

  /* The clock of waves and breaths. d_ is the world's time, which orbs slow or stop. */
  flow(dt, d_) {
    const w = this.wave; if (this.on.rush > 0 || this.on.big > 0) return; /* while you eat, the wave waits and food comes past */ if (this.quiet > 0) { this.quiet -= dt; if (!w.breath) return; }
    w.t += dt * (!w.breath && this.safe ? 0.6 : 1); // a universe in which nothing can hurt you does not use up the whole wave
    if (w.rest) { this.restT -= dt; if (this.restT <= 0 && this.rests > 0) { this.restT = 1.1; this.rests--; this.row(); } if (this.prize) { this.toolT -= dt; if (this.toolT <= 0) { this.prize = false; const o = { k: 'shield', x: clamp(this.p.x + this.rnd(-60, 60), 60, this.W - 60), y: -30, t: 0 }; this.tools.push(o); this.toolT = this.rnd(10, 14); this.ev.push({ k: 'tool', tool: 'shield', x: o.x, y: o.y }); } } }
    if (w.breath) { if (w.t >= w.T) this.startWave(); return; }
    if (w.t >= w.T && !this.plan.length && !this.cues.length) return this.startBreath();
    this.form(d_); const thin = this.teach && this.t < 12 ? 2.2 : 1, gates = this.kinds.includes('walls') && this.kinds.length > 1;
    this.hush = Math.max(0, this.hush - d_); if (w.T - w.t > 0.8 && !(this.hush > 0)) for (const k of this.kinds) { const load = k === 'king' ? 1 : gates && k !== 'walls' ? 1.5 : LOOSE[k]; if (!load) continue; this.next[k] -= d_; if (this.next[k] <= 0) this.next[k] = this.spawn(k) * load * thin; }
    if (this.lvl > 5 && this.kinds[0] !== 'king' || this.on.decoy > 0 || this.M === MODES.hard) { this.huntT -= d_; if (this.huntT <= 0) { this.huntT = this.on.decoy > 0 ? 0.9 : this.rnd(7, 10) / (1 + 0.18 * clamp(this.heat, 0, 4)); if (!this.kinds.some(k => HUNTS[k] || k === 'ring' || k === 'blasts') || this.on.decoy > 0) { if (this.hunters('chase') < (this.on.decoy > 0 ? 5 : 1 + this.heat)) this.hunt('chase'); } } } // one hunter now and then, from the fourth level on
  }
  /* While you eat, lines of food pass near you: follow a line with your finger. */
  feed(dt) {
    const { on, W, H, p } = this; this.fileT -= dt; if (this.fileT > 0) return;
    if (on.rush > 0.55) { if (this.rushT < 0.2) return; /* lines that come down the road at you: an arrow, a file, a slope. One swerve goes through all of it */
      this.fileT = 0.6; const k = this.files++ % 3, n = 6, q = this.one([-1, 1]), half = k === 1 ? 24 : 70, x = clamp(p.x + this.rnd(-120, 120), half + 24, W - half - 24); for (let i = 0; i < n; i++) { const u = i - (n - 1) / 2, a = k === 0 ? [(i % 2 ? 1 : -1) * Math.ceil(i / 2) * 29, Math.ceil(i / 2) * 34] : k === 1 ? [q * 20 * Math.sin(i * 1.1), i * 40] : [q * u * 28, i * 26]; this.dart(x + a[0], -20 - a[1], HALF, 215 * this.size, 7.5, { food: 1, in: true }); } return; }
    if (on.big > 0.9) { /* pins: a triangle of six comes at you, its point ahead. Hit one and it takes the others with it */
      this.fileT = 0.85; const x = clamp(p.x + (this.files++ ? this.rnd(-150, 150) : 0), 70, W - 70), v = 230 * this.size; for (let r = 0; r < 3; r++) for (let i = 0; i <= r; i++) this.dart(x + (i - r / 2) * 34, -16 - r * 30, Math.PI / 2, v, 8, { food: 1, in: true }); return; }
  }

  /* ---- boosts ---- */
  /* Shows two different ones, or a single gift. Nothing comes twice before the others have come. */
  offer(gift = false) {
    const { W, H } = this, can = k => this.pool.includes(k) && !(this.on[k] > 0) && k !== this.last, draw = not => { let b = (this.bag || []).filter(k => can(k) && k !== not); if (!b.length) { b = this.bag = KEYS.filter(can).sort(() => Math.random() - 0.5); b = b.filter(k => k !== not); } const k = b[0]; if (k) this.bag = this.bag.filter(q => q !== k); return k; };
    let a; if (this.first && can(this.first)) { a = this.first; this.first = null; } else a = draw(); const b = gift ? null : draw(a); if (!a) return; const flip = Math.random() < 0.5;
    this.orbs = []; [a, b].forEach((k, i) => { if (k) this.orbs.push({ k, x: W * ((i === 0) === flip ? 0.27 : 0.73), y: -46, t: 0, life: 60, v: H / 4.2, kind: !this.knows(k) }); });
    this.stars = this.stars.filter(s => this.clear(s)); this.ev.push({ k: 'offer' });
  }
  clear(s) { return this.orbs.every(o => Math.hypot(s.x - o.x, s.y - o.y) > 95); }
  take(o) {
    const k = o.k, { on, full, p, W, H } = this, both = Object.keys(on).length > 0; this.orbs = []; this.last = k; if (!o.own) { this.taken++; this.used[k] = (this.used[k] || 0) + 1; this.add(5); this.lv.boost++; this.mark('boost'); } { const id = { rush: 'wheel', boomer: 'crystal', big: 'cookie', fly: 'mask', bolt: 'bulb', decoy: 'mirror' }[k]; if (id) this.seek(id, 0.6, 1.1); } this.tools = [];
    on[k] = full[k] = this.secs(k); if (both) for (const q in on) { on[q] = Math.max(on[q], 4); full[q] = Math.max(full[q], on[q]); }
    if (this.wave.breath) { this.wave.T = Math.min(this.wave.T, this.wave.t + 0.5); } // you chose: here comes the next wave
    this.ev.push({ k: 'orb', orb: k, x: o.x, y: o.y, both }); this.grace = Math.max(this.grace, o.kind ? 1.6 : 0.6); // kind: your very first time with it
    if (k === 'rush' || k === 'big') { this.bites = 0; this.files = 0; this.fileT = 0; }
    if (k === 'rush') { for (const q of this.stars) q.fly = 1; this.coinT = 0.2; this.rushT = 0; }
    if (k === 'decoy') { this.twin = { x: p.x, y: p.y, a: -Math.PI / 2, t: 0 }; this.huntT = 0.4; for (const d of this.darts) if (HUNTS[d.kind] && d.h === 'hunt') d.hT = 0; }
    if (k === 'hole') this.hole = { x: clamp(p.x * 0.4 + W * 0.3, 90, W - 90), y: clamp(p.y - 235, 170, H * 0.5), t: 0, r: 34, n: 0, gulp: 0 }; /* ahead of you, where they come from */
    this.begin(k);
  }
  /* What a boost has in its hands when it starts. The demos use it too. */
  begin(k) {
    const { p } = this, s = this.power_(k); if (k === 'bolt') this.zapT = 0.35; if (k === 'swing') this.ball = this.newBall(); if (k === 'beam') { this.beamT = 0; this.beamH = null; } if (k === 'bombs') this.mineT = 0.15; if (k === 'wind') this.gustT = 0;
    if (k === 'crowd') this.crowdOf = Array.from({ length: 6 + 2 * s }, (_, i) => ({ x: p.x, y: p.y, a: i / (6 + 2 * s) * 6.2832, i, go: 0, cd: 0.4 + i * 0.12, at: null }));
    if (k === 'boomer') { this.cutN = 0; this.rangs = Array.from({ length: s > 1 ? 2 : 1 }, (_, i) => ({ i, u: i ? -0.55 : -0.12, n: 0, s: i ? 1 : -1, x: p.x, y: p.y, x0: p.x, y0: p.y, a: -HALF, L: 0, T: 1, hit: 0, turn: 0 })); }
    if (k === 'fly') { /* the first coins lie right before you, so you see at once where to go */ this.flyT = 0; const A = this.skyA(), top = this.box ? this.box.y0 : -16; this.skyP = Math.asin(clamp((p.x - mid_(this)) / A, -1, 1)); let i = 0; for (let y = p.y - 120; y > top; y -= 44) { this.skyP += 0.3; this.skyCoin(y, -0.4 - 0.035 * i++); } this.skyT = 0; }
    if (k === 'gun') { this.gunT = 0.3; this.gunN = 0; }
    if (k === 'works') this.worksT = 0.35;
  }
  /* How long a boost lasts with your steps, and how strong it is: 0, 1 or 2. */
  secs(k) { return lastsFor(k, this.steps[k] || 0); }
  power_(k) { return strongAt(this.steps[k] || 0); }
  /* How far you reach in Big. */
  bigR() { const s = 6 * this.power_('big'); return Math.min(62 + s, 31 + s + 1.7 * this.bites); }
  endOrb(k) {
    const { on, p } = this; delete on[k]; delete this.full[k]; if (!this.safe) this.grace = Math.max(this.grace, ORBS[k].safe ? 0.9 : 0.5);
    if (k === 'boomer') this.rangs = []; if (k === 'fly') { for (const q of this.stars) if (q.sky) { q.sky = 0; delete q.ride; } this.blow(p.x, p.y, 140, 'fly', 5); this.ev.push({ k: 'land', x: p.x, y: p.y }); } if (k === 'works') for (let i = 0; i < 5; i++) this.launch(p.x, p.y, -HALF + (i - 2) * 0.42);
    if (k === 'rush' || k === 'big') { this.blow(p.x, p.y, k === 'rush' ? 150 : 120 + 3 * this.bites, k, 5); for (const d of this.darts) if (d.food && !d.gone) { if (k === 'rush' && d.y > 0) this.kill(d, 'rush', 1); else d.gone = true; } if (k === 'rush') for (const d of this.darts) if (HUNTS[d.kind] && d.kind !== 'king') { d.h = 'tired'; d.hT = 0; } }
    if (k === 'decoy') { const s = this.power_(k), t = this.twin; if (s && t) { const R = 70 + 50 * s; this.blow(t.x, t.y, R, 'decoy', 8, true); this.ev.push({ k: 'mine', x: t.x, y: t.y, R }); } this.twin = null; } if (k === 'swing') this.ball = null; if (k === 'hole') { const h = this.hole; for (const d of this.darts) { if (d.spin) { d.gone = true; h.n++; this.add(1); } d.pull = 0; } this.hole = null; this.ev.push({ k: 'holeOut', x: h.x, y: h.y, n: h.n }); if (h.n) this.fountain(h.x, h.y, Math.min(22, 3 + h.n)); } if (k === 'crowd') this.crowdOf = null; if (k === 'big') this.ev.push({ k: 'full_belly', x: p.x, y: p.y, n: this.bites }); this.ev.push({ k: 'orbEnd', orb: k });
  }
  /* ---- Boomerang: it flies out in a wide bow and comes back to where you ARE, so you bend its way home with your finger. It cuts on both ways. Caught, it flies again at once, a little further ---- */
  cast(q) {
    const { p } = this, l = Math.hypot(this.pv.x, this.pv.y), L = q.L = (205 + 65 * Math.min(1, this.power_('boomer')) + 18 * Math.min(6, q.n)) * (this.demo ? 0.72 : 1); q.T = 0.6 + L * 0.0012; q.u = 0; q.s = -q.s; q.x0 = p.x; q.y0 = p.y; q.a = l > 220 ? Math.atan2(this.pv.y, this.pv.x) : -HALF;
    let b = null, m = L + 60; for (const d of this.darts) if (!d.gone && d.in && !this.rangs.some(o => o !== q && o.at === d)) { const D = Math.hypot(d.x - p.x, d.y - p.y); if (D < m) { m = D; b = d; } } q.at = b;
    if (b) { /* turned so that the way out goes through the nearest one, where it will be then */ let u = 0.1; for (let i = 0; i < 2; i++) { const x = b.x + b.vx * u * q.T - p.x, y = b.y + b.vy * u * q.T - p.y, D = Math.hypot(x, y); let lo = 0.02, hi = 0.5; for (let j = 0; j < 9; j++) { u = (lo + hi) / 2; const [f, w] = this.bow_(q, u); if (Math.hypot(f, w) < D) lo = u; else hi = u; } const [f, w] = this.bow_(q, u); q.a = Math.atan2(y, x) - Math.atan2(w, f); } }
    this.ev.push({ k: 'cast', x: p.x, y: p.y, a: q.a, n: q.n, s: q.s });
  }
  /* Its bow: how far ahead and how far to the side it is at u, 0 to 1. */
  bow_(q, u) { return [q.L * Math.sin(u * Math.PI), q.s * q.L * 0.3 * Math.sin(u * 6.2832)]; }
  rangsFly(dt) {
    const { p, W, H } = this; for (const q of this.rangs) {
      q.hit = Math.max(0, q.hit - dt * 6); q.turn += q.s * dt * 19; if (q.u < 0) { q.u += dt; q.x = p.x; q.y = p.y; if (q.u >= 0) this.cast(q); continue; }
      q.u += dt / q.T; if (q.u >= 1) { q.n++; q.u = -0.07; q.x = p.x; q.y = p.y; this.ev.push({ k: 'catch', x: p.x, y: p.y, n: q.n }); continue; }
      const [f, w] = this.bow_(q, q.u), e = q.u * q.u * (3 - 2 * q.u), c = Math.cos(q.a), s = Math.sin(q.a); q.x = clamp(q.x0 + (p.x - q.x0) * e + c * f - s * w, 8, W - 8); q.y = clamp(q.y0 + (p.y - q.y0) * e + s * f + c * w, 20, H - 8);
      const cut = (o, r) => { if (Math.hypot(o.x - q.x, o.y - q.y) > r + 26) return; q.hit = 1; this.kill(o, 'boomer', 8); if (o.gone && ++this.cutN % 4 === 0) this.stars.push({ x: o.x, y: o.y, t: 0, fly: 1, v: 40 }); };
      for (const d of this.darts) if (!d.gone && d.in) cut(d, d.r); for (const b of this.booms) if (!b.gone && !b.done) cut(b, 14); for (const o of this.walls) if (!o.gone && Math.abs(o.y - q.y) < 22 && Math.abs(q.x - o.gap) > o.gw / 2 - 14) { q.hit = 1; this.kill(o, 'boomer', 5); } }
  }
  /* ---- Fly: small wings, and you are above it all. Nothing down there can reach you. Coins lie in the sky in one long swing that a finger likes to follow. You land with a thump that clears the ground round you ---- */
  high() { const l = this.on.fly; if (!(l > 0)) return 0; const u = Math.min(1, this.flyT / 0.5); return u * u * (3 - 2 * u) * Math.min(1, l / 0.28); }
  skyA() { return this.box ? (this.box.x1 - this.box.x0) * 0.33 : this.W * 0.33; }
  skyCoin(y, t = 0) { const A = this.skyA() * Math.sin(this.skyP), v = (this.demo ? 150 : 250) * this.size, one = q => this.stars.push({ x: mid_(this) + A * q, y, t, row: -1, sky: 1, ride: v }); one(1); if (this.power_('fly') && Math.abs(A) > 16) one(-1); return v; }
  flying(dt) { this.flyT += dt; if (this.on.fly < 1.6) return; this.skyT -= dt; if (this.skyT <= 0) { this.skyP += 0.3; const v = this.skyCoin(this.box ? this.box.y0 : -16); this.skyT += 44 / v; if (this.skyT < 0) this.skyT = 0.02; } }

  /* ---- Shots: two small guns at your sides. They fire up the road by themselves, you choose where by moving. A shot bends a little to what is near its way. The king and walls need a few ---- */
  shooting(dt) {
    const { p, W } = this, s = this.power_('gun'), small = this.demo ? 0.72 : 1;
    if (this.on.gun > 0) { this.gunT -= dt; if (this.gunT <= 0) { this.gunT += 0.112; if (this.gunT < 0) this.gunT = 0; const n = this.gunN++, o = n % 2 ? 1 : -1, go = (q, a) => this.pellets.push({ x: p.x + q * 25, y: p.y - 26, a: -HALF + a, t: 0 }); if (s) { go(-1, 0); go(1, 0); } else go(o, 0); if (s > 1 && n % 2) { go(-1, -0.3); go(1, 0.3); } this.ev.push({ k: 'gun', o: s ? 0 : o, n, x: p.x, y: p.y }); } }
    for (const q of this.pellets) { q.t += dt; let best = null, D = 230; for (const d of this.darts) if (!d.gone && d.in) { const dx = d.x - q.x, dy = d.y - q.y, l = Math.hypot(dx, dy); if (l < D) { let e = Math.atan2(dy, dx) - q.a; e -= Math.round(e / 6.283185307) * 6.283185307; if (Math.abs(e) < 0.62) { D = l; best = e; } } } if (best !== null) q.a += clamp(best, -3.4 * dt, 3.4 * dt);
      const v = 860 * small * dt, n = Math.ceil(v / 11), ping = o => { q.gone = 1; this.ev.push({ k: 'ping', x: q.x, y: q.y }); return o && (o.shotN = (o.shotN || 0) + 1); };
      for (let i = 0; i < n && !q.gone; i++) { q.x += Math.cos(q.a) * v / n; q.y += Math.sin(q.a) * v / n; if (q.x < -20 || q.x > W + 20 || q.y < (this.box ? this.box.y0 : -20)) { q.gone = 1; break; }
        for (const d of this.darts) if (!d.gone && d.in && Math.abs(d.y - q.y) < d.r + 9 && Math.hypot(d.x - q.x, d.y - q.y) < d.r + 9) { if (d.kind === 'king') { if (ping(d) % 4 === 0) this.smack(d, 'gun'); } else if (d.seg && d.i < 8) ping(); else { q.gone = 1; this.kill(d, 'gun', 5); if (++this.gunK % 5 === 0) this.stars.push({ x: d.x, y: d.y, t: 0, fly: 1, v: 40 }); } break; } if (q.gone) break;
        for (const b of this.booms) if (!b.gone && !b.done && Math.hypot(b.x - q.x, b.y - q.y) < 17) { if (ping(b) >= 2) this.kill(b, 'gun', 8); break; } if (q.gone) break;
        for (const w of this.walls) if (!w.gone && Math.abs(w.y - q.y) < 9 && Math.abs(q.x - w.gap) > w.gw / 2) { if (ping(w) >= 6) this.kill(w, 'gun', 8); break; } if (q.gone) break;
        for (const o of this.perils) if (!o.gone && o.kind !== 'tide' && o.kind !== 'comet' && !o.split && o.y > 0 && this.far(o, q.x, q.y) < 2) { if (ping(o) >= 5) this.kill(o, 'gun', 8); break; } if (q.gone) break;
        if (this.lane && this.river) { const B = this.lane(q.y, q.x); if (B && (q.x < B[0] || q.x > B[1])) ping(); } } }
    this.pellets = this.pellets.filter(q => !q.gone);
  }

  /* ---- Fireworks: what you touch shoots up and bursts, and what the burst reaches shoots up too. Now and then you send one up yourself, so there is always a spark ---- */
  launch(x, y, a) {
    if (this.fws.length > 17) return; let D = 200, to = a; if (to === undefined) { let best = null, m = 330; for (const d of this.darts) if (!d.gone && d.in) { const l = Math.hypot(d.x - x, d.y - y); if (l > 50 && l < m) { m = l; best = d; } } if (best) { /* where it will be when the rocket gets there */ const bx = best.x + (best.vx || 0) * 0.36, by = best.y + (best.vy || 0) * 0.36; to = Math.atan2(by - y, bx - x); D = clamp(Math.hypot(bx - x, by - y), 60, 270); } else { to = -HALF + this.rnd(-0.5, 0.5); D = this.rnd(130, 210); } }
    if (this.demo) D *= 0.72; this.fws.push({ x, y, x0: x, y0: y, a: to, D, t: 0, T: this.rnd(0.30, 0.44), c: this.rnd(0, 1), bow: this.rnd(-0.16, 0.16) });
  }
  rockets(dt) {
    const { p } = this, R = (94 + 15 * this.power_('works')) * (this.demo ? 0.72 : 1); if (this.on.works > 0.5) { this.worksT -= dt; if (this.worksT <= 0) { this.worksT = 0.62; this.launch(p.x, p.y - 14); } }
    for (const q of this.fws.slice()) { q.t += dt; const u = Math.min(1, q.t / q.T), e = 1 - (1 - u) * (1 - u), b = q.bow * q.D * Math.sin(u * 3.1416); q.x = q.x0 + Math.cos(q.a) * q.D * e - Math.sin(q.a) * b; q.y = q.y0 + Math.sin(q.a) * q.D * e + Math.cos(q.a) * b; if (u >= 1) { q.gone = 1; this.ev.push({ k: 'fw', x: q.x, y: q.y, R, c: q.c }); this.blow(q.x, q.y, R, 'works', 8, true); } }
    this.fws = this.fws.filter(q => !q.gone);
  }
  /* Bolt strikes the nearest one, then its neighbour. The double runs round on its own and keeps away from you. */
  powers(dt) {
    const { W, H, p, on, darts, twin } = this;
    if (on.bolt > 0) { this.zapT -= dt; if (this.zapT <= 0) { let from = p, R = 270, hit = 0; for (let n = 0; n < 3 + this.power_('bolt'); n++) { let best = null, D = R; for (const d of darts) if (!d.gone && d.in) { const q = Math.hypot(d.x - from.x, d.y - from.y) - (HUNTS[d.kind] ? 40 : 0); if (q < D) { D = q; best = d; } } if (!n && !best) for (const b of this.booms) if (!b.gone && !b.done && this.t - b.at > 0.2) { const q = Math.hypot(b.x - p.x, b.y - p.y); if (q < D) { D = q; best = b; } } if (!best) break; this.ev.push({ k: 'zap', x0: from.x, y0: from.y, x: best.x, y: best.y }); this.kill(best, 'bolt', 8); from = { x: best.x, y: best.y }; R = 130; hit = 1; } this.zapT = hit ? 0.5 : 0.08; } }
    if (twin) { twin.t += dt; const q = twin.t * 1.25, cx = W / 2 + Math.cos(q) * W * 0.34, cy = H * 0.4 + Math.sin(q * 1.7) * H * 0.2; let ax = cx - twin.x, ay = cy - twin.y; const D = Math.hypot(twin.x - p.x, twin.y - p.y) || 1; if (D < 170) { ax += (twin.x - p.x) / D * (170 - D) * 4 + (D < 2 ? 100 : 0); ay += (twin.y - p.y) / D * (170 - D) * 4 - (D < 2 ? 100 : 0); } const l = Math.hypot(ax, ay) || 1, v = Math.min(330, l * 4), ox = twin.x, oy = twin.y; twin.x = clamp(twin.x + ax / l * v * dt, 16, W - 16); twin.y = clamp(twin.y + ay / l * v * dt, 70, H * 0.8); twin.a = Math.atan2(twin.y - oy, twin.x - ox); }
    this.rings = this.rings.filter(q => (q.t += dt) < 0.5); const { booms, walls } = this, go = this.vy * dt;
    if (this.ball) this.swing(dt); if (this.rangs.length) this.rangsFly(dt); if (on.fly > 0) this.flying(dt); if (on.gun > 0 || this.pellets.length) this.shooting(dt); if (on.works > 0 || this.fws.length) this.rockets(dt);
    if (on.beam > 0) { const t0 = this.beamT; this.beamT += dt; if (t0 < BEAM && this.beamT >= BEAM) this.ev.push({ k: 'go', orb: 'beam', x: p.x, y: p.y }); const wide = this.beamW(), low = p.y - 6; this.beamWay(dt); let top = -20; if (wide > 2) for (const d of darts) if (d.kind === 'king' && !d.gone && d.in && d.y < low && Math.abs(d.x - this.beamX(d.y)) < wide + d.r * 0.6) top = Math.max(top, d.y); this.beamTop = top; /* the king stands in the light, and it goes no further */ const over = (x, y, r) => wide > 2 && y < low && y > Math.max(-16, top - 1) && Math.abs(x - this.beamX(y)) < wide + r * 0.6; for (const d of darts) if (!d.gone && over(d.x, d.y, d.r)) this.kill(d, 'beam', 7); for (const b of booms) if (!b.gone && !b.done && over(b.x, b.y, 14)) this.kill(b, 'beam', 10); for (const w of walls) if (wide > 2 && !w.gone && w.y < low && w.y > Math.max(30, top) && Math.abs(this.beamX(w.y) - w.gap) > w.gw / 2 - wide) this.kill(w, 'beam', 5); }
    if (on.bombs > 0) { this.mineT -= dt; if (this.mineT <= 0 && this.mines.length < 6) { this.mineT = 0.5; this.mines.push({ x: p.x, y: p.y + 16, t: 0, T: 2.8 }); } }
    if (this.mines.length) { for (const m of this.mines) { m.t += dt; m.y += go * 0.35; if (m.t > 0.35 && (m.t > m.T || darts.some(d => !d.gone && Math.hypot(d.x - m.x, d.y - m.y) < d.r + 40) || walls.some(w => !w.gone && Math.abs(w.y - m.y) < 18))) { m.gone = 1; const R = 88 + 18 * this.power_('bombs'); this.ev.push({ k: 'mine', x: m.x, y: m.y, R }); this.blow(m.x, m.y, R, 'bombs', 8); } } this.mines = this.mines.filter(m => !m.gone); }
    if (this.hole) { const h = this.hole, far = 340 + 70 * this.power_('hole'); h.t += dt; h.gulp = Math.max(0, h.gulp - dt * 3.2); h.r += (34 + Math.min(16, h.n * 1.2) - h.r) * Math.min(1, dt * 6);
      for (const d of darts) if (!d.gone && d.in) { const x = d.x - h.x, y = d.y - h.y, D = Math.hypot(x, y) || 1; if (d.kind === 'king') { if (D < 70) this.smack(d, 'hole'); continue; }
        if (!d.spin) { if (D > far) { d.pull = 0; continue; } const k = 1 - D / far, v = (70 + 420 * k) * dt; d.pull = k; d.x -= x / D * v; d.y -= y / D * v; const q = 1 - Math.min(1, dt * (1 + 2.5 * k)); d.vx *= q; d.vy *= q; if (D < 175) d.spin = { a: Math.atan2(y, x), R: D, R0: D, t: 0, T: 0.95 + D / 420 }; continue; }
        /* round the hole: slowly at the rim, faster further in, then over the edge */
        const s = d.spin; s.t += dt; const u = Math.min(1, s.t / s.T); s.a += (1.9 + 9.5 * u * u * u) * dt; s.R = Math.max(h.r * 0.3, s.R0 + (h.r * 0.3 - s.R0) * (0.3 * u + 0.7 * u * u * u)); const ox = d.x, oy = d.y, c = Math.cos(s.a), q = Math.sin(s.a); d.x = h.x + c * s.R; d.y = h.y + q * s.R; d.vx = (d.x - ox) / dt; d.vy = (d.y - oy) / dt; d.a = Math.atan2(d.vy, d.vx); d.pull = 0.5 + 0.5 * u; d.sink = clamp((h.r * 1.9 - s.R) / (h.r * 1.6), 0, 1);
        if (u >= 1) { h.n++; h.gulp = 1; this.kill(d, 'hole', 9); this.ev.push({ k: 'gulp', x: h.x, y: h.y, n: h.n }); } }
      for (const b of booms) if (!b.gone && !b.done && Math.hypot(b.x - h.x, b.y - h.y) < 120) this.kill(b, 'hole', 12); for (const w of walls) if (!w.gone && Math.abs(w.y - h.y) < 50) this.kill(w, 'hole', 6); }
    { const v = this.pv, k = Math.min(1, dt * 18); v.x += ((p.x - v.ox) / dt - v.x) * k; v.y += ((p.y - v.oy) / dt - v.y) * k; v.ox = p.x; v.oy = p.y; const l = Math.hypot(v.x, v.y); this.gustT -= dt; if (on.wind > 0 && l > 170 && this.gustT <= 0) { this.gustT = 0.14; const a = Math.atan2(v.y, v.x), s = 45 * this.power_('wind'), front = (x, y, R) => { const D = Math.hypot(x - p.x, y - p.y); let e = Math.atan2(y - p.y, x - p.x) - a; e -= Math.round(e / 6.283185307) * 6.283185307; return D < R + s && (Math.abs(e) < 1 || D < 105 + s / 3); }; this.ev.push({ k: 'gust', x: p.x, y: p.y, a, z: 1 + s / 225 });
      for (const d of darts) if (!d.gone && d.in && front(d.x, d.y, 225)) { if (d.kind === 'king') { this.smack(d, 'wind'); continue; } if (!(d.blown > 0)) { this.add(1); this.did.wind = (this.did.wind || 0) + 1; this.mark('break'); } d.blown = 1.2; d.h = 'tired'; d.hT = 0; d.a = Math.atan2(d.y - p.y, d.x - p.x) * 0.5 + a * 0.5; if (Math.abs(d.a - a) > 1.2) d.a = a; d.vx = Math.cos(d.a) * 540; d.vy = Math.sin(d.a) * 540; } for (const b of booms) if (!b.gone && !b.done && front(b.x, b.y, 210)) this.kill(b, 'wind', 12); for (const w of walls) if (!w.gone && Math.abs(w.y - p.y) < 150 && Math.sin(a) * (w.y - p.y) > 20) this.kill(w, 'wind', 6); } }
    if (this.crowdOf) for (const c of this.crowdOf) { c.cd -= dt; if (c.at && (c.at.gone || Math.hypot(c.at.x - p.x, c.at.y - p.y) > 260)) { c.at = null; c.go = 0; } if (!c.at && c.cd <= 0) { let D = 175; for (const d of darts) if (!d.gone && d.in && !this.crowdOf.some(q => q.at === d && d.kind !== 'king')) { const q = Math.hypot(d.x - p.x, d.y - p.y); if (q < D) { D = q; c.at = d; } } if (c.at) c.go = 1; else for (const b of booms) if (!b.gone && !b.done && Math.hypot(b.x - p.x, b.y - p.y) < 150) { c.at = b; c.go = 1; break; } }
      const q = c.i / this.crowdOf.length * 6.2832 + this.t * 1.3, tx = c.at ? c.at.x : p.x + Math.cos(q) * 42, ty = c.at ? c.at.y : p.y + Math.sin(q) * 42, x = tx - c.x, y = ty - c.y, D = Math.hypot(x, y) || 1, v = c.at ? 560 : Math.min(900, D * 9); c.a = Math.atan2(y, x); c.x += x / D * Math.min(D, v * dt); c.y += y / D * Math.min(D, v * dt); if (c.at && D < (c.at.r || 14) + 10) { this.kill(c.at, 'crowd', 8); c.at = null; c.go = 0; c.cd = 0.5; } }
    if (on.crowd > 0) for (const w of walls) if (!w.gone && Math.abs(w.y - p.y) < 54) this.kill(w, 'crowd', 6);
  }
  /* Beam: first it gathers (BEAM seconds), then it opens at once, and at the end it thins out. Half its width: */
  beamW() { return (34 + 8 * this.power_('beam')) * clamp((this.beamT - BEAM) * 12, 0, 1) * Math.pow(clamp((this.on.beam || 0) / 0.4, 0, 1), 0.6); }
  /* The light needs a moment to climb, so it bends when you sweep: high up it stands where you were a little earlier. beamH: where you were. */
  beamWay(dt) { const A = this.beamH || (this.beamH = []); for (const q of A) q.t += dt; A.push({ x: this.p.x, t: 0 }); while (A.length > 2 && A[1].t > 0.3) A.shift(); }
  beamX(y) { const A = this.beamH, t = Math.max(0, this.p.y - y) / 5600; if (!A || !A.length) return this.p.x; for (let i = A.length - 1; i > 0; i--) if (A[i - 1].t >= t) { const a = A[i], b = A[i - 1]; return a.x + (b.x - a.x) * (t - a.t) / (b.t - a.t || 1); } return A[0].x; }
  /* Rush: how fast the road runs. You crouch (WIND seconds), are thrown forward, race, and slide out long after it. gale: how much faster than usual the world comes at you; everything on the road has it. Gives back whether it still blows. */
  rushing(dt, base) {
    const left = this.on.rush || 0; if (left > 0) this.windy = 1; if (!this.windy) return false; this.rushT += dt; const t = this.rushT; if (left > 0 && t >= WIND && t - dt < WIND) this.ev.push({ k: 'go', orb: 'rush', x: this.p.x, y: this.p.y }); const to = left <= 0 ? base : t < WIND ? base * 0.3 : t < WIND + 0.35 ? 1120 : left < 0.35 ? base + (880 - base) * (0.45 + 0.55 * left / 0.35) : 880;
    this.road += (to - this.road) * Math.min(1, dt * (left <= 0 ? 2.7 : t < WIND ? 12 : t < WIND + 0.35 ? 10 : 4)); this.gale = this.demo ? this.gale : Math.max(0, this.road - base); if (left <= 0 && this.road - base < 12) { this.windy = this.gale = 0; } return true;
  }
  /* In the wind of Rush nobody can hunt: the road carries them at you, heads first. */
  blownBack(d, d_) { const k = Math.min(1, d_ * 7); d.vx -= d.vx * k * 0.6; d.vy += (200 * this.size - d.vy) * k; if (d.kind) { d.h = 'come'; d.hT = 0; } let e = HALF - d.a; e -= Math.round(e / 6.283185307) * 6.283185307; d.a += e * k; }
  /* Swing: a heavy ball on an elastic. It falls behind while you race, every curve of your finger whips it out, and it keeps its speed. What it hits hard flies on and breaks others. */
  newBall() { return { x: this.p.x, y: this.p.y + 22, vx: 520 * this.one([-1, 1]), vy: 60, r: 25 + 6 * this.power_('swing'), t: 0, hit: 0 }; }
  swing(dt) {
    const { p, W, H, darts } = this, b = this.ball, L = 62; b.t += dt; b.hit = Math.max(0, b.hit - dt * 5); let x = b.x - p.x, y = b.y - p.y, D = Math.hypot(x, y) || 1; x /= D; y /= D; b.vy += 200 * dt;
    if (D > L) { const pull = (D - L) * 150, vr = b.vx * x + b.vy * y; b.vx -= x * (pull + vr * 5) * dt; b.vy -= y * (pull + vr * 5) * dt; } // the elastic only pulls
    const s = Math.sign(x * b.vy - y * b.vx) || 1, v = Math.hypot(b.vx, b.vy); if (v < 640) { b.vx -= y * s * 1500 * dt; b.vy += x * s * 1500 * dt; } else { const k = 1 - Math.min(1, dt * (0.25 + Math.max(0, v - 1500) * 0.01)); b.vx *= k; b.vy *= k; } // it never quite stops turning
    b.x += b.vx * dt; b.y += b.vy * dt; x = b.x - p.x; y = b.y - p.y; D = Math.hypot(x, y) || 1; if (D > 150) { b.x = p.x + x / D * 150; b.y = p.y + y / D * 150; }
    if (b.x < 6 && b.vx < 0 || b.x > W - 6 && b.vx > 0) b.vx *= -0.8; if (b.y > H - 6 && b.vy > 0) b.vy *= -0.8; b.x = clamp(b.x, 6, W - 6);
    const hard = v > 560, near = (q, r) => { const u = clamp(((q.x - p.x) * x + (q.y - p.y) * y) / D, 0.3, 1); return Math.hypot(q.x - b.x, q.y - b.y) < r + b.r + 3 || Math.hypot(p.x + x * D * u - q.x, p.y + y * D * u - q.y) < r + 5; }, /* the chain hits too */ struck = q => { b.hit = 1; b.vx *= 0.96; b.vy *= 0.96; this.kill(q, 'swing', 8); };
    for (const d of darts) if (!d.gone && d.in && near(d, d.r)) { if (d.kind !== 'king' && hard) this.shot(d.x, d.y, Math.atan2(b.vy + (d.y - b.y) * 12, b.vx + (d.x - b.x) * 12), d.r, 620, 'swing'); struck(d); }
    for (const q of this.booms) if (!q.gone && !q.done && near(q, 14)) struck(q); for (const w of this.walls) if (!w.gone && Math.abs(w.y - b.y) < 9 + b.r && Math.abs(b.x - w.gap) > w.gw / 2 - 6) struck(w);
  }
  /* ---- the danger of each place. It rides on the road, shows itself before it can hurt, and shadows die in it just like you ---- */
  /* How far x, y is from its deadly part. */
  far(q, x, y) {
    if (q.kind === 'tide') { let out = -1e9; for (const g of q.gaps) out = Math.max(out, q.gw / 2 - Math.abs(x - g)); const up = Math.abs(y - this.crest(q, x)) - q.r; return out > 0 ? Math.max(up, out) : up; }
    if (q.kind === 'crack') { const u = clamp((x - q.x) * q.c + (y - q.y) * q.s, -q.L, q.L); return Math.hypot(q.x + q.c * u - x, q.y + q.s * u - y) - q.w; }
    const m = Math.hypot(q.x - x, q.y - y) - q.r; if (!q.moon) return m; const [a, b] = this.moonAt(q); return Math.min(m, Math.hypot(a - x, b - y) - 9);
  }
  crest(q, x) { return q.y + 13 * Math.sin(x * 0.021 + q.t * 1.6); }
  /* Where a comet is at u, 0 to 1 of its way. */
  cometAt(q, u) { return [this.W * (0.5 - 0.37 * q.side * Math.cos(u * 7.4)), this.H * (-0.06 + 0.54 * Math.sin(u * 3.1416))]; }
  moonAt(q) { const a = q.t * 1.25 + (q.turn0 || 0); return [q.x + Math.cos(a) * q.belt, q.y + Math.sin(a) * q.belt]; }
  boltT() { return clamp(1.22 - 0.09 * this.heat, 0.84, 1.3) + this.M.warn * 0.5; }
  /* Sends one from ahead, or the one a figure asks for. A bolt is asked for where it will strike. */
  peril(o = {}) {
    const { W, H, p, lvl } = this, k = o.kind || WORLD[this.place].toy, big = clamp((lvl - 1) / 6, 0, 1); let x = 0; for (let i = 0; i < 8; i++) { x = this.rnd(50, W - 50); if (this.perils.every(q => Math.abs(q.x - x) > 110 || q.y > 240)) break; }
    const q = { kind: k, x, y: 0, t: 0, a: 0, r: 0, up: 0, took: 0, id: ++this.ids }; if (k === 'whirl') Object.assign(q, { y: -110, r: 17 + 6 * big, R: 122 + 34 * big }); if (k === 'planet') Object.assign(q, { y: -90, r: 22 + 7 * big, R: 165 + 30 * big, turn: this.rnd(0, 6), turn0: this.rnd(0, 6), hue: Math.floor(this.rnd(0, 3)), ring: 0, moon: lvl > 2 && Math.random() < 0.5 });
    if (k === 'crack') Object.assign(q, { x: this.rnd(0.2, 0.8) * W, y: -80, a: this.rnd(0.35, 0.95) * this.one([-1, 1]), L: W * (0.12 + 0.07 * big), w: 0, open: H * this.rnd(0.14, 0.3), seed: this.rnd(0, 99), side: {} });
    if (k === 'bolt') { const near = this.perils.length || Math.random() < 0.4 ? 170 : 50, T = o.T || this.boltT(); let y = 0; for (let i = 0; i < 9; i++) { x = clamp(p.x + this.rnd(-near, near), 40, W - 40); y = clamp(p.y + this.rnd(-near, near) - 60, 110, H - 70); if (this.perils.every(q => q.up || Math.hypot(q.x - x, q.y + this.vy * 0.5 * (q.T - q.t) - y) > 118)) break; } Object.assign(q, { x, y, r: 49 + 11 * big, T, reach: 112 }); }
    Object.assign(q, o); if (k === 'crack') { q.c = Math.cos(q.a); q.s = Math.sin(q.a); } if (k === 'bolt') { q.to = q.y; q.y -= this.vy * 0.5 * q.T; } if (k === 'planet') { q.belt = q.r + 38; for (let i = 0; i < q.ring; i++) this.stars.push({ x: q.x, y: q.y, t: 0, row: -1, orb: q, a: i / q.ring * 6.2832 }); }
    this.perils.push(q); if (!o.kind) this.ev.push({ k: 'peril', kind: k, x: q.x, y: q.y }); return q;
  }
  /* Coins that jump out of the ground and lie down round it. */
  fountain(x, y, n) { for (let i = 0; i < n && this.stars.length < 40; i++) { const a = -HALF + (i - (n - 1) / 2) * Math.min(0.5, 5 / n) + this.rnd(-0.1, 0.1), v = this.rnd(150, 270); this.stars.push({ x, y, t: 0, row: -1, hop: 0.7, vx: Math.cos(a) * v, vy: Math.sin(a) * v }); } this.ev.push({ k: 'spout', x, y, n }); }
  /* A shadow dies in the danger of the place. Did it hunt you, or were you near, then it is your work: a crash like any other, and it counts on in a row. */
  eat(d, q) { if (d.spin) return;
    if (d.kind === 'king') { this.smack(d, 'crash'); return; } const mine = HUNTS[d.kind] || Math.hypot(d.x - this.p.x, d.y - this.p.y) < 190; d.gone = true; q.took++; this.did.place = (this.did.place || 0) + 1; this.ev.push({ k: 'drown', x: d.x, y: d.y, a: d.a, id: q.id, kind: q.kind, mine }); if (d.kind === 'pack') this.packed(); if (d.kind === 'pounce') this.seek('hook', 0.7); if (!mine) { this.add(1); return; }
    const n = this.wrecks = this.wreckT > 0 ? this.wrecks + 1 : 1; this.wreckT = 1.6; this.did.toy = (this.did.toy || 0) + 1; if (n >= 3) this.seek('tooth'); this.mark('crash'); this.add(1.5 * Math.min(8, n + 1)); this.charge(0.06); if (q.kind !== 'whirl') this.stars.push({ x: d.x, y: d.y, t: -0.1, fly: 1, v: 40 }); if (q.kind === 'crack' || q.kind === 'bolt' && n > 2) this.fountain(d.x, d.y, q.kind === 'crack' ? 2 : 1); this.ev.push({ k: 'crash', x: d.x, y: d.y, a: d.a, n });
  }
  trouble(dt, d_, go, hit) {
    const { p, darts, W, H, lvl, on } = this, w = this.wave, P = WORLD[this.place]; if (!P || this.les || this.demo) return; const calm = this.act > 0 || this.safe, turn = z => z - Math.round(z / 6.283185307) * 6.283185307;
    this.darkT = Math.max(0, this.darkT - d_); this.dark += ((this.darkT > 0 ? 1 : 0) - this.dark) * Math.min(1, dt * 2.6); this.flash = Math.max(0, this.flash - dt * 2.4);
    if (!w.breath && !(on.rush > 0 || on.big > 0) && !this.kinds.some(k => k === 'walls' || k === 'ring' || k === 'place' || k === 'flood' || k === 'hand') && !this.river) { // in the other waves it comes by itself. In the storm a silence, then two to four one after the other
      this.perT -= d_; if (this.perT <= 0) { const n = this.place === 'storm' ? clamp(Math.floor(lvl / 2) + 2, 2, 4) : 1; if (this.perils.length < 1 + lvl / 3) for (let i = 0; i < n; i++) this.cues.push({ t: i * 0.24, o: 99, f: () => this.peril() }); this.perT = this.place === 'storm' ? 4.4 - 0.2 * Math.min(6, lvl) : this.place === 'lava' ? clamp(4.6 - 0.25 * lvl - 0.14 * w.t, 2.2, 4.4) : clamp(4.3 - 0.3 * lvl, 2, 4.2); } }
    const K = this.kinds[0] === 'king' && darts.find(d => d.kind === 'king' && !d.gone); if (K && !w.breath && (this.trickT -= d_) <= 0) { // the king knows the place too, and what he does can be turned against him
      this.trickT = clamp(4.8 - 0.2 * this.heat, 3.6, 4.8); if (this.place === 'sea') this.peril({ x: K.x, y: K.y, R: 112, wake: 1.1 }); if (this.place === 'storm') { this.peril({ x: K.x + K.vx, y: K.y + K.vy, T: 1.5, soft: 1 }); this.peril({ T: 1.5 }); } if (this.place === 'lava') for (const q of [-1, 1]) this.peril({ x: clamp(K.x + q * 66, 30, W - 30), y: K.y + 14, a: q * 0.5, L: 54, open: -1e9, wake: 1.4 }); if (this.place === 'space' && !this.perils.some(q => q.hold)) this.peril({ r: 13, R: 70, moon: false, hold: K, x: K.x, y: K.y, belt: 60 }); this.ev.push({ k: 'kingTrick', x: K.x, y: K.y }); }
    for (const q of this.perils) {
      q.t += d_; q.y += (q.kind === 'bolt' ? 0.5 : q.kind === 'comet' ? 0 : 1) * go; const young = q.wake > q.t; // what the king makes needs a moment before it hurts
      if (q.kind === 'whirl') { for (const d of darts) { if (d.gone || !d.in || d.food || d.spin || d.kind === 'king' && q.t < 2) continue; const x = q.x - d.x, y = q.y - d.y, D = Math.hypot(x, y) || 1; if (D > q.R) continue; const k = 1 - D / q.R; if (d.kind !== 'king') { const u = (70 + 250 * k) * d_, v = 170 * k * d_; d.x += x / D * u - y / D * v; d.y += y / D * u + x / D * v; if (!HUNTS[d.kind]) { d.a += clamp(turn(Math.atan2(y, x) - d.a), -2.4 * k * d_, 2.4 * k * d_); d.vx = Math.cos(d.a) * d.s; d.vy = Math.sin(d.a) * d.s; } } if (D < q.r + d.r * 0.5) { this.eat(d, q); if (d.kind === 'king') q.gone = true; } }
        if (q.took >= 3 || q.took > 0 && q.y > H * 0.72) { this.fountain(q.x, q.y - q.r, Math.min(9, 2 + 2 * q.took)); q.took = 0; } } // full: it spits out what they carried
      if (q.kind === 'planet') { q.turn += d_ * 0.5; if (q.hold) { if (q.hold.gone) q.gone = true; const a = q.t * 1.7; q.x = q.hold.x + Math.cos(a) * 92; q.y = q.hold.y + Math.sin(a) * 92; } const moon = q.moon && this.moonAt(q); for (const d of darts) { if (d.gone || !d.in || d.food || d.ice || d === q.hold || d.kind === 'king' && this.far(q, d.x, d.y) > d.r) continue; const x = q.x - d.x, y = q.y - d.y, D = Math.hypot(x, y) || 1; if (D > q.R + q.r) continue; const k = clamp(1 - (D - q.r) / q.R, 0, 1), b = Math.sin(turn(Math.atan2(y, x) - d.a)) * 3 * k * d_, c = Math.cos(b), s = Math.sin(b); d.a += b; const vx = d.vx * c - d.vy * s; d.vy = d.vx * s + d.vy * c; d.vx = vx; if (k > 0.45 && d.kind !== 'king') { if (!d.slung && !d.kind) { d.s *= 1.2; d.vx *= 1.2; d.vy *= 1.2; } d.slung = this.t + 1.1; } if (D < q.r + d.r || moon && Math.hypot(moon[0] - d.x, moon[1] - d.y) < 8 + d.r) { this.eat(d, q); if (d.kind === 'king') q.gone = true; } } } // what a planet has thrown breaks others
      if (q.kind === 'crack') { // closed: a thin line. You or a hunter cross it, or it is ripe: it trembles, then it opens
        const cross = (id, x, y) => { const u = (x - q.x) * q.c + (y - q.y) * q.s, n = Math.sign((y - q.y) * q.c - (x - q.x) * q.s) || 1, was = q.side[id]; q.side[id] = n; return was && was !== n && Math.abs(u) < q.L; };
        if (!q.up) { let by = q.y > q.open; if (!q.split && !by) { if (cross('you', p.x, p.y)) { by = true; q.mine = 1; } for (const d of darts) if ((d.kind || d.key) && d.in && !d.gone && cross(d.id, d.x, d.y)) { by = true; q.lag = this.far(q, p.x, p.y) > 110 ? 0.1 : 0; } } if (by) { q.up = q.t; if (!q.split) this.ev.push({ k: 'rift', x: q.x, y: q.y }); } }
        const u = q.up ? q.t - q.up : 0, m = 12 + 3 * clamp((lvl - 1) / 6, 0, 1), late = q.split ? -1 : q.wake || q.lag || clamp(0.9 - 0.05 * this.heat, 0.72, 0.9); q.w = !q.up || u < late ? 0 : u < late + 0.15 ? m * (u - late) / 0.15 : m; const cold = q.wake ? 1.5 : q.mine || q.lag ? 2.6 : 0; if (cold && u > late + cold) { q.w = m * (1 - (u - late - cold) / 0.3); if (q.w <= 0) { q.gone = true; q.w = 0; } } /* what you, a hunter or the king tore open cools down and closes again */ q.r = q.w; if (!q.burst && q.w > 5 && !q.split) { q.burst = 1; this.ev.push({ k: 'burst', x: q.x, y: q.y, a: q.a, L: q.L }); if (q.mine) this.fountain(q.x, q.y, 4); /* you woke it: it pays, even if nobody was near */ for (const d of darts) if (!d.gone && d.in && !d.food && d.kind !== 'king' && this.far(q, d.x, d.y) < 74) this.eat(d, q); } /* it bursts: every shadow close to it burns. You only have to be off the line */ if (q.w > 5) for (const d of darts) if (!d.gone && d.in && !d.food && this.far(q, d.x, d.y) < d.r * 0.4) { this.eat(d, q); if (d.kind === 'king') q.gone = true; } }
      if (q.kind === 'bolt' && !q.up && q.t >= q.T) { q.up = q.t; this.flash = 1; this.ev.push({ k: 'strike', x: q.x, y: q.y, R: q.r }); let x = q.x, y = q.y, R = q.reach; for (let i = 0; i < 2 + Math.min(4, lvl / 2); i++) { let b = null, m = R; for (const d of darts) if (!d.gone && d.in && !d.food) { const D = Math.hypot(d.x - x, d.y - y) - (d.kind === 'king' ? d.r : 0); if (D < m && !(d.kind === 'king' && D > q.r)) { m = D; b = d; } } if (!b) break; this.ev.push({ k: 'zap', x0: x, y0: y, x: b.x, y: b.y }); this.eat(b, q); x = b.x; y = b.y; R = 100; if (b.kind === 'king') break; } if (Math.hypot(q.x - p.x, q.y - p.y) < q.r + 3) hit(q); } // it jumps from one shadow to the next, never to you
      if (q.kind === 'tide') for (const d of darts) if (!d.gone && d.in && !d.food && d.kind !== 'king' && this.far(q, d.x, d.y) < d.r * 0.3) this.eat(d, q);
      if (q.kind === 'comet') { const u = clamp(q.t / q.T, 0, 1.05), [x, y] = this.cometAt(q, u), [x1, y1] = this.cometAt(q, u + 0.01); q.x = x; q.y = y; q.a = Math.atan2(y1 - y, x1 - x); if (u > 1) q.gone = true; q.drop = (q.drop || 0) - d_; if (q.drop <= 0 && y > 40 && this.stars.length < 40) { q.drop = 0.14; this.stars.push({ x: x - Math.cos(q.a) * 26, y: y - Math.sin(q.a) * 26, t: -0.12, row: -1, ride: 16, life: 2.8 }); } for (const d of darts) if (!d.gone && d.in && !d.food && d.kind !== 'king' && Math.hypot(d.x - x, d.y - y) < q.r + d.r) this.eat(d, q); }
      if (q.kind === 'bolt' && q.up && q.t - q.up < 0.26 && Math.hypot(q.x - p.x, q.y - p.y) < q.r) { hit(q); continue; } /* the flash stands for a moment */ if (young || q.kind === 'bolt' || q.kind === 'crack' && q.w <= 5 || this.far(q, p.x, p.y) >= this.r - 4) continue; if (q.kind === 'planet' && q.moon && Math.hypot(q.x - p.x, q.y - p.y) - q.r > this.r - 4) { if (calm) { q.moon = false; this.pop(p.x, p.y - 12, 8, on.rush > 0 ? 'rush' : on.big > 0 ? 'big' : 'pal'); } else { const [x, y] = this.moonAt(q); hit({ kind: 'planet', x, y, r: 14, hue: q.hue }); } continue; }
      if (q.kind === 'tide' || q.kind === 'comet' || q.split) { if (!calm) hit({ kind: q.kind, x: q.kind === 'tide' ? p.x : q.x, y: q.kind === 'tide' ? this.crest(q, p.x) : q.split ? p.y : q.y, r: q.r, L: q.split ? 90 : q.L, w: q.w, seed: q.seed }); } else hit(q);
    }
    this.perils = this.perils.filter(q => !q.gone && q.y < H + 150 + (q.split ? q.L : 0) && !(q.kind === 'bolt' && q.up && q.t - q.up > 0.35));
  }
  /* Big: what you bump into flies off and knocks down what is in its way. The more you have hit, the harder you hit. */
  toss(d) { const { p } = this, a = Math.atan2(d.y - p.y, d.x - p.x), l = Math.min(1, Math.hypot(this.pv.x, this.pv.y) / 700), b = Math.atan2(Math.sin(a) + 0.7 * l * Math.sin(Math.atan2(this.pv.y, this.pv.x)), Math.cos(a) + 0.7 * l * Math.cos(Math.atan2(this.pv.y, this.pv.x))); this.shot(d.x + Math.cos(b) * 8, d.y + Math.sin(b) * 8, b, d.r, 620 + 220 * l, 'bowl'); this.ev.push({ k: 'bump', x: d.x, y: d.y, a: b, n: this.bites }); }
  /* One thing destroyed. Pops within 1.2 s of each other are a chain, worth a little more each time. */
  pop(x, y, n, how, o) { this.ate = this.eatT > 0 ? this.ate + 1 : 1; this.eatT = 1.2; this.did[how] = (this.did[how] || 0) + 1; this.add(0.2 * (n + Math.min(how === 'big' || how === 'bowl' || how === 'rush' ? 4 : 20, this.ate - 1))); this.mark('break'); this.warm(this.safe ? 0.012 : 0.03); this.ev.push({ k: 'pop', x, y, n: this.ate, how, pal: this.pal, a: Math.atan2(y - this.p.y, x - this.p.x), kind: o && (o.kind || (o.gw ? 'wall' : o.R ? 'blast' : 'dart')), r: o && !o.gw && !o.R ? o.r : 9 }); if (o && o.kind === 'pack') this.packed(); }
  /* Destroys a dart, a blast or a whole wall (five pieces). Gold turns it into a coin that flies to you. */
  kill(o, how, n = 10) { if (o.gone || o.seg && o.i < 8) return; if (o.kind === 'king') { this.smack(o, how); return; } o.gone = true; if (how === 'pal' && this.pal === 'gilt') for (let i = 0; i < (o.gw ? 5 : 1); i++) this.stars.push({ x: o.gw ? this.W * (0.1 + 0.2 * i) : o.x, y: o.y, t: 0.2, fly: 1, v: 60 }); if (o.gw) for (let i = 0; i < 5; i++) this.pop(this.W * (0.1 + 0.2 * i), o.y, n, how, o); else this.pop(o.x, o.y, n, how, o); if (how === 'works') { if (++this.gunK % 3 === 0 && !o.gw) this.stars.push({ x: o.x, y: o.y, t: 0, fly: 1, v: 40 }); if (o.gw) for (const q of [0.2, 0.5, 0.8]) this.launch(this.W * q, o.y); else if (Number.isFinite(o.x)) this.launch(o.x, o.y); } }

  /* ---- one moment ---- */
  step(dt) {
    if (this.over || !(dt > 0)) return; if (dt > 0.034) { const n = Math.ceil(Math.min(dt, 0.25) / 0.034); dt = Math.min(dt, 0.25) / n; for (let i = 0; i < n; i++) this.step(dt); return; }
    const { W, H, p, on } = this; this.t += dt; const T = this.t; this.add(dt * 2); this.heatUp(dt); this.grace = Math.max(0, this.grace - dt); this.eatT -= dt; if (this.eatT <= 0) this.ate = 0;
    for (const k in on) { on[k] -= dt; if (on[k] <= 0) this.endOrb(k); }
    const safe = this.safe, rush = on.rush > 0, big = on.big > 0, d_ = dt, reach = big ? this.bigR() : on.works > 0 ? 22 : rush ? 26 + 8 * this.power_('rush') : 14, twin = this.twin;
    const aim = this.les || this.demo ? 150 : (this.wave.breath ? 1.35 : 1) * (this.wallV || 150) * (on.fly > 0 ? 1.4 : 1) * (this.place === 'sea' ? 1 + 0.12 * Math.sin(T * 1.1) : 1), windy = this.rushing(dt, aim); if (!windy) this.road += (aim - this.road) * Math.min(1, dt * 1.6); this.way += this.road * d_; this.vy = this.les || this.demo ? 0 : this.road; const go = this.vy * d_, wind = this.gale * d_; // wind: in Rush the whole world flies past, with the full speed of the road
    const how = ['rush', 'big', 'works'].includes(this.last) && on[this.last] > 0 ? this.last : ['rush', 'big', 'works'].find(k => on[k] > 0), worth = { rush: 6, works: 10, big: 10 }[how];
    if (this.les) this.school(dt); else if (!this.demo) this.flow(dt, d_); if (!this.demo) this.feed(dt); this.rear(dt, d_); this.longStep(dt, d_);
    if (rush && !this.les && !this.demo) { this.coinT -= dt; if (this.coinT <= 0) { this.coinT = 0.75; this.row(); } }
    this.starT -= dt; if (!this.les && !this.demo && this.starT <= 0) { if (this.stars.length < 12 && !safe && !(this.fresh_ && !this.wave.breath)) { this.row(); this.starT = this.mag > 0 ? this.rnd(2, 2.8) : this.rnd(5, 7.5); } else this.starT = 0.5; }
    this.mag = Math.max(0, this.mag - dt); if (!this.les && !this.demo && !this.wave.breath && !Object.keys(on).length && !this.orbs.length && !this.tools.length && !(this.mag > 0)) { this.toolT -= dt; if (this.toolT <= 0) { this.toolT = this.rnd(8, 12); this.tool(); } }
    this.things(dt, go); for (const o of this.tools) { o.t += dt; o.y += go * 0.8; if (o.t > 0.1 && Math.hypot(o.x - p.x, o.y - p.y) < 34) { o.got = 1; this.get(o.k, o.x, o.y); } } this.tools = this.tools.filter(o => !o.got && o.y < H + 40);
    if (this.offerT > 0) { this.offerT -= dt; if (this.offerT <= 0) this.offer(); }
    if (this.giftT > 0) { this.giftT -= dt; if (this.giftT <= 0 && !this.orbs.length && !this.wave.breath) this.offer(true); }
    for (const o of this.orbs) { o.t += dt; if (this.vy && o.v) o.y += o.v * dt; } const o = this.orbs.find(o => o.t > 0.15 && Math.hypot(o.x - p.x, o.y - p.y) < 38); if (o) { this.take(o); return; } if (this.orbs.length && this.orbs[0].y > H + 40) this.orbs = [];
    let by = null; const hit = o => { if (this.act > 0) { this.kill(o, 'pal', 6); return; } if (how && this.perils.includes(o)) { this.kill(o, how, 8); return; } if (this.grace > 0 || safe) return; by = by || o; };
    this.powers(dt); this.element(dt); this.trouble(dt, d_, go, hit); this.moreStep(dt, d_, go, hit); this.crowd(d_); let fear = this.maw && this.maw.h === 'stay' ? 0.45 : 0;
    for (const d of this.darts) {
      if (d.gone || d.spin) continue; if (d.seg) { const D = Math.hypot(d.x - p.x, d.y - p.y); if (d.done_) continue; if (how && D < d.r + reach) { if (how === 'big') this.toss(d); this.kill(d, how, worth); } else if (twin && Math.hypot(d.x - twin.x, d.y - twin.y) < d.r + 13) this.kill(d, 'decoy', 8); else if (D < d.r + this.r - 3) hit(d); if (!twin && d.i < 3) fear = Math.max(fear, clamp(1.15 - D / 240, 0, 1)); continue; } if (d.stuck) { const q = d.stuck; q.a += dt * 1.6; q.R += (25 - q.R) * Math.min(1, dt * 9); d.x = p.x + Math.cos(q.a) * q.R; d.y = p.y + Math.sin(q.a) * q.R; d.a = q.a; continue; }
      if (d.lick) { const q = d.lick; q.t += dt; const k = clamp((q.t - 0.1) / 0.17, 0, 1), e = k * k; d.x = q.x + (p.x - q.x) * e; d.y = q.y + (p.y - q.y) * e; if (k >= 1) this.kill(d, 'pal', 7); continue; } // Slime has it: it is held for a blink, then pulled in
      if (d.stun > 0) { d.stun -= dt; d.y += go; if (Math.hypot(d.x - p.x, d.y - p.y) < d.r + 16) { this.kill(d, 'pal', 7); if (d.kind === 'king') d.stun = 0; } continue; }
      let dx = d.x - p.x, dy = d.y - p.y, D = Math.hypot(dx, dy) || 1;
      if (!d.in && d.x > -10 && d.x < W + 10 && d.y > -10 && d.y < H + 10) { d.in = true; if (D < Math.max(120, d.s * 0.55) && !safe && !d.miss && !this.demo) { d.gone = true; continue; } } // never appears right beside you: it is dropped before it can be seen
      if (d.miss && d.y < p.y + 10) d.x += clamp(p.x + d.miss * 27 - d.x, -400 * dt, 400 * dt); // the first dart of the very first run
      if (this.gale > 60 && d.kind !== 'king' && d_) this.blownBack(d, d_); else if (HUNTS[d.kind] && d_) this.think(d, d_);
      else if (!d.kind && d.in && !d.food && !d.ask && !d.shy && !d.ice && !d.miss && D > 190 && !d.form && !this.les && !this.demo && this.kinds.includes('rain')) { let e = Math.atan2(-dy, -dx) - d.a; e -= Math.round(e / 6.283185307) * 6.283185307; if (Math.abs(e) < 0.8) { d.a += clamp(e, -0.4 * d_, 0.4 * d_); d.vx = Math.cos(d.a) * d.s; d.vy = Math.sin(d.a) * d.s; } } // rain leans a little towards you while it is far
      if (d.bend && d_) { d.a += d.bend * d_; d.vx = Math.cos(d.a) * d.s; d.vy = Math.sin(d.a) * d.s; } if (this.place === 'sea' && !d.kind && d.in && d_) d.x += 34 * Math.sin(T * 1.7) * d_; /* the swell carries them all together */ if (d.drift > 0) { const k = d.drift / 0.9; d.x += Math.cos(d.a) * d.dv * 2 * k * dt; d.y += Math.sin(d.a) * d.dv * 2 * k * dt; d.drift -= dt; } else { d.x += d.vx * d_; d.y += d.vy * d_ + (d.in && d.kind !== 'king' ? wind : 0); /* he is too heavy for the wind */ }
      D = Math.hypot(d.x - p.x, d.y - p.y);
      if (how) { if (D < d.r + reach) { if (d.kind === 'king') { this.smack(d, how); continue; } if (how === 'big') this.toss(d); this.kill(d, how, worth); this.bites++; continue; } }
      if (twin && twin.t > 0.6 && Math.hypot(d.x - twin.x, d.y - twin.y) < d.r + 13) { this.kill(d, 'decoy', 20); continue; }
      if (HUNTS[d.kind] && d.h !== 'tired' && !twin) { fear = Math.max(fear, clamp(1.25 - D / 240, 0, 1) * (d.h === 'come' ? 0.5 : 1)); if (d.near && D > 75) d.near = false; }
      if (D < d.r + this.r - 3) { if (!d.miss) hit(d); } else if (!d.near && D < d.r + this.r + 16) { d.near = true; if (!safe) { const q = clamp(1 - (Math.abs((d.x - p.x) * (d.vy - this.pv.y) - (d.y - p.y) * (d.vx - this.pv.x)) / (Math.hypot(d.vx - this.pv.x, d.vy - this.pv.y) || 1) - d.r - this.r) / 18, 0, 1); this.near++; this.add(1 + 2 * q); this.charge(0.05); this.warm(0.05 + 0.07 * q); this.mark('near'); if (++this.lv.near >= 6) this.seek('clover'); this.ev.push({ k: 'near', d: q, x: d.x, y: d.y, a: Math.atan2(d.y - p.y, d.x - p.x) }); } }
    }
    this.darts = this.darts.filter(d => !d.gone && (d.seg || !(d.x < -40 && d.vx <= 0 || d.x > W + 40 && d.vx >= 0 || d.y < -40 && d.vy <= 0 || d.y > H + 40 && d.vy >= 0)));

    this.prey = null;
    this.fear += (fear - this.fear) * Math.min(1, dt * 5);
    for (const w of this.walls) {
      w.y += w.v * d_ * (this.wave.breath ? 1.2 : 1) + wind; const near = Math.abs(w.y - p.y), shut = x => Math.abs(x - w.gap) > w.gw / 2 - this.r + 3;
      if (how) { if (near < 13 + (reach > 14 ? reach - 8 : 3) && shut(p.x)) this.kill(w, how, 6); } if (w.gone) continue;
      if (near < 13 && shut(p.x)) hit(w); if (!w.done && w.y > p.y + 13) { w.done = true; this.add(2); if (++this.walled >= 8) this.seek('chain', 0.6); this.warm(0.04); this.ev.push({ k: 'through' }); }
    }
    if (this.wave.rest) for (const w of this.walls) { w.gw += W * 1.6 * d_; if (w.gw > W * 2) w.gone = true; } // walls open for the rest
    this.walls = this.walls.filter(w => !w.gone && w.y < H + 20);

    for (const b of this.booms) {
      if (b.gone) continue; b.t += d_; b.y += (b.v || 0) * d_ + wind; const D = Math.hypot(b.x - p.x, b.y - p.y) || 1; if (b.done) continue;
      if (how && T - b.at > 0.35 && D < b.R * 0.5 + reach) { this.kill(b, how, 15); continue; }
      if (b.t >= b.T) { b.done = true; this.ev.push({ k: 'boom', x: b.x, y: b.y, R: b.R, soft: false }); for (const d of this.darts) if (!d.gone && d.in && !d.food && Math.hypot(d.x - b.x, d.y - b.y) < b.R) { if (d.kind === 'king') this.smack(d, 'crash'); else this.wreck(d.x, d.y, Math.atan2(d.y - b.y, d.x - b.x), d); } if (D < b.R + 4) { if (how) this.kill(b, how, 15); else hit(b); } }
    }
    this.booms = this.booms.filter(b => !b.gone && b.t < b.T + 0.3);

    const got = this.caught(); if (got) { if (how) this.push(140, how); else if (this.act > 0) this.push(120, 'pal'); else hit(got); }
    const pull = rush ? 210 : this.mag > 0 ? 190 : on.fly > 0 && this.power_('fly') > 1 ? 120 : 0;
    for (const s of this.stars) { s.t += dt; if (s.life && s.t > s.life) { s.got = 1; continue; } if (s.orb && !s.fly) { const q = s.orb; if (q.gone || q.y > H + 100) { s.got = 1; continue; } s.a += d_ * 0.9; s.x = q.x + Math.cos(s.a) * q.belt; s.y = q.y + Math.sin(s.a) * q.belt; } else if (s.hop > 0 && !s.fly) { s.hop -= dt; s.x = clamp(s.x + s.vx * dt, 14, W - 14); s.y += s.vy * dt; s.vx *= 1 - 2.4 * dt; s.vy *= 1 - 2.4 * dt; } else if (!s.stay && !s.fly) { s.y += s.ride !== undefined ? s.ride * d_ : go; if (s.side) s.x += s.side * d_; } const D = Math.hypot(s.x - p.x, s.y - p.y); if (pull && D < pull && s.t > 0.1) s.fly = 1; if (s.fly) { const v = (s.v = Math.min(rush ? 1300 : 900, (s.v || (rush ? 420 : 160)) + 1500 * dt)) * dt / (D || 1); s.x += (p.x - s.x) * Math.min(1, v); s.y += (p.y - s.y) * Math.min(1, v); }
      if (D < 26 + (big ? reach - 10 : 0)) { s.got = true; this.coin(1); this.warm(s.row === -1 ? 0.018 : 0.006); this.run = this.t - (this.runT || -9) < 0.7 ? (this.run || 0) + 1 : 1; this.runT = this.t; this.ev.push({ k: 'coin', x: s.x, y: s.y, n: this.run }); if (this.les && this.les.n === 3) this.win(); } }
    this.stars = this.stars.filter(s => !s.got && (s.y < H + 30 || s.orb || s.palm) && s.x > -120 && s.x < W + 120);
    if (!by) return; if (this.demo && !this.shield) { this.grace = 1; return; }
    if (this.les) { this.grace = 1; this.les.oops = 1.6; this.darts = []; this.ev.push({ k: 'oops', x: p.x, y: p.y }); return; } // in the practice you only learn
    if (this.shield) { this.shield = 0; this.grace = 1.1; this.ev.push({ k: 'saved', x: p.x, y: p.y }); this.blow(p.x, p.y, 110, 'shield', 0); }
    else { this.over = true; this.by = by; this.ev.push({ k: 'over', x: p.x, y: p.y }); }
  }
}
/* ---- Ice, Jungle and Desert (31 December 2026). All their rules are here; their looks are in at_lands.js ----
   Each thing has: make (what it is), step (what it does, in the time of the world), far (how far x, y is from its black part: only that kills), ahead (where it will be in T seconds, for the bots). ride: how much of the road's speed it takes. great: nothing breaks it.
   They hang themselves round the methods of Drift (below), so the class does not have to know them. */
const land_ = (a, b, k) => a + (b - a) * clamp(k, 0, 1), LANDS = {
  /* Ice: a black boulder of stone and ice. First its lane lies on the road, then it rolls down it. It rolls up every shadow in its way and grows, and when it is full, or at the end of the road, it bursts into coins. free: the king's: it bounces off the edges. */
  ball: { name: 'Boulder', say: 'It rolls shadows up', ride: 0,
    make: (g, big) => ({ y: -64, r: 20 + 4 * big, T: 0.8, v: clamp(300 + 20 * g.heat, 290, 390) * g.size, a: HALF, fat: 0, held: [], way: 0 }),
    born(g, q) { q.x0 = q.x; q.y0 = q.y; q.r0 = q.r; },
    step(g, q, d_, go, hurt) {
      const { p, darts, W, H } = g, on = q.t - q.T; if (on <= 0) return; if (on < d_ * 1.5) g.ev.push({ k: 'roll', x: q.x, y: 0, r: q.r }); const c = Math.cos(q.a), s = Math.sin(q.a); q.x += c * q.v * d_; q.y += s * q.v * d_; q.way += q.v * d_; q.fat = Math.max(0, q.fat); q.r += (q.r0 + Math.min(12, q.way * 0.016) + 4 * Math.min(6, q.took) - q.r) * Math.min(1, d_ * 7);
      if (q.free) { if (q.x < q.r && c < 0 || q.x > W - q.r && c > 0) { q.a = Math.PI - q.a; g.ev.push({ k: 'bonk_', x: q.x, y: q.y, r: q.r }); } if (q.y > H - q.r && s > 0) { q.a = -q.a; g.ev.push({ k: 'bonk_', x: q.x, y: q.y, r: q.r }); } }
      for (const d of darts) { if (d.gone || !d.in || d.food || d.bub || d.spin || d.stuck || d.seg) continue; if (Math.hypot(d.x - q.x, d.y - q.y) > q.r + d.r * 0.5 || d.kind === 'king' && q.t < 1.2) continue; const r = d.r; g.eat(d, q); if (d.kind === 'king') return this.burst(g, q); if (d.gone && q.held.length < 6) q.held.push({ a: Math.atan2(d.y - q.y, d.x - q.x), r, at: q.way }); }
      if (q.t - q.T > 0.12 && this.far(g, q, p.x, p.y) < g.r - 4) hurt(q); if (q.took > 5 || q.took && q.y > H * 0.9 || q.free && q.t > 5.5) this.burst(g, q); },
    burst(g, q) { q.gone = true; g.ev.push({ k: 'shed', x: q.x, y: q.y, r: q.r, n: q.took }); for (const d of g.darts) if (!d.gone && d.in && !d.food && d.kind !== 'king' && !d.seg && Math.hypot(d.x - q.x, d.y - q.y) < q.r + 60) g.eat(d, q); if (q.took) g.fountain(q.x, clamp(q.y, 60, g.H - 60), Math.min(9, 2 + 2 * q.took)); },
    far: (g, q, x, y) => q.t < q.T ? 1e9 : Math.hypot(q.x - x, q.y - y) - q.r,
    ahead(g, q, T) { const u = Math.max(0, T - Math.max(0, q.T - q.t)); return { ...q, t: q.t + T, x: q.x + Math.cos(q.a) * q.v * u, y: q.y + Math.sin(q.a) * q.v * u, r: q.r + 2 }; } },
  /* Ice, the great moment: an avalanche that comes from below. It looks over the edge, light stands over its two openings, then it rises over the whole road. */
  slide: { ride: 0, great: 1,
    make: g => ({ x: g.W / 2, y: g.H + 64, r: 24, T: 1.75, v: clamp(270 + 22 * g.heat, 260, 360) * g.size, gaps: [g.W / 2], gw: 96 }),
    step(g, q, d_, go, hurt) { const { p, H } = g, u = q.t / q.T; if (u < 1) q.y = H + 64 - 122 * u * u * (3 - 2 * u); else { if (!q.up) { q.up = 1; g.ev.push({ k: 'rise', x: p.x, y: H - 60 }); } q.y -= q.v * Math.min(1, 0.35 + (q.t - q.T) * 1.8) * d_; if (q.y < -90) q.gone = true; } for (const d of g.darts) if (!d.gone && d.in && !d.food && !d.seg && d.kind !== 'king' && this.far(g, q, d.x, d.y) < d.r * 0.3) g.eat(d, q); if (this.far(g, q, p.x, p.y) < g.r - 4) hurt({ kind: 'slide', x: p.x, y: this.crest(q, p.x), r: q.r }); },
    crest: (q, x) => q.y + 10 * Math.sin(x * 0.024 + q.t * 1.3),
    far(g, q, x, y) { let out = -1e9; for (const o of q.gaps) out = Math.max(out, q.gw / 2 - Math.abs(x - o)); const up = Math.abs(y - this.crest(q, x)) - q.r; return out > 0 ? Math.max(up, out) : up; },
    ahead: (g, q, T) => ({ ...q, t: q.t + T, y: q.t + T < q.T ? q.y - 60 * T : q.y - q.v * Math.max(0, Math.min(T, q.t + T - q.T)) }) },
  /* Jungle: a hungry flower. Come near, or let a shadow come near, and it opens its mouth, waits a moment and snaps. Fed with three it blooms: coins, and it never bites again. h: wait, open, snap, chew, bloom. */
  trap: { name: 'Hungry flower', say: 'Feed it three shadows', ride: 1,
    make: (g, big) => ({ y: -100, r: 15 + 2 * big, R: 62 + 5 * big, h: 'wait', hT: 0, wait: clamp(0.74 - 0.04 * g.heat, 0.58, 0.74), fed: 0, need: 3 }),
    step(g, q, d_, go, hurt) {
      const { p, darts } = g, to = h => { q.h = h; q.hT = 0; }, near = (o, R) => Math.hypot(o.x - q.x, o.y - q.y) < R; q.hT += d_;
      if (q.h === 'wait') { const you = near(p, q.R + 30); if (q.t > 0.25 && q.y > -20 && (you || darts.some(d => !d.gone && d.in && !d.food && !d.bub && !d.seg && near(d, q.R * (d.kind ? 1 : 0.8))))) { to('open'); q.mine = you; g.ev.push({ k: 'stir', x: q.x, y: q.y }); } }
      else if (q.h === 'open' && q.hT > q.wait) { to('snap'); let n = 0; for (const d of darts) if (!d.gone && d.in && !d.food && !d.seg && near(d, q.R + d.r * 0.4)) { if (d.kind === 'king') { g.eat(d, q); q.gone = true; continue; } g.eat(d, q); if (d.gone) { q.fed++; n++; } } g.ev.push({ k: 'snap', x: q.x, y: q.y, r: q.R, n }); }
      else if (q.h === 'snap' && q.hT > 0.24) to('chew');
      else if (q.h === 'chew' && q.hT > (q.fed >= q.need ? 0.4 : 0.85)) { if (q.fed >= q.need) { to('bloom'); g.add(10); g.charge(0.08); g.fountain(q.x, q.y, 8); g.ev.push({ k: 'bloom', x: q.x, y: q.y }); } else to('wait'); }
      if (this.far(g, q, p.x, p.y) < g.r - 4) hurt(q); },
    mouth: q => q.h === 'wait' ? q.r * 1.1 : q.h === 'open' ? q.r * 1.3 : q.h === 'snap' ? q.R : 0,
    far(g, q, x, y) { const r = this.mouth(q); return r ? Math.hypot(q.x - x, q.y - y) - r : 1e9; },
    ahead(g, q, T) { const m = { ...q, t: q.t + T, y: q.y + g.vy * T }; if (q.h === 'open' && q.hT + T > q.wait - 0.08) m.h = q.hT + T < q.wait + 0.3 ? 'snap' : 'chew'; if (q.h === 'snap' && q.hT + T > 0.27) m.h = 'chew'; return m; } },
  /* Jungle: a log that rolls down the road, from x - L to x + L. Shadows in its way are crushed. */
  log: { ride: 1, make: g => ({ y: -44, r: 14, L: 90, v: 60 }),
    step(g, q, d_, go, hurt) { const { p } = g; q.y += q.v * d_; for (const d of g.darts) if (!d.gone && d.in && !d.food && !d.seg && d.kind !== 'king' && this.far(g, q, d.x, d.y) < d.r * 0.4) g.eat(d, q); if (this.far(g, q, p.x, p.y) < g.r - 4) hurt(g.act > 0 || g.safe ? q : { kind: 'log', x: clamp(p.x, q.x - q.L, q.x + q.L), y: q.y, r: q.r }); if (!q.past && q.y > p.y + 24) { q.past = 1; if (q.lead) { g.add(2); g.ev.push({ k: 'through', x: p.x, y: p.y }); } } },
    far: (g, q, x, y) => Math.hypot(Math.max(0, Math.abs(x - q.x) - q.L), y - q.y) - q.r,
    ahead: (g, q, T) => ({ ...q, y: q.y + (g.vy + q.v) * T }) },
  /* Jungle, the great moment: a snake as long as the road. It winds down between you and the other side, and what meets it breaks. Its way: at(u). u runs down the road, its head is at u = head. */
  python: { ride: 0.75, great: 1,
    make: g => ({ x: g.W / 2, y: 0, r: 27, A: g.W * 0.235, k: 6.2832 / 600, ph: 0, long: 860, v: clamp(230 + 16 * g.heat, 225, 300) * g.size, head: -70 }),
    at: (q, u) => [q.x + q.A * Math.sin(q.k * u + q.ph), q.y + u], thick: (q, u) => { const b = (q.head - u) / q.long; return q.r * (b < 0.06 ? 0.86 : b > 0.6 ? Math.max(0.12, 1 - (b - 0.6) / 0.4 * 0.9) : 1); },
    step(g, q, d_, go, hurt) { const { p, H } = g; q.head += q.v * d_; if (q.y + q.head - q.long > H + 60) q.gone = true; for (const d of g.darts) if (!d.gone && d.in && !d.food && !d.seg && d.kind !== 'king' && this.far(g, q, d.x, d.y) < d.r * 0.3) g.eat(d, q); if (this.far(g, q, p.x, p.y) < g.r - 4) { const [x] = this.at(q, p.y - q.y); hurt({ kind: 'python', x, y: p.y, r: q.r }); } },
    far(g, q, x, y) { let m = 1e9; const c = y - q.y; if (c > q.head + 90 || c < q.head - q.long - 90) return 60; for (let u = Math.max(q.head - q.long, c - 84); u <= Math.min(q.head, c + 84); u += 12) { const [a, b] = this.at(q, u); m = Math.min(m, Math.hypot(a - x, b - y) - this.thick(q, u)); } const [a, b] = this.at(q, q.head); return Math.min(m, Math.hypot(a - x, b - y) - q.r * 1.12); },
    ahead: (g, q, T) => ({ ...q, y: q.y + g.vy * 0.75 * T, head: q.head + q.v * T }) },
  /* Desert: a whirl of sand that walks from side to side. It catches shadows, swings them round and throws them at the others. to: the king's, it flies out to where you stood and back to where he stood. */
  twister: { name: 'Sand whirl', say: 'It throws shadows at shadows', ride: 0.55,
    make: (g, big) => ({ y: -90, r: 15 + 2 * big, R: 70 + 10 * big, A: g.W * 0.2, w: 1.5, ph: g.rnd(0, 6), held: [] }),
    born(g, q) { q.x0 = clamp(q.x, q.A + 24, g.W - q.A - 24); q.y0 = q.y; if (!q.to) q.x = q.x0 + q.A * Math.sin(q.ph); },
    step(g, q, d_, go, hurt) {
      const { p, darts, W } = g; if (q.to) { const u = q.t / 3.3; if (u > 1) { q.gone = true; return; } const k = Math.sin(u * Math.PI); q.x = q.x0 + (q.to.x - q.x0) * k; q.y = q.y0 + (q.to.y - q.y0) * k; } else q.x = q.x0 + q.A * Math.sin(q.w * q.t + q.ph);
      for (const d of darts) { if (d.gone || !d.in || d.food || d.bub || d.spin || d.stuck || d.seg) continue; const D = Math.hypot(d.x - q.x, d.y - q.y); if (d.kind === 'king') { if (q.t > 1.7 && D < q.r + d.r) { g.eat(d, q); q.gone = true; } continue; } if (D > q.R || q.held.length > 4) continue; const a = Math.atan2(d.y - q.y, d.x - q.x), { r } = d; g.eat(d, q); if (d.gone) q.held.push({ a, R: D, r, t: 0, id: d.id }); }
      for (const o of q.held) { o.t += d_; o.a += (6 + 9 * Math.min(1, o.t * 2)) * d_; o.R += (q.r + 24 - o.R) * Math.min(1, d_ * 6); o.x = q.x + Math.cos(o.a) * o.R; o.y = q.y + Math.sin(o.a) * o.R * 0.82; if (o.t > 0.62) { o.off = 1; let b = null, m = 460; for (const d of darts) if (!d.gone && d.in && !d.food && !d.aim_) { const D = Math.hypot(d.x - o.x, d.y - o.y); if (D < m) { m = D; b = d; } } if (b && b.kind !== 'king') b.aim_ = 1; const a = b ? Math.atan2(b.y + b.vy * m / 640 - o.y, b.x + b.vx * m / 640 - o.x) : Math.atan2(o.y - p.y, o.x - p.x); g.shot(o.x, o.y, a, Math.max(8, o.r), 640, 'swing'); g.ev.push({ k: 'fling', x: o.x, y: o.y, a }); } } q.held = q.held.filter(o => !o.off);
      if (q.t > 0.5 && this.far(g, q, p.x, p.y) < g.r - 4) hurt(q); void W; },
    far(g, q, x, y) { let m = Math.hypot(q.x - x, q.y - y) - q.r; for (const o of q.held) if (o.x) m = Math.min(m, Math.hypot(o.x - x, o.y - y) - 7); return m; },
    ahead(g, q, T) { const m = { ...q, t: q.t + T, held: [], r: q.held.length ? q.r + 32 : q.r }; if (q.to) { const k = Math.sin(Math.min(1, (q.t + T) / 3.3) * Math.PI); m.x = q.x0 + (q.to.x - q.x0) * k; m.y = q.y0 + (q.to.y - q.y0) * k; } else { m.x = q.x0 + q.A * Math.sin(q.w * m.t + q.ph); m.y = q.y + g.vy * 0.55 * T; } return m; } },
  /* Desert, the great moment: the worm. The sand trembles where it comes out (a), a ring fills where it will come down (b), then it flies over the road in a bow. Under the bow you are safe. It comes down hard: shadows there die, coins jump out. */
  worm: { ride: 0.3, great: 1,
    make: () => ({ x: 0, y: 0, r: 24, high: 170, long: 430, v: 640, T: 1.05 }),
    /* ax, ay, bx, by: from where to where. P: its way in small steps, S: how long it is. */
    born(g, q) { q.x = q.y = 0; q.v *= g.size; const at = u => [q.ax + (q.bx - q.ax) * u, q.ay + (q.by - q.ay) * u - 4 * q.high * u * (1 - u)]; q.P = [[...at(0), 0]]; for (let i = 1; i <= 48; i++) { const [x, y] = at(i / 48), o = q.P[i - 1]; q.P.push([x, y, o[2] + Math.hypot(x - o[0], y - o[1])]); } q.S = q.P[48][2]; if (q.dur) q.v = q.S / q.dur; },
    at(q, s) { const P = q.P; let i = 1; while (i < 48 && P[i][2] < s) i++; const a = P[i - 1], b = P[i], k = clamp((s - a[2]) / (b[2] - a[2] || 1), 0, 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + q.y, Math.atan2(b[1] - a[1], b[0] - a[0])]; },
    head: q => (q.t - q.T) * q.v,
    step(g, q, d_, go, hurt) { const { p } = g, s = this.head(q); if (s > 0 && !q.up) { q.up = 1; g.ev.push({ k: 'wormUp', x: q.ax, y: q.ay + q.y, r: q.r }); } if (s > q.S && !q.down) { q.down = 1; const y = q.by + q.y; g.ev.push({ k: 'wormIn', x: q.bx, y, r: q.r }); for (const d of g.darts) if (!d.gone && d.in && !d.food && !d.seg && Math.hypot(d.x - q.bx, d.y - y) < q.r * 3.4) g.eat(d, q); g.fountain(q.bx, y, q.r > 18 ? 5 : 2); }
      if (s - q.long > q.S + q.v * 0.3) q.gone = true; if (s > 0) for (const d of g.darts) if (!d.gone && d.in && !d.food && !d.seg && d.kind !== 'king' && this.far(g, q, d.x, d.y) < d.r * 0.3) g.eat(d, q); if (this.far(g, q, p.x, p.y) < g.r - 4) { let x = q.ax, y = q.ay + q.y, m = 1e9; for (let u = Math.max(0, s - q.long); u <= Math.min(q.S, s); u += 12) { const [a, b] = this.at(q, u), D = Math.hypot(a - p.x, b - p.y); if (D < m) { m = D; x = a; y = b; } } hurt({ kind: 'worm', x, y, r: q.r }); } },
    far(g, q, x, y) { const s = this.head(q); if (s < 0) return 60; let m = 1e9; for (let u = Math.max(0, s - q.long); u <= Math.min(q.S, s); u += 13) { const [a, b] = this.at(q, u); m = Math.min(m, Math.hypot(a - x, b - y) - q.r); } return m; },
    ahead: (g, q, T) => ({ ...q, t: q.t + T, y: q.y + g.vy * 0.3 * T }) },
};
{ const { peril, far, trouble, kill, think } = Drift.prototype; Object.assign(Drift.prototype, {
    peril(o = {}) { const L = LANDS[o.kind || (WORLD[this.place] || {}).toy]; if (!L) return peril.call(this, o); const q = peril.call(this, { ...L.make(this, clamp((this.lvl - 1) / 6, 0, 1)), wake: 1e9, ...o }); /* wake: the common loop never hurts with it, step does */ if (L.great) q.great = 1; if (L.born) L.born(this, q); return q; },
    far(q, x, y) { const L = LANDS[q.kind]; return L ? L.far(this, q, x, y) : far.call(this, q, x, y); },
    /* Where a danger of these places will be in T seconds. */
    ahead(q, T) { return LANDS[q.kind].ahead(this, q, T); },
    kill(o, ...a) { if (!o.great) kill.call(this, o, ...a); },
    trouble(dt, d_, go, hit) {
    const w0 = this.trickT, calm = this.act > 0 || this.safe; trouble.call(this, dt, d_, go, hit); if (!LANDS[(WORLD[this.place] || {}).toy] || this.les || this.demo) return;
    if (this.trickT > w0) this.trick_(this.darts.find(d => d.kind === 'king' && !d.gone));
    for (const q of this.perils.slice()) { const L = LANDS[q.kind]; if (!L || q.gone) continue; q.y -= go * (1 - L.ride); L.step(this, q, d_, go, o => { if (o.great || o !== q) { if (!calm) hit(o); } else hit(o); }); }
    this.perils = this.perils.filter(q => !q.gone && (q.kind !== 'ball' || q.y > -90)); },
    /* What the king does there. It can always be turned against him: lead him back into it. */
    trick_(K) { if (!K) return; const { p } = this, a = Math.atan2(p.y - K.y, p.x - K.x);
    if (this.place === 'frost') this.peril({ x: K.x + Math.cos(a) * 20, y: K.y + Math.sin(a) * 20, a: a + this.one([-0.5, 0.5]), r: 17, T: 0.35, v: 250 * this.size, free: 1 });
    if (this.place === 'wild') this.peril({ x: K.x, y: K.y, R: 78, T: 0, fed: 0, need: 9 });
    if (this.place === 'dune' && !this.perils.some(q => q.to)) this.peril({ x: K.x, y: K.y, r: 15, R: 58, to: { x: p.x + Math.cos(a) * 60, y: p.y + Math.sin(a) * 60 } }); },
    /* How the hunters run there. Ice: they slip, and shoot past you. Jungle: they creep up, then they dash. Desert: they wind like snakes. */
    think(d, d_) { const x = d.vx, y = d.vy; think.call(this, d, d_); if (d.kind !== 'chase' || d.h !== 'hunt' || !LANDS[(WORLD[this.place] || {}).toy]) return;
    if (this.place === 'frost') { const k = Math.min(1, d_ * 3.4); d.vx = x + (d.vx * 1.1 - x) * k; d.vy = y + (d.vy * 1.1 - y) * k; }
    if (this.place === 'wild') { const D = Math.hypot(d.x - this.p.x, d.y - this.p.y), k = land_(1.2, 0.7, (D - 130) / 110); d.vx *= k; d.vy *= k; }
    if (this.place === 'dune') { const b = 0.62 * Math.sin(this.t * 6.5 + d.id), c = Math.cos(b), s = Math.sin(b), vx = d.vx; d.vx = vx * c - d.vy * s; d.vy = vx * s + d.vy * c; } },
}); }
/* Their figures. */
{ const first = FORMS.lesson, less = {
    frost(g, h, at, x) { const { W } = g; for (const o of [0, 1]) at(o * 2.1, () => { const u = o ? W - x : x; for (let i = 0; i < 5; i++) g.fall(u + (i % 2 ? 9 : -9), 128 + i * 9); g.peril({ x: u, T: 0.9 }); }); return 4.8; },
    wild(g, h, at, x) { g.peril({ x }); for (let i = 0; i < 7; i++) at(0.35 + i * 0.45, () => g.fall(x + (i % 2 ? 1 : -1) * (10 + i * 3), g.vy + 170)); return 4.6; },
    dune(g, h, at, x) { g.peril({ x, A: 26 }); for (let i = 0; i < 8; i++) at(0.7 + i * 0.34, () => g.fall(x + (i % 2 ? 50 : -50), 265)); return 4.6; } };
  FORMS.lesson = (g, h, at) => less[g.place] ? (g.hush = 5, less[g.place](g, h, at, g.W * (g.p.x < g.W / 2 ? 0.72 : 0.28))) : first(g, h, at); }
Object.assign(FORMS, {
  /* ---- Ice: silence, then something heavy ---- */
  /* One ball after the other, each in another lane, and hunters that follow you in front of them. */
  alley(g, h, at) { const { W } = g, n = clamp(Math.round(3 + 0.7 * h), 3, 5), d = room(h, 1.1, 0.78, 3), s = g.one([-1, 1]); for (let i = 0; i < n; i++) at(i * d, () => g.peril({ x: clamp(i % 2 ? g.p.x : W * (0.5 + 0.27 * s * (i % 4 ? -1 : 1)), 44, W - 44) })); for (let i = 0; i < (h > 1.2 ? 3 : 2); i++) at(0.7 + i * 0.9, () => g.hunt('chase', W * (0.5 - 0.3 * s * (i % 2 ? -1 : 1)), -14)); return n * d + 1.6; },
  /* Two balls that cross the road, one from each side, and a stream of shadows in the middle that they roll up. */
  skate(g, h, at) { const { W, H } = g, s = g.one([0, 1]), one = q => { const x = W * (q ? 0.9 : 0.1); g.peril({ x, a: Math.atan2(H * 0.9 + 64, W * (q ? 0.12 : 0.88) - x) }); }, n = Math.round(room(h, 6, 11)); one(s); at(0.75, () => one(1 - s)); if (h > 1.4) at(2, () => one(s)); for (let i = 0; i < n; i++) at(0.2 + i * 1.9 / n, () => g.fall(W / 2 + (i % 2 ? 24 : -24), g.speed(h) * 0.72)); at(1.2, () => g.hunt('chase', W * (s ? 0.2 : 0.8), -14)); return h > 1.4 ? 4.8 : 3.8; },
  /* Shadows that stand like pins, and a ball behind them. */
  pins(g, h, at) { const { W } = g, x = clamp(g.p.x, 110, W - 110), v = g.speed(h) * 0.6, rows = h > 1.2 ? 4 : 3; for (let r = 0; r < rows; r++) at(r * 34 / v, () => { for (let i = 0; i <= r; i++) g.fall(x + (i - r / 2) * 40, v); }); at(0.25, () => g.peril({ x, T: 1, v: Math.max(v * 2, 340), r: 26 })); for (const q of h > 1 ? [-1, 1] : [g.one([-1, 1])]) at(1.7, () => g.hunt('chase', q < 0 ? -12 : W + 12, 120)); return 3.7; },
  /* Small balls, one lane after the other, like a hand that runs over the keys, and back. */
  hail(g, h, at) { const { W } = g, n = 6, d = room(h, 0.24, 0.14, 3), s = g.one([0, 1]), k = h > 1.8 ? 3 : 2; g.hush = k * (n * d + 0.7); for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) at(j * (n * d + 0.6) + i * d, () => g.peril({ x: W * (0.1 + 0.8 * ((j + s) % 2 ? n - 1 - i : i) / (n - 1)), r: 12, T: 0.7, v: 430 * g.size })); if (h > 0.7) at(n * d + 0.2, () => g.hunt('chase', W / 2, -14)); return k * (n * d + 0.6) + 1.7; },
  /* The avalanche. */
  slide(g, h, at) { const { W } = g, gw = clamp(112 - 7 * h, 86, 112), one = () => { const a = W * g.rnd(0.18, 0.36), b = W * g.rnd(0.64, 0.82); g.peril({ kind: 'slide', gaps: [a, b], gw }); for (const x of [a, b]) for (let i = 0; i < 3; i++) g.stars.push({ x, y: g.H * 0.62 - i * 28, t: 0, row: -1, ride: 14 }); }; g.hush = 6; g.ev.push({ k: 'event', event: 'slide' }); one(); for (let i = 0; i < 7; i++) at(0.3 + i * 0.32, () => g.fall(30 + (W - 60) * ((i * 0.37) % 1), 180)); if (h > 1.3) at(3, one); return h > 1.3 ? 7.8 : 5; },
  /* ---- Jungle: it waits, and then it is fast ---- */
  /* Three flowers, one behind the other, left and right, and hunters behind you. */
  garden(g, h, at) { const { W } = g, s = g.one([-1, 1]), n = h > 1.3 ? 3 : 2; for (let i = 0; i < 3; i++) g.peril({ x: W * (0.5 + 0.23 * s * (i % 2 ? 1 : -1)), y: -90 - i * 190 }); for (let i = 0; i < n; i++) at(0.8 + i * 0.6, () => g.hunt('chase', W * (0.5 + 0.3 * s * (i % 2 ? 1 : -1)), -14)); return 4.6; },
  /* Two flowers side by side. The coins lie between them. */
  teeth(g, h, at) { const { W } = g, row = y => { for (const q of [-1, 1]) g.peril({ x: W * (0.5 + 0.26 * q), y, R: Math.min(66, W * 0.15) }); for (let i = 0; i < 4; i++) g.stars.push({ x: W / 2, y: y - 42 + i * 28, t: 0, row: -1 }); }; row(-100); if (h > 0.6) at(1.7, () => row(-100)); for (let i = 0; i < 2; i++) at(0.7 + i * 1.1, () => g.hunt('chase', W * (i ? 0.7 : 0.3), -14)); if (h > 1.6) at(1.6, () => g.swarm(W / 2, -14, 4)); return h > 0.6 ? 4.8 : 3.6; },
  /* Logs that roll down in a steady beat. Each has one gap, and the coins lie in it. */
  timber(g, h, at) { const { W } = g, n = clamp(Math.round(3.4 + 0.7 * h), 4, 6), d = room(h, 1.2, 0.92, 3), gw = Math.max(108, g.gate(h)); g.hush = n * d + 0.4; let last = null; for (let i = 0; i < n; i++) at(i * d, () => { const reach = 60 + 110 * d, m = gw / 2 + 10, x = clamp(last === null ? clamp(g.p.x + g.rnd(-90, 90), m, W - m) : last + (last < W / 2 ? 1 : -1) * g.rnd(90, reach), m, W - m); last = x; const a = x - gw / 2 + 24, b = W + 24 - x - gw / 2; if (a > 44) g.peril({ kind: 'log', x: -24 + a / 2, L: a / 2 - 14, lead: 1, gap: x, gw }); if (b > 44) g.peril({ kind: 'log', x: W + 24 - b / 2, L: b / 2 - 14, lead: a <= 44, gap: x, gw }); for (let j = 0; j < 2; j++) g.gold(x, g.vy + 60, 18 + j * 24); }); if (h > 0.9) at(1, () => g.hunt('chase', W / 2, -14)); return n * d + 1.3; },
  /* One great flower, a chain of shadows on both sides of it, and a pack. */
  feast(g, h, at) { const { W } = g, x = W * g.one([0.34, 0.5, 0.66]), n = Math.round(room(h, 7, 14)), v = g.speed(h) * 1.05; g.peril({ x, R: 82, r: 19, need: 4 }); for (let i = 0; i < n; i++) at(0.5 + i * 1.8 / n, () => g.fall(x + (i % 2 ? 1 : -1) * (88 + 20 * Math.sin(i)), v)); at(1, () => g.swarm(x < W / 2 ? W + 12 : -12, g.H * 0.2, h > 1.4 ? 5 : 3)); if (h > 1) at(1.9, () => g.hunt('chase', x, -14)); return 4; },
  /* The great snake. Coins lie in the hollows of its bends. */
  python(g, h, at) { const { W } = g; g.hush = 7.5; g.ev.push({ k: 'event', event: 'python' }); let q = null; at(0.6, () => { q = g.peril({ kind: 'python', ph: g.p.x < W / 2 ? 1.2 : 4.3, long: h > 1.3 ? 1100 : 860 }); }); for (let i = 0; i < 4; i++) at(1.6 + i * 1.05, () => { if (!q || q.gone) return; const u = -50 - q.y; if (u < q.head - q.long) return; const X = LANDS.python.at(q, u)[0], s = X < W / 2 ? 1 : -1; for (let j = 0; j < 3; j++) g.stars.push({ x: X + s * (62 + 6 * j), y: -20 - j * 26, t: 0, row: -1, ride: g.vy * 0.75 }); }); for (let i = 0; i < (h > 1.2 ? 3 : 2); i++) at(1.8 + i * 1.7, () => { if (q) g.hunt('chase', i % 2 ? W * 0.12 : W * 0.88, -14); }); return h > 1.3 ? 8 : 7; },
  /* ---- Desert: everything turns and winds ---- */
  /* One whirl in the middle, a chain of shadows on both sides, and hunters. */
  funnel(g, h, at) { const { W } = g, n = Math.round(room(h, 8, 14)), v = g.speed(h); g.peril({ x: W / 2 }); for (let i = 0; i < n; i++) at(0.5 + i * 2 / n, () => g.fall(W * (i % 2 ? 0.8 : 0.2) + 22 * Math.sin(i), v)); for (let i = 0; i < (h > 1.1 ? 3 : 2); i++) at(1 + i * 0.7, () => g.hunt('chase', W * (i % 2 ? 0.7 : 0.3), -14)); return 4.2; },
  /* Two whirls that dance: they come together and go apart. */
  dance(g, h, at) { const { W } = g, n = clamp(Math.round(2 + 0.8 * h), 2, 5); for (const q of [0, 1]) g.peril({ x: W * (q ? 0.74 : 0.26), A: W * 0.13, w: 1.7, ph: q ? Math.PI : 0, y: -90 - 60 * q }); for (let i = 0; i < 5; i++) at(0.3 + i * 0.2, () => g.gold(W / 2, 110)); for (let i = 0; i < n; i++) at(0.8 + i * 0.6, () => g.hunt('chase', W * (i % 2 ? 0.4 : 0.6), -14)); return 4.4; },
  /* A caravan walks across the road, one behind the other, up and down like dunes. A whirl waits on its way. */
  caravan(g, h, at) { const { W, H } = g, n = Math.round(room(h, 9, 16)), v = g.speed(h) * 0.72, go = (s, y0) => { for (let i = 0; i < n; i++) at(i * 34 / v, () => { const d = g.dart(s ? W + 12 : -12, y0 + 34 * Math.sin(i * 0.7), s ? Math.PI - 0.34 : 0.34, v, 6.5, { form: 1 }); void d; }); }, s = g.one([0, 1]); g.peril({ x: W * (s ? 0.34 : 0.66), A: W * 0.1, y: -40 }); go(s, H * 0.16); at(1.6, () => { if (h > 0.7) go(1 - s, H * 0.3); }); at(1.2, () => g.hunt('chase', W * (s ? 0.8 : 0.2), -14)); return h > 0.7 ? 5 : 4; },
  /* A small worm that jumps down the road, from ring to ring. The last but one is where you stand. */
  hops(g, h, at) { const { W, H } = g, n = 5, d = room(h, 0.76, 0.58, 3), one = (s, t0) => { let q = null; for (let i = 0; i < n; i++) at(t0 + i * d, () => { const x = q ? q.bx : W * (s ? 0.8 : 0.2), y = q ? q.by + q.y : H * 0.17; q = g.peril({ kind: 'worm', ax: x, ay: y, bx: i === n - 2 ? clamp(g.p.x, 50, W - 50) : W * (x > W / 2 ? 0.24 : 0.76), by: i === n - 2 ? clamp(g.p.y + 20, y + 40, H - 60) : y + H * 0.13, r: 13, high: 74, long: 150, dur: d, T: 0.75, next: i > 0 }); }); }, s = g.one([0, 1]); one(s, 0); if (h > 2.4) one(1 - s, 1.6); for (let i = 0; i < 2; i++) at(0.6 + i * 1.2, () => g.hunt('chase', W * g.rnd(0.2, 0.8), -14)); return n * d + 1.4; },
  /* The great worm: it jumps over the road, and the last ring is always where you stand. Coins lie under the bow. */
  worm(g, h, at) { const { W, H } = g, n = h > 1.4 ? 4 : 3, d = room(h, 1.95, 1.6, 3); let s = g.p.x < W / 2 ? 1 : 0; g.hush = n * d + 1; g.ev.push({ k: 'event', event: 'worm' }); for (let i = 0; i < n; i++) at(0.5 + i * d, () => { const bx = clamp(g.p.x, 46, W - 46), by = clamp(g.p.y, H * 0.34, H - 60); s = bx < W / 2 ? 1 : 0; const ax = s ? Math.max(bx + 210, W * 0.86) : Math.min(bx - 210, W * 0.14); g.peril({ kind: 'worm', ax: clamp(ax, 24, W - 24), ay: clamp(by + g.rnd(-70, 40), 170, H - 60), bx, by }); for (let j = 0; j < 4; j++) { const u = 0.32 + 0.12 * j; g.stars.push({ x: ax + (bx - ax) * u, y: by - 34, t: -0.4, row: -1, ride: g.vy * 0.3, life: 2.4 }); } if (h > 0.8 && i % 2 === 0) g.hunt('chase', g.rnd(0.2, 0.8) * W, -14); for (let j = 0; j < 2; j++) g.fall(W * (0.3 + 0.4 * j), g.speed(h) * 0.8); }); return n * d + 1.8; },
});
if (typeof module !== 'undefined') module.exports = { clamp, room, NEVER, LOOSE, Drift, ORBS, KEYS, FAMS, HUNTS, LEVELS, TWISTS, FORMS, OF, WORLD, LANDS, PLACES, PLKEYS, GOALS, FINDS, FSETS, MODES, PALS, PKEYS, POWERS, UPS, UPCOST, LVCOST, lastsFor, strongAt, SOON, formOf, TOOLS, POINTS, GONE, LESSONS, BEAM, WIND };
if (typeof module !== 'undefined') require('./moves.js'), require('./journey.js'); // the newer dangers. In the page build.py puts them behind this file
