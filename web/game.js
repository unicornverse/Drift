"use strict";
/* Drift, the rules. Danger comes in waves, each with one clear character, then a breath in which two orbs are offered.
   The world always comes towards you (road). You are a dot made of something: a ring round you fills by itself, and a double tap lets your element loose. Coins buy characters and make them stronger. No drawing here. */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
/* d: seconds (0 = waits until it is needed). need: orbs taken in your life before it joins the game. safe: danger cannot hurt you while it lasts. fam: what it is for. Blue stops danger, yellow lets you eat it, pink gives you a weapon. The two on offer are always of two kinds. */
const ORBS = {
  gold: { name: 'Gold rush', say: 'Danger turns to coins', d: 6, need: 0, safe: 1, fam: 'yellow' },
  slow: { name: 'Slow', say: 'Time slows. Grab the coins', d: 6.5, need: 0, fam: 'blue' },
  ribbon: { name: 'Ribbon', say: 'Your trail cuts', d: 8, need: 0, fam: 'pink' },
  blast: { name: 'Blast', say: 'The next hit explodes', d: 0, need: 4, fam: 'blue' },
  ice: { name: 'Ice', say: 'Touch one and all break', d: 6, need: 10, safe: 1, fam: 'blue' },
  giant: { name: 'Giant', say: 'Each bite makes you bigger', d: 6, need: 18, safe: 1, fam: 'yellow' },
  beam: { name: 'Beam', say: 'Light burns where you move', d: 8, need: 28, fam: 'pink' },
  reverse: { name: 'Hunt', say: 'They run. Catch them', d: 6.5, need: 40, safe: 1, fam: 'yellow' },
  mirror: { name: 'Mirror', say: 'Steer your twin into danger', d: 8, need: 55, fam: 'pink' },
};
const FAMS = ['yellow', 'blue', 'pink'];
/* Characters: what you are made of. One rule for all: the ring is full, you double tap, your power works, and while it works nothing can hurt you. say: what the double tap does. 'dot' is where everyone starts. */
const PALS = {
  dot: { name: 'Dot', say: 'A burst', cost: 0 },
  fire: { name: 'Fire', say: 'You burn all you touch', cost: 100 },
  water: { name: 'Water', say: 'A wave washes all away', cost: 300 },
  stone: { name: 'Stone', say: 'You smash the ground', cost: 700 },
  gilt: { name: 'Gold', say: 'Danger turns to coins', cost: 1400 },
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
/* POINTS: every score is multiplied by this, so that scores stay as large as they were with the old multiplier. LONG and WIDE: the light of the beam. */
const POINTS = 20, LONG = 220, WIDE = 0.17;
/* The practice: what is asked, and how many times. */
const LESSONS = [{ say: 'Drag to move', sub: 'Go to the ring', of: 3 }, { say: 'Dodge black', sub: 'One hit ends a run', of: 4 }, { say: 'Grab coins', sub: 'They make you stronger', of: 3 }, { say: 'Double tap', sub: 'When the ring is full', of: 1 }, { say: 'Take an orb', sub: 'It changes everything', of: 1 }];
const KEYS = Object.keys(ORBS);
/* heat: where the danger starts, what each of the first 8 waves adds, and each one after. 0 is gentle, 1 is lively, 3 is fierce. gap: added to wall gaps. warn: added to blast warnings. solo: waves before the first mix. */
const MODES = {
  easy: { name: 'Easy', say: 'Slow and wide. Just relax', heat: [-0.05, 0.16, 0.12], gap: 30, warn: 0.35, solo: 8 },
  medium: { name: 'Medium', say: 'The real game', heat: [0.75, 0.4, 0.36], gap: 6, warn: 0.15, solo: 8 },
  hard: { name: 'Hard', say: 'Fast from the first second', heat: [2.6, 1.3, 0.5], gap: 0, warn: 0, solo: 2 },
};
class Drift {
  constructor(W, H, { mode = 'medium', pool = ['gold', 'slow', 'ribbon'], first = null, teach = false, pal = 'dot', up = [0, 0, 0], lesson = false, demo = false, knows = () => true } = {}) {
    Object.assign(this, { W, H, mode, pool, first, teach, p: { x: W / 2, y: H * 0.65 }, r: 9, t: 0, score: 0, darts: [], walls: [], booms: [], stars: [], orbs: [], trail: [], twin: null, on: {}, full: {}, shield: 0, grace: 0, near: 0, taken: 0, used: {}, over: false, by: null, ev: [] });
    this.M = MODES[mode] || MODES.medium; this.size = clamp(Math.pow(W * H / (412 * 892), 0.25), 0.8, 1.06); // small screens get slower, fewer darts
    this.wave = { n: 0, kind: 'calm', t: 0, breath: true, T: teach ? 0.4 : 0.8 }; // T: how long this wave or breath lasts
    const mixed = a => Math.random() < 0.5 ? a : a.slice().reverse();
    this.plan = ['rain', 'sides', ...mixed(['walls', 'blasts']), ...mixed(['cross', 'swim']), ...mixed(['fan', 'ring'])]; // every kind comes alone first
    this.seen = []; this.past = []; this.kinds = []; this.next = {}; this.ate = 0; this.eatT = 0; this.cracks = []; this.feedT = 0; this.offerT = 0; this.giftT = 0; this.quiet = 0; this.icy = 0; this.starT = teach ? 3 : 1.5; this.won = 0; this.last = null;
    this.did = {}; this.pal = PALS[pal] ? pal : 'dot'; this.up = up; this.demo = demo; this.knows = knows; this.coins = 0; this.rowN = 0; this.bags = {};
    /* tools: helpers lying on the field. mag: seconds the magnet still pulls. bomb: Blast waits for a hit. bites: eaten in Gold or Giant. aim, rest: the beam. */
    this.tools = []; this.toolT = teach ? 12 : this.rnd(5, 9); this.toolN = 0; this.mag = 0; this.magFull = 1; this.bomb = 0; this.bites = 0; this.fileT = 0; this.ray = -Math.PI / 2; this.lit = 0; this.old = null; this.apart = 0; this.clap = null; this.rings = [];
    /* road: how fast the world comes towards you. way: how far you have come. pw: how full your ring is, 1 is ready. act: seconds your power still works, of actFull. flames: the burning trail of Fire. crests: the waves of Water. */
    this.road = 90; this.way = 0; this.pw = lesson ? 0 : 0.35; this.act = 0; this.actFull = 1; this.flames = []; this.crests = []; this.nextCrest = 0; this.uses = 0;
    this.les = lesson ? { n: -1, got: 0, of: 0, t: 0, done: 0.01, next: 0, spot: null, oops: 0 } : null;
  }
  rnd(a, b) { return a + Math.random() * (b - a); }
  one(a) { return a[Math.floor(Math.random() * a.length)]; }
  add(n) { this.score += n * POINTS; }
  get safe() { for (const k in this.on) if (ORBS[k].safe) return true; return false; }
  move(dx, dy) { if (this.over) return; const p = this.p; p.x = clamp(p.x + dx, 10, this.W - 10); p.y = clamp(p.y + dy, 60, this.H - 10); if (this.twin) { this.twin.x = this.W - p.x; this.twin.y = p.y; } }

  /* Coins: one kind, worth one each. They lie in lines and curves that one sweep of the finger takes. */
  coin(n) { this.coins += n; }
  row(up = 0) { // up: how much further ahead it starts
    const { W, p } = this, id = ++this.rowN, n = 8, gap = 36, kind = Math.floor(Math.random() * 3), amp = this.rnd(30, 70) * this.one([-1, 1]), x = clamp(p.x + this.one([-1, 1]) * this.rnd(30, 150), 60 + Math.abs(amp), W - 60 - Math.abs(amp));
    for (let i = 0; i < n; i++) { const u = i / (n - 1), sx = kind === 0 ? x : kind === 1 ? x + amp * Math.sin(u * 3.1416) : x + amp * Math.sin(u * 6.2832); const s = { x: sx, y: -20 - up - i * gap, t: 0, row: id }; if (this.clear(s)) this.stars.push(s); }
  }
  /* A helper comes from ahead. The magnet comes about twice as often as the shield, and never two things that save you at once. */
  tool() { const { W } = this, k = this.toolN % 3 === 2 && !this.shield && !this.bomb ? 'shield' : 'magnet', o = { k, x: this.rnd(50, W - 50), y: -30, t: 0, life: 20 }; if (this.clear(o)) { this.tools.push(o); this.toolN++; this.ev.push({ k: 'tool', tool: k, x: o.x, y: o.y }); } }
  get(k, x = this.p.x, y = this.p.y) { if (k === 'magnet') this.mag = this.magFull = TOOLS.magnet.d; else { this.shield = 1; } this.ev.push({ k: 'got', tool: k, x, y }); }
  /* ---- your element ---- */
  get grown() { return formOf(this.up); }
  /* The double tap. Returns true if the power went off. */
  use() {
    if (this.over || this.pw < 1 || (this.les && this.les.n < 3)) return false; const { p } = this, [big, long] = this.up, k = this.pal; this.pw = 0; this.uses++;
    this.act = this.actFull = { dot: 0.5 + 0.15 * long, fire: 2.6 + 0.4 * long, water: 0.9 + 0.5 * long, stone: 0.7 + 0.3 * long, gilt: 2.4 + 0.4 * long }[k];
    const R = this.reach = { dot: 115 + 14 * big, fire: 24 + 4 * big, water: 120 + 34 * big, stone: 165 + 24 * big, gilt: 105 + 14 * big }[k];
    this.ev.push({ k: 'power', pal: k, x: p.x, y: p.y, R, d: this.act, form: this.grown });
    if (k === 'dot' || k === 'stone') this.blow(p.x, p.y, R, 'pal', 6); if (k === 'water') this.nextCrest = 0; if (this.les && this.les.n === 3) this.win(); return true;
  }
  element(dt) {
    const { p, darts, walls, booms } = this, k = this.pal, W = this.W; if (this.act <= 0) { if (!this.les && !this.demo) { const was = this.pw; this.pw = Math.min(1, this.pw + dt / SOON[this.up[2]]); if (was < 1 && this.pw >= 1) this.ev.push({ k: 'full', pal: k, x: p.x, y: p.y }); } }
    else { this.act -= dt; if (this.act <= 0) { this.act = 0; this.grace = Math.max(this.grace, 0.5); this.ev.push({ k: 'powerEnd', pal: k, x: p.x, y: p.y }); } }
    if (this.act > 0) {
      if (k === 'fire') { const l = this.flames[this.flames.length - 1]; if (!l || this.t - l.t > 0.03) this.flames.push({ x: p.x, y: p.y, t: this.t, r: this.reach }); }
      if (k === 'water') { this.nextCrest -= dt; if (this.nextCrest <= 0) { this.nextCrest = 0.5; this.crests.push({ x: p.x, y: p.y + 20, w: this.reach, t: 0 }); } }
      if (k === 'gilt') { const R = this.reach; for (const d of darts) if (!d.gone && Math.hypot(d.x - p.x, d.y - p.y) < R) this.kill(d, 'pal', 6); for (const b of booms) if (!b.gone && !b.done && Math.hypot(b.x - p.x, b.y - p.y) < R) this.kill(b, 'pal', 10); for (const w of walls) if (!w.gone && Math.abs(w.y - p.y) < R * 0.7) this.kill(w, 'pal', 5); }
    }
    if (this.flames.length) { const go = this.vy * dt; for (const f of this.flames) f.y += go; this.flames = this.flames.filter(f => this.t - f.t < 1.1); const hot = (x, y, r) => this.flames.some(f => Math.hypot(f.x - x, f.y - y) < f.r * (1 - 0.6 * (this.t - f.t) / 1.1) + r); for (const d of darts) if (!d.gone && hot(d.x, d.y, d.r)) this.kill(d, 'pal', 6); for (const b of booms) if (!b.gone && !b.done && hot(b.x, b.y, 14)) this.kill(b, 'pal', 10); for (const w of walls) if (!w.gone && this.flames.some(f => Math.abs(f.y - w.y) < 16 && Math.abs(f.x - w.gap) > w.gw / 2 - 8)) this.kill(w, 'pal', 5); }
    for (const c of this.crests) { const y0 = c.y; c.t += dt; c.y -= 820 * dt; const at = (x, y) => y < y0 + 26 && y > c.y - 14 && Math.abs(x - c.x) < c.w; for (const d of darts) if (!d.gone && at(d.x, d.y)) this.kill(d, 'pal', 6); for (const b of booms) if (!b.gone && !b.done && at(b.x, b.y)) this.kill(b, 'pal', 10); for (const w of walls) if (!w.gone && w.y < y0 + 26 && w.y > c.y - 14) this.kill(w, 'pal', 5); } this.crests = this.crests.filter(c => c.y > -60);
  }
  /* Not used by any button yet: one more chance after a hit. Everything near is gone and you are safe for a moment. */
  revive() { if (!this.over) return; this.over = false; this.by = null; this.again = 1; this.grace = 2.2; this.blow(this.p.x, this.p.y, 260, 'shield', 0); this.ev.push({ k: 'revive', x: this.p.x, y: this.p.y }); }
  /* Destroys everything within R of a place. */
  blow(x, y, R, how, n = 5) { for (const d of this.darts) if (Math.hypot(d.x - x, d.y - y) < R) this.kill(d, how, n); for (const w of this.walls) if (Math.abs(w.y - y) < R * 0.6) this.kill(w, how, n); for (const b of this.booms) if (!b.done && Math.hypot(b.x - x, b.y - y) < R) this.kill(b, how, n); this.rings.push({ x, y, R, t: 0 }); }
  /* ---- the practice: move, dodge, coins, an orb. Nothing here can end it ---- */
  win() { const L = this.les; L.got++; this.ev.push({ k: 'good', x: this.p.x, y: this.p.y, n: L.got }); if (L.got >= L.of) { L.done = 1; this.ev.push({ k: 'learned', x: this.p.x, y: this.p.y }); } }
  school(dt) {
    const L = this.les, { W, H, p } = this; L.t += dt; L.oops = Math.max(0, L.oops - dt); L.next -= dt;
    if (L.done > 0) { L.done -= dt; if (L.done > 0) return; L.done = 0; L.n++; L.got = 0; L.t = 0; L.next = 0.5; L.of = (LESSONS[L.n] || { of: 1 }).of; L.oops = 0; L.spot = null; this.darts = [];
      const far = y => Math.abs(y - p.y) < 100 ? (p.y > H / 2 ? p.y - 150 : p.y + 150) : y;
      if (L.n === 2) for (const [x, y] of [[0.24, 0.62], [0.74, 0.5], [0.4, 0.76]]) this.stars.push({ x: W * x, y: H * y, t: 0, stay: 1, row: 1 });
      if (L.n === 3) { this.pw = 1; this.ev.push({ k: 'full', pal: this.pal, x: p.x, y: p.y }); }
      if (L.n === 4) ['gold', 'slow'].forEach((k, i) => this.orbs.push({ k, x: W * (i ? 0.74 : 0.26), y: far(H * 0.55), t: 0, life: 1e9 })), this.ev.push({ k: 'offer' }); }
    if (L.n === 0) { if (!L.spot) { const [x, y] = [[0.24, 0.5], [0.76, 0.6], [0.3, 0.76]][L.got % 3]; L.spot = { x: W * x, y: H * y, t: 0 }; if (Math.hypot(L.spot.x - p.x, L.spot.y - p.y) < 80) L.spot.y -= 130; } L.spot.t += dt; if (Math.hypot(L.spot.x - p.x, L.spot.y - p.y) < 26) { L.spot = null; this.win(); } }
    if (L.n === 1) { if (!this.darts.some(d => d.ask) && L.next <= 0) { this.shoot([0, 3, 1, 0][L.got % 4], 215 * this.size, 0.02, 9, { ask: 1 }); L.next = 0.5; }
      for (const d of this.darts) if (d.ask && ((d.x - p.x) * d.vx + (d.y - p.y) * d.vy) / d.s > 30) { d.ask = 0; if (!L.done) this.win(); } }
    if (L.n === 3 && !L.done && L.next <= 0) { L.next = 1.5; for (let i = 0; i < 6; i++) { const a = -2.9 + i * 0.53; this.dart(p.x + Math.cos(a) * 260, p.y + Math.sin(a) * 260, a + Math.PI, 95, 7, { in: true, shy: 1 }); } } // slow ones that stop before they reach you
    if (L.n === 3) for (const d of this.darts) if (d.shy && Math.hypot(d.x - p.x, d.y - p.y) < 74) { d.vx *= 0.9; d.vy *= 0.9; }
    if (L.n === 4 && this.taken) { L.n = 5; L.t = 0; for (const k in this.on) this.on[k] = this.full[k] = 5.5; }
    if (L.n === 5) { if (this.on.slow > 0.8 && L.next <= 0) { L.next = 0.55; this.shoot(0, 240 * this.size, 0.4); } if (!Object.keys(this.on).length && L.t > 1) { L.n = 6; this.darts = []; this.ev.push({ k: 'ready' }); } }
  }

  /* ---- waves ---- */
  /* How hot this wave is, from its number. The first two are eased, more unlocked orbs make it rise a little faster, and it never stops rising. */
  get heat() { const [a, b, c] = this.M.heat, n = Math.max(0, this.wave.n - 1), h = a + (b * Math.min(n, 8) + c * Math.max(0, n - 8)) * (1 + 0.06 * Math.min(7, this.pool.length - 3)) + (this.kinds.length === 1 && n > 8 ? 0.15 : 0) - ([0.4, 0.15][n] || 0) + 0.03 * Math.min(7, this.pool.length - 3); return this.teach ? -0.3 + (h + 0.3) * clamp((this.t - 12) / 30, 0, 1) : h; }
  /* Seconds between darts and their speed at the present heat. */
  gapT() { const h = this.heat; return (h < 1 ? 0.62 - 0.36 * h : 0.26 / (1 + (h - 1) * 0.45)) / this.size; }
  speed() { return clamp(165 + 105 * this.heat, 125, 430) * this.size; }
  startWave() {
    const w = this.wave, n = w.n + 1; let kinds;
    if (this.plan.length && (n <= this.M.solo || n % 2)) kinds = [this.plan.shift()];
    else if (n % 4 === 0 && !this.plan.length) kinds = [this.one(this.seen.filter(k => !(this.past[0] || '').includes(k)))]; // now and then one kind alone, but hotter
    else { const all = []; this.seen.forEach((a, i) => this.seen.slice(i + 1).forEach(b => { if (!['walls+ring', 'fan+ring', 'ring+fan', 'ring+walls'].includes(a + '+' + b)) all.push([a, b]); })); const fresh = all.filter(m => !this.past.slice(0, 5).includes(m.join('+'))); kinds = this.one(fresh.length ? fresh : all); }
    for (const k of kinds) if (!this.seen.includes(k)) this.seen.push(k);
    const kind = kinds.join('+'); this.past.unshift(kind); this.kinds = kinds; this.next = {}; kinds.forEach((k, i) => this.next[k] = i * 1.2); this.gapX = null;
    this.wave = { n, kind, t: 0, breath: false, T: this.teach && n === 1 ? 6.6 : n === 1 ? 9 : n <= 8 ? this.rnd(9, 10.5) : this.rnd(10, 13) };
    this.wallV = clamp(165 + 50 * this.heat, 140, 290) * this.size; if (this.teach && n === 1) { this.next.rain = 3.2; const s = Math.random() < 0.5 ? -1 : 1; this.dart(this.p.x + s * 30, -10, Math.PI / 2, 230, 7, { miss: s }); }
    if (n >= 3 && n % 2) this.giftT = this.rnd(2.5, 3.5); // a single extra orb in the middle of some waves, so that two universes can meet
    this.ev.push({ k: 'wave', n, kind });
  }
  startBreath() { this.wave = { n: this.wave.n, kind: this.wave.kind, t: 0, breath: true, T: this.rnd(2.8, 3.5) }; this.offerT = this.teach && this.wave.n === 1 ? 0.05 : 0.35; this.ev.push({ k: 'breath' }); }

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
    if (kind === 'swim') { this.shoot(this.one([0, 0, 1, 3]), v * 0.82, 0.25, 7, { swim: this.rnd(0, 6.28) }); return g * 1.65; }
    if (kind === 'cross') { // straight lanes, two at a time, now across (from the side further from you), now down
      this.flip = !this.flip; const back = p.x < W / 2, c = (this.flip ? p.y : p.x) + this.rnd(-70, 70);
      for (const o of [-45, 45]) { const u = c + o; if (this.flip) this.dart(back ? W + 12 : -12, clamp(u, 70, H - 15), back ? Math.PI : 0, v * 0.95, 7); else this.dart(clamp(u, 15, W - 15), -12, Math.PI / 2, v * 0.95, 7); } return g * 2.1; }
    if (kind === 'fan') { const [x, y] = this.edge(this.one([0, 0, 1, 3]), 260), a = Math.atan2(p.y - y, p.x - x), n = h > 0.6 ? 3 : 2; for (let i = -n; i <= n; i++) this.dart(x, y, a + i * 0.25, v * 0.9, 6.5); this.ev.push({ k: 'fan' }); return g * 4.4; }
    if (kind === 'ring') { // closes on a point near you; two opposite gaps, so the way out is clear before and after it meets
      const cx = clamp(p.x, W * 0.3, W * 0.7), cy = clamp(p.y, H * 0.3, H * 0.7), R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 16, gap = this.rnd(0, Math.PI), n = 16, wide = clamp(0.62 - h * 0.1, 0.42, 0.7) + M.gap * 0.004;
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, d = Math.abs(((a - gap) % Math.PI + Math.PI * 1.5) % Math.PI - Math.PI / 2); if (d > wide) this.dart(cx + Math.cos(a) * R, cy + Math.sin(a) * R, a + Math.PI, v * 1.05, 6.5); } this.ev.push({ k: 'fan', ring: 1 }); return clamp(3.4 - h * 0.9, 1.7, 3.8); }
    if (kind === 'walls') {
      const gw = clamp(142 - 32 * h, 88, 150) + M.gap, a = gw / 2 + 10, y = -14, reach = gw / 2 - 16 + (p.y - y) / this.wallV * 130; let x = this.gapX == null ? this.rnd(a, W - a) : this.gapX; x = clamp(clamp(x, p.x - reach, p.x + reach), a, W - a); // you can always get there, even from the top
      this.walls.push({ y, gap: x, gw, v: this.wallV }); this.gapX = clamp(x + this.rnd(-1, 1) * W * 0.62, a, W - a); return Math.max(clamp(2.3 - 0.75 * h, 1.15, 2.7), Math.abs(this.gapX - x) / 230 + 0.7); }
    if (kind === 'blasts') { const wide = Math.random() < 0.65 ? 50 : 150, x = clamp(p.x + this.rnd(-wide, wide), 40, W - 40), T = clamp(1.25 - h * 0.1, 1.1, 1.3) + M.warn, v = this.vy * 0.5, y = clamp(p.y + this.rnd(-wide, wide), 100, H - 40) - v * T; this.booms.push({ x, y, v, t: 0, T, // it slides with the ground and ends where it was meant
         R: this.rnd(58, 78 + 10 * clamp(h, 0, 2)) * Math.sqrt(this.size), done: false, at: this.t }); this.ev.push({ k: 'warn', x, y }); return clamp(1.15 - 0.45 * h, 0.42, 1.5); }
    return 1;
  }
  /* The clock of waves and breaths. d_ is the world's time, which orbs slow or stop. */
  flow(dt, d_) {
    const w = this.wave; if (this.on.gold > 0 || this.on.giant > 0) return; /* while you eat, the wave waits and food comes past */ if (this.quiet > 0) { this.quiet -= dt; if (!w.breath) return; }
    w.t += dt * (!w.breath && this.safe ? 0.6 : 1); // a universe in which nothing can hurt you does not use up the whole wave
    if (w.breath) { if (w.t >= w.T) this.startWave(); return; }
    if (w.t >= w.T) return this.startBreath();
    const load = this.kinds.length > 1 ? 1.55 : 1, thin = this.teach && this.t < 12 ? 2.2 : 1; // two kinds together: each comes less often
    for (const k of this.kinds) { if ((k === 'walls' || k === 'ring') && w.T - w.t < 2) continue; this.next[k] -= d_; if (this.next[k] <= 0) this.next[k] = this.spawn(k) * load * thin; }
  }
  /* While you eat, lines of food pass near you: follow a line with your finger. In the hunt there is always something to catch. */
  feed(dt) {
    const { on, W, H, p } = this; this.fileT -= dt; if (this.fileT > 0 || on.ice > 0) return;
    if (Math.max(on.gold || 0, on.giant || 0) > 0.9) { this.fileT = 0.7; const side = this.one([0, 0, 0, 1, 3]), a = [Math.PI / 2, Math.PI, -Math.PI / 2, 0][side] + this.rnd(-0.35, 0.35), off = (this.files++ ? this.rnd(60, 190) : 45) * this.one([-1, 1]), cx = clamp(p.x - Math.sin(a) * off, 40, W - 40), cy = clamp(p.y + Math.cos(a) * off, 90, H - 40), v = 210 * this.size, c = Math.cos(a), s = Math.sin(a); let D = 0; while (cx - c * D > -14 && cx - c * D < W + 14 && cy - s * D > -14 && cy - s * D < H + 14) D += 8;
      for (let i = 0; i < 5; i++) this.dart(cx - c * (D + i * 30), cy - s * (D + i * 30), a, v, 7, { food: 1, in: true }); return; }
    if (on.reverse > 1.3) { this.fileT = 0.15; if (this.darts.length < 12) this.shoot(this.one([0, 1, 2, 3]), this.rnd(150, 210) * this.size, 0.6); }
  }

  /* ---- orbs ---- */
  /* Shows a pair of two different kinds, or a single gift. Every kind has its own bag, so nothing comes twice before the others have come. */
  offer(gift = false) {
    const { W, H, p } = this, can = k => this.pool.includes(k) && !(this.on[k] > 0) && !(k === 'blast' && (this.shield || this.bomb)) && k !== this.last, busy = Object.keys(this.on).filter(k => this.on[k] > 0).map(k => ORBS[k].fam);
    const draw = f => { let b = (this.bags[f] || []).filter(can); if (!b.length) b = this.bags[f] = KEYS.filter(k => ORBS[k].fam === f && can(k)).sort(() => Math.random() - 0.5); const k = b[0]; if (k) this.bags[f] = b.slice(1); return k; };
    let fams = FAMS.filter(f => !busy.includes(f) && KEYS.some(k => ORBS[k].fam === f && can(k))).sort(() => Math.random() - 0.5), a = null, b = null; if (this.teach && !this.taken && this.wave.n === 1) fams = ['yellow', 'blue'];
    if (this.first && can(this.first)) { a = this.first; this.first = null; fams = fams.filter(f => f !== ORBS[a].fam); } else a = draw(fams.shift()); if (!gift) b = draw(fams[0]); if (!a) return;
    const y = -46, flip = Math.random() < 0.5;
    this.orbs = []; [a, b].forEach((k, i) => { if (k) this.orbs.push({ k, x: W * ((i === 0) === flip ? 0.26 : 0.74), y, t: 0, life: 60, v: H / 5.6, kind: !this.knows(k) }); });
    this.stars = this.stars.filter(s => this.clear(s)); this.ev.push({ k: 'offer' });
  }
  clear(s) { return this.orbs.every(o => Math.hypot(s.x - o.x, s.y - o.y) > 95); }
  take(o) {
    const k = o.k, O = ORBS[k], { on, full, p, W, H } = this, both = O.d > 0 && Object.keys(on).length > 0; this.orbs = []; this.last = k; if (!o.own) { this.taken++; this.used[k] = (this.used[k] || 0) + 1; this.add(5); } this.tools = [];
    if (O.d) { on[k] = full[k] = O.d; if (both) for (const q in on) { on[q] = Math.max(on[q], 4); full[q] = Math.max(full[q], on[q]); } }
    if (this.wave.breath) { this.wave.T = Math.min(this.wave.T, this.wave.t + 0.6); } // you chose: here comes the next wave
    this.ev.push({ k: 'orb', orb: k, x: o.x, y: o.y, both }); this.grace = Math.max(this.grace, o.kind ? 1.6 : 0.6); // kind: your very first time in this universe
    if (k === 'blast') this.bomb = 1;
    if (k === 'slow') { this.row(); this.row(330); }
    if (k === 'gold') for (const q of this.stars) q.fly = 1; // in Gold everything is money, so all of it comes
    if (k === 'gold' || k === 'giant') { this.bites = 0; this.files = 0; this.fileT = 0; }
    if (k === 'ribbon') this.trail = [];
    if (k === 'mirror') { this.twin = { x: W - p.x, y: p.y }; this.apart = 0; }
    if (k === 'reverse') this.won = 0;
    if (k === 'beam') { this.ray = p.y > H / 2 ? -Math.PI / 2 : Math.PI / 2; this.lit = 0.8; this.old = { ...p }; }
    if (k === 'reverse') for (const [dx, dy] of [[70, -40], [-60, -80]]) { const q = this.dart(clamp(p.x + dx, 40, W - 40), clamp(p.y + dy, 100, H - 40), 0, 45, 7, { in: true, run: 0.7 }); void q; }
    if (k === 'ice') { // more glide in and freeze along a winding line, close enough together for one break to run through all of it
      const side = p.x < W / 2 ? 1 : -1; let x = clamp(p.x + side * 85, 40, W - 40), y = clamp(p.y - 30, this.H * 0.3, this.H - 80), h = side > 0 ? -0.5 : 3.6; this.icy = 0.9; // the first one waits right beside you
      for (let i = clamp(28 - this.darts.length, 14, 22); i > 0; i--) { const [ex, ey] = this.edge(i % 4, 0), D = Math.hypot(x - ex, y - ey); this.dart(ex, ey, Math.atan2(y - ey, x - ex), 170 * this.size, this.rnd(6, 8), { drift: 0.9, dv: D / 0.9, ice: 1 });
        for (let j = 0; j < 9; j++) { h += this.rnd(-0.6, 0.6) + (j ? 1 : 0); const nx = x + Math.cos(h) * 64, ny = y + Math.sin(h) * 64; if (nx > 25 && nx < W - 25 && ny > this.H * 0.3 && ny < this.H - 35) { x = nx; y = ny; break; } } } }
  }
  endOrb(k) {
    const { on, p } = this; delete on[k]; delete this.full[k]; if (!this.safe) this.grace = Math.max(this.grace, ORBS[k].safe ? 0.8 : 0.6);
    const away = d => { d.a = Math.atan2(d.y - p.y, d.x - p.x); d.vx = Math.cos(d.a) * d.s; d.vy = Math.sin(d.a) * d.s; }; // what you did not catch leaves
    if (k === 'reverse') this.darts.forEach(away); if (k === 'ice') { this.darts.forEach(d => { if (d.ice) away(d); }); for (const b of this.booms) if (!b.done) b.t = 0; }
    if (k === 'gold') { const R = Math.min(260, 8 * this.bites); for (const d of this.darts) if (d.in && Math.hypot(d.x - p.x, d.y - p.y) < R) this.kill(d, 'gold', 8); this.darts.forEach(d => { if (d.food) d.gone = true; }); if (R > 60) this.rings.push({ x: p.x, y: p.y, R, t: 0, gold: 1 }); }
    if (k === 'giant') { this.blow(p.x, p.y, 90 + 2 * this.bites, 'giant', 5); this.darts.forEach(d => { if (d.food) d.gone = true; }); }
    if (k === 'mirror') this.twin = null; this.ev.push({ k: 'orbEnd', orb: k });
  }
  /* The beam shines where you move and goes out when you rest. The twin claps with you when you meet again. */
  powers(dt) {
    const { W, p, on, darts, walls, booms, twin } = this, bar = (w, x) => Math.abs(x - w.gap) > w.gw / 2;
    if (on.beam > 0) { const o = this.old, dx = p.x - o.x, dy = p.y - o.y, D0 = Math.hypot(dx, dy); if (D0 > 6) { const a = Math.atan2(dy, dx); let e = a - this.ray; e -= Math.round(e / 6.283185307) * 6.283185307; this.want = this.ray + e; this.lit = 0.45; this.old = { x: p.x, y: p.y }; } if (this.want !== undefined) this.ray += (this.want - this.ray) * Math.min(1, dt * 16); this.lit = Math.max(0, this.lit - dt);
      if (this.lit > 0) { const lit = (x, y, r) => { const D = Math.hypot(x - p.x, y - p.y); if (D > LONG + r) return false; const a = Math.atan2(y - p.y, x - p.x) - this.ray; return Math.abs(a - Math.round(a / 6.283185307) * 6.283185307) < WIDE + Math.min(1, r / (D + 1)); };
        for (const d of darts) if (!d.gone && d.in && lit(d.x, d.y, d.r)) this.kill(d, 'beam', 5); for (const m of booms) if (!m.gone && !m.done && this.t - m.at > 0.25 && lit(m.x, m.y, 8)) this.kill(m, 'beam', 10);
        for (const w of walls) if (!w.gone) { const dy = w.y - p.y, s = Math.sin(this.ray); if (dy * s > 0 && Math.abs(dy / s) < LONG * 0.8) { const x = p.x + Math.cos(this.ray) * dy / s; if (x > 0 && x < W && bar(w, x)) this.kill(w, 'beam', 3); } } } }
    if (twin) { const D = Math.abs(twin.x - p.x); this.apart = Math.max(this.apart, D); if (D < 26 && this.apart > 160) { this.apart = 0; this.blow(p.x, p.y, 125, 'mirror', 15); this.grace = Math.max(this.grace, 0.5); this.ev.push({ k: 'clap', x: p.x, y: p.y }); } }
    this.rings = this.rings.filter(q => (q.t += dt) < 0.5);
  }
  /* One thing destroyed. Pops within 1.2 s of each other are a chain, worth a little more each time. */
  pop(x, y, n, how) { this.ate = this.eatT > 0 ? this.ate + 1 : 1; this.eatT = 1.2; this.did[how] = (this.did[how] || 0) + 1; if (how === 'gold') this.coin(1); this.add(0.2 * (n + (ORBS[how] && ORBS[how].fam === 'blue' ? 0 : Math.min(20, this.ate - 1)))); this.ev.push({ k: 'pop', x, y, n: this.ate, how, pal: this.pal }); if (this.on.ice > 0) this.cracks.push({ x, y, t: 0.11 }); }
  /* Destroys a dart, a blast or a whole wall (five pieces). Gold turns it into a coin that flies to you. */
  kill(o, how, n = 10) { if (o.gone) return; o.gone = true; if (how === 'pal' && this.pal === 'gilt') for (let i = 0; i < (o.gw ? 5 : 1); i++) this.stars.push({ x: o.gw ? this.W * (0.1 + 0.2 * i) : o.x, y: o.y, t: 0.2, fly: 1, v: 60 }); if (o.gw) for (let i = 0; i < 5; i++) this.pop(this.W * (0.1 + 0.2 * i), o.y, n, how); else this.pop(o.x, o.y, n, how); }

  /* ---- one moment ---- */
  step(dt) {
    if (this.over || !(dt > 0)) return; if (dt > 0.034) { const n = Math.ceil(Math.min(dt, 0.25) / 0.034); dt = Math.min(dt, 0.25) / n; for (let i = 0; i < n; i++) this.step(dt); return; }
    const { W, H, p, on } = this; this.t += dt; const T = this.t; this.add(dt * 2); this.grace = Math.max(0, this.grace - dt); this.eatT -= dt; if (this.eatT <= 0) this.ate = 0;
    for (const k in on) { on[k] -= dt; if (on[k] <= 0) this.endOrb(k); }
    const safe = this.safe, ice = on.ice > 0, gold = on.gold > 0, giant = on.giant > 0, rev = on.reverse > 0, d_ = ice ? 0 : dt * (on.slow > 0 ? 0.38 : 1), reach = giant ? Math.min(64, 20 + 1.6 * this.bites) : rev ? 20 : 14, twin = this.twin;
    const aim = (this.les || this.demo ? 150 : (this.wave.breath ? 1.35 : 1) * (this.wallV || 150)); this.road += (aim - this.road) * Math.min(1, dt * 1.6); this.way += this.road * d_; this.vy = this.les || this.demo ? 0 : this.road; const go = this.vy * d_;
    const eaters = ['gold', 'giant', 'ice', 'reverse'].filter(k => on[k] > 0), how = eaters.includes(this.last) ? this.last : eaters[0], worth = how === 'gold' ? 8 : how === 'reverse' ? 30 : how === 'ice' ? 5 : 10;
    if (this.les) this.school(dt); else if (!this.demo) this.flow(dt, d_); if (!this.demo) this.feed(dt);
    this.starT -= dt; if (!this.les && !this.demo && this.starT <= 0) { if (this.stars.length < 12 && !safe) { this.row(); this.starT = this.mag > 0 ? this.rnd(2, 2.8) : this.rnd(4.5, 7); } else this.starT = 0.5; }
    this.mag = Math.max(0, this.mag - dt); if (!this.les && !this.demo && !this.wave.breath && !Object.keys(on).length && !this.orbs.length && !this.tools.length && !(this.mag > 0)) { this.toolT -= dt; if (this.toolT <= 0) { this.toolT = this.rnd(8, 12); this.tool(); } }
    for (const o of this.tools) { o.t += dt; o.y += go * 0.8; if (o.t > 0.1 && Math.hypot(o.x - p.x, o.y - p.y) < 34) { o.got = 1; this.get(o.k, o.x, o.y); } } this.tools = this.tools.filter(o => !o.got && o.y < H + 40);
    if (this.offerT > 0) { this.offerT -= dt; if (this.offerT <= 0) this.offer(); }
    if (this.giftT > 0) { this.giftT -= dt; if (this.giftT <= 0 && !this.orbs.length && !this.wave.breath) this.offer(true); }
    for (const o of this.orbs) { o.t += dt; if (this.vy && o.v) o.y += o.v * dt; } const o = this.orbs.find(o => o.t > 0.15 && Math.hypot(o.x - p.x, o.y - p.y) < 38); if (o) { this.take(o); return; } if (this.orbs.length && this.orbs[0].y > H + 40) this.orbs = [];
    if (on.ribbon > 0) { const l = this.trail[this.trail.length - 1]; if (!l || Math.hypot(l.x - p.x, l.y - p.y) > 3) this.trail.push({ x: p.x, y: p.y, t: T }); while (this.trail.length && T - this.trail[0].t > 1.5) this.trail.shift(); } else if (this.trail.length) this.trail.splice(0, 6);
    const cut = on.ribbon > 0 ? this.trail.slice(0, -5) : []; let by = null; const hit = o => { if (this.act > 0) { this.kill(o, 'pal', 6); return; } if (this.grace > 0 || safe) return; by = by || o; };
    if (ice) { this.icy -= dt; if (this.icy < 0 && on.ice > 0.8 && !this.demo && !this.darts.length && !this.walls.length) on.ice = 0.8; } // all broken: no waiting
    /* ice: a break runs on to what is near */
    if (this.cracks.length) { const now = []; this.cracks = this.cracks.filter(c => (c.t -= dt) > 0 || (now.push(c), false)); for (const c of now) { for (const d of this.darts) if (Math.hypot(d.x - c.x, d.y - c.y) < 80) this.kill(d, 'ice'); for (const b of this.booms) if (!b.done && Math.hypot(b.x - c.x, b.y - c.y) < 80) this.kill(b, 'ice'); for (const w of this.walls) if (Math.abs(w.y - c.y) < 60) this.kill(w, 'ice', 6); } }

    /* ribbon: a closed circle cuts everything inside */
    if (on.ribbon > 0 && cut.length > 12) { const Q = this.trail, e = Q[Q.length - 1]; let i = Q.length - 10; for (; i >= 0; i--) if (Math.hypot(Q[i].x - e.x, Q[i].y - e.y) < 15 && !Q[i].used) break; if (i >= 0) { const L = Q.slice(i), xs = L.map(q => q.x), ys = L.map(q => q.y); if (Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) > 48) { const inside = o => { let c = false; for (let a = 0, b = L.length - 1; a < L.length; b = a++) if ((L[a].y > o.y) !== (L[b].y > o.y) && o.x < (L[b].x - L[a].x) * (o.y - L[a].y) / (L[b].y - L[a].y) + L[a].x) c = !c; return c; }; for (const q of L) q.used = 1; let n = 0; for (const o of [...this.darts, ...this.booms]) if (!o.gone && !o.done && inside(o)) { this.kill(o, 'ribbon', 35); n++; } this.ev.push({ k: 'loop', x: L.reduce((a, q) => a + q.x, 0) / L.length, y: L.reduce((a, q) => a + q.y, 0) / L.length, n, Q: L.map(q => ({ x: q.x, y: q.y })) }); } } }
    this.powers(dt); this.element(dt);
    for (const d of this.darts) {
      if (d.gone) continue; let dx = d.x - p.x, dy = d.y - p.y, D = Math.hypot(dx, dy) || 1;
      if (!d.in && d.x > -10 && d.x < W + 10 && d.y > -10 && d.y < H + 10) { d.in = true; if (D < Math.max(120, d.s * 0.6) && !safe && !d.miss && !this.demo) { d.gone = true; continue; } } // never appears right beside you: it is dropped before it can be seen
      if (d.miss && d.y < p.y + 10) d.x += clamp(p.x + d.miss * 27 - d.x, -400 * dt, 400 * dt); // the first dart of the very first run
      if (rev && d.in) { // it flees, turns back at the edges, and tires
        d.swim = null; const run = D < 110, m = 45; d.run = Math.max(0, (d.run || 0) + (run ? d_ : -d_)); let ax = run ? dx / D : Math.cos(d.a), ay = run ? dy / D : Math.sin(d.a); if (d.x < m) ax += 1.1 * (1 - d.x / m); if (d.x > W - m) ax -= 1.1 * (1 - (W - d.x) / m); if (d.y < 60 + m) ay += 1.1 * (1 - (d.y - 60) / m); if (d.y > H - m) ay -= 1.1 * (1 - (H - d.y) / m);
        const l = Math.hypot(ax, ay) || 1, v = run ? Math.max(25, 110 - 106 * d.run) : 45, k = Math.min(1, d_ * 9); d.vx += (ax / l * v - d.vx) * k; d.vy += (ay / l * v - d.vy) * k; if (!ice) d.a = Math.atan2(d.vy, d.vx); }
      if (d.swim != null) { d.swim += d_ * 4.6; const a = (d.base == null ? d.base = d.a : d.base) + Math.sin(d.swim) * 0.75; d.a = a; d.vx = Math.cos(a) * d.s; d.vy = Math.sin(a) * d.s; }
      if (gold && !rev && D < 45) { const f = (ice ? 90 : 230) * dt / D; d.x -= dx * f; d.y -= dy * f; }
      if (d.drift > 0) { const k = d.drift / 0.9; d.x += Math.cos(d.a) * d.dv * 2 * k * dt; d.y += Math.sin(d.a) * d.dv * 2 * k * dt; d.drift -= dt; } else { d.x += d.vx * d_; d.y += d.vy * d_; }
      D = Math.hypot(d.x - p.x, d.y - p.y);
      if (how) { if (D < d.r + reach) { this.kill(d, how, worth); this.bites++; if (rev && this.won < 3) { this.won += 0.3; on.reverse += 0.3; this.full.reverse = Math.max(this.full.reverse, on.reverse); } continue; } }
      if (twin && Math.abs(twin.x - p.x) > 60 && Math.hypot(d.x - twin.x, d.y - twin.y) < d.r + 15) { this.kill(d, 'mirror', 30); continue; }
      if (cut.some(q => Math.abs(q.x - d.x) < 20 && Math.hypot(q.x - d.x, q.y - d.y) < d.r + 11)) { this.kill(d, 'ribbon', 25); continue; }
      if (D < d.r + this.r - 3) { if (!d.miss) hit(d); } else if (!d.near && D < d.r + this.r + 16) { d.near = true; if (!safe) { this.near++; this.add(1); this.ev.push({ k: 'near', x: d.x, y: d.y, a: Math.atan2(d.y - p.y, d.x - p.x) }); } }
    }
    this.darts = this.darts.filter(d => !d.gone && !(d.x < -40 && d.vx <= 0 || d.x > W + 40 && d.vx >= 0 || d.y < -40 && d.vy <= 0 || d.y > H + 40 && d.vy >= 0));

    for (const w of this.walls) {
      if (rev && !ice) { w.gw += W * 2.4 * d_; if (w.gw > W * 2) w.gone = true; }
      w.y += w.v * d_ * (this.wave.breath ? 1.2 : 1); const near = Math.abs(w.y - p.y), shut = x => Math.abs(x - w.gap) > w.gw / 2 - this.r + 3;
      if (how && !rev || giant) { if (near < 13 + (giant ? reach - 8 : 3) && shut(p.x)) this.kill(w, how, 6); } if (twin && Math.abs(twin.x - p.x) > 60 && !w.gone && near < 24 && shut(twin.x)) this.kill(w, 'mirror', 6);
      if (cut.length && !w.gone && cut.some(q => Math.abs(q.y - w.y) < 8 && shut(q.x))) this.kill(w, 'ribbon', 6); if (w.gone) continue;
      if (near < 13 && shut(p.x)) hit(w); if (!w.done && w.y > p.y + 13) { w.done = true; this.add(2); this.ev.push({ k: 'through' }); }
    }
    this.walls = this.walls.filter(w => !w.gone && w.y < H + 20);

    for (const b of this.booms) {
      if (b.gone) continue; b.t += d_; b.y += (b.v || 0) * d_; const D = Math.hypot(b.x - p.x, b.y - p.y) || 1; if (b.done) continue;
      if (how && !rev && T - b.at > 0.35 && D < b.R * 0.5 + reach) { this.kill(b, how, 15); continue; }
      if (twin && Math.abs(twin.x - p.x) > 60 && T - b.at > 0.25 && Math.hypot(b.x - twin.x, b.y - twin.y) < b.R * 0.7) { this.kill(b, 'mirror', 15); continue; }
      if (cut.some(q => q.t > b.at && Math.hypot(q.x - b.x, q.y - b.y) < 24)) { this.kill(b, 'ribbon', 15); continue; } // swipe across its middle
      if (b.t >= b.T) { b.done = true; this.ev.push({ k: 'boom', x: b.x, y: b.y, R: b.R, soft: rev }); if (D < b.R + 4) { if (how && !rev) this.kill(b, how, 15); else hit(b); } }
    }
    this.booms = this.booms.filter(b => !b.gone && b.t < b.T + 0.3);

    const pull = this.mag > 0 ? 190 : 0;
    for (const s of this.stars) { s.t += dt; if (!s.stay && !s.fly) s.y += go; const D = Math.hypot(s.x - p.x, s.y - p.y); if (pull && D < pull && s.t > 0.1) s.fly = 1; if (s.fly) { const v = (s.v = Math.min(900, (s.v || 160) + 1500 * dt)) * dt / (D || 1); s.x += (p.x - s.x) * Math.min(1, v); s.y += (p.y - s.y) * Math.min(1, v); }
      if (D < 26 + (giant ? reach - 10 : 0)) { s.got = true; this.coin(1); this.run = this.t - (this.runT || -9) < 0.7 ? (this.run || 0) + 1 : 1; this.runT = this.t; this.ev.push({ k: 'coin', x: s.x, y: s.y, n: this.run }); if (this.les && this.les.n === 2) this.win(); } }
    this.stars = this.stars.filter(s => !s.got && s.y < H + 30);
    if (!by) return; if (this.demo && !this.shield && !this.bomb) { this.grace = 1; return; }
    if (this.les) { this.grace = 1; this.les.oops = 1.6; this.darts = []; this.ev.push({ k: 'oops', x: p.x, y: p.y }); return; } // in the practice you only learn
    if (this.shield) { this.shield = 0; this.grace = 1.1; this.ev.push({ k: 'saved', x: p.x, y: p.y }); this.blow(p.x, p.y, 110, 'shield', 0); }
    else if (this.bomb) { this.bomb = 0; this.grace = 1.3; this.ev.push({ k: 'blast', x: p.x, y: p.y }); this.blow(p.x, p.y, 1400, 'blast', 5); this.cracks = []; this.quiet = 1.8; if (this.wave.breath) this.wave.T = this.wave.t + this.quiet; this.darts = this.darts.filter(o => o.in ? !o.gone : false); }
    else { this.over = true; this.by = by; this.ev.push({ k: 'over', x: p.x, y: p.y }); }
  }
}
if (typeof module !== 'undefined') module.exports = { clamp, Drift, ORBS, KEYS, FAMS, MODES, PALS, PKEYS, UPS, UPCOST, SOON, formOf, TOOLS, POINTS, GONE, LESSONS };
