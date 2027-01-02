"use strict";
/* Small live scenes that show what a boost or a character does. They run on the real rules (Drift) with a finger that follows a path, so they can never show something the game does not do.
   Positions are in stage units: 0, 0 is the middle of the stage and 1 is almost its edge. path: [second, x, y]. at: [second, what happens]. tap: the second of the double tap (the hand of the scene shows both taps just before it).
   Every scene tells one story in about four seconds: they come after you, you do one thing, look what happens. */
const Demo = (() => {
  const UP_ = -Math.PI / 2, TOP = Math.PI / 2;
  const line = (t, x, y, a, n = 5, v = 270) => [t, s => { for (let i = 0; i < n; i++) s.dart(x - Math.cos(a) * i * 0.24, y - Math.sin(a) * i * 0.24, a, v); }];
  const row = (t, y, xs, v) => [t, s => xs.forEach(x => s.dart(x, y, TOP, v))], round = (n, r, x, y, f) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU + 0.35; return f(x + Math.cos(a) * r, y + Math.sin(a) * r, a + Math.PI, i); });
  const hunt = (t, list, o) => [t, s => list.forEach(([x, y, v], i) => s.hunt((o && o.kind) || 'chase', x, y, v || 150, { late: i, ...o }))];
  const pins = (t, x, v = 250) => [t, s => { for (let r = 0; r < 3; r++) for (let i = 0; i <= r; i++) s.dart(x + (i - r / 2) * 0.23, -1.05 - r * 0.2, TOP, v); }];
  const lies = (x, y) => [0, s => { s.g.orbs.push({ k: s.k, ...s.at(x, y), t: 0.3, life: 1e9 }); }]; // the boost waits here
  const blast = (t, x, y, T) => [t, s => { const q = s.at(x, y); s.g.booms.push({ x: q.x, y: q.y, v: 0, t: 0, T, R: 0.3 * s.u, done: false, at: s.g.t }); }]; // a round thing that blows up after T seconds
  const shooter = (s, x, y, T) => { const q = s.at(x, y); let d = s.g.darts.find(d => d.kind === 'spit' && !d.gone && Math.abs(d.tx - q.x) < 9); if (!d) { d = s.g.spit(q.x, q.y, { shots: 3, rounds: 9 }); d.x = q.x; d.y = q.y; d.r0 = 12; d.in = true; d.h = 'aim'; d.a = TOP; } d.hD = T; d.hT = Math.max(0, d.hT); }; // one that shoots, again every T seconds
  /* The boosts. chase: from this second the finger runs after what is nearest. twin: the way of the double. */
  const O = {
    rush: { len: 4.4, path: [[0, 0, 0.72], [0.35, 0, 0.72], [0.9, 0, 0.12], [1.5, -0.42, 0.3], [2.1, 0.4, 0.2], [2.7, -0.3, 0.32], [3.3, 0.3, 0.24], [4.4, 0, 0.3]],
      at: [lies(0, 0.1), hunt(0, [[-0.7, -0.75, 120], [0.72, -0.7, 120]]), ...[0, 1, 2, 3, 4, 5, 6].map(i => [1 + i * 0.38, s => { const x = [-0.35, -0.2, 0.3, 0.3, -0.1, -0.2, 0.2][i]; for (const q of [-1, 0, 1]) s.dart(x + q * 0.26, -1.15 - Math.abs(q) * -0.16, TOP, 420); }]), [2.3, s => s.wall(-1.15, 0.9, 0.2, 380)]] },
    /* it cuts on the way out and on the way back, and it comes back to where you are now */
    boomer: { len: 5, path: [[0, 0, 0.76], [0.4, 0, 0.7], [0.95, 0, 0.42], [1.5, -0.35, 0.46], [2.3, -0.42, 0.4], [3, 0.38, 0.5], [3.8, 0.42, 0.42], [4.4, 0, 0.46], [5.1, 0, 0.46]],
      at: [lies(0, 0.44), hunt(0, [[-0.7, -0.75, 74], [0.72, -0.7, 74], [0, -0.95, 66]]), row(1.3, -1.1, [-0.55, 0, 0.5], 130), hunt(1.9, [[-1.0, -0.4, 100], [0.95, -0.8, 110]]), row(2.6, -1.1, [-0.1, 0.35, 0.75], 140), hunt(3.2, [[1.0, -0.2, 110], [-0.4, -1.0, 120]]), row(3.6, -1.1, [-0.5, 0, 0.5], 150)] },
    /* two small guns: it comes at you, you sweep, they pop */
    gun: { len: 5.2, flow: 1, path: [[0, 0, 0.84], [0.45, 0, 0.78], [1, 0, 0.62], [1.7, -0.42, 0.6], [2.5, 0.42, 0.6], [3.3, -0.3, 0.62], [4.1, 0.36, 0.6], [5.3, 0, 0.62]],
      at: [lies(0, 0.62), hunt(0, [[-0.6, -0.55, 40], [0.6, -0.6, 40], [0, -0.85, 36]]), row(0.3, -1.1, [-0.6, -0.3, 0, 0.3, 0.6], 105), row(1.2, -1.1, [-0.7, -0.4, -0.1], 130), hunt(1.5, [[0.9, -0.5, 80], [-0.9, -0.7, 80]]), row(1.9, -1.1, [0.05, 0.35, 0.65], 130), row(2.5, -1.1, [-0.6, -0.2, 0.2], 135), hunt(2.8, [[0.8, -0.9, 90], [-0.9, -0.4, 80]]), row(3.2, -1.1, [-0.2, 0.2, 0.6], 135), row(3.8, -1.1, [-0.6, -0.2, 0.2, 0.6], 135)] },
    /* you touch them, they hook on, the row swings through the others, and then they race away */
    train: { len: 6.2, flow: 1, path: [[0, 0, 0.72], [0.45, 0, 0.66], [0.95, -0.1, 0.3], [1.5, -0.45, 0.02], [2.05, 0.05, -0.3], [2.6, 0.5, 0], [3.15, 0.1, 0.34], [3.7, -0.45, 0.1], [4.25, 0, -0.1], [4.8, 0.2, 0.25], [6.3, 0.1, 0.5]],
      at: [lies(0, 0.48), [0, s => [[-0.14, 0.12], [-0.34, -0.02], [-0.3, -0.24], [0.05, -0.34], [0.34, -0.22], [0.52, 0.04], [0.36, 0.26]].forEach(([x, y], i) => s.hunt('chase', x, y - 0.1, 9, { late: i }))], row(1.5, -1.1, [-0.6, 0.6], 120), hunt(1.9, [[-0.95, 0.5, 90], [0.95, 0.5, 90]]), row(2.5, -1.1, [-0.5, 0, 0.5], 125), hunt(3, [[0.95, 0.2, 100], [-0.95, -0.4, 95]]), row(3.4, -1.1, [-0.2, 0.3], 125), row(4, -1.1, [-0.6, -0.1, 0.5], 110), [4.6, s => { s.g.on.train = 0.01; }], row(4.5, -1.1, [-0.35, 0.3, 0.7], 110)] },
    big: { len: 4.9, path: [[0, 0, 0.74], [0.4, 0, 0.66], [1.2, 0, 0.42], [1.75, 0, -0.05], [2.3, -0.36, 0.4], [2.85, -0.36, -0.06], [3.4, 0.38, 0.38], [3.95, 0.38, -0.08], [5, 0, 0.3]],
      at: [lies(0, 0.4), hunt(0, [[-0.7, -0.75, 80], [0.72, -0.7, 80]]), pins(0.95, 0), pins(2.0, -0.36), pins(3.1, 0.38)] },
    /* from head to head, each jump higher, and one heavy landing */
    stomp: { len: 5.6, flow: 1, path: [[0, 0, 0.8], [0.45, 0, 0.72], [0.85, 0, 0.5], [1.2, -0.05, 0.36], [1.85, -0.42, 0.14], [2.5, 0.12, -0.12], [3.15, 0.46, 0.14], [3.8, 0, 0.3], [5.7, 0, 0.3]],
      at: [lies(0, 0.52), [0, s => [[-0.05, -0.02, 30], [-0.44, -0.3, 30], [0.14, -0.72, 34], [0.5, -0.66, 42]].forEach(([x, y, v], i) => s.dart(x, y, TOP, v * 1.2))], hunt(1.5, [[-0.95, 0.5, 60], [0.95, -0.5, 70]]), row(2, -1.1, [-0.2, 0.15, 0.5], 110), hunt(2.9, [[-0.8, 0.1, 70], [0.8, 0.5, 70], [0.2, -0.7, 60]]), [3.35, s => { s.g.on.stomp = Math.min(s.g.on.stomp, 0.5); }]] },
    /* one comes too fast: you are hit, and time runs back */
    rewind: { len: 4.9, flow: 1, path: [[0, 0, 0.8], [0.45, 0, 0.72], [0.95, 0, 0.5], [1.5, -0.4, 0.2], [2.1, -0.1, -0.1], [2.5, 0.25, 0], [2.9, 0.2, 0.2], [3.6, -0.2, 0.15], [5, 0, 0.3]],
      at: [lies(0, 0.52), hunt(0, [[-0.75, -0.75, 24]]), [1.2, s => s.hunt('chase', 0.95, -0.5, 150)], row(1.5, -1.1, [-0.1, 0.45], 110), row(3, -1.1, [-0.6, 0.6], 130)] },
    bolt: { len: 4.2, path: [[0, 0, 0.72], [0.4, 0, 0.66], [1, 0, 0.16], [1.8, -0.2, 0.26], [2.8, 0.2, 0.2], [4.4, 0, 0.3]],
      at: [lies(0, 0.12), hunt(0, [[-0.85, -0.65, 80], [0.85, -0.6, 80], [0, -0.95, 74]]), hunt(1.4, [[-0.98, 0.1, 110], [0.98, 0.3, 110]]), row(1.7, -1.05, [-0.5, 0, 0.5], 150), hunt(2.4, [[0.6, -0.95, 120], [-0.6, -0.95, 120]]), row(2.7, -1.05, [-0.3, 0.3], 190), hunt(3, [[-0.95, -0.4, 130], [0.95, -0.2, 130]])] },
    decoy: { len: 4.1, path: [[0, -0.1, 0.72], [0.45, -0.1, 0.66], [1.05, -0.3, 0.3], [1.7, -0.62, 0.52], [3, -0.66, 0.6], [4.8, -0.5, 0.6]], twin: [[0, -0.3, 0.3], [0.7, 0.35, 0.08], [1.4, 0.56, -0.32], [2.1, 0.1, -0.5], [2.8, -0.12, -0.1], [3.8, 0.5, 0.05]],
      at: [lies(-0.3, 0.26), hunt(0, [[-0.85, -0.5, 125], [0.1, -0.85, 125], [0.85, -0.3, 125]]), hunt(1.6, [[0.95, 0.5, 170], [0.9, -0.85, 165]]), hunt(2.3, [[-0.9, -0.8, 170]])] },
    /* wide curves: the ball flies out, and what it hits hard flies on */
    swing: { len: 4.6, path: [[0, 0, 0.74], [0.4, 0, 0.66], [0.9, 0, 0.16], [1.25, -0.4, 0.05], [1.6, 0.4, 0.0], [1.95, -0.4, 0.12], [2.3, 0.42, 0.08], [2.7, -0.3, -0.1], [3.1, 0.4, 0.05], [3.5, -0.35, 0.12], [3.9, 0.3, 0.05], [4.7, 0, 0.2]],
      at: [lies(0, 0.12), hunt(0, [[-0.85, -0.65, 78], [0.85, -0.6, 78], [0, -0.95, 72]]), hunt(1.3, [[-1.0, 0.1, 110], [1.0, 0.35, 110], [0.5, -1.0, 110]]), row(1.6, -1.1, [-0.5, 0, 0.45], 150), hunt(2.3, [[-0.8, -0.9, 120], [1.0, -0.3, 120], [-1.0, 0.6, 120]]), row(2.8, -1.1, [-0.6, -0.1, 0.5], 160)] },
    bombs: { len: 4.6, path: [[0, -0.5, 0.74], [0.4, -0.5, 0.64], [0.9, -0.5, 0.36], [1.7, -0.45, -0.4], [2.5, 0.4, -0.5], [3.4, 0.5, 0.2], [4.7, 0.1, 0.5]],
      at: [lies(-0.5, 0.32), hunt(0.7, [[-1.0, 0.75, 135], [-0.2, 1.0, 130], [-0.7, 1.0, 125]]), hunt(1.5, [[-1.05, 0.4, 150], [0.1, 0.95, 140]]), hunt(2.3, [[-1.05, -0.2, 160], [-0.9, -0.9, 160], [-0.4, 0.8, 160]]), hunt(3, [[-0.6, -0.9, 170], [0, -1.05, 170], [1.05, -0.8, 165]])] },
    /* they run round it and tip over the edge, one gulp after the other. At the end it gives back what it has: coins */
    hole: { len: 5.7, path: [[0, 0, 0.8], [0.4, 0, 0.74], [1, 0, 0.5], [2, -0.4, 0.62], [3.2, 0.4, 0.62], [4.4, 0, 0.6], [4.9, 0, 0.3], [5.8, 0, 0.2]],
      at: [lies(0, 0.48), hunt(0, [[-0.8, -0.6, 66], [0.8, -0.6, 66], [0, -0.95, 60]]), [0.8, s => round(5, 1.12, 0, -0.2, (x, y, a) => s.dart(x, y, a + 0.5, 60))], hunt(1.7, [[-1.05, -0.2, 110], [1.05, -0.5, 110]]), row(2.2, -1.1, [-0.5, 0.5], 120), hunt(2.7, [[-1.05, 0.1, 130], [0.3, -1.05, 130]]), [4.35, s => { s.g.on.hole = 0.01; }]] },
    wind: { len: 4.4, path: [[0, 0, 0.74], [0.4, 0, 0.66], [0.95, 0, 0.24], [1.3, -0.5, 0.05], [1.65, 0.45, -0.05], [2, -0.4, -0.2], [2.4, 0.4, 0.2], [2.8, -0.45, 0.15], [3.2, 0.4, -0.1], [3.6, -0.2, 0.2], [4.5, 0, 0.3]],
      at: [lies(0, 0.2), hunt(0, [[-0.9, -0.5, 74], [0.9, -0.55, 74], [0, -0.95, 68]]), hunt(1.2, [[-1.05, 0.4, 120], [1.05, 0.3, 120]]), hunt(2, [[-0.5, -1.05, 140], [0.6, -1.05, 140]]), row(2.6, -1.1, [-0.6, -0.1, 0.4], 160)] },
    crowd: { len: 4.4, path: [[0, 0, 0.74], [0.4, 0, 0.66], [1, 0, 0.2], [2, -0.3, 0.1], [3, 0.3, 0.25], [4.5, 0, 0.3]],
      at: [lies(0, 0.16), hunt(0, [[-0.9, -0.6, 70], [0.9, -0.6, 70], [0, -0.98, 66]]), hunt(1.4, [[-1.05, 0, 100], [1.05, 0.2, 100], [0.4, -1.05, 100]]), hunt(2, [[-0.7, -1.05, 120], [1.05, -0.5, 120]]), row(2.5, -1.1, [-0.6, -0.1, 0.4], 150), hunt(3, [[-1.05, 0.5, 120], [1.05, 0.4, 120], [0, -1.05, 120]])] },
    /* a slow sweep from left to right and back: whatever stands above is gone */
    beam: { len: 4.6, path: [[0, 0, 0.78], [0.4, 0, 0.72], [0.9, -0.3, 0.55], [1.7, -0.55, 0.5], [2.8, 0.6, 0.5], [3.9, -0.5, 0.5], [4.7, 0, 0.55]],
      at: [lies(-0.1, 0.62), hunt(0, [[-0.8, -0.8, 62], [0, -0.95, 58], [0.8, -0.8, 62]]), ...[0, 1, 2, 3, 4].map(i => row(0.7 + i * 0.7, -1.12, i % 2 ? [-0.7, -0.25, 0.25, 0.7] : [-0.5, 0, 0.5], 120)), hunt(1.8, [[-0.6, -1.05, 96], [0.7, -1.05, 96]]), [2.2, s => s.wall(-1.1, -0.75, 0.3, 110)]] },
  };
  /* The characters: they come from all sides, nothing can be done any more, two taps, and the power. */
  const hold = (t, x, y, more) => [[0, x, y + 0.2], [t - 0.85, x, y], [t + 0.15, x, y], ...more], tap = t => [[0, s => { s.g.pw = 1; }], [t, s => { s.g.pw = 1; s.g.use(); }]];
  const C = {
    dot: { len: 3.6, tap: 1.1, path: hold(1.1, 0, 0.45, [[2.4, 0.1, 0.4], [3.7, 0, 0.45]]), at: [...tap(1.1), hunt(0, [[-0.8, -0.1, 46], [-0.5, -0.75, 44], [-0.02, -0.35, 40], [0.35, -0.85, 44], [0.82, -0.3, 46], [0.6, 0.35, 40]], { w: 3 })] },
    fire: { len: 4.4, tap: 1.2, path: [[0, -0.5, 0.75], [0.6, -0.5, 0.62], [1.3, -0.36, 0.42], [1.8, 0.45, 0.3], [2.3, 0.4, -0.35], [2.9, -0.5, -0.38], [3.5, -0.3, 0.3], [4.4, 0.1, 0.4]], at: [...tap(1.2), hunt(0, [[-0.95, -0.3, 118], [-0.3, -0.8, 112], [0.5, -0.8, 108]]), blast(0.5, 0.05, 0.36, 1.9), blast(0.8, 0.42, -0.05, 2.1), blast(1.3, -0.06, -0.37, 2.1), hunt(0.9, [[0.95, 0.75, 150], [-0.95, 0.4, 150]], { w: 3 }), row(1.1, -1.05, [-0.6, 0, 0.6], 105), hunt(1.8, [[-0.9, 0.7, 170], [0.9, -0.8, 160]], { w: 3 })] },
    water: { len: 4.2, tap: 1.75, path: hold(1.75, 0, 0.6, [[2.9, 0, 0.6], [3.6, 0.25, 0.45], [4.4, 0, 0.5]]), at: [...tap(1.75), [0, s => { for (const q of [-1, 1]) shooter(s, q * 0.5, -0.66, 1.5); }], row(0.9, -1.1, [-0.12, 0.14], 96)] },
    stone: { len: 4, tap: 1.4, path: hold(1.4, 0, 0.1, [[2.9, 0, 0.1], [4.1, 0, 0.35]]), at: [...tap(1.4), hunt(0, [[-0.8, -0.55, 54], [0.82, -0.45, 54], [0.02, -0.95, 58]], { shell: 1, w: 3 }), hunt(0, [[-0.95, 0.35, 54], [0.9, 0.5, 54]], { w: 3 }), hunt(1.3, [[-0.35, -1.05, 120], [0.45, -1.05, 120]], { shell: 1, w: 3 })] },
    gilt: { len: 4.2, tap: 1.4, path: hold(1.4, 0, 0.15, [[2, -0.25, -0.1], [2.8, 0.3, -0.05], [3.6, 0, 0.3], [4.4, 0, 0.3]]), at: [...tap(1.4), [0, s => round(7, 1.05, 0, 0.15, (x, y) => s.hunt('chase', x, y, 60))], hunt(1.3, [[-0.9, -0.8, 130], [0.9, -0.8, 130], [0, -1, 130]]), row(1.5, -1.1, [-0.6, -0.2, 0.2, 0.6], 120)] },
    ice: { len: 4.1, tap: 1.4, path: hold(1.4, 0, 0.1, [[2.8, 0, 0.1], [3.4, 0.15, 0.25], [4.2, 0, 0.3]]), at: [...tap(1.4), [0, s => [[-0.95, 0.1], [0.95, 0.2], [-0.5, 0.95], [0.5, 0.95]].forEach(([x, y]) => s.hunt('chase', x, y, 52))], ...[0, 1, 2].map(i => [0.6 + i * 0.6, s => s.wall(-1.1, i % 2 ? -0.5 : 0.5, 0.34, 120)])] },
    slime: { len: 6.2, tap: 1.2, path: hold(1.2, 0, 0.1, [[2, -0.2, 0.2], [2.8, 0.1, 0.1], [3.6, 0, 0.1], [6.3, 0, 0.12]]), at: [...tap(1.2), [0, s => round(6, 1.02, 0, 0.1, (x, y) => s.hunt('chase', x, y, 62))], [2.0, s => { s.g.act = Math.min(s.g.act, 1.2); }], [3.0, s => { s.g.darts = []; s.hunt('chase', 0.95, -0.75, 130, { w: 3 }); }]] },
    iron: { len: 5, tap: 1.2, path: [[0, 0, 0.5], [0.5, 0, 0.34], [1.35, 0, 0.34], [2.2, 0, 0.3], [2.7, 0, -0.34], [3.3, 0.02, -0.4], [3.9, 0.05, 0.3], [5.1, 0, 0.35]], at: [...tap(1.2), [0, s => { const q = s.at(0, -0.62), d = s.g.dart(q.x, q.y, TOP, 1, 26, { kind: 'king', h: 'hunt', hT: 9, hp: 4, hpMax: 5, hurt: 0, spitT: 99, id: 99, w: 0.1, in: true }); d.r0 = 26; s.g.seek = () => false; s.g.jewel = s.g.present = () => {}; }], hunt(0, [[-0.95, -0.05, 60], [0.95, 0.0, 60], [-0.95, 0.6, 62], [0.95, 0.65, 62], [-0.3, 1.05, 50], [0.35, 1.05, 50]])] },
    mercury: { len: 5, tap: 1.45, path: [[0, -0.55, 0.75], [0.8, -0.55, 0.6], [1.5, -0.3, 0.5], [2.2, -0.2, 0.42], [3, 0.1, 0.4], [3.8, -0.2, 0.3], [5.1, 0, 0.35]], at: [...tap(1.45), [0, s => { const g = s.g, W_ = [], n = 220; for (let i = 0; i < n; i++) { const u = i / n, a = 0.5 - u * 6.6, q = s.at(0.25 + Math.cos(a) * (0.5 + 0.28 * u), -0.28 + Math.sin(a) * (0.34 + 0.22 * u)); W_.push([q.x, q.y]); } const [x, y] = W_[0]; g.wave.breath = false; g.present = () => {}; g.long = { x, y, a: Math.atan2(y - W_[4][1], x - W_[4][0]), way: W_, n: 17, t: 1.3, h: 'hunt', s: 74, segs: [], cut: 0 }; }], row(0.6, -1.1, [-0.7, -0.35], 90), hunt(2.4, [[-0.95, -0.6, 130], [-0.95, 0.5, 120]], { shell: 1, w: 3 })] },
    diamond: { len: 5.2, tap: 1.4, path: hold(1.4, 0, 0.35, [[2.8, 0, 0.35], [4, 0, 0.3], [5.3, 0, 0.3]]), at: [...tap(1.4), hunt(0, [[-0.7, -0.6, 50], [0.7, -0.6, 50], [0, -0.95, 56]], { shell: 1 }), hunt(0, [[-0.35, -0.95, 54], [0.38, -0.95, 54], [-0.9, 0, 40], [0.9, 0, 40]]), blast(0.6, -0.42, -0.2, 2.2), blast(0.9, 0.45, -0.3, 2.2), [1.1, s => s.wall(-1.1, -0.7, 0.3, 120)], hunt(1.9, [[-0.6, -1.05, 110], [0.1, -1.1, 110], [0.65, -1.05, 110]], { shell: 1 }), hunt(2.5, [[-0.4, -1.05, 120], [0.4, -1.05, 120]])] },
  };
  const ZOOM = 1.35; let id = '', cur = null; void UP_;
  function make(kind, k, W, H, box) {
    const D = (kind === 'orb' ? O : C)[k], cx = W / 2, cy = (box.y0 + box.y1) / 2, u = Math.min(W * 0.42, (box.y1 - box.y0) * 0.47) / ZOOM, g = new Drift(W, H, { demo: true, pool: KEYS, pal: kind === 'pal' ? k : S.pal, up: S.up[kind === 'pal' ? k : S.pal], steps: S.lv }), pace = v => v * u / 173; if (kind === 'orb') g.pw = 0; { const h = (box.y1 - box.y0) / 2 / ZOOM - 4, w = W * 0.465 / ZOOM; g.box = { x0: cx - w, x1: cx + w, y0: cy - h, y1: cy + h }; }
    const s = { g, t: 0, i: 0, dx: 0, dy: 0, D, k, u, list: D.at.slice().sort((a, b) => a[0] - b[0]), at: (x, y) => ({ x: cx + x * u, y: cy + y * u }), dart(x, y, a, v) { const q = s.at(x, y), d = g.dart(q.x, q.y, a, pace(v) * 1.35, 7.5, { in: true }); d.r0 = d.r; return d; }, wall(y, gap, gw, v) { g.walls.push({ y: cy + y * u, gap: cx + gap * u, gw: gw * u, v: pace(v) * 1.35 }); },
      hunt(kind, x, y, v, more) { const q = s.at(x, y), a = Math.atan2(g.p.y - q.y, g.p.x - q.x); v = pace(v) * 1.35; const d = g.hunt(kind, q.x, q.y, { in: true, s: v, a, vx: Math.cos(a) * v, vy: Math.sin(a) * v, hD: 9, w: 2.4, ...more }); d.r0 = d.r; return d; } };
    /* A boost is taken as in a run, only without what it would throw in from outside the stage. */
    g.take = o => { g.orbs = []; g.last = k; g.on[k] = g.full[k] = 99; g.bites = 0; if (k === 'decoy') g.twin = { x: g.p.x, y: g.p.y, a: UP_, t: 0 }; g.begin(k); g.zapT = 0.3; if (k === 'hole') g.hole = { ...s.at(0, -0.28), t: 0, r: 34, n: 0, gulp: 0 }; s.took = s.t; g.ev.push({ k: 'orb', orb: k, x: o.x, y: o.y }); };
    Object.assign(g.p, s.at(D.path[0][1], D.path[0][2])); return s;
  }
  /* flow: one round line through all points, without a stop at each of them */ const where = (P, t, flow) => { let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; const a = P[i], b = P[i + 1], k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1); if (flow) { const T = b[0] - a[0], o = P[i - 1] || a, n = P[i + 2] || b, k2 = k * k, k3 = k2 * k; return [1, 2].map(j => { const m = (b[j] - o[j]) / (b[0] - o[0]) * T, q = (n[j] - a[j]) / (n[0] - a[0]) * T; return (2 * k3 - 3 * k2 + 1) * a[j] + (k3 - 2 * k2 + k) * m + (3 * k2 - 2 * k3) * b[j] + (k3 - k2) * q; }); } const e = k * k * (3 - 2 * k); return [lerp(a[1], b[1], e), lerp(a[2], b[2], e)]; };
  const nearest = g => { let b = null, m = 1e9; for (const d of g.darts) { const q = Math.hypot(d.x - g.p.x, d.y - g.p.y); if (q < m) { m = q; b = d; } } return b; };
  /** One small moment of the scene. */
  function tick(c, d, box) {
    const { g, D } = c, mid = (box.y0 + box.y1) / 2, half = (box.y1 - box.y0) / 2 / ZOOM; if (g.rw) { /* the finger goes back with the time */ const t1 = c.hitT || (c.hitT = c.t); g.step(d); if (g.rw) c.t = t1 - g.rw.back; return; } c.hitT = 0; c.t += d; while (c.i < c.list.length && c.list[c.i][0] <= c.t) c.list[c.i++][1](c);
    const [x, y] = where(D.path, c.t, D.flow); let q = c.at(x, y); q.x += c.dx; q.y += c.dy; if (D.chase && c.t > D.chase) { q = { ...g.p }; const n = nearest(g); if (n) { const h = Math.hypot(n.x - g.p.x, n.y - g.p.y) || 1, v = Math.min(h, 235 * d); q = { x: clamp(g.p.x + (n.x - g.p.x) / h * v, V.W / 2 - 0.86 * c.u, V.W / 2 + 0.86 * c.u), y: Math.max(g.p.y + (n.y - g.p.y) / h * v, mid - half + 30) }; } }
    const twin = () => { if (!g.twin || !D.twin) return; const [a, b] = where(D.twin, c.t - c.took), z = c.at(a, b), t = g.twin; if (Math.hypot(z.x - t.x, z.y - t.y) > 0.05) t.a = Math.atan2(z.y - t.y, z.x - t.x); t.x = z.x; t.y = z.y; };
    g.move(q.x - g.p.x, q.y - g.p.y); if (g.on.rush > 0) { g.gale = g.rushT < WIND ? 0 : 560 * c.u / 173; g.way += g.gale * d; } twin(); for (const o of g.orbs) if (o.t > 0.18) o.t = 0.18; g.step(d); if (g.hole) g.hole.r = Math.min(g.hole.r, 29 + Math.min(4, g.hole.n * 0.5)); /* the stage is small */ twin();
  }
  return {
    /** One moment of the scene. box: { y0, y1 }, the part of the screen it may use. Gives back the state to draw. */
    play(kind, k, box, dt) {
      const now = kind + k + '|' + V.W + '|' + V.H + '|' + Math.round(box.y0) + '|' + Math.round(box.y1); if (now !== id || !cur || cur.t > cur.end) { id = now; Uni.reset(); cur = make(kind, k, V.W, V.H, box); cur.end = cur.D.len; }
      for (let left = Math.min(dt, 0.05); left > 0; left -= 0.009) tick(cur, Math.min(left, 0.009), box);
      const g = cur.g, mid = (box.y0 + box.y1) / 2, half = (box.y1 - box.y0) / 2 / ZOOM, end = mid + half, top = mid - half, w = V.W / 2 / ZOOM - 20; g.score = 0;
      void w; for (const d of g.darts) { d.r = Math.max(0.01, (d.r0 || 7.5) * clamp((end - d.y) / 45, 0, 1) * clamp((d.y - top) / 40, 0, 1)); } g.darts = g.darts.filter(d => d.y < end && (d.y > top || d.vy > 0)); g.walls = g.walls.filter(w => w.y < end); // nothing falls into the words below
      for (const e of g.ev.splice(0)) Uni.fx(e, g, kind === 'orb' && cur.took !== undefined ? k : null); return cur;
    },
    ZOOM,
    stop() { id = ''; cur = null; },
  };
})();
