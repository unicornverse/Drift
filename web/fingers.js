/* Human fingers, to measure the tricks and the balance. node fingers.js [lab|runs|all] [runs] [only this character]. GAME=path tests another game.js.
   A finger here is a real hand: it sees late, moves in smooth pushes (minimum jerk) that miss a little, trembles at rest, and the phone reports it in whole pixels.
   It is a model, not a person: use it to compare two versions and to find a trick that a hand cannot do, never as proof of fun. */
const { Drift, KEYS, ORBS, PKEYS, clamp } = require(process.env.GAME || './game.js'), W = 412, H = 892, TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a), nrm = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(TAU * Math.random()), one = a => a[Math.floor(Math.random() * a.length)];
const bell = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (10 - 15 * u + 6 * u * u); // how far a smooth push has come. Its top speed is 1.875 * way / time

class Finger {
  /* shaky: 0 a calm hand, 1 a trembling one (about 3 points at rest). */
  constructor(shaky = Math.random()) {
    this.t = 0; this.x = 0; this.y = 0; this.pushes = []; this.ox = 0; this.oy = 0; this.dx = 0; this.dy = 0; this.shaky = shaky; this.hz = rnd(60, 120); this.next = 0; this.seen = [0, 0];
    this.trem = Array.from({ length: 6 }, (_, i) => [rnd(6, 12), rnd(0, TAU), (0.15 + shaky * 0.75) * rnd(0.4, 1) / 1.7, i % 2]);
  }
  /* A push of dx, dy in T seconds. Aim is wrong by a few percent; quick ones shoot over and are taken back. */
  push(dx, dy, T, err = 0.05) {
    const l = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + nrm() * err, v = 1.875 * l / T, over = v > 900 && Math.random() < 0.6 ? rnd(0.04, 0.13) : 0, L = l * (1 + over + nrm() * err); this.pushes.push({ dx: Math.cos(a) * L, dy: Math.sin(a) * L, t: this.t, T });
    if (over) this.pushes.push({ dx: -Math.cos(a) * l * over * 0.8, dy: -Math.sin(a) * l * over * 0.8, t: this.t + T + 0.03, T: 0.16 });
  }
  /* Any curve: f(0..1) gives the place, from 0, 0. */
  draw(f, T) { this.pushes.push({ f, t: this.t, T }); }
  /* What the pushes under way will still add. */
  left(at = 1e9) { let x = 0, y = 0; for (const p of this.pushes) { const u = clamp((this.t - p.t) / p.T, 0, 1), w = clamp((this.t + at - p.t) / p.T, 0, 1); if (p.f) { const a = p.f(u), b = p.f(w); x += b[0] - a[0]; y += b[1] - a[1]; } else { x += p.dx * (bell(w) - bell(u)); y += p.dy * (bell(w) - bell(u)); } } return [x, y]; }
  /* The hand brakes: what is under way ends within a tenth of a second. */
  stop() { const v = this.left(0.02); this.place(); this.pushes = [{ dx: v[0] * 2.4, dy: v[1] * 2.4, t: this.t - 0.05, T: 0.15 }]; const u = bell(1 / 3); this.ox -= v[0] * 2.4 * u; this.oy -= v[1] * 2.4 * u; }
  place() { let x = 0, y = 0; for (const p of this.pushes) { const u = clamp((this.t - p.t) / p.T, 0, 1); if (p.f) { const a = p.f(u); x += a[0]; y += a[1]; } else { x += p.dx * bell(u); y += p.dy * bell(u); } } this.ox += x; this.oy += y; }
  now() { let x = this.ox + this.dx, y = this.oy + this.dy; for (const p of this.pushes) { const u = clamp((this.t - p.t) / p.T, 0, 1); if (p.f) { const a = p.f(u); x += a[0]; y += a[1]; } else { x += p.dx * bell(u); y += p.dy * bell(u); } } for (const [f, a, s, k] of this.trem) { const q = Math.sin(TAU * f * this.t + a) * s; if (k) x += q; else y += q; } return [x, y]; }
  /* One frame of the phone: the touches that came since the last one, as whole pixels. */
  frame(dt, move) {
    const end = this.t + dt, k = Math.exp(-dt / 0.8), s = 0.35 + this.shaky * 0.9; this.dx = this.dx * k + nrm() * s * Math.sqrt(1 - k * k); this.dy = this.dy * k + nrm() * s * Math.sqrt(1 - k * k); // a slow drift
    while (this.next < end) { this.t = this.next; const q = this.now().map(Math.round); if (q[0] !== this.seen[0] || q[1] !== this.seen[1]) move(q[0] - this.seen[0], q[1] - this.seen[1]); this.seen = q; this.next += rnd(0.85, 1.15) / this.hz; }
    this.t = end; this.pushes = this.pushes.filter(p => { if (end < p.t + p.T) return true; if (p.f) { const a = p.f(1); this.ox += a[0]; this.oy += a[1]; } else { this.ox += p.dx; this.oy += p.dy; } return false; });
  }
}
/* A circle as people draw it in a hurry: an egg, not quite round, not quite closed (or a bit too far), its middle drifting. */
function circle(r = rnd(45, 85)) { const a0 = rnd(0, TAU), way = Math.random() < 0.5 ? 1 : -1, turn = rnd(0.84, 1.08) * TAU, sq = rnd(0.68, 1), tilt = rnd(0, Math.PI), wob = rnd(0, 0.14), wa = rnd(0, TAU), wx = rnd(-0.35, 0.35) * r, wy = rnd(-0.35, 0.35) * r;
  const at = u => { const s = u * 0.75 + bell(u) * 0.25, a = a0 + way * turn * s, q = r * (1 + wob * Math.sin(2 * a + wa)), x = Math.cos(a) * q, y = Math.sin(a) * q * sq; return [Math.cos(tilt) * x - Math.sin(tilt) * y + wx * s, Math.sin(tilt) * x + Math.cos(tilt) * y + wy * s]; }, o = at(0); return { f: u => { const q = at(u); return [q[0] - o[0], q[1] - o[1]]; }, r, turn, mid: [-o[0], -o[1]], T: clamp(r / 65 * rnd(0.65, 1.2), 0.6, 1.3) }; }

/* The push that cuts in behind a dart that is going past: x, y where it is from you, vx, vy how it flies. */
function hook(x, y, vx, vy) { const v = Math.hypot(vx, vy) || 1, ux = vx / v, uy = vy / v, off = x * -uy + y * ux, way = Math.sign(off) || 1, D = Math.abs(off) + rnd(30, 60); return [-uy * way * D, ux * way * D, rnd(0.13, 0.2)]; }

/* ---- whole runs ---- */
/* late: seconds from the eye to the finger. every: seconds between two decisions. wrong: how badly speeds and gaps are judged. eyes: how many things are watched at once. use: how often it thinks of its trick. */
const HANDS = { beginner: { late: 0.3, every: 0.28, wrong: 1.9, eyes: 4, use: 0.4 }, average: { late: 0.25, every: 0.21, wrong: 1.2, eyes: 5, use: 0.7 }, good: { late: 0.21, every: 0.15, wrong: 0.6, eyes: 7, use: 0.9 } };
const TIMES = [0.03, 0.07, 0.11, 0.15, 0.19, 0.23, 0.28, 0.33, 0.4, 0.48, 0.57]; // the moments it thinks ahead
class Human {
  constructor(g, kind, plays = true) { Object.assign(this, HANDS[kind], { g, f: new Finger(), wait: 0, past: [], plays, tries: 0, hits: 0, open: null, busy: 0 }); }
  see() { const g = this.g; this.past.push({ t: g.t, darts: g.darts.filter(d => d.in).map(d => ({ x: d.x, y: d.y, vx: d.vx, vy: d.vy, r: d.r, swim: d.swim, base: d.base, s: d.s })), walls: g.walls.map(w => ({ y: w.y, gap: w.gap, gw: w.gw, v: w.v })), booms: g.booms.filter(b => !b.done).map(b => ({ x: b.x, y: b.y, R: b.R, left: b.T - b.t })) }); while (this.past.length > 2 && g.t - this.past[1].t >= this.late) this.past.shift(); return this.past[0]; }
  /* What it believes is there now: what it saw a moment ago, moved on by guess. */
  guess(s) { const { g, wrong } = this, p = g.p, slow = g.on.slow > 0 ? 0.38 : g.on.ice > 0 ? 0 : 1, ago = (g.t - s.t) * slow, L = [];
    for (const d0 of s.darts) { const d = { ...d0 }; if (d.swim != null && d.base != null) { d.w0 = d.swim + nrm() * 0.35 * wrong; let x = 0, y = 0; for (let i = 0; i < 4; i++) { const a = d.base + Math.sin(d.w0 + 4.6 * ago * (i + 0.5) / 4) * 0.75; x += Math.cos(a) * d.s / 4; y += Math.sin(a) * d.s / 4; } d.vx = x; d.vy = y; d.w0 += 4.6 * ago; } // people see that it weaves, and guess where in the weave it is
      const k = slow * (1 + nrm() * 0.09 * wrong), x = d.x + d.vx * ago + nrm() * 3 * wrong, y = d.y + d.vy * ago + nrm() * 3 * wrong, rx = x - p.x, ry = y - p.y, vv = d.vx * d.vx + d.vy * d.vy + 1, tc = clamp(-(rx * d.vx + ry * d.vy) / vv, 0, 1.2), miss = Math.hypot(rx + d.vx * tc, ry + d.vy * tc); L.push({ x, y, vx: d.vx * k, vy: d.vy * k, r: d.r, tc, miss, far: Math.hypot(rx, ry), rank: miss + tc * 130 + Math.hypot(rx, ry) * 0.2, w0: d.w0, base: d.base, s: d.s * k }); }
    L.sort((a, b) => a.rank - b.rank); L.length = Math.min(L.length, this.eyes); return { darts: L, walls: s.walls.map(w => ({ ...w, v: w.v * slow, y: w.y + w.v * ago })), booms: s.booms.map(b => ({ ...b, left: b.left - ago })) }; }
  cost(q, dx, dy, T, close) { const { g } = this, p = g.p; let v = 0;
    for (const t of TIMES) { const [lx, ly] = this.f.left(t), k = bell(t / T), x = clamp(p.x + lx + dx * k, 10, W - 10), y = clamp(p.y + ly + dy * k, 60, H - 10); this.end = [x, y];
      for (const d of q.darts) { let X = d.vx * t, Y = d.vy * t; if (d.w0 != null) { const n = 1 + Math.round(t / 0.1); X = Y = 0; for (let i = 0; i < n; i++) { const a = d.base + Math.sin(d.w0 + 4.6 * t * (i + 0.5) / n) * 0.75; X += Math.cos(a) * d.s * t / n; Y += Math.sin(a) * d.s * t / n; } } const e = Math.hypot(d.x + X - x, d.y + Y - y), m = close ? 27 : 34; if (e < m) v += (m - e) * (e < 17 ? 3.4 : 1.7); }
      for (const w of q.walls) { const e = w.y + w.v * t - y; if (e < 25 && e > -190) v += Math.max(0, Math.abs(x - w.gap) - w.gw / 2 + 24) * (e > -30 ? 2 : 0.25); }
      for (const b of q.booms) { const e = Math.hypot(b.x - x, b.y - y), R = b.R + 22; if (e < R) v += (R - e) * (b.left - t < 0.35 ? 1.4 : 0.45); } } return v; }
  /* Something to go for: an orb, a coin, or in a hunt the nearest prey. */
  want(q) { const { g } = this, p = g.p, hunt = Object.keys(g.on).some(k => ORBS[k].safe && k !== 'space' && g.on[k] > 0.5); if (hunt && q.darts.length) { const d = q.darts.slice().sort((a, b) => a.far - b.far)[0]; return { x: d.x + d.vx * 0.2, y: d.y + d.vy * 0.2, w: 0.9, hunt }; }
    if (g.orbs.length && g.orbs[0].t > this.late) { const o = g.orbs.slice().sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; return { x: o.x, y: o.y, w: 0.42 }; }
    const c = g.stars.filter(s => s.t > this.late).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0]; return c ? { x: c.x, y: c.y, w: g.pal === 'puff' && this.plays ? 0.36 : 0.26 } : { x: W / 2, y: H * 0.62, w: 0.05 }; }
  /* Its trick, if this is the moment. True: it is doing it now. */
  tryTrick(q, best) { const { g, f } = this, p = g.p; if (g.safe || Math.random() > this.use) return false; const pal = g.pal, close = q.darts.filter(d => d.far < 150), start = (T, more) => { this.tries++; this.open = { t: g.t, T, ...more }; this.busy = T; };
    if (pal === 'zip' && g.pw >= 1 && (best > 60 || close.length > 3)) { let b = null, m = 1e9; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, D = rnd(120, 230), x = p.x + Math.cos(a) * D, y = p.y + Math.sin(a) * D; if (x < 50 || x > W - 50 || y < 110 || y > H - 60) continue; let v = Math.random() * 20; for (const d of q.darts) for (const t of [0.4, 0.55, 0.7]) { const e = Math.hypot(d.x + d.vx * t - x, d.y + d.vy * t - y); if (e < 60) v += 60 - e; } for (const w of q.walls) v += Math.max(0, Math.abs(x - w.gap) - w.gw / 2 + 20) * (Math.abs(w.y + w.v * 0.5 - y) < 60 ? 3 : 0.2); for (const o of q.booms) v += Math.max(0, o.R + 20 - Math.hypot(o.x - x, o.y - y)); if (v < m) { m = v; b = [Math.cos(a) * D, Math.sin(a) * D, D]; } } if (!b) return false; const T = 1.875 * b[2] / rnd(1500, Math.min(4000, b[2] * 1.875 / 0.09)); f.stop(); f.push(b[0], b[1], T, 0.08); start(T + 0.12); return true; }
    if (pal === 'tank' && g.pw > 0.5 && !g.hide && best > 25 && !q.darts.some(d => d.miss < 20 && d.tc < 0.22)) { f.stop(); start(0.45); return true; }
    if (pal === 'mix' && g.pw >= 1) { const d = q.darts.filter(d => d.far < 135 && d.far > 35 && d.miss < 45).sort((a, b) => a.tc - b.tc)[0]; if (d) { const l = d.far, D = rnd(20, 45); f.stop(); f.push((d.x - p.x) / l * D, (d.y - p.y) / l * D, rnd(0.12, 0.2), 0.12); start(0.22); return true; } }
    if (pal === 'kit' && g.pw >= 1) { let b = null, m = best + 25; for (const d of q.darts) if (d.miss < 60 && d.tc < 0.14 && d.far < 85 && d.w0 == null) { const h = hook(d.x - p.x, d.y - p.y, d.vx, d.vy), v = this.cost(q, h[0], h[1], h[2]); if (v < m) { m = v; b = h; } } if (b) { f.stop(); f.push(b[0], b[1], b[2], 0.1); start(b[2] + 0.1); return true; } }
    return false; }
  act(dt) { const { g, f } = this, s = this.see(), p = g.p; this.wait -= dt; this.busy -= dt; if (this.open && g.t - this.open.t > this.open.T + 0.05) this.open = null;
    if (this.wait <= 0 && this.busy <= 0) { this.wait = this.every * rnd(0.7, 1.35); const q = this.guess(s), goal = this.want(q), close = g.pal === 'nib' && this.plays; let best = 1e9, m = null;
      const gx = goal.x - p.x, gy = goal.y - p.y, gl = Math.hypot(gx, gy) || 1, [lx, ly] = f.left(), try_ = (dx, dy, T) => { let v = this.cost(q, dx, dy, T, close) + Math.random() * 9 * this.wrong; if (goal.hunt) v = Math.random() * 5; const [x, y] = [p.x + lx + dx, p.y + ly + dy]; v += Math.hypot(goal.x - x, goal.y - y) * goal.w + Math.hypot(dx, dy) * 0.03; if (v < best) { best = v; m = [dx, dy, T]; this.raw = v; } };
      try_(0, 0, 0.3); { const D = Math.min(gl, rnd(90, 170)); try_(gx / gl * D - lx, gy / gl * D - ly, 0.16 + Math.sqrt(D) * rnd(0.022, 0.034)); }
      const a0 = rnd(0, 1); for (const D of [32, 70, 125]) for (let i = 0; i < 12; i++) { const a = (i + a0) / 12 * TAU, dx = Math.cos(a) * D, dy = Math.sin(a) * D; if (p.x + dx < 0 || p.x + dx > W || p.y + dy < 50 || p.y + dy > H) continue; try_(dx, dy, 0.115 + D * rnd(0.0006, 0.0011)); }
      for (const w of q.walls) if (w.y < p.y && p.y - w.y < 260) { const dx = w.gap - p.x - lx, D = Math.abs(dx); if (D > 15) try_(dx, 0, 0.16 + Math.sqrt(D) * 0.02); }
      if (this.plays && g.pal) { const risk = this.cost(q, m[0], m[1], m[2], close); if (this.tryTrick(q, risk)) return f.frame(dt, (x, y) => g.move(x, y)); if (g.pal === 'tank' && g.hide && g.pw > 0.12 && q.darts.some(d => d.far < 130)) return f.frame(dt, (x, y) => g.move(x, y)); }
      if (Math.hypot(m[0], m[1]) > 3) f.push(m[0], m[1], m[2]); }
    f.frame(dt, (x, y) => g.move(x, y)); }
}
/* plays: false is somebody who does not know the trick. */
function run(kind, pal = null, { plays = true, pool = KEYS, cap = 300, mode = 'medium', teach = false, first = null } = {}) {
  const g = new Drift(W, H, { mode, pool, pal, teach, first }), h = new Human(g, kind, plays); Object.assign(g, { tricks: 0, wasted: 0, fulls: 0, dull: 0, kills: 0 }); let calm = 0;
  while (!g.over && g.t < cap) { h.act(1 / 60); for (let i = 0; i < 2; i++) if (!g.over) g.step(1 / 120); let ev = false;
    for (const e of g.ev) { if (e.k === 'pop') g.kills++; if (e.k === 'full') g.fulls++; if (e.k === 'trick') { g.tricks++; if (h.open && !h.open.hit) { h.open.hit = 1; h.hits++; } else if (!['nib', 'puff', 'lull', 'wisp'].includes(pal)) g.wasted++; } if (/pop|near|star|coin|orb|through/.test(e.k)) ev = true; } g.ev.length = 0;
    calm = ev || g.darts.some(d => Math.hypot(d.x - g.p.x, d.y - g.p.y) < 170) || g.booms.length || g.walls.some(w => w.y < g.p.y && g.p.y - w.y < 300) ? 0 : calm + 1 / 60; if (calm > 1.5) g.dull += 1 / 60; } // dull: a second and a half without danger near, a coin or an orb
  g.tries = h.tries; g.hits = h.hits; return g; }

/* ---- the lab: one trick at a time, no danger to life ---- */
const lab = { quiet(pal) { const g = new Drift(W, H, { pal }); g.flow = () => {}; g.starT = 1e9; g.p = { x: W / 2, y: H / 2 }; return g; }, go(g, f, secs, each) { for (let i = 0; i < secs * 60; i++) { f.frame(1 / 60, (x, y) => g.move(x, y)); g.step(1 / 120); g.step(1 / 120); if (each) each(g, i / 60); } } };
const pct = (a, b) => (100 * a / Math.max(1, b)).toFixed(0) + '%', at = (a, f) => a.slice().sort((x, y) => x - y)[Math.floor(a.length * f)] || 0;
function labs(N = 400) {
  const heard = g => { const n = g.ev.filter(e => e.k === 'trick').length; g.ev.length = 0; return n; };
  { let ok = 0, bad = 0, slow = 0; const flick = (v0, v1, D0, D1) => { const g = lab.quiet('zip'), f = new Finger(); lab.go(g, f, 0.3); g.ev.length = 0; g.pw = 1; const D = rnd(D0, D1), a = rnd(0, TAU), T = Math.max(0.07, 1.875 * D / rnd(v0, v1)); f.push(Math.cos(a) * D, Math.sin(a) * D, T); lab.go(g, f, T + 0.15); return heard(g) > 0; };
    for (let i = 0; i < N; i++) { if (flick(1500, 4000, 90, 180)) ok++; if (flick(400, 1200, 40, 170)) bad++; if (flick(100, 300, 20, 150)) slow++; } console.log('Zip   flicks that leap', pct(ok, N), '| normal dodges that leap by accident', pct(bad, N), '| slow drags', pct(slow, N)); }
  { const wait = []; let flips = 0, never = 0, creep = 0; for (let i = 0; i < N; i++) { const g = lab.quiet('tank'), f = new Finger(), D = rnd(40, 140), a = rnd(0, TAU), T = 0.16 + D * 0.001; lab.go(g, f, 0.02); f.push(Math.cos(a) * D, Math.sin(a) * D, T); lab.go(g, f, T + (f.pushes[1] ? 0.19 : 0)); let was = g.hide, first = was ? 0 : null, n = 0; lab.go(g, f, 1.3, (g, t) => { if (g.hide !== was) { was = g.hide; if (was && first === null) first = t; else n++; } }); if (first === null) never++; else wait.push(first); if (n) flips++; const h = lab.quiet('tank'), q = new Finger(); q.push(0, 200, 2.5); let c = 0; lab.go(h, q, 2, (g, t) => { if (t > 0.6 && t < 1.9 && g.hide) c = 1; }); creep += c; }
    console.log('Tank  hides after stopping: middle', at(wait, 0.5).toFixed(2), 's, slowest tenth', at(wait, 0.9).toFixed(2), 's | never', pct(never, N), '| flickers', pct(flips, N), '| hides while moving slowly', pct(creep, N)); }
  { let ok = 0, hooked = 0, dodge = 0, sec = 0; for (let i = 0; i < N; i++) { const g = lab.quiet('kit'), f = new Finger(), c = circle(); lab.go(g, f, 0.3); g.ev.length = 0; g.pw = 1; for (const [x, y] of [[0, 0], [12, 9]]) g.darts.push({ x: g.p.x + c.mid[0] + x, y: g.p.y + c.mid[1] + y, vx: 0, vy: 0.01, a: 0, r: 3, s: 0.01, in: true, near: true }); f.draw(c.f, c.T); let hit = 0; lab.go(g, f, c.T + 0.1, g => { if (heard(g)) hit = 1; }); ok += hit; }
    for (let i = 0; i < N; i++) { const g = lab.quiet('kit'), f = new Finger(), v = rnd(200, 400), off = rnd(18, 55) * one([-1, 1]), a = rnd(0, TAU), ux = Math.cos(a), uy = Math.sin(a); lab.go(g, f, 0.3); g.pw = 1; const d = g.dart(g.p.x - ux * 125 - uy * off, g.p.y - uy * 125 + ux * off, a, v, 6, { in: true }); g.ev.length = 0; lab.go(g, f, Math.max(0.1, 125 / v + rnd(-0.05, 0.13))); const h = hook(d.x - g.p.x, d.y - g.p.y, d.vx, d.vy); f.push(h[0], h[1], h[2], 0.1); lab.go(g, f, 0.35); if (heard(g)) hooked++; } // it starts up to 0.05 s too soon or 0.13 s late
    console.log('Kit   sloppy circles that catch', pct(ok, N), '| curls behind a passing dart that catch', pct(hooked, N)); }
  { let any = 0, right = 0, rest = 0, sec = 0; for (let i = 0; i < N; i++) { const g = lab.quiet('mix'), f = new Finger(), a = rnd(0, TAU), list = []; g.pw = 0; lab.go(g, f, 0.3); g.ev.length = 0; g.pw = 0.9; for (let j = 0; j < 4; j++) { const b = a + j * TAU / 4 + rnd(-0.6, 0.6), D = rnd(60, 125); list.push({ x: g.p.x + Math.cos(b) * D, y: g.p.y + Math.sin(b) * D, vx: 0, vy: 0.01, a: 0, r: 6, s: 0.01, in: true, near: true, n: j }); } g.darts = list.slice(); lab.go(g, f, 0.4); if (heard(g)) rest++; g.pw = 1; g.darts = list.slice(); list.forEach(d => { d.gone = false; }); const t = list[0], l = Math.hypot(t.x - g.p.x, t.y - g.p.y), D = rnd(20, 45); f.push((t.x - g.p.x) / l * D, (t.y - g.p.y) / l * D, rnd(0.12, 0.2), 0.12); lab.go(g, f, 0.3); if (heard(g)) any++; if (t.gone) right++; }
    console.log('Mix   jabs that grab', pct(any, N), '| the one that was meant', pct(right, N), '| grabs while the finger rests', pct(rest, N)); }
}
function runs(N = 40, only) {
  const q = (a, k) => at(a.map(g => g[k]), 0.5), mean = (a, k) => a.reduce((s, g) => s + g[k], 0) / a.length, per = (a, k) => (mean(a, k)).toFixed(1); // middle and mean
  for (const kind of ['average', 'beginner', 'good']) { if (only && only !== 'dot' && kind !== 'average') continue; let base = +process.env.BASE || 0; console.log('\n' + kind + ', Medium, all orbs'); for (const pal of [null, ...PKEYS]) { if (only && (pal ? pal !== only : base)) continue; const a = Array.from({ length: pal ? N : N * 2 }, () => run(kind, pal)), m = mean(a, 't'); if (!pal) base = m;
    console.log(String(pal || 'dot').padEnd(5), 'secs mean', m.toFixed(0).padStart(3), 'middle', q(a, 't').toFixed(0).padStart(3), 'against dot', pct(m, base).padStart(4), '| tricks', per(a, 'tricks').padStart(5), 'meant', per(a, 'tries').padStart(4), 'worked', pct(mean(a, 'hits'), mean(a, 'tries')).padStart(4), 'by itself', per(a, 'wasted').padStart(4), 'filled', per(a, 'fulls').padStart(4), '| orbs', per(a, 'taken'), 'coins', per(a, 'coins'), 'pops', per(a, 'kills'), 'close', per(a, 'near')); } }
}
/* The whole run: how it ends, how dull it gets, how soon a new player unlocks something. */
function whole(N = 60) {
  for (const kind in HANDS) { const died = {}, met = {}; const a = Array.from({ length: N }, () => run(kind)); for (const g of a) { if (g.over) { const k = g.by.gw ? 'walls' : g.by.R ? 'blasts' : g.wave.kind; died[k] = (died[k] || 0) + 1; } for (const m of g.past) for (const k of m.split('+')) met[k] = (met[k] || 0) + 1; } const s = f => a.map(f).reduce((x, y) => x + y, 0) / N;
    console.log('\n' + kind, 'secs', at(a.map(g => g.t), 0.25).toFixed(0), '/', at(a.map(g => g.t), 0.5).toFixed(0), '/', at(a.map(g => g.t), 0.75).toFixed(0), '| orbs', s(g => g.taken).toFixed(1), 'coins', s(g => g.coins).toFixed(0), 'dull', pct(s(g => g.dull), s(g => g.t)), '| under 20 s', pct(a.filter(g => g.t < 20).length, N)); const one_ = {}; for (const k in died) for (const m of k.split('+')) one_[m] = (one_[m] || 0) + died[k] / k.split('+').length; console.log('  deaths for each wave of it met:', Object.keys(met).map(k => k + ' ' + ((one_[k] || 0) / met[k]).toFixed(2)).join(', '));
    const life = Array.from({ length: Math.ceil(N / 4) }, () => { let coins = 9, orbs = 0, t = 0, n = 0, c1 = 0, o1 = 0, o2 = 0; while ((!c1 || !o2) && n < 25) { const pool = KEYS.filter(k => orbs >= ORBS[k].need), g = run(kind, null, { pool, teach: !n }); n++; t += g.t + 6; coins += g.coins; orbs += g.taken; if (!c1 && coins >= 60) c1 = [n, t]; if (!o1 && orbs >= 4) o1 = [n, t]; if (!o2 && orbs >= 9) o2 = [n, t]; } return [c1, o1, o2].map(x => x || [25, t]); }); console.log('  new player, run and minute of the first character, fourth orb, fifth orb:', [0, 1, 2].map(i => at(life.map(l => l[i][0]), 0.5) + ' (' + (at(life.map(l => l[i][1]), 0.5) / 60).toFixed(1) + ' min)').join(', ')); }
}
if (require.main === module) { const [, , what = 'all', n, only] = process.argv; if (what !== 'runs' && what !== 'whole') labs(); if (what === 'runs' || what === 'all') runs(+n || 40, only); if (what === 'whole' || what === 'all') whole(+n || 60); }
module.exports = { Finger, Human, circle, run };
