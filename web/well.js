"use strict";
/* THE WELL (2 January 2027): real gravity for everything that pulls: the boost Hole, the whirlpool, the planets, the whirl of sand and the hole of Space (joy_a.js). He: "when the enemies go into that hole it is so bad, I want real physics there".
   A body keeps its own speed. The pull is gm / distance squared (soft near the middle), so it flies in ellipses and is faster further in. Round the hole turns gas: it rubs on the body, carries it along and lets it sink, a little more with every second. So everything ends over the edge, T seconds at most.
   w: what pulls: x, y, r (its edge), gm, sense (1: clockwise on the screen), T. A shadow that is held has d.spin = { w, t, ... }: the rest of the game leaves it alone. d.pull 0 to 1: how much it is drawn long, d.sink 0 to 1: how far it is over the edge. */
(D => {
  const { Drift, clamp, HUNTS, LANDS } = D, P = Drift.prototype, turn = z => z - Math.round(z / 6.283185307) * 6.283185307;
  Object.assign(P, {
    /* One moment of a body o { x, y, vx, vy }. age 0 to 1: how long it is held already. run: it still fights, and how hard. */
    wellStep(o, w, dt, age = 0, run = 0) {
      let X = o.x - w.x, Y = o.y - w.y, D = Math.hypot(X, Y) || 1; const n = clamp(Math.ceil(dt * (Math.hypot(o.vx, o.vy) + 60) / (D * 0.22 + 3)), 1, 5), h = dt / n, s = w.sense || 1, soft = w.r * w.r * 0.2;
      for (let i = 0; i < n; i++) { const c = X / D, q = Y / D, in_ = clamp(1.6 - D / w.r, 0, 0.7), g = w.gm / (D * D + soft) * (1 - 0.55 * run), v = Math.sqrt(w.gm / Math.max(D, w.r * 0.8)), near = Math.exp(-D * D / (w.r * w.r * 10)), k = Math.min(0.5, (1.7 + 1.6 * near + 4 * age * age * age + 14 * in_) * h), vt = v * (0.95 - 0.35 * age), vr = -v * (0.17 + 0.1 * near + 0.5 * age * age + 1.3 * in_); /* nearer than that no orbit holds: it plunges */
        o.vx += (-c * g + c * 520 * run) * h; o.vy += (-q * g + q * 520 * run) * h; o.vx += (c * vr - q * s * vt - o.vx) * k; o.vy += (q * vr + c * s * vt - o.vy) * k; X += o.vx * h; Y += o.vy * h; D = Math.hypot(X, Y) || 1; }
      o.x = w.x + X; o.y = w.y + Y; return D;
    },
    /* The well w gets hold of the shadow d. fight: how long it still runs against it, in seconds. */
    wellTake(d, w, fight = 0.5) { d.spin = { w, t: 0, x: w.x, y: w.y, fight, T: (w.T || 2) * (0.86 + 0.14 * Math.random()) }; d.pull = Math.max(d.pull || 0, 0.14); d.sink = 0; d.blown = 0; },
    /* It is carried. Gives back true when it goes over the edge. */
    wellRide(d, dt) {
      const s = d.spin, w = s.w; d.x += w.x - s.x; d.y += w.y - s.y; s.x = w.x; s.y = w.y; s.t += dt; const age = clamp(s.t / s.T, 0, 1), run = s.fight > 0 ? clamp(1 - s.t / s.fight, 0, 1) : 0, D = this.wellStep(d, w, dt, age, run);
      d.a += turn(Math.atan2(d.vy, d.vx) - d.a) * Math.min(1, dt * 14); d.pull = clamp(0.2 + s.t * 2.2, 0.2, 1); d.sink = clamp((w.r * 1.5 - D) / (w.r * 0.9), 0, 1); return D < w.r * 0.66 || s.t > s.T;
    },
    /* Nobody may hang on something that is not there any more (a boost broke it, or it has left the road). */
    wellCheck() { for (const d of this.darts) if (d.spin && d.spin.w !== this.hole && d.spin.w !== this.joy && !this.perils.includes(d.spin.w)) this.wellDrop(d.spin.w); },
    /* What it held is free again (the well is gone). */
    wellDrop(w) { for (const d of this.darts) if (d.spin && d.spin.w === w) { d.spin = null; d.pull = d.sink = 0; const v = Math.hypot(d.vx, d.vy) || 1, k = Math.min(1, 300 / v); d.vx *= k; d.vy *= k; if (!d.kind) { d.s = v * k; d.a = Math.atan2(d.vy, d.vx); } } },

    /* ---- the boost Hole ---- */
    holeStep(dt) {
      const h = this.hole, far = 350 + 70 * this.power_('hole'), { darts } = this; h.t += dt; h.gulp = Math.max(0, h.gulp - dt * 3.2); h.r += (34 + Math.min(16, h.n * 1.2) - h.r) * Math.min(1, dt * 6); h.gm = 1.75e7 * clamp(h.t * 2.6, 0.3, 1); h.sense = 1; h.T = 1.9; this.holeN = h;
      for (const d of darts) { if (d.gone || !d.in || d.seg || d.stuck || d.lick) continue; const x = d.x - h.x, y = d.y - h.y, D = Math.hypot(x, y) || 1;
        if (d.kind === 'king') { /* he is too heavy: he leans against it and loses a little ground */ if (D < far) { const v = 46 * (1 - D / far) * (1 + 0.6 * Math.sin(h.t * 5)) * dt; d.x -= x / D * v; d.y -= y / D * v; d.tug = 1 - D / far; } if (D < 70) this.smack(d, 'hole'); continue; }
        if (d.spin) { if (d.spin.w === h && this.wellRide(d, dt) && h.t > 0.3) { h.n++; h.gulp = 1; h.bite = Math.atan2(d.y - h.y, d.x - h.x); this.kill(d, 'hole', 9); this.ev.push({ k: 'gulp', x: h.x, y: h.y, n: h.n, a: h.bite }); } continue; }
        if (D > far) { d.pull = 0; continue; } /* further out the ground itself flows in and takes them along, however they run */
        const k = 1 - D / far, v = 80 + 420 * k; d.pull = Math.min(0.5, k * 0.9); d.x -= x / D * v * dt; d.y -= y / D * v * dt; const q = 1 - Math.min(1, dt * (0.6 + 1.6 * k)); d.vx *= q; d.vy *= q; if (D < 205) { d.vx -= x / D * v * 0.8 + y / D * 130; d.vy -= y / D * v * 0.8 - x / D * 130; this.wellTake(d, h, 0.34); } }
      for (const b of this.booms) if (!b.gone && !b.done && Math.hypot(b.x - h.x, b.y - h.y) < 120) this.kill(b, 'hole', 12); for (const w of this.walls) if (!w.gone && Math.abs(w.y - h.y) < 50) this.kill(w, 'hole', 6);
      for (const q of this.perils) if (!q.gone && !q.great && !q.split && !q.hold && q.r && !['tide', 'comet', 'bolt', 'crack', 'log'].includes(q.kind) && Math.hypot(q.x - h.x, q.y - h.y) < h.r + q.r + 14) { this.wellDrop(q); this.kill(q, 'hole', 12); h.n++; h.gulp = 1; this.ev.push({ k: 'gulp', x: h.x, y: h.y, n: h.n }); } /* even a planet */
    },
    /* It has had enough: what it still holds goes in with it, and all it has eaten comes out as coins in a spiral. */
    holeEnd() { const h = this.hole; for (const d of this.darts) { if (d.spin && d.spin.w === h) { d.spin = null; d.gone = true; h.n++; this.add(1); } if (d.pull) d.pull = 0; } this.hole = null; this.ev.push({ k: 'holeOut', x: h.x, y: h.y, n: h.n }); if (h.n) this.spiral(h.x, h.y, Math.min(22, 3 + h.n), 1); },
    /* Coins thrown out of a turning thing: each a little later on the turn and a little further. */
    spiral(x, y, n, s = 1, late = 0.3) { const a0 = this.rnd(0, 6); for (let i = 0; i < n && this.stars.length < 44; i++) { const a = a0 + s * i * 0.72, v = 110 + 250 * Math.sqrt((i + 1) / n), c = Math.cos(a), q = Math.sin(a); this.stars.push({ x: x + c * 8, y: y + q * 8, t: -late - i * 0.014, row: -1, hop: 0.75, vx: c * v - q * s * v * 0.75, vy: q * v + c * s * v * 0.75 }); } },

    /* ---- Sea: the whirlpool. Far out they still swim as they like, only the water carries them. Nearer in it has them ---- */
    whirlStep(q, d_) {
      q.gm = q.R * 62000; q.sense = -1; q.T = 1.7;
      for (const d of this.darts) { if (d.gone || !d.in || d.food || d.seg || d.kind === 'king' && q.t < 2) continue; if (d.spin) { if (d.spin.w === q && this.wellRide(d, d_)) { d.spin = null; d.sunk = 1; this.eat(d, q); } continue; }
        const x = q.x - d.x, y = q.y - d.y, D = Math.hypot(x, y) || 1; if (D > q.R) continue; const k = 1 - D / q.R; if (d.kind === 'king') { if (D < q.r + d.r * 0.5) { this.eat(d, q); q.gone = true; } continue; }
        const u = (70 + 250 * k) * d_, v = 170 * k * d_; d.x += x / D * u - y / D * v; d.y += y / D * u + x / D * v; if (!HUNTS[d.kind]) { d.a += clamp(turn(Math.atan2(y, x) - d.a), -2.4 * k * d_, 2.4 * k * d_); d.vx = Math.cos(d.a) * d.s; d.vy = Math.sin(d.a) * d.s; }
        if (D < q.r + d.r * 0.5) { this.eat(d, q); continue; } if (D < q.R * 0.66 && !d.stuck && !d.lick && !(d.stun > 0)) { d.vx -= y / D * 90; d.vy += x / D * 90; this.wellTake(d, q, 0.5); } }
      if (q.gone) this.wellDrop(q);
    },

    /* ---- Space: a planet pulls a flying shadow as a real one does: it falls in, or it swings round and leaves faster than it came. Hunters steer, so it only bends their way ---- */
    planetPull(q, d, d_) {
      const x = q.x - d.x, y = q.y - d.y, D = Math.hypot(x, y) || 1, k = clamp(1 - (D - q.r) / q.R, 0, 1), edge = Math.min(1, k * 4), g = q.R * 33000 / (D * D + 160) * edge; d.heat = Math.max((d.heat || 0) * 0.9, clamp(1 - (D - q.r - d.r) / 34, 0, 1));
      if (d.kind === 'king') return k; if (HUNTS[d.kind]) { const b = Math.sin(turn(Math.atan2(y, x) - d.a)) * 3 * k * d_, c = Math.cos(b), s = Math.sin(b), vx = d.vx; d.a += b; d.vx = vx * c - d.vy * s; d.vy = vx * s + d.vy * c; d.x += x / D * g * 0.10 * d_; d.y += y / D * g * 0.10 * d_; if (k > 0.45) d.slung = this.t + 1.1; return k; }
      const s0 = d.s0 || (d.s0 = d.s), n = D < 70 ? 2 : 1; for (let i = 0; i < n; i++) { d.vx += x / D * g * d_ / n; d.vy += y / D * g * d_ / n; } const v = Math.hypot(d.vx, d.vy) || 1, top = s0 * (D < q.r + 60 ? 1.75 : 1.4), m = v > top ? 1 + (top / v - 1) * Math.min(1, d_ * 14) : v < s0 * 0.7 ? s0 * 0.7 / v : 1; d.vx *= m; d.vy *= m; d.s = v * m; d.a = Math.atan2(d.vy, d.vx); if (k > 0.45) d.slung = this.t + 1.1; return k;
    },
  });
  void LANDS;
})(typeof module === 'undefined' ? { Drift, clamp, HUNTS, LANDS } : require('./game.js'));
