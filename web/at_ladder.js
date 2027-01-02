"use strict";
/* RUNGS: how the ladder looks (its rules: ladder.js). The thin skin after a power, and the ten small signs, one for each character. The shells are drawn with the shadows, in foes.js (shelled). */
const Rungs = (() => {
  const { sin, cos, PI } = Math, TINT = { slime: ['143,224,74', '214,255,160'], gilt: ['255,206,64', '255,243,196'], iron: ['190,204,232', '255,255,255'], mercury: ['200,212,240', '255,255,255'], diamond: ['196,170,255', '255,255,255'] };
  /** A thin skin like jelly, just larger than you. */
  const skinS = k => sprite('rskin' + k, 92, 92, () => { const [a, b] = TINT[k] || TINT.iron, q = X.createRadialGradient(0, 0, 18, 0, 0, 38); q.addColorStop(0, `rgba(${a},0)`); q.addColorStop(0.62, `rgba(${a},.12)`); q.addColorStop(0.9, `rgba(${a},.62)`); q.addColorStop(1, `rgba(${b},.95)`); X.fillStyle = q; disc(0, 0, 38); X.strokeStyle = 'rgba(255,255,255,.92)'; X.lineCap = 'round'; X.lineWidth = 4.4; X.beginPath(); X.arc(0, 0, 30, 3.75, 4.45); X.stroke(); X.beginPath(); X.arc(0, 0, 30, 4.74, 4.78); X.stroke(); });
  /** It closes round you with a wobble, breathes, and in its last second it trembles and gets thin. */
  function skin(g, t) { const age = Drift.SKIN - g.skin, p = g.p, a0 = X.globalAlpha, k = spring(clamp(age * 2.6, 0, 1)), low = g.skin < 0.8 ? 1 - g.skin / 0.8 : 0, w = 0.10 * Math.exp(-age * 3.4) * sin(age * 21) + 0.022 * sin(t * 4.1) + low * 0.05 * sin(t * 31); X.globalAlpha = a0 * clamp(age * 9, 0, 1) * (1 - 0.55 * low) * clamp(g.skin * 7, 0, 1); stamp(skinS(g.pal), p.x, p.y, 0.12 * sin(t * 2.3), (0.8 + 0.06 * low) * k * (1 + w), (0.8 + 0.06 * low) * k * (1 - w)); X.globalAlpha = a0; }

  /* ---- the ten signs. Each is drawn round 0, 0 in a circle of 1, in one colour (c) on its own ground (b) ---- */
  const drop_ = (x, y, r) => { X.moveTo(x, y - r * 1.5); X.bezierCurveTo(x + r * 0.35, y - r * 0.8, x + r, y - r * 0.35, x + r, y + r * 0.2); X.arc(x, y + r * 0.2, r, 0, PI); X.bezierCurveTo(x - r, y - r * 0.35, x - r * 0.35, y - r * 0.8, x, y - r * 1.5); X.closePath(); };
  const eyes = (b, x, y, r, g) => { X.fillStyle = b; for (const q of [-1, 1]) { X.beginPath(); X.ellipse(x + q * g, y, r, r * 1.2, 0, 0, TAU); X.fill(); } };
  const ghost = (c, b) => { X.fillStyle = c; X.beginPath(); X.arc(0, -0.1, 0.46, PI, 0); X.lineTo(0.46, 0.5); X.quadraticCurveTo(0.3, 0.26, 0.15, 0.46); X.quadraticCurveTo(0, 0.62, -0.15, 0.46); X.quadraticCurveTo(-0.3, 0.26, -0.46, 0.5); X.closePath(); X.fill(); eyes(b, 0, -0.08, 0.1, 0.18); };
  const SIGN = {
    /* a shadow with a cut through it */
    dot(c, b) { ghost(c, b); X.strokeStyle = b; X.lineWidth = 0.13; X.beginPath(); X.moveTo(-0.7, 0.42); X.lineTo(0.7, -0.5); X.stroke(); },
    /* the round thing that blows up */
    fire(c, b) { X.fillStyle = c; X.beginPath(); for (let i = 0; i < 18; i++) { const r = i % 2 ? 0.44 : 0.72, a = i / 18 * TAU; X.lineTo(cos(a) * r, sin(a) * r); } X.closePath(); X.fill(); X.fillStyle = b; disc(0, 0, 0.2); },
    /* two shots that are washed away */
    water(c) { X.fillStyle = c; X.beginPath(); drop_(0.3, -0.26, 0.17); X.fill(); X.beginPath(); drop_(-0.22, -0.34, 0.13); X.fill(); X.strokeStyle = c; X.lineWidth = 0.17; X.beginPath(); X.moveTo(-0.66, 0.34); X.bezierCurveTo(-0.44, 0.06, -0.22, 0.06, 0, 0.34); X.bezierCurveTo(0.22, 0.62, 0.44, 0.62, 0.66, 0.34); X.stroke(); },
    /* a wall with a hole broken in it */
    ice(c) { X.fillStyle = c; X.beginPath(); X.moveTo(-0.74, -0.2); X.lineTo(-0.16, -0.2); X.lineTo(-0.3, 0); X.lineTo(-0.14, 0.2); X.lineTo(-0.74, 0.2); X.closePath(); X.moveTo(0.74, -0.2); X.lineTo(0.2, -0.2); X.lineTo(0.34, 0.02); X.lineTo(0.16, 0.2); X.lineTo(0.74, 0.2); X.closePath(); X.fill(); for (const [x, y, r] of [[-0.02, -0.46, 0.1], [0.12, 0.46, 0.1]]) { X.beginPath(); X.moveTo(x - r, y); X.lineTo(x, y - r); X.lineTo(x + r, y); X.lineTo(x, y + r); X.closePath(); X.fill(); } },
    /* the shell, and two eyes under it */
    stone(c, b) { X.fillStyle = c; X.beginPath(); X.arc(0, 0.08, 0.62, PI, 0); X.closePath(); X.fill(); X.strokeStyle = b; X.lineWidth = 0.1; X.beginPath(); X.moveTo(0.02, -0.6); X.lineTo(-0.1, -0.34); X.lineTo(0.1, -0.16); X.lineTo(0, 0.1); X.stroke(); X.fillStyle = c; for (const q of [-1, 1]) { X.beginPath(); X.ellipse(q * 0.24, 0.34, 0.13, 0.16, 0, 0, TAU); X.fill(); } },
    /* you, in a skin */
    slime(c) { X.fillStyle = c; disc(0, 0, 0.34); X.strokeStyle = c; X.lineWidth = 0.12; X.globalAlpha *= 0.75; ring(0, 0, 0.6, 0.12); X.globalAlpha /= 0.75; },
    /* two coins */
    gilt(c, b) { X.fillStyle = c; disc(0.2, -0.08, 0.42); X.fillStyle = b; disc(-0.2, 0.1, 0.5); X.fillStyle = c; disc(-0.2, 0.1, 0.42); X.fillStyle = b; star(-0.2, 0.1, 0.26, 0); },
    /* a crown */
    iron(c) { X.fillStyle = X.strokeStyle = c; X.lineWidth = 0.08; X.beginPath(); X.moveTo(-0.5, 0.42); X.lineTo(-0.6, -0.2); X.lineTo(-0.28, 0.06); X.lineTo(0, -0.42); X.lineTo(0.28, 0.06); X.lineTo(0.6, -0.2); X.lineTo(0.5, 0.42); X.closePath(); X.fill(); X.stroke(); for (const [x, y] of [[-0.6, -0.3], [0, -0.52], [0.6, -0.3]]) disc(x, y, 0.11); },
    /* the long one, cut */
    mercury(c, b) { X.strokeStyle = c; X.lineWidth = 0.24; X.beginPath(); X.moveTo(-0.62, 0.42); X.bezierCurveTo(-0.2, 0.62, -0.1, 0.1, -0.1, 0); X.bezierCurveTo(-0.1, -0.5, 0.34, -0.5, 0.4, -0.2); X.stroke(); X.fillStyle = c; disc(0.42, -0.12, 0.27); eyes(b, 0.44, -0.12, 0.07, 0.11); X.strokeStyle = b; X.lineWidth = 0.13; X.beginPath(); X.moveTo(-0.44, -0.1); X.lineTo(0.14, 0.24); X.stroke(); },
    /* the ring that is never empty */
    diamond(c) { X.strokeStyle = c; X.lineCap = 'round'; const a0 = X.globalAlpha; X.globalAlpha = a0 * 0.4; ring(0, 0, 0.56, 0.15); X.globalAlpha = a0; ring(0, 0, 0.56, 0.19, -PI / 2, -PI / 2 + TAU / 3); X.fillStyle = c; X.beginPath(); X.moveTo(0, -0.28); X.lineTo(0.24, -0.02); X.lineTo(0, 0.3); X.lineTo(-0.24, -0.02); X.closePath(); X.fill(); },
  };
  /** One sign as a kept picture: a round ground b with the sign in c, r its radius. */
  const signS = (k, r, c, b) => { const R = Math.max(6, Math.round(r)); return sprite(`rung${k}|${R}|${c}|${b}`, R * 2 + 4, R * 2 + 4, () => { X.fillStyle = b; disc(0, 0, R); X.save(); X.scale(R * 0.86, R * 0.86); X.lineCap = X.lineJoin = 'round'; SIGN[k](c, b); X.restore(); }); };
  const sign = (k, x, y, r, c, b, z = 1, sy = z) => { const s = signS(k, r, c, b), q = r / Math.max(6, Math.round(r)); stamp(s, x, y, 0, z * q, sy * q); };
  return { skin, skinS, sign, number: k => PKEYS.indexOf(k) + 1, who: n => PKEYS[n - 1] };
})();
