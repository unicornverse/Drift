"use strict";
/* MOVES (31 December 2026): the newer dangers, rules only, no drawing (their looks are in foes.js). It lies on top of game.js.
   He said: "i love that when enemy shoot on us it gave best play, also when that bottom part comes, and that bar". So three families, and one surprise:
     they shoot        spit  (stops, breathes in, spits), sow (crosses the road and lets drops fall), the gunner (a boss, he takes turns with the king)
     bars              glide (the gap wanders), doors (they open and close), waltz (two shadows turn round each other), canyon (the road becomes a river between two black banks)
     from below        flood (the black rises and falls back), hand (the snapper: a big shadow with its mouth open, it bites. Its old name in the code is hand, fist)
     the surprise      giant (as wide as the road, and the only way is into its mouth), once a run
   One rule for all: you see it coming, there is always a way, and you can turn it against the others. What a shadow spits breaks other shadows. */
(D => {
  const { Drift, FORMS, OF, HUNTS, LEVELS, TWISTS, NEVER, LOOSE, clamp, room } = D, HALF = Math.PI / 2, wrap = a => a - Math.round(a / 6.283185307) * 6.283185307, soft = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, lerp_ = (a, b, k) => a + (b - a) * k, GAP = 20; /* GAP: how far apart the places are at which a bank is known */
  const NEW = new Set(['spits', 'squad', 'duel', 'cover', 'sower', 'sowers', 'glide', 'doors', 'waltz', 'canyon', 'surge', 'locks', 'ebb', 'grab', 'grabs', 'bait', 'giant']);
  Drift.NEWF = NEW; Object.assign(HUNTS, { spit: 1, sow: 1, heavy: 1 });

  // ---------- figures ----------
  Object.assign(FORMS, {
    /* One that shoots, later two, one after the other. */
    spits(g, h, at) { const n = h > 1.1 ? 2 : 1, s = g.one([-1, 1]); for (let i = 0; i < n; i++) g.spit(g.W / 2 + s * (i ? -1 : 1) * g.W * 0.24, 118 + 34 * i, { more: i * 0.75, rounds: 2 }); return 3.9 + 0.7 * n; },
    /* Three in a row at the upper edge. They fire one after the other, like a drum, and the last one is late: slip to where it has just been loud. */
    squad(g, h, at) { const n = h > 1.8 ? 4 : 3, s = g.one([-1, 1]); for (let i = 0; i < n; i++) g.spit(g.W * (0.5 + s * (i - (n - 1) / 2) * 0.64 / (n - 1)), 112 + 20 * (i % 2), { more: i * room(h, 0.62, 0.4, 2), rounds: 1, shots: 2 }); for (let i = 0; i < 4; i++) at(1.6 + i * 0.3, () => g.gold(g.W * (0.5 + 0.2 * (i % 2 ? 1 : -1)), 260)); return 3.4 + n * 0.4; },
    /* One on each side, always as high as you are. Get out of their line in the last moment, and they hit each other. */
    duel(g, h, at) { const y = clamp(g.p.y - 30, 150, g.H - 130); for (const q of [0, 1]) g.spit(q ? g.W - 30 : 30, y, { flat: 1, x: q ? g.W + 14 : -14, rounds: h > 1.6 ? 3 : 2, shots: 3 }); if (h > 1.4) at(2.2, () => g.fall(g.p.x, g.speed(h))); return 3.7; },
    /* Hunters come, and one shoots at you from behind them: they stand in his way. */
    cover(g, h, at) { g.spit(g.W / 2, 112, { rounds: h > 1.3 ? 3 : 2, shots: 4, more: 0.35 }); const n = clamp(Math.round(1.5 + 0.6 * h), 1, 3); for (let i = 0; i < n; i++) at(0.35 + i * 0.5, () => g.hunt('chase', g.W * (i % 2 ? 0.34 : 0.66), -14)); return 4.6; },
    /* One crosses the road and lets drops fall. Every fourth is a coin. */
    sower(g, h, at) { const s = g.p.x < g.W / 2 ? 1 : 0; g.sow(s, h); if (h > 0.7) at(1.5, () => g.sow(1 - s, h, 150)); return h > 0.7 ? 3.9 : 3.1; },
    /* Two cross each other, from both sides. */
    sowers(g, h, at) { for (const q of [0, 1]) g.sow(q, h - 0.4, 104 + 40 * q); at(1.7, () => g.hunt('chase', g.p.x < g.W / 2 ? g.W + 12 : -12, 120)); if (h > 1.8) at(2.1, () => g.sow(g.one([0, 1]), h - 0.4)); return 3.9; },
    /* Gates whose opening wanders from side to side. */
    glide(g, h, at) { const n = clamp(Math.round(2.6 + 0.8 * h), 3, 5), gw = g.gate(h) + 8, d = clamp(1.65 - 0.28 * h, 1.05, 1.65); let s = g.one([-1, 1]); for (let i = 0; i < n; i++) at(i * d, () => { const A = clamp(44 + 12 * h, 44, 76), w = clamp(1.5 + 0.12 * h, 1.4, 1.9), a = gw / 2 + 12 + A, x = clamp(g.gateAt(g.p.x + g.rnd(-70, 70), gw), a, g.W - a), W_ = g.walls[g.walls.length - 1]; W_.gap = x; W_.slide = { m: x, A, w: w * s, t: 0 }; s = -s; g.pathGold(x); for (const c of g.stars.slice(-3)) c.gate = W_; }); return n * d + 0.6; },
    /* Gates of two halves that open and close, slow and even. They are open when they come to where you are. */
    doors(g, h, at) { const n = clamp(Math.round(2.6 + 0.8 * h), 3, 5), d = clamp(1.6 - 0.26 * h, 1.05, 1.6), T = 2.1, wide = clamp(210 - 16 * h, 160, 210); for (let i = 0; i < n; i++) at(i * d, () => { g.gateAt(g.p.x + g.rnd(-90, 90), wide); const w = g.walls[g.walls.length - 1], when = (g.p.y + 14) / g.wallV; w.door = { T, t: ((0.3 * T - when) % T + T) % T, wide }; w.gw = g.ajar(w.door); for (let j = 0; j < 3; j++) g.stars.push({ x: w.gap, y: -14 + (1 - j) * 30, t: 0, row: -1 }); }); return n * d + 0.7; },
    /* Two shadows that hold each other and turn round, slowly. Pass on the side that opens. */
    waltz(g, h, at) { const n = clamp(Math.round(2.2 + 0.7 * h), 2, 4), d = clamp(1.75 - 0.22 * h, 1.2, 1.75); let s = g.one([-1, 1]); for (let i = 0; i < n; i++) at(i * d, () => { const L = clamp(92 + 8 * h, 92, 116), x = clamp(g.W / 2 + s * g.rnd(18, 62), L * 0.72, g.W - L * 0.72); g.dancer(x, L, s * clamp(0.85 + 0.16 * h, 0.8, 1.35)); s = -s; for (let j = 0; j < 3; j++) g.stars.push({ x: clamp(x + s * (L + 24), 20, g.W - 20), y: -L - 14 - (j - 1) * 28, t: 0, row: -1 }); }); if (h > 0.6) at(d * 0.6, () => g.hunt('chase', g.p.x < g.W / 2 ? g.W + 12 : -12, 90)); return n * d + 1.4; },
    /* Both banks close in, and the road is a river. The coins lie on the inside of the bends. A hunter comes behind you: he cannot take the bends. */
    canyon(g, h, at) {
      if (g.river) return 0.5; const { W } = g, n = Math.round(52 + 6 * clamp(h, 0, 3)), wide = clamp(182 - 14 * h, 140, 182), A = clamp(52 + 11 * h, 48, 84), s = g.one([-1, 1]), L = [], R = [], x0 = clamp(g.p.x, W * 0.36, W * 0.64), stars = [];
      for (let i = 0; i < n; i++) { const k = soft((i - 2) / 12) * soft((n - 3 - i) / 9), u = (i - 9) / 19, c = clamp(lerp_(x0, W / 2, soft(i / 30)) + s * A * Math.sin(u * 3.1416) * soft((i - 6) / 9), wide / 2 + 14, W - wide / 2 - 14), w = lerp_(W * 1.7, wide, k); L.push(c - w / 2); R.push(c + w / 2); const v = Math.sin(u * 3.1416) * s; if (i > 13 && i < n - 9 && Math.abs(v) > 0.72 && i % 2 === 0) stars.push([c - Math.sign(v) * (wide / 2 - 26), i]); }
      g.river = { L, R, l: L.map(() => 0), r: R.map(() => 0), n, y: -16, t: 0 }; for (const [x, i] of stars) g.stars.push({ x, y: -16 - i * GAP, t: 0, row: -1, bank: 1 }); const T = n * GAP / Math.max(150, g.road); g.hush = Math.max(g.hush, T + 1.4); g.huntT = Math.max(g.huntT, T + 2); g.toolT = Math.max(g.toolT, T + 3); g.starT = Math.max(g.starT, T + 1.5);
      g.ev.push({ k: 'river' }); for (let i = 0; i < (h > 0.9 ? 2 : 1); i++) at(1.7 + i * 1.5, () => { if (g.p.y < g.H - 210) g.hunt('chase', clamp(g.p.x + (i ? 50 : -50), 20, g.W - 20), g.H + 12, { s: 118 * g.size, w: 0.85, hD: 3.2 }); }); return T + 1.3; },
    /* The black below you rises, waits, falls back. */
    surge(g, h, at) { g.swell(h); at(0.7, () => { const v = g.speed(h) * 0.9, x = clamp(g.p.x, 70, g.W - 70), w = room(h, 86, 58, 2); for (let i = 0; i < 3; i++) for (const q of [-1, 1]) at(i * 0.42, () => g.fall(x + q * (w * 0.8 + i * 14), v)); }); return 3.7; },
    /* It rises, and a gate comes from above: go up through it. */
    locks(g, h, at) { const n = h > 1.2 ? 2 : 1, gw = g.gate(h) + 26; for (let i = 0; i < n; i++) at(i * 3.1, () => { g.swell(h); at(0.15, () => { const x = g.gateAt(g.p.x + g.rnd(-100, 100), gw); g.pathGold(x); }); at(1.75, () => { g.gateAt(g.p.x + g.rnd(-90, 90), gw); }); }); return n * 3.1 + 1; },
    /* It falls back and leaves coins on the ground. Then it comes again. A hunter follows you: let it swallow him. */
    ebb(g, h, at) { g.swell(h, 6); at(0.5, () => g.hunt('chase', g.p.x < g.W / 2 ? g.W - 40 : 40, -14)); if (h > 0.8) at(1.3, () => g.hunt('chase', g.p.x < g.W / 2 ? 40 : g.W - 40, -14)); at(3, () => g.swell(h, 4)); return 5.6; },
    grab(g, h, at) { g.reach_(h); if (h > 0.8) at(1.9, () => { for (const q of [-1, 1]) g.fall(g.p.x + q * room(h, 70, 40), g.speed(h)); }); return 3.2; },
    /* Twice, the second time where you fled to. */
    grabs(g, h, at) { g.reach_(h); at(4, () => g.reach_(h)); return 6.7; },
    /* Coins in its open mouth, and a hunter: take them, slip out, and it closes on him. */
    bait(g, h, at) { g.reach_(h, 1); at(room(h, 0.75, 0.1, 1), () => g.hunt('chase', g.p.x < g.W / 2 ? g.W + 12 : -12, clamp(g.p.y - 220, 90, 400))); return 3.4; },
    /* THE SURPRISE. As wide as the road, asleep, its mouth open and full of coins. There is no way round it: in, and out again on the other side. */
    giant(g, h, at) {
      if (g.river) return 0.5; const { W } = g, m = clamp(g.p.x, W * 0.4, W * 0.6), mw = 156, L = [], R = [], n = 60, side = 26; for (let i = 0; i < n; i++) { let l, r; const round = u => Math.sqrt(1 - (1 - u) * (1 - u));
        if (i < 9) { const u = round(clamp(i / 9, 0, 1)); l = lerp_(-24, m - mw / 2, u); r = lerp_(W + 24, m + mw / 2, u); } else if (i < 50) { const u = soft((i - 12) / 7) * soft((48 - i) / 8); l = lerp_(lerp_(m, W / 2, soft((i - 30) / 15)) - mw / 2, side, u); r = lerp_(lerp_(m, W / 2, soft((i - 30) / 15)) + mw / 2, W - side, u); } else { const u = round(clamp((n - 1 - i) / 8, 0, 1)); l = lerp_(-24, W / 2 - mw / 2, u); r = lerp_(W + 24, W / 2 + mw / 2, u); } L.push(l); R.push(r); }
      g.river = { L, R, l: L.map(() => 0), r: R.map(() => 0), n, y: -210, t: 0, giant: 1, /* first its name, then the giant */ m, mw, wide: 0.42, inn: 0 }; for (let i = 0; i < 4; i++) g.stars.push({ x: m, y: -160 - i * 34, t: 0, row: -1, bank: 1 }); for (let i = 17; i < 44; i++) { const a = i * 0.42; for (const q of i % 3 ? [] : [-1, 0, 1]) g.stars.push({ x: W / 2 + q * W * 0.24 + 18 * Math.sin(a), y: -210 - i * GAP + (q ? 0 : 30), t: 0, row: -1, bank: 1 }); }
      const T = n * GAP / Math.max(150, g.road) + (g.H * 0.6 + 190) / Math.max(150, g.road); g.hush = T + 1.5; g.huntT = Math.max(g.huntT, T + 3); g.toolT = Math.max(g.toolT, T + 3); g.starT = Math.max(g.starT, T + 1); g.ev.push({ k: 'giant', x: m, y: 0 }); return T + 0.4; },
  });
  OF.walls.push('glide', 'doors', 'waltz', 'canyon'); Object.assign(OF, { spit: ['spits', 'duel', 'cover', 'squad'], sow: ['sower', 'sowers'], flood: ['surge', 'locks', 'ebb'], hand: ['grab', 'bait', 'grabs'], giant: ['giant'] }); Object.assign(LOOSE, { spit: 3, sow: 3 });
  /* What is never fair together: the flood, the hand and the giant want the road for themselves. */
  for (const a of ['flood', 'hand']) for (const b of Object.keys(OF)) if (b !== a) NEVER.push([a, b]); for (const [a, L] of [['spit', 'walls ring maw pack cross fan sow'], ['sow', 'walls ring maw cross sides pack fan']]) for (const b of L.split(' ')) NEVER.push([a, b]);
  /* Four new chapters, and in the old ones some of the new figures. */
  LEVELS.push(
    { name: 'Shooters', say: 'They shoot. Step aside', waves: ['spit', 'spit+chase', 'spit+rain'], plan: [['spits', 'duel', 'squad'], ['cover', 'duel', 'cover'], ['duel', 'vee|cup', 'squad', 'spits']] },
    { name: 'Open and shut', say: 'The gap moves', waves: ['walls', 'walls+chase', 'walls'], plan: [['glide', 'doors'], ['waltz', 'glide|doors'], ['doors|waltz', 'canyon']] },
    { name: 'The flood', say: 'Stay up high', waves: ['flood', 'sow+chase', 'flood'], plan: [['surge', 'locks'], ['sower', 'scissors', 'sowers'], ['locks', 'ebb', 'locks']] },
    { name: 'The snapper', say: 'Out before it bites', waves: ['hand', 'spit+rain', 'hand'], plan: [['grab', 'bait', 'grab'], ['duel|spits', 'vee|sower', 'duel|squad'], ['bait', 'grabs', 'grab']] });
  const put = (i, w, plan) => LEVELS[i].plan[w] = plan; put(0, 0, ['snake|cup', 'vee|sower', 'cup|stairs']); put(0, 1, ['slalom|glide', 'pipe|slalom|doors|canyon']); put(1, 1, ['pipe|waltz|canyon', 'slalom|glide']); put(4, 2, ['cup|stairs', 'circle', 'braid|sower', 'jaws']); put(7, 1, ['fans|squad', 'scissors', 'corners', 'fans|duel']);
  TWISTS.push({ name: 'Firing line', say: 'They hit each other', waves: ['spit+rain', 'walls', 'spit+chase'] }, { name: 'High water', say: 'Up, and through', waves: ['flood', 'sow+chase', 'flood'] }, { name: 'Dance floor', say: 'Everything turns', gold: 1, waves: ['walls+chase', 'spit', 'walls'] });

  // ---------- rules ----------
  Object.assign(Drift.prototype, {
    /* The eight chapters of a run, out of twelve. Somebody who is not new meets a new one early, and never two of the same family one after the other. */
    shuffle_() {
      const mix = a => a.slice().sort(() => Math.random() - 0.5); if (this.novice) { this.order = this.nth === 2 ? [2, 0, 1, 8, 3, 9, 4, 10, 6, 11, 5, 7] : [1, 0, 2, 8, 3, 9, 4, 10, 6, 11, 5, 7]; return; }
      const easy = mix([0, 1, 2, 3]), wild = mix([4, 5, 6, 7]), fresh = mix([8, 9]), deep = mix([10, 11]), first = Math.random() < 0.4 ? fresh[0] : easy[0], two = first === fresh[0] ? [easy[0], this.one([deep[0], wild[0]])] : mix([this.one([fresh[0], fresh[0], deep[0]]), this.one([easy[1], wild[0]])]), head = [first, ...two];
      const rest = mix([...easy, ...wild, ...fresh, ...deep].filter(k => !head.includes(k))), i = rest.findIndex(k => k > 7); /* the fourth is new as well */ rest.unshift(...rest.splice(i, 1)); this.order = [...head, ...rest].slice(0, 8);
      for (let j = 1; j < 8; j++) if (this.order[j] + this.order[j - 1] === 15 && this.order.includes(10) && j < 7) { const q = this.order[j]; this.order[j] = this.order[j + 1]; this.order[j + 1] = q; } /* the deep and the flood */ },
    /* Which figures may stand in this wave: a new player meets the old ones first. */
    allowed(f) { const L = f.split('|'), old = L.filter(q => !NEW.has(q)); return this.novice && this.lvl < 4 && old.length ? old : L; },
    /* ---- they shoot ---- */
    /* One that shoots. x_, y_: where it stops. flat: it stands at a side, always as high as you, and fires across. rounds: how often. more: how much later than the others. */
    spit(x_, y_, o = {}) { const { W, p } = this, h = this.heat, x = o.x === undefined ? clamp(x_ + (x_ < W / 2 ? -50 : 50), 20, W - 20) : o.x; return this.dart(x, o.flat ? y_ : -16, o.flat ? (x < W / 2 ? 0 : Math.PI) : HALF, 130, 13, { kind: 'spit', h: 'come', hT: 0, hD: clamp(1.02 - 0.09 * h, 0.72, 1.1) * (this.novice ? 1.12 : 1), id: ++this.ids, tx: x_, ty: y_, shots: 3, rounds: 1, more: 0, w: 5, kick: 0, load: 0, ...o, x: x }); },
    /* What it spits. */
    seed(d, a, v, more) { const q = this.dart(d.x + Math.cos(a) * d.r, d.y + Math.sin(a) * d.r, a, v, 6, { kind: 'seed', in: true, from: d.src || d, born: this.t, ...more }); this.ev.push({ k: 'seed', x: q.x, y: q.y, a, big: q.kind === 'heavy' }); return q; },
    fire() { return clamp(275 + 50 * this.heat, 260, 420) * this.size; },
    spitter(d, d_, p) {
      const go = (x, y, w, most) => { const k = Math.min(1, d_ * w), vx = clamp((x - d.x) * 3.4, -most, most), vy = clamp((y - d.y) * 3.4, -most, most); d.vx += (vx - d.vx) * k; d.vy += (vy - d.vy) * k; }, to = Math.atan2(p.y - d.y, p.x - d.x), face = w => { d.a += clamp(wrap(to - d.a), -w * d_, w * d_); }, yy = () => clamp(p.y, 90, this.H - 40); d.kick = Math.max(0, d.kick - d_ * 6);
      if (d.h === 'come') { d.load = Math.max(0, d.load - d_ * 3); go(d.tx, d.flat ? yy() : d.ty, 7, 290); if (!d.flat) face(4); if (d.in && d.hT > 0.3 && Math.abs(d.x - d.tx) < 9) { d.h = 'aim'; d.hT = -d.more; d.more = 0; } }
      else if (d.h === 'aim') { const set = d.hT > d.hD - 0.24; if (d.hT >= 0 && !d.said) { d.said = 1; this.ev.push({ k: 'breathe', x: d.x, y: d.y, id: d.id }); } d.load = clamp(d.hT / (d.hD - 0.1), 0, 1); go(d.tx, d.flat ? (set ? d.y : yy()) : d.ty, 8, d.flat ? 175 : 60); if (!d.flat && !set) face(5); d.set = set; if (d.hT >= d.hD) { d.h = 'fire'; d.hT = 0; d.n = d.shots; d.next = 0; } }
      else if (d.h === 'fire') { go(d.tx - (d.flat ? Math.cos(d.a) * 8 : 0), d.y, 10, 60); d.next -= d_; if (d.next <= 0 && d.n > 0) { d.n--; d.next = 0.135; d.kick = 1; this.seed(d, d.a, this.fire(), { shot_: 1 }); d.load = 0.3 * d.n; } if (!d.n && d.hT > (d.flat ? 1.2 : 0.55)) { /* at the side it looks after its drops, and that is when the other one hits it */  d.said = d.set = 0; d.hT = 0; d.near = false; if (--d.rounds > 0) { d.h = 'come'; if (!d.flat) d.tx = clamp(p.x + this.one([-1, 1]) * this.rnd(30, 120), 40, this.W - 40); d.more = 0.15; } else d.h = 'off'; } }
      else { d.load = 0; const k = Math.min(1, d_ * 3); d.vx += ((d.flat ? -Math.cos(d.a) * 260 : 0) - d.vx) * k; d.vy += ((d.flat ? 0 : -260) - d.vy) * k; } },
    /* One that crosses the road, up there, and lets drops fall in an even beat. */
    sow(q, h = this.heat, y = 116) { const v = clamp(128 + 22 * h, 120, 205) * this.size, beat = clamp(0.5 - 0.055 * h, 0.33, 0.52); return this.dart(q ? this.W + 16 : -16, y, q ? Math.PI : 0, v, 12, { kind: 'sow', h: 'hunt', hT: 0, id: ++this.ids, y0: y, beat, next: 0.35, n: this.fresh_ ? 1 : 0, load: 0, kick: 0, w: 1 }); },
    sower(d, d_) {
      d.vx = Math.cos(d.a) * d.s; d.vy = (d.y0 + 11 * Math.sin(d.hT * 5) - d.y) * 6; d.kick = Math.max(0, d.kick - d_ * 5); d.next -= d_; d.load = clamp(1 - d.next / 0.22, 0, 1); if (d.next > 0 || !d.in || d.x < 14 || d.x > this.W - 14) return; d.next += d.beat; d.kick = 1; d.load = 0; const v = clamp(188 + 44 * this.heat, 180, 330) * this.size;
      if (++d.n % 4 === 0) { this.stars.push({ x: d.x, y: d.y + 14, t: 0, row: -1, ride: v }); this.ev.push({ k: 'seed', x: d.x, y: d.y, a: HALF, coin: 1 }); } else this.seed({ x: d.x, y: d.y, r: 12, src: d }, HALF, v); },
    /* The slow heavy ball. It follows you, and it breaks the first shadow it meets, also the one who spat it. */
    heavy(d, d_, p) { d.a += clamp(wrap(Math.atan2(p.y - d.y, p.x - d.x) - d.a), -d.w * d_, d.w * d_); d.vx = Math.cos(d.a) * d.s; d.vy = Math.sin(d.a) * d.s; if (d.hT > d.hD) { d.h = 'tired'; d.hT = 0; this.ev.push({ k: 'tired', x: d.x, y: d.y, id: d.id }); } },
    /* THE GUNNER. He stays up there. A fan with holes, a burst, and again and again the heavy ball: lead it round, up, and into him. Three times, and he is beaten. */
    gunner(d, d_, p) {
      const { W, H } = this, set = d.next < 0.22; d.hurt = Math.max(0, d.hurt - d_); d.kick = Math.max(0, d.kick - d_ * 4); const y = H * 0.2 + 14 * Math.sin(d.hT * 1.3), x = W / 2 + W * 0.24 * Math.sin(d.hT * 0.62), k = Math.min(1, d_ * 4), to = Math.atan2(p.y - d.y, p.x - d.x), v = d.hurt > 0 ? [Math.cos(to) * -120, -90] : [clamp((x - d.x) * 1.8, -90, 90), clamp((y - d.y) * 2, -90, d.hT < 2.6 ? 190 : 60)]; d.vx += (v[0] - d.vx) * k; d.vy += (v[1] - d.vy) * k;
      if (d.hT < 2) return; if (d.n > 0) { d.next -= d_; if (d.next <= 0) { d.n--; d.next = 0.13; d.kick = 1; this.seed(d, d.aim + (d.n - 1.5) * 0.07, this.fire()); } if (!d.n) { d.next = clamp(1.5 - 0.1 * this.heat, 1, 1.6); d.what = d.after; } d.load = 0.4; return; }
      const ball = this.darts.some(q => q.kind === 'heavy' && !q.gone && q.h !== 'tired'); if (ball || d.hurt > 0) { d.next = Math.max(d.next, 1.35); d.load = Math.max(0, d.load - d_ * 2); return; } /* he watches his ball, and so can you */ if (d.next > 0.5 && Math.hypot(p.x - d.x, p.y - d.y) < 190) d.next = Math.max(d.next, 0.9); d.next -= d_; d.load = clamp(1 - d.next / 0.95, 0, 1); if (!set) d.aim = to; if (d.next > 0) return; d.kick = 1; d.load = 0;
      if (d.what === 'ball') { this.seed(d, d.aim, (188 + 14 * clamp(this.heat, 0, 4)) * this.size, { kind: 'heavy', r: 16, h: 'hunt', hT: 0, hD: 4.9, id: ++this.ids, w: 1.75 }); d.next = 1.3; d.twice = !d.twice; if (d.twice) d.what = this.one(['fan', 'burst']); else d.what = 'ball'; }
      else if (d.what === 'fan') { const n = this.heat > 1.8 ? 7 : 5; for (let i = 0; i < n; i++) this.seed(d, d.aim + (i - (n - 1) / 2) * 0.25, this.fire() * 0.86); d.what = 'ball'; d.next = 1.55; } else { d.n = 4; d.after = 'ball'; d.next = 0; } },
    /* Drops break what they meet. It is yours if you made them miss you, or if it happens close to you. */
    seeds() {
      for (const q of this.darts) { if (q.kind !== 'seed' || q.gone || q.stun > 0) continue; const age = this.t - q.born; { const x = q.x - this.p.x, y = q.y - this.p.y; if (Math.hypot(x, y) < 95 || q.shot_ && x * q.vx + y * q.vy > 0) q.miss_ = 1; } /* it flew past you */ if (!q.miss_) continue;
        for (const o of this.darts) { if (o === q || o.gone || !o.in || o.seg || o.spin || o.stuck || o.kind === 'seed' || o.food || o === q.from && age < 0.5) continue; if (Math.hypot(o.x - q.x, o.y - q.y) > o.r + q.r + 5) continue; if (o.kind === 'king') { if (!o.boss) this.smack(o, 'crash'); q.gone = true; break; } this.wreck((o.x + q.x) / 2, (o.y + q.y) / 2, q.a, q, o); break; } } },
    /* ---- bars ---- */
    ajar(q) { const u = (q.t % q.T) / q.T, k = u < 0.56 ? 1 : u < 0.70 ? 1 - soft((u - 0.56) / 0.14) : u < 0.84 ? 0 : soft((u - 0.84) / 0.16); q.k = k; return lerp_(26, q.wide, k); },
    gates(d_) { if (this.wave.rest) return; for (const w of this.walls) { if (w.slide) { const q = w.slide; q.t += d_; w.gap = q.m + q.A * Math.sin(q.t * q.w); for (const c of this.stars) if (c.gate === w && !c.fly) c.x = w.gap; } else if (w.door) { const q = w.door, was = q.k; q.t += d_; w.gw = this.ajar(q); if (was > 0.05 && q.k <= 0.05 && w.y > 0 && w.y < this.H) this.ev.push({ k: 'shut', x: w.gap, y: w.y }); } } },
    /* Two shadows, tail in tail, 2 L from head to head. They are made of darts, so everything that breaks a shadow breaks them; one piece gone, and both are gone. */
    dancer(x, L, w) { const n = 2 * Math.ceil(L / 23) + 1, S = { x, y: -L - 14, L, w, a: this.rnd(0, 3.14), t: 0, D: [], id: ++this.ids }; for (let i = 0; i < n; i++) S.D.push(this.dart(x, S.y, 0, 100, i % (n - 1) ? 8.5 : 11, { kind: 'bar', spar: S, in: true, near: true, u: i / (n - 1) * 2 - 1 })); this.dancers.push(S); this.turnAt(S, 0); return S; },
    turnAt(S, go) { const c = Math.cos(S.a), s = Math.sin(S.a), w = S.w; for (const d of S.D) { const R = d.u * S.L; d.x = S.x + c * R; d.y = S.y + s * R; d.vx = -s * R * w; d.vy = c * R * w + go; d.a = Math.atan2(d.vy, d.vx); } },
    dancing(d_, go) {
      for (const S of this.dancers) { const lost = S.D.find(d => d.gone), free = S.D.some(d => d.stun > 0 || d.gold > 0 || d.stuck || d.lick || d.spin || d.pull > 0 || d.blown > 0 || d.swept) || this.wave.rest;
        if (lost || free) { S.gone = true; let n = 0; for (const d of S.D) { d.spar = null; d.kind = undefined; if (lost) { if (!d.gone && n++ % 2) this.pop(d.x, d.y, 5, 'shield', d); d.gone = true; } else { d.s = 130; d.a = Math.atan2(d.y - S.y, d.x - S.x); if (!d.swept) { d.vx = Math.cos(d.a) * 110; d.vy = Math.sin(d.a) * 110 + 60; } } } continue; }
        S.t += d_; S.y += go; S.a += S.w * d_; this.turnAt(S, d_ > 0 ? go / d_ : 0); if (S.y > this.H + S.L + 40) { S.gone = true; for (const d of S.D) d.gone = true; } }
      this.dancers = this.dancers.filter(S => !S.gone); },
    /* ---- the river: two banks, known every GAP points. Also the giant is made of it ---- */
    /* Where the road is open at the height y. null: no bank there. */
    banks(y) { const Q = this.river; if (!Q) return null; const u = (Q.y - y) / GAP; if (u < 0 || u > Q.n - 1.001) return null; const i = Math.floor(u), f = u - i, l = lerp_(Q.L[i] + Q.l[i], Q.L[i + 1] + Q.l[i + 1], f), r = lerp_(Q.R[i] + Q.r[i], Q.R[i + 1] + Q.r[i + 1], f); if (!Q.giant || u > 14) return [l, r]; const k = lerp_(Q.wide, 1, soft((u - 9) / 5)), m = (l + r) / 2; /* its mouth */ return u < 9 ? [Math.min(l, l + (Q.m - l) * (1 - k) * soft(u / 6)), Math.max(r, r + (Q.m - r) * (1 - k) * soft(u / 6))].map((v, j) => j ? Math.min(v, r) : Math.max(v, l)) : [m - (m - l) * k, m + (r - m) * k]; },
    flowBanks(dt, d_, go, hit) {
      const Q = this.river, { p, W, H } = this; if (!Q) return; Q.t += d_; Q.y += go; if (Q.giant) { const open = Q.inn && (Q.y - p.y) / GAP > 17 ? 0.05 : lerp_(0.42, 1, soft((Q.y - 60) / 230)); Q.wide += (open - Q.wide) * Math.min(1, dt * 7); if (Q.inn && !Q.shut && Q.wide < 0.2) { Q.shut = 1; this.ev.push({ k: 'shut', x: Q.m, y: Q.y - 160 }); } } /* its mouth closes behind you */ if (Q.y - Q.n * GAP > H + 60) { this.river = null; return; } const calm = this.act > 0 || this.safe || this.grace > 0 || this.wave.rest;
      for (let i = 0; i < Q.n; i++) { const y = Q.y - i * GAP, near = calm ? clamp(1.25 - Math.abs(y - p.y) / 80, 0, 1) : 0, a = Math.min(0, p.x - 44 - Q.L[i]) * near, b = Math.max(0, p.x + 44 - Q.R[i]) * near, k = Math.min(1, dt * (near ? 26 : 5)); if (a || Q.l[i]) Q.l[i] += (a - Q.l[i]) * k; if (b || Q.r[i]) Q.r[i] += (b - Q.r[i]) * k; } /* while nothing can hurt you, the banks give way to you */
      if (!calm) for (const o of [-6, 0, 6]) { const B = this.banks(p.y + o); if (B && (p.x - this.r + 4 < B[0] || p.x + this.r - 4 > B[1])) { const left = p.x - B[0] < B[1] - p.x; hit({ kind: Q.giant ? 'giant' : 'bank', x: left ? B[0] - 6 : B[1] + 6, y: p.y, a: left ? 0 : Math.PI, r: 12 }); break; } }
      for (const d of this.darts) { if (d.gone || !d.in || d.food || d.kind === 'king' || d.seg || d.spar) continue; const B = this.banks(d.y); if (!B) continue; const deep = Math.max(B[0] - d.x, d.x - B[1]) + d.r * 0.5; if (deep < 0) continue; if (HUNTS[d.kind] && d.h !== 'tired' && this.yours(d.x, d.y, d)) this.wreck(d.x, d.y, d.a, d); else if (deep > d.r) d.gone = true; }
      for (const s of this.stars) if (!s.bank && !s.fly && !s.got) { const B = this.banks(s.y); if (B && (s.x < B[0] + 8 || s.x > B[1] - 8)) s.got = 1; }
      if (Q.giant) { const u = (Q.y - p.y) / GAP; if (!Q.inn && u > 11) { Q.inn = 1; this.ev.push({ k: 'gulped', x: p.x, y: p.y }); } if (Q.inn === 1 && u > 51) { Q.inn = 2; this.did.giant = 1; this.warm(0.3); this.add(60); this.fountain(p.x, p.y + 26, 12); this.ev.push({ k: 'burp', x: p.x, y: p.y + 30 }); } } },
    /* ---- from below ---- */
    /* The flood: the great shadow without arms. swell(): it gathers, rises, waits, falls back. gold: coins it leaves behind. */
    swell(h, gold = 3) { const m = this.maw; if (!m || !m.flood || m.h === 'sink') return; m.surge = { t: 0, T: clamp(1.15 - 0.08 * h, 0.9, 1.2), top: this.H * clamp(0.6 - 0.035 * h, 0.5, 0.62), stay: clamp(0.8 + 0.1 * h, 0.8, 1.1), gold, on: 0 }; this.ev.push({ k: 'arm', x: this.W / 2, y: m.y }); },
    floodStep(m, dt, d_) {
      const { H, W, p } = this, low = H * 0.885, q = m.surge; m.rise = 0; if (m.hurt > this.t) m.surge = null; if (!q || m.hurt > this.t) { m.y += clamp(low - m.y, -190 * d_, 260 * d_); if (m.y < H * 0.93) m.h = 'stay'; return; }
      q.t += d_; const u = q.t - q.T; m.gather = clamp(q.t / q.T, 0, 1); if (u < 0) { m.y += (low + 10 * m.gather - m.y) * Math.min(1, d_ * 5); return; }
      if (!q.on) { q.on = 1; this.ev.push({ k: 'armUp', x: W / 2, y: m.y, up: 200, wide: 1 }); } const up = 0.5; if (u < up + q.stay) { const y = lerp_(low + 10, q.top, soft(u / up)); m.rise = u < up ? 1 : 0; m.y = Math.min(m.y, y); if (u > up) m.y = q.top + 5 * Math.sin(u * 5);
        for (const d of this.darts) if (!d.gone && d.in && HUNTS[d.kind] && d.kind !== 'king' && d.h !== 'tired' && !d.spin && d.y > m.y + 2 && Math.hypot(d.x - p.x, d.y - p.y) < 300) this.wreck(d.x, m.y, HALF, d); }
      else { if (q.on < 2) { q.on = 2; const x = clamp(p.x, 70, W - 70); for (let i = 0; i < q.gold; i++) this.stars.push({ x: x + (i - (q.gold - 1) / 2) * 34, y: m.y - 14, t: 0, row: -1, hop: 0.3, vx: 0, vy: -90 }); } m.gather = 0; m.y += 330 * d_; if (m.y >= low) { m.y = low; m.surge = null; } } },
    /* The snapper: it comes up under you with its mouth open, opens it a little more, trembles, and bites. The way out is up. gold: coins lie in it. (It was a hand until 5.10, he hated how it looked.) */
    reach_(h, gold = 0) { const { p, W, H } = this; if (this.fist) return; const y = clamp(p.y + 118, Math.max(420, H * 0.58), H - 60); this.fist = { x: clamp(p.x, 96, W - 96), y, t: 0, up: 0, shut: 0, warn: 0.6, T: clamp(1.85 - 0.1 * h, 1.55, 1.9), h: 'rise', gold }; this.ev.push({ k: 'arm', x: this.fist.x, y: H }); },
    /* A ball (x, by, R), and its mouth is a round hole (x, my, r) in its top. It bites: the hole gets small and closes. k 0 open, 1 shut, late: just before it bites. Rules, bots and picture use the same. */
    jaws() { const q = this.fist; if (q.at === q.t + q.up) return q.J; q.at = q.t + q.up; const Y = q.y + (1 - q.up) * (this.H - q.y + 250), k = q.shut, late = q.h === 'hold' ? soft((q.t - q.T + 0.36) / 0.3) * (1 - k) : 0, R = 116, by = Y - 44 + 6 * late, r = (72 + 7 * late + 1.5 * late * Math.sin(q.t * 54)) * (1 - k); return q.J = { x: q.x, Y, R, by, r, my: lerp_(Y - 142, by - R - 4, k), k, late }; },
    /* How far a place is from its black (minus: inside). */
    biteAt(x, y) { const { x: X, R, by, r, my } = this.jaws(), a = Math.hypot(x - X, y - by) - R, b = Math.max(0, r - 7) - Math.hypot(x - X, y - my); return Math.max(y > by ? Math.abs(x - X) - R * (1 + 0.5 * Math.pow(clamp((y - by) / (this.H + 90 - by), 0, 1), 1.55)) : a, b); },
    fistStep(dt, d_, hit) {
      const q = this.fist, { p, H, W } = this; if (!q) return; q.t += d_; const calm = this.act > 0 || this.safe; if (this.wave.rest && q.h !== 'sink') q.h = 'sink'; if (q.h === 'sink') { for (const s of this.stars) if (s.palm) { s.palm = 0; s.ride = undefined; if (s.y > H) s.got = 1; } q.up -= d_ * 1.6; if (q.up <= -0.1) this.fist = null; return; }
      const t = q.t - q.warn; if (t < 0) { q.x += clamp(clamp(p.x, 96, W - 96) - q.x, -220 * d_, 220 * d_); return; } if (q.h === 'rise') { if (!q.said) { q.said = 1; this.ev.push({ k: 'handUp', x: q.x, y: H }); if (q.gold) for (let i = 0; i < 6; i++) this.stars.push({ x: q.x + (i % 2 ? 12 : -12), y: H + 40 + i * 16, t: 0, row: -1, palm: 1, u: i }); } q.up = 1 - Math.pow(1 - clamp(t / 1, 0, 1), 1.5); /* slowly: whoever stands at the edge of the road must still get away */ if (t > 1) { q.h = 'hold'; q.up = 1; } }
      for (const s of this.stars) if (s.palm && !s.fly) { s.x = q.x + (s.u % 2 ? 13 : -13); s.y = q.y + (1 - q.up) * (H - q.y + 250) - 108 - Math.floor(s.u / 2) * 24; s.ride = 0; }
      if (q.h === 'hold' && t > q.T) { q.h = 'shut'; q.t0 = q.t; }
      if (q.h === 'shut') { const u = q.t - q.t0; q.shut = Math.pow(clamp(u / 0.13, 0, 1), 1.6); if (q.shut > 0.6) for (const s of this.stars) if (s.palm && !s.fly) s.got = 1; if (q.shut >= 1 && !q.bit) { q.bit = 1; this.ev.push({ k: 'handShut', x: q.x, y: q.y - 160 }); } if (u > 0.09) for (const d of this.darts) if (!d.gone && d.in && !d.spin && d.kind !== 'king' && !d.seg && Math.hypot(d.x - q.x, d.y - q.y + 80) < 96) { if (HUNTS[d.kind]) this.wreck(d.x, d.y, HALF, d); else d.gone = true; } if (u > 0.95) { q.h = 'sink'; return; } }
      /* does it touch you? */
      const Y = this.jaws().Y, near = this.biteAt(p.x, p.y);
      if (near < this.r - 3) { if (calm) { q.h = 'sink'; for (let i = 0; i < 3; i++) this.pop(q.x + (i - 1) * 40, Y - 60, 8, 'shield'); } else if (this.grace <= 0) hit({ kind: 'hand', x: p.x, y: p.y + 14, a: -HALF, r: 12 }); } },
    /* One moment of all of it. */
    moreStep(dt, d_, go, hit) { if (d_ > 0) this.seeds(); this.gates(d_); if (this.dancers.length) this.dancing(d_, go); this.flowBanks(dt, d_, go, hit); this.fistStep(dt, d_, hit); },
  });
})(typeof module === 'undefined' ? { Drift, FORMS, OF, HUNTS, LEVELS, TWISTS, NEVER, LOOSE, clamp, room } : require('./game.js'));
