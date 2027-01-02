"use strict";
/* THE LADDER (1 January 2027, the owner: "if something is not happening with Dot, it will happen with the next character, and hard levels need the best ones"). Rules only, no drawing (their looks: at_ladder.js).
   Each character has a number, 1 to 10, in the order of their prices. It can do all that the ones before it can, and ONE thing more (LADDER). What you touch yourself while your power works always breaks: nothing can hurt you then, for everybody.
   Shells: a hunter in a hard shell, slower than the others. A crash or a boost takes the shell off, the next one breaks him. A power under number 5 only knocks him away (into the others, if you aim), from 5 on it goes right through.
   It lies on top of game.js, moves.js and journey.js, and hangs itself round the methods of Drift. Whatever breaks a shadow calls kill, wreck or smack, so a new boost needs to know nothing about shells. */
(D => {
  const { Drift, PKEYS, POWERS, MODES } = D, P = Drift.prototype;
  const { kill, smack, wreck, hunt, around, element, think, toss, shot, startWave, use } = P;

  /* say: what is new with this one. time, reach, ring: how much longer and further its power works, and how much sooner it is ready, than what is written in POWERS and SOON. They are measured: node bots.js 200 ladder */
  const LADDER = D.LADDER, one = PKEYS.reduce((o, k, i) => (o[k] = { n: i + 1, ...LADDER[k] }, o), {});
  for (const k of PKEYS) { const { time, reach } = POWERS[k], q = one[k]; POWERS[k].time = l => time(l) * (q.time || 1); POWERS[k].reach = b => reach(b) * (q.reach || 1); }
  const SLOW = 0.82, SKIN = Drift.SKIN = 2.2; /* how fast a shell is; seconds the skin of Slime stays */

  Object.assign(P, {
    /* Your number, 1 to 10. */
    rank() { return one[this.pal] ? one[this.pal].n : 1; },
    /* May your power break this from afar? */
    able(o) { const n = this.rank(); return o.gw !== undefined ? n > 3 : o.kind === 'seed' || o.kind === 'heavy' ? n > 2 : !o.kind && o.R !== undefined && o.T !== undefined ? n > 1 : true; },
    /* Do you stand in it yourself? */
    inIt(o) { const { p } = this; return o.gw !== undefined ? Math.abs(o.y - p.y) < 16 : Math.hypot(o.x - p.x, o.y - p.y) < (o.R !== undefined && !o.kind ? o.done ? o.R + 8 : 30 : (o.r || 8) + 22); },
    /* The shell flies off in two halves. He tumbles away, and for a moment he cannot hunt. */
    unshell(o, a = Math.atan2(o.y - this.p.y, o.x - this.p.x), mute = false) {
      o.shell = 0; this.did.shell = (this.did.shell || 0) + 1; this.add(4); this.warm(0.06); this.stars.push({ x: o.x, y: o.y, t: -0.12, fly: 1, v: 40 }); this.ev.push({ k: 'shell', x: o.x, y: o.y, a, r: o.r, king: o.kind === 'king' ? 1 : 0 }); if (o.kind === 'king') return;
      o.r = 9; if (o.r0) o.r0 = 9; o.s /= SLOW; o.bare = this.t; if (mute || this.safe) return; /* in Rush, Big and the like you smash right through */ o.spare = this.t + 0.24; o.stun = o.gold = 0; o.stuck = o.lick = null; o.aimed = false; o.h = 'hunt'; o.hT = Math.min(o.hT, Math.max(0, o.hD - 1.8)); this.reel(o, a, 330, 0.62, 1); },
    /* He flies back in the direction a and turns round once (spin), then he has himself in hand again. Until then he is yours: what he hits crashes. */
    reel(o, a, v, T, spin) { o.reel = o.reelT = T; o.spun = spin * (Math.random() < 0.5 ? -1 : 1) * 6.2832; o.vx = Math.cos(a) * v; o.vy = Math.sin(a) * v; o.slung = this.t + T; },
    /* Too hard for your power: it only throws him back. */
    pushOff(o) { if (o.knockT > this.t) return; const a = Math.atan2(o.y - this.p.y, o.x - this.p.x); o.knockT = this.t + 0.4; o.stun = o.gold = 0; o.stuck = o.lick = null; o.aimed = false; o.h = 'hunt'; this.reel(o, a, 430, 0.55, 0); this.ev.push({ k: 'clack', x: o.x - Math.cos(a) * o.r, y: o.y - Math.sin(a) * o.r, a }); },
    kill(o, how, ...more) {
      if (o.gone) return; const pal = how === 'pal';
      if (pal && !this.able(o) && !this.inIt(o)) return;
      if (o.kind !== 'king') { if (o.shell) { if (pal && this.rank() < 5) { this.pushOff(o); return; } this.unshell(o, undefined, pal || how === 'hole'); if (!pal && how !== 'hole') return; } else if (!pal && o.spare > this.t) return; }
      if (pal && o.seg && this.rank() > 8 && this.long && this.long.h === 'hunt' && this.long.t > 0.8) { this.bitten(o); return; }
      kill.call(this, o, how, ...more); if (!o.gone || !pal) return;
      if (this.rank() > 6) for (let i = this.pal === 'gilt' ? 1 : 0; i < 2 && this.stars.length < 60; i++) this.stars.push({ x: (o.gw !== undefined ? this.p.x : o.x) + 16 * i - 8, y: o.y - 8 * i, t: 0.1, fly: 1, v: 50 - 20 * i }); /* two coins for everything it breaks */ },
    /* From Mercury on a power bursts the whole Long One, where it hits it. */
    bitten(d) { const L = this.long, S = L.segs, i = Math.max(0, S.indexOf(d)); L.h = 'burst'; L.t = L.at = 0; L.i = 0; L.pops = S.length; L.next = [...S.slice(i), ...S.slice(0, i).reverse()]; for (const q of S) q.done_ = 1; this.grace = Math.max(this.grace, 1.6); this.ev.push({ k: 'loop', x: d.x, y: d.y, n: S.length }); },
    /* The king may come in a shell too, later on. From Iron on a power hits him and the gunner twice as hard. */
    smack(k, how) {
      if (k.gone || k.hurt > 0) return; const pal = how === 'pal', n = this.rank(); if (k.shell) { if (pal && n < 5) { k.hurt = 0.4; this.ev.push({ k: 'clack', x: k.x, y: k.y, a: Math.atan2(k.y - this.p.y, k.x - this.p.x) }); return; } this.unshell(k); if (!pal) { k.hurt = 0.55; return; } }
      if (pal && n > 7 && k.hp > 1) { k.hp--; k.hard = this.t; } smack.call(this, k, how); },
    /* Two meet: a shell only loses its shell, and bounces off. */
    wreck(x, y, a, ...all) { const hard = all.filter(d => d.shell && d.kind !== 'king'), from = all.slice(); wreck.call(this, x, y, a, ...all.filter(d => !hard.includes(d))); for (const d of hard) { const o = from.find(q => q !== d), b = o && Math.hypot(d.x - o.x, d.y - o.y) > 1 ? Math.atan2(d.y - o.y, d.x - o.x) : a + Math.PI; this.unshell(d, b); } },
    /* What still spins from its shell cannot be thrown by Big or Swing: it is thrown with the next touch. */
    toss(d) { if (!d.shell) toss.call(this, d); },
    shot(x, y, a, r, v, how) { if (how === 'swing' && this.darts.some(d => (d.shell || d.spare > this.t) && d.x === x && d.y === y)) return; shot.call(this, x, y, a, r, v, how); },
    around(R, only) { return around.call(this, R, only).filter(o => this.able(o)); },
    /* ---- where they come from ---- */
    /* How many of the hunters wear a shell now: none for a new player, none in the first chapters. A place that asks for a higher number has more of them, and sooner. */
    shells() { if (this.novice || this.les || this.demo) return 0; const want = D.WISH[this.place] || 1, from = (this.M === MODES.hard ? 3 : this.M === MODES.easy ? 7 : 5) - (want > 5 ? 1 : 0), l = this.lvl - from; return l < 0 ? 0 : Math.min(0.5, (0.2 + 0.06 * l) * (1 + 0.08 * (want - 1))); },
    hunt(kind, x, y, more) {
      const d = hunt.call(this, kind, x, y, more); if (kind !== 'chase' || more && (more.pair || more.kin || more.shell === 0)) return d; const c = more && more.shell ? 1 : this.shells(); if (!c) return d;
      if (!(more && more.shell)) { let n = 0; for (const o of this.darts) if (o.shell) n++; if (n > Math.min(2, (this.lvl - 3) / 4) || Math.random() > c) return d; }
      d.shell = 1; d.r = 12.5; d.s *= SLOW; d.vx *= SLOW; d.vy *= SLOW; d.w *= 0.9; if (!(more && more.shell)) this.ev.push({ k: 'hard', x: d.x, y: d.y }); return d; },
    startWave(...a) { startWave.apply(this, a); if (this.lvl >= 8 && !this.demo && this.wave.kind === 'king') for (const d of this.darts) if (d.kind === 'king' && !d.boss && !d.gone && d.hp === d.hpMax) d.shell = 1; },
    think(d, d_) { if (!(d.reel > 0)) { think.call(this, d, d_); return; } const u = d.reel / d.reelT, k = Math.exp(-4.2 * d_); d.reel -= d_; const w = Math.max(0, d.reel / d.reelT); d.a += (d.spun || 0) * (u * u - w * w); d.vx *= k; d.vy *= k; },
    /* ---- while a power works, and after it ---- */
    use() { const ok = use.call(this); if (ok) this.skin = 0; return ok; },
    element(dt) {
      const n = this.rank(), on = this.act > 0; if (on && n > 4) for (const d of this.darts) if (d.shell && !d.gone && d.kind !== 'king' && (d.stuck || d.lick || d.gold > 0)) this.unshell(d, undefined, true);
      if (on && n > 8) for (const q of this.perils) if (!q.gone && !q.great && q.kind !== 'tide' && q.kind !== 'comet' && !q.split && q.y > 0 && this.far(q, this.p.x, this.p.y) < this.reach * 0.6) this.kill(q, 'pal', 8);
      const pw = this.pw; if (!on && !this.les && !this.demo) this.pw = Math.min(1, pw + dt * 0.1 * ((one[this.pal] || {}).ring || 0)); element.call(this, dt); if (this.skin > 0) this.skin = Math.max(0, this.skin - dt);
      if (on && !(this.act > 0)) { if (n > 5) { this.skin = SKIN; this.ev.push({ k: 'skinOn', x: this.p.x, y: this.p.y }); } if (n > 9) this.pw = Math.max(this.pw, 1 / 3); } },
    /* Something hits you, and your skin takes it. */
    skinOff() { if (!(this.skin > 0)) return false; const { p } = this; this.skin = 0; this.grace = Math.max(this.grace, 1); this.blow(p.x, p.y, 74, 'shield', 0, true); this.ev.push({ k: 'skin', x: p.x, y: p.y }); return true; },
  });
})(typeof module === 'undefined' ? { Drift, PKEYS, POWERS, MODES, LADDER, WISH } : require('./game.js'));
