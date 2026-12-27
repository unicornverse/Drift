"use strict";
/* Small live scenes that show what a boost or a character does. They run on the real rules (Drift) with a finger that follows a path, so they can never show something the game does not do.
   Positions are in stage units: 0, 0 is the middle of the stage and 1 is almost its edge. path: [second, x, y]. at: [second, what happens]. tap: the second of the double tap (the hand of the scene shows both taps just before it).
   Every scene tells one story in about four seconds: they come after you, you do one thing, look what happens. */
const Demo = (() => {
  const UP_ = -Math.PI / 2, TOP = Math.PI / 2;
  const line = (t, x, y, a, n = 5, v = 270) => [t, s => { for (let i = 0; i < n; i++) s.dart(x - Math.cos(a) * i * 0.24, y - Math.sin(a) * i * 0.24, a, v); }];
  const row = (t, y, xs, v) => [t, s => xs.forEach(x => s.dart(x, y, TOP, v))], round = (n, r, x, y, f) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU + 0.35; return f(x + Math.cos(a) * r, y + Math.sin(a) * r, a + Math.PI, i); });
  const hunt = (t, list, o) => [t, s => list.forEach(([x, y, v], i) => s.hunt((o && o.kind) || 'chase', x, y, v || 150, { late: i, ...o }))];
  const lies = (x, y) => [0, s => { s.g.orbs.push({ k: s.k, ...s.at(x, y), t: 0.3, life: 1e9 }); }]; // the boost waits here
  /* The boosts. chase: from this second the finger runs after what is nearest. twin: the way of the double. */
  const O = {
    rush: { len: 4.4, path: [[0, 0, 0.72], [0.35, 0, 0.72], [0.9, 0, 0.12], [1.5, -0.42, 0.3], [2.1, 0.4, 0.2], [2.7, -0.3, 0.32], [3.3, 0.3, 0.24], [4.4, 0, 0.3]],
      at: [lies(0, 0.1), hunt(0, [[-0.7, -0.75, 120], [0.72, -0.7, 120]]), ...[0, 1, 2, 3, 4, 5, 6].map(i => [1 + i * 0.38, s => { const x = [-0.35, -0.2, 0.3, 0.3, -0.1, -0.2, 0.2][i]; for (const q of [-1, 0, 1]) s.dart(x + q * 0.26, -1.15 - Math.abs(q) * -0.16, TOP, 420); }]), [2.3, s => s.wall(-1.15, 0.9, 0.2, 380)]] },
    /* all are caught, one touch runs through a whole cluster, then through the next; what is left bursts by itself */
    freeze: { len: 5.1, path: [[0, 0, 0.78], [0.4, 0, 0.7], [0.95, 0, 0.3], [1.9, 0, 0.34], [2.25, -0.34, 0.06], [2.7, -0.12, 0.1], [3.1, 0, 0.36], [3.6, 0.42, 0.14], [4.1, 0, 0.42], [5.2, 0, 0.45]],
      at: [lies(0, 0.28), hunt(0, [[-0.8, -0.5, 96], [0.8, -0.62, 96], [0.05, -0.92, 90], [0.95, 0.35, 70], [-0.95, 0.5, 70]]), [1.12, s => { s.foam(-0.52, -0.1, 7); s.foam(0.55, -0.36, 7); }], [2.75, s => { s.foam(0.5, 0.02, 5); s.foam(-0.6, -0.5, 6); }], [4.1, s => { s.g.on.freeze = 0.01; }]] },
    /* it goes after them, one bite after the other, and grows with each */
    big: { len: 4.9, chase: 1.05, path: [[0, 0, 0.74], [0.4, 0, 0.66], [1.05, 0, 0.28], [5, 0, 0.28]],
      at: [lies(0, 0.24), hunt(0, [[-0.5, -0.75, 74], [0.1, -0.95, 70], [0.7, -0.6, 74]]), [1.2, s => { s.dart(-1.1, 0.35, 0.1, 62); s.dart(-1.1, -0.1, 0.2, 62); }], [1.7, s => { s.dart(1.1, 0.5, Math.PI, 62); s.dart(1.1, 0.0, Math.PI + 0.2, 62); }], hunt(2.2, [[-0.6, -1.0, 90], [0.5, -1.0, 90]]), [2.8, s => { s.dart(-1.1, 0.5, -0.2, 70); s.dart(1.1, -0.4, 2.8, 70); s.dart(0, -1.1, TOP, 70); }], hunt(3.4, [[-1.0, -0.6, 100], [1.0, 0.4, 100]])] },
    scare: { len: 4.6, chase: 1.15, path: [[0, 0, 0.72], [0.4, 0, 0.66], [1.15, 0, 0.2], [4.6, 0, 0.2]],
      at: [lies(0, 0.16), hunt(0, [[-0.7, -0.6, 95], [0, -0.85, 95], [0.72, -0.55, 95]]), [1.7, s => { s.dart(-0.8, 0.5, 0, 60); s.dart(0.8, 0.55, Math.PI, 60); }], [2.7, s => { s.dart(-0.8, -0.3, 0, 60); s.dart(0.75, -0.5, 2.6, 60); }], [3.5, s => s.dart(-0.7, 0.4, 0, 60)]] },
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
    dot: { len: 3.3, tap: 1.5, path: hold(1.5, 0, 0.1, [[2.4, 0.2, 0.3], [3.4, 0, 0.3]]), at: [...tap(1.5), [0, s => round(7, 1.0, 0, 0.1, (x, y) => s.hunt('chase', x, y, 56))]] },
    fire: { len: 4.4, tap: 1.2, path: [[0, -0.5, 0.75], [0.6, -0.5, 0.62], [1.3, -0.36, 0.42], [1.8, 0.45, 0.3], [2.3, 0.4, -0.35], [2.9, -0.5, -0.38], [3.5, -0.3, 0.3], [4.4, 0.1, 0.4]], at: [...tap(1.2), hunt(0, [[-0.95, -0.3, 118], [-0.3, -0.8, 112], [0.5, -0.8, 108]]), hunt(0.9, [[0.95, 0.75, 150], [-0.95, 0.4, 150]], { w: 3 }), row(1.1, -1.05, [-0.6, 0, 0.6], 105), hunt(1.8, [[-0.9, 0.7, 170], [0.9, -0.8, 160]], { w: 3 })] },
    water: { len: 3.9, tap: 1.4, path: hold(1.4, 0, 0.6, [[2.6, 0, 0.6], [3.4, 0.25, 0.45], [4.2, 0, 0.5]]), at: [...tap(1.4), hunt(0, [[-0.75, -0.8, 92], [-0.25, -0.95, 88], [0.25, -0.95, 88], [0.75, -0.8, 92]]), row(0, -1.35, [-0.63, -0.21, 0.21, 0.63], 105), hunt(0.7, [[-0.55, -1.0, 96], [0, -1.02, 92], [0.55, -1.0, 96]]), [0.3, s => s.wall(-1.3, 0.75, 0.3, 90)]] },
    stone: { len: 3.4, tap: 1.4, path: hold(1.4, 0, 0.1, [[2.6, 0, 0.1], [3.6, 0, 0.35]]), at: [...tap(1.4), [0, s => { round(7, 1.0, 0, 0.1, (x, y) => s.hunt('chase', x, y, 58)); round(8, 1.3, 0, 0.1, (x, y, a) => s.dart(x, y, a, 80)); }], [0.2, s => s.wall(-1.1, 0.8, 0.3, 80)]] },
    gilt: { len: 4.2, tap: 1.4, path: hold(1.4, 0, 0.15, [[2, -0.25, -0.1], [2.8, 0.3, -0.05], [3.6, 0, 0.3], [4.4, 0, 0.3]]), at: [...tap(1.4), [0, s => round(7, 1.05, 0, 0.15, (x, y) => s.hunt('chase', x, y, 60))], hunt(1.3, [[-0.9, -0.8, 130], [0.9, -0.8, 130], [0, -1, 130]]), row(1.5, -1.1, [-0.6, -0.2, 0.2, 0.6], 120)] },
    ice: { len: 4.1, tap: 1.4, path: hold(1.4, 0, 0.1, [[2.8, 0, 0.1], [3.4, 0.15, 0.25], [4.2, 0, 0.3]]), at: [...tap(1.4), [0, s => round(7, 1.12, 0, 0.1, (x, y) => s.hunt('chase', x, y, 58))], hunt(1.35, [[-1.1, -0.6, 150], [1.1, -0.5, 150], [-0.2, -1.1, 150]])] },
    slime: { len: 4.3, tap: 1.4, path: hold(1.4, 0, 0.1, [[2.2, -0.2, 0.2], [3, 0.1, 0.1], [4.4, 0, 0.2]]), at: [...tap(1.4), [0, s => round(7, 1.02, 0, 0.1, (x, y) => s.hunt('chase', x, y, 56))], [2.45, s => round(12, 1.12, 0, 0.1, (x, y, a) => s.dart(x, y, a, 48))]] },
    wood: { len: 4.4, tap: 1.4, path: hold(1.4, 0, 0.1, [[2.4, 0.14, 0.02], [3.2, -0.12, 0.16], [4.5, 0, 0.1]]), at: [...tap(1.4), [0, s => round(6, 1.0, 0, 0.1, (x, y) => s.hunt('chase', x, y, 56))], [1.5, s => round(5, 1.3, 0, 0.1, (x, y) => s.hunt('chase', x, y, 90))], [2.4, s => round(6, 1.32, 0, 0.1, (x, y) => s.hunt('chase', x, y, 110))]] },
    happy: { len: 3.1, tap: 1.4, path: hold(1.4, 0, 0.1, [[2.6, 0, 0.1], [3.9, 0, 0.25]]), at: [...tap(1.4), [0, s => round(7, 1.02, 0, 0.1, (x, y) => s.hunt('chase', x, y, 56))], hunt(1.3, [[-1.0, -0.8, 190], [1.0, -0.8, 190], [0, -1.05, 180]]), hunt(1.75, [[-1.05, 0.5, 200], [1.05, 0.4, 200], [0.4, -1.05, 200]])] },
    iron: { len: 4.2, tap: 1.2, path: [[0, 0, 0.3], [0.5, 0, 0.1], [1.35, 0, 0.1], [1.9, -0.45, -0.1], [2.5, 0.4, -0.2], [3.2, 0.2, 0.35], [4.3, 0, 0.2]], at: [...tap(1.2), [0, s => round(6, 1.0, 0, 0.1, (x, y) => s.hunt('chase', x, y, 62))], [1, s => round(6, 1.2, 0, 0, (x, y) => s.hunt('chase', x, y, 100))], row(1.5, -1.1, [-0.7, -0.3, 0.3, 0.7], 130), hunt(2.2, [[-1.05, 0.5, 150], [1.05, 0.6, 150]])] },
    angry: { len: 2.9, tap: 1.5, path: hold(1.5, 0, 0.1, [[2.6, 0, 0.1], [3.5, 0, 0.3]]), at: [...tap(1.5), [0, s => { round(6, 0.92, 0, 0.1, (x, y) => s.hunt('chase', x, y, 52)); round(9, 1.35, 0, 0.1, (x, y) => s.hunt('chase', x, y, 48)); }]] },
    steam: { len: 4, tap: 1.2, path: [[0, 0, 0.85], [0.5, 0, 0.7], [1.35, 0, 0.7], [1.9, -0.3, 0.1], [2.5, 0.25, -0.45], [3.1, -0.1, 0], [4.1, 0, 0.35]], at: [...tap(1.2), [0, s => s.wall(-0.75, 1.0, 0.25, 30)], hunt(0, [[-0.7, -0.35, 60], [0, -0.45, 58], [0.7, -0.35, 60]]), line(0.7, -1.1, 0.05, 0, 6, 105), row(1.3, -1.1, [-0.45, -0.1, 0.25], 90)] },
    sad: { len: 4.6, tap: 1.1, path: [[0, 0, 0.85], [0.4, 0, 0.7], [1.25, 0, 0.7], [2, -0.36, 0.35], [2.7, 0.02, -0.02], [3.4, 0.4, -0.38], [3.9, 0.1, -0.1], [4.7, 0, 0.3]], at: [...tap(1.1), row(0, -1.05, [-0.75, -0.2, 0.2, 0.75], 200), row(0.35, -1.1, [-0.55, 0.35, 0.75], 210), row(0.7, -1.15, [-0.7, -0.25, 0.1], 220), row(1.2, -1.1, [-0.8, -0.05, 0.5], 240), row(1.9, -1.1, [-0.5, 0, 0.8], 250), row(2.6, -1.1, [-0.2, 0.3], 260)] },
    scared: { len: 3.3, tap: 1.5, path: hold(1.5, 0, 0.15, [[3.9, 0, 0.15]]), at: [...tap(1.5), [0, s => round(5, 1.0, -0.1, 0.2, (x, y) => s.hunt('chase', x > 0.5 ? x - 0.1 : x, y, 58))], hunt(1.6, [[-1.05, 0.5, 210], [-0.5, -1.05, 220], [1.05, 0.7, 210]])] },
    mercury: { len: 4.3, tap: 1.2, path: [[0, -0.5, 0.75], [0.5, -0.5, 0.6], [1.35, -0.5, 0.6], [2, -0.55, -0.1], [2.6, -0.22, -0.45], [3.3, -0.66, 0], [4.4, -0.4, 0.4]], at: [...tap(1.2), ...[-1, 1].map(q => line(0.35, q * 0.52, -0.75, TOP, 6, 90)), ...[-1, 1].map(q => line(1.6, q * 0.24, -1.0, TOP, 4, 90)), ...[-1, 1].map(q => line(2.5, q * 1.12, 0.05, q > 0 ? Math.PI : 0, 4, 90))] },
    diamond: { len: 4.2, tap: 1.4, path: hold(1.4, 0, 0.1, [[2.8, 0, 0.1], [4.3, 0, 0.2]]), at: [...tap(1.4), [0, s => round(9, 1.08, 0, 0.1, (x, y) => s.hunt('chase', x, y, 50))], [1.5, s => round(7, 1.25, 0, 0.1, (x, y) => s.hunt('chase', x, y, 80))], [2.1, s => round(6, 1.3, 0, 0.1, (x, y) => s.hunt('chase', x, y, 120))], [2.7, s => round(5, 1.3, 0, 0.1, (x, y) => s.hunt('chase', x, y, 150))]] },
  };
  const ZOOM = 1.35; let id = '', cur = null; void UP_;
  function make(kind, k, W, H, box) {
    const D = (kind === 'orb' ? O : C)[k], cx = W / 2, cy = (box.y0 + box.y1) / 2, u = Math.min(W * 0.42, (box.y1 - box.y0) * 0.47) / ZOOM, g = new Drift(W, H, { demo: true, pool: KEYS, pal: kind === 'pal' ? k : S.pal, up: S.up[kind === 'pal' ? k : S.pal] }), pace = v => v * u / 173; if (kind === 'orb') g.pw = 0;
    const s = { g, t: 0, i: 0, dx: 0, dy: 0, D, k, u, list: D.at.slice().sort((a, b) => a[0] - b[0]), at: (x, y) => ({ x: cx + x * u, y: cy + y * u }), dart(x, y, a, v) { const q = s.at(x, y), d = g.dart(q.x, q.y, a, pace(v) * 1.35, 7.5, { in: true }); d.r0 = d.r; return d; }, /* a cluster of bubbles that floats in from the side */ foam(x, y, n) { const q = s.at(x, y); for (let i = 0; i < n; i++) { const a = i * 2.4, R = i ? 27 + 11 * i ** 0.7 : 0, d = g.bubble(g.dart(q.x + Math.sign(x) * (u * 0.9 + 16 * i), q.y + 40, 0, 60, 6 + (i * 5 % 3), { in: true })); d.bub.to = [q.x + Math.cos(a) * R, q.y + Math.sin(a) * R]; d.r0 = d.r; } }, wall(y, gap, gw, v) { g.walls.push({ y: cy + y * u, gap: cx + gap * u, gw: gw * u, v: pace(v) * 1.35 }); },
      hunt(kind, x, y, v, more) { const q = s.at(x, y), a = Math.atan2(g.p.y - q.y, g.p.x - q.x); v = pace(v) * 1.35; const d = g.hunt(kind, q.x, q.y, { in: true, s: v, a, vx: Math.cos(a) * v, vy: Math.sin(a) * v, hD: 9, w: 2.4, ...more }); d.r0 = d.r; return d; } };
    /* A boost is taken as in a run, only without what it would throw in from outside the stage. */
    g.take = o => { g.orbs = []; g.last = k; g.on[k] = g.full[k] = 99; g.bites = 0; g.zapT = 0.3; g.icy = 9; if (k === 'decoy') g.twin = { x: g.p.x, y: g.p.y, a: UP_, t: 0 }; if (k === 'swing') g.ball = g.newBall(); if (k === 'beam') g.beamT = 0; if (k === 'bombs') g.mineT = 0.15; if (k === 'wind') g.gustT = 0; if (k === 'freeze') for (const d of g.darts) g.bubble(d); if (k === 'hole') g.hole = { ...s.at(0, -0.28), t: 0, r: 34, n: 0, gulp: 0 }; if (k === 'crowd') g.crowdOf = Array.from({ length: 6 }, (_, i) => ({ x: g.p.x, y: g.p.y, a: i / 6 * TAU, i, go: 0, cd: 0.4 + i * 0.12, at: null })); s.took = s.t; g.ev.push({ k: 'orb', orb: k, x: o.x, y: o.y }); };
    Object.assign(g.p, s.at(D.path[0][1], D.path[0][2])); return s;
  }
  const where = (P, t) => { let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; const a = P[i], b = P[i + 1], k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1), e = k * k * (3 - 2 * k); return [lerp(a[1], b[1], e), lerp(a[2], b[2], e)]; };
  const nearest = g => { let b = null, m = 1e9; for (const d of g.darts) { const q = Math.hypot(d.x - g.p.x, d.y - g.p.y); if (q < m) { m = q; b = d; } } return b; };
  /** One small moment of the scene. */
  function tick(c, d, box) {
    const { g, D } = c, mid = (box.y0 + box.y1) / 2, half = (box.y1 - box.y0) / 2 / ZOOM; c.t += d; while (c.i < c.list.length && c.list[c.i][0] <= c.t) c.list[c.i++][1](c);
    const [x, y] = where(D.path, c.t); let q = c.at(x, y); q.x += c.dx; q.y += c.dy; if (D.chase && c.t > D.chase) { q = { ...g.p }; const n = nearest(g); if (n) { const h = Math.hypot(n.x - g.p.x, n.y - g.p.y) || 1, v = Math.min(h, 235 * d); q = { x: clamp(g.p.x + (n.x - g.p.x) / h * v, V.W / 2 - 0.86 * c.u, V.W / 2 + 0.86 * c.u), y: Math.max(g.p.y + (n.y - g.p.y) / h * v, mid - half + 30) }; } }
    const twin = () => { if (!g.twin || !D.twin) return; const [a, b] = where(D.twin, c.t - c.took), z = c.at(a, b), t = g.twin; if (Math.hypot(z.x - t.x, z.y - t.y) > 0.05) t.a = Math.atan2(z.y - t.y, z.x - t.x); t.x = z.x; t.y = z.y; };
    const j = g.ev.find(e => e.k === 'dash' && !e.told); if (j) { j.told = 1; c.dx = j.x - j.x0; c.dy = j.y - j.y0; q = { ...g.p }; } g.move(q.x - g.p.x, q.y - g.p.y); if (g.on.rush > 0) { g.road = 620; g.way += 500 * d; } twin(); for (const o of g.orbs) if (o.t > 0.18) o.t = 0.18; g.step(d); if (g.hole) g.hole.r = Math.min(g.hole.r, 29 + Math.min(4, g.hole.n * 0.5)); /* the stage is small */ twin();
  }
  return {
    /** One moment of the scene. box: { y0, y1 }, the part of the screen it may use. Gives back the state to draw. */
    play(kind, k, box, dt) {
      const now = kind + k + '|' + V.W + '|' + V.H + '|' + Math.round(box.y0) + '|' + Math.round(box.y1); if (now !== id || !cur || cur.t > cur.end) { id = now; Uni.reset(); cur = make(kind, k, V.W, V.H, box); cur.end = cur.D.len; }
      for (let left = Math.min(dt, 0.05); left > 0; left -= 0.009) tick(cur, Math.min(left, 0.009), box);
      const g = cur.g, mid = (box.y0 + box.y1) / 2, half = (box.y1 - box.y0) / 2 / ZOOM, end = mid + half, top = mid - half, w = V.W / 2 / ZOOM - 20; g.score = 0;
      for (const d of g.darts) { if (g.on.scare > 0) { d.x = clamp(d.x, V.W / 2 - w, V.W / 2 + w); d.y = clamp(d.y, top + 30, end - 30); } d.r = Math.max(0.01, (d.r0 || 7.5) * clamp((end - d.y) / 45, 0, 1) * clamp((d.y - top) / 40, 0, 1)); } g.darts = g.darts.filter(d => d.y < end && (d.y > top || d.vy > 0)); g.walls = g.walls.filter(w => w.y < end); // nothing falls into the words below
      for (const e of g.ev.splice(0)) Uni.fx(e, g, kind === 'orb' && cur.took !== undefined ? k : null); return cur;
    },
    ZOOM,
    stop() { id = ''; cur = null; },
  };
})();
