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
  let swX = null, bestA = { m: null, d: 1, t: 9 }, det = null, erase = 0, erased = 0, pick = null, pickT = 0, gotT = 9, kind = 'pal', turned = 0, tab = 'pal', tabX = 0, tabT = 9, magT = 9, cash = S.coins, spill = [], count = 0, taught = { d: 0, x: 0, y: 0, hide: 0, g: null }, hint = 0, over = {}, sw0 = null, lastGlyph = 1, home0 = { x: 0, y: 0 }, knobs = {};
  const dot = { x: 0, y: 0, r: 0 }, was = { x: 0, y: 0, r: 0, c: WHITE, g: 1 }, seen = { c: WHITE, g: 1 }, log = [];
  const api = { debug: false, log, dot };

  // ---------- the grid every screen shares ----------
  const u = () => clamp(Math.min(V.W / 412, V.H / 892), 0.8, 1.5), M = () => clamp(V.W * 0.06, 20, 48), z = n => Math.max(13, n * u());
  const col = () => inn ? Game.col() : colWas, head = () => V.top + M() * 0.7 + 26 * u(), floor = () => V.H - V.bottom - M() * 0.8, backR = () => 24 * u();
  const uses = k => S.use[k] || 0, have = k => S.orbs >= ORBS[k].need;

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
  const FAMC = { yellow: '#ffc928', blue: '#3f7bff', pink: '#ff4f9a' }, FAMI = { yellow: '#8a2a08', blue: WHITE, pink: WHITE };
  const famC = f => { const q = Uni.FAM && Uni.FAM[f]; return typeof q === 'string' ? q : q && (q.c || q.bg) || FAMC[f]; }, famI = f => { const q = Uni.FAM && Uni.FAM[f]; return q && (q.ink || q.i) || FAMI[f]; };
  const orbInk = k => ({ bg: famC(ORBS[k].fam), c: famI(ORBS[k].fam) });
  function orbBody(f, x, y, r, c) { X.fillStyle = c; X.beginPath(); if (Uni.orbShape) { Uni.orbShape(f, x, y, r); X.fillStyle = c; } else if (f === 'blue') pillPath(x, y, r * 1.8, r * 1.8, r * 0.42); else if (f === 'pink') { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; X[i ? 'lineTo' : 'moveTo'](x + Math.sin(a) * r * 1.08, y - Math.cos(a) * r * 1.08); } X.closePath(); } else X.arc(x, y, r, 0, TAU); X.fill(); }
  function orbDisc(k, x, y, r) { const q = orbInk(k); orbBody(ORBS[k].fam, x, y, r, q.bg); Uni.sign(k, x, y, r * 0.5, q.c, q.bg); }
  /** How a universe looks; orbs that act at once have none and borrow the colour of the day. */
  const look = k => { const L = Uni.look(k); return !k || k === 'blast' ? { ...L, bg: null } : L; };

  // ---------- one grid for every screen: three columns, blocks edge to edge, words on the left margin ----------
  const GOLD = '#ffc928', third = i => Math.round(V.W * i / 3);
  const say3 = c => once('s3' + c, () => contrast(WHITE, c) >= 2.9 ? WHITE : INK); // for words of 18 px and more on a flat colour
  /** Two lines of about the same length, or one if it fits. */
  const lines = (s, px, max) => once('l' + px.toFixed(1) + '|' + max.toFixed(0) + '|' + s, () => { if (wide(s, px) <= max) return [s]; const w = s.split(' '); let b = [s], best = 1e9; for (let i = 1; i < w.length; i++) { const p = [w.slice(0, i).join(' '), w.slice(i).join(' ')], m = Math.max(wide(p[0], px), wide(p[1], px)); if (m < best) { best = m; b = p; } } return b; });
  /** A flat block without corners. */
  const block = (x, y, w, h, c) => { X.fillStyle = c; X.fillRect(x, y, w, h); };

  // ---------- pieces that several screens use ----------
  const MODE = Object.keys(MODES);
  /** Easy, Medium, Hard. The same object on the home screen and in the top scores, so it travels between them. */
  const barH = () => 54 * u(), swAt = v => v === 'home' ? (S.runs ? { y: homeL().sw, a: 1 } : null) : v === 'scores' ? { y: scoresL().sw, a: 1 } : null;
  function modeSwitch(dt) {
    const a = swAt(cur), b = prev && swAt(prev); if (!a && !(b && tt < 0.25)) { sw0 = null; return; } let y, al = 1;
    if (a) { const q = clamp((tt - 0.02) / 0.4, 0, 1); if (sw0 != null) y = lerp(sw0, a.y, calm ? ease(q) : spring(q)); else { inn = true; const e = at(cur === 'home' ? 2 : 1); y = a.y + e.y; al = e.a; } } else { const q = ease(tt / 0.2); y = b.y + q * 22; al = 1 - q; }
    const h = barH(), i = MODE.indexOf(S.mode), sw = V.W / 3, want = V.W * (i + 0.5) / 3;
    if (swX === null || !a) swX = { x: want, v: 0 }; if (swX.w && swX.w !== sw) { swX.x = want; swX.v = 0; } swX.w = sw; const n = Math.ceil(dt / 0.008); for (let j = 0; j < n; j++) { const d = dt / n; swX.v += ((want - swX.x) * 620 - swX.v * (calm ? 50 : 36)) * d; swX.x += swX.v * d; }
    X.save(); X.globalAlpha = al; block(0, y - h / 2, V.W, h, INK); const pull = Math.min(8, Math.abs(swX.v) * 0.012); block(clamp(swX.x - sw / 2 - pull, 0, V.W), y - h / 2, Math.min(sw + pull * 2, V.W - (swX.x - sw / 2 - pull)), h, WHITE);
    const px = Math.min(...MODE.map(m => size(MODES[m].name, z(16), sw - 16)));
    MODE.forEach((m, j) => { const cx = V.W * (j + 0.5) / 3, k = clamp(1 - Math.abs(swX.x - cx) / (sw * 0.6), 0, 1), id = 'mode' + j; held(id, cx, y, () => T(MODES[m].name, cx, y, px, k > 0.5 ? INK : WHITE)); if (a) { inn = true; hit(id, cx, a.y, sw, h, () => { if (S.mode === m) return; bestA = { m: S.mode, d: Math.sign(j - MODE.indexOf(S.mode)), t: 0 }; S.mode = m; keep(); Snd.fx('slide'); buzz('tick'); }); } });
    X.restore(); 
  }
  /** Title and the way back. */
  function header(s, c, keepOff = 0) { const e = at(0), x = M() + backR() * 2 + 16 * u(), max = V.W - x - M() - keepOff; T(s, x + (inn ? (1 - e.k) * -22 : 0), head(), size(s, 30 * u(), max), c, e.a, 'left'); hit('back', M() + backR(), head(), backR() * 2 + 12, backR() * 2 + 12, () => api.back()); }

  // ---------- what coins buy: characters, places, a longer magnet ----------
  const CAST = ['dot', ...PKEYS], who = k => k === 'dot' ? { name: 'Dot', say: 'Just you', cost: 0 } : PALS[k], me = () => S.pal || 'dot', pbg = k => k === 'dot' ? col() : Pal.bg(k);
  const LAND = ['plain', ...PLKEYS], spot = k => k === 'plain' ? { name: 'Colours', say: 'A new colour every wave', cost: 0 } : PLACES[k], here = () => S.place || 'plain', lbg = k => k === 'plain' ? col() : Uni.look(k).bg, world = k => k === 'plain' ? null : k;
  const owns = (t, k) => k === 'dot' || k === 'plain' || (t === 'pal' ? S.pals : S.places).includes(k), thing = (t, k) => t === 'pal' ? who(k) : spot(k), best = () => Game.shop().filter(q => q.of <= S.coins).pop() || null; // best: the finest thing you can have now
  const magCost = () => TOOLS.magnet.cost[S.magnet] || 0, magCan = () => magCost() > 0 && magCost() <= S.coins;
  /** Pays. The number of coins runs down and gold flies from x, y. */
  function pay(n, x, y) { S.coins -= n; for (let i = 0; i < 18; i++) { const a = hash(i + S.coins) * TAU, v = (160 + 300 * hash(i * 3 + 1)) * u(); spill.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 260 * u(), t: 0, r: (7 + 5 * hash(i + 7)) * u(), a: hash(i) * 6 }); } Snd.fx('unlock'); buzz('big'); }
  function spilled(dt) { spill = spill.filter(q => q.t < 1.5 && q.y < V.H + 40); for (const q of spill) { q.t += dt; q.vy += 1100 * u() * dt; q.x += q.vx * dt; q.y += q.vy * dt; if (!calm) Uni.chip(q.x, q.y, q.r, q.a + q.t * 9); } }
  /** A coin and a number to the right of it. */
  function purse(x, y, n, px, c, a = 1) { if (a <= 0.004) return; X.save(); X.globalAlpha *= Math.min(1, a); Uni.chip(x, y, px * 0.52, 0.25); X.restore(); T(String(n), x + px * 0.95, y, px, c, a, 'left'); }
  function pursed(right, y, n, px, c, a) { purse(right - wide(String(n), px) - px * 0.95, y, n, px, c, a); }
  const myCoins = () => Math.round(cash);
  /** A small picture of every place, made once from the real world: drawing six worlds in every frame would be too much for a phone. Only made between two frames, because it borrows the screen. */
  const thumbs = new Map(), TH = 0.66; function shoot(k) {
    const D = Math.min(2, V.D), id = [k, V.W, V.H].join(); if (!world(k) || thumbs.has(id)) return; const w = V.W * TH, h = V.H * TH, c = document.createElement('canvas'); c.width = Math.round(w * D); c.height = Math.round(h * D); X.save(); X.setTransform(D * TH, 0, 0, D * TH, 0, 0); X.globalAlpha = 1; X.beginPath(); X.rect(0, 0, V.W, V.H); X.clip(); Uni.back(k, col(), 2, ghost()); X.restore(); c.getContext('2d').drawImage(cv, 0, 0, c.width, c.height, 0, 0, c.width, c.height); if (thumbs.size > 9) thumbs.clear(); thumbs.set(id, c);
  }
  /** A place inside a block, filling it. */
  function view(k, x, y, w, h, live) {
    if (!world(k)) { block(x, y, w, h, col()); COLS.forEach((c, i) => { const j = (i + Game.base) % COLS.length; block(x, y + h * i / COLS.length, w, h / COLS.length + 1, COLS[j]); }); return; }
    const c = thumbs.get([k, V.W, V.H].join()); if (c && !live) { const s = Math.max(w / c.width, h / c.height), sw = w / s, sh = h / s; X.drawImage(c, (c.width - sw) / 2, (c.height - sh) / 2, sw, sh, x, y, w, h); return; }
    X.save(); X.beginPath(); X.rect(x, y, w, h); X.clip(); const s = Math.max(w / V.W, h / V.H); X.translate(x + w / 2, y + h / 2); X.scale(s, s); X.translate(-V.W / 2, -V.H / 2); Uni.back(k, col(), V.t, ghost()); X.restore();
  }
  /** The signs of the helpers. */
  function toolSign(k, x, y, r, c, bk) { if (Uni.toolSign) return Uni.toolSign(k, x, y, r, c, bk); X.save(); X.translate(x, y); X.scale(r, r); X.strokeStyle = c; X.lineWidth = 0.56; X.lineCap = 'butt'; X.beginPath(); X.moveTo(-0.62, -0.95); X.lineTo(-0.62, 0.2); X.arc(0, 0.2, 0.62, Math.PI, 0, true); X.lineTo(0.62, -0.95); X.stroke(); X.fillStyle = bk; X.fillRect(-1, -0.6, 2, 0.16); X.restore(); }

  const shopL = () => { const U = u(), y = Math.round(head() + backR() + 12 * U), tab = Math.round(52 * U), mag = Math.round(78 * U); return { y, tab, top: y + tab, mag, bot: V.H - V.bottom - mag }; };
  /* The wall: three columns. What you use now takes four places, everything else one. */
  function wallCells(keys, now, top, bot) {
    const rest = keys.filter(k => k !== now), n = rest.length, H = bot - top, out = {}, put = (k, x0, y0, x1, y1, d) => { out[k] = { k, x: (x0 + x1) / 2, y: (y0 + y1) / 2, x0, y0, w: x1 - x0, h: y1 - y0, d, hero: k === now }; };
    if (V.W > V.H * 0.95) { const cols = 2 + Math.ceil(n / 2), X_ = i => Math.round(V.W * i / cols), Y = i => top + Math.round(H * i / 2), per = cols - 2; put(now, 0, Y(0), X_(2), Y(2), 0); rest.forEach((k, i) => { const r = Math.floor(i / per), last = i === n - 1 && n % per; put(k, X_(2 + i % per), Y(r), last ? V.W : X_(3 + i % per), Y(r + 1), i % per + r); }); }
    else { const rows = 2 + Math.ceil((n - 2) / 3), Y = i => top + Math.round(H * i / rows); put(now, 0, Y(0), third(2), Y(2), 0); rest.forEach((k, i) => { const c = i < 2 ? 2 : (i - 2) % 3, r = i < 2 ? i : 2 + Math.floor((i - 2) / 3); put(k, third(c), Y(r), third(c + 1), Y(r + 1), c + r); }); }
    return keys.map(k => out[k]);
  }
  /** One wall for both. Yours is in full colour, what you can have wears gold, the rest is dark and fills with colour as your coins grow. */
  function wall(t, L) {
    const pal = t === 'pal', keys = pal ? CAST : LAND, now = pal ? me() : here(), top = best(), hot = top && top.t === t ? top.k : null, U = u();
    wallCells(keys, now, L.top, L.bot).forEach((q, i) => {
      const e = tabT < 9 && prev === null ? { a: clamp(tabT * 5 - q.d * 0.15, 0, 1), k: calm ? 1 : spring(tabT / 0.3 - q.d * 0.1), y: 0 } : at(1 + q.d * 0.7, 40), P = thing(t, q.k), mine = owns(t, q.k), can = !mine && P.cost <= S.coins, id = (pal ? 'p' : 'w') + i, bg = pal ? pbg(q.k) : lbg(q.k), px = q.hero ? size(P.name, 52 * U, q.w - 30 * U) : size(P.name, z(16), q.w - 20 * U), l = q.x0 + (q.hero ? 15 : 11) * U, tag = 32 * U, y = q.y0 + e.y, end = y + q.h, full = clamp(P.cost ? S.coins / P.cost : 1, 0, 1);
      const r = q.hero ? Math.min(q.w * 0.42, q.h * 0.32) : Math.min(q.w * 0.4, (q.h - tag) * 0.42), cy = y + (q.hero ? q.h * 0.42 : (q.h - tag) * 0.54), hop = q.k === hot && !calm ? -Math.max(0, Math.sin(V.t * 5)) * 7 * U * (Math.sin(V.t * 1.25) > 0 ? 1 : 0) : 0;
      X.save(); X.globalAlpha *= e.a; held(id, q.x, q.y, () => {
        X.save(); X.beginPath(); X.rect(q.x0, y, q.w, q.h); X.clip();
        if (pal) { block(q.x0, y, q.w, q.h, mine || can ? bg : mix(bg, INK, 0.88)); if (!mine && !can && full > 0.03) block(q.x0, end - q.h * full, q.w, q.h * full, mix(bg, INK, 0.68)); Pal.draw(q.k, q.x, cy + hop, r * (inn ? 0.7 + 0.3 * e.k : 1), mine || can ? { t: V.t + i, edge: 0 } : { shade: mix(bg, INK, 0.45), edge: 0, t: 0.8 }); }
        else { view(q.k, q.x0, y, q.w, q.h, q.hero); if (!mine && !can) { block(q.x0, y, q.w, q.h * (1 - full), 'rgba(12,12,16,.68)'); block(q.x0, end - q.h * full, q.w, q.h * full, 'rgba(12,12,16,.3)'); } }
        if (can) { const dark = near(bg, GOLD), f = dark ? INK : GOLD, c = dark ? GOLD : INK, p = z(14); block(q.x0, end - tag, q.w, tag, f); T('Get', l, end - tag / 2, p, c, 1, 'left'); pursed(q.x0 + q.w - 10 * U, end - tag / 2, P.cost, Math.min(p, (q.w - 40 * U) / 5.4), c); }
        else if (mine) { if (!pal) block(q.x0, end - (q.hero ? px * 0.72 + 30 * U : tag), q.w, tag * 9, INK); T(P.name, l - (q.hero ? px * 0.04 : 0), end - (q.hero ? px * 0.36 + 15 * U : tag / 2), px, pal ? say3(bg) : WHITE, 1, 'left'); }
        else purse(l + z(14) * 0.5, end - tag / 2, P.cost, z(14), WHITE, 1);
        X.restore(); }); X.restore();
      hit(id, q.x, q.y, q.w, q.h, () => { tap(); show(t, q.k); });
    });
  }
  function show(t, k) { kind = t; pick = k; pickT = 0; gotT = 9; turned = 0; go(t); }
  function pals(dt) {
    const L = shopL(), U = u(), W = V.W, half = Math.round(W / 2); if (inn) { tabT += dt; magT += dt; } header('Shop', WHITE, wide(String(S.coins), z(20)) + 50 * U); { const e = at(0.6); pursed(W - M(), head(), myCoins(), z(20), WHITE, e.a); }
    wall(tab, L);
    // two tabs. A coin on the other one: something waits there
    const e = at(1), q = tabX = lerp(tabX, tab === 'pal' ? 0 : 1, calm ? 1 : 1 - Math.exp(-dt * 20)); X.save(); X.globalAlpha *= e.a; block(0, L.y, W, L.tab, '#24242b'); block(q * half, L.y, half, L.tab, WHITE);
    [['pal', 'Characters'], ['place', 'Places']].forEach(([t, s], i) => { const x = half * (i + 0.5), on_ = Math.abs(q - i) < 0.5, p = z(16), more = tab !== t && Game.shop().some(o => o.t === t && o.of <= S.coins); held('tab' + i, x, L.y + L.tab / 2, () => { T(s, x, L.y + L.tab / 2, size(s, p, half - 50 * U), on_ ? INK : WHITE); if (more) Uni.chip(x + wide(s, p) / 2 + 16 * U, L.y + L.tab / 2, 7 * U, 0.25); }); hit('tab' + i, x, L.y + L.tab / 2, half, L.tab, () => { if (tab === t) return; tab = t; tabT = 0; prev = null; Snd.fx('slide'); buzz('tick'); }); }); X.restore();
    magnet(L);
  }
  /** The magnet you find in a run. Each step you buy lets it pull one second longer. */
  function magnet(L) {
    const U = u(), W = V.W, m = M(), h = L.mag, e = at(2), y = L.bot + e.y, cy = y + h / 2, cost = magCost(), can = magCan(), x1 = third(2), l = m + 48 * U, bg = '#24242b', pop = magT < 0.5 ? spring(magT / 0.35) : 1, no = magT < 0 ? Math.sin(magT * 60) * 5 : 0, c = can ? INK : WHITE, rw = W - x1, r = x1 + 12 * U;
    X.save(); X.globalAlpha *= e.a; block(0, y, W, h + V.bottom + 40, bg); block(x1, y, rw, h + V.bottom + 40, can ? GOLD : cost ? INK : bg); if (cost && !can && S.coins > cost * 0.05) block(x1, y, rw * S.coins / cost, h + V.bottom + 40, '#3a3a44');
    held('mag', W / 2, cy, () => { toolSign('magnet', m + 14 * U, cy, 16 * U, '#ff4a3d', WHITE); const lv = S.magnet, p = z(17); T('Magnet', l, cy - 13 * U, p, WHITE, 1, 'left'); T(TOOLS.magnet.d[lv] + ' s', x1 - 14 * U, cy - 13 * U, z(14), WHITE, 1, 'right'); const g = 4 * U, w = (x1 - 14 * U - l - g * 4) / 5, bh = 12 * U; for (let i = 0; i < 5; i++) { const on_ = i <= lv, k = i === lv ? pop : 1; block(l + i * (w + g), cy + 14 * U - bh / 2, w, bh, '#4a4a55'); if (on_) block(l + i * (w + g), cy + 14 * U - bh * k / 2, w * Math.min(1, k), bh * k, GOLD); }
      if (cost) { T('+1 second', r + no, cy - 13 * U, size('+1 second', z(14), rw - 20 * U), c, 1, 'left'); purse(r + z(16) * 0.5 + no, cy + 13 * U, cost, z(16), c); } else T('Full', r, cy, z(17), WHITE, 1, 'left'); }); X.restore();
    hit('mag', W / 2, L.bot + h / 2, W, h, () => { if (!cost) return; if (!magCan()) { magT = -0.3; Snd.fx('back'); buzz('tick'); return; } S.magnet++; pay(cost, third(1), L.bot); keep(); magT = 0; });
  }
  /** The scene that shows how something works: the real game, played by a painted finger. */
  function scene(kind, k, y0, y1, key, bg, dt, a, hand = 1) {
    const D = Demo.play(kind, k, { y0, y1 }, dt), g = D.g, L = Uni.look(key), end = clamp((D.end - D.t) * 5, 0, 1) * clamp(D.t * 5, 0, 1); X.save(); X.translate(V.W / 2, (y0 + y1) / 2); X.scale(Demo.ZOOM, Demo.ZOOM); X.translate(-V.W / 2, -(y0 + y1) / 2); X.globalAlpha *= a; Uni.under(g, key, V.t, dt); for (const o of g.tools) Uni.tool(o, V.t); for (const o of g.orbs) Uni.orb(o, V.t); Uni.mate(g, V.t, dt); X.globalAlpha = 1; Uni.danger(g, key, V.t, L, null); Uni.you(g, key, V.t, L, { pop: 0, born: 1, dt }); Uni.over(g, key, V.t, dt); X.restore(); X.globalAlpha = 1;
    if (!hand) return; const fy = (y0 + y1) / 2 + (g.p.y - (y0 + y1) / 2) * Demo.ZOOM + 42, big = g.on.giant > 0 ? 22 : 0; X.save(); X.globalAlpha = 0.95 * a * end; finger(V.W / 2 + (g.p.x - V.W / 2) * Demo.ZOOM + 10, fy + big, 0.85, WHITE, INK, g.v > 60 ? 1 : 0); X.restore();
  }
  /** The block at the foot of a page, edge to edge: words on the left, a sign or a price on the right. */
  const GOT = 1.35, footH = () => 76 * u(), footY = () => V.H - V.bottom - footH();
  function foot(id, s, o, e, act) {
    const h = footH(), y = footY() + e.y, m = M(), px = z(21), cy = y + h / 2; X.save(); X.globalAlpha *= e.a; block(0, y, V.W, h + V.bottom + 40, o.fill); if (o.part !== undefined) block(0, y, V.W * clamp(o.part, 0, 1), h + V.bottom + 40, o.part_);
    held(id, V.W / 2, cy, () => { if (o.coin) purse(m + px * 0.55, cy, s, px, o.ink); else T(s, m, cy, size(s, px, V.W - m * 2 - 90 * u()), o.ink, 1, 'left'); const r = V.W - m; if (o.price) pursed(r, cy, o.price, px, o.ink); else if (o.play) { X.fillStyle = o.ink; const a = 11 * u(); X.beginPath(); X.moveTo(r - a * 1.7, cy - a); X.lineTo(r, cy); X.lineTo(r - a * 1.7, cy + a); X.fill(); } else if (o.right) T(o.right, r, cy, z(14), o.ink, 0.75, 'right'); }); X.restore();
    hit(id, V.W / 2, footY() + h / 2, V.W, h, act);
  }
  /** Back and forth, at the right margin on the line of the name. */
  function steps(y, c, a, act) { [['prev', -1], ['next1', 1]].forEach(([id, d], i) => { const x = V.W - M() - 9 * u() - (1 - i) * 52 * u(); X.save(); X.globalAlpha *= a; held(id, x, y, () => icon(d < 0 ? 'left' : 'right', x, y, 14 * u(), c)); X.restore(); hit(id, x, y, 52, 64, () => act(d)); }); }
  const turn = d => { const A = kind === 'pal' ? CAST : LAND, i = A.indexOf(pick); pick = A[(i + d + A.length) % A.length]; pickT = 0; gotT = 9; turned = d; Snd.fx('slide'); buzz('tick'); };
  /** The block you press on both pages: get it, play with it, or how far it still is. */
  function deal(t, k, bg, fy) {
    const P = thing(t, k), mine = owns(t, k), can = !mine && P.cost <= S.coins, left = P.cost - S.coins, gold = near(bg, GOLD) ? INK : GOLD, word = t === 'pal' ? (k === 'dot' ? 'Play as the dot' : 'Play as ' + P.name) : 'Play here';
    foot('get', mine ? word : can ? 'Get ' + P.name : left + (left === 1 ? ' more coin' : ' more coins'), mine ? { fill: WHITE, ink: INK, play: 1 } : can ? { fill: gold, ink: gold === INK ? WHITE : INK, price: P.cost } : { fill: INK, ink: WHITE, coin: 1, part: S.coins / P.cost, part_: '#3a3a44' }, at(1.6), () => {
      if (mine) { if (t === 'pal') S.pal = k === 'dot' ? null : k; else S.place = world(k); keep(); buzz('soft'); Game.start(V.W / 2, fy + footH() / 2, { skip: 1 }); if (cur !== 'play') go('play'); }
      else if (can) { if (t === 'pal') { S.pals.push(k); S.pal = k; } else { S.places.push(k); S.place = k; } pay(P.cost, V.W / 2, fy * 0.6); keep(); gotT = 0; } else { Snd.fx('back'); buzz('tick'); } });
  }
  /** The gold you paid runs up the page. */
  function sheet(fy) { if (gotT >= 0.42 || calm) return; const h = (V.H - fy) + (fy + 40) * (gotT < 0.16 ? ease(gotT / 0.16) : 1 - ease((gotT - 0.16) / 0.26)); block(0, gotT < 0.16 ? V.H - h : 0, V.W, gotT < 0.16 ? h : Math.max(0, h - (V.H - fy)), GOLD); }
  const homeward = () => hit('back', M() + backR(), head(), backR() * 2 + 12, backR() * 2 + 12, () => api.back());
  /** One character: the name as a headline, how a run with it begins shown live, and the character itself rising out of the block you press. */
  function pal(dt) {
    const k = pick; if (!k || kind !== 'pal') return; if (inn) { pickT += dt; gotT += dt; } const W = V.W, U = u(), m = M(), P = who(k), bg = pbg(k), c = say3(bg), top = head() + backR(), e = at(0.5), fy = footY(), v = clamp(pickT / 0.35, 0, 1), sl = calm ? 0 : (1 - spring(v)) * W * 0.5 * turned, a = e.a * ease(pickT / 0.2);
    const px = 92 * U, ny = top + 20 * U + px * 0.42, ps = z(20), lh = ps * 1.28, said = lines(P.say, ps, W - m * 2), sy = ny + px * 0.42 + 28 * U, y0 = sy + lh * (said.length - 0.5) + 22 * U, R = Math.min(W * 0.35, (fy - y0) * 0.25), X0 = W - R * (k === 'lull' ? 1.5 : k === 'mix' ? 1.3 : 1.15), Y0 = fy - R * 0.62, y1 = Y0 - R * 1.3;
    const show = gotT < GOT && !calm, q = clamp((gotT - 0.95) / 0.4, 0, 1), fall = q * q * (3 - 2 * q); // just bought: it fills the page, then takes its place
    if (inn && !show) scene('pal', k, y0, y1, null, bg, dt, a); T(P.name, m - px * 0.05 + sl, ny + e.y, size(P.name, px, W - m * 2 - 112 * U), c, a, 'left'); said.forEach((s, i) => T(s, m + sl * 0.7, sy + lh * i + e.y, ps, c, a, 'left')); steps(ny + px * 0.1, c, e.a, turn);
    const big = Math.min(W * 0.4, (fy - y0) * 0.36), pop = show ? spring((gotT - 0.16) / 0.42) : 1; X.save(); X.globalAlpha *= a; X.beginPath(); X.rect(0, 0, W, fy); X.clip(); Pal.draw(k, show ? lerp(W / 2, X0, fall) : X0 + sl, show ? lerp((y0 + fy) / 2, Y0, fall) : Y0 + e.y, show ? lerp(big * Math.max(0, pop), R, fall) : R, { t: V.t, edge: 0, lx: Math.sin(V.t * 0.9), ly: Math.cos(V.t * 0.7) * 0.6, bite: k === 'nib' ? Math.max(0, Math.sin(V.t * 1.7) - 0.7) * 3 : show ? 1 - fall : 0 }); X.restore();
    pursed(W - m, head(), myCoins(), z(20), c, e.a); deal('pal', k, bg, fy); sheet(fy); homeward();
  }
  /** One place: you are in it. */
  function place(dt) {
    const k = pick; if (!k || kind !== 'place') return; if (inn) { pickT += dt; gotT += dt; } const W = V.W, H = V.H, U = u(), m = M(), P = spot(k), L = look(world(k)), bg = lbg(k), c = L.ink && L.bg && contrast(L.ink, bg) >= 2.9 ? L.ink : say3(bg), top = head() + backR(), e = at(0.5), fy = footY(), v = clamp(pickT / 0.35, 0, 1), sl = calm ? 0 : (1 - spring(v)) * W * 0.5 * turned, a = e.a * ease(pickT / 0.2), px = 92 * U, ny = top + 20 * U + px * 0.42;
    X.save(); X.globalAlpha *= inn ? 1 : e.a; backdrop(k); X.restore(); const y0 = ny + px * 0.6, y1 = fy - 6 * U; if (inn) scene('place', k, y0, y1, world(k), bg, dt, a, 0);
    const show = gotT < GOT && !calm, pop = show ? 1 + 0.07 * Math.sin(clamp((gotT - 0.2) / 0.5, 0, 1) * Math.PI) : 1, ps = size(P.name, px, W - m * 2 - 112 * U); T(P.name, m - px * 0.05 + sl, ny + e.y, ps * pop, c, a, 'left'); if (P.say) T(P.say, m + sl * 0.7, ny + px * 0.42 + 28 * U + e.y, size(P.say, z(20), W - m * 2), c, a, 'left'); steps(ny + px * 0.1, c, e.a, turn);
    pursed(W - m, head(), myCoins(), z(20), c, e.a); deal('place', k, bg, fy); sheet(fy); homeward(); void H;
  }
  /** A world over the whole page, moved a little so that the moon and the lighthouse stay away from the words. */
  function backdrop(key) { const L = look(world(key)); X.fillStyle = L.bg || col(); X.fillRect(0, 0, V.W, V.H); X.save(); if (key === 'space') { X.translate(V.W, 0); X.scale(-1.24, 1.24); } if (key === 'beam') X.scale(1.36, 1.36); Uni.back(world(key), col(), V.t, ghost()); X.restore(); }
  // ---------- the practice: big words on the field, under all danger ----------
  function lesson(g) {
    const L = g.les, f = field(), n = L.n, q = LESSONS[Math.min(n, 3)]; if (n < 0 || n > 3) return; const y = Math.max(V.top + 118 * u(), V.H * 0.19), max = V.W - M() * 2, good = L.done > 0, bad = L.oops > 0, s = good ? ['Good', 'Nice', 'Lovely', 'Yes'][n] : bad ? 'Ouch' : q.say, sub = good ? '' : bad ? 'Stay away from black' : q.sub, k = calm ? 1 : spring(clamp((good ? 1 - L.done : bad ? 1.6 - L.oops : L.t) / 0.3, 0, 1)), px = size(q.say, 54 * u(), max);
    X.save(); X.translate(V.W / 2, y); X.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k); T(s, 0, 0, px, f.ink, clamp(k * 1.5, 0, 1)); X.restore(); if (sub) T(sub, V.W / 2, y + px * 0.5 + 24 * u(), size(sub, z(17), max), f.small, clamp(k, 0, 1));
    if (q.of > 1) for (let i = 0; i < q.of; i++) { const x = V.W / 2 + (i - (q.of - 1) / 2) * 30 * u(), yy = y + px * 0.5 + 62 * u(); X.fillStyle = X.strokeStyle = f.ink; if (i < L.got) { disc(x, yy, 10 * u()); X.strokeStyle = f.bg; X.lineCap = X.lineJoin = 'round'; X.lineWidth = 3; X.beginPath(); X.moveTo(x - 4.5 * u(), yy); X.lineTo(x - 1 * u(), yy + 3.6 * u()); X.lineTo(x + 4.8 * u(), yy - 3.6 * u()); X.stroke(); } else ring(x, yy, 8.6 * u(), 2.8); }
  }

  // ---------- home ----------
  function homeL() {
    const m = M(), W = V.W, U = u(), first = !S.runs, px = Math.min(size('Drift', 400, W - m * 2), V.H * 0.2), title = V.top + m * 1.1 + px * 0.42, hi = title + px * 0.5;
    // from the floor up, edge to edge in three columns: the best score and the settings, the characters and the orbs, the mode. Then open space for the dot
    const bh = Math.round(68 * U), by = V.H - V.bottom - bh, th = Math.round(clamp(V.H * 0.215, 116, 250)), ty = by - th, sw = ty - barH() / 2, lo = first ? floor() : ty - barH();
    const r = clamp(Math.min(W * 0.14, (lo - hi) * 0.23), 34, 84); return { m, px, title, th, ty, bh, by, sw, hi, lo, r, cx: W / 2, cy: first ? lerp(hi, lo, 0.46) : (hi + lo) / 2 };
  }
  /** Slow darts between the title and the controls. They bend round the dot: nothing touches you here. */
  function flock(L, t, leave) {
    const out = [], q = calm ? 0 : 1; for (let i = 0; i < 5; i++) { if (i === 3 && L.lo - L.hi < L.r * 6) continue; // a short screen has room for four
      const r = (7 + hash(i + 2) * 8) * u(), v = (20 + hash(i + 9) * 16) * u() * q, dir = i % 2 ? -1 : 1, span = V.W + r * 14, s = ((t * v + ((i * 0.38 + 0.12) % 1) * span) % span) - r * 7, tilt = (hash(i + 17) - 0.5) * 0.12, y0 = lerp(L.hi + r * 2.5, L.lo - r * 1.8, i / 4);
      const at_ = p => { let y = y0 + tilt * (p - V.W / 2); const x = dir > 0 ? p : V.W - p, X0 = L.cx + home0.x, Y0 = L.cy + home0.y, dx = (x - X0) / (L.r * 2.1), dy = y - Y0, need = L.r + r + 30 * u(); if (Math.abs(dy) < need) y += (Math.sign(dy || 1) * need - dy) * Math.exp(-dx * dx * 1.6); return { x, y }; }, A = at_(s), B = at_(s + 3);
      out.push({ x: A.x + dir * leave * V.W * 1.2, y: clamp(A.y, L.hi + r, L.lo - r), a: Math.atan2(B.y - A.y, B.x - A.x), r });
    } return out;
  }
  function homeDot() { const L = homeL(), q = calm ? 0 : 1, t = V.t, ax = clamp(V.W * 0.11, 0, 80), ay = Math.max(0, Math.min(24, (L.lo - L.hi) / 2 - L.r * 1.55 - 4)); home0.x = Math.sin(t * 0.9) * ax * q; home0.y = Math.sin(t * 1.7 + 0.6) * ay * q; return { x: L.cx + home0.x, y: L.cy + home0.y, r: L.r * (1 + 0.045 * q * Math.sin(t * 3)), g: 1, c: WHITE }; }
  const near = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < 80; };
  /** A flat block with a picture in it. */
  function tile(id, x, y, w, h, bg, n, art) {
    const e = at(n), deep = y + h >= V.H - V.bottom - 1 ? V.bottom + 40 : 0; X.save(); X.globalAlpha *= e.a; held(id, x + w / 2, y + h / 2, () => { X.save(); X.beginPath(); X.rect(x, y + e.y, w, h + deep); X.clip(); block(x, y + e.y, w, h + deep, bg); art(x, y + e.y); X.restore(); }); X.restore();
    hit(id, x + w / 2, y + h / 2, w, h, () => { tap(); go(id); });
  }
  /** A strip at the foot of a block: something waits here. */
  const strip = (x, y, w, h, s, l, c = GOLD) => { block(x, y - h, w, h + 1, c); T(s, l, y - h / 2, size(s, z(14), x + w - l - 8), INK, 1, 'left'); };
  /** The door to everything coins buy: your coins, the one you play as, and what you can have now. */
  function shopTile(L) {
    const k = me(), W = third(2), U = u(), c = col(), own = pbg(k), bg = near(own, c) ? mix(c, INK, 0.24) : own, ink = say3(bg), p = pr.pals ? pr.pals.v : 0, t = calm ? 0 : V.t, b = best(), word = b ? 'Get ' + thing(b.t, b.k).name : magCan() ? 'Longer magnet' : '', get = word ? 34 * U : 0, r = Math.min((L.th - get) * 0.46, W * 0.3, (W - L.m - z(20) * 1.6 - wide(String(S.coins), z(20))) / 2.05);
    tile('pals', 0, L.ty, W, L.th, bg, 3, (x, y) => {
      Pal.draw(k, W - r * 1.24, y + (L.th - get) * (k === 'zip' ? 0.8 : 0.72), r * (k === 'zip' ? 0.84 : 1) * (1 + 0.06 * p), { t, edge: 0, lx: clamp(Math.sin(t * 0.9) * 1.6, -1, 1), ly: -p, bite: p });
      T('Shop', L.m, y + 30 * U, z(26), ink, 1, 'left'); purse(L.m + z(20) * 0.55, y + 64 * U, myCoins(), z(20), ink); if (get) strip(0, y + L.th, W, get, word, L.m, near(bg, GOLD) ? WHITE : GOLD);
    });
  }
  /** Your newest orb, as large as its block. */
  function orbsTile(L) {
    const own = KEYS.filter(have), news = own.includes(S.fresh), k = news ? S.fresh : own[own.length - 1], x0 = third(2), w = V.W - x0, U = u(), l = 14 * U, get = news ? 32 * U : 0, r = Math.min(w * 0.56, (L.th - get - 68 * U) / 1.56);
    tile('orbs', x0, L.ty, w, L.th, INK, 3.6, (x, y) => { orbDisc(k, x + w - r * 0.72, y + L.th - get - r * 0.6, r); T('Orbs', x + l, y + 27 * U, z(20), WHITE, 1, 'left'); T(own.length + ' of ' + KEYS.length, x + l, y + 54 * U, z(14), WHITE, 1, 'left'); if (get) strip(x, y + L.th, w, get, 'New', x + l, WHITE); });
  }
  function home(dt) {
    const L = homeL(), c = col(), k = on(c), first = !S.runs, w = wide('Drift', L.px); const e0 = at(0);
    if (cur === 'home' || prev === 'home') { X.save(); X.globalAlpha = inn ? clamp(tt * 4, 0, 1) : cur === 'play' ? 1 : e0.a; for (const d of flock(L, V.t, inn ? 0 : cur === 'play' ? ease(tt / 0.4) : 0)) dart(d.x, d.y, d.a, d.r, INK); X.restore(); }
    let x = V.W / 2 - w / 2; if (api.debug && inn) { T('Drift', V.W / 2, L.title, L.px, WHITE, 0.01); } const dbg = api.debug; api.debug = false; [...'Drift'].forEach((ch, i) => { const e = at(i * 0.8, L.px * 0.55), lx = V.W / 2 - w / 2 + wide('Drift'.slice(0, i + 1), L.px) - wide(ch, L.px); T(ch, lx, L.title + e.y, L.px, WHITE, e.a, 'left'); }); api.debug = dbg; void x;
    if (first) { hit('start', V.W / 2, V.H / 2, V.W, V.H, null, { down: 1 }); return; }
    hit('start', V.W / 2, L.lo / 2, V.W, L.lo, null, { down: 1 });
    shopTile(L); orbsTile(L); const w2 = third(2), cy = L.by + L.bh / 2, U = u();
    tile('scores', 0, L.by, w2, L.bh, INK, 4.2, (x, y) => { // the best score of this mode, rolling when the mode changes
      const yy = y + L.bh / 2, l = L.m, num = (m, a, dx) => { const b = bestOf(m), s = b ? String(b) : 'No score yet'; T(s, l + dx - (b ? 1 : 0), yy + 10 * U, size(s, b ? 30 * U : z(17), w2 - l - 10 * U), WHITE, a, 'left'); }, q = ease(bestA.t / 0.28); if (bestA.m && q < 1) num(bestA.m, 1 - q * 1.6, -bestA.d * q * 60); num(S.mode, q, bestA.d * (1 - q) * 60); T('Best', L.m, yy - 17 * U, z(13), WHITE, 0.75, 'left'); });
    tile('settings', w2, L.by, V.W - w2, L.bh, '#24242b', 4.6, (x, y) => icon('settings', (w2 + V.W) / 2, y + cy - L.by, 13 * U, WHITE));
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
  function pauseL() { const m = M(), px = Math.min(size('Paused', 400, V.W - m * 2), V.H * 0.13), title = V.top + m * 1.1 + px * 0.42, h = Math.round(74 * u()), y2 = V.H - V.bottom - h, y1 = y2 - h, hi = title + px * 0.5, r = clamp(Math.min(V.W * 0.24, (y1 - hi) * 0.28), 40, 130); return { m, px, title, h, y1, y2, r, y: (hi + y1) / 2 }; }
  function pause() {
    const L = pauseL(), W = V.W, half = Math.round(W / 2), e = at(0, L.px * 0.5), U = u(); T('Paused', W / 2, L.title + e.y, L.px, WHITE, e.a); hit('resume', W / 2, (L.title + L.y1) / 2, W, L.y1 - L.title, () => { tap(); go('count'); });
    const cell = (id, i, s, sign, act) => { const x = i % 2 ? half : 0, y = i < 2 ? L.y1 : L.y2, w = i % 2 ? W - half : half, e = at(1.4 + i * 0.5), yy = y + e.y, cy = yy + L.h / 2, l = x + L.m, deep = i > 1 ? V.bottom + 40 : 0; X.save(); X.globalAlpha *= e.a; block(x, yy, w, L.h + deep, i === 0 || i === 3 ? INK : '#24242b'); held(id, x + w / 2, cy, () => { sign(l + 11 * U, cy, i === 0 || i === 3 ? INK : '#24242b'); const px = size(s, z(17), w - L.m * 2 - 38 * U); T(s, l + 38 * U, cy, px, WHITE, i > 1 ? lerp(0.6, 1, clamp(knob(id.slice(1)), 0, 1)) : 1, 'left'); }); X.restore(); hit(id, x + w / 2, y + L.h / 2, w, L.h, act); };
    cell('restart', 0, 'Restart', (x, y) => icon('again', x, y, 11.5 * U, WHITE), () => { tap(); Game.restart(); if (cur !== 'play') go('play'); }); cell('quit', 1, 'Home', (x, y) => icon('home', x, y, 11.5 * U, WHITE), () => { Snd.fx('back'); buzz('tick'); Game.quit(); if (cur !== 'home') go('home'); });
    [['music', 'Music'], ['sound', 'Sound']].forEach(([id, s], i) => cell('q' + id, 2 + i, s, (x, y, bg) => speaker(id, x, y, 11.5 * U, WHITE, bg, S[id]), () => flip(id)));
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
    const c = col(), U = u(), W = V.W, m = M(), top = head() + backR() + 14 * U, eh = Math.round(62 * U), ey = V.H - V.bottom - eh, hh = Math.round(76 * U), hy = ey - hh, row = Math.min((hy - top) / 3, 170 * U), y0 = top + (hy - top - row * 3) / 2; header('Settings', say3(c));
    [['music', 'Music'], ['sound', 'Sound'], ['buzz', 'Vibration']].forEach(([id, s], i) => toggle(id, s, y0 + row * (i + 0.5), row, c, 1 + i * 0.8));
    const e = at(3), cy = hy + hh / 2 + e.y; X.save(); X.globalAlpha *= e.a; block(0, hy + e.y, W, hh, WHITE); held('how', W / 2, cy, () => { T('How to play', m, cy, z(21), INK, 1, 'left'); X.fillStyle = INK; const a = 11 * U, r = W - m; X.beginPath(); X.moveTo(r - a * 1.7, cy - a); X.lineTo(r, cy); X.lineTo(r - a * 1.7, cy + a); X.fill(); }); X.restore(); hit('how', W / 2, hy + hh / 2, W, hh, () => { tap(); Game.start(last.x, last.y, { lesson: true }); if (cur !== 'play') go('play'); });
    // erase: quiet, and only on the second tap
    if (inn) { erase = Math.max(0, erase - dt); erased = Math.max(0, erased - dt); } const e2 = at(3.6), s = erased > 0 ? 'All erased' : erase > 0 ? 'Tap again to erase' : 'Erase scores and progress', yy = ey + e2.y; X.save(); X.globalAlpha *= e2.a; block(0, yy, W, eh + V.bottom + 40, INK); if (erase > 0) block(0, yy, W * erase / 3.2, eh + V.bottom + 40, '#c4281a');
    held('erase', W / 2, yy + eh / 2, () => T(s, m, yy + eh / 2, size(s, z(15), W - m * 2), WHITE, erase > 0 || erased > 0 ? 1 : 0.8, 'left')); X.restore();
    hit('erase', W / 2, ey + eh / 2, W, eh, () => { if (erased > 0) return; if (erase > 0) { erase = 0; erased = 2.4; Object.assign(S, { runs: 0, orbs: 0, use: {}, fresh: null, scores: { easy: [], medium: [], hard: [] }, taught: false, school: false, coins: 0, pals: [], pal: null, places: [], place: null, magnet: 0, met: {} }); keep(); Snd.fx('toggle', false); buzz('soft'); } else { erase = 3.2; tap(); } });
  }

  const ghost = () => ({ p: { x: V.W / 2, y: V.H / 2 }, on: {}, full: {}, t: V.t, darts: [], walls: [], booms: [], stars: [], orbs: [], trail: [], twin: null, shield: 0, grace: 0, mult: 1, used: {}, ev: [] });

  // ---------- top scores ----------
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], date = d => { const a = new Date(d), n = new Date(); return a.getFullYear() === n.getFullYear() ? a.getDate() + ' ' + MON[a.getMonth()] : MON[a.getMonth()] + ' ' + a.getFullYear(); };
  const scoresL = () => { const y = Math.round(head() + backR() + 16 * u()); return { sw: y + barH() / 2, top: y + barH() }; };
  function scores() {
    const m = M(), c = col(), k = say3(c), U = u(), W = V.W, list = S.scores[S.mode], top = scoresL().top, bot = V.H - V.bottom, q = calm ? 1 : ease(bestA.t / 0.3), sh = bestA.t < 0.3 && bestA.m ? bestA.d * (1 - q) * 46 : 0, wipe = y => { const e = at(1.6); X.globalAlpha *= calm || !inn ? e.a : 1; block(0, top, W * (inn && !calm ? clamp(e.k, 0, 1) : 1), y - top, c); }; header('Top scores', INK);
    if (!list.length) { // friendly, with the way to change it
      const e = at(2), a = e.a * (bestA.m ? clamp(q, 0, 1) : 1), px = z(38), y2 = bot - 34 * U, y1 = y2 - 20 * U - px * 0.8, cy = (top + y1 - px * 0.5) / 2, r = clamp(Math.min(W * 0.24, (y1 - px - top) * 0.3), 44, 130); X.save(); wipe(V.H); X.globalAlpha *= a; held('first', W / 2, cy, () => { X.fillStyle = WHITE; disc(W / 2 + sh, cy, r * e.k * (calm ? 1 : 1 + 0.03 * Math.sin(V.t * 3))); glyph(W / 2 + sh, cy, r, 1, INK); });
      T('No score yet', m + sh, y1 + e.y, size('No score yet', px, W - m * 2), k, 1, 'left'); T('Set the first one', m + sh, y2 + e.y, z(20), k, 1, 'left'); X.restore(); hit('first', W / 2, (top + bot) / 2, W, bot - top, null, { down: 1 }); return;
    }
    const rest = bot - top - 14 * U, bh = clamp(rest * 0.3, 84, 240 * U), row = clamp((rest - bh - 12 * U) / 9, 26, 62 * U), b = list[0], s = String(b.s), e = at(1.6), px = Math.min(size(s, 400, W - m * 2), bh * 0.74), line = z(18), low = bh > 130 * U;
    // first place: a flat band of colour, edge to edge, and the number as large as it goes
    X.save(); wipe(top + bh); T(s, m + sh - px * 0.05, top + bh - px * 0.36 - (low ? 20 : 10) * U, px, WHITE, e.a, 'left'); const ty = top + (low ? 28 : 18) * U; T('1', m + sh, ty, line, k, e.a, 'left'); if (b.d) T(date(b.d), W - m + sh, ty, line, k, e.a, 'right'); X.restore();
    list.slice(1).forEach((o, i) => { const e = at(2 + i * 0.25), y = top + bh + 12 * U + row * (i + 0.5) + e.y, p = Math.min(z(20), row * 0.66), ps = Math.max(13, Math.min(z(15), row * 0.5)); T(String(i + 2), m, y, ps, INK, e.a * 0.62, 'left'); T(String(o.s), third(1) + sh, y, p, INK, e.a, 'left'); if (o.d) T(date(o.d), W - m, y, ps, INK, e.a * 0.62, 'right'); });
  }

  // ---------- the collection ----------
  const EAT = { yellow: 'Eat', blue: 'Calm', pink: 'Fight' };
  const bands = () => { const top = Math.round(head() + backR() + 12 * u()), h = (V.H - V.bottom - top) / 3; return FAMS.map((f, i) => ({ f, y: Math.round(top + h * i), h: Math.round(top + h * (i + 1)) - Math.round(top + h * i) })); };
  function cells() { const B = bands(), pw = V.W / 3; return KEYS.map(k => { const q = B[FAMS.indexOf(ORBS[k].fam)], i = KEYS.filter(o => ORBS[o].fam === q.f).indexOf(k), a = 54 * u(), lab = 28 * u(), r = Math.min((q.h - a - lab - 4 * u()) / 2, pw * 0.37, 80); return { k, x: pw * (i + 0.5), y: q.y + a + (q.h - a - lab) / 2, r, label: r + lab * 0.62, py: q.y + a, ph: q.h - a, pw }; }); }
  /** Three rows, one for each kind of orb. Full colour is yours, a dark one waits, the next one says how far it is. */
  function orbs(dt) {
    if (det && det.o >= 1 && !det.close) { detail(dt); return; } // the collection is fully covered
    if (det && det.close && det.o <= dt / 0.3) det = null;
    const C = cells(), n = KEYS.filter(have).length, nx = KEYS.find(k => !have(k)); header('Orbs', WHITE, 90 * u()); { const e = at(0.6); T(n + ' of ' + KEYS.length, V.W - M(), head(), z(17), WHITE, e.a, 'right'); }
    bands().forEach((b, i) => { const e = at(0.6 + i * 0.8, 40), c = famC(b.f); X.save(); X.globalAlpha *= e.a; block(0, b.y + e.y, V.W, b.h + (i === 2 ? V.bottom + 40 : 0), mix(c, INK, 0.8)); T(EAT[b.f], M(), b.y + 33 * u() + e.y, 32 * u(), c, 1, 'left'); X.restore(); });
    C.forEach((q, i) => { const e = at(1.2 + i * 0.25), ok = have(q.k), y = q.y, r = q.r * (inn ? 0.4 + 0.6 * e.k : e.k), px = z(14), Q = orbInk(q.k), f = ORBS[q.k].fam; X.save(); X.globalAlpha *= e.a;
      if (ok) { held('o' + i, q.x, y, () => { if (!(det && det.k === q.k && det.o > 0)) orbDisc(q.k, q.x, y, r); T(ORBS[q.k].name, q.x, y + q.label, px, WHITE); }); hit('o' + i, q.x, q.py + q.ph / 2, q.pw, q.ph, () => open(q.k, q)); }
      else if (q.k === nx) { const left = ORBS[q.k].need - S.orbs, from = Math.max(0, ...KEYS.filter(have).map(k => ORBS[k].need)), p = clamp((S.orbs - from) / Math.max(1, ORBS[q.k].need - from), 0, 1), s = left === 1 ? 'more orb' : 'more orbs', w = mix(Q.bg, INK, 0.62); orbBody(f, q.x, y, r, w); X.save(); X.beginPath(); X.rect(q.x - r * 1.2, y + r * (1.1 - 2.2 * p), r * 2.4, r * 2.4); X.clip(); orbBody(f, q.x, y, r, mix(Q.bg, INK, 0.3)); X.restore(); T(String(left), q.x, y, size(String(left), r * 0.8, r * 1.2), WHITE); T(s, q.x, y + q.label, size(s, px, q.pw - 8), WHITE); }
      else { orbBody(f, q.x, y, r, mix(Q.bg, INK, 0.66)); Uni.sign(q.k, q.x, y, r * 0.48, mix(Q.bg, INK, 0.86), mix(Q.bg, INK, 0.66)); }
      X.restore(); });
    if (det) detail(dt);
  }
  function open(k, q, dir = 0) { const old = det && det.o > 0 ? det : null; Snd.fx(old ? 'slide' : 'tap'); buzz('tick'); const c = old ? q : cells()[KEYS.indexOf(k)]; det = { k, x: c.x, y: c.y, r: old ? 0 : c.r, o: 0, t: 0, dir, under: old ? old.k : null, close: 0 }; }
  function detail(dt) {
    const D = det, W = V.W, H = V.H, m = M(); if (inn) D.t += dt; if (D.close) { D.o -= dt / 0.3; if (D.o <= 0) { det = null; return; } } else D.o = Math.min(1, D.o + dt / 0.48); if (inn) hits = [];
    const cell = cells()[KEYS.indexOf(D.k)], ox = D.close ? cell.x : D.x, oy = D.close ? cell.y : D.y, r0 = D.close ? cell.r : D.r, k = D.close ? 1 - ease(1 - D.o) : ease(D.o), far = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy)) + 10, back = backdrop;
    X.save(); if (D.under && D.o < 1 && !D.close) { back(D.under); } X.beginPath(); X.arc(ox, oy, lerp(r0, far, k), 0, TAU); X.clip(); back(D.k);
    const L = look(D.k), bg = L.bg || col(), big = L.ink && contrast(L.ink, bg) >= 2.9 ? L.ink : say3(bg), O = ORBS[D.k], U = u(), top = head() + backR(), n = uses(D.k), ps = z(20), said = lines(O.say, ps, W - m * 2), lh = ps * 1.28, name = size(O.name, 92 * U, W - m * 2 - 112 * U), ny = top + 20 * U + 92 * U * 0.42, sy = ny + 92 * U * 0.42 + 28 * U, fh = 62 * U, py = V.H - V.bottom - fh / 2, y0 = sy + lh * (said.length - 0.5) + 12 * U, y1 = py - fh / 2 - 8 * U;
    const s = i => D.close ? { a: clamp(D.o * 2 - 1, 0, 1), k: 1, y: 0 } : (v => ({ a: clamp(v * 2, 0, 1), k: calm ? 1 : spring(v), y: calm ? 0 : (1 - spring(v)) * 24 }))(clamp((D.t - 0.08 - i * 0.045) / 0.3, 0, 1));
    if (inn && !D.close && k > 0.5) scene('orb', D.k, y0, y1, O.d ? D.k : null, bg, dt, clamp(D.t * 3 - 0.6, 0, 1));
    let e = s(1); T(O.name, m - name * 0.05, ny + e.y, name, big, e.a, 'left'); e = s(2); said.forEach((v, i) => T(v, m, sy + lh * i + e.y, ps, big, e.a, 'left'));
    // what kind of orb it is, in the colour of its kind
    e = s(3); { const c = orbInk(D.k), q = 19 * U; X.save(); X.globalAlpha *= e.a; block(0, py - fh / 2 + e.y, W, fh + V.bottom + 40, INK); orbDisc(D.k, m + q, py + e.y, q); T(EAT[O.fam], m + q * 2 + 14 * U, py + e.y, z(21), c.bg, 1, 'left'); if (n) T('Used ' + n + (n === 1 ? ' time' : ' times'), W - m, py + e.y, z(14), WHITE, 1, 'right'); X.restore(); }
    // to the neighbours
    const A = KEYS.filter(have), i = A.indexOf(D.k); if (A.length > 1 && inn && !D.close) steps(ny + 92 * U * 0.1, big, s(2.5).a, d => open(A[(i + d + A.length) % A.length], { x: d < 0 ? 0 : W, y: ny, r: 0 }, d));
    X.restore(); if (D.close && D.o < 0.4) { X.save(); X.globalAlpha *= 1 - D.o / 0.4; orbDisc(D.k, cell.x, cell.y, cell.r); X.restore(); }
    if (inn && !D.close) hit('back', m + backR(), head(), backR() * 2 + 12, backR() * 2 + 12, () => api.back());
  }
  const nextTo = d => { const A = KEYS.filter(have), i = A.indexOf(det.k); if (A.length > 1) open(A[(i + d + A.length) % A.length], { x: d < 0 ? 0 : V.W, y: V.H * 0.35, r: 0 }, d); };

  // ---------- the end of a run: a poster of how it ended ----------
  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'), th = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
  const CAP = 0.72, BODY = Pal.BALL || 0.86; // CAP: height of a figure, BODY: the white circle inside what Pal.draw calls r
  /** The poster keeps the colour of the field. In a light universe white would be lost, so there your own colour floods it. */
  function ground(key, c) { const L = look(key); if (!L.bg) return { bg: c, bad: INK }; const g = lum(L.bg) > 0.5 ? L.you : L.bg; return { bg: key === 'space' ? '#2b2070' : lum(g) < 0.012 ? c : g, bad: lum(L.bg) < 0.045 ? L.bad : INK }; }
  /** Figures set by the eye: equal air between the shapes, round and slanted sides closer. Everything in units of the size. */
  const SIDE_L = { 0: 0.013, 3: 0.004, 4: 0.02, 6: 0.013, 8: 0.01, 9: 0.013 }, SIDE_R = { 0: 0.013, 3: 0.01, 5: 0.01, 6: 0.013, 7: 0.006, 8: 0.01, 9: 0.013 };
  const figures = s => once('fig' + s, () => { X.font = face(200); X.textAlign = 'left'; X.textBaseline = 'alphabetic'; let e = 0; const list = [...s].map((ch, i) => { const m = X.measureText(ch), l = -m.actualBoundingBoxLeft / 200, r = m.actualBoundingBoxRight / 200, x = e + (i ? 0.034 - (SIDE_R[s[i - 1]] || 0) : 0) - l - (SIDE_L[ch] || 0); e = x + r; return { ch, x }; }); return { list, w: e - (SIDE_R[s[s.length - 1]] || 0) }; });
  /** What stands under the score. First the one big thing: a new orb, or what your coins buy next. The next orb is only one quiet line. */
  function wishes(R) {
    const orb = R.rows.find(G => G.t === 'orb'), had = Math.max(0, S.coins - R.coins), w = []; let b = R.rows.find(G => G.t === 'pal' || G.t === 'place'); if (!b && magCost()) b = { t: 'magnet', k: 'magnet', of: magCost(), v: Math.min(S.coins, magCost()), from: Math.min(had, magCost()), ready: magCan() };
    if (R.news) w.push({ t: 'news', k: R.news, now: true }); if (b) w.push({ ...b, now: b.ready && b.from < b.of && b.t !== 'magnet' }); if (orb && !R.news) w.push({ ...orb }); return w;
  }
  /** Two buttons will stand side by side just above 'Tap to play again' one day (watch to go on, double coins). Give this their height and everything above moves up. */
  const LATER = 0;
  function overL() {
    const R = over.R, K = over.K, W = V.W, H = V.H, key = [W, H, V.top, V.bottom, over.share].join(); if (over.L && over.L.key === key) return over.L;
    const m = M(), U = u(), s = String(R.score), lines = s.length > 4 ? [s.slice(0, -3), s.slice(-3)] : [s], o = { key, m, U, lines }, big = !over.share && over.w[0], now = big && big.now;
    // from the floor up
    const F = over.share ? H - m : floor(), g = clamp((H - 568) / 300, 0, 1); o.tap = F - 6 * U; const top = V.top + (over.share ? m : 0), rows = over.share || now ? 0 : over.w.length - 1; o.big = 25 * U;
    if (over.share) { o.info = F - 62 * U; } else if (now) { o.h2 = o.tap - LATER * U - 48 * U; o.h1 = o.h2 - 54 * U; o.h0 = o.h1 - 40 * U; o.hr = W * 1.25; o.hx = W * 0.66; o.hy = o.h0 - 30 * U - (o.hr - Math.sqrt(o.hr * o.hr - Math.pow(o.hx - m, 2))); o.info = o.hy - 24 * U; }
    else if (!big) o.info = o.tap - LATER * U - 40 * U;
    else { o.bar = o.tap - LATER * U - 34 * U; o.h2 = o.bar - 27 * U; o.h1 = o.h2 - 30 * U; o.gap = lerp(25, 30, g) * U; o.row = o.h1 - lerp(40, 50, g) * U - (rows - 1) * o.gap; o.info = o.row - (rows ? lerp(30, 40, g) * U : 0); }
    const best = K.best, inside = !best && K.k !== 'dart', w0 = W - m * 2, room = o.info - 24 * U - top, wide_ = Math.max(...lines.map(l => figures(l).w), lines.length > 1 ? figures('000').w : 0), lead = 0.115;
    let px = Math.min(w0 / wide_, room * (lines.length > 1 ? lerp(0.165, 0.2, g) : s.length < 2 ? 0.2 : 0.3) / CAP); o.px = px; o.sh = lines.length * px * CAP + (lines.length - 1) * px * lead; o.step = px * (CAP + lead);
    const pal = K.pal === 'nib' ? 0.66 : K.pal ? 0.84 : 1, icons = top + (over.share ? 0 : m * 0.7 + 52 * U);
    if (best) { o.bestY = o.info - 40 * U; o.base = o.bestY - 34 * U; } else o.base = o.info - 25 * U; // base: the foot of the last line of the score
    if (inside) { // the score is cut out of the black thing, and you are under it
      const wall = K.k === 'wall', pad = Math.min(38 * U, px * 0.3), h = o.sh + pad * 2, free = o.info - 26 * U - icons - h, R0 = Math.min(W * 0.33, free * (wall ? 0.5 : 0.56)) * pal, spare = Math.max(0, free - R0 * (wall ? 1.66 : 1.5)); o.R = R0;
      if (wall) { const s = K.px < K.gap ? 1 : -1; o.side = s; o.top = icons + spare * 0.45; o.bot = o.top + h; o.x = s > 0 ? Math.max(m + R0 * 1.14, W * 0.42) : Math.min(W - m - R0 * 1.14, W * 0.58); o.y = o.bot + R0 * 0.74; { const F = figures(lines[lines.length - 1]), n = F.list.length - 1; o.edge = m + px * (s > 0 ? (F.list[n].x + F.w) / 2 : F.list[1] ? F.list[1].x / 2 : F.w / 2); } o.base = o.bot - pad; }
      else { const s = K.px < K.x ? -1 : 1, t0 = icons + spare * 0.28; o.base = t0 + o.sh; o.x = W / 2 + s * Math.max(0, W / 2 - m - R0); o.y = Math.min(o.base + 26 * U + R0 * 1.02 + spare * 0.12, o.info - 30 * U - R0); o.bx = W / 2 - s * W * 0.12; o.br = Math.max(W * 0.76, o.sh + 90 * U); const a = Math.asin(clamp((o.x - o.bx) / o.br, -0.8, 0.8)); o.by = Math.max(o.y - R0 * 0.28 - Math.cos(a) * o.br, o.base + 34 * U - o.br); }
    } else {
      const zb = o.base - o.sh - 20 * U, zh = zb - top, a = best ? 0.9 : K.a, c = Math.cos(a), q = Math.sin(a), up = q < -0.3; let r = Math.min(W * 0.325, zh * (up ? 0.25 : 0.29)) * pal; if (best) r = Math.min(W * 0.27, zh * 0.3) * pal;
      o.R = r; o.x = best ? W / 2 : clamp(W / 2 + c * W * 0.17, r * 0.84, W - r * 0.84); o.y = best ? top + zh * 0.54 : up ? top + r + 14 * U + zh * 0.03 : clamp(top + zh * (0.56 + 0.16 * q), top + r, zb - r - 6 * U);
      if (!best && !up && Math.abs(c) > 0.8) o.y = Math.max(o.y, icons + r * 0.2 + r); let h = r * (best ? 0.16 : 0.66), hx, hy; // the head bites into you. Its tail leaves the page, or ends before the score
      for (let i = 0; i < 24; i++) { const d = r + h * (best ? 0.9 : 0.5); hx = o.x - c * d; hy = o.y - q * d; const ty = hy - q * h * 5.2, tx = hx - c * h * 5.2; if (hy + h < zb && (ty < zb || tx < -20 || tx > W + 20 ? (q >= 0 || hy + (tx < 0 ? hx / Math.max(0.01, c) * -q : (W - hx) / Math.max(0.01, -c) * -q) + h * 0.3 < zb || ty < zb) : false)) break; h *= 0.93; }
      o.h = h; o.hx0 = hx; o.hy0 = hy; o.a = a; o.zb = zb;
    }
    return over.L = o;
  }
  /** How far the camera has jumped: f 0..1, r the size of the dot, and where the dot is. */
  function jump(L, t) { const r0 = 10.5, q = clamp((t - 0.09) / 0.33, 0, 1), e = calm ? 1 : 1 - Math.pow(1 - q, 2.6), r = r0 * Math.pow(L.R / r0, e), f = (r - r0) / (L.R - r0); return { f, r, x: lerp(over.K.px, L.x, f), y: lerp(over.K.py, L.y, f), s: r / r0 }; }
  api.cam = t => { if (!over.R) opened(); if (!over.R) return null; const J = jump(overL(), t); return { ...J, px: over.K.px, py: over.K.py, bg: over.bg }; };
  function opened() { const R = Game.result, K = Game.hit; if (!R || !K) return; const g = ground(K.uni, K.col); over = { R, K: { ...K, best: R.isBest && K.was > 0 }, bg: g.bg, bad: g.bad, w: wishes(R), n: 0 }; api.ground = g.bg; }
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
    if (K.best) { const e = come(0.56), s = 'New best'; T(s, m - 1, L.bestY + e.y, size(s, 34 * U, W - m * 2), WHITE, e.a, 'left'); }
    // one line on the grid: flush left, flush right, the same air between
    { const e = come(0.6), p = z(13), y = L.info + e.y, cs = '+' + (R.coins || 0), last = K.best ? 'Was ' + K.was : R.isBest ? 'First score' : R.rank > 1 ? th(R.rank) + ' best' : 'Best ' + R.best, it = [[MODES[R.mode].name], [clock(R.time)], [cs, 1], [last]].map(([s, n]) => ({ s, n, w: wide(s, p) + (n ? p * 1.4 : 0) })), gap = (W - m * 2 - it.reduce((a, b) => a + b.w, 0)) / 3; let x = m; for (const q of it) { if (q.n) { over.cx = x + p * 0.55; over.cy = y; X.save(); X.globalAlpha *= e.a; Uni.chip(x + p * 0.55, y, p * 0.5, 0.25); X.restore(); T(q.s, x + p * 1.4, y, p, k, e.a, 'left'); } else T(q.s, x, y, p, k, e.a, 'left'); x += q.w + gap; } }
    if (over.share) return; const G = over.w[0];
    const meet = G => { tap(); Game.quit(); if (G.t === 'magnet') { tab = 'pal'; tabX = 0; go('pals'); } else show(G.t, G.k); };
    if (inn) hits.unshift({ id: 'start', x: 0, y: 0, w: V.W, h: V.H, act: null, down: 1 });
    if (G && G.now) moment(L, G, t, gone, meet); else if (G) next(L, G, t, come, k, meet);
    { const e = come(0.8), w = G && G.now ? over.ink : k; T('Tap to play again', m, L.tap + e.y, z(14), w, e.a, 'left'); }
    [['quit', 'home', m + 11 * U, 1], ['share', 'share', W - m - 10 * U, Game.canShare()]].forEach(([id, ic, x, yes]) => { if (!yes) return; const e = come(0.7); X.save(); X.globalAlpha *= e.a; held(id, x, head(), () => icon(ic, x, head(), 11.5 * U, WHITE)); X.restore(); hit(id, x, head(), backR() * 2 + 12, backR() * 2 + 12, id === 'quit' ? leave : () => { tap(); Game.share(); }); });
  }
  const nameOf = G => G.t === 'orb' || G.t === 'news' ? ORBS[G.k].name : G.t === 'magnet' ? 'Longer magnet' : thing(G.t, G.k).name;
  const FLY = 0.42, flies = R => calm ? 0 : Math.min(14, R.coins || 0), flyAt = i => 0.78 + i * 0.045;
  const landed = t => { const n = flies(over.R); if (!n) return 1; let k = 0; for (let i = 0; i < n; i++) if (t >= flyAt(i) + FLY) k++; if (inn && k > (over.landed || 0)) { over.landed = k; Snd.fx('pop', { how: 'gold', n: Math.min(12, k) }); buzz('tick'); } return k / n; };
  /** The coins of this run fly from the line of facts to where they count. */
  function flight(t, x, y) { if (!inn) return; const n = flies(over.R); for (let i = 0; i < n; i++) { const q = (t - flyAt(i)) / FLY; if (q <= 0 || q >= 1) continue; const k = q * q * (3 - 2 * q), a = hash(i + 3) - 0.5; Uni.chip(lerp(over.cx, x, k) + Math.sin(k * Math.PI) * a * 90 * u(), lerp(over.cy, y, k) - Math.sin(k * Math.PI) * 30 * u() * (1 + a), (8 - k * 2) * u(), q * 9 + i); } }
  /** A thing you want, as a picture. */
  function wish(G, x, y, r, back) { if (r < 2) return;
    if (G.t === 'pal') Pal.draw(G.k, x, y, r * 1.1, { t: V.t, edge: 0, on: near(Pal.ink(G.k), back) ? back : undefined });
    else if (G.t === 'place') { X.save(); X.fillStyle = WHITE; disc(x, y, r); X.beginPath(); X.arc(x, y, Math.max(0, r - 4 * u()), 0, TAU); X.clip(); view(G.k, x - r, y - r, r * 2, r * 2); X.restore(); }
    else if (G.t === 'magnet') { X.fillStyle = WHITE; disc(x, y, r); toolSign('magnet', x, y - r * 0.1, r * 0.5, '#ff4a3d', WHITE); }
    else orbDisc(G.k, x, y, r);
  }
  /** Not there yet: how many coins are left, a bar, and the thing itself looking over the lower edge. */
  function next(L, G, t, come, k, meet) {
    const W = V.W, U = L.U, m = L.m, p = z(13), r = 60 * U, x = W - m - r * 0.95, orb = G.t === 'orb', bx = x - r - 36 * U - m; let y = L.row;
    const quiet = over.w.slice(1).find(o => o.t === 'orb'); if (quiet) { const e = come(0.64), n = quiet.of - quiet.v, s = n + (n === 1 ? ' more orb to unlock ' : ' more orbs to unlock ') + nameOf(quiet); T(s, m, y + e.y, size(s, p, W - m * 2), k, e.a, 'left'); }
    const e = come(0.7), q = clamp((t - 0.72) / 0.36, 0, 1), top = V.H - 2 * r * 0.84 * spring(q) * (inn ? 1 : 1 - ease(tt / 0.2)); if (q > 0) held('meet', x, V.H, () => wish(G, x, top + r, r, over.bg));
    const part = orb ? 1 : landed(t), v = lerp(G.from, G.v, part), left = Math.max(0, Math.round(G.of - v)), full = clamp(v / G.of, 0, 1), name = nameOf(G), done = !orb && left <= 0;
    const a = orb ? left + (left === 1 ? ' more orb' : ' more orbs') : done ? 'Get ' + name : left + (left === 1 ? ' more coin' : ' more coins'), b = done ? 'You have the coins' : G.t === 'magnet' ? 'for a longer magnet' : (orb ? 'to unlock ' : 'to get ') + name;
    T(a, m - 1, L.h1 + e.y, size(a, 28 * U, bx + 10 * U), k, e.a, 'left'); T(b, m, L.h2 + e.y, size(b, z(18), bx + 8 * U), k, e.a, 'left');
    const h = 14 * U, y1 = L.bar + e.y, fill = near(over.bg, GOLD) ? WHITE : GOLD, bump = !orb && over.landed && part < 1 ? 2 * U : 0; X.save(); X.globalAlpha *= e.a; block(m, y1 - h / 2 - bump / 2, bx, h + bump, mix(over.bg, INK, 0.45)); block(m, y1 - h / 2 - bump / 2, bx * full, h + bump, fill); X.restore();
    if (orb) return; flight(t, m + bx * full, y1); if (G.ready) { hit('meet', x, V.H - r * 0.84, r * 2, r * 1.7, () => meet(G)); hit('meet', m + bx / 2, (L.h1 - 22 * U + L.bar + 10 * U) / 2, bx + 20, L.bar - L.h1 + 32 * U, () => meet(G)); } // otherwise a tap here plays again, like everywhere else
  }
  /** Something new: it comes up over the edge like a new world and takes the lower part of the page. */
  function moment(L, G, t, gone, meet) {
    const W = V.W, U = L.U, m = L.m, q = clamp((t - 0.66) / 0.42, 0, 1), rise = calm ? 1 : spring(q), orb = G.t === 'news', place = G.t === 'place', bg = orb ? orbInk(G.k).bg : place ? lbg(G.k) : Pal.bg(G.k), ink = on(bg), y = L.hy + (1 - rise + gone) * (V.H - L.hy + 40), dy = y - L.hy; over.ink = q > 0.5 ? ink : on(over.bg); if (q <= 0) return; if (inn && !over.un) { over.un = 1; Snd.fx('unlock'); buzz('chain'); }
    X.save(); X.beginPath(); X.arc(L.hx, y + L.hr, L.hr, 0, TAU); X.fillStyle = bg; X.fill(); if (near(bg, over.bg)) { X.strokeStyle = WHITE; X.lineWidth = 6; X.stroke(); } const c = ink;
    const r = Math.min(W * 0.18, (V.H - V.bottom - L.hy) * 0.3), x = W - m - r, cy = (L.h0 + L.h2) / 2 + dy - 6 * U, pop = calm ? 1 : Math.max(0.001, spring(clamp((t - 0.82) / 0.3, 0, 1))), w = W - m * 2 - r * 2 - 14 * U; if (orb) Uni.sign(G.k, x, cy, r * 0.8 * pop, orbInk(G.k).c, bg); else wish(G, x, cy, r * pop, bg);
    const name = nameOf(G); T(orb ? 'New orb' : place ? 'You can get a new place' : 'You can get', m, L.h0 + dy, size('You can get a new place', z(15), w), c, 1, 'left'); T(name, m - 2, L.h1 + dy, size(name, 52 * U, w), c, 1, 'left');
    if (orb) T('In your next run', m, L.h2 + dy, size('In your next run', z(15), w), c, 1, 'left'); else { const bw = Math.min(w, 190 * U), bh = 44 * U, dark = near(bg, GOLD), f = dark ? INK : GOLD, i = dark ? WHITE : INK; held('meet', m + bw / 2, L.h2 + dy, () => { block(m, L.h2 + dy - bh / 2, bw, bh, f); T('Get', m + 14 * U, L.h2 + dy, z(18), i, 1, 'left'); pursed(m + bw - 14 * U, L.h2 + dy, G.of, z(16), i); }); }
    const G2 = over.w[1]; if (orb && G2 && G2.ready) { const s = 'Get ' + nameOf(G2), p = z(14), sw = wide(s, p); T(s, W - m, L.tap + dy, p, c, 1, 'right'); hit('meet', W - m - sw / 2, L.tap, sw + 24, 48, () => meet(G2)); } X.restore();
    if (!orb) { flight(t, x, cy); hit('meet', W / 2, (L.h0 + L.h2) / 2, W - m, L.h2 - L.h0 + 50 * U, () => meet(G)); }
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
    if (v === 'home') return { ...homeDot(), i: INK, id: 'start' };
    if (v === 'settings') return { ...B, c: WHITE, i: INK }; if (v === 'scores') return { ...B, c: INK, i: WHITE };
    if (v === 'orbs' || v === 'pals') return { ...B, c: WHITE, i: INK }; if (v === 'pal' || v === 'place') { const c = kind === v ? say3(v === 'pal' ? pbg(pick) : lbg(pick)) : WHITE; return { ...B, c, i: other(c) }; }
    if (v === 'pause') { const L = pauseL(); return { x: V.W / 2, y: L.y, r: L.r * (calm ? 1 : 1 + 0.02 * Math.sin(V.t * 3)), g: 1, c: WHITE, i: INK, id: 'resume' }; }
    if (v === 'over') return null; // the big dot of the poster is this dot: overS keeps `dot` up to date
    if ((v === 'play' || v === 'count') && g) return { x: g.p.x, y: g.p.y, r: 10.5, g: 0, c: field().you, i: INK, gone: 1 };
    return null;
  }
  function theDot(dt) {
    const d = dotAt(cur, dt); if (!d) return; const q = clamp((tt - (prev === 'play' && cur === 'over' ? wait + 0.12 : 0)) / 0.4, 0, 1), k = calm ? ease(q) : cur === 'play' || cur === 'count' ? ease(q) : spring(q), born = !prev || (prev === 'play' && cur === 'over') || !started; if (d.gone && q >= 1) return; if (d.gone && prev === 'home') { Object.assign(dot, { x: d.x, y: d.y }); X.fillStyle = WHITE; const r = lerp(was.r, d.r, k); X.globalAlpha = 1; disc(d.x, d.y, r); glyph(d.x, d.y, r, 1, INK, 1 - q * 3); return; } if (d.gone && !was.r) return;
    const x = born ? d.x : lerp(was.x, d.x, k), y = born ? d.y : lerp(was.y, d.y, k), r = Math.max(0, born ? d.r * k : lerp(was.r, d.r, k)), c = q >= 1 || born ? d.c : mix(was.c, d.c, ease(tt / 0.25)), g = born ? d.g : lerp(was.g, d.g, ease(q)), ink = q >= 1 || born ? d.i : mix(was.i || INK, d.i, ease(tt / 0.25)); Object.assign(dot, { x, y, r }); Object.assign(seen, { c: c[0] === '#' ? c : d.c, g, i: d.i });
    if (d.g === 1 && !calm && q >= 1) { X.strokeStyle = WHITE; for (let i = 0; i < 2; i++) { const v = (V.t * 0.42 + i / 2) % 1; X.globalAlpha = 0.5 * (1 - v) * clamp((tt - 0.4) * 3, 0, 1); ring(x, y, r + v * (cur === 'home' ? Math.min(30, r * 0.6) : 15 * u()), 3); } X.globalAlpha = 1; }
    held(d.id, x, y, () => { if (cur === 'home' && S.pal) { const w = calm ? 1 : spring((tt - 0.3) / 0.35); if (w > 0.05) Pal.draw(S.pal, x, y, r / BODY * w, { t: V.t, exact: 1, on: col() }); } X.fillStyle = c; disc(x, y, r); glyph(x, y, r, g, ink); if (api.debug && d.g) note('dot', d.id, x - r, y - r, r * 2, r * 2, 1); });
  }

  // ---------- going from one screen to the next ----------
  const VIEW = { home, play, pause, count: counting, settings, scores, orbs, pals, pal, place, over: overS }, same = v => v === 'home' || v === 'settings', paint = (v, a = 1) => { if (v === 'play' || v === 'count') return; X.globalAlpha = a * (v === 'pause' ? 0.9 : 1); X.fillStyle = v === 'scores' ? WHITE : v === 'orbs' || v === 'pals' ? INK : v === 'over' ? over.bg || col() : v === 'pal' ? pbg(pick) : v === 'place' ? lbg(pick) : col(); X.fillRect(0, 0, V.W, V.H); X.globalAlpha = 1; };
  const reach = (x, y) => Math.hypot(Math.max(x, V.W - x), Math.max(y, V.H - y)) + 10;
  function go(v) {
    if (v === 'pause' && cur === 'count') { /* the count was interrupted */ } else if (v === cur && started) return; if (!VIEW[v]) return; Object.assign(was, { x: dot.x, y: dot.y, r: dot.r, c: seen.c, g: seen.g, i: seen.i });
    if (cur === 'play' && Game.g) Object.assign(was, { x: Game.g.p.x, y: Game.g.p.y, r: 10.5, c: field().you, g: 0, i: INK }); const y = prev && tt < 0.4 && swAt(cur) && sw0 != null ? sw0 : swAt(cur) ? swAt(cur).y : null; sw0 = started && y != null && swAt(v) ? y : null;
    if (v === 'pals') { tabT = 9; for (const k of PLKEYS) shoot(k); } if (v === 'over' && Game.result) for (const G of Game.result.rows) if (G.t === 'place') shoot(G.k);
    colWas = colNow; prev = started ? cur : null; cur = v; tt = 0; from = { ...last }; hits = []; press = null; count = 0; erase = 0; if (v !== 'orbs') det = null; Demo.stop(); if (prev === 'home' && v === 'play') Object.assign(was, { x: dot.x, y: dot.y }); if (v === 'home') bestA = { m: null, d: 1, t: 9 };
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
    last = { x, y }; const h = find(x, y); swipe = cur === 'pal' || cur === 'place' || (cur === 'orbs' && det && !det.close) ? { x, y } : null; if (!h) return cur !== 'play' && cur !== 'count'; // a finger laid down during 3, 2, 1 already steers
    if (h.down) { if (cur === 'over' && Game.endT !== undefined && Game.endT < (Game.result && Game.result.news ? 1.5 : Game.result && (Game.result.isBest || (over.w && over.w[0] && over.w[0].now)) ? 1.1 : 0.6)) return true; if (cur === 'home' && prev && tt < 0.22) return true; buzz('soft'); Game.start(x, y); if (cur !== 'play') go('play'); return true; }
    if (!pr[h.id]) pr[h.id] = { v: 0, s: 0 }; press = { id: h.id, h, inside: true }; pr[h.id].v = Math.max(pr[h.id].v, 0.45); return true;
  }
  let swipe = null;
  function move(x, y) { last = { x, y }; if (press) { const h = press.h; press.inside = x >= h.x - 14 && x <= h.x + h.w + 14 && y >= h.y - 14 && y <= h.y + h.h + 14; } if (swipe && Math.abs(x - swipe.x) > 24) press = null; }
  function up(x, y) {
    const p = press, s = swipe; press = null; swipe = null; if (x > -900) last = { x, y }; if (s && x > -900 && (det || cur !== 'orbs') && Math.abs(x - s.x) > 44 && Math.abs(x - s.x) > Math.abs(y - s.y) * 1.2) { const d = x < s.x ? 1 : -1; if (cur !== 'orbs') turn(d); else nextTo(d); return; }
    if (!p) return; const h = p.h, inside = x >= h.x - 14 && x <= h.x + h.w + 14 && y >= h.y - 14 && y <= h.y + h.h + 14; if (inside && h.act) h.act();
  }
  /** Android's back button. */
  function back() {
    if (cur === 'home') return false; const b = () => { Snd.fx('back'); buzz('tick'); };
    if (cur === 'play') { if (!Game.g || Game.g.over) return true; b(); Game.pause(); if (cur === 'play') go('pause'); } else if (cur === 'pause') { tap(); last = { x: V.W / 2, y: pauseL().y }; go('count'); } else if (cur === 'count') go('pause');
    else if (cur === 'pal' || cur === 'place') { tab = cur; tabX = cur === 'pal' ? 0 : 1; b(); last = { x: M() + backR(), y: head() }; go('pals'); } else if (cur === 'orbs' && det) { if (!det.close) { b(); det.close = 1; } } else if (cur === 'over') { last = { x: M() + backR(), y: head() }; leave(); } else { b(); last = { x: M() + backR(), y: head() }; go('home'); } return true;
  }
  document.addEventListener('visibilitychange', () => { press = null; if (document.hidden && cur === 'count') go('pause'); });
  const read = { screen: () => cur === 'count' ? 'pause' : cur, view: () => cur, counting: () => cur === 'count', hits: () => hits };
  for (const k in read) Object.defineProperty(api, k, { get: read[k] });
  return Object.assign(api, { draw, down, move, up, back, go, lesson });
})();
