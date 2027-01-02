"use strict";
/* MAGIC: how the eleven powers look (their rules are POWERS in game.js). ground() lies under all danger, over() above it.
   Every power is one shape and one motion in its own colour, and what you see is what hits. Plain paths and small kept pictures only: no gradient is made in a run. */
const Magic = (() => {
  const { sin, cos, min, max, abs, hypot, sqrt, PI } = Math;
  const RAINBOW = ['#ff5a86', '#ffa23c', '#ffe24a', '#52e08f', '#45bfff', '#a07bff'];
  const path = (P, close = true) => { X.beginPath(); for (let i = 0; i < P.length; i++) { if (i) X.lineTo(P[i][0], P[i][1]); else X.moveTo(P[i][0], P[i][1]); } if (close) X.closePath(); };
  const line = (P, c, w) => { X.strokeStyle = c; X.lineWidth = w; X.lineCap = X.lineJoin = 'round'; path(P, false); X.stroke(); };
  /* the point where a line leaves you: at the edge of your body, never over your face */
  const from = (a, b, r = 21) => { const D = hypot(b[0] - a[0], b[1] - a[1]); return D < r * 1.4 ? a : [a[0] + (b[0] - a[0]) * r / D, a[1] + (b[1] - a[1]) * r / D]; };
  /* 0..1 while a power works: it comes quickly and goes quickly */
  const life = g => clamp((g.actFull - g.act) * 6, 0, 1) * clamp(g.act * 5, 0, 1);

  /* ---- small kept pictures ---- */
  const lavaS = () => sprite('mlava', 46, 46, () => { const q = X.createRadialGradient(-3, -4, 1, 0, 0, 20); q.addColorStop(0, '#fff6c0'); q.addColorStop(0.42, '#ffd23c'); q.addColorStop(0.72, '#ff7a1e'); q.addColorStop(0.9, '#e8381c'); q.addColorStop(1, 'rgba(232,56,28,0)'); X.fillStyle = q; disc(0, 0, 20); });

  /* ---- on the ground ---- */
  /** Water: a wave with a white crest, as wide as it reaches. */
  function wave(c, g, t) {
    if (Fun.surge(c, t)) return; /* the painted one. Below: only until it is unpacked */
    const a0 = X.globalAlpha, w = c.w, n = 26, wide = w > V.W * 0.6, C = g.grown > 2 ? ['#0c2c94', '#1f78f0', '#4fd0ff'] : ['#1f7cf6', '#38b8ff', '#8deeff'];
    const env = u => (wide ? 1 : Math.pow(max(0, 1 - u * u), 0.4)), top = (u, o, q) => c.y + o + (wide ? 34 : 54) * u * u + sin(u * w / 34 + t * q) * 6;
    X.globalAlpha = a0 * min(1, c.t * 8) * 0.96;
    for (const [col, o, h, q] of [[C[0], -8, 128, 3], [C[1], 10, 92, 4], [C[2], 44, 40, -3]]) {
      const A = [], B = []; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, y = top(u, o, q); A.push([c.x + u * w, y]); B.push([c.x + u * w, y + h * env(u)]); }
      X.fillStyle = col; path(A.concat(B.reverse())); X.fill();
    }
    X.fillStyle = WHITE; X.beginPath(); const m = Math.round(w / 13);
    for (let i = 0; i <= m; i++) { const u = i / m * 2 - 1, r = max(0.1, (11 + 4 * sin(i * 2.4 + t * 5)) * env(u * 0.98)), x = c.x + u * w, y = top(u, -8, 3); X.moveTo(x + r, y); X.arc(x, y, r, 0, TAU); }
    X.fill(); X.globalAlpha = a0;
  }
  /** Ice: curtains of northern light that hang inside the circle in which all freezes. */
  const CURTAINS = [['#a874ff', 0.42, 0.62, 4], ['#46c8ff', 0.02, 0.70, 2], ['#4dffb8', -0.40, 0.58, 0]], FOLDS = [[1, 0.15], [0.72, 0.19], [0.46, 0.24], [0.2, 0.33]];
  function lights(g, t) {
    const p = g.p, a0 = X.globalAlpha, R = g.reach, k = life(g), open = ease((g.actFull - g.act) * 2.4), n = 22;
    for (const [c, y0, h, q] of CURTAINS) {
      X.fillStyle = c; const w = R * open * sqrt(1 - y0 * y0 * 0.8), low = u => p.y + R * (y0 + 0.10 * sin(u * 3.1 + t * 1.5 + q) + 0.03 * sin(u * 8 - t * 2 + q));
      for (const [z, a] of FOLDS) { const A = [], B = []; for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, y = low(u), e = Math.pow(max(0, 1 - u * u), 0.6) * R * h * z * (1 + 0.22 * sin(u * 9 + t * 2.1 + q)); A.push([p.x + u * w, y]); B.push([p.x + u * w, y - e]); } X.globalAlpha = a0 * k * a; path(A.concat(B.reverse())); X.fill(); }
    } X.globalAlpha = a0;
  }
  /** Iron: rings that close round you. */
  function pull(g, t) { const p = g.p, a0 = X.globalAlpha, k = life(g); X.strokeStyle = '#e6edff'; for (let i = 0; i < 3; i++) { const u = (t * 1.25 + i / 3) % 1; X.globalAlpha = a0 * k * 0.55 * sin(u * PI); ring(p.x, p.y, 34 + (g.reach - 34) * (1 - u), 3 + 2 * (1 - u)); } X.globalAlpha = a0; }
  /** Diamond: six colours in a fan. Its far edge is soft, in three steps. */
  function fan(g, t) {
    const p = g.p, a0 = X.globalAlpha, k = life(g), age = g.actFull - g.act, R = g.reach * ease(age * 5), n = RAINBOW.length, w = g.fan * (0.25 + 0.75 * ease(age * 4)) * 2 / n;
    for (const [z, a] of [[1, 0.34], [0.93, 0.34], [0.84, 0.4]]) for (let i = 0; i < n; i++) { const b = g.ray + (i - n / 2) * w; X.globalAlpha = a0 * k * a; X.fillStyle = RAINBOW[i]; X.beginPath(); X.moveTo(p.x, p.y); X.arc(p.x, p.y, max(1, R * z), b, b + w + 0.006); X.closePath(); X.fill(); }
    X.fillStyle = WHITE; for (let i = 0; i < 9; i++) { const u = (t * 0.9 + i * 0.137) % 1, a = g.ray + (hash(i + 3) * 2 - 1) * w * n * 0.46, q = R * (0.12 + 0.8 * u); X.globalAlpha = a0 * k * 0.9 * sin(u * PI); disc(p.x + cos(a) * q, p.y + sin(a) * q, 2.4 + 1.8 * hash(i)); }
    X.globalAlpha = a0;
  }
  /** Mercury: what hangs between your two halves. It gets thin where it is long, like a drop that is pulled apart. */
  function bridge(g) {
    const p = g.p, h = g.half, dx = h.x - p.x, dy = h.y - p.y, D = hypot(dx, dy); if (D < 6) return;
    const r = 12, w = 3.5 + 8 * clamp(1 - D / 260, 0, 1), nx = -dy / D, ny = dx / D, mx = (p.x + h.x) / 2, my = (p.y + h.y) / 2;
    for (const [c, z] of [['#8f9dc4', 1], ['#eef3fd', 0.62]]) { const a = r * z, m = (2 * w - r) * z; X.fillStyle = c; X.beginPath(); X.moveTo(p.x + nx * a, p.y + ny * a); X.quadraticCurveTo(mx + nx * max(m, 0.4), my + ny * max(m, 0.4), h.x + nx * a, h.y + ny * a); X.lineTo(h.x - nx * a, h.y - ny * a); X.quadraticCurveTo(mx - nx * max(m, 0.4), my - ny * max(m, 0.4), p.x - nx * a, p.y - ny * a); X.fill(); }
  }

  /* ---- above everything ---- */
  /** Dot: the line that cuts. It runs from one to the next and is gone. */
  function slash(q) {
    const n = q.P.length, a0 = X.globalAlpha, k = q.go.length ? 1 : clamp(1 - q.t / 0.42, 0, 1); if (n < 2 || k <= 0) return;
    const P = [from(q.P[0], q.P[1]), ...q.P.slice(1)]; for (const [w, a] of [[15, 0.28], [6.5, 1]]) { X.globalAlpha = a0 * a * k; line(P, WHITE, w * (0.4 + 0.6 * k)); }
    X.fillStyle = WHITE; X.globalAlpha = a0 * k; star(q.P[n - 1][0], q.P[n - 1][1], 30 * k, 0.4); X.globalAlpha = a0;
  }
  /** Slime: tongues that take hold and pull. */
  function tongues(g) {
    const p = g.p; for (const d of g.darts) {
      if (!d.lick || d.gone) continue; const u = ease(d.lick.t / 0.1), x = lerp(p.x, d.x, u), y = lerp(p.y, d.y, u), dx = x - p.x, dy = y - p.y, D = hypot(dx, dy) || 1, b = 0.12 * D * sin(d.lick.t * 26) * (1 - u * 0.6), P = [];
      for (let i = 0; i <= 8; i++) { const v = i / 8, s = sin(v * PI) * b; P.push([p.x + dx * v - dy / D * s, p.y + dy * v + dx / D * s]); }
      line(P, '#3fae34', 14); line(P, '#7fe04a', 10); X.fillStyle = '#7fe04a'; disc(x, y, 11); X.strokeStyle = '#d2ff8a'; X.lineWidth = 3; X.translate(-1.6, -1.6); path(P, false); X.stroke(); X.translate(1.6, 1.6);
    }
  }
  /** Stone: lumps of lava in the air, each with a tail of smaller ones. */
  function lava(g) {
    const s = lavaS(), a0 = X.globalAlpha; for (const q of g.lava) {
      if (q.t < 0) continue; for (let i = 5; i >= 0; i--) { const u = clamp(q.t / q.T - i * 0.055, 0, 1); if (!u && i) continue; const h = sin(u * PI); X.globalAlpha = a0 * (1 - i * 0.15); stamp(s, lerp(q.x0, q.x, u) + q.s * h * 26, lerp(q.y0, q.y, u) - h * 58, 0, (0.72 + 0.35 * h) * (1 - i * 0.13)); }
    } X.globalAlpha = a0;
  }
  /** Air: lightning, with new corners every few frames. */
  function bolts(g, t) {
    const a0 = X.globalAlpha, f = Math.floor(t * 24); for (const b of g.bolts) {
      const k = 1 - b.t / 0.3, A = from(b.P[0], b.P[1]), Q = [A]; for (let i = 1; i < b.P.length; i++) { const s = i > 1 ? b.P[i - 1] : A, e = b.P[i], dx = e[0] - s[0], dy = e[1] - s[1], D = hypot(dx, dy) || 1, n = max(2, Math.round(D / 26)); for (let j = 1; j < n; j++) { const v = j / n, z = (hash(j * 3.7 + i * 11 + f + b.s) - 0.5) * 22; Q.push([s[0] + dx * v - dy / D * z, s[1] + dy * v + dx / D * z]); } Q.push(e); }
      X.globalAlpha = a0 * min(1, k * 1.8); line(Q, '#ffb52a', 13 * k + 2); line(Q, '#fffbe0', 5.5 * k + 1); X.fillStyle = '#fff3a0'; for (let i = 1; i < b.P.length; i++) star(b.P[i][0], b.P[i][1], 34 * k * ease(b.t / 0.06), 0.45);
    } X.globalAlpha = a0;
  }

  const GROUND = { ice: lights, iron: pull, diamond: fan, mercury: g => { if (g.half) bridge(g); } };
  return {
    /** What must be painted before a run with this character starts. */
    warm: (k, form) => [...(k === 'stone' ? [lavaS] : []), ...(LADDER[k] && PKEYS.indexOf(k) > 4 ? [() => Rungs.skinS(k)] : [])],
    ground(g, t) { for (const c of g.crests) wave(c, g, t); if (g.act > 0 && GROUND[g.pal]) GROUND[g.pal](g, t); },
    over(g, t) { if (g.over) return; if (g.slash) slash(g.slash); if (g.lava.length) lava(g); if (g.bolts.length) bolts(g, t); if (g.act > 0 && g.pal === 'slime') tongues(g); if (g.skin > 0) Rungs.skin(g, t); },
  };
})();
