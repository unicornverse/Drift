# Game design: every rule and number

The numbers live in `web/game.js`. If this file and the code disagree, the code is right: fix this file.

## You
A dot made of something, radius 9. It moves exactly as far as your finger, from anywhere on the screen. One hit ends the run, unless you hold a shield.

## Danger: shadows that hunt you (3.1)
The owner asked for enemies that really chase. All are one family of black shadows with eyes.

| Kind | What it does |
|---|---|
| rain | Fast drops from ahead, aimed at you, leaning a little towards you while they are far |
| **chase** | Hunters. They see you (`lock`), then turn after you with a limited turning speed (`w` 1.3 to 3 rad/s, only a third of it in the first moment) for about 4 seconds. Then they are tired and fall behind |
| **pounce** | Glides up to about 200 away, stops, stares for 0.6 to 1 s, then jumps in a straight line. The direction is fixed in the last 0.17 s |
| **pack** | 3 to 5 small ones that swim together and close a circle round you |
| **maw** | The great shadow rises behind you from the bottom, follows you up to 60 % of the height, and its arms swell (warning 0.6 to 1 s), then shoot up |
| walls, blasts | A bar with one gap, always reachable. A circle warns, then explodes |
| sides, cross, fan, ring | From left and right, straight lanes, a spread, closing in from all round with two gaps |

- **Trick them:** two that cross each other crash (`wreck`), and so does a hunter that meets a drop, a wall or a blast. A crash gives coins (2 to 4), points that grow with each one in a row, and fills your ring by 8 %. A close call fills it by 5 %. So playing close is what makes you strong.
- **Order:** see Levels. From level 4 (hard: from the start) a single hunter also comes every 7 to 10 seconds in quiet waves.
- **Fairness:** everything enters from outside the screen, what would appear right beside you is dropped, everything that will hit shows it first, and a finger is always faster than a hunter.

## Gems, and Big as bowling (4.5, right where older lines disagree)
- **Gems** (`S.gems`, `g.jewels`): rare. The king leaves one. In Sea and Lava (`jewel` in `PLACES`) one lies on the road in every chapter, on the side where you are not. A gift holds one now and then (8 %). Storm and Space have none, they pay more coins. Never sold.
- They open places: Sea 3, Storm 8, Lava 15, Space 25. A full set of six treasures still opens its place for nothing. Without a heart, two gems let a run go on.
- **Coins:** Sea x 1.5, Storm x 2, Lava x 2, Space x 3.
- **Big** (`toss`, shots with `how: 'bowl'`): you are a giant and grow with each hit. Pins come in triangles of six. What you hit flies off and takes up to three others with it. At the end you land heavily and clear the ground round you. Nobody eats any more; in Scare every second catch gives a coin. The eating pictures are still in pals.js, unused.
- The test app has its places closed since 4.5 and starts with 5 gems.

## Places, drawn and played anew (after 4.5, right where older lines disagree)
The owner: "don't show too big planet, I want it to fit properly, show it like good".
- **The page:** each world is whole, with air round it (its ball is 0.3 of the width at most), your character stands on it. The next ones wait small at the sides. Below: name, what it does, one calm line (coins, gems, best), the six treasures, one button. Tried and dropped: the name on top, and all five worlds on an arc (two things to look at).
- **The worlds** (`PAINT`, `world` in screens.js): Field a path, a house, trees, clouds. Sea an island and a turning whirlpool. Storm clouds and a yellow bolt. Lava a broken crust and a volcano. Space a ring, crystals, a moon. Always in full colour; closed ones only carry a lock on the lower edge. No black in them.
- **Opening one:** it trembles, the lock springs open and falls, light runs round, your character jumps.
- **The first seconds:** a run begins in the colour of its little world, and the first words are the name of the place and what it does (`arrive` in universes.js, `startWave` in game.js).
- **Lava:** closed cracks glow. One you woke yourself throws out four coins, even if nobody was near, and burns shadows within 74 (was 58). What you, a hunter or the king tore open closes again after 1.5 to 2.6 s. The king's cracks warn 1.4 s.
- **Space:** planets are smaller (22 to 29), one broken circle shows the pull, the pale world far away is small and whole. The comet has a long tail, drops more coins, and dots show where it goes (`cometAt`).
- **Sea:** a row of coins that comes with the great wave leads through an opening, never into it. **Storm:** the flash stands at full light longer, with a yellow edge.
- `hot`: Lava 0 (was 0.1), Space 0.6 (was 0.85). Field is unchanged.

## Chapters, the start, the hot streak (4.4, right where older lines disagree)
The owner: "level" is boring, and a run should not always begin slow and easy, but be a mixture.
- **Chapters:** what was a level has a name (Arrows, Hunters, Boom, Jumpers, The pack, The deep, Both sides, Crossfire, later the twists) and the word level is never shown. `lvl` in the code is its number. The order is mixed in each run (`shuffle_`): first one of the four that explain themselves, one of the wilder four among the first four. In every fourth chapter the third wave is the king. The first three runs of a player keep the written order.
- **The start:** the first wave is hotter than the second (a sprint, then air), and `skill` (0 to 1, from the last five runs of the mode, `Game.skill()`) lifts the first five chapters, so a good player does not wait. A second kind of danger joins every middle wave.
- **Hot streak:** close calls (more the closer), crashes, breaks and brave coins fill `hot`; two seconds of nothing lets it fall. Full: 7 seconds of double points. An average bot gets it about once a minute.
- **The closest calls** stretch time for a tenth of a second, at most every 2.5 s.
- **Bubbles** (`freeze` in the code): every shadow is caught in a soap bubble, more float in. A touch bursts it and its neighbours. Every third gives a coin.
- **Hole:** shadows run a real spiral and fall in. At the end it spits a coin for each.
- **Research behind it** (Kao and others, CHI 2024, 1699 players; two Candy Crush studies): feedback should answer the player's own success, in grades, and vary; more effects everywhere make it worse; too easy gives the least flow; a near miss is exciting.

## Levels: written figures (after 4.1)
The owner: 3.1 was "much harder, too hard", 4.1 "feels easy, make it engaging, not slow and boring". So a wave is no longer random rain, but three or four **figures** (`FORMS`), each with one clear shape and always a way through. A run is a row of levels (`LEVELS`): three waves, two breaths with boosts, then a **rest** of 4.8 seconds with coins, a possible gift or treasure, and a shield after levels 1, 3, 5.

| Level | New | Waves |
|---|---|---|
| 1 | Here we go | rain, walls, rain |
| 2 | They hunt you | chase, walls, chase + rain |
| 3 | It will blow up | blasts, chase + rain, blasts + rain |
| 4 | They jump | pounce, chase + walls, **king** |
| 5 | The pack | pack, blasts + chase, pack + rain |
| 6 | Something behind you | great shadow, sides, great shadow + rain |
| 7 | From all sides | sides + chase, ring, pounce + sides |
| 8 | Crossfire | cross, fan + chase, **king** |
| 9 on | One of six ideas (`TWISTS`), none twice before all came | Two at a time, It rains coins, Only jumpers, No time to rest, Narrow gates, It comes back. Every fourth level the king |

**Figures.** Rain: vee (an arrow at you), cup (a funnel with one hole), stairs (a line with a door), comb, snake, braid, clock (they come round the clock, each where you are now), corners. Walls: slalom, pipe. Hunters: scissors (from both sides: slip through and they crash), trail, arrow. Blasts: steps (they walk over you), eye (safe in the middle, coins there), halves. Jumpers: beat (one after the other), flank. Packs: circle, jaws. Others: zip, shutter, rings, lattice, fans.
- **Shapes stand still, single ones aim.** Figures do not aim. Between them a few loose ones do, so you cannot stay in one place (`LOOSE`).
- **While it is gentle the pieces stand far apart** (`room()`): a late or clumsy finger slips through anywhere. Only when it is hot must you use the door.
- **Coins lie on the brave line:** beside the wings, in the hole of the funnel, at the inner posts of the gates, in the safe eye of the blasts.
- **Each wave ends with its strongest figure**, a little hotter than the rest.
- `NEVER` lists the pairs that are not fair together. With walls only the walls are figures.
- Easy has one kind at a time up to level 3, Medium in level 1. Hard mixes from the start.
- A run starts after 1.1 seconds, a breath lasts 2.5 to 2.9, and taking a boost starts the next wave 0.5 s later.
- What we learned from reading: tension must rise and fall, constant pressure tires; aimed and fixed danger together make movement; lines and shapes feel fair, single strays do not; difficulty as a saw, not a line.

## A goal in every level (4.1)
The owner: "easy seems too easy, the user must not get bored". Each level has one small goal (`GOALS`): grab coins, make shadows crash, close calls, take boosts, double tap, break shadows. The first four levels teach one each. Reached: points, and a **gift** in the rest. Not reached: nothing is lost.

## The king (4.1)
The boss of level 4, 8, 12 ... Big (radius 30), slow and heavy, five blows and he is beaten. He spits small hunters: make them crash into him. Your power and boosts hurt him too, once every 0.55 s. Beaten: 18 coins, a gift, and the crown for your treasures. After 24 s he leaves by himself.

## Gifts, treasures, one more chance (4.1)
- **Gifts** are earned (goal, king), never sold, never empty: coins 50 to 160 (46 %), 300 coins (12 %), any treasure you do not have (20 %), one more chance (12 %), a shield for the next run (10 %). Opened on the end screen.
- **Treasures:** 24 hidden things in four sets (`FINDS`). Each has its own condition (`seek()`), at most three a run. Each gives 100 coins. A full set **opens a place** and gives 500 coins and a heart, once. An average bot fills a set in about 25 to 35 runs, a beginner in 50 and more. `node bots.js 24 finds` measures it.
- **One more chance:** a heart lets the run go on after a hit, once a run (`Game.goOn`). No countdown, no pressure.

## Places
A place opens when its set of six treasures is full. The owner after 4.2: "those places can be good, improve to make best game play". So each is a mood of its own, with one toy, and the same rules: one to one drag, one hit, black is danger, nothing ever moves you.

| | Sea x 1.5 | Storm x 2 | Lava x 2.5 | Space x 3 |
|---|---|---|---|---|
| Toy | Whirlpool: lead shadows in. After three it spits coins in a fountain | Marked spot: lightning strikes and jumps from shadow to shadow, up to six | Closed crack: cross it, and it trembles 0.7 to 0.9 s and opens behind you. A hunter opens it under himself. It bursts: shadows within 58 burn, coins jump out | Planet: bends every path, and what it throws breaks others. Coins circle it, from level 3 sometimes with a black moon |
| Shadows | A swell carries them all to and fro | Hunters run in jerks | Hunters get faster the longer they hunt | Hunters fly fast, wide bows |
| Rhythm | The road itself swells | Silence, then two to four strikes in a row | The longer the wave, the more cracks | Wide curves, long gaps |
| Figures | mill, swell, twins, school | volley, rods, cage, march | seams, delta, grate, vents | sling, arcs, belt, eight |
| Great moment | Great wave: a crest over the whole road, light shows its two openings | Lights out: dim for 8 s, you carry a light, flashes show all | Choose a side: a chasm splits the road, coins and shadows on one side, calm on the other | A comet: follow it, coins fall off its tail |
| The king | leaves whirlpools behind him | calls lightning on you and on himself | cracks the ground round him | a small planet circles him |

- What the king does hurts him too, if you lead him back into it.
- **Level 1 begins with the toy alone**, beside you and never over you, with shadows that run into it. The middle wave of every level belongs to the place (`WORLD`), and in every second level it ends with the great moment.
- **Pay:** a hunter that dies in the danger, or any shadow that dies there within 190 of you, is a crash like any other: points that grow in a row, the ring fills (6 %), coins. What dies far away gives only one point.
- A flash of lightning hurts as long as you see it (0.26 s).
- `S.placeBest` keeps the best score of each place, over all modes.

Average bot on Medium: Field 195 s, Sea 186, Storm 182, Lava 164, Space 148, each to level 4 or 5. `node bots.js 100 places short` and `node bots.js 12 fairplace` measure it. The number `hot` in `WORLD` makes a place harder or softer.

## Difficulty
One number, `heat`, decides how many come, how fast, how sharp hunters turn, how narrow openings are and how short warnings. 0 is gentle, 1 is lively, 3 is fierce. `MODES[mode].heat` is `[start, added by each level (half of it after level 5), added by each wave inside a level]`.

| Mode | heat | Beginner bot | Average bot | Good bot |
|---|---|---|---|---|
| Easy | -0.4, 0.62, 0.12 | about 1:50 | about 4 min, level 6 to 7 | about 6:30 |
| Medium | -0.14, 0.86, 0.15 | about 1:25, level 3 | about 2:35, level 4 to 5 | about 4 min |
| Hard | 0.75, 0.88, 0.2 | about 40 s | about 1:20, level 2 to 3 | about 2:30 |

In 3.1 the average bot lived 75 s on Medium (too hard), in 4.1 five minutes and more (too easy). `node bots.js 60 fair` puts a careful player in front of every figure alone: he must live nearly always. `fingers.js` imitates a real hand and does worse than the bots (about 1 min on Medium, in 4.1 about 2 min): if people find it too hard, lower the second number of `heat`.
The very first run is gentler still: the first dart cannot hit, and it reaches normal difficulty after about 44 seconds.

## Score
Always one line, solid, at the top centre in a run (`points()` in core.js). Below it the level and three pips.

Everything is multiplied by `POINTS` (20), so scores stay about as large as before 2.0. There is no multiplier.

| What | Points before that |
|---|---|
| Each second | 2 |
| Passing close to a dart | 1 |
| Through a wall | 2 |
| Taking a boost | 5 |
| A level done | 25 for each level so far |
| A crash | 1.5 for each in a row, up to 8 |
| Destroying things | a fifth of the numbers in `kill()`, and more in a chain (not in Freeze) |

## Always forward
The world comes towards you all the time: `road` pixels a second (about 165, rising with the levels to 290, a third faster in the breath, three times as fast in Rush, standing still in Freeze). Coins, helpers, orbs, walls and blasts ride on it. Darts come mostly from ahead, some from the upper sides. The drag stays one to one.

## Coins
One kind, worth 1. A row of eight comes down every 5 to 7.5 seconds, and more lie in the figures. An average bot brings home about 300 a run on Medium (about 115 a minute, in 4.1 about 95), a beginner about 100. They buy characters and make them stronger.

## Helpers
From ahead, one at a time, about every 8 to 12 seconds of quiet play. Never while an orb works.

| Helper | What it does |
|---|---|
| Magnet | Pulls every coin within 190 for 8 s |
| Shield | Takes one hit. Every third helper. |

## Characters: what you are made of
**One rule for all:** a ring round you fills by itself (12 s), faster with close calls and crashes. Full: double tap, or tap with a second finger. While the power works nothing can hurt you, and all you touch breaks.

**Looks:** each character has its own soft, huggable shape (a flame, a drop, a mountain), soft shading and a tiny face, and grows up over four forms. Refused: Gold as a flower ("the sunflower man"), and plain balls that differ only in material ("the previous ones were better, we want to do better, not degrade", 27 December).

| Character | Coins | Double tap | Seconds | Reach |
|---|---|---|---|---|
| Dot | start | A burst | 0.5 (+0.15) | 115 (+14) |
| Fire | 100 | You burn all you touch | 2.6 (+0.4) | 24 (+4), and a burning trail |
| Water | 300 | A wave washes all away | 0.9 (+0.5) | 120 to each side (+34) |
| Ice | 500 | All near you freezes | 1.6 (+0.3) | 130 (+16). They stand still, then break |
| Stone | 700 | You smash the ground | 0.7 (+0.3) | 165 (+24) |
| Slime | 900 | They stick, then fly off | 1.7 (+0.35) | 95 (+13). At most 12 stick, then fly off and break others |
| Wood | 1100 | A ring of branches grows | 2.4 (+0.45) | a ring of 115 (+14) that stays on the ground |
| Gold (key `gilt`) | 1400 | Danger turns to coins | 2.4 (+0.4) | 105 (+14) |
| Happy | 1700 | You laugh them away | 1.2 (+0.25) | 140 (+18), a push every 0.42 s |
| Iron | 2000 | Danger bounces off | 2.6 (+0.45) | 24 (+4). What bounces off breaks others |
| Angry | 2400 | The closer, the bigger | 0.6 (+0.15) | 110 (+14), up to 80 more when danger is close |
| Steam | 2800 | You go through danger | 2 (+0.4) | nothing touches you, a puff of 70 (+10) at the end |
| Sad | 3200 | Everything slows down | 3.2 (+0.5) | the world runs at a third |
| Scared | 3600 | You jump to safety | 1.6 (+0.3) | a jump of 130 (+14); hunters go to where you were |
| Mercury | 4200 | You split into two | 2.8 (+0.5) | 24 (+4) round you and your twin |
| Diamond | 5000 | Rays of light turn round you | 2.2 (+0.4) | six rays of 150 (+20) that turn |

In brackets: for each upgrade step. **Upgrades:** three bars, five steps each: Power (reach), Lasts (time), Ready (the ring fills in 12, 10.5, 9, 8, 7, 6 s). A step costs 60, 120, 220, 380, 600. The look grows at 5, 10 and 15 steps (`formOf`), 15 is the Max form.
All that older versions sold and that is gone (friends, animals, places, magnet levels) is paid back once in coins (`GONE`, `MAGS`).



## Showing instead of telling
Tapping a boost or a character plays a live demo. The first two times you take a boost, one short line stands under its name, and the very first time you are safe for 1.6 seconds. Freeze always puts one block beside you, the first food line passes close, and Scare starts with two tired ones near you.

## The practice
New players get it before the first run, and Settings, How to play opens it for anyone. Five steps on the real field: go to 3 rings, dodge 4 darts, take 3 coins, double tap once, take a boost and play it for 4.5 s. Then the real run starts without a stop. A hit only says "Ouch". It takes about 20 to 25 s and can be skipped. Nothing in it counts, except that a new player keeps 9 coins.

## Boosts (called orbs in the code)
In 3.1 the nine orbs with their loud worlds went. The owner: "those orbs are not good, clean". Now twelve boosts. Each is one verb everybody knows, with a clean ground colour and one effect. Two different ones come down in each breath. From wave 3, every second wave also gives a single one.

| Boost | Unlocks at (boosts ever taken) | Lasts | What happens |
|---|---|---|---|
| Rush | start | 4.5 s | You shoot forward, coins pour, all you touch bursts |
| Bubbles | start | 6 s | All stand still. Break one and it runs on to the others |
| Giant (`big`) | start | 6.5 s | You are a giant: you knock them over like pins and grow with each hit, your steps ring on the ground. A stomp at the end |
| Scare | 8 | 6.5 s, up to 3 s more | They flee, tire, and you catch them |
| Bolt | 20 | 8 s | Every half second lightning strikes the nearest hunter and up to two more. You can still be hit |
| Decoy | 35 | 8 s | A double runs on its own. The hunters chase it and crash. You can still be hit |
| Yo-yo (`swing`) | 50 | 8 s | A heavy yo-yo on a stretchy string (it gives up to 178, then pulls hard; it thins, sags and quivers). Curves whip it out. What it hits hard flies on and breaks others. The string hits too |
| Bombs | 70 | 8 s | You drop bombs behind you. They go off when a shadow comes near |
| Hole | 95 | 6 s | A hole in the ground ahead of you pulls them in from 340 away. It is seen to suck: arms wind in, streaks stream in, shadows are pulled out like taffy and pop in |
| Wind | 125 | 8 s | Move: a gust blows away what is in front of you, and what is very near |
| Crowd | 160 | 8 s | Six little helpers throw themselves at shadows: you twice and the other characters you have |
| Beam | 200 | 6 s | First 0.85 s of charge (`BEAMC`): two little hands come out of you and gather light, the camera leans in, nothing can hurt you and its time does not run. Then it fires: a column of light from your hands to the top, wide at first. Move sideways and sweep the road |

- In Rush, Bubbles, Giant and Scare nothing can hurt you (and in the charge of Beam). In the others you can still be hit. In Rush and Big the wave waits.
- Two together: both work, each for at least 4 seconds.
- A newly unlocked boost is always in the first pair of the next run.

## Why people play one more
Only honest pulls, taken from research on game psychology:
- **Choice:** two boosts, and you decide.
- **Skill that shows:** trick two hunters into each other.
- **Surprise:** which boosts, which waves, two boosts at once.
- **Near goal:** the end screen shows only the one closest thing (a character, an upgrade or a boost), or something new.
- **Flow:** tension in the wave, rest in the breath.
- **Fast restart:** tap anywhere, under a second.
- **Power swing:** the thing that hunted you becomes the thing you eat.

## Look
Seven flat base colours (`COLS` in core.js). The base colour changes after every wave. Danger `#0c0c10`, you `#ffffff`. Font Unbounded 700. Text is never under 13 px and touch areas are at least 48.

## The blow
When you are hit everything stands still for a quarter of a second: one white frame with the black enemies on it, a hard thump in the hand, the music cut. Only then the camera jumps to the picture (`Game.hold`). Crashes stop time for a blink. Everything else is quiet: strong effects only for strong moments.

## Speed
Art that repeats is painted once (`sprite` in core.js) and stamped. The picture is at most 2.5 pixels a point.

## Sound
Everything is made in code in `sound.js`. One piece in D major at 116 beats a minute, about 4.4 minutes before the form repeats. Layers join as danger and waves rise, the drums stop in a breath, and each boost changes the same music, and close hunters make it tighter. Effects follow the chord that is playing.

## Screens
Home (play, best, Easy/Medium/Hard, Characters, Boosts, Scores, Settings; on the first launch only play), play, pause (resume with 3-2-1, restart, home, music, sound), game over (a poster of how you died with you on it, the score, one line of facts, then the nearest goal comes up from below; share, tap to play again), top 10 per mode, the six boosts with a demo for each, settings (music, sound, vibration, how to play, erase). Leaving a run early still saves its score and orbs.

## Money, later
Not built. Decided with the research report of 25 December 2026, so that nothing has to be torn down:
- **Watch to continue**, once a run, only after a good while. `revive()` in game.js works and is tested. A run that used it is marked `again` in the scores.
- **Double the coins** of this run for an ad, by choice.
- **Remove ads / supporter**, once. Coin packs only priced in real money.
- Never: random boxes, countdown offers, streaks, selling score, ads that open by themselves. Check Google's rules for children and the Indian and European rules before any of it.

## The test app
A debug build (the one the owner installs) opens everything once: all characters and boosts, 99 999 coins, 9 hearts (`Native.all`). A Play Store build does not.
