# Game design: every rule and number

The numbers live in `web/game.js`. If this file and the code disagree, the code is right: fix this file.

## You
A dot made of something, radius 9. It moves exactly as far as your finger, from anywhere on the screen. One hit ends the run, unless you hold a shield.

## Danger: shadows that hunt you (3.1)
The owner asked for enemies that really chase. All are one family of black shadows with eyes.

| Kind | What it does |
|---|---|
| rain | Fast drops from ahead, aimed at you, leaning a little towards you while they are far |
| **chase** | Hunters. They see you (`lock`), then turn after you with a limited turning speed (`w` 1.7 to 3 rad/s) for about 5 seconds. Then they are tired and fall behind |
| **pounce** | Glides up to about 200 away, stops, stares for 0.6 to 0.8 s, then jumps in a straight line. The direction is fixed in the last 0.17 s |
| **pack** | 3 to 5 small ones that swim together and close a circle round you |
| **maw** | The great shadow rises behind you from the bottom, follows you up to 60 % of the height, and its arms swell (warning 0.6 to 0.9 s), then shoot up |
| walls, blasts | A bar with one gap, always reachable. A circle warns, then explodes |
| sides, cross, fan, ring | From left and right, straight lanes, a spread, closing in from all round with two gaps |

- **Trick them:** two that cross each other crash (`wreck`), and so does a hunter that meets a drop, a wall or a blast. A crash gives coins (2 to 4), points that grow with each one in a row, and fills your ring by 8 %. A close call fills it by 5 %. So playing close is what makes you strong.
- **Order:** rain, chase, then walls and pounce, pack and blasts, maw, sides and ring, fan and cross. Each comes alone first. From wave 9 (3 on hard) two come together, never the unfair pairs. In waves without hunters a single one still comes every 5 to 8 seconds.
- **Length:** a wave lasts about 9 to 13 seconds, a breath about 3. Taking a boost starts the next wave 0.6 s later.
- **Fairness:** everything enters from outside the screen, what would appear right beside you is dropped, everything that will hit shows it first, and a finger is always faster than a hunter.

## Difficulty
One number, `heat`, decides how many darts come, how fast, how narrow the gaps are and how short the warnings. 0 is gentle, 1 is lively, 3 is fierce. `MODES[mode].heat` is `[start, added by each of the first 8 waves, added by each later wave]`.

| Mode | heat | Beginner bot | Average bot | Good bot |
|---|---|---|---|---|
| Easy | -0.05, 0.16, 0.12 | - | - | - |
| Medium | 0.75, 0.4, 0.36 | about 45 s | about 75 s | about 120 to 200 s |
| Hard | 2.6, 1.3, 0.5 | - | - | - |

The Medium numbers are from `bots.js` (all boosts), not from people.

Bots are not people. Use them to notice that a change broke the balance, not to prove that it is fun.
The very first run is gentler: the first dart cannot hit, orbs appear after about 7 seconds, and it reaches normal difficulty after about 42 seconds.


## Score
Everything is multiplied by `POINTS` (20), so scores stay about as large as before 2.0. There is no multiplier.

| What | Points before that |
|---|---|
| Each second | 2 |
| Passing close to a dart | 1 |
| Through a wall | 2 |
| Taking a boost | 5 |
| A crash | 1.5 for each in a row, up to 8 |
| Destroying things | a fifth of the numbers in `kill()`, and more in a chain (not in Freeze) |

## Always forward
The world comes towards you all the time: `road` pixels a second (about 165, rising with the waves to 290, a third faster in the breath, three times as fast in Rush, standing still in Freeze). Coins, helpers, orbs, walls and blasts ride on it. Darts come mostly from ahead, some from the upper sides. The drag stays one to one.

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

| Character | Coins | Double tap | Lasts | Reach |
|---|---|---|---|---|
| Dot | start | a burst round you | 0.5 s (+0.15) | 115 (+14) |
| Fire | 100 | you burn all you touch, and leave a burning trail | 2.6 s (+0.4) | 24 (+4) |
| Water | 300 | a wave runs up the screen, another every 0.5 s | 0.9 s (+0.5) | 120 to each side (+34) |
| Stone | 700 | you smash the ground, then stay hard | 0.7 s (+0.3) | 165 (+24) |
| Gold (key `gilt`) | 1400 | everything near turns into coins | 2.4 s (+0.4) | 105 (+14) |

In brackets: for each upgrade step. **Upgrades:** three bars, five steps each: Power (reach), Lasts (time), Ready (the ring fills in 12, 10.5, 9, 8, 7, 6 s). A step costs 60, 120, 220, 380, 600. The look grows at 5, 10 and 15 steps (`formOf`), 15 is the Max form.
All that older versions sold and that is gone (friends, animals, places, magnet levels) is paid back once in coins (`GONE`, `MAGS`).



## Showing instead of telling
Tapping a boost or a character plays a live demo. The first two times you take a boost, one short line stands under its name, and the very first time you are safe for 1.6 seconds. Freeze always puts one block beside you, the first food line passes close, and Scare starts with two tired ones near you.

## The practice
New players get it before the first run, and Settings, How to play opens it for anyone. Five steps on the real field: go to 3 rings, dodge 4 darts, take 3 coins, double tap once, take a boost and play it for 4.5 s. Then the real run starts without a stop. A hit only says "Ouch". It takes about 20 to 25 s and can be skipped. Nothing in it counts, except that a new player keeps 9 coins.

## Boosts (called orbs in the code)
In 3.1 the nine orbs with their loud worlds went. The owner: "those orbs are not good, clean". Now six boosts. Each is one verb everybody knows, with a clean ground colour and one effect. Two different ones come down in each breath. From wave 3, every second wave also gives a single one.

| Boost | Unlocks at (boosts ever taken) | Lasts | What happens |
|---|---|---|---|
| Rush | start | 4.5 s | You shoot forward, coins pour, all you touch bursts |
| Freeze | start | 6 s | All stand still. Break one and it runs on to the others |
| Big | start | 6.5 s | Each bite makes you bigger. A stomp at the end |
| Scare | 8 | 6.5 s, up to 3 s more | They flee, tire, and you catch them |
| Bolt | 20 | 8 s | Every half second lightning strikes the nearest hunter and up to two more. You can still be hit |
| Decoy | 40 | 8 s | A double runs on its own. The hunters chase it and crash. You can still be hit |

- In Rush, Freeze, Big and Scare nothing can hurt you. In Rush and Big the wave waits.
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
