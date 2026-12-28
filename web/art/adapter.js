/* The new characters in the game. Pal.draw keeps its options; where the new art can draw a character, it does, alive on the graphics chip.
   Each one seen on the screen is a Being with its own springs. If the phone has no WebGL, the old drawing stays. */
{
  const ART = Rig.ART, old = Pal.draw, glc = document.createElement('canvas'); glc.width = glc.height = 1024; let ok = false; try { ok = Rig.start(glc); } catch (e) { ok = false; }
  const live = new Map(), MOOD = { happy: 'happy', win: 'happy', joy: 'happy', fierce: 'fierce', angry: 'fierce', wide: 'wide', scared: 'scared', blink: 'blink', sleep: 'blink', tired: 'blink' };
  let frameT = -1, used = {}, last = 0;
  const rgb = c => { const m = c[0] === '#' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : c.match(/[\d.]+/g).slice(0, 3).map(Number); return m.map(v => v / 255); };
  Pal.draw = function (k, x, y, r, o = {}) {
    if (!ok || !ART[k]) return old(k, x, y, r, o); const px = r * (Pal.BALL || 0.64); if (px < 1.5) return old(k, x, y, r, o);
    const now = V.t; if (now !== frameT) { frameT = now; used = {}; if (now - last > 1) { last = now; Rig.tidy(now); for (const [id, b] of live) if (now - b.seen > 6) live.delete(id); } }
    const run = !!o.run, base = (o.me || (run && o.hot !== undefined) ? 'me' : o.id || k) + (run ? 'r' : 'p') + (px < 26 ? 's' : 'b'), n = used[base] = (used[base] || 0) + 1, id = base + '#' + n;
    const form = Math.max(0, Math.min(3, o.form | 0)); let b = live.get(id); if (!b || b.k !== k) { b = new Rig.Being(k, form); b.idle = !run; b.seen = now; b.px = x; b.py = y; live.set(id, b); }
    if (b.form !== form) { b.form = form; b.s.v -= 3; b.wo = 1; }
    const u = px * (run ? 1.32 : 1.04), dt = Math.max(0, Math.min(0.05, now - b.seen)); let vx = 0, vy = 0; if (dt > 0 && now - b.seen < 0.3) { vx = (x - b.px) / u / dt; vy = (y - b.py) / u / dt; } b.seen = now; b.px = x; b.py = y;
    const hit = o.mood === 'hit'; b.mood = o.shade ? 'calm' : hit ? 'wide' : MOOD[o.mood] || (o.sleep ? 'blink' : 'calm'); if (+(o.act || 0) > 0.2) { b.power = Math.max(b.power, 0.12); } if (o.poke && o.poke.t < 0.05 && !b.hop) b.poke(); if (o.joy && o.joy.t < 0.05 && !b.hop) b.poke();
    if (dt > 0) b.step(calm ? dt * 0.4 : dt, Math.max(-12, Math.min(12, vx)), Math.max(-12, Math.min(12, vy)));
    if (o.shade) { b.tintK = 1; b.tint = rgb(o.shade); } else b.tintK = 0;
    /* paint it on the chip at the size it is seen, then lay it into the page as it is turned and scaled there */
    const m = X.getTransform(), sc = Math.max(0.2, Math.hypot(m.a, m.b)), R = Math.min(250, u * sc), W = Math.ceil(4.1 * R), H = Math.ceil(3.9 * R), z = Math.min(380, Math.max(12, Math.round(Math.pow(2, Math.round(Math.log2(R * 1.1) * 3) / 3))));
    const gl = Rig.gl; gl.viewport(0, 0, 1024, 1024); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 1024 - H, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST);
    b.draw(2.05 * R, 2.35 * R, R, 1, z); const s = u / R, cy = run ? 0.12 : 0.16, a0 = X.globalAlpha;
    X.drawImage(glc, 0, 0, W, H, x - 2.05 * R * s, y - (2.35 + cy) * R * s + cy * u * 0, W * s, H * s);
    if (hit) { X.globalAlpha = a0; } return true;
  };
  Pal.live = () => ok;
}
