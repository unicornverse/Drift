"use strict";
{ // here, because the lists are not known yet in core.js. What older versions sold and is gone gives its coins back, once
  const back = [...new Set([...S.pals, ...(S.places || [])])].filter(k => Object.hasOwn(GONE, k)); for (const k of back) S.coins += GONE[k]; S.coins += MAGS[S.magnet || 0] || 0; const old = back.length || S.magnet; delete S.places; delete S.place; delete S.magnet;
  S.pals = [...new Set(['dot', ...S.pals])].filter(k => PKEYS.includes(k)); if (!S.pals.includes(S.pal)) S.pal = 'dot'; const up = {}; for (const k of PKEYS) { const u = S.up && S.up[k]; up[k] = [0, 1, 2].map(i => Array.isArray(u) && u[i] > 0 ? Math.min(5, Math.floor(u[i])) : 0); } S.up = up;
  if (S.fresh && !KEYS.includes(S.fresh)) S.fresh = null; if (S.use.shield) { S.use.blast = (S.use.blast || 0) + S.use.shield; delete S.use.shield; } if (old) keep();
  for (const k in S.finds) if (!FINDS.some(f => f.id === k)) delete S.finds[k];
  /* The test app on the owner's phone (a debug build) has everything open, once. The Play Store build does not have Native.all, so nobody else gets this. */
  let all = false; try { all = !!(window.Native && Native.all && Native.all()); } catch (e) {} if (all && S.all !== 1) { S.all = 1; S.pals = [...PKEYS]; S.orbs = Math.max(S.orbs, ...KEYS.map(k => ORBS[k].need)); S.coins = Math.max(S.coins, 99999); S.hearts = Math.max(S.hearts, 9); S.fresh = null; keep(); }
}
/* The heart: joins rules (Drift), looks (Uni), sound (Snd) and screens (UI). */
const Game = {
  g: null, base: 0, result: null, running: false, uni: null, wash: [], word: null, shake: 0, slow: 0, pop: 0, born: 1, punch: 0, endT: 0, ink: null, lit: 0, beat: false, chain: 0, justStarted: false,
  col() { return COLS[this.base]; }, canShare() { return !!(window.Native && Native.share); },
  pool() { return KEYS.filter(k => S.orbs >= ORBS[k].need); }, 
  now() { return this.wash.length ? this.wash[this.wash.length - 1].to : this.uni; },
  flood(x, y, to, d = 0.7) { this.wash.push({ x, y, t: 0, d, to, col: COLS[this.base] }); if (this.wash.length > 4) this.settle(this.wash.shift()); },
  settle(w) { this.uni = w.to; this.shown = w.col; },

  /** What coins can buy, cheapest first: characters, and the next step of each bar of the one you play. */
  shop() { return [...PKEYS.filter(k => !S.pals.includes(k)).map(k => ({ t: 'pal', k, of: PALS[k].cost })), ...UPS.map((u, i) => ({ t: 'up', k: S.pal, i, of: UPCOST[S.up[S.pal][i]] })).filter(q => q.of)].sort((a, b) => a.of - b.of); },
  /** Buys one. Returns false if there are not enough coins. */
  buy(q) { if (S.coins < q.of) return false; S.coins -= q.of; if (q.t === 'pal') { S.pals.push(q.k); S.pal = q.k; } else S.up[q.k][q.i]++; keep(); return true; },

  /** o.lesson: the practice. o.at: go on from here, right after it. */
  start(x = V.W / 2, y = V.H * 0.6, o = {}) {
    const lesson = o.lesson || (!S.school && !o.at && !o.skip); this.had = { ...S.finds }; this.undo = null; const first = S.fresh, from = UI.dot && UI.screen === 'home' ? { ...UI.dot } : null; Uni.reset();
    this.g = new Drift(V.W, V.H, { mode: S.mode, pool: this.pool(), first, teach: !S.taught, pal: S.pal, up: S.up[S.pal], lesson, knows: k => (S.use[k] || 0) > 0, has: S.finds, armour: !lesson && S.armour > 0 ? 1 : 0 }); if (!lesson && S.armour > 0) { S.armour--; keep(); } this.sets = []; if (o.at) { this.g.p = { ...o.at }; this.g.coins = o.coins || 0; } if (from) { this.g.p.x = clamp(from.x, 20, V.W - 20); this.g.p.y = clamp(from.y, 70, V.H - 40); }
    this.shown = this.ink ? UI.ground : COLS[this.base]; this.uni = null; this.wash = []; if (!from) { this.base = (this.base + 1) % COLS.length; this.flood(x, y, null, 0.55); }
    Object.assign(this, { running: true, word: null, shake: 0, slow: 0, pop: 0, born: from || o.at ? 1 : 0, punch: 0, ink: null, beat: false, best0: bestOf(S.mode), justStarted: true }); Snd.fx('start'); UI.go('play');
  },
  skip() { S.school = true; keep(); this.start(this.g.p.x, this.g.p.y, { at: this.g.p }); },
  bank() { if (this.g && !this.g.over && !this.g.les && this.g.t > 1) this.finish(); }, // leaving a run early keeps its score and orbs
  restart() { const lesson = !!(this.g && this.g.les); this.bank(); this.ink = null; this.start(V.W / 2, V.H / 2, { lesson }); }, // from the pause screen
  pause() { if (UI.screen !== 'play' || !this.g || this.g.over) return; this.running = false; drag = null; UI.go('pause'); },
  resume() { this.running = true; UI.go('play'); },
  quit() { this.bank(); this.running = false; drag = null; this.g = null; this.ink = null; this.uni = null; this.wash = []; this.word = null; this.shown = COLS[this.base]; Uni.reset(); UI.go('home'); },

  finish() {
    const g = this.g, list = S.scores[S.mode], best = bestOf(S.mode), had = this.pool(), score = Math.floor(g.score), purse = S.coins; g.score = score; S.runs++; S.taught = true; S.coins += g.coins; S.orbs += g.taken; for (const k in g.used) S.use[k] = (S.use[k] || 0) + g.used[k];
    const e = { s: score, d: Date.now() }; if (g.again) e.again = 1; let rank = 0; if (score > 0) { list.push(e); list.sort((a, b) => b.s - a.s); rank = list.indexOf(e) + 1; list.length = Math.min(list.length, 10); if (rank > 10) rank = 0; }
    const pool = this.pool(), news = pool.length > had.length ? pool[pool.length - 1] : null; if (news) S.fresh = news; keep();
    // two near things: what your coins can buy next, and the next orb. ready: you can have it now
    const rows = [], nx = KEYS.find(k => ORBS[k].need > S.orbs), shop = this.shop(), b = shop.filter(q => q.of <= S.coins && q.t === 'pal').pop() || shop.find(q => q.of <= S.coins) || shop[0]; if (b) rows.push({ ...b, v: Math.min(S.coins, b.of), from: Math.min(purse, b.of), ready: S.coins >= b.of }); if (nx) rows.push({ t: 'orb', k: nx, v: S.orbs, of: ORBS[nx].need, from: S.orbs - g.taken });
    const top = S.lvl[S.mode] || 0; if (g.lvl > top) { S.lvl[S.mode] = g.lvl; keep(); }
    const won = g.gifts; S.gifts += won; g.gifts = 0; keep();
    this.undo = () => { S.runs--; S.coins -= g.coins; S.orbs -= g.taken; for (const k in g.used) S.use[k] = Math.max(0, (S.use[k] || 0) - g.used[k]); const i = list.indexOf(e); if (i >= 0) list.splice(i, 1); if (news) S.fresh = null; }; // for one more chance: the run is not over yet
    this.result = { score, gifts: won, finds: Object.keys(g.has).filter(k => !this.had[k]), sets: this.sets || [], lvl: g.lvl, newLvl: g.lvl > top && top > 0, time: g.t, mode: S.mode, best: Math.max(best, score), isBest: score > best && score > 0, rank, news, orbs: g.taken, coins: g.coins, rows };
  },
  /* ---- gifts, treasures, one more chance ---- */
  /** Opens one gift. There is always something in it. Gifts are earned in runs and never sold. */
  openGift() {
    if (S.gifts < 1) return null; S.gifts--; const q = Math.random(), left = FINDS.filter(f => !S.finds[f.id] && (f.set === 'road' || f.set === 'boost')); let r;
    if (q < 0.14 && left.length) { const f = left[Math.floor(Math.random() * left.length)]; r = { k: 'find', id: f.id, name: f.name }; this.found(f.id); } else if (q < 0.27) { S.hearts++; r = { k: 'heart' }; } else if (q < 0.39) { S.armour++; r = { k: 'shield' }; } else { const n = q < 0.52 ? 300 : 50 + 10 * Math.floor(Math.random() * 12); S.coins += n; r = { k: 'coins', n }; } keep(); return r;
  },
  /** A treasure is yours. A full set gives 1000 coins and a heart, once. */
  found(id) { if (S.finds[id]) return; S.finds[id] = 1; const set = FINDS.find(f => f.id === id).set; if (!S.sets[set] && FINDS.every(f => f.set !== set || S.finds[f.id])) { S.sets[set] = 1; S.coins += 1000; S.hearts++; (this.sets = this.sets || []).push(set); if (this.result && this.result.sets !== this.sets) this.result.sets = this.sets; Snd.fx('set'); buzz('set'); } keep(); },
  canGoOn() { return !!(this.g && this.g.over && !this.g.again && !this.g.les && S.hearts > 0 && this.undo && this.g.t > 8); },
  goOn() {
    if (!this.canGoOn()) return false; const g = this.g; this.undo(); this.undo = null; S.hearts--; keep(); g.revive(); g.ev = []; this.result = null; this.shown = COLS[this.base]; this.uni = Object.keys(g.on).filter(k => g.on[k] > 0).pop() || null; this.wash = [];
    Object.assign(this, { running: true, word: null, shake: 0, slow: 0.5, pop: 1, born: 0, punch: 1, ink: null, hold: 0, endT: 0 }); drag = null; Uni.fx({ k: 'revive', x: g.p.x, y: g.p.y }, g, this.uni); Snd.fx('goOn'); buzz('goOn'); UI.go('play'); return true;
  },
  say(s, sub) { this.word = { s, sub, t: 0 }; },

  events() {
    const g = this.g, list = g.ev.splice(0); for (const e of list) { const key = this.now(); Uni.fx(e, g, key); switch (e.k) {
      case 'near': this.pop = Math.min(1, this.pop + 0.35); Snd.fx('near', g.near); buzz('near'); break;
      case 'lock': Snd.fx('lock', side(e)); buzz('lock'); break;
      case 'aim': Snd.fx('aim', side(e)); break; case 'leap': Snd.fx('leap', side(e)); buzz('leap'); break; case 'tired': Snd.fx('tired', side(e)); break;
      case 'crash': this.pop = Math.min(1, this.pop + 0.5); this.shake = Math.max(this.shake, 0.4 + 0.05 * Math.min(6, e.n)); this.slow = Math.max(this.slow, 0.045); Snd.fx('crash', e.n); buzz('crash'); break;
      case 'maw': Snd.fx('maw', e.on); if (e.on) { this.shake = Math.max(this.shake, 0.5); buzz('maw'); } break; case 'arm': Snd.fx('arm', side(e)); break; case 'armUp': this.shake = Math.max(this.shake, 0.3); Snd.fx('armUp', side(e)); buzz('arm'); break;
      case 'zap': Snd.fx('zap', side(e)); buzz('tick'); break;
      case 'coin': this.pop = Math.min(1, this.pop + 0.2); Snd.fx('coin', e.n); if (e.n === 1) buzz('coin'); break;
      case 'levelUp': this.pop = 1; this.punch = 1; Snd.fx('levelUp', e.n); buzz('levelUp'); this.say(`Level ${e.n} done`, ''); if (!key) { this.base = (this.base + 1) % COLS.length; this.flood(e.x, e.y, null, 1); } break; // every level has its own colour
      case 'level': Snd.fx('level', e.n); buzz('level'); this.say(`Level ${e.n}`, e.say); break;
      case 'laugh': this.shake = Math.max(this.shake, 0.2); this.ha = V.t - (this.haT || -9) < 1 ? this.ha + 1 : 1; this.haT = V.t; Snd.fx('laugh', this.ha); buzz('laugh'); break; case 'bounce': Snd.fx('bounce', side(e)); buzz('bounce'); break; case 'shot': Snd.fx('shot', side(e)); buzz('shot'); break; case 'dash': Snd.fx('dash'); buzz('dash'); break;
      case 'tool': Snd.fx('offer'); break;
      case 'goal': this.goalSay = e.say; Snd.fx('goal'); break; case 'goalStep': Snd.fx('goalStep', e.got); break; case 'goalDone': this.pop = 1; Snd.fx('goalDone'); buzz('goalDone'); break;
      case 'gift': this.pop = 1; this.punch = 0.6; Snd.fx('gift'); buzz('gift'); if ((S.met.gift || 0) < 3) { S.met.gift = (S.met.gift || 0) + 1; this.say('A gift', 'Open it after the run'); } break;
      case 'find': this.pop = 1; this.punch = 1; this.slow = 0.12; this.found(e.id); Snd.fx('treasure'); buzz('treasure'); this.say(FINDS.find(f => f.id === e.id).name, 'A hidden treasure'); break;
      case 'king': this.shake = Math.max(this.shake, 0.6); Snd.fx('king'); buzz('king'); this.say('The king', (S.met.king || 0) < 3 ? 'Make shadows crash into him' : ''); S.met.king = (S.met.king || 0) + 1; break;
      case 'kingSpit': Snd.fx('kingSpit', side(e)); break; case 'kingHit': this.shake = Math.max(this.shake, 0.6); this.slow = Math.max(this.slow, 0.07); this.pop = 1; Snd.fx('kingHit', e.hp); buzz('kingHit'); break;
      case 'kingDown': this.shake = 1; this.slow = 0.22; this.pop = 1; this.punch = 1; Snd.fx('kingDown'); buzz('kingDown'); this.say('The king is down', ''); break;
      case 'mine': this.shake = Math.max(this.shake, 0.35); Snd.fx('mine', side(e)); buzz('mine'); break; case 'gust': Snd.fx('gust', side(e)); buzz('gust'); break; case 'full_belly': if (e.n > 2) { Snd.fx('burp', e.n); buzz('burp'); } break;
      case 'full': this.pop = 1; Snd.fx('ready', e.pal); buzz('ready'); break;
      case 'power': this.pop = 1; this.punch = 1; this.shake = Math.max(this.shake, { stone: 0.8, angry: 0.9 }[e.pal] || 0.3); this.slow = e.pal === 'stone' || e.pal === 'angry' ? 0.1 : 0.05; Snd.fx('power', e.pal); buzz(e.pal); break;
      case 'powerEnd': Snd.fx('powerEnd', e.pal); break;
      case 'got': this.pop = 1; this.punch = 0.6; Snd.fx(e.tool === 'shield' ? 'guard' : 'magnet'); buzz(e.tool === 'shield' ? 'shield' : 'boost'); if ((S.met[e.tool] || 0) < 3) { S.met[e.tool] = (S.met[e.tool] || 0) + 1; this.say(TOOLS[e.tool].name, ''); } break;
      case 'good': this.pop = 1; if (g.les.n !== 2) Snd.fx('pop', { how: 'gold', n: e.n }); buzz('chain'); break;
      case 'learned': Snd.fx('star', 5); buzz('big'); if (g.les.n !== 2) { this.base = (this.base + 1) % COLS.length; this.flood(e.x, e.y, null); } break;
      case 'oops': this.shake = 0.8; Snd.fx('saved'); buzz('hit'); break;
      case 'ready': { const n = S.taught ? 0 : 9; S.school = true; keep(); this.start(g.p.x, g.p.y, { at: g.p, coins: n }); this.justStarted = false; this.say('Go!', 'Now it is real'); return; }
      case 'through': this.pop = Math.min(1, this.pop + 0.4); Snd.fx('through'); buzz('tick'); break;
      case 'warn': Snd.fx('warn'); break;
      case 'boom': this.shake = Math.max(this.shake, 0.45); Snd.fx('boom', side(e)); buzz('soft'); break;
      case 'fan': Snd.fx('fan'); break; case 'wave': Snd.fx('wave', e.n); break; case 'offer': if (S.fresh && S.fresh !== g.first) { S.fresh = null; keep(); } Snd.fx('offer'); break;
      case 'orb': { const k = e.orb, n = (S.use[k] || 0) + (g.used[k] || 0); this.pop = 1; this.punch = 1; this.slow = 0.1; this.say(ORBS[k].name, n <= 2 ? ORBS[k].say : ''); Snd.fx('orb', k); if (e.both) Snd.fx('both'); buzz('boost'); this.flood(e.x, e.y, k, 0.7); break; }
      case 'orbEnd': { const left = Object.keys(g.on).filter(k => g.on[k] > 0); Snd.fx('orbEnd', e.orb); buzz('soft'); if (key === e.orb || !left.length) this.flood(g.p.x, g.p.y, left.length ? left[left.length - 1] : null, 0.6); break; }
      case 'pop': this.pop = Math.min(1, this.pop + 0.3); this.chain = e.n; if (e.how === 'big' || e.how === 'rush') this.shake = Math.max(this.shake, 0.22); if (e.how === 'big' || e.how === 'scare') { Snd.fx('bite', { pal: e.pal, n: e.n }); buzz('bite'); } else if (e.how === 'moons' || e.how === 'crowd') { Snd.fx('bonk', { how: e.how, n: e.n }); buzz('tick'); } else { Snd.fx('pop', { how: e.how, n: e.n }); buzz(e.how === 'rush' ? 'soft' : 'tick'); } break;
      case 'saved': this.shake = 1; this.say('Saved', ''); Snd.fx('saved'); buzz('saved'); break;
      case 'over': this.finish(); { const b = g.by || {}; this.hit = { k: b.gw ? 'wall' : b.R ? 'blast' : 'dart', kind: b.kind, maw: b.maw, a: Number.isFinite(b.a) ? b.a : Math.PI / 2, r: b.r || 9, x: b.x === undefined ? e.x : b.x, y: b.y === undefined ? e.y : b.y, gap: b.gap, gw: b.gw, R: b.R, px: e.x, py: e.y, uni: key, pal: g.pal, form: g.grown, col: this.col(), was: this.best0 }; for (const k of ['darts', 'walls', 'booms']) g[k] = g[k].filter(o => o !== b); }
        this.running = false; this.endT = 0; this.hold = calm ? 0 : 0.24; this.shake = 1.5; this.ink = { x: e.x, y: e.y }; this.word = null; drag = null; Snd.fx('hit'); buzz('hit'); UI.go('over'); break;
    } }
    if (!g.over && !this.beat && this.best0 > 60 && g.score > this.best0) { this.beat = true; this.say('New best', ''); Uni.fx({ k: 'best', x: g.p.x, y: g.p.y }, g, this.now()); this.punch = 1; Snd.fx('best'); buzz('best'); }
  },

  step(dt) {
    V.t += dt; this.no = Math.max(0, (this.no || 0) - dt); if (UI.screen === 'over') { if (this.hold > 0) this.hold -= dt; else this.endT += dt; } this.shake = Math.max(0, this.shake - dt * 2.6); this.pop = Math.max(0, this.pop - dt * 3.2); this.punch = Math.max(0, this.punch - dt * 3.5); this.born = Math.min(1, this.born + dt * 3.5); if (this.word && this.running) this.word.t += dt;
    if (this.running && this.g) { let d = dt; if (this.slow > 0) { this.slow -= dt; d *= 0.3; } const n = Math.ceil(d / 0.009); const left = Math.max(0, ...Object.values(this.g.on)); for (let i = 0; i < n && !this.g.over; i++) this.g.step(d / n); this.events(); const now = Math.max(0, ...Object.values(this.g.on)); if (now > 0 && now < 1.2 && Math.floor(left / 0.4) !== Math.floor(now / 0.4)) { Snd.fx('count', 1); buzz('tick'); } }
    const g = this.g, scene = UI.screen === 'play' && g ? 'play' : UI.screen === 'pause' ? 'pause' : UI.screen === 'over' ? 'over' : 'menu';
    Snd.tick({ scene, heat: g ? clamp((g.lvl - 1 + g.prog) / 7, 0, 1) : 0, mult: g && g.wave ? clamp(1 + g.lvl, 1, 9) : 1, uni: scene === 'play' || scene === 'pause' ? this.now() : null, breath: !!(g && g.wave && g.wave.breath), rest: !!(g && g.wave && g.wave.rest), level: g && scene !== 'menu' ? g.lvl : undefined, prog: g ? g.prog : 0, boss: g && scene === 'play' ? (q => q ? 1 - q.hp / q.hpMax : undefined)(g.darts.find(d => d.kind === 'king' && !d.gone)) : undefined, danger: g && scene === 'play' ? g.fear : 0 });
  },

  draw(dt) {
    X.setTransform(V.D, 0, 0, V.D, 0, 0); X.globalAlpha = 1; const g = this.g, far = (x, y) => Math.hypot(Math.max(x, V.W - x), Math.max(y, V.H - y)) + 10, over = UI.screen === 'over', live = this.running && !g.over ? dt : 0;
    const cam = over ? UI.cam(this.endT) : null; if (cam && (this.endT > 0.4 || calm)) { X.fillStyle = cam.bg; X.fillRect(0, 0, V.W, V.H); UI.draw(dt); return; }
    X.save(); if (cam) { X.translate(cam.x, cam.y); X.scale(cam.s, cam.s); X.translate(-cam.px, -cam.py); } // the camera jumps close to what hit you
    const blow = over && this.hold > 0; if (g && (!over || blow)) { const q = calm ? 0 : this.shake * this.shake * 12, z = calm ? 1 : 1 + 0.035 * this.punch * this.punch; X.translate(Math.sin(V.t * 97) * q, Math.cos(V.t * 83) * q); X.translate(V.W / 2, V.H / 2); X.scale(z, z); X.translate(-V.W / 2, -V.H / 2); if (blow) { const k = 1.12 - 0.12 * this.hold / 0.24; X.translate(this.hit.px, this.hit.py); X.scale(k, k); X.translate(-this.hit.px, -this.hit.py); } }
    // the universe you are in, and the ones that are spreading over it
    if (q0(this)) { X.fillStyle = this.shown || this.col(); X.fillRect(-20, -20, V.W + 40, V.H + 40); } Uni.back(this.uni, this.shown || this.col(), V.t, g);
    if (blow && this.hold > 0.17) { X.fillStyle = WHITE; X.fillRect(-40, -40, V.W + 80, V.H + 80); X.fillStyle = Uni.look(this.uni).bg || this.col(); disc(this.hit.px, this.hit.py, 74); } // one white frame, black danger on it
    for (const w of this.wash) { if (this.running || !g || over) w.t += dt; const r = far(w.x, w.y) * ease(w.t / w.d); if (r <= 0) continue; X.save(); X.beginPath(); X.arc(w.x, w.y, r, 0, TAU); X.clip(); Uni.back(w.to, w.col, V.t, g); X.restore(); } while (this.wash.length && this.wash[0].t >= this.wash[0].d) this.settle(this.wash.shift());
    if (g && UI.screen !== 'home') {
      const key = this.now(), L = Uni.look(key), st = { pop: this.pop, born: this.born, dt: live, beat: this.beat };
      if (g.les) UI.lesson(g, dt, L);
      Uni.under(g, key, V.t, live); if (!over) { if (UI.screen !== 'pause') this.caption(L); for (const o of g.tools) Uni.tool(o, V.t); for (const o of g.orbs) Uni.orb(o, V.t); Uni.mate(g, V.t, live); } Uni.danger(g, key, V.t, L, null); if (!over || blow) { Uni.you(g, key, V.t, L, st); Uni.over(g, key, V.t, live); }
    }
    X.restore(); if (g && !g.les && !over && UI.screen === 'play') { const key = this.now(); Uni.hud(g, Uni.look(key), { pop: this.pop, dt: live, beat: this.beat }); } // the score, above everything, and it does not shake
    if (cam) { const k = clamp((this.endT - 0.1) / 0.26, 0, 1); if (k > 0) { X.fillStyle = cam.bg; disc(cam.x, cam.y, far(cam.x, cam.y) * k * k); } } // the field goes, its colour stays
    UI.draw(dt);
  },

  /** The name of a new universe, painted under all danger. */
  caption(L) { if (!this.word) return; const w = this.word; const hold = w.long ? 3 : w.sub ? 2.1 : 1.2, a = clamp((hold - w.t) * 4, 0, 1), k = spring(w.t * 3.6), p = fit(w.s, V.W * 0.16, V.W * 0.8), y = Math.max(V.top + 118, V.H * 0.17); X.save(); X.translate(V.W / 2, y); X.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); text(w.s, 0, 0, p, L.ink || WHITE, a); X.restore(); if (w.sub) text(w.sub, V.W / 2, y + p * 0.5 + 22, fit(w.sub, 15, V.W - 40), L.ink || WHITE, a * ease(w.t * 4)); if (w.t > hold) this.word = null; },

  /** A poster of the run for the share sheet. */
  share() {
    if (!this.canShare() || !this.result) return; const W = 1080, H = 1350, k = 412 / W; let png = ''; // the big canvas is borrowed for a moment, then everything is put back before it is shown
    try { cv.width = W; cv.height = H; Object.assign(V, { W: W * k, H: H * k, D: 1 / k, top: 0, bottom: 0 }); UI.poster(V.W, V.H, V.D); png = cv.toDataURL('image/png').split(',')[1]; } finally { resize(); this.draw(0); }
    try { Native.share(png, 'Drift: ' + this.result.score); } catch (e) {}
  },
};
const side = e => e.x / V.W * 2 - 1; // where it is heard, -1 left to 1 right
const q0 = g => g.shake > 0 || g.punch > 0;

// ---------- the finger: one to one, from anywhere on the screen ----------
let drag = null, uiTouch = null;
/* A double tap (two short touches) sets off your power. While one finger drags, a tap of a second finger does it too. A finger that only takes a new grip never does. */
let second = null; // a short, still touch of another finger
const tap = { t: -9, x: 0, y: 0, at: 0, far: 0 }, playing = () => UI.screen === 'play' && Game.running && Game.g;
const power = () => { if (playing()) { if (!Game.g.use()) { if (Game.g.act <= 0) Game.no = 0.3; } } };
cv.addEventListener('pointerdown', e => { Snd.start(); const x = e.clientX, y = e.clientY, now = performance.now() / 1000; if (drag && drag.id !== e.pointerId) { second = { id: e.pointerId, x, y, at: now }; return; } if (drag || uiTouch !== null) return; try { cv.setPointerCapture(e.pointerId); } catch (_) {} Game.justStarted = false; const used = UI.down(x, y); if (Game.justStarted) { drag = { id: e.pointerId, x, y }; Game.justStarted = false; tap.t = -9; } else if (used) uiTouch = e.pointerId; else if (UI.counting || (UI.screen === 'play' && Game.running)) { drag = { id: e.pointerId, x, y }; if (now - tap.t < 0.3 && Math.hypot(x - tap.x, y - tap.y) < 90) { tap.t = -9; power(); } tap.at = now; tap.far = 0; } });
cv.addEventListener('pointermove', e => { const x = e.clientX, y = e.clientY; if (drag && drag.id === e.pointerId) { if (Game.running && Game.g) Game.g.move(x - drag.x, y - drag.y); tap.far += Math.hypot(x - drag.x, y - drag.y); drag.x = x; drag.y = y; } else if (uiTouch === e.pointerId) UI.move(x, y); });
const lift = e => { if (second && second.id === e.pointerId) { const q = second; second = null; if (e.type === 'pointerup' && performance.now() / 1000 - q.at < 0.24 && Math.hypot(e.clientX - q.x, e.clientY - q.y) < 14) power(); return; } if (drag && drag.id === e.pointerId) { drag = null; const now = performance.now() / 1000; if (now - tap.at < 0.22 && tap.far < 16) { tap.t = now; tap.x = e.clientX; tap.y = e.clientY; } else tap.t = -9; } else if (uiTouch === e.pointerId) { uiTouch = null; if (e.type === 'pointercancel') UI.up(-999, -999); else UI.up(e.clientX, e.clientY); } }; cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
document.addEventListener('visibilitychange', () => { last = 0; drag = null; uiTouch = null; if (document.hidden) { if (UI.screen === 'play') Game.pause(); Snd.suspend(); } else Snd.resume(); });
window.onBack = () => UI.back();

// ---------- the loop ----------
function resize() { V.W = innerWidth; V.H = innerHeight; V.D = Math.min(devicePixelRatio || 1, 2.5) * V.Q; cv.width = Math.round(V.W * V.D); cv.height = Math.round(V.H * V.D); const s = getComputedStyle(document.getElementById('w')); V.top = parseFloat(s.paddingTop) || 0; V.bottom = parseFloat(s.paddingBottom) || 0; const g = Game.g; if (g) { g.W = V.W; g.H = V.H; g.move(0, 0); for (const o of [...g.orbs, ...g.stars, ...g.tools]) { o.x = clamp(o.x, 40, V.W - 40); o.y = clamp(o.y, 110, V.H - 60); } } }
let last = 0, sdt = 1 / 60, late = 0, frames = 0;
function frame(now) { requestAnimationFrame(frame); // asked for first: one bad frame must never stop the game
  const raw = last ? clamp((now - last) / 1000, 0, 0.034) : 1 / 60; last = now; sdt += (raw - sdt) * (Math.abs(raw - sdt) > 0.006 ? 1 : 0.12); Game.step(sdt); Game.draw(sdt); // steady steps, so motion never stutters
  if (++frames > 120) { late = late * 0.98 + (raw > 0.0205 ? 0.02 : 0); if (late > 0.55 && V.Q > 0.6) { V.Q *= 0.82; late = 0; frames = 0; resize(); } } // too slow for this phone: fewer pixels
}
resize(); addEventListener('resize', resize); Game.shown = Game.col(); window.__d = { Game, UI, S, V, Snd, Uni, keep, Drift, ORBS, KEYS };
if (!window.__shots) (document.fonts ? document.fonts.load('700 40px Unb').catch(() => 0) : Promise.resolve()).then(() => { UI.go('home'); requestAnimationFrame(frame); }); else UI.go('home');
