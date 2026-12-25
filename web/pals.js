"use strict";
/* The characters you can play as. Every one of them is you: the same white circle, always the same size, with two or three exact flat parts in one colour. The parts say what the trick is, show how ready it is, and move when it works.
   Everything is drawn in ball units: the circle has radius 1. Their eyes are half discs, like the D of the logo: calm is half open, danger near is wide open. */
const Pal = (() => {
  const { sin, cos, PI, abs, min, max, asin, sqrt } = Math, BALL = 0.64; // the circle, as a part of the size that is asked for
  /* bg: the colour of its own page, ac: its parts there. own: its bright colour in play, used wherever it stands out. Everywhere else, and for the heavy ones, the parts are a deep tone of the ground itself, like two inks printed over each other */
  const SET = {
    dot: { bg: '#f4452a', ac: '#8c1408' },
    zip: { bg: '#ffb81c', ac: '#e0381a', own: '#ffe25a' },
    nib: { bg: '#f27d0c', ac: '#8a1038' },
    tank: { bg: '#4fae6a', ac: '#0d4a3c' },
    lull: { bg: '#f58fa6', ac: '#c3143c' },
    puff: { bg: '#2c9be0', ac: '#123c8c' },
    mix: { bg: '#8d78f0', ac: '#d4f556', own: '#d4f556' },
    wisp: { bg: '#17a59b', ac: '#c2f7e8', own: '#c8f7ea' },
    kit: { bg: '#e84f86', ac: '#6a0d45' },
  };
  const FACE = { dot: [0.6, 0], zip: [0.95, 0], nib: [0.56, 0.42], tank: [0.5, 0], lull: [0.3, 0], puff: [0.7, -0.4], mix: [0.62, 0], wisp: [1, 0], kit: [0.52, 0.22] }; // how far each one opens its eyes, and how the lids lean: in is cross, out is worried
  const DEEP = { '#f4452a': '#8f0f2c', '#4a66ff': '#26249a', '#ee8a00': '#a02a10', '#ea4381': '#7d1050', '#0c9f78': '#0a4c55', '#8b55f2': '#41209a', '#0a8fcb': '#123f8c' }; // the deep tone of each of the seven base colours
  const MID = { zip: [-0.05, 0.62], nib: [0, 0.05], tank: [0, 0.2], lull: [0.92, 0.1], puff: [0.06, 0], mix: [-0.55, 0], wisp: [0.42, -0.4], kit: [0.62, 0.3] }; // moves the picture so that the whole of it is in the middle, only where the circle need not be exactly on x, y

  // ---------- one colour that is seen on every ground ----------
  const lin = v => (v /= 255) > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92, lab = c => { const [r, g, b] = rgb(c).map(lin), f = v => Math.cbrt(v), l = f(0.4122 * r + 0.5363 * g + 0.0515 * b), m = f(0.2119 * r + 0.6807 * g + 0.1074 * b), s = f(0.0883 * r + 0.2817 * g + 0.63 * b); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]; };
  const dist = (a, b) => { const p = lab(a), q = lab(b); return Math.hypot((p[0] - q[0]) * 1.3, p[1] - q[1], p[2] - q[2]); }, memo = new Map();
  /** The colour of the parts of k on this ground, where danger is bad and the circle is body. tone: what to use if its own bright colour would not be seen. */
  function on(k, ground, bad = INK, body = WHITE, tone = null) { const id = k + ground + bad + body; let v = memo.get(id); if (v) return v; const L = lab(ground)[0], own = SET[k].own; v = own && dist(own, ground) > 0.28 && dist(own, bad) > 0.3 && dist(own, body) > 0.07 ? own : tone ? tone : DEEP[ground] ? DEEP[ground] : L < 0.46 ? mix(ground, WHITE, 0.5) : mix(ground, '#250638', L > 0.8 ? 0.5 : 0.56); if (memo.size > 400) memo.clear(); memo.set(id, v); return v; }

  // ---------- exact shapes ----------
  /** A blade: the piece a straight cut takes off a circle. From (0, 0) along x, l long, h high (its sign is the side). */
  const blade = (l, h) => { const q = abs(h), R = (l * l / 4 + q * q) / (2 * q), a = asin(min(1, l / 2 / R)), s = h > 0 ? 1 : -1; X.moveTo(0, 0); X.arc(l / 2, s * (q - R), R, s * (PI / 2 + a), s * (PI / 2 - a), s > 0); X.closePath(); };
  const at = (x, y, a, f) => { X.save(); X.translate(x, y); X.rotate(a); f(); X.restore(); }, fill = (c, f) => { X.fillStyle = c; X.beginPath(); f(); X.fill(); }, turn = (a, b, k) => { let d = (b - a) % TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return a + d * k; };
  /** A spiral of n half circles, d wide with gaps of d, from the middle outwards. It ends at its lowest point, going left. */
  const spiral = (n, d, r0) => { let x = 0, q = r0; for (let i = 0; i < n; i++) { const top = i % 2 === n % 2; X.arc(x + (top ? q : -q), 0, q, top ? PI : 0, top ? TAU : i === n - 1 ? PI / 2 : PI); x += top ? q * 2 : -q * 2; q += d; } };
  /** One eye. open 0..1: how much of the disc the lid leaves. */
  const eye = (x, y, s, open, a = 0) => at(x, y, a, () => { X.beginPath(); if (open < 0.12) X.rect(-s, -s * 0.13, s * 2, s * 0.26); else { const h = asin(max(-1, min(1, open * 2 - 1))); X.arc(0, 0, s, -h, PI + h); X.closePath(); } X.fill(); });

  /** o: t time. shade: one flat colour for a character you do not have yet. lx, ly: where it looks (-1..1). mood: 'hit' when it has just been struck. on, bad, body: the ground, danger and the circle in play. pw 0..1: how ready the trick is. act 0..1: how far the trick is (1: just now). hide 0..1: how far the shell is shut. va, vs: which way and how fast (0..1) it moves. wake 0..1: danger is near. exact: the circle is exactly at x, y (always so when struck). eyes: the plain dot gets eyes too. bite: as act, for Nib. */
  function draw(k, x, y, r, o = {}) {
    const t = o.t || 0, hit = o.mood === 'hit', sh = o.shade, W = sh || o.body || WHITE, A = sh || o.ink || (o.on ? on(k, o.on, o.bad, o.body, o.tone) : SET[k].ac), E = o.eye || (o.body && lab(o.body)[0] < 0.7 ? WHITE : INK), q = k.charCodeAt(0) * 0.13 + k.length * 0.21, pw = o.pw === undefined ? 1 : o.pw, act = o.act === undefined ? o.bite || 0 : o.act, vs = o.vs || 0, va = o.va || 0, idle = o.on ? 0 : 1, m = !hit && !o.exact && MID[k] || [0, 0], hide = o.hide === true ? 1 : o.hide || 0;
    X.save(); X.translate(x, y); X.scale(r * BALL, r * BALL); X.translate(m[0], m[1]); X.lineCap = 'butt'; X.lineJoin = 'miter';
    const ball = () => fill(W, () => X.arc(0, 0, 1, 0, TAU));
    let fx = 0, fy = 0, front = null; // where the eyes rest, what lies on top of the circle
    switch (k) {
      case 'zip': { // two ears: one always listens. Speed lays them back
        const low = hit ? 0.9 : 1 - pw, sway = idle * sin(t * 2.2) * 0.04, back = va + PI, sp = hit ? 0 : min(1, vs * 1.1 + act * 2), bent = sp < 0.3, l = 2.0 + 0.4 * min(1, act * 2), ear = (a, h, f) => at(cos(a) * 0.6, sin(a) * 0.6, a, () => { if (!f) return fill(A, () => blade(l, h)); const c = 0.98, g = -0.62; for (const z of [0, 1]) { X.save(); if (z) { X.translate(c, 0); X.transform(cos(2 * g), sin(2 * g), sin(2 * g), -cos(2 * g), 0, 0); X.translate(-c, 0); } X.save(); X.beginPath(); at(c, 0, g, () => X.rect(-4, -4, 8, 4 + z * 0.02)); X.clip(); fill(A, () => blade(l, h)); X.restore(); X.restore(); } });
        ear(turn(-PI / 2 - 0.36 - low * 0.8 + sway, back - 0.24, sp), -0.44); ear(turn(-PI / 2 + 0.3 + low * 0.8 - sway, back + 0.24, sp), 0.44, bent); ball(); fx = 0.12; break; }
      case 'nib': { // a trap that stands open, and you are the bait
        const open = hit ? 0.5 : (0.16 + 0.26 * pw + idle * 0.05 * sin(t * 1.7)) * (1 - min(1, act * 1.6)), H = PI / 2, jaw = q => at(0, 1.42, q * open, () => { X.translate(0, -1.42); X.scale(q, 1); fill(A, () => { X.arc(0, 0, 1.52, H, -H, true); const o = q > 0 ? 0 : 0.29; for (let i = 0; i < 4; i++) { const a = -1.1 + o + i * 0.58; X.lineTo(cos(a) * 0.72, sin(a) * 0.72); X.lineTo(cos(a + 0.29) * 1.2, sin(a + 0.29) * 1.2); } X.lineTo(0, 1.2); X.closePath(); }); });
        const both = () => { jaw(-1); jaw(1); fill(A, () => X.arc(0, 1.36, 0.17, 0, TAU)); }; if (act > 0.02) front = both; else both(); ball(); break; }
      case 'tank': { // half a shell that waits above you. Hold still and it shuts
        const z = hide, lift = hit ? 0 : (1 - z) * (0.26 * pw - 0.04 + idle * 0.03 * sin(t * 1.6)); if (z < 1) fill(A, () => { for (const q of [-1, 1]) { X.moveTo(q * 0.62 - 0.34, 1.12); X.arc(q * 0.62, 1.12, 0.34, PI, TAU); X.closePath(); } }); ball(); fy = hit ? 0 : 0.36 * (1 - z);
        front = () => { at(hit ? 0.62 : 0, hit ? -0.9 : -0.04 - lift, hit ? 0.55 : 0, () => fill(A, () => { X.arc(0, 0, 1.42, PI, TAU); X.closePath(); })); if (z > 0.02) fill(A, () => { X.ellipse(0, 0.04 + (1 - z) * 0.9, 1.42, 1.42 * z, 0, 0, PI); X.closePath(); }); }; if (z > 0) { X.scale(1 + 0.12 * sin(z * PI), 1 - 0.12 * sin(z * PI)); } break; }
      case 'lull': { // one bold spiral, made of half circles, on a flat wet foot
        X.lineWidth = 0.23; X.strokeStyle = A; at(hit ? -1.8 : -1.42, hit ? -0.3 : -0.135, hit ? -2.2 : 0, () => { X.beginPath(); spiral(5, 0.22, 0.14); X.stroke(); }); fill(A, () => { X.moveTo(-3, 1); X.lineTo(0, 1); X.lineTo(0, 0.77); X.lineTo(-1.56, 0.77); X.closePath(); }); ball(); fx = 0.24; break; }
      case 'puff': { // spikes that grow with every coin, and a fin
        const n = 14, len = act > 0 ? 0.9 * act : 0.12 + 0.56 * pw + idle * 0.05 * sin(t * 2.4), w = 0.125; fill(A, () => { for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * TAU, l = 1 + (hit ? 0.1 + 0.75 * hash(i + 2) * (i % 3 ? 0.3 : 1) : len), v = hit ? (hash(i) - 0.5) * 0.35 : 0; if (abs(a - PI) < 0.3) continue; X.moveTo(cos(a - w) * 0.96, sin(a - w) * 0.96); X.lineTo(cos(a + v) * l, sin(a + v) * l); X.lineTo(cos(a + w) * 0.96, sin(a + w) * 0.96); } const y = idle * sin(t * 3) * 0.12; X.moveTo(-0.9, 0); X.lineTo(-1.72, -0.56 + y); X.lineTo(-1.72, 0.56 + y); X.closePath(); }); ball(); fx = 0.12; break; }
      case 'mix': { // half of it already has another colour. The tongue lies rolled up in front, ready
        X.lineWidth = 0.19; X.strokeStyle = A; const c = hit ? 0 : pw * (1 - min(1, act)); if (hit) { X.beginPath(); X.moveTo(0.5, 0.45); X.lineTo(1.15, 0.45); X.arc(1.15, 0.95, 0.5, -PI / 2, 0); X.lineTo(1.65, 1.6); X.stroke(); } else if (c > 0.02) { X.save(); X.translate(0.8, 0.5); X.scale(c, c); X.beginPath(); X.translate(0.95, -0.49); spiral(3, 0.19, 0.11); X.lineTo(-1.2, 0.49); X.stroke(); X.restore(); }
        ball(); fill(A, () => { X.moveTo(0, -1); X.lineTo(-1, -1); X.lineTo(-1, 0); X.arc(0, 0, 1, PI, PI / 2, true); X.closePath(); }); fx = 0.46; break; }
      case 'wisp': { // you, a sheet, and what stays behind
        const lean = hit ? 0.9 : -cos(va) * vs * 0.6 + idle * sin(t * 1.5) * 0.06, hem = hit ? 1.5 : 1.8 - sin(va) * vs * 0.35, n = 3, sheet = c => fill(c, () => { X.moveTo(-1, 0); X.lineTo(1, 0); X.lineTo(1 + lean, hem); for (let i = 0; i < n; i++) { const a = 1 - i * 2 / n; X.lineTo(a - 1 / n + lean, hem - 0.36); X.lineTo(a - 2 / n + lean, hem); } X.closePath(); });
        if (idle && !hit) { const c = mix(A, sh ? '#15151a' : SET.wisp.bg, 0.62); X.save(); X.translate(-0.85, 0.0); sheet(c); fill(c, () => X.arc(0, 0, 1, 0, TAU)); X.restore(); } sheet(A); ball(); break; }
      case 'kit': { // two ears and a tail that never ends
        const w = idle * sin(t * 1.8) * 0.25; if (!o.thread) { X.lineWidth = 0.28; X.strokeStyle = A; X.beginPath(); { X.moveTo(0, 0.86); X.lineTo(-1.2, 0.86); X.arc(-1.2, 0.36, 0.5, PI / 2, PI); X.lineTo(-1.7, -0.5); X.arc(-2.1, -0.5, 0.4, 0, -PI - w, true); } X.stroke(); }
        fill(A, () => { for (const q of [-1, 1]) { X.moveTo(q * 0.99, -0.05); X.lineTo(q * (hit ? 1.25 : 0.99), hit ? -1.4 : -1.6); X.lineTo(q * 0.1, -0.95); X.closePath(); } }); ball(); break; }
      default: ball();
    }
    if (front) front();
    if (!sh && r * BALL > 7 && (k !== 'dot' || hit || o.eyes || !o.on)) {
      const px = r * BALL, big = px < 26 ? 1.3 : 1, s = (k === 'mix' ? (big > 1 ? 0.15 : 0.17) : 0.2) * big, lx = max(-1, min(1, o.lx || 0)), ly = max(-1, min(1, o.ly || 0)), cx = fx + lx * (0.42 - fx * 0.35), cy = fy - 0.08 + ly * 0.3, g = (k === 'mix' ? 0.29 : big > 1 ? 0.37 : 0.31) * sqrt(1 - min(0.6, cx * cx)), shut = (t * 0.29 + q) % 1 < 0.03, [calmly, lean] = FACE[k], op = shut ? 0 : calmly + (1 - calmly) * (o.wake || 0), tilt = shut ? 0 : lean; X.fillStyle = hide > 0.45 ? W : E;
      if (hit) { X.save(); X.beginPath(); X.arc(0, 0, 1, 0, TAU); X.clip(); const n = k === 'mix' ? 0.62 : 1; eye(fx - 0.36 * n, fy + 0.04, s * 1.3, 1); at(fx + 0.42 * n, fy - 0.12, -0.45, () => X.fillRect(-s * 1.1, -s * 0.28, s * 2.2, s * 0.56)); X.restore(); } else { eye(cx - g, cy, s, op, tilt); eye(cx + g, cy, s, k === 'mix' && !shut ? min(1, op * 1.6) : op, -tilt); }
    }
    X.restore();
  }
  return { draw, on, BALL, ink: k => SET[k].ac, bg: k => SET[k].bg };
})();
