/* A sketch, not in the game: NOBODY CAN HOLD YOU. The king has the character you play in his hands, and it gets out in the way of its own material (31 December 2026, 23:26 "make it"). Water, Fire, Slime. python tools/checks/story_sketch.py out.png hold-you 3 */
window.SK = (n, W0, H0) => {
  const Z = W0 / 620, W = 620, H = H0 / Z, B = '#07040f', t = 1.3; X.save(); X.scale(Z, Z); X.beginPath(); X.rect(0, 0, W, H); X.clip();
  const oval = (x, y, a, b, c) => { X.fillStyle = c; X.beginPath(); X.ellipse(x, y, a, b, 0, 0, TAU); X.fill(); };
  const night = () => { const q = X.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#150e45'); q.addColorStop(1, '#2b1f7a'); X.fillStyle = q; X.fillRect(0, 0, W, H); };
  /* one closed black shape: head, shoulders, and out of the picture */
  const giant = (x, y, k, tip = 0) => { X.save(); X.translate(x, y); X.scale(k, k); X.fillStyle = B; X.strokeStyle = B; X.lineCap = 'round'; X.lineJoin = 'round';
    for (let i = -2; i <= 2; i++) { const a = i * .33 + tip * (1 + .2 * Math.abs(i)), l = 118 - 13 * Math.abs(i), bx = i * 74, by = -196 + i * i * 15; X.save(); X.translate(bx, by); X.rotate(a); X.beginPath(); X.moveTo(-36, 40); X.bezierCurveTo(-24, -10, -13, -l * .6, -9, -l); X.lineTo(9, -l); X.bezierCurveTo(13, -l * .6, 24, -10, 36, 40); X.fill(); disc(0, -l - 10, 21); X.restore(); }
    X.beginPath(); X.moveTo(-240, 20); X.bezierCurveTo(-240, -140, -140, -234, 0, -234); X.bezierCurveTo(140, -234, 240, -140, 240, 20); X.bezierCurveTo(240, 180, 262, 240, 400, 330); X.lineTo(470, 1400); X.lineTo(-470, 1400); X.lineTo(-420, 330); X.bezierCurveTo(-262, 240, -240, 180, -240, 20); X.fill(); X.restore(); };
  const eyes = (x, y, k, lx, ly, o = {}) => { for (const f of [-1, 1]) { const cx = x + f * 88 * k, w = 47 * k * (o.big || 1), h = 62 * k * (o.big || 1); X.save(); if (o.mad) { X.translate(cx, y - h * .42); X.rotate(-f * .36); X.beginPath(); X.rect(-w * 3, 0, w * 6, h * 4); X.clip(); X.rotate(f * .36); X.translate(-cx, -(y - h * .42)); } X.beginPath(); X.ellipse(cx, y, w, h, 0, 0, TAU); X.fillStyle = '#fff'; X.fill(); X.clip(); const p = 25 * k * (o.pin || 1); X.fillStyle = B; disc(cx + lx * (w - p * .8), y + ly * (h - p * .8), p); X.fillStyle = '#fff'; disc(cx + lx * (w - p * .8) + p * .36, y + ly * (h - p * .8) - p * .38, p * .3); X.restore(); } };
  const tint = (x, y, r, c, a = 1) => { const h = [1, 3, 5].map(i => parseInt(c.substr(i, 2), 16)).join(), q = X.createRadialGradient(x, y, 0, x, y, r); [[0, .95], [.22, .62], [.5, .24], [.78, .06], [1, 0]].forEach(([p, v]) => q.addColorStop(p, 'rgba(' + h + ',' + v + ')')); X.globalAlpha = a; X.fillStyle = q; disc(x, y, r); X.globalAlpha = 1; };
  const warm_ = (x, y, r, a = 1) => { const q = X.createRadialGradient(x, y, 0, x, y, r); [[0, 'rgba(255,236,170,1)'], [.16, 'rgba(255,190,84,.95)'], [.36, 'rgba(244,110,70,.62)'], [.62, 'rgba(140,40,110,.28)'], [1, 'rgba(60,20,120,0)']].forEach(([p, c]) => q.addColorStop(p, c)); X.globalAlpha = a; X.fillStyle = q; disc(x, y, r); X.globalAlpha = 1; };
  const lamp = (x, y, r) => { X.fillStyle = 'rgba(255,246,214,.55)'; disc(x, y, r * 1.28); X.fillStyle = '#fffdf2'; disc(x, y, r); };
  /* a round, soft hand from the side f; open: how far the fingers are from the middle */
  const hand = (x, y, f, open, o = {}) => { X.save(); X.translate(x, y); X.scale(f, 1); X.rotate(o.a || 0); X.strokeStyle = B; X.fillStyle = B; X.lineCap = 'round'; X.lineJoin = 'round'; X.lineWidth = 170; X.beginPath(); X.moveTo(-430, 330); X.quadraticCurveTo(-330, 110, -200, 20); X.stroke(); X.beginPath(); X.ellipse(-176, 2, 88, 98, 0, 0, TAU); X.fill(); [[-60, 0, 66], [2, 24, 72], [64, 2, 64]].forEach(([dy, b, w]) => { X.lineWidth = w; X.beginPath(); X.moveTo(-190, dy * .8); X.quadraticCurveTo(-120 - open * .5, dy - 14, -46 - open + b, dy); X.stroke(); }); X.restore(); };
  const drop = (x, y, r, c, a = 0) => { X.save(); X.translate(x, y); X.rotate(a); X.fillStyle = c; X.beginPath(); X.moveTo(0, -r * 1.9); X.bezierCurveTo(r * .5, -r * .8, r, -r * .3, r, r * .1); X.arc(0, r * .1, r, 0, PI); X.bezierCurveTo(-r, -r * .3, -r * .5, -r * .8, 0, -r * 1.9); X.fill(); X.fillStyle = 'rgba(255,255,255,.75)'; disc(-r * .35, r * .15, r * .2); X.restore(); };
  const hx = 310, hy = 690, C = ['#3fb8ff', '#ff8a2c', '#7be05a'][n]; night();
  if (n === 0) { /* water runs through his fingers and is whole again below */
    giant(310, 372, 1.06); tint(hx, hy + 20, 300, C, .85); tint(hx, 990, 250, C, .7); eyes(310, 380, 1.1, 0, .95, { big: 1.08, pin: .85 });
    const q = X.createLinearGradient(0, hy - 60, 0, 960); q.addColorStop(0, '#9fe6ff'); q.addColorStop(.5, '#4cc3ff'); q.addColorStop(1, '#2aa2f5'); X.fillStyle = q; X.beginPath(); X.moveTo(262, hy - 70); X.bezierCurveTo(286, hy - 92, 334, hy - 92, 358, hy - 70); X.bezierCurveTo(338, hy, 332, 770, 326, 830); X.bezierCurveTo(324, 870, 328, 900, 340, 940); X.lineTo(280, 940); X.bezierCurveTo(292, 900, 296, 870, 294, 830); X.bezierCurveTo(288, 770, 282, hy, 262, hy - 70); X.fill();
    hand(hx, hy + 4, 1, 4); hand(hx, hy + 4, -1, 4); drop(236, 846, 15, '#5cc9ff'); drop(392, 872, 19, '#4cc3ff'); drop(372, 806, 9, '#8fdcff'); you('water', 310, 972, 122, { mood: 'happy', lx: 0, ly: 0 });
  }
  if (n === 1) { /* fire: ouch */
    giant(310, 430, 1.06, .05); tint(310, 770, 380, C, 1); X.strokeStyle = '#fff'; X.lineWidth = 17; X.lineCap = 'round'; X.lineJoin = 'round'; for (const f of [-1, 1]) { X.beginPath(); X.moveTo(310 + f * 142, 392); X.lineTo(310 + f * 66, 438); X.lineTo(310 + f * 142, 484); X.stroke(); }
    X.fillStyle = '#fff'; X.beginPath(); X.ellipse(310, 540, 24, 20, 0, 0, TAU); X.fill(); X.fillStyle = B; X.beginPath(); X.ellipse(310, 541, 14, 11, 0, 0, TAU); X.fill();
    you('fire', 310, 780, 142, { mood: 'happy', lx: 0, ly: 0 });
    for (const f of [1, -1]) hand(310 - f * 140, 742, f, 36, { a: -.42 });
  }
  if (n === 2) { /* slime: longer and longer */
    giant(310, 372, 1.06, -.04); tint(hx, 780, 380, C, .8); eyes(310, 380, 1.1, 0, .9, { big: 1.0 }); const g = X.createLinearGradient(0, 560, 0, 940); g.addColorStop(0, '#b6f77c'); g.addColorStop(1, '#5fd04a'); X.fillStyle = g;
    X.beginPath(); X.moveTo(120, 640); X.bezierCurveTo(190, 700, 262, 760, 296, 880); X.lineTo(324, 880); X.bezierCurveTo(358, 760, 430, 700, 500, 640); X.lineTo(540, 700); X.bezierCurveTo(440, 740, 384, 820, 376, 940); X.lineTo(244, 940); X.bezierCurveTo(236, 820, 180, 740, 80, 700); X.fill();
    X.save(); X.globalAlpha = .45; X.strokeStyle = '#f2ffd8'; X.lineWidth = 8; X.lineCap = 'round'; X.beginPath(); X.moveTo(166, 706); X.quadraticCurveTo(226, 752, 246, 846); X.stroke(); X.restore();
    hand(222, 660, 1, 26, { a: -.1 }); hand(398, 660, -1, 26, { a: -.1 }); you('slime', 310, 952, 132, { mood: 'happy', lx: 0, ly: 0 });
  }
  X.restore();
};
