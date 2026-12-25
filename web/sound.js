"use strict";
/* All music and effects. Instruments are drawn once into small buffers (in slices, from the first frames on), so a note costs two nodes.
   D major, 116 bpm. tick() writes notes about 0.2 s ahead; layers are buses whose level glides, so a change of scene or universe is heard at once. */
const Snd = (() => {
  const RATE = 32000, STEP = 60 / 116 / 4, AHEAD = 0.2, CAP = 40, W = 6.283185307, LONG = 2;
  const sm = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, hz = m => 440 * Math.pow(2, (m - 69) / 12);
  let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, chance = p => rnd() < p, any = a => a[Math.floor(rnd() * a.length)];

  // ---------- instruments: name -> [seconds, base note, maker of the per-sample function, options] ----------
  const SIN = new Float32Array(4097), EXP = new Float32Array(4098); for (let i = 0; i <= 4097; i++) { if (i < 4097) SIN[i] = Math.sin(W * i / 4096); EXP[i] = Math.exp(-i / 256); }
  const sin = p => { p = (p - Math.floor(p)) * 4096; const i = p | 0; return SIN[i] + (SIN[i + 1] - SIN[i]) * (p - i); }, exp = x => { x *= -256; if (x >= 4096) return 0; const i = x | 0; return EXP[i] + (EXP[i + 1] - EXP[i]) * (x - i); }; // p in turns, x <= 0
  const nz = () => Math.random() * 2 - 1;
  const band = (q = 0.7) => { let lo = 0, bd = 0; return (x, f, kind) => { const k = 2 * Math.sin(Math.PI * Math.min(f, RATE / 6.5) / RATE); lo += k * bd; const hi = x - lo - bd / q; bd += k * hi; return kind === 'hi' ? hi : kind === 'lo' ? lo : bd / q; }; }; // state variable filter
  const up = (t, a) => t < a ? 0.5 - 0.5 * Math.cos(Math.PI * t / a) : 1; // soft attack
  const keysOf = m => { const f = hz(m), k = Math.pow(440 / f, 0.35); return t => up(t, 0.004) * (sin(f * t + 0.18 * exp(-t / 0.16) * sin(f * t)) * exp(-t / (0.62 * k)) + 0.12 * sin(4 * f * t) * exp(-t / 0.05)); };
  const malletOf = m => { const f = hz(m); return t => up(t, 0.003) * (sin(f * t) * exp(-t / 0.13) + 0.3 * sin(2 * f * t) * exp(-t / 0.07) + 0.13 * sin(3 * f * t) * exp(-t / 0.04)); };
  const bellOf = m => { const f = hz(m); return t => up(t, 0.003) * (sin(f * t) * exp(-t / 0.75) + 0.34 * sin(2.003 * f * t) * exp(-t / 0.42) + 0.2 * sin(3.01 * f * t) * exp(-t / 0.2) + 0.1 * sin(5.42 * f * t) * exp(-t / 0.07)); };
  const drum = (f0, f1, fall, d, dirt, a = 0.003) => () => { let p = 0; return t => { p += (f1 + (f0 - f1) * exp(-t / fall)) / RATE; return up(t, a) * Math.tanh(dirt * (sin(p) + 0.22 * sin(2 * p))) * exp(-t / d); }; };
  const table = (harm) => { const T = new Float32Array(2049); for (let i = 0; i <= 2048; i++) for (let h = 1; h < harm.length; h++) if (harm[h]) T[i] += harm[h] * sin(h * i / 2048 + h * h * 0.7); return p => { p = (p - Math.floor(p)) * 2048; const i = p | 0; return T[i] + (T[i + 1] - T[i]) * (p - i); }; };
  const DEF = {
    kick: [0.42, 0, drum(150, 50, 0.028, 0.12, 1.3)], thud: [0.8, 0, drum(130, 41, 0.045, 0.24, 2.4)], tom: [0.35, 50, drum(210, hz(50), 0.03, 0.1, 1.1)], boom: [1.3, 0, drum(120, 36, 0.09, 0.36, 2, 0.008)],
    hat: [0.09, 0, () => { const b = band(0.9); return t => up(t, 0.002) * b(nz(), 8200, 'hi') * exp(-t / 0.018); }], open: [0.32, 0, () => { const b = band(0.9); return t => up(t, 0.004) * b(nz(), 7600, 'hi') * exp(-t / 0.08); }],
    shake: [0.12, 0, () => { const b = band(1.4); return t => up(t, 0.022) * b(nz(), 5200) * exp(-t / 0.028); }],
    clap: [0.3, 0, () => { const b = band(1.3), c = band(0.7); return t => { const k = t < 0.024 ? 0.6 * exp(-(t % 0.012) / 0.005) : exp(-(t - 0.024) / 0.065); return up(t, 0.002) * c(b(nz(), 1500), 3600, 'lo') * k; }; }],
    keys1: [1.6, 57, () => keysOf(57)], keys2: [1.3, 71, () => keysOf(71)], keys3: [1, 85, () => keysOf(85)],
    mal1: [0.7, 62, () => malletOf(62)], mal2: [0.6, 78, () => malletOf(78)],
    bell1: [2.1, 74, () => bellOf(74)], bell2: [1.6, 88, () => bellOf(88)],
    bass: [1.5, 38, () => { const f = hz(38), A = [0.8, 0.8, 0.6, 0.4, 0.26, 0.16]; return t => { let s = 0; for (let h = 0; h < 6; h++) s += A[h] * sin(f * (h + 1) * t) * exp(-t * (0.9 + h * 1.5)); return up(t, 0.007) * s; }; }],
    fat: [1.7, 38, () => { const f = hz(38); return t => up(t, 0.009) * Math.tanh(2.6 * exp(-t * 0.8) * (sin(f * t) + 0.5 * sin(f * 1.004 * t * 2) + 0.35 * sin(f * 3 * t))) * exp(-t * 0.9); }],
    pad: [2, 62, c => { const T = table([0, 1, 0.5, 0.36, 0.2, 0.15, 0.09, 0.07, 0.05, 0.03]), f = hz(62), F = (c ? [-1.5, 0.5, 2] : [-2, -0.5, 1.5]).map(d => Math.round((f + d) * 2) / 2), P = [0.1, 0.43, 0.77].map(x => x + c * 0.21); return t => T(P[0] + F[0] * t) + T(P[1] + F[1] * t) + T(P[2] + F[2] * t); }, { ch: 2, loop: 1, rate: 22050 }],
    lead: [1, 69, () => { const T = table([0, 1, 0.22, 0.16, 0.05, 0.05]); return t => T(440 * t + 0.2 * sin(5 * t)) * (0.92 + 0.08 * sin(5 * t)); }, { loop: 1 }],
    tick: [0.07, 84, () => t => up(t, 0.0015) * (sin(hz(84) * t) + 0.35 * sin(hz(84) * 2.7 * t) * exp(-t / 0.004)) * exp(-t / 0.011)],
    flick: [0.12, 0, () => { const b = band(2.2); return t => b(nz(), 2600 + 26000 * t) * up(t, 0.02) * exp(-t / 0.022); }],
    slice: [0.2, 0, () => { const b = band(2.6); return t => b(nz(), 1500 + 3600 * sm(t, 0, 0.12)) * up(t, 0.05) * exp(-t / 0.045); }],
    whoosh: [0.7, 0, () => { const b = band(1.6); return t => b(nz(), 500 + 2100 * Math.sin(Math.PI * t / 0.7)) * Math.pow(Math.sin(Math.PI * t / 0.7), 2); }],
    swell: [1.05, 0, () => { const b = band(1.1); return t => b(nz(), 900 + 3400 * t * t) * Math.pow(t / 1.0, 2.4) * (t > 1 ? Math.max(0, 1 - (t - 1) / 0.05) : 1); }],
    crack: [0.3, 0, () => { const b = band(5), at = [0, 0.017, 0.041, 0.058, 0.1], fs = [3100, 4300, 3700, 4900, 4100]; return t => { let k = 0, f = 3100; for (let i = 0; i < 5; i++) if (t >= at[i]) { k = up(t - at[i], 0.001) * exp(-(t - at[i]) / 0.012) * (1 - i * 0.16); f = fs[i]; } return b(nz(), f) * k; }; }],
    crunch: [0.4, 0, () => { const b = band(1), d = drum(170, 55, 0.05, 0.12, 2.2)(); let h = 0; return (t, i) => { if (i % 22 === 0) h = nz(); return d(t) * 0.8 + 0.55 * b(h, 1000, 'lo') * up(t, 0.004) * exp(-t / 0.05); }; }],
    blast: [1.5, 0, () => { const b = band(0.7), d = drum(140, 38, 0.1, 0.4, 2.2, 0.006)(); return t => d(t) + 0.8 * b(nz(), 300 + 2600 * exp(-t / 0.16), 'lo') * up(t, 0.006) * exp(-t / 0.3); }],
    rkeys: ['keys2', 0.78], rbell: ['bell1', 1.0], rmal: ['mal1', 0.2], // the same, played backwards
  };
  const SETS = { keys: ['keys1', 'keys2', 'keys3'], mal: ['mal1', 'mal2'], bell: ['bell1', 'bell2'] };
  const bank = {}, jobs = {};
  function* draw(name) {
    const d = DEF[name];
    if (typeof d[0] === 'string') { const src = need(d[0]), n = Math.floor(d[1] * RATE), a = src.data[0], q = new Float32Array(n); for (let i = 0; i < n; i++) q[i] = a[n - 1 - i] * Math.min(1, i / (n * 0.3)) * Math.min(1, (n - 1 - i) / 120); return finish(name, [q], DEF[d[0]][1], RATE); }
    const o = d[3] || {}, r = o.rate || RATE, n = Math.floor(d[0] * r), out = [];
    for (let c = 0; c < (o.ch || 1); c++) { const f = d[2](c), q = new Float32Array(n), end = o.loop ? 0 : Math.min(n >> 2, Math.floor(r * 0.06)); for (let i = 0; i < n; i++) { q[i] = f(i / r, i); if (end && i > n - end) q[i] *= (n - 1 - i) / end; if ((i & 511) === 511) yield; } out.push(q); }
    return finish(name, out, d[1], r, o.loop);
  }
  function finish(name, data, base, rate, loop) { let top = 0; for (const q of data) for (let i = 0; i < q.length; i++) top = Math.max(top, Math.abs(q[i])); const buf = new AudioBuffer({ length: data[0].length, numberOfChannels: data.length, sampleRate: rate }); data.forEach((q, c) => { for (let i = 0; i < q.length; i++) q[i] /= top; buf.copyToChannel(q, c); }); delete jobs[name]; return bank[name] = { buf, base, data: /^(keys2|bell1|mal1)$/.test(name) ? data : null, loop: !!loop, len: data[0].length / rate }; }
  function need(name) { if (!bank[name]) { const j = jobs[name] || (jobs[name] = draw(name)); while (!j.next().done); } return bank[name]; }
  let spare = 0; // ms this frame may still spend drawing an instrument that is wanted at once
  function soon(name) { if (spare <= 0 || typeof DEF[name][0] === 'string' && !bank[DEF[name][0]]) return null; const a = performance.now(), j = jobs[name] || (jobs[name] = draw(name)); while (performance.now() - a < spare) if (j.next().done) break; spare -= performance.now() - a; return bank[name] || null; }
  const ORDER = ['tick', 'keys2', 'keys1', 'pad', 'mal1', 'keys3', 'kick', 'bass', 'whoosh', 'hat', 'mal2', 'clap', 'shake', 'flick', 'bell1', 'bell2', 'tom', 'swell', 'open', 'boom', 'slice', 'crack', 'crunch', 'blast', 'thud', 'fat', 'lead', 'rkeys', 'rbell', 'rmal'];
  // the room: two seconds and a half of darkening noise
  let room = null, roomJob = null;
  function* drawRoom(sr) { const n = Math.floor(LONG * sr), out = []; for (let c = 0; c < 2; c++) { const q = new Float32Array(n); let y = 0, z = 0, e = 0, k = 0, g = 0, h = 0; for (let i = 0; i < n; i++) { if (!(i & 31)) { const t = i / sr; k = 0.12 + 0.5 * Math.exp(-t / 0.5); h = Math.min(1, t / 0.012) * Math.exp(-t / 0.5) * (1 - t / LONG); } g += 0.05 * (h - g); y += k * (nz() - y); z += 0.02 * (y - z); q[i] = (y - z) * g; e += q[i] * q[i]; if ((i & 1023) === 1023) yield; } e = 1 / Math.sqrt(e); for (let i = 0; i < n; i++) q[i] *= e; out.push(q); } room = { sr, out }; roomJob = null; }
  function work(ms) { if (room && ac && !verb.buffer) hang(); const end = performance.now() + ms; do { let j = null; for (const n of ORDER) if (!bank[n]) { j = jobs[n] || (jobs[n] = draw(n)); break; } if (!room && (!j || bank.pad)) j = roomJob || (roomJob = drawRoom(ac ? ac.sampleRate : 48000)); if (!j) return false; j.next(); } while (performance.now() < end); return true; }
  function hang() { if (room.sr !== ac.sampleRate) { room = null; return; } const b = ac.createBuffer(2, room.out[0].length, room.sr); room.out.forEach((q, c) => b.copyToChannel(q, c)); verb.normalize = false; verb.buffer = b; }

  // ---------- the desk ----------
  let ac = null, verb, B = null, last = new Map(), live = [], made = 0, peakLive = 0, gain = 1;
  const to = (p, v, tau = 0.12) => { const o = last.get(p); if (o !== undefined && Math.abs(o - v) <= Math.abs(v) * 0.015 + 1e-4) return; last.set(p, v); const t = ac.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tau); };
  const G = (v, ...outs) => { const g = ac.createGain(); g.gain.value = v; outs.forEach(o => g.connect(o)); return g; };
  const P = (x, out) => { if (!ac.createStereoPanner) return out; const p = ac.createStereoPanner(); p.pan.value = x; p.connect(out); return p; };
  function desk() {
    const two = n => { n.channelCount = 2; n.channelCountMode = 'explicit'; return n; }; // a filter whose input flips between mono and stereo starts afresh, and clicks
    const F = (type, f, out) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = 0.5; two(b); b.connect(out); return b; }, C = (th, kn, ra, at, re, out) => { const c = ac.createDynamicsCompressor(); c.threshold.value = th; c.knee.value = kn; c.ratio.value = ra; c.attack.value = at; c.release.value = re; two(c); c.connect(out); return c; };
    const clip = ac.createWaveShaper(), cu = new Float32Array(2049); for (let i = 0; i <= 2048; i++) { const x = i / 1024 - 1, a = Math.abs(x); cu[i] = Math.sign(x) * (a < 0.7 ? a : 0.7 + 0.22 * Math.tanh((a - 0.7) / 0.22)); } clip.curve = cu; clip.connect(ac.destination);
    B = {}; B.all = G(1, clip); const lim = C(-7, 4, 20, 0.002, 0.12, B.all), glue = C(-20, 18, 2.2, 0.012, 0.22, G(0.8, lim)), mix = F('highpass', 30, glue);
    verb = two(ac.createConvolver()); verb.connect(G(0.9, mix));
    B.volT = G(0, mix); B.volR = G(0, mix); B.send = G(0.3, verb); B.volT.connect(B.send); B.volR.connect(B.send2 = G(0.04, verb));
    // ping-pong echo, three sixteenths each way
    const dl = ac.createDelay(1), dr = ac.createDelay(1), fb = G(0.42, dl); two(dl); two(dr); dl.delayTime.value = dr.delayTime.value = STEP * 3; dl.connect(dr); dr.connect(fb); dl.connect(P(-0.85, mix)); dr.connect(P(0.85, mix)); dr.connect(G(0.25, verb)); B.echo = G(0.06, dl); B.volT.connect(B.echo);
    B.duckT = G(1, B.volT); B.duckR = G(1, B.volR); B.lpT = F('lowpass', 9000, B.duckT); B.lpR = F('lowpass', 12000, B.duckR);
    const lfo = ac.createOscillator(); lfo.frequency.value = 0.31; B.sway = G(0, B.lpT.detune); lfo.connect(B.sway); lfo.start(); // the water moves
    B.env = G(1, B.lpT); // reverse breathes this one
    B.pump = G(1, B.env);
    for (const k of ['kick', 'clap', 'perc', 'bass']) B[k] = G(0, k === 'perc' ? P(0.18, B.lpR) : B.lpR); B.fill = G(0.8, B.lpR);
    B.pad = G(0, B.pump); for (const k of ['pluck', 'mel', 'bell', 'lead']) B[k] = G(0, B.env); B.arp = G(0, B.env); B.arpL = P(-0.55, B.arp); B.arpR = P(0.55, B.arp);
    B.vol = G(0, mix); B.fxSend = G(0.22, verb); B.vol.connect(B.fxSend); B.fx = G(1, B.vol); B.far = G(1, B.vol, G(1.6, B.fxSend)); B.fxL = P(-0.45, B.fx); B.fxR = P(0.45, B.fx); B.dry = G(0, mix);  } // dry: buttons

  // one note: a source and a gain. o: dur, rel (cut it), atk, low (may be dropped when busy), rate, off
  function drop(v) { v.s.disconnect(); v.g.disconnect(); }
  function sweep(t) { let j = 0; for (const v of live) if (v.end < t - 0.05) drop(v); else live[j++] = v; live.length = j; peakLive = Math.max(peakLive, j); }
  function note(name, bus, t, midi, vol, o = {}) {
    vol *= gain; if (vol < 0.002) return null; const now = ac.currentTime; t = Math.max(t, now);
    if (live.length >= CAP) { sweep(now); if (live.length >= CAP) { if (o.low) return null; const i = live.findIndex(v => v.low); if (i < 0) return null; const v = live.splice(i, 1)[0]; quiet(v, now, 0.01); setTimeout(() => drop(v), 120); } }
    const set = SETS[name]; if (set) { let b = set[0]; for (const n of set) if (Math.abs(DEF[n][1] - midi) < Math.abs(DEF[b][1] - midi)) b = n; name = b; }
    let k = bank[name]; if (!k && ac.startRendering) k = need(name); if (!k) { k = soon(name); if (!k && set) { const n = set.find(n => bank[n]); k = n && bank[n]; } if (!k) return null; }
    const s = ac.createBufferSource(), g = ac.createGain(), rate = (o.rate || 1) * (midi && k.base ? Math.pow(2, (midi - k.base) / 12) : 1); made += 2;
    s.buffer = k.buf; s.playbackRate.value = rate; s.connect(g); g.connect(bus); let end = t + k.len / rate;
    if (o.atk) { g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(vol, t, o.atk); } else g.gain.setValueAtTime(vol, t);
    if (k.loop) { s.loop = true; s.start(t, rnd() * k.len * 0.9); } else s.start(t);
    const v = { s, g, end, low: !!o.low }; if (o.dur && (k.loop || t + o.dur < end)) quiet(v, t + o.dur, o.rel || 0.04); live.push(v); return v; }
  function quiet(v, t, rel) { v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, rel); v.end = t + rel * 8; try { v.s.stop(v.end); } catch (e) {} }

  // ---------- the piece ----------
  // [bass, pad voicing, notes that always fit (used by the melody lines and every effect)]
  const CH = { G: [31, [59, 62, 66, 69], [7, 9, 11, 2]], A: [33, [59, 61, 64, 69], [9, 11, 1, 4]], Fm: [30, [57, 61, 64, 66], [6, 9, 1, 4]], Bm: [35, [57, 61, 62, 66], [11, 2, 6, 9]], Em: [28, [55, 59, 62, 66], [4, 7, 11, 2]], As: [33, [55, 59, 62, 64], [9, 11, 2, 4]], D: [38, [57, 61, 64, 66], [2, 4, 6, 9]], C: [36, [55, 59, 62, 66], [0, 2, 4, 7]], Gm: [31, [58, 62, 64, 67], [7, 10, 2, 4]], DF: [30, [57, 62, 64, 69], [2, 4, 6, 9]], BA: [33, [57, 62, 66, 71], [11, 2, 6, 9]] };
  const SEC = { A: 'G A Fm Bm G A D D|G A Fm Bm Em As D D', B: 'Em Fm G D Em Bm C As|Em Fm G Bm Em DF C As', C: 'Bm BA G G Em Gm D As|Bm BA G DF Em Gm D As', gold: 'D G D A D G Em A|D G DF A G A D D', over: 'G Gm DF Bm Em As D D|G Gm DF Bm C As D D' };
  for (const k in SEC) SEC[k] = SEC[k].split('|').map(s => s.split(' '));
  const FORM = ['ABAC', 'ACBA', 'BACB', 'AABC'];
  const TUNE = { // two-bar phrases: step, note, length
    A: [[[0, 78, 6], [6, 76, 4], [10, 74, 8], [20, 71, 4], [24, 74, 8]], [[0, 76, 6], [6, 74, 4], [10, 71, 8], [22, 69, 4], [26, 71, 6]], [[4, 74, 4], [8, 76, 4], [12, 78, 10], [26, 81, 6]]],
    B: [[[2, 81, 4], [6, 78, 4], [10, 76, 8], [22, 76, 4], [26, 78, 6]], [[0, 74, 6], [6, 76, 6], [12, 78, 12]], [[2, 78, 4], [6, 76, 4], [10, 74, 6], [16, 71, 12]]],
    C: [[[0, 74, 12], [12, 76, 4], [16, 78, 14]], [[0, 81, 8], [8, 78, 8], [16, 76, 14]], [[6, 71, 6], [12, 74, 12], [26, 76, 6]]] };
  const near = (m, set) => { for (let d = 0; d < 7; d++) { if (set.includes((m + d) % 12)) return m + d; if (set.includes((m - d + 120) % 12)) return m - d; } return m; };
  const ladder = (c, n, from = 60) => { const s = c[2].map(p => { while (p < from) p += 12; while (p >= from + 12) p -= 12; return p; }).sort((a, b) => a - b); return s[((n % 4) + 4) % 4] + 12 * Math.floor(n / 4); };
  const BASS = [[0, 6, 10], [0, 3, 6, 10], [0, 6, 8, 14], [0, 3, 8, 11]], PLUCK = [[2, 5, 10], [3, 6, 11, 14], [2, 6, 9], [6, 8, 13]], ARP = [[0, 1, 2, 3, 4, 3, 2, 1], [0, 2, 1, 3, 2, 4, 3, 5], [0, 3, 1, 4, 2, 5, 3, 1], [4, 3, 2, 1, 2, 3, 5, 3]];

  let st = { scene: 'menu', heat: 0, mult: 1, uni: null, breath: false }, scene = '', uni = null, next = 0, i = 0, pos = 0, bars = 0, e = 0, thin = false, back = false, fresh = true, pads = [], chords = [], cur = CH.G, slot = '', sec = 'A', vary = null, legato = null, lastT = 0, padUni = null, breathAge = 0;
  const UNI = { slow: 1, gold: 1, giant: 1, ice: 1, reverse: 1, space: 1, mirror: 1, ribbon: 1 }, half = () => scene !== 'play' && scene !== 'pause' || uni === 'slow' || uni === 'space';
  const lull = () => scene === 'menu' || scene === 'over';
  Object.assign(UNI, { storm: 1, tiny: 1, hole: 1, beat: 1, beam: 1 });

  /** Where every fader should be now. */
  function faders() {
    const u = lull() ? null : uni, p = scene === 'pause', L = { kick: 0.31, clap: 0.34 * sm(e, 1.4, 3), perc: 0.24 + 0.36 * sm(e, 0.5, 3), bass: 0.26, pad: 0.15 + 0.12 * sm(e, 0.5, 7), pluck: 0.3, arp: 0.27 * sm(e, 2.2, 5), mel: 0.3 * sm(e, 3.6, 5.6), bell: 0.12 * sm(e, 6, 8.5), lead: 0 };
    let f = 6500 + 800 * e, fr = 12000, send = 0.3, echo = 0.07, sway = 0, vol = 0.5 - 0.009 * e;
    if (scene === 'menu') Object.assign(L, { kick: 0, clap: 0, perc: 0, bass: 0.24, pad: 0.21, pluck: 0.34, arp: 0, mel: 0, bell: 0.15 }), f = 5000, send = 0.55, echo = 0.16, vol = 0.33;
    else if (scene === 'over') Object.assign(L, { kick: 0, clap: 0, perc: 0, bass: 0.3, pad: 0.22, pluck: 0.36, arp: 0, mel: 0, bell: 0 }), f = 2300, send = 0.6, echo = 0.14, vol = 0.34;
    else {
      if (thin) L.pad *= 1.7, L.pluck *= 1.15, L.bass *= 0.85, send = 0.5, echo = 0.14, f += 2500, vol = 0.35;
      if (u === 'slow') f = 720, fr = 620, sway = 700, L.kick *= 0.9, L.pad *= 1.8, L.pluck *= 1.6, L.arp = 0.2, L.perc *= 0.5, L.clap = Math.max(L.clap, 0.2), send = 0.55, echo = 0.2, vol = 0.28;
      if (u === 'gold') f = 11000, L.pad *= 0.75, L.arp = 0.2, L.bell = 0.17, L.perc = Math.max(L.perc, 0.3), L.clap = Math.max(L.clap, 0.2), vol = 0.48;
      if (u === 'giant') f = 4200, fr = 8000, L.kick = 0.35, L.bass = 0.28, L.pluck *= 1.1, L.arp *= 0.8, L.pad *= 1.5, L.clap = 0.42, send = 0.36, vol = 0.36;
      if (u === 'ice') f = 12000, L.kick = L.clap = L.perc = 0, L.bass = 0.2, L.pad *= 0.9, L.pluck = 0, L.arp = 0, L.mel = 0, L.bell = 0.3, send = 0.6, echo = 0.22, vol = 0.5;
      if (u === 'reverse') f = 6000, L.kick *= 0.75, L.pluck = 0.4, L.bell = 0.3, L.arp = 0, L.mel *= 0.6, L.pad *= 1.6, L.perc *= 0.6, send = 0.42, echo = 0.12, vol = 0.4;
      if (u === 'space') f = 4200, L.kick = L.clap = L.perc = 0, L.bass = 0.22, L.pad = 0.3, L.pluck = 0.3, L.arp = 0, L.bell = 0.24, L.mel *= 0.8, send = 0.95, echo = 0.34, vol = 0.35;
      if (u === 'mirror') L.arp = 0.24, L.pluck = 0.34, echo = 0.5, send = 0.34, vol = 0.41;
      if (u === 'ribbon') L.lead = 0.17, L.mel = 0, L.pluck *= 0.6, L.arp *= 0.8, L.pad *= 1.3, send = 0.45, echo = 0.16, vol = 0.45;
      if (u === 'storm') f = 3000, fr = 5200, L.kick = 0.34, L.bass = 0.3, L.pad *= 1.5, L.pluck *= 0.8, L.arp = 0, L.clap = Math.max(L.clap, 0.25), send = 0.6, echo = 0.1, vol = 0.42;
      if (u === 'tiny') f = 12000, fr = 12000, L.kick *= 0.35, L.clap = 0, L.bass *= 0.5, L.pad *= 0.6, L.pluck *= 0.5, L.arp = 0.3, L.bell = 0.24, L.mel = 0, send = 0.4, echo = 0.2, vol = 0.5;
      if (u === 'hole') f = 2600, fr = 5000, sway = 900, L.pad *= 1.7, L.arp = 0.22, L.pluck *= 0.9, echo = 0.42, send = 0.5, vol = 0.36;
      if (u === 'beat') f = 9500, L.kick = 0.4, L.clap = 0.36, L.perc = Math.max(L.perc, 0.42), L.bass = 0.34, L.pad *= 0.8, L.arp = 0.2, send = 0.2, echo = 0.06, vol = 0.46;
      if (u === 'beam') f = 2400, sway = 500, L.kick *= 0.5, L.clap = 0, L.perc *= 0.6, L.pad *= 1.8, L.pluck *= 0.9, L.arp = 0, L.bell = 0.22, L.mel *= 0.7, send = 0.75, echo = 0.26, vol = 0.38;
      if (thin) L.kick = L.clap = L.perc = 0;
      if (p) f = 520, fr = 260, vol *= 0.62, sway = 0; }
    const q = scene === 'over' ? 0.06 : u !== padUni ? 0.12 : 0.2; for (const k in L) to(B[k].gain, L[k], thin && L[k] === 0 ? 0.06 : q);
    to(B.lpT.frequency, f, q); to(B.lpR.frequency, fr, q); to(B.send.gain, send, 0.3); to(B.echo.gain, echo, 0.2); to(B.sway.gain, sway, 0.4);
    const m = S.music ? vol : 0; to(B.volT.gain, m, 0.09); to(B.volR.gain, m, 0.09); to(B.vol.gain, S.sound ? 0.38 : 0, 0.04); to(B.dry.gain, S.sound ? 0.42 : 0, 0.04); }

  function chordAt(t) { while (chords.length > 1 && chords[1].t <= t) chords.shift(); return chords.length ? chords[0].c : cur; }
  function bar(t) {
    const u = lull() ? null : uni, k = Math.floor(pos), cyc = Math.floor(k / 32), in8 = k % 8; sec = scene === 'over' ? 'over' : scene === 'menu' ? 'ACAC'[(k >> 3) % 4] : FORM[cyc % 4][(k >> 3) % 4];
    const book = u === 'gold' ? 'gold' : sec, name = SEC[book][(k >> 3) & 1][in8], id = k + book; cur = CH[name];
    if (id !== slot || fresh || !pads.length || pads[0].end < t) { // a new chord: let the old one go under it
      const hold = (half() ? 2 : 1) * 16 * STEP + 0.35, soft = lull() || u === 'space', a = u === 'reverse' ? 0.03 : soft ? 0.38 : 0.13; for (const v of pads) quiet(v, t, soft ? 0.5 : 0.16); pads = [];
      pads = []; cur[1].forEach((m, j) => { const v = note('pad', B.pad, t + (soft ? j * 0.05 : 0), m, 0.5 - j * 0.05, { atk: a, dur: hold, rel: soft ? 0.6 : 0.3 }); if (v) pads.push(v); });
      chords.push({ t, c: cur }); if (chords.length > 6) chords.shift(); slot = id; fresh = !pads.length; }
    if (!vary || in8 % 4 === 0 || !(sec in vary)) vary = { [sec]: 1, bass: any(BASS), pluck: any(PLUCK), arp: any(ARP), oct: chance(0.25), tune: any(TUNE[sec] || TUNE.A), rest: chance(0.3), ghost: any([14, 15, 7, 11]) };
    pos += half() ? 0.5 : 1; bars++; }

  /** Writes one sixteenth. */
  function step(t0) {
    if (i === 0) bar(t0);
    const u = lull() ? null : uni, t = t0 + (i % 2 ? STEP * 0.09 : 0), v = 0.86 + rnd() * 0.14, k = Math.floor(pos - (half() ? 0.5 : 1)), drums = !lull() && !thin && u !== 'ice' && u !== 'space', c = cur;
    if (lull()) { // sparse: a bass note, a slow falling or rising figure, much air
      if (i === 0 && bars % 2) note('bass', B.bass, t, c[0] + (c[0] < 33 ? 12 : 0), 0.7, { dur: 2.2, rel: 0.4 });
      const m = scene === 'menu', at = m ? (bars % 2 ? { 4: 1, 10: 3 } : { 0: 4, 6: 2, 12: 5 }) : (bars % 2 ? { 0: 5, 6: 4, 12: 2 } : { 4: 3 }); if (i in at && (chance(0.8) || i === 0)) note('keys', B.pluck, t + rnd() * 0.012, ladder(c, at[i] + (chance(0.25) ? 1 : 0), m ? 62 : 60), 0.42 + 0.16 * rnd());
      if (m && i === 8 && chance(0.35)) note('bell', B.bell, t, ladder(c, 5 + Math.floor(rnd() * 3), 72), 0.4); return; }

    const beat = i % 4 === 0;
    if (drums) {
      const big = u === 'giant', slow = u === 'slow';
      if (big ? i === 0 || i === 8 || i === 6 && k % 2 : slow ? i === 0 || i === 10 && k % 2 : beat) { note(big ? 'thud' : 'kick', B.kick, t, 0, (i === 0 ? 0.95 : 0.85) * (big && i === 6 ? 0.6 : 1)); dip(t, big ? 0.55 : 0.72); }
      else if (e > 5 && i === vary.ghost && !slow && !big && k % 2) note('kick', B.kick, t, 0, 0.35, { low: 1 });
      if ((slow || big ? i === 8 : i === 4 || i === 12) && (e > 1.4 || u === 'slow' || u === 'gold' || big)) note('clap', B.clap, t, 0, 0.8 * v, { rate: big ? 0.72 : 0.97 + rnd() * 0.06 });
      if (slow ? i % 8 === 4 : i % 4 === 2) note(e > 6 && !slow && !big && i === 10 ? 'open' : 'hat', B.perc, t, 0, 0.62 * v, { low: 1, rate: 0.96 + rnd() * 0.08 });
      if ((e > 2.8 || u === 'gold') && !slow && !big && i % 4 !== 2) note('shake', B.perc, t, 0, (i % 2 ? 0.26 : 0.42) * v, { low: 1 });
      if (k % 8 === 7 && i >= 13 && e > 2 && !slow) note('tom', B.fill, t, 57 - (i - 13) * 3, 0.18 + (i - 13) * 0.04, { low: 1 });
      if (u === 'reverse' && i % 8 === 4) note('swell', B.fill, t + STEP * 4 - 1.0 / 2, 0, 0.11, { rate: 2, low: 1 });
    } else if (thin && !st.breath && !lull() && u !== 'ice' && u !== 'space' && i >= 8) { back = true; if (i % 2 === 0 || i > 12) note('tom', B.fill, t, 45 + (i - 8) * 1.5, 0.12 + (i - 8) * 0.022); if (i > 13) note('clap', B.fill, t, 0, 0.09 + (i - 14) * 0.05); }

    // bass
    const low = c[0] < 33 ? c[0] + 12 : c[0], long = thin || u === 'slow' || u === 'ice' || u === 'space';
    if (long ? i === 0 && (!half() || !(bars % 2) || fresh) : u === 'giant' ? i === 0 || i === 6 || i === 8 || i === 14 : vary.bass.includes(i)) { const at = vary.bass.indexOf(i), five = i && !long && (at === 3 || i === 10 && vary.oct); note(u === 'giant' ? 'fat' : 'bass', B.bass, t, u === 'giant' ? (i === 14 ? low + 7 : low) : five ? low + (at === 3 ? 12 : 7) : low, (i === 0 ? 0.95 : 0.74) * v, { dur: long ? 1.4 : u === 'giant' ? 0.34 : i === 0 ? 0.3 : 0.2, rel: long ? 0.25 : 0.05 }); }

    // storm: thunder far away. tiny: a music box high above. hole: two notes that slide down. beam: a horn over the water
    if (u === 'storm' && i === 0 && k % 2 === 0) note('boom', B.fill, t, 0, 0.2, { rate: 0.6 + 0.15 * rnd(), low: 1 });
    if (u === 'tiny' && i % 2 === 0 && chance(0.8)) note('mal', i & 2 ? B.arpR : B.arpL, t, ladder(c, vary.arp[(i >> 1) % 8] + 4, 79), 0.42 * v, { low: 1 });
    if (u === 'hole' && i % 8 === 4) { note('keys', B.arpL, t, ladder(c, 5, 60), 0.4, { low: 1 }); note('keys', B.arpR, t + STEP, ladder(c, 3, 60), 0.34, { low: 1 }); note('keys', B.arpL, t + STEP * 2, ladder(c, 1, 60), 0.28, { low: 1 }); }
    if (u === 'beam' && i === 0 && k % 2 === 0) note('fat', B.fill, t, low + 12, 0.1, { atk: 0.12, dur: 1.0, rel: 0.3, low: 1 });
    if (u === 'beam' && (i === 4 || i === 12) && chance(0.7)) note('bell', B.bell, t, ladder(c, i === 4 ? 4 : 2, 69), 0.4 * v, { low: 1 });
    // plucks: the hook that is always there
    if (u === 'reverse') { if (i === 0 || i === 6 || i === 10) { const land = t + STEP * 6, m = near([74, 78, 71][(i + k) % 3], c[2]), r = Math.pow(2, (m - 71) / 12); note('rkeys', B.pluck, land - 0.78 / r, m, 0.5); } if (i === 8 && k % 2 === 0) { const m = near(81, c[2]); note('rbell', B.bell, t + STEP * 8 - 1.0 / Math.pow(2, (m - 74) / 12), m, 0.5); } }
    else if (u !== 'ice') { const P2 = u === 'slow' || u === 'space' || thin ? [0, 6, 12] : vary.pluck; if (P2.includes(i) && !(u === 'space' && bars % 2)) note('keys', B.pluck, t, ladder(c, P2.indexOf(i) + (k % 4 === 3 ? 2 : 1) + (vary.oct && i > 8 ? 2 : 0), 60), 0.5 * v); }

    // arpeggio
    const arp = u === 'slow' ? i % 4 === 2 : u === 'gold' || u === 'mirror' ? true : u === 'reverse' || u === 'space' || u === 'ice' || thin ? false : e > 2.3 && (e > 4.4 || i % 2 === 0);
    if (arp) { const n = vary.arp[(half() || e < 4.4 && u !== 'gold' && u !== 'mirror' ? i >> 1 : i) % 8], m = ladder(c, n + (u === 'gold' ? 2 : 0), u === 'gold' ? 72 : 67), a = (i % 4 === 0 ? 0.5 : i % 2 ? 0.3 : 0.4) * v; note('mal', i & 2 ? B.arpR : B.arpL, t, m, a, { low: 1 }); if (u === 'mirror' && i % 2 === 0) note('mal', i & 2 ? B.arpL : B.arpR, t + STEP, m + 12, a * 0.6, { low: 1 }); }

    // bells
    if (u === 'ice') { if ([0, 3, 6, 8, 11, 14].includes(i) && chance(0.86)) note('bell', B.bell, t, ladder(c, vary.arp[(i >> 1) % 8] + 1, 72), (i ? 0.38 : 0.55) * v, { low: i > 0 }); }
    else if (u === 'space') { if ((i === 4 || i === 14) && chance(0.6)) note('bell', B.bell, t, ladder(c, 3 + Math.floor(rnd() * 5), 69), 0.42 * v, { low: 1 }); }
    else if (u === 'gold') { if ([2, 5, 8, 12].includes(i) && k % 2 === 0 || i === 6 && k % 2) note('bell', B.bell, t, ladder(c, [4, 5, 7, 6][(i + k) % 4], 74), 0.36 * v, { low: 1 }); }
    else if (e > 6 && !thin && !u && (i === 0 && k % 4 === 0 || i === 10 && k % 4 === 2)) note('bell', B.bell, t, ladder(c, 6, 74), 0.4, { low: 1 });

    // counter melody, two bars of phrase, sometimes silent
    if (e > 3.6 && !vary.rest && u !== 'ice' && u !== 'ribbon' && u !== 'giant' && !(thin && k % 2)) for (const [s, m, d] of vary.tune) if (s === i + 16 * (k % 2)) note('keys', B.mel, t, d >= 6 ? near(m, c[2]) : near(m, [...c[2], 2, 4, 9]), 0.5 * v), d >= 8 && note('keys', B.mel, t + STEP * 0.12, near(m, c[2]) - 12, 0.2);

    // ribbon: one voice that never lets go
    if (legato && (i === 0 || i === 6 || i === 12 && k % 2 || i === 10 && k % 4 === 1)) { const m = near([74, 78, 76, 81, 78, 73, 71, 76][(k * 2 + (i > 0)) % 8], c[2]), p = legato.s.playbackRate; p.setTargetAtTime(Math.pow(2, (m - 69) / 12), t, 0.045); legato.g.gain.setTargetAtTime(0.42, t, 0.03); legato.g.gain.setTargetAtTime(0.28, t + 0.16, 0.25); legato.until = t; }
  }
  function dip(t, d) { const g = B.pump.gain; g.setTargetAtTime(d, t, 0.012); g.setTargetAtTime(1, t + 0.07, 0.11); }
  function swellBeat(t) { const g = B.env.gain; g.setTargetAtTime(1.15, t, STEP * 3); g.setTargetAtTime(0.22, t + STEP * 7.6, 0.018); } // backwards envelope, twice a bar

  function changes(t) { // t: time of the next note
    const sc = st.scene || 'menu', un = UNI[st.uni] ? st.uni : null;
    if (sc !== scene) { const was = scene; scene = sc; if (!(was === 'pause' && sc === 'play' || was === 'play' && sc === 'pause')) { i = 0; pos = sc === 'menu' && was === 'over' ? 8 : 0; bars = 0; fresh = true; vary = null; thin = false; if (sc === 'play') e = 0; } }
    if (un !== uni) { const o = uni; uni = un; if ((o === 'gold') !== (un === 'gold') && i % 4 === 0 && i) fresh = true; if (o === 'reverse') { B.env.gain.cancelScheduledValues(ac.currentTime); B.env.gain.setTargetAtTime(1, ac.currentTime, 0.06); } }
    const rib = uni === 'ribbon' && !lull(); if (rib && !legato) { legato = note('lead', B.lead, t, 74, 0.28, { atk: 0.1 }); if (legato) legato.end = 1e9; } else if (!rib && legato) { quiet(legato, ac.currentTime, 0.1); legato = null; }
    if (scene === 'play') { if (st.breath) thin = true; else if (thin && i === 0) { thin = false; if (back && uni !== 'ice' && uni !== 'space') note('open', B.fill, t, 0, 0.26, { rate: 0.6 }); back = false; } } }

  // ---------- effects ----------
  let fxT = {}, popAt = 0, side = 0, n0 = 0;
  function duck(d, hold, rel = 0.3) { const t = ac.currentTime; for (const g of [B.duckT.gain, B.duckR.gain]) { g.cancelScheduledValues(t); g.setTargetAtTime(d, t, 0.025); g.setTargetAtTime(1, t + hold, rel); } }
  const climb = n => n < 11 ? n : 7 + (n - 11) % 4; // keeps rising, then circles near the top
  const FX = {
    near(n, t, L) { const b = side++ & 1 ? B.fxL : B.fxR; note('flick', b, t, 0, 0.3, { low: 1, rate: 0.92 + 0.16 * rnd() }); note('mal', b, t, L(5 + climb(n || side % 6) % 7), 0.2, { low: 1 }); },
    star(m, t, L) { const a = Math.min(9, m || 1); [0, 1, 2, 4].forEach((d, j) => note(j > 1 ? 'bell' : 'keys', B.far, t + j * 0.055, L(2 + (a >> 1) + d, 67 + (a & 1) * 3), j > 1 ? 0.17 : 0.24)); note('flick', B.fx, t + 0.05, 0, 0.08, { rate: 1.2 }); },
    through(a, t, L) { note('whoosh', B.fx, t, 0, 0.13, { rate: 1.7 }); note('keys', B.fx, t + 0.02, L(3), 0.2); note('keys', B.fx, t + 0.075, L(5), 0.2); },
    warn(a, t, L) { [0, 0.13].forEach((d, j) => note('mal', B.fx, t + d, L(j, 55), 0.26)); },
    boom(a, t) { note('boom', B.fx, t, 0, 0.55, { rate: 0.95 + rnd() * 0.12 }); note('crunch', B.fx, t, 0, 0.13, { rate: 0.8 }); },
    fan(a, t, L) { for (let j = 0; j < 4; j++) note('flick', j & 1 ? B.fxR : B.fxL, t + j * 0.05, 0, 0.12 + j * 0.02, { rate: 0.7 + j * 0.08 }); note('whoosh', B.fx, t, 0, 0.13, { rate: 1.4 }); },
    wave(n, t, L) { note('whoosh', B.far, t, 0, 0.13, { rate: 0.95 }); note('keys', B.fx, t, L(0, 55), 0.2); note('keys', B.fx, t + STEP, L(2, 55), 0.17); },
    offer(a, t, L) { note('bell', B.far, t, L(2, 72), 0.16); note('bell', B.far, t + STEP, L(4, 72), 0.19); },
    orb(k, t, L) { duck(0.55, 0.35); const run = (name, ns, gap, v, from = 67, bus = B.far) => ns.forEach((n, j) => note(name, bus, t + j * gap, L(n, from), v));
      if (k === 'slow') { note('whoosh', B.far, t, 0, 0.3, { rate: 0.5 }); [6, 4, 2, 0].forEach((n, j) => note('keys', B.far, t + j * 0.1 + j * j * 0.02, L(n), 0.24)); note('boom', B.fx, t, 0, 0.3, { rate: 0.8 }); }
      else if (k === 'gold') { run('bell', [0, 1, 2, 3, 4, 6, 8], 0.045, 0.17, 74); note('mal', B.fx, t, L(4), 0.25); }
      else if (k === 'blast') { duck(0.3, 0.5, 0.4); note('blast', B.far, t, 0, 0.75); run('keys', [0, 2], 0.03, 0.2, 50); }
      else if (k === 'giant') { note('thud', B.fx, t, 0, 0.6); note('fat', B.fx, t + 0.02, chordAt(t)[0] + 12, 0.32, { dur: 0.5, rel: 0.12 }); note('thud', B.fx, t + STEP * 2, 0, 0.45, { rate: 0.85 }); run('keys', [0, 1, 2], 0.05, 0.2, 55); }
      else if (k === 'ice') { note('crack', B.far, t, 0, 0.26); run('bell', [7, 5, 6, 3, 4], 0.07, 0.17, 74); }
      else if (k === 'reverse') { note('swell', B.far, t, 0, 0.3, { rate: 2.2 }); const m = L(3), r = Math.pow(2, (m - 71) / 12); note('rkeys', B.far, t, m, 0.38, { rate: 1.7 / r }); note('mal', B.fx, t + 0.46, L(3), 0.32); note('kick', B.fx, t + 0.46, 0, 0.3); }
      else if (k === 'shield') { run('bell', [0, 2, 4], 0.02, 0.16, 62); note('keys', B.far, t, L(0, 55), 0.25); note('whoosh', B.fx, t, 0, 0.16); }
      else if (k === 'space') { note('whoosh', B.far, t, 0, 0.26, { rate: 0.6 }); run('bell', [0, 3, 5, 8], 0.16, 0.16, 67); note('boom', B.far, t, 0, 0.24, { rate: 0.7 }); }
      else if (k === 'mirror') [0, 2, 4, 5].forEach((n, j) => { note('keys', B.fxL, t + j * 0.07, L(n), 0.2); note('keys', B.fxR, t + j * 0.07 + 0.035, L(n) + 12, 0.14); });
      else if (k === 'ribbon') { note('slice', B.far, t, 0, 0.24, { rate: 0.6 }); run('keys', [0, 1, 2, 3, 4, 5, 6], 0.05, 0.17); }
      else if (k === 'storm') { note('crack', B.far, t, 0, 0.34, { rate: 0.7 }); note('boom', B.far, t + 0.08, 0, 0.55, { rate: 0.75 }); run('keys', [0, 2, 4], 0.03, 0.2, 55); }
      else if (k === 'tiny') run('mal', [2, 4, 5, 7, 9, 10], 0.05, 0.22, 76);
      else if (k === 'hole') { note('swell', B.far, t, 0, 0.24, { rate: 1.9 }); [8, 6, 5, 3, 1, 0].forEach((n, j) => note('keys', B.far, t + j * 0.075, L(n, 60), 0.23)); note('boom', B.fx, t + 0.46, 0, 0.35, { rate: 0.65 }); }
      else if (k === 'beat') { [0, 1, 2].forEach(j => note('clap', B.fx, t + j * STEP, 0, 0.16 + j * 0.05)); note('kick', B.fx, t, 0, 0.45); run('keys', [0, 2, 4, 6], 0.02, 0.18); }
      else if (k === 'beam') { note('fat', B.far, t, chordAt(t)[0] + 12, 0.2, { atk: 0.05, dur: 0.7, rel: 0.25 }); run('bell', [2, 4, 7], 0.12, 0.17); }
      else run('keys', [2, 4, 6], 0.05, 0.24); },
    bolt(a, t) { note('crack', side++ & 1 ? B.fxL : B.fxR, t, 0, 0.2, { rate: 1.15 + rnd() * 0.3, low: 1 }); },
    beat(n, t, L) { note('kick', B.fx, t, 0, 0.42); note('keys', B.fx, t, L((n || 0) % 4, 50), 0.16); },
    both(a, t, L) { duck(0.5, 0.5); note('boom', B.far, t, 0, 0.4); [0, 2, 4, 5, 7, 9].forEach((n, j) => note(j > 2 ? 'bell' : 'keys', B.far, t + 0.04 + j * 0.05, L(n, 62), 0.19)); },
    orbEnd(k, t, L) { note('whoosh', B.fx, t, 0, 0.13, { rate: 1.2 }); [4, 2, 1].forEach((n, j) => note('keys', B.far, t + j * 0.08, L(n), 0.17 - j * 0.02)); },
    pop(a, t, L) { const n = climb(Math.max(0, ((a && a.n) || 1) - 1)), how = a && a.how; if (popAt > t + 0.2) return; t = popAt = Math.max(t, popAt + 0.034); const b = side++ & 1 ? B.fxL : B.fxR, r = 0.94 + rnd() * 0.12;
      if (how === 'gold') { note('bell', B.fx, t, L(n + 1, 76), 0.17); note('bell', B.fx, t + 0.055, L(n + 3, 76), 0.15); note('tick', B.fx, t, 96, 0.1); }
      else if (how === 'ice') { note('crack', b, t, 0, 0.2, { rate: r }); note('bell', B.far, t + 0.012, L(n + 2, 74), 0.16); }
      else if (how === 'giant') { note('crunch', B.fx, t, 0, 0.42, { rate: r }); note('keys', B.fx, t, L(n, 50), 0.26); }
      else if (how === 'reverse') { note('rmal', B.fx, t, L(n, 62), 0.36); note('mal', B.fx, t + 0.15, L(n, 62), 0.28); note('tick', B.fx, t + 0.15, 74, 0.2); }
      else if (how === 'ribbon') { note('slice', b, t, 0, 0.2, { rate: r * 1.15 }); note('keys', B.far, t + 0.03, L(n + 1), 0.23); }
      else if (how === 'mirror') { note('mal', B.fxL, t, L(n + 1), 0.28); note('mal', B.fxR, t + 0.06, L(n + 1) + 12, 0.2); }
      else if (how === 'blast') { note('crunch', b, t, 0, 0.22, { rate: r * 1.3, low: 1 }); note('mal', b, t, L(n, 62), 0.24); }
      else if (how === 'storm') { note('crack', b, t, 0, 0.24, { rate: r * 0.8 }); note('keys', B.fx, t, L(n, 55), 0.24); }
      else if (how === 'hole') { note('slice', B.fx, t, 0, 0.15, { rate: r * 0.6 }); note('keys', B.far, t, L(9 - (n % 7), 55), 0.26); }
      else if (how === 'beat') { note('mal', b, t, L(n + 1, 67), 0.3); note('tick', B.fx, t, 88, 0.12); }
      else if (how === 'beam') { note('flick', b, t, 0, 0.2, { rate: 0.6 }); note('bell', B.far, t, L(n, 67), 0.17); }
      else if (how === 'pal') note('mal', b, t, L(n + 1), 0.13, { low: 1 }); // soft: the trick itself has its own sound
      else { note('keys', B.fx, t, L(n + 1), 0.22); note('flick', b, t, 0, 0.12, { rate: 0.8 }); } },
    /* Your trick worked. Each character has one short sound of its own, in the chord that is playing. */
    trick(k, t, L) { const b = side++ & 1 ? B.fxL : B.fxR;
      if (k === 'zip') { note('whoosh', B.fx, t, 0, 0.3, { rate: 2.3 }); [0, 2, 4].forEach((n, j) => note('mal', B.fx, t + j * 0.035, L(n + 2), 0.2 + j * 0.03)); } // up, and gone
      else if (k === 'nib') { note('crunch', B.fx, t, 0, 0.42, { rate: 1.9 }); note('tick', B.fx, t, 67, 0.4); note('tick', B.fx, t + 0.075, 62, 0.42); note('mal', B.fx, t + 0.075, L(0, 50), 0.32); } // two teeth
      else if (k === 'tank') { note('tom', B.fx, t, 0, 0.3, { rate: 0.8 }); note('mal', B.fx, t + 0.045, L(0, 50), 0.22); } // a lid that closes
      else if (k === 'lull') { note('mal', b, t, L(4), 0.15, { low: 1 }); note('mal', b, t + 0.07, L(3), 0.12, { low: 1 }); note('keys', B.far, t + 0.15, L(1), 0.1, { low: 1 }); } // it sinks
      else if (k === 'puff') { duck(0.6, 0.18); note('boom', B.far, t, 0, 0.42, { rate: 1.5 }); note('open', B.fx, t, 0, 0.2, { rate: 0.75 }); [0, 2, 4].forEach(n => note('keys', B.far, t + 0.01, L(n, 57), 0.2)); } // all the air at once
      else if (k === 'mix') { note('slice', B.fx, t, 0, 0.3, { rate: 1.9 }); note('mal', B.fx, t, L(1), 0.2); note('mal', B.fx, t + 0.06, L(5), 0.28); note('tick', B.fx, t + 0.06, 72, 0.22); } // out, and snap
      else if (k === 'wisp') { note('rmal', B.far, t, L(2, 62), 0.3, { low: 1 }); note('bell', B.far, t + 0.11, L(6, 69), 0.13, { low: 1 }); } // something behind you
      else { [4, 2, 5, 3, 7].forEach((n, j) => note('mal', j & 1 ? B.fxR : B.fxL, t + j * 0.032, L(n), 0.2)); note('slice', B.fx, t + 0.13, 0, 0.3, { rate: 1.5 }); note('keys', B.fx, t + 0.15, L(7), 0.24); } }, // kit: round and round, then pulled tight
    /* Your trick is ready again: two breaths of a note, never louder than a close pass. */
    trickReady(k, t, L) { const [name, from, a, c] = { zip: ['mal', 67, 2, 4], nib: ['mal', 50, 0, 2], tank: ['keys', 50, 0, 1], puff: ['keys', 57, 2, 3], mix: ['mal', 67, 1, 5], kit: ['mal', 76, 3, 2] }[k] || ['mal', 67, 0, 2]; note(name, B.far, t, L(a, from), 0.09, { low: 1 }); note(name, B.far, t + 0.09, L(c, from), 0.11, { low: 1 }); },
    saved(a, t, L) { duck(0.5, 0.25); note('crack', B.far, t, 0, 0.24, { rate: 0.8 }); note('kick', B.fx, t, 0, 0.5); [5, 3, 4].forEach((n, j) => note('bell', B.far, t + 0.03 + j * 0.09, L(n, 69), 0.18)); },
    hit(a, t, L) { duck(0.12, 0.45, 0.6); note('boom', B.far, t, 0, 0.85, { rate: 0.85 }); note('whoosh', B.far, t, 0, 0.16, { rate: 0.55 }); [4, 2, 0].forEach((n, j) => note('keys', B.far, t + 0.05 + j * 0.13, L(n, 55), 0.28 - j * 0.04)); },
    best(a, t, L) { duck(0.5, 1.0, 0.4); [0, 1, 2, 3, 4, 5, 6].forEach((n, j) => note('keys', B.far, t + j * STEP / 2, L(n, 67), 0.2 + j * 0.01)); [4, 6, 8].forEach((n, j) => note('bell', B.far, t + STEP * 4 + j * 0.02, L(n, 67), 0.18)); note('kick', B.fx, t + STEP * 4, 0, 0.4); note('open', B.far, t + STEP * 4, 0, 0.07, { rate: 0.7 }); },
    unlock(a, t, L) { duck(0.45, 1.2, 0.4); note('swell', B.far, t, 0, 0.13, { rate: 2 }); [0, 2, 4, 3, 5, 7].forEach((n, j) => note('bell', B.far, t + j * STEP, L(n, 69), 0.19)); [0, 2, 3, 4].forEach((n, j) => note('keys', B.far, t + STEP * 6 + j * 0.018, L(n, 57), 0.2)); note('bell', B.far, t + STEP * 6, L(8, 69), 0.18); note('boom', B.fx, t + STEP * 6, 0, 0.22); },
    tap(a, t, L) { note('tick', B.dry, t, 81 + side++ % 2, 0.3); note('mal', B.dry, t, L(4), 0.15); },
    back(a, t, L) { note('tick', B.dry, t, 76, 0.26); note('mal', B.dry, t, L(2), 0.15); note('mal', B.dry, t + 0.06, L(0), 0.13); },
    toggle(on, t, L) { note('tick', B.dry, t, on ? 84 : 77, 0.26); note('mal', B.dry, t, L(on ? 2 : 4), 0.17); note('mal', B.dry, t + 0.07, L(on ? 4 : 2), 0.17); },
    slide(a, t) { note('slice', B.dry, t, 0, 0.13, { rate: 0.95 + rnd() * 0.1 }); note('tick', B.dry, t + 0.05, 79, 0.1); },
    count(n, t, L) { if (n > 0) { note('keys', B.fx, t, L(3 - Math.min(3, n) + 1, 62), 0.3); note('tick', B.fx, t, 79, 0.18); } else { [2, 4, 6].forEach(k => note('keys', B.far, t, L(k, 62), 0.23)); note('kick', B.fx, t, 0, 0.45); note('whoosh', B.fx, t, 0, 0.13, { rate: 1.6 }); } },
    score(a, t, L) { n0 = t - (fxT.scoreLast || 0) > 0.35 ? 0 : n0 + 1; fxT.scoreLast = t; note('tick', B.dry, t, 79 + Math.min(10, n0 / 3 | 0), 0.17, { low: 1 }); if (n0 % 4 === 0) note('mal', B.dry, t, L(2 + climb(n0 / 4 | 0)), 0.08, { low: 1 }); },
    start(a, t, L) { note('whoosh', B.far, t, 0, 0.2, { rate: 1.1 }); [0, 2, 4, 6].forEach((n, j) => note('keys', B.far, t + j * 0.06, L(n, 62), 0.22)); note('kick', B.fx, t, 0, 0.35); },
  };
  const LEVEL = { near: 1.4, star: 0.55, offer: 0.5, orb: 0.62, both: 0.6, orbEnd: 0.6, best: 0.6, unlock: 0.62, count: 0.7, start: 0.6, saved: 0.7, hit: 0.7, boom: 0.75, slide: 1.7, score: 1.4, fan: 1.6, wave: 0.85, trick: 0.9, trickReady: 0.8 };
  const GAP = { near: 0.05, pop: 0, score: 0.035, boom: 0.06, warn: 0.08, star: 0.05, trick: 0.06, trickReady: 0.5 };

  let off = null;
  const me = {
    /** Seconds until the next beat of the music, at least min. Without sound just min. */
    beatIn(min) { if (!ac || !next || ac.state !== 'running') return min + 0.1; let d = next - ac.currentTime + (4 - i % 4) % 4 * STEP; while (d < min) d += STEP * 4; while (d - STEP * 4 >= min) d -= STEP * 4; return d; },
    get ac() { return ac; }, get now() { return ac ? ac.currentTime : 0; },
    /** What it costs, for tests. */
    get info() { return { live: live.length, peakLive, made, ready: Object.keys(bank).length, of: ORDER.length, room: !!(verb && verb.buffer), e, i, pos, thin, chord: Object.keys(CH).find(k => CH[k] === cur) }; },
    /** Call from a touch. A test may hand in its own (offline) context. */
    start(ctx) {
      if (ac) { if (off) { clearTimeout(off); off = null; } if (ac.state !== 'running' && !ac.startRendering) ac.resume().catch(() => {}); to(B.all.gain, 1, 0.03); return; }
      const A = window.AudioContext || window.webkitAudioContext; if (!ctx && !A) return;
      try { ac = ctx || new A({ latencyHint: 'interactive' }); } catch (x) { ac = null; return; }
      if (!ctx) seed = (Math.random() * 4294967296) >>> 0; if (ac.state !== 'running' && !ac.startRendering) ac.resume().catch(() => {});
      desk(); if (room) hang(); if (ctx) { while (work(50)); if (!verb.buffer) work(50); } },
    suspend() { if (!ac || off) return; to(B.all.gain, 0, 0.012); off = setTimeout(() => { off = null; ac.suspend().catch(() => {}); }, 70); },
    resume() { if (ac) this.start(); },
    tick(s) {
      if (s) st = s; spare = 14; const busy = work(ac ? 4 : 7); if (!ac) return; const now = ac.currentTime, dt = Math.min(0.5, Math.max(0, now - lastT)); lastT = now;
      const goal = Math.min(9, Math.max(1, st.mult || 1)) - 1 + 2 * Math.min(1, Math.max(0, st.heat || 0)); e += (goal - e) * (1 - Math.exp(-dt / 0.7));
      if (!next) next = now + 0.06; else if (next < now) { const miss = Math.ceil((now + 0.02 - next) / STEP); next += miss * STEP; const a = i + miss; if (a >= 16) { fresh = true; const b = a >> 4; pos += (b - 1) * (half() ? 0.5 : 1); } i = a % 16; if (i) { if (a >= 16) { const k = i; bar(next); i = k; } } } // late: stay on the grid, drop what was missed
      changes(next); faders(); padUni = uni;
      while (next < now + AHEAD) { changes(next); if (S.music) { step(next); if (uni === 'reverse' && !lull() && i % 8 === 0) swellBeat(next); } else { if (i === 0) { fresh = true; bar(next); } } next += STEP; i = (i + 1) % 16; }
      if (live.length > 12 || !busy) sweep(now); },
    fx(name, arg) { if (!ac || !S.sound || !FX[name] || ac.state === 'suspended' && !ac.startRendering && !/tap|start|toggle/.test(name)) return; const t = ac.currentTime, g = GAP[name] === undefined ? 0.03 : GAP[name]; if (t - (fxT[name] || -1) < g) return; fxT[name] = t; const c = chordAt(t + 0.03); gain = LEVEL[name] || (name === 'pop' && /mirror|blast/.test(arg && arg.how) ? 1.5 : 1); FX[name](arg, t + 0.002, (n, from = 67) => ladder(c, n, from)); gain = 1; },
  };
  return me;
})();
