"use strict";
/* JOURNEY (31 December 2026), rules only; the looks are in at_walls.js. It lies on top of moves.js.
   He sent two pictures, the canyon and the giant: "make places like in Subway or Temple Run, I mean like these two, something should be going on". So a place is a road you travel: once in every chapter the black walls of the place close in and you fly through it. Every place has a path of its own, a fork, and its giant. What is black hurts, so nobody has to ask what he may touch.
   A path is the river of moves.js: two banks known every GAP points. New: banks that move by themselves (B: what grows out of a wall, wave: the whole wall sways) and isles in the middle of the road. */
(D => {
  const { Drift, FORMS, OF, NEVER, clamp } = D, GAP = 20, soft = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, mixn = (a, b, k) => a + (b - a) * k;
  /* c(i): the middle of the road, w(i): how wide. o: what else is there. gold(i): x of a coin at i, or nothing. */
  function lay(g, name, n, c, w, o = {}, gold) {
    const { W } = g, L = [], R = [], easy = clamp(58 - 13 * (g.lvl - 1), 0, 58), x0 = clamp(g.p.x, W * 0.36, W * 0.64); for (let i = 0; i < n; i++) { const k = soft((i - 2) / 11) * soft((n - 3 - i) / 9), wd = mixn(W * 1.7, Math.min(W - 40, w(i) + easy), k), m = clamp(mixn(x0, c(i), soft((i - 5) / 14)), Math.min(W / 2, wd / 2 + 12), Math.max(W / 2, W - wd / 2 - 12)); L.push(m - wd / 2); R.push(m + wd / 2); }
    for (const q of o.isles || []) q.w -= easy * 0.22; g.river = { L, R, l: L.map(() => 0), r: R.map(() => 0), n, y: -16, t: 0, name, B: [], isles: [], ...o }; if (gold) for (let i = 13; i < n - 9; i++) { const x = gold(i, (L[i] + R[i]) / 2, (R[i] - L[i]) / 2); if (x !== undefined) g.stars.push({ x, y: -16 - i * GAP, t: 0, row: -1, bank: 1 }); }
    const T = n * GAP / Math.max(150, g.road); g.hush = Math.max(g.hush, T + 1.4); g.huntT = Math.max(g.huntT, T + 2); g.toolT = Math.max(g.toolT, T + 3); g.starT = Math.max(g.starT, T + 1.5); g.ev.push({ k: 'river', name }); return T + 1.2; }
  const chaser = (g, at, t, dx = 0) => at(t, () => { if (g.p.y < g.H - 210) g.hunt('chase', clamp(g.p.x + dx, 20, g.W - 20), g.H + 12, { s: 118 * g.size, w: 0.85, hD: 3.2 }); }), PI = Math.PI, long = h => Math.round(54 + 6 * clamp(h, 0, 3)), room_ = (h, a, z) => clamp(a - (a - z) * clamp(h, 0, 3) / 3, z, a);
  /* Something that grows out of a wall while it comes to you. i: where, s: -1 left, 1 right, a: how far, w: half its foot in GAPs, sharp: a tooth, or a round belly. */
  const grown = (Q, q) => soft((Q.y - q.i * GAP - 20) / 190) * (1 - (Q.easy || 0));
  function bulge(Q, i, s) { let m = 0; for (const q of Q.B) { const u = Math.abs(i - q.i) / q.w; if (q.s === s && u < 1) m = Math.max(m, q.a * grown(Q, q) * (q.sharp ? 1 - u : 0.5 + 0.5 * Math.cos(u * PI))); } return m; }

  Object.assign(FORMS, {
    /* Sea: the walls sway like weed in the swell, both together: go with them. */
    strait(g, h, at) { const { W } = g, s = g.one([-1, 1]), A = room_(-h + 3, 62, 34); if (h > 0.8) chaser(g, at, 2.2); return lay(g, 'strait', long(h), i => W / 2 + s * A * Math.sin((i - 9) / 7.5), () => room_(h, 190, 150), { wave: room_(-h + 3, 26, 12) }, (i, m) => i % 3 ? undefined : m); },
    /* Ice: a gorge with sharp corners, and teeth of ice that grow out of the walls, left, right, left. */
    gorge(g, h, at) { const { W } = g, n = long(h) + 4, s = g.one([-1, 1]), B = [], d = Math.round(room_(h, 9, 7)); for (let i = 18, j = 0; i < n - 11; i += d, j++) B.push({ i, s: j % 2 ? s : -s, a: room_(-h + 3, 80, 54), w: 2.8, sharp: 1 }); return lay(g, 'gorge', n, i => { const u = (i - 14) / (2 * d), q = Math.abs(u - Math.floor(u) - 0.5) * 4 - 1; return W / 2 - s * 26 * q; }, () => room_(h, 236, 212), { B, sharp: 1 }, (i, m, w) => { const q = B.find(o => o.i === i); return q ? m - q.s * (w - 24) : undefined; }); },
    /* Lava: a tube that breathes. Its walls swell, first they glow. */
    tube(g, h, at) { const { W } = g, n = long(h) + 4, s = g.one([-1, 1]), B = [], d = Math.round(room_(h, 12, 9)); for (let i = 18, j = 0; i < n - 11; i += d, j++) B.push({ i, s: j % 2 ? s : -s, a: room_(-h + 3, 82, 56), w: 5.6 }); if (h > 1.2) chaser(g, at, 2.6); return lay(g, 'tube', n, i => W / 2 + s * 22 * Math.sin(i / 9), () => room_(h, 228, 204), { B }, (i, m, w) => { const q = B.find(o => Math.abs(o.i - i) <= 2 && (o.i - i) % 2 === 0); return q ? m - q.s * (w - 34) : undefined; }); },
    /* Storm: through the middle of the cloud. */
    clouds(g, h, at) { const { W } = g, s = g.one([-1, 1]), A = room_(-h + 3, 74, 46); return lay(g, 'clouds', long(h), i => W / 2 + s * A * Math.sin((i - 9) / 6.4), i => room_(h, 214, 178) - 34 * Math.pow(Math.abs(Math.cos(i * 0.45)), 2.4), { flash: 1 }, (i, m) => i % 3 ? undefined : m); },
    /* Desert: between the ribs of something that was very large. */
    ribs(g, h, at) { const { W } = g, s = g.one([-1, 1]); if (h > 0.8) chaser(g, at, 2.4); return lay(g, 'ribs', long(h) + 2, i => W / 2 + s * room_(-h + 3, 46, 26) * Math.sin((i - 9) / 11), i => { const u = ((i - 12) % 6 + 6) % 6; return room_(h, 236, 214) - (u < 1 ? 74 : u < 2 ? 40 : 0); }, { rib: 1 }, (i, m, w) => (i - 12) % 6 === 0 ? m : (i - 12) % 6 === 3 ? m + s * (i % 4 ? -1 : 1) * (w - 40) : undefined); },
    /* Jungle: under the roots. The road winds, and a trunk stands in it now and then. */
    roots(g, h, at) { const { W } = g, n = long(h) + 8, s = g.one([-1, 1]), isles = [], wide = room_(h, 286, 262), mid = i => W / 2 + s * 36 * Math.sin((i - 9) / 7); for (let i = 20, j = 0; i < n - 16; i += 15, j++) isles.push({ i, n: 8, x: mid(i + 4), w: room_(-h + 3, 32, 25) }); return lay(g, 'roots', n, mid, () => wide, { isles }, fork(isles, W)); },
    /* Space: moons on the road, one left, one right, one in the middle. */
    moons(g, h, at) { const { W } = g, n = long(h) + 8, s = g.one([-1, 1]), isles = [], r = room_(-h + 3, 56, 42); for (let i = 19, j = 0; i < n - 13; i += Math.round(room_(h, 13, 11)), j++) isles.push({ i, n: 2 * r / GAP, x: W / 2 + [s, -s, 0][j % 3] * W * 0.2, w: r, round: 1, id: j }); return lay(g, 'moons', n, i => W / 2 + s * 10 * Math.sin(i / 9), () => W - 52, { isles }, (i, m, w) => { const q = i % 2 ? undefined : isles.find(o => Math.abs(o.i + o.n / 2 - i) < 2.6); return q ? q.x + (q.x > W / 2 + 5 || q.x > W / 2 - 5 && s > 0 ? -1 : 1) * (q.w + 38) : undefined; }); },
    /* Everywhere: the road parts. One side is full of coins, a shadow comes down on it. */
    fork(g, h, at) { const { W } = g, n = long(h) + 8, s = g.one([-1, 1]), isles = [{ i: 19, n: 13, x: W / 2 - s * 16, w: room_(-h + 3, 58, 42) }, { i: 40, n: 12, x: W / 2 + s * 18, w: room_(-h + 3, 58, 42) }]; if (h > 1.1) for (const [t, q] of [[0.7, s], [2.6, -s]]) at(t, () => g.fall(W / 2 + q * W * 0.3, g.speed(h) * 0.9)); return lay(g, 'fork', n, () => W / 2, () => W - 66, { isles }, fork(isles, W, s)); },
    /* Whose turn it is. */
    journey(g, h, at) { if (g.river) return 0.5; const own = PATHS[g.place] || PATHS.field, k = g.pick('path' + g.place, g.novice && g.lvl < 4 ? own.slice(0, 1) : [...own, 'fork', 'giant']); if (k === 'giant') g.wonder = 1; return FORMS[k](g, h, at); } });
  function fork(isles, W, s = 1) { return (i, m, w) => { const j = isles.findIndex(o => i >= o.i - 1 && i <= o.i + o.n); if (j < 0 || i % 2) return undefined; const o = isles[j], q = j % 2 ? -s : s; return q > 0 ? (o.x + o.w * shape(o, i) + m + w) / 2 : (o.x - o.w * shape(o, i) + m - w) / 2; }; }
  const PATHS = { field: ['canyon'], sea: ['strait'], storm: ['clouds'], lava: ['tube'], space: ['moons'], frost: ['gorge'], wild: ['roots'], dune: ['ribs'] };
  /* How wide an isle is at i, 0..1. */
  const shape = (o, i) => { const u = (i - o.i) / o.n * 2 - 1; return Math.abs(u) >= 1 ? 0 : o.round ? Math.sqrt(1 - u * u) : Math.pow(1 - u * u, 0.62); };
  OF.path = ['canyon', 'strait', 'gorge', 'tube', 'clouds', 'ribs', 'roots', 'moons', 'fork']; for (const b of Object.keys(OF)) if (b !== 'path') NEVER.push(['path', b]); for (const k of ['journey', ...OF.path]) Drift.NEWF.add(k);

  const P = Drift.prototype, { banks, flowBanks, startWave } = P;
  Object.assign(P, {
    /* What moves in the walls is added here, so that everybody who asks for the banks knows it. */
    banks(y) { const B = banks.call(this, y), Q = this.river; if (!B || !(Q.wave || Q.B && Q.B.length)) return B; const u = (Q.y - y) / GAP, i = Math.floor(u), f = u - i; if (Q.B.length) { B[0] += mixn(bulge(Q, i, -1), bulge(Q, i + 1, -1), f); B[1] -= mixn(bulge(Q, i, 1), bulge(Q, i + 1, 1), f); } if (Q.wave) { const s = Q.wave * soft((u - 8) / 8) * soft((Q.n - 8 - u) / 6) * Math.sin(u * 0.17 - Q.t * 1.9); B[0] += s; B[1] += s; } return B; },
    /* The part of the road that x is on: between the banks, or between a bank and an isle. */
    lane(y, x) { const B = this.banks(y); if (!B) return null; const Q = this.river; for (const o of Q.isles || []) { const w = o.w * shape(o, (Q.y - y) / GAP); if (w > 0) { if (x < o.x) B[1] = Math.min(B[1], o.x - w); else B[0] = Math.max(B[0], o.x + w); } } return B; },
    flowBanks(dt, d_, go, hit) {
      const Q = this.river, { p } = this; if (Q && !Q.giant && !Q.out && Q.y - (Q.n - 6) * GAP > p.y) { Q.out = 1; this.fountain(p.x, p.y - 110, 4); this.ev.push({ k: 'wayOut', x: p.x, y: p.y }); } /* you are through: the road opens, four coins */
      if (Q && !Q.giant) { const calm = this.act > 0 || this.safe || this.grace > 0 || this.wave.rest, I = Q.isles || [], at = y => { for (const o of I) { const w = o.w * shape(o, (Q.y - y) / GAP); if (w > 0) return [o, w]; } return null; };
        Q.easy = clamp((Q.easy || 0) + (calm ? 5 : -3) * dt, 0, 1);
        for (const o of I) { const m = Q.y - (o.i + o.n / 2) * GAP; if (o.w0 === undefined) o.w0 = o.w; const by = calm && Math.abs(p.x - o.x) < o.w0 + 40 && Math.abs(p.y - m) < o.n * GAP / 2 + 90 ? 0 : 1; o.w += (o.w0 * by - o.w) * Math.min(1, dt * (by ? 4 : 13)); } /* it gives way to you while nothing can hurt you */
        if (I.length && !calm) for (const oy of [-7, 0, 7]) { const q = at(p.y + oy); if (q && Math.abs(p.x - q[0].x) < q[1] + this.r - 4) { const s = p.x < q[0].x ? -1 : 1; hit({ kind: 'bank', x: q[0].x + s * (q[1] - 6), y: p.y, a: s < 0 ? PI : 0, r: 12 }); break; } }
        if (I.length) { for (const d of this.darts) { if (d.gone || !d.in || d.food || d.kind === 'king' || d.seg || d.spar) continue; const q = at(d.y); if (q && Math.abs(d.x - q[0].x) < q[1] - d.r * 0.3) { if (this.yours(d.x, d.y, d)) this.wreck(d.x, d.y, d.a, d); else d.gone = true; } } for (const s of this.stars) if (!s.bank && !s.fly && !s.got) { const q = at(s.y); if (q && Math.abs(s.x - q[0].x) < q[1] + 8) s.got = 1; } } }
      return flowBanks.call(this, dt, d_, go, hit); },
    /* Once in every chapter, at the end of its first or second wave. */
    startWave() { startWave.call(this); const w = this.wave, K = this.kinds; if (w.i === 1) this.trip = this.lvl > (this.novice ? 1 : 0) && !this.demo && !this.les ? this.lvl % 2 ? 2 : 1 : 0; if (!this.trip || w.i < this.trip || w.i > 2 || !this.plan.length || this.plan.includes('canyon') || this.plan.includes('giant') || K.some(k => ['maw', 'flood', 'hand', 'ring', 'king', 'long'].includes(k))) return; this.trip = 0; this.plan.push('journey'); this.wave.T += 2.5; } });
  P.isleAt = (Q, o, i) => o.w * shape(o, i); P.grownAt = grown;
})(typeof module === 'undefined' ? { Drift, FORMS, OF, NEVER, clamp } : require('./game.js'));
