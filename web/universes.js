"use strict";
/* The world: the ground you race over, the boosts, what lies on the field, the powers, and you.
   Everything with a soft shape is painted once (sprite) and then only moved, turned and stretched (stamp). Only plain rings, one tail and one lightning are drawn as paths.
   The enemies are in foes.js. */
const Uni = (() => {
  const { sin, cos, min, max, hypot, abs, floor, random, atan2, PI } = Math, UP = -PI / 2;
  const mod = (v, m) => ((v % m) + m) % m, near = (v, to, k) => v + (to - v) * k;

  /* bg: ground, bad: danger, you: the plain dot, ink: words and rings. */
  const LOOK = {
    base: { bg: COLS[0], bad: INK, you: WHITE, ink: WHITE },
    rush: { bg: '#0fbfb4', bad: INK, you: WHITE, ink: WHITE },
    freeze: { bg: '#c4e6f6', bad: INK, you: WHITE, ink: '#1c5f92' },
    big: { bg: '#ffbe2e', bad: INK, you: WHITE, ink: '#7a3a00' },
    scare: { bg: '#4a2a86', bad: INK, you: WHITE, ink: '#eadcff' },
    bolt: { bg: '#5a74a6', bad: INK, you: WHITE, ink: WHITE },
    decoy: { bg: '#ff8d78', bad: INK, you: WHITE, ink: WHITE },
  }, BOOSTS = ['rush', 'freeze', 'big', 'scare', 'bolt', 'decoy'], PALE = { freeze: 1, big: 1 };
  const look = k => LOOK[k] || LOOK.base;
  /** The body of each thing you can pick up: its colour, and the deep colour its shade melts into. */
  const SKIN = { rush: ['#1fd0b4', '#0a7f9e'], freeze: ['#49b8ff', '#3a63e6'], big: ['#ffa51f', '#f0562a'], scare: ['#a25cf2', '#5426b8'], bolt: ['#6d86ff', '#3d24cf'], decoy: ['#ff8276', '#e0407f'], magnet: ['#ff4a55', '#c4144f'], shield: ['#3ecb74', '#0b8a77'] };
  const FAM = new Proxy({}, { get: () => ({ c: '#000000', ink: null }) }), orbShape = () => X.beginPath(); // families are gone. Kept only so that old menus do not stop: they get an empty shape

  // ---------- state: what moves between frames ----------
  let G = null, T = 0, lt = -1, DT = 0, px = 0, py = 0, vx = 0, vy = 0, go = 0, KEY = null, floorC = COLS[0];
  let P = [], waves = [], zaps = [], acts = [], trail = [], seen = [];
  let rippleT = -9, bump = 0, ringB = 0, ringT = 9, shieldT = 9, boostT = 9, magK = 0, bigK = 1, bigV = 0, twinK = 0, aimA = UP, lastCrack = null, spark = 0;
  let roll = 0, rollT = 0, rollG = null, rollW = 0, pace = 26;
  let eyeX = 0, eyeY = 0, wake = 0, slX = 0, slY = 0, svX = 0, svY = 0;
  const has = k => typeof Foe !== 'undefined' && Foe[k];
  function reset() { G = null; T = 0; lt = rippleT = -1; P = []; waves = []; zaps = []; acts = []; trail = []; seen = []; DT = vx = vy = go = bump = ringB = magK = bigV = twinK = spark = eyeX = eyeY = wake = slX = slY = svX = svY = 0; bigK = 1; ringT = shieldT = boostT = 9; aimA = UP; lastCrack = null; if (has('reset')) Foe.reset(); }

  const SPRING = { dot: [420, 15], fire: [260, 17], water: [170, 8], stone: [120, 13], gilt: [90, 14] }; // how stiff each material is, how much it calms down
  /** How large you are against normal: as large as you reach. */
  const grown = g => g.on.big > 0 ? min(48, 20 + 1.5 * (g.bites || 0)) / 16.5 : g.on.rush > 0 ? 1.2 : 1;
  /** Once a frame: how fast you go, what is flying, what is over. */
  function track(g, t, dt) {
    if (g !== G) { G = g; px = g.p.x; py = g.p.y; vx = vy = 0; trail = []; }
    if (t === lt) return; warm(g); DT = dt || 0; if (!(dt > 0)) return; lt = t; dt = min(dt, 0.05); T += dt; const p = g.p, k = 1 - Math.exp(-dt * 16);
    vx = near(vx, (p.x - px) / dt, k); vy = near(vy, (p.y - py) / dt, k); px = p.x; py = p.y; const slip = go * dt;
    bump = max(0, bump - dt * 5); ringB = max(0, ringB - dt * 5); ringT += dt; shieldT += dt; boostT += dt; magK = near(magK, g.mag > 0 ? 1 : 0, 1 - Math.exp(-dt * 10)); twinK = g.twin ? min(1, twinK + dt * 3) : 0;
    bigV += ((grown(g) - bigK) * 210 - bigV * 17) * dt; bigK = max(0.8, bigK + bigV * dt);
    for (const q of trail) { q.y += slip; q.v += slip; } trail.push({ x: p.x, y: p.y, t: T, u: g.twin ? g.twin.x : null, v: g.twin ? g.twin.y : 0 }); while (trail.length && T - trail[0].t > 0.6) trail.shift();
    for (const q of P) { q.t += dt; if (q.t < 0) continue; q.x += q.vx * dt; q.y += q.vy * dt + (q.up ? 0 : slip); q.vy += q.gy * dt; if (q.fr) { const z = max(0, 1 - q.fr * dt); q.vx *= z; q.vy *= z; } q.a += q.sp * dt; } P = P.filter(q => q.t < q.l);
    for (const L of [waves, zaps, acts]) for (const q of L) { q.t += dt; q.y += slip; } waves = waves.filter(q => q.t < q.l); zaps = zaps.filter(q => q.t < q.l); acts = acts.filter(q => q.t < q.l); if (g.act > 0) burning(g, dt);
    // the eyes and the body follow a moment later
    let m = 200, b = null; for (const d of g.darts) { const D = hypot(d.x - p.x, d.y - p.y); if (D < m) { m = D; b = d; } } const sp = hypot(vx, vy), still = sp < 80, e = 1 - Math.exp(-dt * 15);
    eyeX = near(eyeX, clamp(b && still ? (b.x - p.x) / m * 0.9 : vx / 260, -1, 1), e); eyeY = near(eyeY, clamp(b && still ? (b.y - p.y) / m * 0.9 : vy / 260, -1, 1), e); wake = near(wake, clamp((150 - m) / 80, 0, 1), e);
    let d = (b && m < 190 ? atan2(b.y - p.y, b.x - p.x) : sp > 90 ? atan2(vy, vx) : UP) - aimA; d -= Math.round(d / TAU) * TAU; aimA += d * (1 - Math.exp(-dt * 7));
    const [K, Z] = SPRING[g.pal] || SPRING.dot, tx = clamp(-vx / 620, -1, 1), ty = clamp(-vy / 620, -1, 1); for (let q = dt; q > 0; q -= 0.012) { const h = min(q, 0.012); svX += ((tx - slX) * K - svX * Z) * h; svY += ((ty - slY) * K - svY * Z) * h; slX += svX * h; slY += svY * h; }
  }
  /** One flying bit: a sprite with a speed. r: its size against the sprite. */
  const add = (s, x, y, o) => { if (P.length < 70) P.push({ s, x, y, vx: 0, vy: 0, gy: 0, fr: 0, a: 0, sp: 0, t: 0, l: 0.5, r: 1, ...o }); };
  /** A soft ring that runs out from a place, or from you (me), and is gone. */
  const wave = (x, y, R, l, c = WHITE, a = 1, t = 0, r0 = 0) => { if (waves.length < 7) waves.push({ x, y, R, l, c, a, t, r0 }); }, mine = (R, l, a = 0.8, t = 0, r0 = 12) => { if (waves.length < 7) waves.push({ me: 1, x: 0, y: 0, R, l, c: WHITE, a, t, r0 }); };
  const halo = c => sprite('halo' + c, 220, 220, () => { const z = clear(mix(c, c, 0)), q = X.createRadialGradient(0, 0, 0, 0, 0, 106); q.addColorStop(0, z); q.addColorStop(0.5, z); q.addColorStop(0.86, c); q.addColorStop(0.93, c); q.addColorStop(1, z); X.fillStyle = q; disc(0, 0, 106); }, 0.6);
  const burst = (n, s, x, y, v, o) => { const a0 = random() * TAU; for (let i = 0; i < n; i++) { const a = a0 + (i + 0.5 * random()) / n * TAU, q = v * (0.7 + 0.5 * random()); add(s, x, y, { a, vx: cos(a) * q, vy: sin(a) * q, fr: 3, ...o, r: (o.r || 1) * (0.7 + 0.5 * random()) }); } };

  // ---------- soft things. All in a box of -1..1 ----------
  const poly = (...p) => { for (let i = 0; i < p.length; i += 2) X[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); X.closePath(); }, circ = (x, y, r) => { X.moveTo(x + r, y); X.arc(x, y, r, 0, TAU); };
  const lobes = (n, amp, rot = 0, m = 0.9) => { for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, r = m * (1 + amp * cos(n * a + rot)); X[i ? 'lineTo' : 'moveTo'](cos(a) * r, sin(a) * r); } X.closePath(); };
  const puffs = (n, m, r, rot) => { circ(0, 0, m); for (let i = 0; i < n; i++) circ(cos(rot + i / n * TAU) * m, sin(rot + i / n * TAU) * m, r); }; // a flower of balls
  const heart = (y, s) => { X.moveTo(0, y + s * 0.95); X.bezierCurveTo(-s * 1.7, y - s * 0.1, -s * 0.95, y - s * 1.25, 0, y - s * 0.42); X.bezierCurveTo(s * 0.95, y - s * 1.25, s * 1.7, y - s * 0.1, 0, y + s * 0.95); X.closePath(); };
  /* body: the silhouette, puff: how much it is blown up. sign: the white symbol, w: its line (0: filled). gleam: where the light sits, [radius, from, to]. */
  const THING = {
    rush: { puff: 0.92, body() { poly(0, -0.52, 0.5, 0.36, 0, 0.22, -0.5, 0.36); }, w: 0.2, sign() { for (const y of [-0.16, 0.24]) { X.moveTo(-0.32, y + 0.14); X.quadraticCurveTo(-0.08, y - 0.06, 0, y - 0.18); X.quadraticCurveTo(0.08, y - 0.06, 0.32, y + 0.14); } }, gleam: [0.66, 3.62, 4.1, 0.02, 0.02] },
    freeze: { puff: 0, body() { puffs(6, 0.56, 0.4, UP); }, w: 0.15, sign() { for (let i = 0; i < 6; i++) { const a = i * PI / 3 + UP, at = (r, o) => [cos(a + o) * r, sin(a + o) * r]; X.moveTo(0, 0); X.lineTo(...at(0.56, 0)); X.moveTo(...at(0.47, -0.3)); X.lineTo(...at(0.36, 0)); X.lineTo(...at(0.47, 0.3)); } }, gleam: [0.76, 3.74, 4.1, 0, 0.02] },
    big: { puff: 0, body() { X.moveTo(-0.96, 0.14); X.bezierCurveTo(-1.0, -0.56, -0.5, -0.9, 0.04, -0.88); X.bezierCurveTo(0.66, -0.86, 1.02, -0.4, 0.98, 0.2); X.bezierCurveTo(0.94, 0.76, 0.5, 0.92, -0.02, 0.9); X.bezierCurveTo(-0.6, 0.9, -0.92, 0.7, -0.96, 0.14); X.closePath(); }, w: 0.19, sign() { for (const s of [-1, 1]) { X.moveTo(s * 0.13, -s * 0.13); X.lineTo(s * 0.42, -s * 0.42); X.moveTo(s * 0.12, -s * 0.44); X.lineTo(s * 0.44, -s * 0.44); X.lineTo(s * 0.44, -s * 0.12); } }, gleam: [0.72, 3.5, 4.12, 0, 0.02] },
    scare: { puff: 0.06, body() { lobes(8, 0.085, PI + 0.4, 0.94); }, w: 0, sign() { X.moveTo(-0.16, -0.48); X.bezierCurveTo(-0.18, -0.7, 0.18, -0.7, 0.16, -0.48); X.lineTo(0.1, 0.08); X.bezierCurveTo(0.07, 0.2, -0.07, 0.2, -0.1, 0.08); X.closePath(); circ(0, 0.44, 0.15); }, gleam: [0.72, 3.62, 4.12] },
    bolt: { puff: 0, body() { circ(-0.5, 0.2, 0.5); circ(-0.18, -0.26, 0.58); circ(0.4, -0.1, 0.54); circ(0.6, 0.28, 0.42); circ(0.06, 0.3, 0.52); }, w: 0.09, solid: 1, sign() { poly(0.2, -0.54, -0.28, 0.08, 0.0, 0.08, -0.08, 0.54, 0.38, -0.1, 0.09, -0.1); }, gleam: [0.42, 3.5, 4.3, -0.18, -0.26] },
    decoy: { puff: 0, body() { circ(-0.26, 0.2, 0.7); }, w: 0.13, sign() { circ(0.55, -0.48, 0.17); }, more() { X.beginPath(); circ(-0.26, 0.2, 0.3); X.fill(); }, gleam: [0.52, 3.5, 4.2, -0.26, 0.2] },
    magnet: { puff: 0.16, body() { const a = 0.86, b = 0.34; X.moveTo(-a, -0.78); X.lineTo(-a, 0.08); X.arc(0, 0.08, a, PI, 0, true); X.lineTo(a, -0.78); X.lineTo(b, -0.78); X.lineTo(b, 0.08); X.arc(0, 0.08, b, 0, PI); X.lineTo(-b, -0.78); X.closePath(); }, turn: 0.5, w: 0, sign() {}, tips() { X.fillStyle = '#f4f7ff'; X.fillRect(-1.2, -1.2, 2.4, 0.74); X.fillStyle = 'rgba(110,120,190,.28)'; X.fillRect(0.66, -1.2, 0.6, 0.74); X.fillRect(-0.54, -1.2, 0.4, 0.74); }, gleam: [0.68, 2.2, 2.85, 0, 0.08] },
    shield: { puff: 0.44, body() { X.moveTo(0, -0.82); X.quadraticCurveTo(0.32, -0.6, 0.66, -0.54); X.bezierCurveTo(0.74, 0.12, 0.5, 0.56, 0, 0.78); X.bezierCurveTo(-0.5, 0.56, -0.74, 0.12, -0.66, -0.54); X.quadraticCurveTo(-0.32, -0.62, 0, -0.82); X.closePath(); }, w: 0, sign() { heart(-0.02, 0.4); }, gleam: [0.74, 3.55, 3.95] },
  };
  const PLAIN = { puff: 0, body() { circ(0, 0, 0.92); }, w: 0, sign() {}, gleam: [0.74, 3.6, 4.1] };
  const clear = c => c.replace('rgb(', 'rgba(').replace(')', ',0)');
  /** Shades what f draws like soft jelly: light from the upper left, colour that deepens and turns below, light that comes through at the bottom, one clean gleam. c: the colour, d: the deep one, soft: its shadow. */
  function jelly(f, puff, c, d, gleam, soft = 0.28, tips = null) {
    const s = X.getTransform().a, all = () => { X.beginPath(); f(); X.fill(); if (puff) { X.lineWidth = puff; X.stroke(); } }; X.lineJoin = X.lineCap = 'round'; X.fillStyle = X.strokeStyle = c; all();
    X.globalCompositeOperation = 'source-atop'; let q = X.createLinearGradient(-0.55, -1.05, 0.5, 1.1); q.addColorStop(0, mix(c, WHITE, 0.42)); q.addColorStop(0.42, c); q.addColorStop(1, d); X.fillStyle = q; X.fillRect(-2, -2, 4, 4);
    const e = document.createElement('canvas'), m = X.canvas, main = X; e.width = m.width; e.height = m.height; X = e.getContext('2d'); X.setTransform(main.getTransform()); X.lineJoin = X.lineCap = 'round'; X.fillStyle = d; X.fillRect(-2, -2, 4, 4); X.globalCompositeOperation = 'destination-out'; X.filter = `blur(${(0.13 * s).toFixed(1)}px)`; X.translate(-0.05, -0.09); X.scale(0.93, 0.93); all(); X = main; X.save(); X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 0.75; X.drawImage(e, 0, 0); X.restore(); // it darkens towards its lower edge
    const lit = mix(c, WHITE, 0.45); q = X.createRadialGradient(0.2, 0.62, 0, 0.2, 0.62, 0.85); q.addColorStop(0, lit); q.addColorStop(1, clear(lit)); X.globalAlpha = 0.6; X.fillStyle = q; X.fillRect(-2, -2, 4, 4); X.globalAlpha = 1; // the light that comes through
    if (tips) tips(); if (gleam) { const [r, a, b, x = 0, y = 0] = gleam; X.strokeStyle = WHITE; X.globalAlpha = 0.92; X.lineWidth = 0.11; X.beginPath(); X.arc(x, y, r, a, b); X.stroke(); X.beginPath(); X.arc(x, y, r, b + 0.26, b + 0.27); X.stroke(); X.globalAlpha = 1; }
    if (soft) { X.globalCompositeOperation = 'destination-over'; X.save(); X.translate(0, 0.15); X.filter = `blur(${(0.1 * s).toFixed(1)}px)`; X.fillStyle = X.strokeStyle = `rgba(24,8,48,${soft})`; all(); X.restore(); } X.globalCompositeOperation = 'source-over';
  }
  const SIZES = [12, 30, 70, 150];
  /** A thing as a picture, and by how much to scale it. flat: one colour for all of it, for what you do not have yet; back: its symbol then. */
  function thing(k, r, flat, back) {
    const R = SIZES.find(v => v >= r * 0.98) || 150, Q = THING[k] || PLAIN, [c, d] = SKIN[k] || ['#9aa3b5', '#5b6478'];
    return [sprite('thing' + k + R + (flat || '') + (flat && back || ''), R * 3, R * 3, () => { X.scale(R, R); if (Q.turn) X.rotate(Q.turn); const white = () => { X.beginPath(); Q.sign(); if (!Q.w || Q.solid) X.fill(); if (Q.w) { X.lineWidth = Q.w; X.stroke(); } if (Q.more) Q.more(); };
      if (flat) { X.fillStyle = X.strokeStyle = flat; X.beginPath(); Q.body(); X.fill(); if (Q.puff) { X.lineWidth = Q.puff; X.stroke(); } X.fillStyle = X.strokeStyle = back || WHITE; white(); return; }
      if (k === 'decoy') { const half = (n, f, a, b, g) => { const s = sprite('half' + n + R, 3, 3, () => jelly(f, 0, a, b, g), R); stamp(s, 0, 0); }; half(0, () => circ(0.42, -0.36, 0.56), '#ffc2bd', '#f2769c', null); half(1, Q.body, c, d, Q.gleam); } else jelly(Q.body, Q.puff, c, d, Q.gleam, 0.28, Q.tips);
      X.save(); X.translate(0, 0.075); X.globalAlpha = 0.55; X.fillStyle = X.strokeStyle = d; white(); X.restore(); const q = X.createLinearGradient(0, -0.6, 0, 0.7); q.addColorStop(0, WHITE); q.addColorStop(1, mix(c, WHITE, 0.84)); X.fillStyle = X.strokeStyle = q; white(); }), r / R];
  }
  /** The same thing for the menus, at any size: r is its radius. c: instead of its own colours one flat one, bk: the colour of its symbol then. */
  function sign(k, x, y, r, c, bk) { if (r <= 0.3) return; const [s, z] = thing(k, r, c, bk); stamp(s, x, y, 0, z); }

  // small sprites
  const bead = (c, d = mix(c, INK, 0.18)) => sprite('bead' + c, 26, 26, () => { const q = X.createRadialGradient(-3, -4, 1, 0, 0, 10); q.addColorStop(0, mix(c, WHITE, 0.6)); q.addColorStop(0.55, c); q.addColorStop(1, d); X.fillStyle = q; disc(0, 0, 10); }); // a round drop, 10 across its half
  const glint = () => sprite('glint', 64, 64, () => { X.fillStyle = WHITE; star(0, 0, 30); });
  const shard = i => sprite('shard' + i, 40, 40, () => { const S = [[0, -16, 9, 2, -3, 14, -9, -4], [-4, -13, 10, -6, 7, 12, -9, 8], [2, -15, 8, 9, -8, 10]][i]; X.lineWidth = 3; const q = X.createLinearGradient(-8, -14, 8, 14); q.addColorStop(0, WHITE); q.addColorStop(0.5, '#d9f2ff'); q.addColorStop(1, '#7cc4f2'); X.fillStyle = X.strokeStyle = q; X.beginPath(); poly(...S); X.fill(); X.stroke(); });
  const rock = i => sprite('rock' + i, 46, 46, () => { X.scale(15, 15); jelly(() => poly(...[[-0.7, -0.4, 0.1, -0.8, 0.8, -0.2, 0.5, 0.6, -0.5, 0.65], [-0.6, -0.6, 0.6, -0.6, 0.8, 0.3, 0, 0.7, -0.8, 0.2]][i]), 0.4, '#a9b0c6', '#555c7a', null, 0.3); });
  /** Fire: round in front, one tip behind. i: how old it is, 0 is young and yellow. */
  const FIRE = [['#fff2a8', '#ffc93a', '#ff8a1e'], ['#ffd75a', '#ff9a24', '#ff5a24'], ['#ffa132', '#ff5f28', '#ea3140'], ['#ff6a3a', '#dd3048', '#a31f54']];
  const flame = i => sprite('flame' + i, 84, 104, () => { const [a, b, c] = FIRE[i], q = X.createRadialGradient(0, -8, 2, 0, 2, 40); q.addColorStop(0, a); q.addColorStop(0.45, b); q.addColorStop(1, c); X.fillStyle = q; X.beginPath(); X.moveTo(-26, -10); X.bezierCurveTo(-26, -44, 26, -44, 26, -10); X.bezierCurveTo(26, 12, 12, 16, 5, 46); X.bezierCurveTo(-2, 22, -26, 14, -26, -10); X.closePath(); X.fill(); });

  // ---------- coins ----------
  const TURNS = 12;
  /** A thick coin, seen as it turns. i of TURNS: half a turn. */
  function coinS(i, R) { return sprite('coin' + i + 'r' + R, R * 2.9, R * 2.9, () => { X.scale(R, R); const a = i / TURNS * PI, w = max(0.13, abs(cos(a))), e = 0.17 * sin(a) * (cos(a) > 0 ? 1 : -1), f = (x, ww, r) => { X.beginPath(); X.ellipse(x, 0, max(0.02, ww), r, 0, 0, TAU); };
    const s = X.getTransform().a; X.save(); X.translate(0, 0.14); X.filter = `blur(${(0.09 * s).toFixed(1)}px)`; X.fillStyle = 'rgba(40,12,20,.30)'; f(0, w + abs(e), 1); X.fill(); X.restore();
    let q = X.createLinearGradient(0, -1, 0, 1); q.addColorStop(0, '#f7a51c'); q.addColorStop(1, '#c65a10'); X.fillStyle = q; for (let j = 0; j <= 6; j++) { f(lerp(e, -e, j / 6), w, 1); X.fill(); }
    q = X.createLinearGradient(-w * 0.6, -1, w * 0.6, 1); q.addColorStop(0, '#fff3ae'); q.addColorStop(0.4, '#ffd43d'); q.addColorStop(1, '#ffad14'); X.fillStyle = q; f(e, w, 1); X.fill();
    if (w > 0.2) { q = X.createLinearGradient(0, -0.8, 0, 0.8); q.addColorStop(0, '#f39b12'); q.addColorStop(1, '#ffcf3c'); X.fillStyle = q; f(e, w * 0.74, 0.74); X.fill(); X.save(); X.translate(e, 0); X.scale(w, 1); X.fillStyle = '#d97c0a'; star(0, 0.05, 0.60); X.fillStyle = '#fff6cd'; star(0, -0.02, 0.60); X.strokeStyle = WHITE; X.lineCap = 'round'; X.lineWidth = 0.1; X.globalAlpha = 0.9; X.beginPath(); X.arc(0, 0, 0.87, 3.6, 4.35); X.stroke(); X.restore(); } }); }
  function coin(x, y, r, a = 0) { const R = r > 17 ? 34 : 14, i = Math.round(mod(a, PI) / PI * TURNS) % TURNS; stamp(coinS(i, R), x, y, 0, r / R); }
  /** A coin in the menus. */
  function chip(x, y, r, a) { coin(x, y, r * 1.12, a); }
  /** Coins you collect: a row turns like one wave. One that the magnet has caught flies with a tail. */
  function stars(g, t) {
    for (const s of g.stars) { const k = spring(s.t * 4); if (k <= 0) continue; if (s.fly && s.v) stamp(comet(), s.x, s.y, atan2(g.p.y - s.y, g.p.x - s.x) + PI / 2, 0.8, min(1.4, s.v / 500)); coin(s.x, s.y, 11.5 * k, t * 2.6 - s.y * 0.012); }
    if (g.les && g.les.spot) { const s = g.les.spot, k = spring(s.t * 3), r = (24 + 2 * sin(t * 4)) * k; X.fillStyle = X.strokeStyle = WHITE; X.globalAlpha = 0.25; disc(s.x, s.y, r); X.globalAlpha = 1; ring(s.x, s.y, r, 5); }
  }
  /** A pale tail that ends in nothing. It hangs down from 0, 0. */
  const comet = () => sprite('comet', 24, 140, () => { const q = X.createLinearGradient(0, 0, 0, 68); q.addColorStop(0, 'rgba(255,240,180,.75)'); q.addColorStop(1, 'rgba(255,240,180,0)'); X.fillStyle = q; X.beginPath(); X.arc(0, 0, 9, PI, 0); X.quadraticCurveTo(7, 40, 0, 68); X.quadraticCurveTo(-7, 40, -9, 0); X.fill(); }, 0.7);

  // ---------- nothing is painted for the first time in the middle of a run ----------
  let todo = [], ready = '';
  /** Paints one picture a frame ahead of time: what your character, the boosts and the coins will need. */
  function warm(g) { const [b] = g.up || [0], id = g.pal + b + '|' + V.W + '|' + V.D; if (id !== ready) { ready = id; todo = [() => halo(WHITE), bubble, bow, nick, lampS, beamS, frostS, comet, glint, ...[0, 1, 2].map(i => () => shard(i)), ...[...BOOSTS, 'magnet', 'shield'].flatMap(k => [30, 12].map(r => () => thing(k, r))), ...Array.from({ length: TURNS }, (_, i) => () => coinS(i, 14)), ...({ fire: [0, 1, 2, 3].map(i => () => flame(i)), water: [() => crestS(120 + 34 * b)], stone: [() => cracks(165 + 24 * b), () => rock(0), () => rock(1)], gilt: [gildS] }[g.pal] || [])]; } if (todo.length) todo.pop()(); }

  // ---------- the ground ----------
  /** Lets the road run on, once a frame. */
  function run(g, t) { if (t === rollT) return; const dt = clamp(t - rollT, 0, 0.05); rollT = t; let v = 26 * dt; if (g && g.way !== undefined) { v = g === rollG ? max(0, g.way - rollW) : 0; rollG = g; rollW = g.way; } roll += v; go = dt > 0 && g && g.way !== undefined ? v / dt : 0; if (dt > 0) pace = near(pace, v / dt, 1 - Math.exp(-dt * 5)); }
  const streak = () => sprite('streak', 10, 120, () => { const q = X.createLinearGradient(0, -58, 0, 58); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.7, WHITE); q.addColorStop(1, 'rgba(255,255,255,.7)'); X.fillStyle = q; X.beginPath(); X.moveTo(0, -58); X.bezierCurveTo(4.6, 0, 4.6, 58, 0, 58); X.bezierCurveTo(-4.6, 58, -4.6, 0, 0, -58); X.fill(); });
  /** Streaks on the ground that come towards you, longer when it goes fast. */
  function streaks(cell, sp, n, a, seed) { const { W, H } = V, s = streak(), o = roll * sp, k = 0.75 + min(3.2, pace / 230) * sp, a0 = X.globalAlpha; X.globalAlpha = a0 * a; for (let i = floor((o - H - 60) / cell); i <= (o + 130 * k) / cell; i++) for (let j = 0; j < n; j++) { const q = i * 3.7 + j * 19.3 + seed, l = 120 * k * (0.35 + 0.65 * hash(q + 9)), w = 9 * (0.7 + 0.6 * hash(q + 5)); X.drawImage(s.c, (j + hash(q)) / n * W - w / 2, o - i * cell - l + cell * 0.7 * hash(q + 2), w, l); } X.globalAlpha = a0; }
  /** Large soft shapes far below, one path: they give the flat colour its depth. */
  function deep(c) { const { W, H } = V, C = 430, o = roll * 0.45; X.fillStyle = c; X.beginPath(); for (let i = floor((o - H - 260) / C); i <= (o + 260) / C; i++) { const h = hash(i * 1.9 + 4), r = min(W, 520) * (0.34 + 0.2 * h), x = i % 2 ? W * (0.02 + 0.2 * h) : W * (0.98 - 0.2 * h), y = o - i * C, q = hash(i + 7) * 0.8 - 0.4; X.moveTo(x + cos(q) * r, y + sin(q) * r); X.ellipse(x, y, r, r * 1.3, q, 0, TAU); } X.fill(); }
  const TONE = {}, tone = (c, k) => TONE[c + k] || (TONE[c + k] = mix(c, WHITE, k));
  /* key: a boost, or null for the plain road in the colour c. The same slow road lies behind the menus. */
  function back(key, c, t, g) {
    run(g, t); const L = key !== 'base' && LOOK[key], col = L ? L.bg : (floorC = c || COLS[0]), { W, H } = V; X.fillStyle = col; X.fillRect(-20, -20, W + 40, H + 40); deep(tone(col, PALE[key] ? 0.2 : 0.06));
    streaks(118, 1, 2, PALE[key] ? 0.55 : 0.2, 0); if (key === 'rush' && !calm) streaks(150, 1.7, 3, 0.38, 40);
    if (key === 'scare' && g && g.p) lamp(g.p.x, g.p.y, t); if (key === 'freeze') frost(t);
  }
  const lampS = () => sprite('lamp', 420, 420, () => { const q = X.createRadialGradient(0, 0, 10, 0, 0, 205); q.addColorStop(0, 'rgba(255,226,255,.55)'); q.addColorStop(0.35, 'rgba(214,160,255,.30)'); q.addColorStop(1, 'rgba(190,130,255,0)'); X.fillStyle = q; disc(0, 0, 205); }, 0.25);
  const beamS = () => sprite('beams', 760, 300, () => { const q = X.createRadialGradient(0, 0, 0, 0, 0, 340); q.addColorStop(0, 'rgba(255,240,224,.75)'); q.addColorStop(0.45, 'rgba(255,226,224,.30)'); q.addColorStop(1, 'rgba(255,220,230,0)'); X.fillStyle = q; X.filter = `blur(${(5 * X.getTransform().a).toFixed(1)}px)`; X.beginPath(); for (const e of [-1, 1]) { X.moveTo(6, e * 5); X.arc(6, e * 5, 340, e * 0.12 - 0.15, e * 0.12 + 0.15); X.closePath(); } X.fill(); }, 0.4);
  /** Scare: it is night, and your two eyes light the dark. */
  function lamp(x, y, t) { stamp(lampS(), x, y, 0, 1 + 0.02 * sin(t * 3)); stamp(beamS(), x, y, aimA + 0.03 * sin(t * 1.7), 1); }
  const coldS = () => Math.round(min(V.W * 0.62, 280)), frostS = () => { const S = coldS(); return sprite('frost' + S, S, S, () => { X.translate(-S / 2, -S / 2); let q = X.createRadialGradient(0, 0, 0, 0, 0, S * 0.8); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(1, 'rgba(255,255,255,0)'); X.fillStyle = q; X.fillRect(0, 0, S, S); X.strokeStyle = WHITE;
      for (let i = 0; i < 7; i++) { const a = 0.04 + i / 6 * (PI / 2 - 0.08), l = S * (0.62 + 0.34 * hash(i * 3 + 2)), bend = (hash(i + 9) - 0.5) * 0.5, at = u => [cos(a + bend * u) * l * u, sin(a + bend * u) * l * u]; for (let j = 1; j < 24; j++) { const u = j / 24, [x, y] = at(u), [x1, y1] = at(u - 1 / 24), z = 1 - u, d = a + bend * u * 2; X.lineWidth = 5 * z + 1; X.beginPath(); X.moveTo(x1, y1); X.lineTo(x, y); X.stroke(); if (j > 5) for (const e of [-1, 1]) { const m = S * 0.11 * z * (0.6 + 0.6 * hash(i * 40 + j)) + 3; X.lineWidth = 2.6 * z + 0.8; X.beginPath(); X.moveTo(x, y); X.lineTo(x + cos(d + e * 0.95) * m, y + sin(d + e * 0.95) * m); X.stroke(); } } }
      X.globalCompositeOperation = 'destination-in'; q = X.createRadialGradient(0, 0, S * 0.2, 0, 0, S); q.addColorStop(0, WHITE); q.addColorStop(1, 'rgba(255,255,255,0)'); X.fillStyle = q; X.fillRect(0, 0, S, S); }, 0.7); };
  /** Freeze: frost has grown into the corners. It breathes slowly, nothing else moves. */
  function frost(t) { const S = coldS(), s = frostS();
    const b = calm ? 1 : 1 + 0.05 * sin(t * 1.5), k = S * b, a0 = X.globalAlpha; X.globalAlpha = a0 * (0.8 + 0.2 * sin(t * 1.5)); for (const [x, y, u, v] of [[0, 0, 1, 1], [V.W, 0, -1, 1], [0, V.H, 1, -1], [V.W, V.H, -1, -1]]) stamp(s, x + u * k / 2, y + v * k / 2, 0, u * b, v * b); X.globalAlpha = a0; }

  // ---------- what happened ----------
  function fx(e, g, key) { const p = g.p, L = look(key); if (has('fx')) Foe.fx(e, g); switch (e.k) {
    case 'near': bump = max(bump, 0.4); add(null, p.x, p.y, { nick: 1, a: e.a, l: 0.3 }); fly(e.x, e.y); break;
    case 'crash': wave(e.x, e.y, 62, 0.35); add(glint(), e.x, e.y, { l: 0.18, r: 0.8, pulse: 1 }); fly(e.x, e.y); if (e.n > 1) fly(e.x, e.y, 0.07); break;
    case 'coin': { const n = min(e.n || 1, 8); bump = max(bump, 0.3); P = P.filter(q => q.coin !== 1); add(null, 0, 0, { coin: 1, n, l: 0.3, r: 8.5 + n * 0.35 }); if (e.n && e.n % 8 === 0 && !(g.on.rush > 0)) { burst(6, bead('#ffe27a'), e.x, e.y, 190, { l: 0.4, r: 0.4 }); wave(e.x, e.y, 38, 0.3, '#fff3c0'); } break; }
    case 'good': bump = 1; wave(e.x, e.y, 66, 0.4); break;
    case 'learned': wave(e.x, e.y, V.W * 0.6, 0.6); break;
    case 'oops': wave(e.x, e.y, 90, 0.45); burst(8, bead(WHITE), e.x, e.y, 260, { l: 0.5, r: 0.5 }); break;
    case 'through': bump = max(bump, 0.6); mine(50, 0.3, 0.6); break;
    case 'orb': take(e.orb, e.x, e.y); for (const o of seen) if (hypot(o.x - e.x, o.y - e.y) > 50) add(null, o.x, o.y, { thing: o.k, l: 0.25 }); seen = []; boostT = 0; if (e.orb === 'big') bigV = 6; break;
    case 'orbEnd': mine(20, 0.35, 0.8, 0, 90); lastCrack = null; break; // it closes in on you, and is gone
    case 'got': take(e.tool, e.x, e.y); if (e.tool === 'shield') shieldT = -0.18; break;
    case 'saved': bump = 1; shieldT = 9; add(bubble(), e.x, e.y, { l: 0.22, blow: 0.7, up: 1 }); burst(9, bead('#8ff0c0'), e.x, e.y, 330, { l: 0.5, r: 0.55, up: 1 }); mine(130, 0.45, 1); break;
    case 'full': ringT = 0; ringB = 1; mine(66, 0.45, 0.9); break;
    case 'power': power(e, g); break;
    case 'powerEnd': mine(46, 0.35, 0.5); break;
    case 'best': for (let i = 0; i < 12; i++) { const a = UP + (i / 11 - 0.5) * 2.2, v = 330 + 120 * random(); add(bead(['#ffd84a', WHITE, '#ffb0c8'][i % 3]), p.x, p.y - 10, { vx: cos(a) * v, vy: sin(a) * v, gy: 520, fr: 1.4, l: 0.9, r: 0.6 }); } mine(120, 0.5); break;
    case 'zap': if (zaps.length < 8) { const D = hypot(e.x0 - p.x, e.y0 - p.y) < 6 ? min(0.4, 17 / (hypot(e.x - e.x0, e.y - e.y0) || 1)) : 0; zaps.push({ x0: lerp(e.x0, e.x, D), y0: lerp(e.y0, e.y, D), x: e.x, y: e.y, s: random() * 99, t: 0, l: 0.22 }); } add(glint(), e.x, e.y, { l: 0.2, r: 0.8, pulse: 1 }); wave(e.x, e.y, 34, 0.25); break;
    case 'revive': wave(e.x, e.y, V.W, 0.7); break;
    case 'pop': pop(e, g, L); break;
    case 'over': wave(e.x, e.y, V.W * 0.7, 0.5); burst(12, bead(WHITE), e.x, e.y, 420, { l: 0.7, r: 0.8 }); break;
  } }
  /** A thing you grab: it is drawn into you, and its drops follow. */
  function take(k, x, y) { bump = 1; const c = (SKIN[k] || SKIN.rush)[0]; add(null, x, y, { thing: k, l: 0.2, suck: 1, x0: x, y0: y }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = 58 + 14 * (i % 2); add(bead(mix(c, WHITE, 0.35)), 0, 0, { suck: 2, x0: x + cos(a) * q, y0: y + sin(a) * q, t: -0.04 * (i % 3), l: 0.26, r: 0.62 }); } mine(100, 0.42, 0.9, -0.18); }
  /** A small light that flies into your ring. */
  const fly = (x, y, late = 0) => add(bead('#fff2b8', '#ffd84a'), x, y, { fly: 1, x0: x, y0: y, t: -late, l: 0.38, r: 0.5, s0: random() < 0.5 ? -1 : 1 });
  const ELEM = { dot: WHITE, fire: '#ffb02e', water: '#6fd0ff', stone: '#c9cfe0', gilt: '#ffd23d' };
  function pop(e, g, L) { const { x, y } = e, p = g.p; switch (e.how) {
    case 'rush': wave(x, y, 48, 0.26); burst(2, bead(WHITE), x, y, 330, { l: 0.3, r: 0.45, gy: 500 }); break;
    case 'freeze': for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + random(), v = 120 + 130 * random(); add(shard(i % 3), x, y, { a: random() * 6, sp: (random() - 0.5) * 12, vx: cos(a) * v, vy: sin(a) * v - 60, gy: 620, l: 0.55, r: 0.55 + 0.4 * random() }); } if (lastCrack && T - lastCrack.t < 0.4 && hypot(lastCrack.x - x, lastCrack.y - y) < 150 && zaps.length < 8) zaps.push({ x0: lastCrack.x, y0: lastCrack.y, x, y, s: random() * 99, t: 0, l: 0.4, ice: 1 }); lastCrack = { x, y, t: T }; break;
    case 'big': { bump = 1; bigV += 2.2; const r = body(); if (T - rippleT > 0.22) { rippleT = T; mine(r + 95, 0.6, 0.6, 0, r); } break; }
    case 'scare': wave(x, y, 46, 0.3, '#f3dcff'); add(glint(), x, y, { l: 0.24, r: 0.9, pulse: 1 }); break;
    case 'bolt': case 'crash': break; // the lightning, the crash itself
    case 'pal': spoil(e); break;
    default: wave(x, y, 40, 0.28);
  } }

  // ---------- the powers of the five ----------
  function power(e) { const { x, y, R, form: f = 0, pal: k } = e; bump = 1; ringB = 1; acts.push({ k, x, y, R, f, t: 0, l: k === 'stone' ? 1.5 : 0.7, a: random() * TAU });
    if (k === 'dot') for (let i = 0; i <= min(f, 2); i++) burst(i ? 5 : 9, bead([WHITE, '#ff9ec4', '#ffe27a'][i]), x, y, R * (3.6 - i * 0.6), { l: 0.45, r: 0.7, fr: 3.4, up: 1 });
    else if (k === 'fire') { wave(x, y, 110, 0.4, '#ffe9b0'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; add(flame(1 + i % 2), x + cos(a) * 34, y + sin(a) * 34, { a: a + PI / 2, vx: cos(a) * 290, vy: sin(a) * 290, fr: 4, l: 0.36, r: 0.36, low: 1 }); } }
    else if (k === 'water') { wave(x, y, 90, 0.4, '#d8f4ff'); burst(6, bead('#8fdcff'), x, y, 260, { l: 0.55, r: 0.6, gy: 380 }); }
    else if (k === 'stone') { wave(x, y, R * 1.05, 0.45); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + random() * 0.5, q = R * (0.3 + 0.5 * random()); add(rock(i % 2), x + cos(a) * q, y + sin(a) * q, { hop: 34 + 30 * random(), sp: (random() - 0.5) * 6, a: random() * 6, t: -q / 1500, l: 0.55, r: 0.5 + 0.5 * random() }); } }
    else { wave(x, y, R * 1.05, 0.4, '#ffe58a'); burst(6, bead('#ffd84a'), x, y, R * 2, { l: 0.5, r: 0.5 }); } }
  /** The few bits that fly off you while your power works. */
  function burning(g, dt) { if ((spark -= dt) > 0) return; const k = g.pal, p = g.p;
    if (k === 'fire') { spark = 0.09; add(bead('#ffcf4a', '#ff7a24'), p.x + (random() - 0.5) * 30, p.y + 20, { vx: (random() - 0.5) * 90, vy: 60 + 90 * random(), l: 0.5, r: 0.4 }); }
    else if (k === 'gilt') { spark = 0.14; const a = random() * TAU, q = g.reach * (0.3 + 0.6 * random()); add(glint(), p.x + cos(a) * q, p.y + sin(a) * q, { l: 0.45, r: 0.36, pulse: 1 }); }
    else if (k === 'water') { spark = 0.1; for (const c of g.crests || []) add(bead('#d8f4ff', '#8fdcff'), c.x + (random() * 1.8 - 0.9) * c.w, c.y, { vx: (random() - 0.5) * 80, vy: -300 - 160 * random(), gy: 900, l: 0.5, r: 0.45 }); } else spark = 0.2; }
  /** What your element makes of one enemy. */
  function spoil(e) { const { x, y, pal: k } = e; switch (k) {
    case 'fire': add(flame(1), x, y - 6, { l: 0.3, r: 0.6, a: PI, vy: -60, swell: 1, low: 1 }); break;
    case 'water': burst(3, bead('#a8e4ff'), x, y, 170, { l: 0.5, r: 0.6, gy: 560 }); break;
    case 'stone': add(rock(floor(random() * 2)), x, y, { vx: (random() - 0.5) * 180, vy: -160, gy: 800, sp: 7, l: 0.5, r: 0.6 }); break;
    case 'gilt': add(null, x, y, { coin: 2, x0: x, y0: y, l: 0.42, r: 12, s0: random() < 0.5 ? -1 : 1 }); break;
    default: burst(2, bead(WHITE), x, y, 220, { l: 0.35, r: 0.5 });
  } }
  /** Powers lie on the ground, under all danger. */
  function shows(g, t) { const p = g.p, a0 = X.globalAlpha;
    for (const a of acts) {
      if (a.k === 'dot') { for (let i = 0; i < 2; i++) { const k = (a.t - i * 0.07) / 0.46; if (k <= 0 || k >= 1) continue; X.globalAlpha = a0 * min(1, (1 - k) * 1.8) * (i ? 0.75 : 1); stamp(halo(WHITE), a.x, a.y, 0, a.R * (1.06 - i * 0.12) * ease(k) / 98); } X.globalAlpha = a0; }
      if (a.k === 'stone') { X.globalAlpha = a0 * clamp((a.l - a.t) / 0.6, 0, 1); stamp(cracks(a.R), a.x, a.y, a.a, ease(a.t / 0.14)); X.globalAlpha = a0; }
    }
    if (g.act > 0 && g.pal === 'gilt') { const k = spring(clamp((g.actFull - g.act) * 3.4, 0, 1)) * clamp(g.act * 6, 0, 1); stamp(gildS(), p.x, p.y, t * 0.7, g.reach / 160 * k * (1 + 0.012 * sin(t * 6))); }
    const F = g.flames || []; if (F.length) { let lx = -99, ly = 0; const N = []; for (let i = F.length - 1; i >= 0; i--) { const f = F[i], u = (g.t - f.t) / 1.1; if (u >= 1 || hypot(f.x - lx, f.y - ly) < f.r * 0.45) continue; const q = F[min(F.length - 1, i + 1)], b = F[max(0, i - 1)], a = hypot(q.x - b.x, q.y - b.y) > 2 ? atan2(b.y - q.y, b.x - q.x) - PI / 2 : 0; lx = f.x; ly = f.y; N.push(f, u, a + sin(t * 11 + i * 1.7) * 0.22); }
      for (let i = N.length - 3; i >= 0; i -= 3) { const f = N[i], u = N[i + 1], z = f.r / 30 * (1.25 - 0.85 * u); stamp(flame(min(3, 1 + floor(u * 3.4))), f.x, f.y, N[i + 2], z, z * (1 + 0.1 * sin(t * 15 + i))); } for (let i = N.length - 3; i >= 0; i -= 3) if (N[i + 1] < 0.42) { const f = N[i], z = f.r / 30 * 0.86 * (1 - N[i + 1] * 1.9); stamp(flame(0), f.x, f.y, N[i + 2], z); } }
    for (const c of g.crests || []) { const w = Math.round(c.w), k = min(1, c.t * 7); stamp(crestS(w), c.x, c.y + 78, 0, 0.55 + 0.45 * k, (0.5 + 0.5 * k) * (1 + 0.03 * sin(t * 14))); } }
  const cracks = R => sprite('cracks' + Math.round(R), R * 2.1, R * 2.1, () => split(R), 0.7);
  /** Cracked ground: a few clean splits from the middle. Light and dark at once, so it works on every colour. */
  function split(R) { const n = 9; for (const [c, o] of [['rgba(255,255,255,.5)', 2], ['rgba(24,10,46,.58)', 0]]) { X.fillStyle = c; X.beginPath(); const one = (x, y, d, len, w, s) => { const L = [[x, y, w]], M = 4; let u = x, v = y; for (let j = 1; j <= M; j++) { const e = d + (hash(s + j) - 0.5) * (j % 2 ? 0.95 : 0.6) * (hash(s) > 0.5 ? 1 : -1); u += cos(e) * len / M; v += sin(e) * len / M; L.push([u, v, w * (1 - j / M)]); } const nx = -sin(d), ny = cos(d); L.forEach(([a, b, z], j) => X[j ? 'lineTo' : 'moveTo'](a + nx * z + o * 0.6, b + ny * z + o)); L.slice().reverse().forEach(([a, b, z]) => X.lineTo(a - nx * z + o * 0.6, b - ny * z + o)); X.closePath(); return L; };
      for (let i = 0; i < n; i++) { const b = (i + 0.55 * hash(i + 2)) / n * TAU, l = R * (0.66 + 0.34 * hash(i * 3 + 1)), L = one(0, 0, b, l, 4.6 + 2.4 * hash(i), i * 7); if (i % 3) one(L[2][0], L[2][1], b + (hash(i) > 0.5 ? 0.7 : -0.7), l * 0.34, 2.8, i * 11 + 3); } X.fill(); } }
  const gildS = () => sprite('gild', 340, 340, gild, 0.8);
  /** The circle in which all turns to gold: empty in the middle, rich at its edge. */
  function gild() { let q = X.createRadialGradient(0, 0, 40, 0, 0, 160); q.addColorStop(0, 'rgba(255,214,70,0)'); q.addColorStop(0.7, 'rgba(255,206,60,.20)'); q.addColorStop(1, 'rgba(255,196,40,.62)'); X.fillStyle = q; disc(0, 0, 160); q = X.createLinearGradient(-140, -140, 140, 140); for (const [k, c] of [[0, '#fff6cf'], [0.3, '#ffc928'], [0.5, '#f29a0e'], [0.72, '#ffd84a'], [1, '#fff6cf']]) q.addColorStop(k, c); X.strokeStyle = q; ring(0, 0, 157, 6); }
  const crestS = w => sprite('crest' + w, w * 2 + 40, 210, () => crest(w), 0.8);
  /** One wave: a crescent of water with a crest of foam. 0, -78 is the top of it. */
  function crest(w) { const a = u => -72 + u * u * 62;
    const m = X.getTransform(), q = X.createLinearGradient(0, 0, 0, 1); for (const [k, c] of [[0, 'rgba(214,246,255,1)'], [0.16, 'rgba(110,205,255,.96)'], [0.45, 'rgba(52,130,245,.72)'], [1, 'rgba(43,90,230,0)']]) q.addColorStop(k, c); X.fillStyle = q;
    for (let c = 0; c < X.canvas.width; c += 2) { const u = (c + 1 - m.e) / m.a / w; if (u * u >= 1) continue; X.setTransform(1, 0, 0, m.d * (60 + 100 * (1 - u * u)), 0, m.f + m.d * a(u)); X.fillRect(c, 0, 2, 1); } X.setTransform(m); // it melts away behind the crest
    X.strokeStyle = 'rgba(255,255,255,.5)'; X.lineWidth = 4; for (const [u, h] of [[-0.62, 46], [-0.2, 62], [0.26, 58], [0.66, 42]]) { X.beginPath(); X.moveTo(u * w, a(u) + 26); X.quadraticCurveTo(u * w * 1.02 + 7, a(u) + 26 + h * 0.5, u * w * 1.04, a(u) + 26 + h); X.stroke(); }
    X.fillStyle = WHITE; X.beginPath(); for (let x = -w + 6, i = 0; x < w - 4; i++) { const u = x / w, r = (8 + 9 * hash(i + 1)) * (1 - 0.6 * u * u); circ(x, a(u) + 2 + 3 * hash(i + 5), r); x += r * 1.15; } X.fill(); }

  // ---------- under all danger ----------
  const body = () => 16.5 * bigK; // how far you reach
  function under(g, key, t, dt) { KEY = key; track(g, t, dt); const p = g.p; if (g.over) return; const a0 = X.globalAlpha;
    if (bigK > 1.25) { const r = body(); stamp(sprite('shade', 120, 120, () => { const q = X.createRadialGradient(0, 0, 10, 0, 0, 58); q.addColorStop(0, 'rgba(120,44,0,.42)'); q.addColorStop(0.6, 'rgba(120,44,0,.22)'); q.addColorStop(1, 'rgba(120,44,0,0)'); X.fillStyle = q; disc(0, 0, 58); }, 0.5), p.x, p.y + r * 0.34, 0, r / 44, r / 48); }
    if (magK > 0.03) { const u = mod(t * 0.95, 1), R = 190 * (1 - u * u * 0.86); X.globalAlpha = a0 * magK * 0.42 * min(1, u * 4) * (1 - u * u); stamp(halo(WHITE), p.x, p.y, 0, R / 98); X.globalAlpha = a0; } // one soft ring that is drawn into you
    for (const q of g.rings || []) { const k = clamp(q.t / 0.45, 0, 1); if (k >= 1 || acts.some(a => a.t < 0.7 && a.R === q.R)) continue; X.globalAlpha = a0 * (1 - k); stamp(halo(WHITE), q.x, q.y, 0, q.R * ease(k * 1.6) / 98); X.globalAlpha = a0; }
    shows(g, t); for (const q of P) if (q.low) bit(q, g); stars(g, t); }

  // ---------- things on the field ----------
  /** One thing that lies there: it breathes, and leans to you when you come near. */
  function lie(k, o, t, r) { const p = G ? G.p : { x: -999, y: 0 }, k0 = spring(o.t * 2.6) * clamp(((o.life || 60) - o.t) * 3, 0, 1); if (k0 <= 0.01) return 0; const dx = p.x - o.x, dy = p.y - o.y, D = hypot(dx, dy) || 1, pull = clamp(1 - D / 150, 0, 1), b = calm ? 0 : sin(t * 2.4 + o.x), z = k0 * (1 + pull * 0.14), sq = 0.035 * sin(t * 4.8 + o.x) + (1 - clamp(o.t * 2.6, 0, 1)) * 0.2, [s, q] = thing(k, r); stamp(s, o.x + dx / D * pull * 9, o.y + b * 3 + dy / D * pull * 9, b * 0.05 + pull * clamp(dx / 120, -1, 1) * 0.28, q * z * (1 + sq), q * z * (1 - sq)); return k0; }
  const name = (w, c, px) => sprite('name' + w + c + px, w.length * px + 16, px * 2.2, () => text(w, 0, 0, px, c));
  function orb(o, t) { if (!seen.includes(o)) { seen = seen.filter(q => G && G.orbs.includes(q)); seen.push(o); } const k = lie(o.k, o, t, 27), w = ORBS[o.k] && ORBS[o.k].name; if (!k || !w) return; const a0 = X.globalAlpha; X.globalAlpha = a0 * clamp(o.t * 3 - 0.5, 0, 1) * min(1, k); stamp(name(w, look(KEY).ink, 14), o.x, o.y + 50); X.globalAlpha = a0; }
  function tool(o, t) { lie(o.k, o, t, 23); }

  // ---------- you ----------
  const ground = g => g.demo && g.pal && Pal.bg ? Pal.bg(g.pal) : LOOK[KEY] ? LOOK[KEY].bg : floorC, tint = g => { const L = look(KEY); return Pal.on ? Pal.on(g.pal, ground(g), L.bad, L.you) : L.you; };
  /** A tail that narrows to nothing, as one path. s: seconds long, w: half its width at you. */
  function tail(s, w, c, a, u = 'x', v = 'y') { const A = [], B = [], a0 = X.globalAlpha; let lx = null, ly = 0; for (let i = trail.length - 1; i >= 0; i--) { const q = trail[i]; if (T - q.t > s || q[u] == null) break; if (lx !== null && hypot(q[u] - lx, q[v] - ly) < 5) continue; A.push(q[u], q[v], 1 - (T - q.t) / s); lx = q[u]; ly = q[v]; } const m = A.length / 3; if (m < 3) return;
    X.fillStyle = c; X.globalAlpha = a0 * a; X.beginPath(); for (let i = 0; i < m; i++) { const p = max(0, i - 1) * 3, q = min(m - 1, i + 1) * 3, dx = A[q] - A[p], dy = A[q + 1] - A[p + 1], l = hypot(dx, dy) || 1, r = w * Math.pow(max(0, A[i * 3 + 2]), 0.8), x = A[i * 3], y = A[i * 3 + 1]; X.lineTo(x - dy / l * r, y + dx / l * r); B.push(x + dy / l * r, y - dx / l * r); } for (let i = B.length - 2; i >= 0; i -= 2) X.lineTo(B[i], B[i + 1]); X.fill(); X.globalAlpha = a0; }
  const bow = () => sprite('bow', 130, 190, () => { const q = X.createLinearGradient(0, -86, 0, 80); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(0.3, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); X.fillStyle = q; X.beginPath(); X.moveTo(0, -84); X.bezierCurveTo(34, -84, 48, -30, 58, 84); X.bezierCurveTo(40, -14, 26, -66, 0, -66); X.bezierCurveTo(-26, -66, -40, -14, -58, 84); X.bezierCurveTo(-48, -30, -34, -84, 0, -84); X.fill(); });
  /** What streams behind you, and in Rush the wave of air in front of you. Under all danger. */
  function mate(g, t) { if (g.over) return; const p = g.p, c = tint(g), w = 11 * bigK, rush = g.on.rush > 0; if (!(g.act > 0 && g.pal === 'fire')) { tail(rush ? 0.5 : 0.34, w, c, 0.3); tail(rush ? 0.3 : 0.18, w * 0.8, c, 0.45); }
    if (rush) { const s = bow(), k = ease(boostT * 2) * clamp(g.on.rush * 3, 0, 1), f = 0.03 * sin(t * 31); stamp(s, p.x, p.y + 46, clamp(vx / 1800, -0.35, 0.35), (1.12 + f) * k, (1.18 - f) * (0.6 + 0.4 * k)); }
    if (g.twin) twin(g, t); }
  /** Decoy: a pale second you. Soft rings call the hunters to it. */
  function twin(g, t) { const q = g.twin, k = ease(twinK), x = lerp(g.p.x, q.x, k), y = lerp(g.p.y, q.y, k), a0 = X.globalAlpha, u = mod(t * 0.9, 1); tail(0.4, 10, WHITE, 0.28, 'u', 'v'); X.globalAlpha = a0 * 0.8 * (1 - u) * k; stamp(halo(WHITE), x, y, 0, (20 + u * 42) / 98); X.globalAlpha = a0 * 0.55 * min(1, g.on.decoy === undefined ? 1 : g.on.decoy * 3); Pal.draw(g.pal, x, y, 15.75 / (Pal.BALL || 0.64), { t: t + 3, run: 1, exact: 1, on: ground(g), bad: INK, body: WHITE, lx: cos(q.a || 0), ly: sin(q.a || 0), wake: 0.6, va: q.a || 0, vs: 0.6, form: g.grown || 0 }); X.globalAlpha = a0; }
  const bubble = () => sprite('bubble', 80, 80, () => { const q = X.createRadialGradient(0, 0, 12, 0, 0, 34); q.addColorStop(0, 'rgba(120,255,190,0)'); q.addColorStop(0.72, 'rgba(120,255,190,.16)'); q.addColorStop(1, 'rgba(190,255,224,.85)'); X.fillStyle = q; disc(0, 0, 34); X.strokeStyle = WHITE; X.lineWidth = 3.6; X.beginPath(); X.arc(0, 0, 27.5, 3.6, 4.4); X.stroke(); X.beginPath(); X.arc(0, 0, 27.5, 4.66, 4.68); X.stroke(); });
  /** Time that runs out, on a line round you, with the thing itself as its hand. */
  function clock(k, f, left, x, y, r, c) { const a = UP + TAU * f, a0 = X.globalAlpha, low = left < 1.3 ? 0.55 + 0.45 * cos(left * 15) : 1; if (k !== 'magnet') r += (1 - ease(boostT * 3 - 0.4)) * 20; X.strokeStyle = c; X.lineCap = 'round'; X.globalAlpha = a0 * 0.2; ring(x, y, r, 3.4); X.globalAlpha = a0 * low; ring(x, y, r, 3.4, UP, a); X.globalAlpha = a0; const [s, q] = thing(k, 9); stamp(s, x + cos(a) * r, y + sin(a) * r, 0, q * (left < 1.3 ? 1.1 + 0.12 * low : 1.05)); }
  /** The ring of your element. It fills; full it closes, grows and gives two small beats, like the two taps it waits for, then rests. While the power works it runs empty in the colour of the element. Returns how much room it takes. busy: something else has a clock round you, so it only shows when it matters. */
  function charge(g, t, r, busy) { const p = g.p, act = g.act > 0, full = !act && g.pw >= 1, no = g.demo ? 0 : (Game.no || 0) / 0.3, a0 = X.globalAlpha; if (g.les && g.les.n < 3 || g.demo && !full && !act || busy && !full && !act) return r - 6; const x = p.x + sin(t * 75) * 4 * no, y = p.y, C = look(KEY).ink; X.lineCap = 'round'; X.strokeStyle = C;
    if (full) { const u = mod(ringT, 1.7), beat = v => v < 0 || v > 0.42 ? 0 : sin(ease(v / 0.42) * PI), b = calm ? 0 : beat(u - 0.35) + beat(u - 0.62); ring(x, y, r + 1 + 2.4 * b + 5 * ringB, 4.8 + 1.8 * b); for (const s of [0.42, 0.69]) { const v = (u - s) / 0.6; if (v > 0 && v < 1 && !calm) { X.globalAlpha = a0 * 0.45 * (1 - v); ring(x, y, r + 4 + 20 * ease(v), 4 * (1 - v) + 0.4); X.globalAlpha = a0; } } return r + 3; }
    const f = act ? g.act / g.actFull : g.pw; X.globalAlpha = a0 * (0.2 + 0.4 * no); ring(x, y, r, 3.6); X.globalAlpha = a0; if (act) X.strokeStyle = ELEM[g.pal] || C; if (f > 0.01) ring(x, y, r, 3.6 + 2 * ringB + (act ? 1.2 : 0), UP, UP + TAU * f); return r; }
  function you(g, key, t, L, st) { L = L || look(key); st = st || {}; KEY = key; track(g, t, st.dt || 0); const p = g.p, a0 = X.globalAlpha, R = (15.75 * bigK + 2.4 * max(bump, st.pop || 0)) * (st.born === undefined ? 1 : spring(st.born)), act = g.act > 0 ? min(1, (g.actFull - g.act) * 7, g.act * 5) : 0;
    if (g.shield && shieldT > 0) { const k = spring(clamp(shieldT * 3, 0, 1)) * bigK * 0.86, w = 0.015 * sin(t * 3); stamp(bubble(), p.x, p.y, 0, k * (1 + w), k * (1 - w)); }
    if (g.grace > 0.05 && g.t > 1 && !act && !g.over && !g.on.big) { X.globalAlpha = a0 * min(1, g.grace * 3) * (calm ? 0.5 : 0.5 + 0.3 * cos(g.grace * 22)); stamp(halo(WHITE), p.x, p.y, 0, (R + 9) / 98); X.globalAlpha = a0; } // nothing can hurt you for a moment: a soft light holds you
    Pal.draw(g.pal, p.x, p.y, R / (Pal.BALL || 0.64), { t, run: 1, exact: 1, on: ground(g), bad: L.bad, body: L.you, lx: eyeX, ly: eyeY, wake, sx: slX, sy: slY, va: atan2(vy, vx), vs: clamp(hypot(vx, vy) / 620, 0, 1), roll: -slX * 0.6, form: g.grown || 0, act, full: g.pw >= 1 && !(g.act > 0) }); X.globalAlpha = a0; if (g.over) return;
    let bk = null; for (const k in g.on) if (g.on[k] > 0 && LOOK[k]) bk = k; const mag = g.mag > 0 && !bk, r = charge(g, t, body() + 12 + (g.shield ? 4 : 0), !!(bk || mag)); if (bk) clock(bk, clamp(g.on[bk] / ((g.full && g.full[bk]) || 6), 0, 1), g.on[bk], p.x, p.y, r + 10, L.ink); else if (mag) clock('magnet', clamp(g.mag / (g.magFull || 8), 0, 1), g.mag, p.x, p.y, r + 10, L.ink); }

  // ---------- above everything ----------
  const nick = () => sprite('nick', 80, 80, () => { X.fillStyle = WHITE; X.beginPath(); X.arc(0, 0, 34, -0.62, 0.62); X.quadraticCurveTo(33, 0, 34 * cos(0.62), -34 * sin(0.62)); X.fill(); });
  /** One flying bit. */
  function bit(q, g) { const k = q.t / q.l, p = g.p, a0 = X.globalAlpha;
    if (q.nick) { X.globalAlpha = a0 * (1 - k); stamp(nick(), p.x, p.y, q.a, (0.8 + 0.4 * ease(k)) * bigK); X.globalAlpha = a0; return; }
    if (q.suck) { const e = q.suck === 1 ? k * k * k : k * k, z = q.suck === 1 ? (1 + 0.35 * sin(min(1, k * 2.2) * PI)) * (1 - e) : min(1, k * 5) * (1 - 0.6 * k), x = lerp(q.x0, p.x, e), y = lerp(q.y0, p.y, e); if (q.thing) { const [s, m] = thing(q.thing, 30); stamp(s, x, y, k * 0.6, m * z); } else stamp(q.s, x, y, 0, q.r * z); return; }
    if (q.fly || q.coin === 2) { const u = k * k * (3 - 2 * k), dx = p.x - q.x0, dy = p.y - q.y0, h = sin(k * PI) * 0.34 * q.s0, r = q.fly ? body() + 12 : 0, a = UP + TAU * min(1, g.pw || 0), x = lerp(q.x0, p.x + cos(a) * r, u) - dy * h, y = lerp(q.y0, p.y + sin(a) * r, u) + dx * h; if (q.fly) { stamp(q.s, x, y, 0, q.r * (1 + 0.5 * sin(k * PI))); if (k > 0.86) ringB = max(ringB, 0.7); } else coin(x, y, q.r * min(1, k * 6) * (1 - 0.5 * k * k), k * 9); return; }
    if (q.coin) { coin(p.x, p.y - body() - 24 - q.n * 1.8 - 12 * ease(k * 1.4), q.r * spring(k * 3 + 0.3) * (k > 0.55 ? (1 - k) / 0.45 : 1), k * 6); return; } // one coin hops over your head, higher with every one of a row
    if (q.thing) { const [s, m] = thing(q.thing, 30); stamp(s, q.x, q.y + 14 * k * k, 0, m * 0.9 * (1 - k * k)); return; }
    if (q.blow) { X.globalAlpha = a0 * (1 - k); stamp(q.s, q.x, q.y, 0, 1 + q.blow * k); X.globalAlpha = a0; return; }
    stamp(q.s, q.x, q.hop ? q.y - q.hop * 4 * k * (1 - k) : q.y, q.a, q.r * (q.pulse ? sin(min(1, k * 1.1 + 0.12) * PI) : q.swell ? sin(min(1, 0.3 + k * 0.7) * PI) : min(1, (1 - k) * 1.8))); }
  /** One lightning: thick where it leaves you, thin where it lands. Or, on ice, a crack that runs on. */
  function bolts() { const Q = []; for (const z of zaps) { const k = z.t / z.l, w = (z.ice ? 2.6 : 7) * (1 - k * k), dx = z.x - z.x0, dy = z.y - z.y0, l = hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, N = clamp(Math.round(l / 26), 3, 10), s = z.s + (z.ice ? 0 : floor(z.t * 16)), head = min(1, z.ice ? z.t * 9 : 0.4 + z.t * 16), A = []; for (let i = 0; i <= N; i++) { const u = i / N * head, o = i && i < N ? (hash(s + i * 3.1) - 0.5) * (z.ice ? 16 : min(38, l * 0.24)) : 0; A.push(z.x0 + dx * u + nx * o, z.y0 + dy * u + ny * o, w * (1 - 0.8 * i / N)); } Q.push([A, nx, ny]); }
    X.lineJoin = 'round'; X.beginPath(); for (const [A, nx, ny] of Q) { for (let i = 0; i < A.length; i += 3) X[i ? 'lineTo' : 'moveTo'](A[i] + nx * A[i + 2] * 0.5, A[i + 1] + ny * A[i + 2] * 0.5); for (let i = A.length - 3; i >= 0; i -= 3) X.lineTo(A[i] - nx * A[i + 2] * 0.5, A[i + 1] - ny * A[i + 2] * 0.5); X.closePath(); } X.strokeStyle = 'rgba(150,200,255,.5)'; X.lineWidth = 6; X.stroke(); X.fillStyle = X.strokeStyle = WHITE; X.lineWidth = 1.2; X.fill(); X.stroke(); }
  function over(g, key, t, dt) { track(g, t, dt); if (zaps.length) bolts(); const a0 = X.globalAlpha; for (const w of waves) { if (w.t < 0) continue; const k = w.t / w.l; X.globalAlpha = a0 * w.a * (1 - k) * min(1, k * 8 + 0.4); stamp(halo(w.c), w.me ? g.p.x : w.x, w.me ? g.p.y : w.y, 0, lerp(w.r0, w.R, ease(k)) / 98); } X.globalAlpha = a0; for (const q of P) if (q.t >= 0 && !q.low) bit(q, g); if (has('over')) Foe.over(g, t, DT); }

  // ---------- the enemies live in foes.js ----------
  const plain = (x, y, r) => stamp(sprite('foe', 60, 60, () => { X.fillStyle = INK; disc(0, 0, 26); X.fillStyle = WHITE; X.beginPath(); circ(-8, -2, 4.5); circ(8, -2, 4.5); X.fill(); }), x, y, 0, r / 26);
  function danger(g, key, t, L) { if (has('draw')) { Foe.draw(g, t, L || look(key), DT); return; } for (const d of g.darts) plain(d.x, d.y, d.r); for (const b of g.booms) plain(b.x, b.y, b.R * clamp(b.t / b.T, 0.1, 1)); X.fillStyle = INK; for (const w of g.walls) { X.fillRect(-30, w.y - 9, w.gap - w.gw / 2 + 30, 18); X.fillRect(w.gap + w.gw / 2, w.y - 9, V.W, 18); } }
  function foe(kind, x, y, r, a, o) { if (has('one')) Foe.one(kind, x, y, r, a, o); else plain(x, y, r); }

  return { look, back, under, danger, you, over, fx, sign, orb, tool, toolSign: sign, mate, reset, foe, coin, chip, FAM, orbShape, BOOSTS };
})();
