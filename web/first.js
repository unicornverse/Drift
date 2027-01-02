"use strict";
/* FIRST (1 January 2027): the first three minutes of a new player. Rules only, it lies on top of game.js like moves.js and journey.js.
   He said: "why, if at the first time it feels so slow, the user will leave. Make it purely engaging from the start."
     the practice   school(): four steps on a road that runs, about 14 seconds: coins, a trick, your power, a boost that smashes. Each ends with something good, and the next one is already on its way.
     the first run  a script of about 23 seconds (RUN1), then the normal waves go on by themselves. Every two or three seconds something good.
     runs 2 and 3   they begin with a shield like the first one, and each brings one new thing early: a new boost and the first gift, then a new chapter.
   What is black can always hurt you, except what stops before you (shy) and what flies past you (miss). */
(D => {
  const { Drift, LESSONS, clamp } = D, P = Drift.prototype, { flow, startWave, step, pathGold, offer } = P, HALF = Math.PI / 2, RIDE = 3.9; /* seconds you ride the boost in the practice */
  const START = ['big', 'boomer', 'rush'];
  Object.assign(P, {
    // ---------- what both are made of ----------
    /** Coins in one long swing that begins right before you: follow it with your finger. y0: where the first one lies. */
    coinSwing(n = 9, y0 = -20, A = 84, gap = 36) { const { p, W } = this, s = this.one([-1, 1]), x0 = clamp(p.x, A + 30, W - A - 30); for (let i = 0; i < n; i++) { const c = { x: clamp(p.x + (x0 - p.x) * Math.min(1, i / 3) + s * A * Math.min(1, (i + 1) / 3) * Math.sin(i * 0.62 + 0.3), 24, W - 24), y: y0 - i * gap, t: y0 > 0 ? -i * 0.03 : 0, row: -2 }; if (this.clear(c)) this.stars.push(c); } },
    /** n shadows come from all sides, stop round you and wait there, trembling: the moment for your power. They never touch you. */
    close_(n, R = 112) { for (let i = 0; i < n; i++) { const a = -HALF + (i - (n - 1) / 2) * 6.2832 / n * 0.94, [x, y] = this.rim(a); this.dart(x, y, a + Math.PI, 300, 8, { shy: 1, sa: a, sR: R + 16 * (i % 2), sT: this.t + 0.05 * i, near: true }); } },
    /** What the waiting ones do. When the power works, the last ones break too. */
    shyStep(dt) {
      for (const d of this.darts) { if (d.shy !== 1 || d.gone || d.stuck || d.lick || d.stun > 0) continue; const { p } = this, a = d.sa + 0.16 * Math.sin(this.t * 1.3 + d.sa * 3), R = d.sR + 5 * Math.sin(this.t * 9 + d.sa * 5), X = p.x + Math.cos(a) * R - d.x, Y = p.y + Math.sin(a) * R - d.y, L = Math.hypot(X, Y) || 1, v = Math.min(780, L * 5.5), k = Math.min(1, dt * 12);
        d.vx += (X / L * v - d.vx) * k; d.vy += (Y / L * v - d.vy) * k; let e = Math.atan2(p.y - d.y, p.x - d.x) - d.a; e -= Math.round(e / 6.283185307) * 6.283185307; d.a += e * k; d.s = 120;
        const D = Math.hypot(d.x - p.x, d.y - p.y); if (D < 62) { const q = 62 / (D || 1); d.x = p.x + (d.x - p.x) * q; d.y = p.y + (d.y - p.y) * q; } /* they give way, whatever you do */
        if (this.act > 0 && this.actFull - this.act > 0.42) this.kill(d, 'pal', 6); }
    },
    /** They give up and let themselves fall behind. */
    shyAway() { for (const d of this.darts) if (d.shy === 1) { d.shy = 2; d.vy = this.road + 60; d.vx *= 0.2; } },
    /** One boost falls right to where you are, and it does not miss you: it is a present. */
    drop(k, T = 2) { const { p, W, H } = this, v = Math.max(200, (p.y + 46) / T); this.orbs = [{ k, x: clamp(p.x + this.one([-34, 34]), 50, W - 50), y: -46, t: 0, life: 60, v, kind: !this.knows(k) }]; this.stars = this.stars.filter(s => this.clear(s)); this.ev.push({ k: 'offer' }); void H; },
    /** Two that fly past, close on both sides. They cannot hit: each keeps its side (miss). */
    graze() { const { p, W } = this, v = 560 * this.size; for (const q of [-1, 1]) this.dart(clamp(p.x + q * 70, 12, W - 12), -14 - (q > 0 ? 70 : 0), HALF, v, 6.5, { miss: q, form: 1 }); },

    // ---------- the practice ----------
    win() { const L = this.les, q = LESSONS[L.n]; if (L.done || !q) return; L.got++; this.ev.push({ k: 'good', x: this.p.x, y: this.p.y, n: L.got }); if (L.got >= L.of) { L.done = q.rest; this.ev.push({ k: 'learned', x: this.p.x, y: this.p.y }); } },
    /** What calls it: a coin, a crash, your power. */
    did_(k) { const L = this.les; if (L && !L.done && LESSONS[L.n] && LESSONS[L.n].k === k) this.win(); },
    school(dt) {
      const L = this.les, { W, H, p } = this; L.t += dt; L.oops = Math.max(0, L.oops - dt); L.next -= dt; this.shyStep(dt); const was = LESSONS[L.n];
      if (L.done > 0) { L.done -= dt; if (L.done > 0) return; L.done = 0; L.n++; L.got = 0; L.t = 0; L.next = 0; L.of = (LESSONS[L.n] || { of: 1 }).of; L.oops = 0; this.shyAway(); void was; if (LESSONS[L.n] && LESSONS[L.n].k === 'power') { this.pw = 1; this.ev.push({ k: 'full', pal: this.pal, x: p.x, y: p.y }); } }
      const q = LESSONS[L.n], k = q ? q.k : 'ride';
      if (k === 'move') { const ahead = this.stars.filter(s => s.row === -2 && s.y < p.y + 30).length; if (ahead < 2 && L.next <= 0) { L.next = 0.4; this.coinSwing(9, L.fed ? 20 : p.y - 92, 92, 40); L.fed = 1; } }
      /* two hunters, one from each side: they crash right before you. Slip away or stand still, it works */
      if (k === 'trick' && L.next <= 0 && !this.darts.some(d => d.kind === 'chase' && d.h !== 'tired')) { L.next = 1; this.duo(true); }
      if (k === 'power') { if (L.next <= 0 && !this.darts.some(d => d.shy === 1)) { L.next = 1.2; this.close_(8); } this.pw = 1; }
      if (k === 'boost') { if (this.taken) { L.n++; L.t = 0; for (const b in this.on) this.on[b] = this.full[b] = RIDE; this.wave.breath = false; return; } if (!this.orbs.length && L.next <= 0) { L.next = 0.6; const has = START.filter(b => this.pool.includes(b) && b !== 'boomer'); [has[1] || has[0], has[0]].forEach((b, i) => this.orbs.push({ k: b, x: W * (i ? 0.73 : 0.27), y: -46, t: 0, life: 60, v: H / 2.5, kind: 1 })); this.ev.push({ k: 'offer' }); } }
      if (k === 'ride' && L.n === LESSONS.length) { if (this.coinT === undefined || !(this.on.rush > 0)) { L.row = (L.row || 0) - dt; if (L.row <= 0) { L.row = 1.2; this.coinSwing(7); } } if (!Object.keys(this.on).length && (L.out = (L.out || 0) + dt) > 0.4) { /* what is still on the road falls behind first */ L.n++; this.ev.push({ k: 'ready' }); } }
    },

    // ---------- the first run ----------
    /* The script. Each: [not before this second, what]. What gives back true is done, else it is asked again. */
    flow(dt, d_) { if (!this.guide) { flow.call(this, dt, d_); this.hurry(dt); if (this.extra) this.more_(dt); if (this.novice && this.lvl < 3 && !this.wave.breath) this.whoosh(dt); this.lean(dt); return; } this.lean(dt); this.shyStep(dt); const G = this.guide; G.t += dt; G.s += dt; while (G.i < RUN1.length && G.s >= RUN1[G.i][0]) { if (!RUN1[G.i][1](this, G)) break; G.i++; G.s = 0; } if (G.i >= RUN1.length) this.guide = null; },
    /* The first two chapters of a new player: when little is on the road, two fly past close by. It feels fast, and it costs nothing. */
    whoosh(dt) { this.grazeT = (this.grazeT === undefined ? 4 : this.grazeT) - dt; if (this.grazeT > 0) return; if (this.darts.length > 5 || this.safe || this.act > 0 || this.river) { this.grazeT = 0.5; return; } this.grazeT = 3.4; this.graze(); },
    /* Somebody new does not hit a small thing yet: the boost that is nearer leans towards him while it passes. */
    offer(gift) { if (this.novice && this.orbs.some(o => o.y < this.p.y)) return; /* two are on their way already */ return offer.call(this, gift); },
    lean(dt) { if (!this.novice) return; const { p } = this; for (const o of this.presents) if (o.y > p.y - 340 && o.y < p.y + 30) o.x += clamp(p.x - o.x, -95 * dt, 95 * dt); if (!this.orbs.length) return; const o = this.orbs.reduce((a, b) => Math.abs(a.x - p.x) < Math.abs(b.x - p.x) ? a : b); if (o.y > p.y - 300 && o.y < p.y + 30) o.x += clamp(p.x - o.x, -95 * dt, 95 * dt); },
    /* In the first chapter the coins lie in the middle of the gates: they show the way, they never pull you to the edge. */
    pathGold(x) { const w = this.walls[this.walls.length - 1]; if (!this.fresh_ || !w) return pathGold.call(this, x); for (let i = 0; i < 6; i++) this.stars.push({ x: w.gap, y: 20 - i * 30, t: 0, row: -1 }); },
    /* For everybody: the road is quite empty in the middle of a wave. Then the next figure comes sooner, and a wave that is over ends. Nothing comes on top of anything. */
    hurry(dt) { const w = this.wave; if (w.breath || this.demo || this.safe || this.cues.length || this.darts.length || this.walls.length || this.booms.length || this.perils.length || this.river || this.maw || this.long || this.fist || this.presents.length || this.finds.length) return; if (this.plan.length) { if (this.formT > 0.3) this.formT -= dt * 1.6; } else if (w.T < 100) w.t += dt * 1.6; },
    /* Runs 2 and 3: what comes beside the waves. */
    more_() { const E = this.extra; while (E.length && this.t >= E[0][0]) { if (E[0][1](this) === false) break; E.shift(); } if (!E.length) this.extra = null; },
    startWave() { startWave.call(this); if (this.novice && this.lvl === 1 && this.kinds.includes('walls')) this.wallV = Math.max(this.wallV, 222 * this.size); if (this.guide) { this.plan = []; this.cues = []; this.wave.T = 1e9; this.wallV = 265 * this.size; } },
    step(dt) { step.call(this, dt); if (this.guide && !this.over && Object.keys(this.on).length) { /* in the script a boost lasts a little less, so that the next thing comes */ for (const k in this.on) if (this.full[k] > 5) this.on[k] = this.full[k] = 5; } },
    /** Called by the constructor. nth: how many runs there were before (0, 1, 2). */
    opening(nth) {
      if (this.les || this.demo || !this.novice) return; if (this.teach && this.place === 'field') { this.guide = { t: 0, s: 0, i: 0 }; this.shield = 1; this.road = 200; this.pw = 0.3; return; }
      this.shield = 1; /* until somebody has beaten his first chapter, every run forgives one hit */ if (nth > 2) return; this.road = 200; const gift = [5, g => { const w = g.wave; if (!w.breath || w.i < nth || w.t > 0.6) return false; if (!g.gifts && !g.presents.length) g.present(clamp(g.p.x + g.one([-30, 30]), 60, g.W - 60)); }]; /* in a breath, never among shadows */
      this.extra = [[0.05, g => g.coinSwing(8, 40)], [3.2, g => { if (!g.orbs.length && !Object.keys(g.on).length) g.offer(); }], gift];
    } });
  const free = g => !g.orbs.length && !Object.keys(g.on).length, RUN1 = [
    [0, g => { g.coinSwing(7, 120, 70); return true; }],
    [0.25, g => { g.duo(true); g.duos++; return true; }], // they crash right before you, two seconds from now
    [0.5, g => { g.startWave(); return true; }],
    [1.7, g => { g.coinSwing(8); return true; }],
    [0.6, g => { const a = START.filter(k => g.pool.includes(k)); g.bag = a.slice(1); g.first = a[0]; g.offer(); for (const o of g.orbs) o.v = g.H / 3.1; return true; }],
    [1.5, g => { g.duo(true); g.duos++; return true; }],
    [2.1, g => { if (!free(g)) g.fall(g.p.x - 60, 190), g.fall(g.p.x + 60, 190), g.fall(g.p.x, 190); g.coinSwing(7); return true; }],
    [1.1, g => { g.graze(); return true; }],
    [1.6, (g, G) => { if (!free(g) && G.s < 5) return false; g.orbs = []; g.pw = 1; g.ev.push({ k: 'full', pal: g.pal, x: g.p.x, y: g.p.y }); g.close_(9); G.uses = g.uses; return true; }], // your ring is full, and they are all round you
    [0.8, (g, G) => { if (g.uses === G.uses && G.s < 5) return false; g.shyAway(); g.coinSwing(8); return true; }],
    [0.7, g => { g.drop(g.pool.includes('rush') ? 'rush' : g.pool[0], 1.9); return true; }], // and now right through all of them
    [2.6, (g, G) => { if (g.on.rush > 0 && G.s < 9) return false; g.coinSwing(8); return true; }],
    [1.1, g => { Object.assign(g.wave, { breath: true, t: 0, T: 0.3, i: 1, rest: false }); g.wallV = 185 * g.size; return true; }] ]; // from here on it is a run like all others: the gates, then the last wave of the chapter
})(typeof module === 'undefined' ? { Drift, LESSONS, clamp } : require('./game.js'));
