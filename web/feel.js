"use strict";
/* FEEL: Rush, Hole and Beam, how they move. The rules are in game.js, here is only what you see.
   One clear shape for each, in the colour of the ground itself. Everything soft is painted once (sprite). */
const Feel = (() => {
  const { sin, cos, min, max, hypot, abs, floor, random, atan2, PI } = Math, UP = -PI / 2, near = (v, to, k) => v + (to - v) * k, thin = (c, a) => { const [r, g, b] = rgb(c); return `rgba(${r},${g},${b},${a})`; };
  let G = null, lt = -1, T = 0, fast = 0, way = 0, hit = 0, pose = 0, poseV = 0, back = 0, backV = 0, camZ = 0, camZV = 0, camY = 0, camYV = 0, was = {}, P = [], glow = 0;
  function reset() { G = null; lt = -1; T = fast = way = hit = pose = poseV = back = backV = camZ = camZV = camY = camYV = glow = 0; was = {}; P = []; }
  /** Once a frame. pose: -1 you crouch, 1 you are drawn long by the wind. back: how far you are pushed back, in points. */
  function step(g, t, dt) {
    if (g !== G) { reset(); G = g; } if (t === lt || !(dt > 0)) return; lt = t; dt = min(dt, 0.05); T += dt; const on = g.on, rush = on.rush > 0, age = g.rushT || 0, gather = on.beam > 0 && g.beamT < BEAM, fire = on.beam > 0 && !gather;
    fast = near(fast, clamp((g.gale || 0) / 640, 0, 1), 1 - Math.exp(-dt * 9)); way += (g.demo ? 900 * fast : (g.road || 0) * 1.75) * dt; hit = max(0, hit - dt * 6);
    if (rush && age >= WIND && !was.go) { was.go = 1; poseV += 9; camZV -= 0.9; camYV -= 210; backV -= 150; } if (!rush) was.go = 0;
    if (fire && !was.fire) { was.fire = 1; poseV += 3; backV += 420; camYV += 130; glow = 1; } if (!fire) was.fire = 0;
    const to = rush && age < WIND ? -1 : rush ? 0.72 : gather ? -0.75 * ease(g.beamT / BEAM * 1.6) : fire ? -0.12 : 0, hold = rush && age < WIND ? 13 : gather ? 5 : fire ? 3.5 + 0.6 * sin(t * 47) : 0;
    for (let q = dt; q > 0; q -= 0.008) { const h = min(q, 0.008); poseV += ((to - pose) * 260 - poseV * 19) * h; pose += poseV * h; backV += ((hold - back) * 190 - backV * 17) * h; back += backV * h; camZV += (((rush && age < WIND ? 0.05 : rush ? 0.022 : gather ? 0.018 : 0) - camZ) * 170 - camZV * 19) * h; camZ += camZV * h; camYV += (-camY * 60 - camYV * 13) * h; camY += camYV * h; }
    glow = near(glow, fire ? 0.35 : 0, 1 - Math.exp(-dt * 5)); for (const q of P) { q.t += dt; q.x += (q.vx || 0) * dt; q.y += (q.vy || 0) * dt; } P = P.filter(q => q.t < q.l);
  }
  /** The camera leans in while you crouch, is left behind when you go, and comes after you. Never so far that an edge shows. */
  function cam(g) { if (calm || g !== G || abs(camZ) + abs(camY) < 0.002) return; const z = 1 + clamp(camZ, 0, 0.07), m = V.H * (z - 1) / 2 + 16; X.translate(V.W / 2, V.H * 0.6); X.scale(z, z); X.translate(-V.W / 2, -V.H * 0.6); X.translate(0, clamp(camY, -m, m)); }
  /** You, in the wind or braced: [how far down, how wide, how long]. */
  const body = g => g !== G ? [0, 1, 1] : [back, 1 - 0.13 * pose, 1 + 0.17 * pose];

  // ---------- Rush ----------
  const lineS = () => sprite('gale', 12, 300, () => { const q = X.createLinearGradient(0, -148, 0, 148); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.7, WHITE); q.addColorStop(1, 'rgba(255,255,255,.5)'); X.fillStyle = q; X.beginPath(); X.moveTo(0, -148); X.bezierCurveTo(3.4, -20, 4.2, 90, 0, 148); X.bezierCurveTo(-4.2, 90, -3.4, -20, 0, -148); X.fill(); }, 0.7);
  /** Seven long pale lines, most of them beside the road's middle. On the ground, under everything. */
  function wind(g) { if (g !== G || fast < 0.03 || calm) return; const s = lineS(), { W, H } = V, a0 = X.globalAlpha, L = H + 700; for (let i = 0; i < 7; i++) { const v = 0.8 + 0.35 * hash(i + 3), o = way * v + i * L / 7 * 1.03 + 90 * hash(i), n = floor(o / L), y = o - n * L - 340, side = i % 2 ? 1 : 0, u = hash(n * 7.3 + i * 2.1), x = i > 4 ? W * (0.2 + 0.6 * u) : side ? W * (0.74 + 0.25 * u) : W * (0.01 + 0.25 * u); X.globalAlpha = a0 * (i > 4 ? 0.13 : 0.24) * fast; stamp(s, x, y, 0, 0.8 + 0.5 * hash(i + 8), (0.55 + 0.65 * fast) * (0.8 + 0.4 * hash(i + 5))); } X.globalAlpha = a0; }
  /** The air you push before you: one soft bow, open at the back. It flashes with every shadow you break. */
  const bowS = () => sprite('bowAir', 150, 210, () => { const q = X.createLinearGradient(0, -92, 0, 96); q.addColorStop(0, WHITE); q.addColorStop(0.35, 'rgba(255,255,255,.62)'); q.addColorStop(1, 'rgba(255,255,255,0)'); X.fillStyle = q; X.beginPath(); X.moveTo(0, -90); X.bezierCurveTo(38, -90, 52, -34, 66, 98); X.bezierCurveTo(44, -8, 32, -66, 0, -66); X.bezierCurveTo(-32, -66, -44, -8, -66, 98); X.bezierCurveTo(-52, -34, -38, -90, 0, -90); X.fill(); });
  function bow(g, p, lean, big) { if (g !== G || fast < 0.05) return; const a0 = X.globalAlpha, e = 0.02 * sin(T * 37), k = ease(fast * 1.2); X.globalAlpha = a0 * min(1, 0.5 * k + 0.5 * hit); stamp(bowS(), p.x, p.y + 42 * big + back, lean, (0.98 + e + 0.08 * hit) * big * (0.7 + 0.3 * k), (1.26 - e) * big * (0.5 + 0.5 * k)); X.globalAlpha = a0; }
  const struck = () => { hit = 1; };

  // ---------- Hole: at_well.js ----------

  // ---------- Beam: a living column of light ----------
  const TILE = 300, SUNNY = '#ffe08a';
  /** One length of it, 100 is half its width. It repeats without a seam. Three tones, each softer than the one inside: warm air, light, a white heart. Their edges swell a little, and all of it runs upwards. */
  const lightS = () => sprite('column', 280, TILE, () => { const s = X.getTransform().a, lay = (w, b, c, a, p, m) => { X.filter = `blur(${(b * s).toFixed(1)}px)`; X.fillStyle = thin(c, a); X.beginPath(); const f = (y, q) => w * (1 + m * sin(y / TILE * TAU + p + q) + 0.6 * m * sin(y / TILE * TAU * 2 + p * 2 - q)); for (let y = -TILE; y <= TILE; y += 10) X.lineTo(f(y, 0), y); for (let y = TILE; y >= -TILE; y -= 10) X.lineTo(-f(y, 2.2), y); X.closePath(); X.fill(); }; lay(98, 13, SUNNY, 0.5, 0, 0.03); lay(78, 7, '#fff3c4', 0.8, 1.7, 0.05); lay(44, 9, WHITE, 1, 3.6, 0.17); X.filter = 'none'; }, 0.7);
  /** Its round foot, FOOT high at the same measure: the light leaves the ball, it does not start as a plank. */
  const FOOT = 130, footS = () => sprite('beamFoot', 280, FOOT, () => { const s = X.getTransform().a; for (const [w, b, c, a, y0] of [[98, 13, SUNNY, 0.5, 26], [78, 7, '#fff3c4', 0.8, 14], [44, 9, WHITE, 1, 14]]) { X.filter = `blur(${(b * s).toFixed(1)}px)`; X.fillStyle = thin(c, a); X.beginPath(); X.moveTo(-w, -FOOT); X.lineTo(-w, -FOOT / 2); X.bezierCurveTo(-w, FOOT * 0.1, -w * 0.5, FOOT / 2 - y0, 0, FOOT / 2 - y0); X.bezierCurveTo(w * 0.5, FOOT / 2 - y0, w, FOOT * 0.1, w, -FOOT / 2); X.lineTo(w, -FOOT); X.closePath(); X.fill(); } X.filter = 'none'; }, 0.7);
  /** A soft ball of light, 100 to where it ends. */
  const ballS = () => sprite('sunball', 208, 208, () => { const q = X.createRadialGradient(0, 0, 0, 0, 0, 100); q.addColorStop(0, WHITE); q.addColorStop(0.34, WHITE); q.addColorStop(0.46, 'rgba(255,246,210,.95)'); q.addColorStop(0.62, thin(SUNNY, 0.5)); q.addColorStop(1, thin(SUNNY, 0)); X.fillStyle = q; disc(0, 0, 100); }, 0.6);
  const moteS = () => sprite('mote', 20, 90, () => { const q = X.createLinearGradient(0, -40, 0, 40); q.addColorStop(0, thin('#fff6d2', 0)); q.addColorStop(1, '#fffbe8'); X.fillStyle = q; X.beginPath(); X.moveTo(0, -40); X.quadraticCurveTo(6, 20, 5.5, 33); X.arc(0, 33, 5.5, 0, PI); X.quadraticCurveTo(-6, 20, 0, -40); X.fill(); }, 0.7);
  /** Strips on whole pixels of the screen, each leaning to the next, so that it bends without a seam. */
  function column(g, w, y0, y1) { const s = lightS(), m = X.getTransform(), D = s.c.width / s.w, zy = 1.15, h = abs(g.beamX(y1) - g.beamX(y0)) < 8 ? 64 : 28, run = (T * 1500) % TILE; let y = y0, sc = m.d; if (!(m.a > 0) || abs(m.b) > 0.001) return; const row = v => Math.round(v * sc + m.f), z0 = w / 100, foot = y0 - FOOT * z0; X.save(); let v0 = row(y0); const end = row(y1); if (y1 < foot - 4) { const f = footS(), v1 = row(foot), k = (g.beamX(foot) - g.beamX(y0)) * m.a / ((v1 - v0) || -1); X.setTransform(m.a, 0, k, 1, g.beamX(y0) * m.a + m.e - k * v0, 0); X.drawImage(f.c, -f.w / 2 * z0, v1, f.w * z0, v0 - v1); v0 = v1; y = foot; }
    for (let i = 0; v0 > end && i < 90; i++) { const v1 = max(end, row(y - h)), a = (v0 - m.f) / sc, b = (v1 - m.f) / sc, xa = g.beamX(a), xb = g.beamX(b), z = w / 100, ph = (((y0 - a + run) * zy) % TILE + TILE) % TILE; /* the picture runs upwards */
      let left = (v0 - v1) / sc * zy, at = v0, src = TILE - ph; const shear = (xb - xa) * m.a / ((v1 - v0) || -1); while (left > 0.01) { if (src <= 0.01) src += TILE; const take = min(left, src), hpx = max(1, Math.round(take / zy * sc)), top = max(v1, at - hpx); X.setTransform(m.a, 0, shear, 1, xa * m.a + m.e - shear * v0, 0); X.drawImage(s.c, 0, max(0, (src - take) * D), s.c.width, max(1, min(take * D, s.c.height)), -s.w / 2 * z, top, s.w * z, at - top); at = top; left -= take; src -= take; if (at <= v1) break; }
      v0 = v1; y = b; } X.restore(); }
  /** Gather: light comes in from all round into a ball between you and them. Let go: the column. */
  function beam(g, p) { const t = g.beamT, a0 = X.globalAlpha, k = clamp(t / BEAM, 0, 1), hx = p.x, hy = p.y - (t < BEAM ? 46 : 36) + back * 0.5, w0 = g.beamW(), w = t < BEAM + 0.1 ? max(w0, 20) : w0;
    if (t < BEAM) { const s = moteS(), z = ease(k) * (k > 0.86 ? 1 - 2.6 * (k - 0.86) : 1); for (let i = 0; i < 9; i++) { const u = clamp((k * 1.35 - 0.04 * i) / 0.95, 0, 1); if (u <= 0 || u >= 1) continue; const a = i * 2.4 + 0.5, q = u * u, D = (120 + 34 * (i % 3)) * (1 - q) + 6, b = a + 0.9 * q; X.globalAlpha = a0 * min(1, u * 4) * 0.9; stamp(s, hx + cos(b) * D, hy + sin(b) * D, b + PI / 2 + 0.25, 0.8 - 0.3 * q, 0.35 + 0.75 * q); } X.globalAlpha = a0 * min(1, k * 3); stamp(ballS(), hx, hy, 0, 0.52 * z * (1 + 0.05 * sin(T * 40))); X.globalAlpha = a0; return; }
    if (w < 0.4) return; const f = clamp((t - BEAM) / 0.22, 0, 1), over = 1 + 0.5 * Math.pow(1 - f, 2) + 0.035 * sin(T * 11) + 0.02 * sin(T * 27), top = max(-24, g.beamTop), y1 = hy - (hy + 30) * min(1, (t - BEAM) * 16 + 0.15); column(g, w * over, hy + 22, max(top, y1));
    if (y1 > top + 6) stamp(ballS(), g.beamX(y1), y1, 0, w / 34 * 0.95, w / 34 * 1.1);
    if (top > -20) { const x = g.beamX(top); X.globalAlpha = a0; stamp(ballS(), x, top + 26, 0, w / 34 * (0.85 + 0.06 * sin(T * 31)), w / 34 * 0.55); }
    stamp(ballS(), hx, hy, 0, w / 34 * (0.5 + 0.3 * (1 - f)) * (1 + 0.05 * sin(T * 33))); for (const q of P) if (q.k === 'spot') { const u = q.t / q.l; X.globalAlpha = a0 * (1 - u) * 0.95; stamp(ballS(), q.x, q.y, 0, q.r / 100 * (0.7 + 0.5 * ease(u))); } X.globalAlpha = a0; }
  /** The light hits something: it is brightest there for a moment. */
  const spot = (x, y, r = 34) => { if (P.length < 12) P.push({ k: 'spot', x, y: y + 6, r, t: 0, l: 0.2 }); };
  /** A shadow that is eaten away from the side the light comes from. i of 8: how much is gone. It hangs from 0, 0, its head towards +x, 12 its size. */
  const eatenS = i => sprite('eaten' + i, 100, 44, () => { X.translate(18, 0); Foe.one('dart', 0, 0, 12, 0, { mood: 'fear' }); if (i) { X.fillStyle = INK; disc(1.5, -0.5, 10); } /* its eyes go first */ X.globalCompositeOperation = 'destination-out'; X.fillStyle = INK; const e = i / 7, edge = 15 - 66 * e; X.beginPath(); X.rect(edge + 6, -30, 100, 60); for (let j = 0; j < 11; j++) { const y = (j / 10 - 0.5) * 34, r = 3.4 + 4.4 * hash(j * 1.7 + 2); X.moveTo(edge + 6 + r, y); X.arc(edge + 5 - 5 * hash(j + 0.3), y, r, 0, TAU); } X.fill(); for (let j = 0; j < 9; j++) { const h = hash(j * 2.3 + 1), x = 12 - 60 * hash(j * 3.1 + 4), r = 5 * clamp(e * 2.2 - (12 - x) / 60 + 0.1 * h, 0, 1); if (r > 0.2) disc(x, (h - 0.5) * 18, r); } }, 1.4);
  const warm = () => [lineS, bowS, ballS, moteS, lightS, footS, ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => () => eatenS(i)), ...Well.warm()], holes = () => Well.warm();
  return { reset, step, cam, body, wind, bow, struck, beam, spot, eatenS, warm, holes, speed: () => fast, off: () => back };
})();
