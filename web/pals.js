"use strict";
/* The sixteen beings you can be. Each is one soft body made of one material, softly lit from the upper left, with a tiny face. It grows up through four forms: baby, young, strong, legend. What changes is its build, its posture, its look and how rich its material is; nothing is ever stuck on.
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
  const FIT = { dot: [[0.86, 0.37], [0.94, 0.22], [0.96, 0.16], [0.95, 0.02]], fire: [[0.84, 0.32], [0.8, 0.34], [0.74, 0.39], [0.7, 0.42]], water: [[0.84, 0.32], [0.88, 0.28], [0.84, 0.3], [0.82, 0.29]], stone: [[0.86, 0.39], [0.9, 0.26], [0.86, 0.25], [0.86, 0.23]], gilt: [[0.88, 0.33], [0.9, 0.25], [0.86, 0.26], [0.82, 0.27]], ice: [[0.86, 0.33], [0.9, 0.26], [0.88, 0.24], [0.8, 0.3]], slime: [[0.86, 0.32], [0.88, 0.26], [0.86, 0.23], [0.82, 0.23]], wood: [[0.86, 0.27], [0.88, 0.19], [0.88, 0.17], [0.84, 0.2]], happy: [[0.88, 0.32], [0.9, 0.25], [0.88, 0.22], [0.86, 0.2]], iron: [[0.88, 0.3], [0.88, 0.28], [0.86, 0.27], [0.84, 0.27]], angry: [[0.92, 0.22], [0.92, 0.2], [0.88, 0.19], [0.86, 0.14]], steam: [[0.94, 0.27], [0.94, 0.24], [0.9, 0.22], [0.86, 0.22]], sad: [[0.86, 0.12], [0.84, 0.02], [0.8, 0.0], [0.78, -0.04]], scared: [[0.88, 0.02], [0.86, 0.04], [0.82, 0.1], [0.76, 0.18]], mercury: [[0.88, 0.22], [0.9, 0.2], [0.88, 0.22], [0.84, 0.24]], diamond: [[0.92, 0.17], [0.88, 0.09], [0.84, 0.02], [0.8, -0.05]] };

  const lum = c => { const [r, g, b] = rgb(c); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; }, far = (a, b) => { const p = rgb(a), q = rgb(b); return hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); }, al = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
  /** The colour of the bits that fly off k: its own, unless danger or the ground looks like it. */
  const on = (k, ground, bad = INK, body = WHITE) => { if (k === 'dot') return body; const c = SET[k].c; return far(c, bad) > 110 && far(c, ground) > 60 ? c : body; };
  /* A thin light rim, only where the body would be lost. Asked for every frame, so it is remembered. */
  const EDGE = { fire: ['#ff6a22', '#f4452a', '#e8362a', '#d42a3a'], stone: ['#8e90b4', '#8587ae', '#77759f', '#6a6796'], water: ['#2f8dfa', '#2a80f5', '#2470ee', '#1f5fe0'], gilt: ['#ffbf24', '#f9b01c', '#f2a013', '#e8930f'], dot: [WHITE, WHITE, WHITE, WHITE] };
  const rims = {}; function rimOf(k, form, body, ground, bad) { const id = k + form + body + ground + bad; if (id in rims) return rims[id]; const c = k === 'dot' ? body : EDGE[k] ? EDGE[k][form] : SET[k].c; return rims[id] = far(c, ground) < (k === 'dot' ? 70 : 92) || (k !== 'dot' && far(c, bad) < 92) ? (lum(ground) > 0.72 ? (k === 'dot' ? INK : SET[k].i) : SET[k].h) : ''; }

  // ---------- soft shapes and soft light ----------
  let Q = null; // what is being drawn now
  /** A closed soft line through points [x, y, s]. s: 0 round, 1 a corner. */
  function curve(P, X_ = X) { const n = P.length, H = []; for (let i = 0; i < n; i++) { const a = P[(i + n - 1) % n], p = P[i], b = P[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, k = 0.37 * (1 - (p[2] || 0)), u = hypot(p[0] - a[0], p[1] - a[1]) * k / l, v = hypot(b[0] - p[0], b[1] - p[1]) * k / l; H.push([p[0] - dx * u, p[1] - dy * u, p[0] + dx * v, p[1] + dy * v]); }
    X_.moveTo(P[0][0], P[0][1]); for (let i = 0; i < n; i++) { const j = (i + 1) % n; X_.bezierCurveTo(H[i][2], H[i][3], H[j][0], H[j][1], P[j][0], P[j][1]); } X_.closePath(); }
  const circ = (x, y, r) => { X.moveTo(x + r, y); X.arc(x, y, max(0, r), 0, TAU); }, oval = (x, y, a, b, q = 0) => { X.moveTo(x + a * cos(q), y + a * sin(q)); X.ellipse(x, y, a, b, q, 0, TAU); };
  /** An egg: w wide, h high, nar: how much narrower the top is, y its middle, sq: how flat it sits. */
  const egg = (w, h, nar, y = 0, sq = 0, lean = 0) => { const P = []; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, s = sin(a), c = cos(a); P.push([c * w * (1 + nar * s) - lean * s, y + s * h * (s > 0 ? 1 - sq * abs(s) : 1)]); } return P; };
  const down = (y0, y1, ...S) => { const g = X.createLinearGradient(-0.25, y0, 0.25, y1); for (let i = 0; i < S.length; i += 2) g.addColorStop(S[i], S[i + 1]); return g; }, glow = (x, y, r, ...S) => { const g = X.createRadialGradient(x, y, 0, x, y, r); for (let i = 0; i < S.length; i += 2) g.addColorStop(S[i], S[i + 1]); return g; };
  const fill = (c, f) => { X.beginPath(); f(); X.fillStyle = c; X.fill(); }, pool = (x, y, r, c, a = 1, sx = 1, sy = 1) => { X.save(); X.translate(x, y); X.scale(sx, sy); X.fillStyle = glow(0, 0, r, 0, al(c, a), 0.45, al(c, a * 0.55), 1, al(c, 0)); X.fillRect(-r, -r, r * 2, r * 2); X.restore(); }; // pool: soft light or shade
  /** Soft light or shade along the edge that turns away from dx, dy: everything outside the same outline, moved step by step. Only inside a clip. */
  const skirt = (P, c, a, dx, dy, n = 9) => { if (Q.fine) n = Math.round(n * Q.fine); const O = new Path2D(); O.rect(-6, -6, 12, 12); curve(P, O); X.fillStyle = al(c, 1 - Math.pow(1 - a, 1.7 / n)); const x = dx / n, y = dy / n; for (let i = 1; i <= n; i++) { X.translate(x, y); X.fill(O, 'evenodd'); } X.translate(-dx, -dy); };
  const KEPT = new Map(), STILL = new Set(); let sheet = null, sheetX = null; // KEPT: the light inside bodies that never change (STILL)
  /** One body: its outline P, its colour, and what is painted inside. */
  function flesh(P, c, g) { X.beginPath(); curve(P); if (Q.rim && !Q.sh) { X.lineJoin = 'round'; X.strokeStyle = Q.rim; X.lineWidth = Q.rw * 2; X.stroke(); } X.fillStyle = Q.sh || c; X.fill(); if (Q.sh || !g) return;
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
    dot: [[0.02, 0.26, 0.4, 0.2, 0.36], [0.02, 0.12, 0.34, 0.205, 0.5], [0.03, -0.1, 0.29, 0.19, 0.52], [0.02, -0.06, 0.26, 0.18, 0.5]],
    fire: [[0, 0.32, 0.36, 0.155, 1], [0, 0.28, 0.31, 0.15, 0.86], [0, 0.22, 0.27, 0.15, 0.74], [0, 0.16, 0.26, 0.16, 0.78]],
    water: [[0, 0.24, 0.36, 0.23, 1], [0, 0.2, 0.33, 0.235, 0.9], [0, 0.18, 0.3, 0.225, 0.8], [-0.04, 0.2, 0.29, 0.215, 0.7]],
    stone: [[0, 0.12, 0.36, 0.2, 0.62], [0, 0.14, 0.33, 0.2, 0.6], [0, 0.22, 0.31, 0.195, 0.58], [-0.04, 0.16, 0.29, 0.18, 0.56]],
    gilt: [[0, 0.18, 0.35, 0.18, 0.5], [0, 0.14, 0.33, 0.185, 0.48], [-0.06, 0.02, 0.32, 0.195, 0.47], [-0.12, -0.06, 0.33, 0.21, 0.46]],
    ice: [[-0.06, 0.36, 0.34, 0.16, 0.62], [-0.08, 0.24, 0.32, 0.165, 0.58], [-0.06, 0.04, 0.3, 0.165, 0.54], [-0.04, -0.2, 0.29, 0.17, 0.5]],
    slime: [[0, 0.2, 0.34, 0.21, 1], [0, 0.0, 0.33, 0.23, 1], [0, -0.16, 0.32, 0.235, 1], [0, -0.4, 0.31, 0.24, 1]],
    wood: [[0, 0.3, 0.34, 0.155, 0.6], [0, 0.18, 0.33, 0.16, 0.55], [0, 0.16, 0.32, 0.165, 0.5], [0, 0.12, 0.32, 0.17, 0.46]],
    happy: [[0, 0.2, 0.36, 0.17, 1], [0, 0.14, 0.35, 0.18, 1], [0, 0.04, 0.35, 0.19, 1], [0, 0.0, 0.36, 0.2, 1]],
    iron: [[0.04, 0.32, 0.32, 0.165, 0.58], [0.05, 0.2, 0.32, 0.18, 0.54], [0.06, 0.1, 0.33, 0.195, 0.5], [0.07, 0.02, 0.34, 0.21, 0.48]],
    angry: [[0, 0.16, 0.34, 0.19, 0.7], [0, 0.14, 0.32, 0.195, 0.66], [0, 0.12, 0.3, 0.2, 0.64], [0, 0.12, 0.29, 0.2, 0.62]],
    steam: [[0, 0.3, 0.34, 0.15, 0.5], [0, 0.22, 0.32, 0.155, 0.5], [0, 0.2, 0.31, 0.16, 0.5], [0, 0.18, 0.3, 0.165, 0.5]],
    sad: [[-0.02, 0.18, 0.35, 0.22, 0.76], [-0.02, 0.12, 0.34, 0.235, 0.72], [-0.02, 0.1, 0.34, 0.25, 0.68], [-0.02, 0.08, 0.35, 0.265, 0.66]],
    scared: [[0, -0.12, 0.35, 0.265, 1], [0, -0.4, 0.35, 0.285, 1], [0, -0.74, 0.35, 0.31, 1], [0, -1.12, 0.36, 0.335, 1]],
    mercury: [[0, 0.04, 0.34, 0.17, 0.52], [-0.12, -0.1, 0.32, 0.175, 0.5], [-0.16, -0.14, 0.32, 0.18, 0.48], [-0.08, -0.2, 0.32, 0.19, 0.46]],
    diamond: [[0, 0.02, 0.32, 0.16, 0.5], [0, 0.02, 0.3, 0.165, 0.46], [0, 0.0, 0.3, 0.17, 0.44], [0, 0.0, 0.3, 0.175, 0.42]],
  };
  /* The others: how the lids slant, what the mouth does. eye: 'lid' dark, 'ball' white, 'shut' asleep, 'glad' laughing. */
  const MIEN = { ice: ['lid', -0.05, 'flat'], slime: ['ball', 0, 'silly'], wood: ['lid', -0.14, 'soft'], happy: ['glad', 0, 'grin'], iron: ['lid', 0, 'line'], angry: ['ball', 0.5, 'grr'], steam: ['shut', 0, 'soft'], sad: ['ball', -0.36, 'low'], scared: ['ball', 0, 'shake'], mercury: ['lid', 0.24, 'sly'], diamond: ['lid', 0.1, 'sly'] };
  function mien(k, form, look, gx, gy, c, s, g, op) {
    let [eye, lean, mouth] = MIEN[k]; if (look === 'fierce') lean = 0.46; if (look === 'tired') lean = min(lean, -0.24); X.fillStyle = X.strokeStyle = c; const glad = look === 'happy' || (eye === 'glad' && look !== 'fierce' && look !== 'scared' && look !== 'tired'), shut = look === 'blink' || (eye === 'shut' && (look === 'calm' || look === 'blink'));
    if (glad || shut) line(s * 0.44, () => { const h = glad ? -0.8 : 0.34, y = glad ? s * 0.3 : 0; arc(-g, y, s, h * s); arc(g, y, s, h * s); });
    else if (eye === 'ball') { const tiny = k === 'scared' || look === 'scared'; for (const e of [-1, 1]) { const q = s * (k === 'slime' && e > 0 ? 0.76 : 1), y = k === 'slime' && e > 0 ? -0.05 : 0, d = q * (op * 2 - 1), p = q * (tiny ? 0.36 : 0.56), u = gx * (q - p) * 0.75 + (k === 'slime' ? -e * q * 0.16 : 0), v = gy * (q - p) * 0.6 + q * (k === 'sad' ? 0.2 : 0.06), l = -e * lean; fill(WHITE, () => lid(e * g, y, q, d, l)); fill(c, () => lid(e * g + u, y + v, p, d + v * cos(l) - u * sin(l), l)); if (!tiny && op > 0.6) fill(WHITE, () => circ(e * g + u - p * 0.3, y + v - p * 0.32, p * 0.28)); }
      if (k === 'angry' && !Q.sh) { X.fillStyle = '#5a0830'; for (const e of [-1, 1]) { X.save(); X.translate(e * g * 1.02, -s * 0.86); X.rotate(e * -0.42); const h = 0.075 + form * 0.012; X.beginPath(); curve([[-s * 1.3, h * 0.5], [-s * 1.0, -h], [0, -h * 1.2], [s * 1.0, -h], [s * 1.3, h * 0.5], [0, h * 0.8]]); X.fill(); X.restore(); } X.fillStyle = c; }
      if (k === 'sad' && !Q.sh && look !== 'fierce') { const x = -g - s * 0.5, y = s * 1.5; fill('#c9f0ff', () => { X.moveTo(x, y - 0.15); X.quadraticCurveTo(x + 0.13, y + 0.06, x, y + 0.1); X.quadraticCurveTo(x - 0.13, y + 0.06, x, y - 0.15); }); X.fillStyle = c; } }
    else { const d = s * (op * 2 - 1); fill(c, () => { lid(-g, 0, s, d, lean); lid(g, 0, s, d, -lean); }); }
    if (look === 'scared' && mouth !== 'shake') { fill(c, () => oval(0, s * 1.75 + 0.05, 0.065, 0.085)); return; } if (look === 'tired') mouth = 'low'; if (look === 'happy' && mouth !== 'silly') mouth = 'grin';
    X.fillStyle = X.strokeStyle = c; const y = s * 1.75; line(0.06, () => {
      if (mouth === 'silly') return; if (mouth === 'soft') arc(0, y - 0.02, 0.085, 0.035); else if (mouth === 'flat') { X.moveTo(-0.08, y); X.lineTo(0.08, y - 0.01); } else if (mouth === 'line') { X.moveTo(-0.13, y + 0.03); X.lineTo(0.13, y + 0.03); } else if (mouth === 'grin') arc(0, y - 0.04, 0.17, 0.085); else if (mouth === 'grr') arc(0, y + 0.07, 0.12, -0.045); else if (mouth === 'low') arc(0.02, y - 0.01, 0.085, -0.04);
      else if (mouth === 'shake') { X.moveTo(-0.12, y - 0.02); X.quadraticCurveTo(-0.08, y - 0.08, -0.04, y - 0.02); X.quadraticCurveTo(0, y + 0.04, 0.04, y - 0.02); X.quadraticCurveTo(0.08, y - 0.08, 0.12, y - 0.02); } else { X.moveTo(-0.1, y); X.quadraticCurveTo(0.06, y + 0.07, 0.15, y - 0.06); } });
    if (mouth === 'silly') {  line(0.06, () => { X.moveTo(-0.22, y - 0.03); X.quadraticCurveTo(0.06, y + 0.16, 0.25, y - 0.14); }); }
    if ((k === 'diamond' || k === 'mercury') && form && (look === 'calm' || look === 'blink')) line(0.05, () => arc(g + 0.02, -s * 1.4, s * 0.8, -0.028));
  }
  const LOOKS = ['calm', 'blink', 'wide', 'fierce', 'happy', 'scared', 'tired'];
  /** The face, its middle at 0, 0. look: calm, blink, wide, fierce, happy or scared. gx, gy: where the pupils go. */
  function face_(k, form, look, gx = 0, gy = 0) {
    const [, , g, s0, open] = FACE[k][form], c = Q.sh ? Q.sh : k === 'dot' && Q.body !== WHITE ? (lum(Q.body) < 0.5 ? WHITE : INK) : SET[k].i, balls = 'water stone slime angry sad scared'.includes(k), s = s0 * (look === 'wide' ? 1.08 : look === 'scared' ? 1.16 : 1), op = look === 'calm' ? open : look === 'wide' ? min(1, open + 0.28) : look === 'fierce' ? 0.6 : look === 'scared' ? 1 : look === 'tired' ? 0.34 : 0.1;
    if (MIEN[k]) return mien(k, form, look, gx, gy, c, s, g, op);
    const lean = look === 'fierce' ? 0.46 : look === 'scared' ? -0.2 : look === 'tired' ? -0.24 : k === 'stone' ? 0.3 : k === 'water' ? -0.16 : k === 'fire' ? [0, 0.08, 0.14, 0.12][form] : k === 'gilt' ? 0.02 : 0; X.fillStyle = X.strokeStyle = c;
    if (look === 'blink' || look === 'happy') line(s * 0.42, () => { const h = look === 'happy' ? -0.75 : 0.3; arc(-g, s * (look === 'happy' ? 0.3 : 0), s * 0.95, h * s); arc(g, s * (look === 'happy' ? 0.3 : 0), s * 0.95, h * s); });
    else if (balls) { const d = s * (op * 2 - 1), p = s * (look === 'scared' ? 0.36 : 0.56), u = gx * (s - p) * 0.75, v = gy * (s - p) * 0.6 + s * 0.06; fill(WHITE, () => { lid(-g, 0, s, d, lean); lid(g, 0, s, d, -lean); }); fill(c, () => { lid(-g + u, v, p, d + v * cos(lean) - u * sin(lean), lean); lid(g + u, v, p, d + v * cos(lean) + u * sin(lean), -lean); }); if (look !== 'scared' && op > 0.65) fill(WHITE, () => { circ(-g + u - p * 0.3, v - p * 0.32, p * 0.27); circ(g + u - p * 0.3, v - p * 0.32, p * 0.27); }); }
    else if (k === 'fire') { X.save(); X.scale(1, 1.22); const d = s * (op * 2 - 1); fill(c, () => { lid(-g, 0, s, d, lean); lid(g, 0, s, d, -lean); }); X.restore(); if (op > 0.5) fill('#fff6d8', () => { circ(-g - s * 0.25 + gx * 0.03, -s * 0.18, s * 0.27); circ(g - s * 0.25 + gx * 0.03, -s * 0.18, s * 0.27); }); }
    else { const d = s * (op * 2 - 1); fill(c, () => { lid(-g, 0, s, d, lean); lid(g, 0, s, k === 'gilt' && look === 'calm' ? d + s * 0.16 : d, -lean); }); }
    X.fillStyle = X.strokeStyle = c;
    if (k === 'fire') { const y = s * 1.75; if (look === 'fierce' || look === 'happy') fill(c, () => { X.moveTo(-0.17, y); X.quadraticCurveTo(0, y + 0.05, 0.19, y - 0.03); X.quadraticCurveTo(0.16, y + 0.23, 0.01, y + 0.23); X.quadraticCurveTo(-0.14, y + 0.22, -0.17, y); }); else if (look === 'scared') fill(c, () => oval(0, y + 0.06, 0.07, 0.09)); else line(0.062, () => { X.moveTo(-0.1, y + 0.02); X.quadraticCurveTo(0.04, y + 0.12, 0.15, y - 0.04); }); }
    if (k === 'water') { const y = s * 1.45; if (look === 'happy') fill(c, () => { X.moveTo(-0.12, y - 0.02); X.quadraticCurveTo(0, y + 0.02, 0.12, y - 0.02); X.quadraticCurveTo(0.1, y + 0.16, 0, y + 0.16); X.quadraticCurveTo(-0.1, y + 0.16, -0.12, y - 0.02); }); else if (look === 'scared') fill(c, () => oval(0, y + 0.08, 0.07, 0.09)); else line(0.055, () => { if (look === 'fierce') { X.moveTo(-0.08, y + 0.05); X.lineTo(0.08, y + 0.05); } else arc(0, y + 0.01, 0.075, 0.035); }); }
    if (k === 'stone') { if (form && look !== 'happy' && look !== 'blink') { const h = form > 2 ? 0.1 : 0.055, z = look === 'fierce' ? 0.06 : look === 'scared' ? -0.16 : look === 'wide' ? -0.06 : 0; X.fillStyle = Q.sh || (form > 2 ? '#f4f6ff' : form > 1 ? '#3f9a5a' : '#55527c'); for (const e of [-1, 1]) { X.save(); X.translate(e * g, -s * 0.92 + z); X.rotate(e * -(lean * 0.85)); X.beginPath(); curve([[-s * 1.25, h * 0.5], [-s * 1.0, -h * 0.8], [0, -h * 1.15], [s * 1.0, -h * 0.8], [s * 1.25, h * 0.5], [0, h * 0.7]]); X.fill(); X.restore(); } X.fillStyle = c; } const y = s * 1.75; line(0.065, () => { if (look === 'happy') arc(0, y, 0.12, 0.05); else if (look === 'scared') { X.moveTo(-0.13, y); X.quadraticCurveTo(-0.06, y - 0.07, 0, y); X.quadraticCurveTo(0.06, y + 0.07, 0.13, y); } else arc(0, y + 0.03, 0.115, -0.04); }); }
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
  const BODY = {
    dot(form, p) {
      const own = Q.body === WHITE, P = PEARL[form]; COAT.dot(P, form);
      if (!Q.sh && own && form > 2) shine(-0.52, -0.74, 0.2, 0.09, -0.65, 0.95);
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
      if (form > 1) { const u = (p / TAU) % 1, x = form > 2 ? 0.86 + 0.12 * sin(p) : 0.62 + 0.1 * sin(p), y = (form > 2 ? -1.72 : -2.72) - u * 0.4, r = 0.13 * sin(PI * min(1, u * 0.85 + 0.15)); fill(form > 2 ? '#c8234f' : '#f0382a', () => circ(-x, y, r)); } // one spark lets go
    },
    water(form, p) {
      const P = wag([
        [[0, 0.98], [-0.72, 0.76], [-1.02, 0.14], [-0.84, -0.46], [-0.38, -0.92], [-0.02, -1.26], [0.2, -1.46, 0.1], [0.36, -1.16], [0.68, -0.68], [0.98, -0.04], [0.78, 0.7]],
        [[0, 1.0], [-0.82, 0.8], [-1.14, 0.18], [-0.98, -0.44], [-0.48, -0.94], [-0.02, -1.34], [0.36, -1.6, 0.05], [0.5, -1.3], [0.7, -0.78], [1.06, -0.16], [1.1, 0.34], [0.78, 0.82]],
        [[0, 1.04], [-0.9, 0.9], [-1.28, 0.3], [-1.2, -0.36], [-1.24, -0.86], [-1.12, -1.16], [-0.86, -1.12], [-0.68, -0.98], [-0.44, -1.32], [-0.04, -1.78], [0.5, -2.02], [0.84, -1.84], [0.8, -1.56], [0.56, -1.36], [0.58, -0.98], [0.94, -0.6], [1.24, -0.06], [1.24, 0.56], [0.8, 0.96]],
        [[0, 1.06], [-0.9, 1.0], [-1.38, 0.6], [-1.34, -0.1], [-1.14, -0.86], [-0.66, -1.58], [0.1, -2.0], [0.86, -1.88], [1.32, -1.36], [1.3, -0.86], [1.12, -0.74], [0.98, -1.0], [0.66, -1.16], [0.4, -0.94], [0.44, -0.54], [0.84, -0.22], [1.2, 0.16], [1.26, 0.66], [0.84, 1.0]],
      ][form], p, [0.07, 0.08, 0.1, 0.06][form], 1.6), top = [-1.45, -1.6, -1.95, -2.0][form];
      COAT.water(P, form, top);
      if (form === 3 && !Q.sh) { X.save(); X.beginPath(); curve(P); X.clip(); fill(down(-1.95, -0.6, 0, '#ffffff', 1, 'rgba(190,240,255,0.0)'), () => curve([[-1.1, -0.95], [-0.62, -1.62], [0.1, -2.04], [0.9, -1.92], [1.4, -1.36], [1.34, -0.8], [1.12, -0.72], [1.08, -1.1], [0.74, -1.5], [0.12, -1.62], [-0.5, -1.3]])); X.restore(); } // foam
      if (Q.sh) return; if (form < 3) { shine(-0.62, -0.36 - form * 0.04, 0.22, 0.1, -0.95); shine(-0.8, -0.02, 0.055, 0.055, 0); } else shine(-1.0, -0.36, 0.26, 0.085, -1.25, 0.9);
      if (form === 2) { const u = (p / TAU) % 1; flesh(egg(0.15, 0.17, 0.05).map(([x, y]) => [x + 1.16, y - 1.16 - 0.22 * sin(u * PI)]), '#5fbcff', null); shine(1.12, -1.22 - 0.22 * sin(u * PI), 0.045, 0.035, -0.7); }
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
    [[0.96, 0.84], [0.72, 1.04], [0.64, 1.26], [0.46, 1.28], [0.4, 1.06], [0.12, 1.02], [-0.1, 1.12], [-0.2, 1.52], [-0.44, 1.66], [-0.66, 1.48], [-0.72, 1.06], [-1.08, 0.82], [-1.32, 0.32], [-1.18, -0.24], [-0.8, -0.74], [-0.52, -1.24], [-0.1, -1.62], [0.4, -1.64], [0.72, -1.34], [0.7, -1.0], [0.72, -0.66], [0.98, -0.26], [1.22, 0.2], [1.2, 0.58]],
    [[1.04, 0.84], [0.8, 1.06], [0.72, 1.38], [0.52, 1.42], [0.42, 1.1], [0.14, 1.04], [-0.1, 1.14], [-0.2, 1.66], [-0.46, 1.84], [-0.72, 1.64], [-0.78, 1.12], [-1.18, 0.86], [-1.46, 0.34], [-1.34, -0.24], [-0.94, -0.76], [-0.66, -1.3], [-0.28, -1.78], [0.3, -1.98], [0.82, -1.74], [0.96, -1.32], [0.8, -1.12], [0.72, -0.86], [0.92, -0.46], [1.22, -0.06], [1.36, 0.36], [1.28, 0.64]],
  ];
  const SHEET = [[0.94, -0.92, 0.72, 3, 0.08], [0.94, -1.3, 0.78, 3, 0.11], [0.96, -1.72, 0.84, 3, 0.14], [0.98, -2.2, 0.9, 4, 0.17]]; // half as wide, its top, its hem, how many waves the hem has and how deep
  const ghost = (form, p) => { const [w, t, b, n, d0] = SHEET[form], fly = Q.mold ? 1 : 0, d = d0 * (1 + fly * 0.9), P = [], k = 0.012 + form * 0.006 + fly * 0.03, at = (x, y, s) => P.push([x + k * sin(y * 4 + p * 3), y, s]), wide = (form ? 0.06 : 0.03) + fly * 0.3; for (let i = 0; i <= 8; i++) { const a = PI + i / 8 * PI; at(cos(a) * w, t + w * 0.98 + sin(a) * w * 0.98); } at(w + wide * 0.4, lerp(t + w, b, 0.55)); at(w + wide, b - 0.06); for (let i = 0; i < n * 2 - 1; i++) { const u = (i + 0.5) / (n * 2 - 1), x = lerp(w + wide, -w - wide, u), m = 0.05 * sin(p * 2 + i * 1.9); at(x, i % 2 ? b - d * 0.55 + m : b + d + m); } at(-w - wide, b - 0.06); at(-w - wide * 0.4, lerp(t + w, b, 0.55)); return P; };
  /* Mercury: a great drop at x, y and the beads that melt into it: [direction, how far away, how big]. */
  const POOL = [[0, 0.1, 1.0, []], [-0.08, 0.06, 1.04, [[-0.76, 1.16, 0.38]]], [-0.12, 0.02, 1.08, [[-0.84, 1.36, 0.5]]], [-0.04, -0.02, 1.12, [[-0.92, 1.56, 0.58], [2.78, 1.24, 0.38]]]];
  const flow = (form, p) => POOL[form][3].map(([a, d, r], i) => [a + 0.05 * sin(p + i * 2), d * (1 + 0.045 * sin(p + i * 2.4)), r * (1 - 0.03 * sin(p + i * 2.4))]);
  const drops = (form, p) => { const [x, y, R] = POOL[form], B = flow(form, p).sort((a, b) => a[0] - b[0]), P = [], big = (a, k = 1) => P.push([x + cos(a) * R * k * (form ? 1 : 1.08), y + sin(a) * R * k * (sin(a) > 0 ? 0.97 : form ? 1 : 0.86)]); if (!B.length) { for (let i = 0; i < 14; i++) big(i / 14 * TAU); return P; }
    B.forEach(([a, d, r], i) => { const w = asin(min(0.96, r * 1.02 / R)) + 0.24, neck = (d + R - r) / 2, m = r * (1.02 - 0.42 * clamp((d - R) / r, 0, 1)), at = (u, v) => P.push([x + cos(a) * u - sin(a) * v, y + sin(a) * u + cos(a) * v]); big(a - w); at(neck + 0.02, -m); for (let j = -3; j <= 3; j++) at(d + cos(j * 0.56) * r, sin(j * 0.56) * r); at(neck + 0.02, m); const n = B[(i + 1) % B.length], e = n[0] - asin(min(0.96, n[2] * 1.02 / R)) - 0.24 + (i + 1 < B.length ? 0 : TAU), b = a + w, q = Math.ceil((e - b) / 0.42); for (let j = 0; j < q; j++) big(b + (e - b) * j / q); }); return P; };
  const gem = (w, up, dn, t, s) => [[0, dn, s * 0.7], [-w * 0.52, dn * 0.5, 0.2], [-w, -up * 0.24, s], [-w * 0.82, -up * 0.68, 0.2], [-t, -up, s], [0, -up - 0.03], [t, -up, s], [w * 0.82, -up * 0.68, 0.2], [w, -up * 0.24, s], [w * 0.52, dn * 0.5, 0.2]];
  const IRON = [[0.8, 1.06, -0.34, 0.98], [0.94, 1.26, -0.66, 1.0], [1.08, 1.46, -0.94, 1.03], [1.2, 1.66, -1.2, 1.06]], // half as wide at the shoulders, at the foot; where the top is, and the foot
    WEIGHT = IRON.map(([a, c, t, f]) => chunk([[-c, f, 0.3], [-a, t, 0.36], [a, t, 0.36], [c, f, 0.3]]));
  const GEM = [gem(1.12, 0.84, 1.08, 0.5, 0), gem(1.24, 1.0, 1.22, 0.64, 0.12), gem(1.4, 1.14, 1.36, 0.78, 0.25), gem(1.6, 1.26, 1.52, 0.94, 0.32)];
  const spikes = (form, p) => { const n = [9, 9, 11, 11][form], a0 = [1.0, 1.02, 1.08, 1.16][form], h = [0.14, 0.3, 0.42, 0.56][form], P = []; for (let i = 0; i < n; i++) { const a = -PI / 2 + i / n * TAU, w = PI / n, s0 = -sin(a), q = h * clamp(0.5 + 0.8 * s0, 0, 1) * (i % 2 ? 0.86 : 1.02) * (1 + 0.05 * sin(p + i * 2)), lean = -0.45 * q * (1 - abs(s0)), at = (b, r, k, s) => P.push([cos(b) * r * 1.05, sin(b) * r + 0.02 + lean * k, s]); if (q < 0.03) { at(a - w * 0.5, a0, 0, 0); at(a + w * 0.5, a0, 0, 0); continue; } at(a - w, a0, 0, 0.55); at(a - w * 0.5, a0 + q * 0.52, 0.4, 0.1); at(a - w * 0.13, a0 + q, 1, 0); at(a + w * 0.13, a0 + q, 1, 0); at(a + w * 0.5, a0 + q * 0.52, 0.4, 0.1); } return P; }; // the bristles stand up, the belly is round
  const LOG = [[0.94, -0.62, 0.92, 0.26, 0], [0.98, -0.94, 0.98, 0.28, 0.06], [1.1, -1.08, 1.0, 0.34, 0.2], [1.24, -1.16, 1.02, 0.42, 0.42]]; // half as wide, top, foot, how round the cut is, how far the roots go
  const log = form => { const [w, t, b, e, r] = LOG[form], P = [[0, t - e], [-w * 0.7, t - e * 0.7], [-w, t], [-w * 0.97, lerp(t, b, 0.45)], [-w - r * 0.35, lerp(t, b, 0.78)], [-w - r, b - 0.1]]; if (form > 1) P.push([-w - r * 0.7, b + 0.08], [-w * 0.62, b - 0.02], [-w * 0.3, b + 0.12], [w * 0.1, b + 0.02], [w * 0.5, b + 0.1], [w * 0.8, b - 0.02], [w + r * 0.8, b + 0.07]); else P.push([-w * 0.7, b + 0.06], [0, b + 0.12], [w * 0.7, b + 0.06]); P.push([w + r, b - 0.12], [w + r * 0.3, lerp(t, b, 0.76)], [w * 0.98, lerp(t, b, 0.45)], [w, t], [w * 0.7, t - e * 0.7]); return P; };
  const mold = P => Q.mold ? Q.mold(P) : P; // when it is struck, its outline is pressed in
  Object.assign(BODY, {
    /* Gold: a nugget. Heavy, a little crooked, and very pleased with that. */
    gilt(form, p) {
      const P = mold(NUGGET[form]), u = (p / TAU) % 1; if (!form) { base(P, down(-0.9, 1, 0, '#ffe27a', 0.5, '#ffc62e', 1, '#f59a10'), ['#b34a00', 0.55, '#ffd98a'], ['#fff8d8', 0.8]); if (!Q.sh) { shine(-0.58, -0.36, 0.2, 0.09, -0.8); shine(-0.34, -0.6, 0.05, 0.045, 0); } return; }
      const C = LUMP[form], k = [0, 0.62, 0.88, 1][form], In = C.map(([x, y], i) => [x * (0.6 + 0.05 * sin(i * 2.3)) - 0.04, y * (0.58 + 0.05 * cos(i * 1.7)) + 0.03]), n = C.length;
      base(P, down(-1.6, 1.1, 0, '#ffd34e', 0.5, '#ffb71e', 1, '#f0920e'), ['#a03c00', 0.4, '#ffd27a'], ['#fffbe0', 0.85], () => {
        for (let i = 0; i < n; i++) { const a = C[i], b = C[(i + 1) % n], c = In[(i + 1) % n], d = In[i], l = hypot(b[0] - a[0], b[1] - a[1]), q = ((b[1] - a[1]) * -0.55 + (a[0] - b[0]) * -0.0 + (b[0] - a[0]) * 0.83) / l; plane([a[0] * 1.3, a[1] * 1.3, b[0] * 1.3, b[1] * 1.3, c[0], c[1], d[0], d[1]], q > 0 ? mix('#ffc02c', '#fff0a4', min(1, q * 1.05)) : mix('#fba814', '#b84e00', min(1, -q * 1.15)), k, 0.12); } // each side plane has its own light
        plane(In.flat(), '#ffc234', 0.9 * k, 0.12); pool(-0.4, -0.45, 0.85, '#ffe27a', 0.85); pool(0.5, 0.5, 0.8, '#ee8a08', 0.55 * k);
        if (form > 1) { const x = -3.4 + u * 6.8, G = X.createLinearGradient(x, 0, x + 0.8, 0); X.save(); X.rotate(-0.5); [[0, 0], [0.5, 0.5], [0.72, 0.12], [0.8, 0.3], [1, 0]].forEach(([v, a]) => G.addColorStop(v, `rgba(255,250,225,${a})`)); X.fillStyle = G; X.fillRect(x, -4, 0.8, 8); X.restore(); } // a slow sheen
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
      });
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
      base(P, down(t, 1.1, 0, '#93acff', 0.45, '#6470ea', 1, '#4a38bc'), ['#2a1a86', 0.58, '#a3a8ff'], ['#e0e6ff', 0.8], () => { pool(0.5, 0.95, 1.0, '#a564f2', 0.65, 1.1, 0.7); if (form > 1) pool(-0.35, t + 0.6, 0.8, '#b4c6ff', 0.6); });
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
      const [x, y, R] = POOL[form], P = drops(form, p), k = [0.75, 0.9, 1, 1][form], land = (a, b, r) => { X.save(); X.translate(a, b); X.scale(r, r); X.beginPath(); circ(0, 0, 1.12); X.clip(); X.globalAlpha *= k; X.fillStyle = glow(0, -1.05, 2.3, 0, '#18204a', 0.62, '#18204a', 0.74, '#4a5b92', 0.86, '#a3b4da', 1, '#f2f6ff'); X.beginPath(); X.moveTo(-1.3, -0.12); X.quadraticCurveTo(-0.72, 0.44, 0, 0.44); X.quadraticCurveTo(0.72, 0.44, 1.3, -0.12); X.lineTo(1.3, 1.3); X.lineTo(-1.3, 1.3); X.closePath(); X.fill(); X.restore(); }; // the dark land under the bright sky, as every mirror ball shows it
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

/*END*/
  // ---------- how each is struck ----------
  const bell = (a, m, w) => { let d = (a - m) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; d /= w; return exp(-d * d); };
  /** A soft body that keeps the shape of what struck it. f(a): how far it reaches at angle a. */
  const struck = (f, wide = 1, n = 48) => { const P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, r = f(a); let x = cos(a) * r * wide, y = sin(a) * r; const dx = x - Q.hx, dy = y - Q.hy, d = hypot(dx, dy) || 1; if (d < Q.hr) { x = Q.hx + dx / d * Q.hr; y = Q.hy + dy / d * Q.hr; } P.push([x, y]); } return P; };
  /** The same with things thrown out of it. L: [where (from what struck it), how far, half as wide at the foot, how far the tip is swept on, y of the tip]. tip: 'fire' pointed, else round. */
  const thrown = (L, base, tip) => { const P = [], put = (a, r) => { let x = cos(a) * r, y = sin(a) * r; const dx = x - Q.hx, dy = y - Q.hy, d = hypot(dx, dy) || 1; if (d < Q.hr) { x = Q.hx + dx / d * Q.hr; y = Q.hy + dy / d * Q.hr; } P.push([x, y]); }; const M = L.slice().sort((a, b) => a[0] - b[0]);
    M.forEach(([c, h, w, sw, dy], i) => { const a = Q.f + c, j = 0.03 * sin(Q.t * 7 + i * 2), at = (b, r, k, s) => P.push([cos(b) * r, sin(b) * r + dy * k, s]); h += 0.05 * sin(Q.t * 6 + i * 1.7); put(a - w, base(a - w)); at(a - w * 0.42 + sw * 0.4 + j, 1 + h * 0.52, 0.3); if (tip === 'fire') at(a + sw + j, 1 + h, 1, 0.45); else { const b = tip / (1 + h); at(a + sw - b, 1 + h * 0.93, 0.9); at(a + sw + j, 1 + h + tip * 0.5, 1); at(a + sw + b, 1 + h * 0.93, 0.9); } at(a + w * 0.42 + sw * 0.4 + j, 1 + h * 0.48, 0.3); const e = Q.f + (i + 1 < M.length ? M[i + 1][0] - M[i + 1][2] : M[0][0] - M[0][2] + TAU), b0 = a + w, n = max(1, Math.round((e - b0) / 0.2)); for (let q = 0; q < n; q++) put(b0 + (e - b0) * q / n, base(b0 + (e - b0) * q / n)); });
    return P; };
  const bulge = (a, k, w = 0.6) => k * (bell(a, Q.f + PI / 2, w) + bell(a, Q.f - PI / 2, w)), turned = g => { X.save(); X.rotate(Q.f + PI / 2); g(); X.restore(); }; // turned: what struck it is above
  const stare = (x, y, s, p = s * 0.4) => { const c = X.fillStyle; fill(WHITE, () => circ(x, y, s)); fill(c, () => circ(x + Q.fx * (s - p) * 0.62, y + Q.fy * (s - p) * 0.62, p)); }, pinch = (x, y, s, e) => line(0.085, () => { X.moveTo(x + s * e, y - s * 0.75); X.lineTo(x - s * e * 0.8, y); X.lineTo(x + s * e, y + s * 0.75); });
  const flee = (x, y, g) => { X.save(); X.translate(x - Q.fx * 0.3, y * 0.4 - Q.fy * 0.3); X.fillStyle = X.strokeStyle = g; }; // the face runs from it
  const dent = (c, a) => pool(Q.hx, Q.hy, Q.hr + 0.42, c, a), bend = (P, j) => P.map(([x, y, s], i) => [x + 0.04 * sin(Q.t * 6 + i + j), y + 0.04 * sin(Q.t * 5 + i * 2 + j), s]);
  const HIT = {
    /* Jelly. It has seen worse. */
    dot(form) {
      const { t } = Q, P = struck(a => 0.99 + bulge(a, 0.15 + 0.02 * sin(t * 5)) + 0.06 * bell(a, Q.f + PI, 0.9), 1.02); COAT.dot(P, form); X.save(); X.beginPath(); curve(P); X.clip(); dent('#7f86e6', form > 1 ? 0.55 : 0.4); X.restore();
      const own = Q.body === WHITE; flee(0.02, 0.1, own ? SET.dot.i : lum(Q.body) < 0.5 ? WHITE : INK); fill(X.fillStyle, () => circ(-0.33, 0, 0.25)); fill(own ? WHITE : Q.body, () => circ(-0.33 + Q.fx * 0.1 - 0.02, Q.fy * 0.1, 0.085)); line(0.1, () => { X.moveTo(0.2, 0.03); X.lineTo(0.54, -0.1); }); X.restore();
    },
    /* Half blown out: the flames lie flat, a little smoke, one eye shut. */
    fire(form) {
      const { t, f } = Q, side = cos(f) > 0.2 ? -1 : 1, puff = (x, y, s, i) => { const u = (t * 0.28 + i * 0.37) % 1, q = s * (0.7 + 0.4 * sin(u * PI)), a = x + 0.1 * sin(t * 1.6 + i), b = y - u * 0.35; fill('rgba(240,234,248,0.92)', () => { circ(a, b, q); circ(a + q * 1.0, b + q * 0.3, q * 0.68); circ(a - q * 0.95, b + q * 0.34, q * 0.6); }); };
      puff(side * 1.05, -1.0, 0.27, 0); puff(side * 1.42, -1.6, 0.17, 1);
      const up = 1 - abs(Q.fx) * 0.5, P = thrown([[-2.16, 0.42, 0.3, 0.12, -0.16 * up], [-1.52, 1.0, 0.3, 0.2, -0.4 * up], [-0.96, 0.66, 0.22, 0.02, -0.3 * up], [1.08, 0.94, 0.27, -0.1, -0.42 * up], [1.66, 0.72, 0.28, -0.22, -0.3 * up], [2.24, 0.34, 0.26, -0.12, -0.12 * up]], a => 1 + bulge(a, 0.1, 0.7), 'fire');
      COAT.fire(P, form, -1.3); X.save(); X.beginPath(); curve(P); X.clip(); pool(-Q.fx * 0.3, 0.12 - Q.fy * 0.28, 1.1, '#ffc24a', 1, 1.1, 0.95); pool(-Q.fx * 0.34, 0.2 - Q.fy * 0.32, 0.78, '#fff3c2', 1); dent('#5a1038', 0.8); X.restore();
      flee(0.02, 0.18, SET.fire.i); stare(-0.3, 0, 0.225, 0.09); pinch(0.32, 0, 0.16, 1); line(0.07, () => { X.moveTo(-0.2, 0.36); X.quadraticCurveTo(-0.12, 0.27, -0.03, 0.35); X.quadraticCurveTo(0.06, 0.43, 0.14, 0.34); X.quadraticCurveTo(0.18, 0.3, 0.23, 0.33); }); X.restore();
    },
    /* A splash. It cannot believe it. */
    water(form) {
      const { t } = Q, flat = Q.hr > 1.7;
      const P = thrown(flat ? [[-2.1, 0.52, 0.3, -0.05, 0], [-1.42, 1.0, 0.33, 0, 0], [1.42, 0.9, 0.33, 0, 0], [2.06, 0.58, 0.3, 0.05, 0]] : [[-1.62, 0.66, 0.32, -0.08, 0.04], [-0.94, 1.12, 0.3, 0.02, 0], [0.92, 0.98, 0.29, 0, 0], [1.56, 0.8, 0.32, 0.08, 0.04]], a => 1 + 0.015 * sin(3 * a + t * 5) + bulge(a, 0.1, 0.7), 0.18);
      COAT.water(P, form, -1.6); X.save(); X.beginPath(); curve(P); X.clip(); dent('#1233a8', 0.7); X.restore();
      turned(() => { for (const [x, y, s] of flat ? [[2.2, -0.5, 0.12], [-2.2, -0.3, 0.14], [1.9, 0.5, 0.08]] : [[1.86, -1.7, 0.13], [-1.6, -1.98, 0.1], [-2.02, -1.0, 0.14], [2.24, -0.7, 0.08]]) { const a = x + 0.03 * sin(t * 4 + x), b = y + 0.06 * sin(t * 5 + y); if (Q.rim) fill(Q.rim, () => circ(a, b, s + Q.rw)); fill('#3f9dff', () => circ(a, b, s)); fill('#d8f6ff', () => circ(a - s * 0.3, b - s * 0.32, s * 0.3)); } });
      flee(0, 0.12, SET.water.i); stare(-0.32, 0, 0.27, 0.1); stare(0.31, -0.04, 0.23, 0.085); fill(SET.water.i, () => oval(0, 0.42, 0.1, 0.13 + 0.015 * sin(t * 12))); X.restore();
    },
    /* In two. Each half keeps one eye, and is offended. */
    stone(form) {
      const { t, f } = Q; let q = f - UP; while (q > PI / 2) q -= PI; while (q < -PI / 2) q += PI; q = clamp(q, -0.5, 0.5); const Z = [0.02, -4, 0.02, -0.62, -0.14, -0.3, 0.1, 0.02, -0.12, 0.36, 0.1, 0.66, -0.02, 0.9, 0, 4], bit = (x, y, s, a, c) => { X.save(); X.translate(x, y + 0.04 * sin(t * 4 + x)); X.rotate(a + t * 0.5 * (x > 0 ? 1 : -1)); const M = [[-s, -s * 0.4], [s * 0.1, -s], [s, -s * 0.1], [s * 0.5, s * 0.8], [-s * 0.6, s * 0.7]]; flesh(M, c, () => skirt(M, '#3f3a6c', 0.5, -s * 0.3, -s * 0.4, 5)); X.restore(); };
      const g = form > 2 ? '#f4f6ff' : form ? '#5cba66' : '#a9acd0'; bit(-1.36, -0.72, 0.15, 1, '#8b8db5'); bit(1.42, -0.42, 0.11, 2, '#a9acd0'); bit(1.24, -1.06, 0.17, 0.4, g); bit(-1.06, -1.22, 0.1, 2, g);
      const wide = Q.hr > 1.7; X.save(); if (wide) { X.beginPath(); X.rect(-5, -5, 10, 10); X.arc(Q.hx, Q.hy, Q.hr, 0, TAU, true); X.clip(); }
      for (const e of [-1, 1]) { X.save(); X.rotate(q); X.translate(e * 0.13, 0.98); X.rotate(e * (0.17 + 0.015 * sin(t * 6))); X.translate(0, -0.98); const cutAt = d => { X.beginPath(); X.moveTo(e * 5, -4); for (let i = 0; i < Z.length; i += 2) X.lineTo(Z[i] + d * e, Z[i + 1]); X.lineTo(e * 5, 4); X.closePath(); };
        X.save(); cutAt(-0.12); X.clip(); X.rotate(-q); X.beginPath(); curve(ROCK[form > 2 ? 4 : form]); X.fillStyle = '#4b4675'; X.fill(); X.restore(); X.save(); cutAt(0); X.clip(); X.rotate(-q); Q.half = 1; BODY.stone(form); X.restore(); X.rotate(-q);
        flee(0, 0.12, SET.stone.i); const low = form > 2 ? '#f4f6ff' : form > 1 ? '#3f9a5a' : '#55527c', brow = (x, y, a) => { X.save(); X.translate(x, y); X.rotate(a); X.fillStyle = low; X.beginPath(); curve([[-0.24, 0.05], [-0.19, -0.07], [0, -0.1], [0.19, -0.07], [0.24, 0.05], [0, 0.06]]); X.fill(); X.restore(); };
        if (e < 0) { stare(-0.4, 0, 0.2, 0.085); brow(-0.42, -0.27, -0.24); line(0.075, () => { X.moveTo(-0.4, 0.38); X.quadraticCurveTo(-0.3, 0.3, -0.2, 0.33); }); } else { stare(0.42, 0.03, 0.2, 0.085); brow(0.42, -0.25, -0.12); line(0.075, () => { X.moveTo(0.18, 0.36); X.quadraticCurveTo(0.32, 0.34, 0.4, 0.45); }); } X.restore(); X.restore(); }
      X.restore();
      if (form === 2) { const e = cos(f) > 0.1 ? -1 : 1; X.save(); X.translate(e * 1.3, -1.35 + 0.06 * sin(t * 3)); X.rotate(e * 0.7 + 0.12 * sin(t * 3)); X.scale(0.8, 0.8); X.translate(-0.1, 1.5); sprout(); X.restore(); } // there goes the sprout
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
    Q.mold = P => { const O = dense(P).map(([x, y]) => { let u = A * x + B * y + tx, v = B * x + D * y + ty; if (hug) { const d = hypot(u, v) || 1, h = hug * (bell(Math.atan2(v, u), Q.f - 0.78, 0.34) + bell(Math.atan2(v, u), Q.f + 0.78, 0.34)); u += u / d * h; v += v / d * h; } const dx = u - hx, dy = v - hy, d = hypot(dx, dy) || 1; if (d < hr) { u = hx + dx / d * hr; v = hy + dy / d * hr; } return [u, v]; }); out = out || O; return O.map(([u, v]) => [(D * (u - tx) - B * (v - ty)) / det, (A * (v - ty) - B * (u - tx)) / det]); };
    X.save(); X.transform(A, B, B, D, tx, ty); BODY[k](form, Q.t * 1.6); X.restore(); Q.mold = null; return out;
  }
  const within = (P, g) => { X.save(); X.beginPath(); curve(P); X.clip(); g(); X.restore(); }, chip = (x, y, s, a, c, d) => { X.save(); X.translate(x + 0.03 * sin(Q.t * 3 + y), y + 0.05 * sin(Q.t * 4 + x)); X.rotate(a + Q.t * 0.4 * Math.sign(x || 1)); const M = [[-s, -s * 0.35, 0.3], [s * 0.1, -s, 0.3], [s, s * 0.05, 0.3], [s * 0.2, s * 0.75, 0.3], [-s * 0.6, s * 0.55, 0.3]]; flesh(M, c, () => skirt(M, d, 0.55, -s * 0.25, -s * 0.35, 5)); X.restore(); };
  /* Around the blow: g is painted with the thing straight above; to the sides there is room, above it there is none. */
  const zig = (P, w, c) => { X.strokeStyle = c; X.lineJoin = 'miter'; X.lineCap = 'round'; X.lineWidth = w; X.beginPath(); P.forEach(([x, y], i) => X[i ? 'lineTo' : 'moveTo'](x, y)); X.stroke(); };
  /** The face when struck. l, r: 'wide', 'lid', 'shut' or 'glad'; m: the mouth. */
  function ouch(k, x, y, l, r, m, s = 0.23) { const c = SET[k].i; flee(x, y, c); [[-1, l], [1, r]].forEach(([e, h]) => { const u = e * 0.31, q = s * (e < 0 ? 1 : 0.9); X.fillStyle = X.strokeStyle = c; if (h === 'wide') stare(u, 0, q, q * (k === 'scared' ? 0.3 : 0.4)); else if (h === 'lid') { X.beginPath(); lid(u, 0.01, q * 0.82, -0.02, e * -0.06); X.fill(); } else if (h === 'shut') pinch(u + 0.02, 0, q * 0.72, e); else line(0.085, () => arc(u, 0.05, q * 0.8, -0.17)); });
    X.fillStyle = X.strokeStyle = c; const v = 0.37; if (m === 'o') fill(c, () => oval(0, v + 0.04, 0.085, 0.11 + 0.012 * sin(Q.t * 12))); else line(0.068, () => { if (m === 'line') { X.moveTo(-0.13, v); X.lineTo(0.13, v); } else if (m === 'grin') arc(0, v - 0.03, 0.17, 0.085); else if (m === 'low') arc(0, v + 0.03, 0.13, -0.05); else { X.moveTo(-0.18, v); X.quadraticCurveTo(-0.1, v - 0.09, -0.02, v); X.quadraticCurveTo(0.06, v + 0.08, 0.13, v - 0.01); X.quadraticCurveTo(0.17, v - 0.05, 0.21, v - 0.01); } }); X.restore(); }
  Object.assign(HIT, {
    /* Too soft, and proud of it. The dent stays. */
    gilt(form) { const P = press('gilt', form, 0.35), { f } = Q; within(P, () => { dent('#a84400', 0.95); if (Q.hr < 1.7) { X.strokeStyle = 'rgba(255,250,224,0.95)'; line(0.06, () => X.arc(Q.hx, Q.hy, Q.hr + 0.08, f + PI + 0.12, f + PI + 0.8)); } }); ouch('gilt', 0, 0.16, 'wide', 'lid', 'wave'); X.save(); flee(0, 0.16, SET.gilt.i); line(0.06, () => { X.moveTo(0.16, -0.25); X.lineTo(0.47, -0.19); }); X.restore(); X.restore(); },
    /* Cracks run through it from the place of the blow. */
    ice(form) { const { t } = Q, P = press('ice', form, 0.1), y0 = Q.hr - hypot(Q.hx, Q.hy); within(P, () => turned(() => { const L = [[[-0.1, y0 - 0.1], [-0.24, y0 + 0.3], [-0.08, y0 + 0.56], [-0.34, y0 + 0.98], [-0.26, 2]], [[-0.24, y0 + 0.3], [-0.62, y0 + 0.44], [-0.8, y0 + 0.86]], [[0.12, y0 - 0.1], [0.34, y0 + 0.24], [0.7, y0 + 0.3], [0.96, y0 + 0.64], [1.5, y0 + 0.7]], [[0.34, y0 + 0.24], [0.42, y0 + 0.6]]]; for (const l of L) zig(l.map(([x, y]) => [x + 0.035, y + 0.03]), 0.07, 'rgba(38,98,190,0.55)'); for (const l of L) zig(l, 0.045, WHITE); }));
      turned(() => { chip(-1.24, -0.86, 0.17, 0.4, '#d8f5ff', '#3f90e0'); chip(1.28, -0.7, 0.13, 1.5, '#eefbff', '#3f90e0'); chip(0.96, -1.2, 0.09, 2.2, '#d8f5ff', '#3f90e0'); }); ouch('ice', 0, 0.2, 'lid', 'wide', 'line', 0.21); },
    /* It takes the thing into its arms. It likes that. */
    slime(form) { const P = press('slime', form, 0.4, Q.hr > 1.7 ? 0.18 : 0.52); within(P, () => { dent('#0a6e50', 0.7); }); ouch('slime', 0, 0.16, 'wide', 'wide', 'grin', 0.25); },
    /* It splinters where it was struck, and stays calm. */
    wood(form) { const P = press('wood', form, 0.08), y0 = Q.hr - hypot(Q.hx, Q.hy); within(P, () => { dent('#3c1420', 0.7); turned(() => { for (const [x, l, d] of [[-0.42, 0.7, -0.1], [-0.1, 0.95, 0.06], [0.3, 0.62, 0.12]]) { zig([[x, y0 - 0.2], [x + d, y0 + l * 0.5], [x + d * 0.4, y0 + l]], 0.075, '#4a1c20'); zig([[x + 0.06, y0 - 0.2], [x + d + 0.06, y0 + l * 0.46]], 0.035, '#f0c088'); } }); });
      turned(() => { for (const [x, y, l, a, c] of [[-1.22, -0.8, 0.36, -0.9, '#e8b67a'], [1.2, -0.92, 0.42, 0.7, '#c98a56'], [1.5, -0.3, 0.24, 1.2, '#e8b67a'], [-0.98, -1.3, 0.22, -0.4, '#a9683c']]) { X.save(); X.translate(x, y + 0.04 * sin(Q.t * 4 + x)); X.rotate(a); const M = [[0, -l, 0.6], [l * 0.17, 0], [l * 0.06, l * 0.8, 0.5], [-l * 0.14, l * 0.5], [-l * 0.16, -l * 0.1]]; flesh(M, c, () => skirt(M, '#5a2424', 0.4, -0.02, -0.02, 4)); X.restore(); } }); ouch('wood', 0, 0.18, 'wide', 'lid', 'line', 0.21); },
    /* A squeeze. It thinks it is a hug. */
    happy(form) { const P = press('happy', form, 0.55); within(P, () => dent('#c81e58', 0.75)); ouch('happy', 0, 0.12, 'glad', 'glad', 'grin', 0.24); },
    /* A small dent, one spark, no comment. */
    iron(form) { const P = press('iron', form, 0.02), y0 = Q.hr - hypot(Q.hx, Q.hy); within(P, () => dent('#141a3a', 0.6)); turned(() => { for (const [x, y, s, a] of [[-0.86, y0 - 0.14, 0.4, 0.3], [0.98, y0 - 0.3, 0.26, 0.9], [-1.24, y0 - 0.5, 0.14, 0]]) { const q = s * (0.86 + 0.14 * sin(Q.t * 14 + x)); fill('#ffe9a0', () => { X.save(); X.translate(x, y); X.rotate(a); for (let i = 0; i < 8; i++) { const r = i % 2 ? q * 0.24 : q, b = i * PI / 4; X[i ? 'lineTo' : 'moveTo'](cos(b) * r, sin(b) * r); } X.closePath(); X.restore(); }); } }); ouch('iron', 0.02, 0.2, 'lid', 'lid', 'line', 0.24); },
    /* It bursts a little. That was the wrong one to touch. */
    angry(form) { const P = press('angry', form, 0.4); within(P, () => { dent('#ffd86a', 0.95); }); turned(() => { for (const [x, y, s, a, c] of [[-1.3, -0.7, 0.24, -0.9, '#ff7a30'], [1.32, -0.84, 0.28, 0.8, '#e02a3a'], [1.66, -0.2, 0.16, 1.4, '#ffb648'], [-1.68, -0.16, 0.17, -1.4, '#e02a3a'], [-1.0, -1.24, 0.13, -0.5, '#ffb648']]) { X.save(); X.translate(x * (1 + 0.03 * sin(Q.t * 9 + y)), y); X.rotate(a); flesh([[0, -s, 0.3], [s * 0.5, s * 0.1], [s * 0.36, s * 0.7], [-s * 0.36, s * 0.7], [-s * 0.5, s * 0.1]], c, null); X.restore(); } }); ouch('angry', 0, 0.16, 'wide', 'wide', 'low', 0.21); flee(0, 0.16, '#5a0830'); for (const e of [-1, 1]) line(0.12, () => { X.moveTo(e * 0.52, -0.34); X.lineTo(e * 0.13, -0.17); }); X.restore(); },
    /* It parts, and will be back in a moment. */
    steam(form) { const { t, fx, fy, hx, hy, hr } = Q, puffs = STEAM[form].map(([x, y, r], i) => { r *= 0.92; const dx = x - hx, dy = y - hy, d = hypot(dx, dy) || 1, m = max(0, hr + r * 0.92 - d); return [x + dx / d * m * 0.8 - fy * (x * -fy + y * fx) * 0.1, y + dy / d * m * 0.8 + 0.02 * sin(t * 3 + i), r]; }), c0 = [-fx * 0.35, 0.1 - fy * 0.35], P = pile(puffs.map(([x, y, r]) => [lerp(x, c0[0], 0.12), lerp(y, c0[1], 0.12), r]), c0[0], c0[1]), O = P.map(([x, y]) => { const dx = x - hx, dy = y - hy, d = hypot(dx, dy) || 1; return d < hr ? [hx + dx / d * hr, hy + dy / d * hr] : [x, y]; });
      turned(() => { for (const [x, y, r] of [[-1.46, -0.7, 0.3], [1.5, -0.62, 0.34], [-1.06, -1.3, 0.17], [1.2, -1.24, 0.2], [1.98, -0.2, 0.15], [-1.92, -0.26, 0.17]]) { const q = r * (1 + 0.06 * sin(t * 3 + x)), M = pile([[x, y, q], [x + q * 0.9, y + q * 0.3, q * 0.66], [x - q * 0.8, y + q * 0.35, q * 0.6]], x, y + q * 0.1, 36); flesh(M, '#f2f2fc', () => skirt(M, '#8f8fd0', 0.4, -q * 0.2, -q * 0.3, 5)); } });
      flesh(O, down(-1.3, 1.1, 0, WHITE, 0.5, '#f0f0fb', 1, '#c4c6ea'), () => { for (const [x, y, r] of puffs) { pool(x + 0.12, y + r * 0.6, r * 0.9, '#a9a8de', 0.45, 1.2, 0.7); pool(x - r * 0.16, y - r * 0.2, r * 0.9, WHITE, 0.9); } dent('#8f8fd0', 0.6); skirt(O, '#8f8fd0', 0.45, -0.24, -0.31); skirt(O, WHITE, 0.9, 0.08, 0.1, 6); }); ouch('steam', 0, 0.16, 'wide', 'wide', 'o', 0.2); },
    /* Now it really cries. */
    sad(form) { const P = press('sad', form, 0.4), { t } = Q; within(P, () => dent('#1c1070', 0.7)); ouch('sad', 0, 0.14, 'wide', 'wide', 'low', 0.25); X.save(); X.translate(-Q.fx * 0.3, 0.14 * 0.4 - Q.fy * 0.3); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const u = (t * 0.8 + i / 3 + (e > 0 ? 0.17 : 0)) % 1, x = e * (0.56 + u * 1.3), y = 0.1 - 2.5 * u + 3.1 * u * u, r = 0.15 * sin(min(1, u * 1.6 + 0.25) * PI * 0.62) * (1 - u * 0.3); fill('#bfeaff', () => circ(x, y, r)); fill(WHITE, () => circ(x - r * 0.3, y - r * 0.3, r * 0.3)); } X.restore(); },
    /* Flat, with its hem in the air. */
    scared(form) { const P = press('scared', form, 0.5); within(P, () => dent('#6a3cc0', 0.7)); ouch('scared', 0, 0.06, 'wide', 'wide', 'wave', 0.3); },
    /* It breaks into beads. They will find each other. */
    mercury(form) { const { t } = Q, bead = (x, y, r) => { const M = egg(r, r, 0); X.save(); X.translate(x, y); flesh(M, WHITE, () => { X.fillStyle = X.createLinearGradient(-r * 0.2, -r, r * 0.2, r); [0, WHITE, 0.45, '#c3d0ea', 0.56, '#dfe8f8', 0.6, '#1c2450', 0.8, '#6f80b2', 1, '#eef3ff'].forEach((v, i, A) => i % 2 || X.fillStyle.addColorStop(v, A[i + 1])); X.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4); skirt(M, WHITE, 0.9, r * 0.07, r * 0.09, 4); }); shine(-r * 0.38, -r * 0.42, r * 0.24, r * 0.15, -0.8); X.restore(); };
      const P = struck(a => 0.92 + bulge(a, 0.16, 0.6)); flesh(P, WHITE, () => { X.fillStyle = down(-1, 1, 0, WHITE, 0.4, '#e2eafa', 0.62, '#9fb4d8', 1, '#dfe8fa'); X.fillRect(-2, -2, 4, 4); X.fillStyle = glow(0, -0.9, 2.05, 0, '#18204a', 0.64, '#18204a', 0.76, '#4a5b92', 0.88, '#a3b4da', 1, '#f2f6ff'); X.beginPath(); X.moveTo(-1.4, 0.02); X.quadraticCurveTo(-0.7, 0.56, 0, 0.56); X.quadraticCurveTo(0.7, 0.56, 1.4, 0.02); X.lineTo(1.4, 1.5); X.lineTo(-1.4, 1.5); X.fill(); dent('#2a3668', 0.6); skirt(P, WHITE, 0.95, 0.08, 0.1, 6); }); shine(-0.62, -0.28, 0.17, 0.075, -0.95);
      const B = [[-1.3, -0.5, 0.26], [1.34, -0.62, 0.32], [-1.62, -1.0, 0.15], [1.08, -1.2, 0.16], [1.76, -0.12, 0.17], [-1.52, 0.12, 0.2]], a = Q.f + PI / 2, n = form ? 6 : 4; for (let i = 0; i < n; i++) { const [x, y, r] = B[i], u = x * (1 + 0.03 * sin(t * 3 + i)), v = y + 0.04 * sin(t * 4 + i); bead(u * cos(a) - v * sin(a), u * sin(a) + v * cos(a), r); } ouch('mercury', 0, -0.35, 'wide', 'lid', 'wave', 0.21); },
    /* One clean line. It will never forgive that. */
    diamond(form) { const P = press('diamond', form, 0.04), y0 = Q.hr - hypot(Q.hx, Q.hy); within(P, () => turned(() => { const L = [[0.04, y0 - 0.3], [-0.1, y0 + 0.42], [0.34, y0 + 0.72], [0.12, y0 + 1.3], [0.3, 3]]; zig(L.map(([x, y]) => [x + 0.05, y + 0.02]), 0.1, 'rgba(60,64,190,0.65)'); zig(L, 0.055, WHITE); })); turned(() => { chip(1.22, -0.86, 0.17, 0.5, '#dff6ff', '#6a74ea'); chip(-1.2, -0.94, 0.1, 1.6, '#ffc9ea', '#8f6ae0'); }); ouch('diamond', 0, 0.06, 'wide', 'lid', 'wave', 0.21); },
  });

  // ---------- small pictures: painted once, stamped many times ----------
  /* How far a body reaches: to each side, up, down. */
  const ROOM = { dot: [[1.2, 0.94, 0.98], [1.12, 1.12, 1.04], [1.2, 1.26, 1.12], [1.28, 1.28, 1.26]], fire: [[1.1, 1.7, 1.04], [1.14, 2.2, 1.08], [1.28, 3.18, 1.1], [1.4, 3.18, 1.12]], water: [[1.1, 1.56, 1.04], [1.22, 1.7, 1.04], [1.38, 2.14, 1.12], [1.5, 2.12, 1.12]], ice: [[1.04, 0.82, 1.04], [1.12, 1.18, 1.06], [1.18, 1.6, 1.08], [1.28, 2.12, 1.12]], stone: [[1.2, 0.98, 0.98], [1.24, 1.32, 1.08], [1.34, 2.26, 1.14], [1.54, 1.98, 1.18]], slime: [[1.4, 0.78, 1.04], [1.46, 1.24, 1.08], [1.64, 1.54, 1.14], [1.8, 1.98, 1.2]], wood: [[1.04, 0.98, 1.1], [1.14, 1.3, 1.16], [1.38, 1.5, 1.18], [1.74, 1.66, 1.2]], gilt: [[1.18, 1.0, 1.0], [1.22, 1.14, 1.08], [1.46, 1.44, 1.12], [1.68, 1.72, 1.18]], happy: [[1.2, 0.84, 1.02], [1.3, 1.1, 1.08], [1.44, 1.38, 1.14], [1.56, 1.64, 1.18]], iron: [[1.08, 0.42, 1.04], [1.28, 0.74, 1.06], [1.5, 1.02, 1.1], [1.7, 1.3, 1.12]], angry: [[1.2, 1.22, 1.08], [1.34, 1.42, 1.1], [1.48, 1.62, 1.18], [1.68, 1.84, 1.24]], steam: [[1.18, 0.8, 1.04], [1.4, 1.04, 1.12], [1.62, 1.26, 1.16], [1.84, 1.74, 1.2]], sad: [[1.18, 1.12, 1.34], [1.28, 1.46, 1.7], [1.4, 1.78, 1.84], [1.54, 2.08, 2.04]], scared: [[1.04, 1.0, 1.52], [1.1, 1.4, 1.52], [1.12, 1.8, 1.52], [1.14, 2.3, 1.52]], mercury: [[1.16, 0.84, 1.14], [1.28, 1.2, 1.12], [1.44, 1.6, 1.12], [1.7, 1.94, 1.12]], diamond: [[1.2, 0.94, 1.14], [1.32, 1.12, 1.28], [1.48, 1.26, 1.42], [1.68, 1.4, 1.58]] };
  const FAIR = {}; for (const k in ROOM) FAIR[k] = ROOM[k].map(([w]) => min(1, 1.53 / w)); // in a run nobody is wider than one and a half times the circle that danger meets, so every blow is seen to be fair
  const SIZES = [12, 18, 28, 44, 70], SETS = new Map(); let made = 0, clock = -1; // SIZES: of the circle, in points
  function setOf(k, form, rim, body, px) {
    let z = 0; while (z < SIZES.length - 1 && SIZES[z] < px * 0.96) z++; const id = k + form + z + rim + (k === 'dot' ? body : ''); let s = SETS.get(id); if (s && s.D === V.D) return s; const m = SIZES[z];
    s = { D: V.D, m, k, form, rim, body, q: min(1, 190 / (m * V.D)), id: 'pal' + id, b: new Array(BEAT[k][0]).fill(null), f: {}, next: 0 }; if (SETS.size > 36) SETS.delete(SETS.keys().next().value); SETS.set(id, s); return s;
  }
  const ready = (s, m) => { Q = { sh: '', body: s.body, rim: s.rim, rw: clamp(0.95 / m, 0.02, 0.1) }; X.scale(m, m); };
  function bodyOf(s, i) { if (s.b[i]) return s.b[i]; if (made > 0) for (let j = 0; j < s.b.length; j++) if (s.b[j]) return s.b[j]; made++; const [w, u, d] = ROOM[s.k][s.form], m = s.m; return s.b[i] = sprite(s.id + 'b' + i, w * 2 * m, (u + d) * m, () => { X.translate(0, (u - d) / 2 * m); ready(s, m); BODY[s.k](s.form, i / s.b.length * TAU); }, s.q); }
  function lookOf(s, look, gx, gy) { const id = look === 'blink' || look === 'happy' || s.k === 'dot' || s.k === 'gilt' ? look : look + gx + gy; if (s.f[id]) return s.f[id]; made++; const m = s.m; return s.f[id] = sprite(s.id + id, 1.7 * m, 1.5 * m, () => { ready(s, m); face_(s.k, s.form, look, gx, gy); }, s.q); }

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
      run: drawn in a run (stamps). exact: the circle is exactly at x, y (always so when struck).
      Struck: from: the angle at which the thing is (default above), hr: how big the thing is (the circle is 1), deep: how far its edge is from the middle. */
  function draw(k, x, y, r, o = {}) {
    const px = r * BALL; if (px < 0.5 || !SET[k]) return; const hit = o.mood === 'hit', win = o.mood === 'win', t = o.t || 0, body = o.body || WHITE, ground = o.on || SET[k].bg, bad = o.bad || INK, form = clamp(o.form | 0, 0, 3), act = hit ? 0 : clamp(+(o.act || 0), 0, 1), rim = o.shade ? '' : rimOf(k, form, body, ground, bad), still = o.exact || hit;
    if (clock !== t) { clock = t; made = 0; } X.save(); X.translate(x, y); X.scale(px, px);
    if (hit) { const f = o.from === undefined ? UP : o.from, hr = o.hr || 0.66, d = (o.deep === undefined ? 0.67 : o.deep) + hr; Q = { t, sh: o.shade || '', body, rim, k, live: px * V.D, fine: clamp(px / 45, 1, 2), rw: clamp(0.95 / px, 0.02, 0.1), f, fx: cos(f), fy: sin(f), hr: hr + 0.02, hx: cos(f) * d, hy: sin(f) * d }; HIT[k](form); X.restore(); return; }
    if (!o.run && !still) { const [z, d] = FIT[k][form]; X.translate(0, d); X.scale(z, z); }
    else if (o.run) { const z = FAIR[k][form]; if (z < 1) X.scale(z, z); }
    // where it bends: the ground under it, at y = 1
    const vs = o.vs || 0, sx = clamp(o.sx === undefined ? -cos(o.va || 0) * vs : o.sx, -1.2, 1.2), sy = clamp(o.sy === undefined ? -sin(o.va || 0) * vs : o.sy, -1.2, 1.2), wake = o.wake || 0; idle(k, t, o.run || win || act || wake > 0.3 || o.shade); let up = L.y, s = L.s, a = L.a;
    if (o.full && !act) { const u = t * 1.5 % 1; if (u < 0.56) { const h = abs(sin(u / 0.56 * TAU)); up -= h * 0.2; s += (h - 0.35) * 0.13; } } // two small hops, a rest, again
    if (win) { const h = abs(sin(t * 5)); up -= h * 0.16; s += (h - 0.4) * 0.12; a += 0.05 * sin(t * 5); }
    if (up || s || a || L.x) { X.translate(L.x, 1 + up); if (a) X.rotate(a); X.scale(1 - s, 1 + s); X.translate(0, -1); }
    if (act) { const z = 1 + act * (0.13 + 0.025 * sin(t * 17)); X.scale(z, z); }
    if (!MOVE[k][0]) { const q = o.roll === undefined ? cos(o.va || 0) * vs * 0.4 : o.roll; if (q) X.rotate(clamp(k === 'stone' ? q : q * 0.6, -0.7, 0.7)); }
    else { const l = hypot(sx, sy); if (l > 0.01) { const [m, h] = MOVE[k], u = sx / l, v = sy / l, e = m * l, b = 1 - e * 0.45, c = e * 1.45, lift = 1 - h * 0.32 * sy; X.translate(0, 0.3); X.transform(b + c * u * u, c * u * v, c * u * v - h * sx, (b + c * v * v) * lift, 0, 0); X.translate(0, -0.3); } }
    if (o.run) { if (wake > 0.6) alert = 1; else if (wake < 0.35) alert = 0; }
    const look = win ? 'happy' : LOOKS.includes(o.mood) ? o.mood : act > 0.2 ? 'fierce' : (o.run ? alert : wake > 0.6) && L.look !== 'blink' ? 'wide' : L.look || 'calm', F = FACE[k][form], lx = clamp(o.lx || 0, -1, 1), ly = clamp(o.ly || 0, -1, 1), fx = F[0] + lx * 0.2 + sx * 0.05, fy = F[1] + ly * 0.13 + sy * 0.04, [n, fps] = BEAT[k];
    if (!o.shade && (o.run || px < 34)) {
      const S = setOf(k, form, rim, body, px), m = S.m, [, u, d] = ROOM[k][form], all = o.run || k === 'fire' ? n : 1, i = floor(t * fps * (1 + act * 0.5)) % all, B = bodyOf(S, i < 0 ? 0 : i), E = lookOf(S, look, lx > 0.4 ? 1 : lx < -0.4 ? -1 : 0, ly > 0.4 ? 1 : ly < -0.4 ? -1 : 0), w = B.w / m, h = B.h / m, w2 = E.w / m, h2 = E.h / m;
      X.drawImage(B.c, -w / 2, (d - u) / 2 - h / 2, w, h); X.drawImage(E.c, fx - w2 / 2, fy - h2 / 2, w2, h2);
      if (!made && S.next < all) { bodyOf(S, S.next++); } // the other frames are painted one by one, before they are needed; small pictures on the pages have one frame, and live by bending
    } else {
      Q = { sh: o.shade || '', body, rim, k, live: px * V.D, fine: clamp(px / 45, 1, 2), rw: clamp(0.95 / px, 0.02, 0.1) }; BODY[k](form, t * fps / n * TAU); X.translate(fx, fy); if (o.flat) { X.restore(); return; } if (Q.sh) { Q.sh = mix(Q.sh, lum(Q.sh) > 0.6 ? INK : WHITE, 0.75); face_(k, form, 'calm', lx, ly); } else face_(k, form, look, lx, ly);
    }
    X.restore();
  }
  return { draw, on, BALL, ink: k => SET[k].c, bg: k => SET[k].bg, deep: k => SET[k].d, light: k => SET[k].e };
})();
