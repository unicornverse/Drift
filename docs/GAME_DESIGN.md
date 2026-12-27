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

## Levels (4.0)
The owner about 3.1: "the game looks much harder". He wants to breathe, and to know: easy is done, now it gets harder. So a run is a row of **levels** (`LEVELS`): three waves, two breaths with boosts, then a **rest** of 6.5 seconds with nothing dangerous, coins, and a shield after levels 1, 3, 5 ... Each level has its own ground colour and brings one new thing, first alone.

| Level | New | Waves |
|---|---|---|
| 1 | Easy start | rain, rain, walls |
| 2 | They hunt you | chase, walls, chase |
| 3 | It will blow up | blasts, chase, blasts |
| 4 | They jump | pounce, chase, **king** |
| 5 | The pack | pack, walls, pack |
| 6 | Something behind you | chase, blasts, maw |
| 7 | From all sides | sides, pounce, ring |
| 8 | Crossfire | cross, fan, **king** |
| 9 on | Faster | two together, one alone but hotter, two together. Never the unfair pairs |

In levels 12, 16, 20 ... the third wave is the king again. On hard, two come together in the middle wave from level 4 on. A run starts with 3 calm seconds with coins, a wave lasts 7 to 10.5 seconds, a breath 3.2 to 3.8. Taking a boost starts the next wave 0.6 s later.

## A goal in every level (4.1)
The owner: "easy seems too easy, the user must not get bored". Each level has one small goal (`GOALS`): grab coins, make shadows crash, close calls, take boosts, double tap, break shadows. The first four levels teach one each. Reached: points, and a **gift** in the rest. Not reached: nothing is lost.

## The king (4.1)
The boss of level 4, 8, 12 ... Big (radius 30), slow and heavy, five blows and he is beaten. He spits small hunters: make them crash into him. Your power and boosts hurt him too, once every 0.55 s. Beaten: 18 coins, a gift, and the crown for your treasures. After 24 s he leaves by himself.

## Gifts, treasures, one more chance (4.1)
- **Gifts** are earned (goal, king), never sold, never empty: coins 50 to 160 (48 %), 300 coins (13 %), a treasure (14 %), one more chance (13 %), a shield for the next run (12 %). Opened on the end screen.
- **Treasures:** 24 hidden things in four sets (`FINDS`). Each has its own condition (`seek()`), at most three a run. A full set gives 1000 coins and a heart, once.
- **One more chance:** a heart lets the run go on after a hit, once a run (`Game.goOn`). No countdown, no pressure.

## Difficulty
One number, `heat`, decides how many come, how fast, how sharp hunters turn, how narrow gaps are and how short warnings. 0 is gentle, 1 is lively, 3 is fierce. `MODES[mode].heat` is `[start, added by each level, added by each wave inside a level]`. So every level starts softer than the last one ended: climb, rest, climb.

| Mode | heat | Beginner bot | Average bot | Good bot |
|---|---|---|---|---|
| Easy | 0.12, 0.25, 0.13 | about 4 min, level 4 to 8 | about 7 min, level 7 to 10 | endless |
| Medium | 0.2, 0.35, 0.17 | about 3 min, level 4 to 6 | about 5 min, level 6 to 9 | 7 min and more |
| Hard | 0.85, 0.42, 0.2 | about 50 s, level 1 to 3 | about 2 min, level 3 to 5 | about 6 min |

In 3.1 the average bot lived 75 s on Medium, and the owner found that too hard. So a person does much worse than these bots. They show whether a change broke the balance, not whether it is fun.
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
One kind, worth 1. A row of eight comes down every 4.5 to 7 seconds. An average test finger brings home about 100 a run, a beginner about 70. They buy characters and make them stronger.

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
| Freeze | start | 6 s | All stand still. Break one and it runs on to the others |
| Big | start | 6.5 s | Each bite makes you bigger. A stomp at the end |
| Scare | 8 | 6.5 s, up to 3 s more | They flee, tire, and you catch them |
| Bolt | 20 | 8 s | Every half second lightning strikes the nearest hunter and up to two more. You can still be hit |
| Decoy | 35 | 8 s | A double runs on its own. The hunters chase it and crash. You can still be hit |
| Moons | 50 | 8 s | Three moons circle round you and smash what they touch |
| Bombs | 70 | 8 s | You drop bombs behind you. They go off when a shadow comes near |
| Hole | 95 | 6 s | A hole in the ground pulls them in from 340 away |
| Wind | 125 | 8 s | Move fast: a gust blows away what is in front of you |
| Crowd | 160 | 8 s | Six little yous throw themselves at shadows |
| Tiny | 200 | 9 s | Half the size, coins count double |

- In Rush, Freeze, Big and Scare nothing can hurt you. In the others you can still be hit. In Rush and Big the wave waits.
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
