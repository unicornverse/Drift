/* GROUND: what lies under a run. THE PLACE IS UNDER YOU, NOT BESIDE YOU. Only four things on the road may look like things: you, what is black, coins and boosts. So the ground has no shape with an edge, nowhere, not at the sides either. You feel the place by how the ground answers you (the track you leave) and by its air (rain, stars, sand in the wind): thin or soft, always paler than a coin, always running with the road.
   The owner on 31 December 2026, about floes, leaves and clouds at the two sides: "those side things in ice confuse me, like I can touch them". Refused before: a sea with rocks and foam, big waves, a beach. */
const Ground = (() => {
  const { sin, cos, min, max, hypot, floor, abs, sqrt, PI } = Math, P = [], KEEP = 90; let G = null, way0 = 0;
  const wrap = (v, m) => ((v % m) + m) % m, ink = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
  // ---------- brushes ----------
  /** Light without an edge. 100 to where it ends. */
  const soft = c => sprite('gsoft' + c, 208, 208, () => { const q = X.createRadialGradient(0, 0, 0, 0, 0, 100); for (let i = 0; i <= 10; i++) { const v = 1 - i / 10; q.addColorStop(i / 10, ink(c, v * v * (3 - 2 * v))); } X.fillStyle = q; X.fillRect(-102, -102, 204, 204); }, 0.3);
  /** A thin line of light, 100 long, thin at both ends. */
  const line = c => sprite('gline' + c, 8, 110, () => { const q = X.createLinearGradient(0, -50, 0, 50); q.addColorStop(0, ink(c, 0)); q.addColorStop(0.6, ink(c, 1)); q.addColorStop(1, ink(c, 0)); X.fillStyle = q; X.beginPath(); X.ellipse(0, 0, 2, 50, 0, 0, TAU); X.fill(); });
  const put = (s, x, y, a, sx, sy) => stamp(s, x, y, a, sx, sy);
  /** n things on a stretch of road of height C that comes round again: f(x 0..1, y, number that belongs to it for ever). v: how fast against the road. */
  function strew(n, C, v, way, seed, f) { const o = way * v, top = -120, m = V.H + 240; for (let i = floor((o - m) / C); i <= (o + 120) / C; i++) for (let j = 0; j < n; j++) { const h = i * 5.31 + j * 17.7 + seed; const y = o - i * C + C * (hash(h + 3) - 0.5) + top + 120; if (y > top && y < V.H + 120) f(hash(h), y, h); } }
  // ---------- your track ----------
  /** The way you came, newest first, running down with the road. */
  function mark(g, way, t) { if (g !== G || way < way0 - 1) { G = g; P.length = 0; } way0 = way; const p = g.p, q = P[0]; if (!q || hypot(p.x - q.x, p.y - way - q.q) > 5) { P.unshift({ x: p.x, q: p.y - way, t, n: q ? q.n + 1 : 0 }); if (P.length > KEEP) P.pop(); } }
  /** One soft band along it. at: how far beside it (a function of the age, 0..1), w: half its width, l: how long, c: colour, a: how strong at your side. It fades by itself. */
  function band(g, way, l, w, c, a, at) { const n = P.length; if (n < 4) return; const y0 = g.p.y, A = [], B = []; let run = 0, px = g.p.x, py = y0; for (let i = 0; i < n; i++) { const o = P[i], x = o.x, y = o.q + way, d = hypot(x - px, y - py); run += d; px = x; py = y; if (run > l || y > V.H + 40) break; const e = P[max(0, i - 1)], f = P[min(n - 1, i + 1)], ux = f.x - e.x, uy = f.q - e.q, L = hypot(ux, uy) || 1, u = run / l, s = at ? at(u) : 0, z = typeof w === 'function' ? w(u) : w; A.push(x + uy / L * (s + z), y - ux / L * (s + z)); B.push(x + uy / L * (s - z), y - ux / L * (s - z)); }
    if (A.length < 6) return; const q = X.createLinearGradient(0, y0, 0, max(y0 + 60, min(y0 + l, A[A.length - 1]))); q.addColorStop(0, ink(c, 0)); q.addColorStop(0.07, ink(c, a)); q.addColorStop(0.45, ink(c, a * 0.55)); q.addColorStop(1, ink(c, 0)); X.fillStyle = q; X.beginPath(); X.moveTo(A[0], A[1]); for (let i = 2; i < A.length - 2; i += 2) X.quadraticCurveTo(A[i], A[i + 1], (A[i] + A[i + 2]) / 2, (A[i + 1] + A[i + 3]) / 2); for (let i = B.length - 2; i > 2; i -= 2) X.quadraticCurveTo(B[i], B[i + 1], (B[i] + B[i - 2]) / 2, (B[i + 1] + B[i - 1]) / 2); X.lineTo(B[0], B[1]); X.closePath(); X.fill(); }
  // ---------- the places ----------
  const W_ = '#ffffff', IN = {
    /* Field: the wind combs it, and where you ran it lies down, pale. */
    field: { light: 0.13, track(g, way) { band(g, way, 400, u => 9 + 7 * u, W_, 0.24); } },
    /* Ice: it shines, others have skated here, and your two blades write on it. */
    frost: { light: 0.16,
      track(g, way) { band(g, way, 430, 12, W_, 0.13); band(g, way, 430, 1.5, W_, 0.85, () => 5.5); band(g, way, 430, 1.5, W_, 0.85, () => -5.5); } },
    /* Sea: the light plays on it, and you draw a wake. */
    sea: { light: 0.17,
      track(g, way) { for (const e of [1, -1]) { band(g, way, 420, u => 1.8 + 2.4 * u, W_, 0.62, u => e * (9 + 52 * sqrt(u))); } band(g, way, 260, u => 7 + 26 * sqrt(u), W_, 0.13); } },
    /* Jungle: sun falls through leaves far above, and the grass lies down where you went. */
    wild: { light: 0.08,
      track(g, way) { band(g, way, 400, 12, '#eaffc0', 0.17); const a0 = X.globalAlpha, l = line('#eaffc0'); for (let i = 2; i < P.length; i++) { const o = P[i]; if (o.n % 2) continue; const y = o.q + way, u = (y - g.p.y) / 400; if (u > 1 || u < 0) continue; const e = o.n % 4 ? 1 : -1, h = hash(o.n), k = min(1, i / 6); X.globalAlpha = a0 * 0.62 * (1 - u); put(l, o.x + e * (9 + 9 * k), y + 4, e * (0.35 + 0.75 * k) + PI, 1.1, 0.2 + 0.1 * h); } X.globalAlpha = a0; } },
    /* Desert: wind carries sand across, and you plough a furrow, lit from one side. */
    dune: { light: 0.15,
      track(g, way) { band(g, way, 430, 11, '#5a1c05', 0.26); band(g, way, 430, 2, '#ffe6b4', 0.75, () => 11.5); band(g, way, 430, 2.2, '#4a1403', 0.24, () => -9.5); } },
    /* Storm: it rains, drops burst on the ground, and you throw the water aside. */
    storm: { light: 0.10,
      track(g, way) { band(g, way, 300, u => 8 + 12 * u, '#dfe8ff', 0.16); for (const e of [1, -1]) band(g, way, 210, 1.6, '#dfe8ff', 0.55, u => e * (9 + 20 * u)); } },
    /* Lava: heat from below, sparks fly up, and your track goes on glowing. */
    lava: { light: 0.10,
      track(g, way) { band(g, way, 340, 17, '#ffb43a', 0.15); band(g, way, 330, 10, '#ffc65a', 0.24); band(g, way, 300, u => 5 * (1 - 0.6 * u), '#fff0b0', 0.6); } },
    /* Space: stars, near ones faster, and dust that stays behind you. */
    space: { light: 0.08,
      track(g, way, t) { band(g, way, 380, u => 11 * (1 - 0.5 * u), '#d9c8ff', 0.18); const a0 = X.globalAlpha, l = line(W_); for (let i = 2; i < P.length; i++) { const o = P[i], y = o.q + way, u = (y - g.p.y) / 400; if (u > 1 || u < 0) continue; const h = hash(o.n * 1.7), k = 13 * (h - 0.5) * (1 + 1.6 * u); X.globalAlpha = a0 * 0.9 * (1 - u) * (0.5 + 0.5 * sin(t * 9 + o.n * 2.4)); put(l, o.x + k, y, 0, 0.7, 0.035); } X.globalAlpha = a0; } } };
  let pace_ = 0, wayT = 0, tT = 0;
  /** The ground of place k on the colour c that is there. way: how far the road has run, t: seconds. */
  const topS = c => sprite('topfade' + c, 8, 64, () => { const q = X.createLinearGradient(0, -32, 0, 32); for (let i = 0; i <= 8; i++) { const v = i / 8; q.addColorStop(v, ink(c, (1 - v * v * (3 - 2 * v)) * 0.9)); } X.fillStyle = q; X.fillRect(-5, -33, 10, 66); });
  function under(k, way, t, c, g) { const o = IN[k] || IN.field, { W, H } = V, a0 = X.globalAlpha, dt = t - tT; if (dt > 0 && dt < 0.2) pace_ += ((way - wayT) / dt - pace_) * min(1, dt * 4); tT = t; wayT = way; if (!(g && g.p && Beds.draw(k, way, t, c))) { X.globalAlpha = a0 * o.light; stamp(soft(W_), W / 2, H * 0.42, 0, W * 0.0085, H * 0.0062); X.globalAlpha = a0; } if (g && g.p) { Beds.air(k, way, calm ? 0 : t, pace_); Beds.breath(k, g, t, pace_); } if (g && g.river && !calm) { const l = line(W_); X.globalAlpha = a0 * 0.17; strew(3, 420, 1.55, way, 13, (u, y, h) => put(l, W * (0.2 + 0.6 * u), y, 0, 0.7, 0.9 + 0.7 * hash(h + 1))); X.globalAlpha = a0; } /* in a path the air rushes past */
    if (g && g.p) { mark(g, way, t); if (o.track && !(g.dead > 0)) o.track(g, way, t); }
    const s = topS(c); X.drawImage(s.c, 2, 0, 4, s.c.height, 0, 0, W, V.top + 118); /* under the score it is always calm */
  }
  const has = k => !!IN[k], warm = (k, c) => [...Beds.warm(k, c), ...({ wild: [() => line('#eaffc0')] }[k] || [() => line(W_)]), () => soft(W_), ...(Beds.LAND[k] || [c]).map(q => () => topS(q))];
  return { has, under, warm, burst: (...a) => Beds.burst(...a) };
})();
