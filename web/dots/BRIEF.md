# One dot character for Drift, alive

Drift is a one-finger Android game. You are a DOT: the original hero is a plain round white dot with a tiny face (`chars/dot.js`). The owner wants every character to be that same dot, made of its own material, alive. He loved the dot `chars/fire.js` (a round ball of fire with tongues rising off the top, pieces tear off, sparks, the flames trail when you drag) and `chars/water.js` (a glossy drop: light gathers in it like a lens, bubbles rise, it wobbles and throws drops when shaken). Those two are the standard. Look at them first.

## How it works
- `stage.js` (read it, do not edit): each character is one GLSL function `vec4 being(vec2 p)` that returns premultiplied colour for the point p. x right, y UP. The dot is round, radius about 0.6 round about (0, -0.14), it floats over y = -1. Helpers: `S` smoothstep, `ns`/`fb` noise, `h1`/`h2` hash, `rot`, `smin`/`smax`, `ell`, `seg`, `cov(d)` (inside of a distance, 1 px soft), `over(a, b)` b on top, `ink(colour, alpha)`, `lit(c, light)`, `face(c, p, at, size, kind, deep, hot, glow)` (the shared tiny face: use kind 0, size about .72 to .78), `pool`.
- Uniforms you get: `t` time, `act` 0..1 power running, `lean.x` how it tips, `wind` how soft parts trail (x>0 when they should trail to the right: shift the SHAPE by +wind, so subtract wind from the sample point), `sq` (x, y stretch; z wobble -1..1; w hover height, subtract from p.y), `skin` 0, 1 or 2: which look is shown (the name `look` is the gaze, a vec2), `eye`, `mou`, `px`.
- Start like fire.js: `p.y-=sq.w; vec2 q=p; q.y=(q.y+.75)/sq.y-.75; q.x/=sq.x; q.x-=lean.x*(q.y+.75)*.6;` then draw in q.
- `LIVE.key = { bg, name, soft (0 rock .. 1 jelly), hop (how high it jumps, .12 heavy .. .45 bouncy), tilt (optional, lid slant of the eyes), glsl }`.

## What to make
1. Look 0, the main one: a round dot of the material. Its silhouette stays a dot (things may rise off it or float round it a little, like fire's tongues), and its tiny face stays the same. The MATERIAL must be rich, real and moving: that is the whole point. Never a flat ball with a texture ("plain balls in sixteen materials" was refused before). Strong light: one soft key light from above left, a bright window highlight, coloured bounce light from below, a dark contour in a deep tint of its own colour (never black).
2. Looks 1 and 2: two other looks, like outfits in Subway Surfers but WITHOUT clothes: the same dot in another version of its material, plus at most one small element that grows out of it. Examples: Fire: blue spirit flame; ember coal dot with glowing cracks. Water: dark deep-sea with glowing plankton; frozen-over. They must be clearly different at a glance and as good as look 0. Switch with `skin` (use step/mix, not a slow blend).
3. Movement that matches the material: soft things flow, trail, wobble, drip; hard things tip, rock, barely squash; light breathes; small parts are born and die. Things travel (up through fire, round water), they never only sway in place. Different speeds, never in step. `act` makes it brighter and wilder.

## Rules of the owner
One material. No clothes, hats, capes, weapons. Never an animal or animal parts (no ears, tails, horns). No text. No emoji look, no neon glow over everything. Original: copy no existing game character.

## Limits (a phone runs it every frame)
Keep loops small: at most about 8 iterations of anything, no more than ~6 noise calls per pixel on average. No textures, no Math.random. Write only `chars/KEY.js` and pictures `out/KEY_*.png`. Do not touch other files.

## How to check
`python3 film.py KEY MODE out/KEY_MODE.png 0` with MODE: still, big, film (12 moments), drag (pulled right, then let go), hop, moods, looks (all 3 looks), small (game size). Then LOOK at the picture with the Read tool. 2 cores are shared with 15 others: render only what you will look at.
At least 4 rounds: look, find the worst thing (cheap, flat, stiff, muddy, cut off, evenly spaced), fix it. End with looks, drag, film, small. Stop when you would put it on a store page.
Answer in at most 4 lines: the three looks, what moves, what is still weak.
