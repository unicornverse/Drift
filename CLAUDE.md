# Drift: everything the next agent needs

Drift is a finished, playable one-finger Android game (version 4.1.0, 27 December 2026). Your job is to make it better without turning it into another game.

Read this file, then `docs/HISTORY.md` before you suggest any idea. Read `docs/GAME_DESIGN.md` before you change a rule and `docs/ARCHITECTURE.md` before you change code.

## The game in five lines
1. You are a dot made of something. You always race forward. Drag anywhere: the dot moves one to one with your finger. Black kills you in one hit.
2. A run is a row of levels: three waves of black shadows that hunt you, then a real rest with coins. Each level brings one new danger and one small goal; every fourth ends with the king. The score stands at the top, one line. Trick two into each other and they crash: coins, points, and your ring fills.
3. A ring round you fills by itself. Full: double tap and your power breaks loose. Sixteen characters, each with its own.
4. In the breath two boosts appear. Take one of twelve, for 4 to 9 seconds: Rush, Freeze, Big, Scare, Bolt, Decoy, Moons, Bombs, Hole, Wind, Crowd, Tiny. (The code still calls them orbs.)
5. Coins buy characters and make them stronger, like a car: Power, Lasts, Ready, five steps each. Now and then a magnet or a shield. Gifts and hidden treasures are found on the way. Then "one more go".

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
- Characters, boosts and coins are soft-shaded (gentle gradients, one highlight). A character grows UP over its four forms: silhouette and attitude change, details never pile up. The ground stays flat colour.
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
| `web/bots.js`, `touch.py`, `play.py`, `lesson.py` | Tests |
| `app/src/main/java/com/jigar/drift/` | The small Android shell: full screen, share, back button, and `Haptics.kt` for all vibration |

All `web/*.js` files are joined into ONE scope, so top-level names must not clash.

**Speed:** what repeats in a run is painted once with `sprite()` and shown with `stamp()` (core.js). Never build complicated paths, gradients, shadows or clips each frame. The phone lagged in 3.0 because of that.

## Every time you change something
1. Edit in `web/`, then `python build.py`. Many lines are long: a `//` comment in the middle of one switches off the rest of it (it happened twice). Use `/* */` there.
2. `node bots.js` if you touched rules, `node fingers.js` if you touched a trick. `python touch.py`, `python play.py` and `python lesson.py` if you touched screens or looks. Open the pictures and look at them.
3. Raise `versionCode` in `app/build.gradle.kts`, build, install, and check it on the phone.
4. Update these documents if they are no longer true. Add what the owner said to `docs/HISTORY.md`.

## State now
The debug app opens all characters and boosts once and gives 99 999 coins (`Native.all`), because the owner asked for it on his phone. A release build does not.

**Works, checked by tests:** all screens and buttons, 12 boosts, eating, goals, the king, gifts, treasures, one more chance, hunters, crashes, the great shadow, levels and rests, 16 characters with their powers and upgrades, double tap (also with a second finger), coins given back for old animals and places, three modes, top 10 per mode, saving, damaged saves, small and large screens, back button, pausing when the app is hidden, five simulated minutes per mode without errors.

**Not checked by a person yet:** all of 4.1 on a real phone: whether the difficulty now feels right (bots only show that nothing is broken), the new sounds and vibrations, smoothness, prices of the characters.

## What could come next
Wait for what the owner says about 4.1, then follow `docs/PLAN.md`:
1. Fix what they feel on the phone. He liked 3.0 as "a good first version" and said nothing bad about the double tap.
2. Roads. Then the first way to earn money: watch to continue.
3. A Play Store release: own signing key, icon, store pictures, privacy text (see `docs/WORKFLOW.md`). Search properly whether the logo is free.
4. World top scores need a server, so ask first.
