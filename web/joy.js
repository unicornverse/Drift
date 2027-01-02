"use strict";
/* JOY (2 January 2027), rules only; the looks are in at_joy.js. He: "make each place good, like a real game play thing, where the user is so engaged and it is so fun that he comes back".
   Once in every chapter the place itself becomes the fun: a short thing to DO with your finger, a few seconds long. What you do right sounds one note higher each time (joyTick), and at the end comes one large payoff (joyWin). It is a gift: it never kills by itself, and if you ignore it, it goes away.
   Each place has one, in joy_a.js, joy_b.js, joy_c.js: JOY[place] = { T: seconds at most, make(g, h) -> what it is, step(g, q, dt, d_, go) }.
     h: the heat. dt: real seconds, d_: seconds of the world (slower in slow motion), go: points the road has run down in this step. q.over = 1 ends it.
   While it runs the clock of the waves stands still and nothing new comes by itself: each brings its own shadows (g.fall, g.hunt, g.dart), and what they do is yours. */
(D => {
  const { Drift, WORLD } = D, JOY = D.JOY, P = Drift.prototype, { flow } = P;
  Object.assign(P, {
    /* May it begin now? */
    joyful() { const w = this.wave; return !!JOY[this.place] && !this.joy && this.joyAt !== this.lvl && !w.breath && w.i === 1 && w.t > 1.2 && w.kind !== 'long' && !this.les && !this.demo && !this.guide && !this.novice && !this.river && !this.maw && !this.fist && !this.long && !(this.on.rush > 0 || this.on.big > 0) && !this.perils.some(q => q.great || q.split || q.kind === 'tide' || q.kind === 'comet'); },
    joyGo(k = this.place) { const J = JOY[k]; if (!J) return null; this.joyAt = this.lvl; this.joy = { k, t: 0, n: 0, T: J.T, ...J.make(this, this.heat) }; this.ev.push({ k: 'joyOn', place: k, x: this.p.x, y: this.p.y }); return this.joy; },
    flow(dt, d_) { if (this.joy) { if (this.quiet > 0) this.quiet -= dt; return; } if (this.joyful()) { this.joyGo(); return; } flow.call(this, dt, d_); },
    joyStep(dt, d_) { const q = this.joy; if (!q) return; q.t += d_; JOY[q.k].step(this, q, dt, d_, this.road * d_); if (q.t > q.T) q.over = 1; if (q.over) { this.joy = null; this.ev.push({ k: 'joyOff', place: q.k, n: q.n, x: this.p.x, y: this.p.y, q }); } },
    /* One thing done right: the next note, a few points, and a coin that flies to you (coin: 0 none). */
    joyTick(q, x, y, coin = 1) { q.n++; this.add(Math.min(5, 1 + q.n * 0.25)); this.charge(0.012); if (coin && (q.n < 6 || q.n % 3 === 0) && this.stars.length < 44) this.stars.push({ x, y, t: -0.05, fly: 1, v: 120 }); this.ev.push({ k: 'joy', place: q.k, n: q.n, x, y }); },
    /* The large payoff. much: how good it was, 0 to 1. R: shadows this near break too. */
    joyWin(q, x, y, much = 1, R = 190) { q.won = 1; this.fountain(x, y, 4 + Math.round(6 * much)); this.add(10 + 30 * much); this.charge(0.06 + 0.12 * much); for (const d of this.darts) if (!d.gone && d.in && d.kind !== 'king' && !d.seg && Math.hypot(d.x - x, d.y - y) < R) this.kill(d, 'joy', 8); this.grace = Math.max(this.grace, 0.7); this.ev.push({ k: 'joyWin', place: q.k, n: q.n, much, x, y }); },
  });
  void WORLD;
})(typeof module === 'undefined' ? { Drift, WORLD, JOY } : require('./game.js'));
