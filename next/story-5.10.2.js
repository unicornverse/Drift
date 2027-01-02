/* THE STORY (31 December 2026, his idea: "Maybe light is what makes them alive").
   Every being has a light inside: that is its colour and its life. Without it, it is black with white eyes, but always in its own shape.
   film: the start, once (page `tale`). The king keeps the light for himself, the others sit in the dark. You jump up and take it, you are alive and run.
   lose, wait: when you are caught your light jumps out. You are black in your own shape, and it waits in the play button.
   back: you press play, it jumps back into you, you are alive.
   begin: the first second of every run. Only looks, no rules. Every one is a function of time, so each moment can be photographed.
   Simple, as in docs/light-makes-alive.png: flat black shapes, one light, nothing else. The glow is painted once. */
const Tale = (() => {
  const { sin, cos, min, max, abs, hypot, atan2, PI, exp, sqrt } = Math, K = '#07040f', NIGHT = '#281e74', LAMP = '#fffdf2';
  const E3 = v => 1 - Math.pow(1 - clamp(v, 0, 1), 3), S3 = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1), ring_ = (u, w, z) => u > 0 ? exp(-u * z) * sin(u * w) : 0; /* swings and comes to rest */

  // ---------- the light ----------
  /* its glow, 100 its radius: painted once, small, it is soft anyway */
  const glowP = () => sprite('taleGlow', 204, 204, () => { const q = X.createRadialGradient(0, 0, 0, 0, 0, 100); [[0, 'rgba(255,240,186,1)'], [.14, 'rgba(255,200,98,.92)'], [.34, 'rgba(246,122,74,.55)'], [.62, 'rgba(160,52,118,.20)'], [1, 'rgba(70,26,130,0)']].forEach(([p, c]) => q.addColorStop(p, c)); X.fillStyle = q; disc(0, 0, 100); }, 1.2);
  const whiteP = () => sprite('taleWhite', 204, 204, () => { const q = X.createRadialGradient(0, 0, 0, 0, 0, 100); [[0, 'rgba(255,253,240,.95)'], [.25, 'rgba(255,248,222,.55)'], [.55, 'rgba(255,240,200,.18)'], [1, 'rgba(255,236,190,0)']].forEach(([p, c]) => q.addColorStop(p, c)); X.fillStyle = q; disc(0, 0, 100); }, 0.8);
  const rayP = () => sprite('taleRay', 40, 220, () => { const q = X.createLinearGradient(0, 100, 0, -100); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); X.fillStyle = q; X.beginPath(); X.moveTo(-6, 100); X.lineTo(-17, -100); X.lineTo(17, -100); X.lineTo(6, 100); X.fill(); }, 0.8);
  const glow = (x, y, r, a = 1) => { if (a <= .01) return; const g = X.globalAlpha; X.globalAlpha = g * min(1, a); stamp(glowP(), x, y, 0, r / 100); X.globalAlpha = g; }, white = (x, y, r, a = 1) => { if (a <= .01) return; const g = X.globalAlpha; X.globalAlpha = g * min(1, a); stamp(whiteP(), x, y, 0, r / 100); X.globalAlpha = g; };
  /** The light itself. a: the way it flies, st: how far it is stretched along it. */
  const lamp = (x, y, r, a = 0, st = 0) => { X.save(); X.translate(x, y); X.rotate(a); X.scale(1 + st, 1 / (1 + st)); X.fillStyle = 'rgba(255,246,214,.55)'; disc(0, 0, r * 1.28); X.fillStyle = LAMP; disc(0, 0, r); X.restore(); };
  /** What it leaves behind while it flies: one soft ribbon, thin at its end. P(t): where it is. */
  const trail = (P, t, long, r, a = .6) => {
    const n = 14, A = []; for (let i = 0; i <= n; i++) A.push(P(t - long * i / n)); const [x0, y0] = A[0], [x1, y1] = A[n]; if (hypot(x1 - x0, y1 - y0) < r * .3) return;
    const L = [], R = []; for (let i = 0; i <= n; i++) { const p = A[max(0, i - 1)], q = A[min(n, i + 1)], dx = q[0] - p[0], dy = q[1] - p[1], l = hypot(dx, dy) || 1, w = r * .95 * Math.pow(1 - i / n, .85); L.push([A[i][0] - dy / l * w, A[i][1] + dx / l * w]); R.push([A[i][0] + dy / l * w, A[i][1] - dx / l * w]); }
    const q = X.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, 'rgba(255,240,190,' + a + ')'); q.addColorStop(1, 'rgba(255,190,84,0)'); X.fillStyle = q; X.beginPath(); L.forEach(([x, y], i) => i ? X.lineTo(x, y) : X.moveTo(x, y)); R.reverse().forEach(([x, y]) => X.lineTo(x, y)); X.fill();
  };
  /** Life comes in: twelve soft rays, one ring, a few drops of light. u 0..1, r the size of the body. */
  const burst = (x, y, r, u) => {
    if (u <= 0 || u >= 1) return; const g = X.globalAlpha, e = E3(u);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .13, l = r * (1.25 + .35 * hash(i + 3)) * (.35 + .65 * e), d = r * (.95 + .75 * e) + l / 2; X.globalAlpha = g * Math.pow(1 - u, 1.3) * .8; stamp(rayP(), x + cos(a) * d, y + sin(a) * d, a + PI / 2, r / 105, l / 200); }
    X.globalAlpha = g * (1 - u) * .9; X.strokeStyle = LAMP; ring(x, y, r * (.7 + 1.9 * e), r * .15 * (1 - u)); X.fillStyle = LAMP; for (let i = 0; i < 10; i++) { const a = hash(i + 1) * TAU, d = r * (.9 + 1.7 * hash(i + 20) * e); X.globalAlpha = g * (1 - u) * (1 - u); disc(x + cos(a) * d, y + sin(a) * d + r * .5 * u * u, r * .06 * (.6 + hash(i + 7))); } X.globalAlpha = g;
  };

  // ---------- the beings ----------
  const under = (x, y, r, a = .34) => { X.fillStyle = 'rgba(5,2,20,' + a + ')'; X.beginPath(); X.ellipse(x, y, max(0, r), max(0, r * .16), 0, 0, TAU); X.fill(); };
  /** Two white eyes. open 0..1 (0: it sleeps). mad 0..1: the lids come down inside. big: how wide. */
  function look(x, y, r, lx, ly, open = 1, o = {}) { // o.to: the point both look at, each for itself
    const big = o.big || 1, mad = o.mad || 0, l = hypot(lx, ly); if (l > 1) { lx /= l; ly /= l; } if (mad) ly = lerp(ly, max(ly, .15), min(1, mad * 1.4));
    for (const f of [-1, 1]) { if (o.to) { lx = (o.to[0] - x - f * r * .40) / (r * .55); ly = (o.to[1] - y) / (r * .55); const m = hypot(lx, ly); if (m > 1) { lx /= m; ly /= m; } if (mad) ly = lerp(ly, max(ly, .15), min(1, mad * 1.4)); /* the pupil never goes behind the lid */ } const cx = x + f * r * .40 + lx * r * .06, cy = y + ly * r * .05, w = r * .275 * big, h = r * .37 * big * min(1, open);
      if (open > 0 && open < .16) { X.fillStyle = WHITE; X.beginPath(); X.ellipse(cx, cy, w * .92, r * .045 * big, 0, 0, TAU); X.fill(); continue; } /* a blink: a thin white line. The round one below is only for real sleep */
      if (open <= 0) { X.strokeStyle = '#d9d2ff'; X.lineWidth = r * .075; X.lineCap = 'round'; X.beginPath(); X.arc(cx, cy - r * .06, r * .21, PI * .16, PI * .84); X.stroke(); continue; }
      X.save(); if (mad > .02) { const c = cy - h * (1.05 - .52 * mad); X.translate(cx, c); X.rotate(-f * .46 * mad); X.beginPath(); X.rect(-w * 3, 0, w * 6, h * 4); X.clip(); X.rotate(f * .46 * mad); X.translate(-cx, -c); }
      X.beginPath(); X.ellipse(cx, cy, w, h, 0, 0, TAU); X.fillStyle = WHITE; X.fill(); X.clip(); const p = r * .155 * (.9 + .1 * big), px = cx + lx * (w - p * .75), py = cy + ly * max(0, h - p * .8); X.fillStyle = K; disc(px, py, p); X.fillStyle = WHITE; disc(px + p * .34, py - p * .38, p * .32); X.restore(); }
  }
  /** How large a being really is in a pose, in parts of its radius: w its width, u and d how far it reaches up and down from its middle. Measured once from a small picture of its outline. */
  const SIZE_ = {}, POSE = { page: {}, run: { run: 1, exact: 1 }, sit: { mood: 'hit', mend: 1 } }, sizeOf = (k, form, pose) => { const id = k + form + pose; if (SIZE_[id]) return SIZE_[id]; const N = 110, z = 18, c = document.createElement('canvas'), old = X; c.width = c.height = N; X = c.getContext('2d', { willReadFrequently: true }); X.lineJoin = X.lineCap = 'round'; try { Pal.draw(k, N / 2, 48, z / Pal.BALL, { form, shade: '#000', t: .8, ...POSE[pose] }); } finally { X = old; } const A = c.getContext('2d').getImageData(0, 0, N, N).data; let l = N, r = 0, u = N, d = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (A[(y * N + x) * 4 + 3] > 120) { l = min(l, x); r = max(r, x + 1); u = min(u, y); d = max(d, y + 1); } if (r < l) return { w: 2, u: 1, d: 1 }; return SIZE_[id] = { w: (r - l) / z, u: (48 - u) / z, d: (d - 48) / z - (k === 'dot' && pose === 'sit' ? .14 : 0) }; };
  /** One of us. x, y its middle, r the radius of its body.
      life: 0 black, 1 in colour. Between: `cut` draws the part of the picture that is already (or still) in colour. eyes: [lx, ly, open, more] for the black one.
      sq: pressed flat (minus: stretched), lean: its top hangs to the side, foot: where it stands. o: how Pal draws it. */
  const EYES = { diamond: [-.13, .86] }; /* a narrow body: its eyes sit higher and are smaller */
  function being(k, x, y, r, life, { cut, eyes, sq = 0, lean = 0, foot = r, at = .10, o = {} } = {}) {
    X.save(); X.translate(x, y + foot); X.transform(1 + .6 * sq, 0, -lean, 1 - sq, 0, 0); X.translate(0, -foot);
    const draw = more => Pal.draw(k, 0, 0, r / Pal.BALL, { t: V.t, eyes: 1, ...o, ...more }), black = () => { draw({ shade: K }); const [lx, ly, op, m] = eyes || [0, 0, 1]; const [ey, ez] = EYES[k] || [0, 1]; look(0, r * (at + (o.form ? 0 : ey)), r * .92 * (o.form ? 1 : ez), lx, ly, op, m); };
    if (life <= 0) black(); else if (life >= 1) draw(); else { X.save(); X.beginPath(); X.rect(-r * 9, -r * 9, r * 18, r * 18); cut(); X.clip('evenodd'); black(); X.restore(); X.save(); X.beginPath(); cut(); X.clip(); Pal.again = 1; /* the same being, the same moment */ try { draw(); } finally { Pal.again = 0; } X.restore(); }
    X.restore();
  }
  /** One point of his crown: short, straight, spread like a real crown. The middle one is only a small seat: there the light belongs, it is the jewel. c: how far it swings to the outside (minus: to the inside). It bends a little, its tip comes last. */
  const horn = (i, c) => { const n = abs(i), f = Math.sign(i), l = n === 0 ? 34 : n === 1 ? 104 : 92, bx = i * 72, by = -210 + i * i * 11, a = i * .34 + f * c * .5, b = a + f * c * .45, tx = bx + sin(a) * l * .5 + sin(b) * l * .5, ty = by - cos(a) * l * .5 - cos(b) * l * .5, mx = bx + sin(a) * l * .55, my = by - cos(a) * l * .55, m = 7, L = [], R = []; for (let j = 0; j <= m; j++) { const u = j / m, v = 1 - u, x0 = bx - sin(a) * 30, y0 = by + cos(a) * 30, x = v * v * x0 + 2 * u * v * mx + u * u * tx, y = v * v * y0 + 2 * u * v * my + u * u * ty, dx = v * (mx - x0) + u * (tx - mx), dy = v * (my - y0) + u * (ty - my), q = hypot(dx, dy) || 1, w = lerp(36, 9, Math.pow(u, .7)); L.push([x - dy / q * w, y + dx / q * w]); R.push([x + dy / q * w, y - dx / q * w]); } X.beginPath(); L.concat(R.reverse()).forEach(([x, y], j) => j ? X.lineTo(x, y) : X.moveTo(x, y)); X.fill(); disc(tx, ty, n ? 21 : 15); };
  /** The king: one closed black shape, no arms and no hands. x, y the middle of his head, k his size (his head is 480 wide). lx, ly where he looks (to: a point), open, big his eyes, mad, sq pressed flat, tilt he leans.
      crown(i): how far each point of the crown swings out. held(): the jewel in the middle. */
  function king(x, y, k, o = {}) {
    const t = V.t, sq = (o.sq || 0) + .010 * sin(t * 1.6), c = o.crown || (() => 0); X.save(); X.translate(x, y + 330 * k); X.rotate(o.tilt || 0); X.scale(k * (1 + .5 * sq), k * (1 - sq)); X.translate(0, -330); X.fillStyle = K; horn(0, c(0)); if (o.held) { o.held(); X.fillStyle = K; }
    for (const i of [-2, 2, -1, 1]) horn(i, c(i) + .03 * sin(t * 1.5 + i * 1.4)); X.fillStyle = K;
    X.beginPath(); X.moveTo(-240, 20); X.bezierCurveTo(-240, -140, -140, -234, 0, -234); X.bezierCurveTo(140, -234, 240, -140, 240, 20); if (o.slim) { X.bezierCurveTo(240, 150, 262, 260, 296, 420); X.lineTo(330, 1500); X.lineTo(-330, 1500); X.lineTo(-296, 420); X.bezierCurveTo(-262, 260, -240, 150, -240, 20); } else { X.bezierCurveTo(240, 180, 262, 240, 400, 330); X.bezierCurveTo(500, 395, 560, 560, 580, 1500); X.lineTo(-580, 1500); X.bezierCurveTo(-560, 560, -500, 395, -400, 330); X.bezierCurveTo(-262, 240, -240, 180, -240, 20); } X.fill();
    look((o.lx || 0) * 10, 10 + (o.ly || 0) * 6, 215, o.lx || 0, o.ly || 0, o.open === undefined ? 1 : o.open, { big: o.big || .82, mad: o.mad || 0, to: o.to }); X.restore();
  }

  // ---------- the start ----------
  /* He wears the light and shows off, all the others sit in the dark. Yours has seen enough: two small hops to his side, down, a big jump over his shoulder, and it lands on the light. It is alive. He looks up: who sits there? Then you run.
     hop1, hop2: to his side. duck: it gathers itself. leap: it jumps. pop: it has the light. see: he looks up. mad: he is angry. buck: he ducks to throw it off. run, loop: as before, the start of a new player waits there */
  const T_ = { dare: .62, hop1: 1.02, hop2: 1.36, duck: 1.72, leap: 2.04, pop: 2.52, see: 2.78, mad: 3.18, buck: 3.36, run: 3.62, loop: 4.45 }, KX = 112, KY = 48, KK = .74, SEAT = [KX, KY - 259 * KK - 38], HEAD = KY - 234 * KK, WAY = [[-160, 490], [-167, 470], [-172, 448]], OTHERS = [[76, 482, 60], [208, 456, 55]] /* x, the ground, how large */;
  const night_ = (W, H) => { const q = X.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#150e45'); q.addColorStop(1, '#2b1f7a'); X.fillStyle = q; X.fillRect(-2, -2, W + 4, H + 4); };
  const hill = (x, y, c, d, w = 930) => { const q = X.createLinearGradient(0, y - 40, 0, y + 320); q.addColorStop(0, c); q.addColorStop(1, d); X.fillStyle = q; X.beginPath(); X.ellipse(x, y + 700, w, 700, 0, 0, TAU); X.fill(); X.fillRect(x - w, y + 690, w * 2, 900); };
  /** t: seconds since it began. k: which character comes to life. ground: the colour of the run it leads to. Returns where you are, in points of the screen, or null before you run. */
  function film(t, k, ground) {
    const W = V.W, H = V.H, U = min(W / 412, H / 800), z = min(W / 560, H / 1000), ox = W / 2, oy = H / 2, wide = max(930, W / z), form = k === 'dot' && !S.runs ? 0 : formOf(S.up[k]), Zr = sizeOf(k, form, 'run'), R0 = 76 * min(1.05, 2.05 / Zr.w), pose = { form, run: 1, exact: 1, kin: 'tale' } /* one pose from the first moment to the run, so nothing jumps */, side = ['fire', 'slime', 'water'].filter(q => q !== k); let out = null;
    const u = t - T_.pop, alive = u >= 0, day = u > 0 ? E3(u / .62) : 0, fall = t > T_.run ? S3(seg(t, T_.run, T_.run + .52)) * 900 : 0, dp = R0 * Zr.d;
    /* you: the foot of your body, how it is pressed, and how far you lean */
    const one = (a, b, q) => { const e = S3(seg(q, .16, .84)); return [lerp(a[0], b[0], e), lerp(a[1], b[1], e) - 34 * sin(e * PI), .13 * S3(q / .18) * (1 - S3((q - .16) / .20)) - .10 * S3((q - .18) / .20) * (1 - S3((q - .56) / .28)) + .14 * Math.pow(sin(seg(q, .78, 1) * PI), 2), .10 * Math.pow(sin(e * PI), 2)]; }; /* a small hop: down, up and over, down */
    const buck = S3(seg(t, T_.buck, T_.run - .06)), ringK = ring_(u, 17, 4.4), headSq = alive ? .21 * ringK + .12 * buck : .012 * sin(t * 2.6); /* how far his head is pressed down, with you on it */
    const you_ = t => {
      if (t < T_.hop1) return [...WAY[0], .016 * sin(t * 4) - .05 * S3(seg(t, T_.dare, T_.dare + .12)) * (1 - S3(seg(t, T_.dare + .22, T_.dare + .4))), 0]; if (t < T_.hop2) return one(WAY[0], WAY[1], seg(t, T_.hop1, T_.hop2)); if (t < T_.duck) return one(WAY[1], WAY[2], seg(t, T_.hop2, T_.duck));
      if (t < T_.leap) { const d = seg(t, T_.duck, T_.leap); return [WAY[2][0], WAY[2][1], .30 * S3(d / .8) + .012 * sin(t * 60) * seg(d, .5, 1), -.05 * S3(d)]; }
      if (t < T_.pop) { const w = seg(t, T_.leap, T_.pop), up = S3(w / .10) /* first the body shoots up, then the foot leaves the ground */, q = seg(w, .06, 1), g_ = q / .55, e = g_ < 1 ? 1 - Math.pow(1 - (g_ - .10 * (1 - exp(-g_ * 10))) / .9, 1.9) : 1, f = Math.pow(seg(q, .55, 1), 1.9), hx = S3(seg(q, .10, 1)), y0 = WAY[2][1], y1 = HEAD - 160; return [lerp(WAY[2][0], KX, hx), lerp(lerp(y0, y1, e), HEAD, f), lerp(.30, -.20, up) * (1 - S3(seg(q, .24, .58))) - .13 * sin(seg(q, .6, 1) * PI / 2), lerp(-.05, 0, up) + .17 * Math.pow(sin(min(1, q * 1.08) * PI), 2)]; }
      const joy = seg(u, .34, .72), up = joy > 0 && joy < 1 ? 30 * sin(joy * PI) : 0; return [KX, HEAD + 420 * headSq * .74 - up, lerp(-.13, .30 * exp(-u * 8) * cos(u * 25), S3(u / .034)) + .10 * ring_(u - .72, 22, 7) - .09 * sin(joy * PI) + .13 * buck, .03 * sin(u * 6) * seg(u, .2, .5)];
    }, [px, foot, sq, lean] = you_(t), scr = (x, y) => [ox + x * z, oy + y * z];
    if (t < T_.run + .54) {
      if (day < 1) night_(W, H); X.save(); X.translate(ox, oy); X.scale(z, z);
      /* the light: it sits in his crown, and when you gather yourself it feels it and leans over to you */
      const want = S3(seg(t, T_.duck, T_.leap)) * (1 - S3(seg(t, T_.leap + .1, T_.pop - .05))), take = S3(seg(t, T_.pop - .07, T_.pop)), Lx = lerp(SEAT[0] - 5 * want + 2.5 * want * sin(t * 47), px, take * .5), Ly = SEAT[1] + 2.5 * sin(t * 2.6) - 7 * want, swell = 1 + .035 * sin(t * 6) + .10 * want;
      if (!alive) { glow(Lx, Ly, 380 * swell, 1); white(Lx, Ly, 130, .5); } else { X.save(); if (day < 1) { X.beginPath(); X.arc(KX, HEAD - dp, hypot(W, H) / z * 1.1 * day, 0, TAU); X.clip(); } const far = hypot(W, H) / z; X.fillStyle = ground; X.fillRect(-far, -far, far * 2, far * 2); X.restore(); white(px, foot - dp, 400, .85 * exp(-u * 1.1) * (1 - seg(t, T_.run, T_.run + .22))); burst(px, HEAD - dp, 100, u / .8); if (u < .10) glow(px, foot - dp, 380, 1 - S3(u / .10)); }
      /* the king: proud, he looks at it, then he shows himself to the world and does not see you. Bump. His eyes: shut, wide, up to you, angry */
      { const proud = S3(seg(t, .55, .8)) * (1 - S3(seg(t, T_.pop - .02, T_.pop + .02))), shock = alive ? S3(seg(u, .10, .20)) : 0, mad = S3(seg(t, T_.mad, T_.mad + .14)), up = S3(seg(t, T_.see, T_.see + .12)), nod = proud * .5 * sin(t * 4.2), closed = alive && u < .12; X.save(); X.translate(0, fall);
        king(KX, KY, KK, { slim: 1, lx: alive ? lerp(-.05, (px - KX) / 200, up) : lerp(0, .85, proud), ly: alive ? lerp(.15, -1, up) : lerp(-1, -.15, proud), mad: alive ? .85 * mad : .30 * proud, open: closed ? .1 : t > .30 && t < .39 ? .1 : 1, big: alive ? .80 + .24 * shock * (1 - .7 * mad) : .80, sq: headSq + .012 * nod, tilt: alive ? .02 * sin(t * 38) * mad * (1 - buck) : .022 * nod + .02 * proud, crown: i => alive ? .50 * ring_(max(0, u - .03 * (abs(i) - 1)), 14, 4) + .30 * exp(-u * 7) : .05 * sin(t * 2.2 + i) }); X.restore(); }
      if (!alive) { lamp(Lx, Ly, 38 * swell * (1 - .75 * take)); }
      /* the ground in front of him, and the ones who have no light */
      if (day < 1) hill(0, 268, '#3a2b93', '#2a1f74', wide); if (day > 0) { X.save(); if (day < 1) { X.beginPath(); X.arc(KX, HEAD - dp, hypot(W, H) / z * 1.1 * day, 0, TAU); X.clip(); } hill(0, 268 + fall, mix(ground, WHITE, .14), mix(ground, '#1a0c50', .12), wide); X.restore(); }
      OTHERS.forEach(([x, fl, r], i) => { const w = u - .14 - .10 * i, hop = w > 0 && w < .34 ? 30 * sin(w / .34 * PI) : w > .44 && w < .72 ? 18 * sin((w - .44) / .28 * PI) : 0, d = r * sizeOf(side[i], 0, 'page').d, y = fl - d, seen = t > T_.hop1 + .12 + .1 * i, tx = seen ? px : Lx, ty = seen ? foot - dp : Ly, dx = tx - x, dy = ty - y, l = hypot(dx, dy) || 1, bl = !seen && t > .44 + .3 * i && t < .53 + .3 * i || seen && !alive && t > 1.66 + .16 * i && t < 1.75 + .16 * i ? .1 : 1; under(x, fl + fall, r * (.95 - hop * .009), alive ? .22 : .35); being(side[i], x, y - hop + fall, r, 0, { eyes: [dx / l, dy / l, bl, { big: 1.04 + (w > 0 ? .20 * exp(-w * 2.4) : .08 * want) }], sq: w > 0 ? -.10 * sin(hop / 30 * PI / 2) + .14 * ring_(w - .34, 20, 7) : .022 * sin(V.t * 2 + i * 2), foot: d }); });
      if (t < T_.run) { /* you */
        const high = max(0, (t < T_.leap ? lerp(WAY[0][1], WAY[2][1], seg(t, T_.hop1, T_.duck)) : WAY[2][1]) - foot); if (t < T_.pop) under(t < T_.leap ? px : WAY[2][0], t < T_.hop2 ? lerp(WAY[0][1], WAY[1][1], S3(seg(t, T_.hop1, T_.hop2))) : lerp(WAY[1][1], WAY[2][1], S3(seg(t, T_.hop2, T_.duck))), R0 * .92 * max(.25, 1 - high / 420), .34 * max(0, 1 - high / 380));
        const y = foot - dp, dare = S3(seg(t, T_.dare, T_.dare + .08)) * (1 - S3(seg(t, T_.dare + .30, T_.dare + .38))) /* it looks at the king: shall I? */, dx = lerp(Lx, KX, dare) - px, dy = lerp(Ly, KY, dare) - y, l = hypot(dx, dy) || 1, bl = t > .30 && t < .38 || t > T_.dare + .31 && t < T_.dare + .385 ? .1 : 1, gx = t > T_.pop - .16 ? 0 : dx / l, gy = t > T_.pop - .16 ? 1 : dy / l;
        being(k, px, y, R0, alive ? seg(u, 0, .20) : 0, { cut: () => { const q = R0 * 2.7 * E3(u / .20); X.moveTo(q, R0 * .5); X.arc(0, R0 * .5, q, 0, TAU); }, eyes: [gx, gy, bl, { big: 1.04 + .16 * want + .10 * seg(t, T_.leap, T_.leap + .1) }], sq, lean, foot: dp, at: -.06, o: pose }); if (alive && u < .10) white(px, y, 170, .9 * (1 - u / .10)); }
      X.restore(); }
    if (t >= T_.run) { /* you run, and they come after you: the first picture of every run */
      const v = t - T_.run, up = S3(seg(v, 0, .75)), sway = q => W * .19 * sin(max(0, q - .7) * 1.75) * S3(seg(q, .7, 1.6)), a = [ox + KX * z, oy + (HEAD + 420 * .12 * .74 - dp) * z], x = lerp(a[0], W / 2, up) + sway(v), y = lerp(a[1], H * .40, up) - 26 * U * sin(up * PI) + 5 * U * sin(v * 3.1), r = lerp(R0 * z, 34 * U, up);
      if (v >= .54) { X.fillStyle = ground; X.fillRect(-2, -2, W + 4, H + 4); }
      { const g = X.globalAlpha; X.globalAlpha = g * .20 * seg(v, .1, .5); X.fillStyle = WHITE; for (let i = 0; i < 11; i++) { const l = (70 + 90 * hash(i)) * U, sx = W * ((i * .379 + .07) % 1), s = 520 + 420 * hash(i + 5), yy = ((v * s * U + hash(i + 3) * (H + l * 2)) % (H + l * 2)) - l; pillPath(sx, yy, 2.6 * U, l); X.fill(); } X.globalAlpha = g; }
      chase(x, y, U, v - .52, 0, sway(v - .5) * .6); [[-.30, .20, 25], [.31, .185, 26]].forEach(([dx, dy, q], i) => { const e = S3(seg(v, .25 + .05 * i, .95 + .05 * i)), tx = W / 2 + sway(v - .16 - .05 * i) + dx * W * (.9 + .1 * sin(v * 1.3 + i)), hy = lerp(H + 60 * U, H * (.40 + dy) + 9 * U * sin(v * 4.2 + i * 1.7), e); if (e > 0) Foe.one('chase', tx, hy, q * U, atan2(y - hy, x - tx), { t: V.t + i, c: K, mood: 'mad', look: [x - tx, y - hy] }); });
      white(x, y, 110 * U, .7 * up); being(k, x, y, r, 1, { sq: .13 * (1 - S3(seg(v, 0, .14))) - .20 * sin(seg(v, .06, .5) * PI), foot: r * Zr.d, o: pose }); out = { x, y, r }; }
    return out;
  }
  /** The king comes up behind you like a wave: he shoots up, swings, ducks, jumps at you, misses, looks after you. His crown only swings behind his head, it never grabs: he did not want anything like hands. q0: seconds since he began. x, y: you. sink 0..1: he falls back. */
  const LEAP = { duck: .34, jump: .50, top: .66 };
  function chase(x, y, U, q0, sink = 0, sway = 0) {
    if (q0 <= 0 || sink >= 1) return; const W = V.W, H = V.H, k = .54 * U, rise = 1 - exp(-q0 * 9) * cos(q0 * 8.5), v = exp(-q0 * 9) * sin(q0 * 8.5 + .8), q = q0 < 2.5 ? q0 : (q0 - 2.5) % 2.5 /* on the start page he tries again and again */, duck = S3(seg(q, LEAP.duck, LEAP.jump)) * (1 - S3(seg(q, LEAP.jump, LEAP.jump + .07))), fly = q < LEAP.top ? S3(seg(q, LEAP.jump, LEAP.top)) : 1 - S3(seg(q, LEAP.top + .03, LEAP.top + .34)), land = q - LEAP.top - .30, aim = clamp((x - W / 2) / W, -.5, .5), miss = S3(seg(q, LEAP.top + .02, LEAP.top + .2)) * (1 - S3(seg(q, 1.7, 2.0)));
    const X0 = W / 2 + sway + aim * 80 * U * (.4 + .6 * fly), Y1 = H + (270 - 296 * rise + 20 * duck - 14 * fly) * U + 5 * U * sin(q0 * 2.6) * S3(q0 - 1) + S3(sink) * 420 * U, Y0 = max(Y1, y + 58 * U + 345 * k) /* never near you: come down and he sinks */, flop = p => p <= 0 ? 0 : .42 * S3(seg(p, LEAP.jump, LEAP.jump + .08)) * (1 - S3(seg(p, LEAP.top - .04, LEAP.top + .12))) - .45 * ring_(p - LEAP.top, 15, 4.2);
    king(X0, Y0, k, { to: [(x - X0) / k, (y - Y0) / k], mad: .8 * (1 - miss), big: .92 + .10 * miss, sq: -.15 * v + .11 * duck - .11 * fly + (land > 0 ? .11 * ring_(land, 19, 6) : 0) - .12 * S3(sink) * (1 - sink), tilt: aim * (.10 + .14 * fly) + .014 * sin(q0 * 2.1), crown: i => flop(q - .03 * abs(i)) + .38 * v });
  }

  // ---------- the first second of a run ----------
  /** He rises behind you, snaps, misses, and falls behind. You already steer. */
  function begin(t, g) { if (t <= 0 || t > 1.4) return; const U = min(V.W / 412, V.H / 800), p = g.p; chase(p.x, p.y, U, t, seg(t, .84, 1.36)); }

  // ---------- when you are caught ----------
  /* q: seconds since your light began to leave. out: it jumps out of you. go: it flies. there: it is in the play button and waits.
     o: x, y your middle, R your size, turn how you lie, fl the ground, d how deep your foot is under your middle (in R), k and form who you are, top, W, U, B { x, y, r } the play button, bg the ground */
  const LOSE = { drain: .10, out: .40, go: .56, there: 1.02 }, IDLE = 3.4;
  /** Where the light is. */
  function wayOf(q, o) {
    const { x, y, R, U, W, B } = o, s = x < W / 2 ? 1 : -1, r0 = min(R * .30, 26 * U), hx = x + s * R * .34, hy = max(o.top + 34 * U, y - R * 1.72); if (q < LOSE.out) return [x, lerp(y - R * .62, y - R * .90, S3(seg(q, LOSE.drain, LOSE.out))), r0 * S3(seg(q, LOSE.drain, LOSE.out)), 0];
    if (q < LOSE.go) { const u = E3(seg(q, LOSE.out, LOSE.go)); return [lerp(x, hx, u), lerp(y - R * .90, hy, u), r0, 0]; }
    const u = seg(q, LOSE.go, LOSE.there), e = lerp(u, u * u, .6), a = 1 - e, c1 = [clamp(hx + s * R * 1.5, 40 * U, W - 40 * U), hy - 20 * U], c2 = [clamp(B.x + s * W * .34, 40 * U, W - 40 * U), lerp(hy, B.y, .62)], b = [a * a * a, 3 * a * a * e, 3 * a * e * e, e * e * e], S_ = [[hx, hy], c1, c2, [B.x, B.y]]; return [0, 1].map(i => b.reduce((n, v, j) => n + v * S_[j][i], 0)).concat(lerp(r0, B.r, Math.pow(e, 3)), u >= 1 ? 1 : 0);
  }
  /* a small hop, now and then: the light first, you after it */
  const hopOf = (q, late = 0) => { const h = q - LOSE.there - 1.5 - late; if (h < 0) return 0; const v = h % IDLE; return v < .30 ? sin(v / .30 * PI) : 0; };
  /** How far it is night: 0..1. */
  const dusk = q => S3(seg(q, LOSE.drain, LOSE.go)), nightOf = bg => mix(bg, NIGHT, .92);
  function lose(q, o) {
    const { U, R, k, W, B } = o, a0 = X.globalAlpha, L = wayOf(q, o), n = dusk(q); if (n > 0 && !o.noNight) { X.globalAlpha = a0 * n; X.fillStyle = nightOf(o.bg); X.fillRect(-60, -60, W + 120, V.H + 120); X.globalAlpha = a0; } if (o.only) return;
    const wait_ = q >= LOSE.there, glowR = lerp(R * 1.9, B.r * 3.1, S3(seg(q, LOSE.go, LOSE.there))), hopL = hopOf(q), pulse = 1 + .05 * sin((q - LOSE.there) * 3.2); if (wait_) glow(B.x, B.y, B.r * 3.1 * pulse * (1 + .12 * hopL) * (1 + .25 * ring_(q - LOSE.there, 12, 6)), .9); else if (q > LOSE.out - .1) glow(L[0], L[1], glowR, .9 * seg(q, LOSE.out - .1, LOSE.out));
    /* you: you get up on your foot, black, and look after it */
    const sit = seg(q, .12, .34), dp = sizeOf(k, o.form || 0, 'sit').d, fy = o.fl - dp * R + 2 * U, y = lerp(o.y, fy, sit * sit), turn = o.turn * (1 - S3(sit)), low = abs(fy - o.y) > R * .1, thud = low ? .20 * ring_(q - .34, 22, 7) : 0, pop = q - LOSE.out, hop = hopOf(q, .16), drain = seg(q, LOSE.drain, LOSE.out), dx = L[0] - o.x, dy = L[1] - y, l = hypot(dx, dy) || 1, jolt = q - LOSE.there, H1 = (jolt > 0 && jolt < .26 ? .13 * sin(jolt / .26 * PI) : 0) * R + .16 * R * hop;
    const sq = thud + (pop > 0 ? .20 * ring_(pop, 19, 5.5) : -.13 * S3(drain)) - .10 * S3(seg(q, LOSE.go, LOSE.go + .2)) * (1 - seg(q, LOSE.there, LOSE.there + .2)) + .018 * sin(V.t * 2.2) * seg(q, 1.2, 1.6) - .10 * hop, lean = clamp(dx / (R * 9), -.12, .12) * S3(seg(q, LOSE.go, LOSE.there)), shake = drain > 0 && drain < 1 ? 1.6 * U * sin(q * 74) : 0;
    const bl = q > 1.5 && V.t % 3.1 < .10 ? .1 : max(.1, S3(seg(pop, -.02, .08))), foot = dp * R; under(o.x, o.fl + 1 * U, R * (o.wide || 1) * (.86 - .5 * H1 / R) * (low ? sit : 1), .30);
    being(k, o.x + shake, y - H1, R, 1 - drain, { cut: () => { /* the colour runs up to the light, black rises like a round hill */ const top = -R * 3.4, e = R * 2.6, yy = lerp(dp * R + R * .5, -R * (o.u || 1.2) - R * .3, S3(drain)); X.moveTo(-e, top); X.lineTo(e, top); X.lineTo(e, yy + R * .45); X.quadraticCurveTo(0, yy - R * .45, -e, yy + R * .45); X.closePath(); }, eyes: [dx / l, dy / l, bl, { big: 1.10 + .14 * exp(-max(0, pop) * 3) }], sq, lean, foot, at: -.06, o: { form: o.form || 0, mood: 'hit', exact: 1, from: o.from, mend: S3(seg(q, .12, .5)), dim: S3(drain * 3), on: o.bg, kin: 'tale' } });
    if (q < LOSE.out && L[2] > 0) white(L[0] + shake, L[1], R * (.35 + .75 * drain), drain); X.globalAlpha = a0; return { x: o.x, y: y - H1, r: R, lx: L[0], ly: L[1], lr: L[2], black: q >= LOSE.out ? 1 : 0, n, life: 1 - drain, mend: S3(seg(q, .12, .5)), sq, lean, dp, fl: o.fl, shade: R * (o.wide || 1) * .86, glow: wait_ ? B.r * 3.1 : glowR, from: o.from };
  }
  /** Over everything on the page: the light on its way, and in the play button. Returns how the button moves: [sx, sy, up]. */
  function wait(q, o) {
    const { B, U } = o, r0 = min(o.R * .30, 26 * U); if (q < LOSE.out) { const [x, y, r] = wayOf(q, o), a = S3(seg(q, LOSE.out - .16, LOSE.out)), g = X.globalAlpha; if (a > 0) { X.globalAlpha = g * a; lamp(x, y, r * (.6 + .4 * a)); X.globalAlpha = g; } return; } if (q < LOSE.there) { const P = v => wayOf(max(LOSE.out, v), o), [x, y, r] = P(q), [vx, vy] = P(q - .016), s = hypot(x - vx, y - vy) / .016; trail(P, q, .20, min(r, r0) * .95, .65); lamp(x, y, r, atan2(y - vy, x - vx), clamp(s / (6000 * U), 0, .2) * S3(seg(q, LOSE.go, LOSE.go + .12)) * (1 - seg(q, LOSE.there - .08, LOSE.there))); if (q < LOSE.out + .3) { const u = seg(q, LOSE.out, LOSE.out + .3), g = X.globalAlpha; X.globalAlpha = g * (1 - u) * .8; X.strokeStyle = LAMP; const [ox, oy] = wayOf(LOSE.out, o); ring(ox, oy, r0 * 1.28 + o.R * .8 * E3(u), 5 * U * (1 - u)); X.globalAlpha = g; } return; }
    const u = q - LOSE.there; if (u < .16) { const g = X.globalAlpha; X.globalAlpha = g * (1 - u / .16); lamp(B.x, B.y, B.r); X.globalAlpha = g; } if (u < .5) { const g = X.globalAlpha; X.globalAlpha = g * (1 - u / .5); X.strokeStyle = LAMP; ring(B.x, B.y, B.r * (1 + .8 * E3(u / .5)), 7 * U * (1 - u / .5)); X.globalAlpha = g; }
  }
  /** The play button while the light is in it: [across, up and down, how far it hops, how much it is the light]. */
  const button = q => { const u = q - LOSE.there, s = u > 0 ? .13 * ring_(u, 24, 6) : 0, h = hopOf(q); return [1 + s - .05 * h, 1 - s + .07 * h, h, u >= 0 ? 1 : 0]; };

  // ---------- play: it jumps back into you ----------
  const BACK_ = { meet: .24, end: .50 };
  /** u: seconds since you pressed. o: from: you as lose left you { x, y, r, sq, lean, dp, fl, shade }, lamp { x, y, r, glow } the light, or null: you still had it. to { x, y, r } your place in the run, k, form, bg, n how dark it was. only: 'night' draws the night that goes away. */
  function back(u, o) {
    const { from: F, lamp: A, to: T, k } = o, W = V.W, U = min(W / 412, V.H / 800), M = A ? BACK_.meet : .05, end = A ? BACK_.end : .34, S0 = A ? .03 : 0, go = S3(seg(u, S0, end)), at = v => { const e = S3(seg(v, S0, end)); return [lerp(F.x, T.x, e), lerp(F.y, T.y, e) - 46 * U * sin(e * PI)]; }, [x, y] = at(u), r = F.r * Math.pow(T.r / F.r, go), P = v => { const e = Math.pow(seg(v, 0, M), 1.5), [bx, by] = at(M); return [lerp(A.x, bx, e) + 34 * U * sin(e * PI) * (A.x > bx ? 1 : -1), lerp(A.y, by, e)]; }, [lx, ly] = A ? P(u) : [x, y], live = u - M;
    if (o.only) { /* the night (or the old colour) goes away round it */ const w = hypot(W, V.H) * Math.pow(seg(u, .02, .36), 1.6), g = X.globalAlpha; if (u < .36) { X.save(); X.beginPath(); X.rect(-2, -2, W + 4, V.H + 4); X.arc(live > 0 ? x : lx, live > 0 ? y : ly, w, 0, TAU, true); X.fillStyle = mix(o.bg, nightOf(o.bg), o.n || 0); X.fill('evenodd'); X.restore(); } return; }
    const h = 1 - seg(u, 0, .10); if (h > 0 && F.shade) under(F.x, F.fl, F.shade * (.7 + .3 * h), .30 * h);
    if (live < 0 && A) { const d = seg(u, .02, .10), q = lerp(A.glow || A.r * 3, F.r * 1.4, S3(seg(u, 0, M))); glow(lx, ly, q, .9 * (1 - d)); white(lx, ly, q, .9 * d); } else { white(x, y, r * 3.2 + 40 * U, .9 * seg(live, -.01, .03) * (1 - seg(live, 0, end - M))); if (A) burst(x, y, max(r, 30 * U), live / (end - M)); }
    const dx = lx - x, dy = ly - y, l = hypot(dx, dy) || 1, keep_ = 1 - S3(seg(u, 0, .09)), sq = (F.sq || 0) * keep_ + (live < 0 ? .13 * sin(seg(u, 0, .09) * PI) - .18 * S3(seg(u, .08, M)) : A ? .26 * exp(-live * 13) * cos(live * 32) * (1 - seg(u, end - .08, end)) : -.12 * sin(go * PI)), dp = F.dp || 1;
    being(k, x, y, r, !A ? F.life < 1 && u < .12 ? max(.01, u / .12) : 1 : live < 0 ? 0 : live >= .13 ? 1 : max(.01, live / .13), { cut: () => { const q = r * 2.8 * E3(A ? live / .13 : u / .12); X.moveTo(q, 0); X.arc(0, 0, q, 0, TAU); }, eyes: [dx / l, dy / l, 1, { big: 1.1 + .12 * seg(u, 0, .1) }], sq, lean: (F.lean || 0) * keep_, foot: r * dp, at: -.06, o: { form: o.form || 0, on: o.bg, exact: 1, kin: 'tale', dim: A ? 1 - seg(live, .06, .2) : (F.life === undefined ? 1 : F.life) < 1 ? 1 - seg(u, .10, .22) : 0, ...(A && live < 0 ? { mood: 'hit', mend: 1, from: F.from } : !A && u < .09 ? { mood: 'hit', mend: lerp(F.mend || 0, 1, S3(u / .09)), from: F.from } : { run: 1 }) } });
    if (live < 0 && A) { trail(P, u, .10, min(A.r, 24 * U), .7 * seg(u, 0, .06)); const v = P(u - .016); lamp(lx, ly, lerp(A.r, min(20 * U, r * .4), E3(u / .12)), atan2(ly - v[1], lx - v[0]), .17 * seg(u, .04, .14)); } return u < end;
  }

  /** For ready.js: one picture of each part, so nothing freezes later. */
  const warm = (k, form = 0) => { const W = V.W, H = V.H, U = min(W / 412, H / 800), o = { x: W / 2, y: H * .28, R: 84 * U, turn: 0, fl: H * .28 + 100 * U, d: 1.1, top: 40, k, form, W, U, B: { x: W / 2, y: H * .9, r: 47 * U }, bg: '#4a66ff' }; return [.3, 1.2, 1.9, 2.2, 2.45, 2.55, 2.7, 3.3, 3.7, 3.9, 4.4, 5, 6].map(t => () => film(t, k, '#4a66ff')).concat([.2, .35, .5, .8, 1.1, 2].map(q => () => { lose(q, o); wait(q, o); }), [.1, .26, .3, .45].map(u => () => back(u, { from: { x: o.x, y: o.y, r: o.R, dp: 1 }, lamp: o.B, to: { x: W / 2, y: H * .6, r: 19.5 }, k, form, bg: '#4a66ff', n: 1 }))); };
  /** So that nothing has to be measured in the middle of the losing moment. */
  const know = (k, form) => { sizeOf(k, form || 0, 'sit'); };
  return { know, film, begin, lose, wait, back, button, warm, ready: () => true, T: T_, LOSE, BACK: BACK_ };
})();
