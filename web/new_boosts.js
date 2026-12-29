/* New boost icons (4.11 proposal): one family of chunky soft objects. Light from the upper left, one big highlight, a rim in a deeper shade of its own colour, a soft contact shadow.
   NB.draw(X, k, r, o): icon k centred at 0, 0 with radius r on canvas X. o.shadow = false leaves out the contact shadow. Meant to be painted once into a sprite() and stamped.
   NB.col[k]: the main colour of each boost. Keys: rush freeze big scare bolt decoy swing bombs hole wind crowd beam. */
const NB = (() => {
  let C = null, LY = -1; /* 4.11 micro: LY, the one layer to paint (0 still below, 1 the part that moves, 2 still above), -1 all of it */
  const on = n => LY < 0 || LY === n;
  const PI = Math.PI;
  const col = { rush: '#f2473c', freeze: '#ff8fd8', big: '#ff8a1c', scare: '#a24ef2', bolt: '#7d86ff', decoy: '#16c9b6', swing: '#ec3a98', bombs: '#4a7dff', hole: '#22a8ec', wind: '#93d936', crowd: '#2fc46a', beam: '#ffc72e' };
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const css = a => '#' + a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const lt = (h, t) => css(rgb(h).map(v => v + (255 - v) * t));
  /* a deeper shade of the same hue: darker and a little richer, never grey or black */
  const dk = (h, t) => { const c = rgb(h), m = Math.max(...c); return css(c.map(v => (v - (m - v) * t * 0.35) * (1 - t))); };
  const a_ = (h, a) => { const c = rgb(h); return `rgba(${c.join(',')},${a})`; };

  const circ = (x, y, r) => { C.moveTo(x + r, y); C.arc(x, y, r, 0, PI * 2); };
  const ell = (x, y, rx, ry, rot = 0) => { C.moveTo(x + rx * Math.cos(rot), y + rx * Math.sin(rot)); C.ellipse(x, y, rx, ry, rot, 0, PI * 2); };

  /* One soft part: gradient lit from the upper left, an inner rim in a deeper shade. b = [cx, cy, size] of the part. */
  function part(path, h, b, o = {}) {
    const [x, y, s] = b;
    if (o.union) { C.beginPath(); path(); C.lineWidth = o.union * 2; C.strokeStyle = dk(h, 0.42); C.stroke(); o = { ...o, rim: 0 }; } /* a shape made of many: its rim goes round the outside, so the joins stay clean */
    C.beginPath(); path();
    const g = C.createRadialGradient(x - s * 0.42, y - s * 0.48, s * 0.05, x - s * 0.1, y - s * 0.1, s * 1.35);
    g.addColorStop(0, lt(h, o.lift ?? 0.42)); g.addColorStop(0.42, h); g.addColorStop(1, dk(h, o.deep ?? 0.32));
    C.fillStyle = g; C.fill();
    if (o.rim !== 0) { C.save(); C.clip(); C.beginPath(); path(); C.lineWidth = (o.rim ?? 0.075) * 2; C.strokeStyle = dk(h, 0.42); C.stroke(); C.restore(); }
  }
  /* The one big highlight: a soft white bean, clipped to its part. */
  function gleam(clip, x, y, rx, ry, rot = -0.6, a = 0.82) {
    C.save(); C.beginPath(); clip(); C.clip();
    C.save(); C.translate(x, y); C.rotate(rot); C.scale(rx, ry);
    const g = C.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.62, `rgba(255,255,255,${a * 0.85})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    C.fillStyle = g; C.beginPath(); C.arc(0, 0, 1, 0, PI * 2); C.fill(); C.restore(); C.restore();
  }
  function shade(x, y, rx, ry = rx * 0.24) {
    C.save(); C.translate(x, y); C.scale(1, ry / rx);
    const g = C.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(18,8,60,.34)'); g.addColorStop(0.6, 'rgba(18,8,60,.18)'); g.addColorStop(1, 'rgba(18,8,60,0)');
    C.fillStyle = g; C.beginPath(); C.arc(0, 0, rx, 0, PI * 2); C.fill(); C.restore();
  }
  const line = (h, w, f) => { C.beginPath(); f(); C.lineWidth = w; C.strokeStyle = h; C.stroke(); };

  const ICON = {
    /* Rush: a round chubby toy rocket, short puffy flame */
    rush(sh) {
      const h = col.rush;
      if (sh && on(0)) shade(0, 0.9, 0.56);
      const T = () => { C.translate(0.06, -0.02); C.rotate(0.62); };
      C.save(); T();
      const flame = (w, l, c) => { C.beginPath(); C.moveTo(-w, 0.5); C.bezierCurveTo(-w * 1.1, 0.5 + l * 0.5, -w * 0.3, 0.5 + l * 0.8, 0, 0.5 + l); C.bezierCurveTo(w * 0.3, 0.5 + l * 0.8, w * 1.1, 0.5 + l * 0.5, w, 0.5); C.closePath(); C.fillStyle = c; C.fill(); };
      if (on(1)) { flame(0.3, 0.7, '#ff8a24'); flame(0.21, 0.5, '#ffc93a'); flame(0.11, 0.3, '#fff4b0'); }
      if (on(2)) for (const sx of [-1, 1]) part(() => ell(sx * 0.42, 0.32, 0.15, 0.22, sx * -0.5), dk(h, 0.12), [sx * 0.42, 0.36, 0.24], { rim: 0.05 });
      const body = () => { C.moveTo(0, -0.84); C.bezierCurveTo(0.42, -0.8, 0.54, -0.2, 0.48, 0.18); C.bezierCurveTo(0.44, 0.52, 0.22, 0.6, 0, 0.6); C.bezierCurveTo(-0.22, 0.6, -0.44, 0.52, -0.48, 0.18); C.bezierCurveTo(-0.54, -0.2, -0.42, -0.8, 0, -0.84); C.closePath(); };
      if (on(2)) { part(body, h, [0, -0.1, 0.72]);
      part(() => circ(0, -0.12, 0.2), '#e6f6ff', [0, -0.12, 0.2], { rim: 0, lift: 0.6, deep: 0.25 });
      C.beginPath(); circ(0, -0.12, 0.2); C.lineWidth = 0.08; C.strokeStyle = lt(h, 0.8); C.stroke(); }
      C.restore();
      if (on(2)) gleam(() => { C.save(); T(); body(); C.restore(); }, -0.22, -0.46, 0.13, 0.26, 0.5);
    },
    /* Bubbles: a big bubble with a little shadow caught inside, two small ones */
    freeze(sh) {
      const h = col.freeze;
      if (sh && on(0)) shade(-0.1, 0.9, 0.6);
      const bub = (x, y, r, inside) => {
        if (on(inside ? 0 : 2)) { C.beginPath(); circ(x, y, r);
        const g = C.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
        g.addColorStop(0, 'rgba(255,240,252,.5)'); g.addColorStop(0.7, a_(h, 0.55)); g.addColorStop(1, a_('#c080ff', 0.85)); C.fillStyle = g; C.fill(); }
        if (inside && on(1)) inside();
        if (!on(2)) return; C.beginPath(); circ(x, y, r - r * 0.05); const s = C.createLinearGradient(x - r, y - r, x + r, y + r);
        s.addColorStop(0, '#ffffff'); s.addColorStop(0.35, '#ffb6ea'); s.addColorStop(0.7, '#a98bff'); s.addColorStop(1, '#7fd8ff'); C.lineWidth = r * 0.1; C.strokeStyle = s; C.stroke();
        gleam(() => circ(x, y, r), x - r * 0.4, y - r * 0.44, r * 0.34, r * 0.17, -0.75, 0.95);
        C.beginPath(); circ(x + r * 0.5, y + r * 0.38, r * 0.07); C.fillStyle = 'rgba(255,255,255,.8)'; C.fill();
      };
      bub(-0.12, 0.08, 0.76, () => {
        /* the trapped shadow: small, round, curled up */
        C.beginPath(); C.moveTo(-0.5, 0.36); C.bezierCurveTo(-0.52, -0.02, -0.3, -0.18, -0.1, -0.18); C.bezierCurveTo(0.12, -0.18, 0.3, -0.02, 0.28, 0.3); C.bezierCurveTo(0.2, 0.36, 0.14, 0.26, 0.06, 0.34); C.bezierCurveTo(-0.02, 0.42, -0.1, 0.3, -0.18, 0.38); C.bezierCurveTo(-0.28, 0.44, -0.38, 0.3, -0.5, 0.36); C.closePath();
        C.fillStyle = '#1c1430'; C.fill();
        C.fillStyle = '#ffffff'; C.beginPath(); ell(-0.23, 0.06, 0.055, 0.07); ell(-0.02, 0.06, 0.055, 0.07); C.fill();
      });
      bub(0.62, -0.62, 0.24); bub(0.8, -0.18, 0.13);
    },
    /* Giant: a big glossy bowling ball, a little pin tipping over beside it */
    big(sh) {
      const h = col.big;
      if (sh && on(0)) shade(0, 0.9, 0.78);
      const pin = () => { C.moveTo(0, -0.62); C.bezierCurveTo(0.14, -0.62, 0.16, -0.42, 0.1, -0.3); C.bezierCurveTo(0.06, -0.22, 0.24, -0.02, 0.24, 0.24); C.bezierCurveTo(0.24, 0.46, 0.14, 0.54, 0, 0.54); C.bezierCurveTo(-0.14, 0.54, -0.24, 0.46, -0.24, 0.24); C.bezierCurveTo(-0.24, -0.02, -0.06, -0.22, -0.1, -0.3); C.bezierCurveTo(-0.16, -0.42, -0.14, -0.62, 0, -0.62); C.closePath(); };
      if (on(1)) for (const [x, y, a, z] of [[0.6, 0.22, 0.42, 1.12]]) {
        C.save(); C.translate(x, y); C.rotate(a); C.scale(z, z);
        part(pin, '#fff6ee', [0, 0, 0.6], { rim: 0.05, deep: 0.18, lift: 0.5 });
        C.save(); C.beginPath(); pin(); C.clip(); C.fillStyle = '#ff5a4a'; C.fillRect(-0.3, -0.26, 0.6, 0.1); C.restore();
        C.restore();
      }
      const ball = () => circ(-0.3, 0.24, 0.62); if (!on(2)) return;
      part(ball, h, [-0.3, 0.24, 0.62]);
      for (const [x, y, r] of [[-0.2, -0.06, 0.09], [0.02, 0.02, 0.09], [-0.12, 0.22, 0.1]]) { C.beginPath(); ell(x, y, r, r * 0.86, 0.4); const g = C.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, dk(h, 0.62)); g.addColorStop(1, dk(h, 0.3)); C.fillStyle = g; C.fill(); }
      gleam(ball, -0.56, -0.1, 0.24, 0.14, -0.7);
    },
    /* Scare: a short chubby megaphone with a round mouth, shouting to the right */
    scare(sh) {
      const h = col.scare;
      if (sh && on(0)) shade(-0.04, 0.9, 0.62);
      C.save(); C.translate(-0.08, 0.06); C.rotate(-0.22);
      if (on(0)) { part(() => C.roundRect(-0.36, 0.08, 0.3, 0.6, 0.15), dk(h, 0.18), [-0.21, 0.38, 0.32], { rim: 0.05 });
      const cone = () => { C.moveTo(-0.5, -0.24); C.quadraticCurveTo(-0.1, -0.36, 0.3, -0.6); C.lineTo(0.3, 0.6); C.quadraticCurveTo(-0.1, 0.36, -0.5, 0.24); C.closePath(); };
      part(cone, h, [-0.1, 0, 0.7]);
      part(() => C.roundRect(-0.82, -0.27, 0.42, 0.54, 0.27), lt(h, 0.22), [-0.61, 0, 0.3], { rim: 0.05 });
      part(() => ell(0.34, 0, 0.3, 0.64), lt(h, 0.12), [0.34, 0, 0.64], { rim: 0.06 });
      C.beginPath(); ell(0.38, 0, 0.2, 0.5); let g = C.createLinearGradient(0.2, -0.5, 0.5, 0.5); g.addColorStop(0, dk(h, 0.5)); g.addColorStop(1, dk(h, 0.2)); C.fillStyle = g; C.fill();
      gleam(cone, -0.18, -0.24, 0.26, 0.09, -0.32); }
      C.lineCap = 'round';
      if (on(1)) line('#ffffff', 0.12, () => { C.arc(0.5, 0, 0.5, -0.5, 0.5); });
      C.restore();
    },
    /* Bolt: a puffy storm cloud, a fat round-cornered lightning bolt out of it */
    bolt(sh) {
      const h = col.bolt, y = '#ffd43a';
      if (sh && on(0)) shade(-0.06, 0.9, 0.52);
      const zz = () => { C.moveTo(0.04, -0.2); C.lineTo(-0.5, 0.36); C.lineTo(-0.1, 0.36); C.lineTo(-0.3, 0.88); C.lineTo(0.46, 0.14); C.lineTo(0.06, 0.14); C.lineTo(0.38, -0.2); C.closePath(); };
      C.lineJoin = 'round';
      if (on(1)) { C.beginPath(); zz(); C.lineWidth = 0.16; C.strokeStyle = dk(y, 0.38); C.stroke();
      part(zz, y, [-0.04, 0.3, 0.66], { rim: 0 });
      C.beginPath(); zz(); C.lineWidth = 0.06; C.strokeStyle = y; C.stroke(); }
      const cloud = () => { circ(-0.56, -0.24, 0.34); circ(-0.16, -0.5, 0.44); circ(0.34, -0.4, 0.4); circ(0.66, -0.14, 0.28); C.roundRect(-0.9, -0.34, 1.82, 0.42, 0.21); };
      if (!on(2)) return; part(cloud, h, [-0.06, -0.38, 0.68], { union: 0.06, lift: 0.55 });
      gleam(cloud, -0.34, -0.64, 0.26, 0.13, -0.5);
    },
    /* Decoy: an upright hand mirror, a soft dot reflected in the oval glass */
    decoy(sh) {
      const h = col.decoy;
      if (sh && on(0)) shade(0, 0.9, 0.5);
      C.save(); C.rotate(0.16);
      if (on(0)) part(() => C.roundRect(-0.15, 0.3, 0.3, 0.56, 0.15), dk(h, 0.1), [0, 0.58, 0.32], { rim: 0.06 });
      const frame = () => ell(0, -0.24, 0.56, 0.68);
      const glass = () => ell(0, -0.24, 0.4, 0.52); let g;
      if (on(0)) { part(frame, h, [0, -0.24, 0.68]);
      C.beginPath(); glass(); g = C.createLinearGradient(-0.4, -0.76, 0.4, 0.28); g.addColorStop(0, '#f6fffe'); g.addColorStop(1, '#b4ecf2'); C.fillStyle = g; C.fill(); }
      C.save(); C.beginPath(); glass(); C.clip();
      if (on(1)) { C.beginPath(); circ(0.08, -0.12, 0.25); g = C.createRadialGradient(0.0, -0.22, 0.02, 0.08, -0.12, 0.27); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(1, 'rgba(160,205,222,.9)'); C.fillStyle = g; C.fill(); }
      if (on(2)) { C.fillStyle = 'rgba(255,255,255,.75)'; C.beginPath(); C.moveTo(-0.46, -0.3); C.lineTo(-0.12, -0.84); C.lineTo(0.02, -0.84); C.lineTo(-0.38, -0.14); C.closePath(); C.fill();
      C.beginPath(); C.moveTo(-0.3, -0.04); C.lineTo(0.12, -0.74); C.lineTo(0.18, -0.74); C.lineTo(-0.24, 0.02); C.closePath(); C.fill();
      C.beginPath(); glass(); C.lineWidth = 0.08; C.strokeStyle = 'rgba(20,110,130,.22)'; C.stroke(); }
      C.restore(); C.restore();
    },
    /* Yo-yo: the two round halves seen from the side, the string up to a finger loop */
    swing(sh) {
      const h = col.swing;
      const cx = -0.2, cy = 0.26, dx = 0.36, dy = -0.06, rx = 0.42, ry = 0.68, ro = 0.12;
      C.lineCap = 'round';
      if (LY === 1) { /* only when it moves: a short gleam on the groove, that runs round as it spins */ C.save(); C.translate(cx, cy); C.rotate(ro); C.scale(rx * 0.56, ry * 0.56); C.beginPath(); C.arc(0, 0, 1, -2.5, -1.7); C.restore(); C.lineWidth = 0.09; C.strokeStyle = 'rgba(255,255,255,.85)'; C.stroke(); return; }
      if (!on(0)) return;
      if (sh) shade(-0.04, 0.92, 0.6);
      part(() => ell(cx + dx, cy + dy, rx, ry, ro), dk(h, 0.22), [cx + dx, cy + dy, ry], { rim: 0.06 });
      part(() => { C.save(); C.translate(cx + dx * 0.5, cy + dy * 0.5); C.rotate(ro); C.rect(-0.17, -0.2, 0.34, 0.4); C.restore(); }, dk(h, 0.5), [cx + dx * 0.5, cy, 0.25], { rim: 0 });
      part(() => ell(cx + 0.09, cy - 0.015, rx, ry, ro), dk(h, 0.3), [cx + 0.09, cy, ry], { rim: 0.04 });
      line(lt(h, 0.92), 0.1, () => { C.moveTo(cx + dx * 0.5, cy + dy * 0.5); C.bezierCurveTo(0.1, -0.2, 0.52, -0.36, 0.5, -0.7); });
      C.beginPath(); circ(0.48, -0.82, 0.13); C.lineWidth = 0.1; C.strokeStyle = lt(h, 0.92); C.stroke();
      const front = () => ell(cx, cy, rx, ry, ro);
      part(front, h, [cx, cy, ry]);
      C.beginPath(); ell(cx, cy, rx * 0.56, ry * 0.56, ro); C.lineWidth = 0.07; C.strokeStyle = lt(h, 0.4); C.stroke();
      part(() => ell(cx, cy, rx * 0.22, ry * 0.22, ro), lt(h, 0.55), [cx, cy, 0.13], { rim: 0 });
      gleam(front, cx - 0.16, cy - 0.32, 0.1, 0.18, 0.2);
    },
    /* Bombs: a round blue bomb, a fat curly fuse, a soft spark */
    bombs(sh) {
      const h = col.bombs;
      if (sh && on(0)) shade(-0.06, 0.9, 0.6);
      const ball = () => circ(-0.06, 0.26, 0.62);
      if (on(0)) { part(ball, h, [-0.06, 0.26, 0.62], { lift: 0.5, deep: 0.26 });
      C.save(); C.translate(0.3, -0.26); C.rotate(0.7);
      part(() => C.roundRect(-0.2, -0.16, 0.4, 0.3, 0.12), lt(h, 0.3), [0, -0.01, 0.22], { rim: 0.05 });
      C.restore();
      C.lineCap = 'round';
      line('#c99b62', 0.15, () => { C.moveTo(0.38, -0.36); C.bezierCurveTo(0.5, -0.6, 0.76, -0.5, 0.66, -0.7); });
      line('#f2d4a4', 0.08, () => { C.moveTo(0.38, -0.38); C.bezierCurveTo(0.5, -0.62, 0.76, -0.52, 0.66, -0.72); });
      gleam(ball, -0.32, -0.04, 0.24, 0.15, -0.7); } if (!on(1)) return;
      const star = (q) => { C.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4 - PI / 2, d = i % 2 ? q * 0.42 : q; C[i ? 'lineTo' : 'moveTo'](0.68 + Math.cos(a) * d, -0.8 + Math.sin(a) * d); } C.closePath(); };
      C.lineJoin = 'round'; star(0.24); C.lineWidth = 0.08; C.strokeStyle = '#ffb02a'; C.stroke(); C.fillStyle = '#ffd43a'; C.fill(); C.beginPath(); circ(0.68, -0.8, 0.07); C.fillStyle = '#fff8d0'; C.fill();
    },
    /* Hole: a round pit with a soft lip, a little swirl rising out of it */
    hole(sh) {
      const h = col.hole;
      if (sh && on(0)) shade(0, 0.86, 0.86, 0.18);
      const lip = () => ell(0, 0.4, 0.92, 0.48);
      if (on(0)) part(lip, h, [0, 0.3, 0.92], { lift: 0.5 });
      C.save(); C.beginPath(); ell(0, 0.42, 0.7, 0.32); C.clip();
      if (on(0)) { let g = C.createRadialGradient(0.04, 0.48, 0.02, 0, 0.42, 0.7); g.addColorStop(0, '#18237a'); g.addColorStop(0.55, dk(h, 0.45)); g.addColorStop(1, dk(h, 0.18));
      C.fillStyle = g; C.fillRect(-1, -1, 2, 2); }
      C.translate(0.02, 0.44); C.scale(1, 0.46); C.lineCap = 'round';
      if (on(1)) for (let k = 0; k < 3; k++) { C.beginPath(); for (let i = 0; i <= 20; i++) { const t = i / 20, a = k * 2 * PI / 3 + t * 3.2, q = 0.66 * (1 - t) + 0.06; C[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } C.lineWidth = 0.12; C.strokeStyle = a_(lt(h, 0.3), 0.6); C.stroke(); }
      C.restore(); if (!on(2)) return;
      /* two soft swooshes curling down into it: it sucks */
      const sw = (sx, y0, z) => { C.beginPath(); C.moveTo(sx * 0.78 * z, y0); C.bezierCurveTo(sx * 0.7 * z, y0 - 0.5 * z, sx * -0.3 * z, y0 - 0.62 * z, sx * -0.46 * z, y0 - 0.2 * z); C.bezierCurveTo(sx * -0.2 * z, y0 - 0.42 * z, sx * 0.46 * z, y0 - 0.4 * z, sx * 0.78 * z, y0); C.closePath(); };
      C.save(); C.translate(0.02, 0.0);
      sw(-1, 0.18, 1); C.fillStyle = lt(h, 0.55); C.fill(); C.lineWidth = 0.05; C.strokeStyle = lt(h, 0.2); C.stroke();
      sw(1, -0.18, 0.78); C.fillStyle = lt(h, 0.55); C.fill(); C.stroke();
      C.restore();
      gleam(lip, -0.5, 0.12, 0.26, 0.07, -0.22);
    },
    /* Wind: a chubby pinwheel on a short fat stick */
    wind(sh) {
      const h = col.wind;
      if (sh && on(0)) shade(0.04, 0.9, 0.42);
      C.lineCap = 'round';
      if (on(0)) part(() => C.roundRect(-0.06, 0.0, 0.2, 0.86, 0.1), '#ffd9a0', [0.04, 0.4, 0.46], { rim: 0.05 });
      const cx = 0.04, cy = -0.2;
      C.save(); C.translate(cx, cy); C.rotate(0.2);
      const blade = () => { C.moveTo(0, -0.08); C.lineTo(0, -0.66); C.bezierCurveTo(0.08, -0.74, 0.62, -0.66, 0.66, -0.16); C.quadraticCurveTo(0.34, -0.1, 0.04, 0); C.closePath(); };
      if (on(1)) for (let i = 0; i < 4; i++) { C.save(); C.rotate(i * PI / 2); part(blade, i % 2 ? dk(h, 0.2) : h, [0.26, -0.4, 0.44], { rim: 0.06, lift: 0.4 }); C.restore(); }
      C.restore();
      if (on(1)) gleam(() => { C.save(); C.translate(cx, cy); C.rotate(0.2 + PI * 1.5); blade(); C.restore(); }, cx - 0.36, cy - 0.32, 0.17, 0.09, -0.8); /* the gleam turns with its blade */
      if (on(2)) part(() => circ(cx, cy, 0.15), '#fff1d0', [cx, cy, 0.15], { rim: 0.04 });
    },
    /* Crowd: your team, three little round dots in a pyramid, a small swoosh behind them */
    crowd(sh) {
      const h = col.crowd;
      if (sh && on(0)) shade(0.06, 0.9, 0.8);
      C.lineCap = 'round';
      if (on(0)) line(a_(lt(h, 0.7), 0.9), 0.1, () => { C.moveTo(-0.96, -0.1); C.quadraticCurveTo(-0.74, -0.26, -0.5, -0.24); C.moveTo(-1.0, 0.18); C.lineTo(-0.82, 0.16); });
      const dot = (x, y, r) => { const d = () => circ(x, y, r); part(d, h, [x, y, r]); gleam(d, x - r * 0.36, y - r * 0.4, r * 0.38, r * 0.22, -0.7); };
      if (on(1)) dot(0.08, -0.3, 0.4); if (on(2)) { dot(-0.34, 0.46, 0.42); dot(0.5, 0.46, 0.42); }
    },
    /* Beam: a big chunky torch, a short wide beam out of it */
    beam(sh) {
      const h = col.beam;
      if (sh && on(0)) shade(-0.14, 0.9, 0.56);
      const T = () => { C.translate(-0.24, 0.28); C.rotate(-PI / 4); };
      C.save(); T();
      if (on(1)) { C.beginPath(); C.moveTo(-0.32, -0.56); C.lineTo(-0.62, -1.04); C.quadraticCurveTo(0, -1.2, 0.62, -1.04); C.lineTo(0.32, -0.56); C.closePath();
      let g = C.createLinearGradient(0, -0.56, 0, -1.14); g.addColorStop(0, 'rgba(255,251,222,.95)'); g.addColorStop(1, 'rgba(255,246,190,.45)'); C.fillStyle = g; C.fill(); }
      if (!on(2)) { C.restore(); return; }
      const tube = () => C.roundRect(-0.27, -0.24, 0.54, 1.02, 0.22);
      part(tube, h, [0, 0.27, 0.56], { rim: 0.06 });
      const head = () => { C.moveTo(-0.3, -0.14); C.lineTo(-0.4, -0.56); C.quadraticCurveTo(0, -0.64, 0.4, -0.56); C.lineTo(0.3, -0.14); C.closePath(); };
      part(head, dk(h, 0.14), [0, -0.36, 0.4], { rim: 0.06 });
      part(() => ell(0, -0.56, 0.4, 0.1), '#fffbe6', [0, -0.56, 0.4], { rim: 0 });
      part(() => circ(0, 0.2, 0.11), lt(h, 0.65), [0, 0.2, 0.11], { rim: 0.035 });
      C.restore();
      gleam(() => { C.save(); T(); tube(); C.restore(); }, -0.36, 0.16, 0.08, 0.3, PI / 4);
    },
  };

  /* Same optical size and the same ground line for all: [scale about the ground, shift down], measured from the silhouettes (see the sheet). */
  const FIT = { rush: [1.002, -0.090], freeze: [0.864, 0.024], big: [0.957, 0.008], scare: [0.968, 0.089], bolt: [0.810, -0.099], decoy: [1.023, 0.021], swing: [0.933, -0.073], bombs: [0.923, -0.013], hole: [0.938, -0.013], wind: [1.004, 0.010], crowd: [0.912, -0.014], beam: [0.977, -0.071] };
  function draw(X, k, r, o = {}) {
    const f = ICON[k]; if (!f) return;
    const old = C; C = X; C.save(); C.scale(r, r); C.lineJoin = 'round'; LY = o.layer === undefined ? -1 : o.layer;
    const F = o.raw ? [1, 0] : FIT[k] || [1, 0]; C.translate(0, 0.9); C.scale(F[0], F[0]); C.translate(0, -0.9 + F[1]);
    try { f(o.shadow !== false); } finally { C.restore(); C = old; LY = -1; }
  }
  /* 4.11 micro: where the part that moves turns, in the units of draw (radius 1, after FIT). */
  const PIV = { rush: [-0.231, 0.387], freeze: [-0.1, 0.12], big: [0.354, 0.777], scare: [0.291, -0.023], bolt: [0.2, -0.2], decoy: [0.06, -0.12], swing: [-0.2, 0.26], bombs: [0.68, -0.8], hole: [0.02, 0.44], wind: [0.04, -0.2], crowd: [0.08, 0.1], beam: [-0.636, -0.116] };
  const pivot = k => { const F = FIT[k] || [1, 0], p = PIV[k] || [0, 0]; return [F[0] * p[0], 0.9 + F[0] * (p[1] - 0.9 + F[1])]; };
  return { draw, col, keys: Object.keys(ICON), pivot, fit: k => (FIT[k] || [1, 0])[0] };
})();
