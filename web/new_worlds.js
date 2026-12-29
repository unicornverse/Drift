"use strict";
/* The five places as little worlds (4.11), and the edges of the road in each place.
   One clear idea each: Field a house and trees, Sea islands and a whirlpool, Storm clouds and lightning, Lava a volcano and glowing cracks, Space craters, a ring and gems.
   A world is one picture painted once (units of its radius, light from the upper left, a coloured night side, one highlight) and one or two stamps that move.
   NW.world(k, x, y, r, o): o.t its clock, o.R the size its pictures are painted for, o.small at home. NW.edge(k, t, roll, g): the signature of a place at the edges of the road. */
const NW = (() => {
  const P2 = Math.PI / 2, md = (a, n) => ((a % n) + n) % n;
  const rad = (x0, y0, r0, x1, y1, r1, L) => { const g = X.createRadialGradient(x0, y0, r0, x1, y1, r1); L.forEach((c, i) => g.addColorStop(Array.isArray(c) ? c[0] : i / (L.length - 1), Array.isArray(c) ? c[1] : c)); return g; };
  const lin = (x0, y0, x1, y1, L) => { const g = X.createLinearGradient(x0, y0, x1, y1); L.forEach((c, i) => g.addColorStop(i / (L.length - 1), c)); return g; };
  const al = (c, a) => `rgba(${rgb(c)},${a})`;
  const el = (x, y, a, b, r = 0) => { X.beginPath(); X.ellipse(x, y, Math.max(0, a), Math.max(0, b), r, 0, TAU); X.fill(); };
  const inBall = f => { X.save(); X.beginPath(); X.arc(0, 0, 1, 0, TAU); X.clip(); f(); X.restore(); };
  /* Something lying on the ball at x, y: it gets narrow towards the edge, as on a real ball. */
  const lie = (x, y, a, b, f) => { const d = Math.min(0.97, Math.hypot(x, y)), q = Math.atan2(y, x), k = Math.sqrt(1 - d * d); X.save(); X.translate(x, y); X.rotate(q); X.scale(Math.max(0.3, k), 1); X.rotate(-q); f(a, b); X.restore(); };
  /* Something standing on the rim, at the angle a from the top. */
  const stand = (a, f, s = 1) => { X.save(); X.rotate(a); X.translate(0, -0.965); X.scale(s, s); f(); X.restore(); };
  const puffs = (L, c) => { X.fillStyle = c; X.beginPath(); for (const [x, y, r] of L) { X.moveTo(x + r, y); X.arc(x, y, r, 0, TAU); } X.fill(); };
  /** Air round a world: a thin pale edge, stronger on the lit side. */
  const air = (c, a) => { X.fillStyle = rad(-0.03, -0.04, 0.96, -0.03, -0.04, 1.07, [[0, al(c, a)], [0.35, al(c, a * 0.45)], [1, al(c, 0)]]); disc(0, 0, 1.07); };
  /** The light: a coloured night side sh, the light of the page thrown back bo, one highlight. */
  const light = (sh, bo, hi = 0.28, bk = 0.5) => {
    X.fillStyle = rad(-0.42, -0.5, 0, -0.42, -0.5, 1.72, [[0, al(sh, 0)], [0.42, al(sh, 0)], [0.62, al(sh, 0.36)], [0.82, al(sh, 0.72)], [1, al(sh, 0.85)]]); disc(0, 0, 1.002);
    inBall(() => { X.fillStyle = rad(-0.13, -0.16, 0.8, -0.13, -0.16, 1.05, [[0, al(bo, 0)], [0.6, al(bo, 0)], [1, al(bo, bk)]]); disc(0, 0, 1.1); });
    X.fillStyle = rad(-0.4, -0.5, 0, -0.4, -0.5, 0.6, [[0, `rgba(255,255,255,${hi})`], [0.45, `rgba(255,255,255,${hi * 0.3})`], [1, 'rgba(255,255,255,0)']]); disc(0, 0, 1);
  };
  const ball = (a, b, c) => { X.fillStyle = rad(-0.35, -0.45, 0.05, -0.05, -0.05, 1.05, [a, b, c]); disc(0, 0, 1); };

  /* ---- what stands on the worlds ---- */
  const tree = (s = 1, c = ['#c8f7a0', '#6fd47c', '#2f9a62']) => () => { X.fillStyle = lin(0, -0.2, 0, 0.04, ['#b07a4e', '#86532f']); X.beginPath(); X.roundRect(-0.035 * s, -0.2 * s, 0.07 * s, 0.26 * s, 0.03 * s); X.fill();
    const L = [[0, -0.34, 0.17], [-0.12, -0.25, 0.12], [0.12, -0.24, 0.12]].map(([x, y, r]) => [x * s, y * s, r * s]); puffs(L, rad(-0.1 * s, -0.42 * s, 0.01, 0, -0.26 * s, 0.26 * s, c)); X.fillStyle = 'rgba(255,255,255,.35)'; el(-0.06 * s, -0.41 * s, 0.06 * s, 0.035 * s, -0.5); };
  const house = () => { X.fillStyle = lin(0, -0.22, 0, 0.06, ['#fffaf0', '#f1dcc6']); X.beginPath(); X.roundRect(-0.15, -0.21, 0.3, 0.29, 0.03); X.fill(); X.fillStyle = 'rgba(160,110,90,.18)'; X.beginPath(); X.roundRect(0.06, -0.21, 0.09, 0.29, [0, 0.03, 0.03, 0]); X.fill();
    X.fillStyle = '#d6453a'; X.beginPath(); X.roundRect(0.055, -0.44, 0.065, 0.16, 0.015); X.fill();
    X.fillStyle = lin(0, -0.42, 0, -0.18, ['#ff8a68', '#e2473b']); X.beginPath(); X.moveTo(-0.215, -0.185); X.quadraticCurveTo(-0.23, -0.2, -0.2, -0.23); X.lineTo(-0.025, -0.395); X.quadraticCurveTo(0, -0.42, 0.025, -0.395); X.lineTo(0.2, -0.23); X.quadraticCurveTo(0.23, -0.2, 0.215, -0.185); X.closePath(); X.fill();
    X.fillStyle = '#8a5138'; X.beginPath(); X.roundRect(-0.05, -0.1, 0.1, 0.18, [0.05, 0.05, 0, 0]); X.fill(); X.fillStyle = '#ffd86a'; X.beginPath(); X.roundRect(0.07, -0.15, 0.055, 0.055, 0.012); X.fill(); };
  const palm = () => {  X.lineCap = 'round'; X.strokeStyle = '#a8703f'; X.lineWidth = 0.06; X.beginPath(); X.moveTo(-0.02, 0); X.quadraticCurveTo(0, -0.22, 0.1, -0.4); X.stroke();
    const leaf = (a, l, c, d) => { X.save(); X.translate(0.1, -0.41); X.rotate(a); X.fillStyle = lin(0, -0.1, 0, 0.06, [c, d]); X.beginPath(); X.moveTo(0, 0); X.quadraticCurveTo(l * 0.45, -0.16, l, 0.05); X.quadraticCurveTo(l * 0.5, -0.02, 0, 0.03); X.closePath(); X.fill(); X.restore(); };
    leaf(-0.2, 0.36, '#5be08e', '#1f9e62'); leaf(Math.PI + 0.25, 0.34, '#42cf7c', '#17905a'); leaf(-0.95, 0.3, '#7ceaa4', '#2aa86a'); leaf(Math.PI + 1.0, 0.28, '#5be08e', '#1f9e62'); X.fillStyle = '#8a5530'; disc(0.085, -0.385, 0.032); disc(0.125, -0.38, 0.03); };
  const cloud = (s, hi, lo, sh) => { const L = [[-0.2, 0.02, 0.15], [0, -0.07, 0.21], [0.2, 0, 0.16], [0.34, 0.06, 0.1], [-0.33, 0.07, 0.09]].map(([x, y, r]) => [x * s, y * s, r * s]); if (sh) { X.save(); X.translate(0.03 * s, 0.05 * s); puffs(L, sh); X.restore(); } puffs(L, lin(0, -0.28 * s, 0, 0.16 * s, [hi, lo])); X.fillStyle = lo; X.beginPath(); X.roundRect(-0.4 * s, 0.02 * s, 0.84 * s, 0.14 * s, 0.07 * s); X.fill(); X.fillStyle = 'rgba(255,255,255,.55)'; el(-0.06 * s, -0.18 * s, 0.09 * s, 0.045 * s, -0.3); };
  /* a fat storm cloud: pale on top, deep below, one highlight */
  const storm = s => { const L = [[-0.22, 0.0, 0.17], [0, -0.1, 0.23], [0.22, -0.01, 0.17], [0.36, 0.07, 0.11], [-0.36, 0.08, 0.1], [-0.1, 0.1, 0.15], [0.12, 0.1, 0.15]].map(([x, y, r]) => [x * s, y * s, r * s]); X.save(); X.translate(0.03 * s, 0.05 * s); puffs(L, 'rgba(40,26,120,.25)'); X.restore(); puffs(L, lin(0, -0.33 * s, 0, 0.25 * s, ['#f4f2ff', '#b6b0f4', '#7a70d6'])); X.fillStyle = 'rgba(255,255,255,.6)'; el(-0.05 * s, -0.22 * s, 0.1 * s, 0.05 * s, -0.3); };
  const boltP = () => { X.lineJoin = 'round'; X.beginPath(); [[0.05, -0.3], [-0.12, 0.04], [0.0, 0.04], [-0.07, 0.32], [0.15, -0.07], [0.03, -0.07], [0.13, -0.3]].forEach(p => X.lineTo(...p)); X.closePath(); X.fillStyle = X.strokeStyle = lin(0, -0.3, 0, 0.3, ['#fffbd0', '#ffd84a', '#ffae22']); X.lineWidth = 0.04; X.fill(); X.stroke(); };
  /* a round little volcano: a soft cone with a wide mouth, a glowing lip that runs over, and light on its left side */
  const volcano = () => { const C = (a, b, c) => { X.beginPath(); X.moveTo(-0.4, 0.08); X.bezierCurveTo(-0.3, 0.04, -0.22, -0.18, -0.16, -0.27); X.quadraticCurveTo(0, -0.31, 0.16, -0.27); X.bezierCurveTo(0.22, -0.18, 0.3, 0.04, 0.4, 0.08); X.quadraticCurveTo(0, 0.14, -0.4, 0.08); X.closePath(); }; C(); X.fillStyle = lin(-0.3, 0, 0.3, 0, ['#ec8a72', '#c0525e', '#86304e']); X.fill();
    X.fillStyle = 'rgba(255,255,255,.2)'; X.beginPath(); X.moveTo(-0.34, 0.07); X.bezierCurveTo(-0.24, 0.02, -0.19, -0.16, -0.14, -0.25); X.lineTo(-0.08, -0.26); X.bezierCurveTo(-0.13, -0.14, -0.17, 0.02, -0.24, 0.09); X.closePath(); X.fill();
    X.fillStyle = '#6a2040'; el(0, -0.27, 0.16, 0.045); X.fillStyle = lin(0, -0.32, 0, -0.08, ['#fff3a0', '#ffb43a', '#ff7f2a']); X.beginPath(); X.ellipse(0, -0.275, 0.13, 0.035, 0, 0, TAU); X.fill();
    X.beginPath(); X.moveTo(0.02, -0.26); X.quadraticCurveTo(0.09, -0.25, 0.1, -0.2); X.quadraticCurveTo(0.12, -0.08, 0.09, -0.06); X.quadraticCurveTo(0.06, -0.05, 0.06, -0.12); X.quadraticCurveTo(0.05, -0.2, 0.02, -0.26); X.closePath(); X.fill(); X.beginPath(); X.moveTo(-0.1, -0.26); X.quadraticCurveTo(-0.08, -0.2, -0.085, -0.17); X.quadraticCurveTo(-0.1, -0.14, -0.115, -0.17); X.quadraticCurveTo(-0.125, -0.22, -0.1, -0.26); X.fill(); };
  const rock = s => () => { X.fillStyle = lin(0, -0.14 * s, 0, 0.06 * s, ['#b9505c', '#6a2142']); X.beginPath(); X.moveTo(-0.16 * s, 0.06 * s); X.quadraticCurveTo(-0.15 * s, -0.12 * s, -0.02 * s, -0.14 * s); X.quadraticCurveTo(0.14 * s, -0.13 * s, 0.17 * s, 0.06 * s); X.closePath(); X.fill(); };
  const gem = (c, d, e, s = 1) => () => { X.save(); X.scale(s, s); X.fillStyle = lin(0, -0.36, 0, 0.06, [c, d]); X.beginPath(); X.moveTo(-0.12, 0.06); X.lineTo(-0.11, -0.2); X.lineTo(0, -0.36); X.lineTo(0.11, -0.2); X.lineTo(0.12, 0.06); X.closePath(); X.fill(); X.fillStyle = e; X.beginPath(); X.moveTo(-0.12, 0.06); X.lineTo(-0.11, -0.2); X.lineTo(0, -0.36); X.lineTo(-0.02, 0.06); X.closePath(); X.fill(); X.fillStyle = 'rgba(255,255,255,.7)'; el(-0.05, -0.2, 0.018, 0.06, 0.2); X.restore(); };
  const crater = (x, y, a) => lie(x, y, a, a, (a) => { X.fillStyle = '#c9b6ff'; el(0, 0, a * 1.14, a * 1.06); X.fillStyle = '#7652d8'; el(0, 0, a, a * 0.92); X.fillStyle = '#9d82f0'; el(a * 0.18, a * 0.2, a * 0.74, a * 0.66); });

  /* ---- the paintings ---- */
  const PAINT = {
    field(cut) { if (!cut) { air('#eaffd0', 0.32); for (const [a, f, s] of FIELD_ON) stand(a, f, s); } /* cut: without its air and what stands on it, which then move on their own (4.11) */
      ball('#b6f08e', '#82d876', '#47ad6a'); inBall(() => { X.fillStyle = 'rgba(40,140,90,.28)'; el(0.25, 0.7, 0.9, 0.38, -0.2);
        lie(0.08, 0.4, 0.22, 0.14, (a, b) => { X.fillStyle = 'rgba(230,252,190,.75)'; el(0, 0, a * 1.15, b * 1.2); X.fillStyle = lin(0, -b, 0, b, ['#6cc8f2', '#3d9ee0']); el(0, 0, a, b); X.fillStyle = 'rgba(255,255,255,.65)'; el(-a * 0.3, -b * 0.35, a * 0.35, b * 0.2); });
        for (const [x, y] of [[0.42, -0.08], [-0.6, -0.22], [0.3, 0.58]]) lie(x, y, 0, 0, () => { for (const [dx, dy, c] of [[0, 0, '#ffffff'], [0.08, 0.035, '#ffd65e'], [-0.045, 0.07, '#ff9cc2']]) { X.fillStyle = c; disc(dx, dy, 0.045); X.fillStyle = 'rgba(255,255,255,.6)'; disc(dx - 0.012, dy - 0.014, 0.014); } }); });
      light('#0b4f5e', '#d4ff9e'); },
    sea() { air('#c8f2ff', 0.36);
      ball('#7ee4f6', '#2fa6ea', '#1768cc'); inBall(() => { X.fillStyle = 'rgba(14,70,170,.3)'; el(0.3, 0.75, 0.9, 0.4, -0.2);
        const isle = (x, y, a, b, tuft) => lie(x, y, a, b, (a, b) => { X.fillStyle = 'rgba(150,240,236,.6)'; el(0, 0, a * 1.6, b * 1.7); X.fillStyle = lin(0, -b, 0, b, ['#fff0c0', '#f3c57a']); el(0, 0, a, b); if (tuft) { X.fillStyle = '#4fcf82'; el(-a * 0.15, -b * 0.15, a * 0.5, b * 0.45); X.fillStyle = '#86e8a4'; el(-a * 0.25, -b * 0.3, a * 0.22, b * 0.18); } });
        isle(0, -0.9, 0.36, 0.16, 0); isle(0.5, -0.22, 0.2, 0.1, 0); isle(-0.55, 0.22, 0.13, 0.08, 1); isle(-0.2, 0.72, 0.07, 0.045, 0); });
      light('#082a78', '#86e0ff', 0.32); X.save(); X.translate(0.5, -0.2); X.scale(0.62, 0.62); palm(); X.restore(); },
    storm() { air('#e8e4ff', 0.3);
      ball('#e0deff', '#a9a4f2', '#6c64cc'); inBall(() => { for (const [y, h, c] of [[-0.42, 0.13, 'rgba(255,255,255,.28)'], [-0.05, 0.17, 'rgba(84,70,190,.22)'], [0.35, 0.12, 'rgba(255,255,255,.2)'], [0.72, 0.16, 'rgba(70,56,170,.25)']]) { X.fillStyle = c; el(0, y, 1.3, h, -0.12); } });
      light('#23156c', '#c9bcff', 0.36);
      X.save(); X.translate(0.04, 0.6); X.rotate(0.1); X.scale(0.9, 0.9); boltP(); X.restore();
      X.save(); X.translate(0.02, 0.1); storm(1.3); X.restore(); X.strokeStyle = 'rgba(220,226,255,.75)'; X.lineWidth = 0.026; X.lineCap = 'round'; for (const [x, y] of [[-0.36, 0.42], [-0.2, 0.5], [0.26, 0.44], [0.4, 0.52], [-0.44, 0.6]]) { X.beginPath(); X.moveTo(x, y); X.lineTo(x - 0.03, y + 0.09); X.stroke(); }
      X.save(); X.translate(0.82, -0.5); cloud(0.75, '#ffffff', '#d6d1fb', null); X.restore(); },
    lava() { air('#ffd08a', 0.3); stand(-0.85, rock(1)); stand(-1.08, rock(0.6));
      ball('#c65e64', '#963a52', '#5e1d3e'); inBall(() => { X.fillStyle = 'rgba(255,190,160,.14)'; el(-0.3, -0.5, 0.6, 0.3, -0.3); rifts(1); lie(-0.45, 0.62, 0.11, 0.07, (a, b) => { X.fillStyle = '#ff8a2e'; el(0, 0, a, b); X.fillStyle = '#ffe07a'; el(-a * 0.1, -b * 0.1, a * 0.6, b * 0.55); }); });
      light('#2a0628', '#ff9a5a', 0.24, 0.4); inBall(() => { X.fillStyle = 'rgba(60,10,40,.3)'; el(0.62, -0.5, 0.36, 0.09, 0.3); }); X.save(); X.translate(0.58, -0.6); X.rotate(0.3); X.scale(1.2, 1.2); volcano(); X.restore(); },
    space() { stand(-0.74, gem('#ff9bd6', '#e255a8', '#ffc4e8', 0.95)); stand(-0.92, gem('#66e6e2', '#25a9b8', '#b4fbf4', 0.6)); stand(0.82, gem('#66e6e2', '#25a9b8', '#b4fbf4', 0.85));
      ball('#dccaff', '#a184f6', '#6a44d8'); inBall(() => { X.fillStyle = 'rgba(110,70,210,.3)'; el(0.35, 0.7, 0.8, 0.35, -0.3); crater(-0.36, -0.3, 0.2); crater(0.42, 0.14, 0.15); crater(-0.1, 0.55, 0.11); crater(0.5, -0.5, 0.07); crater(-0.7, 0.25, 0.07); });
      light('#1c0e5e', '#b9a2ff', 0.3); },
  };
  /* What stands on the field: angle on the rim, picture, size. The trees sway, the house stays. */
  const FIELD_ON = [[-0.6, tree(1.25), 1], [-0.95, tree(0.85, ['#d4f8a6', '#58c474', '#24865a']), 1], [0.66, house, 1.05], [1.02, tree(0.8), 1]];
  /* Lava: a few long rifts, wide in the middle, thin at the ends. k: how wide. */
  const RIFT = [[[-0.92, -0.1], [-0.5, 0.1], [-0.15, -0.3], [0.3, -0.42]], [[-0.1, -0.2], [0.05, 0.05], [0.35, 0.2], [0.75, 0.55]], [[-0.75, 0.55], [-0.4, 0.4], [-0.05, 0.6], [0.3, 0.45]], [[0.35, -0.05], [0.55, 0.0], [0.7, -0.2], [0.95, -0.15]]];
  function rifts(k, core) { for (const [p0, p1, p2, p3] of RIFT) { const N = 26, A = [], B = []; for (let i = 0; i <= N; i++) { const t = i / N, b = j => (1 - t) ** 3 * p0[j] + 3 * (1 - t) ** 2 * t * p1[j] + 3 * (1 - t) * t * t * p2[j] + t ** 3 * p3[j], x = b(0), y = b(1), e = 0.002, t2 = Math.min(1, t + e), dx = (1 - t2) ** 3 * p0[0] + 3 * (1 - t2) ** 2 * t2 * p1[0] + 3 * (1 - t2) * t2 * t2 * p2[0] + t2 ** 3 * p3[0] - x || 0.001, dy = (1 - t2) ** 3 * p0[1] + 3 * (1 - t2) ** 2 * t2 * p1[1] + 3 * (1 - t2) * t2 * t2 * p2[1] + t2 ** 3 * p3[1] - y, l = Math.hypot(dx, dy) || 1, w = (core ? 0.026 : 0.064) * k * Math.pow(Math.sin(t * Math.PI), 0.55) * (0.75 + 0.5 * hash(i * 3.1 + p0[0] * 9)); A.push([x - dy / l * w, y + dx / l * w]); B.push([x + dy / l * w, y - dx / l * w]); }
      if (!core) { X.fillStyle = 'rgba(255,140,60,.35)'; X.lineWidth = 0.09 * k; X.strokeStyle = 'rgba(255,120,60,.22)'; X.beginPath(); for (let i = 0; i <= N; i++) { const [a, b] = A[i], [c, d] = B[i]; i ? X.lineTo((a + c) / 2, (b + d) / 2) : X.moveTo((a + c) / 2, (b + d) / 2); } X.stroke(); X.fillStyle = '#ff8a2e'; }
      X.beginPath(); [...A, ...B.reverse()].forEach(([x, y], i) => i ? X.lineTo(x, y) : X.moveTo(x, y)); X.closePath(); X.fill(); if (!core) { X.fillStyle = '#ffd35a'; X.beginPath(); const C = A.map(([a, b], i) => { const [c, d] = B[B.length - 1 - i]; return [a + (c - a) * 0.3, b + (d - b) * 0.3]; }), D = A.map(([a, b], i) => { const [c, d] = B[B.length - 1 - i]; return [a + (c - a) * 0.7, b + (d - b) * 0.7]; }); [...C, ...D.reverse()].forEach(([x, y], i) => i ? X.lineTo(x, y) : X.moveTo(x, y)); X.closePath(); X.fill(); } } }

  /* ---- pictures, painted once ---- */
  const pic = (n, R, w, h, f, q = 1) => sprite('nw_' + n + R, R * w, R * h, () => { X.scale(R, R); f(); }, q);
  const base = (k, R) => pic(k, R, 3.2, 3.2, PAINT[k]);
  /* 4.11: the field in parts, so that its trees can sway: its air, each thing on the rim (its foot in the middle of its picture), and the ball */
  const fieldS = R => pic('fieldcut', R, 2.2, 2.2, () => PAINT.field(1)), fairS = R => pic('fair', R, 2.3, 2.3, () => air('#eaffd0', 0.32)), onS = (i, R) => pic('fon' + i, R, 1.5, 1.5, () => { const [q, f, s] = FIELD_ON[i]; X.rotate(q); X.scale(s, s); f(); }); /* turned once, when painted */
  const puffP = (a, b) => puffs([[-0.09, 0.02, 0.1], [0.05, -0.03, 0.13], [0.15, 0.04, 0.08]], lin(0, -0.16, 0, 0.12, [a, b]));
  const smokeS = R => pic('smoke', R, 0.6, 0.45, () => { puffP('rgba(255,236,226,.95)', 'rgba(232,170,170,.85)'); X.fillStyle = 'rgba(255,255,255,.5)'; el(0.02, -0.09, 0.06, 0.03, -0.3); });
  const wispS = R => pic('wisp', R, 0.7, 0.45, () => { puffP('#ffffff', '#cfc8fb'); X.fillStyle = 'rgba(255,255,255,.7)'; el(0.03, -0.1, 0.06, 0.03, -0.3); });
  const cloudS = R => pic('cloud', R, 1, 0.6, () => cloud(0.9, '#ffffff', '#dbe9f2', null));
  const whirlS = R => pic('whirl', R, 0.9, 0.9, () => { X.fillStyle = rad(0, 0, 0.02, 0, 0, 0.42, ['#0d3f96', '#1660c4', '#2a92e2', 'rgba(47,166,234,0)']); disc(0, 0, 0.42); X.strokeStyle = '#e4fbff'; X.lineCap = 'round'; for (let j = 0; j < 3; j++) for (let i = 0; i < 20; i++) { const q = i / 20, f = q => [Math.cos(j / 3 * TAU + q * 3.6) * lerp(0.4, 0.08, q), Math.sin(j / 3 * TAU + q * 3.6) * lerp(0.4, 0.08, q)]; X.lineWidth = 0.012 + 0.04 * Math.sin(q * Math.PI); X.beginPath(); X.moveTo(...f(q)); X.lineTo(...f(q + 0.055)); X.stroke(); } });
  const crestS = R => pic('crest', R, 0.5, 0.18, () => { X.strokeStyle = 'rgba(228,250,255,.85)'; X.lineWidth = 0.04; X.lineCap = 'round'; X.beginPath(); X.moveTo(-0.18, 0.02); X.quadraticCurveTo(-0.09, -0.06, 0, 0.02); X.quadraticCurveTo(0.09, -0.06, 0.18, 0.02); X.stroke(); });
  const boltS = R => pic('bolt', R, 0.7, 0.9, () => { X.scale(0.9, 0.9); boltP(); X.globalCompositeOperation = 'source-atop'; X.fillStyle = 'rgba(255,255,255,.55)'; X.fillRect(-1, -1, 2, 2); });
  const glowS = R => pic('glow', R, 1.2, 1.2, () => { X.fillStyle = rad(0, 0, 0, 0, 0, 0.55, [[0, 'rgba(255,250,220,.8)'], [0.4, 'rgba(240,236,255,.35)'], [1, 'rgba(240,236,255,0)']]); disc(0, 0, 0.55); });
  const hotS = R => pic('hot', R, 2.1, 2.1, () => inBall(() => { X.fillStyle = '#fff6b8'; rifts(1, 1); }));
  const emberS = R => pic('ember', R, 0.12, 0.12, () => { X.fillStyle = rad(0, 0, 0, 0, 0, 0.05, ['#fff3a0', '#ffb43a', 'rgba(255,127,42,0)']); disc(0, 0, 0.05); });
  const moonS = R => pic('moon', R, 0.4, 0.4, () => { X.fillStyle = rad(-0.05, -0.06, 0.01, 0, 0, 0.16, ['#fffdf4', '#ffe9bd', '#e0b684']); disc(0, 0, 0.15); X.fillStyle = 'rgba(190,140,90,.35)'; disc(0.05, 0.03, 0.035); disc(-0.04, 0.07, 0.022); });
  const ringS = (R, front) => pic('ringt' + front, R, 3.4, 1.9, () => { X.rotate(-0.24); X.beginPath(); X.rect(-2, front ? 0 : -1, 4, 1); X.clip(); X.scale(1, 0.27); const g = X.createLinearGradient(-1.6, -1, 1.6, 1); g.addColorStop(0, '#fff0cf'); g.addColorStop(0.55, '#ffcf8f'); g.addColorStop(1, '#ee9a6a'); for (const [r, w, c] of [[1.5, 0.16, g], [1.33, 0.05, 'rgba(255,214,170,.55)']]) { X.strokeStyle = c; X.lineWidth = w; X.beginPath(); X.arc(0, 0, r, 0, TAU); X.stroke(); } if (!front) { X.globalCompositeOperation = 'source-atop'; X.fillStyle = 'rgba(60,24,110,.35)'; X.fillRect(-2, -4, 4, 8); } });

  /** o.t: its clock. 4.11: o.rot a slow turn, o.sx / o.sy how it is squashed when touched, o.poke seconds since it was touched: then its one thing answers (the whirlpool spins, lightning, embers, the moon runs round, the trees sway). */
  function world(k, x, y, r, o) {
    const R = Math.max(10, Math.round(o.R || r)), z = r / R, t = calm ? 1.3 : o.t, a0 = X.globalAlpha, p = calm || !(o.poke >= 0) ? 9 : o.poke, kick = p < 4 ? Math.exp(-p * 2.4) : 0; X.save(); X.translate(x, y); /* 4.11.1: never rotate a whole world, it is the slowest thing to draw */ if (o.sx) X.scale(o.sx, o.sy || 1);
    if (k === 'space') { const a = t * 0.55 + (p < 9 ? TAU * (1 - Math.exp(-p * 2.6)) : 0), px = Math.cos(a) * 1.42 * r, py = Math.sin(a) * 0.3 * r, c = Math.cos(-0.24), s = Math.sin(-0.24), moon = () => stamp(moonS(R), px * c - py * s, px * s + py * c, 0, z * 0.85 * (1 + 0.16 * Math.sin(a)) * (1 + 0.12 * kick));
      if (!o.small) { X.fillStyle = WHITE; for (let i = 0; i < 6; i++) { const q = [-1.1, 1.02, -1.95, 2.0, 2.75, -2.7][i], d = [1.52, 1.42, 1.44, 1.46, 1.34, 1.3][i], w = p < 9 ? Math.max(0, Math.sin(clamp((p - i * 0.06) / 0.4, 0, 1) * Math.PI)) : 0; X.globalAlpha = a0 * Math.min(1, 0.3 + 0.55 * Math.abs(Math.sin(t * 0.8 + i * 2)) + w * 0.6); star(Math.sin(q) * d * r, -Math.cos(q) * d * r, r * (0.04 + 0.03 * hash(i + 6)) * (1 + w * 0.7)); } X.globalAlpha = a0; }
      stamp(ringS(R, ''), 0, 0, 0, z); if (Math.sin(a) < 0) moon(); stamp(base(k, R), 0, 0, 0, z); stamp(ringS(R, 1), 0, 0, 0, z); if (Math.sin(a) >= 0) moon(); }
    else if (k === 'field' && p >= 3) { stamp(base(k, R), 0, 0, 0, z); const hop = 0; stamp(cloudS(R), (-0.8 + 0.1 * Math.sin(t * 0.24)) * r, (0.32 + 0.02 * Math.sin(t * 0.7) - 0.1 * hop) * r, 0, z); } /* 4.11.1: at rest the field is one picture; only when you poke it its trees sway on their own */
    else if (k === 'field') { stamp(fairS(R), 0, 0, 0, z); FIELD_ON.forEach(([q], i) => { const h = i === 2 ? 0.12 : 1, w = (0.022 * Math.sin(t * 1.2 + i * 1.9) + (p < 3 ? 0.24 * Math.exp(-p * 3.4) * Math.sin(Math.max(0, p - i * 0.05) * 13) : 0)) * h; const d = 0.965 + 0.0, m = w * 0.32 * r; stamp(onS(i, R), Math.sin(q) * d * r + Math.cos(q) * m, -Math.cos(q) * d * r + Math.sin(q) * m, 0, z); }); /* sway: a small move along the rim, no turning */
      stamp(fieldS(R), 0, 0, 0, z); const hop = p < 2 ? Math.exp(-p * 3) * Math.abs(Math.sin(p * 8)) : 0; stamp(cloudS(R), (-0.8 + 0.1 * Math.sin(t * 0.24) + 0.05 * kick) * r, (0.32 + 0.02 * Math.sin(t * 0.7) - 0.1 * hop) * r, 0, z * (1 + 0.08 * kick)); }
    else { stamp(base(k, R), 0, 0, 0, z);
      if (k === 'sea') { for (const [i, cx, cy, s] of [[0, 0.5, -0.22, 0.8], [1, -0.05, 0.12, 0.7], [2, 0.55, 0.62, 0.6]]) { const b = 1 + 2.5 * kick; X.globalAlpha = a0 * 0.7; stamp(crestS(R), (cx + 0.035 * b * Math.sin(t * 1.1 + i * 1.7)) * r, (cy + 0.012 * b * Math.cos(t * 1.1 + i * 1.7)) * r, 0, z * s); } X.globalAlpha = a0; const sp = p < 9 ? 7 * (1 - Math.exp(-p * 1.5)) : 0, pu = p < 3 ? 0.18 * Math.exp(-p * 3.2) * Math.cos(p * 11) : 0; X.save(); X.translate(0.26 * r, 0.42 * r); X.scale(1, 0.62); stamp(whirlS(R), 0, 0, -t * 1.2 - sp, z * 0.7 * (1 + pu)); X.restore(); }
      else if (k === 'storm') { X.globalAlpha = a0 * 0.92; stamp(wispS(R), (-0.74 + 0.13 * Math.sin(t * 0.2) + 0.025 * Math.sin(p * 40) * kick) * r, (-0.64 + 0.02 * Math.sin(t * 0.5)) * r, 0, z * 0.62); X.globalAlpha = a0;
        const c = t / 2.8, q = (c - Math.floor(c)) * 2.8, f0 = q < 0.07 ? 1 : q < 0.13 ? 0.25 : q < 0.4 ? 1 - (q - 0.13) / 0.27 : 0, fp = p < 0.07 ? 1 : p < 0.13 ? 0.3 : p < 0.2 ? 0.95 : p < 0.6 ? 0.95 * (1 - (p - 0.2) / 0.4) : 0, f = Math.max(f0, fp); if (f > 0.02) { X.globalAlpha = a0 * f * (fp > f0 ? 0.2 : 0.14); X.fillStyle = WHITE; disc(0, 0, r); X.globalAlpha = a0 * f; stamp(glowS(R), 0.04 * r, 0.62 * r, 0, z * 1.2 * (1 + 0.25 * (fp > f0 ? fp : 0))); stamp(boltS(R), 0.04 * r, 0.6 * r, 0.1, z); X.globalAlpha = a0; } }
      else if (k === 'lava') { X.globalAlpha = a0 * Math.min(1, 0.35 + 0.35 * Math.sin(t * 1.7) + 0.6 * kick); stamp(hotS(R), 0, 0, 0, z); X.globalAlpha = a0; const vx = 0.58 + Math.sin(0.3) * 0.33, vy = -0.6 - Math.cos(0.3) * 0.33;
        for (let j = 0; j < 2; j++) { const q = md(t / 3.6 + j * 0.5, 1); if (q > 0.72) continue; const w = q / 0.72; X.globalAlpha = a0 * 0.6 * Math.sin(w * Math.PI); stamp(smokeS(R), (vx + 0.07 * w) * r, (vy - 0.08 - 0.34 * w) * r, 0, z * (0.35 + 0.55 * w)); }
        if (p < 1.3) { const w = p / 1.3; X.globalAlpha = a0 * 0.75 * (1 - w) * Math.min(1, p * 12); stamp(smokeS(R), (vx + 0.05 * w) * r, (vy - 0.1 - 0.42 * ease(w)) * r, 0, z * (0.5 + 0.9 * ease(w))); for (let j = 0; j < 11; j++) { const an = -Math.PI / 2 + 0.3 + (hash(j * 4.1) - 0.5) * 1.9, v = 0.8 + 0.7 * hash(j + 21), q = Math.max(0, p - j * 0.012); X.globalAlpha = a0 * Math.max(0, 1 - q / 1.05); stamp(emberS(R), (vx + Math.cos(an) * v * q) * r, (vy + Math.sin(an) * v * q + 1.5 * q * q) * r, 0, z * (1.5 - q)); } }
        for (let j = 0; j < 4; j++) { const q = md(t * 0.45 + j / 4, 1); X.globalAlpha = a0 * Math.sin(q * Math.PI); stamp(emberS(R), (vx + 0.12 * q + 0.05 * Math.sin(q * 9 + j)) * r, (vy - 0.4 * q) * r, 0, z * (1 - 0.5 * q)); } X.globalAlpha = a0; } }
    X.restore();
  }

  /* ---------- in a run: the edges of the road. The ground stays one flat colour, the middle stays free, its one danger stays clear ---------- */
  const TL = 520, edgeS = k => sprite('nwe' + k + V.W, V.W, TL, () => { const W = V.W, H = TL; X.translate(-W / 2, -H / 2); SIDE[k](W, H); }, 0.6);
  /* where a thing at the edge stands: i-th of n, on both sides, never in the middle 64 % */
  const side = (i, s) => { const l = i % 2 === 0, u = hash(i * 3.3 + s) * 0.17; return l ? u : 1 - u; };
  const twice = (H, y, m, f) => { for (const o of y < m ? [0, H] : y > H - m ? [0, -H] : [0]) f(y + o); };
  const SIDE = {
    sea(W, H) { X.strokeStyle = WHITE; X.lineCap = 'round'; for (let i = 0; i < 12; i++) { const x = W * side(i, 1), y = H * (i + 0.5) / 12 + 20 * (hash(i + 5) - 0.5), l = 16 + 14 * hash(i + 2); X.globalAlpha = 0.3 + 0.16 * hash(i + 9); X.lineWidth = 3.6; twice(H, y, 30, y => { X.beginPath(); X.moveTo(x - l, y); X.quadraticCurveTo(x - l / 2, y - 7, x, y); X.quadraticCurveTo(x + l / 2, y - 7, x + l, y); X.stroke(); }); } },
    storm(W, H) { for (let i = 0; i < 2; i++) { const l = i === 0, x = l ? -W * 0.02 : W * 1.02, s = Math.min(W, 520) * 0.15; twice(H, H * (i ? 0.75 : 0.25), 140, y => { for (const [c, o, a] of [['#120c48', s * 0.12, 0.16], [WHITE, 0, 0.15], [WHITE, -s * 0.14, 0.1]]) { X.fillStyle = c; X.globalAlpha = a; X.beginPath(); for (const [p, q, r] of [[0, 0, 0.9], [0.7, 0.45, 0.6], [0.55, -0.55, 0.62], [0.2, 1.05, 0.55], [0.1, -1.1, 0.5]]) { const cx = x + (l ? p : -p) * s, cy = y + q * s + o; X.moveTo(cx + r * s, cy); X.arc(cx, cy, r * s, 0, TAU); } X.fill(); } }); }
      X.strokeStyle = WHITE; X.lineCap = 'round'; for (let i = 0; i < 16; i++) { const x = W * side(i, 4) + (i % 2 ? -1 : 1) * W * 0.08, y = H * hash(i * 2.1 + 3), l = 24 + 22 * hash(i + 7); X.lineWidth = 2.2; X.globalAlpha = 0.18 + 0.1 * hash(i + 1); twice(H, y, 60, y => { X.beginPath(); X.moveTo(x, y); X.lineTo(x - l * 0.25, y + l); X.stroke(); }); } },
    lava(W, H) { for (let i = 0; i < 4; i++) { const l = i % 2 === 0, x = l ? -W * 0.04 : W * 1.04, y = H * (i + 0.5) / 4 + 40 * (hash(i + 3) - 0.5), r = Math.min(W, 520) * (0.2 + 0.06 * hash(i + 8)); twice(H, y, r, y => { X.fillStyle = rad(x, y, 0, x, y, r, [[0, 'rgba(255,226,140,.42)'], [0.45, 'rgba(255,190,90,.2)'], [1, 'rgba(255,170,80,0)']]); X.beginPath(); X.arc(x, y, r, 0, TAU); X.fill(); }); }
      X.fillStyle = '#ffe9a8'; for (let i = 0; i < 14; i++) { const x = W * side(i, 13), y = H * hash(i * 2.9 + 1), z = 1.2 + 1.4 * hash(i + 4); X.globalAlpha = 0.35 + 0.3 * hash(i + 6); X.beginPath(); X.arc(x, y, z, 0, TAU); X.fill(); } },
    space(W, H) { X.fillStyle = WHITE; for (let i = 0; i < 30; i++) { const e = i < 24, x = e ? W * side(i, 7) : W * (0.25 + 0.5 * hash(i + 40)), y = H * hash(i * 1.7 + 11), z = (e ? 1 : 0.7) * (0.9 + 1.4 * Math.pow(hash(i + 60), 2)); X.globalAlpha = (e ? 0.6 : 0.3) + 0.35 * hash(i + 5); if (z > 1.9) star(x, y, z * 2.2); else { X.beginPath(); X.arc(x, y, z, 0, TAU); X.fill(); } } },
  };
  /** The edges of a place, running with the road. roll: how far it went. */
  function edge(k, t, roll) { if (!SIDE[k]) return; const { W, H } = V, s = edgeS(k), v = { sea: 0.8, storm: 0.55, lava: 1, space: 0.25 }[k], o = Math.round(md(roll * v, TL) * V.D) / V.D, sw = k === 'sea' && !calm ? Math.round(6 * Math.sin(t * 1.4) * V.D) / V.D : 0; for (let y = o - TL; y < H + 10; y += TL) X.drawImage(s.c, sw, y, W, TL);
    const a0 = X.globalAlpha; if (k === 'lava' && !calm) { const e = emberS(60); for (let i = 0; i < 8; i++) { const q = md(t * (0.16 + 0.06 * hash(i)) + hash(i + 3), 1), x = W * side(i, 12) + 14 * Math.sin(t * 1.3 + i * 2), y = H * (1.05 - q * 1.15) + roll * 0 ; X.globalAlpha = a0 * 0.9 * Math.sin(q * Math.PI); stamp(e, x, y, 0, 1.7 + 1.1 * hash(i + 8)); } }
    if (k === 'space' && !calm) { X.fillStyle = WHITE; for (let i = 0; i < 5; i++) { const x = W * side(i, 21), y = md(H * hash(i + 31) + roll * 0.25, H + 40) - 20, f = Math.max(0, Math.sin(t * (0.9 + 0.5 * hash(i)) + i * 2.1)); if (f < 0.3) continue; X.globalAlpha = a0 * f * 0.8; star(x, y, 4 + 3 * f); } }
    X.globalAlpha = a0; }
  const on = () => (window.__runStyle || 'N') !== 'A', worldOn = () => (window.__worldStyle || 'N') === 'N';
  return { world, edge, on, worldOn };
})();
