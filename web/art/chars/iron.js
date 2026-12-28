/* Iron. A block of cast iron that is heated from the inside until its plates part: at the end a walking forge, all slabs, fists and fire. */
{
  const INK = '#0a1030', LX = -0.55, LY = -0.83;
  const RAMP = [[-1, '#090d1c'], [-0.35, '#161f38'], [0.15, '#364766'], [0.6, '#7990b4'], [1, '#c9daf0']];
  const tone = d => { for (let i = 1; i < RAMP.length; i++) if (d <= RAMP[i][0]) { const a = RAMP[i - 1], b = RAMP[i]; return B.mix(a[1], b[1], (d - a[0]) / (b[0] - a[0])); } return RAMP[4][1]; };
  const area = P => P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  const cw = P => area(P) < 0 ? [...P].reverse() : P;
  /* the same outline, w further in */
  const inset = (P, w) => { const n = P.length, E = P.map((a, i) => { const b = P[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; return [a[0] - uy * w, a[1] + ux * w, ux, uy]; }); return P.map((p, i) => { const a = E[(i + n - 1) % n], b = E[i], D = a[2] * b[3] - a[3] * b[2]; if (abs(D) < 0.05) return [p[0] - b[3] * w, p[1] + b[2] * w]; const t = ((b[0] - a[0]) * b[3] - (b[1] - a[1]) * b[2]) / D; return [a[0] + a[2] * t, a[1] + a[3] * t]; }); };
  /* a polygon whose corners are a little worn */
  const worn = (P, r = 0.03) => { const p = new Path2D(), n = P.length; P.forEach((b, i) => { const a = P[(i + n - 1) % n], d = P[(i + 1) % n], la = hypot(a[0] - b[0], a[1] - b[1]), lb = hypot(d[0] - b[0], d[1] - b[1]), ra = min(r, la * 0.4) / la, rb = min(r, lb * 0.4) / lb, x = b[0] + (a[0] - b[0]) * ra, y = b[1] + (a[1] - b[1]) * ra; i ? p.lineTo(x, y) : p.moveTo(x, y); p.quadraticCurveTo(b[0], b[1], b[0] + (d[0] - b[0]) * rb, b[1] + (d[1] - b[1]) * rb); }); p.closePath(); return p; };
  const rivet = (c, x, y, r) => { B.fill(c, B.oval(x + r * 0.22, y + r * 0.3, r * 1.32), INK, 0.85); B.fill(c, B.oval(x, y, r), B.rad(c, x, y, r * 1.1, [0, '#a9bedc', 0.4, '#5d7297', 0.8, '#26324e', 1, '#141c32'], x - r * 0.35, y - r * 0.4)); B.fill(c, B.oval(x - r * 0.34, y - r * 0.4, r * 0.26, r * 0.2, -0.6), '#f4faff'); };
  /* a hammer mark: dark towards the light, bright on the far lip */
  const dent = (c, x, y, r, a = 0.3) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(1, 0.72); const p = B.path([[-r, 0], [-r * 0.5, -r * 0.85], [r * 0.6, -r * 0.8], [r, 0.1 * r], [r * 0.3, r * 0.9], [-r * 0.7, r * 0.7]]); B.fill(c, p, B.lin(c, -r, -r, r, r, [0, '#0a1024', 0.55, '#1c2742', 1, '#4a5f86']), 0.6); B.rim(c, p, '#05070f', 1, -r * 0.16, -r * 0.24, 0.55); B.brush(c, [[r * 1.02, -r * 0.1], [r * 0.75, r * 0.72], [-r * 0.15, r * 1.0]], r * 0.2, '#c4d8f2', 0.5, 0.9); c.restore(); };
  /* one forged plate: cut edge, face, hammer marks, wear, rivets, heat */
  const plate = (c, Q, o = {}) => { const P = cw(Q), w = o.w || 0.07, I = inset(P, w), p = worn(P, o.r || 0.03), f = worn(I, 0.02), n = P.length, g = rng(o.seed || 1), k = o.k === undefined ? 0 : o.k;
    let x0 = 9, y0 = 9, x1 = -9, y1 = -9; P.forEach(q => { x0 = min(x0, q[0]); y0 = min(y0, q[1]); x1 = max(x1, q[0]); y1 = max(y1, q[1]); }); const W = x1 - x0, H = y1 - y0;
    if (o.ink !== 0) B.ink(c, p, INK, o.ink || 0.032);
    B.fill(c, p, '#0c1226');
    B.inside(c, p, () => { P.forEach((a, i) => { const b = P[(i + 1) % n], ia = I[i], ib = I[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, d = (b[1] - a[1]) / l * LX - (b[0] - a[0]) / l * LY, q = B.poly([a, b, ib, ia]); const col = tone(clamp01((d + 1) / 2) * 2 - 1 + k * 0.5); B.fill(c, q, col); B.line(c, q, col, 0.006); }); });
    B.fill(c, f, B.lin(c, x0 + W * 0.1, y0, x0 + W * 0.75, y1, [['#62779c', '#9db2d2', '#2a3656'], ['#3a4a6b', '#6e84a9', '#19223c'], ['#1d2842', '#445679', '#0e152a'], ['#141c33', '#33425f', '#0a0f20']].flatMap(([a, b, d], i) => [[0, 0.38, 0.8, 1][i], k < 0 ? B.mix(a, d, min(1, -k * 1.6)) : B.mix(a, b, k)])));
    B.inside(c, f, () => {
      /* broad planes left by the hammer */
      for (let i = 0; i < (o.planes === undefined ? 4 : o.planes); i++) { const x = x0 + W * g(), y = y0 + H * g(), s = min(W, H) * (0.28 + g() * 0.34), R = [], a0 = g() * 6; for (let j = 0; j < 5; j++) { const a = a0 + j / 5 * T2 + g() * 0.6; R.push([x + cos(a) * s * 1.25, y + sin(a) * s]); } const up = (x - x0) / W + (y - y0) / H < 1; B.fill(c, B.poly(R), up ? '#93abd0' : '#060a1a', up ? 0.17 : 0.28); }
      if (o.sheen) { const [a, b, h] = o.sheen; B.fill(c, B.poly([[a, y0], [a + h, y0], [b + h, y1], [b, y1]]), '#c6d9f4', 0.16); B.fill(c, B.poly([[a + h * 1.35, y0], [a + h * 1.6, y0], [b + h * 1.6, y1], [b + h * 1.35, y1]]), '#c6d9f4', 0.13); }
      (o.dents || []).forEach(q => dent(c, ...q));
      for (let i = 0; i < (o.scr || 0); i++) { const x = x0 + W * (0.12 + g() * 0.7), y = y0 + H * (0.12 + g() * 0.7), a = -0.9 + (g() - 0.5) * 0.9, l = 0.07 + g() * 0.15, E = [[x, y], [x + cos(a) * l * 0.5, y + sin(a) * l * 0.5 + 0.008], [x + cos(a) * l, y + sin(a) * l]]; c.save(); c.translate(0.008, 0.012); B.brush(c, E, 0.018, '#050816', 0.4, 0.7); c.restore(); B.brush(c, E, 0.012, '#d5e5fa', 0.4, 0.85); }
    });
    /* worn bright edge where the light meets the cut, broken by chips */
    P.forEach((_, i) => { const a = I[i], b = I[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, d = (b[1] - a[1]) / l * LX - (b[0] - a[0]) / l * LY; if (d < 0.05 || l < 0.05) return; const u = 0.02 + g() * 0.1, m = 0.35 + g() * 0.35, e = 0.9 + g() * 0.1, at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; B.brush(c, [at(u), at((u + m) / 2), at(m)], 0.028, '#eef6ff', 0.4, 0.45 + d * 0.5); B.brush(c, [at(m + 0.05), at((m + e) / 2), at(e)], 0.017, '#eef6ff', 0.6, 0.35 + d * 0.5); });
    B.rim(c, p, '#e8f2ff', 1, -0.012, -0.016, 0.85); B.rim(c, p, o.bounce || '#c23a56', 1, 0.014, 0.018, o.ba === undefined ? 0.75 : o.ba);
    (o.chips || []).forEach(([x, y, s, a]) => { c.save(); c.clip(p); c.translate(x, y); c.rotate(a || 0); B.fill(c, B.poly([[-s, -s * 0.5], [-s * 0.2, s * 0.35], [s * 0.3, s * 0.1], [s, -s * 0.5]]), '#080c1c'); B.brush(c, [[-s * 0.9, -s * 0.3], [-s * 0.2, s * 0.45], [s * 0.9, -s * 0.3]], s * 0.2, '#dbe9fb', 0.4, 0.9); c.restore(); });
    (o.rv || []).forEach(q => rivet(c, ...q));
    if (o.heat) B.inside(c, p, () => o.heat.forEach(([x, y, r, a]) => { B.glow(c, x, y, r, '#ff4e0a', a * 0.85, false); B.glow(c, x, y, r * 0.55, '#ffa030', a * 0.45); }));
    return p; };
  const mir = (P, s) => P.map(q => [q[0] * s, q[1]]);

  /* ---- eyes ---- */
  const wet = (c, m, f) => { /* the young ones: big dark wet eyes with the forge in them */
    for (const s of [-1, 1]) { c.save(); c.translate(s * 0.31, 0); const K = '#060817';
      if (m === 'blink') B.brush(c, [[-0.17, 0.02], [0, 0.07], [0.17, 0.02]], 0.075, K, 0.5);
      else if (m === 'happy') B.brush(c, [[-0.18, 0.08], [0, -0.13], [0.18, 0.08]], 0.1, K, 0.5);
      else { const k = m === 'wide' ? 1.14 : m === 'scared' ? 1.05 : 1, w = 0.17 * k, h = 0.215 * k, p = B.oval(0, 0, w, h), cut = m === 'fierce' ? 0.13 : f && m === 'calm' ? 0.03 : 0, lid = m === 'fierce' || f && m === 'calm';
        c.save(); if (lid) c.clip(B.poly([[-1, -0.1 + s * cut], [1, -0.1 - s * cut], [1, 1], [-1, 1]]));
        B.fill(c, B.oval(0.01, 0.018, w + 0.028, h + 0.028), '#b9cdea', 0.55); B.fill(c, p, K); B.inside(c, p, () => { B.fill(c, B.oval(0, h * 0.72, w * 0.86, h * 0.55), B.rad(c, 0, h * 0.75, h * 0.6, [0, '#ffb23e', 0.55, '#d8501c', 1, 'rgba(120,20,20,0)'])); }); c.restore();
        const u = lid ? 0.045 : 0; B.fill(c, B.oval(-w * 0.34, -h * 0.36 + u, w * 0.36, h * 0.3), '#fff'); B.fill(c, B.oval(w * 0.38, h * 0.22, w * 0.15, h * 0.12), '#fff', 0.9);
        if (lid) { B.brush(c, [[-0.24, -0.1 + s * cut * 0.24], [0, -0.115], [0.24, -0.1 - s * cut * 0.24]], 0.085, K, 0.5); }
        if (m === 'scared') B.brush(c, [[-0.17, -0.3 + s * 0.04], [0, -0.325], [0.17, -0.3 - s * -0.0 + s * -0.0 + (s < 0 ? -0.05 : 0.05)]], 0.05, K, 0.5); }
      c.restore(); }
    const K = '#060817'; if (m === 'happy') { const p = B.path([[-0.13, 0.2, 1], [0, 0.225], [0.13, 0.2, 1], [0, 0.36]]); B.fill(c, p, K); B.fill(c, B.oval(0, 0.31, 0.055, 0.03), '#ff7a2a'); } else if (m === 'wide' || m === 'scared') B.fill(c, B.oval(0, 0.29, m === 'wide' ? 0.06 : 0.045, m === 'wide' ? 0.075 : 0.035), K); else if (m === 'fierce') B.brush(c, [[-0.13, 0.3], [0, 0.255], [0.13, 0.3]], 0.06, K, 0.5); else B.brush(c, [[-0.1, 0.265], [0, 0.272], [0.11, f ? 0.25 : 0.24]], 0.055, K, 0.5); };
  /* the old ones: holes into the furnace. inner x, outer x, then heights */
  const hot = (c, m, gx, w, h) => { for (const s of [-1, 1]) { c.save(); c.translate(s * gx, 0); c.scale(s, 1); let P;
      if (m === 'blink') P = [[-w, 0.045], [w, 0.02], [w * 0.96, 0.05], [-w * 0.9, 0.075]];
      else if (m === 'happy') P = [[-w, h * 0.75], [-w * 0.62, -h * 0.35], [0, -h * 0.8], [w * 0.62, -h * 0.4], [w, h * 0.7], [w * 0.4, h * 0.12], [-w * 0.4, h * 0.14]];
      else if (m === 'fierce') P = [[-w * 1.05, h * 0.1], [w * 0.5, -h * 0.9], [w * 1.25, -h * 1.35], [w * 0.95, h * 0.3], [w * 0.2, h * 0.75], [-w * 0.75, h * 0.7]];
      else if (m === 'wide') P = [[-w * 0.85, -h * 1.2], [w * 0.7, -h * 1.35], [w * 0.95, -h * 0.9], [w * 0.9, h * 0.95], [w * 0.55, h * 1.25], [-w * 0.7, h * 1.2], [-w * 0.95, h * 0.8]];
      else if (m === 'scared') P = [[-w * 0.62, -h * 1.15], [w * 0.1, -h * 0.75], [w * 0.62, -h * 0.05], [w * 0.5, h * 0.7], [-w * 0.35, h * 0.85], [-w * 0.72, h * 0.35]];
      else P = [[-w, -h * 0.32], [w * 0.75, -h * 0.82], [w * 1.08, -h * 0.5], [w * 0.92, h * 0.42], [w * 0.5, h * 0.75], [-w * 0.72, h * 0.72], [-w * 1.02, h * 0.3]];
      const p = worn(P, 0.035); B.glow(c, 0, 0, w * 2.6, '#ff5a14', m === 'blink' ? 0.45 : 0.95); B.line(c, p, '#c22c0c', 0.05); B.fill(c, p, B.rad(c, 0, h * 0.1, w * 1.35, [0, '#ffffff', 0.4, '#fff8c4', 0.75, '#ffcf45', 1, '#ff8a1e'])); c.restore(); } };

  /* ---- small loose things ---- */
  const spark = (x, y, r, sp, ph, side, up = 1.05) => ({ box: [x - 0.2, y - 0.2, x + 0.2, y + 0.2], pivot: [x, y], paint: c => { B.glow(c, x, y, 0.19, '#ff6a1c', 0.75); B.fill(c, B.poly([[x - r, y + r * 0.2], [x - r * 0.1, y - r * 1.5], [x + r * 0.8, y - r * 0.3], [x + r * 0.2, y + r * 1.1]]), '#ffe27a'); B.fill(c, B.oval(x, y, r * 0.4), '#fff'); }, move: (t, s) => { const u = (t * sp * (1 + s.act * 0) + ph) % 1; return { x: side * (u * 0.42 + 0.06 * sin(u * 9 + ph * 7)), y: -up * (u * 1.5 - u * u * 0.7), r: side * u * 5, sx: 1 - u * 0.7, sy: 1 - u * 0.6, a: min(1, u * 8) * (1 - u) * (1.7 + s.act) }; } });
  const puff = (x, y, side, sp, ph) => ({ box: [x - 0.2, y - 0.2, x + 0.2, y + 0.2], pivot: [x, y], paint: c => { const p = new Path2D(); [[-0.07, 0.03, 0.09], [0.05, -0.05, 0.11], [0.12, 0.035, 0.065], [0.0, 0.05, 0.08]].forEach(q => p.addPath(B.oval(x + q[0], y + q[1], q[2]))); B.line(c, p, '#8c2440', 0.03, 0.8); B.fill(c, p, '#e9a3a6'); B.inside(c, p, () => { B.fill(c, B.oval(x + 0.02, y - 0.075, 0.13, 0.085, -0.3), '#ffeae0'); B.fill(c, B.oval(x - 0.09, y + 0.0, 0.06, 0.05), '#ffeae0'); }); }, move: (t, s) => { const u = (t * sp + ph) % 1, v = clamp01(u / 0.55); return { x: side * (0.05 + v * 0.3), y: -v * 0.42 - v * v * 0.1, r: side * v * 1.2, sx: 0.25 + v * 0.95, sy: 0.25 + v * 0.95, a: u > 0.55 ? 0 : min(1, v * 7) * pow(1 - v, 0.6) }; } });

  /* ---- 0: a small dense block ---- */
  const cube = f => { const L = [], G = f === 1;
    /* seen a little from above: a top face, and a front with big cut corners */
    L.push({ box: [-1.15, -0.95, 1.15, 1.15], paint: c => {
      if (!G) { const O = [[-0.8, -0.32], [-0.6, -0.62], [0.52, -0.66], [0.8, -0.38], [0.86, 0.72], [0.66, 0.98], [-0.66, 0.99], [-0.87, 0.76]];
        const S = plate(c, O, { w: 0.13, r: 0.09, k: 0.48, seed: 5, ink: 0.06, planes: 3, sheen: [-0.35, -0.7, 0.2], dents: [[0.58, -0.22, 0.09, 0.2], [-0.52, 0.72, 0.075, -0.3]], scr: 3, chips: [[0.16, -0.655, 0.075, 0]] });
        B.inside(c, S, () => B.fill(c, B.poly([[-1, 1.1], [-1, 0.86], [-0.2, 0.8], [0.45, 0.86], [0.7, 0.4], [1, -0.1], [1, 1.1]]), '#0a1026', 0.28));
        [[-0.6, -0.3, 0.075], [0.58, 0.74, 0.08], [-0.27, 0.8, 0.0]].forEach(q => q[2] && rivet(c, ...q)); }
      else { plate(c, [[-0.76, -0.4], [0.74, -0.46], [0.92, -0.2], [0.9, 0.76], [0.7, 0.99], [-0.68, 1], [-0.92, 0.78], [-0.94, -0.12]], { w: 0.11, r: 0.06, k: 0.26, seed: 9, ink: 0.06, planes: 4, sheen: [0.0, -0.42, 0.18], scr: 4, dents: [[-0.62, 0.66, 0.08, 0.3]] });
        /* the weld: hot-blue iron round a row of beads */
        B.inside(c, worn([[0.92, -0.2], [0.9, 0.76], [0.7, 0.99], [-0.68, 1], [-0.68, -0.2]], 0.05), () => { const W = B.sample([[0.2, 1.06], [0.34, 0.82], [0.6, 0.55], [1.0, 0.36]], 15), wp = B.path(W, false);
          /* a corner piece that was welded on: lighter iron, a ragged seam, the colours of the heat beside it */
          B.fill(c, B.poly([...W, [1.1, 1.1]]), '#8fa8cc', 0.2); B.line(c, wp, '#b8743a', 0.3, 0.2); B.line(c, wp, '#4a62c8', 0.2, 0.28); B.brush(c, W, 0.17, '#080d20', 0.5); B.line(c, wp, '#080d20', 0.1);
          W.forEach(([x, y], i) => { const q = W[min(15, i + 1)], o = W[max(0, i - 1)], a = Math.atan2(q[1] - o[1], q[0] - o[0]) + (i * 7 % 5 - 2) * 0.09, h = 0.058 + (i * 5 % 4) * 0.007; c.save(); c.translate(x, y); c.rotate(a); B.brush(c, [[-0.02, -h], [0.03, 0], [-0.02, h]], 0.055, '#5d6e92', 0.5); B.brush(c, [[-0.012, -h * 0.9], [0.035, -h * 0.15], [0.02, h * 0.45]], 0.02, '#d9e6f8', 0.35, 0.9); c.restore(); }); });
        rivet(c, 0.7, 0.78, 0.07); } } });
    if (G) { L.push({ box: [-1.2, -1.0, 1.2, 0.2], pivot: [0, -0.3], move: (t, s) => ({ y: s.mood === 'wide' || s.mood === 'scared' ? -0.06 : s.mood === 'fierce' ? 0.025 : 0.006 * sin(t * 2.1) }), paint: c => { /* a second, thicker plate has grown over the brow */
        plate(c, [[-0.98, -0.32], [-0.84, -0.7], [-0.5, -0.86], [0.46, -0.9], [0.86, -0.68], [1.0, -0.28], [0.88, -0.1], [0.3, -0.16], [0, -0.08], [-0.34, -0.16], [-0.9, -0.08]], { w: 0.085, r: 0.05, k: 0.12, seed: 21, ink: 0.055, planes: 5, sheen: [-0.42, -0.62, 0.16], scr: 4, dents: [[0.42, -0.52, 0.11, 0.2], [-0.16, -0.42, 0.07, 1]], chips: [[0.14, -0.885, 0.085, -0.03], [-0.93, -0.44, 0.06, -1.2]], rv: [[-0.74, -0.36, 0.085], [0.76, -0.38, 0.085]] }); } }); }
    L.push('face');
    L.push(spark(0.62, -0.5, 0.028, 0.33, 0.2, 1, 0.6)); if (G) L.push(spark(0.55, 0.6, 0.03, 0.5, 0.65, 1, 0.8));
    return { layers: L, face: { at: [0, G ? 0.2 : 0.14], box: [-0.75, -0.5, 0.75, 0.55], look: 0.06, paint: (c, m) => wet(c, m, G) } }; };

  /* the fire that all plates hang on */
  const heart = (c, P, hole) => { const p = worn(P, 0.08); B.ink(c, p, '#2a0510', 0.03); B.fill(c, p, B.rad(c, 0, 0.42, 1.15, [0, '#fff0a0', 0.2, '#ffc03a', 0.48, '#ff7a1c', 0.78, '#d2340f', 1, '#7a1212'])); if (hole) B.fill(c, worn(hole, 0.05), B.lin(c, 0, -0.35, 0, 0.35, [0, '#050611', 0.6, '#1c0813', 1, '#5a1410'])); };
  const lift = m => m === 'wide' ? -0.1 : m === 'scared' ? -0.07 : m === 'fierce' ? 0.03 : m === 'blink' ? 0.09 : m === 'happy' ? -0.03 : -0.015;
  const blaze = m => m === 'fierce' ? 1.3 : m === 'scared' ? 0.6 : m === 'wide' ? 1.12 : m === 'blink' ? 0.94 : 1;
  const drop = m => m === 'wide' ? 0.05 : m === 'scared' ? 0.02 : m === 'happy' ? -0.015 : 0;

  /* ---- 2: the plates part ---- */
  const awake = () => { const L = [], H = '#ff6a1c';
    L.push({ box: [-1.6, -1.5, 1.6, 1.7], paint: c => B.glow(c, 0, 0.1, 1.55, '#ff5a14', 0.42), move: t => ({ a: 0.75 + 0.25 * sin(t * 3.1) * sin(t * 1.7) }) });
    L.push({ box: [-1, -0.9, 1, 1.05], paint: c => heart(c, [[-0.78, -0.6], [0.76, -0.64], [0.86, 0.4], [0.7, 0.9], [-0.7, 0.92], [-0.86, 0.4]], [[-0.8, -0.3], [0.8, -0.32], [0.74, 0.3], [-0.74, 0.32]]) });
    L.push({ add: true, box: [-1.1, -0.6, 1.1, 1.3], paint: c => B.glow(c, 0, 0.5, 0.8, '#ff8a24', 0.7), move: (t, s) => ({ a: 0.4 + 0.35 * sin(t * 2.7) + s.act * 0.5 }) });
    L.push('face');
    for (const s of [-1, 1]) L.push({ box: s < 0 ? [-1.2, -0.25, 0.4, 1.1] : [-0.45, -0.25, 1.2, 1.1], move: (t, q) => ({ x: s * (0.012 + 0.014 * sin(t * 1.7 + s) + q.act * 0.07), y: 0 }), paint: c => { if (s < 0) plate(c, [[-1.0, -0.04], [-0.76, -0.12], [-0.62, 0.24], [0.02, 0.32], [0.24, 0.42], [0.14, 0.56], [-0.3, 0.68], [-0.42, 0.98], [-0.72, 1.0], [-0.94, 0.78]], { w: 0.07, seed: 31, k: 0.1, ink: 0.05, scr: 4, dents: [[-0.64, 0.66, 0.1, 0.4]], rv: [[-0.82, 0.12, 0.065]], heat: [[0, 0.68, 0.42, 0.75], [-0.6, 0.2, 0.3, 0.5]], bounce: H }); else plate(c, [[0.98, -0.08], [0.74, -0.14], [0.6, 0.22], [0.36, 0.3], [0.38, 0.48], [0.24, 0.66], [-0.2, 0.79], [-0.29, 1.0], [0.68, 1.0], [0.95, 0.76]], { w: 0.07, seed: 44, k: 0.02, ink: 0.05, scr: 3, dents: [[0.5, 0.68, 0.08, 0.1], [0.72, 0.36, 0.06, 1]], rv: [[0.7, 0.8, 0.07]], heat: [[-0.02, 0.7, 0.42, 0.75], [0.58, 0.2, 0.3, 0.5]], bounce: H }); } });
    L.push({ box: [-1.2, -1.15, 1.2, 0.15], pivot: [0, -0.4], move: (t, s) => ({ y: lift(s.mood) + 0.012 * sin(t * 2.2) - s.act * 0.08, r: s.go * 0.02 }), paint: c => { /* the brow, cracked through and glowing where it parts */
        plate(c, [[-1.02, -0.36], [-0.9, -0.74], [-0.56, -0.92], [0.06, -0.95], [0.16, -0.7], [0.08, -0.46], [0.17, -0.12], [-0.02, -0.06], [-0.4, -0.12], [-0.92, -0.2]], { w: 0.08, r: 0.04, k: 0.1, seed: 52, ink: 0.05, planes: 5, scr: 4, dents: [[-0.3, -0.56, 0.11, 0.3], [-0.6, -0.36, 0.06, 1]], chips: [[-0.3, -0.93, 0.07, -0.05]], rv: [[-0.8, -0.5, 0.08]], heat: [[0.14, -0.4, 0.34, 0.7], [-0.3, -0.05, 0.4, 0.5]], bounce: H });
        plate(c, [[0.24, -0.9], [0.62, -0.88], [0.94, -0.7], [1.04, -0.34], [0.92, -0.2], [0.5, -0.12], [0.26, -0.11], [0.19, -0.46], [0.28, -0.7]], { w: 0.07, r: 0.04, k: -0.02, seed: 61, ink: 0.05, planes: 4, scr: 3, dents: [[0.6, -0.64, 0.09, 0.3]], rv: [[0.82, -0.44, 0.08]], heat: [[0.2, -0.4, 0.36, 0.7], [0.5, -0.05, 0.36, 0.5]], bounce: H }); } });
    L.push(spark(0.14, -0.8, 0.036, 0.55, 0.1, 1, 0.7), spark(-0.88, -0.1, 0.034, 0.62, 0.55, -1), spark(0.8, 0, 0.034, 0.47, 0.8, 1));
    return { layers: L, face: { at: [0, 0.07], box: [-0.95, -0.6, 0.95, 0.6], look: 0.05, paint: (c, m) => hot(c, m, 0.33, 0.2, 0.17) } }; };

  /* ---- 3: the forge that walks ---- */
  const colossus = () => { const L = [], H = '#ff6a1c', OR = [0, '#fff3a0', 0.35, '#ffc83a', 0.7, '#ff8420', 1, '#e8380f'];
    L.push({ box: [-1.9, -1.9, 1.9, 1.8], paint: c => B.glow(c, 0, 0, 1.85, '#ff5a14', 0.36), move: (t, s) => ({ a: 0.7 + 0.2 * sin(t * 2.9) * sin(t * 1.3) + s.act * 0.3 }) });
    L.push(puff(-1.0, -0.86, -1, 0.42, 0.15), puff(1.0, -0.82, 1, 0.36, 0.62));
    /* the back wall of the forge, burst open at the top */
    L.push({ box: [-0.85, -1.55, 0.85, -0.2], move: (t, s) => ({ y: 0.012 * sin(t * 1.4 + 1) - s.act * 0.1 }), paint: c => {
      plate(c, [[-0.7, -0.4], [-0.72, -1.04], [-0.56, -1.3], [-0.06, -1.4], [0.02, -1.16], [0.17, -1.09], [0.24, -1.29], [0.5, -1.24], [0.68, -0.98], [0.68, -0.4]], { w: 0.075, r: 0.015, seed: 73, k: -0.35, planes: 5, scr: 3, dents: [[-0.3, -1.2, 0.07, 0.2]], rv: [[-0.57, -1.08, 0.055], [0.53, -1.07, 0.05]], heat: [[0, -0.72, 0.7, 1], [0.05, -0.95, 0.4, 0.6]], bounce: H }); } });
    [[[-0.36, 0.2, 0.42, -0.1], [0.06, 0.26, 0.66, 0.08], [0.4, 0.18, 0.36, 0.09]], [[-0.17, 0.2, 0.46, -0.06], [0.24, 0.19, 0.44, 0.05], [-0.48, 0.12, 0.24, -0.05]]].forEach((Q, i) => L.push({ box: [-0.8, -1.65, 0.8, -0.55], bend: { amp: 0.09, k: 3, speed: 5.2 + i * 1.6, root: -0.66 }, pivot: [0, -0.62], move: (t, s) => ({ sy: min(1.42, blaze(s.mood) + s.act * 0.35) + 0.05 * sin(t * (4.3 + i * 1.9)), sx: 1 + 0.02 * sin(t * 3.1 + i) }), paint: c => Q.forEach(([x, w, h, q]) => { const P = k => B.tongue([[x, -0.62], [x + q, -0.62 - h * 0.4 * k], [x - q * 0.3, -0.62 - h * 0.8 * k], [x + q * 1.1, -0.62 - h * 1.2 * k]], w * (0.6 + k * 0.6), 0.3, 0.85), p = P(1); B.line(c, p, '#a01a10', 0.03); B.fill(c, p, B.lin(c, 0, -0.62, 0, -0.62 - h * 1.2, i ? [0, '#fff6b8', 0.5, '#ffd040', 1, '#ff8a20'] : [0, '#ffd040', 0.5, '#ff8420', 1, '#e0300f'])); B.fill(c, P(0.6), i ? '#fffbe0' : '#ffd650'); }) }));
    L.push({ id: 'heart', box: [-1, -0.85, 1, 1.12], paint: c => { /* two stubs to stand on */ plate(c, [[-0.7, 0.82], [-0.58, 0.68], [-0.2, 0.7], [-0.12, 0.86], [-0.14, 1.0], [-0.74, 1.0]], { w: 0.055, seed: 81, k: 0, scr: 1, rv: [[-0.44, 0.9, 0.04]], bounce: H, heat: [[-0.3, 0.68, 0.24, 0.6]] }); plate(c, [[0.72, 0.84], [0.6, 0.68], [0.22, 0.7], [0.15, 0.84], [0.18, 1.0], [0.77, 1.0]], { w: 0.055, seed: 82, k: -0.15, scr: 1, bounce: H, heat: [[0.3, 0.68, 0.24, 0.6]] }); heart(c, [[-0.98, -0.78], [0.98, -0.78], [0.86, 0.3], [0.52, 0.86], [-0.52, 0.86], [-0.86, 0.3]], [[-0.68, -0.22], [0.68, -0.22], [0.6, 0.24], [-0.6, 0.24]]); } });
    L.push({ add: true, box: [-1.1, -0.9, 1.1, 1.3], paint: c => { B.glow(c, 0, 0.5, 0.8, '#ff7a1c', 0.8); B.glow(c, 0, -0.7, 0.7, '#ff7a1c', 0.6); }, move: (t, s) => ({ a: 0.35 + 0.3 * sin(t * 2.6) + s.act * 0.5 }) });
    /* the furnace: two fires that sway in their own time */
    [[[-0.24, 0.12, 0.36, -0.05], [0.05, 0.16, 0.42, 0.05], [0.28, 0.12, 0.3, -0.04]], [[-0.1, 0.12, 0.3, 0.05], [0.18, 0.13, 0.35, 0.06], [-0.36, 0.1, 0.24, 0.03], [0.4, 0.09, 0.2, -0.03]]].forEach((Q, i) => L.push({ box: [-0.55, 0.2, 0.55, 0.92], bend: { amp: 0.07, k: 3, speed: 6 + i * 1.7, root: 0.86 }, paint: c => { if (!i) B.fill(c, B.poly([[-0.5, 0.22], [0.5, 0.22], [0.5, 0.9], [-0.5, 0.9]]), B.lin(c, 0, 0.25, 0, 0.86, [0, '#4a0b10', 0.5, '#c42c0e', 1, '#ffb02e'])); Q.forEach(([x, w, h, q]) => { const p = B.tongue([[x, 0.86], [x + q, 0.86 - h * 0.45], [x - q * 0.4, 0.86 - h * 0.75], [x + q * 0.8, 0.86 - h * 1.25]], w * 1.9, 0.35, 0.8); B.fill(c, p, B.lin(c, 0, 0.86, 0, 0.32, i ? [0, '#ffffff', 0.5, '#fff0a0', 1, '#ffc23a'] : OR)); }); } }));
    /* flanks */
    L.push({ box: [-1.1, -0.2, 1.1, 0.9], move: (t, s) => ({ y: 0.008 * sin(t * 1.9 + 2), sx: 1 + s.act * 0.05 }), paint: c => { plate(c, [[-0.94, -0.02], [-0.6, -0.1], [-0.5, 0.36], [-0.46, 0.76], [-0.7, 0.72], [-0.9, 0.44]], { w: 0.06, seed: 91, k: -0.4, scr: 3, dents: [[-0.7, 0.4, 0.07, 0.5]], heat: [[-0.48, 0.5, 0.3, 0.7]], bounce: H }); plate(c, [[0.94, -0.02], [0.6, -0.1], [0.5, 0.36], [0.46, 0.76], [0.72, 0.7], [0.92, 0.4]], { w: 0.06, seed: 92, k: -0.5, scr: 2, rv: [[0.72, 0.5, 0.05]], heat: [[0.48, 0.5, 0.3, 0.7]], bounce: H }); } });
    L.push('face');
    /* the jaw: a furnace door with a broken grille */
    L.push({ box: [-0.75, 0.05, 0.75, 1.0], move: (t, s) => ({ y: drop(s.mood) + 0.008 * sin(t * 2.2 + 0.8) + s.act * 0.04 }), paint: c => { const O = [[-0.68, 0.17], [-0.24, 0.25], [0.2, 0.24], [0.67, 0.15], [0.63, 0.7], [0.5, 0.91], [-0.49, 0.93], [-0.63, 0.72]], I = [[-0.34, 0.39], [0.02, 0.42], [0.34, 0.38], [0.44, 0.5], [0.45, 0.76], [-0.45, 0.78], [-0.45, 0.52]], h = worn(I, 0.04);
      const all = new Path2D(); all.rect(-3, -3, 6, 6); all.addPath(h); c.save(); c.clip(all, 'evenodd'); plate(c, O, { w: 0.065, r: 0.015, seed: 101, k: 0.12, planes: 5, scr: 4, chips: [[0.3, 0.215, 0.06, 0]], rv: [[-0.53, 0.33, 0.055], [0.53, 0.3, 0.055]], bounce: H }); c.restore();
      B.line(c, h, '#0a0714', 0.055); c.save(); c.translate(0.012, 0.016); B.line(c, h, '#ff9a34', 0.022); c.restore();
      const bar = Q => { const p = worn(Q, 0.02); B.line(c, p, '#1c060c', 0.045); B.fill(c, p, B.lin(c, Q[0][0], 0, Q[1][0], 0, [0, '#8ba2c6', 0.3, '#3a4867', 0.7, '#1a1426', 1, '#d8501c'])); }; bar([[-0.31, 0.37], [-0.21, 0.37], [-0.2, 0.8], [-0.29, 0.8]]); bar([[-0.09, 0.38], [0.015, 0.38], [0.02, 0.8], [-0.075, 0.8]]); bar([[0.13, 0.37], [0.235, 0.37], [0.25, 0.5], [0.2, 0.545], [0.17, 0.5]]); bar([[0.15, 0.67], [0.2, 0.7], [0.225, 0.8], [0.13, 0.8]]); } });
    /* shoulders: the widest thing about it */
    for (const s of [-1, 1]) L.push({ box: s < 0 ? [-1.45, -1.1, -0.2, 0.32] : [0.2, -1.1, 1.45, 0.4], pivot: [s * 0.5, -0.3], move: (t, q) => ({ y: 0.018 * sin(t * 2.2 + s * 0.9) - q.act * 0.09, x: s * q.act * 0.05, r: s * (0.012 * sin(t * 1.6 + s) - q.act * 0.07) }), paint: c => {
      const lit = s < 0, u = lit ? 0.12 : -0.06; c.translate(s * 0.5, -0.5); c.rotate(s * (lit ? 0.09 : 0.15)); c.translate(-s * 0.5, 0.5);
      plate(c, mir([[1.0, -0.1], [1.03, 0.02], [0.92, 0.17], [0.68, 0.15], [0.64, -0.1]], s), { w: 0.045, r: 0.015, seed: 111 + s, k: u - 0.5, planes: 2, scr: 1, heat: [[s * 0.78, -0.1, 0.3, 0.9]], bounce: H });
      plate(c, mir(lit ? [[1.17, -0.42], [1.19, -0.24], [1.07, -0.08], [0.68, -0.06], [0.6, -0.42]] : [[1.15, -0.42], [1.18, -0.22], [1.05, -0.07], [0.7, -0.05], [0.6, -0.42]], s), { w: 0.055, r: 0.015, seed: 115 + s, k: u - 0.32, planes: 3, scr: 2, dents: lit ? [[-0.78, -0.22, 0.055, 0.4]] : [], rv: [[s * 1.05, -0.24, 0.05]], heat: [[s * 0.84, -0.42, 0.36, 0.9]], bounce: H });
      plate(c, lit ? [[-1.31, -0.5], [-1.29, -0.84], [-1.16, -0.98], [-0.52, -1.0], [-0.4, -0.86], [-0.44, -0.5], [-0.56, -0.38], [-1.2, -0.37]] : [[1.28, -0.52], [1.25, -0.66], [1.1, -0.7], [1.04, -0.84], [0.9, -0.95], [0.56, -0.95], [0.42, -0.84], [0.45, -0.5], [0.58, -0.38], [1.18, -0.38]], { w: 0.085, r: 0.02, seed: 121 + s, k: lit ? 0.16 : 0.02, planes: 5, scr: 5, sheen: lit ? [-0.92, -1.1, 0.12] : 0, dents: lit ? [[-0.62, -0.62, 0.085, 0.2]] : [[0.72, -0.58, 0.1, 0.4]], chips: lit ? [[-0.94, -0.99, 0.08, 0]] : [], rv: lit ? [[-1.13, -0.56, 0.075]] : [[1.06, -0.52, 0.065]], heat: lit ? [[-0.42, -0.7, 0.3, 0.5]] : [[0.42, -0.7, 0.3, 0.5], [1.14, -0.76, 0.22, 0.9]], bounce: H });
      /* the vent: three slots of unlike length */
      for (let i = 0; i < (lit ? 3 : 2); i++) { const x = s * ((lit ? 1.06 : 0.9) - i * 0.13), y = -0.84 + i * 0.008, l = 0.15 - (i === 1 ? 0.0 : 0.035); for (const [w, q] of [[0.034, INK], [0.017, '#ff8a24']]) B.fill(c, worn([[x - w, y - w], [x + w, y - w], [x + w - s * 0.03, y + l + w], [x - w - s * 0.03, y + l + w]], 0.02), q); } } });
    /* the brow: it is the lid of both eyes, so the mood moves it */
    L.push({ box: [-0.95, -0.95, 0.95, 0.24], pivot: [0, -0.3], move: (t, s) => ({ y: lift(s.mood) + 0.012 * sin(t * 2.2 + 2.1) - s.act * 0.05, r: s.go * 0.025 + 0.008 * sin(t * 0.9) }), paint: c => {
      plate(c, [[-0.62, -0.24], [-0.63, -0.58], [-0.48, -0.78], [-0.1, -0.83], [0.44, -0.8], [0.6, -0.62], [0.63, -0.26], [0, -0.1]], { w: 0.075, r: 0.02, k: -0.02, seed: 137, ink: 0.042, planes: 5, sheen: [-0.24, -0.42, 0.13], scr: 4, dents: [[0.26, -0.52, 0.09, 0.2], [-0.4, -0.5, 0.06, 0.9]], chips: [[0.12, -0.815, 0.07, 0.05]], heat: [[-0.45, -0.3, 0.4, 0.8], [0.45, -0.3, 0.4, 0.8]], bounce: H });
      /* the ridge, bolted on and hot from below */
      plate(c, [[-0.83, -0.37], [-0.76, -0.47], [-0.2, -0.36], [0, -0.27], [0.2, -0.36], [0.6, -0.445], [0.64, -0.38], [0.8, -0.4], [0.84, -0.32], [0.76, -0.17], [0.16, -0.02], [0.09, 0.12], [-0.08, 0.13], [-0.16, -0.01], [-0.75, -0.15]], { w: 0.055, r: 0.015, k: 0.5, seed: 139, ink: 0.036, planes: 4, scr: 4, chips: [[0.44, -0.415, 0.05, -0.2]], rv: [[-0.63, -0.3, 0.056], [0.46, -0.28, 0.05]], heat: [[-0.36, 0.05, 0.3, 0.75], [0.36, 0.04, 0.3, 0.75]], bounce: H });
      B.vein(c, B.crack(0.3, -0.81, 1.8, 0.36, 8, 5, 0.6), 0.05, INK, '#ff6a18', '#ffe47a'); } });
    /* fists: anvils that follow it */
    for (const s of [-1, 1]) { const X = s * 1.07, Y = 0.55; L.push({ box: [X - 0.43, Y - 0.47, X + 0.43, Y + 0.45], pivot: [X, Y], move: (t, q) => ({ x: s * 0.015 * sin(t * 1.3 + s) - s * q.act * 0.01, y: 0.05 * sin(t * 1.8 + s * 1.2) - q.act * 0.22 + (q.mood === 'scared' ? -0.13 : q.mood === 'fierce' ? -0.19 : q.mood === 'wide' ? -0.07 : 0), r: s * (0.05 * sin(t * 1.5 + s) - q.act * 0.15) }), paint: c => { c.translate(X, Y); const lit = s < 0, k = lit ? 0.16 : 0;
        c.scale(0.88, 0.98);
        /* a stub of wrist, three square knuckle blocks, and the thumb clamped under them */
        plate(c, mir([[-0.27, -0.12], [-0.23, -0.4], [0.25, -0.43], [0.32, -0.12]], s), { w: 0.05, r: 0.02, ink: 0.03, seed: 151 + s, k: k - 0.3, planes: 2, scr: 1, heat: [[0, -0.2, 0.3, 0.8]], bounce: H });
        const wall = worn(mir([[-0.4, -0.2], [0.4, -0.2], [0.38, 0.26], [-0.38, 0.26]], s), 0.06); B.ink(c, wall, INK, 0.032); B.fill(c, wall, '#ff7a1c');
        [[0.165, 0.425, -0.25, 0.23], [-0.125, 0.145, -0.3, 0.25], [-0.41, -0.145, -0.26, 0.22]].forEach(([a, b, u, y], i) => plate(c, mir([[a, u + 0.07], [a + 0.05, u], [b - 0.05, u], [b, u + 0.07], [b + 0.012, y - 0.1], [b - 0.05, y], [a + 0.05, y], [a - 0.012, y - 0.1]], s), { w: 0.062, r: 0.02, ink: 0.02, seed: 141 + i * 3 + s, k: k + 0.24 - i * 0.07, planes: 2, scr: 2, dents: i === 1 ? [[s * 0.01, -0.12, 0.055, 0.4]] : [], chips: i === 0 ? [[s * 0.31, u + 0.02, 0.045, 0]] : [], heat: [[s * (a + b) / 2, y, 0.2, 0.6]], bounce: H }));
        plate(c, mir([[-0.44, 0.14], [-0.36, 0.07], [0.12, 0.1], [0.22, 0.17], [0.2, 0.28], [0.1, 0.35], [-0.3, 0.36], [-0.42, 0.28]], s), { w: 0.055, r: 0.02, ink: 0.03, seed: 161 + s, k: k + 0.12, planes: 1, scr: 1, rv: [[s * -0.24, 0.215, 0.042]], bounce: H }); } }); }
    L.push(spark(0.64, 0.05, 0.042, 0.6, 0.1, 1), spark(-0.66, 0.0, 0.038, 0.52, 0.45, -1), spark(0.42, -0.85, 0.04, 0.5, 0.3, 1, 0.75));
    return { layers: L, face: { at: [0, 0.03], box: [-0.9, -0.6, 0.9, 0.6], look: 0.045, paint: (c, m) => hot(c, m, 0.315, 0.19, 0.165) } }; };

  ART.iron = { bg: '#d6344e', pace: 1.7, breath: 0.012, forms: [cube(0), cube(1), awake(), colossus()] };
}
