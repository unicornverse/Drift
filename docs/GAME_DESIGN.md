# Game design: every rule and number

The numbers live in `web/game.js`. If this file and the code disagree, the code is right: fix this file.

## You
A white dot, radius 9. It moves exactly as far as your finger, from anywhere on the screen. One hit ends the run, unless you hold a shield or a waiting Blast.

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
| Easy | -0.05, 0.16, 0.12 | - | - | - |
| Medium | 0.75, 0.4, 0.36 | about 60 s | about 85 s | about 115 s |
| Hard | 2.6, 1.3, 0.5 | - | - | - |

The Medium numbers are from `fingers.js` (a model of a real finger, all orbs), not from people.

Bots are not people. Use them to notice that a change broke the balance, not to prove that it is fun.
The very first run is gentler: the first dart cannot hit, orbs appear after about 7 seconds, and it reaches normal difficulty after about 42 seconds.


## Score
Everything is multiplied by `POINTS` (20), so scores stay about as large as before 2.0. There is no multiplier.

| What | Points before that |
|---|---|
| Each second | 2 |
| Passing close to a dart | 1 |
| Through a wall | 2 |
| Taking an orb | 5 |
| Destroying things | a fifth of the numbers in `kill()`, and more in a chain (not for blue orbs) |

## Always forward
The world comes towards you all the time: `road` pixels a second (about 165, rising with the waves to 290, a third faster in the breath, standing still in Ice). Coins, helpers, orbs, walls and blasts ride on it. Darts come mostly from ahead, some from the upper sides. The drag stays one to one.

## Coins
One kind, worth 1. A row of eight comes down every 4.5 to 7 seconds. An average test finger brings home about 100 a run, a beginner about 70. They buy characters and make them stronger.

## Helpers
From ahead, one at a time, about every 8 to 12 seconds of quiet play. Never while an orb works.

| Helper | What it does |
|---|---|
| Magnet | Pulls every coin within 190 for 8 s |
| Shield | Takes one hit. Every third helper. Never together with Blast |

## Characters: what you are made of
**One rule for all:** a ring round you fills by itself (12 s). Full: double tap, or tap with a second finger. While the power works nothing can hurt you, and all you touch breaks.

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
Tapping an orb or a character plays a live demo. The first two times you take an orb, one short line stands under its name. The very first time in any world you are safe for 1.6 seconds. Ice always puts one block beside you, the first food line passes close, and the hunt starts with two tired ones near you.

## The practice
New players get it before the first run, and Settings, How to play opens it for anyone. Four steps on the real field: go to 3 rings, dodge 4 darts, take 3 coins, take an orb and play its universe for 5.5 s. Then the real run starts without a stop. A hit only says "Ouch". It takes about 20 to 25 s and can be skipped. Nothing in it counts, except that a new player keeps 9 coins.

## Orbs
Nine, of three kinds. **The two on offer are always of two kinds**, so the choice means something: rest, meal or risk. Two orbs come down in each breath, about 5.6 seconds from top to bottom. From wave 3, every second wave also gives one single orb of another kind than the one that is running. Nothing comes twice before the others of its kind have come (`bags`).

| Orb | Kind | Unlocks at (orbs ever taken) | Lasts | What happens |
|---|---|---|---|---|
| Gold rush (key `gold`) | yellow, eat | start | 6 s | Danger turns to coins, in lines that pass by: follow them. At the end all food within 8 x bites is sucked in |
| Slow | blue, calm | start | 6.5 s | Danger at 38 % speed, and two rows of coins |
| Ribbon | pink, fight | start | 8 s | Your trail cuts. Close a circle and all inside is cut |
| Blast | blue | 4 | waits | The next hit explodes and clears the screen instead of ending the run |
| Ice | blue | 10 | 6 s | All freezes. Break one and it runs to the others |
| Giant | yellow | 18 | 6 s | Each bite makes you bigger. A stomp at the end |
| Beam | pink | 28 | 8 s | A light shines where you move, and goes out when you rest |
| Hunt (key `reverse`) | yellow | 40 | 6.5 s, up to 3 s more | Danger flees, tires, and you catch it |
| Mirror | pink | 55 | 8 s | Steer your twin into danger. Go far apart and meet again: a clap clears 125 around you |

- In Gold, Giant, Ice and Hunt nothing can hurt you. In Gold and Giant the wave waits.
- The rule for any new orb: a finger that does nothing must get less than half of one that plays. Storm, Hole, Beat, Space, Tiny broke it and are gone.
- Two together: both work, each for at least 4 seconds.
- A newly unlocked orb is always in the first pair of the next run.

## Why people play one more
Only honest pulls, taken from research on game psychology:
- **Choice:** two orbs, and you decide.
- **Surprise:** which orbs, which waves, two universes at once.
- **Near goal:** the end screen shows only the one closest thing (a character, a place or an orb), or something new.
- **Flow:** tension in the wave, rest in the breath.
- **Fast restart:** tap anywhere, under a second.
- **Power swing:** the thing that hunted you becomes the thing you eat.

## Look
Seven flat base colours (`COLS` in core.js). The base colour changes after every wave. Danger `#0c0c10`, you `#ffffff`. Font Unbounded 700. Text is never under 13 px and touch areas are at least 48.

## Sound
Everything is made in code in `sound.js`. One piece in D major at 116 beats a minute, about 4.4 minutes before the form repeats. Layers join as danger and waves rise, the drums stop in a breath, and each universe changes the same music. Effects follow the chord that is playing.

## Screens
Home (play, best, Easy/Medium/Hard, Characters, Orbs, Scores, Settings; on the first launch only play), play, pause (resume with 3-2-1, restart, home, music, sound), game over (a poster of how you died with you on it, the score, one line of facts, then the nearest goal comes up from below; share, tap to play again), top 10 per mode, orb collection with a page for each, settings (music, sound, vibration, how to play, erase). Leaving a run early still saves its score and orbs.

## Money, later
Not built. Decided with the research report of 25 December 2026, so that nothing has to be torn down:
- **Watch to continue**, once a run, only after a good while. `revive()` in game.js works and is tested. A run that used it is marked `again` in the scores.
- **Double the coins** of this run for an ad, by choice.
- **Remove ads / supporter**, once. Coin packs only priced in real money.
- Never: random boxes, countdown offers, streaks, selling score, ads that open by themselves. Check Google's rules for children and the Indian and European rules before any of it.
