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
  let swX = null, bestA = { m: null, d: 1, t: 9 }, det = null, erase = 0, erased = 0, pick = null, pickT = 0, gotT = 9, count = 0, taught = { d: 0, x: 0, y: 0, hide: 0, g: null }, hint = 0, over = {}, sw0 = null, lastGlyph = 1, home0 = { x: 0, y: 0 }, knobs = {};
  const dot = { x: 0, y: 0, r: 0 }, was = { x: 0, y: 0, r: 0, c: WHITE, g: 1 }, seen = { c: WHITE, g: 1 }, log = [];
  const api = { debug: false, log, dot };

  // ---------- the grid every screen shares ----------
  const u = () => clamp(Math.min(V.W / 412, V.H / 892), 0.8, 1.5), M = () => clamp(V.W * 0.06, 20, 48), z = n => Math.max(13, n * u());
  const col = () => inn ? Game.col() : colWas, head = () => V.top + M() * 0.7 + 26 * u(), floor = () => V.H - V.bottom - M() * 0.8, backR = () => 24 * u();
  const uses = k => S.use[k] || 0, lvl = k => LEVELS.filter(n => uses(k) >= n).length, have = k => S.orbs >= ORBS[k].need;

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

  // ---------- small signs, all drawn with the same stroke ----------
  function icon(k, x, y, s, c, back) {
    X.save(); X.translate(x, y); X.scale(s / 12, s / 12); X.fillStyle = X.strokeStyle = c; X.lineWidth = 2.8; X.lineCap = X.lineJoin = 'round'; const line = (...p) => { X.beginPath(); p.forEach((v, i) => i % 2 ? 0 : i ? X.lineTo(v, p[i + 1]) : X.moveTo(v, p[i + 1])); };
    if (k === 'pals') { disc(0, 1.6, 9.4); X.beginPath(); X.moveTo(-8.6, -2); X.lineTo(-7.6, -10); X.lineTo(-1.6, -6.4); X.closePath(); X.moveTo(8.6, -2); X.lineTo(7.6, -10); X.lineTo(1.6, -6.4); X.closePath(); X.fill(); X.stroke(); if (back) { X.fillStyle = back; disc(-3.6, 0.4, 1.9); disc(3.6, 0.4, 1.9); } }
    else if (k === 'orbs') { disc(-5, 4.5, 5.6); ring(6, 4.8, 4.2, 2.8); disc(1.2, -6.4, 4.4); }
    else if (k === 'scores') { X.beginPath(); X.roundRect(-3.2, -10.5, 6.4, 21, 2); X.roundRect(-11.6, -2.5, 6.4, 13, 2); X.roundRect(5.2, 2.5, 6.4, 8, 2); X.fill(); }
    else if (k === 'settings') { line(-10.5, -5.5, 10.5, -5.5); X.stroke(); line(-10.5, 5.5, 10.5, 5.5); X.stroke(); disc(4.5, -5.5, 4.4); disc(-4.5, 5.5, 4.4); }
    else if (k === 'home') { X.beginPath(); X.moveTo(0, -9.5); X.lineTo(10, -1); X.lineTo(7.6, -1); X.lineTo(7.6, 9); X.lineTo(-7.6, 9); X.lineTo(-7.6, -1); X.lineTo(-10, -1); X.closePath(); X.fill(); X.stroke(); if (back) { X.fillStyle = back; X.beginPath(); X.roundRect(-2.6, 2.4, 5.2, 8.2, 1.4); X.fill(); } }
    else if (k === 'share') { line(0, 4, 0, -10); X.stroke(); line(-5, -5.4, 0, -10.4, 5, -5.4); X.stroke(); line(-9, 1.5, -9, 9.5, 9, 9.5, 9, 1.5); X.stroke(); }
    else if (k === 'again') { ring(0, 0.6, 8.8, 2.8, -0.75, 4.1); X.beginPath(); X.moveTo(9.6, -11); X.lineTo(9.6, -3.4); X.lineTo(2, -3.4); X.closePath(); X.fill(); }
    else if (k === 'music') { disc(-5.4, 7.4, 3.9); disc(6.8, 5, 3.9); line(-2.7, 7, -2.7, -7, 9.5, -9.4, 9.5, 4.6); X.stroke(); line(-2.7, -3.6, 9.5, -6); X.stroke(); }
    else if (k === 'sound') { X.beginPath(); X.moveTo(-10.4, -3.6); X.lineTo(-6, -3.6); X.lineTo(0, -8.8); X.lineTo(0, 8.8); X.lineTo(-6, 3.6); X.lineTo(-10.4, 3.6); X.closePath(); X.fill(); X.stroke(); ring(0.6, 0, 5.8, 2.6, -0.85, 0.85); ring(0.6, 0, 10.6, 2.6, -0.85, 0.85); }
    else if (k === 'left' || k === 'right') { const q = k === 'left' ? 1 : -1; line(4 * q, -8, -4 * q, 0, 4 * q, 8); X.lineWidth = 3.4; X.stroke(); }
    X.restore();
  }
  /** Inside the dot: 1 is the play sign, -1 is the way back, 2 is next. */
  function glyph(x, y, r, g, c, a = 1) {
    if (r < 13 || a <= 0) return; X.save(); X.globalAlpha *= a; X.translate(x, y); X.fillStyle = X.strokeStyle = c; X.lineJoin = X.lineCap = 'round';
    const p = clamp(g, 0, 1), b = clamp(-g, 0, 1);
    if (p > 0.02) { const s = r * 0.36 * p; X.lineWidth = s * 0.42; X.beginPath(); X.moveTo(-s * 0.62, -s * 0.92); X.lineTo(s * 0.98, 0); X.lineTo(-s * 0.62, s * 0.92); X.closePath(); X.fill(); X.stroke(); }
    if (b > 0.02) { const s = r * 0.3 * b; X.lineWidth = r * 0.15; X.beginPath(); X.moveTo(s * 0.42, -s); X.lineTo(-s * 0.58, 0); X.lineTo(s * 0.42, s); X.stroke(); }
    X.restore();
  }
  function dart(x, y, a, r, c) { X.save(); X.translate(x, y); X.rotate(a); X.fillStyle = c; X.beginPath(); X.arc(0, 0, r, -1.76, 1.76); X.lineTo(-r * 5.2, 0); X.closePath(); X.fill(); X.restore(); }
  /** The colours of one orb: its disc and the sign on it. */
const SIGN = { gold: '#ffc928', space: '#ffb38a' };
Object.assign(SIGN, { storm: '#ffe23d', hole: '#2a1a86', beam: '#ffdf85' });
  function orbInk(k) { const L = Uni.look(k), plain = k === 'blast' || k === 'shield' || !L.bg, bg = plain ? L.orb : L.bg; return { bg, c: plain ? WHITE : SIGN[k] || L.you }; }
  function orbDisc(k, x, y, r, edge) { const q = orbInk(k); if (edge) { X.fillStyle = WHITE; disc(x, y, r + edge); } X.fillStyle = q.bg; disc(x, y, r); Uni.sign(k, x, y, r * 0.48, q.c, q.bg); }
  /** How a universe looks; orbs that act at once have none and borrow the colour of the day. */
  const look = k => { const L = Uni.look(k); return !k || k === 'blast' || k === 'shield' ? { ...L, bg: null } : L; };
  const dashes = (x, y, r, w, c) => { X.save(); X.strokeStyle = c; X.lineCap = 'butt'; const n = Math.max(8, Math.round(r * TAU / 12)), s = r * TAU / n; X.setLineDash([s * 0.5, s * 0.5]); ring(x, y, r, w); X.restore(); };

  // ---------- pieces that several screens use ----------
  const MODE = Object.keys(MODES);
  /** Easy, Medium, Hard. The same object on the home screen and in the top scores, so it travels between them. */
  const swAt = v => v === 'home' ? (S.runs ? { y: homeL().sw, a: 1 } : null) : v === 'scores' ? { y: head() + backR() + 18 * u() + 27 * u(), a: 1 } : null;
  function modeSwitch(dt) {
    const a = swAt(cur), b = prev && swAt(prev); if (!a && !(b && tt < 0.25)) { sw0 = null; return; } let y, al = 1;
    if (a) { const q = clamp((tt - 0.02) / 0.4, 0, 1); if (sw0 != null) y = lerp(sw0, a.y, calm ? ease(q) : spring(q)); else { inn = true; const e = at(cur === 'home' ? 2 : 1); y = a.y + e.y; al = e.a; } } else { const q = ease(tt / 0.2); y = b.y + q * 22; al = 1 - q; }
    const w = V.W - M() * 2, h = 54 * u(), x = V.W / 2, i = MODE.indexOf(S.mode), sw = (w - 10) / 3, want = x + (i - 1) * sw;
    if (swX === null || !a) swX = { x: want, v: 0 }; if (swX.w && swX.w !== w) { swX.x = want; swX.v = 0; } swX.w = w; const n = Math.ceil(dt / 0.008); for (let j = 0; j < n; j++) { const d = dt / n; swX.v += ((want - swX.x) * 620 - swX.v * (calm ? 50 : 36)) * d; swX.x += swX.v * d; }
    X.save(); X.globalAlpha = al; X.fillStyle = INK; pillPath(x, y, w, h); X.fill(); const squash = Math.min(8, Math.abs(swX.v) * 0.012), P = pr['mode' + i] ? pr['mode' + i].v : 0; X.fillStyle = WHITE; X.beginPath(); X.roundRect(clamp(swX.x - sw / 2 - squash, x - w / 2 + 5, x + w / 2 - 5 - sw - squash * 2), y - h / 2 + 5 + P * 2, sw + squash * 2, h - 10 - P * 4, h / 2 - 5); X.fill();
    const px = Math.min(...MODE.map(m => size(MODES[m].name, z(15), sw - 16)));
    MODE.forEach((m, j) => { const cx = x + (j - 1) * sw, k = clamp(1 - Math.abs(swX.x - cx) / (sw * 0.6), 0, 1), id = 'mode' + j; held(id, cx, y, () => T(MODES[m].name, cx, y, px, k > 0.5 ? INK : WHITE)); if (a) { inn = true; hit(id, x + (j - 1) * sw, a.y, sw, h, () => { if (S.mode === m) return; bestA = { m: S.mode, d: Math.sign(j - MODE.indexOf(S.mode)), t: 0 }; S.mode = m; keep(); Snd.fx('slide'); buzz('tick'); }); } });
    X.restore(); 
  }
  /** Title and the way back. */
  function header(s, c, keepOff = 0) { const e = at(0), x = M() + backR() * 2 + 16 * u(), max = V.W - x - M() - keepOff; T(s, x + (inn ? (1 - e.k) * -22 : 0), head(), size(s, 30 * u(), max), c, e.a, 'left'); hit('back', M() + backR(), head(), backR() * 2 + 12, backR() * 2 + 12, () => api.back()); }
  function pill(id, x, y, w, h, s, ic, fill, ink, e, act) { X.save(); X.globalAlpha *= e.a; held(id, x, y + e.y, () => { X.fillStyle = fill; pillPath(x, y + e.y, w, h); X.fill(); const px = size(s, z(15), w - 62 * u()), g = 11 * u(), tw = wide(s, px), l = x - (tw + g * 2 + 11 * u()) / 2; icon(ic, l + g, y + e.y, g * 0.86, ink, fill); T(s, l + g * 2 + 11 * u(), y + e.y, px, ink, 1, 'left'); }); X.restore(); hit(id, x, y, w, h, act); }

  // ---------- coins and friends ----------
  const CAST = ['dot', ...PKEYS], who = k => k === 'dot' ? { name: 'Dot', say: 'No trick. Just you', cost: 0 } : PALS[k], owns = k => k === 'dot' || S.pals.includes(k), me = () => S.pal || 'dot', pbg = k => k === 'dot' ? col() : Pal.bg(k);
  const canGet = () => PKEYS.some(k => !S.pals.includes(k) && PALS[k].cost <= S.coins);
  /** A coin and a number to the right of it. */
  function purse(x, y, n, px, c, a = 1) { if (a <= 0.004) return; X.save(); X.globalAlpha *= Math.min(1, a); Uni.chip(x, y, px * 0.52, 0.25); X.restore(); T(String(n), x + px * 0.95, y, px, c, a, 'left'); }
  function pursed(right, y, n, px, c, a) { purse(right - wide(String(n), px) - px * 0.95, y, n, px, c, a); }
  /* Nine tiles, edge to edge like a poster: colour is yours, dark is waiting, a gold shape is one you can have now. */
  function pcells() { const top = head() + backR() + 14 * u(), c = V.W > V.H * 0.95 ? 9 : 3, rows = Math.ceil(CAST.length / c), pw = V.W / c, ph = (V.H - V.bottom - top) / rows, r = Math.min(pw * 0.33, ph * 0.27, 90); return CAST.map((k, i) => ({ k, col: i % c, row: Math.floor(i / c), last: Math.floor(i / c) === rows - 1, x: pw * (i % c + 0.5), y: top + ph * (Math.floor(i / c) + 0.5), r, ph, pw })); }
  function pals() {
    header('Characters', WHITE, wide(String(S.coins), z(17)) + 44 * u()); { const e = at(0.6); pursed(V.W - M(), head(), S.coins, z(17), WHITE, e.a); }
    pcells().forEach((q, i) => {
      const e = at(1 + (q.row + q.col) * 0.6, 40), P = who(q.k), mine = owns(q.k), can = !mine && P.cost <= S.coins, here = me() === q.k, id = 'p' + i, px = z(15), ly = Math.min(q.y + q.ph / 2 - px * 1.3, q.y + q.r * 1.3 + px), cy = q.y - px * 0.9, x0 = Math.round(q.x - q.pw / 2), y0 = Math.round(q.y - q.ph / 2), w = Math.round(q.x + q.pw / 2) - x0, h = Math.round(q.y + q.ph / 2) - y0, bg = pbg(q.k);
      X.save(); X.globalAlpha *= e.a; X.fillStyle = mine ? bg : (q.row + q.col) % 2 ? '#1c1c23' : '#15151a'; X.fillRect(x0, y0 + e.y, w, h + (q.last ? V.bottom + 40 : 0)); if (here) { X.strokeStyle = WHITE; X.lineWidth = 6; X.strokeRect(x0 + 3, y0 + 3 + e.y, w - 6, h - 6); }
      const hop = can && !calm ? -Math.abs(Math.sin(V.t * 3 + i)) * 4 * u() : 0; held(id, q.x, cy, () => Pal.draw(q.k, q.x, cy + e.y + hop, q.r * (q.k === 'puff' ? 0.86 : q.k === 'dot' ? 0.7 : 1) * (inn ? 0.6 + 0.4 * e.k : e.k), mine ? { t: V.t + i, edge: q.k === 'dot' ? 0 : 0.12 } : { shade: can ? '#ffc928' : '#4d4d5a', edge: 0, t: 0.8 }));
      if (mine) T(P.name, q.x, ly + e.y, px, on(bg)); else purse(q.x - (px * 0.95 + wide(String(P.cost), px)) / 2 + px * 0.2, ly + e.y, P.cost, px, WHITE, can ? 1 : 0.75);
      X.restore(); hit(id, q.x, q.y, q.pw, q.ph, () => { tap(); pick = q.k; pickT = 0; gotT = 9; go('pal'); }); });
  }
  /** The scene that shows how something works: the real game, played by a painted finger. */
  function scene(kind, k, y0, y1, key, bg, dt, a) {
    const D = Demo.play(kind, k, { y0, y1 }, dt), g = D.g, L = Uni.look(key), end = clamp((D.end - D.t) * 5, 0, 1) * clamp(D.t * 5, 0, 1); X.save(); X.translate(V.W / 2, (y0 + y1) / 2); X.scale(Demo.ZOOM, Demo.ZOOM); X.translate(-V.W / 2, -(y0 + y1) / 2); X.globalAlpha *= a; Uni.under(g, key, V.t, dt); for (const o of g.orbs) Uni.orb(o, V.t); Uni.mate(g, V.t, dt); X.globalAlpha = 1; Uni.danger(g, key, V.t, L, null); Uni.you(g, key, V.t, L, { pop: 0, born: 1, dt }); Uni.over(g, key, V.t, dt); X.restore(); X.globalAlpha = 1;
    const fy = (y0 + y1) / 2 + (g.p.y - (y0 + y1) / 2) * Demo.ZOOM + 42, big = g.on.giant > 0 ? 22 : 0; X.save(); X.globalAlpha = 0.95 * a * end; finger(V.W / 2 + (g.p.x - V.W / 2) * Demo.ZOOM + 10, fy + big, 0.85, WHITE, INK, g.v > 60 ? 1 : 0); X.restore();
  }
  /** One character: what it does, shown live, and one button. */
  function pal(dt) {
    const k = pick; if (!k) return; if (inn) { pickT += dt; gotT += dt; } const W = V.W, m = M(), P = who(k), bg = pbg(k), c = on(bg), mine = owns(k), left = P.cost - S.coins, bot = floor(), bh = 60 * u(), by = bot - bh / 2, top = head() + backR(), e = at(0.5), a = e.a * ease(pickT / 0.2), v = clamp(pickT / 0.35, 0, 1), sl = calm ? 0 : (1 - spring(v)) * W * 0.3 * (pal.dir || 0);
    const sy = by - bh / 2 - 34 * u(), ny = sy - 44 * u(), r = 40 * u(), py = ny - 30 * u() - r, y1 = py - r - 14 * u(), y0 = top + 26 * u(), jump = gotT < 0.9 && !calm ? -Math.abs(Math.sin(gotT * 7)) * 30 * (1 - gotT / 0.9) : 0;
    if (inn) scene('pal', k, y0, y1, null, bg, dt, a); pursed(W - m, head(), S.coins, z(17), c, e.a);
    X.save(); X.globalAlpha *= a; Pal.draw(k, W / 2 + sl, py + e.y + jump, r * (k === 'dot' ? 0.75 : 1), { t: V.t, edge: 0.12, lx: Math.sin(V.t * 0.9), ly: Math.cos(V.t * 0.7) * 0.6, bite: k === 'nib' ? Math.max(0, Math.sin(V.t * 1.7) - 0.7) * 3 : 0 }); X.restore();
    if (gotT < 0.9 && !calm) for (let i = 0; i < 18; i++) { const b = i / 18 * TAU + hash(i) * 0.4, q = ease(gotT / 0.9), d = r * (1.2 + q * (1.4 + hash(i + 4))); Uni.chip(W / 2 + Math.cos(b) * d, py + Math.sin(b) * d, 9 * u() * (1 - gotT / 0.9), gotT * 9 + i); }
    T(P.name, W / 2 + sl * 0.6, ny + e.y, size(P.name, 40 * u(), W - m * 2), c, a); T(P.say, W / 2 + sl * 0.4, sy + e.y, size(P.say, z(17), W - m * 2), c, a);
    const e2 = at(1.6), w = W - m * 2, can = !mine && left <= 0, here = me() === k, dark = mine || can, s = here ? 'Play' : mine ? 'Choose' : can ? 'Unlock' : left + ' more', px = z(18), cost = can ? String(P.cost) : ''; X.save(); X.globalAlpha *= e2.a;
    held('get', W / 2, by, () => { if (!dark) { X.strokeStyle = c; X.lineWidth = 3.5; pillPath(W / 2, by + e2.y, w - 3.5, bh - 3.5); X.save(); X.clip(); X.globalAlpha *= 0.22; X.fillStyle = c; X.fillRect(W / 2 - w / 2, by + e2.y - bh / 2, w * clamp(S.coins / P.cost, 0, 1), bh); X.restore(); pillPath(W / 2, by + e2.y, w - 3.5, bh - 3.5); X.stroke(); } else { X.fillStyle = here ? WHITE : INK; pillPath(W / 2, by + e2.y, w, bh); X.fill(); }
      const ink = !dark ? c : here ? INK : WHITE, tw = wide(s, px) + (dark ? 0 : px * 1.6) + (cost ? px * 1.6 + wide(cost, px) + 8 * u() : 0); let x = W / 2 - tw / 2; if (dark) { T(s, x, by + e2.y, px, ink, 1, 'left'); if (can) purse(x + wide(s, px) + 12 * u() + px * 0.6, by + e2.y, cost, px, ink); } else purse(x + px * 0.55, by + e2.y, s, px, ink); }); X.restore();
    hit('get', W / 2, by, w, bh, () => { if (here) { buzz('soft'); Game.start(W / 2, by, { skip: 1 }); if (cur !== 'play') go('play'); } else if (mine) { S.pal = k === 'dot' ? null : k; keep(); gotT = 0.3; Snd.fx('toggle', true); buzz('chain'); } else if (can) { S.coins -= P.cost; S.pals.push(k); S.pal = k; keep(); gotT = 0; Snd.fx('unlock'); buzz('big'); } else { Snd.fx('back'); buzz('tick'); } });
    const turn = d => { const i = CAST.indexOf(k); pick = CAST[(i + d + CAST.length) % CAST.length]; pickT = 0; gotT = 9; pal.dir = d; Snd.fx('slide'); buzz('tick'); }; pal.turn = turn;
    [['prev', -1, m + 12], ['next1', 1, W - m - 12]].forEach(([id, d, x]) => { X.save(); X.globalAlpha *= e2.a; held(id, x, py, () => icon(d < 0 ? 'left' : 'right', x, py, 13 * u(), c)); X.restore(); hit(id, x, py, 56, 72, () => turn(d)); }); hit('back', m + backR(), head(), backR() * 2 + 12, backR() * 2 + 12, () => api.back());
  }
  /** The first times you are in a universe where you must do something: a dotted way to what you should do. Under all danger. */
  function guide(g, key, L) {
    if (g.les || g.over) return; const k = key; if (!['gold', 'giant', 'ice', 'reverse', 'mirror', 'ribbon'].includes(k) || !(g.on[k] > 1) || (S.use[k] || 0) + (g.used[k] || 0) > 3 || (g.did[k] || 0) >= 2) return;
    const from = k === 'mirror' ? g.twin : g.p; if (!from) return; let b = null, D = 1e9; for (const d of g.darts) if (d.in && !d.gone && !(d.drift > 0)) { const e = Math.hypot(d.x - from.x, d.y - from.y); if (e < D) { D = e; b = d; } } if (!b || D < 30) return; X.save(); X.strokeStyle = L.you || WHITE; X.lineCap = 'round'; X.lineWidth = 4; X.setLineDash([1, 11]); X.lineDashOffset = -V.t * 40;
    if (k === 'ribbon') { const ax = b.x + Math.cos(b.a) * 62, ay = b.y + Math.sin(b.a) * 62, s = Math.sign((from.x - ax) * -Math.sin(b.a) + (from.y - ay) * Math.cos(b.a)) || 1, ex = ax + Math.sin(b.a) * 80 * s, ey = ay - Math.cos(b.a) * 80 * s; X.beginPath(); X.moveTo(from.x, from.y); X.quadraticCurveTo(ax - Math.sin(b.a) * 30 * s, ay + Math.cos(b.a) * 30 * s, ex, ey); X.stroke(); X.setLineDash([]); ring(ex, ey, 9 + 2 * Math.sin(V.t * 6), 4); }
    else { X.beginPath(); X.moveTo(from.x, from.y); X.lineTo(b.x, b.y); X.stroke(); X.setLineDash([]); ring(b.x, b.y, b.r + 15 + 2.5 * Math.sin(V.t * 6), 4); } X.restore();
  }

  // ---------- the practice: big words on the field, under all danger ----------
  function lesson(g) {
    const L = g.les, f = field(), n = L.n, q = LESSONS[Math.min(n, 3)]; if (n < 0 || n > 3) return; const y = Math.max(V.top + 118 * u(), V.H * 0.19), max = V.W - M() * 2, good = L.done > 0, bad = L.oops > 0, s = good ? ['Good', 'Nice', 'Lovely', 'Yes'][n] : bad ? 'Ouch' : q.say, sub = good ? '' : bad ? 'Stay away from black' : q.sub, k = calm ? 1 : spring(clamp((good ? 1 - L.done : bad ? 1.6 - L.oops : L.t) / 0.3, 0, 1)), px = size(q.say, 54 * u(), max);
    X.save(); X.translate(V.W / 2, y); X.scale(0.7 + 0.3 * k, 0.7 + 0.3 * k); T(s, 0, 0, px, f.ink, clamp(k * 1.5, 0, 1)); X.restore(); if (sub) T(sub, V.W / 2, y + px * 0.5 + 24 * u(), size(sub, z(17), max), f.small, clamp(k, 0, 1));
    if (q.of > 1) for (let i = 0; i < q.of; i++) { const x = V.W / 2 + (i - (q.of - 1) / 2) * 30 * u(), yy = y + px * 0.5 + 62 * u(); X.fillStyle = X.strokeStyle = f.ink; if (i < L.got) { disc(x, yy, 10 * u()); X.strokeStyle = f.bg; X.lineCap = X.lineJoin = 'round'; X.lineWidth = 3; X.beginPath(); X.moveTo(x - 4.5 * u(), yy); X.lineTo(x - 1 * u(), yy + 3.6 * u()); X.lineTo(x + 4.8 * u(), yy - 3.6 * u()); X.stroke(); } else ring(x, yy, 8.6 * u(), 2.8); }
  }

  // ---------- home ----------
  function homeL() {
    const m = M(), W = V.W, U = u(), first = !S.runs, px = Math.min(size('Drift', 400, W - m * 2), V.H * 0.2), title = V.top + m * 1.1 + px * 0.42, hi = title + px * 0.5, gap = 10 * U;
    // from the floor up: the tiles, the mode, the best score with the coins, then open space for the dot
    const th = clamp(V.H * 0.222, 134, 250), ty = floor() - th, bh = 50 * U, w1 = Math.round((W - m * 2 - gap) * 0.54), x2 = m + w1 + gap, w2 = W - m - x2, sw = ty - gap - 27 * U, best = sw - 27 * U - 37 * U, lo = first ? floor() : best - 45 * U;
    const r = clamp(Math.min(W * 0.125, (lo - hi) * 0.23), 34, 74); return { m, px, title, gap, th, ty, bh, w1, x2, w2, sw, best, hi, lo, r, cx: W / 2, cy: first ? lerp(hi, lo, 0.46) : (hi + lo) / 2 };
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
  /** Where a friend sits in its tile: x (of the width), y and size (of the height). Always a little cropped, never the eyes. A new friend without a line here gets a place that suits most. */
  const POSE = { zip: [0.47, 0.78, 0.33], mix: [0.48, 0.78, 0.34], nib: [0.64, 0.76, 0.41], lull: [0.5, 0.73, 0.375], tank: [0.65, 0.8, 0.43], puff: [0.6, 0.79, 0.42] }, POSE0 = [0.63, 0.74, 0.4];
  const near = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < 80; };
  /** A flat block with a picture in it. */
  function tile(id, x, y, w, h, r, bg, n, art) {
    const e = at(n); X.save(); X.globalAlpha *= e.a; held(id, x + w / 2, y + h / 2, () => { X.fillStyle = bg; pillPath(x + w / 2, y + e.y + h / 2, w, h, r); X.fill(); X.save(); X.clip(); art(x, y + e.y); X.restore(); }); X.restore();
    hit(id, x + w / 2, y + h / 2, w, h, () => { tap(); go(id); });
  }
  /** The name of a tile, and under it how far you are, or a white label when something waits inside. */
  function tileName(x, y, w, s, sub, news, c) {
    const U = u(), l = x + 17 * U, px = z(13); T(s, l, y + 26 * U, size(s, z(19), w - 34 * U), c, 1, 'left');
    if (!news) { T(sub, l, y + 49 * U, px, c, 1, 'left'); return; } const bw = wide(news, px) + 20 * U; X.fillStyle = WHITE; pillPath(l + bw / 2 - 2, y + 53 * U, bw, 24 * U); X.fill(); T(news, l + bw / 2 - 2, y + 53 * U, px, INK);
  }
  /** Friends: the one that flies with you, looking around. Nobody yet: two eyes in the dark. */
  function palsTile(L) {
    const n = S.pals.length, k = S.pals.includes(S.pal) ? S.pal : n ? 'dot' : null, own = k && k !== 'dot' ? Pal.bg(k) : col(), bg = !k ? mix(own, INK, 0.42) : near(own, col()) ? mix(own, INK, 0.45) : own, who = k || PKEYS.reduce((a, b) => PALS[b].cost < PALS[a].cost ? b : a), P = POSE[who] || POSE0, t = V.t, p = pr.pals ? pr.pals.v : 0;
    tile('pals', L.m, L.ty, L.w1, L.th, 27 * u(), bg, 3, (x, y) => {
      const X0 = x + L.w1 * P[0], low = 1 - Math.min(1, L.th / (185 * u())), Y0 = y + L.th * (P[1] + low * 0.35), r = L.th * P[2] * (1 - low), glance = Math.sin(t * 0.9) + 0.5 * Math.sin(t * 2.3), lx = clamp(glance * 1.6, -1, 1), ly = lerp(clamp(Math.sin(t * 0.6 + 1) * 1.3, -1, 0.8), -1, clamp(p, 0, 1));
      if (k) { Pal.draw(k, X0, Y0, r * (1 + 0.08 * p), { t, edge: 0.09, lx, ly, bite: p }); if (k === 'dot') { X.fillStyle = INK; const shut = (t * 0.23) % 1 < 0.03; for (const q of [-1, 1]) { X.beginPath(); X.ellipse(X0 + r * (q * 0.24 + lx * 0.14), Y0 - r * 0.1 + r * ly * 0.12, r * 0.095, r * (shut ? 0.02 : 0.14), 0, 0, TAU); X.fill(); } } }
      else { for (let i = 0; i < 2; i++) Pal.draw(who, X0, Y0, r, { shade: INK, edge: 0, t: 0.8 }); const ex = X0 + r * (who === 'zip' ? 0.66 : 0), ey = Y0 + r * (who === 'zip' ? -0.2 : -0.1), shut = (t * 0.23) % 1 < 0.03; for (const q of [-1, 1]) { X.fillStyle = WHITE; X.beginPath(); X.ellipse(ex + q * r * 0.25, ey, r * 0.2, r * (shut ? 0.03 : 0.22), 0, 0, TAU); X.fill(); if (!shut) { X.fillStyle = INK; disc(ex + r * (q * 0.25 + lx * 0.08), ey + r * ly * 0.08, r * 0.115); } } }
      tileName(x, y, L.w1, 'Characters', (n + 1) + ' of ' + CAST.length, canGet() ? 'New one' : '', on(bg));
    });
  }
  /** Orbs: your newest three as planets. */
  function orbsTile(L) {
    const own = KEYS.filter(have), news = own.includes(S.fresh), first = news ? S.fresh : own[own.length - 1], show = [first, ...own.filter(k => k !== first).reverse()], h = L.th - L.bh - L.gap, low = h < 120 * u(), t = calm ? 0 : V.t;
    tile('orbs', L.x2, L.ty, L.w2, h, 27 * u(), INK, 3.6, (x, y) => {
      [[0.83, 0.21, 0.145], [0.2, 0.85, 0.21], low ? [0.74, 0.86, 0.37] : [0.68, 0.8, 0.39]].forEach(([a, b, r], i) => { const k = show[2 - i]; if (!k) return; const X0 = x + L.w2 * a + Math.sin(t * 0.5 + i * 2) * 2.5, Y0 = y + h * b + Math.sin(t * 0.7 + i * 2.4) * 3; X.fillStyle = INK; disc(X0, Y0, h * r + 4 * u()); orbDisc(k, X0, Y0, h * r); const q = orbInk(k); if (near(q.bg, INK)) { X.strokeStyle = q.c; ring(X0, Y0, h * r - 1.2, 2.4); } });
      tileName(x, y, L.w2, 'Orbs', own.length + ' of ' + KEYS.length, news ? 'New' : '', WHITE);
    });
  }
  function home(dt) {
    const L = homeL(), c = col(), k = on(c), first = !S.runs, w = wide('Drift', L.px); const e0 = at(0);
    if (cur === 'home' || prev === 'home') { X.save(); X.globalAlpha = inn ? clamp(tt * 4, 0, 1) : cur === 'play' ? 1 : e0.a; for (const d of flock(L, V.t, inn ? 0 : cur === 'play' ? ease(tt / 0.4) : 0)) dart(d.x, d.y, d.a, d.r, INK); X.restore(); }
    let x = V.W / 2 - w / 2; if (api.debug && inn) { T('Drift', V.W / 2, L.title, L.px, WHITE, 0.01); } const dbg = api.debug; api.debug = false; [...'Drift'].forEach((ch, i) => { const e = at(i * 0.8, L.px * 0.55), lx = V.W / 2 - w / 2 + wide('Drift'.slice(0, i + 1), L.px) - wide(ch, L.px); T(ch, lx, L.title + e.y, L.px, WHITE, e.a, 'left'); }); api.debug = dbg; void x;
    if (first) { hit('start', V.W / 2, V.H / 2, V.W, V.H, null, { down: 1 }); return; }
    hit('start', V.W / 2, L.lo / 2, V.W, L.lo, null, { down: 1 });
    // the best score of this mode, rolling when the mode changes, and what you have to spend
    const e = at(1.5), base = L.best + 9 * u(), pc = z(17), cw = S.coins ? wide(String(S.coins), pc) + pc * 1.6 + 16 * u() : 0, big = b => size(String(b), 40 * u(), V.W - L.m * 2 - cw), top = bestOf(S.mode) ? big(bestOf(S.mode)) : pc; if (S.coins) pursed(V.W - L.m, base + e.y + (top - pc) * 0.36, S.coins, pc, k, e.a);
    const num = (m, a, dx) => { const b = bestOf(m), s = String(b), x = L.m + 2 + dx; if (!b) { T('No score yet', x, base + e.y, size('No score yet', z(17), V.W - L.m * 2 - cw), k, a * e.a, 'left'); return; } const p2 = big(b); T('Best', x, base + e.y - p2 * 0.36 - 17 * u(), z(14), k, a * e.a, 'left'); T(s, x - p2 * 0.03, base + e.y, p2, k, a * e.a, 'left'); };
    const q = ease(bestA.t / 0.28); if (bestA.m && q < 1) num(bestA.m, 1 - q * 1.6, -bestA.d * q * 60); num(S.mode, q, bestA.d * (1 - q) * 60);
    palsTile(L); orbsTile(L); const bw = (L.w2 - L.gap) / 2; ['scores', 'settings'].forEach((id, i) => tile(id, L.x2 + i * (bw + L.gap), L.ty + L.th - L.bh, bw, L.bh, L.bh / 2, INK, 4.2 + i * 0.4, (x, y) => icon(id, x + bw / 2, y + L.bh / 2, 10.5 * u(), WHITE)));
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
  function pauseL() { const m = M(), px = Math.min(size('Paused', 400, V.W - m * 2), V.H * 0.13), title = V.top + m * 1.1 + px * 0.42, tg = floor() - 28 * u(), pl = tg - 58 * u() - 24 * u(), hi = title + px * 0.5, lo = pl - 28 * u(), r = clamp(Math.min(V.W * 0.2, (lo - hi) * 0.27), 40, 112); return { m, px, title, tg, pl, r, y: (hi + lo) / 2 - 24 * u() }; }
  function pause() {
    const L = pauseL(), c = col(), k = on(c), w = V.W - L.m * 2, h = 56 * u(), e = at(0, L.px * 0.5), e1 = at(1); T('Paused', V.W / 2, L.title + e.y, L.px, WHITE, e.a); T('Resume', V.W / 2, L.y + L.r + 42 * u() + e1.y, z(22), k, e1.a); hit('resume', V.W / 2, L.y + 20 * u(), L.r * 2 + 50, L.r * 2 + 76 * u(), () => { tap(); go('count'); });
    pill('restart', L.m + w / 4 - 3, L.pl, w / 2 - 6, h, 'Restart', 'again', INK, WHITE, at(2), () => { tap(); Game.restart(); if (cur !== 'play') go('play'); }); pill('quit', L.m + w * 0.75 + 3, L.pl, w / 2 - 6, h, 'Home', 'home', INK, WHITE, at(2.6), () => { Snd.fx('back'); buzz('tick'); Game.quit(); if (cur !== 'home') go('home'); });
    [['music', 'Music'], ['sound', 'Sound']].forEach(([id, s], i) => { const x = V.W / 2 + (i - 0.5) * Math.min(124 * u(), w / 2), e = at(3.2 + i * 0.6), y = L.tg + e.y; X.save(); X.globalAlpha *= e.a; held('q' + id, x, y, () => { speaker(id, x, y - 11 * u(), 11.5 * u(), k, c, S[id]); T(s, x, y + 19 * u(), z(13), k); }); X.restore(); hit('q' + id, x, L.tg, 96 * u(), 58 * u(), () => flip(id)); });
  }
  function speaker(id, x, y, s, c, back, yes) { icon(id, x, y, s, c); const K = knob(id); if (K < 0.98) { const q = 1 - K, a = s * 1.2; X.lineCap = 'round'; for (const [w, cc] of [[7.4 * s / 12, back], [2.8 * s / 12, c]]) { X.strokeStyle = cc; X.lineWidth = w; X.beginPath(); X.moveTo(x - a, y - a * 0.86); X.lineTo(x - a + a * 2 * q, y - a * 0.86 + a * 1.72 * q); X.stroke(); } } void yes; }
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
    const k = on(c), m = M(), e = at(i), w = 92 * u(), th = 52 * u(), x = V.W - m - w / 2, v = knob(id), yy = y + e.y; X.save(); X.globalAlpha *= e.a; T(s, m, yy, size(s, 30 * u(), V.W - m * 2 - w - 16), k, 1, 'left');
    held('t' + id, x, yy, () => { X.strokeStyle = k; X.lineWidth = 3.5; pillPath(x, yy, w - 3.5, th - 3.5); X.stroke(); if (v > 0.01) { X.save(); pillPath(x, yy, w - 1, th - 1); X.clip(); X.fillStyle = k; disc(x + (w - th) / 2, yy, Math.max(0, v) * w); X.restore(); } const kx = x + (clamp(v, -0.05, 1.05) - 0.5) * (w - th), kr = lerp(th / 2 - 12 * u(), th / 2 - 6.5 * u(), clamp(v, 0, 1)); X.fillStyle = v > 0.5 ? other(k) : k; disc(kx, yy, kr); }); X.restore(); hit('t' + id, V.W / 2, y, V.W - m, h, () => flip(id));
  }
  function settings(dt) {
    const c = col(), k = on(c), m = M(), top = head() + backR() + 14 * u(), bot = floor() - 48, row = clamp((bot - top) / 4.9, 58, 122 * u()); header('Settings', k);
    [['music', 'Music'], ['sound', 'Sound'], ['buzz', 'Vibration']].forEach(([id, s], i) => toggle(id, s, top + row * (i + 0.55), row, c, 1 + i * 0.8));
    const e = at(3.4), y = top + row * 3.75; pillFull('how', y + e.y, 58 * u(), 'How to play', k, other(k), e.a); hit('how', V.W / 2, y, V.W - m * 2, 58 * u(), () => { tap(); Game.start(last.x, last.y, { lesson: true }); if (cur !== 'play') go('play'); });
    // erase: quiet, and only on the second tap
    if (inn) { erase = Math.max(0, erase - dt); erased = Math.max(0, erased - dt); } const e2 = at(4), ey = floor() - 24, s = erased > 0 ? 'All erased' : erase > 0 ? 'Tap again to erase' : 'Erase scores and progress', px = size(s, z(14), V.W - m * 2 - 40), ask = erase > 0; X.save(); X.globalAlpha *= e2.a;
    held('erase', V.W / 2, ey, () => { if (ask) { const w = wide(s, px) + 44, q = erase / 3.2; X.fillStyle = INK; pillPath(V.W / 2, ey + e2.y, w, 46); X.fill(); X.save(); pillPath(V.W / 2, ey + e2.y, w, 46); X.clip(); X.fillStyle = WHITE; X.fillRect(V.W / 2 - w / 2, ey + e2.y + 19, w * q, 4); X.restore(); } T(s, V.W / 2, ey + e2.y, px, ask ? WHITE : k); }); X.restore();
    hit('erase', V.W / 2, ey, wide(s, px) + 44, 48, () => { if (erased > 0) return; if (erase > 0) { erase = 0; erased = 2.4; Object.assign(S, { runs: 0, orbs: 0, use: {}, fresh: null, scores: { easy: [], medium: [], hard: [] }, taught: false, school: false, coins: 0, pals: [], pal: null, met: {}, quest: {} }); keep(); Snd.fx('toggle', false); buzz('soft'); } else { erase = 3.2; tap(); } });
  }
  function pillFull(id, y, h, s, fill, ink, a) { const w = V.W - M() * 2, x = V.W / 2; X.save(); X.globalAlpha *= a; held(id, x, y, () => { X.fillStyle = fill; pillPath(x, y, w, h); X.fill(); T(s, x - w / 2 + h * 0.5, y, size(s, z(17), w - h * 1.6), ink, 1, 'left'); icon('right', x + w / 2 - h * 0.5, y, 9 * u(), ink); }); X.restore(); }

  const ghost = () => ({ p: { x: V.W / 2, y: V.H / 2 }, on: {}, full: {}, t: V.t, darts: [], walls: [], booms: [], stars: [], orbs: [], trail: [], twin: null, shield: 0, grace: 0, mult: 1, used: {}, ev: [] });

  // ---------- top scores ----------
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], date = d => { const a = new Date(d), n = new Date(); return a.getFullYear() === n.getFullYear() ? a.getDate() + ' ' + MON[a.getMonth()] : MON[a.getMonth()] + ' ' + a.getFullYear(); };
  function scores() {
    const m = M(), c = col(), k = on(c), list = S.scores[S.mode], sw = head() + backR() + 18 * u() + 27 * u(), top = sw + 27 * u() + 18 * u(), bot = floor(), W = V.W, q = calm ? 1 : ease(bestA.t / 0.3), sh = bestA.t < 0.3 && bestA.m ? bestA.d * (1 - q) * 46 : 0; header('Top scores', INK);
    if (!list.length) { // friendly, with the way to change it
      const cy = (top + bot) / 2 - 20 * u(), r = clamp(V.W * 0.2, 56, 110), e = at(2), a = e.a * (bestA.m ? clamp(q, 0, 1) : 1); X.save(); X.globalAlpha *= a; dashes(W / 2 + sh, cy, r * 1.38 * e.k, 4, mix(INK, WHITE, 0.72)); held('first', W / 2, cy, () => { X.fillStyle = c; disc(W / 2 + sh, cy, r * e.k * (calm ? 1 : 1 + 0.03 * Math.sin(V.t * 3))); glyph(W / 2 + sh, cy, r, 1, WHITE); }); T('No scores yet', W / 2 + sh, cy + r * 1.38 + 44 * u(), size('No scores yet', 25 * u(), W - m * 2), INK); T('Set the first one', W / 2 + sh, cy + r * 1.38 + 76 * u(), z(15), INK); X.restore(); hit('first', W / 2, cy, r * 2.8, r * 2.8, null, { down: 1 }); return;
    }
    const n = list.length - 1, rest = bot - top, bh = clamp(rest * 0.29, 84, 210 * u()), row = clamp((rest - bh - 14 * u()) / 9, 26, 62 * u()), e = at(1.6), b = list[0], s = String(b.s), px = Math.min(size(s, 400, W - m * 2 - (b.d ? 0 : 0)), bh * 0.6), by = top + bh / 2;
    // first place: a flat band of colour, edge to edge
    X.save(); X.fillStyle = c; const bw = W * (inn ? (calm ? 1 : clamp(e.k, 0, 1)) : 1); X.globalAlpha *= calm || !inn ? e.a : 1; X.fillRect(0, top, bw, bh); X.beginPath(); X.rect(0, top, bw, bh); X.clip(); const line = z(15), ny = by - (b.d ? 0 : 0) + bh * 0.13, ty = top + bh * 0.2; T(s, m + sh - px * 0.04, ny + px * 0.05, px, WHITE, e.a, 'left'); T('1', m + 26 * u() + sh, ty, line, k, e.a, 'left'); X.fillStyle = WHITE; X.globalAlpha *= e.a; star(m + 9 * u() + sh, ty, 11.5 * u(), calm ? 0 : V.t * 0.7); if (b.d) T(date(b.d), W - m + sh, ty, line, k, 1, 'right'); X.restore();
    list.slice(1).forEach((o, i) => { const e = at(2 + i * 0.25), y = top + bh + 14 * u() + row * (i + 0.5) + e.y, p = Math.min(z(18), row * 0.62), ps = Math.max(13, Math.min(z(14), row * 0.5)), rx = m + 40 * u(); T(String(i + 2), m, y, ps, INK, e.a * 0.62, 'left'); T(String(o.s), rx + sh, y, p, INK, e.a, 'left'); if (o.d) T(date(o.d), W - m, y, ps, INK, e.a * 0.62, 'right'); });
  }

  // ---------- the collection ----------
  function cells() { const top = head() + backR() + 12 * u(), bot = floor(), c = V.W > V.H * 0.95 ? 5 : 3, rows = Math.ceil(KEYS.length / c), ph = (bot - top) / rows, pw = Math.min((V.W - M() * 2 + 12) / c, ph * 1.35), r = Math.min(ph * 0.31, pw * 0.37, 78); return KEYS.map((k, i) => ({ k, x: V.W / 2 + (i % c - (c - 1) / 2) * pw, y: top + ph * (Math.floor(i / c) + 0.5) - 13 * u(), r, label: r + 19 * u(), ph, pw })); }
  function orbs(dt) {
    if (det && det.o >= 1 && !det.close) { detail(dt); return; } // the collection is fully covered
    if (det && det.close && det.o <= dt / 0.3) det = null;
    const C = cells(), n = KEYS.filter(have).length, nx = KEYS.find(k => !have(k)); header('Orbs', WHITE); { const e = at(0.6); T(n + ' of ' + KEYS.length, V.W - M(), head(), z(15), WHITE, e.a, 'right'); }
    C.forEach((q, i) => { const e = at(1 + i * 0.3), ok = have(q.k), y = q.y; X.save(); X.globalAlpha *= e.a;
      if (ok) { held('o' + i, q.x, y, () => { const r = q.r * (inn ? 0.4 + 0.6 * e.k : e.k); if (!(det && det.k === q.k && det.o > 0)) orbDisc(q.k, q.x, y, r); T(ORBS[q.k].name, q.x, y + q.label, z(14), WHITE); }); hit('o' + i, q.x, q.y + 8, Math.min(q.pw, q.r * 3), Math.min(q.ph, q.r * 2 + 40), () => open(q.k, q)); }
      else { const soon = q.k === nx, left = ORBS[q.k].need - S.orbs; dashes(q.x, y, q.r - 2, 3, soon ? WHITE : '#56565f'); if (soon) { const from = Math.max(0, ...KEYS.filter(have).map(k => ORBS[k].need)), p = (S.orbs - from) / Math.max(1, ORBS[q.k].need - from); void p; T(String(left), q.x, y, size(String(left), q.r * 0.85, q.r * 1.3), WHITE); T(left === 1 ? 'more orb' : 'more orbs', q.x, y + q.label, z(14), WHITE); } }
      X.restore(); });
    if (det) detail(dt);
  }
  function open(k, q, dir = 0) { const old = det && det.o > 0 ? det : null; Snd.fx(old ? 'slide' : 'tap'); buzz('tick'); const c = old ? q : cells()[KEYS.indexOf(k)]; det = { k, x: c.x, y: c.y, r: old ? 0 : c.r, o: 0, t: 0, dir, under: old ? old.k : null, close: 0 }; }
  function detail(dt) {
    const D = det, W = V.W, H = V.H, m = M(); if (inn) D.t += dt; if (D.close) { D.o -= dt / 0.3; if (D.o <= 0) { det = null; return; } } else D.o = Math.min(1, D.o + dt / 0.48); if (inn) hits = [];
    const cell = cells()[KEYS.indexOf(D.k)], ox = D.close ? cell.x : D.x, oy = D.close ? cell.y : D.y, r0 = D.close ? cell.r : D.r, k = D.close ? 1 - ease(1 - D.o) : ease(D.o), far = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy)) + 10, back = key => { const L = look(key); X.fillStyle = L.bg || col(); X.fillRect(0, 0, W, H); X.save(); if (key === 'space') X.scale(1.24, 1.24); Uni.back(key, col(), V.t, ghost()); X.restore(); };
    X.save(); if (D.under && D.o < 1) { back(D.under); } X.beginPath(); X.arc(ox, oy, lerp(r0, far, k), 0, TAU); X.clip(); back(D.k);
    const L = look(D.k), bg = L.bg || col(), big = L.ink && contrast(L.ink, bg) >= 3 ? L.ink : on(bg) === INK && contrast(WHITE, bg) >= 2.4 ? WHITE : on(bg), sm = L.ink && contrast(L.ink, bg) >= 4.5 ? L.ink : on(bg), O = ORBS[D.k], top = head() + backR(), name = Math.min(size(O.name, 200, W - m * 2), 62 * u()), n = uses(D.k), lv = lvl(D.k), bot = floor(), py = bot - 34 * u(), qy = py - 34 * u(), ny = qy - 26 * u() - name * 0.42, y1 = ny - name * 0.5 - 20 * u(), y0 = top + 20 * u(), sy = ny;
    const s = i => D.close ? { a: clamp(D.o * 2 - 1, 0, 1), k: 1, y: 0 } : (v => ({ a: clamp(v * 2, 0, 1), k: calm ? 1 : spring(v), y: calm ? 0 : (1 - spring(v)) * 24 }))(clamp((D.t - 0.08 - i * 0.045) / 0.3, 0, 1));
    if (inn && !D.close && k > 0.5) scene('orb', D.k, y0, y1, O.d ? D.k : null, bg, dt, clamp(D.t * 3 - 0.6, 0, 1));
    if (D.k === 'tiny' || D.k === 'beat') { X.fillStyle = bg; X.globalAlpha = D.close ? 0 : clamp(D.t * 4, 0, 1); X.fillRect(0, y1 + 4 * u(), W, H); X.globalAlpha = 1; } // these grounds are too busy to read on
    let e = s(1); T(O.name, W / 2, ny + e.y, name, big, e.a); e = s(2); T(O.say, W / 2, qy + e.y, size(O.say, z(17), W - m * 2), sm, e.a);
    e = s(3); for (let i = 0; i < 3; i++) { const x = W / 2 + (i - 1) * 30 * u(), y = py + e.y; X.globalAlpha = e.a; X.fillStyle = X.strokeStyle = sm; if (i < lv) disc(x, y, 9 * u() * (D.close ? 1 : spring(clamp((D.t - 0.3 - i * 0.07) * 4, 0, 1)))); else ring(x, y, 7.8 * u(), 2.6); X.globalAlpha = 1; }
    e = s(3.6); T(n ? (lv ? 'Level ' + lv + ', used ' : 'Used ') + n + (n === 1 ? ' time' : ' times') : 'Not used yet', W / 2, py + 30 * u() + e.y, size('Level 3, used 9999 times', z(14), W - m * 2), sm, e.a);
    // to the neighbours
    const A = KEYS.filter(have), i = A.indexOf(D.k), nav = (id, d, x) => { const e = s(2.5), to = A[(i + d + A.length) % A.length]; X.save(); X.globalAlpha = e.a; held(id, x, sy, () => icon(d < 0 ? 'left' : 'right', x, sy, 13 * u(), sm)); X.restore(); if (inn && !D.close) hit(id, x, sy, 56, 72, () => open(to, { x: d < 0 ? 0 : W, y: sy, r: 0 }, d)); }; if (A.length > 1) { nav('prev', -1, m + 12); nav('next1', 1, W - m - 12); }
    X.restore(); if (inn && !D.close) hit('back', m + backR(), head(), backR() * 2 + 12, backR() * 2 + 12, () => api.back());
  }
  const nextTo = d => { const A = KEYS.filter(have), i = A.indexOf(det.k); if (A.length > 1) open(A[(i + d + A.length) % A.length], { x: d < 0 ? 0 : V.W, y: V.H * 0.35, r: 0 }, d); };

  // ---------- the end of a run ----------
  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'), th = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
  function overL() {
    const R = over.R, m = M(), W = V.W, U = u(), top = head() + backR() + 14 * U, bot = floor(), s = String(R.score); let px = Math.min(size(s, 400, W - m * 2), W * 0.42, V.H * 0.18); const ar = clamp(38 * U, 30, 52), left = bot - top, thing = R.news ? 'news' : 'goal', rh = 62 * U, tr = thing === 'news' ? clamp(Math.min(W * 0.21, V.H * 0.105), 46, 120) : clamp(Math.min(W * 0.125, V.H * 0.066), 36, 74), l1 = thing === 'news' ? 25 * U : 21 * U, h = { score: px * 0.73, sub: 34 * U, thing: thing === 'goal' ? rh * R.rows.length : thing ? tr * 2 + (thing === 'news' ? 16 : 0) + 34 * U + l1 * 0.72 + 14 * U + 14 * U : 0, again: ar * 2 + 22 * U + 16 * U };
    const rest = left - h.score - h.sub - h.thing - h.again, tight = clamp(64 - rest, 0, px * 0.3); px -= tight; h.score -= tight * 0.73; // on a short screen the score gives way
    const free = Math.max(0, left - h.score - h.sub - h.thing - h.again), g = free / 5.4; let y = top + g * (thing ? 1 : 2); const o = { px, ar, tr, l1, m, thing, meta: head() }; o.score = y + h.score / 2; y += h.score + g * 0.75; o.sub = y + h.sub / 2; y += h.sub + g * 1.9; o.rh = rh; o.rows = y; o.ty = y + tr + (thing === 'news' ? 8 : 0); o.t1 = o.ty + tr + (thing === 'news' ? 8 : 0) + 34 * U + l1 * 0.36; o.t2 = o.t1 + l1 * 0.36 + 14 * U + 7 * U; o.label = bot - 8 * U; o.ay = o.label - 8 * U - 22 * U - ar; return o;
  }
  function overS(dt) {
    if (inn && Game.result && over.for !== Game.result) over = { for: Game.result, R: Game.result, n: 0, t: 0, tick: 0 }; const R = over.R; if (!R) return; const L = overL(), c = col(), W = V.W, U = u(), dim = '#b9b9c2'; if (inn && tt > wait) over.t += dt; const t = over.t, e0 = at(0), e1 = at(0.6, 40);
    // small ways out
    [['quit', 'home', L.m + backR(), 1], ['share', 'share', W - L.m - backR(), Game.canShare()]].forEach(([id, ic, x, yes]) => { if (!yes) return; X.save(); X.globalAlpha *= e0.a; held(id, x, head(), () => { X.fillStyle = '#2a2a31'; disc(x, head(), backR()); icon(ic, x, head() - (ic === 'share' ? 1 : 0.5) * U, 9.6 * U, WHITE, '#2a2a31'); }); X.restore(); hit(id, x, head(), backR() * 2 + 12, backR() * 2 + 12, id === 'quit' ? leave : () => { tap(); Game.share(); }); });
    { const s = MODES[R.mode].name, p = z(15), q = clock(R.time), g = 13 * U, cs = '+' + (R.coins || 0), tw = wide(s, p) + wide(q, p) + g * 2, l = W / 2 - tw / 2; { const e = at(1), w = p * 1.5 + wide(cs, p); purse(W / 2 - w / 2 + p * 0.55, L.meta + 30 * U + e.y, cs, p, WHITE, e.a); } T(s, l, L.meta, p, dim, e0.a, 'left'); X.save(); X.globalAlpha *= e0.a; X.fillStyle = dim; disc(l + wide(s, p) + g, L.meta, 2.2 * U); X.restore(); T(q, l + wide(s, p) + g * 2, L.meta, p, dim, e0.a, 'left'); }
    // the score counts up
    const D = calm ? 0.01 : clamp(0.35 + R.score / 6000, 0.35, 0.75), n = Math.round(R.score * ease(t / D)); if (inn && n !== over.n) { over.tick += dt; if (t - (over.lt || -1) > 0.05) { Snd.fx('score'); over.lt = t; } over.n = n; } const done = t >= D, bump = done && !calm ? 1 + 0.07 * Math.max(0, 1 - (t - D) / 0.18) : 1; X.save(); X.translate(W / 2, L.score + e1.y); X.scale(bump, bump); T(String(inn ? n : R.score), 0, 0, L.px, WHITE, e1.a); X.restore();
    // new best, or where this run stands
    const bt = t - D; if (inn && bt > 0 && !over.done) { over.done = 1; if (R.isBest) { Snd.fx('best'); buzz('big'); } }
    if (R.isBest) { const v = inn ? clamp(bt / 0.36, 0, 1) : 1, a = inn ? clamp(v * 3, 0, 1) : at(0).a; if (v > 0) { const p = z(18), w = wide('New best', p) + 66 * U, h = 40 * U, k = calm ? 1 : spring(v); X.save(); X.globalAlpha *= a; X.translate(W / 2, L.sub); X.rotate(calm || api.debug ? 0 : -0.05 * (2 - k)); X.scale(0.5 + 0.5 * k, 0.5 + 0.5 * k); X.fillStyle = c; pillPath(0, 0, w, h); X.fill(); X.fillStyle = on(c); star(-w / 2 + 25 * U, 0, 9.5 * U, calm ? 0 : V.t * 1.2); T('New best', -w / 2 + 44 * U, 0, p, on(c), 1, 'left'); X.restore();
      const q = clamp(bt / 0.75, 0, 1); if (inn && !calm && q < 1) { X.fillStyle = c; for (let i = 0; i < 14; i++) { const b = i / 14 * TAU + hash(i) * 0.4, d = (70 + hash(i + 5) * 130) * U * ease(q); X.fillStyle = i % 3 ? c : WHITE; const px_ = W / 2 + Math.cos(b) * (L.px * 0.7 + d), py_ = L.score + Math.sin(b) * (L.px * 0.35 + d * 0.8); if (i % 2) star(px_, py_, 11 * U * (1 - q), b + q * 3); else disc(px_, py_, 5 * U * (1 - q)); } } } }
    else { const e = at(1.5), s = R.rank > 1 ? 'Your ' + th(R.rank) + ' best' : 'Best ' + R.best; T(s, W / 2, L.sub + e.y, size(s, z(18), W - L.m * 2), WHITE, e.a); }
    // one thing: something new, or what is nearest
    const q = t - 0.35; if (L.thing === 'news' && q > 0) {
      if (!over.un && inn) { over.un = 1; Snd.fx('unlock'); buzz('chain'); } const a = inn ? 1 : at(0).a, k = calm ? 1 : spring(clamp(q / 0.45, 0, 1)), r = L.tr, y = L.ty, key = R.news, Q = orbInk(key); X.save(); X.globalAlpha *= a; if (!calm) { X.strokeStyle = WHITE; for (let i = 0; i < 2; i++) { const v = (q * 0.45 + i / 2) % 1; X.save(); X.globalAlpha *= 0.55 * (1 - v) * clamp(q * 2, 0, 1); ring(W / 2, y, r + 8 + v * 20 * U, 3); X.restore(); } }
      X.fillStyle = WHITE; disc(W / 2, y, (r + 7 * U) * k); X.save(); X.beginPath(); X.arc(W / 2, y, Math.max(0, r * k), 0, TAU); X.clip(); X.fillStyle = Q.bg; X.fillRect(0, y - r * 1.2, W, r * 2.4); X.translate(W / 2, y); X.scale(0.55, 0.55); X.translate(-W / 2, -V.H / 2); Uni.back(key, c, V.t, ghost()); X.restore(); if (k > 0.05) Uni.sign(key, W / 2, y, r * 0.5 * k, Q.c, Q.bg); X.restore();
      const f = i => { const v = clamp((q - 0.18 - i * 0.08) / 0.3, 0, 1); return { a: a * clamp(v * 2, 0, 1), y: calm ? 0 : (1 - spring(v)) * 18 }; }, s1 = 'New: ' + ORBS[key].name, s2 = 'Waiting in your next run'; let e = f(0); T(s1, W / 2, L.t1 + e.y, size(s1, L.l1, W - L.m * 2), WHITE, e.a); e = f(1); T(s2, W / 2, L.t2 + e.y, size(s2, z(14), W - L.m * 2), dim, e.a);
    } else if (L.thing === 'goal' && q > 0) R.rows.forEach((G, i) => { // three near things, each with its own bar
      const v = clamp((q - i * 0.09) / 0.3, 0, 1), a = inn ? clamp(v * 2, 0, 1) : at(0).a, y = L.rows + L.rh * (i + 0.5) + (calm || !inn ? 0 : (1 - spring(v)) * 16), r = 21 * U, x0 = L.m + r, tx = L.m + r * 2 + 14 * U, end = G.won ? 'Done' : G.v + '/' + G.of, swp = G.t === 'quest' && !G.won && !over.swapped, tr = W - L.m - (swp ? 40 * U : 0), tw = tr - tx, k = lerp(G.from, G.v, ease((q - 0.25 - i * 0.12) / 0.6)) / G.of, hue = contrast(c, INK) > 3.4 ? c : mix(c, WHITE, 0.3), done = G.won || G.ready; X.save(); X.globalAlpha *= a;
      if (done && !calm) { X.strokeStyle = '#ffc928'; ring(x0, y, r + 3 + Math.sin(V.t * 5) * 1.2, 3); } X.fillStyle = G.t === 'pal' && G.ready ? Pal.bg(G.k) : '#2a2a31'; disc(x0, y, r);
      if (G.t === 'orb') T('?', x0, y, r * 1.1, WHITE); else if (G.t === 'pal') Pal.draw(G.k, x0, y, r * 0.62, G.ready ? { t: V.t, edge: 0.14 } : { shade: '#8b8b98', edge: 0, t: 0.8 }); else if (G.won) { X.strokeStyle = '#ffc928'; X.lineWidth = 4 * U; X.lineCap = X.lineJoin = 'round'; X.beginPath(); X.moveTo(x0 - 8 * U, y); X.lineTo(x0 - 2 * U, y + 6 * U); X.lineTo(x0 + 9 * U, y - 6 * U); X.stroke(); } else { X.strokeStyle = WHITE; ring(x0, y, 9 * U, 3 * U); X.fillStyle = WHITE; disc(x0, y, 3.4 * U); }
      const name = G.t === 'orb' ? 'New universe' : G.t === 'pal' ? (G.ready ? 'Meet ' + PALS[G.k].name : 'New character') : over.swapped && G.t === 'quest' ? over.swapped : G.say, px = z(14), ew = wide(G.won ? '+' + G.pay : end, px) + (G.won ? px * 1.5 : 0); T(name, tx, y - 9 * U, size(name, px, tw - ew - 12), WHITE, 1, 'left'); if (G.won) pursed(tr, y - 9 * U, '+' + G.pay, px, '#ffc928', 1); else if (!(over.swapped && G.t === 'quest')) T(end, tr, y - 9 * U, px, dim, 1, 'right');
      X.fillStyle = '#33333b'; pillPath(tx + tw / 2, y + 12 * U, tw, 7 * U); X.fill(); const f = over.swapped && G.t === 'quest' ? 0 : clamp(k, 0, 1); if (f > 0.01) { X.fillStyle = done ? '#ffc928' : hue; pillPath(tx + Math.max(7 * U, tw * f) / 2, y + 12 * U, Math.max(7 * U, tw * f), 7 * U); X.fill(); }
      if (swp) held('swap', W - L.m - 11 * U, y, () => icon('again', W - L.m - 11 * U, y, 10 * U, dim)); X.restore();
      if (swp) hit('swap', W - L.m - 11 * U, y, 52, L.rh, () => { tap(); Game.swap(); over.swapped = Game.quest().say; }); if (G.t === 'pal') hit('meet', L.m + (W - L.m * 2) / 2, y, W - L.m * 2, L.rh, () => { tap(); const w = G.k; Game.quit(); pick = w; pickT = 0; gotT = 9; go('pal'); });
    });
    const e4 = at(2); T('Play again', W / 2, L.label + e4.y, z(16), WHITE, e4.a); if (inn) hits.unshift({ id: 'start', x: 0, y: 0, w: V.W, h: V.H, act: null, down: 1 });
  }
  const leave = () => { Snd.fx('back'); buzz('tick'); Game.quit(); if (cur !== 'home') go('home'); };

  // ---------- the dot: where it belongs on each screen ----------
  function dotAt(v, dt) {
    const B = { x: M() + backR(), y: head(), r: backR(), g: -1, id: 'back' }, g = Game.g;
    if (v === 'home') return { ...homeDot(), i: INK, id: 'start' };
    if (v === 'settings') return { ...B, c: WHITE, i: INK }; if (v === 'scores') return { ...B, c: INK, i: WHITE };
    if (v === 'orbs' || v === 'pals') return { ...B, c: WHITE, i: INK }; if (v === 'pal') { const c = on(pbg(pick)); return { ...B, c, i: other(c) }; }
    if (v === 'pause') { const L = pauseL(); return { x: V.W / 2, y: L.y, r: L.r * (calm ? 1 : 1 + 0.02 * Math.sin(V.t * 3)), g: 1, c: WHITE, i: INK, id: 'resume' }; }
    if (v === 'over') { if (!over.R) return null; const L = overL(); return { x: V.W / 2, y: L.ay, r: L.ar * (calm ? 1 : 1 + 0.045 * Math.sin(V.t * 4)), g: 1, c: WHITE, i: INK, id: 'start' }; }
    if ((v === 'play' || v === 'count') && g) return { x: g.p.x, y: g.p.y, r: 10.5, g: 0, c: field().you, i: INK, gone: 1 };
    return null;
  }
  function theDot(dt) {
    const d = dotAt(cur, dt); if (!d) return; const q = clamp((tt - (prev === 'play' && cur === 'over' ? wait + 0.12 : 0)) / 0.4, 0, 1), k = calm ? ease(q) : cur === 'play' || cur === 'count' ? ease(q) : spring(q), born = !prev || (prev === 'play' && cur === 'over') || !started; if (d.gone && q >= 1) return; if (d.gone && prev === 'home') { Object.assign(dot, { x: d.x, y: d.y }); X.fillStyle = WHITE; const r = lerp(was.r, d.r, k); X.globalAlpha = 1; disc(d.x, d.y, r); glyph(d.x, d.y, r, 1, INK, 1 - q * 3); return; } if (d.gone && !was.r) return;
    const x = born ? d.x : lerp(was.x, d.x, k), y = born ? d.y : lerp(was.y, d.y, k), r = Math.max(0, born ? d.r * k : lerp(was.r, d.r, k)), c = q >= 1 || born ? d.c : mix(was.c, d.c, ease(tt / 0.25)), g = born ? d.g : lerp(was.g, d.g, ease(q)), ink = q >= 1 || born ? d.i : mix(was.i || INK, d.i, ease(tt / 0.25)); Object.assign(dot, { x, y, r }); Object.assign(seen, { c: c[0] === '#' ? c : d.c, g, i: d.i });
    if (d.g === 1 && !calm && q >= 1) { X.strokeStyle = WHITE; for (let i = 0; i < 2; i++) { const v = (V.t * 0.42 + i / 2) % 1; X.globalAlpha = 0.5 * (1 - v) * clamp((tt - 0.4) * 3, 0, 1); ring(x, y, r + v * (cur === 'home' ? Math.min(30, r * 0.6) : 15 * u()), 3); } X.globalAlpha = 1; }
    held(d.id, x, y, () => { X.fillStyle = c; disc(x, y, r); glyph(x, y, r, g, ink); if (api.debug && d.g) note('dot', d.id, x - r, y - r, r * 2, r * 2, 1); });
  }

  // ---------- going from one screen to the next ----------
  const VIEW = { home, play, pause, count: counting, settings, scores, orbs, pals, pal, over: overS }, same = v => v === 'home' || v === 'settings', paint = (v, a = 1) => { if (v === 'play' || v === 'count') return; X.globalAlpha = a * (v === 'pause' ? 0.9 : 1); X.fillStyle = v === 'scores' ? WHITE : v === 'orbs' || v === 'pals' || v === 'over' ? INK : v === 'pal' ? pbg(pick) : col(); X.fillRect(0, 0, V.W, V.H); X.globalAlpha = 1; };
  const reach = (x, y) => Math.hypot(Math.max(x, V.W - x), Math.max(y, V.H - y)) + 10;
  function go(v) {
    if (v === 'pause' && cur === 'count') { /* the count was interrupted */ } else if (v === cur && started) return; if (!VIEW[v]) return; Object.assign(was, { x: dot.x, y: dot.y, r: dot.r, c: seen.c, g: seen.g, i: seen.i });
    if (cur === 'play' && Game.g) Object.assign(was, { x: Game.g.p.x, y: Game.g.p.y, r: 10.5, c: field().you, g: 0, i: INK }); const y = prev && tt < 0.4 && swAt(cur) && sw0 != null ? sw0 : swAt(cur) ? swAt(cur).y : null; sw0 = started && y != null && swAt(v) ? y : null;
    colWas = colNow; prev = started ? cur : null; cur = v; tt = 0; from = { ...last }; hits = []; press = null; count = 0; erase = 0; if (v !== 'orbs') det = null; Demo.stop(); if (prev === 'home' && v === 'play') Object.assign(was, { x: dot.x, y: dot.y }); if (v === 'home') bestA = { m: null, d: 1, t: 9 };
    wait = prev === 'play' && v === 'over' ? 0.5 : prev && same(prev) && same(v) ? 0.09 : 0.03; hint = 0; if (v === 'over') over = {}; for (const id in knobs) knobs[id] = { v: S[id] ? 1 : 0, s: 0 };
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
    inn = true; const late = moving && sw0 == null && !same(prev) && swAt(cur); X.save(); if (late) { X.beginPath(); X.arc(from.x, from.y, reach(from.x, from.y) * ease(tt / 0.44), 0, TAU); X.clip(); } modeSwitch(dt); X.restore(); if (!(cur === 'orbs' && det)) theDot(dt); else detDot(dt); X.restore(); X.globalAlpha = 1;
  }
  const paintNow = () => { if (cur !== 'over') paint(cur); else if (Game.endT === undefined || Game.endT > 1) paint(cur); };
  function detDot() { const d = dotAt('orbs', 0), L = look(det.k), k = clamp(det.o * 1.5, 0, 1), ink = on(L.bg || col()); const c = mix(WHITE, ink, k); Object.assign(dot, { x: d.x, y: d.y, r: d.r }); held('back', d.x, d.y, () => { X.fillStyle = c; disc(d.x, d.y, d.r); glyph(d.x, d.y, d.r, -1, mix(INK, other(ink), k)); }); }

  // ---------- the finger ----------
  const find = (x, y) => { for (let i = hits.length - 1; i >= 0; i--) { const h = hits[i]; if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h; } return null; };
  function down(x, y) {
    last = { x, y }; const h = find(x, y); swipe = cur === 'pal' || (cur === 'orbs' && det && !det.close) ? { x, y } : null; if (!h) return cur !== 'play' && cur !== 'count'; // a finger laid down during 3, 2, 1 already steers
    if (h.down) { if (cur === 'over' && Game.endT !== undefined && Game.endT < (Game.result && Game.result.news ? 1.5 : 0.6)) return true; if (cur === 'home' && prev && tt < 0.22) return true; buzz('soft'); Game.start(x, y); if (cur !== 'play') go('play'); return true; }
    if (!pr[h.id]) pr[h.id] = { v: 0, s: 0 }; press = { id: h.id, h, inside: true }; pr[h.id].v = Math.max(pr[h.id].v, 0.45); return true;
  }
  let swipe = null;
  function move(x, y) { last = { x, y }; if (press) { const h = press.h; press.inside = x >= h.x - 14 && x <= h.x + h.w + 14 && y >= h.y - 14 && y <= h.y + h.h + 14; } if (swipe && Math.abs(x - swipe.x) > 24) press = null; }
  function up(x, y) {
    const p = press, s = swipe; press = null; swipe = null; if (x > -900) last = { x, y }; if (s && x > -900 && (det || cur === 'pal') && Math.abs(x - s.x) > 44 && Math.abs(x - s.x) > Math.abs(y - s.y) * 1.2) { const d = x < s.x ? 1 : -1; if (cur === 'pal') pal.turn(d); else nextTo(d); return; }
    if (!p) return; const h = p.h, inside = x >= h.x - 14 && x <= h.x + h.w + 14 && y >= h.y - 14 && y <= h.y + h.h + 14; if (inside && h.act) h.act();
  }
  /** Android's back button. */
  function back() {
    if (cur === 'home') return false; const b = () => { Snd.fx('back'); buzz('tick'); };
    if (cur === 'play') { if (!Game.g || Game.g.over) return true; b(); Game.pause(); if (cur === 'play') go('pause'); } else if (cur === 'pause') { tap(); last = { x: V.W / 2, y: pauseL().y }; go('count'); } else if (cur === 'count') go('pause');
    else if (cur === 'pal') { b(); last = { x: M() + backR(), y: head() }; go('pals'); } else if (cur === 'orbs' && det) { if (!det.close) { b(); det.close = 1; } } else if (cur === 'over') { last = { x: M() + backR(), y: head() }; leave(); } else { b(); last = { x: M() + backR(), y: head() }; go('home'); } return true;
  }
  document.addEventListener('visibilitychange', () => { press = null; if (document.hidden && cur === 'count') go('pause'); });
  const read = { screen: () => cur === 'count' ? 'pause' : cur, view: () => cur, counting: () => cur === 'count', hits: () => hits };
  for (const k in read) Object.defineProperty(api, k, { get: read[k] });
  return Object.assign(api, { draw, down, move, up, back, go, lesson, guide });
})();
