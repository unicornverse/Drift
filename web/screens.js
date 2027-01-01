/* Every screen except the field of play. One idea holds them together: the white dot. It starts a run, it leads back, it resumes. */
const UI = (() => {
  // ---------- colour ----------
  const lum = c => { const [r, g, b] = rgb(c).map(v => (v /= 255) <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const memo = new Map(), once = (k, f) => { let v = memo.get(k); if (v === undefined) { if (memo.size > 1500) memo.clear(); memo.set(k, v = f()); } return v; };
  const on = c => once('on' + c, () => contrast(WHITE, c) >= 4.5 || contrast(WHITE, c) > contrast(INK, c) ? WHITE : INK); // small text on a flat colour
  const other = c => c === WHITE ? INK : WHITE;
  const size = (s, px, max) => once('f' + px.toFixed(1) + '|' + max.toFixed(1) + '|' + s, () => fit(s, px, max));
  const wide = (s, px) => once('w' + px.toFixed(1) + '|' + s, () => { X.font = face(px); return X.measureText(s).width; });

  // ---------- state ----------
  let colNow = COLS[0], colWas = COLS[0], cur = 'home', prev = null, tt = 0, inn = true, from = { x: 0, y: 0 }, hits = [], press = null, pr = {}, last = { x: 0, y: 0 }, started = false, floods = [], base = null, side = 1, left0 = 0;
  let bestA = { m: null, d: 1, t: 9 }, erase = 0, erased = 0, gotT = 9, gotI = -1, gotF = 0, nopeT = 9, one = 'dot', pick = null, turnT = 9, turnC = null, turnO = { x: 0, y: 0 }, turnD = 0, peek = -1, peekT = 0, nudge = -1, restT = 0, demo = 0, demoT = 0, demoLen = 3, cash = S.coins, flying = [], count = 0, taught = { d: 0, x: 0, y: 0, hide: 0, g: null }, hint = 0, over = {}, sw0 = null, knobs = {};
  const dot = { x: 0, y: 0, r: 0 }, was = { x: 0, y: 0, r: 0, c: WHITE, g: 1 }, seen = { c: WHITE, g: 1 }, log = [];
  const api = { debug: false, log };

  // ---------- the grid every screen shares ----------
  const u = () => clamp(Math.min(V.W / 412, V.H / 892), 0.8, 1.5), M = () => clamp(V.W * 0.06, 20, 48), z = n => Math.max(13, n * u());
  const col = () => inn ? Game.col() : colWas, head = () => V.top + M() * 0.7 + 26 * u(), floor = () => V.H - V.bottom - M() * 0.85, GAP = () => 12 * u(), CUR = () => 28 * u(), PILL = () => 54 * u(), backR = () => 24 * u();
  const have = k => S.orbs >= ORBS[k].need;
  /** Where things go on any screen. A: the big picture. B: what you press, never wider than a hand likes. Upright they stand one above the other, on a wide screen side by side. x: the middle, l and r: the edges. */
  const wideS = () => V.W > V.H * 1.2, pane = () => { const m = M(), W = V.W, box = (x, w) => ({ x, w, l: x - w / 2, r: x + w / 2 }); if (wideS()) { const w = (W - m * 3) / 2; return { wide: true, A: box(m + w / 2, w), B: box(W - m - w / 2, w) }; } return { wide: false, A: box(W / 2, W - m * 2), B: box(W / 2, Math.min(W - m * 2, Math.max(400, 470 * u()))) }; };

  // ---------- text, buttons, motion ----------
  const note = (kind, id, x, y, w, h, a) => { const m = X.getTransform(), k = 1 / V.D; log.push({ kind, id, x: (x * m.a + m.e) * k, y: (y * m.d + m.f) * k, w: w * m.a * k, h: h * m.d * k, a, inn, screen: cur }); };
  function T(s, x, y, px, color, a = 1, align = 'center') {
    if (a <= 0.004) return; const g = X.globalAlpha; X.globalAlpha = g * Math.min(1, a); X.fillStyle = color; X.font = face(px); X.textAlign = align; X.textBaseline = 'alphabetic'; X.fillText(s, x, y + px * 0.36); X.globalAlpha = g; // 0.36 puts the middle of the capitals on y
    if (api.debug) { const m = X.measureText(s); note('text', s, x - m.actualBoundingBoxLeft, y + px * 0.36 - m.actualBoundingBoxAscent, m.actualBoundingBoxLeft + m.actualBoundingBoxRight, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, a); log[log.length - 1].px = px * X.getTransform().a / V.D; log[log.length - 1].c = color; }
  }
  /** A place that can be tapped. o.down: acts at once, for starting a run. */
  function hit(id, x, y, w, h, act, o) { if (!inn) return; w = Math.max(48, w); h = Math.max(48, h); hits.push({ id, x: x - w / 2, y: y - h / 2, w, h, act, ...o }); if (api.debug) note('hit', id, x - w / 2, y - h / 2, w, h, 1); }
  /** Draws something that gives way while it is pressed: a little smaller, a little lower. k: how much, less for large things. */
  function held(id, x, y, f, k = 0.085) { const v = pr[id] ? pr[id].v : 0; if (Math.abs(v) < 0.002) { f(); return; } const s = 1 - k * v; X.save(); X.translate(x, y + 1.6 * v * u()); X.scale(s, s); X.translate(-x, -y); f(); X.restore(); }
  /* A page changes in GLIDE seconds: the new colour runs out from the finger, the old things leave at once to one side, the new ones glide in from the other. It never waits, and it can be interrupted at any moment. */
  const GLIDE = 0.28, LEAVE = 0.07;
  /** Where the i-th thing of a screen is on its way in (rises a little, with a small overshoot) or out. */
  function at(i = 0, far = 15) {
    if (!inn) { const q = clamp(tt / LEAVE, 0, 1); return { a: (1 - q) * left0, k: 1 - q * 0.06, y: 0 }; }
    const q = clamp((tt - (left0 ? LEAVE * 0.75 : 0) - Math.min(i * 0.015, 0.04)) / 0.19, 0, 1); return { a: clamp(q * 2, 0, 1), k: calm ? 1 : spring(q), y: calm ? 0 : (1 - spring(q)) * far };
  }
  /** What a press feels like is said when the finger lands (see down), what it does is heard when it lifts. */
  const tap = () => Snd.fx('tap'), nope = () => { nopeT = 0; Snd.fx('back'); buzz('tick'); }, shake = () => nopeT < 0.32 && !calm ? Math.sin(nopeT * 52) * 5 * u() * (1 - nopeT / 0.32) : 0;

  // ---------- small signs, one family with the orb signs: flat shapes on a box of 24, one line width, sharp ends, holes that are really holes ----------
  const LINE = 3.8;
  function icon(k, x, y, s, c, back) {
    X.save(); X.translate(x, y); X.scale(s / 13, s / 13); X.fillStyle = X.strokeStyle = c; X.lineWidth = LINE; X.lineCap = X.lineJoin = 'round'; X.beginPath(); void back;
    const line = (...p) => { p.forEach((v, i) => i % 2 ? 0 : i ? X.lineTo(v, p[i + 1]) : X.moveTo(v, p[i + 1])); }, shape = (...p) => { line(...p); X.closePath(); }, circle = (a, b, r) => { X.moveTo(a + r, b); X.arc(a, b, r, 0, TAU); X.closePath(); }, fill = () => { X.fill('evenodd'); X.lineWidth = 2.8; X.stroke(); X.lineWidth = LINE; }; /* a filled shape gets a round edge */
    if (k === 'scores') { shape(-11, 11, -11, 3.4, -3.8, 3.4, -3.8, -1.6, 3.8, -1.6, 3.8, 6, 11, 6, 11, 11); circle(0, -7.4, 4.2); fill(); } // you on the steps
    else if (k === 'settings') { for (const q of [-1, 1]) { const a = q * 4.4; line(-11, q * 5.6, a - 6.6, q * 5.6); line(a + 6.6, q * 5.6, 11, q * 5.6); } X.stroke(); X.beginPath(); circle(-4.4, -5.6, 4.7); circle(4.4, 5.6, 4.7); fill(); }
    else if (k === 'home') { shape(0, -11.4, 11, -1.4, 11, 10.6, -11, 10.6, -11, -1.4); X.moveTo(-3.6, 10.6); X.lineTo(-3.6, 4.6); X.arc(0, 4.6, 3.6, Math.PI, 0); X.lineTo(3.6, 10.6); X.closePath(); fill(); }
    else if (k === 'share') { line(0, 5, 0, -6); X.stroke(); X.beginPath(); shape(0, -11.6, 6.8, -4.2, -6.8, -4.2); fill(); X.beginPath(); line(-9.1, 1, -9.1, 9.1, 9.1, 9.1, 9.1, 1); X.stroke(); }
    else if (k === 'again') { ring(-0.4, 0.9, 8.2, LINE, 0.1, 5.2); X.beginPath(); shape(11.4, -10.6, 11.4, 0.4, 1.6, -4); fill(); }
    else if (k === 'music') { circle(-6, 7, 4.6); circle(6.4, 5, 4.6); shape(-5.2, 7, -5.2, -8.6, 11, -11.2, 11, 5, 7.4, 5, 7.4, -5.4, -1.4, -4, -1.4, 7); fill(); }
    else if (k === 'sound') { shape(-11.4, -4.4, -6.6, -4.4, 0.4, -10.4, 0.4, 10.4, -6.6, 4.4, -11.4, 4.4); fill(); ring(1.6, 0, 7.2, LINE - 0.4, -0.95, 0.95); }
    else if (k === 'buzz') { X.roundRect(-5, -11, 10, 22, 3); X.fill(); X.beginPath(); line(-9.6, -6, -9.6, 6); line(9.6, -6, 9.6, 6); X.stroke(); }
    else if (k === 'left' || k === 'right') { const q = k === 'left' ? 1 : -1; line(4.6 * q, -9, -4.4 * q, 0, 4.6 * q, 9); X.lineWidth = LINE + 0.4; X.stroke(); }
    X.restore();
  }
  /** Inside the dot: 1 is the play sign, -1 is the way back, 2 is next. */
  function glyph(x, y, r, g, c, a = 1) {
    if (r < 13 || a <= 0) return; X.save(); X.globalAlpha *= a; X.translate(x, y); X.fillStyle = X.strokeStyle = c; X.lineJoin = X.lineCap = 'round';
    const p = clamp(g, 0, 1), b = clamp(-g, 0, 1);
    if (p > 0.02) { const s = r * 0.33 * p; X.lineWidth = r * 0.24 * p; X.beginPath(); X.moveTo(-s * 0.56, -s); X.lineTo(s * 1.06, 0); X.lineTo(-s * 0.56, s); X.closePath(); X.fill(); X.stroke(); } /* soft corners, like everything here */
    if (b > 0.02) { const s = r * 0.36 * b; X.lineWidth = r * 0.17; X.beginPath(); X.moveTo(s * 0.5, -s); X.lineTo(-s * 0.5, 0); X.lineTo(s * 0.5, s); X.stroke(); }
    X.restore();
  }
  api.icon = icon;
  /** One black creature: dart, chase, pounce, pack, wall, blast, maw. */
  const foe = (k, x, y, r, a, c, o) => { o = { t: V.t, c, bad: c, ...o }; if (Lands.one(k, x, y, r, a, o)) return; if (typeof Foe !== 'undefined' && Foe.one) Foe.one(k, x, y, r, a, o); else Uni.foe(k === 'wall' || k === 'blast' ? k : 'dart', x, y, r, a, o); };
  /* A boost as a thing: soft, round, the same on every page. shade: a flat colour, for one that is not yours yet. */
  const PAGE = { rush: '#ef5136', boomer: '#d9561f', gun: '#0f8f8a', works: '#3b2a9c', big: '#8a2f9e', fly: '#e98a12', bolt: '#e5487f', decoy: '#0c8577', swing: '#3d49b8', bombs: '#2f93d6', hole: '#f0a43a', wind: '#c4476a', crowd: '#5a3bb0', beam: '#7a2f8f' }, tint = k => PAGE[k] || NIGHT; // the page of each: a ground on which it stands out
  const boost = (k, x, y, r, shade, sg) => { if (r < 1) return; if (shade) Uni.sign(k, x, y, r, shade, sg || shade); else Uni.sign(k, x, y, r); };
  /** A gift, a heart or a treasure. o.shade: one flat colour, for what you do not have yet. */
  const thing = (k, x, y, r, o) => { if (r >= 1) Thing.draw(k, x, y, r, calm ? 0 : V.t, o); };
  /** A gem and how many. Gives back its width. align: 'right' puts its right edge at x. */
  const gems = (x, y, n, px, c, a = 1, align) => { const s = points(n), w = px * 1.35 + wide(s, px), l = align === 'right' ? x - w : align === 'left' ? x : x - w / 2; X.save(); X.globalAlpha *= a; thing('gem', l + px * 0.52, y, px * 0.6, { still: 1 }); T(s, l + px * 1.35, y, px, c, 1, 'left'); X.restore(); return w; };
  /** How the field looks under the words. */
  const look = k => { const L = Uni.look(k); return !k || !L.bg ? { ...L, bg: null } : L; };

  // ---------- the look every screen shares: one open colour, one big thing in the middle, round buttons and pills that belong to the dot ----------
  const GOLD = '#ffc928', DUSK = '#2b2070', say3 = c => once('s3' + c, () => contrast(WHITE, c) >= 2.45 ? WHITE : INK); // for words of 18 px and more on a flat colour
  /** Two lines of about the same length, or one if it fits. */
  const lines = (s, px, max) => once('l' + px.toFixed(1) + '|' + max.toFixed(0) + '|' + s, () => { if (wide(s, px) <= max) return [s]; const w = s.split(' '); let b = [s], best = 1e9; for (let i = 1; i < w.length; i++) { const p = [w.slice(0, i).join(' '), w.slice(i).join(' ')], m = Math.max(wide(p[0], px), wide(p[1], px)); if (m < best) { best = m; b = p; } } return b; });
  const near = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < 80; };
  /** A quiet tone of the ground: what is not the main thing. */
  const tone = (c, k = 0.2) => once('t' + k + c, () => lum(c) < 0.045 ? mix(c, WHITE, k * 0.7) : mix(c, '#1a0b3a', k)), fillPill = (x, y, w, h, c) => { X.fillStyle = c; pillPath(x, y, Math.max(h, w), h); X.fill(); };
  /** A pill you press. o: ground, fill, ink, word, art (a sign in front), price, coin (a coin in front), part (0..1, how full), px, e. */
  function pill(id, x, y, w, h, o, act, i = 1) {
    const e = o.e || at(i), yy = y + e.y; X.save(); X.globalAlpha *= e.a; if (o.pop && o.pop !== 1) { X.translate(x, y); X.scale(o.pop, o.pop); X.translate(-x, -y); }
    held(id, x, yy, () => {
      fillPill(x, yy, w, h, o.fill); if (o.part > 0) { X.save(); pillPath(x, yy, w, h); X.clip(); const q = Math.max(h, w * o.part); fillPill(x - w / 2 + w * o.part - q / 2, yy, q, h, o.part_); X.restore(); }
      const price = o.gem || (o.price ? points(o.price) : ''), full = px => wide(o.word, px) + (o.coin || o.art ? px * 1.55 : 0) + (price ? px * 0.8 + px * 1.45 + wide(price, px) : 0) + (o.go ? px * 1.05 : 0); let px = o.px || z(21); const max = w - h * 0.6; if (full(px) > max) px *= max / full(px); let l = x - full(px) / 2;
      if (o.coin) { Uni.chip(l + px * 0.55, yy, px * 0.56, 0.25); l += px * 1.55; } if (o.art) { o.art(l + px * 0.5, yy, px * 0.62); l += px * 1.55; } T(o.word, l, yy, px, o.ink, 1, 'left'); if (o.go) icon('right', l + wide(o.word, px) + px * 0.75, yy, px * 0.4, o.ink); if (price) { l += wide(o.word, px) + px * 0.8; if (o.gem) thing('gem', l + px * 0.55, yy, px * 0.62, { still: 1 }); else Uni.chip(l + px * 0.55, yy, px * 0.56, 0.25); T(price, l + px * 1.45, yy, px, o.ink, 1, 'left'); }
    }); X.restore(); if (act) hit(id, x, y, w, h, act);
  }
  /** A round-cornered card with a picture in it. x, y: its corner. n: when it comes in. open: the picture never reaches over the edge, so nothing has to be cut. */
  function card(id, x, y, w, h, r, fill, n, art, act, open) {
    const e = at(n); X.save(); X.globalAlpha *= e.a; held(id, x + w / 2, y + h / 2, () => { X.fillStyle = fill; pillPath(x + w / 2, y + e.y + h / 2, w, h, Math.min(r, h / 2)); X.fill(); if (open) { art(x, y + e.y); return; } X.save(); X.clip(); art(x, y + e.y); X.restore(); }, 0.05); X.restore(); if (act) hit(id, x + w / 2, y + h / 2, w, h, act);
  }
  /** The way into a run on the end screen: the white dot with the play sign. */
  const PR = () => 47 * u(), dockY = () => V.H - V.bottom - PR() - 30 * u(), sideX = () => Math.min(V.W * 0.33, 150 * u());
  function playDot(x, y, r, ground, e, t = V.t) { X.save(); X.globalAlpha *= e.a; y += e.y; if (!calm) for (let i = 0; i < 2; i++) { const v = (t * 0.42 + i / 2) % 1, a = X.globalAlpha; X.strokeStyle = WHITE; X.globalAlpha = a * 0.45 * (1 - v); ring(x, y, r + v * 15 * u(), 3); X.globalAlpha = a; } X.fillStyle = WHITE; disc(x, y, r); glyph(x, y, r, 1, INK); X.restore(); if (api.debug && inn) note('dot', 'start', x - r, y - r, r * 2, r * 2, 1); }
  /** A coin and a number to the right of it. */
  function purse(x, y, n, px, c, a = 1) { if (a <= 0.004) return; X.save(); X.globalAlpha *= Math.min(1, a); Uni.chip(x, y, px * 0.56, 0.25); X.restore(); T(points(n), x + px * 1.0, y, px, c, a, 'left'); }
  function pursed(right, y, n, px, c, a) { purse(right - wide(points(n), px) - px * 1.0, y, n, px, c, a); }

  // ---------- easy, medium, hard: the same pill at home and in the top scores, so it travels between them ----------
  const MODE = Object.keys(MODES), swAt = v => v === 'home' ? (S.runs ? homeL().mode : null) : v === 'scores' ? scoresL().mode : null, thumb = {};
  /** A quiet round track. The white thumb lies under the chosen one and slides. q: where it is: x (its middle), y, w. */
  function modes(q, al, dt, tapOn) {
    const W = q.w, y = q.y, h = modeH(), n = MODE.length, g = 5 * u(), cw = (W - g * 2) / n, at_ = i => q.x - W / 2 + g + cw * (i + 0.5), want = MODE.indexOf(S.mode), px = Math.min(...MODE.map(m => size(MODES[m].name, z(17), cw - 14 * u()))), track = tone(col(), 0.26);
    if (thumb.k === undefined) thumb.k = want; thumb.k = lerp(thumb.k, want, calm ? 1 : 1 - Math.exp(-dt * 18));
    X.save(); X.globalAlpha *= al; fillPill(q.x, y, W, h, track); const go_ = clamp(Math.abs(want - thumb.k), 0, 1); fillPill(at_(thumb.k), y, cw * (1 + 0.16 * go_), (h - g * 2) * (1 - 0.12 * go_), WHITE); // it stretches while it runs
    MODE.forEach((m, i) => { const x = at_(i), s = MODES[m].name; held('mode' + i, x, y, () => T(s, x, y, px, Math.abs(thumb.k - i) < 0.5 ? INK : on(track))); if (tapOn) hit('mode' + i, x, y, cw, h, () => tapOn(i)); }); X.restore();
  }
  const modeH = () => Math.max(48, 52 * u());
  function modeSwitch(dt) {
    const a = swAt(cur), b = prev && swAt(prev); if (!a && !(b && tt < LEAVE)) { sw0 = null; return; } let to = a || b, al = 1; const home = a && cur === 'home';
    if (a) { const q = clamp(tt / GLIDE, 0, 1), k = calm ? ease(q) : spring(q); if (sw0) to = { x: lerp(sw0.x, a.x, k), y: lerp(sw0.y, a.y, k), w: lerp(sw0.w, a.w, ease(q)) }; else { inn = true; const e = at(home ? 2 : 1); to = { ...a, y: a.y + e.y }; al = e.a; } } else al = 1 - clamp(tt / LEAVE, 0, 1);
    if (a) inn = true; modes(to, al, dt, a && (j => { const m = MODE[j]; if (S.mode === m) return; bestA = { m: S.mode, d: Math.sign(j - MODE.indexOf(S.mode)), t: 0 }; S.mode = m; keep(); Snd.fx('slide'); }));
  }
  /** One or two lines round y, so that words never get too small to read. */
  function say2(s, x, y, px, max, c, a = 1) { if (size(s, px, max) >= 13) { T(s, x, y, size(s, px, max), c, a); return; } const two = lines(s, px, max), p = Math.max(13, Math.min(...two.map(q => size(q, px, max)))); two.forEach((q, i) => T(q, x, y + (i - (two.length - 1) / 2) * p * 1.3, p, c, a)); }

  // ---------- sliding from one to the next: the page follows the finger, and the neighbours look in from both sides ----------
  /* pg.off: how far the page is from its place, in pages. 0: at rest. While it moves, the ground takes on the colour of the one that comes. */
  const pg = { off: 0, v: 0, on: false, vx: 0, nud: 0, hand: 0 }, slides = v => v === 'pal' || v === 'finds' || v === 'orb', listOf = v => v === 'finds' ? PLKEYS : v === 'orb' ? KEYS : PKEYS, keyOf = v => v === 'finds' ? onPlace() : v === 'orb' ? chosen() : one, bgOf = (v, k) => v === 'finds' ? plbg(k) : v === 'orb' ? tint(k) : pbg(k);
  const nextOf = (v, d) => listOf(v)[listOf(v).indexOf(keyOf(v)) + d] || null, stepW = () => { const P = pane(); return P.wide ? P.A.w * 0.4 : V.W / 2; }, away_ = () => clamp(1 - Math.abs(pg.off) * 2.3, 0, 1); // away_: how much of the words is there
  const slideCol = v => { const k = keyOf(v), a = bgOf(v, k), n = nextOf(v, pg.off < 0 ? 1 : -1), q = Math.min(1, Math.abs(pg.off)); return n && q > 0.004 ? mix(a, bgOf(v, n), q) : a; };
  function slideTo(d) { // to the next one. off jumps by a whole page while the one in the middle changes, so nothing is seen to jump
    const n = nextOf(cur, d); if (!n) { pg.v = -d * 2.4; Snd.fx('back'); buzz('tick'); return; } if (!S.met.slid) { S.met.slid = 1; keep(); } pg.off += d; pg.v = 0; pg.hand = 0; turnC = null; turnT = 9; still(); gotT = 9; gotI = -1; gotF = 0; nudge = -1; pickF = null;
    if (cur === 'finds') { atPlace = n; joyT = -1; } else if (cur === 'orb') { pick = n; if (have(n) && S.fresh === n) seenNew = n; stepK = null; } else { one = n; if (owns(n)) { S.pal = n; keep(); } } Snd.fx('slide'); buzz('ui');
  }
  function sliding(dt) {
    if (!slides(cur)) { pg.off = pg.v = pg.nud = 0; pg.on = false; return; } if (pg.on) return; if (calm) { pg.off = pg.v = 0; return; } const n = Math.ceil(dt / 0.008); for (let i = 0; i < n; i++) { pg.v += (-pg.off * 210 - pg.v * 26) * dt / n; pg.off += pg.v * dt / n; } if (Math.abs(pg.off) < 0.0008 && Math.abs(pg.v) < 0.01) pg.off = pg.v = 0;
    // the first times it moves a little by itself, and a hand shows how, until you have done it once
    pg.hand = 0; if (!S.met.slid && tt > 0.9 && tt < 3.3 && (S.met.nud || 0) <= 3 && !press && gotT > 2 && !(cur === 'finds' && (joyT >= 0 || pickF))) { const q = (tt - 0.9) / 1.2 % 1, w = q < 0.65 ? Math.sin(q / 0.65 * Math.PI / 2) : Math.cos((q - 0.65) / 0.35 * Math.PI / 2); pg.off = -0.2 * w * (nextOf(cur, 1) ? 1 : -1); pg.v = 0; pg.hand = clamp(Math.min(tt - 0.9, 3.3 - tt) * 5, 0, 1); restT = 0; }
  }
  /** Soft arrows on both sides, and a place to tap them. y: the middle, h: how high the place is. */
  function arrows(B, y, c, a = 1) { const U = u(), r = Math.min(27 * U, B.w * 0.08), h = Math.max(64, 76 * U), x0 = B.l, x1 = B.r, sway = calm ? 0 : Math.max(0, Math.sin(V.t * 2.2)) * 3 * U; [-1, 1].forEach(d => { if (!nextOf(cur, d)) return; const id = d < 0 ? 'prev' : 'next', x = d < 0 ? x0 + r : x1 - r; if (inn && cur) { X.save(); X.globalAlpha *= a; held(id, x, y, () => { X.fillStyle = c; X.save(); X.globalAlpha *= 0.94; disc(x, y, r); X.restore(); icon(d < 0 ? 'left' : 'right', x + d * (1 + sway * 0.6), y, r * 0.42, INK); }, 0.14); X.restore(); hit(id, x, y, Math.max(56, 64 * U), h, () => slideTo(d)); } }); }
  const nameW = B => B.w - Math.min(27 * u(), B.w * 0.08) * 4 - 14 * u(); // the room between the two arrows
  /** The hand that shows it, the first times. */
  function slideHand(x, y) { if (pg.hand > 0.01) { X.save(); X.globalAlpha *= pg.hand; finger(x + (pg.off * 2.6 + 0.26) * stepW() * 0.7, y, 1.15 * u(), WHITE, INK, 1); X.restore(); } }
  /** Title and the way back. */
  function header(s, c, keepOff = 0) { const e = at(0), x = M() + backR() * 2 + 14 * u(), max = V.W - x - M() - keepOff; if (s) T(s, x + (inn ? (1 - e.k) * -22 : 0), head(), size(s, 28 * u(), max), c, e.a, 'left'); hit('back', M() + backR(), head(), backR() * 2 + 12, backR() * 2 + 12, () => api.back()); }

  // ---------- characters: all of them on one page, and a page for each like a car in a racing game ----------
  const who = k => PALS[k], me = () => PALS[S.pal] ? S.pal : 'dot', pbg = k => k === 'dot' ? col() : Pal.bg(k), owns = k => k === 'dot' || S.pals.includes(k), upOf = k => S.up[k] || [0, 0, 0], stepsOf = k => upOf(k).reduce((a, b) => a + b, 0), formFor = k => formOf(upOf(k));
  const body = (k, x, y, r, o = {}) => Pal.draw(k, x, y, r / BODY, { t: V.t, eyes: 1, form: formFor(k), up: upOf(k), ...o }); // r: the circle of the character
  /** A small being, painted once in a few looks and then only stamped: it breathes, and its eyes jump to somewhere else now and then. Under a finger (v) it is drawn alive. o.eye: -1, 0 or 1, where it looks. o.shade: one flat colour. o.sleep: its eyes are shut. */
  let painted = 0; // new small pictures in this frame: a page full of them must not stop the movement, so they come a few at a time
  function mini(k, x, y, r, o = {}) {
    const v = o.v || 0, form = o.form === undefined ? formFor(k) : o.form, t = calm ? 0 : V.t + (o.n || 0) * 1.7, R = Math.round(o.size || r); if (R < 1) return; // room for a grown one: wider and much taller than its circle
    /* the body is painted once, only the eyes are alive: so there is one picture of each, and nothing has to be painted while you choose */
    const key = 'mini' + k + form + R + (o.shade || ''); if (!SPR.has(key + '@' + V.P.toFixed(2))) { if (painted >= (form > 1 ? 1 : 2) && o.wait) return false; painted++; }
    const s = sprite(key, R * 3.6, R * 4, () => { body(k, 0, R * 0.6, R, { form, lx: 0, ly: 0.2, t: 1.3, part: 'body', ...(o.shade ? { shade: o.shade, flat: 1 } : {}) }); }), z = r / R, b = o.shade ? 0 : 0.014 * Math.sin(t * 2.4);
    let lx = 0, ly = 0.2; if (o.eye !== undefined) lx = o.eye * 0.7; else { const L = [0, 0, 1, 0, -1, 0, 0, 1, 0], q = t * 0.7, n = Math.floor(q); lx = lerp(L[(n + 8) % 9], L[n % 9], clamp((q - n) * 9, 0, 1)) * 0.7; } if (v > 0.004) { const E = eyesOn(x, y, r, v, lx, ly); lx = E.lx; ly = E.ly; }
    X.save(); X.translate(x, y + r); X.scale((1 - b) * z * (1 + 0.13 * v), (1 + b) * z * (1 - 0.15 * v)); stamp(s, 0, -R * 1.6); if (!o.shade) body(k, 0, -R, R, { form, lx, ly, t: 1.3, part: 'eyes', ...(o.sleep ? { mood: 'blink' } : {}) }); X.restore(); return true;
  }
  /** The finest thing you can have now: a new character first, then a step for the one you play. */
  const best = () => { const L = Game.shop().filter(q => q.of <= S.coins); return L.filter(q => q.t === 'pal').pop() || L[0] || null; };
  /** Opens the page of one character. One you own is the one you play from now on. */
  function meet(k, i = -1) { one = k; still(); if (cur !== 'pals' || onStage() !== k) { gotT = 9; gotI = -1; } nudge = i; if (owns(k) && S.pal !== k) { S.pal = k; keep(); } go('pal'); }
  const still = () => { restT = 0; demo = 0; demoT = 0; peekT = 0; peek = -1; paused = 0; Demo.stop(); }; let paused = 0, markT = 9, markK = 1, sceneT = 0; // back to the large picture
  /** Coins on their way: n of them from one place to another, in a curve. They land one by one. */
  function fly(n, x0, y0, x1, y1, o = {}) { if (calm) return; for (let i = 0; i < n && flying.length < 24; i++) flying.push({ x0, y0, x1, y1, t: -(o.wait || 0) - i * (o.gap || 0.035), d: o.d || 0.3, r: (o.r || 8) * u(), bend: (hash(i * 7 + n) - 0.5) * 90 * u(), i, ping: o.ping }); }
  function flights(dt) { if (!flying.length) return; for (const q of flying) { q.t += dt; const k = q.t / q.d; if (k <= 0) continue; if (k >= 1) { q.done = 1; if (q.ping) { Snd.fx('coin', q.i + 1); purseT = 0; } continue; } const e = k * k * (3 - 2 * k), dx = q.x1 - q.x0, dy = q.y1 - q.y0, l = Math.hypot(dx, dy) || 1, b = Math.sin(k * Math.PI) * q.bend; Uni.chip(lerp(q.x0, q.x1, e) - dy / l * b, lerp(q.y0, q.y1, e) + dx / l * b, q.r * (1 - 0.25 * e), q.i + k * 7); } if (flying.some(q => q.done)) flying = flying.filter(q => !q.done); }
  let purseT = 9; // since the last coin fell into the purse
  const myCoins = () => Math.round(cash);
  /** Your coins at the top right. They give a small jump when one lands, and shake their head when there are not enough. */
  function wallet(c, a) { const n = points(myCoins()), px = z(20), x = V.W - M() - wide(n, px) / 2, b = calm ? 0 : 0.1 * Math.max(0, 1 - purseT / 0.14); X.save(); X.translate(x + shake(), head()); X.scale(1 + b, 1 + b); X.translate(-x, -head()); pursed(V.W - M(), head(), myCoins(), px, c, a); X.restore(); }
  const walletAt = () => ({ x: V.W - M() - wide(points(myCoins()), z(20)) - z(20), y: head() });

  /* All sixteen. One stands large on the stage; its place among the others is an empty hollow. They stand three in a row on a ground that you move with the finger.
     Choose another one: it jumps out of its hollow up to the stage, and the one that stood there jumps home. Both really jump (see hop), and both can be called back at any moment. */
  let sel = null, carry = null, stood = null, slideX = 0; // sel: who is on the stage. carry: a ball that goes from one page to the next, from where it stood
  let air = [], landT = 9, homeT = 9, homeK = null, poke = { t: 9, n: 0, a: 0 }; // air: who is jumping now. landT, homeT: seconds since one landed on the stage, or at home (homeK). poke: you tapped the one on the stage
  const onStage = () => PALS[sel] ? sel : me(), COLN = 3; let CAST = PKEYS; /* who stands on the ground just now: the characters, or the boosts */
  /* Tall: the hero above, its name and button below it. Shorter: the hero on the left, name and button beside it, so that it can stay large. Below, down to the edge of the screen, the ground with everyone. */
  const castL = () => {
    const U = u(), m = M(), P = pane(), W = P.wide, B = P.B, side_ = !W && V.H < V.W * 1.95, o = { m, P, A: P.A, B, side: side_, top: W ? V.top + m * 0.5 : head() + backR() + 6 * U, bh: Math.max(48, 56 * U) };
    o.cw = B.w / COLN; o.r = Math.min(o.cw * 0.37, 56 * U); o.row = o.r * 2.4 + 44 * U; o.pad = 16 * U; o.grid = W ? head() + backR() + 2 * U : V.H * (side_ ? 0.43 : 0.53); o.h = V.H - o.grid; o.max = Math.max(0, o.pad + o.row * Math.ceil(CAST.length / COLN) + V.bottom + 14 * U - o.h);
    if (side_) { o.bot = o.grid - 8 * U; o.R = Math.min(B.w * 0.2, (o.bot - o.top) * 0.33); o.hx = B.l + B.w * 0.225; o.nx = B.l + B.w * 0.735; o.nw = B.w * 0.51; const c = (o.top + o.bot) / 2; o.cy = lerp(o.top, o.bot, 0.56); o.name = c - 24 * U; o.btn = o.name + 36 * U + o.bh / 2; }
    else { o.hx = o.nx = P.A.x; o.nw = P.A.w; o.btn = W ? floor() - o.bh / 2 : o.grid - 12 * U - o.bh / 2; o.name = o.btn - o.bh / 2 - 34 * U; o.bot = o.name - 30 * U; o.R = Math.min(P.A.w * 0.27, 190 * U, (o.bot - o.top) * 0.37); o.cy = lerp(o.top, o.bot, W ? 0.55 : 0.51); } o.foot = o.cy + o.R * 1.08; return o;
  };
  const SLIM = [1, 0.95, 0.89, 0.82], cellR = (L, k) => CAST === KEYS ? L.r * 0.84 : L.r * (owns(k) ? SLIM[formFor(k)] : 0.94), heroR = (L, k) => { if (CAST === KEYS) return L.R * 0.98; const f = owns(k) ? formFor(k) : 0; return L.R * [1, 0.95, 0.88, 0.8][f] * (f < 2 && !L.side && k !== 'fire' && k !== 'water' ? 1.14 : 1); }; // grown ones are taller, so that they fit, and the low ones may be larger
  /** Where the i-th one stands: x, the middle of its circle y, its foot. The last one, alone in its row, stands in the middle. */
  const place = (L, i) => { const row = Math.floor(i / COLN), n = Math.min(COLN, CAST.length - row * COLN), y = L.grid + L.pad + L.row * row + L.r * 1.38 - sc.y; return { x: L.B.x + (i % COLN - (n - 1) / 2) * L.cw, y, foot: y + L.r }; };
  // the ground under your finger: it follows one to one, runs on, and gives softly at both ends
  const sc = { y: 0, v: 0, to: null, on: false, fresh: 1 };
  const aim = (L, k) => clamp(L.pad + L.row * (Math.floor(CAST.indexOf(k) / COLN) + 0.5) - L.h * 0.44, 0, L.max);
  function rolling(dt, L) {
    if (sc.fresh) { sc.fresh = 0; sc.v = 0; sc.to = null; sc.on = false; sc.y = aim(L, CAST === KEYS ? chosen() : onStage()); } if (sc.on) return; if (calm) sc.y = clamp(sc.y, 0, L.max);
    if (sc.to !== null) { sc.y = lerp(sc.y, clamp(sc.to, 0, L.max), 1 - Math.exp(-dt * 10)); if (Math.abs(sc.y - sc.to) < 0.5) sc.to = null; return; }
    const n = Math.ceil(dt / 0.008), h = dt / n; for (let i = 0; i < n; i++) { const o = sc.y < 0 ? sc.y : sc.y > L.max ? sc.y - L.max : 0; if (o) sc.v += (-o * 190 - sc.v * 25) * h; else sc.v *= Math.exp(-h * 2.4); sc.y += sc.v * h; } if (Math.abs(sc.v) < 5 && sc.y > -0.5 && sc.y < L.max + 0.5) { sc.v = 0; sc.y = clamp(sc.y, 0, L.max); }
  }
  /** Who calls you: the best one your coins can pay. */
  const calls = () => PKEYS.filter(k => !owns(k) && who(k).cost <= S.coins).pop() || null;
  const PRE = 0.05, HOP = 0.38; // seconds: it crouches, it is in the air
  /** One jump at the time f.t: up to the highest point and down again as things really fall. k: how fast it goes up or down (-1..1), p: how much of the way. */
  function hop(f, L) {
    const q = place(L, CAST.indexOf(f.k)), r1 = f.up ? heroR(L, f.k) : cellR(L, f.k), x1 = f.up ? L.hx : q.x, y1 = (f.up ? L.foot : q.foot) - r1, p = clamp((f.t - f.pre) / HOP, 0, 1), top = Math.min(f.y, y1) - L.R * (f.up ? 0.42 : 0.3), a = Math.sqrt(f.y - top), b = Math.sqrt(y1 - top), h = a / (a + b), d = p < h ? (p - h) / h : (p - h) / (1 - h);
    return { x: lerp(f.x, x1, p) + (f.bow || 0) * Math.sin(p * Math.PI), y: top + ((p < h ? f.y : y1) - top) * d * d, r: lerp(f.r, r1, p * p * (3 - 2 * p)), k: f.t < f.pre ? 0 : d, p, dx: x1 - f.x };
  }
  function show(k) {
    const B = CAST === KEYS, a = B ? chosen() : onStage(), L = castL(); if (k === a) { poked(); return; } const now = (q, x, foot, r) => { const f = air.find(o => o.k === q); if (f) { const h = hop(f, L); return { x: h.x, y: h.y, r: h.r, pre: 0 }; } return { x, y: foot - r, r, pre: PRE }; }, i = CAST.indexOf(k), p = place(L, i);
    const go1 = { k, up: 1, t: 0, ...now(k, p.x, p.foot, cellR(L, k)) }, go2 = { k: a, up: 0, t: 0, ...now(a, L.hx, L.foot, heroR(L, a)), pre: 0, bow: (p.x > L.hx + 9 ? -1 : 1) * L.R * 0.45 }; /* it makes room */ air = calm ? [] : [...air.filter(o => o.k !== k && o.k !== a), go2, go1];
    turnC = B ? tint(a) : pbg(a); turnT = 0; turnD = 0; turnO = { x: p.x, y: p.y }; if (B) { pick = k; if (have(k) && S.fresh === k) seenNew = k; } else sel = k; gotT = 9; gotI = -1; gotF = 0; landT = 9; poke.t = 9; if (!B && owns(k)) { S.pal = k; keep(); } Snd.fx('slide'); buzz('leap');
    const y0 = L.pad + L.row * Math.floor(i / COLN) - 6 * u(), y1 = y0 + L.row + 84 * u() - L.h; if (sc.y > y0 || sc.y < y1) { sc.to = clamp(sc.y > y0 ? y0 : y1, 0, L.max); sc.v = 0; } // a hollow that is half outside comes in
  }
  /** You touch the one on the stage: it feels it, each in its own way, and jumps for joy. */
  function poked() { const L = castL(); poke = { t: 0, n: poke.t < 1.2 ? poke.n + 1 : 1, a: Math.atan2(L.cy - last.y, L.hx - last.x) }; Snd.fx('giftHop', 1 + (poke.n - 1) % 6); buzz('bounce'); }
  /** The time since something was bought, on both pages of the characters. The new form springs out at GR.H. */
  function since(dt) { const t0 = gotT; turnT += dt; gotT += dt; const h = calm ? 0 : GR.H; if (gotF && t0 < h && gotT >= h) { Snd.fx('grow', gotI < 0 ? 1 : formFor(one)); buzz('grow'); } }
  /** Pays for a character. The coins fly into it. */
  function get(k, x, y) { const w = walletAt(); if (!Game.buy({ t: 'pal', k, of: who(k).cost })) { nope(); return false; } one = k; fly(12, w.x, w.y, x, y, { r: 9, gap: 0.02 }); gotT = 0; gotI = -1; gotF = 1; still(); Snd.fx('buy'); buzz('buy'); return true; }
  function pals(dt) {
    CAST = PKEYS;
    const L = castL(), U = u(), k = onStage(), mine = owns(k), P = who(k), bg = pbg(k), c = say3(bg), e = at(0.6), t = calm ? 0 : V.t, cx = L.hx, i0 = PKEYS.indexOf(k), light = near(bg, GOLD), grow = gotF && gotT < GR.end && !calm ? gotT : 9, call = calls();
    if (inn) { since(dt); rolling(dt, L); landT += dt; homeT += dt; poke.t += dt; for (const f of air) { f.t += dt; if (f.t >= f.pre + HOP) { f.done = 1; if (f.up) { landT = 0; Snd.fx('land', { pal: f.k }); buzz('land'); } else { homeT = 0; homeK = f.k; } } } if (air.some(f => f.done)) air = air.filter(f => !f.done); }
    // everyone in their place. Yours: awake, with a name. To get: asleep, with a price; awake and hopping when you can pay it. The one on the stage left its hollow
    X.save(); X.beginPath(); X.rect(L.P.wide ? L.B.l - L.m : -V.W, L.grid, V.W * 3, L.h); X.clip();
    PKEYS.forEach((p, i) => {
      const q = place(L, i), row = Math.floor(i / COLN), y0 = q.y - L.r * 1.38, seen_ = y0 < V.H && y0 + L.row > L.grid; if (!seen_) return; const h0 = Math.max(L.grid, y0), h1 = Math.min(V.H, y0 + L.row); if (h1 - h0 > 30 * U) hit('c' + p, q.x, (h0 + h1) / 2, L.cw, h1 - h0, () => show(p));
      const e = at(1 + (i % COLN + Math.floor((y0 - L.grid) / L.row)) * 0.5), own = owns(p), can = !own && who(p).cost <= S.coins, gone_ = p === k || air.some(f => f.k === p), v = clamp(pr['c' + p] ? pr['c' + p].v : 0, -0.3, 1), r1 = cellR(L, p), r = r1 * (0.7 + 0.3 * e.k), ly = q.foot + 19 * U, px = clamp(L.cw * 0.132, 14, 19 * U); X.save(); X.globalAlpha *= e.a;
      if (gone_) hollow(p, q.x, q.foot, r1, bg); else {
        const soft = homeK === p && homeT < 0.6 && !calm ? Math.exp(-homeT * 9) * Math.cos(homeT * 25) * 0.9 : 0, j = PKEYS.indexOf(homeK), feel = homeT < 0.3 && homeK !== p && Math.abs(j % COLN - i % COLN) + Math.abs(Math.floor(j / COLN) - row) === 1 && !calm ? Math.sin(homeT / 0.3 * Math.PI) * 5 * U : 0; // the ones beside feel it
        const w = (t * 0.55 + i * 0.13) % 1, jump = feel || (p === call && w < 0.3 ? Math.abs(Math.sin(w / 0.3 * TAU)) * (w < 0.15 ? 11 : 6) * U : 0), look_ = turnT < 0.9 && Math.abs(q.x - cx) > 20 ? Math.sign(cx - q.x) : undefined; // they turn to the one that goes up
        ground_(q.x, q.foot + 1 * U, r * (1 - jump / (50 * U)), bg, 1); if (mini(p, q.x, q.foot - r - jump, r, { wait: 1, v: v + soft, n: i * 0.7, eye: look_, size: r1, sleep: !own && !can }) === false) { X.restore(); return; } } // it comes in one of the next frames
      if (own) { const s = who(p).name; T(s, q.x, ly, size(s, px, L.cw - 8), c); }
      else { const n = points(who(p).cost), w = wide(n, px) + px * 1.35; if (can) fillPill(q.x, ly, w + 18 * U, 26 * U, light ? WHITE : GOLD); if (can && !light) { X.fillStyle = WHITE; disc(q.x - w / 2 + px * 0.5, ly, px * 0.62); } Uni.chip(q.x - w / 2 + px * 0.5, ly, px * 0.52, 0.25); T(n, q.x - w / 2 + px * 1.3, ly, px, can ? INK : c, 1, 'left'); } X.restore();
    });
    X.restore(); edges(L, bg); const f0 = air.find(f => f.k === k && f.up), a1 = X.globalAlpha; for (const f of air) if (f !== f0) jumper(f, L, bg); // the one that goes home falls behind the words
    // its name, and the one button: open its page, get it, or how much is missing
    { const can = !mine && P.cost <= S.coins, step = mine && stepsOf(k) < 15 && UPS.some((q, i) => UPCOST[upOf(k)[i]] <= S.coins), o = { ground: bg, px: z(22) };
      if (mine) Object.assign(o, { word: stepsOf(k) >= 15 ? 'Open' : 'Grow', fill: step && !light ? GOLD : WHITE, ink: INK, go: 1 }); else if (can) Object.assign(o, { word: L.side ? 'Get' : 'Get ' + P.name, price: P.cost, fill: light ? WHITE : GOLD, ink: INK, px: z(20) }); else Object.assign(o, { word: points(P.cost - S.coins) + ' more', coin: 1, fill: tone(bg, 0.22), part: S.coins / P.cost, part_: tone(bg, 0.42), ink: say3(tone(bg, 0.3)), px: z(20) });
      const w = Math.min(L.nw, (mine ? 210 : 290) * U); X.save(); X.translate(mine || can ? 0 : shake(), 0); pill('more', L.nx, L.btn, w, L.bh, o, () => { if (mine) { tap(); meet(k); } else get(k, cx, L.cy); }, 1.3); X.restore();
      const e1 = at(1), a = calm ? 1 : clamp((turnT - 0.16) / 0.2, 0, 1), dy = (1 - spring(a)) * 16 * U; T(P.name, L.nx, L.name + e1.y + dy, size(P.name, 54 * U, L.nw), c, e1.a * clamp(a * 2, 0, 1)); }
    header('', c); wallet(c, e.a);
    // the ones that jump, and the one that stands there
    if (f0) { const h = jumper(f0, L, bg); if (inn) stood = { x: h.x, y: h.y, r: h.r }; }
    else { const v = clamp(pr.big ? pr.big.v : 0, -0.3, 1), dip = landT < 0.7 && !calm ? Math.exp(-landT * 7.5) * Math.cos(landT * 23) : 0, pt = calm ? 9 : poke.t, big = poke.n % 4 === 0 ? 1.7 : 1, pj = pt < 0.4 ? Math.sin(clamp(pt / 0.4, 0, 1) * Math.PI) * 0.24 * big : 0, pd = pt < 0.4 ? -pj * 0.6 : pt < 1 ? Math.exp(-(pt - 0.4) * 9) * Math.cos((pt - 0.4) * 25) * 0.6 : 0; let r = heroR(L, k) * (inn ? 0.75 + 0.25 * e.k : e.k), x = cx, y = L.foot - r + e.y, al = e.a;
      if (inn && carry) { const j = carried(x, y, r); x = j.x; y = j.y; r = j.r; al = 1; } X.globalAlpha = a1 * al; ground_(x, L.foot + 2 * U, r * (1 - pj * 0.5), bg, clamp(1.3 - Math.abs(y + r - L.foot) / L.R, 0, 1)); if (landT < 0.4 && !calm) dust(cx, L.foot, L.R, landT / 0.4, bg);
      const o = eyesOn(x, y, r, v, Math.sin(t * 0.8), Math.cos(t * 0.63) * 0.6), mood = gotF && gotT < 2 || pt < 0.9 && poke.n % 4 === 0 ? 'win' : pt < 0.9 && pt > 0.12 ? 'happy' : ''; if (cur !== 'pal') { squash(x, y + r - pj * r, v + dip + pd, () => large(k, x, y - pj * r, r, L.R, { ...o, mood, ...actNow(mine), ...(pt < Pal.POKE && poke.n % 4 ? { poke: { t: pt / Pal.POKE } } : {}) })); } X.globalAlpha = a1; if (inn) stood = { x, y, r }; }
    hit('big', cx, (L.top + L.bot) / 2, L.side ? L.B.w * 0.46 : L.A.w * 0.62, L.bot - L.top, poked);
  }
  /** The large picture. While it is still being painted (a few frames) the small one from its place stands in for it. */
  const large = (k, x, y, r, R, o) => { if (CAST === KEYS) boost(k, x, y, r, ...(have(k) ? [] : [tone(tint(chosen()), 0.42), tone(tint(chosen()), 0.2)])); else if (body(k, x, y, r, { ...o, max: R }) === false) mini(k, x, y, r, { eye: 0, size: Math.round(cellR(castL(), k)) }); };
  /** One that is in the air: long and thin when it is fast, and it leans to where it goes. */
  function jumper(f, L, bg) {
    const h = hop(f, L), crouch = f.t < f.pre ? Math.sin(f.t / f.pre * Math.PI / 2) * 0.9 : 0, thin = f.t < f.pre ? crouch : -0.95 * Math.abs(h.k) * clamp(h.p * 8, 0, 1), foot = f.up ? L.foot : place(L, CAST.indexOf(f.k)).foot, a = X.globalAlpha;
    if (h.p > 0.5) ground_(lerp(h.x, f.up ? L.hx : h.x, 0.5), foot + 2 * u(), h.r * (0.4 + 0.6 * h.p), bg, (h.p - 0.5) * 2); if (!f.up) { const lost = Math.max(L.grid - foot + L.r, foot - L.r - V.H); if (lost > 0 && h.p > 0.55) X.globalAlpha = a * (1 - (h.p - 0.55) / 0.45); } // its home is out of sight
    X.save(); X.translate(h.x, h.y + h.r); X.rotate(clamp(h.dx / V.W, -1, 1) * 0.55 * Math.sin(h.p * Math.PI)); X.translate(-h.x, -h.y - h.r); squash(h.x, h.y + h.r, thin, () => large(f.k, h.x, h.y, h.r, L.R, { ly: f.up ? -0.5 : 0.6, lx: clamp(h.dx / 120, -1, 1), ...(f.up ? {} : { mood: 'wide' }) })); X.restore(); X.globalAlpha = a; return h;
  }
  /** The place of the one that is on the stage: a pale picture of it on its own shadow, and a tick. So it never looks as if something were missing. */
  function hollow(k, x, foot, r, bg) { ground_(x, foot + u(), r, bg, 1); X.save(); X.globalAlpha *= 0.45; mini(k, x, foot - r, r, { eye: 0, size: r }); X.restore(); tick(x + r * 0.78, foot - r * 0.12, 12.5 * u()); }
  /** Chosen: a white round with a tick in it. */
  function tick(x, y, r) { X.fillStyle = WHITE; disc(x, y, r); X.strokeStyle = INK; X.lineWidth = r * 0.27; X.lineCap = X.lineJoin = 'round'; X.beginPath(); X.moveTo(x - r * 0.42, y + r * 0.03); X.lineTo(x - r * 0.1, y + r * 0.35); X.lineTo(x + r * 0.45, y - r * 0.32); X.stroke(); }
  const tone2 = (c, k) => once('t2' + k + c, () => mix(c, WHITE, k));
  /** Small clouds from under the foot. q: 0..1. */
  function dust(x, y, R, q, bg) { X.fillStyle = tone2(bg, 0.34); const e = ease(q); for (let i = 0; i < 6; i++) { const d = i % 2 ? 1 : -1, n = hash(i + 2); disc(x + d * R * (0.7 + e * (0.35 + 0.5 * n)), y - R * 0.16 * e * (i >> 1), R * (0.05 + 0.05 * n) * (1 - q)); } }
  /** Above and below the ground fades away, as long as there is more. One painted strip, stretched. While a new colour runs over the page, it runs over the strips too. */
  function edges(L, bg) {
    const U = u(), l = L.P.wide ? L.B.l - L.m : -60, w = L.P.wide ? V.W - l + 60 : V.W + 120, h1 = 34 * U, h2 = 96 * U + V.bottom, a0 = X.globalAlpha, a1 = clamp(sc.y / (26 * U), 0, 1), a2 = clamp((L.max - sc.y) / (40 * U), 0, 1), a = X.globalAlpha * (inn ? clamp((tt - GLIDE + 0.08) / 0.12, 0, 1) : 1 - clamp(tt / LEAVE, 0, 1)); if (a <= 0) return;
    const strip = c => { const s = sprite('edge' + c, 8, 64, () => { const [r, g, b] = rgb(c), q = X.createLinearGradient(0, -32, 0, 32); for (let i = 0; i <= 8; i++) { const v = i / 8; q.addColorStop(v, `rgba(${r},${g},${b},${v * v * (3 - 2 * v)})`); } X.fillStyle = q; X.fillRect(-5, -33, 10, 66); }), H = s.c.height; if (a2 > 0) { X.globalAlpha = a * a2; X.drawImage(s.c, 2, 0, 4, H, l, V.H - h2, w, h2 + 1); } if (a1 > 0) { X.save(); X.globalAlpha = a * a1; X.translate(0, L.grid + h1); X.scale(1, -1); X.drawImage(s.c, 2, 0, 4, H, l, 0, w, h1 + 1); X.restore(); } };
    if (turnT < GLIDE && turnC && !calm) { const d = reach(turnO.x, turnO.y) * ease(turnT / GLIDE); for (const c of [turnC, bg]) { X.save(); X.beginPath(); if (c !== bg) X.rect(-V.W, 0, V.W * 3, V.H); X.moveTo(turnO.x + d, turnO.y); X.arc(turnO.x, turnO.y, d, 0, TAU); X.clip('evenodd'); strip(c); X.restore(); } } else strip(bg); X.globalAlpha = a0;
  }
  /** While you rest at home the page of the characters is painted, one picture at a time. False when all is there. */
  api.warm = i => { painted = 0; const L = castL(), n = PKEYS.length; if (i < n) { const k = PKEYS[i]; mini(k, -900, -900, cellR(L, k), { eye: 0 }); return true; } i -= n; if (i < n * 4) { const k = PKEYS[(Math.max(0, PKEYS.indexOf(onStage())) + (i >> 2)) % n]; mini(k, -900, -900, palL().ph * FORMR[i & 3], { form: i & 3, eye: 0 }); return true; } const more = [() => boost(chosen(), -900, -900, 120), ...PLKEYS.map(q => () => world(q, -9000, -9000, 60, { t: 0, R: bookL().r * BIG[q] })), ...KEYS.filter(have).map(q => () => boost(q, -900, -900, boostL().sr))], j = i - n * 4; if (j >= more.length) return false; more[j](); return true; };
  const SMALL = 0.58; // how large a neighbour is
  /** The two neighbours of the one on the stage. They stand on the same ground, smaller, half outside the page. */
  function sides(cx, cy, R, bg, a, sh = 1) { if (a <= 0.01) return; const i = PKEYS.indexOf(one), S_ = stepW(); for (const d of [-1, 1]) { const k = PKEYS[i + d], q = d + pg.off; if (!k || Math.abs(q) > 1.5) continue; const r = R * lerp(1, SMALL, Math.min(1, Math.abs(q))), x = cx + q * S_, y = cy + R - r; X.save(); X.globalAlpha *= a * sh * lerp(1, 0.9, Math.min(1, Math.abs(q))); ground_(x, cy + R * 1.17, r, bg); ball(k, x, y, r, R); X.restore(); } }
  /** A ball on its way: one large picture, only scaled, so that nothing has to be painted in between. */
  const ball = (k, x, y, r, R) => { R = Math.round(R); X.save(); X.translate(x, y); X.scale(r / R, r / R); body(k, 0, 0, R, { ly: 0.2 }); X.restore(); };
  /** Where the ball is that came with you from the page before. */
  function carried(x, y, r) { const q = clamp(tt / GLIDE, 0, 1), k = q * q * (3 - 2 * q); if (q >= 1) { const c = carry; carry = null; void c; return { x, y, r }; } return { x: lerp(carry.x, x, k) - slideX, y: lerp(carry.y, y, k), r: lerp(carry.r, r, k) }; }
  /** The soft shade a thing throws on the ground. */
  const ground_ = (x, y, r, bg, a = 1) => { X.save(); X.globalAlpha *= a; X.fillStyle = tone(bg, 0.16); X.beginPath(); X.ellipse(x, y, r * 0.95, r * 0.13, 0, 0, TAU); X.fill(); X.restore(); };
  /** Under your finger something soft gives way and gets wide; its foot stays where it is. */
  const squash = (x, foot, v, f) => { if (Math.abs(v) < 0.004) { f(); return; } X.save(); X.translate(x, foot); X.scale(1 + 0.13 * v, 1 - 0.15 * v); X.translate(-x, -foot); f(); X.restore(); };
  /** Where it looks: at the finger while it is touched, else where it likes. */
  const eyesOn = (x, y, r, v, lx, ly) => { const k = clamp(v * 1.6, 0, 1); return { lx: lerp(lx, clamp((last.x - x) / (r * 1.1), -1, 1), k), ly: lerp(ly, clamp((last.y - y) / (r * 1.1), -1, 1), k) }; };

  /* The page of one being. From the floor up: the button, three bars, the path on which it grows up, one line, its name, and on top the stage. */
  const palL = () => { const U = u(), m = M(), P = pane(), W = P.wide, bh = Math.max(48, (W ? 54 : 64) * U), o = { m, P, A: P.A, B: P.B, N: W ? P.A : P.B, bh, top: W ? V.top + m * 0.5 : head() + backR() + 4 * U }; o.btn = floor() - bh / 2; o.row = clamp(V.H * 0.064, W ? 48 : 42, 66 * U); o.bars = o.btn - bh / 2 - 12 * U - o.row * 3; o.ph = clamp(V.H * 0.108, W ? 46 : 58, 112 * U); o.line = o.bars - (W ? 14 : 20) * U; o.say = W ? floor() - 14 * U : o.line - o.ph - 20 * U; o.name = o.say - 46 * U; o.bot = o.name - 32 * U; o.cy = lerp(o.top, o.bot, W ? 0.56 : 0.5); o.r = Math.min(P.A.w * (W ? 0.2 : 0.3), 210 * U, (o.bot - o.top) * 0.35); return o; };
  const DEMO = 1.7, BETTER = ['It reaches further', 'It works longer', 'It is ready sooner']; // DEMO: seconds of rest before something shows what it does
  /* Growing up, the one big moment: everything gathers into it (to G), it holds its breath as pure light (to H), and springs out as something new. */
  const GR = { H: 0.34, end: 1.5 }; /* H: when the new form is there (SWAP in pals.js) */
  /** What it does just now on both pages of the characters: it grows, it is yours, or it is still too dear. */
  const actNow = mine => calm ? {} : gotF && gotI >= 0 && gotT < 0.8 ? { now: { k: 'grow', t: gotT / 0.8 } } : gotF && gotI < 0 && gotT < 1.1 ? { now: { k: 'got', t: gotT / 1.1 } } : !mine && nopeT < 0.6 ? { now: { k: 'dear', t: nopeT / 0.6 } } : {};
  function palPage(dt) {
    const L = palL(), U = u(), W = V.W, cx = L.A.x, go1 = away_(), far = Math.min(1, Math.abs(pg.off)), k = one, P = who(k), mine = owns(k), can = !mine && P.cost <= S.coins, bg = pbg(k), c = say3(bg), e = at(0.6), n = stepsOf(k), now = formFor(k), grow = gotF && gotT < GR.end && !calm ? gotT : 9, form = peekT > 0 ? peek : grow < GR.H && gotI >= 0 ? now - 1 : now;
    if (inn) { since(dt); restT += dt; peekT = Math.max(0, peekT - dt); if (gotT < GR.end || peekT > 0) restT = Math.min(restT, 0.3); }
    const sz = clamp((L.bot - L.top) / 370, 0.6, 1), ZZ = Demo.ZOOM * sz, slide = pg.off * stepW(), a0 = e.a, jump = gotT < 0.7 && !gotF && !calm ? Math.sin(clamp((gotT - 0.16) / 0.42, 0, 1) * Math.PI) : 0;
    // what it does: it shrinks to the size it has in a run, and the run begins
    if (far > 0.01 || pg.on) { if (demo) still(); restT = Math.min(restT, 0.3); } const small = running(dt), stage = { x: cx, y: (L.top + L.bot) / 2, w: Math.min(L.A.w, L.B.w * 1.15), h: L.bot - L.top, r: CUR() }; let D = null; if (demo && inn) { D = scene('pal', k, L.top, L.bot, null, bg, demoT > 0.26 ? dt : 0, small > 0.97 ? 1 : 0, 1, sz, stage, small); demoLen = D.end + 0.26; }
    sides(cx, L.cy, L.r, bg, a0 * (1 - small) * (peekT > 0 && form > now ? 1 - clamp(Math.min(peekT, 3 - peekT) * 6, 0, 1) : 1), cur === 'pals' ? 0 : 1);
    if (small <= 0.97) { let x = cx + slide, r = L.r * [1, 0.97, 0.92, 0.86][form] * (inn ? 0.75 + 0.25 * e.k : e.k) * lerp(1, SMALL, far), y = L.cy + L.r * (1 - lerp(1, SMALL, far)) + e.y + (calm ? 0 : Math.sin(V.t * 1.9) * 4 * U) - jump * 16 * U; const v = clamp(pr.try ? pr.try.v : 0, -0.3, 1); let a1 = a0; if (inn && carry) { const j = carried(x, y, r); x = j.x; y = j.y; r = j.r; a1 = 1; } else if (cur === 'pals') a1 = 0; if (D && small > 0) { x = lerp(x, cx + (D.g.p.x - W / 2) * ZZ, small); y = lerp(y, stage.y + (D.g.p.y - stage.y) * ZZ, small); r = lerp(r, 10.5 * ZZ, small); }
      if (inn && !small) stood = { x, y, r }; X.save(); X.globalAlpha *= a1; if (small < 0.5) ground_(x, L.cy + L.r * 1.18 + e.y, r * (1 - jump * 0.2), bg, (1 - small * 2) * clamp(1.3 - Math.abs(y - L.cy) / L.r, 0, 1));
      const o = { form, ...eyesOn(x, y, r, v, Math.sin(V.t * 0.9) * 0.8, Math.cos(V.t * 0.7) * 0.4), mood: gotT < 1.4 && grow > GR.H && gotI !== -1 || gotF && gotT > GR.H && gotT < 1.6 ? 'win' : '' };
      squash(x, y + r, v - jump * 0.35, () => body(k, x, y, r, { ...o, ...actNow(mine), max: L.r })); X.restore(); }
    hit('try', cx, (L.top + L.bot) / 2, L.A.w * 0.7, L.bot - L.top, () => { if (gotT < GR.H) return; playPause(); }); if (far < 0.02 && grow > GR.end - 0.01) marks(stage, dt, a0 * (1 - clamp(peekT * 4, 0, 1)));
    // the name and one line
    const e1 = at(1), a1 = go1, px = size(P.name, 54 * U, nameW(L.N)), fresh = gotT < 2.2 && (gotI >= 0 || gotF) && !(gotF && gotT < GR.H), s = peekT > 0 ? peek > now ? peek * 5 - n + (peek * 5 - n === 1 ? ' more step to this' : ' more steps to this') : peek === now ? 'This is it now' : 'How it was' : fresh ? gotF ? gotI < 0 ? 'It is yours' : n >= 15 ? 'The Max form' : 'It has grown up a little' : BETTER[gotI] : 'Double tap: ' + P.say[0].toLowerCase() + P.say.slice(1);
    X.save(); X.globalAlpha *= a1; T(P.name, cx + slide * 0.8, L.name + e1.y, px, c, e1.a); say2(s, cx + slide * 0.6, L.say + e1.y, z(17), L.A.w, c, e1.a); X.restore();
    X.save(); X.globalAlpha *= go1; path(k, L, bg, n, now, dt); UPS.forEach((b, i) => bar(k, b, i, L, bg, mine, dt)); X.restore();
    const o = { ground: bg, px: z(24) }, left = P.cost - S.coins, light = near(bg, GOLD); if (mine) Object.assign(o, { word: 'Play', fill: WHITE, ink: INK }); else if (can) Object.assign(o, { word: 'Get ' + P.name, price: P.cost, fill: light ? WHITE : GOLD, ink: INK, px: z(22) }); else Object.assign(o, { word: points(left) + ' more', coin: 1, fill: tone(bg, 0.26), part: S.coins / P.cost, part_: tone(bg, 0.5), ink: say3(tone(bg, 0.32)), px: z(20) });
    X.save(); X.translate(mine || can ? 0 : shake(), 0); pill('get', L.B.x, L.btn, L.B.w, L.bh, o, () => { if (mine) { buzz('soft'); Game.start(L.B.x, L.btn, { skip: 1 }); if (cur !== 'play') go('play'); } else get(k, cx, L.cy); }, 1.8); X.restore();
    arrows(L.N, L.name, WHITE, e.a); slideHand(cx, L.cy + L.r * 1.05); header('', c); wallet(c, e.a);
  }
  /** Shared by the stage of a being and of a boost: rests, then shrinks into the scene, plays it, and comes back. Gives 0..1, how small the large picture is. */
  function running(dt, wait = DEMO) {
    if (inn && !calm) { if (!demo && restT > wait && restT < 50) { demo = 1; demoT = 0; Demo.stop(); } if (demo && !paused) { demoT += dt; if (demoT > demoLen && demoT > 1) { demo = 0; restT = -1.5; Demo.stop(); } } }
    return demo ? ease(clamp(demoT / 0.28, 0, 1)) * (1 - ease(clamp((demoT - demoLen + 0.28) / 0.28, 0, 1))) : 0;
  }
  /** A touch on a preview: it holds still, one more and it runs on. The large sign shows for a moment what happened, the small one in the corner always shows what a touch does. */
  function playPause() { tap(); if (!demo) { restT = DEMO + 0.01; peekT = 0; paused = 0; markK = 1; } else { paused = paused ? 0 : 1; markK = paused ? 0 : 1; } markT = 0; }
  /** play 1: a triangle, 0: two bars. s: half its height. */
  function sign_(play, x, y, s, c) { X.fillStyle = X.strokeStyle = c; X.lineJoin = 'round'; if (play) { X.lineWidth = s * 0.34; X.beginPath(); X.moveTo(x - s * 0.5, y - s * 0.76); X.lineTo(x + s * 0.82, y); X.lineTo(x - s * 0.5, y + s * 0.76); X.closePath(); X.fill(); X.stroke(); } else { const w = s * 0.5; X.beginPath(); X.roundRect(x - s * 0.72, y - s * 0.92, w, s * 1.84, w * 0.42); X.roundRect(x + s * 0.22, y - s * 0.92, w, s * 1.84, w * 0.42); X.fill(); } }
  function marks(w, dt, a) {
    const U = u(), run = demo && !paused, x = w.x + w.w / 2 - 25 * U, y = w.y - w.h / 2 + 25 * U, r = 14.5 * U, a0 = X.globalAlpha, v = clamp(pr.pp ? pr.pp.v : 0, -0.3, 1); if (inn) markT += dt; if (a <= 0.01) return; X.globalAlpha = a0 * a * 0.34; X.fillStyle = INK; disc(x, y, r * (1 - 0.12 * v)); X.globalAlpha = a0 * a; sign_(run ? 0 : 1, x + (run ? 0 : 0.6 * U), y, 6 * U, WHITE);
    if (markT < 0.7) { const q = Math.min(1, markT / 0.08) * (1 - clamp((markT - 0.3) / 0.4, 0, 1)), z = 0.8 + 0.2 * spring(clamp(markT / 0.3, 0, 1)) + 0.18 * clamp((markT - 0.3) / 0.4, 0, 1); X.globalAlpha = a0 * a * q * 0.46; X.fillStyle = INK; disc(w.x, w.y, 37 * U * z); X.globalAlpha = a0 * a * q; sign_(markK, w.x + (markK ? 2 * U : 0), w.y, 15 * U * z, WHITE); }
    X.globalAlpha = a0; hit('pp', x, y, 54 * U, 54 * U, playPause);
  }
  /** The path on which it grows up: four forms on one line, each a little taller. In colour what it was and is, in shade what waits. */
  function path(k, L, bg, n, now, dt) {
    const U = u(), e = at(1.3), x0 = L.B.l + 26 * U, x1 = L.B.r - L.ph * 0.48, y = L.line + e.y, lw = 6 * U, gold = near(bg, GOLD) ? WHITE : GOLD, X_ = i => lerp(x0, x1, i / 3), grow = gotF && gotI >= 0 && gotT < GR.end && !calm, to = grow && gotT < 0.2 ? n - 1 : n;
    lineN.k === k ? lineN.v = lerp(lineN.v, to, calm ? 1 : 1 - Math.exp(-dt * 14)) : Object.assign(lineN, { k, v: n }); X.save(); X.globalAlpha *= e.a; fillPill((x0 + x1) / 2, y, x1 - x0 + lw, lw, tone(bg, 0.3)); const f = lineN.v / 15; if (f > 0.004) { const w = (x1 - x0) * f + lw; fillPill(x0 - lw / 2 + w / 2, y, w, lw, gold); }
    for (let i = 0; i < 4; i++) {
      const has = i <= now && !(grow && i === now && gotT < GR.H), r = L.ph * FORMR[i], x = X_(i), pop = grow && i === now && gotT > GR.H ? 1 + 0.4 * Math.exp(-(gotT - GR.H) * 6) * Math.cos((gotT - GR.H) * 16) : 1, v = clamp(pr['f' + i] ? pr['f' + i].v : 0, -0.3, 1), cy = y - 8 * U - r * 1.14;
      if (i === now && !grow || grow && i === now && has) { X.fillStyle = gold; disc(x, y, 7.5 * U); X.fillStyle = bg; disc(x, y, 3.2 * U); } else { X.fillStyle = has ? gold : mix(bg, tone(bg, 0.3), 1); disc(x, y, 5 * U); }
      X.save(); X.translate(x, y); X.scale(pop, pop); X.translate(-x, -y); const seen_ = peekT > 0 && peek === i; if (seen_) { X.fillStyle = once('lit' + bg, () => mix(bg, WHITE, 0.3)); disc(x, cy, Math.min(r * 1.75, (x1 - x0) / 6)); } if (!has && !seen_) X.globalAlpha *= 0.62; mini(k, x, cy, r, { form: i, n: i, v, wait: 1 }); X.restore();
      hit('f' + i, x, y - L.ph * 0.4, (x1 - x0) / 3, L.ph + 14 * U, () => { tap(); still(); peek = i; peekT = 3; if (testApp && S.pals.includes(k)) { S.up[k] = [[0, 0, 0], [2, 2, 1], [4, 3, 3], [5, 5, 5]][i].slice(); keep(); } }); /* in the test app a touch on a form makes you that form */
    }
    X.restore();
  }
  const lineN = { k: '', v: 0 }, FORMR = [0.2, 0.235, 0.275, 0.32]; // how large the four forms on the path are
  /** One of the three bars: its name, five steps, and what the next one costs. The whole row can be pressed. */
  function bar(k, b, i, L, bg, mine, dt) {
    const U = u(), e = at(1.5 + i * 0.4), v = pr['up' + i] ? pr['up' + i].v : 0, y = L.bars + L.row * (i + 0.5), n = upOf(k)[i], of = UPCOST[n], can = mine && of && of <= S.coins, bw = 88 * U, bh = Math.min(42 * U, L.row - 5), gold = near(bg, GOLD) ? WHITE : GOLD, c = say3(bg), nw = 78 * U, w = L.B.w - nw - (mine ? bw + 14 * U : 0), g = 4 * U, sw = (w - g * 4) / 5, sh = Math.min(22 * U, L.row * 0.42), sy = y + e.y, hitT = gotI === i && !calm ? gotT - 0.17 : 9;
    X.save(); X.globalAlpha *= e.a * (mine ? 1 : 0.62); T(b.name, L.B.l, sy, size(b.name, z(16), nw - 8), c, 1, 'left');
    for (let j = 0; j < 5; j++) { // the new step falls into place and the ones before it feel it, one after the other
      const x = L.B.l + nw + sw / 2 + j * (sw + g), new_ = gotI === i && j === n - 1 && gotT < 1, lag = hitT - (n - 1 - j) * 0.035, wob = j < n && lag > 0 && lag < 0.6 ? Math.exp(-lag * 9) * Math.sin(lag * 30) * (new_ ? 1 : 0.4) : 0; fillPill(x, sy, sw, sh, tone(bg, 0.28));
      if (j < n && !(new_ && hitT < 0)) { const q = new_ ? clamp(hitT / 0.12, 0, 1) : 1; X.save(); X.translate(x, sy); X.scale(q * (1 + wob * 0.16), (0.5 + 0.5 * q) * (1 + wob * 0.5)); fillPill(0, 0, sw, sh, new_ && hitT < 0.14 ? WHITE : gold); X.restore(); }
      else if (j === n && can && v > 0.02) { X.save(); X.globalAlpha *= 0.5 * clamp(v, 0, 1); fillPill(x, sy, sw, sh, gold); X.restore(); } } // under your finger the next step already shows
    X.restore(); if (!mine) return; const x = L.B.r - bw / 2; if (!of) { T('Max', x, sy, z(16), c, e.a); return; }
    const beat = nudge === i && gotT > 5 && can && !calm ? 1 + 0.04 * Math.max(0, Math.sin(V.t * 6)) : 1, f = can ? gold : tone(bg, 0.24), ink = can ? INK : say3(tone(bg, 0.24)), s = String(of), px = z(16), full = px * 1.4 + wide(s, px), sx = nopeI === i ? shake() : 0; X.save(); X.globalAlpha *= e.a; X.translate(x + sx, y); X.scale(beat, beat); X.translate(-x, -y);
    held('up' + i, x, sy, () => { fillPill(x, sy, bw, bh, f); const l = x - full / 2; Uni.chip(l + px * 0.5, sy, px * 0.54, 0.25); T(s, l + px * 1.4, sy, px, ink, 1, 'left'); }, 0.12); X.restore();
    hit('up' + i, L.B.x, y, L.B.w + L.m, L.row, () => { const was_ = formFor(k), w = walletAt(); if (!Game.buy({ t: 'up', k, i, of })) { nopeI = i; nope(); return; } gotI = i; gotT = 0; gotF = formFor(k) > was_ ? 1 : 0; still(); fly(gotF ? 8 : 4, w.x, w.y, L.B.l + nw + sw / 2 + n * (sw + g), y, { d: 0.24, gap: 0.03 }); Snd.fx(gotF ? 'buy' : 'step', n + 1); buzz(gotF ? 'buy' : 'step'); });
  }
  let nopeI = -1;

  /** The ground of a scene: one calm colour, a light in the middle, a few pale streaks that run with it. Nothing else, so that the eye stays on what happens. */
  let roadT = 0, roadW = 0; function stageBack(c, t, g) { X.fillStyle = c; X.fillRect(-60, -60, V.W + 120, V.H + 120); const d = clamp(t - roadT, 0, 0.05), v = 120 + (g.on && g.on.rush > 0 ? 560 * clamp(g.rushT || 0, 0, 1) : 0); roadT = t; roadW += d * v; Ground.under('field', roadW, t, c, null); const a0 = X.globalAlpha; for (let i = 0; i < 9; i++) { const h = i * 3.7, y = ((hash(h) * V.H + roadW * (0.8 + 0.5 * hash(h + 1))) % (V.H + 160)) - 80; X.globalAlpha = a0 * 0.20; stamp(streakS(), V.W * (0.1 + 0.8 * hash(h + 2)), y, 0, 1, (v > 200 ? 2.2 : 1) * (0.6 + 0.6 * hash(h + 3))); } X.globalAlpha = a0; }
  const streakS = () => sprite('sstreak', 10, 110, () => { const q = X.createLinearGradient(0, -50, 0, 50); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(0.7, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); X.fillStyle = q; X.beginPath(); X.ellipse(0, 0, 2.4, 50, 0, 0, TAU); X.fill(); });
  /** The scene that shows how something works: the real game, played by a painted finger. s: smaller. win: nothing is drawn outside this round-cornered window. open: 0..1, how far it is open. */
  function scene(kind, k, y0, y1, key, bg, dt, a, hand, s, win, open = 1) {
    const cy = (y0 + y1) / 2, box = s === 1 ? { y0, y1 } : { y0: cy - (y1 - y0) / 2 / s, y1: cy + (y1 - y0) / 2 / s }, D = Demo.play(kind, k, box, paused ? 0 : dt), g = D.g, L = Uni.look(key), t_ = sceneT += paused ? 0 : dt, end = clamp((D.end - D.t) * 5, 0, 1) * clamp(D.t * 5, 0, 1), Z = Demo.ZOOM * s;
    const orb = kind === 'orb', ready = a > 0; X.save(); X.beginPath(); X.roundRect(win.x - win.w / 2, win.y - win.h / 2, win.w, win.h, win.r); X.clip(); X.translate(win.x, cy); X.scale(Z, Z); X.translate(-V.W / 2, -cy); X.globalAlpha *= open; stageBack(tone(bg, 0.13), t_, g);
    // while it opens, only what the large picture does not stand for is there: the danger, and you on the stage of a boost
    if (ready) { Uni.under(g, key, t_, paused ? 0 : dt); for (const o of g.orbs) Uni.orb(o, t_); Uni.mate(g, t_, paused ? 0 : dt); } Uni.danger(g, key, t_, L, null); if (ready || orb) { Uni.you(g, key, t_, L, { pop: 0, born: 1, dt: paused ? 0 : dt }); Uni.over(g, key, t_, paused ? 0 : dt); } X.restore(); X.globalAlpha = 1;
    if (hand && end > 0) { const q = D.D.tap ? D.t - D.D.tap : 9, x = win.x + (g.p.x - V.W / 2) * Z + 10, fy = cy + (g.p.y - cy) * Z + 42 * clamp(s, 0.78, 1) + (g.on.big > 0 ? 22 : 0), hs = clamp(s, 0.78, 1), low = Math.max(0, fy + 86 * hs - y1 - 6 * u()), hx = x + low * 0.5; X.save(); X.globalAlpha = 0.95 * end; if (q > -0.8 && q < 0.5) taps(hx, fy + 6 * u() - low, 0.95 * hs, q + 0.8, 0.42, 0.72, WHITE); else finger(hx, fy - low, 0.85 * hs, WHITE, INK, 0); X.restore(); } return D;
  }
  /** For ready.js: k jumps onto the stage of the page with all characters. null: everything as at the start. */
  api.stage = k => { if (k === null) { sel = null; air = []; one = me(); carry = null; turnT = homeT = landT = 9; homeK = null; return; } if (cur !== 'pals') api.go('pals'); if (onStage() !== k) show(k); };
  /** For ready.js: one moment of a scene, only played (draw 0), drawn (1) or half faded out (0.5). */
  api.show = (kind, k, dt, draw) => { const y0 = V.H * 0.12, y1 = V.H * 0.72; if (!draw) { Demo.play(kind, k, { y0, y1 }, dt); return; } scene(kind, k, y0, y1, kind === 'orb' ? k : null, pbg(kind === 'pal' ? k : 'dot'), dt, 1, 1, 1, { x: V.W / 2, y: (y0 + y1) / 2, w: V.W * 0.94, h: y1 - y0, r: CUR() }, draw); };
  /** Two taps: the hand goes down at a and at b, and a ring runs out from the finger each time. */
  function taps(x, y, s, t, a, b, c) {
    let down = 0; for (const p of [a, b]) { const q = t - p; if (q > -0.09 && q < 0.13) down = Math.max(down, q < 0 ? 1 + q / 0.09 : 1 - clamp((q - 0.05) / 0.08, 0, 1)); if (q > 0 && q < 0.5) { const g = X.globalAlpha; X.globalAlpha = g * (1 - q / 0.5); X.strokeStyle = c; ring(x, y, (10 + 40 * ease(q / 0.5)) * s, 6 * s * (1 - q)); X.globalAlpha = g; } }
    const up = 1 - down; finger(x + up * 7 * s, y + up * 15 * s, s * (1 + up * 0.06), WHITE, INK, down);
  }
  // ---------- the practice: big words on the field, under all danger ----------
  function lesson(g) {
    const L = g.les, f = field(), n = L.n, q = LESSONS[Math.min(n, 5)]; if (n < 0 || n > 5) return; const y = Math.max(V.top + 118 * u(), V.H * 0.19), max = V.W - M() * 2, good = L.done > 0, bad = L.oops > 0, s = good ? ['Good', 'Nice', 'Crash!', 'Lovely', 'Boom', 'Yes'][n] : bad ? 'Ouch' : q.say, sub = good ? '' : bad ? 'Stay away from black' : q.sub, k = calm ? 1 : spring(clamp((good ? 1 - L.done : bad ? 1.6 - L.oops : L.t) / 0.3, 0, 1)), px = size(q.say, 54 * u(), max);
    X.save(); X.translate(V.W / 2, y); X.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k); T(s, 0, 0, px, f.ink, clamp(k * 1.5, 0, 1)); X.restore(); if (sub) T(sub, V.W / 2, y + px * 0.5 + 24 * u(), size(sub, z(17), max), f.small, clamp(k, 0, 1));
    if (q.of > 1) for (let i = 0; i < q.of; i++) { const x = V.W / 2 + (i - (q.of - 1) / 2) * 30 * u(), yy = y + px * 0.5 + 62 * u(); X.fillStyle = X.strokeStyle = f.ink; if (i < L.got) { disc(x, yy, 10 * u()); X.strokeStyle = f.bg; X.lineCap = X.lineJoin = 'round'; X.lineWidth = 3; X.beginPath(); X.moveTo(x - 4.5 * u(), yy); X.lineTo(x - 1 * u(), yy + 3.6 * u()); X.lineTo(x + 4.8 * u(), yy - 3.6 * u()); X.stroke(); } else ring(x, yy, 8.6 * u(), 2.8); }
    if (n === 4 && !good) { const p = g.p, low = p.y < V.H * 0.68, hx = V.W / 2 + (low ? 0 : p.x > V.W / 2 ? -V.W * 0.22 : V.W * 0.13), hy = low ? Math.max(p.y + 84 * u(), V.H * 0.76) : V.H * 0.46; X.save(); X.globalAlpha *= clamp(L.t * 3, 0, 1); taps(hx, hy, 1.7 * u(), V.t % 1.5, 0.25, 0.55, f.ink); X.restore(); } // the hand shows it, large
  }

  // ---------- home: the title, the dot among danger, how good you are, and you on your hill with the ways to everything else ----------
  function homeL() {
    const P = pane(), m = M(), U = u(), first = !S.runs, A = P.A, B = P.B, wide_ = P.wide, tw = first ? V.W - m * 2 : A.w, px = Math.min(size('Drift', 400, tw), V.H * (wide_ ? 0.3 : 0.2)), title = V.top + m * 1.1 + px * 0.42, under = title + px * 0.42, cx = first ? V.W / 2 : A.x, has = MODE.some(q => bestOf(q));
    const fl = V.H - V.bottom - Math.max(9, 12 * U), th = clamp(V.H * (wide_ ? 0.42 : 0.25), 142, 310), ty = fl - th, bh = modeH(), sw = ty + th * 0.1 - bh / 2, z_ = Math.min(U, wide_ ? 0.9 : 9), by = sw - bh / 2 - 12 * U, lo = first ? V.H - V.bottom - m : wide_ ? floor() : by - 6 * U, all = lo - under;
    const fh = Math.min(58 * U, all * 0.24), flag = under + fh * (wide_ ? 0.6 : 0.86), hi = first ? title + px * 0.5 : has ? flag + fh * 0.5 : under + 4 * U;
    const r = clamp(Math.min(tw * 0.15, (lo - hi) * 0.27), 26, 92), tL = cx - wide('Drift', px) / 2; return { P, m, B, A, px, title, under, tL, th, ty, bh, sw, mode: { x: B.x - (bh + 10 * U) / 2, y: sw, w: B.w - bh - 10 * U }, gx: B.r - bh / 2, by, z: z_, hi, lo, r, fl, cx, flag, fh, cy: first ? lerp(hi, lo, 0.46) : (hi + lo) / 2 };
  }
  /** Where the dot floats at home, and how it breathes. */
  function homeDot() { const L = homeL(), q = calm ? 0 : 1, t = V.t, ax = clamp(L.A.w * 0.08, 0, 80), ay = Math.max(0, Math.min(20, (L.lo - L.hi) / 2 - L.r * 1.55 - 4)); return { x: L.cx + Math.sin(t * 0.9) * ax * q, y: L.cy + Math.sin(t * 1.7 + 0.6) * ay * q, r: L.r * (1 + 0.04 * q * Math.sin(t * 3) + (bestA.t < 0.6 && bestA.m ? 0.13 * q * Math.exp(-bestA.t * 8) * Math.sin(bestA.t * 26) : 0)) }; }
  let swim = 40, live = 1; const lively = dt => live = lerp(live, { easy: 0.55, medium: 1, hard: 2.1 }[S.mode], 1 - Math.exp(-dt * 5)); // you see how fast a mode is before you play it
  /** Slow danger between the title and the controls. It bends round the dot: nothing touches you here. */
  function flock(L, t, leave) {
    const out = [], q = calm ? 0 : 1, D = homeDot(); for (let i = 0; i < 5; i++) { if (S.runs && i !== 1) continue; if (i === 3 && L.lo - L.hi < L.r * 6 || i === 4 && L.lo - L.hi < L.r * 4.4) continue; // a short screen has room for four
      const r = (8 + hash(i + 2) * 8) * u(), v = (20 + hash(i + 9) * 16) * u() * q, dir = i % 2 ? -1 : 1, WW = L.P.wide && S.runs ? L.A.r : V.W, span = WW + r * 14, s = ((t * v + ((i * 0.38 + 0.12) % 1) * span) % span) - r * 7, tilt = (hash(i + 17) - 0.5) * 0.12, y0 = lerp(L.hi + r * 2.5, L.lo - r * 1.8, i / 4);
      const at_ = p => { let y = y0 + tilt * (p - WW / 2); const x = dir > 0 ? p : WW - p, dx = (x - D.x) / (L.r * 2.1), dy = y - D.y, need = L.r + r + 30 * u(); if (Math.abs(dy) < need) y += (Math.sign(dy || 1) * need - dy) * Math.exp(-dx * dx * 1.6); return { x, y }; }, A = at_(s), B = at_(s + 3);
      out.push({ x: A.x + dir * leave * V.W * 1.2, y: clamp(A.y, L.hi + r, L.lo - r), a: Math.atan2(B.y - A.y, B.x - A.x), r, fade: WW < V.W ? clamp((L.B.l - A.x) / (60 * u()), 0, 1) : 1 });
    } return out;
  }
  /** The story, once: the light makes you alive. Every moment has its sound. A touch goes on at any time: a new player is in the run at once. */
  let filmT = 0, filmW = 0; const T0 = Tale.T, CUES = [[0.30, () => Snd.fx('blink')], [T0.dare, () => Snd.fx('blink')], [T0.hop1 + 0.06, () => { Snd.fx('creep', 0); buzz('tick'); }], [T0.hop2 + 0.06, () => { Snd.fx('creep', 1); buzz('tick'); }], [T0.duck, () => Snd.fx('swell')], [T0.leap, () => { Snd.fx('spring'); buzz('soft'); }], [T0.pop, () => { Snd.fx('glow'); Snd.fx('stomp_'); buzz('chain'); }], [T0.see, () => Snd.fx('oops')], [T0.mad, () => { Snd.fx('wake'); buzz('king'); }], [T0.run - 0.02, () => { Snd.fx('leap', 0); buzz('leap'); }], [T0.run + 0.5, () => buzz('king')]];
  function tale(dt) {
    const old = !!S.runs, t0 = filmT, k = old ? me() : 'dot', W = V.W; if (inn) { if (filmT > 0 || Tale.ready() || (filmW += dt) > 2) filmT += dt; for (const [at_, f] of CUES) if (t0 < at_ && filmT >= at_) f(); if (filmT > T0.pop && !(S.met.tale > 3)) { S.met.tale = 4; /* 3: the film of 5.10, everybody sees it once */ keep(); } }
    const d = Tale.film(filmT, k, col()), e = filmT - T0.loop; if (inn) { if (d) Object.assign(dot, d); else Object.assign(dot, { x: W / 2, y: V.H * 0.6, r: 0 }); filmed = !!d; Object.assign(seen, { c: WHITE, g: 0, i: INK }); }
    if (e > -0.5) { const L = homeL(), w = wide('Drift', L.px); [...'Drift'].forEach((ch, i) => { const q = clamp((e + 0.45 - i * 0.06) / 0.4, 0, 1), y = L.title - (1 - spring(q)) * L.px * 0.9; T(ch, L.cx - w / 2 + wide('Drift'.slice(0, i + 1), L.px) - wide(ch, L.px), y, L.px, WHITE, clamp(q * 3, 0, 1), 'left'); }); }
    if (d && !old && e > 0.1) { const a = clamp((e - 0.1) * 3, 0, 1), g = X.globalAlpha; X.globalAlpha = g * a; finger(d.x + 7 * u(), d.y + d.r * 0.75 + (1 - spring(a)) * 60 * u(), 1.05 * u(), WHITE, INK, 1); X.globalAlpha = g; }
    if (inn) { if (old) { hit('skip', W / 2, V.H / 2, W, V.H, () => { S.met.tale = 4; keep(); go('home'); }); if (filmT > T0.loop + 1.3) queueMicrotask(() => { if (cur === 'tale') go('home'); }); } else hit('start', W / 2, V.H / 2, W, V.H, null, { down: 1 }); }
  }
  let filmed = false; const filmFrom = again => { filmT = calm ? T0.loop : S.met.tale > 3 && !again && !S.runs ? T0.run : 0; };
  let stoodF = null; // where the picture of the place stood at home: it grows into the page of the places
  /* What moves on the page. turn: the coin as it flips. tug: since you touched the shadow with the flag. hop: since your character jumped. fall: a coin on its way down to it. ram: two shadows that run into each other. way: how far the chase has run, and its direction. */
  const ho = { turn: 0, spin: 0, tug: 9, hop: 9, fall: null, ram: 2.2, bits: null, way: 0, dir: 1, bump: 9, wait: 0, then: null, flipIn: 4, look: 0 };
  /** Something answers your touch first, then the page changes. */
  const after_ = (s, f) => { if (ho.then) return; ho.wait = calm ? 0 : s; ho.then = f; }, jumpUp = () => { if (ho.hop > 0.5) ho.hop = 0; };
  /** Your character on the hill: it watches what is going on, jumps for a coin, ducks under a finger. */
  function heroAt(x, y, r, v) { const q = ho.hop / 0.46, up = !calm && q < 1 ? Math.sin(q * Math.PI) : 0, land = !calm && q >= 1 && ho.hop < 0.8 ? Math.exp(-(ho.hop - 0.46) * 12) * Math.cos((ho.hop - 0.46) * 24) * 0.8 : 0; return { up, y: up * r * 0.85, v: v || (land > 0.02 ? land : 0), eye: Math.abs(ho.look) > 0.12 ? Math.sign(ho.look) : 0 }; }
  /** A cloth that waves in the wind behind the one that drags it. x, y: its front edge. */
  const flagW = (s, h, bare) => { const px = h * 0.52; return wide(s, px) + (bare ? 0 : wide('Best', px * 0.62)) + h * (bare ? 1.1 : 1.5); };
  const cloth = (s, h, bare, dark) => { const px = h * 0.52, big = wide(s, px), w = flagW(s, h, bare), cut = h * 0.34; return sprite('flag' + s + Math.round(h) + (bare ? 'b' : '') + dark, w + 2, h + 2, () => { X.beginPath(); X.moveTo(w / 2 - h * 0.16, -h / 2); X.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + h * 0.16); X.lineTo(w / 2, h / 2 - h * 0.16); X.quadraticCurveTo(w / 2, h / 2, w / 2 - h * 0.16, h / 2); X.lineTo(-w / 2, h / 2); X.lineTo(-w / 2 + cut, 0); X.lineTo(-w / 2, -h / 2); X.closePath(); X.fillStyle = dark ? '#3a1030' : WHITE; X.fill(); if (!dark) { if (!bare) T('Best', w / 2 - h * 0.36 - big - h * 0.2, px * 0.1, px * 0.62, INK, 0.5, 'right'); T(s, w / 2 - h * 0.36, 0, px, INK, 1, 'right'); } }); };
  /** turn { s, h, k }: the cloth turns over, from the hand that holds it to its end, and on the other side stands s. k 0..1. */
  function flag(s, x, y, h, dx, a, tilt, bare, turn) {
    const A = cloth(s, h, bare, ''), D = cloth(s, h, bare, 'd'), B = turn && cloth(turn.s, turn.h, bare, ''), e = turn ? turn.k * turn.k * (3 - 2 * turn.k) : 0, w = B ? lerp(A.w, B.w, e) : A.w, h_ = B ? lerp(A.h, B.h, e) : A.h, t = calm ? 0 : V.t, m = X.getTransform(), step = Math.max(2, Math.round(2.4 * m.a)), n = Math.ceil(w * m.a / step), x1 = Math.round((x + dx) * m.a + m.e); X.save(); X.globalAlpha *= a; X.setTransform(1, 0, 0, 1, 0, 0); const g = X.globalAlpha, H_ = h_ * m.a, y1 = y * m.d + m.f; /* strips on whole pixels, so that no seam shows */
    for (let i = 0; i < n; i++) { const q = 1 - (i + 0.5) / n, wild = B ? 1 + 1.1 * Math.sin(turn.k * Math.PI) : 1, ph = t * 5.2 - q * 6.6, y_ = y1 + (Math.sin(ph) * h * 0.13 * wild * Math.min(1, 0.12 + q * 1.3) + tilt * -q * w * 0.4) * m.a, c = B ? clamp(turn.k * 1.75 - q * 0.75, 0, 1) : 0, k = B ? Math.cos(c * c * (3 - 2 * c) * Math.PI) : 1, P = B && k < 0 ? B : A, sy = Math.max(0.04, Math.abs(k)), lit = Math.cos(ph) * Math.min(1, q * 1.6) + (B ? (1 - sy) * 2.6 : 0), X0 = x1 - n * step + i * step, sx = P.c.width * i / n, sw_ = P.c.width / n; X.drawImage(P.c, sx, 0, sw_, P.c.height, X0, y_ - H_ * sy / 2, step, H_ * sy); if (lit > 0.02) { X.globalAlpha = g * Math.min(0.5, 0.17 * lit); X.drawImage(D.c, D.c.width * i / n, 0, D.c.width / n, D.c.height, X0, y_ - H_ * sy / 2, step, H_ * sy); X.globalAlpha = g; } } X.restore(); return w;
  }
  function flagShadow(L, mo, off, a, was, k = 0) { // off: how far it is from its place, in screens. was: the mode before, while the cloth turns over (k 0..1)
    const b = bestOf(mo); if (!b || a <= 0) return; const high = s => Math.min(L.fh, (L.A.w + L.m) / (wide(s, 0.52) + wide('Best', 0.3224) + 3.3)), s = points(b), h1 = high(s), s0 = was ? points(bestOf(was)) : s, h0 = was ? high(s0) : h1, e = k * k * (3 - 2 * k), h = lerp(h0, h1, was ? e : 1), U = u(), q = calm ? 0 : 1, t = V.t, w = was ? lerp(flagW(s0, h0), flagW(s, h1), e) : flagW(s, h1), r = h * 0.3, gap = h * 1.12, all = w + gap + r * 2.2, tug = q * Math.exp(-ho.tug * 5) * Math.sin(ho.tug * 16) * 16 * U, x0 = L.cx - all / 2 + w + off * V.W * 1.1 + q * Math.sin(t * 0.7) * Math.max(2, Math.min(12 * U, (L.A.w - all) / 2)), y0 = L.flag + q * Math.sin(t * 1.3) * 4 * U, fx = x0 + gap + r * 0.6 + tug + q * Math.sin(t * 2.6) * 2.5 * U, fy = y0 - 5 * U + q * Math.sin(t * 1.9 + 1) * 4 * U;
    const tilt = Math.atan2(fy - y0, fx - x0) * 0.25; X.save(); X.globalAlpha *= a; X.strokeStyle = INK; X.lineCap = 'round'; X.lineWidth = 2.6 * U; for (const d of [-1, 1]) { X.beginPath(); X.moveTo(x0 + 1, y0 + d * h * 0.36); X.quadraticCurveTo(x0 + gap * 0.4, y0 + d * h * 0.16, fx, fy + d * r * 0.2); X.stroke(); } foe('chase', fx, fy, r, -0.06 + tilt * 2, INK); X.restore(); if (was) flag(s0, x0, y0, h0, 0, a, tilt, 0, { s, h: h1, k }); else flag(s, x0, y0, h, 0, a, tilt); /* its tail stays behind the cloth */ if (!off) ho.look = (fx - L.B.x) / V.W; return { x: x0 - w / 2 + gap * 0.6, y: y0, w: all, h };
  }
  /** Two shadows see the dot, miss it, and run into each other. A coin jumps out, and your character jumps for it. */
  function ram(L, dt, a) {
    if (calm || L.P.wide || L.lo - L.hi < L.r * 3.2) return; ho.ram += dt; const T0 = 7, t = ho.ram % T0, U = u(), y = Math.min(L.lo - 20 * U, L.cy + L.r + 46 * U), hitAt = 1.5, X1 = L.cx + Math.sin(Math.floor(ho.ram / T0) * 2.3) * L.A.w * 0.2;
    if (t < hitAt) { const q = Math.pow(t / hitAt, 1.7), r = 13 * U; X.save(); X.globalAlpha *= a; for (const d of [-1, 1]) { const x = X1 + d * ((1 - q) * (V.W * 0.62) + r * 0.8), y_ = y + Math.sin(q * 7 + d) * 10 * U * (1 - q); foe('chase', x, y_, r, d > 0 ? Math.PI : 0, INK); } X.restore(); ho.bits = null; ho.look = Math.sin(t * 5); }
    else if (t < hitAt + 0.7) { if (!ho.bits) { ho.bits = 1; ho.fall = { t: 0, x: X1, y }; } const k = (t - hitAt) / 0.7, e = ease(k); X.save(); X.globalAlpha *= a; X.fillStyle = INK; for (let i = 0; i < 9; i++) { const g = i / 9 * TAU + hash(i) * 0.5, d = (18 + 44 * hash(i + 5)) * U * e; disc(X1 + Math.cos(g) * d * 1.3, y + Math.sin(g) * d, (3 + 5 * hash(i + 9)) * U * (1 - k)); } X.strokeStyle = WHITE; X.globalAlpha *= 0.9; if (k < 0.6) ring(X1, y, (14 + 44 * ease(k / 0.6)) * U, 7 * U * (1 - k / 0.6)); X.restore(); }
  }
  /** The coin on its way down to your character. */
  function falling(dt) { const f = ho.fall; if (!f || !stood) return; f.t += dt; const T1 = 0.72, k = f.t / T1, x1 = stood.x, y1 = stood.y - stood.r * 1.7; if (k >= 1) { ho.fall = null; return; } if (f.t > T1 - 0.24 && f.t - dt <= T1 - 0.24) jumpUp(); ho.look = (lerp(f.x, x1, k) - x1) / V.W * 3; Uni.chip(lerp(f.x, x1, k), lerp(f.y, y1, k * k) - Math.sin(k * Math.PI) * 70 * u() * (1 - k * 0.5), (f.r || 11) * u(), k * 9); }
  function homeThings(L, dt, c, leave) {
    const e = at(1.4), U = u(), W = V.W; if (inn) { for (const k of ['tug', 'hop', 'bump']) ho[k] += dt; if (ho.then) { ho.wait -= dt; if (ho.wait <= 0) { const f = ho.then; ho.then = null; queueMicrotask(() => { if (cur === 'home') f(); }); } } } else ho.then = null;
    const out = leave ? ease(tt / 0.35) : 0, a = leave ? 1 - out : e.a;
    ho.look = 0; if (S.runs) { ram(L, dt, a); const q = clamp(bestA.t / 0.5, 0, 1), come = inn && !bestA.m ? 1 - spring(clamp(tt / 0.6, 0, 1)) : 0; const k_ = clamp(bestA.t / 0.62, 0, 1), over_ = !calm && inn && bestA.m && k_ < 1 && bestOf(bestA.m) && bestOf(S.mode); /* both have a best: the cloth turns over. Else the shadow comes or goes with it */ if (over_ && bestA.t - dt <= 0) ho.tug = 0; if (bestA.m && q < 1 && !calm && !over_) flagShadow(L, bestA.m, q * q * 1.2, 1); const F = over_ ? flagShadow(L, S.mode, 0, 1, bestA.m, k_) : flagShadow(L, S.mode, leave ? out * 1.3 : calm ? 0 : bestA.m && !(bestOf(bestA.m) && bestOf(S.mode)) ? spring(q) - 1 : bestA.m ? 0 : -come, leave ? 1 : inn ? 1 : e.a); if (F && inn) hit('scores', F.x, F.y - 5 * U, F.w, F.h, () => { tap(); ho.tug = 0; Snd.fx('leap', 0); after_(0.3, () => go('scores')); }); }
    if (inn) falling(dt);
  }
  /** The wheel of the settings: eight round teeth and a hole. */
  function gear(x, y, r, c) { stamp(sprite('gear' + c + Math.round(r), r * 2.4, r * 2.4, () => { X.fillStyle = X.strokeStyle = c; X.lineCap = 'round'; X.lineWidth = r * 0.42; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + TAU / 16; X.beginPath(); X.moveTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5); X.lineTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82); X.stroke(); } ring(0, 0, r * 0.54, r * 0.42); }), x, y); }
  /** A round button with a picture and a word under it. o.fill, o.ring: six parts, how many are full. o.news: a small white label on its edge. */
  function bubble(id, x, y, r, word, ly, o, art, act, i) {
    const U = u(), e = at(i), yy = y + e.y; X.save(); X.globalAlpha *= e.a; held(id, x, yy, () => { X.fillStyle = o.fill; disc(x, yy, r); art(x, yy, r);
      if (o.ring !== undefined) { X.lineCap = 'round'; const g = 0.17, a = TAU / 6; for (let j = 0; j < 6; j++) { X.strokeStyle = j < o.ring ? o.gold : o.rim; ring(x, yy, r + 6 * U, 4.6 * U, -Math.PI / 2 + a * j + g, -Math.PI / 2 + a * (j + 1) - g); } }
      if (o.news) { const p = z(13.5), w = wide(o.news, p) + 18 * U; fillPill(x, yy - r - 1 * U, w, 24 * U, WHITE); T(o.news, x, yy - r - 1 * U, p, INK); } }, 0.1);
    T(word, x, ly + e.y, z(14.5), o.ink); X.restore(); hit(id, x, (y - r + ly + 10 * U) / 2, Math.max(r * 2 + 14 * U, 64), ly + 10 * U - y + r, act);
  }
  function home(dt) {
    const L = homeL(), U = u(), c = col(), k = say3(c), w = wide('Drift', L.px), e0 = at(0), leave = cur === 'play', B = L.B, W = V.W;
    if (cur === 'home' || prev === 'home') { X.save(); const a0 = X.globalAlpha = inn ? clamp(tt * 4, 0, 1) : leave ? 1 : e0.a; swim += dt * lively(dt); if (S.runs) for (const d of flock(L, swim, inn ? 0 : leave ? ease(tt / 0.4) : 0)) { X.globalAlpha = a0 * d.fade; foe('dart', d.x, d.y, d.r, d.a, INK); } X.restore(); }
    if (api.debug && inn) T('Drift', L.cx, L.title, L.px, WHITE, 0.01); const dbg = api.debug; api.debug = false; [...'Drift'].forEach((ch, i) => { const e = at(i * 0.8, L.px * 0.2), lx = L.cx - w / 2 + wide('Drift'.slice(0, i + 1), L.px) - wide(ch, L.px); T(ch, lx, L.title + e.y, L.px, WHITE, e.a, 'left'); }); api.debug = dbg;
    if (L.P.wide) hit('start', (B.l - L.m / 2) / 2, V.H / 2, B.l - L.m / 2, V.H, null, { down: 1 }); else hit('start', W / 2, L.by / 2, W, L.by, null, { down: 1 });
    { const e = at(2), y = L.sw + e.y; X.save(); X.globalAlpha *= e.a; held('settings', L.gx, y, () => { X.fillStyle = tone(c, 0.28); disc(L.gx, y, L.bh / 2); gear(L.gx, y, L.bh * 0.29, k); }, 0.12); X.restore(); hit('settings', L.gx, L.sw, L.bh, L.bh, () => { tap(); go('settings'); }); }
    homeThings(L, dt, c, leave);
    // you, on your hill, in your colour. On both sides the ways to the boosts and to the places
    const p = me(), own = pbg(p), hill = near(own, c) ? tone(c, 0.3) : own, hk = say3(hill), R = L.P.wide ? B.w * 0.86 : Math.max(W, 380 * U) * 0.94, e3 = at(2.2, 40), top = L.ty + L.th * 0.33, br = Math.min(L.th * 0.215, B.w * 0.125), bx = Math.min(B.w * 0.36, 210 * U), ly = L.fl - 7 * U, by = ly - 21 * U - br, t = calm ? 0 : V.t;
    X.save(); X.globalAlpha *= e3.a; X.fillStyle = hill; X.beginPath(); X.ellipse(B.x, top + R * 0.72 + e3.y, R, R * 0.72, 0, 0, TAU); X.fill(); X.restore();
    { const e = at(2.6), form = formFor(p), r = L.th * [0.27, 0.255, 0.235, 0.215][form], v = pr.pals ? clamp(pr.pals.v, -0.3, 1) : 0, cy = ly - 20 * U - r + e.y; X.save(); X.globalAlpha *= e.a; const h = heroAt(B.x, cy, r, v); ground_(B.x, cy + r * 1.02, r * (1 - h.up * 0.3), hill); if (cur !== 'pals') mini(p, B.x, cy - h.y, r, { v: h.v, eye: h.eye }); if (inn) stood = { x: B.x, y: cy, r }; T('Characters', B.x, ly + e.y, z(14.5), hk); X.restore(); const y0 = L.sw + L.bh / 2 + 3 * U; hit('pals', B.x, (y0 + L.fl + 4 * U) / 2, bx * 2 - br * 2 - 18 * U, L.fl + 4 * U - y0, () => { tap(); go('pals'); }); }
    { const own_ = KEYS.filter(have), news = own_.includes(S.fresh), q = news ? S.fresh : own_[own_.length - 1]; bubble('orbs', B.x - bx, by, br, 'Boosts', ly, { fill: near(hill, NIGHT) ? mix(hill, WHITE, 0.16) : tone(hill, 0.34), ink: hk, news: news ? 'New' : '' }, (x, y, r) => boost(q, x, y + Math.sin(t * 1.4) * 2, r * 0.66), () => { tap(); go('orbs'); }, 3); }
    { const pl = placeNow(), aim = pl, ok = true, can = PLKEYS.some(q => !Game.placeOpen(q) && S.gems >= PLACES[q].gems), fresh = PLKEYS.some(q => PLACES[q].set && fullSet(PLACES[q].set) && !S.met['set' + PLACES[q].set]);
      bubble('finds', B.x + bx, by, br, 'Places', ly, { fill: plbg(aim), ink: hk, news: fresh ? 'New' : can ? 'Open one' : pl !== 'field' ? PLACES[pl].name : '' }, (x, y, r) => { const s = r * ({ storm: 0.7, lava: 0.72, space: 0.58 }[aim] || 0.68), up = { sea: 0.13, lava: 0.12 }[aim] || 0.05; void ok; world(aim, x, y + r * up, s, { t: V.t, small: 1, R: s }); if (inn) stoodF = { x, y, r: s }; }, () => { tap(); go('finds'); }, 3.4); }
  }

  // ---------- play: a pause button, and lessons without words ----------
  function field() { const key = Game.now ? Game.now() : null, L = look(key), land = Game.g && !Game.g.les && Ground.has(Game.g.place); if (land) return { key, bg: Uni.ground(), ink: WHITE, small: WHITE, you: L.you || WHITE }; /* on a painted ground everything is white: under the score it is always calm */ return { key, bg: L.bg || col(), ink: L.bg ? (contrast(L.ink || WHITE, L.bg) >= 2.4 ? L.ink || WHITE : on(L.bg)) : WHITE, small: L.bg ? (contrast(L.ink || WHITE, L.bg) >= 4.5 ? L.ink || WHITE : on(L.bg)) : on(col()), you: L.you || WHITE }; }
  const pauseAt = () => ({ x: V.W - 34, y: V.top + 34 });
  function finger(x, y, s, c, back, down) { X.save(); X.translate(x, y); X.rotate(-0.32); X.scale(s * (1 - down * 0.05), s * (1 - down * 0.05)); X.fillStyle = c; X.strokeStyle = back; X.lineWidth = 3; X.lineJoin = 'round'; X.beginPath(); X.moveTo(-9, 3); X.arc(0, 0, 9, Math.PI, 0); X.lineTo(9, 27); X.quadraticCurveTo(34, 29, 34, 41); X.lineTo(31, 62); X.quadraticCurveTo(29, 74, 17, 74); X.lineTo(2, 74); X.quadraticCurveTo(-6, 74, -11, 66); X.lineTo(-25, 46); X.quadraticCurveTo(-28, 38, -20, 36); X.quadraticCurveTo(-15, 36, -9, 43); X.closePath(); X.fill(); X.stroke(); X.restore(); }
  let coinG = null, coinN = 0, coinT = 9;
  function play(dt) {
    const g = Game.g; if (!g && inn) return; const p = pauseAt(), f = g ? field() : { ink: WHITE, small: WHITE, bg: col() }, e = at(1), show = inn && !(g && g.over); if (show) { X.save(); X.globalAlpha = 0.92 * e.a; X.fillStyle = f.ink; held('pause', p.x, p.y, () => { X.beginPath(); X.roundRect(p.x - 9.4, p.y - 10, 7, 20, 3.5); X.roundRect(p.x + 2.4, p.y - 10, 7, 20, 3.5); X.fill(); }); X.restore(); hit('pause', p.x, p.y, 60, 60, () => { tap(); Game.pause(); if (cur === 'play') go('pause'); }); }
    if (!g || !inn || g.over) return;
    if (g.les) { const px = z(16), w = wide('Skip', px), x = M(); X.save(); X.globalAlpha = 0.85 * e.a; held('skip', x + w / 2, p.y, () => T('Skip', x, p.y, px, f.small, 1, 'left')); X.restore(); hit('skip', x + w / 2, p.y, w + 36, 56, () => { tap(); Game.skip(); }); }
    else { if (coinG !== g) { coinG = g; coinN = g.coins; coinT = 9; } if (coinN !== g.coins) { coinN = g.coins; coinT = 0; } coinT += dt; const px = z(17), b = calm ? 1 : 1 + 0.22 * Math.max(0, 1 - coinT / 0.18); X.save(); X.translate(M() + px * 0.6, p.y); X.scale(b, b); purse(0, 0, g.coins, px, f.small, e.a * (g.coins ? 1 : 0.6)); X.restore(); if (g.gems) gems(M(), p.y + 27, g.gems, px, f.small, e.a, 'left'); }
    if (taught.g !== g) taught = { g, d: 0, x: g.p.x, y: g.p.y, hide: 0, t: 0 }; taught.t += dt; taught.d += Math.hypot(g.p.x - taught.x, g.p.y - taught.y); taught.x = g.p.x; taught.y = g.p.y; if (taught.d > 130) taught.hide = Math.min(1, taught.hide + dt * 4);
    const a = !g.les || g.les.n > 0 ? 0 : clamp((taught.t - 0.35) * 4, 0, 1) * (1 - taught.hide);
    if (a > 0) { const q = (V.t * 0.62) % 1, s = Math.sin(V.t * 2.3), sx = Math.min(76, V.W * 0.2) * s, r = 10.5, x = g.p.x + sx, y = g.p.y; void q; X.save(); X.globalAlpha = a; X.lineCap = 'round'; X.strokeStyle = f.ink; X.globalAlpha = a * 0.35; X.setLineDash([2, 9]); X.lineWidth = 3; const R = Math.min(76, V.W * 0.2); X.beginPath(); X.moveTo(g.p.x - R, y); X.lineTo(g.p.x + R, y); X.stroke(); X.setLineDash([]); X.globalAlpha = a * 0.55; X.fillStyle = f.ink; disc(x, y, r); X.globalAlpha = a; finger(x + 8, Math.min(y + 40, V.H - 86), 0.95, WHITE, INK, 1); X.restore(); }
    if (!g.les && !S.met.tap) { if (g.uses) { S.met.tap = 1; keep(); } else if (g.pw >= 1 && !Game.word && !g.long && !g.orbs.length && (taught.told || 0) < 3 && taught.t - (taught.at || -9) > 6) { taught.told = (taught.told || 0) + 1; taught.at = taught.t; Game.say('Double tap', 'When the ring is full'); } }
    const want = !g.les && !Game.word && g.orbs.length > 1 && S.orbs === 0 && g.taken === 0; hint = clamp(hint + (want ? dt * 4 : -dt * 6), 0, 1); if (hint > 0.01 && g.orbs.length) { const y0 = Math.min(...g.orbs.map(o => o.y)), y = y0 - 78 > V.top + 118 ? y0 - 78 : Math.max(...g.orbs.map(o => o.y)) + 96, px = z(20); T('Take one', V.W / 2, y + (calm ? 0 : Math.sin(V.t * 5) * 3 + (1 - spring(hint)) * 14), px, f.ink, hint); }
  }

  // ---------- pause ----------
  function pauseL() { const m = M(), U = u(), h = Math.max(48, PILL()), P = pane(); if (P.wide) { const px = Math.min(size('Paused', 400, P.A.w), V.H * 0.2), title = V.top + m + px * 0.42, sp = 50 * U, y1 = V.H / 2 + 34 * U, hi = title + px * 0.5; return { m, P, h, px, title, sp, sc: y1 - h / 2 - 92 * U, y1, y2: y1 + h + GAP(), r: Math.min(P.A.w * 0.2, (floor() - hi) * 0.3), y: (hi + floor()) / 2 }; } const px = Math.min(size('Paused', 400, V.W - m * 2), V.H * 0.13), title = V.top + m * 1.1 + px * 0.42, y2 = floor() - h / 2, y1 = y2 - h - GAP(), hi = title + px * 0.5, lo = y1 - h / 2, sp = 44 * U, sc = hi + 26 * U + sp * 0.36, h2 = sc + sp * 0.5 + 28 * U; return { m, P, h, px, title, y1, y2, sp, sc, r: Math.min(V.W * 0.2, (lo - h2) * 0.27), y: (h2 + lo) / 2 }; }
  function pause() {
    const L = pauseL(), A = L.P.A, B = L.P.B, U = u(), e = at(0, L.px * 0.5), g = GAP(), w = (B.w - g) / 2, x = i => B.x + (i ? 1 : -1) * (w + g) / 2; T('Paused', A.x, L.title + e.y, L.px, WHITE, e.a); hit('resume', A.x, L.y, A.w, L.r * 2.8, () => { tap(); go('count'); });
    { const g = Game.g; if (g && !g.les) { const e = at(1), s = points(g.score); T(s, B.x, L.sc + e.y, size(s, L.sp, B.w), WHITE, e.a); T(g.name || '', B.x, L.sc + L.sp * 0.5 + 16 * U + e.y, z(17), WHITE, e.a); } }
    const btn = (id, i, y, s, art, act, ink, n) => pill(id, x(i), y, w, L.h, { ground: col(), fill: tone(col(), 0.3), ink, word: s, px: z(17), art }, act, n);
    btn('restart', 0, L.y1, 'Restart', (x, y, r) => icon('again', x, y, r, WHITE), () => { tap(); Game.restart(); if (cur !== 'play') go('play'); }, WHITE, 1.6); btn('quit', 1, L.y1, 'Home', (x, y, r) => icon('home', x, y, r, WHITE), () => { Snd.fx('back'); Game.quit(); if (cur !== 'home') go('home'); }, WHITE, 2);
    [['music', 'Music'], ['sound', 'Sound']].forEach(([id, s], i) => { const box = tone(col(), 0.3), c = mix(box, WHITE, lerp(0.7, 1, clamp(knob(id), 0, 1))); btn('q' + id, i, L.y2, s, (x, y, r) => speaker(id, x, y, r, c, box), () => flip(id), c, 2.4 + i * 0.4); });
  }
  function speaker(id, x, y, s, c, back, yes) { icon(id, x, y, s, c); const K = knob(id); if (K < 0.98) { const q = 1 - K, a = s * 1.2; X.lineCap = 'butt'; for (const [w, cc] of [[9 * s / 12, back], [LINE * s / 12, c]]) { X.strokeStyle = cc; X.lineWidth = w; X.beginPath(); X.moveTo(x - a, y - a * 0.86); X.lineTo(x - a + a * 2 * q, y - a * 0.86 + a * 1.72 * q); X.stroke(); } } void yes; }
  const knob = id => { if (knobs[id] === undefined) knobs[id] = { v: S[id] ? 1 : 0, s: 0 }; return knobs[id].v; };
  function flip(id) { S[id] = !S[id]; keep(); Snd.fx('toggle', S[id]); if (id === 'buzz') buzz('chain'); }

  // ---------- 3, 2, 1 ----------
  const STEP = 0.62;
  function counting(dt) {
    const g = Game.g; if (!g) return; const f = field(), t0 = count; if (inn) count += dt; const n = Math.floor(count / STEP), q = (count % STEP) / STEP; if (inn && (t0 === 0 || Math.floor(t0 / STEP) !== n)) { Snd.fx('count', 3 - n); buzz(n < 3 ? 'tick' : 'soft'); }
    if (inn && n >= 3) { count = 0; Game.resume(); if (cur !== 'play') go('play'); return; } if (!inn) return;
    const y = g.p.y > V.H * 0.2 && g.p.y < V.H * 0.58 ? V.H * 0.76 : V.H * 0.4, px = Math.min(V.W * 0.56, V.H * 0.3), k = calm ? 1 : 0.55 + 0.45 * spring(q * 2.4); X.save(); X.translate(V.W / 2, y); X.scale(k, k); T(String(3 - n), 0, 0, px, f.ink, clamp(q * 8, 0, 1) * clamp((1 - q) * 5, 0, 1)); X.restore();
    X.strokeStyle = f.you; X.lineCap = 'round'; const left = 1 - count / (STEP * 3); X.globalAlpha = ease(tt / 0.4); ring(g.p.x, g.p.y, lerp(60, 30, ease(count / 0.5)), 5, -Math.PI / 2, -Math.PI / 2 + TAU * left); X.globalAlpha = 1;
  }

  // ---------- settings ----------
  function toggle(id, s, y, h, c, i, B) {
    const k = say3(c), pad = 22 * u(), l = B.l + pad, e = at(i), w = 84 * u(), th = 48 * u(), x = B.r - pad - w / 2, v = knob(id), yy = y + e.y; X.save(); X.globalAlpha *= e.a; T(s, l, yy, size('Vibration', 29 * u(), B.w - pad * 2 - w - 20), k, 1, 'left');
    held('t' + id, x, yy, () => { X.strokeStyle = k; X.lineWidth = 3.5; pillPath(x, yy, w - 3.5, th - 3.5); X.stroke(); if (v > 0.01) { X.save(); pillPath(x, yy, w - 1, th - 1); X.clip(); X.fillStyle = k; disc(x + (w - th) / 2, yy, Math.max(0, v) * w); X.restore(); } const kx = x + (clamp(v, -0.05, 1.05) - 0.5) * (w - th), kr = lerp(th / 2 - 12 * u(), th / 2 - 6.5 * u(), clamp(v, 0, 1)); X.fillStyle = v > 0.5 ? other(k) : k; const go_ = clamp(Math.abs(knobs[id].s) * 0.03, 0, 0.35); X.beginPath(); X.ellipse(kx, yy, kr * (1 + go_), kr * (1 - go_ * 0.5), 0, 0, TAU); X.fill(); }); X.restore(); hit('t' + id, B.x, y, B.w, h, () => flip(id));
  }
  function settings(dt) {
    const c = col(), U = u(), P = pane(), A = P.wide ? P.A : P.B, B = P.B, top = head() + backR() + 22 * U, ey = P.wide ? V.H / 2 + 60 * U : floor() - 24, hy = ey - 72 * U, row = P.wide ? Math.min((floor() - top) / 3, 118 * U) : Math.min((hy - 33 * U - 28 * U - top) / 3, 118 * U), y0 = top, box = tone(c, 0.24); header('Settings', WHITE);
    card('box', A.l, y0, A.w, row * 3, CUR(), box, 1, () => {}); [['music', 'Music'], ['sound', 'Sound'], ['buzz', 'Vibration']].forEach(([id, s], i) => toggle(id, s, y0 + row * (i + 0.5), row, box, 1 + i * 0.5, A));
    { const w2 = (B.w - 12 * U) * 0.4; pill('story', B.r - w2 / 2, hy, w2, 64 * U, { ground: c, word: 'The story', fill: tone(c, 0.3), ink: say3(tone(c, 0.3)), px: z(20) }, () => { tap(); go('tale', 1); }, 3.3); } pill('how', B.l + (B.w - 12 * U) * 0.3, hy, (B.w - 12 * U) * 0.6, 64 * U, { ground: c, word: 'How to play', fill: WHITE, ink: INK, px: z(20) }, () => { tap(); Game.start(last.x, last.y, { lesson: true }); if (cur !== 'play') go('play'); }, 3);
    // erase: quiet, and only on the second tap
    if (inn) { erase = Math.max(0, erase - dt); erased = Math.max(0, erased - dt); } const s = erased > 0 ? 'All erased' : erase > 0 ? 'Tap again to erase' : 'Erase everything', p = z(15), hot = erase > 0;
    pill('erase', B.x, ey, wide('Tap again to erase', p) + 44 * U, 40 * U, { ground: c, word: s, px: p, flat: 1, fill: hot ? tone(c, 0.25) : c, part: hot ? erase / 3.2 : 0, part_: tone(c, 0.5), ink: WHITE }, () => { if (erased > 0) return; if (erase > 0) { erase = 0; erased = 2.4; Object.assign(S, { runs: 0, orbs: 0, use: {}, fresh: null, scores: { easy: [], medium: [], hard: [] }, taught: false, school: false, coins: 0, gifts: 0, hearts: 0, armour: 0, finds: {}, sets: {}, place: 'field', pals: ['dot'], pal: 'dot', up: Object.fromEntries(PKEYS.map(k => [k, [0, 0, 0]])), lv: Object.fromEntries(KEYS.map(k => [k, 0])), met: {}, lvl: {} }); keep(); Snd.fx('toggle', false); buzz('soft'); } else { erase = 3.2; tap(); } }, 3.6);
  }

  // ---------- top scores ----------
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], date = d => { const a = new Date(d), n = new Date(); return a.getFullYear() === n.getFullYear() ? a.getDate() + ' ' + MON[a.getMonth()] : MON[a.getMonth()] + ' ' + a.getFullYear(); };
  const scoresL = () => { const P = pane(), h = modeH(), q = P.wide ? P.A : P.B, y = head() + backR() + 18 * u() + h / 2; return { P, mode: { x: q.x, y, w: q.w }, top: y + h / 2 + 8 * u() }; };
  /** The best one as large as it goes, the others as a quiet list. */
  function scores() {
    const L = scoresL(), A = L.P.A, B = L.P.B, wd = L.P.wide, U = u(), W = V.W, list = S.scores[S.mode], top = L.top, bot = floor(), q = calm ? 1 : ease(bestA.t / 0.3), sh = bestA.t < 0.3 && bestA.m ? bestA.d * (1 - q) * 46 : 0, e = at(1.6); header('Top scores', WHITE);
    if (!list.length) { const c = col(), y = wd ? V.H / 2 + 20 * U : dockY(), px_ = wd ? B.x : W / 2, cy = wd ? (top + bot) / 2 - 24 * U : (top + y - PR()) / 2 - 20 * U, r = wd ? (bot - top) * 0.22 : Math.min(W * 0.2, (y - PR() - top) * 0.2); X.save(); X.globalAlpha *= e.a; body(me(), A.x + sh, cy, r * e.k, { ly: 0.8 }); T('No score yet', A.x + sh, cy + r * 1.3 + 32 * U, size('No score yet', 34 * U, A.w), WHITE); X.restore(); playDot(px_, y, PR(), c, at(2.4)); hit('first', W / 2, (top + V.H) / 2, W, V.H - top, null, { down: 1 }); return; }
    const n = list.length - 1, y1 = wd ? head() - backR() : top, rest = bot - y1, bh = wd ? 0 : clamp(rest * 0.3, 96 * U, 230 * U), row = clamp((rest - bh - 16 * U) / 9, 23, 54 * U), b = list[0], s = points(b.s), lv = S.lvl[S.mode], px = Math.min(size(s, 400, A.w), wd ? 120 * U : bh * 0.6), cy = wd ? (top + bot) / 2 - 10 * U : top + bh * 0.44, under = lv > 1 ? 'Most beaten in one run: ' + (lv - 1) : b.d ? date(b.d) : ''; T(s, A.x + sh, cy + e.y, px, WHITE, e.a); if (under) T(under, A.x + sh * 0.7, cy + px * 0.5 + 16 * U + e.y, z(18), WHITE, e.a); if (!n) return;
    const box = tone(col(), 0.24), l = B.l + 22 * U, r = B.r - 22 * U, k = say3(box); card('list', B.l, y1 + bh, B.w, row * n + 16 * U, CUR(), box, 2, (x, y0) => list.slice(1).forEach((o, i) => { const y = y0 + 8 * U + row * (i + 0.5), p = Math.min(z(20), row * 0.62), ps = Math.max(13, Math.min(z(15), row * 0.5)); T(String(i + 2), l, y, ps, k, 0.75, 'left'); T(points(o.s), l + 40 * U + sh * (1 + i * 0.12), y, p, k, 1, 'left'); if (o.d) T(date(o.d), r, y, ps, k, 0.75, 'right'); }));
  }

  // ---------- the boosts: one large on its stage, all twelve below like things on a shelf ----------
  const NIGHT = '#2c2275', HEROES = 6, chosen = () => pick && ORBS[pick] ? pick : S.fresh && have(S.fresh) ? S.fresh : KEYS.filter(have).pop() || KEYS[0];
  /* The page of one boost. From below: the button that buys the next step, the five steps with what they bring, the seconds, what it does, its name between two arrows, and the stage on which it plays. Landscape: the stage on the left, the rest on the right. */
  const boostL = () => { const U = u(), m = M(), P = pane(), W = P.wide, o = { m, P, A: P.A, B: P.B, N: P.B, top: head() + backR() + 8 * U }; o.bh = Math.max(48, 62 * U); o.btn = floor() - o.bh / 2; o.get = o.btn - o.bh / 2 - 26 * U; o.bar = o.get - 26 * U; o.sec = o.bar - 42 * U; o.say = o.sec - 42 * U; o.name = o.say - 46 * U; o.bot = W ? floor() : o.name - 42 * U; o.cy = (o.top + o.bot) / 2; o.r = Math.min(P.A.w * 0.27, 200 * U, (o.bot - o.top) * 0.3); if (W) { const d = Math.max(0, (o.name - 34 * U - head() - backR()) * 0.4); for (const q of ['get', 'bar', 'sec', 'say', 'name', 'btn']) o[q] -= d; } return o; };
  let seenNew = null;
  /** How long it lasts now and with the next step, and whether you can be hit meanwhile. A new step: the new seconds jump into the place of the old ones. */
  const secS = v => (Math.round(v * 10) / 10) + ' s', lvOf = k => S.lv[k] || 0; let stepT = 9, stepK = null, stepWas = 0;
  function seconds(k, L, y, bg, c, ok) {
    const U = u(), O = ORBS[k], n = lvOf(k), px = z(25), gold = near(bg, GOLD) ? WHITE : GOLD, fresh = stepK === k && !calm ? clamp((stepT - 0.2) / 0.3, 0, 1) : 1, now = secS(lastsFor(k, n)), next = n < 5 && ok ? secS(lastsFor(k, n + 1)) : '', x0 = L.B.l, wa = wide(now, px), pop = fresh < 1 ? spring(fresh) : 1;
    X.save(); X.translate(x0 + wa / 2, y); X.scale(0.5 + 0.5 * pop, 0.5 + 0.5 * pop); T(now, 0, 0, px, fresh < 1 ? gold : c, fresh > 0 ? 1 : 0); X.restore(); if (fresh <= 0) T(secS(lastsFor(k, n - 1)), x0 + wa / 2, y, px, c);
    if (next) { const x1 = x0 + wa + 17 * U, a = clamp(fresh * 1.6 - 0.6, 0, 1); X.save(); X.globalAlpha *= a; X.strokeStyle = gold; X.lineCap = X.lineJoin = 'round'; X.lineWidth = 3.4 * U; X.beginPath(); X.moveTo(x1 - 3 * U, y - 6 * U); X.lineTo(x1 + 3.4 * U, y); X.lineTo(x1 - 3 * U, y + 6 * U); X.stroke(); T(next, x1 + 17 * U, y, px, gold, 1, 'left'); X.restore(); }
    { const s = O.safe ? 'You are safe' : 'You can be hit', p = z(14), x = L.B.r - wide(s, p), q = 8 * U, x2 = x - q - 8 * U; T(s, x, y, p, c, 1, 'left'); X.strokeStyle = X.fillStyle = c; X.lineJoin = 'round'; X.lineWidth = 2.2 * U; X.beginPath(); X.moveTo(x2, y - q * 1.1); X.quadraticCurveTo(x2 + q * 0.5, y - q * 0.75, x2 + q * 0.95, y - q * 0.7); X.quadraticCurveTo(x2 + q, y + q * 0.6, x2, y + q * 1.1); X.quadraticCurveTo(x2 - q, y + q * 0.6, x2 - q * 0.95, y - q * 0.7); X.quadraticCurveTo(x2 - q * 0.5, y - q * 0.75, x2, y - q * 1.1); X.closePath(); if (O.safe) X.fill(); else X.stroke(); }
  }
  /** The five steps of a boost. The third and the fifth are taller: there it also gets stronger, and below stands how. */
  function steps(k, L, dy, bg, c, ok) {
    const U = u(), n = lvOf(k), g = 5 * U, sw = (L.B.w - g * 4) / 5, gold = near(bg, GOLD) ? WHITE : GOLD, can = ok && n < 5 && LVCOST[n] <= S.coins, v = pr.lv ? pr.lv.v : 0, mine_ = stepK === k && !calm, hitT = mine_ ? stepT - 0.2 : 9;
    for (let j = 0; j < 5; j++) {
      const x = L.B.l + sw / 2 + j * (sw + g), strong = j === 2 || j === 4, sh = (strong ? 26 : 17) * U, y = L.bar + dy, new_ = mine_ && j === n - 1 && stepT < 1.2, lag = hitT - (n - 1 - j) * 0.04, wob = j < n && lag > 0 && lag < 0.6 ? Math.exp(-lag * 9) * Math.sin(lag * 30) * (new_ ? 1 : 0.4) : 0; fillPill(x, y, sw, sh, tone(bg, 0.28));
      const full = j < n && !(new_ && hitT < 0); if (full) { const q = new_ ? clamp(hitT / 0.12, 0, 1) : 1; X.save(); X.translate(x, y); X.scale(q * (1 + wob * 0.12), (0.5 + 0.5 * q) * (1 + wob * 0.5)); fillPill(0, 0, sw, sh, new_ && hitT < 0.14 ? WHITE : gold); X.restore(); } else if (j === n && can && v > 0.02) { X.save(); X.globalAlpha *= 0.5 * clamp(v, 0, 1); fillPill(x, y, sw, sh, gold); X.restore(); }
      if (strong) { X.save(); X.fillStyle = full ? mix(bg, INK, 0.25) : c; X.globalAlpha *= full ? 1 : 0.8; star(x, y, 8.5 * U); X.restore(); const s = ORBS[k].more[j === 2 ? 0 : 1], p = z(13.5), pop = new_ && hitT > 0 && hitT < 0.5 ? 1 + 0.16 * Math.sin(hitT / 0.5 * Math.PI) : 1, last_ = wide(ORBS[k].more[1], p), tx = j === 4 ? L.B.r - last_ / 2 : Math.min(x, L.B.r - last_ - 12 * U - wide(s, p) / 2); X.save(); X.translate(tx, L.get + dy); X.scale(pop, pop); T(s, 0, 0, p, full ? gold : c, full || j === (n < 3 ? 2 : 4) ? 1 : 0.62); X.restore(); }
      if (testApp && ok) hit('lv' + j, x, L.bar, sw, 40 * U, () => { tap(); S.lv[k] = lvOf(k) === j + 1 ? j : j + 1; stepK = null; still(); keep(); }); /* in the test app a touch on a step takes it back, so that buying can be tried */
    }
  }
  /** Buys the next step: the coins fly into it, it falls into place, the seconds jump, and the boost shows what it can do now. */
  function buyStep(k, L) {
    const q = Game.stepFor(k), w = walletAt(); if (!q || !Game.buy(q)) { nope(); return; } const n = q.i, strong = n === 2 || n === 4, U = u(), sw = (L.B.w - 20 * U) / 5; stepT = 0; stepK = k; still(); restT = -0.9; const x = L.B.l + sw / 2 + n * (sw + 5 * U);
    fly(strong ? 10 : 6, w.x, w.y, x, L.bar, { d: 0.26, gap: 0.028 }); Snd.fx(strong ? 'buy' : 'step', n + 2); if (n === 4) Snd.fx('grow', 3); buzz(strong ? 'buy' : 'step');
  }
  /** How far you are with one that is still closed: how many boosts you must take until it opens. */
  const wayTo = k => { const need = ORBS[k].need, was = Math.max(0, ...KEYS.map(o => ORBS[o].need).filter(o => o < need)); return clamp((S.orbs - was) / (need - was), 0, 1); };
  /** All of them on one page, like the characters: one on the stage, the others three in a row on a ground that you move with the finger. */
  function boosts(dt) {
    CAST = KEYS; const L = castL(), U = u(), k = chosen(), O = ORBS[k], ok = have(k), bg = tint(k), c = say3(bg), e = at(0.6), t = calm ? 0 : V.t, cx = L.hx, light = near(bg, GOLD), gold = light ? WHITE : GOLD;
    if (inn) { turnT += dt; rolling(dt, L); landT += dt; homeT += dt; poke.t += dt; for (const f of air) { f.t += dt; if (f.t >= f.pre + HOP) { f.done = 1; if (f.up) { landT = 0; Snd.fx('land', {}); buzz('land'); } else { homeT = 0; homeK = f.k; } } } if (air.some(f => f.done)) air = air.filter(f => !f.done); }
    X.save(); X.beginPath(); X.rect(L.P.wide ? L.B.l - L.m : -V.W, L.grid, V.W * 3, L.h); X.clip();
    KEYS.forEach((p, i) => {
      const q = place(L, i), y0 = q.y - L.r * 1.38; if (!(y0 < V.H && y0 + L.row > L.grid)) return; const h0 = Math.max(L.grid, y0), h1 = Math.min(V.H, y0 + L.row); if (h1 - h0 > 30 * U) hit('o' + p, q.x, (h0 + h1) / 2, L.cw, h1 - h0, () => show(p));
      const e = at(1 + (i % COLN + Math.floor((y0 - L.grid) / L.row)) * 0.5), own = have(p), gone_ = p === k || air.some(f => f.k === p), v = clamp(pr['o' + p] ? pr['o' + p].v : 0, -0.3, 1), r1 = cellR(L, p), r = r1 * (0.7 + 0.3 * e.k), ly = q.foot + 19 * U, px = clamp(L.cw * 0.132, 14, 19 * U), foot = q.foot - L.r * 0.08; X.save(); X.globalAlpha *= e.a;
      if (gone_) { ground_(q.x, foot + 2 * U, r1, bg, 1); X.save(); X.globalAlpha *= 0.9; boost(p, q.x, foot - r1, r1, ...(own ? [tone2(bg, 0.3), tone2(bg, 0.42)] : [tone(bg, 0.34), tone(bg, 0.2)])); X.restore(); tick(q.x + r1 * 0.82, foot - r1 * 0.1, 12.5 * U); }
      else { const soft = homeK === p && homeT < 0.6 && !calm ? Math.exp(-homeT * 9) * Math.cos(homeT * 25) * 0.9 : 0, bob = own ? Math.sin(t * 1.5 + i * 1.3) * 2 * U : 0; ground_(q.x, foot + 2 * U, r, bg, 1); squash(q.x, foot, v + soft, () => boost(p, q.x, foot - r + Math.min(0, bob), r, ...(own ? [] : [tone(bg, 0.34), tone(bg, 0.2)]))); }
      if (own) { const s = ORBS[p].name, n = lvOf(p); T(s, q.x, ly, size(s, px, L.cw - 8), c); /* five small dots: its steps */ for (let j = 0; j < 5; j++) { X.fillStyle = j < n ? gold : tone(bg, 0.3); disc(q.x + (j - 2) * 9.5 * U, ly + 15.5 * U, (j < n ? 3.1 : 2.5) * U); } }
      else { const s = 'Take ' + (ORBS[p].need - S.orbs), w = L.cw * 0.6, f = wayTo(p); T(s, q.x, ly, size(s, px, L.cw - 8), c, 0.85); fillPill(q.x, ly + 15.5 * U, w, 5.5 * U, tone(bg, 0.3)); if (f > 0.03) fillPill(q.x - w / 2 + w * f / 2, ly + 15.5 * U, Math.max(5.5 * U, w * f), 5.5 * U, gold); }
      if (p === S.fresh && p !== seenNew && own) { const p2 = z(13.5); fillPill(q.x + r1 * 0.7, foot - r1 * 1.85, wide('New', p2) + 16 * U, 22 * U, WHITE); T('New', q.x + r1 * 0.7, foot - r1 * 1.85, p2, INK); } X.restore();
    });
    X.restore(); edges(L, bg); const f0 = air.find(f => f.k === k && f.up), a1 = X.globalAlpha; for (const f of air) if (f !== f0) jumper(f, L, bg);
    { const q = Game.stepFor(k), can = ok && q && q.of <= S.coins, left = O.need - S.orbs, o = { ground: bg, px: z(22) }; if (ok) Object.assign(o, { word: can ? 'Upgrade' : 'Open', fill: can && !light ? GOLD : WHITE, ink: INK, go: 1 }); else Object.assign(o, { word: left === 1 ? 'Take one more boost' : 'Take ' + left + ' more boosts', fill: tone(bg, 0.22), part: wayTo(k), part_: tone(bg, 0.42), ink: say3(tone(bg, 0.3)), px: z(18) });
      pill('more', L.nx, L.btn, Math.min(L.nw, (ok ? 210 : 290) * U), L.bh, o, () => { tap(); go('orb'); }, 1.3); const e1 = at(1), a = calm ? 1 : clamp((turnT - 0.16) / 0.2, 0, 1), dy = (1 - spring(a)) * 16 * U; T(O.name, L.nx, L.name + e1.y + dy, size(O.name, 54 * U, L.nw), c, e1.a * clamp(a * 2, 0, 1)); }
    header('Boosts', c, 130 * U); wallet(c, e.a);
    if (f0) { const h = jumper(f0, L, bg); if (inn) stood = { x: h.x, y: h.y, r: h.r }; }
    else { const v = clamp(pr.big ? pr.big.v : 0, -0.3, 1), dip = landT < 0.7 && !calm ? Math.exp(-landT * 7.5) * Math.cos(landT * 23) : 0, pt = calm ? 9 : poke.t, pj = pt < 0.4 ? Math.sin(clamp(pt / 0.4, 0, 1) * Math.PI) * 0.26 : 0, pd = pt < 0.4 ? -pj * 0.6 : pt < 1 ? Math.exp(-(pt - 0.4) * 9) * Math.cos((pt - 0.4) * 25) * 0.6 : 0; let r = heroR(L, k) * (inn ? 0.75 + 0.25 * e.k : e.k), x = cx, y = L.foot - r + e.y - Math.max(0, Math.sin(t * 1.8)) * 4 * U, al = e.a;
      if (inn && carry) { const j = carried(x, y, r); x = j.x; y = j.y; r = j.r; al = 1; } X.globalAlpha = a1 * al; ground_(x, L.foot + 3 * U, r * (0.92 - pj * 0.5), bg, clamp(1.3 - Math.abs(y + r - L.foot) / L.R, 0, 1)); if (landT < 0.4 && !calm) dust(cx, L.foot, L.R, landT / 0.4, bg); if (cur !== 'orb') squash(x, y + r - pj * r, v + dip + pd, () => large(k, x, y - pj * r, r, L.R)); X.globalAlpha = a1; if (inn) stood = { x, y, r }; }
    hit('big', cx, (L.top + L.bot) / 2, L.side ? L.B.w * 0.46 : L.A.w * 0.62, L.bot - L.top, poked);
  }
  /** One boost: its stage, on which it plays by itself, its name between the arrows, and its five steps. */
  function boostPage(dt) {
    CAST = KEYS; const L = boostL(), U = u(), W = V.W, cx = L.A.x, go1 = away_(), far = Math.min(1, Math.abs(pg.off)), k = chosen(), O = ORBS[k], ok = have(k), bg = tint(k), c = say3(bg), e = at(0.6), slide = pg.off * stepW(); if (inn) { turnT += dt; restT += dt; stepT += dt; }
    if (far > 0.01 || pg.on) { if (demo) still(); restT = Math.min(restT, 0.3); } const sz = clamp((L.bot - L.top) / 400, 0.6, 1.12), ZZ = Demo.ZOOM * sz, stage = { x: cx, y: L.cy, w: Math.min(L.A.w, L.B.w * 1.15), h: L.bot - L.top, r: CUR() * 1.2 }, small = ok ? running(dt, 1.0) : 0, joy = stepK === k && stepT > 0.2 && stepT < 1 && !calm ? Math.exp(-(stepT - 0.2) * 5) * Math.sin((stepT - 0.2) * 15) : 0; let D = null;
    /* the stage is always there, a little darker than the page, and it glides away with a swipe */ { const a = e.a * go1 * (inn && carry ? clamp(tt / GLIDE, 0, 1) : 1); if (a > 0.01) { X.save(); X.globalAlpha *= a; X.fillStyle = tone(bg, 0.13); X.beginPath(); X.roundRect(stage.x - stage.w / 2 + slide * 0.5, stage.y - stage.h / 2, stage.w, stage.h, stage.r); X.fill(); X.restore(); } }
    if (demo && inn && ok) { D = scene('orb', k, L.top, L.bot, null, bg, demoT > 0.26 ? dt : 0, small > 0.97 ? 1 : 0, small > 0.97 ? 1 : 0, sz, stage, small); demoLen = D.end + 0.26; }
    if (small < 0.02) for (const d of [-1, 1]) { const n = KEYS[KEYS.indexOf(k) + d], q = d + pg.off; if (!n || Math.abs(q) > 1.5 || cur === 'orbs') continue; const r = L.r * lerp(1, SMALL, Math.min(1, Math.abs(q))) * 0.8; X.save(); X.globalAlpha *= e.a * clamp(far * 6, 0, 1); boost(n, cx + q * stepW(), L.cy + L.r * 0.8 - r, r, ...(have(n) ? [] : [tone(bg, 0.42), tone(bg, 0.2)])); X.restore(); }
    if (small <= 0.97) { const v = clamp(pr.try ? pr.try.v : 0, -0.3, 1), t = calm ? 0 : V.t; let x = cx + slide, y = L.cy + Math.sin(t * 1.8) * 5 * U + e.y, r = L.r * (inn ? 0.8 + 0.2 * e.k : e.k) * lerp(1, SMALL, far), al = e.a; if (inn && carry) { const j = carried(x, y, r); x = j.x; y = j.y; r = j.r; al = 1; } else if (cur === 'orbs') al = 0; if (D && small > 0) { const q = D.D.at[0] && D.g.orbs[0], g = q || D.g.p; x = lerp(x, cx + (g.x - W / 2) * ZZ, small); y = lerp(y, L.cy + (g.y - L.cy) * ZZ, small); r = lerp(r, (q ? 26 : 12) * ZZ, small); } if (inn && !small) stood = { x, y, r };
      X.save(); X.globalAlpha *= al * (D && !D.g.orbs.length ? clamp(1.4 - small * 1.6, 0, 1) : 1); if (small < 0.5) ground_(x, L.cy + L.r * 1.3 + e.y, r * 0.8, tone(bg, 0.13), 1 - small * 2); squash(x, y + r, v - joy * 0.9, () => boost(k, x, y - Math.max(0, joy) * 14 * U, r * (1 + 0.1 * Math.max(0, joy)), ...(ok ? [] : [tone(bg, 0.42), tone(bg, 0.2)]))); X.restore(); }
    hit('try', cx, L.cy, stage.w, stage.h, () => { if (!ok) { tap(); nope(); return; } playPause(); }); if (ok && far < 0.02) marks(stage, dt, e.a * (inn && carry ? 0 : 1));
    const e1 = at(1), left = O.need - S.orbs, fresh = stepK === k && stepT > 0.2 && stepT < 2.4, s = ok && fresh ? lvOf(k) === 5 ? 'As strong as it gets' : lvOf(k) === 3 ? 'Longer, and stronger' : 'It lasts longer' : O.say; X.save(); X.globalAlpha *= go1; X.translate(ok ? 0 : shake(), 0); T(O.name, L.B.x + slide * 0.8, L.name + e1.y, size(O.name, 56 * U, nameW(L.N)), c, e1.a); say2(s, L.B.x + slide * 0.6, L.say + e1.y, z(18), L.B.w, c, e1.a); X.restore();
    const q = Game.stepFor(k), can = q && q.of <= S.coins, lv = lvOf(k), light = near(bg, GOLD), more = lv === 2 || lv === 4; X.save(); X.globalAlpha *= go1 * e1.a * (ok ? 1 : 0.5); seconds(k, L, L.sec + e1.y, bg, c, ok); steps(k, L, e1.y, bg, c, ok); X.restore();
    const o = { ground: bg, px: z(22) }, dim = tone(bg, 0.26); if (!ok) Object.assign(o, { word: left === 1 ? 'Take one more boost' : 'Take ' + left + ' more boosts', fill: dim, part: wayTo(k), part_: tone(bg, 0.5), ink: say3(tone(bg, 0.32)), px: z(19) }); else if (!q) Object.assign(o, { word: 'Max', fill: dim, ink: say3(dim) }); else if (can) Object.assign(o, { word: more ? 'Longer, stronger' : 'Longer', price: q.of, fill: light ? WHITE : GOLD, ink: INK }); else Object.assign(o, { word: points(q.of - S.coins) + ' more', coin: 1, fill: dim, part: S.coins / q.of, part_: tone(bg, 0.5), ink: say3(tone(bg, 0.32)), px: z(19) });
    X.save(); X.translate(q && !can ? shake() : 0, 0); pill('lv', L.B.x, L.btn, L.B.w, L.bh, o, () => { if (!q) { tap(); return; } buyStep(k, L); }, 1.6); X.restore();
    arrows(L.N, L.name, WHITE, e.a); slideHand(cx, L.cy + L.r * 1.05); header('', c); wallet(c, e.a);
  }

  // ---------- the places: one large round picture, and on its rim the six treasures that open it ----------
  const FIND = id => FINDS.find(f => f.id === id), got = id => !!(S.finds && S.finds[id]), fullSet = q => FINDS.every(f => f.set !== q || got(f.id)), setOf = q => FINDS.filter(f => f.set === q), found = () => FINDS.filter(f => got(f.id)).length;
  /** The last one you found. */
  const newest = () => Object.keys(S.finds || {}).filter(id => got(id) && FIND(id)).pop() || null;
  const PLBG = { field: '#0a8a68', sea: '#0b5fae', storm: '#4b3bb4', lava: '#e8622a', space: '#2c1d66', frost: '#3b93cc', wild: '#0a5a4c', dune: '#d67a22' }, plbg = k => PLACES[k].bg || PLBG[k] || '#0c9f78', placeNow = () => PLACES[S.place] && Game.placeOpen(S.place) ? S.place : 'field';
  /** The closed place you are nearest to: the one with the most treasures found. */
  const nextPlace = () => { let b = null, m = -1; for (const k of PLKEYS) { if (Game.placeOpen(k)) continue; const n = setOf(PLACES[k].set).filter(f => got(f.id)).length; if (n > m) { m = n; b = k; } } return b; };
  let atPlace = null, pickF = null, joyT = -1, pickT = 9, needT = 9; // pickF: the treasure you touched. joyT: since when a place opens in front of you
  const onPlace = () => PLACES[atPlace] ? atPlace : 'field', firstPlace = () => PLKEYS.find(k => PLACES[k].set && fullSet(PLACES[k].set) && !S.met['set' + PLACES[k].set]) || (placeNow() !== 'field' ? placeNow() : nextPlace() || 'field');
  // ---------- the places as small worlds: each one whole, painted once, with your character on top and one thing that moves ----------
  /* A world is one picture (its ball, what stands on it, the light), and on it a few stamps that move. All in units of its radius. BIG: its ball, against the others, so that all of them look equally large. */
  const BIG = { field: 1, sea: 1, storm: 0.98, lava: 1, space: 0.8, frost: 0.98, wild: 0.98, dune: 0.98 };
  const radial = (x0, y0, r0, x1, y1, r1, ...c) => { const g = X.createRadialGradient(x0, y0, r0, x1, y1, r1); c.forEach((v, i) => g.addColorStop(i / (c.length - 1), v)); return g; }, down_ = (y0, y1, ...c) => { const g = X.createLinearGradient(0, y0, 0, y1); c.forEach((v, i) => g.addColorStop(i / (c.length - 1), v)); return g; };
  const el = (x, y, a, b, r = 0) => { X.beginPath(); X.ellipse(x, y, a, b, r, 0, TAU); X.fill(); }, stand = (a, f, s = 1) => { X.save(); X.rotate(a); X.translate(0, -0.975); X.scale(s, s); f(); X.restore(); }, shape_ = (...p) => { X.beginPath(); p.forEach(q => q.length === 2 ? (q === p[0] ? X.moveTo(...q) : X.lineTo(...q)) : q.length === 4 ? X.quadraticCurveTo(...q) : X.bezierCurveTo(...q)); X.closePath(); X.fill(); };
  const inBall = f => { X.save(); X.beginPath(); X.arc(0, 0, 1, 0, TAU); X.clip(); f(); X.restore(); };
  /** The light on a ball: bright above on the left, darker to the lower right, a thin glow on the lower edge. */
  const lit_ = (dark = 'rgba(24,8,70,.42)', d0 = 'rgba(24,8,70,0)') => { X.fillStyle = radial(-0.34, -0.42, 0.3, -0.12, -0.14, 1.2, d0, d0, dark); disc(0, 0, 1.002); X.fillStyle = radial(-0.4, -0.5, 0, -0.4, -0.5, 0.62, 'rgba(255,255,255,.5)', 'rgba(255,255,255,.14)', 'rgba(255,255,255,0)'); disc(0, 0, 1); };
  const PAINT = {
    field() {
      const tree = (c, d, e) => () => { X.fillStyle = '#9a6240'; X.beginPath(); X.roundRect(-0.032, -0.18, 0.064, 0.24, 0.03); X.fill(); X.fillStyle = radial(-0.06, -0.36, 0.02, 0, -0.28, 0.2, e, c, d); disc(0, -0.28, 0.17); }, fir = () => { X.fillStyle = '#8a5638'; X.fillRect(-0.03, -0.06, 0.06, 0.14); X.lineJoin = 'round'; X.lineWidth = 0.05; for (const [y, w, h, c, d] of [[-0.05, 0.15, 0.2, '#4cc98a', '#27a06d'], [-0.17, 0.12, 0.18, '#6bdc9b', '#35b37a'], [-0.28, 0.08, 0.15, '#9cf0b4', '#52c98a']]) { X.fillStyle = X.strokeStyle = down_(y - h, y, c, d); X.beginPath(); X.moveTo(0, y - h); X.lineTo(w, y); X.lineTo(-w, y); X.closePath(); X.fill(); X.stroke(); } };
      stand(-0.62, tree('#6bdc84', '#2fa46c', '#c4f7a4'), 1.12); stand(-0.98, fir, 0.92); stand(-1.25, tree('#7ee38c', '#2fa46c', '#d0f9ac'), 0.62); stand(1.12, tree('#6bdc84', '#2fa46c', '#c4f7a4'), 0.8);
      stand(0.7, () => { X.fillStyle = down_(-0.24, 0.05, '#fffaf0', '#f0d9c4'); X.beginPath(); X.roundRect(-0.15, -0.2, 0.3, 0.28, 0.02); X.fill(); X.fillStyle = '#d8372e'; X.fillRect(0.06, -0.4, 0.06, 0.16); X.fillStyle = down_(-0.4, -0.17, '#ff7a5c', '#e23c33'); shape_([-0.21, -0.17], [-0.2, -0.2], [-0.02, -0.38], [0, -0.4, 0.02, -0.38], [0.2, -0.2], [0.23, -0.17, 0.2, -0.165], [-0.2, -0.165]); X.fillStyle = '#7a4a36'; X.beginPath(); X.roundRect(-0.045, -0.1, 0.09, 0.16, [0.045, 0.045, 0, 0]); X.fill(); }, 1.02);
      X.fillStyle = '#7fdd7e'; disc(0, 0, 1); inBall(() => { X.fillStyle = '#93e787'; shape_([-1.1, -1.1], [1.1, -1.1], [1.1, -0.35], [0.5, -0.62, -0.05, -0.28], [-0.6, 0.02, -1.1, -0.2]); X.fillStyle = down_(-0.3, 0.7, '#6fd579', '#4fbd70'); shape_([-1.1, 0.02], [-0.55, -0.26, 0.05, 0.1], [0.55, 0.36, 1.1, 0.02], [1.1, 1.1], [-1.1, 1.1]); X.fillStyle = down_(0.2, 1, '#4cbf74', '#2f9e68'); shape_([-1.1, 0.5], [-0.4, 0.26, 0.1, 0.56], [0.6, 0.78, 1.1, 0.4], [1.1, 1.1], [-1.1, 1.1]);
        X.fillStyle = '#fff0c2'; shape_([-0.06, -1], [0.06, -1], [0.16, -0.72, -0.02, -0.5], [-0.22, -0.24, 0.14, -0.02], [0.52, 0.22, 0.12, 0.52], [-0.12, 0.72, 0.06, 1.05], [-0.42, 1.05], [-0.42, 0.66, -0.1, 0.42], [0.18, 0.2, -0.08, 0.04], [-0.42, -0.2, -0.16, -0.52], [-0.02, -0.72, -0.06, -1]);
        for (const [x, y, c] of [[0.52, -0.2, '#ffffff'], [0.64, -0.14, '#ffd75e'], [0.46, -0.08, '#ff8fb8'], [-0.6, 0.16, '#ffffff'], [-0.5, 0.24, '#ff8fb8'], [-0.7, 0.28, '#ffd75e'], [0.56, 0.62, '#ffffff'], [0.44, 0.7, '#ffd75e']]) { X.fillStyle = c; disc(x, y, 0.036); } }); lit_('rgba(8,40,70,.44)', 'rgba(8,40,70,0)');
    },
    sea() {
      X.fillStyle = radial(-0.3, -0.45, 0.1, 0, 0, 1.05, '#7fe3ff', '#2fb4f2', '#1272cf', '#0b4fa6'); disc(0, 0, 0.985);
      stand(0.44, () => { X.strokeStyle = '#9b6238'; X.lineWidth = 0.075; X.beginPath(); X.moveTo(-0.02, 0.06); X.quadraticCurveTo(0, -0.2, 0.12, -0.38); X.stroke(); X.strokeStyle = '#c58550'; X.lineWidth = 0.028; X.beginPath(); X.moveTo(-0.035, 0.02); X.quadraticCurveTo(-0.015, -0.2, 0.1, -0.37); X.stroke(); const leaf = (a, l, c, d) => { X.save(); X.translate(0.12, -0.39); X.rotate(a); X.fillStyle = down_(-0.1, 0.08, c, d); shape_([0, 0], [l * 0.45, -0.17, l, 0.05], [l * 0.5, -0.02, 0, 0.03]); X.restore(); }; leaf(-0.15, 0.4, '#3ecb7c', '#12935d'); leaf(Math.PI + 0.25, 0.4, '#2fbd70', '#12935d'); X.save(); X.translate(0.12, -0.39); X.scale(-1, 1); X.translate(-0.12, 0.39); leaf(-0.7, 0.36, '#57dd8e', '#1fa066'); leaf(0.3, 0.36, '#3ecb7c', '#12935d'); X.restore(); leaf(-0.85, 0.34, '#6be69b', '#26aa6c'); leaf(0.55, 0.32, '#3ecb7c', '#12935d'); X.fillStyle = '#8a4f2c'; disc(0.1, -0.36, 0.035); disc(0.16, -0.355, 0.032); }, 1.05);
      X.fillStyle = 'rgba(214,248,255,.95)'; shape_([-0.8, -0.62], [-0.6, -0.78, -0.55, -0.86], [0, -1.16, 0.55, -0.86], [0.66, -0.76, 0.82, -0.62], [0.62, -0.6, 0.5, -0.66], [0.28, -0.56, 0.1, -0.64], [-0.14, -0.54, -0.32, -0.65], [-0.58, -0.54, -0.8, -0.62]); X.fillStyle = down_(-1.06, -0.62, '#fff0bd', '#f6c878'); shape_([-0.68, -0.68], [-0.5, -0.88, -0.44, -0.92], [0, -1.12, 0.44, -0.92], [0.55, -0.84, 0.7, -0.68], [0.5, -0.68, 0.4, -0.73], [0.2, -0.64, 0.05, -0.71], [-0.2, -0.62, -0.36, -0.72], [-0.52, -0.64, -0.68, -0.68]); lit_('rgba(4,20,90,.4)', 'rgba(4,20,90,0)');
    },
    storm() {
      X.fillStyle = radial(-0.3, -0.45, 0.1, 0, 0, 1.05, '#e6eaff', '#b3bbf6', '#8b8ce6', '#6d68cf'); disc(0, 0, 1); inBall(() => { X.fillStyle = 'rgba(84,76,184,.4)'; for (const [x, y, a, b] of [[-0.5, 0.55, 0.3, 0.1], [0.55, 0.72, 0.26, 0.09], [0.1, 0.9, 0.3, 0.07], [0.6, 0.3, 0.2, 0.07]]) el(x, y, a, b); }); lit_('rgba(40,20,120,.36)', 'rgba(40,20,120,0)');
    },
    lava() {
      const cone = () => { X.fillStyle = down_(-0.36, 0.12, '#d05a55', '#8f2d47', '#4d1230'); shape_([-0.5, 0.16], [-0.25, 0.04, -0.165, -0.33], [0, -0.39, 0.165, -0.33], [0.25, 0.04, 0.5, 0.16]); X.fillStyle = 'rgba(255,180,140,.3)'; shape_([-0.44, 0.13], [-0.22, 0, -0.155, -0.32], [-0.09, -0.34], [-0.11, 0, -0.24, 0.13]); X.fillStyle = down_(-0.37, -0.02, '#fff08a', '#ffb52e', '#ff7a1f'); shape_([-0.165, -0.33], [0, -0.39, 0.165, -0.33], [0.18, -0.27, 0.135, -0.25], [0.1, -0.24, 0.09, -0.12], [0.055, -0.05, 0.025, -0.15], [0.01, -0.24, -0.035, -0.22], [-0.06, -0.09, -0.11, -0.2], [-0.19, -0.26, -0.165, -0.33]); }; stand(0.6, () => { X.rotate(-0.26); cone(); }, 1.05); stand(-0.84, () => { X.fillStyle = down_(-0.2, 0.08, '#c24a4f', '#5a1735'); shape_([-0.22, 0.1], [-0.15, -0.1], [-0.03, -0.17], [0.05, -0.09], [0.13, -0.12], [0.22, 0.1]); });
      const hot = radial(0, 0, 0.1, 0, 0, 1, '#ffe875', '#ffc23a', '#ffa127'); X.fillStyle = hot; disc(0, 0, 1); plates(); lit_('rgba(40,0,40,.46)', 'rgba(40,0,40,0)');
    },
    space() {
      const gem = (c, d, e) => () => { X.fillStyle = down_(-0.34, 0.06, c, d); shape_([-0.11, 0.08], [-0.095, -0.18], [0, -0.33], [0.095, -0.18], [0.11, 0.08]); X.fillStyle = e; shape_([-0.11, 0.08], [-0.095, -0.18], [0, -0.33], [-0.02, 0.08]); }, P = gem('#ff9bd6', '#e255a8', '#ffc4e8'), C = gem('#66e6e2', '#25a9b8', '#b4fbf4'); stand(-0.66, C, 0.92); stand(-0.86, P, 0.6); stand(0.68, P, 0.9); stand(0.88, C, 0.56);
      X.fillStyle = radial(-0.3, -0.45, 0.1, 0, 0, 1.05, '#d3b9ff', '#a077fa', '#6c40dc', '#4524a4'); disc(0, 0, 1); inBall(() => { for (const [x, y, r] of [[-0.52, -0.3, 0.17], [0.42, -0.5, 0.12], [0.6, 0.02, 0.18], [-0.15, -0.02, 0.1], [-0.42, 0.62, 0.2], [0.3, 0.7, 0.14], [-0.78, 0.2, 0.09]]) { X.fillStyle = '#7444dc'; el(x, y, r, r * 0.86); X.fillStyle = 'rgba(214,192,255,.55)'; X.beginPath(); X.ellipse(x, y, r, r * 0.86, 0, 0.35, 2.4); X.ellipse(x - r * 0.05, y - r * 0.14, r * 0.96, r * 0.8, 0, 2.4, 0.35, true); X.fill(); } }); lit_();
    },
  };
  /* The dark crust of Lava: round plates, and between them it glows. */
  const PLATES = [[[-0.3, -0.36], [0.1, -0.44], [0.36, -0.16], [0.24, 0.2], [-0.14, 0.28], [-0.42, 0.02]], [[-0.5, -0.92], [-0.02, -1.05], [0.06, -0.6], [-0.36, -0.52]], [[0.22, -1.1], [0.72, -0.8], [0.52, -0.34], [0.24, -0.6]], [[0.88, -0.72], [1.2, -0.1], [0.94, 0.2], [0.54, -0.02], [0.66, -0.36]], [[0.5, 0.14], [0.98, 0.36], [0.78, 0.86], [0.38, 0.62], [0.36, 0.34]], [[-0.06, 0.44], [0.22, 0.42], [0.34, 0.78], [0.22, 1.12], [-0.22, 1.1], [-0.24, 0.72]], [[-0.44, 0.2], [-0.22, 0.42], [-0.4, 0.78], [-0.5, 1.0], [-0.92, 0.62], [-0.8, 0.28]], [[-0.58, -0.5], [-0.46, -0.3], [-0.58, 0.06], [-0.98, 0.14], [-1.2, -0.2], [-0.86, -0.7]]];
  /* Their edges are broken, like the ground there. */
  const JAG = PLATES.map((P, n) => P.flatMap(([x, y], i) => { const [x1, y1] = P[(i + 1) % P.length], cut = (q, j) => { const e = (hash(n * 13 + i * 5 + j) - 0.5) * 0.17; return [lerp(x, x1, q) + (y1 - y) * e, lerp(y, y1, q) - (x1 - x) * e]; }; return [[x, y], cut(0.36, 1), cut(0.68, 2)]; })), slab = () => { X.lineJoin = 'round'; for (const P of JAG) { X.lineWidth = 0.055; X.beginPath(); P.forEach(([x, y], i) => i ? X.lineTo(x, y) : X.moveTo(x, y)); X.closePath(); X.fill(); X.stroke(); } };
  function plates() { inBall(() => { X.save(); X.translate(0, 0.022); X.fillStyle = X.strokeStyle = '#4d1230'; slab(); X.restore(); X.fillStyle = X.strokeStyle = down_(-1, 1, '#b4454c', '#8a2a44', '#5f1937'); slab(); }); }
  /* ---------- three looks for the worlds, to choose from: window.__worldStyle = 'A' painted (soft light, air, many small things), 'B' cut (faceted like a stone), 'C' quiet (few large shapes, one clean shadow). '0': the look of 4.6 ----------
     Every world is a real ball seen a little from above: what lies on it bends with it and gets narrow at its edge. Light from the upper left, a coloured night side (never black), the light of the page thrown back on the lower edge. */
  const wsty = () => ({ A: 'A', B: 'B', C: 'C', 0: '0' })[window.__worldStyle] || 'A'; /* he chose A (28 December); B and C stay only to compare */
  const WT = 0.42, WCT = Math.cos(WT), WST = Math.sin(WT), wun = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, wdot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], WL = wun([-0.5, -0.62, 0.6]);
  /** From the ball (y up, z to us) to the screen (y down) and back: wat gives the point of the ball seen at sx, sy. */
  const wsee = v => [v[0], -(v[1] * WCT - v[2] * WST), v[2] * WCT + v[1] * WST], wat = (sx, sy) => { const zs = Math.sqrt(Math.max(0, 1 - sx * sx - sy * sy)); return [sx, -sy * WCT + zs * WST, zs * WCT + sy * WST]; };
  const wpt = v => { let [x, y, z] = wsee(v); if (z < 0) { const l = Math.hypot(x, y) || 1; x /= l; y /= l; } return [x, y, z]; }, wbasis = c => { const u = wun(Math.abs(c[1]) > 0.95 ? [1, 0, 0] : [c[2], 0, -c[0]]); return [u, [c[1] * u[2] - c[2] * u[1], c[2] * u[0] - c[0] * u[2], c[0] * u[1] - c[1] * u[0]]]; };
  const wfib = (n, i) => { const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996 + 0.7; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, wmove = (c, dx, dy) => { const [u, v] = wbasis(c); return wun([0, 1, 2].map(j => c[j] + u[j] * dx + v[j] * dy)); };
  const wa = (c, a) => `rgba(${rgb(c)},${a})`, wg = (x0, y0, r0, x1, y1, r1, L) => { const g = X.createRadialGradient(x0, y0, r0, x1, y1, r1); for (const [o, c] of L) g.addColorStop(o, c); return g; };
  /** A patch lying on the ball round c, a wide (radians), its edge wobbling. sq stretches it east and west. Hidden parts lie on the edge of the ball. */
  function wcap(c, a, wob = 0.16, seed = 1, n = 30, sq = 1) {
    if (wsee(c)[2] < -Math.sin(Math.min(1.5, a * 1.4))) return false; const [u, v] = wbasis(c); X.beginPath();
    for (let i = 0; i < n; i++) { const t = i / n * TAU, r = a * (1 + wob * (0.6 * Math.sin(t * 3 + seed * 1.7) + 0.4 * Math.sin(t * 5 + seed * 3.1))), cs = Math.cos(r), sn = Math.sin(r), ct = Math.cos(t) * sq, st = Math.sin(t), [x, y] = wpt([0, 1, 2].map(j => c[j] * cs + (u[j] * ct + v[j] * st) * sn)); i ? X.lineTo(x, y) : X.moveTo(x, y); }
    X.closePath(); return true;
  }
  const wfill = (c, a, wob, seed, n, sq) => { if (wcap(c, a, wob, seed, n, sq)) X.fill(); };
  /** Everything south of the latitude la, its edge waving. */
  function wsouth(la, wob = 0, seed = 0, n = 44) {
    const P = []; for (let i = 0; i <= n; i++) { const lo = -Math.PI / 2 + i / n * Math.PI, q = la + wob * Math.sin(lo * 4 + seed) * Math.cos(lo); P.push(wpt([Math.cos(q) * Math.sin(lo), Math.sin(q), Math.cos(q) * Math.cos(lo)])); }
    X.beginPath(); if (la >= 0) X.rect(-2, -2, 4, 4); P.forEach(([x, y], i) => i ? X.lineTo(x, y) : X.moveTo(x, y)); const e = la >= 0 ? -2 : 2; X.lineTo(P[n][0], e); X.lineTo(P[0][0], e); X.closePath(); X.fill('evenodd');
  }
  /** Air round a world: a thin pale edge, stronger on the lit side. */
  const wair = (c, a) => { X.fillStyle = wg(-0.025, -0.03, 0.97, -0.025, -0.03, 1.055, [[0, wa(c, a)], [0.35, wa(c, a * 0.45)], [1, wa(c, 0)]]); disc(0, 0, 1.06); };
  /** The soft light of A: night side sh, the light of the page thrown back bo, one highlight. */
  function wlightA(sh, bo, hi = 0.4, bk = 0.5) {
    X.fillStyle = wg(-0.42, -0.5, 0, -0.42, -0.5, 1.72, [[0, wa(sh, 0)], [0.4, wa(sh, 0)], [0.6, wa(sh, 0.42)], [0.8, wa(sh, 0.8)], [1, wa(sh, 0.9)]]); disc(0, 0, 1.002);
    inBall(() => { X.fillStyle = wg(-0.13, -0.16, 0.78, -0.13, -0.16, 1.05, [[0, wa(bo, 0)], [0.6, wa(bo, 0)], [1, wa(bo, bk)]]); disc(0, 0, 1.1); });
    X.fillStyle = wg(-0.4, -0.5, 0, -0.4, -0.5, 0.62, [[0, `rgba(255,255,255,${hi})`], [0.4, `rgba(255,255,255,${hi * 0.32})`], [1, 'rgba(255,255,255,0)']]); disc(0, 0, 1);
  }
  /** The clean light of C: one flat shadow with a curved edge, a thin lit rim below, one highlight. */
  function wlightC(sh, bo, a = 0.46, hi = 0.36) {
    inBall(() => { X.fillStyle = wa(sh, a * 0.45); X.beginPath(); X.rect(-2, -2, 4, 4); X.arc(-0.36, -0.44, 1.24, 0, TAU); X.fill('evenodd'); X.fillStyle = wa(sh, a); X.beginPath(); X.rect(-2, -2, 4, 4); X.arc(-0.3, -0.38, 1.08, 0, TAU); X.fill('evenodd');
      X.fillStyle = wa(bo, 0.32); X.beginPath(); X.arc(0, 0, 1.01, 0, TAU); X.arc(-0.022, -0.028, 1.0, 0, TAU); X.fill('evenodd'); });
    X.fillStyle = wg(-0.44, -0.52, 0, -0.44, -0.52, 0.42, [[0, `rgba(255,255,255,${hi})`], [0.5, `rgba(255,255,255,${hi * 0.4})`], [1, 'rgba(255,255,255,0)']]); disc(0, 0, 1);
  }
  /** A small wood seen from above: crowns that cast a short shadow to the lower right. */
  function wwood(c, a, n, s0, C0, C1, C2, big = 1) {
    const [u, v] = wbasis(c), L = []; for (let i = 0; i < n; i++) { const q = Math.sqrt(hash(s0 + i * 2)) * a, an = hash(s0 + i * 2 + 1) * TAU, p = wun([0, 1, 2].map(j => c[j] + (u[j] * Math.cos(an) + v[j] * Math.sin(an)) * q)), s = wsee(p); if (s[2] > 0.12) L.push([s, (0.03 + 0.026 * hash(s0 + i * 7)) * big]); }
    L.sort((A, B) => A[0][1] - B[0][1]); for (const [[x, y, zz], rr] of L) { const an = Math.atan2(y, x), e = Math.max(0.45, zz); X.fillStyle = C0; X.beginPath(); X.ellipse(x + rr * 0.4, y + rr * 0.5, rr * e, rr, an, 0, TAU); X.fill(); X.fillStyle = C1; X.beginPath(); X.ellipse(x, y, rr * e, rr, an, 0, TAU); X.fill(); X.fillStyle = C2; X.beginPath(); X.ellipse(x - rr * 0.28, y - rr * 0.3, rr * e * 0.55, rr * 0.55, an, 0, TAU); X.fill(); }
  }
  /** A cloud lying over the ground: soft, its shadow to the lower right. */
  function wcloud(sx, sy, s, seed, sh, lo = '#e3ecf6', hi = '#ffffff', n = 30) {
    const c = wat(sx, sy), B = [[0, 0, 0.1], [-0.11, 0.02, 0.075], [0.11, 0.025, 0.08], [0.04, -0.05, 0.08], [-0.05, -0.035, 0.065], [0.19, 0.04, 0.05]].map(([dx, dy, a]) => [wmove(c, dx * s * (1 + 0.2 * hash(seed)), -dy * s), a * s]);
    X.fillStyle = sh; for (const [p, a] of B) wfill(wmove(p, 0.05 * s, -0.065 * s), a, 0.1, seed, n); X.fillStyle = lo; for (const [p, a] of B) wfill(p, a, 0.1, seed, n); X.fillStyle = hi; for (const [p, a] of B) wfill(wmove(p, -0.016 * s, 0.022 * s), a * 0.84, 0.1, seed, n);
  }
  const W_TH = wat(-0.3, -0.02); // where the thunder lives on Storm
  /* A crater: its floor in shadow on the side of the light, its far wall lit. */
  const wcrater = (c, a, rim, fl, lit) => { X.fillStyle = rim; wfill(c, a * 1.16, 0.08, 3); X.fillStyle = fl; wfill(c, a, 0.08, 3); X.fillStyle = lit; wfill(wmove(c, a * 0.2, -a * 0.24), a * 0.76, 0.08, 3); };
  const WCR = [[-0.42, -0.42, 0.2], [0.42, 0.05, 0.15], [-0.15, 0.48, 0.12], [0.5, -0.5, 0.07], [-0.66, 0.2, 0.08], [0.18, -0.1, 0.06], [0.2, 0.72, 0.07], [-0.5, 0.66, 0.05], [0.72, 0.36, 0.05], [-0.1, -0.72, 0.05], [-0.82, -0.12, 0.04], [0.02, 0.2, 0.035], [0.62, -0.22, 0.035], [-0.35, 0.15, 0.03], [0.35, 0.42, 0.03], [-0.25, -0.15, 0.028]];
  /** The plates of Lava: Fibonacci points on the ball, a broken polygon round each. */
  const WPL = [...Array(86)].map((_, i) => [wmove(wfib(86, i), (hash(i * 7 + 1) - 0.5) * 0.16, (hash(i * 7 + 2) - 0.5) * 0.16), 0.19 + 0.07 * hash(i * 5 + 2), i]), wplates = (k = 1, dx = 0) => { for (const [c, a, i] of WPL) wfill(dx ? wmove(c, -dx, dx) : c, a * k, 0.3, i * 3, 6 + i % 4); };
  /** Lava in C: a few long rifts, wide in the middle, thin at the ends. */
  const WRIFT = [[[-0.85, -0.2], [-0.35, 0.05], [0.0, -0.35], [0.5, -0.6], 0.05], [[-0.15, -0.14], [0.1, 0.1], [0.3, 0.3], [0.55, 0.62], 0.04], [[-0.7, 0.5], [-0.35, 0.36], [0.0, 0.5], [0.3, 0.32], 0.035], [[0.3, -0.06], [0.55, 0.0], [0.72, -0.15], [0.93, -0.1], 0.03], [[-0.5, -0.62], [-0.4, -0.45], [-0.3, -0.4], [-0.15, -0.3], 0.02]];
  function wrift(k = 1) {
    for (const [p0, p1, p2, p3, w] of WRIFT) { const L = [], N = 30; for (let i = 0; i <= N; i++) { const t = i / N, b = (a, j) => (1 - t) ** 3 * p0[j] + 3 * (1 - t) ** 2 * t * p1[j] + 3 * (1 - t) * t * t * p2[j] + t ** 3 * p3[j], x = b(0, 0), y = b(0, 1), s = wsee(wat(x, y)); L.push([x, y, s[2]]); }
      const R_ = [], Lf = []; L.forEach(([x, y, zz], i) => { const [x1, y1] = L[Math.min(N, i + 1)], [x0, y0] = L[Math.max(0, i - 1)], dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, t = i / N, ww = w * k * Math.pow(Math.sin(t * Math.PI), 0.9) * (0.55 + 0.45 * zz) * (0.6 + 0.8 * hash(i * 3 + w * 999)), jx = (hash(i * 7 + w * 500) - 0.5) * 0.03 * k; R_.push([x - dy / l * (ww + jx), y + dx / l * (ww + jx)]); Lf.push([x + dy / l * (ww - jx), y - dx / l * (ww - jx)]); });
      X.beginPath(); [...R_, ...Lf.reverse()].forEach(([x, y], i) => i ? X.lineTo(x, y) : X.moveTo(x, y)); X.closePath(); X.fill(); }
  }
  /* ---- B: the ball cut into faces. An icosahedron split three times; every face lit on its own ---- */
  const ICO = (() => { const t = (1 + Math.sqrt(5)) / 2; const V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(wun); let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (let s = 0; s < 3; s++) { const M = new Map(), mid = (a, b) => { const k = a < b ? a + ',' + b : b + ',' + a; if (!M.has(k)) { M.set(k, V.length); V.push(wun([0, 1, 2].map(i => (V[a][i] + V[b][i]) / 2))); } return M.get(k); }, G = []; for (const [a, b, c] of F) { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); G.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]); } F = G; } return { V, F }; })();
  const WN = [...Array(6)].map((_, i) => [wun([hash(i * 3 + 1) - 0.5, hash(i * 3 + 2) - 0.5, hash(i * 3 + 3) - 0.5]), 2.2 + i * 1.4, hash(i + 40) * TAU]), wnoise = (v, s = 0) => WN.reduce((a, [d, f, p], i) => a + Math.sin(wdot(v, d) * f + p + s * (i + 1.3)) / (1 + i * 0.55), 0) / 2.3;
  /** Paints the cut ball. f(v): [colour, height, glows]. only: paint just the glowing faces, in that colour. Returns the faces (seen point, colour), for trees. */
  const WCUT = new Map(); // what a cut ball looks like does not depend on its size: worked out once
  function wcut(f, dark, hiK = 0.2, only) {
    const key = f.name + dark + hiK + (only || ''), got_ = WCUT.get(key); if (got_) { for (const [C, a, b, c] of got_) { X.fillStyle = X.strokeStyle = C; X.lineWidth = 0.008; X.beginPath(); X.moveTo(a[0], a[1]); X.lineTo(b[0], b[1]); X.lineTo(c[0], c[1]); X.closePath(); X.fill(); X.stroke(); } return; } const keep_ = [];
    const H = ICO.V.map(v => f(v)[1]), P = ICO.V.map((v, i) => wsee(v.map(q => q * (1 + H[i])))), D = rgb(dark), L = [];
    for (const F of ICO.F) { const [a, b, c] = F.map(i => P[i]), m = [0, 1, 2].map(j => (a[j] + b[j] + c[j]) / 3); if (m[2] < -0.12) continue; const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; let n = wun([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]); if (wdot(n, m) < 0) n = n.map(q => -q); if (n[2] < -0.05) continue; L.push([m[2], a, b, c, n, wun(F.map(i => ICO.V[i]).reduce((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]], [0, 0, 0]))]); }
    L.sort((A, B) => A[0] - B[0]); X.lineJoin = 'round';
    for (const [, a, b, c, n, cv] of L) { const [col, , glow] = f(cv), jt = 0.96 + 0.08 * hash(Math.round((cv[0] * 7.1 + cv[1] * 13.3 + cv[2] * 3.7) * 100)); if (only && !glow) continue; let C; if (only) C = only; else { const d = Math.max(0, wdot(n, WL)), k = glow ? 0.82 + 0.18 * d : (0.42 + 0.58 * d) * jt, q = rgb(col).map((v, i) => D[i] + (v - D[i]) * k), h = d > 0.9 ? (d - 0.9) / 0.1 * hiK : 0; C = `rgb(${q.map(v => Math.round(v + (255 - v) * h))})`; }
      X.fillStyle = X.strokeStyle = C; X.lineWidth = 0.008; X.beginPath(); X.moveTo(a[0], a[1]); X.lineTo(b[0], b[1]); X.lineTo(c[0], c[1]); X.closePath(); X.fill(); X.stroke(); keep_.push([C, a, b, c]); }
    WCUT.set(key, keep_);
  }
  const WTOPF = wun([0, WCT + WST * 0.3, -WST + WCT * 0.3]); // just in front of the top: where you stand
  const wcutF = v => { const w = v.map(q => q * 1.6), n = wnoise(w), m = wnoise(w, 3); if (n < -0.42) return [n < -0.55 ? '#3f9fe0' : '#5cbcec', 0]; return [n > 0.38 ? '#3a9f66' : n > 0.22 ? '#4fb66c' : m > 0.2 ? '#cde98c' : n > -0.1 ? '#79d27a' : '#a0e284', 0.025 + 0.05 * Math.max(0, n)]; };
  const WISL = [[WTOPF, 0.94, 1.1], [wat(-0.6, 0.3), 0.985, 0.9], [wat(0.55, -0.22), 0.99, 0.9], [wat(0.25, 0.62), 0.99, 0.8]], wcutS = v => { const n = wnoise(v, 1) * 0.6 + WISL.reduce((q, [c, e, m]) => q + m * Math.max(0, (wdot(v, c) - e) / (1 - e)), 0); if (n > 0.46) return n > 0.58 ? ['#57c97c', 0.05] : ['#ffe0a0', 0.026]; return [n > 0.3 ? '#4cc8ea' : n > -0.05 ? '#2b9fe9' : '#1c7dd8', 0]; };
  const wcutT = v => { const c = wnoise(v, 5), th = wdot(v, W_TH); if (th > 0.96) return [th > 0.985 ? '#4a3ba3' : '#6253bb', 0.055]; if (c > 0.56) return [c > 0.66 ? '#f2efff' : '#d6d1fd', 0.03 + 0.04 * c]; const b = Math.floor((v[1] + wnoise(v, 2) * 0.1 + 1) * 3.6); return [['#6e60d0', '#b2aaf6', '#5a4bc0', '#c6c0fb', '#8a80e2', '#5446b6', '#a59cf0'][b % 7], 0.01]; };
  const wcutL = v => { const a = Math.abs(wnoise(v, 1)), b = Math.abs(wnoise(v, 4)); if (a < 0.13 || b < 0.08) return [a < 0.06 || b < 0.035 ? '#ffd55a' : '#ff9a34', 0, 1]; const n = wnoise(v, 2); return [n > 0.2 ? '#7d2c4c' : n > -0.2 ? '#6a2243' : '#5a1b3b', 0.035 + 0.025 * n]; };
  const wcutP = v => { for (const [x, y, a] of WCR) { if (a < 0.06) continue; const d = Math.acos(clamp(wdot(v, wat(x, y)), -1, 1)); if (d < a) return ['#6e4fd0', -0.02]; if (d < a * 1.35) return ['#cdbafe', 0.025]; } const n = wnoise(v, 6); return [n > 0.25 ? '#ae94f6' : n > -0.2 ? '#9d80f0' : '#8f70e6', 0.008]; };
  /** The paintings of the three looks. Each in units of the ball, light from the upper left. */
  const WPAINT = {
    A: {
      field() { wair('#f0ffd8', 0.3); inBall(() => { X.fillStyle = '#86d775'; disc(0, 0, 1); for (let i = 0; i < 30; i++) { X.fillStyle = ['#9be27c', '#a6e687', '#78ce6c', '#c3eb8e', '#8fdc78'][i % 5]; wfill(wfib(30, i), 0.2 + 0.13 * hash(i + 3), 0.24, i); }
          for (const [x, y, a] of [[0.12, 0.22, 0.13], [-0.72, 0.12, 0.08]]) { const c = wat(x, y); X.fillStyle = 'rgba(226,244,176,.5)'; wfill(c, a * 1.16, 0.2, 7); X.fillStyle = '#4aa8e2'; wfill(c, a, 0.2, 7); X.fillStyle = '#86d3f4'; wfill(wmove(c, -a * 0.25, a * 0.25), a * 0.42, 0.2, 9); }
          for (const [x, y, a, n, s] of [[-0.45, -0.32, 0.26, 30, 1], [0.5, 0.12, 0.2, 20, 2], [-0.3, 0.56, 0.18, 16, 3], [0.6, -0.48, 0.13, 9, 4], [0.16, 0.66, 0.1, 6, 5]]) wwood(wat(x, y), a, n, s * 31, 'rgba(20,100,70,.32)', '#3aa462', '#64c86c'); });
        wlightA('#0b4f5e', '#d4ff9e', 0.38); },
      sea() { wair('#c8f2ff', 0.36); inBall(() => { X.fillStyle = '#1d84dc'; disc(0, 0, 1); for (let i = 0; i < 22; i++) { X.fillStyle = i % 3 ? 'rgba(22,108,204,.6)' : 'rgba(52,170,240,.55)'; wfill(wfib(22, i), 0.22 + 0.16 * hash(i + 9), 0.3, i); }
          X.strokeStyle = 'rgba(214,248,255,.42)'; X.lineWidth = 0.013; for (let i = 0; i < 70; i++) { const s = wsee(wfib(70, i)); if (s[2] < 0.2) continue; const l = 0.04 * (0.4 + 0.6 * s[2]) * (0.7 + 0.6 * hash(i)); X.beginPath(); X.moveTo(s[0] - l, s[1]); X.quadraticCurveTo(s[0], s[1] - l * 0.45 * s[2], s[0] + l, s[1]); X.stroke(); }
          for (const [c, a] of [[WTOPF, 0.17], [wat(-0.62, 0.28), 0.085], [wat(0.58, -0.22), 0.06], [wat(0.3, 0.66), 0.065]]) { X.fillStyle = 'rgba(80,214,236,.5)'; wfill(c, a * 2.1, 0.25, 4); X.fillStyle = 'rgba(130,232,238,.7)'; wfill(c, a * 1.45, 0.22, 4); X.fillStyle = '#ffe3a6'; wfill(c, a * 1.06, 0.2, 4); X.fillStyle = '#58c97e'; wfill(wmove(c, -a * 0.12, a * 0.12), a * 0.72, 0.25, 6); wwood(wmove(c, -a * 0.1, a * 0.1), a * 0.5, 4, a * 999, 'rgba(10,90,80,.3)', '#2f9e66', '#5ccf7c', 0.75); } });
        wlightA('#082a78', '#86e0ff', 0.44); },
      storm() { wair('#e6e2ff', 0.32); inBall(() => { X.fillStyle = '#a59df0'; disc(0, 0, 1); [['#8f86e8', 0.72], ['#bdb6f8', 0.46], ['#7468d4', 0.2], ['#a89ff2', -0.04], ['#6457c6', -0.3], ['#9a90ea', -0.52], ['#5a4cb8', -0.76]].forEach(([c, la], i) => { X.fillStyle = c; wsouth(la, 0.07, i * 1.9); });
          for (let i = 0; i < 90; i++) { const p = wfib(90, i); X.fillStyle = i % 3 ? 'rgba(220,216,255,.4)' : 'rgba(96,84,200,.36)'; wfill(p, 0.04 + 0.06 * hash(i), 0.3, i, 18, 2.6); }
          const e = wat(0.38, 0.42); X.fillStyle = '#5a4bb5'; wfill(e, 0.2, 0.08, 2, 30, 1.6); X.fillStyle = '#8d82e2'; wfill(e, 0.14, 0.1, 3, 30, 1.6); X.fillStyle = '#cfc9ff'; wfill(wmove(e, -0.02, 0.02), 0.07, 0.15, 4, 30, 1.6); X.fillStyle = '#6a5cc6'; wfill(e, 0.025, 0, 1, 16, 1.5);
          const [tx, ty] = wsee(W_TH); wcloud(tx, ty, 1.7, 4, 'rgba(40,26,120,.42)', '#6e61ca', '#9d93ee'); wcloud(tx + 0.02, ty - 0.02, 0.9, 6, 'rgba(40,26,120,0)', '#9d93ee', '#cfc9ff'); });
        wlightA('#23156c', '#c9bcff', 0.36); },
      lava() { wair('#ffd08a', 0.3); inBall(() => { X.fillStyle = wg(-0.3, -0.4, 0, 0, 0, 1.1, [[0, '#ffe680'], [0.6, '#ffae3a'], [1, '#ff7d2a']]); disc(0, 0, 1); X.fillStyle = '#b23a42'; wplates(1); for (const [c, a, i] of WPL) { X.fillStyle = ['#6a2142', '#5e1c3c', '#74284a'][i % 3]; wfill(wmove(c, -0.008, 0.008), a * 0.9, 0.3, i * 3, 6 + i % 4); } X.fillStyle = 'rgba(150,60,90,.45)'; wplates(0.42, 0.03); });
        wlightA('#2a0628', '#ff9a5a', 0.24, 0.42); },
      space() { inBall(() => { X.fillStyle = '#9d80f0'; disc(0, 0, 1); X.fillStyle = 'rgba(122,92,222,.6)'; for (const [x, y, a, s] of [[-0.2, -0.1, 0.42, 1], [0.48, 0.5, 0.3, 2], [-0.6, 0.48, 0.22, 3]]) wfill(wat(x, y), a, 0.25, s); for (const [x, y, a] of WCR) wcrater(wat(x, y), a, '#bba4fb', '#6e4fcc', '#9e86f1');
          X.save(); X.rotate(-0.24); X.strokeStyle = 'rgba(40,18,120,.3)'; X.lineWidth = 0.09; X.beginPath(); X.ellipse(0, 0.07, 1.47, 0.38, 0, 0.1, Math.PI - 0.1); X.stroke(); X.restore(); });
        wlightA('#1c0e5e', '#b9a2ff', 0.4); },
    },
    B: {
      field() { wcut(wcutF, '#124f55'); },
      sea() { wcut(wcutS, '#0a2c74', 0.28); },
      storm() { wcut(wcutT, '#221568'); },
      lava() { wcut(wcutL, '#2a0628', 0.12); },
      space() { wcut(wcutP, '#1d0f5e'); },
    },
    C: {
      field() { inBall(() => { X.fillStyle = wg(-0.4, -0.5, 0, -0.2, -0.2, 1.2, [[0, '#b2ea86'], [1, '#86d674']]); disc(0, 0, 1); X.fillStyle = '#74cb6e'; wsouth(0.5, 0.08, 1); X.fillStyle = '#5bbc6a'; wsouth(0.05, 0.1, 2.5); X.fillStyle = '#45a866'; wsouth(-0.45, 0.09, 4);
          const l = wat(-0.42, -0.12); X.fillStyle = '#4aa8e2'; wfill(l, 0.11, 0.1, 2, 30, 1.5); X.fillStyle = '#8ad6f4'; wfill(wmove(l, -0.03, 0.025), 0.045, 0.1, 2, 20, 1.6);
          for (const [x, y, a] of [[0.46, -0.05, 0.085], [0.6, 0.08, 0.06], [0.34, 0.08, 0.055]]) { const c = wat(x, y), s = wsee(c); X.fillStyle = 'rgba(20,100,70,.3)'; X.beginPath(); X.ellipse(s[0] + a * 0.5, s[1] + a * 0.6, a * 0.9, a * 0.9 * s[2], -0.2, 0, TAU); X.fill(); X.fillStyle = '#3c9f60'; disc(s[0], s[1] - a * 0.5, a); X.fillStyle = '#5cc26a'; disc(s[0] - a * 0.25, s[1] - a * 0.78, a * 0.6); } });
        wlightC('#0d4f5a', '#e0ffb0'); },
      sea() { inBall(() => { X.fillStyle = wg(-0.4, -0.5, 0, -0.2, -0.2, 1.2, [[0, '#46b6f4'], [1, '#1d7fda']]); disc(0, 0, 1); X.fillStyle = '#1a6fcd'; wsouth(-0.3, 0.06, 1);
          X.strokeStyle = 'rgba(220,248,255,.5)'; X.lineWidth = 0.02; for (const [la, s] of [[0.22, 0.5], [-0.12, 2]]) { X.beginPath(); for (let i = 0; i <= 30; i++) { const lo = -1.0 + i / 30 * 1.6 + s * 0.1, q = la + 0.03 * Math.sin(lo * 6 + s), [x, y] = wpt([Math.cos(q) * Math.sin(lo), Math.sin(q), Math.cos(q) * Math.cos(lo)]); i ? X.lineTo(x, y) : X.moveTo(x, y); } X.stroke(); }
          const c = WTOPF; X.fillStyle = 'rgba(110,226,240,.75)'; wfill(c, 0.32, 0.12, 4); X.fillStyle = '#ffe3a6'; wfill(c, 0.21, 0.12, 4); X.fillStyle = '#5ccb7f'; wfill(wmove(c, -0.02, 0.03), 0.13, 0.15, 5); });
        wlightC('#08307e', '#a6ecff'); },
      storm() { inBall(() => { X.fillStyle = '#b4adf6'; disc(0, 0, 1); [['#a29af0', 0.55], ['#c4befa', 0.25], ['#8a80e4', -0.05], ['#a59df1', -0.32], ['#7a6fd8', -0.6]].forEach(([c, la], i) => { X.fillStyle = c; wsouth(la, 0.07, i * 2.3); });
          const e = wat(0.36, 0.42); X.fillStyle = '#6556c2'; wfill(e, 0.19, 0.05, 2, 30, 1.7); X.fillStyle = '#d3ceff'; wfill(wmove(e, -0.015, 0.02), 0.085, 0.08, 3, 30, 1.7);
          });
        wlightC('#24166e', '#d6ccff'); },
      lava() { inBall(() => { X.fillStyle = wg(-0.4, -0.5, 0, -0.2, -0.2, 1.2, [[0, '#8e3456'], [1, '#61203f']]); disc(0, 0, 1); X.fillStyle = '#ff8a2e'; wrift(1.6); X.fillStyle = '#ffd35a'; wrift(0.8); });
        wlightC('#2a0628', '#ffae6a', 0.3, 0.26); },
      space() { inBall(() => { X.fillStyle = wg(-0.4, -0.5, 0, -0.2, -0.2, 1.2, [[0, '#b39cf6'], [1, '#8768ea']]); disc(0, 0, 1); for (const [x, y, a] of WCR.slice(0, 4)) wcrater(wat(x, y), a * 1.1, '#c2aefc', '#7556d6', '#9e86f2');
          X.save(); X.rotate(-0.24); X.strokeStyle = 'rgba(40,18,120,.26)'; X.lineWidth = 0.06; X.beginPath(); X.ellipse(0, 0.06, 1.44, 0.36, 0, 0.1, Math.PI - 0.1); X.stroke(); X.restore(); });
        wlightC('#1c0e5e', '#c8b6ff'); },
    },
  };
  /* Ice, Jungle, Desert: painted like the others (A). */
  Object.assign(WPAINT.A, {
    frost() { wair('#dff5ff', 0.4); inBall(() => { X.fillStyle = '#2f8fd6'; disc(0, 0, 1); for (let i = 0; i < 20; i++) { X.fillStyle = i % 2 ? 'rgba(20,110,196,.5)' : 'rgba(90,186,240,.5)'; wfill(wfib(20, i), 0.24 + 0.14 * hash(i + 5), 0.3, i); }
        for (const [c, o] of [['#7fbfe8', 0.02], ['#f4fcff', 0]]) { X.fillStyle = c; for (const [p, a, i] of WPL) { const top = p[1]; if (i % 5 === 0 && top < 0.45 || i % 9 === 4 && top < 0.75) continue; wfill(o ? wmove(p, o, -o * 1.4) : p, a * (top > 0.5 ? 1.12 : 0.8 + 0.1 * (i % 3)), 0.24, i * 3, 6 + i % 3); } } X.fillStyle = 'rgba(196,229,248,.7)'; for (const [p, a, i] of WPL) if (i % 4 === 1 && p[1] > -0.4) wfill(wmove(p, 0.03, -0.03), a * 0.42, 0.24, i * 5, 6);
        for (const [x, y, s] of [[-0.42, -0.2, 1], [0.44, -0.36, 0.8], [0.3, 0.36, 0.9], [-0.3, 0.5, 0.65]]) { const h = 0.27 * s, w = 0.17 * s; X.fillStyle = 'rgba(16,70,150,.30)'; shape_([x - w * 0.2, y], [x + w * 1.9, y + h * 0.36], [x + w, y]); X.fillStyle = '#e9f8ff'; shape_([x, y - h], [x - w, y], [x + w * 0.1, y + h * 0.16]); X.fillStyle = '#93cbee'; shape_([x, y - h], [x + w * 0.1, y + h * 0.16], [x + w, y - h * 0.02]); } });
      wlightA('#0a3a86', '#c8f2ff', 0.3); },
    wild() { wair('#c8ffd8', 0.28); inBall(() => { X.fillStyle = '#1d8f5c'; disc(0, 0, 1); for (let i = 0; i < 26; i++) { X.fillStyle = ['#23a066', '#188354', '#2cae6c', '#157a50'][i % 4]; wfill(wfib(26, i), 0.22 + 0.14 * hash(i + 3), 0.26, i); }
        X.lineCap = X.lineJoin = 'round'; const R_ = [[-0.75, -0.55], [-0.35, -0.42], [-0.15, -0.1], [0.12, 0.05], [0.18, 0.36], [0.5, 0.5], [0.72, 0.72]], river = (w, c) => { X.strokeStyle = c; X.lineWidth = w; X.beginPath(); X.moveTo(...R_[0]); for (let i = 1; i < R_.length - 1; i++) X.quadraticCurveTo(...R_[i], (R_[i][0] + R_[i + 1][0]) / 2, (R_[i][1] + R_[i + 1][1]) / 2); X.lineTo(...R_[6]); X.stroke(); }; river(0.15, '#bfe6a0'); river(0.1, '#2f9ddb'); river(0.035, '#7ed0f2');
        for (const [x, y, a, n, s] of [[0.42, -0.4, 0.44, 74, 1], [-0.5, 0.2, 0.44, 78, 2], [-0.1, 0.72, 0.3, 36, 3], [0.74, 0.12, 0.24, 26, 4], [0.02, -0.78, 0.3, 26, 5]]) wwood(wat(x, y), a, n, s * 47, 'rgba(6,60,54,.42)', '#0e6e4c', '#36b06a', 1.35);
        for (const [x, y, s] of [[-0.42, -0.72, 0.6], [0.5, 0.74, 0.7], [0.62, -0.12, 0.6]]) { X.fillStyle = '#ff7f9f'; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; el(x + Math.cos(a) * 0.05 * s, y + Math.sin(a) * 0.05 * s, 0.05 * s, 0.035 * s, a); } X.fillStyle = '#ffe08a'; disc(x, y, 0.03 * s); } });
      wlightA('#063a44', '#c6ff9a', 0.32); },
    dune() { wair('#ffe6b8', 0.34); inBall(() => { X.fillStyle = '#f6bd68'; disc(0, 0, 1); [['#ffd48c', 0.86], ['#f0ab52', 0.62], ['#ffd08a', 0.40], ['#e89a44', 0.18], ['#fbc476', -0.02], ['#e0893a', -0.24], ['#f3b05c', -0.44], ['#d67a32', -0.68]].forEach(([c, la], i) => { X.fillStyle = 'rgba(150,64,20,.20)'; wsouth(la - 0.035, 0.11, i * 2.3); X.fillStyle = c; wsouth(la - 0.055, 0.11, i * 2.3); });
        for (const [x, y, w, h] of [[-0.5, -0.12, 0.2, 0.3], [0.52, 0.34, 0.24, 0.26], [0.36, -0.52, 0.15, 0.2]]) { X.fillStyle = 'rgba(120,44,14,.30)'; shape_([x - w * 0.4, y], [x + w * 2.1, y + h * 0.3], [x + w * 0.6, y]); for (const [k, c] of [[1, '#b9542a'], [0.66, '#d9773a'], [0.34, '#ffc67a']]) { X.fillStyle = c; X.beginPath(); X.roundRect(x - w * (0.35 + 0.65 * k) * 0.8, y - h * (1.34 - k), w * (0.35 + 0.65 * k) * 1.6, h * 0.36, w * 0.14); X.fill(); } }
        { const c = wat(-0.16, 0.5); X.fillStyle = '#7fbf5a'; wfill(c, 0.15, 0.2, 4); X.fillStyle = '#3aa6d8'; wfill(c, 0.1, 0.2, 4); X.fillStyle = '#8fdcf4'; wfill(wmove(c, -0.03, 0.03), 0.04, 0.2, 5); wwood(wmove(c, 0.13, 0.05), 0.07, 5, 77, 'rgba(120,44,14,.3)', '#2f9e5c', '#66cf74', 0.9); } });
      wlightA('#7a1f2e', '#ffd79a', 0.34); },
  });
  /* What moves on them: snow that drifts round, a flower that snaps, a whirl of sand that walks. */
  const wRose = (R, n) => pic('wrose' + n, R, 0.7, 0.7, () => { X.fillStyle = 'rgba(6,50,46,.4)'; el(0.03, 0.05, 0.25, 0.22); for (let i = 0; i < 6; i++) { X.save(); X.rotate(i / 6 * TAU); X.fillStyle = '#ff7f9f'; const l = [0.26, 0.17][n]; shape_([0.02, 0], [l * 0.35, -0.12, l * 0.75, -0.09], [l * 0.95, -0.05, l, 0], [l * 0.95, 0.05, l * 0.75, 0.09], [l * 0.35, 0.12, 0.02, 0]); X.fillStyle = '#ffc2d0'; shape_([0.05, 0], [l * 0.5, -0.05, l * 0.8, 0], [l * 0.5, 0.05, 0.05, 0]); X.restore(); } if (!n) { X.fillStyle = '#4a1238'; disc(0, 0, 0.075); } }), wGyre = R => pic('wgyre', R, 0.5, 0.5, () => { X.strokeStyle = '#fff0cc'; X.lineCap = 'round'; for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const q = i / 9; X.lineWidth = 0.012 + 0.03 * Math.sin(q * Math.PI); X.beginPath(); X.arc(0, 0, 0.19, j * TAU / 3 + q * 1.6, j * TAU / 3 + q * 1.6 + 0.2); X.stroke(); } }), wDust = R => pic('wdust', R, 0.6, 0.4, () => { X.fillStyle = wg(0, 0, 0, 0, 0, 0.2, [[0, 'rgba(120,40,16,.55)'], [1, 'rgba(120,40,16,0)']]); X.scale(1.4, 0.7); disc(0, 0, 0.2); });
  const WMOVE = {
    frost(R, r, z, t, a0) { X.fillStyle = WHITE; for (let i = 0; i < 9; i++) { const u = (t * (0.10 + 0.05 * hash(i)) + hash(i + 7)) % 1, x = -1.2 + 2.4 * u, y = -0.75 + 1.5 * hash(i + 3) + 0.35 * u; X.globalAlpha = a0 * 0.9 * Math.sin(u * Math.PI); disc(x * r, y * r, r * (0.018 + 0.016 * hash(i + 9))); } X.globalAlpha = a0; },
    wild(R, r, z, t) { const c = t / 3.2 % 1 * 3.2, shut = c > 2.2 && c < 2.9, k = shut ? 1 + 0.10 * Math.sin((c - 2.2) * 24) * (2.9 - c) : 1 + 0.03 * Math.sin(t * 3) + 0.12 * Math.max(0, 1 - Math.abs(c - 2.1) * 8); stamp(wRose(R, shut ? 1 : 0), -0.12 * r, 0.3 * r, 0.1, z * k * 1.15); },
    dune(R, r, z, t) { const x = (0.12 + 0.34 * Math.sin(t * 0.45)) * r, y = (0.12 + 0.05 * Math.sin(t * 0.9)) * r; stamp(wDust(R), x + 0.03 * r, y + 0.02 * r, 0, z * 0.8); for (let i = 0; i < 4; i++) { X.save(); X.translate(x + 0.02 * r * Math.sin(t * 3 - i) * i, y - i * 0.075 * r); X.scale(1, 0.42); stamp(wGyre(R), 0, 0, t * (7 - i), z * (0.34 + 0.24 * i)); X.restore(); } },
  };
  /* The things that move, in each look */
  const wHot = (st, R) => pic(st + 'hot', R, 2.2, 2.2, () => inBall(() => { if (st === 'B') { wcut(wcutL, '#2a0628', 0, '#fff1a6'); return; } if (st === 'C') { X.fillStyle = '#fff3b0'; wrift(0.7); return; } X.fillStyle = wg(-0.3, -0.4, 0, 0, 0, 1.1, [[0, '#fffbd2'], [1, '#ffd25c']]); disc(0, 0, 1); X.globalCompositeOperation = 'destination-out'; wplates(1); }));
  const wClouds = (st, R) => pic(st + 'cl', R, 2.2, 2.2, () => { inBall(() => { const sh = st === 'B' ? 'rgba(18,90,80,.3)' : 'rgba(20,100,80,.26)'; if (st === 'C') wcloud(0.05, 0.42, 1.5, 3, sh); else if (st === 'B') { for (const [x_, y_, s_, i_] of [[0.3, -0.38, 1, 1], [-0.5, 0.2, 0.8, 2], [0.32, 0.55, 0.7, 3]]) wcloud(x_, y_, s_, i_, sh, '#dfe8f4', '#ffffff', 6); } else { wcloud(0.3, -0.38, 1, 1, sh); wcloud(-0.5, 0.2, 0.8, 2, sh); wcloud(0.32, 0.55, 0.7, 3, sh); } X.globalCompositeOperation = 'source-atop'; X.fillStyle = wg(-0.42, -0.5, 0, -0.42, -0.5, 1.72, [[0, 'rgba(11,79,94,0)'], [0.44, 'rgba(11,79,94,0)'], [0.68, 'rgba(11,79,94,.3)'], [1, 'rgba(11,79,94,.6)']]); disc(0, 0, 1.1); }); });
  const wRing = (st, R, front) => pic(st + 'ring' + front, R, 3.5, 1.2, () => { X.beginPath(); X.rect(-2, front ? 0 : -1, 4, 1); X.clip(); X.scale(1, 0.26); const g = X.createLinearGradient(-1.6, -1, 1.6, 1); g.addColorStop(0, '#fff0cf'); g.addColorStop(0.55, '#ffcf8f'); g.addColorStop(1, '#ee9a6a');
    const B = st === 'C' ? [[1.47, 0.16, g], [1.66, 0.018, 'rgba(255,236,200,.8)']] : st === 'B' ? [] : [[1.33, 0.05, 'rgba(255,226,190,.5)'], [1.47, 0.16, g], [1.6, 0.03, 'rgba(255,214,160,.75)']];
    for (const [r, w, c] of B) { X.strokeStyle = c; X.lineWidth = w; X.beginPath(); X.arc(0, 0, r, 0, TAU); X.stroke(); }
    if (st === 'B') { const N = 36; for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, l = 0.6 + 0.4 * Math.max(0, -Math.cos(a - 0.8)); X.fillStyle = X.strokeStyle = mix(i % 2 ? '#f6c98e' : '#ffdeac', '#b0607a', 1 - l); X.lineWidth = 0.01; X.beginPath(); X.moveTo(Math.cos(a) * 1.36, Math.sin(a) * 1.36); X.lineTo(Math.cos(a) * 1.6, Math.sin(a) * 1.6); X.lineTo(Math.cos(b) * 1.6, Math.sin(b) * 1.6); X.lineTo(Math.cos(b) * 1.36, Math.sin(b) * 1.36); X.closePath(); X.fill(); X.stroke(); } }
    if (!front) { X.globalCompositeOperation = 'source-atop'; X.fillStyle = wg(0.55, 0.2, 0, 0.55, 0.2, 1.1, [[0, 'rgba(60,24,110,.45)'], [1, 'rgba(60,24,110,0)']]); X.fillRect(-2, -2, 4, 4); } });
  const wBolt = R => pic('wbolt', R, 0.7, 0.9, () => { X.strokeStyle = '#fffbe6'; X.lineCap = X.lineJoin = 'round'; X.lineWidth = 0.028; X.beginPath(); [[0.02, -0.3], [-0.06, -0.12], [0.03, -0.06], [-0.07, 0.12], [0.0, 0.16], [-0.06, 0.3]].forEach((p, i) => i ? X.lineTo(...p) : X.moveTo(...p)); X.moveTo(0.03, -0.06); X.lineTo(0.12, 0.06); X.stroke(); }), wGlow = R => pic('wglow', R, 1.1, 1.1, () => { X.fillStyle = wg(0, 0, 0, 0, 0, 0.5, [[0, 'rgba(255,255,255,.85)'], [0.35, 'rgba(236,232,255,.4)'], [1, 'rgba(236,232,255,0)']]); disc(0, 0, 0.5); });
  /** One world in the new looks. Same as world(): one or two stamps and one thing that moves. */
  function worldN(k, x, y, r, o, st) {
    const R = Math.max(10, Math.round(o.R || r)), z = r / R, t = calm ? 1.3 : o.t, a0 = X.globalAlpha, base = pic(st + k, R, 2.3, 2.3, WPAINT[st][k] || WPAINT.A[k]); X.save(); X.translate(x, y);
    if (k === 'space') { const a = t * 0.55, px = Math.cos(a) * 1.42 * r, py = Math.sin(a) * 0.3 * r, c = Math.cos(-0.24), s = Math.sin(-0.24), moon = () => { const q = z * 0.85 * (1 + 0.16 * Math.sin(a)); stamp(moonS(R), px * c - py * s, px * s + py * c - r * 0.02, 0, q); }; if (!o.small) { X.fillStyle = WHITE; for (let i = 0; i < 6; i++) { const [ex, ey] = [Math.sin([-1.1, 1.02, -1.95, 2.0, 2.75, -2.7][i]) * [1.52, 1.42, 1.44, 1.46, 1.34, 1.3][i] * r, -Math.cos([-1.1, 1.02, -1.95, 2.0, 2.75, -2.7][i]) * [1.52, 1.42, 1.44, 1.46, 1.34, 1.3][i] * r]; X.globalAlpha = a0 * (0.3 + 0.5 * Math.abs(Math.sin(t * 0.8 + i * 2))); disc(ex, ey, r * (0.014 + 0.012 * hash(i + 6))); } X.globalAlpha = a0; }
      stamp(wRing(st, R, ''), 0, 0, -0.24, z); if (Math.sin(a) < 0) moon(); stamp(base, 0, 0, 0, z); stamp(wRing(st, R, 1), 0, 0, -0.24, z); if (Math.sin(a) >= 0) moon(); }
    else { stamp(base, 0, 0, 0, z);
      if (WMOVE[k]) WMOVE[k](R, r, z, t, a0); else if (k === 'field') stamp(wClouds(st, R), 0.035 * Math.sin(t * 0.3) * r, 0.01 * Math.cos(t * 0.3) * r, 0, z);
      else if (k === 'sea') { if (st !== 'B') for (const [i, cx, cy, s] of [[0, -0.5, 0.0, 0.7], [1, 0.55, 0.1, 0.55], [2, -0.3, 0.62, 0.6]]) { X.globalAlpha = a0 * 0.6; stamp(crestS(R), (cx + 0.04 * Math.sin(t * 1.1 + i * 1.7)) * r, (cy + 0.015 * Math.cos(t * 1.1 + i * 1.7)) * r, 0, z * s); } X.globalAlpha = a0 * 0.85; X.save(); X.translate(0.12 * r, 0.3 * r); X.scale(1, 0.55); stamp(eddyS(R), 0, 0, -t * 1.1, z * 0.62); X.restore(); X.globalAlpha = a0; }
      else if (k === 'storm') { const c = t / 2.6, q = (c - Math.floor(c)) * 2.6, f = q < 0.07 ? 1 : q < 0.13 ? 0.2 : q < 0.36 ? 1 - (q - 0.13) / 0.23 : 0, [bx, by] = wsee(W_TH); if (f > 0.02) { X.globalAlpha = a0 * f * 0.16; X.fillStyle = WHITE; disc(0, 0, r); X.globalAlpha = a0 * f; stamp(wGlow(R), bx * r, by * r, 0, z * 1.1); stamp(wBolt(R), (bx + 0.03) * r, (by + 0.05) * r, 0.1, z); X.globalAlpha = a0; } }
      else if (k === 'lava') { X.globalAlpha = a0 * (0.3 + 0.32 * Math.sin(t * 1.7)); stamp(wHot(st, R), 0, 0, 0, z); X.globalAlpha = a0; } }
    X.restore();
  }
  /** Pictures of the worlds. R: the radius they are painted for. */
  const pic = (n, R, w, h, f, q = 1) => sprite('w_' + n + R, R * w, R * h, () => { X.scale(R, R); f(); }, q), skin = (k, R) => pic(k, R, 3.1, 3.1, PAINT[k]);
  const puffS = (R, a, b, n) => pic('puff' + n, R, 1.3, 0.8, () => { X.fillStyle = down_(-0.3, 0.24, a, b); X.beginPath(); for (const [x, y, r] of [[-0.32, 0.06, 0.15], [-0.1, -0.05, 0.22], [0.17, 0, 0.18], [0.37, 0.09, 0.12]]) { X.moveTo(x + r, y); X.arc(x, y, r, 0, TAU); } X.roundRect(-0.47, 0.03, 0.96, 0.18, 0.09); X.fill(); }), rimS = R => pic('rim', R, 2.3, 2.3, () => { for (const [c, r, m, o] of [['#9be9ff', 1.035, 0.026, 0], ['#3fbdf5', 1.0, 0.024, 1.3]]) { X.fillStyle = c; X.beginPath(); for (let i = 0; i <= 200; i++) { const a = i / 200 * TAU, q = r + m * Math.sin(a * 18 + o); X.lineTo(Math.cos(a) * q, Math.sin(a) * q); } X.fill(); } });
  const eddyS = R => pic('eddy', R, 0.9, 0.9, () => { X.fillStyle = radial(0, 0, 0.02, 0, 0, 0.42, '#08306e', '#0b4fa6', '#1b83d8', 'rgba(47,180,242,0)'); disc(0, 0, 0.42); X.strokeStyle = '#d9f7ff'; X.lineCap = 'round'; for (let j = 0; j < 3; j++) for (let i = 0; i < 22; i++) { const q = i / 22, f = q => [Math.cos(j / 3 * TAU + q * 3.4) * lerp(0.4, 0.1, q), Math.sin(j / 3 * TAU + q * 3.4) * lerp(0.4, 0.1, q)]; X.lineWidth = 0.012 + 0.045 * Math.sin(q * Math.PI); X.beginPath(); X.moveTo(...f(q)); X.lineTo(...f(q + 0.05)); X.stroke(); } }), crestS = R => pic('crest', R, 0.6, 0.2, () => { X.strokeStyle = 'rgba(214,247,255,.8)'; X.lineWidth = 0.045; X.lineCap = 'round'; X.beginPath(); X.moveTo(-0.24, 0); X.quadraticCurveTo(-0.16, -0.075, -0.08, 0); X.quadraticCurveTo(0, -0.075, 0.08, 0); X.quadraticCurveTo(0.16, -0.075, 0.24, 0); X.stroke(); });
  const boltS = R => pic('bolt', R, 0.9, 1.3, () => { X.lineJoin = 'round'; const f = () => { X.beginPath(); [[0.06, -0.5], [-0.2, 0.06], [-0.02, 0.06], [-0.12, 0.52], [0.24, -0.12], [0.05, -0.12], [0.22, -0.5]].forEach(p => X.lineTo(...p)); X.closePath(); }; X.fillStyle = X.strokeStyle = down_(-0.5, 0.5, '#fff6b0', '#ffd23a', '#ffab1f'); X.lineWidth = 0.06; f(); X.fill(); X.stroke(); }), hotS = R => pic('hot', R, 2.1, 2.1, () => { inBall(() => { X.fillStyle = radial(0, 0, 0.1, 0, 0, 1, '#fffbd0', '#ffe25a', '#ffb52e'); disc(0, 0, 1); X.globalCompositeOperation = 'destination-out'; slab(); }); }), moonS = R => pic('moon', R, 0.4, 0.4, () => { X.fillStyle = radial(-0.05, -0.06, 0.01, 0, 0, 0.16, '#fffdf4', '#ffe9bd', '#e0b684'); disc(0, 0, 0.15); X.fillStyle = 'rgba(190,140,90,.35)'; disc(0.05, 0.03, 0.035); disc(-0.04, 0.07, 0.022); });
  const ringS = (R, front) => pic('band' + front, R, 3.4, 1.1, () => { X.beginPath(); X.rect(-2, front ? 0 : -1, 4, 1); X.clip(); const g = X.createLinearGradient(-1.6, 0, 1.6, 0); [['#ffe08a', 0], ['#ffc04e', 0.5], ['#e98a3c', 1]].forEach(([c, o]) => g.addColorStop(o, c)); X.scale(1, 0.27); for (const [r, w, c] of [[1.5, 0.17, g], [1.31, 0.09, '#ff9a72']]) { X.strokeStyle = c; X.lineWidth = w; X.beginPath(); X.arc(0, 0, r, 0, TAU); X.stroke(); } });
  const lockS = (q, up) => sprite('lock' + up + Math.round(q), q * 2.6, q * 3, () => { X.fillStyle = 'rgba(20,8,60,.22)'; disc(0, q * 0.09, q); X.fillStyle = WHITE; disc(0, 0, q); X.strokeStyle = X.fillStyle = INK; X.lineWidth = q * 0.17; X.lineCap = 'round'; const u = up ? q * 0.2 : 0; X.beginPath(); X.moveTo(-q * 0.24, -q * 0.06 - u); X.lineTo(-q * 0.24, -q * 0.22 - u); X.arc(0, -q * 0.22 - u, q * 0.24, Math.PI, 0); X.lineTo(q * 0.24, -q * (up ? 0.2 : 0.06) - u); X.stroke(); X.beginPath(); X.roundRect(-q * 0.42, -q * 0.12, q * 0.84, q * 0.62, q * 0.17); X.fill(); X.fillStyle = WHITE; disc(0, q * 0.17, q * 0.1); });
  /** One world, r its ball. o.t: its clock. o.R: the size its pictures are painted for. o.small: at home. */
  function world(k, x, y, r, o) {
    { const st = wsty(); if (st !== '0') { worldN(k, x, y, r, o, st); return; } }
    const R = Math.max(10, Math.round(o.R || r)), z = r / R, t = calm ? 1.3 : o.t, a0 = X.globalAlpha, at_ = (a, d) => [Math.sin(a) * d * r, -Math.cos(a) * d * r]; X.save(); X.translate(x, y);
    if (k === 'space') { const a = t * 0.55, px = Math.cos(a) * 1.42 * r, py = Math.sin(a) * 0.3 * r, c = Math.cos(-0.24), s = Math.sin(-0.24), moon = () => { const q = z * (1 + 0.16 * Math.sin(a)); stamp(moonS(R), px * c - py * s, px * s + py * c - r * 0.02, 0, q); }; if (!o.small) { X.fillStyle = WHITE; for (let i = 0; i < 6; i++) { const [ex, ey] = at_([-1.1, 1.02, -1.95, 2.0, 2.75, -2.7][i], [1.52, 1.42, 1.44, 1.46, 1.34, 1.3][i]); X.globalAlpha = a0 * (0.35 + 0.6 * Math.abs(Math.sin(t * 0.8 + i * 2))); star(ex, ey, r * (0.045 + 0.035 * hash(i + 6))); } X.globalAlpha = a0; } stamp(ringS(R, ''), 0, -0.5 * 0, -0.24, z); if (Math.sin(a) < 0) moon(); stamp(skin(k, R), 0, 0, 0, z); stamp(ringS(R, 1), 0, 0, -0.24, z); if (Math.sin(a) >= 0) moon(); }
    else if (k === 'sea') { stamp(rimS(R), 0, 0, t * 0.1, z); stamp(skin(k, R), 0, 0, 0, z); for (const [i, cx, cy, s] of [[0, -0.52, 0.02, 1], [1, 0.58, -0.12, 0.8], [2, -0.36, 0.72, 0.9], [3, 0.6, 0.52, 0.8]]) stamp(crestS(R), (cx + 0.05 * Math.sin(t * 1.1 + i * 1.7)) * r, (cy + 0.018 * Math.cos(t * 1.1 + i * 1.7)) * r, 0, z * s); X.save(); X.translate(0.08 * r, 0.3 * r); X.scale(1, 0.62); stamp(eddyS(R), 0, 0, -t * 1.1, z); X.restore(); }
    else if (k === 'storm') { const c = t / 2.6, q = (c - Math.floor(c)) * 2.6, f = q < 0.07 ? 1 : q < 0.13 ? 0.2 : q < 0.36 ? 1 - (q - 0.13) / 0.23 : 0, w = Math.sin(t * 0.5) * 0.045; stamp(skin(k, R), 0, 0, 0, z); if (f > 0.02) { X.globalAlpha = a0 * f * 0.4; X.fillStyle = WHITE; disc(0, 0, r); X.globalAlpha = a0; } const D = ['#d5d8f8', '#8f93d8', 'd'], L = ['#ffffff', '#c6ccf6', 'l']; stamp(puffS(R, ...D), (-0.7 - w) * r, -0.42 * r, 0, z * 1.05); stamp(puffS(R, ...D), (0.74 + w) * r, -0.36 * r, 0, z * 0.95); stamp(boltS(R), 0.05 * r, 0.25 * r, 0.08, z * 1.08 * (1 + 0.1 * f)); stamp(puffS(R, ...L), (-0.34 + w * 1.6) * r, -0.17 * r, 0, z * 1.16); stamp(puffS(R, ...L), (0.42 - w * 1.6) * r, -0.13 * r, 0, z * 1.08); }
    else if (k === 'lava') { for (const [i, a, s] of [[0, 0.6, 1.12]]) for (let j = 0; j < 4; j++) { const q0 = t * 0.5 + j / 4 + i * 0.37, q = q0 % 1, h = 0.44 * s + (0.5 * q - 0.44 * q * q) * 0.8 * s, sd = (hash(j * 3 + i + Math.floor(q0)) - 0.5) * 0.36 * q, fx_ = 0.52 * r, fy_ = -0.8 * r, ex = fx_ + (0.34 * h + sd * 0.9) * r, ey = fy_ - (h - 0.08) * 0.94 * r; X.fillStyle = q < 0.45 ? '#ffe36a' : '#ffb23a'; disc(ex, ey, r * 0.042 * (1 - q * 0.7) * s); } stamp(skin(k, R), 0, 0, 0, z); X.globalAlpha = a0 * (0.38 + 0.38 * Math.sin(t * 1.7)); stamp(hotS(R), 0, 0, 0, z); X.globalAlpha = a0; }
    else { stamp(skin(k, R), 0, 0, 0, z); const L = ['#ffffff', '#d3f0ea', 'f']; stamp(puffS(R, ...L), (0.62 + 0.12 * Math.sin(t * 0.35)) * r, 0.3 * r, 0, z * 0.92); stamp(puffS(R, ...L), (-0.98 + 0.08 * Math.sin(t * 0.3 + 2)) * r, -0.12 * r, 0, z * 0.68); }
    X.restore();
  }
  /* From below: the button, the six treasures, what it is worth, what it is, its name. All that is left above belongs to the world: it is as large as fits, with your character on it and air all round. */
  const bookL = () => { const U = u(), m = M(), P = pane(), W = P.wide, o = { m, P, A: P.A, B: P.B, top: head() + (W ? -10 * U : backR() + 4 * U), bh: Math.max(48, 62 * U) }; o.btn = floor() - o.bh / 2; o.row = o.btn - o.bh / 2 - 41 * U; o.fact = o.row - 53 * U; o.say = o.fact - 36 * U; o.name = o.say - 46 * U; o.bot = W ? floor() : o.name - 36 * U; const h = o.bot - o.top; o.r = Math.min(P.A.w * 0.3, h / (W ? 3.7 : 3.45), 200 * U); const free = Math.max(0, h - o.r * 3.3); o.cy = o.top + free * 0.5 + o.r * 2.15;
    if (W) { const d = (floor() - head() - (o.btn + o.bh / 2 - o.name + 30 * U)) * 0.42; for (const q of ['btn', 'row', 'fact', 'say', 'name']) o[q] -= Math.max(0, d); } else { const d = Math.min(26 * U, free * 0.16); o.cy -= d * 0.3; for (const q of ['fact', 'say', 'name']) o[q] -= d; o.row -= d * 0.5; } o.step = W ? P.A.w / 2 - o.r * 0.1 : V.W / 2 - o.r * 0.12; return o; };
  const dv = { t: -1, f: null }, DIVE = 0.58; // the jump into a world, then the run
  const raysS = () => sprite('rays', 400, 400, () => { X.fillStyle = radial(0, 0, 60, 0, 0, 200, 'rgba(255,255,255,.5)', 'rgba(255,255,255,0)'); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; X.beginPath(); X.moveTo(0, 0); X.arc(0, 0, 200, a, a + TAU / 24); X.closePath(); X.fill(); } }, 1);
  /** One place: its world, whole, with air around it. d: how far from the middle, in pages: the next one waits small at the side. main: you stand on it. joy: seconds since it opens. */
  function port(L, k, d, a, main, joy) {
    const U = u(), q = Math.min(1, Math.abs(d)), bg = plbg(k), shut = !Game.placeOpen(k) || main && joy >= 0 && joy < 0.62; let r = L.r * BIG[k] * lerp(1, 0.32, q), x = L.A.x + d * L.step, y = L.cy + q * L.r * 0.1; const v = main && pr.bigF ? clamp(pr.bigF.v, -0.3, 1) : 0;
    if (main && inn && carry) { const j = carried(x, y, r); x = j.x; y = j.y; r = j.r; a = 1; } const late = joy - 0.62, pop = main && late > 0 ? 1 + 0.1 * Math.exp(-late * 5) * Math.cos(late * 17) : 1, tr = main && joy >= 0 && late < 0 ? Math.sin(joy * 70) * 4 * U * joy : 0; r *= pop * (1 - v * 0.04); x += tr; const dq = main && dv.t >= 0 ? clamp(dv.t / DIVE, 0, 1) : 0; X.save(); X.globalAlpha *= a;
    if (dq) { const z = 1 + 11 * Math.pow(clamp((dq - 0.2) / 0.8, 0, 1), 2.6); X.translate(x, y); X.scale(z, z); X.translate(-x, -y); }
    if (main && late > 0 && late < 2.6 && !calm) { const al = X.globalAlpha; X.globalAlpha = al * Math.min(1, late * 6, (2.6 - late) * 1.4) * 0.8; stamp(raysS(), x, y, late * 0.35, r * 2.1 / 200 * ease(late * 2.4)); X.globalAlpha = al; }
    world(k, x, y, r, { t: V.t + PLKEYS.indexOf(k) * 9, R: L.r * BIG[k] });
    if (main) { // you, on top of it. On the way to the next world you jump over
      const n = nextOf('finds', pg.off < 0 ? 1 : -1), o = Math.min(1, Math.abs(pg.off)), top = y - q * L.r * 0.1 - L.r * lerp(BIG[k], n ? BIG[n] : BIG[k], o) * (r / (L.r * BIG[k] * lerp(1, 0.32, q))) * 0.99, p = me(), hr = L.r * [0.4, 0.375, 0.345, 0.32][formFor(p)], hop = calm ? 0 : o > 0.003 ? 3.2 * o * (1 - o) : 0, glad = late > 0 && late < 0.9 && !calm ? Math.abs(Math.sin(late / 0.45 * Math.PI)) * (late < 0.45 ? 1 : 0.45) : 0, step = calm || shut || dq || late > 0 && late < 0.9 ? 0 : Math.abs(Math.sin(V.t * 3.4)) * 0.07, up = dq ? 1.9 * Math.sin(Math.min(1, dq / 0.42) * Math.PI * 0.72) * r * 0.5 - Math.max(0, dq - 0.24) * r * 4.4 : 0, s = 1 - clamp((dq - 0.3) / 0.3, 0, 1), cx = L.A.x + tr + (carry ? x - L.A.x : 0), high = hop + step + glad * 1.1;
      if (s > 0.02) { const al = X.globalAlpha; X.globalAlpha = al * 0.24 * clamp(1 - high * 0.8, 0, 1) * (1 - Math.min(1, q * 3)) * s; X.fillStyle = '#14083c'; X.beginPath(); X.ellipse(cx, top + hr * 0.03, hr * 0.8, hr * 0.1, 0, 0, TAU); X.fill(); X.globalAlpha = al; mini(p, cx, top - hr * 0.97 - high * hr * 1.5 - up, hr * s, { size: hr, v: 0, eye: pg.off > 0.05 ? -1 : pg.off < -0.05 ? 1 : undefined }); } }
    if (main && late > 0 && late < 0.9 && !calm) { const b = late / 0.9; X.strokeStyle = WHITE; ring(x, y, r * (1 + ease(b) * 0.6), 14 * U * (1 - b)); for (let i = 0; i < 18; i++) { const an = i / 18 * TAU + 0.1, dd = r * (1.05 + ease(b) * (0.35 + 0.5 * hash(i))); X.fillStyle = i % 3 ? near(bg, GOLD) ? '#ffe36a' : GOLD : WHITE; disc(x + Math.cos(an) * dd, y + Math.sin(an) * dd + b * b * 40 * U, (3.5 + 4.5 * hash(i + 3)) * U * (1 - b)); } }
    if (shut || main && late < 0.7 && joy >= 0) { /* a lock on its lower edge, so that the world stays to be seen. It springs open and falls off */ const Q = Math.max(r * 0.21, main ? 18 * U : 11 * U), k_ = Math.max(0, late), al = X.globalAlpha, w = main && joy >= 0 && late < 0 ? Math.sin(joy * 46) * 0.22 : 0; X.globalAlpha = al * clamp(1.4 - k_ * 2.6, 0, 1) * clamp(1 - dq * 5, 0, 1); stamp(lockS(Q, late > 0 ? 1 : ''), x + k_ * 40 * U, y + r * 1.0 - Math.sin(Math.min(1, k_ * 3.2) * Math.PI) * 26 * U + k_ * k_ * 420 * U, w + k_ * 2.4); X.globalAlpha = al; }
    X.restore();
  }
  /** The six treasures of a place in one row: empty until you find it, then it shines there. */
  function rowOfSix(L, k, bg, joy) {
    const U = u(), P = PLACES[k], list = P.set ? setOf(P.set) : [], st = Math.min(54 * U, L.B.w / 6), br0 = st * 0.41; list.forEach((f, j) => {
      const sel = pickF === f.id, has = got(f.id), miss = !has && needT < 0.5 && !calm ? Math.sin(needT / 0.5 * Math.PI) * 0.16 : 0, hop = joy >= 0 ? 0.28 * Math.max(0, Math.sin(clamp((joy - j * 0.06) / 0.24, 0, 1) * Math.PI)) : 0, vv = pr['t' + j] ? pr['t' + j].v : 0, br = br0 * (1 + (sel ? 0.12 : 0) + miss + hop - vv * 0.1), bx = L.B.x + (j - 2.5) * st + pg.off * stepW() * 0.8, by = L.row; X.save(); X.globalAlpha *= clamp(1 - Math.abs(pg.off) * 3, 0, 1);
      X.fillStyle = has ? WHITE : tone(bg, sel ? 0.16 : 0.3); disc(bx, by, br); if (sel) { X.strokeStyle = WHITE; ring(bx, by, br + 1.5 * U, 3 * U); } thing(f.id, bx, by, br * 0.7, has ? { still: !sel } : { shade: once('bs' + bg, () => mix(tone(bg, 0.3), WHITE, 0.34)) }); X.restore();
      if (!pg.on && dv.t < 0) hit('t' + j, bx, by, st, st + 8 * U, () => { tap(); if (has) { Snd.fx('treasure'); buzz('tick'); } pickF = pickF === f.id ? null : f.id; pickT = 0; }); });
  }
  /** What is worth going there for, in one calm line: how much more a coin is worth, gems, and your best score there. */
  function worth_(k, x, y, w0, c, a) {
    const P = PLACES[k], b = S.placeBest && S.placeBest[k], E = [], open = Game.placeOpen(k); if (P.pay > 1) E.push(['coin', 'x' + P.pay]); if (P.jewel) E.push(['gem', 'Gems']); if (b > 0 && open) E.push(['best', points(b)]); if (!E.length || a <= 0) return; let px = z(17.5); const w = p => { const g = p * 1.5; return E.reduce((s, [q, t]) => s + (q === 'best' ? wide('Best', p * 0.86) + p * 0.45 : p * 1.45) + wide(t, p), g * (E.length - 1)); }; let W_ = w(px); if (W_ > w0) { px = Math.max(12.5, px * w0 / W_); W_ = w(px); } let l = x - W_ / 2; X.save(); X.globalAlpha *= a;
    for (const [q, t] of E) { if (q === 'coin') Uni.chip(l + px * 0.56, y, px * 0.6, 0.25); if (q === 'gem') thing('gem', l + px * 0.56, y, px * 0.66, { still: 1 }); if (q === 'best') { T('Best', l, y, px * 0.86, c, 0.72, 'left'); l += wide('Best', px * 0.86) + px * 0.45; } else l += px * 1.45; T(t, l, y, px, c, 1, 'left'); l += wide(t, px) + px * 1.5; } X.restore();
  }
  /** What a full set gave: a thousand coins and a heart. */
  function setPrize(x, y, px, c, a = 1, soft) { const s = '500', w = px * 1.45 + wide(s, px) + px * 1.5; X.save(); X.globalAlpha *= a * (soft ? 0.5 : 1); const l = x - w / 2; Uni.chip(l + px * 0.55, y, px * 0.54, 0.25); T(s, l + px * 1.35, y, px, c, 1, 'left'); heart(l + w - px * 0.5, y, px * 0.6); X.restore(); return w; }
  /** The edges of the place whose world you look at, quietly, behind its page. They come when it stands still, so that a swipe stays light. */
  function book(dt) {
    const L = bookL(), U = u(), k = onPlace(), i = PLKEYS.indexOf(k), P = PLACES[k], bg = plbg(k), c = say3(bg), e = at(0.6), go1 = away_(), dx = pg.off * stepW() * 0.8, list = P.set ? setOf(P.set) : [], n = list.filter(f => got(f.id)).length, seen_ = 'set' + P.set; if (inn) { pickT += dt; needT += dt; if (pickT > 6) pickF = null; if (joyT >= 0) { const j0 = joyT; joyT += dt; if (j0 < 0.62 && joyT >= 0.62) { Snd.fx('set'); buzz('set'); } if (joyT > 3.4) joyT = -1; } else if (tt > 0.6 && P.set && fullSet(P.set) && !S.met[seen_] && !pg.on && Math.abs(pg.off) < 0.02) { joyT = calm ? 0.62 : 0; S.met[seen_] = 1; keep(); Snd.fx('gift'); } }
    const wait = P.set && fullSet(P.set) && !S.met[seen_], open = Game.placeOpen(k) && !wait && !(joyT >= 0 && joyT < 0.62), joy = joyT >= 0 ? joyT : wait ? 0 : -1; if (inn && dv.t >= 0) { dv.t += dt; if (dv.t >= DIVE && dv.f) { const f = dv.f; dv.f = null; queueMicrotask(() => { dv.t = -1; if (cur === 'finds') f(); }); } } const wq = dv.t >= 0 ? clamp(1 - dv.t / DIVE * 5, 0, 1) : 1; const enter = () => { if (dv.t >= 0) return; S.place = k; keep(); buzz('soft'); const f = () => { dot.r = 0; Game.start(L.A.x, L.cy, { skip: 1 }); if (cur !== 'play') go('play'); }; if (calm) { f(); return; } dv.t = 0; dv.f = f; pickF = null; Snd.fx('dash'); }; X.save(); X.globalAlpha *= wq; header('Places', c, 110 * U); X.restore();
    for (const d of [-2, 2, -1, 1]) { const q = PLKEYS[i + d], f = Math.abs(d + pg.off); if (q && f < 1.7) port(L, q, d + pg.off, e.a * wq * (inn && carry ? clamp(tt / GLIDE, 0, 1) : 1) * clamp((1.7 - f) * 3, 0, 1), false, -1); } hit('bigF', L.A.x, L.cy - L.r * 0.4, L.r * 2.1, L.r * 2.9, () => { tap(); if (!open) { needT = 0; nope(); } else enter(); }); const last_ = () => port(L, k, pg.off, e.a, true, joy); if (dv.t < 0) last_();
    // its name and what is special there, or where to look for the treasure you touched
    X.save(); X.globalAlpha *= wq; const e1 = at(1), F = pickF && FIND(pickF), big = F ? got(pickF) ? F.name : 'Hidden' : P.name, line = F ? F.hint : joyT > 0.62 ? 'It is open now' : !open && pickT > 6 && needT < 3 ? P.set ? 'Find gems, or all six treasures' : 'Find gems to open it' : P.say, k1 = calm ? 1 : ease(clamp((F ? pickT : pickT > 6 ? pickT - 6 : 1) / 0.2, 0, 1)), px = size(big, 56 * U, nameW(L.B)); X.save(); X.globalAlpha *= go1 * k1; T(big, L.B.x + dx, L.name + e1.y + (1 - k1) * 10 * U, px, c, e1.a); say2(line, L.B.x + dx * 0.8, L.say + e1.y + (1 - k1) * 10 * U, z(18), L.B.w, c, e1.a); X.restore();
    rowOfSix(L, k, bg, joy); worth_(k, L.B.x + dx * 0.6, L.fact + (P.set ? 0 : (L.row - L.fact) * 0.45) + at(1.3).y, L.B.w, c, go1 * at(1.3).a); const can = S.gems >= P.gems || Game.placeOpen(k), dark = tone(bg, 0.34), o = open ? { word: 'Play here', fill: WHITE, ink: INK, px: z(24) } : { word: 'Open', fill: can ? WHITE : dark, ink: can ? INK : say3(dark), part: can ? 0 : S.gems / P.gems, part_: tone(bg, 0.52), gem: can ? points(P.gems) : S.gems + ' of ' + P.gems, px: z(23), pop: can && !calm ? 1 + 0.02 * Math.sin(V.t * 5) : 1 };
    X.save(); X.translate(open ? 0 : shake(), 0); pill('here', L.B.x, L.btn, L.B.w, L.bh, { ground: bg, ...o }, () => { if (open) { enter(); return; } tap(); if (Game.openPlace(k)) { joyT = calm ? 0.62 : 0; pickF = null; Snd.fx('gift'); buzz('giftOpen'); return; } needT = 0; nope(); }, 1.8); X.restore();
    { const px = z(20), w = px * 1.35 + wide(points(S.gems), px); X.save(); X.globalAlpha *= e.a; X.translate(open ? 0 : shake(), 0); gems(V.W - L.m, head(), S.gems, px, c, 1, 'right'); X.restore(); void w; }
    arrows(L.B, L.name, WHITE, e.a); X.restore(); slideHand(L.A.x, L.cy + L.r * 0.3); if (dv.t >= 0) { last_(); const q = clamp((dv.t / DIVE - 0.72) / 0.24, 0, 1); if (q) { X.save(); X.globalAlpha = q; X.fillStyle = bg; X.fillRect(-60, -60, V.W + 120, V.H + 120); X.restore(); } hits = []; } // it swallows the page
  }
  // ---------- the end of a run: a poster of how it ended ----------
  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'), th = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
  const CAP = 0.72, BODY = Pal.BALL || 0.86; // CAP: height of a figure, BODY: the white circle inside what Pal.draw calls r
  /** The poster keeps the colour of the field. Where white would be lost, the colour of the road floods it. */
  function ground(key, c) { const b = look(key).bg; return { bg: b && contrast(WHITE, b) >= 2.45 ? b : c, bad: INK }; }
  /** Figures set by the eye: equal air between the shapes, round and slanted sides closer. Everything in units of the size. */
  const SIDE_L = { 0: 0.013, 3: 0.004, 4: 0.02, 6: 0.013, 8: 0.01, 9: 0.013 }, SIDE_R = { 0: 0.013, 3: 0.01, 5: 0.01, 6: 0.013, 7: 0.006, 8: 0.01, 9: 0.013 };
  const COMMA = [0.044, 0.03]; // the air before and after the comma: it stands low, so what is above it already looks open
  const inkOf = ch => once('ink' + ch, () => { X.font = face(200); X.textAlign = 'left'; X.textBaseline = 'alphabetic'; const m = X.measureText(ch); return { l: -m.actualBoundingBoxLeft / 200, r: m.actualBoundingBoxRight / 200 }; });
  const figures = s => once('fig' + s, () => { let e = 0, last = ''; const air = s.length > 5 ? 0.05 : 0.034, list = []; for (const ch of s) { const { l, r } = inkOf(ch), x = e + (!last ? 0 : ch === ',' ? COMMA[0] : last === ',' ? COMMA[1] : air - (SIDE_R[last] || 0)) - l - (last === ',' ? 0 : SIDE_L[ch] || 0); e = x + r; last = ch; list.push({ ch, x, c: x + (l + r) / 2, m: (l + r) / 2, i: r - l }); } return { list, w: e - (SIDE_R[last] || 0) }; });
  /** The same number while it runs: every figure has a place of its own, as wide as the widest, so nothing moves sideways. c: the middle of each place, w: the whole width. */
  const slots = s => once('slot' + s, () => { const p = Math.max(...[...'0123456789'].map(d => inkOf(d).r - inkOf(d).l)) + 0.034, q = inkOf(',').r - inkOf(',').l + COMMA[0] + COMMA[1], c = []; let x = -0.017; for (const ch of s) { const w = ch === ',' ? q : p; c.push(x + w / 2); x += w; } return { c, w: x - 0.017 }; });
  // ---------- under the poster: the coins of this run, the nearest thing they bring, and play ----------
  const nameOf = G => G.t === 'orb' || G.t === 'news' || G.t === 'lv' ? ORBS[G.k].name : who(G.k).name, stepOf = G => G.t === 'lv' ? 'longer' : UPS[G.i].name + ' ' + Math.min(5, upOf(G.k)[G.i] + 1); // 'Power 3'
  const free_ = () => !un && !sent.length && !(over.veil > 0);
  const e_ = come => come(0).a;
  /** The one thing to show: what you can have now, a new boost, what your coins bring next, or the next boost. */
  function wish(R) {
    const orb = R.rows.find(G => G.t === 'orb'), b = R.rows.find(G => G.t === 'pal' || G.t === 'up' || G.t === 'lv');
    if (b && b.ready) return { ...b, act: b.t === 'up' || b.t === 'lv' ? nameOf(b) + ', ' + stepOf(b) : 'Get ' + nameOf(b) }; if (R.news) return { t: 'news', k: R.news, act: 'See ' + ORBS[R.news].name, of: 1, v: 1, from: 1, ready: true }; return b || orb || null;
  }
  /* Above play there are two places, A and B. A: go on, if you have a heart. The next free one: the gifts of this run, and when they are open the thing your coins can buy. */
  const canGo = () => !!Game.canGoOn && Game.canGoOn(), HEART = '#ff3f6c', heart = (x, y, r) => thing('heart', x, y, r);
  const rowOf = () => { const b = Game.shop().filter(q => q.of <= S.coins), g = b.filter(q => q.t === 'pal').pop() || b[0]; return g ? { ...g, v: g.of, from: g.of, ready: true } : null; };
  /* Gifts. One floats at the side of the picture and waits; it never opens by itself. Touch it: the page goes calm, and it stands large in the middle. Touch it again: it trembles, holds its breath, opens, and what is in it rises out. The next one only comes when you ask for it.
     un: the one you look at. s 0: it stands and waits, 1: it opens (at OUT) and shows what it holds. t: its time, c: what is in it, g: how rare that is (1 small, 2 good, 3 best). */
  let un = null, sent = [], frameT = 0;
  const OUT = 0.9, BREATH = 0.3, COME = 0.34, AWAY = 0.36, CALM = DUSK; // it opens OUT seconds after the tap, for the last BREATH of them it is quite still. COME: the next one comes in. AWAY: a thing flies home
  const giftsLeft = () => S.gifts + (over.extra ? over.extra.length : 0), grade = c => c.k === 'set' || c.k === 'find' ? 3 : c.k === 'coins' && c.n < 300 ? 1 : 2, gcol = c => c.k === 'set' ? '#d42f7c' : c.k === 'find' ? '#6a31dc' : c.k === 'heart' ? '#d12a55' : c.k === 'gem' ? '#0b7f8f' : c.k === 'shield' ? '#0f7fd0' : c.n >= 300 ? '#dd6a00' : CALM; // the colour of the page says how rare it is
  const words = c => c.k === 'gem' ? c.n === 1 ? 'A gem' : c.n + ' gems' : c.k === 'coins' ? points(c.n) + ' coins' : c.k === 'heart' ? 'One more chance' : c.k === 'shield' ? 'A shield' : c.k === 'set' ? 'Full set' : FIND(c.id).name, under = c => c.k === 'gem' ? 'Gems open places' : c.k === 'heart' ? 'Go on after a hit' : c.k === 'shield' ? 'For your next run' : c.k === 'set' ? (q => q ? PLACES[q].name + ' is open' : '')(PLKEYS.find(k => PLACES[k].set === c.set)) : '';
  const giftL = () => { const H = V.H, W = V.W, wd = wideS(), R = Math.min(W * 0.23, H * 0.13), by = H - V.bottom - (wd ? 40 : 74) * u(); return { cx: W / 2, cy: H * (wd ? 0.4 : 0.45), R, ty: H * (wd ? 0.3 : 0.34), tr: R * 1.18, say: H * (wd ? 0.3 : 0.34) + R * 1.6 + 14 * u(), by }; };
  /** The large pictures of an opening are painted one a frame, before they are needed. */
  const ready_ = (...ids) => { over.made = over.made || {}; const id = ids.find(k => !over.made[k]); if (id) { over.made[id] = 1; Thing.warm(id, giftL().R); } };
  const hadGift = () => !over.share && !!(over.gifts || giftsLeft());
  /** Under the score, in the middle: one large button, and the box stands on it. gw, h: the button. */
  const giftSpot = L => { if (L.gs) return L.gs; const U = L.U, px = 25 * U, gw = Math.min(V.W - L.m * 2, wide('Open gift', px) + 138 * U), h = 64 * U, y = L.A - 4 * U, r = 38 * U; return L.gs = { x: V.W / 2 - gw / 2 + 52 * U, y: y + h / 2 - 10 * U - r, r, gw, h, by: y, px }; };
  const count_ = (x, y, n, px, a = 1, dark) => { if (n < 2 && !dark) return; const s = String(Math.min(99, n)), w = Math.max(wide(s, px) + px * 0.9, px * 1.6); X.save(); X.globalAlpha *= a; fillPill(x, y, w, px * 1.6, dark ? INK : WHITE); T(s, x, y, px, dark ? WHITE : INK); X.restore(); };
  /** The one that floats at the side. It bobs, turns a little, and now and then it cannot stand still. */
  function giftFloat(L, t) {
    const n = giftsLeft(), g0 = GOAL(over.R) + 0.12; if (!n || !inn || un && un.big) return; if (t > g0 - 0.3) ready_('gift', 'giftBody', 'giftLid', 'giftIn', 'heart'); const U = L.U, p = giftSpot(L), q = calm ? 1 : clamp((t - g0) / 0.5, 0, 1); if (q <= 0) return; if (!over.hop) { over.hop = 1; Snd.fx('giftHop', 3); buzz('giftHop'); }
    /* it falls in and bounces, then it hops again and again, on a light that breathes, with the word under it: you cannot miss it, and it never opens by itself */
    const w = (V.t * 0.55) % 1, hop_ = calm || q < 1 ? 0 : w < 0.3 ? Math.sin(w / 0.3 * Math.PI) : w < 0.46 ? 0.35 * Math.sin((w - 0.3) / 0.16 * Math.PI) : 0, land = calm || q < 1 ? 0 : w > 0.3 && w < 0.42 ? 0.7 : w > 0.92 ? 0.55 : 0, fall = calm ? 0 : q < 0.55 ? (1 - (q / 0.55) ** 2) * 0.6 : 0.08 * Math.abs(Math.sin((q - 0.55) / 0.45 * Math.PI * 2)) * (1 - q), x = p.x, y = p.y - fall * (p.y + p.r * 2) - hop_ * p.r * 0.46, a = calm ? 0 : hop_ * Math.sin(V.t * 30) * 0.07, v = clamp(pr.gift ? pr.gift.v : 0, -0.3, 1), on_ = clamp((q - 0.55) * 3, 0, 1);
    const pop = calm ? 1 : spring(clamp((t - g0 + 0.16) / 0.3, 0, 1)), z = pop * (1 - 0.05 * clamp(v, 0, 1) + (land ? 0.012 : 0)), cx = V.W / 2, tx = p.x + p.r + 14 * U, s = n > 1 ? 'Open gifts' : 'Open gift';
    X.save(); X.translate(cx, p.by); X.scale(z, z); X.translate(-cx, -p.by); if (!calm) { const o = (V.t * 0.55) % 1, a1 = X.globalAlpha; X.globalAlpha = a1 * 0.45 * (1 - o); fillPill(cx, p.by, p.gw + 30 * U * o, p.h + 30 * U * o, WHITE); X.globalAlpha = a1; } fillPill(cx, p.by, p.gw, p.h, WHITE); T(s, tx, p.by, size(s, p.px, cx + p.gw / 2 - tx - 18 * U), INK, 1, 'left'); X.fillStyle = '#ded9ee'; X.beginPath(); X.ellipse(p.x, p.y + p.r * 0.96, p.r * 0.92 * (1 - hop_ * 0.3), p.r * 0.13, 0, 0, TAU); X.fill(); X.restore();
    X.save(); X.translate(x, y); X.rotate(a); squash(0, p.r, v || land, () => thing('gift', 0, 0, p.r, { still: 1 })); X.restore(); count_(x + p.r * 0.92, y - p.r * 0.8, n, Math.max(13, 15 * U), on_); p.now = { x, y };
    if (t > g0 + 0.25 && !un && !(over.veil > 0)) hit('gift', cx, p.by - 10 * U, p.gw + 8 * U, p.h + 34 * U, () => { const p = giftSpot(L).now; un = { s: 0, t: 0, x: p.x, y: p.y, col: CALM, was: CALM, ft: 9 }; over.from = p; Snd.fx('gift'); buzz('gift'); });
  }
  /** The tap on the large one. */
  function openIt() { un.s = 1; un.t = 0; un.rang = 0; Snd.fx('giftHop', 1); buzz('giftHop'); }
  const hurry = () => { if (un && un.t > 0.08 && un.t < OUT - BREATH) { un.t = OUT - BREATH; } };
  /** Now it is decided what is in it: at the last moment, while it holds its breath. */
  function lookIn() { const c = over.extra.length ? over.extra.shift() : S.gifts > 0 ? Game.openGift() : null; if (!c) return null; if (c.k === 'find' && fullSet(FIND(c.id).set)) over.extra.push({ k: 'set', set: FIND(c.id).set }); un.c = c; un.g = grade(c); if (c.k === 'find') ready_(c.id); return c; }
  /** Leaves the calm page. What you got last flies to where it belongs. */
  function giftsDone() {
    const G = giftL(), c = un.c, open = un.s === 1; un = null; if (open && c) { const b = rowOf(); if (b && !(over.w && over.w.ready && over.w.t === b.t && over.w.k === b.k)) { over.w = { ...b, act: b.t === 'up' || b.t === 'lv' ? nameOf(b) + ', ' + stepOf(b) : 'Get ' + nameOf(b) }; over.un = 0; } over.L = null; const L = overL(), to = goesTo(L, c); sent.push({ c, t: calm ? 9 : 0, x: G.cx, y: G.ty, r: G.tr, x1: to.x, y1: to.y, r1: to.r }); over.from = to; Snd.fx('slide'); } else { over.from = giftSpot(overL()); Snd.fx('back'); } } // while the calm page still covers everything, the picture makes room for a new button
  function another() { un.old = un.c; un.c = null; un.s = 1; un.t = calm ? 0 : -COME; un.rang = 0; un.was = un.col; un.col = CALM; un.ft = 0; un.fx = V.W; un.fy = giftL().cy; Snd.fx('slide'); }
  const deep = c => once('dp' + c, () => mix(c, '#0b0420', 0.36)); // a shade that is darker on every ground
  /** Flat rays that turn slowly. */
  function rays(x, y, n, k, c) { if (k <= 0) return; const r = Math.hypot(V.W, V.H) * k, a0 = calm ? 0 : V.t * 0.22; X.fillStyle = c; X.beginPath(); for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU, h = TAU / n / 4; X.moveTo(x, y); X.lineTo(x + Math.cos(a - h) * r, y + Math.sin(a - h) * r); X.lineTo(x + Math.cos(a + h) * r, y + Math.sin(a + h) * r); } X.fill(); }
  function opening(L) {
    const v = over.veil = calm ? un ? 1 : 0 : clamp((over.veil || 0) + frameT * (un ? 3.4 : -4), 0, 1), U = L.U, W = V.W, H = V.H, G = giftL();
    if (v > 0) { const p = over.from || { x: G.cx, y: G.cy }, full = reach(p.x, p.y); if (un) over.vcol = un.col; if (v >= 1) { X.fillStyle = un && un.ft < 0.4 ? un.was : over.vcol; X.fillRect(0, 0, W, H); } else { X.fillStyle = over.vcol || CALM; disc(p.x, p.y, full * (un ? ease(v) : v * v)); } }
    for (const q of sent) { q.t += frameT; const k = clamp(q.t / AWAY, 0, 1), e = k * k * (3 - 2 * k), y = lerp(q.y, q.y1, e) - Math.sin(k * Math.PI) * 70 * U; X.save(); X.globalAlpha *= clamp((1 - k) * 6, 0, 1); inside(q.c, lerp(q.x, q.x1, e), y, lerp(q.r, q.r1, e), 9); X.restore(); if (k >= 1) { q.done = 1; arrived(q); } } if (sent.some(q => q.done)) sent = sent.filter(q => !q.done);
    if (!un) { if (v > 0 && inn) hits = []; return; } hits = []; hit('hush', W / 2, H / 2, W, H, null); const t0 = un.t; un.t += frameT; un.ft += frameT; const t = un.t, { cx, cy, R } = G;
    if (un.ft < 0.4 && v >= 1) { const q = ease(un.ft / 0.4); X.fillStyle = un.col; if (q >= 1) X.fillRect(0, 0, W, H); else disc(un.fx, un.fy, reach(un.fx, un.fy) * q); }
    const ink = WHITE, gift = (x, y, r, sq, o) => { X.save(); if (o) X.globalAlpha *= clamp(1 - (o.open - 0.29) * 4, 0, 1); X.fillStyle = deep(un.col); X.beginPath(); X.ellipse(x, cy + R * 1.0, r * 0.95, r * 0.13, 0, 0, TAU); X.fill(); X.restore(); squash(x, y + r * 0.92, sq, () => thing('gift', x, y, r, { still: 1, ...o })); };
    if (!un.s) { // it stands there and waits for you
      un.big = 1; const k = calm ? 1 : clamp(t / 0.36, 0, 1), e = k * k * (3 - 2 * k), x = lerp(un.x, cx, e), y = lerp(un.y, cy, e) - Math.sin(k * Math.PI) * 60 * U, land = k < 1 ? 0 : Math.exp(-(t - 0.36) * 9) * Math.cos((t - 0.36) * 24), w = (t * 0.55) % 1, breathe = k < 1 || calm ? 0 : Math.sin(w * TAU) * 0.12, p = pr.giftBig ? pr.giftBig.v : 0;
      if (k < 1) thing('gift', x, y, lerp(30 * U, R, e), { still: 1 }); else gift(cx, cy, R, land + breathe + p * 1.2); const a = clamp((t - 0.3) / 0.16, 0, 1); count_(cx + R * 0.86, cy + R * 0.62, giftsLeft(), z(20), a); T('Tap to open', cx, cy + R + 58 * U, size('Tap to open', 30 * U, W - L.m * 2), ink, a);
      if (t > 0.3 || calm) { hits = []; hit('giftBig', W / 2, H / 2, W, H, openIt); } const bx = L.m + backR(), by = head(); X.save(); X.globalAlpha *= a; held('giftNo', bx, by, () => { X.fillStyle = tone(un.col, 0.34); disc(bx, by, 21 * U); X.strokeStyle = WHITE; X.lineWidth = 3.6 * U; X.lineCap = 'round'; const d = 6.6 * U; X.beginPath(); X.moveTo(bx - d, by - d); X.lineTo(bx + d, by + d); X.moveTo(bx + d, by - d); X.lineTo(bx - d, by + d); X.stroke(); }); X.restore(); hit('giftNo', bx, by, backR() * 2 + 12, backR() * 2 + 12, giftsDone); return; }
    if (t < 0) { const k = clamp(1 + t / COME, 0, 1), e = ease(k); if (un.old) inside(un.old, lerp(cx, -R * 2, k * k), G.ty - Math.sin(k * Math.PI) * 30 * U, G.tr, 9); gift(lerp(W + R * 1.6, cx, e), cy - Math.abs(Math.sin(k * Math.PI * 1.5)) * (1 - k) * 90 * U, R, k > 0.9 ? 0.4 : 0); return; }
    if (t0 < 0) un.old = null;
    if (t < OUT) { // it trembles, more and more, then it crouches and is quite still
      hit('hurry', W / 2, H / 2, W, H, hurry, { quick: 1 }); const w = clamp(t / (OUT - BREATH), 0, 1), b = clamp((t - OUT + BREATH) / BREATH, 0, 1); if (!un.c && b > 0 && !lookIn()) { giftsDone(); return; }
      if (b > 0 && un.rang < 9) { un.rang = 9; Snd.fx('giftOpen', BREATH); buzz('giftOpen'); } else if (b <= 0) { const n = Math.floor(w * w * 5) + 1; if (n > un.rang) { un.rang = n; if (n > 1) Snd.fx('giftHop', n); buzz('tick'); } }
      const still = b > 0 ? 0 : w, hop_ = b > 0 || calm ? 0 : Math.abs(Math.sin(w * w * Math.PI * 5)) * 13 * U * (0.4 + w), s = 1 + 0.1 * w - 0.02 * b; X.save(); X.translate(cx, cy + R * 0.92); X.rotate(calm ? 0 : Math.sin(t * 47) * 0.085 * still); X.scale(s, s); X.translate(-cx, -cy - R * 0.92); gift(cx, cy - hop_, R, b > 0 ? 1.5 * ease(b * 1.6) : 0.12 * Math.sin(t * 60) * w); X.restore(); return; }
    // open: the lid flies, the colour of the page says how good it is, and the thing rises and gets big
    const c = un.c, g = un.g, e = t - OUT, lift = calm ? 1 : clamp(e / (0.4 + 0.08 * g), 0, 1), up = spring(lift), ty = lerp(cy - R * 0.2, G.ty, calm ? 1 : up), z1 = [0, 0.92, 1, 1.2][g];
    if (t0 < OUT) { un.was = un.col; un.col = gcol(c); if (un.col !== un.was) { un.ft = 0; un.fx = cx; un.fy = cy; } if (g === 3) { Snd.fx(c.k === 'set' ? 'set' : 'treasure'); buzz(c.k === 'set' ? 'set' : 'treasure'); } else if (c.k === 'heart') { Snd.fx('heart'); buzz('heart'); } else if (c.k === 'gem') { Snd.fx('gem'); buzz('gem'); } un.n = 0; }
    if (g > 1) rays(cx, ty, g === 3 ? 14 : 9, calm ? 1 : ease((e - 0.08) / 0.5), tone2(un.col, g === 3 ? 0.13 : 0.09));
    if (e < 1.3 && !calm) { const n = [0, 9, 18, 34][g], C = [GOLD, WHITE, c.k === 'find' ? Thing.tint(c.id) : tone2(un.col, 0.55)]; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (hash(i + 1) - 0.5) * [0, 2.2, 3, 4.6][g], s = R * (2.6 + 3.4 * hash(i + 40)) * (0.75 + g * 0.16), q = e / (0.8 + 0.5 * hash(i + 9)); if (q >= 1) continue; const d = (1 - Math.pow(1 - q, 2.2)) * s * 0.62; X.fillStyle = C[i % 3]; disc(cx + Math.cos(a) * d, cy - R * 0.4 + Math.sin(a) * d + q * q * R * 2.4, (3 + 5 * hash(i + 20)) * U * (1 - q * q)); } }
    const punch_ = calm ? 0 : Math.exp(-Math.max(0, e - 0.42) * 6) * Math.sin(Math.max(0, e - 0.42) * 22) * 0.09 * g, bob = calm ? 0 : Math.sin(e * 2.2) * 4 * U; X.save(); X.translate(cx, ty + bob); X.rotate(calm ? 0 : (1 - lift) * -0.5); X.scale(1 + punch_, 1 - punch_); inside(c, 0, 0, G.tr * z1 * (0.28 + 0.72 * up), e); X.restore();
    if (e < 0.46 && !calm) { const q = e / 0.46; X.save(); X.globalAlpha *= clamp((1 - q) * 3, 0, 1); gift(cx, cy + q * q * q * H * 0.62, R * 1.08, 0, { open: 0.29 + 0.71 * Math.min(1, q) }); X.restore(); } // the box stands in front of what comes out of it, and drops away
    const a = clamp((e - 0.34) / 0.14, 0, 1), y0 = G.say + (g === 3 ? R * 0.14 : 0), max = W - L.m * 2, run = calm ? 1 : ease((e - 0.34) / 0.6), shown = c.k === 'coins' ? points(Math.round(c.n * run / 10) * 10) + ' coins' : words(c), px = size(words(c), (g === 3 ? 50 : 44) * U, max), y1 = y0 + 24 * U + px * 0.62, k1 = calm ? 1 : spring((e - 0.34) / 0.32);
    if (c.k === 'coins' && !calm) { const n = Math.floor(run * (g > 1 ? 9 : 5)); if (n > un.n) { un.n = n; Snd.fx('coin', n); } } T('You got', cx, y0, z(20), ink, a); X.save(); X.translate(cx, y1); X.scale(0.5 + 0.5 * k1, 0.5 + 0.5 * k1); T(shown, 0, 0, px, ink, a); X.restore();
    const y2 = y1 + px * 0.62 + 20 * U; if (c.k === 'find') sixOf(c, cx, y2 + 10 * U, e - 0.62, U); else if (c.k === 'set') { T(under(c), cx, y2, size(under(c), z(20), max), ink, a); setPrize(cx, y2 + 40 * U, 24 * U, ink, clamp((e - 0.5) / 0.2, 0, 1)); } else if (under(c)) T(under(c), cx, y2, size(under(c), z(20), max), ink, a);
    // the way on: only when you say so
    const wait = [0, 0.75, 0.95, 1.35][g], b = clamp((e - wait) / 0.24, 0, 1), n = giftsLeft(), bw = Math.min(max, 250 * U), bh = Math.max(52, 62 * U); if (b > 0 || calm) { pill('giftNext', cx, G.by, bw, bh, { word: n ? 'Open next' : 'Nice', fill: WHITE, ink: INK, px: z(23), pop: calm ? 1 : Math.max(0.01, spring(b)), e: { a: clamp(b * 3, 0, 1), y: 0 } }, b > 0.5 ? () => { if (n) another(); else giftsDone(); } : null); if (n) count_(cx + bw / 2 - 12 * U, G.by - bh / 2 + 3 * U, Math.max(n, 1), z(16), b, 1); }
  }
  /** The set a treasure belongs to: the ones you have, the empty places, and the new one drops into its own. */
  function sixOf(c, x, y, e, U) {
    const l = setOf(FIND(c.id).set), n = l.filter(f => got(f.id)).length, r = 18 * U, st = Math.min(53 * U, (V.W - M() * 2) / 6), a = clamp((e + 0.2) / 0.2, 0, 1); if (a <= 0) return;
    l.forEach((f, i) => { const px = x + (i - 2.5) * st, mine = f.id === c.id, q = mine ? clamp((e - 0.1) / 0.3, 0, 1) : 1, has = got(f.id); X.save(); X.globalAlpha *= a; X.fillStyle = deep(gcol(c)); disc(px, y, r * 1.3); if (has && q > 0) { const s = calm ? 1 : q < 1 ? 2.4 - 1.4 * q * q : 1 + (mine ? 0.25 * Math.exp(-Math.max(0, e - 0.4) * 9) * Math.cos((e - 0.4) * 26) : 0); X.globalAlpha *= clamp(q * 3, 0, 1); thing(f.id, px, y - (1 - q) * 46 * U, r * s, { still: 1 }); } X.restore(); });
    { const b = clamp((e - 0.3) / 0.14, 0, 1); if (wideS()) T(n + ' of 6', x + st * 3 + 12 * U, y, z(18), WHITE, b, 'left'); else T(n + ' of 6', x, y + r * 1.3 + 20 * U, z(18), WHITE, b); } if (!un.six && e > 0.4) { un.six = 1; Snd.fx('goalStep', n); buzz('land'); }
  }
  /** What was in it, as one large thing. */
  function inside(c, x, y, r, t) { if (r < 1) return; if (c.k === 'gem') { if (c.n > 1) for (const d of [-1, 1]) thing('gem', x + d * r * 0.72, y + r * 0.3, r * 0.52); thing('gem', x, y, r * 0.8); return; } if (c.k === 'coins') { const n = 5; for (let i = 0; i < n; i++) { const a = i / n * TAU - Math.PI / 2, d = r * 0.62; Uni.chip(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.36, t * 3 + i); } Uni.chip(x, y, r * 0.52, 0.25); } else if (c.k === 'heart') { const b = calm ? 0 : Math.max(0, Math.sin(t * 8)) * 0.08; heart(x, y, r * (1 + b)); } else if (c.k === 'shield') Uni.sign('shield', x, y, r); else if (c.k === 'set') { const l = FINDS.filter(f => f.set === c.set); l.forEach((f, i) => { const a = i / l.length * TAU - Math.PI / 2 + (calm ? 0 : t * 0.5); thing(f.id, x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85, r * 0.36); }); } else thing(c.id, x, y, r); }
  /** Where it belongs: coins to the coins, a heart to the button that needs it, a shield to play, a treasure home. */
  const goesTo = (L, c) => c.k === 'coins' || c.k === 'set' ? { x: V.W / 2 + sideX(), y: L.dock - 6 * L.U, r: 14 * L.U } : c.k === 'gem' ? { x: V.W / 2 + sideX() + 26 * L.U, y: L.dock - 34 * L.U, r: 13 * L.U } : c.k === 'find' ? { x: L.m + 20 * L.U, y: head(), r: 11 * L.U } : { x: V.W / 2, y: L.dock, r: 14 * L.U };
  function arrived(q) { const c = q.c; if (c.k === 'gem') { over.moreG = (over.moreG || 0) + c.n; Snd.fx('goalStep', 5); buzz('gem'); return; } if (c.k === 'coins' || c.k === 'set') { const n = c.k === 'set' ? 500 : c.n; over.more = (over.more || 0) + n; over.moreT = 0; Snd.fx('coin', 5); buzz('coin'); } else { Snd.fx('land'); buzz('tick'); } }
  const FLY = 0.42, flies = R => calm ? 0 : Math.min(14, R.coins || 0), flyAt = i => GOAL(over.R) + 0.3 + i * 0.045;
  /** How much of the coins has landed, 0..1. */
  const landed = t => { const n = flies(over.R); if (!n) return 1; let k = 0; for (let i = 0; i < n; i++) if (t >= flyAt(i) + FLY) k++; if (inn && k > (over.landed || 0)) { over.landed = k; Snd.fx('coin', k); } return k / n; };
  function flight(t, x0, y0, x, y) { if (!inn) return; const n = flies(over.R); for (let i = 0; i < n; i++) { const q = (t - flyAt(i)) / FLY; if (q <= 0 || q >= 1) continue; const k = q * q * (3 - 2 * q), a = hash(i + 3) - 0.5; Uni.chip(lerp(x0, x, k), lerp(y0, y, k) - Math.sin(k * Math.PI) * (hadGift() ? 60 + a * 6 : 92 + a * 50) * u(), (10 - k * 2) * u(), q * 9 + i); } }
  /** A thing you want, as a round picture. */
  function portrait(G, x, y, r) {
    if (r < 2) return; const pal = G.t === 'pal' || G.t === 'up'; X.fillStyle = !pal ? tint(G.k) : near(pbg(G.k), over.bg) ? tone(over.bg, 0.4) : pbg(G.k); disc(x, y, r); X.save(); X.beginPath(); X.arc(x, y, r, 0, TAU); X.clip();
    if (pal) mini(G.k, x, y + r * 0.08, r * 0.54); else boost(G.k, x, y, r * 0.6, have(G.k) ? null : tone(NIGHT, 0.6)); X.restore();
  }
  /** Where the home card, the end screen and the shelf send you. */
  const seeIt = G => { tap(); Game.quit(); if (G.t === 'news' || G.t === 'orb' || G.t === 'lv') { go('orbs'); go('orb'); pick = G.k; turnT = 9; still(); } else meet(G.k, G.t === 'up' ? G.i : -1); };
  /* The end in four beats: the blow (Game.hold), the picture falls in (LAND), the score runs up (RUN to RAN), and then the nearest goal slides in. */
  const LAND = 0.3, RUN = 0.52, ran = R => RUN + clamp(0.2 + String(R.score).length * 0.07, 0.28, 0.56), GOAL = R => ran(R) + 0.04;
  function bottom(L, t, come) {
    const G = over.w, R = over.R, W = V.W, U = u(), c = over.bg, k = say3(c), y = L.dock, x = sideX(), lx = W / 2 - x, rx = W / 2 + x, lab = 53 * U, g0 = GOAL(R); { const b = over.q !== undefined ? Tale.button(over.q) : [1, 1, 0, 0]; /* your light is in it */ held('start', W / 2, y, () => { if (!inn && (revive && over.q >= Tale.LOSE.there || cur === 'home')) return; /* it has left the page */ X.save(); X.translate(W / 2, y - b[2] * 9 * U); X.scale(b[0], b[1]); if (b[3]) { X.fillStyle = 'rgba(255,246,214,.5)'; disc(0, 0, PR() * 1.13); } playDot(0, 0, PR(), c, come(0.5), V.t); X.restore(); }); }
    const part = landed(t), n = (R.coins || 0) + (over.more || 0), free = free_(); let gy = y - 6 * U, slide = calm ? 0 : (1 - ease((t - g0) / 0.26)) * 70 * U;
    if (n) { const e = come(g0 - 0.12), q = clamp((t - g0) / 0.4, 0, 1), s = '+' + Math.round((R.coins || 0) * (calm ? 1 : ease(q)) + over.moreN), bump = calm ? 1 : 1 + 0.12 * Math.sin(q * Math.PI) + (over.moreT < 0.25 ? 0.25 * Math.sin(over.moreT / 0.25 * Math.PI) : 0); X.save(); X.globalAlpha *= e.a; Uni.chip(rx + slide, gy, 25 * U * bump, calm ? 0.25 : 0.25 + (1 - ease(q)) * 6); T(s, rx + slide, y + lab - 6 * U, size(s, 23 * U, x - PR() + 60 * U), k); X.restore(); }
    { const m = (R.gems || 0) + (over.moreG || 0); if (m) { const e = come(g0), p = z(16), s = '+' + m, gx = rx + slide + 27 * U, y1 = gy - 27 * U; X.save(); X.globalAlpha *= e.a; const w = p * 1.5 + wide(s, p) + 14 * U; fillPill(gx - 6 * U, y1, w, 28 * U, WHITE); thing('gem', gx - 6 * U - w / 2 + 8 * U + p * 0.55, y1, p * 0.6, { still: 1 }); T(s, gx - 6 * U - w / 2 + 11 * U + p * 1.2, y1, p, INK, 1, 'left'); X.restore(); } }
    const offer = hadGift() || (G && G.ready); if (offer) { const y0 = L.A - (hadGift() ? 62 : 40) * U, y1 = y - PR() - 8 * U; hit('hush', W / 2, (y0 + y1) / 2, W, y1 - y0, null); } // a finger that just misses these must not start a new run
    if (!G) return; const e = come(g0), orb = G.t === 'orb', v = orb ? lerp(G.from, G.v, ease((t - g0 - 0.2) / 0.4)) : lerp(G.from, G.v, part), left = Math.max(0, Math.round(G.of - v)), full = clamp(v / G.of, 0, 1), ready = G.ready && full >= 1; if (ready && inn && free && !over.un && t > g0 + 0.2) { over.un = 1; over.unT = t; if (G.t === 'news' || G.from < G.of) { Snd.fx('unlock'); buzz('chain'); } } const rt = ready && over.un ? t - over.unT : 0, pop = ready && over.un ? (calm ? 1 : spring(rt / 0.32)) : 0;
    const r = 27 * U * (1 + 0.12 * pop) + (over.landed && part < 1 ? 1.5 * U : 0), px = lx - slide; X.save(); X.globalAlpha *= e.a; held('meet', px, gy, () => { portrait(G, px, gy, r); X.lineCap = 'round'; X.strokeStyle = tone(c, 0.3); ring(px, gy, r + 6 * U, 6 * U); X.strokeStyle = near(c, GOLD) ? WHITE : GOLD; if (full > 0.005) ring(px, gy, r + 6 * U, 6 * U, -Math.PI / 2, -Math.PI / 2 + TAU * full); });
    const s = ready ? (G.t === 'news' ? 'New boost' : nameOf(G)) : left + ' to ' + (G.t === 'up' ? stepOf(G) : nameOf(G)); T(s, px, y + lab - 4 * U, size(s, z(15), lx * 2 - 12), k); X.restore();
    if (n && !orb && G.t !== 'news') flight(t, rx, y - 6 * U, lx, y - 6 * U);
    if (t > g0) hit('meet', lx, gy, r * 2.6, r * 2.6, () => seeIt(G)); const slot = giftsLeft() ? 0 : L.A; if (ready && pop && free && slot) { /* quieter than going on and than play: a shade of the ground */ const px = z(18), pr_ = G.t === 'news' ? '' : points(G.of), w = Math.min(W - L.m * 2, wide(G.act, px) + (pr_ ? px * 2.25 + wide(pr_, px) : 0) + 46 * U); pill('get', W / 2, slot, w, 48 * U, { ground: c, word: G.act, price: G.t === 'news' ? 0 : G.of, fill: tone(c, 0.3), ink: say3(tone(c, 0.3)), px, e: { a: clamp(pop * 2, 0, 1) * (inn ? 1 : e.a), y: 0 }, pop: Math.max(0.01, pop) }, () => seeIt(G)); }
  }
  /** What ended it, in words that sound right for each part of a run. */
  const KILLER = { chase: 'A hunter', pounce: 'A jumper', pack: 'The pack', king: 'The king', long: 'The long one', whirl: 'A whirlpool', bolt: 'Lightning', crack: 'The ground', planet: 'A planet', tide: 'The great wave', comet: 'A comet',
    ball: 'A boulder', slide: 'The avalanche', trap: 'A hungry flower', log: 'A log', python: 'The great snake', twister: 'A sand whirl', worm: 'The great worm' };
  /** It names what really hit you, not the part of the run. */
  const gotYou = (R, K) => K.who ? K.who + ' got you' : (K.k === 'wall' ? 'A wall' : KILLER[K.kind] || (K.maw ? 'The deep' : K.k === 'blast' ? 'A blast' : 'An arrow')) + ' got you';
  /** The best thing you did in this run, in a few words, or nothing. */
  const feat = R => R.longest ? (over.share ? 'Popped a ' : 'You popped a ') + R.longest : R.streak > 2 ? R.streak + ' crashes in a row' : '';
  /** The one small celebration over the score. */
  const newsOf = (R, K) => K.best ? 'New best' : R.day && R.day.done ? 'Today is done: a gift' : R.longBest ? 'Longest yet: ' + R.longest : R.newLvl ? 'Further than ever' : nearBest(R) ? points(nearBest(R)) + ' to your best' : R.day && !over.share ? 'Today: ' + points(R.day.got) + ' of ' + points(R.day.n) + ' ' + R.day.unit : feat(R);
  /** How much was missing to your best score, if it was close: 15 of 100 or less. */
  const nearBest = R => !over.share && !R.isBest && R.score > 0 && R.best > R.score && R.best - R.score <= R.best * 0.15 ? R.best - R.score : 0;
  function overL() {
    const R = over.R, K = over.K, W = V.W, H = V.H, key = [W, H, V.top, V.bottom, over.share].join(); if (over.L && over.L.key === key) return over.L;
    const m = M(), U = u(), s = points(R.score), o = { key, m, U, s };
    // from the floor up
    const g = clamp((H - 568) / 300, 0, 1), top = V.top + (over.share ? m : 0), G = over.w; o.dock = dockY(); o.A = o.dock - PR() - 52 * U; o.info = over.share ? H - m - 40 * U : hadGift() ? o.A - 72 * U : G && G.ready ? o.A - 40 * U : o.dock - PR() - 22 * U;
    const best = K.best, w0 = W - m * 2, room = o.info - 24 * U - top, most = room * (s.length < 2 ? 0.2 : 0.3) / CAP; o.px = Math.min(w0 / figures(s).w, most); o.run = Math.min(w0 / slots(s).w, most); o.sh = o.px * CAP; // run: its size while it runs, px: when it stands
    const seen = Pal.stand(K.pal || 'dot', K.form || 0), wide = seen.l + seen.r > 2.7; /* how far it really reaches, so that it never lies on the score */
    o.moment = newsOf(R, K) ? 1 : 0; const pal = (best && K.pal && K.pal !== 'dot' ? 0.86 : 1) * (wide ? 0.85 : 1), dnK = seen.d, icons = top + (over.share ? 0 : m * 0.7 + 52 * U);
    o.base = o.info - (over.share ? 25 : 16) * U; // base: the foot of the last line of the score
      const zb = o.base - o.sh - (o.moment ? 100 : 54) * U, zh = zb - top, side = K.k === 'wall' ? K.px < K.gap ? 1 : -1 : 0, a = best ? 0.9 : side ? side > 0 ? 0 : Math.PI : K.k === 'blast' ? Math.hypot(K.px - K.x, K.py - K.y) > 6 ? Math.atan2(K.py - K.y, K.px - K.x) : 0.9 : K.a, c = Math.cos(a), q = Math.sin(a), up = q < -0.3; const side_ = wide ? 1.35 : 0.84; let r = Math.min(W * 0.3, zh * (up ? 0.25 : 0.272)) * pal; if (best) r = Math.min(W * 0.27, zh * 0.3) * pal;
      o.R = r; o.x = best ? W / 2 : clamp(W / 2 + c * W * 0.17, r * side_, W - r * side_); o.y = best ? top + zh * 0.54 : up ? top + r * (K.pal && K.pal !== 'dot' ? 1.32 : 1) + 14 * U + zh * 0.05 : clamp(top + zh * (0.56 + 0.16 * q), top + r, zb - r * dnK - 4 * U);
      if (!best && !up && Math.abs(c) > 0.8) o.y = Math.min(Math.max(o.y, icons + r * 0.2 + r), Math.max(top + r, zb - r * dnK - 4 * U)); let h = r * (best ? K.kind === 'king' ? 0.3 : 0.16 : K.kind === 'king' ? 0.98 : 0.66), hx, hy; // the head bites into you. Its tail leaves the page, or ends before the score
      for (let i = 0; i < 24; i++) { const d = r + h * (best ? 0.9 : 0.5); hx = o.x - c * d; hy = o.y - q * d; const ty = hy - q * h * 5.2, tx = hx - c * h * 5.2; if (hy + h < zb && (ty < zb || tx < -20 || tx > W + 20 ? (q >= 0 || hy + (tx < 0 ? hx / Math.max(0.01, c) * -q : (W - hx) / Math.max(0.01, -c) * -q) + h * 0.3 < zb || ty < zb) : false)) break; h *= 0.93; }
      if (!best && side) { o.side = side; o.x = W / 2 + side * W * 0.05; o.y = clamp(top + zh * 0.64, top + r * 2.1, zb - r * dnK); h = r * 0.44; hx = o.x + side * r * 0.92; hy = o.y - r * 1.14; } // the wall lies on your head
      if (!best && K.k === 'blast') { h = Math.min(r * 1.12, (zb - top) * 0.3); for (let i = 0; i < 16; i++) { const d = r + h * 0.62; hx = o.x - c * d; hy = o.y - q * d; if (hy + h * 1.05 < zb) break; h *= 0.92; } }
    if (!best && K.kind === 'king' && q > -0.3) { const r2 = Math.min(r, zh * 0.225); o.y = Math.min(Math.max(o.y, top + r2 * (1 + 2.1 * Math.max(0, q))), zb - r2 * dnK * 0.85); o.R = r = r2; h = r2 * 0.86; hx = o.x - c * (r + h * 0.85); hy = o.y - q * (r + h * 1.32); } // the boss needs room above you
    if (!best && K.maw) { h = r * 0.62; hx = o.x; hy = o.y + r * 0.84; } // it has risen to your feet, and the score stands on it
      o.h = h; o.hx0 = hx; o.hy0 = hy; o.a = a; o.zb = zb;
    if (!best) { // the ground: you lie on it, and what breaks off comes to rest on it. low: struck from below, so nothing holds you but the thing itself
      const kind = kindOf(K), D = o.D = K.maw ? [0, -1] : K.k === 'wall' ? [0, 1] : [Math.cos(a), Math.sin(a)], lim = zb - 12 * U, stand_ = () => { o.P = struck(o); return o.S = Pal.stand(K.pal || 'dot', K.form || 0, o.P.from, o.P.hr, o.P.deep); }; let S_ = stand_(); o.low = D[1] < (K.maw ? 0 : -0.6);
      { const f = Math.min(1, (W - 24) / ((S_.l + S_.r) * o.R), zh * 0.66 / ((S_.u + S_.d) * o.R)); if (f < 1) { o.R *= f; o.h *= f; o.hx0 = o.x + (o.hx0 - o.x) * f; o.hy0 = o.y + (o.hy0 - o.y) * f; } } // a tall or wide one is drawn smaller
      if (o.low && !K.maw) { // it comes up out of the ground (what has a tail), or it stands there, and you lie on top of it
        o.hole = kind === 'dart' || kind === 'chase' || kind === 'pounce' || kind === 'pack' ? 1 : 0; const hr = kind === 'king' ? 0.7 : K.k === 'blast' ? 0.75 : 0.62, out = kind === 'king' ? 1.45 : o.hole ? 0.62 : 1, n = -D[1]; o.h = o.R * hr; S_ = stand_(); o.R = Math.min(o.R * 1.05, (lim - top - 8 * U) / (S_.u + n * (o.P.deep + hr) + out * hr)); o.h = o.R * hr; o.floor = lim; o.hy0 = lim - out * o.h; o.y = o.hy0 - n * (o.P.deep * o.R + o.h); o.hx0 = o.x - D[0] * (o.P.deep * o.R + o.h);
      } else { o.floor = K.maw ? lim : o.y + o.R * S_.d; const to = up || o.floor < lim - 0.2 * o.R ? lim - (up ? 0 : 0.2 * o.R) : Math.min(o.floor, lim), dy = K.maw ? 0 : to - o.floor; o.y += dy; o.hy0 += dy; o.floor += dy; }
      { const l = S_.l * o.R + 8, r = W - S_.r * o.R - 8, x = l > r ? (l + r) / 2 : clamp(o.x, l, r); o.hx0 += x - o.x; o.x = x; } o.floor = o.low ? lim : o.y + o.R * S_.d; if (o.floor > lim) { const d = o.floor - lim; o.y -= d; o.hy0 -= d; o.floor = lim; } o.gear = gearOf(o, K); o.bits = scatter(o, K);
    }
    return over.L = o;
  }
  /** How far the camera has fallen in, faster and faster until it lands: f 0..1, r the size of the dot, and where the dot is. */
  function jump(L, t) { const r0 = 19.5 /* as large as you are drawn in a run */, q = clamp((t - 0.04) / (LAND - 0.04), 0, 1), e = calm ? 1 : Math.pow(q, 1.9), r = r0 * Math.pow(L.R / r0, e), f = (r - r0) / (L.R - r0); return { f, r, x: lerp(over.K.px, L.x, f), y: lerp(over.K.py, L.y, f), s: r / r0 }; }
  api.cam = t => { if (!over.R) opened(); if (!over.R) return null; const J = jump(overL(), t); return { ...J, px: over.K.px, py: over.K.py, bg: over.bg }; };
  function opened() { const R = Game.result, K = Game.hit; if (!R || !K) return; const g = ground(K.uni, K.col); over = { R, K: { ...K, best: R.isBest && K.was > 0 }, bg: g.bg, bad: g.bad, w: wish(R), n: 0, ask: canGo() ? { t: 0, n: ASK + 1 } : null, gifts: S.gifts, extra: (R.sets || []).map(q => ({ k: 'set', set: q.set || q })), more: 0, moreN: 0, moreT: 9 }; Tale.know(K.pal || 'dot', K.form || 0); un = null; sent = []; api.ground = g.bg; }
  /** Where you were struck: from which side, how large the thing is against you, and how deep it lies (1: at the skin). */
  const struck = L => { const K = over.K; if (K.maw) return { from: Math.PI / 2, hr: 8, deep: 0.8 }; if (K.kind === 'king' && L.h > L.R * 0.9) return { from: L.a + Math.PI, hr: 0.66, deep: 0.67 }; if (K.k === 'wall') return { from: -Math.PI / 2, hr: 8, deep: 0.74 }; if (K.k === 'blast') return { from: L.a + Math.PI, hr: L.h / L.R, deep: 1 - 0.38 * L.h / L.R }; return { from: L.a + Math.PI, hr: L.h / L.R, deep: 1 - 0.5 * L.h / L.R }; };
  /* ---- the blow, as it really goes. Everything here depends only on the time t, so it can also run backwards: that is how one more chance looks. ----
     w: how much weight is behind it, burst: it swells instead of being squashed, spin: it turns you, more: others that bite a moment later [angle beside it, when]. A kind that is not in the list hits like a dart. */
  const BLOWS = { dart: { w: 0.9 }, chase: { w: 1.05 }, pounce: { w: 1.25 }, pack: { w: 0.8, more: [[0.8, 0.08], [-0.8, 0.15]] }, wall: { w: 1.3 }, blast: { w: 1.45, burst: 0.34 }, maw: { w: 1.2 }, king: { w: 1.7 }, whirl: { w: 1.1, spin: 1 }, bolt: { w: 1.15 }, crack: { w: 1.1 }, planet: { w: 1.6 },
    ball: { w: 1.6 }, slide: { w: 1.5 }, trap: { w: 1.2 }, log: { w: 1.5 }, python: { w: 1.5 }, twister: { w: 1.1, spin: 1 }, worm: { w: 1.7 } };
  const kindOf = K => K.maw ? 'maw' : K.kind || K.k, fall = (e, T) => e <= 0 ? 0 : e < T ? 4 * (e / T) * (1 - e / T) : e < T * 1.45 ? 0.8 * ((e - T) / (T * 0.45)) * (1 - (e - T) / (T * 0.45)) : 0; // fall: one hop that takes T, and a small one after it
  /** Where everything is, t seconds after the field stood still. Lengths in units of your circle. */
  function moves(L, t) {
    const K = over.K, m = Pal.stuff[K.pal || 'dot'], B = BLOWS[kindOf(K)] || BLOWS.dart, w = clamp(B.w / m.w, 0.6, 1.6), [c, q] = L.D, e = t - LAND, fd = L.P.deep, soft = clamp(m.give / 0.36, 0, 1), o = { e, w, soft, B, s: 0, s2: 0, x: 0, y: 0, rot: 0, deep: 1, far: 1, dmg: 0, wave: null, shut: 0, ts: 0, sea: 0 }, tp = 0.06;
    if (e < 0) { o.x = -c * 0.45 * w; o.y = L.low ? 0.16 : 0; o.far = 1 + 0.34 * clamp(-e / 0.1, 0, 1); o.ts = -0.16 * clamp(1 + e / 0.12, 0, 1); return o; }
    const z = e - tp, osc = z > 0 ? Math.exp(-m.damp * z) * Math.cos(m.hz * z) : Math.sin(e / tp * Math.PI / 2), k0 = clamp(m.give * w * 1.1, 0, 0.35), d0 = Math.max(0.16, fd - (0.08 + 0.42 * m.give) * w);
    o.s = k0 * osc; o.deep = z > 0 ? fd + (d0 - fd) * osc : lerp(1, d0, osc); const rb = (1 - soft) * 0.4, r1 = clamp(z / 0.2, 0, 1), r2 = clamp((z - 0.2) / 0.12, 0, 1); o.far = o.deep + rb * (Math.sin(r1 * Math.PI) + 0.25 * Math.sin(r2 * Math.PI)); // what is hard throws it back, and it falls against you again
    o.dmg = z > 0 ? 1 - 0.4 * Math.exp(-14 * z) + 0.4 * soft * Math.exp(-m.damp * 0.8 * z) * Math.sin(m.hz * 0.8 * z) : 0.6 * e / tp; if (m.wave && e < 0.9) { const a = e * 8.5, n = Math.floor(a / Math.PI); o.wave = [n % 2 ? Math.PI - a % Math.PI : a % Math.PI, m.wave * w * Math.exp(-4 * e)]; }
    if (e < 0.36) o.shut = 1; o.ts = 0.26 * (1.25 - soft * 0.7) * Math.exp(-11 * e) * Math.cos(25 * e);
    o.x = -c * 0.45 * w * Math.exp(-9 * e); o.rot = (c * 0.26 * w + (B.spin ? 0.3 : 0)) * Math.exp(-5 * e) * Math.sin(11 * e);
    const T = L.low ? 0.46 : Math.abs(c) > 0.45 ? 0.3 : 0.26, t0 = L.low || Math.abs(c) > 0.45 ? 0.02 : 0.15, up = L.low ? Math.min(0.62 * w, Math.max(0.12, (L.y - V.top) / L.R - L.S.u + 0.3)) : Math.max(Math.abs(c) * 0.3 * w, 0.2 * soft * w * Math.max(0, q)); o.y = (L.low ? 0.16 * Math.exp(-12 * e) : 0) - up * fall(e - t0, T); const l = e - t0 - T; if (l > 0) o.s2 = (0.05 + 0.15 * soft) * Math.min(1, up * 3) * Math.exp(-10 * l) * Math.sin(Math.min(l * 30, l * 30));
    if (L.low) o.sea = 0.3 * w * Math.exp(-6 * e) * Math.sin(9 * e); return o;
  }
  /* What breaks off you, worked out once for the whole blow: 60 places a second for STEPS steps. Units of your circle, 0, 0: under you on the ground. */
  const STEPS = 130;
  function scatter(L, K) {
    const m = Pal.stuff[K.pal || 'dot'], B = BLOWS[kindOf(K)] || BLOWS.dart, w = Math.sqrt(clamp(B.w / m.w, 0.7, 1.6)), [c, q] = L.D, R = L.R, d = (L.floor - L.y) / R, S_ = L.S, band = Math.max(0.06, (L.zb - L.floor - 3 * L.U) / R), xl = -L.x / R + 0.1, xr = (V.W - L.x) / R - 0.1, sea = K.maw ? -d + L.P.deep + 0.02 : 0, list = []; let n = 0;
    const all = m.bits.map(b => ((K.form || 0) > 2 && { leaf: 1, ember: 1 }[b[0]] ? [b[0] + 'Max', ...b.slice(1)] : b)).concat(kindOf(K) === 'blast' ? [['ink', 4, 0.05, 0.12, 'solid']] : []);
    for (const [pic, many, r0, r1, how] of all) for (let i = 0; i < many; i++) {
      const h = j => hash(++n * 1.7 + j), a = h(1), b = h(2), g = h(3), v = h(4), r = 1.3 * lerp(r0, r1, a * a), at = lerp(xl, xr, (i * 0.618 + 0.3 * v + 0.2) % 1), side = how === 'gas' || how === 'spark' ? i % 2 ? 1 : -1 : at < 0 ? -1 : 1, // at: where it comes to lie
        P = new Float32Array(STEPS * 4), o = { pic, how, r, P, land: 99, back: i % 3 === 0 || how === 'gas' || pic === 'ink' || !!K.maw, late: 0.02 * (i % 3), sea: K.maw ? 1 : 0 };
      const flat = how === 'drop' ? 0.34 : how === 'coin' ? 0.3 : how === 'rag' ? 0.4 : 0.62, foot = (K.maw ? sea : band * (0.15 + 0.85 * b)) - r * flat; const rim = Math.min(0.85, L.P.hr) * (0.75 + 0.35 * g); let x = -c * 0.8 + Math.abs(q) * side * rim, y = -d - q * 0.8 + c * side * rim, vx, vy, turn = v * 6, spin = side * (3 + 9 * g), life = 9;
      if (how === 'gas') { const an = Math.atan2(-q, -c) + side * (0.6 + 0.9 * b); vx = Math.cos(an) * (1.5 + 2.4 * g) * w; vy = Math.sin(an) * (1.2 + 1.6 * g) * w - 0.5; life = 0.6 + 0.6 * v; }
      else if (how === 'spark') { const an = Math.atan2(-q, -c) + side * (0.35 + 1.2 * b); vx = Math.cos(an) * (5 + 6 * g); vy = Math.sin(an) * (5 + 6 * g); life = 0.22 + 0.34 * v; }
      else { vy = -(1.8 + 6.4 * g) * w * (q < -0.5 ? 0.6 : 1); if (y > -0.3) y = -0.3; const G = how === 'ember' ? 13 : 25, T = (-vy + Math.sqrt(vy * vy + 2 * G * Math.max(0.1, foot - y))) / G, out = i % 6 === 5; const to = out ? at * 2.2 + side * 1.2 : at; vx = (to - x) * 3.2 / (1 - Math.exp(-3.2 * T * (how === 'drop' || how === 'rag' ? 1 : 1.3))); if (how === 'ember') life = 0.9 + 0.8 * v; }
      for (let k = 0; k < STEPS; k++) {
        const u = k / 60; P[k * 4] = x; P[k * 4 + 1] = y; P[k * 4 + 2] = how === 'spark' || (how === 'drop' && o.land > u) ? Math.atan2(vy, vx) : how === 'bead' ? 0 : turn; P[k * 4 + 3] = clamp((life - u) * (life < 1.5 ? 3 : 1), 0, 1);
        if (how === 'gas') { x += vx / 60; y += vy / 60; vx *= 0.93; vy = vy * 0.94 - 0.035; turn += spin / 200; continue; } if (how === 'spark') { x += vx / 60; y += vy / 60; vx *= 0.95; vy = vy * 0.95 + 0.16; if (y > 0) { y = 0; vy *= -0.5; } continue; }
        if (o.land < 90 && how !== 'bead') continue; if (how === 'rag') { vy = Math.min(vy + 0.34, 1.7); x += (vx * Math.max(0, 1 - u * 0.9) + 0.9 * Math.sin(u * 7 + i)) / 60; turn = 0.6 * Math.sin(u * 7 + i + 1); } else { vy += (how === 'ember' ? 13 : 25) / 60; x += vx / 60; vx *= 0.9481; turn += spin / 60; }
        y += vy / 60; if (y >= foot && vy > 0) { y = foot; if (K.maw) { o.land = u; for (let j = k + 1; j < STEPS; j++) { P[j * 4] = x; P[j * 4 + 1] = y + (j - k) * 0.012; P[j * 4 + 2] = turn; P[j * 4 + 3] = clamp(1 - (j - k) / 9, 0, 1); } break; }
          const e = { drop: 0, rag: 0, ember: 0.25, bead: 0.5, coin: 0.45 }[how]; vy *= -(e === undefined ? 0.34 : e); vx *= how === 'bead' ? 0.75 : 0.55; spin *= 0.6; if (-vy < 0.75) { vy = 0; if (o.land > 90) o.land = u; if (how === 'bead') vx *= 0.94; } }
      } list.push(o);
    } return list;
  }
  /* What you wear is knocked off your head: it turns over in the air, falls beside you on the side where the thing is not, hops once and rocks until it lies still. */
  const LEAN = { stone: 1.2, dot: 0.05, iron: 0.16, steam: 0.7 }, AIR = 0.56;
  function gearOf(L, K) {
    const P = Pal.piece(K.pal || 'dot', K.form || 0); if (!P) return null; const W = V.W, R = L.R, side = L.side || (L.D[0] < -0.02 ? -1 : 1), lean = side * (LEAN[K.pal || 'dot'] === undefined ? 0.14 : LEAN[K.pal || 'dot']), c = Math.cos(lean), q = Math.sin(lean); let l = 0, r = 0, u = 0, d = 0; for (const [x, y] of P.P) { const a = x * c - y * q, b = x * q + y * c; l = Math.max(l, -a); r = Math.max(r, a); u = Math.max(u, -b); d = Math.max(d, b); }
    const z = Math.min(0.85, W * 0.27 / ((l + r) * R), 1.05 / (u + d)), w = (l + r) * z * R, x = side > 0 ? W - 9 - r * z * R : 9 + l * z * R; // and you make a little room for it
    if (!K.maw) { const S_ = L.S, far = L.P.deep * R + L.h * 0.55 + Math.max(0, (Math.abs(L.D[0]) - 0.7) / 0.3) * L.h * 0.8, want = side > 0 ? W - 9 - w * 0.72 - S_.r * R : 9 + w * 0.72 + S_.l * R, least = L.low || Math.abs(L.D[0]) < 0.3 ? (side > 0 ? S_.l * R * 0.9 + 4 : W - S_.r * R * 0.9 - 4) : side > 0 ? L.D[0] * far + 14 : W + L.D[0] * far - 14, to = side > 0 ? Math.min(L.x, Math.max(want, Math.min(least, L.x))) : Math.max(L.x, Math.min(want, Math.max(least, L.x))); L.hx0 += to - L.x; L.x = to; }
    P.warm(R); return { P, side, lean, z, x, floor: K.maw ? L.y + (L.P.deep + 0.12) * R : Math.min(L.zb - 4 * L.U, L.floor + 7 * L.U) };
  }
  /** It, e seconds after the blow, when your middle was at x0, y0. */
  function gearAt(L, e, x0, y0, r) {
    const G = L.gear; if (!G || e < 0) return; const { P, side, lean, floor } = G, k = clamp(e / AIR, 0, 1), n = Math.max(0, e - AIR), low = a => { const c = Math.cos(a), s = Math.sin(a); let m = 0; for (const [x, y] of P.P) m = Math.max(m, x * s + y * c); return m; }, z = lerp(1, G.z, k * k * (3 - 2 * k)) * r, turn = k < 1 ? lerp(0, lean + side * TAU, k) : lean + side * 0.3 * Math.exp(-4.2 * n) * Math.sin(13 * n) + (over.K.maw && !calm && !over.share ? 0.05 * Math.sin(V.t * 1.7) * clamp(n, 0, 1) : 0);
    const rest = floor - low(k < 1 ? lean : turn) * z, xs = x0 + P.x * r, ys = y0 + P.y * r, top = head() + 26 * L.U + P.r * z, up = Math.max(0.3 * r, Math.min(ys, rest) - top), hop = n > 0 ? (fall(n, 0.24)) * 0.16 * r : 0; let x = lerp(xs, G.x, k), y = lerp(ys, rest, k) - hop; if (k < 1) { const h = Math.min(up, 0.75 * r) * 4; y = lerp(ys, rest, k * k) - h * k * (1 - k); const a = clamp(e / 0.12, 0, 1), m = P.r * z + 4; x = lerp(x, clamp(x, m, V.W - m), a); y = lerp(y, Math.max(y, Math.min(top, rest)), a); }
    if (k >= 1 && !over.K.maw) { const w = P.r * z * 0.8 * (1 - hop / r); X.save(); X.fillStyle = tone(over.bg, 0.16); X.beginPath(); X.ellipse(x, floor - 1, w, w * 0.15, 0, 0, TAU); X.fill(); X.restore(); } P.stamp(x, y, z, turn); if (api.debug) api.gear = { x, y, r: P.r * z };
  }
  /** Paints them. e: seconds since the blow, back: those behind you or those in front. */
  function bitsAt(L, x0, y0, r, e, back) {
    if (e <= 0) return; const dark = tone(over.bg, 0.16);
    for (const o of L.bits) { if (o.back !== back) continue; const f = Math.min((e - o.late) * 60, STEPS - 1.001); if (f <= 0) continue; const i = f | 0, k = f - i, P = o.P, j = i * 4, a = P[j + 3]; if (a < 0.02) continue; const x = x0 + lerp(P[j], P[j + 4], k) * r, y = y0 + lerp(P[j + 1], P[j + 5], k) * r, turn = P[j + 2], q = o.r * r * Math.min(1, 0.4 + e * 9), lie = clamp((f / 60 - o.land) / 0.08, 0, 1); if (x < -60 || x > V.W + 60) continue;
      if (lie > 0 && !o.sea && o.how !== 'ember') { const g = X.globalAlpha; X.globalAlpha = g * lie; X.fillStyle = dark; X.beginPath(); X.ellipse(x + q * 0.1, y + q * (o.how === 'drop' || o.how === 'coin' ? 0.3 : 0.62), q * (o.how === 'drop' ? 1.5 : 1.05), q * 0.3, 0, 0, TAU); X.fill(); X.globalAlpha = g; }
      if (o.how === 'coin') { X.save(); X.translate(x, y); X.scale(1 + 0.05 * lie, 1 - 0.56 * lie); Uni.chip(0, 0, q, lie ? 0.25 : turn * 1.6); X.restore(); } else if (o.how === 'drop') Pal.shard(o.pic, x, y, q, lie ? 0 : turn, lerp(1.18, 1.65, lie), lerp(0.88, 0.5, lie), a); else if (o.how === 'gas') { const z = 0.5 + 1.1 * ease(f / 50); Pal.shard(o.pic, x, y, o.r * r * z, 0, 1, 1, a); } else if (o.how === 'spark') Pal.shard(o.pic, x, y, q, turn, 1, 1, a); else Pal.shard(o.pic, x, y, q * (o.how === 'ember' ? 1.7 : 1), turn, 1, 1 - (o.how === 'rag' ? 0.4 * lie : 0), a); }
  }
  /** What still goes on when all is quiet: a little smoke, a slow drop, a glint. */
  function after(L, x, y, r, e) {
    const how = Pal.stuff[over.K.pal || 'dot'].life, a = clamp((e - 0.9) * 2.5, 0, 1), S_ = L.S, g = X.globalAlpha; if (!how || a <= 0 || calm || over.share) return; const side = L.D[0] < -0.2 ? -1 : 1; // on the side where the thing is not
    if (how === 'smoke' || how === 'gas') for (let i = 0; i < 2; i++) { const u = (V.t * 0.32 + i * 0.5) % 1; Pal.shard(how, x + side * r * (0.8 + 0.12 * Math.sin(u * 5 + i)) + i * r * 0.1, y - r * (0.7 + u * 1.1), r * (0.1 + 0.13 * u), 0, 1, 1, a * Math.sin(u * Math.PI) * 0.9); }
    else if (how === 'drip') { const u = (V.t * 0.42) % 1, X_ = S_.rx, sx = x + X_[0] * r * 0.97, sy = y + X_[1] * r, fy = L.low ? L.zb + 40 : L.floor, fall_ = clamp((u - 0.42) / 0.24, 0, 1), hit_ = clamp((u - 0.66) / 0.3, 0, 1), pic = over.K.pal === 'slime' ? 'goo' : 'drop', q = r * 0.075; if (!hit_) Pal.shard(pic, sx, lerp(sy + q * 0.6, fy, fall_ * fall_), q * clamp(u / 0.34, 0, 1), 0, 1 - 0.12 * fall_, 1 + 0.3 * fall_, a); else if (!L.low) Pal.shard(pic, sx, fy, q, 0, 1.4 + hit_, 0.42 * (1 - hit_), a * (1 - hit_)); }
    else if (how === 'glint') { const n = Math.floor(V.t / 2.4), u = (V.t % 2.4) / 0.6; if (u < 1) Pal.shard('star', x + (hash(n) - 0.5) * r * 1.1, y - (0.35 + 0.45 * hash(n + 9)) * r, r * 0.2 * Math.sin(u * Math.PI), u * 1.2, 1, 1, a); } X.globalAlpha = g;
  }
  /* When all is quiet your picture is painted 12 times a second and only shown in between: it is the most costly thing on the page. */
  function lying(L, r, o, e) {
    if (e < 1.1 || over.share || Game.rew) { Pal.draw(over.K.pal || 'dot', 0, 0, r / BODY, o); return; }
    const D = Math.min(V.D, 2), s_ = L.S, b = Math.ceil((Math.max(s_.l, s_.r, s_.u, s_.d, 1.85) + 0.4) * r), n = Math.ceil(b * 2 * D); let C = over.C; if (!C || C.n !== n) { const c = document.createElement('canvas'); c.width = c.height = n; C = over.C = { c, n, t: -9, x: c.getContext('2d') }; }
    if (V.t - C.t > 0.08 && !(calm && C.t > 0) || C.shut !== o.shut) { C.t = V.t; C.shut = o.shut; const old = X; X = C.x; X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, n, n); X.setTransform(D, 0, 0, D, n / 2, n / 2); try { Pal.draw(over.K.pal || 'dot', 0, 0, r / BODY, o); } finally { X = old; } } X.drawImage(C.c, -n / 2 / D, -n / 2 / D, n / D, n / D);
  }
  /** You and the thing that hit you. */
  function strike(L, t, gone, off) { // off 0..1: only the thing that hit you is drawn, on its way out
    const K = over.K, J = jump(L, t), f = J.f, r = J.r, W = V.W, M_ = moves(L, t), { e, s, s2, B } = M_, [c, q] = L.D, a = Math.atan2(q, c), P = L.P, kind = kindOf(K), out = Math.max(gone, off || 0) * W * 1.3 + (K.snap ? (1 - ease((t - LAND) / 0.2)) * L.h * 2.6 : 0) /* the snapper comes up under you when you have landed */, wall = K.k === 'wall', leave_ = off !== undefined || gone && (cur === 'play' || r * (1 - gone) < 1);
    const still_ = calm || over.share, br = still_ || e < 1 ? 0 : 0.012 * Math.sin(V.t * 2.1) * clamp((e - 1) * 2, 0, 1), sx = (1 - s * c * c + 0.6 * s * q * q), sy = (1 - s * q * q + 0.6 * s * c * c) * (1 - s2) * (1 + br), d = L.S.d, fl = J.y + (L.floor - L.y) / L.R * r; let bx = J.x + M_.x * r * f, by = J.y + M_.y * r * f; if (!L.low) by += d * r * (1 - sy);
    /* the thing: its middle, first where it stood in the field, then at your skin */
    const h = lerp(K.k === 'blast' ? K.R || 40 : K.r || 9, L.h, f); let hx, hy, deep = M_.deep;
    if (L.low) { const y = K.maw ? L.y + (P.deep + 0.04) * L.R : L.hy0, x = K.maw ? L.x : L.hx0; hx = x + c * M_.sea * L.R; hy = y + q * M_.sea * L.R; if (e < 0) { hx -= c * (M_.far - P.deep) * r; hy -= q * (M_.far - P.deep) * r; } else deep = K.maw ? clamp((hy - by) / r - 0.04, 0.35, 1.2) : clamp((Math.hypot(hx - bx, hy - by) - L.h) / r, 0.3, 1.2); }
    else { const g = M_.far * (wall ? sy : 1 - s) * r; if (wall) { hx = L.hx0 + (bx - L.x) * 0.2; hy = by - g - h; } else { const u = -c * (g + h), v = -q * (g + h), w = d * r, n = Math.sin(M_.rot), k = Math.cos(M_.rot); hx = bx + u * k - (v - w) * n; hy = by + w + u * n + (v - w) * k; } }
    if (f < 1) { if (K.maw) { hx = lerp(K.x, hx, f); hy = lerp(Game.g && Game.g.maw ? Game.g.maw.y : K.y, hy, f); } else if (wall) hy = lerp(Math.min(K.y, by - r - h), hy, f); else { const u = K.x - K.px, v = K.y - K.py, l = Math.hypot(u, v) || 1, g = r + h; hx = lerp(bx + u / l * g, hx, f); hy = lerp(by + v / l * g, hy, f); } } // in the field it only touches you
    const dirt = clamp(f * 3 - 2, 0, 1) * (1 - gone), dark = tone(over.bg, 0.16), high = clamp((L.low ? 0.7 : 0) - M_.y, 0, 1); if (dirt > 0 && !K.maw && off === undefined) { X.save(); X.globalAlpha *= dirt; X.fillStyle = dark; X.beginPath(); X.ellipse(L.low ? hx : bx + (L.S.r - L.S.l) / 2 * r, fl - 2, (L.S.l + L.S.r) / 2 * r * (1 + 0.6 * s) * (1 - 0.4 * high) * 0.92, r * 0.13 * (1 - 0.3 * high), 0, 0, TAU); X.fill(); X.restore(); }
    if (!leave_) { X.save(); X.globalAlpha *= 1 - gone; bitsAt(L, J.x, fl, r, e, true); X.restore(); }
    if (!leave_) { const z = 1 - gone; X.save(); X.translate(bx, by); if (M_.rot) { X.translate(0, d * r); X.rotate(M_.rot); X.translate(0, -d * r); } if (br || s2) { X.scale(1 - br, (1 - s2) * (1 + br)); } if (s) { X.rotate(a); X.scale(1 - s, 1 + 0.6 * s); X.rotate(-a); } X.scale(z, z);
      const blink = still_ || e < 1.4 ? 0 : V.t % 3.4 < 0.11 ? 2 : 0, o = { form: K.form || 0, t: still_ ? 0.8 : V.t, edge: 0, exact: 1, eyes: 1, on: over.bg, bad: over.bad };
      if (e < 0) { const u = (hx - bx), v = (hy - by), l = Math.hypot(u, v) || 1; Pal.draw(K.pal || 'dot', 0, 0, r / BODY, { ...o, mood: 'scared', lx: u / l, ly: v / l }); } else lying(L, r, { ...o, from: P.from, hr: P.hr, deep, mood: 'hit', dmg: M_.dmg, wave: M_.wave, shut: M_.shut || blink, quick: e < 0.9 }, e); X.restore(); }
    if (!over.share) over.at = { x: bx, y: by, r, turn: M_.rot, lean: M_.rot, from: P.from, dp: L.S.d, fl, shade: r * (L.S.l + L.S.r) / 2 * 0.86 }; if (off === undefined) after(L, bx, by, r, gone ? 0 : e);
    if (!leave_) { X.save(); X.globalAlpha *= 1 - gone; gearAt(L, e, bx, by, r); bitsAt(L, J.x, fl, r, e, false); X.restore(); } // danger is always on top
    /* it is squashed too, or swells, and springs back */
    const eye = lum(over.bad) > 0.3 ? INK : WHITE, thing_ = (x, y, h, a, ts, o = {}) => { x -= Math.cos(a) * out; y -= Math.sin(a) * out; X.save(); const px = x + Math.cos(a) * h, py = y + Math.sin(a) * h; X.translate(px, py); X.rotate(a); X.scale(1 - ts, 1 + 0.7 * ts); X.rotate(-a); X.translate(-px, -py); foe(kind, x, y, h, a, over.bad, { eye, ...o }); X.restore(); };
    const hole = L.hole && (off !== undefined || dirt > 0 && !gone); if (hole) { const w = h * 1.5 * dirt * clamp(2.4 - 2.4 * (off || 0), 0, 1); /* it closes behind it */ X.fillStyle = over.bad; X.beginPath(); X.ellipse(hx, fl, w, w * 0.133, 0, 0, TAU); X.fill(); X.save(); X.beginPath(); X.rect(-60, -200, W + 120, (off === undefined ? lerp(V.H + 200, fl, dirt) : fl) + 200); X.ellipse(hx, fl, w, w * 0.133, 0, 0, TAU); X.clip(); }
    if (K.snap && t < LAND) { /* the snapper itself still stands in the field */ }
    else if (K.maw) foe('maw', hx, hy + out, h, a, over.bad, { mood: 'mad', look: [0, -1] });
    else if (wall) { const v = L.side || (K.px < K.gap ? 1 : -1), x = f < 1 ? lerp(v > 0 ? K.gap - K.gw / 2 : K.gap + K.gw / 2, L.hx0, f) : hx; X.save(); X.translate(x, hy + h); X.scale(1, 1 - M_.ts * 0.8); X.translate(-x, -hy - h); foe('wall', x - v * out, hy, h, v > 0 ? 0 : Math.PI, over.bad, { eye, look: [-v * 0.35, 0.9], end: v > 0 ? -60 : W + 60 }); X.restore(); }
    else { if (B.burst) { const z = e < 0 ? 1 - 0.12 * f : 1 + B.burst * Math.exp(-8 * e) * Math.cos(16 * e); X.save(); X.translate(hx, hy); X.scale(z, z); X.translate(-hx, -hy); thing_(hx, hy, h, a, 0); X.restore(); } else thing_(hx, hy, h, a, M_.ts * (kind === 'king' ? 0.45 : 1), kind === 'king' ? { hp: 4 } : {});
      if (B.more && f > 0.5) for (const [u, at] of B.more) { if (L.low && L.gear && -Math.cos(a + u) * L.gear.side > 0) continue; const k = clamp((e - at + 0.14) / 0.14, 0, 1), n = Math.max(0, e - at), v = a + u * (Math.abs(q) < 0.6 && u * c < 0 ? 0.7 : 1), h1 = h * 0.72, g = 0.9 * r + h1 + (1 - k * k) * W * 0.8 + 0.22 * r * Math.exp(-7 * n) * Math.abs(Math.sin(n * 9)) * (n > 0 ? 1 : 0); if (k > 0) thing_(bx - Math.cos(v) * g, by - Math.sin(v) * g, h1, v, n > 0 ? 0.25 * Math.exp(-11 * n) * Math.cos(24 * n) : -0.12); } }
    if (hole) X.restore();
  }
  /* When the blow is over your light jumps out of you. You are black in your own shape, and it waits in the play button (story.js). Not in the deep, not with a new best, and never on the shared picture. */
  const CAUGHT = 0.95, lost = t => { const L = over.L; return Tale.ready() && t >= CAUGHT && !over.K.best && !over.K.maw && !over.share && !calm && L; };
  const FEEL = [[0.02, () => Snd.fx('swell')], [Tale.LOSE.out, () => { Snd.fx('spring'); buzz('soft'); }], [Tale.LOSE.out + 0.12, () => Snd.fx('oops')], [Tale.LOSE.there, () => { Snd.fx('glow'); buzz('chain'); }]];
  const lampO = L => ({ ...over.at0, R: over.at0.r, fl: L.floor, d: L.S.d, u: L.S.u, wide: (L.S.l + L.S.r) / 2, from: L.P.from, top: V.top, k: over.K.pal || 'dot', form: over.K.form, W: V.W, U: L.U, bg: over.bg, B: { x: V.W / 2, y: L.dock, r: PR() } });
  /* what broke off you fades when you go on */
  const rest = (L, t, gone, q) => { const J = jump(L, 9), g = X.globalAlpha, a = (1 - gone) * (1 - q / 0.5); if (a <= 0) return; X.globalAlpha = g * a; bitsAt(L, J.x, L.floor, J.r, t - LAND, true); bitsAt(L, J.x, L.floor, J.r, t - LAND, false); X.globalAlpha = g; };
  function swap(L, t, gone) {
    const q = t - CAUGHT, a0 = X.globalAlpha, J = jump(L, 9), fl = L.floor; if (!over.at0) over.at0 = over.at ? { ...over.at } : { x: L.x, y: L.y, r: L.R, turn: 0 }; if (inn) { const was_ = over.q === undefined ? -1 : over.q; for (const [at_, f] of FEEL) if (was_ < at_ && q >= at_) f(); over.q = q; }
    if (!inn && revive) { if (q < 0.34) strike(L, t, gone, Math.min(1, Math.pow(q / 0.34, 1.7) + gone)); rest(L, t, gone, q); return; } /* the light is on its way back to you */ X.globalAlpha = a0 * (1 - gone); const o = lampO(L), n = Tale.lose(q, { ...o, only: 'night' }); if (q < 0.34) strike(L, t, gone, Math.pow(q / 0.34, 1.7)); if (q < 0.5) { const g = X.globalAlpha; X.globalAlpha = g * (1 - q / 0.5); bitsAt(L, J.x, fl, J.r, t - LAND, true); bitsAt(L, J.x, fl, J.r, t - LAND, false); X.globalAlpha = g; }
    over.me = Tale.lose(q, { ...o, noNight: 1 }); X.globalAlpha = a0;
  }
  /** You, the thing that hit you, and the bands of a new best. gone: 0..1 while the page is left. */
  function scene2(L, t, gone, blow) {
    const K = over.K, B = K.best && !blow, W = V.W; if (!K.best) { if (inn && !over.share) over.t = t; if (!blow && (inn ? lost(t) : over.q !== undefined)) swap(L, inn ? t : over.q + CAUGHT, gone); else if (!inn && revive) { /* play before the light began to leave: what hit you goes, what broke off fades */ strike(L, over.t || 0, gone, gone * 0.9); rest(L, over.t || 0, gone, 0); } else strike(L, t, gone); return; }
    const J = jump(L, t), band = i => COLS[(COLS.indexOf(K.col) + [2, 5, 3, 6][i]) % 7], land = t - LAND, w = calm || land < 0 || t > 5 ? 0 : 3.4 * Math.exp(-land * 11) * Math.cos(land * 27), f = J.f, out = gone * W * 1.3, r = J.r;
    const you = (sx, sy, a) => { const r = J.r * (1 - gone); if (gone && (cur === 'play' || r < 1)) return; X.save(); // on the way into a run theDot carries it on
      X.translate(J.x, J.y); X.rotate(a); X.scale(sx, sy); X.rotate(-a); Pal.draw(K.pal || 'dot', 0, 0, r / BODY, { form: K.form || 0, ...(B ? {} : struck(L)), t: calm || over.share ? 0.8 : V.t, edge: 0, exact: 1, eyes: 1, on: B && t > LAND ? band(0) : over.bg, bad: over.bad, wake: 1, ly: B ? -0.25 : 0, mood: B ? 'win' : 'hit' }); X.restore(); };
    if (B) { const step = Math.max((L.zb + 4 * L.U - L.y - L.R) / 4, W * 0.07); for (let i = 3; i >= 0; i--) { const q = clamp((t - LAND + 0.04 - i * 0.045) / 0.28, 0, 1); if (q <= 0) continue; X.fillStyle = band(i); disc(J.x, J.y, (L.R + step * (i + 1)) * (calm ? 1 : spring(q)) * (1 - gone)); } }
    const c = Math.cos(L.a), q = Math.sin(L.a), a = L.a, h = lerp(K.r || 9, L.h, f), p = K.k === 'dart' ? 1 : f; you(1 - 0.05 * w, 1 + 0.05 * w, a);
    const x0 = B ? J.x - c * (r + h * 0.9) : lerp(K.x, L.hx0, f), y0 = B ? J.y - q * (r + h * 0.9) : lerp(K.y, L.hy0, f); X.globalAlpha *= p; foe(K.kind || 'dart', x0 - c * (out - w * h * 0.07), y0 - q * (out - w * h * 0.07), h, a, over.bad, {});
  }
  /* Go on? It is asked once, right after the blow, before the score. A ring runs out in ASK seconds; when it is empty, or when you say no, the score comes. The clock of the end screen (Game.endT) waits at HOLD meanwhile. */
  const ASK = 5, HOLD = 0.45, asking = () => cur === 'over' && !!(over && over.ask && !over.ask.no);
  function sayNo() { const q = over.ask; if (!q || q.no) return; q.no = 1; q.off = 0; over.quiet = 0.45; Snd.fx('back'); }
  function question(L, rew) {
    const q = over.ask; if (!q) return; const U = L.U, W = V.W, H = V.H; if (q.no) q.off += frameT; else if (!rew && Game.endT >= HOLD) q.t += frameT;
    const e = q.t - 0.3, out = q.no ? clamp(q.off / 0.2, 0, 1) : clamp(rew / 0.16, 0, 1); if (e <= 0 || out >= 1) return; if (!q.up) { q.up = 1; Snd.fx('offer'); buzz('land'); }
    const left = Math.max(0, ASK - Math.max(0, e - 0.35)), n = Math.ceil(left), a = (calm ? 1 : clamp(e / 0.2, 0, 1)) * (1 - out), own = S.hearts > 0, r = Math.min(74 * U, H * 0.105), cy = H * (wideS() ? 0.42 : 0.44), k = calm ? 1 : spring(clamp((e - 0.04) / 0.34, 0, 1)), a0 = X.globalAlpha, bw = Math.min(W - L.m * 2, 290 * U), bh = Math.max(56, 68 * U), by = cy + r + 40 * U + bh / 2, ny = by + bh / 2 + 34 * U;
    if (n < q.n) { q.n = n; if (n > 0 && n < ASK && !q.no && !rew) { Snd.fx('tick'); buzz('tick'); q.b = 0; } } q.b = (q.b === undefined ? 9 : q.b) + frameT;
    X.globalAlpha = a0 * a * 0.86; X.fillStyle = once('ask' + over.bg, () => mix(over.bg, '#0b0420', 0.72)); X.fillRect(-2, -2, W + 4, H + 4); X.globalAlpha = a0 * a; T('Continue?', W / 2, cy - r - 50 * U + (1 - k) * 30 * U, size('Continue?', 60 * U, W - L.m * 2), WHITE);
    X.save(); X.translate(W / 2, cy); X.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); X.lineCap = 'round'; X.globalAlpha = a0 * a * 0.22; X.strokeStyle = WHITE; ring(0, 0, r, 11 * U); X.globalAlpha = a0 * a; const f = left / ASK; if (f > 0.002) { X.strokeStyle = left < 2 ? HEART : GOLD; ring(0, 0, r, 11 * U, -Math.PI / 2, -Math.PI / 2 + TAU * f); }
    const b = calm ? 0 : 0.16 * Math.exp(-q.b * 7) * Math.cos(q.b * 16); if (!rew) { thing(own ? 'heart' : 'gem', 0, own ? 2 * U : 0, r * 0.62 * (1 + b), { still: 1 }); T(String(Math.max(1, n)), 0, own ? -1 * U : 0, r * 0.52 * (1 + b), WHITE); } X.restore(); L.heart = { x: W / 2, y: cy, r: r * 0.62 };
    // one large button: what it does and what it costs. And a quiet way out
    const px = 27 * U, p2 = 20 * U, cost = own ? '1' : '2', ww = wide('Continue', px), cw = p2 * 1.25 + wide(cost, p2) + 20 * U, x0 = W / 2 - (ww + 12 * U + cw) / 2, cx = x0 + ww + 12 * U;
    held('goon', W / 2, by, () => { const z = k * (1 + (calm ? 0 : 0.022 * Math.sin(V.t * 5.2))); X.save(); X.translate(W / 2, by); X.scale(z, z); X.translate(-W / 2, -by); fillPill(W / 2, by, bw, bh, WHITE); T('Continue', x0, by, px, INK, 1, 'left'); fillPill(cx + cw / 2, by, cw, 36 * U, own ? '#ffe0e8' : '#d3fae7'); thing(own ? 'heart' : 'gem', cx + 10 * U + p2 * 0.5, by + 0.5 * U, p2 * 0.56, { still: 1 }); T(cost, cx + 10 * U + p2 * 1.25, by, p2, own ? '#c4145c' : '#067a5e', 1, 'left'); X.restore(); });
    { const c = clamp((e - 0.5) / 0.25, 0, 1), have_ = own ? S.hearts : S.gems; X.globalAlpha = a0 * a * c; held('askNo', W / 2, ny, () => T('No thanks', W / 2, ny, 21 * U, WHITE)); T(points(have_), W - L.m, head(), 20 * U, WHITE, 1, 'right'); thing(own ? 'heart' : 'gem', W - L.m - wide(points(have_), 20 * U) - 19 * U, head(), 11 * U, { still: 1 }); }
    X.globalAlpha = a0; if (!q.no && !rew) { hits = []; hit('hush', W / 2, H / 2, W, H, null); if (e > 0.18) hit('goon', W / 2, by, bw + 16 * U, bh + 16 * U, () => { Game.goOn(); }); if (e > 0.5) hit('askNo', W / 2, ny + 4 * U, 220 * U, 58 * U, sayNo); if (left <= 0) sayNo(); }
  }
  function overS(dt) {
    if (inn && Game.result && over.R !== Game.result) opened(); const R = over.R; if (!R || (!inn && over.back)) return; const L = overL(), K = over.K, W = V.W, U = L.U, m = L.m, c = over.bg, k = on(c), rew = inn && !over.share ? Game.rew || 0 : 0, t = over.share || !inn ? 9 : asking() || rew ? Math.min(Game.endT, HOLD) : calm ? 9 : Game.endT, blow = inn && !over.share && Game.hold > 0, gone = inn ? 0 : ease(tt / 0.22), a0 = (1 - gone) * clamp(1 - rew / 0.13, 0, 1); if (rew) over.back = 1;
    frameT = inn ? dt : 0; const come = (t0, d = 0.26) => { const q = clamp((t - t0) / d, 0, 1); return { a: clamp(q * 3, 0, 1) * a0, k: spring(q), y: (1 - spring(q)) * 22 * U }; };
    if (blow) { const h = Game.hit, z = 1.12 - 0.12 * Game.hold / 0.24; const q = calm ? 0 : Game.shake * Game.shake * 12; X.save(); X.translate(Math.sin(V.t * 97) * q, Math.cos(V.t * 83) * q); X.translate(h.px, h.py); X.scale(z, z); X.translate(-h.px, -h.py); scene2(L, 0, 0, 1); X.restore(); Object.assign(dot, { x: h.px, y: h.py, r: 19.5 }); return; } // the blow: the field stands still, and what hit you stands in it
    X.save(); { const l = t - LAND, live = inn && l > 0 && l < 0.6 && !over.share && !calm, w = live ? (BLOWS[kindOf(K)] || BLOWS.dart).w : 0, j = live ? Math.exp(-l * 11) * Math.cos(l * 40) * 11 * U * w : 0, z = live ? 1 + 0.07 * w * Math.exp(-l * 8) * Math.cos(l * 17) : 1; X.translate(Math.cos(K.a) * j, Math.sin(K.a) * j); if (z !== 1) { X.translate(L.x, L.y); X.scale(z, z); X.translate(-L.x, -L.y); } } scene2(L, t, gone); X.restore(); if (inn) { const J = jump(L, t); Object.assign(dot, over.me || { x: J.x, y: J.y, r: J.r }); Object.assign(seen, { c: WHITE, g: 0, i: INK }); }
    if (inn && !over.share && t >= LAND && !over.fell) { over.fell = 1; if (!calm) { Snd.fx('land', { pal: K.best ? '' : K.pal }); buzz('land'); } } // the blow lands
    // the score runs up, quick at first and then slower, and stops with a small push
    const T1 = ran(R), run = clamp((t - RUN) / (T1 - RUN), 0, 1), val = run >= 1 ? R.score : Math.floor(R.score * (1 - Math.pow(1 - run, 2.4))), end = t - T1, set = calm || over.share ? 1 : ease(end / 0.16), push = calm || end < 0 || end > 0.5 ? 0 : 0.045 * Math.exp(-end * 12) * Math.cos(end * 24), in_ = clamp((t - RUN + 0.06) / 0.1, 0, 1), F = figures(L.s), Z = slots(L.s), cnt = F.list.length, raw = String(val).padStart(L.s.replace(/,/g, '').length, '0'), str = raw.replace(/\B(?=(\d{3})+$)/g, ','), lead = val ? cnt - points(val).length : cnt - 1, jumpy = !calm && !over.share && (K.best || R.newLvl) ? (K.best ? 0.16 : 0.09) : 0, px = lerp(L.run, L.px, set);
    X.save(); X.globalAlpha *= a0 * in_; X.translate(m, L.base); X.scale(1 + push, 1 + push); X.fillStyle = WHITE; X.textAlign = 'left'; X.textBaseline = 'alphabetic'; for (let i = 0; i < 10; i++) inkOf(String(i)); inkOf(','); /* measured before the size is set */ X.font = face(px); { const al = X.globalAlpha; for (let i = 0; i < cnt; i++) { const ch = str[i], f = F.list[i], mid = lerp(Z.c[i], f.c, set) * px; X.globalAlpha = al * (i < lead ? 0.25 : 1); const g = inkOf(ch), w = (end - 0.05 - i * 0.045) / 0.34, up = jumpy && w > 0 && w < 1 ? Math.sin(w * Math.PI) * jumpy * px : 0; /* a new best runs through the figures like a wave */ X.fillText(ch, mid - (g.l + g.r) / 2 * px, -up); } } X.restore(); if (api.debug && set === 1) { note('text', L.s, m, L.base - L.sh, F.w * L.px, L.sh, 1); log[log.length - 1].px = L.px; log[log.length - 1].c = WHITE; }
    if (inn && !over.share && !calm) { const n = Math.floor(Math.sqrt(run) * 11); if (t > RUN && run < 1 && n > over.n && R.score) { over.n = n; Snd.fx('score'); } } if (inn && !over.share && run >= 1 && !over.done) { over.done = 1; if (K.best) { Snd.fx('best'); buzz('big'); } else if (R.newLvl) { Snd.fx('levelUp', R.lvl); buzz('levelUp'); } else if (R.score) buzz('tick'); }
    // how far you came, and one small celebration when it is further than ever
    { const y = L.base - L.sh - 27 * U, e = come(RUN), who_ = gotYou(R, K), news = newsOf(R, K); T(who_, m, y + e.y, size(who_, z(24), W - m * 2), WHITE, e.a, 'left');
      if (news) { const big = K.best || R.newLvl || R.longBest || news === feat(R), gold = near(c, GOLD) ? WHITE : GOLD, q = calm ? 1 : spring((t - T1 - 0.06) / 0.34), pp = z(K.best ? 24 : 20), w = Math.min(W - m * 2, wide(news, pp) + 36 * U), h = (K.best ? 46 : 40) * U, cx = m + w / 2, y1 = y - 47 * U; if (q > 0.01) { X.save(); X.globalAlpha *= a0; const b = clamp((t - T1 - 0.06) / 0.7, 0, 1);
        if (big && b < 1 && !calm) { X.fillStyle = gold; const n = K.best ? 18 : 11; for (let i = 0; i < n; i++) { const an = i / n * TAU + 0.3, d = ease(b) * (30 + 34 * hash(i + 4)) * U * (K.best ? 1.35 : 1); disc(cx + Math.cos(an) * (w * 0.42 + d), y1 + Math.sin(an) * (12 * U + d) + b * b * 20 * U, (3 + 4 * hash(i)) * U * (1 - b)); } }
        X.translate(big ? cx : m, y1); X.scale(q, q); X.translate(big ? -cx : -m, -y1); if (big) fillPill(cx, y1, w, h, gold); else { /* how near: the bar is as full as you were */ fillPill(cx, y1, w, h, tone(c, 0.24)); X.save(); pillPath(cx, y1, w, h); X.clip(); const f = clamp((t - T1 - 0.1) / 0.5, 0, 1); X.fillStyle = tone(c, 0.5); X.fillRect(cx - w / 2, y1 - h / 2, w * R.score / R.best * (calm ? 1 : ease(f)), h); X.restore(); } T(news, cx, y1, size(news, pp, w - 24 * U), big ? INK : say3(tone(c, 0.4))); X.restore(); } } }
    if (over.share) return;
    if (inn) hits.unshift({ id: 'start', x: 0, y: 0, w: V.W, h: V.H, act: null, down: 1 });
    if (inn) { over.moreT += frameT; over.moreN = Math.abs(over.more - over.moreN) < 1 ? over.more : lerp(over.moreN, over.more, 1 - Math.exp(-frameT * 9)); }
    bottom(L, t, come);
    [['quit', 'home', m + 20 * U, 1], ['share', 'share', W - m - 20 * U, Game.canShare()]].forEach(([id, ic, x, yes]) => { if (!yes) return; const e = come(0.5); X.save(); X.globalAlpha *= e.a; held(id, x, head(), () => { X.fillStyle = tone(c, 0.24); disc(x, head(), 21 * U); icon(ic, x, head(), 11 * U, WHITE); }); X.restore(); hit(id, x, head(), backR() * 2 + 12, backR() * 2 + 12, id === 'quit' ? leave : () => { tap(); Game.share(); }); });
    if (over.q !== undefined && !over.share) { const g = X.globalAlpha; X.globalAlpha = g * (1 - gone); if (!revive) Tale.wait(over.q, lampO(L)); X.globalAlpha = g; }
    if (inn && !rew && !asking()) { giftFloat(L, t); opening(overL()); } if (inn) question(L, rew); if (un || sent.length || over.veil > 0) over.quiet = 0.4; if (over.quiet > 0 && inn && !asking()) { over.quiet -= frameT; hits = hits.filter(q => q.id !== 'start'); } // the last tap on a gift must not start a run
    if (rew) { hits = []; if (L.heart) { const q = clamp(rew / 0.3, 0, 1), J = jump(L, t), e = q * q; if (q < 1) heart(lerp(L.heart.x, J.x, e), lerp(L.heart.y, J.y, e) - Math.sin(q * Math.PI) * 30 * U, lerp(L.heart.r, L.heart.r * 0.6, e)); } }
  }
  /** The same poster for sharing: no goals, only the end of the run, on a canvas of w x h points. */
  api.poster = (w, h, d) => {
    const R = Game.result; if (!R) return; if (over.R !== R) opened(); const keepL = over.L, i0 = inn; over.share = 1; over.L = null; inn = true; X.setTransform(d, 0, 0, d, 0, 0); X.globalAlpha = 1; X.fillStyle = over.bg; X.fillRect(0, 0, w, h);
    const D = { ...dot }, N = { ...seen }; overS(0); Object.assign(dot, D); Object.assign(seen, N); const m = M(), y = h - m - 13, c = on(over.bg); logoMark(m + 14, y, 14, INK, WHITE); T('Drift', m + 36, y, 24, c, 1, 'left'); { /* the dare */ const s_ = 'Beat me', px = 25, bw = wide(s_, px) + 44; fillPill(w - m - bw / 2, y, bw, 50, near(over.bg, GOLD) ? WHITE : GOLD); T(s_, w - m - bw / 2, y, px, INK); } over.share = 0; over.L = keepL; inn = i0;
  };
  const leave = () => { Snd.fx('back'); Game.quit(); if (cur !== 'home') go('home'); };

  // ---------- the dot: where it belongs on each screen ----------
  function dotAt(v, dt) {
    const B = { x: M() + backR(), y: head(), r: backR(), g: -1, id: 'back' }, g = Game.g;
    if (v === 'finds' && dv.t >= 0) B.r *= clamp(1 - dv.t / DIVE * 5, 0, 1); if (v === 'settings' || v === 'scores' || v === 'finds' || v === 'orbs' || v === 'orb' || v === 'pals' || v === 'pal') return { ...B, c: WHITE, i: INK };
    if (v === 'pause') { const L = pauseL(); return { x: L.P.A.x, y: L.y, r: L.r * (calm ? 1 : 1 + 0.02 * Math.sin(V.t * 3)), g: 1, c: WHITE, i: INK, id: 'resume' }; }
    if (v === 'home') return { ...homeDot(), g: 1, c: WHITE, i: INK, id: 'start' }; if (v === 'over') return null; // there the dot is you: the end screen keeps `dot` up to date
    if ((v === 'play' || v === 'count') && g) return { x: g.p.x, y: g.p.y, r: 10.5, g: 0, c: field().you, i: INK, gone: 1 };
    return null;
  }
  function theDot(dt) {
    const d = dotAt(cur, dt); if (!d) return; if (revive) { if (cur !== 'play') revive = null; else { const u0 = revive.u; revive.u += dt; if (revive.lamp && u0 < Tale.BACK.meet && revive.u >= Tale.BACK.meet) { Snd.fx('glow'); buzz('chain'); } if (Tale.back(revive.u, { ...revive, to: { x: d.x, y: d.y, r: 19.5 } })) return; revive = null; Game.g.ringAt = Game.g.t; return; } } const q = clamp(tt / GLIDE, 0, 1), k = calm || fieldOn(cur) || Math.abs(was.y - d.y) > V.H * 0.3 ? ease(q) : spring(q), born = !prev; if (d.gone && q >= 1) return;
    if (d.gone && (prev === 'home' || prev === 'over' || prev === 'tale' && filmed)) { // the white dot opens and you are in it
      Object.assign(dot, { x: d.x, y: d.y }); X.globalAlpha = 1; const x = lerp(was.x, d.x, k), y = lerp(was.y, d.y, k), r = lerp(was.r, d.r, k), w = prev === 'home' ? 1 - ease(q / 0.55) : 0; if (prev === 'home' && q < 0.55) Game.born = 0; /* the one in the run grows as you arrive */ const hit_ = prev === 'home' && !calm ? Math.exp(-tt * 13) * Math.cos(tt * 34) : 0; squash(x, y + r, hit_, () => body(me(), x, y, r, { eyes: q < 0.8, exact: q > 0.8 })); if (w > 0.01) { X.globalAlpha = w; squash(x, y + r, hit_, () => { X.fillStyle = WHITE; disc(x, y, r * 1.02); glyph(x, y, r, 1, INK); }); X.globalAlpha = 1; } return; }
    if (d.gone && !was.r) return; const x = born ? d.x : lerp(was.x, d.x, k), y = born ? d.y : lerp(was.y, d.y, k), r = Math.max(0, born ? d.r * k : lerp(was.r, d.r, k)), c = q >= 1 || born ? d.c : mix(was.c, d.c, ease(q)), g = born ? d.g : lerp(was.g, d.g, ease(q)), ink = q >= 1 || born ? d.i : mix(was.i || INK, d.i, ease(q)); Object.assign(dot, { x, y, r }); Object.assign(seen, { c: c[0] === '#' ? c : d.c, g, i: d.i });
    if (d.g === 1 && !calm && q >= 1) { X.strokeStyle = WHITE; for (let i = 0; i < 2; i++) { const v = (V.t * 0.42 + i / 2) % 1; X.globalAlpha = 0.5 * (1 - v) * clamp((tt - GLIDE) * 3, 0, 1); ring(x, y, r + v * (cur === 'home' ? Math.min(30, r * 0.6) : 15 * u()), 3); } X.globalAlpha = 1; }
    held(d.id, x, y, () => { X.fillStyle = c; disc(x, y, r); glyph(x, y, r, g, ink); if (api.debug && d.g) note('dot', d.id, x - r, y - r, r * 2, r * 2, 1); });
  }

  // ---------- going from one screen to the next ----------
  const VIEW = { finds: book, tale, home, play, pause, count: counting, settings, scores, orbs: boosts, orb: boostPage, pals, pal: palPage, over: overS }, DEPTH = { play: -1, count: -1, pause: 0, over: 0, tale: 0, home: 1, pals: 2, orbs: 2, scores: 2, settings: 2, finds: 2, pal: 3, orb: 3 };
  const reach = (x, y) => Math.hypot(Math.max(x, V.W - x), Math.max(y, V.H - y)) + 10, fieldOn = v => v === 'play' || v === 'count';
  /** The one flat colour a page stands on. */
  const groundOf = v => slides(v) ? slideCol(v) : v === 'pals' ? pbg(onStage()) : v === 'orbs' ? tint(chosen()) : v === 'over' ? over.bg || col() : Game.col();
  const flood = (c, x, y, a = 1) => { floods.push({ c, x, y, t: 0, a }); if (floods.length > 4) base = floods.shift().c; };
  /** Paints the ground: what lay there, and the colours that still run over it. */
  function grounds(dt, v, under) {
    const c = groundOf(v), last_ = floods[floods.length - 1]; if (last_) last_.c = c; else if (turnT < GLIDE && turnC && (v === 'orbs' || v === 'pals')) { X.fillStyle = turnC; X.fillRect(0, 0, V.W, V.H); X.fillStyle = c; disc(turnO.x, turnO.y, reach(turnO.x, turnO.y) * ease(turnT / GLIDE)); return; } else base = c;
    const a = v === 'pause' ? 0.9 : 1; if (!(under && floods.length)) { X.globalAlpha = a; X.fillStyle = base; X.fillRect(0, 0, V.W, V.H); } for (const f of floods) { f.t += dt; X.globalAlpha = a; X.fillStyle = f.c; const k = calm ? 1 : ease(f.t / GLIDE); if (k >= 1) X.fillRect(0, 0, V.W, V.H); else disc(f.x, f.y, reach(f.x, f.y) * k); } X.globalAlpha = 1; while (floods.length && floods[0].t >= GLIDE) base = floods.shift().c;
  }
  let revive = null; // you pressed play: the light jumps back into you (story.js)
  function go(v, again) {
    if (revive && Game.g) Game.g.ringAt = Game.g.t; /* stopped in the middle: the ring comes back */ revive = v === 'play' && api.backs && Game.g && !Game.g.les && !Game.g.again /* not after Continue: there the run goes on */ ? (m => ({ u: 0, from: m, lamp: m.black ? { x: m.lx, y: m.ly, r: m.lr, glow: m.glow } : null, k: over.K.pal || 'dot', form: over.K.form || 0, bg: over.bg, n: m.n || 0 }))(over.me || over.at) : null; if (revive) { if (revive.lamp) Snd.fx('through'); Game.g.ringAt = 99; }
    if (v === 'home' && !S.runs && !again) v = 'tale'; if (v === 'tale' && cur !== 'tale') filmFrom(again);
    if (v === 'pause' && cur === 'count') { /* the count was interrupted */ } else if (v === cur && started) return; if (!VIEW[v]) return; Object.assign(was, { x: dot.x, y: dot.y, r: dot.r, c: seen.c, g: seen.g, i: seen.i });
    if (cur === 'play' && Game.g) Object.assign(was, { x: Game.g.p.x, y: Game.g.p.y, r: 10.5, c: field().you, g: 0, i: INK }); const y = swAt(cur); sw0 = started && y && swAt(v) ? y : null; pg.off = pg.v = 0; pg.on = false; if (slides(v) && !S.met.slid && (S.met.nud || 0) <= 3) S.met.nud = (S.met.nud || 0) + 1;
    colWas = colNow; left0 = started ? ease((tt - 0.05) / 0.19) : 0; prev = started ? cur : null; side = Math.sign(DEPTH[v] - DEPTH[cur]) || 1; const old = groundOf0; carry = stood && (cur === 'pals' && v === 'pal' || cur === 'pal' && v === 'pals' || cur === 'orbs' && v === 'orb' || cur === 'orb' && v === 'orbs' || cur === 'home' && v === 'pals') ? stood : cur === 'home' && v === 'finds' ? stoodF : null; dv.t = -1; dv.f = null; if (v === 'finds') { pickF = null; joyT = -1; atPlace = firstPlace(); } if (v === 'orbs') { air = []; landT = homeT = poke.t = 9; sc.fresh = 1; } if (v === 'pals') { sel = cur === 'pal' ? one : null; air = []; landT = homeT = poke.t = 9; sc.fresh = 1; if (cur !== 'pal') { gotT = 9; gotF = 0; } } cur = v; tt = 0; from = { ...last }; hits = []; press = null; count = 0; erase = 0; if (v === 'orbs' || v === 'orb' || v === 'pal' || v === 'pals' || v === 'finds') { turnT = 9; still(); } if (v === 'orbs' && prev !== 'orb') pick = null; Demo.stop(); if (prev === 'over' && !fieldOn(v)) Object.assign(was, { x: V.W / 2, y: dockY(), r: PR(), c: WHITE, g: 1, i: INK }); if (v === 'home') bestA = { m: null, d: 1, t: 9 };
    if (fieldOn(v) || v === 'over' || !started) floods = []; else { if (!floods.length && prev && !fieldOn(prev)) base = old; flood(null, from.x, from.y); }
    hint = 0; if (v === 'over') over = {}; for (const id in knobs) knobs[id] = { v: S[id] ? 1 : 0, s: 0 }; 
  }
  /** For pictures: this boost stands on the stage. */
  api.isFilm = () => cur === 'tale' && filmed; api.pickBoost = k => { pick = k; turnT = 9; still(); };
  let groundOf0 = COLS[0]; // the ground that was painted last
  function draw(dt) {
    started = true; painted = 0; inn = true; colNow = Game.col(); tt += dt; bestA.t += dt; nopeT += dt; purseT += dt; hits = []; if (api.debug) log.length = 0; sliding(dt); const n = Math.ceil(dt / 0.008); // the springs under every button and switch
    for (const id in pr) { const p = pr[id], to = press && press.id === id && press.inside ? 1 : 0; if (!to && Math.abs(p.v) < 0.002 && Math.abs(p.s) < 0.05) { delete pr[id]; continue; } for (let i = 0; i < n; i++) { p.s += ((to - p.v) * (to ? 1400 : 760) - p.s * (to ? 52 : 26)) * dt / n; p.v += p.s * dt / n; } } for (const id of ['music', 'sound', 'buzz']) { knob(id); const p = knobs[id]; for (let i = 0; i < n; i++) { p.s += (((S[id] ? 1 : 0) - p.v) * 700 - p.s * 34) * dt / n; p.v += p.s * dt / n; } }
    X.save(); X.globalAlpha = 1; if (prev && tt >= GLIDE) prev = null; const out = prev && tt < LEAVE, solo = v => { inn = v === cur; const k = calm || v === 'over' || fieldOn(v) || prev === null && inn || cur === 'play' || cur === 'count' ? 0 : inn ? 1 - ease(tt / GLIDE) : -ease(tt / LEAVE) * 0.4; slideX = k * side * 46 * u(); X.save(); if (k) X.translate(slideX, 0); VIEW[v](dt); X.restore(); inn = true; };
    if (revive && cur === 'play') Tale.back(revive.u + dt, { ...revive, to: { x: Game.g.p.x, y: Game.g.p.y, r: 19.5 }, only: 'night' });
    if (fieldOn(cur)) { if (prev && !fieldOn(prev) && prev !== 'tale') { if (prev !== 'home' && prev !== 'over') { const a = 1 - ease(tt / 0.2); if (a > 0.01) { X.globalAlpha = a * (prev === 'pause' ? 0.9 : 1); X.fillStyle = groundOf0; X.fillRect(0, 0, V.W, V.H); X.globalAlpha = 1; } } solo(prev); } }
    else if (cur !== 'over') { grounds(dt, cur, prev && fieldOn(prev)); groundOf0 = groundOf(cur); if (out && !fieldOn(prev)) solo(prev); } else groundOf0 = over.bg || col();
    solo(cur); X.globalAlpha = 1; modeSwitch(dt); theDot(dt); flights(dt); X.restore(); X.globalAlpha = 1;
    hold = Math.max(0, hold - dt); if (!(fieldOn(cur) || cur === 'over' || hold > 0)) cash = Math.abs(S.coins - cash) < 0.6 ? S.coins : lerp(cash, S.coins, 1 - Math.exp(-dt * 9));
  }
  let hold = 0;

  // ---------- the finger ----------
  const find = (x, y) => { for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h; } return null; };
  function down(x, y) {
    last = { x, y }; const h = find(x, y); roll = null; if (cur === 'pals' || cur === 'orbs') { CAST = cur === 'orbs' ? KEYS : PKEYS; const L = castL(); if (y >= L.grid && (!L.P.wide || x > L.B.l - L.m)) { const fast = Math.abs(sc.v) > 70; roll = { y, y0: sc.y, at: performance.now(), v: 0 }; if (fast) { sc.v = 0; roll.y0 = sc.y; press = null; return true; } } } swipe = slides(cur) ? { x, y, at: performance.now(), off: pg.off } : null; if (!h) return cur !== 'play' && cur !== 'count'; // a finger laid down during 3, 2, 1 already steers
    if (h.down) { if (cur === 'over' && Game.endT !== undefined && Game.endT < (Game.result && (Game.result.isBest || over.gifts || (over.w && over.w.ready && over.w.from < over.w.of)) ? 1.1 : 0.6)) return true; if (cur === 'home' && prev && tt < 0.18) return true; buzz('ui'); Game.start(x, y); if (cur !== 'play') go('play'); return true; }
    if (h.quick) { h.act(); return true; } if (!pr[h.id]) pr[h.id] = { v: 0, s: 0 }; press = { id: h.id, h, inside: true }; pr[h.id].v = Math.max(pr[h.id].v, 0.6); if (h.act) buzz('ui'); return true; // it gives way in the same frame
  }
  let swipe = null, roll = null; // roll: a finger on the ground of the characters
  function move(x, y) { last = { x, y }; if (press) { const h = press.h; press.inside = x >= h.x - 14 && x <= h.x + h.w + 14 && y >= h.y - 14 && y <= h.y + h.h + 14; } if (roll) { const now = performance.now(); if (!roll.on && Math.abs(y - roll.y) > 9) { roll.on = 1; roll.y = y; roll.y0 = sc.y; roll.t = now; sc.on = true; sc.to = null; sc.v = 0; press = null; }
      if (roll.on) { const max = castL().max, w = roll.y0 + roll.y - y, soft = o => o * 0.5 / (1 + o / 300), n = w < 0 ? -soft(-w) : w > max ? max + soft(w - max) : w, d = now - roll.t; if (d > 3) { roll.v = lerp(roll.v, (n - sc.y) / d * 1000, d > 60 ? 1 : 0.6); roll.t = now; sc.y = n; } } return; }
    if (!swipe) return; const dx = x - swipe.x, now = performance.now();
    if (!swipe.on && !swipe.no) { if (Math.abs(y - swipe.y) > 22 && Math.abs(y - swipe.y) > Math.abs(dx)) swipe.no = 1; else if (Math.abs(dx) > (slides(cur) ? 10 : 24)) { swipe.on = 1; swipe.x0 = slides(cur) ? x : swipe.x; press = null; swipe.off = pg.off; if (slides(cur) && demo) still(); } }
    if (swipe.on && slides(cur)) { let o = swipe.off + (x - swipe.x0) / stepW(); if (!nextOf(cur, o < 0 ? 1 : -1)) o *= 0.28; o = clamp(o, -0.98, 0.98); const d = Math.max(1, now - (swipe.lt || now - 16)) / 1000; pg.vx = lerp(pg.vx, (o - pg.off) / d, 0.5); swipe.lt = now; pg.off = o; pg.on = true; pg.hand = 0; } }
  function up(x, y) {
    const p = press, s = swipe, q = roll; press = null; swipe = null; roll = null; if (q && q.on) { sc.on = false; sc.v = performance.now() - q.t < 80 ? clamp(q.v, -4200, 4200) : 0; return; } if (x > -900) last = { x, y };
    if (s && s.on && slides(cur)) { const v = performance.now() - (s.lt || 0) < 90 ? pg.vx : 0, o = pg.off, d = o < -0.3 || o < -0.04 && v < -0.9 ? 1 : o > 0.3 || o > 0.04 && v > 0.9 ? -1 : 0; pg.on = false; pg.vx = 0; pg.v = clamp(v, -7, 7); if (d && x > -900 && nextOf(cur, d) && !(d > 0 ? v > 0.9 : v < -0.9)) { slideTo(d); pg.v = clamp(v, -7, 7); } return; }
    if (!p) return; const h = p.h, inside = x >= h.x - 14 && x <= h.x + h.w + 14 && y >= h.y - 14 && y <= h.y + h.h + 14; if (inside && h.act) h.act();
  }
  /** Android's back button. */
  function back() {
    if (cur === 'home' || cur === 'tale' && !S.runs) return false; const b = () => Snd.fx('back');
    if (cur === 'play') { if (!Game.g || Game.g.over) return true; b(); Game.pause(); if (cur === 'play') go('pause'); } else if (cur === 'pause') { tap(); last = { x: V.W / 2, y: pauseL().y }; go('count'); } else if (cur === 'count') go('pause');
    else if (asking()) sayNo(); else if (cur === 'over' && un) giftsDone(); else if (cur === 'over') { last = { x: M() + backR(), y: head() }; leave(); } else { b(); last = { x: M() + backR(), y: head() }; go(cur === 'pal' ? 'pals' : cur === 'orb' ? 'orbs' : 'home'); } return true;
  }
  document.addEventListener('visibilitychange', () => { press = null; if (document.hidden && cur === 'count') go('pause'); });
  const read = { reviving: () => !!revive, backs: () => cur === 'over' && !calm && !!(over && over.K && !over.K.best && !over.K.maw && (over.me || over.at)), asking: () => asking() && Game.endT >= HOLD, screen: () => cur === 'count' ? 'pause' : cur, view: () => cur, counting: () => cur === 'count', hits: () => hits, dot: () => cur === 'home' ? null : dot }; // at home the run does not begin where the play dot floats: you fly down to your place
  for (const k in read) Object.defineProperty(api, k, { get: read[k] });
  return Object.assign(api, { draw, down, move, up, back, go, lesson });
})();
