# How the code is put together

The parts of `web/` talk to each other only as written here. Keep this file true when you change an API.

One-finger Android arcade game, plain JavaScript on one 2D canvas, no libraries, no network. You drag a white dot (moves one to one with the finger) through black darts, walls with a gap and circular blasts on one flat bold colour. Every few seconds two orbs appear; taking one changes the universe and its rule for a few seconds.

## What the owner has told us. This binds everyone
- Loved: the flat, bold, poster look; pure dodging; universes that change everything; clean and minimal.
- Hated: anything confusing or unexplained, dull or "AI slop" art, clutter, things that stop the flow, everything happening at once, being too hard.
- Wants: "a complete real game", best sound, music, interaction, animation, UI, design; relaxing AND tense AND "one more go".
- Original work only. Do not imitate a named game, character or tune. No lives, coins to buy, ads, streaks, guilt.
- Words on screen: few, plain, sentence case, never smaller than 13 px. No emoji.

## Look
Flat colour fields (COLS), INK for danger, WHITE for you. Font "Unb" (Unbounded 700) for all text. No gradients, glows, drop shadows or neon in the base world. Motion is springy, short and purposeful; nothing cuts. A phone is about 412 x 892 points; everything must also work at 320 x 568 and 480 x 1040. Respect V.top (camera cutout) and V.bottom. Touch targets at least 48.

## Files, joined in this order into ONE block scope (so top-level names are shared: do not declare names that other files use)
`core.js` (read it first), `logo.js` (`logoMark`), `game.js`, `sound.js`, `foes.js`, `things.js`, `universes.js`, `pals.js`, `demo.js`, `screens.js`, `main.js`.
Each file may declare at top level only the names given below. Everything else goes inside those objects or functions.

### game.js -> `clamp`, `PALS`, `PKEYS`, `GONE`, `QUESTS`, `LESSONS`, `ORBS`, `KEYS`, `LEVELS`, `MODES`, `Drift` (no drawing, no DOM, also runs in Node)
`ORBS[key] = { name, say, d: seconds (0 = instant), need: orbs taken in life before it unlocks, safe?: 1 }`, keys in unlock order: slow, gold, blast, giant, ice, reverse, shield, space, mirror, ribbon, storm, tiny, hole, beat, beam.
`MODES = { easy: { name, say }, medium: {...}, hard: {...} }`.
`new Drift(W, H, { mode, pool, first, level, teach })`. `pool`: unlocked keys. `first`: key to offer first. `level(key)` 0..3. `teach`: true on the very first run (extra gentle start).
Fields to draw from: `p {x,y}`, `r`, `t`, `score`, `mult` 1..9, `darts [{x,y,a,r,vx,vy,near}]`, `walls [{y,gap,gw,v}]`, `booms [{x,y,t,R,done,T}]` (blast happens at t = T), `stars [{x,y,t}]` (live 6 s), `orbs [{k,x,y,t,life}]`, `trail [{x,y,t}]` (ribbon), `twin {x,y}|null` (mirror), `on {key: seconds left}`, `full {key: seconds it started with}`, `shield 0|1`, `grace`, `safe`, `wave {n, kind, t, breath}`, `over`, `by` (what hit you), `taken`, `used {key: n}`, `ev []`.
Since 1.1: options `pal` (friend key or null) and `lesson` (the practice). Fields `coins`, `mate {x,y}` (the friend), `les {n, got, of, t, done, oops, spot}` or null. `stars` are coins: `small` ones come in rows (`row`). Since 1.2: `hole {x,y,t}`, `ray` (angle of the beam), `pulse` (ring of the beat), `powers()` runs the five newer orbs, `enter()` starts one orb and `take()` wraps it. Events `bolt{x0,y0,x,y}` `beat{n}` `guard{x,y}`, and `also` on `orb`. Events `coin{x,y,n,full}` `help{x,y,R}` `good` `learned` `oops` `ready`.
Methods: `move(dx, dy)`, `step(dt)`, `offer()`, `take({k,x,y})`.
Events pushed to `ev`: `near{a,x,y}` `star{x,y,n}` `through` `warn{x,y}` `boom{x,y,R}` `fan` `wave{n,kind}` `breath` `offer` `orb{orb,x,y,both}` `orbEnd{orb}` `pop{x,y,n,how}` (n counts pops in a row, resets after 1.2 s; how = 'gold','ice','giant','reverse','ribbon','mirror','blast','shield') `saved{x,y}` `over{x,y}`.

### sound.js -> `Snd` (Web Audio, everything synthesised, no files)
`Snd.start()` (from a touch; safe to call often), `Snd.suspend()`, `Snd.resume()`, `Snd.tick(state)` every frame with `{ scene: 'menu'|'play'|'pause'|'over', heat: 0..1, mult: 1..9, uni: key|null, breath: bool }`, `Snd.fx(name, arg)`, reads `S.music` and `S.sound` live.
fx names: `near(n)`, `star(mult)`, `through`, `warn`, `boom`, `fan`, `wave(n)`, `offer`, `orb(key)`, `both`, `orbEnd(key)`, `pop({how,n})`, `saved`, `hit`, `best`, `unlock`, `tap`, `back`, `toggle(on)`, `slide`, `count(3|2|1|0)`, `score` (small tick while a number counts up), `start`.

### universes.js -> `Uni`
`Uni.look(key|null) -> { bg, bad, you, ink, orb }` (null = base world, bg given by the caller).
`Uni.back(key|null, baseColor, t, g)` paints the whole screen (0,0,V.W,V.H). `Uni.under(g, key, t, dt)` draws between background and danger. `Uni.danger(g, key, t, look, dead)` draws all booms, walls and darts in that universe's style. `Uni.you(g, key, t, look, st)` draws trail, dot, twin, shield, moons (one small moon per multiplier above 1), power timers. `Uni.over(g, key, t, dt)` effects above everything. `Uni.fx(event, g, key)` is told every game event so it can add particles, shards, cracks. `Uni.sign(key, x, y, r, color, back)` the orb's icon. `Uni.orb(o, t)` an orb on the field with its name. `Uni.reset()`.
`st = { pop: 0..1 (just scored), born: 0..1, dt }`.

### pals.js -> `Pal`
`Pal.draw(key, x, y, r, o)`; every option is listed above the function (mood 'hit', pw, act, hide, on, bad, body, shade ...). `Pal.on(key, ground)` gives a colour for the parts that is seen on that ground. `Pal.BALL` is the size of the white circle, `Pal.bg`, `Pal.ink` the page colours. `FACE` holds the eyes of each character.

### demo.js -> `Demo`
`Demo.play('orb'|'pal', key, { y0, y1 }, dt)` steps a scripted scene on the real `Drift` (option `demo: true`) and gives `{ g, t, end }` to draw. `Demo.stop()`.

Since 1.3 in `Drift`: options `knows(key)`, `demo`; fields `pw`, `act`, `hide`, `path`, `echo`, `tongue`, `loop`, `did`; events `full{pal,x,y}` (the trick is ready), `trick{pal,x,y,R}` and `bounce{x,y}`. `mate`, `help` and `guard` are gone from the rules; `Uni.mate` now draws what a trick leaves on the ground.

### screens.js -> `UI`
Draws and handles every screen except the field of play: `home`, `play` (only the pause button and first-run teaching), `pause`, `settings`, `scores`, `orbs`, `over`. `UI.draw(dt)`, `UI.down(x, y) -> true if it used the touch`, `UI.move(x, y)`, `UI.up(x, y)`, `UI.go(screen)`, `UI.screen`, `UI.back() -> true if handled` (Android back button).
It calls main through `Game`: `Game.start(x, y)`, `Game.pause()`, `Game.resume()`, `Game.restart()`, `Game.quit()` (to home), `Game.share()`, `Game.canShare()`, `Game.col()` (current base colour), `Game.g` (current Drift), `Game.result = { score, time, mode, best, isBest, rank (1..10 or 0), news (key unlocked or null), goal: { k, v, of, left, level: bool } | null, orbs }`.

### The end screen
`Game.hit` keeps what killed you and where. `UI.cam` zooms from the run to the poster, `UI.poster` draws it (dart, wall, blast or new best), `UI.ground` its colour. Goals come up from below; a tap restarts after 0.6 s, or 1.1 to 1.5 s when there is news to see.

### main.js -> `Game` and the loop 

`Game`: `start`, `restart`, `pause`, `resume`, `quit`, `bank` (keeps score and orbs of a run left early), `finish` (saves scores, orbs, unlocks, works out the next goal), `events` (turns rule events into sound, vibration, words and effects), `step`, `draw`, `caption`, `share`.
Drawing order in play: background and spreading universes, score, `Uni.under`, caption, orbs, danger, you, `Uni.over`, `UI`. **Danger is always drawn above words and orbs.** Do not change that.
The page calls Android through `window.Native`: `buzz(kind)` (tick, chain, soft, big, hit, and one per trick: leap, bite, shell, melt, burst, tongue, ghost, tie) and `share(pngBase64, text)`. Android calls `window.onBack()`, which returns true when the game used the back button.
For tests: `window.__d` holds Game, UI, S, V, Snd, Uni. Setting `window.__shots = 1` before load stops the frame loop, so you can step it by hand.

## Since 2.0 (where this and older lines above disagree, this is right)
- **game.js:** `ORBS` have `fam` (yellow, blue, pink), `FAMS`, `PLACES`, `PLKEYS`, `TOOLS`, `POINTS`. `PALS[k].start` is what a character begins with (`begin()`). Fields: `tools`, `mag`, `magFull`, `shield`, `bomb`, `bites`, `ray`, `lit`, `rings`, `bags`. Gone: `mult`, `pw`, `act`, `hide`, `path`, tricks, `QUESTS`, `LEVELS`. `stars` are coins, all worth 1, `fly` when pulled. `revive()` brings you back after a hit; no button uses it yet.
- Events: `tool`, `got{tool}`, `begin{what}`, `blast`, `clap`, `loop{Q,n}`, `coin{n}`, `revive`. Gone: `star`, `trick`, `full`, `bolt`, `beat`.
- **Places** are universe keys (`storm`, `tiny`, `beat`, `hole`, `space`) without an orb. `Game.home()` gives yours or null. Never set `g.on` for them.
- **universes.js:** `Uni.tool`, `Uni.toolSign`, `Uni.orbShape(fam,x,y,r)` (a path), `Uni.FAM[fam] = { c, ink }`. `Uni.sign` draws only the nine orbs.
- **screens.js:** the shop (`pals`) is one row you swipe with three parts: characters, places, magnet. `pal` and `place` are inside it. The end of a run keeps the picture and the score; below are only the reward ring, Play and the coins. `LATER` keeps room for two more pills (watch to continue, double coins).
- **main.js:** `Game.shop()` lists what can still be bought, cheapest first. `Game.result.rows`: the next thing to buy and the next orb.

## Since 3.0 (this is right where older lines disagree)
- **game.js:** `PALS` = dot, fire, water, stone, gilt (shown as "Gold"). `UPS` (big, long, soon), `UPCOST`, `SOON`, `formOf(up)` 0..3, `GONE` (prices of removed animals and places, given back once in main.js), `MAGS`. Gone: `PLACES`, `PLKEYS`, `start`, `begin`.
- Fields: `way` (how far you raced), `vy` (speed of the road, everything on the ground moves with it), `pw` 0..1 (the ring), `act`, `actFull` (power running), `reach`, `flames`, `crests`, `grown` (form). `use()` sets the power off, `element(dt)` runs it.
- Events: `full`, `power{pal,x,y,R,d,form}`, `powerEnd`, `pop{how:'pal',pal}`. `Game.hit.form` keeps the form for the end picture.
- **main.js:** double tap (`tap`) or a short, still tap of a second finger. `Game.no` is when you tapped too early. `Game.buy(q)` buys a character, a step or the magnet; `Game.shop()` lists what is left.
- **universes.js:** `Uni.foe(kind, x, y, r, a, o)` draws one enemy anywhere. `Uni.back(null, colour, t, null)` is the slow road behind menus. Places are gone.

## Since 3.1 (this is right where older lines disagree)
- **core.js:** `sprite(key, w, h, paint, q)` and `stamp(s, x, y, a, sx, sy)`: paint once, show often. `X` is lent to the small canvas while painting.
- **game.js:** `ORBS` are the six boosts, no `fam`. Darts can have `kind` chase, pounce or pack with `h` come, hunt, aim, leap, tired (`hunt()`, `think()`, `crowd()`, `wreck()`). `maw` is the great shadow (`rear()`, `caught()`, `push()`). `fear` 0..1: how close hunters are. `charge(n)` fills the ring. `twin` is the double of Decoy.
- **Events:** `lock`, `aim`, `leap`, `tired`, `crash{n}`, `maw{on}`, `arm`, `armUp`, `zap{x0,y0,x,y}`. Gone: `blast`, `clap`, `loop`.
- **foes.js -> `Foe`:** `draw(g,t,L,dt)`, `over(g,t,dt)`, `fx(e,g)`, `reset()`, `one(kind,x,y,r,a,o)` for menus and the end picture. `Uni.danger` and `Uni.foe` pass on to it.
- **universes.js:** no worlds. `Uni.sign(key,x,y,r)` draws a whole boost, magnet or shield at any size; with a colour it is one flat shape. `Uni.fx({k:'best'})` for a new best.
- **pals.js:** `mood` can be happy, scared, fierce, wide, blink, hit. Small sizes come from sprites by themselves. There is no `FACE`.
- **sound.js:** no convolver and no compressor, at most 18 voices, buffer 45 ms, music written 0.46 s ahead. `Snd.tick` gets `danger`. lock, aim, leap, tired, arm, armUp, zap, boom take a side from -1 to 1. Loudness of effects: `LEVEL`.
- **main.js:** `Game.hold`: the standstill of 0.24 s after a hit. `Game.hit` has `kind` and `maw`.
- **Haptics.kt:** every feeling by name. A stronger one wins, small ones at most every 45 ms. The browser copy is `FEEL` in core.js.

## Since 4.0 (this is right where older lines disagree)
- **game.js:** `LEVELS`, `g.lvl`, `g.wave {n, i, rest, breath}`, `g.prog`. `MODES.heat` is [start, per level, per wave in a level]. Events `level{n,say}`, `levelUp{n}`. `PALS` has sixteen. Power states: `d.stun` (ice), `d.stuck` (slime), `g.shots` (slime, iron), `g.grove` (wood), `g.ghost` (scared), `g.half` (mercury), `g.ray` (diamond), `calmDown()` when a power ends. Events `laugh`, `bounce`, `shot`, `dash`. `d.swept`: sent away at the end of a level.
- **core.js:** `points(n)` writes a score. `S.lvl` is the highest level per mode.
- **universes.js:** `Uni.hud(g, L, st)` draws score, level and pips, after the camera so it never shakes.
- **sound.js:** `Snd.tick` gets `level`, `rest`, `prog`: every level adds something to the music, a rest takes drums and bass away.
- **screens.js:** all sixteen on one page without tiles. `Game.result` has `lvl` and `newLvl`.

## What is saved
One localStorage key, `drift.full` (the `S` object in core.js): runs, orbs (total ever taken), use (times each orb was taken), fresh (a new orb not yet offered), mode, music, sound, buzz, scores (top 10 per mode, `{ s: score, d: date }`), taught, school (practice done), coins, pals (characters owned), pal (who you play as), up (three steps per character), gifts (not used yet), magnet (level 0 to 4), met (how often a helper was named). Every field is checked on load, so a damaged save cannot stop the game. Best scores from older versions (`drift.uni`, `drift.me`, `drift.best`) are brought over.

## New in 4.1
- **things.js -> `Thing`:** `draw(id, x, y, r, t, { shade, still, open })` for `'gift'`, `'heart'` and the 24 treasures. `open` 0..1 opens the gift; the screen draws what comes out.
- **game.js:** `GOALS`, `FINDS`, `FSETS`. State `g.goal`, `g.presents`, `g.finds`, `g.prey` (food in reach), `g.moons`, `g.mines`, `g.hole`, `g.crowdOf` (`crowd` is a method). Events `goal`, `goalStep`, `goalDone`, `gift`, `find`, `king`, `kingSpit`, `kingHit`, `kingDown`, `kingGone`, `mine`, `gust`, `full_belly`.
- **main.js -> `Game`:** `openGift()`, `canGoOn()`, `goOn()` (takes back the saved run, then `revive()`).
- **pals.js:** `Pal.draw` takes `prey`, `eat {t,a,r}`, `belly`, `burp`, `touch`, `glance`, `brace`, `relief`.
- **foes.js:** `Foe.one('king', x, y, r, a, { hp, mood })`.
- **core.js `S`:** `gifts`, `hearts`, `armour`, `finds`, `sets`, `all` (the test app has opened everything).

## New after 4.1: figures, places, Swing and Beam (this is right where older lines disagree)
- **game.js:** `FORMS[name](g, h, at)` launches one figure and gives back the seconds until the next may begin; `at(t, f)` does f later. `OF[kind]`: the figures of a kind. `LEVELS[i].plan`: the figures of each wave ('a|b' is one of them). `TWISTS`, `NEVER`, `LOOSE`. The run holds `plan` (still to come), `cues` (parts on their way), `formT`, `wave.form`. `form()` is the director, `fall`, `gold`, `pathGold`, `gateAt`, `mine`, `swarm`, `rim` are its hands. `d.form`: belongs to a figure (it does not aim). A coin with `ride` flies with its figure, `side`: sideways.
- **Places:** `g.place`, `g.perils [{ kind: 'whirl' | 'bolt' | 'crack' | 'planet', x, y, r, t, ... }]`, `peril()` sends one, `trouble()` moves them, `far(q, x, y)` is the distance to the deadly part. Events `peril{kind}`, `strike`, `rift`, `drown{id, kind}` (a shadow died in it), `placeOpen{place}`, `form{form, last}`.
- **Boosts:** `g.ball` (Swing: x, y, vx, vy, r, hit), `swing(dt)`; `g.beamW()` (Beam: half its width now). `g.shots` have `how`. Gone: `moons`, `tiny`. Old saves are changed over at the top of main.js.
- **universes.js:** `Uni.place(k, x, y, w, h, t, open)` paints a place as a small picture (clip it yourself), `Uni.ground()` is the present ground colour. The grounds are one tile a place, painted once.
- **foes.js:** `Foe.one` also draws 'whirl', 'bolt', 'crack', 'planet' (`o.flat`, `o.top`, `o.hue`). `Foe.warm(place)`.
- **main.js:** `Game.hit` has `place`, `kind`, `hue`, `L`, `w`; for the danger of a place `k` is 'dart', `kind` says which, and `a` points from it to you. `Game.then(s, sub)`: words that come after the ones that stand there now. `S.place` is kept.
- **bots.js:** `node bots.js [runs] [easy|medium|hard|fair|boosts|places|finds|rest] [short]`.

## Speed (after 4.2)
- `V.D`: pixels a point on the screen, `V.P`: pixels a point in kept pictures. When a phone is too slow, only `V.D` falls (`pace_` in main.js), so nothing has to be painted again.
- A page paints its own ground, so main.js skips the road under it. `Uni.idle` and `UI.warm` use the rest at home to paint what comes next, one small picture every third frame.
- Large beings are one picture each (`hero` in pals.js): `WAVES` bends it, `ALIVE` lays on it what moves by itself, the face is live. A new body or piece of equipment needs nothing more, unless it moves.
- `mini(..., { size })`: give the final size while something grows in, or every frame paints a new picture.
- Blurred shades are painted small (`jelly`). `sprite` lets go only of pictures not seen for a second (`tidy`).

## Speed (4.5, this is right where older lines disagree)
- **sound.js:** the instruments are drawn in a worker (`hire()`), which runs the same function `Sound_(self)`. Before, it took up to 6 ms of every frame on the pages for the first 10 seconds or more. If a phone has no worker, `fire()` goes back to small slices in `tick`. Nothing at the top of `Sound_` may use names from outside it, because the worker does not have them.
- **main.js `pace_`:** frames that painted a new picture (`SPR.made`) are not counted, otherwise the painting ahead at home alone made the picture unsharp for good. After 20 good seconds the full sharpness comes back at the next change of page, at most twice.
- **universes.js `idle`:** first your character in the colour with which the next run begins, then boosts, coins and digits. In a run `warm` paints only every third frame.
- **things.js:** `soft()` paints a shade on a small canvas. Never use `shadowBlur` on a large one: one gift took half a second (at a quarter of a computer's speed).
- **core.js:** `keep()` writes once after everything that runs now. `buzz` does not send the same word twice within 40 ms.
- **The finger:** `touchstart` is refused (`preventDefault`), so that the browser does not keep back the start of a movement. The events are ours alone.
- Not used on purpose: `desynchronized` (the picture could tear, because every frame is painted anew), hardware layers for the WebView.
- **perf.py** measures an old and a new build against each other.

## Places as moods (this is right where older lines disagree)
- **game.js:** `WORLD[place] = { toy, figs, event, hot }`. Waves of the kind `place`. `peril(o)` sends the danger of the place, `o` overrides any field (a bolt is asked for where it will strike). Kinds: `whirl`, `bolt`, `crack` (`open`: the y at which it opens by itself, `split`: the chasm), `planet` (`ring` coins, `moon`, `belt`, `hold`: circles the king), `tide` (`gaps`, `gw`, `crest(q, x)`), `comet`. `eat(d, q)`: a shadow dies in it. `fountain(x, y, n)`. `g.hush`: seconds without loose shadows. `g.dark`, `g.flash` 0..1. Coins can have `orb` (circle a planet), `hop` (thrown), `life`. Darts can have `bend` (a constant curve), `slung`.
- **Events:** `event{event: 'tide'|'dark'|'split'|'comet'}`, `spout{x,y,n}`, `burst{x,y,a,L}`, `kingTrick`, `drown` has `mine`.
- **universes.js:** `SHEETS`: two sheets for each ground, each with its own speed, painted once. `dim(g)`: lights out. **foes.js:** `Foe.one` also draws `tide` and `comet`.
- **main.js:** `S.placeBest = { field, sea, ... }`, `Game.result.place` and `.placeBest`.

## New in 4.4
- **game.js:** `g.name`, `g.order`, `chapter()`, `warm(n)`, `g.hot`, `g.dbl` / `g.dblT`, `g.bestAt`. `d.bub {r, t, w, to, end}`, `bubble(d)`, `foam(x, y, n)`, `float(dt)`. `g.hole` has `n`, `gulp`; `d.spin`, `d.sink`. Events `dbl`, `dblEnd`, `closing{left}`, `gulp{n}`, `holeOut{n}`; `near` has `d` (0 to 1, closeness); `level` and `levelUp` have `name`, `levelUp` also `fled` (the king ran out of time).
- **core.js `S.last`:** how far the last five runs of each mode went.

## New in 4.5
- **game.js:** `jewel(from)`, `g.jewels`, `g.gems`, `toss(d)`; events `gem{n}`, `bump{a, n}`; `pop` with `how: 'bowl'`. `g.prey` is always null.
- **main.js:** `S.gems`, `S.open` (places opened with gems), `Game.openPlace(k)`, `Game.result.gems`; `openGift()` can give `{k:'gem', n}`. `S.all` is 2 in the test app and no longer opens places. `buzz('pulse')` while `g.fear` is above 0.7.
- **screens.js:** `flag(..., turn)` turns the cloth over; `gems()` draws a gem and a number; `pill({ gem })`.
- **Haptics.kt:** `strong()` lifts every feeling. Too much: lower the numbers there, not in the list.

## Boosts, 28 December (this is right where older lines disagree)
- Names for the player: Giant is `big`, Yo-yo is `swing` in the code (`ORBS[k].name`). Icons are `THING` in universes.js; Hole draws `vortex()`.
- **Beam:** `g.beamC` (seconds of charge left, `BEAMC` in game.js); while it runs `beamW()` is 0, `on.beam` does not run down and `grace` is kept up. Event `beamFire`. Drawing: `hands()` (mittens from `mittS(pal)`, in the character's colours from `Pal.ink/deep/light`), `palm(g)` is where the ball sits, `Uni.zoom(g)` is the camera lean used in main.js draw.
- **Yo-yo:** `ball()` keeps `b.yo {D, q, qv, spin}`: the quiver of the string is a spring driven by how fast the string shortens.
- **Hole:** `dentS` carries the winding arms and turns fast, `inflow()` (16 stamped streaks on spirals), `sucked()` in foes.js stretches the shadow towards the hole (`L`).
- **Crowd:** `crewOf(g)`: you twice and the other characters you own; painted ahead in `warm()`.
- **Giant:** `stompT`: a ripple for every heavy step.

## Powers drawn anew (after 4.6.1, the owner asked: "each form with proper power, make it alive")
- **universes.js:** every power begins with `powStrike(e)`: acts `snap` (the full ring snaps into you, then one flat white flash under you) and `shock` (a clean ring in the colour of the element with a white inner edge, under all danger). Form 1 adds a second white ring, form 2 a crown of five pieces of the material (`powCrown`, `PIECE`, `BIT`), Max a crown of eight. Scared gets it where it lands (`dash`).
- New pictures, all painted once and warmed ahead (`powWarm`): `wetS` (drop), `shardS` (ice), `sparkS` (metal), `smokeS`, `glintC(c)`, `shellS(R)` (the steel shell of Iron). A flying bit with `al` turns with its flight (`ao`: offset).
- Iron wears its shell, a hit on it sparks. Sad sends slow rings while time is slow. Fire ends in smoke and embers, Water in a splash, Ice breaks into shards. All new pieces are `low`: under the danger.
- **main.js:** a higher form shakes a little more, Max holds time 0.03 s longer. No rule of the game changed.

## Powers drawn anew (after 4.6.1; the owner: "Max powers look ridiculous, must be the best"; brief in /tmp/research/maxforms.md)
- **game.js:** `use()` starts a gathering of 0.15 s (`g.gath`, event `gather`, `grace` covers it); then `unleash()` does what `use()` did before. Max Scared jumps twice (`hop2`), Max Steam sends one bolt to the nearest shadow (event `zap`, it kills it). Nothing else in the rules changed.
- **universes.js:** three beats for every power. Gather (`gather` act: the world dims 10 %, the ring is drawn into you, `squash()` presses you to 0.88), impact (`impact` act: a flash in the light of your own colour, `tint`: two frames of that colour), then the power's own shape. No shared ring any more. `powMax` adds the last beat of each Max: Dot's planet ring flies off (`orbit`), Stone's three peaks (`peak`, `peakS`) and warm veins (`cracks(R, 1)`), Gold's glints, Angry's double pulse, Mercury's splash.
- Fog discs are gone: Ice is a star of spikes (`spikeS`, 8 at Max), Gold a clean ring with a sweep of light (`sweepS`, two at Max), Slime a small puddle, Happy heart rings (`heartS`, pink and gold, double at Max). Iron: shell with a sweep, double at Max. Fire Max: a white-gold core in the trail and a flare at the end (`flare`). Water Max: a smaller second wave behind each wave. Wood Max: leaves along the ring and a gust of leaves. Sad Max: rain rings. Mercury Max: a silver line with beads. Diamond Max: rainbow edges on the rays (`raysS(R, prism)`); at the end the rays fold back (`fold`).
- The line at the start of a chapter (`gateS`) fades at both ends.
- **main.js:** the shake of a power is about 2.5 points (a slam 4.5), Max a little more.
- **perf.py:** `pw-<character>`: two powers at Max in a busy run.

## Characters drawn anew (4.8, this is right where older lines disagree)
- **build.py** wraps `art/kit.js`, `art/chars/*.js` and `art/rig.js` into one block that gives only `Rig` (with `Rig.ART`), then adds `art/adapter.js`, between pals.js and demo.js.
- **art/kit.js:** `B` (paint box) and `Stage` (the contract of a character: `ART[k] = { bg, forms: [{ layers, face }] }`). `art/view.py` and `art/rigpage.py` make sheets and the test page.
- **art/rig.js -> Rig:** `start(canvas)`, `Being(k, form)` with `step(dt, vx, vy)`, `poke()`, `power`, `mood`, `draw(x, y, r, dpr, z)`, `tidy(now)`. Layers are textures drawn as 24 x 24 meshes: their `bend` is a wave in the vertex shader, soft layers trail by `wind`, loose ones lag by `lagK`, the body squashes from the feet.
- **art/adapter.js:** replaces `Pal.draw`. One Being per character seen (`me` in a run), velocity from how it moved since the last frame, painted at the size the canvas shows it into a 1024 WebGL canvas and copied with `drawImage` under the present transform. `shade` tints it flat; `hit` shows it wide-eyed. Falls back to the old `Pal.draw` without WebGL. Pal.piece, the blow and the equipment that falls off are still the old ones.
