# Game design: every rule and number

The numbers live in `web/game.js`. If this file and the code disagree, the code is right: fix this file.

## You
A white dot, radius 9. It moves exactly as far as your finger, from anywhere on the screen. One hit ends the run, unless you hold a shield.

## Danger
| Kind | What it does |
|---|---|
| rain | Darts from the top, aimed roughly at you |
| sides | The same from left and right |
| walls | A bar across the screen with one gap, always reachable |
| blasts | A circle warns, then explodes |
| cross | Pairs of darts in straight lanes, across and then down |
| swim | Slower darts that weave |
| fan | A spread of 5 or 7 darts from one point |
| ring | Darts close in from all around, with two opposite gaps |

- **Order:** rain, sides, then walls and blasts, then cross and swim, then fan and ring. Each comes alone first (the pairs swap places by chance). From wave 9 (wave 3 on hard) two kinds can come together, never the unfair pairs walls+ring or fan+ring.
- **Length:** a wave lasts about 9 to 13 seconds, a breath about 3. Taking an orb starts the next wave 0.6 s later.
- **Fairness:** everything enters from outside the screen, and a dart that would appear right beside you is dropped.

## Difficulty
One number, `heat`, decides how many darts come, how fast, how narrow the gaps are and how short the warnings. 0 is gentle, 1 is lively, 3 is fierce. `MODES[mode].heat` is `[start, added by each of the first 8 waves, added by each later wave]`.

| Mode | heat | Beginner bot | Average bot | Good bot |
|---|---|---|---|---|
| Easy | -0.05, 0.14, 0.08 | about 80 s | about 180 s | about 270 s |
| Medium | 0.87, 0.28, 0.2 | about 50 s | about 70 s | about 100 s |
| Hard | 2.6, 1.3, 0.4 | about 16 s | about 40 s | about 46 s |

Bots are not people. Use them to notice that a change broke the balance, not to prove that it is fun.
The very first run is gentler: the first dart cannot hit, orbs appear after about 7 seconds, and it reaches normal difficulty after about 42 seconds.

More unlocked orbs make a run a little harder, but only up to 10 orbs.

## Score
| What | Points (times your multiplier) |
|---|---|
| Each second | 10 |
| Passing close to a dart | 5 |
| Big coin | 5, and the multiplier goes up by 1, to at most x9 |
| Small coin | 2 |
| Through a wall | 10 |
| Taking an orb | 25 |
| Destroying things | 5 to 20 each, and more in a chain (pops within 1.2 s) |

## Coins
| What | Coins |
|---|---|
| Big coin (waits 6 s in a ring) | 3 |
| Small coin (a curved row of 6, once in most waves) | 1, and 5 for the last one of a full row |
| Each thing eaten in the Gold universe | 1 |

An average test player brings home about 45 to 60 a run, a beginner about 25 to 30. Coins are only earned by playing.

## Friends
One flies with you. The list is `PALS` in game.js. Each has one job, seen in its shape.

| Friend | Coins | Helps |
|---|---|---|
| Tug | 40 | Pulls coins to you |
| Zip | 80 | Start at x3 |
| Nib | 120 | Eats darts that come close |
| Chip | 160 | Chews walls wider |
| Lull | 200 | Universes last longer |
| Nut | 250 | Twice as many coin rows |
| Trey | 300 | Three orbs to choose from |
| Bub | 370 | Close calls give coins |
| Tank | 450 | Start with a shield |
| Wisp | 520 | Safe longer after a universe |
| Puff | 600 | Big coins blast danger away |
| Hoot | 700 | Slows time when danger is near |
| Penny | 800 | Coins count double |
| Dawn | 1000 | Orbs right at the start |
| Mix | 1350 | Every third orb is double |
| Kit | 1800 | A new shield every 40 seconds |

Exact values: Nib every 7 s, Chip 48 wider, Lull +1.5 s, Bub 2 coins, Wisp 2.2 s, Puff within 150, Hoot 1 s at most every 6 s, Kit every 40 s.

A friend is drawn under danger and never blocks or moves you.

## The practice
New players get it before the first run, and Settings, How to play opens it for anyone. Four steps on the real field: go to 3 rings, dodge 4 darts, take 3 coins, take an orb and play its universe for 5.5 s. Then the real run starts without a stop. A hit only says "Ouch". It takes about 20 to 25 s and can be skipped. Nothing in it counts, except that a new player keeps 9 coins.

## Orbs and universes
Two orbs appear in each breath and stay 5.5 seconds. From wave 4, every third wave also gives one single orb in the middle. Taking a second orb in time runs both universes together, each for at least 3.5 seconds.

| Orb | Unlocks at (orbs ever taken) | Lasts | What happens | World |
|---|---|---|---|---|
| Slow | start | 6.5 s | Danger moves at 38% speed | Deep currents and a red ray |
| Gold | start | 6 s | Danger is coins: eat it | Crimson sunburst |
| Blast | start | instant | Clears the screen, then quiet | Shockwave |
| Giant | 4 | 6 s | You are big and crush everything | Yellow, tiny town |
| Ice | 9 | 6 s | All freezes. Break one and it runs to the others | Iceberg and low sun |
| Reverse | 14 | 6.5 s, up to 3 s more | Danger flees and you hunt it | Negative flash, then lime |
| Shield | 19 | until used | Takes one hit | Normal world |
| Space | 25 | 7 s | Danger bends away from you | Night sky |
| Mirror | 37 | 8 s | A twin on the other side destroys danger | Rose and violet |
| Ribbon | 50 | 8 s | Your trail cuts | Paper and leaves |
| Storm | 64 | 7 s | Every 0.35 s lightning destroys the nearest danger | Grey cloud banks |
| Tiny | 80 | 8 s | You are a third of your size, close passes count double | Giant daisy and leaves |
| Hole | 98 | 8 s | A hole where you took the orb swallows danger | Lavender checker that sinks |
| Beat | 118 | 8.4 s | A ring bursts from you every second beat | Dance floor |
| Beam | 140 | 8 s | A light turns round you and burns danger | Night coast |

- In Gold, Giant, Ice, Reverse and Space nothing can hurt you. In all others it still can.
- A timer ring around the dot shows the time left. In the last 1.2 s it flashes and ticks. When it ends you are safe for 0.6 to 0.8 s.
- After 8, 25 and 60 uses an orb gets a level: timed orbs last 0.7 s longer for each.
- A newly unlocked orb is always one of the first two offered in the next run.

## Why people play one more
Only honest pulls, taken from research on game psychology:
- **Choice:** two orbs, and you decide.
- **Surprise:** which orbs, which waves, two universes at once.
- **Near goal:** the end screen shows only the one closest goal (an orb or a friend), or something new.
- **Flow:** tension in the wave, rest in the breath.
- **Fast restart:** tap anywhere, under a second.
- **Power swing:** the thing that hunted you becomes the thing you eat.

## Look
Seven flat base colours (`COLS` in core.js). The base colour changes when you take a big coin. Danger `#0c0c10`, you `#ffffff`. Font Unbounded 700. Text is never under 13 px and touch areas are at least 48.

## Sound
Everything is made in code in `sound.js`. One piece in D major at 116 beats a minute, about 4.4 minutes before the form repeats. Layers join as danger and multiplier rise, the drums stop in a breath, and each universe changes the same music. Effects follow the chord that is playing.

## Screens
Home (play, best, Easy/Medium/Hard, Friends, Orbs, Scores, Settings; on the first launch only play), play, pause (resume with 3-2-1, restart, home, music, sound), game over (score, new best or rank, one goal, share, tap to play again), top 10 per mode, orb collection with a page for each, settings (music, sound, vibration, how to play, erase). Leaving a run early still saves its score and orbs.
