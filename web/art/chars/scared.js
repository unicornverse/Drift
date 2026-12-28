/* Scared. A nervous little ghost. Its edges turn to mist, and at last it is the fear that others feel: pale mist outside, night inside, and two round eyes that are still a little afraid. */
{
  const INK = '#4a1d86', DEEP = '#2a1066';
  /* a spine that is walked: heading a, bends by b (belly of the S), then curls by q at the tip */
  const walk = (x, y, a, len, b, q, n = 46) => { const P = [[x, y]]; for (let i = 0; i < n; i++) { const u = i / n, h = a + b * sin(u * PI * 1.05) + q * pow(u, 2.6), l = len / n * (1 - u * 0.25); x += cos(h) * l; y += sin(h) * l; P.push([x, y]); } return P; };
  const ribbon = (S, w, belly = 0.25, foot = 0.7, off = 0) => { const n = S.length - 1, L = [], R = []; S.forEach(([x, y], i) => { const u = i / n, q = S[min(n, i + 1)], o = S[max(0, i - 1)], l = hypot(q[0] - o[0], q[1] - o[1]) || 1, h = w / 2 * (u < belly ? foot + (1 - foot) * sin(u / belly * PI / 2) : pow(cos((u - belly) / (1 - belly) * PI / 2), 1.1)), nx = -(q[1] - o[1]) / l, ny = (q[0] - o[0]) / l; L.push([x + nx * (h + off * h), y + ny * (h + off * h)]); R.unshift([x - nx * (h - off * h), y - ny * (h - off * h)]); }); return B.poly(L.concat(R)); };
  /* rub out: the paint of this layer dissolves towards a point */
  const rub = (c, x, y, r, a = 1, inner = 0) => { c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = B.rad(c, x, y, r, [0, `rgba(0,0,0,${a})`, inner, `rgba(0,0,0,${a})`, 1, 'rgba(0,0,0,0)']); c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); };
  const PALE = [0, '#fbf4ff', 0.35, '#e3ccff', 0.7, '#b79cff', 1, '#8fdcff'], MIDS = [0, '#c9a6ff', 0.4, '#9a74f0', 0.75, '#7a8cf6', 1, '#7fe6ff'], NIGHT = [0, '#5a2fb4', 0.45, '#4a2aa6', 0.8, '#5a62dc', 1, '#74d8ff'];
  /* a wisp of spirit flame. W: [x, y, heading, length, width, bend, curl] */
  const wisp = (c, W, S, o = {}) => { const P = walk(W[0], W[1], W[2], W[3], W[5], W[6]), e = P[P.length - 1], p = ribbon(P, W[4], o.belly, o.foot), g = B.lin(c, W[0], W[1], P[34][0], P[34][1], S), sd = W[5] < 0 ? 1 : -1;
    B.ink(c, p, o.ink || INK, o.w || 0.034); B.fill(c, p, g);
    /* hard planes: a dark side, a light vein that follows the S */
    B.inside(c, p, () => { const n = P.map(([x, y], i) => { const q = P[min(P.length - 1, i + 1)], r = P[max(0, i - 1)], l = hypot(q[0] - r[0], q[1] - r[1]) || 1, d = W[4] * 0.34 * (1 - i / P.length) * sd; return [x - (q[1] - r[1]) / l * d, y + (q[0] - r[0]) / l * d]; }); B.fill(c, ribbon(n, W[4] * 0.72, 0.3, 0.6), o.dark || '#7a4fd8', 0.5); });
    const v = P.slice(2, 40).map(([x, y]) => [x - 0.012, y - 0.012]); B.fill(c, ribbon(v, W[4] * 0.26, 0.4, 0.1), o.light || '#ffffff', 0.8);
    B.rim(c, p, o.rim || '#ffffff', 1, -0.02, -0.024, 0.95); B.rim(c, p, '#7fe9ff', 1, 0.016, 0.018, 0.75);
    if (o.fade) rub(c, e[0], e[1], W[3] * 0.3, o.fade); return e; };
  /* several shapes that are one: all contours first, then all fills in the same paint */
  const mass = (c, Q, ink, w, G) => { Q.forEach(p => B.ink(c, p, ink, w)); Q.forEach(p => B.fill(c, p, G)); };
  const tongueOf = W => ribbon(walk(W[0], W[1], W[2], W[3], W[5], W[6]), W[4], 0.06, 1);
  const apart = (c, fn) => { const e = document.createElement('canvas'); e.width = c.canvas.width; e.height = c.canvas.height; const d = e.getContext('2d'); d.setTransform(c.getTransform()); d.lineJoin = d.lineCap = 'round'; fn(d); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(e, 0, 0); c.restore(); };
  const rootOff = (d, W, m) => { const x = W[0], y = W[1]; d.globalCompositeOperation = 'destination-out'; d.fillStyle = m < 0 ? B.lin(d, 0, -0.7, 0, -0.7 + m, [0, '#000', 0.2, '#000', 1, 'rgba(0,0,0,0)']) : B.lin(d, x, y, x + cos(W[2]) * W[3] * m, y + sin(W[2]) * W[3] * m, [0, '#000', 0.4, '#000', 1, 'rgba(0,0,0,0)']); d.fillRect(-3, -3, 6, 6); };
  /* the light and shade of a wisp that melts into the body at its root */
  const melt = (c, W, S, m = 0.45) => apart(c, d => { wisp(d, W, S, { foot: 1, belly: 0.06, w: 0.013, ink: '#7d50d8' }); rootOff(d, W, m); });
  const shellPaint = c => B.lin(c, -0.5, -0.9, 0.4, 0.95, [0, '#ffffff', 0.3, '#f3e8ff', 0.62, '#cfb3fd', 1, '#957ff2']);
  const curlLayer = (box, W, S, o, bend, extra) => ({ box, bend, paint: c => wisp(c, W, S, o), move: extra });
  /* trembling: quick and tiny, comes in fits */
  const shake = (t, k = 1) => sin(t * 41) * 0.011 * k * (0.45 + 0.55 * max(0, sin(t * 1.7)));
  const hover = t => sin(t * 1.9) * 0.035;
  const soft = k => t => ({ x: shake(t, k), y: hover(t) });
  /* ---- faces ---- */
  const mouthW = (c, y, w, col, th, flip = 1) => B.line(c, B.path([[-w, y], [-w * 0.5, y - 0.035 * flip], [0, y + 0.02], [w * 0.5, y - 0.035 * flip], [w, y + 0.01]], false), col, th);
  const babyFace = big => (c, m) => { const K = '#2c1159', R = big ? 0.2 : 0.215;
    for (const s of [-1, 1]) { c.save(); c.translate(s * (big ? 0.3 : 0.31), 0); if (m === 'blink') B.brush(c, [[-0.17, -0.01], [0, 0.06], [0.17, -0.01]], 0.07, K, 0.5); else if (m === 'happy') B.brush(c, [[-0.18, 0.09], [-0.08, -0.09], [0.08, -0.09], [0.18, 0.09]], 0.1, K, 0.5); else {
        const k = m === 'wide' ? 1.16 : m === 'scared' ? 1.08 : 1, p = B.oval(0, 0, R * k * 0.9, R * k * 1.12); B.fill(c, B.oval(0, 0.012, R * k * 0.9 + 0.035, R * k * 1.12 + 0.035), '#a27be0', 0.55); B.fill(c, p, B.lin(c, 0, -R, 0, R * 1.1, [0, '#1d0a42', 0.55, '#34146e', 1, '#7a45d0']));
        B.inside(c, p, () => { B.fill(c, B.oval(0.02, R * 0.95, R * 0.72, R * 0.42), '#b48bff', 0.85); B.fill(c, B.oval(0.03, R * 1.08, R * 0.45, R * 0.28), '#8fe6ff', 0.9); });
        B.fill(c, B.oval(-R * 0.28, -R * 0.42, R * 0.34, R * 0.4, 0.3), '#fff'); B.fill(c, B.oval(R * 0.34, R * 0.18, R * 0.14), '#fff', 0.95); if (m === 'scared') B.fill(c, B.oval(-R * 0.3, R * 0.45, R * 0.13), '#fff', 0.9); }
      c.scale(s, 1); const by = m === 'wide' ? -0.43 : -0.35; if (m === 'fierce') B.brush(c, [[-0.2, -0.17], [0, -0.25], [0.2, -0.36]], 0.09, K, 0.4); else if (m !== 'happy') B.brush(c, [[-0.13, by - 0.075], [0.02, by - 0.03], [0.14, by + 0.05]], 0.055, '#6a3aa8', 0.4); c.restore();
      B.fill(c, B.oval(s * 0.53, 0.25, 0.085, 0.05), '#ff8fc8', 0.6); }
    if (m === 'happy') { const p = B.path([[-0.11, 0.24, 1], [0, 0.265], [0.11, 0.24, 1], [0, 0.4]]); B.fill(c, p, K); B.fill(c, B.oval(0, 0.35, 0.05, 0.03), '#ff7fb8'); } else if (m === 'wide' || m === 'scared') { const p = m === 'wide' ? B.oval(0, 0.33, 0.065, 0.085) : B.path([[-0.14, 0.36], [-0.07, 0.27], [0, 0.29], [0.08, 0.265], [0.14, 0.36], [0.05, 0.345], [-0.05, 0.37]]); B.fill(c, p, K); } else mouthW(c, 0.31, m === 'fierce' ? 0.12 : 0.095, K, 0.045); };
  const glowFace = M => (c, m) => { const R = M ? 0.205 : 0.19;
    for (const s of [-1, 1]) { c.save(); c.translate(s * (M ? 0.27 : 0.285), s === 1 ? -0.012 : 0.01); c.scale(s, 1); B.glow(c, 0, 0, M ? 0.48 : 0.4, '#5fc8ff', 0.6);
      if (m === 'blink') B.brush(c, [[-0.18, 0], [0, 0.07], [0.19, 0.04]], 0.075, '#c8f6ff', 0.5); else if (m === 'happy') B.brush(c, [[-0.19, 0.1], [-0.09, -0.09], [0.09, -0.09], [0.19, 0.1]], 0.12, '#e8fdff', 0.5); else {
        const k = (m === 'wide' ? 1.2 : m === 'scared' ? 0.88 : 1) * (s === 1 ? 0.96 : 1.04), r = R * k, p = B.oval(0, 0, r * 0.94, r * 1.08); c.save();
        /* the lid: in fear it falls to the outside, in anger to the inside */
        if (m === 'fierce') c.clip(B.path([[-0.5, 0.0, 1], [0.0, -r * 0.5], [0.5, -r * 1.6, 1], [0.6, 0.6, 1], [-0.6, 0.6, 1]])); else if (m !== 'wide') { const d = m === 'scared' ? 0.7 : 0.12; c.clip(B.path([[-0.5, -r * 1.75, 1], [0, -r * (1.05 - d * 0.45)], [0.5, -r * (0.45 - d), 1], [0.6, 0.6, 1], [-0.6, 0.6, 1]])); }
        B.line(c, p, '#5a4be0', 0.09); B.line(c, p, '#5fd8ff', 0.035); B.fill(c, p, B.rad(c, 0, 0, r * 1.1, [0, '#ffffff', 0.5, '#f4ffff', 0.78, '#a8f2ff', 1, '#58c4ff'], -r * 0.1, -r * 0.1)); c.restore(); }
      if (m === 'scared' || m === 'calm') B.brush(c, [[-0.13, -R * 1.72], [0.03, -R * 1.5], [0.17, -R * (m === 'scared' ? 0.95 : 1.12)]], 0.045, '#a9c8ff', 0.4, 0.9);
      c.restore(); }
    const g = '#c4f4ff', y = 0.32; if (m === 'happy') { const p = B.path([[-0.14, y - 0.04, 1], [0, y], [0.14, y - 0.04, 1], [0, y + 0.13]]); B.fill(c, p, B.lin(c, 0, y, 0, y + 0.12, [0, '#7fd8ff', 1, '#f4ffff'])); } else if (m === 'wide') B.fill(c, B.oval(0, y + 0.05, 0.065, 0.1), g); else if (m === 'scared') B.fill(c, B.path([[-0.2, y + 0.13], [-0.1, y - 0.03], [0, y + 0.01], [0.11, y - 0.035], [0.2, y + 0.13], [0.07, y + 0.09], [-0.06, y + 0.13]]), g); else mouthW(c, y, m === 'fierce' ? 0.17 : 0.1, g, m === 'fierce' ? 0.055 : 0.042, m === 'fierce' ? 1.7 : 1); };
  /* ---- the body of the young ghost: one drop of mist with a waving hem ---- */
  const bodyPaint = (c, p, f) => { B.ink(c, p, INK, 0.05); B.fill(c, p, B.lin(c, -0.4, -0.8, 0.35, 1, [0, '#ffffff', 0.35, '#f6eaff', 0.7, '#d9bfff', 1, '#a988f2']));
    B.inside(c, p, () => { /* the shadow side: one hard S-shaped plane, and folds that grow out of the hem */
      B.fill(c, B.path([[0.62, -0.75, 1], [0.6, -0.3], [0.7, 0.1], [0.5, 0.5], [0.56, 0.75], [0.3, 1.2, 1], [1.3, 1.2, 1], [1.3, -0.75, 1]]), '#b590f5', 0.6);
      B.fill(c, B.path([[-0.95, 0.72, 1], [-0.5, 0.62], [-0.1, 0.74], [0.3, 0.58], [0.9, 0.62, 1], [1, 1.3, 1], [-1, 1.3, 1]]), '#9d78ec', 0.34);
      for (const [x, y, h, w, q] of [[-0.42, 0.98, 0.42, 0.13, 0.07], [0.12, 1.02, 0.5, 0.15, -0.06], [0.46, 0.98, 0.36, 0.1, 0.05]]) B.brush(c, [[x, y], [x + q, y - h * 0.5], [x - q * 0.4, y - h]], w, '#8258dc', 0.25, 0.5);
      B.glow(c, 0.1, 1.0, 0.75, '#7fdcff', 0.3); B.fill(c, B.path([[-0.62, -0.02], [-0.6, -0.36], [-0.34, -0.64], [-0.27, -0.56], [-0.47, -0.32], [-0.52, -0.02]]), '#ffffff', 0.95); B.fill(c, B.oval(-0.555, 0.13, 0.04, 0.06), '#fff', 0.95); });
    B.rim(c, p, '#ffffff', 1, -0.035, -0.04, 0.95); B.rim(c, p, '#86dcff', 1, 0.028, 0.03, 0.85); };
  const tear = (x, y, ph) => ({ box: [x - 0.1, y - 0.16, x + 0.1, y + 0.1], pivot: [x, y], paint: c => { const p = B.path([[x, y - 0.12, 1], [x + 0.06, y], [x, y + 0.06], [x - 0.06, y]]); B.ink(c, p, '#4a3cb0', 0.016); B.fill(c, p, '#b8efff'); B.fill(c, B.oval(x - 0.02, y, 0.016, 0.024), '#fff'); }, move: t => { const u = (t * 0.55 + ph) % 1; return { x: (x > 0 ? 1 : -1) * u * 0.2, y: -sin(u * PI) * 0.16 + u * u * 0.35, a: min(1, u * 8) * min(1, (1 - u) * 4), sx: 0.7 + u * 0.4, sy: 0.7 + u * 0.4 }; } });
  const HEM0 = [[-0.76, 0.5], [-0.72, 0.8], [-0.52, 0.86], [-0.32, 0.72], [-0.1, 0.88], [0.14, 0.9], [0.34, 0.74], [0.56, 0.84], [0.74, 0.74], [0.76, 0.42]];
  const BODY0 = p => B.path([[0, -0.74], [0.44, -0.62], [0.71, -0.22], ...HEM0.slice().reverse(), [-0.72, -0.18], [-0.46, -0.6]]);
  const baby = { layers: [
    { box: [-1.5, -1.5, 1.5, 1.6], paint: c => B.glow(c, 0, 0.1, 1.45, '#d9b0ff', 0.26), move: t => ({ a: 0.75 + 0.25 * sin(t * 2.3) }) },
    curlLayer([-0.3, -1.25, 0.5, -0.4], [-0.02, -0.6, -PI / 2 - 0.1, 0.72, 0.24, 0.5, 2.6], PALE, { fade: 0.01 }, { amp: 0.06, k: 2, speed: 3.4, root: -0.68 }, soft(1)),
    { box: [-0.95, -0.9, 0.98, 1.1], bend: { amp: 0.045, k: 3, speed: 3.6, root: 0.2, dir: -1 }, move: soft(1), paint: c => bodyPaint(c, BODY0(), 0) }, 'face', tear(0.78, -0.5, 0.2), tear(-0.8, -0.42, 0.7) ],
    face: { at: [0, 0.04], box: [-0.75, -0.65, 0.75, 0.6], paint: babyFace(false), move: soft(1.3) } };
  /* hands: a drop of mist whose tail trails away */
  const hand = (c, S) => { const p = B.path([[-0.16, 0.04], [-0.15, -0.1], [-0.02, -0.18], [0.12, -0.13], [0.17, 0.02], [0.11, 0.15], [-0.04, 0.18]]); B.ink(c, p, INK, 0.034); B.fill(c, p, B.lin(c, -0.1, -0.17, 0.1, 0.18, S)); B.inside(c, p, () => { B.fill(c, B.path([[0.17, -0.2, 1], [0.06, -0.02], [0.08, 0.1], [-0.06, 0.25, 1], [0.3, 0.3, 1]]), '#9a74ec', 0.5); }); B.rim(c, p, '#ffffff', 1, -0.02, -0.024, 1); B.rim(c, p, '#7fe3ff', 1, 0.014, 0.016, 0.9); };
  /* the awakened hand hangs in the air, its fingers droop, its wrist streams away as mist */
  const ghostHand = c => { const T = [0.04, 0, -0.95, 0.56, 0.25, 0.6, -2.4], F = [[-0.06, -0.04, 3.0, 0.4, 0.15, -0.7, -1.0], [-0.04, 0.03, 2.4, 0.46, 0.155, -0.5, -1.1], [0.05, 0.05, 1.8, 0.4, 0.14, -0.35, -1.0]], p = B.path([[-0.13, -0.03], [-0.05, -0.13], [0.08, -0.13], [0.15, -0.02], [0.12, 0.1], [0, 0.13], [-0.1, 0.08]]), G = B.lin(c, -0.15, -0.2, 0.12, 0.25, [0, '#ffffff', 0.5, '#efe1ff', 1, '#b79cfa']);
    mass(c, [tongueOf(T), ...F.map(tongueOf), p], '#38157a', 0.034, G); melt(c, T, PALE, 0.4); F.forEach(w => melt(c, w, PALE, 0.6)); B.inside(c, p, () => B.fill(c, B.path([[0.2, -0.12, 1], [0.08, -0.02], [0.08, 0.07], [-0.02, 0.18, 1], [0.3, 0.3, 1]]), '#9a74ec', 0.5)); B.brush(c, [[-0.13, -0.05], [-0.06, -0.115], [0.04, -0.125]], 0.045, '#ffffff', 0.5); };
  const grown = { layers: [
    { box: [-1.6, -1.6, 1.6, 1.6], paint: c => B.glow(c, 0, 0.1, 1.5, '#d9b0ff', 0.28), move: t => ({ a: 0.75 + 0.25 * sin(t * 2.3) }) },
    curlLayer([-0.35, -1.6, 0.6, -0.5], [-0.04, -0.7, -PI / 2 - 0.25, 0.98, 0.32, 0.75, 2.7], PALE, { fade: 0.01 }, { amp: 0.09, k: 2.2, speed: 3.2, root: -0.8 }, soft(1)),
    { box: [-1.1, -1, 1.1, 1.15], bend: { amp: 0.065, k: 3.2, speed: 3.3, root: 0.15, dir: -1 }, move: soft(1), paint: c => bodyPaint(c, B.path([[0, -0.86], [0.46, -0.72], [0.7, -0.26], [0.74, 0.25], [0.86, 0.6], [0.98, 0.78, 1], [0.7, 0.8], [0.52, 0.72], [0.36, 0.98, 1], [0.12, 0.8], [-0.08, 0.76], [-0.3, 1.0, 1], [-0.48, 0.78], [-0.66, 0.76], [-0.95, 0.88, 1], [-0.8, 0.52], [-0.73, 0.2], [-0.7, -0.24], [-0.48, -0.7]]), 1) }, 'face',
    ...[-1, 1].map(s => ({ box: [s * 0.27 - 0.3, 0.2, s * 0.27 + 0.3, 0.75], pivot: [s * 0.27, 0.47], move: t => ({ x: shake(t + s, 2.2), y: hover(t) + sin(t * 2.6 + s) * 0.015, r: s * 0.05 * sin(t * 3.1) }), paint: c => { c.translate(s * 0.27, 0.47); c.scale(s * 0.95, 0.95); c.rotate(-0.35); hand(c, [0, '#ffffff', 0.5, '#eddcff', 1, '#c0a0fa']); } })),
    tear(0.86, -0.55, 0.3) ],
    face: { at: [0, -0.08], box: [-0.75, -0.65, 0.75, 0.6], paint: babyFace(true), move: soft(1.3) } };
  /* ---- the awakened ones ---- */
  const orb = (x, y, r, ph, a, b) => ({ box: [x - 0.3, y - 0.36, x + 0.3, y + 0.3], pivot: [x, y], paint: c => { B.glow(c, x, y, 0.28, '#7fd0ff', 0.6); const p = tongueOf([x, y + r * 1.5, -PI / 2 - (b > 0.09 ? 0.6 : -0.6), r * 5.2, r * 2.5, b > 0.09 ? 1.1 : -1.1, b > 0.09 ? -2.4 : 2.4]), q = B.oval(x, y + r * 1.2, r * 1.15); B.ink(c, q, '#5a4be0', 0.016); B.ink(c, p, '#5a4be0', 0.016); B.fill(c, p, B.lin(c, x, y + r, x, y - r * 2.5, [0, '#ffffff', 0.5, '#b8f2ff', 1, '#b79cff'])); B.fill(c, q, '#f6feff'); }, move: (t, s) => { const u = t * a + ph; return { x: cos(u) * b, y: sin(u * 1.37) * b * 1.1 - s.act * 0.12, r: 0.25 * sin(t * 2.7 + ph), a: 0.7 + 0.3 * sin(t * 3.7 + ph * 2), sx: 0.9 + 0.12 * sin(t * 4.1 + ph) }; } });
  const mistHand = (s, y, X, M) => ({ box: [s * X - 0.6, y - 0.8, s * X + 0.6, y + 0.55], pivot: [s * X, y], move: (t, q) => ({ x: s * (0.025 * sin(t * 1.7 + s) + q.act * 0.06) + shake(t + s * 0.4, 1.2), y: hover(t + s * 0.6) * 1.6 - q.act * 0.22, r: s * (0.1 * sin(t * 2.1 + s) - q.act * 0.25) }), paint: c => { c.translate(s * X, y); c.scale(s, 1); ghostHand(c); } });
  const PH = [[-0.05, -0.86], [0.36, -0.77], [0.66, -0.46], [0.75, -0.04], [0.68, 0.34], [0.5, 0.6], [0.2, 0.7], [-0.15, 0.7], [-0.48, 0.6], [-0.7, 0.36], [-0.78, -0.02], [-0.7, -0.42], [-0.42, -0.76]];
  const lord = f => { const M = f === 3, L = [], up = -PI / 2, NO = { ink: DEEP, dark: '#2e1478', light: '#8f7cf6', rim: '#c4b0ff', foot: 1, belly: 0.08 }, MO = { foot: 1, belly: 0.08 };
    L.push({ box: [-1.9, -2, 1.9, 1.9], paint: c => { B.glow(c, 0, 0, 1.85, '#5a1fc0', M ? 0.6 : 0.3, false); B.glow(c, 0, 0, 1.3, '#b08cff', 0.3); }, move: (t, s) => ({ a: 0.75 + 0.2 * sin(t * 2.1) + s.act * 0.2 }) });
    /* after-images: where it was a moment ago, one frightened eye still looking out */
    if (M) for (const s of [-1, 1]) L.push({ box: [-1.2, -1.5, 1.2, 0.9], pivot: [0, 0.1], paint: c => { const p = B.path(PH.map(([x, y]) => [x * 0.94, y])), G = B.lin(c, 0, -1.2, 0, 0.75, [0, '#f0e4ff', 0.5, '#b9a0ff', 1, '#7fd8ff']); [[s * 0.1, -0.6, -PI / 2 + s * 0.3, 0.8, 0.5, -s * 0.8, s * 2.2], [s * 0.45, 0.0, s > 0 ? 0.2 : PI - 0.2, 0.62, 0.4, s * 0.8, -s * 2.3]].forEach(w => B.fill(c, tongueOf(w), G)); B.fill(c, p, G); B.fill(c, B.oval(s * 0.44, -0.2, 0.15, 0.185), '#6a45c8'); B.fill(c, B.oval(s * 0.45, -0.19, 0.09, 0.12), '#eafdff'); rub(c, 0, 0.85, 0.85, 1); rub(c, -s * 0.5, 0.2, 0.6, 1); }, move: (t, q) => { const u = max(0, sin(t * (s > 0 ? 2.3 : 1.9) + s)); return { x: s * (0.36 + 0.14 * u + q.act * 0.12) - q.go * 0.1, y: -0.06 + 0.04 * sin(t * 3 + s), r: s * 0.1, a: (0.36 + 0.3 * u) * (0.85 + 0.15 * sin(t * 23)) }; } });
    /* back wisps rise, the dark ones first; they lean with one wind, none alike */
    const back = M ? [[-0.42, -0.2, up - 1.05, 1.3, 0.42, 0.95, -2.2, NIGHT, 2.3], [0.36, -0.2, up + 0.42, 1.85, 0.52, -0.5, 2.2, NIGHT, 2.7], [-0.26, -0.42, up - 0.8, 1.22, 0.5, 1.05, -2.3, PALE, 3.1], [0.34, -0.42, up + 0.62, 1.12, 0.46, -0.85, 2.5, PALE, 2.9]] : [[0.3, -0.45, up + 0.55, 0.95, 0.38, -0.8, 2.4, MIDS, 2.8]];
    back.forEach(w => L.push(curlLayer([-1.6, -1.95, 1.6, 0.2], w, w[7], w[7] === NIGHT ? NO : MO, { amp: 0.13, k: 2.8, speed: w[8], root: -0.15 }, soft(0.6))));
    /* the hem streams away and curls */
    const hem = M ? [[[-0.4, 0.3, 2.85, 1.22, 0.4, -0.9, 2.3], 2.2], [[0.4, 0.4, 0.8, 0.98, 0.34, 0.75, -2.7], 2.5]] : [[[-0.4, 0.4, 2.3, 0.85, 0.34, -0.6, 2.2], 2.4], [[0.42, 0.4, 0.85, 0.9, 0.34, 0.6, -2.4], 2.8]];
    hem.forEach(([w, v]) => L.push(curlLayer([-1.6, 0, 1.6, 1.3], w, M ? NIGHT : MIDS, M ? NO : MO, { amp: 0.08, k: 2.6, speed: v, root: 0.3, dir: -1 }, soft(0.6))));
    /* the shell of mist and the night in it */
    const HEM = M ? [[0.12, 0.22, 2.5, 1.36, 0.72, -0.5, 2.2], [0.26, 0.26, 0.72, 1.08, 0.54, 0.5, -2.6], [0.06, 0.48, 1.3, 0.56, 0.32, 0.5, -2.1], [0.48, 0.06, 0.1, 0.62, 0.36, 0.7, -2.5], [-0.5, -0.02, PI - 0.05, 0.64, 0.38, -0.7, 2.6]] : [[0.12, 0.24, 2.4, 1.16, 0.7, -0.45, 2.1], [0.26, 0.28, 0.8, 0.94, 0.52, 0.5, -2.4], [0.06, 0.48, 1.3, 0.54, 0.32, 0.5, -1.9]];
    L.push({ id: 'body', box: [-1.4, -1.1, 1.4, 1.2], bend: { amp: 0.07, k: 3, speed: 2.6, root: 0.2, dir: -1 }, move: soft(1), paint: c => { const p = B.path(PH), G = shellPaint(c), K = M ? '#38157a' : INK;
      mass(c, [p, ...HEM.map(tongueOf)], K, 0.045, G);
      B.inside(c, p, () => { B.fill(c, B.path([[0.34, -1, 1], [0.58, -0.55], [0.55, -0.1], [0.62, 0.2], [0.45, 0.5], [0.5, 1.2, 1], [1.3, 1.2, 1], [1.3, -1, 1]]), '#a27cf0', 0.6); });
      c.save(); c.beginPath(); c.rect(-2, -2, 4, M ? 1.75 : 2.2); c.clip(); B.rim(c, p, '#ffffff', 1, -0.034, -0.04, 1); B.rim(c, p, '#7fe9ff', 1, 0.026, 0.028, 0.9); c.restore();
      HEM.slice().reverse().forEach(w => melt(c, w, [0, '#cdb0fd', 0.4, '#c3a6fd', 0.75, '#a99cff', 1, '#8fe6ff'], 0.5));
      if (M) { /* the night: it runs down in long tears, and the mist licks back over its edge */
        const h = B.path([[-0.2, -0.715, 1], [-0.07, -0.63], [0.05, -0.45, 1], [0.12, -0.6], [0.4, -0.5], [0.59, -0.1], [0.52, 0.2], [0.34, 0.4], [0.24, 0.56], [0.34, 0.8, 1], [0.04, 0.68], [-0.12, 0.47], [-0.42, 0.32], [-0.6, -0.04], [-0.52, -0.42], [-0.27, -0.6]], true, 0.6), cuts = [[-0.4, 0.4, 1.9, 0.34, 0.1, -0.5, 1.3], [-0.24, 0.5, 1.5, 0.22, 0.07, -0.4, 1.2], [0.62, 0.02, 1.9, 0.36, 0.09, -0.4, 1.2]].map(w => ribbon(walk(w[0], w[1], w[2], w[3], w[5], w[6]), w[4], 0.35, 0.05)), A = [h, ...cuts];
        A.forEach(q => B.line(c, q, '#8a63e6', 0.09)); A.forEach(q => B.line(c, q, '#f7f0ff', 0.028)); const D = B.lin(c, 0, -0.7, 0, 0.85, [0, '#12053a', 0.45, '#22105e', 0.72, '#4326a8', 1, '#64b4fa']); A.forEach(q => B.fill(c, q, D)); B.rim(c, h, '#0a0228', 1, -0.05, -0.06, 0.7);
        B.inside(c, h, () => { B.glow(c, 0.0, 0.62, 0.5, '#58b8ff', 0.5); B.brush(c, [[-0.55, 0.16], [-0.25, -0.34], [0.15, -0.4], [0.55, -0.6]], 0.2, '#4a27ac', 0.5, 0.6); B.brush(c, [[-0.4, 0.5], [-0.1, 0.22], [0.25, 0.32], [0.55, 0.1]], 0.12, '#6a48dc', 0.5, 0.45); const g = rng(5); for (let i = 0; i < 11; i++) { const a = g() * T2, q = 0.38 + g() * 0.18, r = i < 3 ? 0.018 : 0.01; B.fill(c, B.oval(cos(a) * q, -0.08 + sin(a) * q * 1.1, r), i % 2 ? '#d8c4ff' : '#bff4ff', 0.95); } }); }
      else { /* the face begins to sink into shadow */ const h = B.path([[-0.57, -0.08], [-0.45, -0.4], [-0.1, -0.52], [0.4, -0.43], [0.57, -0.08], [0.4, 0.26], [0, 0.36], [-0.4, 0.28]]), A = [tongueOf([0.02, 0.2, 1.8, 0.46, 0.34, -0.5, 1.7]), h], D = B.lin(c, 0, -0.5, 0, 0.6, [0, '#3f2292', 0.55, '#6440c4', 1, '#a78cf4']); A.forEach(q => B.line(c, q, '#b594f6', 0.06)); A.forEach(q => B.fill(c, q, D)); B.rim(c, h, '#2a1070', 1, -0.045, -0.05, 0.8); } } });
    if (M) L.push({ add: true, box: [-0.7, -0.2, 0.7, 1], paint: c => B.glow(c, 0.03, 0.42, 0.52, '#4f9cff', 0.7), move: (t, s) => ({ a: 0.35 + 0.3 * sin(t * 2.9) + s.act * 0.4, y: hover(t) }) });
    /* pale wisps in front: they grow out of the brow */
    const front = M ? [[0.04, -0.46, up - 0.5, 1.6, 0.54, 1.15, -2.5, 3.2]] : [[-0.06, -0.48, up - 0.42, 1.36, 0.62, 1.0, -2.3, 3.2]];
    front.forEach(w => L.push({ box: [-1.2, -1.95, 1.2, -0.5], bend: { amp: 0.1, k: 2.8, speed: w[7], root: -0.72 }, move: soft(1), paint: c => { const p = tongueOf(w), K = B.path(PH); B.ink(c, p, M ? '#38157a' : INK, 0.045); c.save(); c.globalCompositeOperation = 'destination-out'; c.fill(K); c.restore(); B.fill(c, p, shellPaint(c)); melt(c, w, PALE, -0.55); c.save(); c.globalCompositeOperation = 'destination-out'; c.translate(0, 0.085); c.fill(K); c.restore(); const e = walk(w[0], w[1], w[2], w[3], w[5], w[6]).pop(); /* flecks that tear off the tip */ for (const [x, y, r] of [[-0.1, 0.1, 0.038], [-0.2, 0.0, 0.024]]) { const q = B.path([[e[0] + x - r, e[1] + y], [e[0] + x, e[1] + y - r * 1.7, 1], [e[0] + x + r, e[1] + y], [e[0] + x, e[1] + y + r]]); B.ink(c, q, INK, 0.018); B.fill(c, q, '#c8f4ff'); } } }));
    L.push('face'); for (const s of [-1, 1]) L.push(mistHand(s, s < 0 ? 0.24 : 0.1, M ? 1.12 : 1.02, M));
    L.push(orb(-1.2, -0.62, 0.075, 0, 1.1, 0.1)); if (M) { L.push(orb(1.22, -0.72, 0.06, 2, 0.9, 0.1)); L.push(orb(0.78, 0.95, 0.045, 4, 1.3, 0.08)); }
    return { layers: L, face: { at: [0, -0.09], box: [-0.85, -0.65, 0.85, 0.6], look: 0.05, paint: glowFace(M), move: soft(1.2) } }; };
  ART.scared = { bg: '#b62a78', pace: 2.2, forms: [baby, grown, lord(2), lord(3)] };
}
