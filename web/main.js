"use strict";
{ // here, because the lists are not known yet in core.js. What older versions sold and is gone gives its coins back, once
  const back = [...new Set([...S.pals, ...(S.places || [])])].filter(k => Object.hasOwn(GONE, k)); for (const k of back) { S.coins += GONE[k]; for (const n of (S.up && Array.isArray(S.up[k]) ? S.up[k] : [])) for (let i = 0; i < Math.min(5, n); i++) S.coins += UPCOST[i]; } /* and the steps that were bought for them */ S.coins += MAGS[S.magnet || 0] || 0; const old = back.length || S.magnet; delete S.places; if (!PLKEYS.includes(S.place)) S.place = 'field'; delete S.magnet;
  for (const [was, k] of [['moons', 'swing'], ['tiny', 'beam']]) { if (S.use[was]) S.use[k] = (S.use[k] || 0) + S.use[was]; delete S.use[was]; if (S.fresh === was) S.fresh = k; } /* two boosts of 4.1 became better ones */
  delete S.use.freeze; if (!S.met.b57) { S.met.b57 = 1; for (const [was, now] of [['scare', 'fly'], ['jump', 'gun'], ['mirror', 'works']]) { if (S.lv && S.lv[was]) S.lv[now] = Math.max(S.lv[now] || 0, S.lv[was]); if (S.lv) delete S.lv[was]; delete S.use[was]; if (S.fresh === was) S.fresh = now; } } /* Scare, Ball and Loop became Fly, Shots and Fireworks (5.7): new to everybody, the steps you bought stay */ if (S.fresh === 'freeze') S.fresh = 'boomer'; /* Bubbles is gone (5.4), the Boomerang has its place. It counts as new, so its line is shown the first two times */
  { const l = S.lv && typeof S.lv === 'object' && !Array.isArray(S.lv) ? S.lv : {}, step = v => Number.isFinite(v) && v > 0 ? Math.min(5, Math.floor(v)) : 0; S.lv = {}; for (const k of KEYS) S.lv[k] = step(l[k]); if (l.freeze) { for (let i = 0; i < step(l.freeze); i++) S.coins += LVCOST[i]; keep(); } } /* the steps of the boosts. What was paid for Bubbles comes back */
  S.pals = [...new Set(['dot', ...S.pals])].filter(k => PKEYS.includes(k)); if (!S.pals.includes(S.pal)) S.pal = 'dot'; const up = {}; for (const k of PKEYS) { const u = S.up && S.up[k]; up[k] = [0, 1, 2].map(i => Array.isArray(u) && u[i] > 0 ? Math.min(5, Math.floor(u[i])) : 0); } S.up = up;
  if (S.fresh && !KEYS.includes(S.fresh)) S.fresh = null; if (S.use.shield) { S.use.blast = (S.use.blast || 0) + S.use.shield; delete S.use.shield; } if (old) keep();
  { const b = S.placeBest && typeof S.placeBest === 'object' ? S.placeBest : {}; S.placeBest = {}; for (const k of PLKEYS) S.placeBest[k] = Number.isFinite(b[k]) && b[k] > 0 ? Math.floor(b[k]) : k === 'field' ? Math.floor(Math.max(0, ...['easy', 'medium', 'hard'].map(bestOf))) : 0; } /* the best score in each place, in any mode */
  for (const k in S.finds) if (!FINDS.some(f => f.id === k)) delete S.finds[k];
  /* The test app has everything open, once, so that all of it can be tried. The save from before is kept under 'before'. */
  if (testApp) { S.pals = [...PKEYS]; for (const k of PLKEYS) S.open[k] = 1; } /* on his phone nobody and no place is ever locked */
  if (testApp && !S.allLv) { S.allLv = 1; for (const k of KEYS) S.lv[k] = 5; S.orbs = Math.max(S.orbs, ...KEYS.map(k => ORBS[k].need)); keep(); } /* and all steps of the boosts, once */
  if (testApp && !(S.all >= 4)) {
    if (!(S.all >= 3)) store.set('before', S); S.all = 4; S.pals = [...PKEYS]; for (const k of PKEYS) S.up[k] = [5, 5, 5]; S.orbs = Math.max(S.orbs, ...KEYS.map(k => ORBS[k].need)); S.fresh = null; for (const k of PLKEYS) S.open[k] = 1; for (const f of FINDS) { S.finds[f.id] = 1; S.sets[f.set] = 1; }
    S.coins = Math.max(S.coins, 99999); S.gems = Math.max(S.gems, 50); S.hearts = Math.max(S.hearts, 20); S.gifts = Math.max(S.gifts, 10); S.armour = Math.max(S.armour, 10); keep();
  }
}
/* The heart: joins rules (Drift), looks (Uni), sound (Snd) and screens (UI). */
/* The goals of the day, one after the other. of: what a run brings. */
const TODAY = [{ n: 15, unit: 'crashes', of: g => g.did.crash || 0 }, { n: 120, unit: 'coins', of: g => g.coins }, { n: 6, unit: 'powers', of: g => g.uses }, { n: 40000, unit: 'points', of: g => Math.floor(g.score) }, { n: 6, unit: 'boosts', of: g => g.taken }];
const Game = {
  g: null, base: 0, result: null, running: false, uni: null, wash: [], word: null, shake: 0, slow: 0, pop: 0, born: 1, punch: 0, endT: 0, ink: null, lit: 0, beat: false, chain: 0, justStarted: false,
  col() { return COLS[this.base]; }, canShare() { return !!(window.Native && Native.share); },
  pool() { return KEYS.filter(k => S.orbs >= ORBS[k].need); }, 
  /** uni: the boost that works now, or null. It never changes the ground. The colour of the road only changes with a chapter: flood() spreads the next one. */
  now() { return this.uni; },
  flood(x, y, d = 0.7) { this.wash.push({ x, y, t: 0, d, col: COLS[this.base] }); if (this.wash.length > 4) this.settle(this.wash.shift()); },
  settle(w) { this.shown = w.col; },

  /** What coins can buy, cheapest first: characters, and the next step of each bar of the one you play. */
  shop() { return [...PKEYS.filter(k => !S.pals.includes(k)).map(k => ({ t: 'pal', k, of: PALS[k].cost })), ...UPS.map((u, i) => ({ t: 'up', k: S.pal, i, of: UPCOST[S.up[S.pal][i]] })).filter(q => q.of)].sort((a, b) => a.of - b.of); },
  /** The next step of a boost, or null when it has all five. */
  stepFor(k) { const n = S.lv[k] || 0; return n < 5 && S.orbs >= ORBS[k].need ? { t: 'lv', k, i: n, of: LVCOST[n] } : null; },
  /** Buys one. Returns false if there are not enough coins. */
  buy(q) { if (S.coins < q.of) return false; S.coins -= q.of; if (q.t === 'lv') S.lv[q.k] = Math.min(5, (S.lv[q.k] || 0) + 1); else if (q.t === 'pal') { S.pals.push(q.k); S.pal = q.k; } else S.up[q.k][q.i]++; keep(); return true; },

  /** Today: one goal for the whole day, over all runs. Done: a gift. No streak, nothing is lost when you stay away. */
  today() { const D = new Date(), d = D.getFullYear() * 400 + D.getMonth() * 31 + D.getDate(), q = TODAY[d % TODAY.length]; if (!S.today || S.today.d !== d) S.today = { d, n: 0, told: 0, done: 0 }; return { ...q, got: Math.min(q.n, S.today.n), done: S.today.done }; },
  dayRun(g) { const q = this.today(), n = q.of(g); if (q.done || !(n > 0) || g.les) return null; S.today.n += n; const done = S.today.n >= q.n; if (done) S.today.done = 1; return { unit: q.unit, got: Math.min(q.n, S.today.n), n: q.n, done }; },

  /** o.lesson: the practice. o.at: go on from here, right after it. */
  start(x = V.W / 2, y = V.H * 0.6, o = {}) {
    const lesson = o.lesson || (!S.school && !o.at && !o.skip); if (o.lesson && testApp) this.asNew = 1; /* in the test app the practice is followed by the first run of a new player */ const fresh = o.at && this.asNew; if (!o.lesson) this.asNew = 0; this.had = { ...S.finds }; this.long0 = S.long || 0; this.undo = null; const first = S.fresh, from = UI.dot && (UI.screen === 'home' || UI.isFilm()) ? { ...UI.dot } : null; Uni.reset(); Pal.fx({ k: 'begin' });
    this.g = new Drift(V.W, V.H, { mode: S.mode, pool: this.pool(), first, teach: !S.taught || !!fresh, pal: fresh ? 'dot' : S.pal, up: fresh ? [0, 0, 0] : S.up[S.pal], lesson, steps: S.lv, knows: k => (S.use[k] || 0) > 0, has: S.finds, place: this.placeOpen(S.place) ? S.place : 'field', armour: !lesson && S.armour > 0 ? 1 : 0, novice: !!fresh || S.runs < 3 || S.runs < 15 && Math.max(0, ...Object.values(S.lvl)) < 2, /* the gentle start goes on until the first chapter is beaten */ best: bestOf(S.mode), skill: this.skill() }); if (!lesson && S.armour > 0) { S.armour--; keep(); } this.sets = []; if (o.at) { this.g.p = { ...o.at }; this.g.coins = o.coins || 0; } if (from) { this.g.p.x = clamp(from.x, 20, V.W - 20); this.g.p.y = clamp(from.y, 70, V.H - 40); }
    this.shown = this.ink ? UI.ground : COLS[this.base]; this.uni = null; this.wash = []; const lit = UI.backs && !lesson; /* the light jumps back into you: it brings the new colour (story.js) */ if (!from) { this.base = (this.base + 1) % COLS.length; if (lit) this.shown = COLS[this.base]; else this.flood(x, y, 0.55); }
    Object.assign(this, { running: true, word: null, shake: 0, slow: 0, pop: 0, born: from || o.at ? 1 : 0, punch: 0, ink: null, beat: false, best0: bestOf(S.mode), justStarted: true }); Snd.fx('start'); this.taleT = lesson || o.at || calm ? 9 : lit ? -Tale.BACK.end : 0; if (!(this.taleT > 0)) Snd.fx('wake', 1); this.daySay = !lesson && !fresh && S.runs > 2; UI.go('play');
  },
  /** The next step of the boost you took most often in this run, if you can pay it. */
  dearest(g) { const k = Object.keys(g.used).filter(k => ORBS[k]).sort((a, b) => g.used[b] - g.used[a])[0], q = k && this.stepFor(k); return q && q.of <= S.coins ? q : null; },
  /** 0..1: how far the last five runs of this mode went. A good player starts nearer to where it gets exciting. */
  skill() { const a = (S.last[S.mode] || []).slice().sort((x, y) => x - y); return a.length < 2 ? 0 : clamp((a[Math.floor(a.length / 2)] - 1.5) / 4, 0, 1); },
  skip() { S.school = true; keep(); this.start(this.g.p.x, this.g.p.y, { at: this.g.p }); },
  bank() { if (this.g && !this.g.over && !this.g.les && this.g.t > 1) this.finish(); }, // leaving a run early keeps its score and orbs
  restart() { const lesson = !!(this.g && this.g.les); this.bank(); this.ink = null; this.start(V.W / 2, V.H / 2, { lesson }); }, // from the pause screen
  pause() { if (UI.screen !== 'play' || !this.g || this.g.over) return; this.running = false; drag = null; UI.go('pause'); },
  resume() { this.running = true; UI.go('play'); },
  quit() { this.bank(); this.running = false; drag = null; this.g = null; this.ink = null; this.uni = null; this.wash = []; this.word = null; this.shown = COLS[this.base]; Uni.reset(); UI.go('home'); },

  finish() {
    const g = this.g, list = S.scores[S.mode], best = bestOf(S.mode), had = this.pool(), score = Math.floor(g.score), purse = S.coins; g.score = score; S.runs++; S.taught = true; S.coins += g.coins; S.gems += g.gems; S.orbs += g.taken; for (const k in g.used) S.use[k] = (S.use[k] || 0) + g.used[k];
    const e = { s: score, d: Date.now() }; if (g.again) e.again = 1; let rank = 0; if (score > 0) { list.push(e); list.sort((a, b) => b.s - a.s); rank = list.indexOf(e) + 1; list.length = Math.min(list.length, 10); if (rank > 10) rank = 0; }
    const pool = this.pool(), news = pool.length > had.length ? pool[pool.length - 1] : null; if (news) S.fresh = news; keep();
    // two near things: what your coins can buy next, and the next orb. ready: you can have it now
    const rows = [], nx = KEYS.find(k => ORBS[k].need > S.orbs), shop = this.shop(), b = shop.filter(q => q.of <= S.coins && q.t === 'pal').pop() || S.pals.length < 2 && shop.find(q => q.t === 'pal') || /* the first thing to look forward to is somebody new */ /* every second time a step of the boost you took most, then one of the character */ (S.runs % 2 ? null : this.dearest(g)) || shop.find(q => q.of <= S.coins) || shop[0]; if (b) rows.push({ ...b, v: Math.min(S.coins, b.of), from: Math.min(purse, b.of), ready: S.coins >= b.of }); if (nx) rows.push({ t: 'orb', k: nx, v: S.orbs, of: ORBS[nx].need, from: S.orbs - g.taken });
    { const a = S.last[S.mode] = S.last[S.mode] || []; a.push(g.lvl + g.prog); if (a.length > 5) a.shift(); } const top = S.lvl[S.mode] || 0; if (g.lvl > top) { S.lvl[S.mode] = g.lvl; keep(); }
    const wasHere = S.placeBest[g.place] || 0; S.placeBest[g.place] = Math.max(wasHere, score); const day0 = S.today && S.today.n, day = this.dayRun(g), won = g.gifts + (day && day.done ? 1 : 0); S.gifts += won; g.gifts = 0; keep();
    this.undo = () => { S.runs--; S.last[S.mode].pop(); S.coins -= g.coins; S.gems -= g.gems; S.orbs -= g.taken; for (const k in g.used) S.use[k] = Math.max(0, (S.use[k] || 0) - g.used[k]); const i = list.indexOf(e); if (i >= 0) list.splice(i, 1); if (news) S.fresh = null; S.placeBest[g.place] = wasHere; if (day && !day.done) S.today.n = day0; }; // for one more chance: the run is not over yet
    this.result = { score, gifts: won, day, finds: Object.keys(g.has).filter(k => !this.had[k]), sets: this.sets || [], lvl: g.lvl, name: g.name, dbls: g.dbls, newLvl: g.lvl > top && top > 0, place: g.place, placeBest: S.placeBest[g.place], time: g.t, mode: S.mode, best: Math.max(best, score), isBest: score > best && score > 0, rank, news, longest: g.longest, longBest: g.longest > (this.long0 || 0) && this.long0 > 0, streak: g.streak, orbs: g.taken, coins: g.coins, gems: g.gems, rows };
  },
  /* ---- gifts, treasures, one more chance ---- */
  /** Opens one gift. There is always something in it. Gifts are earned in runs and never sold. */
  openGift() {
    if (S.gifts < 1) return null; S.gifts--; const q = Math.random(), left = FINDS.filter(f => !S.finds[f.id]); let r;
    if (q > 0.92) { const n = q > 0.98 ? 3 : 1; S.gems += n; r = { k: 'gem', n }; } else if (q < 0.2 && left.length) { const f = left[Math.floor(Math.random() * left.length)]; r = { k: 'find', id: f.id, name: f.name }; this.found(f.id); } else if (q < 0.32) { S.hearts++; r = { k: 'heart' }; } else if (q < 0.42) { S.armour++; r = { k: 'shield' }; } else { const n = q < 0.54 ? 300 : 50 + 10 * Math.floor(Math.random() * 12); S.coins += n; r = { k: 'coins', n }; } keep(); return r;
  },
  /** A place without a price is always open. The others open with gems, or when their six treasures are found, if they have a set (the test app has all of them open). */
  placeOpen(k) { const q = PLACES[k]; return !!q && (!q.gems || !!q.set && !!S.sets[q.set] || !!S.open[k]); },
  /** Opens a place with gems. */
  openPlace(k) { const q = PLACES[k]; if (!q || this.placeOpen(k) || S.gems < q.gems) return false; S.gems -= q.gems; S.open[k] = 1; keep(); return true; },
  /** A treasure is yours: 100 coins. A full set opens its place, and gives 500 coins and a heart, once. */
  found(id) { if (S.finds[id]) return; S.finds[id] = 1; S.coins += 100; const set = FINDS.find(f => f.id === id).set; if (!S.sets[set] && FINDS.every(f => f.set !== set || S.finds[f.id])) { S.sets[set] = 1; S.coins += 500; if (this.g && this.running) this.g.ev.push({ k: 'placeOpen', place: PLKEYS.find(k => PLACES[k].set === set) }); S.hearts++; (this.sets = this.sets || []).push(set); if (this.result && this.result.sets !== this.sets) this.result.sets = this.sets; Snd.fx('set'); buzz('set'); } keep(); },
  canGoOn() { return !!(this.g && this.g.over && !this.g.again && !this.g.les && (S.hearts > 0 || S.gems >= 2) && this.undo && this.g.t > 8); },
  /** One more chance. First the blow runs backwards (BACK seconds: what broke off flies home, the camera goes back to the field), then you are there again. */
  goOn() { if (!this.canGoOn() || this.rew) return false; Snd.fx('goOn'); buzz('goOn'); if (calm) return this.again(); this.rew = 0.0001; this.rew0 = Math.min(this.endT, 1.25); return true; },
  again() {
    this.rew = 0; if (!this.canGoOn()) return false; const g = this.g; this.undo(); this.undo = null; if (S.hearts > 0) S.hearts--; else S.gems = Math.max(0, S.gems - 2); keep(); g.revive(); g.ev = []; this.result = null; this.shown = COLS[this.base]; this.uni = Object.keys(g.on).filter(k => g.on[k] > 0).pop() || null; this.wash = [];
    Object.assign(this, { running: true, word: null, shake: 0.3, slow: 0.6, pop: 1, born: 1, punch: 1, ink: null, hold: 0, endT: 0 }); drag = null; if (uiTouch !== null) { drag = { id: uiTouch, x: finger.x, y: finger.y }; uiTouch = null; } /* a finger that already lies there steers at once */ Uni.fx({ k: 'revive', x: g.p.x, y: g.p.y }, g, this.uni); UI.go('play'); return true;
  },
  say(s, sub) { this.word = { s, sub, t: 0 }; this.next = null; }, then(s, sub) { this.next = { s, sub, t: 0 }; }, // then: after the words that stand there now

  events() {
    const g = this.g, list = g.ev.splice(0); for (const e of list) { const key = this.now(); Uni.fx(e, g, key); switch (e.k) {
      case 'near': this.pop = Math.min(1, this.pop + 0.25 + 0.3 * e.d); if (e.d > 0.72 && !(this.slow > 0) && V.t - (this.nearT || -9) > 2.5) { this.slow = 0.1; this.nearT = V.t; } Snd.fx('near', { n: g.near, d: e.d }); buzz(e.d > 0.75 ? 'nearer' : 'near'); break; /* the closest calls stretch time for a blink */
      case 'lock': Snd.fx('lock', side(e)); buzz('lock'); break;
      case 'aim': Snd.fx('aim', side(e)); break; case 'leap': Snd.fx('leap', side(e)); buzz('leap'); break; case 'tired': Snd.fx('tired', side(e)); break;
      case 'crash': this.pop = Math.min(1, this.pop + 0.5); this.shake = Math.max(this.shake, 0.4 + 0.05 * Math.min(6, e.n)); this.slow = Math.max(this.slow, e.n > 2 ? 0.12 : 0.045); if (e.n > 2) { this.punch = 1; this.say(e.n + ' in a row', ''); } else if (g.duos && (S.met.crash || 0) < 2) { S.met.crash = (S.met.crash || 0) + 1; this.say('Crash!', 'You tricked them'); } Snd.fx('crash', e.n); buzz('crash'); break;
      case 'long': this.shake = Math.max(this.shake, 0.6); Snd.fx('long', 0); buzz('king'); this.say('The long one', (S.met.long || 0) < 4 ? 'Lead it round: it bites itself' : ''); S.met.long = (S.met.long || 0) + 1; break; case 'join': Snd.fx('kingSpit', side(e)); break;
      case 'loop': this.shake = 0.8; this.slow = 0.3; this.punch = 1; Snd.fx('longLoop', 0); buzz('kingHit'); break; case 'bite': this.shake = Math.max(this.shake, 0.28); this.pop = 1; Snd.fx('pop', { how: 'gold', n: Math.min(14, 1 + e.i / 2 | 0) }); buzz('tick'); break;
      case 'longDown': this.shake = 1; this.slow = 0.25; this.pop = 1; this.punch = 1; Snd.fx('kingDown'); buzz('kingDown'); this.say(e.n + '!', e.n > (S.long || 0) ? 'Your longest one' : 'Popped'); this.word.big = 1; S.long = Math.max(S.long || 0, e.n); keep(); break; case 'longGone': this.say('It got away', 'Next time, draw a loop'); Snd.fx('tired', 0); break;
      case 'maw': Snd.fx('maw', e.on); if (e.on) { this.shake = Math.max(this.shake, 0.5); buzz('maw'); } break; case 'arm': Snd.fx('arm', side(e)); break; case 'armUp': this.shake = Math.max(this.shake, 0.3); Snd.fx('armUp', side(e)); buzz('arm'); break;
      case 'breathe': Snd.fx('breathe', side(e)); buzz('lock'); break; case 'seed': Snd.fx(e.big ? 'ball' : 'spit', side(e)); if (!e.coin) buzz(e.big ? 'arm' : 'tick'); break;
      case 'shut': Snd.fx('shut', side(e)); buzz('tick'); break; case 'river': Snd.fx('river'); buzz('arm'); { const w = WAYS[e.name]; if (w) { const k = 'way_' + e.name; this.say(w[0], (S.met[k] || 0) < 3 ? w[1] : ''); S.met[k] = (S.met[k] || 0) + 1; } } break;
      case 'handUp': this.shake = Math.max(this.shake, 0.35); Snd.fx('armUp', side(e)); buzz('maw'); break; case 'handShut': this.shake = Math.max(this.shake, 0.6); Snd.fx('handShut', side(e)); buzz('mine'); break;
      case 'giant': this.shake = Math.max(this.shake, 0.6); Snd.fx('giant'); buzz('king'); this.say(GIANTS[g.place] || 'The giant', 'Into its mouth'); break; case 'gulped': this.pop = 1; Snd.fx('gulped'); buzz('gulp'); break; case 'burp': this.shake = 0.8; this.pop = 1; this.punch = 1; Snd.fx('burp'); buzz('stomp'); this.say('Burp!', ''); break;
      case 'zap': Snd.fx('zap', side(e)); buzz('tick'); break;
      case 'cast': Snd.fx('cast', { x: side(e), n: e.n }); buzz('tick'); break; case 'catch': this.pop = Math.min(1, this.pop + 0.35); Snd.fx('grab', { n: e.n }); buzz('soft'); break;
      case 'gun': Snd.fx('gun', { n: e.n }); if (e.n % 3 === 0) buzz('tick'); break; case 'ping': Snd.fx('ping', side(e)); break;
      case 'fw': this.fwN = V.t - (this.fwT || -9) < 1.2 ? (this.fwN || 0) + 1 : 1; this.fwT = V.t; this.pop = 1; this.shake = Math.max(this.shake, 0.12 + 0.015 * Math.min(8, this.fwN)); Snd.fx('fw', { x: side(e), n: this.fwN }); buzz(this.fwN > 2 ? 'chain' : 'tick'); break; case 'land': this.shake = Math.max(this.shake, 0.55); this.pop = 1; Snd.fx('mine', side(e)); buzz('stomp'); break;
      case 'coin': this.pop = Math.min(1, this.pop + 0.2); Snd.fx('coin', e.n); if (e.n === 1) buzz('coin'); break;
      case 'levelUp': this.pop = 1; this.punch = 1; Snd.fx('levelUp', e.n); buzz('levelUp'); { const boss = e.name === 'The king' || e.name === 'The gunner'; this.say(e.fled ? 'You made it' : boss ? 'You rule' : e.name, e.fled ? e.name + ' is gone' : boss ? '' : 'Beaten'); } this.base = (this.base + 1) % COLS.length; this.flood(e.x, e.y, 1); break; // every level has its own colour
      case 'level': Snd.fx('level', e.n); buzz('level'); this.say(e.name, e.say); if (this.daySay) { this.daySay = false; const q = this.today(); if (!S.today.told) { S.today.told = 1; keep(); this.then('Today', points(q.n) + ' ' + q.unit + ': a gift'); } } break;
      case 'dbl': this.pop = 1; this.punch = 1; this.shake = Math.max(this.shake, 0.35); this.slow = Math.max(this.slow, 0.14); Snd.fx('dbl'); buzz('dbl'); this.say('Double!', (S.met.dbl || 0) < 3 ? 'All points twice' : ''); S.met.dbl = (S.met.dbl || 0) + 1; break; case 'dblEnd': Snd.fx('dblEnd'); break;
      case 'gulp': this.shake = Math.max(this.shake, 0.14); Snd.fx('gulp', e.n); buzz('gulp'); break; case 'holeOut': if (e.n) { this.pop = 1; Snd.fx('holeOut', e.n); buzz('holeOut'); } break;
      case 'go': this.shake = Math.max(this.shake, e.orb === 'beam' ? 0.45 : 0.36); Snd.fx(e.orb === 'beam' ? 'boom' : 'gust', side(e)); buzz(e.orb === 'beam' ? 'mine' : 'gust'); break; /* Beam lets go, Rush throws you forward */
      case 'closing': Snd.fx('closing'); this.say('Almost your best', points(e.left) + ' to go'); break;
      case 'bounce': Snd.fx('bounce', side(e)); buzz('bounce'); break; case 'shot': Snd.fx('shot', side(e)); buzz('shot'); break; case 'lava': this.shake = Math.max(this.shake, 0.3); Snd.fx('boom', side(e)); buzz('soft'); break;
      case 'tool': Snd.fx('offer'); break;
      case 'goal': this.goalSay = e.say; Snd.fx('goal'); break; case 'goalStep': Snd.fx('goalStep', e.got); break; case 'goalDone': this.pop = 1; Snd.fx('goalDone'); buzz('goalDone'); break;
      case 'gift': this.pop = 1; this.punch = 0.6; Snd.fx('gift'); buzz('gift'); if ((S.met.gift || 0) < 3) { S.met.gift = (S.met.gift || 0) + 1; this.say('A gift', 'Open it after the run'); } break;
      case 'find': this.pop = 1; this.punch = 1; this.slow = 0.12; this.found(e.id); Snd.fx('treasure'); buzz('treasure'); this.say(FINDS.find(f => f.id === e.id).name, 'A treasure. 100 coins'); break;
      case 'gem': this.pop = 1; this.punch = 0.8; this.slow = Math.max(this.slow, 0.08); Snd.fx('gem'); buzz('gem'); if ((S.met.gem || 0) < 3) { S.met.gem = (S.met.gem || 0) + 1; this.say('A gem', 'Gems open places'); } break;
      case 'bump': this.shake = Math.max(this.shake, 0.3); Snd.fx('bonk', { how: 'big', n: e.n }); buzz('bump'); break;
      case 'placeOpen': this.pop = 1; Snd.fx('set'); buzz('set'); this.then(PLACES[e.place].name + ' is open', 'A new place to race'); break;
      case 'peril': { Snd.fx('peril', side(e)); const n = S.met[e.kind] = (S.met[e.kind] || 0) + 1; if (n < 3 && !this.word) this.say({ whirl: 'Whirlpool', bolt: 'Lightning', crack: 'The ground opens', planet: 'A planet' }[e.kind] || LANDS[e.kind].name, { whirl: 'Lead shadows into it', bolt: 'It jumps from shadow to shadow', crack: 'Step over, and it opens', planet: 'It throws shadows round' }[e.kind] || LANDS[e.kind].say); break; }
      /* Ice, Jungle, Desert */
      case 'roll': Snd.fx('roll', side(e)); if (e.r > 16) buzz('soft'); break; case 'shed': this.shake = Math.max(this.shake, 0.4); Snd.fx('shed', side(e)); buzz('mine'); break; case 'bonk_': Snd.fx('bonk', { how: 'big', n: 1 }); break; case 'rise': this.shake = Math.max(this.shake, 0.6); Snd.fx('rise', 0); buzz('stomp'); break;
      case 'stir': Snd.fx('stir', side(e)); buzz('tick'); break; case 'snap': this.shake = Math.max(this.shake, 0.3); Snd.fx('snap', side(e)); buzz('mine'); break; case 'bloom': Snd.fx('bloom', side(e)); buzz('gift'); break;
      case 'fling': Snd.fx('fling', side(e)); buzz('tick'); break; case 'wormUp': case 'wormIn': if (e.r > 18) this.shake = Math.max(this.shake, 0.55); Snd.fx(e.k, { at: side(e), big: e.r > 18 }); buzz(e.r > 18 ? 'stomp' : 'soft'); break;
      case 'event': this.pop = 1; this.shake = Math.max(this.shake, 0.4); Snd.fx('event', e.event); buzz('maw'); this.say({ tide: 'Great wave', dark: 'Lights out', split: 'Choose a side', comet: 'A comet', slide: 'Avalanche', python: 'Great snake', worm: 'The great worm' }[e.event], (S.met[e.event] || 0) < 3 ? { tide: 'Through the light', dark: 'Watch their eyes', split: 'Coins, or calm', comet: 'Follow the coins', slide: 'Through the light', python: 'Stay beside it', worm: 'Safe under its bow' }[e.event] : ''); S.met[e.event] = (S.met[e.event] || 0) + 1; break;
      case 'spout': Snd.fx('spout', e.n); break; case 'burst': this.shake = Math.max(this.shake, 0.3); Snd.fx('burst', side(e)); buzz('mine'); break; case 'kingTrick': Snd.fx('peril', side(e)); break;
      case 'strike': this.shake = Math.max(this.shake, 0.4); Snd.fx('strike', side(e)); buzz('mine'); break; case 'rift': this.shake = Math.max(this.shake, 0.25); Snd.fx('rift', side(e)); buzz('soft'); break; case 'drown': this.pop = Math.min(1, this.pop + 0.3); if (!e.mine) { Snd.fx('drown', side(e)); buzz('tick'); } break;
      case 'king': this.shake = Math.max(this.shake, 0.6); Snd.fx('king'); buzz('king'); { const q = e.boss || 'king', n = S.met[q] || 0; this.say(e.boss ? 'The gunner' : 'The king', n < 3 ? e.boss ? 'Lead his big ball back' : 'Make shadows crash into him' : ''); S.met[q] = n + 1; } break;
      case 'kingSpit': Snd.fx('kingSpit', side(e)); break; case 'kingHit': this.shake = Math.max(this.shake, 0.6); this.slow = Math.max(this.slow, 0.07); this.pop = 1; Snd.fx('kingHit', e.hp); buzz('kingHit'); break;
      case 'kingDown': this.shake = 1; this.slow = 0.22; this.pop = 1; this.punch = 1; Snd.fx('kingDown'); buzz('kingDown'); this.say(e.boss ? 'The gunner is down' : 'The king is down', ''); break;
      case 'mine': this.shake = Math.max(this.shake, 0.35); Snd.fx('mine', side(e)); buzz('mine'); break; case 'gust': Snd.fx('gust', side(e)); buzz('gust'); break; case 'full_belly': this.shake = Math.max(this.shake, 0.6); Snd.fx('mine', 0); buzz('stomp'); break;
      case 'full': this.pop = 1; Snd.fx('ready', e.pal); buzz('ready'); break;
      case 'power': this.pop = 1; this.punch = 1; this.shake = Math.max(this.shake, { stone: 0.7, water: 0.5 }[e.pal] || 0.3); this.slow = 0.05; Snd.fx('power', e.pal); buzz(e.pal); break;
      case 'powerEnd': Snd.fx('powerEnd', e.pal); break;
      case 'got': this.pop = 1; this.punch = 0.6; Snd.fx(e.tool === 'shield' ? 'guard' : 'magnet'); buzz(e.tool === 'shield' ? 'shield' : 'boost'); if ((S.met[e.tool] || 0) < 3) { S.met[e.tool] = (S.met[e.tool] || 0) + 1; this.say(TOOLS[e.tool].name, ''); } break;
      case 'good': this.pop = 1; if (g.les.n !== 3) Snd.fx('pop', { how: 'gold', n: e.n }); buzz('chain'); break;
      case 'learned': Snd.fx('star', 5); buzz('big'); if (g.les.n !== 3) { this.base = (this.base + 1) % COLS.length; this.flood(e.x, e.y); } break;
      case 'oops': this.shake = 0.8; Snd.fx('saved'); buzz('hit'); break;
      case 'ready': { const n = S.taught ? 0 : 9; S.school = true; keep(); this.start(g.p.x, g.p.y, { at: g.p, coins: n }); this.justStarted = false; this.say('Go!', 'Now it is real'); return; }
      case 'through': this.pop = Math.min(1, this.pop + 0.4); Snd.fx('through'); buzz('tick'); break;
      case 'warn': Snd.fx('warn'); break;
      case 'boom': this.shake = Math.max(this.shake, 0.45); Snd.fx('boom', side(e)); buzz('soft'); break;
      case 'fan': Snd.fx('fan'); break; case 'wave': Snd.fx('wave', e.n); break; case 'offer': if (S.fresh && S.fresh !== g.first) { S.fresh = null; keep(); } Snd.fx('offer'); break;
      case 'orb': { const k = e.orb, n = (S.use[k] || 0) + (g.used[k] || 0); this.pop = 1; this.punch = 1; this.slow = 0.1; this.say(ORBS[k].name, n <= 2 ? ORBS[k].say : ''); Snd.fx('orb', k); if (e.both) Snd.fx('both'); buzz('boost'); this.uni = k; break; }
      case 'orbEnd': { const left = Object.keys(g.on).filter(k => g.on[k] > 0); Snd.fx('orbEnd', e.orb); buzz('soft'); if (key === e.orb || !left.length) this.uni = left.length ? left[left.length - 1] : null; break; }
      case 'pop': this.pop = Math.min(1, this.pop + 0.3); this.chain = e.n; if (e.how === 'big' || e.how === 'rush') this.shake = Math.max(this.shake, 0.22); if (e.how === 'big' || e.how === 'works') { /* the bump and the bursts say it all */ } else if (e.how === 'bowl') { this.shake = Math.max(this.shake, 0.25); this.slow = Math.max(this.slow, e.n > 4 ? 0.05 : 0); Snd.fx('bonk', { how: 'crowd', n: e.n }); buzz('chain'); } else if (e.how === 'swing' || e.how === 'crowd') { Snd.fx('bonk', { how: e.how, n: e.n }); buzz(e.how === 'swing' ? 'soft' : 'tick'); if (e.how === 'swing') this.shake = Math.max(this.shake, 0.16); } else if (e.how !== 'hole') { Snd.fx('pop', { how: e.how, n: e.n }); buzz(e.how === 'rush' ? 'soft' : 'tick'); } break;
      case 'saved': this.shake = 1; this.say('Saved', ''); Snd.fx('saved'); buzz('saved'); break;
      case 'over': this.finish(); { let b = g.by || {}, who = 0; const by_ = b; { const q = { seed: ['dart', 'A shot'], spit: ['chase', 'A shooter'], sow: ['chase', 'A sower'], heavy: ['chase', 'The big ball'], bar: ['chase', 'The dancers'], hand: ['chase', 'The snapper'], bank: [0, 'The bank'], giant: [0, 'The giant'] }[b.kind] || (b.boss ? ['chase', 'The gunner'] : 0); /* the end picture knows the old shapes, and the right name */ if (q) { who = q[1]; const B = b.kind === 'bank' || b.kind === 'giant' ? g.lane(e.y, e.x) || [e.x - 60, e.x + 60] : 0; b = B ? { x: b.x, y: e.y, r: 11, gap: (B[0] + B[1]) / 2, gw: Math.max(30, B[1] - B[0]) } : { ...b, kind: q[0] || undefined, maw: 0, snap: b.kind === 'hand' ? 1 : 0, r: Math.min(b.r, 14) }; } } const it = ['whirl', 'bolt', 'crack', 'planet', 'tide', 'comet', ...Object.keys(LANDS)].includes(b.kind); this.hit = { k: b.gw ? 'wall' : b.R && !it ? 'blast' : 'dart', place: g.place, hue: b.hue, L: b.L, w: b.w, kind: b.kind, maw: b.maw, snap: b.snap, who, a: it ? Math.atan2(e.y - b.y, e.x - b.x) : Number.isFinite(b.a) ? b.a : Math.PI / 2, r: b.h === 'snap' ? b.R : b.r || 9, x: Number.isFinite(b.x) ? b.x : e.x, y: Number.isFinite(b.y) ? b.y : e.y, gap: b.gap, gw: b.gw, R: b.R, px: e.x, py: e.y, uni: key, pal: g.pal, form: g.grown, col: Uni.ground(), was: this.best0 }; for (const k of ['darts', 'walls', 'booms', 'perils']) g[k] = g[k].filter(o => o !== by_); }
        this.running = false; this.endT = 0; this.rew = 0; this.hold = calm ? 0 : 0.24; this.shake = 1.5; this.ink = { x: e.x, y: e.y }; this.word = null; drag = null; Snd.fx('hit'); buzz('hit'); UI.go('over'); break;
    } }
    if (!g.over && !this.beat && this.best0 > 60 && g.score > this.best0) { this.beat = true; this.say('New best', ''); Uni.fx({ k: 'best', x: g.p.x, y: g.p.y }, g, this.now()); this.punch = 1; Snd.fx('best'); buzz('best'); }
  },

  step(dt) {
    V.t += dt; this.no = Math.max(0, (this.no || 0) - dt); if (UI.screen === 'over') { if (this.rew) { this.rew += dt; const k = clamp(this.rew / BACK, 0, 1); this.endT = this.rew0 * (1 - k * k * (3 - 2 * k)); if (k >= 1) this.again(); } else if (this.hold > 0) this.hold -= dt; else if (!UI.asking) this.endT += dt; /* it waits while you are asked whether you go on */ } else this.rew = 0; this.shake = Math.max(0, this.shake - dt * 2.6); this.pop = Math.max(0, this.pop - dt * 3.2); this.punch = Math.max(0, this.punch - dt * 3.5); this.born = Math.min(1, this.born + dt * 3.5); if (this.word && this.running) this.word.t += dt;
    if (this.running && this.g) { let d = dt; if (this.slow > 0) { this.slow -= dt; d *= 0.3; } const n = Math.ceil(d / 0.009); const left = Math.max(0, ...Object.values(this.g.on)); for (let i = 0; i < n && !this.g.over; i++) this.g.step(d / n); this.events(); const now = Math.max(0, ...Object.values(this.g.on)); { /* they are close behind you: you feel your heart */ const g = this.g; if (!g.over && !g.safe && !(g.act > 0) && g.fear > 0.7) { this.beatT = (this.beatT || 0) - dt; if (this.beatT <= 0) { this.beatT = 0.72 - 0.3 * g.fear; buzz('pulse'); } } else this.beatT = 0; } if (now > 0 && now < 1.2 && Math.floor(left / 0.4) !== Math.floor(now / 0.4)) { Snd.fx('count', 1); buzz('tick'); } }
    const g = this.g, scene = UI.screen === 'play' && g ? 'play' : UI.screen === 'pause' ? 'pause' : UI.screen === 'over' ? 'over' : 'menu';
    Snd.tick({ scene, heat: g ? clamp((g.lvl - 1 + g.prog) / 7, 0, 1) : 0, mult: g && g.wave ? clamp(1 + g.lvl, 1, 9) : 1, uni: scene === 'play' || scene === 'pause' ? this.now() : null, breath: !!(g && g.wave && g.wave.breath), rest: !!(g && g.wave && g.wave.rest), level: g && scene !== 'menu' ? g.lvl : undefined, place: g && scene !== 'menu' ? g.place : 'field', prog: g ? g.prog : 0, boss: g && scene === 'play' ? (q => q ? 1 - q.hp / q.hpMax : undefined)(g.darts.find(d => d.kind === 'king' && !d.gone)) : undefined, danger: g && scene === 'play' ? g.fear : 0, hot: g && scene === 'play' ? g.hot : 0, dbl: g && scene === 'play' ? clamp(g.dbl / g.dblT, 0, 1) : 0 });
  },

  draw(dt) {
    X.setTransform(V.D, 0, 0, V.D, 0, 0); X.globalAlpha = 1; const g = this.g, far = (x, y) => Math.hypot(Math.max(x, V.W - x), Math.max(y, V.H - y)) + 10, over = UI.screen === 'over', live = this.running && !g.over ? dt : 0;
    const cam = over ? UI.cam(this.endT) : null; if (cam && (this.endT > 0.4 || calm)) { X.fillStyle = cam.bg; X.fillRect(0, 0, V.W, V.H); UI.draw(dt); return; }
    X.save(); if (cam) { X.translate(cam.x, cam.y); X.scale(cam.s, cam.s); X.translate(-cam.px, -cam.py); } // the camera jumps close to what hit you
    const blow = over && this.hold > 0; if (g && (!over || blow)) { const q = calm ? 0 : this.shake * this.shake * 12, z = calm ? 1 : 1 + 0.035 * this.punch * this.punch; X.translate(Math.sin(V.t * 97) * q, Math.cos(V.t * 83) * q); X.translate(V.W / 2, V.H / 2); X.scale(z, z); X.translate(-V.W / 2, -V.H / 2); if (blow) { const k = 1.12 - 0.12 * this.hold / 0.24; X.translate(this.hit.px, this.hit.py); X.scale(k, k); X.translate(-this.hit.px, -this.hit.py); } }
    // the universe you are in, and the ones that are spreading over it
    /* A page paints its own ground over everything, so nothing is painted under it, apart from the moment in which it opens. */ const page = PAGES.has(UI.screen); this.pageT = page ? (this.pageT || 0) + dt : 0; if (page && this.pageT > 0.45) { X.restore(); Uni.idle(V.t, S.pal, this.placeOpen(S.place) ? S.place : 'field', COLS[(this.base + (UI.dot && UI.screen === 'home' ? 0 : 1)) % COLS.length] /* the colour the next run begins with, see start() */, formOf(S.up[S.pal]), UI.screen === 'home' && UI.warm, UI.screen !== 'home'); UI.draw(dt); return; }
    if (g && !over) Feel.cam(g); if (q0(this)) { X.fillStyle = this.shown || this.col(); X.fillRect(-20, -20, V.W + 40, V.H + 40); } Uni.back(this.uni, this.shown || this.col(), V.t, g);
    if (blow && this.hold > 0.17) { X.fillStyle = WHITE; X.fillRect(-40, -40, V.W + 80, V.H + 80); X.fillStyle = this.uni && Uni.look(this.uni).bg || this.col(); disc(this.hit.px, this.hit.py, 74); } // one white frame, black danger on it
    for (const w of this.wash) { if (this.running || !g || over) w.t += dt; const r = far(w.x, w.y) * ease(w.t / w.d); if (r <= 0) continue; X.save(); X.beginPath(); X.arc(w.x, w.y, r, 0, TAU); X.clip(); Uni.back(this.uni, w.col, V.t, g); X.restore(); } while (this.wash.length && this.wash[0].t >= this.wash[0].d) this.settle(this.wash.shift());
    if (g && UI.screen !== 'home') {
      const key = this.now(), L = Uni.look(key), st = { pop: this.pop, born: this.born, dt: live, beat: this.beat };
      if (g.les) UI.lesson(g, dt, L);
      Uni.under(g, key, V.t, live); if (!over) { if (UI.screen !== 'pause') this.caption(L); for (const o of g.tools) Uni.tool(o, V.t); for (const o of g.orbs) Uni.orb(o, V.t); Uni.mate(g, V.t, live); } Uni.danger(g, key, V.t, L, null); if (!over && !(this.taleT > 1.4)) { this.taleT = (this.taleT || 0) + live; Tale.begin(this.taleT, g); } if (!over || blow) { if (!UI.reviving && !blow) /* then screens.js draws you */ Uni.you(g, key, V.t, L, st); Uni.over(g, key, V.t, live); }
    }
    X.restore(); if (g && !g.les && !over && UI.screen === 'play') { const key = this.now(); Uni.hud(g, Uni.look(key), { pop: this.pop, dt: live, beat: this.beat }); } // the score, above everything, and it does not shake
    if (cam) { const k = clamp((this.endT - 0.1) / 0.26, 0, 1); if (k > 0) { X.fillStyle = cam.bg; disc(cam.x, cam.y, far(cam.x, cam.y) * k * k); } } // the field goes, its colour stays
    UI.draw(dt);
  },

  /** The name of a new universe, painted under all danger. */
  caption(L) { if (this.word && Uni.words(this.word, L)) { this.word = this.next || null; this.next = null; } },

  /** A poster of the run for the share sheet. */
  share() {
    if (!this.canShare() || !this.result) return; const W = 1080, H = 1350, k = 412 / W; let png = ''; // the big canvas is borrowed for a moment, then everything is put back before it is shown
    try { cv.width = W; cv.height = H; Object.assign(V, { W: W * k, H: H * k, D: 1 / k, P: Math.max(V.P, 2), top: 0, bottom: 0 }); UI.poster(V.W, V.H, V.D); png = cv.toDataURL('image/png').split(',')[1]; } finally { resize(); this.draw(0); }
    try { const R = this.result, extra = R.longest ? ` and popped a ${R.longest}` : ''; Native.share(png, `I got ${points(R.score)} in Drift${extra}. Beat me!`); } catch (e) {}
  },
};
const PAGES = new Set(['tale', 'home', 'pals', 'pal', 'orbs', 'orb', 'finds', 'scores', 'settings']), BACK = 0.55, finger = { x: 0, y: 0 }; for (const n of ['pointerdown', 'pointermove']) cv.addEventListener(n, e => { finger.x = e.clientX; finger.y = e.clientY; }); // where a finger is, for the moment after one more chance
const side = e => e.x / V.W * 2 - 1; // where it is heard, -1 left to 1 right
const q0 = g => g.shake > 0 || g.punch > 0;

// ---------- the finger: one to one, from anywhere on the screen ----------
let drag = null, uiTouch = null;
/* A double tap (two short touches) sets off your power. While one finger drags, a tap of a second finger does it too. A finger that only takes a new grip never does. */
let second = null; // a short, still touch of another finger
const tap = { t: -9, x: 0, y: 0, at: 0, far: 0, x0: 0, y0: 0 }, playing = () => UI.screen === 'play' && Game.running && Game.g;
const power = () => { if (playing()) { if (!Game.g.use()) { if (Game.g.act <= 0) Game.no = 0.3; } } };
/* A browser keeps back the first 15 points of a movement, in case it is only a tap. Saying no to its own plans for a touch gives us the finger from the first point on. */
cv.addEventListener('touchstart', e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
cv.addEventListener('pointerdown', e => { Snd.start(); const x = e.clientX, y = e.clientY, now = performance.now() / 1000; if (drag && drag.id !== e.pointerId) { second = { id: e.pointerId, x, y, at: now }; return; } if (drag || uiTouch !== null) return; try { cv.setPointerCapture(e.pointerId); } catch (_) {} Game.justStarted = false; const used = UI.down(x, y); if (Game.justStarted) { drag = { id: e.pointerId, x, y }; Game.justStarted = false; tap.t = -9; } else if (used) uiTouch = e.pointerId; else if (UI.counting || (UI.screen === 'play' && Game.running)) { drag = { id: e.pointerId, x, y }; if (now - tap.t < 0.3 && Math.hypot(x - tap.x, y - tap.y) < 90) { tap.t = -9; power(); } tap.at = now; tap.far = 0; tap.x0 = x; tap.y0 = y; } });
cv.addEventListener('pointermove', e => { const x = e.clientX, y = e.clientY; if (drag && drag.id === e.pointerId) { if (Game.running && Game.g) Game.g.move(x - drag.x, y - drag.y); tap.far = Math.max(tap.far, Math.hypot(x - tap.x0, y - tap.y0)); drag.x = x; drag.y = y; } else if (uiTouch === e.pointerId) UI.move(x, y); });
const lift = e => { if (second && second.id === e.pointerId) { const q = second; second = null; if (e.type === 'pointerup' && performance.now() / 1000 - q.at < 0.24 && Math.hypot(e.clientX - q.x, e.clientY - q.y) < 14) power(); return; } if (drag && drag.id === e.pointerId) { drag = null; const now = performance.now() / 1000; if (now - tap.at < 0.22 && tap.far < 16) { tap.t = now; tap.x = e.clientX; tap.y = e.clientY; } else tap.t = -9; } else if (uiTouch === e.pointerId) { uiTouch = null; if (e.type === 'pointercancel') UI.up(-999, -999); else UI.up(e.clientX, e.clientY); } }; cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
document.addEventListener('visibilitychange', () => { last = 0; drag = null; uiTouch = null; if (document.hidden) { if (UI.screen === 'play') Game.pause(); Snd.suspend(); } else Snd.resume(); });
window.onBack = () => UI.back();

// ---------- the loop ----------
function resize(soft) { V.W = innerWidth; V.H = innerHeight; V.P = Math.min(devicePixelRatio || 1, 2.5, Math.max(1.5, Math.sqrt(3e6 / (V.W * V.H)))); V.D = V.P * V.Q; cv.width = Math.round(V.W * V.D); cv.height = Math.round(V.H * V.D); if (soft === true) return; const s = getComputedStyle(document.getElementById('w')); V.top = parseFloat(s.paddingTop) || 0; V.bottom = parseFloat(s.paddingBottom) || 0; const g = Game.g; if (g) { g.W = V.W; g.H = V.H; g.move(0, 0); for (const o of [...g.orbs, ...g.stars, ...g.tools]) { o.x = clamp(o.x, 40, V.W - 40); o.y = clamp(o.y, 110, V.H - 60); } } }
/* tick: the seconds from one picture of the screen to the next (1/60, 1/90, 1/120), measured. A step is always a whole number of ticks, so motion is even at every rate, and what is lost by that is given back little by little. */
let last = 0, tick = 1 / 60, owed = 0, seenN = 0, sumT = 0, manyN = 0, quick = 1, madeN = 0, goodT = 0, ups = 0, scrL = ''; const gapsL = new Float32Array(24);
function frame(now) { requestAnimationFrame(frame); // asked for first: one bad frame must never stop the game
  if (Ready.on) { Ready.step(); last = 0; return; }
  const gap = last ? (now - last) / 1000 : tick; last = now; pace_(gap); const raw = Math.min(gap, 0.034), n = Math.max(1, Math.round(raw / tick)); let d = n * tick; owed = clamp(owed + raw - d, -tick, tick); const q = owed * 0.1; owed -= q; d = Math.min(d + q, 0.036); Game.step(d); Game.draw(d);
}
/** Learns how fast the screen is, and paints fewer pixels when this phone is too slow for it. It judges 24 frames or a quarter of a second, and acts when two of these in a row were bad: within half a second. */
function pace_(gap) {
  const busy = SPR.made !== madeN; madeN = SPR.made; if (UI.screen !== scrL) { scrL = UI.screen; if (V.Q < 1 && goodT > 20 && ups < 2) { ups++; goodT = 0; V.Q = 1; resize(true); return; } } /* it was only slow for a while: twice at most it gets its pixels back, and only when the page changes, so nobody sees it */
  if (gap > 0.25) { seenN = sumT = 0; return; } if (busy) return; /* a frame that painted a new picture says nothing about the phone */ gapsL[seenN++] = gap; sumT += gap; if (seenN < 24 && (sumT < 0.22 || seenN < 7)) return;
  const n = seenN, A = Array.from(gapsL.subarray(0, n)).sort((a, b) => a - b), low = A[n / 6 | 0]; let m = 0, k = 0, late = 0; for (const g of A) { if (g > low * 0.8 && g < low * 1.2) { m += g; k++; } } m /= k; for (const g of A) if (g > m * 1.45) late++; const sumW = sumT; seenN = sumT = 0;
  if (m > 0.0055) tick += (clamp(m, 1 / 165, 1 / 28) - tick) * (Math.abs(m - tick) > 0.002 ? 1 : 0.2); if (k > n / 2) quick = Math.min(quick, Math.max(m, 0.0055)); // quick: the fastest it ever was
  const mid = A[n >> 1], bad = late > n * 0.3 || mid > 0.0205 || mid > quick * 1.45 && V.Q > 0.9; if (!bad) { manyN = 0; goodT += sumW; return; } goodT = 0; if (++manyN < 2 || V.Q < 0.72 || V.t < 1) return; manyN = 0; V.Q *= 0.84; resize(true); // only the screen gets fewer pixels, every kept picture stays as it is
}
resize(); addEventListener('resize', resize); Game.shown = Game.col(); window.__d = { Demo, Ground, Game, UI, S, V, Snd, Uni, keep, Drift, ORBS, KEYS, Foe, Lands, Feel, PLACES, PLKEYS, FORMS, OF };
if (!window.__shots) (document.fonts ? document.fonts.load('700 40px Unb').catch(() => 0) : Promise.resolve()).then(() => { UI.go(S.met.tale > 3 ? 'home' : 'tale'); Ready.begin(); requestAnimationFrame(frame); }); else UI.go('home');
