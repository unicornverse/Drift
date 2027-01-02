"use strict";
/* THE GOLDEN RUNAWAY (2 January 2027), rules only; its look is in at_gold.js. He: "work on animation and game play", "dopamine hit".
   For a few seconds it is the other way round: you are the hunter. A little golden one runs away from you. Come near and it jumps away, three times, each time it loses coins; then it is tired, and you have it: a fountain of coins and a good part of your ring.
   It never hurts, it never leads you through a shadow (it looks for a free spot), and if you let it go, it goes. In the first, third, fifth ... chapter, in the second wave, never together with a surprise of the place, a king or a path. */
(D => {
  const { Drift, clamp } = D, P = Drift.prototype, { longStep, flow } = P, JUMPS = 3, T_IN = 0.75, T_JUMP = 0.30, NEAR = 104, CATCH = 36, STAY = 10;
  Object.assign(P, {
    goldful() { const w = this.wave; return !this.rogue && this.goldAt !== this.lvl && this.lvl % 2 === 1 && !w.breath && w.i === 2 && w.t > 1 && w.kind !== 'king' && w.kind !== 'long' && !this.joy && !this.les && !this.demo && !this.guide && !this.novice && !this.river && !this.maw && !this.fist && !this.long && !(this.on.rush > 0 || this.on.big > 0 || this.on.stomp > 0 || this.on.train > 0) && !this.darts.some(d => d.kind === 'king'); },
    goldGo() { const { W, H, p } = this, bad = x => this.perils.some(o => Math.abs(o.x - x) < 110 && o.y < H * 0.5), far = p.x < W / 2 ? 0.76 : 0.24, x = W * (bad(W * far) && !bad(W * (1 - far)) ? 1 - far : far); this.goldAt = this.lvl; this.rogue = { x, y: -40, x0: x, y0: -40, x1: clamp(x + this.rnd(-30, 30), 60, W - 60), y1: H * 0.27, vx: 0, vy: 0, t: 0, h: 'in', ht: 0, n: 0, drop: 0.5, up: 0 }; this.ev.push({ k: 'goldOn', x, y: 60 }); return this.rogue; },
    /* Where it can jump to: the other side of you if it must be, far from every shadow, and always a real jump. */
    goldSpot(q) { const { W, H, p } = this; let best = [W - q.x, H * 0.45], m = -1e9; for (let i = 0; i < 26; i++) { const x = this.rnd(48, W - 48), y = this.rnd(140, H * 0.72), far = Math.hypot(x - p.x, y - p.y), step = Math.hypot(x - q.x, y - q.y); let v = Math.min(far, 230) * 1.2 - Math.abs(step - 210) * 0.7; for (const d of this.darts) if (!d.gone) { const e = Math.hypot(d.x - x, d.y - y); if (e < 120) v -= (120 - e) * 1.6; } for (const o of this.perils) { const e = Math.hypot(o.x - x, o.y - y); if (e < 170) v -= (170 - e) * 2; } if (v > m) { m = v; best = [x, y]; } } return best; },
    /* While you chase, nothing large begins: now and then one shadow falls, that is all. */
    flow(dt, d_) { const q = this.rogue; if (q && q.h !== 'off' && q.h !== 'got') { if (this.quiet > 0) this.quiet -= dt; q.fall = (q.fall === undefined ? 1.2 : q.fall) - dt; if (q.fall <= 0 && q.h !== 'tired') { q.fall = 1.15; if (this.darts.length < 7) this.fall(this.rnd(50, this.W - 50), this.speed(this.heat) * 0.9); } return; } flow.call(this, dt, d_); },
    goldStep(dt, d_) {
      const q = this.rogue; if (!q) { if (this.goldful()) this.goldGo(); return; } const { W, H, p } = this, to = h => { q.h = h; q.ht = 0; }; q.t += dt; q.ht += dt; const dx = q.x - p.x, dy = q.y - p.y, D = Math.hypot(dx, dy) || 1;
      if (q.h === 'in') { const u = clamp(q.ht / T_IN, 0, 1), e = 1 - Math.pow(1 - u, 3); q.x = q.x0 + (q.x1 - q.x0) * e; q.y = q.y0 + (q.y1 - q.y0) * e; if (u >= 1) to('run'); }
      else if (q.h === 'run') { /* it keeps away from you, and runs along the edge rather than into it */
        const f = clamp((250 - D) / 150, 0, 1), s = 150 * f, wx = 34 * Math.sin(q.t * 2.1), wy = 22 * Math.sin(q.t * 1.4 + 1); let ax = dx / D * s + wx, ay = dy / D * s * 0.8 + wy; if (q.x < 70) ax += (70 - q.x) * 6; if (q.x > W - 70) ax -= (q.x - W + 70) * 6; if (q.y < 150) ay += (150 - q.y) * 6; if (q.y > H * 0.7) ay -= (q.y - H * 0.7) * 6; const k = 1 - Math.exp(-dt * 7); q.vx += (ax - q.vx) * k; q.vy += (ay - q.vy) * k; q.x = clamp(q.x + q.vx * dt, 34, W - 34); q.y = clamp(q.y + q.vy * dt, 90, H - 90);
        q.drop -= dt; if (q.drop <= 0 && this.stars.length < 34) { q.drop = 0.42; this.stars.push({ x: q.x, y: q.y + 6, t: 0, row: -1 }); }
        if (D < NEAR && q.ht > 0.22 || D < 30) to('duck'); else if (q.t > STAY) to('off'); }
      else if (q.h === 'duck') { if (q.ht > 0.07) { const s = this.goldSpot(q); q.x0 = q.x; q.y0 = q.y; q.x1 = s[0]; q.y1 = s[1]; q.n++; this.fountain(q.x, q.y, 3); this.add(2 + 2 * q.n); this.charge(0.03); this.ev.push({ k: 'goldJump', x: q.x, y: q.y, x1: q.x1, y1: q.y1, n: q.n }); to('jump'); } }
      else if (q.h === 'jump') { const u = clamp(q.ht / T_JUMP, 0, 1), e = u * u * (3 - 2 * u); q.x = q.x0 + (q.x1 - q.x0) * e; q.y = q.y0 + (q.y1 - q.y0) * e; q.up = Math.sin(u * 3.1416); if (u >= 1) { q.up = 0; q.vx = q.vy = 0; to(q.n >= JUMPS ? 'tired' : 'run'); } }
      else if (q.h === 'tired') { q.y += Math.sin(q.ht * 3) * 6 * dt; if (q.ht > 0.12 && D < CATCH) { this.fountain(q.x, q.y, 11); this.add(45); this.charge(0.34); this.grace = Math.max(this.grace, 0.7); for (const d of this.darts) if (!d.gone && d.in && d.kind !== 'king' && !d.seg && Math.hypot(d.x - q.x, d.y - q.y) < 150) this.kill(d, 'joy', 8); this.did.gold = (this.did.gold || 0) + 1; this.ev.push({ k: 'goldGot', x: q.x, y: q.y }); to('got'); } else if (q.ht > 4.5) to('off'); }
      else if (q.h === 'off') { q.vy = Math.max(-620, q.vy - 900 * dt); q.y += q.vy * dt; if (q.y < -60) { this.rogue = null; this.ev.push({ k: 'goldOff' }); } }
      else if (q.h === 'got') { if (q.ht > 0.6) this.rogue = null; }
      void d_;
    },
    longStep(dt, d_) { longStep.call(this, dt, d_); this.goldStep(dt, d_); },
  });
})(typeof module === 'undefined' ? { Drift, clamp } : require('./game.js'));
