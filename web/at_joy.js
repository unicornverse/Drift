/* How the joy of each place looks (rules: joy.js). at_joy_*.js put their looks in here:
   JoyLook[place] = { under(q, g, t, dt): on the ground, below the shadows. over(q, g, t, dt): above you. fx(e, q, g): joyOn, joy, joyWin, joyOff. warm(): the pictures it needs, as functions, painted ahead. calm: true if it may also be drawn after its end (q.over). } */
const JoyLook = {};
const Joys = (() => {
  let last = null, T = 0; /* what is over may go on for a moment */
  const of = g => g && (g.joy || (last && last.g === g && T < 1.2 ? last.q : null));
  const under = (g, t, dt) => { if (!g || !g.p) return; if (g.joy) { last = { g, q: g.joy }; T = 0; } else if (last) T += dt; const q = of(g), L = q && JoyLook[q.k]; if (L && L.under) { const a0 = X.globalAlpha; L.under(q, g, t, dt, g.joy ? 0 : T); X.globalAlpha = a0; } };
  const over = (g, t, dt) => { const q = of(g), L = q && JoyLook[q.k]; if (L && L.over) { const a0 = X.globalAlpha; L.over(q, g, t, dt, g.joy ? 0 : T); X.globalAlpha = a0; } };
  const fx = (e, g) => { const q = e.q || of(g), L = JoyLook[e.place]; if (L && L.fx) L.fx(e, q, g); };
  return { under, over, fx, reset: () => { last = null; }, warm: k => JoyLook[k] && JoyLook[k].warm ? JoyLook[k].warm() : [] };
})();
