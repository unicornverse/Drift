"use strict";
/* Small live scenes that show what an orb or a character does. They run on the real rules (Drift) with a finger that follows a path, so they can never show something the game does not do.
   Positions are in stage units: 0, 0 is the middle of the stage and 1 is almost its edge. path: [second, x, y]. at: [second, what happens]. tap: the second of the double tap (the hand of the scene shows both taps just before it). */
const Demo = (() => {
  const TOP = Math.PI / 2, rain = (n, from, gap, v = 300) => Array.from({ length: n }, (_, i) => [from + i * gap, s => s.dart((hash(i * 3 + 1) - 0.5) * 1.8, -1.25, TOP + (hash(i + 9) - 0.5) * 0.3, v)]), drift = (list, v = 16) => [[0, s => list.forEach(([x, y], i) => s.dart(x, y, hash(i + 4) * 6.28, v))]];
  const all = (n, r, v) => [[0, s => { for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.3; s.dart(Math.cos(a) * r, Math.sin(a) * r, a + Math.PI, v); } }]], on = k => [[0, s => { s.g.on[k] = s.g.full[k] = 99; s.g.last = k; s.g.old = { ...s.g.p }; s.g.bites = 0; if (k === 'mirror') s.g.twin = { x: s.g.W - s.g.p.x, y: s.g.p.y }; }]];
  const orb = (k, x = 0, y = -0.1) => [[0, s => s.g.orbs.push({ k, ...s.at(x, y), t: 0.3, life: 1e9 })]], line = (t, x, y, a, n = 5) => [t, s => { for (let i = 0; i < n; i++) s.dart(x - Math.cos(a) * i * 0.24, y - Math.sin(a) * i * 0.24, a, 270); }];
  const coins = (list, t = 0) => [t, s => list.forEach(([x, y], i) => s.g.stars.push({ ...s.at(x, y), t: -i * 0.03, stay: 1, row: 1 }))], arc = (n, x, y, r, a, b) => Array.from({ length: n }, (_, i) => { const q = lerp(a, b, i / (n - 1)); return [x + Math.cos(q) * r, y + Math.sin(q) * r]; });
  const round = (t0, t1, x, y, r, a = TOP, n = 14) => Array.from({ length: n + 1 }, (_, i) => [lerp(t0, t1, i / n), x + Math.cos(a - i / n * TAU * 1.03) * r, y + Math.sin(a - i / n * TAU * 1.03) * r]);
  const inside = [[-0.2, -0.12], [0.14, -0.22], [0.2, 0.12], [-0.1, 0.18], [0, -0.02]];
  /* The orbs. */
  const O = {
    gold: { path: [[0, 0.55, 0.75], [0.5, 0.5, 0.6], [1.3, 0.5, -0.55], [1.9, 0, -0.5], [2.4, -0.3, 0.1], [2.7, -0.3, 0.3], [3.5, 0.3, 0.3], [4.4, 0, 0.6]], at: [...on('gold'), line(0.1, 0.5, -0.5, TOP), line(1.2, -0.6, -0.5, 0), line(1.9, 1.1, 0.3, Math.PI), [3.6, s => { s.g.on.gold = 0.02; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; s.dart(0.3 + Math.cos(a) * 0.5, 0.3 + Math.sin(a) * 0.4, a, 5); } }]] },
    giant: { path: [[0, -0.5, 0.75], [0.5, -0.5, 0.6], [1.3, -0.5, -0.45], [2, 0.35, -0.4], [2.5, -0.2, 0.25], [3.1, 0.35, 0.3], [4.4, 0, 0.6]], at: [...on('giant'), [0, s => { s.g.bites = 2; }], line(0.1, -0.5, -0.5, TOP, 6), line(1.1, 0.3, -0.4, Math.PI, 6), line(1.9, 1.2, 0.3, Math.PI, 6), [2.6, s => s.wall(-1, -0.9, 0.2, 190)]] },
    reverse: { chase: 1, path: [[0, -0.6, 0.6], [4.6, -0.6, 0.6]], at: [...on('reverse'), ...drift([[-0.1, 0.35], [0.4, 0.2], [0.35, 0.65], [-0.45, 0.05]], 60), [1.3, s => [[-0.7, 0.4], [-0.3, 0.75], [0.6, -0.1]].forEach(([x, y]) => s.dart(x, y, 0, 60))]] },
    slow: { path: [[0, 0, 0.6], [1, -0.5, 0.35], [2.2, 0.5, 0.05], [3.2, 0.2, 0.55], [4.8, 0, 0.6]], at: [...on('slow'), ...rain(12, 0, 0.32, 420), coins([[-0.42, 0.33], [-0.24, 0.27], [-0.06, 0.21], [0.12, 0.15], [0.3, 0.1], [0.48, 0.05]])] },
    blast: { path: [[0, 0, 0.6], [0.8, 0, -0.05], [4.2, 0, 0.02]], at: [...orb('blast'), ...all(12, 0.95, 26), [1.3, s => { s.g.grace = 0; s.dart(0.1, -1.2, TOP, 330); }]] },
    ice: { path: [[0, -0.5, 0.75], [1.1, -0.45, 0.7], [1.6, -0.62, 0.2], [2.2, -0.5, 0.5], [4.4, -0.45, 0.6]], at: [...on('ice'), [0, s => [[-0.62, 0.18], [-0.42, -0.08], [-0.12, -0.2], [0.18, -0.08], [0.42, 0.14], [0.66, -0.06], [0.7, -0.4], [0.46, -0.62], [0.12, -0.6]].forEach(([x, y], i) => s.dart(x, y, 1 + i * 0.7, 0.01))]] },
    ribbon: { path: [[0, -0.7, 0.55], [0.6, 0, 0.45], ...round(0.7, 2, 0, 0, 0.45), [2.7, 0.6, 0.6], [4.4, -0.7, 0.55]], at: [...on('ribbon'), ...drift(inside, 5)] },
    beam: { path: [[0, 0, 0.1], [0.6, 0, 0.1], [1, 0, -0.18], [1.5, 0.3, -0.05], [1.9, 0.05, 0.1], [2.4, 0, 0.42], [2.9, -0.3, 0.2], [3.5, -0.05, -0.1], [4.6, 0, 0.1]], at: [...on('beam'), [0, s => { s.g.ray = -TOP; s.g.lit = 0; }], ...all(12, 1, 24)] },
    mirror: { path: [[0, -0.85, 0.6], [0.7, -0.8, 0.5], [1.9, -0.7, -0.45], [2.5, -0.55, -0.2], [2.9, 0, 0], [4.6, 0, 0.1]], at: [...on('mirror'), [0, s => { s.g.apart = 200; }], ...drift([[0.8, 0.25], [0.76, -0.05], [0.72, -0.3], [-0.15, -0.3], [0.2, -0.25], [0.3, 0.12], [-0.25, 0.22], [0.02, 0.36]], 4)] },
  };
  /* The characters: danger comes, nothing can be done any more, two taps, and the power. */
  const hold = (t, x, y, more) => [[0, x, y + 0.2], [t - 0.85, x, y], [t + 0.15, x, y], ...more], tap = t => [[0, s => { s.g.pw = 1; }], [t, s => { s.g.use(); }]], row = (y, xs, v) => xs.map(x => [0, s => s.dart(x, y, TOP, v)]);
  const C = {
    dot: { tap: 1.5, path: hold(1.5, 0, 0.1, [[2.4, 0.2, 0.3], [3.4, 0, 0.3]]), at: [...tap(1.5), [0, s => { for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + 0.3; s.dart(Math.cos(a) * 1.08, 0.1 + Math.sin(a) * 1.08, a + Math.PI, 72); } }]] },
    fire: { tap: 1.3, path: hold(1.3, -0.55, 0.62, [[1.75, -0.3, 0.12], [2.2, 0.55, 0.1], [2.7, 0.35, -0.35], [3.2, -0.55, -0.4], [3.9, 0, 0.3], [4.6, 0, 0.3]]), at: [...tap(1.3), ...row(-1.05, [-0.8, -0.4, 0, 0.4, 0.8], 80), ...row(-1.5, [-0.6, -0.2, 0.2, 0.6], 80), ...row(-1.95, [-0.8, -0.4, 0, 0.4, 0.8], 80)] },
    water: { tap: 1.5, path: hold(1.5, 0, 0.6, [[2.6, 0, 0.6], [3.4, 0.25, 0.45], [4.2, 0, 0.5]]), at: [...tap(1.5), ...row(-0.95, [-0.84, -0.42, 0, 0.42, 0.84], 100), ...row(-1.3, [-0.63, -0.21, 0.21, 0.63], 100), ...row(-1.65, [-0.84, -0.42, 0, 0.42, 0.84], 100), [0.3, s => s.wall(-1.3, 0.75, 0.3, 90)]] },
    stone: { tap: 1.4, path: hold(1.4, 0, 0.1, [[2.6, 0, 0.1], [3.6, 0, 0.35]]), at: [...tap(1.4), [0, s => { for (const [n, r, o] of [[9, 1.02, 0.2], [12, 1.3, 0.5]]) for (let i = 0; i < n; i++) { const a = i / n * TAU + o; s.dart(Math.cos(a) * r, 0.1 + Math.sin(a) * r, a + Math.PI, 68); } }], [0.2, s => s.wall(-1.1, 0.8, 0.3, 80)]] },
    gilt: { tap: 1.4, path: hold(1.4, 0, 0.15, [[2, -0.25, -0.1], [2.8, 0.3, -0.05], [3.6, 0, 0.3], [4.4, 0, 0.3]]), at: [...tap(1.4), ...all(13, 1.12, 74), ...row(-1.6, [-0.6, -0.2, 0.2, 0.6], 90)] },
  };
  const LEN = { blast: 3.2, ice: 3.2, mirror: 3.7, gold: 4.3, giant: 4, ribbon: 3, beam: 4.4, reverse: 3.8, slow: 4, fire: 4.4, water: 3.9, stone: 3.4, gilt: 4.2, dot: 3.2 }, LOOP = 4.9, ZOOM = 1.35; let id = '', cur = null;
  function make(kind, k, W, H, box) {
    const D = (kind === 'orb' ? O : C)[k], cx = W / 2, cy = (box.y0 + box.y1) / 2, u = Math.min(W * 0.42, (box.y1 - box.y0) * 0.47) / ZOOM, g = new Drift(W, H, { demo: true, pool: KEYS, pal: kind === 'pal' ? k : 'dot', up: kind === 'pal' ? S.up[k] : undefined }); if (kind === 'orb') g.pw = 0;
    const s = { g, t: 0, i: 0, D, k, list: D.at.slice().sort((a, b) => a[0] - b[0]), at: (x, y) => ({ x: cx + x * u, y: cy + y * u }), dart(x, y, a, v) { const q = s.at(x, y); g.dart(q.x, q.y, a, v * u / 173, 7.5, { in: true }); }, wall(y, gap, gw, v) { g.walls.push({ y: cy + y * u, gap: cx + gap * u, gw: gw * u, v: v * u / 173 }); } };
    Object.assign(g.p, s.at(D.path[0][1], D.path[0][2])); return s;
  }
  const where = (P, t) => { let i = 0; while (i < P.length - 2 && t > P[i + 1][0]) i++; const a = P[i], b = P[i + 1], k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1), e = P.length > 9 ? k : k * k * (3 - 2 * k); return [lerp(a[1], b[1], e), lerp(a[2], b[2], e)]; };
  return {
    /** One moment of the scene. box: { y0, y1 }, the part of the screen it may use. Gives back the state to draw. */
    play(kind, k, box, dt) {
      const now = kind + k + '|' + V.W + '|' + V.H + '|' + Math.round(box.y0) + '|' + Math.round(box.y1); if (now !== id || !cur || cur.t > cur.len) { id = now; Uni.reset(); cur = make(kind, k, V.W, V.H, box); cur.len = LEN[k] || LOOP; }
      for (let left = Math.min(dt, 0.05); left > 0; left -= 0.009) { const d = Math.min(left, 0.009); cur.t += d; while (cur.i < cur.list.length && cur.list[cur.i][0] <= cur.t) cur.list[cur.i++][1](cur); const g = cur.g, near = cur.D.chase && cur.t > 0.5 && g.darts.reduce((a, b) => !a || Math.hypot(b.x - g.p.x, b.y - g.p.y) < Math.hypot(a.x - g.p.x, a.y - g.p.y) ? b : a, null), [x, y] = where(cur.D.path, cur.t); let q = cur.D.chase ? { ...g.p } : cur.at(x, y); if (near) { const h = Math.hypot(near.x - g.p.x, near.y - g.p.y) || 1, v = Math.min(h, 225 * d); q = { x: g.p.x + (near.x - g.p.x) / h * v, y: Math.max(g.p.y + (near.y - g.p.y) / h * v, (box.y0 + box.y1) / 2 - (box.y1 - box.y0) / 2 / ZOOM + 30) }; } g.move(q.x - g.p.x, q.y - g.p.y); g.step(d); }
      const g = cur.g; g.score = 0; const half = (box.y1 - box.y0) / 2 / ZOOM, end = (box.y0 + box.y1) / 2 + half, top = (box.y0 + box.y1) / 2 - half; for (const d of g.darts) { if (cur.D.chase) { const w = V.W / 2 / ZOOM - 24; d.x = clamp(d.x, V.W / 2 - w, V.W / 2 + w); d.y = clamp(d.y, top + 30, end - 30); } d.r = Math.max(0.01, 7.5 * clamp((end - d.y) / 45, 0, 1) * clamp((d.y - top) / 40, 0, 1)); } g.darts = g.darts.filter(d => d.y < end && (d.y > top || d.vy > 0)); g.walls = g.walls.filter(w => w.y < end); // nothing falls into the words below
      for (const e of g.ev.splice(0)) Uni.fx(e, g, kind === 'orb' && ORBS[k].d ? k : null); cur.end = cur.len; return cur;
    },
    ZOOM,
    stop() { id = ''; cur = null; },
  };
})();
