/* The Drift mark: a D, the white dot inside it, and the curved path the dot left behind.
   (x, y) is the middle of the mark, r half its height, c1 the D, c2 the dot. The path shows what is behind it. o: another canvas to draw on. */
function logoMark(x, y, r, c1, c2, o = X) {
  const u = r / 9, q = Math.sqrt(19), w = Math.sqrt(595); // bowl 9, dot 4, path edges 10 and 26, stem 8 (all in u)
  o.save(); o.translate(x - u / 2, y); o.scale(u, u); o.fillStyle = c1; o.beginPath(); o.moveTo(-8, -9); o.lineTo(0, -9); o.arc(0, 0, 9, -Math.PI / 2, Math.PI / 2);
  o.lineTo(q - 6, 9); o.arc(-6, 0, 10, Math.atan2(9, q), 0, true); o.lineTo(-4, 0); o.arc(-30, 0, 26, 0, Math.atan2(9, w)); o.lineTo(-8, 9); o.closePath(); o.fill();
  o.fillStyle = c2; o.beginPath(); o.arc(0, 0, 4, 0, TAU); o.fill(); o.restore();
}
