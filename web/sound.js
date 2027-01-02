"use strict";
/* All music and effects, made in code. D major, 116 bpm.
   Built so that it cannot break up on a phone. What costs time in Web Audio (measured): a long convolver, compressors, filters with a moving pitch, and every sound that is played at another speed than it was drawn.
   So: instruments are drawn once (in slices, on the home screen) and every pitch is baked ready into its own buffer, a chord of the pad is one buffer, the room is a ring of four short delays, there is one filter,
   and loudness is planned (crowded moments play each effect softer) instead of squeezed by a compressor. At most CAP voices sound at once.
   Music is written AHEAD seconds before it is heard, so a stalled frame is never heard. When the scene, the boost, the breath or the level changes, the notes not yet heard are taken back (rewind) and written again. */
/* The instruments are drawn on a thread of their own (a worker), so the picture never waits for them. The worker runs this same function (far: it is the worker). If a phone has no workers, the same work is done here in small slices, as before. */
const Sound_ = far => {
  const RATE = 32000, SR = 48000, STEP = 60 / 116 / 4, AHEAD = 0.46, CAP = 18, W = 6.283185307;
  const sm = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, hz = m => 440 * Math.pow(2, (m - 69) / 12), hold = (x, a, b) => Math.min(b, Math.max(a, x));
  let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, chance = p => rnd() < p, any = a => a[Math.floor(rnd() * a.length)];

  // ---------- the piece ----------
  // [bass, pad voicing, notes that always fit (used by the melody lines and every effect)]
  const CH = { G: [31, [59, 62, 66, 69], [7, 9, 11, 2]], A: [33, [59, 61, 64, 69], [9, 11, 1, 4]], Fm: [30, [57, 61, 64, 66], [6, 9, 1, 4]], Bm: [35, [57, 61, 62, 66], [11, 2, 6, 9]], Em: [28, [55, 59, 62, 66], [4, 7, 11, 2]], As: [33, [55, 59, 62, 64], [9, 11, 2, 4]], D: [38, [57, 61, 64, 66], [2, 4, 6, 9]], C: [36, [55, 59, 62, 66], [0, 2, 4, 7]], Gm: [31, [58, 62, 64, 67], [7, 10, 2, 4]], DF: [30, [57, 62, 64, 69], [2, 4, 6, 9]], BA: [33, [57, 62, 66, 71], [11, 2, 6, 9]] };
  const SEC = { A: 'G A Fm Bm G A D D|G A Fm Bm Em As D D', B: 'Em Fm G D Em Bm C As|Em Fm G Bm Em DF C As', C: 'Bm BA G G Em Gm D As|Bm BA G DF Em Gm D As', over: 'G Gm DF Bm Em As D D|G Gm DF Bm C As D D',
    warm: 'D G Em As D G Em As|D G Em As D G Em As', rest: 'D G D As D G D As|D G D As D G D As', king: 'Bm Bm G G Em Em Fm Fm|Bm Bm G G Em Em A Fm' }; // before the first level, and the rest after each one
  for (const k in SEC) SEC[k] = SEC[k].split('|').map(s => s.split(' '));
  const FORM = ['ABAC', 'ACBA', 'BACB', 'AABC'];
  const TUNE = { // two-bar phrases: step, note, length
    A: [[[0, 78, 6], [6, 76, 4], [10, 74, 8], [20, 71, 4], [24, 74, 8]], [[0, 76, 6], [6, 74, 4], [10, 71, 8], [22, 69, 4], [26, 71, 6]], [[4, 74, 4], [8, 76, 4], [12, 78, 10], [26, 81, 6]]],
    B: [[[2, 81, 4], [6, 78, 4], [10, 76, 8], [22, 76, 4], [26, 78, 6]], [[0, 74, 6], [6, 76, 6], [12, 78, 12]], [[2, 78, 4], [6, 76, 4], [10, 74, 6], [16, 71, 12]]],
    C: [[[0, 74, 12], [12, 76, 4], [16, 78, 14]], [[0, 81, 8], [8, 78, 8], [16, 76, 14]], [[6, 71, 6], [12, 74, 12], [26, 76, 6]]] };
  // the song of the rest: bar, step, note. Slow and bright. It waits until the level-up phrase is over
  const SONG = [[0, 12, 78], [1, 0, 83], [1, 6, 81], [1, 10, 78], [2, 0, 76], [2, 4, 78], [2, 10, 74], [3, 4, 71], [3, 8, 74], [3, 12, 76], [4, 12, 81], [5, 0, 78], [5, 6, 83], [5, 12, 81], [6, 0, 86], [6, 6, 81], [6, 12, 78], [7, 0, 76], [7, 8, 74]];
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
    // what the newer characters are made of
    knock: [0.32, 62, () => { const f = hz(62), b = band(1.2); return t => up(t, 0.0015) * (sin(f * t) * exp(-t / 0.075) + 0.5 * sin(2.71 * f * t) * exp(-t / 0.022) + 0.7 * b(nz(), 1300) * exp(-t / 0.007)); }, AIR], // wood: a hollow bar
    goo: [0.5, 0, () => { const b = band(0.9), a = glide(t => 120 + 70 * sin(5.5 * t) + 190 * sm(t, 0.13, 0.27)); return t => up(t, 0.02) * (Math.tanh(1.9 * a(t)) * (exp(-t / 0.085) + 0.8 * sm(t, 0.11, 0.17) * (1 - sm(t, 0.2, 0.36))) + 0.35 * b(nz(), 380 + 900 * sm(t, 0, 0.2), 'lo') * exp(-t / 0.12)); }],
    clang: [1.1, 57, () => { const f = hz(57), Q = [[1, 1, 0.42], [2.01, 0.6, 0.34], [2.99, 0.42, 0.2], [4.17, 0.32, 0.13], [5.43, 0.2, 0.07], [6.8, 0.1, 0.035]]; return t => { let s = 0; for (const [k, a, d] of Q) s += a * sin(f * k * t) * exp(-t / d); return up(t, 0.002) * s; }; }],
    hiss: [0.95, 0, () => { const b = band(0.6), c = band(0.7); return t => c(b(nz(), 1500 + 2600 * exp(-t / 0.3)), 4600, 'lo') * up(t, 0.05) * exp(-t / 0.24) * (0.85 + 0.15 * sin(11 * t)); }],
    ha: [0.17, 67, () => { const f = hz(67), T = table([0, 0.7, 1, 0.7, 0.24, 0.1, 0.05]), b = band(1.1); let p = 0; return t => { p += f * (1.06 - 0.16 * sm(t, 0.02, 0.15)) / RATE; return T(p) * up(t, 0.016) * exp(-Math.max(0, t - 0.04) / 0.035) + 0.5 * b(nz(), 1500) * up(t, 0.006) * exp(-t / 0.014); }; }], // one ha of a laugh
    growl: [0.6, 0, () => { const a = glide(t => 92 + 90 * sm(t, 0, 0.16) - 60 * sm(t, 0.2, 0.55)), b = band(1.1); return t => { const s = a(t); return up(t, 0.03) * b(Math.tanh(4 * s + 1.5 * s * s) * (0.68 + 0.32 * sin(27 * t)), 1500, 'lo') * (1 - sm(t, 0.16, 0.56)); }; }],
    sob: [1.25, 69, () => { const f = hz(69), a = glide(t => f * (1 + 0.007 * sm(t, 0.12, 0.3) * sin(5.2 * t) - 0.045 * sm(t, 0.5, 1.1))), c = glide(t => 2 * f * (1 + 0.007 * sm(t, 0.12, 0.3) * sin(5.2 * t) - 0.045 * sm(t, 0.5, 1.1))); return t => up(t, 0.05) * (a(t) + 0.2 * c(t)) * exp(-t / 0.42); }],
    shiver: [0.34, 74, () => { const f = hz(74); return t => up(t, 0.01) * (sin(f * t) + 0.25 * sin(3 * f * t)) * (0.52 + 0.48 * sin(24 * t)) * exp(-t / 0.13); }],
    drip: [0.5, 74, () => { const f = hz(74), a = glide(t => f * (1 - 0.5 * exp(-t / 0.018))); return t => up(t, 0.004) * (a(t) * exp(-t / 0.12) + 0.26 * sin(2.76 * f * t) * exp(-t / 0.07) + 0.1 * sin(4.1 * f * t) * exp(-t / 0.04)); }, AIR], // liquid metal
    glass: [1.4, 74, () => { const f = hz(74); return t => up(t, 0.018) * (0.6 * sin(f * t) + 0.4 * sin((f + 1.6) * t) + 0.13 * sin(2 * f * t) * exp(-t / 0.3) + 0.12 * sin(4.02 * f * t) * exp(-t / 0.09)) * exp(-t / 0.42); }, AIR],
    // the round warm one, only for a level that is done, a new form and the pulse of the next level
    warm: [1.7, 62, () => { const f = hz(62), A = [1, 0.62, 0.4, 0.24, 0.13, 0.07]; return t => { let s = 0; for (let h = 0; h < 6; h++) s += A[h] * (sin(f * (h + 1) * t) + 0.7 * sin((f * (h + 1) + 1.3) * t + 0.3)) * exp(-t * h * 1.5) * up(t, 0.012 + h * 0.014); return s * exp(-t / 0.5); }; }],
    // eating: a small mouth that opens and snaps shut, something hard between the teeth, something wet drawn in, and what comes after
    nom: [0.16, 0, () => { const b = band(1), c = band(1.2), a = glide(t => 245 - 105 * sm(t, 0, 0.1)); return t => b(Math.tanh(2.6 * a(t)), 420 + 1500 * sm(t, 0, 0.03) * (1 - sm(t, 0.035, 0.075)), 'lo') * up(t, 0.009) * (1 - sm(t, 0.05, 0.13)) + 0.5 * c(nz(), 1500) * up(t - 0.044, 0.002) * (t > 0.044 ? exp(-(t - 0.044) / 0.007) : 0); }],
    crunch: [0.2, 0, () => { const b = band(1.8), at = [0, 0.014, 0.031, 0.043, 0.062, 0.083, 0.1], fs = [1500, 2300, 1250, 1900, 1400, 2100, 1150]; return t => { let k = 0, f = 1500; for (let i = 0; i < 7; i++) if (t >= at[i]) { k = up(t - at[i], 0.0015) * exp(-(t - at[i]) / 0.007) * (1 - i * 0.12); f = fs[i]; } return b(nz(), f) * k; }; }],
    slurp: [0.24, 0, () => { const b = band(2.4), a = glide(t => 240 + 620 * Math.pow(t / 0.17, 2)); return t => (0.8 * b(nz(), 700 + 2500 * sm(t, 0, 0.16)) * (0.7 + 0.3 * sin(38 * t)) + 0.4 * a(t)) * up(t, 0.05) * (1 - sm(t, 0.13, 0.19)); }],
    burp: [0.32, 0, () => { const b = band(1.6), a = glide(t => 128 + 34 * sm(t, 0, 0.07) - 62 * sm(t, 0.1, 0.27)); return t => { const x = a(t); return b(Math.tanh(3 * x + x * x), 520 + 260 * sm(t, 0, 0.1) - 300 * sm(t, 0.14, 0.28), 'lo') * (0.66 + 0.34 * sin(31 * t)) * up(t, 0.02) * (1 - sm(t, 0.13, 0.28)); }; }],
    // a small bubble: it sings (a round tone that jumps up onto its note), its skin tears (two tiny wet snaps), and one heavy drop falls into water
    blub: [0.26, 74, () => { const f = hz(74), a = glide(t => f * (0.6 + 0.4 * sm(t, 0, 0.04))), c = glide(t => 2 * f * (0.6 + 0.4 * sm(t, 0, 0.03))); return t => up(t, 0.005) * (a(t) + 0.22 * c(t) * exp(-t / 0.03)) * exp(-Math.max(0, t - 0.02) / 0.045); }],
    snip: [0.13, 0, () => { const b = band(1.3), a = glide(t => 900 + 1300 * sm(t, 0.03, 0.06)); return t => 0.9 * b(nz(), 4200 - 22000 * Math.min(t, 0.1)) * up(t, 0.0012) * exp(-t / 0.008) + 0.34 * a(t) * up(t - 0.03, 0.003) * (t > 0.03 ? exp(-(t - 0.03) / 0.011) : 0); }],
    plop: [0.5, 0, () => { const b = band(1), a = glide(t => 210 + 420 * sm(t, 0.03, 0.12)), c = glide(t => 620 + 700 * sm(t, 0.18, 0.23)); return t => Math.tanh(1.7 * a(t)) * up(t, 0.008) * exp(-Math.max(0, t - 0.05) / 0.045) + 0.4 * b(nz(), 900 + 1400 * exp(-t / 0.05)) * up(t - 0.012, 0.006) * exp(-t / 0.05) + 0.3 * c(t) * up(t - 0.18, 0.004) * (t > 0.18 ? exp(-(t - 0.18) / 0.022) : 0); }],
    // something black goes past your ear: air that comes bright and leaves dark
    pass: [0.3, 0, () => { const b = band(1.7), c = band(0.8); return t => c(b(nz(), 3300 - 2500 * sm(t, 0.03, 0.17)), 5200, 'lo') * up(t, 0.05) * exp(-Math.max(0, t - 0.05) / 0.045); }],
    // near your best: a held breath of open fifths that beats slowly. It loops
    held: [2, 0, () => { const T = table([0, 1, 0.35, 0.2, 0.08, 0.04]); return t => (T(220 * t) + 0.8 * T(220.5 * t) + 0.8 * T(330 * t) + 0.6 * T(331 * t) + 0.3 * T(441 * t)) * (0.78 + 0.22 * sin(4 * t)); }, { loop: 1 }],
    // the great shadow: a slow, very low choir under everything. It loops
    maw: [2, 0, () => { const T = table([0, 1, 0.8, 0.55, 0.4, 0.22, 0.14, 0.08]); return t => (T(55 * t) + T(55.5 * t) + 0.7 * T(82.5 * t)) * (0.8 + 0.2 * sin(1.5 * t)); }, { loop: 1 }],
    bubble: [0.8, 0, () => { let p = 0; return t => { const k = t / 0.8, w = (t * (6 + 7 * k)) % 1; p += (90 + 120 * k + 170 * w * w) / RATE; return Math.tanh(1.6 * sin(p)) * up(w, 0.12) * (1 - sm(w, 0.5, 0.98)) * Math.pow(k, 0.8) * (1 - sm(t, 0.7, 0.79)); }; }],
    gush: [0.6, 0, () => { const b = band(1), a = glide(t => 70 + 200 * sm(t, 0, 0.16) - 90 * sm(t, 0.2, 0.5)); return t => up(t, 0.02) * (Math.tanh(1.9 * a(t)) + 0.8 * b(nz(), 400 + 2000 * sm(t, 0, 0.13) - 1700 * sm(t, 0.15, 0.5), 'lo')) * exp(-t / 0.15); }],
  };
  const PADT = table([0, 1, 0.5, 0.36, 0.2, 0.15, 0.09, 0.07, 0.05, 0.03]);
  for (const k in CH) DEF['pad' + k] = [2, 0, c => { const A = []; CH[k][1].forEach((m, j) => (c ? [-1.5, 0.5, 2] : [-2, -0.5, 1.5]).forEach((d, q) => A.push([[0.1, 0.43, 0.77][q] + c * 0.21 + j * 0.29, Math.round((hz(m) + d) * 2) / 2, 1 - j * 0.1]))); return t => { let s = 0; for (let j = 0; j < A.length; j++) s += A[j][2] * PADT(A[j][0] + A[j][1] * t); return s; }; }, { ch: 2, loop: 1, rate: 22050 }]; // a whole chord, wide, in one buffer
  const SETS = { keys: ['keys1', 'keys2', 'keys3'], mal: ['mal1', 'mal2'], bell: ['bell1', 'bell2'] };
  const bank = {}, baked = new Map(), wish = [];
  let job = null, stock = false, hand = null, handT = 0, tickT = 0; // hand: the worker, handT: seconds of play since it last gave something
  function* draw(name) {
    const d = DEF[name], o = d[3] || {}, r = o.rate || RATE, n = Math.floor(d[0] * r), out = [];
    for (let c = 0; c < (o.ch || 1); c++) { const f = d[2](c), q = new Float32Array(n); for (let i = 0; i < n; i++) { q[i] = f(i / r, i); if ((i & 511) === 511) yield; }
      if (o.air) for (const s of [0.0113, 0.0197, 0.0331]) { const k = Math.floor(s * r), l = new Float32Array(k); for (let i = 0, j = 0; i < n; i++) { const x = q[i], y = l[j] - 0.5 * x; l[j] = x + 0.5 * y; if (++j === k) j = 0; q[i] = 0.86 * x + 0.2 * y; } yield; }
      if (!o.loop) { const end = Math.min(n >> 1, Math.floor(r * 0.07)); for (let i = n - end; i < n; i++) q[i] *= sm((n - 1 - i) / end, 0, 1); }
      out.push(q); }
    let top = 0; for (const q of out) for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(q[i])); for (const q of out) for (let i = 0; i < n; i++) q[i] /= top;
    if (far) { bank[name] = { data: o.loop ? null : out[0], loop: !!o.loop }; const own = out.map(q => o.loop ? q : q.slice()); far.postMessage({ name, out: own, r }, own.map(q => q.buffer)); return; }
    bank[name] = { buf: buffer(out, r), base: d[1], data: o.loop ? null : out[0], loop: !!o.loop, len: n / r };
  }
  function buffer(data, rate) { const b = new AudioBuffer({ length: data[0].length, numberOfChannels: data.length, sampleRate: rate }); data.forEach((q, c) => b.copyToChannel(q, c)); return b; }
  /* One pitch of an instrument at the speed of the phone's own sound card: it then costs less than half to play. Until it is ready the drawn one is played faster or slower, so nobody ever waits. */
  function* bake(key, name, half) {
    const a = bank[name].data, k = Math.pow(2, half / 24) * RATE / SR, n = Math.floor((a.length - 3) / k), q = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i * k, j = x | 0, f = x - j, y0 = j ? a[j - 1] : 0, y1 = a[j], y2 = a[j + 1], y3 = a[j + 2], c1 = 0.5 * (y2 - y0), c2 = y0 - 2.5 * y1 + 2 * y2 - 0.5 * y3, c3 = 0.5 * (y3 - y0) + 1.5 * (y1 - y2); q[i] = ((c3 * f + c2) * f + c1) * f + y1; if ((i & 4095) === 4095) yield; }
    if (far) { baked.set(key, 1); far.postMessage({ key, q }, [q.buffer]); return; }
    baked.set(key, { buf: buffer([q], SR), len: n / SR });
  }
  const pick = (set, midi) => { let b = set[0]; for (const n of set) if (Math.abs(DEF[n][1] - midi) < Math.abs(DEF[b][1] - midi)) b = n; return b; };
  const ask = (key, name, half) => { if (!baked.has(key) && !bank[name].loop && baked.size < 340) { baked.set(key, null); if (hand) hand.postMessage([key, name, half]); else wish.push([key, name, half]); } };
  const ORDER = ['tick', 'keys2', 'keys1', 'mal1', 'bell1', 'padG', 'padA', 'bass', 'whoosh', 'keys3', 'kick', 'hat', 'clap', 'shake', 'flick', 'splat', 'slam', 'blub', 'snip', 'pass', 'mal2', 'bell2', 'peep', 'crouch', 'dash', 'sigh', 'heart', 'boom', 'tom', 'zap', 'ice', 'gulp', 'swell', 'open', 'slice', 'crack', 'blast', 'thud', 'fat', 'bubble', 'gush', 'plop', 'maw', 'held', 'warm', ...Object.keys(CH).slice(2).map(k => 'pad' + k), 'knock', 'clang', 'goo', 'hiss', 'ha', 'drip', 'glass', 'growl', 'sob', 'shiver', 'nom', 'crunch', 'slurp', 'burp'];
  /* Every pitch the piece can use, asked for once all instruments are drawn. */
  function fill() { stock = true; const scale = m => [2, 4, 6, 7, 9, 11, 1].includes(m % 12), one = (n, m) => { const b = SETS[n] ? pick(SETS[n], m) : n; ask(b + '|' + (m - DEF[b][1]) * 2, b, (m - DEF[b][1]) * 2); };
    for (const n of ORDER) if (!bank[n].loop && !/^(keys|mal|bell|bass|fat)/.test(n) && !(DEF[n][1] > 50 && n !== 'tick' && n !== 'blub')) ask(n + '|0', n, 0); for (const n of ['hat', 'flick', 'splat', 'peep', 'zap']) for (const h of [-2, -1, 1, 2]) ask(n + '|' + h, n, h);
    for (let m = 28; m < 50; m++) if (Object.values(CH).some(c => { const l = c[0] < 33 ? c[0] + 12 : c[0]; return l === m; })) { one('bass', m); one('bass', m + 12); one('fat', m); }
    for (let m = 60; m < 84; m++) if (scale(m)) { one('keys', m); one('mal', m + 5); one('blub', m + 5); } for (let m = 72; m < 96; m++) if (scale(m)) one('bell', m);
    for (const m of [50, 57, 62, 66, 69, 71, 74, 76, 78, 81, 83]) one('warm', m); one('bell', 98); }
  /* Draws and bakes for about so many milliseconds. False when all is ready. */
  function work(ms) { const end = performance.now() + ms; do { if (!job) { const n = stock ? 0 : ORDER.find(n => !bank[n]); if (n) job = draw(n); else { if (!stock) fill(); const w = wish.shift(); if (!w) return false; job = bake(...w); } } if (job.next().done) job = null; } while (performance.now() < end); return true; }

  /* The worker: one piece of work after the other, with a breath between them in which it hears what is wanted first. */
  if (far) {
    far.onmessage = e => { const w = e.data; if (baked.get(w[0])) return; const i = wish.findIndex(q => q[0] === w[0]); if (i >= 0) wish.splice(i, 1); baked.set(w[0], null); wish.unshift(w); if (sleeps) turn(); };
    let sleeps = false; const turn = () => { sleeps = false; if (work(12)) setTimeout(turn, 0); else sleeps = true; }; turn(); return null;
  }
  /** Asks the worker for everything. What it gives is only copied into sound buffers here. */
  function hire() {
    hand = false; try {
      const u = URL.createObjectURL(new Blob(['"use strict";(' + Sound_ + ')(self)'], { type: 'text/javascript' })), h = new Worker(u); hand = h; handT = 0; tickT = performance.now() / 1000;
      h.onmessage = e => { if (hand !== h) return; const d = e.data; handT = 0; if (d.key) baked.set(d.key, { buf: buffer([d.q], SR), len: d.q.length / SR }); else { const D = DEF[d.name], o = D[3] || {}; bank[d.name] = { buf: buffer(d.out, d.r), base: D[1], data: null, loop: !!o.loop, len: d.out[0].length / d.r }; } };
      h.onerror = () => { if (hand === h) fire(); }; setTimeout(() => URL.revokeObjectURL(u), 9000);
    } catch (e) { fire(); }
  }
  /** Without the worker: everything that has no drawing here is drawn again, in slices. */
  function fire() { if (hand) { try { hand.terminate(); } catch (e) {} } hand = false; for (const k in bank) if (!bank[k].data && !bank[k].loop) delete bank[k]; for (const [k, v] of [...baked]) if (!v) baked.delete(k); wish.length = 0; job = null; stock = false; }
  const some = () => ORDER.some(n => !bank[n]);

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
  function trim(t) { let n = 0; for (const v of live) if (v.t <= t && v.end > t && !v.gone) n++; for (let r = 0; r < 3 && n > CAP; r++) for (const v of live) if (n > CAP && v.rank === r && v.t <= t && v.end > t && !v.gone && !v.stay) { v.gone = true; quiet(v, t, 0.012); n--; } }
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
  let st = { scene: 'menu', heat: 0, mult: 1, uni: null, breath: false, danger: 0 }, scene = '', mood = 'play', lv = 0, playT = 0, begun = false, again = false, kingOn = false, kingOver = false, boss = -1, anew = false, swift = false, uni = null, next = 0, i = 0, pos = 0, bars = 0, e = 0, dg = 0, thin = false, back = false, fresh = true, pad = null, chords = [], cur = CH.G, slot = '', sec = 'A', vary = null, lastT = 0, padUni = null, L = {}, snaps = [], cutT = -9, hd = 0, dbl = false, closeAt = 0, closed = false, held = null;
  /* LIKE: a boost that plays the music of another. Boomerang swings from side to side, Mirror answers every note. */
  const LIKE = { boomer: 'swing', stomp: 'bombs', gun: 'bolt', train: 'swing', rewind: 'decoy' }, UNI = { rush: 1, boomer: 1, stomp: 1, gun: 1, big: 1, train: 1, rewind: 1, bolt: 1, decoy: 1, swing: 1, bombs: 1, hole: 1, wind: 1, crowd: 1, beam: 1 }, lull = () => scene === 'menu' || scene === 'over', half = lull;
  /* Where in a run: warm (before the first level, nearly only pads), rest (after a level, a slow song) or play. */
  const moodNow = () => { const l = st.level, w = st.warm !== undefined ? st.warm : l === 0 || l === 1 && !begun && (playT < 8 || st.rest); return w ? 'warm' : st.rest ? 'rest' : 'play'; };
  const HEAT = [0.9, 2.7, 4, 5.2, 6.4, 7.5, 8.4, 9.2, 10]; // what each level adds: drums and plucks. Clap and shaker. Runs. A second melody. A busier beat. Bells. Then echoes, and the melody doubled
  const M = (name, bus, t, midi, vol, o) => note(name, bus, t, midi, vol, Object.assign({ music: 1 }, o)); // a note of the music, so it can be taken back

  /** How loud each player is, and where the faders are. The level goes into each note as it is written. */
  function faders() {
    const u = lull() || mood !== 'play' ? null : uni, p = scene === 'pause'; L = { kick: 0.3, clap: 0.26 * sm(e, 1.4, 3), hat: 0.09 + 0.09 * sm(e, 0.5, 3), bass: 0.25, pad: 0.13 + 0.07 * sm(e, 0.5, 7), pluck: 0.27, arp: 0.2 * sm(e, 2.2, 5), mel: 0.25 * sm(e, 3.6, 5.6), bell: 0.09 * sm(e, 6, 8.5), fill: 0.7 };
    if (lv) L.kick *= 0.62 + 0.38 * sm(e, 1, 3), L.bass *= 0.8 + 0.2 * sm(e, 1, 3); // the first level is light
    let f = 5200 + 600 * e, send = 0.24, echo = 0.05, vol = 0.8 - 0.012 * e;
    if (scene === 'menu') Object.assign(L, { bass: 0.22, pad: 0.17, pluck: 0.3, bell: 0.12 }), f = 4400, send = 0.42, echo = 0.12, vol = 0.62;
    else if (scene === 'over') Object.assign(L, { bass: 0.25, pad: 0.18, pluck: 0.3, bell: 0 }), f = 2300, send = 0.45, echo = 0.11, vol = 0.6;
    else {
      if (mood === 'rest') L.pad = 0.21, L.pluck = 0.13, L.mel = 0.34, L.bell = 0.13, L.bass = 0, f = 6500, send = 0.5, echo = 0.15, vol = 0.66;
      else if (mood === 'warm') L.pad = 0.2, L.pluck = 0.15, L.bass = L.mel = L.bell = 0, f = 1900 + 380 * Math.min(8, playT), send = 0.42, echo = 0.1, vol = 0.76;
      else if (thin) L.pad *= 1.5, L.pluck *= 1.1, L.bass *= 0.85, send = 0.4, echo = 0.11, f += 2000, vol *= 0.86;
      if (u === 'rush') f = 13000, L.pad *= 0.7, L.arp = 0.2, L.bell = 0.11, L.hat = 0.2, L.clap = 0.26, L.bass *= 1.05;
      if (u === 'jump') f = 9000, L.pad *= 0.75, L.kick = 0.2, L.clap = 0, L.hat = 0.1, L.bass = 0.22, L.pluck = 0, L.arp = 0.34, L.mel = 0, L.bell = 0.1, send = 0.26, echo = 0.13;
      if (u === 'big') f = 3600, L.kick = 0.34, L.bass = 0.2, L.pad *= 1.1, L.clap = 0.3, L.arp *= 0.5, L.hat *= 0.7;
      if (u === 'scare') f = 7000, L.pad *= 0.6, L.arp = 0.5, L.pluck = 0, L.mel = 0, L.bass *= 1.3, L.clap = 0, send = 0.16;
      if (u === 'bolt') f = 5200, L.pad *= 1.5, L.arp = 0.15, L.bass *= 0.95, L.mel = 0, L.hat = 0.15, L.clap = 0.26, send = 0.3;
      if (u === 'decoy') L.arp = 0.2, L.pluck *= 0.8, echo = 0.16, f = 8000;
      if (u === 'swing') L.arp = 0.34, L.pluck *= 0.4, L.bass *= 1.2, L.kick *= 1.1, L.mel = 0, f = 6200, echo = 0.1;
      if (u === 'bombs') L.pad *= 0.8, L.arp = 0.3, L.pluck = 0, L.mel = 0, L.clap *= 0.6, f = 4600, send = 0.14;
      if (u === 'hole') f = 2300, L.pad *= 1.5, L.pluck = 0.3, L.arp = 0, L.mel = 0, L.hat *= 0.4, L.clap *= 0.5, send = 0.45, echo = 0.2;
      if (u === 'wind') f = 13000, L.pad *= 1.5, L.kick *= 0.75, L.bass *= 0.8, L.arp = 0, L.hat = 0.2, L.clap *= 0.4, L.fill = 0.5, send = 0.42, echo = 0.13;
      if (u === 'crowd') L.arp = 0.3, L.pluck *= 0.6, L.pad *= 0.75, L.mel = 0, L.clap = 0.24, f = 7000, send = 0.14;
      if (u === 'beam') f = 14000, L.kick *= 0.9, L.pad *= 1.8, L.pluck = 0, L.arp = 0, L.mel = 0, L.clap *= 0.5, L.bell = 0.24, L.hat = 0.1, send = 0.4, echo = 0.12;
      if (!u && st.place && st.place !== 'field') { const q = st.place; if (q === 'sea') f *= 0.6, echo += 0.05, send += 0.1, L.hat *= 0.6; else if (q === 'storm') L.kick *= 1.1, L.hat *= 1.4, L.bell = 0, send += 0.08; else if (q === 'lava') f *= 0.7, L.bass *= 1.3, L.bell = 0, L.pad *= 0.8; else if (q === 'frost') f *= 1.35, L.bell = Math.max(L.bell, 0.16), L.bass *= 0.85, L.hat *= 0.6, echo += 0.07, send += 0.1; else if (q === 'wild') L.arp = Math.max(L.arp, 0.18), L.pluck *= 1.2, L.kick *= 1.1, L.bell = 0, f *= 0.85; else if (q === 'dune') f *= 0.8, L.bass *= 1.15, L.hat *= 1.3, L.bell = 0, echo += 0.05; else f *= 1.5, L.pad *= 1.3, L.bell = Math.max(L.bell, 0.12), echo += 0.08, send += 0.12; } // every place has its own air
      if (boss >= 0 && mood === 'play' && !thin) L.kick *= 0.8, L.bass *= 0.5, L.pluck *= 0.6, L.mel = 0, L.bell = 0, L.pad *= 1.1, f = Math.max(3000, f * 0.7);
      if (dbl) f = Math.max(f, 6000) * 1.6, L.pad *= 1.3, L.pluck *= 0.6, L.arp = Math.max(L.arp, 0.2), L.mel *= 0.5, vol *= 1.06; else f *= 1 + 0.45 * hd; // the streak opens the light little by little, the double opens it wide
      if (p) f = 480, vol *= 0.6; }
    const d = scene === 'play' ? dg : 0, q = scene === 'over' ? 0.06 : u !== padUni ? 0.1 : 0.2; padUni = u; if (!u) f *= 1 - 0.22 * d; // they are close: the light goes down a little
    to(B.lp.frequency, f, q); to(B.hat.gain, p ? 0 : 1, 0.06); to(B.tense.gain, d, 0.12); const m = S.music ? vol : 0, s = S.sound ? 1 : 0; to(B.vol.gain, m, 0.09); to(B.send.gain, send * m, 0.3); to(B.echo.gain, echo * m, 0.2);
    to(B.fxV.gain, 0.55 * s, 0.04); to(B.dry.gain, 0.5 * s, 0.04); if (held) { const run = scene === 'play', q = ac.currentTime - closeAt; to(held.g.gain, s * (run ? (0.03 + 0.09 * (1 - Math.exp(-q / 9))) * (mood === 'play' ? 1 : 0.55) : 0), run ? 0.5 : 0.1); } if (maw) to(maw.g.gain, s * (scene === 'play' ? 0.3 : 0.03), scene === 'play' ? 0.8 : 0.15); }

  function chordAt(t) { while (chords.length > 1 && chords[1].t <= t) chords.shift(); return chords.length ? chords[0].c : cur; }
  function bar(t) {
    const k = Math.floor(pos), cyc = Math.floor(k / 32), in8 = k % 8; sec = scene === 'over' ? 'over' : mood !== 'play' ? mood : boss >= 0 ? 'king' : scene === 'menu' ? 'ACAC'[(k >> 3) % 4] : FORM[cyc % 4][(k >> 3) % 4];
    const name = SEC[sec][(k >> 3) & 1][in8], id = k + sec; cur = CH[name];
    if (id !== slot || fresh || !pad || pad.end < t) { // a new chord: the old one goes under it
      const soft = lull() || mood !== 'play'; if (pad) quiet(pad, t, soft && !swift ? 0.4 : 0.12); swift = false; pad = M('pad' + name, B.pump, t, 0, L.pad * 1.7, { atk: soft ? 0.34 : 0.11, dur: (half() ? 2 : 1) * 16 * STEP + 0.4, rel: 0.12 }); if (pad) pad.rank = 3;
      chords.push({ t, c: cur }); if (chords.length > 6) chords.shift(); slot = id; fresh = !pad; }
    if (!vary || in8 % 4 === 0 || !(sec in vary)) vary = { [sec]: 1, bass: any(BASS), pluck: any(PLUCK), arp: any(ARP), oct: chance(0.25), tune: any(TUNE[sec] || TUNE.A), rest: chance(0.3), ghost: any([14, 15, 7, 11]) };
    pos += half() ? 0.5 : 1; bars++; }

  /** Writes one sixteenth. */
  function step(t0) {
    if (i === 0) bar(t0);
    const u = lull() || mood !== 'play' ? null : uni, t = t0 + (i % 2 ? STEP * 0.09 : 0), v = 0.86 + rnd() * 0.14, k = Math.floor(pos - (half() ? 0.5 : 1)), c = cur, low = c[0] < 33 ? c[0] + 12 : c[0], drums = !lull() && !thin && !dbl;
    if (lull()) { // sparse: a bass note, a slow falling or rising figure, much air
      if (i === 0 && bars % 2) M('bass', B.lp, t, low, L.bass * 0.7, { dur: 1.1, rel: 0.2 });
      const m = scene === 'menu', at = m ? (bars % 2 ? { 4: 1, 10: 3 } : { 0: 4, 6: 2, 12: 5 }) : (bars % 2 ? { 0: 5, 6: 4, 12: 2 } : { 4: 3 }); if (i in at && (chance(0.8) || i === 0)) M('keys', B.lp, t + rnd() * 0.012, ladder(c, at[i] + (chance(0.25) ? 1 : 0), m ? 62 : 60), L.pluck * (0.42 + 0.16 * rnd()));
      if (m && i === 8 && chance(0.35)) M('bell', B.lp, t, ladder(c, 5 + Math.floor(rnd() * 3), 72), L.bell * 0.4); return; }

    if (dbl && !lull()) groove(t, c, low, v, u); if (closeAt && scene === 'play') { const q = 1 - Math.exp(-(t - closeAt) / 9); if (i % (q > 0.45 ? 2 : 4) === 0) M('mal', i & 2 ? B.aR : B.aL, t, near(69 + Math.round(q * 9) + (i % 8 === 4 ? 2 : 0), c[2]), (0.1 + 0.08 * q) * (i % 4 ? 0.7 : 1), { low: 1 }); } // near your best: one note knocks, higher and faster
    if (mood !== 'play') { // air. In the rest a slow song, one hand low under it. Before the first level only a few drops
      if (mood === 'warm') { if (i === (k & 1 ? 4 : 8)) M('keys', B.lp, t, ladder(c, k & 1 ? 1 : 3, 62), L.pluck * 0.5 * v); return; }
      if (i === 0 && k % 4 || i === 8) M('keys', B.lp, t, ladder(c, i ? 2 : 0, 50), L.pluck * 0.6 * v);
      for (const [b, s, m] of SONG) if (b === k % 8 && s === i) { M('keys', B.lp, t, m, L.mel * 0.6 * v); M('bell', B.lp, t, m > 79 ? m : m + 12, L.bell * 0.42 * v, { low: 1 }); } return; }

    if (drums) {
      const big = u === 'big', sly = u === 'scare';
      if (big ? i === 0 || i === 8 || i === 6 && k % 2 : sly || u === 'jump' || u === 'hole' || u === 'wind' || lv && e < 1.6 && boss < 0 ? i === 0 || i === 8 : i % 4 === 0) { M(big ? 'thud' : 'kick', B.lp, t, 0, L.kick * (i === 0 ? 0.95 : 0.85) * (big && i === 6 ? 0.6 : 1)); dip(t, big ? 0.55 : 0.72); }
      else if (e > 5 && i === vary.ghost && !u && k % 2) M('kick', B.lp, t, 0, L.kick * 0.35, { low: 1 });
      if ((big ? i === 8 : i === 4 || i === 12) && L.clap > 0.01) M('clap', B.lp, t, 0, L.clap * 0.8 * v, { rate: big ? 0.75 : 1 });
      if (i % 4 === 2) M(e > 6 && !u && i === 10 ? 'open' : 'hat', B.hats, t, 0, L.hat * 0.8 * v, { low: 1, rate: 0.97 + rnd() * 0.06 });
      else if ((e > 2.8 || u === 'rush' || u === 'wind') && !big && u !== 'jump' && u !== 'hole' && u !== 'beam' && (u !== 'bolt' || i % 2)) M('shake', B.hats, t, 0, L.hat * (i % 2 ? 0.4 : 0.6) * v, { low: 1 });
      if (k % 8 === 7 && i >= 13 && e > 2) M('tom', B.lp, t, 57 - (i - 13) * 3, L.fill * (0.16 + (i - 13) * 0.035), { low: 1 });
    } else if (thin && !st.breath && !dbl && i >= 8) { back = true; if (i % 2 === 0 || i > 12) M('tom', B.lp, t, 45 + (i - 8) * 1.5, L.fill * (0.11 + (i - 8) * 0.02)); if (i > 13) M('clap', B.lp, t, 0, L.fill * (0.08 + (i - 14) * 0.04)); }

    // they are close: a heart under the music, slow at first, then on every beat, and the bass begins to run. Its fader follows the danger at once
    if (scene === 'play' && dg > 0.08 && !thin) { const q = dg > 0.62 ? 4 : 8; if (i % q === 0 || i % q === 2) M('heart', B.tense, t, 0, i % q ? 0.3 : 0.44); if (!u && dg > 0.35 && i % 4 === 2) M('bass', B.tense, t, low, 0.17, { dur: 0.09, rel: 0.02, low: 1 }); }

    // the hot streak: one layer after another, always in the same order, so the body learns it. A shuffle, a drum between the beats, the bass runs, a figure that climbs through the bar, a roll into the next one
    if (hd > 0.08 && !dbl && !thin && scene === 'play') { const h = hd; if (i % 2) M('shake', B.hats, t, 0, 0.24 * sm(h, 0.02, 0.4) * (i % 4 === 3 ? 1 : 0.7), { low: 1, rate: 1.12 });
      if (h > 0.22 && [3, 6, 11, 14].includes(i)) M('tom', B.lp, t, i > 8 ? 47 : 45, 0.27 * sm(h, 0.18, 0.6), { low: 1 }); if (h > 0.5 && i % 4 === 2 && boss < 0) M('bass', B.lp, t, low + 12, 0.2 * sm(h, 0.45, 0.75), { dur: 0.1, rel: 0.02, low: 1 });
      if (h > 0.7 && i % 2 === 0) M('mal', i & 2 ? B.aR : B.aL, t, ladder(c, (i >> 1) + (k & 1), 62), 0.26 * sm(h, 0.64, 0.95) * (0.6 + i / 40), { low: 1 }); if (h > 0.85 && i > 11) M('clap', B.lp, t, 0, 0.05 + (i - 12) * 0.03, { low: 1, rate: 1.2 }); }

    // the king is here: heavy steps, a low engine, and the more he is hurt the faster it runs
    const reign = boss >= 0 && !thin; if (reign) {
      if (i === 0 || i === 8) M('thud', B.lp, t, 0, i ? 0.2 : 0.26); const g = boss > 0.55 ? [0, 2, 3, 6, 8, 10, 11, 14] : boss > 0.15 ? [0, 3, 6, 8, 11, 14] : [0, 3, 8, 11];
      if (g.includes(i)) M('fat', B.lp, t, low + (i === 14 ? 7 : 0), 0.17 * (i % 8 ? 0.8 : 1), { dur: 0.13, rel: 0.03 });
      if (boss > 0.3 && (i % 8 === 6 || i % 8 === 7)) M('tom', B.lp, t, 45 + (i % 8 - 6) * 2, 0.09 + 0.05 * boss, { low: 1 });
      if (boss > 0.7 && i % 2 === 0) M('mal', i & 2 ? B.aR : B.aL, t, ladder(c, i & 2 ? 1 : 0, 62), 0.1, { low: 1 }); }

    // bass
    const long = thin, B0 = u === 'jump' ? [0, 6, 8, 14] : u === 'big' ? [0, 6, 8, 14] : u === 'rush' ? [0, 2, 6, 8, 10, 14] : u === 'bolt' ? [0, 2, 4, 6, 8, 10, 12, 14] : u === 'scare' ? [0, 4, 8, 12] : u === 'bombs' ? [0, 4, 6, 12] : u === 'hole' ? [0] : u === 'crowd' ? [0, 4, 8, 12] : vary.bass, at = B0.indexOf(i);
    if (!reign && !(dbl && !u) && (long ? i === 0 && (!half() || bars % 2) : at >= 0)) { const m = u === 'big' ? (i === 14 ? low + 7 : low) : u === 'rush' ? low + (i % 4 ? 12 : 0) : u === 'scare' ? near(low + [0, 4, 7, 9][at], c[2].concat(low % 12)) : u === 'bolt' ? low + (i === 14 ? 7 : 0) : !u && !long && i && at === 3 ? low + 12 : i === 10 && vary.oct ? low + 7 : low;
      M(u === 'big' ? 'fat' : 'bass', B.lp, t, m, L.bass * (i === 0 ? 0.95 : 0.74) * v, { dur: long || u === 'hole' ? 1.0 : u === 'big' ? 0.3 : u === 'bolt' || u === 'scare' || u === 'bombs' || u === 'crowd' || u === 'jump' ? 0.09 : i === 0 ? 0.28 : 0.18, rel: long ? 0.2 : 0.04 }); if (u === 'bolt') dip(t, 0.35); }

    // plucks: the hook that is always there
    if (L.pluck > 0) { const P2 = thin ? [0, 6, 12] : vary.pluck; if (P2.includes(i)) M('keys', B.lp, t, ladder(c, P2.indexOf(i) + (k % 4 === 3 ? 2 : 1) + (vary.oct && i > 8 ? 2 : 0), 60), L.pluck * 0.5 * v); if (lv > 6 && !thin && !u && i % 4 === 1 && P2.includes(i - 1)) M('mal', B.aR, t, ladder(c, P2.indexOf(i - 1) + 5, 60), L.pluck * 0.22 * v, { low: 1 }); }

    // the six newer boosts. swing: a low note swings from side to side. bombs: a clock. hole: a figure that turns round and round and sinks, and at the end of the bar something swallows. wind: long gusts. crowd: many small feet. beam: a chord of light that climbs
    if (u === 'swing') { if (i % 4 === 0) { const q = i / 4; M('mal', q & 1 ? B.aR : B.aL, t, ladder(c, [0, 3, 1, 4][q], 50), L.arp * 0.7 * v, { low: 1 }); if (q & 1) M('whoosh', q > 1 ? B.aR : B.aL, t, 0, 0.05, { rate: 1.5, low: 1 }); } }
    else if (u === 'bombs') { if (i % 4 === 2 || i % 4 === 0) M('knock', i & 2 ? B.aR : B.aL, t, ladder(c, i & 2 ? 3 : 1, 67), L.arp * (i & 2 ? 0.34 : 0.5) * v, { low: 1 }); if (i === 14 && k & 1) M('tom', B.lp, t, 47, 0.12, { low: 1 }); }
    else if (u === 'hole') { const q = [0, 2, 5, 7, 10, 12].indexOf(i); if (q >= 0) M('keys', q & 1 ? B.aR : B.aL, t, ladder(c, 6 - q - (k & 1), 57), L.pluck * (0.62 - q * 0.05) * v, { low: q > 0 }); if (i === 14) M('gulp', B.lp, t, 0, 0.07, { rate: k & 1 ? 0.7 : 0.85, low: 1 }); if (i === 0 && !(k & 1)) M('whoosh', B.aL, t, 0, 0.07, { rate: 0.45, low: 1 }); }
    else if (u === 'wind') { if (i === 0) M('whoosh', k & 1 ? B.aR : B.aL, t, 0, 0.11, { rate: 0.6, low: 1 }); }
    else if (u === 'crowd') { if (i % 2 === 0) M('knock', i & 2 ? B.aR : B.aL, t, ladder(c, [0, 2, 1, 2, 0, 3, 1, 4][i >> 1], 69), L.arp * (i % 4 ? 0.26 : 0.42) * v, { low: 1 }); if (i === 7 || i === 15) M('ha', i > 8 ? B.aL : B.aR, t, ladder(c, 2 + (k & 1), 69), 0.07, { low: 1 }); }
    else if (u === 'beam') { if (i % 2 === 0) M('bell', i & 2 ? B.aR : B.aL, t, ladder(c, i >> 1, 62), L.bell * (0.26 + 0.03 * (i >> 1)) * v, { low: i > 0 }); }

    // arpeggio. scare: on tiptoe, two quick steps, a stop, and one step from a half tone below. decoy: every note is answered from the other side
    if (u === 'scare') { const q = [2, 3, 6, 10, 11, 13].indexOf(i); if (q >= 0) M('mal', i & 4 ? B.aR : B.aL, t, ladder(c, [1, 2, 4, 3, 1, 0][q] + (k & 1), 62) - (i === 13 ? 1 : 0), L.arp * 0.6 * v, { low: 1 }); }
    else if (u === 'rush' || u === 'decoy' && i % 2 === 0 || u === 'bolt' && i % 4 !== 0 || !u && !thin && L.arp > 0.004 && (e > 4.4 || i % 2 === 0)) { const n = vary.arp[(u === 'decoy' || e < 4.4 && !u ? i >> 1 : i) % 8], m = u === 'bolt' ? ladder(c, n % 3, 55) : ladder(c, n + (u === 'rush' ? 2 : 0), u === 'rush' ? 72 : 67), a = L.arp * (i % 4 === 0 ? 0.5 : i % 2 ? 0.3 : 0.4) * v; M('mal', i & 2 ? B.aR : B.aL, t, m, a, { low: 1 }); if (u === 'decoy') M('mal', i & 2 ? B.aL : B.aR, t + STEP, m + 12, a * 0.6, { low: 1 }); }

    // bells
    if (u === 'jump') { const q = [0, 3, 6, 8, 11, 14].indexOf(i); if (q >= 0) M('blub', q & 1 ? B.aR : B.aL, t, ladder(c, [[0, 2, 4, 1, 3, 5], [4, 3, 1, 5, 2, 0]][k & 1][q], 67), L.arp * (q ? 0.7 : 0.95) * v, { low: q > 0 }); if (i === 15) M('blub', B.aR, t, ladder(c, 6 + (k & 1), 67), L.arp * 0.42, { low: 1 }); if (i === 4 || i === 12) M('snip', B.hats, t, 0, 0.17 * v, { low: 1 }); if (i === 0 && k % 2 === 0) M('bell', B.lp, t, ladder(c, 4, 72), L.bell, { low: 1 }); } // it hops from side to side
    else if (u === 'rush') { if (i === 6 || i === 12 && k % 2) M('bell', B.lp, t, ladder(c, [4, 5, 7, 6][(i + k) % 4], 74), L.bell * 0.4 * v, { low: 1 }); }
    else if (e > 6 && !thin && !u && (i === 0 && k % 4 === 0 || i === 10 && k % 4 === 2)) M('bell', B.lp, t, ladder(c, 6, 74), L.bell * 0.4, { low: 1 });

    // counter melody, two bars of phrase, sometimes silent
    if (L.mel > 0.004 && !vary.rest && u !== 'big' && !(thin && k % 2)) for (const [s, m, d] of vary.tune) if (s === i + 16 * (k % 2)) M('keys', B.lp, t, d >= 6 ? near(m, c[2]) : near(m, [...c[2], 2, 4, 9]), L.mel * 0.5 * v), lv > 7 && !u && M('bell', B.lp, t, near(m, c[2]) + 12, L.mel * 0.13 * v, { low: 1 });
  }
  /** Everything counts double: the whole band plays. In the last second it thins out by itself. */
  function groove(t, c, low, v, u) {
    const end = st.dbl < 0.15; if (i % 4 === 0) { M('kick', B.lp, t, 0, i ? 0.3 : 0.34); dip(t, 0.7); } if (!end && (i === 4 || i === 12)) M('clap', B.lp, t, 0, 0.3 * v);
    if (i % 4 === 2) M('open', B.hats, t, 0, 0.2 * v, { dur: 0.1, rel: 0.02 }); else if (!end && i % 2) M('shake', B.hats, t, 0, 0.11 * v, { low: 1 });
    if (!u && boss < 0 && i % 2 === 0) M('bass', B.lp, t, low + (i % 4 ? 12 : 0), (i % 4 ? 0.21 : 0.23) * v, { dur: 0.13, rel: 0.03 });
    const q = [0, 3, 6, 10, 13].indexOf(i); if (!u && !end && q >= 0) { M('keys', B.aL, t, ladder(c, 2 + (q & 1), 62), 0.22 * v, { low: 1 }); M('keys', B.aR, t, ladder(c, 4 + (q & 1), 62), 0.22 * v, { low: 1 }); } }
  function dip(t, d) { const g = B.pump.gain; g.setTargetAtTime(d, t, 0.012); g.setTargetAtTime(1, t + 0.07, 0.11); }

  /* Something changed: take back every note that is not heard yet, and stand again where the music was then. */
  function rewind(now) {
    const a = snaps.findIndex(s => s.next >= now + 0.025); if (a < 0) return; const s = snaps[a], t = s.next - 0.004; let j = 0;
    for (const v of live) if (v.music && v.t >= t) { try { v.s.stop(0); } catch (e) {} drop(v); } else live[j++] = v; live.length = j;
    B.pump.gain.cancelScheduledValues(t); B.pump.gain.setTargetAtTime(1, t, 0.05); while (chords.length && chords[chords.length - 1].t >= t) chords.pop();
    ({ next, i, pos, bars, slot, fresh, vary, cur, pad, thin, back, sec } = s); snaps.length = 0; }

  function changes() {
    const sc = st.scene || 'menu', un = UNI[st.uni] ? LIKE[st.uni] || st.uni : null; const md = sc === 'pause' ? mood : sc === 'play' ? moodNow() : 'play', turn = md !== mood, two = (sc === 'play' || sc === 'pause') && +st.dbl > 0, flip = two !== dbl; dbl = two; if (lull()) closeOff(0.2); lv = sc === 'menu' || sc === 'over' ? 0 : Math.max(0, st.level | 0); if (sc !== scene || un !== uni || flip || turn || anew || sc === 'play' && st.breath && !thin) rewind(ac.currentTime);
    if (sc !== scene || anew) { const was = anew ? '' : scene; anew = false; scene = sc; if (!(was === 'pause' && sc === 'play' || was === 'play' && sc === 'pause')) { i = 0; pos = sc === 'menu' && was === 'over' ? 8 : sc === 'play' && lv > 1 ? 8 * (lv - 1) : 0; bars = 0; fresh = true; vary = null; thin = false; mawOff(0.25); if (sc === 'play') { e = 0; dg = 0; } } }
    uni = un;
    if (turn) { mood = md; if (scene === 'play') { fresh = true; back = false; thin = true; if (md === 'play') { pos = 8 * Math.max(0, lv - 1); if (vary) i = 12 + i % 4; else { i = 0; thin = false; } } else { i = 0; vary = null; pos = lv & 1 ? 0 : 4; swift = true; } } } // the rest begins its own bar at once. A level begins within one beat, each with another part of the piece
    if (scene === 'play') { if (st.breath || mood !== 'play') thin = true; else if (thin && i === 0) { thin = false; if (back) M('open', B.hats, next, 0, 0.13, { rate: 0.7 }); back = false; } } }

  // ---------- effects ----------
  let fxT = {}, popAt = 0, coinAt = 0, crashAt = -9, side = 0, n0 = 0, maw = null, hitN = 0, hitAt = -9, shotN = 0, shotAt = -9, biteAt = -9, bites = 0, bonkN = 0, bonkAt = -9, bubAt = 0, gulpAt = -9, pokeN = 0;
  const up12 = k => Math.pow(2, k / 12);
  const FIVE = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88]; // five notes that never clash
  // for ready: instrument, loudness, then its speed, or for one with a note the lowest note and the step above it
  const TOUCH = { dot: ['flick', 0.14, 0.9], fire: ['flick', 0.2, 0.7], water: ['gulp', 0.16, 1.5], ice: ['ice', 0.12, 1.3], stone: ['tom', 0.2, 0.9], slime: ['goo', 0.1, 1.7], wood: ['knock', 0.2, 62, 2], gilt: ['bell', 0.1, 72, 3], happy: ['ha', 0.17, 67, 1], iron: ['clang', 0.15, 57, 2], angry: ['growl', 0.12, 1.7], steam: ['hiss', 0.12, 1.8], sad: ['sob', 0.12, 62, 3], scared: ['shiver', 0.14, 67, 2], mercury: ['drip', 0.17, 62, 3], diamond: ['glass', 0.15, 67, 2] };
  function duck(d, stay, rel = 0.3, tau = 0.02) { const t = ac.currentTime; if (t < cutT + 0.5 && d > 0.1) return; const g = B.duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(d, t, tau); g.setTargetAtTime(1, t + stay, rel); }
  function mawOff(rel) { if (maw) { maw.stay = false; last.delete(maw.g.gain); quiet(maw, ac.currentTime, rel); maw = null; } }
  function closeOff(rel) { closeAt = 0; if (held) { held.stay = false; last.delete(held.g.gain); quiet(held, ac.currentTime, rel); held = null; } }
  const num = (a, k = 'n') => { const x = a && typeof a === 'object' ? a[k] : a; return +x || 0; }; // {n: 3} or only 3
  /* Ten pops are a small tune that climbs. From the eleventh on it dances round the top, so it never ends in a squeak. */
  const POPS = [0, 2, 1, 3, 4, 3, 5, 6, 5, 8], ROUND = [6, 5, 7, 4, 6, 7, 5, 8, 7, 8], popNote = n => n < 10 ? POPS[n] : ROUND[(n - 10) % 10];
  // three proud notes for every number, all of them at home on the chord of the rest. After twelve they come again
  const PROUD = [[66, 69, 74], [69, 66, 74], [62, 69, 78], [69, 74, 81], [71, 74, 78], [78, 76, 81], [69, 78, 74], [74, 76, 78], [78, 74, 81], [62, 74, 81], [76, 78, 81], [74, 81, 86]];
  // poke: instrument, loudness, lowest note (or speed), when
  const VOICE = { dot: [['blub', 0.22, 69, 0]], fire: [['flick', 0.37, 0.8, 0], ['hiss', 0.15, 2.6, 0.02]], water: [['slurp', 0.14, 1.7, 0], ['blub', 0.28, 62, 0.07]], ice: [['ice', 0.26, 1.5, 0]], stone: [['tom', 0.38, 0.9, 0], ['crunch', 0.34, 0.6, 0.03]], slime: [['goo', 0.16, 1.6, 0]], wood: [['knock', 0.32, 62, 0], ['knock', 0.24, 67, 0.07]], gilt: [['bell', 0.19, 76, 0], ['bell', 0.14, 81, 0.06]],
    happy: [['ha', 0.22, 69, 0], ['ha', 0.16, 74, 0.08]], iron: [['clang', 0.28, 62, 0]], angry: [['growl', 0.16, 2.1, 0]], steam: [['whoosh', 0.23, 2.8, 0], ['peep', 0.16, 1.9, 0.08]], sad: [['sob', 0.14, 64, 0]], scared: [['peep', 0.18, 1.7, 0], ['shiver', 0.16, 72, 0.06]], mercury: [['drip', 0.19, 69, 0], ['drip', 0.13, 74, 0.05]], diamond: [['glass', 0.22, 79, 0], ['tick', 0.08, 91, 0]] };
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
    // ----- they shoot, they close, they rise (moves.js) -----
    /* A long breath in: now you know that it will shoot. */
    breathe(a, t) { const b = spot(a); note('swell', b, t, 0, 0.2, { rate: 2.1 }); note('sigh', b, t + 0.05, 0, 0.12, { rate: 1.5 }); },
    spit(a, t) { const b = spot(a); note('plop', b, t, 0, 0.34, { rate: 1.05 + 0.2 * rnd() }); note('tom', b, t, 0, 0.09, { rate: 1.5 }); },
    ball(a, t) { const b = spot(a); note('burp', b, t, 0, 0.4, { rate: 0.62 }); note('slam', B.far, t + 0.02, 0, 0.16, { rate: 0.8 }); note('gush', b, t + 0.05, 0, 0.3, { rate: 0.8 }); },
    shut(a, t) { const b = spot(a); note('thud', b, t, 0, 0.22, { rate: 1.15 }); },
    river(a, t) { note('whoosh', B.fxL, t, 0, 0.2, { rate: 0.55 }); note('whoosh', B.fxR, t + 0.25, 0, 0.2, { rate: 0.62 }); note('growl', B.far, t + 0.1, 0, 0.16, { rate: 0.6 }); },
    handShut(a, t) { const b = spot(a); note('thud', b, t, 0, 0.4, { rate: 0.85 }); note('slam', B.fx, t + 0.01, 0, 0.3, { rate: 1.2 }); note('splat', b, t + 0.03, 0, 0.26, { rate: 0.8 }); },
    /* The giant: a yawn as deep as the sea. */
    giant(a, t) { duck(0.35, 1.2, 0.6); note('growl', B.far, t, 0, 0.36, { rate: 0.42 }); note('swell', B.far, t + 0.15, 0, 0.26, { rate: 0.7 }); note('boom', B.far, t + 0.05, 0, 0.26, { rate: 0.6 }); note('sigh', B.fx, t + 0.9, 0, 0.3, { rate: 0.45 }); },
    gulped(a, t) { duck(0.4, 0.8, 0.6); note('gulp', B.fx, t, 0, 0.5, { rate: 0.6 }); note('thud', B.far, t + 0.12, 0, 0.3, { rate: 0.6 }); note('bubble', B.fxL, t + 0.4, 0, 0.2); note('bubble', B.fxR, t + 0.62, 0, 0.16, { rate: 1.2 }); },
    burp(a, t, L) { note('burp', B.fx, t, 0, 0.62, { rate: 0.5 }); note('splat', B.far, t + 0.2, 0, 0.3, { rate: 0.8 }); [0, 2, 4, 7].forEach((n, j) => note('bell', B.place[j], t + 0.32 + j * 0.06, L(n, 67), 0.13, { low: 1 })); },
    // ----- you -----
    /* It just missed you. {n, d}: d from 0 (a wide miss) to 1 (a hair). The air past your ear gets closer and the heart jumps harder. Without d: something in the middle. */
    near(a, t, L) { const n = num(a), d = a && typeof a === 'object' && a.d !== undefined ? hold(+a.d || 0, 0, 1) : 0.4, b = side++ & 1 ? B.fxL : B.fxR; note('pass', b, t, 0, 0.13 + 0.25 * d, { rate: 0.92 + 0.3 * d + 0.06 * rnd() }); note('heart', B.fx, t + 0.05, 0, 0.1 + 0.24 * d, { low: d < 0.5 }); if (d > 0.75) note('heart', B.fx, t + 0.21, 0, 0.2 * d, { rate: 1.1, low: 1 }); note('mal', b, t + 0.03, L(5 + climb(n || side % 6) % 7), 0.07 + 0.06 * d, { low: 1 }); },
    // ----- bubbles and the hole -----
    /* A shadow is caught: a bubble closes round it. Many at once come one after another, very fast. */
    bubble(a, t, L) { if (bubAt > t + 0.2) return; t = bubAt = Math.max(t, bubAt + 0.035); const n = num(a) || 1 + side % 5; note('blub', B.place[side++ % 5], t, L((n - 1) % 5, 60), 0.2, { low: 1 }); note('blub', B.fx, t + 0.05, L((n - 1) % 5 + 2, 60), 0.1, { low: 1 }); },
    /* Boomerang. cast: it cuts the air, first near, then away to the side. grab: it lands in your hand, one note higher each time. */
    /* Shots: light and dry, a small run that never gets loud, for it comes ten times a second. */
    gun(a, t, L) { const n = num(a); note('knock', n & 1 ? B.fxR : B.fxL, t, L([0, 2, 4, 2, 5, 4, 2, 1][n % 8], 69), 0.075, { rate: 1.3, low: 1 }); note('tick', B.fx, t, 74, 0.05, { low: 1 }); },
    /* The ladder. hard: one in a shell comes. clack: your power only knocks on it. shell: it breaks in two. skinOn, skin: a skin closes round you, and it bursts for you. rung: the sign of a new character lights up. */
    hard(a, t) { note('knock', spot(a), t, 45, 0.2, { low: 1 }); note('knock', spot(a), t + 0.1, 50, 0.16, { low: 1 }); },
    clack(a, t) { const b = spot(a); note('knock', b, t, 52, 0.36, { rate: 1.5 }); note('tom', b, t, 0, 0.16, { rate: 1.9, low: 1 }); },
    shell(a, t, L) { const b = spot(a); note('crunch', b, t, 0, 0.3, { rate: 1.1 }); note('knock', b, t, 48, 0.4); note('knock', B.fx, t + 0.07, 57, 0.18, { low: 1 }); note('bell', b, t + 0.03, L(4, 69), 0.12, { low: 1 }); },
    skinOn(a, t, L) { note('blub', B.fx, t, L(0, 57), 0.24); note('blub', B.fx, t + 0.07, L(3, 57), 0.18, { low: 1 }); }, skin(a, t, L) { note('splat', B.fx, t, 0, 0.34, { rate: 1.2 }); note('blub', B.fx, t + 0.04, L(5, 60), 0.24); note('blub', B.far, t + 0.1, L(2, 60), 0.14, { low: 1 }); },
    rung(a, t, L) { const n = num(a); note('tick', B.fx, t, 76, 0.08); note('mal', B.fx, t, L(Math.min(9, n), 62), 0.2); if (a && a.last) { run('bell', B.fx, t + 0.02, [0, 2, 4, 7], 0.05, 0.16, q => L(q, 69)); note('boom', B.fx, t, 0, 0.14, { rate: 1.6, low: 1 }); } },
    ping(a, t, L) { note('clang', spot(a), t, L(4, 74), 0.05, { low: 1 }); },
    /* Stomp. hopUp: a soft spring, higher with each head. flat: the squash, one note of the song higher every time. big: the last landing. empty: only the ground. */
    hopUp(a, t, L) { const n = climb(Math.min(12, num(a))); note('dash', B.fx, t, 0, 0.12, { rate: 1.15 + n * 0.04 }); note('mal', B.fx, t + 0.02, L(n + 2, 62), 0.12, { low: 1 }); },
    flat(a, t, L) { const n = climb(Math.max(0, num(a) - 1)), b = spot(a && a.x); if (a && a.big) { duck(0.5, 0.14, 0.3); note('slam', B.fx, t, 0, 0.5, { rate: 0.95 }); note('thud', B.fx, t, 0, 0.5, { rate: 0.75 }); note('splat', B.fx, t + 0.02, 0, 0.3, { rate: 0.8 }); [0, 2, 4].forEach((q, j) => note('keys', B.place[1 + j], t + 0.05 + j * 0.05, L(n + q, 62), 0.2)); return; } if (a && a.empty) { note('thud', b, t, 0, 0.24, { rate: 1.25 }); return; } note('thud', b, t, 0, 0.32, { rate: 1.1 }); note('splat', b, t, 0, 0.3, { rate: 1.1 + 0.03 * n, low: 1 }); note('keys', B.fx, t + 0.01, L(n, 62), 0.26); note('mal', B.fx, t + 0.01, L(n + 2, 62), 0.15, { low: 1 }); },
    /* Train. hookOn: two small knocks, like a coupling, and one note more of a scale. carHit: a round knock. toot: a whistle of two notes. carGo: one after the other, they climb. */
    hookOn(a, t, L) { const n = climb(Math.max(0, num(a) - 1)); note('knock', B.fx, t, L(n, 62), 0.28); note('clang', B.fx, t + 0.05, L(n + 2, 62), 0.07, { low: 1 }); note('mal', B.fx, t + 0.05, L(n + 1, 67), 0.18); },
    carHit(a, t, L) { const b = spot(a && a.x); note('knock', b, t, L(climb(num(a) % 9), 57), 0.3); note('splat', b, t + 0.01, 0, 0.14, { rate: 1.5, low: 1 }); },
    toot(a, t, L) { duck(0.6, 0.3, 0.3); [[0, 4], [0.13, 4]].forEach(([d, n]) => { note('warm', B.fx, t + d, L(n, 69), 0.2, { dur: d ? 0.3 : 0.08, rel: 0.04 }); note('warm', B.far, t + d, L(n + 2, 69), 0.13, { dur: d ? 0.3 : 0.08, rel: 0.04 }); }); },
    carGo(a, t, L) { const n = num(a); note('dash', n & 1 ? B.fxR : B.fxL, t, 0, 0.15, { rate: 1 + 0.03 * n }); note('mal', B.fx, t, L(climb(n) + 1, 62), 0.14, { low: 1 }); },
    /* Rewind. turnBack: a stop, then a tape that is wound back, its notes run down. backOut: a soft burst, and the song goes on. */
    turnBack(a, t, L) { duck(0.1, 0.95, 0.3, 0.01); note('knock', B.dry, t, L(0, 50), 0.4); note('thud', B.fx, t, 0, 0.3, { rate: 1.3 }); for (let j = 0; j < 13; j++) { const d = 0.2 + 0.8 * (j / 13); note('slice', j & 1 ? B.fxR : B.fxL, t + d, 0, 0.09 + 0.05 * Math.sin(j / 12 * Math.PI), { rate: 0.8 + 0.9 * Math.sin(j / 12 * Math.PI), low: 1 }); note('glass', B.place[j % 5], t + d, L(12 - j, 62), 0.12, { low: 1 }); } note('swell', B.far, t + 0.2, 0, 0.16, { rate: 1.3 }); },
    backOut(a, t, L) { note('kick', B.fx, t, 0, 0.4); note('whoosh', B.fx, t, 0, 0.26, { rate: 1.2 }); [0, 2, 4, 7].forEach((n, j) => note('bell', B.place[1 + j % 4], t + j * 0.05, L(n, 67), 0.13)); note('warm', B.fx, t, L(0, 57), 0.16); },
    /* The story: an eye opens, small steps, the light inside grows, it is out, "oops", all of them wake up, all of them run. */
    blink(a, t) { note('tick', B.dry, t, 84, 0.10); },
    creep(a, t, L) { note('knock', num(a) & 1 ? B.fxR : B.fxL, t, L(num(a), 57), 0.13, { low: 1 }); note('tick', B.dry, t + 0.02, 70, 0.05); },
    swell(a, t, L) { for (let i = 0; i < 7; i++) note('blub', B.fx, t + i * 0.055, L(i, 57), 0.05 + i * 0.012, { low: 1 }); },
    glow(a, t, L) { note('boom', B.fx, t, 0, 0.24, { rate: 1.5 }); run('bell', B.fx, t + 0.01, [0, 2, 4, 7, 9], 0.035, 0.15, n => L(n, 74)); note('hiss', B.far, t, 0, 0.12, { rate: 1.4 }); },
    oops(a, t) { note('peep', B.fx, t, 0, 0.34, { rate: 0.95 }); note('peep', B.fx, t + 0.15, 0, 0.26, { rate: 0.68 }); },
    wake(a, t) { const k = a ? 0.5 : 1; for (let i = 0; i < 5; i++) note('peep', i & 1 ? B.fxL : B.fxR, t + i * 0.045, 0, 0.09 * k, { rate: 1.25 - 0.1 * i, low: 1 }); note('growl', B.far, t + 0.12, 0, 0.30 * k, { rate: 0.62 }); },
    /* the king comes: two soft heavy steps. He sleeps: one long breath */
    stomp_(a, t) { note('tom', B.fx, t, 0, 0.34, { rate: 0.62 }); note('knock', B.fx, t, 45, 0.16, { low: 1 }); }, snore(a, t) { note('growl', B.far, t, 0, 0.13, { rate: 0.42, low: 1 }); note('hiss', B.far, t + 0.5, 0, 0.05, { rate: 0.6, low: 1 }); },
    pack(a, t) { for (let i = 0; i < 5; i++) note('dash', i < 2 ? B.fxL : i < 4 ? B.fx : B.fxR, t + i * 0.08, 0, 0.16, { rate: 0.9 + 0.08 * i, low: 1 }); note('growl', B.fx, t + 0.55, 0, 0.16, { rate: 0.8 }); },
    cast(a, t, L) { const n = Math.min(6, num(a)); note('whoosh', side++ & 1 ? B.fxL : B.fxR, t, 0, 0.2, { rate: 1.75 - 0.06 * n }); note('whoosh', B.fx, t + 0.13, 0, 0.12, { rate: 2.1, low: 1 }); note('mal', B.fx, t, L(2, 57), 0.08, { low: 1 }); },
    grab(a, t, L) { const n = climb(Math.max(0, num(a) - 1)); note('knock', B.fx, t, L(n, 57), 0.4); note('tom', B.fx, t, 0, 0.2, { rate: 1.3, low: 1 }); note('mal', B.far, t + 0.03, L(n + 2, 62), 0.12, { low: 1 }); },
    /* Bounce. spring: up, a round tone that rises. stomp: heavy, and heavier with every one it throws. */
    spring(a, t, L) { const n = climb(Math.max(0, num(a) - 1)); note('dash', B.fx, t, 0, 0.13, { rate: 1.35 }); note('blub', B.fx, t, L(n, 57), 0.3); note('blub', B.far, t + 0.07, L(n + 2, 57), 0.14, { low: 1 }); },
    stomp(a, t, L) { const n = Math.min(6, num(a)), last = a && a.last; duck(0.7, 0.07, 0.14); note('thud', B.fx, t, 0, 0.46 + 0.02 * n, { rate: last ? 0.8 : 1 }); note('slam', B.fx, t, 0, 0.1 + 0.025 * n + (last ? 0.12 : 0), { rate: 1.05 }); if (n) { note('knock', B.fxL, t + 0.02, L(n, 50), 0.24, { low: 1 }); note('knock', B.fxR, t + 0.05, L(n + 2, 50), 0.2, { low: 1 }); } },
    /* Mirror: glass that is struck, a clear note, and off it goes. */
    send(a, t, L) { const n = climb(Math.max(0, num(a) - 1) % 9), b = spot(a && a.x); note('clang', b, t, L(n, 62), 0.16); note('glass', b, t, L(n, 69), 0.2); note('knock', b, t, L(n, 62), 0.2, { low: 1 }); note('dash', b, t + 0.015, 0, 0.16, { rate: 1.6, low: 1 }); },
    /* The hole swallows, deeper each time. From the ninth on it stays down there and only sways. */
    gulp(a, t, L) { if (gulpAt > t + 0.12) return; t = gulpAt = Math.max(t, gulpAt + 0.06); const n = Math.max(0, (num(a) || 1) - 1), q = n < 9 ? n : 8 - n % 2; note('slurp', B.fx, t, 0, 0.1, { rate: 1.5 - q * 0.06, low: 1 }); note('gulp', B.fx, t + 0.05, 0, 0.4 + q * 0.015, { rate: up12(q - 5) }); note('keys', B.fx, t + 0.07, L(q, 45), 0.15 + q * 0.012); },
    /* It has had enough: a hiccup, a fountain of n coins (one every 0.045 s from 0.2 s on), and it closes with a plop. */
    holeOut(a, t, L) { const n = hold(num(a) || 5, 1, 12), T = t + 0.32 + n * 0.045; duck(0.6, 0.4 + n * 0.04, 0.35); note('burp', B.fx, t, 0, 0.3, { rate: 1.25 }); note('peep', B.fx, t + 0.09, 0, 0.28, { rate: 1.3 }); note('gush', B.fx, t + 0.17, 0, 0.26, { rate: 1.3 }); for (let j = 0; j < n; j++) note('bell', B.place[[2, 1, 3, 0, 4][j % 5]], t + 0.2 + j * 0.045, L(j < n / 2 ? j : n - 1 - j, 74), 0.11, { low: j > 5 }); note('plop', B.fx, T, 0, 0.42, { rate: 0.85 }); note('keys', B.far, T + 0.03, L(0, 50), 0.2); },
    // ----- the hot streak and your best -----
    /* It breaks loose: one wide chord and a run up, and from the same moment the whole band plays (Snd.tick, dbl above 0). */
    dbl(a, t, L) { duck(0.6, 0.12, 0.2); note('kick', B.fx, t, 0, 0.4); note('boom', B.far, t, 0, 0.26, { rate: 1.1 }); [0, 2, 3, 5].forEach((n, j) => note('warm', B.place[[2, 1, 3, 2][j]], t + j * 0.01, L(n, 57), 0.17)); [3, 4, 5, 6, 8].forEach((n, j) => note('keys', j & 1 ? B.fxR : B.fxL, t + 0.03 + j * STEP / 2, L(n, 62), 0.19 + j * 0.01)); note('bell', B.far, t + 0.03 + STEP * 2.5, L(8, 67), 0.13); },
    /* It is over, softly: air out, three notes down, home. */
    dblEnd(a, t, L) { duck(0.7, 0.25, 0.5); note('whoosh', B.far, t, 0, 0.14, { rate: 0.8 }); [4, 2, 0].forEach((n, j) => note('keys', B.far, t + j * 0.11, L(n, 60), 0.19 - j * 0.02)); note('warm', B.far, t + 0.22, L(0, 50), 0.11, { dur: 0.5, rel: 0.2 }); },
    /* Your best is near: a held tone comes up under the music and grows for about half a minute. `best` lets it go, a crash or a new run ends it. false: take it away. */
    closing(on, t, L) { if (on === false) return closeOff(0.4); if (held) return; closeAt = t; note('heart', B.fx, t, 0, 0.3); note('heart', B.fx, t + 0.2, 0, 0.24); note('mal', B.far, t, L(2, 67), 0.14); rank = 3; held = note('held', B.fx, t, 0, 0.004); },
    /* A coin: one small bright note that climbs along the row. */
    coin(n, t, L) { if (coinAt > t + 0.1) return; t = coinAt = Math.max(t, coinAt + 0.045); note('bell', B.fx, t, L(climb(Math.max(0, (n || 1) - 1)), 74), 0.12); note('tick', B.fx, t, 91, 0.05, { low: 1 }); },
    pop(a, t, L) { if (a && a.how === 'hole') { if (t - gulpAt > 0.03) FX.gulp(a, t, L); return; } const n = climb(Math.max(0, ((a && a.n) || 1) - 1)), how = a && a.how; if (t - biteAt < 0.03 && how !== 'crash') return; if (how === 'crash') { if (t - crashAt > 0.05) FX.crash(a.n, t, L); return; } if (popAt > t + 0.14) return; t = popAt = Math.max(t, popAt + 0.045); const b = side++ & 1 ? B.fxL : B.fxR, r = 0.95 + rnd() * 0.1;
      if (how === 'big') { note('gulp', B.fx, t, 0, 0.46, { rate: r }); note('keys', B.fx, t + 0.04, L(n, 55), 0.22); }
      else if (how === 'rush') { note('splat', b, t, 0, 0.3, { rate: 1.3, low: 1 }); note('mal', b, t, L(n + 1, 67), 0.24); }
      else if (how === 'scare') { note('peep', b, t, 0, 0.26, { rate: 1.25 }); note('mal', B.fx, t + 0.05, L(n + 1, 67), 0.26); note('splat', b, t + 0.03, 0, 0.24, { rate: 1.25, low: 1 }); }
      else if (how === 'bolt') { note('splat', b, t, 0, 0.26, { rate: 1.2, low: 1 }); note('keys', B.far, t, L(n + 1, 62), 0.24); }
      else if (how === 'shield') { note('splat', B.fx, t, 0, 0.4); note('bell', B.far, t, L(n + 2, 67), 0.14); }
      else if (how === 'gold') { note('bell', B.fx, t, L(n + 1, 76), 0.15); note('bell', B.fx, t + 0.055, L(n + 3, 76), 0.12); } // the practice
      else if (how === 'pal') { note('mal', b, t, L(n + 1), 0.2, { low: 1 }); note('splat', b, t, 0, 0.18, { rate: 1.3, low: 1 }); } // soft: the power itself has its own sound
      else { note('keys', B.fx, t, L(n + 1), 0.22); note('splat', b, t, 0, 0.26, { rate: 1.15, low: 1 }); } },
    /* Lightning: a short dry snap from you to it. */
    zap(a, t, L) { const b = spot(a); note('zap', b, t, 0, 0.34, { rate: 0.95 + rnd() * 0.1 }); note('mal', b, t, L(5 + side++ % 3, 67), 0.12, { low: 1 }); },
    /* Your ring is full: two small rising notes, the same for all. Between them a touch of what you are made of. */
    ready(k, t, L) { note('mal', B.far, t, L(4, 67), 0.17); note('bell', B.far, t + 0.09, L(7, 67), 0.13); const m = TOUCH[k]; if (m) note(m[0], B.fx, t + 0.045, m[2] > 9 ? L(m[3], m[2]) : 0, m[1], { rate: m[2] > 9 ? 1 : m[2], low: 1 }); },
    /* Your element lets loose. Each has its own voice. */
    power(k, t, L) { duck(0.45, 0.35, 0.25);
      if (k === 'fire') { note('blast', B.far, t, 0, 0.46, { rate: 1.6 }); note('swell', B.fx, t, 0, 0.16, { rate: 2 }); run('keys', B.fx, t, [0, 3, 5, 7], 0.05, 0.19, n => L(n, 50)); }
      else if (k === 'water') { note('whoosh', B.far, t, 0, 0.3, { rate: 0.7 }); note('gush', B.fx, t, 0, 0.24, { rate: 0.8 }); [0, 2, 1, 4, 3, 6].forEach((n, j) => note('mal', j & 1 ? B.fxR : B.fxL, t + j * 0.06, L(n, 62), 0.22 - j * 0.018)); }
      else if (k === 'stone') { note('blast', B.far, t, 0, 0.42, { rate: 0.8 }); note('crack', B.fx, t + 0.04, 0, 0.12, { rate: 0.6 }); [0, 1, 2].forEach(j => { note('tom', B.place[1 + j], t + 0.05 + j * 0.09, 0, 0.26, { rate: 0.8 + j * 0.14 }); note('hiss', B.place[1 + j], t + 0.3 + j * 0.12, 0, 0.12, { rate: 1.6 }); }); note('keys', B.fx, t, L(0, 43), 0.24); } // lumps of lava are thrown, and hiss where they land
      else if (k === 'gilt') { [0, 2, 4, 6, 8, 9].forEach((n, j) => note('bell', j & 1 ? B.fxR : B.fxL, t + j * 0.05, L(n, 72), 0.13)); note('keys', B.fx, t, L(4, 55), 0.22); note('kick', B.fx, t, 0, 0.3); }
      else if (k === 'ice') { note('ice', B.far, t, 0, 0.32, { rate: 0.72 }); note('glass', B.fx, t, L(1, 62), 0.2); [8, 6, 5, 3].forEach((n, j) => note('bell', B.place[j + (j > 1)], t + 0.05 + j * 0.075, L(n, 67), 0.12)); }
      else if (k === 'slime') { note('goo', B.fx, t, 0, 0.25, { rate: 0.85 }); note('goo', B.fxR, t + 0.17, 0, 0.15, { rate: 1.35 }); note('goo', B.fxL, t + 0.29, 0, 0.11, { rate: 1.6 }); [0, 1, 3].forEach((n, j) => note('mal', B.fx, t + 0.02 + j * 0.13, L(n, 57), 0.24)); }
      else if (k === 'happy') { note('kick', B.fx, t, 0, 0.32); [2, 4, 3, 5, 7].forEach((n, j) => note('keys', j & 1 ? B.fxR : B.fxL, t + j * 0.07, L(n, 62), 0.23)); note('warm', B.far, t, L(0, 62), 0.12); note('bell', B.far, t + 0.3, L(8, 67), 0.12); }
      else if (k === 'iron') { note('clang', B.far, t, L(0, 50), 0.46); note('kick', B.fx, t, 0, 0.5); note('knock', B.fx, t, L(0, 67), 0.16); note('clang', B.fx, t + 0.13, L(2, 55), 0.2); }
      else if (k === 'angry') { note('growl', B.fx, t, 0, 0.34); note('blast', B.far, t + 0.09, 0, 0.4, { rate: 1.25 }); note('keys', B.fx, t + 0.09, L(0, 45), 0.26); note('keys', B.fx, t + 0.09, L(2, 45), 0.2); }
      else if (k === 'steam') { note('zap', B.far, t, 0, 0.36, { rate: 0.75 }); note('boom', B.far, t + 0.05, 0, 0.3, { rate: 0.9 }); note('zap', B.fxR, t + 0.13, 0, 0.18, { rate: 1.25 }); [7, 5, 3].forEach((n, j) => note('glass', B.place[j + 1], t + 0.03 + j * 0.07, L(n, 62), 0.22)); } // thunder from a small cloud
      else if (k === 'sad') { note('whoosh', B.far, t, 0, 0.16, { rate: 0.55 }); note('keys', B.fx, t, L(0, 50), 0.22); [6, 5, 3].forEach((n, j) => note('sob', B.far, t + j * 0.24, L(n, 62), 0.23 - j * 0.02)); }
      else if (k === 'scared') { note('peep', B.fx, t, 0, 0.34, { rate: 1.15 }); note('slice', B.fx, t + 0.02, 0, 0.18, { rate: 1.1 }); [3, 5, 6].forEach((n, j) => note('shiver', B.place[1 + j], t + 0.05 + j * 0.085, L(n, 62), 0.22)); }
      else if (k === 'mercury') { note('clang', B.far, t, L(1, 57), 0.16); note('gulp', B.fx, t, 0, 0.26, { rate: 1.2 }); [2, 4, 5].forEach((n, j) => { note('drip', B.place[1 - (j > 0)], t + j * 0.09, L(n, 62), 0.22); note('drip', B.place[3 + (j > 0)], t + j * 0.09 + 0.03, L(n + 1, 62), 0.2); }); }
      else if (k === 'diamond') { note('ice', B.far, t, 0, 0.13, { rate: 0.9 }); note('kick', B.fx, t, 0, 0.26); [0, 2, 4, 5, 7, 8].forEach((n, j) => note('glass', B.place[[2, 3, 4, 2, 1, 0][j]], t + j * 0.058, L(n, 62), 0.19)); }
      else { note('kick', B.fx, t, 0, 0.5); note('splat', B.fx, t, 0, 0.3, { rate: 0.85 }); run('mal', B.fx, t, [0, 2, 4], 0.03, 0.22, n => L(n, 62)); } },
    /* It is over: two soft falling notes for all of them, and what your material leaves behind. */
    powerEnd(k, t, L) { const two = (set, a, b, from, vol, gap = 0.09) => { note(set, B.far, t, L(a, from), vol); note(set, B.far, t + gap, L(b, from), vol * 0.85); };
      if (k === 'fire') { note('hiss', B.fx, t, 0, 0.1, { rate: 1.5 }); two('keys', 3, 1, 55, 0.16); }
      else if (k === 'water') { note('gulp', B.fx, t + 0.05, 0, 0.12, { rate: 1.3 }); two('mal', 4, 2, 62, 0.2); }
      else if (k === 'ice') { note('ice', B.far, t, 0, 0.3); note('crack', B.fx, t, 0, 0.1, { rate: 0.8 }); note('bell', B.far, t + 0.05, L(6, 67), 0.13); note('bell', B.far, t + 0.13, L(4, 67), 0.11); } // all of it breaks
      else if (k === 'stone') { note('tom', B.fx, t, 0, 0.24, { rate: 0.7 }); two('keys', 2, 0, 50, 0.17); }
      else if (k === 'slime') { note('goo', B.fx, t, 0, 0.14, { rate: 1.5 }); note('flick', B.fxL, t + 0.08, 0, 0.16); note('flick', B.fxR, t + 0.1, 0, 0.16); two('mal', 1, 3, 57, 0.2); } // it lets go
      else if (k === 'gilt') two('bell', 6, 4, 67, 0.13);
      else if (k === 'happy') { note('ha', B.far, t, L(1, 62), 0.13); two('keys', 4, 2, 62, 0.16, 0.12); }
      else if (k === 'iron') { note('clang', B.far, t, L(1, 55), 0.17); note('tick', B.fx, t, 76, 0.1); note('clang', B.far, t + 0.1, L(0, 50), 0.15); }
      else if (k === 'angry') { note('sigh', B.fx, t, 0, 0.14, { rate: 0.85 }); two('keys', 2, 0, 50, 0.16); }
      else if (k === 'steam') { note('hiss', B.far, t, 0, 0.24, { rate: 1.5 }); note('tom', B.fx, t, 0, 0.24); two('glass', 4, 2, 62, 0.13); } // a puff
      else if (k === 'sad') { note('sob', B.far, t, L(2, 62), 0.16); note('keys', B.far, t + 0.16, L(4, 62), 0.16); } // the world turns again: it lifts
      else if (k === 'scared') { note('sigh', B.fx, t, 0, 0.13, { rate: 1.3 }); two('mal', 4, 2, 62, 0.18); }
      else if (k === 'mercury') { note('drip', B.place[0], t, L(4, 62), 0.17); note('drip', B.place[4], t, L(5, 62), 0.15); note('drip', B.far, t + 0.09, L(1, 62), 0.2); } // two become one
      else if (k === 'diamond') { note('glass', B.fxR, t, L(6, 62), 0.26); note('glass', B.fxL, t + 0.09, L(3, 62), 0.25); }
      else { note('flick', B.fx, t, 0, 0.14, { rate: 0.8 }); two('mal', 4, 2, 62, 0.18); } },
    /* Three laughs, each a little higher: ha-ha-ha, and a push of air. */
    laugh(n, t, L) { const a = hold(n || 1, 1, 3); note('whoosh', B.fx, t, 0, 0.13, { rate: 1.6 }); [2, 1, 0].forEach((d, j) => note('ha', B.fx, t + j * 0.088, L(a + d, 62), 0.38 - j * 0.05)); note('mal', B.far, t, L(a + 2, 67), 0.13, { low: 1 }); },
    /* Eating, in your own material. A small mouth that is the same for all, then what it is made of, then a note that climbs a little. When many go down quickly it gets lighter, and every third loses its note, so it never tires. */
    bite(a, t, L) { const k = a && a.pal, n = Math.max(1, (a && a.n) || 1); bites = t - biteAt < 0.5 ? bites + 1 : 0; biteAt = t; const s = 1 / (1 + 0.1 * Math.min(8, bites)), h = Math.min(5, (n - 1) >> 1) + [0, 2, 1, 3][bites % 4], T = t + 0.044, b = bites & 1 ? B.fxL : B.fxR, sing = bites % 3 !== 2, C = q => L(climb(n - 1) % 9 + q, 62), c = C(0), at = (x, v, rate = 1, d = 0, m = 0) => note(x, b, T + d, m, v * s * 1.35, { rate: m ? 1 : rate * up12(h * 0.5) });
      note('nom', B.fx, t, 0, 0.15 * s, { rate: up12(h - 2) });
      if (k === 'fire') at('hiss', 0.7, 2.2); else if (k === 'water') at('slurp', 0.42, 1.1, -0.03); else if (k === 'ice') { at('crunch', 0.6, 1.4); at('ice', 0.13, 1.6); } else if (k === 'stone') { at('crunch', 0.8, 0.6); at('tom', 0.12, 1.1); } else if (k === 'slime') at('goo', 0.22, 1.9);
      else if (k === 'wood') { at('knock', 0.34, 1, 0, c); at('knock', 0.3, 1, 0.055, C(2)); at('crunch', 0.16, 0.9); } else if (k === 'gilt') { at('bell', 0.16, 1, 0, c + 12); at('crunch', 0.2, 1.7); } else if (k === 'happy') { at('gulp', 0.1, 1.5); at('ha', 0.36, 1, 0.05, C(1)); } else if (k === 'iron') { at('clang', 0.3, 1, 0, c); at('crunch', 0.3, 0.8); } else if (k === 'angry') { at('crack', 0.6, 0.8); at('growl', 0.17, 2.2); }
      else if (k === 'steam') { at('whoosh', 0.26, 2.6, -0.04); at('slurp', 0.13, 0.75, -0.03); } else if (k === 'sad') { at('gulp', 0.11, 1.2); note('sob', b, T + 0.03, C(2 - bites % 2), 0.34 * s, { dur: 0.14, rel: 0.05 }); } else if (k === 'scared') { at('peep', 0.3, 1.9); at('gulp', 0.11, 1.7, 0.05); } else if (k === 'mercury') { at('drip', 0.3, 1, 0, c + 12); at('gulp', 0.09, 1.6); } else if (k === 'diamond') { at('glass', 0.26, 1, 0, c + 12); at('ice', 0.17, 1.3); } else at('gulp', 0.22, 1.3);
      if (sing && !/^(wood|gilt|iron|sad|mercury|diamond|happy)$/.test(k)) note('mal', B.fx, T, c, 0.15 * s, { low: 1 }); },
    /* The end of a big meal. A number (how many went down) makes it a little deeper. */
    burp(n, t, L) { note('burp', B.fx, t, 0, 0.42, { rate: up12(2 - Math.min(5, (n || 1) / 2 | 0)) }); note('peep', B.fx, t + 0.27, 0, 0.09, { rate: 1.5 }); note('mal', B.far, t + 0.3, L(4, 67), 0.09, { low: 1 }); },
    /* Iron: danger jumps off you. The ring of it climbs while they come quickly. */
    bounce(a, t, L) { hitN = t - hitAt < 0.7 ? hitN + 1 : 0; hitAt = t; const b = spot(a); note('clang', b, t, L(climb(hitN), 57), 0.24); note('tom', b, t, 0, 0.18, { rate: 1.3, low: 1 }); },
    /* What was danger and now is yours hits something. */
    shot(a, t, L) { shotN = t - shotAt < 0.7 ? shotN + 1 : 0; shotAt = t; const b = spot(a); note('splat', b, t, 0, 0.32, { rate: 1.2 }); note('mal', b, t + 0.02, L(climb(shotN) + 2, 62), 0.22, { low: 1 }); },
    /* Scared: gone from here, there again. */
    dash(a, t, L) { const b = spot(a); note('dash', b, t, 0, 0.36, { rate: 1.25 }); note('mal', b, t + 0.05, L(3, 67), 0.17); note('shiver', b, t + 0.1, L(5, 67), 0.12, { low: 1 }); },
    // ----- levels -----
    /* A chapter is beaten: three proud notes, others for each number (twelve answers), the last one stands wide open. They always sing in D: the music starts its rest on that chord. Notes at 0, 0.19 and 0.39 s. */
    levelUp(a, t) { const p = PROUD[(Math.max(1, num(a) | 0) - 1) % 12], g = STEP * 1.5, T = t + g * 2; duck(0.45, 1.0, 0.5);
      [0, 1].forEach(j => { note('keys', B.far, t + j * g, p[j], 0.26); note('warm', B.fx, t + j * g, p[j] - 12, 0.2, { dur: 0.13, rel: 0.04 }); note('tom', B.fx, t + j * g, 0, 0.16, { rate: 0.9 + j * 0.12, low: 1 }); });
      note('kick', B.fx, T, 0, 0.32); note('warm', B.far, T, 50, 0.18); note('warm', B.fxL, T + 0.012, 57, 0.14); note('warm', B.fxR, T + 0.024, p[2] - 12 === 62 ? 66 : 62, 0.13); note('warm', B.far, T, p[2], 0.2); note('keys', B.far, T, p[2], 0.24); note('bell', B.far, T + 0.02, p[2], 0.12); note('bell', B.far, T + g * 2, Math.min(90, p[2] + (p[2] % 12 === 9 ? 5 : p[2] % 12 === 2 ? 4 : 3)), 0.06, { low: 1 }); },
    /* The next chapter begins: one short step and a firm one, a fifth higher. All over in 0.4 s. */
    level(a, t) { const hi = t + STEP; note('kick', B.fx, t, 0, 0.26); note('warm', B.fx, t, 50, 0.24, { dur: 0.08, rel: 0.03 }); note('kick', B.fx, hi, 0, 0.34); note('warm', B.fx, hi, 57, 0.28, { dur: 0.2, rel: 0.06 }); note('warm', B.far, hi, 62, 0.14, { dur: 0.2, rel: 0.06 }); note('knock', B.fx, hi, 74, 0.14, { low: 1 }); },
    /* You crash. Everything else stops at once, one heavy thud, a little dust, and then the calm. */
    hit(a, t, L) { cutT = t; duck(0.015, 0.6, 0.45, 0.004); mawOff(0.03); closed = closeAt > 0; closeOff(0.03); let j = 0; for (const v of live) if (!v.music && v.t > t) { try { v.s.stop(0); } catch (e) {} drop(v); } else { if (!v.music && v.end > t) quiet(v, t, 0.012); live[j++] = v; } live.length = j;
      note('slam', B.fx, t, 0, 1.02); note('boom', B.far, t + 0.012, 0, 0.26, { rate: 0.9 }); note('keys', B.far, t + 0.2, L(2, 50), 0.15); note('keys', B.far, t + 0.42, L(0, 50), 0.13); },
    saved(a, t, L) { duck(0.4, 0.2, 0.3, 0.008); note('slam', B.fx, t, 0, 0.42, { rate: 1.25 }); note('crack', B.far, t, 0, 0.14, { rate: 0.8 }); run('bell', B.far, t + 0.05, [3, 5, 7], 0.08, 0.15, n => L(n, 67)); },
    // ----- boosts and helpers -----
    offer(a, t, L) { note('bell', B.far, t, L(2, 72), 0.12); note('bell', B.far, t + STEP, L(4, 72), 0.14); },
    orb(k, t, L) { duck(0.55, 0.3);
      if (k === 'rush') { note('whoosh', B.fx, t, 0, 0.34, { rate: 1.3 }); run('keys', B.far, t, [0, 2, 4, 5, 7], 0.045, 0.2, n => L(n, 62)); note('kick', B.fx, t, 0, 0.4); }
      else if (k === 'boomer') { note('whoosh', B.fxR, t, 0, 0.3, { rate: 1.2 }); note('whoosh', B.fxL, t + 0.2, 0, 0.26, { rate: 1.5 }); [0, 2, 4, 2, 5].forEach((n, j) => note('mal', B.place[[2, 3, 4, 1, 2][j]], t + j * 0.075, L(n, 60), 0.26)); note('knock', B.fx, t + 0.38, L(0, 57), 0.3); }
      else if (k === 'gun') { note('knock', B.fxL, t, L(0, 62), 0.34); note('knock', B.fxR, t + 0.09, L(2, 62), 0.34); note('clang', B.fx, t + 0.2, L(4, 62), 0.12); note('tom', B.fx, t + 0.2, 0, 0.3, { rate: 1.3 }); }
      else if (k === 'train') { note('knock', B.fxL, t, L(0, 57), 0.34); note('knock', B.fxR, t + 0.11, L(0, 57), 0.28); note('knock', B.fxL, t + 0.2, L(2, 57), 0.32); note('knock', B.fxR, t + 0.28, L(2, 57), 0.26); [0, 0.12].forEach(d => { note('warm', B.fx, t + 0.34 + d, L(4, 69), 0.17, { dur: d ? 0.24 : 0.07, rel: 0.04 }); note('warm', B.far, t + 0.34 + d, L(6, 69), 0.11, { dur: d ? 0.24 : 0.07, rel: 0.04 }); }); }
      else if (k === 'rewind') { [7, 5, 4, 2, 0].forEach((n, j) => note('glass', B.place[4 - j], t + j * 0.07, L(n, 62), 0.2)); note('swell', B.far, t, 0, 0.1, { rate: 2.2 }); note('bell', B.far, t + 0.42, L(4, 67), 0.15); }
      else if (k === 'big') { note('thud', B.fx, t, 0, 0.5); note('gulp', B.fx, t + 0.02, 0, 0.3, { rate: 0.7 }); note('keys', B.fx, t + 0.06, L(0, 48), 0.24); note('keys', B.fx, t + 0.06 + STEP, L(2, 48), 0.24); note('thud', B.fx, t + STEP * 2, 0, 0.4, { rate: 0.87 }); }
      else if (k === 'stomp') { [0, 2, 4, 7].forEach((n, j) => { note('mal', B.place[1 + j % 3], t + j * 0.1, L(n, 62), 0.24); note('dash', B.fx, t + j * 0.1, 0, 0.1, { rate: 1.1 + 0.15 * j, low: 1 }); }); note('thud', B.fx, t + 0.42, 0, 0.42, { rate: 1.05 }); }
      else if (k === 'bolt') { note('zap', B.far, t, 0, 0.42, { rate: 0.7 }); note('boom', B.far, t + 0.05, 0, 0.34); run('keys', B.far, t, [0, 2, 4], 0.03, 0.2, n => L(n, 55)); }
      else if (k === 'decoy') [0, 2, 4].forEach((n, j) => { note('keys', B.place[0], t + j * 0.09, L(n), 0.24); note('keys', B.place[4], t + j * 0.09 + 0.045, L(n) + 12, 0.15); });
      else if (k === 'swing') { note('whoosh', B.fxL, t, 0, 0.3, { rate: 0.8 }); note('whoosh', B.fxR, t + 0.17, 0, 0.26, { rate: 1.1 }); note('clang', B.far, t, L(0, 50), 0.14); note('tom', B.fx, t, 0, 0.32, { rate: 0.8 }); [0, 2, 4].forEach((n, j) => note('mal', B.place[[0, 4, 2][j]], t + j * 0.11, L(n, 57), 0.26)); }
      else if (k === 'bombs') { [0, 0.09, 0.18].forEach((d, j) => note('knock', j & 1 ? B.fxR : B.fxL, t + d, L(j & 1, 67), 0.36)); note('thud', B.fx, t + 0.28, 0, 0.44, { rate: 1.1 }); note('keys', B.fx, t + 0.28, L(0, 50), 0.26); note('hiss', B.far, t, 0, 0.12, { rate: 1.8 }); }
      else if (k === 'hole') { note('gush', B.far, t, 0, 0.26, { rate: 0.6 }); note('sigh', B.fx, t, 0, 0.16, { rate: 0.6 }); [7, 5, 4, 2, 0].forEach((n, j) => note('keys', B.place[[0, 4, 1, 3, 2][j]], t + j * 0.075, L(n, 50), 0.2 + j * 0.015)); note('boom', B.fx, t + 0.38, 0, 0.26, { rate: 0.9 }); }
      else if (k === 'wind') { note('whoosh', B.fxL, t, 0, 0.32, { rate: 0.9 }); note('whoosh', B.fxR, t + 0.16, 0, 0.24, { rate: 1.3 }); [0, 2, 4].forEach((n, j) => note('glass', B.place[1 + j], t + 0.04 + j * 0.09, L(n, 62), 0.22)); note('tom', B.fx, t, 0, 0.2); }
      else if (k === 'crowd') { [0, 1, 2, 3, 4, 5].forEach((q, j) => note('ha', B.place[[2, 0, 4, 1, 3, 2][j]], t + j * 0.055, L([0, 2, 1, 3, 4, 5][j], 67), 0.17)); note('tom', B.fx, t, 0, 0.26); run('knock', B.fx, t + 0.02, [0, 2, 4], 0.11, 0.18, n => L(n, 62)); }
      else if (k === 'beam') { note('swell', B.fx, t, 0, 0.24, { rate: 1.6 }); note('kick', B.fx, t + 0.05, 0, 0.36); [0, 2, 4, 6, 7].forEach((n, j) => note('glass', B.place[[2, 1, 3, 0, 4][j]], t + 0.03 + j * 0.035, L(n, 62), 0.22)); note('warm', B.far, t + 0.05, L(0, 62), 0.14); }
      else run('keys', B.far, t, [2, 4, 6], 0.05, 0.22, n => L(n)); },
    /* A bomb of yours goes off: round and short. */
    mine(a, t, L) { const b = spot(a); duck(0.7, 0.08, 0.15); note('blast', b, t, 0, 0.36, { rate: 1.6 }); note('splat', b, t, 0, 0.22, { rate: 0.85, low: 1 }); note('keys', B.far, t + 0.03, L(1 + side++ % 3, 50), 0.16, { low: 1 }); },
    /* The dangers of the places. strike: lightning hits the ground. rift: the ground cracks open. drown: one of them took a shadow. peril: it comes into sight. */
    strike(a, t, L) { const b = spot(a); duck(0.75, 0.06, 0.14); note('zap', b, t, 0, 0.42, { rate: 0.6 }); note('boom', b, t + 0.02, 0, 0.36, { rate: 1.15 }); },
    rift(a, t) { const b = spot(a); note('crack', b, t, 0, 0.16, { rate: 0.55 }); note('hiss', b, t + 0.3, 0, 0.14, { rate: 0.8, low: 1 }); note('thud', b, t + 0.5, 0, 0.26, { rate: 0.8 }); },
    drown(a, t, L) { const b = spot(a); note('gulp', b, t, 0, 0.2, { rate: 0.9 + 0.2 * rnd() }); note('mal', b, t + 0.02, L(3 + side++ % 3, 62), 0.12, { low: 1 }); },
    burst(a, t, L) { const b = spot(a); duck(0.7, 0.08, 0.16); note('blast', b, t, 0, 0.36, { rate: 1.25 }); note('hiss', b, t + 0.04, 0, 0.16, { rate: 1.3, low: 1 }); },
    spout(n, t, L) { note('gush', B.fx, t, 0, 0.2, { rate: 1.4 }); for (let j = 0; j < Math.min(5, n || 3); j++) note('bell', B.place[j % 5], t + 0.05 + j * 0.055, L(j + 1, 72), 0.12); },
    /* The great moment of a place: a low swell that says, something large comes. */
    event(k, t, L) { duck(0.45, 0.5, 0.6); note('boom', B.far, t, 0, 0.4, { rate: 0.7 }); note('swell', B.fx, t, 0, 0.24, { rate: 0.8 }); if (k === 'tide') note('gush', B.far, t + 0.2, 0, 0.34, { rate: 0.5 }); else if (k === 'dark') { note('zap', B.far, t, 0, 0.3, { rate: 0.5 }); note('sigh', B.far, t + 0.2, 0, 0.2, { rate: 0.6 }); } else if (k === 'split') note('crack', B.far, t + 0.1, 0, 0.3, { rate: 0.5 }); else if (k === 'slide') { note('gush', B.far, t, 0, 0.4, { rate: 0.35 }); note('boom', B.far, t + 0.5, 0, 0.4, { rate: 0.55 }); } else if (k === 'python') { note('hiss', B.far, t, 0, 0.3, { rate: 0.6 }); note('hiss', B.fx, t + 0.35, 0, 0.2, { rate: 0.8 }); } else if (k === 'worm') { note('gush', B.far, t, 0, 0.3, { rate: 0.4 }); note('mal', B.far, t + 0.15, L(0, 50), 0.3, { low: 1 }); } else [0, 2, 4, 6, 8].forEach((n, j) => note('glass', B.place[j], t + j * 0.09, L(n, 67), 0.18)); },
    /* Ice: a ball rolls, it bursts, the avalanche rises. Jungle: the flower stirs, snaps, blooms. Desert: the whirl throws one, the worm comes out and dives in. */
    roll(a, t) { const b = spot(a); note('gush', b, t, 0, 0.2, { rate: 0.55, low: 1 }); note('thud', b, t, 0, 0.2, { rate: 0.6 }); },
    shed(a, t, L) { const b = spot(a); duck(0.75, 0.08, 0.16); note('splat', b, t, 0, 0.34, { rate: 0.8 }); note('hiss', b, t, 0, 0.16, { rate: 1.5 }); note('glass', b, t + 0.03, L(3 + side++ % 3, 67), 0.18); },
    rise(a, t) { duck(0.6, 0.3, 0.5); note('gush', B.fx, t, 0, 0.44, { rate: 0.5 }); note('boom', B.fx, t, 0, 0.4, { rate: 0.6 }); },
    stir(a, t, L) { const b = spot(a); note('knock', b, t, L(1, 50), 0.16); note('knock', b, t + 0.09, L(2, 50), 0.12); },
    snap(a, t) { const b = spot(a); duck(0.8, 0.05, 0.12); note('slam', b, t, 0, 0.3, { rate: 1.5 }); note('gulp', b, t + 0.07, 0, 0.26, { rate: 0.8 }); },
    bloom(a, t, L) { [1, 3, 5, 8].forEach((n, j) => note('bell', B.place[j], t + j * 0.07, L(n, 67), 0.15)); note('warm', B.far, t, L(1, 57), 0.14); },
    fling(a, t) { const b = spot(a); note('whoosh', b, t, 0, 0.24, { rate: 1.5 }); },
    wormUp(a, t, L) { const b = spot(a && a.at), q = a && a.big; if (q) duck(0.6, 0.12, 0.25); note('gush', b, t, 0, q ? 0.42 : 0.2, { rate: q ? 0.6 : 1.1 }); if (q) note('mal', b, t, L(0, 50), 0.24, { low: 1 }); },
    wormIn(a, t) { const b = spot(a && a.at), q = a && a.big; if (q) duck(0.6, 0.1, 0.25); note('thud', b, t, 0, q ? 0.5 : 0.24, { rate: q ? 0.6 : 1.1 }); note('gush', b, t + 0.03, 0, q ? 0.32 : 0.14, { rate: q ? 0.8 : 1.4 }); },
    peril(a, t, L) { note('mal', spot(a), t, L(1, 50), 0.14, { low: 1 }); },
    /* Wind: a push of air. */
    gust(a, t, L) { const b = spot(a); note('dash', b, t, 0, 0.34, { rate: 0.8 }); note('whoosh', b, t, 0, 0.26, { rate: 1.1 }); },
    /* A little you, or the ball of Swing, meets a shadow: a round knock. The ball is heavier. */
    bonk(a, t, L) { bonkN = t - bonkAt < 0.7 ? bonkN + 1 : 0; bonkAt = t; const b = spot(a); if (a && a.how === 'big') { note('thud', b, t, 0, 0.44, { rate: 0.95 + 0.03 * Math.min(8, bonkN) }); note('slam', b, t, 0, 0.12, { rate: 0.8 }); } if (a && a.how === 'swing') { note('slam', b, t, 0, 0.2, { rate: 1.5 }); note('clang', b, t, L(climb(bonkN), 50), 0.13, { low: 1 }); } note('knock', b, t, L(climb(bonkN), 57), 0.36); note('tom', b, t, 0, 0.18, { rate: 1.2, low: 1 }); note('splat', b, t + 0.012, 0, 0.13, { rate: 1.5, low: 1 }); },
    // ----- goals, gifts, treasures -----
    /* Something to do in this level: a small question. */
    goal(a, t, L) { note('knock', B.fx, t, L(1, 62), 0.16); note('knock', B.fx, t + STEP, L(1, 62), 0.12); note('glass', B.far, t + STEP * 2, L(4, 62), 0.18); },
    goalStep(n, t, L) { const a = climb(Math.max(0, ((n && n.got) || n || 1) - 1)); note('knock', B.fx, t, L(a, 67), 0.15); note('glass', B.far, t + 0.012, L(a + 1, 62), 0.17); },
    /* a gem: three glass notes that climb and hang in the air */
    gem(a, t, L) { duck(0.6, 0.4, 0.4); [4, 6, 9].forEach((n, j) => note('glass', B.place[1 + j], t + j * 0.07, L(n, 67), 0.22 + 0.03 * j)); note('bell', B.far, t + 0.15, L(9, 67), 0.12); note('warm', B.far, t + 0.14, L(4, 57), 0.12); },
    goalDone(a, t, L) { duck(0.65, 0.35, 0.35); [1, 2, 4].forEach((n, j) => note('glass', B.place[1 + j], t + j * 0.075, L(n, 62), 0.2)); note('warm', B.far, t + 0.225, L(1, 57), 0.17); note('keys', B.far, t + 0.225, L(5, 62), 0.22); note('bell', B.far, t + 0.24, L(5, 67), 0.12); note('knock', B.fx, t + 0.225, L(2, 57), 0.16); },
    /* You take a gift: soft paper and a glad little jump. */
    gift(a, t, L) { note('flick', B.fx, t, 0, 0.3, { rate: 0.8 }); note('goo', B.fx, t, 0, 0.09, { rate: 1.9 }); note('keys', B.far, t + 0.03, L(2, 62), 0.22); note('keys', B.far, t + 0.12, L(5, 62), 0.24); note('bell', B.far, t + 0.21, L(6, 67), 0.12); },
    /* It cannot wait to be opened. n: which hop, each a step higher. */
    giftHop(n, t, L) { const a = hold(n || 1, 1, 6); note('knock', B.fx, t, L(a - 1, 62), 0.34); note('tom', B.fx, t, 0, 0.13, { rate: 1.3 }); note('flick', B.fx, t + 0.02, 0, 0.11); },
    /* A finger on a gift: it answers. */
    giftTap(a, t, L) { note('knock', B.fx, t, L(1, 62), 0.3); note('flick', B.fx, t + 0.01, 0, 0.2, { rate: 0.8 }); note('mal', B.fx, t + 0.06, L(3, 62), 0.16); },
    /* It rattles for a quarter of a second. n: which time, 1 to 5, each a step higher and more impatient. */
    giftShake(a, t, L) { const n = hold(num(a) || 1, 1, 5); [0, 0.07, 0.135, 0.195].forEach((d, j) => { note('knock', j & 1 ? B.fxR : B.fxL, t + d, L(n - 1 + (j & 1), 57), 0.16 + n * 0.025); if (j % 2 === 0) note('flick', B.fx, t + d, 0, 0.09, { rate: 0.8, low: 1 }); }); },
    /* The lid flies off, at once: a pop and light that comes out. With a number it first shakes for so many seconds. What is in it follows with `reveal`, best 0.15 to 0.3 s later. */
    giftOpen(s, t, L) { const d = hold(num(s), 0, 1.5), T = t + d; duck(0.5, d + 0.4, 0.5); if (d > 0.2) { note('swell', B.far, t, 0, 0.15, { rate: 1 / d }); [0, 0.34, 0.6, 0.8, 0.93].forEach((q, j) => note('knock', j & 1 ? B.fxR : B.fxL, t + q * d, L(j, 57), 0.13 + j * 0.02)); }
      note('kick', B.fx, T, 0, 0.3); note('gulp', B.fx, T, 0, 0.2, { rate: 1.7 }); note('flick', B.fx, T + 0.01, 0, 0.22, { rate: 0.7 }); [0, 2].forEach((n, j) => note('warm', B.place[1 + j * 2], T + j * 0.012, L(n, 57), 0.13, { dur: 0.4, rel: 0.2 })); [2, 4, 5].forEach((n, j) => note('bell', B.far, T + 0.04 + j * 0.05, L(n, 67), 0.09)); },
    /* You got this. grade 1: small, two notes, a nod (0.3 s). 2: good, a little phrase and a warm chord (0.9 s). 3: rare: it holds its breath for 0.35 s, then climbs and opens wide (2 s). */
    reveal(a, t, L) { const g = hold(Math.round(num(a, 'grade')) || 1, 1, 3); if (g < 2) { note('mal', B.fx, t, L(2, 62), 0.24); note('bell', B.far, t + 0.075, L(5, 62), 0.13); return; }
      if (g < 3) { duck(0.6, 0.4, 0.4); [1, 3, 5].forEach((n, j) => note('keys', B.place[1 + j], t + j * 0.09, L(n, 62), 0.24)); note('kick', B.fx, t + 0.18, 0, 0.22); [0, 2].forEach((n, j) => note('warm', B.place[1 + j * 2], t + 0.18, L(n, 57), 0.17)); note('bell', B.far, t + 0.3, L(7, 62), 0.13); return; }
      const T = t + 0.35, H = T + 0.375; duck(0.16, 1.3, 0.7, 0.05); note('swell', B.far, t, 0, 0.17, { rate: 2.8 }); note('heart', B.fx, t + 0.05, 0, 0.3); [0, 2, 4, 5, 7].forEach((n, j) => note('glass', B.place[j], T + j * 0.075, L(n, 62), 0.24)); note('boom', B.far, T, 0, 0.3, { rate: 1.1 }); note('kick', B.fx, H, 0, 0.42); [0, 2, 3].forEach((n, j) => note('warm', B.place[1 + j], H + j * 0.01, L(n, 50), 0.21)); note('keys', B.far, H, L(5, 62), 0.28); note('warm', B.far, H, L(5, 62), 0.16); [8, 9, 7].forEach((n, j) => note('bell', B.far, H + 0.09 + j * 0.13, L(n, 62), 0.13 - j * 0.02)); },
    /* It flies to where it belongs and lands there. d: how long it flies (0.32 without). */
    fly(a, t, L) { const d = hold(num(a, 'd') || 0.32, 0.1, 1.2); note('whoosh', B.fx, t, 0, 0.16, { rate: 0.6 / d }); [0, 1, 2].forEach(j => note('mal', B.fx, t + j * d / 3.2, L(2 + j, 67), 0.1, { low: 1 })); note('bell', B.far, t + d, L(5, 67), 0.13); note('knock', B.fx, t + d, L(2, 62), 0.16); },
    /* A secret: a few sparks fall, turn, and float up, slower and slower, until the last one stays in the air. */
    treasure(a, t, L) { duck(0.4, 0.75, 0.6); note('swell', B.far, t, 0, 0.07, { rate: 2.6 }); [[0, 7], [0.06, 5], [0.12, 4], [0.24, 5], [0.34, 7], [0.46, 8], [0.62, 9]].forEach(([d, n], j) => { note('glass', B.place[[4, 3, 1, 0, 1, 3, 2][j]], t + d, L(n, 62), 0.25 + (j > 5 ? 0.06 : 0)); if (j > 3) note('bell', B.far, t + d + 0.09, L(n, 74) > 95 ? L(n, 62) : L(n, 74), 0.07, { low: 1 }); }); note('warm', B.far, t + 0.24, L(0, 57), 0.13); note('warm', B.far, t + 0.62, L(2, 57), 0.12); },
    /* All six of a set: one after another they light up, then all sing together. */
    set(a, t, L) { duck(0.35, 1.5, 0.6); [0, 1, 2, 3, 4, 5].forEach((n, j) => { note('glass', B.place[[0, 1, 2, 2, 3, 4][j]], t + j * STEP, L(n, 62), 0.18); note('knock', B.fx, t + j * STEP, L(n, 62), 0.08, { low: 1 }); }); const T = t + STEP * 7; note('swell', B.far, T - 0.42, 0, 0.1, { rate: 2.4 }); note('kick', B.fx, T, 0, 0.32); [0, 2, 4, 5].forEach((n, j) => note('warm', B.place[[2, 1, 3, 2][j]], T + j * 0.012, L(n, 57), 0.15)); [6, 7, 9].forEach((n, j) => note('bell', B.far, T + 0.08 + j * 0.1, L(n, 67), 0.11)); },
    /* A heart: it beats twice and is yours. */
    heart(a, t, L) { note('heart', B.fx, t, 0, 0.36); note('heart', B.fx, t + 0.2, 0, 0.3, { rate: 1.12 }); note('warm', B.fx, t, L(0, 57), 0.17, { dur: 0.13, rel: 0.05 }); note('warm', B.far, t + 0.2, L(2, 57), 0.21); note('keys', B.far, t + 0.2, L(4, 62), 0.15); note('bell', B.far, t + 0.33, L(6, 67), 0.1); },
    /* One more chance: everything holds its breath, two heartbeats, and you are back. The number is how many seconds until you run again (1.2 without). */
    goOn(s, t, L) { if (closed) { closed = false; FX.closing(true, t + 0.01, L); rank = 2; } const d = hold(+s || 1.2, 0.6, 3), T = t + d; cutT = -9; duck(0.12, d, 0.12, 0.06); note('swell', B.far, t + Math.max(0, d - 1.05), 0, 0.24, { rate: 1 / Math.min(1, d) }); [0, 1, 2, 3].forEach(j => note('glass', B.place[[0, 4, 1, 3][j]], t + j * d * 0.2, L(j * 2, 62), 0.09 + j * 0.025)); note('heart', B.fx, t + d * 0.4, 0, 0.3); note('heart', B.fx, t + d * 0.75, 0, 0.4, { rate: 1.06 });
      note('kick', B.fx, T, 0, 0.42); note('whoosh', B.far, T - 0.06, 0, 0.18, { rate: 1.4 }); [0, 2, 4].forEach((n, j) => note('keys', B.far, T + j * 0.012, L(n, 62), 0.2)); note('warm', B.fx, T, L(0, 57), 0.17); },
    // ----- the king of shadows -----
    /* He comes: three heavy steps, each nearer, and then he opens his eyes and speaks. */
    king(a, t) { duck(0.22, 1.3, 0.6); [0, 0.36, 0.72].forEach((d, j) => { note('slam', B.far, t + d, 0, 0.13 + j * 0.06, { rate: 0.85 }); note('warm', B.fx, t + d, [59, 59, 54][j], 0.18 + j * 0.05, { dur: 0.24, rel: 0.06 }); }); note('growl', B.far, t + 0.76, 0, 0.3, { rate: 0.6 }); note('growl', B.fx, t + 0.8, 0, 0.24, { rate: 1 }); [47, 54, 59, 62].forEach((m, j) => note('warm', B.place[[2, 1, 3, 2][j]], t + 0.74, m, 0.14)); },
    long(a, t) { duck(0.3, 1.0, 0.5); note('growl', B.far, t, 0, 0.34, { rate: 0.5 }); note('whoosh', B.fxL, t + 0.05, 0, 0.22, { rate: 0.6 }); note('whoosh', B.fxR, t + 0.42, 0, 0.22, { rate: 0.75 }); [0, 0.16, 0.3, 0.42, 0.52].forEach((d, j) => note('tom', B.place[j], t + 0.35 + d, 0, 0.2 + j * 0.03, { rate: 0.65 + j * 0.07 })); note('growl', B.far, t + 0.95, 0, 0.36, { rate: 0.72 }); },
    longLoop(a, t, L) { duck(0.3, 0.3, 0.3); note('slam', B.fx, t, 0, 0.5, { rate: 1.1 }); note('crack', B.fx, t, 0, 0.2, { rate: 0.8 }); note('growl', B.far, t + 0.06, 0, 0.3, { rate: 1.5 }); note('swell', B.far, t + 0.1, 0, 0.2, { rate: 1.6 }); }, // it bit itself: a breath before it goes off
    kingSpit(a, t) { const b = spot(a); note('burp', b, t, 0, 0.36, { rate: 0.8 }); note('splat', b, t + 0.12, 0, 0.32, { rate: 1.1 }); note('peep', b, t + 0.13, 0, 0.2, { rate: 0.9, low: 1 }); },
    /* You hurt him. hp: how much he has left, so the note climbs with every hit. */
    kingHit(hp, t, L) { const h = hold(6 - ((hp && hp.hp) || +hp || 0), 1, 6); duck(0.5, 0.15, 0.25); note('slam', B.fx, t, 0, 0.4, { rate: 1.05 }); note('growl', B.far, t + 0.05, 0, 0.2, { rate: 1 + h * 0.08 }); note('clang', B.far, t, L(h - 1, 57), 0.14); note('keys', B.fx, t + 0.05, L(h, 62), 0.26); note('bell', B.far, t + 0.1, L(h + 2, 67), 0.13); },
    /* He bursts. A deep fall, a hush, coins raining down, and one warm wide chord. */
    kingDown(a, t, L) { duck(0.12, 1.4, 0.6); note('slam', B.fx, t, 0, 0.5, { rate: 0.8 }); note('blast', B.far, t + 0.03, 0, 0.3, { rate: 0.8 }); note('growl', B.far, t + 0.04, 0, 0.18, { rate: 0.7 }); note('splat', B.fxL, t + 0.16, 0, 0.24, { rate: 0.8 }); note('splat', B.fxR, t + 0.27, 0, 0.18, { rate: 1.1 });
      [9, 7, 8, 5, 6, 4].forEach((n, j) => note('bell', B.place[[4, 0, 3, 1, 4, 0][j]], t + 0.42 + j * 0.065, L(n, 67), 0.09, { low: 1 })); const T = t + 0.86; note('kick', B.fx, T, 0, 0.36); [50, 57, 66].forEach((m, j) => note('warm', B.place[1 + j], T + j * 0.012, m, 0.17)); [69, 74, 78].forEach((m, j) => note('keys', B.far, T + j * 0.09, m, 0.2)); note('bell', B.far, T + 0.27, 90, 0.09); },
    /* He gives up and sinks away. */
    kingGone(a, t) { note('sigh', B.far, t, 0, 0.26, { rate: 0.6 }); note('boom', B.far, t + 0.3, 0, 0.2, { rate: 0.8 }); },
    both(a, t, L) { run('bell', B.far, t + 0.12, [5, 7, 9], 0.06, 0.13, n => L(n, 67)); }, // a second boost on top of the first
    orbEnd(k, t, L) { if (k === 'hole') return void note('whoosh', B.fx, t, 0, 0.07, { rate: 1.2 }); if (k === 'gun') return [4, 2, 1].forEach((n, j) => note('blub', B.far, t + j * 0.09, L(n, 62), 0.22 - j * 0.04)); note('whoosh', B.fx, t, 0, 0.1, { rate: 1.2 }); [4, 2, 1].forEach((n, j) => note('keys', B.far, t + j * 0.08, L(n), 0.15 - j * 0.02)); },
    magnet(a, t, L) { note('swell', B.far, t, 0, 0.13, { rate: 2.4 }); run('mal', B.fx, t, [0, 2, 4, 7], 0.05, 0.24, n => L(n, 62)); note('bell', B.far, t + 0.2, L(9, 67), 0.13); },
    guard(a, t, L) { note('tom', B.fx, t, 0, 0.32, { rate: 0.8 }); note('keys', B.far, t, L(0, 55), 0.24); note('bell', B.far, t + 0.07, L(4, 67), 0.15); },
    // ----- the road -----
    through(a, t, L) { note('whoosh', B.fx, t, 0, 0.14, { rate: 1.7 }); note('keys', B.fx, t + 0.02, L(3), 0.17); note('keys', B.fx, t + 0.075, L(5), 0.17); },
    warn(a, t, L) { [0, 0.13].forEach((d, j) => note('mal', B.fx, t + d, L(j, 55), 0.3)); },
    boom(a, t) { note('boom', spot(a), t, 0, 0.5, { rate: 0.95 + rnd() * 0.1 }); note('splat', B.fx, t, 0, 0.18, { rate: 0.8 }); },
    fan(a, t) { for (let j = 0; j < 4; j++) note('flick', j & 1 ? B.fxR : B.fxL, t + j * 0.05, 0, 0.17, { rate: 0.75 + j * 0.08 }); note('whoosh', B.fx, t, 0, 0.16, { rate: 1.4 }); },
    wave(n, t, L) { note('whoosh', B.far, t, 0, 0.12, { rate: 0.95 }); note('keys', B.fx, t, L(0, 55), 0.18); note('keys', B.fx, t + STEP, L(2, 55), 0.15); },
    star(m, t, L) { const a = Math.min(9, m || 1); [0, 1, 2, 4].forEach((d, j) => note(j > 1 ? 'bell' : 'keys', B.far, t + j * 0.055, L(2 + (a >> 1) + d, 67), j > 1 ? 0.14 : 0.2)); },
    start(a, t, L) { cutT = -9; closed = false; closeOff(0.1); note('whoosh', B.far, t, 0, 0.18, { rate: 1.1 }); run('keys', B.far, t, [0, 2, 4, 6], 0.06, 0.19, n => L(n, 62)); note('kick', B.fx, t, 0, 0.3); },
    /* The menus: your character jumps out of the picture, the next one lands. poke: a tiny voice for each, a little different every time. scrollTick: hardly there. */
    hopOut(a, t, L) { note('dash', B.fx, t, 0, 0.13, { rate: 1.5 }); [1, 3].forEach((n, j) => note('blub', B.fx, t + j * 0.055, L(n, 60), 0.19 - j * 0.04)); },
    hopIn(a, t, L) { note('tom', B.fx, t, 0, 0.26); note('splat', B.fx, t, 0, 0.13, { rate: 1.4 }); note('mal', B.fx, t + 0.01, L(1, 57), 0.24); note('blub', B.fx, t + 0.09, L(3, 60), 0.13, { low: 1 }); },
    poke(a, t, L) { const k = a && a.pal || a, o = [0, 2, 1, 3][pokeN++ % 4]; for (const [x, v, m, d] of VOICE[k] || VOICE.dot) note(x, B.fx, t + d, m > 9 ? L(o, m) : 0, v, { rate: m > 9 ? 1 : m * up12(o), dur: 0.2, rel: 0.04 }); },
    scrollTick(a, t) { note('tick', B.dry, t, 74, 0.05, { low: 1 }); },
    count(n, t, L) { if (n > 0) { note('keys', B.fx, t, L(3 - Math.min(3, n) + 1, 62), 0.22); note('tick', B.fx, t, 79, 0.12); } else { [2, 4, 6].forEach(k => note('keys', B.far, t, L(k, 62), 0.18)); note('kick', B.fx, t, 0, 0.36); } },
    best(a, t, L) { if (closeAt) { closeOff(0.05); note('open', B.far, t + STEP * 4, 0, 0.13, { rate: 0.6 }); [0, 2, 4].forEach((n, j) => note('warm', B.place[1 + j], t + STEP * 4, L(n, 57), 0.15)); } duck(0.5, 1.0, 0.4); [0, 1, 2, 3, 4, 5, 6].forEach((n, j) => note('keys', B.far, t + j * STEP / 2, L(n, 67), 0.16 + j * 0.008)); [4, 6, 8].forEach((n, j) => note('bell', B.far, t + STEP * 4 + j * 0.02, L(n, 67), 0.13)); note('kick', B.fx, t + STEP * 4, 0, 0.32); },
    unlock(a, t, L) { duck(0.45, 1.2, 0.4); note('swell', B.far, t, 0, 0.1, { rate: 2 }); [0, 2, 4, 3, 5, 7].forEach((n, j) => note('bell', B.far, t + j * STEP, L(n, 69), 0.15)); [0, 2, 3, 4].forEach((n, j) => note('keys', B.far, t + STEP * 6 + j * 0.018, L(n, 57), 0.16)); note('bell', B.far, t + STEP * 6, L(8, 69), 0.14); note('boom', B.fx, t + STEP * 6, 0, 0.18); },
    // ----- your characters -----
    /* It is yours: the coins go down, one warm yes. */
    buy(a, t, L) { duck(0.6, 0.4, 0.4); [7, 6, 4].forEach((n, j) => note('bell', j & 1 ? B.fxR : B.fxL, t + j * 0.045, L(n, 72), 0.1)); note('kick', B.fx, t + 0.17, 0, 0.26); [0, 2, 4].forEach((n, j) => note('keys', B.far, t + 0.17 + j * 0.012, L(n, 62), 0.18)); note('warm', B.far, t + 0.17, L(1, 57), 0.12); },
    /* One step of a bar, 1 to 5: always one note higher. */
    step(n, t, L) { const a = hold(n || 1, 1, 9); note('knock', B.fx, t, L(a - 1, 62), 0.2); note('keys', B.far, t + 0.012, L(a + 1, 62), 0.2); note('tick', B.dry, t, 84, 0.1); if (a > 4) note('bell', B.far, t + 0.07, L(a + 3, 67), 0.12); },
    /* A new form, 1 to 3: it draws breath, swells and is there. */
    grow(n, t, L) { const a = hold(n || 1, 1, 3), T = t + 0.34; duck(0.5, 0.9, 0.5); note('swell', B.far, t, 0, 0.14, { rate: 2.7 }); for (let j = 0; j < 4; j++) note('keys', B.far, t + j * 0.08, L(j + a - 1, 57), 0.13 + j * 0.02); note('tom', B.fx, T, 0, 0.22, { rate: 0.8 }); [0, 2, 3 + a].forEach((n, j) => note('warm', B.place[1 + j], T, L(n, 57), 0.15)); for (let j = 0; j < a; j++) note('bell', B.far, T + 0.07 + j * 0.09, L(5 + a + j, 67), 0.11); },
    /* The blow lands in the picture of the end; what you are made of answers. a.pal: who you are. Without it only something that comes to lie. */
    land(a, t, L) { const k = a && a.pal; if (/^(water|slime|sad|dot|happy|mercury)$/.test(k)) note('splat', B.fx, t + 0.01, 0, 0.3, { rate: k === 'mercury' ? 1.3 : k === 'slime' ? 0.75 : 0.95 }); else if (/^(stone|wood|ice|diamond)$/.test(k)) note('crack', B.fx, t + 0.01, 0, 0.24, { rate: { stone: 0.6, wood: 0.85, ice: 1.2, diamond: 1.4 }[k] }); else if (k === 'iron' || k === 'gilt') note('clang', B.far, t + 0.01, L(k === 'iron' ? 0 : 4, 57), 0.16); else if (k) note('whoosh', B.fx, t, 0, 0.18, { rate: 0.9 }); note('slam', B.fx, t, 0, 0.32, { rate: 1.45 }); note('knock', B.fx, t, L(0, 55), 0.3); note('flick', B.fx, t + 0.02, 0, 0.1, { rate: 0.7 }); },
    // ----- fingers on the menus -----
    tap(a, t, L) { note('tick', B.dry, t, 81 + side++ % 2, 0.26); note('mal', B.dry, t, L(4), 0.14); },
    back(a, t, L) { note('tick', B.dry, t, 76, 0.22); note('mal', B.dry, t, L(2), 0.14); note('mal', B.dry, t + 0.06, L(0), 0.12); },
    toggle(on, t, L) { note('tick', B.dry, t, on ? 84 : 77, 0.22); note('mal', B.dry, t, L(on ? 2 : 4), 0.16); note('mal', B.dry, t + 0.07, L(on ? 4 : 2), 0.16); },
    slide(a, t) { note('slice', B.dry, t, 0, 0.18, { rate: 0.97 + rnd() * 0.06 }); note('tick', B.dry, t + 0.05, 79, 0.12); },
    score(a, t, L) { n0 = t - (fxT.scoreLast || 0) > 0.35 ? 0 : n0 + 1; fxT.scoreLast = t; note('tick', B.dry, t, 79 + Math.min(10, n0 / 3 | 0), 0.2, { low: 1 }); if (n0 % 4 === 0) note('mal', B.dry, t, L(2 + climb(n0 / 4 | 0)), 0.1, { low: 1 }); },
  };
  const LEVEL = { cast: 1.8, send: 1.6, near: 1.9, fan: 2.4, zap: 1.7, coin: 1.35, offer: 1.3, ready: 1.3, aim: 1.25, tap: 1.4, back: 1.2, toggle: 1.2, slide: 1.8, score: 1.5, levelUp: 1, bounce: 1.3, shot: 1.2 }, RANK = { dbl: 2, dblEnd: 2, closing: 2, holeOut: 2, reveal: 2, bubble: 0, scrollTick: 0, hit: 3, crash: 2, power: 2, orb: 2, saved: 2, best: 2, unlock: 2, levelUp: 2, level: 2, grow: 2, buy: 2, gem: 2, goalDone: 2, giftOpen: 2, treasure: 2, set: 2, goOn: 2, king: 2, kingHit: 2, kingDown: 2, giant: 2, gulped: 2, burp: 2, spit: 0, bite: 1, coin: 0, tired: 0 }, GAP = { hookOn: 0.05, carHit: 0.05, carGo: 0.04, flat: 0.1, turnBack: 0.5, bubble: 0, cast: 0.1, grab: 0.08, spring: 0.1, stomp: 0.1, send: 0.05, gulp: 0, holeOut: 0.3, dbl: 0.5, dblEnd: 0.5, closing: 0.5, reveal: 0.1, scrollTick: 0.04, poke: 0.07, bite: 0.09, mine: 0.06, strike: 0.07, rift: 0.1, drown: 0.06, burst: 0.08, spout: 0.15, event: 1, peril: 0.2, giant: 1, gulped: 0.5, burp: 0.5, gust: 0.12, bonk: 0.05, kingHit: 0.08, near: 0.06, pop: 0, coin: 0, crash: 0, lock: 0.09, zap: 0.08, tired: 0.12, boom: 0.07, warn: 0.08, aim: 0.1, leap: 0.06, spit: 0.05, breathe: 0.12, shut: 0.12, bounce: 0.05, shot: 0.05, laugh: 0.1, step: 0.05, levelUp: 0.5, level: 0.5, hit: 0.3 };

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
    get info() { const t = ac ? ac.currentTime : 0; return { live: live.filter(v => v.t <= t && v.end > t && !v.gone).length, peakLive, made, ready: Object.keys(bank).length, of: ORDER.length, baked: hand ? [...baked.values()].filter(v => v).length : baked.size - wish.length, wish: hand ? [...baked.values()].filter(v => !v).length : wish.length, far: !!hand, lite, e, i, pos, thin, mood, lv, boss, dg, chord: Object.keys(CH).find(k => CH[k] === cur) }; },
    /** Call from a touch. A test may hand in its own (offline) context. */
    start(ctx) {
      off = false; if (ac) { wake(); to(B.all.gain, 1, 0.03); return; }
      const A = window.AudioContext || window.webkitAudioContext; if (!ctx && !A) return;
      // 'interactive' gives a phone a buffer of a few milliseconds, and one late moment is a crackle. 45 ms forgives that and still feels at once
      try { ac = ctx || new A({ latencyHint: 0.045, sampleRate: SR }); } catch (x) { try { ac = new A(); } catch (y) { ac = null; return; } }
      test = !!ctx; desk(); if (test) { if (hand !== false) fire(); while (work(50)); } else { seed = (Math.random() * 4294967296) >>> 0; wake(); } },
    suspend() { if (!ac || off) return; off = true; to(B.all.gain, 0, 0.012); setTimeout(() => { if (off) ac.suspend().catch(() => {}); }, 70); },
    resume() { if (ac) this.start(); },
    tick(s) {
      if (s) st = s; if (st.scene === 'menu' || st.scene === 'over') playT = 0, begun = again; const kb = typeof st.boss === 'number' ? hold(st.boss, 0, 1) : -1; if (kb <= 0) kingOver = false; if (kb < 0 && st.scene === 'play') kingOn = false; boss = st.scene !== 'play' && st.scene !== 'pause' ? -1 : kb >= 0 && (kingOn || kb > 0 && !kingOver) ? kb : -1; if (hand === null) hire(); if (!hand) work(st.scene !== 'play' ? 3 : 1.2); else if (handT < 6) { handT += Math.min(0.05, performance.now() / 1000 - tickT); if (handT >= 6 && some()) fire(); } /* it never answered */ tickT = performance.now() / 1000; if (!ac || off) return; health(); if (ac.state !== 'running' && !test) return;
      const now = ac.currentTime, dt = Math.min(0.5, Math.max(0, now - lastT)); lastT = now;
      if (st.scene === 'play') playT += dt; const goal = st.level === undefined ? Math.min(9, Math.max(1, st.mult || 1)) - 1 + 2 * Math.min(1, Math.max(0, st.heat || 0)) : HEAT[hold((st.level | 0) - 1, 0, 8)] + 0.5 * hold(+st.prog || 0, 0, 1); e += (goal - e) * (1 - Math.exp(-dt / 0.7)); const d = hold(+st.danger || 0, 0, 1); dg += (d - dg) * (1 - Math.exp(-dt / (d > dg ? 0.25 : 0.9))); const h = st.scene === 'play' ? hold(+st.hot || 0, 0, 1) : st.scene === 'pause' ? hd : 0; hd += (h - hd) * (1 - Math.exp(-dt / (h > hd ? 0.2 : 0.6)));
      if (!next) next = now + 0.06; else if (next < now) { const miss = Math.ceil((now + 0.02 - next) / STEP), a = i + miss; next += miss * STEP; if (a >= 16) { fresh = true; pos += ((a >> 4) - 1) * (half() ? 0.5 : 1); } i = a % 16; if (i && a >= 16) { faders(); bar(next); } } // very late: stay on the grid, drop what was missed
      changes(); faders();
      while (next < now + AHEAD) { snaps.push({ next, i, pos, bars, slot, fresh, vary, cur, pad, thin, back, sec }); if (snaps.length > 8) snaps.shift(); if (S.music) step(next); else { fresh = true; if (i === 0) bar(next); } next += STEP; i = (i + 1) % 16; if (i === 0) { changes(); faders(); } }
      sweep(now); trim(now); },
    fx(name, arg) {
      if (name === 'start') { playT = 0; begun = again = kingOn = kingOver = false; anew = true; } else if (name === 'level') begun = true; else if (name === 'goOn') begun = again = true; else if (name === 'king') { kingOn = true; kingOver = false; } else if (name === 'kingDown' || name === 'kingGone') { kingOn = false; kingOver = true; } // the music follows these also when effects are off
      if (!ac || off || !S.sound || !FX[name] || ac.state !== 'running' && !test) return; const now = test ? ac.currentTime : performance.now() / 1000, g = GAP[name] === undefined ? 0.035 : GAP[name]; if (now - (fxT[name] === undefined ? -1 : fxT[name]) < g) return; fxT[name] = now;
      const t = ac.currentTime + 0.002; if (t - cutT < 0.5 && !/^(hit|tap|back|start|toggle|slide|goOn)$/.test(name)) return; // the crash is alone
      let n = 0; for (const v of live) if (!v.music && v.t <= t && v.end > t) n++; const c = chordAt(t + 0.03); rank = RANK[name] === undefined ? 1 : RANK[name]; gain = (LEVEL[name] || 1) * (rank > 2 ? 1 : 1 / Math.sqrt(1 + n / 7)); FX[name](arg, t, (n, from = 67) => ladder(c, n, from)); gain = 1; rank = 1; },
  };
  return me;
};
const Snd = Sound_();
