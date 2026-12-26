"use strict";
/* The beings you can be. Each is a small living blob made of one material. The silhouette and how it moves say which: fire licks upwards, water sloshes and lags behind, stone tilts like a boulder, gold hangs heavy and drips, the dot is jelly.
   Two or three flat tones, a tiny face, no outline: a thin rim appears only where the ground or danger looks like the body.
   Everything is drawn in units: the circle that danger meets has radius 1, y goes down. */
const Pal = (() => {
  const { sin, cos, PI, abs, min, max, asin, exp, hypot, atan2 } = Math, BALL = 0.64, N = 56; // BALL: that circle, as a part of the size that is asked for. N: points of a soft shape
  /* bg: the colour of its own page. c: its body, d: the deep tone, e: the light one, i: its face, h: its rim on a dark ground */
  const SET = {
    dot: { bg: '#f4452a', c: WHITE, d: '#dadff0', e: '#ffffff', i: INK, h: WHITE },
    fire: { bg: '#3a1f86', c: '#ff5a1c', d: '#d92a12', e: '#ffb21e', i: '#57101a', h: '#ffeb9a' },
    water: { bg: '#f2608c', c: '#2b93fb', d: '#1669d8', e: '#7fd0ff', i: '#07245f', h: '#d9f2ff' },
    stone: { bg: '#e0662b', c: '#8f93ad', d: '#676a88', e: '#babed2', i: '#22233a', h: '#dfe2ee' },
    gilt: { bg: '#0b7a62', c: '#ffbe16', d: '#e38600', e: '#fff7d2', i: '#5c2c00', h: '#fff3bd' },
  };
  const FIT = { dot: [1, 0], fire: [0.92, 0.26], water: [0.95, 0.08], stone: [0.95, 0], gilt: [0.94, -0.06] }; // on the pages: how big, how far down. In a run and when struck the circle is exactly at x, y

  const lum = c => { const [r, g, b] = rgb(c); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; }, far = (a, b) => { const p = rgb(a), q = rgb(b); return hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
  /** The colour of the bits that fly off k: its own, unless danger or the ground looks like it. */
  const on = (k, ground, bad = INK, body = WHITE) => { if (k === 'dot') return body; const c = SET[k].c; return far(c, bad) > 110 && far(c, ground) > 60 ? c : body; };
  /* A thin rim, where the body would be lost. Asked for every frame, so it is remembered. */
  const rims = {}; function rimOf(k, c, ground, bad) { const id = k + c + ground + bad; if (id in rims) return rims[id]; const light = lum(ground) > 0.55, w = k === 'dot' ? 70 : 108; return rims[id] = far(c, ground) < w || (k !== 'dot' && far(c, bad) < 108) ? (light ? (k === 'dot' ? INK : SET[k].i) : SET[k].h) : null; }

  // ---------- soft shapes ----------
  let Q = null; // what is being drawn now: t, hit, win, sh, form, act, f, hx, hy, hr, sx, sy, lx, ly, wake, px, rim, rw
  const bell = (a, m, w) => { let d = (a - m) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; d /= w; return exp(-d * d); };
  const soft = P => { const n = P.length; X.moveTo((P[n - 2] + P[0]) / 2, (P[n - 1] + P[1]) / 2); for (let i = 0; i < n; i += 2) { const j = (i + 2) % n; X.quadraticCurveTo(P[i], P[i + 1], (P[i] + P[j]) / 2, (P[i + 1] + P[j + 1]) / 2); } X.closePath(); };
  const poly = P => { for (let i = 0; i < P.length; i += 2) X[i ? 'lineTo' : 'moveTo'](P[i], P[i + 1]); X.closePath(); };
  const circ = (x, y, r) => { X.moveTo(x + r, y); X.arc(x, y, max(0, r), 0, TAU); }, oval = (x, y, a, b, q = 0) => { X.moveTo(x + a * cos(q), y + a * sin(q)); X.ellipse(x, y, a, b, q, 0, TAU); };
  /** Fill what f draws. rim: this shape is part of the silhouette. */
  const fill = (c, f, rim = 0) => { X.beginPath(); f(); if (rim && Q.rim && !Q.sh) { X.lineJoin = 'round'; X.strokeStyle = Q.rim; X.lineWidth = Q.rw * 2; X.stroke(); } X.fillStyle = Q.sh || c; X.fill(); }, inside = (f, g) => { if (Q.sh) return; X.save(); X.beginPath(); f(); X.clip(); g(); X.restore(); };
  /** The points of a soft body. f(a) gives how far it reaches at angle a. It trails behind the way it moves, and a thing that hits it leaves its own shape in it. */
  function shape(f, wide = 1, lag = 0) { const P = [], l = hypot(Q.sx, Q.sy), u = l ? Q.sx / l : 0, v = l ? Q.sy / l : 0;
    for (let i = 0; i < N; i++) { const a = i / N * TAU, r = f(a); let x = cos(a) * r * wide, y = sin(a) * r;
      if (lag && l) { const b = x * u + y * v, s = -x * v + y * u, b2 = b + lag * l * (b > 0 ? b * b * 0.62 : b * 0.12), s2 = s * (1 - lag * l * 0.16 * (1 + b * 0.6)); x = b2 * u - s2 * v; y = b2 * v + s2 * u; }
      if (Q.hit) { const dx = x - Q.hx, dy = y - Q.hy, d = hypot(dx, dy) || 1, R = Q.hr; if (d < R) { x = Q.hx + dx / d * R; y = Q.hy + dy / d * R; } }
      P.push(x, y); } return P; }

  /** A soft limb: a tongue of fire, a sheet of water, a run of gold. It bends from x0, y0 past cx, cy to its round tip x1, y1 and gets thinner on the way. */
  function limb(x0, y0, cx, cy, x1, y1, w0, w1, pw = 1) { const n = 7, L = [], R = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u, x = v * v * x0 + 2 * u * v * cx + u * u * x1, y = v * v * y0 + 2 * u * v * cy + u * u * y1, dx = v * (cx - x0) + u * (x1 - cx), dy = v * (cy - y0) + u * (y1 - cy), l = -(hypot(dx, dy) || 1), w = w1 + (w0 - w1) * Math.pow(v, pw); L.push(x - dy / l * w, y + dx / l * w); R.unshift(x + dy / l * w, y - dx / l * w); if (i === n) L.push(x - dy / l * w * 0.5 - dx / l * w, y + dx / l * w * 0.5 - dy / l * w, x + dy / l * w * 0.5 - dx / l * w, y - dx / l * w * 0.5 - dy / l * w); }
    soft(L.concat(R)); }

  // ---------- faces ----------
  const ink = c => { X.fillStyle = X.strokeStyle = c; };
  /** An eye as in the logo: a disc with a flat lid. op 0..1: how open, lean: how the lid slants. */
  const half = (x, y, s, op, lean = 0) => { X.save(); X.translate(x, y); X.rotate(lean); X.beginPath(); if (op < 0.12) X.rect(-s, -s * 0.14, s * 2, s * 0.3); else { const h = asin(clamp(op * 2 - 1, -1, 1)); X.arc(0, 0, s, -h, PI + h); X.closePath(); } X.fill(); X.restore(); };
  const bow = (x, y, w, h, lw) => { X.lineWidth = lw; X.lineCap = 'round'; X.beginPath(); X.moveTo(x - w, y); X.quadraticCurveTo(x, y + h * 2, x + w, y); X.stroke(); }; // h > 0 hangs down
  const dash = (x0, y0, x1, y1, lw) => { X.lineWidth = lw; X.lineCap = 'round'; X.beginPath(); X.moveTo(x0, y0); X.lineTo(x1, y1); X.stroke(); };
  const stare = (x, y, s, p, gx = 0, gy = 0) => { const c = X.fillStyle; X.fillStyle = WHITE; X.beginPath(); circ(x, y, s); X.fill(); X.fillStyle = c; X.beginPath(); circ(x + gx * (s - p) * 0.7, y + gy * (s - p) * 0.7, p); X.fill(); };
  const blink = (n, q) => (Q.t * n + q) % 1 < 0.03, big = () => Q.px < 26 ? 1.34 : 1;
  /** The place of the face: it leads the way it looks, and it flees from what hits it. */
  function look(x, y, k, f) { X.save(); const s = big(); if (Q.hit) X.translate(x - Q.fx * 0.3, y * 0.4 - Q.fy * 0.3); else X.translate(x + Q.lx * 0.2, y + Q.ly * 0.17); X.scale(s, s); ink(Q.sh ? (lum(Q.sh) > 0.6 ? INK : mix(Q.sh, WHITE, 0.75)) : SET[k].i); if (Q.sh) { if (Q.px > 9) { half(-0.24, 0, 0.13, 0.6); half(0.24, 0, 0.13, 0.6); } } else f(); X.restore(); }
  const laugh = (g, s, w, tongue) => { bow(-g, 0.03, s, -s * 0.75, 0.085); bow(g, 0.03, s, -s * 0.75, 0.085); X.beginPath(); X.moveTo(-w, 0.2); X.quadraticCurveTo(0, 0.24, w, 0.2); X.quadraticCurveTo(w * 0.8, 0.2 + w * 1.25, 0, 0.2 + w * 1.25); X.quadraticCurveTo(-w * 0.8, 0.2 + w * 1.25, -w, 0.2); X.fill(); X.fillStyle = tongue; X.beginPath(); X.ellipse(0.02, 0.2 + w * 1.0, w * 0.45, w * 0.24, 0, 0, TAU); X.fill(); };

  // ---------- the five ----------
  const BE = {
    /* White jelly. Bored. Grown up it is a pearl. */
    dot() {
      const { t, form, act, hit } = Q, C = Q.body, dark = lum(C) < 0.5, D = C === WHITE ? SET.dot.d : mix(C, dark ? WHITE : INK, 0.16), P = shape(a => 1 + (hit ? 0 : 0.018 * sin(2 * a + t * 2.3) + 0.014 * sin(3 * a - t * 1.7) + (form ? 0.15 * bell(a, -PI / 2 + 0.3 + Q.sx * 0.5 + 0.12 * sin(t * 1.9), 0.2) : 0)) + act * 0.05 * sin(6 * a + t * 16), 1.01, 0.5), out = () => soft(P);
      const moons = hit ? 0 : form; for (let i = 0; i < moons; i++) { const a = t * 1.1 + i / moons * TAU; fill(form > 2 ? ['#ff7ab0', '#ffd23a', '#5cc4ff'][i] : C, () => circ(cos(a) * 1.42, sin(a) * 1.3, 0.15 + 0.03 * sin(t * 3 + i)), 1); }
      fill(C, out, 1); inside(out, () => { const s = 0.9, ox = -0.12 + Q.sx * 0.1, oy = -0.16 + 0.02 * sin(t * 1.4); X.fillStyle = D; X.fillRect(-2, -2, 4, 4); if (form > 2) { fill('#5cc4ff', () => circ(ox * 0.2, oy * 0.2, 0.99)); fill('#ff9cc4', () => circ(ox * 0.6, oy * 0.6, 0.94)); fill('#ffe07a', () => circ(ox * 0.9, oy * 0.9, 0.9)); } fill(C, () => circ(ox * 1.3, oy * 1.3, form > 2 ? 0.84 : s)); });
      look(0, -0.06, 'dot', () => { if (C !== WHITE && !Q.sh) ink(dark ? WHITE : INK); const s = 0.2; if (hit) { half(-0.34, 0.02, 0.27, 1); X.save(); X.translate(0.38, -0.1); X.rotate(-0.45); X.fillRect(-0.24, -0.06, 0.48, 0.12); X.restore(); return; } if (Q.win) return laugh(0.32, 0.15, 0.17, C); const op = act ? 0.95 : blink(0.29, 0.4) ? 0 : 0.56 + 0.4 * Q.wake; half(-0.3, 0, s, op, act * 0.42); half(0.3, 0, s, op, -act * 0.42); });
    },
    /* Fire: a hot little body with a quiff that never stands still. Cheeky. */
    fire() {
      const { t, form, act, sx, sy } = Q, S = SET.fire; if (Q.hit) return fireHit(); const blue = form > 2, up = 1 + act * 0.2 + max(0, sy) * 0.12 - max(0, -sy) * 0.22;
      /* base x, y, how far the tip goes sideways and up, how thick */
      const T = [[[-0.62, -0.3, -0.14, 0.72, 0.34], [0.5, -0.36, 0.3, 0.8, 0.36], [-0.06, -0.3, 0.36, 1.34, 0.66]], [[-0.64, -0.3, -0.2, 0.84, 0.34], [0.56, -0.3, 0.34, 0.9, 0.34], [-0.3, -0.42, -0.02, 1.1, 0.4], [0.06, -0.3, 0.42, 1.46, 0.6]], [[-0.64, -0.24, -0.3, 0.86, 0.38], [0.6, -0.24, 0.36, 0.92, 0.38], [-0.32, -0.42, -0.1, 1.3, 0.46], [0.1, -0.3, 0.44, 1.66, 0.62]], [[-0.62, -0.18, -0.5, 0.82, 0.4], [0.62, -0.18, 0.52, 0.84, 0.4], [-0.4, -0.4, -0.3, 1.34, 0.46], [0.42, -0.4, 0.38, 1.36, 0.46], [0, -0.3, 0.16, 1.86, 0.56]]][form];
      const layer = (g, z, cy, k) => () => { circ(0.02 * sin(t * 3 + z), cy, g * (1 + 0.012 * sin(t * 9 + z))); T.forEach(([x, y, dx, h, w], i) => { if (k < 0.55 && i < T.length - 1 - (form > 2 ? 2 : 0) || k < 0.8 && form > 1 && i < 2) return; const p = z + i * 2.3, H = h * k * up * (1 + 0.1 * sin(t * 7.1 + p) + 0.07 * sin(t * 11.3 + p * 1.7)), sw = 0.13 * sin(t * 4.6 + p) * h + sx * 0.62 * h, x0 = x * g, y0 = cy + y * g; limb(x0, y0 + 0.12 * g, x0 - dx * 0.55 - 0.1 * sin(t * 4.6 + p + 1) + sx * 0.12, y0 - H * 0.62, x0 + dx * k + sw * k, y0 - H, w * g, 0.075 * (0.6 + 0.4 * k), 0.8); }); };
      for (let i = 0; i < 1 + (form > 0) + (act > 0); i++) { const u = (t * (0.8 + i * 0.13) + i * 0.43) % 1, x = (i % 2 ? -0.6 : 0.62) + sx * (0.6 + u) * 0.8 + 0.12 * sin(t * 4 + i), y = -1.2 - u * 0.75; fill(i % 2 ? S.e : S.c, () => circ(x, y, 0.13 * sin(min(1, u * 1.25 + 0.2) * PI)), 1); } // sparks that let go
      fill(form > 1 ? '#ff4420' : S.c, layer(1, 0, 0.04, 1), 1); fill(form > 1 ? '#ff9a1f' : S.e, layer(form > 1 ? 0.84 : 0.77, 1.3, form > 1 ? 0.17 : 0.24, (form > 1 ? 0.74 : 0.62) + act * 0.12)); if (form || act > 0.3) fill(blue ? '#6fd9ff' : '#ffe887', layer(blue ? 0.7 : 0.6, 2.4, blue ? 0.28 : 0.35, (blue ? 0.54 : 0.48) + act * 0.15)); if (blue) fill('#f4fdff', layer(0.57, 3.1, 0.38, 0.36 + act * 0.1));
      look(0.02, 0.3, 'fire', () => { if (blue && !Q.sh) ink('#1b2a78'); if (Q.win) return laugh(0.25, 0.13, 0.19, '#ff6a3a'); const op = blink(0.31, 0.1) ? 0 : 0.72 + 0.2 * Q.wake; half(-0.25, 0, 0.14, op, 0.4 + act * 0.2); half(0.25, 0, 0.14, op, -0.4 - act * 0.2);
        if (act > 0.5) { X.beginPath(); X.moveTo(-0.19, 0.22); X.lineTo(0.22, 0.18); X.quadraticCurveTo(0.18, 0.44, 0, 0.44); X.quadraticCurveTo(-0.15, 0.44, -0.19, 0.22); X.fill(); } else { X.lineWidth = 0.08; X.lineCap = 'round'; X.beginPath(); X.moveTo(-0.13, 0.28); X.quadraticCurveTo(0.06, 0.39, 0.19, 0.23); X.stroke(); } });
    },
    /* Water: a full drop that comes along a moment later. Dreamy, wakes up when danger is near. */
    water() {
      const { t, form, act, hit, sx, sy } = Q, S = SET.water; if (hit) return waterHit();
      const fast = min(1, hypot(sx, sy)), tip = atan2(fast * 0.75 - 1 + sy * 1.3, sx * 1.4 + 0.001) + 0.16 * sin(t * 1.3), P = shape(a => 0.985 + 0.034 * sin(2 * a + t * 2.6) + 0.024 * sin(3 * a - t * 1.9) + (0.3 + 0.03 * sin(t * 2.2)) * bell(a, tip, 0.3) + 0.04 * bell(a, PI / 2, 0.9) + act * 0.03 * sin(5 * a - t * 9), 1.03, 0.6), out = () => soft(P), dx = sx * 0.16, dy = sy * 0.14;
      if (form > 1) for (let i = 0; i < form; i++) { const a = -t * 0.9 + i / form * TAU, x = cos(a) * 1.5 + sx * 0.3, y = sin(a) * 0.5 + 0.1, s = 0.13 + 0.04 * sin(a); if (sin(a) < 0) fill(S.e, () => circ(x, y, s), 1); }
      const C = form > 2 ? '#1c7cf2' : S.c, crest = form > 2 ? 1 : act > 0.3 ? act : 0, place = () => { X.translate(0.02 + sx * 0.25, -0.68); X.rotate(sx * 0.35 + 0.05 * sin(t * 2)); X.scale(crest, crest); }, curl = () => { X.moveTo(-0.95, 0.32); X.bezierCurveTo(-0.86, -0.42, -0.28, -0.98, 0.34, -0.86); X.bezierCurveTo(0.8, -0.76, 0.86, -0.3, 0.52, -0.22); X.bezierCurveTo(0.6, -0.5, 0.16, -0.56, 0.1, -0.2); X.bezierCurveTo(0.08, 0.06, 0.5, 0.2, 0.86, 0.3); X.quadraticCurveTo(0, 0.05, -0.95, 0.32); X.closePath(); }; if (crest && Q.rim) { X.save(); place(); fill(C, curl, 1); X.restore(); }
      fill(C, out, 1); inside(out, () => { X.fillStyle = S.e; X.fillRect(-2.5, -2.5, 5, 5); const w = 0.05 * sin(t * 1.7); fill(form > 2 ? '#1c7cf2' : S.c, () => oval(-0.13 + dx, -0.2 + dy + w, 1.05, 1.08, 0.2)); if (form) { fill(S.d, () => { const y = -0.02 + dy; X.moveTo(-2, 2); X.lineTo(-2, y); for (let x = -1.4; x <= 1.41; x += 0.2) X.lineTo(x, y + 0.6 + x * sx * 0.5 + 0.05 * sin(x * 4 + t * 3)); X.lineTo(2, 2); X.closePath(); }); fill(S.e, () => { for (let i = 0; i < form + 1; i++) { const u = (t * 0.32 + i * 0.37) % 1; circ(-0.5 + i * 0.36 + 0.06 * sin(t * 2 + i), 0.96 - u * 0.36, 0.07 * sin(u * PI)); } }); } });
      if (crest) { X.save(); place(); fill(C, curl); fill('#ffffff', () => { X.moveTo(-0.5, -0.5); X.bezierCurveTo(-0.2, -0.9, 0.1, -0.96, 0.34, -0.9); X.bezierCurveTo(0.82, -0.8, 0.9, -0.28, 0.52, -0.2); X.bezierCurveTo(0.7, -0.5, 0.4, -0.72, 0.16, -0.7); X.bezierCurveTo(-0.1, -0.72, -0.3, -0.62, -0.5, -0.5); X.closePath(); }); X.restore(); if (form > 2) inside(out, () => fill('#1c7cf2', () => oval(0, -0.66 + dy, 0.7, 0.3))); }
      if (!Q.sh) { fill('#e9f8ff', () => oval(-0.47 + dx, -0.4 + dy, 0.2, 0.1, -0.85 + sx * 0.3)); fill('#e9f8ff', () => circ(-0.66 + dx, -0.12 + dy, 0.055)); }
      if (form > 1) for (let i = 0; i < form; i++) { const a = -t * 0.9 + i / form * TAU, x = cos(a) * 1.5 + sx * 0.3, y = sin(a) * 0.5 + 0.1; if (sin(a) >= 0) fill(S.e, () => circ(x, y, 0.13 + 0.04 * sin(a)), 1); }
      look(0.02, 0.2, 'water', () => { if (form && !Q.sh) ink('#041a4a'); if (Q.win) return laugh(0.25, 0.12, 0.14, S.e); if (act > 0.4) { half(-0.25, 0, 0.14, 0.72, 0.34); half(0.25, 0, 0.14, 0.72, -0.34); dash(-0.1, 0.27, 0.1, 0.27, 0.075); return; }
        const w = Q.wake; if (w < 0.35) { bow(-0.25, -0.01, 0.12, 0.065, 0.07); bow(0.25, -0.01, 0.12, 0.065, 0.07); } else { X.beginPath(); oval(-0.25, 0, 0.1, 0.05 + 0.1 * w); oval(0.25, 0, 0.1, 0.05 + 0.1 * w); X.fill(); } X.beginPath(); oval(0.01, 0.23, 0.05 + 0.012 * sin(t * 1.4), 0.045 + 0.02 * sin(t * 1.4)); X.fill(); });
    },
    /* Stone: a boulder that leans into every turn. Its brow is the edge of the rock. Grumpy, and it lets moss live on its head. */
    stone() {
      const { t, form, act, hit } = Q, q = hit ? 0 : (Q.roll || 0) + 0.035 * sin(t * 1.1) + act * 0.05 * sin(t * 40); if (hit) return stoneHit();
      X.save(); X.rotate(q); rock(1); X.restore(); look(0, 0.12, 'stone', () => rockFace(0));
    },
    /* Gold: melted, slow and heavy, with one hard light on it. It drips. Smug. */
    gilt() {
      const { t, form, act, hit, sx, sy } = Q, S = SET.gilt, C = act ? mix(S.c, '#ffe45c', act * 0.7) : S.c; if (hit) return giltHit();
      const u = (t * 0.21) % 1, L1 = u < 0.72 ? 0.12 + 0.5 * Math.pow(u / 0.72, 1.6) : 0.12 + 0.5 * exp(-(u - 0.72) * 30), v = 0.14 + 0.2 * Math.pow(sin((t * 0.13 + 0.4) * PI), 2), xa = -0.26 - sx * 0.2, P = shape(a => { const y = sin(a); return 0.985 + 0.012 * sin(2 * a + t * 1.1) + 0.085 * bell(a, 0.55, 0.62) + 0.085 * bell(a, PI - 0.55, 0.62) - 0.05 * bell(a, -0.8, 0.5) - 0.05 * bell(a, -2.34, 0.5) - (y > 0 ? 0.05 * y : 0); }, 1.08, 0.26), out = () => { soft(P); drip(xa, L1, 0.19); if (form) drip(xa + 0.6, v, 0.13); };
      if (u > 0.72) { const k = (u - 0.72) / 0.28; fill(S.c, () => { const x = xa - 0.04 - sx * 0.3, y = 1.5 + k * k * 1.6, s = 0.14 * (1 - k * 0.6); X.moveTo(x, y - s * 1.9); X.quadraticCurveTo(x + s * 1.5, y + s, x, y + s); X.quadraticCurveTo(x - s * 1.5, y + s, x, y - s * 1.9); }, 1); }
      const cr = form > 1 && !Q.sh ? form - 1 : 0, pk = cr && peaks(cr); if (cr) crown(C, pk); // it wears a crown of itself
      fill(C, out, 1); inside(out, () => { X.fillStyle = S.d; X.fillRect(-3, -3, 6, 6); fill(C, () => { oval(-0.17 + sx * 0.06, -0.13 + sy * 0.05, 1.12, 1.04, 0.35); X.rect(xa - 0.6, 0.5, 0.86, 1.5); }); fill('#ffe08a', () => { X.moveTo(0.98, 0.1); X.bezierCurveTo(0.96, 0.46, 0.72, 0.74, 0.44, 0.84); X.bezierCurveTo(0.68, 0.62, 0.86, 0.4, 0.98, 0.1); });
        if (cr) { X.fillStyle = X.strokeStyle = C; X.lineWidth = 0.05; X.beginPath(); X.arc(0, 0.1, 1.1, PI * 1.15, PI * 1.85); X.stroke(); X.beginPath(); oval(0, -0.76, 0.6, 0.16); X.fill(); } X.save(); const g = act ? (t * 1.4 % 1) * 2.6 - 1.3 : sx * 0.12; X.translate(act ? g : g, 0); fill(S.e, () => { X.moveTo(-0.84, -0.06); X.bezierCurveTo(-0.86, -0.5, -0.56, -0.8, -0.14, -0.84); X.bezierCurveTo(-0.46, -0.66, -0.64, -0.44, -0.66, -0.08); X.quadraticCurveTo(-0.74, 0.04, -0.84, -0.06); }); fill(S.e, () => oval(0.08, -0.83, 0.1, 0.05, 0.05)); X.restore(); });
      if (cr) jewels(cr, pk);
      look(0.05, 0.1, 'gilt', () => { if (Q.win) return laugh(0.26, 0.13, 0.17, S.c); const op = act ? 0.75 : blink(0.23, 0.6) ? 0 : 0.42 + 0.4 * Q.wake; half(-0.26, 0.02, 0.14, op, 0.06 + act * 0.35); half(0.26, 0.02, 0.14, op, 0.06 - act * 0.4); if (!act) bow(0.28, -0.2, 0.13, -0.045, 0.06); X.lineWidth = 0.07; X.lineCap = 'round'; X.beginPath(); X.moveTo(-0.12, 0.31); X.quadraticCurveTo(0.08, 0.38, 0.19, 0.25); X.stroke(); });
    },
  };

  // ---------- stone, in pieces ----------
  const EDGE = [-0.5, -0.94, 0.26, -1.05, 0.9, -0.62, 1.1, 0.14, 0.8, 0.8, 0.04, 1.0, -0.8, 0.84, -1.09, 0.16, -0.98, -0.48];
  const boulder = () => { const n = EDGE.length; X.moveTo((EDGE[n - 2] + EDGE[0]) / 2, (EDGE[n - 1] + EDGE[1]) / 2); for (let i = 0; i < n; i += 2) { const j = (i + 2) % n; X.arcTo(EDGE[i], EDGE[i + 1], (EDGE[i] + EDGE[j]) / 2, (EDGE[i + 1] + EDGE[j + 1]) / 2, 0.5); } X.closePath(); };
  function crystal(x, y, h, w, a, c) { X.save(); X.translate(x, y); X.rotate(a); fill(c[0], () => poly([-w, 0.2, -w, -h * 0.62, 0, -h, w, -h * 0.68, w, 0.2]), 1); if (!Q.sh) { fill(c[1], () => poly([-w, 0.2, -w, -h * 0.62, 0, -h, -w * 0.1, -h * 0.5, -w * 0.1, 0.2])); } X.restore(); }
  function rock(moss) { const { t, form, act } = Q, S = SET.stone, frown = act * 0.08 - Q.wake * 0.05, glow = form > 2 ? '#5ef0ff' : '#ffb03a';
    const K = form > 2 ? ['#22c3e6', '#a8f6ff'] : ['#8b6cf0', '#c9b8ff']; const G = [[], [[0.5, -0.78, 0.36, 0.13, 0.4]], [[0.66, -0.66, 0.5, 0.15, 0.62], [0.3, -0.88, 0.7, 0.19, 0.16]], [[-0.78, -0.5, 0.62, 0.15, -0.72], [0.8, -0.56, 0.7, 0.17, 0.74], [-0.1, -0.9, 0.7, 0.17, -0.12], [0.36, -0.86, 1.02, 0.22, 0.2]]][form]; for (const [x, y, h, w, a] of G) crystal(x, y, h, w, a, K);
    fill(S.c, boulder, 1); inside(boulder, () => { X.lineJoin = 'round'; X.lineWidth = 0.1;
      const plane = (c, P) => { X.fillStyle = X.strokeStyle = c; X.beginPath(); poly(P); X.fill(); X.stroke(); }; plane(S.d, [1.3, -0.3, 0.78, 0.24, 0.42, 0.72, -0.42, 0.7, -1.2, 0.5, -1.3, 1.4, 1.4, 1.4]); plane(S.e, [-1.4, -0.3, -0.72, -0.3, -0.05, -0.12 + frown, 0.62, -0.34, 1.02, -0.72, 0.6, -1.4, -1.4, -1.4]);
      if (form > 2 || act > 0.3) { X.strokeStyle = glow; X.lineWidth = 0.09 + 0.02 * sin(t * 5); X.lineCap = 'round'; for (const P of [[-1.05, 0.1, -0.74, 0.2, -0.62, 0.46, -0.72, 0.72], [-0.74, 0.2, -0.56, 0.12], [0.56, 1.0, 0.5, 0.72, 0.74, 0.5, 0.7, 0.24, 1.1, 0.1], [0.74, 0.5, 1.0, 0.52], [0.3, -1.1, 0.24, -0.78, 0.44, -0.6]]) { X.beginPath(); for (let i = 0; i < P.length; i += 2) X.lineTo(P[i], P[i + 1]); X.stroke(); } }
      else if (form) { X.strokeStyle = S.d; X.lineWidth = 0.06; X.lineCap = 'round'; X.beginPath(); X.moveTo(0.5, -0.86); X.lineTo(0.4, -0.66); X.lineTo(0.54, -0.52); X.stroke(); } });
    if (moss) { const m = form ? 1.12 : 1; X.save(); X.translate(-0.4, -0.94); X.rotate(-0.36); X.scale(m, m); fill('#3da35d', () => { X.moveTo(-0.54, 0.16); X.bezierCurveTo(-0.62, -0.1, -0.36, -0.2, -0.24, -0.15); X.bezierCurveTo(-0.1, -0.3, 0.16, -0.28, 0.24, -0.12); X.bezierCurveTo(0.42, -0.2, 0.62, -0.02, 0.54, 0.14); X.bezierCurveTo(0.52, 0.3, 0.38, 0.3, 0.33, 0.17); X.bezierCurveTo(0.28, 0.46, 0.06, 0.52, 0.02, 0.24); X.bezierCurveTo(-0.04, 0.38, -0.24, 0.38, -0.25, 0.2); X.bezierCurveTo(-0.3, 0.36, -0.48, 0.34, -0.54, 0.16); X.closePath(); }, 1); if (!Q.sh) fill('#74c768', () => { oval(-0.2, -0.02, 0.2, 0.06, -0.12); oval(0.16, -0.06, 0.1, 0.05, 0.1); }); X.restore(); } }
  function rockFace(side) { const s = 0.125; if (Q.win) return laugh(0.26, 0.12, 0.15, SET.stone.e); const op = blink(0.21, 0.3) ? 0 : 0.6 + 0.25 * Q.wake; half(-0.25, 0.02, s, op, 0.3 + Q.act * 0.2); half(0.25, 0.02, s, op, -0.3 - Q.act * 0.2); if (Q.act > 0.4) { dash(-0.16, 0.3, 0.16, 0.3, 0.09); } else bow(0, 0.31, 0.13, -0.045, 0.07); }

  // ---------- how each is hit ----------
  /** Water: it splashes up around the thing and cannot believe it. */
  function waterHit() {
    const { t, f, hr } = Q, S = SET.water, flat = hr > 1.6, j = i => 0.045 * sin(t * 6 + i * 2), P = shape(a => 0.97 + 0.03 * sin(3 * a + t * 5) + 0.16 * bell(a, f + PI / 2, 0.7) + 0.16 * bell(a, f - PI / 2, 0.7), 1), out = () => soft(P), turn = g => { X.save(); X.rotate(f + PI / 2); g(); X.restore(); };
    const sheets = flat ? [[0.6, 0, 1.2, -0.5, 1.86, -0.42, 0.4, 0.12], [-0.6, 0, -1.2, -0.4, -1.7, -0.5, 0.4, 0.1], [0.7, 0.3, 1.3, 0.1, 1.6, 0.16, 0.3, 0.08], [-0.7, 0.3, -1.3, 0.2, -1.8, 0.1, 0.3, 0.09]] : [[0.62, -0.1, 0.92, -1.0, 1.42, -1.42, 0.4, 0.1], [-0.6, -0.1, -0.94, -1.2, -1.24, -1.72, 0.4, 0.12], [0.5, 0.1, 1.2, -0.5, 1.74, -0.6, 0.32, 0.09], [-0.5, 0.1, -1.2, -0.4, -1.62, -0.74, 0.32, 0.08], [0.5, 0.4, 1.2, 0.2, 1.5, 0.12, 0.26, 0.07]];
    const D = flat ? [[2.2, -0.34, 0.12], [-2.02, -0.3, 0.15], [1.94, 0.2, 0.08], [-2.1, 0.24, 0.07], [1.5, 0.62, 0.1]] : [[1.66, -1.74, 0.14], [-1.34, -2.12, 0.1], [-1.66, -1.36, 0.13], [2.06, -0.66, 0.09], [-1.98, -0.84, 0.1], [1.5, -1.06, 0.07], [-1.5, -0.2, 0.08], [1.8, 0.06, 0.07]];
    turn(() => { fill(S.c, () => sheets.forEach(([a, b, c, d, x, y, w, e], i) => limb(a, b, c, d + j(i), x + j(i + 1), y + j(i), w, e)), 1); fill(S.c, () => D.forEach(([x, y, s], i) => circ(x + j(i), y + j(i + 2) * 2, s)), 1); });
    fill(S.c, out, 1); turn(() => fill(S.c, () => sheets.forEach(([a, b, c, d, x, y, w, e], i) => limb(a, b, c, d + j(i), x + j(i + 1), y + j(i), w, e)))); inside(out, () => { X.beginPath(); X.lineWidth = 0.3; X.strokeStyle = S.e; X.ellipse(-0.1, -0.12, 1.12, 1.1, 0.2, -0.3, 2.3); X.stroke(); X.strokeStyle = S.d; X.lineWidth = 0.2; X.beginPath(); X.arc(Q.hx, Q.hy, hr + 0.08, 0, TAU); X.stroke(); });
    turn(() => { ink('#dff4ff'); for (const [i, q] of [[0, 1], [1, 1]]) { const [a, b, c, d, x, y] = sheets[i]; X.lineWidth = 0.075; X.lineCap = 'round'; X.beginPath(); X.moveTo(lerp(a, c, 0.75) + (c > 0 ? 0.03 : -0.03), lerp(b, d, 0.62)); X.quadraticCurveTo(c, d * 0.92 + j(i), lerp(c, x, 0.6), lerp(d, y, 0.6) + j(i)); if (!Q.sh) X.stroke(); } });
    look(0, 0.1, 'water', () => { stare(-0.32, -0.02, 0.27, 0.085, Q.fx, Q.fy); stare(0.32, -0.08, 0.22, 0.07, Q.fx, Q.fy); X.beginPath(); oval(0.02, 0.4, 0.12, 0.15 + 0.02 * sin(t * 12)); X.fill(); });
  }
  /** Fire: squashed and half blown out. Soot where the thing sits, the last flames flattened to the sides, and smoke. */
  function fireHit() {
    const { t, f } = Q, S = SET.fire, A = ['#d3ccdd', '#aaa2ba'], P = shape(a => 0.95 + 0.17 * bell(a, f + PI / 2, 0.8) + 0.17 * bell(a, f - PI / 2, 0.8), 1), out = () => soft(P), turn = g => { X.save(); X.rotate(f + PI / 2); g(); X.restore(); }, fl = i => 0.09 * sin(t * 8 + i * 2.1) + 0.05 * sin(t * 13 + i);
    const puff = (x, y, s, i) => { const u = (t * 0.3 + i * 0.31) % 1, q = s * (0.75 + 0.35 * sin(u * PI)), xx = x + 0.1 * sin(t * 1.6 + i), yy = y - u * 0.3; fill(A[i % 2], () => { circ(xx, yy, q); circ(xx + q * 0.85, yy + q * 0.35, q * 0.62); circ(xx - q * 0.8, yy + q * 0.3, q * 0.7); }); };
    const side = cos(f) > 0.2 ? -1 : 1; puff(side * 1.0, -1.0, 0.34, 0); puff(side * 1.36, -1.62, 0.23, 1); puff(-side * 1.24, -0.94, 0.24, 2);
    const T = [[0.6, -0.1, 1.2, -0.2, 1.62, -0.6, 0.36], [-0.6, -0.1, -1.2, -0.14, -1.56, -0.5, 0.36], [0.6, 0.36, 1.3, 0.4, 1.66, 0.06, 0.34], [-0.6, 0.36, -1.24, 0.46, -1.7, 0.16, 0.34]], licks = (k, w) => T.forEach(([a, b, c, d, x, y, e], i) => limb(a * k, b * k + (1 - k) * 0.35, c * k, d * k + (1 - k) * 0.35, x * k + fl(i) * 0.5, y * k + (1 - k) * 0.35 + fl(i + 3), e * w, 0.07, 0.8));
    turn(() => fill(S.c, () => licks(1, 1), 1)); fill(S.c, out, 1); turn(() => { fill(S.c, () => licks(1, 1)); fill(S.e, () => { oval(0, 0.34, 0.86, 0.56); licks(0.76, 0.8); }); if (Q.form > 2) fill('#6fd9ff', () => oval(0, 0.4, 0.72, 0.48)); fill(Q.form > 2 ? '#c2efff' : '#ffe887', () => oval(0, 0.42, 0.62, 0.42)); });
    inside(out, () => { const ash = (d, c) => { X.fillStyle = c; X.beginPath(); const R = Q.hr + d; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU, q = R + 0.05 * sin(a * 9 + 1) + 0.03 * sin(a * 14 + t); X.lineTo(Q.hx + cos(a) * q, Q.hy + sin(a) * q); } X.fill(); }; ash(0.27, '#a3261c'); ash(0.17, '#4c3b57'); });
    look(0.02, 0.24, 'fire', () => { stare(-0.29, 0, 0.22, 0.085, Q.fx, Q.fy); X.lineWidth = 0.09; X.lineCap = X.lineJoin = 'round'; X.beginPath(); X.moveTo(0.42, -0.12); X.lineTo(0.19, 0.0); X.lineTo(0.42, 0.11); X.stroke(); X.beginPath(); X.moveTo(-0.22, 0.35); for (let i = 1; i < 6; i++) X.lineTo(-0.22 + i * 0.09, 0.35 + (i % 2 ? -0.05 : 0.05)); X.stroke(); });
  }
  /** Stone: in two. Each half keeps one eye, and is offended. */
  function stoneHit() {
    const { t, f } = Q, S = SET.stone; let q = f + PI / 2; while (q > PI / 2) q -= PI; while (q < -PI / 2) q += PI; q = clamp(q, -0.5, 0.5); const Z = [0.02, -3, 0.02, -0.62, -0.15, -0.3, 0.1, 0.02, -0.12, 0.36, 0.1, 0.66, -0.02, 0.9, 0, 3], wob = 0.02 * sin(t * 6);
    for (const [x, y, s, a] of [[-1.35, -0.72, 0.13, 1], [1.42, -0.5, 0.1, 2], [1.2, -1.05, 0.15, 0.4], [-1.1, -1.2, 0.08, 2]]) { X.save(); X.translate(x, y + 0.04 * sin(t * 4 + x)); X.rotate(a + t * 0.6 * (x > 0 ? 1 : -1)); fill(x > 0 ? S.e : S.c, () => poly([-s, -s * 0.5, s * 0.3, -s, s, s * 0.2, -s * 0.2, s]), 1); X.restore(); }
    X.save(); if (Q.hr > 1.6) { X.beginPath(); X.rect(-4, -4, 8, 8); X.arc(Q.hx, Q.hy, Q.hr, 0, TAU, true); X.clip(); }
    for (const e of [-1, 1]) { X.save(); X.rotate(q); X.translate(e * 0.17, 0.98); X.rotate(e * (0.2 + wob)); X.translate(0, -0.98);
      const cut = d => { X.beginPath(); X.moveTo(e * 4, -3); for (let i = 0; i < Z.length; i += 2) X.lineTo(Z[i] + d * e, Z[i + 1]); X.lineTo(e * 4, 3); X.closePath(); }, up = g => { X.rotate(-q); g(); X.rotate(q); };
      X.save(); cut(-0.13); X.clip(); up(() => fill('#d8dbe8', boulder, 1)); X.restore(); X.save(); cut(0); X.clip(); up(() => rock(1)); X.restore();
      up(() => look(0, 0.12, 'stone', () => { ink(S.i); if (e < 0) { stare(-0.4, 0, 0.19, 0.085, Q.fx, Q.fy); dash(-0.62, -0.24, -0.26, -0.33, 0.08); dash(-0.42, 0.36, -0.24, 0.31, 0.085); } else { stare(0.42, 0.04, 0.19, 0.085, Q.fx, Q.fy); dash(0.24, -0.16, 0.6, -0.26, 0.08); X.lineWidth = 0.085; X.beginPath(); X.moveTo(0.18, 0.36); X.quadraticCurveTo(0.34, 0.34, 0.42, 0.46); X.stroke(); } })); X.restore(); }
    X.restore();
  }
  /** A thick drip under Gold: a neck and a heavy round end. */
  const drip = (x, l, w) => { const y0 = 0.9, y1 = 0.95 + l, m = min(w, 0.06 + l * 0.5), n = w * (1 - 0.3 * clamp(l * 1.6 - 0.3, 0, 1)); X.moveTo(x + w * 2.1, y0 - 0.16); X.bezierCurveTo(x + w * 1.5, y0 + 0.02, x + n * 1.05, y0 + 0.05, x + n, lerp(y0, y1, 0.45)); X.quadraticCurveTo(x + n, y1 - w, x + w, y1 - m * 0.5); X.ellipse(x, y1 - m * 0.4, w, m, 0, 0, PI); X.quadraticCurveTo(x - n, y1 - w, x - n, lerp(y0, y1, 0.45)); X.bezierCurveTo(x - n * 1.05, y0 + 0.05, x - w * 1.5, y0 + 0.02, x - w * 2.1, y0 - 0.2); X.closePath(); };
  const peaks = cr => [[-0.74, 0.44], [0, 0.6], [0.74, 0.44]].map(([x, h], i) => [x * 0.9 + Q.sx * h * 0.35 + 0.015 * sin(Q.t * 1.6 + i * 2), -0.86 + abs(x) * 0.3 - h * (0.42 + 0.33 * cr) - 0.02 * sin(Q.t * 2.1 + i), 0.09 + 0.03 * cr]);
  const crown = (c, [a, b, d]) => fill(c, () => { X.moveTo(-0.84, -0.4); X.quadraticCurveTo(-0.8, -0.8, a[0] - 0.03, a[1]); X.quadraticCurveTo(-0.52, -0.92, -0.36, -0.94); X.quadraticCurveTo(-0.14, -1.0, b[0], b[1]); X.quadraticCurveTo(0.14, -1.0, 0.36, -0.94); X.quadraticCurveTo(0.52, -0.92, d[0] + 0.03, d[1]); X.quadraticCurveTo(0.8, -0.8, 0.84, -0.4); X.quadraticCurveTo(0, -0.62, -0.84, -0.4); X.closePath(); for (const [x, y, q] of [a, b, d]) circ(x, y, q); }, 1);
  const jewels = (cr, pk) => { if (cr > 1) pk.forEach(([x, y], i) => fill(['#ff4f94', WHITE, '#35c9ff'][i], () => circ(x, y, 0.085))); };
  /** Gold: too soft. The dent keeps the exact shape of what hit it. */
  function giltHit() {
    const { t, f, hr, sx, sy, form } = Q, S = SET.gilt, flat = hr > 1.6, w = flat ? 1.35 : 0.92, P = shape(a => 0.96 + 0.12 * bell(a, f - w, 0.3) + 0.12 * bell(a, f + w, 0.3) + 0.2 * bell(a, f + PI / 2 + 0.1, 0.55) + 0.2 * bell(a, f - PI / 2 - 0.1, 0.55), 1.02), xa = -0.3, out = () => { soft(P); drip(xa, 0.42 + 0.05 * sin(t * 2), 0.18); drip(xa + 0.6, 0.2, 0.12); };
    fill(S.c, out, 1); inside(out, () => { X.fillStyle = S.d; X.fillRect(-3, -3, 6, 6); fill(S.c, () => { oval(-0.17 + sx * 0.06, -0.13 + sy * 0.05, 1.12, 1.04, 0.35); X.rect(xa - 0.6, 0.5, 0.86, 1.5); }); fill('#ffe08a', () => { X.moveTo(0.98, 0.1); X.bezierCurveTo(0.96, 0.46, 0.72, 0.74, 0.44, 0.84); X.bezierCurveTo(0.68, 0.62, 0.86, 0.4, 0.98, 0.1); });
      X.fillStyle = S.d; X.beginPath(); X.arc(Q.hx, Q.hy, hr + 0.17, 0, TAU); X.fill(); X.strokeStyle = S.e; X.lineCap = 'round'; X.lineWidth = 0.07; X.beginPath(); X.arc(Q.hx, Q.hy, hr + 0.26, f + PI + 0.18, f + PI + (flat ? 0.3 : 0.8)); X.stroke();
      if (hypot(-0.9 - Q.hx, -0.15 - Q.hy) > hr + 0.55) fill(S.e, () => { X.moveTo(-0.98, 0.16); X.bezierCurveTo(-1.02, -0.22, -0.9, -0.42, -0.78, -0.46); X.bezierCurveTo(-0.84, -0.26, -0.84, -0.06, -0.82, 0.16); X.quadraticCurveTo(-0.9, 0.28, -0.98, 0.16); }); });
    if (form > 1) { const e = cos(f) > 0.1 ? -1 : 1, pk = peaks(form - 1); X.save(); X.translate(e * 1.3, -0.72 + 0.05 * sin(t * 3)); X.rotate(e * 0.75 + 0.08 * sin(t * 3)); X.scale(0.72, 0.72); X.translate(0, 0.75); crown(S.c, pk); jewels(form - 1, pk); X.restore(); } // there goes the crown
    look(0.02, 0.3, 'gilt', () => { stare(-0.3, -0.02, 0.22, 0.09, Q.fx, Q.fy); half(0.3, 0.02, 0.16, 0.4, -0.1); dash(0.14, -0.2, 0.46, -0.13, 0.065); X.lineWidth = 0.075; X.beginPath(); X.moveTo(-0.16, 0.34); X.quadraticCurveTo(-0.06, 0.26, 0.03, 0.34); X.quadraticCurveTo(0.12, 0.42, 0.22, 0.32); X.stroke(); });
  }

  /** o: t time. shade: one flat colour for a being you do not have yet; only its eyes shine. lx, ly: where it looks (-1..1). mood: 'hit' or 'win'. on: the ground, bad: the colour of danger, body: the colour of the plain dot in this world. wake 0..1: danger is near. va, vs: which way and how fast (0..1) it moves; sx, sy: instead of these, how far its material trails behind; roll: how far Stone leans. run: drawn in a run. exact: the circle is exactly at x, y (always so when struck).
      form 0..3: how grown. act 0..1: its power works. full: its ring is full, it cannot wait.
      Struck: from: the angle at which the thing is (default above), hr: how big the thing is (the circle is 1), deep: how far its edge is from the middle. */
  function draw(k, x, y, r, o = {}) {
    const px = r * BALL; if (px < 0.5 || !SET[k]) return; const hit = o.mood === 'hit', win = o.mood === 'win', t = o.t || 0, vs = o.vs || 0, body = o.body || WHITE, ground = o.on || SET[k].bg, bad = o.bad || INK, f = o.from === undefined ? -PI / 2 : o.from, hr = o.hr || 0.66, d = (o.deep === undefined ? 0.67 : o.deep) + hr, still = o.exact || hit;
    Q = { t, hit, win, sh: o.shade, form: clamp(o.form | 0, 0, 3), act: hit ? 0 : clamp(+(o.act || 0), 0, 1), px, body, f, fx: cos(f), fy: sin(f), hr: hr + 0.07, hx: cos(f) * d, hy: sin(f) * d, sx: hit ? 0 : clamp(o.sx === undefined ? -cos(o.va || 0) * vs : o.sx, -1.2, 1.2), sy: hit ? 0 : clamp(o.sy === undefined ? -sin(o.va || 0) * vs : o.sy, -1.2, 1.2), roll: o.roll === undefined ? cos(o.va || 0) * vs * 0.4 : o.roll, lx: clamp(o.lx || 0, -1, 1), ly: clamp(o.ly || 0, -1, 1), wake: o.wake || 0, rim: rimOf(k, k === 'dot' ? body : SET[k].c, ground, bad), rw: clamp(1.35 / px, 0.03, 0.12) };
    X.save(); X.translate(x, y); X.scale(px, px); if (!o.run && !still) { X.translate(0, FIT[k][1] * (1 + Q.form * 0.16) + (Q.form && k !== 'dot' ? Q.form * 0.03 : 0)); const z = FIT[k][0] * (1 - Q.form * (k === 'dot' ? 0.02 : 0.035)); X.scale(z, z); }
    if (o.full && !hit && !Q.act) { const u = t * 1.5 % 1, h = u < 0.56 ? abs(sin(u / 0.56 * TAU)) : 0, s = u < 0.56 ? (h - 0.35) * 0.13 : 0; X.translate(0, 1 - h * 0.2); X.scale(1 - s, 1 + s); X.translate(0, -1); } // two small hops, a rest, again
    if (win) { const h = abs(sin(t * 5)), s = (h - 0.4) * 0.12; X.translate(0, 1 - h * 0.16); X.scale(1 - s, 1 + s); X.translate(0, -1); }
    if (Q.act) { const z = 1 + Q.act * (0.13 + 0.03 * sin(t * 17)); X.scale(z, z); }
    BE[k](); X.restore();
  }
  return { draw, on, BALL, ink: k => SET[k].c, bg: k => SET[k].bg, deep: k => SET[k].d, light: k => SET[k].e };
})();
