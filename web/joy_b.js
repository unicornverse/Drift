"use strict";
/* JOY, part b: see joy.js. Their looks: at_joy_b.js. Three different things to do:
   Field  the dandelions. Brush through a head and its seeds fly with you, a swarm that trails behind your finger like a scarf in the wind. Swing it and it sweeps shadows away. At the end it winds round you, bursts, and its seeds are coins.
   Storm  the charge. Lightning jumps into you. Come near shadows (never touch them) and it jumps on, from one to the next, further each time. Each jump loads you again; wait too long and it goes out. At the end the great one comes down and runs through all of them.
   Lava   the vents. Round places swell and glow. Glide over one and it throws you up. In the air nothing can touch you; where you come down it burns. Come down on the next one and you fly higher. The last one is an eruption.
   aim: where somebody who knows it would go (only for the bots of tools/checks/joy.js). ev joyFx: a sound (snd, arg), a shake (sh) and what the hand feels (buzz), nothing else. */
(D => {
  const { Drift, JOY, clamp } = D, HALF = Math.PI / 2, TAU = Math.PI * 2, { hypot, sin, cos, min, max, atan2, abs, exp } = Math;
  const soft = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, still = (d, k) => { d.blown = 0.1; d.vx *= k; d.vy *= k; }, live = d => !d.gone && d.in && d.kind !== 'king' && !d.seg && !d.boss;
  const say = (g, x, y, snd, sh = 0, buzz = 0, arg) => g.ev.push({ k: 'joyFx', x, y, snd, arg, sh, buzz });
  /* Breaks it, and it flies off in the direction a. */
  const sweep = (g, d, how, a) => { const n = g.ev.length; g.kill(d, how, 8); if (a !== undefined) for (let i = n; i < g.ev.length; i++) if (g.ev[i].k === 'pop') g.ev[i].a = a; return d.gone; };
  /* A group that flies in close order. It comes over the edge at x, y and passes beside you: to tx, ty. form: what it looks like. */
  const FORMS_ = [(i, n) => [(i - (n - 1) / 2) * 30, abs(i - (n - 1) / 2) * -24], (i, n) => [34 * cos(i / n * TAU), 30 * sin(i / n * TAU)], (i, n) => [22 * sin(i * 1.15), -i * 30], i => [(i % 2 ? 1 : -1) * (14 + 10 * (i >> 1)), -(i >> 1) * 34]];
  const flock = (g, x, y, tx, ty, v, n, f, more) => { const a = atan2(ty - y, tx - x), c = cos(a - HALF), s = sin(a - HALF), F = FORMS_[f % 4]; for (let i = 0; i < n; i++) { const [u, w] = F(i, n); g.dart(x + u * c - w * s, y + u * s + w * c, a, v, 6.5, { form: 1, ...more }); } };
  /* It begins: what is left of the wave lets go of you, and the road belongs to the joy. */
  const open_ = g => { g.grace = max(g.grace, 0.9); for (const d of g.darts) if (!d.gone && d.kind && d.kind !== 'king' && !d.seg && !d.boss && d.h !== 'tired') { d.h = 'tired'; d.hT = 0; } for (const A of [g.booms, g.walls]) for (const o of A) if (!o.gone && !o.done) g.kill(o, 'wind', 1); for (const o of g.perils) if (!o.gone && !o.great && !o.split && o.kind !== 'tide' && o.kind !== 'comet') g.kill(o, 'wind', 1); };
  /* No longer than it must be: the clock of the waves goes on, and then half a second of calm. */
  const end = (g, q) => { q.over = 1; g.quiet = max(g.quiet, 0.55); };

  // ---------- Field: the dandelions ----------
  const KNOTS = 11, KNOT = 17, SEEDS = 40, LIFT = 0.5; /* the line the swarm hangs on: a light rope in the wind */
  JOY.field = {
    T: 8.6,
      make(g, h) {
      const { p, W } = g, s = p.x < W / 2 ? 1 : -1, rope = [];
      for (let i = 0; i < KNOTS; i++) rope.push({ x: p.x, y: p.y + i * 3, ox: p.x, oy: p.y + i * 3 }); const q = { heads: [], all: 0, seeds: [], rope, next: 0.25, g_: 0, up: 0, hot: h, side: s, A: g.rnd(0.24, 0.34) * W, w: g.rnd(0.8, 1.2), i: 0, x: clamp(p.x + s * 40, 50, W - 50), y: p.y - 124, last: g.rnd(5.2, 5.8) }; while (q.y > -30) this.grow(g, q); open_(g); return q;
    },
      aim(g, q) { if (q.up) return null; let b = null, m = 1e9; for (const o of q.heads) if (!o.hit && o.t > 0 && o.y < g.p.y + 70) { const D_ = hypot(o.x - g.p.x, (o.y - g.p.y) * 1.3); if (D_ < m) { m = D_; b = o; } } return b && b.y > g.p.y - 330 ? [b.x, max(b.y, g.H * 0.4)] : null; },
    /* The next head, further up the road, on the other side. Later every second one has a small neighbour: one for you, one for the tail. */
      grow(g, q) { const { W } = g, i = q.i++, x = q.x, y = q.y, t = y > -30 ? -0.09 * i : 0.6, o = (x, y, r, side) => { q.heads.push({ x, y, t, r, s: i * 7 + side * 3 + (g.ids % 9), lean: 0, leanV: 0, hit: 0, side }); q.all++; }; o(x, y, 27 + 3 * (i % 3), 0); if (i % 3 === 2) o(clamp(x + (x < W / 2 ? 1 : -1) * 112, 38, W - 38), y + 26, 23, 1); q.x = clamp(clamp(W / 2 + q.side * q.A * 1.5 * sin((i + 1) * q.w + 0.5), 46, W - 46), x - 132, x + 132); q.y -= max(136, 166 - 4 * i); },
    /* The seeds of a head are free. a: the way you flew through it. */
      burst(g, q, o, a, v) {
      o.hit = o.t; const n = min(SEEDS - q.seeds.length, 5 + (o.r > 28 ? 1 : 0)); for (let i = 0; i < n; i++) { const b = a + (i - (n - 1) / 2) * 0.62 + g.rnd(-0.2, 0.2), w = g.rnd(150, 290) + v * 0.22, j = q.seeds.length; q.seeds.push({ x: o.x + cos(b) * o.r * 0.7, y: o.y + sin(b) * o.r * 0.7, vx: cos(b) * w, vy: sin(b) * w - 30, t: 0, u: 0, f: g.rnd(0.16, 0.34), ph: j * 2.39996, w: 0.35 + 0.65 * Math.sqrt((j * 0.618) % 1), s: 0.82 + 0.36 * ((j * 0.37) % 1), i: j }); }
      for (const d of g.darts) if (live(d) && hypot(d.x - o.x, d.y - o.y) < o.r + 30) sweep(g, d, 'wind', atan2(d.y - o.y, d.x - o.x)); g.joyTick(q, o.x, o.y, 1);
    },
      step(g, q, dt, d_, go) {
      const { p, W, H } = g, { seeds, rope, heads } = q, S = seeds.length, vx = clamp(g.pv.x || 0, -1500, 1500), vy = clamp(g.pv.y || 0, -1500, 1500);
      q.y += go; if (q.y > -44 && q.t < q.last && !q.up) this.grow(g, q); for (const o of heads) { o.t += d_; o.y += go; if (o.hit) continue; /* your wind comes before you: it leans away, and back */ const dx = o.x - p.x, dy = o.y - p.y, R = hypot(dx, dy) || 1, near = clamp(1 - (R - 30) / 90, 0, 1); o.leanV += ((clamp(vx / 900, -1, 1) * near + near * 0.35 * dx / R - o.lean) * 190 - o.leanV * 13) * dt; o.lean += o.leanV * dt; if (o.t < 0.12 || q.up || o.y < 20) continue;
        if (R < o.r + 13) { this.burst(g, q, o, hypot(vx, vy) > 60 ? atan2(vy, vx) : -HALF, min(900, hypot(vx, vy))); continue; } let n = 0; if (S > 7) for (const e of seeds) if (e.f <= 0 && hypot(e.x - o.x, e.y - o.y) < o.r + 4 && ++n > 2) { this.burst(g, q, o, atan2(e.vy, e.vx), min(900, hypot(e.vx, e.vy))); break; } }
      /* the rope: each knot has its own weight, the air holds it back and the wind of the road draws it down; then each is pulled to the one before it */
      const drag = exp(-dt * 3.4), wind = 620 * dt * dt; rope[0].x = p.x; rope[0].y = p.y + 8; for (let i = 1; i < KNOTS; i++) { const k = rope[i], mx = (k.x - k.ox) * drag, my = (k.y - k.oy) * drag; k.ox = k.x; k.oy = k.y; k.x += mx + sin(g.t * 2.3 - i * 0.55) * 26 * dt * i / KNOTS; k.y += my + wind; } for (let r = 0; r < 3; r++) for (let i = 1; i < KNOTS; i++) { const a = rope[i - 1], b = rope[i], dx = b.x - a.x, dy = b.y - a.y, l = hypot(dx, dy) || 1, L = KNOT; if (l > L) { const f = (l - L) / l, m = i === 1 ? 1 : 0.72; b.x -= dx * f * m; b.y -= dy * f * m; if (i > 1) { a.x += dx * f * (1 - m); a.y += dy * f * (1 - m); } } }
      const long = clamp(S / 28, 0.45, 1) * (KNOTS - 1.01), wide = 9 + 0.52 * S, U = q.up ? q.t - q.up : 0;
      if (q.up && !q.won) { /* they wind round you: closer, so faster */ const u = U / LIFT, R = 74 - 42 * soft(u); q.turn = (q.turn || 0) + dt * 620 / R; for (const e of seeds) { const a = e.ph + q.turn, r = R * (0.72 + 0.42 * e.w), tx = p.x + cos(a) * r, ty = p.y + sin(a) * r * 0.9 - 14 * soft(u), k = 1 - exp(-dt * (7 + 26 * u)), x0 = e.x, y0 = e.y; e.x += (tx - e.x) * k; e.y += (ty - e.y) * k; e.vx = (e.x - x0) / dt; e.vy = (e.y - y0) / dt; e.t += dt; } g.grace = max(g.grace, 0.12); if (u >= 1) this.free(g, q); }
      else for (let i = 0; i < S; i++) { const e = seeds[i]; e.t += dt; if (q.won) { e.vx *= exp(-dt * 2.2); e.vy = e.vy * exp(-dt * 2.2) + (go / dt * 0.6) * dt * 2.2; e.x += e.vx * dt; e.y += e.vy * dt; continue; } if ((e.f -= dt) > 0) { const z = exp(-dt * 2.6); e.vx *= z; e.vy *= z; e.x += e.vx * dt; e.y += e.vy * dt + go * 0.4; continue; }
        /* its place in the swarm: along the rope, turning round it, and the air of the others */ const at = (i + 0.6) / S * long, j = at | 0, f = at - j, a = rope[j], b = rope[j + 1], dx = b.x - a.x, dy = b.y - a.y, l = hypot(dx, dy) || 1, o = e.ph + g.t * (3.1 - 1.3 * f - 0.12 * j), wd = wide * (0.5 + 0.7 * sin(min(1, (at + 0.9) / (long + 0.5)) * 2.6)) * e.w, c = cos(o) * wd; e.z = sin(o); const tx = a.x + dx * f - dy / l * c, ty = a.y + dy * f + dx / l * c + sin(o * 0.7) * 5, k = (150 - 74 * at / KNOTS) * clamp(-e.f * 3.5, 0.12, 1), m = 1.1 * Math.sqrt(k); let ax = (tx - e.x) * k - (e.vx - (b.x - b.ox) / dt * 0.45) * m, ay = (ty - e.y) * k - (e.vy - (b.y - b.oy) / dt * 0.45) * m;
        for (let n = i + 1; n < S && n < i + 5; n++) { const w = seeds[n], sx = e.x - w.x, sy = e.y - w.y, D_ = sx * sx + sy * sy; if (D_ < 324 && D_ > 0.01) { const r = Math.sqrt(D_), z = (18 - r) / r * 60; ax += sx * z; ay += sy * z; w.vx -= sx * z * dt; w.vy -= sy * z * dt; } }
        ax += 150 * sin(g.t * 5.1 + e.ph * 3 + e.y * 0.02); ay += 120 * cos(g.t * 4.3 + e.ph * 5 + e.x * 0.02); e.vx += ax * dt; e.vy += ay * dt; const v = hypot(e.vx, e.vy); if (v > 1700) { e.vx *= 1700 / v; e.vy *= 1700 / v; } e.x += e.vx * dt; e.y += e.vy * dt; }
      /* what gets into the swarm is lifted and thrown away in the direction of its swing */
      if (S && !(q.up && !q.won)) for (const d of g.darts) { if (!live(d)) continue; const R = d.r + 13; if (abs(d.x - p.x) > 320) continue; let n = 0, ex = 0, ey = 0; for (const e of seeds) { const x = e.x - d.x, y = e.y - d.y; if (x < R && x > -R && y < R && y > -R) { n++; ex += e.vx; ey += e.vy; if (n > 3) break; } } if (n > 1 || n && hypot(ex, ey) > 260) { const a = atan2(ey / n - 40, ex / n); for (const e of seeds) { const x = e.x - d.x, y = e.y - d.y, D_ = hypot(x, y) || 1; if (D_ < 34) { e.vx += x / D_ * 170; e.vy += y / D_ * 170; } } sweep(g, d, 'wind', a); } }
      /* shadows that the tail can take: hunters run into it behind you, the others fall beside your way */
      if (!q.up && q.t > q.next && q.t < q.last) { const h = q.hot, k = q.g_++, s = k % 2 ? q.side : -q.side, v = clamp(g.speed(h) * 0.86, 150, 290); q.next += clamp(1.12 - 0.1 * h, 0.8, 1.15); if (k % 3 === 2 && S > 8) { const n = h > 2.2 ? 3 : 2; for (let i = 0; i < n; i++) g.hunt('chase', i % 2 ? W + 12 : -12, clamp(p.y - 250 + i * 46, 70, H * 0.6), { hD: 2.5 }); } else { /* beside the row of heads, where the tail gets them when you swing round */ const L = heads.slice(-3); let x = 0, m = -1; for (let i = 0; i < 7; i++) { const u = g.rnd(46, W - 46); let D_ = 1e9; for (const o of L) D_ = min(D_, abs(o.x - u)); if (D_ > m) { m = D_; x = u; } } flock(g, x, -16, x + s * 8, H, v, 3 + Math.round(min(3, 1 + h)), m > 110 ? k + q.i : 2); } }
      const left = heads.some(o => !o.hit && o.y < p.y + 90 && o.y > -30); if (!q.up && (q.t > 7.1 || q.t > q.last && !left)) { if (!q.n) return end(g, q); q.up = q.t; say(g, p.x, p.y, 'swell', 0, 'grow'); }
      if (q.won && U > LIFT + 0.75) end(g, q);
    },
    /* The swarm bursts: all near you is swept away, and its seeds become coins. */
      free(g, q) { const { p } = g, S = q.seeds.length, much = clamp((q.n - 1) / 8, 0.12, 1), n = min(14, 2 + (S >> 1)); g.joyWin(q, p.x, p.y, much, 0); for (const e of q.seeds) { const a = atan2(e.y - p.y, e.x - p.x) + 0.5, v = 420 + 300 * e.w; e.vx = cos(a) * v; e.vy = sin(a) * v - 90; e.f = 0; e.t = 0; } for (let i = 0; i < n && g.stars.length < 44; i++) { const e = q.seeds[i * 2 % S]; e.coin = 1; g.stars.push({ x: e.x, y: e.y, t: -0.1, row: -1, hop: 0.34 + 0.03 * i, vx: e.vx * 0.9, vy: e.vy * 0.9, home: 1 }); } const R = 190 + 200 * much; for (const d of g.darts) if (live(d) && hypot(d.x - p.x, d.y - p.y) < R) sweep(g, d, 'wind', atan2(d.y - p.y, d.x - p.x) + 0.4); q.R = R; say(g, p.x, p.y, 'gust', 0.3, 'gust', 0); },
  };

  // ---------- Storm: the charge ----------
  const BOLT = 0.5, HOLD = 1.0; /* when the first one comes. HOLD: everything stands still and trembles before the great one */
  JOY.storm = {
    T: 9,
      make(g, h) { open_(g); return { c: 0, cool: 0, chains: 0, arcs: [], run: [], spark: null, wave: 0, next: 0.06, hot: h, side: Math.random() < 0.5 ? 1 : -1, f: (Math.random() * 4) | 0, end: 6.3 + (Math.random() < 0.5 ? 0.5 : 0), hold: 0, hit: 0, dur: clamp(2.5 - 0.25 * h, 1.7, 2.5) }; },
    reach: q => 108 + 7 * min(6, q.chains), far: q => 0.62 + 0.38 * q.c, /* how far it jumps: less, the weaker the charge is */
      aim(g, q) { const { p } = g; if (q.hold || q.won) return null; if (q.c <= 0 && q.spark) return [q.spark.x, q.spark.y]; let b = null, m = 1e9; for (const d of g.darts) if (live(d) && !d.lit && d.y > 30 && d.y < g.H - 60) { const D_ = hypot(d.x - p.x, d.y - p.y); if (D_ < m) { m = D_; b = d; } } if (!b || m > 420) return null; const a = atan2(p.y - b.y, p.x - b.x); return [b.x + cos(a) * 84, b.y + sin(a) * 84]; },
      load(g, q, x, y, big) { q.c = 1; q.cool = big ? 0 : 0.14; q.hit = q.t; q.arcs.push({ sky: 1, x, y, t: 0, s: (q.t * 977) % 97, big }); say(g, x, y, big ? 'strike' : 'zap', big ? 0.7 : 0.3, big ? 'mine' : 'bump'); },
    /* It jumps from you to the nearest, and from there on. most: how many. */
      leap(g, q, most, R, hop) { let x = g.p.x, y = g.p.y, r = R, k = 0; const d0 = 0.05; while (k < most) { let b = null, m = r; for (const d of g.darts) if (live(d) && !d.lit && (q.won || !d.held) && d.y > 8 && d.x > 10 && d.x < g.W - 10) { const D_ = hypot(d.x - x, d.y - y); if (D_ < m) { m = D_; b = d; } } if (!b) break; b.lit = 1; q.run.push({ d: b, t: d0 * k, i: k }); x = b.x; y = b.y; r = hop; k++; } q.from = { x: g.p.x, y: g.p.y, you: 1 }; return k; },
      step(g, q, dt, d_, go) {
      const { p, W, H } = g, h = q.hot; for (const a of q.arcs) { a.t += dt; a.y += go * 0.5; if (a.y0 !== undefined) a.y0 += a.you ? 0 : go * 0.5; } while (q.arcs.length && q.arcs[0].t > 0.5) q.arcs.shift();
      if (!q.hit && q.t > BOLT && !q.c) this.load(g, q, p.x, p.y, 0);
      /* the jumps, one after the other. Who is next stands still, full of light */
      for (const o of q.run) { if (!o.done && !o.d.gone) still(o.d, exp(-dt * 14)); o.t -= dt; if (o.t > 0 || o.done) continue; o.done = 1; const { d } = o, f = q.from; if (d.gone) continue; q.arcs.push({ x0: f.x, y0: f.y, you: f.you, x: d.x, y: d.y, t: 0, s: o.i * 13.7 + q.chains * 3.1, w: q.won ? 1.5 : 1 + 0.07 * min(7, q.chains) }); q.from = { x: d.x, y: d.y }; const x = d.x, y = d.y; sweep(g, d, 'bolt'); if (o.i % 2 === 0) say(g, x, y, 'zap', 0.1); }
      if (q.run.length && q.run.every(o => o.done)) { const n = q.run.length, e = q.from; q.run = []; if (!q.won) { q.c = 1; if (n > 1) { q.chains++; g.joyTick(q, e.x, e.y, 1); } } }
      /* you lose it slowly. Gone: a spark lies near you, take it and you are charged again */
      if (!q.hold && q.c > 0) { q.cool -= dt; if (!q.run.length) { q.c = max(0, q.c - dt / q.dur); if (q.cool <= 0 && this.leap(g, q, min(10, 3 + 2 * q.chains), this.reach(q) * this.far(q), 92 + 4 * min(6, q.chains))) q.cool = 0.3; if (q.c <= 0 && !q.run.length) { say(g, p.x, p.y, 'tired', 0, 0, 0); q.spark = { x: clamp(p.x + (p.x < W / 2 ? 1 : -1) * g.rnd(80, 130), 50, W - 50), y: clamp(p.y - g.rnd(50, 110), 120, H - 80), t: -0.15 }; } } }
      if (q.spark) { const o = q.spark; o.t += dt; o.y += go * 0.35; if (q.hold) q.spark = null; else if (o.t > 0.1 && hypot(o.x - p.x, o.y - p.y) < 46) { q.spark = null; this.load(g, q, p.x, p.y, 0); } else if (o.y > H + 30) { o.y = p.y - 130; o.x = clamp(p.x + g.rnd(-90, 90), 50, W - 50); o.t = -0.1; } }
      /* the groups: from the sides and from above, in turns, always past you and never at you */
      if (!q.hold && q.t > q.next && q.t < q.end - 1.5) { const k = q.wave++, s = k % 2 ? -q.side : q.side, v = clamp(g.speed(h) * 0.94, 165, 310), n = 4 + Math.round(min(3, h * 0.9)) + (k > 3 ? 1 : 0), y = clamp(p.y - g.rnd(190, 300), 80, H * 0.5); q.next += clamp(0.95 - 0.06 * h - 0.03 * k, 0.62, 0.95); const past = s * g.rnd(112, 158); if (k % 3 < 2) flock(g, s > 0 ? W + 24 : -24, y, clamp(p.x + past, 20, W - 20), p.y - 20, v, n, q.f + k); else flock(g, clamp(p.x + past * 1.3, 50, W - 50), -18, clamp(p.x + past, 40, W - 40), H, v * 1.15, n, q.f + k); }
      /* the end: a great crowd comes in, the air holds them all, and then it strikes */
      if (!q.crowd && q.t > q.end - 1.35) { if (!q.n) { if (q.t > q.end - 0.6) end(g, q); } else { q.crowd = 1; const n = 5 + Math.round(min(2, h)); for (let i = 0; i < 2; i++) { const s = i ? 1 : -1; flock(g, s > 0 ? W + 24 : -24, clamp(p.y - 300, 90, H * 0.4), clamp(p.x - s * 30, 30, W - 30), clamp(p.y - 170, 120, H * 0.55), 270, n, q.f + i, { held: 1 }); } flock(g, clamp(p.x, 90, W - 90), -18, clamp(p.x, 90, W - 90), H, 400, n, 0, { held: 1 }); flock(g, p.x < W / 2 ? W - 60 : 60, -60, p.x < W / 2 ? W - 60 : 60, H, 470, 4, 3, { held: 1 }); } }
      if (q.crowd && !q.hold) for (const d of g.darts) if (d.held && live(d) && (d.slow = d.slow || hypot(d.x - p.x, d.y - p.y) < 165 || q.t > q.end - 0.15)) still(d, exp(-dt * 7)); /* they feel it and do not dare to come nearer */
      if (q.crowd && !q.hold && q.t > q.end) { q.hold = q.t; say(g, p.x, p.y, 'swell', 0.2, 'grow'); }
      if (q.hold && !q.won) { const u = q.t - q.hold; g.grace = max(g.grace, 0.2); for (const d of g.darts) if (live(d)) still(d, exp(-dt * 9)); if (u > HOLD * 0.72) { const much = clamp((q.n - 1) / 6, 0.15, 1); this.load(g, q, p.x, p.y, 1); g.joyWin(q, p.x, p.y, much, 0); q.won = q.t; this.leap(g, q, 24, 900, 900); } }
      if (q.won && !q.run.length && q.t - q.won > 0.7) end(g, q);
    },
  };

  // ---------- Lava: the vents ----------
  const DUCK = 0.07, AIR = n => 0.64 + 0.045 * min(7, n); /* how long you crouch before it throws you, how long you fly */
  JOY.lava = {
    T: 10,
      make(g, h) {
      const { p, W } = g, n = 5 + (Math.random() < 0.5 ? 1 : 0), vents = [], v = g.road || 150; let t = 1.0, x = p.x, s = p.x < W / 2 ? 1 : -1; for (let i = 0; i <= n; i++) { const big = i === n ? 1 : 0; x = clamp(x + s * (i ? g.rnd(82, 128 + 10 * min(3, h)) : 54), 62, W - 62); vents.push({ x, y: p.y - v * t, t: -0.13 * i, r: big ? 56 : 36, big, i, up: 0, s: i * 3.7 + (g.ids % 11), near: 0, at: t }); t += AIR(i) + DUCK + 0.05 + (i === n - 1 ? 0.12 : 0); s = x > W - 100 ? -1 : x < 100 ? 1 : Math.random() < 0.72 ? -s : s; }
      open_(g); return { vents, air: null, down: 0, hops: 0, land: 9, hot: h, next: 0.15, g_: 0, f: (Math.random() * 4) | 0, drops: [], sky: 0 };
    },
      aim(g, q) { const { p } = g; let b = null; for (const o of q.vents) if (!o.up && o.t > 0.1 && o.y < p.y + 120 && (!b || o.y > b.y)) b = o; if (!b || q.won) return null; const left = q.air ? q.air.T - q.air.t : 0; return b.y + (g.road || 150) * left > g.H * 0.36 ? [b.x, clamp(b.y + (g.road || 150) * left, g.H * 0.36, g.H - 60)] : [b.x, p.y]; },
    /* How high you are. Up fast, a moment of hanging, down hard: a throw under gravity. */
      high(q) { const a = q.air; if (!a || a.down > 0) return 0; const u = clamp(a.t / a.T, 0, 1); return a.h * (u < 0.5 ? 1 - Math.pow(1 - u / 0.5, 2) : 1 - Math.pow((u - 0.5) / 0.5, 2.3)); },
    /* What glows burns all round x, y. */
      burn(g, x, y, R) { let n = 0; for (const d of g.darts) if (live(d) && hypot(d.x - x, d.y - y) < R + d.r) { sweep(g, d, 'beam', atan2(d.y - y, d.x - x)); n++; } for (const b of g.booms) if (!b.gone && !b.done && hypot(b.x - x, b.y - y) < R) { g.kill(b, 'pal', 6); n++; } for (const w of g.walls) if (!w.gone && abs(w.y - y) < 26) g.kill(w, 'wind', 4); for (const o of g.perils) if (!o.gone && o.kind !== 'tide' && o.kind !== 'comet' && !o.split && g.far(o, x, y) < R * 0.6) g.kill(o, 'wind', 6); return n; },
      throw_(g, q, o) { const { p } = g; o.up = o.t; o.you = 1; q.hops++; const big = o.big; q.air = { down: DUCK, t: 0, T: big ? 1.15 : AIR(q.hops), h: big ? 250 : 96 + 19 * min(7, q.hops), big, sure: 0 }; this.burn(g, o.x, o.y, o.r + 54); g.joyTick(q, o.x, o.y, 1); g.grace = max(g.grace, 0.3); q.drops.push({ x: o.x, y: o.y, R: o.r + 40, t: 0, big, up: 1 }); say(g, o.x, o.y, 'burst', big ? 0.75 : 0.26 + 0.03 * q.hops, big ? 'stomp' : 'bump'); g.ev.push({ k: 'hopUp', x: p.x, y: p.y, n: q.hops, joy: 1 }); },
      step(g, q, dt, d_, go) {
      const { p, W, H } = g, h = q.hot, A = q.air; q.land += dt; for (const o of q.drops) { o.t += dt; o.y += go; } while (q.drops.length && q.drops[0].t > 1.3) q.drops.shift(); for (const o of q.vents) { o.t += d_; o.y += go; const D_ = hypot(o.x - p.x, o.y - p.y); o.near += (clamp(1 - (D_ - 40) / 130, 0, 1) - o.near) * min(1, dt * 9); if (!o.up && o.y > H * 0.94) { o.up = o.t; /* nobody came: it only sighs */ } }
      const under = R => { let b = null, m = 1e9; for (const o of q.vents) if (!o.up && o.t > 0.25) { const D_ = hypot(o.x - p.x, o.y - p.y) - o.r; if (D_ < R && D_ < m) { m = D_; b = o; } } return b; };
      if (A) { g.grace = max(g.grace, 0.19); if (A.down > 0) { A.down -= dt; } else { A.t += dt; /* the next one is just before you: you hang a blink longer */ if (!A.sure && !A.big && A.t > A.T * 0.84) { A.sure = 1; if (!under(12) && under(54)) A.T += 0.09; } if (A.t >= A.T) { q.air = null; q.land = 0; const o = A.big ? null : under(20); if (o) { q.hop = 1; this.throw_(g, q, o); } else if (A.big) this.erupt(g, q); else { const R = 88 + 8 * min(6, q.hops); const n = this.burn(g, p.x, p.y, R); g.grace = max(g.grace, 0.5); q.drops.push({ x: p.x, y: p.y, R, t: 0 }); say(g, p.x, p.y, 'flat', 0.3, 'bump', { x: p.x / W * 2 - 1, n: q.hops }); if (n > 1) g.joyTick(q, p.x, p.y, 1); } } } }
      else if (!q.won) { const o = under(6); if (o) this.throw_(g, q, o); }
      /* the groups come down the road to where the vents will be when you are there */
      if (!q.won && q.t > q.next && q.g_ < q.vents.length + 1) { const k = q.g_++, v = clamp(g.speed(h) + 46, 215, 330), lead = (p.y + 20) / v, t = q.t + lead; let b = q.vents[q.vents.length - 1]; for (const o of q.vents) if (o.at > t - 0.25) { b = o; break; } q.next += clamp(0.9 - 0.07 * h, 0.62, 0.9); const n = 3 + Math.round(min(3, 0.6 + h)); if (k < 2) { const s = b.x < W / 2 ? -1 : 1; flock(g, s > 0 ? W + 24 : -24, clamp(p.y - 270, 80, H * 0.45), clamp(p.x + s * 92, 24, W - 24), p.y, v * 0.8, n, q.f + k); } else { const x = clamp(b.x + (b.x < W / 2 ? 1 : -1) * g.rnd(40, 64), 50, W - 50); flock(g, x, -18, x, H, v, n, q.f + k); } }
      if (q.sky > 0) { q.sky -= dt; q.fall = (q.fall || 0) - dt; if (q.fall <= 0 && q.rain > 0) { q.fall = 0.045; q.rain--; const i = q.rain; g.stars.push({ x: clamp(p.x + 104 * sin(i * 0.9 + q.f), 20, W - 20), y: -20, t: 0, row: -1, ride: 520 }); } }
      const last = q.vents[q.vents.length - 1]; if (!A && !q.won && (last.y > H * 0.92 || q.t > last.at + 0.9 && last.y > p.y + 130)) { if (q.n) { q.won = 1; g.joyWin(q, p.x, p.y, clamp(q.n / 12, 0.1, 0.5), 120); q.late = q.t; } else end(g, q); }
      if (q.won && q.t - q.late > 0.95) end(g, q);
    },
    /* The last landing: the ground breaks open, all burns, and coins fall from the sky. */
      erupt(g, q) { const { p } = g, much = clamp(q.n / (q.vents.length + 1), 0.35, 1); q.late = q.t; g.joyWin(q, p.x, p.y, much, 0); this.burn(g, p.x, p.y, 210 + 60 * much); q.drops.push({ x: p.x, y: p.y, R: 250, t: 0, big: 2 }); q.sky = 2; q.rain = 6 + Math.round(8 * much); q.fall = 0.12; g.grace = max(g.grace, 0.9); say(g, p.x, p.y, 'flat', 1, 'stomp', { x: 0, n: q.hops, big: 1 }); },
  };
  void TAU; void hypot;
})(typeof module === 'undefined' ? { Drift, JOY, clamp } : require('./game.js'));
