# Drift: everything the next agent needs

Drift is a finished, playable one-finger Android game (version 4.3.1, 27 December 2026). Your job is to make it better without turning it into another game.

Read this file, then `docs/HISTORY.md` before you suggest any idea. Read `docs/GAME_DESIGN.md` before you change a rule and `docs/ARCHITECTURE.md` before you change code.

## The game in five lines
1. You are a dot made of something. You always race forward. Drag anywhere: the dot moves one to one with your finger. Black kills you in one hit.
2. A run is a row of levels: three waves of black shadows that hunt you, then a real rest with coins. Each level brings one new danger and one small goal; every fourth ends with the king. The score stands at the top, one line. Trick two into each other and they crash: coins, points, and your ring fills.
3. A ring round you fills by itself. Full: double tap and your power breaks loose. Sixteen characters, each with its own.
4. In the breath two boosts appear. Take one of twelve, for 4 to 9 seconds: Rush, Freeze, Big, Scare, Bolt, Decoy, Swing, Bombs, Hole, Wind, Crowd, Beam. (The code still calls them orbs.)
5. Coins buy characters and make them stronger, like a car: Power, Lasts, Ready, five steps each. Now and then a magnet or a shield. Gifts and hidden treasures are found on the way; six treasures open a place (Sea, Storm, Lava, Space), each with one danger of its own and more coins. Then "one more go".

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

**Honest and original**
- Original art, characters, music and code only. Do not copy any existing game or any picture. Pinterest and other games are for learning only.
- If you browse Pinterest on the owner's account: never save, follow or post.
- He wants to earn money later, in a way that helps the player: watch to continue, double coins, no ads for a price (see the end of `docs/GAME_DESIGN.md`). Nothing of it is built. Never random boxes, fake timers or pay to win.
- Gifts are earned by playing, never empty, never sold (he asked for mystery boxes for 4.1). No streaks, no countdowns, no guilt. The pull comes from choice, surprise, near goals and a fast restart.

## Where things are
| Path | What |
|---|---|
| `web/logo.js` | The logo as a small drawing function. Icon files: `app/src/main/res/`, `docs/logo.svg`, `docs/icon-512.png` |
| `web/core.js` | Screen, drawing helpers, saving |
| `web/game.js` | All rules and difficulty. No drawing, so it also runs in Node |
| `web/sound.js` | Music and effects, all made in code |
| `web/foes.js` | How the enemies look, move and break |
| `web/things.js` | How gifts, hearts and the 24 treasures look |
| `web/universes.js` | The ground, boosts, coins, powers and the player in a run |
| `web/pals.js` | How the sixteen characters look, in four forms each (they grow with upgrades), and how each is hit |
| `web/demo.js` | The live demos on the boost and character pages. They run the real rules with a scripted finger |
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

## Start here (handover, 27 December 2026, version 4.3.1)
The owner changed to another Claude account. You continue from this point.

**Is everything in GitHub?** 4.2 to 4.3.1 were made without access to git. If `git log` does not show "Drift 4.3.1", ask him to double-click `push-to-github.bat` in the project folder, or commit and push the open changes yourself.

**What is new since 4.1**
- Start screen, characters grid, page of one character (arrows and swipe only there), places page.
- Eating: the shadow is pulled out like taffy and swallowed. Equipment at 10 and 15 upgrade steps.
- Boosts Swing and Beam instead of Moons and Tiny. Levels made of written figures (`FORMS`), clearly harder.
- Four places (`PLACES`, `WORLD`). Six treasures open one. The test app has all of them open.
- The game over is a real blow, equipment falls off, Go on plays it backwards.
- Drawing made much lighter: see "Speed (after 4.2)" in `docs/ARCHITECTURE.md`.

**Settled, do not touch without being asked**
- The start screen. He refused a gold cup block, a winding road of levels, a big score above the modes, and plain words instead of the Easy / Medium / Hard bar. He said yes to: title, best and coins in one line under it, play, the bar with the gear, the hill with boosts, characters and places. Nothing is shown while there is no score.
- No arrows and no dots on the page with all characters.

**First thing to do:** ask him how 4.3.1 plays. His answers were still open: is it smooth now (and if not, on which screen), which place is fun and which is boring, is any place too hard. Do not start new features before that.

**Not checked by a person yet:** 4.3.1 on a real phone. Smoothness was only measured on a computer. Sounds, vibration and the pull of the places were never judged. In the tests with bots:
- Medium: beginner about 1:35, average about 3:20, good about 4 minutes. The model of a human finger lives under a minute. Too hard: lower the second `heat` number in `MODES`.
- The places are heavier to draw than the field. On a slow phone (`V.Q < 1`) the second ground sheet is left out (`LESS` in universes.js).
- Three Lava figures are the least fair (a careful bot survives 84 to 88 %). Wind is the weakest boost.

The debug app opens all characters, boosts and places, and gives 99 999 coins (`Native.all`), because he asked for it on his phone. A release build does not.

## How he likes to work
- Rough, fast English. If a message is unclear, take the simplest reading.
- For looks: make a real picture from the game, show it, wait for his yes, then build. Three start screens were built first and refused.
- Change only what he names. What he calls good stays exactly as it is.
- Installing: see `docs/WORKFLOW.md`. The PC builds when `tools/install.flag` appears. "No connected devices" means Wireless debugging is off on his phone; then send him `app/build/outputs/apk/debug/app-debug.apk`. Never tell him to uninstall: that erases his scores.

## What could come next
1. Fix what he feels in 4.3.1.
2. The first way to earn money: watch to continue (see the end of `docs/GAME_DESIGN.md`).
3. A Play Store release: own signing key, store pictures, privacy text (`docs/WORKFLOW.md`). Search properly whether the logo is free.
4. World top scores need a server, so ask first.
