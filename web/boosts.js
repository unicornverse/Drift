"use strict";
/* BOOSTS (1 January 2027): Stomp, Train and Rewind, rules only, no drawing (their looks are in at_tricks.js). It lies on top of game.js, like moves.js.
   Stomp   you jump from head to head. What is under you when you come down is flat, and throws you up again, higher each time.
   Train   what you touch joins you: a row of cars that follows your way. What touches the row breaks. At the end the cars race up the road, one after the other.
   Rewind  a hit does not end the run: time runs backwards, then a ring clears the place round you. */
(D => {
  const { Drift, HUNTS, clamp } = D, HALF = Math.PI / 2, wrap = a => a - Math.round(a / 6.283185307) * 6.283185307;
  const DUCK = 0.085, CAR = 31, SNAP = 0.05, LONG_ = 17, HOLD = 0.2, WAYBACK = 0.8; /* DUCK: how long you touch the ground. CAR: from one car to the next. SNAP: how often Rewind remembers, LONG_: how many of these it keeps. HOLD: everything stands still, WAYBACK: then it runs back */
  const near = (o, x, y, R) => Math.hypot(o.x - x, o.y - y) < R + (o.r || 0) * 0.5;

  Object.assign(Drift.prototype, {
    // ---------- Stomp ----------
    /* Each jump: how long (T), how high (h). n: heads in a row. down: you are on the ground, crouched, until it is 0. end: the last one, high and heavy. */
    newHop() { return { t: 0, T: 0.5, h: 74, n: 0, down: 0.16, end: 0, sure: 0 }; },
    /* How high you are now. Up quickly, a moment of hanging, down hard. */
    hopZ() { const q = this.hop; if (!q || q.down > 0) return 0; const u = clamp(q.t / q.T, 0, 1); return q.h * (u < 0.52 ? 1 - Math.pow(1 - u / 0.52, 2) : 1 - Math.pow((u - 0.52) / 0.48, 2.5)); },
    /* How wide you land. */
    hopR() { return (this.hop && this.hop.end ? 136 : 60) * (this.demo ? 0.72 : 1) + 13 * this.power_('stomp'); },
    stomping(dt) {
      const q = this.hop, { p, on } = this; if (q.down > 0) { q.down -= dt; if (q.down > 0) return; q.t = 0; q.sure = 0; q.T = Math.min(0.64, 0.5 + 0.02 * q.n); q.h = Math.min(150, 74 + 10 * q.n); if (on.stomp < q.T + 0.3) { q.end = 1; q.T = 0.84; q.h = 200; on.stomp = Math.max(on.stomp, q.T + 0.06); } this.ev.push({ k: 'hopUp', x: p.x, y: p.y, n: q.n, end: q.end }); return; }
      q.t += dt; /* nobody under you, but one comes: you hang a blink longer */ if (!q.sure && !q.end && q.t > q.T * 0.8) { q.sure = 1; const R = this.hopR(), L = this.darts.filter(d => !d.gone && d.in); if (!L.some(d => near(d, p.x, p.y, R - 6)) && L.some(d => near(d, p.x, p.y, R + 62))) q.T += 0.1; }
      if (q.t >= q.T) this.thump();
    },
    /* You come down. */
    thump() {
      const q = this.hop, { p } = this, R = this.hopR(), L = this.darts.filter(d => !d.gone && d.in && near(d, p.x, p.y, R)), end = q.end && !(this.on.stomp > 1); let hits = 0;
      for (const d of L) { if (d.kind === 'king') { this.smack(d, 'stomp'); hits++; continue; } const o = { x: d.x, y: d.y, r: d.r, a: d.a, t: 0, n: q.n, s: (this.ids + hits * 7) % 97 }; this.kill(d, 'stomp', 8); if (d.gone) { hits++; this.flats.push(o); } }
      for (const b of this.booms) if (!b.gone && !b.done && near(b, p.x, p.y, R)) { this.kill(b, 'stomp', 8); hits++; }
      for (const w of this.walls) if (!w.gone && Math.abs(w.y - p.y) < (q.end ? 70 : 24) && Math.abs(p.x - w.gap) > w.gw / 2 - R * 0.5) { this.kill(w, 'stomp', 6); hits++; }
      for (const o of this.perils) if (!o.gone && o.kind !== 'tide' && o.kind !== 'comet' && !o.split && this.far(o, p.x, p.y) < R * 0.5) { this.kill(o, 'stomp', 8); hits++; }
      if (this.flats.length > 26) this.flats.splice(0, this.flats.length - 26); if (q.end && this.maw && this.maw.y - p.y < R + 90) this.push(120, 'stomp');
      if (hits) { q.n++; for (let i = 0, m = Math.min(4, 1 + (q.n >> 1)) + (q.end ? 3 : 0); i < m; i++) { const a = -HALF + (i - (m - 1) / 2) * 0.6; this.stars.push({ x: p.x, y: p.y, t: 0, row: -1, hop: 0.42, vx: Math.cos(a) * 190, vy: Math.sin(a) * 210, home: 1 }); } } else q.n = Math.max(0, q.n - 2);
      /* nobody under you: what stands near is pushed over */ if (!hits || q.end) for (const d of this.darts) if (!d.gone && d.in && d.kind !== 'king' && !d.seg && near(d, p.x, p.y, R + 56)) { const a = Math.atan2(d.y - p.y, d.x - p.x); d.a = a; d.vx = Math.cos(a) * 330; d.vy = Math.sin(a) * 330; d.blown = 0.55; if (HUNTS[d.kind]) { d.h = 'tired'; d.hT = 0; } }
      this.ev.push({ k: 'stomp', x: p.x, y: p.y, n: q.n, hits, R, end: q.end }); if (end) { this.hop = null; this.endOrb('stomp'); return; } q.end = 0; q.down = DUCK;
    },

    // ---------- Train ----------
    carsMax() { return 10 + 3 * this.power_('train'); },
    /* It joins. False when the train is full. */
    hook(o) { if (!(this.on.train > 0) || this.train.length >= this.carsMax() || !Number.isFinite(o.x) || o.R) return false; this.train.push({ x: o.x, y: o.y, t: 0, r: o.r || 8, hit: 0, s: this.ids % 31 + this.train.length * 3, vx: 0, vy: 0 }); this.ev.push({ k: 'hook', x: o.x, y: o.y, n: this.train.length }); return true; },
    /* Where the row goes: your own way, drawn down by the road. At the lower edge it turns and comes back up. */
    railing(dt) {
      const { p, rail } = this, go = this.road * 0.62 * dt * (this.demo ? 0.5 : 1); for (const q of rail) q.y += go; const q0 = rail[rail.length - 1]; if (!q0 || Math.hypot(q0.x - p.x, q0.y - p.y) > 4) rail.push({ x: p.x, y: p.y }); for (let i = rail.length - 2; i > 0; i--) { /* corners become bends, like a rope that is pulled */ const a = rail[i - 1], b = rail[i + 1], q = rail[i], k = Math.min(0.45, dt * 50); q.x += ((a.x + b.x) / 2 - q.x) * k; q.y += ((a.y + b.y) / 2 - q.y) * k; }
      const gap = CAR * (this.demo ? 0.8 : 1), B = (this.box ? this.box.y1 : this.H) - 20, to = p.x < (this.box ? (this.box.x0 + this.box.x1) / 2 : this.W / 2) ? 1 : -1; this.bendTo = (this.bendTo || to) + (to - (this.bendTo || to)) * Math.min(1, dt * 3);
      let i = rail.length - 1, x = p.x, y = p.y, way = 0, want = gap * 1.15, c = 0; const n = this.train.length;
      while (c < n) { const q = rail[i] || { x, y: y + 60 }, l = Math.hypot(q.x - x, q.y - y); if (way + l >= want && l > 0) { const k = (want - way) / l; let tx = x + (q.x - x) * k, ty = y + (q.y - y) * k; const o = ty - B, Z = 15; if (o > 0) { const a = Math.min(Math.PI, o / Z); tx += this.bendTo * Z * (1 - Math.cos(a)); ty = B + Z * Math.sin(a) - Math.max(0, o - Z * Math.PI); } const e = this.train[c++]; e.tx = tx; e.ty = ty; want += gap; } else { way += l; x = q.x; y = q.y; i--; } }
      if (i > 3) rail.splice(0, i - 3); while (rail.length > 420) rail.shift();
      this.train.forEach((e, j) => { e.t += dt; e.hit = Math.max(0, e.hit - dt * 4.5); const k = 1 - Math.exp(-dt * (5 + 21 * Math.min(1, e.t * 2.6)) * (1 - 0.018 * j)), x0 = e.x, y0 = e.y; e.x += (e.tx - e.x) * k; e.y += (e.ty - e.y) * k; const m = Math.min(1, dt * 18); e.vx += ((e.x - x0) / dt - e.vx) * m; e.vy += ((e.y - y0) / dt - e.vy) * m; });
      const S = this.demo ? 0.8 : 1; for (const e of this.train) { if (e.t < 0.2) continue; for (const d of this.darts) if (!d.gone && d.in && Math.abs(d.x - e.x) < 40 && Math.hypot(d.x - e.x, d.y - e.y) < d.r + 13 * S) this.knock(e, d); for (const b of this.booms) if (!b.gone && !b.done && Math.hypot(b.x - e.x, b.y - e.y) < 26) this.knock(e, b); for (const w of this.walls) if (!w.gone && Math.abs(w.y - e.y) < 15 && Math.abs(e.x - w.gap) > w.gw / 2) this.knock(e, w); }
    },
    /* A car hits something: it is thrown away and breaks. Every second one leaves a coin. */
    knock(e, o) { if (o.kind === 'king') { if (!(o.hurt > 0)) { e.hit = 1; this.smack(o, 'car'); } return; } const { p } = this; e.hit = 1; this.kill(o, 'car', 8); if (!o.gone) return; if (!o.gw && ++this.knocks % 2 === 0) this.stars.push({ x: o.x, y: o.y, t: -0.1, fly: 1, v: 40 }); this.ev.push({ k: 'knock', x: o.gw ? e.x : o.x, y: o.y, a: Math.atan2(o.y - e.y, (o.gw ? p.x : o.x) - e.x), n: this.knocks }); },
    /* The end: they leave, the first car first. Each looks for what is before it, and drops a coin from the top of the road. */
    letGo() { this.cars = this.cars.concat(this.train.map((e, i) => ({ x: e.x, y: e.y, wait: 0.1 + i * 0.075, v: 0, vx: 0, vy: 0, t: 0, i, hit: 0, s: e.s, got: 0 }))); if (this.train.length) this.ev.push({ k: 'toot', x: this.p.x, y: this.p.y, n: this.train.length }); this.train = []; this.rail = []; },
    dashing(dt) {
      const { W } = this, S = this.demo ? 0.72 : 1, top = this.box ? this.box.y0 : -24; for (const q of this.cars) { q.hit = Math.max(0, q.hit - dt * 5); if (q.wait > 0) { q.wait -= dt; q.y += this.road * 0.25 * dt; if (q.wait <= 0) { q.v = 260 * S; this.ev.push({ k: 'carGo', x: q.x, y: q.y, n: q.i }); } continue; }
        q.t += dt; q.v = Math.min(1020 * S, q.v + 2300 * S * dt); let b = null, m = 280; for (const d of this.darts) if (!d.gone && d.in && !d.aim2 && d.y < q.y + 8) { const D = Math.hypot((d.x - q.x) * 1.7, d.y - q.y); if (D < m) { m = D; b = d; } } const want = b ? clamp((b.x - q.x) * 7, -560, 560) : 0; q.vx += (want - q.vx) * Math.min(1, dt * 9); q.x = clamp(q.x + q.vx * dt, 10, W - 10); q.y -= q.v * dt; q.vy = -q.v;
        for (const d of this.darts) if (!d.gone && d.in && near(d, q.x, q.y, 20 * S)) this.knock(q, d); for (const o of this.booms) if (!o.gone && !o.done && near(o, q.x, q.y, 24)) this.knock(q, o); for (const w of this.walls) if (!w.gone && Math.abs(w.y - q.y) < 14 && Math.abs(q.x - w.gap) > w.gw / 2) this.knock(q, w);
        if (q.y < top) { q.gone = 1; if (!this.demo && this.stars.length < 46) this.stars.push({ x: clamp(q.x, 24, W - 24), y: -22, t: 0, row: -1 }); } }
      this.cars = this.cars.filter(q => !q.gone);
    },

    // ---------- Rewind ----------
    /* Twenty times a second it writes down where everything is. */
    taping(dt) { if ((this.tapeT -= dt) > 0) return; this.tapeT = SNAP; this.tape.push(this.snap()); if (this.tape.length > LONG_) this.tape.shift(); },
    snap() { const L = [], { p, river, maw, long } = this; for (const A of [this.darts, this.walls, this.booms, this.stars, this.perils, this.orbs, this.tools, this.presents, this.jewels, this.finds]) for (const o of A) L.push(o, o.x, o.y, o.gw ? o.gap : o.head !== undefined ? o.head : o.a, o.R && o.T && !o.kind || o.kind === 'comet' ? o.t : undefined); return { x: p.x, y: p.y, way: this.way, L, river: river && [river, river.y, river.t, river.wide], maw: maw && [maw, maw.y], long: long && [long, long.x, long.y, long.a, long.cut, long.way[0]] }; },
    /* You were hit, and you have a Rewind: nothing is over. */
    turnBack() {
      if (!(this.on.rewind > 0) || !(this.backs > 0)) return false; const S = this.tape.slice(); S.push(this.snap()); const M = new Map(), n = S.length; S.forEach((s, j) => { const L = s.L; for (let i = 0; i < L.length; i += 5) { let q = M.get(L[i]); if (!q) M.set(L[i], q = { first: j, v: [] }); q.v[j] = [L[i + 1], L[i + 2], L[i + 3], L[i + 4]]; } });
      this.rw = { t: 0, S, M, n, back: 0, k: 0, x: this.p.x, y: this.p.y }; this.ev.push({ k: 'turn', x: this.p.x, y: this.p.y }); return true;
    },
    turning(dt) {
      const R = this.rw, { S, M, n } = R, was = R.t; R.t += dt; if (R.t < HOLD) return; if (was < HOLD) this.ev.push({ k: 'tape', x: this.p.x, y: this.p.y }); const u = clamp((R.t - HOLD) / WAYBACK, 0, 1), e = R.k = u * u * (3 - 2 * u), f = (n - 1) * (1 - e), i = Math.min(n - 2, Math.floor(f)), k = f - i; R.back = (n - 1) * e * SNAP;
      if (n > 1) { const mid = (a, b) => a + (b - a) * k, A = S[Math.max(0, i)], B = S[i + 1]; this.p.x = mid(A.x, B.x); this.p.y = mid(A.y, B.y); this.way = mid(A.way, B.way);
        for (const [o, q] of M) { const a = q.v[i], b = q.v[i + 1]; if (a && b) { if (a[0] !== undefined) o.x = mid(a[0], b[0]); o.y = mid(a[1], b[1]); if (Number.isFinite(a[2]) && Number.isFinite(b[2])) { if (o.gw) o.gap = mid(a[2], b[2]); else if (o.head !== undefined) o.head = mid(a[2], b[2]); else o.a = b[2] + wrap(a[2] - b[2]) * (1 - k); } if (a[3] !== undefined && b[3] !== undefined) { o.t = mid(a[3], b[3]); if (o.done && o.t < o.T) o.done = false; } } else if (f < q.first) { /* it was not there yet: back out the way it came */ const v = q.v[q.first], s = (q.first - f) * SNAP; if (v[0] !== undefined) o.x = v[0] - (o.vx || 0) * s; o.y = v[1] - (o.gw && o.v !== undefined ? o.v : o.vy || this.road) * s; if (o.in && (o.y < -14 || o.x < -14 || o.x > this.W + 14)) o.in = false; } }
        if (A.river && B.river && A.river[0] === B.river[0]) { const r = A.river[0]; r.y = mid(A.river[1], B.river[1]); r.t = mid(A.river[2], B.river[2]); if (r.wide !== undefined) r.wide = mid(A.river[3], B.river[3]); } if (A.maw && B.maw && A.maw[0] === B.maw[0]) { A.maw[0].y = mid(A.maw[1], B.maw[1]); A.maw[0].arms = []; }
        if (A.long && A.long[0] === this.long) { const L = this.long, j = L.way.indexOf(A.long[5]); if (j > 0) L.way.splice(0, j); [, L.x, L.y, L.a, L.cut] = A.long; } }
      if (u < 1) return; const { p } = this; this.rw = null; this.tape = []; this.tapeT = 0; this.backs--; this.back_ = this.t; for (const d of this.darts) d.near = false; this.blow(p.x, p.y, this.demo ? 330 : 168, 'rewind', 4, true); this.grace = 2.2; this.ev.push({ k: 'backOut', x: p.x, y: p.y, left: this.backs, R: 168 }); if (this.backs <= 0) this.endOrb('rewind'); else this.on.rewind = Math.max(this.on.rewind, 3);
      this.grace = Math.max(this.grace, 2.2);
    },

    /* While you jump or pull a train, more of them come down the road, in lines that one sweep of the finger takes: a bend for the train, pairs to land on for Stomp. */
    serve(dt) {
      const { on, W, p } = this; if (this.demo || this.les || this.river || (this.serveT -= dt) > 0) return; const q = this.one([-1, 1]), fall = (x, y, v) => this.dart(clamp(x, 18, W - 18), y, HALF, v * this.size, 7.5, { food: 1, in: true });
      if (on.train > 1.1) { this.serveT = 1.15; const x = clamp(p.x + this.rnd(-110, 110), 80, W - 80); for (let i = 0; i < 5; i++) fall(x + q * 52 * Math.sin(i * 0.75), -18 - i * 40, 205); }
      else if (on.stomp > 1 && this.hop && !this.hop.end) { this.serveT = 0.62; const x = clamp(p.x + this.rnd(-95, 95), 50, W - 50); fall(x - 17, -18, 250); fall(x + 17, -40, 250); }
    },

    /* One moment of all three, and what they leave on the road. */
    tricks(dt) {
      if (this.hop || this.on.train > 0) this.serve(dt);
      if (this.hop) this.stomping(dt); if (this.on.train > 0) this.railing(dt); if (this.cars.length) this.dashing(dt); if (this.on.rewind > 0) this.taping(dt);
      if (this.flats.length) { const go = this.road * dt * (this.demo ? 0.35 : 1); for (const q of this.flats) { q.t += dt; q.y += go; } this.flats = this.flats.filter(q => q.t < 3.4 && q.y < this.H + 40); }
      for (const s of this.stars) if (s.home && s.hop <= 0) { s.home = 0; s.fly = 1; }
    },
    beginTrick(k) { this.serveT = 0.35; if (k === 'stomp') this.hop = this.newHop(); if (k === 'train') { this.train = []; this.rail = []; this.knocks = 0; } if (k === 'rewind') { this.backs = 1 + this.power_('rewind'); this.tape = []; this.tapeT = 0; } },
    endTrick(k) { if (k === 'stomp' || k === 'train') for (const d of this.darts) if (d.food) { if (d.y < 40) d.gone = true; else d.food = 0; } if (k === 'stomp' && this.hop) { /* ended by something else: you still come down heavily */ this.hop.end = 1; const q = this.hop; this.hop = null; this.blow(this.p.x, this.p.y, 120, 'stomp', 5); void q; } if (k === 'train') this.letGo(); if (k === 'rewind') { this.backs = 0; this.tape = []; } },
  });
})(typeof module === 'undefined' ? { Drift, HUNTS, clamp } : require('./game.js'));
