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

## They shoot, they close, they rise (31 December 2026, `web/moves.js`)
He loves three things: shadows that shoot, what comes from below, the bars. So each has new figures. One rule: you see it coming, there is a way, and you can turn it against them. **What a shadow spits breaks other shadows** once it flew past you.

| Figure | What it does | How you turn it |
|---|---|---|
| spits, squad, cover | It stops at the top, breathes in (a shade on the ground shows where), spits 2 to 4 drops | Let hunters stand in the line |
| duel | One on each side, always as high as you, fires across | Slip out of the line: they hit each other |
| sower, sowers | Crosses the road, drops fall in an even beat, every fourth is a coin | The drops hit who hunts you |
| glide, doors | The opening wanders. Two halves open and close, open when they reach where you were | Hunters run into the bar |
| waltz | Two shadows turn round each other | Hunters run into them |
| canyon | The road is a river between two black banks, coins on the inner bends | Hunters cannot take the bends |
| surge, locks, ebb | The flood rises (a shade shows how high), waits, falls back, leaves coins | It swallows hunters |
| grab, bait, grabs | A hand rises, opens, trembles, closes. Way out: up between two fingers | It squeezes who followed you |

- **The gunner** takes turns with the king (every fourth chapter, the king first until you have the crown). A fan, a burst, and a slow heavy ball that follows you: lead it back into him, three times. He does not shoot while his ball flies. After 30 s he leaves.
- **The giant** (`wonder`): half of the runs, once, somewhere in chapters 1 to 3: as wide as the road, the only way is into its mouth, coins inside, its mouth closes behind you, it burps you out.
- Four chapters: Shooters, Open and shut, The flood, The snapper. A run takes eight of the twelve, one new one among the first three. New players (`novice`, first three chapters) meet only the old figures.
- While nothing can hurt you the banks give way to you.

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

## Ice, Jungle, Desert (31 December 2026)
Three more places. Only gems open them (`set: null` and `gems` in `PLACES`; a place without `gems` is open from the start). Order and price: Sea 3, Ice 5, Storm 8, Jungle 11, Lava 15, Desert 20, Space 25. Rules: `LANDS` at the end of `game.js`. Looks: `at_lands.js`. Everywhere: only what is black kills, exactly as large as it is drawn, and everything shows itself before.

| | Ice x 2 | Jungle x 2 | Desert x 2.5 |
|---|---|---|---|
| Toy | A black boulder. First its pale lane, 0.8 s later it rolls down it. It rolls up every shadow in its way (their eyes look out), grows, and bursts into coins | A hungry flower. Whatever comes near (you or a shadow) opens its mouth, 0.6 to 0.7 s later it snaps. Closed it is harmless. Fed with three it blooms: eight coins, and it never bites again | A sand whirl that walks from side to side. It catches up to five shadows, swings them round and throws them, golden, at the others |
| Hunters | slip on the ice and shoot past you | creep up, then dash | wind like snakes |
| Figures | alley, skate, pins, hail | garden, teeth, timber (logs with one gap, in a beat), feast | funnel, dance, caravan, hops (a small worm jumps from ring to ring) |
| Great moment | Avalanche from BELOW: light stands over its two openings, 1.75 s later it rises over the whole road | The great snake winds down the road, coins in its bends, you stay beside it | The great worm flies over the road in a bow, a ring fills where it will land. Under the bow you are safe, and there lie the coins |
| The king | rolls a boulder that bounces off the edges | leaves flowers behind him | throws a whirl that comes back to where he stood |

`node bots.js 12 frost short`, `node bots.js 10 fairplace frost` (also wild, dune).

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
| Destroying things | a fifth of the numbers in `kill()`, and more in a chain |

## Always forward
The world comes towards you all the time: `road` pixels a second (about 165, rising with the levels to 290, a third faster in the breath, three times as fast in Rush). Coins, helpers, orbs, walls and blasts ride on it. Darts come mostly from ahead, some from the upper sides. The drag stays one to one.

## Coins
One kind, worth 1. A row of eight comes down every 5 to 7.5 seconds, and more lie in the figures. An average bot brings home about 300 a run on Medium (about 115 a minute, in 4.1 about 95), a beginner about 100. They buy characters and make them stronger.

## Helpers
From ahead, one at a time, about every 8 to 12 seconds of quiet play. Never while an orb works.

| Helper | What it does |
|---|---|
| Magnet | Pulls every coin within 190 for 8 s |
| Shield | Takes one hit. Every third helper. |

## Crashes are yours (5.2)
Two shadows only crash close to you (185), on your decoy or after your own throw. Further away they miss each other. A crash is always something you did.

## Today (5.2)
One small goal a day over all runs (15 crashes, 120 coins, 6 powers, 40,000 points or 6 boosts). Done: a gift. No streak, nothing is lost when you stay away.

## The Long One (5.1)
It looks like the small hunter, only big and with a long tail.
At the end of chapter 2 and every fourth after it (the king has 4, 8, 12). Shadows that have joined head to tail: 13 pieces, about 2 more a second, 50 at most. It follows you, its loop is always 62 wide, and it gets faster. Go round, and its head hits its own body: it bursts to the tail. n pieces: 5 x n x n points (25: 3,125, 50: 12,500) and coins. After 24 seconds it leaves. Boosts and powers cut its tail, never its neck.

## Characters: what you are made of
**One rule for all:** a ring round you fills by itself (12 s), faster with close calls and crashes. Full: double tap, or tap with a second finger. While the power works nothing can hurt you, and all you touch breaks.

**Looks:** each character has its own soft, huggable shape (a flame, a drop, a mountain), soft shading and a tiny face, and grows up over four forms. Refused: Gold as a flower ("the sunflower man"), and plain balls that differ only in material ("the previous ones were better, we want to do better, not degrade", 27 December).

| Character | Coins | Double tap (5.0) | Seconds, 0 to 5 steps | Reach, 0 to 5 steps |
|---|---|---|---|---|
| Dot | start | A white line runs from one to the next and cuts them in half | 0.9 to 1.7 | 175 to 305 |
| Fire | 100 | You burn all you touch and leave a burning path (blue in Max) | 2.6 to 4.6 | 24 to 44 |
| Water | 300 | A wave rolls up the road; as wide as the screen at 5 steps | 1.1 to 3.5 | 100 to 295 to each side |
| Ice | 500 | Northern lights: all near you freezes, then shatters | 1.6 to 3.1 | 135 to 225 |
| Stone | 700 | You throw lumps of lava, each bursts | 0.8 to 2.6 | 200 to 330 |
| Slime | 900 | Tongues grab them and you swallow them | 1.9 to 3.6 | 135 to 215 |
| Gold (key `gilt`) | 1400 | They turn to gold, then to coins | 2.4 to 4.4 | 110 to 185 |
| Iron | 2000 | A magnet: you pull them in (12 at most) and shoot them at others | 2.4 to 4.4 | 130 to 215 |
| Mercury | 4200 | Your other half hunts them, a silver band holds you together | 2.8 to 5.3 | 175 to 285 |
| Diamond | 5000 | A fan of rainbow light that turns to the nearest | 2.2 to 4.2 | 260 to 500 |

In brackets: for each upgrade step. **Upgrades:** three bars, five steps each: Power (reach), Lasts (time), Ready (the ring fills in 12, 10.5, 9, 8, 7, 6 s). A step costs 60, 120, 220, 380, 600. The look grows at 5, 10 and 15 steps (`formOf`), 15 is the Max form.
All that older versions sold and that is gone (friends, animals, places, magnet levels) is paid back once in coins (`GONE`, `MAGS`).



## Showing instead of telling
Tapping a boost or a character plays a live demo. The first two times you take a boost, one short line stands under its name, and the very first time you are safe for 1.6 seconds. The first food line passes close, and Scare starts with two tired ones near you.

## The practice
New players get it before the first run, and Settings, How to play opens it for anyone. Five steps on the real field: go to 3 rings, dodge 4 darts, take 3 coins, double tap once, take a boost and play it for 4.5 s. Then the real run starts without a stop. A hit only says "Ouch". It takes about 20 to 25 s and can be skipped. Nothing in it counts, except that a new player keeps 9 coins.

## Boosts (called orbs in the code)
Fourteen boosts, each one verb everybody knows. Two different ones come down in each breath. Bubbles is gone (31 December 2026, "I don't like that bubble"), the Boomerang has its place among the first three.

| Boost (key) | Unlocks at (boosts ever taken) | Lasts, 0 to 5 steps | What happens | From step 3 | At step 5 |
|---|---|---|---|---|---|
| Rush | start | 4.5 to 7 s | You crouch, are thrown forward, and the whole road races at you: lines of shadows and coins. What you hit flies back past you. It slides out softly | reaches 34 (26) | 42 |
| **Boomerang** (`boomer`) | start | 8 to 13 s | Flies out in a wide bow through the nearest shadow and comes back to where you are now, cuts both ways. Caught, it flies again at once, 18 further each time. Every fourth it cuts gives a coin | flies 65 further | two at once |
| Big | start | 6.5 to 9 s | You are the bowling ball | 6 larger | 12 larger |
| **Stomp** (`stomp`) | 6 | 7 to 9.5 s | You jump by yourself, the finger steers where you land. Who is under you is flat, and it throws you higher. One heavy landing at the end. Safe. |
| **Rewind** (`rewind`) | 18 | 12 to 17 s | A hit: time runs back for 0.8 s, a ring clears the place, you go on. Once, twice from step 3, three times at step 5. |
| **Shots** (`gun`) | 10 | 8 to 13 s | Two small guns at your sides fire up the road, one shot every 0.11 s, left and right in turns. A shot bends to what is near its way. King: 4 hits for one heart, wall 6, bomb 2, danger of a place 5. Every fifth gives a coin | both fire at once | two more to the sides |
| Bolt | 14 | 8 to 13 s | Every half second lightning strikes the nearest and up to two more | 4 at once | 5 |
| Decoy | 22 | 8 to 13 s | A double runs on its own, hunters chase it and crash | it bursts at the end (120) | 170 |
| Swing | 32 | 8 to 13 s | A heavy ball on an elastic | ball 31 (25) | 37 |
| Bombs | 44 | 8 to 13 s | You drop bombs behind you | blast 106 (88) | 124 |
| Hole | 57 | 6 to 8.5 s | The ground ahead of you gives way and winds down. It pulls them in from 340 away, long and thin, then spits coins and closes like a mouth | 410 | 480 |
| Wind | 71 | 8 to 13 s | Move: a gust blows them away, 225 far | 270 | 315 |
| Crowd | 86 | 8 to 13 s | Six little yous throw themselves at shadows | eight | ten |
| Beam | 102 | 6 to 8.5 s | Light gathers for 0.4 s, then a column from you to the top. Sweep: it bends a little behind you. The king stops it | 42 (34) half its width | 50 |
| **Train** (`train`) | 118 | 8 to 10.5 s | What you touch joins you in a row, 10 / 13 / 16 cars. The row breaks what it touches. At the end the cars race up the road. Safe. |

- **Five steps for each** (`S.lv[key]` 0 to 5, `LVCOST` 80, 160, 300, 500, 800, `lastsFor`, `strongAt`): every step lasts longer, the third and the fifth are also stronger. Bought on the boosts page (`steps`, `seconds`, `buyStep` in screens.js). After every second run the end page offers the next step of the boost you took most. In a run: `g.steps`, `g.secs(k)`, `g.power_(k)` (0, 1, 2). `node bots.js 24 steps` measures them: with all at 5 a run gets a little longer and richer at most, and none of the bots lives forever.
- In Rush, Big, Stomp and Train nothing can hurt you. In the others you can still be hit. In Rush and Big the wave waits.
- A boost never changes the ground (he asked for it on 31 December 2026). The road keeps its colour, a soft light runs out once. The road only gets a new colour with a new chapter.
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
A debug build (the one the owner installs) opens everything once: all characters at Max, boosts, places, treasures, 99 999 coins, 50 gems, 20 hearts, 10 gifts and shields (`testApp`). There a tap on a small figure of a character makes you that form. A Play Store build does not.

## The paths (5.5.0)
A place is a road you travel. Once in every chapter (not beside the great shadow, the flood, the snapper, rings, the king or the Long One) the black walls close in for about five seconds. Whose turn it is goes round, none twice before all others have come: the path of the place, a fork, the giant of the place. A new player gets only the path of the place, from chapter two.

| Place | Path | What it does |
|---|---|---|
| Home | the canyon | bends, a hunter behind you |
| Sea | the strait | both walls sway together |
| Ice | the gorge | sharp corners, teeth of ice grow out of the walls |
| Storm | into the cloud | round lumps, lightning in the walls |
| Jungle | the roots | it winds, trunks stand in the road |
| Lava | the tube | the walls swell, first they glow |
| Desert | the bones | narrow at every rib |
| Space | moons | left, right, middle |

In the first chapters every path is wider (`easy` in journey.js). A boost or a power that makes you safe also makes the walls give way.

## The story (5.10.0): the light makes you alive
Every being has a light inside. It is its colour and its life. Without it, it is black with white eyes, but always in its own shape. The king and five small guards sleep round the only light and keep it for themselves. Yours opens one eye and sneaks up. The king opens an eye, yours quickly pretends to sleep. Then it jumps and has the light: it is alive. All wake up, get angry, and you run. We take it ourselves, and we are the brave one.
- **When you lose:** your light jumps out of you, you are black in your own shape and look after it, it flies into the play button and waits there. About one second. Play: it jumps back into you, half a second, and it brings the new colour. You can press at any moment, also in the middle.
- Two that crash lose small drops of light: the coins.
- Not with a new best (you stay alive and celebrate), not in the deep, not on the shared picture.

## New in 5.13
The characters in order of power, shells, what the places ask for, the first three runs: `docs/notes/5.13-*.md` has every rule and number.

## The golden runaway (5.15)
Once in chapter 1, 3, 5 ..., in the second wave, a little golden one comes in from above and runs away from you. For a few seconds you are the hunter. Near it, it ducks and jumps to a free spot, also over you when it is in a corner, and loses three coins. After three jumps it is tired, a ring closes round it: touch it and it bursts into eleven coins, a third of your ring is full, and shadows close to it break. Meanwhile only single shadows fall. It never hurts, and it leaves by itself after ten seconds. Not in the practice, not in the gentle first runs, not together with a joy, a king, a path or a large boost.
