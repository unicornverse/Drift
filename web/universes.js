"use strict";
/* The world: the ground you race over, the boosts, what lies on the field, the powers, and you.
   Everything with a soft shape is painted once (sprite) and then only moved, turned and stretched (stamp). Only plain rings, one tail and one lightning are drawn as paths.
   Never more than two rings round you at the same time. The enemies are in foes.js. */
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
    moons: { bg: '#5b57c9', bad: INK, you: WHITE, ink: WHITE },
    bombs: { bg: '#d98d5f', bad: INK, you: WHITE, ink: WHITE },
    hole: { bg: '#9a8cf2', bad: INK, you: WHITE, ink: WHITE },
    wind: { bg: '#5fb4e6', bad: INK, you: WHITE, ink: WHITE },
    crowd: { bg: '#f583ad', bad: INK, you: WHITE, ink: WHITE },
    tiny: { bg: '#63b85a', bad: INK, you: WHITE, ink: WHITE },
  }, BOOSTS = ['rush', 'freeze', 'big', 'scare', 'bolt', 'decoy', 'moons', 'bombs', 'hole', 'wind', 'crowd', 'tiny'], PALE = { freeze: 1, big: 1 };
  const look = k => LOOK[k] || LOOK.base;
  /** The body of each thing you can pick up: its colour, and the deep colour its shade melts into. */
  const SKIN = { rush: ['#1fd0b4', '#0a7f9e'], freeze: ['#49b8ff', '#3a63e6'], big: ['#ffa51f', '#f0562a'], scare: ['#a25cf2', '#5426b8'], bolt: ['#6d86ff', '#3d24cf'], decoy: ['#ff8276', '#e0407f'], moons: ['#e36be0', '#7d2cc4'], bombs: ['#ff6a4d', '#b81c4a'], hole: ['#4a6fd8', '#1d2272'], wind: ['#9fdc3e', '#2f9a48'], crowd: ['#ffc936', '#ee6f22'], tiny: ['#3ad3ea', '#1573c4'], magnet: ['#ff4a55', '#c4144f'], shield: ['#3ecb74', '#0b8a77'] };
  const FAM = new Proxy({}, { get: () => ({ c: '#000000', ink: null }) }), orbShape = () => X.beginPath(); // families are gone. Kept only so that old menus do not stop: they get an empty shape

  // ---------- state: what moves between frames ----------
  let G = null, T = 0, lt = -1, DT = 0, px = 0, py = 0, vx = 0, vy = 0, go = 0, KEY = null, floorC = COLS[0];
  let P = [], waves = [], zaps = [], acts = [], trail = [], seen = [];
  let joyT = 9, bump = 0, ringB = 0, ringT = 9, shieldT = 9, boostT = 9, magK = 0, bigK = 1, bigV = 0, twinK = 0, aimA = UP, lastCrack = null, spark = 0;
  let roll = 0, rollT = 0, rollG = null, rollW = 0, pace = 26;
  let eatS = null, touchS = null, burpS = null, belly = 0, moonL = null, holeL = null, crowdL = null, tinyK = 0, goalK = 0, goalV = 0, goalT = 9, giftT = 9, laughs = 0, laughAt = -9, restK = 0, slow = 0, half = null; // rest: 0..1, how calm the ground is. slow: the way of the streaks, which run slower then. half: where the twin of Mercury was
  let eyeX = 0, eyeY = 0, wake = 0, slX = 0, slY = 0, svX = 0, svY = 0;
  function reset() { G = null; T = 0; lt = -1; P = []; waves = []; zaps = []; acts = []; trail = []; seen = []; DT = vx = vy = go = bump = ringB = magK = bigV = twinK = spark = eyeX = eyeY = wake = slX = slY = svX = svY = restK = 0; half = null; bigK = 1; hudG = null; eatS = touchS = burpS = moonL = holeL = crowdL = null; belly = tinyK = goalK = goalV = 0; goalT = giftT = 9; ringT = shieldT = boostT = joyT = 9; aimA = UP; lastCrack = null; Foe.reset(); }

  const SPRING = { dot: [420, 15], fire: [260, 17], water: [170, 8], stone: [120, 13], gilt: [90, 14], ice: [420, 26], slime: [130, 6], wood: [220, 18], happy: [300, 10], iron: [240, 28], angry: [380, 15], steam: [80, 11], sad: [90, 12], scared: [420, 9], mercury: [150, 6], diamond: [420, 26] }; // how stiff each material is, how much it calms down
  /** How large you are against normal: as large as you reach. */
  const grown = g => g.on.big > 0 ? min(48, 20 + 1.5 * (g.bites || 0)) / 16.5 : g.on.rush > 0 ? 1.2 : g.on.tiny > 0 ? 0.52 : 1;
  /** Once a frame: how fast you go, what is flying, what is over. */
  function track(g, t, dt) {
    if (g !== G) { G = g; px = g.p.x; py = g.p.y; vx = vy = 0; trail = []; }
    if (t === lt) return; warm(g); DT = dt || 0; if (!(dt > 0)) return; lt = t; dt = min(dt, 0.05); T += dt; const p = g.p, k = 1 - Math.exp(-dt * 16);
    vx = near(vx, (p.x - px) / dt, k); vy = near(vy, (p.y - py) / dt, k); px = p.x; py = p.y; const slip = go * dt;
    bump = max(0, bump - dt * 5); ringB = max(0, ringB - dt * 5); ringT += dt; joyT += dt; shieldT += dt; boostT += dt; magK = near(magK, g.mag > 0 ? 1 : 0, 1 - Math.exp(-dt * 10)); twinK = g.twin ? min(1, twinK + dt * 3) : 0; restK = near(restK, g.wave && g.wave.rest ? 1 : 0, 1 - Math.exp(-dt * 2.2)); if (g.half) half = { x: g.half.x, y: g.half.y };
    bigV += ((grown(g) - bigK) * 210 - bigV * 17) * dt; bigK = max(0.42, bigK + bigV * dt); tinyK = near(tinyK, g.on.tiny > 0 ? 1 : 0, 1 - Math.exp(-dt * 7)); belly = near(belly, g.on.big > 0 ? clamp((g.bites || 0) / 18, 0, 1) : 0, 1 - Math.exp(-dt * (g.on.big > 0 ? 9 : 3)));
    if (eatS && (eatS.t += dt / 0.45) >= 1) eatS = null; if (touchS && (touchS.t += dt / 0.36) >= 1) touchS = null; if (burpS && (burpS.t += dt / 0.9) >= 1) burpS = null; if (g.moons) moonL = { ...g.moons }; if (g.hole) holeL = { ...g.hole }; if (g.crowdOf) crowdL = g.crowdOf;
    for (const q of trail) { q.y += slip; q.v += slip; } const m2 = g.twin || g.half; trail.push({ x: p.x, y: p.y, t: T, u: m2 ? m2.x : null, v: m2 ? m2.y : 0 }); while (trail.length && T - trail[0].t > 0.6) trail.shift();
    for (const q of P) { q.t += dt; if (q.t < 0) continue; q.x += q.vx * dt; q.y += q.vy * dt + (q.up ? 0 : slip); q.vy += q.gy * dt; if (q.fr) { const z = max(0, 1 - q.fr * dt); q.vx *= z; q.vy *= z; } q.a += q.sp * dt; } P = P.filter(q => q.t < q.l);
    for (const L of [waves, zaps, acts]) for (const q of L) { q.t += dt; q.y += slip; } waves = waves.filter(q => q.t < q.l); zaps = zaps.filter(q => q.t < q.l); acts = acts.filter(q => q.t < q.l); if (g.act > 0) burning(g, dt);
    // the eyes and the body follow a moment later
    let m = 200, b = null; for (const d of g.darts) { const D = hypot(d.x - p.x, d.y - p.y); if (D < m) { m = D; b = d; } } const sp = hypot(vx, vy), still = sp < 80, e = 1 - Math.exp(-dt * 15);
    const eat = g.prey && hungry(g) ? g.prey : null; /* it looks at what it is about to eat */ eyeX = near(eyeX, eat ? cos(eat.a) : clamp(b && still ? (b.x - p.x) / m * 0.9 : vx / 260, -1, 1), e); eyeY = near(eyeY, eat ? sin(eat.a) : clamp(b && still ? (b.y - p.y) / m * 0.9 : vy / 260, -1, 1), e); wake = near(wake, eat ? 0 : clamp((150 - m) / 80, 0, 1), e);
    let d = (eat ? eat.a : b && m < 190 ? atan2(b.y - p.y, b.x - p.x) : sp > 90 ? atan2(vy, vx) : UP) - aimA; d -= Math.round(d / TAU) * TAU; aimA += d * (1 - Math.exp(-dt * 7));
    const [K, Z] = SPRING[g.pal] || SPRING.dot, tx = clamp(-vx / 620, -1, 1), ty = clamp(-vy / 620, -1, 1); for (let q = dt; q > 0; q -= 0.012) { const h = min(q, 0.012); svX += ((tx - slX) * K - svX * Z) * h; svY += ((ty - slY) * K - svY * Z) * h; slX += svX * h; slY += svY * h; }
  }
  const hungry = g => g.on.big > 0 || g.on.scare > 0; // it opens its mouth
  /** One flying bit: a sprite with a speed. r: its size against the sprite. */
  const add = (s, x, y, o) => { if (P.length < 44) P.push({ s, x, y, vx: 0, vy: 0, gy: 0, fr: 0, a: 0, sp: 0, t: 0, l: 0.5, r: 1, ...o }); };
  /** A soft ring that runs out from a place, or from you (me), and is gone. */
  const wave = (x, y, R, l, c = WHITE, a = 1, t = 0, r0 = 0) => { if (waves.length < 4) waves.push({ x, y, R, l, c, a, t, r0 }); }, mine = (R, l, a = 0.8, t = 0, r0 = 12) => { if (waves.length < 4) waves.push({ me: 1, x: 0, y: 0, R, l, c: WHITE, a, t, r0 }); };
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
    moons: { puff: 0, body() { circ(0, -0.44, 0.5); circ(-0.43, 0.3, 0.5); circ(0.43, 0.3, 0.5); circ(0, 0.05, 0.5); }, w: 0, sign() { const a = 0.62, b = -0.5, q = 0.5, at = (d, r) => [0.06 + cos(d + b) * r, 0.02 + sin(d + b) * r]; X.moveTo(...at(a, q)); X.arc(0.06, 0.02, q, a + b, TAU - a + b); X.bezierCurveTo(...at(PI + 1.75, 0.27), ...at(PI - 1.75, 0.27), ...at(a, q)); X.closePath(); }, gleam: [0.36, 3.5, 4.4, 0, -0.44] },
    bombs: { puff: 0, body() { circ(-0.08, 0.14, 0.8); X.save(); X.translate(0.48, -0.46); X.rotate(0.8); X.roundRect(-0.24, -0.26, 0.48, 0.5, 0.12); X.restore(); }, w: 0, sign() { for (let i = 0; i < 12; i++) { const a = UP + i * PI / 6, q = i % 2 ? 0.24 : 0.52; X[i ? 'lineTo' : 'moveTo'](-0.08 + cos(a) * q, 0.14 + sin(a) * q); } X.closePath(); }, gleam: [0.62, 3.4, 4.0, -0.08, 0.14] },
    hole: { puff: 0, body() { circ(0, 0, 0.94); }, w: 0.15, sign() { for (let i = 0; i <= 44; i++) { const u = i / 44, a = -0.6 + u * 11.6, q = 0.04 + 0.56 * u; X[i ? 'lineTo' : 'moveTo'](cos(a) * q, sin(a) * q); } }, gleam: [0.78, 3.6, 4.05, 0, 0.01] },
    wind: { puff: 0, body() { X.moveTo(0.94, -0.72); X.bezierCurveTo(0.96, 0.1, 0.8, 0.9, -0.08, 0.9); X.bezierCurveTo(-0.7, 0.9, -0.98, 0.46, -0.92, 0.02); X.bezierCurveTo(-0.84, -0.6, -0.2, -0.78, 0.3, -0.62); X.bezierCurveTo(0.56, -0.54, 0.8, -0.6, 0.94, -0.72); X.closePath(); }, w: 0.13, sign() { X.moveTo(-0.56, -0.04); X.lineTo(0.16, -0.04); X.bezierCurveTo(0.5, -0.04, 0.44, -0.44, 0.18, -0.38); X.moveTo(-0.56, 0.24); X.lineTo(0.38, 0.24); X.bezierCurveTo(0.7, 0.24, 0.62, 0.62, 0.38, 0.54); X.moveTo(-0.4, 0.52); X.lineTo(0, 0.52); }, gleam: [0.72, 3.4, 3.8, -0.12, 0.1] },
    crowd: { puff: 0, body() { circ(0, -0.32, 0.56); circ(-0.5, 0.34, 0.46); circ(0.5, 0.34, 0.46); circ(0, 0.3, 0.5); }, w: 0, sign() { circ(0, -0.22, 0.27); circ(-0.42, 0.36, 0.2); circ(0.42, 0.36, 0.2); circ(0, 0.46, 0.14); }, gleam: [0.42, 3.5, 4.3, 0, -0.32] },
    tiny: { puff: 0.44, body() { poly(0, -0.7, 0.7, 0, 0, 0.7, -0.7, 0); }, w: 0.14, sign() { for (const s of [-1, 1]) { X.moveTo(s * 0.4, -s * 0.4); X.lineTo(s * 0.11, -s * 0.11); X.moveTo(s * 0.11, -s * 0.4); X.lineTo(s * 0.11, -s * 0.11); X.lineTo(s * 0.4, -s * 0.11); } }, gleam: [0.7, 3.32, 3.6, 0.02, 0.02] },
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
    for (const s of g.stars) { const k = spring(s.t * 4); if (k <= 0) continue; if (s.fly && s.v) stamp(comet(), s.x, s.y, atan2(g.p.y - s.y, g.p.x - s.x) + PI / 2, 0.8, min(1.4, s.v / 500)); coin(s.x, s.y, 11.5 * k, t * (restK > 0.5 ? 1.5 : 2.6) - s.y * 0.012); if (restK > 0.3 && !s.fly) { const u = mod(t * 0.55 + s.y * 0.0035, 1) / 0.16; if (u < 1) stamp(glint(), s.x + 4, s.y - 5, u * 0.8, 0.46 * sin(u * PI)); } } // in a rest they glitter one after the other
    if (g.les && g.les.spot) { const s = g.les.spot, k = spring(s.t * 3), r = (24 + 2 * sin(t * 4)) * k; X.fillStyle = X.strokeStyle = WHITE; X.globalAlpha = 0.25; disc(s.x, s.y, r); X.globalAlpha = 1; ring(s.x, s.y, r, 5); }
  }
  /** A pale tail that ends in nothing. It hangs down from 0, 0. */
  const comet = () => sprite('comet', 24, 140, () => { const q = X.createLinearGradient(0, 0, 0, 68); q.addColorStop(0, 'rgba(255,240,180,.75)'); q.addColorStop(1, 'rgba(255,240,180,0)'); X.fillStyle = q; X.beginPath(); X.arc(0, 0, 9, PI, 0); X.quadraticCurveTo(7, 40, 0, 68); X.quadraticCurveTo(-7, 40, -9, 0); X.fill(); }, 0.7);

  // ---------- nothing is painted for the first time in the middle of a run ----------
  let todo = [], ready = '';
  /** Paints one picture a frame ahead of time: what your character, the boosts and the coins will need. */
  function warm(g) { const [b] = g.up || [0], id = g.pal + b + '|' + V.W + '|' + V.D; if (id !== ready) { ready = id; todo = [() => halo(WHITE), bubble, bow, nick, lampS, beamS, frostS, comet, glint, bombS, moonS, moonTail, holeS, holeIn, gustS, puffS, shine, () => Thing.warm('gift', 22), ...[...BOOSTS, 'magnet', 'shield'].flatMap(k => [30, 12].map(r => () => thing(k, r))), ...Array.from({ length: TURNS }, (_, i) => () => coinS(i, 14)), ...({ fire: [1, 2].map(i => () => flame(i)), water: [() => crestS(120 + 34 * b)], stone: [() => cracks(165 + 24 * b), () => rock(0), () => rock(1)], gilt: [gildS], ice: [() => rime(130 + 16 * b)], slime: [gooS], wood: [0, 1].map(i => () => branch(115 + 14 * b, i)), happy: [laughS], angry: [() => rageS(), () => rageS(1)], steam: [cloudS], sad: [tearS], diamond: [() => raysS(150 + 20 * b)] }[g.pal] || []), ...[...'0123456789'].map(n => () => digit(n, WHITE)), gateS]; } if (todo.length) todo.pop()(); }

  // ---------- the ground ----------
  /** Lets the road run on, once a frame. */
  function run(g, t) { if (t === rollT) return; const dt = clamp(t - rollT, 0, 0.05); rollT = t; let v = 26 * dt; if (g && g.way !== undefined) { v = g === rollG ? max(0, g.way - rollW) : 0; rollG = g; rollW = g.way; } roll += v; slow += v * (1 - 0.5 * restK); go = dt > 0 && g && g.way !== undefined ? v / dt : 0; if (dt > 0) pace = near(pace, v / dt, 1 - Math.exp(-dt * 5)); }
  const streak = () => sprite('streak', 10, 120, () => { const q = X.createLinearGradient(0, -58, 0, 58); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.7, WHITE); q.addColorStop(1, 'rgba(255,255,255,.7)'); X.fillStyle = q; X.beginPath(); X.moveTo(0, -58); X.bezierCurveTo(4.6, 0, 4.6, 58, 0, 58); X.bezierCurveTo(-4.6, 58, -4.6, 0, 0, -58); X.fill(); });
  /** Streaks on the ground that come towards you, longer when it goes fast. */
  function streaks(cell, sp, n, a, seed) { const { W, H } = V, s = streak(), o = sp === 1 ? slow : roll * sp, k = (0.75 + min(3.2, pace / 230) * sp) * (1 + 0.9 * restK), a0 = X.globalAlpha; X.globalAlpha = a0 * a; for (let i = floor((o - H - 60) / cell); i <= (o + 130 * k) / cell; i++) for (let j = 0; j < n; j++) { const q = i * 3.7 + j * 19.3 + seed, l = 120 * k * (1 + 0.8 * tinyK) * (0.35 + 0.65 * hash(q + 9)), w = 9 * (0.7 + 0.6 * hash(q + 5)) * (1 + 1.6 * tinyK); X.drawImage(s.c, (j + hash(q)) / n * W - w / 2, o - i * cell - l + cell * 0.7 * hash(q + 2), w, l); } X.globalAlpha = a0; }
  /** Large soft shapes far below, one path: they give the flat colour its depth. */
  function deep(c) { const { W, H } = V, C = 430, o = roll * 0.45; X.fillStyle = c; X.beginPath(); for (let i = floor((o - H - 400) / C); i <= (o + 400) / C; i++) { const h = hash(i * 1.9 + 4), r = min(W, 520) * (0.34 + 0.2 * h) * (1 + 0.2 * tinyK), x = i % 2 ? W * (0.02 + 0.2 * h) : W * (0.98 - 0.2 * h), y = o - i * C, q = hash(i + 7) * 0.8 - 0.4; X.moveTo(x + cos(q) * r, y + sin(q) * r); X.ellipse(x, y, r, r * 1.3, q, 0, TAU); } X.fill(); }
  const TONE = {}, tone = (c, k) => TONE[c + k] || (TONE[c + k] = mix(c, WHITE, k));
  /* key: a boost, or null for the plain road in the colour c. The same slow road lies behind the menus. */
  function back(key, c, t, g) {
    run(g, t); const L = key !== 'base' && LOOK[key], col = L ? L.bg : (floorC = c || COLS[0]), { W, H } = V; X.fillStyle = col; X.fillRect(-20, -20, W + 40, H + 40); deep(tone(col, PALE[key] ? 0.2 : 0.06 + Math.round(restK * 5) / 100));
    streaks(118, 1, 2, (PALE[key] ? 0.55 : 0.2) * (1 - 0.35 * restK), 0); if (key === 'rush' && !calm) streaks(150, 1.7, 3, 0.38, 40);
    if (key === 'scare' && g && g.p) lamp(g.p.x, g.p.y, t); if (key === 'freeze') frost(t); if (key === 'wind' && !calm) breeze(t);
  }
  const airS = () => sprite('air', 250, 60, () => { const q = X.createLinearGradient(-120, 0, 110, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.6, 'rgba(255,255,255,.9)'); q.addColorStop(1, WHITE); X.strokeStyle = q; X.lineWidth = 5; X.beginPath(); X.moveTo(-118, 12); X.bezierCurveTo(-50, -10, 0, 26, 72, 12); X.bezierCurveTo(108, 4, 104, -24, 82, -20); X.bezierCurveTo(70, -17, 72, -6, 82, -6); X.stroke(); }, 0.7);
  /** Wind: a few long lines of air drift across the ground. */
  function breeze(t) { const { W, H } = V, s = airS(), a0 = X.globalAlpha; for (let i = 0; i < 5; i++) { const v = 90 + 50 * hash(i + 2), x = mod(hash(i + 7) * 900 + t * v, W + 300) - 150, y = mod(hash(i + 20) * H + slow, H + 80) - 40; X.globalAlpha = a0 * 0.26; stamp(s, x, y + 6 * sin(t * 1.3 + i), 0.05 * sin(t + i), 0.7 + 0.5 * hash(i)); } X.globalAlpha = a0; }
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
  function fx(e, g) { const p = g.p; Foe.fx(e, g); switch (e.k) {
    case 'near': bump = max(bump, 0.4); add(null, p.x, p.y, { nick: 1, a: e.a, l: 0.3 }); fly(e.x, e.y); break;
    case 'crash': joyT = 0; wave(e.x, e.y, 58, 0.26, WHITE, 0.6); num(30 * min(8, (e.n || 1) + 1), e.x, e.y - 16); fly(e.x, e.y); if (e.n > 1) fly(e.x, e.y, 0.07); break;
    case 'coin': { const n = min(e.n || 1, 8); bump = max(bump, 0.3); P = P.filter(q => !q.coin); add(null, 0, 0, { coin: 1, n, l: 0.3, r: 8.5 + n * 0.35 }); if (e.n && e.n % 8 === 0 && !(g.on.rush > 0)) { joyT = 0; burst(5, bead('#ffe27a'), e.x, e.y, 170, { l: 0.36, r: 0.36 }); } break; }
    case 'good': bump = 1; wave(e.x, e.y, 66, 0.4); break;
    case 'learned': wave(e.x, e.y, V.W * 0.6, 0.6); break;
    case 'oops': wave(e.x, e.y, 90, 0.45); burst(8, bead(WHITE), e.x, e.y, 260, { l: 0.5, r: 0.5 }); break;
    case 'through': bump = max(bump, 0.6); break;
    case 'orb': take(e.orb, e.x, e.y); for (const o of seen) if (hypot(o.x - e.x, o.y - e.y) > 50) add(null, o.x, o.y, { thing: o.k, l: 0.25 }); seen = []; boostT = 0; if (e.orb === 'big') bigV = 6; break;
    case 'orbEnd': lastCrack = null; leave(e.orb, p); break;
    case 'mine': acts.push({ k: 'mine', x: e.x, y: e.y, R: e.R, t: 0, l: 0.42, a: random() * TAU }); burst(5, bead('#ffd27a', '#ff7a3a'), e.x, e.y, 260, { l: 0.36, r: 0.5 }); break;
    case 'gust': acts.push({ k: 'gust', x: e.x, y: e.y, a: e.a, t: 0, l: 0.36, s: random() < 0.5 ? -1 : 1 }); break;
    case 'full_belly': eatS = null; if (e.n > 0) burpS = { t: 0, n: e.n }; break;
    case 'goalStep': goalT = 0; break; case 'goalDone': giftT = 0; break;
    case 'gift': got('gift', e); break; case 'find': got(e.id, e); break;
    case 'kingHit': wave(e.x, e.y, 62, 0.28, WHITE, 0.5); break;
    case 'kingDown': acts.push({ k: 'king', x: e.x, y: e.y, t: 0, l: 1.7 }); joyT = -0.5; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2; must(null, e.x, e.y, { hopc: 1, vx: cos(a) * 120, vy: sin(a) * 90, l: 0.7, a: i }); } break;
    case 'got': take(e.tool, e.x, e.y); if (e.tool === 'shield') shieldT = -0.18; break;
    case 'saved': bump = 1; shieldT = 9; add(bubble(), e.x, e.y, { l: 0.22, blow: 0.7, up: 1 }); burst(8, bead('#8ff0c0'), e.x, e.y, 330, { l: 0.45, r: 0.5, up: 1 }); mine(110, 0.36, 0.6); break;
    case 'full': ringT = 0; ringB = 1; mine(26, 0.3, 0.7, 0, 74); break;
    case 'power': power(e, g); break;
    case 'powerEnd': ending(e, g); break;
    case 'levelUp': bump = 1; joyT = -0.6; acts.push({ k: 'level', x: p.x, y: p.y, t: 0, l: 1.5 }); num(500 * e.n, p.x, p.y - 48, 22); for (let i = 0; i < 7; i++) add(bead('#fff6d8', WHITE), p.x + (i - 3) * V.W * 0.13 + 20 * (random() - 0.5), p.y + 40 - 90 * random(), { vy: -46 - 40 * random(), vx: (random() - 0.5) * 14, up: 1, soft: 1, l: 1.7 + 0.7 * random(), t: -0.1 * i, r: 0.28 + 0.24 * random() }); break;
    case 'level': acts.push({ k: 'gate', x: 0, y: -30, t: 0, l: 1.1 }); break;
    case 'laugh': { const n = laughs = T - laughAt > 0.8 ? 0 : laughs + 1; laughAt = T; acts.push({ k: 'laugh', R: e.R, t: 0, l: 0.5 }); num('Ha', p.x + (n % 2 ? 38 : -38), p.y - 26 - 6 * (n % 3), 19 + 3 * min(n, 3)); bump = 1; break; }
    case 'bounce': bump = max(bump, 0.8); ringB = 1; add(null, p.x, p.y, { nick: 1, a: e.a, l: 0.22, far: (g.reach || 24) / 34 }); break;
    case 'shot': burst(4, bead(ELEM[g.pal] || WHITE), e.x, e.y, 200, { l: 0.3, r: 0.4 }); break;
    case 'dash': for (let i = 0; i < 7; i++) trail.push({ x: lerp(e.x0, e.x, i / 6), y: lerp(e.y0, e.y, i / 6), t: T + (i - 6) * 0.012, u: null, v: 0 }); mine(22, 0.32, 0.9, 0, 86); break;
    case 'best': for (let i = 0; i < 12; i++) { const a = UP + (i / 11 - 0.5) * 2.2, v = 330 + 120 * random(); add(bead(['#ffd84a', WHITE, '#ffb0c8'][i % 3]), p.x, p.y - 10, { vx: cos(a) * v, vy: sin(a) * v, gy: 520, fr: 1.4, l: 0.9, r: 0.6 }); } break;
    case 'zap': if (zaps.length < 8) { const D = hypot(e.x0 - p.x, e.y0 - p.y) < 6 ? min(0.4, 17 / (hypot(e.x - e.x0, e.y - e.y0) || 1)) : 0; zaps.push({ x0: lerp(e.x0, e.x, D), y0: lerp(e.y0, e.y, D), x: e.x, y: e.y, s: random() * 99, t: 0, l: 0.2 }); } add(glint(), e.x, e.y, { l: 0.18, r: 0.7, pulse: 1 }); break;
    case 'revive': bump = 1; joyT = -0.4; acts.push({ k: 'level', x: e.x, y: e.y, t: 0, l: 1.5 }); must(null, e.x, e.y, { found: 'heart', x0: e.x, y0: e.y, l: 1.05, up: 1 }); for (let i = 0; i < 6; i++) add(bead('#ffd3dc', '#ff8fa3'), e.x + (i - 2.5) * 26, e.y + 30 - 40 * random(), { vy: -50 - 40 * random(), up: 1, soft: 1, l: 1.2 + 0.4 * random(), t: -0.06 * i, r: 0.34 }); break;
    case 'pop': { const D = hypot(e.x - p.x, e.y - p.y), a = e.a === undefined ? atan2(e.y - p.y, e.x - p.x) : e.a; if (['rush', 'decoy', 'crowd'].includes(e.how)) joyT = 0; if ((e.how === 'big' || e.how === 'scare') && D < 48 + body()) eatS = { t: 0, a, n: e.n || 1, r: e.r || 8 }; else if ((e.how === 'rush' || e.how === 'pal') && D < 44 + body()) touchS = { t: 0, a }; pop(e); break; }
    case 'over': wave(e.x, e.y, V.W * 0.7, 0.5); burst(12, bead(WHITE), e.x, e.y, 420, { l: 0.7, r: 0.8 }); break;
  } }
  const must = (s, x, y, o) => { if (P.length > 43) P.shift(); add(s, x, y, o); };
  /** You found something: it hops up over your head, you see it large for a moment, then it flies to the top. */
  const got = (id, e) => { bump = 1; joyT = -0.7; must(null, e.x, e.y, { found: id, x0: e.x, y0: e.y, l: id === 'gift' ? 1.05 : 1.5, up: 1 }); burst(5, bead(Thing.tint(id)), e.x, e.y, 150, { l: 0.4, r: 0.4, up: 1 }); };
  /** What a boost leaves behind when it ends. */
  function leave(k, p) { if (k === 'moons' && moonL) for (let i = 0; i < moonL.n; i++) { const a = moonL.a + i * TAU / moonL.n; add(moonS(), p.x + cos(a) * moonL.R, p.y + sin(a) * moonL.R, { vx: -sin(a) * 260, vy: cos(a) * 260, sp: 5, l: 0.5, r: 1, soft: 1 }); }
    if (k === 'hole' && holeL) acts.push({ ...holeL, k: 'shut', t: 0, l: 0.3 });
    if (k === 'crowd' && crowdL) for (const c of crowdL) add(bead(WHITE), 0, 0, { suck: 2, x0: c.x, y0: c.y, t: -0.03 * (c.i || 0), l: 0.28, r: 0.8 }); moonL = holeL = crowdL = null; }
  /** A thing you grab: it is drawn into you, and its drops follow. */
  function take(k, x, y) { bump = 1; const c = (SKIN[k] || SKIN.rush)[0]; add(null, x, y, { thing: k, l: 0.2, suck: 1, x0: x, y0: y }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = 58 + 14 * (i % 2); add(bead(mix(c, WHITE, 0.35)), 0, 0, { suck: 2, x0: x + cos(a) * q, y0: y + sin(a) * q, t: -0.04 * (i % 3), l: 0.26, r: 0.62 }); } mine(92, 0.36, 0.6, -0.18); }
  /** A small light that flies into your ring. */
  const fly = (x, y, late = 0) => add(bead('#fff2b8', '#ffd84a'), x, y, { fly: 1, x0: x, y0: y, t: -late, l: 0.38, r: 0.5, s0: random() < 0.5 ? -1 : 1 });
  const ELEM = { dot: WHITE, fire: '#ffb02e', water: '#6fd0ff', stone: '#c9cfe0', gilt: '#ffd23d', ice: '#d8f3ff', slime: '#a8f060', wood: '#e2a866', happy: '#ffe14a', iron: '#dbe4f4', angry: '#ffb09a', steam: '#f3f6ff', sad: '#a9b4ff', scared: '#e6d2ff', mercury: '#eef3fb', diamond: '#c9f1ff' };
  /** How many points something gave: it floats up a little and is gone. Never more than three at once. */
  const num = (n, x, y, big) => { const o = P.filter(q => q.num); if (o.length > 2) P.splice(P.indexOf(o[0]), 1); add(null, clamp(x, 40, V.W - 40), max(y, V.top + 100), { num: typeof n === 'string' ? n : '+' + points(n), big, up: 1, l: typeof n === 'string' ? 0.42 : big ? 1.3 : 0.7 }); };
  /** One enemy is gone. How it breaks is in foes.js; here is only what it does to you and to the ground. */
  function pop(e) { const { x, y } = e; switch (e.how) {
    case 'rush': wave(x, y, 48, 0.26, WHITE, 0.8); break;
    case 'freeze': if (lastCrack && T - lastCrack.t < 0.4 && hypot(lastCrack.x - x, lastCrack.y - y) < 150 && zaps.length < 8) zaps.push({ x0: lastCrack.x, y0: lastCrack.y, x, y, s: random() * 99, t: 0, l: 0.4, ice: 1 }); lastCrack = { x, y, t: T }; break; // the crack runs from one to the next
    case 'big': bigV += 1.6; break;
  } }

  // ---------- the powers of the five ----------
  function power(e) { const { x, y, R, form: f = 0, pal: k } = e; bump = 1; ringB = 1; acts.push({ k, x, y, R, f, t: 0, l: k === 'stone' ? 1.5 : k === 'angry' ? 0.44 : 0.7, a: random() * TAU });
    if (k === 'dot') for (let i = 0; i <= min(f, 2); i++) burst(i ? 4 : 7, bead([WHITE, '#ff9ec4', '#ffe27a'][i]), x, y, R * (3.6 - i * 0.6), { l: 0.45, r: 0.7, fr: 3.4, up: 1 });
    else if (k === 'fire') { wave(x, y, 110, 0.4, '#ffe9b0'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; add(flame(1 + i % 2), x + cos(a) * 34, y + sin(a) * 34, { a: a + PI / 2, vx: cos(a) * 290, vy: sin(a) * 290, fr: 4, l: 0.36, r: 0.36, low: 1 }); } }
    else if (k === 'water') { wave(x, y, 90, 0.4, '#d8f4ff'); burst(6, bead('#8fdcff'), x, y, 260, { l: 0.55, r: 0.6, gy: 380 }); }
    else if (k === 'stone') { wave(x, y, R * 1.05, 0.38, WHITE, 0.55); for (let i = 0; i < 7; i++) { const a = i / 8 * TAU + random() * 0.5, q = R * (0.3 + 0.5 * random()); add(rock(i % 2), x + cos(a) * q, y + sin(a) * q, { hop: 34 + 30 * random(), sp: (random() - 0.5) * 6, a: random() * 6, t: -q / 1500, l: 0.55, r: 0.5 + 0.5 * random() }); } }
    else if (k === 'ice') burst(6, glint(), x, y, R * 2.4, { l: 0.4, r: 0.28, fr: 4 });
    else if (k === 'slime') burst(7, bead('#a8f060', '#4fb52e'), x, y, 250, { l: 0.45, r: 0.6, gy: 300 });
    else if (k === 'wood') burst(6, leaf(), x, y, R * 1.7, { l: 0.55, r: 0.8, sp: 5 });
    else if (k === 'angry') burst(8, bead('#ffb03a', '#ff4a2a'), x, y, R * 3.4, { l: 0.4, r: 0.55, fr: 3.6, up: 1 });
    else if (k === 'steam') burst(7, cloudS(), x, y, 170, { l: 0.7, r: 0.3, fr: 3, soft: 1, low: 1 });
    else if (k === 'mercury') burst(5, bead('#eef3fb', '#8f9bb4'), x, y, 210, { l: 0.4, r: 0.5 });
    else if (k === 'diamond') burst(6, glint(), x, y, 260, { l: 0.4, r: 0.34, fr: 3 });
    else if (k === 'gilt') { wave(x, y, R * 1.05, 0.4, '#ffe58a'); burst(6, bead('#ffd84a'), x, y, R * 2, { l: 0.5, r: 0.5 }); } }
  /** A power is over: one small last word in its own material. */
  function ending(e, g) { const k = e.pal, { x, y } = e, R = g.reach || 90;
    if (k === 'mercury' && half) { for (let i = 0; i < 5; i++) add(bead('#eef3fb', '#8f9bb4'), 0, 0, { suck: 2, x0: half.x + (i - 2) * 7, y0: half.y + (i % 2) * 8, t: -0.03 * i, l: 0.28, r: 0.9 - 0.12 * i }); half = null; }
    else if (k === 'steam') burst(6, cloudS(), x, y, R * 2.2, { l: 0.5, r: 0.28, fr: 3.4, soft: 1, low: 1 });
    else if (k === 'wood') { const o = acts.find(a => a.k === 'grove'); if (o) for (let i = 0; i < 7; i++) add(leaf(), o.x + cos(i * 0.9) * R, o.y + sin(i * 0.9) * R, { a: i, sp: 3, vx: (random() - 0.5) * 60, vy: -30 - 40 * random(), gy: 90, l: 0.8, r: 0.8, soft: 1 }); }
    else if (k === 'slime') burst(6, bead('#a8f060', '#4fb52e'), x, y, 260, { l: 0.4, r: 0.5, gy: 300 });
    else if (k === 'ice') wave(x, y, R * 1.08, 0.24, '#e6f8ff', 0.5, 0, R * 0.9); }
  /** The few bits that fly off you while your power works. */
  function burning(g, dt) { if ((spark -= dt) > 0) return; const k = g.pal, p = g.p;
    if (k === 'fire') { spark = 0.09; add(bead('#ffcf4a', '#ff7a24'), p.x + (random() - 0.5) * 30, p.y + 20, { vx: (random() - 0.5) * 90, vy: 60 + 90 * random(), l: 0.5, r: 0.4 }); }
    else if (k === 'gilt') { spark = 0.14; const a = random() * TAU, q = g.reach * (0.3 + 0.6 * random()); add(glint(), p.x + cos(a) * q, p.y + sin(a) * q, { l: 0.45, r: 0.36, pulse: 1 }); }
    else if (k === 'water') { spark = 0.1; for (const c of g.crests || []) add(bead('#d8f4ff', '#8fdcff'), c.x + (random() * 1.8 - 0.9) * c.w, c.y, { vx: (random() - 0.5) * 80, vy: -300 - 160 * random(), gy: 900, l: 0.5, r: 0.45 }); }
    else if (k === 'steam') { spark = 0.07; add(cloudS(), p.x + (random() - 0.5) * 22, p.y + 8, { vx: (random() - 0.5) * 40, vy: 30, l: 0.75, r: 0.17 + 0.1 * random(), soft: 1, low: 1 }); }
    else if (k === 'ice') { spark = 0.16; const a = random() * TAU, q = g.reach * (0.4 + 0.55 * random()); add(glint(), p.x + cos(a) * q, p.y + sin(a) * q, { l: 0.5, r: 0.26, pulse: 1 }); } else spark = 0.2; }
  /** Powers lie on the ground, under all danger. */
  function shows(g, t) { const p = g.p, a0 = X.globalAlpha;
    for (const a of acts) {
      if (a.k === 'dot') { for (let i = 0; i < 2; i++) { const k = (a.t - i * 0.07) / 0.46; if (k <= 0 || k >= 1) continue; X.globalAlpha = a0 * min(1, (1 - k) * 1.8) * (i ? 0.75 : 1); stamp(halo(WHITE), a.x, a.y, 0, a.R * (1.06 - i * 0.12) * ease(k) / 98); } X.globalAlpha = a0; }
      if (a.k === 'stone') { X.globalAlpha = a0 * clamp((a.l - a.t) / 0.6, 0, 1); stamp(cracks(a.R), a.x, a.y, a.a, ease(a.t / 0.14)); X.globalAlpha = a0; }
    }
    for (const a of acts) {
      if (a.k === 'level') { const k = clamp(a.t / 1.4, 0, 1); { X.globalAlpha = a0 * 0.55 * (1 - k) * min(1, k * 8); stamp(halo(WHITE), a.x, a.y, 0, lerp(20, hypot(V.W, V.H) * 0.95, 1 - Math.pow(1 - k, 2)) / 98); } X.globalAlpha = a0; }
      if (a.k === 'gate') { const k = a.t / a.l; X.globalAlpha = a0 * 0.55 * min(1, k * 5) * min(1, (1 - k) * 3); stamp(gateS(), V.W / 2, lerp(-20, V.H + 30, k), 0, V.W / 400, 1); X.globalAlpha = a0; }
      if (a.k === 'laugh') { const k = a.t / a.l; X.globalAlpha = a0 * min(1, (1 - k) * 1.6); stamp(laughS(), g.p.x, g.p.y, 0, lerp(18, a.R, ease(k)) / 100); X.globalAlpha = a0; }
      if (a.k === 'angry') { const k = a.t / a.l, e = ease(a.t / 0.16); const u = clamp((k - 0.3) / 0.25, 0, 1), z = a.R / 100 * e * (1 + 0.06 * k); if (u < 1) { X.globalAlpha = a0 * 0.95 * (1 - u); stamp(rageS(), a.x, a.y, a.a + 0.12 * k, z); } X.globalAlpha = a0 * u * clamp((1 - k) * 2.2, 0, 1); if (u > 0) stamp(rageS(1), a.x, a.y, a.a + 0.12 * k, z); X.globalAlpha = a0; }
    }
    field(g, t);
    if (g.act > 0) mine_(g, t); if (g.grove) grove(g.grove, t); if (g.ghost) ghost(g, t);
    if (g.act > 0 && g.pal === 'gilt') { const k = spring(clamp((g.actFull - g.act) * 3.4, 0, 1)) * clamp(g.act * 6, 0, 1); stamp(gildS(), p.x, p.y, t * 0.7, g.reach / 160 * k * (1 + 0.012 * sin(t * 6))); }
    if (g.flames && g.flames.length) burn(g, t);
    for (const c of g.crests || []) { const w = Math.round(c.w), k = min(1, c.t * 7); stamp(crestS(w), c.x, c.y + 78, 0, 0.55 + 0.45 * k, (0.5 + 0.5 * k) * (1 + 0.03 * sin(t * 14))); } }
  /** What the newer boosts put on the ground. */
  function field(g, t) { const p = g.p, a0 = X.globalAlpha;
    if (g.hole) well(g.hole, t, spring(clamp(g.hole.t * 2.4, 0, 1)) * (g.on.hole < 0.5 ? 1 + 0.03 * sin(t * 50) : 1));
    for (const a of acts) {
      if (a.k === 'shut') well(a, t, 1 - ease(a.t / a.l));
      if (a.k === 'mine') { const k = a.t / a.l, e = ease(k * 2.6); X.globalAlpha = a0 * clamp((1 - k) * 2, 0, 1); stamp(puffS(), a.x, a.y, a.a + k * 0.3, a.R / 100 * (0.4 + 0.62 * e)); X.globalAlpha = a0; }
      if (a.k === 'gust') { const k = a.t / a.l, e = ease(k); X.globalAlpha = a0 * 0.85 * min(1, k * 7) * (1 - k); stamp(gustS(), a.x + cos(a.a) * (34 + 92 * e), a.y + sin(a.a) * (34 + 92 * e), a.a, 0.62 + 0.4 * e, (0.62 + 0.4 * e) * a.s); X.globalAlpha = a0; }
      if (a.k === 'king') { const k = a.t / a.l; X.globalAlpha = a0 * 0.75 * (1 - k) * min(1, k * 9); stamp(halo('#fff0c0'), a.x, a.y, 0, lerp(26, 330, 1 - Math.pow(1 - k, 2.2)) / 98); X.globalAlpha = a0; }
    }
    for (const m of g.mines || []) { const k = spring(clamp(m.t * 4, 0, 1)), l = (m.T || 2.8) - m.t, hot = l < 0.5 ? 0.12 * abs(sin(l * 26)) : 0.03 * sin(t * 6 + m.x); stamp(bombS(), m.x, m.y, 0.08 * sin(t * 3 + m.x), k * (1 + hot)); stamp(glint(), m.x + 12 * k, m.y - 16 * k, t * 5 + m.x, 0.26 + 0.1 * sin(t * 23 + m.x)); }
    if (tinyK > 0.03) { X.globalAlpha = a0 * 0.55 * tinyK; stamp(shine(), p.x, p.y, 0, 1 + 0.03 * sin(t * 2.4)); X.globalAlpha = a0; } // so that you never lose yourself
    for (const o of g.presents || []) Thing.draw('gift', o.x, o.y, 23 * spring(clamp(o.t * 2.4, 0, 1)), t + o.x);
    for (const o of g.finds || []) hidden(o, t, p); }
  const SEEN = new WeakMap();
  /** A treasure lies in the ground. From afar it only glints; near you it comes out. */
  function hidden(o, t, p) { let q = SEEN.get(o); if (!q) { SEEN.set(o, q = { k: 0, v: 0, up: 0 }); todo.push(() => Thing.warm(o.id, 21), () => Thing.warm(o.id, 40)); } if (hypot(o.x - p.x, o.y - p.y) < 135) q.up = 1; if (DT > 0) { q.v += ((q.up - q.k) * 190 - q.v * 14) * DT; q.k += q.v * DT; }
    const a0 = X.globalAlpha; if (q.k < 0.9) { const u = mod(t * 0.75 + o.x * 0.01, 1) / 0.42; X.globalAlpha = a0 * 0.17 * (1 - max(0, q.k)); X.fillStyle = WHITE; X.beginPath(); X.ellipse(o.x, o.y + 3, 11, 5, 0, 0, TAU); X.fill(); X.globalAlpha = a0; if (u < 1) stamp(glint(), o.x + 3, o.y - 4, u * 0.9, 0.62 * sin(u * PI)); }
    if (q.k > 0.03) { Thing.draw(o.id, o.x, o.y - 5 * q.k, 21 * q.k, t); const u = mod(t * 0.6, 1), a = floor(t * 0.6) * 2.4 + o.x; if (u < 0.5 && q.k > 0.8) stamp(glint(), o.x + cos(a) * 21, o.y - 5 + sin(a) * 19, u * 2, 0.34 * sin(u * TAU)); } }
  /** Hole: a deep swirl in the ground. Arms of light turn slowly into it. */
  function well(h, t, k) { if (k < 0.02) return; const z = (h.r || 34) / 34 * k; stamp(holeS(), h.x, h.y, -t * 2.1, z); stamp(holeIn(), h.x, h.y, -t * 3.4, z * (1 + 0.03 * sin(t * 5))); }
  const holeS = () => sprite('hole', 250, 250, () => { let q = X.createRadialGradient(0, 0, 20, 0, 0, 120); q.addColorStop(0, 'rgba(52,34,140,.75)'); q.addColorStop(0.5, 'rgba(70,50,170,.34)'); q.addColorStop(1, 'rgba(80,60,190,0)'); X.fillStyle = q; disc(0, 0, 120); for (let j = 0; j < 3; j++) { X.fillStyle = j % 2 ? 'rgba(226,216,255,.42)' : 'rgba(255,255,255,.5)'; X.beginPath(); const A = [], B = []; for (let i = 0; i <= 30; i++) { const u = i / 30, a = j * TAU / 3 + u * 3.5, d = 112 - 76 * u, w = 7 * sin(u * PI) * (0.5 + u * 0.6); A.push([cos(a) * (d + w), sin(a) * (d + w)]); B.push([cos(a) * (d - w), sin(a) * (d - w)]); } for (const [x, y] of [...A, ...B.reverse()]) X.lineTo(x, y); X.closePath(); X.fill(); } }, 0.8);
  const holeIn = () => sprite('holeIn', 100, 100, () => { const q = X.createRadialGradient(0, 0, 4, 0, 0, 40); q.addColorStop(0, '#170c4a'); q.addColorStop(0.72, '#2b1a7c'); q.addColorStop(1, '#4b36b4'); X.fillStyle = q; disc(0, 0, 40); X.lineCap = 'round'; X.strokeStyle = 'rgba(214,200,255,.9)'; ring(0, 0, 40, 3.4, 0.4, 2.7); X.strokeStyle = 'rgba(170,150,255,.55)'; ring(0, 0, 27, 3, 3.2, 5.2); ring(0, 0, 15, 2.6, 0.2, 1.9); });
  const moonS = () => sprite('moonlet', 32, 32, () => { X.scale(11.5, 11.5); jelly(() => circ(0, 0, 1), 0, '#fff0c4', '#a98be6', null, 0.3); X.fillStyle = 'rgba(176,140,214,.6)'; for (const [x, y, r] of [[0.3, 0.1, 0.24], [-0.2, 0.46, 0.17], [0.12, -0.5, 0.13]]) disc(x, y, r); X.strokeStyle = WHITE; X.lineCap = 'round'; X.lineWidth = 0.17; X.beginPath(); X.arc(0, 0, 0.7, 3.3, 4.1); X.stroke(); });
  const moonTail = () => sprite('moontail', 150, 150, () => { for (let i = 0; i < 24; i++) { const u = i / 24, a = -u * 1.35; X.strokeStyle = `rgba(255,244,214,${0.5 * (1 - u) * (1 - u)})`; X.lineCap = 'butt'; ring(0, 0, 56, 15 * (1 - u), a - 0.066, a); } }, 0.8);
  /** Three moons on their way round you, each with a short tail. */
  function moons(g) { const m = g.moons, p = g.p; for (let i = 0; i < m.n; i++) stamp(moonTail(), p.x, p.y, m.a + i * TAU / m.n, m.R / 56); for (let i = 0; i < m.n; i++) { const a = m.a + i * TAU / m.n; stamp(moonS(), p.x + cos(a) * m.R, p.y + sin(a) * m.R, 0, min(1, 0.4 + m.R / 80)); } }
  const bombS = () => sprite('bombS', 44, 48, () => { X.translate(-1, 3); X.scale(13, 13); X.strokeStyle = '#ffe2b0'; X.lineWidth = 0.2; X.lineCap = 'round'; X.beginPath(); X.moveTo(0.5, -0.8); X.quadraticCurveTo(0.6, -1.25, 0.95, -1.35); X.stroke(); jelly(THING.bombs.body, 0, '#ff6a4d', '#a8184a', [0.56, 3.4, 4.1, -0.08, 0.14], 0.34); });
  /** A round warm puff: a bomb of yours. */
  const puffS = () => sprite('puff', 230, 230, () => { X.scale(100, 100); const g = X.createRadialGradient(0, 0, 0, 0, 0, 1.04); g.addColorStop(0, '#fffbe6'); g.addColorStop(0.45, '#ffe08a'); g.addColorStop(0.8, '#ffa04a'); g.addColorStop(1, '#ff6a4d'); X.fillStyle = g; X.beginPath(); puffs(9, 0.72, 0.3, 0.2); X.fill(); }, 0.8);
  /** One breath of wind, going to the right. */
  const gustS = () => sprite('gust', 190, 150, () => { X.lineCap = 'round'; for (const [y, x0, x1, w, c] of [[-34, -60, 30, 7, -1], [0, -84, 58, 9, 1], [32, -52, 22, 6, 1]]) { const q = X.createLinearGradient(x0, 0, x1 + 22, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.6, WHITE); q.addColorStop(1, WHITE); X.strokeStyle = q; X.lineWidth = w; X.beginPath(); X.moveTo(x0, y * 0.5); X.bezierCurveTo(x0 + 40, y * 0.8, x1 - 30, y, x1, y); X.bezierCurveTo(x1 + 26, y, x1 + 24, y + c * 25, x1 + 4, y + c * 21); X.bezierCurveTo(x1 - 5, y + c * 18, x1 - 2, y + c * 9, x1 + 6, y + c * 10); X.stroke(); } }, 0.8);
  const shine = () => sprite('shine', 130, 130, () => { const q = X.createRadialGradient(0, 0, 6, 0, 0, 62); q.addColorStop(0, 'rgba(255,255,230,.8)'); q.addColorStop(0.5, 'rgba(255,255,230,.32)'); q.addColorStop(1, 'rgba(255,255,230,0)'); X.fillStyle = q; disc(0, 0, 62); }, 0.5);
  /** What a power that goes with you puts on the ground: ice, slime, clouds, rain, rays, silver. k: 0..1, it grows quickly and leaves quickly. */
  function mine_(g, t) { const p = g.p, k = g.pal, a0 = X.globalAlpha, age = g.actFull - g.act, on = ease(age * 4), off = clamp(g.act * 5, 0, 1), R = g.reach;
    if (k === 'ice') { X.globalAlpha = a0 * (0.55 + 0.45 * off); const z = on * (1 + (g.act < 0.4 ? 0.012 * sin(t * 70) : 0)); stamp(rime(130 + 16 * g.up[0]), p.x, p.y, 0, z); }
    else if (k === 'slime') { const z = R / 100 * spring(clamp(age * 3, 0, 1)) * (0.4 + 0.6 * off), w = 0.035 * sin(t * 9) - slX * 0.05, v = 0.035 * sin(t * 7 + 1); X.globalAlpha = a0 * 0.95 * min(1, off * 1.5); stamp(gooS(), p.x, p.y, t * 0.25, z * (1 + w), z * (1 - w + v)); X.globalAlpha = a0; X.strokeStyle = '#8fe04a'; X.lineCap = 'round'; X.lineWidth = 7; X.beginPath(); let n = 0; for (const d of g.darts) if (d.stuck && !d.gone) { X.moveTo(p.x, p.y); X.lineTo(d.x, d.y); n++; } if (n) X.stroke(); }
    else if (k === 'steam') { const z = R / 100 * on * (0.5 + 0.5 * off); for (let i = 0; i < 4; i++) { const a = t * 1.1 + i * 1.571; X.globalAlpha = a0 * 0.75 * off; stamp(cloudS(), p.x + cos(a) * R * 0.2 + slX * 8, p.y + sin(a * 1.3) * R * 0.16 + slY * 8, 0, z * (0.52 + 0.08 * sin(a * 2 + i))); } }
    else if (k === 'sad') { const far = hypot(V.W, V.H), r = far * min(1, age * 1.7); X.fillStyle = '#3730a6'; X.globalAlpha = a0 * 0.62 * min(1, g.act * 2.5); if (r >= far) X.fillRect(-20, -20, V.W + 40, V.H + 40); else disc(p.x, p.y, r); X.globalAlpha = a0 * 0.5 * min(1, age * 2, g.act * 2.5); for (let i = 0; i < 15; i++) { const h = hash(i * 5 + 1), z = 0.6 + 0.7 * hash(i + 3); stamp(tearS(), (i + 0.2 + 0.6 * h) / 15 * V.W, mod(hash(i + 20) * V.H + t * 90 * z, V.H + 80) - 40, 0, z); } }
    else if (k === 'diamond') { X.globalAlpha = a0 * off * (0.9 + 0.1 * sin(t * 9)); stamp(raysS(150 + 20 * g.up[0]), p.x, p.y, g.ray, on); }
    else if (k === 'mercury' && g.half) { const h = g.half, dx = h.x - p.x, dy = h.y - p.y, D = hypot(dx, dy); if (D > 4 && D < 150) { const u = 1 - D / 150, w = 13 * u, nx = -dy / D, ny = dx / D, mx = (p.x + h.x) / 2, my = (p.y + h.y) / 2; X.fillStyle = ELEM.mercury; X.beginPath(); X.moveTo(p.x + nx * 14, p.y + ny * 14); X.quadraticCurveTo(mx + nx * w * 0.6, my + ny * w * 0.6, h.x + nx * 14, h.y + ny * 14); X.lineTo(h.x - nx * 14, h.y - ny * 14); X.quadraticCurveTo(mx - nx * w * 0.6, my - ny * w * 0.6, p.x - nx * 14, p.y - ny * 14); X.fill(); } } // it splits like a drop
    X.globalAlpha = a0; }
  /** Wood: a ring of branches that grows from the bottom up on both sides. */
  function grove(q, t) { let o = acts.find(a => a.k === 'grove'); if (!o) acts.push(o = { k: 'grove', t: 0, l: 99 }); o.x = q.x; o.y = q.y; o.t = 0; o.l = 0.2; const n = 10, R = Math.round(q.R), off = clamp((q.T - q.t) * 4, 0, 1); for (let i = 0; i < n; i++) { const m = min(i, n - i), a = PI / 2 + (i + 0.5) / n * TAU, k = spring(clamp(q.t * 3.2 - m * 0.16, 0, 1)) * off; if (k > 0.02) stamp(branch(R, i % 2), q.x + cos(a) * R, q.y + sin(a) * R, a + 0.02 * sin(t * 2 + i), k); } }
  /** Scared: the print of you that stays behind. It calls the hunters and slowly fades. */
  function ghost(g, t) { const q = g.ghost, a0 = X.globalAlpha, k = clamp(g.act / (g.actFull || 1), 0, 1), u = mod(q.t * 1.1, 1); X.globalAlpha = a0 * 0.6 * (1 - u) * min(1, k * 3); stamp(halo(ELEM.scared), q.x, q.y, 0, (20 + u * 40) / 98); X.globalAlpha = a0 * (0.2 + 0.4 * k); Pal.draw(g.pal, q.x, q.y, 15.75 / (Pal.BALL || 0.64), { t, run: 1, exact: 1, on: ground(g), bad: INK, body: WHITE, mood: 'scared', lx: sin(t * 9) * 0.6, form: g.grown || 0 }); X.globalAlpha = a0; }
  /** Mercury: the other one of you. */
  function twin2(g, t) { const h = g.half; Pal.draw(g.pal, h.x, h.y, 15.75 * bigK / (Pal.BALL || 0.64), { t, run: 1, exact: 1, on: ground(g), bad: INK, body: WHITE, lx: -eyeX, ly: eyeY, wake, sx: -slX, sy: slY, form: g.grown || 0, act: 1 }); }
  /** Frozen ground: a many-sided pale plate with clean facets. */
  const rime = R => sprite('rime' + R, R * 2.1, R * 2.1, () => { X.save(); X.beginPath(); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, q = R * (0.93 + 0.07 * hash(i + 2)); X.lineTo(cos(a) * q, sin(a) * q); } X.closePath(); const g = X.createRadialGradient(0, 0, R * 0.1, 0, 0, R); g.addColorStop(0, 'rgba(226,246,255,.18)'); g.addColorStop(0.75, 'rgba(214,241,255,.42)'); g.addColorStop(1, 'rgba(236,250,255,.80)'); X.fillStyle = g; X.fill(); X.clip(); const n = 9, at = (i, q, o) => { const a = (i + o + 0.5 * hash(i % n * 3 + q * 10)) / n * TAU, z = q > 0.9 ? R * 1.05 : R * q * (0.8 + 0.4 * hash(i % n + 5)); return [cos(a) * z, sin(a) * z]; };
      for (let i = 0; i < n; i++) { const a = at(i, 0.52, 0), b = at(i + 1, 0.52, 0), c = at(i, 1, 0.5), d = at(i + 1, 1, 0.5); for (const [t, w] of [[[a, b, c], 0.05 + 0.2 * hash(i + 31)], [[b, c, d], 0.04 + 0.2 * hash(i + 77)]]) { X.fillStyle = `rgba(255,255,255,${w})`; X.beginPath(); for (const v of t) X.lineTo(v[0], v[1]); X.closePath(); X.fill(); } X.strokeStyle = 'rgba(255,255,255,.55)'; X.lineWidth = 1.4; X.beginPath(); X.moveTo(...c); X.lineTo(...b); X.stroke(); } X.restore(); }, 0.8);
  /** A puddle of green jelly, 100 to its edge. */
  const gooS = () => sprite('goo', 236, 236, () => { X.scale(100, 100); const g = X.createRadialGradient(-0.2, -0.3, 0.1, 0, 0, 1.05); g.addColorStop(0, 'rgba(226,255,170,.10)'); g.addColorStop(0.62, 'rgba(200,255,120,.22)'); g.addColorStop(0.8, 'rgba(160,236,84,.80)'); g.addColorStop(1, '#74cf3c'); X.fillStyle = g; X.beginPath(); lobes(7, 0.07, 0.5, 0.98); X.fill(); X.strokeStyle = 'rgba(244,255,214,.85)'; X.lineWidth = 0.05; X.beginPath(); X.arc(0, 0, 0.86, 3.6, 4.2); X.stroke(); X.fillStyle = 'rgba(240,255,210,.75)'; X.beginPath(); circ(0.62, 0.5, 0.06); circ(0.46, 0.66, 0.035); circ(-0.68, 0.4, 0.04); X.fill(); }, 0.8);
  /** One laugh: a wide soft yellow wave. */
  const laughS = () => sprite('laugh', 230, 230, () => { X.scale(100, 100); const g = X.createRadialGradient(0, 0, 0, 0, 0, 1.08); g.addColorStop(0.62, 'rgba(255,232,120,0)'); g.addColorStop(0.74, 'rgba(255,226,84,.55)'); g.addColorStop(0.86, '#ffdb3c'); g.addColorStop(0.93, '#fff1a6'); g.addColorStop(1, 'rgba(255,241,166,0)'); X.fillStyle = g; disc(0, 0, 1.08); }, 0.8);
  /** Angry: one hot blast. open: later, when only its edge is left. */
  const rageS = (open = 0) => sprite('rage' + open, 236, 236, () => { X.scale(100, 100); const g = X.createRadialGradient(0, 0, 0, 0, 0, 1.08); if (open) { g.addColorStop(0.5, 'rgba(255,150,50,0)'); g.addColorStop(0.78, '#ff7a22'); } else { g.addColorStop(0, '#fff6c8'); g.addColorStop(0.3, '#ffc63a'); g.addColorStop(0.62, '#ff7a22'); } g.addColorStop(1, '#e8283a'); X.fillStyle = g; X.beginPath(); for (let i = 0; i < 120; i++) { const a = i / 120 * TAU, q = 0.74 + (0.16 + 0.1 * sin(a * 2 + 1)) * Math.pow(abs(cos(a * 6.5 + 0.5 * sin(a * 2))), 4); X.lineTo(cos(a) * q, sin(a) * q); } X.closePath(); X.fill(); }, 0.8);
  /** A soft cloud, 100 to where it ends. */
  const cloudS = () => sprite('cloud', 210, 210, () => { for (const [x, y, r] of [[0, 0, 74], [-26, 12, 52], [28, 10, 54], [6, -24, 56]]) { const g = X.createRadialGradient(x, y - r * 0.2, 0, x, y, r); g.addColorStop(0, 'rgba(255,255,255,.62)'); g.addColorStop(0.55, 'rgba(244,247,255,.36)'); g.addColorStop(1, 'rgba(232,238,252,0)'); X.fillStyle = g; disc(x, y, r); } }, 0.6);
  /** One slow drop of the rain of Sad. */
  const tearS = () => sprite('tear', 16, 44, () => { const g = X.createLinearGradient(0, -20, 0, 18); g.addColorStop(0, 'rgba(170,184,255,0)'); g.addColorStop(1, '#b9c6ff'); X.fillStyle = g; X.beginPath(); X.moveTo(0, -20); X.bezierCurveTo(1.5, 0, 5, 6, 5, 12); X.arc(0, 12, 5, 0, PI); X.bezierCurveTo(-5, 6, -1.5, 0, 0, -20); X.fill(); });
  /** Six rays of light in cool colours. */
  const raysS = R => sprite('rays' + R, R * 2 + 24, R * 2 + 24, () => { for (let i = 0; i < 6; i++) { X.save(); X.rotate(i * PI / 3); for (const [w, a, c] of [[13, 0.5, ['190,236,255', '222,204,255', '255,214,236'][i % 3]], [6.5, 0.95, '255,255,255']]) { const g = X.createLinearGradient(0, 0, R, 0); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(0.7, `rgba(${c},${a * 0.75})`); g.addColorStop(1, `rgba(${c},0)`); X.fillStyle = g; X.beginPath(); X.moveTo(10, -w * 0.25); X.lineTo(R, -w); X.lineTo(R, w); X.lineTo(10, w * 0.25); X.fill(); } X.restore(); } }, 0.8);
  const leaf = () => sprite('leaf', 24, 24, () => { const g = X.createLinearGradient(-8, -6, 8, 6); g.addColorStop(0, '#c4ec6a'); g.addColorStop(1, '#5fae3a'); X.fillStyle = g; X.beginPath(); X.moveTo(-9, 0); X.quadraticCurveTo(-2, -9, 9, 0); X.quadraticCurveTo(-2, 9, -9, 0); X.fill(); });
  /** One piece of the ring of branches: 0, 0 lies on the ring of radius R, to the right is outside. */
  const branch = (R, i) => sprite('branch' + Math.round(R) + i, R * 0.5 + 44, R * 0.86 + 30, () => { const n = 14, s = i ? 1 : -1, L = []; for (let j = 0; j <= n; j++) { const u = j / n, a = (u - 0.5) * 0.86, q = R + s * 4 * cos(u * PI * 3); L.push([cos(a) * q - R, sin(a) * q, 5.6 * (1 - 0.55 * abs(u - 0.5) * 2)]); }
      const twig = (x, y, a, l) => { X.lineWidth = 4; X.strokeStyle = '#8a5429'; X.beginPath(); X.moveTo(x, y); X.quadraticCurveTo(x + cos(a) * l * 0.6, y + sin(a) * l * 0.6, x + cos(a + 0.4) * l, y + sin(a + 0.4) * l); X.stroke(); for (const [f, e] of [[1.12, 0.35], [0.72, -0.55]]) stamp(leaf(), x + cos(a + 0.3) * l * f, y + sin(a + 0.3) * l * f, a + e, 0.95); };
      twig(L[4][0], L[4][1], 0.5, 15); twig(L[10][0], L[10][1], PI - 0.6, 14); for (const [c, w, o] of [['#6e3f1d', 1, 1.6], ['#a36a37', 0.94, 0], ['#cf9a5c', 0.3, -1.8]]) { X.strokeStyle = c; for (let j = 1; j <= n; j++) { X.lineWidth = L[j][2] * 2 * w; X.beginPath(); X.moveTo(L[j - 1][0] + o, L[j - 1][1] + o); X.lineTo(L[j][0] + o, L[j][1] + o); X.stroke(); } } });
  /** The line that says: here the next level begins. It passes once, under everything. */
  const gateS = () => sprite('gate', 400, 60, () => { const g = X.createLinearGradient(0, -28, 0, 5); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.5)'); X.fillStyle = g; X.fillRect(-200, -28, 400, 32); X.fillStyle = WHITE; X.fillRect(-200, 1, 400, 3.5); }, 0.7);
  const cracks = R => sprite('cracks' + Math.round(R), R * 2.1, R * 2.1, () => split(R), 0.7);
  /** The burning trail: a flame lying down, with a rounder flame inside and one more in that. Three paths. */
  function burn(g, t) { const F = g.flames, A = []; let lx = -99, ly = 0; for (let i = F.length - 1; i >= 0; i--) { const f = F[i], u = (g.t - f.t) / 1.1; if (u >= 1) break; if (hypot(f.x - lx, f.y - ly) < 7) continue; lx = f.x; ly = f.y; A.push([f.x, f.y, f.r, u, f.t]); }
    for (const [c, life, w] of [['#ec3a3c', 1, 1.1], ['#ff7d22', 0.8, 0.84], ['#ffcb42', 0.55, 0.55]]) { let n = A.findIndex(a => a[3] > life); if (n < 0) n = A.length; X.fillStyle = c; X.beginPath(); for (let i = 0; i < n; i++) { const [x, y, r, u, id] = A[i], e = max(u / life, i / n), z = r * w * Math.pow(1 - e, 0.7) * (1 + 0.1 * sin(id * 31 + t * 6)), o = z * 0.3 * min(1, u * 4) * sin(id * 17 - t * 7); circ(x + o, y + o * 0.5, z); } X.fill(); } }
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
    if (magK > 0.03 && !(g.pw >= 1) && !(g.act > 0)) { const u = mod(t * 0.95, 1), R = 190 * (1 - u * u * 0.86); X.globalAlpha = a0 * magK * 0.42 * min(1, u * 4) * (1 - u * u); stamp(halo(WHITE), p.x, p.y, 0, R / 98); X.globalAlpha = a0; } // one soft ring that is drawn into you
    for (const q of g.rings || []) { const k = clamp(q.t / 0.45, 0, 1); if (k >= 1 || acts.some(a => a.t < 0.7 && a.R === q.R) || g.grove || g.ghost) continue; X.globalAlpha = a0 * (1 - k); stamp(halo(WHITE), q.x, q.y, 0, q.R * ease(k * 1.6) / 98); X.globalAlpha = a0; }
    shows(g, t); for (const q of P) if (q.low) bit(q, g); stars(g, t); }

  // ---------- things on the field ----------
  /** One thing that lies there: it breathes, and leans to you when you come near. */
  function lie(k, o, t, r) { const p = G ? G.p : { x: -999, y: 0 }, k0 = spring(o.t * 2.6) * clamp(((o.life || 60) - o.t) * 3, 0, 1); if (k0 <= 0.01) return 0; const dx = p.x - o.x, dy = p.y - o.y, D = hypot(dx, dy) || 1, pull = clamp(1 - D / 150, 0, 1), b = calm ? 0 : sin(t * 2.4 + o.x), z = k0 * (1 + pull * 0.14), sq = 0.035 * sin(t * 4.8 + o.x) + (1 - clamp(o.t * 2.6, 0, 1)) * 0.2, [s, q] = thing(k, r); stamp(s, o.x + dx / D * pull * 9, o.y + b * 3 + dy / D * pull * 9, b * 0.05 + pull * clamp(dx / 120, -1, 1) * 0.28, q * z * (1 + sq), q * z * (1 - sq)); return k0; }
  const name = (w, c, px) => sprite('name' + w + c + px, w.length * px + 16, px * 2.2, () => text(w, 0, 0, px, c));
  function orb(o, t) { if (!seen.includes(o)) { seen = seen.filter(q => G && G.orbs.includes(q)); seen.push(o); } const k = lie(o.k, o, t, 27), w = ORBS[o.k] && ORBS[o.k].name; if (!k || !w) return; const a0 = X.globalAlpha; X.globalAlpha = a0 * clamp(o.t * 3 - 0.5, 0, 1) * min(1, k); stamp(name(w, look(KEY).ink, 14), o.x, o.y + 50); X.globalAlpha = a0; }
  function tool(o, t) { lie(o.k, o, t, 23); }

  // ---------- you ----------
  const HAPPY = { mood: 'happy' }, SCARED = { mood: 'scared' }, BLINK = { mood: 'blink' }, NONE = {};
  const ground = g => g.demo && g.pal && Pal.bg ? Pal.bg(g.pal) : LOOK[KEY] ? LOOK[KEY].bg : floorC, tint = g => { const L = look(KEY); return Pal.on ? Pal.on(g.pal, ground(g), L.bad, L.you) : L.you; };
  /** A tail that narrows to nothing, as one path. s: seconds long, w: half its width at you. */
  function tail(s, w, c, a, u = 'x', v = 'y') { const A = [], B = [], a0 = X.globalAlpha; let lx = null, ly = 0; for (let i = trail.length - 1; i >= 0; i--) { const q = trail[i]; if (T - q.t > s || q[u] == null) break; if (lx !== null && hypot(q[u] - lx, q[v] - ly) < 5) continue; A.push(q[u], q[v], 1 - (T - q.t) / s); lx = q[u]; ly = q[v]; } const m = A.length / 3; if (m < 3) return;
    X.fillStyle = c; X.globalAlpha = a0 * a; X.beginPath(); for (let i = 0; i < m; i++) { const p = max(0, i - 1) * 3, q = min(m - 1, i + 1) * 3, dx = A[q] - A[p], dy = A[q + 1] - A[p + 1], l = hypot(dx, dy) || 1, r = w * Math.pow(max(0, A[i * 3 + 2]), 0.8), x = A[i * 3], y = A[i * 3 + 1]; X.lineTo(x - dy / l * r, y + dx / l * r); B.push(x + dy / l * r, y - dx / l * r); } for (let i = B.length - 2; i >= 0; i -= 2) X.lineTo(B[i], B[i + 1]); X.fill(); X.globalAlpha = a0; }
  const bow = () => sprite('bow', 130, 190, () => { const q = X.createLinearGradient(0, -86, 0, 80); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(0.3, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); X.fillStyle = q; X.beginPath(); X.moveTo(0, -84); X.bezierCurveTo(34, -84, 48, -30, 58, 84); X.bezierCurveTo(40, -14, 26, -66, 0, -66); X.bezierCurveTo(-26, -66, -40, -14, -58, 84); X.bezierCurveTo(-48, -30, -34, -84, 0, -84); X.fill(); });
  /** What streams behind you, and in Rush the wave of air in front of you. Under all danger. */
  function mate(g, t) { if (g.over) return; const p = g.p, c = tint(g), w = 11 * bigK, rush = g.on.rush > 0; if (!(g.act > 0 && g.pal === 'fire')) { tail(rush ? 0.5 : 0.34, w, c, 0.3); tail(rush ? 0.3 : 0.18, w * 0.8, c, 0.45); }
    if (rush) { const s = bow(), k = ease(boostT * 2) * clamp(g.on.rush * 3, 0, 1), f = 0.03 * sin(t * 31); stamp(s, p.x, p.y + 46, clamp(vx / 1800, -0.35, 0.35), (1.12 + f) * k, (1.18 - f) * (0.6 + 0.4 * k)); }
    if (g.half) { tail(0.34, w, c, 0.4, 'u', 'v'); twin2(g, t); } if (g.moons) moons(g); if (g.crowdOf) crowd(g, t); if (g.twin) twin(g, t); }
  /** Crowd: six little ones of you. They hop round you, and throw themselves at shadows. */
  function crowd(g, t) { const col = tint(g), k0 = ease(boostT * 2.5) * min(1, g.on.crowd === undefined ? 1 : g.on.crowd * 4), W0 = ground(g), a0 = X.globalAlpha; for (const c of g.crowdOf) { const i = c.i || 0, hop = c.go ? 0 : abs(sin(t * 7 + i * 1.1)), x = c.x, y = c.y - hop * 5; if (c.go) { X.globalAlpha = a0 * 0.35; X.fillStyle = col; const q = cos(c.a), w = sin(c.a); X.beginPath(); X.moveTo(x - w * 6, y + q * 6); X.lineTo(x - q * 30, y - w * 30); X.lineTo(x + w * 6, y - q * 6); X.fill(); X.globalAlpha = a0; } Pal.draw(g.pal, x, y, 8.6 * k0 / (Pal.BALL || 0.64), { t: t + i * 0.7, run: 1, exact: 1, on: W0, bad: INK, body: WHITE, mood: c.go ? 'fierce' : 'happy', lx: cos(c.a), ly: sin(c.a), va: c.a, vs: c.go ? 1 : 0.2, form: 0 }); } }
  /** Decoy: a pale second you. Soft rings call the hunters to it. */
  function twin(g, t) { const q = g.twin, k = ease(twinK), x = lerp(g.p.x, q.x, k), y = lerp(g.p.y, q.y, k), a0 = X.globalAlpha, u = mod(t * 0.9, 1); tail(0.4, 10, WHITE, 0.28, 'u', 'v'); X.globalAlpha = a0 * 0.8 * (1 - u) * k; stamp(halo(WHITE), x, y, 0, (20 + u * 42) / 98); X.globalAlpha = a0 * 0.55 * min(1, g.on.decoy === undefined ? 1 : g.on.decoy * 3); Pal.draw(g.pal, x, y, 15.75 / (Pal.BALL || 0.64), { t: t + 3, run: 1, exact: 1, on: ground(g), bad: INK, body: WHITE, lx: cos(q.a || 0), ly: sin(q.a || 0), wake: 0.6, va: q.a || 0, vs: 0.6, form: g.grown || 0 }); X.globalAlpha = a0; }
  const bubble = () => sprite('bubble', 80, 80, () => { const q = X.createRadialGradient(0, 0, 12, 0, 0, 34); q.addColorStop(0, 'rgba(120,255,190,0)'); q.addColorStop(0.7, 'rgba(90,255,170,.34)'); q.addColorStop(1, 'rgba(130,255,190,.62)'); X.fillStyle = q; disc(0, 0, 34); X.strokeStyle = WHITE; X.lineWidth = 3.6; X.beginPath(); X.arc(0, 0, 27.5, 3.6, 4.4); X.stroke(); X.beginPath(); X.arc(0, 0, 27.5, 4.66, 4.68); X.stroke(); });
  /** Time that runs out, on a line round you, with the thing itself as its hand. */
  function clock(k, f, left, x, y, r, c) { const a = UP + TAU * f, a0 = X.globalAlpha, low = left < 1.3 ? 0.55 + 0.45 * cos(left * 15) : 1; if (k !== 'magnet') r += (1 - ease(boostT * 3 - 0.4)) * 20; X.strokeStyle = c; X.lineCap = 'round'; X.globalAlpha = a0 * 0.2; ring(x, y, r, 3.4); X.globalAlpha = a0 * low; ring(x, y, r, 3.4, UP, a); X.globalAlpha = a0; const [s, q] = thing(k, 9); stamp(s, x + cos(a) * r, y + sin(a) * r, 0, q * (left < 1.3 ? 1.1 + 0.12 * low : 1.05)); }
  /** The ring of your element. It fills; full it closes, grows and gives two small beats, like the two taps it waits for, then rests. While the power works it runs empty in the colour of the element. Returns how much room it takes. busy: something else has a clock round you, so it only shows when it matters. */
  function charge(g, t, r, busy) { const p = g.p, act = g.act > 0, full = !act && g.pw >= 1, no = g.demo ? 0 : (Game.no || 0) / 0.3, a0 = X.globalAlpha; if (g.les && g.les.n < 3 || g.demo && !full && !act || busy && !full && !act) return r - 6; const x = p.x + sin(t * 75) * 4 * no, y = p.y, C = look(KEY).ink; X.lineCap = 'round'; X.strokeStyle = C;
    if (full) { const u = mod(ringT, 1.7), beat = v => v < 0 || v > 0.42 ? 0 : sin(ease(v / 0.42) * PI), b = calm ? 0 : beat(u - 0.35) + beat(u - 0.62); ring(x, y, r + 1 + 2.4 * b + 5 * ringB, 4.8 + 1.8 * b); return r + 3; }
    const f = act ? g.act / g.actFull : g.pw; X.globalAlpha = a0 * (0.2 + 0.4 * no); ring(x, y, r, 3.6); X.globalAlpha = a0; if (act) X.strokeStyle = ELEM[g.pal] || C; if (act && g.pal === 'iron') { const a = t * 3.4; ring(x, y, r, 6.5 + 3 * ringB, UP, UP + TAU * f); X.strokeStyle = WHITE; if (mod(a, TAU) < TAU * f) ring(x, y, r, 6.5, UP + mod(a, TAU), UP + min(TAU * f, mod(a, TAU) + 0.5)); return r; } if (f > 0.01) ring(x, y, r, 3.6 + 2 * ringB + (act ? 1.2 : 0), UP, UP + TAU * f); return r; }
  function you(g, key, t, L, st) { L = L || look(key); st = st || {}; KEY = key; track(g, t, st.dt || 0); const p = g.p, a0 = X.globalAlpha, R = (15.75 * bigK + 2.4 * min(1, bigK) * max(bump, g.on.big > 0 ? 0 : st.pop || 0)) * (st.born === undefined ? 1 : spring(st.born)), act = g.act > 0 ? min(1, (g.actFull - g.act) * 7, g.act * 5) : 0;
    if (g.shield && shieldT > 0) { const k = spring(clamp(shieldT * 3, 0, 1)) * bigK * 0.86, w = 0.015 * sin(t * 3); stamp(bubble(), p.x, p.y, 0, k * (1 + w), k * (1 - w)); }
    if (g.grace > 0.05 && g.t > 1 && !act && !g.over && !g.on.big && !g.shield && !(g.mag > 0)) { X.globalAlpha = a0 * min(1, g.grace * 3) * 0.55; stamp(halo(WHITE), p.x, p.y, 0, (R + 9) / 98); X.globalAlpha = a0; } // nothing can hurt you for a moment: a soft light holds you
    if (g.act > 0 && g.pal === 'steam') X.globalAlpha = a0 * (1 - 0.5 * act); // you are a cloud: things go through you
    Pal.draw(g.pal, p.x, p.y, R / (Pal.BALL || 0.64), { t, run: 1, exact: 1, on: ground(g), bad: L.bad, body: L.you, ...(burpS || eatS ? NONE : g.grace > 0.05 && g.t > 1 && !act && !g.over && !g.safe && floor(g.grace * 8) % 3 === 0 ? BLINK : joyT < 0.32 ? HAPPY : g.fear > 0.75 && !g.safe ? SCARED : NONE), lx: eyeX, ly: eyeY, wake, sx: slX, sy: slY, va: atan2(vy, vx), vs: clamp(hypot(vx, vy) / 620, 0, 1), roll: -slX * 0.6, form: g.grown || 0, act, prey: g.prey && hungry(g) ? g.prey : null, eat: eatS, touch: touchS, burp: burpS, belly: belly > 0.02 ? belly : undefined, full: g.pw >= 1 && !(g.act > 0) }); X.globalAlpha = a0; if (g.over) return;
    let bk = null; for (const k in g.on) if (g.on[k] > 0 && LOOK[k]) bk = k; const mag = g.mag > 0 && !bk, r = charge(g, t, g.act > 0 && g.pal === 'iron' ? max(body() + 10, g.reach) : g.act > 0 && g.pal === 'slime' ? body() + 27 : body() + 12 + 1.7 * (g.grown || 0) + (g.shield ? 4 : 0), !!(bk || mag)); if (bk) clock(bk, clamp(g.on[bk] / ((g.full && g.full[bk]) || 6), 0, 1), g.on[bk], p.x, p.y, r + 10, L.ink); else if (mag) clock('magnet', clamp(g.mag / (g.magFull || 8), 0, 1), g.mag, p.x, p.y, r + 10, L.ink); }

  // ---------- above everything ----------
  const nick = () => sprite('nick', 80, 80, () => { X.fillStyle = WHITE; X.beginPath(); X.arc(0, 0, 34, -0.62, 0.62); X.quadraticCurveTo(33, 0, 34 * cos(0.62), -34 * sin(0.62)); X.fill(); });
  /** One flying bit. */
  function bit(q, g) { const k = q.t / q.l, p = g.p, a0 = X.globalAlpha;
    if (q.nick) { X.globalAlpha = a0 * (1 - k); stamp(nick(), p.x, p.y, q.a, (0.8 + 0.4 * ease(k)) * (q.far || bigK)); X.globalAlpha = a0; return; }
    if (q.num) { X.globalAlpha = a0 * min(1, (1 - k) * 2.2); stamp(name(q.num, look(KEY).ink, q.big || 15), q.x, q.y - 34 * ease(k), 0, spring(min(1, q.t * 5))); X.globalAlpha = a0; return; }
    if (q.found) { const s = q.t, big = q.found === 'gift' ? 30 : 40, hy = p.y - body() - 58, up = ease(s / 0.26), z = clamp((s - (q.l - 0.42)) / 0.42, 0, 1), e = z * z * (3 - 2 * z), x1 = lerp(q.x0, clamp(p.x, 60, V.W - 60), up), y1 = lerp(q.y0, max(V.top + 150, hy), up) - 16 * sin(min(1, s / 0.26) * PI), x = lerp(x1, V.W / 2, e), y = lerp(y1, V.top + 66, e), r = lerp(18, big, spring(clamp(s * 3.2, 0, 1))) * (1 - 0.78 * e); Thing.draw(q.found, x, y, r, 0, { still: 1 }); if (z <= 0) for (let i = 0; i < 4; i++) { const u = (s - 0.16 - i * 0.11) / 0.42; if (u > 0 && u < 1) { const a = i * 1.7 - 2.4; stamp(glint(), x + cos(a) * big * 1.18, y + sin(a) * big * 1.08, u, 0.42 * sin(u * PI)); } } return; }
    if (q.hopc) { X.globalAlpha = a0 * min(1, (1 - k) * 3); coin(q.x, q.y - 60 * sin(k * PI), 11, q.t * 9 + q.a); X.globalAlpha = a0; return; }
    if (q.soft) { X.globalAlpha = a0 * min(1, k * 6) * (1 - k); stamp(q.s, q.x, q.y, q.a, q.r * (1 + 0.8 * k * (q.low ? 1 : 0))); X.globalAlpha = a0; return; }
    if (q.suck) { const e = q.suck === 1 ? k * k * k : k * k, z = q.suck === 1 ? (1 + 0.35 * sin(min(1, k * 2.2) * PI)) * (1 - e) : min(1, k * 5) * (1 - 0.6 * k), x = lerp(q.x0, p.x, e), y = lerp(q.y0, p.y, e); if (q.thing) { const [s, m] = thing(q.thing, 30); stamp(s, x, y, k * 0.6, m * z); } else stamp(q.s, x, y, 0, q.r * z); return; }
    if (q.fly) { const u = k * k * (3 - 2 * k), dx = p.x - q.x0, dy = p.y - q.y0, h = sin(k * PI) * 0.34 * q.s0, r = body() + 12 + 1.7 * (g.grown || 0), a = UP + TAU * min(1, g.pw || 0), x = lerp(q.x0, p.x + cos(a) * r, u) - dy * h, y = lerp(q.y0, p.y + sin(a) * r, u) + dx * h; stamp(q.s, x, y, 0, q.r * (1 + 0.5 * sin(k * PI))); if (k > 0.86) ringB = max(ringB, 0.7); return; }
    if (q.coin) { coin(p.x, p.y - body() - 24 - q.n * 1.8 - 12 * ease(k * 1.4), q.r * spring(k * 3 + 0.3) * (k > 0.55 ? (1 - k) / 0.45 : 1), k * 6); return; } // one coin hops over your head, higher with every one of a row
    if (q.thing) { const [s, m] = thing(q.thing, 30); stamp(s, q.x, q.y + 14 * k * k, 0, m * 0.9 * (1 - k * k)); return; }
    if (q.blow) { X.globalAlpha = a0 * (1 - k); stamp(q.s, q.x, q.y, 0, 1 + q.blow * k); X.globalAlpha = a0; return; }
    stamp(q.s, q.x, q.hop ? q.y - q.hop * 4 * k * (1 - k) : q.y, q.a, q.r * (q.pulse ? sin(min(1, k * 1.1 + 0.12) * PI) : min(1, (1 - k) * 1.8))); }
  /** One lightning: thick where it leaves you, thin where it lands. Or, on ice, a crack that runs on. */
  function bolts() { const Q = []; for (const z of zaps) { const k = z.t / z.l, w = (z.ice ? 2.6 : 7) * (1 - k * k), dx = z.x - z.x0, dy = z.y - z.y0, l = hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, N = clamp(Math.round(l / 26), 3, 10), s = z.s + (z.ice ? 0 : floor(z.t * 16)), head = min(1, z.ice ? z.t * 9 : 0.4 + z.t * 16), A = []; for (let i = 0; i <= N; i++) { const u = i / N * head, o = i && i < N ? (hash(s + i * 3.1) - 0.5) * (z.ice ? 16 : min(38, l * 0.24)) : 0; A.push(z.x0 + dx * u + nx * o, z.y0 + dy * u + ny * o, w * (1 - 0.8 * i / N)); } Q.push([A, nx, ny]); }
    X.lineJoin = 'round'; X.beginPath(); for (const [A, nx, ny] of Q) { for (let i = 0; i < A.length; i += 3) X[i ? 'lineTo' : 'moveTo'](A[i] + nx * A[i + 2] * 0.5, A[i + 1] + ny * A[i + 2] * 0.5); for (let i = A.length - 3; i >= 0; i -= 3) X.lineTo(A[i] - nx * A[i + 2] * 0.5, A[i + 1] - ny * A[i + 2] * 0.5); X.closePath(); } X.strokeStyle = 'rgba(150,200,255,.5)'; X.lineWidth = 6; X.stroke(); X.fillStyle = X.strokeStyle = WHITE; X.lineWidth = 1.2; X.fill(); X.stroke(); }
  function over(g, key, t, dt) { track(g, t, dt); if (zaps.length) bolts(); const a0 = X.globalAlpha; for (const w of waves) { if (w.t < 0) continue; const k = w.t / w.l; X.globalAlpha = a0 * w.a * (1 - k) * min(1, k * 8 + 0.4); stamp(halo(w.c), w.me ? g.p.x : w.x, w.me ? g.p.y : w.y, 0, lerp(w.r0, w.R, ease(k)) / 98); } X.globalAlpha = a0; for (const q of P) if (q.t >= 0 && !q.low) bit(q, g); Foe.over(g, t, DT); }

  // ---------- the score, and how far you are in this level ----------
  let hudG = null, shown = 0, hudZ = 1, join = 0, joinV = 0, lvlT = 9, lvlN = 1, wideN = 0; const PX = 36, pips = [0, 0, 0], pop_ = [9, 9, 9], SUNNY = '#ffe352';
  /** One digit or word with a soft shade behind it, so that it stays readable when a shadow passes under it. */
  const shaded = (s, px, c, w) => sprite('hud' + s + c + px, w, px * 1.7, () => { X.shadowColor = c[1] < '9' ? 'rgba(255,255,255,.9)' : 'rgba(24,6,40,.42)'; X.shadowBlur = px * 0.16 * X.getTransform().a; X.shadowOffsetY = px * 0.03 * X.getTransform().a; text(s, 0, 0, px, c); }), digit = (s, c) => shaded(s, PX, c, PX * 1.3);
  function hud(g, L, st = {}) { const dt = st.dt || 0, W = V.W, a0 = X.globalAlpha, w = g.wave || {}, c = L.ink || WHITE;
    if (hudG !== g) { hudG = g; shown = g.score; join = joinV = 0; lvlT = 9; lvlN = g.lvl; pips.fill(0); pop_.fill(9); hudZ = 0; X.font = face(PX); wideN = max(...[...'0123456789'].map(n => X.measureText(n).width)); }
    shown = g.score - shown > 1 ? near(shown, g.score, 1 - Math.exp(-dt * 13)) : g.score; if (dt > 0) lvlT += dt; if (g.lvl !== lvlN) { lvlN = g.lvl; lvlT = 0; pips.fill(0); }
    const s = points(shown), gap = wideN * 0.34; let full = 0; for (const q of s) full += q >= '0' ? wideN : gap; const z1 = min(1, max(W - 214, W * 0.4) / full); hudZ = hudZ && dt > 0 ? near(hudZ, z1, 1 - Math.exp(-dt * 12)) : hudZ || z1;
    const z = hudZ * (1 + 0.05 * (st.pop || 0)) * (st.born === undefined ? 1 : ease(st.born)), y = V.top + 35, col = st.beat && !PALE[KEY] ? SUNNY : c; let x = W / 2 - full * z / 2; for (const q of s) { if (q >= '0') { stamp(digit(q, col), x + wideN * z / 2, y, 0, z); x += wideN * z; } else x += gap * z; }
    // the level and its three pips. In a rest they have become one, which breathes
    if (dt > 0) { joinV += (((w.rest ? 1 : 0) - join) * 150 - joinV * 17) * dt; join += joinV * dt; for (let i = 0; i < 3; i++) { const to = clamp((g.prog || 0) * 3 - i, 0, 1), was = pips[i]; pips[i] = near(was, to, 1 - Math.exp(-dt * 9)); if (was < 0.985 && pips[i] >= 0.985) pop_[i] = 0; pop_[i] += dt; } }
    const word = 'Level ' + g.lvl, lp = 14.5; X.font = face(lp); const lw = X.measureText(word).width, pw = 18, ph = 6.5, pg = 5, u = clamp(join, 0, 1.15), room = lerp(3 * pw + 2 * pg, 12, min(1, u)), gw = goal(g, w, dt), x0 = W / 2 - (lw + 10 + room + gw) / 2, y1 = V.top + 66, mid = x0 + lw + 10 + room / 2, lz = 1 + 0.16 * sin(min(1, lvlT * 3) * PI); stamp(shaded(word, lp, c, lw + 14), x0 + lw / 2, y1, 0, lz);
    X.fillStyle = c; X.globalAlpha = a0 * 0.32; X.beginPath(); const pill = (cx, w, h) => X.roundRect(cx - w / 2, y1 - h / 2, w, h, h / 2), px = i => lerp(mid + (i - 1) * (pw + pg), mid, u); if (u < 0.6) { for (let i = 0; i < 3; i++) pill(px(i), pw, ph); X.fill(); }
    X.globalAlpha = a0; X.beginPath(); if (u > 0.75) { const b = calm ? 0 : 0.5 + 0.5 * sin(V.t * 2.1), r = 5 + 4 * max(0, u - 0.75) + 1.1 * b; X.moveTo(mid + r, y1); X.arc(mid, y1, r, 0, TAU); } else for (let i = 0; i < 3; i++) { const k = pips[i]; if (k < 0.02) continue; const b = 1 + 0.55 * sin(min(1, pop_[i] / 0.3) * PI), j = clamp(u, 0, 1), h = ph * min(1, 0.4 + k * 5) * b * (1 + 0.5 * j), w = max(h, pw * k * lerp(1, 0.6, j)) * (1 + (b - 1) * 0.3); pill(px(i) - (pw - w) / 2 * (1 - j), w, h); } /* each begins as a drop at its left end */ X.fill(); if (gw > 1) aim(x0 + lw + 10 + room + 14, y1, c);
  }
  let goalOf = null, goalDots = 0; const STEPS = 5, size_ = q => min(1, goalK) * (14 + 20 + (q.done ? 0 : 5 + (q.n <= STEPS ? q.n * 9.5 : 34)));
  /** How much room the goal of the level takes in that line, 0 when there is none. It slides in and out. */
  function goal(g, w, dt) { const q = g.goal, on = q && !(w.rest && !(q.done && g.presentT > 0)); if (on && goalOf !== q) { if (goalOf && goalK > 0.1 && dt > 0) { goalK = near(goalK, 0, 1 - Math.exp(-dt * 14)); return size_(goalOf); } goalOf = q; goalDots = 0; goalT = giftT = 9; } if (dt > 0) { goalV += (((on ? 1 : 0) - goalK) * 150 - goalV * 19) * dt; goalK = max(0, goalK + goalV * dt); goalT += dt; giftT += dt; if (goalOf) goalDots = near(goalDots, goalOf.got, 1 - Math.exp(-dt * 12)); } return goalOf ? size_(goalOf) : 0; }
  const PIC = { coins: () => coin(0, 0, 8.5, 0.25), crash() { shade_(-5.6, 1.5, 5.4, 1); shade_(5.6, 1.5, 5.4, -1); X.fillStyle = WHITE; star(0, -7.5, 5); }, near() { X.fillStyle = WHITE; disc(-2.5, 1, 5); X.strokeStyle = WHITE; X.lineCap = 'round'; ring(-2.5, 1, 9.4, 2.4, -1.15, 0.65); }, boost() { const [s, z] = thing('rush', 9); stamp(s, 0, 0, 0, z); }, power() { X.fillStyle = X.strokeStyle = WHITE; disc(0, 0, 3.6); ring(0, 0, 8.4, 2.4); }, break() { shade_(0, 0.5, 7, 0); } }, shade_ = (x, y, r, look) => { X.fillStyle = INK; X.beginPath(); X.moveTo(x, y + r); X.arc(x, y, r, PI / 2, PI / 2 + PI * 1.32); X.quadraticCurveTo(x + r * 0.5, y - r * 1.02, x + r * 0.62, y - r * 1.5); X.quadraticCurveTo(x + r * 1.02, y - r * 0.8, x + r, y); X.arc(x, y, r, 0, PI / 2); X.fill(); X.fillStyle = WHITE; for (const e of [-1, 1]) { X.beginPath(); X.ellipse(x + look * r * 0.24 + e * r * 0.36, y + r * 0.05, r * 0.23, r * 0.32, 0, 0, TAU); X.fill(); } };
  /** Its little picture, and a dot for every step (or one small bar). Reached, it is a gift. */
  function aim(x, y, c) { const q = goalOf, k = clamp(goalK, 0, 1.2), a0 = X.globalAlpha; if (!q || k < 0.05) return; X.globalAlpha = a0 * min(1, k); const b = 1 + 0.18 * sin(min(1, goalT / 0.28) * PI); if (q.done) { Thing.draw('gift', x + 7, y - 2 - 7 * sin(clamp(giftT / 0.45, 0, 1) * PI), 10.5 * spring(clamp(giftT * 2.6, 0, 1)) * k, 0, { still: 1 }); X.globalAlpha = a0; return; }
    stamp(sprite('goal' + q.k, 34, 34, () => (PIC[q.k] || PIC.break)(), 1.4), x + 7, y, 0, k * b); const x1 = x + 22, A = X.globalAlpha; X.fillStyle = c; X.globalAlpha = A * 0.32; X.beginPath();
    if (q.n <= STEPS) { for (let i = q.got; i < q.n; i++) { X.moveTo(x1 + i * 9.5 + 6.2, y); X.arc(x1 + i * 9.5 + 3, y, 3.2, 0, TAU); } X.fill(); X.globalAlpha = A; X.beginPath(); for (let i = 0; i < q.got; i++) { const r = 3.2 * (i === q.got - 1 ? 1 + 0.4 * sin(min(1, goalT / 0.28) * PI) : 1); X.moveTo(x1 + i * 9.5 + 3 + r, y); X.arc(x1 + i * 9.5 + 3, y, r, 0, TAU); } X.fill(); }
    else { const u = clamp(goalDots / q.n, 0, 1); X.roundRect(x1, y - 3, 34, 6, 3); X.fill(); X.globalAlpha = A; if (u > 0.01) { X.beginPath(); X.roundRect(x1, y - 3 * b, max(6, 34 * u), 6 * b, 3 * b); X.fill(); } } X.globalAlpha = a0; }

  // ---------- the enemies live in foes.js ----------
  const danger = (g, key, t, L) => Foe.draw(g, t, L || look(key), DT), foe = (...a) => Foe.one(...a);

  return { look, back, under, danger, you, over, hud, fx, sign, orb, tool, toolSign: sign, mate, reset, foe, coin, chip, FAM, orbShape, BOOSTS };
})();
