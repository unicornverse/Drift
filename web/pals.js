"use strict";
/* The characters you can play as. Each has its own bright colours, one shape nobody else has, and a big face. A few exact flat shapes, one clean outline around all of them: the outline is what says "this is you", so it is white, and black only where danger itself is white.
   Everything is drawn in units: the circle that danger meets has radius 1. The shape says what the character starts with. */
const Pal = (() => {
  const { sin, cos, PI, abs, min, max, asin, sqrt } = Math, BALL = 0.64; // that circle, as a part of the size that is asked for
  /* bg: the colour of its own page. c: its body, d: the deep tone, e: the light or second one */
  const SET = {
    dot: { bg: '#f4452a', c: WHITE, d: INK, e: WHITE },
    fire: { bg: '#c8260f', c: '#ff7a1a', d: '#8f0a2a', e: '#ffd12b' }, water: { bg: '#0b57b8', c: '#2aa5ff', d: '#0d4f9e', e: '#bfe9ff' }, stone: { bg: '#3b4256', c: '#8b93a6', d: '#4b5266', e: '#c3cddd' }, gilt: { bg: '#7a3df0', c: '#ffc21f', d: '#b06a00', e: '#fff3b8' }, // rough, to be redrawn
    zip: { bg: '#ffb81c', c: '#f5203c', d: '#8f0a2a', e: '#d3dcea' },
    lull: { bg: '#f58fa6', c: '#2fd6ae', d: '#ff5a36', e: '#ffd9bd' },
    kit: { bg: '#13a396', c: '#ff3f9b', d: '#b3106a', e: '#ffb3d6' },
    nib: { bg: '#c3f03f', c: '#7a34f0', d: '#2c0a66', e: '#ff5fa2' },
    tank: { bg: '#ffb27a', c: '#a4e34c', d: '#178a4a', e: '#3fb75e' },
    puff: { bg: '#2f6fe4', c: '#ff8c1a', d: '#c33a10', e: '#ffe3b0' },
    wisp: { bg: '#6a3fe8', c: '#35c4ff', d: '#0d4f9e', e: '#a8e8ff' },
    mix: { bg: '#e84f86', c: '#8be03a', d: '#0f7f5a', e: '#ffd42e' },
  };
  const MIXED = ['#19b8e8', '#ffd42e', '#ff4f5e', '#9a5cf5']; // the bands of Mix. They move on, one at a time
  const MID = { zip: [0, 0.62], lull: [0, 0.08], kit: [0.72, 0.26], nib: [0, 0], tank: [-0.16, -0.1], puff: [0.14, 0], wisp: [0.5, -0.18], mix: [0.5, 0.12] }; // moves the picture so that the whole of it is in the middle, only where the circle need not be exactly on x, y

  const FIT = { zip: 0.94, lull: 0.86, kit: 0.8, nib: 1, tank: 0.8, puff: 0.86, wisp: 0.88, mix: 0.84 }; // on the pages the whole of each fits the same place. In a run and when struck they are as big as they are

  const lum = c => { const [r, g, b] = rgb(c); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; }, dist = (a, b) => { const p = rgb(a), q = rgb(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
  /** The colour of the bits that fly off k: its own, unless danger or the ground looks like it. */
  const on = (k, ground, bad = INK, body = WHITE) => { const c = SET[k].c; return dist(c, bad) > 110 && dist(c, ground) > 60 ? c : body; };

  // ---------- exact shapes ----------
  const at = (x, y, a, f) => { X.save(); X.translate(x, y); X.rotate(a); f(); X.restore(); }, poly = (...p) => { for (let i = 0; i < p.length; i += 2) X[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); X.closePath(); }, circ = (x, y, r) => { X.moveTo(x + r, y); X.arc(x, y, r, 0, TAU); X.closePath(); };
  /** A spiral of n half circles with d between its turns, from the middle outwards. */
  const spiral = (n, d, r0) => { let x = 0, q = r0; for (let i = 0; i < n; i++) { const top = i % 2 === n % 2; X.arc(x + (top ? q : -q), 0, q, top ? PI : 0, top ? TAU : PI); x += top ? q * 2 : -q * 2; q += d; } };

  /** o: t time. shade: one flat colour for a character you do not have yet; only its eyes shine. lx, ly: where it looks (-1..1). mood: 'hit' when it has just been struck, 'win' for a new best. bad: the colour of danger here. body: the colour of the plain dot in this world. va, vs: which way and how fast (0..1) it moves. wake 0..1: danger is near. run: drawn in a run. exact: the circle is exactly at x, y (always so when struck). eyes: the plain dot gets eyes too. thread: the tail of Kit is drawn somewhere else. */
  function draw(k, x, y, r, o = {}) {
    if (!MID[k]) { X.fillStyle = k === 'dot' ? (o.body || WHITE) : SET[k].c; if (o.shade) X.fillStyle = o.shade; disc(x, y, r * BALL); return; }
    const t = o.t || 0, hit = o.mood === 'hit', win = o.mood === 'win', sh = o.shade, C = SET[k], px = r * BALL, edge = o.bad === WHITE ? INK : WHITE, OW = clamp(1.5 / px + 0.055, 0.07, 0.24), vs = hit ? 0 : o.vs || 0, dir = cos(o.va || 0) * vs, m = hit || o.exact ? [0, 0] : MID[k], q0 = k.charCodeAt(0) * 0.13 + k.length * 0.21;
    if (px < 0.5) return;
    let parts = []; const part = (c, f, w = 0) => parts.push([sh || c, f, w]), inner = (c, f) => { if (!sh) parts.push([c, f, -1]); };
    /** The outline goes around all the parts together, then the parts lie on it. */
    const flush = () => { X.lineJoin = X.lineCap = 'round'; if (!sh) { X.fillStyle = X.strokeStyle = edge; for (const [, f, w] of parts) if (w >= 0) { X.lineWidth = w + OW * 2; X.lineCap = w ? 'butt' : 'round'; X.beginPath(); f(); X.stroke(); if (!w) X.fill(); } } X.lineCap = 'butt'; for (const [c, f, w] of parts) { X.beginPath(); f(); if (w > 0) { X.lineWidth = w; X.strokeStyle = c; X.stroke(); } else { X.fillStyle = c; X.fill(); if (sh) { X.lineWidth = 0.03; X.strokeStyle = c; X.stroke(); } } } parts = []; };
    const lx = clamp(o.lx || 0, -1, 1), ly = clamp(o.ly || 0, -1, 1), wake = o.wake || 0;
    /** One big eye. open 0..1: how much the lid leaves, lean: how the lid slants. */
    const eye = (x, y, s, lid, open = 1, lean = 0, gx = lx, gy = ly, slit = 0, late = 0) => {
      if (sh) { if (px < 9) return; X.fillStyle = lum(sh) > 0.6 ? INK : mix(sh, WHITE, 0.8); X.beginPath(); circ(x, y, s * 0.62); X.fill(); return; }
      const shut = (t * 0.27 + q0 + late) % 1 < 0.032, op = shut ? 0 : open + (min(1, open + 0.3) - open) * wake, h = asin(clamp(op * 2 - 1, -1, 1)); X.fillStyle = lid; X.beginPath(); circ(x, y, s); X.fill();
      if (op < 0.1) { X.fillStyle = INK; X.fillRect(x - s * 0.8, y + s * 0.1, s * 1.6, s * 0.26); return; }
      const p = s * (0.6 - 0.12 * wake), cap = () => at(x, y, lean, () => { X.arc(0, 0, s, -h, PI + h); X.closePath(); }); X.save(); X.beginPath(); cap(); X.clip(); X.fillStyle = WHITE; X.fillRect(x - s, y - s, s * 2, s * 2); X.fillStyle = INK; X.beginPath(); const ex = x + gx * (s - p) * 0.95, ey = y + gy * (s - p) * 0.95 + (1 - op) * s * 0.35; if (slit) X.ellipse(ex, ey, p * (0.5 + 0.4 * wake), p * 1.2, 0, 0, TAU); else X.arc(ex, ey, p, 0, TAU); X.fill(); X.restore();
    };
    /** Both eyes. Struck: one stares, one is squeezed shut. A new best: both laugh. */
    const eyes = (x, y, gap, s, lid, open = 1, lean = 0, slit = 0) => {
      const line = lum(lid) > 0.36 ? INK : WHITE;
      if (sh || !(hit || win)) { eye(x - gap, y, s, lid, open, lean, lx, ly, slit); eye(x + gap, y, s, lid, open, -lean, lx, ly, slit); return; }
      if (win) { X.strokeStyle = line; X.lineWidth = s * 0.42; X.lineCap = 'butt'; for (const q of [-1, 1]) { X.beginPath(); X.arc(x + q * gap, y + s * 0.45, s * 0.72, PI, TAU); X.stroke(); } return; }
      X.fillStyle = WHITE; X.beginPath(); circ(x - gap, y, s * 1.2); X.fill(); X.fillStyle = INK; X.beginPath(); circ(x - gap, y, s * 0.5); X.fill(); X.fillStyle = line; at(x + gap * 1.12, y, -0.42, () => X.fillRect(-s * 0.9, -s * 0.22, s * 1.8, s * 0.44));
    };

    X.save(); X.translate(x, y); X.scale(px, px); if (!o.run && !o.exact && !hit) X.scale(FIT[k], FIT[k]); if (hit && k === 'lull') { X.translate(-0.12, 0.06); X.scale(0.88, 0.88); } X.translate(m[0], m[1]); if (!hit) X.rotate(dir * 0.2);
    switch (k) {
      case 'zip': { // a rabbit, and its ears are a magnet
        const twitch = max(0, sin(t * 1.3)) ** 12 * sin(t * 26) * 0.09, ear = (q, a) => { const box = (y, h) => () => at(q * 0.67, -0.7, a, () => X.rect(-0.33, y, 0.66, h)); part(C.c, box(-1.25, 1.35)); part(C.e, box(-1.45, 0.5)); };
        part(C.e, () => circ(-1, 0.72, 0.36)); part(C.c, () => circ(-0.67, -0.7, 0.33)); part(C.c, () => circ(0.67, -0.7, 0.33)); ear(-1, hit ? -0.8 : -dir * 0.5 - 0.05); ear(1, hit ? 0.8 : -dir * 0.62 + 0.05 + twitch); part(C.c, () => { X.moveTo(-1, -0.72); X.lineTo(-1, 0.02); X.arc(0, 0.02, 1, PI, 0, true); X.lineTo(1, -0.72); X.lineTo(0.34, -0.72); X.arc(0, -0.72, 0.34, 0, PI); X.closePath(); });
        inner(WHITE, () => { X.rect(-0.235, 0.5, 0.22, 0.32); X.rect(0.015, 0.5, 0.22, 0.32); }); flush(); eyes(0, 0.08, 0.45, 0.39, C.c); break; }
      case 'lull': { // a snail that is nearly asleep
        const nod = hit ? 0 : sin(t * 1.1) * 0.07, ex = 1.12, ey = -0.62 + nod; part(C.c, () => { X.moveTo(-1.85, 1.1); X.lineTo(-0.9, 0.55); X.lineTo(0.3, 0.55); X.lineTo(0.72, 0); X.arc(1.12, 0.1, 0.4, PI, TAU); X.lineTo(1.52, 0.7); X.arc(1.12, 0.7, 0.4, 0, PI / 2); X.closePath(); });
        for (const q of [-1, 1]) { part(C.c, () => { X.moveTo(ex + q * 0.2, 0.1); X.lineTo(ex + q * 0.42, ey); }, 0.22); part(C.c, () => circ(ex + q * 0.42, ey, 0.42)); }
        part(C.d, () => circ(-0.32, -0.12, 1.08)); flush(); if (!sh) { X.strokeStyle = C.e; X.lineWidth = 0.26; X.lineCap = 'butt'; at(-0.28, -0.1, 0.5, () => { X.beginPath(); spiral(3, 0.235, 0.16); X.stroke(); }); }
        eyes(ex, ey, 0.42, 0.43, C.c, 0.44 - 0.18 * wake); break; }
      case 'kit': { // a cat on the end of a long ribbon
        const w = hit ? 0 : sin(t * 1.9) * 0.2; if (!o.thread) { part(C.d, () => { X.moveTo(-0.2, 0.76); X.lineTo(-1.42, 0.76); X.arc(-1.42, 0.26, 0.5, PI / 2, PI); }, 0.42); part(C.c, () => { X.moveTo(-1.92, 0.27); X.lineTo(-1.92, -0.62); X.arc(-2.3, -0.62, 0.38, 0, -PI * 0.9 - w, true); }, 0.42); }
        for (const q of [-1, 1]) { const s = hit ? 0.4 : 0; part(C.c, () => poly(q * 0.99, 0, q * (1.04 + s), -1.62 + s * 0.8, q * 0.12, -0.92)); inner(C.d, () => poly(q * 0.84, -0.62, q * (0.86 + s * 0.85), -1.2 + s * 0.6, q * 0.44, -0.84)); }
        part(C.c, () => circ(0, 0, 1)); inner(C.e, () => { circ(-0.19, 0.6, 0.21); circ(0.19, 0.6, 0.21); }); inner(C.d, () => poly(-0.17, 0.4, 0.17, 0.4, 0, 0.6)); flush(); eyes(0, -0.06, 0.45, 0.42, C.c, 0.9, 0.16, 1); break; }
      case 'nib': { // more mouth than anything else
        const bite = max(o.bite || 0, hit ? 0 : max(0, sin(t * 1.5)) ** 14), h = hit ? 0.95 : 0.86 * (1 - 0.8 * min(1, bite)), W = 1.06, B = 1.32, y0 = -0.02, y1 = y0 + h; part(C.c, () => { X.arc(0, -0.22, W, PI, TAU); X.lineTo(W, y0); X.lineTo(B, y1); X.ellipse(0, y1, B, 0.54, 0, 0, PI); X.lineTo(-W, y0); X.closePath(); });
        inner(C.d, () => poly(-W, y0, W, y0, B, y1, -B, y1)); inner(C.e, () => { X.ellipse(0, y1, 0.7, h * 0.42, 0, PI, TAU); X.closePath(); }); inner(WHITE, () => { const z = min(0.4, h * 0.5), s = W * 2 / 5, l = B * 2 / 5; for (let i = 0; i < 5; i++) poly(-W + i * s, y0, -W + (i + 1) * s, y0, -W + (i + 0.5) * s, y0 + z); for (const i of [0, 4]) poly(-B + i * l, y1, -B + (i + 1) * l, y1, -B + (i + 0.5) * l, y1 - z); });
        flush(); eyes(0, -0.56, 0.45, 0.41, C.c, 0.8, 0.34); break; }
      case 'tank': { // a turtle in a shell
        const slow = hit ? 0 : sin(t * 1.4) * 0.05, hx = 1.38 + slow - wake * 0.16, hy = 0.02; part(C.c, () => { for (const x of [-0.95, 0.55]) { X.moveTo(x - 0.34, 0.5); X.lineTo(x - 0.34, 1.12); X.lineTo(x + 0.34, 1.12); X.lineTo(x + 0.34, 0.5); X.closePath(); } }); part(C.c, () => circ(hx, hy, 0.8)); part(C.c, () => poly(-1.3, 0.72, -1.95, 0.72, -1.3, 0.3));
        part(C.d, () => { X.arc(-0.2, 0.42, 1.36, PI, TAU); X.closePath(); }); part(C.e, () => X.rect(-1.56, 0.42, 2.72, 0.34)); inner(C.e, () => { const P = []; for (let i = 0; i < 6; i++) P.push(-0.2 + cos(i * PI / 3) * 0.52, -0.22 + sin(i * PI / 3) * 0.52); poly(...P); }); flush();
        eyes(hx + 0.1, hy - 0.1, 0.38, 0.37, C.c, 0.74); break; }
      case 'puff': { // a fish that has blown itself up
        const b = hit ? 1.08 : 1.26 + 0.05 * sin(t * 2.1), n = 13; part('#ffc61f', () => { const y = hit ? 0 : sin(t * 5) * 0.14; poly(-1.1, 0, -2.06, -0.66 + y, -1.8, 0, -2.06, 0.66 + y); });
        part(C.c, () => { for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, l = b + 0.44 + (hit ? 0.3 * (hash(i + 2) - 0.4) : 0), w = 0.2; if (abs(a - PI) < 0.2) continue; X.moveTo(cos(a - w) * b * 0.96, sin(a - w) * b * 0.96); X.lineTo(cos(a) * l, sin(a) * l); X.lineTo(cos(a + w) * b * 0.96, sin(a + w) * b * 0.96); X.closePath(); } }); part(C.c, () => circ(0, 0, b));
        inner(C.e, () => { X.arc(0, 0, b, 0.32, PI - 0.32); X.closePath(); }); flush(); if (!sh) { X.fillStyle = C.d; X.beginPath(); circ(0.08, hit ? 0.56 : 0.6, hit ? 0.25 : 0.22); X.fill(); } eyes(0.08, -0.12, hit ? 0.46 : 0.6, hit ? 0.38 : 0.45, C.c); break; }
      case 'wisp': { // a ghost, and its twin
        const w = hit ? 0 : t * 2.6, lean = -dir * 0.6, bob = hit ? 0 : sin(t * 1.7) * 0.13, bx = -1.12 - max(0, dir) * 0.3, by = -0.32 + bob, sheet = (c, x, y, p) => part(c, () => { const H = i => 1.62 + sin(w + p + i * 1.7) * 0.07; X.arc(x, y, 1, PI, TAU); X.lineTo(x + 1.06 + lean, y + H(0)); for (let i = 0; i < 3; i++) { const q = 1.06 - i * 0.707; X.lineTo(x + q - 0.353 + lean * 0.8, y + 1.2); X.lineTo(x + q - 0.707 + lean, y + H(i + 1)); } X.closePath(); });
        sheet(C.e, bx, by, 2); flush(); if (!sh) { X.fillStyle = C.d; X.beginPath(); circ(bx - 0.46, by - 0.02, 0.18); circ(bx + 0.06, by - 0.02, 0.18); X.fill(); } sheet(C.c, 0, 0, 0); inner(C.d, () => X.ellipse(0.06, 0.68, 0.18, hit ? 0.34 : 0.24, 0, 0, TAU)); flush(); eyes(0.06, -0.02, 0.44, 0.42, C.c); break; }
      case 'mix': { // a chameleon that cannot decide
        const step = Math.floor(t / 1.4), own = i => MIXED[((i - step) % 4 + 4) % 4], w = hit ? 0 : sin(t * 1.2) * 0.1; part(own(3), () => { X.moveTo(-0.3, 0.76); X.lineTo(-1.5, 0.76); X.arc(-1.5, 0.12, 0.64, PI / 2, PI * 1.5); X.arc(-1.5, -0.1, 0.42, -PI / 2, PI * (0.7 + w)); }, 0.34);
        const body = () => { X.moveTo(-1, -1.5); X.lineTo(0.34, -0.94); X.arc(0, 0, 1, -1.22, PI); X.closePath(); }; part(C.c, body); part(C.c, () => circ(0.86, -0.24, 0.42)); flush();
        if (!sh) { X.save(); X.beginPath(); body(); X.clip(); for (let i = 0; i < 3; i++) { X.fillStyle = own(i); X.fillRect(-1.02 + i * 0.3, -1.6, 0.31, 2.7); } X.restore(); X.strokeStyle = C.d; X.lineWidth = 0.14; X.beginPath(); X.arc(0.5, 0.26, 0.42, 0.25, PI * 0.8); X.stroke(); }
        if (hit || win || sh) eyes(0.42, -0.24, 0.45, 0.42, C.c); else { eye(0.02, -0.24, 0.43, C.c, 1, 0, clamp(lx + sin(t * 0.8) * 0.9, -1, 1), clamp(ly + cos(t * 0.8) * 0.9, -1, 1), 0, 0.4); eye(0.86, -0.24, 0.43, C.c, 1, 0, lx, ly); } break; }
    }
    X.restore();
  }
  /** Nobody: the pure circle. On the end screen it has eyes, like half discs of the logo. */
  function dot(x, y, r, o) {
    const t = o.t || 0, hit = o.mood === 'hit', W = o.shade || o.body || WHITE, px = r * BALL; if (px <= 0) return; X.save(); X.translate(x, y); X.scale(px, px); X.fillStyle = W; X.beginPath(); circ(0, 0, 1); X.fill();
    if (!o.shade && px > 7 && (hit || o.eyes || !o.on)) { X.fillStyle = lum(W) < 0.5 ? WHITE : INK; const s = px < 26 ? 0.26 : 0.2, half = (x, y, s, open) => { X.beginPath(); if (open < 0.12) X.rect(x - s, y - s * 0.13, s * 2, s * 0.26); else { const h = asin(clamp(open * 2 - 1, -1, 1)); X.arc(x, y, s, -h, PI + h); X.closePath(); } X.fill(); };
      if (hit) { half(-0.36, 0.04, s * 1.3, 1); at(0.42, -0.12, -0.45, () => X.fillRect(-s * 1.1, -s * 0.28, s * 2.2, s * 0.56)); }
      else { const cx = clamp(o.lx || 0, -1, 1) * 0.42, cy = -0.08 + clamp(o.ly || 0, -1, 1) * 0.3, g = (px < 26 ? 0.37 : 0.31) * sqrt(1 - min(0.6, cx * cx)), op = (t * 0.29 + 0.4) % 1 < 0.03 ? 0 : 0.6 + 0.4 * (o.wake || 0); half(cx - g, cy, s, op); half(cx + g, cy, s, op); } }
    X.restore();
  }
  return { draw, on, BALL, ink: k => SET[k].c, bg: k => SET[k].bg, deep: k => SET[k].d };
})();
