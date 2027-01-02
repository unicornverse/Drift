/* ICE, JUNGLE, DESERT: how their things look and move. Their rules are LANDS in game.js.
   What is black kills, and exactly as large as it is drawn. All else (snow, petals, sand, coins) only shows what will happen. Large, simple, soft shadow, two or three tones.
   low: what lies on the ground, under the shadows. high: what is above them. one: a thing alone, for the end picture and the small pictures. */
const Lands = (() => {
  const { sin, cos, min, max, abs, hypot, floor, PI, atan2, random } = Math, SHADE = '#0a0a34';
  const SNOW = '#f4fcff', FROST = '#8cc9ee', LEAF = '#0a4a4c', ROSE = '#ff7f9f', BLUSH = '#ffc2d0', SAND = '#ffd48c', CLAY = '#c65a22', AMBER = '#f0a04a';
  const alpha = (a, f) => { const o = X.globalAlpha; X.globalAlpha = o * a; f(); X.globalAlpha = o; };
  /** A soft round shadow, 50 its radius. */
  const shadeS = () => sprite('l_shade', 130, 130, () => { const q = X.createRadialGradient(0, 0, 18, 0, 0, 62); q.addColorStop(0, 'rgba(10,10,52,.34)'); q.addColorStop(0.55, 'rgba(10,10,52,.22)'); q.addColorStop(1, 'rgba(10,10,52,0)'); X.fillStyle = q; disc(0, 0, 63); }, 0.5);
  const beadS = c => sprite('l_bead' + c, 14, 14, () => { X.fillStyle = c; disc(0, 0, 6); }), flakeS = i => sprite('l_flake' + i, 34, 34, () => { const P = [...Array(6)].map((_, j) => { const a = j / 6 * TAU + i, r = 12 * (0.78 + 0.4 * hash(i * 7 + j)); return [cos(a) * r, sin(a) * r]; }); for (const [c, o] of [[FROST, 3], [SNOW, 0]]) { X.fillStyle = c; X.beginPath(); for (const [x, y] of P) X.lineTo(x, y + o); X.closePath(); X.fill(); } });

  // ---------- Ice: the boulder ----------
  /* A black block of stone and ice with flat sides, a little snow on three of them. It really rolls: ROLL pictures of one turn. The points of a ball with twenty sides, a little uneven. */
  const ROLL = 24, G_ = (1 + Math.sqrt(5)) / 2, POINT = [[-1, G_, 0], [1, G_, 0], [-1, -G_, 0], [1, -G_, 0], [0, -1, G_], [0, 1, G_], [0, -1, -G_], [0, 1, -G_], [G_, 0, -1], [G_, 0, 1], [-G_, 0, -1], [-G_, 0, 1]].map((v, i) => v.map(q => q / hypot(1, G_) * (0.95 + 0.12 * hash(i * 3 + 1)))), SIDE = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]], SNOWY = { 5: 1, 1: 1, 16: 1 };
  const ballS = n => sprite('l_ball' + n, 100, 100, () => {
    const u = -n / ROLL * TAU, cu = cos(u), su = sin(u), T = POINT.map(([x, y, z]) => { const a = x * 0.94 + z * 0.34, b = z * 0.94 - x * 0.34; return [40 * a, 40 * (y * cu - b * su), y * su + b * cu]; }), F = [];
    SIDE.forEach((f, i) => { const [a, b, c] = f.map(k => T[k]), N = [(b[1] - a[1]) * (c[2] - a[2]) * 40 - (b[2] - a[2]) * 40 * (c[1] - a[1]), (b[2] - a[2]) * 40 * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) * 40, (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])], l = hypot(...N) || 1, m = N[0] * (a[0] + b[0] + c[0]) + N[1] * (a[1] + b[1] + c[1]) + N[2] * 40 * (a[2] + b[2] + c[2]) < 0 ? -1 : 1, z = N[2] / l * m; if (z <= 0.02) return; const d = max(0, (N[0] * -0.46 + N[1] * -0.66 + N[2] * 0.6) / l * m); F.push([z, a, b, c, SNOWY[i] ? mix('#86bfe6', SNOW, min(1, 0.15 + d * 1.1)) : mix(INK, '#48567e', d * d * 0.92)]); });
    X.lineJoin = 'round'; F.sort((a, b) => a[0] - b[0]); for (const [, a, b, c, col] of F) { X.fillStyle = X.strokeStyle = col; X.lineWidth = 3; X.beginPath(); X.moveTo(a[0], a[1]); X.lineTo(b[0], b[1]); X.lineTo(c[0], c[1]); X.closePath(); X.fill(); X.stroke(); } });
  const pairS = () => sprite('l_pair', 26, 18, () => { X.fillStyle = WHITE; X.beginPath(); for (const q of [-1, 1]) { X.moveTo(q * 5 + 3.6, 0); X.ellipse(q * 5, 0, 3.6, 4.8, 0, 0, TAU); } X.fill(); X.fillStyle = INK; disc(-4.4, 0.6, 1.7); disc(5.6, 0.6, 1.7); });
  /** The ball: r its radius, a where it rolls, way how far it has come. held: whom it has rolled up. */
  function ball(x, y, r, a, way, held) {
    const th = way / r, n = ((floor(th / TAU * ROLL) % ROLL) + ROLL) % ROLL; X.save(); X.translate(x, y); X.rotate(a - PI / 2);
    const S = held ? held.map((o, i) => { const f = hash(i * 3.7 + 1) * 1.5 - 0.75, u = th - o.at / r + i * 0.9; return [sin(f) * r * 0.98, cos(f) * cos(u) * r * 0.98, -sin(u) * cos(f)]; }) : [];
    X.fillStyle = INK; for (const [px, py] of S) disc(px, py, 7.5); stamp(ballS(n), 0, 0, 0, r / 40); for (const [px, py, z] of S) if (z > 0.05) { disc(px * 0.9, py * 0.9, 8); stamp(pairS(), px * 0.9, py * 0.9, PI / 2 - a, 0.85, 0.85 * min(1, 0.35 + z)); } X.restore(); }
  /** Its lane: pale, a little wider at the far end. What it has pressed already is brighter. */
  const laneS = () => sprite('l_lane', 100, 200, () => { const q = X.createLinearGradient(-50, 0, 50, 0); for (let i = 0; i <= 12; i++) { const v = Math.pow(sin(i / 12 * PI), 1.5); q.addColorStop(i / 12, `rgba(244,252,255,${v.toFixed(3)})`); } X.fillStyle = q; X.fillRect(-51, -101, 102, 202); X.globalCompositeOperation = 'destination-in'; const p = X.createLinearGradient(0, -100, 0, 100); p.addColorStop(0, 'rgba(0,0,0,0)'); p.addColorStop(0.16, INK); p.addColorStop(0.84, INK); p.addColorStop(1, 'rgba(0,0,0,0)'); X.fillStyle = p; X.fillRect(-52, -102, 104, 204); }, 0.4);
  function lane(q) { if (q.free) return; const k = ease(q.t / 0.45), out = q.t - q.T, c = cos(q.a), s = sin(q.a), L = (V.H + 200) / max(0.4, s), l0 = out <= 0 ? -40 : min(L, q.way) - 40, l1 = L * k, m = (l0 + l1) / 2; if (l1 - l0 > 20) alpha(0.25 + 0.06 * sin(q.t * 9) * (out <= 0 ? 1 : 0), () => stamp(laneS(), q.x0 + c * m, q.y0 + s * m, q.a - PI / 2, (q.r0 + 14) / 34, (l1 - l0) / 200)); }

  // ---------- Ice: the avalanche ----------
  const riseS = () => sprite('l_rise', 100, 560, () => { X.scale(1, 5.4); const q = X.createRadialGradient(0, 0, 4, 0, 0, 50); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(0.6, 'rgba(255,255,255,.4)'); q.addColorStop(1, 'rgba(255,255,255,0)'); X.fillStyle = q; disc(0, 0, 50); }, 0.4);
  const powderS = () => sprite('l_powder', 8, 300, () => { const q = X.createLinearGradient(0, -150, 0, 150); q.addColorStop(0, 'rgb(190,226,250)'); q.addColorStop(0.05, 'rgb(190,226,250)'); q.addColorStop(0.3, 'rgba(190,226,250,.75)'); q.addColorStop(1, 'rgba(190,226,250,0)'); X.fillStyle = q; X.fillRect(-4, -150, 8, 300); }, 0.4);
  /** The snow behind the boulders: one bank with round heaps, and a valley at every opening. y: how much lower it lies, z: how large the heaps are, deep: how deep the valleys are. */
  function bank(P, at, y, z, deep, bottom, t) { X.beginPath(); X.moveTo(-60, bottom); X.lineTo(-60, at(0) + y); P.forEach(([a, b], j) => { const n = max(1, Math.round((b - a) / 52)), w = (b - a) / n; if (j) { const e = P[j - 1][1], m = (e + a) / 2, v = at(m) + y + deep; X.bezierCurveTo(e + (m - e) * 0.5, at(e) + y, e + (m - e) * 0.35, v, m, v); X.bezierCurveTo(a - (a - m) * 0.35, v, a - (a - m) * 0.5, at(a) + y, a, at(a) + y); } else X.lineTo(a, at(a) + y); for (let i = 0; i < n; i++) { const x = a + (i + 0.5) * w, u = z * (1.7 + 0.4 * sin(t * 5 + i * 2 + a)); X.bezierCurveTo(a + i * w + 3, at(x) + y - u, a + (i + 1) * w - 3, at(x) + y - u, a + (i + 1) * w, at(x) + y); } }); X.lineTo(V.W + 60, bottom); X.closePath(); X.fill(); }
  /** Boulders side by side from x0 to x1, as high as the avalanche is. f(x, r, i) for each. */
  const row_ = (x0, x1, s, f) => { const n = max(1, Math.round((x1 - x0) / 44)), w = (x1 - x0) / n; for (let i = 0; i < n; i++) f(x0 + (i + 0.5) * w, w * 0.5 * (1.06 + (i && i < n - 1 ? 0.24 * hash(i * 3 + s) : 0)), i); };
  function slide(q, t) {
    const W = V.W, at = x => LANDS.slide.crest(q, x), G = q.gaps.slice().sort((a, b) => a - b), h = q.gw / 2, a0 = X.globalAlpha; if (q.y > V.H * 0.45) { X.globalAlpha = a0 * min(1, q.t * 2) * (0.7 + 0.3 * sin(t * 7)); for (const x of G) stamp(riseS(), x, q.y - 20, 0, q.gw / 100, 1); X.globalAlpha = a0; }
    let x = -34; const P = []; for (const m of [...G, W + 34 + h]) { if (m - h - x > 14) P.push([x, m - h]); x = m + h; }
    const end = Math.round(q.y + 100); X.fillStyle = SNOW; bank(P, at, 34, 24, 44, end, t); X.fillStyle = 'rgb(190,226,250)'; bank(P, at, 50, 24, 42, end, t); X.drawImage(powderS().c, -20, end - 6, W + 40, 320);
    P.forEach(([a, b], j) => row_(a, b, j * 7, (x, r, i) => { const y = at(x) + (i % 2 ? 5 : -3) + 2.5 * sin(t * 9 + i * 1.7 + j); ball(x, y, r * 1.02, -PI / 2, t * 190 + i * 37 + j * 90, null); })); }

  // ---------- Jungle: the flower ----------
  /** One petal, from 0 to 60 along x. */
  const petalS = c => sprite('l_petal' + c, 140, 60, () => { const [a, b] = [[INK, '#272c49'], [ROSE, BLUSH], [LEAF, '#15625f']][c]; X.fillStyle = a; X.beginPath(); X.moveTo(-2, 0); X.bezierCurveTo(8, -26, 38, -25, 62, 0); X.bezierCurveTo(38, 25, 8, 26, -2, 0); X.fill(); X.fillStyle = b; X.beginPath(); X.moveTo(4, 0); X.bezierCurveTo(16, -11, 34, -10, 50, 0); X.bezierCurveTo(34, 10, 16, 11, 4, 0); X.fill(); });
  /* What bites is black, like everything that bites. While it chews it is green and harmless, and only when it is fed for good it blooms in colour. */
  /** fold: 1 the petals lie open, 0 they stand up, -1 they are closed over the mouth. b: how far from the middle they grow. l: how long. */
  function petals(n, a, b, fold, l, w, c, sway) { const s = petalS(c); for (let i = 0; i < n; i++) { const q = a + i / n * TAU + (sway ? sway * sin(V.t * 34 + i * 2) : 0); X.save(); X.translate(cos(q) * b, sin(q) * b); X.rotate(q); X.scale(fold * l / 60, w / 26); X.drawImage(s.c, -s.w / 2, -s.h / 2, s.w, s.h); X.restore(); } }
  function flower(q, t) {
    const { R } = q, u = q.hT, big = 0.9 + 0.05 * min(3, q.fed) + 0.02 * sin(t * 2.2 + q.id), a = q.id * 0.7, pop = spring(min(1, q.t * 2)); X.save(); X.translate(q.x, q.y); X.scale(pop, pop); const flat = R * 0.64 * big;
    stamp(shadeS(), 6, 11, 0, flat * 1.16 / 50);
    if (q.h === 'open' || q.h === 'snap') { const k = q.h === 'snap' ? 1 : clamp(u / q.wait, 0, 1); X.fillStyle = 'rgba(12,12,16,.20)'; disc(0, 0, R); X.fillStyle = 'rgba(12,12,16,.30)'; disc(0, 0, lerp(q.r, R, k * k)); }
    const see = z => stamp(pairS(), 0, 0, 0, z), small = q.r * 1.42 * big;
    if (q.h === 'wait') { const k = 1 + 0.05 * sin(t * 2.6 + q.id); petals(7, a, small * 0.42, 1, small * 0.72 * k, small * 0.5, 0); X.fillStyle = INK; disc(0, 0, small * 0.62); see(0.9); }
    else if (q.h === 'open') { const e = spring(min(1, u * 5)); petals(7, a, small * 0.5, 1, small * lerp(0.72, 0.86, e), small * 0.5, 0, 0.07); X.fillStyle = INK; disc(0, 0, small * 0.72); see(1.05 + 0.05 * sin(t * 40)); }
    else if (q.h === 'snap') { const k = clamp(u / 0.10, 0, 1); petals(7, a, R * 0.45 * k, 1, R * 0.62, R * 0.5, 0); X.fillStyle = INK; disc(0, 0, R * (0.6 + 0.3 * k)); see(1.9); }
    else if (q.h === 'chew') { const m = lerp(0.8, 0.52, ease(u * 4)), sq = 0.09 * sin(u * 26) * (1 - u); X.scale(m * (1 + sq), m * (1 - sq)); X.fillStyle = LEAF; disc(0, 0, R * 0.8); petals(6, a, R * 1.02, -1, R * 1.08, R * 0.56, 2); }
    else { const k = spring(min(1, u * 2.4)); petals(6, a + 0.52, flat * 0.2, 1, R * 0.98 * k, R * 0.5, 1); petals(6, a, flat * 0.16, 1, R * 0.7 * k, R * 0.4, 1); X.fillStyle = AMBER; disc(0, 2, R * 0.27 * k); X.fillStyle = SAND; disc(0, 0, R * 0.25 * k); }
    X.restore(); }
  function log(q, t) {
    const { x, y, L, r } = q, a = x - L, b = x + L, W = V.W; X.fillStyle = 'rgba(10,10,52,.20)'; X.beginPath(); X.roundRect(a + 6, y - r + 17, 2 * L, 2 * r, r); X.fill(); X.fillStyle = INK; X.beginPath(); X.roundRect(a - r * 0.6, y - r, 2 * L + r * 1.2, 2 * r, r); X.fill();
    X.strokeStyle = '#2b6a62'; X.lineCap = 'round'; for (let i = 0; i < 3; i++) { const u = (t * 5.2 + i * 1.05 + q.id) % PI, o = -cos(u) * r, w = sin(u) * 3.4; if (w < 0.5) continue; X.lineWidth = w; const s = hash(i * 3 + q.id), d = min(L, 60) * 0.5; X.beginPath(); X.moveTo(a + 10 + d * s, y + o); X.lineTo(b - 14 - d * (1 - s), y + o); X.stroke(); } /* its bark runs over it: it rolls */
    for (const [e, s] of [[a, -1], [b, 1]]) if (e > 6 && e < W - 6) { X.fillStyle = '#ffcf9a'; X.beginPath(); X.ellipse(e + s * r * 0.28, y, r * 0.46, r * 0.84, 0, 0, TAU); X.fill(); X.strokeStyle = '#d98f52'; X.lineWidth = 2; X.beginPath(); X.ellipse(e + s * r * 0.28, y, r * 0.2, r * 0.42, 0, 0, TAU); X.stroke(); } }

  // ---------- the head of the snake and of the worm: the eyes of our hunters in a smooth round head ----------
  function headOf(x, y, r, a, t, p) {
    X.save(); X.translate(x, y); X.rotate(a); X.fillStyle = INK; X.beginPath(); X.moveTo(-r * 1.4, -r * 0.66); X.bezierCurveTo(-r * 0.7, -r * 1.1, r * 1.02, -r * 1.24, r * 1.04, 0); X.bezierCurveTo(r * 1.02, r * 1.24, -r * 0.7, r * 1.1, -r * 1.4, r * 0.66); X.closePath(); X.fill(); X.rotate(-a);
    let u = p.x - x, v = p.y - y; const l = hypot(u, v) || 1; u /= l; v /= l; const cx = cos(a) * r * 0.22 + u * r * 0.14, cy = sin(a) * r * 0.22 + v * r * 0.12, w = r * 0.29, e = t % 3.7 > 3.58 ? 0.15 : 1; for (const s of [-1, 1]) { X.fillStyle = WHITE; X.beginPath(); X.ellipse(cx + s * r * 0.38, cy, w, w * 1.16 * e, 0, 0, TAU); X.fill(); X.fillStyle = INK; disc(cx + s * r * 0.38 + u * w * 0.36, cy + v * w * 0.42, w * 0.54 * e); } X.restore(); }

  // ---------- Jungle: the great snake ----------
  const scaleS = () => sprite('l_scale', 60, 60, () => { X.fillStyle = '#2f9c78'; X.beginPath(); X.moveTo(0, -20); X.quadraticCurveTo(11, -8, 12, 0); X.quadraticCurveTo(11, 8, 0, 20); X.quadraticCurveTo(-11, 8, -12, 0); X.quadraticCurveTo(-11, -8, 0, -20); X.fill(); });
  function python(q, t, g) {
    const K = LANDS.python, u0 = max(q.head - q.long, -80 - q.y), u1 = min(q.head, V.H + 80 - q.y); if (u1 > u0) { const n = max(3, Math.ceil((u1 - u0) / 22)), A = [], B = []; for (let i = 0; i <= n; i++) { const u = lerp(u0, u1, i / n), [x, y] = K.at(q, u), dx = q.A * q.k * cos(q.k * u + q.ph), l = hypot(dx, 1), r = K.thick(q, u); A.push([x + r / l, y - dx * r / l]); B.push([x - r / l, y + dx * r / l]); }
      const body = () => { X.beginPath(); const L = [...A, ...B.reverse()]; B.reverse(); for (const [x, y] of L) X.lineTo(x, y); X.closePath(); X.fill(); }; X.fillStyle = 'rgba(10,10,52,.20)'; X.save(); X.translate(9, 17); body(); X.restore(); X.fillStyle = INK; body();
      const o = 66; for (let i = Math.ceil((q.head - u1) / o); i <= (q.head - u0) / o; i++) { const u = q.head - i * o; if (i < 1) continue; const [x, y] = K.at(q, u), dx = q.A * q.k * cos(q.k * u + q.ph); stamp(scaleS(), x, y, atan2(1, dx) - PI / 2, K.thick(q, u) / 27 * 0.95); } }
    const [x, y] = K.at(q, q.head); if (y < V.H + 90 && y > -90) { const dx = q.A * q.k * cos(q.k * q.head + q.ph), p = g && g.p || { x, y: y + 50 }; headOf(x, y, q.r * 1.18, atan2(1, dx), t, p); } }

  // ---------- Desert: the whirl ----------
  /** One ring of sand: three long strokes that end thin. 50 its radius. */
  const gyreS = c => sprite('l_gyre' + c, 140, 140, () => { X.fillStyle = c; for (let j = 0; j < 3; j++) { X.beginPath(); const A = [], B = []; for (let i = 0; i <= 22; i++) { const u = i / 22, a = j * TAU / 3 + u * 2.0, w = 5 * Math.pow(sin(u * PI), 0.8), l = 62 - 26 * u; A.push([cos(a) * (l + w), sin(a) * (l + w)]); B.push([cos(a) * (l - w), sin(a) * (l - w)]); } for (const [x, y] of [...A, ...B.reverse()]) X.lineTo(x, y); X.closePath(); X.fill(); } });
  const caughtS = () => sprite('l_caught', 60, 40, () => { X.translate(8, 0); Foe.one('dart', 0, 0, 8, 0, { t: 0.2, mood: 'fear', look: [1, 0] }); });
  const CREAM = '#fff0cc';
  function twister(q, t) {
    const { x, y, r } = q, z = q.R / 78 * spring(min(1, q.t * 1.6)) * (q.to ? min(1, (3.3 - q.t) * 3) : 1), w = q.id, R = 78 * z; alpha(0.30, () => stamp(shadeS(), x, y, 0, R * 1.05 / 62)); if (!Well.sand(x, y, R, t + w)) for (const [k, v, a, o] of [[1, 3.2, 0.42, 0], [0.72, 4.7, 0.55, 1.1], [0.46, 7, 0.7, 2.3]]) alpha(a, () => stamp(gyreS(CREAM), x, y, t * v + w + o, R * k / 62)); X.fillStyle = INK; disc(x, y, r * 1.06); for (let i = 0; i < 9; i++) { const e = t * 7 + i * TAU / 9, m = r * (1.12 + 0.14 * sin(i * 2.4 + t * 5)); X.beginPath(); X.moveTo(x + cos(e) * r, y + sin(e) * r); X.lineTo(x + cos(e - 0.5) * m * 1.22, y + sin(e - 0.5) * m * 1.22); X.lineTo(x + cos(e - 0.62) * r, y + sin(e - 0.62) * r); X.fill(); }
    for (const o of q.held) if (o.x && sin(o.a) < 0) stamp(caughtS(), o.x, o.y, o.a + PI / 2, 1);
    if (!q.bare) stamp(pairS(), x, y, 0, r / 15);
    for (const o of q.held) if (o.x && sin(o.a) >= 0) stamp(caughtS(), o.x, o.y, o.a + PI / 2, 1); }

  // ---------- Desert: the worm ----------
  const segS = () => sprite('l_seg', 70, 70, () => { X.fillStyle = INK; disc(0, 0, 30); }), bandS = () => sprite('l_band', 70, 70, () => { X.fillStyle = INK; disc(0, 0, 30); X.fillStyle = '#a24a22'; X.beginPath(); X.arc(0, 0, 29, PI * 0.60, PI * 1.40); X.arc(12, 0, 31, PI * 1.33, PI * 0.67, true); X.closePath(); X.fill(); });
  /** A hole in the sand with its rim. r: how wide the hole is. up: how much the rim stands up. */
  function burrow(x, y, r, up, front) { if (up <= 0.02) return; const w = (r + 15) * up; X.fillStyle = front === 1 ? AMBER : SAND; if (front === 1) { X.beginPath(); X.ellipse(x, y + 3, w, w * 0.56, 0, 0.12, PI - 0.12); X.ellipse(x, y - 1, max(0, w - 9), max(0, w * 0.56 - 8), 0, PI - 0.1, 0.1, true); X.closePath(); X.fill(); return; } X.fillStyle = CLAY; X.beginPath(); X.ellipse(x, y + 5, w, w * 0.58, 0, 0, TAU); X.fill(); X.fillStyle = SAND; X.beginPath(); X.ellipse(x, y, w, w * 0.56, 0, 0, TAU); X.fill(); if (r > 1) { X.fillStyle = INK; X.beginPath(); X.ellipse(x, y, r * up, r * 0.55 * up, 0, 0, TAU); X.fill(); } }
  function wormLow(q, t) {
    const s = LANDS.worm.head(q), y = q.y, k = clamp(q.t / q.T, 0, 1), end = clamp((s - q.long - q.S) / (q.v * 0.3), 0, 1), off = clamp((s - q.long) / 90, 0, 1); /* where it comes down: a shadow that gets darker, and a ring that fills */
    const T = q.T + q.S / q.v, u = clamp(q.t / T, 0, 1), z = spring(min(1, q.t * 3)) * (1 - end), R = q.r * 1.9 + 8; if (!q.down) { X.fillStyle = 'rgba(70,16,6,.22)'; X.beginPath(); X.ellipse(q.bx, q.by + y, R * z, R * 0.6 * z, 0, 0, TAU); X.fill(); X.strokeStyle = 'rgba(255,240,210,.55)'; X.lineWidth = 5; X.lineCap = 'round'; X.beginPath(); X.ellipse(q.bx, q.by + y, R * z, R * 0.6 * z, 0, 0, TAU); X.stroke(); X.strokeStyle = INK; X.beginPath(); X.ellipse(q.bx, q.by + y, R * z, R * 0.6 * z, 0, -PI / 2, -PI / 2 + TAU * u); X.stroke(); }
    if (off < 1 && !(q.next && s < 0)) burrow(q.ax + (s < 0 ? sin(t * 60) * 1.8 * k : 0), q.ay + y, s < 0 ? q.r * 0.5 * k : q.r + 3, min(1, k * 1.3) * (1 - off)); if (q.down) burrow(q.bx, q.by + y, q.r + 3, 1 - end);
    if (s > 0 && s - q.long < q.S) { const a = clamp((s - q.long) / q.S, 0, 1), b = min(1, s / q.S), p = v => [q.ax + (q.bx - q.ax) * v, q.ay + (q.by - q.ay) * v + y + 6]; X.strokeStyle = 'rgba(70,16,6,.24)'; X.lineCap = 'round'; X.lineWidth = q.r * 1.3; X.beginPath(); X.moveTo(...p(a)); X.lineTo(...p(b)); X.stroke(); } } // its shadow runs along on the sand
  function wormHigh(q, t, g) {
    const s = LANDS.worm.head(q), W = LANDS.worm; if (s <= 0) return; const st = q.r * 0.62, a0 = max(0, s - q.long), b0 = min(q.S, s), first = Math.ceil((s - b0) / st); for (let i = floor((s - a0) / st); i >= first; i--) { const u = s - i * st; if (u < 0 || u > q.S) continue; const [x, y, a] = W.at(q, u), tail = clamp((q.long - i * st) / 130, 0.25, 1); stamp(i % 3 === 2 ? bandS() : segS(), x, y, a, q.r / 30 * tail * (1 + 0.03 * sin(t * 14 - i))); }
    if (s < q.S) { const [x, y, a] = W.at(q, s), p = g && g.p || { x, y: y + 60 }; headOf(x, y, q.r * 1.12, a, t, p); } const y = q.y; if (s - q.long < 0) burrow(q.ax, q.ay + y, q.r + 3, 1, 1); if (q.down && s - q.long < q.S) burrow(q.bx, q.by + y, q.r + 3, 1, 1); }

  // ---------- what flies about ----------
  let P = [], lt = -1; const add = o => { if (P.length > 70) P.shift(); P.push({ t: 0, a: 0, sp: 0, gy: 0, fr: 0, ...o }); };
  const spray = (n, x, y, v, c, o = {}) => { for (let i = 0; i < n; i++) { const a = o.a === undefined ? (i + random() * 0.7) / n * TAU : o.a + (random() - 0.5) * (o.wide || 1), s = v * (0.5 + 0.7 * random()); add({ x: x + cos(a) * (o.r0 || 6), y: y + sin(a) * (o.r0 || 6), vx: cos(a) * s, vy: sin(a) * s - (o.up || 0), gy: o.gy || 0, fr: o.fr === undefined ? 2.4 : o.fr, l: (o.l || 0.5) * (0.75 + 0.5 * random()), r: (o.r || 5) * (0.6 + 0.8 * random()), c: Array.isArray(c) ? c[i % c.length] : c, sp: (random() - 0.5) * 9, a: random() * 6 }); } };
  const puff = (x, y, R, c, l = 0.45) => add({ x, y, vx: 0, vy: 0, l, r: R, c, puff: 1 });
  function fx(e) { switch (e.k) {
    case 'shed': spray(5 + min(6, e.n * 2), e.x, e.y, 330, 'flake', { r: 0.62 + e.r / 90, r0: e.r * 0.5, gy: 260, l: 0.62 }); spray(6, e.x, e.y, 260, SNOW, { r: 5, r0: e.r * 0.6 }); puff(e.x, e.y, e.r + 62, '#ffffff'); break;
    case 'bonk_': spray(5, e.x, e.y, 200, SNOW, { r: 4 }); break;
    case 'rise': for (let i = 0; i < 8; i++) spray(1, V.W * (i + 0.5) / 8, V.H - 60, 260, 'flake', { a: -PI / 2, wide: 0.8, r: 0.6, gy: 560, l: 0.8, fr: 0.4 }); break;
    case 'snap': spray(e.n ? 7 : 4, e.x, e.y, 210, [LEAF, ROSE], { r: 4.4, r0: e.r * 0.9, l: 0.4 }); break;
    case 'bloom': spray(10, e.x, e.y, 230, [BLUSH, SAND, ROSE], { r: 5, up: 60, gy: 240, l: 0.8 }); puff(e.x, e.y, 110, '#fff0c8', 0.6); break;
    case 'fling': spray(4, e.x, e.y, 200, [SAND, AMBER], { a: e.a + PI, wide: 1, r: 4, l: 0.34 }); break;
    case 'wormUp': case 'wormIn': spray(e.r > 18 ? 12 : 6, e.x, e.y, e.r > 18 ? 300 : 190, [SAND, AMBER, CLAY], { r: e.r > 18 ? 7.5 : 4.6, up: e.r > 18 ? 210 : 120, gy: 720, l: 0.7, fr: 0.8, r0: e.r }); puff(e.x, e.y, e.r * (e.k === 'wormIn' ? 3.4 : 2.2), SAND, 0.4); break; } }
  const haloS = c => sprite('l_halo' + c, 200, 200, () => { const [r, g, b] = rgb(c), q = X.createRadialGradient(0, 0, 20, 0, 0, 98); q.addColorStop(0, `rgba(${r},${g},${b},0)`); q.addColorStop(0.72, `rgba(${r},${g},${b},.5)`); q.addColorStop(1, `rgba(${r},${g},${b},0)`); X.fillStyle = q; disc(0, 0, 98); }, 0.4);
  function bits(dt, go) { let n = 0; const a0 = X.globalAlpha; for (const q of P) { q.t += dt; if (q.t >= q.l) continue; P[n++] = q; q.x += q.vx * dt; q.y += q.vy * dt + go * 0.6; q.vy += q.gy * dt; const z = max(0, 1 - q.fr * dt); q.vx *= z; q.vy *= z; q.a += q.sp * dt; const k = q.t / q.l; if (q.puff) { X.globalAlpha = a0 * (1 - k); stamp(haloS(q.c), q.x, q.y, 0, q.r * ease(k * 1.2) / 90 + 0.05); X.globalAlpha = a0; } else if (q.c === 'flake') stamp(flakeS(floor(q.r * 97) % 3), q.x, q.y, q.a, q.r * min(1, (1 - k) * 2.6)); else stamp(beadS(q.c), q.x, q.y, 0, q.r / 6 * min(1, (1 - k) * 2)); } P.length = n; }

  // ---------- all of them ----------
  const low = (g, t) => { if (!g.perils) return; for (const q of g.perils) if (q.kind === 'ball') { lane(q); if (q.t > q.T) stamp(shadeS(), q.x + 9, q.y + 15, 0, q.r * 1.12 / 50); } for (const q of g.perils) if (q.kind === 'trap') flower(q, t); else if (q.kind === 'log') log(q, t); else if (q.kind === 'worm') wormLow(q, t); };
  const high = (g, t, dt) => { if (g.perils) for (const q of g.perils) { if (q.kind === 'ball' && q.t > q.T - 0.02) ball(q.x, q.y, q.r, q.a, q.way, q.held); else if (q.kind === 'twister') twister(q, t); else if (q.kind === 'python') python(q, t, g); else if (q.kind === 'worm') wormHigh(q, t, g); else if (q.kind === 'slide') slide(q, t); } if (t < lt) P = []; lt = t; if (P.length) bits(min(dt, 0.05), (g.vy || 0) * min(dt, 0.05)); };
  /** A thing alone. x, y: the middle of what is black, r: how large it is, a: where it goes. o.flat: one flat colour. */
  function one(kind, x, y, r, a = PI / 2, o = {}) {
    if (!LANDS[kind]) return false; const t = o.t || 0; X.save(); if (o.flat) { X.fillStyle = o.flat; disc(x, y, r); X.restore(); return true; }
    if (kind === 'ball') ball(x, y, r, a, 40 + t * 6, null); else if (kind === 'python' || kind === 'worm') { const L = o.look || [cos(a), sin(a)]; if (r > 40) { X.strokeStyle = INK; X.lineCap = 'round'; X.lineWidth = r * 1.8; X.beginPath(); X.moveTo(x, y); X.quadraticCurveTo(x - cos(a) * r * 3, y - sin(a) * r * 3, x - cos(a) * r * 9 + sin(a) * r * 2, y - sin(a) * r * 9 - cos(a) * r * 2); X.stroke(); } headOf(x, y, r * 1.05, a, t, { x: x + L[0] * 90, y: y + L[1] * 90 }); }
    else if (kind === 'log') { X.translate(x, y); X.scale(r / 14, r / 14); log({ x: 0, y: 0, L: 46, r: 14, id: 1 }, t * 0.2); }
    else if (kind === 'trap') { X.translate(x, y); const z = r / 62; X.scale(z, z); X.fillStyle = INK; petals(7, 0.3, 28, 1, 42, 32, 0, 0.02); X.fillStyle = INK; disc(0, 0, 44); stamp(pairS(), 0, 0, 0, 2.4); }
    else if (kind === 'twister') { const z = r / 15; X.translate(x, y); X.scale(z, z); twister({ x: 0, y: 0, r: 15, R: 60, t: 9, id: 0, held: [], bare: 1 }, t); }
    else { X.translate(x, y); const z = r / 26; X.scale(z, z); for (const q of [-1, 1, 0]) ball(q * 36, q ? 5 : 0, 25, a, t * 60 + q * 40, null); }
    X.restore(); return true; }
  /** What a place needs, one small picture each: Uni.warm paints them one by one before they are seen. */
  const warm = k => ({ frost: [shadeS, laneS, powderS, riseS, pairS, ...Array.from({ length: 24 }, (_, i) => () => ballS(i))], wild: [shadeS, scaleS, () => petalS(1), () => petalS(2), () => petalS(0), pairS], dune: [bandS, segS, shadeS, caughtS, pairS, () => gyreS(CREAM), ...Well.warmDune()] }[k] || []);
  /** For ready.js: everything that can come in this place, at once, where it can be seen. */
  function show(g) { const { W, H, place } = g, y = H * 0.4; if (place === 'frost') { g.peril({ y: 80, T: 0 }); g.peril({ kind: 'slide', T: 0.5, gaps: [W * 0.3, W * 0.7] }); } if (place === 'wild') { for (const h of ['open', 'snap', 'bloom']) g.peril({ x: W * 0.5, y, h }); g.peril({ kind: 'log', x: 60, y: 120, L: 90 }); g.peril({ kind: 'python', head: H * 0.5 }); } if (place === 'dune') { g.peril({ y: 160, t: 1 }); g.peril({ kind: 'worm', ax: 50, ay: y + 150, bx: W - 60, by: y + 150, T: 0.1 }); } }
  return { low, high, one, fx, warm, show, reset() { P = []; } };
})();
