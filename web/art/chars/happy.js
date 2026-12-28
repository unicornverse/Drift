/* Happy. Joy made matter: a candy heart that turns to glass, fills with gold light, and at last is a ruby crystal that can no longer hold it. */
{
  const INK = '#6b0a34', DK = '#3d0424';
  const heart = (s = 1, w = 1, dip = -0.42, pt = 0.3, y = 1) => { const m = (x, yy) => [x * s * w, y + (yy - 1) * s], P = [[0, dip, 1], [0.2, -0.68], [0.52, -0.79], [0.86, -0.6], [0.97, -0.2], [0.8, 0.3], [0.44, 0.72], [pt * 0.3, 0.975]];
    const R = P.map(q => [...m(q[0], q[1]), q[2]]), L = P.slice(1).reverse().map(q => [...m(-q[0], q[1]), 0]); return B.path(R.concat(L)); };
  const mini = (r, x = 0, y = 0) => { const h = heart(r, 1.06, -0.36, 0.1, y + r * 0.9), p = new Path2D(); p.addPath(h, new DOMMatrix([1, 0, 0, 1, x, 0])); return p; };
  /* candy glass: gradient, a hard plane of shade, a hard plane of light, two rims, a highlight */
  const glass = (c, p, S, o) => { B.ink(c, p, INK, o.ink || 0.05); B.fill(c, p, B.lin(c, -0.55, -0.8, 0.45, 1, S));
    B.inside(c, p, () => { B.glow(c, -0.35, -0.45, 0.8, '#ffe6b8', o.top || 0.35, false); B.glow(c, 0.12, 0.92, 0.75, o.low || '#ff9a5c', 0.75, false); });
    B.inside(c, B.poly([[0.03, -0.3], [0.03, -1], [1.2, -1], [1.2, 1.2], [-1.2, 1.2], [-1.2, 0.1]]), () => { B.rim(c, p, o.shade || '#c51d56', 1, 0.17, 0.12, 0.42); B.rim(c, p, o.shade || '#c51d56', 1, 0.09, 0.07, 0.5); }); B.rim(c, p, '#ffb27a', 1, 0.035, 0.035, 0.95); B.rim(c, p, '#fff4dc', 1, -0.035, -0.04, 0.95); };
  const shine = (c, x, y, k, r) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(k, k); B.fill(c, B.path([[-0.27, 0.05], [-0.16, -0.09], [0.06, -0.12], [0.25, -0.05], [0.24, 0.02], [0.04, 0], [-0.14, 0.1], [-0.24, 0.13]]), '#fffaf0', 0.95); B.fill(c, B.oval(-0.3, 0.27, 0.05, 0.075, 0.3), '#fffaf0', 0.9); c.restore(); };
  /* a four-pointed glint */
  const star = r => { const P = new Path2D(), q = 0.12; P.moveTo(0, -r); for (const [x, y] of [[r * 0.72, 0], [0, r], [-r * 0.72, 0], [0, -r]]) { const cx = P.lx || 0; P.quadraticCurveTo(0, 0, x, y); } P.closePath(); return P; };
  const glint = (x, y, r, sp, ph) => ({ box: [x - r * 1.5, y - r * 1.5, x + r * 1.5, y + r * 1.5], pivot: [x, y], paint: c => { B.glow(c, x, y, r * 1.45, '#ffd27a', 0.6); c.translate(x, y); B.fill(c, star(r), '#fffbe6'); }, move: t => { const u = (t * sp + ph) % 1, k = sin(u * PI); return { sx: 0.2 + k * 0.85, sy: 0.2 + k * 0.85, a: k * 1.4, r: (u - 0.5) * 0.7, y: -u * 0.12 }; } });
  /* a small glass heart that flies round the body: out at the sides, over the top, and hidden behind it below, so it never covers the face */
  const moon = (L, id, r, rx, ry, cy, sp, ph) => {
    L.push({ id, box: [-r * 1.7, -r * 1.7, r * 1.7, r * 1.7], paint: c => { B.glow(c, 0, 0, r * 1.65, '#ff9a6a', 0.35); const p = mini(r); B.ink(c, p, INK, 0.026); B.fill(c, p, B.lin(c, -r * 0.6, -r, r * 0.5, r, [0, '#fff0c8', 0.35, '#ffa98c', 0.7, '#ff5a72', 1, '#d8245c'])); B.rim(c, p, '#a81450', 1, r * 0.17, r * 0.13, 0.5); B.rim(c, p, '#ffc890', 1, r * 0.07, r * 0.06, 0.9); B.rim(c, p, '#fff', 1, -r * 0.08, -r * 0.08, 0.9); B.fill(c, B.oval(-r * 0.42, -r * 0.33, r * 0.2, r * 0.12, -0.6), '#fff'); },
      move: (t, s) => { const a = t * sp + ph, k = 1 + s.act * 0.08; return { x: cos(a) * rx * k, y: cy + (sin(a) * 0.81 - 0.19 * abs(sin(a))) * ry * k, r: sin(t * 1.3 + ph) * 0.35, sx: 1 + 0.12 * sin(a + 1), sy: 1 + 0.12 * sin(a + 1) }; } }); };
  /* a ribbon of light, like the northern lights: soft veils round one line, all of them melt into ONE sharp tip. q: [across, width, how far it runs, colour, alpha, how it wanders] */
  const ribbon = (c, P, W, Q) => { const n = 60, S = B.sample(P, n), N = S.map((p, i) => { const q = S[min(n, i + 1)], b = S[max(0, i - 1)], l = hypot(q[0] - b[0], q[1] - b[1]) || 1; return [-(q[1] - b[1]) / l, (q[0] - b[0]) / l]; }), y0 = P[0][1], y1 = P[P.length - 1][1];
    Q.forEach(q => { const L = [], R = [], m = Math.round(n * q[2]); for (let i = 0; i <= m; i++) { const u = i / n, v = i / m, e = pow(1 - u, 0.4) * (0.55 + 0.45 * sin(min(1, u * 2.4) * PI / 2)), o = W * e * (q[0] + (q[5] || 0) * sin(u * 9 + (q[6] || 0))), h = abs(W) * q[1] * 0.5 * (0.5 + 0.5 * sin(min(1, v * 3) * PI / 2)) * (v < 0.36 ? 1 : pow(cos((v - 0.36) / 0.64 * PI / 2), 1.1)); const x = S[i][0] + N[i][0] * o, y = S[i][1] + N[i][1] * o; L.push([x + N[i][0] * h, y + N[i][1] * h]); R.unshift([x - N[i][0] * h, y - N[i][1] * h]); }
      B.fill(c, B.poly(L.concat(R)), typeof q[3] === 'string' ? q[3] : B.lin(c, 0, y0, 0, y1, q[3]), q[4]); }); };
  const AUR = [[0.08, 1.12, 1, [0, '#b81e5c', 0.5, '#e24482', 1, '#ff86b4'], 1], [0.05, 0.95, 0.99, [0, '#ff5a6e', 0.5, '#ff7f86', 1, '#ff9fc0'], 0.95], [-0.1, 0.62, 0.96, [0, '#ff9a4e', 0.5, '#ffb068', 1, '#ffb7a8'], 1], [-0.2, 0.32, 0.9, [0, '#ffd668', 0.6, '#ffe59a', 1, '#ffe0c0'], 1], [-0.24, 0.12, 0.84, '#fffdf0', 1], [0.2, 0.07, 0.95, '#fff0d8', 0.85, 0.22, 1]];
  const DUSK = [[0.08, 1.12, 1, [0, '#6e1058', 0.6, '#a32a80', 1, '#d65aa8'], 1], [0.05, 0.95, 0.99, [0, '#a01c70', 0.5, '#cc3a8c', 1, '#e865b0'], 0.95], [-0.08, 0.6, 0.95, [0, '#dc3478', 0.6, '#f45a96', 1, '#ff8fc0'], 1], [-0.2, 0.28, 0.88, '#ff9ab4', 1], [-0.24, 0.09, 0.8, '#ffe8ea', 1]];
  /* ---- faces ---- */
  const young = f => (c, m) => { const K = '#4d0628', e = f ? 0.3 : 0.31;
    for (const s of [-1, 1]) { B.fill(c, B.oval(s * 0.53, 0.17, 0.115, 0.07), '#f0386a', 0.55); c.save(); c.translate(s * e, 0);
      if (m === 'blink') B.brush(c, [[-0.14, -0.01], [0, 0.05], [0.14, -0.01]], 0.07, K, 0.5);
      else if (m === 'happy') B.brush(c, [[-0.16, 0.08], [-0.08, -0.09], [0.08, -0.09], [0.16, 0.08]], 0.1, K, 0.5);
      else { const k = m === 'wide' || m === 'scared' ? 1.14 : 1, p = B.oval(0, 0, 0.145 * k, 0.195 * k); c.save(); /* a cheek pushes the eye up: it laughs */
        if (m === 'calm') { const q = new Path2D(); q.rect(-1, -1, 2, 2); q.addPath(B.oval(0, 0.27, 0.22, 0.15)); c.clip(q, 'evenodd'); } if (m === 'fierce') { c.scale(s, 1); c.clip(B.poly([[-0.3, -0.03], [0.3, -0.2], [0.3, 0.4], [-0.3, 0.4]])); c.scale(s, 1); }
        B.fill(c, p, B.lin(c, 0, -0.2, 0, 0.2, [0, '#33031c', 0.55, '#5c0830', 1, '#e23a5e'])); B.fill(c, B.oval(-0.045, -0.08, 0.056, 0.066), '#fff'); B.fill(c, B.oval(0.055, 0.045, 0.026, 0.03), '#ffd9c8'); c.restore();
        c.scale(s, 1); if (m === 'fierce') B.brush(c, [[-0.2, -0.07], [0, -0.15], [0.2, -0.28]], 0.085, K, 0.4); if (m === 'scared') B.brush(c, [[-0.13, -0.36], [0.02, -0.3], [0.17, -0.22]], 0.06, K, 0.5); if (m === 'wide') B.brush(c, [[-0.11, -0.31], [0, -0.36], [0.12, -0.31]], 0.055, K, 0.5); }
      c.restore(); }
    const o = (w, y, h) => { const p = B.path([[-w, y, 1], [0, y + 0.035], [w, y, 1], [w * 0.62, y + h * 0.75], [0, y + h], [-w * 0.62, y + h * 0.75]]); B.fill(c, p, K); B.inside(c, p, () => B.fill(c, B.oval(0, y + h, w * 0.62, h * 0.42), '#ff6a78')); };
    if (m === 'happy') o(0.18, 0.15, 0.25); else if (m === 'calm') o(0.115, 0.17, 0.15); else if (m === 'blink') B.brush(c, [[-0.11, 0.18], [0, 0.24], [0.11, 0.18]], 0.055, K, 0.5); else if (m === 'fierce') { o(0.15, 0.2, 0.13); } else if (m === 'wide') B.fill(c, B.oval(0, 0.26, 0.065, 0.085), K); else B.brush(c, [[-0.13, 0.27], [-0.06, 0.22], [0, 0.26], [0.06, 0.22], [0.13, 0.27]], 0.055, K, 0.5); };
  const lit = f => (c, m) => { const M = f === 3, K = M ? '#30031e' : '#6b0a30', HOT = [0, '#ffffff', 0.5, '#fff7c4', 0.82, '#ffd755', 1, '#ff9a3a'], arc = (P, w, pk = 0.5) => { B.brush(c, P, w + 0.075, K, pk); B.brush(c, P, w, '#fff6c0', pk); };
    for (const s of [-1, 1]) { c.save(); c.translate(s * 0.29, 0); c.scale(s, 1); B.glow(c, 0, 0, 0.36, '#ff8a3c', 0.6);
      if (m === 'blink') arc([[-0.16, -0.01], [0, 0.06], [0.16, -0.02]], 0.07);
      else if (m === 'happy') arc([[-0.18, 0.1], [-0.1, -0.1], [0.09, -0.12], [0.2, 0.08]], 0.125);
      else { const k = m === 'wide' ? 1.2 : m === 'scared' ? 1.05 : 1, p = B.oval(0, 0, 0.15 * k, 0.2 * k); c.save(); const q = new Path2D();
        if (m === 'calm') { q.rect(-1, -1, 2, 2); q.addPath(B.oval(0.0, 0.29, 0.27, 0.21)); c.clip(q, 'evenodd'); } if (m === 'fierce') c.clip(B.poly([[-0.4, 0.02], [0.4, -0.26], [0.4, 0.4], [-0.4, 0.4]])); if (m === 'scared') c.clip(B.poly([[-0.4, -0.3], [0.4, 0.06], [0.4, 0.4], [-0.4, 0.4]]));
        B.line(c, p, K, 0.08); B.fill(c, p, B.rad(c, 0, -0.02, 0.22 * k, HOT)); c.restore();
        if (m === 'calm') { B.brush(c, [[-0.17, 0.135], [0, 0.075], [0.17, 0.135]], 0.045, K, 0.5); }
        if (m === 'fierce') B.brush(c, [[-0.21, 0], [0, -0.09], [0.24, -0.235]], 0.085, K, 0.45); if (m === 'scared') B.brush(c, [[-0.18, -0.24], [0, -0.16], [0.21, -0.06]], 0.06, K, 0.45); }
      c.restore(); }
    const o = (w, y, h, t) => { const p = B.path([[-w, y - 0.02, 1], [0, y + 0.035], [w, y - 0.02, 1], [w * 0.66, y + h * 0.72], [0, y + h], [-w * 0.66, y + h * 0.72]]); B.glow(c, 0, y + h / 2, w * 1.9, '#ff8a3c', 0.5); B.line(c, p, K, 0.075); B.fill(c, p, B.lin(c, 0, y, 0, y + h, [0, '#ff9a30', 0.4, '#ffd95c', 1, '#fffde0'])); };
    if (m === 'happy') o(0.27, 0.19, 0.3); else if (m === 'calm') o(0.225, 0.2, 0.23); else if (m === 'fierce') { o(0.22, 0.24, 0.13); } else if (m === 'blink') arc([[-0.16, 0.22], [0, 0.3], [0.16, 0.22]], 0.065); else if (m === 'wide') { B.line(c, B.oval(0, 0.32, 0.075, 0.1), K, 0.075); B.fill(c, B.oval(0, 0.32, 0.075, 0.1), '#fff0a0'); } else arc([[-0.15, 0.33], [-0.07, 0.26], [0, 0.31], [0.07, 0.26], [0.15, 0.33]], 0.05); };
  const halo = (a, r) => ({ box: [-r, 0.05 - r, r, 0.05 + r], paint: c => B.glow(c, 0, 0.05, r, '#ffb27a', a, false), move: (t, s) => ({ a: 0.75 + 0.2 * sin(t * 2.3) + s.act * 0.2 }) });
  const faceAt = (y, paint) => ({ at: [0, y], box: [-0.75, -0.5, 0.75, 0.65], look: 0.05, paint });
  /* 0: plump, hardly a heart yet */
  const f0 = { layers: [halo(0.3, 1.5),
    { box: [-1.1, -0.75, 1.15, 1.15], paint: c => { const p = B.path([[0, -0.36], [0.2, -0.5], [0.52, -0.54], [0.84, -0.3], [0.93, 0.14], [0.82, 0.6], [0.48, 0.92], [0, 1], [-0.46, 0.92], [-0.82, 0.62], [-0.94, 0.14], [-0.86, -0.3], [-0.54, -0.56], [-0.21, -0.51]]); glass(c, p, [0, '#ffd9ae', 0.35, '#ffa585', 0.7, '#ff7078', 1, '#ee3f6c'], {}); B.brush(c, [[0.02, -0.34], [0.03, -0.24], [0, -0.12]], 0.06, '#d93a62', 0.2, 0.6); shine(c, -0.52, -0.28, 0.95, -0.55); } },
    'face', glint(0.86, -0.62, 0.15, 0.45, 0.2)], face: faceAt(0.24, young(0)) };
  /* 1: a clear heart, a light has come on inside */
  const f1 = { layers: [halo(0.34, 1.6),
    { box: [-1.15, -0.95, 1.2, 1.15], paint: c => { const p = heart(0.98, 1); glass(c, p, [0, '#ffcfa4', 0.35, '#ff927c', 0.68, '#fb5672', 1, '#d92a62'], { top: 0.3 }); } },
    { box: [-0.75, -0.55, 0.75, 0.95], pivot: [0, 0.3], paint: c => { B.glow(c, 0, 0.2, 0.74, '#ffd98a', 0.9, false); const p = mini(0.56, 0, 0.2); B.fill(c, p, B.rad(c, 0, 0.2, 0.7, [0, '#fff8d4', 0.6, '#ffe39a', 1, '#ffc27a']), 0.85); B.rim(c, p, '#fffdf0', 1, -0.025, -0.025, 0.8); }, move: (t, s) => { const k = 1 + 0.035 * sin(t * 4.6) + s.act * 0.08; return { sx: k, sy: k, a: 0.85 + 0.15 * sin(t * 4.6) }; } },
    { box: [-1, -0.9, 1, 1], paint: c => { shine(c, -0.52, -0.5, 1, -0.55); B.brush(c, [[0.8, 0.02], [0.68, 0.32], [0.42, 0.62]], 0.055, '#ffe0c0', 0.5, 0.8); } },
    'face', glint(0.95, -0.78, 0.17, 0.42, 0.1), glint(-0.98, 0.5, 0.11, 0.5, 0.55)], face: faceAt(0.14, young(1)) };
  /* 2: warm glass, gold light turns in it */
  const curl = (c, a, r, w, col, k) => { const P = []; for (let i = 0; i < 9; i++) { const u = i / 8, b = a + u * 3.1, q = r * (0.28 + 0.72 * u); P.push([cos(b) * q, 0.18 + sin(b) * q]); } B.brush(c, P, w, col, 0.6, k); };
  const f2 = (() => { const L = [halo(0.42, 1.75)];
    /* one ribbon comes round from behind and over the top */
    L.push({ box: [-1.35, -1.75, 1.5, 0.95], bend: { amp: 0.09, k: 3, speed: 2.3, root: 0.6 }, paint: c => ribbon(c, [[-0.2, 0.7], [0.82, 0.42], [1.2, -0.2], [0.96, -0.8], [0.4, -1.04], [-0.2, -1.02], [-0.72, -1.16], [-0.98, -1.5]], 0.3, AUR) });
    moon(L, 'm', 0.17, 1.24, 1.05, -0.15, 0.7, 2.2);
    L.push({ box: [-1.15, -0.95, 1.2, 1.15], paint: c => { const p = heart(1, 1); glass(c, p, [0, '#ffab84', 0.3, '#f7566a', 0.62, '#cf1f58', 1, '#8a0e4a'], { shade: '#7a0a46', top: 0.3, low: '#ff6a4a' }); } });
    L.push({ box: [-0.68, -0.5, 0.68, 0.86], pivot: [0, 0.18], paint: c => { B.glow(c, 0, 0.18, 0.66, '#ffb03c', 0.55); [[0.3, 0.64, 0.17], [2.6, 0.62, 0.12], [4.5, 0.65, 0.2]].forEach(q => { curl(c, q[0], q[1], q[2], '#ff9a3a', 0.8); curl(c, q[0] + 0.07, q[1] * 0.97, q[2] * 0.5, '#ffe37a', 1); }); }, move: (t, s) => ({ r: t * 0.8, a: 0.85 + 0.15 * sin(t * 3) + s.act * 0.2 }) });
    L.push({ box: [-1.05, -0.9, 1.05, 1.05], paint: c => { B.glow(c, 0, 0.2, 0.62, '#8e0c44', 0.8, false); shine(c, -0.54, -0.52, 1.02, -0.55); B.brush(c, [[0.84, -0.02], [0.72, 0.3], [0.44, 0.64]], 0.06, '#ffd0a8', 0.5, 0.85); } });
    L.push('face'); return { layers: L, face: faceAt(0.1, lit(2)) }; })();
  /* 3: the ruby crystal, split by its own light */
  const f3 = (() => { const L = [halo(0.55, 1.85)];
    /* the two great arcs: each comes round from behind, over the top, and all of it streams away to one side, as if joy had a wind */
    const add = (P, w, C, sp, B4) => L.push({ box: B4, bend: { amp: 0.09, k: 3.6, speed: sp, root: 0.4 }, pivot: [0, 0.4], move: (t, s) => ({ r: (B4[0] + B4[2] > 0 ? 1 : -1) * 0.025 * sin(t * sp * 0.6), sy: 1 + s.act * 0.02, sx: 1 + s.act * 0.05 }), paint: c => ribbon(c, P, w, C) });
    add([[0.3, 0.3], [0.94, -0.2], [0.98, -0.74], [0.62, -1.16], [0.1, -1.3], [-0.26, -1.46], [-0.36, -1.8]], 0.36, DUSK, 1.9, [-0.7, -1.85, 1.3, 0.5]);
    add([[0.3, 0.62], [1.02, 0.34], [1.28, -0.16], [1.1, -0.68], [0.9, -1.04], [1.02, -1.4], [1.4, -1.68]], 0.33, DUSK, 2.4, [0, -1.8, 1.55, 0.95]);
    add([[-0.3, 0.3], [-0.86, -0.1], [-1.0, -0.6], [-0.8, -1.0], [-0.86, -1.3], [-1.12, -1.7]], -0.36, DUSK, 2.2, [-1.4, -1.8, 0, 0.5]);
    add([[-0.2, 0.68], [-0.92, 0.42], [-1.18, -0.08], [-1.02, -0.58], [-1.0, -0.9], [-1.14, -1.18], [-1.38, -1.36]], -0.46, AUR, 1.7, [-1.55, -1.5, 0, 0.98]);
    add([[0.2, 0.7], [0.92, 0.4], [1.17, -0.18], [0.96, -0.76], [0.46, -1.04], [-0.1, -1.1], [-0.56, -1.26], [-0.86, -1.66]], 0.42, AUR, 2.1, [-1.15, -1.85, 1.55, 0.98]);
    const M = [['a', 0.17, 1.26, 1.08, -0.3, 0.6, 2.7], ['b', 0.12, 1.33, 1.2, -0.28, 0.6, 5.2], ['d', 0.1, 1.12, 1.32, -0.3, 0.6, 0.6]]; M.forEach(q => moon(L, ...q));
    L.push({ box: [-0.7, -1.3, 0.7, 0.1], pivot: [0, -0.4], paint: c => { B.glow(c, 0, -0.55, 0.68, '#ffc257', 0.95, false); B.glow(c, 0, -0.5, 0.36, '#fffbe0', 1, false); }, move: (t, s) => { const k = 0.95 + 0.07 * sin(t * 3.1) + s.act * 0.25; return { sx: k, sy: k }; } });
    const O = [[0.03, -0.4], [0.17, -0.67], [0.47, -0.82], [0.8, -0.69], [0.98, -0.34], [0.93, 0.05], [0.71, 0.43], [0.37, 0.79], [0.02, 1.02], [-0.33, 0.81], [-0.69, 0.46], [-0.94, 0.03], [-0.97, -0.37], [-0.78, -0.7], [-0.45, -0.83], [-0.15, -0.66]];
    const I = [[0.02, -0.16], [0.14, -0.36], [0.42, -0.5], [0.6, -0.42], [0.68, -0.2], [0.66, 0.08], [0.5, 0.36], [0.27, 0.62], [0.01, 0.74], [-0.24, 0.63], [-0.49, 0.37], [-0.67, 0.06], [-0.68, -0.22], [-0.57, -0.44], [-0.38, -0.5], [-0.13, -0.36]], outer = B.poly(O), table = B.poly(I);
    const RAMP = ['#4a0428', '#7c0a36', '#b01644', '#dc3050', '#f8605c', '#ff9674', '#ffd0a0'], ramp = v => { v = clamp01(v) * 5.99; const i = floor(v); return B.mix(RAMP[i], RAMP[i + 1], v - i); };
    L.push({ id: 'gem', box: [-1.1, -0.98, 1.12, 1.16], paint: c => { B.ink(c, outer, DK, 0.05); B.fill(c, outer, '#8a0e3c'); const g = rng(5), n = 16;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = O[i], b = O[j], p = I[i], q = I[j], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = b[1] - a[1], ny = -(b[0] - a[0]), l = hypot(nx, ny), d = (nx * -0.6 + ny * -0.8) / l, v = 0.46 + d * 0.36; const F = i % 2 ? [[a, b, p], [b, q, p]] : [[a, b, q], [a, q, p]]; F.forEach((T, k) => { const w = v + (k ? 0.1 : -0.06) + (g() - 0.5) * 0.2, h = B.poly(T); B.fill(c, h, B.lin(c, mx, my, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, [0, ramp(w + 0.06), 1, ramp(w - 0.1)])); B.line(c, h, ramp(w), 0.008); }); }
      /* the table: dark ruby, large planes, deep light at the bottom */
      B.fill(c, table, B.rad(c, 0, 0.2, 0.85, [0, '#a81240', 0.5, '#7c0a38', 1, '#52062e'], 0, 0.5)); B.inside(c, table, () => { B.fill(c, B.poly([[-0.7, -0.5], [-0.2, -0.5], [-0.42, 0.1], [-0.7, 0.3]]), '#e23c58', 0.4); B.fill(c, B.poly([[0.7, -0.3], [0.7, 0.4], [0.2, 0.8], [0.47, 0.12]]), '#36031f', 0.45); B.fill(c, B.poly([[0.14, -0.4], [0.62, -0.45], [0.4, -0.12]]), '#c4244e', 0.45); B.fill(c, B.poly([[-0.5, 0.3], [-0.2, 0.5], [0.02, 0.8], [-0.3, 0.7]]), '#ff5c50', 0.3); B.glow(c, 0, 0.8, 0.5, '#ff7a3a', 0.65); });
      B.line(c, table, '#ffb08a', 0.014, 0.75); O.forEach((a, i) => { if (i % 2 === 0) B.taper(c, [a, I[i]], 0.03, i > 9 || i < 3 ? '#ffe6c8' : '#ff8a72', 0.7); });
      B.rim(c, outer, '#ff8a5a', 1, 0.03, 0.035, 0.85); B.rim(c, outer, '#fff2d8', 1, -0.03, -0.035, 0.95);
      B.fill(c, B.poly([[-0.84, -0.44], [-0.72, -0.62], [-0.47, -0.74], [-0.42, -0.66], [-0.63, -0.54], [-0.75, -0.38]]), '#fffaf0', 0.92); B.fill(c, B.poly([[-0.85, -0.3], [-0.78, -0.28], [-0.8, -0.12], [-0.85, -0.14]]), '#fffaf0', 0.8); } });
    /* the split: broken dark edges, then nothing but light */
    const wedge = [[-0.17, -0.67], [-0.1, -0.52], [-0.15, -0.4], [-0.06, -0.31], [-0.1, -0.2], [0.0, -0.11], [-0.03, 0.0], [0.05, 0.1], [0.05, -0.03], [0.11, -0.13], [0.05, -0.24], [0.13, -0.33], [0.08, -0.44], [0.17, -0.54], [0.19, -0.7], [0.03, -0.42]];
    const V = [[[0.08, -0.3], [0.24, -0.27], [0.33, -0.38], [0.5, -0.34], [0.58, -0.42]], [[-0.98, -0.2], [-0.8, -0.22], [-0.72, -0.12], [-0.6, -0.15]], [[0.88, 0.14], [0.7, 0.13], [0.64, 0.25], [0.52, 0.26]], [[-0.62, 0.54], [-0.52, 0.41], [-0.54, 0.29], [-0.45, 0.2]], [[0.17, 0.95], [0.13, 0.84], [0.19, 0.77], [0.15, 0.68]], [[0.7, 0.13], [0.72, 0.0], [0.66, -0.08]]];
    L.push({ id: 'split', box: [-1, -1, 1, 1.05], paint: c => { B.inside(c, outer, () => { B.glow(c, 0, -0.42, 0.6, '#ff8a2c', 0.8); B.glow(c, 0.85, 0.14, 0.3, '#ff8a2c', 0.6); B.glow(c, -0.6, 0.5, 0.3, '#ff8a2c', 0.6); V.forEach((P, i) => B.vein(c, P, [0.085, 0.075, 0.09, 0.075, 0.07, 0.045][i], '#3d0320', '#ffa630', '#fffad0')); const w = B.poly(wedge); B.line(c, w, '#3d0320', 0.07); B.fill(c, w, B.lin(c, 0, -0.7, 0, 0, [0, '#fffef0', 0.5, '#fff0a0', 1, '#ffb63a'])); B.line(c, w, '#ffb63a', 0.016); }); } });
    L.push({ add: true, box: [-1, -1.25, 1, 1.05], paint: c => { B.glow(c, 0, -0.5, 0.72, '#ffb850', 0.75); B.inside(c, outer, () => V.forEach(P => B.glow(c, P[0][0], P[0][1], 0.24, '#ff9a3a', 0.6))); }, move: (t, s) => ({ a: 0.45 + 0.3 * sin(t * 3.1) + s.act * 0.4 }) });
    /* splinters lifted out by the light */
    const shard = (x, y, P, sp, ph) => L.push({ box: [x - 0.2, y - 0.22, x + 0.2, y + 0.22], pivot: [x, y], move: (t, s) => ({ y: sin(t * sp + ph) * 0.05 - s.act * 0.16, r: sin(t * sp * 0.7 + ph) * 0.2 }), paint: c => { c.translate(x, y); const p = B.poly(P); B.ink(c, p, DK, 0.022); B.fill(c, p, '#e2385a'); B.fill(c, B.poly([P[0], P[1], [0.01, 0.0]]), '#ffc49a'); B.fill(c, B.poly([P[1], P[2], [0.01, 0.0]]), '#a0123e'); B.rim(c, p, '#ffd66a', 1, 0, 0.022, 0.95); } });
    shard(-0.07, -0.72, [[-0.09, -0.05], [0.03, -0.14], [0.09, 0.03], [-0.02, 0.12]], 1.9, 0); shard(0.12, -0.86, [[-0.05, -0.08], [0.06, -0.06], [0.05, 0.05], [-0.03, 0.09]], 2.6, 2);
    L.push('face'); L.push(glint(-0.7, -0.66, 0.2, 0.36, 0.1), glint(0.95, 0.72, 0.15, 0.47, 0.35));
    return { layers: L, face: faceAt(0.12, lit(3)) }; })();
  ART.happy = { bg: '#1788cc', pace: 2.8, forms: [f0, f1, f2, f3] };
}
