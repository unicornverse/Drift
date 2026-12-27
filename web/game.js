"use strict";
/* Drift, the rules. Danger comes in waves, each with one clear character, then a breath in which two boosts are offered.
   The world always comes towards you (road). You are a dot made of something: a ring round you fills by itself, and a double tap lets your element loose. Coins buy characters and make them stronger. No drawing here. */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
/* The boosts (called orbs in the code). d: seconds. need: how many you took in your life before it joins the game. safe: nothing can hurt you while it lasts. */
const ORBS = {
  rush: { name: 'Rush', say: 'Smash through everything', d: 4.5, need: 0, safe: 1 },
  freeze: { name: 'Freeze', say: 'Touch one, all break', d: 6, need: 0, safe: 1 },
  big: { name: 'Big', say: 'Eat them and grow', d: 6.5, need: 0, safe: 1 },
  scare: { name: 'Scare', say: 'They run. Catch them', d: 6.5, need: 8, safe: 1 },
  bolt: { name: 'Bolt', say: 'Lightning strikes for you', d: 8, need: 20 },
  decoy: { name: 'Decoy', say: 'They chase your double', d: 8, need: 35 },
  moons: { name: 'Moons', say: 'They circle and smash', d: 8, need: 50 },
  bombs: { name: 'Bombs', say: 'You drop them behind you', d: 8, need: 70 },
  hole: { name: 'Hole', say: 'It swallows them all', d: 6, need: 95 },
  wind: { name: 'Wind', say: 'Move fast, blow them away', d: 8, need: 125 },
  crowd: { name: 'Crowd', say: 'Little ones fight for you', d: 8, need: 160 },
  tiny: { name: 'Tiny', say: 'Hard to hit, coins count double', d: 9, need: 200 },
};
/* Characters: what you are made of. One rule for all: the ring is full, you double tap, your power works, and while it works nothing can hurt you. say: what the double tap does. 'dot' is where everyone starts. */
const PALS = {
  dot: { name: 'Dot', say: 'A burst', cost: 0 },
  fire: { name: 'Fire', say: 'You burn all you touch', cost: 100 },
  water: { name: 'Water', say: 'A wave washes all away', cost: 300 },
  ice: { name: 'Ice', say: 'All near you freezes', cost: 500 },
  stone: { name: 'Stone', say: 'You smash the ground', cost: 700 },
  slime: { name: 'Slime', say: 'They stick, then fly off', cost: 900 },
  wood: { name: 'Wood', say: 'A ring of branches grows', cost: 1100 },
  gilt: { name: 'Gold', say: 'Danger turns to coins', cost: 1400 },
  happy: { name: 'Happy', say: 'You laugh them away', cost: 1700 },
  iron: { name: 'Iron', say: 'Danger bounces off', cost: 2000 },
  angry: { name: 'Angry', say: 'The closer, the bigger', cost: 2400 },
  steam: { name: 'Steam', say: 'You go through danger', cost: 2800 },
  sad: { name: 'Sad', say: 'Everything slows down', cost: 3200 },
  scared: { name: 'Scared', say: 'You jump to safety', cost: 3600 },
  mercury: { name: 'Mercury', say: 'You split into two', cost: 4200 },
  diamond: { name: 'Diamond', say: 'Rays of light turn round you', cost: 5000 },
};
const PKEYS = Object.keys(PALS);
/* Three bars for every character, five steps each. big: how far the power reaches. long: how long it works. soon: seconds until the ring is full. */
const UPS = [{ k: 'big', name: 'Power' }, { k: 'long', name: 'Lasts' }, { k: 'soon', name: 'Ready' }], UPCOST = [60, 120, 220, 380, 600], SOON = [12, 10.5, 9, 8, 7, 6];
/* 0 to 3: how grown a character looks, from the steps bought (15 is the Max form). */
const formOf = u => { const n = (u || []).reduce((a, b) => a + b, 0); return n >= 15 ? 3 : n >= 10 ? 2 : n >= 5 ? 1 : 0; };
/* The two helpers you find in the middle of a run. */
const TOOLS = { magnet: { name: 'Magnet', d: 8 }, shield: { name: 'Shield' } };
/* Everything you could buy in older versions and that is gone, and what it cost: whoever has one gets the coins back. MAGS: the magnet levels of 2.0. */
const GONE = { tug: 40, chip: 160, nut: 250, trey: 300, bub: 370, hoot: 700, penny: 800, dawn: 1000, zip: 100, lull: 300, kit: 700, nib: 1400, tank: 2200, puff: 3200, wisp: 4400, mix: 6000, storm: 600, tiny: 1500, beat: 2800, hole: 4500, space: 6500 }, MAGS = [0, 200, 700, 1700, 3500];
/* POINTS: every score is multiplied by this. HUNTS: the kinds that come after you. */
const POINTS = 20, HUNTS = { chase: 1, pounce: 1, pack: 1, king: 1 };
/* The practice: what is asked, and how many times. */
const LESSONS = [{ say: 'Drag to move', sub: 'Go to the ring', of: 3 }, { say: 'Dodge black', sub: 'One hit ends a run', of: 4 }, { say: 'Grab coins', sub: 'They make you stronger', of: 3 }, { say: 'Double tap', sub: 'When the ring is full', of: 1 }, { say: 'Take a boost', sub: 'Pick the one you like', of: 1 }];
/* A run is a row of levels: three waves each, then a rest. say: what is new. After the last one the levels are mixed from everything you have met. */
const LEVELS = [
  { say: 'Easy start', waves: ['rain', 'rain', 'walls'] },
  { say: 'They hunt you', waves: ['chase', 'walls', 'chase'] },
  { say: 'It will blow up', waves: ['blasts', 'chase', 'blasts'] },
  { say: 'They jump', waves: ['pounce', 'chase', 'king'] },
  { say: 'The pack', waves: ['pack', 'walls', 'pack'] },
  { say: 'Something behind you', waves: ['chase', 'blasts', 'maw'] },
  { say: 'From all sides', waves: ['sides', 'pounce', 'ring'] },
  { say: 'Crossfire', waves: ['cross', 'fan', 'king'] },
];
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
const FSETS = { road: 'On the way', boost: 'Inside a boost', shadow: 'From the shadows', brave: 'For the brave' };
const FINDS = [
  ['acorn', 'Acorn', 'road', 'Lies in the rest after level 1'], ['shell', 'Shell', 'road', 'Lies in the rest after level 2'], ['feather', 'Feather', 'road', 'Lies in the rest after level 3'], ['key', 'Key', 'road', 'Lies in the rest after level 4'], ['bell', 'Bell', 'road', 'Lies in the rest after level 5'], ['kite', 'Kite', 'road', 'Lies in the rest after level 6'],
  ['wheel', 'Wheel', 'boost', 'Rolls past in Rush'], ['crystal', 'Crystal', 'boost', 'Comes in Freeze'], ['cookie', 'Cookie', 'boost', 'Something to eat in Big'], ['mask', 'Mask', 'boost', 'Dropped in Scare'], ['bulb', 'Light bulb', 'boost', 'Glows in Bolt'], ['mirror', 'Mirror', 'boost', 'Shows two of you in Decoy'],
  ['tooth', 'Tooth', 'shadow', 'Three crashes in a row'], ['hook', 'Hook', 'shadow', 'Make a jumper crash'], ['bone', 'Fish bone', 'shadow', 'Break a whole pack'], ['pearl', 'Pearl', 'shadow', 'Survive the great shadow'], ['chain', 'Chain', 'shadow', 'Go through eight walls in a run'], ['crown', 'Crown', 'shadow', 'Beat the king'],
  ['clover', 'Clover', 'brave', 'Eight close calls in one level'], ['hourglass', 'Hourglass', 'brave', 'A level without a boost'], ['candle', 'Candle', 'brave', 'A level without your power'], ['compass', 'Compass', 'brave', 'Reach level 5'], ['dice', 'Dice', 'brave', 'Finish level 2 on Hard'], ['moon', 'Moon', 'brave', 'Reach level 8'],
].map(([id, name, set, hint]) => ({ id, name, set, hint }));
const KEYS = Object.keys(ORBS), FAMS = []; // FAMS: empty, the families are gone
/* heat: where it starts, what each level adds, what each wave inside a level adds. A level starts softer than the last one ended. 0 is gentle, 1 is lively, 3 is fierce. gap: added to wall gaps. warn: added to blast warnings. solo: levels before two kinds come together. */
const MODES = {
  easy: { name: 'Easy', say: 'Slow and wide. Just relax', heat: [0.12, 0.25, 0.13], gap: 26, warn: 0.3, solo: 8 },
  medium: { name: 'Medium', say: 'The real game', heat: [0.2, 0.35, 0.17], gap: 14, warn: 0.2, solo: 8 },
  hard: { name: 'Hard', say: 'Fast from the first second', heat: [0.85, 0.42, 0.2], gap: 0, warn: 0.05, solo: 3 },
};
class Drift {
  constructor(W, H, { mode = 'medium', pool = ['rush', 'freeze', 'big'], first = null, teach = false, pal = 'dot', up = [0, 0, 0], lesson = false, demo = false, knows = () => true, has = {}, armour = 0 } = {}) {
    Object.assign(this, { W, H, mode, pool, first, teach, p: { x: W / 2, y: H * 0.65 }, r: 9, t: 0, score: 0, darts: [], walls: [], booms: [], stars: [], orbs: [], twin: null, on: {}, full: {}, shield: 0, grace: 0, near: 0, taken: 0, used: {}, over: false, by: null, ev: [] });
    this.M = MODES[mode] || MODES.medium; this.size = clamp(Math.pow(W * H / (412 * 892), 0.25), 0.8, 1.06); // small screens get slower, fewer darts
    this.wave = { n: 0, i: 0, kind: 'calm', t: 0, breath: true, T: teach ? 0.4 : 3 }; this.lvl = 1; // n: waves so far. i: which of the three of this level. T: how long this wave, breath or rest lasts. A run starts with a few calm seconds
    this.seen = []; this.past = []; this.kinds = []; this.next = {}; this.ate = 0; this.eatT = 0; this.cracks = []; this.feedT = 0; this.offerT = 0; this.giftT = 0; this.quiet = 0; this.icy = 0; this.starT = teach ? 3 : 0.4; this.won = 0; this.last = null;
    this.huntT = this.rnd(4, 5.5); this.maw = null; this.fear = 0; this.wrecks = 0; this.wreckT = 0; this.ids = 0; this.zapT = 0; this.did = {}; this.pal = PALS[pal] ? pal : 'dot'; this.up = up; this.demo = demo; this.knows = knows; this.coins = 0; this.rowN = 0;
    /* tools: helpers lying on the field. mag: seconds the magnet still pulls. bites: eaten in Big. maw: the great shadow behind you. fear: 0..1, how close the hunters are. */
    this.tools = []; this.toolT = teach ? 12 : this.rnd(5, 9); this.toolN = 0; this.mag = 0; this.magFull = 1; this.bites = 0; this.fileT = 0; this.rings = [];
    /* road: how fast the world comes towards you. way: how far you have come. pw: how full your ring is, 1 is ready. act: seconds your power still works, of actFull. flames: the burning trail of Fire. crests: the waves of Water. */
    this.road = 90; this.way = 0; this.pw = lesson ? 0 : 0.35; this.act = 0; this.actFull = 1; this.flames = []; this.crests = []; this.nextCrest = 0; this.uses = 0; this.shots = []; this.goal = null; this.presents = []; this.presentT = 0; this.gifts = 0; this.has = has; this.finds = []; this.findN = 0; this.findQ = []; this.walled = 0; this.lv = { near: 0, boost: 0, power: 0, pack: 0 }; this.prey = null; this.moons = null; this.mines = []; this.mineT = 0; this.hole = null; this.crowdOf = null; this.crowdT = 0; this.gustT = 0; this.pv = { x: 0, y: 0, ox: W / 2, oy: H * 0.65 }; this.shield = armour; this.grove = null; this.ghost = null; this.half = null; this.ray = 0; this.laughT = 0; // see use()
    this.les = lesson ? { n: -1, got: 0, of: 0, t: 0, done: 0.01, next: 0, spot: null, oops: 0 } : null;
  }
  rnd(a, b) { return a + Math.random() * (b - a); }
  one(a) { return a[Math.floor(Math.random() * a.length)]; }
  add(n) { this.score += n * POINTS; }
  get safe() { for (const k in this.on) if (ORBS[k].safe) return true; return false; }
  move(dx, dy) { if (this.over) return; const p = this.p; p.x = clamp(p.x + dx, 10, this.W - 10); p.y = clamp(p.y + dy, 60, this.H - 10); }

  /* Coins: one kind, worth one each. They lie in lines and curves that one sweep of the finger takes. */
  coin(n) { this.coins += this.on.tiny > 0 ? 2 * n : n; this.mark('coins', n); }
  /* ---- goals, gifts and treasures ---- */
  mark(k, n = 1) { const g = this.goal; if (!g || g.k !== k || g.done || this.demo) return; g.got = Math.min(g.n, g.got + n); this.ev.push({ k: 'goalStep', goal: k, got: g.got, n: g.n, x: this.p.x, y: this.p.y }); if (g.got >= g.n) { g.done = true; this.add(20 * this.lvl); this.ev.push({ k: 'goalDone', goal: k, x: this.p.x, y: this.p.y }); } }
  aimGoal() { const l = this.lvl, first = ['coins', 'crash', 'near', 'power'][l - 1], k = first || this.one(Object.keys(GOALS).filter(k => !this.goal || k !== this.goal.k)); this.goal = { k, n: GOALS[k].n(l), got: 0, done: false }; this.lv = { near: 0, boost: 0, power: 0, pack: 0 }; this.ev.push({ k: 'goal', goal: k, n: this.goal.n, say: GOALS[k].say(this.goal.n) }); }
  present(x = clamp(this.p.x + this.one([-1, 1]) * this.rnd(60, 120), 50, this.W - 50), y = -40) { this.presents.push({ x, y, t: 0 }); }
  /* A treasure comes, if you do not have it yet: at most one at a time and three a run. */
  seek(id, chance = 1, wait = 0.6) { if (this.les || this.demo || this.has[id] || this.findN >= 3 || this.findQ.length || this.finds.length || Math.random() > chance) return false; this.findQ.push({ id, t: wait }); this.findN++; return true; }
  things(dt, go) {
    const { p, W, H } = this; if (this.presentT > 0) { this.presentT -= dt; if (this.presentT <= 0) this.present(); }
    for (const q of this.findQ) { q.t -= dt; if (q.t <= 0) { let x = 0; for (let i = 0; i < 9; i++) { x = this.rnd(36, W - 36); if (Math.abs(x - p.x) > 90) break; } this.finds.push({ id: q.id, x, y: -30, t: 0 }); } } this.findQ = this.findQ.filter(q => q.t > 0);
    for (const o of this.presents) { o.t += dt; o.y += go * 0.75 + (go ? 0 : dt * 40); if (o.t > 0.15 && Math.hypot(o.x - p.x, o.y - p.y) < 38) { o.got = 1; this.gifts++; this.add(10); this.ev.push({ k: 'gift', x: o.x, y: o.y }); } } this.presents = this.presents.filter(o => !o.got && o.y < H + 40);
    for (const o of this.finds) { o.t += dt; o.y += go * 0.75 + (go ? 0 : dt * 40); if (o.t > 0.15 && Math.hypot(o.x - p.x, o.y - p.y) < 34) { o.got = 1; this.has = { ...this.has, [o.id]: 1 }; this.add(25); this.ev.push({ k: 'find', id: o.id, x: o.x, y: o.y }); } } this.finds = this.finds.filter(o => !o.got && o.y < H + 40);
  }
  row(up = 0) { // up: how much further ahead it starts
    const { W, p } = this, id = ++this.rowN, n = 8, gap = 36, kind = Math.floor(Math.random() * 3), amp = this.rnd(30, 70) * this.one([-1, 1]), x = clamp(p.x + this.one([-1, 1]) * this.rnd(30, 150), 60 + Math.abs(amp), W - 60 - Math.abs(amp));
    for (let i = 0; i < n; i++) { const u = i / (n - 1), sx = kind === 0 ? x : kind === 1 ? x + amp * Math.sin(u * 3.1416) : x + amp * Math.sin(u * 6.2832); const s = { x: sx, y: -20 - up - i * gap, t: 0, row: id }; if (this.clear(s)) this.stars.push(s); }
  }
  /* A helper comes from ahead. The magnet comes about twice as often as the shield, and never two things that save you at once. */
  tool() { const { W } = this, k = this.toolN % 3 === 2 && !this.shield ? 'shield' : 'magnet', o = { k, x: this.rnd(50, W - 50), y: -30, t: 0, life: 20 }; if (this.clear(o)) { this.tools.push(o); this.toolN++; this.ev.push({ k: 'tool', tool: k, x: o.x, y: o.y }); } }
  get(k, x = this.p.x, y = this.p.y) { if (k === 'magnet') this.mag = this.magFull = TOOLS.magnet.d; else { this.shield = 1; } this.ev.push({ k: 'got', tool: k, x, y }); }
  /* ---- your element ---- */
  get grown() { return formOf(this.up); }
  /* The double tap. Returns true if the power went off. */
  use() {
    if (this.over || this.pw < 1 || (this.les && this.les.n < 3)) return false; const { p } = this, [big, long] = this.up, k = this.pal; this.pw = 0; this.uses++; this.lv.power++; this.mark('power');
    this.act = this.actFull = { dot: 0.5 + 0.15 * long, fire: 2.6 + 0.4 * long, water: 0.9 + 0.5 * long, ice: 1.6 + 0.3 * long, stone: 0.7 + 0.3 * long, slime: 1.7 + 0.35 * long, wood: 2.4 + 0.45 * long, gilt: 2.4 + 0.4 * long, happy: 1.2 + 0.25 * long, iron: 2.6 + 0.45 * long, angry: 0.6 + 0.15 * long, steam: 2 + 0.4 * long, sad: 3.2 + 0.5 * long, scared: 1.6 + 0.3 * long, mercury: 2.8 + 0.5 * long, diamond: 2.2 + 0.4 * long }[k];
    let near = 300; for (const d of this.darts) near = Math.min(near, Math.hypot(d.x - p.x, d.y - p.y));
    const R = this.reach = { dot: 115 + 14 * big, fire: 24 + 4 * big, water: 120 + 34 * big, ice: 130 + 16 * big, stone: 165 + 24 * big, slime: 95 + 13 * big, wood: 115 + 14 * big, gilt: 105 + 14 * big, happy: 140 + 18 * big, iron: 24 + 4 * big, angry: 110 + 14 * big + 80 * clamp(1 - (near - 30) / 190, 0, 1), steam: 70 + 10 * big, sad: 20, scared: 130 + 14 * big, mercury: 24 + 4 * big, diamond: 150 + 20 * big }[k];
    this.ev.push({ k: 'power', pal: k, x: p.x, y: p.y, R, d: this.act, form: this.grown });
    if (k === 'dot' || k === 'stone' || k === 'angry') this.blow(p.x, p.y, R, 'pal', 6);
    if (k === 'wood') { this.grove = { x: p.x, y: p.y, R, t: 0, T: this.act }; this.blow(p.x, p.y, R - 16, 'pal', 6); }
    if (k === 'happy') this.laughT = 0; if (k === 'diamond') this.ray = -Math.PI / 2; if (k === 'mercury') this.half = { x: p.x, y: p.y }; if (k === 'scared') this.dash(R);
    if (this.maw && this.maw.y - p.y < 330) this.push(110, 'pal'); if (k === 'water') this.nextCrest = 0; if (this.les && this.les.n === 3) this.win(); return true;
  }
  /* Scared: jumps to the safest place around. What hunts you goes to the place you left. */
  dash(R) {
    const { p, W, H } = this, x0 = p.x, y0 = p.y; let best = -1e9, bx = x0, by = y0; for (let i = 0; i < 48; i++) { const a = i / 24 * 6.2832, l = R * (i < 24 ? 1 : 0.65), x = x0 + Math.cos(a) * l, y = y0 + Math.sin(a) * l; if (x < 24 || x > W - 24 || y < 90 || y > H - 30) continue; let v = 220; for (const d of this.darts) v = Math.min(v, Math.hypot(d.x + d.vx * 0.3 - x, d.y + d.vy * 0.3 - y)); for (const b of this.booms) if (!b.done) v = Math.min(v, Math.hypot(b.x - x, b.y - y) - b.R + 30); for (const w of this.walls) if (Math.abs(w.y + w.v * 0.3 - y) < 60 && Math.abs(x - w.gap) > w.gw / 2) v -= 90; if (this.maw) v = Math.min(v, this.maw.y - y); if (v > best) { best = v; bx = x; by = y; } }
    p.x = bx; p.y = by; this.ghost = { x: x0, y: y0, t: 0 }; this.ev.push({ k: 'dash', x0, y0, x: bx, y: by }); this.blow(bx, by, 48, 'pal', 6);
  }
  /* A shadow that is yours now: it flies on and breaks what it hits. */
  shot(x, y, a, r, v = 560) { if (this.shots.length < 30) this.shots.push({ x, y, a, r, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0 }); }
  element(dt) {
    const { p, darts, walls, booms } = this, k = this.pal, W = this.W; if (this.act <= 0) { if (!this.les && !this.demo) { const was = this.pw; this.pw = Math.min(1, this.pw + dt / SOON[this.up[2]]); if (was < 1 && this.pw >= 1) this.ev.push({ k: 'full', pal: k, x: p.x, y: p.y }); } }
    else { this.act -= dt; if (this.act <= 0) { this.act = 0; this.grace = Math.max(this.grace, 0.5); this.calmDown(); this.ev.push({ k: 'powerEnd', pal: k, x: p.x, y: p.y }); } }
    if (this.act > 0) {
      if (k === 'fire') { const l = this.flames[this.flames.length - 1]; if (!l || this.t - l.t > 0.03) this.flames.push({ x: p.x, y: p.y, t: this.t, r: this.reach }); }
      if (k === 'water') { this.nextCrest -= dt; if (this.nextCrest <= 0) { this.nextCrest = 0.5; this.crests.push({ x: p.x, y: p.y + 20, w: this.reach, t: 0 }); } }
      const at = (o, R) => Math.hypot(o.x - p.x, o.y - p.y) < R + (o.r || 0);
      if (k === 'ice') { for (const d of darts) if (!d.gone && d.in && !d.stun && at(d, this.reach)) d.stun = this.act; for (const b of booms) if (!b.gone && !b.done && at(b, this.reach)) this.kill(b, 'pal', 10); for (const w of walls) if (!w.gone && Math.abs(w.y - p.y) < this.reach * 0.7) this.kill(w, 'pal', 5); }
      if (k === 'slime') { let n = 0; for (const d of darts) if (d.stuck) n++; for (const d of darts) { if (!d.gone && d.in && !d.stuck && d.kind !== 'king' && n < 12 && at(d, this.reach)) { d.stuck = { a: Math.atan2(d.y - p.y, d.x - p.x), R: Math.hypot(d.x - p.x, d.y - p.y) }; n++; } } }
      if (k === 'iron') for (const d of darts) if (!d.gone && at(d, this.reach)) { if (d.kind === 'king') { this.smack(d, 'pal'); continue; } d.gone = true; const a = Math.atan2(d.y - p.y, d.x - p.x); this.shot(d.x, d.y, a, d.r); this.add(1.5); this.did.pal = (this.did.pal || 0) + 1; this.ev.push({ k: 'bounce', x: d.x, y: d.y, a }); }
      if (k === 'happy') { this.laughT -= dt; if (this.laughT <= 0) { this.laughT = 0.42; const R = this.reach; this.ev.push({ k: 'laugh', x: p.x, y: p.y, R }); for (const d of darts) if (!d.gone && at(d, R)) { if (d.kind === 'king') { this.smack(d, 'pal'); continue; } d.a = Math.atan2(d.y - p.y, d.x - p.x); d.vx = Math.cos(d.a) * 430; d.vy = Math.sin(d.a) * 430; d.h = 'tired'; d.hT = 0; d.shoved = 1; if (!d.paid) { d.paid = 1; this.add(1.2); this.did.pal = (this.did.pal || 0) + 1; } } for (const b of booms) if (!b.gone && !b.done && at(b, R)) this.kill(b, 'pal', 10); for (const w of walls) if (!w.gone && Math.abs(w.y - p.y) < R * 0.6) this.kill(w, 'pal', 5); if (this.maw && this.maw.y - p.y < R + 90) this.push(100, 'pal'); } }
      if (k === 'mercury' && this.half) { const h = this.half, K = Math.min(1, dt * 12); h.x += (W - p.x - h.x) * K; h.y += (p.y - h.y) * K; for (const q of [p, h]) { for (const d of darts) if (!d.gone && Math.hypot(d.x - q.x, d.y - q.y) < this.reach + d.r) this.kill(d, 'pal', 7); for (const b of booms) if (!b.gone && !b.done && Math.hypot(b.x - q.x, b.y - q.y) < this.reach + 20) this.kill(b, 'pal', 10); for (const w of walls) if (!w.gone && Math.abs(w.y - q.y) < this.reach && Math.abs(q.x - w.gap) > w.gw / 2 - 6) this.kill(w, 'pal', 5); } }
      if (k === 'diamond') { this.ray += dt * 1.7; const lit = (x, y, r) => { const D = Math.hypot(x - p.x, y - p.y); if (D > this.reach + r) return false; let q = (Math.atan2(y - p.y, x - p.x) - this.ray) / 1.0472; q = (q - Math.round(q)) * 1.0472; return Math.abs(Math.sin(q)) * D < 8 + r; }; for (const d of darts) if (!d.gone && d.in && lit(d.x, d.y, d.r)) this.kill(d, 'pal', 7); for (const b of booms) if (!b.gone && !b.done && lit(b.x, b.y, 16)) this.kill(b, 'pal', 10); for (const w of walls) if (!w.gone && Math.abs(w.y - p.y) < this.reach * 0.75) this.kill(w, 'pal', 5); }
      if (k === 'gilt') { const R = this.reach; for (const d of darts) if (!d.gone && Math.hypot(d.x - p.x, d.y - p.y) < R) this.kill(d, 'pal', 6); for (const b of booms) if (!b.gone && !b.done && Math.hypot(b.x - p.x, b.y - p.y) < R) this.kill(b, 'pal', 10); for (const w of walls) if (!w.gone && Math.abs(w.y - p.y) < R * 0.7) this.kill(w, 'pal', 5); }
    }
    if (this.ghost) { this.ghost.t += dt; this.ghost.y += this.vy * dt * 0.3; for (const d of darts) if (!d.gone && Math.hypot(d.x - this.ghost.x, d.y - this.ghost.y) < d.r + 14) this.kill(d, 'pal', 8); }
    if (this.grove) { const g = this.grove; g.t += dt; g.y += this.vy * dt * 0.3; for (const d of darts) if (!d.gone && Math.abs(Math.hypot(d.x - g.x, d.y - g.y) - g.R) < d.r + 12) this.kill(d, 'pal', 7); for (const b of booms) if (!b.gone && !b.done && Math.hypot(b.x - g.x, b.y - g.y) < g.R) this.kill(b, 'pal', 10); for (const w of walls) if (!w.gone && Math.abs(w.y - g.y) < g.R) this.kill(w, 'pal', 5); if (g.t >= g.T) this.grove = null; }
    if (this.shots.length) { for (const q of this.shots) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; const hits = (x, y, r) => Math.hypot(x - q.x, y - q.y) < r + q.r + 5; for (const d of darts) if (!q.end && !d.gone && !d.stuck && hits(d.x, d.y, d.r)) { this.kill(d, 'pal', 9); q.end = 1; } for (const b of booms) if (!q.end && !b.gone && !b.done && hits(b.x, b.y, 16)) { this.kill(b, 'pal', 10); q.end = 1; } for (const w of walls) if (!q.end && !w.gone && Math.abs(w.y - q.y) < 14 && Math.abs(q.x - w.gap) > w.gw / 2) { this.kill(w, 'pal', 5); q.end = 1; } if (q.end) this.ev.push({ k: 'shot', x: q.x, y: q.y }); } this.shots = this.shots.filter(q => !q.end && q.t < 2 && q.x > -30 && q.x < W + 30 && q.y > -30 && q.y < this.H + 30); }
    if (this.flames.length) { const go = this.vy * dt; for (const f of this.flames) f.y += go; this.flames = this.flames.filter(f => this.t - f.t < 1.1); const hot = (x, y, r) => this.flames.some(f => Math.hypot(f.x - x, f.y - y) < f.r * (1 - 0.6 * (this.t - f.t) / 1.1) + r); for (const d of darts) if (!d.gone && hot(d.x, d.y, d.r)) this.kill(d, 'pal', 6); for (const b of booms) if (!b.gone && !b.done && hot(b.x, b.y, 14)) this.kill(b, 'pal', 10); for (const w of walls) if (!w.gone && this.flames.some(f => Math.abs(f.y - w.y) < 16 && Math.abs(f.x - w.gap) > w.gw / 2 - 8)) this.kill(w, 'pal', 5); }
    for (const c of this.crests) { const y0 = c.y; c.t += dt; c.y -= 820 * dt; const at = (x, y) => y < y0 + 26 && y > c.y - 14 && Math.abs(x - c.x) < c.w; for (const d of darts) if (!d.gone && at(d.x, d.y)) this.kill(d, 'pal', 6); for (const b of booms) if (!b.gone && !b.done && at(b.x, b.y)) this.kill(b, 'pal', 10); for (const w of walls) if (!w.gone && w.y < y0 + 26 && w.y > c.y - 14) this.kill(w, 'pal', 5); } this.crests = this.crests.filter(c => c.y > -60);
  }
  /* What is left when a power ends. */
  calmDown() {
    const { p, darts } = this; if (this.pal === 'ice') { for (const d of darts) if (d.stun > 0 && !d.gone) this.kill(d, 'pal', 7); }
    if (this.pal === 'slime') for (const d of darts) if (d.stuck) { d.gone = true; this.shot(d.x, d.y, d.stuck.a, d.r); this.add(1.5); this.did.pal = (this.did.pal || 0) + 1; }
    if (this.pal === 'steam') this.blow(p.x, p.y, this.reach, 'pal', 6); this.half = null; this.ghost = null; this.grove = null;
  }
  /* Not used by any button yet: one more chance after a hit. Everything near is gone and you are safe for a moment. */
  revive() { if (!this.over) return; this.over = false; this.by = null; this.again = 1; this.grace = 2.2; this.blow(this.p.x, this.p.y, 260, 'shield', 0); this.ev.push({ k: 'revive', x: this.p.x, y: this.p.y }); }
  /* Destroys everything within R of a place. */
  blow(x, y, R, how, n = 5) { for (const d of this.darts) if (Math.hypot(d.x - x, d.y - y) < R) this.kill(d, how, n); for (const w of this.walls) if (Math.abs(w.y - y) < R * 0.6) this.kill(w, how, n); for (const b of this.booms) if (!b.done && Math.hypot(b.x - x, b.y - y) < R) this.kill(b, how, n); this.rings.push({ x, y, R, t: 0 }); if (this.maw && this.maw.y - y < R + 60) this.push(90, how); }
  /* Throws the great shadow back. */
  push(by, how) { const m = this.maw; if (!m || m.hurt > this.t) return; m.hurt = this.t + 0.5; m.y = Math.min(this.H + 50, m.y + by); m.arms = []; m.next = 1.1; for (let i = 0; i < 3; i++) this.pop(this.W * (0.2 + 0.3 * i), m.y, 8, how); }
  /* ---- the practice: move, dodge, coins, an orb. Nothing here can end it ---- */
  win() { const L = this.les; L.got++; this.ev.push({ k: 'good', x: this.p.x, y: this.p.y, n: L.got }); if (L.got >= L.of) { L.done = 1; this.ev.push({ k: 'learned', x: this.p.x, y: this.p.y }); } }
  school(dt) {
    const L = this.les, { W, H, p } = this; L.t += dt; L.oops = Math.max(0, L.oops - dt); L.next -= dt;
    if (L.done > 0) { L.done -= dt; if (L.done > 0) return; L.done = 0; L.n++; L.got = 0; L.t = 0; L.next = 0.5; L.of = (LESSONS[L.n] || { of: 1 }).of; L.oops = 0; L.spot = null; this.darts = [];
      const far = y => Math.abs(y - p.y) < 100 ? (p.y > H / 2 ? p.y - 150 : p.y + 150) : y;
      if (L.n === 2) for (const [x, y] of [[0.24, 0.62], [0.74, 0.5], [0.4, 0.76]]) this.stars.push({ x: W * x, y: H * y, t: 0, stay: 1, row: 1 });
      if (L.n === 3) { this.pw = 1; this.ev.push({ k: 'full', pal: this.pal, x: p.x, y: p.y }); }
      if (L.n === 4) ['rush', 'freeze'].forEach((k, i) => this.orbs.push({ k, x: W * (i ? 0.74 : 0.26), y: far(H * 0.55), t: 0, life: 1e9 })), this.ev.push({ k: 'offer' }); }
    if (L.n === 0) { if (!L.spot) { const [x, y] = [[0.24, 0.5], [0.76, 0.6], [0.3, 0.76]][L.got % 3]; L.spot = { x: W * x, y: H * y, t: 0 }; if (Math.hypot(L.spot.x - p.x, L.spot.y - p.y) < 80) L.spot.y -= 130; } L.spot.t += dt; if (Math.hypot(L.spot.x - p.x, L.spot.y - p.y) < 26) { L.spot = null; this.win(); } }
    if (L.n === 1) { if (!this.darts.some(d => d.ask) && L.next <= 0) { this.shoot([0, 3, 1, 0][L.got % 4], 215 * this.size, 0.02, 9, { ask: 1 }); L.next = 0.5; }
      for (const d of this.darts) if (d.ask && ((d.x - p.x) * d.vx + (d.y - p.y) * d.vy) / d.s > 30) { d.ask = 0; if (!L.done) this.win(); } }
    if (L.n === 3 && !L.done && L.next <= 0) { L.next = 1.5; for (let i = 0; i < 6; i++) { const a = -2.9 + i * 0.53; this.dart(p.x + Math.cos(a) * 260, p.y + Math.sin(a) * 260, a + Math.PI, 95, 7, { in: true, shy: 1 }); } } // slow ones that stop before they reach you
    if (L.n === 3) for (const d of this.darts) if (d.shy && Math.hypot(d.x - p.x, d.y - p.y) < 74) { d.vx *= 0.9; d.vy *= 0.9; }
    if (L.n === 4 && this.taken) { L.n = 5; L.t = 0; for (const k in this.on) this.on[k] = this.full[k] = 4.5; }
    if (L.n === 5) { if (!Object.keys(this.on).length && L.t > 1) { L.n = 6; this.darts = []; this.ev.push({ k: 'ready' }); } }
  }

  /* ---- waves ---- */
  /* How hot this wave is: from the level, and from the wave inside it. So it climbs, falls back a little after each rest, and climbs again. A second boost pool makes it only slightly hotter. */
  get heat() { const [a, b, c] = this.M.heat, h = a + b * (this.lvl - 1) + c * Math.max(0, (this.wave.i || 1) - 1) + 0.03 * Math.min(3, this.pool.length - 3) + (this.lvl > 5 ? 0.12 * (this.lvl - 5) : 0); return this.teach ? -0.35 + (h + 0.35) * clamp((this.t - 14) / 30, 0, 1) : h; }
  /* 0..1: how far you are in this level. */
  get prog() { const w = this.wave; return w.rest ? 1 : clamp(((w.i || 1) - 1 + (w.breath ? w.i ? 1 : 0 : clamp(w.t / w.T, 0, 1))) / 3, 0, 1); }
  /* Seconds between darts and their speed at the present heat. */
  gapT() { const h = this.heat; return (h < 1 ? 0.62 - 0.36 * h : 0.26 / (1 + (h - 1) * 0.45)) / this.size; }
  speed() { return clamp(160 + 100 * this.heat, 125, 430) * this.size; }
  startWave() {
    const w = this.wave, n = w.n + 1; let i = w.i + 1; if (w.rest) { i = 1; this.lvl++; } const L = LEVELS[this.lvl - 1]; let kinds; if (i === 1) { this.ev.push({ k: 'level', n: this.lvl, say: L ? L.say : this.lvl % 4 ? 'Faster' : 'The king is back', x: this.p.x, y: this.p.y }); this.aimGoal(); }
    if (L && (this.lvl <= this.M.solo || i !== 2)) kinds = [L.waves[i - 1]]; else if (!L && i === 3 && this.lvl % 4 === 0) kinds = ['king'];
    else if (!L && i === 2) kinds = [this.one(this.seen.filter(k => k !== 'king' && !(this.past[0] || '').includes(k)))]; // one kind alone, but hotter
    else { const all = [], seen = this.seen.filter(k => k !== 'king'); seen.forEach((a, i) => seen.slice(i + 1).forEach(b => { if (![['walls', 'ring'], ['fan', 'ring'], ['maw', 'ring'], ['maw', 'walls'], ['maw', 'pounce'], ['maw', 'pack'], ['pack', 'ring'], ['pounce', 'pack']].some(m => m.includes(a) && m.includes(b))) all.push([a, b]); })); const fresh = all.filter(m => !this.past.slice(0, 5).includes(m.join('+'))); kinds = this.one(fresh.length ? fresh : all); }
    for (const k of kinds) if (!this.seen.includes(k)) this.seen.push(k);
    const kind = kinds.join('+'); this.past.unshift(kind); this.kinds = kinds; this.next = {}; kinds.forEach((k, i) => this.next[k] = i * 1.2); this.gapX = null;
    this.wave = { n, i, kind, t: 0, breath: false, T: n === 1 ? 7 : this.lvl < 4 ? this.rnd(8, 9) : this.rnd(8.5, 10.5) };
    this.wallV = clamp(165 + 50 * this.heat, 140, 290) * this.size; if (this.teach && n === 1) { this.next.rain = 3.2; const s = Math.random() < 0.5 ? -1 : 1; this.dart(this.p.x + s * 30, -10, Math.PI / 2, 230, 7, { miss: s }); }
    if (kinds.includes('maw')) { this.maw = { y: this.H + 70, t: 0, T: this.wave.T - 1.6, h: 'rise', arms: [], next: 2, hurt: 0 }; this.ev.push({ k: 'maw', on: true }); }
    if (kind === 'king') { this.wave.T = 24; const h = clamp(this.heat, 0, 4); this.dart(this.W / 2, -44, Math.PI / 2, (78 + 16 * h) * this.size, 30, { kind: 'king', h: 'hunt', hT: 0, hp: 5, hpMax: 5, hurt: 0, spitT: 2.2, id: ++this.ids, w: 0.75 + 0.12 * h, in: true }); this.ev.push({ k: 'king', x: this.W / 2, y: 0 }); }
    this.huntT = this.rnd(3, 6); this.ev.push({ k: 'wave', n, i, kind });
  }
  startBreath() {
    const w = this.wave, rest = w.i >= 3; this.wave = { n: w.n, i: w.i, kind: w.kind, t: 0, breath: true, rest, T: rest ? 6.5 : this.rnd(3.2, 3.8) }; if (!rest) { this.offerT = this.teach && w.n === 1 ? 0.05 : 0.35; this.ev.push({ k: 'breath' }); return; }
    // a level is done: nothing dangerous comes for a while, coins do, and a shield after the first level and every second one after it
    for (const d of this.darts) if (d.kind === 'king' && !d.gone) this.ev.push({ k: 'kingGone', x: d.x, y: d.y }); if (this.goal && this.goal.done) this.presentT = 1.7;
    { const l = this.lvl, road = FINDS.filter(f => f.set === 'road').slice(0, l).find(f => !this.has[f.id]); if (l === 2 && this.M === MODES.hard && this.seek('dice', 1, 2.6) || l >= 4 && this.seek('compass', 1, 2.6) || l >= 7 && this.seek('moon', 1, 2.6) || !this.lv.boost && this.seek('hourglass', 1, 2.6) || !this.lv.power && l > 1 && this.seek('candle', 1, 2.6) || road && this.seek(road.id, 0.65, 2.6)) { /* one at most */ } }
    this.add(25 * this.lvl); this.ev.push({ k: 'levelUp', n: this.lvl, x: this.p.x, y: this.p.y }); for (const d of this.darts) { d.a = Math.atan2(d.y - this.p.y, d.x - this.p.x); const v = 420; d.vx = Math.cos(d.a) * v; d.vy = Math.sin(d.a) * v; d.h = 'tired'; d.hT = 0; d.swept = 1; } for (const b of this.booms) if (!b.done) b.gone = true; this.grace = Math.max(this.grace, 1.6); this.restT = 0.7; this.rests = 3; if (this.lvl % 2 && !this.shield) this.toolT = 2.2; this.prize = this.lvl % 2 && !this.shield;
  }

  /* ---- danger. Everything enters from outside the screen ---- */
  dart(x, y, a, v, r = this.rnd(5, 8), more) { const d = { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a, r, near: false, s: v, in: false }; if (more) Object.assign(d, more); this.darts.push(d); return d; }
  /* A place just outside one side: 0 ahead, 1 right, 2 behind, 3 left (the sides only in their upper part, because you move forward), and far enough from you. */
  edge(side, far = 170) { const { W, H, p } = this; let x, y; for (let i = 0; i < 8; i++) { const u = Math.random(); [x, y] = side === 0 ? [u * W, -12] : side === 1 ? [W + 12, u * H * 0.62] : side === 2 ? [u * W, H + 12] : [-12, u * H * 0.62]; if (Math.hypot(x - p.x, y - p.y) > far) break; } return [x, y]; }
  /* A dart from a side towards you . */
  shoot(side, v, spread, r, more) { const [x, y] = this.edge(side), q = this.p; return this.dart(x, y, Math.atan2(q.y - y, q.x - x) + this.rnd(-spread, spread), v, r, more); }
  /* Adds one piece of a kind and returns the seconds until its next one. */
  spawn(kind) {
    const { W, H, p, M } = this, h = this.heat, g = this.gapT(), v = this.speed(), soft = this.wave.n <= 2 ? 1.25 : 1;
    if (kind === 'rain') { this.shoot(0, v * this.rnd(0.85, 1.2), 0.32); return g * soft; }
    if (kind === 'sides') { this.shoot(Math.random() < 0.5 ? 1 : 3, v * this.rnd(0.85, 1.15), 0.34); return g * soft; }
    if (kind === 'chase') { if (this.hunters('chase') >= clamp(1.4 + 1.3 * h, 1, 6)) return 0.5; this.hunt('chase'); return clamp(2.5 - 0.55 * h, 0.9, 2.8) / this.size; }
    if (kind === 'king') return 99;
    if (kind === 'pounce') { if (this.hunters('pounce') >= clamp(0.4 + 0.8 * h, 1, 4)) return 0.5; this.hunt('pounce'); return clamp(1.9 - 0.32 * h, 0.85, 2.2) / this.size; }
    if (kind === 'pack') { if (this.hunters('pack') > (h > 1.2 ? 6 : 0)) return 0.8; const n = h > 1.4 ? 5 : h > 0.8 ? 4 : 3, [x, y] = this.edge(this.one([0, 0, 1, 3]), 240), id = ++this.ids; for (let i = 0; i < n; i++) this.hunt('pack', x + this.rnd(-34, 34), y + this.rnd(-34, 34), { pack: id, turn: i / n * 6.283, late: i * 0.09 }); return clamp(4.6 - 0.8 * h, 2.4, 5); }
    if (kind === 'maw') { this.shoot(0, v * this.rnd(0.8, 1), 0.4); return g * 2.1; }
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
    const v = { chase: clamp(150 + 50 * h, 140, 330), pounce: clamp(205 + 36 * h, 200, 330), pack: clamp(142 + 44 * h, 138, 300) }[kind] * this.size, a = Math.atan2(p.y - y, p.x - x) + this.rnd(-0.3, 0.3);
    return this.dart(x, y, a, v * this.rnd(0.92, 1.08), kind === 'pack' ? 5.5 : kind === 'chase' ? 9 : 8.5, { kind, h: 'come', hT: 0, hD: kind === 'chase' ? this.rnd(3.4, 4.4) + 0.6 * clamp(h, 0, 3) : kind === 'pack' ? this.rnd(3.8, 4.6) : clamp(0.95 - 0.12 * h, 0.58, 1), id: ++this.ids, jumps: h > 1.5 ? 2 : 1, w: clamp((kind === 'pack' ? 1.8 : 1.35) + 0.32 * h, 1.3, 3), ...more });
  }
  /* What a hunter does now. d_ is the time of the world. */
  think(d, d_) {
    const { W, H, twin } = this, p = twin || this.ghost || this.p; d.hT += d_; const to = Math.atan2(p.y - d.y, p.x - d.x), D = Math.hypot(p.x - d.x, p.y - d.y), turn = w => { let e = to - d.a; e -= Math.round(e / 6.283185307) * 6.283185307; d.a += clamp(e, -w * d_, w * d_); return Math.abs(e); };
    const go = v => { d.vx = Math.cos(d.a) * v; d.vy = Math.sin(d.a) * v; }, rest = () => { d.h = 'tired'; d.hT = 0; this.ev.push({ k: 'tired', x: d.x, y: d.y, id: d.id }); };
    if (d.swept) return; // sent away at the end of a level
    if (d.blown > 0) { d.blown -= d_; return; }
    if (d.kind === 'king') { // slow and heavy. It spits small hunters, and those are what you beat it with
      d.hurt = Math.max(0, d.hurt - d_); d.spitT -= d_; if (d.y < 90 && d.hT < 3) { d.a = 1.5708; go(d.s * 1.5); } else { turn(d.w); go(d.hurt > 0 ? -d.s * 1.6 : d.s * (D > 260 ? 1.25 : 1)); }
      if (d.spitT <= 0 && this.hunters('chase') < 3) { d.spitT = clamp(2.5 - 0.25 * this.heat, 1.5, 2.5); const a = to + this.one([-1, 1]) * this.rnd(1.3, 2.1), q = this.hunt('chase', d.x + Math.cos(a) * d.r, d.y + Math.sin(a) * d.r, { a, h: 'hunt', in: true, kin: 1 }); q.vx = Math.cos(a) * q.s; q.vy = Math.sin(a) * q.s; this.ev.push({ k: 'kingSpit', x: d.x, y: d.y, a }); } return; }
    if (d.h === 'tired') { const k = Math.min(1, d_ * 2.4); d.vx += (0 - d.vx) * k; d.vy += (this.vy * 0.8 + 60 - d.vy) * k; if (d.hT > 0.3) d.a += clamp(1.5708 - d.a, -2 * d_, 2 * d_); return; }
    if (d.kind === 'chase') {
      if (d.h === 'come') { if (d.in && d.hT > 0.35) { d.h = 'hunt'; d.hT = 0; this.ev.push({ k: 'lock', x: d.x, y: d.y, id: d.id }); } return; }
      const e = turn(d.w * clamp(0.3 + d.hT * 1.6, 0.3, 1)), end = d.hD - d.hT; go(d.s * (1.08 - 0.42 * Math.min(1, e / 1.6)) * (end < 0.8 ? 1.12 : 1)); if (end <= 0) rest(); return; // slower in a sharp turn, a last effort at the end
    }
    if (d.kind === 'pack') { // each one wants its own place round you, and the circle closes
      if (d.h === 'come') { if (d.in && d.hT > 0.3) { d.h = 'hunt'; d.hT = 0; if (!d.late) this.ev.push({ k: 'lock', x: d.x, y: d.y, id: d.id, pack: 1 }); } return; }
      const u = clamp(d.hT / 2.6, 0, 1), R = 120 * (1 - u), q = d.turn + d.hT * 0.5, tx = p.x + Math.cos(q) * R, ty = p.y + Math.sin(q) * R; let e = Math.atan2(ty - d.y, tx - d.x) - d.a; e -= Math.round(e / 6.283185307) * 6.283185307; d.a += clamp(e, -d.w * d_, d.w * d_); go(d.s * (1.05 - 0.35 * Math.min(1, Math.abs(e) / 1.6))); if (d.hT > d.hD) rest(); return;
    }
    if (d.h === 'come') { turn(2.4); go(d.s * clamp((D - 120) / 140, 0.25, 1)); if (d.in && d.x > 16 && d.x < W - 16 && d.y > 50 && d.y < H - 16 && (D < 215 || d.hT > 2.4)) { d.h = 'aim'; d.hT = 0; this.ev.push({ k: 'aim', x: d.x, y: d.y, id: d.id }); } return; }
    if (d.h === 'aim') { const k = Math.min(1, d_ * 9); d.vx -= d.vx * k; d.vy -= d.vy * k; if (d.hT < d.hD - 0.17) turn(9); if (d.hT >= d.hD) { d.h = 'leap'; d.hT = 0; d.near = false; go(clamp(440 + 80 * this.heat, 430, 760) * this.size); this.ev.push({ k: 'leap', x: d.x, y: d.y, a: d.a, id: d.id }); } return; }
    if (d.h === 'leap' && d.hT > 0.5) { const v = Math.hypot(d.vx, d.vy) * (1 - Math.min(1, d_ * 6)); go(v); if (v < 130) { if (--d.jumps > 0 && d.x > 0 && d.x < W && d.y > 40 && d.y < H) { d.h = 'aim'; d.hT = 0; d.hD = 0.55; this.ev.push({ k: 'aim', x: d.x, y: d.y, id: d.id }); } else rest(); } }
  }
  /* Two shadows meet: both are gone. The reward grows with every crash in a row. */
  wreck(x, y, a, ...all) { this.wrecks = this.wreckT > 0 ? this.wrecks + 1 : 1; this.wreckT = 1.6; const n = this.wrecks; for (const d of all) d.gone = true; this.did.crash = (this.did.crash || 0) + 1; this.mark('crash'); if (n >= 3) this.seek('tooth'); if (all.some(d => d.kind === 'pounce')) this.seek('hook', 0.5); if (all.some(d => d.kind === 'pack')) this.packed(); this.add(1.5 * Math.min(8, n + 1)); this.charge(0.08); for (let i = 0; i < Math.min(4, 1 + n); i++) this.stars.push({ x: x + this.rnd(-12, 12), y: y + this.rnd(-12, 12), t: -0.12 - i * 0.05, fly: 1, v: 40 }); this.ev.push({ k: 'crash', x, y, a, n }); if (this.on.freeze > 0) this.cracks.push({ x, y, t: 0.11 }); }
  packed() { if (++this.lv.pack >= 4) this.seek('bone', 0.6); }
  /* The king takes a blow: five and he is beaten. */
  smack(k, how) {
    if (k.gone || k.hurt > 0) return; k.hurt = 0.55; k.hp--; k.r = 20 + 2 * k.hp; const a = Math.atan2(k.y - this.p.y, k.x - this.p.x); this.add(8); if (k.hp > 0) { this.ev.push({ k: 'kingHit', x: k.x, y: k.y, hp: k.hp, a, how }); return; }
    k.gone = true; this.did.king = (this.did.king || 0) + 1; this.add(40 + 10 * this.lvl); for (let i = 0; i < 18; i++) this.stars.push({ x: k.x + this.rnd(-34, 34), y: k.y + this.rnd(-34, 34), t: -0.25 - i * 0.03, fly: 1, v: 30 }); this.ev.push({ k: 'kingDown', x: k.x, y: k.y }); this.present(clamp(k.x, 50, this.W - 50), clamp(k.y, 60, this.H * 0.5)); this.seek('crown', 1, 1.4); this.wave.T = Math.min(this.wave.T, this.wave.t + 1.6); this.grace = Math.max(this.grace, 0.8);
  }
  charge(n) { if (this.act > 0 || this.les || this.demo || this.pw >= 1) return; this.pw = Math.min(1, this.pw + n); if (this.pw >= 1) this.ev.push({ k: 'full', pal: this.pal, x: this.p.x, y: this.p.y }); }
  /* Hunters keep a little apart when they swim side by side, and crash when their ways cross. */
  crowd(d_) {
    const A = this.darts; this.wreckT -= d_; for (let i = 0; i < A.length; i++) { const d = A[i]; if (d.gone || !d.in || !HUNTS[d.kind] || d.h === 'tired' && !d.shoved && !(d.blown > 0) || d.stuck || d.stun > 0) continue;
      for (let j = 0; j < A.length; j++) { const o = A[j]; if (o === d || o.gone || !o.in || d.gone || o.stuck) continue; const x = d.x - o.x, y = d.y - o.y, R = Math.hypot(x, y); if (d.kin && o.kind === 'king') { if (R > 82) d.kin = 0; continue; } if (o.kin && d.kind === 'king') { if (R > 82) o.kin = 0; continue; } if (R > 52) continue;
        if (d.kind === 'king' || o.kind === 'king') { const K = d.kind === 'king' ? d : o, q = K === d ? o : d; if (R < K.r + q.r + 2 && !(K.hurt > 0)) { this.wreck(q.x, q.y, Math.atan2(q.y - K.y, q.x - K.x), q); this.smack(K, 'crash'); } if (d.gone) break; continue; } const same = d.pack && d.pack === o.pack, rel = Math.hypot(d.vx - o.vx, d.vy - o.vy);
        if (R < d.r + o.r + 6 && !same && (rel > d.s * 0.42 || this.twin)) { this.wreck((d.x + o.x) / 2, (d.y + o.y) / 2, Math.atan2(y, x), d, o); break; }
        if (R < 40 && HUNTS[o.kind]) { const k = (40 - R) / 40 * (same ? 210 : 120) * d_ / (R || 1); d.x += x * k; d.y += y * k; } }
      if (d.gone) continue; for (const w of this.walls) if (!w.gone && Math.abs(w.y - d.y) < 12 && Math.abs(d.x - w.gap) > w.gw / 2 - 2) { this.wreck(d.x, d.y, d.a, d); break; } }
  }
  /* The great shadow behind you: it follows from below and its arms reach for you. */
  rear(dt, d_) {
    const m = this.maw, { H, p } = this; if (!m) return; m.t += d_; if (m.h !== 'sink' && (m.t > m.T || (this.wave.breath && m.t > 1))) { m.h = 'sink'; m.arms = m.arms.filter(q => q.t > q.T); this.ev.push({ k: 'maw', on: false }); }
    if (m.h === 'sink') { m.y += 240 * dt; if (m.y > H + 80) { this.maw = null; this.seek('pearl', 0.6); return; } }
    else { const top = clamp(p.y + 195 - 20 * this.heat, H * 0.6, H * 0.88), v = 78 + 14 * this.heat; if (d_ > 0) m.y += clamp(top - m.y, -v * d_, 60 * d_); if (m.y < H * 0.9) m.h = 'stay';
      m.next -= d_; if (m.next <= 0 && m.y < H * 0.92 && m.t < m.T - 1) { m.next = clamp(2 - 0.3 * this.heat, 0.8, 2); const n = this.heat > 1.8 && Math.random() < 0.4 ? 2 : 1; for (let i = 0; i < n; i++) { const x = clamp(p.x + (i ? this.one([-95, 95]) : this.rnd(-28, 28)), 24, this.W - 24); m.arms.push({ x, t: 0, T: clamp(1.05 - 0.13 * this.heat, 0.62, 1.05), v: 0, up: clamp(m.y - p.y + this.rnd(50, 120), 170, 380) }); this.ev.push({ k: 'arm', x, y: m.y }); } } }
    for (const q of m.arms) { const was = q.t < q.T; q.t += d_; const u = q.t - q.T; if (was && u >= 0) this.ev.push({ k: 'armUp', x: q.x, y: m.y, up: q.up }); q.v = u < 0 ? 0 : u < 0.17 ? 1 - Math.pow(1 - u / 0.17, 3) : u < 0.36 ? 1 : Math.max(0, 1 - (u - 0.36) / 0.4); q.done = u > 0.78; } if (m.arms.some(q => q.done)) m.arms = m.arms.filter(q => !q.done);
  }
  /* Does it touch you? */
  caught() { const m = this.maw, { p, r } = this; if (!m) return null; if (p.y + r - 4 > m.y) return { x: p.x, y: p.y + 14, a: -Math.PI / 2, r: 11, maw: 1 }; for (const q of m.arms) if (q.v > 0.1 && Math.abs(q.x - p.x) < 7 + 9 * Math.min(1, Math.max(0, p.y - (m.y - q.up * q.v)) / 70) + r - 3 && p.y + r > m.y - q.up * q.v) return { x: q.x, y: p.y + 14, a: -Math.PI / 2, r: 11, maw: 1 }; return null; }

  /* The clock of waves and breaths. d_ is the world's time, which orbs slow or stop. */
  flow(dt, d_) {
    const w = this.wave; if (this.on.rush > 0 || this.on.big > 0) return; /* while you eat, the wave waits and food comes past */ if (this.quiet > 0) { this.quiet -= dt; if (!w.breath) return; }
    w.t += dt * (!w.breath && this.safe ? 0.6 : 1); // a universe in which nothing can hurt you does not use up the whole wave
    if (w.rest) { this.restT -= dt; if (this.restT <= 0 && this.rests > 0) { this.restT = 1.25; this.rests--; this.row(); } if (this.prize) { this.toolT -= dt; if (this.toolT <= 0) { this.prize = false; const o = { k: 'shield', x: clamp(this.p.x + this.rnd(-60, 60), 60, this.W - 60), y: -30, t: 0 }; this.tools.push(o); this.toolT = this.rnd(10, 14); this.ev.push({ k: 'tool', tool: 'shield', x: o.x, y: o.y }); } } }
    if (w.breath) { if (w.t >= w.T) this.startWave(); return; }
    if (w.t >= w.T) return this.startBreath();
    const load = this.kinds.length > 1 ? 1.55 : 1, thin = this.teach && this.t < 12 ? 2.2 : 1; // two kinds together: each comes less often
    for (const k of this.kinds) { if ((k === 'walls' || k === 'ring') && w.T - w.t < 2) continue; this.next[k] -= d_; if (this.next[k] <= 0) this.next[k] = this.spawn(k) * load * thin; }
    if (this.lvl > 3 && this.kinds[0] !== 'king' || this.on.decoy > 0 || this.M === MODES.hard) { this.huntT -= d_; if (this.huntT <= 0) { this.huntT = this.on.decoy > 0 ? 0.9 : this.rnd(7, 10) / (1 + 0.18 * clamp(this.heat, 0, 4)); if (!this.kinds.some(k => HUNTS[k] || k === 'ring' || k === 'blasts') || this.on.decoy > 0) { if (this.hunters('chase') < (this.on.decoy > 0 ? 5 : 1 + this.heat)) this.hunt('chase'); } } } // one hunter now and then, from the fourth level on
  }
  /* While you eat, lines of food pass near you: follow a line with your finger. While they are afraid there is always something to catch. */
  feed(dt) {
    const { on, W, H, p } = this; this.fileT -= dt; if (this.fileT > 0 || on.freeze > 0) return;
    if (on.rush > 0.7) { this.fileT = 0.34; const x = clamp(p.x + this.rnd(-130, 130), 30, W - 30), n = 3; for (let i = 0; i < n; i++) this.dart(x + (i - 1) * 30, -20 - Math.abs(i - 1) * -22, Math.PI / 2, 300 * this.size, 7.5, { food: 1, in: true }); return; }
    if (on.big > 0.9) { this.fileT = 0.7; const side = this.one([0, 0, 0, 1, 3]), a = [Math.PI / 2, Math.PI, -Math.PI / 2, 0][side] + this.rnd(-0.35, 0.35), off = (this.files++ ? this.rnd(60, 190) : 45) * this.one([-1, 1]), cx = clamp(p.x - Math.sin(a) * off, 40, W - 40), cy = clamp(p.y + Math.cos(a) * off, 90, H - 40), v = 210 * this.size, c = Math.cos(a), s = Math.sin(a); let D = 0; while (cx - c * D > -14 && cx - c * D < W + 14 && cy - s * D > -14 && cy - s * D < H + 14) D += 8;
      for (let i = 0; i < 5; i++) this.dart(cx - c * (D + i * 30), cy - s * (D + i * 30), a, v, 7, { food: 1, in: true }); return; }
    if (on.scare > 1.3) { this.fileT = 0.15; if (this.darts.length < 12) this.shoot(this.one([0, 1, 2, 3]), this.rnd(150, 210) * this.size, 0.6); }
  }

  /* ---- boosts ---- */
  /* Shows two different ones, or a single gift. Nothing comes twice before the others have come. */
  offer(gift = false) {
    const { W, H } = this, can = k => this.pool.includes(k) && !(this.on[k] > 0) && k !== this.last, draw = not => { let b = (this.bag || []).filter(k => can(k) && k !== not); if (!b.length) { b = this.bag = KEYS.filter(can).sort(() => Math.random() - 0.5); b = b.filter(k => k !== not); } const k = b[0]; if (k) this.bag = this.bag.filter(q => q !== k); return k; };
    let a; if (this.first && can(this.first)) { a = this.first; this.first = null; } else a = draw(); const b = gift ? null : draw(a); if (!a) return; const flip = Math.random() < 0.5;
    this.orbs = []; [a, b].forEach((k, i) => { if (k) this.orbs.push({ k, x: W * ((i === 0) === flip ? 0.27 : 0.73), y: -46, t: 0, life: 60, v: H / 5.6, kind: !this.knows(k) }); });
    this.stars = this.stars.filter(s => this.clear(s)); this.ev.push({ k: 'offer' });
  }
  clear(s) { return this.orbs.every(o => Math.hypot(s.x - o.x, s.y - o.y) > 95); }
  take(o) {
    const k = o.k, O = ORBS[k], { on, full, p, W, H } = this, both = Object.keys(on).length > 0; this.orbs = []; this.last = k; if (!o.own) { this.taken++; this.used[k] = (this.used[k] || 0) + 1; this.add(5); this.lv.boost++; this.mark('boost'); } { const id = { rush: 'wheel', freeze: 'crystal', big: 'cookie', scare: 'mask', bolt: 'bulb', decoy: 'mirror' }[k]; if (id) this.seek(id, 0.45, 1.1); } this.tools = [];
    on[k] = full[k] = O.d; if (both) for (const q in on) { on[q] = Math.max(on[q], 4); full[q] = Math.max(full[q], on[q]); }
    if (this.wave.breath) { this.wave.T = Math.min(this.wave.T, this.wave.t + 0.6); } // you chose: here comes the next wave
    this.ev.push({ k: 'orb', orb: k, x: o.x, y: o.y, both }); this.grace = Math.max(this.grace, o.kind ? 1.6 : 0.6); // kind: your very first time with it
    if (k === 'rush' || k === 'big') { this.bites = 0; this.files = 0; this.fileT = 0; }
    if (k === 'rush') { for (const q of this.stars) q.fly = 1; this.coinT = 0; }
    if (k === 'decoy') { this.twin = { x: p.x, y: p.y, a: -Math.PI / 2, t: 0 }; this.huntT = 0.4; for (const d of this.darts) if (HUNTS[d.kind] && d.h === 'hunt') d.hT = 0; }
    if (k === 'bolt') this.zapT = 0.35; if (k === 'moons') this.moons = { a: -Math.PI / 2, R: 12, n: 3 }; if (k === 'bombs') this.mineT = 0.15; if (k === 'wind') this.gustT = 0;
    if (k === 'hole') this.hole = { x: W * (p.x < W / 2 ? 0.66 : 0.34), y: H * (p.y > H * 0.5 ? 0.34 : 0.62), t: 0, r: 34 };
    if (k === 'crowd') this.crowdOf = Array.from({ length: 6 }, (_, i) => ({ x: p.x, y: p.y, a: i / 6 * 6.2832, i, go: 0, cd: 0.4 + i * 0.12, at: null }));
    if (k === 'scare') { this.won = 0; for (const [dx, dy] of [[70, -40], [-60, -80]]) this.dart(clamp(p.x + dx, 40, W - 40), clamp(p.y + dy, 100, H - 40), 0, 45, 7, { in: true, run: 0.7 }); }
    if (k === 'freeze') { // more glide in and freeze along a winding line, close enough together for one break to run through all of it
      const side = p.x < W / 2 ? 1 : -1; let x = clamp(p.x + side * 85, 40, W - 40), y = clamp(p.y - 30, H * 0.3, H - 80), h = side > 0 ? -0.5 : 3.6; this.icy = 0.9; // the first one waits right beside you
      for (let i = clamp(24 - this.darts.length, 10, 18); i > 0; i--) { const [ex, ey] = this.edge(i % 4, 0), D = Math.hypot(x - ex, y - ey); this.dart(ex, ey, Math.atan2(y - ey, x - ex), 170 * this.size, this.rnd(6, 8), { drift: 0.9, dv: D / 0.9, ice: 1 });
        for (let j = 0; j < 9; j++) { h += this.rnd(-0.6, 0.6) + (j ? 1 : 0); const nx = x + Math.cos(h) * 66, ny = y + Math.sin(h) * 66; if (nx > 25 && nx < W - 25 && ny > H * 0.3 && ny < H - 35) { x = nx; y = ny; break; } } } }
  }
  endOrb(k) {
    const { on, p } = this; delete on[k]; delete this.full[k]; if (!this.safe) this.grace = Math.max(this.grace, ORBS[k].safe ? 0.9 : 0.5);
    const away = d => { if (d.kind === 'king') return; if (HUNTS[d.kind]) { d.h = 'tired'; d.hT = 0; } d.a = Math.atan2(d.y - p.y, d.x - p.x); d.vx = Math.cos(d.a) * d.s; d.vy = Math.sin(d.a) * d.s; }; // what you did not catch leaves
    if (k === 'scare') this.darts.forEach(away); if (k === 'freeze') { this.darts.forEach(d => { if (d.ice) away(d); }); for (const b of this.booms) if (!b.done) b.t = 0; }
    if (k === 'rush' || k === 'big') { this.blow(p.x, p.y, k === 'rush' ? 150 : 90 + 2 * this.bites, k, 5); this.darts.forEach(d => { if (d.food) d.gone = true; }); }
    if (k === 'decoy') this.twin = null; if (k === 'moons') this.moons = null; if (k === 'hole') { this.hole = null; for (const d of this.darts) d.pull = 0; } if (k === 'crowd') this.crowdOf = null; if (k === 'big') this.ev.push({ k: 'full_belly', x: p.x, y: p.y, n: this.bites }); this.ev.push({ k: 'orbEnd', orb: k });
  }
  /* Bolt strikes the nearest one, then its neighbour. The double runs round on its own and keeps away from you. */
  powers(dt) {
    const { W, H, p, on, darts, twin } = this;
    if (on.bolt > 0) { this.zapT -= dt; if (this.zapT <= 0) { let from = p, R = 270, hit = 0; for (let n = 0; n < 3; n++) { let best = null, D = R; for (const d of darts) if (!d.gone && d.in) { const q = Math.hypot(d.x - from.x, d.y - from.y) - (HUNTS[d.kind] ? 40 : 0); if (q < D) { D = q; best = d; } } if (!n && !best) for (const b of this.booms) if (!b.gone && !b.done && this.t - b.at > 0.2) { const q = Math.hypot(b.x - p.x, b.y - p.y); if (q < D) { D = q; best = b; } } if (!best) break; this.ev.push({ k: 'zap', x0: from.x, y0: from.y, x: best.x, y: best.y }); this.kill(best, 'bolt', 8); from = { x: best.x, y: best.y }; R = 130; hit = 1; } this.zapT = hit ? 0.5 : 0.08; } }
    if (twin) { twin.t += dt; const q = twin.t * 1.25, cx = W / 2 + Math.cos(q) * W * 0.34, cy = H * 0.4 + Math.sin(q * 1.7) * H * 0.2; let ax = cx - twin.x, ay = cy - twin.y; const D = Math.hypot(twin.x - p.x, twin.y - p.y) || 1; if (D < 170) { ax += (twin.x - p.x) / D * (170 - D) * 4 + (D < 2 ? 100 : 0); ay += (twin.y - p.y) / D * (170 - D) * 4 - (D < 2 ? 100 : 0); } const l = Math.hypot(ax, ay) || 1, v = Math.min(330, l * 4), ox = twin.x, oy = twin.y; twin.x = clamp(twin.x + ax / l * v * dt, 16, W - 16); twin.y = clamp(twin.y + ay / l * v * dt, 70, H * 0.8); twin.a = Math.atan2(twin.y - oy, twin.x - ox); }
    this.rings = this.rings.filter(q => (q.t += dt) < 0.5); const { booms, walls } = this, go = this.vy * dt;
    if (this.moons) { const m = this.moons; m.a += dt * 3.3; m.R += (56 - m.R) * Math.min(1, dt * 5); for (let i = 0; i < m.n; i++) { const a = m.a + i * 6.2832 / m.n, x = p.x + Math.cos(a) * m.R, y = p.y + Math.sin(a) * m.R; for (const d of darts) if (!d.gone && d.in && Math.hypot(d.x - x, d.y - y) < d.r + 12) this.kill(d, 'moons', 8); for (const b of booms) if (!b.gone && !b.done && Math.hypot(b.x - x, b.y - y) < 26) this.kill(b, 'moons', 12); for (const w of walls) if (!w.gone && Math.abs(w.y - y) < 12 && Math.abs(x - w.gap) > w.gw / 2) this.kill(w, 'moons', 6); } }
    if (on.bombs > 0) { this.mineT -= dt; if (this.mineT <= 0 && this.mines.length < 6) { this.mineT = 0.7; this.mines.push({ x: p.x, y: p.y + 16, t: 0, T: 2.8 }); } }
    if (this.mines.length) { for (const m of this.mines) { m.t += dt; m.y += go * 0.35; if (m.t > 0.35 && (m.t > m.T || darts.some(d => !d.gone && Math.hypot(d.x - m.x, d.y - m.y) < d.r + 30) || walls.some(w => !w.gone && Math.abs(w.y - m.y) < 18))) { m.gone = 1; this.ev.push({ k: 'mine', x: m.x, y: m.y, R: 74 }); this.blow(m.x, m.y, 74, 'bombs', 8); } } this.mines = this.mines.filter(m => !m.gone); }
    if (this.hole) { const h = this.hole; h.t += dt; for (const d of darts) if (!d.gone && d.in) { const x = h.x - d.x, y = h.y - d.y, D = Math.hypot(x, y) || 1; if (d.kind === 'king') { if (D < 60) this.smack(d, 'hole'); continue; } if (D > 340) { d.pull = 0; continue; } const k = 1 - D / 340; d.pull = k; const v = (90 + 520 * k) * dt, b = 220 * k * dt; d.x += x / D * v - y / D * b; d.y += y / D * v + x / D * b; const q = 1 - Math.min(1, dt * (1.5 + 3 * k)); d.vx *= q; d.vy *= q; if (D < 24) this.kill(d, 'hole', 9); } for (const b of booms) if (!b.gone && !b.done && Math.hypot(b.x - h.x, b.y - h.y) < 120) this.kill(b, 'hole', 12); for (const w of walls) if (!w.gone && Math.abs(w.y - h.y) < 50) this.kill(w, 'hole', 6); }
    { const v = this.pv, k = Math.min(1, dt * 18); v.x += ((p.x - v.ox) / dt - v.x) * k; v.y += ((p.y - v.oy) / dt - v.y) * k; v.ox = p.x; v.oy = p.y; const l = Math.hypot(v.x, v.y); this.gustT -= dt; if (on.wind > 0 && l > 230 && this.gustT <= 0) { this.gustT = 0.16; const a = Math.atan2(v.y, v.x), front = (x, y, R) => { const D = Math.hypot(x - p.x, y - p.y); let e = Math.atan2(y - p.y, x - p.x) - a; e -= Math.round(e / 6.283185307) * 6.283185307; return D < R && (Math.abs(e) < 0.85 || D < 34); }; this.ev.push({ k: 'gust', x: p.x, y: p.y, a });
      for (const d of darts) if (!d.gone && d.in && front(d.x, d.y, 185)) { if (d.kind === 'king') { this.smack(d, 'wind'); continue; } if (!(d.blown > 0)) { this.add(1); this.did.wind = (this.did.wind || 0) + 1; this.mark('break'); } d.blown = 1.2; d.h = 'tired'; d.hT = 0; d.a = Math.atan2(d.y - p.y, d.x - p.x) * 0.5 + a * 0.5; if (Math.abs(d.a - a) > 1.2) d.a = a; d.vx = Math.cos(d.a) * 540; d.vy = Math.sin(d.a) * 540; } for (const b of booms) if (!b.gone && !b.done && front(b.x, b.y, 170)) this.kill(b, 'wind', 12); for (const w of walls) if (!w.gone && Math.abs(w.y - p.y) < 150 && Math.sin(a) * (w.y - p.y) > 20) this.kill(w, 'wind', 6); } }
    if (this.crowdOf) for (const c of this.crowdOf) { c.cd -= dt; if (c.at && (c.at.gone || Math.hypot(c.at.x - p.x, c.at.y - p.y) > 260)) { c.at = null; c.go = 0; } if (!c.at && c.cd <= 0) { let D = 175; for (const d of darts) if (!d.gone && d.in && !this.crowdOf.some(q => q.at === d && d.kind !== 'king')) { const q = Math.hypot(d.x - p.x, d.y - p.y); if (q < D) { D = q; c.at = d; } } if (c.at) c.go = 1; else for (const b of booms) if (!b.gone && !b.done && Math.hypot(b.x - p.x, b.y - p.y) < 150) { c.at = b; c.go = 1; break; } }
      const q = c.i / 6 * 6.2832 + this.t * 1.3, tx = c.at ? c.at.x : p.x + Math.cos(q) * 42, ty = c.at ? c.at.y : p.y + Math.sin(q) * 42, x = tx - c.x, y = ty - c.y, D = Math.hypot(x, y) || 1, v = c.at ? 560 : Math.min(900, D * 9); c.a = Math.atan2(y, x); c.x += x / D * Math.min(D, v * dt); c.y += y / D * Math.min(D, v * dt); if (c.at && D < (c.at.r || 14) + 10) { this.kill(c.at, 'crowd', 8); c.at = null; c.go = 0; c.cd = 0.5; } }
    if (on.crowd > 0) for (const w of walls) if (!w.gone && Math.abs(w.y - p.y) < 54) this.kill(w, 'crowd', 6);
  }
  /* One thing destroyed. Pops within 1.2 s of each other are a chain, worth a little more each time. */
  pop(x, y, n, how, o) { this.ate = this.eatT > 0 ? this.ate + 1 : 1; this.eatT = 1.2; this.did[how] = (this.did[how] || 0) + 1; this.add(0.2 * (n + (how === 'freeze' ? 0 : Math.min(20, this.ate - 1)))); this.mark('break'); this.ev.push({ k: 'pop', x, y, n: this.ate, how, pal: this.pal, a: Math.atan2(y - this.p.y, x - this.p.x), kind: o && (o.kind || (o.gw ? 'wall' : o.R ? 'blast' : 'dart')), r: o && !o.gw && !o.R ? o.r : 9 }); if (o && o.kind === 'pack') this.packed(); if (this.on.freeze > 0) this.cracks.push({ x, y, t: 0.11 }); }
  /* Destroys a dart, a blast or a whole wall (five pieces). Gold turns it into a coin that flies to you. */
  kill(o, how, n = 10) { if (o.gone) return; if (o.kind === 'king') { this.smack(o, how); return; } o.gone = true; if (how === 'pal' && this.pal === 'gilt') for (let i = 0; i < (o.gw ? 5 : 1); i++) this.stars.push({ x: o.gw ? this.W * (0.1 + 0.2 * i) : o.x, y: o.y, t: 0.2, fly: 1, v: 60 }); if (o.gw) for (let i = 0; i < 5; i++) this.pop(this.W * (0.1 + 0.2 * i), o.y, n, how, o); else this.pop(o.x, o.y, n, how, o); }

  /* ---- one moment ---- */
  step(dt) {
    if (this.over || !(dt > 0)) return; if (dt > 0.034) { const n = Math.ceil(Math.min(dt, 0.25) / 0.034); dt = Math.min(dt, 0.25) / n; for (let i = 0; i < n; i++) this.step(dt); return; }
    const { W, H, p, on } = this; this.t += dt; const T = this.t; this.add(dt * 2); this.grace = Math.max(0, this.grace - dt); this.eatT -= dt; if (this.eatT <= 0) this.ate = 0; this.r = on.tiny > 0 ? 4.5 : 9;
    for (const k in on) { on[k] -= dt; if (on[k] <= 0) this.endOrb(k); }
    const safe = this.safe, ice = on.freeze > 0, rush = on.rush > 0, big = on.big > 0, rev = on.scare > 0, d_ = ice ? 0 : this.act > 0 && this.pal === 'sad' ? dt * 0.34 : dt, reach = big ? Math.min(48, 20 + 1.5 * this.bites) : rev ? 20 : rush ? 26 : 14, twin = this.twin;
    const aim = this.les || this.demo ? 150 : rush ? 620 : (this.wave.breath ? 1.35 : 1) * (this.wallV || 150); this.road += (aim - this.road) * Math.min(1, dt * (rush ? 5 : 1.6)); this.way += this.road * d_; this.vy = this.les || this.demo ? 0 : this.road; const go = this.vy * d_, wind = rush && this.vy ? go * 0.55 : 0; // wind: in Rush the whole world flies past
    const how = ['rush', 'big', 'freeze', 'scare'].includes(this.last) && on[this.last] > 0 ? this.last : ['rush', 'big', 'freeze', 'scare'].find(k => on[k] > 0), worth = { rush: 8, scare: 30, freeze: 5, big: 10 }[how];
    if (this.les) this.school(dt); else if (!this.demo) this.flow(dt, d_); if (!this.demo) this.feed(dt); this.rear(dt, d_);
    if (rush && !this.les && !this.demo) { this.coinT -= dt; if (this.coinT <= 0) { this.coinT = 0.75; this.row(); } }
    this.starT -= dt; if (!this.les && !this.demo && this.starT <= 0) { if (this.stars.length < 12 && !safe) { this.row(); this.starT = this.mag > 0 ? this.rnd(2, 2.8) : this.rnd(4.5, 7); } else this.starT = 0.5; }
    this.mag = Math.max(0, this.mag - dt); if (!this.les && !this.demo && !this.wave.breath && !Object.keys(on).length && !this.orbs.length && !this.tools.length && !(this.mag > 0)) { this.toolT -= dt; if (this.toolT <= 0) { this.toolT = this.rnd(8, 12); this.tool(); } }
    this.things(dt, go); for (const o of this.tools) { o.t += dt; o.y += go * 0.8; if (o.t > 0.1 && Math.hypot(o.x - p.x, o.y - p.y) < 34) { o.got = 1; this.get(o.k, o.x, o.y); } } this.tools = this.tools.filter(o => !o.got && o.y < H + 40);
    if (this.offerT > 0) { this.offerT -= dt; if (this.offerT <= 0) this.offer(); }
    if (this.giftT > 0) { this.giftT -= dt; if (this.giftT <= 0 && !this.orbs.length && !this.wave.breath) this.offer(true); }
    for (const o of this.orbs) { o.t += dt; if (this.vy && o.v) o.y += o.v * dt; } const o = this.orbs.find(o => o.t > 0.15 && Math.hypot(o.x - p.x, o.y - p.y) < 38); if (o) { this.take(o); return; } if (this.orbs.length && this.orbs[0].y > H + 40) this.orbs = [];
    let by = null; const hit = o => { if (this.act > 0) { if (this.pal !== 'steam') this.kill(o, 'pal', 6); return; } if (this.grace > 0 || safe) return; by = by || o; };
    if (ice) { this.icy -= dt; if (this.icy < 0 && on.freeze > 0.8 && !this.demo && !this.darts.length && !this.walls.length) on.freeze = 0.8; } // all broken: no waiting
    /* ice: a break runs on to what is near */
    if (this.cracks.length) { const now = []; this.cracks = this.cracks.filter(c => (c.t -= dt) > 0 || (now.push(c), false)); for (const c of now) { for (const d of this.darts) if (Math.hypot(d.x - c.x, d.y - c.y) < 80) this.kill(d, 'freeze'); for (const b of this.booms) if (!b.done && Math.hypot(b.x - c.x, b.y - c.y) < 80) this.kill(b, 'freeze'); for (const w of this.walls) if (Math.abs(w.y - c.y) < 60) this.kill(w, 'freeze', 6); } }

    this.powers(dt); this.element(dt); if (d_) this.crowd(d_); let fear = this.maw && this.maw.h === 'stay' ? 0.45 : 0;
    for (const d of this.darts) {
      if (d.gone) continue; if (d.stuck) { const q = d.stuck; q.a += dt * 1.6; q.R += (25 - q.R) * Math.min(1, dt * 9); d.x = p.x + Math.cos(q.a) * q.R; d.y = p.y + Math.sin(q.a) * q.R; d.a = q.a; continue; }
      if (d.stun > 0) { d.stun -= dt; d.y += go; if (Math.hypot(d.x - p.x, d.y - p.y) < d.r + 16) { this.kill(d, 'pal', 7); if (d.kind === 'king') d.stun = 0; } continue; }
      let dx = d.x - p.x, dy = d.y - p.y, D = Math.hypot(dx, dy) || 1;
      if (!d.in && d.x > -10 && d.x < W + 10 && d.y > -10 && d.y < H + 10) { d.in = true; if (D < Math.max(120, d.s * 0.6) && !safe && !d.miss && !this.demo) { d.gone = true; continue; } } // never appears right beside you: it is dropped before it can be seen
      if (d.miss && d.y < p.y + 10) d.x += clamp(p.x + d.miss * 27 - d.x, -400 * dt, 400 * dt); // the first dart of the very first run
      if (HUNTS[d.kind] && !rev && d_) this.think(d, d_);
      else if (!d.kind && !rev && d.in && !d.food && !d.ask && !d.shy && !d.ice && !d.miss && D > 190 && !this.les && !this.demo && this.kinds[0] === 'rain') { let e = Math.atan2(-dy, -dx) - d.a; e -= Math.round(e / 6.283185307) * 6.283185307; if (Math.abs(e) < 0.8) { d.a += clamp(e, -0.4 * d_, 0.4 * d_); d.vx = Math.cos(d.a) * d.s; d.vy = Math.sin(d.a) * d.s; } } // rain leans a little towards you while it is far
      if (rev && d.in) { // it flees, turns back at the edges, and tires
        const run = D < 110, m = 45; d.run = Math.max(0, (d.run || 0) + (run ? d_ : -d_)); let ax = run ? dx / D : Math.cos(d.a), ay = run ? dy / D : Math.sin(d.a); if (d.x < m) ax += 1.1 * (1 - d.x / m); if (d.x > W - m) ax -= 1.1 * (1 - (W - d.x) / m); if (d.y < 60 + m) ay += 1.1 * (1 - (d.y - 60) / m); if (d.y > H - m) ay -= 1.1 * (1 - (H - d.y) / m);
        const l = Math.hypot(ax, ay) || 1, v = run ? Math.max(25, 110 - 106 * d.run) : 45, k = Math.min(1, d_ * 9); d.vx += (ax / l * v - d.vx) * k; d.vy += (ay / l * v - d.vy) * k; if (!ice) d.a = Math.atan2(d.vy, d.vx); }
      if (d.drift > 0) { const k = d.drift / 0.9; d.x += Math.cos(d.a) * d.dv * 2 * k * dt; d.y += Math.sin(d.a) * d.dv * 2 * k * dt; d.drift -= dt; } else { d.x += d.vx * d_; d.y += d.vy * d_ + (d.in ? wind : 0); }
      D = Math.hypot(d.x - p.x, d.y - p.y);
      if (how) { if (D < d.r + reach) { if (d.kind === 'king') { this.smack(d, how); continue; } this.kill(d, how, worth); this.bites++; if (rev && this.won < 3) { this.won += 0.3; on.scare += 0.3; this.full.scare = Math.max(this.full.scare, on.scare); } continue; } }
      if (twin && twin.t > 0.6 && Math.hypot(d.x - twin.x, d.y - twin.y) < d.r + 13) { this.kill(d, 'decoy', 20); continue; }
      if (HUNTS[d.kind] && d.h !== 'tired' && !twin) { fear = Math.max(fear, clamp(1.25 - D / 240, 0, 1) * (d.h === 'come' ? 0.5 : 1)); if (d.near && D > 75) d.near = false; }
      if (D < d.r + this.r - 3) { if (!d.miss) hit(d); } else if (!d.near && D < d.r + this.r + 16) { d.near = true; if (!safe) { this.near++; this.add(1); this.charge(0.05); this.mark('near'); if (++this.lv.near >= 8) this.seek('clover'); this.ev.push({ k: 'near', x: d.x, y: d.y, a: Math.atan2(d.y - p.y, d.x - p.x) }); } }
    }
    this.darts = this.darts.filter(d => !d.gone && !(d.x < -40 && d.vx <= 0 || d.x > W + 40 && d.vx >= 0 || d.y < -40 && d.vy <= 0 || d.y > H + 40 && d.vy >= 0));

    this.prey = null; if (how && how !== 'freeze' || this.act > 0) { const R = how ? reach : 14; let best = 110; for (const d of this.darts) if (!d.gone && d.in) { const q = Math.hypot(d.x - p.x, d.y - p.y) - R - d.r; if (q < best) { best = q; this.prey = { x: d.x, y: d.y, D: q, a: Math.atan2(d.y - p.y, d.x - p.x), k: clamp(1 - q / 52, 0, 1), id: d.id }; } } }
    this.fear += (fear - this.fear) * Math.min(1, dt * 5);
    for (const w of this.walls) {
      if (rev && !ice) { w.gw += W * 2.4 * d_; if (w.gw > W * 2) w.gone = true; }
      w.y += w.v * d_ * (this.wave.breath ? 1.2 : 1) + wind; const near = Math.abs(w.y - p.y), shut = x => Math.abs(x - w.gap) > w.gw / 2 - this.r + 3;
      if (how && !rev) { if (near < 13 + (reach > 14 ? reach - 8 : 3) && shut(p.x)) this.kill(w, how, 6); } if (w.gone) continue;
      if (near < 13 && shut(p.x)) hit(w); if (!w.done && w.y > p.y + 13) { w.done = true; this.add(2); if (++this.walled >= 8) this.seek('chain', 0.6); this.ev.push({ k: 'through' }); }
    }
    if (this.wave.rest) for (const w of this.walls) { w.gw += W * 1.6 * d_; if (w.gw > W * 2) w.gone = true; } // walls open for the rest
    this.walls = this.walls.filter(w => !w.gone && w.y < H + 20);

    for (const b of this.booms) {
      if (b.gone) continue; b.t += d_; b.y += (b.v || 0) * d_ + wind; const D = Math.hypot(b.x - p.x, b.y - p.y) || 1; if (b.done) continue;
      if (how && !rev && T - b.at > 0.35 && D < b.R * 0.5 + reach) { this.kill(b, how, 15); continue; }
      if (b.t >= b.T) { b.done = true; this.ev.push({ k: 'boom', x: b.x, y: b.y, R: b.R, soft: rev }); for (const d of this.darts) if (!d.gone && d.in && !d.food && Math.hypot(d.x - b.x, d.y - b.y) < b.R) { if (d.kind === 'king') this.smack(d, 'crash'); else this.wreck(d.x, d.y, Math.atan2(d.y - b.y, d.x - b.x), d); } if (D < b.R + 4) { if (how && !rev) this.kill(b, how, 15); else hit(b); } }
    }
    this.booms = this.booms.filter(b => !b.gone && b.t < b.T + 0.3);

    const got = this.caught(); if (got) { if (how) this.push(140, how); else if (this.act > 0) { if (this.pal !== 'steam') this.push(120, 'pal'); } else hit(got); }
    const pull = this.mag > 0 ? 190 : rush ? 150 : 0;
    for (const s of this.stars) { s.t += dt; if (!s.stay && !s.fly) s.y += go; const D = Math.hypot(s.x - p.x, s.y - p.y); if (pull && D < pull && s.t > 0.1) s.fly = 1; if (s.fly) { const v = (s.v = Math.min(900, (s.v || 160) + 1500 * dt)) * dt / (D || 1); s.x += (p.x - s.x) * Math.min(1, v); s.y += (p.y - s.y) * Math.min(1, v); }
      if (D < 26 + (big ? reach - 10 : 0)) { s.got = true; this.coin(1); this.run = this.t - (this.runT || -9) < 0.7 ? (this.run || 0) + 1 : 1; this.runT = this.t; this.ev.push({ k: 'coin', x: s.x, y: s.y, n: this.run }); if (this.les && this.les.n === 2) this.win(); } }
    this.stars = this.stars.filter(s => !s.got && s.y < H + 30);
    if (!by) return; if (this.demo && !this.shield) { this.grace = 1; return; }
    if (this.les) { this.grace = 1; this.les.oops = 1.6; this.darts = []; this.ev.push({ k: 'oops', x: p.x, y: p.y }); return; } // in the practice you only learn
    if (this.shield) { this.shield = 0; this.grace = 1.1; this.ev.push({ k: 'saved', x: p.x, y: p.y }); this.blow(p.x, p.y, 110, 'shield', 0); }
    else { this.over = true; this.by = by; this.ev.push({ k: 'over', x: p.x, y: p.y }); }
  }
}
if (typeof module !== 'undefined') module.exports = { clamp, Drift, ORBS, KEYS, FAMS, HUNTS, LEVELS, GOALS, FINDS, FSETS, MODES, PALS, PKEYS, UPS, UPCOST, SOON, formOf, TOOLS, POINTS, GONE, LESSONS };
