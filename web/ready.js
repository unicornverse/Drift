/* READY: everything is shown to the graphics chip once before the player sees it.
   Why: the first time a phone draws a new kind of thing (this gradient in that shape) its graphics chip has to be programmed for it. On the owner's phone (Galaxy M30s) that froze the game for up to 0.7 seconds, for each character once.
   The phone keeps these programs, so the long part runs only at the first start after an update (and after an update of the browser part of the phone). The short part, the small pictures of the characters, runs at every start.
   Nothing here changes a rule, a score or what is saved. */
const Ready = (() => {
  const id = '__BUILD__|' + ((navigator.userAgent.match(/Chrome\/[\d.]+/) || [''])[0]), KEY = 'drift.ready', CAP = 20; /* seconds: never longer than this */
  /* The phone throws its programs away when the app is installed or updated. So the app itself keeps the note, in the same place as the programs (MainActivity: known, learned). */
  const old = () => { try { return window.Native && Native.known ? Native.known(id) : localStorage[KEY] === id; } catch (e) { return true; } }, note = () => { try { if (window.Native && Native.learned) Native.learned(id); else localStorage[KEY] = id; } catch (e) {} };
  let parts = [], list = null, i = 0, t0 = 0, long = false, bar = 0;
  /** One picture of a run, as Game.draw does it, only for the eye of the graphics chip. */
  const field = (g, dt) => { const L = Uni.look(null), st = { pop: 0.5, born: 1, dt, beat: false }; for (const e of g.ev.splice(0)) { Uni.fx(e, g, null); } Uni.back(null, COLS[0], V.t, g); Uni.under(g, null, V.t, dt); for (const o of g.tools) Uni.tool(o, V.t); for (const o of g.orbs) Uni.orb(o, V.t); Uni.mate(g, V.t, dt); Uni.danger(g, null, V.t, L, null); Uni.you(g, null, V.t, L, st); Uni.over(g, null, V.t, dt); Uni.hud(g, L, st); };
  function things() {
    const A = [], cut = () => parts.push(A.length), R = Math.min(V.W * 0.27, 150) / Pal.BALL, x = V.W / 2, y = V.H * 0.42;
    parts = []; if (long) {
const some = S.runs ? PKEYS : ['dot'], few = S.runs ? KEYS : KEYS.slice(0, 3), lands = S.runs ? PLKEYS : ['field']; /* somebody who plays for the very first time does not wait for what he cannot see yet */
      A.push(...Tale.warm(S.runs ? S.pal : 'dot', S.runs ? formOf(S.up[S.pal]) : 0)); cut();
      for (const k of some) { for (let f = 0; f < 4; f++) A.push(() => { for (const [r, a, more] of [[R, 1, {}], [R * 0.58, 0.9, {}], [R * 0.8, 1, { mood: 'hit' }], [30, 1, { run: 1 }], [16, 1, {}], [28, 0.7, {}], [48, 1, {}], [R * 0.45, 1, {}]]) { X.save(); X.globalAlpha = a; X.translate(x, y); Pal.draw(k, 0, 0, r, { t: V.t, form: f, ...more }); X.restore(); } });
        for (let n = 0; n < 11; n++) A.push(() => { if (!n) UI.stage(k); else UI.draw(0.05); }); /* it jumps onto the stage and lands */ for (let n = 0; n < 8; n++) A.push(() => { if (!n) UI.go('pal'); UI.draw(0.05); }); for (let n = 0; n < 3; n++) A.push(() => { if (!n) UI.go('pals'); UI.draw(0.05); }); }
      cut(); for (const p of ['orbs', 'orb', 'finds', 'scores', 'settings', 'home']) for (let n = 0; n < 14; n++) A.push(() => { if (!n) UI.go(p); UI.draw(0.05); });
      for (const [kind, K] of [['pal', some], ['orb', few]]) { cut(); for (const k of K) for (let n = 0; n < 12; n++) A.push(() => { for (let j = 0; j < 7; j++) UI.show(kind, k, 0.05, j === 1 ? 1 : j === 4 && (kind === 'pal' || n % 3 === 0) ? 0.5 : 0); }); }
      cut(); lands.forEach((place, j) => { let g = null; for (let n = 0; n < 20; n++) A.push(() => { if (!g) { Uni.reset(); g = new Drift(V.W, V.H, { mode: 'medium', pool: KEYS, pal: PKEYS[(j * 2 + 1) % PKEYS.length], up: [5, 5, 5], place }); g.lvl = 5; } if (n === 4) j % 2 ? g.summon() : g.spawn('king'); if (n === 6) Toy.show(g); if (n === 9) { /* the walls of this place */ g.river = null; FORMS[{ field: 'canyon', sea: 'strait', storm: 'clouds', lava: 'tube', space: 'moons', frost: 'gorge', wild: 'roots', dune: 'ribs' }[place]](g, 1, () => {}); g.river.y = V.H * 0.9 + 200; } if (n === 13) { g.river = null; FORMS.giant(g, 1, () => {}); g.river.y = V.H * 0.8; } if (n === 16) g.river = null; if (n === 14) { g.pw = 1; g.use(); } if (n === 7) Lands.show(g); for (let q = 0; q < 24; q++) { g.grace = 9; g.step(0.0125); } field(g, 0.05); }); });
      if (S.runs) { let g = null; for (const f of ['duel', 'spits', 'sowers', 'glide', 'doors', 'waltz', 'canyon', 'giant', 'surge', 'bait', 'gun']) for (let n = 0; n < 5; n++) A.push(() => { /* the newer dangers (moves.js), each once */ if (!n) { Uni.reset(); g = new Drift(V.W, V.H, { mode: 'medium', pool: KEYS }); g.lvl = 5; g.wave.breath = false; g.wave.T = 99; g.kinds = []; const later = []; if (f === 'surge') { g.maw = { y: g.H, t: 0, T: 99, h: 'rise', arms: [], next: 99, hurt: 0, flood: 1, surge: null, gather: 0, rise: 0 }; } if (f === 'gun') { g.gunFirst = 0; g.lvl = 4; g.gunNow = () => true; g.now_ = { waves: ['king', 'king', 'king'], plan: [0, 0, 0] }; g.wave.i = 2; g.startWave(); } else { FORMS[f](g, 2, (t, q) => g.cues.push({ t, f: q, o: later.length })); g.plan = [f]; g.formT = 9; } } for (let q = 0; q < 48; q++) { g.grace = 9; g.step(0.0166); } field(g, 0.05); }); }
      A.push(() => { Demo.stop(); Uni.reset(); UI.go('home'); }); cut();
    }
    for (let n = 0; n < PKEYS.length * 5; n++) A.push(() => UI.warm(n)); cut(); return A;
  }
  /** What the player sees: the name of the game, and when it takes longer a line that fills. */
  function cover() {
    X.setTransform(V.D, 0, 0, V.D, 0, 0); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; X.fillStyle = Game.col(); X.fillRect(-2, -2, V.W / 2 + 2, V.H + 4); X.fillRect(V.W / 2, -2, V.W / 2 + 2, V.H + 4); /* two halves: one whole rectangle would let the browser throw away what lies under it, and nothing would be learned */
    const px = fit('Drift', V.W * 0.24, V.W - 60), y = V.H * 0.44; text('Drift', V.W / 2, y, px, WHITE); if (!long) return;
    bar += (i / list.length - bar) * 0.2; const w = Math.min(220, V.W * 0.5), yy = y + px * 0.5 + 44; X.fillStyle = 'rgba(255,255,255,.3)'; pillPath(V.W / 2, yy, w, 10); X.fill(); X.fillStyle = WHITE; pillPath(V.W / 2 - w / 2 + Math.max(10, w * bar) / 2, yy, Math.max(10, w * bar), 10); X.fill(); text('Getting ready', V.W / 2, yy + 34, 16, WHITE);
  }
  return {
    on: false, marks: [], at: () => i, name: j => ['story', 'characters', 'pages', 'powers', 'boosts', 'places', 'small'][long ? parts.findIndex(p => j < p) : 6],
    begin() { if (!window.Native && !window.__ready) return; long = !old(); this.on = true; i = 0; t0 = performance.now(); this.met = JSON.stringify(S.met); this.pal = S.pal; list = things(); this.size = list.length; cv.style.pointerEvents = 'none'; },
    /** One frame of it. */
    step() {
      const a = performance.now(); X.setTransform(V.D, 0, 0, V.D, 0, 0);
      do { V.t += 0.02; X.save(); try { list[i](); } catch (e) { if (window.__ready) throw e; } X.restore(); i++; } while (i < list.length && performance.now() - a < (long ? 26 : 12));
      this.marks.push([i, performance.now() - t0 | 0]); cover(); if (i < list.length && a - t0 < CAP * 1000) return;
      if (long) { S.met = JSON.parse(this.met); S.pal = this.pal; UI.stage(null); Uni.reset(); Demo.stop(); UI.go(S.met.tale > 3 ? 'home' : 'tale'); if (S.runs) note(); } this.took = a - t0; this.long = long; list = null; this.on = false; cv.style.pointerEvents = '';
    },
  };
})();
