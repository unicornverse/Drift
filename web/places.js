"use strict";
/* Seven places, drawn as flat layers. fam: the colours you meet while it is dangerous. The rest: how it looks when it is calm. */
const INK = '#0c0c10', WHITE = '#ffffff';
const PLACES = [
  { name: 'Dunes', kind: 'dune', fam: ['#f4452a', '#e23a5e', '#e8650c'], sky: '#ffd9a6', sun: '#f4452a', land: ['#f7b479', '#e98850', '#c4562f', '#7c2d1c'], text: '#7c2d1c', dusk: '#e8744f', root: 0 },
  { name: 'Sea', kind: 'sea', fam: ['#1673e6', '#0a8fb8', '#3a55e8'], sky: '#cdeee6', sun: '#ff7148', land: ['#77cfca', '#35a5b5', '#157590', '#0b3d5e'], text: '#0b3d5e', dusk: '#f2a48c', root: 3 },
  { name: 'Hills', kind: 'hill', fam: ['#0c9f78', '#4b9428', '#0f8a92'], sky: '#f6efc6', sun: '#f2a01a', land: ['#c6d68c', '#8bba69', '#4d8c57', '#1d5240'], text: '#1d5240', dusk: '#efb45e', root: -2 },
  { name: 'Peaks', kind: 'peak', fam: ['#ea4381', '#c2409f', '#ee5a58'], sky: '#ffd6d0', sun: '#f0567a', land: ['#e9a9b8', '#b76f9e', '#764582', '#3c2359'], text: '#3c2359', dusk: '#c878a8', root: 5 },
  { name: 'Woods', kind: 'wood', fam: ['#c2571a', '#a8432a', '#b97400'], sky: '#fbdfae', sun: '#e4572e', land: ['#dfae66', '#b0703c', '#6e402b', '#33201b'], text: '#33201b', dusk: '#d98a4e', root: -4 },
  { name: 'Snow', kind: 'snow', fam: ['#5b7fd6', '#3f8fc0', '#7a72d8'], sky: '#cfe1f4', sun: '#ff8a68', land: ['#f3f8fd', '#c8d9ed', '#92acd2', '#3c5587'], text: '#3c5587', dusk: '#e7b3b4', root: 7 },
  { name: 'Night', kind: 'night', fam: ['#6a45e6', '#8a3fd0', '#4a50dc'], sky: '#241e5c', sun: '#fff0c4', land: ['#41358f', '#2e256c', '#1f184d', '#120d30'], text: '#fff0c4', dusk: '#4a3a8c', root: -5 },
];
const mix = (a, b, k) => { const p = h => h[0] === '#' ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : h.match(/\d+/g).map(Number), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k))})`; };
const hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }, tri = x => { x -= Math.floor(x); return x < 0.5 ? x * 2 : 2 - x * 2; };
/** Height 0..1 of a layer (0 far .. 3 near) at u. */
function ridge(kind, k, u, t) {
  if (kind === 'dune') { const a = u * (3.4 + k * 0.5) + k * 2.2; return 0.5 + 0.5 * Math.sin(a + 0.65 * Math.sin(a)); }
  if (kind === 'sea') return 0.30 + 0.16 * Math.abs(Math.sin(u * (9 + k * 1.5) + k * 1.7 + t * (0.18 + 0.12 * k) * (k % 2 ? 1 : -1)));
  if (kind === 'peak') return k > 2 ? 0.35 + 0.3 * Math.sin(u * 3 + 1) : 0.12 + 0.95 * Math.pow(tri(u * (1.35 + k * 0.45) + 0.31 * k + 0.12), 1.15) + 0.14 * tri(u * 6.3 + k * 0.4);
  if (kind === 'snow') return 0.45 + 0.40 * Math.sin(u * (2.4 + k * 0.5) + k * 2.6 + 0.5);
  if (kind === 'night') return 0.45 + 0.42 * Math.sin(u * (3.0 + k * 0.4) + k * 1.9 + 2) + 0.08 * Math.sin(u * 9 + k);
  return 0.5 + 0.45 * Math.sin(u * (3.0 + k * 0.45) + k * 2.4) + 0.05 * Math.sin(u * 8);
}
/** The land in a box. rise(k): how far each layer is up, 0..1. lean: how the layers slide against each other. */
function land(c, P, x, y, w, h, t, lean = 0, rise = () => 1, paint = k => P.land[k]) {
  const base = [0.56, 0.655, 0.745, 0.835], amp = { dune: 0.10, sea: 0.09, hill: 0.10, peak: 0.24, wood: 0.08, snow: 0.09, night: 0.10 }[P.kind], step = Math.max(1.5, w / (P.kind === 'peak' ? 150 : 70));
  for (let k = 0; k < 4; k++) { const up = rise(k); if (up <= 0.001) continue; const drop = (1 - up) * h * 0.55, sh = lean * (0.02 + 0.035 * k), at = X_ => y + h * (base[k] + amp * (P.kind === 'peak' && k > 0 ? 0.62 : 1) * (0.5 - ridge(P.kind, k, X_ + sh, t))) + drop; c.fillStyle = paint(k); c.beginPath(); c.moveTo(x, y + h + 2); for (let q = 0; q <= w + step; q += step) c.lineTo(x + q, at(q / w)); c.lineTo(x + w + step, y + h + 2); c.closePath(); c.fill();
    if ((P.kind === 'wood' && k > 0) || (P.kind === 'snow' && k > 1)) { const n = P.kind === 'wood' ? 9 + k * 2 : 5; c.beginPath(); for (let j = 0; j < n; j++) { const s = hash(j * 3.7 + k * 11), u = (j + 0.2 + s * 0.6) / n, tx = x + u * w, ty = at(u) + h * 0.006, th = h * (0.040 + 0.028 * hash(j + k * 5)) * (0.7 + k * 0.22), tw = th * 0.30; for (const [a, b] of [[1, 0.62], [0.68, 0.84], [0.36, 1]]) { c.moveTo(tx, ty - th * a); c.lineTo(tx + tw * b, ty - th * (a - 0.36)); c.lineTo(tx - tw * b, ty - th * (a - 0.36)); c.closePath(); } } c.fill(); }
  }
}
function nightStars(c, x, y, w, h, t, a) { c.fillStyle = '#fff0c4'; for (let i = 0; i < 46; i++) { c.globalAlpha = a * (0.35 + 0.65 * Math.abs(Math.sin(t * (0.4 + hash(i) * 0.8) + i))); const r = w * (0.0016 + 0.0022 * hash(i + 9)); c.beginPath(); c.arc(x + hash(i + 1) * w, y + hash(i + 2) * h * 0.55, r, 0, 6.2832); c.fill(); } c.globalAlpha = 1; }
