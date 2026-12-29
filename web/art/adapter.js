/* The characters in the game (29 December): all sixteen are round dots of their material (Rig stays for a painted one: list it in PAINTED),
   painted live by Dots. Pal.draw keeps its options; without WebGL the old drawing stays.
   Each character seen on the screen is a being with its own springs: it trails behind the finger, squashes, blinks, looks about. */
{
  const ART = Rig.ART, old = Pal.draw, glc = document.createElement('canvas'); glc.width = glc.height = 1024; let ok = false; try { ok = Rig.start(glc); } catch (e) { ok = false; }
  let dots = false; try { dots = Dots.Paint.start(); } catch (e) { dots = false; }
  const PAINTED = {}, live = new Map(), MOOD = { happy: 'happy', win: 'happy', joy: 'happy', fierce: 'fierce', angry: 'fierce', wide: 'wide', scared: 'scared', hit: 'wide' };
  let frameT = -1, used = {}, last = 0; const tc = document.createElement('canvas'), tx = tc.getContext('2d');
  const kind = k => PAINTED[k] !== undefined ? (ok && ART[k] ? 'art' : '') : dots && Dots.LIVE[k] ? 'dot' : '';
  /* a locked one is one flat colour: painted on the side, then filled */
  const flat = (draw, w, h, col) => { if (tc.width < w || tc.height < h) { tc.width = Math.max(tc.width, w); tc.height = Math.max(tc.height, h); } tx.setTransform(1, 0, 0, 1, 0, 0); tx.globalCompositeOperation = 'source-over'; tx.clearRect(0, 0, w, h); draw(tx); tx.globalCompositeOperation = 'source-in'; tx.fillStyle = col; tx.fillRect(0, 0, w, h); tx.globalCompositeOperation = 'source-over'; return tc; };
  Pal.draw = function (k, x, y, r, o = {}) {
    const how = kind(k), px = r * (Pal.BALL || 0.64); if (!how || px < 1.5) return old(k, x, y, r, o);
    const now = V.t; if (now !== frameT) { frameT = now; used = {}; if (now - last > 1) { last = now; if (ok) Rig.tidy(now); for (const [id, b] of live) if (now - b.seen > 6) live.delete(id); } }
    const run = !!o.run, base = (o.me || (run && o.hot !== undefined) ? 'me' : o.id || k) + (run ? 'r' : 'p') + (px < 26 ? 's' : 'b'), n = used[base] = (used[base] || 0) + 1, id = base + '#' + n;
    let b = live.get(id); if (!b || b.k !== k) { b = how === 'art' ? new Rig.Being(k, PAINTED[k]) : new Dots.Body(k, (n * 7 + k.length) % 13 + 1); if (how === "dot") b.fo.x = b.fo.to = 0; b.how = how; b.seen = now; b.px = x; b.py = y; live.set(id, b); }
    b.idle = !run && !o.shade; const look = o.skin !== undefined ? o.skin : (S.looks && S.looks[k]) || 0; if (how === 'dot') b.skin = look;
    const u = how === 'art' ? px * (run ? 1.32 : 0.84) : px / 0.62, dt = Math.max(0, Math.min(0.05, now - b.seen)); let vx = 0, vy = 0; if (dt > 0 && now - b.seen < 0.3) { vx = (x - b.px) / u / dt; vy = (y - b.py) / u / dt; } b.seen = now; b.px = x; b.py = y;
    const mood = o.shade ? 'calm' : MOOD[o.mood] || 'calm'; b.mood = mood; if (+(o.act || 0) > 0.2) b.power = Math.max(b.power, 0.12); if ((o.poke && o.poke.t < 0.05 || o.joy && o.joy.t < 0.05) && !b.hop) b.poke();
    if (dt > 0) b.step(calm ? dt * 0.4 : dt, Math.max(-12, Math.min(12, vx)), Math.max(-12, Math.min(12, vy)));
    const m = X.getTransform(), sc = Math.max(0.2, Math.hypot(m.a, m.b)), a0 = X.globalAlpha;
    if (how === 'art') { const R = Math.min(250, u * sc), W = Math.ceil(4.1 * R), H = Math.ceil(3.9 * R), z = Math.min(380, Math.max(12, Math.round(Math.pow(2, Math.round(Math.log2(R * 1.1) * 3) / 3)))), gl = Rig.gl; b.tintK = 0;
      gl.viewport(0, 0, 1024, 1024); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 1024 - H, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST); b.draw(2.05 * R, 2.35 * R, R, 1, z); const s = u / R, cy = run ? 0.12 : 0.16;
      const put = src => X.drawImage(src, 0, 0, W, H, x - 2.05 * R * s, y - (2.35 + cy) * R * s, W * s, H * s); if (o.shade) put(flat(c => c.drawImage(glc, 0, 0, W, H, 0, 0, W, H), W, H, o.shade)); else put(glc); }
    else { const yy = y - 0.14 * u; if (o.shade) { const S2 = Math.ceil(u * sc * 4); const t = flat(c => Dots.Paint.draw(c, b, S2 / 2, S2 * 0.66, u * sc, 1), S2, S2, o.shade); X.drawImage(t, 0, 0, S2, S2, x - S2 / 2 / sc, yy - S2 * 0.66 / sc, S2 / sc, S2 / sc); } else Dots.Paint.draw(X, b, x, yy, u, sc); }
    X.globalAlpha = a0; return true;
  };
  Pal.live = () => ok || dots;
  /* the pictures of the owned ones are made ahead, one a frame, while nothing else happens */
  const pend = () => Object.keys(Dots.LIVE).filter(q => (S.pals || []).includes(q) || q === S.pal); let wi = 0; const warm = () => { const L = dots ? pend() : []; if (wi < L.length) { try { Dots.Paint.prog(L[wi++]); } catch (e) {} setTimeout(warm, 60); } }; setTimeout(warm, 400);
}
