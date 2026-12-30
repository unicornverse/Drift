/* SOFT: the physics of the characters (5.3). Every body has weight, stretch, ripples and loose ends, by its material. Nothing here draws.
   The rules are the real ones: a body stretches where it is pulled and swings back (a damped spring), a drop rings in waves of 3 and 4 corners whose speeds stand to each other as in a real drop
   (Rayleigh: n (n - 1) (n + 2)), loose ends stay behind because they are heavy, and what is inside swings like water in a glass.
   Units: the radius of the body is 1. A slow or shaking finger moves nothing (he once said "too much shaking"). */
const Soft = (() => {
  const { sin, cos, min, max, abs, hypot, sqrt, exp, PI } = Math, lim = (v, a) => v < -a ? -a : v > a ? a : v;
  /* w: how quickly it swings (rad / s). z: how soon it is calm (1: at once). give: how far it stretches. rip: waves on its skin. loose: how far its ends stay behind. sl: how much it swings inside. fl: it flutters like cloth */
  const MAT = {
    dot: { w: 10, z: 0.50, give: 0.085, rip: 0, loose: 0, sl: 0, fl: 0 }, fire: { w: 10, z: 0.55, give: 0.13, rip: 0, loose: 0.9, sl: 0, fl: 0 }, water: { w: 10, z: 0.17, give: 0.14, rip: 1, loose: 0.6, sl: 1, fl: 0 },
    ice: { w: 19, z: 0.32, give: 0.035, rip: 0.10, loose: 0.35, sl: 0.7, fl: 0 }, stone: { w: 24, z: 0.50, give: 0.016, rip: 0, loose: 0.3, sl: 0, fl: 0 }, slime: { w: 7.6, z: 0.20, give: 0.17, rip: 0.8, loose: 1, sl: 0.6, fl: 0 },
    gilt: { w: 9, z: 0.42, give: 0.075, rip: 0.25, loose: 0.8, sl: 0, fl: 0.9 }, iron: { w: 13, z: 0.26, give: 0.08, rip: 0.5, loose: 0.2, sl: 0, fl: 0 }, mercury: { w: 11.5, z: 0.12, give: 0.12, rip: 1.15, loose: 0.7, sl: 1, fl: 0 }, diamond: { w: 22, z: 0.40, give: 0.022, rip: 0, loose: 0.2, sl: 0.5, fl: 0 },
  };
  const NODES = 5, CH = 6, W3 = sqrt(3 * 2 * 5 / 8), W4 = sqrt(4 * 3 * 6 / 8);
  /** The state that a figure carries. e: stretch, r: ripples (3 and 4 corners), n: loose ends, sl: tilt inside, ag: how stirred up it is, bx, by: where floating things are, c: loose pieces. */
  const make = b => { b.so = { vx: 0, vy: 0, e1: 0, e2: 0, v1: 0, v2: 0, r: [0, 0, 0, 0], q: [0, 0, 0, 0], ox: new Float64Array(NODES), oy: new Float64Array(NODES), ux: new Float64Array(NODES), uy: new Float64Array(NODES), sl: 0, sv: 0, ag: 0, bx: 0, by: 0, bu: 0, bv: 0, c: Array.from({ length: CH }, () => ({ x: 0, y: 0, u: 0, v: 0, a: 0, s: 0 })), sp: 0 }; return b.so; };
  const spring = (x, v, to, w, z, h) => { const a = w * w * (to - x) - 2 * z * w * v; v += a * h; return [x + v * h, v]; };
  /** One step. mx, my: how far the body moved in this frame. */
  function step(b, mx, my, dt, k) {
    const M = MAT[k], s = b.so || make(b); if (!M || dt <= 0) return; const f = 1 - exp(-dt / 0.05), px = s.vx, py = s.vy; s.vx += (lim(mx / dt, 90) - s.vx) * f; s.vy += (lim(my / dt, 90) - s.vy) * f;
    const ax = lim((s.vx - px) / dt, 700), ay = lim((s.vy - py) / dt, 700), V = hypot(s.vx, s.vy), A = hypot(ax, ay), go = max(0, V - 2.5), k1 = go / (go + 26), push = max(0, A - 60) / (max(0, A - 60) + 320); s.sp += (k1 - s.sp) * min(1, dt * 5);
    const e = V > 0.01 ? M.give * k1 * 1.35 / (V * V) : 0, t1 = e * (s.vx * s.vx - s.vy * s.vy), t2 = e * 2 * s.vx * s.vy, N = max(1, Math.ceil(dt * 150)), h = dt / N, ca = A > 1 ? ax / A : 0, sa = A > 1 ? ay / A : 0, z2 = 2 * ca * ca - 1, y2 = 2 * ca * sa, F = [push * 0.075 * M.rip * (4 * ca * ca * ca - 3 * ca), push * 0.075 * M.rip * (3 * sa - 4 * sa * sa * sa), push * 0.038 * M.rip * (2 * z2 * z2 - 1), push * 0.038 * M.rip * 2 * z2 * y2];
    s.ag = min(1, s.ag * exp(-dt * 1.5) + push * dt * 5 * M.sl); const tilt = lim(ax * 0.0011, 0.42) * M.sl;
    /* what is loose stays where it was in the world */ const g = 0.30 * M.loose; for (let i = 0; i < NODES; i++) { const q = 0.16 * (i + 1) * M.loose; s.ox[i] = lim(s.ox[i] - mx * g * (0.5 + 0.2 * i), q); s.oy[i] = lim(s.oy[i] - my * g * (0.4 + 0.15 * i), q * 0.8); } s.bx = lim(s.bx - mx * 0.10, 0.16); s.by = lim(s.by - my * 0.10, 0.16); for (let i = 0; i < CH; i++) { const c = s.c[i]; c.x = lim(c.x - mx * (0.24 + 0.05 * i), 0.62); c.y = lim(c.y - my * (0.20 + 0.04 * i), 0.5); }
    for (let j = 0; j < N; j++) {
      [s.e1, s.v1] = spring(s.e1, s.v1, t1, M.w, M.z, h); [s.e2, s.v2] = spring(s.e2, s.v2, t2, M.w, M.z, h);
      if (M.rip) for (let i = 0; i < 4; i++) [s.r[i], s.q[i]] = spring(s.r[i], s.q[i], F[i], M.w * (i < 2 ? W3 : W4), M.z * 0.9, h);
      if (M.loose) for (let i = 0; i < NODES; i++) { const w = 13 - 1.5 * i; [s.ox[i], s.ux[i]] = spring(s.ox[i], s.ux[i], i ? s.ox[i - 1] * 0.9 : 0, w, 0.42, h); [s.oy[i], s.uy[i]] = spring(s.oy[i], s.uy[i], i ? s.oy[i - 1] * 0.8 : 0, w * 1.15, 0.45, h); }
      if (M.sl) [s.sl, s.sv] = spring(s.sl, s.sv, tilt, 7.5, 0.13, h);
      [s.bx, s.bu] = spring(s.bx, s.bu, 0, 8, 0.45, h); [s.by, s.bv] = spring(s.by, s.bv, 0, 8, 0.45, h);
      if (k === 'stone') for (let i = 0; i < CH; i++) { const c = s.c[i], w = 11 - 0.9 * i; [c.x, c.u] = spring(c.x, c.u, 0, w, 0.36, h); [c.y, c.v] = spring(c.y, c.v, 0, w * 1.1, 0.4, h); c.s += (c.u * 0.8 - c.s * 3) * h; c.a += c.s * h - c.a * 1.6 * h; }
    }
    s.e1 = lim(s.e1, 0.3); s.e2 = lim(s.e2, 0.3); for (let i = 0; i < 4; i++) s.r[i] = lim(s.r[i], 0.12);
  }
  /** Something hits it from the direction a. p: how hard, 1 is a blow. */
  function kick(b, a, p, k) { const M = MAT[k], s = b.so || make(b); if (!M) return; const g = min(1, M.give * 7) * p; s.v1 -= 2.1 * g * cos(2 * a); s.v2 -= 2.1 * g * sin(2 * a); if (M.rip) { const q = 1.5 * M.rip * p; s.q[0] -= q * cos(3 * a); s.q[1] -= q * sin(3 * a); s.q[2] += q * 0.8 * cos(4 * a); s.q[3] += q * 0.8 * sin(4 * a); } s.ag = min(1, s.ag + 0.6 * p * M.sl); s.sv += 1.6 * p * M.sl * cos(a); for (let i = 0; i < NODES; i++) { s.ux[i] -= cos(a) * p * M.loose * (0.8 + 0.4 * i); s.uy[i] -= sin(a) * p * M.loose * (0.3 + 0.12 * i); } for (let i = 0; i < CH; i++) { s.c[i].u += p * 3.2 * sin(i * 2.4 + a); s.c[i].v += p * 2.4 * cos(i * 1.7) + p; s.c[i].s += p * 4 * sin(i * 4 + 1); } }
  /** The stretch as a matrix. It never changes the size of the area: what gets longer gets thinner. */
  function matrix(b, calm = 0) { const s = b.so, a = (s ? s.e1 : 0) - calm, c = s ? s.e2 : 0, q = 1 / sqrt(max(0.5, 1 - a * a - c * c)); return [(1 + a) * q, c * q, c * q, (1 - a) * q]; }
  /** Where a point of the body is now, with its ripples and loose ends. null: nothing moves, so nothing has to be reckoned. */
  function field(b, k) {
    const s = b.so, M = MAT[k]; if (!s || !M) return null; const R = s.r, rip = abs(R[0]) + abs(R[1]) + abs(R[2]) + abs(R[3]), o = s.ox, u = s.oy, end = abs(o[4]) + abs(u[4]) + abs(o[1]) + abs(u[1]), fl = M.fl * s.sp * 0.075, t = b.t; if (rip < 0.0015 && end < 0.004 && fl < 0.002) return null;
    return (x, y) => { let X_ = x, Y_ = y; if (rip >= 0.0015) { const d = x * x + y * y; if (d > 0.02) { const i = 1 / sqrt(d), c = x * i, z = y * i, c2 = 2 * c * c - 1, z2 = 2 * c * z, w = (R[0] * (c2 * c - z2 * z) + R[1] * (z2 * c + c2 * z) + R[2] * (2 * c2 * c2 - 1) + R[3] * 2 * c2 * z2) * min(1, d); X_ += x * w; Y_ += y * w; } }
      if (y > 0.3) { const h = (y - 0.3) * 2.5, i = min(NODES - 1, h | 0), f_ = min(1, h - i), p = i ? o[i - 1] : 0, q = i ? u[i - 1] : 0; X_ += p + (o[i] - p) * f_; Y_ += q + (u[i] - q) * f_; if (fl) X_ += fl * sin(t * 11 - y * 4.4) * min(2, h * 0.6); }
      return [X_, Y_]; };
  }
  /* soft noise: for fire and everything that must never repeat. about -1..1 */
  const H = n => { const v = sin(n * 127.1) * 43758.5453; return v - Math.floor(v); }, noise = (x, s = 0) => { const i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10), a = H(i + s * 57.3), c = H(i + 1 + s * 57.3); return (a + (c - a) * u) * 2 - 1; }, flow = (x, s = 0) => 0.62 * noise(x, s) + 0.28 * noise(x * 2.1 + 7, s + 3) + 0.14 * noise(x * 4.3 + 19, s + 9);
  return { MAT, make, step, kick, matrix, field, noise: flow, soft: noise };
})();
