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
    X.save(); X.translate(x, y); X.scale(s / 12, s / 12); X.fillStyle = X.strokeStyle = c; X.lineWidth = LINE; X.lineCap = 'butt'; X.lineJoin = 'miter'; X.beginPath(); void back;
    const line = (...p) => { p.forEach((v, i) => i % 2 ? 0 : i ? X.lineTo(v, p[i + 1]) : X.moveTo(v, p[i + 1])); }, shape = (...p) => { line(...p); X.closePath(); }, circle = (a, b, r) => { X.moveTo(a + r, b); X.arc(a, b, r, 0, TAU); X.closePath(); }, fill = () => X.fill('evenodd');
    if (k === 'scores') { shape(-11, 11, -11, 3.4, -3.8, 3.4, -3.8, -1.6, 3.8, -1.6, 3.8, 6, 11, 6, 11, 11); circle(0, -7.4, 4.2); X.fill(); } // you on the steps
    else if (k === 'settings') { for (const q of [-1, 1]) { const a = q * 4.4; line(-11, q * 5.6, a - 6.6, q * 5.6); line(a + 6.6, q * 5.6, 11, q * 5.6); } X.stroke(); X.beginPath(); circle(-4.4, -5.6, 4.7); circle(4.4, 5.6, 4.7); X.fill(); }
    else if (k === 'home') { shape(0, -11.4, 11, -1.4, 11, 10.6, -11, 10.6, -11, -1.4); X.moveTo(-3.6, 10.6); X.lineTo(-3.6, 4.6); X.arc(0, 4.6, 3.6, Math.PI, 0); X.lineTo(3.6, 10.6); X.closePath(); fill(); }
    else if (k === 'share') { line(0, 5, 0, -6); X.stroke(); X.beginPath(); shape(0, -11.6, 6.8, -4.2, -6.8, -4.2); X.fill(); X.beginPath(); line(-9.1, 1, -9.1, 9.1, 9.1, 9.1, 9.1, 1); X.stroke(); }
    else if (k === 'again') { ring(-0.4, 0.9, 8.2, LINE, 0.1, 5.2); X.beginPath(); shape(11.4, -10.6, 11.4, 0.4, 1.6, -4); X.fill(); }
    else if (k === 'music') { circle(-6, 7, 4.6); circle(6.4, 5, 4.6); shape(-5.2, 7, -5.2, -8.6, 11, -11.2, 11, 5, 7.4, 5, 7.4, -5.4, -1.4, -4, -1.4, 7); X.fill(); }
    else if (k === 'sound') { shape(-11.4, -4.4, -6.6, -4.4, 0.4, -10.4, 0.4, 10.4, -6.6, 4.4, -11.4, 4.4); X.fill(); ring(1.6, 0, 7.2, LINE - 0.4, -0.95, 0.95); }
    else if (k === 'buzz') { X.fillRect(-5, -11, 10, 22); X.beginPath(); line(-9.6, -6, -9.6, 6); line(9.6, -6, 9.6, 6); X.stroke(); }
    else if (k === 'left' || k === 'right') { const q = k === 'left' ? 1 : -1; line(4.6 * q, -9, -4.4 * q, 0, 4.6 * q, 9); X.lineWidth = LINE + 0.4; X.stroke(); }
    X.restore();
  }
  /** Inside the dot: 1 is the play sign, -1 is the way back, 2 is next. */
  function glyph(x, y, r, g, c, a = 1) {
    if (r < 13 || a <= 0) return; X.save(); X.globalAlpha *= a; X.translate(x, y); X.fillStyle = X.strokeStyle = c; X.lineJoin = 'miter'; X.lineCap = 'butt';
    const p = clamp(g, 0, 1), b = clamp(-g, 0, 1);
    if (p > 0.02) { const s = r * 0.44 * p; X.beginPath(); X.moveTo(-s * 0.62, -s); X.lineTo(s * 1.12, 0); X.lineTo(-s * 0.62, s); X.closePath(); X.fill(); }
    if (b > 0.02) { const s = r * 0.36 * b; X.lineWidth = r * 0.17; X.beginPath(); X.moveTo(s * 0.5, -s); X.lineTo(-s * 0.5, 0); X.lineTo(s * 0.5, s); X.stroke(); }
    X.restore();
  }
  api.icon = icon;
  /** One black creature: dart, chase, pounce, pack, wall, blast, maw. */
  const foe = (k, x, y, r, a, c, o) => { o = { t: V.t, c, bad: c, ...o }; if (typeof Foe !== 'undefined' && Foe.one) Foe.one(k, x, y, r, a, o); else Uni.foe(k === 'wall' || k === 'blast' ? k : 'dart', x, y, r, a, o); };
  /* A boost as a thing: soft, round, the same on every page. shade: a flat colour, for one that is not yours yet. */
  const PAGE = { rush: '#ef5136', freeze: '#2b2478', big: '#8a2f9e', scare: '#e98a12', bolt: '#e5487f', decoy: '#0c8577', swing: '#3d49b8', bombs: '#2f93d6', hole: '#f0a43a', wind: '#c4476a', crowd: '#5a3bb0', beam: '#7a2f8f' }, tint = k => PAGE[k] || NIGHT; // the page of each: a ground on which it stands out
  const boost = (k, x, y, r, shade, sg) => { if (r < 1) return; if (shade) Uni.sign(k, x, y, r, shade, sg || shade); else Uni.sign(k, x, y, r); };
  /** A gift, a heart or a treasure. o.shade: one flat colour, for what you do not have yet. */
  const thing = (k, x, y, r, o) => { if (r >= 1) Thing.draw(k, x, y, r, calm ? 0 : V.t, o); };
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
      const price = o.price ? String(o.price) : '', full = px => wide(o.word, px) + (o.coin || o.art ? px * 1.55 : 0) + (price ? px * 0.8 + px * 1.45 + wide(price, px) : 0) + (o.go ? px * 1.05 : 0); let px = o.px || z(21); const max = w - h * 0.6; if (full(px) > max) px *= max / full(px); let l = x - full(px) / 2;
      if (o.coin) { Uni.chip(l + px * 0.55, yy, px * 0.56, 0.25); l += px * 1.55; } if (o.art) { o.art(l + px * 0.5, yy, px * 0.62); l += px * 1.55; } T(o.word, l, yy, px, o.ink, 1, 'left'); if (o.go) icon('right', l + wide(o.word, px) + px * 0.75, yy, px * 0.4, o.ink); if (price) { l += wide(o.word, px) + px * 0.8; Uni.chip(l + px * 0.55, yy, px * 0.56, 0.25); T(price, l + px * 1.45, yy, px, o.ink, 1, 'left'); }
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
  function purse(x, y, n, px, c, a = 1) { if (a <= 0.004) return; X.save(); X.globalAlpha *= Math.min(1, a); Uni.chip(x, y, px * 0.56, 0.25); X.restore(); T(String(n), x + px * 1.0, y, px, c, a, 'left'); }
  function pursed(right, y, n, px, c, a) { purse(right - wide(String(n), px) - px * 1.0, y, n, px, c, a); }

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
  const pg = { off: 0, v: 0, on: false, vx: 0, nud: 0, hand: 0 }, slides = v => v === 'pal' || v === 'finds', listOf = v => v === 'finds' ? PLKEYS : PKEYS, keyOf = v => v === 'finds' ? onPlace() : one, bgOf = (v, k) => v === 'finds' ? plbg(k) : pbg(k);
  const nextOf = (v, d) => listOf(v)[listOf(v).indexOf(keyOf(v)) + d] || null, stepW = () => { const P = pane(); return P.wide ? P.A.w * 0.4 : V.W / 2; }, away_ = () => clamp(1 - Math.abs(pg.off) * 2.3, 0, 1); // away_: how much of the words is there
  const slideCol = v => { const k = keyOf(v), a = bgOf(v, k), n = nextOf(v, pg.off < 0 ? 1 : -1), q = Math.min(1, Math.abs(pg.off)); return n && q > 0.004 ? mix(a, bgOf(v, n), q) : a; };
  function slideTo(d) { // to the next one. off jumps by a whole page while the one in the middle changes, so nothing is seen to jump
    const n = nextOf(cur, d); if (!n) { pg.v = -d * 2.4; Snd.fx('back'); buzz('tick'); return; } if (!S.met.slid) { S.met.slid = 1; keep(); } pg.off += d; pg.v = 0; pg.hand = 0; turnC = null; turnT = 9; still(); gotT = 9; gotI = -1; gotF = 0; nudge = -1; pickF = null;
    if (cur === 'finds') atPlace = n; else { one = n; if (owns(n)) { S.pal = n; keep(); } } Snd.fx('slide'); buzz('ui');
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
  /** A small being, painted once in a few looks and then only stamped: it breathes, and its eyes jump to somewhere else now and then. Under a finger (v) it is drawn alive. o.eye: -1, 0 or 1, where it looks. o.shade: one flat colour. */
  let painted = 0; // new small pictures in this frame: a page full of them must not stop the movement, so they come a few at a time
  function mini(k, x, y, r, o = {}) {
    const v = o.v || 0, form = o.form === undefined ? formFor(k) : o.form, t = calm ? 0 : V.t + (o.n || 0) * 1.7; if (Math.abs(v) > 0.004) { squash(x, y + r, v, () => body(k, x, y, r, { form, ...eyesOn(x, y, r, v, 0, 0.2), ...(o.shade ? { shade: o.shade } : {}) })); return; }
    let e = o.shade ? 1 : o.eye !== undefined ? 1 + o.eye : [1, 1, 2, 1, 0, 1, 1, 2, 0][Math.floor(t * 0.7) % 9], b = o.shade ? 0 : 0.014 * Math.sin(t * 2.4), R = Math.round(o.size || r); if (R < 1) return; // room for a grown one: wider and much taller than its circle
    const name = e => 'mini' + k + form + e + R + (o.shade || ''), has = e => SPR.has(name(e) + '@' + V.P.toFixed(2)); if (!has(e)) { if (painted >= (form > 1 ? 1 : 2)) { if (e !== 1 && has(1)) e = 1; else if (o.wait) return false; } if (!has(e)) painted++; }
    const s = sprite(name(e), R * 3.6, R * 4, () => body(k, 0, R * 0.6, R, { form, lx: (e - 1) * 0.7, ly: 0.2, t: 1.3, ...(o.shade ? { shade: o.shade } : {}) })), z = r / R; X.save(); X.translate(x, y + r); X.scale((1 - b) * z, (1 + b) * z); stamp(s, 0, -R * 1.6); X.restore(); return true;
  }
  /** The finest thing you can have now: a new character first, then a step for the one you play. */
  const best = () => { const L = Game.shop().filter(q => q.of <= S.coins); return L.filter(q => q.t === 'pal').pop() || L[0] || null; };
  /** Opens the page of one character. One you own is the one you play from now on. */
  function meet(k, i = -1) { one = k; still(); if (cur !== 'pals' || onStage() !== k) { gotT = 9; gotI = -1; } nudge = i; if (owns(k) && S.pal !== k) { S.pal = k; keep(); } go('pal'); }
  const still = () => { restT = 0; demo = 0; demoT = 0; peekT = 0; peek = -1; Demo.stop(); }; // back to the large picture
  /** Coins on their way: n of them from one place to another, in a curve. They land one by one. */
  function fly(n, x0, y0, x1, y1, o = {}) { if (calm) return; for (let i = 0; i < n && flying.length < 24; i++) flying.push({ x0, y0, x1, y1, t: -(o.wait || 0) - i * (o.gap || 0.035), d: o.d || 0.3, r: (o.r || 8) * u(), bend: (hash(i * 7 + n) - 0.5) * 90 * u(), i, ping: o.ping }); }
  function flights(dt) { if (!flying.length) return; for (const q of flying) { q.t += dt; const k = q.t / q.d; if (k <= 0) continue; if (k >= 1) { q.done = 1; if (q.ping) { Snd.fx('coin', q.i + 1); purseT = 0; } continue; } const e = k * k * (3 - 2 * k), dx = q.x1 - q.x0, dy = q.y1 - q.y0, l = Math.hypot(dx, dy) || 1, b = Math.sin(k * Math.PI) * q.bend; Uni.chip(lerp(q.x0, q.x1, e) - dy / l * b, lerp(q.y0, q.y1, e) + dx / l * b, q.r * (1 - 0.25 * e), q.i + k * 7); } if (flying.some(q => q.done)) flying = flying.filter(q => !q.done); }
  let purseT = 9; // since the last coin fell into the purse
  const myCoins = () => Math.round(cash);
  /** Your coins at the top right. They give a small jump when one lands, and shake their head when there are not enough. */
  function wallet(c, a) { const n = String(myCoins()), px = z(20), x = V.W - M() - wide(n, px) / 2, b = calm ? 0 : 0.1 * Math.max(0, 1 - purseT / 0.14); X.save(); X.translate(x + shake(), head()); X.scale(1 + b, 1 + b); X.translate(-x, -head()); pursed(V.W - M(), head(), n, px, c, a); X.restore(); }
  const walletAt = () => ({ x: V.W - M() - wide(String(myCoins()), z(20)) - z(20), y: head() });

  /* All sixteen: one large on the stage, and everyone on the ground below, four by four. A tap sends one up to the stage and the last one back to its place. */
  let sel = null, wasSel = null, carry = null, stood = null, slideX = 0; // sel: who is on the stage. carry: a ball that goes from one page to the next, from where it stood
  const onStage = () => PALS[sel] ? sel : me();
  /* Tall: the hero above, its name and button below it. Shorter: the hero on the left, name and button beside it, so that it can stay large. */
  const castL = () => {
    const U = u(), m = M(), P = pane(), W = P.wide, B = P.B, side_ = !W && V.H < V.W * 1.95, o = { m, P, A: P.A, B, side: side_, top: W ? V.top + m * 0.5 : head() + backR() + 6 * U, bh: Math.max(48, 56 * U) }, row = o.row = W ? Math.min((floor() - head() - backR() - 4 * U) / 4, 116 * U) : clamp(V.H * 0.124, 66, 122 * U);
    o.cw = B.w / 4; o.r = Math.min((row - 25 * U) / 2.35, o.cw * 0.4, 44 * U); o.grid = floor() - row * 4 + 8 * U; if (W) o.grid = Math.max(head() + backR() + 4 * U, o.grid);
    if (side_) { o.bot = o.grid - 14 * U; o.R = Math.min(B.w * 0.2, (o.bot - o.top) * 0.35); o.hx = B.l + B.w * 0.225; o.nx = B.l + B.w * 0.735; o.nw = B.w * 0.51; const c = (o.top + o.bot) / 2; o.cy = lerp(o.top, o.bot, 0.56); o.name = c - 24 * U; o.btn = o.name + 36 * U + o.bh / 2; }
    else { o.hx = o.nx = P.A.x; o.nw = P.A.w; o.btn = W ? floor() - o.bh / 2 : o.grid - 20 * U - o.bh / 2; o.name = o.btn - o.bh / 2 - 34 * U; o.bot = o.name - 30 * U; o.R = Math.min(P.A.w * 0.25, 190 * U, (o.bot - o.top) * 0.36); o.cy = lerp(o.top, o.bot, W ? 0.55 : 0.5); } return o;
  };
  const SLIM = [1, 0.95, 0.89, 0.82], place = (L, i) => ({ x: L.B.l + L.cw * (i % 4 + 0.5), y: L.grid + L.row * Math.floor(i / 4) + L.r * 1.2 }); // SLIM: grown ones are taller, so that they fit under the row above
  /** Who calls you: the best one your coins can pay, or else the next one you save for. */
  const calls = () => { const L = PKEYS.filter(k => !owns(k)), can = L.filter(k => who(k).cost <= S.coins); return can.length ? can.pop() : L[0] || null; };
  function show(k) {
    const a = onStage(); if (k === a) { sel = k; meet(k); return; } wasSel = a; sel = k; turnC = pbg(a); turnT = 0; turnD = 0; const p = place(castL(), PKEYS.indexOf(k)); turnO = { x: p.x, y: p.y }; gotT = 9; gotI = -1; landed_ = 0; if (owns(k)) { S.pal = k; keep(); } Snd.fx('slide');
  }
  let landed_ = 1;
  const GO = 0.34; // seconds a ball needs to the stage
  /** The time since something was bought, on both pages of the characters. The new form springs out at GR.H. */
  function since(dt) { const t0 = gotT; turnT += dt; gotT += dt; const h = calm ? 0 : GR.H; if (gotF && t0 < h && gotT >= h) { Snd.fx('grow', gotI < 0 ? 1 : formFor(one)); buzz('grow'); } }
  /** Pays for a character. The coins fly into it. */
  function get(k, x, y) { const w = walletAt(); if (!Game.buy({ t: 'pal', k, of: who(k).cost })) { nope(); return false; } one = k; fly(12, w.x, w.y, x, y, { r: 9, gap: 0.02 }); gotT = 0; gotI = -1; gotF = 1; still(); Snd.fx('buy'); buzz('buy'); return true; }
  function pals(dt) {
    const L = castL(), U = u(), k = onStage(), mine = owns(k), P = who(k), bg = pbg(k), c = say3(bg), e = at(0.6), t = calm ? 0 : V.t, cx = L.hx; if (inn) since(dt); header('', c); wallet(c, e.a);
    const come = turnT > 5 || calm ? 1 : clamp(turnT / GO, 0, 1), up = come * come * (3 - 2 * come), call = calls(), grow = gotF && gotT < GR.end && !calm ? gotT : 9, light = near(bg, GOLD);
    // its name, and the one button: open its page, get it, or how much is missing
    { const can = !mine && P.cost <= S.coins, step = mine && stepsOf(k) < 15 && UPS.some((q, i) => UPCOST[upOf(k)[i]] <= S.coins), o = { ground: bg, px: z(22) };
      if (mine) Object.assign(o, { word: stepsOf(k) >= 15 ? 'Open' : 'Grow', fill: step && !light ? GOLD : WHITE, ink: INK, go: 1 }); else if (can) Object.assign(o, { word: L.side ? 'Get' : 'Get ' + P.name, price: P.cost, fill: light ? WHITE : GOLD, ink: INK, px: z(20) }); else Object.assign(o, { word: P.cost - S.coins + ' more', coin: 1, fill: tone(bg, 0.22), part: S.coins / P.cost, part_: tone(bg, 0.42), ink: say3(tone(bg, 0.3)), px: z(20) });
      const w = Math.min(L.nw, (mine ? 210 : 290) * U); X.save(); X.translate(mine || can ? 0 : shake(), 0); pill('more', L.nx, L.btn, w, L.bh, o, () => { if (mine) { tap(); meet(k); } else get(k, cx, L.cy); }, 1.3); X.restore();
      const e1 = at(1), a = calm ? 1 : clamp((turnT - 0.06) / 0.2, 0, 1), dy = (1 - ease(a)) * 12 * U; T(P.name, L.nx, L.name + e1.y + dy, size(P.name, 54 * U, L.nw), c, e1.a * a); }
    // everyone in their place. Yours: in full colour, with a name. To get: with a price, on white when you can pay it. The one you look at stands in a light
    PKEYS.forEach((p, i) => {
      const q = place(L, i), e = at(1 + (i % 4 + Math.floor(i / 4)) * 0.4), sel_ = p === k, have_ = owns(p), can = !have_ && who(p).cost <= S.coins, v = clamp(pr['c' + p] ? pr['c' + p].v : 0, -0.3, 1), r = L.r * (0.7 + 0.3 * e.k) * (have_ ? SLIM[formFor(p)] : 0.92), ly = q.y + L.r + 14 * U; hit('c' + p, q.x, L.grid + L.row * (Math.floor(i / 4) + 0.5) - 3 * U, L.cw, L.row, () => { tap(); show(p); }); X.save(); X.globalAlpha *= e.a;
      if (sel_) { const z1 = calm ? 1 : spring(clamp(turnT / 0.28, 0, 1)); X.fillStyle = once('lit' + bg, () => mix(bg, WHITE, 0.3)); const h = L.row - 5 * U; pillPath(q.x, L.grid + L.row * (Math.floor(i / 4) + 0.5) - 3 * U, (L.cw - 3) * z1, h * z1, 30 * U); X.fill(); }
      const hop = p === call && can ? Math.max(0, Math.sin(t * 5.2)) * 5 * U * (Math.sin(t * 1.3) > 0.1 ? 1 : 0) : 0, look = turnT < 1.1 && !sel_ && Math.abs(q.x - cx) > 20 ? Math.sign(cx - q.x) : undefined; // they turn to the one that goes up
      if (!sel_) ground_(q.x, q.y + L.r * 1.0, r * (1 - hop / (40 * U)), bg, have_ ? 1 : 0.6); X.save(); if (!have_) X.globalAlpha *= can || sel_ ? 1 : 0.5; const there = mini(p, q.x, q.y + L.r - r - hop, r, { wait: 1, v, n: i * 0.7, eye: look, size: L.r * (have_ ? SLIM[formFor(p)] : 0.92) }); X.restore(); if (there === false) { X.restore(); return; } // it comes in one of the next frames
      const px = Math.min(z(14), Math.max(13, L.cw * 0.18)); if (have_) { const s = who(p).name; T(s, q.x, ly, size(s, px, L.cw - 8), sel_ ? say3(mix(bg, WHITE, 0.3)) : c); }
      else { const n = String(who(p).cost), w = wide(n, px) + px * 1.35; if (can) fillPill(q.x, ly, Math.min(w + 14 * U, L.cw - 8), 21 * U, WHITE); Uni.chip(q.x - w / 2 + px * 0.5, ly, px * 0.52, 0.25); T(n, q.x - w / 2 + px * 1.3, ly, px, can ? INK : sel_ ? say3(mix(bg, WHITE, 0.3)) : c, can || sel_ ? 1 : 0.85, 'left'); } X.restore();
    });
    // the one you chose rises out of its place
    { const q = place(L, PKEYS.indexOf(k)), moving = come < 1 && wasSel !== null, v = clamp(pr.big ? pr.big.v : 0, -0.3, 1), dip = turnT > GO && turnT < GO + 0.5 && wasSel && !calm ? Math.exp(-(turnT - GO) * 9) * Math.cos((turnT - GO) * 24) * 0.8 : 0, a1 = X.globalAlpha; let x = cx, r = L.R * [1, 0.95, 0.88, 0.8][mine ? formFor(k) : 0] * (inn ? 0.75 + 0.25 * e.k : e.k), y = L.cy + e.y + Math.sin(t * 1.7) * 3 * U * up, al = e.a;
      if (moving) { const b = Math.sin(up * Math.PI); x = lerp(q.x, cx, up) + b * (q.x < cx ? -26 : 26) * U; y = lerp(q.y, L.cy, up); r = lerp(L.r, L.R, up); } else if (inn && carry) { const j = carried(x, y, r); x = j.x; y = j.y; r = j.r; al = 1; } if (inn && come >= 1 && !landed_) { landed_ = 1; Snd.fx('land'); buzz('land'); }
      X.globalAlpha = a1 * al; ground_(x, L.cy + L.R * 1.16, r * up, bg, up * clamp(1.3 - Math.abs(y - L.cy) / L.R, 0, 1)); const o = eyesOn(x, y, r, v, Math.sin(t * 0.8), Math.cos(t * 0.63) * 0.6); if (cur !== 'pal') { if (moving) ball(k, x, y, r, L.R); else if (grow < GR.end) becoming(k, x, y, r, grow, { ...o, mood: grow > GR.H ? 'win' : '' }, bg); else squash(x, y + r, v + dip, () => body(k, x, y, r, { ...o, max: L.R, mood: gotF && gotT < 2 ? 'win' : '' })); } X.globalAlpha = a1; if (inn) stood = { x, y, r }; }
    hit('big', cx, (L.top + L.bot) / 2, L.side ? L.B.w * 0.46 : L.A.w * 0.62, L.bot - L.top, () => { tap(); meet(k); });
  }
  /** While you rest at home the page of the characters is painted, one picture at a time. False when all is there. */
  api.warm = i => { const L = castL(), n = PKEYS.length, k = PKEYS[i % n], f = Math.floor(i / n), own = owns(k), r = L.r * (own ? SLIM[formFor(k)] : 0.92); if (i > n * 2 + 11) return false; if (i > n * 2 + 8) { [() => boost(chosen(), -900, -900, 120), () => Foe.warm('sea'), () => Foe.warm('space')][i - n * 2 - 9](); return true; } painted = 0; if (f === 0) mini(k, -900, -900, r, { eye: 0, size: r }); else if (f === 1) { if (own) mini(k, -900, -900, r, { eye: 1, size: r }); } else { const j = PKEYS.indexOf(onStage()), q = PKEYS[j + [0, 1, -1][Math.floor((i - n * 2) / 3)]]; if (q) body(q, -900, -900, L.R, { later: 1 }); } return true; };
  const SMALL = 0.58; // how large a neighbour is
  /** The two neighbours of the one on the stage. They stand on the same ground, smaller, half outside the page. */
  function sides(cx, cy, R, bg, a, sh = 1) { if (a <= 0.01) return; const i = PKEYS.indexOf(one), S_ = stepW(); for (const d of [-1, 1]) { const k = PKEYS[i + d], q = d + pg.off; if (!k || Math.abs(q) > 1.5) continue; const r = R * lerp(1, SMALL, Math.min(1, Math.abs(q))), x = cx + q * S_, y = cy + R - r; X.save(); X.globalAlpha *= a * sh * lerp(1, 0.9, Math.min(1, Math.abs(q))); ground_(x, cy + R * 1.17, r, bg); ball(k, x, y, r, R); X.restore(); } }
  /** A ball on its way: one large picture, only scaled, so that nothing has to be painted in between. */
  const ball = (k, x, y, r, R) => { R = Math.round(R); X.save(); X.translate(x, y); X.scale(r / R, r / R); body(k, 0, 0, R, { ly: 0.2, later: 1 }); X.restore(); };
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
  const GR = { G: 0.42, H: 0.62, end: 1.5 };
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
      if (grow < GR.end) becoming(k, x, y, r, grow, o, bg); else squash(x, y + r, v - jump * 0.35, () => body(k, x, y, r, { ...o, max: L.r })); X.restore(); }
    hit('try', cx, (L.top + L.bot) / 2, L.A.w * 0.7, L.bot - L.top, () => { if (gotT < GR.H) return; if (demo) { still(); restT = -1; } else { restT = DEMO + 0.01; peekT = 0; } tap(); });
    // the name and one line
    const e1 = at(1), a1 = go1, px = size(P.name, 54 * U, nameW(L.N)), fresh = gotT < 2.2 && (gotI >= 0 || gotF) && !(gotF && gotT < GR.H), s = peekT > 0 ? peek > now ? peek * 5 - n + (peek * 5 - n === 1 ? ' more step to this' : ' more steps to this') : peek === now ? 'This is it now' : 'How it was' : fresh ? gotF ? gotI < 0 ? 'It is yours' : n >= 15 ? 'The Max form' : 'It has grown up a little' : BETTER[gotI] : 'Double tap: ' + P.say[0].toLowerCase() + P.say.slice(1);
    X.save(); X.globalAlpha *= a1; T(P.name, cx + slide * 0.8, L.name + e1.y, px, c, e1.a); say2(s, cx + slide * 0.6, L.say + e1.y, z(17), L.A.w, c, e1.a); X.restore();
    X.save(); X.globalAlpha *= go1; path(k, L, bg, n, now, dt); UPS.forEach((b, i) => bar(k, b, i, L, bg, mine, dt)); X.restore();
    const o = { ground: bg, px: z(24) }, left = P.cost - S.coins, light = near(bg, GOLD); if (mine) Object.assign(o, { word: 'Play', fill: WHITE, ink: INK }); else if (can) Object.assign(o, { word: 'Get ' + P.name, price: P.cost, fill: light ? WHITE : GOLD, ink: INK, px: z(22) }); else Object.assign(o, { word: left + ' more', coin: 1, fill: tone(bg, 0.26), part: S.coins / P.cost, part_: tone(bg, 0.5), ink: say3(tone(bg, 0.32)), px: z(20) });
    X.save(); X.translate(mine || can ? 0 : shake(), 0); pill('get', L.B.x, L.btn, L.B.w, L.bh, o, () => { if (mine) { buzz('soft'); Game.start(L.B.x, L.btn, { skip: 1 }); if (cur !== 'play') go('play'); } else get(k, cx, L.cy); }, 1.8); X.restore();
    arrows(L.N, L.name, WHITE, e.a); slideHand(cx, L.cy + L.r * 1.05); header('', c); wallet(c, e.a);
  }
  /** Shared by the stage of a being and of a boost: rests, then shrinks into the scene, plays it, and comes back. Gives 0..1, how small the large picture is. */
  function running(dt, wait = DEMO) {
    if (inn && !calm) { if (!demo && restT > wait && restT < 50) { demo = 1; demoT = 0; Demo.stop(); } if (demo) { demoT += dt; if (demoT > demoLen && demoT > 1) { demo = 0; restT = -1.5; Demo.stop(); } } }
    return demo ? ease(clamp(demoT / 0.28, 0, 1)) * (1 - ease(clamp((demoT - demoLen + 0.28) / 0.28, 0, 1))) : 0;
  }
  function becoming(k, x, y, r, t, o, bg) {
    const { G, H } = GR, U = u(), a = clamp(t / G, 0, 1), b = clamp((t - H) / 0.5, 0, 1), light = t < H ? clamp((t - 0.12) / (G - 0.12), 0, 1) : 1 - clamp((t - H - 0.04) / 0.2, 0, 1), out = b * (2 - b);
    X.fillStyle = WHITE; if (t < H) for (let i = 0; i < 12; i++) { const q = clamp((t - i * 0.018) / 0.3, 0, 1); if (q <= 0 || q >= 1) continue; const w = i * 2.4 + q * 0.9, d = r * lerp(2.1, 0.4, q * q); disc(x + Math.cos(w) * d, y + Math.sin(w) * d, (2.5 + 3.5 * hash(i)) * U * Math.sin(q * Math.PI)); }
    const b2 = clamp((t - H) / 0.32, 0, 1); if (b > 0 && b < 1) { X.strokeStyle = WHITE; if (b2 < 1) ring(x, y, r * (1 + b2 * (2 - b2) * 0.8), 16 * U * (1 - b2)); X.fillStyle = near(bg, GOLD) ? WHITE : GOLD; for (let i = 0; i < 9; i++) { const w = i / 9 * TAU + 0.3, d = r * (1 + out * (0.55 + 0.4 * hash(i + 5))); disc(x + Math.cos(w) * d, y + Math.sin(w) * d, (3 + 4 * hash(i + 2)) * U * (1 - b)); } }
    // breathes in, trembles, springs out: tall, then wide, then itself
    const s = t < H ? 1 - 0.22 * a * a : 1 + 0.26 * Math.exp(-b * 5) * Math.sin(b * 13), w = t < H ? 0.05 * a * Math.sin(t * 90) * (t > G ? 1 : 0) : -0.16 * Math.exp(-b * 4.5) * Math.cos(b * 15); X.save(); X.translate(x, y + r); X.scale(s * (1 + w), s * (1 - w)); X.translate(-x, -y - r); body(k, x, y, r, o); if (light > 0) { X.globalAlpha *= light; body(k, x, y, r, { ...o, shade: WHITE }); } X.restore();
  }
  /** The path on which it grows up: four forms on one line, each a little taller. In colour what it was and is, in shade what waits. */
  function path(k, L, bg, n, now, dt) {
    const U = u(), e = at(1.3), x0 = L.B.l + 26 * U, x1 = L.B.r - L.ph * 0.48, y = L.line + e.y, lw = 6 * U, gold = near(bg, GOLD) ? WHITE : GOLD, X_ = i => lerp(x0, x1, i / 3), grow = gotF && gotI >= 0 && gotT < GR.end && !calm, to = grow && gotT < 0.2 ? n - 1 : n;
    lineN.k === k ? lineN.v = lerp(lineN.v, to, calm ? 1 : 1 - Math.exp(-dt * 14)) : Object.assign(lineN, { k, v: n }); X.save(); X.globalAlpha *= e.a; fillPill((x0 + x1) / 2, y, x1 - x0 + lw, lw, tone(bg, 0.3)); const f = lineN.v / 15; if (f > 0.004) { const w = (x1 - x0) * f + lw; fillPill(x0 - lw / 2 + w / 2, y, w, lw, gold); }
    for (let i = 0; i < 4; i++) {
      const has = i <= now && !(grow && i === now && gotT < GR.H), r = L.ph * [0.2, 0.235, 0.275, 0.32][i], x = X_(i), pop = grow && i === now && gotT > GR.H ? 1 + 0.4 * Math.exp(-(gotT - GR.H) * 6) * Math.cos((gotT - GR.H) * 16) : 1, v = clamp(pr['f' + i] ? pr['f' + i].v : 0, -0.3, 1), cy = y - 8 * U - r * 1.14;
      if (i === now && !grow || grow && i === now && has) { X.fillStyle = gold; disc(x, y, 7.5 * U); X.fillStyle = bg; disc(x, y, 3.2 * U); } else { X.fillStyle = has ? gold : mix(bg, tone(bg, 0.3), 1); disc(x, y, 5 * U); }
      X.save(); X.translate(x, y); X.scale(pop, pop); X.translate(-x, -y); const seen_ = peekT > 0 && peek === i; if (seen_) { X.fillStyle = once('lit' + bg, () => mix(bg, WHITE, 0.3)); disc(x, cy, Math.min(r * 1.75, (x1 - x0) / 6)); } if (!has && !seen_) X.globalAlpha *= 0.62; mini(k, x, cy, r, { form: i, n: i, v, wait: 1 }); X.restore();
      hit('f' + i, x, y - L.ph * 0.4, (x1 - x0) / 3, L.ph + 14 * U, () => { tap(); still(); peek = i; peekT = 3; });
    }
    X.restore();
  }
  const lineN = { k: '', v: 0 };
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

  /** The scene that shows how something works: the real game, played by a painted finger. s: smaller. win: nothing is drawn outside this round-cornered window. open: 0..1, how far it is open. */
  function scene(kind, k, y0, y1, key, bg, dt, a, hand, s, win, open = 1) {
    const cy = (y0 + y1) / 2, box = s === 1 ? { y0, y1 } : { y0: cy - (y1 - y0) / 2 / s, y1: cy + (y1 - y0) / 2 / s }, D = Demo.play(kind, k, box, dt), g = D.g, L = Uni.look(key), end = clamp((D.end - D.t) * 5, 0, 1) * clamp(D.t * 5, 0, 1), Z = Demo.ZOOM * s;
    const orb = kind === 'orb', ready = a > 0; X.save(); X.beginPath(); X.roundRect(win.x - win.w / 2, win.y - win.h / 2, win.w, win.h, win.r); X.clip(); X.translate(win.x, cy); X.scale(Z, Z); X.translate(-V.W / 2, -cy); X.globalAlpha *= open; Uni.back(null, tone(bg, 0.13), V.t, g);
    // while it opens, only what the large picture does not stand for is there: the danger, and you on the stage of a boost
    if (ready) { Uni.under(g, key, V.t, dt); for (const o of g.orbs) Uni.orb(o, V.t); Uni.mate(g, V.t, dt); } Uni.danger(g, key, V.t, L, null); if (ready || orb) { Uni.you(g, key, V.t, L, { pop: 0, born: 1, dt }); Uni.over(g, key, V.t, dt); } X.restore(); X.globalAlpha = 1;
    if (hand && end > 0) { const q = D.D.tap ? D.t - D.D.tap : 9, x = win.x + (g.p.x - V.W / 2) * Z + 10, fy = cy + (g.p.y - cy) * Z + 42 * clamp(s, 0.78, 1) + (g.on.big > 0 ? 22 : 0), hs = clamp(s, 0.78, 1), low = Math.max(0, fy + 86 * hs - y1 - 6 * u()), hx = x + low * 0.5; X.save(); X.globalAlpha = 0.95 * end; if (q > -0.8 && q < 0.5) taps(hx, fy + 6 * u() - low, 0.95 * hs, q + 0.8, 0.42, 0.72, WHITE); else finger(hx, fy - low, 0.85 * hs, WHITE, INK, 0); X.restore(); } return D;
  }
  /** Two taps: the hand goes down at a and at b, and a ring runs out from the finger each time. */
  function taps(x, y, s, t, a, b, c) {
    let down = 0; for (const p of [a, b]) { const q = t - p; if (q > -0.09 && q < 0.13) down = Math.max(down, q < 0 ? 1 + q / 0.09 : 1 - clamp((q - 0.05) / 0.08, 0, 1)); if (q > 0 && q < 0.5) { const g = X.globalAlpha; X.globalAlpha = g * (1 - q / 0.5); X.strokeStyle = c; ring(x, y, (10 + 40 * ease(q / 0.5)) * s, 6 * s * (1 - q)); X.globalAlpha = g; } }
    const up = 1 - down; finger(x + up * 7 * s, y + up * 15 * s, s * (1 + up * 0.06), WHITE, INK, down);
  }
  // ---------- the practice: big words on the field, under all danger ----------
  function lesson(g) {
    const L = g.les, f = field(), n = L.n, q = LESSONS[Math.min(n, 4)]; if (n < 0 || n > 4) return; const y = Math.max(V.top + 118 * u(), V.H * 0.19), max = V.W - M() * 2, good = L.done > 0, bad = L.oops > 0, s = good ? ['Good', 'Nice', 'Lovely', 'Boom', 'Yes'][n] : bad ? 'Ouch' : q.say, sub = good ? '' : bad ? 'Stay away from black' : q.sub, k = calm ? 1 : spring(clamp((good ? 1 - L.done : bad ? 1.6 - L.oops : L.t) / 0.3, 0, 1)), px = size(q.say, 54 * u(), max);
    X.save(); X.translate(V.W / 2, y); X.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k); T(s, 0, 0, px, f.ink, clamp(k * 1.5, 0, 1)); X.restore(); if (sub) T(sub, V.W / 2, y + px * 0.5 + 24 * u(), size(sub, z(17), max), f.small, clamp(k, 0, 1));
    if (q.of > 1) for (let i = 0; i < q.of; i++) { const x = V.W / 2 + (i - (q.of - 1) / 2) * 30 * u(), yy = y + px * 0.5 + 62 * u(); X.fillStyle = X.strokeStyle = f.ink; if (i < L.got) { disc(x, yy, 10 * u()); X.strokeStyle = f.bg; X.lineCap = X.lineJoin = 'round'; X.lineWidth = 3; X.beginPath(); X.moveTo(x - 4.5 * u(), yy); X.lineTo(x - 1 * u(), yy + 3.6 * u()); X.lineTo(x + 4.8 * u(), yy - 3.6 * u()); X.stroke(); } else ring(x, yy, 8.6 * u(), 2.8); }
    if (n === 3 && !good) { const p = g.p, low = p.y < V.H * 0.68, hx = V.W / 2 + (low ? 0 : p.x > V.W / 2 ? -V.W * 0.22 : V.W * 0.13), hy = low ? Math.max(p.y + 84 * u(), V.H * 0.76) : V.H * 0.46; X.save(); X.globalAlpha *= clamp(L.t * 3, 0, 1); taps(hx, hy, 1.7 * u(), V.t % 1.5, 0.25, 0.55, f.ink); X.restore(); } // the hand shows it, large
  }

  // ---------- home: the title, the dot among danger, how good you are, and you on your hill with the ways to everything else ----------
  /* Three ways to show your coins and your best as things of the drawing. 0: the dot on the i is a coin, a shadow drags your best behind it. 1: your best are balloons that carry the dot. 2: both lie on a track round the dot, and shadows chase a coin through them. */
  api.homeStyle = 0;
  const rich = () => myCoins() > 0 && MODE.some(m => bestOf(m)), HS = () => S.runs ? api.homeStyle : -1;
  function homeL() {
    const P = pane(), m = M(), U = u(), first = !S.runs, A = P.A, B = P.B, wide_ = P.wide, st = HS(), tw = first ? V.W - m * 2 : A.w, px = Math.min(size('Drift', 400, tw), V.H * (wide_ ? 0.3 : 0.2)), title = V.top + m * 1.1 + px * (st === 0 && rich() ? 0.72 : 0.42), under = title + px * 0.42, cx = first ? V.W / 2 : A.x, has = MODE.some(q => bestOf(q));
    const fl = V.H - V.bottom - Math.max(9, 12 * U), th = clamp(V.H * (wide_ ? 0.42 : 0.25), 142, 310), ty = fl - th, bh = modeH(), sw = ty + th * 0.1 - bh / 2, z_ = Math.min(U, wide_ ? 0.9 : 9), by = sw - bh / 2 - 12 * U, lo = first ? V.H - V.bottom - m : wide_ ? floor() : by - 6 * U, all = lo - under;
    const fh = Math.min(58 * U, all * 0.24), flag = under + fh * (wide_ ? 0.6 : 0.86), bal = Math.min(94 * U, all * 0.34), hi = first ? title + px * 0.5 : st === 0 && has ? flag + fh * 0.5 : st === 1 && has ? under + bal : under + 4 * U;
    const r = st === 2 ? clamp(Math.min(tw * 0.18, all * 0.185), 26, 100) : clamp(Math.min(tw * 0.15, (lo - hi) * 0.27), 26, 92), tL = cx - wide('Drift', px) / 2; return { P, m, B, A, px, title, under, tL, th, ty, bh, sw, mode: { x: B.x - (bh + 10 * U) / 2, y: sw, w: B.w - bh - 10 * U }, gx: B.r - bh / 2, by, z: z_, hi, lo, r, fl, cx, flag, fh, bal, cy: first ? lerp(hi, lo, 0.46) : st === 1 && has ? lerp(hi, lo, 0.56) : (hi + lo) / 2 };
  }
  /** Where the dot floats at home, and how it breathes. */
  function homeDot() { const L = homeL(), q = calm ? 0 : 1, t = V.t, ax = HS() === 2 ? 0 : clamp(L.A.w * (HS() ? 0.05 : 0.08), 0, 80), ay = HS() === 2 ? 0 : Math.max(0, Math.min(HS() ? 12 : 20, (L.lo - L.hi) / 2 - L.r * 1.55 - 4)); return { x: L.cx + Math.sin(t * 0.9) * ax * q, y: L.cy + Math.sin(t * 1.7 + 0.6) * ay * q, r: L.r * (1 + 0.04 * q * Math.sin(t * 3) + (bestA.t < 0.6 && bestA.m ? 0.13 * q * Math.exp(-bestA.t * 8) * Math.sin(bestA.t * 26) : 0)) }; }
  let swim = 40, live = 1; const lively = dt => live = lerp(live, { easy: 0.55, medium: 1, hard: 2.1 }[S.mode], 1 - Math.exp(-dt * 5)); // you see how fast a mode is before you play it
  /** Slow danger between the title and the controls. It bends round the dot: nothing touches you here. */
  function flock(L, t, leave) {
    const out = [], q = calm ? 0 : 1, D = homeDot(); if (HS() === 2) return out; for (let i = 0; i < 5; i++) { if (HS() === 0 && i !== 1) continue; if (i === 3 && L.lo - L.hi < L.r * 6 || i === 4 && L.lo - L.hi < L.r * 4.4) continue; // a short screen has room for four
      const r = (8 + hash(i + 2) * 8) * u(), v = (20 + hash(i + 9) * 16) * u() * q, dir = i % 2 ? -1 : 1, WW = L.P.wide && S.runs ? L.A.r : V.W, span = WW + r * 14, s = ((t * v + ((i * 0.38 + 0.12) % 1) * span) % span) - r * 7, tilt = (hash(i + 17) - 0.5) * 0.12, y0 = lerp(L.hi + r * 2.5, L.lo - r * 1.8, i / 4);
      const at_ = p => { let y = y0 + tilt * (p - WW / 2); const x = dir > 0 ? p : WW - p, dx = (x - D.x) / (L.r * 2.1), dy = y - D.y, need = L.r + r + 30 * u(); if (Math.abs(dy) < need) y += (Math.sign(dy || 1) * need - dy) * Math.exp(-dx * dx * 1.6); return { x, y }; }, A = at_(s), B = at_(s + 3);
      out.push({ x: A.x + dir * leave * V.W * 1.2, y: clamp(A.y, L.hi + r, L.lo - r), a: Math.atan2(B.y - A.y, B.x - A.x), r, fade: WW < V.W ? clamp((L.B.l - A.x) / (60 * u()), 0, 1) : 1 });
    } return out;
  }
  let stoodF = null; // where the picture of the place stood at home: it grows into the page of the places
  /** Where the coins are at home: the coins of a run fly there. */
  const homePurse = () => { const L = homeL(), q = [iCoin, coinBall, L => ({ x: L.cx, y: L.cy + track(L).R })][HS()] || iCoin; return q(L); };
  /* What moves on the page. turn: the coin as it flips. tug: since you touched the shadow with the flag. hop: since your character jumped. fall: a coin on its way down to it. ram: two shadows that run into each other. way: how far the chase has run, and its direction. */
  const ho = { turn: 0, spin: 0, tug: 9, hop: 9, fall: null, ram: 2.2, bits: null, way: 0, dir: 1, bump: 9, wait: 0, then: null, flipIn: 4, look: 0 };
  /** Something answers your touch first, then the page changes. */
  const after_ = (s, f) => { if (ho.then) return; ho.wait = calm ? 0 : s; ho.then = f; }, hop = () => { if (ho.hop > 0.5) ho.hop = 0; };
  /** Your character on the hill: it watches what is going on, jumps for a coin, ducks under a finger. */
  function heroAt(x, y, r, v) { const q = ho.hop / 0.46, up = !calm && q < 1 ? Math.sin(q * Math.PI) : 0, land = !calm && q >= 1 && ho.hop < 0.8 ? Math.exp(-(ho.hop - 0.46) * 12) * Math.cos((ho.hop - 0.46) * 24) * 0.8 : 0; return { up, y: up * r * 0.85, v: v || (land > 0.02 ? land : 0), eye: Math.abs(ho.look) > 0.12 ? Math.sign(ho.look) : 0 }; }
  /** A large coin with your count on it. a: how it is turned; its back is the plain coin. */
  function bigCoin(x, y, r, a, n) {
    const w = Math.cos(a), k = Math.max(0.05, Math.abs(w)), e = 0.13 * r * Math.sin(a) * Math.sign(w || 1), R = Math.ceil(r / 6) * 6, face_ = back => sprite('hcoin' + back + R, R * 2.1, R * 2.1, () => { X.scale(R, R); const g = (y0, y1, ...c) => { const q = X.createLinearGradient(-0.3, y0, 0.3, y1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; };
      X.fillStyle = g(-1, 1, '#fff0a0', '#ffd23a', '#ffae18'); disc(0, 0, 1); X.fillStyle = g(-0.8, 0.8, '#f5a216', '#ffcb38'); disc(0, 0, 0.88); X.fillStyle = g(-0.8, 0.8, '#ffc936', '#ffdc62'); disc(0, 0.025, 0.85); if (back) { X.fillStyle = '#d97c0a'; star(0, 0.05, 0.6); X.fillStyle = '#fff6cd'; star(0, -0.02, 0.6); } X.strokeStyle = WHITE; X.lineWidth = 0.065; X.globalAlpha = 0.9; X.beginPath(); X.arc(0, 0, 0.935, 3.55, 4.3); X.stroke(); });
    X.fillStyle = '#c9650e'; for (let j = -1; j <= 1; j++) { X.beginPath(); X.ellipse(x - e * j, y + (j < 0 ? 0 : r * 0.035), r * k, r, 0, 0, TAU); X.fill(); } X.save(); X.translate(x + e, y); X.scale(k, 1); stamp(face_(w < 0 ? 1 : 0), 0, 0, 0, r / R); if (w > 0) { const s = points(n), px = size(s, r * 0.78, r * 1.66); T(s, 0, px * 0.05, px, '#fff0ae'); T(s, 0, 0, px, '#8a3f06'); } X.restore();
  }
  /** 0. The dot on the i. */
  const iCoin = L => { const r = L.px * 0.34; return { x: L.tL + wide('Dr', L.px) + wide('i', L.px) * 0.5 - r * 0.06, y: L.title - L.px * 0.215 - r, r }; };
  /** A cloth that waves in the wind behind the one that drags it. x, y: its front edge. */
  function flag(s, x, y, h, dx, a, tilt, bare) {
    const px = h * 0.52, big = wide(s, px), wB = bare ? 0 : wide('Best', px * 0.62), w = big + wB + h * (bare ? 1.1 : 1.5), cut = h * 0.34, cloth = dark => sprite('flag' + s + Math.round(h) + dark, w + 2, h + 2, () => { X.beginPath(); X.moveTo(w / 2 - h * 0.16, -h / 2); X.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + h * 0.16); X.lineTo(w / 2, h / 2 - h * 0.16); X.quadraticCurveTo(w / 2, h / 2, w / 2 - h * 0.16, h / 2); X.lineTo(-w / 2, h / 2); X.lineTo(-w / 2 + cut, 0); X.lineTo(-w / 2, -h / 2); X.closePath(); X.fillStyle = dark ? '#3a1030' : WHITE; X.fill(); if (!dark) { if (!bare) T('Best', w / 2 - h * 0.36 - big - h * 0.2, px * 0.1, px * 0.62, INK, 0.5, 'right'); T(s, w / 2 - h * 0.36, 0, px, INK, 1, 'right'); } });
const A = cloth(''), D = cloth('d'), t = calm ? 0 : V.t, m = X.getTransform(), step = Math.max(2, Math.round(2.4 * m.a)), n = Math.ceil(A.w * m.a / step), x1 = Math.round((x + dx) * m.a + m.e), z_ = A.c.width / (A.w * m.a); X.save(); X.globalAlpha *= a; X.setTransform(1, 0, 0, 1, 0, 0); const g = X.globalAlpha, H_ = A.h * m.a, y1 = y * m.d + m.f - H_ / 2; /* strips on whole pixels, so that no seam shows */
    for (let i = 0; i < n; i++) { const q = 1 - (i + 0.5) / n, ph = t * 5.2 - q * 6.6, y_ = y1 + (Math.sin(ph) * h * 0.13 * Math.min(1, 0.12 + q * 1.3) + tilt * -q * A.w * 0.4) * m.a, lit = Math.cos(ph) * Math.min(1, q * 1.6), X0 = x1 - n * step + i * step, sx = Math.max(0, A.c.width - (n - i) * step * z_), sw_ = Math.min(step * z_, A.c.width - sx); X.drawImage(A.c, sx, 0, sw_, A.c.height, X0, y_, step, H_); if (lit > 0.02) { X.globalAlpha = g * 0.17 * lit; X.drawImage(D.c, sx, 0, sw_, D.c.height, X0, y_, step, H_); X.globalAlpha = g; } } X.restore(); return w;
  }
  function flagShadow(L, mo, off, a) { // off: how far it is from its place, in screens
    const b = bestOf(mo); if (!b || a <= 0) return; const s = points(b), h = Math.min(L.fh, (L.A.w + L.m) / (wide(s, 0.52) + wide('Best', 0.3224) + 3.3)), U = u(), q = calm ? 0 : 1, t = V.t, px = h * 0.52, w = wide(s, px) + wide('Best', px * 0.62) + h * 1.5, r = h * 0.3, gap = h * 1.12, all = w + gap + r * 2.2, tug = q * Math.exp(-ho.tug * 5) * Math.sin(ho.tug * 16) * 16 * U, x0 = L.cx - all / 2 + w + off * V.W * 1.1 + q * Math.sin(t * 0.7) * Math.max(2, Math.min(12 * U, (L.A.w - all) / 2)), y0 = L.flag + q * Math.sin(t * 1.3) * 4 * U, fx = x0 + gap + r * 0.6 + tug + q * Math.sin(t * 2.6) * 2.5 * U, fy = y0 - 5 * U + q * Math.sin(t * 1.9 + 1) * 4 * U;
    const tilt = Math.atan2(fy - y0, fx - x0) * 0.25; X.save(); X.globalAlpha *= a; X.strokeStyle = INK; X.lineCap = 'round'; X.lineWidth = 2.6 * U; for (const d of [-1, 1]) { X.beginPath(); X.moveTo(x0 + 1, y0 + d * h * 0.36); X.quadraticCurveTo(x0 + gap * 0.4, y0 + d * h * 0.16, fx, fy + d * r * 0.2); X.stroke(); } foe('chase', fx, fy, r, -0.06 + tilt * 2, INK); X.restore(); flag(s, x0, y0, h, 0, a, tilt); /* its tail stays behind the cloth */ if (!off) ho.look = (fx - L.B.x) / V.W; return { x: x0 - w / 2 + gap * 0.6, y: y0, w: all, h };
  }
  /** 1. The figures of your best as balloons, and the coins as one of them. */
  const balloon = (ch, px, c) => sprite('bal' + ch + Math.round(px) + c, px * 1.5, px * 1.7, () => { X.font = face(px * 0.9); X.textAlign = 'center'; X.textBaseline = 'alphabetic'; X.lineJoin = X.lineCap = 'round'; const y = px * 0.31, g = X.createLinearGradient(0, -px * 0.5, 0, px * 0.5); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, mix(c, WHITE, 0.9)); g.addColorStop(1, mix(c, WHITE, 0.5)); const go_ = (w, dx, dy, s) => { X.strokeStyle = X.fillStyle = s; X.lineWidth = w * px; X.strokeText(ch, dx * px, y + dy * px); X.fillText(ch, dx * px, y + dy * px); }; X.fillStyle = mix(c, WHITE, 0.4); X.beginPath(); X.moveTo(0, px * 0.38); X.lineTo(px * 0.075, px * 0.54); X.lineTo(-px * 0.075, px * 0.54); X.closePath(); X.fill(); go_(0.1, 0, 0.035, mix(c, '#5a1040', 0.3)); go_(0.095, 0, 0, g); X.globalCompositeOperation = 'source-atop'; X.globalAlpha = 0.95; X.strokeStyle = WHITE; X.lineWidth = px * 0.05; X.beginPath(); X.arc(0, -px * 0.02, px * 0.33, 3.55, 4.25); X.stroke(); X.beginPath(); X.arc(0, -px * 0.02, px * 0.33, 4.5, 4.53); X.stroke(); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; });
  const coinBall = L => { const t = calm ? 0 : V.t, r = Math.min(37 * u(), L.r * 0.72); return { x: Math.min(L.A.r - r, L.cx + L.A.w * 0.36) + Math.sin(t * 0.8 + 2) * 5 * u(), y: lerp(L.under + L.bal, L.cy, 0.5) + Math.sin(t * 1.25) * 6 * u(), r }; };
  function balloons(L, mo, k, c, a) {
    const b = bestOf(mo); if (!b || k <= 0.01) return null; const s = points(b), t = calm ? 0 : V.t, U = u(), D = homeDot(), px = Math.min(L.bal * 0.98, L.A.w * 0.98 / wide(s, 1)), w = wide(s, px * 0.98), top = L.under + L.bal * 0.56, L_ = [...s].map((ch, i) => { const x = L.cx - w / 2 + wide(s.slice(0, i + 1), px * 0.98) - wide(ch, px * 0.98) / 2, q = (x - L.cx) / (w / 2 || 1), j = calm ? 0 : Math.exp(-ho.bump * 3) * Math.sin(ho.bump * 13 - i) * 13 * U; return { ch, x: x + (D.x - L.cx) * 0.3 + Math.sin(t * 0.9 + i * 1.7) * 2 * U, y: top + q * q * L.bal * 0.2 + Math.sin(t * 1.5 + i * 1.1) * 4.5 * U - j + (1 - k) * 60 * U, a: q * 0.13 + Math.sin(t * 1.1 + i * 2.1) * 0.05 }; });
    X.save(); X.globalAlpha *= a * k; X.strokeStyle = WHITE; X.lineWidth = 1.8 * U; X.lineCap = 'round'; const gx = D.x, gy = D.y - D.r + 2; X.save(); X.globalAlpha *= 0.75; X.beginPath(); for (const q of L_) { if (q.ch === ',') continue; const y = q.y + px * 0.5; X.moveTo(q.x - Math.sin(q.a) * px * 0.5, y); X.quadraticCurveTo(lerp(q.x, gx, 0.35), lerp(y, gy, 0.72), gx, gy); } X.stroke(); X.restore(); for (const q of L_) stamp(balloon(q.ch, px, c), q.x, q.y, q.a, 0.7 + 0.3 * k); X.restore(); return { y: top, w, h: L.bal };
  }
  /** 2. The track round the dot. */
  const track = L => { const w = L.r * 0.86; return { w, R: L.r * 1.3 + w / 2, px: w * 0.5 }; };
  /** Words on a bend, on a thick piece of the track. low: at the bottom, so that they still stand upright. */
  function bow(id, R, w, px, parts, fill, low) { // parts: [text, colour, size] or ['', 0, size] for a coin
    const wd = parts.map(p => (p[0] ? wide(p[0], p[2]) : p[2]) + px * 0.28), sum = wd.reduce((a, b) => a + b, 0) - px * 0.28, half = (sum + px * 0.7) / 2 / R, B = (R + w) * 2.1; return { half, s: sprite('bow' + id + Math.round(R), B, B, () => { X.lineCap = 'round'; X.strokeStyle = fill; const m = low ? Math.PI / 2 : -Math.PI / 2; ring(0, 0, R, w * 0.94, m - half, m + half); let at0 = -sum / 2; const put = (len, f) => { const a = (at0 + len / 2) / R; X.save(); X.rotate(low ? -a : a); X.translate(0, low ? R : -R); f(); X.restore(); at0 += len; };
      parts.forEach((p, i) => { if (!p[0]) put(p[2], () => Uni.chip(0, 0, p[2] * 0.5, 0.25)); else [...p[0]].forEach((ch, j) => { const len = wide(p[0].slice(0, j + 1), p[2]) - wide(p[0].slice(0, j), p[2]); put(len, () => T(ch, 0, 0, p[2], p[1], p[3] || 1)); }); at0 += px * 0.28; }); }) };
  }
  function chase(L, dt, c, a, leave) {
    const K = track(L), D = homeDot(), U = u(), b = bestOf(S.mode), n = myCoins(), v = calm ? 0 : 0.62 * live * (1 + 2.4 * Math.exp(-ho.bump * 2.2)), q = ease(bestA.t / 0.3); ho.way += v * ho.dir * dt; ho.look = Math.cos(ho.way); X.save(); X.globalAlpha *= a; X.strokeStyle = tone(c, 0.2); ring(L.cx, L.cy, K.R, K.w); const on_ = (g, f) => { const x = L.cx + Math.cos(g) * K.R, y = L.cy + Math.sin(g) * K.R; f(x, y, g + ho.dir * Math.PI / 2); };
    X.save(); X.beginPath(); X.arc(L.cx, L.cy, K.R + K.w / 2, 0, TAU); X.arc(L.cx, L.cy, K.R - K.w / 2, 0, TAU, true); X.clip(); [0.62, 1.12, 1.66].forEach((o, i) => on_(ho.way - ho.dir * (o + 0.06 * Math.sin(V.t * 3 + i * 2)), (x, y, g) => { const w = Math.sin(V.t * 5 + i * 2) * K.w * 0.07; foe(i ? 'dart' : 'chase', x + Math.cos(ho.way) * w, y + Math.sin(ho.way) * w, K.w * [0.27, 0.22, 0.18][i], g, INK); })); on_(ho.way, (x, y) => Uni.chip(x, y, K.w * 0.25, V.t * 4)); X.restore();
    const near_ = m => { const d = Math.abs(((ho.way - m) % TAU + TAU * 1.5) % TAU - Math.PI); return calm ? 0 : clamp(1 - d / 0.8, 0, 1); }, pop_ = m => 1 + 0.035 * near_(m) + (calm ? 0 : 0.06 * Math.exp(-ho.bump * 7) * Math.cos(ho.bump * 26));
    if (b) { const p = bow('b' + S.mode + b + K.w.toFixed(0), K.R, K.w, K.px, [['Best', INK, K.px * 0.62, 0.55], [points(b), INK, K.px]], WHITE); stamp(p.s, L.cx, L.cy, (1 - q) * bestA.d * 0.6, pop_(-Math.PI / 2)); } if (rich()) { const p = bow('c' + n + K.w.toFixed(0), K.R, K.w, K.px, [['', 0, K.px * 1.3], [points(n), INK, K.px]], WHITE, 1); stamp(p.s, L.cx, L.cy, 0, pop_(Math.PI / 2) + (calm ? 0 : 0.08 * Math.max(0, 1 - purseT / 0.14))); } X.restore();
    if (b) hit('scores', L.cx, L.cy - K.R, K.R * 1.5, K.w, () => { tap(); ho.bump = 0; ho.dir *= -1; after_(0.3, () => go('scores')); }); if (rich()) hit('coins', L.cx, L.cy + K.R, K.R * 1.3, K.w, () => { tap(); ho.bump = 0; hop(); after_(0.3, () => go('pals')); });
  }
  /** Two shadows see the dot, miss it, and run into each other. A coin jumps out, and your character jumps for it. */
  function ram(L, dt, a) {
    if (calm || L.P.wide || L.lo - L.hi < L.r * 3.2) return; ho.ram += dt; const T0 = 7, t = ho.ram % T0, U = u(), y = Math.min(L.lo - 20 * U, L.cy + L.r + 46 * U), hitAt = 1.5, X1 = L.cx + Math.sin(Math.floor(ho.ram / T0) * 2.3) * L.A.w * 0.2;
    if (t < hitAt) { const q = Math.pow(t / hitAt, 1.7), r = 13 * U; X.save(); X.globalAlpha *= a; for (const d of [-1, 1]) { const x = X1 + d * ((1 - q) * (V.W * 0.62) + r * 0.8), y_ = y + Math.sin(q * 7 + d) * 10 * U * (1 - q); foe('chase', x, y_, r, d > 0 ? Math.PI : 0, INK); } X.restore(); ho.bits = null; ho.look = Math.sin(t * 5); }
    else if (t < hitAt + 0.7) { if (!ho.bits) { ho.bits = 1; ho.fall = { t: 0, x: X1, y }; } const k = (t - hitAt) / 0.7, e = ease(k); X.save(); X.globalAlpha *= a; X.fillStyle = INK; for (let i = 0; i < 9; i++) { const g = i / 9 * TAU + hash(i) * 0.5, d = (18 + 44 * hash(i + 5)) * U * e; disc(X1 + Math.cos(g) * d * 1.3, y + Math.sin(g) * d, (3 + 5 * hash(i + 9)) * U * (1 - k)); } X.strokeStyle = WHITE; X.globalAlpha *= 0.9; if (k < 0.6) ring(X1, y, (14 + 44 * ease(k / 0.6)) * U, 7 * U * (1 - k / 0.6)); X.restore(); }
  }
  /** The coin on its way down to your character. */
  function falling(dt) { const f = ho.fall; if (!f || !stood) return; f.t += dt; const T1 = 0.72, k = f.t / T1, x1 = stood.x, y1 = stood.y - stood.r * 1.7; if (k >= 1) { ho.fall = null; return; } if (f.t > T1 - 0.24 && f.t - dt <= T1 - 0.24) hop(); ho.look = (lerp(f.x, x1, k) - x1) / V.W * 3; Uni.chip(lerp(f.x, x1, k), lerp(f.y, y1, k * k) - Math.sin(k * Math.PI) * 70 * u() * (1 - k * 0.5), (f.r || 11) * u(), k * 9); }
  function homeThings(L, dt, c, leave) {
    const e = at(1.4), U = u(), st = HS(), W = V.W; if (inn) { for (const k of ['tug', 'hop', 'bump']) ho[k] += dt; if (ho.then) { ho.wait -= dt; if (ho.wait <= 0) { const f = ho.then; ho.then = null; queueMicrotask(() => { if (cur === 'home') f(); }); } } } else ho.then = null;
    const jump_ = calm ? 0 : 0.12 * Math.max(0, 1 - purseT / 0.14), out = leave ? ease(tt / 0.35) : 0, a = leave ? 1 - out : e.a, coinTap = (x, y, r) => hit('coins', x, y, r * 2, r * 2, () => { tap(); Snd.fx('coin', 3); ho.spin = 1; ho.fall = { t: 0, x, y, r: 13 }; after_(0.5, () => go('pals')); });
    { ho.flipIn -= dt; if (ho.flipIn < 0) { ho.flipIn = 7; ho.spin = 1; } if (ho.spin > 0) { ho.spin = calm ? 0 : Math.max(0, ho.spin - dt / 0.9); } ho.turn = TAU * ease(1 - ho.spin) * (ho.spin > 0 ? 1 : 0); }
    const bigOne = q => { const y = q.y + e.y - (calm ? 0 : Math.sin(ho.spin * Math.PI) * 10 * U); X.save(); X.globalAlpha *= a; held('coins', q.x, q.y, () => { X.save(); X.translate(q.x, y); X.scale(1 + jump_, 1 + jump_); X.translate(-q.x, -y); bigCoin(q.x, y, q.r, ho.turn, myCoins()); X.restore(); }); X.restore(); if (inn) coinTap(q.x, q.y, q.r); };
    ho.look = 0; if (st === 0) { ram(L, dt, a); if (rich()) bigOne(iCoin(L)); const q = clamp(bestA.t / 0.5, 0, 1), come = inn && !bestA.m ? 1 - spring(clamp(tt / 0.6, 0, 1)) : 0; if (bestA.m && q < 1 && !calm) flagShadow(L, bestA.m, q * q * 1.2, 1); const F = flagShadow(L, S.mode, leave ? out * 1.3 : calm ? 0 : bestA.m ? spring(q) - 1 : -come, leave ? 1 : inn ? 1 : e.a); if (F && inn) hit('scores', F.x, F.y, F.w, F.h + 10 * U, () => { tap(); ho.tug = 0; Snd.fx('leap', 0); after_(0.3, () => go('scores')); }); }
    if (st === 1) { const q = clamp(bestA.t / 0.4, 0, 1); if (bestA.m && q < 0.5) balloons(L, bestA.m, 1 - q * 2, c, a); if (rich()) { const Q = coinBall(L), D = homeDot(); X.save(); X.globalAlpha *= a * 0.75; X.strokeStyle = WHITE; X.lineWidth = 1.8 * U; X.beginPath(); X.moveTo(Q.x, Q.y + Q.r); X.quadraticCurveTo(lerp(Q.x, D.x, 0.3), D.y - D.r * 0.8, D.x, D.y - D.r + 2); X.stroke(); X.restore(); bigOne(Q); } const F = balloons(L, S.mode, bestA.m ? spring(q) : 1, c, a); if (F && inn) hit('scores', L.cx, F.y, Math.min(W, F.w), F.h, () => { tap(); ho.bump = 0; after_(0.34, () => go('scores')); }); }
    if (st === 2) chase(L, dt, c, a, leave); if (inn) falling(dt);
  }
  /** The wheel of the settings: eight round teeth and a hole. */
  function gear(x, y, r, c) { stamp(sprite('gear' + c + Math.round(r), r * 2.4, r * 2.4, () => { X.fillStyle = X.strokeStyle = c; X.lineCap = 'round'; X.lineWidth = r * 0.42; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + TAU / 16; X.beginPath(); X.moveTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5); X.lineTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82); X.stroke(); } ring(0, 0, r * 0.54, r * 0.42); }), x, y); }
  /** The cup, soft like the boosts. r: half its height. */
  function cup(x, y, r, turn = 0, kx = 1, ky = kx) {
    const R = Math.max(8, Math.ceil(r / 8) * 8); stamp(sprite('cup' + R, R * 2.6, R * 2.5, () => {
      X.scale(R, R); const g = (x0, y0, x1, y1, ...c) => { const q = X.createLinearGradient(x0, y0, x1, y1); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; }, bowl = () => { X.beginPath(); X.moveTo(-0.66, -0.94); X.quadraticCurveTo(0, -1.02, 0.66, -0.94); X.quadraticCurveTo(0.76, -0.92, 0.74, -0.8); X.bezierCurveTo(0.7, -0.1, 0.42, 0.24, 0, 0.26); X.bezierCurveTo(-0.42, 0.24, -0.7, -0.1, -0.74, -0.8); X.quadraticCurveTo(-0.76, -0.92, -0.66, -0.94); X.closePath(); };
      X.save(); X.shadowColor = 'rgba(60,10,30,.28)'; X.shadowBlur = 0.12 * R * V.D; X.shadowOffsetY = 0.07 * R * V.D; X.strokeStyle = g(-1, -0.8, 1, 0, '#ffc02a', '#e88a0a'); X.lineWidth = 0.19; for (const d of [-1, 1]) { X.beginPath(); X.moveTo(d * 0.68, -0.68); X.bezierCurveTo(d * 1.24, -0.82, d * 1.16, -0.02, d * 0.5, -0.02); X.stroke(); }
      X.fillStyle = g(-0.3, 0.2, 0.35, 0.7, '#ffb21e', '#d97706'); X.beginPath(); X.moveTo(-0.17, 0.1); X.lineTo(0.17, 0.1); X.quadraticCurveTo(0.1, 0.42, 0.3, 0.66); X.lineTo(-0.3, 0.66); X.quadraticCurveTo(-0.1, 0.42, -0.17, 0.1); X.fill(); X.fillStyle = g(-0.5, 0.6, 0.5, 1, '#ffd34d', '#e58a08'); X.beginPath(); X.roundRect(-0.54, 0.62, 1.08, 0.34, 0.15); X.fill(); bowl(); X.fillStyle = '#ffc52e'; X.fill(); X.restore();
      bowl(); X.fillStyle = g(-0.6, -0.9, 0.6, 0.2, '#ffe88a', '#ffc52e', '#f09a10'); X.fill(); X.strokeStyle = 'rgba(255,255,255,.9)'; X.lineWidth = 0.1; X.beginPath(); X.moveTo(-0.5, -0.68); X.quadraticCurveTo(-0.48, -0.3, -0.3, -0.08); X.stroke(); X.fillStyle = '#fff6d2'; X.strokeStyle = '#fff6d2'; X.lineWidth = 0.09; X.lineJoin = 'round'; X.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 0.125 : 0.26; X.lineTo(0.06 + Math.cos(a) * q, -0.44 + Math.sin(a) * q); } X.closePath(); X.fill(); X.stroke(); }), x, y, turn, r / R * kx, r / R * ky);
  }
  /** A round button with a picture and a word under it. o.fill, o.ring: six parts, how many are full. o.news: a small white label on its edge. */
  function bubble(id, x, y, r, word, ly, o, art, act, i) {
    const U = u(), e = at(i), yy = y + e.y; X.save(); X.globalAlpha *= e.a; held(id, x, yy, () => { X.fillStyle = o.fill; disc(x, yy, r); art(x, yy, r);
      if (o.ring !== undefined) { X.lineCap = 'round'; const g = 0.17, a = TAU / 6; for (let j = 0; j < 6; j++) { X.strokeStyle = j < o.ring ? o.gold : o.rim; ring(x, yy, r + 6 * U, 4.6 * U, -Math.PI / 2 + a * j + g, -Math.PI / 2 + a * (j + 1) - g); } }
      if (o.news) { const p = z(13.5), w = wide(o.news, p) + 18 * U; fillPill(x, yy - r - 1 * U, w, 24 * U, WHITE); T(o.news, x, yy - r - 1 * U, p, INK); } }, 0.1);
    T(word, x, ly + e.y, z(14.5), o.ink); X.restore(); hit(id, x, (y - r + ly + 10 * U) / 2, Math.max(r * 2 + 14 * U, 64), ly + 10 * U - y + r, act);
  }
  function home(dt) {
    const L = homeL(), U = u(), c = col(), k = say3(c), first = !S.runs, w = wide('Drift', L.px), e0 = at(0), leave = cur === 'play', B = L.B, W = V.W;
    if (cur === 'home' || prev === 'home') { X.save(); const a0 = X.globalAlpha = inn ? clamp(tt * 4, 0, 1) : leave ? 1 : e0.a; swim += dt * lively(dt); for (const d of flock(L, swim, inn ? 0 : leave ? ease(tt / 0.4) : 0)) { X.globalAlpha = a0 * d.fade; foe('dart', d.x, d.y, d.r, d.a, INK); } X.restore(); }
    if (api.debug && inn) T('Drift', L.cx, L.title, L.px, WHITE, 0.01); const dbg = api.debug; api.debug = false; [...'Drift'].forEach((ch, i) => { const e = at(i * 0.8, L.px * 0.2), lx = L.cx - w / 2 + wide('Drift'.slice(0, i + 1), L.px) - wide(ch, L.px); T(ch === 'i' && HS() === 0 && rich() ? '\u0131' : ch, lx, L.title + e.y, L.px, WHITE, e.a, 'left'); }); api.debug = dbg;
    if (first) { hit('start', W / 2, V.H / 2, W, V.H, null, { down: 1 }); return; } if (L.P.wide) hit('start', (B.l - L.m / 2) / 2, V.H / 2, B.l - L.m / 2, V.H, null, { down: 1 }); else hit('start', W / 2, L.by / 2, W, L.by, null, { down: 1 });
    { const e = at(2), y = L.sw + e.y; X.save(); X.globalAlpha *= e.a; held('settings', L.gx, y, () => { X.fillStyle = tone(c, 0.28); disc(L.gx, y, L.bh / 2); gear(L.gx, y, L.bh * 0.29, k); }, 0.12); X.restore(); hit('settings', L.gx, L.sw, L.bh, L.bh, () => { tap(); go('settings'); }); }
    homeThings(L, dt, c, leave);
    // you, on your hill, in your colour. On both sides the ways to the boosts and to the places
    const p = me(), own = pbg(p), hill = near(own, c) ? tone(c, 0.3) : own, hk = say3(hill), R = L.P.wide ? B.w * 0.86 : Math.max(W, 380 * U) * 0.94, e3 = at(2.2, 40), top = L.ty + L.th * 0.33, br = Math.min(L.th * 0.215, B.w * 0.125), bx = Math.min(B.w * 0.36, 210 * U), ly = L.fl - 7 * U, by = ly - 21 * U - br, t = calm ? 0 : V.t;
    X.save(); X.globalAlpha *= e3.a; X.fillStyle = hill; X.beginPath(); X.ellipse(B.x, top + R * 0.72 + e3.y, R, R * 0.72, 0, 0, TAU); X.fill(); X.restore();
    { const e = at(2.6), form = formFor(p), r = L.th * [0.27, 0.255, 0.235, 0.215][form], v = pr.pals ? clamp(pr.pals.v, -0.3, 1) : 0, cy = ly - 20 * U - r + e.y; X.save(); X.globalAlpha *= e.a; const h = heroAt(B.x, cy, r, v); ground_(B.x, cy + r * 1.02, r * (1 - h.up * 0.3), hill); if (cur !== 'pals') mini(p, B.x, cy - h.y, r, { v: h.v, eye: h.eye }); if (inn) stood = { x: B.x, y: cy, r }; T('Characters', B.x, ly + e.y, z(14.5), hk); X.restore(); const y0 = L.sw + L.bh / 2 + 3 * U; hit('pals', B.x, (y0 + L.fl + 4 * U) / 2, bx * 2 - br * 2 - 18 * U, L.fl + 4 * U - y0, () => { tap(); go('pals'); }); }
    { const own_ = KEYS.filter(have), news = own_.includes(S.fresh), q = news ? S.fresh : own_[own_.length - 1]; bubble('orbs', B.x - bx, by, br, 'Boosts', ly, { fill: near(hill, NIGHT) ? mix(hill, WHITE, 0.16) : tone(hill, 0.34), ink: hk, news: news ? 'New' : '' }, (x, y, r) => boost(q, x, y + Math.sin(t * 1.4) * 2, r * 0.66), () => { tap(); go('orbs'); }, 3); }
    { const pl = placeNow(), aim = pl === 'field' ? nextPlace() || 'field' : pl, ok = Game.placeOpen(aim), set = PLACES[aim].set, n = set ? setOf(set).filter(f => got(f.id)).length : 0, fresh = PLKEYS.some(q => PLACES[q].set && fullSet(PLACES[q].set) && !S.met['set' + PLACES[q].set]);
      bubble('finds', B.x + bx, by, br, 'Places', ly, { fill: plbg(aim), ink: hk, ring: ok ? undefined : n, gold: near(hill, GOLD) ? WHITE : GOLD, rim: tone(hill, 0.3), news: fresh ? 'New' : pl !== 'field' ? PLACES[pl].name : '' }, (x, y, r) => { const s = r * (aim === 'space' ? 0.56 : 0.7); world(aim, x, y + r * 0.04, s, { open: ok, t: V.t, small: 1, R: s }); if (!ok) T(n + '/6', x, y + r * 0.04, r * 0.42, WHITE); if (inn) stoodF = { x, y, r: s }; }, () => { tap(); go('finds'); }, 3.4); }
  }

  // ---------- play: a pause button, and lessons without words ----------
  function field() { const key = Game.now ? Game.now() : null, L = look(key); return { key, bg: L.bg || col(), ink: L.bg ? (contrast(L.ink || WHITE, L.bg) >= 2.4 ? L.ink || WHITE : on(L.bg)) : WHITE, small: L.bg ? (contrast(L.ink || WHITE, L.bg) >= 4.5 ? L.ink || WHITE : on(L.bg)) : on(col()), you: L.you || WHITE }; }
  const pauseAt = () => ({ x: V.W - 34, y: V.top + 34 });
  function finger(x, y, s, c, back, down) { X.save(); X.translate(x, y); X.rotate(-0.32); X.scale(s * (1 - down * 0.05), s * (1 - down * 0.05)); X.fillStyle = c; X.strokeStyle = back; X.lineWidth = 3; X.lineJoin = 'round'; X.beginPath(); X.moveTo(-9, 3); X.arc(0, 0, 9, Math.PI, 0); X.lineTo(9, 27); X.quadraticCurveTo(34, 29, 34, 41); X.lineTo(31, 62); X.quadraticCurveTo(29, 74, 17, 74); X.lineTo(2, 74); X.quadraticCurveTo(-6, 74, -11, 66); X.lineTo(-25, 46); X.quadraticCurveTo(-28, 38, -20, 36); X.quadraticCurveTo(-15, 36, -9, 43); X.closePath(); X.fill(); X.stroke(); X.restore(); }
  let coinG = null, coinN = 0, coinT = 9;
  function play(dt) {
    const g = Game.g; if (!g && inn) return; const p = pauseAt(), f = g ? field() : { ink: WHITE, small: WHITE, bg: col() }, e = at(1), show = inn && !(g && g.over); if (show) { X.save(); X.globalAlpha = 0.8 * e.a; X.fillStyle = f.ink; held('pause', p.x, p.y, () => { X.beginPath(); X.roundRect(p.x - 8.5, p.y - 9.5, 6, 19, 2.4); X.roundRect(p.x + 2.5, p.y - 9.5, 6, 19, 2.4); X.fill(); }); X.restore(); hit('pause', p.x, p.y, 60, 60, () => { tap(); Game.pause(); if (cur === 'play') go('pause'); }); }
    if (!g || !inn || g.over) return;
    if (g.les) { const px = z(16), w = wide('Skip', px), x = M(); X.save(); X.globalAlpha = 0.85 * e.a; held('skip', x + w / 2, p.y, () => T('Skip', x, p.y, px, f.small, 1, 'left')); X.restore(); hit('skip', x + w / 2, p.y, w + 36, 56, () => { tap(); Game.skip(); }); }
    else { if (coinG !== g) { coinG = g; coinN = g.coins; coinT = 9; } if (coinN !== g.coins) { coinN = g.coins; coinT = 0; } coinT += dt; const px = z(17), b = calm ? 1 : 1 + 0.22 * Math.max(0, 1 - coinT / 0.18); X.save(); X.translate(M() + px * 0.6, p.y); X.scale(b, b); purse(0, 0, g.coins, px, f.small, e.a * (g.coins ? 1 : 0.6)); X.restore(); }
    if (taught.g !== g) taught = { g, d: 0, x: g.p.x, y: g.p.y, hide: 0, t: 0 }; taught.t += dt; taught.d += Math.hypot(g.p.x - taught.x, g.p.y - taught.y); taught.x = g.p.x; taught.y = g.p.y; if (taught.d > 130) taught.hide = Math.min(1, taught.hide + dt * 4);
    const a = !g.les || g.les.n > 0 ? 0 : clamp((taught.t - 0.35) * 4, 0, 1) * (1 - taught.hide);
    if (a > 0) { const q = (V.t * 0.62) % 1, s = Math.sin(V.t * 2.3), sx = Math.min(76, V.W * 0.2) * s, r = 10.5, x = g.p.x + sx, y = g.p.y; void q; X.save(); X.globalAlpha = a; X.lineCap = 'round'; X.strokeStyle = f.ink; X.globalAlpha = a * 0.35; X.setLineDash([2, 9]); X.lineWidth = 3; const R = Math.min(76, V.W * 0.2); X.beginPath(); X.moveTo(g.p.x - R, y); X.lineTo(g.p.x + R, y); X.stroke(); X.setLineDash([]); X.globalAlpha = a * 0.55; X.fillStyle = f.ink; disc(x, y, r); X.globalAlpha = a; finger(x + 8, Math.min(y + 40, V.H - 86), 0.95, WHITE, INK, 1); X.restore(); }
    if (!g.les && !S.met.tap) { if (g.uses) { S.met.tap = 1; keep(); } else if (g.pw >= 1 && !Game.word && !g.orbs.length && (taught.told || 0) < 3 && taught.t - (taught.at || -9) > 6) { taught.told = (taught.told || 0) + 1; taught.at = taught.t; Game.say('Double tap', 'When the ring is full'); } }
    const want = !g.les && !Game.word && g.orbs.length > 1 && S.orbs === 0 && g.taken === 0; hint = clamp(hint + (want ? dt * 4 : -dt * 6), 0, 1); if (hint > 0.01 && g.orbs.length) { const y0 = Math.min(...g.orbs.map(o => o.y)), y = y0 - 78 > V.top + 118 ? y0 - 78 : Math.max(...g.orbs.map(o => o.y)) + 96, px = z(20); T('Take one', V.W / 2, y + (calm ? 0 : Math.sin(V.t * 5) * 3 + (1 - spring(hint)) * 14), px, f.ink, hint); }
  }

  // ---------- pause ----------
  function pauseL() { const m = M(), U = u(), h = Math.max(48, PILL()), P = pane(); if (P.wide) { const px = Math.min(size('Paused', 400, P.A.w), V.H * 0.2), title = V.top + m + px * 0.42, sp = 50 * U, y1 = V.H / 2 + 34 * U, hi = title + px * 0.5; return { m, P, h, px, title, sp, sc: y1 - h / 2 - 92 * U, y1, y2: y1 + h + GAP(), r: Math.min(P.A.w * 0.2, (floor() - hi) * 0.3), y: (hi + floor()) / 2 }; } const px = Math.min(size('Paused', 400, V.W - m * 2), V.H * 0.13), title = V.top + m * 1.1 + px * 0.42, y2 = floor() - h / 2, y1 = y2 - h - GAP(), hi = title + px * 0.5, lo = y1 - h / 2, sp = 44 * U, sc = hi + 26 * U + sp * 0.36, h2 = sc + sp * 0.5 + 28 * U; return { m, P, h, px, title, y1, y2, sp, sc, r: Math.min(V.W * 0.2, (lo - h2) * 0.27), y: (h2 + lo) / 2 }; }
  function pause() {
    const L = pauseL(), A = L.P.A, B = L.P.B, U = u(), e = at(0, L.px * 0.5), g = GAP(), w = (B.w - g) / 2, x = i => B.x + (i ? 1 : -1) * (w + g) / 2; T('Paused', A.x, L.title + e.y, L.px, WHITE, e.a); hit('resume', A.x, L.y, A.w, L.r * 2.8, () => { tap(); go('count'); });
    { const g = Game.g; if (g && !g.les) { const e = at(1), s = points(g.score); T(s, B.x, L.sc + e.y, size(s, L.sp, B.w), WHITE, e.a); T('Level ' + g.lvl, B.x, L.sc + L.sp * 0.5 + 16 * U + e.y, z(17), WHITE, e.a); } }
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
    pill('how', B.x, hy, B.w, 64 * U, { ground: c, word: 'How to play', fill: WHITE, ink: INK, px: z(22) }, () => { tap(); Game.start(last.x, last.y, { lesson: true }); if (cur !== 'play') go('play'); }, 3);
    // erase: quiet, and only on the second tap
    if (inn) { erase = Math.max(0, erase - dt); erased = Math.max(0, erased - dt); } const s = erased > 0 ? 'All erased' : erase > 0 ? 'Tap again to erase' : 'Erase everything', p = z(15), hot = erase > 0;
    pill('erase', B.x, ey, wide('Tap again to erase', p) + 44 * U, 40 * U, { ground: c, word: s, px: p, flat: 1, fill: hot ? tone(c, 0.25) : c, part: hot ? erase / 3.2 : 0, part_: tone(c, 0.5), ink: WHITE }, () => { if (erased > 0) return; if (erase > 0) { erase = 0; erased = 2.4; Object.assign(S, { runs: 0, orbs: 0, use: {}, fresh: null, scores: { easy: [], medium: [], hard: [] }, taught: false, school: false, coins: 0, gifts: 0, hearts: 0, armour: 0, finds: {}, sets: {}, place: 'field', pals: ['dot'], pal: 'dot', up: Object.fromEntries(PKEYS.map(k => [k, [0, 0, 0]])), met: {}, lvl: {} }); keep(); Snd.fx('toggle', false); buzz('soft'); } else { erase = 3.2; tap(); } }, 3.6);
  }

  // ---------- top scores ----------
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], date = d => { const a = new Date(d), n = new Date(); return a.getFullYear() === n.getFullYear() ? a.getDate() + ' ' + MON[a.getMonth()] : MON[a.getMonth()] + ' ' + a.getFullYear(); };
  const scoresL = () => { const P = pane(), h = modeH(), q = P.wide ? P.A : P.B, y = head() + backR() + 18 * u() + h / 2; return { P, mode: { x: q.x, y, w: q.w }, top: y + h / 2 + 8 * u() }; };
  /** The best one as large as it goes, the others as a quiet list. */
  function scores() {
    const L = scoresL(), A = L.P.A, B = L.P.B, wd = L.P.wide, U = u(), W = V.W, list = S.scores[S.mode], top = L.top, bot = floor(), q = calm ? 1 : ease(bestA.t / 0.3), sh = bestA.t < 0.3 && bestA.m ? bestA.d * (1 - q) * 46 : 0, e = at(1.6); header('Top scores', WHITE);
    if (!list.length) { const c = col(), y = wd ? V.H / 2 + 20 * U : dockY(), px_ = wd ? B.x : W / 2, cy = wd ? (top + bot) / 2 - 24 * U : (top + y - PR()) / 2 - 20 * U, r = wd ? (bot - top) * 0.22 : Math.min(W * 0.2, (y - PR() - top) * 0.2); X.save(); X.globalAlpha *= e.a; body(me(), A.x + sh, cy, r * e.k, { ly: 0.8 }); T('No score yet', A.x + sh, cy + r * 1.3 + 32 * U, size('No score yet', 34 * U, A.w), WHITE); X.restore(); playDot(px_, y, PR(), c, at(2.4)); hit('first', W / 2, (top + V.H) / 2, W, V.H - top, null, { down: 1 }); return; }
    const n = list.length - 1, y1 = wd ? head() - backR() : top, rest = bot - y1, bh = wd ? 0 : clamp(rest * 0.3, 96 * U, 230 * U), row = clamp((rest - bh - 16 * U) / 9, 23, 54 * U), b = list[0], s = points(b.s), lv = S.lvl[S.mode], px = Math.min(size(s, 400, A.w), wd ? 120 * U : bh * 0.6), cy = wd ? (top + bot) / 2 - 10 * U : top + bh * 0.44, under = lv ? 'Highest level: ' + lv : b.d ? date(b.d) : ''; T(s, A.x + sh, cy + e.y, px, WHITE, e.a); if (under) T(under, A.x + sh * 0.7, cy + px * 0.5 + 16 * U + e.y, z(18), WHITE, e.a); if (!n) return;
    const box = tone(col(), 0.24), l = B.l + 22 * U, r = B.r - 22 * U, k = say3(box); card('list', B.l, y1 + bh, B.w, row * n + 16 * U, CUR(), box, 2, (x, y0) => list.slice(1).forEach((o, i) => { const y = y0 + 8 * U + row * (i + 0.5), p = Math.min(z(20), row * 0.62), ps = Math.max(13, Math.min(z(15), row * 0.5)); T(String(i + 2), l, y, ps, k, 0.75, 'left'); T(points(o.s), l + 40 * U + sh * (1 + i * 0.12), y, p, k, 1, 'left'); if (o.d) T(date(o.d), r, y, ps, k, 0.75, 'right'); }));
  }

  // ---------- the boosts: one large on its stage, all twelve below like things on a shelf ----------
  const NIGHT = '#2c2275', HEROES = 6, chosen = () => pick && ORBS[pick] ? pick : S.fresh && have(S.fresh) ? S.fresh : KEYS.filter(have).pop() || KEYS[0];
  const PER = 4, boostL = () => { const U = u(), m = M(), P = pane(), W = P.wide, n = Math.ceil(KEYS.length / PER), free = floor() - head() - backR() - 10 * U, row = W ? Math.min(free / n, 120 * U) : clamp(V.H * 0.108, 66, 106 * U), o = { m, P, A: P.A, B: P.B, row, top: head() + backR() + 8 * U }; o.grid = floor() - row * n + 6 * U - (W ? (free - row * n) / 2 : 0); o.say = W ? floor() - 14 * U : o.grid - 26 * U; o.name = o.say - 47 * U; o.bot = o.name - 36 * U; o.cy = (o.top + o.bot) / 2; o.r = Math.min(P.A.w * 0.24, 190 * U, (o.bot - o.top) * 0.3); o.cw = P.B.w / PER; o.sr = Math.min(row * 0.3, L_ * o.cw, 32 * U); return o; }, L_ = 0.36, shelf = (L, i) => ({ x: L.B.l + L.cw * (i % PER + 0.5), y: L.grid + L.row * (Math.floor(i / PER) + 0.4) });
  /** Takes one from the shelf up to the stage. The old one goes back to its place. */
  function choose(k, dir = 0) { const a = chosen(); if (k === a) { restT = DEMO + 0.01; return; } const p = shelf(boostL(), KEYS.indexOf(k)); turnC = tint(a); wasPick = a; pick = k; turnT = 0; turnD = dir; turnO = dir ? { x: dir > 0 ? V.W : 0, y: boostL().cy } : p; still(); restT = 0.2; if (have(k) && S.fresh === k) seenNew = k; Snd.fx('slide'); }
  let wasPick = null, seenNew = null;
  const nextTo = d => { const i = KEYS.indexOf(chosen()) + d; if (i >= 0 && i < KEYS.length) { choose(KEYS[i], d); buzz('ui'); } };
  function boosts(dt) {
    const L = boostL(), U = u(), W = V.W, cx = L.A.x, k = chosen(), O = ORBS[k], ok = have(k), bg = tint(k), c = say3(bg), e = at(0.6), n = KEYS.filter(have).length; if (inn) { turnT += dt; restT += dt; } header('Boosts', c, 80 * U); T(n + ' of ' + KEYS.length, W - L.m, head(), z(17), c, e.a, 'right');
    const come = turnT > 5 ? 1 : ease(turnT / 0.26), i0 = KEYS.indexOf(k), home_ = shelf(L, i0), sz = clamp((L.bot - L.top) / 400, 0.6, 1), ZZ = Demo.ZOOM * sz, stage = { x: cx, y: L.cy, w: Math.min(L.A.w, L.B.w * 1.15), h: L.bot - L.top, r: CUR() * 1.2 }, small = ok ? running(dt, 1.3) : 0; let D = null;
    if (demo && inn && ok) { D = scene('orb', k, L.top, L.bot, null, bg, demoT > 0.26 ? dt : 0, small > 0.97 ? 1 : 0, small > 0.97 ? 1 : 0, sz, stage, small); demoLen = D.end + 0.26; }
    // the thing itself. It comes from its place on the shelf, and at the start of the scene it lies down where you will take it
    if (small <= 0.97) { const v = clamp(pr.try ? pr.try.v : 0, -0.3, 1), t = calm ? 0 : V.t, r1 = L.r * (inn ? 0.8 + 0.2 * e.k : e.k); let x = lerp(turnD ? cx + turnD * W * 0.4 : home_.x, cx, come), y = lerp(turnD ? L.cy : home_.y, L.cy, come) + Math.sin(t * 1.8) * 5 * U + e.y, r = lerp(L.sr, r1, calm ? come : lerp(come, spring(turnT / 0.3), 0.7)); if (D && small > 0) { const q = D.D.at[0] && D.g.orbs[0], g = q || D.g.p; x = lerp(x, cx + (g.x - W / 2) * ZZ, small); y = lerp(y, L.cy + (g.y - L.cy) * ZZ, small); r = lerp(r, (q ? 26 : 12) * ZZ, small); }
      X.save(); X.globalAlpha *= e.a * (D && !D.g.orbs.length ? clamp(1.4 - small * 1.6, 0, 1) : 1); if (small < 0.5) ground_(x, L.cy + L.r * 1.45 + e.y, r * 0.8, bg, (1 - small * 2) * come); squash(x, y + r, v, () => boost(k, x, y, r, ok ? null : tone(bg, 0.42), tone(bg, 0.2))); X.restore(); }
    hit('try', cx, L.cy, L.A.w * 0.8, L.bot - L.top, () => { tap(); if (!ok) { nope(); return; } if (demo) { still(); restT = 0; } else restT = DEMO + 0.01; });
    const e1 = at(1), a = clamp(come * 1.5, 0, 1), left = O.need - S.orbs, s = ok ? O.say : left === 1 ? 'Take one more boost' : 'Take ' + left + ' more boosts', dx = calm ? 0 : (1 - come) * (turnD || 0.4) * 50 * U + (ok ? 0 : shake()); X.save(); X.globalAlpha *= a; T(O.name, cx + dx, L.name + e1.y, size(O.name, 60 * U, L.A.w), c, e1.a); say2(s, cx + dx * 0.6, L.say + e1.y, z(18), L.A.w, c, e1.a); X.restore();
    KEYS.forEach((q, i) => {
      const p = shelf(L, i), e = at(1 + i * 0.3), sel = q === k, mine = have(q), away = sel ? come : q === wasPick && turnT < 0.4 ? 1 - ease((turnT - 0.06) / 0.24) : 0, v = clamp(pr['o' + i] ? pr['o' + i].v : 0, -0.3, 1), y = p.y + e.y, r = L.sr, px = z(14), need = ORBS[q].need; X.save(); X.globalAlpha *= e.a;
      if (away > 0.02) { X.fillStyle = tone(bg, 0.2); disc(p.x, y, r * lerp(0.6, 0.92, away)); } // its empty place
      if (away < 0.98) squash(p.x, y + r, v, () => { const rr = r * (1 - away * 0.5), al = X.globalAlpha; X.globalAlpha = al * (1 - away); boost(q, p.x, y + (calm || !mine ? 0 : Math.sin(V.t * 1.5 + i * 1.3) * 2 * U), rr, mine ? null : tone(bg, 0.3)); if (!mine) T(String(need - S.orbs), p.x, y, z(17), say3(tone(bg, 0.3))); X.globalAlpha = al; });
      const new_ = q === S.fresh && q !== seenNew && mine, lab = new_ ? 'New' : mine || sel ? ORBS[q].name : 'to go', ly = y + r + 17 * U; if (new_) fillPill(p.x, ly, wide(lab, px) + 18 * U, 23 * U, WHITE); T(lab, p.x, ly, size(lab, px, L.cw - 6), new_ ? INK : c, mine || sel ? 1 : 0.7); X.restore();
      hit('o' + i, p.x, p.y + 6 * U, L.cw, L.row, () => { tap(); choose(q); });
    });
  }

  // ---------- the places: one large round picture, and on its rim the six treasures that open it ----------
  const FIND = id => FINDS.find(f => f.id === id), got = id => !!(S.finds && S.finds[id]), fullSet = q => FINDS.every(f => f.set !== q || got(f.id)), setOf = q => FINDS.filter(f => f.set === q), found = () => FINDS.filter(f => got(f.id)).length;
  /** The last one you found. */
  const newest = () => Object.keys(S.finds || {}).filter(id => got(id) && FIND(id)).pop() || null;
  const PLBG = { field: '#0a8a68', sea: '#0b5fae', storm: '#4b3bb4', lava: '#e8622a', space: '#2c1d66' }, plbg = k => PLACES[k].bg || PLBG[k] || '#0c9f78', placeNow = () => PLACES[S.place] && Game.placeOpen(S.place) ? S.place : 'field';
  /** The closed place you are nearest to: the one with the most treasures found. */
  const nextPlace = () => { let b = null, m = -1; for (const k of PLKEYS) { if (Game.placeOpen(k)) continue; const n = setOf(PLACES[k].set).filter(f => got(f.id)).length; if (n > m) { m = n; b = k; } } return b; };
  let atPlace = null, pickF = null, joyT = -1, pickT = 9, needT = 9; // pickF: the treasure you touched. joyT: since when a place opens in front of you
  const onPlace = () => PLACES[atPlace] ? atPlace : 'field', firstPlace = () => PLKEYS.find(k => PLACES[k].set && fullSet(PLACES[k].set) && !S.met['set' + PLACES[k].set]) || (placeNow() !== 'field' ? placeNow() : nextPlace() || 'field');
  // ---------- the places as small worlds: a ball that turns slowly under your character, with its own things in motion ----------
  /* Two pictures a world: the skin, which turns, and the light on it, which stays. All else is a few stamps. */
  const WCOL = { field: '#7bd87a', sea: '#35b9ee', storm: '#8d9dcb', lava: '#a82c33', space: '#9672ff' }, WX = 1.36;
  function skin(k, R, open) { return sprite('skin' + k + (open ? 1 : 0) + R, R * 2 * WX, R * 2 * WX, () => {
    const bg = plbg(k), dark = mix(bg, '#0d0630', 0.5), pale = mix(dark, WHITE, 0.09), F = c => open ? c : dark, G = c => open ? c : pale, up = (a, f, s = 1) => { X.save(); X.rotate(a); X.translate(0, -0.985); X.scale(s, s); f(); X.restore(); }, on_ = (a, r, f) => { X.save(); X.rotate(a); X.translate(0, -r); f(); X.restore(); }, el = (x, y, a, b) => { X.beginPath(); X.ellipse(x, y, a, b, 0, 0, TAU); X.fill(); };
    X.scale(R, R); X.lineCap = X.lineJoin = 'round';
    if (k === 'field') { const tree = (c, d) => () => { X.strokeStyle = F('#8a5a3c'); X.lineWidth = 0.055; X.beginPath(); X.moveTo(0, 0.03); X.lineTo(0, -0.13); X.stroke(); X.fillStyle = F(d); disc(0, -0.2, 0.125); X.fillStyle = F(c); disc(-0.018, -0.218, 0.1); }, hill = c => () => { X.fillStyle = F(c); el(0, 0.06, 0.26, 0.15); };
      up(0.75, hill('#5fc56d')); up(3.6, hill('#5fc56d'), 1.2); up(5.2, hill('#66cb72'), 0.9); up(0.45, tree('#3fae62', '#2b9152')); up(1.02, tree('#4dbb68', '#2b9152'), 0.74); up(2.3, tree('#3fae62', '#2b9152'), 1.12); up(3.95, tree('#4dbb68', '#2b9152'), 0.85); up(5.05, tree('#3fae62', '#2b9152'), 1.05); up(5.42, tree('#4dbb68', '#2b9152'), 0.66);
      X.fillStyle = F(WCOL.field); disc(0, 0, 1); X.save(); X.beginPath(); X.arc(0, 0, 1, 0, TAU); X.clip(); X.fillStyle = G('#68ca70'); on_(0.4, 0.62, () => el(0, 0, 0.42, 0.26)); on_(2.5, 0.7, () => el(0, 0, 0.5, 0.3)); on_(4.3, 0.55, () => el(0, 0, 0.3, 0.36)); X.fillStyle = G('#93e58a'); on_(1.5, 0.5, () => el(0, 0, 0.22, 0.13)); on_(5.4, 0.72, () => el(0, 0, 0.24, 0.13)); X.fillStyle = G('#fff7d6'); for (const [a, r] of [[0.95, 0.78], [1.15, 0.66], [3.3, 0.36], [3.7, 0.8], [5, 0.3]]) on_(a, r, () => disc(0, 0, 0.032)); X.restore(); }
    if (k === 'sea') { up(1.15, () => { X.fillStyle = F('#ffe2a0'); el(0, 0.05, 0.27, 0.13); X.strokeStyle = F('#a86a3f'); X.lineWidth = 0.045; X.beginPath(); X.moveTo(0.02, 0); X.quadraticCurveTo(0.03, -0.14, 0.09, -0.26); X.stroke(); X.strokeStyle = F('#28a86a'); X.lineWidth = 0.06; for (const [a, b] of [[-0.12, -0.27], [-0.05, -0.38], [0.22, -0.38], [0.29, -0.24]]) { X.beginPath(); X.moveTo(0.09, -0.27); X.quadraticCurveTo((0.09 + a) / 2, b - 0.07, a, b + 0.04); X.stroke(); } }); up(4.1, () => { X.fillStyle = F('#f3fbff'); X.beginPath(); X.moveTo(-0.24, 0.06); X.lineTo(-0.13, -0.17); X.lineTo(-0.03, -0.1); X.lineTo(0.08, -0.27); X.lineTo(0.25, 0.06); X.closePath(); X.fill(); X.fillStyle = F('#bfe3f7'); X.beginPath(); X.moveTo(0.08, -0.27); X.lineTo(0.25, 0.06); X.lineTo(0.05, 0.06); X.closePath(); X.fill(); });
      X.fillStyle = F('#6fd3f8'); X.beginPath(); for (let i = 0; i <= 160; i++) { const a = i / 160 * TAU, r = 1.012 + 0.024 * Math.sin(a * 17); X.lineTo(Math.cos(a) * r, Math.sin(a) * r); } X.fill(); X.fillStyle = F(WCOL.sea); X.beginPath(); for (let i = 0; i <= 160; i++) { const a = i / 160 * TAU, r = 0.955 + 0.026 * Math.sin(a * 17 + 1); X.lineTo(Math.cos(a) * r, Math.sin(a) * r); } X.fill(); X.strokeStyle = G('#73d2f7'); X.lineWidth = 0.045; for (const [a, r, n] of [[0.35, 0.74, 3], [1.6, 0.66, 2], [2.5, 0.8, 3], [3.5, 0.62, 2], [4.6, 0.76, 3], [5.6, 0.6, 2]]) on_(a, r, () => { X.beginPath(); for (let j = 0; j < n; j++) { const x = (j - n / 2) * 0.13; X.moveTo(x, 0); X.quadraticCurveTo(x + 0.065, 0.09, x + 0.13, 0); } X.stroke(); }); }
    if (k === 'storm') { const peak = (c, d) => () => { X.fillStyle = F(c); X.beginPath(); X.moveTo(-0.24, 0.07); X.quadraticCurveTo(-0.08, -0.1, 0, -0.27); X.quadraticCurveTo(0.09, -0.08, 0.24, 0.07); X.closePath(); X.fill(); X.fillStyle = F(d); X.beginPath(); X.moveTo(0, -0.27); X.quadraticCurveTo(0.09, -0.08, 0.24, 0.07); X.lineTo(0.03, 0.07); X.closePath(); X.fill(); }; up(0.7, peak('#6b7ab0', '#566499')); up(1, peak('#7887bb', '#6070a6'), 0.7); up(2.7, peak('#6b7ab0', '#566499'), 1.1); up(4.2, peak('#7887bb', '#6070a6'), 0.8); up(4.5, peak('#6b7ab0', '#566499'), 1.05); up(5.7, peak('#7887bb', '#6070a6'), 0.75);
      X.fillStyle = F(WCOL.storm); disc(0, 0, 1); X.save(); X.beginPath(); X.arc(0, 0, 1, 0, TAU); X.clip(); X.fillStyle = G('#7e8ebe'); for (const [a, r, s] of [[0.6, 0.6, 1], [2.4, 0.66, 1.2], [4.3, 0.55, 1.1], [5.6, 0.75, 0.7]]) on_(a, r, () => { disc(0, 0, 0.17 * s); disc(-0.17 * s, 0.04, 0.12 * s); disc(0.18 * s, 0.03, 0.13 * s); }); X.restore(); }
    if (k === 'lava') { const cone = () => { X.fillStyle = F('#7a1f36'); X.beginPath(); X.moveTo(-0.32, 0.09); X.quadraticCurveTo(-0.13, -0.04, -0.1, -0.27); X.lineTo(0.1, -0.27); X.quadraticCurveTo(0.13, -0.04, 0.32, 0.09); X.closePath(); X.fill(); X.fillStyle = F('#ff9a2e'); X.beginPath(); X.moveTo(-0.115, -0.27); X.quadraticCurveTo(0, -0.33, 0.115, -0.27); X.lineTo(0.115, -0.2); X.quadraticCurveTo(0.075, -0.1, 0.045, -0.2); X.quadraticCurveTo(0.01, -0.02, -0.03, -0.18); X.quadraticCurveTo(-0.08, -0.13, -0.11, -0.2); X.closePath(); X.fill(); }; up(0.8, cone); up(2.95, cone, 0.8); up(4.75, cone, 0.92);
      X.fillStyle = F(WCOL.lava); disc(0, 0, 1); X.save(); X.beginPath(); X.arc(0, 0, 1, 0, TAU); X.clip(); X.fillStyle = G('#8f2333'); on_(1.7, 0.66, () => el(0, 0, 0.36, 0.25)); on_(4, 0.7, () => el(0, 0, 0.4, 0.24)); const L_ = [[[-0.86, -0.3], [-0.5, -0.34], [-0.3, -0.1], [0.02, -0.2], [0.22, 0.08], [0.6, 0.02], [0.95, 0.24]], [[-0.3, -0.1], [-0.42, 0.24], [-0.2, 0.5], [-0.34, 0.95]], [[0.22, 0.08], [0.18, 0.42], [0.44, 0.62], [0.42, 0.9]], [[0.02, -0.2], [0.1, -0.52], [0.36, -0.66], [0.34, -0.95]]]; for (const [c, w] of [['#ff6a1f', 0.12], ['#ffc53a', 0.05]]) { X.strokeStyle = G(c); if (!open) X.globalAlpha = 0.8; X.lineWidth = w; for (const q of L_) { X.beginPath(); q.forEach(([x, y], i) => i ? X.lineTo(x, y) : X.moveTo(x, y)); X.stroke(); } } X.restore(); }
    if (k === 'space') { const gem = (c, d) => () => { X.fillStyle = F(c); X.beginPath(); X.moveTo(-0.1, 0.05); X.lineTo(-0.07, -0.16); X.lineTo(0.01, -0.26); X.lineTo(0.08, -0.15); X.lineTo(0.1, 0.05); X.closePath(); X.fill(); X.fillStyle = F(d); X.beginPath(); X.moveTo(0.01, -0.26); X.lineTo(0.08, -0.15); X.lineTo(0.1, 0.05); X.lineTo(0.02, 0.05); X.closePath(); X.fill(); }; up(0.6, gem('#ff9ad2', '#ec6db5')); up(0.82, gem('#ff9ad2', '#ec6db5'), 0.62); up(2.6, gem('#7fe8e0', '#4bc4c6'), 1.05); up(4.4, gem('#ff9ad2', '#ec6db5'), 0.9); up(5.5, gem('#7fe8e0', '#4bc4c6'), 0.7);
      X.fillStyle = F(WCOL.space); disc(0, 0, 1); for (const [a, r, s] of [[0.5, 0.6, 0.2], [1.8, 0.7, 0.13], [2.9, 0.5, 0.25], [4.2, 0.74, 0.16], [5.2, 0.42, 0.12], [5.7, 0.8, 0.1]]) on_(a, r, () => { X.fillStyle = G('#8059ea'); disc(0, 0, s); X.fillStyle = G('#744ddd'); disc(0.02, 0.025, s * 0.76); }); }
  }, 0.9); }
  /** The light on a ball: bright above on the left, darker towards the lower edge. */
  const light = R => sprite('light' + R, R * 2.1, R * 2.1, () => { X.scale(R, R); let q = X.createRadialGradient(-0.3, -0.42, 0.2, -0.1, -0.12, 1.22); q.addColorStop(0, 'rgba(30,8,70,0)'); q.addColorStop(0.62, 'rgba(30,8,70,.03)'); q.addColorStop(1, 'rgba(30,8,70,.46)'); X.fillStyle = q; disc(0, 0, 1.004); q = X.createRadialGradient(-0.38, -0.5, 0, -0.38, -0.5, 0.75); q.addColorStop(0, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); X.fillStyle = q; disc(0, 0, 1); }, 0.7);
  const cloudS = (R, c) => sprite('puff' + c + R, R * 1.1, R * 0.7, () => { X.scale(R, R); const f = (c, y) => { X.fillStyle = c; X.beginPath(); for (const [a, b, r] of [[-0.24, 0.05, 0.13], [-0.07, -0.05, 0.18], [0.15, -0.01, 0.15], [0.3, 0.07, 0.1]]) { X.moveTo(a + r, b + y); X.arc(a, b + y, r, 0, TAU); } X.roundRect(-0.36, 0.03 + y, 0.75, 0.14, 0.07); X.fill(); }; f(mix(c, '#2a2160', 0.3), 0.035); f(c, 0); });
  const whirlS = R => sprite('eddy' + R, R * 1.1, R * 1.1, () => { X.scale(R, R); X.fillStyle = '#1b87c9'; disc(0, 0, 0.44); X.fillStyle = '#1470b3'; disc(0, 0, 0.3); X.fillStyle = '#0b4c8c'; disc(0, 0, 0.14); X.strokeStyle = '#d8f5ff'; X.lineWidth = 0.055; X.lineCap = 'round'; for (let j = 0; j < 3; j++) { X.beginPath(); for (let i = 0; i <= 26; i++) { const q = i / 26, a = j / 3 * TAU + q * 3.3, r = lerp(0.42, 0.13, q); X.lineTo(Math.cos(a) * r, Math.sin(a) * r); } X.stroke(); } });
  const ringS = (R, front) => sprite('band' + front + R, R * 3.7, R * 3.7, () => { X.scale(R, R); X.beginPath(); X.rect(-3, front ? 0 : -3, 6, 3); X.clip(); for (const [r, w, c] of [[1.56, 0.2, '#ffc861'], [1.36, 0.1, '#ff9f6b']]) { X.strokeStyle = c; X.save(); X.scale(1, 0.24); X.lineWidth = w; X.beginPath(); X.arc(0, 0, r, 0, TAU); X.stroke(); X.restore(); } }, 0.9);
  /** One world. o.open, o.t (its clock), o.a, o.far (0..1: a neighbour, only the quiet parts), o.small: at home. */
  function world(k, x, y, r, o) {
    const R = Math.max(12, Math.round(o.R || r)), z = r / R, t = calm ? 3 : o.t, rot = -t * 0.13, open = o.open, near_ = o.small ? 0 : 1 - (o.far || 0), a0 = X.globalAlpha, at_ = (a, d) => [Math.sin(a) * d * r, -Math.cos(a) * d * r]; X.save(); X.translate(x, y);
    const orbit = (n, sp, W_, H_, lean, back, f) => { for (let i = 0; i < n; i++) { const a = t * sp + i / n * TAU + hash(i + 3) * 0.7, s = Math.sin(a); if (s < 0 !== back) continue; const c = Math.cos(a), px = c * W_ * r, py = s * H_ * r, cl = Math.cos(lean), sl = Math.sin(lean), dx = -s * W_ * Math.sign(sp), dy = c * H_ * Math.sign(sp); f(px * cl - py * sl, px * sl + py * cl, Math.atan2(dx * sl + dy * cl, dx * cl - dy * sl), i, 0.85 + 0.15 * s); } };
    const layer = back => { if (!open) return; if (k === 'field') { if (!o.small) orbit(3, 0.75, 1.26, 0.36, -0.32, back, (px, py, g, i, s) => { X.globalAlpha = a0 * near_; foe(i ? 'dart' : 'chase', px, py, r * [0.085, 0.07, 0.06][i] * s, g, INK); X.globalAlpha = a0; }); orbit(2, -0.22, 1.12, 0.2, 0.2, back, (px, py, g, i, s) => stamp(cloudS(R, '#ffffff'), px, py - r * (i ? 0.52 : 0.1), 0, z * s * (i ? 0.62 : 0.8))); }
      if (k === 'storm') orbit(5, 0.3, 1.06, 0.3, -0.12, back, (px, py, g, i, s) => stamp(cloudS(R, i % 2 ? '#e9ecfb' : '#c3caea'), px, py + r * (i % 2 ? -0.32 : 0.22), 0, z * s * (1 + 0.2 * hash(i)))); if (k === 'space') { stamp(ringS(R, back ? '' : 1), 0, 0, -0.3, z); orbit(1, 0.6, 1.5, 0.4, 0.5, back, (px, py, g, i, s) => { X.fillStyle = '#e8dcff'; disc(px, py, r * 0.12 * s); X.fillStyle = '#c4b0f5'; disc(px + r * 0.03, py + r * 0.025, r * 0.05 * s); }); } };
    if (k === 'space' && !open) { X.fillStyle = mix(plbg(k), '#0d0630', 0.5); X.strokeStyle = X.fillStyle; X.save(); X.rotate(-0.3); X.scale(1, 0.24); X.lineWidth = r * 0.22; X.beginPath(); X.arc(0, 0, r * 1.5, 0, TAU); X.stroke(); X.restore(); }
    if (k === 'lava' && open) for (const [i, a] of [0.8, 2.95, 4.75].entries()) for (let j = 0; j < 4; j++) { const q = (t * 0.62 + j / 4 + i * 0.37) % 1, g = a + rot, s = [1, 0.8, 0.92][i], h = 0.26 * s + (0.5 * q - 0.42 * q * q) * 1.1, sd = (hash(j * 3 + i + Math.floor(t * 0.62 + j / 4 + i * 0.37)) - 0.5) * 0.7 * q, [ex, ey] = at_(g + sd * 0.55, 1 + h); X.fillStyle = q < 0.4 ? '#ffd24a' : '#ff8a2a'; disc(ex, ey, r * 0.045 * (1 - q * 0.75) * s); }
    if (k === 'sea' && open && !o.small) for (let i = 0; i < 2; i++) { const q = (t * 0.3 + i * 0.5) % 1, a = (i ? 2.1 : -1.2) + rot * 0.2; if (q > 0.45) continue; const p = q / 0.45, [ex, ey] = at_(a + (p - 0.5) * 0.55, 0.96 + 0.3 * Math.sin(p * Math.PI)); X.globalAlpha = a0 * near_; foe('dart', ex, ey, r * 0.085, a + (0.9 - 1.8 * (1 - p)) * 1 , INK); X.globalAlpha = a0; } // shadows leap out of the water
    layer(true); stamp(skin(k, R, open), 0, 0, rot, z); if (k === 'sea' && open) stamp(whirlS(R), Math.sin(t * 0.3) * r * 0.05, r * 0.12, -t * 1.6, z * 1.05, z * 1.05); if (open) stamp(light(R), 0, 0, 0, z); layer(false);
    if (k === 'storm' && open && near_ > 0.3) { const c = t * 0.55, n = Math.floor(c), q = c - n; if (q < 0.2) { const a = (hash(n) - 0.5) * 1.1, bx = a * r * 0.9, y0 = -r * 0.3, y1 = r * (0.42 + 0.2 * hash(n + 4)), f = q < 0.05 ? 1 : 1 - (q - 0.05) / 0.15; X.globalAlpha = a0 * f; X.fillStyle = '#fff4b8'; X.beginPath(); for (const [e, h] of [[0.02, 0], [0.13, 0], [0.06, 0.4], [0.15, 0.4], [-0.06, 1], [0.01, 0.52], [-0.08, 0.52]]) X.lineTo(bx + e * r, lerp(y0, y1, h)); X.closePath(); X.fill(); X.strokeStyle = WHITE; X.lineWidth = r * 0.03 * f; X.beginPath(); X.ellipse(bx - 0.06 * r, y1, r * 0.24 * (1.2 - f), r * 0.07 * (1.2 - f), 0, 0, TAU); X.stroke(); X.globalAlpha = a0; } }
    if (k === 'space' && open && !o.small) { X.fillStyle = WHITE; for (let i = 0; i < 7; i++) { const [ex, ey] = at_(i * 0.9 + 0.5, 1.42 + 0.3 * hash(i)); X.globalAlpha = a0 * near_ * (0.35 + 0.65 * Math.abs(Math.sin(t * 0.9 + i * 2))); star(ex, ey, r * (0.03 + 0.035 * hash(i + 6))); } X.globalAlpha = a0; }
    if (!open && !o.small) { const f = [[-0.5, -0.42, 0.085], [0.42, -0.58, 0.065], [0.62, 0.42, 0.07], [-0.56, 0.5, 0.06]]; for (const [i, [ex, ey, s]] of f.entries()) { const c = (t * 0.32 + hash(i + 2) * 3) % 3; if (c > 1.9) continue; const lid = Math.min(1, Math.min(c, 1.9 - c) * 9) * (Math.abs(c - 1.1) < 0.045 ? 0.1 : 1), lx = clamp((last.x - x) / r, -1, 1) * s * 0.25 * r; X.fillStyle = WHITE; for (const d of [-1, 1]) { X.beginPath(); X.ellipse((ex + d * s * 0.62) * r + lx, ey * r, s * 0.4 * r, s * 0.62 * r * lid, d * 0.16, 0, TAU); X.fill(); } } } // someone looks at you out of the dark
    X.restore();
  }
  const bookL = () => { const U = u(), m = M(), P = pane(), W = P.wide, o = { m, P, A: P.A, B: P.B, top: head() + (W ? 0 : backR() + 6 * U), bh: Math.max(48, 64 * U) }; o.btn = floor() - o.bh / 2; o.say = o.btn - o.bh / 2 - 44 * U; o.name = o.say - 50 * U; o.bot = W ? floor() : o.name - 40 * U; const h = o.bot - o.top; o.r = Math.min(P.A.w * 0.388, h / 3.3, 260 * U); const free = h - o.r * 3.3; if (!W) for (const q of ['say', 'name']) o[q] -= free * 0.2; o.cy = o.top + free * (W ? 0.5 : 0.42) + o.r * 1.83; if (W) { const d = (floor() - head() - (o.btn + o.bh / 2 - o.name + 30 * U)) * 0.4; for (const q of ['btn', 'say', 'name']) o[q] -= Math.max(0, d); } return o; };
  const dv = { t: -1, f: null }, DIVE = 0.58; // the jump into a world, then the run
  /** One place: its world, and round the lower half the six treasures that open it. d: how far from the middle, in pages. */
  function port(L, k, d, a, main, joy) {
    const U = u(), q = Math.min(1, Math.abs(d)), r = L.r * lerp(1, 0.54, q), P = PLACES[k], bg = plbg(k), shut = !Game.placeOpen(k) || main && joy >= 0 && joy < 0.62, list = P.set ? setOf(P.set) : []; let x = L.A.x + d * stepW() * (L.P.wide ? 1.3 : 1.22), y = L.cy + q * L.r * 0.22, R = r; const v = main && pr.bigF ? clamp(pr.bigF.v, -0.3, 1) : 0;
    if (main && inn && carry) { const j = carried(x, y, R); x = j.x; y = j.y; R = j.r; a = 1; } const pop = main && joy > 0.62 ? 1 + 0.09 * Math.exp(-(joy - 0.62) * 5) * Math.cos((joy - 0.62) * 17) : 1, tr = main && joy >= 0 && joy < 0.62 ? Math.sin(joy * 70) * 4 * U * joy : 0; R *= pop * (1 - v * 0.04); x += tr; const dq = main && dv.t >= 0 ? clamp(dv.t / DIVE, 0, 1) : 0, calmly = clamp(1.4 - q * 1.7, 0, 1) * (main && carry && inn ? clamp(tt / GLIDE, 0, 1) : 1) * clamp(1 - dq * 5, 0, 1); X.save(); X.globalAlpha *= a;
    if (dq) { const z = 1 + 11 * Math.pow(clamp((dq - 0.2) / 0.8, 0, 1), 2.6); X.translate(x, y); X.scale(z, z); X.translate(-x, -y); }
    if (main) { // what you raced to there: a flag in the ground. And how much more a coin is worth
      const al = X.globalAlpha, b = S.placeBest && S.placeBest[k]; X.globalAlpha = al * calmly; if (b > 0 && !shut) { const s = points(b), gx = x - R * 0.5, gy = y - R * 0.84, tx = gx - R * 0.1, ty = gy - R * 0.62, room = tx - (L.A.l - L.m * 0.5); let h = Math.min(R * 0.29, 40 * U); h *= Math.min(1, room / (wide(s, h * 0.52) + h * 1.1)); X.strokeStyle = tone(bg, 0.45); X.lineWidth = 4.5 * U; X.lineCap = 'round'; X.beginPath(); X.moveTo(gx, gy + 4); X.lineTo(tx, ty); X.stroke(); flag(s, tx, ty + h * 0.55, h, 0, 1, 0, 1); } X.globalAlpha = al; }
    world(k, x, y, R, { open: !shut, t: V.t + PLKEYS.indexOf(k) * 9, R: L.r, far: q });
    if (shut) { const n = list.filter(f => got(f.id)).length, al = clamp(1.5 - q * 2, 0, 1) * calmly; T(n + ' of 6', x, y - R * 0.04, R * 0.31, WHITE, al); T('treasures', x, y + R * 0.25, R * 0.15, WHITE, al * 0.85); }
    if (main) { X.save(); X.globalAlpha *= calmly; if (P.pay > 1) { const px = z(19), s = 'x' + P.pay, w = wide(s, px) + px * 2.5, bx = Math.min(x + R * 0.86, L.A.r - w / 2 + 6 * U), by = y - R * 1.12 + (calm ? 0 : Math.sin(V.t * 1.3) * 3 * U); fillPill(bx, by, w, px * 1.95, WHITE); Uni.chip(bx - w / 2 + px * 1.05, by, px * 0.6, 0.25); T(s, bx - w / 2 + px * 1.95, by, px, INK, 1, 'left'); } X.restore(); }
    if (main) { // you, on top of it. On the way to the next world you jump over
      const p = me(), form = formFor(p), hr = L.r * [0.31, 0.295, 0.275, 0.255][form] * (R / L.r), o = Math.abs(pg.off), hop_ = calm ? 0 : o > 0.003 ? 4 * Math.min(o, 1 - Math.min(1, o)) * 0.8 : 0, step = calm || shut || dq ? 0 : Math.abs(Math.sin(V.t * 3.4)) * 0.09, jy = dq ? 1.9 * Math.sin(Math.min(1, dq / 0.42) * Math.PI * 0.72) * R * 0.5 - Math.max(0, dq - 0.24) * R * 4.4 : 0, s = 1 - clamp((dq - 0.3) / 0.3, 0, 1), cx = L.A.x + (x - L.A.x - d * stepW() * (L.P.wide ? 1.3 : 1.22)), y1 = y - q * L.r * 0.22; if (s > 0.02) mini(p, cx, y1 - (L.r * pop * (R / L.r)) - hr * 0.97 - (hop_ + step) * hr * 1.6 - jy, hr * s, { size: hr / (R / L.r), v: 0, eye: pg.off > 0.05 ? -1 : pg.off < -0.05 ? 1 : undefined }); }
    if (q < 0.8 && !(dq > 0.2)) list.forEach((f, j) => { // empty until you find it, then it shines there
      const an = Math.PI / 2 + (2.5 - j) * 0.43, sel = main && pickF === f.id, has = got(f.id), miss = main && !has && needT < 0.5 && !calm ? Math.sin(needT / 0.5 * Math.PI) * 0.16 : 0, hop = main && joy >= 0 ? 0.28 * Math.max(0, Math.sin(clamp((joy - j * 0.06) / 0.24, 0, 1) * Math.PI)) : 0, vv = main && pr['t' + j] ? pr['t' + j].v : 0, br = R * 0.145 * (1 + (sel ? 0.16 : 0) + miss + hop - vv * 0.1), far_ = R * 1.29, bob = calm ? 0 : Math.sin(V.t * 1.4 + j * 1.2) * 2 * U, bx = x + Math.cos(an) * far_, by = y + Math.sin(an) * far_ + bob; X.save(); X.globalAlpha *= calmly;
      X.fillStyle = has ? WHITE : sel ? tone(bg, 0.12) : tone(bg, 0.34); disc(bx, by, br); if (sel) { X.strokeStyle = WHITE; ring(bx, by, br + 2 * U, 3 * U); } thing(f.id, bx, by, br * 0.68, has ? { still: !sel } : { shade: once('bs' + bg, () => mix(tone(bg, 0.34), WHITE, 0.26)) }); X.restore();
      if (main && !pg.on && dv.t < 0) hit('t' + j, bx, by, R * 0.44, R * 0.46, () => { tap(); if (has) { Snd.fx('treasure'); buzz('tick'); } pickF = pickF === f.id ? null : f.id; pickT = 0; }); });
    if (main && joy > 0.62 && joy < 1.5 && !calm) { const b = (joy - 0.62) / 0.88; X.strokeStyle = WHITE; ring(x, y, R * (1 + ease(b) * 0.5), 14 * U * (1 - b)); X.fillStyle = near(bg, GOLD) ? WHITE : GOLD; for (let i = 0; i < 16; i++) { const an = i / 16 * TAU, dd = R * (1.05 + ease(b) * (0.25 + 0.3 * hash(i))); disc(x + Math.cos(an) * dd, y + Math.sin(an) * dd, (4 + 4 * hash(i + 3)) * U * (1 - b)); } }
    X.restore();
  }
  /** What a full set gave: a thousand coins and a heart. */
  function setPrize(x, y, px, c, a = 1, soft) { const s = '500', w = px * 1.45 + wide(s, px) + px * 1.5; X.save(); X.globalAlpha *= a * (soft ? 0.5 : 1); const l = x - w / 2; Uni.chip(l + px * 0.55, y, px * 0.54, 0.25); T(s, l + px * 1.35, y, px, c, 1, 'left'); heart(l + w - px * 0.5, y, px * 0.6); X.restore(); return w; }
  function book(dt) {
    const L = bookL(), U = u(), k = onPlace(), i = PLKEYS.indexOf(k), P = PLACES[k], bg = plbg(k), c = say3(bg), e = at(0.6), go1 = away_(), dx = pg.off * stepW() * 0.8, list = P.set ? setOf(P.set) : [], n = list.filter(f => got(f.id)).length, seen_ = 'set' + P.set; if (inn) { pickT += dt; needT += dt; if (pickT > 6) pickF = null; if (joyT >= 0) { const j0 = joyT; joyT += dt; if (j0 < 0.62 && joyT >= 0.62) { Snd.fx('set'); buzz('set'); } if (joyT > 3.4) joyT = -1; } else if (tt > 0.6 && P.set && fullSet(P.set) && !S.met[seen_] && !pg.on && Math.abs(pg.off) < 0.02) { joyT = calm ? 0.62 : 0; S.met[seen_] = 1; keep(); Snd.fx('gift'); } }
    const wait = P.set && fullSet(P.set) && !S.met[seen_], open = Game.placeOpen(k) && !wait && !(joyT >= 0 && joyT < 0.62), joy = joyT >= 0 ? joyT : wait ? 0 : -1; if (inn && dv.t >= 0) { dv.t += dt; if (dv.t >= DIVE && dv.f) { const f = dv.f; dv.f = null; queueMicrotask(() => { dv.t = -1; if (cur === 'finds') f(); }); } } const wq = dv.t >= 0 ? clamp(1 - dv.t / DIVE * 5, 0, 1) : 1, enter = () => { if (dv.t >= 0) return; S.place = k; keep(); buzz('soft'); const f = () => { dot.r = 0; Game.start(L.A.x, L.cy, { skip: 1 }); if (cur !== 'play') go('play'); }; if (calm) { f(); return; } dv.t = 0; dv.f = f; pickF = null; Snd.fx('dash'); }; X.save(); X.globalAlpha *= wq; header('Places', c, 110 * U); X.restore();
    for (const d of [-1, 1]) { const q = PLKEYS[i + d]; if (q && Math.abs(d + pg.off) < 1.6) port(L, q, d + pg.off, e.a * (inn && carry ? 0 : L.P.wide ? clamp(Math.abs(pg.off) * 5, 0, 1) : 1), false, -1); } hit('bigF', L.A.x, L.cy - L.r * 0.2, L.r * 1.7, L.r * 1.9, () => { tap(); if (!open) { needT = 0; nope(); } else enter(); }); const last_ = () => port(L, k, pg.off, e.a, true, joy); if (dv.t < 0) last_();
    // its name and what is special there, or where to look for the treasure you touched
    X.save(); X.globalAlpha *= wq; const e1 = at(1), F = pickF && FIND(pickF), big = F ? got(pickF) ? F.name : 'Hidden' : P.name, line = F ? F.hint : joyT > 0.62 ? 'It is open now' : P.say, k1 = calm ? 1 : ease(clamp((F ? pickT : pickT > 6 ? pickT - 6 : 1) / 0.2, 0, 1)), px = size(big, 58 * U, nameW(L.B)); X.save(); X.globalAlpha *= go1 * k1; T(big, L.B.x + dx, L.name + e1.y + (1 - k1) * 10 * U, px, c, e1.a); say2(line, L.B.x + dx * 0.8, L.say + e1.y + (1 - k1) * 10 * U, z(18), L.B.w, c, e1.a); X.restore();
    const left = 6 - n, o = open ? { word: 'Play here', fill: WHITE, ink: INK, px: z(24) } : { word: !left ? '6 of 6' : left + (left === 1 ? ' treasure to go' : ' treasures to go'), fill: tone(bg, 0.26), part: n / 6, part_: tone(bg, 0.5), ink: say3(tone(bg, 0.32)), px: z(19) }; X.save(); X.translate(open ? 0 : shake(), 0); pill('here', L.B.x, L.btn, L.B.w, L.bh, { ground: bg, ...o }, () => { if (!open) { needT = 0; const f = list.find(q => !got(q.id)); if (f) { pickF = f.id; pickT = 0; } nope(); return; } enter(); }, 1.8); X.restore();
    arrows(L.B, L.name, WHITE, e.a); X.restore(); slideHand(L.A.x, L.cy + L.r * 0.5); if (dv.t >= 0) { last_(); const q = clamp((dv.t / DIVE - 0.72) / 0.24, 0, 1); if (q) { X.save(); X.globalAlpha = q; X.fillStyle = bg; X.fillRect(-60, -60, V.W + 120, V.H + 120); X.restore(); } hits = []; } // it swallows the page
  }

  // ---------- the end of a run: a poster of how it ended ----------
  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'), th = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
  const CAP = 0.72, BODY = Pal.BALL || 0.86; // CAP: height of a figure, BODY: the white circle inside what Pal.draw calls r
  /** The poster keeps the colour of the field. Where white would be lost, the colour of the road floods it. */
  function ground(key, c) { const b = look(key).bg; return { bg: b && contrast(WHITE, b) >= 2.45 ? b : c, bad: INK }; }
  /** Figures set by the eye: equal air between the shapes, round and slanted sides closer. Everything in units of the size. */
  const SIDE_L = { 0: 0.013, 3: 0.004, 4: 0.02, 6: 0.013, 8: 0.01, 9: 0.013 }, SIDE_R = { 0: 0.013, 3: 0.01, 5: 0.01, 6: 0.013, 7: 0.006, 8: 0.01, 9: 0.013 };
  const SPACE = 0.2; // between thousands
  const figures = s => once('fig' + s, () => { X.font = face(200); X.textAlign = 'left'; X.textBaseline = 'alphabetic'; let e = 0; const air = s.length > 5 ? 0.05 : 0.034; let last = '', gap = 0; const list = []; for (const ch of s) { if (ch === ' ') { gap = SPACE; continue; } const m = X.measureText(ch), l = -m.actualBoundingBoxLeft / 200, r = m.actualBoundingBoxRight / 200, x = e + gap + (last ? air - (SIDE_R[last] || 0) : 0) - l - (SIDE_L[ch] || 0); e = x + r; gap = 0; last = ch; list.push({ ch, x, c: x + (l + r) / 2, m: (l + r) / 2, i: r - l }); } return { list, w: e - (SIDE_R[s[s.length - 1]] || 0) }; });
  /** The same number while it runs: every figure has a place of its own, as wide as the widest, so nothing moves sideways. c: the middle of each place, w: the whole width. */
  const slots = s => once('slot' + s, () => { const p = Math.max(...figures('0123456789').list.map(d => d.i)) + 0.034, c = []; let x = -0.034; for (const ch of s) { if (ch === ' ') { x += SPACE; continue; } c.push(x + 0.017 + p / 2); x += p; } return { c, w: x }; });
  // ---------- under the poster: the coins of this run, the nearest thing they bring, and play ----------
  const nameOf = G => G.t === 'orb' || G.t === 'news' ? ORBS[G.k].name : who(G.k).name, stepOf = G => UPS[G.i].name + ' ' + Math.min(5, upOf(G.k)[G.i] + 1); // 'Power 3'
  const free_ = x => !S.gifts && !un && !sent.length && (x || !over.extra.length);
  const e_ = come => come(0).a;
  /** The one thing to show: what you can have now, a new boost, what your coins bring next, or the next boost. */
  function wish(R) {
    const orb = R.rows.find(G => G.t === 'orb'), b = R.rows.find(G => G.t === 'pal' || G.t === 'up');
    if (b && b.ready) return { ...b, act: b.t === 'up' ? nameOf(b) + ', ' + stepOf(b) : 'Get ' + nameOf(b) }; if (R.news) return { t: 'news', k: R.news, act: 'See ' + ORBS[R.news].name, of: 1, v: 1, from: 1, ready: true }; return b || orb || null;
  }
  /* Above play there are two places, A and B. A: go on, if you have a heart. The next free one: the gifts of this run, and when they are open the thing your coins can buy. */
  const canGo = () => !!Game.canGoOn && Game.canGoOn(), HEART = '#ff3f6c', heart = (x, y, r) => thing('heart', x, y, r);
  const rowOf = () => { const b = Game.shop().filter(q => q.of <= S.coins), g = b.filter(q => q.t === 'pal').pop() || b[0]; return g ? { ...g, v: g.of, from: g.of, ready: true } : null; };
  let un = null; // the gift that is being opened: c what is in it, t since when, x and y where it stood, k how fast
  const OUT = 0.52, HOLD = 1.45, AWAY = 0.32; // it jumps up and wobbles until OUT, shows what it holds until HOLD, and that flies to its place
  const giftAt = (L, i, n) => ({ x: V.W / 2 + (i - (n - 1) / 2) * 60 * L.U, y: over.go ? L.B : L.A });
  function openNext() {
    const L = overL(), n = Math.min(4, S.gifts), p = giftAt(L, 0, n), c = over.extra && over.extra.length ? over.extra.shift() : S.gifts > 0 ? Game.openGift() : null; if (!c) { un = null; return; }
    const left = S.gifts + over.extra.length + 1; if (!over.pace || left > over.many) { over.many = left; over.pace = Math.min(1, 5.4 / (left * HOLD)); } if (c.k === 'find' && fullSet(FIND(c.id).set)) over.extra.push({ k: 'set', set: FIND(c.id).set }); un = { c, t: c.k === 'set' ? OUT - 0.01 : 0, x: p.x, y: p.y }; over.shift = 1; if (c.k !== 'set') { Snd.fx('gift'); buzz('gift'); }
  }
  /** A tap while a gift opens: first it opens at once, then the next one comes. */
  const hurry = () => { if (!un) return; if (un.t < OUT) un.t = OUT - 0.001; else if (un.t < HOLD && un.t > OUT + 0.12) un.t = HOLD; };
  const words = c => c.k === 'coins' ? '+' + c.n : c.k === 'heart' ? 'One more chance' : c.k === 'shield' ? 'Shield for the next run' : c.k === 'set' ? 'Full set' : FIND(c.id).name;
  /** The large pictures of an opening are painted one a frame, before they are needed. */
  const bigR = () => Math.min(V.W * 0.2, V.H * 0.12), ready_ = (...ids) => { over.made = over.made || {}; const id = ids.find(k => !over.made[k]); if (id) { over.made[id] = 1; Thing.warm(id, bigR()); } };
  /** The gifts stand in a row and wait. The first one cannot stand still. */
  function giftRow(L, t, come) {
    const n = S.gifts; if (!n || !inn) return; const show = Math.min(4, n), U = L.U, r = 24 * U, g0 = GOAL(over.R) + 0.1; over.shift = calm ? 0 : Math.max(0, (over.shift || 0) - frameT * 5); if (t > g0 - 0.2) ready_('gift', 'giftBody', 'giftLid', 'giftIn', 'heart');
    for (let i = show - 1; i >= 0; i--) { const p = giftAt(L, i, show), q = clamp((t - g0 - i * 0.11) / 0.42, 0, 1); if (q <= 0) continue; if (q >= 0.98 && !(over.hop > i)) { over.hop = i + 1; Snd.fx('giftHop', i + 1); buzz('giftHop'); }
      const hop = Math.abs(Math.sin(q * Math.PI * 1.5)) * (1 - q) * 90 * U, w = (V.t * 0.75 + i * 0.2) % 1, wait = i || calm || un || q < 1 ? 0 : w < 0.34 ? Math.sin(w / 0.34 * Math.PI) : 0, land = i || calm || q < 1 || w < 0.34 || w > 0.6 ? 0 : Math.exp(-(w - 0.34) * 22) * 0.7, x = lerp(V.W + 60 * U, p.x, calm ? 1 : q) + over.shift * 60 * U * (i ? 1 : 0.5), v = clamp(pr.gift ? pr.gift.v : 0, -0.3, 1) * (i ? 0.3 : 1);
      ground_(x, p.y + r, r * (1 - wait * 0.2), over.bg, 1); squash(x, p.y + r, v + land + (q >= 1 ? 0 : 0.2 * Math.cos(q * 20)), () => thing('gift', x, p.y - hop - wait * 13 * U, r, { still: 1 })); }
    if (n > show) T('+' + (n - show), giftAt(L, show - 1, show).x + 50 * U, L.A && (over.go ? L.B : L.A), z(17), say3(over.bg)); const y = over.go ? L.B : L.A; if (t > g0 + 0.2) hit('gift', V.W / 2, y, Math.max(130 * U, show * 60 * U + 40 * U), 60 * U, openNext);
  }
  /** One gift, large: it jumps up, trembles, opens, and what it holds springs out and flies to where it belongs. */
  function opening(L) {
    const v = over.veil = clamp((over.veil || 0) + frameT * (un ? 6 : -4.5), 0, 1); if (v > 0) { X.save(); X.globalAlpha *= 0.97 * ease(v); X.fillStyle = tone(over.bg, 0.12); X.fillRect(0, 0, V.W, V.H); X.restore(); }
    for (const q of sent) { q.t += frameT; const k = clamp(q.t / AWAY, 0, 1), e = k * k * (3 - 2 * k), y = lerp(q.y, q.y1, e) - Math.sin(k * Math.PI) * 60 * L.U; X.save(); X.globalAlpha *= clamp((1 - k) * 6, 0, 1); inside(q.c, lerp(q.x, q.x1, e), y, lerp(q.r, q.r1, e), 1); X.restore(); if (k >= 1) { q.done = 1; arrived(q); } } if (sent.some(q => q.done)) sent = sent.filter(q => !q.done);
    if (!un) return; const U = L.U, W = V.W, cx = W / 2, cy = V.H * 0.42, R = bigR(), t0 = un.t, c = un.c; if (c.k === 'find' && t0 > 0.05) ready_(c.id); un.t += frameT / (over.pace || 1); const t = un.t, ink = say3(tone(over.bg, 0.12)); if (inn) { hits = []; hit('skip', W / 2, V.H / 2, W, V.H, hurry, { quick: 1 }); }
    const k = calm ? 1 : clamp(t / 0.24, 0, 1), up = k * k * (3 - 2 * k), w = clamp((t - 0.24) / (OUT - 0.24), 0, 1), o = clamp((t - OUT) / 0.3, 0, 1);
    if (t0 < OUT && t >= OUT) { if (c.k === 'set') { Snd.fx('set'); buzz('set'); } else { Snd.fx('giftOpen'); buzz('giftOpen'); if (c.k === 'find') { Snd.fx('treasure'); buzz('treasure'); } if (c.k === 'heart') { Snd.fx('heart'); buzz('heart'); } } }
    if (c.k !== 'set' && o <= 0) { const x = lerp(un.x, cx, up), y = lerp(un.y, cy, up) - Math.sin(up * Math.PI) * 50 * U, r = lerp(24 * U, R, up), g = w * w * 0.75 + (w > 0 && w < 1 ? Math.sin(t * 62) * 0.12 * w : 0); if (o <= 0) { ground_(cx, cy + R * 1.05, R * up, tone(over.bg, 0.12), up); X.save(); X.translate(x, y); X.rotate(w > 0 && w < 1 ? Math.sin(t * 44) * 0.07 * w : 0); X.translate(-x, -y); squash(x, y + r, g, () => thing('gift', x, y, r, { still: 1 })); X.restore(); } }
    if (o <= 0) return; { const q = clamp((t - OUT) / 0.55, 0, 1); if (c.k !== 'set' && q < 1) { X.save(); X.globalAlpha *= 1 - q * q; thing('gift', cx, cy + q * q * 70 * U, R, { open: 0.29 + 0.71 * q }); X.restore(); } } // the lid flies off, the box sinks away
    const s = spring(o), b = clamp((t - OUT) / 0.55, 0, 1), gold = near(over.bg, GOLD) ? WHITE : GOLD; if (b < 1 && !calm) { X.fillStyle = gold; for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + 0.2, d = R * (0.7 + ease(b) * (0.8 + 0.6 * hash(i + 3))); disc(cx + Math.cos(a) * d, cy + Math.sin(a) * d + b * b * 26 * U, (3 + 4 * hash(i)) * U * (1 - b)); } }
    if (t < HOLD) { const bob = calm ? 0 : Math.sin((t - OUT) * 5) * 3 * U; inside(c, cx, cy + (1 - s) * 40 * U + bob, R * (0.3 + 0.75 * s), t - OUT); }
    { const a = clamp((t - OUT - 0.05) / 0.12, 0, 1) * clamp((HOLD + 0.1 - t) / 0.1, 0, 1), txt = words(c), y = cy + R * 1.2 + 46 * U; if (a > 0) { X.save(); X.translate(cx, y); const z1 = 0.7 + 0.3 * spring((t - OUT) / 0.26); X.scale(z1, z1); const two = lines(txt, 44 * U, W - L.m * 2), px = Math.min(...two.map(q => size(q, c.k === 'coins' ? 64 * U : 44 * U, W - L.m * 2))); two.forEach((q, i) => T(q, 0, i * px * 1.12, px, ink, a)); if (c.k === 'set') setPrize(0, 52 * U, 26 * U, ink, a); X.restore(); } }
    if (t >= HOLD) { const to = goesTo(L, c); sent.push({ c, t: 0, x: cx, y: cy, r: R * 1.05, x1: to.x, y1: to.y, r1: to.r }); un = null; if (S.gifts > 0 || over.extra.length) openNext(); }
  }
  let sent = [], frameT = 0;
  /** What was in it, as one large thing. */
  function inside(c, x, y, r, t) { if (r < 1) return; if (c.k === 'coins') { const n = 5; for (let i = 0; i < n; i++) { const a = i / n * TAU - Math.PI / 2, d = r * 0.62; Uni.chip(x + Math.cos(a) * d, y + Math.sin(a) * d, r * 0.36, t * 3 + i); } Uni.chip(x, y, r * 0.52, 0.25); } else if (c.k === 'heart') { const b = calm ? 0 : Math.max(0, Math.sin(t * 8)) * 0.08; heart(x, y, r * (1 + b)); } else if (c.k === 'shield') Uni.sign('shield', x, y, r); else if (c.k === 'set') { const l = FINDS.filter(f => f.set === c.set); l.forEach((f, i) => { const a = i / l.length * TAU - Math.PI / 2 + (calm ? 0 : t * 0.5); thing(f.id, x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85, r * 0.36); }); } else thing(c.id, x, y, r); }
  /** Where it belongs: coins to the coins, a heart to the button that needs it, a shield to play, a treasure home. */
  const goesTo = (L, c) => c.k === 'coins' || c.k === 'set' ? { x: V.W / 2 + sideX(), y: L.dock - 6 * L.U, r: 14 * L.U } : c.k === 'heart' && canGo() ? { x: V.W / 2 - Math.min(V.W - L.m * 2, 268 * L.U) / 2 + 46 * L.U, y: L.A - 5 * L.U, r: 30 * L.U } : c.k === 'find' ? { x: L.m + 20 * L.U, y: head(), r: 11 * L.U } : { x: V.W / 2, y: L.dock, r: 14 * L.U };
  function arrived(q) { const c = q.c; if (c.k === 'coins' || c.k === 'set') { const n = c.k === 'set' ? 500 : c.n; over.more = (over.more || 0) + n; over.moreT = 0; Snd.fx('coin', 5); buzz('coin'); } else { Snd.fx('land'); buzz('tick'); } if (!S.gifts && !un && !over.extra.length) { const b = rowOf(); if (b && !(over.w && over.w.ready && over.w.t === b.t && over.w.k === b.k)) { over.w = { ...b, act: b.t === 'up' ? nameOf(b) + ', ' + stepOf(b) : 'Get ' + nameOf(b) }; over.un = 0; } } }
  const FLY = 0.42, flies = R => calm ? 0 : Math.min(14, R.coins || 0), flyAt = i => GOAL(over.R) + 0.3 + i * 0.045;
  /** How much of the coins has landed, 0..1. */
  const landed = t => { const n = flies(over.R); if (!n) return 1; let k = 0; for (let i = 0; i < n; i++) if (t >= flyAt(i) + FLY) k++; if (inn && k > (over.landed || 0)) { over.landed = k; Snd.fx('coin', k); } return k / n; };
  function flight(t, x0, y0, x, y) { if (!inn) return; const n = flies(over.R); for (let i = 0; i < n; i++) { const q = (t - flyAt(i)) / FLY; if (q <= 0 || q >= 1) continue; const k = q * q * (3 - 2 * q), a = hash(i + 3) - 0.5; Uni.chip(lerp(x0, x, k), lerp(y0, y, k) - Math.sin(k * Math.PI) * (over.go || S.gifts ? 60 + a * 6 : 92 + a * 50) * u(), (10 - k * 2) * u(), q * 9 + i); } }
  /** A thing you want, as a round picture. */
  function portrait(G, x, y, r) {
    if (r < 2) return; const pal = G.t === 'pal' || G.t === 'up'; X.fillStyle = !pal ? tint(G.k) : near(pbg(G.k), over.bg) ? tone(over.bg, 0.4) : pbg(G.k); disc(x, y, r); X.save(); X.beginPath(); X.arc(x, y, r, 0, TAU); X.clip();
    if (pal) mini(G.k, x, y + r * 0.08, r * 0.54); else boost(G.k, x, y, r * 0.6, have(G.k) ? null : tone(NIGHT, 0.6)); X.restore();
  }
  /** Where the home card, the end screen and the shelf send you. */
  const seeIt = G => { tap(); Game.quit(); if (G.t === 'news' || G.t === 'orb') { pick = G.k; turnT = 9; still(); go('orbs'); } else meet(G.k, G.t === 'up' ? G.i : -1); };
  /* The end in four beats: the blow (Game.hold), the picture falls in (LAND), the score runs up (RUN to RAN), and then the nearest goal slides in. */
  const LAND = 0.3, RUN = 0.52, ran = R => RUN + clamp(0.2 + String(R.score).length * 0.07, 0.28, 0.56), GOAL = R => ran(R) + 0.04;
  /** One more chance: your own heart with you in it, and how many you have. */
  function goPill(L, c, act, q, a) {
    const U = L.U, w = Math.min(V.W - L.m * 2, 268 * U), h = 62 * U, x = V.W / 2, y = L.A, beat = calm ? 0 : Math.max(0, Math.sin(V.t * 3.4)) ** 8 * 0.1, r = 33 * U, hx = x - w / 2 + 46 * U, hy = y - 5 * U, px = size('Go on', 27 * U, w - 130 * U), k = me(); L.heart = { x: hx, y: hy, r };
    X.save(); X.globalAlpha *= a; X.translate(x, y); X.scale(q, q); X.translate(-x, -y); held('goon', x, y, () => { fillPill(x, y + 4 * U, w, h, over.K.maw ? tone(INK, 0.24) : tone(c, 0.24)); fillPill(x, y, w, h, WHITE); T('Go on', x + 30 * U, y, px, INK); if (Game.rew) return; heart(hx, hy, r * (1 + beat)); mini(k, hx, hy + 1 * U, r * 0.5 * (1 + beat)); if (S.hearts > 1) { const n = String(Math.min(99, S.hearts)), p = z(14); fillPill(hx + 25 * U, hy + 23 * U, wide(n, p) + 14 * U, 23 * U, INK); T(n, hx + 25 * U, hy + 23 * U, p, WHITE); } }); X.restore(); if (act) hit('goon', x, y, w, h, act);
  }
  function bottom(L, t, come) {
    const G = over.w, R = over.R, W = V.W, U = u(), c = over.bg, k = say3(c), y = L.dock, x = sideX(), lx = W / 2 - x, rx = W / 2 + x, lab = 53 * U, g0 = GOAL(R); held('start', W / 2, y, () => playDot(W / 2, y, PR(), c, come(0.5), V.t));
    const part = landed(t), n = (R.coins || 0) + (over.more || 0), free = free_(); let gy = y - 6 * U, slide = calm ? 0 : (1 - ease((t - g0) / 0.26)) * 70 * U;
    if (n) { const e = come(g0 - 0.12), q = clamp((t - g0) / 0.4, 0, 1), s = '+' + Math.round((R.coins || 0) * (calm ? 1 : ease(q)) + over.moreN), bump = calm ? 1 : 1 + 0.12 * Math.sin(q * Math.PI) + (over.moreT < 0.25 ? 0.25 * Math.sin(over.moreT / 0.25 * Math.PI) : 0); X.save(); X.globalAlpha *= e.a; Uni.chip(rx + slide, gy, 25 * U * bump, calm ? 0.25 : 0.25 + (1 - ease(q)) * 6); T(s, rx + slide, y + lab - 6 * U, size(s, 23 * U, x - PR() + 60 * U), k); X.restore(); }
    const offer = over.go || S.gifts || un || (G && G.ready); if (offer) { const y0 = (over.go && (L.two || S.gifts) ? L.B : L.A) - 40 * U, y1 = y - PR() - 8 * U; hit('hush', W / 2, (y0 + y1) / 2, W, y1 - y0, null); } // a finger that just misses these must not start a new run
    if (over.go) { const go_ = canGo() || Game.rew, q = calm ? 1 : spring((t - g0) / 0.32); if (go_ && q > 0.01) goPill(L, c, t > g0 + 0.1 && !Game.rew ? () => Game.goOn() : null, q, clamp(q * 2, 0, 1) * (inn ? come(0).a : e_(come))); }
    if (!G) return; const e = come(g0), orb = G.t === 'orb', v = orb ? lerp(G.from, G.v, ease((t - g0 - 0.2) / 0.4)) : lerp(G.from, G.v, part), left = Math.max(0, Math.round(G.of - v)), full = clamp(v / G.of, 0, 1), ready = G.ready && full >= 1; if (ready && inn && free && !over.un && t > g0 + 0.2) { over.un = 1; over.unT = t; if (G.t === 'news' || G.from < G.of) { Snd.fx('unlock'); buzz('chain'); } } const rt = ready && over.un ? t - over.unT : 0, pop = ready && over.un ? (calm ? 1 : spring(rt / 0.32)) : 0;
    const r = 27 * U * (1 + 0.12 * pop) + (over.landed && part < 1 ? 1.5 * U : 0), px = lx - slide; X.save(); X.globalAlpha *= e.a; held('meet', px, gy, () => { portrait(G, px, gy, r); X.lineCap = 'round'; X.strokeStyle = tone(c, 0.3); ring(px, gy, r + 6 * U, 6 * U); X.strokeStyle = near(c, GOLD) ? WHITE : GOLD; if (full > 0.005) ring(px, gy, r + 6 * U, 6 * U, -Math.PI / 2, -Math.PI / 2 + TAU * full); });
    const s = ready ? (G.t === 'news' ? 'New boost' : nameOf(G)) : left + ' to ' + (G.t === 'up' ? stepOf(G) : nameOf(G)); T(s, px, y + lab - 4 * U, size(s, z(15), lx * 2 - 12), k); X.restore();
    if (n && !orb && G.t !== 'news') flight(t, rx, y - 6 * U, lx, y - 6 * U);
    if (t > g0) hit('meet', lx, gy, r * 2.6, r * 2.6, () => seeIt(G)); const slot = over.go ? L.two ? L.B : 0 : L.A; if (ready && pop && free && slot) { const gold = G.t !== 'news' && !near(c, GOLD); pill('get', W / 2, slot, Math.min(W - L.m * 2, 270 * U), 56 * U, { ground: c, word: G.act, price: G.t === 'news' ? 0 : G.of, fill: gold ? GOLD : WHITE, ink: INK, px: z(20), e: { a: clamp(pop * 2, 0, 1) * (inn ? 1 : e.a), y: 0 }, pop: Math.max(0.01, pop) }, () => seeIt(G)); }
  }
  /** How far each struck character reaches above and below its circle, so that it never lies on the score. */
  const REACH = { fire: [2.2, 1.3], water: [2.7, 1.65], ice: [1.7, 1.35], stone: [2.1, 1.4], slime: [2.05, 1.5], wood: [1.9, 1.5], gilt: [1.6, 1.4], happy: [1.55, 1.35], iron: [1.85, 1.4], angry: [1.8, 1.4], steam: [1.95, 1.6], sad: [1.9, 2.1], scared: [2.1, 1.75], mercury: [2, 1.5], diamond: [1.7, 1.7] }, WIDE = { happy: 1, iron: 1, steam: 1, angry: 1, diamond: 1 };
  function overL() {
    const R = over.R, K = over.K, W = V.W, H = V.H, key = [W, H, V.top, V.bottom, over.share].join(); if (over.L && over.L.key === key) return over.L;
    const m = M(), U = u(), s = points(R.score), o = { key, m, U, s };
    // from the floor up
    const g = clamp((H - 568) / 300, 0, 1), top = V.top + (over.share ? m : 0), G = over.w; o.dock = dockY(); o.A = o.dock - PR() - 52 * U; o.B = o.A - 72 * U; const wants = (over.gifts || (G && G.ready) ? 1 : 0) + (over.go ? 1 : 0); o.two = wants > 1; o.info = over.share ? H - m - 40 * U : wants > 1 ? o.B - 38 * U : wants ? o.A - 40 * U : o.dock - PR() - 22 * U;
    const best = K.best, w0 = W - m * 2, room = o.info - 24 * U - top, most = room * (s.length < 2 ? 0.2 : 0.3) / CAP; o.px = Math.min(w0 / figures(s).w, most); o.run = Math.min(w0 / slots(s).w, most); o.sh = o.px * CAP; // run: its size while it runs, px: when it stands
    const pal = (best && K.pal && K.pal !== 'dot' ? 0.86 : 1) * (WIDE[K.pal] ? 0.85 : 1) * (!best && Pal.piece(K.pal || 'dot', K.form || 0) ? 0.9 : 1), [upK, dnK] = REACH[K.pal] || [1.02, 1], icons = top + (over.share ? 0 : m * 0.7 + 52 * U);
    o.base = o.info - (over.share ? 25 : 16) * U; // base: the foot of the last line of the score
      const zb = o.base - o.sh - (best || R.newLvl ? 68 : 54) * U, zh = zb - top, side = K.k === 'wall' ? K.px < K.gap ? 1 : -1 : 0, a = best ? 0.9 : side ? side > 0 ? 0 : Math.PI : K.k === 'blast' ? Math.hypot(K.px - K.x, K.py - K.y) > 6 ? Math.atan2(K.py - K.y, K.px - K.x) : 0.9 : K.a, c = Math.cos(a), q = Math.sin(a), up = q < -0.3; const side_ = WIDE[K.pal] ? 1.35 : 0.84; let r = Math.min(W * 0.3, zh * (up ? 0.25 : 0.272)) * pal; if (best) r = Math.min(W * 0.27, zh * 0.3) * pal;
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
      if (o.low && !K.maw) { // it comes up out of the ground (what has a tail), or it stands there, and you lie on top of it
        o.hole = kind === 'dart' || kind === 'chase' || kind === 'pounce' || kind === 'pack' ? 1 : 0; const hr = kind === 'king' ? 0.7 : K.k === 'blast' ? 0.75 : 0.62, out = kind === 'king' ? 1.45 : o.hole ? 0.62 : 1, n = -D[1]; o.h = o.R * hr; S_ = stand_(); o.R = Math.min(o.R * 1.05, (lim - top - 8 * U) / (S_.u + n * (o.P.deep + hr) + out * hr)); o.h = o.R * hr; o.floor = lim; o.hy0 = lim - out * o.h; o.y = o.hy0 - n * (o.P.deep * o.R + o.h); o.hx0 = o.x - D[0] * (o.P.deep * o.R + o.h);
      } else { o.floor = K.maw ? lim : o.y + o.R * S_.d; const to = up || o.floor < lim - 0.2 * o.R ? lim - (up ? 0 : 0.2 * o.R) : Math.min(o.floor, lim), dy = K.maw ? 0 : to - o.floor; o.y += dy; o.hy0 += dy; o.floor += dy; }
      { const l = S_.l * o.R + 8, r = W - S_.r * o.R - 8, x = l > r ? (l + r) / 2 : clamp(o.x, l, r); o.hx0 += x - o.x; o.x = x; } o.floor = o.low ? lim : o.y + o.R * S_.d; if (o.floor > lim) { const d = o.floor - lim; o.y -= d; o.hy0 -= d; o.floor = lim; } o.gear = gearOf(o, K); o.bits = scatter(o, K);
    }
    return over.L = o;
  }
  /** How far the camera has fallen in, faster and faster until it lands: f 0..1, r the size of the dot, and where the dot is. */
  function jump(L, t) { const r0 = 10.5, q = clamp((t - 0.04) / (LAND - 0.04), 0, 1), e = calm ? 1 : Math.pow(q, 1.9), r = r0 * Math.pow(L.R / r0, e), f = (r - r0) / (L.R - r0); return { f, r, x: lerp(over.K.px, L.x, f), y: lerp(over.K.py, L.y, f), s: r / r0 }; }
  api.cam = t => { if (!over.R) opened(); if (!over.R) return null; const J = jump(overL(), t); return { ...J, px: over.K.px, py: over.K.py, bg: over.bg }; };
  function opened() { const R = Game.result, K = Game.hit; if (!R || !K) return; const g = ground(K.uni, K.col); over = { R, K: { ...K, best: R.isBest && K.was > 0 }, bg: g.bg, bad: g.bad, w: wish(R), n: 0, go: canGo(), gifts: S.gifts, extra: (R.sets || []).map(q => ({ k: 'set', set: q.set || q })), more: 0, moreN: 0, moreT: 9 }; un = null; sent = []; api.ground = g.bg; }
  /** Where you were struck: from which side, how large the thing is against you, and how deep it lies (1: at the skin). */
  const struck = L => { const K = over.K; if (K.maw) return { from: Math.PI / 2, hr: 8, deep: 0.8 }; if (K.kind === 'king' && L.h > L.R * 0.9) return { from: L.a + Math.PI, hr: 0.66, deep: 0.67 }; if (K.k === 'wall') return { from: -Math.PI / 2, hr: 8, deep: 0.74 }; if (K.k === 'blast') return { from: L.a + Math.PI, hr: L.h / L.R, deep: 1 - 0.38 * L.h / L.R }; return { from: L.a + Math.PI, hr: L.h / L.R, deep: 1 - 0.5 * L.h / L.R }; };
  /* ---- the blow, as it really goes. Everything here depends only on the time t, so it can also run backwards: that is how one more chance looks. ----
     w: how much weight is behind it, burst: it swells instead of being squashed, spin: it turns you, more: others that bite a moment later [angle beside it, when]. A kind that is not in the list hits like a dart. */
  const BLOWS = { dart: { w: 0.9 }, chase: { w: 1.05 }, pounce: { w: 1.25 }, pack: { w: 0.8, more: [[0.8, 0.08], [-0.8, 0.15]] }, wall: { w: 1.3 }, blast: { w: 1.45, burst: 0.34 }, maw: { w: 1.2 }, king: { w: 1.7 }, whirl: { w: 1.1, spin: 1 }, bolt: { w: 1.15 }, crack: { w: 1.1 }, planet: { w: 1.6 } };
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
    const all = m.bits.concat(kindOf(K) === 'blast' ? [['ink', 4, 0.05, 0.12, 'solid']] : []);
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
  const LEAN = { stone: 1.2, wood: 0.5, angry: 0.1, dot: 0.05, sad: 0.42, scared: 0.3, iron: 0.16, steam: 0.7 }, AIR = 0.56;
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
  function strike(L, t, gone) {
    const K = over.K, J = jump(L, t), f = J.f, r = J.r, W = V.W, M_ = moves(L, t), { e, s, s2, B } = M_, [c, q] = L.D, a = Math.atan2(q, c), P = L.P, kind = kindOf(K), out = gone * W * 1.3, wall = K.k === 'wall', leave_ = gone && (cur === 'play' || r * (1 - gone) < 1);
    const still_ = calm || over.share, br = still_ || e < 1 ? 0 : 0.012 * Math.sin(V.t * 2.1) * clamp((e - 1) * 2, 0, 1), sx = (1 - s * c * c + 0.6 * s * q * q), sy = (1 - s * q * q + 0.6 * s * c * c) * (1 - s2) * (1 + br), d = L.S.d, fl = J.y + (L.floor - L.y) / L.R * r; let bx = J.x + M_.x * r * f, by = J.y + M_.y * r * f; if (!L.low) by += d * r * (1 - sy);
    /* the thing: its middle, first where it stood in the field, then at your skin */
    const h = lerp(K.k === 'blast' ? K.R || 40 : K.r || 9, L.h, f); let hx, hy, deep = M_.deep;
    if (L.low) { const y = K.maw ? L.y + (P.deep + 0.04) * L.R : L.hy0, x = K.maw ? L.x : L.hx0; hx = x + c * M_.sea * L.R; hy = y + q * M_.sea * L.R; if (e < 0) { hx -= c * (M_.far - P.deep) * r; hy -= q * (M_.far - P.deep) * r; } else deep = K.maw ? clamp((hy - by) / r - 0.04, 0.35, 1.2) : clamp((Math.hypot(hx - bx, hy - by) - L.h) / r, 0.3, 1.2); }
    else { const g = M_.far * (wall ? sy : 1 - s) * r; if (wall) { hx = L.hx0 + (bx - L.x) * 0.2; hy = by - g - h; } else { const u = -c * (g + h), v = -q * (g + h), w = d * r, n = Math.sin(M_.rot), k = Math.cos(M_.rot); hx = bx + u * k - (v - w) * n; hy = by + w + u * n + (v - w) * k; } }
    if (f < 1) { if (K.maw) { hx = lerp(K.x, hx, f); hy = lerp(Game.g && Game.g.maw ? Game.g.maw.y : K.y, hy, f); } else if (wall) hy = lerp(Math.min(K.y, by - r - h), hy, f); else { const u = K.x - K.px, v = K.y - K.py, l = Math.hypot(u, v) || 1, g = r + h; hx = lerp(bx + u / l * g, hx, f); hy = lerp(by + v / l * g, hy, f); } } // in the field it only touches you
    const dirt = clamp(f * 3 - 2, 0, 1) * (1 - gone), dark = tone(over.bg, 0.16), high = clamp((L.low ? 0.7 : 0) - M_.y, 0, 1); if (dirt > 0 && !K.maw) { X.save(); X.globalAlpha *= dirt; X.fillStyle = dark; X.beginPath(); X.ellipse(L.low ? hx : bx + (L.S.r - L.S.l) / 2 * r, fl - 2, (L.S.l + L.S.r) / 2 * r * (1 + 0.6 * s) * (1 - 0.4 * high) * 0.92, r * 0.13 * (1 - 0.3 * high), 0, 0, TAU); X.fill(); X.restore(); }
    if (!leave_) { X.save(); X.globalAlpha *= 1 - gone; bitsAt(L, J.x, fl, r, e, true); X.restore(); }
    if (!leave_) { const z = 1 - gone; X.save(); X.translate(bx, by); if (M_.rot) { X.translate(0, d * r); X.rotate(M_.rot); X.translate(0, -d * r); } if (br || s2) { X.scale(1 - br, (1 - s2) * (1 + br)); } if (s) { X.rotate(a); X.scale(1 - s, 1 + 0.6 * s); X.rotate(-a); } X.scale(z, z);
      const blink = still_ || e < 1.4 ? 0 : V.t % 3.4 < 0.11 ? 2 : 0, o = { form: K.form || 0, t: still_ ? 0.8 : V.t, edge: 0, exact: 1, eyes: 1, on: over.bg, bad: over.bad };
      if (e < 0) { const u = (hx - bx), v = (hy - by), l = Math.hypot(u, v) || 1; Pal.draw(K.pal || 'dot', 0, 0, r / BODY, { ...o, mood: 'scared', lx: u / l, ly: v / l }); } else lying(L, r, { ...o, from: P.from, hr: P.hr, deep, mood: 'hit', dmg: M_.dmg, wave: M_.wave, shut: M_.shut || blink, quick: e < 0.9 }, e); X.restore(); }
    after(L, bx, by, r, gone ? 0 : e);
    if (!leave_) { X.save(); X.globalAlpha *= 1 - gone; gearAt(L, e, bx, by, r); bitsAt(L, J.x, fl, r, e, false); X.restore(); } // danger is always on top
    /* it is squashed too, or swells, and springs back */
    const eye = lum(over.bad) > 0.3 ? INK : WHITE, thing_ = (x, y, h, a, ts, o = {}) => { x -= Math.cos(a) * out; y -= Math.sin(a) * out; X.save(); const px = x + Math.cos(a) * h, py = y + Math.sin(a) * h; X.translate(px, py); X.rotate(a); X.scale(1 - ts, 1 + 0.7 * ts); X.rotate(-a); X.translate(-px, -py); foe(kind, x, y, h, a, over.bad, { eye, ...o }); X.restore(); };
    const hole = L.hole && dirt > 0 && !gone; if (hole) { const w = h * 1.5 * dirt; X.fillStyle = over.bad; X.beginPath(); X.ellipse(hx, fl, w, h * 0.2 * dirt, 0, 0, TAU); X.fill(); X.save(); X.beginPath(); X.rect(-60, -200, W + 120, lerp(V.H + 200, fl, dirt) + 200); X.ellipse(hx, fl, w, h * 0.2 * dirt, 0, 0, TAU); X.clip(); }
    if (K.maw) foe('maw', hx, hy + out, h, a, over.bad, { mood: 'mad', look: [0, -1] });
    else if (wall) { const v = L.side || (K.px < K.gap ? 1 : -1), x = f < 1 ? lerp(v > 0 ? K.gap - K.gw / 2 : K.gap + K.gw / 2, L.hx0, f) : hx; X.save(); X.translate(x, hy + h); X.scale(1, 1 - M_.ts * 0.8); X.translate(-x, -hy - h); foe('wall', x - v * out, hy, h, v > 0 ? 0 : Math.PI, over.bad, { eye, look: [-v * 0.35, 0.9], end: v > 0 ? -60 : W + 60 }); X.restore(); }
    else { if (B.burst) { const z = e < 0 ? 1 - 0.12 * f : 1 + B.burst * Math.exp(-8 * e) * Math.cos(16 * e); X.save(); X.translate(hx, hy); X.scale(z, z); X.translate(-hx, -hy); thing_(hx, hy, h, a, 0); X.restore(); } else thing_(hx, hy, h, a, M_.ts * (kind === 'king' ? 0.45 : 1), kind === 'king' ? { hp: 4 } : {});
      if (B.more && f > 0.5) for (const [u, at] of B.more) { if (L.low && L.gear && -Math.cos(a + u) * L.gear.side > 0) continue; const k = clamp((e - at + 0.14) / 0.14, 0, 1), n = Math.max(0, e - at), v = a + u * (Math.abs(q) < 0.6 && u * c < 0 ? 0.7 : 1), h1 = h * 0.72, g = 0.9 * r + h1 + (1 - k * k) * W * 0.8 + 0.22 * r * Math.exp(-7 * n) * Math.abs(Math.sin(n * 9)) * (n > 0 ? 1 : 0); if (k > 0) thing_(bx - Math.cos(v) * g, by - Math.sin(v) * g, h1, v, n > 0 ? 0.25 * Math.exp(-11 * n) * Math.cos(24 * n) : -0.12); } }
    if (hole) X.restore();
  }
  /** You, the thing that hit you, and the bands of a new best. gone: 0..1 while the page is left. */
  function scene2(L, t, gone, blow) {
    const K = over.K, B = K.best && !blow, W = V.W; if (!K.best) { strike(L, t, gone); return; }
    const J = jump(L, t), band = i => COLS[(COLS.indexOf(K.col) + [2, 5, 3, 6][i]) % 7], land = t - LAND, w = calm || land < 0 || t > 5 ? 0 : 3.4 * Math.exp(-land * 11) * Math.cos(land * 27), f = J.f, out = gone * W * 1.3, r = J.r;
    const you = (sx, sy, a) => { const r = J.r * (1 - gone); if (gone && (cur === 'play' || r < 1)) return; X.save(); // on the way into a run theDot carries it on
      X.translate(J.x, J.y); X.rotate(a); X.scale(sx, sy); X.rotate(-a); Pal.draw(K.pal || 'dot', 0, 0, r / BODY, { form: K.form || 0, ...(B ? {} : struck(L)), t: calm || over.share ? 0.8 : V.t, edge: 0, exact: 1, eyes: 1, on: B && t > LAND ? band(0) : over.bg, bad: over.bad, wake: 1, ly: B ? -0.25 : 0, mood: B ? 'win' : 'hit' }); X.restore(); };
    if (B) { const step = Math.max((L.zb + 4 * L.U - L.y - L.R) / 4, W * 0.07); for (let i = 3; i >= 0; i--) { const q = clamp((t - LAND + 0.04 - i * 0.045) / 0.28, 0, 1); if (q <= 0) continue; X.fillStyle = band(i); disc(J.x, J.y, (L.R + step * (i + 1)) * (calm ? 1 : spring(q)) * (1 - gone)); } }
    const c = Math.cos(L.a), q = Math.sin(L.a), a = L.a, h = lerp(K.r || 9, L.h, f), p = K.k === 'dart' ? 1 : f; you(1 - 0.05 * w, 1 + 0.05 * w, a);
    const x0 = B ? J.x - c * (r + h * 0.9) : lerp(K.x, L.hx0, f), y0 = B ? J.y - q * (r + h * 0.9) : lerp(K.y, L.hy0, f); X.globalAlpha *= p; foe(K.kind || 'dart', x0 - c * (out - w * h * 0.07), y0 - q * (out - w * h * 0.07), h, a, over.bad, {});
  }
  function overS(dt) {
    if (inn && Game.result && over.R !== Game.result) opened(); const R = over.R; if (!R || (!inn && over.back)) return; const L = overL(), K = over.K, W = V.W, U = L.U, m = L.m, c = over.bg, k = on(c), rew = inn && !over.share ? Game.rew || 0 : 0, t = calm || over.share || !inn ? 9 : Game.endT, blow = inn && !over.share && Game.hold > 0, gone = inn ? 0 : ease(tt / 0.22), a0 = (1 - gone) * clamp(1 - rew / 0.13, 0, 1); if (rew) over.back = 1;
    frameT = inn ? dt : 0; const come = (t0, d = 0.26) => { const q = clamp((t - t0) / d, 0, 1); return { a: clamp(q * 3, 0, 1) * a0, k: spring(q), y: (1 - spring(q)) * 22 * U }; };
    if (blow) { const h = Game.hit, z = 1.12 - 0.12 * Game.hold / 0.24; const q = calm ? 0 : Game.shake * Game.shake * 12; X.save(); X.translate(Math.sin(V.t * 97) * q, Math.cos(V.t * 83) * q); X.translate(h.px, h.py); X.scale(z, z); X.translate(-h.px, -h.py); scene2(L, 0, 0, 1); X.restore(); Object.assign(dot, { x: h.px, y: h.py, r: 10.5 }); return; } // the blow: the field stands still, and what hit you stands in it
    X.save(); { const l = t - LAND, live = inn && l > 0 && l < 0.6 && !over.share && !calm, w = live ? (BLOWS[kindOf(K)] || BLOWS.dart).w : 0, j = live ? Math.exp(-l * 11) * Math.cos(l * 40) * 11 * U * w : 0, z = live ? 1 + 0.07 * w * Math.exp(-l * 8) * Math.cos(l * 17) : 1; X.translate(Math.cos(K.a) * j, Math.sin(K.a) * j); if (z !== 1) { X.translate(L.x, L.y); X.scale(z, z); X.translate(-L.x, -L.y); } } scene2(L, t, gone); X.restore(); if (inn) { const J = jump(L, t); Object.assign(dot, { x: J.x, y: J.y, r: J.r }); Object.assign(seen, { c: WHITE, g: 0, i: INK }); }
    if (inn && !over.share && t >= LAND && !over.fell) { over.fell = 1; if (!calm) { Snd.fx('land', { pal: K.best ? '' : K.pal }); buzz('land'); } } // the blow lands
    // the score runs up, quick at first and then slower, and stops with a small push
    const T1 = ran(R), run = clamp((t - RUN) / (T1 - RUN), 0, 1), val = run >= 1 ? R.score : Math.floor(R.score * (1 - Math.pow(1 - run, 2.4))), end = t - T1, set = calm || over.share ? 1 : ease(end / 0.16), push = calm || end < 0 || end > 0.5 ? 0 : 0.045 * Math.exp(-end * 12) * Math.cos(end * 24), in_ = clamp((t - RUN + 0.06) / 0.1, 0, 1), F = figures(L.s), Z = slots(L.s), cnt = F.list.length, str = String(val).padStart(cnt, '0'), lead = cnt - String(val).length, px = lerp(L.run, L.px, set);
    X.save(); X.globalAlpha *= a0 * in_; X.translate(m, L.base); X.scale(1 + push, 1 + push); X.fillStyle = WHITE; X.textAlign = 'left'; X.textBaseline = 'alphabetic'; for (let i = 0; i < 10; i++) figures(String(i)); /* measured before the size is set */ X.font = face(px); { const al = X.globalAlpha; for (let i = 0; i < cnt; i++) { const ch = str[i], f = F.list[i], mid = lerp(Z.c[i], f.c, set) * px; X.globalAlpha = al * (i < lead ? 0.25 : 1); X.fillText(ch, mid - figures(ch).list[0].m * px, 0); } } X.restore(); if (api.debug && set === 1) { note('text', L.s, m, L.base - L.sh, F.w * L.px, L.sh, 1); log[log.length - 1].px = L.px; log[log.length - 1].c = WHITE; }
    if (inn && !over.share && !calm) { const n = Math.floor(Math.sqrt(run) * 11); if (t > RUN && run < 1 && n > over.n && R.score) { over.n = n; Snd.fx('score'); } } if (inn && !over.share && run >= 1 && !over.done) { over.done = 1; if (K.best) { Snd.fx('best'); buzz('big'); } else if (R.newLvl) { Snd.fx('levelUp', R.lvl); buzz('levelUp'); } else if (R.score) buzz('tick'); }
    // how far you came, and one small celebration when it is further than ever
    { const news = K.best ? 'New best' : R.newLvl ? 'New best: Level ' + R.lvl : '', y = L.base - L.sh - (news ? 36 : 27) * U, e = come(RUN), lv = 'Level ' + R.lvl, q = calm ? 1 : spring((t - T1) / 0.3), p = z(24), gold = near(c, GOLD) ? WHITE : GOLD; let x = m;
      if (news) { const pp = z(20), w = wide(news, pp) + 34 * U; if (q > 0.01) { X.save(); X.globalAlpha *= a0; const cx = m + w / 2, b = clamp((t - T1) / 0.6, 0, 1); if (b < 1 && !calm) { X.fillStyle = gold; for (let i = 0; i < 10; i++) { const an = i / 10 * TAU + 0.3, d = ease(b) * (30 + 26 * hash(i + 4)) * U; disc(cx + Math.cos(an) * (w * 0.42 + d), y + Math.sin(an) * (12 * U + d), (2.5 + 3 * hash(i)) * U * (1 - b)); } } X.translate(cx, y); X.scale(q, q); fillPill(0, 0, w, 40 * U, gold); T(news, 0, 0, pp, INK); X.restore(); } x += w + 14 * U; }
      if (K.best || !news) { const k = K.best ? clamp((t - T1 - 0.08) / 0.2, 0, 1) * a0 : e.a; T(lv, x + (K.best && !calm ? (1 - ease(k)) * -10 * U : 0), y + (K.best ? 0 : e.y), p, WHITE, k, 'left'); } }
    if (over.share) return;
    if (inn) hits.unshift({ id: 'start', x: 0, y: 0, w: V.W, h: V.H, act: null, down: 1 });
    if (inn) { over.moreT += frameT; over.moreN = Math.abs(over.more - over.moreN) < 1 ? over.more : lerp(over.moreN, over.more, 1 - Math.exp(-frameT * 9)); if (free_() && canGo()) over.go = true; } // a heart from a gift opens the way on
    bottom(L, t, come); if (inn) { giftRow(L, t, come); }
    if (inn && !un && over.extra.length && !S.gifts && t > GOAL(R) + 0.3 && free_(1)) openNext();
    [['quit', 'home', m + 20 * U, 1], ['share', 'share', W - m - 20 * U, Game.canShare()]].forEach(([id, ic, x, yes]) => { if (!yes) return; const e = come(0.5); X.save(); X.globalAlpha *= e.a; held(id, x, head(), () => { X.fillStyle = tone(c, 0.24); disc(x, head(), 21 * U); icon(ic, x, head(), 11 * U, WHITE); }); X.restore(); hit(id, x, head(), backR() * 2 + 12, backR() * 2 + 12, id === 'quit' ? leave : () => { tap(); Game.share(); }); });
    if (inn) opening(L); if (un || sent.length) over.quiet = 0.4; if (over.quiet > 0 && inn) { over.quiet -= frameT; hits = hits.filter(q => q.id !== 'start'); } // the last tap on a gift must not start a run
    if (rew) { hits = []; if (L.heart) { const q = clamp(rew / 0.3, 0, 1), J = jump(L, t), e = q * q; if (q < 1) heart(lerp(L.heart.x, J.x, e), lerp(L.heart.y, J.y, e) - Math.sin(q * Math.PI) * 30 * U, lerp(L.heart.r, L.heart.r * 0.6, e)); } }
  }
  /** The same poster for sharing: no goals, only the end of the run, on a canvas of w x h points. */
  api.poster = (w, h, d) => {
    const R = Game.result; if (!R) return; if (over.R !== R) opened(); const keepL = over.L, i0 = inn; over.share = 1; over.L = null; inn = true; X.setTransform(d, 0, 0, d, 0, 0); X.globalAlpha = 1; X.fillStyle = over.bg; X.fillRect(0, 0, w, h);
    const D = { ...dot }, N = { ...seen }; overS(0); Object.assign(dot, D); Object.assign(seen, N); const m = M(), y = h - m - 13, c = on(over.bg); logoMark(m + 14, y, 14, INK, WHITE); T('Drift', m + 36, y, 24, c, 1, 'left'); over.share = 0; over.L = keepL; inn = i0;
  };
  const leave = () => { Snd.fx('back'); Game.quit(); if (cur !== 'home') go('home'); };

  // ---------- the dot: where it belongs on each screen ----------
  function dotAt(v, dt) {
    const B = { x: M() + backR(), y: head(), r: backR(), g: -1, id: 'back' }, g = Game.g;
    if (v === 'finds' && dv.t >= 0) B.r *= clamp(1 - dv.t / DIVE * 5, 0, 1); if (v === 'settings' || v === 'scores' || v === 'finds' || v === 'orbs' || v === 'pals' || v === 'pal') return { ...B, c: WHITE, i: INK };
    if (v === 'pause') { const L = pauseL(); return { x: L.P.A.x, y: L.y, r: L.r * (calm ? 1 : 1 + 0.02 * Math.sin(V.t * 3)), g: 1, c: WHITE, i: INK, id: 'resume' }; }
    if (v === 'home') return { ...homeDot(), g: 1, c: WHITE, i: INK, id: 'start' }; if (v === 'over') return null; // there the dot is you: the end screen keeps `dot` up to date
    if ((v === 'play' || v === 'count') && g) return { x: g.p.x, y: g.p.y, r: 10.5, g: 0, c: field().you, i: INK, gone: 1 };
    return null;
  }
  function theDot(dt) {
    const d = dotAt(cur, dt); if (!d) return; const q = clamp(tt / GLIDE, 0, 1), k = calm || fieldOn(cur) || Math.abs(was.y - d.y) > V.H * 0.3 ? ease(q) : spring(q), born = !prev; if (d.gone && q >= 1) return;
    if (d.gone && (prev === 'home' || prev === 'over')) { // the white dot opens and you are in it
      Object.assign(dot, { x: d.x, y: d.y }); X.globalAlpha = 1; const x = lerp(was.x, d.x, k), y = lerp(was.y, d.y, k), r = lerp(was.r, d.r, k), w = prev === 'home' ? 1 - ease(q / 0.55) : 0; if (prev === 'home' && q < 0.55) Game.born = 0; /* the one in the run grows as you arrive */ const hit_ = prev === 'home' && !calm ? Math.exp(-tt * 13) * Math.cos(tt * 34) : 0; squash(x, y + r, hit_, () => body(me(), x, y, r, { eyes: q < 0.8, exact: q > 0.8 })); if (w > 0.01) { X.globalAlpha = w; squash(x, y + r, hit_, () => { X.fillStyle = WHITE; disc(x, y, r * 1.02); glyph(x, y, r, 1, INK); }); X.globalAlpha = 1; } return; }
    if (d.gone && !was.r) return; const x = born ? d.x : lerp(was.x, d.x, k), y = born ? d.y : lerp(was.y, d.y, k), r = Math.max(0, born ? d.r * k : lerp(was.r, d.r, k)), c = q >= 1 || born ? d.c : mix(was.c, d.c, ease(q)), g = born ? d.g : lerp(was.g, d.g, ease(q)), ink = q >= 1 || born ? d.i : mix(was.i || INK, d.i, ease(q)); Object.assign(dot, { x, y, r }); Object.assign(seen, { c: c[0] === '#' ? c : d.c, g, i: d.i });
    if (d.g === 1 && !calm && q >= 1) { X.strokeStyle = WHITE; for (let i = 0; i < 2; i++) { const v = (V.t * 0.42 + i / 2) % 1; X.globalAlpha = 0.5 * (1 - v) * clamp((tt - GLIDE) * 3, 0, 1); ring(x, y, r + v * (cur === 'home' ? HS() === 2 ? 10 * u() : Math.min(30, r * 0.6) : 15 * u()), 3); } X.globalAlpha = 1; }
    held(d.id, x, y, () => { X.fillStyle = c; disc(x, y, r); glyph(x, y, r, g, ink); if (api.debug && d.g) note('dot', d.id, x - r, y - r, r * 2, r * 2, 1); });
  }

  // ---------- going from one screen to the next ----------
  const VIEW = { finds: book, home, play, pause, count: counting, settings, scores, orbs: boosts, pals, pal: palPage, over: overS }, DEPTH = { play: -1, count: -1, pause: 0, over: 0, home: 1, pals: 2, orbs: 2, scores: 2, settings: 2, finds: 2, pal: 3 };
  const reach = (x, y) => Math.hypot(Math.max(x, V.W - x), Math.max(y, V.H - y)) + 10, fieldOn = v => v === 'play' || v === 'count';
  /** The one flat colour a page stands on. */
  const groundOf = v => slides(v) ? slideCol(v) : v === 'pals' ? pbg(onStage()) : v === 'orbs' ? tint(chosen()) : v === 'over' ? over.bg || col() : Game.col();
  const flood = (c, x, y, a = 1) => { floods.push({ c, x, y, t: 0, a }); if (floods.length > 4) base = floods.shift().c; };
  /** Paints the ground: what lay there, and the colours that still run over it. */
  function grounds(dt, v, under) {
    const c = groundOf(v), last_ = floods[floods.length - 1]; if (last_) last_.c = c; else if (turnT < GLIDE && turnC && (v === 'orbs' || v === 'pals')) { X.fillStyle = turnC; X.fillRect(0, 0, V.W, V.H); X.fillStyle = c; disc(turnO.x, turnO.y, reach(turnO.x, turnO.y) * ease(turnT / GLIDE)); return; } else base = c;
    const a = v === 'pause' ? 0.9 : 1; if (!(under && floods.length)) { X.globalAlpha = a; X.fillStyle = base; X.fillRect(0, 0, V.W, V.H); } for (const f of floods) { f.t += dt; X.globalAlpha = a; X.fillStyle = f.c; const k = calm ? 1 : ease(f.t / GLIDE); if (k >= 1) X.fillRect(0, 0, V.W, V.H); else disc(f.x, f.y, reach(f.x, f.y) * k); } X.globalAlpha = 1; while (floods.length && floods[0].t >= GLIDE) base = floods.shift().c;
  }
  function go(v) {
    if (v === 'pause' && cur === 'count') { /* the count was interrupted */ } else if (v === cur && started) return; if (!VIEW[v]) return; Object.assign(was, { x: dot.x, y: dot.y, r: dot.r, c: seen.c, g: seen.g, i: seen.i });
    if (cur === 'play' && Game.g) Object.assign(was, { x: Game.g.p.x, y: Game.g.p.y, r: 10.5, c: field().you, g: 0, i: INK }); const y = swAt(cur); sw0 = started && y && swAt(v) ? y : null; pg.off = pg.v = 0; pg.on = false; if (slides(v) && !S.met.slid && (S.met.nud || 0) <= 3) S.met.nud = (S.met.nud || 0) + 1;
    colWas = colNow; left0 = started ? ease((tt - 0.05) / 0.19) : 0; prev = started ? cur : null; side = Math.sign(DEPTH[v] - DEPTH[cur]) || 1; const old = groundOf0; carry = stood && (cur === 'pals' && v === 'pal' || cur === 'pal' && v === 'pals' || cur === 'home' && v === 'pals') ? stood : cur === 'home' && v === 'finds' ? stoodF : null; dv.t = -1; dv.f = null; if (v === 'finds') { pickF = null; joyT = -1; atPlace = firstPlace(); } if (v === 'pals') { sel = cur === 'pal' ? one : null; wasSel = null; landed_ = 1; if (cur !== 'pal') { gotT = 9; gotF = 0; } } cur = v; tt = 0; from = { ...last }; hits = []; press = null; count = 0; erase = 0; if (v === 'orbs' || v === 'pal' || v === 'pals' || v === 'finds') { turnT = 9; still(); } if (v === 'orbs' && prev !== 'over') pick = null; Demo.stop(); if (prev === 'over' && !fieldOn(v)) Object.assign(was, { x: V.W / 2, y: dockY(), r: PR(), c: WHITE, g: 1, i: INK }); if (v === 'home') bestA = { m: null, d: 1, t: 9 };
    if (fieldOn(v) || v === 'over' || !started) floods = []; else { if (!floods.length && prev && !fieldOn(prev)) base = old; flood(null, from.x, from.y); }
    hint = 0; if (v === 'over') over = {}; for (const id in knobs) knobs[id] = { v: S[id] ? 1 : 0, s: 0 }; gain = v === 'home' && S.coins > cash + 0.5 ? S.coins - Math.round(cash) : 0;
  }
  let groundOf0 = COLS[0], gain = 0; // the ground that was painted last; coins that still have to fly into the purse at home
  function draw(dt) {
    started = true; painted = 0; inn = true; colNow = Game.col(); tt += dt; bestA.t += dt; nopeT += dt; purseT += dt; hits = []; if (api.debug) log.length = 0; sliding(dt); const n = Math.ceil(dt / 0.008); // the springs under every button and switch
    for (const id in pr) { const p = pr[id], to = press && press.id === id && press.inside ? 1 : 0; if (!to && Math.abs(p.v) < 0.002 && Math.abs(p.s) < 0.05) { delete pr[id]; continue; } for (let i = 0; i < n; i++) { p.s += ((to - p.v) * (to ? 1400 : 760) - p.s * (to ? 52 : 26)) * dt / n; p.v += p.s * dt / n; } } for (const id of ['music', 'sound', 'buzz']) { knob(id); const p = knobs[id]; for (let i = 0; i < n; i++) { p.s += (((S[id] ? 1 : 0) - p.v) * 700 - p.s * 34) * dt / n; p.v += p.s * dt / n; } }
    X.save(); X.globalAlpha = 1; if (prev && tt >= GLIDE) prev = null; const out = prev && tt < LEAVE, solo = v => { inn = v === cur; const k = calm || v === 'over' || fieldOn(v) || prev === null && inn || cur === 'play' || cur === 'count' ? 0 : inn ? 1 - ease(tt / GLIDE) : -ease(tt / LEAVE) * 0.4; slideX = k * side * 46 * u(); X.save(); if (k) X.translate(slideX, 0); VIEW[v](dt); X.restore(); inn = true; };
    if (fieldOn(cur)) { if (prev && !fieldOn(prev)) { if (prev !== 'home' && prev !== 'over') { const a = 1 - ease(tt / 0.2); if (a > 0.01) { X.globalAlpha = a * (prev === 'pause' ? 0.9 : 1); X.fillStyle = groundOf0; X.fillRect(0, 0, V.W, V.H); X.globalAlpha = 1; } } solo(prev); } }
    else if (cur !== 'over') { grounds(dt, cur, prev && fieldOn(prev)); groundOf0 = groundOf(cur); if (out && !fieldOn(prev)) solo(prev); } else groundOf0 = over.bg || col();
    solo(cur); X.globalAlpha = 1; modeSwitch(dt); theDot(dt); flights(dt); X.restore(); X.globalAlpha = 1;
    if (gain && cur === 'home' && tt > 0.12) { const p = homePurse(), q = homeDot(); fly(clamp(gain, 1, 7), q.x, q.y, p.x, p.y, { ping: 1, gap: 0.045, d: 0.34 }); gain = 0; hold = 0.3; } hold = Math.max(0, hold - dt); if (!(fieldOn(cur) || cur === 'over' || gain || hold > 0)) cash = Math.abs(S.coins - cash) < 0.6 ? S.coins : lerp(cash, S.coins, 1 - Math.exp(-dt * 9));
  }
  let hold = 0;

  // ---------- the finger ----------
  const find = (x, y) => { for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h; } return null; };
  function down(x, y) {
    last = { x, y }; const h = find(x, y); swipe = slides(cur) || cur === 'orbs' ? { x, y, at: performance.now(), off: pg.off } : null; if (!h) return cur !== 'play' && cur !== 'count'; // a finger laid down during 3, 2, 1 already steers
    if (h.down) { if (cur === 'over' && Game.endT !== undefined && Game.endT < (Game.result && (Game.result.isBest || over.gifts || over.go || (over.w && over.w.ready && over.w.from < over.w.of)) ? 1.1 : 0.6)) return true; if (cur === 'home' && prev && tt < 0.18) return true; buzz('ui'); Game.start(x, y); if (cur !== 'play') go('play'); return true; }
    if (h.quick) { h.act(); return true; } if (!pr[h.id]) pr[h.id] = { v: 0, s: 0 }; press = { id: h.id, h, inside: true }; pr[h.id].v = Math.max(pr[h.id].v, 0.6); if (h.act) buzz('ui'); return true; // it gives way in the same frame
  }
  let swipe = null;
  function move(x, y) { last = { x, y }; if (press) { const h = press.h; press.inside = x >= h.x - 14 && x <= h.x + h.w + 14 && y >= h.y - 14 && y <= h.y + h.h + 14; } if (!swipe) return; const dx = x - swipe.x, now = performance.now();
    if (!swipe.on && !swipe.no) { if (Math.abs(y - swipe.y) > 22 && Math.abs(y - swipe.y) > Math.abs(dx)) swipe.no = 1; else if (Math.abs(dx) > (slides(cur) ? 10 : 24)) { swipe.on = 1; swipe.x0 = slides(cur) ? x : swipe.x; press = null; swipe.off = pg.off; if (slides(cur) && demo) still(); } }
    if (swipe.on && slides(cur)) { let o = swipe.off + (x - swipe.x0) / stepW(); if (!nextOf(cur, o < 0 ? 1 : -1)) o *= 0.28; o = clamp(o, -0.98, 0.98); const d = Math.max(1, now - (swipe.lt || now - 16)) / 1000; pg.vx = lerp(pg.vx, (o - pg.off) / d, 0.5); swipe.lt = now; pg.off = o; pg.on = true; pg.hand = 0; } }
  function up(x, y) {
    const p = press, s = swipe; press = null; swipe = null; if (x > -900) last = { x, y };
    if (s && s.on && slides(cur)) { const v = performance.now() - (s.lt || 0) < 90 ? pg.vx : 0, o = pg.off, d = o < -0.3 || o < -0.04 && v < -0.9 ? 1 : o > 0.3 || o > 0.04 && v > 0.9 ? -1 : 0; pg.on = false; pg.vx = 0; pg.v = clamp(v, -7, 7); if (d && x > -900 && nextOf(cur, d) && !(d > 0 ? v > 0.9 : v < -0.9)) { slideTo(d); pg.v = clamp(v, -7, 7); } return; }
    if (s && x > -900 && cur === 'orbs' && Math.abs(x - s.x) > 44 && Math.abs(x - s.x) > Math.abs(y - s.y) * 1.2) { nextTo(x < s.x ? 1 : -1); return; }
    if (!p) return; const h = p.h, inside = x >= h.x - 14 && x <= h.x + h.w + 14 && y >= h.y - 14 && y <= h.y + h.h + 14; if (inside && h.act) h.act();
  }
  /** Android's back button. */
  function back() {
    if (cur === 'home') return false; const b = () => Snd.fx('back');
    if (cur === 'play') { if (!Game.g || Game.g.over) return true; b(); Game.pause(); if (cur === 'play') go('pause'); } else if (cur === 'pause') { tap(); last = { x: V.W / 2, y: pauseL().y }; go('count'); } else if (cur === 'count') go('pause');
    else if (cur === 'over') { last = { x: M() + backR(), y: head() }; leave(); } else { b(); last = { x: M() + backR(), y: head() }; go(cur === 'pal' ? 'pals' : 'home'); } return true;
  }
  document.addEventListener('visibilitychange', () => { press = null; if (document.hidden && cur === 'count') go('pause'); });
  const read = { screen: () => cur === 'count' ? 'pause' : cur, view: () => cur, counting: () => cur === 'count', hits: () => hits, dot: () => cur === 'home' ? null : dot }; // at home the run does not begin where the play dot floats: you fly down to your place
  for (const k in read) Object.defineProperty(api, k, { get: read[k] });
  return Object.assign(api, { draw, down, move, up, back, go, lesson });
})();
