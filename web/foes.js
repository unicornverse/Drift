"use strict";
/* The shadows: one family of soft black ghosts with two white eyes. What each kind looks like, how it moves, and how it ends. No rules here.
   Almost everything is painted once onto one sheet (sheet()) and stamped from it, so a phone draws all of them in one go. Only what must be liquid is a path: the tails of hunters, walls, the maw.
   White eyes without pupils: it only flies. Eyes with pupils: it has seen you. */
const Foe = (() => {
  const { sin, cos, min, max, abs, hypot, floor, ceil, random, atan2, PI } = Math, UP = -PI / 2, R0 = 10, WS = 480; // R0: the size of a head on the sheet. WS: how wide the sheet is
  const ICE = '#d9f1ff', DEEP = '#17305f', SUN = '#ffc928', wrap = a => a - Math.round(a / TAU) * TAU;

  // ---------- one way to draw everything liquid: a line that has a width at every point ----------
  const N = 48, F = n => new Float32Array(n), QX = F(N), QY = F(N), QW = F(N), SX = F(N), SY = F(N), SU = F(N), SV = F(N), LX = F(N * 2), LY = F(N * 2);
  /** Adds the first n points of the line (QX, QY, half width QW) to the path, as one soft body. Always clockwise, so bodies melt into each other. */
  function tube(n) {
    for (let i = 0; i < n; i++) { const a = i ? i - 1 : 0, b = i < n - 1 ? i + 1 : i, dx = QX[b] - QX[a], dy = QY[b] - QY[a], l = hypot(dx, dy) || 1, u = dy / l * QW[i], v = -dx / l * QW[i]; LX[i] = QX[i] + u; LY[i] = QY[i] + v; LX[2 * n - 1 - i] = QX[i] - u; LY[2 * n - 1 - i] = QY[i] - v; }
    X.moveTo(LX[0], LY[0]); const m = 2 * n; for (let i = 1; i < m - 1; i++) X.quadraticCurveTo(LX[i], LY[i], (LX[i] + LX[i + 1]) / 2, (LY[i] + LY[i + 1]) / 2); X.lineTo(LX[m - 1], LY[m - 1]); X.closePath(); }
  let dry = false; // frozen: no loose drops
  const blob = (x, y, r) => { if (r > 0.15) { X.moveTo(x + r, y); X.arc(x, y, r, 0, TAU); } }, bead = (x, y, r) => { if (!dry) blob(x, y, r); }, oval = (x, y, rx, ry, a = 0) => { X.moveTo(x + cos(a) * rx, y + sin(a) * rx); X.ellipse(x, y, rx, ry, a, 0, TAU); };
  /** Remembers the line as a back that things tear off from. */
  const spine = n => { for (let i = 0; i < n; i++) { const a = i ? i - 1 : 0, b = i < n - 1 ? i + 1 : i, dx = QX[b] - QX[a], dy = QY[b] - QY[a], l = hypot(dx, dy) || 1; SX[i] = QX[i]; SY[i] = QY[i]; SU[i] = -dy / l; SV[i] = dx / l; } };
  /** A thin strand beside the back, from point i0 to i1, o0 to o1 away from it, w wide where it begins. */
  function strand(n, i0, i1, o0, o1, w) { for (let j = 0; j < 5; j++) { const u = j / 4, k = min(n - 1.001, i0 + (i1 - i0) * u), i = floor(k), f = k - i, o = o0 + (o1 - o0) * u; QX[j] = SX[i] + (SX[i + 1] - SX[i]) * f + (SU[i] + (SU[i + 1] - SU[i]) * f) * o; QY[j] = SY[i] + (SY[i + 1] - SY[i]) * f + (SV[i] + (SV[i + 1] - SV[i]) * f) * o; QW[j] = w * (1 - u) * (0.75 + u); } tube(5); }

  /** How wide a body is at u, from its head (0) to the end of its tail (1). Full at the shoulders, so that a round head grows into it without a seam. */
  const taper = u => { const v = 1 - Math.pow(u, 1.3); return 0.99 * v * v + 0.15 * sin(u * PI); };

  // ---------- the shapes, at 0, 0, going to the right ----------
  /** The dart: a fast plain drop. ph 0..TAU is one full wag of its tail. */
  function drop(r, ph, len = 5.1, wag = 0.5) {
    const n = 8; for (let i = 0; i < n; i++) { const u = i / (n - 1); QX[i] = -u * len * r; QY[i] = wag * r * Math.pow(u, 1.4) * sin(ph - u * 3.6); QW[i] = r * taper(u); } spine(n); tube(n); blob(0, 0, r);
    const s = sin(ph), c = cos(ph); strand(n, 0.9, 4.1 + 0.5 * s, 0.6 * r, (0.72 + 0.12 * c) * r, 0.26 * r); strand(n, 1.0, 3.5 + 0.5 * c, -0.6 * r, (-0.84 - 0.1 * s) * r, 0.24 * r);
    for (let k = 0; k < 2; k++) { const q = (ph / TAU + k * 0.5) % 1; bead(-len * r * (0.86 + 0.34 * q), r * (k ? 0.34 : -0.3) * (0.4 + q), r * 0.2 * min(1, q * 4) * (1 - q)); } }
  const FRY = [0.94, 1, 0.88, 0.6, 0.36, 0.22, 0.16], FIN = [0.1, 0.24, 0.2, 0];
  /** One of a pack: a tiny quick thing with a split tail. */
  function fry(r, ph) {
    const n = 7; for (let i = 0; i < n; i++) { const u = i / (n - 1); QX[i] = r * (0.35 - u * 3); QY[i] = r * 0.62 * u * u * sin(ph - u * 2.6); QW[i] = r * FRY[i]; } tube(n); blob(0, 0, r); const y = r * 0.62 * sin(ph - 2.6);
    for (const q of [-1, 1]) { for (let j = 0; j < 4; j++) { const u = j / 3; QX[j] = -r * (2.4 + 1.5 * u); QY[j] = y * (0.8 + 0.5 * u) + q * r * (0.08 + 0.72 * u); QW[j] = r * FIN[j]; } tube(4); } }
  const CURL = [0, 0, 1.2, -0.8, -0.06, 1.24, -1.6, -0.06, 0.98, -2.35, 0.14, 0.74, -2.95, 0.62, 0.52, -3.1, 1.28, 0.37, -2.7, 1.8, 0.27, -2.08, 1.86, 0.18, -1.74, 1.5, 0.08];
  /** The pouncer: a wide heavy body whose back rolls up into one curl, like a wave. */
  function cloak(r, ph) { const n = 9, s = sin(ph), c = cos(ph); for (let i = 0; i < n; i++) { const u = i / (n - 1); QX[i] = r * (CURL[i * 3] + 0.2 * u * s); QY[i] = r * (CURL[i * 3 + 1] + 0.26 * u * c); QW[i] = r * CURL[i * 3 + 2]; } spine(n); tube(n); oval(0, 0, r, r * 1.22); strand(n, 1.0, 3.5 + 0.3 * s, -0.85 * r, (-1.2 - 0.1 * c) * r, 0.3 * r); const q = (ph / TAU) % 1; bead(-r * (3.1 + 0.9 * q), -r * (0.5 + 0.2 * q), r * 0.2 * (1 - q) * min(1, q * 5)); }
  /** The pouncer in the air: one long stroke of ink. */
  function streak(r) { const n = 8; for (let i = 0; i < n; i++) { const u = i / (n - 1); QX[i] = r * (0.2 - u * 9.5); QY[i] = 0; QW[i] = r * (0.96 * Math.pow(1 - u, 1.25) + 0.1 * sin(u * PI)); } spine(n); tube(n); oval(0, 0, r * 1.14, r * 0.95); strand(n, 0.8, 4.6, 0.8 * r, 0.7 * r, 0.2 * r); strand(n, 1, 3.8, -0.8 * r, -0.76 * r, 0.18 * r); blob(-r * 9.8, 0, r * 0.16); }
  /** The boom: an urchin with n soft spikes, r to their tips. k: how long the spikes are, 0..1. */
  function urchin(r, k = 1, n = 11, s = 0) { const b = r * (1 - 0.3 * k), d = TAU / n; for (let i = 0; i < n; i++) { const a = i * d + s, h = r * (0.92 + 0.08 * sin(i * 2.4)), at = (q, z, f) => f ? X.moveTo(cos(q) * z, sin(q) * z) : 0; if (!i) at(a - d / 2, b, 1); X.bezierCurveTo(cos(a - d * 0.24) * b, sin(a - d * 0.24) * b, cos(a - d * 0.05) * h * 0.84, sin(a - d * 0.05) * h * 0.84, cos(a) * h, sin(a) * h); X.bezierCurveTo(cos(a + d * 0.05) * h * 0.84, sin(a + d * 0.05) * h * 0.84, cos(a + d * 0.24) * b, sin(a + d * 0.24) * b, cos(a + d / 2) * b, sin(a + d / 2) * b); } X.closePath(); }
  /** What is left of a crash: a flat star of ink with round ends. s: which one. */
  function splat(r, s) {
    const n = 10, h = i => hash(s * 13 + (i % n)), d = PI / n, q = r * 0.42; X.moveTo(cos(-d) * q, sin(-d) * q); const far = [];
    for (let i = 0; i < n; i++) { const a = (i + 0.4 * (h(i) - 0.5)) / n * TAU, l = r * (i % 2 ? 0.56 + 0.36 * h(i + 3) : 0.80 + 0.20 * h(i + 5)), w = r * (0.055 + 0.045 * h(i + 7)), c = cos(a), z = sin(a), k = l - w, e = (i + 0.5) / n * TAU; far.push([c, z, l]); X.bezierCurveTo(c * q * 1.2 + z * w * 1.2, z * q * 1.2 - c * w * 1.2, c * k * 0.8 + z * w * 0.5, z * k * 0.8 - c * w * 0.5, c * k + z * w, z * k - c * w); X.arc(c * k, z * k, w, a - PI / 2, a + PI / 2); X.bezierCurveTo(c * k * 0.8 - z * w * 0.5, z * k * 0.8 + c * w * 0.5, c * q * 1.2 - z * w * 1.2, z * q * 1.2 + c * w * 1.2, cos(e) * q, sin(e) * q); }
    X.closePath(); far.forEach(([c, z, l], i) => { if (i % 2) blob(c * (l + r * 0.15), z * (l + r * 0.15), r * 0.045 * (0.7 + h(i))); }); }

  // ---------- eyes. Adds a pair to the path for a head of size r. top: how much the upper lid covers (0..1), tilt: above 0 angry, under 0 sad ----------
  function pair(r, rx, ry, gap, top = 0, tilt = 0) { for (const q of [-1, 1]) { const x = q * gap * r, a = rx * r, b = ry * r, c = top * 1.95, t = q * tilt * min(0.6, c), a0 = UP + c - t; if (top <= 0) { oval(x, 0, a, b); continue; } X.moveTo(x + cos(a0) * a, sin(a0) * b); X.ellipse(x, 0, a, b, 0, a0, UP - c - t + TAU); X.closePath(); } }
  /* name: [half width, half height, how far from the middle, lid, tilt] */
  const EYES = { fly: [0.23, 0.33, 0.38, 0.42, 1], wide: [0.25, 0.36, 0.39, 0.2, 1], see: [0.34, 0.40, 0.42, 0, 0], mad: [0.36, 0.43, 0.42, 0.38, 1], tired: [0.34, 0.36, 0.42, 0.72, -0.6], slit: [0.36, 0.36, 0.46, 0.68, 0.8], fear: [0.40, 0.48, 0.44, 0, 0], tiny: [0.29, 0.37, 0.41, 0, 0], sleepy: [0.28, 0.36, 0.42, 0.62, -0.3] };

  // ---------- the sheet ----------
  let S0 = null, key0 = '', cells = null;
  function sheet(bad) {
    const k = bad + V.D; if (k === key0) return; key0 = k; const L = [], r = R0; cells = {}; let x = 0, y = 0, h = 0;
    const cell = (n, l, r, u, d, f) => { const w = l + r + 2, q = u + d + 2; if (x + w > WS) { x = 0; y += h; h = 0; } cells[n] = [x, y, w, q, l + 1, u + 1]; L.push([x + l + 1, y + u + 1, f]); x += w; h = max(h, q); }, fill = (c, f) => () => { X.fillStyle = c; X.beginPath(); f(); X.fill(); };
    const line = (f, w) => () => { X.strokeStyle = WHITE; X.lineWidth = w; X.beginPath(); f(); X.stroke(); }, cold = (f, hi) => () => { X.beginPath(); dry = true; f(); dry = false; X.strokeStyle = ICE; X.lineWidth = 5.5; X.stroke(); X.fillStyle = DEEP; X.fill(); line(hi, 2)(); }, arc = z => () => X.arc(0, 0, r * z, -2.6, -1.5); // black, sealed in ice
    for (let i = 0; i < 8; i++) cell('drop' + i, 63, 12, 15, 15, fill(bad, () => drop(r, i / 8 * TAU))); for (let i = 0; i < 6; i++) cell('fry' + i, 42, 12, 19, 19, fill(bad, () => fry(r, i / 6 * TAU))); for (let i = 0; i < 6; i++) cell('cloak' + i, 44, 12, 16, 25, fill(bad, () => cloak(r, i / 6 * TAU))); for (let i = 0; i < 4; i++) cell('run' + i, 36, 12, 15, 15, fill(bad, () => drop(r, i / 4 * TAU, 2.7, 0.75))); cell('streak', 102, 14, 12, 12, fill(bad, () => streak(r)));
    cell('drop*', 60, 16, 16, 16, cold(() => drop(r, 1, 4.6, 0.3), arc(1.02))); cell('fry*', 44, 16, 22, 22, cold(() => fry(r, 1), arc(1))); cell('cloak*', 44, 16, 20, 28, cold(() => cloak(r, 1), () => { X.moveTo(-r * 0.9, -r * 1.2); X.quadraticCurveTo(r * 0.3, -r * 1.35, r * 0.85, -r * 0.6); }));
    cell('white', 63, 12, 15, 15, fill(WHITE, () => drop(r, 1))); cell('gold', 63, 14, 15, 17, () => { X.translate(0, 1.6); fill('#c97a00', () => drop(r, 1))(); X.translate(0, -1.6); fill(SUN, () => drop(r, 1))(); fill('#fff3c4', () => oval(1.5, -5, 4.6, 2.2, 0.4))(); }); cell('ember', 63, 12, 15, 15, fill('#ff7a1c', () => drop(r, 1))); cell('wet', 63, 12, 15, 15, fill('#1c5fc4', () => drop(r, 1)));
    cell('ball', 13, 13, 13, 13, fill(bad, () => blob(0, 0, r * 1.15))); cell('sea', 52, 52, 52, 52, fill(bad, () => urchin(50))); cell('sea*', 56, 56, 56, 56, cold(() => urchin(50), () => X.arc(0, 0, 34, -2.7, -1.5))); for (let i = 0; i < 3; i++) cell('ink' + i, 54, 54, 54, 54, fill(bad, () => splat(46, i + 1)));
    const lump = (c, li, s) => () => { const P = []; for (let i = 0; i < 6; i++) { const b = i / 6 * TAU, m = 9 * (0.75 + 0.45 * hash(s + i)); P.push(cos(b) * m * 1.15, sin(b) * m); } fill(c, () => { for (let i = 0; i < 12; i += 2) X.lineTo(P[i], P[i + 1]); X.closePath(); })(); fill(li, () => { X.moveTo(P[8], P[9]); X.lineTo(P[10], P[11]); X.lineTo(P[0], P[1]); X.lineTo(1, 0.5); X.closePath(); })(); };
    for (let i = 0; i < 3; i++) { cell('ice' + i, 13, 13, 13, 13, () => { const h = i * 2.2; fill('#7fc6f2', () => { X.moveTo(12, h - 3); X.lineTo(1, 7 - h); X.lineTo(-11, 3); X.lineTo(-5, -6 + h * 0.5); X.closePath(); })(); fill(WHITE, () => { X.moveTo(12, h - 3); X.lineTo(-11, 3); X.lineTo(-5, -6 + h * 0.5); X.closePath(); })(); }); cell('lump' + i, 13, 13, 13, 13, lump(bad, mix(bad, WHITE, 0.24), i * 5 + 3)); }
    for (const e in EYES) cell(e, 11, 11, 7, 7, fill(WHITE, () => pair(R0, ...EYES[e]))); cell('shut', 11, 11, 4, 4, line(() => { for (const q of [-1, 1]) { X.moveTo(q * 4 - 2.4, 0); X.quadraticCurveTo(q * 4, 1.6, q * 4 + 2.4, 0); } }, 1.5)); cell('dizzy', 11, 11, 5, 5, line(() => { for (const q of [-4.2, 4.2]) { X.moveTo(q - 2, -2); X.lineTo(q + 2, 2); X.moveTo(q + 2, -2); X.lineTo(q - 2, 2); } }, 1.6));
    for (const [n, z] of [['pup', 1.9], ['pin', 1.25]]) cell(n, 8, 8, 3, 3, fill(bad, () => { for (const q of [-4.2, 4.2]) blob(q, 0, z); })); cell('glint', 21, 21, 21, 21, fill(WHITE, () => { for (let i = 0; i < 4; i++) { const a = i * PI / 2, b = a + PI / 2; if (!i) X.moveTo(20, 0); X.bezierCurveTo(cos(a) * 5, sin(a) * 5, cos(b) * 5, sin(b) * 5, cos(b) * 20, sin(b) * 20); } blob(0, 0, 4.5); })); cell('squeeze+', 31, 31, 14, 14, line(() => { for (const q of [-1, 1]) { X.moveTo(q * 21, -9); X.lineTo(q * 6, 0); X.lineTo(q * 21, 9); } }, 5)); for (const e of ['see', 'fear']) cell(e + '+', 31, 31, 18, 18, fill(WHITE, () => pair(30, ...EYES[e])));
    for (const [n, c] of [['dot', bad], ['dotw', WHITE], ['dotb', '#7cc8ff'], ['dotg', SUN]]) cell(n, 6, 6, 6, 6, fill(c, () => blob(0, 0, 5)));
    S0 = sprite('foes' + bad, WS, y + h, () => { X.translate(-WS / 2, -(y + h) / 2); for (const [a, b, f] of L) { X.save(); X.translate(a, b); f(); X.restore(); } }); }
  /* The place of the camera is kept, so that a stamp costs one matrix and one picture. */
  let ma = 1, mb = 0, mc = 0, md = 1, me = 0, mf = 0, alpha = 1; const hold = () => { const m = X.getTransform(); ma = m.a; mb = m.b; mc = m.c; md = m.d; me = m.e; mf = m.f; alpha = X.globalAlpha; }, free = () => { X.setTransform(ma, mb, mc, md, me, mf); X.globalAlpha = alpha; };
  function put(n, x, y, a = 0, sx = 1, sy = sx) { const q = cells[n], c = a ? cos(a) : 1, s = a ? sin(a) : 0, D = S0.c.width / WS, A = c * sx, B = s * sx, C = -s * sy, E = c * sy; X.setTransform(ma * A + mc * B, mb * A + md * B, ma * C + mc * E, mb * C + md * E, ma * x + mc * y + me, mb * x + md * y + mf); X.drawImage(S0.c, q[0] * D, q[1] * D, q[2] * D, q[3] * D, -q[4], -q[5], q[2], q[3]); }
  const DROP = [0, 1, 2, 3, 4, 5, 6, 7].map(i => 'drop' + i), FRYS = [0, 1, 2, 3, 4, 5].map(i => 'fry' + i), CLOAK = [0, 1, 2, 3, 4, 5].map(i => 'cloak' + i), RUN = [0, 1, 2, 3].map(i => 'run' + i), at = (list, u) => list[floor((u % 1) * list.length)];

  // ---------- what a shadow remembers between two frames ----------
  const BODY = new WeakMap(), M = 9; let snap = [], snapW = [], snapB = [], iceT = 0, iced = false, lt = -1, eyeM = 0, P = [], LL = { bad: INK };
  function bodyOf(d) { let b = BODY.get(d); if (!b) BODY.set(d, b = { a: d.a, lean: 0, z: 0, gl: 0, s: hash(d.r * 31 + d.x * 0.7 + (d.id || 0)), c: null }); return b; }
  /** The rope a hunter pulls behind it. It swings, because every piece keeps its own speed. */
  function rope(d, b, r, dt) {
    const seg = r * (0.74 - 0.2 * b.z), c = cos(d.a), s = sin(d.a); let q = b.c; if (!q || hypot(q[0] - d.x, q[1] - d.y) > 90) { q = b.c = F(M * 4); for (let i = 0; i < M; i++) { q[i * 4] = d.x - c * seg * i; q[i * 4 + 1] = d.y - s * seg * i; } } if (!(dt > 0)) return;
    q[0] = d.x; q[1] = d.y; const keep = Math.exp(-dt * 7) * 0.8; for (let i = 1; i < M; i++) { const j = i * 4, ox = q[j], oy = q[j + 1]; let x = ox + (q[j + 2] - c * 34) * dt, y = oy + (q[j + 3] - s * 34) * dt; const dx = x - q[j - 4], dy = y - q[j - 3], l = hypot(dx, dy) || 1; x = q[j - 4] + dx / l * seg; y = q[j - 3] + dy / l * seg; q[j + 2] = clamp((x - ox) / dt * keep, -500, 500); q[j + 3] = clamp((y - oy) / dt * keep, -500, 500); q[j] = x; q[j + 1] = y; } }
  const DRIP = [0.34, 0.19, 0.14, 0.13];
  /** The body of a hunter as one path. k: how desperate it is. b.z: how tired. */
  function hunter(d, b, t, k) {
    const r = d.r * 1.2, q = b.c, z = b.z, hx = d.x - cos(d.a) * r * 0.12, hy = d.y - sin(d.a) * r * 0.12, w = 7 + 5 * (k > 0.4 ? 1 : 0), S = b.s;
    for (let i = 0; i < M; i++) { const u = i / (M - 1), j = i * 4, a = i ? j - 4 : 0, e = i < M - 1 ? j + 4 : j, dx = q[e] - q[a], dy = q[e + 1] - q[a + 1], l = hypot(dx, dy) || 1, o = r * (0.34 + 0.22 * k) * (1 - z * 0.6) * u * sin(t * w - i * 0.95 + S * 9); QX[i] = q[j] - dy / l * o; QY[i] = q[j + 1] + dx / l * o; QW[i] = r * (taper(u) + 0.14 * u * (1 - u) * sin(t * 6 - i * 1.5)); } QX[0] = hx; QY[0] = hy; spine(M);
    tube(M); oval(hx, hy, r * (1.02 + 0.08 * k - 0.05 * z), r * (1.02 - 0.05 * k + 0.05 * z), d.a);
    const f = sin(t * w * 0.8 + S * 5), g = cos(t * w * 0.7 + S * 3); strand(M, 0.9, 4.0 + 0.6 * f, 0.62 * r, (0.92 + 0.18 * g) * r, 0.28 * r); strand(M, 1.0, 3.5 + 0.6 * g, -0.62 * r, (-0.98 - 0.18 * f) * r, 0.26 * r); if (k > 0.3) { strand(M, 2.2, 5.6 + f, 0.42 * r, 0.95 * r * k, 0.15 * r); strand(M, 2, 5 - f, -0.42 * r, -0.95 * r * k, 0.15 * r); }
    for (let i = 0; i < 3; i++) { const v = (t * 1.1 + i / 3 + S) % 1, e = M - 1, o = v * 2.6, m = sin(i * 2.4 + S * 20) * r * 0.5 * v; bead(SX[e] + (SX[e] - SX[e - 1]) * o + SU[e] * m, SY[e] + (SY[e] - SY[e - 1]) * o + SV[e] * m, r * 0.21 * min(1, v * 5) * (1 - v)); }
    if (z > 0.05) for (let i = -1; i < 2; i++) { const l = r * z * (0.75 + 0.35 * sin(t * 2.2 + i * 2 + S * 9)), x = hx + i * r * 0.52, y = hy + r * (0.86 - 0.22 * i * i); for (let j = 0; j < 4; j++) { QX[j] = x; QY[j] = y - r * 0.3 + (l + r * 0.3) * j / 3; QW[j] = r * DRIP[j]; } tube(4); blob(x, y + l, r * 0.17); const v = (t * 0.8 + i * 0.37 + S + 1) % 1; blob(x, y + l + v * v * r * 3, r * 0.15 * (1 - v)); } } // it melts
  /** Eyes on a head. n: which, p: which pupils. */
  function look(n, p, x, y, r, tx, ty, lean = 0, open = 1, far = 0.3) { let dx = tx - x, dy = ty - y; const D = hypot(dx, dy) || 1; dx /= D; dy /= D; const z = r / R0, ex = x + dx * r * far, ey = y + dy * r * far * 0.85 - r * 0.06, w = z * (1 - 0.1 * abs(dx)); put(n, ex, ey, lean, w, z * open); if (p && open > 0.4) put(p, ex + dx * r * 0.13, ey + dy * r * 0.15, lean, w, z); }

  // ---------- walls ----------
  const WISP = [0.95, 0.5, 0.3, 0.17, 0];
  /** A long creature from the side q (-1 left, 1 right) whose face is at m. h: half its thickness. */
  function arm(m, q, y, h, end, t) {
    const L = abs(end - m), n = clamp(ceil(L / (h * 3)) + 2, 3, 26), hr = h * 1.1, wave = x => sin(x * 0.27 / h - t * 2.1 * q) * h * 0.16; for (let i = 0; i < n; i++) { const u = i / (n - 1), x = m + q * (hr + (L - hr) * u); QX[i] = x; QY[i] = y + wave(x) * min(1, i / 2); QW[i] = h * (i ? (i > 1 ? 0.95 : 1.05) + 0.05 * sin(i * 2.2 + t * 2) : 1.1); } tube(n); blob(m + q * hr, y, hr);
    const st = h * 4.4, c = min(14, floor((L - h * 2.7) / st)); for (let i = 0; i < c; i++) { const x = m + q * (h * 3 + i * st), s = sin(t * 1.8 + i * 2.3 + q), l = h * (0.75 + 1.05 * hash(i * 1.7 + 0.4)) * (1 + 0.18 * s), b = y + wave(x) - h * 0.55; for (let j = 0; j < 5; j++) { const u = j / 4; QX[j] = x + q * h * (0.5 + 2.1 * u * u + 0.25 * s * u); QY[j] = b - l * (1 - (1 - u) * (1 - u)); QW[j] = h * WISP[j]; } const ex = QX[4], ey = QY[4]; tube(5); const v = (t * 0.5 + i * 0.31) % 1; if (i % 2 === 0) bead(ex + q * h * v, ey - h * v * 0.9, h * 0.17 * (1 - v) * min(1, v * 5)); } }

  // ---------- the maw ----------
  /** The skin of the great shadow at x. */
  const skin = (w, x, t) => { let y = w.y + 2 + sin(x * 0.0165 + t * 0.95) * 8 + sin(x * 0.043 - t * 1.5) * 3.2; for (const a of w.arms) { const s = a.t < a.T ? ease(a.t / a.T * 1.4) : max(0, 1 - (a.t - a.T) * 3), d = (x - a.x) / 30; if (d > -3 && d < 3) y -= (34 + 2 * sin(t * 40)) * s * Math.exp(-d * d); } return y; };
  function sea(w, t, dy, c) { const W = V.W, st = 15, b = w.y + 90 + dy; X.fillStyle = c; X.beginPath(); X.moveTo(-20, b); let px = -20, py = skin(w, -20, t) + dy; X.lineTo(px, py); for (let x = st - 20; x <= W + 20 + st; x += st) { const y = skin(w, x, t) + dy; X.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2); px = x; py = y; } X.lineTo(W + 40, b); X.closePath(); X.fill(); }
  const NONE = { y: 0, arms: [] };
  function maw(g, w, t, L, dt, ice, scare) {
    const p = g.p, W = V.W, H = V.H, a0 = X.globalAlpha; if (w.y > H + 60) return; let busy = 0; X.lineJoin = 'round';
    if (!ice) { NONE.y = w.y; X.globalAlpha = a0 * 0.3; sea(NONE, t * 0.8 + 2, -13, L.bad); X.globalAlpha = a0; } else { X.strokeStyle = ICE; X.lineWidth = 7; } X.fillStyle = L.bad;
    for (const a of w.arms) { const v = clamp(a.v || 0, 0, 1); if (a.t < a.T) { busy = max(busy, 0.5); continue; } if (v <= 0.01) continue; busy = 1; const h = a.up * v, y0 = w.y + 20, y1 = w.y - h, n = 12, side = a.x > p.x ? -1 : 1; X.beginPath(); for (let i = 0; i < n; i++) { const u = i / (n - 1); QX[i] = a.x + sin(u * 4.4 - t * 9) * 4 * (1 - u) * min(1, h / 90) + side * 15 * Math.pow(1 - u, 6); QY[i] = y1 + 3 + (y0 - y1 - 3) * u + 13 * Math.pow(1 - u, 9); QW[i] = 1.5 + 14.5 * Math.pow(min(1, u * 3.6), 0.6) + 24 * Math.pow(u, 6); } tube(n); for (let i = 0; i < 2; i++) { const q = (t * 2.6 + i * 0.5) % 1; bead(QX[0] + side * (4 + 10 * q), y1 + 14 + 40 * q * q, 3.4 * (1 - q)); } X.fill(); if (ice) X.stroke(); }
    sea(w, t, 0, L.bad); if (ice) X.stroke(); X.fillStyle = L.bad; X.fillRect(-20, w.y + 88, W + 40, max(0, H - w.y - 60)); { X.beginPath(); for (let i = 0; i < 5; i++) { const x = ((hash(i + 40) * 0.12 + i * 0.24 + t * 0.022) % 1.2 - 0.1) * W, y = skin(w, x, t) + 5, l = 11 + 12 * hash(i + 3) + 3 * sin(t * 1.6 + i * 2); for (let j = 0; j < 5; j++) { const u = j / 4; QX[j] = x + 30 * u * u - 8 * u; QY[j] = y - l * (1 - (1 - u) * (1 - u)); QW[j] = 10 * WISP[j]; } tube(5); } X.fill(); if (ice) X.stroke(); }
    if (!ice) { X.beginPath(); for (let i = 0; i < 4; i++) { const v = (t * 0.33 + hash(i + 2)) % 1, x = W * (0.06 + 0.88 * hash(i + 9)); blob(x + sin(v * 5 + i) * 6, w.y - 6 - v * 46, 4.6 * (1 - v) * min(1, v * 6)); } X.fill(); }
    // its face: calm, heavy eyes that never leave you
    eyeM += ((p.x - W / 2) * 0.42 - eyeM) * (1 - Math.exp(-(dt || 0) * 2.2)); const ow = (w.hurt || 0) > g.t, cx = W / 2 + eyeM, cy = w.y + 48 + sin(t * 0.95) * 4, bl = (t * 0.23) % 1 < 0.03 ? 0.08 : 1, open = scare || ice ? 1 : 0.62 + 0.38 * busy, R = 52, dx = p.x - cx, dy = p.y - cy, D = hypot(dx, dy) || 1; X.save(); X.translate(cx, cy); X.rotate(clamp(dx / 900, -0.12, 0.12));
    if (ow) { X.strokeStyle = WHITE; X.lineWidth = 6; X.lineCap = 'round'; X.beginPath(); for (const q of [-1, 1]) { X.moveTo(q * 44, -10); X.lineTo(q * 24, 0); X.lineTo(q * 44, 10); } X.stroke(); X.restore(); return; } // that hurt
    X.scale(1, bl); X.fillStyle = WHITE; X.beginPath(); pair(R, 0.31, 0.37, 0.62, (1 - open) * 1.2, 0.6); X.fill(); if (bl > 0.5) { const e = open < 1 ? 4 : 0; X.fillStyle = L.bad; X.beginPath(); for (const q of [-1, 1]) blob(q * R * 0.62 + dx / D * 6, dy / D * 7 + e, scare || ice ? 5 : 8.5); X.fill(); X.fillStyle = WHITE; X.beginPath(); for (const q of [-1, 1]) blob(q * R * 0.62 + dx / D * 6 + 2.8, dy / D * 7 + e - 3, 2.3); X.fill(); } X.restore(); }

  // ---------- booms ----------
  const warnRing = bad => sprite('foeRing' + bad, 176, 176, () => { const a = X.globalAlpha; X.fillStyle = X.strokeStyle = bad; X.globalAlpha = 0.1; disc(0, 0, 80); X.globalAlpha = a; const n = 18, s = TAU / n; for (let i = 0; i < n; i++) ring(0, 0, 80, 3.6, i * s, i * s + s * 0.48); });
  function booms(g, t, L, ice, scare) { for (const b of g.booms) { const T = b.T || 1.1, k = clamp(b.t / T, 0, 1);
    if (!b.done && b.t < T) { free(); stamp(warnRing(L.bad), b.x, b.y, b.t * 0.7, ease(b.t * 5) * b.R / 80); const last = clamp((b.t - T + 0.16) / 0.16, 0, 1), r = b.R * (0.12 + 0.8 * k * k) * (1 - 0.2 * sin(last * PI)), x = b.x + (k > 0.6 && !ice ? sin(t * 74) * r * 0.075 * (k - 0.6) : 0), z = r / 50; if (ice) put('sea*', x, b.y, 0.3, z); else { const w = 0.045 * sin(t * 13 + b.x); put('sea', x, b.y, t * 0.5 + b.x, z * (1 + w), z * (1 - w)); } if (r > 7) { const f = k > 0.6 || ice || scare; const q = r * (0.56 + 0.06 * k), dx = g.p.x - x, dy = g.p.y - b.y, Q = hypot(dx, dy) || 1, e = q * 0.42, ex = x + dx / Q * q * 0.2, ey = b.y + dy / Q * q * 0.17; if (k > 0.8 && !ice) { put('squeeze+', ex, ey, 0, q / 30 * (1 + 0.15 * last)); continue; } put(f ? 'fear+' : 'see+', ex, ey, 0, q / 30); const w = q * (f ? 0.13 : 0.19) / 5; for (const o of [-e, e]) put('dot', ex + o + dx / Q * q * 0.13, ey + dy / Q * q * 0.15, 0, w); } }
    else { free(); const e = clamp((b.t - T - 0.03) / 0.27, 0, 1); if (e > 0.78) { hold(); continue; } const o = b.R * (1.04 + 0.12 * ease(e)), v = 0.62 * (1 - e), i = o * (1 - 0.3 * v) * min(0.985, e * 1.25); X.save(); X.translate(b.x, b.y); X.fillStyle = L.bad; X.beginPath(); urchin(o, v, 13, b.x); if (i > 1) { X.moveTo(i, 0); X.arc(0, 0, i, 0, TAU, true); } X.fill(); X.restore(); } } }

  // ---------- all of them ----------
  const desperate = d => d.h === 'hunt' ? Math.pow(clamp((d.hT || 0) / (d.hD || 4), 0, 1), 2.4) : 0, aimed = d => clamp((d.hT || 0) / (d.hD || 0.6), 0, 1), locked = d => (d.hD || 0.6) - (d.hT || 0) < 0.16;
  function draw(g, t, L, dt = 0) {
    const bad = L.bad; LL = L; sheet(bad); const D = g.darts, W = V.W, p = g.p, ice = g.on.freeze > 0, scare = !ice && g.on.scare > 0, n = D.length, real = t; if (t === lt) dt = 0; step(g, dt); lt = t;
    if (ice && !iced) iceT = t; iced = ice; const ft = ice ? ((g.full && g.full.freeze) || 6) - g.on.freeze : 0, thaw = ice && g.on.freeze < 0.7 ? sin(t * 62) * 1.3 : 0; if (ice) t = iceT; // frozen: their time stands still, and only trembles before it goes on
    const cold = (x, y) => ice && ft * 1500 > hypot(x - p.x, y - p.y), snapIn = (x, y) => 1 + 0.3 * (1 - ease((ft - hypot(x - p.x, y - p.y) / 1500) * 5)), shy = b => scare ? sin(t * 58 + b.s * 9) * 0.8 : 0;
    if (P.length) { hold(); for (const q of P) if (q.low) bit(q, g); free(); } const a0 = X.globalAlpha; X.save(); X.lineJoin = X.lineCap = 'round';
    for (const w of g.walls) { const a = w.gap - w.gw / 2, b = w.gap + w.gw / 2, y = w.y + thaw + (scare ? sin(t * 50) * 1.2 : 0); X.fillStyle = bad; X.beginPath(); dry = cold(w.gap, w.y); if (a > -20) arm(a, -1, y, 9, -34, t); if (b < W + 20) arm(b, 1, y, 9, W + 34, t); if (!dry) { X.fill(); continue; } X.strokeStyle = ICE; X.lineWidth = 6; X.stroke(); X.fillStyle = DEEP; X.fill(); X.strokeStyle = WHITE; X.lineWidth = 2; X.beginPath(); for (const [m, q] of [[a, -1], [b, 1]]) { X.moveTo(m + q * 6, y - 8); X.lineTo(m + q * 26, y - 9); X.moveTo(m + q * 36, y - 9); X.lineTo(m + q * 42, y - 9); } X.stroke(); } dry = false;
    // where a pouncer is going to jump: a thin shadow on the ground, sharp once it cannot change its mind
    for (const d of D) { if (d.kind !== 'pounce' || d.h !== 'aim' || ice || scare) continue; const k = aimed(d), set = locked(d), l = 46 + 110 * ease(k), c = cos(d.a), s = sin(d.a), w = set ? 9 : 7; X.globalAlpha = a0 * (set ? 0.42 : 0.10 + 0.12 * k); X.fillStyle = bad; X.beginPath(); const m = 20 + l * 0.22, e = 20 + l; X.moveTo(d.x + c * 18, d.y + s * 18); X.quadraticCurveTo(d.x + c * m - s * w, d.y + s * m + c * w, d.x + c * e, d.y + s * e); X.quadraticCurveTo(d.x + c * m + s * w, d.y + s * m - c * w, d.x + c * 18, d.y + s * 18); X.closePath(); X.fill(); } X.globalAlpha = a0;
    // hunters: every one is one path
    for (const d of D) { if (d.kind !== 'chase') continue; const b = bodyOf(d), k = scare ? 0 : desperate(d); if (dt > 0 && !ice) { b.lean += (clamp(wrap(d.a - b.a) / dt * 0.16, -0.5, 0.5) - b.lean) * (1 - Math.exp(-dt * 10)); b.z += ((d.h === 'tired' && !scare ? 1 : 0) - b.z) * (1 - Math.exp(-dt * 5)); } b.a = d.a; rope(d, b, d.r * 1.2, dt); X.beginPath(); dry = cold(d.x, d.y); hunter(d, b, t, k); if (!dry) { X.fillStyle = bad; X.fill(); continue; } X.strokeStyle = ICE; X.lineWidth = 6 * snapIn(d.x, d.y); X.stroke(); X.fillStyle = DEEP; X.fill(); X.strokeStyle = WHITE; X.lineWidth = 2.2; X.beginPath(); X.arc(d.x, d.y, d.r * 1.3, -2.7, -1.6); X.stroke(); } dry = false;
    hold(); booms(g, t, L, ice, scare);
    // bodies from the sheet
    for (const d of D) { const k = d.kind; if (k === 'chase') continue; const b = bodyOf(d), c = cold(d.x, d.y), q = c ? snapIn(d.x, d.y) : 1, x = d.x + thaw + shy(b), y = d.y;
      if (k === 'pack') put(c ? 'fry*' : at(FRYS, b.s + t * 2.6), x, y, d.a, d.r * 0.122 * q); else if (k === 'pounce') { const z = d.r * 0.112 * q; if (c) put('cloak*', x, y, d.a, z); else pounce(d, b, t, z, x, y, scare); }
      else { const z = d.r * 0.108 * q; if (scare) put(at(RUN, b.s + t * 3), x, y, d.a, z * 1.08); else put(c ? 'drop*' : at(DROP, b.s + t * 1.5), x, y, d.a, c ? z : z * (1 + 0.12 * clamp((d.s - 200) / 200, 0, 1)), z); } }
    // and all the eyes
    for (const d of D) { const b = bodyOf(d), k = d.kind, x = d.x + thaw + shy(b), y = d.y, r = d.r, c = cold(d.x, d.y); if (c || scare) { look('fear', 'pin', x, y, r * (k === 'chase' ? 1.2 : 1.1), p.x, p.y, 0, 1, 0.24); continue; } face(d, b, k, x, y, r, g.twin && (k === 'chase' || k === 'pack') ? g.twin : p, real); }
    for (const w of g.walls) { const near = 1.3 - abs(w.y - p.y) / 150, f = scare || cold(w.gap, w.y), bl = (real * 0.31 + w.gap) % 1 < 0.035 ? 0.12 : 1; for (const q of [-1, 1]) { const m = w.gap + q * w.gw / 2; if (q < 0 ? m > 22 : m < W - 22) look(f ? 'fear' : near > 0.45 ? 'see' : 'sleepy', f ? 'pin' : 'pup', m + q * 12, w.y + 0.5 + thaw, 10.5, p.x, p.y, 0, f ? 0.9 : bl, 0.2); } }
    free(); if (g.maw) maw(g, g.maw, t, L, dt, ice && ft > 0.1, scare); X.restore();
    // what was here, for the moment when somebody says that it is gone
    snap.length = n; for (let i = 0; i < n; i++) snap[i] = D[i]; snapW.length = g.walls.length; for (let i = 0; i < snapW.length; i++) snapW[i] = g.walls[i]; snapB.length = g.booms.length; for (let i = 0; i < snapB.length; i++) snapB[i] = g.booms[i]; }
  function face(d, b, k, x, y, r, to, t) {
    const bl = (t * 0.27 + b.s * 7) % 1 < 0.028 ? 0.12 : 1, c = cos(d.a), s = sin(d.a);
    if (k === 'chase') { r *= 1.2; const q = desperate(d); if (d.h === 'tired') look('tired', 'pup', x, y + r * 0.12, r, x + sin(t * 1.6 + b.s * 9) * 20, y + 40, 0.1 * sin(t * 1.3 + b.s * 5), 1, 0.2); else if (d.h === 'come') look('fly', null, x, y, r, x + c * 50, y + s * 50, b.lean, bl); else look(q > 0.5 ? 'mad' : 'see', q > 0.5 ? 'pin' : 'pup', x + sin(t * 70) * 0.6 * q, y, r * (1 + 0.1 * q) * (1 + 0.45 * (1 - ease((d.hT || 0) / 0.28))), to.x, to.y, b.lean, q > 0.5 ? 1 : bl); }
    else if (k === 'pack') look(d.h === 'tired' ? 'tired' : 'tiny', null, x, y, r * 1.22, to.x, to.y, 0, bl);
    else if (k === 'pounce') { if (d.h === 'leap') look('mad', null, x, y, r * 1.05, x + c * 50, y + s * 50, 0, 0.9); else if (d.h === 'tired') look('tired', 'pup', x, y, r * 1.15, x, y + 40, 0.08 * sin(t * 1.5), 1, 0.15); else if (d.h === 'aim') { const q = aimed(d), e = ease(q * 2.5) * r * 0.5, set = locked(d); look(set ? 'mad' : 'slit', 'pin', x - c * e + (set ? 0 : sin(t * 66) * 0.9 * q), y - s * e, r * (set ? 1.4 : 1.25), to.x, to.y, 0, set ? 1.1 : 1 - 0.3 * ease(q * 2), 0.28); } else look('wide', null, x, y, r * 1.15, to.x, to.y, 0, bl, 0.25); }
    else if (r > 4.5) { const dx = to.x - x, dy = to.y - y, Q = hypot(dx, dy) || 1; look(Q < 95 ? 'wide' : 'fly', null, x, y, r * 1.12, x + (dx / Q + c) * 40, y + (dy / Q + s) * 40 + 0.01, 0, bl); }
    if (b.gl > 0) { const e = 1 - b.gl / 0.32; put('glint', x + r * 0.95, y - r, e * 1.2, (0.42 + 0.03 * r) * sin(e * PI)); } }
  /** A pouncer glides, flattens, flies. */
  function pounce(d, b, t, z, x, y, scare) { const c = cos(d.a), s = sin(d.a), f = at(CLOAK, b.s + t * 1.1), w = 0.05 * sin(t * 5 + b.s * 9); if (scare) put(f, x, y, d.a, z * 0.9, z * 0.8);
    else if (d.h === 'aim') { const k = aimed(d), e = ease(k * 2.5); put(f, x - c * d.r * 0.5 * e + (locked(d) ? 0 : sin(t * 66) * 0.9 * k), y - s * d.r * 0.5 * e, d.a, z * (1 - 0.46 * e), z * (1 + 0.24 * e)); }
    else if (d.h === 'leap') { const e = ease((d.hT || 0) / 0.09); put('streak', x, y, d.a, z * (0.35 + 0.65 * e), z * (1.25 - 0.25 * e)); }
    else if (d.h === 'tired') put(f, x, y, d.a, z * (0.82 + w * 0.6), z * 0.92); else put(f, x, y, d.a, z * (1.02 + w), z * (1 - w)); }

  // ---------- how they end, and the small signals ----------
  const add = q => { if (P.length > 46) P.shift(); q.t = q.t || 0; q.a = q.a || 0; P.push(q); };
  function step(g, dt) { if (!(dt > 0)) return; dt = min(dt, 0.05); const go = g.on.freeze > 0 ? 0 : (g.vy || 0) * dt; let n = 0; for (const q of P) { q.t += dt; if (q.t >= q.l) continue; P[n++] = q; if (q.low) q.y += go; if (q.t < 0) continue; if (q.vx !== undefined) { q.x += q.vx * dt; q.y += q.vy * dt; if (q.gy) q.vy += q.gy * dt; if (q.fr) { const z = max(0, 1 - q.fr * dt); q.vx *= z; q.vy *= z; } } if (q.sp) q.a += q.sp * dt; } P.length = n; for (const d of g.darts) { const b = BODY.get(d); if (b && b.gl > 0) b.gl -= dt; } }
  const drops = (n, x, y, v, r, c = 'dot', gy = 0, up = 0) => { const o = random() * TAU; for (let i = 0; i < n; i++) { const a = o + (i + random() * 0.6) / n * TAU, s = v * (0.6 + random() * 0.6); add({ k: 'drip', n: c, x: x + cos(a) * r, y: y + sin(a) * r, vx: cos(a) * s, vy: sin(a) * s - up, gy, fr: 3.2, l: 0.32 + random() * 0.2, r: r * (0.34 + random() * 0.3) }); } };
  /** Which one it was: what stood nearest to that place in the last picture. null: nothing, the opening of a wall. */
  function was(x, y) { let b = null, m = 34; for (const d of snap) { const D = hypot(d.x - x, d.y - y) - (d.gone ? 8 : 0); if (D < m) { m = D; b = d; } } if (b) return { a: b.a, r: b.r * (b.kind === 'chase' ? 1.2 : 1.08) }; for (const w of snapW) if (abs(w.y - y) < 18) return abs(x - w.gap) < w.gw / 2 - 6 ? null : { a: x < w.gap ? 0 : PI, r: 11, wall: 1 }; for (const q of snapB) if (hypot(q.x - x, q.y - y) < 24) return { a: 0, r: clamp(q.R * 0.5 * Math.pow(q.t / (q.T || 1.1), 2) + 9, 9, 30), big: 1 }; return { a: PI / 2, r: 8 }; }
  const find = (e, g) => { let b = null, m = 60; for (const d of g.darts) { if (e.id !== undefined && d.id === e.id) return bodyOf(d); const D = hypot(d.x - e.x, d.y - e.y); if (D < m) { m = D; b = d; } } return b && bodyOf(b); };
  function fx(e, g) { switch (e.k) {
    case 'lock': case 'aim': { const b = find(e, g); if (b) b.gl = 0.32; break; }
    case 'leap': add({ k: 'kick', low: 1, x: e.x, y: e.y, a: e.a, l: 0.3 }); break;
    case 'tired': add({ k: 'sigh', x: e.x, y: e.y - 14, vx: 14, vy: -34, fr: 1.5, l: 0.7, r: 6 }); break;
    case 'crash': add({ k: 'ink', low: 1, x: e.x, y: e.y, a: random() * TAU, v: floor(random() * 3), l: 1.15, r: min(1.35, 0.72 + 0.09 * (e.n || 1)) }); drops(6, e.x, e.y, 330, 9); add({ k: 'stars', x: e.x, y: e.y, l: 0.5 }); break;
    case 'arm': if (g.maw) for (let i = 0; i < 3; i++) add({ k: 'drip', n: 'dot', x: e.x + (random() - 0.5) * 30, y: g.maw.y - 26, vx: 0, vy: -60 - 80 * random(), gy: 170, l: 0.55, t: -i * 0.16, r: 2.2 + random() * 1.6 }); break;
    case 'armUp': if (g.maw) for (const i of [-2, -1, 1, 2]) add({ k: 'drip', n: 'dot', x: e.x + i * 9, y: g.maw.y - 20, vx: i * 60 + random() * 40 - 20, vy: -250 * (0.5 + 0.7 * random()), gy: 700, l: 0.6, r: 2.2 + random() * 2.6 }); break;
    case 'pop': gone(e, g); break; } }
  const spread = (n, k, x, y, r, z, v, o) => { for (let i = 0; i < n; i++) { const b = o + (i + random() * 0.5) / n * TAU, s = v * (0.6 + 0.8 * random()); add({ k: 'bitof', n: k + i % 3, x: x + cos(b) * r * 0.6, y: y + sin(b) * r * 0.6, vx: cos(b) * s, vy: sin(b) * s - 80, gy: 660, a: b, sp: (random() - 0.5) * 12, l: 0.5 + random() * 0.12, z: z * (i % 2 ? 0.62 : 0.95) }); } };
  function gone(e, g) {
    const { x, y, how } = e, p = g.p; if (g.maw && g.maw.hurt > g.t && abs(y - g.maw.y) < 4) { drops(5, x, y - 10, 260, 11, 'dot', 700, 160); return; } const s = was(x, y); if (!s) return; const { r, a, wall } = s, z = r / R0, away = atan2(y - p.y, x - p.x), me = { x, y, a, z, wall };
    if (how === 'rush' || how === 'shield') { const b = away + (random() - 0.5) * 0.5, v = how === 'rush' ? 620 : 460; add({ ...me, k: 'bowl', vx: cos(b) * v, vy: sin(b) * v - 60, a: 0, sp: cos(b) < 0 ? -15 : 15, gy: 300, l: 0.62 }); }
    else if (how === 'freeze') { spread(wall ? 3 : s.big ? 6 : 5, 'ice', x, y, r, z, 160, away); add({ k: 'flash', x, y, l: 0.2, z: 0.9 + z * 1.2, a: random() }); }
    else if (how === 'big') add({ ...me, k: 'gulp', l: 0.2 });
    else if (how === 'scare') { add({ k: 'bub', x, y, l: 0.42, z: max(0.8, z) }); drops(6, x, y, 210, r * 0.9); }
    else if (how === 'bolt') { add({ ...me, k: 'cut', l: 0.13 }); for (let i = 0; i < 5; i++) add({ k: 'drip', n: 'dot', x: x - cos(a) * r * i * 0.9 + (random() - 0.5) * r, y: y - sin(a) * r * i * 0.9 + (random() - 0.5) * r, vx: (random() - 0.5) * 50, vy: 20 + random() * 40, gy: 120, t: -0.12, l: 0.4 + random() * 0.2, r: r * (0.4 - 0.05 * i) }); }
    else if (how === 'pal') { const k = e.pal || g.pal;
      if (k === 'fire') { add({ ...me, k: 'burn', l: 0.3 }); for (let i = 0; i < 5; i++) add({ k: 'ash', n: 'lump' + i % 3, x: x + (random() - 0.5) * r * 2, y: y + (random() - 0.5) * r, vx: (random() - 0.5) * 70, vy: -60 - random() * 90, a: random() * 6, sp: 5, t: -0.1 - random() * 0.1, l: 0.6 + random() * 0.35, r: r * (0.22 + 0.2 * random()) }); }
      else if (k === 'water') { add({ ...me, k: 'wash', vx: (random() - 0.5) * 160, vy: -430, fr: 1, sp: random() < 0.5 ? -10 : 10, l: 0.55 }); drops(4, x, y, 190, r * 0.9, 'dotb', 620, 120); }
      else if (k === 'stone') { spread(4, 'lump', x, y, r, z, 210, away); add({ k: 'flash', x, y, l: 0.16, z: 0.8 + z, a: random() }); }
      else if (k === 'gilt') { add({ ...me, k: 'gild', l: 0.42 }); add({ k: 'flash', x: x + r * 0.4, y: y - r * 0.5, l: 0.36, z: 0.6 + z * 0.6, sp: 3, t: -0.08 }); }
      else { add({ k: 'flash', x, y, l: 0.2, z: 0.8 + z, a: random() }); drops(6, x, y, 300, r); } }
    else drops(6, x, y, 280, r); }
  function bit(q, g) { if (q.t < 0) return; const k = q.t / q.l, z = 1 - k, s = q.z || 1; switch (q.k) {
    case 'drip': { const e = clamp(hypot(q.vx, q.vy) / 420, 0, 0.9), r = q.r * min(1, z * 1.7) / 5; put(q.n, q.x, q.y, atan2(q.vy, q.vx), r * (1 + e), r * (1 - e * 0.35)); break; }
    case 'bitof': put(q.n, q.x, q.y, q.a, s * min(1, z * 2.4)); break;
    case 'flash': put('glint', q.x, q.y, q.a, s * 0.8 * sin(min(1, 0.25 + k * 0.8) * PI)); break;
    case 'bowl': { const h = min(1, q.t * 14), r = s * min(1, z * 2.6); for (let i = 2; i; i--) put('ball', q.x - q.vx * 0.022 * i, q.y - q.vy * 0.022 * i, 0, r * (0.72 - 0.22 * i)); put('ball', q.x, q.y, atan2(q.vy, q.vx), r * (1.5 - 0.5 * h), r * (0.6 + 0.4 * h)); put('dizzy', q.x, q.y, q.a, r * 1.1); break; } // it rolls away, seeing stars
    case 'gulp': { const e = k * k, x = lerp(q.x, g.p.x, e), y = lerp(q.y, g.p.y, e), w = s * (1 - 0.65 * e); put(q.wall ? 'ball' : 'run1', x, y, atan2(g.p.y - q.y, g.p.x - q.x), w * (1 + 0.9 * sin(k * PI)), w); if (k < 0.75) look('fear', 'pin', x, y, w * R0, q.x * 2 - g.p.x, q.y * 2 - g.p.y, 0, 1, 0.1); break; }
    case 'bub': { const e = ease(k * 2.2), y = q.y - 3 * e, u = s * (1.15 + 0.25 * sin(e * PI)); if (k < 0.2) put('ball', q.x, q.y, 0, s * (1 + k * 2.2)); X.globalAlpha = alpha * min(1, z * 2.6); put('fear', q.x, y, 0, u, u * (k > 0.62 ? max(0.1, 1 - (k - 0.62) * 5) : 1)); if (k < 0.62) put('pin', q.x, y, 0, u); X.globalAlpha = alpha; break; } // only its last look stays
    case 'cut': put(q.wall ? 'dotw' : 'white', q.x, q.y, q.a, s * (1.25 - 0.2 * k) * (q.wall ? 2.4 : 1)); break;
    case 'burn': { const u = s * min(1, z * 1.6); put(q.wall ? 'ball' : 'ember', q.x, q.y, q.a, u * (1.16 + 0.06 * sin(k * 20))); if (!q.wall) put(at(DROP, k * 0.9), q.x, q.y, q.a, u * 0.84); break; }
    case 'ash': { const r = q.r / 9 * min(1, z * 1.8); X.globalAlpha = alpha * min(1, z * 1.5); put(q.n, q.x + sin(q.t * 6 + q.a) * 4, q.y, q.a, r, r * (0.4 + 0.5 * abs(sin(q.a)))); X.globalAlpha = alpha; break; }
    case 'wash': { const wet = k > 0.18, u = s * min(1, z * 2); put(q.wall ? wet ? 'dotb' : 'ball' : wet ? 'wet' : 'drop2', q.x, q.y, q.a, q.wall && wet ? u * 2 : u); if (!q.wall && k < 0.7) put('dizzy', q.x, q.y, q.a, u); break; }
    case 'gild': { const e = max(0, k - 0.5) * 2, u = s * (1 + 0.3 * (1 - ease(k * 5))) * (q.wall ? 2.2 : 1); put(q.wall ? 'dotg' : 'gold', q.x, q.y + e * e * 26, q.a, u * (1 - 0.75 * e), u * (1 - 0.35 * e)); if (!q.wall && k < 0.6) put('shut', q.x, q.y, 0, s); break; }
    case 'sigh': X.globalAlpha = alpha * 0.7 * z; put('dotw', q.x, q.y, 0, q.r * (0.1 + 0.12 * k)); put('dotw', q.x + 6, q.y + 5, 0, q.r * (0.055 + 0.065 * k)); X.globalAlpha = alpha; break;
    case 'kick': { const e = ease(k), c = cos(q.a), n = sin(q.a); X.globalAlpha = alpha * z; for (const o of [-1, 0, 1]) put('dot', q.x - c * (6 + 26 * e) - n * o * (8 + 16 * e), q.y - n * (6 + 26 * e) + c * o * (8 + 16 * e), q.a, 1.5 * z + 0.5, 0.7 * z); X.globalAlpha = alpha; break; }
    case 'ink': { const e = spring(q.t * 8), fade = clamp((q.t - 0.24) / 0.25, 0, 1), c = cos(q.a), n = sin(q.a), o = q.r * 11, u = q.r * 1.15 * min(1.2, e) * clamp((0.42 - q.t) * 9, 0, 1); X.globalAlpha = alpha * (1 - 0.72 * fade) * clamp((q.l - q.t) / 0.4, 0, 1); put('ink' + q.v, q.x, q.y, q.a, q.r * e * (1 + 0.05 * k)); X.globalAlpha = alpha; if (u > 0.05) { const f = q.t < 0.13 ? 'fear' : 'dizzy', h = abs(c) > 0.5 ? n * 0.5 : n > 0 ? 0.4 : -0.4; put(f, q.x - o, q.y - o * h, -0.3, u); put(f, q.x + o, q.y + o * h, 0.25, u); } break; } // two shadows, one stain, four eyes
    case 'stars': { const e = ease(k * 1.4); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; put('glint', q.x + cos(a) * (18 + 30 * e), q.y + sin(a) * (18 + 30 * e), a, 0.36 * sin(k * PI)); } break; }
  } }
  /** The ends of shadows, above everything. */
  function over(g, t, dt) { if (!P.length) return; sheet(LL.bad); hold(); for (const q of P) if (!q.low) bit(q, g); free(); }
  function reset() { P = []; snap = []; snapW = []; snapB = []; iced = false; lt = -1; eyeM = 0; if (V.W) sheet(LL.bad); } // painted here, so that it never costs a frame in a run

  // ---------- one alone, for menus and the end picture ----------
  const MOOD = { wicked: ['fly', 0], see: ['see', 0.19], mad: ['mad', 0.13], sleepy: ['sleepy', 0.16], tired: ['tired', 0.17], wow: ['fear', 0.13], fear: ['fear', 0.13] };
  /** kind 'dart', 'chase', 'pounce', 'pack': x, y the middle of its head, r its radius, a where it goes. 'wall': x, y the middle of its end, r half its thickness, a 0: it comes from the left, PI: from the right. 'blast' or 'boom': x, y, r the urchin. 'maw': x, y the middle of its skin, r the size of its face.
      o.c its colour, o.eye the colour of its eyes, o.mood one of MOOD, o.t its clock, o.look [x, y] where it looks, o.end where a wall begins (or it starts off the screen), o.ice 1: frozen. */
  function one(kind, x, y, r, a = PI / 2, o = {}) {
    if (kind === 'boom') kind = 'blast'; const t = o.t || 0, c = o.c || INK, [ek, pup] = MOOD[o.ice ? 'fear' : o.mood || { wall: 'sleepy', blast: 'wow', chase: 'see', maw: 'sleepy', pounce: 'mad' }[kind] || 'wicked'], [u, v] = o.look || [cos(a), sin(a)]; let hx = x, hy = y, R = r; X.save(); X.fillStyle = c; X.lineJoin = X.lineCap = 'round'; dry = !!o.ice;
    if (kind === 'maw') { NONE.y = y; sea(NONE, t, 0, c); X.fillRect(-20, y + 88, V.W + 40, max(0, V.H - y - 60)); hy = y + r; }
    else { X.beginPath(); if (kind === 'wall') { const q = cos(a) > 0 ? -1 : 1; arm(x, q, y, r, o.end === undefined ? (q < 0 ? -40 : V.W + 40) : o.end, t); hx = x + q * r * 1.3; R = r * 1.1; } else { X.save(); X.translate(x, y); const ph = t * 5; if (kind === 'blast') { X.rotate(t * 0.35); urchin(r); R = r * 0.68; } else { X.rotate(a); if (kind === 'pack') fry(r, ph); else if (kind === 'pounce') cloak(r, ph); else if (kind === 'chase') { drop(r, ph * 0.8, 5.6, 1.15); strand(8, 1.6, 4.6 + 0.5 * sin(ph), 0.5 * r, r, 0.16 * r); } else drop(r, ph); } X.restore(); }
      if (o.ice) { X.strokeStyle = ICE; X.lineWidth = r * 0.5; X.stroke(); X.fillStyle = DEEP; } X.fill(); dry = false; if (o.ice) { X.strokeStyle = WHITE; X.lineWidth = r * 0.18; X.beginPath(); X.arc(hx, hy, R * 0.86, -2.5, -1.7); X.stroke(); }
      else if (r > 24) { const h = X.createRadialGradient(hx - R * 0.3, hy - R * 0.42, 0, hx - R * 0.2, hy - R * 0.3, R * 0.66); h.addColorStop(0, mix(c, '#8d86c8', 0.22)); h.addColorStop(1, c); X.fillStyle = h; disc(hx - R * 0.2, hy - R * 0.3, R * 0.66); } } // large, it is a round soft thing in a quiet light
    const E = EYES[ek], l = hypot(u, v) || 1; X.translate(hx + u / l * R * 0.28, hy + v / l * R * 0.24 - R * 0.06); X.fillStyle = o.eye || WHITE; X.beginPath(); pair(R, ...E); X.fill(); if (pup) { X.fillStyle = o.ice ? DEEP : c; X.beginPath(); for (const q of [-1, 1]) blob(q * E[2] * R + u / l * R * (E[3] > 0.5 ? 0.07 : 0.12), E[3] > 0.5 ? R * 0.12 : v / l * R * 0.14, R * pup); X.fill(); } X.restore(); }

  return { draw, one, fx, over, reset };
})();
