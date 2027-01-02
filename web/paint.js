/* PAINT (2 January 2027): the second painter.
   Why: measured on the owner's phone (Galaxy M30s) a run is smooth, 59 pictures a second, but everything that was seen for the first time was painted in that very moment, and the phone stood still for 0.1 to 0.4 seconds: at the start of every place, at its surprise, at a crash, at the end.
   So the whole game runs a second time in a worker, on another core of the phone. That copy has no screen, no sound and saves nothing. It paints the pictures (sprite in core.js, the ground in at_beds.js) and sends them over ready made; the real game only takes them, a few each frame.
   It paints what is on the lists (warm), then plays a little by itself, without anyone seeing it, and so finds the pictures that are on no list: the coins that hop, the words, the joy of the place, each boost, the blow.
   If it is not there, late or broken, nothing changes: the game paints a missing picture itself, as before. */
const Paint = (() => {
  const key = o => [o.pal, o.place, o.P.toFixed(2), o.W].join();
  // ---------- here: the painter ----------
  if (WORK) {
    const had = new Set(); let jobs = [], busy = false;
    const copy = c => { const o = new OffscreenCanvas(c.width, c.height); o.getContext('2d', { willReadFrequently: true }).drawImage(c, 0, 0); return o.transferToImageBitmap(); };
    const post = (m, c) => { m.b = copy(c); self.postMessage(m, [m.b]); };
    const sent = (id, s) => { if (had.has(id)) return; had.add(id); post({ t: 'pic', id, w: s.w, h: s.h }, s.c); };
    const bed = (what, k, id, c) => { if (c) post({ t: 'bed', what, k, id }, c); else self.postMessage({ t: 'bed', what, k, id }); };
    /* How hard it works: 0 behind the first picture, else it sleeps so many times as long as it painted. Measured on his phone: at full speed it takes half of the pictures away from the run. */
    let pace = 0, t1 = 0, t0 = 0; const rest = () => { const d = performance.now() - t1; return new Promise(r => setTimeout(() => { t1 = performance.now(); r(); }, pace > 20 ? 600 : Math.min(900, d * pace))); }, idle_ = async o => { while (pace > 20 && jobs[0] === o) await rest(); }, safe = f => { try { f(); } catch (e) { self.postMessage({ t: 'say', e: String(e && e.stack || e).slice(0, 300) }); } };
    /* Plays for itself: f steps of a run, every third is drawn. Nobody sees the picture, only what had to be painted for it counts. */
    async function play(g, steps, mine) { for (let i = 0; i < steps; i++) { await idle_(mine); if (mine !== jobs[0]) return false; safe(() => { g.grace = 9; const q = g.joy, J = q && JOY[q.k], a = J && J.aim ? J.aim(g, q) : null; if (a) { const dx = a[0] - g.p.x, dy = a[1] - g.p.y, l = Math.hypot(dx, dy) || 1, v = Math.min(1, 24 / l); g.move(dx * v, dy * v); } else g.move(Math.sin(i / 20) * 6, Math.cos(i / 27) * 4); g.step(1 / 30); V.t += 1 / 30; if (i % 2 === 0) Ready.field(g, 1 / 15); else g.ev.length = 0; }); await rest(); } return true; }
    async function work() {
      if (busy) return; busy = true; while (jobs.length) { const o = jobs[0]; t0 = t1 = performance.now(); const over = () => jobs[0] !== o;
        safe(() => { Object.assign(S, o.S); V.W = o.W; V.H = o.H; V.P = o.P; V.D = o.P * 0.25; V.top = o.top; V.bottom = o.bottom; cv.width = Math.ceil(V.W * V.D); cv.height = Math.ceil(V.H * V.D); X = cv.getContext('2d', { willReadFrequently: true }); for (const k of ['fill', 'stroke', 'fillRect', 'fillText', 'strokeText', 'clearRect', 'drawImage']) X[k] = () => {}; /* nobody sees this picture: it is never filled, only what must be painted for it counts */ Uni.again(); X.setTransform(V.D, 0, 0, V.D, 0, 0); });
        const list = { pal: o.pal, up: o.up, place: o.place, pool: o.pool }; for (let i = 0; i < 1500 && !over(); i++) { let left = 0; safe(() => { left = Uni.ahead(list, 1); }); await rest(); if (!left && i) break; }
        self.postMessage({ t: 'done', k: o.k, part: 1, ms: performance.now() - t0 | 0 });
        if (o.pages) for (const q of [...PLKEYS.map(k => 'finds:' + k), 'pals', 'pal', 'orbs', 'orb']) { await idle_(o); if (over()) break; const [p, k] = q.split(':'); for (let n = 0; n < 6; n++) { safe(() => { if (k) S.place = k; if (!n) UI.go(p); V.t += 0.12; UI.draw(0.12); }); await rest(); } }
        if (o.pages) for (let i = 0; i < 400 && !over(); i++) { let more = false; safe(() => { more = UI.warm(i); }); await rest(); if (!more) break; await idle_(o); }
        if (o.pages && !over()) self.postMessage({ t: 'done', k: o.k, part: 3, ms: 0 });
        safe(() => Object.assign(S, o.S));
        if (o.play && !over()) { let g = null; const mk = (x = {}) => safe(() => { Uni.reset(); g = new Drift(V.W, V.H, { mode: 'medium', pool: o.pool, pal: o.pal, up: o.up, place: o.place, steps: S.lv, ...x }); g.lvl = 4; g.pw = 1; });
          mk(); await play(g, 60, o); if (!over()) { safe(() => g.goldGo()); await play(g, 40, o); } if (g.joyGo && !over()) { safe(() => g.joyGo()); await play(g, 330, o); } for (const k of o.pool) { if (over()) break; safe(() => { g.on = {}; g.take({ k, x: g.p.x, y: g.p.y }); }); await play(g, 60, o); } if (!over()) { safe(() => { g.pw = 1; g.use(); }); await play(g, 60, o); safe(() => { g.wave.t = 99; }); await play(g, 120, o); } }
        if (o.play) for (const [id, R] of [['gift', [13, 26, 56, 105]], ['giftBody', [105]], ['giftLid', [105]], ['giftIn', [105]], ['heart', [13, 26, 56, 125]], ['gem', [13, 26]], ...Thing.ids.map(k => [k, [26, 56, 13]])]) for (const r of R) { await idle_(o); if (over()) break; safe(() => Thing.warm(id, r)); await rest(); }
        if (jobs[0] === o) { jobs.shift(); SPR.clear(); Beds.empty(); self.postMessage({ t: 'done', k: o.k, part: 2, ms: performance.now() - t0 | 0 }); } } busy = false; }
    self.onmessage = e => { const m = e.data; if (m.pace !== undefined) { pace = m.pace; return; } if (m.lost) { for (const k of m.lost) had.delete(k); return; } jobs = [m]; work(); };
    return { sent, bed, had: id => had.has(id), lost() {}, ask() {}, on: false, busy: false, ready() { self.postMessage({ t: 'up' }); } };
  }
  // ---------- there: the game takes what comes ----------
  /* What the page has and a worker does not. It is turned into text, so it may use nothing from outside. */
  const stage = o => { self.__work = 1; self.window = self; const mk = () => { const c = new OffscreenCanvas(1, 1); c.style = {}; c.getBoundingClientRect = () => ({ left: 0, top: 0, width: o.W, height: o.H }); c.remove = () => {}; c.querySelector = () => null; return c; }; self.document = { createElement: mk, getElementById: mk, querySelector: () => null, addEventListener() {}, hidden: false, body: { appendChild() {} }, documentElement: { style: {} } }; self.matchMedia = () => ({ matches: o.calm }); self.devicePixelRatio = o.dpr; self.innerWidth = o.W; self.innerHeight = o.H; self.getComputedStyle = () => ({}); self.__shots = 1; const M = o.save; self.localStorage = { getItem: k => k in M ? M[k] : null, setItem() {}, removeItem() {} }; if (o.test) self.__test = 1;
    const t = atob(o.font), b = new Uint8Array(t.length); for (let i = 0; i < b.length; i++) b[i] = t.charCodeAt(i); self.__font = new FontFace('Unb', b.buffer, { weight: '700' }); self.fonts.add(self.__font); };
  let heard = 0, pages = 0, asked = 0, todo = false, pc = 0, W = null, up = false, want = null, last = '', Q = []; const done = new Set();
  const die = () => { if (W) W.terminate(); W = null; up = false; todo = false; };
  function begin() {
    if (W || typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return; try { const src = document.getElementById('js').textContent, css = document.querySelector('style').textContent, font = css.match(/base64,([^)]+)\)/)[1]; let full = null; try { full = localStorage.getItem('drift.full'); } catch (e) {}
      const o = { W: V.W, H: V.H, dpr: devicePixelRatio, calm, font, test: testApp, save: full ? { 'drift.full': full } : {} }, url = URL.createObjectURL(new Blob(['(', stage.toString(), ')(', JSON.stringify(o), ');\n', src], { type: 'text/javascript' })); W = new Worker(url); W.onerror = e => { api.err = e.message + ' ' + e.lineno; die(); }; W.onmessage = e => { const m = e.data; heard = performance.now(); if (m.t === 'up') { up = true; if (want) { W.postMessage(want); want = null; } } else if (m.t === 'say') api.err = m.e; else if (m.t === 'done') { if (m.part === 3) pages = 1; if (m.k === last && m.part === 1) todo = false; Q.push(m); } else Q.push(m); }; } catch (e) { api.err = String(e); die(); }
  }
  /** Asks for everything a run with this character in this place needs. */
  function ask(o) {
    if (!W) return false; const m = { pal: S.pal, place: 'field', pool: KEYS, pages: 0, play: 1, ...o, W: V.W, H: V.H, P: V.P, top: V.top, bottom: V.bottom, S: { pal: S.pal, pals: S.pals, lv: S.lv, up: S.up, looks: S.looks, place: S.place, open: S.open, places: S.places, finds: S.finds } }; m.up = S.up[m.pal] || [0, 0, 0]; m.k = key(m); m.pages = pages ? 0 : 1; if (m.k === last) return true; last = m.k; todo = true; asked = performance.now(); m.S = JSON.parse(JSON.stringify(m.S)); if (up) W.postMessage(m); else want = m; return true;
  }
  const api = {
    on: true, begin, ask, /* it is painting the ground that is missing: the game waits for it with a flat colour and does not paint it itself */ get busy() { return up && todo && performance.now() - asked < 15000; }, n: 0, err: '', get alive() { return !!W; }, get waiting() { return Q.length; }, has: o => done.has(key({ ...o, P: V.P, W: V.W })),
    sent() {}, bed() {}, ready() {}, lost(L) { if (up) W.postMessage({ lost: L }); last = ''; },
    /** How much of the phone it may use now. */
    pace() { if (up && todo && pc < 20 && performance.now() - Math.max(heard, asked) > 9000) { api.err = 'silent'; die(); return; } const n = Ready.on ? 0 : UI.screen === 'play' ? (todo ? 4 : 99) : todo && UI.screen === 'finds' ? 0.7 : todo ? 1.5 : 2.5; if (n !== pc && up) { pc = n; W.postMessage({ pace: n }); } },
    /** Takes what has come, for ms milliseconds. */
    take(ms) { const a = performance.now(); while (Q.length && performance.now() - a < ms) { const m = Q.shift(); if (m.t === 'done') { done.add(m.k); api.log = (api.log || '') + ' ' + m.k.split(',').slice(0, 2).join() + m.part + ':' + m.ms; continue; } if (m.t === 'bed') { Beds.put(m.what, m.k, m.id, m.b && give(m.b)); if (m.b) m.b.close(); continue; }
        if (!SPR.has(m.id)) { const c = give(m.b); SPR.set(m.id, { c, again: () => { const r = document.createElement('canvas'); r.width = c.width; r.height = c.height; pen(r).drawImage(c, 0, 0); return r; }, w: m.w, h: m.h, at: V.t }); api.n++; } m.b.close(); } },
  };
  return api;
})();
