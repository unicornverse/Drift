"use strict";
const $ = id => document.getElementById(id), cv = $('c'), X = cv.getContext('2d', { alpha: false });
const save = { get(k, d) { try { const v = localStorage.getItem('drift.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('drift.' + k, JSON.stringify(v)); } catch (e) {} } };
const buzz = k => { try { if (window.Native) Native.buzz(k); else if (navigator.vibrate) navigator.vibrate({ tick: 7, chain: 14, soft: 22, hit: [45, 30, 80] }[k]); } catch (e) {} };
const INK = '#0c0c10', WHITE = '#ffffff', COLS = ['#f4452a', '#2a49f0', '#ee8a00', '#ea4381', '#0c9f78', '#7b45ea', '#0a8fcb'];

// ---------- sound: a beat that gains a layer with every star ----------
const Snd = {
  start() { if (this.ac) { if (this.ac.state !== 'running') this.ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const ac = this.ac = new A(); this.out = ac.createDynamicsCompressor(); this.out.connect(ac.destination); this.lp = ac.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 500; this.bus = ac.createGain(); this.bus.gain.value = 0.5; this.bus.connect(this.lp).connect(this.out);
    const n = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this.nb = n; this.i = 0; this.next = ac.currentTime + 0.1; },
  osc(f, d, type, vol, to, slide, at) { const ac = this.ac; if (!ac) return; const t = at ?? ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(25, f * slide), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(1e-4, t + d); o.connect(g).connect(to || this.out); o.start(t); o.stop(t + d + 0.02); },
  hiss(d, vol, hp, to, at) { const ac = this.ac; if (!ac) return; const t = at ?? ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = this.nb; f.type = 'highpass'; f.frequency.value = hp; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(1e-4, t + d); s.connect(f).connect(g).connect(to || this.out); s.start(t, Math.random() * 0.5); s.stop(t + d); },
  f(n) { const s = [0, 3, 5, 7, 10]; return 220 * Math.pow(2, (s[n % 5] + 12 * Math.floor(n / 5)) / 12); },
  beat(on, m) { const ac = this.ac; if (!ac) return; this.lp.frequency.setTargetAtTime(on ? 700 + m * 1300 : 260, ac.currentTime, on ? 0.25 : 0.06); if (this.next < ac.currentTime) this.next = ac.currentTime + 0.05; const st = 60 / 122 / 4;
    while (this.next < ac.currentTime + 0.12) { const i = this.i++ % 16, t = this.next, bar = Math.floor((this.i - 1) / 16) % 4, root = [110, 110, 87.3, 98][bar]; if (i % 4 === 0) this.osc(120, 0.22, 'sine', 0.8, this.bus, 0.35, t); if (on && m > 1 && i % 4 === 2) this.hiss(0.05, 0.28, 7000, this.bus, t); if (on && m > 2 && (i === 4 || i === 12)) this.hiss(0.14, 0.32, 1800, this.bus, t); if ([0, 3, 6, 10, 13].includes(i)) this.osc(root / 2 * (i === 10 ? 1.5 : 1), 0.2, 'sawtooth', on ? 0.3 : 0.18, this.bus, 0, t); if (on && m > 3 && i % 2) this.osc(root * [2, 3, 4, 6][(i >> 1) % 4], 0.12, 'square', 0.07, this.bus, 0, t); if (on && m > 5 && i % 2 === 0) this.osc(root * [8, 6, 4, 6][(i >> 1) % 4], 0.09, 'triangle', 0.10, this.bus, 0, t); this.next += st; } },
};

// ---------- state ----------
let W = 0, H = 0, D = 1, g = null, last = 0;
const st = { mode: 'home', t: 0, overT: 0, best: save.get('best', 0), base: 0, floods: [], trail: [], bits: [], ticks: [], shake: 0, freeze: 0, slow: 0, pop: 0, rec: false, shown: 0, ink: null, wait: false };
function size() { W = innerWidth; H = innerHeight; D = Math.min(devicePixelRatio || 1, 3); cv.width = Math.round(W * D); cv.height = Math.round(H * D); X.setTransform(D, 0, 0, D, 0, 0); if (g) { g.W = W; g.H = H; } else home(); }
function home() { st.mode = 'home'; g = new Drift(W, H); st.trail = []; st.ink = null; }
const col = () => st.floods.length ? st.floods[st.floods.length - 1].c : st.base;
function flood(x, y, c) { st.floods.push({ x, y, t: 0, c }); }
function begin(x, y) { g = new Drift(W, H); st.mode = 'play'; st.trail = []; st.bits = []; st.shown = 0; st.pop = 0; st.wait = false; st.rec = false; if (st.ink) { flood(x, y, (col() + 1) % COLS.length); st.ink = null; st.inkOut = 1; } }
function bits(x, y, n, v, c, r = 5) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, s = v * (0.35 + Math.random() * 0.65); st.bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, l: 0.35 + Math.random() * 0.4, r: r * (0.4 + Math.random() * 0.8), c }); } }
function events() { for (const e of g.ev) switch (e.k) {
  case 'near': st.ticks.push({ a: e.a, t: 0 }); st.pop = Math.min(1, st.pop + 0.35); Snd.osc(Snd.f(7 + g.near % 6), 0.12, 'triangle', 0.13); buzz('tick'); break;
  case 'star': flood(e.x, e.y, (col() + 1) % COLS.length); bits(e.x, e.y, 14, 330, WHITE); st.pop = 1; [0, 2, 4].forEach((n, i) => Snd.osc(Snd.f(e.n + 3 + n), 0.28, 'triangle', 0.16, null, 0, Snd.ac && Snd.ac.currentTime + i * 0.05)); Snd.hiss(0.3, 0.07, 3000); buzz('chain'); st.slow = 0.10; break;
  case 'through': Snd.osc(Snd.f(5), 0.16, 'triangle', 0.13); Snd.osc(Snd.f(7), 0.2, 'triangle', 0.1); st.pop = Math.min(1, st.pop + 0.4); buzz('tick'); break;
  case 'warn': Snd.osc(330, 0.12, 'sine', 0.09, null, 1.4); break;
  case 'boom': st.shake = Math.max(st.shake, 0.45); bits(e.x, e.y, 16, 380, INK, 7); Snd.osc(90, 0.35, 'sine', 0.55, null, 0.35); Snd.hiss(0.2, 0.18, 500); buzz('soft'); break;
  case 'fan': Snd.hiss(0.35, 0.12, 1200); break;
  case 'over': st.mode = 'over'; st.overT = 0; st.freeze = 0.32; st.shake = 1; st.ink = { x: e.x, y: e.y }; st.rec = g.score > st.best; if (st.rec) { st.best = g.score; save.set('best', st.best); } bits(e.x, e.y, 34, 520, WHITE, 6); Snd.osc(170, 0.6, 'sawtooth', 0.28, null, 0.2); Snd.osc(70, 0.7, 'sine', 0.7, null, 0.4); Snd.hiss(0.3, 0.3, 300); buzz('hit'); break;
} g.ev.length = 0; }

// ---------- the finger: one to one, from anywhere on the screen ----------
let id = null, fx = 0, fy = 0;
cv.addEventListener('pointerdown', e => { if (id !== null) return; Snd.start(); if (st.mode === 'over' && st.overT < 0.75) return; if (st.mode !== 'play') begin(e.clientX, e.clientY); st.wait = false; id = e.pointerId; fx = e.clientX; fy = e.clientY; try { cv.setPointerCapture(id); } catch (_) {} });
cv.addEventListener('pointermove', e => { if (e.pointerId !== id || st.mode !== 'play') return; g.move(e.clientX - fx, e.clientY - fy); fx = e.clientX; fy = e.clientY; });
const up = e => { if (e.pointerId === id) id = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
document.addEventListener('visibilitychange', () => { last = 0; id = null; if (document.hidden) { if (st.mode === 'play') st.wait = true; if (Snd.ac) Snd.ac.suspend(); } else if (Snd.ac) Snd.ac.resume(); });
window.onBack = () => { if (st.mode === 'home') return false; if (st.ink) st.inkOut = 1; home(); return true; };

// ---------- one picture: flat colour, black danger, one white dot ----------
const ease = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3), disc = (x, y, r) => { X.beginPath(); X.arc(x, y, Math.max(0, r), 0, 6.2832); X.fill(); };
function text(s, x, y, px, fill, a = 1) { X.globalAlpha = a; X.fillStyle = fill; X.font = `700 ${px}px Unb, system-ui, sans-serif`; X.textAlign = 'center'; X.textBaseline = 'middle'; X.fillText(s, x, y); X.globalAlpha = 1; }
function star(x, y, r, rot) { X.save(); X.translate(x, y); X.rotate(rot); X.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, b = a + Math.PI / 4, c = a + Math.PI / 2; if (!i) X.moveTo(r, 0); X.quadraticCurveTo(Math.cos(b) * r * 0.16, Math.sin(b) * r * 0.16, Math.cos(c) * r, Math.sin(c) * r); } X.fill(); X.restore(); }
function draw(dt) {
  const far = (x, y) => Math.hypot(Math.max(x, W - x), Math.max(y, H - y)) + 10; X.fillStyle = COLS[st.base]; X.fillRect(0, 0, W, H);
  for (const f of st.floods) { f.t += dt; X.fillStyle = COLS[f.c]; disc(f.x, f.y, far(f.x, f.y) * ease(f.t / 0.75)); } while (st.floods.length && st.floods[0].t > 0.75) st.base = st.floods.shift().c;
  st.shake = Math.max(0, st.shake - dt * 2.6); st.pop = Math.max(0, st.pop - dt * 3.2); const s2 = st.shake * st.shake * 13; X.save(); X.translate(Math.sin(st.t * 97) * s2, Math.cos(st.t * 83) * s2);
  const play = st.mode === 'play', p = g.p;
  if (st.mode !== 'home') { const s = String(Math.floor(g.score)), px = Math.min(W * 0.36, W * 1.02 / Math.max(2, s.length)); text(s, W / 2, H * 0.40, px * (1 + st.pop * 0.07), WHITE, 0.20 + st.pop * 0.10); }
  // stars: small, white, breathing; they shrink as their time runs out
  X.fillStyle = WHITE; for (const s of g.stars) { const k = Math.min(1, s.t * 5) * Math.min(1, (6 - s.t) * 1.2); star(s.x, s.y, 17 * k * (1 + 0.14 * Math.sin(s.t * 7)), s.t * 1.1); X.strokeStyle = WHITE; X.lineWidth = 2; X.globalAlpha = 0.5; X.beginPath(); X.arc(s.x, s.y, 25 * k, -1.5708, -1.5708 + 6.2832 * Math.max(0, 1 - s.t / 6)); X.stroke(); X.globalAlpha = 1; }
  // blasts
  for (const b of g.booms) { X.fillStyle = X.strokeStyle = INK; if (!b.done) { const k = b.t / 1.1; X.lineWidth = 3; X.setLineDash([b.R * 0.21, b.R * 0.1789]); X.lineDashOffset = -b.t * 40; X.beginPath(); X.arc(b.x, b.y, b.R * ease(b.t * 6), 0, 6.2832); X.stroke(); X.setLineDash([]); disc(b.x, b.y, b.R * k * k); } else { const k = (b.t - 1.1) / 0.3; disc(b.x, b.y, b.R * (1.08 - 0.02 * k)); X.fillStyle = COLS[col()]; disc(b.x, b.y, b.R * 1.12 * ease(k)); } }
  X.fillStyle = INK; for (const w of g.walls) { const a = w.gap - w.gw / 2, b = w.gap + w.gw / 2, h = 9; X.beginPath(); X.roundRect(-20, w.y - h, a + 20, h * 2, h); X.roundRect(b, w.y - h, W - b + 20, h * 2, h); X.fill(); }
  // darts: the round head is the part that touches
  for (const d of g.darts) { X.save(); X.translate(d.x, d.y); X.rotate(d.a); const r = d.r, L = r * 5.2; X.beginPath(); X.arc(0, 0, r, -1.76, 1.76); X.lineTo(-L, 0); X.closePath(); X.fill(); X.restore(); }
  // you
  const home_ = st.mode === 'home', dead = st.mode === 'over'; if (home_) { p.x = W / 2 + Math.sin(st.t * 1.5) * W * 0.17; p.y = H * 0.66 + Math.sin(st.t * 3) * H * 0.035; }
  if (!dead) { st.trail.push({ x: p.x, y: p.y, t: st.t }); while (st.trail.length && st.t - st.trail[0].t > 0.26) st.trail.shift(); X.fillStyle = X.strokeStyle = WHITE; const n = st.trail.length; X.lineCap = 'round'; for (let i = 1; i < n; i++) { X.lineWidth = 15 * Math.pow(i / n, 1.5); X.beginPath(); X.moveTo(st.trail[i - 1].x, st.trail[i - 1].y); X.lineTo(st.trail[i].x, st.trail[i].y); X.stroke(); } X.globalAlpha = 1; disc(p.x, p.y, g.r + 1.5 + st.pop * 3);
    for (let i = 1; i < g.mult; i++) { const a = st.t * 2.6 + i / (g.mult - 1) * 6.2832; disc(p.x + Math.cos(a) * 21, p.y + Math.sin(a) * 21, 2.6); } // one small moon for every star
    for (const k of st.ticks) { k.t += dt; const e = ease(k.t / 0.28), a = 1 - k.t / 0.28; if (a <= 0) continue; X.lineWidth = 4 * a; for (const o of [-0.38, 0, 0.38]) { const c = Math.cos(k.a + o), s = Math.sin(k.a + o); X.beginPath(); X.moveTo(p.x + c * (15 + e * 10), p.y + s * (15 + e * 10)); X.lineTo(p.x + c * (19 + e * 20), p.y + s * (19 + e * 20)); X.stroke(); } } st.ticks = st.ticks.filter(k => k.t < 0.28); }
  if (home_ || (play && g.t < 0.01)) { const k = (st.t * 0.9) % 1; X.globalAlpha = 1 - k; X.strokeStyle = WHITE; X.lineWidth = 3; X.beginPath(); X.arc(p.x, p.y, 16 + k * 34, 0, 6.2832); X.stroke(); X.globalAlpha = 1; }
  X.restore();
  // the end: black pours out from where you were touched, your score stays
  if (st.ink && dead) { const k = ease((st.overT - 0.32) / 0.6); if (k > 0) { X.fillStyle = INK; disc(st.ink.x, st.ink.y, far(st.ink.x, st.ink.y) * k); } }
  if (st.inkOut > 0) st.inkOut = 0;
  for (const b of st.bits) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 1 - 3 * dt; b.vy *= 1 - 3 * dt; X.fillStyle = b.c; disc(b.x, b.y, b.r * (1 - b.t / b.l)); } st.bits = st.bits.filter(b => b.t < b.l);
  if (dead && st.overT > 0.45) { const k = ease((st.overT - 0.45) / 0.5), n = Math.floor(g.score * ease((st.overT - 0.45) / 0.7)), s = String(n), px = Math.min(W * 0.34, W * 0.98 / Math.max(2, String(g.score).length)); text(s, W / 2, H * 0.40 + (1 - k) * 30, px, st.rec ? COLS[col()] : WHITE, k); if (st.rec) { X.fillStyle = COLS[col()]; star(W / 2, H * 0.40 - px * 0.85 - 10, 20 * k, st.t); } else text(String(st.best), W / 2, H * 0.40 + px * 0.78 + 14, 22, WHITE, 0.45 * k);
    if (st.overT > 1) { const q = (st.t * 0.9) % 1; X.fillStyle = X.strokeStyle = WHITE; disc(W / 2, H * 0.72, 10); X.globalAlpha = 1 - q; X.lineWidth = 3; X.beginPath(); X.arc(W / 2, H * 0.72, 16 + q * 34, 0, 6.2832); X.stroke(); X.globalAlpha = 1; } }
  if (home_) { text('Drift', W / 2, H * 0.36, W * 0.22, WHITE); if (st.best) text(String(st.best), W / 2, H * 0.36 + W * 0.17, 22, WHITE, 0.6); }
}
function step(raw) { st.t += raw; let dt = raw; if (st.slow > 0) { st.slow -= raw; dt *= 0.35; } if (st.mode === 'over') st.overT += raw; if (st.mode === 'play' && !st.wait) { const n = Math.ceil(dt / 0.009); for (let i = 0; i < n && !g.over; i++) g.step(dt / n); events(); } Snd.beat(st.mode === 'play', g.mult); }
function frame(now) { const raw = Math.min(last ? (now - last) / 1000 : 0.016, 0.034); last = now; step(raw); draw(raw); requestAnimationFrame(frame); }
size(); addEventListener('resize', size); window.__d = { st, step, draw, begin, get g() { return g; } };
if (!window.__shots) requestAnimationFrame(frame);
