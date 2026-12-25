"use strict";
/* The rules of Drift, exactly the ones from the toy: drag to slip through, pass close for points, stars raise the multiplier.
   No drawing here, so bots can play it too. Units are screen points; the hand moves the dot one to one. */
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
class Drift {
  constructor(W, H, rnd01 = Math.random) {
    this.W = W; this.H = H; this.q = rnd01; this.p = { x: W / 2, y: H * 0.65 }; this.r = 9;
    this.t = 0; this.score = 0; this.mult = 1; this.darts = []; this.walls = []; this.booms = []; this.stars = []; this.near = 0;
    this.sp = 0; this.ww = 0; this.bb = 0; this.ss = 1.5; this.ff = 0; this.over = false; this.ev = [];
  }
  rnd(a, b) { return a + this.q() * (b - a); }
  move(dx, dy) { if (this.over) return; this.p.x = clamp(this.p.x + dx, 10, this.W - 10); this.p.y = clamp(this.p.y + dy, 60, this.H - 10); }
  dart(x, y, a, v, r) { this.darts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a, r, near: false }); }
  step(dt) {
    if (this.over) return;
    const { W, H, p } = this; this.t += dt; const T = this.t; this.score += dt * 10 * this.mult;
    this.sp -= dt; if (this.sp <= 0) { // darts from every edge, aimed near you
      this.sp = Math.max(0.16, 0.7 - T * 0.012); const k = Math.floor(this.q() * 4); let x, y;
      if (k === 0) { x = this.rnd(0, W); y = -10; } else if (k === 1) { x = W + 10; y = this.rnd(0, H); } else if (k === 2) { x = this.rnd(0, W); y = H + 10; } else { x = -10; y = this.rnd(0, H); }
      this.dart(x, y, Math.atan2(p.y - y, p.x - x) + this.rnd(-0.35, 0.35), this.rnd(140, 220) + T * 4, this.rnd(5, 8));
    }
    if (T > 12) { this.ww -= dt; if (this.ww <= 0) { this.ww = Math.max(3.2, 6 - T * 0.04); const gw = Math.max(70, 130 - T); this.walls.push({ y: -14, gap: this.rnd(gw / 2 + 10, W - gw / 2 - 10), gw, v: 110 + T * 1.5 }); this.ev.push({ k: 'wall' }); } }
    if (T > 22) { this.bb -= dt; if (this.bb <= 0) { this.bb = Math.max(1.4, 3 - T * 0.02); this.booms.push({ x: clamp(p.x + this.rnd(-60, 60), 40, W - 40), y: clamp(p.y + this.rnd(-60, 60), 100, H - 40), t: 0, R: this.rnd(55, 80) }); this.ev.push({ k: 'warn' }); } }
    if (T > 38) { this.ff -= dt; if (this.ff <= 0) { this.ff = 9; const left = this.q() < 0.5, x = left ? -12 : W + 12, y = this.rnd(H * 0.2, H * 0.8), a = Math.atan2(p.y - y, p.x - x); for (let i = -3; i <= 3; i++) this.dart(x, y, a + i * 0.24, 190, 6.5); this.ev.push({ k: 'fan' }); } } // new for long runs: a fan
    this.ss -= dt; if (this.ss <= 0 && this.stars.length < 2) { this.ss = this.rnd(2, 4); this.stars.push({ x: this.rnd(30, W - 30), y: this.rnd(110, H - 40), t: 0 }); }
    let by = null;
    for (const d of this.darts) {
      d.x += d.vx * dt; d.y += d.vy * dt; const D = Math.hypot(d.x - p.x, d.y - p.y);
      if (D < d.r + this.r - 2) by = d; else if (!d.near && D < d.r + this.r + 16) { d.near = true; this.near++; this.score += 5 * this.mult; this.ev.push({ k: 'near', x: d.x, y: d.y, a: Math.atan2(d.y - p.y, d.x - p.x) }); }
    }
    this.darts = this.darts.filter(d => d.x > -40 && d.x < W + 40 && d.y > -40 && d.y < H + 40);
    for (const w of this.walls) { w.y += w.v * dt; if (Math.abs(w.y - p.y) < this.r + 6 && Math.abs(p.x - w.gap) > w.gw / 2 - this.r) by = w; if (!w.done && w.y > p.y + 10) { w.done = true; this.score += 10 * this.mult; this.ev.push({ k: 'through' }); } }
    this.walls = this.walls.filter(w => w.y < H + 20);
    for (const b of this.booms) { b.t += dt; if (b.t > 1.1 && !b.done) { b.done = true; this.ev.push({ k: 'boom', x: b.x, y: b.y, R: b.R }); if (Math.hypot(b.x - p.x, b.y - p.y) < b.R + this.r) by = b; } }
    this.booms = this.booms.filter(b => b.t < 1.4);
    for (const s of this.stars) { s.t += dt; if (Math.hypot(s.x - p.x, s.y - p.y) < 26) { s.got = true; this.mult = Math.min(9, this.mult + 1); this.ev.push({ k: 'star', x: s.x, y: s.y, n: this.mult }); } }
    this.stars = this.stars.filter(s => !s.got && s.t < 6);
    if (by) { this.over = true; this.score = Math.floor(this.score); this.ev.push({ k: 'over', x: p.x, y: p.y }); }
  }
}
if (typeof module !== 'undefined') module.exports = { Drift };
