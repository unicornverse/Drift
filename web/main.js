"use strict";
{ // here, because the lists are not known yet in core.js. Friends of 1.1 and 1.2 that are gone give their coins back, once
  const back = [...new Set(S.pals)].filter(k => GONE[k]); for (const k of back) S.coins += GONE[k]; S.pals = [...new Set(S.pals)].filter(k => PKEYS.includes(k)); if (!S.pals.includes(S.pal)) S.pal = null; if (back.length) keep();
}
/* The heart: joins rules (Drift), looks (Uni), sound (Snd) and screens (UI). */
const Game = {
  g: null, base: 0, result: null, running: false, uni: null, wash: [], word: null, shake: 0, slow: 0, pop: 0, born: 1, punch: 0, endT: 0, ink: null, lit: 0, beat: false, chain: 0, justStarted: false,
  col() { return COLS[this.base]; }, canShare() { return !!(window.Native && Native.share); },
  pool() { return KEYS.filter(k => S.orbs >= ORBS[k].need); }, level(k) { return LEVELS.filter(n => (S.use[k] || 0) >= n).length; },
  now() { return this.wash.length ? this.wash[this.wash.length - 1].to : this.uni; },
  flood(x, y, to, d = 0.7) { this.wash.push({ x, y, t: 0, d, to, col: COLS[this.base] }); if (this.wash.length > 4) this.settle(this.wash.shift()); },
  settle(w) { this.uni = w.to; this.shown = w.col; },

  // ---------- one goal at a time ----------
  fits(q) { return !q.need || (q.need === 'pal' ? !!S.pal && S.pal !== 'lull' && S.pal !== 'wisp' : S.orbs >= ORBS[q.need].need); },
  quest() { const q = S.quest; if (!Number.isInteger(q.i) || !QUESTS[q.i] || !this.fits(QUESTS[q.i])) { S.quest = { i: this.another(-1), v: 0 }; } if (!Number.isFinite(S.quest.v)) S.quest.v = 0; return QUESTS[S.quest.i]; },
  another(not) { const past = Array.isArray(S.quest.past) ? S.quest.past : [], ok = QUESTS.map((q, i) => i).filter(i => i !== not && this.fits(QUESTS[i])), fresh = ok.filter(i => !past.includes(i)), a = fresh.length ? fresh : ok; return a[0] !== undefined && S.runs < 3 ? a[0] : a[Math.floor(Math.random() * a.length)]; },
  swap() { const i = this.another(S.quest.i), past = [...(S.quest.past || []), S.quest.i].slice(-6); S.quest = { i, v: 0, past }; keep(); },
  /** What happened, counted for the goals. */
  count(e) { const s = this.stat; if (e.k === 'pop') s[e.how] = (s[e.how] || 0) + 1; else if (e.k === 'coin') { if (e.full) s.row = (s.row || 0) + 1; } else if (e.k === 'star') s.mult = Math.max(s.mult || 0, e.n); else if (['near', 'through', 'orb', 'trick'].includes(e.k)) s[e.k] = (s[e.k] || 0) + 1; },

  /** o.lesson: the practice. o.at: go on from here, right after it. */
  start(x = V.W / 2, y = V.H * 0.6, o = {}) {
    const lesson = o.lesson || (!S.school && !o.at && !o.skip), first = S.fresh, from = UI.dot && UI.screen === 'home' ? { ...UI.dot } : null; Uni.reset();
    this.g = new Drift(V.W, V.H, { mode: S.mode, pool: this.pool(), first, level: k => this.level(k), teach: !S.taught, pal: lesson ? null : S.pal, lesson, knows: k => (S.use[k] || 0) > 0 }); this.stat = {}; if (o.at) { this.g.p = { ...o.at }; this.g.coins = o.coins || 0; } if (from) { this.g.p.x = clamp(from.x, 20, V.W - 20); this.g.p.y = clamp(from.y, 70, V.H - 40); }
    this.shown = this.ink ? INK : COLS[this.base]; this.uni = null; this.wash = []; if (!from) { this.base = (this.base + 1) % COLS.length; this.flood(x, y, null, 0.55); }
    Object.assign(this, { running: true, word: null, shake: 0, slow: 0, pop: 0, born: from || o.at ? 1 : 0, punch: 0, ink: null, beat: false, best0: bestOf(S.mode), justStarted: true }); Snd.fx('start'); UI.go('play');
    if (!lesson && !o.at && S.pal && (S.met[S.pal] || 0) < 3) { S.met[S.pal] = (S.met[S.pal] || 0) + 1; this.say(PALS[S.pal].name, PALS[S.pal].say); this.word.long = 1; }
  },
  skip() { S.school = true; keep(); this.start(this.g.p.x, this.g.p.y, { at: this.g.p }); },
  bank() { if (this.g && !this.g.over && !this.g.les && this.g.t > 1) this.finish(); }, // leaving a run early keeps its score and orbs
  restart() { const lesson = !!(this.g && this.g.les); this.bank(); this.ink = null; this.start(V.W / 2, V.H / 2, { lesson }); }, // from the pause screen
  pause() { if (UI.screen !== 'play' || !this.g || this.g.over) return; this.running = false; drag = null; UI.go('pause'); },
  resume() { this.running = true; UI.go('play'); },
  quit() { this.bank(); this.running = false; drag = null; this.g = null; this.ink = null; this.uni = null; this.wash = []; this.word = null; this.shown = COLS[this.base]; Uni.reset(); UI.go('home'); },

  finish() {
    const g = this.g, list = S.scores[S.mode], best = bestOf(S.mode), had = this.pool(), score = Math.floor(g.score); S.runs++; S.taught = true; const purse = S.coins, Q = this.quest(), had0 = S.quest.v, got = Q.s === 'time' ? Math.floor(g.t) : this.stat[Q.s] || 0, now = Q.max ? Math.max(had0, got) : had0 + got, won = now >= Q.of; S.coins += g.coins + (won ? Q.pay : 0); S.quest.v = Math.min(now, Q.of); S.orbs += g.taken; for (const k in g.used) S.use[k] = (S.use[k] || 0) + g.used[k];
    const e = { s: score, d: Date.now() }; let rank = 0; if (score > 0) { list.push(e); list.sort((a, b) => b.s - a.s); rank = list.indexOf(e) + 1; list.length = Math.min(list.length, 10); if (rank > 10) rank = 0; }
    const pool = this.pool(), news = pool.length > had.length ? pool[pool.length - 1] : null; if (news) S.fresh = news; keep();
    const nx = KEYS.find(k => ORBS[k].need > S.orbs); let goal = null; if (nx) { const from = Math.max(...KEYS.filter(k => ORBS[k].need <= S.orbs).map(k => ORBS[k].need)); goal = { k: nx, v: S.orbs - from, of: ORBS[nx].need - from, left: ORBS[nx].need - S.orbs, level: false }; }
    else { const c = KEYS.filter(k => ORBS[k].d && this.level(k) < LEVELS.length).map(k => { const of = LEVELS[this.level(k)], v = S.use[k] || 0; return { k, v, of, left: of - v, level: true }; }).sort((a, b) => b.v / b.of - a.v / a.of); goal = c[0] || null; }
    const cheap = PKEYS.filter(k => !S.pals.includes(k)).sort((a, b) => PALS[a].cost - PALS[b].cost)[0]; // the nearest goal: an orb or a friend. A friend you can just now pay for comes first
    if (cheap) { const of = PALS[cheap].cost, v = S.coins, ready = v >= of; if (!goal || (ready ? purse < of : v / of > goal.v / goal.of)) goal = { pal: cheap, v: Math.min(v, of), of, left: Math.max(0, of - v), ready }; }
    this.result = { score, time: g.t, mode: S.mode, best: Math.max(best, score), isBest: score > best && score > 0, rank, news, goal, orbs: g.taken, coins: g.coins, rows: null };
    // three near things: the next universe, the next character, one goal
    const rows = this.result.rows = []; if (nx) rows.push({ t: 'orb', k: nx, v: S.orbs, of: ORBS[nx].need, from: S.orbs - g.taken }); if (cheap) rows.push({ t: 'pal', k: cheap, v: Math.min(S.coins, PALS[cheap].cost), of: PALS[cheap].cost, from: Math.min(purse, PALS[cheap].cost), ready: S.coins >= PALS[cheap].cost });
    rows.push({ t: 'quest', say: Q.say, v: S.quest.v, of: Q.of, from: Q.max ? 0 : had0, pay: Q.pay, won }); if (won) this.swap(); keep();
  },
  say(s, sub) { this.word = { s, sub, t: 0 }; },

  events() {
    const g = this.g, list = g.ev.splice(0); for (const e of list) { const key = this.now(); Uni.fx(e, g, key); this.count(e); switch (e.k) {
      case 'near': this.pop = Math.min(1, this.pop + 0.35); Snd.fx('near', g.near); buzz('tick'); break;
      case 'star': this.pop = 1; Snd.fx('star', e.n); buzz('chain'); if (!key) { this.base = (this.base + 1) % COLS.length; this.flood(e.x, e.y, null); } break;
      case 'coin': this.pop = Math.min(1, this.pop + 0.2); Snd.fx('pop', { how: 'gold', n: e.n }); buzz(e.full ? 'chain' : 'tick'); if (e.full) Snd.fx('star', 7); break;
      case 'good': this.pop = 1; if (g.les.n !== 2) Snd.fx('pop', { how: 'gold', n: e.n }); buzz('chain'); break;
      case 'learned': Snd.fx('star', 5); buzz('big'); if (g.les.n !== 2) { this.base = (this.base + 1) % COLS.length; this.flood(e.x, e.y, null); } break;
      case 'oops': this.shake = 0.8; Snd.fx('saved'); buzz('hit'); break;
      case 'ready': { const n = S.taught ? 0 : 9; S.school = true; keep(); this.start(g.p.x, g.p.y, { at: g.p, coins: n }); this.justStarted = false; this.say('Go!', 'Now it is real'); return; }
      case 'through': this.pop = Math.min(1, this.pop + 0.4); Snd.fx('through'); buzz('tick'); break;
      case 'warn': Snd.fx('warn'); break;
      case 'boom': this.shake = Math.max(this.shake, 0.45); Snd.fx('boom'); buzz('soft'); break;
      case 'fan': Snd.fx('fan'); break; case 'wave': Snd.fx('wave', e.n); break; case 'offer': if (S.fresh && S.fresh !== g.first) { S.fresh = null; keep(); } Snd.fx('offer'); break;
      case 'orb': { const k = e.orb, n = (S.use[k] || 0) + (g.used[k] || 0); this.pop = 1; this.punch = 1; this.slow = 0.14; this.say(ORBS[k].name, n <= 4 ? ORBS[k].say : e.both ? 'Both at once' : ''); Snd.fx('orb', k); if (e.both) Snd.fx('both'); buzz('big'); if (k === 'blast') this.shake = 1; if (ORBS[k].d) this.flood(e.x, e.y, k, k === 'ice' ? 0.95 : 0.7); break; }
      case 'trick': this.pop = 1; Snd.fx('trick', e.pal); buzz({ zip: 'leap', nib: 'bite', tank: 'shell', lull: 'melt', puff: 'burst', mix: 'tongue', wisp: 'ghost', kit: 'tie' }[e.pal]); if (e.pal === 'puff') this.shake = 0.6; break;
      case 'full': Snd.fx('trickReady', e.pal); break;
      case 'bounce': Snd.fx('warn'); buzz('tick'); break;
      case 'bolt': Snd.fx('bolt'); break;
      case 'beat': Snd.fx('beat', e.n); buzz('tick'); break;
      case 'orbEnd': { const left = Object.keys(g.on).filter(k => g.on[k] > 0); Snd.fx('orbEnd', e.orb); buzz('soft'); if (key === e.orb || !left.length) this.flood(g.p.x, g.p.y, left.length ? left[left.length - 1] : null, 0.6); break; }
      case 'pop': this.pop = Math.min(1, this.pop + 0.3); this.chain = e.n; if (e.how === 'giant') this.shake = Math.max(this.shake, 0.35); Snd.fx('pop', { how: e.how, n: e.n }); buzz('tick'); break;
      case 'saved': this.shake = 1; this.say('Saved', ''); Snd.fx('saved'); buzz('hit'); break;
      case 'over': this.finish(); this.running = false; this.endT = 0; this.shake = 1; this.ink = { x: e.x, y: e.y }; this.word = null; drag = null; Snd.fx('hit'); buzz('hit'); UI.go('over'); break;
    } }
    if (list.some(e => e.k === 'orb' && e.orb === 'beat')) g.beatT = Snd.beatIn(0.3) - 0.098; // the first ring lands on the music. 0.098 is what the short slow motion takes
    if (!g.over && !this.beat && this.best0 > 60 && g.score > this.best0) { this.beat = true; this.say('New best', ''); this.punch = 1; Snd.fx('best'); buzz('big'); }
  },

  step(dt) {
    V.t += dt; if (UI.screen === 'over') this.endT += dt; this.shake = Math.max(0, this.shake - dt * 2.6); this.pop = Math.max(0, this.pop - dt * 3.2); this.punch = Math.max(0, this.punch - dt * 3.5); this.born = Math.min(1, this.born + dt * 3.5); if (this.word && this.running) this.word.t += dt;
    if (this.running && this.g) { let d = dt; if (this.slow > 0) { this.slow -= dt; d *= 0.3; } const n = Math.ceil(d / 0.009); const left = Math.max(0, ...Object.values(this.g.on)); for (let i = 0; i < n && !this.g.over; i++) this.g.step(d / n); this.events(); const now = Math.max(0, ...Object.values(this.g.on)); if (now > 0 && now < 1.2 && Math.floor(left / 0.4) !== Math.floor(now / 0.4)) { Snd.fx('count', 1); buzz('tick'); } }
    const g = this.g, scene = UI.screen === 'play' && g ? 'play' : UI.screen === 'pause' ? 'pause' : UI.screen === 'over' ? 'over' : 'menu';
    Snd.tick({ scene, heat: g ? clamp(g.t / 90, 0, 1) : 0, mult: g ? g.mult : 1, uni: scene === 'play' || scene === 'pause' ? this.now() : null, breath: !!(g && g.wave && g.wave.breath) });
  },

  draw(dt) {
    X.setTransform(V.D, 0, 0, V.D, 0, 0); X.globalAlpha = 1; const g = this.g, far = (x, y) => Math.hypot(Math.max(x, V.W - x), Math.max(y, V.H - y)) + 10, over = UI.screen === 'over', live = this.running && !g.over ? dt : 0;
    if (over && this.endT > 1.0) { X.fillStyle = INK; X.fillRect(0, 0, V.W, V.H); UI.draw(dt); return; }
    X.save(); if (g) { const q = calm ? 0 : this.shake * this.shake * 12, z = calm ? 1 : 1 + 0.035 * this.punch * this.punch; X.translate(Math.sin(V.t * 97) * q, Math.cos(V.t * 83) * q); X.translate(V.W / 2, V.H / 2); X.scale(z, z); X.translate(-V.W / 2, -V.H / 2); }
    // the universe you are in, and the ones that are spreading over it
    if (q0(this)) { X.fillStyle = this.shown || this.col(); X.fillRect(-20, -20, V.W + 40, V.H + 40); } Uni.back(this.uni, this.shown || this.col(), V.t, g);
    for (const w of this.wash) { if (this.running || !g || over) w.t += dt; const r = far(w.x, w.y) * ease(w.t / w.d); if (r <= 0) continue; X.save(); X.beginPath(); X.arc(w.x, w.y, r, 0, TAU); X.clip(); Uni.back(w.to, w.col, V.t, g); X.restore(); } while (this.wash.length && this.wash[0].t >= this.wash[0].d) this.settle(this.wash.shift());
    if (g && UI.screen !== 'home') {
      const key = this.now(), L = Uni.look(key), s = String(Math.floor(g.score)), px = fit('0'.repeat(Math.max(2, s.length)), V.W * 0.34, V.W * 0.84) * (1 + this.pop * 0.05), st = { pop: this.pop, born: this.born, dt: live };
      if (g.les) UI.lesson(g, dt, L); else if (!over || this.endT < 0.7) text(s, V.W / 2, V.H * 0.40, px, L.ink || WHITE, (this.beat ? 0.34 : 0.18) + this.pop * 0.08);
      Uni.under(g, key, V.t, live); if (!over) { this.caption(L); for (const o of g.orbs) Uni.orb(o, V.t); Uni.mate(g, V.t, live); UI.guide(g, key, L); } Uni.danger(g, key, V.t, L, over ? { by: g.by, t: this.endT } : null); if (!over) Uni.you(g, key, V.t, L, st); Uni.over(g, key, V.t, over ? dt : live);
    }
    X.restore();
    if (over && this.ink) { const k = ease((this.endT - 0.3) / 0.5); if (k > 0) { X.fillStyle = INK; disc(this.ink.x, this.ink.y, far(this.ink.x, this.ink.y) * k); } }
    UI.draw(dt);
  },

  /** The name of a new universe, painted under all danger. */
  caption(L) { if (!this.word) return; const w = this.word; const hold = w.long ? 3 : w.sub ? 2.1 : 1.2, a = clamp((hold - w.t) * 4, 0, 1), k = spring(w.t * 3.6), p = fit(w.s, V.W * 0.16, V.W * 0.8), y = Math.max(V.top + 92, V.H * 0.17); X.save(); X.translate(V.W / 2, y); X.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); text(w.s, 0, 0, p, L.ink || WHITE, a); X.restore(); if (w.sub) text(w.sub, V.W / 2, y + p * 0.5 + 22, fit(w.sub, 15, V.W - 40), L.ink || WHITE, a * ease(w.t * 4)); if (w.t > hold) this.word = null; },

  /** A poster of the run for the share sheet. */
  share() {
    if (!this.canShare() || !this.result) return; const c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1350, o = c.getContext('2d'), R = this.result, f = p => { o.font = `700 ${p}px Unb, sans-serif`; }, T = (s, x, y, p, col, al = 'center') => { f(p); o.fillStyle = col; o.textAlign = al; o.textBaseline = 'middle'; o.fillText(s, x, y); };
    o.fillStyle = this.col(); o.fillRect(0, 0, W, H); o.fillStyle = INK; for (let i = 0; i < 15; i++) { const a = i / 15 * TAU + hash(i) * 0.25, r = 420 + hash(i + 3) * 190, x = W / 2 + Math.cos(a) * r, y = 610 + Math.sin(a) * r, s = 15 + hash(i + 7) * 12; o.save(); o.translate(x, y); o.rotate(a + Math.PI + (hash(i + 5) - 0.5) * 0.6); o.beginPath(); o.arc(0, 0, s, -1.76, 1.76); o.lineTo(-s * 5.2, 0); o.closePath(); o.fill(); o.restore(); }
    const s = String(R.score); let p = 300; f(p); p = Math.min(p, p * 720 / o.measureText(s).width); T(s, W / 2, 610, p, WHITE); T(MODES[R.mode].name + (R.isBest ? ', new best' : ''), W / 2, 610 + p * 0.5 + 60, 38, WHITE); logoMark(112, 1240, 36, INK, WHITE, o); T('Drift', 168, 1243, 64, WHITE, 'left');
    try { Native.share(c.toDataURL('image/png').split(',')[1], 'Drift: ' + R.score); } catch (e) {}
  },
};
const q0 = g => g.shake > 0 || g.punch > 0;

// ---------- the finger: one to one, from anywhere on the screen ----------
let drag = null, uiTouch = null;
cv.addEventListener('pointerdown', e => { Snd.start(); if (drag || uiTouch !== null) return; const x = e.clientX, y = e.clientY; try { cv.setPointerCapture(e.pointerId); } catch (_) {} Game.justStarted = false; const used = UI.down(x, y); if (Game.justStarted) { drag = { id: e.pointerId, x, y }; Game.justStarted = false; } else if (used) uiTouch = e.pointerId; else if (UI.counting || (UI.screen === 'play' && Game.running)) drag = { id: e.pointerId, x, y }; });
cv.addEventListener('pointermove', e => { const x = e.clientX, y = e.clientY; if (drag && drag.id === e.pointerId) { if (Game.running && Game.g) Game.g.move(x - drag.x, y - drag.y); drag.x = x; drag.y = y; } else if (uiTouch === e.pointerId) UI.move(x, y); });
const lift = e => { if (drag && drag.id === e.pointerId) drag = null; else if (uiTouch === e.pointerId) { uiTouch = null; if (e.type === 'pointercancel') UI.up(-999, -999); else UI.up(e.clientX, e.clientY); } }; cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
document.addEventListener('visibilitychange', () => { last = 0; drag = null; uiTouch = null; if (document.hidden) { if (UI.screen === 'play') Game.pause(); Snd.suspend(); } else Snd.resume(); });
window.onBack = () => UI.back();

// ---------- the loop ----------
function resize() { V.W = innerWidth; V.H = innerHeight; V.D = Math.min(devicePixelRatio || 1, 3) * V.Q; cv.width = Math.round(V.W * V.D); cv.height = Math.round(V.H * V.D); const s = getComputedStyle(document.getElementById('w')); V.top = parseFloat(s.paddingTop) || 0; V.bottom = parseFloat(s.paddingBottom) || 0; const g = Game.g; if (g) { g.W = V.W; g.H = V.H; g.move(0, 0); for (const o of [...g.orbs, ...g.stars]) { o.x = clamp(o.x, 40, V.W - 40); o.y = clamp(o.y, 110, V.H - 60); } } }
let last = 0, sdt = 1 / 60, late = 0, frames = 0;
function frame(now) { requestAnimationFrame(frame); // asked for first: one bad frame must never stop the game
  const raw = last ? clamp((now - last) / 1000, 0, 0.034) : 1 / 60; last = now; sdt += (raw - sdt) * (Math.abs(raw - sdt) > 0.006 ? 1 : 0.12); Game.step(sdt); Game.draw(sdt); // steady steps, so motion never stutters
  if (++frames > 120) { late = late * 0.98 + (raw > 0.0205 ? 0.02 : 0); if (late > 0.55 && V.Q > 0.6) { V.Q *= 0.82; late = 0; frames = 0; resize(); } } // too slow for this phone: fewer pixels
}
resize(); addEventListener('resize', resize); Game.shown = Game.col(); window.__d = { Game, UI, S, V, Snd, Uni, keep, Drift, ORBS, KEYS };
if (!window.__shots) (document.fonts ? document.fonts.load('700 40px Unb').catch(() => 0) : Promise.resolve()).then(() => { UI.go('home'); requestAnimationFrame(frame); }); else UI.go('home');
