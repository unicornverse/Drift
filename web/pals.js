"use strict";
/* The sixteen beings you can be. Each is one soft body made of one material, softly lit from the upper left, with a tiny face. It grows up through four forms: baby, young, strong, legend. What changes is its build, its posture, its look and how rich its material is. The strong one finds its first piece of equipment, the legend wears a whole outfit made of its own story (GEAR).
   Everything is drawn in units: the circle that danger meets has radius 1, y goes down.
   In a run a being is two stamps: its body (a few frames that go round) and its face (one of a few looks). Lag, breath and hops only bend these stamps. Large pictures and the struck pose are painted live by the very same code. */
const Pal = (() => {
  const { sin, cos, PI, abs, min, max, asin, exp, hypot, floor } = Math, BALL = 0.64, UP = -PI / 2; // BALL: that circle, as a part of the size that is asked for
  /* bg: the colour of its own page. c: its body, d: the deep tone, e: the light one, i: its face, h: its rim where the ground looks like it */
  const SET = {
    dot: { bg: '#f4452a', c: WHITE, d: '#c3cdf6', e: '#ffffff', i: '#15131f', h: WHITE },
    fire: { bg: '#3a1f86', c: '#ff5a1c', d: '#c81e2c', e: '#ffb52e', i: '#5a1020', h: '#ffd9a0' },
    water: { bg: '#f2608c', c: '#2f8dfa', d: '#1a4fd0', e: '#8fdcff', i: '#0b1f5c', h: '#d3f1ff' },
    stone: { bg: '#e0662b', c: '#8e90b4', d: '#5d5c86', e: '#c3c6de', i: '#23203c', h: '#e6e8f5' },
    gilt: { bg: '#0b7a62', c: '#ffbf24', d: '#d97706', e: '#fff3c4', i: '#5a2a05', h: '#fff0b8' },
    ice: { bg: '#2558d8', c: '#bdebff', d: '#5aa8ea', e: '#f2fdff', i: '#12305f', h: WHITE },
    slime: { bg: '#6d35c4', c: '#4fd45a', d: '#149a5c', e: '#c8ff8a', i: '#0b3f35', h: '#e4ffc0' },
    wood: { bg: '#f2ae2e', c: '#a9683c', d: '#6a3a2c', e: '#ffe0ac', i: '#32141c', h: '#ffe0ac' },
    happy: { bg: '#1788cc', c: '#ff9a5e', d: '#ec4a68', e: '#ffdf80', i: '#6a1638', h: '#ffeeb8' },
    iron: { bg: '#d63550', c: '#66789a', d: '#39466b', e: '#d6e4f8', i: '#121833', h: '#dbe8fb' },
    angry: { bg: '#0d6470', c: '#e02a3a', d: '#a01045', e: '#ffb347', i: '#4a0628', h: '#ffc2b0' },
    steam: { bg: '#4f7df0', c: '#f0f0fb', d: '#b9bbe4', e: WHITE, i: '#3a3a68', h: WHITE },
    sad: { bg: '#ff9466', c: '#6470ea', d: '#3f31a8', e: '#b9c8ff', i: '#1a124f', h: '#dfe6ff' },
    scared: { bg: '#b82a78', c: '#e2c8ff', d: '#a878ea', e: '#fbf2ff', i: '#3a1a66', h: WHITE },
    mercury: { bg: '#7c2350', c: '#c3d0e4', d: '#5b6a94', e: '#ffffff', i: '#1c2144', h: WHITE },
    diamond: { bg: '#2b2f6e', c: '#bfe8ff', d: '#7f8cff', e: '#ffffff', i: '#1c2470', h: WHITE },
  };
  const MOVE = { dot: [0.12, 0.05], fire: [0.09, 0.3], water: [0.13, 0.2], stone: [0, 0], gilt: [0.04, 0.05], ice: [0, 0], slime: [0.17, 0.24], wood: [0, 0], happy: [0.13, 0.08], iron: [0, 0], angry: [0.08, 0.12], steam: [0.14, 0.16], sad: [0.12, 0.2], scared: [0.1, 0.26], mercury: [0.15, 0.1], diamond: [0, 0] }; // how far it stretches along its way, how far its top is left behind
  const BEAT = { dot: [1, 1], fire: [8, 11], water: [8, 5], stone: [1, 1], gilt: [8, 3], ice: [1, 1], slime: [8, 4], wood: [1, 1], happy: [6, 4], iron: [1, 1], angry: [6, 7], steam: [8, 3], sad: [8, 3], scared: [8, 11], mercury: [8, 4], diamond: [1, 1] }; // how many frames its body has, how many of them a second
  /* On the pages: how big and how far down, for each form. Every one stands on the same floor, and grows up from it. */
  const FIT = { dot: [[0.86, 0.37], [0.94, 0.22], [0.96, 0.2], [0.92, 0.09]], fire: [[0.84, 0.32], [0.8, 0.34], [0.72, 0.44], [0.7, 0.35]], water: [[0.84, 0.32], [0.88, 0.28], [0.84, 0.33], [0.82, 0.22]], stone: [[0.86, 0.39], [0.9, 0.26], [0.84, 0.29], [0.86, 0.27]], gilt: [[0.88, 0.33], [0.9, 0.25], [0.86, 0.28], [0.81, 0.24]], ice: [[0.86, 0.33], [0.9, 0.26], [0.87, 0.25], [0.77, 0.35]], slime: [[0.86, 0.32], [0.88, 0.26], [0.86, 0.25], [0.81, 0.25]], wood: [[0.86, 0.27], [0.88, 0.19], [0.82, 0.26], [0.74, 0.34]], happy: [[0.88, 0.32], [0.9, 0.25], [0.88, 0.24], [0.81, 0.28]], iron: [[0.88, 0.3], [0.88, 0.28], [0.86, 0.3], [0.78, 0.35]], angry: [[0.92, 0.22], [0.92, 0.2], [0.88, 0.23], [0.86, 0.16]], steam: [[0.94, 0.27], [0.94, 0.24], [0.9, 0.25], [0.85, 0.25]], sad: [[0.86, 0.12], [0.84, 0.02], [0.75, 0.11], [0.64, 0.18]], scared: [[0.88, 0.02], [0.86, 0.04], [0.78, 0.17], [0.75, 0.21]], mercury: [[0.88, 0.22], [0.9, 0.2], [0.88, 0.24], [0.84, 0.17]], diamond: [[0.92, 0.17], [0.88, 0.09], [0.84, -0.11], [0.77, -0.12]] };

  const lum = c => { const [r, g, b] = rgb(c); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; }, far = (a, b) => { const p = rgb(a), q = rgb(b); return hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }, al = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
  /** The colour of the bits that fly off k: its own, unless danger or the ground looks like it. */
  const on = (k, ground, bad = INK, body = WHITE) => { if (k === 'dot') return body; const c = SET[k].c; return far(c, bad) > 110 && far(c, ground) > 60 ? c : body; };
  /* A thin light rim, only where the body would be lost. Asked for every frame, so it is remembered. */
  const EDGE = { fire: ['#ff6a22', '#f4452a', '#e8362a', '#d42a3a'], stone: ['#8e90b4', '#8587ae', '#77759f', '#6a6796'], water: ['#2f8dfa', '#2a80f5', '#2470ee', '#1f5fe0'], gilt: ['#ffbf24', '#f9b01c', '#f2a013', '#e8930f'], dot: [WHITE, WHITE, WHITE, WHITE] };
  const rims = {}; function rimOf(k, form, body, ground, bad) { const id = k + form + body + ground + bad; if (id in rims) return rims[id]; const c = k === 'dot' ? body : EDGE[k] ? EDGE[k][form] : SET[k].c; return rims[id] = far(c, ground) < (k === 'dot' ? 70 : 92) || (k !== 'dot' && far(c, bad) < 92) ? (lum(ground) > 0.72 ? (k === 'dot' ? INK : SET[k].i) : SET[k].h) : ''; }

  // ---------- soft shapes and soft light ----------
  let Q = null; // what is being drawn now
  /** A closed soft line through points [x, y, s]. s: 0 round, 1 a corner. */
  function curve(P, X_ = X) { if (Q.lump) P = P.map(([x, y, s]) => { const [m, k] = Q.lump, h = (y - m) / 0.55, q = k * exp(-h * h); return [x * (1 + q), y, s]; }); if (Q.fat) P = P.map(([x, y, s]) => { const h = (y - 0.35) / 0.75, k = Q.fat * exp(-h * h); return [x * (1 + 0.2 * k), y + (y > 0.35 ? 0.05 : -0.06) * k, s]; }); const n = P.length, H = []; for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], p = P[i], b = P[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, k = 0.37 * (1 - (p[2] || 0)), u = hypot(p[0] - a[0], p[1] - a[1]) * k / l, v = hypot(b[0] - p[0], b[1] - p[1]) * k / l; H.push([p[0] - dx * u, p[1] - dy * u, p[0] + dx * v, p[1] + dy * v]); }
    X_.moveTo(P[0][0], P[0][1]); for (let i = 0; i < n; i++) { const j = (i + 1) % n; X_.bezierCurveTo(H[i][2], H[i][3], H[j][0], H[j][1], P[j][0], P[j][1]); } X_.closePath(); }
  const circ = (x, y, r) => { X.moveTo(x + r, y); X.arc(x, y, max(0, r), 0, TAU); }, oval = (x, y, a, b, q = 0) => { X.moveTo(x + a * cos(q), y + a * sin(q)); X.ellipse(x, y, a, b, q, 0, TAU); };
  /** An egg: w wide, h high, nar: how much narrower the top is, y its middle, sq: how flat it sits. */
  const egg = (w, h, nar, y = 0, sq = 0, lean = 0) => { const P = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, s = sin(a), c = cos(a); P.push([c * w * (1 + nar * s) - lean * s, y + s * h * (s > 0 ? 1 - sq * abs(s) : 1)]); } return P; };
  const down = (y0, y1, ...S) => { const g = X.createLinearGradient(-0.25, y0, 0.25, y1); for (let i = 0; i < S.length; i += 2) g.addColorStop(S[i], S[i + 1]); return g; }, glow = (x, y, r, ...S) => { const g = X.createRadialGradient(x, y, 0, x, y, r); for (let i = 0; i < S.length; i += 2) g.addColorStop(S[i], S[i + 1]); return g; };
  const fill = (c, f) => { X.beginPath(); f(); X.fillStyle = c; X.fill(); }, pool = (x, y, r, c, a = 1, sx = 1, sy = 1) => { X.save(); X.translate(x, y); X.scale(sx, sy); X.fillStyle = glow(0, 0, r, 0, al(c, a), 0.45, al(c, a * 0.55), 1, al(c, 0)); X.fillRect(-r, -r, r * 2, r * 2); X.restore(); }; // pool: soft light or shade
  /** Soft light or shade along the edge that turns away from dx, dy: everything outside the same outline, moved step by step. Only inside a clip. */
  const skirt = (P, c, a, dx, dy, n = 9) => { if (Q.fine) n = Math.round(n * Q.fine); const O = new Path2D(); O.rect(-60, -60, 120, 120); curve(P, O); X.fillStyle = al(c, 1 - Math.pow(1 - a, 1.7 / n)); const x = dx / n, y = dy / n; for (let i = 1; i <= n; i++) { X.translate(x, y); X.fill(O, 'evenodd'); } X.translate(-dx, -dy); };
  const KEPT = new Map(), STILL = new Set(); let sheet = null, sheetX = null; // KEPT: the light inside bodies that never change (STILL)
  /** One body: its outline P, its colour, and what is painted inside. */
  function flesh(P, c, g) { X.beginPath(); curve(P); if (Q.pick) { let a = 9, b = -9; for (const [x] of P) { a = min(a, x); b = max(b, x); } if (b - a > Q.pick) { Q.pick = b - a; Q.P = P; } } if (Q.rim && (!Q.sh || Q.halo)) { X.lineJoin = 'round'; X.strokeStyle = Q.rim; X.lineWidth = Q.rw * 2; X.stroke(); } X.fillStyle = Q.sh || c; X.fill(); if (Q.sh || !g) return;
    /* Large and live: the soft light inside is painted on a small sheet and laid into the sharp outline. It is soft anyway, and that is ten times less to paint. */
    if (Q.live) { let x0 = 9, y0 = 9, x1 = -9, y1 = -9; for (const [x, y] of P) { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); } x0 -= 0.12; y0 -= 0.12; const w = x1 + 0.12 - x0, h = y1 + 0.12 - y0; if (w * Q.live > 90) { const keep_ = STILL.has(P) && !(Q.k === 'dot' && Q.body !== WHITE), lay = (S, res) => { X.save(); X.beginPath(); curve(P); X.clip(); X.drawImage(S, 0, 0, w * res, h * res, x0, y0, w, h); X.restore(); }; let K = keep_ && KEPT.get(P); if (K && K.live >= Q.live * 0.8) return lay(K.c, K.res);
      if (!sheet) { sheet = document.createElement('canvas'); sheet.width = 360; sheet.height = 360; sheetX = sheet.getContext('2d'); } const res = min(Q.live, keep_ ? 110 : 64, 358 / max(w, h)), old = X; X = sheetX; X.setTransform(res, 0, 0, res, -x0 * res, -y0 * res); X.fillStyle = c; X.fillRect(x0, y0, w, h); try { g(); } finally { X = old; } if (keep_) { const c2 = document.createElement('canvas'); c2.width = c2.height = 360; c2.getContext('2d').drawImage(sheet, 0, 0); KEPT.set(P, { c: c2, res, live: Q.live }); } lay(sheet, res); return; } }
    X.save(); X.beginPath(); curve(P); X.clip(); g(); X.restore(); }
  const shine = (x, y, a, b, q, o = 0.95) => { X.fillStyle = `rgba(255,255,255,${o})`; X.beginPath(); oval(x, y, a, b, q); X.fill(); }; // the one crisp light

  // ---------- faces ----------
  /** A disc that its lid cuts off. d: how far above the middle the lid lies, lean: how it slants. */
  const lid = (x, y, r, d, lean) => { if (d >= r) return circ(x, y, r); if (d <= -r * 0.86) d = -r * 0.86; const h = asin(d / r); X.moveTo(x + r * cos(lean - h), y + r * sin(lean - h)); X.arc(x, y, r, lean - h, lean + PI + h); X.closePath(); };
  const line = (w, f) => { X.lineWidth = w; X.lineCap = X.lineJoin = 'round'; X.beginPath(); f(); X.stroke(); }, arc = (x, y, w, h) => { X.moveTo(x - w, y); X.quadraticCurveTo(x, y + h * 2, x + w, y); };
  /* Where the face sits, x, y; half the way between the eyes; how big an eye is; how open it is when all is quiet. As it grows up the face climbs, the eyes come closer and calmer. */
  const FACE = {
    dot: [[0.02, 0.22, 0.38, 0.21, 0.46], [0.02, 0.1, 0.34, 0.215, 0.52], [0.03, -0.08, 0.31, 0.21, 0.53], [0.02, -0.06, 0.3, 0.21, 0.52]],
    fire: [[0, 0.32, 0.36, 0.155, 1], [0, 0.28, 0.31, 0.15, 0.86], [0, 0.22, 0.29, 0.16, 0.76], [0, 0.17, 0.29, 0.175, 0.78]],
    water: [[0, 0.24, 0.36, 0.23, 1], [0, 0.2, 0.33, 0.235, 0.9], [0, 0.18, 0.3, 0.225, 0.8], [-0.04, 0.2, 0.29, 0.215, 0.7]],
    stone: [[0, 0.12, 0.36, 0.2, 0.62], [0, 0.14, 0.33, 0.2, 0.6], [0, 0.22, 0.31, 0.195, 0.58], [-0.04, 0.16, 0.29, 0.18, 0.56]],
    gilt: [[0, 0.18, 0.35, 0.18, 0.5], [0, 0.14, 0.33, 0.185, 0.48], [-0.06, 0.02, 0.32, 0.195, 0.47], [-0.12, -0.06, 0.33, 0.21, 0.46]],
    ice: [[-0.06, 0.36, 0.34, 0.16, 0.62], [-0.08, 0.24, 0.32, 0.165, 0.58], [-0.06, 0.04, 0.32, 0.18, 0.54], [-0.04, -0.16, 0.33, 0.2, 0.52]],
    slime: [[0, 0.2, 0.34, 0.21, 1], [0, 0.0, 0.33, 0.23, 1], [0, -0.16, 0.32, 0.235, 1], [0, -0.4, 0.31, 0.24, 1]],
    wood: [[0, 0.3, 0.34, 0.155, 0.6], [0, 0.18, 0.33, 0.16, 0.55], [0, 0.14, 0.34, 0.185, 0.52], [0, 0.08, 0.36, 0.205, 0.5]],
    happy: [[0, 0.2, 0.36, 0.17, 1], [0, 0.14, 0.35, 0.18, 1], [0, 0.04, 0.35, 0.19, 1], [0, 0.0, 0.36, 0.2, 1]],
    iron: [[0.04, 0.26, 0.33, 0.175, 0.58], [0.05, 0.14, 0.33, 0.19, 0.54], [0.06, 0.1, 0.33, 0.195, 0.5], [0.07, 0.02, 0.34, 0.21, 0.48]],
    angry: [[0, 0.16, 0.34, 0.19, 0.7], [0, 0.14, 0.32, 0.195, 0.66], [0, 0.12, 0.3, 0.2, 0.64], [0, 0.12, 0.29, 0.2, 0.62]],
    steam: [[0, 0.28, 0.34, 0.165, 0.5], [0, 0.2, 0.34, 0.175, 0.5], [0, 0.18, 0.34, 0.185, 0.5], [0, 0.14, 0.35, 0.2, 0.5]],
    sad: [[-0.02, 0.18, 0.35, 0.22, 0.76], [-0.02, 0.12, 0.34, 0.235, 0.72], [-0.02, 0.1, 0.34, 0.25, 0.68], [-0.02, 0.08, 0.35, 0.265, 0.66]],
    scared: [[0, -0.12, 0.35, 0.265, 1], [0, -0.4, 0.35, 0.285, 1], [0, -0.74, 0.35, 0.31, 1], [0, -1.12, 0.36, 0.335, 1]],
    mercury: [[0, 0.04, 0.34, 0.17, 0.52], [-0.12, -0.1, 0.32, 0.175, 0.5], [-0.16, -0.14, 0.32, 0.18, 0.48], [-0.08, -0.2, 0.32, 0.19, 0.46]],
    diamond: [[0, 0.02, 0.33, 0.17, 0.52], [0, 0.02, 0.32, 0.175, 0.48], [0, 0.0, 0.32, 0.185, 0.46], [0, 0.0, 0.34, 0.2, 0.46]],
  };
  /* The others: how the lids slant, what the mouth does. eye: 'lid' dark, 'ball' white, 'shut' asleep, 'glad' laughing. */
  const MIEN = { ice: ['lid', -0.05, 'flat'], slime: ['ball', 0, 'silly'], wood: ['lid', -0.14, 'soft'], happy: ['glad', 0, 'grin'], iron: ['lid', 0, 'line'], angry: ['ball', 0.5, 'grr'], steam: ['shut', 0, 'soft'], sad: ['ball', -0.36, 'low'], scared: ['ball', 0, 'shake'], mercury: ['lid', 0.24, 'sly'], diamond: ['lid', 0.1, 'sly'] };
  function mien(k, form, look, gx, gy, c, s, g, op) {
    let [eye, lean, mouth] = MIEN[k]; if (look === 'fierce') lean = 0.46; if (look === 'tired') lean = min(lean, -0.24); X.fillStyle = X.strokeStyle = c; const glad = look === 'happy' || (eye === 'glad' && look !== 'fierce' && look !== 'scared' && look !== 'tired' && look !== 'eager'), shut = look === 'blink' || (eye === 'shut' && (look === 'calm' || look === 'blink'));
    if (glad || shut) line(s * 0.44, () => { const h = glad ? -0.8 : 0.34, y = glad ? s * 0.3 : 0; const w = min(s, g * 0.74); arc(-g, y, w, h * w); arc(g, y, w, h * w); });
    else if (eye === 'ball') { const tiny = k === 'scared' || look === 'scared'; for (const e of [-1, 1]) { const q = s * (k === 'slime' && e > 0 ? 0.76 : 1), y = k === 'slime' && e > 0 ? -0.05 : 0, d = q * (op * 2 - 1), p = q * (tiny ? 0.36 : 0.56), u = gx * (q - p) * 0.75 + (k === 'slime' ? -e * q * 0.16 : 0), v = gy * (q - p) * 0.6 + q * (k === 'sad' ? 0.2 : 0.06), l = -e * lean; fill(WHITE, () => lid(e * g, y, q, d, l)); fill(c, () => lid(e * g + u, y + v, p, d + v * cos(l) - u * sin(l), l)); if (!tiny && op > 0.6) fill(WHITE, () => circ(e * g + u - p * 0.3, y + v - p * 0.32, p * 0.28)); }
      if (k === 'angry' && !Q.sh) { X.fillStyle = '#5a0830'; for (const e of [-1, 1]) { X.save(); X.translate(e * g * 1.02, -s * 0.86); X.rotate(e * -0.42); const h = 0.075 + form * 0.012; X.beginPath(); curve([[-s * 1.3, h * 0.5], [-s * 1.0, -h], [0, -h * 1.2], [s * 1.0, -h], [s * 1.3, h * 0.5], [0, h * 0.8]]); X.fill(); X.restore(); } X.fillStyle = c; }
      if (k === 'sad' && !Q.sh && look !== 'fierce') { const x = -g - s * 0.5, y = s * 1.5; fill('#c9f0ff', () => { X.moveTo(x, y - 0.15); X.quadraticCurveTo(x + 0.13, y + 0.06, x, y + 0.1); X.quadraticCurveTo(x - 0.13, y + 0.06, x, y - 0.15); }); X.fillStyle = c; } }
    else { const d = s * (op * 2 - 1), w = look === 'wink'; if (look === 'eager') lean *= 0.4; fill(c, () => { lid(-g, 0, s, d, lean); if (!w) lid(g, 0, s, d, -lean); }); glim(-g, 0, s, op, gx, gy); if (w) winked(g, s); else glim(g, 0, s, op, gx, gy); }
    if (Q.eyes) return;
    if (look === 'scared' && mouth !== 'shake') { fill(c, () => oval(0, s * 1.75 + 0.05, 0.065, 0.085)); return; } if (look === 'tired') mouth = 'low'; if ((look === 'happy' || look === 'eager') && mouth !== 'silly') mouth = 'grin';
    X.fillStyle = X.strokeStyle = c; const y = s * 1.75; line(0.06, () => {
      if (mouth === 'silly') return; if (mouth === 'soft') arc(0, y - 0.02, 0.085, 0.035); else if (mouth === 'flat') { X.moveTo(-0.08, y); X.lineTo(0.08, y - 0.01); } else if (mouth === 'line') { X.moveTo(-0.13, y + 0.03); X.lineTo(0.13, y + 0.03); } else if (mouth === 'grin') arc(0, y - 0.04, 0.17, 0.085); else if (mouth === 'grr') arc(0, y + 0.07, 0.12, -0.045); else if (mouth === 'low') arc(0.02, y - 0.01, 0.085, -0.04);
      else if (mouth === 'shake') { X.moveTo(-0.12, y - 0.02); X.quadraticCurveTo(-0.08, y - 0.08, -0.04, y - 0.02); X.quadraticCurveTo(0, y + 0.04, 0.04, y - 0.02); X.quadraticCurveTo(0.08, y - 0.08, 0.12, y - 0.02); } else { X.moveTo(-0.1, y); X.quadraticCurveTo(0.06, y + 0.07, 0.15, y - 0.06); } });
    if (mouth === 'silly') {  line(0.06, () => { X.moveTo(-0.22, y - 0.03); X.quadraticCurveTo(0.06, y + 0.16, 0.25, y - 0.14); }); }
    if ((k === 'diamond' || k === 'mercury') && form && (look === 'calm' || look === 'blink')) line(0.05, () => arc(g + 0.02, -s * 1.4, s * 0.8, -0.028));
  }
  const LOOKS = ['calm', 'blink', 'wide', 'fierce', 'happy', 'scared', 'tired', 'eager', 'wink'];
  /** The small light in a dark eye: it moves with the look, and sits under the lid. */
  const glim = (x, y, s, op, gx, gy) => { if (Q.sh || op < 0.4) return; const wide = op > 0.72; fill('rgba(255,255,255,0.92)', () => circ(x - s * 0.26 + gx * s * 0.3, y + (wide ? -s * 0.24 : s * 0.3) + gy * s * 0.12, s * (wide ? 0.3 : 0.19))); };
  const winked = (x, s) => line(s * 0.42, () => arc(x, s * 0.2, s * 0.95, -0.6 * s)); // one eye shut, on purpose
  /** The face, its middle at 0, 0. look: calm, blink, wide, fierce, happy or scared. gx, gy: where the pupils go. */
  function face_(k, form, look, gx = 0, gy = 0) {
    const [, , g, s0, open] = FACE[k][form], c = Q.sh ? Q.sh : k === 'dot' && Q.body !== WHITE ? (lum(Q.body) < 0.5 ? WHITE : INK) : SET[k].i, balls = 'water stone slime angry sad scared'.includes(k), s = s0 * (look === 'wide' ? 1.08 : look === 'eager' ? 1.12 : look === 'scared' ? 1.16 : 1), op = look === 'calm' || look === 'wink' ? max(0.08, open * (1 - (Q.lid || 0))) : look === 'eager' ? min(1, open + 0.4) : look === 'wide' ? min(1, open + 0.28) : look === 'fierce' ? 0.6 : look === 'scared' ? 1 : look === 'tired' ? 0.34 : 0.1;
    if (MIEN[k]) return mien(k, form, look, gx, gy, c, s, g, op);
    const lean = look === 'fierce' ? 0.46 : look === 'scared' ? -0.2 : look === 'tired' ? -0.24 : k === 'stone' ? 0.3 : k === 'water' ? -0.16 : k === 'fire' ? [0, 0.08, 0.14, 0.12][form] : k === 'gilt' ? 0.02 : 0; X.fillStyle = X.strokeStyle = c;
    if (look === 'blink' || look === 'happy') line(s * 0.42, () => { const h = look === 'happy' ? -0.75 : 0.3; arc(-g, s * (look === 'happy' ? 0.3 : 0), s * 0.95, h * s); arc(g, s * (look === 'happy' ? 0.3 : 0), s * 0.95, h * s); });
    else if (balls) { const d = s * (op * 2 - 1), p = s * (look === 'scared' ? 0.36 : 0.56), u = gx * (s - p) * 0.75, v = gy * (s - p) * 0.6 + s * 0.06; fill(WHITE, () => { lid(-g, 0, s, d, lean); lid(g, 0, s, d, -lean); }); fill(c, () => { lid(-g + u, v, p, d + v * cos(lean) - u * sin(lean), lean); lid(g + u, v, p, d + v * cos(lean) + u * sin(lean), -lean); }); if (look !== 'scared' && op > 0.65) fill(WHITE, () => { circ(-g + u - p * 0.3, v - p * 0.32, p * 0.27); circ(g + u - p * 0.3, v - p * 0.32, p * 0.27); }); }
    else if (k === 'fire') { X.save(); X.scale(1, 1.22); const d = s * (op * 2 - 1); fill(c, () => { lid(-g, 0, s, d, lean); lid(g, 0, s, d, -lean); }); X.restore(); if (op > 0.5) fill('#fff6d8', () => { circ(-g - s * 0.25 + gx * 0.03, -s * 0.18, s * 0.27); circ(g - s * 0.25 + gx * 0.03, -s * 0.18, s * 0.27); }); }
    else { const d = s * (op * 2 - 1); fill(c, () => { lid(-g, 0, s, d, lean); if (look !== 'wink') lid(g, 0, s, k === 'gilt' && look === 'calm' ? d + s * 0.16 : d, -lean); }); if (k !== 'dot' || Q.body === WHITE) { glim(-g, 0, s, op, gx, gy); if (look !== 'wink') glim(g, 0, s, op, gx, gy); } if (look === 'wink') winked(g, s); }
    X.fillStyle = X.strokeStyle = c; if (Q.eyes && k !== 'stone') return;
    if (k === 'fire') { const y = s * 1.75; if (look === 'fierce' || look === 'happy' || look === 'eager') fill(c, () => { X.moveTo(-0.17, y); X.quadraticCurveTo(0, y + 0.05, 0.19, y - 0.03); X.quadraticCurveTo(0.16, y + 0.23, 0.01, y + 0.23); X.quadraticCurveTo(-0.14, y + 0.22, -0.17, y); }); else if (look === 'scared') fill(c, () => oval(0, y + 0.06, 0.07, 0.09)); else line(0.062, () => { X.moveTo(-0.1, y + 0.02); X.quadraticCurveTo(0.04, y + 0.12, 0.15, y - 0.04); }); }
    if (k === 'water') { const y = s * 1.45; if (look === 'happy' || look === 'eager') fill(c, () => { X.moveTo(-0.12, y - 0.02); X.quadraticCurveTo(0, y + 0.02, 0.12, y - 0.02); X.quadraticCurveTo(0.1, y + 0.16, 0, y + 0.16); X.quadraticCurveTo(-0.1, y + 0.16, -0.12, y - 0.02); }); else if (look === 'scared') fill(c, () => oval(0, y + 0.08, 0.07, 0.09)); else line(0.055, () => { if (look === 'fierce') { X.moveTo(-0.08, y + 0.05); X.lineTo(0.08, y + 0.05); } else arc(0, y + 0.01, 0.075, 0.035); }); }
    if (k === 'stone') { if (form && look !== 'happy' && look !== 'blink') { const h = form > 2 ? 0.1 : 0.055, z = look === 'fierce' ? 0.06 : look === 'scared' ? -0.16 : look === 'wide' ? -0.06 : 0; X.fillStyle = Q.sh || (form > 2 ? '#f4f6ff' : form > 1 ? '#3f9a5a' : '#55527c'); for (const e of [-1, 1]) { X.save(); X.translate(e * g, -s * 0.92 + z); X.rotate(e * -(lean * 0.85)); X.beginPath(); curve([[-s * 1.25, h * 0.5], [-s * 1.0, -h * 0.8], [0, -h * 1.15], [s * 1.0, -h * 0.8], [s * 1.25, h * 0.5], [0, h * 0.7]]); X.fill(); X.restore(); } X.fillStyle = c; } if (Q.eyes) return; const y = s * 1.75; line(0.065, () => { if (look === 'happy' || look === 'eager') arc(0, y, 0.12, 0.05); else if (look === 'scared') { X.moveTo(-0.13, y); X.quadraticCurveTo(-0.06, y - 0.07, 0, y); X.quadraticCurveTo(0.06, y + 0.07, 0.13, y); } else arc(0, y + 0.03, 0.115, -0.04); }); }
    if (k === 'gilt') { const y = s * 1.7; line(0.06, () => { if (look === 'scared') arc(0, y + 0.05, 0.1, -0.05); else { X.moveTo(-0.11, y + 0.02); X.quadraticCurveTo(0.07, y + 0.1, 0.16, y - 0.05); } if (look === 'calm' || look === 'blink') arc(g + 0.02, -s * 1.35, s * 0.8, -0.03); }); }
  }

  // ---------- what each is made of ----------
  const TONE = { // from top to foot
    fire: [[0, '#ff4a22', 0.5, '#ff6a22', 1, '#ff9a2a'], [0, '#f0322a', 0.45, '#ff5a1e', 1, '#ff962a'], [0, '#d9234a', 0.45, '#f5461f', 1, '#ff8f24'], [0, '#c01a78', 0.3, '#de2450', 0.6, '#f54a20', 1, '#ff8a1f']],
    water: [[0, '#8fe0ff', 0.45, '#4aa8ff', 1, '#2f86f6'], [0, '#7ed6ff', 0.45, '#3b99fd', 1, '#2470ee'], [0, '#6fd0ff', 0.45, '#2f8bfb', 1, '#1f5fe4'], [0, '#7fe3ff', 0.32, '#2f9bfb', 0.66, '#2468ea', 1, '#2a3fc4']],
    stone: [[0, '#c6c9e2', 0.55, '#9496bb', 1, '#7573a0'], [0, '#bec1de', 0.55, '#8b8db5', 1, '#67658f'], [0, '#b0b3d6', 0.55, '#7f80ab', 1, '#5b5886'], [0, '#a9adda', 0.45, '#7a7bb0', 0.8, '#5f5c93', 1, '#4f4a80']],
  };
  const COAT = {
    dot(P, form) {
      const C = Q.body, own = C === WHITE; flesh(P, C, () => {
        if (!own) return skirt(P, mix(C, lum(C) < 0.5 ? WHITE : INK, 0.2), 0.8, -0.3, -0.38);
        if (form < 2) { pool(0.35, 0.95, 1.25, '#a9b6f0', form ? 0.75 : 0.6, 1.2, 0.8); if (form) pool(-0.75, 0.7, 0.9, '#ffbfe0', 0.6); skirt(P, '#8f9ee8', 0.5, -0.25, -0.32); }
        else if (form === 2) { X.fillStyle = down(-1.2, 1.2, 0, WHITE, 0.45, '#f6f2ff', 0.75, '#ddd6ff', 1, '#b9ccff'); X.fillRect(-3, -3, 6, 6); pool(-0.95, 0.55, 1.5, '#ffb0d8', 0.75); pool(1.0, 0.7, 1.3, '#8fb8ff', 0.6); skirt(P, '#8a8ff0', 0.5, -0.25, -0.32); }
        else { X.fillStyle = down(-1.25, 1.25, 0, '#ffe9dc', 0.28, '#ffc6e4', 0.6, '#c4b0ff', 1, '#6fb0ff'); X.fillRect(-3, -3, 6, 6); pool(1.05, -0.35, 1.2, '#ff8cc8', 0.8); pool(-1.0, 0.8, 1.3, '#5cc8ff', 0.85); skirt(P, '#6f5cf0', 0.55, -0.2, -0.26); pool(-0.1, -0.1, 1.12, WHITE, 1); pool(-0.1, -0.1, 0.8, WHITE, 0.85); }
        skirt(P, WHITE, 0.75, 0.1, 0.13, 6);
      });
    },
    fire(P, form, top) { flesh(P, down(top, 1.05, ...TONE.fire[form]), () => { skirt(P, form > 2 ? '#8a1064' : '#c01830', 0.55, -0.22, -0.29); skirt(P, '#ffc070', 0.5, 0.08, 0.11, 6); }); },
    water(P, form, top) { flesh(P, down(top, 1.05, ...TONE.water[form]), () => { skirt(P, '#1a3fc0', 0.54, -0.26, -0.34); pool(0.35, 0.8, 0.9, '#7fe0ff', 0.5, 1.1, 0.6); if (form > 1) pool(-0.5, 0.95, 0.9, '#8f7bff', 0.55, 1.2, 0.6); skirt(P, '#d8f6ff', 0.75, 0.09, 0.12, 6); }); },
    stone(P, form, F) {
      flesh(P, down(-1.1, 1.05, ...TONE.stone[form]), () => {
        F.forEach((L, i) => fill(i ? 'rgba(58,52,104,0.2)' : 'rgba(255,255,255,0.15)', () => { for (let j = 0; j < L.length; j += 2) X.lineTo(L[j], L[j + 1]); })); // its planes
        skirt(P, '#3f3a6c', 0.54, -0.26, -0.34); pool(0.5, 1.1, 0.9, '#c99adf', 0.4, 1.4, 0.5); skirt(P, WHITE, 0.5, 0.1, 0.13, 6); if (form === 3) pool(0, 1.25, 1.1, '#54b87a', 0.95, 1.7, 0.55);
        fill('rgba(60,55,105,0.22)', () => { [[0.78, 0.34, 0.09], [0.6, 0.56, 0.055], [-0.84, 0.5, 0.07]].forEach(([x, y, r]) => oval(x, y, r, r * 0.8)); });
      });
    },

  };

  const PEARL = [egg(1.13, 0.93, 0.06, 0.08, 0.1), egg(1.05, 1.03, 0.03, 0, 0.03), egg(1.12, 1.13, 0.05, -0.05, 0.03, 0.04), egg(1.2, 1.2, 0.02, 0, 0, 0.03)]; // a drop of milk, a ball, an egg, the great pearl
  const ROCK = [
    [[0.1, 0.9], [-0.66, 0.84], [-1.1, 0.36], [-1.0, -0.28], [-0.48, -0.74], [0.26, -0.86], [0.88, -0.5], [1.14, 0.1], [0.84, 0.72]],
    [[0.05, 1.0], [-0.72, 0.96], [-1.12, 0.5], [-1.12, -0.26], [-0.74, -0.88], [-0.02, -1.08], [0.7, -0.9], [1.12, -0.34], [1.16, 0.4], [0.8, 0.94]],
    [[0.05, 1.06], [-0.8, 1.02], [-1.24, 0.56], [-1.2, -0.24], [-0.86, -0.86], [-0.06, -1.16], [0.78, -0.94], [1.2, -0.3], [1.26, 0.46], [0.86, 1.0]],
    [[0, 1.08], [-0.98, 1.06], [-1.44, 0.72], [-1.27, 0.06], [-0.94, -0.62], [-0.56, -1.36], [-0.1, -1.76], [0.32, -1.46], [0.6, -0.92], [0.86, -0.78], [1.16, -0.48], [1.32, 0.1], [1.46, 0.72], [1.0, 1.06]],
    [[0, 1.08], [-0.9, 1.06], [-1.36, 0.72], [-1.24, 0.06], [-0.96, -0.52], [-0.5, -0.96], [0.1, -1.08], [0.66, -0.9], [1.08, -0.46], [1.28, 0.1], [1.4, 0.72], [0.94, 1.06]], // the mountain without its top, for when it is struck
  ];
  const MOSS = [
    [[-0.86, -0.5], [-0.98, -0.78], [-0.78, -1.02], [-0.44, -1.18], [-0.02, -1.24], [0.34, -1.14], [0.5, -0.94], [0.36, -0.76], [0.14, -0.84], [-0.04, -0.6], [-0.26, -0.56], [-0.4, -0.72], [-0.58, -0.44], [-0.76, -0.36]],
    [[-1.14, -0.3], [-1.26, -0.62], [-0.98, -1.02], [-0.5, -1.28], [0, -1.34], [0.56, -1.24], [1.02, -0.92], [1.28, -0.5], [1.2, -0.2], [1.0, -0.26], [0.84, -0.5], [0.62, -0.44], [0.44, -0.2], [0.2, -0.24], [0.04, -0.5], [-0.2, -0.52], [-0.38, -0.2], [-0.64, -0.12], [-0.8, -0.42], [-0.96, -0.18]],
  ], SNOW = [
    [[-1.04, -0.28], [-1.0, -0.6], [-0.5, -1.06], [0.1, -1.18], [0.7, -0.98], [1.08, -0.6], [1.1, -0.3], [0.9, -0.42], [0.7, -0.24], [0.5, -0.5], [0.2, -0.36], [0, -0.56], [-0.3, -0.34], [-0.5, -0.54], [-0.8, -0.2]], // struck
    [[-0.92, -0.5], [-0.9, -0.8], [-0.62, -1.4], [-0.34, -1.74], [-0.08, -1.88], [0.18, -1.74], [0.42, -1.42], [0.62, -1.0], [0.6, -0.76], [0.44, -0.72], [0.28, -0.92], [0.1, -0.62], [-0.1, -0.5], [-0.26, -0.8], [-0.46, -0.56], [-0.7, -0.4]],
  ];
  const sprout = () => { line(0.1, () => { X.strokeStyle = Q.sh || '#3f9a5a'; X.moveTo(0.04, -1.2); X.quadraticCurveTo(0.02, -1.55, 0.12, -1.82); }); const leaf = (a, l, c) => { X.save(); X.translate(0.1, -1.76); X.rotate(a); const M = [[0, 0, 0.4], [l * 0.35, -0.2], [l * 0.78, -0.17], [l, 0.02, 0.3], [l * 0.7, 0.16], [l * 0.3, 0.13]]; flesh(M, c, () => skirt(M, '#2c8a58', 0.45, -0.03, -0.09, 5)); X.restore(); }; leaf(-0.45, 0.74, '#96dd6c'); leaf(PI + 0.5, 0.56, '#74ca62'); };

  for (const L of [PEARL, ROCK, MOSS, SNOW]) for (const P of L) STILL.add(P);

  // ---------- the five, each at four ages ----------
  const wag = (P, p, a, f = 2.2, w = 1) => P.map(([x, y, s]) => { const h0 = max(0, -y - 0.35), h = h0 / (1 + h0 * 0.35); return [x + a * h * h * 0.55 * sin(p * w + y * f) + a * h * 0.35 * sin(p * w), y - h * a * 0.5 * sin(p * 2 + x * 2.4), s]; }); // the higher, the further it moves
  const flip = P => P.map(([x, y, s]) => [-x, y, s]).reverse(); // Fire curls to the left, Water to the right
  /* The small things in a body that move by themselves. In the large pictures (hero) they are painted live, on top. */
  const spark = (form, p) => { const u = (p / TAU) % 1, x = form > 2 ? 0.86 + 0.12 * sin(p) : 0.86 + 0.1 * sin(p), y = (form > 2 ? -1.72 : -2.3) - u * 0.5, r = 0.13 * sin(PI * min(1, u * 0.85 + 0.15)); fill(form > 2 ? '#c8234f' : '#f0382a', () => circ(-x, y, r)); };
  const driplet = p => { const u = (p / TAU) % 1; flesh(egg(0.15, 0.17, 0.05).map(([x, y]) => [x + 1.16, y - 1.16 - 0.22 * sin(u * PI)]), '#5fbcff', null); shine(1.12, -1.22 - 0.22 * sin(u * PI), 0.045, 0.035, -0.7); };
  const sheen = u => { const x = -3.4 + u * 6.8, G = X.createLinearGradient(x, 0, x + 0.8, 0); X.save(); X.rotate(-0.5); [[0, 0], [0.5, 0.5], [0.72, 0.12], [0.8, 0.3], [1, 0]].forEach(([v, a]) => G.addColorStop(v, `rgba(255,250,225,${a})`)); X.fillStyle = G; X.fillRect(x, -4, 0.8, 8); X.restore(); };
  const BODY = {
    dot(form, p) {
      const own = Q.body === WHITE, P = PEARL[form]; COAT.dot(P, form);
      if (!Q.sh && own) { const [x, y] = [[-0.56, -0.36], [-0.52, -0.52], [-0.54, -0.68], [-0.52, -0.74]][form]; shine(x, y, 0.2, 0.09, -0.65, form > 1 ? 0.95 : 1); }
    },
    fire(form, p) {
      const P = flip(wag([
        [[0, 1.0], [-0.7, 0.76], [-1.02, 0.12], [-0.86, -0.48], [-0.42, -0.86], [-0.08, -1.2], [0.16, -1.56, 0.5], [0.34, -1.12], [0.74, -0.68], [1.02, 0.0], [0.76, 0.72]],
        [[0, 1.02], [-0.74, 0.76], [-1.06, 0.1], [-1.0, -0.5], [-0.98, -1.06, 0.5], [-0.66, -0.84], [-0.34, -1.02], [-0.04, -1.5], [0.34, -2.0, 0.5], [0.44, -1.4], [0.8, -0.84], [1.06, -0.1], [0.8, 0.72]],
        [[0, 1.04], [-0.8, 0.8], [-1.16, 0.12], [-1.1, -0.5], [-1.0, -0.98], [-1.0, -1.4, 0.4], [-0.68, -1.14], [-0.5, -1.42], [-0.38, -1.94], [-0.06, -2.4], [0.44, -2.62], [0.56, -2.46, 0.1], [0.36, -2.16], [0.44, -1.6], [0.8, -1.06], [1.12, -0.5], [1.18, 0.12], [0.8, 0.8]],
        [[0, 1.06], [-0.84, 0.84], [-1.24, 0.16], [-1.2, -0.5], [-0.94, -1.1], [-0.82, -1.7], [-0.58, -2.3], [-0.06, -2.82], [0.62, -2.98], [1.14, -2.66], [1.18, -2.14, 0.3], [0.94, -2.38], [0.6, -2.4], [0.38, -2.08], [0.42, -1.6], [0.78, -1.06], [1.14, -0.5], [1.24, 0.16], [0.84, 0.84]],
      ][form], p, [0.13, 0.17, 0.2, 0.13][form]));
      const top = [-1.5, -1.95, -2.4, -2.6][form];
      COAT.fire(P, form, top);
      if (Q.sh) return; const n = flip(wag([
        [[0, 0.9], [-0.56, 0.74], [-0.78, 0.26], [-0.6, -0.2], [-0.18, -0.46], [0.1, -0.78, 0.3], [0.3, -0.42], [0.66, -0.14], [0.78, 0.3], [0.56, 0.74]],
        [[0, 0.92], [-0.56, 0.74], [-0.78, 0.24], [-0.62, -0.24], [-0.24, -0.6], [0.16, -1.1, 0.35], [0.36, -0.58], [0.68, -0.2], [0.78, 0.28], [0.56, 0.74]],
        [[0, 0.94], [-0.56, 0.76], [-0.8, 0.22], [-0.66, -0.3], [-0.34, -0.72], [0, -1.34, 0.35], [0.26, -0.8], [0.64, -0.3], [0.8, 0.24], [0.58, 0.76]],
        [[0, 0.94], [-0.6, 0.76], [-0.84, 0.2], [-0.7, -0.38], [-0.44, -0.9], [-0.3, -1.44], [0.06, -1.86], [0.0, -1.36, 0], [0.32, -0.78], [0.74, -0.24], [0.84, 0.26], [0.58, 0.78]],
      ][form], p + 0.9, [0.16, 0.2, 0.22, 0.16][form])), t = [-0.75, -1.1, -1.3, -1.6][form];
      fill(down(t, 0.95, 0, form > 2 ? 'rgba(255,120,40,0)' : 'rgba(255,150,50,0.25)', 0.36, '#ffa534', 0.66, '#ffd257', 1, '#fff0b0'), () => curve(n)); pool(0, 0.5, 0.7, '#fff6cf', 0.8, 1.05, 0.7);
      if (form > 1 && !Q.calm) spark(form, p); // one spark lets go
    },
    water(form, p) {
      const P = wag([
        [[0, 0.98], [-0.72, 0.76], [-1.02, 0.14], [-0.84, -0.46], [-0.38, -0.92], [-0.02, -1.26], [0.2, -1.46, 0.1], [0.36, -1.16], [0.68, -0.68], [0.98, -0.04], [0.78, 0.7]],
        [[0, 1.0], [-0.82, 0.8], [-1.14, 0.18], [-0.98, -0.44], [-0.48, -0.94], [-0.02, -1.34], [0.36, -1.6, 0.05], [0.5, -1.3], [0.7, -0.78], [1.06, -0.16], [1.1, 0.34], [0.78, 0.82]],
        [[0, 1.04], [-0.9, 0.9], [-1.28, 0.3], [-1.22, -0.32], [-1.04, -0.86], [-0.76, -1.34], [-0.32, -1.78], [0.24, -2.04], [0.76, -1.98], [0.98, -1.7], [0.9, -1.48], [0.7, -1.5], [0.52, -1.3], [0.58, -0.96], [0.94, -0.6], [1.24, -0.06], [1.24, 0.56], [0.8, 0.96]],
        [[0, 1.06], [-0.9, 1.0], [-1.38, 0.6], [-1.34, -0.1], [-1.14, -0.86], [-0.66, -1.58], [0.1, -2.0], [0.86, -1.88], [1.32, -1.36], [1.3, -0.86], [1.12, -0.74], [0.98, -1.0], [0.66, -1.16], [0.4, -0.94], [0.44, -0.54], [0.84, -0.22], [1.2, 0.16], [1.26, 0.66], [0.84, 1.0]],
      ][form], p, [0.07, 0.08, 0.1, 0.06][form], 1.6), top = [-1.45, -1.6, -1.95, -2.0][form];
      COAT.water(P, form, top);
      if (form === 3 && !Q.sh) { X.save(); X.beginPath(); curve(P); X.clip(); fill(down(-1.95, -0.6, 0, '#ffffff', 1, 'rgba(190,240,255,0.0)'), () => curve([[-1.1, -0.95], [-0.62, -1.62], [0.1, -2.04], [0.9, -1.92], [1.4, -1.36], [1.34, -0.8], [1.12, -0.72], [1.08, -1.1], [0.74, -1.5], [0.12, -1.62], [-0.5, -1.3]])); X.restore(); } // foam
      if (Q.sh) return; if (form < 3) { shine(-0.62, -0.36 - form * 0.04, 0.22, 0.1, -0.95); shine(-0.8, -0.02, 0.055, 0.055, 0); } else shine(-1.0, -0.36, 0.26, 0.085, -1.25, 0.9);
      if (form === 2 && !Q.calm) driplet(p);
    },
    stone(form) {
      const P = ROCK[form > 2 && Q.half ? 4 : form];
      const F = [[[-1.5, -0.2, -0.62, -0.36, -0.12, -0.3, 0.34, -1.4, -1.5, -1.4], [1.5, -0.7, 0.62, -0.42, 0.72, 0.3, 0.3, 1.2, 1.5, 1.2]], [[-1.5, -0.1, -0.7, -0.3, 0.02, -0.24, 0.5, -0.5, 0.3, -1.5, -1.5, -1.5], [1.5, -0.7, 0.5, -0.5, 0.78, 0.3, 0.42, 1.2, 1.5, 1.2]], [[-1.5, 0, -0.8, -0.12, 0, -0.1, 0.56, -0.3, 0.3, -1.5, -1.5, -1.5], [1.6, -0.6, 0.56, -0.3, 0.84, 0.4, 0.5, 1.3, 1.6, 1.3]], [[-1.7, 0.9, -1.12, 0.5, -0.86, 0.0, -0.6, -0.14, -0.1, -2, -1.7, -2], [-0.06, -2, 0.16, -1.0, 0.5, -0.36, 0.86, 0.5, 0.7, 1.3, 1.8, 1.3, 1.8, -2]]][form];
      COAT.stone(P, form, F);
      if (Q.sh && form < 2) return;
      if (form === 1 || form === 2) { const M = MOSS[form - 1];
        if (form === 2 && !Q.half) sprout();
        flesh(M, down(-1.3, -0.2, 0, '#8fd36a', 0.6, '#55b465', 1, '#36935c'), () => { skirt(M, '#1f6b52', 0.6, -0.12, -0.16); skirt(M, '#dcf5a0', 0.5, 0.07, 0.09, 6); }); }
      if (form === 3) { const N = SNOW[+!Q.half]; flesh(N, down(Q.half ? -1.15 : -1.85, -0.3, 0, '#ffffff', 0.6, '#eef2ff', 1, '#cdd6fb'), () => { skirt(N, '#8a94dd', 0.63, -0.14, -0.18); }); }
    },

  };

/*NEW*/
  // ---------- gold, and the eleven others ----------
  /** A soft plane of light or shade: L is [x, y, ...], b how far its edge melts. */
  const plane = (L, c, a, b = 0.12) => { X.lineJoin = 'round'; X.fillStyle = X.strokeStyle = al(c, 1 - Math.pow(1 - a, 0.2)); X.beginPath(); for (let i = 0; i < L.length; i += 2) X[i ? 'lineTo' : 'moveTo'](L[i], L[i + 1]); X.closePath(); for (let i = 0; i < 5; i++) { X.fill(); if (i) { X.lineWidth = b * i / 2; X.stroke(); } } };
  /** The outline of a pile of balls [x, y, r], seen from x0, y0. */
  const pile = (B, x0 = 0, y0 = 0, n = 90) => { const P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, c = cos(a), s = sin(a); let m = 0; for (const [x, y, r] of B) { const dx = x - x0, dy = y - y0, b = dx * c + dy * s, q = b * b - dx * dx - dy * dy + r * r; if (q > 0) m = max(m, b + Math.sqrt(q)); } P.push([x0 + c * m, y0 + s * m]); } return P; };
  /** A body with flat sides: corners [x, y, how far the corner is rounded]. */
  const chunk = C => { const P = [], n = C.length; C.forEach(([x, y, r], i) => { const a = C[(i + n - 1) % n], b = C[(i + 1) % n], la = hypot(a[0] - x, a[1] - y), lb = hypot(b[0] - x, b[1] - y), u = min(r, la * 0.48) / la, v = min(r, lb * 0.48) / lb, ax = lerp(x, a[0], u), ay = lerp(y, a[1], u), bx = lerp(x, b[0], v), by = lerp(y, b[1], v); for (const t of [0, 0.25, 0.5, 0.75, 1]) { const q = 1 - t; P.push([q * q * ax + 2 * q * t * x + t * t * bx, q * q * ay + 2 * q * t * y + t * t * by, t === 0 || t === 1 ? 0.45 : 0]); } }); return P; };
  const wave = (P, p, a) => P.map(([x, y, s], i) => { const h = max(0, 0.9 - y); return [x + a * h * 0.5 * sin(p + y * 1.6), y + a * 0.5 * sin(p * 2 + x * 2) * min(1, h), s]; });
  const base = (P, tone, dark, light, g) => flesh(P, tone, () => { if (g) g(); skirt(P, dark[0], dark[1], -0.24, -0.31); if (dark[2]) skirt(P, dark[2], 0.55, -0.035, -0.045, 3); skirt(P, light[0], light[1], 0.08, 0.105, 6); });
  /* corners of the nugget, clockwise from the lower left, and where the middle of its front plane is */
  const LUMP = [null,
    [[-0.9, 1.02, 0.5], [-1.2, 0.14, 0.5], [-0.92, -0.82, 0.55], [-0.06, -1.14, 0.5], [0.72, -0.72, 0.45], [1.24, 0.0, 0.5], [0.9, 1.02, 0.5]],
    [[-1.0, 1.06, 0.46], [-1.44, 0.2, 0.5], [-1.2, -0.94, 0.55], [-0.32, -1.46, 0.5], [0.66, -1.06, 0.4], [1.02, -0.5, 0.35], [1.5, 0.12, 0.46], [1.02, 1.06, 0.46]],
    [[-1.08, 1.1, 0.46], [-1.66, 0.26, 0.5], [-1.44, -1.02, 0.55], [-0.56, -1.74, 0.5], [0.56, -1.36, 0.42], [1.0, -0.72, 0.35], [1.72, -0.02, 0.48], [1.2, 1.1, 0.46]]];
  const NUGGET = [[[0, 0.94], [-0.68, 0.88], [-1.07, 0.42], [-1.02, -0.18], [-0.62, -0.7], [0.02, -0.92], [0.66, -0.72], [1.04, -0.18], [1.06, 0.42], [0.66, 0.88]], chunk(LUMP[1]), chunk(LUMP[2]), chunk(LUMP[3])];
  const BERG = [ // lower left, upper left, top, upper right, lower right
    [[-0.98, 0.98, 0.34], [-0.96, -0.5, 0.34], [-0.3, -0.76, 0.3], [0.88, -0.68, 0.34], [1.0, 0.98, 0.34]],
    [[-1.02, 1.0, 0.34], [-1.0, -0.62, 0.34], [-0.36, -1.12, 0.3], [0.88, -0.94, 0.34], [1.06, 1.0, 0.34]],
    [[-1.08, 1.02, 0.34], [-1.1, -0.72, 0.34], [-0.38, -1.58, 0.3], [0.86, -1.22, 0.34], [1.14, 1.02, 0.34]],
    [[-1.14, 1.06, 0.34], [-1.2, -0.94, 0.34], [-0.34, -2.12, 0.32], [0.92, -1.5, 0.34], [1.24, 1.06, 0.34]]], BERGS = BERG.map(chunk);
  const DOME = [
    [[0, 0.96], [-0.8, 0.98], [-1.3, 0.86], [-1.22, 0.6], [-0.96, 0.3], [-0.76, -0.2], [-0.4, -0.58], [0.06, -0.68], [0.5, -0.54], [0.82, -0.14], [0.98, 0.32], [1.2, 0.6], [1.26, 0.86], [0.8, 0.98]],
    [[0, 1.0], [-0.8, 1.02], [-1.36, 0.9], [-1.3, 0.62], [-1.02, 0.3], [-0.92, -0.3], [-0.62, -0.86], [0.02, -1.12], [0.64, -0.84], [0.94, -0.28], [1.02, 0.32], [1.32, 0.66], [1.34, 0.92], [0.8, 1.02]],
    [[0, 1.02], [-0.7, 1.0], [-1.1, 1.08], [-1.54, 0.94], [-1.42, 0.62], [-1.1, 0.26], [-1.04, -0.42], [-0.76, -1.1], [0.0, -1.44], [0.74, -1.1], [1.04, -0.42], [1.1, 0.26], [1.44, 0.64], [1.48, 0.94], [1.0, 1.08], [0.6, 1.0]],
    [[0.1, 1.06], [-0.5, 1.02], [-1.0, 1.14], [-1.62, 1.02], [-1.6, 0.7], [-1.22, 0.34], [-1.12, -0.4], [-0.98, -1.12], [-0.54, -1.68], [0.06, -1.86], [0.66, -1.66], [1.02, -1.08], [1.12, -0.4], [1.2, 0.34], [1.58, 0.66], [1.68, 0.98], [1.16, 1.14], [0.7, 1.02]],
  ];
  const HEART = [ // a bun with a dip, that grows into a heart
    [[0, 0.96], [-0.64, 0.86], [-1.06, 0.42], [-1.1, -0.14], [-0.8, -0.6], [-0.38, -0.74], [0.02, -0.64], [0.4, -0.71], [0.8, -0.56], [1.08, -0.12], [1.04, 0.42], [0.62, 0.86]],
    [[0.02, 1.02], [-0.6, 0.86], [-1.06, 0.38], [-1.22, -0.22], [-1.02, -0.76], [-0.56, -0.98], [-0.2, -0.88], [0.02, -0.7], [0.26, -0.82], [0.62, -0.9], [1.04, -0.68], [1.2, -0.2], [1.02, 0.38], [0.6, 0.86]],
    [[0.03, 1.08], [-0.56, 0.86], [-1.1, 0.32], [-1.36, -0.34], [-1.22, -0.96], [-0.76, -1.26], [-0.32, -1.12], [0.02, -0.78, 0.2], [0.34, -1.02], [0.74, -1.14], [1.16, -0.9], [1.32, -0.36], [1.08, 0.3], [0.58, 0.86]],
    [[0.05, 1.12], [-0.52, 0.88], [-1.1, 0.32], [-1.46, -0.38], [-1.4, -1.08], [-0.98, -1.5], [-0.44, -1.4], [0.0, -0.94, 0.3], [0.4, -1.24], [0.88, -1.32], [1.32, -1.0], [1.44, -0.38], [1.12, 0.32], [0.6, 0.86]],
  ];
  const STEAM = [[[0, 0.24, 0.72], [-0.6, 0.42, 0.5], [0.6, 0.46, 0.48], [-0.16, -0.16, 0.56]], [[0, 0.26, 0.76], [-0.8, 0.42, 0.54], [0.78, 0.46, 0.52], [-0.36, -0.3, 0.64], [0.4, -0.1, 0.56]], [[0, 0.3, 0.76], [-0.98, 0.42, 0.58], [0.98, 0.48, 0.54], [-0.5, -0.42, 0.74], [0.44, -0.24, 0.64], [0.0, 0.5, 0.52]], [[0, 0.34, 0.76], [-1.14, 0.42, 0.64], [1.16, 0.5, 0.56], [-0.62, -0.46, 0.84], [0.42, -0.68, 0.72], [0.92, -0.12, 0.62], [0, 0.52, 0.54]]];
  const DROOP = [ // a heavy drop that sags, nods, and drips
    [[0.5, 0.94], [0.06, 1.0], [-0.12, 1.2], [-0.34, 1.24], [-0.5, 0.98], [-0.9, 0.7], [-1.1, 0.22], [-0.92, -0.32], [-0.5, -0.78], [0.02, -1.02], [0.46, -0.92], [0.62, -0.6], [0.84, -0.22], [1.04, 0.24], [0.96, 0.68]],
    [[0.6, 0.96], [0.1, 1.0], [-0.08, 1.12], [-0.16, 1.44], [-0.38, 1.54], [-0.58, 1.38], [-0.64, 1.0], [-1.0, 0.74], [-1.2, 0.26], [-1.04, -0.3], [-0.66, -0.78], [-0.32, -1.2], [0.16, -1.38], [0.56, -1.18], [0.66, -0.78], [0.88, -0.3], [1.12, 0.2], [1.06, 0.68]],
    [[1.06, 0.78], [0.78, 0.98], [0.62, 1.16], [0.42, 1.14], [0.22, 1.02], [-0.02, 1.04], [-0.16, 1.2], [-0.24, 1.46], [-0.44, 1.56], [-0.64, 1.42], [-0.74, 1.08], [-1.1, 0.84], [-1.34, 0.34], [-1.18, -0.24], [-0.8, -0.74], [-0.52, -1.24], [-0.1, -1.62], [0.4, -1.64], [0.72, -1.34], [0.7, -1.0], [0.72, -0.66], [0.98, -0.26], [1.22, 0.2], [1.2, 0.58]],
    [[1.16, 0.84], [0.92, 1.04], [0.76, 1.26], [0.54, 1.26], [0.32, 1.06], [0.04, 1.04], [-0.16, 1.2], [-0.26, 1.56], [-0.5, 1.7], [-0.74, 1.54], [-0.84, 1.12], [-1.22, 0.88], [-1.48, 0.38], [-1.34, -0.24], [-0.94, -0.76], [-0.66, -1.3], [-0.28, -1.78], [0.3, -1.98], [0.82, -1.74], [0.96, -1.32], [0.8, -1.12], [0.72, -0.86], [0.92, -0.46], [1.22, -0.06], [1.36, 0.36], [1.28, 0.64]],
  ];
  const SHEET = [[0.94, -0.92, 0.72, 3, 0.08], [0.94, -1.3, 0.78, 3, 0.11], [0.96, -1.72, 0.84, 3, 0.14], [0.98, -2.2, 0.9, 4, 0.17]]; // half as wide, its top, its hem, how many waves the hem has and how deep
  const ghost = (form, p) => { const [w, t, b, n, d0] = SHEET[form], fly = Q.mold ? 1 : 0, d = d0 * (1 + fly * 0.9), P = [], k = 0.012 + form * 0.006 + fly * 0.03, at = (x, y, s) => P.push([x + k * sin(y * 4 + p * 3), y, s]), wide = (form ? 0.06 : 0.03) + fly * 0.3; for (let i = 0; i <= 8; i++) { const a = PI + i / 8 * PI; at(cos(a) * w, t + w * 0.98 + sin(a) * w * 0.98); } at(w + wide * 0.4, lerp(t + w, b, 0.55)); at(w + wide, b - 0.06); for (let i = 0; i < n * 2 - 1; i++) { const u = (i + 0.5) / (n * 2 - 1), x = lerp(w + wide, -w - wide, u), m = 0.05 * sin(p * 2 + i * 1.9); at(x, i % 2 ? b - d * 0.55 + m : b + d + m); } at(-w - wide, b - 0.06); at(-w - wide * 0.4, lerp(t + w, b, 0.55)); return P; };
  /* Mercury: a great drop at x, y and the beads that melt into it: [direction, how far away, how big]. */
  const POOL = [[0, 0.1, 1.0, []], [-0.08, 0.06, 1.04, [[-0.76, 1.16, 0.38]]], [-0.14, 0.02, 1.08, [[0.4, 1.32, 0.4]]], [-0.06, -0.02, 1.12, [[0.38, 1.44, 0.45], [2.74, 1.3, 0.34]]]];
  const flow = (form, p) => POOL[form][3].map(([a, d, r], i) => [a + 0.05 * sin(p + i * 2), d * (1 + 0.045 * sin(p + i * 2.4)), r * (1 - 0.03 * sin(p + i * 2.4))]);
  const drops = (form, p) => { const [x, y, R] = POOL[form], B = flow(form, p).sort((a, b) => a[0] - b[0]), P = [], big = (a, k = 1) => P.push([x + cos(a) * R * k * (form ? 1 : 1.08), y + sin(a) * R * k * (sin(a) > 0 ? 0.97 : form ? 1 : 0.86)]); if (!B.length) { for (let i = 0; i < 14; i++) big(i / 14 * TAU); return P; }
    B.forEach(([a, d, r], i) => { const w = asin(min(0.96, r * 1.02 / R)) + 0.24, neck = (d + R - r) / 2, m = r * (1.02 - 0.42 * clamp((d - R) / r, 0, 1)), at = (u, v) => P.push([x + cos(a) * u - sin(a) * v, y + sin(a) * u + cos(a) * v]); big(a - w); at(neck + 0.02, -m); for (let j = -3; j <= 3; j++) at(d + cos(j * 0.56) * r, sin(j * 0.56) * r); at(neck + 0.02, m); const n = B[(i + 1) % B.length], e = n[0] - asin(min(0.96, n[2] * 1.02 / R)) - 0.24 + (i + 1 < B.length ? 0 : TAU), b = a + w, q = Math.ceil((e - b) / 0.42); for (let j = 0; j < q; j++) big(b + (e - b) * j / q); }); return P; };
  const gem = (w, up, dn, t, s) => [[0, dn, s * 0.7], [-w * 0.52, dn * 0.5, 0.2], [-w, -up * 0.24, s], [-w * 0.82, -up * 0.68, 0.2], [-t, -up, s], [0, -up - 0.03], [t, -up, s], [w * 0.82, -up * 0.68, 0.2], [w, -up * 0.24, s], [w * 0.52, dn * 0.5, 0.2]];
  const IRON = [[0.82, 1.06, -0.46, 0.98], [0.94, 1.26, -0.78, 1.0], [1.08, 1.46, -0.94, 1.03], [1.2, 1.66, -1.2, 1.06]], // half as wide at the shoulders, at the foot; where the top is, and the foot
    WEIGHT = IRON.map(([a, c, t, f]) => chunk([[-c, f, 0.3], [-a, t, 0.36], [a, t, 0.36], [c, f, 0.3]]));
  const GEM = [gem(1.12, 0.84, 1.08, 0.5, 0), gem(1.24, 1.0, 1.22, 0.64, 0.12), gem(1.4, 1.14, 1.36, 0.78, 0.25), gem(1.6, 1.26, 1.52, 0.94, 0.32)];
  const spikes = (form, p) => { const n = [9, 9, 11, 11][form], a0 = [1.0, 1.02, 1.08, 1.16][form], h = [0.24, 0.36, 0.45, 0.56][form], P = []; for (let i = 0; i < n; i++) { const a = -PI / 2 + i / n * TAU, w = PI / n, s0 = -sin(a), q = h * clamp(0.5 + 0.8 * s0, 0, 1) * (i % 2 ? 0.86 : 1.02) * (1 + 0.05 * sin(p + i * 2)), lean = -0.45 * q * (1 - abs(s0)), at = (b, r, k, s) => P.push([cos(b) * r * 1.05, sin(b) * r + 0.02 + lean * k, s]); if (q < 0.03) { at(a - w * 0.5, a0, 0, 0); at(a + w * 0.5, a0, 0, 0); continue; } at(a - w, a0, 0, 0.55); at(a - w * 0.5, a0 + q * 0.52, 0.4, 0.1); at(a - w * 0.13, a0 + q, 1, 0); at(a + w * 0.13, a0 + q, 1, 0); at(a + w * 0.5, a0 + q * 0.52, 0.4, 0.1); } return P; }; // the bristles stand up, the belly is round
  const LOG = [[0.94, -0.62, 0.92, 0.26, 0], [0.98, -0.94, 0.98, 0.28, 0.06], [1.1, -1.08, 1.0, 0.34, 0.2], [1.24, -1.16, 1.02, 0.42, 0.42]]; // half as wide, top, foot, how round the cut is, how far the roots go
  const log = form => { const [w, t, b, e, r] = LOG[form], P = [[0, t - e], [-w * 0.7, t - e * 0.7], [-w, t], [-w * 0.97, lerp(t, b, 0.45)], [-w - r * 0.35, lerp(t, b, 0.78)], [-w - r, b - 0.1]]; if (form > 1) P.push([-w - r * 0.7, b + 0.08], [-w * 0.62, b - 0.02], [-w * 0.3, b + 0.12], [w * 0.1, b + 0.02], [w * 0.5, b + 0.1], [w * 0.8, b - 0.02], [w + r * 0.8, b + 0.07]); else P.push([-w * 0.7, b + 0.06], [0, b + 0.12], [w * 0.7, b + 0.06]); P.push([w + r, b - 0.12], [w + r * 0.3, lerp(t, b, 0.76)], [w * 0.98, lerp(t, b, 0.45)], [w, t], [w * 0.7, t - e * 0.7]); return P; };
  const mold = P => Q.mold ? Q.mold(P) : P; // when it is struck, its outline is pressed in
  Object.assign(BODY, {
    /* Gold: a nugget. Heavy, a little crooked, and very pleased with that. */
    gilt(form, p) {
      const P = mold(NUGGET[form]), u = (p / TAU) % 1; if (!form) { base(P, down(-0.9, 1, 0, '#ffe27a', 0.5, '#ffc62e', 1, '#f59a10'), ['#b34a00', 0.55, '#ffd98a'], ['#fff8d8', 0.8]); if (!Q.sh) { shine(-0.58, -0.36, 0.2, 0.09, -0.8); shine(-0.34, -0.6, 0.05, 0.045, 0); } return; }
      const C = LUMP[form], k = [0, 0.62, 0.88, 1][form], In = C.map(([x, y], i) => [x * (0.6 + 0.05 * sin(i * 2.3)) - 0.04, y * (0.58 + 0.05 * cos(i * 1.7)) + 0.03]), n = C.length;
      base(P, down(-1.6, 1.1, 0, '#ffd34e', 0.5, '#ffb71e', 1, '#f0920e'), ['#a03c00', 0.4, '#ffd27a'], ['#fffbe0', 0.85], () => {
        for (let i = 0; i < n; i++) { const a = C[i], b = C[(i + 1) % n], c = In[(i + 1) % n], d = In[i], l = hypot(b[0] - a[0], b[1] - a[1]), q = ((b[1] - a[1]) * -0.55 + (a[0] - b[0]) * -0.0 + (b[0] - a[0]) * 0.83) / l; plane([a[0] * 1.3, a[1] * 1.3, b[0] * 1.3, b[1] * 1.3, c[0], c[1], d[0], d[1]], q > 0 ? mix('#ffc02c', '#fff0a4', min(1, q * 1.05)) : mix('#fba814', '#cf6500', min(1, -q * 1.0)), k, 0.12); } // each side plane has its own light
        plane(In.flat(), '#ffc234', 0.9 * k, 0.12); pool(-0.4, -0.45, 0.85, '#ffe27a', 0.85); pool(0.5, 0.5, 0.8, '#ee8a08', 0.55 * k);
        if (form > 1 && !Q.calm) sheen(u); // a slow sheen
      });
      if (!Q.sh) { const [x, y, q] = [[-0.76, -0.5, 0.9], [-0.98, -0.6, 1], [-1.18, -0.66, 1.15]][form - 1]; shine(x, y, 0.21 * q, 0.085 * q, -0.98); shine(x + 0.21 * q, y - 0.25 * q, 0.05 * q, 0.045 * q, 0); }
    },
    /* Ice: clear, cool, never in a hurry. */
    ice(form) {
      const C = BERG[form], P = mold(BERGS[form]), k = [0.6, 0.8, 0.95, 1][form], [A, B, T, D, E] = C, t = min(B[1], T[1], D[1]), g = 0.36, a = [A[0], A[1]], q = [B[0] + 0.02, B[1] + g * 1.15], r = [T[0] - 0.02, T[1] + g * 1.1], v = [D[0] - g, D[1] + g], e = [E[0] - g * 0.9, E[1]];
      base(P, down(t, 1.05, 0, '#e8fbff', 0.45, '#b4e6ff', 1, '#79c0f6'), ['#2a74d2', 0.5, '#d8f7ff'], [WHITE, 0.95], () => {
        plane([B[0] - 0.4, B[1] - 0.4, T[0], T[1] - 0.4, r[0], r[1], q[0] - 0.3, q[1]], '#a6e6ff', 0.75 * k, 0.05); plane([T[0], T[1] - 0.4, D[0] + 0.4, D[1] - 0.4, v[0], v[1], r[0], r[1]], WHITE, 0.95 * k, 0.05); plane([D[0] + 0.4, D[1] - 0.4, E[0] + 0.4, E[1] + 0.4, e[0], e[1] + 0.4, v[0], v[1]], '#4a9ae8', 0.6 * k, 0.05); // two cut planes on top, one side
        if (form) plane([q[0], q[1], r[0], r[1], lerp(r[0], v[0], 0.35), lerp(r[1], v[1], 0.35), a[0] + 0.1, lerp(q[1], a[1], 0.7), a[0], lerp(q[1], a[1], 0.6)], WHITE, 0.42 * k, 0.05); pool(0.3, 1.0, 1.0, '#8d8bff', 0.55 * k, 1.1, 0.6); pool(-0.4, 0.6, 0.7, '#dcfaff', 0.6);
      });
      if (!Q.sh) { const x = q[0] + 0.2, y = q[1] + 0.2; X.strokeStyle = 'rgba(255,255,255,0.95)'; line(0.1, () => { X.moveTo(x - 0.03, y + 0.36 + form * 0.05); X.lineTo(x, y + 0.08); }); }
    },
    /* Slime: it slips off itself and finds that funny. */
    slime(form, p) {
      const P = mold(wave(DOME[form], p, 0.05)), t = [-0.68, -1.12, -1.44, -1.86][form]; if (!Q.sh) X.globalAlpha *= 0.93;
      base(P, down(t, 1.1, 0, '#8ff06a', 0.45, '#4fd45a', 1, '#1fae62'), ['#0a7a58', 0.6, '#b8ff9a'], ['#f0ffd0', 0.85], () => { pool(0.25, 0.62, 0.95, '#d6ff7a', 0.85, 1.1, 0.6); if (form > 1) pool(-0.3, t + 0.7, 0.7, '#c8ff9a', 0.6); });
      if (Q.sh) return; X.globalAlpha /= 0.93; const bub = (x, y, r) => { fill('rgba(240,255,220,0.4)', () => circ(x, y, r)); shine(x - r * 0.32, y - r * 0.34, r * 0.3, r * 0.22, -0.7, 0.9); }, u = (p / TAU) % 1; bub(0.62, 0.5 - 0.1 * sin(p), 0.11); if (form) bub(-0.72, 0.34 + 0.08 * sin(p + 1), 0.08); if (form > 1) bub(0.5, t + 0.72 + 0.06 * sin(p + 2), 0.14);
      const [x, y] = [[-0.46, -0.28], [-0.56, -0.62], [-0.64, -0.86], [-0.68, -1.18]][form]; shine(x, y, 0.2, 0.09, -0.95); shine(x - 0.13, y + 0.32, 0.055, 0.055, 0);
    },
    /* Wood: it has seen many summers and kept a ring of each. */
    wood(form) {
      const [w, t, b, e] = LOG[form], P = mold(TRUNK[form]), k = [0.5, 0.75, 0.9, 1][form];
      base(P, down(t, b, 0, '#c98a56', 0.5, '#a9683c', 1, '#7f4630'), ['#4a2130', 0.6, '#d99a68'], ['#ffd9a8', 0.4], () => {
        X.lineCap = 'round'; X.strokeStyle = `rgba(84,38,34,${0.34 * k})`; for (const [x, y0, y1, d, l] of [[-0.8, 0.0, 0.7, 0.06, 0.07], [-0.52, 0.52, 0.95, -0.04, 0.06], [0.62, -0.1, 0.3, 0.03, 0.06], [0.84, 0.2, 0.85, 0.08, 0.07], [0.36, 0.66, 1.0, 0.03, 0.06]].slice(0, 2 + form)) { X.lineWidth = l; X.beginPath(); X.moveTo(x * w, y0); X.quadraticCurveTo(x * w - d, (y0 + y1) / 2, x * w + d, y1); X.stroke(); } // bark
        pool(-0.5 * w, 0, 0.8, '#e8ab70', 0.6 * k, 0.6, 1.2);
      });
      if (Q.sh) return; if (form > 1) { X.save(); X.beginPath(); curve(P); X.clip(); pool(-w - 0.05, b, 0.75, '#7cc95e', 0.95, 1.2, 0.5); pool(w * 0.95, b + 0.05, 0.6, '#5fb65c', 0.9, 1.1, 0.45); X.restore(); } const C = egg(w * 0.985, e * 0.97, 0, t); flesh(C, down(t - e, t + e, 0, '#ffe6b8', 1, '#eebf80'), () => { X.strokeStyle = `rgba(176,104,56,${0.55 + 0.2 * k})`; for (let i = 1, n = 2 + form; i <= n; i++) { X.lineWidth = 0.05; X.beginPath(); X.ellipse(0.06 * (1 - i / n) * w, t + 0.02, w * 0.84 * i / (n + 0.1), e * 0.82 * i / (n + 0.1), 0, 0, TAU); X.stroke(); } fill('#b06838', () => oval(0.05 * w, t + 0.02, 0.05, 0.03)); skirt(C, '#fff8dc', 0.7, 0.03, 0.06, 5); });
    },
    /* Happy: the whole of it is a smile. */
    happy(form, p) {
      const P = mold(HEART[form].map(([x, y, s]) => [x * (1 + 0.012 * sin(p)), 1.1 + (y - 1.1) * (1 - 0.012 * sin(p)), s])), t = [-0.74, -0.98, -1.26, -1.5][form], k = [0.4, 0.7, 0.9, 1][form];
      base(P, down(t, 1.1, 0, '#ffd274', 0.34, '#ffa066', 0.7, '#ff7a68', 1, '#f9567a'), ['#dc2f60', 0.52, '#ffb59a'], ['#fff6d0', 0.9], () => { pool(0.1, 1.0, 1.0, '#ff4f86', 0.6, 1.2, 0.7); pool(0.02, t + 0.52, 0.62, '#f2616a', 0.75 * k, 0.5, 1); pool(-0.72, t + 0.62, 0.72, '#ffe79a', 0.95 * k); pool(0.76, t + 0.72, 0.6, '#ffd98a', 0.85 * k); pool(0, 0.12, 0.85, '#ffae7c', 0.6, 1.2, 0.8); }); // two soft cheeks and the fold between them
      if (!Q.sh) { const [x, y] = [[-0.74, -0.34], [-0.86, -0.5], [-0.98, -0.72], [-1.06, -0.9]][form]; shine(x, y, 0.2, 0.095, -0.85); shine(x + 0.25, y - 0.2, 0.05, 0.045, 0); }
    },

    /* Iron: it stands. */
    iron(form, p) {
      const [a, c, t, f] = IRON[form], P = mold(WEIGHT[form]), k = [0.6, 0.8, 0.95, 1][form], h = f - t, m = t + 0.2 * h, E = v => lerp(a, c, (v - t) / h), band = (u, w, col, o, q) => plane([E(m) * u, m, E(m) * w, m, E(f) * w * 1.03, f + 0.3, E(f) * u * 1.03, f + 0.3], col, o, q);
      base(P, down(m, f, 0, '#8c9dbe', 0.5, '#66779c', 1, '#4a5884'), ['#1b2247', 0.5, '#93a8d2'], ['#f4f9ff', 0.9], () => {
        band(-1.4, -0.86, '#c4d3ea', 0.7 * k, 0.05); band(0.84, 1.5, '#2b3661', 0.65 * k, 0.06); // two narrow sides
        band(-0.7, -0.44, '#ffffff', 0.85 * k, 0.05); band(-0.37, -0.3, '#e6effc', 0.6 * k, 0.035); // one band of light, hard as the metal
        plane([-2, t - 0.5, 2, t - 0.5, E(m) * 1.1, m - 0.03, E(m) * 0.84, m, -E(m) * 0.86, m, -E(m) * 1.1, m - 0.03], '#dfe9f8', 0.92 * k, 0.05); pool(0.35, t + 0.05, 0.7, '#9fb0d2', 0.6 * k, 1.2, 0.3); pool(0.3, f, 0.9, '#8f8cf4', 0.45 * k, 1.4, 0.35);
      }); if (!Q.sh && form < 2) for (const e of [-1, 1]) { const y = f - 0.24, x = e * (E(y) - 0.24); if (form) orb(e * (E(m) - 0.2), m + 0.17, 0.085, ['#f4f8ff', '#a9b9d8', '#6c7ea8'], '#2c3766'); orb(x, y, 0.09, ['#f4f8ff', '#a9b9d8', '#6c7ea8'], '#2c3766'); }
    },
    /* Angry: a ball of points, and something hot in the middle. */
    angry(form, p) {
      const P = mold(spikes(form, p)); base(P, down(-1.6, 1.3, 0, ['#e8304a', '#dc2446', '#cf1b44', '#b8124a'][form], 0.6, '#e02a3a', 1, '#c01640'), ['#6e0a3c', 0.6, '#ff7a6a'], ['#ffb0a0', 0.7], () => { const z = 1 + form * 0.06; pool(0, 0.2, 1.2 * z, '#f5402c', 1); pool(0, 0.4, 0.95 * z, '#ff7a30', 0.95, 1.1, 0.9); if (form) pool(0, 0.62, 0.7 * z, '#ffb648', 0.4 + form * 0.14, 1.2, 0.8); });
    },
    /* Steam: half here, half somewhere else. */
    steam(form, p) {
      const B = STEAM[form].map(([x, y, r], i) => [x + 0.02 * sin(p + i * 2), y + 0.025 * sin(p + i * 1.7), r * (1 + 0.02 * sin(p + i * 2.3))]), P = pile(B, 0, form > 1 ? -0.1 : 0.1), t = [-0.72, -0.94, -1.16, -1.36][form]; if (form > 1) { const u = (p / TAU) % 1, x = [0.98, 1.24][form - 2], y = [-0.98, -1.4][form - 2] - 0.06 * sin(p), z = [0.7, 1][form - 2], M = pile([[x, y, 0.2 * z], [x + 0.22 * z, y + 0.06 * z, 0.14 * z], [x - 0.2 * z, y + 0.07 * z, 0.13 * z]], x, y + 0.04, 40); flesh(M, '#eef0fd', () => skirt(M, '#8f8fd0', 0.4, -0.05, -0.08, 5)); } if (!Q.sh) X.globalAlpha *= 0.94; // one puff on its way
      base(P, down(t, 1.05, 0, '#ffffff', 0.5, '#f0f0fb', 1, '#c4c6ea'), ['#8f8fd0', 0.5], [WHITE, 0.9], () => { for (let i = B.length - 1; i > 0; i--) { const [x, y, r] = B[i]; pool(x + 0.12, y + r * 0.62, r * 0.95, '#a9a8de', 0.55, 1.2, 0.7); pool(x - r * 0.16, y - r * 0.22, r * 0.9, WHITE, 1); } pool(0, 0.2, 0.85, WHITE, 0.95); if (form > 1) { pool(-0.9, 0.95, 0.9, '#ffc9dc', 0.6, 1.2, 0.6); pool(1.0, 0.8, 0.7, '#a8d4ff', 0.6); } });
    },
    /* Sad: it lets everything hang. */
    sad(form, p) {
      const P = mold(DROOP[form].map(([x, y, s]) => [x, y > 1.05 ? y + (y - 1.05) * 0.18 * sin(p + x * 4) : y, s])), t = [-1.02, -1.38, -1.66, -1.98][form];
      base(P, down(t, 1.1, 0, '#a5bcff', 0.45, '#6b7af2', 1, '#5443cc'), ['#3322a0', 0.5, '#b3b8ff'], ['#e8edff', 0.85], () => { pool(0.45, 0.85, 1.05, '#b07cff', 0.75, 1.1, 0.7); pool(-0.1, 0.25, 0.8, '#8c9cff', 0.5, 1.2, 0.8); if (form > 1) pool(-0.35, t + 0.6, 0.8, '#b4c6ff', 0.6); });
      if (!Q.sh) { const [x, y] = [[-0.56, -0.36], [-0.68, -0.38], [-0.8, -0.34], [-0.9, -0.36]][form]; shine(x, y, 0.19, 0.085, -0.85); }
    },
    /* Scared: as thin as it can be, so that nobody sees it. */
    scared(form, p) {
      const P = mold(ghost(form, p)), [w, t, b] = SHEET[form]; if (!Q.sh && !Q.mold) fill('rgba(30,8,60,0.2)', () => oval(0.02 * sin(p * 3), 1.36, w * 0.74, 0.1)); // it does not dare to touch the ground
      base(P, down(t, b + 0.15, 0, '#fdf6ff', 0.45, '#e6d0ff', 1, '#b795f4'), ['#8450d0', 0.46, '#f0d8ff'], [WHITE, 0.95], () => { pool(0.2, b, 0.9, '#8f9bff', 0.55, 1.1, 0.7); if (form) pool(-0.2, t + 0.55, 0.75, '#ffe2f2', 0.8); if (form > 1) for (const x of [-0.42, 0.3]) pool(x, b - 0.05, 0.5, '#8f66dc', 0.45, 0.26, 1.3); }); // folds of the sheet
      if (!Q.sh) { shine(-w * 0.62, t + 0.46, 0.17, 0.075, -0.9); }
    },

    /* Mercury: it looks like you, and thinks something else. */
    mercury(form, p) {
      const [x, y, R] = POOL[form], P = drops(form, p), k = [0.75, 0.9, 1, 1][form], land = (a, b, r) => { X.save(); X.translate(a, b); X.scale(r, r); X.beginPath(); circ(0, 0, 1.12); X.clip(); X.globalAlpha *= k; X.fillStyle = glow(0, -1.05, 2.3, 0, '#18204a', 0.62, '#18204a', 0.74, '#4a5b92', 0.86, '#a3b4da', 1, '#f2f6ff'); X.beginPath(); X.moveTo(-1.3, 0.06); X.bezierCurveTo(-0.95, 0.42, -0.66, 0.62, -0.26, 0.56); X.bezierCurveTo(0.2, 0.49, 0.4, 0.24, 0.72, 0.2); X.bezierCurveTo(0.95, 0.17, 1.1, 0.08, 1.3, -0.12); X.lineTo(1.3, 1.3); X.lineTo(-1.3, 1.3); X.closePath(); X.fill(); X.restore(); }; // the dark land under the bright sky, as every mirror ball shows it
      base(P, down(y - R, y + R, 0, '#ffffff', 0.3, '#eef4ff', 0.62, '#9fb4d8', 1, '#dfe8fa'), ['#39457a', 0.3, WHITE], [WHITE, 1], () => {
        pool(x + 0.6, y - 0.35, 0.6, '#a9bde2', 0.8, 0.6, 1.1); land(x, y, R); for (const [a, d, r] of flow(form, p)) { const u = x + cos(a) * d, v = y + sin(a) * d; pool(u, v, r * 1.25, '#c9d7ee', 1); land(u, v, r); pool(u - r * 0.25, v - r * 0.45, r * 0.75, WHITE, 1); }
        pool(x - 0.25, y - 0.45, 0.8, WHITE, 1); if (form > 1) pool(x + 0.15, y + 1.0, 0.6, '#ffb8e0', 0.75, 1.3, 0.3);
      });
      if (!Q.sh) { shine(x - R * 0.62, y - R * 0.5, 0.21, 0.09, -0.85); for (const [a, d, r] of flow(form, p)) shine(x + cos(a) * d - r * 0.4, y + sin(a) * d - r * 0.42, r * 0.24, r * 0.15, -0.8); }
    },

    /* Diamond: it knows. */
    diamond(form, p) {
      const P = mold(GEM[form]), [w, up, dn, t] = [[1.12, 0.84, 1.08, 0.5], [1.24, 1.0, 1.22, 0.64], [1.4, 1.14, 1.36, 0.78], [1.6, 1.26, 1.52, 0.94]][form], k = [0.45, 0.7, 0.9, 1][form], b = 0.035, g = -up * 0.24, m = -up * 0.5;
      base(P, down(-up, dn, 0, '#f4fdff', 0.5, '#bfe8ff', 1, '#8fb4ff'), ['#4a4fd8', 0.4, '#e6f4ff'], [WHITE, 0.95], () => {
        plane([-t, -up - 0.2, t, -up - 0.2, t * 0.78, m, -t * 0.78, m], WHITE, 0.9 * k, b); plane([-t * 1.02, -up - 0.1, -t * 0.78, m, -w * 1.2, g, -w * 1.2, -up], '#a8ecff', 0.8 * k, b); plane([t * 1.02, -up - 0.1, t * 0.78, m, w * 1.2, g, w * 1.2, -up], '#c9b8ff', 0.85 * k, b); // crown
        plane([-w * 1.2, g, -t * 0.78, m, -w * 0.4, g + 0.14, -w * 0.1, dn + 0.2, -w, dn], '#7fd0ff', 0.75 * k, b); plane([w * 1.2, g, t * 0.78, m, w * 0.4, g + 0.14, w * 0.1, dn + 0.2, w, dn], '#8f8cff', 0.8 * k, b); plane([-t * 0.78, m, t * 0.78, m, w * 0.42, g + 0.2, 0, dn, -w * 0.42, g + 0.2], '#e4f7ff', 0.85 * k, b); plane([w * 0.42, g + 0.2, w * 0.74, g + 0.1, 0.02, dn + 0.1], '#ffb6e4', 0.7 * k, b); plane([-w * 0.42, g + 0.2, -w * 0.7, g + 0.1, -0.02, dn + 0.1], WHITE, 0.6 * k, b);
      });
      if (!Q.sh) shine(-t * 1.0, -up * 0.72, 0.17, 0.065, -0.75);
    },
  });
  const TRUNK = [0, 1, 2, 3].map(log);
  for (const L of [BERGS, TRUNK, WEIGHT, GEM]) for (const P of L) STILL.add(P);

  // ---------- what the strong ones wear ----------
  /* Form 2 finds its first piece, form 3 has the whole outfit, made of its own story. The body stays simple: each wears one big piece that is known by its outline alone.
     back: behind the body. front: on it, never over the face. hat: the piece that flies off when it is struck, pin: its middle. All in units of the being. */
  const GOLD = ['#ffeb98', '#ffc433', '#dd7f10'], GD = '#8f3c06', GL = '#fffbe2';
  /** One piece: outline P from y0 to y1, three tones, its shade, its light, z: how thick it looks. */
  const part = (P, y0, y1, [a, b, c], dark, light = WHITE, z = 1, g) => flesh(P, down(y0, y1, 0, a, 0.5, b, 1, c), () => { if (g) g(); skirt(P, dark, 0.55, -0.1 * z, -0.13 * z, 6); skirt(P, light, 0.75, 0.045 * z, 0.06 * z, 4); });
  const put = (x, y, a, z, f) => { X.save(); X.translate(x, y); X.rotate(a); X.scale(z, abs(z)); f(); X.restore(); }, inside = f => { if (Q.sh || !Q.P) return; X.save(); X.beginPath(); curve(Q.P); X.clip(); f(); X.restore(); }; // put: z below 0 mirrors. inside: only on the body itself
  const cast = (P, c, dx = 0.03, dy = 0.1, a = 0.4) => inside(() => { X.fillStyle = al(c, a * 0.55); for (const q of [1, 0.55]) { X.save(); X.translate(dx * q, dy * q); X.beginPath(); curve(P); X.fill(); X.restore(); } }); // the soft shade a piece throws on the body
  /** A limb that gets thinner: along C [x, y, half as thick]. */
  const limb = C => { const n = C.length, L = [], R = []; C.forEach(([x, y, w], i) => { const a = C[max(0, i - 1)], b = C[min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1; L.push([x + dy / l * w, y - dx / l * w]); R.unshift([x - dy / l * w, y + dx / l * w]); }); return [...L, ...R]; };
  /** The front of a crown: round its middle x, y; w half as wide, h high at the band, e: how far it sags to the front. T: its points [where -1..1, how high, how wide], from left to right. */
  const crown = (x, y, w, h, e, T) => { const low = u => y + e * Math.sqrt(max(0, 1 - u * u)), P = []; for (const u of [-1, -0.8, -0.4, 0, 0.4, 0.8, 1]) P.push([x + u * w, low(u), abs(u) === 1 ? 0.5 : 0]); for (let i = T.length - 1; i >= 0; i--) { const [u, t, d] = T[i], v = u * (1 + 0.1 * t), top = low(u) - h; P.push([x + min(1, u + d) * w, top - t * 0.12, 0.3], [x + v * w * 1.06, top - t, 0.7]); if (u - d > -1) P.push([x + (u - d) * w, top - t * 0.12, 0.3]); } return P; };
  const jewel = (x, y, r, c, d) => { fill(Q.sh || d, () => circ(x, y, r)); if (Q.sh) return; fill(c, () => circ(x - r * 0.08, y - r * 0.1, r * 0.78)); fill('rgba(255,255,255,0.9)', () => oval(x - r * 0.32, y - r * 0.36, r * 0.28, r * 0.2, -0.7)); };
  const orb = (x, y, r, [a, b, c], d) => { const P = egg(r, r, 0, 0).map(([u, v]) => [u + x, v + y]); part(P, y - r, y + r, [a, b, c], d, WHITE, r * 2); };
  /** A leaf from 0, 0 to the right, l long. */
  const leafP = l => [[0, 0, 0.5], [l * 0.3, -l * 0.24], [l * 0.68, -l * 0.2], [l, 0, 0.6], [l * 0.68, l * 0.2], [l * 0.3, l * 0.24]], leafy = (x, y, a, l, i = 0) => put(x, y, a, 1, () => { const P = leafP(l); part(P, -l * 0.3, l * 0.3, [['#b4ea78', '#74cc5c', '#3d9a55'], ['#d8f07c', '#9ed657', '#55a84e'], ['#8fdc84', '#4db466', '#2a8258']][i % 3], '#1c6248', '#f0ffc0', l * 0.8); if (!Q.sh) { X.strokeStyle = 'rgba(30,100,66,0.45)'; line(l * 0.05, () => { X.moveTo(l * 0.14, 0); X.lineTo(l * 0.8, 0); }); } });
  /** A crystal that stands on 0, 0: w half as wide, h high. */
  const spike_ = (w, h, C, d) => { const P = [[-w * 0.72, 0.06, 0.6], [-w, -h * 0.62, 0.6], [-w * 0.12, -h, 0.7], [w, -h * 0.7, 0.6], [w * 0.72, 0.06, 0.6]]; part(P, -h, 0, C, d, WHITE, 0.6, () => { plane([-w * 1.2, -h * 0.62, -w * 0.12, -h * 1.1, -w * 0.1, -h * 0.56, -w * 0.16, 0.1, -w * 1.2, 0.1], WHITE, 0.55, 0.02); plane([w * 1.2, -h * 0.7, -w * 0.1, -h * 0.56, -w * 0.12, -h * 1.1, w * 1.2, -h * 1.1], WHITE, 0.3, 0.02); }); };
  const bolt = h => [[0.1 * h, -h, 0.9], [-0.3 * h, -0.42 * h, 0.9], [-0.04 * h, -0.42 * h, 0.9], [-0.14 * h, 0.04 * h, 0.9], [0.32 * h, -0.6 * h, 0.9], [0.06 * h, -0.6 * h, 0.9]];
  const arcBand = (rx, ry, w, a, b, c) => { X.lineCap = 'butt'; X.strokeStyle = Q.sh || c; X.lineWidth = w + (Q.halo ? Q.rw * 2 : 0); X.beginPath(); X.ellipse(0, 0, rx, ry, 0, a, b); X.stroke(); };
  const big = f => f > 2;
  const GEAR = {
    /* The dot that became a world: it has a ring now, and then a moon (MOTE). */
    dot: (() => { const half = (f, a, b) => put(0.02, 0.2, -0.3, 1, () => { const rx = big(f) ? 1.62 : 1.4, ry = big(f) ? 0.44 : 0.36, g = X.createLinearGradient(-rx, -0.2, rx, 0.2); ['#fff3c9', '#ffb3dc', '#ffffff', '#a9b8ff', '#7fe0ff'].forEach((c, i) => g.addColorStop(i / 4, c)); const s = a ? 'rgba(30,20,110,0.3)' : 0; if (!Q.sh && !s) inside_(() => arcBand(rx, ry + 0.09, big(f) ? 0.24 : 0.16, a, b, 'rgba(70,60,190,0.28)')); arcBand(rx, ry, big(f) ? 0.25 : 0.17, a, b, g); if (Q.sh) return; arcBand(rx + (big(f) ? 0.1 : 0.065), ry + (big(f) ? 0.1 : 0.065), 0.035, a, b, 'rgba(120,90,220,0.55)'); arcBand(rx - (big(f) ? 0.085 : 0.05), ry - (big(f) ? 0.085 : 0.05), 0.04, a, b, WHITE); if (big(f)) arcBand(rx + 0.02, ry + 0.02, 0.03, a, b, 'rgba(130,100,230,0.4)'); if (s) arcBand(rx, ry, big(f) ? 0.25 : 0.17, a, b, 'rgba(90,70,200,0.25)'); }), inside_ = f => { X.save(); X.rotate(0.3); X.translate(-0.02, -0.2); X.beginPath(); curve(Q.P); X.restore(); X.save(); X.clip(); f(); X.restore(); };
      return { pin: [0.02, 0.2], back: f => half(f, PI, TAU), front: f => half(f, 0, PI), hat: null, loose: f => { half(f, PI, TAU); Q.P = [[0, 0], [0.01, 0], [0, 0.01]]; half(f, 0, PI); } }; })(),
    /* Fire: a crown of coals that never go out, and a cloak that burns. */
    fire: { pin: [0, -0.9], back(f, p) { if (!big(f)) return; const w = i => 0.07 * sin(p + i * 1.7), P = [[0, 1.08], [-0.6, 1.12], [-1.06, 1.0], [-1.52, 1.1, 0.4], [-1.42, 0.5], [-1.34 + w(0), -0.1], [-1.58 + w(1), -0.62], [-1.5 + w(2), -1.32, 0.7], [-1.08, -0.86], [-0.5, -0.5], [0.5, -0.5], [1.08, -0.86], [1.5 + w(3), -1.32, 0.7], [1.58 + w(4), -0.62], [1.34 + w(5), -0.1], [1.42, 0.5], [1.52, 1.1, 0.4], [1.06, 1.0], [0.6, 1.12]]; part(P, -1.3, 1.1, ['#ff7a2a', '#d81f52', '#8e1660'], '#5c0c56', '#ffc070', 1.2); },
      hat(f, p) { const w = big(f) ? 1.0 : 0.86, y = big(f) ? -0.76 : -0.62, T = big(f) ? [[-0.86, 0.34, 0.14], [-0.46, 0.44, 0.17], [0, 0.6, 0.2], [0.46, 0.44, 0.17], [0.86, 0.34, 0.14]] : [[-0.72, 0.24, 0.2], [0, 0.36, 0.22], [0.72, 0.24, 0.2]], P = crown(0, y, w, big(f) ? 0.27 : 0.2, 0.2, T); cast(P, '#8a1030'); part(P, y - 0.7, y + 0.25, ['#b0406a', '#7c2450', '#551840'], '#38103a', '#ff9a5a', 0.7); if (Q.sh) return; const hot = 0.8 + 0.2 * sin(p); for (const [u, t] of T) { const x = u * (1 + 0.1 * t) * w * 1.05, v = y + 0.2 * Math.sqrt(1 - u * u) - (big(f) ? 0.27 : 0.2); pool(x, v - t * 0.72, 0.24 * hot, '#ffb02e', 0.9); jewel(u * w, v + 0.1 - t * 0.12, u ? 0.075 : 0.11, '#ffd75a', '#f0641c'); } },
      front(f) { if (!big(f)) return; put(0, 0.98, 0, 1, () => { const P = [[0, 0.2, 0.6], [-0.19, 0, 0.6], [0, -0.2, 0.6], [0.19, 0, 0.6]]; part(P, -0.2, 0.2, GOLD, GD, GL, 0.5); jewel(0, 0, 0.085, '#ff5a3a', '#a8123c'); }); } },
    /* Water: the shell of the deep on its brow, fins, and a cape with foam at its hem. */
    water: { pin: [-0.1, -0.5], back(f, p) { if (!big(f)) return; const w = i => 0.05 * sin(p + i * 1.9), K = [[0, 1.1], [-0.7, 1.16], [-1.2, 1.04], [-1.72, 1.14, 0.5], [-1.5 + w(4), 0.7], [-1.26, 0.2], [-0.9, -0.3], [0.9, -0.3], [1.3, 0.2], [1.52 + w(5), 0.7], [1.72, 1.14, 0.5], [1.2, 1.04], [0.7, 1.16]]; part(K, -0.3, 1.15, ['#3fd6d0', '#1fa9c0', '#eafcff'], '#0e5a90', '#d8fff8', 0.9); for (const e of [-1, 1]) put(e * 1.02, -0.2, 0, e, () => { const P = [[-0.1, 0.34], [0.1, 0.4], [0.5, 0.42 + w(1), 0.5], [0.44, 0.12], [0.66, -0.12 + w(2), 0.5], [0.46, -0.3], [0.56, -0.66 + w(3), 0.5], [0.2, -0.5], [-0.1, -0.24]]; part(P, -0.6, 0.4, ['#ffc58a', '#ff8d66', '#ee5a62'], '#b02a5c', '#fff0cc', 0.7); if (!Q.sh) { X.strokeStyle = 'rgba(190,50,90,0.45)'; line(0.045, () => { for (const [x, y] of [[0.4, 0.34], [0.52, -0.08], [0.44, -0.5]]) { X.moveTo(0, 0.05); X.lineTo(x, y); } }); } }); },
      hat(f) { const z = big(f) ? 1 : 0.8, y = big(f) ? -0.42 : -0.36, P = crown(-0.02, y - 0.2, big(f) ? 1.34 : 1.26, 0.18, 0.32, []); cast(P, '#10309c'); inside(() => { part(P, y - 0.2, y + 0.14, GOLD, GD, GL, 0.5); });
        put(-0.06, y + 0.12, 0, z, () => { const S = [[0, 0.1], [-0.24, 0.08, 0.3], [-0.3, -0.12], [-0.56, -0.34], [-0.5, -0.62], [-0.27, -0.7], [-0.14, -0.86], [0.14, -0.86], [0.27, -0.7], [0.5, -0.62], [0.56, -0.34], [0.3, -0.12], [0.24, 0.08, 0.3]]; cast(S, '#10309c', 0.04, 0.08); part(S, -0.86, 0.1, ['#fff4dc', '#ffb48c', '#f4707a'], '#b83a68', WHITE, 0.8); if (!Q.sh) { X.strokeStyle = 'rgba(200,60,96,0.5)'; line(0.05, () => { for (const [x, v] of [[-0.42, -0.42], [-0.2, -0.64], [0, -0.7], [0.2, -0.64], [0.42, -0.42]]) { X.moveTo(x * 0.3, -0.06); X.lineTo(x, v); } }); } orb(0, -0.02, 0.13, [WHITE, '#f4ecff', '#c8b8ee'], '#8a78c8'); }); } },
    /* Ice: the winter crown, and shards on its shoulders. */
    ice: { pin: [-0.1, -1.9], back(f) { if (!big(f)) return; const C = ['#d8f8ff', '#6fc4fb', '#3a86ea'], d = '#1c4cb8'; for (const [x, y, a, w, h] of [[-0.94, 0.3, -0.72, 0.2, 0.9], [-0.92, 0.0, -0.36, 0.28, 1.3], [1.0, 0.3, 0.72, 0.2, 0.88], [0.98, 0.0, 0.36, 0.28, 1.28]]) put(x, y, a, 1, () => spike_(w, h, C, d)); const y0 = -1.62; for (const [x, a, h] of [[-0.62, -0.26, 0.92], [0.5, 0.26, 0.84]]) put(x, y0 + 0.1, a, 1, () => spike_(0.2, h, C, d)); },
      hat(f) { const C = ['#eafcff', '#86d2ff', '#4796f2'], d = '#1c4cb8'; if (!big(f)) { put(-0.42, -1.12, -0.22, 1, () => spike_(0.15, 0.6, C, d)); put(0.42, -1.12, 0.2, 1, () => spike_(0.15, 0.54, C, d)); put(-0.02, -1.14, 0, 1, () => spike_(0.2, 0.88, C, d)); } else { put(-0.32, -1.5, -0.12, 1, () => spike_(0.21, 1.0, C, d)); put(0.28, -1.44, 0.14, 1, () => spike_(0.21, 0.96, C, d)); put(0, -1.42, 0, 1, () => spike_(0.27, 1.42, C, d)); }
        const y = big(f) ? -1.34 : -0.98, w = big(f) ? 1.0 : 0.93, P = crown(-0.09, y, w, big(f) ? 0.3 : 0.23, 0.32, [[0, 0.14, 0.3]]); cast(P, '#1c5cc0'); part(P, y - 0.3, y + 0.16, [WHITE, '#dfeaff', '#93a8ea'], '#4a58b8', WHITE, 0.6); if (!Q.sh) jewel(-0.08, y + 0.14, big(f) ? 0.13 : 0.1, '#5ce0ff', '#1c62d8'); } },
    /* Stone: plates cut from the mountain, with old signs that still glow. */
    stone: { pin: [1.0, -0.9], slab(f) { const z = big(f) ? 1.12 : 0.84; put(0, 0, 0, z, () => { const P = chunk([[-0.34, 0.9, 0.1], [-0.42, -0.86, 0.14], [-0.02, -1.0, 0.16], [0.38, -0.84, 0.16], [0.42, 0.9, 0.1]]); part(P, -1, 0.7, ['#d9dbf4', '#a3a3ce', '#6a689c'], '#3c3870', WHITE, 1, () => plane([0.42, -0.9, 0.1, -0.66, 0.2, 1, 0.6, 1], '#4c4884', 0.4, 0.04)); if (Q.sh) return; pool(-0.06, -0.3, 0.5, '#48e8d8', 0.6); for (const [w, c] of [[0.17, 'rgba(24,60,100,0.6)'], [0.1, '#b4fff2']]) { X.strokeStyle = c; line(w, () => { X.moveTo(-0.2, -0.5); X.lineTo(0, -0.68); X.lineTo(0.2, -0.5); X.moveTo(-0.2, -0.2); X.lineTo(0, -0.38); X.lineTo(0.2, -0.2); X.moveTo(0, 0.04); X.lineTo(0, 0.12); }); } }); },
      back(f) { for (const e of [-1, 1]) put(e * (big(f) ? 1.06 : 0.9), big(f) ? -0.72 : -0.84, e * (big(f) ? 0.2 : 0.24), e, () => GEAR.stone.slab(f)); },
      front(f, p) { if (Q.sh || !big(f)) return; const o = 0.75 + 0.25 * sin(p); for (const e of [-1, 1]) inside(() => { pool(e * 1.0, 0.5, 0.42, '#48e8d8', 0.4 * o); for (const [w, c] of [[0.13, 'rgba(24,60,100,0.5)'], [0.07, '#b4fff2']]) { X.strokeStyle = c; line(w, () => { X.moveTo(e * 1.2, 0.34); X.lineTo(e * 0.96, 0.5); X.lineTo(e * 1.12, 0.72); }); } }); }, hat: null, loose(f) { put(1.0, -0.6, 0, 1, () => GEAR.stone.slab(f)); } },
    /* Slime: it once ate a king. The crown is still too big. */
    slime: { pin: [0.1, -1.8], crown_(f) { const z = big(f) ? 1 : 0.62; put(big(f) ? 0.16 : 0.26, big(f) ? -1.62 : -1.3, big(f) ? 0.2 : 0.26, z, () => { const B = egg(0.92, 0.26, 0, -0.34), T = [[-0.84, 0.42, 0.16], [-0.44, 0.5, 0.2], [0, 0.66, 0.22], [0.44, 0.5, 0.2], [0.84, 0.42, 0.16]]; part(B, -0.6, 0, ['#b8660c', '#a8560a', '#8f3c06'], '#6a2804', '#ffd86a', 0.4); const P = crown(0, 0, 0.92, 0.36, 0.24, T); part(P, -0.9, 0.24, GOLD, GD, GL, 0.9); for (const [u, t] of T) orb(u * (1 + 0.1 * t) * 0.975, 0.24 * Math.sqrt(1 - u * u) - 0.4 - t, 0.1, GOLD, GD); if (!Q.sh) { X.strokeStyle = 'rgba(160,70,6,0.45)'; line(0.04, () => { X.moveTo(-0.9, -0.12); X.quadraticCurveTo(0, 0.42 - 0.12, 0.9, -0.12); }); } jewel(0, 0.02, 0.13, '#ff5f86', '#b8143c'); jewel(-0.5, -0.05, 0.09, '#6fdcff', '#1c70c8'); jewel(0.5, -0.05, 0.09, '#6fdcff', '#1c70c8'); }); }, back(f) { GEAR.slime.crown_(f); }, loose(f) { GEAR.slime.crown_(f); }, hat: null,
      front(f, p) { if (Q.sh) return; const y = 0.06 * sin(p); inside(() => { X.save(); X.globalAlpha *= 0.3; GEAR.slime.crown_(f); X.restore(); if (!big(f)) return; X.save(); X.globalAlpha *= 0.72; put(-0.92, 0.42 + y, -0.3, 1, () => { orb(0, 0, 0.21, GOLD, GD); fill('#e8930f', () => circ(0, 0, 0.09)); }); put(0.86, 0.02 - y, 0.4, 1, () => { orb(0, 0, 0.17, GOLD, GD); fill('#e8930f', () => circ(0, 0, 0.07)); }); put(0.78, 0.66 + y * 0.6, 0.2, 1, () => part([[0, 0.2, 0.7], [-0.22, -0.04, 0.7], [-0.12, -0.17, 0.7], [0.12, -0.17, 0.7], [0.22, -0.04, 0.7]], -0.2, 0.2, ['#ffd0e4', '#ff6fa0', '#d42a6c'], '#8f1450', WHITE, 0.5)); X.restore(); }); } },
    /* Wood: the old king of the forest. */
    wood: { pin: [0, -1.7], horn(f, e) { const T = ['#d99a62', '#a4643a', '#74402c'], d = '#43201f', z = big(f) ? 1 : 0.62; put(e * (big(f) ? 0.62 : 0.5), big(f) ? -1.18 : -1.06, 0, e * z, () => { const M = [[0, 0.16, 0.17], [0.16, -0.3, 0.15], [0.5, -0.62, 0.13], [0.72, -1.0, 0.1], [0.66, -1.5, 0.03]]; part(limb([[0.46, -0.56, 0.1], [0.78, -0.6, 0.08], [1.0, -0.86, 0.03]]), -0.9, -0.5, T, d, '#ffd9a8', 0.4); part(limb([[0.14, -0.26, 0.11], [-0.02, -0.7, 0.09], [0.08, -1.12, 0.03]]), -1.1, -0.2, T, d, '#ffd9a8', 0.4); if (big(f)) part(limb([[0.7, -0.98, 0.09], [0.42, -1.2, 0.07], [0.36, -1.5, 0.03]]), -1.4, -0.9, T, d, '#ffd9a8', 0.4); part(limb(M), -1.5, 0.2, T, d, '#ffd9a8', 0.5); leafy(1.0, -0.84, -0.9, 0.36, 1); leafy(0.66, -1.42, -1.9, 0.38, 0); if (big(f)) { leafy(0.66, -1.42, -0.8, 0.34, 2); leafy(0.36, -1.44, -2.1, 0.3, 1); leafy(0.08, -1.06, -1.9, 0.34, 2); } }); }, back(f) { if (!big(f)) return; for (const e of [-1, 1]) for (const [x, y, a, l, i] of [[0.9, -0.62, -0.42, 0.78, 2], [0.96, -0.2, -0.1, 0.8, 0], [0.98, 0.22, 0.24, 0.82, 2], [0.9, 0.58, 0.44, 0.9, 1], [0.9, -0.42, 0.02, 0.7, 1], [0.94, 0.04, 0.3, 0.76, 1]]) put(e * x, y, 0, e, () => leafy(0, 0, a, l, i)); }, hat(f) { GEAR.wood.horn(f, -1); GEAR.wood.horn(f, 1); } },
    /* Gold: at last what it always knew: a king. */
    gilt: { pin: [-0.1, -1.9], back(f) { if (!big(f)) return; const P = [[0, 1.1], [-0.9, 1.14], [-1.74, 1.12, 0.4], [-1.72, 0.2], [-1.5, -0.8], [-0.9, -1.3], [0.7, -1.2], [1.42, -0.7], [1.76, 0.1], [1.78, 1.12, 0.4], [0.9, 1.14]]; part(P, -1.2, 1.1, ['#f2385c', '#c81848', '#8a0f46'], '#5c0838', '#ff9a9a', 1); },
      hat(f) { put(big(f) ? -0.16 : -0.3, big(f) ? -1.28 : -1.16, big(f) ? -0.05 : -0.16, big(f) ? 1 : 0.72, () => { const w = 0.86; if (big(f)) { const V = [[-0.76, -0.1], [-0.98, -0.56], [-0.7, -0.98], [-0.2, -0.96], [0, -0.84], [0.2, -0.96], [0.7, -0.98], [0.98, -0.56], [0.76, -0.1]]; part(V, -1, 0, ['#f2486c', '#c81848', '#8a0f46'], '#5c0838', '#ffb0b0', 0.9); for (const e of [-1, 1]) put(0, 0, 0, e, () => part(limb([[0.78, -0.2, 0.1], [0.94, -0.62, 0.1], [0.62, -1.0, 0.09], [0.04, -0.94, 0.08]]), -1, -0.1, GOLD, GD, GL, 0.4)); part(limb([[0, -0.1, 0.12], [0, -0.5, 0.1], [0, -0.96, 0.09]]), -1, 0, GOLD, GD, GL, 0.4); orb(0, -1.12, 0.19, GOLD, GD); if (!Q.sh) shine(-0.06, -1.19, 0.05, 0.035, -0.7); }
          const T = big(f) ? [[-0.8, 0.2, 0.14], [0, 0.26, 0.18], [0.8, 0.2, 0.14]] : [[-0.84, 0.34, 0.15], [-0.42, 0.44, 0.2], [0, 0.56, 0.22], [0.42, 0.44, 0.2], [0.84, 0.34, 0.15]], P = crown(0, -0.06, w, 0.26, 0.2, T); cast(P, '#8a3400'); part(P, -0.6, 0.1, ['#fff3b8', '#ffd044', '#ee9a14'], GD, WHITE, 0.7); if (!big(f)) for (const [u, t] of T) jewel(u * (1 + 0.1 * t) * w * 1.06, -0.06 + 0.2 * Math.sqrt(1 - u * u) - 0.28 - t, 0.09, '#ff6f8a', '#b8143c'); const F = crown(0, 0.12, w * 1.06, 0.2, 0.22, []); part(F, -0.1, 0.3, [WHITE, '#fff6ea', '#e6cfc8'], '#a87888', WHITE, 0.6); jewel(0, -0.02, 0.1, '#ff5f7c', '#b8143c'); }); },
      front(f) { if (!big(f)) return; const F = (e) => put(0, 0, 0, e, () => { const P = [[0.02, 1.12], [0.06, 0.84], [0.6, 0.8], [1.12, 0.5], [1.5, -0.02], [1.74, 0.12], [1.72, 0.5], [1.36, 0.92], [0.76, 1.14]]; cast(P, '#8a3400', 0, -0.06, 0.4); part(P, 0, 1.1, [WHITE, '#fff4ea', '#e2cacb'], '#a87890', WHITE, 0.8); if (!Q.sh) for (const [x, y, a] of [[0.5, 0.96, -0.2], [1.02, 0.8, -0.6], [1.42, 0.38, -0.9]]) fill('#6a3a52', () => oval(x, y, 0.045, 0.085, a + 1.2)); }); F(-1); F(1); put(0, 0.96, 0, 1, () => { orb(0, 0, 0.17, GOLD, GD); jewel(0, 0, 0.09, '#ff5f7c', '#b8143c'); }); } },
    /* Happy: so light that it has wings. */
    happy: { pin: [0, -1.0], wing() { const C = ['#ffffff', '#fffaf0', '#ffeac0'], d = '#eba04c'; [[0.62, 0.72, 0.2], [0.24, 0.98, 0.21], [-0.12, 1.3, 0.22], [-0.48, 1.62, 0.24], [-0.84, 1.8, 0.25]].slice(0, 5).forEach(([a, l, h]) => put(0, 0, a - 0.62, 0.9, () => part([[-0.1, -h * 0.7], [l * 0.5, -h * 1.05], [l * 0.9, -h * 0.7], [l, 0.02, 0.2], [l * 0.84, h * 0.7], [l * 0.4, h * 0.8], [-0.1, h * 0.6]], -h, h, C, d, WHITE, 0.6))); }, back(f, p) { if (Q.calm) return; const z = big(f) ? 1 : 0.8, w = 0.07 * sin(p); for (const e of [-1, 1]) put(e * (big(f) ? 0.98 : 0.92), big(f) ? 0.0 : -0.1, e * w, e * z, GEAR.happy.wing); },
      hat(f) { if (!big(f)) return; put(0.02, -1.02, 0, 1.22, () => { const P = crown(0, 0, 0.66, 0.18, 0.2, [[-0.7, 0.26, 0.2], [0, 0.5, 0.26], [0.7, 0.26, 0.2]]); cast(P, '#c03050'); part(P, -0.5, 0.2, GOLD, GD, GL, 0.6); put(0, -0.02, 0, 0.17, () => { const H = [[0, 0.95, 0.5], [-0.95, 0], [-0.75, -0.75], [-0.3, -0.75], [0, -0.42, 0.4], [0.3, -0.75], [0.75, -0.75], [0.95, 0]]; fill(Q.sh || '#ff4f7c', () => curve(H)); }); }); }, front() {}, loose(f, p) { if (big(f)) GEAR.happy.hat(f); } },
    /* Iron: a knight, visor up. */
    iron: { pin: [0, -1.2], back(f, p) { if (!big(f)) return; const w = 0.06 * sin(p), P = [[-0.1, -1.6], [-0.28, -2.1], [0.0, -2.62], [0.6, -2.82], [1.22, -2.6 + w], [1.62, -2.1 + w], [1.66, -1.5 + w, 0.6], [1.36, -1.78], [1.1, -1.5 + w, 0.6], [0.94, -1.86], [0.5, -1.96], [0.24, -1.6]]; part(P, -2.8, -1.4, ['#ffe07a', '#ffa928', '#ee5f1c'], '#a82c14', '#fff4c0', 1); },
      hat(f) { const S = ['#f4f8ff', '#b9c7e0', '#7485ad'], d = '#2c3766'; if (big(f)) { const D = [[-1.2, -0.62, 0.4], [-1.24, -1.1], [-0.98, -1.6], [-0.5, -1.9], [0, -1.98], [0.5, -1.9], [0.98, -1.6], [1.24, -1.1], [1.2, -0.62, 0.4], [0, -0.44]]; cast(D, '#141a3a'); part(D, -2, -0.5, S, d, WHITE, 1.2); part(limb([[0, -0.9, 0.14], [0, -1.5, 0.15], [0, -2.04, 0.13]]), -2, -0.9, GOLD, GD, GL, 0.5); }
        const w = big(f) ? 1.3 : 1.12, y = big(f) ? -0.5 : -0.42, h = big(f) ? 0.5 : 0.4, V = [[-w, y - h * 0.3, 0.3], [-w * 0.9, y - h * 1.05, 0.3], [0, y - h * 1.32], [w * 0.9, y - h * 1.05, 0.3], [w, y - h * 0.3, 0.3], [w * 0.62, y + 0.05], [0, y + 0.18, 0.4], [-w * 0.62, y + 0.05]]; cast(V, '#141a3a'); part(V, y - h * 1.3, y + 0.1, ['#dfe8f8', '#93a5c8', '#5b6c98'], d, WHITE, 0.9); if (!Q.sh) for (const e of [-1, 1]) for (const [x, s] of [[0.2, 0.03], [0.44, 0], [0.68, -0.04]]) { X.strokeStyle = '#28305c'; line(0.085, () => { X.moveTo(e * x * w, y - h * 0.86); X.lineTo(e * x * w * 0.96, y - h * 0.34 + s); }); } for (const e of [-1, 1]) orb(e * w * 0.93, y - h * 0.42, 0.15, GOLD, GD); },
      front(f) { if (!big(f)) return; const P = [[-1.8, 0.98], [0, 1.14], [1.8, 0.98], [1.74, 0.66], [0, 0.84], [-1.74, 0.66]]; cast(P, '#141a3a', 0, -0.06, 0.5); inside(() => { part(P, 0.7, 1.1, GOLD, GD, GL, 0.6); for (const x of [-1.2, -0.6, 0, 0.6, 1.2]) jewel(x, 0.96 - abs(x) * 0.07, 0.065, '#fff6d0', '#a8560a'); }); } },
    /* Angry: horns, held by a band that only just holds. */
    angry: { pin: [0, -0.7], horn(f, e) { const z = big(f) ? 1 : 0.6; put(e * (big(f) ? 0.88 : 0.9), big(f) ? -0.52 : -0.46, 0, e * z, () => { const P = limb([[-0.1, 0.08, 0.27], [0.3, -0.06, 0.26], [0.62, -0.36, 0.22], [0.72, -0.84, 0.16], [0.5, -1.36, 0.03]]); part(P, -1.3, 0.2, ['#ffb14a', '#fff0d0', '#e8bf98'], '#a0502c', WHITE, 0.8, () => { pool(0.52, -1.3, 0.6, '#ff5a1c', 1); }); const R = limb([[0.12, 0.3, 0.1], [0.05, 0, 0.12], [0.02, -0.3, 0.1]]); part(R, -0.3, 0.3, GOLD, GD, GL, 0.4); }); }, back(f) { GEAR.angry.horn(f, -1); GEAR.angry.horn(f, 1); },
      band(f) { const w = big(f) ? 1.12 : 1.06, y = big(f) ? -0.74 : -0.64, P = crown(0, y, w, big(f) ? 0.34 : 0.26, 0.3, big(f) ? [[0, 0.26, 0.24]] : []); cast(P, '#5a0830'); part(P, y - 0.5, y + 0.15, ['#b3a2c4', '#75638f', '#4a3a66'], '#2c1c48', '#efe2ff', 0.7); if (!Q.sh) for (const u of big(f) ? [-0.76, -0.42, 0.42, 0.76] : [-0.6, -0.2, 0.2, 0.6]) jewel(u * w, y - (big(f) ? 0.17 : 0.13) + 0.3 * Math.sqrt(1 - u * u), big(f) ? 0.085 : 0.075, '#fff0c0', '#d88a2a'); if (big(f)) jewel(0, y + 0.06, 0.16, '#ff8a3a', '#a8123c'); }, hat: null, loose(f) { GEAR.angry.back(f); GEAR.angry.band(f); },
      front(f) { GEAR.angry.band(f); } },
    /* Steam: a small sky of its own, with weather. */
    steam: { pin: [-0.1, -1.6], back(f, p) { if (!big(f)) return; const lit = max(0, sin(p * 2)) * (sin(p) > 0 ? 1 : 0.3), B = [[-1.2, -0.42, 0.62], [-0.84, -1.12, 0.58], [-0.1, -1.4, 0.62], [0.68, -1.22, 0.56], [1.26, -0.5, 0.58], [0, -0.3, 1.0]].map(([x, y, r], i) => [x, y + 0.02 * sin(p + i), r]), P = pile(B, 0, -0.5); part(P, -2, 0.2, ['#8f8ee6', '#6460c0', '#48429c'], '#2c2470', '#d0d4ff', 1.3, () => { for (const [x, y, r] of B.slice(0, 5)) pool(x - r * 0.2, y - r * 0.3, r * 0.8, '#b4b4f8', 0.6); pool(-0.5, -1.2, 0.9, '#fff0a0', Q.calm ? 0 : 0.55 * lit); }); },
      hat(f) { const L = big(f) ? [[-0.82, -1.1, -0.34, 0.86], [0.66, -1.2, 0.34, 0.8], [-0.08, -1.12, 0, 1.25]] : [[-0.2, -0.86, -0.08, 0.92]]; for (const [x, y, a, h] of L) put(x, y, a, 1, () => { const P = bolt(h); cast(P, '#6a6ac0'); part(P, -h, 0, ['#fff6b0', '#ffd23e', '#ff9a1c'], '#c05a08', WHITE, 0.6); }); } },
    /* Sad: at least it has an umbrella. */
    sad: { pin: [0.05, -1.9], back(f, p) { const z = big(f) ? 1 : 0.86, C = big(f) ? [[0.34, -2.2, 0.075], [0.78, -1.0, 0.075], [1.18, 0.1, 0.08], [1.4, 0.62, 0.085], [1.62, 0.84, 0.085], [1.84, 0.72, 0.085], [1.84, 0.5, 0.08]] : [[0.3, -2.0, 0.07], [0.72, -0.9, 0.07], [1.08, 0.1, 0.075], [1.26, 0.54, 0.08], [1.44, 0.72, 0.08], [1.62, 0.62, 0.08], [1.62, 0.44, 0.075]]; part(limb(C), -2, 0.8, ['#ffe07a', '#e8a02a', '#b8641a'], GD, GL, 0.35); }, roof(f, p) { const z = big(f) ? 1 : 0.76; put(big(f) ? 0.1 : 0.16, big(f) ? -1.46 : -1.3, (big(f) ? -0.16 : -0.14) + 0.015 * sin(p), z, () => { const N = 5, w = 1.52, h = 1.24, P = [], rib = i => -w + 2 * w * i / N; for (let i = 0; i < N; i++) { const a = rib(i), b = rib(i + 1); P.push([a, 0.06 - 0.04 * abs(i - 2.5), 0.8], [(a + b) / 2, -0.12]); } P.push([w, -0.04, 0.8], [w * 0.92, -0.5], [w * 0.6, -0.98], [0.12, -h], [-0.12, -h], [-w * 0.6, -0.98], [-w * 0.92, -0.5]); const T = ['#c3b4ff', '#8f78f4', '#5b40c8']; put(0, -h, 0, 1, () => part(limb([[0, 0.1, 0.07], [0, -0.16, 0.06], [0, -0.3, 0.03]]), -0.3, 0.1, GOLD, GD, GL, 0.3)); if (big(f)) put(0.03, -h - 0.42, 0.5, 1, () => part([[0.1, -0.24, 0.8], [-0.12, -0.18], [-0.22, 0.02], [-0.1, 0.22], [0.14, 0.24, 0.8], [0.0, 0.1], [-0.05, 0], [0, -0.12]], -0.24, 0.24, GOLD, GD, GL, 0.4)); cast(P, '#1c1070', 0, 0.12); part(P, -h, 0.1, T, '#32188e', '#ece4ff', 1.2, () => { for (const i of [1, 3]) { const a = rib(i), b = rib(i + 1); X.fillStyle = al('#fff0fa', 0.82); X.beginPath(); X.moveTo(0, -h - 0.05); X.quadraticCurveTo(a * 0.9, -h * 0.9, a, 0.2); X.lineTo(b, 0.2); X.quadraticCurveTo(b * 0.9, -h * 0.9, 0, -h - 0.05); X.fill(); } });
        for (let i = 0; i <= N; i++) { const x = rib(i), y = i === N ? -0.04 : 0.06 - 0.04 * abs(i - 2.5); if (big(f)) put(x, y + 0.03, 0.08, 1, () => { const D = [[0, -0.05, 0.6], [-0.09, 0.12], [0, 0.22], [0.09, 0.12]]; part(D, 0, 0.2, ['#e4f8ff', '#9fdcff', '#5aa8f4'], '#2a60c0', WHITE, 0.25); }); else orb(x, y, 0.07, GOLD, GD); } }); }, hat(f, p) { GEAR.sad.roof(f, p || 0); } },
    /* Scared: it went into the dark by itself, with a hood and a light. */
    scared: { pin: [1.3, -0.9], lamp(p, x, y) { put(x, y, 0.1 * sin(p), 1, () => { if (!Q.sh) pool(0, 0.42, 0.62, '#ffd45a', 0.5 + 0.1 * sin(p * 2)); X.strokeStyle = Q.sh || '#8a4a1a'; line(0.05 + (Q.halo ? Q.rw * 2 : 0), () => { X.moveTo(0, -0.05); X.lineTo(0, 0.14); }); const R = [[-0.13, 0.18, 0.4], [0, 0.08], [0.13, 0.18, 0.4], [0.25, 0.3, 0.5], [0.25, 0.62, 0.5], [0.16, 0.74, 0.4], [-0.16, 0.74, 0.4], [-0.25, 0.62, 0.5], [-0.25, 0.3, 0.5]]; part(R, 0.1, 0.74, ['#ffd86a', '#e8930f', '#a8560a'], '#6a2804', GL, 0.4); if (!Q.sh) { const G = [[-0.15, 0.32, 0.4], [0.15, 0.32, 0.4], [0.15, 0.6, 0.4], [-0.15, 0.6, 0.4]]; fill('#fff3b0', () => curve(G)); pool(0, 0.48, 0.17, WHITE, 1); } }); },
      back(f, p) { const w = big(f) ? 0.06 * sin(p) : 0, C = ['#6f62dc', '#4a3cb0', '#33287e'], d = '#1f1658', l = '#b8b0ff', P = big(f) ? [[0, 0.98], [-0.6, 1.04], [-1.26 + w, 1.06, 0.4], [-1.24, 0.2], [-1.14, -0.7], [-1.2, -1.5], [-0.86, -2.2], [-0.2, -2.56], [0.42, -2.72], [0.8, -2.6, 0.6], [0.72, -2.34], [1.06, -1.9], [1.2, -1.4], [1.14, -0.7], [1.24, 0.2], [1.26 + w, 1.06, 0.4], [0.6, 1.04]] : [[0, -0.1], [-0.96, -0.02], [-1.12, -0.5], [-1.12, -1.2], [-0.78, -1.78], [-0.2, -2.06], [0.36, -2.18], [0.66, -2.08, 0.6], [0.64, -1.9], [0.96, -1.5], [1.12, -1.1], [1.12, -0.5], [0.96, -0.02]]; if (big(f)) { part(limb([[1.12, 1.1, 0.075], [1.02, -0.4, 0.075], [0.98, -1.7, 0.07]]), -1.7, 1, ['#d99a62', '#a4643a', '#74402c'], '#43201f', '#ffd9a8', 0.3); } part(P, big(f) ? -2.6 : -2.1, big(f) ? 1 : 0, C, d, l, 1.1); },
      front(f, p) { const y = big(f) ? -0.42 : 0.0, w = big(f) ? 1.18 : 1.1, C = ['#8578ee', '#5646c4', '#3a2c90'], P = [[-w, y - 0.2, 0.3], [-w * 1.0, y + 0.2], [-w * 0.5, y + 0.44], [0, y + 0.52, 0.3], [w * 0.5, y + 0.44], [w * 1.0, y + 0.2], [w, y - 0.2, 0.3], [w * 0.5, y + 0.02], [0, y + 0.1], [-w * 0.5, y + 0.02]]; cast(P, '#5a2ca8'); part(P, y - 0.2, y + 0.5, C, '#1f1658', '#c8c0ff', 0.8); orb(0, y + 0.3, big(f) ? 0.15 : 0.12, GOLD, GD); if (big(f)) { part(limb([[1.06, 1.12, 0.07], [1.2, 0, 0.07], [1.16, -1.1, 0.07], [1.26, -1.44, 0.07], [1.46, -1.42, 0.06], [1.5, -1.24, 0.05]]), -1.5, 1, ['#e0a870', '#a4643a', '#74402c'], '#43201f', '#ffd9a8', 0.3); if (!Q.calm) GEAR.scared.lamp(p, 1.48, -1.2); } }, hat: null, loose(f, p) { if (big(f)) GEAR.scared.lamp(p, 1.3, -1.3); } },
    /* Mercury: the fool at court, who is the clever one. */
    mercury: { pin: [-0.4, -1.1], back() {}, hat(f, p) { const w = 0.03 * sin(p), A = ['#b48cff', '#7a48e0', '#4c22a4'], B = ['#8ff4e4', '#2cc4b8', '#12848e'], bell = (x, y, r) => { orb(x, y, r, GOLD, GD); if (!Q.sh) { X.strokeStyle = 'rgba(120,50,6,0.6)'; line(0.035, () => { X.moveTo(x - r * 0.6, y + r * 0.2); X.lineTo(x + r * 0.6, y + r * 0.2); }); } }; const y = big(f) ? -0.6 : -0.56; if (big(f)) { part([[-1.02, y + 0.04, 0.3], [-1.12, -1.0], [-1.4, -1.24], [-1.64 + w, -0.98, 0.6], [-1.5, -1.5], [-1.0, -1.72], [-0.44, -1.4], [-0.1, y - 0.1]], -1.7, -0.5, A, '#2c0f70', '#eadcff', 0.9); bell(-1.6 + w, -0.86, 0.15); part([[-0.7, y], [-0.62, -1.4], [-0.3, -2.0], [0.16, -2.24], [0.52, -2.1 + w, 0.6], [0.24, -1.94], [0.22, -1.5], [0.5, -1.06], [0.62, y]], -2.2, -0.5, B, '#0c5068', '#e6fffa', 0.9); bell(0.6, -2.02 + w, 0.15); }
        else { part([[-1.0, y + 0.04, 0.3], [-1.02, -0.92], [-0.86, -1.42], [-0.4, -1.76], [0.1, -1.72], [0.24, -1.46 + w, 0.6], [-0.06, -1.48], [0.1, -1.16], [0.5, y - 0.1]], -1.7, -0.4, A, '#2c0f70', '#eadcff', 0.9); bell(0.28, -1.34 + w, 0.14); }
        const P = crown(-0.08, y - 0.14, 1.0, 0.24, 0.26, []); cast(P, '#2c3666'); part(P, y - 0.2, y + 0.12, GOLD, GD, GL, 0.6); if (!Q.sh) for (const u of [-0.6, 0, 0.6]) put(-0.08 + u, y - 0.26 + 0.26 * Math.sqrt(1 - u * u), 0, 1.1, () => fill(u ? '#7a48e0' : '#2cc4b8', () => curve([[0, 0.09, 0.8], [-0.1, 0, 0.8], [0, -0.09, 0.8], [0.1, 0, 0.8]]))); },
      front(f) { if (!big(f)) return; const N = 5; for (let i = 0; i < N; i++) { const u = (i - 2) / 2, x = u * 0.84 - 0.04, y = 0.66 - 0.2 * abs(u) + 0.08; put(x, y, -u * 0.55, 1, () => { const P = [[-0.26, -0.1, 0.4], [0.26, -0.1, 0.4], [0.02, 0.34, 0.7]]; cast(P, '#2c3666'); part(P, -0.1, 0.34, i % 2 ? ['#8ff4e4', '#2cc4b8', '#12848e'] : ['#b48cff', '#7a48e0', '#4c22a4'], i % 2 ? '#0c5068' : '#2c0f70', WHITE, 0.4); orb(0.02, 0.36, 0.07, GOLD, GD); }); } } },
    /* Diamond: set in gold, as it should be. */
    diamond: { pin: [0, -1.4],
      front(f) { const w = [0, 0, 1.4, 1.6][f], g = [0, 0, -0.27, -0.3][f], dn = [0, 0, 1.36, 1.52][f], S = u => [w * (1 - u * 0.96), lerp(g, dn, u)]; for (const e of [-1, 1]) { const [a, b] = [S(0.12), S(0.45)]; put(0, 0, 0, e, () => { const P = limb([[a[0] + 0.0, a[1] - 0.22, 0.1], [a[0] + 0.03, a[1] + 0.06, 0.09], [b[0] + 0.05, b[1], 0.12], [S(0.74)[0] + 0.02, S(0.74)[1] + 0.04, 0.16], [0.1, dn + 0.06, 0.16]]); cast(P, '#3a3ab0', -0.06, 0); part(P, a[1], dn, GOLD, GD, GL, 0.6); }); if (big(f)) put(e * (w - 0.06), -0.42, e * 0.12, 1, () => { part([[0, 0.38, 0.5], [-0.27, 0.12, 0.5], [-0.27, -0.16, 0.5], [0, -0.4, 0.5], [0.27, -0.16, 0.5], [0.27, 0.12, 0.5]], -0.4, 0.38, GOLD, GD, GL, 0.5); part([[0, 0.27, 0.7], [-0.17, 0.08, 0.7], [-0.17, -0.12, 0.7], [0, -0.28, 0.7], [0.17, -0.12, 0.7], [0.17, 0.08, 0.7]], -0.28, 0.27, ['#ffd8ee', '#ff7ab8', '#c43a9c'], '#8a1a78', WHITE, 0.4); }); }
        const C = [[0, dn + 0.16, 0.5], [-0.34, dn - 0.12, 0.4], [-0.44, dn - 0.4, 0.5], [0, dn - 0.26], [0.44, dn - 0.4, 0.5], [0.34, dn - 0.12, 0.4]]; part(C, dn - 0.4, dn + 0.16, GOLD, GD, GL, 0.6); if (big(f)) jewel(0, dn - 0.08, 0.11, '#8fe0ff', '#3a5ae0'); },
      hat(f) { if (!big(f)) return; const y = -1.12, P = crown(0, y, 0.98, 0.16, 0.16, [[-0.8, 0.2, 0.14], [-0.42, 0.34, 0.18], [0, 0.42, 0.24], [0.42, 0.34, 0.18], [0.8, 0.2, 0.14]]); cast(P, '#3a3ab0'); part(P, y - 0.5, y + 0.2, GOLD, GD, GL, 0.6); for (const [u, h, r] of [[-0.42, 0.4, 0.09], [0.42, 0.4, 0.09]]) jewel(u * 1.0, y - h, r, '#ffb6e4', '#c43a9c'); put(0, y - 0.62, 0, 1, () => { const St = []; for (let i = 0; i < 8; i++) { const a = i * PI / 4 - PI / 2, r = i % 2 ? 0.16 : i % 4 ? 0.36 : 0.5; St.push([cos(a) * r, sin(a) * r, i % 2 ? 0.4 : 0.85]); } part(St, -0.5, 0.5, [WHITE, '#d8f2ff', '#8fc0ff'], '#4a58d8', WHITE, 0.6); }); }, loose(f) { if (big(f)) GEAR.diamond.hat(f); } },
  };
  /** The whole being: what is behind it, the body, what it wears. */
  function whole(k, form, p) { for (const f of layers(k, form, p)) f(); }
  /** The steps in which a being is painted, so that a large one can be painted over a few frames. The light rim goes round all of it, not round each piece. */
  function layers(k, form, p) {
    const G = GEAR[k]; if (form < 2 || !G) return [() => BODY[k](form, p)]; const own = [() => { Q.P = null; if (G.back) G.back(form, p); }, () => { Q.P = null; Q.pick = 0.01; BODY[k](form, p); Q.pick = 0; }, () => { if (G.front) G.front(form, p); }, () => { if (G.hat) G.hat(form, p); }]; if (!Q.rim || Q.sh) return own;
    const c = Q.rim; return [() => { Q.sh = Q.halo = c; for (const f of own) f(); Q.sh = Q.halo = Q.rim = ''; }, ...own, () => { Q.rim = c; }];
  }

/*END*/
  // ---------- how each is struck ----------
  const bell = (a, m, w) => { let d = (a - m) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; d /= w; return exp(-d * d); };
  /* What the end picture asks for while the blow goes on (all of it only for the moment). Q.dmg 0..1: how much of the harm is there, a little above 1 while it still swings. Q.wv [a, k]: a wave of pressure runs round the body, a: how far it has come (0: where it was struck, PI: the other side), k: how high. Q.shut: 1 its eyes are pressed shut, 2 it only blinks. */
  const harm = () => Q.dmg === undefined ? 1 : Q.dmg, wavy = a => { if (!Q.wv || !Q.wv[1]) return 1; let d = (a - Q.f) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; const u = (abs(d) - Q.wv[0]) / 0.42, v = u + 1.7; return 1 + Q.wv[1] * (exp(-u * u) - 0.6 * exp(-v * v)); };
  let seenAs = null; // the outline that was painted last, for Pal.stand
  /** A soft body that keeps the shape of what struck it. f(a): how far it reaches at angle a. */
  const struck = (f, wide = 1, n = 48) => { const P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, r = f(a) * wavy(a); let x = cos(a) * r * wide, y = sin(a) * r; const dx = x - Q.hx, dy = y - Q.hy, d = hypot(dx, dy) || 1; if (d < Q.hr) { x = Q.hx + dx / d * Q.hr; y = Q.hy + dy / d * Q.hr; } P.push([x, y]); } return seenAs = P; };
  /** The same with things thrown out of it. L: [where (from what struck it), how far, half as wide at the foot, how far the tip is swept on, y of the tip]. tip: 'fire' pointed, else round. */
  const thrown = (L, base, tip) => { const P = [], put = (a, r) => { r *= wavy(a); let x = cos(a) * r, y = sin(a) * r; const dx = x - Q.hx, dy = y - Q.hy, d = hypot(dx, dy) || 1; if (d < Q.hr) { x = Q.hx + dx / d * Q.hr; y = Q.hy + dy / d * Q.hr; } P.push([x, y]); }; const D = max(0.12, harm()), M = L.slice().sort((a, b) => a[0] - b[0]);
    M.forEach(([c, h, w, sw, dy], i) => { const a = Q.f + c, j = 0.03 * sin(Q.t * 7 + i * 2), at = (b, r, k, s) => P.push([cos(b) * r, sin(b) * r + dy * k * D, s]); h = h * D + 0.05 * sin(Q.t * 6 + i * 1.7); put(a - w, base(a - w)); at(a - w * 0.42 + sw * 0.4 + j, 1 + h * 0.52, 0.3); if (tip === 'fire') at(a + sw + j, 1 + h, 1, 0.45); else { const b = tip / (1 + h); at(a + sw - b, 1 + h * 0.93, 0.9); at(a + sw + j, 1 + h + tip * 0.5, 1); at(a + sw + b, 1 + h * 0.93, 0.9); } at(a + w * 0.42 + sw * 0.4 + j, 1 + h * 0.48, 0.3); const e = Q.f + (i + 1 < M.length ? M[i + 1][0] - M[i + 1][2] : M[0][0] - M[0][2] + TAU), b0 = a + w, n = max(1, Math.round((e - b0) / 0.2)); for (let q = 0; q < n; q++) put(b0 + (e - b0) * q / n, base(b0 + (e - b0) * q / n)); });
    return seenAs = P; };
  const bulge = (a, k, w = 0.6) => k * (bell(a, Q.f + PI / 2, w) + bell(a, Q.f - PI / 2, w)), turned = g => { X.save(); X.rotate(Q.f + PI / 2); g(); X.restore(); }; // turned: what struck it is above
  const stare = (x, y, s, p = s * 0.4) => { const c = X.fillStyle; if (Q.shut) { X.strokeStyle = c; if (Q.shut > 1) line(0.085, () => arc(x, y + s * 0.2, s * 0.8, 0.05)); else pinch(x, y, s * 0.72, x < 0 ? -1 : 1); X.fillStyle = X.strokeStyle = c; return; } fill(WHITE, () => circ(x, y, s)); fill(c, () => circ(x + Q.fx * (s - p) * 0.62, y + Q.fy * (s - p) * 0.62, p)); }, pinch = (x, y, s, e) => line(0.085, () => { X.moveTo(x + s * e, y - s * 0.75); X.lineTo(x - s * e * 0.8, y); X.lineTo(x + s * e, y + s * 0.75); });
  const flee = (x, y, g) => { X.save(); X.translate(x - Q.fx * 0.3, y * 0.4 - Q.fy * 0.3); X.fillStyle = X.strokeStyle = g; }; // the face runs from it
  const dent = (c, a) => pool(Q.hx, Q.hy, Q.hr + 0.42, c, a), bend = (P, j) => P.map(([x, y, s], i) => [x + 0.04 * sin(Q.t * 6 + i + j), y + 0.04 * sin(Q.t * 5 + i * 2 + j), s]);
  const HIT = {
    /* Jelly. It has seen worse. */
    dot(form) {
      const { t } = Q, P = struck(a => 0.99 + bulge(a, 0.15 + 0.02 * sin(t * 5)) + 0.06 * bell(a, Q.f + PI, 0.9), 1.02); COAT.dot(P, form); X.save(); X.beginPath(); curve(P); X.clip(); dent('#7f86e6', form > 1 ? 0.55 : 0.4); X.restore();
      const own = Q.body === WHITE; flee(0.02, 0.1, own ? SET.dot.i : lum(Q.body) < 0.5 ? WHITE : INK); if (Q.shut) { if (Q.shut > 1) line(0.1, () => { X.moveTo(-0.5, 0.03); X.lineTo(-0.16, 0.03); }); else pinch(-0.33, 0, 0.18, -1); } else { fill(X.fillStyle, () => circ(-0.33, 0, 0.25)); fill(own ? WHITE : Q.body, () => circ(-0.33 + Q.fx * 0.1 - 0.02, Q.fy * 0.1, 0.085)); } if (Q.shut === 1) pinch(0.36, 0, 0.18, 1); else line(0.1, () => { X.moveTo(0.2, 0.03); X.lineTo(0.54, -0.1); }); X.restore();
    },
    /* Half blown out: the flames lie flat, a little smoke, one eye shut. */
    fire(form) {
      const up = 1 - abs(Q.fx) * 0.5, P = thrown([[-2.16, 0.42, 0.3, 0.12, -0.16 * up], [-1.52, 1.0, 0.3, 0.2, -0.4 * up], [-0.96, 0.66, 0.22, 0.02, -0.3 * up], [1.08, 0.94, 0.27, -0.1, -0.42 * up], [1.66, 0.72, 0.28, -0.22, -0.3 * up], [2.24, 0.34, 0.26, -0.12, -0.12 * up]], a => 1 + bulge(a, 0.1, 0.7), 'fire');
      COAT.fire(P, form, -1.3); X.save(); X.beginPath(); curve(P); X.clip(); pool(-Q.fx * 0.3, 0.12 - Q.fy * 0.28, 1.1, '#ffc24a', 1, 1.1, 0.95); pool(-Q.fx * 0.34, 0.2 - Q.fy * 0.32, 0.78, '#fff3c2', 1); dent('#5a1038', 0.8); X.restore();
      flee(0.02, 0.18, SET.fire.i); stare(-0.3, 0, 0.225, 0.09); pinch(0.32, 0, 0.16, 1); line(0.07, () => { X.moveTo(-0.2, 0.36); X.quadraticCurveTo(-0.12, 0.27, -0.03, 0.35); X.quadraticCurveTo(0.06, 0.43, 0.14, 0.34); X.quadraticCurveTo(0.18, 0.3, 0.23, 0.33); }); X.restore();
    },
    /* A splash. It cannot believe it. */
    water(form) {
      const { t } = Q, flat = Q.hr > 1.7;
      const P = thrown(flat ? [[-2.1, 0.52, 0.3, -0.05, 0], [-1.42, 1.0, 0.33, 0, 0], [1.42, 0.9, 0.33, 0, 0], [2.06, 0.58, 0.3, 0.05, 0]] : [[-1.62, 0.66, 0.32, -0.08, 0.04], [-0.94, 1.12, 0.3, 0.02, 0], [0.92, 0.98, 0.29, 0, 0], [1.56, 0.8, 0.32, 0.08, 0.04]], a => 1 + 0.015 * sin(3 * a + t * 5) + bulge(a, 0.1, 0.7), 0.18);
      COAT.water(P, form, -1.6); X.save(); X.beginPath(); curve(P); X.clip(); dent('#1233a8', 0.7); X.restore();
      flee(0, 0.12, SET.water.i); stare(-0.32, 0, 0.27, 0.1); stare(0.31, -0.04, 0.23, 0.085); fill(SET.water.i, () => oval(0, 0.42, 0.1, 0.13 + 0.015 * sin(t * 12))); X.restore();
    },
    /* In two. Each half keeps one eye, and is offended. */
    stone(form) {
      const { t, f } = Q; let q = f - UP; while (q > PI / 2) q -= PI; while (q < -PI / 2) q += PI; q = clamp(q, -0.5, 0.5); const Z = [0.02, -4, 0.02, -0.62, -0.14, -0.3, 0.1, 0.02, -0.12, 0.36, 0.1, 0.66, -0.02, 0.9, 0, 4], D = harm();
      const wide = Q.hr > 1.7; X.save(); if (wide) { X.beginPath(); X.rect(-5, -5, 10, 10); X.arc(Q.hx, Q.hy, Q.hr, 0, TAU, true); X.clip(); }
      for (const e of [-1, 1]) { X.save(); X.rotate(q); X.translate(e * 0.13 * D, 0.98); X.rotate(e * (0.17 * D + 0.006 * sin(t * 3))); X.translate(0, -0.98); const cutAt = d => { X.beginPath(); X.moveTo(e * 5, -4); for (let i = 0; i < Z.length; i += 2) X.lineTo(Z[i] + d * e, Z[i + 1]); X.lineTo(e * 5, 4); X.closePath(); };
        X.save(); cutAt(-0.12); X.clip(); X.rotate(-q); X.beginPath(); curve(ROCK[form > 2 ? 4 : form]); X.fillStyle = '#4b4675'; X.fill(); X.restore(); X.save(); cutAt(0); X.clip(); X.rotate(-q); Q.half = 1; BODY.stone(form); X.restore(); X.rotate(-q);
        flee(0, 0.12, SET.stone.i); const low = form > 2 ? '#f4f6ff' : form > 1 ? '#3f9a5a' : '#55527c', brow = (x, y, a) => { X.save(); X.translate(x, y); X.rotate(a); X.fillStyle = low; X.beginPath(); curve([[-0.24, 0.05], [-0.19, -0.07], [0, -0.1], [0.19, -0.07], [0.24, 0.05], [0, 0.06]]); X.fill(); X.restore(); };
        if (e < 0) { stare(-0.4, 0, 0.2, 0.085); brow(-0.42, -0.27, -0.24); line(0.075, () => { X.moveTo(-0.4, 0.38); X.quadraticCurveTo(-0.3, 0.3, -0.2, 0.33); }); } else { stare(0.42, 0.03, 0.2, 0.085); brow(0.42, -0.25, -0.12); line(0.075, () => { X.moveTo(0.18, 0.36); X.quadraticCurveTo(0.32, 0.34, 0.4, 0.45); }); } X.restore(); X.restore(); }
      X.restore();
      seenAs = ROCK[form > 2 ? 4 : form].map(([x, y]) => [x * 1.24, y]);
    },
    /* Too soft. The dent keeps the exact shape of what struck it. */

  };
  /* The others are pressed by one rule: what lies towards the blow is pushed together, the sides give way, and the outline keeps the shape of what struck it. Then each does what its material does. */
  const dense = P => { const n = P.length, D = []; for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], p = P[i], b = P[(i + 1) % n], c = P[(i + 2) % n], h = (u, v, w, k) => { const dx = w[0] - u[0], dy = w[1] - u[1], l = hypot(dx, dy) || 1, q = hypot(b[0] - p[0], b[1] - p[1]) * 0.37 * (1 - (v[2] || 0)) / l * k; return [v[0] + dx * q, v[1] + dy * q]; }, e = h(a, p, b, 1), g = h(p, b, c, -1); for (let j = 0; j < 4; j++) { const t = j / 4, q = 1 - t, A = q * q * q, B = 3 * q * q * t, C = 3 * q * t * t, E = t * t * t; D.push([A * p[0] + B * e[0] + C * g[0] + E * b[0], A * p[1] + B * e[1] + C * g[1] + E * b[1]]); } } return D; };
  const REST = {}, restOf = (k, form) => { const id = k + form; if (REST[id]) return REST[id]; const old = X, q = Q; let P = null; const c = document.createElement('canvas'); c.width = c.height = 1; X = c.getContext('2d'); Q = { sh: '#000', body: WHITE, rim: '', k, mold: A => (P = P || A) }; try { BODY[k](form, 0); } finally { X = old; Q = q; } return REST[id] = P; };
  /** Presses k: soft: how far its sides give way, hug: how far it reaches round the thing. Paints it and returns its outline. */
  function press(k, form, soft = 0.3, hug = 0) {
    const R = restOf(k, form), { fx, fy, hx, hy, hr } = Q; let m0 = 9, m1 = -9; for (const [x, y] of R) { const c = x * fx + y * fy; m0 = min(m0, c); m1 = max(m1, c); } let A, B, D, tx, ty, out = null; if (MOVE[k][0]) { const n0 = max(m0, -1.45), n1 = min(m1, 1.0), b = (n1 - n0) / (m1 - m0), a = n0 - m0 * b, w = 1 + (1 - b) * soft + soft * 0.12; A = w + (b - w) * fx * fx; B = (b - w) * fx * fy; D = w + (b - w) * fy * fy; tx = a * fx; ty = a * fy; }
    else { const Y = R.map(q => q[1]), y1 = max(...Y), h = y1 - min(...Y); A = 0.96; B = 0; D = min(0.96, 2.35 / h); let m = 0; for (const [x0, y0] of dense(R)) { const x = x0 * A, y = y1 + (y0 - y1) * D; if (abs(x * -fy + y * fx) < 0.4) m = max(m, x * fx + y * fy); } const go = clamp(m - 1, -0.45, 0.6); tx = -fx * go; ty = y1 * (1 - D) - fy * go; } const det = A * D - B * B; // what is hard is pushed away, not bent
    Q.mold = P => { const O = dense(P).map(([x, y]) => { let u = A * x + B * y + tx, v = B * x + D * y + ty; if (hug) { const d = hypot(u, v) || 1, h = hug * (bell(Math.atan2(v, u), Q.f - 0.78, 0.34) + bell(Math.atan2(v, u), Q.f + 0.78, 0.34)); u += u / d * h; v += v / d * h; } if (Q.wv) { const w = wavy(Math.atan2(v, u)); u *= w; v *= w; } const dx = u - hx, dy = v - hy, d = hypot(dx, dy) || 1; if (d < hr) { u = hx + dx / d * hr; v = hy + dy / d * hr; } return [u, v]; }); out = out || O; return O.map(([u, v]) => [(D * (u - tx) - B * (v - ty)) / det, (A * (v - ty) - B * (u - tx)) / det]); };
    X.save(); X.transform(A, B, B, D, tx, ty); BODY[k](form, Q.t * 1.6); X.restore(); Q.mold = null; return seenAs = out;
  }
  const within = (P, g) => { X.save(); X.beginPath(); curve(P); X.clip(); g(); X.restore(); };
  /* Around the blow: g is painted with the thing straight above; to the sides there is room, above it there is none. */
  const some = (P, q) => { if (q >= 1) return P; let l = 0; const N = []; for (let i = 1; i < P.length; i++) l += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); l *= max(0, q); N.push(P[0]); for (let i = 1; i < P.length; i++) { const [x, y] = P[i - 1], [u, v] = P[i], d = hypot(u - x, v - y); if (d >= l) { N.push([lerp(x, u, l / d), lerp(y, v, l / d)]); break; } N.push(P[i]); l -= d; } return N; }; // a crack runs: the first part of a line
  const zig = (P, w, c) => { P = some(P, harm()); X.strokeStyle = c; X.lineJoin = 'miter'; X.lineCap = 'round'; X.lineWidth = w; X.beginPath(); P.forEach(([x, y], i) => X[i ? 'lineTo' : 'moveTo'](x, y)); X.stroke(); };
  /** The face when struck. l, r: 'wide', 'lid', 'shut' or 'glad'; m: the mouth. */
  function ouch(k, x, y, l, r, m, s = 0.23) { const c = SET[k].i; flee(x, y, c); [[-1, l], [1, r]].forEach(([e, h]) => { const u = e * 0.31, q = s * (e < 0 ? 1 : 0.9); X.fillStyle = X.strokeStyle = c; if (h === 'wide' || Q.shut === 1 && h !== 'glad') stare(u, 0, q, q * (k === 'scared' ? 0.3 : 0.4)); else if (Q.shut) stare(u, 0, q); else if (h === 'lid') { X.beginPath(); lid(u, 0.01, q * 0.82, -0.02, e * -0.06); X.fill(); } else if (h === 'shut') pinch(u + 0.02, 0, q * 0.72, e); else line(0.085, () => arc(u, 0.05, q * 0.8, -0.17)); });
    X.fillStyle = X.strokeStyle = c; const v = 0.37; if (m === 'o') fill(c, () => oval(0, v + 0.04, 0.085, 0.11 + 0.012 * sin(Q.t * 12))); else line(0.068, () => { if (m === 'line') { X.moveTo(-0.13, v); X.lineTo(0.13, v); } else if (m === 'grin') arc(0, v - 0.03, 0.17, 0.085); else if (m === 'low') arc(0, v + 0.03, 0.13, -0.05); else { X.moveTo(-0.18, v); X.quadraticCurveTo(-0.1, v - 0.09, -0.02, v); X.quadraticCurveTo(0.06, v + 0.08, 0.13, v - 0.01); X.quadraticCurveTo(0.17, v - 0.05, 0.21, v - 0.01); } }); X.restore(); }
  Object.assign(HIT, {
    /* Too soft, and proud of it. The dent stays. */
    gilt(form) { const P = press('gilt', form, 0.35), { f } = Q; within(P, () => { dent('#a84400', 0.95); if (Q.hr < 1.7) { X.strokeStyle = 'rgba(255,250,224,0.95)'; line(0.06, () => X.arc(Q.hx, Q.hy, Q.hr + 0.08, f + PI + 0.12, f + PI + 0.8)); } }); ouch('gilt', 0, 0.16, 'wide', 'lid', 'wave'); X.save(); flee(0, 0.16, SET.gilt.i); line(0.06, () => { X.moveTo(0.16, -0.25); X.lineTo(0.47, -0.19); }); X.restore(); X.restore(); },
    /* Cracks run through it from the place of the blow. */
    ice(form) { const { t } = Q, P = press('ice', form, 0.1), y0 = Q.hr - hypot(Q.hx, Q.hy); within(P, () => turned(() => { const L = [[[-0.1, y0 - 0.1], [-0.24, y0 + 0.3], [-0.08, y0 + 0.56], [-0.34, y0 + 0.98], [-0.26, 2]], [[-0.24, y0 + 0.3], [-0.62, y0 + 0.44], [-0.8, y0 + 0.86]], [[0.12, y0 - 0.1], [0.34, y0 + 0.24], [0.7, y0 + 0.3], [0.96, y0 + 0.64], [1.5, y0 + 0.7]], [[0.34, y0 + 0.24], [0.42, y0 + 0.6]]]; for (const l of L) zig(l.map(([x, y]) => [x + 0.035, y + 0.03]), 0.07, 'rgba(38,98,190,0.55)'); for (const l of L) zig(l, 0.045, WHITE); }));
      ouch('ice', 0, 0.2, 'lid', 'wide', 'line', 0.21); },
    /* It takes the thing into its arms. It likes that. */
    slime(form) { const P = press('slime', form, 0.4, Q.hr > 1.7 ? 0.18 : 0.52); within(P, () => { dent('#0a6e50', 0.7); }); ouch('slime', 0, 0.16, 'wide', 'wide', 'grin', 0.25); },
    /* It splinters where it was struck, and stays calm. */
    wood(form) { const P = press('wood', form, 0.08), y0 = Q.hr - hypot(Q.hx, Q.hy); within(P, () => { dent('#3c1420', 0.7); turned(() => { for (const [x, l, d] of [[-0.42, 0.7, -0.1], [-0.1, 0.95, 0.06], [0.3, 0.62, 0.12]]) { zig([[x, y0 - 0.2], [x + d, y0 + l * 0.5], [x + d * 0.4, y0 + l]], 0.075, '#4a1c20'); zig([[x + 0.06, y0 - 0.2], [x + d + 0.06, y0 + l * 0.46]], 0.035, '#f0c088'); } }); });
      ouch('wood', 0, 0.18, 'wide', 'lid', 'line', 0.21); },
    /* A squeeze. It thinks it is a hug. */
    happy(form) { const P = press('happy', form, 0.55); within(P, () => dent('#c81e58', 0.75)); ouch('happy', 0, 0.12, 'glad', 'glad', 'grin', 0.24); },
    /* A small dent, one spark, no comment. */
    iron(form) { const P = press('iron', form, 0.02); within(P, () => dent('#141a3a', 0.6)); ouch('iron', 0.02 + Q.fx * 0.17, 0.12 - 0.72 * Math.max(0, -Q.fy), 'lid', 'lid', 'line', 0.24); },
    /* It bursts a little. That was the wrong one to touch. */
    angry(form) { const P = press('angry', form, 0.4); within(P, () => { dent('#ffd86a', 0.95); }); ouch('angry', 0, 0.16, 'wide', 'wide', 'low', 0.21); flee(0, 0.16, '#5a0830'); for (const e of [-1, 1]) line(0.12, () => { X.moveTo(e * 0.52, -0.34); X.lineTo(e * 0.13, -0.17); }); X.restore(); },
    /* It parts, and will be back in a moment. */
    steam(form) { const { t, fx, fy, hx, hy, hr } = Q, puffs = STEAM[form].map(([x, y, r], i) => { r *= 0.92; const dx = x - hx, dy = y - hy, d = hypot(dx, dy) || 1, m = max(0, hr + r * 0.92 - d); return [x + dx / d * m * 0.8 - fy * (x * -fy + y * fx) * 0.1, y + dy / d * m * 0.8 + 0.02 * sin(t * 3 + i), r]; }), c0 = [-fx * 0.35, 0.1 - fy * 0.35], P = pile(puffs.map(([x, y, r]) => [lerp(x, c0[0], 0.12), lerp(y, c0[1], 0.12), r]), c0[0], c0[1]), O = P.map(([x, y]) => { const w = wavy(Math.atan2(y, x)); x *= w; y *= w; const dx = x - hx, dy = y - hy, d = hypot(dx, dy) || 1; return d < hr ? [hx + dx / d * hr, hy + dy / d * hr] : [x, y]; }); seenAs = O;
      turned(() => { for (const [x, y, r] of [[-1.46, -0.7, 0.3], [1.5, -0.62, 0.34], [-1.06, -1.3, 0.17], [1.2, -1.24, 0.2], [1.98, -0.2, 0.15], [-1.92, -0.26, 0.17]].map(([x, y, r]) => [x * (0.45 + 0.55 * harm()), y * (0.45 + 0.55 * harm()), r]).filter(([x, y]) => x * sin(Q.f + PI / 2) + y * cos(Q.f + PI / 2) < 0.9)) { const q = r * (1 + 0.06 * sin(t * 3 + x)), M = pile([[x, y, q], [x + q * 0.9, y + q * 0.3, q * 0.66], [x - q * 0.8, y + q * 0.35, q * 0.6]], x, y + q * 0.1, 36); flesh(M, '#f2f2fc', () => skirt(M, '#8f8fd0', 0.4, -q * 0.2, -q * 0.3, 5)); } });
      flesh(O, down(-1.3, 1.1, 0, WHITE, 0.5, '#f0f0fb', 1, '#c4c6ea'), () => { for (const [x, y, r] of puffs) { pool(x + 0.12, y + r * 0.6, r * 0.9, '#a9a8de', 0.45, 1.2, 0.7); pool(x - r * 0.16, y - r * 0.2, r * 0.9, WHITE, 0.9); } dent('#8f8fd0', 0.6); skirt(O, '#8f8fd0', 0.45, -0.24, -0.31); skirt(O, WHITE, 0.9, 0.08, 0.1, 6); }); ouch('steam', 0, 0.16, 'wide', 'wide', 'o', 0.2); },
    /* Now it really cries. */
    sad(form) { const P = press('sad', form, 0.4), { t } = Q; within(P, () => dent('#1c1070', 0.7)); ouch('sad', 0, 0.14, 'wide', 'wide', 'low', 0.25); X.save(); X.translate(-Q.fx * 0.3, 0.14 * 0.4 - Q.fy * 0.3); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const u = (t * 0.8 + i / 3 + (e > 0 ? 0.17 : 0)) % 1, x = e * (0.56 + u * 1.3), y = 0.1 - 2.5 * u + 3.1 * u * u, r = 0.15 * sin(min(1, u * 1.6 + 0.25) * PI * 0.62) * (1 - u * 0.3); fill('#bfeaff', () => circ(x, y, r)); fill(WHITE, () => circ(x - r * 0.3, y - r * 0.3, r * 0.3)); } X.restore(); },
    /* Flat, with its hem in the air. */
    scared(form) { const P = press('scared', form, 0.5); within(P, () => dent('#6a3cc0', 0.7)); ouch('scared', 0, 0.06, 'wide', 'wide', 'wave', 0.3); },
    /* It breaks into beads. They will find each other. */
    mercury(form) { const P = struck(a => 0.92 + bulge(a, 0.16, 0.6)); flesh(P, WHITE, () => { X.fillStyle = down(-1, 1, 0, WHITE, 0.4, '#e2eafa', 0.62, '#9fb4d8', 1, '#dfe8fa'); X.fillRect(-2, -2, 4, 4); X.fillStyle = glow(0, -0.9, 2.05, 0, '#18204a', 0.64, '#18204a', 0.76, '#4a5b92', 0.88, '#a3b4da', 1, '#f2f6ff'); X.beginPath(); X.moveTo(-1.4, 0.02); X.quadraticCurveTo(-0.7, 0.56, 0, 0.56); X.quadraticCurveTo(0.7, 0.56, 1.4, 0.02); X.lineTo(1.4, 1.5); X.lineTo(-1.4, 1.5); X.fill(); dent('#2a3668', 0.6); skirt(P, WHITE, 0.95, 0.08, 0.1, 6); }); shine(-0.62, -0.28, 0.17, 0.075, -0.95);
      ouch('mercury', 0, -0.35, 'wide', 'lid', 'wave', 0.21); },
    /* One clean line. It will never forgive that. */
    diamond(form) { const P = press('diamond', form, 0.04), y0 = Q.hr - hypot(Q.hx, Q.hy); within(P, () => turned(() => { const L = [[0.04, y0 - 0.3], [-0.1, y0 + 0.42], [0.34, y0 + 0.72], [0.12, y0 + 1.3], [0.3, 3]]; zig(L.map(([x, y]) => [x + 0.05, y + 0.02]), 0.1, 'rgba(60,64,190,0.65)'); zig(L, 0.055, WHITE); })); ouch('diamond', 0, 0.06, 'wide', 'lid', 'wave', 0.21); },
  });

  /* What each is made of, for the blow. give: how far it is squashed, hz and damp: how it swings back, wave: how high the pressure runs through it, w: how heavy it is (it is pushed less), bits: what flies off [picture, how many, smallest, largest (the circle is 1), how it moves].
     How bits move. solid: falls, hops, turns and lies. drop: falls and stays as a small pool. bead: hops and rolls. coin: hops, spins and lies flat. ember: a glowing one that dies on the ground. spark: a short bright line. gas: rises and is gone. rag: sails down. */
  const STUFF = {
    dot: { give: 0.3, hz: 25, damp: 7.5, wave: 0.15, w: 1, bits: [['blob', 7, 0.07, 0.15, 'drop']] },
    fire: { give: 0.26, hz: 22, damp: 9, wave: 0.12, w: 0.8, bits: [['ember', 9, 0.05, 0.12, 'ember'], ['smoke', 4, 0.16, 0.3, 'gas']], life: 'smoke' },
    water: { give: 0.34, hz: 22, damp: 6.5, wave: 0.19, w: 0.95, bits: [['drop', 11, 0.06, 0.16, 'drop']], life: 'drip' },
    ice: { give: 0.05, hz: 44, damp: 14, wave: 0, w: 1.1, bits: [['shard', 8, 0.08, 0.21, 'solid'], ['frost', 3, 0.1, 0.18, 'gas']], life: 'glint' },
    stone: { give: 0.04, hz: 46, damp: 15, wave: 0, w: 1.6, bits: [['rock', 8, 0.07, 0.2, 'solid'], ['dust', 4, 0.14, 0.24, 'gas']] },
    slime: { give: 0.36, hz: 19, damp: 5.5, wave: 0.2, w: 1, bits: [['goo', 8, 0.07, 0.17, 'drop']], life: 'drip' },
    wood: { give: 0.07, hz: 38, damp: 11, wave: 0, w: 1.15, bits: [['splint', 9, 0.13, 0.32, 'solid'], ['dust2', 2, 0.12, 0.2, 'gas']] },
    gilt: { give: 0.14, hz: 32, damp: 11, wave: 0.05, w: 1.5, bits: [['coin', 8, 0.12, 0.17, 'coin']], life: 'glint' },
    happy: { give: 0.36, hz: 21, damp: 5.5, wave: 0.17, w: 0.95, bits: [['peach', 7, 0.07, 0.14, 'drop']] },
    iron: { give: 0.02, hz: 56, damp: 18, wave: 0, w: 1.8, bits: [['spark', 12, 0.12, 0.24, 'spark'], ['bolt', 3, 0.1, 0.14, 'solid']], life: 'glint' },
    angry: { give: 0.22, hz: 27, damp: 8, wave: 0.12, w: 1.1, bits: [['lava', 6, 0.07, 0.15, 'drop'], ['ember', 6, 0.04, 0.09, 'ember']], life: 'smoke' },
    steam: { give: 0.3, hz: 14, damp: 5, wave: 0.14, w: 0.6, bits: [['gas', 8, 0.14, 0.32, 'gas']], life: 'gas' },
    sad: { give: 0.32, hz: 20, damp: 6, wave: 0.15, w: 1, bits: [['tear', 9, 0.06, 0.13, 'drop']] },
    scared: { give: 0.36, hz: 18, damp: 6, wave: 0.14, w: 0.6, bits: [['rag', 6, 0.1, 0.18, 'rag']] },
    mercury: { give: 0.3, hz: 26, damp: 6.5, wave: 0.18, w: 1.4, bits: [['bead', 9, 0.07, 0.19, 'bead']], life: 'glint' },
    diamond: { give: 0.02, hz: 50, damp: 16, wave: 0, w: 1.4, bits: [['gem', 7, 0.07, 0.18, 'solid']], life: 'glint' },
  };
  /* The pictures of the bits, about 20 in size each way from the middle, softly lit like the bodies they come from. */
  const orb_ = (c, d, e, edge) => { if (edge) { X.fillStyle = edge; circ20(20); } X.fillStyle = glow(-6, -8, 30, 0, e, 0.4, c, 1, d); circ20(edge ? 18 : 20); fill('rgba(255,255,255,0.92)', () => oval(-7, -8, 4.6, 3, -0.7)); }, cut_ = (P, F) => { X.lineJoin = 'round'; F.forEach(([c, ...I]) => { X.beginPath(); I.forEach((i, j) => X[j ? 'lineTo' : 'moveTo'](P[i][0], P[i][1])); X.closePath(); X.fillStyle = X.strokeStyle = c; X.lineWidth = 1.2; X.fill(); X.stroke(); }); };
  const rock_ = (a, b, c) => cut_([[-17, -4], [-6, -16], [10, -14], [19, -1], [11, 14], [-9, 15], [-2, -2]], [[a, 0, 1, 6], [a, 1, 2, 6], [b, 2, 3, 6], [c, 3, 4, 6], [c, 4, 5, 6], [b, 5, 0, 6]]), gem_ = (a, b, c, d) => cut_([[-8, -18], [9, -13], [16, 3], [2, 19], [-14, 8], [0, -3]], [[a, 0, 1, 5], [b, 1, 2, 5], [c, 2, 3, 5], [d, 3, 4, 5], [a, 4, 0, 5]]);
  const SHARD = {
    blob: () => orb_('#f4f5ff', '#aab4ee', WHITE), drop: () => orb_('#3f9dff', '#1a4fd0', '#a9e6ff', '#d3f1ff'), goo: () => orb_('#4fd45a', '#149a5c', '#c8ff8a', '#e4ffc0'), peach: () => orb_('#ff9a5e', '#ec4a68', '#ffe9a0', '#ffeeb8'), lava: () => orb_('#ff6a2a', '#c01640', '#ffd36a', '#ffc2b0'), tear: () => orb_('#a9dcff', '#5a86ee', WHITE), ember: () => { X.fillStyle = glow(0, 0, 24, 0, 'rgba(255,170,50,0.75)', 0.45, 'rgba(255,110,30,0.35)', 1, 'rgba(255,90,20,0)'); circ20(24); X.fillStyle = glow(0, 0, 12, 0, '#fffbe0', 0.5, '#ffd35a', 1, '#ff7a1c'); circ20(12); },
    smoke: () => cloud_('#efe6ec', '#b9a6c4'), dust: () => cloud_('#d9dbec', '#a4a6c8'), dust2: () => cloud_('#f3dfc2', '#cfa884'), frost: () => cloud_('#f4fcff', '#a9d8f4'), gas: () => cloud_('#ffffff', '#b9bbe4'),
    shard: () => gem_('#f4fdff', '#c4ecff', '#6fb4f0', '#94ceff'), gem: () => gem_(WHITE, '#c9b8ff', '#7f8cff', '#a8ecff'), rock: () => rock_('#c3c6de', '#8e90b4', '#5d5c86'), bead: () => { const q = Q; Q = { sh: '', rim: '', body: WHITE }; X.scale(1.17, 1.17); BITS.bead(); Q = q; }, spark: () => { fill('#ffe9a0', () => { X.moveTo(21, 0); X.quadraticCurveTo(8, 3.4, -21, 0); X.quadraticCurveTo(8, -3.4, 21, 0); }); fill(WHITE, () => oval(9, 0, 8, 1.5)); },
    splint: () => cut_([[-20, 1], [-7, -4.4], [12, -3], [21, 0], [9, 4], [-9, 4.6], [0, 0]], [['#ffe0ac', 0, 1, 6], ['#f0c088', 1, 2, 6], ['#d99a62', 2, 3, 6], ['#8a5034', 3, 4, 6], ['#a9683c', 4, 5, 6], ['#8a5034', 5, 0, 6]]),
    bolt: () => { fill('#39466b', () => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; X[i ? 'lineTo' : 'moveTo'](cos(a) * 19, sin(a) * 19 + 2); } X.closePath(); }); fill(down(-18, 18, 0, '#e6f0ff', 0.6, '#8fa2c6', 1, '#66789a'), () => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; X[i ? 'lineTo' : 'moveTo'](cos(a) * 18, sin(a) * 18 - 1); } X.closePath(); }); fill('#39466b', () => circ(0, -1, 8)); },
    rag: () => { fill('#a878ea', () => curve([[-19, -5, 0.3], [-4, -11], [17, -9, 0.4], [14, 2], [19, 11, 0.4], [5, 7], [-4, 13, 0.3], [-11, 6]])); fill('#efe0ff', () => curve([[-18, -6, 0.3], [-4, -12], [16, -10, 0.4], [12, 0], [15, 7, 0.4], [4, 4], [-5, 9, 0.3], [-11, 3]])); },
    ink: () => { X.fillStyle = INK; X.beginPath(); curve([[-15, -6], [-2, -16], [14, -9], [18, 5], [4, 15], [-13, 11]]); X.fill(); }, star: () => fill(WHITE, () => { for (let i = 0; i < 4; i++) { const a = i * PI / 2, b = a + PI / 4, c = a + PI / 2; if (!i) X.moveTo(22, 0); X.quadraticCurveTo(cos(b) * 3, sin(b) * 3, cos(c) * 22, sin(c) * 22); } }),
  };
  /** One bit n at x, y, r in size, in points of the screen, turned and stretched. */
  function shard(n, x, y, r, turn = 0, sx = 1, sy = 1, a = 1) { if (r < 0.4 || a < 0.01 || !SHARD[n]) return; const s = sprite('shard' + n, 52, 52, () => { const q = Q; Q = { sh: '', rim: '', body: WHITE }; try { SHARD[n](); } finally { Q = q; } }, 1.2), g = X.globalAlpha; X.globalAlpha = g * min(1, a); stamp(s, x, y, turn, sx * r / 20, sy * r / 20); X.globalAlpha = g; }
  const STAND = {};
  /** How it lies when all is over: how far it reaches to the left, to the right, up and down (the circle is 1), when the thing hr came from the angle f and is deep in it. */
  function stand(k, form, f, hr, deep) { const id = [k, form, f.toFixed(1), hr.toFixed(1), deep.toFixed(1)].join(); if (STAND[id]) return STAND[id]; const c = document.createElement('canvas'), old = X; c.width = c.height = 1; X = c.getContext('2d'); try { draw(k, 0, 0, 1 / BALL, { form, mood: 'hit', from: f, hr, deep, t: 0.8, quick: 1 }); } finally { X = old; } const P = seenAs || [[-1, -1], [1, 1]], o = { l: -9, r: -9, u: -9, d: -9, rx: [1, 0] }; for (const [x, y] of P) { o.l = max(o.l, -x); if (x > o.r) o.rx = [x, y]; o.r = max(o.r, x); o.u = max(o.u, -y); o.d = max(o.d, y); } return STAND[id] = o; }

  // ---------- small pictures: painted once, stamped many times ----------
  /* How far a body reaches: to each side, up, down. */
  const ROOM = { dot: [[1.2, 0.94, 0.98], [1.12, 1.12, 1.04], [1.53, 1.3, 1.11], [1.8, 1.33, 1.26]], fire: [[1.1, 1.7, 1.04], [1.14, 2.2, 1.08], [1.32, 2.87, 1.1], [1.77, 3.22, 1.25]], water: [[1.1, 1.56, 1.04], [1.22, 1.7, 1.04], [1.4, 2.18, 1.11], [1.85, 2.18, 1.23]], ice: [[1.04, 0.82, 1.04], [1.12, 1.18, 1.06], [1.2, 2.17, 1.1], [1.68, 3.0, 1.13]], stone: [[1.2, 0.98, 0.98], [1.24, 1.32, 1.08], [1.45, 2.32, 1.15], [1.73, 2.02, 1.16]], slime: [[1.4, 0.78, 1.04], [1.46, 1.24, 1.08], [1.67, 2.05, 1.15], [1.8, 2.72, 1.21]], wood: [[1.04, 0.98, 1.1], [1.14, 1.3, 1.16], [1.42, 2.3, 1.18], [1.97, 3.12, 1.21]], gilt: [[1.18, 1.0, 1.0], [1.22, 1.14, 1.08], [1.48, 1.87, 1.13], [1.95, 2.73, 1.26]], happy: [[1.2, 0.84, 1.02], [1.3, 1.1, 1.08], [1.67, 1.42, 1.15], [2.02, 1.75, 1.18]], iron: [[1.08, 0.42, 1.04], [1.28, 0.74, 1.06], [1.52, 1.08, 1.1], [1.8, 2.97, 1.13]], angry: [[1.2, 1.22, 1.08], [1.34, 1.42, 1.1], [1.55, 1.67, 1.16], [1.9, 2.03, 1.25]], steam: [[1.18, 0.8, 1.04], [1.4, 1.04, 1.12], [1.67, 1.92, 1.16], [1.93, 2.52, 1.21]], sad: [[1.18, 1.12, 1.34], [1.28, 1.46, 1.7], [1.43, 2.33, 1.85], [1.77, 3.32, 2.05]], scared: [[1.04, 1.0, 1.52], [1.1, 1.4, 1.52], [1.28, 2.32, 1.54], [1.87, 2.87, 1.54]], mercury: [[1.16, 0.84, 1.14], [1.28, 1.2, 1.12], [1.43, 1.93, 1.13], [1.87, 2.38, 1.23]], diamond: [[1.2, 0.94, 1.14], [1.32, 1.12, 1.28], [1.52, 1.32, 1.6], [1.95, 2.37, 1.76]] };
  const FAIR = {}; for (const k in ROOM) FAIR[k] = ROOM[k].map(([w]) => min(1, 1.53 / w)); // in a run nobody is wider than one and a half times the circle that danger meets, so every blow is seen to be fair
  const SIZES = [12, 18, 28, 44, 70], SETS = new Map(); let made = 0, clock = -1; // SIZES: of the circle, in points
  function setOf(k, form, rim, body, px, fat = 0) {
    let z = 0; while (z < SIZES.length - 1 && SIZES[z] < px * 0.96) z++; const id = k + form + z + (fat ? 'f' + fat : '') + rim + (k === 'dot' ? body : ''); let s = SETS.get(id); if (s && s.D === V.P) return s; const m = SIZES[z];
    s = { D: V.P, m, k, form, rim, body, fat, q: min(1, 190 / (m * V.P)), id: 'pal' + id, b: new Array(fat ? min(4, BEAT[k][0]) : BEAT[k][0]).fill(null), g: [], gn: 0, f: {}, j: [], jn: 0, next: 0 }; if (SETS.size > 36) SETS.delete(SETS.keys().next().value); SETS.set(id, s); return s;
  }
  const ready = (s, m) => { Q = { sh: '', body: s.body, rim: s.rim, rw: clamp(0.95 / m, 0.02, 0.1) }; X.scale(m, m); };
  function bodyOf(s, i) { if (s.b[i]) return s.b[i]; if (made > 0) for (let j = 0; j < s.b.length; j++) if (s.b[j]) return s.b[j]; made++; const [w0, u, d] = ROOM[s.k][s.form], w = w0 * (1 + 0.2 * s.fat), m = s.m; return s.b[i] = sprite(s.id + 'b' + i, w * 2 * m, (u + d) * m, () => { X.translate(0, (u - d) / 2 * m); ready(s, m); Q.fat = s.fat; whole(s.k, s.form, i / s.b.length * TAU); }, s.q); }
  const LUMPS = [[0, 0.12], [0.35, 0.18], [0.65, 0.17], [0.9, 0.1]]; // a bite on its way down: where, how thick
  function lumpOf(s, i) { if (s.g[i]) return s.g[i]; made++; const [w0, u, d] = ROOM[s.k][s.form], m = s.m, soft = 0.5 + 0.5 * EATS[s.k][0]; return s.g[i] = sprite(s.id + 'g' + i, w0 * (2 + 0.36 * soft) * (1 + 0.2 * s.fat) * m, (u + d) * m, () => { X.translate(0, (u - d) / 2 * m); ready(s, m); Q.fat = s.fat; Q.lump = [LUMPS[i][0], LUMPS[i][1] * soft]; whole(s.k, s.form, 0); }, s.q); }
  function lookOf(s, look, gx, gy, eyes = 0) { const id = (eyes ? 'e' : '') + (look === 'blink' || look === 'happy' || s.k === 'dot' || s.k === 'gilt' ? look : look + gx + gy); if (s.f[id]) return s.f[id]; made++; const m = s.m; return s.f[id] = sprite(s.id + id, 1.7 * m, 1.5 * m, () => { ready(s, m); Q.eyes = eyes; face_(s.k, s.form, look, gx, gy); }, s.q); }

  // ---------- large pictures: painted once, then only bent ----------
  /* A large being is one still picture. What flows in it (WAVES: how far to the side it is at the height y, compared with the picture) bends the picture in slices, what moves by itself (ALIVE) is laid on it, and the face is painted live.
     A new picture is painted in steps, one a frame, while an older one of the same being stands in for it; o.max: the size it will have when it has arrived, o.later: nothing is shown until it is ready. */
  const HERO = new Map(), WAVES = {
    fire: (y, p, f) => { const h0 = max(0, -y - 0.35), h = h0 / (1 + h0 * 0.35), a = [0.13, 0.17, 0.2, 0.13][f]; return -a * h * (h * 0.55 * (sin(p + y * 2.2) - sin(y * 2.2)) + 0.35 * sin(p)); }, water: (y, p, f) => { const h0 = max(0, -y - 0.35), h = h0 / (1 + h0 * 0.35), a = [0.07, 0.08, 0.1, 0.06][f]; return a * h * (h * 0.55 * (sin(p + y * 1.6) - sin(y * 1.6)) + 0.35 * sin(p)); },
    slime: (y, p) => 0.025 * max(0, 0.9 - y) * (sin(p + y * 1.6) - sin(y * 1.6)), scared: (y, p, f) => (0.012 + 0.006 * f) * (f > 1 ? clamp((y - 0.1) * 2, 0, 1) : 1) * (sin(y * 4 + p * 3) - sin(y * 4)),
  }, FLOW = { fire: -0.35, water: -0.35, slime: 0.9, scared: 1.2 }; // FLOW: below this height nothing flows
  const ALIVE = {
    fire: (f, p, back) => { if (f > 1 && !back) spark(f, p); }, water: (f, p, back) => { if (f === 2 && !back) driplet(p); },
    gilt: (f, p, back) => { const u = (p / TAU) % 1; if (f < 2 || back || u < 0.18 || u > 0.82) return; X.save(); X.beginPath(); curve(NUGGET[f]); X.clip(); sheen(u); X.restore(); },
    happy: (f, p, back) => { if (f < 2 || !back) return; const z = f > 2 ? 1 : 0.8, w = (L.flap || 0.07) * sin(p), s = own_('wing', 4, 4, GEAR.happy.wing); for (const e of [-1, 1]) put(e * (f > 2 ? 0.98 : 0.92), f > 2 ? 0 : -0.1, e * w, e * z, () => X.drawImage(s.c, -2, -2, 4, 4)); },
    scared: (f, p, back) => { if (f < 3 || back) return; const s = own_('lamp', 1.6, 2.4, () => GEAR.scared.lamp(0, 0, 0)); put(1.48, -1.2, 0.1 * sin(p), 1, () => X.drawImage(s.c, -0.8, -1.2, 1.6, 2.4)); },
    steam: (f, p, back) => { if (f > 2 && !back) bit('flash', -0.55, -1.42, 0.62, 0.5 * max(0, sin(p * 2)) * (sin(p) > 0 ? 1 : 0.3)); },
  };
  /** A piece of a large being, w wide and h high in its units. */
  const own_ = (n, w, h, f) => { const z = min(220, Q.live), m = [60, 90, 130, 180, 220].find(q => q >= z * 0.98); return sprite('own' + n + m + Q.rim, w * m, h * m, () => { const q = Q; X.scale(m, m); Q = { ...q, calm: 0 }; f(); Q = q; }, 1 / V.P); };
  let heroAt = -1, heroN = 0;
  function hero(k, form, rim, body, px, o) {
    const goal = max(px, (o.max || 0) * (o.exact ? 1 : FIT[k][form][0])), base = k + form + rim + (k === 'dot' ? body : '') + '|' + V.P, L = HERO.get(base) || []; if (!L.length) HERO.set(base, L); if (heroAt !== V.t) { heroAt = V.t; heroN = 1; }
    let s = null, any = null; for (const h of L) { if (h.m >= goal * 0.93 && h.m < goal * 1.9 && (!s || h.m < s.m)) s = h; if (!h.todo.length && (!any || h.m > any.m)) any = h; }
    if (!s && any && o.exact) s = any; // it only passes by
    if (!s) { const [w, u, d] = ROOM[k][form], m = goal, res = min(m * V.P, 1500 / max(w * 2, u + d)), c = document.createElement('canvas'); c.width = Math.ceil(w * 2 * res); c.height = Math.ceil((u + d) * res); s = { m, res, c, x: c.getContext('2d'), u, w: c.width / res, h: c.height / res, at: V.t }; const q = Q; Q = s.Q = { sh: '', body, rim, k, calm: 1, live: res, fine: clamp(m / 45, 1, 2), rw: clamp(0.95 / m, 0.02, 0.1) }; s.x.setTransform(res, 0, 0, res, c.width / 2, u * res); s.x.lineJoin = s.x.lineCap = 'round'; s.todo = layers(k, form, 0); Q = q; L.push(s); trim(); }
    if (s.todo.length) { const step = () => { const old = X, q = Q; X = s.x; Q = s.Q; try { s.todo.shift()(); } finally { X = old; Q = q; } }; if (!any && !o.later) while (s.todo.length) step(); else if (heroN > 0) { heroN--; step(); } if (s.todo.length) { s.at = V.t; s = any; } } if (s) s.at = V.t; return s;
  }
  /** Keeps the twelve that were seen last. */
  function trim() { const A = []; for (const [b, L] of HERO) for (const h of L) A.push([h, b]); if (A.length <= 12) return; A.sort((a, b) => a[0].at - b[0].at); for (const [h, b] of A.slice(0, A.length - 12)) if (h.at !== V.t) { const L = HERO.get(b); L.splice(L.indexOf(h), 1); h.c.width = h.c.height = 0; if (!L.length) HERO.delete(b); } }
  /** Shows it, bent by what flows in it. */
  function bent(s, k, form, p) {
    const f = calm ? null : WAVES[k], x = -s.w / 2, y0 = -s.u; if (!f) { X.drawImage(s.c, x, y0, s.w, s.h); return; } const y1 = min(FLOW[k], y0 + s.h), n = k === 'scared' ? 14 : k === 'slime' ? 5 : 11, H = s.c.height, r1 = Math.round((y1 - y0) * s.res);
    for (let i = 0; i < n; i++) { const a = Math.round(r1 * i / n), b = Math.round(r1 * (i + 1) / n), ya = y0 + a / s.res, yb = y0 + b / s.res, da = f(ya, p, form), db = f(yb, p, form), e = min(H, b + 1) - a, q = (db - da) / (yb - ya); X.save(); X.transform(1, 0, q, 1, da - q * ya, 0); X.drawImage(s.c, 0, a, s.c.width, e, x, ya, s.w, e / s.res); X.restore(); } if (r1 < H) X.drawImage(s.c, 0, r1, s.c.width, H - r1, x, y0 + r1 / s.res, s.w, (H - r1) / s.res);
  }

  // ---------- how it eats ----------
  /* One bite for all: the shadow is pulled out like taffy into the small mouth of the face itself, the mouth snaps shut, what was swallowed goes down as a real bulge, the body bounces. What each is made of is one clear thing that follows.
     The mouth is the same shape and colour as the line of the smile, only open: no lips, no teeth. w, h: half as wide and high when it is wide open, kind: 'd' a laugh, 'o' round, 'box' for what is hard. */
  const MOUTH = {
    dot: { w: 0.27, h: 0.3, kind: 'o', tongue: '#ff7fa6' }, fire: { w: 0.33, h: 0.31, kind: 'd', tongue: '#ff8a2e' }, water: { w: 0.28, h: 0.31, kind: 'o', tongue: '#3f8ef6' }, ice: { w: 0.28, h: 0.26, kind: 'box', tongue: '#5aa8ea' }, stone: { w: 0.33, h: 0.26, kind: 'box', tongue: '#7a72a8' }, slime: { w: 0.4, h: 0.38, kind: 'd', tongue: '#2fb864' }, wood: { w: 0.28, h: 0.27, kind: 'box', tongue: '#9a4a3a' }, gilt: { w: 0.33, h: 0.29, kind: 'd', tongue: '#d9632a' },
    happy: { w: 0.36, h: 0.33, kind: 'd', tongue: '#ff6f92' }, iron: { w: 0.32, h: 0.24, kind: 'box', tongue: '#4a5a88' }, angry: { w: 0.35, h: 0.31, kind: 'd', tongue: '#ff6a3a' }, steam: { w: 0.26, h: 0.28, kind: 'o', tongue: '#8f8fd0' }, sad: { w: 0.29, h: 0.29, kind: 'd', tongue: '#8a6cf0' }, scared: { w: 0.26, h: 0.34, kind: 'o', tongue: '#b98af0' }, mercury: { w: 0.3, h: 0.28, kind: 'd', tongue: '#7f8fc0' }, diamond: { w: 0.26, h: 0.24, kind: 'd', tongue: '#7f8cff' },
  };
  const JAW = [0.25, 0.6, 1]; // how open each of its pictures is
  /** The mouth, its middle at 0, 0. q: up to 1 wide open. */
  function jaw_(k, q) {
    const M = MOUTH[k], w = M.w * (0.7 + 0.3 * q), h = M.h * q, P = M.kind === 'o' ? egg(w, h, 0.05) : M.kind === 'box' ? chunk([[-w, -h * 0.92, 0.16], [w, -h * 0.92, 0.16], [w * 0.86, h, 0.2], [-w * 0.86, h, 0.2]]) : [[-w, -h * 0.72], [-w * 0.8, -h * 0.96], [0, -h * 0.84], [w * 0.8, -h * 0.96], [w, -h * 0.72], [w * 0.8, h * 0.3], [w * 0.4, h * 0.9], [0, h], [-w * 0.4, h * 0.9], [-w * 0.8, h * 0.3]];
    X.fillStyle = Q.k === 'dot' && Q.body !== WHITE ? (lum(Q.body) < 0.5 ? WHITE : INK) : SET[k].i; X.beginPath(); curve(P); X.fill(); X.save(); X.clip(); X.fillStyle = M.tongue; X.beginPath(); oval(0.02, h * 1.12, w * 0.66, h * 0.56); X.fill(); X.restore();
  }
  function jawOf(s, i) { return s.j[i] || (made++, s.j[i] = sprite(s.id + 'j' + i, 0.9 * s.m, 0.86 * s.m, () => { ready(s, s.m); Q.k = s.k; jaw_(s.k, JAW[i]); }, s.q)); }
  /* Little things that fly off while it eats: painted once, in points of 40. */
  const BITS = {
    gone: () => { X.fillStyle = 'rgba(8,60,70,0.55)'; circ20(17); fill('rgba(255,255,255,0.5)', () => oval(-6, -7, 4, 2.6, -0.7)); }, // what was a shadow, a clean round thing now
    moon: () => { const M = egg(15, 15, 0); part(M, -15, 15, ['#fffbe0', '#ffe08a', '#f0a860'], '#a8588a', WHITE, 24); fill('rgba(200,120,90,0.35)', () => { circ(4, 3, 3.4); circ(-4, 6, 2); circ(5, -6, 1.8); }); }, pebble: () => { const M = chunk([[-13, 8, 4], [-14, -6, 4], [0, -13, 4], [13, -5, 4], [10, 10, 4]]); part(M, -13, 10, ['#d9dbf4', '#a3a3ce', '#6a689c'], '#3c3870', WHITE, 22); }, flash: () => { X.fillStyle = glow(0, 0, 17, 0, 'rgba(255,240,160,0.95)', 0.45, 'rgba(255,240,160,0.5)', 1, 'rgba(255,240,160,0)'); circ20(17); }, firefly: () => { X.fillStyle = glow(0, 0, 20, 0, '#fffbd0', 0.22, 'rgba(255,244,140,0.95)', 0.4, 'rgba(236,255,120,0.45)', 1, 'rgba(220,255,110,0)'); circ20(20); },
    smoke: () => cloud_('#efe6ec', '#a893b4'), mist: () => cloud_('#f4fcff', '#a9d8f4'), gas: () => cloud_('#ffffff', '#b3b5dc'),
    chip: () => facet('#eafaff', '#7cc0f2'), dust: () => facet('#b9bbd8', '#68668f'), wood: () => { X.rotate(0.5); fill('#e8b67a', () => curve([[-15, 0, 0.6], [-2, -4], [15, 0, 0.6], [1, 4]])); },
    leaf: () => { X.rotate(-0.6); fill('#3f9a5a', () => curve([[-16, 0, 0.6], [-4, -8], [8, -7], [17, 0, 0.6], [8, 7], [-4, 8]])); fill('#8ddc6a', () => curve([[-15, -1, 0.6], [-4, -8], [8, -7], [17, 0, 0.6], [2, -1]])); }, flare: () => { fill('#ff5a1c', () => curve([[0, 16], [-10, 9], [-9, -3], [-1, -19, 0.6], [8, -4], [10, 8]])); fill('#ffd257', () => curve([[0, 14], [-5, 8], [-4, 1], [1, -8, 0.5], [5, 2], [5, 9]])); }, heart: () => { fill('#ff5f86', () => curve([[0, 15, 0.5], [-14, 0], [-11, -11], [-4, -11], [0, -6, 0.4], [4, -11], [11, -11], [14, 0]])); fill(WHITE, () => oval(-7, -4, 3, 2.2, -0.7)); },
    glint: () => { fill(WHITE, () => { for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? 4.4 : 18; X[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } X.closePath(); }); }, spark: () => { fill('#ffe07a', () => { for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? 4.4 : 18; X[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } X.closePath(); }); },
    drop: () => { fill('#c9f0ff', () => curve([[0, -17, 0.5], [-10, 2], [-7, 12], [0, 15], [7, 12], [10, 2]])); fill(WHITE, () => oval(-4, 4, 2.4, 4)); }, bubble: () => { X.fillStyle = 'rgba(240,255,250,0.45)'; circ20(14); fill(WHITE, () => oval(-5, -5, 3.6, 2.6, -0.7)); },
    bead: () => { const M = egg(17, 17, 0); flesh(M, WHITE, () => { X.fillStyle = X.createLinearGradient(-3, -17, 3, 17); [0, WHITE, 0.45, '#c3d0ea', 0.58, '#dfe8f8', 0.62, '#1c2450', 0.8, '#6f80b2', 1, '#eef3ff'].forEach((v, i, A) => i % 2 || X.fillStyle.addColorStop(v, A[i + 1])); X.fillRect(-20, -20, 40, 40); }); fill(WHITE, () => oval(-6, -7, 4, 2.6, -0.8)); },
    cheek: () => { X.fillStyle = glow(-3, -5, 18, 0, 'rgba(255,232,170,0.95)', 0.5, 'rgba(255,170,110,0.8)', 1, 'rgba(255,120,110,0)'); circ20(18); },
  };
  const circ20 = (r = 20) => { X.beginPath(); circ(0, 0, r); X.fill(); }, cloud_ = (a, b) => { fill(b, () => { circ(0, 1, 11); circ(-9, 5, 8); circ(9, 6, 7.5); }); fill(a, () => { circ(-1, -1, 10); circ(-9.5, 3.5, 7); circ(8, 4, 6.5); }); }, facet = (a, b) => { fill(b, () => curve([[-12, -4, 0.4], [1, -13, 0.4], [13, 0, 0.4], [3, 12, 0.4], [-9, 9, 0.4]])); fill(a, () => curve([[-11, -4, 0.4], [1, -12, 0.4], [9, -2, 0.4], [0, 5, 0.4], [-8, 5, 0.4]])); };
  const bits = {}; let bitD = 0;
  const bitOf = n => { if (bitD !== V.P) { bitD = V.P; for (const i in bits) delete bits[i]; } return bits[n] || (made++, bits[n] = sprite('palbit' + n, 52, 52, () => { const q = Q; Q = { sh: '', rim: '', body: WHITE }; BITS[n](); Q = q; })); };
  /** One of them at x, y, about r in size (in units of the being). */
  function bit(n, x, y, r, a = 1, turn = 0, tall = 1) { if (r < 0.01 || a < 0.02) return; const b = bitOf(n), g = X.globalAlpha, w = r / 17 * 26; X.globalAlpha = g * min(1, a); if (turn) { X.save(); X.translate(x, y); X.rotate(turn); X.drawImage(b.c, -w, -w * tall, w * 2, w * 2 * tall); X.restore(); } else X.drawImage(b.c, x - w, y - w * tall, w * 2, w * 2 * tall); X.globalAlpha = g; }
  /* What follows a bite, one thing for each. soft: how far it gives (a stone hardly does). Then its eyes when the mouth shuts, its eyes a moment later, and how clearly the shadow is seen inside. */
  const EATS = {
    dot: [1, 'blink', 'happy'], fire: [1, 'happy', 'happy'], water: [1.1, 'blink', 'happy', 0.8], ice: [0.6, 'blink', 'calm'], stone: [0.62, 'blink', 'happy'], slime: [1.35, 'happy', 'happy', 1], wood: [0.6, 'blink', 'happy'], gilt: [0.75, 'fierce', 'happy'], happy: [1.1, 'happy', 'happy'], iron: [0.5, 'blink', 'calm'], angry: [1, 'fierce', 'fierce'], steam: [1.2, 'blink', 'blink'], sad: [1.1, 'blink', 'tired'], scared: [1.1, 'blink', 'wide'], mercury: [1.15, 'happy', 'happy'], diamond: [0.55, 'blink', 'happy'],
  };
  const hill = (u, a, b) => u <= a || u >= b ? 0 : sin((u - a) / (b - a) * PI), ramp = (u, a, b) => clamp((u - a) / (b - a), 0, 1), smooth = u => u * u * (3 - 2 * u);
  const CUT = 0.36, swing = v => v <= 0 || v >= 1 ? 0 : exp(-2.6 * v) * cos(v * 11.5) * (1 - v); // CUT: when the mouth is shut. swing: how it comes to rest after that
  /* What the mouth, the eyes and the body do now. o: how open, x, y: where the face leans to, a: which way, u: how far the bite is, look: its eyes, px, py: the lean of the body, sq: squashed (down) or stretched, along: stretched towards a, turn, wide: rounder, down: how far a bite is on its way down, -1 if there is none. */
  const E = { on: 0, down: -1, side: 1, high: 0, low: 0 }; // side: the side the shadow comes in by. high: how much higher than usual the face sits. low: just under the mouth
  let bite = null, biteU = 1, biteT = 0, left = null; // left: the bite before this one, still on its way down
  function gulp(k, u, a) { const soft = EATS[k][0], c = cos(a), s = sin(a), v = ramp(u, CUT, 1), w = swing(v); E.sq -= 0.2 * soft * w; if (v > 0) { const back = exp(-7 * v) * (1 - v); E.px -= c * 0.13 * back; E.py -= s * 0.1 * back; } if (u > CUT && u < 0.9) E.down = (u - CUT) / (0.9 - CUT);
    if (k === 'fire') E.sq += 0.2 * hill(u, CUT + 0.08, 0.95); else if (k === 'happy' || k === 'scared') E.py -= 0.17 * hill(u, CUT + 0.12, 0.95); else if (k === 'steam') E.wide += 0.12 * hill(u, CUT, 1); else if (k === 'angry') E.turn += 0.13 * sin(v * PI * 4) * (1 - v); else if (k === 'gilt' || k === 'diamond' || k === 'wood') E.turn += 0.08 * sin(v * TAU) * (1 - v); else if (k === 'iron' || k === 'stone') E.px += 0.035 * sin(v * 40) * (1 - v) * (v > 0 ? 1 : 0); }
  function meal(k, o, t) {
    const p = o.prey && o.prey.k > 0.02 ? o.prey : null, e = o.eat && o.eat.t < 1 ? o.eat : null, b = o.burp && o.burp.t < 1 ? o.burp : null; E.on = p || e || b ? 1 : 0; E.o = E.x = E.y = E.mx = E.my = E.sq = E.along = E.turn = E.px = E.py = E.wide = 0; E.down = -1; E.look = ''; E.e = e; E.b = b; E.u = e ? max(0, e.t) : 1; E.a = 0; if (!E.on) return; const u = E.u;
    if (e && o.run) { if (left && (left.u += (t - biteT) / 0.45) >= 1) left = null; if (e !== bite) { left = t - biteT < 0.1 && biteU > CUT * 0.7 && biteU < 0.95 ? { u: max(CUT, biteU), a: bite.a || 0 } : null; bite = e; } biteU = u; biteT = t; }
    const open = (q, a, stretch) => { const c = cos(a), s = sin(a); E.a = a; E.o = q; if (abs(c) > 0.25) E.side = c < 0 ? -1 : 1; const up = max(0, -s), m = max(abs(c), up) * E.side * q; E.x = -0.24 * m; E.y = 0.04 * up * q; E.mx = 0.16 * m; E.my = 0; E.along = stretch; E.px += c * 0.1 * q; E.py += s * 0.1 * q; };
    if (p) { const w = e ? smooth(ramp(u, CUT + 0.1, 0.7)) : 1, q = smooth(ramp(p.k, 0.25, 0.95)) * w; open(q, p.a, 0.13 * q); E.sq -= 0.07 * hill(p.k, 0, 0.7) * w; E.look = k === 'angry' ? 'fierce' : k === 'scared' ? 'scared' : 'wide'; }
    if (e) { if (u < CUT) { const z = u / CUT, q = z < 0.7 ? 1 : 1 - Math.pow((z - 0.7) / 0.3, 2); open(q, e.a || 0, 0.13 + 0.15 * sin(min(1, z * 1.1) * PI)); E.along *= q; E.look = k === 'angry' ? 'fierce' : k === 'scared' ? 'scared' : 'wide'; } else if (E.o < 0.3) E.look = u < 0.66 ? EATS[k][1] : EATS[k][2]; if (left && o.run) gulp(k, left.u, left.a); gulp(k, u, e.a || 0); }
    if (b) { const v = b.t; E.wide += 0.16 * hill(v, 0, 0.36); E.sq += 0.14 * hill(v, 0.3, 0.62) - 0.06 * hill(v, 0.6, 0.85); E.o = max(E.o, 0.8 * hill(v, 0.28, 0.6)); E.look = v < 0.3 ? 'wide' : v < 0.55 ? 'blink' : k === 'angry' ? 'fierce' : k === 'scared' ? 'scared' : 'happy'; }
  }
  /** The shadow as it goes in. mx, my: the middle of the mouth, r: how big it is. Its neck bends round the outer side of the face, and the eyes move away from it: nothing ever lies across an eye. */
  const NECK = 7, way = { x: 0, y: 0, dx: 0, dy: 0 };
  function bow(v, mx, my, c, s, r) { const n = 1 - v, cx = s > 0.05 ? mx + c * 0.6 : E.side * (1.31 + 0.75 * E.high), cy = s > 0.05 ? my + s * 0.1 : my - 0.12, ex = c * (1 + r) - (s < 0 ? s * E.side * E.high * 0.45 : 0), ey = s * (1 + r + (s < 0 ? E.high : 0)); way.x = n * n * mx + 2 * n * v * cx + v * v * ex; way.y = n * n * my + 2 * n * v * cy + v * v * ey; way.dx = n * (cx - mx) + v * (ex - cx); way.dy = n * (cy - my) + v * (ey - cy); return way; }
  function swallow(k, mx, my, r) {
    const u = E.u, a = E.e.a || 0, c = cos(a), s = sin(a), see = EATS[k][3];
    if (u < CUT) { const z = u / CUT, v0 = Math.pow(1 - min(1, z * 2.6), 2) * 0.8, v1 = 1 - z * z * (0.35 + 0.65 * z), R = r * lerp(1, 0.4, z) * min(1, (1 - z) * 4); if (R < 0.02) return; const L = [], N = []; let h = 0, x = 0, y = 0; for (let i = 0; i <= NECK; i++) { const q = i / NECK; bow(lerp(v0, v1, q), mx, my, c, s, r); const l = hypot(way.dx, way.dy) || 1, w = R * (0.16 + 0.84 * q * q); x = way.x; y = way.y; h = Math.atan2(way.dy, way.dx); L.push(x + way.dy / l * w, y - way.dx / l * w); N.push(x - way.dy / l * w, y + way.dx / l * w); }
      X.fillStyle = INK; X.beginPath(); for (let i = 0; i < L.length; i += 2) X.lineTo(L[i], L[i + 1]); X.arc(x, y, R, h - PI / 2, h + PI / 2); for (let i = N.length - 2; i >= 0; i -= 2) X.lineTo(N[i], N[i + 1]); X.fill(); X.fillStyle = WHITE; X.beginPath(); for (const e of [-1, 1]) circ(x - sin(h) * e * R * 0.4, y + cos(h) * e * R * 0.4, R * 0.24); X.fill(); return; }
    if (see) { const w = ramp(u, CUT + 0.08, 0.95); bit('gone', 0.06 * sin(w * 6), E.low + 0.06 * smooth(w), 0.13 * (1 - 0.6 * w), see * min(1, w * 6) * (1 - w * w)); } // seen through its belly, well under the mouth
  }
  /** What each leaves behind, big enough to be seen in a run. */
  function crumbs(k, mx, my) {
    const u = E.u, v0 = CUT;
    if (E.e && u > v0) { const fly = (n, i, u0, u1, x0, y0, x1, y1, z, a = 1) => { const v = ramp(u, u0, u1); if (v > 0 && v < 1) bit(n, lerp(x0, x1, ease(v)), lerp(y0, y1, ease(v)) + (n === 'chip' || n === 'dust' || n === 'wood' || n === 'drop' || n === 'leaf' ? 0.5 * v * v : 0), z * (0.75 + 0.6 * sin(v * PI * 0.8)), a * min(1, (1 - v) * 2.5), n === 'smoke' || n === 'mist' || n === 'gas' ? 0 : i + v * 3); }, two = (n, x0, y0, x1, y1, z, a) => { fly(n, 0, v0, 0.94, x0, y0, x1, y1, z, a); fly(n, 2, v0 + 0.03, 1, -x0, y0 - 0.05, -x1, y1 - 0.12, z * 0.85, a); };
      if (k === 'fire') two('flare', 0.7, -0.5, 0.95, -1.35, 0.24); else if (k === 'water') two('drop', 0.8, -0.3, 1.35, -0.75, 0.18); else if (k === 'ice') two('chip', 0.85, -0.2, 1.35, -0.5, 0.17); else if (k === 'stone') two('dust', 0.9, 0.7, 1.45, 0.3, 0.17); else if (k === 'slime') two('bubble', 0.75, -0.5, 1.05, -1.15, 0.2); else if (k === 'wood') two('leaf', 0.8, -0.5, 1.3, -0.85, 0.22); else if (k === 'gilt' || k === 'diamond') { fly('glint', 0, v0, 0.9, 0.85, -0.6, 1.0, -0.8, 0.5); fly('glint', 1, v0 + 0.12, 1, -0.9, -0.2, -1.0, -0.3, 0.32); }
      else if (k === 'happy') two('heart', 0.8, -0.6, 1.1, -1.35, 0.2); else if (k === 'iron') two('spark', 0.85, -0.1, 1.35, -0.35, 0.34); else if (k === 'angry') two('smoke', 0.8, -0.4, 1.4, -0.85, 0.26, 0.95); else if (k === 'steam') two('gas', 0.9, 0.1, 1.5, -0.2, 0.28, 0.95); else if (k === 'sad') two('drop', 0.5, -0.1, 1.15, -0.35, 0.16); else if (k === 'mercury') two('bead', 0.8, -0.3, 1.3, -0.7, 0.17); else if (k === 'scared') fly('gas', 0, v0 + 0.1, 1, 0.7, -0.6, 1.1, -1.1, 0.22, 0.9); else fly('gas', 0, v0 + 0.05, 1, 0.75, -0.5, 1.15, -0.95, 0.24, 0.95); }
    if (E.b) { const v = ramp(E.b.t, 0.34, 1); if (v > 0 && v < 1) bit(k === 'fire' ? 'smoke' : k === 'ice' ? 'mist' : k === 'water' || k === 'slime' ? 'bubble' : k === 'iron' ? 'smoke' : k === 'gilt' || k === 'diamond' ? 'glint' : k === 'mercury' ? 'bead' : 'gas', mx + 0.42 + 0.62 * ease(v), my - 0.02 - 0.85 * v * v, 0.24 * (0.5 + 0.7 * sin(min(1, v * 1.3) * PI * 0.6)), min(1, (1 - v) * 2.2)); }
  }

  const MOTES = { dot: 1, stone: 1, ice: 1, wood: 1, iron: 1, diamond: 1 };
  /** The one small thing that lives round those whose body stands still, when they are fully grown. back: drawn behind the body. */
  function mote(k, t, back) {
    if (k === 'dot') { const w = t * 1.2, b = sin(w) < 0; if (b !== back) return; const x = cos(w) * 1.62, y = sin(w) * 0.44; bit('moon', 0.02 + x * 0.955 + y * 0.296, 0.2 + y * 0.955 - x * 0.296, 0.2 + 0.025 * sin(w)); return; } if (back) return;
    if (k === 'stone') bit('pebble', 0.86 + 0.05 * sin(t * 0.9), -2.0 + 0.09 * sin(t * 1.5), 0.17, 1, 0.3 * sin(t * 0.7)); else if (k === 'wood') { const g = 0.75 + 0.25 * sin(t * 5); bit('firefly', 0.75 * sin(t * 0.8), -1.9 + 0.32 * sin(t * 1.3), 0.26 * g, 1); }
    else { const n = floor(t / 1.7), v = t / 1.7 - n, g = hill(v, 0, 0.45), [x, y] = (k === 'ice' ? [[-0.05, -2.72], [0.98, -1.1], [-1.2, -1.05]] : k === 'iron' ? [[-0.72, -1.62], [1.22, -0.72], [-0.7, -1.6]] : [[0, -1.74], [-1.52, -0.5], [1.54, -0.5]])[n % 3]; bit('glint', x, y, 0.4 * g, 1, v * 1.5); }
  }

  /* Its own way to run into something: how far it goes in, how much it is pressed, how much it shakes, how far it turns, its eyes at the blow and after it. */
  const BUTT = { dot: [0.24, 0.16, 0, 0, 'blink', 'calm'], fire: [0.3, 0.12, 0, 0.1, 'happy', 'happy'], water: [0.2, 0.22, 0, 0.12, 'blink', 'wide'], ice: [0.14, 0.03, 0.03, 0.05, 'fierce', 'calm'], stone: [0.32, 0.04, 0.05, 0.1, 'fierce', 'calm'], slime: [0.16, 0.3, 0, 0.1, 'happy', 'happy'], wood: [0.2, 0.04, 0.03, 0.12, 'blink', 'calm'], gilt: [0.18, 0.08, 0, -0.12, 'fierce', 'happy'], happy: [0.28, 0.24, 0, 0.12, 'happy', 'happy'], iron: [0.12, 0, 0.05, 0, 'blink', 'calm'], angry: [0.36, 0.14, 0.04, 0.16, 'fierce', 'fierce'], steam: [-0.1, -0.16, 0, 0.06, 'blink', 'blink'], sad: [-0.14, 0.12, 0, -0.1, 'tired', 'wide'], scared: [-0.24, 0.1, 0.05, -0.12, 'blink', 'scared'], mercury: [0.2, 0.26, 0, 0.08, 'fierce', 'happy'], diamond: [0.13, 0, 0.02, 0.14, 'blink', 'happy'] };

  /** The best piece it wears, alone, for the end picture: there it is knocked off and falls to the ground. null: it wears none. x, y: its middle on the being, r: how far it reaches from there, P: points of its edge, seen from its middle, stamp: shows it. All in units of the being. */
  const PIECE = {};
  function piece(k, form) {
    const id = k + form; if (id in PIECE) return PIECE[id]; const G = GEAR[k], g = G && (G.hat || G.loose); if (!g || form < 2 || form < 3 && (k === 'happy' || k === 'scared' || k === 'diamond')) return PIECE[id] = null;
    const paint = (z, cx, cy, w, h) => { const c = document.createElement('canvas'), q = Q, old = X; c.width = Math.ceil(w * z); c.height = Math.ceil(h * z); X = c.getContext('2d', { willReadFrequently: z < 40 }); X.setTransform(z, 0, 0, z, c.width / 2 - cx * z, c.height / 2 - cy * z); X.lineJoin = X.lineCap = 'round'; Q = { t: 0, sh: '', rim: '', body: WHITE, k, rw: 0.02, P: null }; try { g(form, 0); } finally { X = old; Q = q; } return c; };
    const z = 30, N = 240, A = paint(z, 0, -1, N / z, N / z).getContext('2d').getImageData(0, 0, N, N).data, E = []; let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
    for (let y = 0; y < N; y++) { let a = -1, b = -1; for (let x = 0; x < N; x++) if (A[(y * N + x) * 4 + 3] > 130) { if (a < 0) a = x; b = x; } if (a < 0) continue; const v = (y + 0.5 - N / 2) / z - 1, l = (a - N / 2) / z, r = (b + 1 - N / 2) / z; E.push([l, v], [r, v]); x0 = min(x0, l); x1 = max(x1, r); y0 = min(y0, v); y1 = max(y1, v); }
    if (!E.length) return PIECE[id] = null; const x = (x0 + x1) / 2, y = (y0 + y1) / 2, P = E.map(([u, v]) => [u - x, v - y]), w = x1 - x0 + 0.3, h = y1 - y0 + 0.3; let c = null, cz = 0;
    return PIECE[id] = { x, y, P, r: P.reduce((m, [u, v]) => max(m, hypot(u, v)), 0), warm(px) { const q = min(px * V.P, 700 / max(w, h)); if (!c || q > cz * 1.1) c = paint(cz = q, x, y, w, h); }, stamp(u, v, px, turn) { this.warm(px); X.save(); X.translate(u, v); X.rotate(turn); X.drawImage(c, -w / 2 * px, -h / 2 * px, w * px, h * px); X.restore(); } };
  }

  // ---------- how it lives ----------
  const NAP = { dot: 9, fire: 7, water: 8, stone: 10, gilt: 8.5, ice: 11, slime: 7, wood: 12, happy: 6, iron: 12, angry: 7.5, steam: 9, sad: 8, scared: 6.5, mercury: 8, diamond: 10 }; let alert = 0, L = { look: '', x: 0, y: 0, a: 0, s: 0 };
  /** What it does when nothing happens: it breathes, it blinks, and now and then it is just itself. */
  function idle(k, t, run) {
    L.look = ''; L.x = L.y = L.a = 0; L.s = 0.014 * sin(t * (k === 'fire' ? 3.1 : k === 'stone' ? 1.1 : 1.7)); const b = (t * 0.27 + 0.4) % 1; if (b < 0.035 || (b > 0.06 && b < 0.085 && floor(t * 0.27) % 3 === 0)) L.look = 'blink'; if (run) return;
    const n = NAP[k], u = (t + 3) % n - (n - 1.6); if (u < 0) return; const v = u / 1.6, e = sin(v * PI), h = abs(sin(v * TAU)) * (1 - v * 0.4);
    if (k === 'dot') { if (v < 0.72) { L.look = 'blink'; L.s = -0.07 * ease(v / 0.72); L.a = 0.09 * ease(v / 0.72); } else { L.look = 'wide'; L.y = -0.12 * sin((v - 0.72) / 0.28 * PI); } } // it nods off, and wakes with a start
    else if (k === 'fire') { L.look = 'happy'; L.y = -0.17 * h; L.s = (h - 0.45) * 0.12; L.a = 0.1 * sin(v * TAU); } // it cannot stand still
    else if (k === 'water') { L.look = 'blink'; L.a = 0.13 * sin(v * TAU) * e; L.x = 0.1 * sin(v * TAU); L.s = -0.04 * e; } // it lets itself sway
    else if (k === 'stone') { L.look = v < 0.55 ? 'fierce' : ''; L.a = v < 0.5 ? 0.035 * sin(u * 42) * sin(v * TAU) : 0; } // it grumbles
    else if (k === 'slime') { L.look = 'happy'; L.s = 0.1 * sin(v * TAU * 3) * (1 - v); L.a = 0.05 * sin(v * TAU * 2) * (1 - v); } // it wobbles, for fun
    else if (k === 'ice') { L.look = v < 0.7 ? 'wide' : ''; L.a = 0.012 * sin(u * 46) * e; } // a shiver
    else if (k === 'wood') { L.look = 'blink'; L.a = 0.05 * e; L.s = -0.02 * e; } // it creaks and leans
    else if (k === 'happy') { L.y = -0.2 * h; L.s = (h - 0.4) * 0.14; } // it bounces
    else if (k === 'iron') { const q = v < 0.4 ? sin(v / 0.4 * PI) : 0; L.y = -0.09 * q; L.s = v > 0.4 && v < 0.6 ? -0.05 * sin((v - 0.4) / 0.2 * PI) : 0; L.look = v > 0.4 ? 'blink' : ''; } // one heavy step
    else if (k === 'angry') { L.look = 'fierce'; L.s = 0.07 * e; L.a = 0.03 * sin(u * 38) * e; } // it swells
    else if (k === 'steam') { L.y = -0.16 * e; L.s = 0.05 * e; L.x = 0.06 * sin(v * TAU); } // it nearly floats away
    else if (k === 'sad') { L.look = 'tired'; L.s = -0.075 * e; L.a = -0.04 * e; } // a sigh
    else if (k === 'scared') { L.look = 'scared'; L.y = v < 0.3 ? -0.2 * sin(v / 0.3 * PI) : 0; L.x = 0.025 * sin(u * 50); } // it heard something
    else if (k === 'mercury') { L.look = v > 0.3 && v < 0.75 ? 'fierce' : ''; L.s = -0.09 * sin(v * TAU); L.x = 0.08 * sin(v * TAU); } // it had an idea
    else if (k === 'diamond') { L.look = 'blink'; L.a = 0.1 * sin(v * TAU); } // it shows itself from both sides
    else { L.look = 'happy'; L.a = -0.07 * e; L.s = 0.04 * e; } // Gold is pleased with itself
  }

  /** o: t time. form 0..3: how grown. mood: 'hit', 'win', or one of the looks: 'happy' (it eats), 'scared', 'fierce', 'wide', 'blink', 'tired'. act 0..1: its power works. full: its ring is full, it cannot wait. wake 0..1: danger is near.
      lx, ly: where it looks (-1..1). va, vs: which way and how fast (0..1) it moves; sx, sy: instead of these, how far its material trails behind; roll: how far Stone leans.
      on: the ground, bad: the colour of danger, body: the colour of the plain dot. shade: one flat colour for a being you do not have yet; only its eyes shine.
      Eating: prey {a, k}: something to eat lies in direction a, k 0..1 how near (1: in the mouth). eat {t, a, n, r}: a bite, t 0..1 (about 0.45 s), r: how big the shadow is, in points. belly 0..1: how full. burp {t}: 0..1 (about 0.9 s), the end of a big meal. prey and eat may come together: the mouth opens again while it still swallows.
      touch {t, a}: t 0..1 (about 0.3 s), an enemy breaks on it. glance {a, k}: a short look at something nice. brace 0..1: it waits for a blow. relief {t}: 0..1 (about 0.7 s), that was close.
      run: drawn in a run (stamps). exact: the circle is exactly at x, y (always so when struck).
      Struck: from: the angle at which the thing is (default above), hr: how big the thing is (the circle is 1), deep: how far its edge is from the middle. */
  function draw(k, x, y, r, o = {}) {
    const px = r * BALL; if (px < 0.5 || !SET[k]) return; const hit = o.mood === 'hit', win = o.mood === 'win', t = o.t || 0, body = o.body || WHITE, ground = o.on || SET[k].bg, bad = o.bad || INK, form = clamp(o.form | 0, 0, 3), act = hit ? 0 : clamp(+(o.act || 0), 0, 1), rim = o.shade ? '' : rimOf(k, form, body, ground, bad), still = o.exact || hit;
    if (clock !== t) { clock = t; made = 0; } X.save(); X.translate(x, y); X.scale(px, px);
    if (hit) { const f = o.from === undefined ? UP : o.from, hr = o.hr || 0.66, d = (o.deep === undefined ? 0.67 : o.deep) + hr; Q = { t, dmg: o.dmg, wv: o.wave, shut: o.shut, sh: o.shade || '', body, rim, k, live: px * V.P, fine: o.quick ? 0.7 : clamp(px / 45, 1, 2), rw: clamp(0.95 / px, 0.02, 0.1), f, fx: cos(f), fy: sin(f), hr: hr + 0.02, hx: cos(f) * d, hy: sin(f) * d }; HIT[k](form); X.restore(); return; }
    if (!o.run && !still) { const [z, d] = FIT[k][form]; X.translate(0, d); X.scale(z, z); }
    else if (o.run) { const z = FAIR[k][form]; if (z < 1) X.scale(z, z); }
    // where it bends: the ground under it, at y = 1
    const vs = o.vs || 0, sx = clamp(o.sx === undefined ? -cos(o.va || 0) * vs : o.sx, -1.2, 1.2), sy = clamp(o.sy === undefined ? -sin(o.va || 0) * vs : o.sy, -1.2, 1.2), wake = o.wake || 0; idle(k, t, o.run || win || act || wake > 0.3 || o.shade); let up = L.y, s = L.s, a = L.a;
    meal(k, o, t); if (E.on) { up += E.py; L.x += E.px; s += E.sq * 0.9; a += E.turn; } const T = o.touch && o.touch.t < 1 ? o.touch : null, full = clamp(o.belly || 0, 0, 1); let say = '', along = E.along * (MOVE[k][0] ? 1 : 0.35), dir = E.a;
    if (full) { s = s * (1 - 0.3 * full) + 0.02 * full * sin(t * 5.2); a += 0.045 * full * sin(t * 2.6); }
    if (T && !E.on) { const [go, press, shake, turn, l0, l1] = BUTT[k], u = clamp(T.t, 0, 1), h = u < 0.25 ? u / 0.25 : Math.pow(1 - (u - 0.25) / 0.75, 2) * cos((u - 0.25) * 7), w = 1 - u, c = cos(T.a || 0), q = sin(T.a || 0); L.x += c * go * h + shake * sin(t * 80) * w; up += q * go * h; a += turn * h * (c < 0 ? -1 : 1); along = -press * h; dir = T.a || 0; say = u < 0.5 ? l0 : l1; }
    if (o.brace > 0) { const q = clamp(o.brace, 0, 1); s -= 0.09 * q; L.x += 0.012 * sin(t * 46) * q; if (!say) say = k === 'angry' || k === 'stone' || k === 'iron' ? 'fierce' : k === 'scared' ? 'scared' : 'wide'; }
    if (o.relief && o.relief.t < 1) { const u = clamp(o.relief.t, 0, 1); s += 0.07 * hill(u, 0, 0.4) - 0.08 * hill(u, 0.35, 0.9); if (!say) say = u < 0.3 ? 'wide' : u < 0.7 ? 'tired' : k === 'angry' ? 'fierce' : 'happy'; }
    if (o.full && !act) { const u = t * 1.5 % 1; if (u < 0.56) { const h = abs(sin(u / 0.56 * TAU)); up -= h * 0.2; s += (h - 0.35) * 0.13; } } // two small hops, a rest, again
    if (win) { const h = abs(sin(t * 5)); up -= h * 0.16; s += (h - 0.4) * 0.12; a += 0.05 * sin(t * 5); }
    if (up || s || a || L.x) { X.translate(L.x, 1 + up); if (a) X.rotate(a); X.scale(1 - s, 1 + s); X.translate(0, -1); }
    if (abs(along) > 0.004) { const u = cos(dir), v = sin(dir), b = 1 - along * 0.5, c = along * 1.5; X.transform(b + c * u * u, c * u * v, c * u * v, b + c * v * v, 0, 0); } if (E.wide) { X.translate(0, 0.6); X.scale(1 + E.wide, 1 - E.wide * 0.35); X.translate(0, -0.6); }
    if (act) { const z = 1 + act * (0.13 + 0.025 * sin(t * 17)); X.scale(z, z); }
    if (!MOVE[k][0]) { const q = o.roll === undefined ? cos(o.va || 0) * vs * 0.4 : o.roll; if (q) X.rotate(clamp(k === 'stone' ? q : q * 0.6, -0.7, 0.7)); }
    else { const l = hypot(sx, sy); if (l > 0.01) { const [m, h] = MOVE[k], u = sx / l, v = sy / l, e = m * l, b = 1 - e * 0.45, c = e * 1.45, lift = 1 - h * 0.32 * sy; X.translate(0, 0.3); X.transform(b + c * u * u, c * u * v, c * u * v - h * sx, (b + c * v * v) * lift, 0, 0); X.translate(0, -0.3); } }
    if (o.run) { if (wake > 0.6) alert = 1; else if (wake < 0.35) alert = 0; }
    const look = win ? 'happy' : E.on && E.look ? E.look : say ? say : LOOKS.includes(o.mood) ? o.mood : act > 0.2 ? 'fierce' : (o.run ? alert : wake > 0.6) && L.look !== 'blink' ? 'wide' : L.look || 'calm', F = FACE[k][form], G = o.glance && !E.on && !T ? o.glance : null, gk = G ? clamp(G.k === undefined ? 1 : G.k, 0, 1) : 0, lx = E.o > 0.05 ? cos(E.a) : clamp(lerp(o.lx || 0, G ? cos(G.a) : 0, gk), -1, 1), ly = E.o > 0.05 ? sin(E.a) : clamp(lerp(o.ly || 0, G ? sin(G.a) : 0, gk), -1, 1), fx = F[0] + lx * 0.2 + sx * 0.05, fy = F[1] + ly * 0.13 + sy * 0.04, [n, fps] = BEAT[k];
    if (!o.shade && (E.on || full || o.run || px < 34)) {
      const fat = full > 0.75 ? 1 : full > 0.3 ? 0.5 : 0;
      const S = setOf(k, form, rim, body, px), m = S.m, [, u, d] = ROOM[k][form], all = o.run || k === 'fire' ? n : 1, i = floor(t * fps * (1 + act * 0.5)) % all, SF = fat ? setOf(k, form, rim, body, px, fat) : S, B = E.on && E.down >= 0 && (o.run || SF.g[0]) ? lumpOf(SF, min(3, floor(E.down * 4))) : bodyOf(SF, (i < 0 ? 0 : i) % SF.b.length), J = E.o > 0.1 ? 1 : 0, hh = J ? MOUTH[k].h * E.o : 0, up_ = J ? 0.06 * E.o + max(0, F[1] + F[3] * 1.4 + hh * 2 + E.my - 0.86) : 0, ex = J ? F[0] + E.x : fx, ey = J ? F[1] + E.y - up_ : fy, C = lookOf(S, look, lx > 0.4 ? 1 : lx < -0.4 ? -1 : 0, ly > 0.4 ? 1 : ly < -0.4 ? -1 : 0, J), w = B.w / m, h = B.h / m, w2 = C.w / m, h2 = C.h / m;
      if (form > 2 && MOTES[k]) mote(k, t, true); X.drawImage(B.c, -w / 2, (d - u) / 2 - h / 2, w, h); if (form > 2 && MOTES[k]) mote(k, t, false); if (E.on) { const mx = J ? F[0] + E.mx : F[0], my = J ? F[1] - up_ + F[3] * 1.4 + hh + E.my : fy + F[3] * 1.75, r = min(0.46, max(0.2, (E.e && E.e.r || 8) / px)); E.high = max(0, -0.05 - F[1]); E.low = max(0.5, F[1] + F[3] * 1.75 + 0.27); if (E.e) swallow(k, mx, my, r); X.drawImage(C.c, ex - w2 / 2, ey - h2 / 2, w2, h2); if (J) { const N = jawOf(S, E.o < 0.4 ? 0 : E.o < 0.8 ? 1 : 2), z = E.o / JAW[E.o < 0.4 ? 0 : E.o < 0.8 ? 1 : 2], nw = N.w / m, nh = N.h / m * z; X.drawImage(N.c, mx - nw / 2, my - nh / 2, nw, nh); } crumbs(k, mx, my); }
      else X.drawImage(C.c, fx - w2 / 2, fy - h2 / 2, w2, h2);
      if ((o.belly !== undefined || o.prey) && !made && S.jn < 3) jawOf(S, S.jn++); else if ((o.belly !== undefined || o.prey) && !made && SF.gn < 4) lumpOf(SF, SF.gn++); // the mouth is ready before it is needed
      if (!made && SF.next < (fat ? SF.b.length : all)) bodyOf(SF, SF.next++); // the other frames are painted one by one, before they are needed; small pictures on the pages have one frame, and live by bending
    } else {
const z = o.exact ? 1 : FIT[k][form][0], q = px * z, p = t * fps / n * TAU, live = form > 2 && MOTES[k]; Q = { sh: o.shade || '', body, rim, k, live: q * V.P, fine: clamp(px / 45, 1, 2), rw: clamp(0.95 / px, 0.02, 0.1) };
      if (o.shade) whole(k, form, p); else { const me = Q, s = hero(k, form, rim, body, q, o), up = ALIVE[k]; Q = me; if (!s) { X.restore(); return false; } if (live) mote(k, t, true); if (up) up(form, p, true); bent(s, k, form, p); if (up) up(form, p, false); if (live) mote(k, t, false); }
      X.translate(fx, fy); if (o.flat) { X.restore(); return; } if (Q.sh) { Q.sh = mix(Q.sh, lum(Q.sh) > 0.6 ? INK : WHITE, 0.75); face_(k, form, 'calm', lx, ly); } else face_(k, form, look, lx, ly);
    }
    X.restore();
  }
  return { draw, stand, piece, stuff: STUFF, shard, on, BALL, ink: k => SET[k].c, bg: k => SET[k].bg, deep: k => SET[k].d, light: k => SET[k].e };
})();
