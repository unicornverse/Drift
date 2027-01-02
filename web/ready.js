/* READY: everything is shown to the graphics chip once before the player needs it.
   Why: the first time a phone draws a new kind of thing (this gradient in that shape) its graphics chip has to be programmed for it. On the owner's phone (Galaxy M30s) that froze the game for up to 0.7 seconds, for each character once.
   The phone keeps these programs, so this is only needed after an update (and after an update of the browser part of the phone).
   Until 5.11 the player waited for all of it, about 14 seconds. Since 5.12 nobody waits (the owner, 1 January 2027: "make sure we don't make the user wait"):
   NOW, behind the first picture, only what comes next: the story or the start screen, your own character, the pages and a run. 3 seconds at most.
   LATER, while the start screen is quiet and no finger touches it: everything else, one small thing at a time, painted on a small hidden canvas, and after each a pause that is as long as it was heavy. A touch stops it at once, it goes on the next time, also after the app was closed.
   Somebody new (no run yet) has his own short list: the story, the practice and the first run, 2 seconds at most.
   Nothing here changes a rule, a score or what is saved. */
const Ready = (() => {
  const id = '__BUILD__|' + ((navigator.userAgent.match(/Chrome\/[\d.]+/) || [''])[0]), KEY = 'drift.ready', CAP_ = 4; /* once after an update */ /* seconds: never longer than this */ let CAP = CAP_;
  /* The phone throws its programs away when the app is installed or updated. So the app itself keeps the note, in the same place as the programs (MainActivity: known, learned). */
  const old = () => { try { return window.Native && Native.known ? Native.known(id) : localStorage[KEY] === id; } catch (e) { return true; } }, note = () => { try { if (window.Native && Native.learned) Native.learned(id); else localStorage[KEY] = id; } catch (e) {} };
  /* WHICH STEPS (2 January 2027). Before, 650 pictures were drawn, and while he played the chip still had 75 programs to learn: every one a small stop. Counted with a real chip program list (tools/checks/cover.py): only these steps teach something. After new kinds of drawing: run it again and put the steps it names in here. learn.py counts what is left while you play. */
  const GOOD = { field: [1, 2, 3, 4, 6, 7, 8, 9, 14, 15, 17], sea: [5, 6, 13, 14, 19], frost: [3, 5, 6, 7, 14], storm: [13, 14], space: [9], wild: [7], lava: [7], dune: [7], dangers: { duel: [3, 4], spits: [1], bait: [3], gun: [4] },
    beings: { iron: [0, 1, 2], water: [0, 1, 3], fire: [0], ice: [0, 3], stone: [0], diamond: [0], gilt: [1, 2], mercury: [0, 1], slime: [0, 2], dot: [0, 3] }, orbs: { rush: 5, gun: 2, beam: 3, train: 5, bombs: 4, wind: 4, boomer: 6, rewind: 1, stomp: 3 }, pals: { stone: 5, gilt: 6, slime: 10 } };
  const SMALL = 0.3; let one = null, now_ = [], later_ = [], i = 0, t0 = 0, long = false, quiet = 0, ld = null, fly = null, hid = null, wait = 1.1;
  /** One picture of a run, as Game.draw does it, only for the eye of the graphics chip. */
  const field = (g, dt) => { const L = Uni.look(null), st = { pop: 0.5, born: 1, dt, beat: false }; for (const e of g.ev.splice(0)) { Uni.fx(e, g, null); } Uni.back(null, COLS[0], V.t, g); Uni.under(g, null, V.t, dt); for (const o of g.tools) Uni.tool(o, V.t); for (const o of g.orbs) Uni.orb(o, V.t); Uni.mate(g, V.t, dt); Uni.danger(g, null, V.t, L, null); Uni.you(g, null, V.t, L, st); Uni.over(g, null, V.t, dt); Uni.hud(g, L, st); };
  const R = () => Math.min(V.W * 0.27, 150) / Pal.BALL;
  /** A character in all its sizes, form f. */
  const tag = (n, f) => { f.tag = n; return f; };
  /* In two halves: the large one alone, then the others. Each half is one small stop. */
  const being = (k, f, h = 0) => tag(k + f + (h ? 'b' : ''), () => { const q = R(), L = [[q, 1, {}], [q * 0.58, 0.9, {}], [q * 0.8, 1, { mood: 'hit' }], [30, 1, { run: 1 }], [16, 1, {}], [28, 0.7, {}], [48, 1, {}], [q * 0.45, 1, {}]]; for (const [r, a, more] of h ? L.slice(1) : L.slice(0, 1)) { X.save(); X.globalAlpha = a; X.translate(V.W / 2, V.H * 0.42); Pal.draw(k, 0, 0, r, { t: V.t, form: f, ...more }); X.restore(); } });
  /** A run in a place, with everything in it. */
  const lands = (B, place, j, pal) => { let g = null; const pick = GOOD[place], go = n => { if (!g) { Uni.reset(); g = new Drift(V.W, V.H, { mode: 'medium', pool: KEYS, pal: pal || PKEYS[(j * 2 + 1) % PKEYS.length], up: [5, 5, 5], place }); g.lvl = 5; } if (n === 4) j % 2 ? g.summon() : g.spawn('king'); if (n === 6) Toy.show(g); if (n === 9) { /* the walls of this place */ g.river = null; FORMS[{ field: 'canyon', sea: 'strait', storm: 'clouds', lava: 'tube', space: 'moons', frost: 'gorge', wild: 'roots', dune: 'ribs' }[place]](g, 1, () => {}); g.river.y = V.H * 0.9 + 200; } if (n === 13) { g.river = null; FORMS.giant(g, 1, () => {}); g.river.y = V.H * 0.8; } if (n === 16) g.river = null; if (n === 14) { g.pw = 1; g.use(); } if (n === 7) Lands.show(g); for (let q = 0; q < 24; q++) { g.grace = 9; g.step(0.0125); } }; let from = 0; for (const n of pick) { const a = from; from = n + 1; B.push(tag(place + n, () => { for (let m = a; m <= n; m++) { go(m); if (m < n) g.ev.length = 0; } field(g, 0.05); })); } };
  const dangers = B => { let g = null; for (const [f, pick] of Object.entries(GOOD.dangers)) { const go = n => { /* the newer dangers (moves.js), each once */ if (!g || g.forF !== f) { Uni.reset(); g = new Drift(V.W, V.H, { mode: 'medium', pool: KEYS }); g.forF = f; g.lvl = 5; g.wave.breath = false; g.wave.T = 99; g.kinds = []; const later = []; if (f === 'surge') { g.maw = { y: g.H, t: 0, T: 99, h: 'rise', arms: [], next: 99, hurt: 0, flood: 1, surge: null, gather: 0, rise: 0 }; } if (f === 'gun') { g.gunFirst = 0; g.lvl = 4; g.gunNow = () => true; g.now_ = { waves: ['king', 'king', 'king'], plan: [0, 0, 0] }; g.wave.i = 2; g.startWave(); } else { FORMS[f](g, 2, (t, q) => g.cues.push({ t, f: q, o: later.length })); g.plan = [f]; g.formT = 9; } } for (let q = 0; q < 48; q++) { g.grace = 9; g.step(0.0166); } }; let from = 0; for (const n of pick) { const a = from; from = n + 1; B.push(tag(f + n, () => { for (let m = a; m <= n; m++) { go(m); if (m < n) g.ev.length = 0; } field(g, 0.05); })); } } };
  /** Somebody new goes from the story right into the practice and his first run: so just that is made ready, the moments that bring something new. */
  const firstRun = (A, film) => { let g = null; const go = n => { for (let q = 0; q < n; q++) { g.grace = 9; g.step(0.0166); } field(g, 0.05); }, make = o => { Uni.reset(); g = new Drift(V.W, V.H, { mode: 'medium', pool: KEYS.slice(0, 3), pal: 'dot', ...o }); };
    for (let n = 0; n < 24; n++) A.push(() => { if (!g) make({ lesson: true, teach: true }); Uni.ahead(g, 14); }); /* the small pictures of a run first: they are cheap, and nothing is painted later under his finger */
    A.push(...film, being('dot', 0), () => { make({ lesson: true, teach: true }); go(20); }, () => { g.darts = []; g.duo(true); go(70); }, () => go(50), () => { g.pw = 1; g.close_(8); go(40); }, () => { g.les.n = 2; g.use(); go(6); }, () => go(20), () => { g.offer(); go(30); }, () => { g.take({ k: 'rush', x: g.p.x, y: g.p.y }); go(20); }, () => go(40), () => { make({ teach: true, novice: true, nth: 0 }); g.take({ k: 'big', x: g.p.x, y: g.p.y }); go(40); }, () => { g.on = {}; g.gateAt(V.W / 2, 180); g.graze(); go(30); }, () => { Uni.reset(); }, ...['cookie', 'wheel', 'crystal', 'gift'].map(k => () => { for (const r of k === 'gift' ? [22, 11] : [21, 40, 11]) Thing.warm(k, r); })); };
  const page = f => { f.page = 1; return f; }; /* it turns the real pages: only behind the first picture, never in LATER */
  function lists(tale) {
    const A = now_ = [], B = later_ = [], old_ = !!S.runs, me = old_ ? S.pal : 'dot', form = old_ ? formOf(S.up[S.pal]) : 0; const told = () => Tale.warm(me, form).map((f, j) => tag('t' + j, f)), film = tale ? told() : []; if (old_) A.push(...film);
    CAP = !old_ ? 2 : long ? CAP_ : 0.9; if (!old_) firstRun(A, film);
    else { const g = { pal: S.pal, up: S.up[S.pal], place: Game.placeOpen(S.place) ? S.place : 'field' }; let full = Paint.alive; for (let n = full ? 99 : 0; n < 26; n++) A.push(() => { if (!full) full = !Uni.ahead(g, 12); }); } /* the small pictures of the next run, behind the first picture at every start: then nothing is painted on the start screen or under his finger */
    if (long) {
      const N = old_ ? A : B; /* somebody new: first his own list, the rest while he looks at his first result */
      if (old_) { A.push(being(me, form), being(me, form, 1)); for (let n = 0; n < 2; n++) A.push(tag('home' + n, page(() => { if (!n) UI.go('home'); UI.draw(0.12); }))); lands(A, 'field', 0, me); for (const p of ['pals', 'pal', 'orbs', 'orb', 'finds', 'home']) for (let n = 0; n < 3; n++) A.push(tag('page-' + p + n, page(() => { if (!n) UI.go(p); UI.draw(0.16); }))); if (!tale) A.push(...told()); /* losing and coming back */ }
      for (const k in GOOD.beings) for (const f of GOOD.beings[k]) N.push(being(k, f), being(k, f, 1)); dangers(N); ['sea', 'frost', 'storm', 'lava', 'dune', 'wild', 'space'].forEach((p, j) => lands(N, p, j + 1));
      for (const [v, O] of [['orb', GOOD.orbs], ['pal', GOOD.pals]]) for (const k in O) for (let n = 0; n < O[k]; n++) B.push(tag(v + '-' + k + n, () => { for (let j = 0; j < 7; j++) UI.show(v, k, 0.05, j === 1 ? 1 : 0); }));
      let m = 0; for (const f of B) if (!f.tag) f.tag = 'x' + m++; const was_ = known_(), open_ = L => { const K = L.filter(f => !was_.has(f.tag)); L.length = 0; L.push(...K); }; if (was_.size) { open_(A); const K = A.filter(f => f.tag && !f.page); A.splice(0, A.length, ...A.filter(f => !f.tag)); CAP = 0.9; B.unshift(...K); open_(B); } B.push(() => { Demo.stop(); Uni.reset(); }); /* what was done the last time stays done, and only the very first start after an update has a longer first picture */
    }
    if (!Paint.alive) for (let n = 0; n < PKEYS.length * 5; n++) B.unshift(() => UI.warm(PKEYS.length * 5 - 1 - n)); /* the small figures of the pages: first of all */
  }
  /** One thing is shown. What is saved and where the time stands stays as it was. */
  const show = f => { if (f.tag && !f.page) { if (!one) { one = document.createElement('canvas'); one.width = one.height = 2; one.getContext('2d').fillRect(0, 0, 1, 1); } dry = one; } const v = V.t, met = JSON.stringify(S.met), pal = S.pal, was = api.on; api.on = true; X.save(); try { f(); } catch (e) { if (window.__ready) throw e; } finally { dry = null; X.restore(); api.on = was; V.t = v; S.met = JSON.parse(met); S.pal = pal; } };
  /* What the chip has learned, by name: the phone keeps its programs, also when the app is closed in between. */
  const DONE = new Set(), ID = id.replace(/ /g, ''), known_ = () => { try { const q = (localStorage['drift.later'] || '').split(' '); if (q[0] === ID) q.slice(1).forEach(t => DONE.add(t)); } catch (e) {} return DONE; }, did = f => { if (f.tag) DONE.add(f.tag); }, keepIt = () => { try { localStorage['drift.later'] = ID + ' ' + [...DONE].join(' '); } catch (e) {} };
  /** The same on a small hidden canvas: the programs are the same, and there is ten times less to fill. */
  const small = f => { if (!hid) { hid = document.createElement('canvas'); hid.width = Math.ceil(cv.width * SMALL); hid.height = Math.ceil(cv.height * SMALL); } const old = X; X = hid.getContext('2d', { alpha: false }); X.setTransform(V.D * SMALL, 0, 0, V.D * SMALL, 0, 0); X.lineJoin = X.lineCap = 'round'; try { show(f); } finally { X = old; }
    const g = X.globalAlpha; X.setTransform(V.D, 0, 0, V.D, 0, 0); X.globalAlpha = 0.004; X.drawImage(hid, 0, 0, 2, 2, 0, 0, 1, 1); X.globalAlpha = g; /* one point of it, or the phone would never really paint it */ };
  /** The first picture goes: the name flies to its place on the start screen, or the night of the story comes. */
  function open(home) {
    if (!ld) return; const q = ld, n = q.querySelector('.n'), b = q.querySelector('.b'); ld = null; q.querySelector('.w').style.transform = q.querySelector('.w div').style.transform = 'none';
    if (home) { const T = UI.titleAt(), r = n.getBoundingClientRect(), k = T.px / (r.width / 2.891); n.style.transform = `translate(${T.x - r.left}px,${T.y - 0.86 * T.px - r.top}px) scale(${k})`; b.style.transitionDelay = '.14s'; UI.noName = true; /* the start screen leaves its place free until it is there */ q.classList.add('z'); fly = q; setTimeout(() => { if (!fly) return; fly = null; UI.noName = false; requestAnimationFrame(() => requestAnimationFrame(() => q.remove())); }, 560); } else { n.style.transitionDuration = '.3s,.22s'; n.style.opacity = 0; setTimeout(() => q.remove(), 500); } b.style.opacity = 0;
  }
  const api = {
    on: false, marks: [], field, get left() { return later_.length; }, get all() { return [now_, later_, show]; }, /* only for tools/checks/learn.py */
    begin() {
      ld = document.getElementById('ld'); const tale = !(S.met.tale > 5); long = !!(window.Native || window.__ready) && !old(); lists(tale); this.size = [now_.length, later_.length]; i = 0; t0 = performance.now(); this.on = true; this.tale = tale; cv.style.pointerEvents = 'none';
      if (!now_.length) this.end();
    },
    /** One frame of NOW. */
    step() {
      /* two at a time: the chip works behind us, and a pile of work would stand in one long stop */ let k_ = 0; const a = performance.now(); while (k_ < 2 && i < now_.length && performance.now() - a < 12) { V.t += 0.02; small(now_[i]); did(now_[i++]); k_++; }
      this.marks.push([i, performance.now() - t0 | 0]); if (ld) { const q = Math.max(i / now_.length, Math.min(1, (performance.now() - t0) / (CAP * 1000 - 200))) * 100 - 100; ld.querySelector('.w').style.transform = `translateX(${q}%)`; ld.querySelector('.w div').style.transform = `translateX(${-q}%)`; }
      if (i >= now_.length || a - t0 > CAP * 1000) this.end();
    },
    end() { keepIt(); later_.unshift(...(S.runs ? now_.slice(i).filter(f => !f.page) : [])); now_ = []; UI.stage(null); Uni.reset(); Demo.stop(); this.on = false; this.took = performance.now() - t0; this.long = long; cv.style.pointerEvents = ''; UI.fresh(this.tale ? 'tale' : 'home'); Game.step(1 / 60); Game.draw(1 / 60); /* the real next picture lies there before the first one opens */ open(!this.tale); quiet = 0; if (!later_.length && S.runs) note(); },
    touch() { quiet = 0; wait = 1.1; },
    /** One small thing of LATER, after a picture of the quiet start screen. Returns true when it did something. */
    later(dt) {
      if (fly && UI.screen !== 'home') { fly.remove(); fly = null; UI.noName = false; } /* he already plays: the name is in the way */ if (!later_.length || this.on) return false; if (UI.screen !== 'home' || Game.running) { quiet = 0; return false; } quiet += dt; if (quiet < wait) return false; 
const f = later_.shift(); small(f); did(f); api.last = f.tag || 'page';
      quiet = 0; wait = f.tag ? 0.3 : 0.1; /* one small stop, then it rests: never a row of them */ if (f.tag && (later_.length % 4 === 0 || !later_.length)) keepIt();
      if (!later_.length) { hid = null; if (S.runs) note(); } return true;
    },
  };
  return api;
})();
