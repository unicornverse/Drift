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
  let colNow = COLS[0], colWas = COLS[0], cur = 'home', prev = null, tt = 0, wait = 0, inn = true, from = { x: 0, y: 0 }, hits = [], press = null, pr = {}, last = { x: 0, y: 0 }, mark = '', started = false;
  let swX = null, bestA = { m: null, d: 1, t: 9 }, det = null, erase = 0, erased = 0, gotT = 9, tab = 'pal', tabT = 9, tabC = null, tabS = {}, restT = 0, demo = 0, demoT = 0, demoLen = 3, shown = null, cash = S.coins, spill = [], count = 0, taught = { d: 0, x: 0, y: 0, hide: 0, g: null }, hint = 0, over = {}, sw0 = null, lastGlyph = 1, knobs = {};
  const dot = { x: 0, y: 0, r: 0 }, was = { x: 0, y: 0, r: 0, c: WHITE, g: 1 }, seen = { c: WHITE, g: 1 }, log = [];
  const api = { debug: false, log, dot };

  // ---------- the grid every screen shares ----------
  const u = () => clamp(Math.min(V.W / 412, V.H / 892), 0.8, 1.5), M = () => clamp(V.W * 0.06, 20, 48), z = n => Math.max(13, n * u());
  const col = () => inn ? Game.col() : colWas, head = () => V.top + M() * 0.7 + 26 * u(), floor = () => V.H - V.bottom - M() * 0.8, backR = () => 24 * u();
  const have = k => S.orbs >= ORBS[k].need;

  // ---------- text, buttons, motion ----------
  const note = (kind, id, x, y, w, h, a) => { const m = X.getTransform(), k = 1 / V.D; log.push({ kind, id, x: (x * m.a + m.e) * k, y: (y * m.d + m.f) * k, w: w * m.a * k, h: h * m.d * k, a, inn, screen: cur }); };
  function T(s, x, y, px, color, a = 1, align = 'center') {
    if (a <= 0.004) return; const g = X.globalAlpha; X.globalAlpha = g * Math.min(1, a); X.fillStyle = color; X.font = face(px); X.textAlign = align; X.textBaseline = 'alphabetic'; X.fillText(s, x, y + px * 0.36); X.globalAlpha = g; // 0.36 puts the middle of the capitals on y
    if (api.debug) { const m = X.measureText(s); note('text', s, x - m.actualBoundingBoxLeft, y + px * 0.36 - m.actualBoundingBoxAscent, m.actualBoundingBoxLeft + m.actualBoundingBoxRight, m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, a); log[log.length - 1].px = px * X.getTransform().a / V.D; log[log.length - 1].c = color; }
  }
  /** A place that can be tapped. o.down: acts at once, for starting a run. */
  function hit(id, x, y, w, h, act, o) { if (!inn) return; w = Math.max(48, w); h = Math.max(48, h); hits.push({ id, x: x - w / 2, y: y - h / 2, w, h, act, ...o }); if (api.debug) note('hit', id, x - w / 2, y - h / 2, w, h, 1); }
  /** Draws something that shrinks a little while it is pressed. */
  function held(id, x, y, f) { const s = 1 - 0.085 * (pr[id] ? pr[id].v : 0); X.save(); X.translate(x, y); X.scale(s, s); X.translate(-x, -y); f(); X.restore(); }
  /** Where the i-th thing of a screen is on its way in (rises, with a small overshoot) or out (leaves upwards, quickly). */
  function at(i = 0, far = 26) {
    if (!inn) { const q = ease(tt / 0.2 - i * 0.05); return { a: 1 - q, k: 1 - q * 0.25, y: calm ? 0 : -q * far * 0.7 }; }
    const q = clamp((tt - wait - Math.min(i * 0.032, 0.13)) / 0.31, 0, 1); return { a: clamp(q * 2.4, 0, 1), k: calm ? 1 : spring(q), y: calm ? 0 : (1 - spring(q)) * far };
  }
  const tap = () => { Snd.fx('tap'); buzz('tick'); };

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
  function dart(x, y, a, r, c) { X.save(); X.translate(x, y); X.rotate(a); X.fillStyle = c; X.beginPath(); X.arc(0, 0, r, -1.76, 1.76); X.lineTo(-r * 5.2, 0); X.closePath(); X.fill(); X.restore(); }
  /** Orbs: one colour and one shape for each of the three kinds. */
  const famC = f => Uni.FAM[f].c, orbInk = k => ({ bg: famC(ORBS[k].fam), c: Uni.FAM[ORBS[k].fam].ink });
  function orbBody(f, x, y, r, c, rim = 0) { if (r <= 0) return; Uni.orbShape(f, x, y, r); if (rim) { X.lineJoin = 'round'; X.strokeStyle = WHITE; X.lineWidth = rim * 2; X.stroke(); } X.fillStyle = c; X.fill(); }
  function orbDisc(k, x, y, r, rim) { const q = orbInk(k); orbBody(ORBS[k].fam, x, y, r, q.bg, rim); Uni.sign(k, x, y, r * 0.53, q.c, q.bg); }
  /** How a universe looks; orbs that act at once have none and borrow the colour of the day. */
  const look = k => { const L = Uni.look(k); return !k || k === 'blast' ? { ...L, bg: null } : L; };

  // ---------- the look every screen shares: one open colour, one big thing in the middle, round buttons and pills that belong to the dot ----------
  const GOLD = '#ffc928', DUSK = '#2b2070', say3 = c => once('s3' + c, () => contrast(WHITE, c) >= 2.45 ? WHITE : INK); // for words of 18 px and more on a flat colour
  /** Two lines of about the same length, or one if it fits. */
  const lines = (s, px, max) => once('l' + px.toFixed(1) + '|' + max.toFixed(0) + '|' + s, () => { if (wide(s, px) <= max) return [s]; const w = s.split(' '); let b = [s], best = 1e9; for (let i = 1; i < w.length; i++) { const p = [w.slice(0, i).join(' '), w.slice(i).join(' ')], m = Math.max(wide(p[0], px), wide(p[1], px)); if (m < best) { best = m; b = p; } } return b; });
  const near = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < 80; };
  /** A quiet tone of the ground: what is not the main thing. */
  const tone = (c, k = 0.2) => once('t' + k + c, () => lum(c) < 0.045 ? mix(c, WHITE, k * 0.7) : mix(c, '#1a0b3a', k)), LIP = () => 5 * u(), fillPill = (x, y, w, h, c) => { X.fillStyle = c; pillPath(x, y, Math.max(h, w), h); X.fill(); };
  /** A pill you press. o: ground, fill, ink, word, price, coin (a coin in front), part (0..1, how full), px, e. It sinks a little when it is pressed. */
  function pill(id, x, y, w, h, o, act, i = 1) {
    const e = o.e || at(i), down = pr[id] ? clamp(pr[id].v, 0, 1) : 0, d = o.flat ? 0 : LIP(), yy = y + e.y + down * d * 0.8, U = u(); X.save(); X.globalAlpha *= e.a; if (o.pop && o.pop !== 1) { X.translate(x, y); X.scale(o.pop, o.pop); X.translate(-x, -y); }
    if (d) fillPill(x, y + e.y + d, w, h, o.lip || tone(o.ground, 0.32)); fillPill(x, yy, w, h, o.fill); if (o.part > 0) { X.save(); pillPath(x, yy, w, h); X.clip(); { const q = Math.max(h, w * o.part); fillPill(x - w / 2 + w * o.part - q / 2, yy, q, h, o.part_); } X.restore(); }
    const price = o.price ? String(o.price) : '', full = px => wide(o.word, px) + (o.coin ? px * 1.5 : 0) + (price ? px * 0.9 + px * 1.5 + wide(price, px) : 0); let px = o.px || z(21); const max = w - h * 0.7; if (full(px) > max) px *= max / full(px); let l = x - full(px) / 2;
    if (o.coin) { Uni.chip(l + px * 0.55, yy, px * 0.56, 0.25); l += px * 1.5; } T(o.word, l, yy, px, o.ink, 1, 'left'); if (price) { l += wide(o.word, px) + px * 0.9; Uni.chip(l + px * 0.55, yy, px * 0.56, 0.25); T(price, l + px * 1.5, yy, px, o.ink, 1, 'left'); } X.restore(); void U; if (act) hit(id, x, y, w, h + 8, act);
  }
  /** A round button with one word under it. */
  function round(id, x, y, r, o, act, i = 1) {
    const e = o.e || at(i), down = pr[id] ? clamp(pr[id].v, 0, 1) : 0, d = LIP() * 0.8, yy = y + e.y + down * d * 0.8; X.save(); X.globalAlpha *= e.a; X.fillStyle = o.lip || tone(o.ground, 0.42); disc(x, y + e.y + d, r); X.fillStyle = o.fill || tone(o.ground, 0.2); disc(x, yy, r); o.art(x, yy); if (o.word) T(o.word, x, y + r + 21 * u() + e.y, z(14), o.ink || say3(o.ground)); X.restore(); hit(id, x, y + (o.word ? 10 * u() : 0), r * 2 + 10, r * 2 + (o.word ? 34 * u() : 10), act);
  }
  /** The way into a run: the white dot with the play sign, always at the same place. */
  const PR = () => 47 * u(), dockY = () => V.H - V.bottom - PR() - 30 * u(), sideX = () => Math.min(V.W * 0.33, 150 * u());
  function playDot(x, y, r, ground, e, t = V.t) { X.save(); X.globalAlpha *= e.a; y += e.y; if (!calm) for (let i = 0; i < 2; i++) { const v = (t * 0.42 + i / 2) % 1, a = X.globalAlpha; X.strokeStyle = WHITE; X.globalAlpha = a * 0.45 * (1 - v); ring(x, y, r + v * 15 * u(), 3); X.globalAlpha = a; } X.fillStyle = tone(ground, 0.32); disc(x, y + LIP(), r); X.fillStyle = WHITE; disc(x, y, r); glyph(x, y, r, 1, INK); X.restore(); if (api.debug && inn) note('dot', 'start', x - r, y - r, r * 2, r * 2, 1); }
  /** A coin and a number to the right of it. */
  function purse(x, y, n, px, c, a = 1) { if (a <= 0.004) return; X.save(); X.globalAlpha *= Math.min(1, a); Uni.chip(x, y, px * 0.56, 0.25); X.restore(); T(String(n), x + px * 1.0, y, px, c, a, 'left'); }
  function pursed(right, y, n, px, c, a) { purse(right - wide(String(n), px) - px * 1.0, y, n, px, c, a); }

  // ---------- easy, medium, hard: the same pill at home and in the top scores, so it travels between them ----------
  const MODE = Object.keys(MODES), barH = () => 42 * u(), swAt = v => v === 'home' ? (S.runs ? { y: homeL().sw } : null) : v === 'scores' ? { y: scoresL().sw } : null;
  /** A pill with a few words. The white thumb lies under the chosen one. Used for the modes and in the shop. */
  function choose(X0, y, w, h, names, i, st, ground, al, dt, tapOn, ids, draw) {
    const n = names.length, ws = Array.isArray(st.ws) ? st.ws : names.map(() => 1), sum = ws.reduce((a, b) => a + b, 0), xs = []; let l = X0 - w / 2; for (const q of ws) { const c = w * q / sum; xs.push({ x: l + c / 2, w: c }); l += c; } const want = xs[i];
    if (st.x === undefined || st.W !== V.W) Object.assign(st, { x: want.x, w: want.w, v: 0, W: V.W }); const k = calm ? 1 : 1 - Math.exp(-dt * 18); st.x = lerp(st.x, want.x, k); st.w = lerp(st.w, want.w, k);
    X.save(); X.globalAlpha *= al; fillPill(X0, y, w, h, tone(ground, 0.22)); const g = 4 * u(); fillPill(st.x, y, st.w - g * 2, h - g * 2, WHITE); const px = Math.min(...names.map((s, j) => s ? size(s, z(15), xs[j].w - 20 * u()) : 99));
    names.forEach((s, j) => { const on_ = Math.abs(st.x - xs[j].x) < xs[j].w / 2; held(ids + j, xs[j].x, y, () => { if (s) T(s, xs[j].x, y, px, on_ ? INK : say3(tone(ground, 0.22))); if (draw) draw(j, xs[j], on_, px); }); if (tapOn) hit(ids + j, xs[j].x, y, xs[j].w, Math.max(48, h), () => tapOn(j)); }); X.restore(); void n;
  }
  const swS = {};
  function modeSwitch(dt) {
    const a = swAt(cur), b = prev && swAt(prev); if (!a && !(b && tt < 0.25)) { sw0 = null; return; } let y, al = 1; const home = a && cur === 'home';
    if (a) { const q = clamp((tt - 0.02) / 0.4, 0, 1); if (sw0 != null) y = lerp(sw0, a.y, calm ? ease(q) : spring(q)); else { inn = true; const e = at(home ? 2 : 1); y = a.y + e.y; al = e.a; } } else { const q = ease(tt / 0.2); y = b.y + q * 22; al = 1 - q; }
    if (a) inn = true; choose(V.W / 2, y, Math.min(V.W - M() * 2, 300 * u()), barH(), MODE.map(m => MODES[m].name), MODE.indexOf(S.mode), swS, col(), al, dt, a && (j => { const m = MODE[j]; if (S.mode === m) return; bestA = { m: S.mode, d: Math.sign(j - MODE.indexOf(S.mode)), t: 0 }; S.mode = m; keep(); Snd.fx('slide'); buzz('tick'); }), 'mode');
  }
  /** Title and the way back. */
  function header(s, c, keepOff = 0) { const e = at(0), x = M() + backR() * 2 + 14 * u(), max = V.W - x - M() - keepOff; if (s) T(s, x + (inn ? (1 - e.k) * -22 : 0), head(), size(s, 28 * u(), max), c, e.a, 'left'); hit('back', M() + backR(), head(), backR() * 2 + 12, backR() * 2 + 12, () => api.back()); }

  // ---------- the shop: one thing at a time, as large as it goes. Swipe to the next ----------
  const CAST = ['dot', ...PKEYS], who = k => k === 'dot' ? { name: 'Dot', say: 'Just you', cost: 0 } : PALS[k], me = () => S.pal || 'dot', pbg = k => k === 'dot' ? col() : Pal.bg(k);
  const LAND = ['plain', ...PLKEYS], spot = k => k === 'plain' ? { name: 'Colours', cost: 0 } : PLACES[k], lbg = k => k === 'plain' ? col() : k === 'space' ? DUSK : Uni.look(k).bg, world = k => k === 'plain' ? null : k;
  const LISTS = { pal: CAST, place: LAND, magnet: ['magnet'] }, TABS = ['pal', 'place', 'magnet'], MAGBG = '#8b55f2', bgOf = (t, k) => t === 'pal' ? pbg(k) : t === 'place' ? lbg(k) : MAGBG;
  const magCost = () => TOOLS.magnet.cost[S.magnet] || 0, magCan = () => magCost() > 0 && magCost() <= S.coins;
  const owns = (t, k) => t === 'magnet' ? !magCost() : k === 'dot' || k === 'plain' || (t === 'pal' ? S.pals : S.places).includes(k), thing = (t, k) => t === 'pal' ? who(k) : t === 'place' ? spot(k) : { name: 'Magnet', cost: magCost() }, best = () => Game.shop().filter(q => q.of <= S.coins).pop() || null; // best: the finest thing you can have now
  const at_ = { pal: 0, place: 0, magnet: 0 }, lead = { pal: 0, place: 0, magnet: 0 }, now_ = () => LISTS[tab][clamp(Math.round(at_[tab]), 0, LISTS[tab].length - 1)]; // at_: where the row stands, lead: where it is going
  /** The colour of the shop between two pages. */
  function shopBg() { const L = LISTS[tab], x = clamp(at_[tab], 0, L.length - 1), i = Math.floor(x), f = x - i, a = bgOf(tab, L[i]), c = f > 0.001 ? mix(a, bgOf(tab, L[i + 1]), f) : a; return tabT < 0.25 && tabC ? mix(tabC, c, ease(tabT / 0.25)) : c; }
  /** Opens the shop at one thing. */
  function show(t, k) { tab = t; const i = Math.max(0, LISTS[t].indexOf(k)); at_[t] = lead[t] = i; tabT = 9; restT = 0; gotT = 9; demo = 0; shown = null; go('pals'); }
  function enter() { const b = best(); if (b) show(b.t, b.k); else if (magCan()) show('magnet', 'magnet'); else show('pal', me()); }
  /** Pays. The number of coins runs down and gold flies from x, y. */
  function pay(n, x, y) { S.coins -= n; for (let i = 0; i < 20; i++) { const a = hash(i + S.coins) * TAU, v = (180 + 320 * hash(i * 3 + 1)) * u(); spill.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 280 * u(), t: 0, r: (8 + 5 * hash(i + 7)) * u(), a: hash(i) * 6 }); } Snd.fx('unlock'); buzz('big'); }
  function spilled(dt) { spill = spill.filter(q => q.t < 1.5 && q.y < V.H + 40); for (const q of spill) { q.t += dt; q.vy += 1100 * u() * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (!calm) Uni.chip(q.x, q.y, q.r, q.a + q.t * 9); } }
  const myCoins = () => Math.round(cash);
  /** A small picture of every place, made once from the real world: drawing all of them in every frame would be too much for a phone. Only made between two frames, because it borrows the screen. */
  const thumbs = new Map(), TH = 0.66, tid = k => [k, V.W, V.H].join(); function shoot(k) {
    const D = Math.min(2, V.D); if (!world(k) || thumbs.has(tid(k))) return; const w = V.W * TH, h = V.H * TH, c = document.createElement('canvas'); c.width = Math.round(w * D); c.height = Math.round(h * D); X.save(); X.setTransform(D * TH, 0, 0, D * TH, 0, 0); X.globalAlpha = 1; X.beginPath(); X.rect(0, 0, V.W, V.H); X.clip(); Uni.back(k, col(), 2, ghost()); X.restore(); c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height, 0, 0, c.width, c.height); if (thumbs.size > 9) thumbs.clear(); thumbs.set(tid(k), c);
  }
  /** A place in a round window. */
  function globe(k, x, y, r, live, rim = 6) {
    if (r < 2) return; X.fillStyle = WHITE; disc(x, y, r + rim * u() * Math.min(1, r / 40)); X.save(); X.beginPath(); X.arc(x, y, r, 0, TAU); X.clip();
    if (!world(k)) { const n = COLS.length, v = live && !calm ? V.t * 0.35 : 0, f = v % 1, o = Math.floor(v); for (let i = n; i >= 0; i--) { X.fillStyle = COLS[((o - i) % n + n) % n]; disc(x, y, r * (i + f) / n * 1.18); } } // every wave a new colour runs over the old one
    else { const c = thumbs.get(tid(k)), s = 2 * r / Math.min(V.W, V.H); if (c && !live) { const q = s / (c.width / V.W); X.drawImage(c, x - c.width * q / 2, y - c.height * q / 2, c.width * q, c.height * q); } else { X.translate(x, y); X.scale(s, s); X.translate(-V.W / 2, -V.H / 2); Uni.back(k, col(), V.t, ghost()); } }
    X.restore();
  }
  const shopL = () => { const U = u(), H = V.H, y = dockY() + 8 * U, sw = head() + backR() + 34 * U, o = { sw, pill: y, dots: y - 62 * U }; o.say = o.dots - 38 * U; o.name = o.say - 50 * U; o.top = sw + 34 * U; o.bot = o.name - 44 * U; o.cy = (o.top + o.bot) / 2; o.r = Math.min(V.W * 0.25, (o.bot - o.top) * 0.27); return o; };
  const signOf = k => k === 'dot' ? null : PALS[k].start; // what a character starts with, as the sign you know from the run
  function gift(s, x, y, r) { if (TOOLS[s]) Uni.toolSign(s, x, y, r * 0.9, null, null, WHITE); else if (ORBS[s]) orbDisc(s, x, y, r * 0.86, 2.5 * u()); else { X.fillStyle = WHITE; disc(x, y, r); T('?', x, y, r * 1.25, INK); } }
  const DEMO = 1.7; // seconds of rest before a character shows what it does
  function pals(dt) {
    const L = shopL(), U = u(), W = V.W, m = M(), list = LISTS[tab], n = list.length; if (inn) { tabT += dt; gotT += dt; restT += dt; }
    if (inn && !(swipe && swipe.on)) { const d = lead[tab] - at_[tab]; at_[tab] = Math.abs(d) < 0.002 || calm ? lead[tab] : at_[tab] + d * (1 - Math.exp(-dt * 13)); } const pos = at_[tab], k = now_(), P = thing(tab, k), mine = owns(tab, k), can = !mine && P.cost <= S.coins, bg = shopBg(), c = say3(bg), off = Math.min(1, Math.abs(pos - Math.round(pos)) * 2.6), still = Math.abs(pos - lead[tab]) < 0.02 && !(swipe && swipe.on), e = at(0.6), eT = tabT < 1 ? clamp(tabT / 0.3, 0, 1) : 1, zin = (inn ? 0.75 + 0.25 * e.k : e.k) * (calm ? 1 : 0.8 + 0.2 * spring(eT)), a0 = e.a * clamp(eT * 2, 0, 1);
    if (inn && k !== shown) { shown = k; restT = 0; demo = 0; } if (!still || gotT < 1.4) restT = Math.min(restT, 0.2);
    // what it does: it shrinks to the size it has in a run, and the run begins
    if (inn && tab === 'pal' && k !== 'dot' && !calm) { if (!demo && restT > DEMO && restT < 50) { demo = 1; demoT = 0; Demo.stop(); } if (demo) { demoT += dt; if (!still) { demo = 0; restT = 99; } } } const len = demo === 1 ? demoLen : 0, small = demo ? ease(clamp(demoT / 0.35, 0, 1)) * (1 - ease(clamp((demoT - len + 0.35) / 0.35, 0, 1))) : 0; let D = null;
    if (demo && inn) { D = scene('pal', k, L.top - 6 * U, L.bot + 14 * U, null, bg, demoT > 0.3 ? dt : 0, small > 0.97 ? 1 : 0); demoLen = D.end + 0.3; if (demoT > len && demoT > 1) { demo = 0; restT = 99; } }
    for (let i = Math.max(0, Math.floor(pos - 1)); i <= Math.min(n - 1, Math.ceil(pos + 1)); i++) {
      const d = i - pos, ad = Math.min(1, Math.abs(d)), q = list[i], isK = q === k, jump = isK && gotT < 1 && !calm ? Math.sin(clamp((gotT - 0.2) / 0.55, 0, 1) * Math.PI) : 0, bob = calm || tab === 'place' ? 0 : Math.sin(V.t * 1.9 + i) * 5 * U * (1 - ad), hop = can && isK && !calm ? Math.max(0, Math.sin(V.t * 5)) * 9 * U * (Math.sin(V.t * 1.25) > 0 ? 1 : 0) : 0; let x = W / 2 + d * W * 0.6, y = L.cy + ad * 16 * U + e.y + bob - hop - jump * 34 * U, r = L.r * lerp(1, 0.42, ad) * zin * (1 + jump * 0.14);
      if (isK && small > 0) { const g = D && D.g; if (small > 0.97) continue; const mid = (L.top + L.bot + 8 * U) / 2; if (g) { x = lerp(x, W / 2 + (g.p.x - W / 2) * Demo.ZOOM, small); y = lerp(y, mid + (g.p.y - mid) * Demo.ZOOM, small); } r = lerp(r, 10.5 * Demo.ZOOM, small); }
      X.save(); X.globalAlpha *= a0 * (1 - ad * 0.25); held(isK ? 'try' : i < pos ? 'prev' : 'next1', x, y, () => {
        if (tab === 'pal') { X.fillStyle = tone(bg, 0.16); if (small < 0.5) { X.beginPath(); X.ellipse(x, L.cy + L.r * 1.52 * lerp(1, 0.6, ad) + e.y, r * (1.2 - hop / (60 * U)), r * 0.16, 0, 0, TAU); X.fill(); } Pal.draw(q, x, y, r / BODY, { t: V.t + i, lx: isK ? Math.sin(V.t * 0.9) * 0.8 : -Math.sign(d) * 0.9, ly: isK ? Math.cos(V.t * 0.7) * 0.4 : 0, eyes: 1, mood: jump > 0.1 ? 'win' : '' }); }
        else if (tab === 'place') { const R = r * 1.42; globe(q, x, y, R, isK && still && inn); if (isK && still && inn && tt > 0.5) { X.save(); X.beginPath(); X.arc(x, y, R, 0, TAU); X.clip(); scene('place', q, y - R, y + R, world(q), bg, dt, 1, 0, R / (Math.min(V.W * 0.5, 230 * U))); X.restore(); } }
        else { Uni.toolSign('magnet', x, y, r * 1.15, null, null, WHITE); if (!calm) for (let j = 0; j < 7; j++) { const v = (V.t * 0.5 + j / 7) % 1, a = j * 2.4 + 0.5, R = lerp(L.r * 2.1, L.r * 0.9, v * v); X.globalAlpha = a0 * clamp(v * 5, 0, 1) * clamp((1 - v) * 6, 0, 1); Uni.chip(x + Math.cos(a) * R, y + Math.sin(a) * R * 0.95, 9 * U, V.t * 3 + j); } } }); X.restore();
      if (isK && tab === 'pal' && still) hit('try', W / 2, L.cy, W * 0.52, (L.bot - L.top), () => { if (!demo && k !== 'dot') { tap(); restT = DEMO + 0.01; } }); else if (!isK) hit(i < pos ? 'prev' : 'next1', i < pos ? W * 0.1 : W * 0.9, L.cy, W * 0.2, L.bot - L.top, () => step_(i < pos ? -1 : 1));
    }
    // the name, one line, where you are in the row
    const at2 = at(1.2), aw = at2.a * (1 - off) * clamp(eT * 2, 0, 1), px = size(P.name, 58 * U, W - m * 2), ys = L.say + at2.y; T(P.name, W / 2, L.name + at2.y, px, c, aw);
    if (tab === 'pal') { const s = who(k).say, sg = signOf(k), p = size(s, z(18), W - m * 2 - (sg ? 44 * U : 0)), w = wide(s, p) + (sg ? 42 * U : 0); if (sg) { X.save(); X.globalAlpha *= aw; gift(sg, W / 2 - w / 2 + 15 * U, ys, 15 * U); X.restore(); } T(s, W / 2 + w / 2, ys, p, c, aw, 'right'); }
    else if (tab === 'place') T(mine ? 'Yours' : 'A new world to play in', W / 2, ys, size('A new world to play in', z(18), W - m * 2), c, aw); else T('Pulls coins for ' + TOOLS.magnet.d[S.magnet] + ' seconds', W / 2, ys, size('Pulls coins for 10 seconds', z(18), W - m * 2), c, aw);
    X.save(); X.globalAlpha *= at2.a; if (n > 1) { const g = 15 * U, x0 = W / 2 - (n - 1) * g / 2; list.forEach((q, i) => { const f = clamp(1 - Math.abs(i - pos), 0, 1), has = owns(tab, q), get = !has && thing(tab, q).cost <= S.coins; X.save(); X.globalAlpha *= has || get || f > 0.5 ? 1 : 0.42; fillPill(x0 + i * g, L.dots, lerp(7, 7, f) * U, 7 * U * (1 + f * 0.7), get && f < 0.5 ? (near(bg, GOLD) ? INK : GOLD) : c); X.restore(); }); }
    else for (let i = 0; i < 5; i++) { const on_ = i <= S.magnet, q = i === S.magnet && gotT < 0.6 ? spring(gotT / 0.45) : 1, x = W / 2 + (i - 2) * 26 * U; X.fillStyle = tone(bg, 0.35); disc(x, L.dots, 8 * U); if (on_) { X.fillStyle = GOLD; disc(x, L.dots, 8 * U * Math.max(0, q)); } } X.restore();
    deal(k, P, mine, can, bg, L); header('', c); pursed(W - m, head(), myCoins(), z(20), c, at(0.6).a);
    // characters, places, the magnet. A coin on a word: something waits there
    const eS = at(1), sw = Math.min(W - m * 2, 330 * U), wait_ = t => tab !== t && (t === 'magnet' ? magCan() : Game.shop().some(o => o.t === t && o.of <= S.coins)); tabS.ws = [1.55, 1.1, 0.62];
    choose(W / 2, L.sw + eS.y, sw, 44 * U, ['Characters', 'Places', ''], TABS.indexOf(tab), tabS, bg, eS.a, dt, j => { const t = TABS[j]; if (t === tab) return; tabC = shopBg(); tab = t; tabT = 0; gotT = 9; demo = 0; shown = null; Snd.fx('slide'); buzz('tick'); }, 'tab', (j, q) => { if (j === 2) Uni.toolSign('magnet', q.x, L.sw + eS.y, 11 * U, null, null, WHITE); if (wait_(TABS[j])) Uni.chip(q.x + q.w / 2 - 12 * U, L.sw + eS.y - 15 * U, 6.5 * U, 0.25); });
    if (gotT < 0.5 && !calm) { const F = Math.hypot(W / 2, L.pill) + 20, a = F * ease(gotT / 0.2), b = F * ease((gotT - 0.16) / 0.32); X.fillStyle = GOLD; X.beginPath(); X.arc(W / 2, L.pill, a, 0, TAU); if (b > 0) X.arc(W / 2, L.pill, b, 0, TAU, true); X.fill(); } // the gold you paid runs over the page and opens it
  }
  const step_ = d => { const L = LISTS[tab], i = clamp(Math.round(lead[tab]) + d, 0, L.length - 1); if (i === lead[tab]) return; lead[tab] = i; gotT = 9; Snd.fx('slide'); buzz('tick'); };
  /** The one button of the shop: play, get it, or how far it still is. */
  function deal(k, P, mine, can, bg, L) {
    const U = u(), W = V.W, w = Math.min(W - M() * 2, 320 * U), h = 66 * U, left = P.cost - S.coins, mag = tab === 'magnet', o = { ground: bg, px: z(22) }, light = near(bg, GOLD), beat = can && !calm ? 1 + 0.02 * Math.sin(V.t * 6) : 1;
    if (mine) Object.assign(o, { word: mag ? 'As strong as it gets' : 'Play', fill: mag ? tone(bg, 0.2) : WHITE, ink: mag ? WHITE : INK, flat: mag, px: mag ? z(17) : z(24) }); else if (can) Object.assign(o, { word: mag ? '+1 second' : 'Get ' + P.name, price: P.cost, fill: light ? WHITE : GOLD, ink: INK, pop: beat }); else Object.assign(o, { word: left + ' more', coin: 1, fill: tone(bg, 0.26), part: S.coins / P.cost, part_: tone(bg, 0.5), ink: say3(tone(bg, 0.32)), flat: 1 });
    pill('get', W / 2, L.pill, w, h, o, () => {
      if (mine) { if (mag) return; if (tab === 'pal') S.pal = k === 'dot' ? null : k; else S.place = world(k); keep(); buzz('soft'); Game.start(W / 2, L.pill, { skip: 1 }); if (cur !== 'play') go('play'); }
      else if (can) { if (mag) S.magnet++; else if (tab === 'pal') { S.pals.push(k); S.pal = k; } else { S.places.push(k); S.place = k; } pay(P.cost, W / 2, L.cy); keep(); gotT = 0; demo = 0; restT = 0; } else { Snd.fx('back'); buzz('tick'); } }, 1.8);
  }
  /** The scene that shows how something works: the real game, played by a painted finger. s: smaller, for a window. */
  function scene(kind, k, y0, y1, key, bg, dt, a, hand = 1, s = 1) {
    const cy = (y0 + y1) / 2, box = s === 1 ? { y0, y1 } : { y0: cy - (y1 - y0) / 2 / s, y1: cy + (y1 - y0) / 2 / s }, D = Demo.play(kind, k, box, dt), g = D.g, L = Uni.look(key), end = clamp((D.end - D.t) * 5, 0, 1) * clamp(D.t * 5, 0, 1), Z = Demo.ZOOM * s; if (a <= 0) return D; X.save(); X.translate(V.W / 2, cy); X.scale(Z, Z); X.translate(-V.W / 2, -cy); X.globalAlpha *= a; Uni.under(g, key, V.t, dt); for (const o of g.tools) Uni.tool(o, V.t); for (const o of g.orbs) Uni.orb(o, V.t); Uni.mate(g, V.t, dt); X.globalAlpha = 1; Uni.danger(g, key, V.t, L, null); Uni.you(g, key, V.t, L, { pop: 0, born: 1, dt }); Uni.over(g, key, V.t, dt); X.restore(); X.globalAlpha = 1;
    if (hand) { const fy = cy + (g.p.y - cy) * Z + 42, big = g.on.giant > 0 ? 22 : 0; X.save(); X.globalAlpha = 0.95 * a * end; finger(V.W / 2 + (g.p.x - V.W / 2) * Z + 10, fy + big, 0.85, WHITE, INK, g.v > 60 ? 1 : 0); X.restore(); } return D;
  }
  /** Back and forth on the page of an orb. */
  function steps(y, c, a, act) { [['prev', -1], ['next1', 1]].forEach(([id, d], i) => { const x = V.W - M() - 9 * u() - (1 - i) * 52 * u(); X.save(); X.globalAlpha *= a; held(id, x, y, () => icon(d < 0 ? 'left' : 'right', x, y, 14 * u(), c)); X.restore(); hit(id, x, y, 52, 64, () => act(d)); }); }
  /** A world over the whole page, moved a little so that the moon and the lighthouse stay away from the words. */
  function backdrop(key) { const L = look(key); X.fillStyle = L.bg || col(); X.fillRect(0, 0, V.W, V.H); X.save(); if (key === 'beam') X.scale(1.36, 1.36); Uni.back(key, col(), V.t, ghost()); X.restore(); }
  // ---------- the practice: big words on the field, under all danger ----------
  function lesson(g) {
    const L = g.les, f = field(), n = L.n, q = LESSONS[Math.min(n, 3)]; if (n < 0 || n > 3) return; const y = Math.max(V.top + 118 * u(), V.H * 0.19), max = V.W - M() * 2, good = L.done > 0, bad = L.oops > 0, s = good ? ['Good', 'Nice', 'Lovely', 'Yes'][n] : bad ? 'Ouch' : q.say, sub = good ? '' : bad ? 'Stay away from black' : q.sub, k = calm ? 1 : spring(clamp((good ? 1 - L.done : bad ? 1.6 - L.oops : L.t) / 0.3, 0, 1)), px = size(q.say, 54 * u(), max);
    X.save(); X.translate(V.W / 2, y); X.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k); T(s, 0, 0, px, f.ink, clamp(k * 1.5, 0, 1)); X.restore(); if (sub) T(sub, V.W / 2, y + px * 0.5 + 24 * u(), size(sub, z(17), max), f.small, clamp(k, 0, 1));
    if (q.of > 1) for (let i = 0; i < q.of; i++) { const x = V.W / 2 + (i - (q.of - 1) / 2) * 30 * u(), yy = y + px * 0.5 + 62 * u(); X.fillStyle = X.strokeStyle = f.ink; if (i < L.got) { disc(x, yy, 10 * u()); X.strokeStyle = f.bg; X.lineCap = X.lineJoin = 'round'; X.lineWidth = 3; X.beginPath(); X.moveTo(x - 4.5 * u(), yy); X.lineTo(x - 1 * u(), yy + 3.6 * u()); X.lineTo(x + 4.8 * u(), yy - 3.6 * u()); X.stroke(); } else ring(x, yy, 8.6 * u(), 2.8); }
  }

  // ---------- home ----------
  function homeL() {
    const W = V.W, U = u(), first = !S.runs, px = Math.min(size('Drift', 400, W * 0.8), V.H * 0.16), title = head() + backR() + 12 * U + px * 0.42, best_ = title + px * 0.5 + 24 * U, dock = dockY(), sw = first ? 0 : dock - PR() - 54 * U, hi = first ? title + px * 0.5 : best_ + 20 * U, lo = first ? dock - PR() - 20 * U : sw - barH() / 2 - 8 * U;
    const r = Math.min(W * 0.23, (lo - hi) * 0.25); return { px, title, best: best_, dock, sw, hi, lo, r, cx: W / 2, cy: lerp(hi, lo, 0.535) };
  }
  /** Slow darts that swim past behind you. Nothing touches you here. */
  function flock(L, t, leave) {
    const out = [], q = calm ? 0 : 1; for (let i = 0; i < 4; i++) {
      const r = (7 + hash(i + 2) * 6) * u(), v = (20 + hash(i + 9) * 16) * u() * q, dir = i % 2 ? -1 : 1, span = V.W + r * 14, s = ((t * v + ((i * 0.38 + 0.12) % 1) * span) % span) - r * 7, tilt = (hash(i + 17) - 0.5) * 0.1, y0 = lerp(L.hi + r * 1.5, L.lo - r * 1.5, i / 3);
      const at_ = p => { let y = y0 + tilt * (p - V.W / 2); const x = dir > 0 ? p : V.W - p, dx = (x - L.cx) / (L.r * 2.6), dy = y - L.cy, need = L.r * 1.8 + r + 12 * u(); if (Math.abs(dy) < need) y += (Math.sign(dy || 1) * need - dy) * Math.exp(-dx * dx * 1.6); return { x, y }; }, A = at_(s), B = at_(s + 3);
      out.push({ x: A.x + dir * leave * V.W * 1.2, y: clamp(A.y, L.hi + r + 8 * u(), L.lo - r), a: Math.atan2(B.y - A.y, B.x - A.x), r });
    } return out;
  }
  /** Where you stand at home, and how you breathe. */
  function heroAt() { const L = homeL(), q = calm ? 0 : 1; return { x: L.cx + Math.sin(V.t * 0.7) * 8 * u() * q, y: L.cy + Math.sin(V.t * 1.6) * 6 * u() * q, r: L.r * (1 + 0.02 * q * Math.sin(V.t * 3.2)) }; }
  /** A bag, and three orbs: the signs of the two round buttons. */
  function bag(x, y, s, c, back) { X.save(); X.translate(x, y); X.scale(s, s); X.strokeStyle = c; X.lineWidth = 0.2; X.lineCap = 'butt'; X.beginPath(); X.arc(0, -0.36, 0.36, Math.PI, 0); X.stroke(); X.fillStyle = c; X.beginPath(); X.moveTo(-0.74, -0.4); X.lineTo(0.74, -0.4); X.lineTo(0.86, 0.66); X.arcTo(0.88, 0.88, 0.66, 0.88, 0.2); X.lineTo(-0.66, 0.88); X.arcTo(-0.88, 0.88, -0.86, 0.66, 0.2); X.closePath(); X.fill(); X.strokeStyle = back; X.lineWidth = 0.15; X.beginPath(); X.arc(0, 0.02, 0.32, 0, Math.PI); X.stroke(); X.restore(); }
  function trio(x, y, s) { for (const [f, a, b, r] of [['yellow', 0, -0.44, 0.4], ['blue', -0.5, 0.4, 0.4], ['pink', 0.5, 0.4, 0.36]]) orbBody(f, x + a * s, y + b * s, r * s, famC(f), 2 * u()); }
  function home(dt) {
    const L = homeL(), U = u(), c = col(), W = V.W, first = !S.runs, w = wide('Drift', L.px), e0 = at(0), m = M(), leave = cur === 'play';
    if (cur === 'home' || prev === 'home') { X.save(); X.globalAlpha = inn ? clamp(tt * 4, 0, 1) : leave ? 1 : e0.a; for (const d of flock(L, V.t, inn ? 0 : leave ? ease(tt / 0.4) : 0)) dart(d.x, d.y, d.a, d.r, INK); X.restore(); }
    if (api.debug && inn) T('Drift', W / 2, L.title, L.px, WHITE, 0.01); const dbg = api.debug; api.debug = false; [...'Drift'].forEach((ch, i) => { const e = at(i * 0.8, L.px * 0.55), lx = W / 2 - w / 2 + wide('Drift'.slice(0, i + 1), L.px) - wide(ch, L.px); T(ch, lx, L.title + e.y, L.px, WHITE, e.a, 'left'); }); api.debug = dbg;
    hit('start', W / 2, V.H / 2, W, V.H, null, { down: 1 });
    // you, as large as life. On the way into a run theDot carries you to your place
    if (!leave || inn) { const h = heroAt(), e = at(1), r = h.r * (inn ? 0.6 + 0.4 * e.k : e.k), q = calm ? 0 : V.t; X.save(); X.globalAlpha *= e.a; X.fillStyle = tone(c, 0.16); X.beginPath(); X.ellipse(L.cx, L.cy + L.r * 1.72, r * 1.15, r * 0.15, 0, 0, TAU); X.fill(); Pal.draw(me(), h.x, h.y + e.y, r / BODY, { t: q, eyes: 1, lx: Math.sin(q * 0.8), ly: Math.cos(q * 0.63) * 0.6 }); X.restore(); if (inn) Object.assign(dot, { x: h.x, y: h.y, r: h.r }); }
    playDot(W / 2, L.dock, PR(), c, at(2)); if (first) return;
    { const b = bestOf(S.mode), num = (m, a, dx) => { const s = bestOf(m) ? 'Best ' + bestOf(m) : 'No score yet'; T(s, W / 2 + dx, L.best + e0.y, z(17), WHITE, a * e0.a); }, q = ease(bestA.t / 0.28); if (bestA.m && q < 1) num(bestA.m, 1 - q * 1.6, -bestA.d * q * 40); held('scores', W / 2, L.best, () => num(S.mode, q, bestA.d * (1 - q) * 40)); void b; hit('scores', W / 2, L.best, 190 * U, 44, () => { tap(); go('scores'); }); }
    { const e = at(1), y = head() + e.y; X.save(); X.globalAlpha *= e.a; held('settings', m + 14 * U, y, () => icon('settings', m + 14 * U, y, 13 * U, WHITE)); X.restore(); hit('settings', m + 14 * U, head(), 56, 56, () => { tap(); go('settings'); }); const n = String(myCoins()), p = z(20); held('coins', W - m - 40 * U, y, () => pursed(W - m, y, n, p, WHITE, e.a)); hit('coins', W - m - (wide(n, p) + p * 1.6) / 2, head(), wide(n, p) + p * 1.6 + 16, 52, () => { tap(); enter(); }); }
    const x = sideX(), r = 31 * U, b = best(), g = b ? 'Get ' + thing(b.t, b.k).name : magCan() ? 'Get magnet' : ''; round('pals', W / 2 - x, L.dock, r, { ground: c, word: 'Shop', art: (a, y) => bag(a, y - 1 * U, 15 * U, WHITE, tone(c, 0.2)) }, () => { tap(); enter(); }, 2.6); round('orbs', W / 2 + x, L.dock, r, { ground: c, word: 'Orbs', art: (a, y) => trio(a, y, 19 * U) }, () => { tap(); go('orbs'); }, 3);
    if (g) { const e = at(3.4), p = z(13), w = wide(g, p) + 22 * U, hop = calm ? 0 : Math.max(0, Math.sin(V.t * 5)) * 4 * U * (Math.sin(V.t * 1.25) > 0 ? 1 : 0), X0 = Math.max(m * 0.5 + w / 2, W / 2 - x), y = L.dock - r - 15 * U - hop + e.y, f = near(c, GOLD) ? WHITE : GOLD; X.save(); X.globalAlpha *= e.a; X.fillStyle = f; X.beginPath(); X.moveTo(W / 2 - x - 6 * U, y + 10 * U); X.lineTo(W / 2 - x + 6 * U, y + 10 * U); X.lineTo(W / 2 - x, y + 19 * U); X.fill(); fillPill(X0, y, w, 25 * U, f); T(g, X0, y, p, INK); X.restore(); }
    if (S.fresh) { const e = at(3.4), X0 = W / 2 + x + r * 0.72, y = L.dock - r * 0.8 + e.y; X.save(); X.globalAlpha *= e.a; fillPill(X0, y, 40 * U, 22 * U, WHITE); T('New', X0, y, z(12), INK); X.restore(); }
  }

  // ---------- play: a pause button, and lessons without words ----------
  function field() { const key = Game.now ? Game.now() : null, L = look(key); return { key, bg: L.bg || col(), ink: L.bg ? (contrast(L.ink || WHITE, L.bg) >= 2.4 ? L.ink || WHITE : on(L.bg)) : WHITE, small: L.bg ? (contrast(L.ink || WHITE, L.bg) >= 4.5 ? L.ink || WHITE : on(L.bg)) : on(col()), you: L.you || WHITE }; }
  const pauseAt = () => ({ x: V.W - 34, y: V.top + 34 });
  function finger(x, y, s, c, back, down) { X.save(); X.translate(x, y); X.rotate(-0.32); X.scale(s * (1 - down * 0.05), s * (1 - down * 0.05)); X.fillStyle = c; X.strokeStyle = back; X.lineWidth = 3; X.lineJoin = 'round'; X.beginPath(); X.moveTo(-9, 3); X.arc(0, 0, 9, Math.PI, 0); X.lineTo(9, 27); X.quadraticCurveTo(34, 29, 34, 41); X.lineTo(31, 62); X.quadraticCurveTo(29, 74, 17, 74); X.lineTo(2, 74); X.quadraticCurveTo(-6, 74, -11, 66); X.lineTo(-25, 46); X.quadraticCurveTo(-28, 38, -20, 36); X.quadraticCurveTo(-15, 36, -9, 43); X.closePath(); X.fill(); X.stroke(); X.restore(); }
  let coinG = null, coinN = 0, coinT = 9;
  function play(dt) {
    const g = Game.g; if (!g && inn) return; const p = pauseAt(), f = g ? field() : { ink: WHITE, small: WHITE, bg: col() }, e = at(1), show = inn && !(g && g.over); if (show) { X.save(); X.globalAlpha = 0.8 * e.a; X.fillStyle = f.ink; held('pause', p.x, p.y, () => { X.beginPath(); X.roundRect(p.x - 8.5, p.y - 9.5, 6, 19, 2.4); X.roundRect(p.x + 2.5, p.y - 9.5, 6, 19, 2.4); X.fill(); }); X.restore(); hit('pause', p.x, p.y, 60, 60, () => { Snd.fx('tap'); buzz('tick'); Game.pause(); if (cur === 'play') go('pause'); }); }
    if (!g || !inn || g.over) return;
    if (g.les) { const px = z(16), w = wide('Skip', px), x = M(); X.save(); X.globalAlpha = 0.85 * e.a; held('skip', x + w / 2, p.y, () => T('Skip', x, p.y, px, f.small, 1, 'left')); X.restore(); hit('skip', x + w / 2, p.y, w + 36, 56, () => { tap(); Game.skip(); }); }
    else { if (coinG !== g) { coinG = g; coinN = g.coins; coinT = 9; } if (coinN !== g.coins) { coinN = g.coins; coinT = 0; } coinT += dt; const px = z(17), b = calm ? 1 : 1 + 0.22 * Math.max(0, 1 - coinT / 0.18); X.save(); X.translate(M() + px * 0.6, p.y); X.scale(b, b); purse(0, 0, g.coins, px, f.small, e.a * (g.coins ? 1 : 0.6)); X.restore(); }
    if (taught.g !== g) taught = { g, d: 0, x: g.p.x, y: g.p.y, hide: 0, t: 0 }; taught.t += dt; taught.d += Math.hypot(g.p.x - taught.x, g.p.y - taught.y); taught.x = g.p.x; taught.y = g.p.y; if (taught.d > 130) taught.hide = Math.min(1, taught.hide + dt * 4);
    const a = !g.les || g.les.n > 0 ? 0 : clamp((taught.t - 0.35) * 4, 0, 1) * (1 - taught.hide);
    if (a > 0) { const q = (V.t * 0.62) % 1, s = Math.sin(V.t * 2.3), sx = Math.min(76, V.W * 0.2) * s, r = 10.5, x = g.p.x + sx, y = g.p.y; void q; X.save(); X.globalAlpha = a; X.lineCap = 'round'; X.strokeStyle = f.ink; X.globalAlpha = a * 0.35; X.setLineDash([2, 9]); X.lineWidth = 3; const R = Math.min(76, V.W * 0.2); X.beginPath(); X.moveTo(g.p.x - R, y); X.lineTo(g.p.x + R, y); X.stroke(); X.setLineDash([]); X.globalAlpha = a * 0.55; X.fillStyle = f.ink; disc(x, y, r); X.globalAlpha = a; finger(x + 8, Math.min(y + 40, V.H - 86), 0.95, WHITE, INK, 1); X.restore(); }
    const want = !g.les && g.orbs.length > 1 && S.orbs === 0 && g.taken === 0; hint = clamp(hint + (want ? dt * 4 : -dt * 6), 0, 1); if (hint > 0.01 && g.orbs.length) { const y0 = Math.min(...g.orbs.map(o => o.y)), y = y0 - 78 > V.top + 74 ? y0 - 78 : Math.max(...g.orbs.map(o => o.y)) + 96, px = z(20); T('Take one', V.W / 2, y + (calm ? 0 : Math.sin(V.t * 5) * 3 + (1 - spring(hint)) * 14), px, f.ink, hint); }
  }

  // ---------- pause ----------
  function pauseL() { const U = u(), px = Math.min(size('Paused', 400, V.W * 0.74), V.H * 0.12), title = head() + backR() + 20 * U + px * 0.42, row = V.H - V.bottom - 78 * U, hi = title + px * 0.5, lo = row - 40 * U; return { px, title, row, r: Math.min(V.W * 0.21, (lo - hi) * 0.27), y: (hi + lo) / 2 }; }
  function pause() {
    const L = pauseL(), W = V.W, U = u(), e = at(0, L.px * 0.5), c = col(); T('Paused', W / 2, L.title + e.y, L.px, WHITE, e.a); hit('resume', W / 2, L.y, W, L.r * 3.4, () => { tap(); go('count'); });
    const gap = Math.min((W - M()) / 4, 100 * U), btn = (id, i, s, art, act, a = 1) => round(id, W / 2 + (i - 1.5) * gap, L.row, 30 * U, { ground: c, word: s, art: (x, y) => { X.save(); X.globalAlpha *= a; art(x, y); X.restore(); } }, act, 1.4 + i * 0.4);
    btn('restart', 0, 'Restart', (x, y) => icon('again', x, y, 12 * U, WHITE), () => { tap(); Game.restart(); if (cur !== 'play') go('play'); }); btn('quit', 1, 'Home', (x, y) => icon('home', x, y, 12 * U, WHITE), () => { Snd.fx('back'); buzz('tick'); Game.quit(); if (cur !== 'home') go('home'); });
    [['music', 'Music'], ['sound', 'Sound']].forEach(([id, s], i) => btn('q' + id, 2 + i, s, (x, y) => speaker(id, x, y, 12 * U, WHITE, tone(c, 0.2), S[id]), () => flip(id), lerp(0.6, 1, clamp(knob(id), 0, 1))));
  }
  function speaker(id, x, y, s, c, back, yes) { icon(id, x, y, s, c); const K = knob(id); if (K < 0.98) { const q = 1 - K, a = s * 1.2; X.lineCap = 'butt'; for (const [w, cc] of [[9 * s / 12, back], [LINE * s / 12, c]]) { X.strokeStyle = cc; X.lineWidth = w; X.beginPath(); X.moveTo(x - a, y - a * 0.86); X.lineTo(x - a + a * 2 * q, y - a * 0.86 + a * 1.72 * q); X.stroke(); } } void yes; }
  const knob = id => { if (knobs[id] === undefined) knobs[id] = { v: S[id] ? 1 : 0, s: 0 }; return knobs[id].v; };
  function flip(id) { S[id] = !S[id]; keep(); Snd.fx('toggle', S[id]); buzz(id === 'buzz' ? 'chain' : 'tick'); }

  // ---------- 3, 2, 1 ----------
  const STEP = 0.62;
  function counting(dt) {
    const g = Game.g; if (!g) return; const f = field(), t0 = count; if (inn) count += dt; const n = Math.floor(count / STEP), q = (count % STEP) / STEP; if (inn && (t0 === 0 || Math.floor(t0 / STEP) !== n)) { Snd.fx('count', 3 - n); buzz(n < 3 ? 'tick' : 'soft'); }
    if (inn && n >= 3) { count = 0; Game.resume(); if (cur !== 'play') go('play'); return; } if (!inn) return;
    const y = g.p.y > V.H * 0.2 && g.p.y < V.H * 0.58 ? V.H * 0.76 : V.H * 0.4, px = Math.min(V.W * 0.56, V.H * 0.3), k = calm ? 1 : 0.55 + 0.45 * spring(q * 2.4); X.save(); X.translate(V.W / 2, y); X.scale(k, k); T(String(3 - n), 0, 0, px, f.ink, clamp(q * 8, 0, 1) * clamp((1 - q) * 5, 0, 1)); X.restore();
    X.strokeStyle = f.you; X.lineCap = 'round'; const left = 1 - count / (STEP * 3); X.globalAlpha = ease(tt / 0.4); ring(g.p.x, g.p.y, lerp(60, 30, ease(count / 0.5)), 5, -Math.PI / 2, -Math.PI / 2 + TAU * left); X.globalAlpha = 1;
  }

  // ---------- settings ----------
  function toggle(id, s, y, h, c, i) {
    const k = say3(c), m = M(), e = at(i), w = 92 * u(), th = 52 * u(), x = V.W - m - w / 2, v = knob(id), yy = y + e.y; X.save(); X.globalAlpha *= e.a; T(s, m, yy, size('Vibration', 46 * u(), V.W - m * 2 - w - 20), k, 1, 'left');
    held('t' + id, x, yy, () => { X.strokeStyle = k; X.lineWidth = 3.5; pillPath(x, yy, w - 3.5, th - 3.5); X.stroke(); if (v > 0.01) { X.save(); pillPath(x, yy, w - 1, th - 1); X.clip(); X.fillStyle = k; disc(x + (w - th) / 2, yy, Math.max(0, v) * w); X.restore(); } const kx = x + (clamp(v, -0.05, 1.05) - 0.5) * (w - th), kr = lerp(th / 2 - 12 * u(), th / 2 - 6.5 * u(), clamp(v, 0, 1)); X.fillStyle = v > 0.5 ? other(k) : k; disc(kx, yy, kr); }); X.restore(); hit('t' + id, V.W / 2, y, V.W - m, h, () => flip(id));
  }
  function settings(dt) {
    const c = col(), U = u(), W = V.W, m = M(), top = head() + backR() + 20 * U, ey = V.H - V.bottom - 34 * U, hy = ey - 74 * U, bot = hy - 50 * U, row = Math.min((bot - top) / 3, 130 * U), y0 = top + (bot - top - row * 3) * 0.42; header('Settings', WHITE);
    [['music', 'Music'], ['sound', 'Sound'], ['buzz', 'Vibration']].forEach(([id, s], i) => toggle(id, s, y0 + row * (i + 0.5), row, c, 1 + i * 0.8));
    pill('how', W / 2, hy, Math.min(W - m * 2, 320 * U), 66 * U, { ground: c, word: 'How to play', fill: WHITE, ink: INK }, () => { tap(); Game.start(last.x, last.y, { lesson: true }); if (cur !== 'play') go('play'); }, 3);
    // erase: quiet, and only on the second tap
    if (inn) { erase = Math.max(0, erase - dt); erased = Math.max(0, erased - dt); } const s = erased > 0 ? 'All erased' : erase > 0 ? 'Tap again to erase' : 'Erase everything', p = z(15), hot = erase > 0;
    pill('erase', W / 2, ey, wide('Tap again to erase', p) + 44 * U, 36 * U, { ground: c, word: s, px: p, flat: 1, fill: hot ? tone(c, 0.25) : c, part: hot ? erase / 3.2 : 0, part_: tone(c, 0.5), ink: WHITE }, () => { if (erased > 0) return; if (erase > 0) { erase = 0; erased = 2.4; Object.assign(S, { runs: 0, orbs: 0, use: {}, fresh: null, scores: { easy: [], medium: [], hard: [] }, taught: false, school: false, coins: 0, pals: [], pal: null, places: [], place: null, magnet: 0, met: {} }); keep(); Snd.fx('toggle', false); buzz('soft'); } else { erase = 3.2; tap(); } }, 3.6);
  }

  const ghost = () => ({ p: { x: V.W / 2, y: V.H / 2 }, on: {}, full: {}, t: V.t, darts: [], walls: [], booms: [], stars: [], orbs: [], trail: [], twin: null, shield: 0, grace: 0, mult: 1, used: {}, ev: [] });

  // ---------- top scores ----------
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], date = d => { const a = new Date(d), n = new Date(); return a.getFullYear() === n.getFullYear() ? a.getDate() + ' ' + MON[a.getMonth()] : MON[a.getMonth()] + ' ' + a.getFullYear(); };
  const scoresL = () => { const y = head() + backR() + 34 * u(); return { sw: y, top: y + barH() / 2 + 14 * u() }; };
  /** The best one as large as it goes, the others as a quiet list. */
  function scores() {
    const m = M(), U = u(), W = V.W, list = S.scores[S.mode], top = scoresL().top, bot = V.H - V.bottom - m * 0.7, q = calm ? 1 : ease(bestA.t / 0.3), sh = bestA.t < 0.3 && bestA.m ? bestA.d * (1 - q) * 46 : 0, e = at(1.6); header('Top scores', WHITE);
    if (!list.length) { const c = col(), y = dockY(), cy = (top + y - PR()) / 2 - 20 * U, r = Math.min(W * 0.2, (y - PR() - top) * 0.2); X.save(); X.globalAlpha *= e.a; Pal.draw(me(), W / 2 + sh, cy, r / BODY * e.k, { t: V.t, eyes: 1, ly: 0.8 }); T('No score yet', W / 2 + sh, cy + r * 1.7 + 30 * U, size('No score yet', 34 * U, W - m * 2), WHITE); X.restore(); playDot(W / 2, y, PR(), c, at(2.4)); hit('first', W / 2, (top + V.H) / 2, W, V.H - top, null, { down: 1 }); return; }
    const rest = bot - top, bh = clamp(rest * 0.3, 96 * U, 230 * U), row = clamp((rest - bh) / 9, 26, 56 * U), b = list[0], s = String(b.s), px = Math.min(size(s, 400, W - m * 2), bh * 0.62), cy = top + bh * 0.46; T(s, W / 2 + sh, cy + e.y, px, WHITE, e.a); if (b.d) T(date(b.d), W / 2 + sh, cy + px * 0.5 + 16 * U + e.y, z(15), WHITE, e.a);
    const w = Math.min(W - m * 2, 330 * U), l = W / 2 - w / 2; list.slice(1).forEach((o, i) => { const e = at(2 + i * 0.25), y = top + bh + row * (i + 0.5) + e.y, p = Math.min(z(20), row * 0.62), ps = Math.max(13, Math.min(z(15), row * 0.5)); T(String(i + 2), l, y, ps, WHITE, e.a * 0.8, 'left'); T(String(o.s), l + 44 * U + sh, y, p, WHITE, e.a, 'left'); if (o.d) T(date(o.d), l + w, y, ps, WHITE, e.a * 0.8, 'right'); });
  }

  // ---------- the collection ----------
  const EAT = { yellow: 'Eat', blue: 'Calm', pink: 'Fight' }, NIGHT = '#2c2275';
  function cells() { const U = u(), top = head() + backR() + 10 * U, h = (V.H - V.bottom - 8 * U - top) / 3, pw = Math.min(V.W - M(), 460 * U) / 3; return KEYS.map(k => { const j = FAMS.indexOf(ORBS[k].fam), i = KEYS.filter(o => ORBS[o].fam === ORBS[k].fam).indexOf(k), a = 48 * U, lab = 34 * U, r = Math.min((h - a - lab - 8 * U) / 2.5, pw * 0.3, 60 * U); return { k, j, x: V.W / 2 + (i - 1) * pw, y: top + h * j + a + (h - a - lab) / 2, r, label: r * 1.3 + 15 * U, word: top + h * j + 26 * U, py: top + h * j + a, ph: h - a, pw }; }); }
  /** Three rows, one for each kind of orb. In colour it is yours, a quiet one waits, the next one says how far it is. */
  function orbs(dt) {
    if (det && det.o >= 1 && !det.close) { detail(dt); return; } // the collection is fully covered
    if (det && det.close && det.o <= dt / 0.3) det = null;
    const C = cells(), n = KEYS.filter(have).length, nx = KEYS.find(k => !have(k)), dim = mix(NIGHT, WHITE, 0.12); header('Orbs', WHITE, 90 * u()); { const e = at(0.6); T(n + ' of ' + KEYS.length, V.W - M(), head(), z(17), WHITE, e.a, 'right'); }
    FAMS.forEach((f, i) => { const e = at(0.6 + i * 0.8), y = C.find(q => q.j === i).word; T(EAT[f], V.W / 2, y + e.y, 25 * u(), f === 'blue' ? '#8fa2ff' : f === 'pink' ? '#ff7fae' : famC(f), e.a); });
    C.forEach((q, i) => { const e = at(1.2 + i * 0.25), ok = have(q.k), y = q.y + (calm ? 0 : Math.sin(V.t * 1.6 + i * 1.3) * 2.5 * u() * (ok ? 1 : 0)), r = q.r * (inn ? 0.4 + 0.6 * e.k : e.k), px = z(14), f = ORBS[q.k].fam; X.save(); X.globalAlpha *= e.a;
      if (ok) { held('o' + i, q.x, y, () => { if (!(det && det.k === q.k && det.o > 0)) orbDisc(q.k, q.x, y, r, 4 * u()); T(ORBS[q.k].name, q.x, q.y + q.label, px, WHITE); }); hit('o' + i, q.x, q.py + q.ph / 2, q.pw, q.ph, () => open(q.k, q)); }
      else if (q.k === nx) { const left = ORBS[q.k].need - S.orbs, from = Math.max(0, ...KEYS.filter(have).map(k => ORBS[k].need)), p = clamp((S.orbs - from) / Math.max(1, ORBS[q.k].need - from), 0, 1), s = left + ' to go', R = r * 1.22; X.lineCap = 'round'; X.strokeStyle = dim; ring(q.x, y, R, 6 * u()); if (p > 0.01) { X.strokeStyle = famC(f); ring(q.x, y, R, 6 * u(), -Math.PI / 2, -Math.PI / 2 + TAU * p); } Uni.sign(q.k, q.x, y, r * 0.55, mix(famC(f), NIGHT, 0.25), NIGHT); T(s, q.x, q.y + q.label, size(s, px, q.pw - 8), WHITE); }
      else { orbBody(f, q.x, y, r * 0.86, dim); Uni.sign(q.k, q.x, y, r * 0.44, mix(NIGHT, WHITE, 0.32), dim); }
      X.restore(); });
    if (det) detail(dt);
  }
  function open(k, q, dir = 0) { const old = det && det.o > 0 ? det : null; Snd.fx(old ? 'slide' : 'tap'); buzz('tick'); const c = old ? q : cells()[KEYS.indexOf(k)]; det = { k, x: c.x, y: c.y, r: old ? 0 : c.r, o: 0, t: 0, dir, under: old ? old.k : null, close: 0 }; }
  function detail(dt) {
    const D = det, W = V.W, H = V.H, m = M(); if (inn) D.t += dt; if (D.close) { D.o -= dt / 0.3; if (D.o <= 0) { det = null; return; } } else D.o = Math.min(1, D.o + dt / 0.48); if (inn) hits = [];
    const cell = cells()[KEYS.indexOf(D.k)], ox = D.close ? cell.x : D.x, oy = D.close ? cell.y : D.y, r0 = D.close ? cell.r : D.r, k = D.close ? 1 - ease(1 - D.o) : ease(D.o), far = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy)) + 10, back = backdrop;
    X.save(); if (D.under && D.o < 1 && !D.close) { back(D.under); } X.beginPath(); X.arc(ox, oy, lerp(r0, far, k), 0, TAU); X.clip(); back(D.k);
    const L = look(D.k), bg = L.bg || col(), big = L.ink && contrast(L.ink, bg) >= 2.9 ? L.ink : say3(bg), O = ORBS[D.k], U = u(), top = head() + backR(), ps = z(20), said = lines(O.say, ps, W - m * 2), lh = ps * 1.28, name = size(O.name, 92 * U, W - m * 2 - 112 * U), ny = top + 20 * U + 92 * U * 0.42, sy = ny + 92 * U * 0.42 + 28 * U, fh = 42 * U, py = V.H - V.bottom - 24 * U - fh / 2, y0 = sy + lh * (said.length - 0.5) + 12 * U, y1 = py - fh / 2 - 8 * U;
    const s = i => D.close ? { a: clamp(D.o * 2 - 1, 0, 1), k: 1, y: 0 } : (v => ({ a: clamp(v * 2, 0, 1), k: calm ? 1 : spring(v), y: calm ? 0 : (1 - spring(v)) * 24 }))(clamp((D.t - 0.08 - i * 0.045) / 0.3, 0, 1));
    if (inn && !D.close && k > 0.5) scene('orb', D.k, y0, y1, O.d ? D.k : null, bg, dt, clamp(D.t * 3 - 0.6, 0, 1));
    let e = s(1); T(O.name, m - name * 0.05, ny + e.y, name, big, e.a, 'left'); e = s(2); said.forEach((v, i) => T(v, m, sy + lh * i + e.y, ps, big, e.a, 'left'));
    // what kind of orb it is
    e = s(3); { const c = orbInk(D.k), p = z(18), w = wide(EAT[O.fam], p) + 66 * U; X.save(); X.globalAlpha *= e.a; fillPill(W / 2, py + e.y, w, 42 * U, c.bg); Uni.sign(D.k, W / 2 - w / 2 + 26 * U, py + e.y, 11 * U, c.c, c.bg); T(EAT[O.fam], W / 2 - w / 2 + 46 * U, py + e.y, p, c.c, 1, 'left'); X.restore(); }
    // to the neighbours
    const A = KEYS.filter(have), i = A.indexOf(D.k); if (A.length > 1 && inn && !D.close) steps(ny + 92 * U * 0.1, big, s(2.5).a, d => open(A[(i + d + A.length) % A.length], { x: d < 0 ? 0 : W, y: ny, r: 0 }, d));
    X.restore(); if (D.close && D.o < 0.4) { X.save(); X.globalAlpha *= 1 - D.o / 0.4; orbDisc(D.k, cell.x, cell.y, cell.r, 4 * u()); X.restore(); }
    if (inn && !D.close) hit('back', m + backR(), head(), backR() * 2 + 12, backR() * 2 + 12, () => api.back());
  }
  const nextTo = d => { const A = KEYS.filter(have), i = A.indexOf(det.k); if (A.length > 1) open(A[(i + d + A.length) % A.length], { x: d < 0 ? 0 : V.W, y: V.H * 0.35, r: 0 }, d); };

  // ---------- the end of a run: a poster of how it ended ----------
  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'), th = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
  const CAP = 0.72, BODY = Pal.BALL || 0.86; // CAP: height of a figure, BODY: the white circle inside what Pal.draw calls r
  /** The poster keeps the colour of the field. In a light universe white would be lost, so there your own colour floods it. */
  function ground(key, c) { const L = look(key); if (!L.bg) return { bg: c, bad: INK }; const g = lum(L.bg) > 0.5 ? L.you : L.bg; return { bg: key === 'space' ? DUSK : lum(g) < 0.012 ? c : g, bad: lum(L.bg) < 0.045 ? L.bad : INK }; }
  /** Figures set by the eye: equal air between the shapes, round and slanted sides closer. Everything in units of the size. */
  const SIDE_L = { 0: 0.013, 3: 0.004, 4: 0.02, 6: 0.013, 8: 0.01, 9: 0.013 }, SIDE_R = { 0: 0.013, 3: 0.01, 5: 0.01, 6: 0.013, 7: 0.006, 8: 0.01, 9: 0.013 };
  const figures = s => once('fig' + s, () => { X.font = face(200); X.textAlign = 'left'; X.textBaseline = 'alphabetic'; let e = 0; const list = [...s].map((ch, i) => { const m = X.measureText(ch), l = -m.actualBoundingBoxLeft / 200, r = m.actualBoundingBoxRight / 200, x = e + (i ? 0.034 - (SIDE_R[s[i - 1]] || 0) : 0) - l - (SIDE_L[ch] || 0); e = x + r; return { ch, x }; }); return { list, w: e - (SIDE_R[s[s.length - 1]] || 0) }; });
  // ---------- under the poster: the coins of this run, the nearest thing they bring, and play ----------
  const nameOf = G => G.t === 'orb' || G.t === 'news' ? ORBS[G.k].name : thing(G.t, G.k).name;
  /** The one thing to show: what you can have now, a new orb, what your coins bring next, or the next orb. */
  function wish(R) {
    const orb = R.rows.find(G => G.t === 'orb'), had = Math.max(0, S.coins - R.coins); let b = R.rows.find(G => G.t === 'pal' || G.t === 'place'); if (!b && magCost()) b = { t: 'magnet', k: 'magnet', of: magCost(), v: Math.min(S.coins, magCost()), from: Math.min(had, magCost()), ready: magCan() };
    if (b && b.ready) return { ...b, act: 'Get ' + nameOf(b) }; if (R.news) return { t: 'news', k: R.news, act: 'See ' + ORBS[R.news].name, of: 1, v: 1, from: 1, ready: true }; return b || orb || null;
  }
  const FLY = 0.42, flies = R => calm ? 0 : Math.min(14, R.coins || 0), flyAt = i => 0.95 + i * 0.045;
  /** How much of the coins has landed, 0..1. */
  const landed = t => { const n = flies(over.R); if (!n) return 1; let k = 0; for (let i = 0; i < n; i++) if (t >= flyAt(i) + FLY) k++; if (inn && k > (over.landed || 0)) { over.landed = k; Snd.fx('coin', k); buzz('tick'); } return k / n; };
  function flight(t, x0, y0, x, y) { if (!inn) return; const n = flies(over.R); for (let i = 0; i < n; i++) { const q = (t - flyAt(i)) / FLY; if (q <= 0 || q >= 1) continue; const k = q * q * (3 - 2 * q), a = hash(i + 3) - 0.5; Uni.chip(lerp(x0, x, k), lerp(y0, y, k) - Math.sin(k * Math.PI) * (92 + a * 50) * u(), (10 - k * 2) * u(), q * 9 + i); } }
  /** A thing you want, as a round picture. */
  function portrait(G, x, y, r) {
    if (r < 2) return; if (G.t === 'place') return globe(G.k, x, y, r, false, 0); X.fillStyle = G.t === 'pal' ? Pal.bg(G.k) : G.t === 'magnet' ? MAGBG : NIGHT; disc(x, y, r); X.save(); X.beginPath(); X.arc(x, y, r, 0, TAU); X.clip();
    if (G.t === 'pal') Pal.draw(G.k, x, y + r * 0.08, r * 0.86, { t: V.t, lx: 0.6, ly: -0.3 }); else if (G.t === 'magnet') Uni.toolSign('magnet', x, y, r * 0.5, null, null, WHITE); else orbDisc(G.k, x, y, r * 0.56, 3 * u()); X.restore();
  }
  const seeIt = G => { tap(); Game.quit(); if (G.t === 'news' || G.t === 'orb') { go('orbs'); if (have(G.k)) open(G.k, cells()[KEYS.indexOf(G.k)]); } else show(G.t, G.k); };
  function bottom(L, t, come) {
    const G = over.w, R = over.R, W = V.W, U = u(), c = over.bg, k = say3(c), y = L.dock, x = sideX(), lx = W / 2 - x, rx = W / 2 + x, lab = 53 * U; playDot(W / 2, y, PR(), c, come(0.62), V.t);
    const part = landed(t), n = R.coins || 0; let gy = y - 6 * U;
    if (n) { const e = come(0.68), q = clamp((t - 0.7) / 0.45, 0, 1), s = '+' + Math.round(n * (calm ? 1 : ease(q))), bump = calm ? 1 : 1 + 0.16 * Math.sin(q * Math.PI); X.save(); X.globalAlpha *= e.a; Uni.chip(rx, gy + e.y, 25 * U * bump, calm ? 0.25 : 0.25 + (1 - ease(q)) * 9); T(s, rx, y + lab - 6 * U + e.y, size(s, 23 * U, x - PR() + 60 * U), k); X.restore(); }
    if (!G) return; const e = come(0.74), orb = G.t === 'orb', v = orb ? lerp(G.from, G.v, ease((t - 0.9) / 0.4)) : lerp(G.from, G.v, part), left = Math.max(0, Math.round(G.of - v)), full = clamp(v / G.of, 0, 1), ready = G.ready && full >= 1; if (ready && inn && !over.un) { over.un = 1; over.unT = t; if (G.t === 'news' || G.from < G.of) { Snd.fx('unlock'); buzz('chain'); } } const rt = ready ? t - (over.unT || 0) : 0, pop = ready ? (calm ? 1 : spring(rt / 0.4)) : 0;
    const hop = ready && !calm ? Math.max(0, Math.sin(V.t * 5)) * 5 * U * (Math.sin(V.t * 1.25) > 0 ? 1 : 0) : 0, r = 27 * U * (1 + 0.12 * pop) + (over.landed && part < 1 ? 1.5 * U : 0); gy += e.y - hop; X.save(); X.globalAlpha *= e.a; held('meet', lx, gy, () => { portrait(G, lx, gy, r); X.lineCap = 'round'; X.strokeStyle = tone(c, 0.3); ring(lx, gy, r + 6 * U, 6 * U); X.strokeStyle = near(c, GOLD) ? WHITE : GOLD; if (full > 0.005) ring(lx, gy, r + 6 * U, 6 * U, -Math.PI / 2, -Math.PI / 2 + TAU * full); });
    const s = ready ? (G.t === 'news' ? 'New orb' : nameOf(G)) : left + ' to ' + (G.t === 'magnet' ? 'Magnet' : nameOf(G)); T(s, lx, y + lab - 4 * U + e.y, size(s, z(15), lx * 2 - 12), k); X.restore();
    if (n && !orb && G.t !== 'news') flight(t, rx, y - 6 * U, lx, y - 6 * U);
    if (ready) { hit('meet', lx, gy, r * 2.6, r * 2.6, () => seeIt(G)); const gold = G.t !== 'news' && !near(c, GOLD); pill('get', W / 2, L.pill, Math.min(W - L.m * 2, 270 * U), 56 * U, { ground: c, word: G.act, price: G.t === 'news' ? 0 : G.of, fill: gold ? GOLD : WHITE, ink: INK, px: z(20), e: { a: clamp(pop * 2, 0, 1) * (inn ? 1 : e.a), y: 0 }, pop: Math.max(0.01, pop) }, () => seeIt(G)); }
  }
  /** Room for two pills just above play one day: watch to go on, and double coins. Give this their height and everything above moves up. */
  const LATER = 0;
  /** How far each struck character reaches above and below its circle, so that it never lies on the score. */
  const REACH = { zip: [1.75, 1.1], lull: [1.3, 1.2], kit: [1.45, 1.1], nib: [1.35, 1.55], tank: [1.1, 1.25], puff: [1.8, 1.7], wisp: [1.4, 1.8], mix: [1.65, 1.1] };
  function overL() {
    const R = over.R, K = over.K, W = V.W, H = V.H, key = [W, H, V.top, V.bottom, over.share].join(); if (over.L && over.L.key === key) return over.L;
    const m = M(), U = u(), s = String(R.score), lines = s.length > 4 ? [s.slice(0, -3), s.slice(-3)] : [s], o = { key, m, U, lines };
    // from the floor up
    const g = clamp((H - 568) / 300, 0, 1), top = V.top + (over.share ? m : 0), G = over.w; o.dock = dockY(); o.pill = o.dock - PR() - (52 + LATER) * U; o.info = over.share ? H - m - 40 * U : (G && G.ready ? o.pill - 40 * U : o.dock - PR() - (22 + LATER) * U);
    const best = K.best, inside = !best && K.k !== 'dart', w0 = W - m * 2, room = o.info - 24 * U - top, wide_ = Math.max(...lines.map(l => figures(l).w), lines.length > 1 ? figures('000').w : 0), lead = 0.115;
    let px = Math.min(w0 / wide_, room * (lines.length > 1 ? lerp(0.165, 0.2, g) : s.length < 2 ? 0.2 : 0.3) / CAP); o.px = px; o.sh = lines.length * px * CAP + (lines.length - 1) * px * lead; o.step = px * (CAP + lead);
    const pal = best && K.pal === 'zip' ? 0.7 : K.pal ? 0.84 : 1, [upK, dnK] = REACH[K.pal] || [1.02, 1], icons = top + (over.share ? 0 : m * 0.7 + 52 * U);
    o.base = o.info - (over.share ? 25 : 16) * U; // base: the foot of the last line of the score
    if (inside) { // the score is cut out of the black thing, and you are under it
      const wall = K.k === 'wall', pad = Math.min(38 * U, px * 0.3), h = o.sh + pad * 2, free = o.info - 26 * U - icons - h, R0 = wall ? Math.min(W * 0.33, free * 0.5) * pal : Math.min(W * 0.33 * pal, free * 0.56 * pal, (free + 4 * U) / (upK + dnK)), spare = Math.max(0, free - R0 * (wall ? 1.66 : 1.5)); o.R = R0;
      if (wall) { const s = K.px < K.gap ? 1 : -1; o.side = s; o.top = icons + spare * 0.45; o.bot = o.top + h; o.x = s > 0 ? Math.max(m + R0 * 1.14, W * 0.42) : Math.min(W - m - R0 * 1.14, W * 0.58); o.y = o.bot + R0 * 0.74; { const F = figures(lines[lines.length - 1]), n = F.list.length - 1; o.edge = m + px * (s > 0 ? (F.list[n].x + F.w) / 2 : F.list[1] ? F.list[1].x / 2 : F.w / 2); } o.base = o.bot - pad; }
      else { const s = K.px < K.x ? -1 : 1, t0 = icons + spare * 0.28; o.base = t0 + o.sh; o.x = W / 2 + s * Math.max(0, W / 2 - m - R0); o.y = Math.max(Math.min(o.base + 26 * U + R0 * upK + spare * 0.12, o.info - 14 * U - R0 * dnK), o.base + 12 * U + R0 * upK); o.bx = W / 2 - s * W * 0.12; o.br = Math.max(W * 0.76, o.sh + 90 * U); const a = Math.asin(clamp((o.x - o.bx) / o.br, -0.8, 0.8)); o.by = Math.max(o.y - R0 * 0.28 - Math.cos(a) * o.br, o.base + 34 * U - o.br); }
    } else {
      const zb = o.base - o.sh - (best ? 66 : 20) * U, zh = zb - top, a = best ? 0.9 : K.a, c = Math.cos(a), q = Math.sin(a), up = q < -0.3; let r = Math.min(W * 0.325, zh * (up ? 0.25 : 0.29)) * pal; if (best) r = Math.min(W * 0.27, zh * 0.3) * pal;
      o.R = r; o.x = best ? W / 2 : clamp(W / 2 + c * W * 0.17, r * 0.84, W - r * 0.84); o.y = best ? top + zh * 0.54 : up ? top + r + 14 * U + zh * 0.03 : clamp(top + zh * (0.56 + 0.16 * q), top + r, zb - r * dnK - 4 * U);
      if (!best && !up && Math.abs(c) > 0.8) o.y = Math.min(Math.max(o.y, icons + r * 0.2 + r), Math.max(top + r, zb - r * dnK - 4 * U)); let h = r * (best ? 0.16 : 0.66), hx, hy; // the head bites into you. Its tail leaves the page, or ends before the score
      for (let i = 0; i < 24; i++) { const d = r + h * (best ? 0.9 : 0.5); hx = o.x - c * d; hy = o.y - q * d; const ty = hy - q * h * 5.2, tx = hx - c * h * 5.2; if (hy + h < zb && (ty < zb || tx < -20 || tx > W + 20 ? (q >= 0 || hy + (tx < 0 ? hx / Math.max(0.01, c) * -q : (W - hx) / Math.max(0.01, -c) * -q) + h * 0.3 < zb || ty < zb) : false)) break; h *= 0.93; }
      o.h = h; o.hx0 = hx; o.hy0 = hy; o.a = a; o.zb = zb;
    }
    return over.L = o;
  }
  /** How far the camera has jumped: f 0..1, r the size of the dot, and where the dot is. */
  function jump(L, t) { const r0 = 10.5, q = clamp((t - 0.09) / 0.33, 0, 1), e = calm ? 1 : 1 - Math.pow(1 - q, 2.6), r = r0 * Math.pow(L.R / r0, e), f = (r - r0) / (L.R - r0); return { f, r, x: lerp(over.K.px, L.x, f), y: lerp(over.K.py, L.y, f), s: r / r0 }; }
  api.cam = t => { if (!over.R) opened(); if (!over.R) return null; const J = jump(overL(), t); return { ...J, px: over.K.px, py: over.K.py, bg: over.bg }; };
  function opened() { const R = Game.result, K = Game.hit; if (!R || !K) return; const g = ground(K.uni, K.col); over = { R, K: { ...K, best: R.isBest && K.was > 0 }, bg: g.bg, bad: g.bad, w: wish(R), n: 0 }; api.ground = g.bg; }
  /** You, the thing that hit you, and the bands of a new best. go: 0..1 while the page is left. */
  function scene2(L, t, gone) {
    const K = over.K, J = jump(L, t), W = V.W, band = i => COLS[(COLS.indexOf(K.col) + [2, 5, 3, 6][i]) % 7], land = t - 0.4, w = calm || land < 0 ? 0 : Math.exp(-land * 9) * Math.cos(land * 26), f = J.f, out = gone * W * 1.3, r = J.r;
    const you = (sx, sy, a) => { const r = J.r * (1 - gone); if (gone && (cur === 'play' || r < 1)) return; X.save(); // on the way into a run theDot carries it on
      X.translate(J.x, J.y); X.rotate(a); X.scale(sx, sy); X.rotate(-a); Pal.draw(K.pal || 'dot', 0, 0, r / BODY, { t: calm || over.share ? 0.8 : V.t, edge: 0, exact: 1, eyes: 1, on: K.best && t > 0.4 ? band(0) : over.bg, bad: over.bad, wake: 1, ly: K.best ? -0.25 : 0, mood: K.best ? 'win' : 'hit' }); X.restore(); };
    if (K.best) { const step = Math.max((L.zb + 4 * L.U - L.y - L.R) / 4, W * 0.1); for (let i = 3; i >= 0; i--) { const q = clamp((t - 0.34 - i * 0.05) / 0.32, 0, 1); if (q <= 0) continue; X.fillStyle = band(i); disc(J.x, J.y, (L.R + step * (i + 1)) * (calm ? 1 : spring(q)) * (1 - gone)); } }
    if (!K.best && K.k === 'blast') { X.fillStyle = over.bad; disc(lerp(K.x, L.bx, f), lerp(K.y, L.by, f) - out, lerp(K.R, L.br, f)); you(1 + 0.05 * w, 1 - 0.05 * w, 0); return; }
    if (!K.best && K.k === 'wall') { you(1 + 0.12 * f + 0.06 * w, 1 - 0.13 * f - 0.06 * w, 0); X.fillStyle = over.bad; const s = L.side, y0 = lerp(K.y - 9, L.top, f) - out, y1 = lerp(K.y + 9, L.bot, f) - out, e = lerp(s > 0 ? K.gap - K.gw / 2 : K.gap + K.gw / 2, L.edge, f), rr = Math.min((y1 - y0) / 2, lerp(9, 14 * u(), f)); X.beginPath(); if (s > 0) X.roundRect(-60, y0, e + 60, y1 - y0, rr); else X.roundRect(e, y0, W + 60 - e, y1 - y0, rr); X.fill(); return; }
    const c = Math.cos(L.a), q = Math.sin(L.a), a = L.a, h = lerp(K.r || 9, L.h, f), p = K.k === 'dart' ? 1 : f; you(1 - 0.05 * w, 1 + 0.05 * w, a);
    const x0 = K.best ? J.x - c * (r + h * 0.9) : lerp(K.x, L.hx0, f), y0 = K.best ? J.y - q * (r + h * 0.9) : lerp(K.y, L.hy0, f); X.globalAlpha *= p; dart(x0 - c * out, y0 - q * out, a, h, over.bad); 
  }
  function overS(dt) {
    if (inn && Game.result && over.R !== Game.result) opened(); const R = over.R; if (!R) return; const L = overL(), K = over.K, W = V.W, U = L.U, m = L.m, c = over.bg, k = on(c), t = calm ? 9 : over.share ? 9 : inn ? tt : 9, gone = inn ? 0 : ease(tt / 0.22), a0 = 1 - gone;
    const come = (t0, d = 0.26) => { const q = clamp((t - t0) / d, 0, 1); return { a: clamp(q * 3, 0, 1) * a0, k: spring(q), y: (1 - spring(q)) * 22 * U }; };
    X.save(); { const j = inn && t > 0.4 && t < 1 ? Math.exp(-(t - 0.4) * 10) * Math.cos((t - 0.4) * 60) * 7 : 0; X.translate(Math.cos(K.a) * j, Math.sin(K.a) * j); } scene2(L, t, gone); X.restore(); if (inn) { const J = jump(L, t); Object.assign(dot, { x: J.x, y: J.y, r: J.r }); Object.assign(seen, { c: WHITE, g: 0, i: INK }); }
    // the score comes up figure by figure
    let i = 0; L.lines.forEach((s, j) => { const y = L.base - (L.lines.length - 1 - j) * L.step, h = L.px * CAP, F = figures(s); X.save(); X.globalAlpha *= a0; X.beginPath(); X.rect(-20, y - h * 1.06, W + 40, h * 1.12); X.clip(); X.fillStyle = WHITE; X.font = face(L.px); X.textAlign = 'left'; X.textBaseline = 'alphabetic'; for (const d of F.list) { const q = clamp((t - 0.34 - i++ * 0.04) / 0.28, 0, 1); if (q > 0) X.fillText(d.ch, m + d.x * L.px, y + (1 - ease(q)) * h * 1.15); } X.restore(); if (api.debug) { note('text', s, m, y - h, F.w * L.px, h, 1); log[log.length - 1].px = L.px; log[log.length - 1].c = WHITE; } });
    if (inn && !over.share) { const n = clamp(Math.floor((t - 0.34) / 0.04) + 1, 0, i); if (n > over.n) { over.n = n; Snd.fx('score'); } if (t > 0.62 && !over.done) { over.done = 1; if (K.best) { Snd.fx('best'); buzz('big'); } } }
    if (K.best) { const q = calm ? 1 : spring((t - 0.56) / 0.36), p = 19 * U, w = wide('New best', p) + 34 * U; if (q > 0.01) { X.save(); X.globalAlpha *= a0; X.translate(m + w / 2, L.base - L.sh - 34 * U); X.scale(q, q); fillPill(0, 0, w, 38 * U, near(c, GOLD) ? WHITE : GOLD); T('New best', 0, 0, p, INK); X.restore(); } }
    if (over.share) return;
    if (inn) hits.unshift({ id: 'start', x: 0, y: 0, w: V.W, h: V.H, act: null, down: 1 });
    bottom(L, t, come);
    [['quit', 'home', m + 20 * U, 1], ['share', 'share', W - m - 20 * U, Game.canShare()]].forEach(([id, ic, x, yes]) => { if (!yes) return; const e = come(0.7); X.save(); X.globalAlpha *= e.a; held(id, x, head(), () => { X.fillStyle = tone(c, 0.24); disc(x, head(), 21 * U); icon(ic, x, head(), 11 * U, WHITE); }); X.restore(); hit(id, x, head(), backR() * 2 + 12, backR() * 2 + 12, id === 'quit' ? leave : () => { tap(); Game.share(); }); });
  }
  /** The same poster for sharing: no goals, only the end of the run, on a canvas of w x h points. */
  api.poster = (w, h, d) => {
    const R = Game.result; if (!R) return; if (over.R !== R) opened(); const keepL = over.L, i0 = inn; over.share = 1; over.L = null; inn = true; X.setTransform(d, 0, 0, d, 0, 0); X.globalAlpha = 1; X.fillStyle = over.bg; X.fillRect(0, 0, w, h);
    const D = { ...dot }, N = { ...seen }; overS(0); Object.assign(dot, D); Object.assign(seen, N); const m = M(), y = h - m - 13, c = on(over.bg); logoMark(m + 14, y, 14, INK, WHITE); T('Drift', m + 36, y, 24, c, 1, 'left'); over.share = 0; over.L = keepL; inn = i0;
  };
  const leave = () => { Snd.fx('back'); buzz('tick'); Game.quit(); if (cur !== 'home') go('home'); };

  // ---------- the dot: where it belongs on each screen ----------
  function dotAt(v, dt) {
    const B = { x: M() + backR(), y: head(), r: backR(), g: -1, id: 'back' }, g = Game.g;
    if (v === 'settings' || v === 'scores' || v === 'orbs' || v === 'pals') return { ...B, c: WHITE, i: INK };
    if (v === 'pause') { const L = pauseL(); return { x: V.W / 2, y: L.y, r: L.r * (calm ? 1 : 1 + 0.02 * Math.sin(V.t * 3)), g: 1, c: WHITE, i: INK, id: 'resume' }; }
    if (v === 'home' || v === 'over') return null; // there the dot is you: these screens keep `dot` up to date
    if ((v === 'play' || v === 'count') && g) return { x: g.p.x, y: g.p.y, r: 10.5, g: 0, c: field().you, i: INK, gone: 1 };
    return null;
  }
  function theDot(dt) {
    const d = dotAt(cur, dt); if (!d) return; const q = clamp((tt - (prev === 'play' && cur === 'over' ? wait + 0.12 : 0)) / 0.4, 0, 1), k = calm ? ease(q) : cur === 'play' || cur === 'count' || Math.abs(was.y - d.y) > V.H * 0.3 ? ease(q) : spring(q), born = !prev || (prev === 'play' && cur === 'over') || !started; if (d.gone && q >= 1) return; if (d.gone && (prev === 'home' || prev === 'over')) { Object.assign(dot, { x: d.x, y: d.y }); X.globalAlpha = 1; Pal.draw(me(), lerp(was.x, d.x, k), lerp(was.y, d.y, k), lerp(was.r, d.r, k) / BODY, { t: V.t, eyes: q < 0.8, exact: q > 0.8 }); return; } if (d.gone && !was.r) return;
    const x = born ? d.x : lerp(was.x, d.x, k), y = born ? d.y : lerp(was.y, d.y, k), r = Math.max(0, born ? d.r * k : lerp(was.r, d.r, k)), c = q >= 1 || born ? d.c : mix(was.c, d.c, ease(tt / 0.25)), g = born ? d.g : lerp(was.g, d.g, ease(q)), ink = q >= 1 || born ? d.i : mix(was.i || INK, d.i, ease(tt / 0.25)); Object.assign(dot, { x, y, r }); Object.assign(seen, { c: c[0] === '#' ? c : d.c, g, i: d.i });
    if (d.g === 1 && !calm && q >= 1) { X.strokeStyle = WHITE; for (let i = 0; i < 2; i++) { const v = (V.t * 0.42 + i / 2) % 1; X.globalAlpha = 0.5 * (1 - v) * clamp((tt - 0.4) * 3, 0, 1); ring(x, y, r + v * (cur === 'home' ? Math.min(30, r * 0.6) : 15 * u()), 3); } X.globalAlpha = 1; }
    held(d.id, x, y, () => { X.fillStyle = c; disc(x, y, r); glyph(x, y, r, g, ink); if (api.debug && d.g) note('dot', d.id, x - r, y - r, r * 2, r * 2, 1); });
  }

  // ---------- going from one screen to the next ----------
  const VIEW = { home, play, pause, count: counting, settings, scores, orbs, pals, over: overS }, same = v => v === 'home' || v === 'settings' || v === 'scores', paint = (v, a = 1) => { if (v === 'play' || v === 'count') return; X.globalAlpha = a * (v === 'pause' ? 0.9 : 1); X.fillStyle = v === 'orbs' ? NIGHT : v === 'pals' ? shopBg() : v === 'over' ? over.bg || col() : col(); X.fillRect(0, 0, V.W, V.H); X.globalAlpha = 1; };
  const reach = (x, y) => Math.hypot(Math.max(x, V.W - x), Math.max(y, V.H - y)) + 10;
  function go(v) {
    if (v === 'pause' && cur === 'count') { /* the count was interrupted */ } else if (v === cur && started) return; if (!VIEW[v]) return; Object.assign(was, { x: dot.x, y: dot.y, r: dot.r, c: seen.c, g: seen.g, i: seen.i });
    if (cur === 'play' && Game.g) Object.assign(was, { x: Game.g.p.x, y: Game.g.p.y, r: 10.5, c: field().you, g: 0, i: INK }); const y = prev && tt < 0.4 && swAt(cur) && sw0 != null ? sw0 : swAt(cur) ? swAt(cur).y : null; sw0 = started && y != null && swAt(v) ? y : null;
    if (v === 'pals') for (const k of PLKEYS) shoot(k); if (v === 'over' && Game.result) for (const G of Game.result.rows) if (G.t === 'place') shoot(G.k);
    colWas = colNow; prev = started ? cur : null; cur = v; tt = 0; from = { ...last }; hits = []; press = null; count = 0; erase = 0; if (v !== 'orbs') det = null; Demo.stop(); if (prev === 'home' && v !== 'play') Object.assign(was, { x: V.W / 2, y: dockY(), r: PR(), c: WHITE, g: 1, i: INK }); if (prev === 'over' && v !== 'play') Object.assign(was, { x: V.W / 2, y: dockY(), r: PR(), c: WHITE, g: 1, i: INK }); if (v === 'home') bestA = { m: null, d: 1, t: 9 };
    wait = prev && same(prev) && same(v) ? 0.09 : 0.03; hint = 0; if (v === 'over') over = {}; for (const id in knobs) knobs[id] = { v: S[id] ? 1 : 0, s: 0 };
  }
  function draw(dt) {
    started = true; inn = true; colNow = Game.col(); tt += dt; bestA.t += dt; hits = []; if (api.debug) log.length = 0; for (const id in pr) { const p = pr[id], n = Math.ceil(dt / 0.008), to = press && press.id === id && press.inside ? 1 : 0; for (let i = 0; i < n; i++) { p.s += ((to - p.v) * 1400 - p.s * 46) * dt / n; p.v += p.s * dt / n; } } for (const id of ['music', 'sound', 'buzz']) { knob(id); const p = knobs[id], n = Math.ceil(dt / 0.008); for (let i = 0; i < n; i++) { p.s += (((S[id] ? 1 : 0) - p.v) * 700 - p.s * 36) * dt / n; p.v += p.s * dt / n; } }
    X.save(); X.globalAlpha = 1; const moving = prev && tt < 0.46, solo = v => { inn = v === cur; VIEW[v](dt); inn = true; }, under = (v, a) => { inn = false; paint(v, a); inn = true; };
    if (moving) {
      const flat = same(prev) && same(cur), k = ease(tt / 0.44), r = reach(from.x, from.y) * k;
      if (cur === 'play' || cur === 'count') { // the field is below: open the cover
        if (prev === 'pause' && cur === 'count') { X.save(); X.beginPath(); X.rect(0, 0, V.W, V.H); X.arc(from.x, from.y, r, 0, TAU, true); X.clip(); under(prev); solo(prev); X.restore(); } else { if (prev !== 'home' && prev !== 'over') under(prev, 1 - ease(tt / 0.14)); solo(prev); }
      } else if (flat) { paint(cur); solo(prev); }
      else if (prev === 'play' && cur === 'over') { /* the lead floods the field with ink */ }
      else { if (prev !== 'play') { under(prev); solo(prev); } X.beginPath(); X.save(); X.arc(from.x, from.y, r, 0, TAU); X.clip(); paint(cur); X.restore(); }
    } else { paintNow(); if (tt > 0.6) prev = null; }
    if (moving && !(cur === 'play' || cur === 'count' || (same(prev) && same(cur)) || (prev === 'play' && cur === 'over'))) { X.save(); X.beginPath(); X.arc(from.x, from.y, reach(from.x, from.y) * ease(tt / 0.44), 0, TAU); X.clip(); solo(cur); X.restore(); } else solo(cur);
    inn = true; const late = moving && sw0 == null && !same(prev) && swAt(cur); X.save(); if (late) { X.beginPath(); X.arc(from.x, from.y, reach(from.x, from.y) * ease(tt / 0.44), 0, TAU); X.clip(); } modeSwitch(dt); X.restore(); if (!(cur === 'orbs' && det)) theDot(dt); else detDot(dt); spilled(dt); X.restore(); X.globalAlpha = 1; cash = Math.abs(S.coins - cash) < 1 || S.coins > cash ? S.coins : lerp(cash, S.coins, 1 - Math.exp(-dt * 7));
  }
  const paintNow = () => { if (cur !== 'over') paint(cur); };
  function detDot() { const d = dotAt('orbs', 0), L = look(det.k), k = clamp(det.o * 1.5, 0, 1), ink = say3(L.bg || col()); const c = mix(WHITE, ink, k); Object.assign(dot, { x: d.x, y: d.y, r: d.r }); held('back', d.x, d.y, () => { X.fillStyle = c; disc(d.x, d.y, d.r); glyph(d.x, d.y, d.r, -1, mix(INK, other(ink), k)); }); }

  // ---------- the finger ----------
  const find = (x, y) => { for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h; } return null; };
  function down(x, y) {
    last = { x, y }; const h = find(x, y); swipe = cur === 'pals' && Math.abs(y - shopL().sw) > 40 && y > head() + 30 ? { x, y, p: at_[tab], t: V.t } : cur === 'orbs' && det && !det.close ? { x, y } : null; if (!h) return cur !== 'play' && cur !== 'count'; // a finger laid down during 3, 2, 1 already steers
    if (h.down) { if (cur === 'over' && Game.endT !== undefined && Game.endT < (Game.result && (Game.result.isBest || (over.w && over.w.ready && over.w.from < over.w.of)) ? 1.1 : 0.6)) return true; if (cur === 'home' && prev && tt < 0.22) return true; buzz('soft'); Game.start(x, y); if (cur !== 'play') go('play'); return true; }
    if (!pr[h.id]) pr[h.id] = { v: 0, s: 0 }; press = { id: h.id, h, inside: true }; pr[h.id].v = Math.max(pr[h.id].v, 0.45); return true;
  }
  let swipe = null;
  function move(x, y) { last = { x, y }; if (press) { const h = press.h; press.inside = x >= h.x - 14 && x <= h.x + h.w + 14 && y >= h.y - 14 && y <= h.y + h.h + 14; } if (swipe && Math.abs(x - swipe.x) > (cur === 'pals' ? 9 : 24)) { press = null; swipe.on = 1; } if (swipe && swipe.on && cur === 'pals') { const n = LISTS[tab].length - 1; let q = swipe.p - (x - swipe.x) / (V.W * 0.6); if (q < 0) q *= 0.3; if (q > n) q = n + (q - n) * 0.3; at_[tab] = q; } }
  function up(x, y) {
    const p = press, s = swipe; press = null; swipe = null; if (x > -900) last = { x, y }; if (s && s.on && cur === 'pals') { const d = x > -900 ? x - s.x : 0, quick = Math.abs(d) > 24 && V.t - s.t < 0.3, i = clamp(quick ? Math.round(s.p) - Math.sign(d) : Math.round(at_[tab]), 0, LISTS[tab].length - 1); if (i !== Math.round(s.p)) { Snd.fx('slide'); buzz('tick'); gotT = 9; } lead[tab] = i; return; }
    if (s && x > -900 && det && Math.abs(x - s.x) > 44 && Math.abs(x - s.x) > Math.abs(y - s.y) * 1.2) { nextTo(x < s.x ? 1 : -1); return; }
    if (!p) return; const h = p.h, inside = x >= h.x - 14 && x <= h.x + h.w + 14 && y >= h.y - 14 && y <= h.y + h.h + 14; if (inside && h.act) h.act();
  }
  /** Android's back button. */
  function back() {
    if (cur === 'home') return false; const b = () => { Snd.fx('back'); buzz('tick'); };
    if (cur === 'play') { if (!Game.g || Game.g.over) return true; b(); Game.pause(); if (cur === 'play') go('pause'); } else if (cur === 'pause') { tap(); last = { x: V.W / 2, y: pauseL().y }; go('count'); } else if (cur === 'count') go('pause');
    else if (cur === 'orbs' && det) { if (!det.close) { b(); det.close = 1; } } else if (cur === 'over') { last = { x: M() + backR(), y: head() }; leave(); } else { b(); last = { x: M() + backR(), y: head() }; go('home'); } return true;
  }
  document.addEventListener('visibilitychange', () => { press = null; if (document.hidden && cur === 'count') go('pause'); });
  const read = { screen: () => cur === 'count' ? 'pause' : cur, view: () => cur, counting: () => cur === 'count', hits: () => hits };
  for (const k in read) Object.defineProperty(api, k, { get: read[k] });
  return Object.assign(api, { draw, down, move, up, back, go, lesson });
})();
