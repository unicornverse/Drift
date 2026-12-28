/* Steam. A sleepy puff that grows into a thunderstorm which has opened its eyes. */
{
  const INK = '#2b2a86', NIGHT = '#150c44';
  const WHITE = { hi: '#ffffff', a: '#fffdf4', b: '#e9ecff', s1: '#b9b8f4', s2: '#8f88dc', rim: '#ffffff', bo: '#bfe4ff', cast: '#5a4fb8' };
  const GOLD = { hi: '#fffef2', a: '#fff3c9', b: '#ffdfae', s1: '#d9a5cf', s2: '#8f74cb', rim: '#fffef0', bo: '#ffc7b8', cast: '#5a3f9e' };
  const DUSK = { hi: '#d9d8ff', a: '#b6b3f6', b: '#918ae4', s1: '#6458c4', s2: '#4a3da4', rim: '#f1efff', bo: '#8fb6ff', cast: '#2c2080' };
  const HAZE = { hi: '#f4f1ff', a: '#dcd7ff', b: '#bdb6f6', s1: '#8a7fdc', s2: '#6358bd', rim: '#ffffff', bo: '#9cc4ff', cast: '#33278c' };
  const STORM = { hi: '#6a5fd2', a: '#5045b4', b: '#3f3399', s1: '#2c2076', s2: '#1e145a', rim: '#a79cff', bo: '#5c7cf0', cast: '#110a38' };
  /* one billow: round, but never a true circle */
  const lump = (x, y, r, seed) => { const g = rng(seed * 97 + 5), P = [], o = g() * 6; for (let i = 0; i < 9; i++) { const a = o + i / 9 * T2, q = r * (0.975 + g() * 0.05); P.push([x + cos(a) * q, y + sin(a) * q]); } return B.path(P, true, 0.54); };
  const lobes = (x, y, r, L) => { const p = new Path2D(); for (const q of L) p.addPath(B.oval(x + q[0] * r, y + q[1] * r, q[2] * r)); return p; };
  const TERM = [[[-0.2, -0.24, 0.84], [0.38, -0.3, 0.52], [-0.52, 0.3, 0.46], [0.12, -0.55, 0.5]], [[-0.24, -0.26, 0.8], [0.3, -0.5, 0.56], [0.12, 0.2, 0.42], [0, -0.6, 0.45]], [[-0.3, -0.2, 0.78], [0.34, -0.42, 0.6], [-0.3, 0.36, 0.44], [0, -0.55, 0.5]]];
  const billow = (c, q, under) => { const [x, y, r, P] = q, seed = q[4] || 1, p = lump(x, y, r, seed), T = TERM[seed % 3];
    if (under) B.inside(c, under, () => { B.fill(c, B.oval(x + r * 0.05, y + r * 0.03, r * 1.13), P.cast, 0.26); B.fill(c, B.oval(x + r * 0.03, y + r * 0.02, r * 1.05), P.cast, 0.3); });
    B.fill(c, p, B.lin(c, x - r * 0.3, y - r * 0.4, x + r * 0.5, y + r, [0, P.s1, 0.5, P.s1, 1, P.s2]));
    B.inside(c, p, () => { B.fill(c, lobes(x, y, r, T), B.lin(c, x - r * 0.5, y - r, x + r * 0.35, y + r * 0.7, [0, P.a, 0.45, P.b, 1, B.mix(P.b, P.s1, 0.6)]));
      B.fill(c, lobes(x - r * 0.2, y - r * 0.25, r * 0.7, T), B.lin(c, x - r * 0.6, y - r, x + r * 0.3, y + r * 0.3, [0, P.hi, 0.6, P.a, 1, B.mix(P.a, P.b, 0.7)]), 0.85); });
    B.rim(c, p, P.bo, 1, r * 0.045, r * 0.06, 0.7); B.rim(c, p, P.rim, 1, -r * 0.055, -r * 0.075, 1); };
  const union = Q => { const p = new Path2D(); Q.forEach(q => p.addPath(lump(q[0], q[1], q[2], q[4] || 1))); return p; };
  const mass = (c, Q, ink, w) => { if (ink) for (const q of Q) B.ink(c, lump(q[0], q[1], q[2], q[4] || 1), ink, w); Q.forEach((q, i) => billow(c, q, i ? union(Q.slice(0, i)) : null)); };
  const bound = (Q, m = 0.12) => [min(...Q.map(q => q[0] - q[2])) - m, min(...Q.map(q => q[1] - q[2])) - m, max(...Q.map(q => q[0] + q[2])) + m, max(...Q.map(q => q[1] + q[2])) + m];
  /* storm billows: between them you see the light that is shut inside */
  const seams = (c, Q, ink, w) => { for (const q of Q) B.ink(c, lump(q[0], q[1], q[2], q[4]), ink, w); Q.forEach((q, i) => { const [x, y, r] = q; if (i) B.inside(c, union(Q.slice(0, i)), () => { B.fill(c, B.oval(x, y, r * 1.6), B.rad(c, x, y, r * 1.45, [0, 'rgba(150,120,255,1)', 0.7, 'rgba(150,120,255,.95)', 0.8, 'rgba(116,84,240,.6)', 1, 'rgba(90,60,220,0)'])); B.line(c, lump(x, y, r, q[4]), '#d9ccff', 0.035); }); billow(c, q, null); }); };
  const heap = (Q, ink, w, move, pivot) => ({ box: bound(Q), pivot: pivot || [Q[0][0], Q[0][1]], paint: c => mass(c, Q, ink, w), move });
  const drift = (ax, ay, sp, ph, lift = 0, out = 0) => (t, s) => ({ x: sin(t * sp + ph) * ax + out * s.act - s.go * 0.03, y: cos(t * sp * 0.83 + ph * 1.7) * ay - lift * s.act, sx: 1 + 0.018 * sin(t * sp * 1.3 + ph), sy: 1 - 0.018 * sin(t * sp * 1.3 + ph) });
  const ribbon = (P, w, peak = 0.25, foot = 0.8, turn = false) => { const S = B.sample(P, 90), n = 90, L = [], R = []; S.forEach(([x, y], i) => { const u = i / n, q = S[min(n, i + 1)], o = S[max(0, i - 1)], l = hypot(q[0] - o[0], q[1] - o[1]) || 1, h = w / 2 * (u < peak ? foot + (1 - foot) * sin(u / peak * PI / 2) : pow(cos((u - peak) / (1 - peak) * PI / 2), 0.8)), nx = -(q[1] - o[1]) / l * h, ny = (q[0] - o[0]) / l * h; L.push([x + nx, y + ny]); if (i < n) R.unshift([x - nx, y - ny]); }); const O = L.concat(R); return B.poly(turn ? O.reverse() : O); };
  /* a scroll of vapour: an S that rolls up into itself */
  const scroll = (c, P, w, S, ink, iw, pal) => { const p = ribbon(P, w); B.ink(c, p, ink, iw); B.fill(c, p, S); B.rim(c, p, pal.s1, 1, w * 0.1, w * 0.17, 0.9); B.rim(c, p, pal.rim, 1, -w * 0.05, -w * 0.09, 1); };
  const curl = (x, y, r, a0, turns, dir, end = 0.12, n = 12) => { const P = []; for (let i = 0; i <= n; i++) { const u = i / n, a = a0 + dir * u * turns * T2, q = r * (1 - (1 - end) * u); P.push([x + cos(a) * q, y + sin(a) * q]); } return P; };
  /* lightning is never regular: strikes in twos and threes, then dark */
  const flick = (t, ph) => { const u = t * 0.9 + ph, k = floor(u), f = u - k, g = rng(k * 31 + floor(ph * 57))(), d = f - 0.1 - g * 0.35, w = (a, l) => d < a || d > a + l ? 0 : min(1, 1.7 * (1 - (d - a) / l)); return g > 0.85 ? 0 : max(w(0, 0.09), w(0.14, 0.24)); };
  const boltP = (P, w) => { const L = [], R = [], n = P.length - 1; P.forEach(([x, y], i) => { const h = w / 2 * (i === 0 ? 0.12 : i === n ? 0 : i % 2 ? 1 : 0.75); L.push([x - h, y - h * 0.25]); R.unshift([x + h, y + h * 0.25]); }); return B.poly(L.concat(R)); };
  const bolt = (c, P, w, ink) => { const p = boltP(P, w); if (ink) B.line(c, p, ink, 0.05); B.fill(c, p, B.lin(c, 0, P[0][1], 0, P[P.length - 1][1], [0, '#ffffff', 0.5, '#fff9b8', 1, '#ffe14a'])); };
  const aura = a => ({ box: [-1.5, -1.6, 1.5, 1.5], paint: c => B.glow(c, 0, 0.05, 1.5, '#1d2a9c', a, false), move: t => ({ a: 0.85 + 0.15 * sin(t * 1.1) }) });
  const puff = (x, y, r, sp, ph, side, pal = WHITE) => { const Q = [[x + r * 0.8, y + r * 0.2, r * 0.6, pal, 2], [x, y, r, pal, 3]]; return { box: bound(Q, 0.06), pivot: [x, y], paint: c => mass(c, Q, INK, 0.026), move: t => { const u = (t * sp + ph) % 1, k = 0.55 + 0.6 * u; return { x: side * u * 0.22 + sin(u * 6 + ph * 9) * 0.05, y: -u * 0.55, sx: k, sy: k, a: min(1, u * 5) * min(1, (1 - u) * 2.6) }; } }; };

  const softFace = big => ({ at: [0, 0.4], look: 0.05, box: [-0.75, -0.5, 0.75, 0.5], paint: (c, m) => { const K = '#241d6b';
    for (const s of [-1, 1]) { c.save(); c.translate(s * 0.27, 0); B.fill(c, B.oval(s * 0.17, 0.17, 0.1, 0.055), '#ff9fc4', 0.55); c.scale(s, 1);
      if (m === 'blink') { B.brush(c, [[-0.13, 0.03], [0, 0.1], [0.14, 0.03]], 0.065, K, 0.5); }
      else if (m === 'happy') B.brush(c, [[-0.14, 0.07], [0, -0.11], [0.14, 0.07]], 0.085, K, 0.5);
      else { const k = m === 'wide' ? 1.22 : m === 'scared' ? 1.1 : 1, w = 0.135 * k, h = 0.18 * k, p = B.oval(0, 0, w, h), lid = m === 'calm' ? (big ? -0.04 : -0.05) : m === 'fierce' ? -0.07 : -0.4, ti = m === 'fierce' ? 0.1 : m === 'calm' ? (big ? -0.01 : -0.035) : 0;
        c.save(); c.clip(B.poly([[-0.4, lid + ti], [0.4, lid - ti], [0.4, 1], [-0.4, 1]])); B.fill(c, p, B.lin(c, 0, -h, 0, h, [0, '#17114d', 0.55, '#2a2280', 1, '#6a6cf0'])); B.fill(c, B.oval(0, h * 0.62, w * 0.62, h * 0.27), '#a9c4ff', 0.9); c.restore();
        const top = m === 'calm' ? 0.055 : -0.075; B.fill(c, B.oval(-0.045 * s, top - 0.015, 0.046, m === 'calm' ? 0.042 : 0.056), '#fff'); B.fill(c, B.oval(0.05 * s, top + 0.075, 0.02), '#fff');
        if (lid > -0.3) { B.brush(c, [[-0.14, lid + ti + 0.014], [0, lid - 0.008], [0.15, lid - ti + 0.016]], 0.055, K, 0.55); }
        if (m === 'scared') B.brush(c, [[-0.14, -0.31], [0.02, -0.27], [0.15, -0.2]], 0.05, K, 0.4); if (m === 'fierce') B.brush(c, [[-0.17, -0.09], [0.02, -0.18], [0.2, -0.24]], 0.07, K, 0.4); }
      c.restore(); }
    if (m === 'happy') { const p = B.path([[-0.12, 0.15, 1], [0, 0.18], [0.12, 0.15, 1], [0, 0.33]]); B.fill(c, p, K); B.fill(c, B.oval(0, 0.265, 0.05, 0.028), '#ff8fb4'); } else if (m === 'wide' || m === 'scared') B.fill(c, B.oval(0, 0.23, m === 'wide' ? 0.055 : 0.075, m === 'wide' ? 0.07 : 0.035), K); else if (m === 'fierce') B.brush(c, [[-0.09, 0.24], [0, 0.19], [0.09, 0.24]], 0.055, K, 0.5); else B.brush(c, [[-0.06, 0.185], [0.005, 0.225], [0.075, 0.18]], 0.05, K, 0.5); } });
  const W = WHITE, G = GOLD;

  const baby = { layers: [ aura(0.3),
    heap([[0.46, 0.02, 0.37, W, 4], [-0.08, -0.17, 0.5, W, 2]], INK, 0.05, drift(0.025, 0.03, 1.5, 0), [0, 0.5]),
    heap([[-0.6, 0.44, 0.36, W, 3], [0.64, 0.5, 0.33, W, 5], [0.34, 0.66, 0.3, W, 7], [-0.3, 0.62, 0.33, W, 8], [0, 0.38, 0.54, W, 6]], INK, 0.05, drift(0.012, 0.012, 1.9, 2), [0, 0.9]),
    'face', puff(0.62, -0.38, 0.1, 0.24, 0.35, 1), puff(-0.66, -0.12, 0.075, 0.19, 0.8, -1) ], face: softFace(false) };

  const teen = { layers: [ aura(0.32),
    { box: [-0.55, -1.7, 0.85, -0.2], bend: { amp: 0.1, k: 2.6, speed: 1.9, root: -0.4 }, paint: c => scroll(c, [[0.1, -0.5], [-0.12, -0.85], [-0.1, -1.15], ...curl(0.17, -1.2, 0.26, PI * 1.1, 1.15, 1, 0.24, 12)], 0.22, B.lin(c, -0.3, -1.4, 0.5, -0.5, [0, '#ffffff', 0.5, '#eef0ff', 1, '#b9b8f4']), INK, 0.045, W) },
    heap([[0.5, -0.12, 0.33, W, 4], [-0.2, -0.32, 0.56, W, 2]], INK, 0.055, drift(0.025, 0.03, 1.4, 0), [0, 0.5]),
    heap([[0.82, 0.62, 0.26, W, 7], [-0.66, 0.42, 0.45, W, 3], [0.1, 0.33, 0.65, W, 1]], INK, 0.05, drift(0.012, 0.012, 1.9, 2), [0, 0.9]),
    'face', puff(0.8, -0.5, 0.11, 0.22, 0.35, 1), puff(-0.8, -0.45, 0.085, 0.18, 0.8, -1) ], face: { ...softFace(true), at: [0.08, 0.4] } };

  /* one fused bank of cloud: lobes [x, y, r] that melt together and, if wanted, a tail the wind pulls out of it.
     All banks of one storm share the same light: by height, from sunlit cream down to indigo */
  const SKY = { base: [0, '#ffe2b0', 0.17, '#f0d6e6', 0.38, '#a99cf0', 0.6, '#6a5acd', 0.8, '#4234a2', 1, '#2a1f7a'], light: [0, '#fff8e4', 0.2, '#fff1dc', 0.38, '#e2dcff', 0.6, '#a599f2', 0.8, '#7c6edb', 1, '#5546b8'], top: [0, '#ffffff', 0.3, '#ffffff', 0.45, '#f1edff', 0.62, '#cdc4ff', 0.85, '#a095ee', 1, '#7a6cd6'], dark: [0, '#d9a3cc', 0.2, '#9a84d8', 0.38, '#6b5cc8', 0.6, '#3c2f9a', 0.8, '#241a70', 1, '#150d48'] };
  const bank = (Q, tail) => { const lobe = (k, dx, dy) => { const p = new Path2D(); for (const [x, y, a, b, r, dim] of Q) if (!dim || k > 0.8) p.addPath(B.oval(x + dx * min(a, b), y + dy * min(a, b), a - min(a, b) * (1 - k), b - min(a, b) * (1 - k), r || 0)); return p; }, all = lobe(1, 0, 0), tl = tail ? ribbon(tail[0], tail[1], 0.15, 0.95, true) : null; if (tl) all.addPath(tl); return { Q, all, tl, lobe }; };
  const paintBank = (c, K, y0, y1, on, flow) => { const g = S => B.lin(c, -0.18, y0, 0.18, y1, S), moved = (x, y) => { const p = new Path2D(); p.addPath(K.all, new DOMMatrix([1, 0, 0, 1, x, y])); return p; };
    if (on) B.inside(c, on, () => { c.save(); c.translate(0.02, 0.06); B.fill(c, K.all, '#120a40', 0.35); B.line(c, K.all, '#120a40', 0.05, 0.18); c.restore(); });
    B.fill(c, K.all, '#ffffff'); B.inside(c, K.all, () => B.inside(c, moved(0.012, 0.026), () => { B.fill(c, K.all, '#8494f4'); B.inside(c, moved(-0.012, -0.02), () => {
      B.fill(c, K.all, g(SKY.dark)); if (K.tl) { B.fill(c, K.tl, g(SKY.base)); B.inside(c, K.tl, () => { c.save(); c.translate(0.02, 0.07); B.line(c, K.tl, '#8d7ad2', 0.03, 0); c.restore(); }); }
      B.fill(c, K.lobe(0.88, -0.05, -0.16), g(SKY.base)); B.fill(c, K.lobe(0.66, -0.2, -0.36), g(SKY.light)); B.fill(c, K.lobe(0.36, -0.42, -0.58), g(SKY.top), y1 < 0.5 ? 0.55 : 0.85);
      for (const q of flow || []) B.brush(c, q[0], q[1], q[2], 0.45, q[3] || 0.7); }); })); };

  /* lightning that branches: list of polylines, the first is the trunk */
  const fork = (c, T, w) => { const all = new Path2D(); T.forEach((P, i) => { const L = [], R = [], n = P.length - 1, k = w * (i ? 0.6 : 1); P.forEach(([x, y], j) => { const q = P[min(n, j + 1)], o = P[max(0, j - 1)], l = hypot(q[0] - o[0], q[1] - o[1]) || 1, h = k / 2 * (j ? pow(1 - j / n, 0.6) : i ? 0.9 : 0.25), nx = -(q[1] - o[1]) / l * h, ny = (q[0] - o[0]) / l * h; L.push([x + nx, y + ny]); R.unshift([x - nx, y - ny]); }); all.addPath(B.poly(L.concat(R))); }); B.line(c, all, '#6a3cff', w * 1.5, 0.25); B.line(c, all, '#a98cff', w * 0.6, 0.85); B.fill(c, all, '#fffbd2'); B.line(c, all, '#fffde8', w * 0.14); };
  /* it burns for a while, trembling, then it is gone, then it strikes again */
  const burn = (t, ph) => { const f = (t * 0.55 + ph) % 1; return f < 0.62 ? 0.97 + 0.03 * sin(t * 37 + ph * 9) : f < 0.68 ? (0.68 - f) * 15 : f > 0.86 && f < 0.9 ? 0.8 : 0; };
  const strike = (box, ph, rest, T, w) => ({ box, paint: c => { for (const P of T.slice(0, 2)) { const m = P[floor(P.length / 2)]; B.glow(c, m[0], m[1], 0.36, '#8f6cff', 0.7); } fork(c, T, w); }, move: (t, s) => ({ a: max(rest * burn(t, ph), s.act * (0.65 + 0.35 * sin(t * 23 + ph * 40))) }) });

  /* eyes: light that shines through the tear; there is no mouth, a storm needs none */
  const stormFace = (y, k0) => ({ at: [0, y], look: 0.04, box: [-0.95, -0.6, 0.95, 0.6], paint: (c, m) => { c.scale(k0, k0);
    for (const s of [-1, 1]) { c.save(); c.translate(s * 0.31, s * -0.02); c.scale(s, 1); const L = '#fff8b0';
      if (m === 'blink') { B.glow(c, 0, 0.02, 0.32, '#8f7cff', 0.6); B.brush(c, [[-0.2, 0.0], [0, 0.07], [0.24, -0.02]], 0.065, L, 0.5); }
      else if (m === 'happy') { B.glow(c, 0, 0, 0.42, '#a48cff', 0.7); B.brush(c, [[-0.21, 0.12], [-0.07, -0.09], [0.09, -0.09], [0.23, 0.1]], 0.13, L, 0.5); }
      else { const p = m === 'wide' ? B.oval(0, 0, 0.19, 0.215) : m === 'scared' ? B.path([[-0.15, -0.15], [0.02, -0.12], [0.2, 0.07], [0.08, 0.15], [-0.08, 0.15], [-0.17, 0.02]]) : m === 'fierce' ? B.path([[-0.21, 0.12, 1], [0.03, -0.04], [0.32, -0.21, 1], [0.2, 0.07], [0.02, 0.16], [-0.12, 0.17]]) : B.path([[-0.22, 0.04, 1], [-0.04, -0.09], [0.13, -0.105], [0.3, -0.07, 1], [0.19, 0.08], [0.02, 0.145], [-0.12, 0.115]]);
        B.glow(c, 0.02, 0.02, 0.52, '#8f7cff', 0.85); B.line(c, p, '#6a3cff', 0.05, 0.8); B.fill(c, p, B.rad(c, 0.02, 0.03, 0.29, [0, '#ffffff', 0.4, '#fffde0', 0.75, '#fff27a', 1, '#ffc93a']));
        if (m === 'scared') B.fill(c, B.oval(-0.02, 0.03, 0.036, 0.045), NIGHT, 0.8); }
      c.restore(); } } });
  /* the tear: ragged, deep, light at its edge */
  const tear = (c, P) => { const p = B.path(P); B.line(c, p, '#9a80ff', 0.07, 0.8); B.fill(c, p, B.lin(c, 0, -0.25, 0, 0.35, [0, '#0f0734', 0.6, '#1e1160', 1, '#38209a'])); };

  const wake = (() => { const y0 = -1.5, y1 = 1.15;
    const over = bank([[-0.78, 0.0, 0.26, 0.4, 0.1, 1], [-0.72, -0.24, 0.32, 0.33, 0.3], [-0.2, -0.56, 0.54, 0.44, -0.12], [0.42, -0.44, 0.38, 0.32, 0.2], [0.78, -0.24, 0.24, 0.22, 0.4]]);
    const under = bank([[0.9, 0.12, 0.2, 0.34, 0.2, 1], [0.8, 0.32, 0.26, 0.24, -0.6], [0.34, 0.6, 0.48, 0.3, -0.3], [-0.24, 0.66, 0.34, 0.22, 0], [-0.64, 0.52, 0.34, 0.27, 0.3]]);
    const back = B.path([[-0.8, -0.2], [0, -0.5], [0.8, -0.3], [0.9, 0.2], [0.5, 0.7], [-0.1, 0.8], [-0.8, 0.4]]), all = new Path2D(); for (const p of [over.all, under.all, back]) all.addPath(p);
    const plume = bank([[0.02, -0.9, 0.4, 0.27, -0.3]], [[[-0.1, -0.86], [0.36, -1.04], [0.72, -1.06], [0.9, -1.28], [1.22, -1.38]], 0.46]);
    return { layers: [ aura(0.34),
      { box: [-0.5, -1.6, 1.4, -0.4], bend: { amp: 0.06, k: 2.6, speed: 1.6, root: -0.7 }, paint: c => { B.ink(c, plume.all, INK, 0.052); paintBank(c, plume, y0, y1); } },
      { id: 'body', box: [-1.25, -1.15, 1.25, 1.12], paint: c => { B.ink(c, all, '#231a78', 0.055); B.fill(c, back, B.lin(c, 0, -0.3, 0, 0.5, [0, '#0f0734', 0.5, '#1e1160', 1, '#4028ae'])); } },
      'face',
      { box: [-1.15, -0.25, 1.2, 1.08], pivot: [0, 0.5], move: (t, s) => ({ x: 0.018 * sin(t * 1.2), y: 0.01 * sin(t * 1.7) + s.act * 0.02, r: 0.01 * sin(t * 0.9) }), paint: c => paintBank(c, under, y0, y1, all, [[[[-0.7, 0.66], [-0.1, 0.84], [0.5, 0.74], [0.94, 0.4]], 0.05, '#8f82e6']]) },
      { box: [-1.2, -1.15, 1.1, 0.45], pivot: [0, -0.3], move: (t, s) => ({ x: -0.016 * sin(t * 1.0 + 1), y: 0.01 * sin(t * 1.5 + 2) - s.act * 0.025, r: -0.01 * sin(t * 0.8) }), paint: c => paintBank(c, over, y0, y1, all) },
      strike([-1.0, 0.25, 0.4, 1.0], 0.35, 1, [[[-0.8, 0.42], [-0.54, 0.52], [-0.58, 0.61], [-0.26, 0.64], [-0.3, 0.74], [0.06, 0.86]], [[-0.26, 0.64], [-0.04, 0.58], [0.0, 0.64], [0.22, 0.56]]], 0.075),
      puff(1.02, -0.72, 0.1, 0.2, 0.35, 1) ], face: stormFace(0.07, 0.88) }; })();

  const storm = (() => { const y0 = -1.66, y1 = 0.3;
    /* the anvil: flat on top, the wind shears it to the right */
    const anvil = bank([[-0.94, -1.08, 0.34, 0.25, 0.12], [-0.5, -1.16, 0.46, 0.32, -0.05], [0.24, -1.2, 0.6, 0.26, 0.03], [-0.06, -0.8, 0.9, 0.4, 0, 1], [-0.86, -0.84, 0.32, 0.26, 0.2, 1], [0.5, -0.86, 0.46, 0.34, -0.3, 1]], [[[0.0, -1.1], [0.4, -1.12], [0.78, -1.14], [1.06, -1.32], [1.43, -1.56]], 0.5]);
    const over = bank([[-0.9, -0.06, 0.24, 0.36, 0.05, 1], [-0.84, -0.42, 0.33, 0.36, 0.3], [-0.4, -0.6, 0.34, 0.25, -0.1], [0.16, -0.54, 0.48, 0.29, -0.03], [0.66, -0.48, 0.36, 0.25, 0.25]], [[[0.2, -0.56], [0.66, -0.6], [1.0, -0.66], [1.16, -0.84], [1.42, -0.9]], 0.36]);
    const under = bank([[0.86, -0.04, 0.2, 0.36, 0.12, 1], [0.8, 0.12, 0.24, 0.2, -0.6], [0.4, 0.34, 0.46, 0.22, -0.38], [-0.3, 0.4, 0.38, 0.17, 0.05], [-0.68, 0.3, 0.28, 0.17, 0.35]], [[[0.3, 0.36], [-0.3, 0.4], [-0.72, 0.33], [-0.98, 0.32], [-1.2, 0.16]], 0.26]);
    const collar = bank([[-0.02, 0.53, 0.5, 0.15, -0.14]], [[[-0.34, 0.56], [0.2, 0.55], [0.52, 0.42], [0.76, 0.4], [0.98, 0.22]], 0.22]), ring = bank([[0.0, 0.72, 0.29, 0.11, -0.12]], [[[0.16, 0.7], [-0.14, 0.76], [-0.34, 0.72], [-0.54, 0.6]], 0.17]);
    const foot = B.tongue([[0.04, 0.62], [-0.05, 0.8], [0.0, 0.94], [0.17, 1.06]], 0.4, 0.05, 0.95);
    const back = B.path([[-0.94, -0.7], [0, -0.8], [0.8, -0.7], [0.88, -0.2], [0.8, 0.1], [0.46, 0.46], [-0.06, 0.54], [-0.56, 0.42], [-0.86, 0.1]]);
    const all = new Path2D(); for (const p of [anvil.all, over.all, under.all, collar.all, ring.all, back]) all.addPath(p);
    const wind = (P, w, dx, dy, ph, box) => ({ box, paint: c => B.brush(c, P, w, '#ffffff', 0.5, 0.75), move: t => { const u = (t * 0.42 + ph) % 1; return { x: (u - 0.5) * dx, y: (u - 0.5) * dy, a: sin(u * PI) }; } });
    return { layers: [ aura(0.42),
      { box: [-0.45, 0.5, 0.5, 1.12], bend: { amp: 0.05, k: 3, speed: 2.6, root: 0.7, dir: -1 }, paint: c => { B.ink(c, foot, NIGHT, 0.04); B.fill(c, foot, B.lin(c, -0.2, 0.7, 0.2, 1, [0, '#6a5acd', 0.5, '#4234a2', 1, '#2a1f7a'])); B.inside(c, foot, () => { for (const y of [0.88]) B.brush(c, [[-0.26, y - 0.06], [-0.03, y + 0.02], [0.24, y - 0.08]], 0.045, '#a99df0', 0.4); }); B.rim(c, foot, '#d6ccff', 1, -0.018, -0.008, 0.9); } },
      { id: 'body', box: [-1.35, -1.75, 1.5, 1.05], paint: c => { B.ink(c, all, '#231a78', 0.052); B.fill(c, back, B.lin(c, 0, -0.95, 0, 0.5, [0, '#8576d8', 0.3, '#3c2f9a', 0.42, '#0f0734', 0.7, '#1e1160', 1, '#4028ae'])); paintBank(c, ring, y0, 0.95, all); paintBank(c, collar, y0, 0.8, all, [[[[-0.38, 0.58], [0, 0.61], [0.46, 0.48]], 0.05, '#c9bfff']]); } },
      'face',
      { box: [-1.3, -0.45, 1.3, 0.85], pivot: [0, 0.4], move: (t, s) => ({ x: 0.02 * sin(t * 1.15), y: 0.01 * sin(t * 1.9) + s.act * 0.02, r: 0.012 * sin(t * 0.8) }), paint: c => paintBank(c, under, y0, y1, all, [[[[-0.5, 0.42], [0.1, 0.46], [0.6, 0.3], [0.9, 0.02]], 0.05, '#a598f2'], [[[-1.0, 0.28], [-0.6, 0.36], [-0.1, 0.38]], 0.035, '#c9bfff']]) },
      { id: 'anvil', box: [-1.3, -1.8, 1.5, -0.7], pivot: [-0.1, -0.9], move: (t, s) => ({ x: 0.015 * sin(t * 0.9), y: 0.01 * sin(t * 1.3 + 1) - s.act * 0.025, r: 0.008 * sin(t * 0.7 + 2) }), paint: c => paintBank(c, anvil, y0, y1, all, [[[[0.3, -1.1], [0.7, -1.1], [1.0, -1.24], [1.32, -1.48]], 0.05, '#ffffff'], [[[0.3, -0.96], [0.7, -1.0], [0.98, -1.16]], 0.04, '#a08fe0'], [[[-0.75, -0.86], [-0.3, -0.8], [0.3, -0.84]], 0.045, '#8f80dc']]) },
      { box: [-1.25, -1.2, 1.5, 0.4], pivot: [0, -0.3], move: (t, s) => ({ x: -0.02 * sin(t * 1.0 + 1), y: 0.01 * sin(t * 1.6 + 2) - s.act * 0.02, r: -0.01 * sin(t * 0.9) }), paint: c => paintBank(c, over, y0, y1, all, [[[[-0.4, -0.5], [0.2, -0.46], [0.8, -0.52], [1.2, -0.72]], 0.045, '#d9d1ff']]) },
      wind([[-0.7, -0.44], [-0.4, -0.52], [0, -0.52]], 0.04, 0.7, -0.05, 0, [-0.8, -0.65, 0.1, -0.35]), wind([[0.1, 0.42], [0.36, 0.38], [0.58, 0.26]], 0.035, 0.24, -0.1, 0.45, [0, 0.15, 0.7, 0.5]),
      strike([-1.3, -0.65, 0.4, 0.95], 0.35, 1, [[[-0.72, -0.56], [-0.9, -0.32], [-0.76, -0.27], [-1.0, -0.02], [-0.8, 0.12], [-0.86, 0.26], [-0.5, 0.38], [-0.54, 0.5], [0.08, 0.7]], [[-0.5, 0.38], [-0.3, 0.36], [-0.27, 0.42], [-0.06, 0.38]], [[-0.76, -0.27], [-0.56, -0.38], [-0.53, -0.32], [-0.36, -0.4]]], 0.075),
      strike([-0.5, -1.35, 1.45, 0.65], 0.8, 1, [[[-0.06, -1.1], [0.22, -0.9], [0.12, -0.8], [0.56, -0.7], [0.5, -0.58], [0.94, -0.36], [0.84, -0.2], [1.04, -0.08], [0.72, 0.36]], [[0.12, -0.8], [-0.08, -0.74], [-0.12, -0.64], [-0.34, -0.62]], [[0.56, -0.7], [0.76, -0.76], [0.82, -0.68], [1.02, -0.74]]], 0.075),
      { box: [0.0, 0.5, 0.85, 1.12], paint: c => { B.glow(c, 0.42, 0.86, 0.26, '#fff08a', 0.45); bolt(c, [[0.24, 0.62], [0.48, 0.8], [0.38, 0.85], [0.6, 1.07]], 0.15, '#2c1688'); }, move: (t, s) => ({ a: max(burn(t, 0.05), s.act) }) },
      puff(1.12, 0.52, 0.08, 0.19, 0.35, 1), puff(-1.22, -0.5, 0.08, 0.16, 0.8, -1) ], face: stormFace(-0.02, 0.92) }; })();
  ART.steam = { bg: '#4e7cee', pace: 1.5, breath: 0.022, forms: [baby, teen, wake, storm] };
}
