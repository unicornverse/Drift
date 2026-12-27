"use strict";
/* Shared by every file: the screen, small drawing helpers, what is saved. */
const cv = document.getElementById('c'); let X = cv.getContext('2d', { alpha: false }); // X is let: sprite() lends it to a small canvas for a moment
const INK = '#0c0c10', WHITE = '#ffffff', TAU = 6.283185307, COLS = ['#f4452a', '#4a66ff', '#ee8a00', '#ea4381', '#0c9f78', '#8b55f2', '#0a8fcb'];
const V = { W: 0, H: 0, D: 1, P: 1, Q: 1, top: 0, bottom: 0, t: 0 }; // size in points, pixels a point on the screen, pixels a point in the kept pictures (it stays when the screen gets fewer), quality, safe edges, seconds since start
const lerp = (a, b, k) => a + (b - a) * k, ease = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const spring = k => { k = clamp(k, 0, 1); return 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2); }; // 0..1 with a small overshoot
const hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const rgb = c => c[0] === '#' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : c.match(/[\d.]+/g).slice(0, 3).map(Number);
const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k))})`; };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const disc = (x, y, r) => { X.beginPath(); X.arc(x, y, Math.max(0, r), 0, TAU); X.fill(); };
const ring = (x, y, r, w, a = 0, b = TAU) => { X.lineWidth = w; X.beginPath(); X.arc(x, y, Math.max(0, r), a, b); X.stroke(); };
const pillPath = (x, y, w, h, r = h / 2) => { X.beginPath(); X.roundRect(x - w / 2, y - h / 2, w, h, r); }; // centred on x, y
const face = px => `700 ${px}px Unb, system-ui, sans-serif`;
function text(s, x, y, px, color, a = 1, align = 'center') { if (a <= 0.004) return; const g = X.globalAlpha; X.globalAlpha = g * Math.min(1, a); X.fillStyle = color; X.font = face(px); X.textAlign = align; X.textBaseline = 'middle'; X.fillText(s, x, y); X.globalAlpha = g; }
const fit = (s, px, max) => { X.font = face(px); const w = X.measureText(s).width; return w > max ? px * max / w : px; }; // the size at which s is not wider than max
function star(x, y, r, rot = 0) { X.save(); X.translate(x, y); X.rotate(rot); X.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, b = a + Math.PI / 4, c = a + Math.PI / 2; if (!i) X.moveTo(r, 0); X.quadraticCurveTo(Math.cos(b) * r * 0.16, Math.sin(b) * r * 0.16, Math.cos(c) * r, Math.sin(c) * r); } X.fill(); X.restore(); }

/* Drawing once and stamping many times is what keeps this smooth on a phone. sprite: a picture w x h points, its middle at 0, 0, made by paint() with the same helpers as everything else (they all draw on X), kept while it is in use (see tidy).
   key must hold everything that changes the picture. q: sharpness, above 1 if it will be shown larger. stamp: puts it on the screen, turned and stretched. */
const SPR = new Map();
function sprite(key, w, h, paint, q = 1) {
  const D = V.P * q, id = key + '@' + D.toFixed(2); let s = SPR.get(id); if (s) { s.at = V.t; return s; }
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w * D)); c.height = Math.max(1, Math.ceil(h * D)); const old = X; X = c.getContext('2d'); X.setTransform(D, 0, 0, D, c.width / 2, c.height / 2); X.lineJoin = X.lineCap = 'round';
  try { paint(); } finally { X = old; } s = { c, w: c.width / D, h: c.height / D, at: V.t }; SPR.set(id, s); if (SPR.size > 320) tidy(); return s;
}
/* Lets go of the pictures that were not seen for the longest time, never of one that is in use. */
function tidy() { const A = [...SPR].filter(q => V.t - q[1].at > 1).sort((a, b) => a[1].at - b[1].at); for (let i = 0; i < Math.min(60, A.length); i++) SPR.delete(A[i][0]); }
function stamp(s, x, y, a = 0, sx = 1, sy = sx) { if (!a && sx === 1 && sy === 1) { X.drawImage(s.c, x - s.w / 2, y - s.h / 2, s.w, s.h); return; } X.save(); X.translate(x, y); if (a) X.rotate(a); X.scale(sx, sy); X.drawImage(s.c, -s.w / 2, -s.h / 2, s.w, s.h); X.restore(); }

const store = { get(k, d) { try { const v = localStorage.getItem('drift.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('drift.' + k, JSON.stringify(v)); } catch (e) {} } };
/* Everything that is kept between visits. */
const S = Object.assign({ runs: 0, orbs: 0, use: {}, fresh: null, coins: 0, pals: [], pal: 'dot', up: {}, gifts: 0, hearts: 0, armour: 0, finds: {}, sets: {}, place: 'field', met: {}, lvl: {}, mode: 'medium', music: true, sound: true, buzz: true, scores: { easy: [], medium: [], hard: [] }, taught: false }, (() => {
  const v = store.get('full', null); if (v) return v; const u = store.get('uni', null) || {}, best = Math.max(store.get('best', 0), (store.get('me', {}) || {}).best || 0, u.best || 0); // bring the best score and orbs from older versions
  return best || u.orbs ? { runs: u.runs || 1, orbs: u.orbs || 0, use: u.use || {}, scores: { easy: [], medium: best ? [{ s: best, d: 0 }] : [], hard: [] }, taught: true } : {}; })());
{ // a damaged save must never stop the game: every field goes back to something sensible
  const num = v => Number.isFinite(v) && v >= 0 ? v : 0, obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}; S.runs = num(S.runs); S.orbs = num(S.orbs); if (!['easy', 'medium', 'hard'].includes(S.mode)) S.mode = 'medium';
  const u = obj(S.use), sc = obj(S.scores); S.use = {}; for (const k in u) if (num(u[k])) S.use[k] = u[k]; S.scores = {}; for (const m of ['easy', 'medium', 'hard']) S.scores[m] = (Array.isArray(sc[m]) ? sc[m] : []).filter(e => e && num(e.s)).map(e => ({ s: e.s, d: num(e.d), ...(e.again ? { again: 1 } : {}) })).sort((a, b) => b.s - a.s).slice(0, 10);
  for (const k of ['music', 'sound', 'buzz']) S[k] = S[k] !== false; S.taught = !!S.taught; S.school = S.school === undefined ? S.taught : !!S.school; S.coins = Math.floor(num(S.coins)); S.pals = Array.isArray(S.pals) ? S.pals : []; S.met = obj(S.met); S.gifts = Math.floor(num(S.gifts)); S.hearts = Math.floor(num(S.hearts)); S.armour = Math.floor(num(S.armour)); S.finds = obj(S.finds); S.sets = obj(S.sets); { const l = obj(S.lvl); S.lvl = {}; for (const m of ['easy', 'medium', 'hard']) S.lvl[m] = Math.floor(num(l[m])); } /* the highest level reached in each mode */ delete S.quest; S.places = Array.isArray(S.places) ? S.places : []; S.magnet = Math.min(4, Math.floor(num(S.magnet))); if (typeof S.fresh !== 'string') S.fresh = null;
}
/* A score as it is always written: one line, a space between thousands. */
const points = n => String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/g, ',');
const keep = () => store.set('full', S), bestOf = m => (S.scores[m][0] || { s: 0 }).s;
/* What the hand feels: the words are the same as in Haptics.kt. In a browser only a rough copy: the stronger one wins, small ones at most every 45 ms. */
const FEEL = { tick: 7, ui: 6, coin: 6, near: 9, lock: [6, 55, 8], arm: [10, 60, 12, 45, 14], leap: 14, soft: 20, chain: 13, crash: [20, 40, 8], ready: [8, 65, 11], maw: [20, 60, 30, 60, 20], boost: 34, shield: [16, 20, 20], dot: [24, 30, 12], fire: [26, 22, 10, 26, 9, 34, 8], water: [30, 20, 40, 20, 20], stone: [38, 60, 34], gilt: [7, 32, 7, 32, 8, 32, 8, 36, 16], big: [18, 30, 20, 30, 34], best: [12, 80, 14, 80, 30], saved: [32, 36, 40], hit: [38, 34, 70, 20, 40, 40, 20], step: 9, shot: 9, laugh: [9, 50, 9, 50, 8], bounce: [12, 18, 6], dash: [16, 40, 8], land: [16, 14, 10], level: [14, 115, 24], levelUp: [14, 180, 16, 178, 44], grow: [12, 40, 18, 34, 24, 30, 30], buy: [8, 45, 8, 60, 20], ice: [20, 24, 7, 20, 7, 26, 6, 34, 6], slime: [26, 60, 12, 40, 24], wood: [16, 36, 8, 36, 8, 36, 9, 36, 11], happy: [9, 50, 10, 50, 9, 50, 16], iron: [28, 26, 12], angry: [10, 20, 14, 14, 46, 30, 16], steam: [8, 50, 12, 50, 8], sad: [30, 30, 20, 40, 12], scared: [10, 24, 7, 24, 7, 24, 7, 24, 6], mercury: [16, 50, 16], diamond: [18, 30, 6, 30, 6, 30, 6, 30, 6, 30, 6], bite: [8, 34, 12], burp: [14, 20, 18], mine: [20, 20, 10], gust: [10, 16, 10], gift: [8, 70, 12], goalDone: [9, 66, 10, 65, 28], giftOpen: [24, 26, 8], giftTap: 12, giftShake: [7, 63, 7, 58, 8, 52, 9], giftHop: 12, reveal1: 10, reveal2: [9, 81, 10, 80, 24], reveal3: [10, 340, 7, 68, 7, 68, 8, 67, 8, 67, 9, 66, 46], fly: 7, bubble: 7, soap: 9, gulp: [10, 45, 20], holeOut: [12, 78, 9, 100, 16], dbl: [46, 30, 12, 50, 14], dblEnd: [16, 90, 10], closing: [20, 180, 16], nearer: [9, 41, 18], hopOut: 9, hopIn: [15, 60, 7], poke: 9, treasure: [8, 52, 8, 52, 7, 113, 7, 93, 8, 112, 10, 150, 24], set: [8, 121, 8, 121, 9, 121, 9, 121, 10, 121, 11, 248, 44], heart: [22, 178, 24], goOn: [12, 468, 24, 396, 32, 268, 28], king: [26, 334, 30, 330, 40, 60, 60, 60, 40], kingHit: [28, 20, 24], kingDown: [40, 20, 50, 20, 30, 260, 7, 58, 7, 58, 7, 58, 7, 58, 7, 113, 38] }, felt = { t: 0, end: 0, w: 0 };
const buzz = k => { if (!S.buzz) return; try { if (window.Native) { Native.buzz(k); return; } if (!navigator.vibrate) return; const f = FEEL[k] || FEEL.tick, w = [].concat(f).reduce((a, b) => a + b, 0), now = performance.now(); if (now < felt.end && w < felt.w || w < 10 && now - felt.t < 45) return; felt.t = now; felt.end = now + w; felt.w = w; navigator.vibrate(f); } catch (e) {} };
