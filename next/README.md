# next/: the new characters (30 December 2026, not in the app yet)

Open `look/evolution.png` first (all 12, form 1, 2, 3, Max), then `look/film.mp4` (they move, then every Max power). Open `play.html` in a browser to play it: the start screen has a 1 / 2 / 3 / Max switch.

**State:** the owner has seen the last version (four forms each) and has NOT said yes or no to it yet. His real game in `web/` is still 4.6 with the old characters. Ask him first which ones are not right ("Wood 3").

## Only 12, only elements
Dot, Fire, Water, Ice, Stone, Slime, Wood, Gold (`gilt`), Iron, Air (`steam`, only the name changed), Mercury, Diamond. Happy, Angry, Sad and Scared are out, he asked for it.

| | Grows from form 1 to Max | Max power, as shown in the film |
|---|---|---|
| Dot | soft folds, longer, colours come out, one clean line | you draw a line, shadows on it are cut in half |
| Fire | small flame, taller, purple, blue | leaves a burning blue path |
| Water | drop, one wave, two waves, big wave with white foam | a ring of waves pushes them away |
| Ice | soft, first crystals, half frozen, all crystal | freezes them, then they shatter |
| Stone | rock with loose pieces, glowing cracks, lava dripping, full lava | throws lava at them |
| Slime | dripping, more bubbles, one trapped shadow, three | grabs and swallows them |
| Wood | sprout, more leaves, bush, wild tree with glowing eyes | leaves fly out in a circle and cut |
| Gold | melting, one ribbon, half wrapped, fully wrapped | they turn to gold, then to coins |
| Iron | smooth, bumps, short spikes, long spikes | magnet: pulls them in, shoots them away |
| Air | cloud, starts to turn, half tornado, tornado | sucks them up, throws them out |
| Mercury | one drop, stretches, a small one comes out, two | splits in two, the two crush them |
| Diamond | dull stone, clear, pieces around it, rainbow | rainbow light |

## What he said about each (his taste, learned the hard way)
- **Good:** one living, moving body with two plain eyes. Dot forms 1 to 3 (do not touch them, he was angry when they changed). Fire, Slime, Air were never refused. Max of Iron and Mercury: "good". Stone: "good".
- **Refused, do not go back:** 3D balls with small circles round them; figures with arms and legs; toys from Blender; everything sideways; everything liquid; a coloured glowing Max for Dot; things with eyes stuck on (stump, blossom tree, volcano, gold bar, gem, ice block); whirlpool, snowflake, leaf cloak, kaleidoscope as Max; four forms that look the same.
- **Evolution:** all four forms must be clearly different, and one feature that is there in form 1 grows through all of them.
- **Max** is a new idea that comes from its power, not "bigger" (the rule is in `CLAUDE.md`).
- "Good and minimal." Movement smooth, never shaking (he complained once: `shake.py` must print 0 for every character).
- He expects you to look at Pinterest and other references yourself before you draw. Look only: never save, follow, post or copy.
- Weak spots we know: Mercury 1 and 2 are close to each other; Dot's Max was chosen by us from three ideas (`look/dot-max-three-ideas.png`), he never named a number.

## Files
| File | What |
|---|---|
| `dot.js` | Dot, forms 1 to 3 (takes over `Pal.draw` for `dot`) |
| `spirits.js` | Everybody else, and Dot's Max. `SP` holds one entry for each character: `p(b, t, G)` paints it, `b.f` is the form 0..3, `fz` / `fy` size and place on the pages, `ey` / `ks` / `inks` the eyes for each form. The engine at the end does movement, eyes, danger, boost, hit |
| `build_preview.py` | `python next/build_preview.py` joins `../web` with both and makes `game.html` and `play.html`. Changes nothing in `web/` |
| `sheet.py`, `film.py`, `test.py`, `shake.py` | Picture, film (needs ffmpeg), 192 test runs, shaking test. Results land in `next/out/`. Run `build_preview.py` first, then `sheet.py` before `film.py`. They need Playwright; set `CHROME` to a Chrome path if its own browser is missing |
| `head.html`, `switch.html` | Only for the preview page |
| `research/` | Notes on powers and animation |

The powers in the film are only drawn in `film.py` (`else if(k==='ice')...`). In the game a double tap still does the 4.6 powers.

## When he says yes
1. Put `dot.js` and `spirits.js` into `web/`, after `pals.js` in `web/build.py`. Make the same code changes in `web/` that `build_preview.py` makes: no old tail in `universes.js`, the boost ring drawn under the player, the four feelings removed from `PALS`, Steam called Air.
2. Old saves: someone may have bought or be wearing Happy, Angry, Sad or Scared. Fall back to Dot and give the coins back.
3. Build the new powers into `web/game.js` and `web/universes.js`, one by one, and run `node bots.js`. Old finding: Power, Lasts and Ready are uneven between characters; we proposed ONE upgrade bar with five steps, he has not answered.
4. Make it lighter: in our test on a computer a run took about 52 ms a frame against 45 ms before (software drawing, only the difference counts). Use `web/perf.py`. Never tried on a phone.
5. Then the shadows in the same soft style (black, white eyes), show him a picture first.
6. Raise `versionCode` (31 now), build, let him play it on the phone.
