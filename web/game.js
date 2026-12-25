"use strict";
/* Drift, the rules. Danger comes in waves, each with one clear character, then a breath in which two orbs are offered.
   Taking an orb starts its universe and calls in the next wave, so the new rule is played at once. No drawing here. */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
/* d: seconds (0 = instant). need: orbs taken in your life before it joins the game. safe: danger cannot hurt you while it lasts. */
const ORBS = {
  slow: { name: 'Slow', say: 'Time bends for you', d: 6.5, need: 0 },
  gold: { name: 'Gold', say: 'Everything is a coin. Eat it!', d: 6, need: 0, safe: 1 },
  blast: { name: 'Blast', say: 'All gone', d: 0, need: 0 },
  giant: { name: 'Giant', say: 'Crush everything', d: 6, need: 4, safe: 1 },
  ice: { name: 'Ice', say: 'Break one, break them all', d: 6, need: 9, safe: 1 },
  reverse: { name: 'Reverse', say: 'Now they run from you', d: 6.5, need: 14, safe: 1 },
  shield: { name: 'Shield', say: 'Takes one hit for you', d: 0, need: 19 },
  space: { name: 'Space', say: 'Danger bends away', d: 7, need: 25, safe: 1 },
  mirror: { name: 'Mirror', say: 'Your twin destroys danger', d: 8, need: 37 },
  ribbon: { name: 'Ribbon', say: 'Your trail cuts', d: 8, need: 50 },
};
const KEYS = Object.keys(ORBS), LEVELS = [8, 25, 60];
/* heat: where the danger starts, what each of the first 8 waves adds, and each one after. 0 is gentle, 1 is lively, 3 is fierce. gap: added to wall gaps. warn: added to blast warnings. solo: waves before the first mix. */
const MODES = {
  easy: { name: 'Easy', say: 'Slow and wide. Just relax', heat: [-0.05, 0.14, 0.08], gap: 30, warn: 0.35, solo: 8 },
  medium: { name: 'Medium', say: 'The real game', heat: [0.87, 0.28, 0.2], gap: 8, warn: 0.15, solo: 8 },
  hard: { name: 'Hard', say: 'Fast from the first second', heat: [2.6, 1.3, 0.4], gap: 0, warn: 0, solo: 2 },
};
class Drift {
  constructor(W, H, { mode = 'medium', pool = ['slow', 'gold', 'blast'], first = null, level = () => 0, teach = false } = {}) {
    Object.assign(this, { W, H, mode, pool, first, level, teach, p: { x: W / 2, y: H * 0.65 }, r: 9, t: 0, score: 0, mult: 1, darts: [], walls: [], booms: [], stars: [], orbs: [], trail: [], twin: null, on: {}, full: {}, shield: 0, grace: 0, near: 0, taken: 0, used: {}, over: false, by: null, ev: [] });
    this.M = MODES[mode] || MODES.medium; this.size = clamp(Math.pow(W * H / (412 * 892), 0.25), 0.8, 1.06); // small screens get slower, fewer darts
    this.wave = { n: 0, kind: 'calm', t: 0, breath: true, T: teach ? 0.4 : 0.8 }; // T: how long this wave or breath lasts
    const mixed = a => Math.random() < 0.5 ? a : a.slice().reverse();
    this.plan = ['rain', 'sides', ...mixed(['walls', 'blasts']), ...mixed(['cross', 'swim']), ...mixed(['fan', 'ring'])]; // every kind comes alone first
    this.seen = []; this.past = []; this.kinds = []; this.next = {}; this.ate = 0; this.eatT = 0; this.cracks = []; this.feedT = 0; this.offerT = 0; this.giftT = 0; this.quiet = 0; this.icy = 0; this.starT = teach ? 3 : 1.5; this.won = 0; this.last = null;
  }
  rnd(a, b) { return a + Math.random() * (b - a); }
  one(a) { return a[Math.floor(Math.random() * a.length)]; }
  add(n) { this.score += n * this.mult; }
  get safe() { for (const k in this.on) if (ORBS[k].safe) return true; return false; }
  move(dx, dy) { if (this.over) return; const p = this.p; p.x = clamp(p.x + dx, 10, this.W - 10); p.y = clamp(p.y + dy, 60, this.H - 10); if (this.twin) { this.twin.x = this.W - p.x; this.twin.y = p.y; } }

  /* ---- waves ---- */
  /* How hot this wave is, from its number. The first two are eased, more unlocked orbs make it rise a little faster, and it never stops rising. */
  get heat() { const [a, b, c] = this.M.heat, n = Math.max(0, this.wave.n - 1), h = a + (b * Math.min(n, 8) + c * Math.max(0, n - 8)) * (1 + 0.06 * (this.pool.length - 3)) + (this.kinds.length === 1 && n > 8 ? 0.15 : 0) - ([0.4, 0.15][n] || 0) + 0.03 * (this.pool.length - 3); return this.teach ? -0.3 + (h + 0.3) * clamp((this.t - 12) / 30, 0, 1) : h; }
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
    this.wallV = clamp(150 + 50 * this.heat, 125, 260) * this.size; if (this.teach && n === 1) { this.next.rain = 3.2; const s = Math.random() < 0.5 ? -1 : 1; this.dart(this.p.x + s * 30, -10, Math.PI / 2, 230, 7, { miss: s }); }
    if (n >= 4 && n % 3 === 1) this.giftT = this.rnd(3, 4); // a single extra orb in the middle of some waves, so that two universes can meet
    this.ev.push({ k: 'wave', n, kind });
  }
  startBreath() { this.wave = { n: this.wave.n, kind: this.wave.kind, t: 0, breath: true, T: this.rnd(2.8, 3.5) }; this.offerT = this.teach && this.wave.n === 1 ? 0.05 : 0.35; this.ev.push({ k: 'breath' }); }

  /* ---- danger. Everything enters from outside the screen ---- */
  dart(x, y, a, v, r = this.rnd(5, 8), more) { const d = { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a, r, near: false, s: v, in: false }; if (more) Object.assign(d, more); this.darts.push(d); return d; }
  /* A place just outside one side: 0 top, 1 right, 2 bottom, 3 left, and far enough from you. */
  edge(side, far = 170) { const { W, H, p } = this; let x, y; for (let i = 0; i < 8; i++) { const u = Math.random(); [x, y] = side === 0 ? [u * W, -12] : side === 1 ? [W + 12, u * H] : side === 2 ? [u * W, H + 12] : [-12, u * H]; if (Math.hypot(x - p.x, y - p.y) > far) break; } return [x, y]; }
  /* A dart from a side towards you (or, in the mirror, as often towards your twin). */
  shoot(side, v, spread, r, more) { const [x, y] = this.edge(side), q = this.twin && Math.random() < 0.5 ? this.twin : this.p; return this.dart(x, y, Math.atan2(q.y - y, q.x - x) + this.rnd(-spread, spread), v, r, more); }
  /* Adds one piece of a kind and returns the seconds until its next one. */
  spawn(kind) {
    const { W, H, p, M } = this, h = this.heat, g = this.gapT(), v = this.speed(), soft = this.wave.n <= 2 ? 1.25 : 1;
    if (kind === 'rain') { this.shoot(0, v * this.rnd(0.85, 1.2), 0.32); return g * soft; }
    if (kind === 'sides') { this.shoot(Math.random() < 0.5 ? 1 : 3, v * this.rnd(0.85, 1.15), 0.34); return g * soft; }
    if (kind === 'swim') { this.shoot(this.one([0, 1, 3]), v * 0.82, 0.25, 7, { swim: this.rnd(0, 6.28) }); return g * 1.35; }
    if (kind === 'cross') { // straight lanes, two at a time, now across (from the side further from you), now down
      this.flip = !this.flip; const back = p.x < W / 2, c = (this.flip ? p.y : p.x) + this.rnd(-70, 70);
      for (const o of [-45, 45]) { const u = c + o; if (this.flip) this.dart(back ? W + 12 : -12, clamp(u, 70, H - 15), back ? Math.PI : 0, v * 0.95, 7); else this.dart(clamp(u, 15, W - 15), -12, Math.PI / 2, v * 0.95, 7); } return g * 2.1; }
    if (kind === 'fan') { const [x, y] = this.edge(this.one([0, 1, 3]), 260), a = Math.atan2(p.y - y, p.x - x), n = h > 0.6 ? 3 : 2; for (let i = -n; i <= n; i++) this.dart(x, y, a + i * 0.25, v * 0.9, 6.5); this.ev.push({ k: 'fan' }); return g * 4.4; }
    if (kind === 'ring') { // closes on a point near you; two opposite gaps, so the way out is clear before and after it meets
      const cx = clamp(p.x, W * 0.3, W * 0.7), cy = clamp(p.y, H * 0.3, H * 0.7), R = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) + 16, gap = this.rnd(0, Math.PI), n = 16, wide = clamp(0.62 - h * 0.1, 0.42, 0.7) + M.gap * 0.004;
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, d = Math.abs(((a - gap) % Math.PI + Math.PI * 1.5) % Math.PI - Math.PI / 2); if (d > wide) this.dart(cx + Math.cos(a) * R, cy + Math.sin(a) * R, a + Math.PI, v * 1.05, 6.5); } this.ev.push({ k: 'fan', ring: 1 }); return clamp(3.4 - h * 0.9, 1.7, 3.8); }
    if (kind === 'walls') {
      const gw = clamp(142 - 32 * h, 88, 150) + M.gap, a = gw / 2 + 10, y = -14, reach = gw / 2 - 16 + (p.y - y) / this.wallV * 130; let x = this.gapX == null ? this.rnd(a, W - a) : this.gapX; x = clamp(clamp(x, p.x - reach, p.x + reach), a, W - a); // you can always get there, even from the top
      this.walls.push({ y, gap: x, gw, v: this.wallV }); this.gapX = clamp(x + this.rnd(-1, 1) * W * 0.62, a, W - a); return Math.max(clamp(2.3 - 0.75 * h, 1.15, 2.7), Math.abs(this.gapX - x) / 230 + 0.7); }
    if (kind === 'blasts') { const wide = Math.random() < 0.65 ? 50 : 150, x = clamp(p.x + this.rnd(-wide, wide), 40, W - 40), y = clamp(p.y + this.rnd(-wide, wide), 100, H - 40); this.booms.push({ x, y, t: 0, T: clamp(1.25 - h * 0.1, 1.1, 1.3) + M.warn, R: this.rnd(58, 78 + 10 * clamp(h, 0, 2)) * Math.sqrt(this.size), done: false, at: this.t }); this.ev.push({ k: 'warn', x, y }); return clamp(1.15 - 0.45 * h, 0.42, 1.5); }
    return 1;
  }
  /* The clock of waves and breaths. d_ is the world's time, which orbs slow or stop. */
  flow(dt, d_) {
    const w = this.wave; if (this.quiet > 0) { this.quiet -= dt; if (!w.breath) return; }
    w.t += dt * (!w.breath && this.safe ? 0.6 : 1); // a universe in which nothing can hurt you does not use up the whole wave
    if (w.breath) { if (w.t >= w.T) this.startWave(); return; }
    if (w.t >= w.T) return this.startBreath();
    const load = this.kinds.length > 1 ? 1.55 : 1, thin = this.teach && this.t < 12 ? 2.2 : 1; // two kinds together: each comes less often
    for (const k of this.kinds) { if ((k === 'walls' || k === 'ring') && w.T - w.t < 2) continue; this.next[k] -= d_; if (this.next[k] <= 0) this.next[k] = this.spawn(k) * load * thin; }
  }
  /* While you are the hunter there is always something to hunt, whatever the wave is. */
  feed(dt) { const { on } = this, most = Math.max(on.gold || 0, on.giant || 0, on.reverse || 0); if (most < 1.3 || on.ice > 0) return; this.feedT -= dt; if (this.feedT <= 0) { this.feedT = 0.15; if (this.darts.length < (on.reverse > 0 ? 14 : 10)) this.shoot(this.one([0, 1, 2, 3]), this.rnd(150, 210) * this.size, 0.6); } }

  /* ---- orbs ---- */
  /* Shows a pair to choose from, or a single gift. */
  offer(gift = false) {
    const { W, H, p } = this, has = this.pool.filter(k => !(this.on[k] > 0) && !(k === 'shield' && this.shield) && !(gift && !ORBS[k].d)), pick = () => { const some = has.length > 1 && has.includes(this.last) ? has.filter(k => k !== this.last) : has, k = this.one(some); if (k) has.splice(has.indexOf(k), 1); return k; };
    let a; if (this.first && has.includes(this.first)) { a = this.first; has.splice(has.indexOf(a), 1); this.first = null; } else a = pick(); const b = gift ? null : pick(); if (!a) return;
    let y = this.rnd(H * 0.25, H * 0.75); if (Math.abs(y - p.y) < 120) y = p.y > H / 2 ? p.y - 170 : p.y + 170; y = clamp(y, 130, H - 90); for (let i = 0; i < 12 && this.booms.some(b => !b.done && Math.abs(b.y - y) < 130); i++) y = this.rnd(130, H - 90); const flip = Math.random() < 0.5; if (gift && Math.abs(y - p.y) < 90 && (p.x < W / 2) === flip) y = p.y > H / 2 ? 130 : H - 90;
    this.orbs = []; [a, b].forEach((k, i) => { if (k) this.orbs.push({ k, x: W * ((i === 0) === flip ? 0.26 : 0.74), y, t: 0, life: 5.5 }); });
    this.stars = this.stars.filter(s => this.clear(s)); this.ev.push({ k: 'offer' });
  }
  clear(s) { return this.orbs.every(o => Math.hypot(s.x - o.x, s.y - o.y) > 95); }
  take(o) {
    const k = o.k, O = ORBS[k], { on, full, p, W } = this, lv = this.level(k) || 0, both = O.d > 0 && Object.keys(on).length > 0; this.orbs = []; this.taken++; this.last = k; this.used[k] = (this.used[k] || 0) + 1; this.add(25);
    if (O.d) { on[k] = full[k] = O.d + 0.7 * lv; if (both) for (const q in on) { on[q] = Math.max(on[q], 3.5); full[q] = Math.max(full[q], on[q]); } }
    if (this.wave.breath) { this.wave.T = Math.min(this.wave.T, this.wave.t + 0.6); } // you chose: here comes the next wave
    this.ev.push({ k: 'orb', orb: k, x: o.x, y: o.y, both });
    if (k === 'blast') { for (const d of this.darts) this.kill(d, 'blast', 8); for (const w of this.walls) this.kill(w, 'blast', 5); for (const b of this.booms) if (!b.done) this.kill(b, 'blast', 15); this.darts = []; this.walls = []; this.booms = []; this.cracks = []; this.quiet = 1.8 + 0.4 * lv; if (this.wave.breath) this.wave.T = this.wave.t + this.quiet; }
    if (k === 'shield') this.shield = 1;
    if (k === 'ribbon') this.trail = [];
    if (k === 'mirror') this.twin = { x: W - p.x, y: p.y };
    if (k === 'reverse') this.won = 0;
    if (k === 'ice') { // more glide in and freeze along a winding line, close enough together for one break to run through all of it
      let x = this.rnd(60, W - 60), y = this.rnd(120, this.H - 80), h = this.rnd(0, 6.28); this.icy = 0.9;
      for (let i = clamp(28 - this.darts.length, 14, 22); i > 0; i--) { const [ex, ey] = this.edge(i % 4, 0), D = Math.hypot(x - ex, y - ey); this.dart(ex, ey, Math.atan2(y - ey, x - ex), 170 * this.size, this.rnd(6, 8), { drift: 0.9, dv: D / 0.9, ice: 1 });
        for (let j = 0; j < 9; j++) { h += this.rnd(-0.6, 0.6) + (j ? 1 : 0); const nx = x + Math.cos(h) * 64, ny = y + Math.sin(h) * 64; if (nx > 25 && nx < W - 25 && ny > 85 && ny < this.H - 35) { x = nx; y = ny; break; } } } }
  }
  endOrb(k) {
    const { on, p } = this; delete on[k]; delete this.full[k]; if (!this.safe) this.grace = Math.max(this.grace, ORBS[k].safe ? 0.8 : 0.6);
    const away = d => { d.a = Math.atan2(d.y - p.y, d.x - p.x); d.vx = Math.cos(d.a) * d.s; d.vy = Math.sin(d.a) * d.s; }; // what you did not catch leaves
    if (k === 'reverse') this.darts.forEach(away); if (k === 'ice') { this.darts.forEach(d => { if (d.ice) away(d); }); for (const b of this.booms) if (!b.done) b.t = 0; }
    if (k === 'mirror') this.twin = null; this.ev.push({ k: 'orbEnd', orb: k });
  }
  /* One thing destroyed. Pops within 1.2 s of each other are a chain, worth a little more each time. */
  pop(x, y, n, how) { this.ate = this.eatT > 0 ? this.ate + 1 : 1; this.eatT = 1.2; this.add(n + Math.min(20, this.ate - 1)); this.ev.push({ k: 'pop', x, y, n: this.ate, how }); if (this.on.ice > 0) this.cracks.push({ x, y, t: 0.11 }); }
  /* Destroys a dart, a blast or a whole wall (five pieces). */
  kill(o, how, n = 10) { if (o.gone) return; o.gone = true; if (o.gw) for (let i = 0; i < 5; i++) this.pop(this.W * (0.1 + 0.2 * i), o.y, n, how); else this.pop(o.x, o.y, n, how); }

  /* ---- one moment ---- */
  step(dt) {
    if (this.over || !(dt > 0)) return; if (dt > 0.034) { const n = Math.ceil(Math.min(dt, 0.25) / 0.034); dt = Math.min(dt, 0.25) / n; for (let i = 0; i < n; i++) this.step(dt); return; }
    const { W, H, p, on } = this; this.t += dt; const T = this.t; this.add(dt * 10); this.grace = Math.max(0, this.grace - dt); this.eatT -= dt; if (this.eatT <= 0) this.ate = 0;
    for (const k in on) { on[k] -= dt; if (on[k] <= 0) this.endOrb(k); }
    const safe = this.safe, ice = on.ice > 0, gold = on.gold > 0, giant = on.giant > 0, space = on.space > 0, rev = on.reverse > 0, d_ = ice ? 0 : dt * (on.slow > 0 ? 0.38 : 1), reach = giant ? 30 : rev ? 20 : 14, twin = this.twin;
    const eaters = ['gold', 'giant', 'ice', 'reverse'].filter(k => on[k] > 0), how = eaters.includes(this.last) ? this.last : eaters[0], worth = how === 'gold' ? 15 : how === 'reverse' ? 20 : 10;
    this.flow(dt, d_); this.feed(dt);
    this.starT -= dt; if (this.starT <= 0 && this.stars.length < 2) { const s = { x: this.rnd(30, W - 30), y: this.rnd(110, H - 40), t: 0 }; if (this.clear(s) && this.stars.every(q => Math.hypot(q.x - s.x, q.y - s.y) > 80)) { this.starT = this.rnd(2, 4); this.stars.push(s); } else this.starT = 0.3; }
    if (this.offerT > 0) { this.offerT -= dt; if (this.offerT <= 0) this.offer(); }
    if (this.giftT > 0) { this.giftT -= dt; if (this.giftT <= 0 && !this.orbs.length && !this.wave.breath) this.offer(true); }
    for (const o of this.orbs) o.t += dt; const o = this.orbs.find(o => o.t > 0.15 && Math.hypot(o.x - p.x, o.y - p.y) < 38); if (o) { this.take(o); return; } if (this.orbs.length && this.orbs[0].t > this.orbs[0].life) this.orbs = [];
    if (on.ribbon > 0) { const l = this.trail[this.trail.length - 1]; if (!l || Math.hypot(l.x - p.x, l.y - p.y) > 3) this.trail.push({ x: p.x, y: p.y, t: T }); while (this.trail.length && T - this.trail[0].t > 1.5) this.trail.shift(); } else if (this.trail.length) this.trail.splice(0, 6);
    const cut = on.ribbon > 0 ? this.trail.slice(0, -5) : []; let by = null; const hit = o => { if (this.grace <= 0 && !safe) by = by || o; };
    if (ice) { this.icy -= dt; if (this.icy < 0 && on.ice > 0.8 && !this.darts.length && !this.walls.length) on.ice = 0.8; } // all broken: no waiting
    /* ice: a break runs on to what is near */
    if (this.cracks.length) { const now = []; this.cracks = this.cracks.filter(c => (c.t -= dt) > 0 || (now.push(c), false)); for (const c of now) { for (const d of this.darts) if (Math.hypot(d.x - c.x, d.y - c.y) < 80) this.kill(d, 'ice'); for (const b of this.booms) if (!b.done && Math.hypot(b.x - c.x, b.y - c.y) < 80) this.kill(b, 'ice'); for (const w of this.walls) if (Math.abs(w.y - c.y) < 60) this.kill(w, 'ice', 6); } }

    for (const d of this.darts) {
      if (d.gone) continue; let dx = d.x - p.x, dy = d.y - p.y, D = Math.hypot(dx, dy) || 1;
      if (!d.in && d.x > -10 && d.x < W + 10 && d.y > -10 && d.y < H + 10) { d.in = true; if (D < Math.max(120, d.s * 0.6) && !safe && !d.miss) { d.gone = true; continue; } } // never appears right beside you: it is dropped before it can be seen
      if (d.miss && d.y < p.y + 10) d.x += clamp(p.x + d.miss * 27 - d.x, -400 * dt, 400 * dt); // the first dart of the very first run
      if (space) { d.swim = null; if (D < 140) { const f = (1 - D / 140) * 2600 * dt; d.vx += dx / D * f; d.vy += dy / D * f; const v = Math.hypot(d.vx, d.vy), m = Math.max(d.s * 1.6, 260); if (v > m) { d.vx *= m / v; d.vy *= m / v; } d.a = Math.atan2(d.vy, d.vx); if (D < 32 && !ice) { d.x = p.x + dx / D * 32; d.y = p.y + dy / D * 32; } } }
      if (rev && d.in) { // it flees, turns back at the edges, and tires
        d.swim = null; const run = D < 165, m = 45; d.run = Math.max(0, (d.run || 0) + (run ? d_ : -d_)); let ax = run ? dx / D : Math.cos(d.a), ay = run ? dy / D : Math.sin(d.a); if (d.x < m) ax += 1.1 * (1 - d.x / m); if (d.x > W - m) ax -= 1.1 * (1 - (W - d.x) / m); if (d.y < 60 + m) ay += 1.1 * (1 - (d.y - 60) / m); if (d.y > H - m) ay -= 1.1 * (1 - (H - d.y) / m);
        const l = Math.hypot(ax, ay) || 1, v = run ? Math.max(80, 150 - 45 * d.run) : 80, k = Math.min(1, d_ * 9); d.vx += (ax / l * v - d.vx) * k; d.vy += (ay / l * v - d.vy) * k; if (!ice) d.a = Math.atan2(d.vy, d.vx); }
      if (d.swim != null) { d.swim += d_ * 4.6; const a = (d.base == null ? d.base = d.a : d.base) + Math.sin(d.swim) * 0.75; d.a = a; d.vx = Math.cos(a) * d.s; d.vy = Math.sin(a) * d.s; }
      if (gold && !rev && D < 120) { const f = (ice ? 90 : 230) * dt / D; d.x -= dx * f; d.y -= dy * f; }
      if (d.drift > 0) { const k = d.drift / 0.9; d.x += Math.cos(d.a) * d.dv * 2 * k * dt; d.y += Math.sin(d.a) * d.dv * 2 * k * dt; d.drift -= dt; } else { d.x += d.vx * d_; d.y += d.vy * d_; }
      D = Math.hypot(d.x - p.x, d.y - p.y);
      if (how) { if (D < d.r + reach) { this.kill(d, how, worth); if (rev && this.won < 3) { this.won += 0.3; on.reverse += 0.3; this.full.reverse = Math.max(this.full.reverse, on.reverse); } continue; } }
      if (twin && Math.hypot(d.x - twin.x, d.y - twin.y) < d.r + 15) { this.kill(d, 'mirror', 12); continue; }
      if (cut.some(q => Math.abs(q.x - d.x) < 20 && Math.hypot(q.x - d.x, q.y - d.y) < d.r + 11)) { this.kill(d, 'ribbon'); continue; }
      if (D < d.r + this.r - 3) { if (!d.miss) hit(d); } else if (!d.near && D < d.r + (space ? 50 : this.r + 16)) { d.near = true; if (!safe || space) { this.near++; this.add(5); this.ev.push({ k: 'near', x: d.x, y: d.y, a: Math.atan2(d.y - p.y, d.x - p.x) }); } }
    }
    this.darts = this.darts.filter(d => !d.gone && !(d.x < -40 && d.vx <= 0 || d.x > W + 40 && d.vx >= 0 || d.y < -40 && d.vy <= 0 || d.y > H + 40 && d.vy >= 0));

    for (const w of this.walls) {
      if (space && Math.abs(w.y - p.y) < 200) { w.gap += (clamp(p.x, 80, W - 80) - w.gap) * Math.min(1, dt * 9); w.gw += (Math.max(w.gw, 180) - w.gw) * Math.min(1, dt * 6); } if (rev && !ice) { w.gw += W * 2.4 * d_; if (w.gw > W * 2) w.gone = true; }
      w.y += w.v * d_; const near = Math.abs(w.y - p.y), shut = x => Math.abs(x - w.gap) > w.gw / 2 - this.r + 3;
      if (how && !rev || giant) { if (near < 13 + (giant ? 16 : 3) && shut(p.x)) this.kill(w, how, 6); } if (twin && !w.gone && near < 24 && shut(twin.x)) this.kill(w, 'mirror', 6);
      if (cut.length && !w.gone && cut.some(q => Math.abs(q.y - w.y) < 8 && shut(q.x))) this.kill(w, 'ribbon', 6); if (w.gone) continue;
      if (near < 13 && shut(p.x)) hit(w); if (!w.done && w.y > p.y + 13) { w.done = true; this.add(10); this.ev.push({ k: 'through' }); }
    }
    this.walls = this.walls.filter(w => !w.gone && w.y < H + 20);

    for (const b of this.booms) {
      if (b.gone) continue; b.t += d_; const D = Math.hypot(b.x - p.x, b.y - p.y) || 1; if (b.done) continue;
      if (space && D < b.R + 40) { b.x += (b.x - p.x) / D * 190 * dt; b.y += (b.y - p.y) / D * 190 * dt; }
      if (how && !rev && T - b.at > 0.35 && D < b.R * 0.5 + reach) { this.kill(b, how, 15); continue; }
      if (twin && T - b.at > 0.25 && Math.hypot(b.x - twin.x, b.y - twin.y) < b.R * 0.7) { this.kill(b, 'mirror', 15); continue; }
      if (cut.some(q => q.t > b.at && Math.hypot(q.x - b.x, q.y - b.y) < 24)) { this.kill(b, 'ribbon', 15); continue; } // swipe across its middle
      if (b.t >= b.T) { b.done = true; this.ev.push({ k: 'boom', x: b.x, y: b.y, R: b.R, soft: rev }); if (D < b.R + 4) { if (how && !rev) this.kill(b, how, 15); else hit(b); } }
    }
    this.booms = this.booms.filter(b => !b.gone && b.t < b.T + 0.3);

    for (const s of this.stars) { s.t += dt; if (Math.hypot(s.x - p.x, s.y - p.y) < 26 + (giant ? 14 : 0)) { s.got = true; this.mult = Math.min(9, this.mult + 1); this.add(5); this.ev.push({ k: 'star', x: s.x, y: s.y, n: this.mult }); } }
    this.stars = this.stars.filter(s => !s.got && s.t < 6);
    if (!by) return;
    if (this.shield) { const lv = this.level('shield') || 0, R = 130 + 15 * lv; this.shield = 0; this.grace = 1.1 + 0.2 * lv; this.ev.push({ k: 'saved', x: p.x, y: p.y }); for (const d of this.darts) if (Math.hypot(d.x - p.x, d.y - p.y) < R) this.kill(d, 'shield', 5); for (const w of this.walls) if (Math.abs(w.y - p.y) < 70) this.kill(w, 'shield', 5); for (const b of this.booms) if (!b.done && Math.hypot(b.x - p.x, b.y - p.y) < R) this.kill(b, 'shield', 5); for (const k of ['darts', 'walls', 'booms']) this[k] = this[k].filter(o => !o.gone); }
    else { this.over = true; this.by = by; this.score = Math.floor(this.score); this.ev.push({ k: 'over', x: p.x, y: p.y }); }
  }
}
if (typeof module !== 'undefined') module.exports = { clamp, Drift, ORBS, KEYS, LEVELS, MODES };
