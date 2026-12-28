"use strict";
/* The paint box and the puppet stage for the new characters.
   Units: the body is about a circle of radius 1 round 0,0. The feet stand on y = 1. Up is negative. */
const ART = {};
const T2 = Math.PI * 2, { sin, cos, abs, min, max, PI, hypot, floor, pow } = Math;
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const B = {
  /* smooth closed (or open) curve through points [[x,y],...]; a point [x,y,1] is a sharp corner */
  path(P, closed = true, k = 0.5) { const p = new Path2D(), n = P.length, g = i => closed ? P[(i + n) % n] : P[max(0, min(n - 1, i))]; p.moveTo(P[0][0], P[0][1]);
    for (let i = 0; i < (closed ? n : n - 1); i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), q = k / 3 * 1, u = b[2] ? 0 : 1, v = c[2] ? 0 : 1; p.bezierCurveTo(b[0] + (c[0] - a[0]) * q * u, b[1] + (c[1] - a[1]) * q * u, c[0] - (d[0] - b[0]) * q * v, c[1] - (d[1] - b[1]) * q * v, c[0], c[1]); }
    if (closed) p.closePath(); return p; },
  poly(P) { const p = new Path2D(); P.forEach((q, i) => i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])); p.closePath(); return p; },
  oval(x, y, rx, ry = rx, a = 0) { const p = new Path2D(); p.ellipse(x, y, rx, ry, a, 0, T2); return p; },
  /* gradients: stops as [pos, colour, pos, colour ...] */
  lin(c, x0, y0, x1, y1, S) { const g = c.createLinearGradient(x0, y0, x1, y1); for (let i = 0; i < S.length; i += 2) g.addColorStop(S[i], S[i + 1]); return g; },
  rad(c, x, y, r, S, fx = x, fy = y, r0 = 0) { const g = c.createRadialGradient(fx, fy, r0, x, y, r); for (let i = 0; i < S.length; i += 2) g.addColorStop(S[i], S[i + 1]); return g; },
  fill(c, p, f, a = 1) { c.save(); c.globalAlpha *= a; c.fillStyle = f; c.fill(p); c.restore(); },
  line(c, p, col, w, a = 1) { c.save(); c.globalAlpha *= a; c.strokeStyle = col; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.stroke(p); c.restore(); },
  /* everything painted in fn stays inside p */
  inside(c, p, fn) { c.save(); c.clip(p); fn(); c.restore(); },
  /* the dark coloured contour, drawn BEFORE the fill: heavier below right, like ink */
  ink(c, p, col, w = 0.07) { c.save(); c.strokeStyle = col; c.lineJoin = c.lineCap = 'round'; c.lineWidth = w * 2; c.stroke(p); c.translate(w * 0.28, w * 0.42); c.stroke(p); c.restore(); },
  /* light along the edge that looks to the light; dx, dy: where the light is. Draw inside() is not needed */
  rim(c, p, col, w = 0.06, dx = -0.05, dy = -0.06, a = 1) { c.save(); c.clip(p); c.globalAlpha *= a; const q = new Path2D(); q.rect(-6, -6, 12, 12); q.addPath(p, new DOMMatrix([1, 0, 0, 1, -dx, -dy])); c.fillStyle = col; c.fill(q, 'evenodd'); c.restore(); if (w) { /* w kept for reading */ } },
  /* a brush stroke that swells and thins out: points, widest width, where it is widest 0..1 */
  brush(c, P, w, col, peak = 0.4, a = 1) { const L = [], R = [], S = B.sample(P, 26), n = S.length - 1; S.forEach(([x, y], i) => { const u = i / n, q = S[min(n, i + 1)], o = S[max(0, i - 1)], l = hypot(q[0] - o[0], q[1] - o[1]) || 1, h = w / 2 * (u < peak ? sin(u / peak * PI / 2) : cos((u - peak) / (1 - peak) * PI / 2)), nx = -(q[1] - o[1]) / l * h, ny = (q[0] - o[0]) / l * h; L.push([x + nx, y + ny]); R.unshift([x - nx, y - ny]); }); const p = B.poly(L.concat(R)); c.save(); c.globalAlpha *= a; c.fillStyle = col; c.fill(p); c.restore(); return p; },
  sample(P, n) { const out = [], m = P.length - 1; for (let i = 0; i <= n; i++) { const u = i / n * m, j = min(m - 1, floor(u)), t = u - j, a = P[max(0, j - 1)], b = P[j], d = P[j + 1], e = P[min(m, j + 2)], f = k => 0.5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t * t * t); out.push([f(0), f(1)]); } return out; },
  /* a living tongue (flame, smoke, leaf, tentacle, drip): spine points from root to tip, widest width; belly: where it is widest 0..1. Returns a Path2D with a sharp tip */
  tongue(P, w, belly = 0.28, foot = 0.6) { const S = B.sample(P, 22), n = S.length - 1, L = [], R = []; S.forEach(([x, y], i) => { const u = i / n, q = S[min(n, i + 1)], o = S[max(0, i - 1)], l = hypot(q[0] - o[0], q[1] - o[1]) || 1, h = w / 2 * (u < belly ? foot + (1 - foot) * sin(u / belly * PI / 2) : pow(cos((u - belly) / (1 - belly) * PI / 2), 1.15)), nx = -(q[1] - o[1]) / l * h, ny = (q[0] - o[0]) / l * h; L.push([x + nx, y + ny]); if (i < n) R.unshift([x - nx, y - ny]); }); return B.poly(L.concat(R)); },
  /* a soft light; add: true lets it shine over what is there */
  glow(c, x, y, r, col, a = 1, add = true) { c.save(); if (add) c.globalCompositeOperation = 'lighter'; c.globalAlpha *= a; const [R, G, Bl] = B.rgb(col), s = v => `rgba(${R},${G},${Bl},${v})`; c.fillStyle = B.rad(c, x, y, r, [0, s(1), 0.25, s(0.55), 0.55, s(0.17), 1, s(0)]); c.fillRect(x - r, y - r, r * 2, r * 2); c.restore(); },
  rgb(h) { if (h[0] === '#') return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return h.match(/[\d.]+/g).slice(0, 3).map(Number); },
  mix(a, b, k) { const x = B.rgb(a), y = B.rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k))})`; },
  /* a crack or vein: jagged, thins out. returns its points */
  crack(x, y, a, len, seed, n = 6, wild = 0.7) { const r = rng(seed), P = [[x, y]]; for (let i = 0; i < n; i++) { a += (r() - 0.5) * wild * 2; const l = len / n * (0.6 + r() * 0.8); x += cos(a) * l; y += sin(a) * l; P.push([x, y]); } return P; },
  /* a crack that glows: dark groove, colour, hot middle */
  vein(c, P, w, dark, col, hot) { B.taper(c, P, w * 1.9, dark); B.taper(c, P, w, col); if (hot) B.taper(c, P, w * 0.42, hot); },
  taper(c, P, w, col, a = 1) { const L = [], R = [], n = P.length - 1; P.forEach(([x, y], i) => { const q = P[min(n, i + 1)], o = P[max(0, i - 1)], l = hypot(q[0] - o[0], q[1] - o[1]) || 1, h = w / 2 * (1 - i / n), nx = -(q[1] - o[1]) / l * h, ny = (q[0] - o[0]) / l * h; L.push([x + nx, y + ny]); R.unshift([x - nx, y - ny]); }); B.fill(c, B.poly(L.concat(R)), col, a); }
};
/* ---------- the stage ----------
   ART.key = { bg, forms: [f0, f1, f2, f3] }, each form = { layers: [...], face: { at: [x, y], box: [x0,y0,x1,y1], paint(c, mood), look: 0.08 } }
   A layer is painted ONCE to a small canvas and then only moved, turned, bent. Listed back to front. The string 'face' in layers says where the face goes.
   { box: [x0,y0,x1,y1], paint(c), pivot: [x,y], move(t, s) -> { x, y, r, sx, sy, a }, bend: { amp, k, speed, root: y, dir: 1 }, add: true,
     frames: n, fps: f  -> paint(c, p) gets p 0..1 and must loop; the frames fade into each other }
   s: { go: -1..1 how you are steered, act: 0..1 power running, mood } */
const Stage = {
  cache: new Map(), painted: 0,
  pic(id, box, z, paint) { const key = id + '@' + z.toFixed(1); let s = Stage.cache.get(key); if (s) return s; const w = box[2] - box[0], h = box[3] - box[1], e = document.createElement('canvas'); e.width = max(1, Math.ceil(w * z)); e.height = max(1, Math.ceil(h * z)); const c = e.getContext('2d'); c.scale(z, z); c.translate(-box[0], -box[1]); c.lineJoin = c.lineCap = 'round'; paint(c); Stage.painted += e.width * e.height; s = { e, w, h, box, z }; Stage.cache.set(key, s); return s; },
  put(c, s, bend, t) { const [x, y] = s.box; if (!bend) { c.drawImage(s.e, x, y, s.w, s.h); return; }
    const n = min(18, max(8, Math.round(s.h * 7))), H = s.e.height, root = bend.root === undefined ? y + s.h : bend.root, dir = bend.dir || 1, span = dir > 0 ? root - y : y + s.h - root;
    const at = yy => { const u = clamp01(dir > 0 ? (root - yy) / span : (yy - root) / span); return bend.amp * pow(u, 1.4) * sin(t * bend.speed - u * bend.k); };
    for (let i = 0; i < n; i++) { const a = floor(H * i / n), b = floor(H * (i + 1) / n), y0 = y + a / s.z, y1 = y + b / s.z, d0 = at(y0), k = (at(y1) - d0) / (y1 - y0), h = min(H - a, b - a + 1); c.save(); c.transform(1, 0, k, 1, d0 - k * y0, 0); /* each strip leans, so the edge stays smooth */ c.drawImage(s.e, 0, a, s.e.width, h, x, y0, s.w, h / s.z); c.restore(); } },
  /* k, form at x, y; r: points for one unit */
  draw(c, k, form, x, y, r, o = {}) { const A = ART[k]; if (!A) return; const F = A.forms[form], t = o.t || 0, z = r * (o.dpr || 1), st = { go: o.go || 0, act: o.act || 0, mood: o.mood || 'calm' };
    c.save(); c.translate(x, y); c.scale(r, r); const br = A.breath === undefined ? 0.02 : A.breath, b = sin(t * (A.pace || 2.4)) * br; c.translate(0, 1); c.scale(1 - b * 0.7, 1 + b); c.translate(0, -1);
    F.layers.forEach((L, i) => { if (L === 'face') { const q = F.face; let mood = st.mood; if (mood === 'calm' && (t + 0.7) % 3.4 < 0.13) mood = 'blink'; const s = Stage.pic(`${k}${form}f${mood}`, q.box, z, cc => q.paint(cc, mood)), l = q.look === undefined ? 0.07 : q.look, lx = o.lx === undefined ? sin(t * 0.7) * 0.6 : o.lx, ly = o.ly === undefined ? sin(t * 0.45 + 1) * 0.35 : o.ly; const m = q.move ? q.move(t, st) : {}; c.save(); c.translate((q.at ? q.at[0] : 0) + lx * l + (m.x || 0), (q.at ? q.at[1] : 0) + ly * l + (m.y || 0)); c.drawImage(s.e, q.box[0], q.box[1], s.w, s.h); c.restore(); return; }
      c.save(); if (L.add) c.globalCompositeOperation = 'lighter'; const m = L.move ? L.move(t, st) : null; if (m) { const [px, py] = L.pivot || [0, 0]; if (m.a !== undefined) c.globalAlpha *= clamp01(m.a); c.translate(px + (m.x || 0), py + (m.y || 0)); if (m.r) c.rotate(m.r); c.scale(m.sx === undefined ? 1 : m.sx, m.sy === undefined ? 1 : m.sy); c.translate(-px, -py); }
      const id = `${k}${form}.${L.id || i}`; if (L.frames) { const u = t * (L.fps || 10), n = L.frames, a = floor(u) % n, fr = u - floor(u), P = j => Stage.pic(id + '#' + j, L.box, z, cc => L.paint(cc, j / n)); Stage.put(c, P(a), L.bend, t); if (fr > 0.03) { const g = c.globalAlpha; c.globalAlpha = g * fr; Stage.put(c, P((a + 1) % n), L.bend, t); c.globalAlpha = g; } } else Stage.put(c, Stage.pic(id, L.box, z, L.paint), L.bend, t); c.restore(); });
    c.restore(); }
};
