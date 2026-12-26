"use strict";
/* All music and effects, made in code. D major, 116 bpm.
   Built so that it cannot break up on a phone. What costs time in Web Audio (measured): a long convolver, compressors, filters with a moving pitch, and every sound that is played at another speed than it was drawn.
   So: instruments are drawn once (in slices, on the home screen) and every pitch is baked ready into its own buffer, a chord of the pad is one buffer, the room is a ring of four short delays, there is one filter,
   and loudness is planned (crowded moments play each effect softer) instead of squeezed by a compressor. At most CAP voices sound at once.
   Music is written AHEAD seconds before it is heard, so a stalled frame is never heard. When the scene, the boost or the breath changes, the notes not yet heard are taken back (rewind) and written again. */
const Snd = (() => {
  const RATE = 32000, SR = 48000, STEP = 60 / 116 / 4, AHEAD = 0.46, CAP = 18, W = 6.283185307;
  const sm = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, hz = m => 440 * Math.pow(2, (m - 69) / 12), hold = (x, a, b) => Math.min(b, Math.max(a, x));
  let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, chance = p => rnd() < p, any = a => a[Math.floor(rnd() * a.length)];

  // ---------- the piece ----------
  // [bass, pad voicing, notes that always fit (used by the melody lines and every effect)]
  const CH = { G: [31, [59, 62, 66, 69], [7, 9, 11, 2]], A: [33, [59, 61, 64, 69], [9, 11, 1, 4]], Fm: [30, [57, 61, 64, 66], [6, 9, 1, 4]], Bm: [35, [57, 61, 62, 66], [11, 2, 6, 9]], Em: [28, [55, 59, 62, 66], [4, 7, 11, 2]], As: [33, [55, 59, 62, 64], [9, 11, 2, 4]], D: [38, [57, 61, 64, 66], [2, 4, 6, 9]], C: [36, [55, 59, 62, 66], [0, 2, 4, 7]], Gm: [31, [58, 62, 64, 67], [7, 10, 2, 4]], DF: [30, [57, 62, 64, 69], [2, 4, 6, 9]], BA: [33, [57, 62, 66, 71], [11, 2, 6, 9]] };
  const SEC = { A: 'G A Fm Bm G A D D|G A Fm Bm Em As D D', B: 'Em Fm G D Em Bm C As|Em Fm G Bm Em DF C As', C: 'Bm BA G G Em Gm D As|Bm BA G DF Em Gm D As', over: 'G Gm DF Bm Em As D D|G Gm DF Bm C As D D' };
  for (const k in SEC) SEC[k] = SEC[k].split('|').map(s => s.split(' '));
  const FORM = ['ABAC', 'ACBA', 'BACB', 'AABC'];
  const TUNE = { // two-bar phrases: step, note, length
    A: [[[0, 78, 6], [6, 76, 4], [10, 74, 8], [20, 71, 4], [24, 74, 8]], [[0, 76, 6], [6, 74, 4], [10, 71, 8], [22, 69, 4], [26, 71, 6]], [[4, 74, 4], [8, 76, 4], [12, 78, 10], [26, 81, 6]]],
    B: [[[2, 81, 4], [6, 78, 4], [10, 76, 8], [22, 76, 4], [26, 78, 6]], [[0, 74, 6], [6, 76, 6], [12, 78, 12]], [[2, 78, 4], [6, 76, 4], [10, 74, 6], [16, 71, 12]]],
    C: [[[0, 74, 12], [12, 76, 4], [16, 78, 14]], [[0, 81, 8], [8, 78, 8], [16, 76, 14]], [[6, 71, 6], [12, 74, 12], [26, 76, 6]]] };
  const near = (m, set) => { for (let d = 0; d < 7; d++) { if (set.includes((m + d) % 12)) return m + d; if (set.includes((m - d + 120) % 12)) return m - d; } return m; };
  const ladder = (c, n, from = 60) => { const s = c[2].map(p => { while (p < from) p += 12; while (p >= from + 12) p -= 12; return p; }).sort((a, b) => a - b); return s[((n % 4) + 4) % 4] + 12 * Math.floor(n / 4); };
  const BASS = [[0, 6, 10], [0, 3, 6, 10], [0, 6, 8, 14], [0, 3, 8, 11]], PLUCK = [[2, 5, 10], [3, 6, 11, 14], [2, 6, 9], [6, 8, 13]], ARP = [[0, 1, 2, 3, 4, 3, 2, 1], [0, 2, 1, 3, 2, 4, 3, 5], [0, 3, 1, 4, 2, 5, 3, 1], [4, 3, 2, 1, 2, 3, 5, 3]];

  // ---------- instruments: name -> [seconds, base note, maker of the per-sample function, options] ----------
  const SIN = new Float32Array(4097), EXP = new Float32Array(4098); for (let i = 0; i <= 4097; i++) { if (i < 4097) SIN[i] = Math.sin(W * i / 4096); EXP[i] = Math.exp(-i / 256); }
  const sin = p => { p = (p - Math.floor(p)) * 4096; const i = p | 0; return SIN[i] + (SIN[i + 1] - SIN[i]) * (p - i); }, exp = x => { x *= -256; if (x >= 4096) return 0; const i = x | 0; return EXP[i] + (EXP[i + 1] - EXP[i]) * (x - i); }; // p in turns, x <= 0
  const nz = () => Math.random() * 2 - 1;
  const band = (q = 0.7) => { let lo = 0, bd = 0; return (x, f, kind) => { const k = 2 * Math.sin(Math.PI * Math.min(f, RATE / 6.5) / RATE); lo += k * bd; const hi = x - lo - bd / q; bd += k * hi; return kind === 'hi' ? hi : kind === 'lo' ? lo : bd / q; }; }; // state variable filter
  const up = (t, a) => t < a ? 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, t) / a) : 1; // soft attack
  const glide = f => { let p = 0; return t => sin(p += f(t) / RATE); }; // a tone whose pitch follows f(t)
  const keysOf = m => { const f = hz(m), k = Math.pow(440 / f, 0.35); return t => up(t, 0.005) * (sin(f * t + 0.18 * exp(-t / 0.16) * sin(f * t)) * exp(-t / (0.5 * k)) + 0.11 * sin(4 * f * t) * exp(-t / 0.05)); };
  const malletOf = m => { const f = hz(m); return t => up(t, 0.003) * (sin(f * t) * exp(-t / 0.13) + 0.3 * sin(2 * f * t) * exp(-t / 0.07) + 0.13 * sin(3 * f * t) * exp(-t / 0.04)); };
  const bellOf = m => { const f = hz(m); return t => up(t, 0.004) * (sin(f * t) * exp(-t / 0.5) + 0.3 * sin(2.003 * f * t) * exp(-t / 0.3) + 0.16 * sin(3.01 * f * t) * exp(-t / 0.15) + 0.07 * sin(5.42 * f * t) * exp(-t / 0.06)); };
  const drum = (f0, f1, fall, d, dirt, a = 0.003) => () => { let p = 0; return t => { p += (f1 + (f0 - f1) * exp(-t / fall)) / RATE; return up(t, a) * Math.tanh(dirt * (sin(p) + 0.22 * sin(2 * p))) * exp(-t / d); }; };
  const table = (harm) => { const T = new Float32Array(2049); for (let i = 0; i <= 2048; i++) for (let h = 1; h < harm.length; h++) if (harm[h]) T[i] += harm[h] * sin(h * i / 2048 + h * h * 0.7); return p => { p = (p - Math.floor(p)) * 2048; const i = p | 0; return T[i] + (T[i + 1] - T[i]) * (p - i); }; };
  const AIR = { air: 1 }; // a little of the room is already inside these
  const DEF = {
    kick: [0.36, 0, drum(150, 50, 0.028, 0.11, 1.3)], thud: [0.6, 0, drum(130, 41, 0.045, 0.18, 2.4)], tom: [0.35, 50, drum(210, hz(50), 0.03, 0.1, 1.1)], boom: [1, 0, drum(170, 52, 0.09, 0.26, 3.2, 0.008)],
    hat: [0.09, 0, () => { const b = band(0.9); return t => up(t, 0.002) * b(nz(), 8200, 'hi') * exp(-t / 0.018); }], open: [0.3, 0, () => { const b = band(0.9); return t => up(t, 0.004) * b(nz(), 7600, 'hi') * exp(-t / 0.07); }],
    shake: [0.12, 0, () => { const b = band(1.4); return t => up(t, 0.022) * b(nz(), 5200) * exp(-t / 0.028); }],
    clap: [0.3, 0, () => { const b = band(1.3), c = band(0.7); return t => { const k = t < 0.024 ? 0.6 * exp(-(t % 0.012) / 0.005) : exp(-(t - 0.024) / 0.065); return up(t, 0.002) * c(b(nz(), 1500), 3600, 'lo') * k; }; }],
    keys1: [1.4, 57, () => keysOf(57), AIR], keys2: [1.15, 71, () => keysOf(71), AIR], keys3: [0.9, 85, () => keysOf(85), AIR],
    mal1: [0.6, 62, () => malletOf(62), AIR], mal2: [0.5, 78, () => malletOf(78), AIR],
    bell1: [1.5, 74, () => bellOf(74), AIR], bell2: [1.3, 88, () => bellOf(88), AIR],
    bass: [1.3, 38, () => { const f = hz(38), A = [0.8, 0.8, 0.6, 0.4, 0.26, 0.16]; return t => { let s = 0; for (let h = 0; h < 6; h++) s += A[h] * sin(f * (h + 1) * t) * exp(-t * (1.1 + h * 1.6)); return up(t, 0.007) * s; }; }],
    fat: [1, 38, () => { const f = hz(38); return t => up(t, 0.009) * Math.tanh(2.6 * exp(-t * 0.8) * (sin(f * t) + 0.5 * sin(f * 1.004 * t * 2) + 0.35 * sin(f * 3 * t))) * exp(-t * 1.6); }],
    // a heart, soft and close. The upper tones are there because a phone speaker has no bass
    heart: [0.3, 0, () => { const a = glide(t => 58 + 60 * exp(-t / 0.03)); return t => { const s = a(t); return up(t, 0.012) * Math.tanh(2.4 * s + 0.5 * s * s) * exp(-t / 0.055); }; }],
    tick: [0.07, 84, () => t => up(t, 0.0015) * (sin(hz(84) * t) + 0.35 * sin(hz(84) * 2.7 * t) * exp(-t / 0.004)) * exp(-t / 0.011)],
    flick: [0.12, 0, () => { const b = band(2.2); return t => b(nz(), 2600 + 26000 * t) * up(t, 0.02) * exp(-t / 0.022); }],
    slice: [0.2, 0, () => { const b = band(2.6); return t => b(nz(), 1500 + 3600 * sm(t, 0, 0.12)) * up(t, 0.05) * exp(-t / 0.045); }],
    whoosh: [0.7, 0, () => { const b = band(1.6); return t => b(nz(), 500 + 2100 * Math.sin(Math.PI * t / 0.7)) * Math.pow(Math.sin(Math.PI * t / 0.7), 2); }],
    swell: [1.05, 0, () => { const b = band(1.1); return t => b(nz(), 900 + 3400 * t * t) * Math.pow(t / 1.0, 2.4) * (t > 1 ? Math.max(0, 1 - (t - 1) / 0.05) : 1); }],
    crack: [0.3, 0, () => { const b = band(5), at = [0, 0.017, 0.041, 0.058, 0.1], fs = [2300, 3300, 2800, 3900, 3100]; return t => { let k = 0, f = 2300; for (let i = 0; i < 5; i++) if (t >= at[i]) { k = up(t - at[i], 0.001) * exp(-(t - at[i]) / 0.012) * (1 - i * 0.16); f = fs[i]; } return b(nz(), f) * k; }; }],
    blast: [1.1, 0, () => { const b = band(0.7), d = drum(150, 42, 0.09, 0.3, 2.2, 0.006)(); return t => d(t) + 0.7 * b(nz(), 280 + 2300 * exp(-t / 0.14), 'lo') * up(t, 0.006) * exp(-t / 0.22); }],
    // two shadows smash together: a round body that drops, wet noise closing over it, and one drop that jumps out
    splat: [0.42, 0, () => { const b = band(0.9), a = glide(t => 74 + 190 * exp(-t / 0.026)), c = glide(t => 260 + 900 * sm(t, 0.05, 0.13)); return t => up(t, 0.003) * (Math.tanh(2.1 * a(t)) * exp(-t / 0.075) + 0.75 * b(nz(), 260 + 2600 * exp(-t / 0.035), 'lo') * exp(-t / 0.05)) + 0.2 * c(t) * up(t - 0.05, 0.02) * (t > 0.05 ? exp(-(t - 0.05) / 0.03) : 0); }],
    // you smash: a hard front, a wooden body that sags, dust
    slam: [0.95, 0, () => { const b = band(0.8), a = glide(t => 52 + 170 * exp(-t / 0.035)), c = glide(t => 190 - 70 * sm(t, 0, 0.3)), d = glide(t => 350 - 130 * sm(t, 0, 0.25)); return t => up(t, 0.002) * (Math.tanh(3.4 * a(t)) * exp(-t / 0.16) + 0.62 * Math.tanh(1.8 * c(t)) * exp(-t / 0.13) + 0.85 * Math.tanh(1.6 * d(t)) * exp(-t / 0.085) + 1.1 * b(nz(), 200 + 3600 * exp(-t / 0.022), 'lo') * exp(-t / 0.07)); }],
    peep: [0.17, 0, () => { const a = glide(t => 300 + 260 * sm(t, 0.01, 0.07)); return t => { const s = a(t); return up(t, 0.008) * (s + 0.3 * s * s * s) * exp(-Math.max(0, t - 0.05) / 0.028); }; }], // eyes go wide
    crouch: [0.62, 0, () => { const a = glide(t => 175 + 150 * t * t), l = glide(t => 9 + 16 * t), b = band(1.8); return t => (Math.tanh(1.8 * a(t)) * (0.62 + 0.38 * l(t)) + 0.3 * b(nz(), 500 + 1500 * t)) * Math.pow(t / 0.58, 1.6) * (t > 0.56 ? Math.max(0, 1 - (t - 0.56) / 0.05) : 1); }],
    dash: [0.36, 0, () => { const b = band(1.5), a = glide(t => 260 - 150 * sm(t, 0, 0.2)); return t => up(t, 0.02) * (b(nz(), 2700 - 2100 * sm(t, 0, 0.25)) + 0.55 * a(t)) * exp(-t / 0.075); }],
    sigh: [0.5, 0, () => { const b = band(1.4), a = glide(t => 290 - 135 * sm(t, 0.04, 0.42) + 7 * sin(7 * t)); return t => up(t, 0.05) * (a(t) + 0.35 * b(nz(), 900 - 900 * t)) * (1 - sm(t, 0.12, 0.46)); }],
    zap: [0.24, 0, () => { const b = band(1.1); let p = 0, k = 0, q = 0; return (t, i) => { p += (190 + 900 * exp(-t / 0.03)) / RATE; if (i % 90 === 0) q = 0.35 + 0.65 * Math.random(); k += (q - k) * 0.1; return b((p % 1 - 0.5) * 1.5 + 0.8 * nz() * k, 3000 - 9000 * t, 'lo') * up(t, 0.002) * k * exp(-t / 0.05); }; }],
    ice: [0.5, 0, () => { const N = [[0, 1450, 0.06], [0.012, 2210, 0.05], [0.03, 1830, 0.07], [0.052, 2790, 0.04], [0.085, 2050, 0.09], [0.13, 2480, 0.07]], b = band(3); return t => { let s = b(nz(), 2600) * exp(-t / 0.012) * up(t, 0.001); for (const [a, f, d] of N) if (t > a) s += 0.42 * sin(f * (t - a)) * exp(-(t - a) / d) * up(t - a, 0.002); return s; }; }],
    gulp: [0.26, 0, () => { const a = glide(t => 210 - 120 * sm(t, 0, 0.07) + 190 * sm(t, 0.09, 0.19)); return t => up(t, 0.006) * Math.tanh(2 * a(t)) * (exp(-t / 0.05) + 0.62 * sm(t, 0.08, 0.12) * (1 - sm(t, 0.14, 0.25))); }],
    // the great shadow: a slow, very low choir under everything. It loops
    maw: [2, 0, () => { const T = table([0, 1, 0.8, 0.55, 0.4, 0.22, 0.14, 0.08]); return t => (T(55 * t) + T(55.5 * t) + 0.7 * T(82.5 * t)) * (0.8 + 0.2 * sin(1.5 * t)); }, { loop: 1 }],
    bubble: [0.8, 0, () => { let p = 0; return t => { const k = t / 0.8, w = (t * (6 + 7 * k)) % 1; p += (90 + 120 * k + 170 * w * w) / RATE; return Math.tanh(1.6 * sin(p)) * up(w, 0.12) * (1 - sm(w, 0.5, 0.98)) * Math.pow(k, 0.8) * (1 - sm(t, 0.7, 0.79)); }; }],
    gush: [0.6, 0, () => { const b = band(1), a = glide(t => 70 + 200 * sm(t, 0, 0.16) - 90 * sm(t, 0.2, 0.5)); return t => up(t, 0.02) * (Math.tanh(1.9 * a(t)) + 0.8 * b(nz(), 400 + 2000 * sm(t, 0, 0.13) - 1700 * sm(t, 0.15, 0.5), 'lo')) * exp(-t / 0.15); }],
  };
  const PADT = table([0, 1, 0.5, 0.36, 0.2, 0.15, 0.09, 0.07, 0.05, 0.03]);
  for (const k in CH) DEF['pad' + k] = [2, 0, c => { const A = []; CH[k][1].forEach((m, j) => (c ? [-1.5, 0.5, 2] : [-2, -0.5, 1.5]).forEach((d, q) => A.push([[0.1, 0.43, 0.77][q] + c * 0.21 + j * 0.29, Math.round((hz(m) + d) * 2) / 2, 1 - j * 0.1]))); return t => { let s = 0; for (let j = 0; j < A.length; j++) s += A[j][2] * PADT(A[j][0] + A[j][1] * t); return s; }; }, { ch: 2, loop: 1, rate: 22050 }]; // a whole chord, wide, in one buffer
  const SETS = { keys: ['keys1', 'keys2', 'keys3'], mal: ['mal1', 'mal2'], bell: ['bell1', 'bell2'] };
  const bank = {}, baked = new Map(), wish = [];
  let job = null, stock = false;
  function* draw(name) {
    const d = DEF[name], o = d[3] || {}, r = o.rate || RATE, n = Math.floor(d[0] * r), out = [];
    for (let c = 0; c < (o.ch || 1); c++) { const f = d[2](c), q = new Float32Array(n); for (let i = 0; i < n; i++) { q[i] = f(i / r, i); if ((i & 511) === 511) yield; }
      if (o.air) for (const s of [0.0113, 0.0197, 0.0331]) { const k = Math.floor(s * r), l = new Float32Array(k); for (let i = 0, j = 0; i < n; i++) { const x = q[i], y = l[j] - 0.5 * x; l[j] = x + 0.5 * y; if (++j === k) j = 0; q[i] = 0.86 * x + 0.2 * y; } yield; }
      if (!o.loop) { const end = Math.min(n >> 1, Math.floor(r * 0.07)); for (let i = n - end; i < n; i++) q[i] *= sm((n - 1 - i) / end, 0, 1); }
      out.push(q); }
    let top = 0; for (const q of out) for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(q[i])); for (const q of out) for (let i = 0; i < n; i++) q[i] /= top;
    bank[name] = { buf: buffer(out, r), base: d[1], data: o.loop ? null : out[0], loop: !!o.loop, len: n / r };
  }
  function buffer(data, rate) { const b = new AudioBuffer({ length: data[0].length, numberOfChannels: data.length, sampleRate: rate }); data.forEach((q, c) => b.copyToChannel(q, c)); return b; }
  /* One pitch of an instrument at the speed of the phone's own sound card: it then costs less than half to play. Until it is ready the drawn one is played faster or slower, so nobody ever waits. */
  function* bake(key, name, half) {
    const a = bank[name].data, k = Math.pow(2, half / 24) * RATE / SR, n = Math.floor((a.length - 3) / k), q = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i * k, j = x | 0, f = x - j, y0 = j ? a[j - 1] : 0, y1 = a[j], y2 = a[j + 1], y3 = a[j + 2], c1 = 0.5 * (y2 - y0), c2 = y0 - 2.5 * y1 + 2 * y2 - 0.5 * y3, c3 = 0.5 * (y3 - y0) + 1.5 * (y1 - y2); q[i] = ((c3 * f + c2) * f + c1) * f + y1; if ((i & 4095) === 4095) yield; }
    baked.set(key, { buf: buffer([q], SR), len: n / SR });
  }
  const pick = (set, midi) => { let b = set[0]; for (const n of set) if (Math.abs(DEF[n][1] - midi) < Math.abs(DEF[b][1] - midi)) b = n; return b; };
  const ask = (key, name, half) => { if (!baked.has(key) && !bank[name].loop && baked.size < 260) { baked.set(key, null); wish.push([key, name, half]); } };
  const ORDER = ['tick', 'keys2', 'keys1', 'mal1', 'bell1', 'padG', 'padA', 'bass', 'whoosh', 'keys3', 'kick', 'hat', 'clap', 'shake', 'flick', 'splat', 'slam', 'mal2', 'bell2', 'peep', 'crouch', 'dash', 'sigh', 'heart', 'boom', 'tom', 'zap', 'ice', 'gulp', 'swell', 'open', 'slice', 'crack', 'blast', 'thud', 'fat', 'bubble', 'gush', 'maw', ...Object.keys(CH).slice(2).map(k => 'pad' + k)];
  /* Every pitch the piece can use, asked for once all instruments are drawn. */
  function fill() { stock = true; const scale = m => [2, 4, 6, 7, 9, 11, 1].includes(m % 12), one = (n, m) => { const b = SETS[n] ? pick(SETS[n], m) : n; ask(b + '|' + (m - DEF[b][1]) * 2, b, (m - DEF[b][1]) * 2); };
    for (const n of ORDER) if (!bank[n].loop && !/^(keys|mal|bell|bass|fat)/.test(n)) ask(n + '|0', n, 0); for (const n of ['hat', 'flick', 'splat', 'peep', 'zap']) for (const h of [-2, -1, 1, 2]) ask(n + '|' + h, n, h);
    for (let m = 28; m < 50; m++) if (Object.values(CH).some(c => { const l = c[0] < 33 ? c[0] + 12 : c[0]; return l === m; })) { one('bass', m); one('bass', m + 12); one('fat', m); }
    for (let m = 60; m < 84; m++) if (scale(m)) { one('keys', m); one('mal', m + 5); } for (let m = 72; m < 96; m++) if (scale(m)) one('bell', m); }
  /* Draws and bakes for about so many milliseconds. False when all is ready. */
  function work(ms) { const end = performance.now() + ms; do { if (!job) { const n = stock ? 0 : ORDER.find(n => !bank[n]); if (n) job = draw(n); else { if (!stock) fill(); const w = wish.shift(); if (!w) return false; job = bake(...w); } } if (job.next().done) job = null; } while (performance.now() < end); return true; }

  // ---------- the desk ----------
  let ac = null, off = false, test = false, B = null, last = new Map(), live = [], made = 0, peakLive = 0, gain = 1, rank = 1, lite = 0;
  const to = (p, v, tau = 0.12) => { const o = last.get(p); if (o !== undefined && Math.abs(o - v) <= Math.abs(v) * 0.015 + 1e-4) return; last.set(p, v); const t = ac.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tau); };
  const G = (v, ...outs) => { const g = ac.createGain(); g.gain.value = v; outs.forEach(o => g.connect(o)); return g; }, ch = (n, c) => { n.channelCount = c; n.channelCountMode = 'explicit'; return n; };
  const still = p => { try { p.automationRate = 'k-rate'; } catch (e) {} }; // worked out once in 128 samples, not for each one
  const P = (x, out) => { if (!ac.createStereoPanner) return out; const p = ac.createStereoPanner(); p.pan.value = x; still(p.pan); p.connect(out); return p; };
  function desk() {
    // the last guard: a straight line up to 0.7, then a soft shoulder that ends at 0.92. The mix is planned to stay below it
    const clip = ac.createWaveShaper(), cu = new Float32Array(2049); for (let i = 0; i <= 2048; i++) { const x = i / 1024 - 1, a = Math.abs(x); cu[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.22 * Math.tanh((a - 0.7) / 0.22)); } clip.curve = cu; clip.connect(ac.destination);
    const mix = ch(G(1, clip), 2); B = { all: mix };
    // the room: a ring of four short delays, fed and heard at each of them. Two more delays for the echo, left then right
    const mer = ac.createChannelMerger(2), room = B.room = ch(G(1), 1), neg = G(-1), D = s => { const d = ch(ac.createDelay(1), 1); d.delayTime.value = Math.round(s * ac.sampleRate) / ac.sampleRate; still(d.delayTime); return d; }, ring = [0.0313, 0.0397, 0.0473, 0.0559].map(D), damp = ch(ac.createIIRFilter([0.62], [1, -0.38]), 1);
    room.connect(neg); ring.forEach((d, j) => { (j === 1 || j === 2 ? neg : room).connect(d); if (j) ring[j - 1].connect(d); d.connect(mer, 0, j & 1); }); ring[3].connect(damp); damp.connect(G(0.66, ring[0]));
    const el = D(STEP * 3), er = D(STEP * 3); el.connect(er); er.connect(G(0.4, el)); el.connect(mer, 0, 0); er.connect(mer, 0, 1); mer.connect(B.wet = G(0.5, mix));
    // music
    B.vol = G(0, mix); B.send = G(0, room); B.echo = G(0, el); B.duck = G(1, B.vol, B.send, B.echo);
    B.lp = ch(ac.createBiquadFilter(), 2); B.lp.type = 'lowpass'; B.lp.frequency.value = 5000; B.lp.Q.value = 0.4; still(B.lp.frequency); B.lp.connect(B.duck); B.pump = G(1, B.lp); B.tense = G(0, B.lp); B.hat = G(1, B.duck); B.hats = P(0.16, B.hat); B.aL = P(-0.55, B.lp); B.aR = P(0.55, B.lp);
    // effects: near, far (more room), five places from left to right, and the dry ones for buttons
    B.fxV = G(0, mix); B.fs = G(0.12, room); B.fx = G(1, B.fxV, B.fs); B.fr = G(0.4, room); B.far = G(1, B.fxV, B.fr); B.place = [P(-0.7, B.fx), P(-0.35, B.fx), B.fx, P(0.35, B.fx), P(0.7, B.fx)]; B.fxL = B.place[1]; B.fxR = B.place[3]; B.dry = G(0, mix);
  }

  // one note: a source and a gain. o: dur, rel (cut it), atk, low (may be dropped when busy), rate, music
  function drop(v) { v.s.disconnect(); v.g.disconnect(); }
  function sweep(t) { let j = 0; for (const v of live) if (v.end < t - 0.05) drop(v); else live[j++] = v; live.length = j; }
  /* Effects can land on music that was written before them: then the least important voices leave, softly. */
  function trim(t) { let n = 0; for (const v of live) if (v.t <= t && v.end > t && !v.gone) n++; for (let r = 0; r < 2 && n > CAP; r++) for (const v of live) if (n > CAP && v.rank === r && v.t <= t && v.end > t && !v.gone && !v.stay) { v.gone = true; quiet(v, t, 0.012); n--; } }
  function note(name, bus, t, midi, vol, o = {}) {
    vol *= gain; if (vol < 0.002) return null; const now = ac.currentTime; t = Math.max(t, now);
    const me = o.low ? 0 : rank; let n = 0, weak = null; for (const v of live) if (v.t <= t && v.end > t && !v.gone) { n++; if (v.rank <= me && !v.stay && (!weak || v.rank < weak.rank || v.rank === weak.rank && v.end < weak.end)) weak = v; }
    if (n >= (lite ? 12 : CAP)) { if (!weak || o.low) return null; weak.gone = true; quiet(weak, t, 0.006); n--; } // too many: the least important one leaves softly
    if (SETS[name]) name = pick(SETS[name], midi); const k = bank[name]; if (!k) return null; // not drawn yet: silence is better than a stalled frame
    const half = Math.round(24 * Math.log2(o.rate || 1) + (midi && k.base ? (midi - k.base) * 2 : 0)), key = name + '|' + half, b = baked.get(key); if (!b) ask(key, name, half);
    const s = ac.createBufferSource(), g = ac.createGain(), rate = b || k.loop ? 1 : Math.pow(2, half / 24), len = b ? b.len : k.len / rate; made += 2; s.buffer = b ? b.buf : k.buf; if (rate !== 1) s.playbackRate.value = rate;
    if (o.atk) { g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(vol, t, o.atk); } else g.gain.value = vol;
    s.connect(g); g.connect(bus); if (k.loop) { s.loop = true; s.start(t, rnd() * k.len * 0.9); } else s.start(t);
    const v = { s, g, t, end: k.loop ? 1e9 : t + len, rank: me, music: !!o.music, stay: k.loop }; if (o.dur && (k.loop || o.dur < len)) quiet(v, t + o.dur, o.rel || 0.04); live.push(v); peakLive = Math.max(peakLive, n + 1); return v; }
  function quiet(v, t, rel) { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, rel); v.end = t + rel * 7; try { v.s.stop(v.end); } catch (e) {} }

  // ---------- writing the music ----------
  let st = { scene: 'menu', heat: 0, mult: 1, uni: null, breath: false, danger: 0 }, scene = '', uni = null, next = 0, i = 0, pos = 0, bars = 0, e = 0, dg = 0, thin = false, back = false, fresh = true, pad = null, chords = [], cur = CH.G, slot = '', sec = 'A', vary = null, lastT = 0, padUni = null, L = {}, snaps = [], cutT = -9;
  const UNI = { rush: 1, freeze: 1, big: 1, scare: 1, bolt: 1, decoy: 1 }, lull = () => scene === 'menu' || scene === 'over', half = () => lull() || uni === 'freeze';
  const M = (name, bus, t, midi, vol, o) => note(name, bus, t, midi, vol, Object.assign({ music: 1 }, o)); // a note of the music, so it can be taken back

  /** How loud each player is, and where the faders are. The level goes into each note as it is written. */
  function faders() {
    const u = lull() ? null : uni, p = scene === 'pause'; L = { kick: 0.3, clap: 0.26 * sm(e, 1.4, 3), hat: 0.09 + 0.09 * sm(e, 0.5, 3), bass: 0.25, pad: 0.13 + 0.07 * sm(e, 0.5, 7), pluck: 0.27, arp: 0.2 * sm(e, 2.2, 5), mel: 0.25 * sm(e, 3.6, 5.6), bell: 0.09 * sm(e, 6, 8.5), fill: 0.7 };
    let f = 5200 + 600 * e, send = 0.24, echo = 0.05, vol = 0.8 - 0.012 * e;
    if (scene === 'menu') Object.assign(L, { bass: 0.22, pad: 0.17, pluck: 0.3, bell: 0.12 }), f = 4400, send = 0.42, echo = 0.12, vol = 0.62;
    else if (scene === 'over') Object.assign(L, { bass: 0.25, pad: 0.18, pluck: 0.3, bell: 0 }), f = 2300, send = 0.45, echo = 0.11, vol = 0.6;
    else {
      if (thin) L.pad *= 1.5, L.pluck *= 1.1, L.bass *= 0.85, send = 0.4, echo = 0.11, f += 2000, vol *= 0.86;
      if (u === 'rush') f = 13000, L.pad *= 0.7, L.arp = 0.2, L.bell = 0.11, L.hat = 0.2, L.clap = 0.26, L.bass *= 1.05;
      if (u === 'freeze') f = 12000, L.pad *= 0.8, L.bass = 0.17, L.pluck = 0, L.arp = 0, L.mel = 0, L.bell = 0.34, send = 0.55, echo = 0.2;
      if (u === 'big') f = 3600, L.kick = 0.34, L.bass = 0.2, L.pad *= 1.1, L.clap = 0.3, L.arp *= 0.5, L.hat *= 0.7;
      if (u === 'scare') f = 7000, L.pad *= 0.6, L.arp = 0.5, L.pluck = 0, L.mel = 0, L.bass *= 1.3, L.clap = 0, send = 0.16;
      if (u === 'bolt') f = 5200, L.pad *= 1.5, L.arp = 0.15, L.bass *= 0.95, L.mel = 0, L.hat = 0.15, L.clap = 0.26, send = 0.3;
      if (u === 'decoy') L.arp = 0.2, L.pluck *= 0.8, echo = 0.16, f = 8000;
      if (p) f = 480, vol *= 0.6; }
    const d = scene === 'play' ? dg : 0, q = scene === 'over' ? 0.06 : u !== padUni ? 0.1 : 0.2; padUni = u; if (!u) f *= 1 - 0.22 * d; // they are close: the light goes down a little
    to(B.lp.frequency, f, q); to(B.hat.gain, p ? 0 : 1, 0.06); to(B.tense.gain, d, 0.12); const m = S.music ? vol : 0, s = S.sound ? 1 : 0; to(B.vol.gain, m, 0.09); to(B.send.gain, send * m, 0.3); to(B.echo.gain, echo * m, 0.2);
    to(B.fxV.gain, 0.55 * s, 0.04); to(B.dry.gain, 0.5 * s, 0.04); if (maw) to(maw.g.gain, s * (scene === 'play' ? 0.3 : 0.03), scene === 'play' ? 0.8 : 0.15); }

  function chordAt(t) { while (chords.length > 1 && chords[1].t <= t) chords.shift(); return chords.length ? chords[0].c : cur; }
  function bar(t) {
    const k = Math.floor(pos), cyc = Math.floor(k / 32), in8 = k % 8; sec = scene === 'over' ? 'over' : scene === 'menu' ? 'ACAC'[(k >> 3) % 4] : FORM[cyc % 4][(k >> 3) % 4];
    const name = SEC[sec][(k >> 3) & 1][in8], id = k + sec; cur = CH[name];
    if (id !== slot || fresh || !pad || pad.end < t) { // a new chord: the old one goes under it
      const soft = lull() || uni === 'freeze'; if (pad) quiet(pad, t, soft ? 0.4 : 0.13); pad = M('pad' + name, B.pump, t, 0, L.pad * 1.7, { atk: soft ? 0.34 : 0.11, dur: (half() ? 2 : 1) * 16 * STEP + 0.4, rel: 0.12 }); if (pad) pad.rank = 3;
      chords.push({ t, c: cur }); if (chords.length > 6) chords.shift(); slot = id; fresh = !pad; }
    if (!vary || in8 % 4 === 0 || !(sec in vary)) vary = { [sec]: 1, bass: any(BASS), pluck: any(PLUCK), arp: any(ARP), oct: chance(0.25), tune: any(TUNE[sec] || TUNE.A), rest: chance(0.3), ghost: any([14, 15, 7, 11]) };
    pos += half() ? 0.5 : 1; bars++; }

  /** Writes one sixteenth. */
  function step(t0) {
    if (i === 0) bar(t0);
    const u = lull() ? null : uni, t = t0 + (i % 2 ? STEP * 0.09 : 0), v = 0.86 + rnd() * 0.14, k = Math.floor(pos - (half() ? 0.5 : 1)), c = cur, low = c[0] < 33 ? c[0] + 12 : c[0], drums = !lull() && !thin && u !== 'freeze';
    if (lull()) { // sparse: a bass note, a slow falling or rising figure, much air
      if (i === 0 && bars % 2) M('bass', B.lp, t, low, L.bass * 0.7, { dur: 1.1, rel: 0.2 });
      const m = scene === 'menu', at = m ? (bars % 2 ? { 4: 1, 10: 3 } : { 0: 4, 6: 2, 12: 5 }) : (bars % 2 ? { 0: 5, 6: 4, 12: 2 } : { 4: 3 }); if (i in at && (chance(0.8) || i === 0)) M('keys', B.lp, t + rnd() * 0.012, ladder(c, at[i] + (chance(0.25) ? 1 : 0), m ? 62 : 60), L.pluck * (0.42 + 0.16 * rnd()));
      if (m && i === 8 && chance(0.35)) M('bell', B.lp, t, ladder(c, 5 + Math.floor(rnd() * 3), 72), L.bell * 0.4); return; }

    if (drums) {
      const big = u === 'big', sly = u === 'scare';
      if (big ? i === 0 || i === 8 || i === 6 && k % 2 : sly ? i === 0 || i === 8 : i % 4 === 0) { M(big ? 'thud' : 'kick', B.lp, t, 0, L.kick * (i === 0 ? 0.95 : 0.85) * (big && i === 6 ? 0.6 : 1)); dip(t, big ? 0.55 : 0.72); }
      else if (e > 5 && i === vary.ghost && !u && k % 2) M('kick', B.lp, t, 0, L.kick * 0.35, { low: 1 });
      if ((big ? i === 8 : i === 4 || i === 12) && L.clap > 0.01) M('clap', B.lp, t, 0, L.clap * 0.8 * v, { rate: big ? 0.75 : 1 });
      if (i % 4 === 2) M(e > 6 && !u && i === 10 ? 'open' : 'hat', B.hats, t, 0, L.hat * 0.8 * v, { low: 1, rate: 0.97 + rnd() * 0.06 });
      else if ((e > 2.8 || u === 'rush') && !big && (u !== 'bolt' || i % 2)) M('shake', B.hats, t, 0, L.hat * (i % 2 ? 0.4 : 0.6) * v, { low: 1 });
      if (k % 8 === 7 && i >= 13 && e > 2) M('tom', B.lp, t, 57 - (i - 13) * 3, L.fill * (0.16 + (i - 13) * 0.035), { low: 1 });
    } else if (thin && !st.breath && u !== 'freeze' && i >= 8) { back = true; if (i % 2 === 0 || i > 12) M('tom', B.lp, t, 45 + (i - 8) * 1.5, L.fill * (0.11 + (i - 8) * 0.02)); if (i > 13) M('clap', B.lp, t, 0, L.fill * (0.08 + (i - 14) * 0.04)); }

    // they are close: a heart under the music, slow at first, then on every beat, and the bass begins to run. Its fader follows the danger at once
    if (scene === 'play' && dg > 0.08 && !thin) { const q = dg > 0.62 ? 4 : 8; if (i % q === 0 || i % q === 2) M('heart', B.tense, t, 0, i % q ? 0.3 : 0.44); if (!u && dg > 0.35 && i % 4 === 2) M('bass', B.tense, t, low, 0.17, { dur: 0.09, rel: 0.02, low: 1 }); }

    // bass
    const long = thin || u === 'freeze', B0 = u === 'big' ? [0, 6, 8, 14] : u === 'rush' ? [0, 2, 6, 8, 10, 14] : u === 'bolt' ? [0, 2, 4, 6, 8, 10, 12, 14] : u === 'scare' ? [0, 4, 8, 12] : vary.bass, at = B0.indexOf(i);
    if (long ? i === 0 && (!half() || bars % 2) : at >= 0) { const m = u === 'big' ? (i === 14 ? low + 7 : low) : u === 'rush' ? low + (i % 4 ? 12 : 0) : u === 'scare' ? near(low + [0, 4, 7, 9][at], c[2].concat(low % 12)) : u === 'bolt' ? low + (i === 14 ? 7 : 0) : !u && !long && i && at === 3 ? low + 12 : i === 10 && vary.oct ? low + 7 : low;
      M(u === 'big' ? 'fat' : 'bass', B.lp, t, m, L.bass * (i === 0 ? 0.95 : 0.74) * v, { dur: long ? 1.0 : u === 'big' ? 0.3 : u === 'bolt' || u === 'scare' ? 0.09 : i === 0 ? 0.28 : 0.18, rel: long ? 0.2 : 0.04 }); if (u === 'bolt') dip(t, 0.35); }

    // plucks: the hook that is always there
    if (L.pluck > 0) { const P2 = thin ? [0, 6, 12] : vary.pluck; if (P2.includes(i)) M('keys', B.lp, t, ladder(c, P2.indexOf(i) + (k % 4 === 3 ? 2 : 1) + (vary.oct && i > 8 ? 2 : 0), 60), L.pluck * 0.5 * v); }

    // arpeggio. scare: on tiptoe, two quick steps, a stop, and one step from a half tone below. decoy: every note is answered from the other side
    if (u === 'scare') { const q = [2, 3, 6, 10, 11, 13].indexOf(i); if (q >= 0) M('mal', i & 4 ? B.aR : B.aL, t, ladder(c, [1, 2, 4, 3, 1, 0][q] + (k & 1), 62) - (i === 13 ? 1 : 0), L.arp * 0.6 * v, { low: 1 }); }
    else if (u === 'rush' || u === 'decoy' && i % 2 === 0 || u === 'bolt' && i % 4 !== 0 || !u && !thin && L.arp > 0.004 && (e > 4.4 || i % 2 === 0)) { const n = vary.arp[(u === 'decoy' || e < 4.4 && !u ? i >> 1 : i) % 8], m = u === 'bolt' ? ladder(c, n % 3, 55) : ladder(c, n + (u === 'rush' ? 2 : 0), u === 'rush' ? 72 : 67), a = L.arp * (i % 4 === 0 ? 0.5 : i % 2 ? 0.3 : 0.4) * v; M('mal', i & 2 ? B.aR : B.aL, t, m, a, { low: 1 }); if (u === 'decoy') M('mal', i & 2 ? B.aL : B.aR, t + STEP, m + 12, a * 0.6, { low: 1 }); }

    // bells
    if (u === 'freeze') { if ([0, 3, 6, 8, 11, 14].includes(i) && chance(0.86)) M('bell', B.lp, t, ladder(c, vary.arp[(i >> 1) % 8] + 1, 72), L.bell * (i ? 0.38 : 0.55) * v, { low: i > 0 }); }
    else if (u === 'rush') { if (i === 6 || i === 12 && k % 2) M('bell', B.lp, t, ladder(c, [4, 5, 7, 6][(i + k) % 4], 74), L.bell * 0.4 * v, { low: 1 }); }
    else if (e > 6 && !thin && !u && (i === 0 && k % 4 === 0 || i === 10 && k % 4 === 2)) M('bell', B.lp, t, ladder(c, 6, 74), L.bell * 0.4, { low: 1 });

    // counter melody, two bars of phrase, sometimes silent
    if (L.mel > 0.004 && !vary.rest && u !== 'big' && !(thin && k % 2)) for (const [s, m, d] of vary.tune) if (s === i + 16 * (k % 2)) M('keys', B.lp, t, d >= 6 ? near(m, c[2]) : near(m, [...c[2], 2, 4, 9]), L.mel * 0.5 * v);
  }
  function dip(t, d) { const g = B.pump.gain; g.setTargetAtTime(d, t, 0.012); g.setTargetAtTime(1, t + 0.07, 0.11); }

  /* Something changed: take back every note that is not heard yet, and stand again where the music was then. */
  function rewind(now) {
    const a = snaps.findIndex(s => s.next >= now + 0.025); if (a < 0) return; const s = snaps[a], t = s.next - 0.004; let j = 0;
    for (const v of live) if (v.music && v.t >= t) { try { v.s.stop(0); } catch (e) {} drop(v); } else live[j++] = v; live.length = j;
    B.pump.gain.cancelScheduledValues(t); B.pump.gain.setTargetAtTime(1, t, 0.05); while (chords.length && chords[chords.length - 1].t >= t) chords.pop();
    ({ next, i, pos, bars, slot, fresh, vary, cur, pad, thin, back, sec } = s); snaps.length = 0; }

  function changes() {
    const sc = st.scene || 'menu', un = UNI[st.uni] ? st.uni : null; if (sc !== scene || un !== uni || sc === 'play' && st.breath && !thin) rewind(ac.currentTime);
    if (sc !== scene) { const was = scene; scene = sc; if (!(was === 'pause' && sc === 'play' || was === 'play' && sc === 'pause')) { i = 0; pos = sc === 'menu' && was === 'over' ? 8 : 0; bars = 0; fresh = true; vary = null; thin = false; mawOff(0.25); if (sc === 'play') { e = 0; dg = 0; } } }
    uni = un;
    if (scene === 'play') { if (st.breath) thin = true; else if (thin && i === 0) { thin = false; if (back && uni !== 'freeze') M('open', B.hats, next, 0, 0.13, { rate: 0.7 }); back = false; } } }

  // ---------- effects ----------
  let fxT = {}, popAt = 0, coinAt = 0, crashAt = -9, side = 0, n0 = 0, maw = null;
  function duck(d, stay, rel = 0.3, tau = 0.02) { const t = ac.currentTime; if (t < cutT + 0.5 && d > 0.1) return; const g = B.duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(d, t, tau); g.setTargetAtTime(1, t + stay, rel); }
  function mawOff(rel) { if (maw) { maw.stay = false; last.delete(maw.g.gain); quiet(maw, ac.currentTime, rel); maw = null; } }
  const climb = n => n < 11 ? n : 7 + (n - 11) % 4; // keeps rising, then circles near the top
  /* Where it comes from: -1 (left) to 1 (right). Without a number: the middle. */
  const spot = x => typeof x === 'number' && x === x ? B.place[hold(Math.round(x * 2 + 2), 0, 4)] : B.fx;
  const run = (name, bus, t, ns, gap, vol, f) => ns.forEach((n, j) => note(name, bus, t + j * gap, f(n), vol));
  const FX = {
    // ----- hunters -----
    /* It has seen you: eyes go wide. Tiny, from its side. */
    lock(a, t, L) { const b = spot(a); note('peep', b, t, 0, 0.3); note('mal', b, t + 0.05, L(1, 74) + 1, 0.07); },
    aim(a, t) { note('crouch', spot(a), t, 0, 0.3); },
    leap(a, t) { const b = spot(a); note('dash', b, t, 0, 0.5); note('tom', b, t, 0, 0.16, { rate: 0.8 }); },
    tired(a, t) { note('sigh', spot(a), t, 0, 0.17); },
    /* Two shadows smash together. The splat is always the same friend, the note above it climbs with every one in a row. */
    crash(a, t, L) { const n = climb(Math.max(0, (a || 1) - 1)); if (crashAt > t + 0.15) return; t = crashAt = Math.max(t, crashAt + 0.07); duck(0.62, 0.09, 0.16);
      note('splat', B.fx, t, 0, 0.72, { rate: 0.97 + rnd() * 0.06 }); note('keys', B.fx, t + 0.055, L(n + 1, 62), 0.3); note('bell', B.far, t + 0.06, L(n + 3, 67), 0.17); if (n > 1) note('bell', B.far, t + 0.13, L(n + 5, 67), 0.12, { low: 1 }); },
    /* The great shadow: true rises under the music, false lets it sink again. */
    maw(on, t) { if (!on) return mawOff(0.45); if (maw) return; note('boom', B.far, t, 0, 0.3, { rate: 0.75 }); rank = 3; maw = note('maw', B.fx, t, 0, 0.004); },
    arm(a, t) { note('bubble', spot(a), t, 0, 0.3); },
    armUp(a, t) { note('gush', spot(a), t, 0, 0.5); note('boom', B.fx, t, 0, 0.14, { rate: 1.3 }); },
    // ----- you -----
    near(n, t, L) { const b = side++ & 1 ? B.fxL : B.fxR; note('flick', b, t, 0, 0.26, { low: 1, rate: 0.95 + 0.1 * rnd() }); note('mal', b, t, L(5 + climb(n || side % 6) % 7), 0.17, { low: 1 }); },
    /* A coin: one small bright note that climbs along the row. */
    coin(n, t, L) { if (coinAt > t + 0.1) return; t = coinAt = Math.max(t, coinAt + 0.045); note('bell', B.fx, t, L(climb(Math.max(0, (n || 1) - 1)), 74), 0.12); note('tick', B.fx, t, 91, 0.05, { low: 1 }); },
    pop(a, t, L) { const n = climb(Math.max(0, ((a && a.n) || 1) - 1)), how = a && a.how; if (how === 'crash') { if (t - crashAt > 0.05) FX.crash(a.n, t, L); return; } if (popAt > t + 0.14) return; t = popAt = Math.max(t, popAt + 0.045); const b = side++ & 1 ? B.fxL : B.fxR, r = 0.95 + rnd() * 0.1;
      if (how === 'freeze') { note('ice', b, t, 0, 0.26, { rate: r }); note('bell', B.far, t + 0.012, L(n + 2, 74), 0.13); }
      else if (how === 'big') { note('gulp', B.fx, t, 0, 0.46, { rate: r }); note('keys', B.fx, t + 0.04, L(n, 55), 0.22); }
      else if (how === 'rush') { note('splat', b, t, 0, 0.3, { rate: 1.3, low: 1 }); note('mal', b, t, L(n + 1, 67), 0.24); }
      else if (how === 'scare') { note('peep', b, t, 0, 0.26, { rate: 1.25 }); note('mal', B.fx, t + 0.05, L(n + 1, 67), 0.26); note('splat', b, t + 0.03, 0, 0.24, { rate: 1.25, low: 1 }); }
      else if (how === 'bolt') { note('splat', b, t, 0, 0.26, { rate: 1.2, low: 1 }); note('keys', B.far, t, L(n + 1, 62), 0.24); }
      else if (how === 'shield') { note('splat', B.fx, t, 0, 0.4); note('bell', B.far, t, L(n + 2, 67), 0.14); }
      else if (how === 'gold') { note('bell', B.fx, t, L(n + 1, 76), 0.15); note('bell', B.fx, t + 0.055, L(n + 3, 76), 0.12); } // the practice
      else if (how === 'pal') { note('mal', b, t, L(n + 1), 0.2, { low: 1 }); note('splat', b, t, 0, 0.18, { rate: 1.3, low: 1 }); } // soft: the power itself has its own sound
      else { note('keys', B.fx, t, L(n + 1), 0.22); note('splat', b, t, 0, 0.26, { rate: 1.15, low: 1 }); } },
    /* Lightning: a short dry snap from you to it. */
    zap(a, t, L) { const b = spot(a); note('zap', b, t, 0, 0.34, { rate: 0.95 + rnd() * 0.1 }); note('mal', b, t, L(5 + side++ % 3, 67), 0.12, { low: 1 }); },
    /* Your ring is full: two small rising notes. */
    ready(k, t, L) { note('mal', B.far, t, L(4, 67), 0.17); note('bell', B.far, t + 0.09, L(7, 67), 0.13); },
    /* Your element lets loose. Each has its own voice. */
    power(k, t, L) { duck(0.45, 0.35, 0.25);
      if (k === 'fire') { note('blast', B.far, t, 0, 0.46, { rate: 1.6 }); note('swell', B.fx, t, 0, 0.16, { rate: 2 }); run('keys', B.fx, t, [0, 3, 5, 7], 0.05, 0.19, n => L(n, 50)); }
      else if (k === 'water') { note('whoosh', B.far, t, 0, 0.3, { rate: 0.7 }); note('gush', B.fx, t, 0, 0.24, { rate: 0.8 }); [0, 2, 1, 4, 3, 6].forEach((n, j) => note('mal', j & 1 ? B.fxR : B.fxL, t + j * 0.06, L(n, 62), 0.22 - j * 0.018)); }
      else if (k === 'stone') { note('slam', B.far, t, 0, 0.62, { rate: 0.85 }); note('crack', B.fx, t + 0.06, 0, 0.12, { rate: 0.6 }); note('keys', B.fx, t, L(0, 43), 0.26); }
      else if (k === 'gilt') { [0, 2, 4, 6, 8, 9].forEach((n, j) => note('bell', j & 1 ? B.fxR : B.fxL, t + j * 0.05, L(n, 72), 0.13)); note('keys', B.fx, t, L(4, 55), 0.22); note('kick', B.fx, t, 0, 0.3); }
      else { note('kick', B.fx, t, 0, 0.5); note('splat', B.fx, t, 0, 0.3, { rate: 0.85 }); run('mal', B.fx, t, [0, 2, 4], 0.03, 0.22, n => L(n, 62)); } },
    /* You crash. Everything else stops at once, one heavy thud, a little dust, and then the calm. */
    hit(a, t, L) { cutT = t; duck(0.015, 0.6, 0.45, 0.004); mawOff(0.03); let j = 0; for (const v of live) if (!v.music && v.t > t) { try { v.s.stop(0); } catch (e) {} drop(v); } else { if (!v.music && v.end > t) quiet(v, t, 0.012); live[j++] = v; } live.length = j;
      note('slam', B.fx, t, 0, 1.02); note('boom', B.far, t + 0.012, 0, 0.26, { rate: 0.9 }); note('keys', B.far, t + 0.2, L(2, 50), 0.15); note('keys', B.far, t + 0.42, L(0, 50), 0.13); },
    saved(a, t, L) { duck(0.4, 0.2, 0.3, 0.008); note('slam', B.fx, t, 0, 0.42, { rate: 1.25 }); note('crack', B.far, t, 0, 0.14, { rate: 0.8 }); run('bell', B.far, t + 0.05, [3, 5, 7], 0.08, 0.15, n => L(n, 67)); },
    // ----- boosts and helpers -----
    offer(a, t, L) { note('bell', B.far, t, L(2, 72), 0.12); note('bell', B.far, t + STEP, L(4, 72), 0.14); },
    orb(k, t, L) { duck(0.55, 0.3);
      if (k === 'rush') { note('whoosh', B.fx, t, 0, 0.34, { rate: 1.3 }); run('keys', B.far, t, [0, 2, 4, 5, 7], 0.045, 0.2, n => L(n, 62)); note('kick', B.fx, t, 0, 0.4); }
      else if (k === 'freeze') { note('ice', B.far, t, 0, 0.3, { rate: 0.8 }); run('bell', B.far, t + 0.03, [7, 5, 6, 3], 0.08, 0.15, n => L(n, 72)); }
      else if (k === 'big') { note('thud', B.fx, t, 0, 0.5); note('gulp', B.fx, t + 0.02, 0, 0.3, { rate: 0.7 }); note('keys', B.fx, t + 0.06, L(0, 48), 0.24); note('keys', B.fx, t + 0.06 + STEP, L(2, 48), 0.24); note('thud', B.fx, t + STEP * 2, 0, 0.4, { rate: 0.87 }); }
      else if (k === 'scare') { note('peep', B.fxL, t, 0, 0.3); note('peep', B.fxR, t + 0.1, 0, 0.3, { rate: 1.2 }); run('mal', B.far, t + 0.02, [4, 3, 4, 6], 0.09, 0.24, n => L(n, 62)); note('tom', B.fx, t, 0, 0.26); }
      else if (k === 'bolt') { note('zap', B.far, t, 0, 0.42, { rate: 0.7 }); note('boom', B.far, t + 0.05, 0, 0.34); run('keys', B.far, t, [0, 2, 4], 0.03, 0.2, n => L(n, 55)); }
      else if (k === 'decoy') [0, 2, 4].forEach((n, j) => { note('keys', B.place[0], t + j * 0.09, L(n), 0.24); note('keys', B.place[4], t + j * 0.09 + 0.045, L(n) + 12, 0.15); });
      else run('keys', B.far, t, [2, 4, 6], 0.05, 0.22, n => L(n)); },
    both(a, t, L) { run('bell', B.far, t + 0.12, [5, 7, 9], 0.06, 0.13, n => L(n, 67)); }, // a second boost on top of the first
    orbEnd(k, t, L) { note('whoosh', B.fx, t, 0, 0.1, { rate: 1.2 }); [4, 2, 1].forEach((n, j) => note('keys', B.far, t + j * 0.08, L(n), 0.15 - j * 0.02)); },
    magnet(a, t, L) { note('swell', B.far, t, 0, 0.13, { rate: 2.4 }); run('mal', B.fx, t, [0, 2, 4, 7], 0.05, 0.24, n => L(n, 62)); note('bell', B.far, t + 0.2, L(9, 67), 0.13); },
    guard(a, t, L) { note('tom', B.fx, t, 0, 0.32, { rate: 0.8 }); note('keys', B.far, t, L(0, 55), 0.24); note('bell', B.far, t + 0.07, L(4, 67), 0.15); },
    // ----- the road -----
    through(a, t, L) { note('whoosh', B.fx, t, 0, 0.14, { rate: 1.7 }); note('keys', B.fx, t + 0.02, L(3), 0.17); note('keys', B.fx, t + 0.075, L(5), 0.17); },
    warn(a, t, L) { [0, 0.13].forEach((d, j) => note('mal', B.fx, t + d, L(j, 55), 0.3)); },
    boom(a, t) { note('boom', spot(a), t, 0, 0.5, { rate: 0.95 + rnd() * 0.1 }); note('splat', B.fx, t, 0, 0.18, { rate: 0.8 }); },
    fan(a, t) { for (let j = 0; j < 4; j++) note('flick', j & 1 ? B.fxR : B.fxL, t + j * 0.05, 0, 0.17, { rate: 0.75 + j * 0.08 }); note('whoosh', B.fx, t, 0, 0.16, { rate: 1.4 }); },
    wave(n, t, L) { note('whoosh', B.far, t, 0, 0.12, { rate: 0.95 }); note('keys', B.fx, t, L(0, 55), 0.18); note('keys', B.fx, t + STEP, L(2, 55), 0.15); },
    star(m, t, L) { const a = Math.min(9, m || 1); [0, 1, 2, 4].forEach((d, j) => note(j > 1 ? 'bell' : 'keys', B.far, t + j * 0.055, L(2 + (a >> 1) + d, 67), j > 1 ? 0.14 : 0.2)); },
    start(a, t, L) { cutT = -9; note('whoosh', B.far, t, 0, 0.18, { rate: 1.1 }); run('keys', B.far, t, [0, 2, 4, 6], 0.06, 0.19, n => L(n, 62)); note('kick', B.fx, t, 0, 0.3); },
    count(n, t, L) { if (n > 0) { note('keys', B.fx, t, L(3 - Math.min(3, n) + 1, 62), 0.22); note('tick', B.fx, t, 79, 0.12); } else { [2, 4, 6].forEach(k => note('keys', B.far, t, L(k, 62), 0.18)); note('kick', B.fx, t, 0, 0.36); } },
    best(a, t, L) { duck(0.5, 1.0, 0.4); [0, 1, 2, 3, 4, 5, 6].forEach((n, j) => note('keys', B.far, t + j * STEP / 2, L(n, 67), 0.16 + j * 0.008)); [4, 6, 8].forEach((n, j) => note('bell', B.far, t + STEP * 4 + j * 0.02, L(n, 67), 0.13)); note('kick', B.fx, t + STEP * 4, 0, 0.32); },
    unlock(a, t, L) { duck(0.45, 1.2, 0.4); note('swell', B.far, t, 0, 0.1, { rate: 2 }); [0, 2, 4, 3, 5, 7].forEach((n, j) => note('bell', B.far, t + j * STEP, L(n, 69), 0.15)); [0, 2, 3, 4].forEach((n, j) => note('keys', B.far, t + STEP * 6 + j * 0.018, L(n, 57), 0.16)); note('bell', B.far, t + STEP * 6, L(8, 69), 0.14); note('boom', B.fx, t + STEP * 6, 0, 0.18); },
    // ----- fingers on the menus -----
    tap(a, t, L) { note('tick', B.dry, t, 81 + side++ % 2, 0.26); note('mal', B.dry, t, L(4), 0.14); },
    back(a, t, L) { note('tick', B.dry, t, 76, 0.22); note('mal', B.dry, t, L(2), 0.14); note('mal', B.dry, t + 0.06, L(0), 0.12); },
    toggle(on, t, L) { note('tick', B.dry, t, on ? 84 : 77, 0.22); note('mal', B.dry, t, L(on ? 2 : 4), 0.16); note('mal', B.dry, t + 0.07, L(on ? 4 : 2), 0.16); },
    slide(a, t) { note('slice', B.dry, t, 0, 0.18, { rate: 0.97 + rnd() * 0.06 }); note('tick', B.dry, t + 0.05, 79, 0.12); },
    score(a, t, L) { n0 = t - (fxT.scoreLast || 0) > 0.35 ? 0 : n0 + 1; fxT.scoreLast = t; note('tick', B.dry, t, 79 + Math.min(10, n0 / 3 | 0), 0.2, { low: 1 }); if (n0 % 4 === 0) note('mal', B.dry, t, L(2 + climb(n0 / 4 | 0)), 0.1, { low: 1 }); },
  };
  const LEVEL = { near: 1.7, fan: 2.4, zap: 1.7, coin: 1.35, offer: 1.3, ready: 1.3, aim: 1.25, tap: 1.4, back: 1.2, toggle: 1.2, slide: 1.8, score: 1.5 }, RANK = { hit: 3, crash: 2, power: 2, orb: 2, saved: 2, best: 2, unlock: 2, near: 0, coin: 0, tired: 0 }, GAP = { near: 0.06, pop: 0, coin: 0, crash: 0, lock: 0.09, zap: 0.08, tired: 0.12, boom: 0.07, warn: 0.08, aim: 0.1, leap: 0.06, hit: 0.3 };

  // ---------- staying alive ----------
  let wakeT = -9, h0 = 0, hA = 0, hP = 0, hBad = 0;
  function wake() { if (test || ac.state === 'running' || ac.state === 'closed') return; wakeT = performance.now() / 1000; h0 = 0; ac.resume().catch(() => {}); }
  /* A call, another app or the system may stop our sound: ask again every second while the game is seen. And if the phone cannot keep up (the sound's own clock falls behind the real one, twice in a row), drop the room and some voices: dry is better than broken. */
  function health() {
    if (test) return; const p = performance.now() / 1000; if (ac.state !== 'running') { h0 = 0; if (p - wakeT > 1) wake(); return; }
    if (!h0 || p - hP > 0.5) { h0 = hP = p; hA = ac.currentTime; return; } hP = p; if (p - h0 < 4) return; const lag = p - h0 - (ac.currentTime - hA); h0 = p; hA = ac.currentTime; if (lag < 0.15) { hBad = 0; return; }
    if (++hBad > 1 && !lite) { lite = 1; to(B.wet.gain, 0, 0.2); setTimeout(() => { for (const n of [B.wet, B.send, B.echo, B.fs, B.fr]) n.disconnect(); }, 1500); } }

  const me = {
    /** Seconds until the next beat of the music, at least min. Without sound just min. */
    beatIn(min) { if (!ac || !next || ac.state !== 'running') return min + 0.1; let d = next - ac.currentTime + (4 - i % 4) % 4 * STEP; while (d - STEP * 4 >= min) d -= STEP * 4; while (d < min) d += STEP * 4; return d; },
    get ac() { return ac; }, get now() { return ac ? ac.currentTime : 0; },
    /** What it costs, for tests. */
    get info() { const t = ac ? ac.currentTime : 0; return { live: live.filter(v => v.t <= t && v.end > t && !v.gone).length, peakLive, made, ready: Object.keys(bank).length, of: ORDER.length, baked: baked.size - wish.length, wish: wish.length, lite, e, i, pos, thin, dg, chord: Object.keys(CH).find(k => CH[k] === cur) }; },
    /** Call from a touch. A test may hand in its own (offline) context. */
    start(ctx) {
      off = false; if (ac) { wake(); to(B.all.gain, 1, 0.03); return; }
      const A = window.AudioContext || window.webkitAudioContext; if (!ctx && !A) return;
      // 'interactive' gives a phone a buffer of a few milliseconds, and one late moment is a crackle. 45 ms forgives that and still feels at once
      try { ac = ctx || new A({ latencyHint: 0.045, sampleRate: SR }); } catch (x) { try { ac = new A(); } catch (y) { ac = null; return; } }
      test = !!ctx; desk(); if (test) while (work(50)); else { seed = (Math.random() * 4294967296) >>> 0; wake(); } },
    suspend() { if (!ac || off) return; off = true; to(B.all.gain, 0, 0.012); setTimeout(() => { if (off) ac.suspend().catch(() => {}); }, 70); },
    resume() { if (ac) this.start(); },
    tick(s) {
      if (s) st = s; work(st.scene !== 'play' ? 6 : 1.5); if (!ac || off) return; health(); if (ac.state !== 'running' && !test) return;
      const now = ac.currentTime, dt = Math.min(0.5, Math.max(0, now - lastT)); lastT = now;
      const goal = Math.min(9, Math.max(1, st.mult || 1)) - 1 + 2 * Math.min(1, Math.max(0, st.heat || 0)); e += (goal - e) * (1 - Math.exp(-dt / 0.7)); const d = hold(+st.danger || 0, 0, 1); dg += (d - dg) * (1 - Math.exp(-dt / (d > dg ? 0.25 : 0.9)));
      if (!next) next = now + 0.06; else if (next < now) { const miss = Math.ceil((now + 0.02 - next) / STEP), a = i + miss; next += miss * STEP; if (a >= 16) { fresh = true; pos += ((a >> 4) - 1) * (half() ? 0.5 : 1); } i = a % 16; if (i && a >= 16) { faders(); bar(next); } } // very late: stay on the grid, drop what was missed
      changes(); faders();
      while (next < now + AHEAD) { snaps.push({ next, i, pos, bars, slot, fresh, vary, cur, pad, thin, back, sec }); if (snaps.length > 8) snaps.shift(); if (S.music) step(next); else { fresh = true; if (i === 0) bar(next); } next += STEP; i = (i + 1) % 16; if (i === 0) { changes(); faders(); } }
      sweep(now); trim(now); },
    fx(name, arg) {
      if (!ac || off || !S.sound || !FX[name] || ac.state !== 'running' && !test) return; const now = test ? ac.currentTime : performance.now() / 1000, g = GAP[name] === undefined ? 0.035 : GAP[name]; if (now - (fxT[name] === undefined ? -1 : fxT[name]) < g) return; fxT[name] = now;
      const t = ac.currentTime + 0.002; if (t - cutT < 0.5 && !/^(hit|tap|back|start|toggle|slide)$/.test(name)) return; // the crash is alone
      let n = 0; for (const v of live) if (!v.music && v.t <= t && v.end > t) n++; const c = chordAt(t + 0.03); rank = RANK[name] === undefined ? 1 : RANK[name]; gain = (LEVEL[name] || 1) * (rank > 2 ? 1 : 1 / Math.sqrt(1 + n / 7)); FX[name](arg, t, (n, from = 67) => ladder(c, n, from)); gain = 1; rank = 1; },
  };
  return me;
})();
