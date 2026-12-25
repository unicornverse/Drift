"use strict";
/* The friends: eight small creatures. The shape of each one tells what it does. Flat colour, a white edge like a sticker, so they are never taken for danger. */
const Pal = (() => {
  const { sin, cos, PI, abs, min } = Math;
  const INKS = { tug: ['#e8352e', '#4a66ff'], nib: ['#7a3df0', '#c3f03f'], lull: ['#17a2a2', '#ffc7d4'], trey: ['#22a35a', '#ffd23e'], tank: ['#5e7d2c', '#ffb37a'], puff: ['#ff8a1f', '#1b4fa8'], penny: ['#ff7fa6', '#27256b'], dawn: ['#2c6bff', '#ffb01f'] }; // the creature, the colour behind it on its own page
  /** o: t time, edge width of the white edge (in r), shade one flat colour for a creature you do not have yet, lx, ly where it looks (-1..1), bite 0..1 */
  function draw(k, x, y, r, o = {}) {
    const t = o.t || 0, lx = (o.lx || 0) * 0.09, ly = (o.ly || 0) * 0.07, blink = !o.shade && (t * 0.37 + k.length * 0.21 + k.charCodeAt(0) * 0.13) % 1 < 0.035, br = sin(t * 4 + k.charCodeAt(0)) * 0.025, edge = o.edge === undefined ? 0.2 : o.edge;
    let pass = 0; const C = INKS[k][0], c = v => o.shade || v;
    const f = (color, path) => { X.beginPath(); path(); if (pass === 0) { X.strokeStyle = X.fillStyle = WHITE; X.lineWidth = edge * 2; X.stroke(); X.fill(); } else { X.fillStyle = c(color); X.fill(); } };
    const l = (color, w, path) => { X.beginPath(); path(); X.lineWidth = pass === 0 ? w + edge * 2 : w; X.strokeStyle = pass === 0 ? WHITE : c(color); X.stroke(); };
    const el = (a, b, rx, ry, q = 0) => { X.moveTo(a + cos(q) * rx, b + sin(q) * rx); X.ellipse(a, b, rx, ry, q, 0, TAU); };
    const eyes = (a, b, gap, s) => { if (pass === 0 || o.shade) return; for (const q of [-1, 1]) { X.fillStyle = WHITE; X.beginPath(); X.ellipse(a + q * gap, b, s, blink ? s * 0.14 : s * 1.1, 0, 0, TAU); X.fill(); if (!blink) { X.fillStyle = INK; X.beginPath(); X.arc(a + q * gap + lx, b + ly, s * 0.56, 0, TAU); X.fill(); } } };
    const smile = (a, b, s, color = INK) => { if (pass === 0 || o.shade) return; X.strokeStyle = color; X.lineWidth = s * 0.42; X.beginPath(); X.arc(a, b - s * 0.4, s, 0.45, PI - 0.45); X.stroke(); };
    X.save(); X.translate(x, y); X.scale(r * (1 + br), r * (1 - br)); X.lineCap = X.lineJoin = 'round';
    for (pass = edge > 0 && !o.shade ? 0 : 1; pass < 2; pass++) switch (k) {
      case 'tug': { // a magnet, feet up in the air to catch coins
        f(C, () => { X.moveTo(-0.92, -0.45); X.lineTo(-0.92, 0.02); X.arc(0, 0.02, 0.92, PI, 0, true); X.lineTo(0.92, -0.45); X.lineTo(0.42, -0.45); X.lineTo(0.42, -0.08); X.arc(0, -0.08, 0.42, 0, PI); X.lineTo(-0.42, -0.45); X.closePath(); });
        for (const q of [-1, 1]) f('#e9eaf2', () => X.roundRect(q * 0.67 - 0.25, -0.92, 0.5, 0.5, 0.08)); eyes(0, 0.52, 0.27, 0.2); if (pass && !o.shade) { X.strokeStyle = C; X.lineWidth = 0.09; for (const q of [-1, 1]) { const s = (t * 1.2 + (q > 0 ? 0.5 : 0)) % 1; X.globalAlpha = 1 - s; X.beginPath(); X.arc(q * 0.67, -1.02 - s * 0.35, 0.16, PI + 0.4, -0.4); X.stroke(); X.globalAlpha = 1; } } break; }
      case 'nib': { // nearly all mouth
        const m = 0.34 + 0.12 * sin(t * 3) + 0.17 * (o.bite || 0); f(C, () => el(0, 0, 0.98, 0.94)); f(C, () => { X.moveTo(-0.72, -0.55); X.lineTo(-0.62, -1.12); X.lineTo(-0.2, -0.85); X.closePath(); X.moveTo(0.72, -0.55); X.lineTo(0.62, -1.12); X.lineTo(0.2, -0.85); X.closePath(); });
        if (pass && !o.shade) { X.save(); X.beginPath(); X.ellipse(0, 0.32, 0.68, m, 0, 0, TAU); X.fillStyle = '#2a0b5c'; X.fill(); X.clip(); X.fillStyle = '#ff6d8a'; X.beginPath(); X.ellipse(0, 0.3 + m, 0.4, m * 0.75, 0, 0, TAU); X.fill(); X.fillStyle = WHITE; X.beginPath(); for (let i = -2; i <= 2; i++) { X.moveTo(i * 0.27 - 0.14, 0.24 - m); X.lineTo(i * 0.27 + 0.14, 0.24 - m); X.lineTo(i * 0.27, 0.5 - m + 0.06); X.closePath(); } X.fill(); X.restore(); } eyes(0, -0.42, 0.33, 0.22); break; }
      case 'lull': { // a snail that is never in a hurry
        f(C, () => { X.moveTo(-1.12, 0.86); X.quadraticCurveTo(-0.9, 0.42, -0.3, 0.42); X.lineTo(0.34, 0.42); X.quadraticCurveTo(0.42, -0.1, 0.78, -0.12); X.quadraticCurveTo(1.2, -0.08, 1.16, 0.4); X.quadraticCurveTo(1.12, 0.86, 0.7, 0.86); X.closePath(); });
        for (const q of [0.62, 1.0]) { l(C, 0.12, () => { X.moveTo(q, 0); X.lineTo(q + (q - 0.8) * 0.4, -0.42); }); f(WHITE, () => el(q + (q - 0.8) * 0.4, -0.48, 0.19, 0.19)); if (pass && !o.shade) { X.fillStyle = INK; X.beginPath(); X.arc(q + (q - 0.8) * 0.4 + lx * 0.7, -0.48 + ly, blink ? 0.03 : 0.1, 0, TAU); X.fill(); } }
        f('#ff8d5c', () => el(-0.28, -0.12, 0.74, 0.74)); if (pass && !o.shade) { X.strokeStyle = '#b8401f'; X.lineWidth = 0.13; X.beginPath(); for (let i = 0; i <= 44; i++) { const a = i / 44 * PI * 3.6 + 0.6, q = 0.05 + i / 44 * 0.5; X.lineTo(-0.28 + cos(a) * q, -0.12 + sin(a) * q); } X.stroke(); X.strokeStyle = INK; X.lineWidth = 0.08; X.beginPath(); X.arc(0.86, 0.34, 0.15, 0.3, PI - 0.6); X.stroke(); } break; }
      case 'trey': { // three leaves
        l('#137a40', 0.16, () => { X.moveTo(0, 0.4); X.quadraticCurveTo(0.05, 0.85, 0.34, 1.08); });
        for (const a of [-PI / 2, PI * 0.12, PI * 0.88]) f(a < -1 ? C : '#2fbd6c', () => { const w = sin(t * 2.4 + a) * 0.03, ax = cos(a + w), ay = sin(a + w), p = (u, v) => [ax * u - ay * v, ay * u + ax * v]; X.moveTo(0, 0); let A = p(0.35, -0.72), B = p(1.12, -0.72), D = p(0.92, 0); X.bezierCurveTo(...A, ...B, ...D); A = p(1.12, 0.72); B = p(0.35, 0.72); X.bezierCurveTo(...A, ...B, 0, 0); });
        f(C, () => el(0, 0.02, 0.52, 0.5)); eyes(0, -0.06, 0.22, 0.17); smile(0, 0.24, 0.15, '#0b4f29'); break; }
      case 'tank': { // the shell is the shield
        for (const q of [-1, 1]) f('#9bc04a', () => el(q * 0.62, 0.72, 0.25, 0.2)); f('#9bc04a', () => el(0, -0.72, 0.44, 0.4)); f(C, () => { X.moveTo(0, -0.5); X.quadraticCurveTo(0.5, -0.5, 0.92, -0.34); X.quadraticCurveTo(1.0, 0.55, 0, 1.0); X.quadraticCurveTo(-1.0, 0.55, -0.92, -0.34); X.quadraticCurveTo(-0.5, -0.5, 0, -0.5); });
        if (pass && !o.shade) { X.strokeStyle = '#3c5417'; X.lineWidth = 0.1; X.beginPath(); for (let i = 0; i <= 6; i++) X.lineTo(cos(i * PI / 3) * 0.36, 0.16 + sin(i * PI / 3) * 0.34); X.moveTo(-0.36, 0.16); X.lineTo(-0.82, 0.1); X.moveTo(0.36, 0.16); X.lineTo(0.82, 0.1); X.moveTo(-0.18, 0.46); X.lineTo(-0.3, 0.76); X.moveTo(0.18, 0.46); X.lineTo(0.3, 0.76); X.moveTo(-0.18, -0.13); X.lineTo(-0.28, -0.4); X.moveTo(0.18, -0.13); X.lineTo(0.28, -0.4); X.stroke(); } eyes(0, -0.8, 0.18, 0.15); break; }
      case 'puff': { // a round fish full of air
        const z = 0.05 * sin(t * 2.6); for (const q of [-1, 1]) f('#ffd23e', () => { X.moveTo(q * 0.7, 0.1); X.quadraticCurveTo(q * 1.2, -0.5, q * 1.52, -0.3); X.quadraticCurveTo(q * 1.36, 0, q * 1.56, 0.42); X.quadraticCurveTo(q * 1.2, 0.6, q * 0.7, 0.3); X.closePath(); }); f('#d9610a', () => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + 0.13, q = 1.16 + z; X.moveTo(cos(a - 0.17) * 0.8, sin(a - 0.17) * 0.8); X.lineTo(cos(a) * q, sin(a) * q); X.lineTo(cos(a + 0.17) * 0.8, sin(a + 0.17) * 0.8); X.closePath(); } }); f(C, () => el(0, 0, 0.86, 0.86));
        if (pass && !o.shade) { X.save(); X.beginPath(); X.arc(0, 0, 0.86, 0, TAU); X.clip(); X.fillStyle = '#ffe3b8'; X.beginPath(); X.ellipse(0, 0.74, 0.78, 0.5, 0, 0, TAU); X.fill(); X.restore(); X.fillStyle = '#e8483a'; X.beginPath(); X.ellipse(0, 0.3, 0.24, 0.17, 0, 0, TAU); X.fill(); X.fillStyle = '#7a1c12'; X.beginPath(); X.ellipse(0, 0.3, 0.12, 0.07, 0, 0, TAU); X.fill(); } eyes(0, -0.16, 0.42, 0.24); break; }
      case 'penny': { // a pig with a slot in its head
        for (const q of [-1, 1]) f('#ee5a88', () => { X.moveTo(q * 0.36, -0.66); X.lineTo(q * 0.86, -1.02); X.lineTo(q * 0.86, -0.3); X.closePath(); }); for (const q of [-1, 1]) f('#ee5a88', () => X.roundRect(q * 0.48 - 0.17, 0.6, 0.34, 0.42, 0.1)); f(C, () => el(0, 0.04, 0.98, 0.82));
        if (pass && !o.shade) { X.fillStyle = '#a8214f'; X.beginPath(); X.roundRect(-0.24, -0.66, 0.48, 0.12, 0.06); X.fill(); X.fillStyle = '#ffc0d3'; X.beginPath(); X.ellipse(lx * 0.6, 0.24, 0.36, 0.26, 0, 0, TAU); X.fill(); X.fillStyle = '#a8214f'; for (const q of [-1, 1]) { X.beginPath(); X.ellipse(q * 0.13 + lx * 0.6, 0.24, 0.06, 0.1, 0, 0, TAU); X.fill(); } } eyes(0, -0.18, 0.44, 0.18); break; }
      case 'dawn': { // the bird that is up first
        const w = sin(t * 9) * 0.22; f('#ff4b3a', () => { el(-0.24, -0.92, 0.18, 0.22); el(0.02, -1.02, 0.18, 0.24); el(0.27, -0.92, 0.16, 0.2); }); for (const q of [-1, 1]) f('#1a49c4', () => { X.moveTo(q * 0.62, -0.1); X.quadraticCurveTo(q * 1.3, -0.35 + w, q * 1.24, 0.2 + w); X.quadraticCurveTo(q * 1.05, 0.52, q * 0.6, 0.45); X.closePath(); }); f(C, () => el(0, 0.06, 0.8, 0.88));
        if (pass && !o.shade) { X.fillStyle = '#bcd2ff'; X.beginPath(); X.ellipse(0, 0.56, 0.44, 0.34, 0, 0, TAU); X.fill(); } f('#ffb01f', () => { X.moveTo(-0.2 + lx, 0.02); X.lineTo(0.2 + lx, 0.02); X.lineTo(lx, 0.36); X.closePath(); }); eyes(0, -0.26, 0.29, 0.21); break; }
    }
    X.restore();
  }
  return { draw, bg: k => INKS[k][1] };
})();
