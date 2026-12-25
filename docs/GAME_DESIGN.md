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

An average test finger (`fingers.js`) brings home about 125 a run, a beginner about 100. Coins are only earned by playing.

## Characters
You ARE the character: same drag, same size for hits (radius 9), drawn a little larger. `PALS` and `trick()` in game.js. No buttons: a trick reads how you move. The parts of the character itself show how ready it is (ears up, jaws open, spikes long). There is no ring.
The look: always the same white circle, plus two or three exact flat parts in one colour, and eyes that are half discs like the D of the logo. Each has its own eyes: Zip wide, Nib cross, Lull sleepy, Puff worried. When hit it keeps its shape and only the face changes.

| Character | Coins | Trick |
|---|---|---|
| Dot | free | None |
| Zip | 60 | Swipe fast to leap over danger |
| Nib | 150 | Go close to danger, then bite |
| Tank | 300 | Hold still to hide in your shell |
| Lull | 500 | Danger melts in your trail |
| Puff | 750 | Fill up on coins, then burst |
| Mix | 1050 | Move at danger, your tongue grabs it |
| Wisp | 1400 | Your ghost follows and strikes |
| Kit | 1800 | Curl around danger to tie it up |

Exact values (screen 412 wide):
- Zip: faster than 1300 a second over 70. Leaps 0.4 s, landing clears 100 around you, then 0.65 s safe. Ready again in 1.9 s.
- Nib: 4 close passes, then it bites the next thing that comes close.
- Tank: hides after 0.15 s of rest, 1.5 s of shell that only wears out near danger, full in 3.2 s.
- Lull: the trail lasts 1.9 s. What hits it melts in 0.4 s and cuts the trail there.
- Puff: 13 coins, then waits for danger within 80 and clears 175 around you.
- Mix: grabs what you move at, up to 140 away, then 0.3 s safe. Ready in 2.1 s.
- Wisp: the ghost is 1 s behind you.
- Kit: a good half turn round one thing within 160 ties up all within 105, then 0.7 s safe, 1 coin each. Ready in 1 s.

Rules for a new one: seen in a 3 second silent demo or it is out; no passive numbers; never better than all others; dodging stays needed. With an average test finger every one of them lives 99 to 127 % as long as the plain dot (Tank most). With a beginner, Nib and Puff are at about 90 %. Wisp and Lull are the most passive.
Owners of the 8 removed friends (`GONE`) get their coins back when the game loads.

## Goals
After a run: the next universe, the next character and one goal (`QUESTS`), each with a bar. One goal at a time, fixed pay of 25 to 60 coins, it can be swapped for free, nothing is lost by not playing.

## Showing instead of telling
Tapping an orb or a character plays a live demo. In a run, the first 3 times in Gold, Giant, Ice, Reverse, Mirror and Ribbon a dotted line shows what to do until you have done it twice. The very first time in any universe you are safe for 2 seconds. The first ice block always waits beside you.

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
| Reverse | 15 | 6.5 s, up to 3 s more | Danger flees and you hunt it | Negative flash, then lime |
| Shield | 21 | until used | Takes one hit | Normal world |
| Space | 28 | 7 s | Danger bends away from you | Night sky |
| Mirror | 36 | 8 s | A twin on the other side destroys danger | Rose and violet |
| Ribbon | 44 | 8 s | Your trail cuts | Paper and leaves |
| Storm | 53 | 7 s | Every 0.35 s lightning destroys the nearest danger | Grey cloud banks |
| Tiny | 62 | 8 s | You are a third of your size, close passes count double | Giant daisy and leaves |
| Hole | 72 | 8 s | A hole where you took the orb swallows danger | Lavender checker that sinks |
| Beat | 83 | 8.4 s | A ring bursts from you every second beat | Dance floor |
| Beam | 95 | 8 s | A light turns round you and burns danger | Night coast |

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
Home (play, best, Easy/Medium/Hard, Characters, Orbs, Scores, Settings; on the first launch only play), play, pause (resume with 3-2-1, restart, home, music, sound), game over (a poster of how you died with you on it, the score, one line of facts, then the nearest goal comes up from below; share, tap to play again), top 10 per mode, orb collection with a page for each, settings (music, sound, vibration, how to play, erase). Leaving a run early still saves its score and orbs.
