"use strict";
/* Small live scenes that show what an orb or a character does. They run on the real rules (Drift) with a finger that follows a path, so they can never show something the game does not do.
   Places are in stage units: 0, 0 is the middle of the stage and 1 is almost its edge. path: [second, x, y]. at: [second, what happens]. */
const Demo = (() => {
  const TOP = Math.PI / 2, rain = (n, from, gap, v = 300) => Array.from({ length: n }, (_, i) => [from + i * gap, s => s.dart((hash(i * 3 + 1) - 0.5) * 1.8, -1.25, TOP + (hash(i + 9) - 0.5) * 0.3, v)]), drift = (list, v = 16) => [[0, s => list.forEach(([x, y], i) => s.dart(x, y, hash(i + 4) * 6.28, v))]];
  const all = (n, r, v) => [[0, s => { for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.3; s.dart(Math.cos(a) * r, Math.sin(a) * r, a + Math.PI, v); } }]], on = k => [[0, s => { s.g.on[k] = s.g.full[k] = 99; s.g.last = k; s.g.boltT = 0.5; if (k === 'mirror') s.g.twin = { x: s.g.W - s.g.p.x, y: s.g.p.y }; }]];
  const orb = k => [[0, s => s.g.orbs.push({ k, ...s.at(0, -0.15), t: 0.3, life: 1e9 })]];
  const O = {
    slow: { path: [[0, 0, 0.45], [1.1, -0.45, 0.3], [2.3, 0.35, 0.4], [3.5, -0.2, 0.55], [4.8, 0, 0.45]], at: [...on('slow'), ...rain(12, 0, 0.32, 420)] },
    gold: { path: [[0, 0, 0.7], [0.7, -0.6, 0.35], [1.4, -0.3, -0.3], [2.1, 0.35, -0.55], [2.9, 0.65, 0.1], [3.8, 0.1, 0.4], [4.8, 0, 0.7]], at: [...on('gold'), ...drift([[-0.6, 0.3], [-0.5, 0], [-0.25, -0.35], [0.1, -0.5], [0.4, -0.6], [0.62, -0.2], [0.65, 0.15], [0.3, 0.35], [-0.05, 0.1]])] },
    blast: { path: [[0, 0, 0.6], [0.9, 0, 0.55], [1.5, 0, -0.15], [4.2, 0, 0]], at: [...orb('blast'), ...all(12, 0.95, 30)] },
    giant: { path: [[0, 0, 0.6], [0.8, -0.5, 0.2], [1.5, 0.1, -0.4], [2.2, 0.5, 0], [3.2, -0.2, 0.3], [4.6, 0, 0.6]], at: [...on('giant'), ...drift([[-0.5, 0.15], [-0.2, -0.25], [0.15, -0.45], [0.55, 0], [0.3, 0.25], [-0.25, 0.3]]), [1.7, s => s.wall(-1, 0.1, 0.5, 190)]] },
    ice: { path: [[0, -0.5, 0.75], [1.1, -0.45, 0.7], [1.6, -0.62, 0.2], [2.2, -0.5, 0.5], [4.4, -0.45, 0.6]], at: [...on('ice'), [0, s => [[-0.62, 0.18], [-0.42, -0.08], [-0.12, -0.2], [0.18, -0.08], [0.42, 0.14], [0.66, -0.06], [0.7, -0.4], [0.46, -0.62], [0.12, -0.6]].forEach(([x, y], i) => s.dart(x, y, 1 + i * 0.7, 0.01))]] },
    reverse: { chase: 1, path: [[0, -0.6, 0.6], [4.6, -0.6, 0.6]], at: [...on('reverse'), ...drift([[-0.1, 0.35], [0.4, 0.2], [0.35, 0.65], [-0.45, 0.05]], 60)] },
    shield: { path: [[0, 0, 0.6], [0.8, 0, 0.5], [1.4, 0, -0.15], [4.6, 0, -0.1]], at: [...orb('shield'), [1.7, s => { s.g.grace = 0; s.dart(0, -1.25, TOP, 230); s.dart(-0.45, -1.2, TOP - 0.4, 200); s.dart(0.5, -1.25, TOP + 0.4, 200); }]] },
    space: { path: [[0, 0, 0.1], [1.5, -0.12, 0], [3, 0.12, 0.1], [4.8, 0, 0.1]], at: [...on('space'), ...Array.from({ length: 10 }, (_, i) => [i * 0.36, s => { const a = i * 2.4; s.dart(Math.cos(a) * 1.15, Math.sin(a) * 1.15, a + Math.PI, 250); }])] },
    mirror: { path: [[0, -0.5, 0.7], [0.7, -0.5, 0.65], [2.2, -0.5, -0.6], [3, -0.3, -0.5], [4.4, -0.5, 0.7]], at: [...on('mirror'), ...drift([[0.5, 0.35], [0.5, 0.05], [0.5, -0.25], [0.48, -0.52]], 4)] },
    ribbon: { path: [[0, -0.75, 0.3], [0.9, -0.75, 0.25], [1.5, 0.75, 0.05], [2.4, 0.6, 0.6], [4.4, -0.75, 0.3]], at: [...on('ribbon'), [0.5, s => [-0.45, -0.15, 0.15, 0.45].forEach((x, i) => s.dart(x, -0.95 - (i % 2) * 0.12, TOP, 135))]] },
    storm: { path: [[0, 0, 0.6], [1.4, -0.35, 0.1], [2.8, 0.35, -0.1], [4.8, 0, 0.6]], at: [...on('storm'), ...drift([[-0.6, -0.3], [-0.1, -0.4], [0.35, -0.5], [0.7, 0], [0.4, 0.4], [-0.6, 0.35], [0, 0.05]], 14)] },
    tiny: { path: [[0, 0, 0.6], [1, 0.16, 0.5], [2.2, 0.12, 0.35], [4.8, 0, 0.6]], at: [...on('tiny'), [0, s => s.wall(-1, 0.14, 0.3, 135)], [1.6, s => { s.dart(-0.03, -1.2, TOP, 260); s.dart(0.3, -1.3, TOP, 260); }]] },
    hole: { path: [[0, 0, 0.75], [1.6, -0.35, 0.72], [3.2, 0.35, 0.72], [4.8, 0, 0.75]], at: [...on('hole'), [0, s => { s.g.hole = { ...s.at(0, -0.1), t: 1, ate: 9 }; }], ...Array.from({ length: 10 }, (_, i) => [i * 0.34, s => s.dart((hash(i) - 0.5) * 1.6, -1.2, TOP + (0.5 - hash(i)) * 0.5, 270)])] },
    beat: { path: [[0, 0, 0.6], [1.3, -0.3, 0], [2.6, 0.3, -0.1], [3.8, 0.1, 0.3], [4.8, 0, 0.6]], at: [...on('beat'), [0, s => { s.g.beatT = 0.5; s.g.beatN = 0; }], ...drift([[-0.75, 0], [-0.4, -0.45], [0.1, -0.35], [0.6, -0.45], [0.75, 0.1], [0.45, 0.35], [-0.3, 0.35]], 10)] },
    beam: { path: [[0, 0, 0.15], [2.4, -0.1, 0.05], [4.8, 0, 0.15]], at: [...on('beam'), [0, s => { s.g.ray = -1.5; }], ...all(11, 1.05, 34)] },
  };
  const C = {
    dot: { path: [[0, 0, 0.5], [0.9, -0.4, 0.4], [1.8, 0.3, 0.3], [2.8, -0.25, 0.5], [4, 0.3, 0.45], [4.8, 0, 0.5]], at: rain(9, 0, 0.4, 260) },
    zip: { path: [[0, 0, 0.6], [1.15, 0, 0.65], [1.33, 0, -0.65], [2.9, -0.1, -0.6], [4.6, 0, -0.5]], at: [[0, s => [-0.8, -0.48, -0.16, 0.16, 0.48, 0.8].forEach((x, i) => s.dart(x, -1 - (i % 2) * 0.1, TOP, 125))]] },
    nib: { path: [[0, 0, 0.3], [4.8, 0, 0.3]], at: [[0, s => { s.g.pw = 0.35; }], ...[0.17, -0.16, 0.16, -0.17].map((x, i) => [i * 0.42, s => s.dart(x, -1.2, TOP, 330)]), [2.1, s => s.dart(0, -1.2, TOP, 330)]] },
    tank: { path: [[0, -0.6, 0.5], [0.9, 0, 0.1], [2.5, 0, 0.1], [3.4, 0.5, 0.5], [4.6, 0.3, 0.6]], at: [[0.5, s => { for (const [x, a] of [[-0.6, -0.5], [-0.2, -0.17], [0.2, 0.17], [0.6, 0.5]]) s.dart(x, -1, TOP + a, 200); }]] },
    lull: { path: [[0, -0.8, 0.1], [0.4, -0.8, 0.1], [1.6, 0.7, 0], [2.4, 0.6, 0.55], [4.6, -0.8, 0.6]], at: [[0.55, s => [-0.4, -0.05, 0.3].forEach((x, i) => s.dart(x, -1 - i * 0.14, TOP, 230))]] },
    puff: { path: [[0, -0.8, 0.3], [0.5, -0.75, 0.3], [2, 0.3, 0.1], [4.4, 0.2, 0.1]], at: [[0, s => { s.g.pw = 0.3; for (let i = 0; i < 6; i++) s.g.stars.push({ ...s.at(-0.5 + i * 0.15, 0.27 - i * 0.03), t: 0.3, small: 1, row: 1 }); }], [0.6, s => { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; s.dart(0.2 + Math.cos(a) * 1.1, 0.1 + Math.sin(a) * 0.95, a + Math.PI, 60); } }]] },
    mix: { path: [[0, 0, 0.6], [0.8, -0.35, 0.2], [2.5, 0.3, 0.05], [3, 0.3, 0.1], [3.7, 0.18, -0.12], [4.8, 0.1, 0.3]], at: [...drift([[-0.6, -0.25], [0.8, -0.05]], 5), [1.6, s => s.dart(0.1, -0.7, TOP, 70)]] },
    wisp: { path: [[0, -0.7, 0], [0.5, -0.65, 0], [1.4, 0, -0.35], [2.3, 0.7, 0.1], [3.6, 0.2, 0.6], [4.8, -0.7, 0.4]], at: [[1.2, s => s.dart(-0.33, -1.1, TOP, 199)], [1.6, s => s.dart(0, -1.1, TOP, 162)], [2.1, s => s.dart(0.45, -1.1, TOP, 212)]] },
    kit: { path: [[0, 0, 0.7], [0.8, 0.02, 0.55], ...Array.from({ length: 24 }, (_, i) => { const a = Math.PI / 2 - (i + 1) / 23 * TAU * 1.03; return [0.8 + (i + 1) * 0.058, Math.cos(a) * 0.55, Math.sin(a) * 0.55]; }), [2.9, 0, 0.6], [4.6, 0, 0.7]], at: drift([[-0.1, 0.1], [0.12, -0.12], [0.18, 0.15], [-0.12, -0.18]], 7) },
  };
  const LEN = { blast: 2.8, storm: 2.7, beat: 3.2, puff: 2.9, nib: 3.3, zip: 2.6, shield: 3.6, ice: 3.2, mirror: 3.2, gold: 3.7, kit: 3.2, tank: 3.8, reverse: 3.8 }, LOOP = 4.9, ZOOM = 1.35; let id = '', S = null;
  function make(kind, k, W, H, box) {
    const D = (kind === 'orb' ? O : C)[k], cx = W / 2, cy = (box.y0 + box.y1) / 2, u = Math.min(W * 0.42, (box.y1 - box.y0) * 0.47) / ZOOM, g = new Drift(W, H, { demo: true, pool: KEYS, pal: kind === 'orb' || k === 'dot' ? null : k });
    const s = { g, t: 0, i: 0, D, k, list: D.at.slice().sort((a, b) => a[0] - b[0]), at: (x, y) => ({ x: cx + x * u, y: cy + y * u }), dart(x, y, a, v) { const q = s.at(x, y); g.dart(q.x, q.y, a, v * u / 173, 7.5, { in: true }); }, wall(y, gap, gw, v) { g.walls.push({ y: cy + y * u, gap: cx + gap * u, gw: gw * u, v: v * u / 173 }); } };
    Object.assign(g.p, s.at(D.path[0][1], D.path[0][2])); return s;
  }
  const where = (P, t) => { let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; const a = P[i], b = P[i + 1], k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1), e = P.length > 9 ? k : k * k * (3 - 2 * k); return [lerp(a[1], b[1], e), lerp(a[2], b[2], e)]; };
  return {
    has: (kind, k) => !!(kind === 'orb' ? O : C)[k],
    /** One moment of the scene. box: { y0, y1 }, the part of the screen it may use. Gives back the state to draw. */
    play(kind, k, box, dt) {
      const now = kind + k + '|' + V.W + '|' + V.H + '|' + Math.round(box.y0) + '|' + Math.round(box.y1); if (now !== id || !S || S.t > (LEN[k] || LOOP)) { id = now; Uni.reset(); S = make(kind, k, V.W, V.H, box); }
      for (let left = Math.min(dt, 0.05); left > 0; left -= 0.009) { const d = Math.min(left, 0.009); S.t += d; while (S.i < S.list.length && S.list[S.i][0] <= S.t) S.list[S.i++][1](S); const g = S.g, near = S.D.chase && S.t > 0.5 && g.darts.reduce((a, b) => !a || Math.hypot(b.x - g.p.x, b.y - g.p.y) < Math.hypot(a.x - g.p.x, a.y - g.p.y) ? b : a, null), [x, y] = where(S.D.path, S.t); let q = S.D.chase ? { ...g.p } : S.at(x, y); if (near) { const h = Math.hypot(near.x - g.p.x, near.y - g.p.y) || 1, v = Math.min(h, 225 * d); q = { x: g.p.x + (near.x - g.p.x) / h * v, y: Math.max(g.p.y + (near.y - g.p.y) / h * v, (box.y0 + box.y1) / 2 - (box.y1 - box.y0) / 2 / ZOOM + 30) }; } g.move(q.x - g.p.x, q.y - g.p.y); g.step(d); }
      const g = S.g; g.score = 0; g.mult = 1; const half = (box.y1 - box.y0) / 2 / ZOOM, end = (box.y0 + box.y1) / 2 + half, top = (box.y0 + box.y1) / 2 - half; for (const d of g.darts) { if (S.D.chase) { const w = V.W / 2 / ZOOM - 24; d.x = clamp(d.x, V.W / 2 - w, V.W / 2 + w); d.y = clamp(d.y, top + 30, end - 30); } d.r = Math.max(0.01, 7.5 * clamp((end - d.y) / 45, 0, 1) * clamp((d.y - top) / 40, 0, 1)); } g.darts = g.darts.filter(d => d.y < end && (d.y > top || d.vy > 0)); g.walls = g.walls.filter(w => w.y < end); // nothing falls into the words below
      for (const e of g.ev.splice(0)) Uni.fx(e, g, kind === 'orb' && ORBS[k].d ? k : null); S.end = LEN[k] || LOOP; return S;
    },
    ZOOM,
    stop() { id = ''; S = null; },
  };
})();
