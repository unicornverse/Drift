"use strict";
/* JOY, part a: see joy.js. Space: swing round a small black hole until it is so full that it bursts. Sea: surf on a great swell. */
(D => {
  const { JOY, clamp, HUNTS } = D, turn = z => z - Math.round(z / 6.283185307) * 6.283185307;

  /* ---- SPACE. A small black hole opens before you, with a ring of stars round it: the way for your finger. What you come near falls into the hole, star after star, each a note higher, and the gas glows brighter. The shadows that hunt you fly into it too. Ring full: a new one, closer set. At the end it falls into itself and bursts: a ring of light clears the road, and it rains coins.
     h: in, spin, fall, boom. R: the ring. lit 0 to 1: how full it is. */
  JOY.space = {
    aim(g, q) { if (q.h !== 'spin') return null; const o = q.a + q.sense * 0.75; return [q.x + Math.cos(o) * q.R, q.y + Math.sin(o) * q.R]; }, /* where a player wants to be, for the bots and films */
    T: 12, WANT: 44,
    make: function (g, h) { const { W, H, p } = g, x = clamp(W / 2 + g.rnd(-26, 26), 132, W - 132), y = clamp(p.y - 130, H * 0.36, H * 0.56); return { h: 'in', x, y, R: clamp(W * 0.255, 84, 116), r: 15, gm: 9e6, sense: p.x < x ? 1 : -1, T_: 7.2 + 0.25 * Math.min(4, h), dust: [], rings: 0, got: 0, lit: 0, flash: 0, bite: 0, foeT: 0.5, lap: 0, a: Math.atan2(p.y - y, p.x - x), w: 0, hT: 0, set: 0, turnTo: 1 }; },
    ring: function (g, q) { const n = 13 + 3 * q.rings, a0 = q.a + q.sense * 0.5; for (let i = 0; i < n; i++) q.dust.push({ a: a0 + q.sense * i / n * 6.2832, t: -0.2 - i * 0.022, on: 0, x: 0, y: 0, vx: 0, vy: 0, i }); q.rings++; q.newT = q.t; },
    step: function (g, q, dt, d_) {
      const { p, darts, W, H } = g; q.hT += d_; q.flash = Math.max(0, q.flash - dt * 3.4); q.lit += (Math.min(1, q.got / this.WANT) - q.lit) * Math.min(1, dt * 5); q.turnTo = q.sense; q.gm = 9e6 + 6e6 * q.lit;
      { const a = Math.atan2(p.y - q.y, p.x - q.x), e = turn(a - q.a); q.a = a; q.w += (e / dt - q.w) * Math.min(1, dt * 7); if (!q.set && Math.abs(q.w) > 1 && q.h === 'spin' && !q.got) q.sense = q.w < 0 ? -1 : 1; if (q.h === 'spin') q.lap += Math.abs(e); }
      if (q.h === 'in') { if (q.hT > 0.35) { q.h = 'spin'; q.hT = 0; this.ring(g, q); } return; }
      if (q.h === 'spin') {
        let free = 0; for (const o of q.dust) { o.t += d_; if (o.on) { const D = g.wellStep(o, q, d_, clamp(o.on / 1.1, 0, 1)); o.on += d_; if (D < q.r * 1.1 || o.on > 1.2) { o.gone = 1; q.got++; q.flash = Math.max(q.flash, 0.55); q.bite = Math.atan2(o.y - q.y, o.x - q.x); } continue; }
          free++; o.a += q.sense * 0.34 * d_; const k = clamp(o.t * 3, 0, 1); o.x = q.x + Math.cos(o.a) * q.R * (1.35 - 0.35 * k); o.y = q.y + Math.sin(o.a) * q.R * (1.35 - 0.35 * k); if (o.t > 0 && Math.hypot(o.x - p.x, o.y - p.y) < 42) { o.on = 0.001; q.set = 1; const c = Math.cos(o.a), s = Math.sin(o.a), v = 250; o.vx = -s * q.sense * v - c * 60; o.vy = c * q.sense * v - s * 60; g.joyTick(q, o.x, o.y, q.n % 6 === 5 ? 1 : 0); } }
        q.dust = q.dust.filter(o => !o.gone); if (!free && q.rings < 4) { g.ev.push({ k: 'joy', place: 'space', n: q.n, x: q.x, y: q.y, ring: 1 }); this.ring(g, q); }
        /* the shadows come from ahead and from behind you, and the hole has them all */
        q.foeT -= d_; if (q.foeT <= 0 && q.t < q.T_ - 0.9) { q.foeT = clamp(1.05 - 0.08 * g.heat - 0.05 * q.t, 0.42, 1); if (g.hunters('chase') < 3) g.hunt('chase', g.rnd(0.1, 0.9) * W, -14); g.fall(clamp(q.x + g.one([-1, 1]) * g.rnd(50, 150), 20, W - 20), g.speed(g.heat) * 0.9); }
        for (const d of darts) { if (d.gone || !d.in || d.seg || d.kind === 'king' || d.stuck || d.lick || d.food) continue; if (d.spin) { if (d.spin.w === q && g.wellRide(d, d_)) this.eat(g, q, d); continue; } const x = q.x - d.x, y = q.y - d.y, D = Math.hypot(x, y) || 1; if (D < q.R + 34 + 26 * q.lit) { d.vx += x / D * 60 - y / D * 70 * -q.sense * -1; d.vy += y / D * 60 + x / D * 70 * -q.sense; g.wellTake(d, q, 0.3); } }
        if (q.t > q.T_ || q.rings === 4 && !free) { q.h = 'fall'; q.hT = 0; for (const o of q.dust) if (!o.on) { o.on = 0.6; o.vx = o.vy = 0; } } return; }
      if (q.h === 'fall') { /* everything goes in at once, silence, and then */ for (const o of q.dust) { g.wellStep(o, q, d_, 1); if (Math.hypot(o.x - q.x, o.y - q.y) < q.r) o.gone = 1; } q.dust = q.dust.filter(o => !o.gone); for (const d of darts) if (!d.gone && d.spin && d.spin.w === q && (g.wellRide(d, d_ * 1.6))) this.eat(g, q, d);
        if (q.hT > 0.5) { const much = clamp(q.got / this.WANT * 1.1, 0.12, 1); q.h = 'boom'; q.hT = 0; q.much = much; q.dust = []; g.wellDrop(q); g.joyWin(q, q.x, q.y, much, 150); g.spiral(q.x, q.y, 4 + Math.round(6 * much), q.sense, 0.02); for (let i = 0; i < Math.round(12 * much) && g.stars.length < 44; i++) g.stars.push({ x: g.rnd(24, W - 24), y: -16 - i * 15, t: 0, row: -1 }); } return; }
      /* the ring of light runs over the whole road and takes them along */
      const R = 1050 * (1 - Math.pow(1 - clamp(q.hT / 0.9, 0, 1), 2)) * (0.45 + 0.55 * q.much); q.shock = R; for (const d of darts) if (!d.gone && d.in && !d.seg && d.kind !== 'king' && Math.hypot(d.x - q.x, d.y - q.y) < R) g.kill(d, 'joy', 6); for (const b of g.booms) if (!b.gone && !b.done && Math.hypot(b.x - q.x, b.y - q.y) < R) g.kill(b, 'joy', 6); if (q.hT > 0.95) q.over = 1; void H;
    },
    eat: function (g, q, d) { d.spin = null; d.gone = true; d.sunk = 1; q.got += 1; q.flash = 1; q.bite = Math.atan2(d.y - q.y, d.x - q.x); g.did.place = (g.did.place || 0) + 1; g.mark('break'); g.joyTick(q, q.x, q.y, q.n % 2); },
  };

  /* ---- SEA. A great swell comes up the road from behind and lifts you. Stay on its crest and you surf: the road runs faster and faster, your bow wave rolls up every shadow in your way, and the coins lie along the crest. Its highest place wanders from side to side: there you are fastest. At the top of the screen it breaks.
     y: its crest in the middle, px: where its highest place is, ride 0 to 1: how well you stand on it. */
  JOY.sea = {
    aim(g, q) { return q.h === 'up' ? [q.px, q.crest(q.px) - q.up] : null; },
    T: 11, UP: 8,
    make: function (g, h) { return { h: 'in', y: g.H + 70, px: clamp(g.p.x, 90, g.W - 90), pv: 0, ph: g.rnd(0, 6), side: g.one([-1, 1]), A: 9, hump: 0, ride: 0, on: 0, all: 0, tickT: 0.3, foeT: 0.2, coinT: 0.3, roll: [], up: this.UP, v: 0, slow: 62 + 3 * Math.min(4, h), crest(x) { const d = (x - this.px) / 82; return this.y + this.A * Math.sin(x * 0.0165 + this.ph) - this.hump * Math.exp(-d * d); } }; },
    step: function (g, q, dt, d_, go) {
      const { p, darts, W, H } = g; q.ph += 1.5 * d_; for (const o of q.roll) { o.t += d_; o.x += o.v * d_; } q.roll = q.roll.filter(o => o.t < o.l); void go;
      const roll = d => { d.gone = true; d.sunk = 1; if (q.roll.length < 14) q.roll.push({ x: d.x, y: d.y, t: 0, l: 0.95, r: d.r, v: (q.px < d.x ? 1 : -1) * g.rnd(20, 70), a: g.rnd(0, 6) }); g.did.place = (g.did.place || 0) + 1; g.mark('break'); g.joyTick(q, d.x, d.y, q.n % 6 === 0 ? 1 : 0); };
      if (q.h === 'boom') { q.hT += d_; for (const s of g.stars) if (s.surf) { s.surf = 0; s.stay = 0; s.hop = 0.7; s.vx = g.rnd(-90, 90); s.vy = g.rnd(40, 260); } if (q.hT > 0.9) q.over = 1; return; }
      const near = Math.abs(p.y - (q.crest(p.x) - q.up)), on = near < 46 && q.h === 'up' ? 1 : 0, best = on ? clamp(1.3 - Math.abs(p.x - q.px) / 110, 0, 1) : 0; q.ride += ((on ? 0.6 + 0.4 * best : 0) - q.ride) * Math.min(1, dt * (on ? 4 : 3)); q.best = best; q.hump += ((q.h === 'up' ? 46 : 16) - q.hump) * Math.min(1, dt * 2);
      if (q.h === 'in') { const to = p.y + 16; q.v += ((to - q.y) * 7 - q.v * 4.6) * d_; q.v = Math.max(q.v, -620); q.y += q.v * d_; if (q.y < to + 14) { q.h = 'up'; g.ev.push({ k: 'joy', place: 'sea', n: 1, x: p.x, y: p.y, lift: 1 }); } }
      else { q.all += d_; q.on += on * d_ * (0.55 + 0.45 * best); q.v += (-(q.slow + 7 * q.all) - q.v) * Math.min(1, d_ * 1.8); q.y += q.v * d_; /* the highest place wanders, turns at the edges, and is never far from you */ q.pv += ((q.side * (62 + 8 * q.all)) - q.pv) * Math.min(1, d_ * 2.2); q.px += q.pv * d_; if (q.px > W - 74 && q.side > 0 || q.px < 74 && q.side < 0) q.side = -q.side;
        if (on) { g.road += (150 + 34 * q.all) * d_ * 1.9 * (0.6 + 0.4 * best); g.road = Math.min(g.road, 430); q.tickT -= d_ * (0.7 + 0.8 * best); if (q.tickT <= 0) { q.tickT = clamp(0.46 - 0.03 * q.all, 0.2, 0.46); g.joyTick(q, p.x, p.y - 10, 0); } } }
      q.foeT -= d_; if (q.foeT <= 0 && q.y > H * 0.3) { q.foeT = clamp(0.62 - 0.05 * g.heat - 0.02 * q.all, 0.3, 0.62) * (on ? 1 : 2.4); const v = g.speed(g.heat); g.fall(on ? clamp(p.x + g.rnd(-120, 120), 16, W - 16) : p.x < W / 2 ? g.rnd(W * 0.6, W - 16) : g.rnd(16, W * 0.4), v); /* only who surfs gets them on his way */ if (g.rnd(0, 1) < 0.5) g.fall(g.rnd(16, W - 16), v * 0.85); if (on && g.hunters('chase') < 2) g.hunt('chase', g.rnd(0.1, 0.9) * W, -14); }
      q.coinT -= d_; if (q.coinT <= 0 && q.h === 'up' && g.stars.length < 30) { q.coinT = 0.36; const s = q.side; g.stars.push({ x: clamp(q.px + s * g.rnd(26, 120), 16, W - 16), y: 0, t: -0.05, stay: 1, surf: 1, row: -1, life: 3.2 }); } for (const s of g.stars) if (s.surf && !s.fly) { s.x = clamp(s.x - Math.sign(s.x - q.px) * 16 * d_, 14, W - 14); s.y = q.crest(s.x) - 22; }
      for (const d of darts) { if (d.gone || !d.in || d.seg || d.kind === 'king' || d.food || d.spin) continue; const c = q.crest(d.x); if (d.y > c - 4 && d.y < c + 90 || on && Math.hypot(d.x - p.x, (d.y - p.y) * (d.y < p.y ? 0.8 : 1)) < 58 + 14 * best) roll(d); }
      if (on) g.grace = Math.max(g.grace, 0.12); if (q.h === 'up' && (q.y < H * 0.22 || q.t > q.T - 1.2)) { const much = clamp(q.on / Math.max(1, q.all) * 1.25, 0.1, 1); q.h = 'boom'; q.hT = 0; q.much = much; g.joyWin(q, clamp(p.x, 60, W - 60), q.y + 24, much, 200); for (let i = 0; i < Math.round(10 * much) && g.stars.length < 44; i++) { const x = W * (i + 0.5) / 10; g.stars.push({ x, y: q.crest(x), t: -0.04 * Math.abs(i - 5), row: -1, hop: 0.9, vx: g.rnd(-50, 50), vy: g.rnd(120, 420) }); } }
    },
  };
  void HUNTS;
})(typeof module === 'undefined' ? { Drift, JOY, clamp, HUNTS } : require('./game.js'));
