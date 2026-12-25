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
  /** The colours of one orb: its disc and the sign on it. */
const SIGN = { gold: '#ffc928', space: '#ffb38a' };
Object.assign(SIGN, { storm: '#ffe23d', hole: '#2a1a86', beam: '#ffdf85' });
  function orbInk(k) { const L = Uni.look(k), plain = k === 'blast' || k === 'shield' || !L.bg, bg = plain ? L.orb : L.bg; return { bg, c: plain ? WHITE : SIGN[k] || L.you }; }
  function orbDisc(k, x, y, r, edge) { const q = orbInk(k); if (edge) { X.fillStyle = WHITE; disc(x, y, r + edge); } X.fillStyle = q.bg; disc(x, y, r); Uni.sign(k, x, y, r * 0.48, q.c, q.bg); }
  /** How a universe looks; orbs that act at once have none and borrow the colour of the day. */
  const look = k => { const L = Uni.look(k); return !k || k === 'blast' || k === 'shield' ? { ...L, bg: null } : L; };
  const dashes = (x, y, r, w, c) => { X.save(); X.strokeStyle = c; X.lineCap = 'butt'; const n = Math.max(8, Math.round(r * TAU / 12)), s = r * TAU / n; X.setLineDash([s * 0.5, s * 0.5]); ring(x, y, r, w); X.restore(); };

  // ---------- one grid for every screen: three columns, blocks edge to edge, words on the left margin ----------
  const GOLD = '#ffc928', DARK = '#15151a', third = i => Math.round(V.W * i / 3);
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
  function pill(id, x, y, w, h, s, ic, fill, ink, e, act) { X.save(); X.globalAlpha *= e.a; held(id, x, y + e.y, () => { X.fillStyle = fill; pillPath(x, y + e.y, w, h); X.fill(); const px = size(s, z(15), w - 62 * u()), g = 11 * u(), tw = wide(s, px), l = x - (tw + g * 2 + 11 * u()) / 2; icon(ic, l + g, y + e.y, g * 0.86, ink, fill); T(s, l + g * 2 + 11 * u(), y + e.y, px, ink, 1, 'left'); }); X.restore(); hit(id, x, y, w, h, act); }

  // ---------- coins and friends ----------
  const CAST = ['dot', ...PKEYS], who = k => k === 'dot' ? { name: 'Dot', say: 'No trick. Just you', cost: 0 } : PALS[k], owns = k => k === 'dot' || S.pals.includes(k), me = () => S.pal || 'dot', pbg = k => k === 'dot' ? col() : Pal.bg(k);
  const canGet = () => PKEYS.some(k => !S.pals.includes(k) && PALS[k].cost <= S.coins);
  /** A coin and a number to the right of it. */
  function purse(x, y, n, px, c, a = 1) { if (a <= 0.004) return; X.save(); X.globalAlpha *= Math.min(1, a); Uni.chip(x, y, px * 0.52, 0.25); X.restore(); T(String(n), x + px * 0.95, y, px, c, a, 'left'); }
  function pursed(right, y, n, px, c, a) { purse(right - wide(String(n), px) - px * 0.95, y, n, px, c, a); }
  /* The wall of characters: three columns, four rows. The one you play as takes four places, the other eight take one each. */
  function pcells() {
    const top = Math.round(head() + backR() + 16 * u()), me_ = me(), rest = CAST.filter(k => k !== me_), H = V.H - top - V.bottom, out = {}; const put = (k, x0, y0, x1, y1, d) => { out[k] = { k, x: (x0 + x1) / 2, y: (y0 + y1) / 2, x0, y0, w: x1 - x0, h: y1 - y0, d, hero: k === me_ }; };
    if (V.W > V.H * 0.95) { const X_ = i => Math.round(V.W * i / 6), Y = i => top + Math.round(H * i / 2); put(me_, 0, Y(0), X_(2), Y(2), 0); rest.forEach((k, i) => { const c = 2 + i % 4, r = i < 4 ? 0 : 1; put(k, X_(c), Y(r), X_(c + 1), Y(r + 1), c + r); }); }
      else { const Y = i => top + Math.round(H * i / 4), P = [[2, 0], [2, 1], [0, 2], [1, 2], [2, 2], [0, 3], [1, 3], [2, 3]]; put(me_, 0, Y(0), third(2), Y(2), 0); rest.forEach((k, i) => { const [c, r] = P[i]; put(k, third(c), Y(r), third(c + 1), Y(r + 1), c + r); }); }
    return CAST.map(k => out[k]);
  }
  function pals() {
    header('Characters', WHITE, wide(String(S.coins), z(17)) + 44 * u()); { const e = at(0.6); pursed(V.W - M(), head(), S.coins, z(17), WHITE, e.a); }
    const next = PKEYS.find(k => !owns(k) && PALS[k].cost <= S.coins), low = V.bottom;
    pcells().forEach((q, i) => {
      const e = at(1 + q.d * 0.7, 40), P = who(q.k), mine = owns(q.k), can = !mine && P.cost <= S.coins, id = 'p' + i, bg = pbg(q.k), U = u(), px = q.hero ? size(P.name, 56 * U, q.w - 32 * U) : z(19), l = q.x0 + (q.hero ? 16 : 12) * U, tag = 32 * U, foot = q.y0 + q.h >= V.H - low - 1 ? low + 40 : 0;
      const r = q.hero ? Math.min(q.w * 0.4, q.h * 0.33) : Math.min(q.w * 0.33, q.h * 0.27), cx = q.x, cy = q.y0 + (q.hero ? q.h * 0.42 : (q.h - tag) * 0.52), hop = q.k === next && !calm ? -Math.max(0, Math.sin(V.t * 5)) * 7 * U * (Math.sin(V.t * 1.25) > 0 ? 1 : 0) : 0;
      X.save(); X.globalAlpha *= e.a; held(id, q.x, q.y, () => {
        X.save(); X.beginPath(); X.rect(q.x0, q.y0 + e.y, q.w, q.h + foot); X.clip(); block(q.x0, q.y0 + e.y, q.w, q.h + foot, mine || can ? bg : mix(bg, INK, 0.86)); 
        Pal.draw(q.k, cx, cy + e.y + hop, r * (inn ? 0.7 + 0.3 * e.k : 1), mine ? { t: V.t + i, edge: 0 } : { shade: can ? WHITE : mix(bg, INK, 0.62), edge: 0, t: 0.8 });
        if (can) { block(q.x0, q.y0 + q.h - tag + e.y, q.w, tag + foot, GOLD); T('Unlock', l, q.y0 + q.h - tag / 2 + e.y, size('Unlock', z(14), q.w - 24 * U), INK, 1, 'left'); }
        else if (mine) T(P.name, l - (q.hero ? px * 0.04 : 0), q.y0 + q.h - (q.hero ? px * 0.36 + 18 * U : tag / 2) + e.y, px, say3(bg), 1, 'left'); else purse(l + px * 0.5, q.y0 + q.h - tag / 2 + e.y, P.cost, z(14), WHITE, 0.8);
        X.restore(); }); X.restore();
      hit(id, q.x, q.y, q.w, q.h, () => { tap(); pick = q.k; pickT = 0; gotT = 9; go('pal'); });
    });
  }
  /** The scene that shows how something works: the real game, played by a painted finger. */
  function scene(kind, k, y0, y1, key, bg, dt, a) {
    const D = Demo.play(kind, k, { y0, y1 }, dt), g = D.g, L = Uni.look(key), end = clamp((D.end - D.t) * 5, 0, 1) * clamp(D.t * 5, 0, 1); X.save(); X.translate(V.W / 2, (y0 + y1) / 2); X.scale(Demo.ZOOM, Demo.ZOOM); X.translate(-V.W / 2, -(y0 + y1) / 2); X.globalAlpha *= a; Uni.under(g, key, V.t, dt); for (const o of g.orbs) Uni.orb(o, V.t); Uni.mate(g, V.t, dt); X.globalAlpha = 1; Uni.danger(g, key, V.t, L, null); Uni.you(g, key, V.t, L, { pop: 0, born: 1, dt }); Uni.over(g, key, V.t, dt); X.restore(); X.globalAlpha = 1;
    const fy = (y0 + y1) / 2 + (g.p.y - (y0 + y1) / 2) * Demo.ZOOM + 42, big = g.on.giant > 0 ? 22 : 0; X.save(); X.globalAlpha = 0.95 * a * end; finger(V.W / 2 + (g.p.x - V.W / 2) * Demo.ZOOM + 10, fy + big, 0.85, WHITE, INK, g.v > 60 ? 1 : 0); X.restore();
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
  /** One character: the name as a headline, what it does shown live, and the character itself rising out of the block you press. */
  function pal(dt) {
    const k = pick; if (!k) return; if (inn) { pickT += dt; gotT += dt; } const W = V.W, U = u(), m = M(), P = who(k), bg = pbg(k), c = say3(bg), mine = owns(k), left = P.cost - S.coins, top = head() + backR(), e = at(0.5), fy = footY(), v = clamp(pickT / 0.35, 0, 1), sl = calm ? 0 : (1 - spring(v)) * W * 0.5 * (pal.dir || 0), a = e.a * ease(pickT / 0.2);
    const px = 92 * U, ny = top + 20 * U + px * 0.42, ps = z(20), lh = ps * 1.28, said = lines(P.say, ps, W - m * 2), sy = ny + px * 0.42 + 20 * U, R = Math.min(W * 0.29, V.H * 0.135), X0 = W - R * 0.95, Y0 = fy - R * 0.4, y0 = sy + lh * (said.length - 0.5) + 6 * U, y1 = Y0 - R * 1.2;
    const show = gotT < GOT && !calm, q = clamp((gotT - 0.95) / 0.4, 0, 1), fall = q * q * (3 - 2 * q); // just unlocked: it fills the page, then takes its place
    if (inn && !show) scene('pal', k, y0, y1, null, bg, dt, a); T(P.name, m - px * 0.05 + sl, ny + e.y, size(P.name, px, W - m * 2 - 112 * U), c, a, 'left'); said.forEach((s, i) => T(s, m + sl * 0.7, sy + lh * i + e.y, ps, c, a, 'left')); steps(ny + px * 0.1, c, e.a, d => pal.turn(d));
    const big = Math.min(W * 0.4, (fy - y0) * 0.36), pop = show ? spring((gotT - 0.16) / 0.42) : 1; X.save(); X.globalAlpha *= a; X.beginPath(); X.rect(0, 0, W, fy); X.clip(); Pal.draw(k, show ? lerp(W / 2, X0, fall) : X0 + sl, show ? lerp((y0 + fy) / 2, Y0, fall) : Y0 + e.y, show ? lerp(big * Math.max(0, pop), R, fall) : R, { t: V.t, edge: 0, lx: Math.sin(V.t * 0.9), ly: Math.cos(V.t * 0.7) * 0.6, bite: k === 'nib' ? Math.max(0, Math.sin(V.t * 1.7) - 0.7) * 3 : show ? 1 - fall : 0 }); X.restore();
    pursed(W - m, head(), S.coins, z(17), c, e.a);
    const e2 = at(1.6), can = !mine && left <= 0, here = me() === k, gold = near(bg, GOLD) ? INK : GOLD;
    foot('get', here ? 'Play' : mine ? 'Choose' : can ? 'Unlock' : left + ' more', here ? { fill: WHITE, ink: INK, play: 1 } : mine ? { fill: INK, ink: WHITE } : can ? { fill: gold, ink: gold === INK ? WHITE : INK, price: P.cost } : { fill: INK, ink: WHITE, coin: 1, part: S.coins / P.cost, part_: '#34343d' }, e2, () => {
      if (here) { buzz('soft'); Game.start(W / 2, fy + footH() / 2, { skip: 1 }); if (cur !== 'play') go('play'); } else if (mine) { S.pal = k === 'dot' ? null : k; keep(); gotT = 5; Snd.fx('toggle', true); buzz('chain'); } else if (can) { S.coins -= P.cost; S.pals.push(k); S.pal = k; keep(); gotT = 0; Snd.fx('unlock'); buzz('big'); } else { Snd.fx('back'); buzz('tick'); } });
    if (show && gotT < 0.42) { const h = (V.H - fy) + (fy + 40) * (gotT < 0.16 ? ease(gotT / 0.16) : 1 - ease((gotT - 0.16) / 0.26)); block(0, gotT < 0.16 ? V.H - h : 0, W, gotT < 0.16 ? h : Math.max(0, h - (V.H - fy)), GOLD); } // the gold you paid runs up the page
    pal.turn = d => { const i = CAST.indexOf(k); pick = CAST[(i + d + CAST.length) % CAST.length]; pickT = 0; gotT = 9; pal.dir = d; Snd.fx('slide'); buzz('tick'); };
    hit('back', m + backR(), head(), backR() * 2 + 12, backR() * 2 + 12, () => api.back());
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
  /** The one you play as, cut by its block, and the coins that unlock the others. */
  function palsTile(L) {
    const k = me(), W = third(2), U = u(), c = col(), own = pbg(k), bg = near(own, c) ? mix(c, INK, 0.24) : own, ink = say3(bg), p = pr.pals ? pr.pals.v : 0, t = calm ? 0 : V.t, get = canGet() ? 32 * U : 0, r = Math.min((L.th - get) * 0.44, W * 0.29);
    tile('pals', 0, L.ty, W, L.th, bg, 3, (x, y) => {
      Pal.draw(k, W - r * 1.02, y + (L.th - get) * 0.76, r * (1 + 0.06 * p), { t, edge: 0, lx: clamp(Math.sin(t * 0.9) * 1.6, -1, 1), ly: -p, bite: p });
      T('Characters', L.m, y + 27 * U, size('Characters', z(20), W - L.m * 2), ink, 1, 'left'); purse(L.m + z(18) * 0.55, y + 56 * U, S.coins, z(18), ink); if (get) strip(0, y + L.th, W, get, 'New one', L.m);
    });
  }
  /** Your newest orb, as large as its block. */
  function orbsTile(L) {
    const own = KEYS.filter(have), news = own.includes(S.fresh), k = news ? S.fresh : own[own.length - 1], x0 = third(2), w = V.W - x0, U = u(), l = 14 * U, get = news ? 32 * U : 0, r = Math.min(w * 0.56, (L.th - get) * 0.4);
    tile('orbs', x0, L.ty, w, L.th, INK, 3.6, (x, y) => { orbDisc(k, x + w - r * 0.72, y + L.th - get - r * 0.6, r); T('Orbs', x + l, y + 27 * U, z(20), WHITE, 1, 'left'); T(own.length + ' of ' + KEYS.length, x + l, y + 54 * U, z(14), WHITE, 1, 'left'); if (get) strip(x, y + L.th, w, get, 'New', x + l, WHITE); });
  }
  function home(dt) {
    const L = homeL(), c = col(), k = on(c), first = !S.runs, w = wide('Drift', L.px); const e0 = at(0);
    if (cur === 'home' || prev === 'home') { X.save(); X.globalAlpha = inn ? clamp(tt * 4, 0, 1) : cur === 'play' ? 1 : e0.a; for (const d of flock(L, V.t, inn ? 0 : cur === 'play' ? ease(tt / 0.4) : 0)) dart(d.x, d.y, d.a, d.r, INK); X.restore(); }
    let x = V.W / 2 - w / 2; if (api.debug && inn) { T('Drift', V.W / 2, L.title, L.px, WHITE, 0.01); } const dbg = api.debug; api.debug = false; [...'Drift'].forEach((ch, i) => { const e = at(i * 0.8, L.px * 0.55), lx = V.W / 2 - w / 2 + wide('Drift'.slice(0, i + 1), L.px) - wide(ch, L.px); T(ch, lx, L.title + e.y, L.px, WHITE, e.a, 'left'); }); api.debug = dbg; void x;
    if (first) { hit('start', V.W / 2, V.H / 2, V.W, V.H, null, { down: 1 }); return; }
    hit('start', V.W / 2, L.lo / 2, V.W, L.lo, null, { down: 1 });
    palsTile(L); orbsTile(L); const w2 = third(2), cy = L.by + L.bh / 2, U = u();
    tile('scores', 0, L.by, w2, L.bh, INK, 4.2, (x, y) => { // the best score of this mode, rolling when the mode changes
      const yy = y + L.bh / 2, l = L.m + 40 * U, num = (m, a, dx) => { const b = bestOf(m), s = b ? String(b) : 'No score yet'; T(s, l + dx, yy, size(s, b ? 36 * U : z(18), w2 - l - 10 * U), WHITE, a, 'left'); }, q = ease(bestA.t / 0.28); if (bestA.m && q < 1) num(bestA.m, 1 - q * 1.6, -bestA.d * q * 60); num(S.mode, q, bestA.d * (1 - q) * 60); icon('scores', L.m + 13 * U, yy, 13 * U, WHITE); });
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
    hit('erase', W / 2, ey + eh / 2, W, eh, () => { if (erased > 0) return; if (erase > 0) { erase = 0; erased = 2.4; Object.assign(S, { runs: 0, orbs: 0, use: {}, fresh: null, scores: { easy: [], medium: [], hard: [] }, taught: false, school: false, coins: 0, pals: [], pal: null, met: {}, quest: {} }); keep(); Snd.fx('toggle', false); buzz('soft'); } else { erase = 3.2; tap(); } });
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
  function cells() { const top = head() + backR() + 12 * u(), bot = V.H - V.bottom - 10 * u(), c = V.W > V.H * 0.95 ? 5 : 3, rows = Math.ceil(KEYS.length / c), ph = (bot - top) / rows, pw = V.W / c, lab = 26 * u(), r = Math.min((ph - lab - 8 * u()) / 2, pw * 0.44, 96); return KEYS.map((k, i) => ({ k, x: pw * (i % c + 0.5), y: top + ph * (Math.floor(i / c) + 0.5) - lab / 2, r, label: r + lab / 2 + 3 * u(), ph, pw })); }
  /** The wall of orbs: colour is yours, a dark one waits, the next one says how far it is. */
  function orbs(dt) {
    if (det && det.o >= 1 && !det.close) { detail(dt); return; } // the collection is fully covered
    if (det && det.close && det.o <= dt / 0.3) det = null;
    const C = cells(), n = KEYS.filter(have).length, nx = KEYS.find(k => !have(k)); header('Orbs', WHITE); { const e = at(0.6); T(n + ' of ' + KEYS.length, V.W - M(), head(), z(17), WHITE, e.a, 'right'); }
    C.forEach((q, i) => { const e = at(1 + i * 0.3), ok = have(q.k), y = q.y, r = q.r * (inn ? 0.4 + 0.6 * e.k : e.k), px = z(14); X.save(); X.globalAlpha *= e.a;
      if (ok) { held('o' + i, q.x, y, () => { if (!(det && det.k === q.k && det.o > 0)) orbDisc(q.k, q.x, y, r); T(ORBS[q.k].name, q.x, y + q.label, px, WHITE); }); hit('o' + i, q.x, q.y + 8, q.pw, q.ph, () => open(q.k, q)); }
      else { const Q = orbInk(q.k), soon = q.k === nx, left = ORBS[q.k].need - S.orbs, hue = lum(Q.bg) < 0.06 ? Q.c : Q.bg; X.fillStyle = mix(hue, INK, soon ? 0.72 : 0.84); disc(q.x, y, r);
        if (soon) { const from = Math.max(0, ...KEYS.filter(have).map(k => ORBS[k].need)), p = clamp((S.orbs - from) / Math.max(1, ORBS[q.k].need - from), 0, 1); X.strokeStyle = WHITE; if (p > 0.01) ring(q.x, y, r - 2.5, 5, -Math.PI / 2, -Math.PI / 2 + TAU * p); T(String(left), q.x, y, size(String(left), r * 0.8, r * 1.2), WHITE); const s = left === 1 ? 'more orb' : 'more orbs'; T(s, q.x, y + q.label, size(s, px, q.pw - 8), WHITE); }
        else Uni.sign(q.k, q.x, y, r * 0.5, mix(hue, INK, 0.6), mix(hue, INK, 0.84)); }
      X.restore(); });
    if (det) detail(dt);
  }
  function open(k, q, dir = 0) { const old = det && det.o > 0 ? det : null; Snd.fx(old ? 'slide' : 'tap'); buzz('tick'); const c = old ? q : cells()[KEYS.indexOf(k)]; det = { k, x: c.x, y: c.y, r: old ? 0 : c.r, o: 0, t: 0, dir, under: old ? old.k : null, close: 0 }; }
  function detail(dt) {
    const D = det, W = V.W, H = V.H, m = M(); if (inn) D.t += dt; if (D.close) { D.o -= dt / 0.3; if (D.o <= 0) { det = null; return; } } else D.o = Math.min(1, D.o + dt / 0.48); if (inn) hits = [];
    const cell = cells()[KEYS.indexOf(D.k)], ox = D.close ? cell.x : D.x, oy = D.close ? cell.y : D.y, r0 = D.close ? cell.r : D.r, k = D.close ? 1 - ease(1 - D.o) : ease(D.o), far = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy)) + 10, back = key => { const L = look(key); X.fillStyle = L.bg || col(); X.fillRect(0, 0, W, H); X.save(); if (key === 'space') X.scale(1.24, 1.24); Uni.back(key, col(), V.t, ghost()); X.restore(); };
    X.save(); if (D.under && D.o < 1) { back(D.under); } X.beginPath(); X.arc(ox, oy, lerp(r0, far, k), 0, TAU); X.clip(); back(D.k);
    const L = look(D.k), bg = L.bg || col(), big = L.ink && contrast(L.ink, bg) >= 2.9 ? L.ink : say3(bg), O = ORBS[D.k], U = u(), top = head() + backR(), n = uses(D.k), lv = lvl(D.k), ps = z(20), said = lines(O.say, ps, W - m * 2), lh = ps * 1.28, name = size(O.name, 92 * U, W - m * 2 - 112 * U), ny = top + 20 * U + 92 * U * 0.42, sy = ny + 92 * U * 0.42 + 20 * U, py = V.H - V.bottom - m - 7 * U, y0 = sy + lh * (said.length - 0.5) + 12 * U, y1 = py - 26 * U;
    const s = i => D.close ? { a: clamp(D.o * 2 - 1, 0, 1), k: 1, y: 0 } : (v => ({ a: clamp(v * 2, 0, 1), k: calm ? 1 : spring(v), y: calm ? 0 : (1 - spring(v)) * 24 }))(clamp((D.t - 0.08 - i * 0.045) / 0.3, 0, 1));
    if (inn && !D.close && k > 0.5) scene('orb', D.k, y0, y1, O.d ? D.k : null, bg, dt, clamp(D.t * 3 - 0.6, 0, 1));
    let e = s(1); T(O.name, m - name * 0.05, ny + e.y, name, big, e.a, 'left'); e = s(2); said.forEach((v, i) => T(v, m, sy + lh * i + e.y, ps, big, e.a, 'left'));
    // how often you took it: three steps, each makes it last longer
    e = s(3); const R = 8 * U, S3 = n + (n === 1 ? ' time' : ' times'); for (let i = 0; i < 3; i++) { const x = m + R + i * 25 * U, y = py + e.y; X.globalAlpha = e.a; X.fillStyle = X.strokeStyle = big; if (i < lv) disc(x, y, R * (D.close ? 1 : spring(clamp((D.t - 0.3 - i * 0.07) * 4, 0, 1)))); else ring(x, y, R - 1.4, 2.8); X.globalAlpha = 1; } T(n ? 'Used ' + S3 : 'Not used yet', W - m, py + e.y, z(18), big, e.a, 'right');
    // to the neighbours
    const A = KEYS.filter(have), i = A.indexOf(D.k); if (A.length > 1 && inn && !D.close) steps(ny + 92 * U * 0.1, big, s(2.5).a, d => open(A[(i + d + A.length) % A.length], { x: d < 0 ? 0 : W, y: ny, r: 0 }, d));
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
