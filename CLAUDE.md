# Drift: everything the next agent needs

Drift is a finished, playable one-finger Android game (version 5.15.0, 2 January 2027: clear playful places, no stops on the phone, the golden runaway, a joy in each place, a real black hole, no lag, Stomp, Train and Rewind, the characters in order of power, shells, all places new, a fast first minute, a new story, the light makes you alive, the snapper, a new water wave, the boosts have pages like the characters, play and pause in the previews). Your job is to make it better without turning it into another game.

Read this file, then `docs/HISTORY.md` before you suggest any idea. Read `docs/GAME_DESIGN.md` before you change a rule and `docs/ARCHITECTURE.md` before you change code.

## The game in five lines
1. You are a dot made of something. You always race forward. Drag anywhere: the dot moves one to one with your finger. Black kills you in one hit.
2. A run is a row of chapters with names (never called levels on the screen), in a new order each time: three waves of black shadows that hunt you, then a real rest with coins. Each chapter has one danger of its own and one small goal; every fourth ends with the king or the gunner. The score stands at the top, one line. Trick two into each other and they crash: coins, points, and your ring fills.
3. A ring round you fills by itself. Full: double tap and your power breaks loose. Ten characters (only elements), each with its own.
4. In the breath two boosts appear. Take one of fifteen: Rush, Boomerang, Big, Stomp, Shots, Bolt, Rewind, Decoy, Swing, Bombs, Hole, Wind, Crowd, Beam, Train. Each has five steps to buy: longer, and at the third and the fifth also stronger. (The code still calls them orbs. Shots is `gun`, Fireworks is `works`, Big and Swing are `big` and `swing`.)
5. Coins buy characters (one form each, three looks to buy and wear) and upgrade the tools: Power, Lasts, Ready count for every character, and every boost has five steps that make it last longer. Now and then a magnet or a shield. Gifts and hidden treasures are found on the way; six treasures or some gems open a place (Sea, Storm, Lava, Space; Ice, Jungle and Desert only with gems), each with one danger of its own and more coins. Then "one more go".

## Working with the owner
- Use plain, simple words. Short answers. No technical talk unless asked.
- Say honestly when something is not fun or is too hard to build, and what you could not check.
- They judge by playing on the phone. Get a build onto the phone instead of describing it.
- When they ask for work, finish it. Do not stop halfway to ask small things.
- They asked (25 December 2026) that every finished version is committed and pushed to `unicornverse/Drift`.

## Rules that must not be broken
**Feel**
- Do not change the pure dodging or the one-to-one drag. It is the part the owner loved from the first version (kept in `docs/first-version/`).
- Nothing may stop or slow the flow of a run to explain something.
- Nothing may be confusing. If a new player would ask "what is this?", it is wrong.
- Relaxing and tense at once. Never everything at once. Never unfairly hard.

**Look**
- Flat bold colour, huge type, few words. Black is danger. You are the dot, made of one material, with a tiny face. Never animals, never a drawn mascot, never an icon with eyes.
- Characters, boosts and coins are soft-shaded (gentle gradients, one highlight). A character grows UP over its four forms: silhouette and attitude change; since 4.2 the third form wears one piece of equipment and the Max form a full set (he asked for it), details never pile up. The ground stays flat colour.
- The characters of 3.1 are the standard he likes. Refused: Gold as a flower ("sunflower man"), and plain balls in sixteen materials ("the previous ones were better, do better, not degrade"). Show him a sheet before you change them again.
- A score is always one line (`points()`).
- Let the player breathe: easy first, one new thing at a time, a clear "Level done", a rest.
- Calm: strong effects only for strong moments (a crash, a power, the blow). "Not just too loud."
- Danger is always drawn on top of words and boosts. A thing that helps you is never black in the normal world.
- Never edge-to-edge square blocks, black slabs or grids of tiles in the menus (refused in 1.4). Open colour, one big hero, round shapes, one clear button. Never rows of tiny text under the end picture.
- The enemies are one family of black shadows with small white eyes. The road is a few pale streaks, never scenery.
- No clutter, no neon glow, nothing that looks like generic AI art. No emoji.

**The rule for Max (30 December 2026, the owner: "for Max we have to think, not just big")**
- Max is a new IDEA, never more of the same. Refused again and again: bigger, longer, more folds, more colours, more glow, added parts, crowns, things that circle it.
- Say the Max in one sentence without the words bigger, more, longer, brighter. If you cannot, it is not a Max yet.
- It must change what the character means and how its power plays, and still be the same being at the same size. Taking something away can be stronger than adding.
- It must be known in one second at run size, next to the first form.
- Think first and tell him the idea in words. Then one picture. Build only after his yes.

**Honest and original**
- Original art, characters, music and code only. Do not copy any existing game or any picture. Pinterest and other games are for learning only.
- If you browse Pinterest on the owner's account: never save, follow or post.
- He wants to earn money later, in a way that helps the player: watch to continue, double coins, no ads for a price (see the end of `docs/GAME_DESIGN.md`). Nothing of it is built. Never random boxes, fake timers or pay to win.
- Gifts are earned by playing, never empty, never sold (he asked for mystery boxes for 4.1). No streaks, no guilt; the one countdown is the "Continue?" he asked for. The pull comes from choice, surprise, near goals and a fast restart.

## Where things are
| Path | What |
|---|---|
| `next/` | How the characters were made and what he refused (`next/README.md`). The living code is in `web/` |
| `web/logo.js` | The logo as a small drawing function. Icon files: `app/src/main/res/`, `docs/logo.svg`, `docs/icon-512.png` |
| `web/core.js` | Screen, drawing helpers, saving |
| `web/game.js` | All rules and difficulty. No drawing, so it also runs in Node |
| `web/moves.js` | The newer dangers: shooters, moving bars, canyon, flood, hand, gunner, giant. Rules only |
| `web/sound.js` | Music and effects, all made in code |
| `web/foes.js` | How the enemies look, move and break |
| `web/toys.js` | The dangers of the places (whirlpool, great wave, lightning, night, crack, planet, comet) and the blast: how they look. What kills is black and as large as it looks |
| `web/things.js` | How gifts, hearts and the 24 treasures look |
| `web/universes.js` | The ground, boosts, coins, powers and the player in a run |
| `web/pals.js` | The base of all characters: page colours, bits that break off, moments. The drawings in it are the old ones, `dot.js` and `spirits.js` lie on top |
| `web/soft.js` | The physics of the characters: weight, stretch, waves, loose ends, by material |
| `web/dot.js`, `web/spirits.js` | How the ten characters look and move, in four forms each |
| `web/at_lands.js` | How the things of Ice, Jungle and Desert look (their rules: `LANDS` at the end of `web/game.js`) |
| `web/ground.js` | The ground of a place: its light, its air, the track you leave |
| `web/journey.js`, `web/at_walls.js` | The paths of the places: rules, and how their walls look |
| `web/at_boosts.js`, `web/boosts.js`, `web/at_tricks.js` | How Shots and the water wave look (`Pics` unpacks the painted pictures); rules and looks of Stomp, Train, Rewind |
| `web/ladder.js`, `web/at_ladder.js` | The characters in order of power, shells, what a place asks for: rules, looks |
| `web/first.js` | The practice and the first three runs of somebody new |
| `web/at_beds.js` | The painted ground and the air of the places (`art/beds.py` paints them) |
| `docs/notes/5.13-*.md` | Everything about these four, with numbers |
| `art/` | Python that paints pictures (`surge.py` the wave, `gust.py` the wind) into `art/out/*.webp`; `build.py` puts them into the page. Needs numpy and pillow, only to paint them again |
| `web/feel.js` | Speed, wind and how the boosts feel in the body |
| `web/magic.js` | How the ten powers look |
| `web/story.js` | The story: the film at the first start, the first second of a run, the losing moment. Only looks |
| `web/demo.js` | The live demos on the boost and character pages. They run the real rules with a scripted finger |
| `web/paint.js` | The second painter: a worker that paints all pictures beside the game |
| `web/gold.js`, `web/at_gold.js` | The golden runaway: rules and look |
| `web/ready.js` | Prepares the graphics chip: a little before the start screen, the rest while it is quiet. The loading picture itself: `web/page.html` |
| `web/screens.js` | Every menu, pause, game over, scores, orbs, characters, settings, the words of the practice |
| `web/main.js` | Joins them: game loop, finger, scores, events |
| `web/build.py` | Joins all into `app/src/main/assets/index.html` |
| `web/fingers.js` | A model of a real finger, to measure the tricks |
| `web/look.py` | Photographs the menus at any screen size |
| `web/bots.js`, `touch.py`, `play.py`, `lesson.py` | Tests |
| `app/src/main/java/com/jigar/drift/` | The small Android shell: full screen, share, back button, and `Haptics.kt` for all vibration |

All `web/*.js` files are joined into ONE scope, so top-level names must not clash.

**Speed:** what repeats in a run is painted once with `sprite()` and shown with `stamp()` (core.js). Never build complicated paths, gradients, shadows or clips each frame. The phone lagged in 3.0 because of that.

## Every time you change something
1. Edit in `web/`, then `python build.py`. Many lines are long: a `//` comment in the middle of one switches off the rest of it (it happened twice). Use `/* */` there.
2. `node bots.js` if you touched rules, `node fingers.js` if you touched a trick. `python touch.py`, `python play.py` and `python lesson.py` if you touched screens or looks. Open the pictures and look at them.
3. Raise `versionCode` in `app/build.gradle.kts`, build, install, and check it on the phone.
4. Update these documents if they are no longer true. Add what the owner said to `docs/HISTORY.md`.

## START HERE (2 January 2027): 5.15.0 is built (playful places, no lag, the golden runaway)
**You may be on another PC with another Claude account and know nothing of the old chats. All of it is in this repo.**
1. `git pull` (or clone `https://github.com/unicornverse/Drift.git`). If the PC has changes of its own, do not throw them away: ask him. `app/build.gradle.kts` says versionCode 52, 5.15.0.
2. Read this file, then `docs/HISTORY.md` (what he said, word for word), then `docs/FEEDBACK.md`.
3. Look at `docs/story-5.11.png` (the start), `docs/story-5.10.png` (losing; its first two rows are the old start), `docs/new-5.7.png`, `docs/places-5.5.png`, `docs/dangers-5.4.png`, `docs/all-characters.png`. Open `app/src/main/assets/index.html` in a browser to play.

**WHERE WE ARE (2 January, 18:05).** 5.15.0 is on his phone, in the original Drift (update, scores kept), and sent to GitHub from the work PC. He goes on at home on the PC "msi" (`C:\Users\jigar\AndroidStudioProjects\Drift`). There: `git pull` first. If git refuses because of changes in that folder, show him which, do not throw them away. Phone: Wireless debugging on, then `tools/build-watch-all.bat`; the phone must be paired with that PC.
**Ask him first:** are the places right now; is it smooth; does he like the golden runaway.
**Open after 5.15:** the black hole (boost Hole and the joy of Space) and the wave in the joy of Sea still look more real than the rest: offer a flat picture, do not build it unasked. After an update the start screen still has single stops for about 20 seconds (see docs/notes/5.15-speed.md). `tools/checks/phone/session.js` is the play that measures on the phone.

**5.15.0** (2 January, 15:16, on the test app of 5.14.0): "Places seem too real, make it a proper playable look, good. Also it's too laggy now, please fix it, and work on animation and game play." Then it goes into the original Drift and to GitHub.
- **PLACES ARE PLAYFUL, NOT REAL.** Flat shapes, few tones, bright colours, like a picture book (`art/beds.py`, `PAL` in at_beds.js). Whirlpool, sand whirl and planets are flat too. Never photo-like again: no grain, no fog over it, no real water.
- **THE SECOND PAINTER** (`web/paint.js`). Measured on his phone: a run was smooth, but everything seen for the first time was painted in that moment, 0.1 to 0.4 seconds each. Now the whole game runs a second time in a worker without a screen, paints everything ahead and sends it over. It works hard only behind the first picture, gently on the pages and hardly in a run (`pace`), else it takes the pictures away from the run. If it is missing or late, the game paints as before; only the ground waits and fades in. In the worker `WORK` is true: no window, no sound, no saving. A new picture needs nothing: `sprite()` sends it by itself.
- **A learning step paints nothing** (`dry` in core.js, ready.js): it only shows the chip the moves.
- **The golden runaway** (`web/gold.js`, `at_gold.js`): in chapter 1, 3, 5 ... in the second wave a golden one runs from you. It jumps away three times, then it is tired and you catch it: coins and a third of the ring. `node tools/checks/gold.js`. He has not seen it yet: it was our idea.
- Crowd: each little one is painted a fifth of the time (ten live characters made 48 pictures a second). Numbers that come close together are one number that counts up.
- **His phone can be measured from the work PC too:** `adb` in `app/build.gradle.kts` hung for ever before (a pipe), now it writes to a file and gives up after 150 seconds. Connect with `connect 192.168.1.x:port` in `tools/adb.flag`; the port is in `mdns services`.

**5.14.0, REAL PLACES** (2 January, 01:36 and 01:38, on 5.13.1, "it's good"): "Fix that Fire last form, the first three are good, the last is entirely different. Make each place good, like a real game play thing, so engaging and fun that he comes back. Those black holes are so bad, also when the enemies go into it: I want real physics. Animation is our key point, without any lag. A place should be according to the place: the universe is dark, ours is not. As detailed as possible."
- **This is newer than the older rule "the ground is flat and calm".** Grounds are painted and real now (`art/beds.py`, `PAL` in at_beds.js: four tones a place). Still true: nothing on the ground looks touchable, danger is read at once.
- **Dark places** (`DARK` in at_beds.js: space, storm, lava): every black thing has a thin rim of light, warnings are lighter than the ground. New black things need it too.
- **Joy** (`web/joy.js`, `joy_a/b/c.js`, looks `at_joy*.js`): once in every chapter, in the middle of wave 1, the place becomes a thing to do for 7 to 9 seconds. Field: seeds on a rope. Sea: surf. Storm: carry the lightning. Lava: jump from vent to vent. Ice: circle them and cut the ice. Jungle: weave vines between buds. Desert: surf the dunes. Space: circle a small black hole until it bursts. Not in the first three runs. `node tools/checks/joy.js sea` plays it with bots.
- **Gravity** (`web/well.js`): Hole, whirlpool, planets, sand whirl. Shadows keep their speed, orbit, stretch, fall in within 2 seconds. You are never pulled.
- **Fire Max**: the same living flame, burning blue, its gold in the heart.
- No lag: the pictures of a place are painted while its page stands still (`UI.still_`) and in the touch on Play (130 ms at most), never in the run. Notes of the makers: `docs/notes/5.14-*.md`.

**5.13.1, no lag** (2 January, 00:04, on 5.13.0: "it's good but man, feels laggy, can you check those also, make sure it's perfect"). His phone could not be measured. Found here with a real graphics path: in a first session after an update the chip had 75 programs to learn WHILE he played, 37 of them in the first run, each one a small stop, and the start screen worked through 586 useless steps. Now:
- **What is painted once is painted by the processor** (`pen`, `give`, `pic` in core.js) and handed over ready. Everything that is painted inside such a picture needs `pen` or `penLike`, never a plain `getContext('2d')`, or the chip sends pictures back (slow). Programs in all: 156 before, 65 now.
- Gradients of living characters have at least six steps (`six` in spirits.js): one program for all.
- `GOOD` in ready.js: only steps that teach something. 4 seconds at most, once after an update, later starts under 1. What is done is remembered by name (`drift.later`).
- The small pictures of a run are made behind the first picture, not in the run. The painted ground fills the screen once, not twice. Fewer pixels (1.9 million at most), and the sharpness the phone can do is remembered (`drift.q`).
- After new drawing: `tools/checks/cover.py page.html 1` names the steps that teach, `learn.py page.html 1 1` counts what is left while playing (needs Linux with Xvfb, a headed Chrome).
- **Only in the test app, a small line in the settings**: pictures a second / longest stop in ms for story, start, run, pages, then the sharpness. Ask him for a screenshot of it. Not measured on his phone yet.

**5.13.0** (1 January, 18:08): "I don't like that Firework, Fly (can be something else but better), add something more that will help. Arrange the characters power-wise: if something is not happening with Dot it will happen with the next character, hard levels require the best characters. Improve all the places. If the first time feels so slow the user will leave, make it engaging from the start. Animation exceptionally good." Agents built it, notes in `docs/notes/5.13-*.md`: **read the one you need before you change a part.**
- **Boosts:** Fly and Fireworks are refused for good. **Stomp** (you jump from head to head and flatten them), **Train** (what you touch joins you in a row, at the end they race up the road), **Rewind** (a hit: time runs back and you go on).
- **The ladder** (`LADDER`): characters 1 to 10, each does all the ones before do and one thing more. **Shells** from chapter 5: only the power of Stone and better cracks them, everybody can dodge or trick them. Places ask for a number (`WISH`): advice, never a lock.
- **Places:** a painted calm ground, air in three depths, an arrival. He wants it minimal: `SOFT` in at_beds.js says how clearly the lines are seen, rather less than more.
- **Somebody new:** practice about 11 s, something good every 1 to 2 s in the first run. `node bots.js 60 first` measures it.
- Waiting for his answer on all of it. Nothing of it was tried on a phone yet.

**5.10.0, THE LIGHT MAKES YOU ALIVE** (his idea and his yes, 31 December, 23:28 and 23:38; the picture is `docs/light-makes-alive.png`). Every being has a light inside, that is its colour and its life. Without it: black, white eyes, its own shape.
- *Start* (`Tale.film`, about 6 seconds, once for everybody, `S.met.tale` = 6): **they guard the light, we take it** (his picture, 1 January, 11:13). The king sleeps over it in his cloak, five small guards sleep round it. Yours opens one eye, two hops on its toes, the king opens an eye, yours pretends to sleep, he sleeps on, yours jumps: alive, day, all awake, angry, run.
- **Nobody waits** (5.12, he asked for it): the first picture is plain page (`#ld` in `web/page.html`, only transform and opacity), its bar is the name that fills with light. `web/ready.js`: NOW at most 3 seconds, LATER in the background of the quiet start screen. Never put more into NOW.
- **The bottom of the king and his guards is like Dot's** (he asked for it): `folds`, a few soft folds of different length.
- **Real light** (story.js): `fall_` how it gets weaker, `floor_` the lit ground (painted once), `cast` the shadows on the ground (drawn in a small picture, so they are soft), `lit` a black body with the lamp on it: the same body pushed away from the lamp is cut out, the bright edge stays. Who stands before the lamp is dark in front. **Whoever sleeps is painted once (`bake`) and then only moved; the folds of the king are that picture in strips (`drape`).** 5.11 painted the light in every picture, and it lagged on his phone. Never let steps or lines show in the light: they look like fur.
- *Losing* (`Tale.lose`, `wait`): it jumps out, you are black, it flies into the play button and glows there. *Play* (`Tale.back`): it jumps back into you. He can press at any moment.
- **Rules of this story:** we are the good one. Losing is never a punishment. Nobody leaves a body, nobody turns into another being. Flat shapes, one light, nothing else. No figure may change its pose or size in one frame: `python tools/checks/story.py` shows each frame.
- **Refused, never again: HANDS, arms, fingers, or anything that looks like them** (1 January). So the king has none, and "The hand" in a run is now "The snapper" (`jaws`, `biteAt` in moves.js, `hand` in foes.js; `python tools/checks/danger.py grab out.png 60,90,120,134,140` shows it).
- **Refused before:** we steal from a sleeping king who hugs his light (5.9), your light goes to the one that caught you (5.8), a king with fur, a belly full of colours, ten pairs of eyes. The old story is kept in `next/story-5.9.js`, its king in `art/king.py`.
- **Ask him:** is the losing moment clear and quick enough; should a character he has not bought yet stand on its page in black, in its own shape, until he gives it its light; with a new best the light stays in you, is that right.
- Never leave a test (bench) build on his phone.
- `tools/install-phone.bat` (double click) builds and installs over the app on his phone, scores stay. **5.10.2 is on his phone and on GitHub. 5.11 to 5.13 were made in the cloud, 5.12 lies on his work PC (`C:\Drift`): check first whether it is pushed and on his phone.**

**Building:** the home PC has the right key, so `tools/build-phone.bat` fits his phone. Raise versionCode (next: 53) and versionName each time. `tools/make-apk.py` makes the app without Android Studio, but needs `tools/Drift.apk` and `tools/debug.keystore`, which are not in git.
**Checks before each build:** `node names.js`, `node practice.js`, `node bots.js` in `web/`; `python soak.py`, `python shots.py menu,pow1,over`, `node crash_distance.js` in `tools/checks/` (the first line of each file says what it does; Python needs `playwright` and `pillow`). `python story.py` photographs the story, also all ten at one moment. `python look_run.py game.html out.png "sea:12|b-rush:2:storm|page:orbs:rush"` makes one sheet of real pictures. Always look at the pictures yourself.
**Measure on his phone, always:** his computer cannot show a freeze. `tools/checks/phone_bench.py` puts a test into the page, `tools/checks/bench.js` is the test. When `tools/watcher.alive` is fresh and the phone is connected, `tools/install.flag` installs and `tools/adb.flag` (one adb line each) answers in `tools/adb-out.txt`. Put the real game back afterwards.
**Saving:** he wants each finished version pushed. Commit and push, or he double-clicks `tools/push.bat` (change its message first). Then read `tools/push-log.txt`: it must end with EXIT=0. On 31 December he thought it was pushed, and GitHub had refused it, because his work PC had pushed 5.7 before. Two PCs: always `git pull` before you work on the other one.
**How he works:** short simple words, never long technical talk. He sends short messages while you work: read them at once. He judges pictures hard; show one good picture, not many. When he sends a link, look at it. He is logged in to Pinterest: look only, never save, follow or post, and never copy a picture.
**Open:** his answer on the new story (above); his answer on Shots (5.7) and on the water wave of 5.6; the long one, the sounds and the crashes of 5.2; better forms for Ice, Iron and Fire (offered, no answer); a store page and then a link in the share text; earning money (end of `docs/GAME_DESIGN.md`); his music and sounds nobody listened to on a phone.

**5.7.0** (its Fly and Fireworks are gone since 5.13; 31 December, 15:20): "that scare, ball, loop are not good, search something good, use Pinterest or game research, then make it perfect with proper animation". Refused for good: Scare, Ball, Bounce, Loop, Mirror. In their place (rules `flying`, `shooting`, `rockets` in game.js, looks in `web/at_boosts.js`):
- **Fly** (`fly`): small wings, you are above it all, the world below is paler and a little smaller, your shadow stays on the ground, clouds rush past, coins lie in one long swing. You land with a thump that clears the ground.
- **Shots** (`gun`): he loves it when enemies shoot, so now you shoot back. Two small guns at your sides, the shots bend a little to what is near. The king needs four hits for one heart, a wall six.
- **Fireworks** (`works`): what you touch shoots up and bursts, and each burst lights the next. The shadows are afraid meanwhile (the old look of Scare). Now and then you send one up yourself.
- The steps he bought for the old three are kept for the new three (`b57` in main.js).
- `node bots.js 20 boosts` is the balance: gun 13, works 23, big 33 shadows broken; only Fly breaks few, it brings coins (34, with all steps 94).

**5.6.0** (31 December, 13:07, at his work PC): "that water double tap wave looks fake", "that bounce is so bad, that mirror, we want actual good boosts, with better animation", play and pause in every preview, boosts "same like those characters and planet view", and the places preview on the play page that is sometimes empty.
- **Water:** the wave is painted (`art/surge.py`): broken white foam in front, clear water with light lines behind, it fades out softly. Never again rings or a flat blue shape.
- **Bounce and Mirror are gone. Ball** (`jump`): a beach ball bounces off the edges and off every shadow it breaks, you can kick it. **Loop** (`mirror`): your finger draws a rope of light; what touches it burns, close a circle and all inside turn to coins. Rules `pinball`, `roping` in game.js, looks `web/at_boosts.js`.
- **Two pages for the boosts,** made from the code of the characters: `boosts` (all, three in a row, `CAST` says who stands there) and `boostPage` (one, key `orb`: stage, arrows, swipe, five steps).
- **Play and pause:** `playPause`, `marks` in screens.js. A touch on a preview: a large sign shows what happened and goes, the small one in the corner shows what a touch does next. Previews still start by themselves.
- **The ground of a preview** is calm (`stageBack`): the old large shapes were drawn over it.
- **Places on the start page:** Ice, Jungle and Desert were drawn smaller than one point. Fixed.

**5.5.0, places. THE PLACE IS A ROAD YOU TRAVEL.** He refused the shapes at the edges of 5.4 ("those side things in ice confuse me, like I can touch them") and then sent two pictures, the canyon and the giant: "make places like in Subway or Temple Run, like these two, something should be going on". So:
- **Only four things on the road may look like things: you, what is black (it hurts), coins, boosts.** Everything else is ground: no shape with an edge, thin or soft, running with the road (`web/ground.js`). You feel the place by the track you leave (skate lines, wake, furrow, bent grass) and by its air (rain, sand, sparks, stars).
- **Once in every chapter the black walls close in and you fly through the place** (`web/journey.js` rules, `web/at_walls.js` looks): strait (sways), gorge (teeth grow), tube (walls swell), cloud (lightning), bones, roots, moons; everywhere also a fork and the giant of the place. Walls are cut paper: black at the edge, deeper sheets nearer to the colour of the place, and only in them lives what is beautiful.
- What bites is black, also the hungry flower (it blooms in colour only when it is fed and harmless) and the heart of the sand whirl.
- Too hard: `easy` and the widths in `journey.js` (first number gentle, second fierce). `node bots.js 30 fair` with `FIGS=strait,gorge,...` measures it.
- **Three places are new since 5.4:** Ice, Jungle, Desert (`LANDS` in game.js, looks in `web/at_lands.js`). Only gems open them. The dangers of the old places are drawn in `web/toys.js`.
- Refused before: a rocky, realistic sea, waves, a beach, light from above, and the shapes at the edges (`art/edge.py`, not built in any more).

**5.4.0, boosts.** Bubbles is gone (he did not like it). New: Boomerang, Bounce, Mirror. Rush, Hole and Beam are made new (`web/feel.js`): **no boost changes the colour of the ground any more**; Rush is felt as speed (wind, stretched light, shadows thrown aside). Every boost has five steps to buy: it lasts longer and gets stronger, the page shows now and next.

**5.4.0, dangers** (`web/moves.js`): he loves it when enemies shoot, when something comes from below, and the bars. Shooters, duel, sower, the gunner (a boss, in turns with the king), a gate that wanders, doors, turning pairs, a canyon, a flood, the snapper (it was a hand), and the giant whose mouth you must go into (his turn comes with the paths). New players meet them after chapter three. A run takes 8 of 12 chapters.

**A trap that bit us again:** a picture made point by point (`soft` in toys.js) that is painted in the middle of a run froze his phone for 2.9 seconds. Such pictures go into `warm` (one each, `Uni.warm` paints them ahead), are as coarse as they may be, and never read a colour for each point.

**5.3.1, no lag:** freezes came from the graphics chip, the first time something is drawn. `web/ready.js` shows it everything once. New things to draw must be added there. Read "ready.js" in `docs/ARCHITECTURE.md`. His phone can be measured: when `tools/watcher.alive` is fresh and his phone is connected, `tools/install.flag` installs and `tools/adb.flag` (one adb line each) answers in `tools/adb-out.txt`. The watcher now also looks at this project itself, before it only looked inside its folders.
**5.3.0, movement:** he asked for "best, proper, realistic animation". `web/soft.js` holds the physics, one line of numbers for each material (`MAT`). Too wobbly or too stiff: change `give`, `z` or `rip` there, nothing else. It must never shake when the finger rests (measured). Not checked on a phone: smoothness.
**5.3.0, looks:** Air is removed (`steam` in `GONE`), 10 characters. All forms on one picture: `docs/all-characters.png`. **Design rule, learned the hard way: one calm, simple shape that stays the same and gets richer INSIDE from form to form. No strange outlines, no added parts, no round window in the body (a helmet). And every character has its OWN world inside:** the rainbow bubble is only Slime Max, Water has the sea, Mercury mirrors a sunset. Stone keeps its lava (he asked why it has fire, but found the stone without it worse). **New, he saw the pictures and did not complain:** block "5.6" in `web/spirits.js`: Water 2 to Max, Slime 2 and 3, Mercury 1 to Max; block "5.4": Gold Max; `web/dot.js`: Dot 3. **He said good:** Diamond 1 to Max, Slime 1 and Max, Ice 1, Water 1, Stone 1 to Max. **Next, not started, he has not said yes:** Ice 2 to Max (too close to Slime Max), Iron, Fire 1 and 2 (alike). He has not yet said anything on the long one, the sounds, the crashes.

**5.2.0**, he said of 5.1: "it's good, but sometimes they crash themselves without any reason even if I am not there", the long one can be better, remove the leaf, and which forms he does not love.
- **Crashes only near you.** `yours()` in game.js: two shadows (or a shadow and a wall) crash only within `YOURS` (185) of the finger, on your decoy, or after your own throw or gust. Further away they swerve. Before, 4 of 10 crashes were far away. The pair that crashes by itself is only in the practice and the very first run (`first_`).
- **The Long One is just the small hunter, big, with a long tail** (`longOne` in foes.js, drawn with the same `body()`; `web/longone.js` is gone). He said it himself: "you can just increase the size of that small enemy". Refused: black fins, horns with teeth, a purple eel with goggle eyes, fur. New enemies: start from the shadows we have.
- **Loved, never touch:** Dot 1 to 3, Water 1 and 2, Gold 1 and 2, Air 1. **New, waiting for his answer:** Dot Max (turned inside out: the colours are the body), Water 3 (white foam on its hem) and Max (a glass drop with the sea inside), Gold 3 (a cape) and Max (a hood, two eyes look out). Refused: Air 3 and Max with the sun. They stand together near the end of `web/spirits.js`; Dot Max is in `web/dot.js`. Picture: `docs/new-looks-5.2.png`. The refused ones had angry eyes and dark bodies.
- **Leaf is gone** (key `wood`, 1100 coins and its steps are paid back). 11 characters.
- **The new first screen** (`firstShow`) is on for everybody who has never played.
- **Today** (`TODAY`, `today()`, `dayRun()` in main.js): one goal a day over all runs, done: a gift. Said once at the start of the first run of the day; progress on the end page. No streak, no guilt.
- New sounds: Stone's lava, Air's lightning, the long one coming (`long`) and biting itself (`longLoop`). Not heard by a person yet.

## Before that: 5.0 and 5.1
He said of the characters in `next/`: "it's good now, let's make this in the app, animation as good as it should be, unlock everything so I can test all." Done in 5.0.0 (versionCode 32):
- **The characters** are in the game: `web/dot.js` (Dot 1 to 3) and `web/spirits.js` (everybody else). Change them THERE now. `next/` is only the history of how they were made; `next/build_preview.py` no longer fits `web/`.
- **New powers.** Rules: `POWERS` in `web/game.js`, one small block for each (`time, reach, start, run, end`). Looks: `web/magic.js` (`ground` lies under the shadows, `over` above them). What you see is what hits.
- Keys stay as in old saves: `steam` is called Air, `gilt` is Gold.
- Happy, Angry, Sad, Scared are gone. Who had them gets the coins back once, for the steps too (`GONE`, top of `main.js`).
- **The test app** (debug build, `testApp` in `core.js`) opened everything once (`S.all = 3`): all characters at Max, boosts, places, treasures, coins, gems, hearts, gifts, shields. His save from before is kept in `drift.before`. Tap one of the four small figures on a character's page and you ARE that form. A Play Store build has none of this.
- `tools/Drift-5.0.apk` is that app, signed with the home key. It was made by putting the new page into the shell of the last app file, because no PC build ran. `tools/build-phone.bat` makes the same from the code.

**5.0.1:** he said the animation flickers on the pages. Three causes, all fixed: small figures (`mini`) were painted in another pose for each look, so they jumped when the eyes moved (now `Pal.still`: always the same pose); a figure could take over the movement of another drawing of the same character (now `Pal.soul`: found by its place, never by its number in the frame); a small figure vanished for one frame while its next look was painted. Test for it: compare each frame with the one before and after.

**5.1.0 (he said "yes, make it so everyone gives 10, or at least 9"):** built from the player test in `docs/FEEDBACK.md`.
- **First minute:** the practice teaches the trick ("Trick them"). The first run of a new player starts with two shadows that crash right before you after 2 seconds (`FIRST`, `duo`), the boosts come at 9 seconds, and no coins lie among shadows in chapter one (`fresh_`). The gentle start goes on until chapter one is beaten. You are drawn larger (`SIZE` in universes.js), the hit size is the same. Boosts unlock about twice as fast.
- **The Long One** (`summon`, `longStep` in game.js, its look is `longOne` in foes.js): the end of chapter 2, 6, 10 ... Lead it round and it bites itself. n pieces give 5 x n x n points. A boost or a power can only shorten it.
- **Brave pays:** crashes in a row 100, 300, 600 ... up to 2,800; Big, Rush chains are capped. The king gets faster with every blow.
- **End page:** names the real killer, one best deed, "Beat me" on the shared picture and in its text (no store link yet: there is no store page).
- **The new first screen** (`firstShow` in screens.js: Dot is chased, slips away, they crash) is on since 5.2.
- In the test app "How to play" is followed by the first run of a new player, as Dot, so he can see all this.
- `node names.js` finds names that are used twice, `node practice.js` plays the practice to its end. Run both before every build: both kinds of mistakes happened.

**Ask him first:** is it smooth on the phone, which power is weak or unclear, which one is too strong. Not checked on a phone: speed, vibration, sounds.

**Then:** the shadows in the same soft style, but show him a picture first. Not decided: one upgrade bar with five steps instead of Power, Lasts and Ready (our idea). Forms 1 to 3 are earned with the steps, as before.

**Decided by him:** only elements, 10 characters (Air went on 30 December). Four clearly different forms that grow into each other. Good and minimal, alive, smooth, no objects with eyes. Look at Pinterest yourself before drawing (only look). Where the older "Look" rules in this file say something else about the characters, this wins.

**A trap that bit us four times:** a new field on `Drift` with the name of a method or of another field (`shoot`, `boltT`). Search the name first, and play every character in every place for a minute before you send a build.

**Another computer:** its debug key is different, so Android can refuse to install over the app on his phone. NEVER tell him to uninstall: that erases his scores. `tools/debug.keystore` (the home key, never into git) makes `tools/build-phone.bat` fit the phone. Without it use `tools/build-test.bat` (a separate app "Drift test").

## Rolled back to 4.6 (29 December 2026)
The owner asked to go back to draft 4.6. The game (`web/*.js`, `web/build.py`, `index.html`) is that of commit `9f8fbe5` (versionName 4.6.1). versionCode is 31, so it installs over 4.11.1; the signing and the build scripts are the newer ones. Everything below about 4.7 to 4.11.1 describes commit `2c1902e`, not the game now. `web/art`, `web/dots`, `web/live`, `web/new_boosts.js` and `web/new_worlds.js` are left over from it and not built in.

## Old notes, 4.1 to 4.11.1
Only what is written about 4.6 and older is true for the game now.

**4.11.1** (speed): never rotate a whole world or a big picture each frame (it made the places page 3x slower); small icons on shelves stay one still picture. Measure with `python perf.py old=OLD.html,new=NEW.html home,orbs,finds,swipe-finds,run 1` before you send a build.

**What is new in 4.11** (29 Dec): new boost icons (`web/new_boosts.js`, `NB.draw`, used by `thing()` in universes.js), timer chips under the score (`chips()`, drawn under the shadows), the upgrade row with seconds now -> next, new worlds (`web/new_worlds.js`; `window.__worldStyle='A'` / `__runStyle='A'` show the old ones), and micro-interactions on boosts, the boosts page and the places page. Tapping an open world makes it react; the Play here button starts the run. Not checked on a phone: smoothness, vibration and sounds.

**What is new in 4.10**: one form only (`formOf` gives 0), Power/Lasts/Ready shared by all characters (each kept the best any of them had), `S.lv[boost]` 0..5 with `LVCOST`, `LVK` (+12 % a step, in `take`), `S.lk` (bits of owned looks) and `S.looks` (worn look) with `LOOKCOST`; `looks()` on the character page, `lasts()` on the boosts page.

**What is new in 4.9** (29 December, he chose one by one): Dot is the painted one (its Max picture, `PAINTED` in `web/art/adapter.js`), the other fifteen are the round dots of `web/dots/chars/*.js` (three looks each, `skin`; `S.looks[k]` will hold the chosen look, not built yet). They are painted live by `Dots` (web/dots/stage.js, wrapped by build.py). Not decided by him: the Max look during the power (taken as no). Planned next, he agreed: one form only, upgrades move from characters to the boosts, looks to unlock.

**What is new in 4.8** (29 December, he chose it from a sheet of all 16 Max forms): new painted art for all 16 characters in 4 forms, made with one agent each (`web/art/chars/*.js`, the brief is `web/art/BRIEF.md`, the kit `web/art/kit.js`). It moves on the graphics chip (`web/art/rig.js`): every layer is painted once into a texture and drawn as a soft mesh that bends, trails behind the finger, squashes and stretches on springs, blinks and fades between faces. `web/art/adapter.js` takes over `Pal.draw` for every screen; without WebGL the old drawing stays. Refused on the way: code-drawn shader characters (`web/live`, "still not good"). Not checked on a phone yet: speed, the size in a run, and whether the power and blow still read well.

**What is new since 4.1**
- Start screen, characters grid, page of one character (arrows and swipe only there), places page.
- Eating: the shadow is pulled out like taffy and swallowed. Equipment at 10 and 15 upgrade steps.
- Boosts Swing and Beam instead of Moons and Tiny. Levels made of written figures (`FORMS`), clearly harder.
- Four places (`PLACES`, `WORLD`). Six treasures open one. The test app has all of them open.
- The game over is a real blow, equipment falls off, Go on plays it backwards.
- Drawing made much lighter: see "Speed (after 4.2)" in `docs/ARCHITECTURE.md`.

**What is new in 4.4** (he asked for each of these, see the last row of `docs/HISTORY.md`)
- Mixed chapters with names, a faster start, hot streak, Bubbles, a real Hole, gifts one by one, the grid of three with the empty place, a new start screen, places as little worlds.

**What is new in 4.7** (he chose it on 28 December): characters are alive (stretch with the drag, faces react to crashes, coins and near misses, materials move); new four forms after a research brief (/docs: no costumes, one piece grown from its own material, only Gold keeps a crown; `NEWF` in pals.js, `window.__forms='old'` shows the old ones); Max powers in three beats (gather 0.15 s, hit in its own colour, one shape of its own); boosts from his notebook: Giant (was Big), Yo-yo (was Swing), new Rush icon, Hole that sucks, Crowd is your team, Beam with two hands and a charge. Weak spots he may mention: Iron's Max, Steam's and Mercury's Max power.

**What is new in 4.6** (28 December, night). His words: the empty place of the chosen one confuses, show something with a shadow; planets on the places page are too big; the boosts page more useful; the gift is not proper at the end; ask "continue" in the middle with a timer like other games; as smooth as possible; livelier characters; better places.
- The chosen one leaves a pale picture with shadow and tick (`hollow`). `facts()` on the boosts page. Worlds drawn whole and new. Characters with springs, moments, growing (`Pal.fx`, `now`, `poke`).
- After the blow: `question()` asks "Continue?" with a ring of 5 seconds (one heart, or two gems). Only then the score. The gift is one large button under the score (`giftSpot`). He asked for the timer himself, so the old rule "no countdowns" does not hold here.
- Speed: see docs/ARCHITECTURE.md.

**What is new in 4.5:** gems open places, Big is bowling (eating is refused), the flag turns over, stronger vibration, clearer places, gift and end buttons.

**Settled, do not touch without being asked**
- On the start screen: the big title, the round play, the Easy / Medium / Hard bar with the gear, the hill with boosts, characters and places. Nothing is shown while there is no score. Refused: a gold cup block, a winding road of levels, a big score above the modes, best and coins as a line under the title, coins anywhere on it (they are shown where you earn or spend them). The best score is on the flag a shadow drags.
- No arrows and no dots on the page with all characters. The chosen character leaves a pale picture of itself with a tick (an empty place confused him).
- Gifts never open by themselves.
- Numbers have a comma, never a gap.

**Not checked by a person yet:** all of 4.6 on a real phone: is it smooth now, are five seconds for "Continue?" right, are the places fun; is the vibration strong enough now or too strong, do gems come often enough, is Big fun;: is the start exciting and not too hard, is "Double!" clear, Bubbles, Hole, the sounds. Too hard: lower the second `heat` number in `MODES`, or the 0.16 in `heat`.

The debug app opens all characters and boosts and gives 99 999 coins and 5 gems, the places are closed since 4.5 (`Native.all`), because he asked for it on his phone. A release build does not.

## How he likes to work
- Rough, fast English. If a message is unclear, take the simplest reading.
- For looks: make a real picture from the game, show it, wait for his yes, then build. Three start screens were built first and refused.
- Change only what he names. What he calls good stays exactly as it is.
- Installing: see `docs/WORKFLOW.md`. The PC builds when `tools/install.flag` appears. "No connected devices" means Wireless debugging is off on his phone; then send him `app/build/outputs/apk/debug/app-debug.apk`. Never tell him to uninstall: that erases his scores.

## What could come next
1. The shadows in the same soft style: a picture first.
2. The first way to earn money: watch to continue (see the end of `docs/GAME_DESIGN.md`).
3. A Play Store release: own signing key, store pictures, privacy text (`docs/WORKFLOW.md`). Search properly whether the logo is free.
4. World top scores need a server, so ask first.
