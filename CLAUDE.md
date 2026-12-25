# Drift: everything the next agent needs

Drift is a finished, playable one-finger Android game (version 1.4.0, 25 December 2026). Your job is to make it better without turning it into another game.

Read this file, then `docs/HISTORY.md` before you suggest any idea. Read `docs/GAME_DESIGN.md` before you change a rule and `docs/ARCHITECTURE.md` before you change code.

## The game in five lines
1. Drag anywhere: the white dot moves one to one with your finger. Black kills you in one hit.
2. Danger comes in waves of one kind, then a short breath, then the next wave.
3. In the breath two orbs appear. Take one: the universe changes its look, its music and its rule for 6 to 8 seconds.
4. Big coins raise your multiplier, up to x9. All coins are kept and unlock characters. Passing close to danger gives points.
5. Orbs you take unlock new universes, 15 in all. You play as the plain dot or one of 8 characters, each with one trick worked only by how you drag. Then "one more go".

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
- Flat bold colour, huge type, few words. Black is danger, white is you.
- Danger is always drawn on top of words and orbs. A thing that helps you is never black in the normal world.
- No clutter, no gradients or glow in the normal world, nothing that looks like generic AI art. No emoji.

**Honest and original**
- Original art, characters, music and code only. Do not copy any existing game or any picture. Pinterest and other games are for learning only.
- If you browse Pinterest on the owner's account: never save, follow or post.
- No lives, coins for real money, chests, ads, streaks or guilt. The pull comes from choice, surprise, near goals and a fast restart.

## Where things are
| Path | What |
|---|---|
| `web/logo.js` | The logo as a small drawing function. Icon files: `app/src/main/res/`, `docs/logo.svg`, `docs/icon-512.png` |
| `web/core.js` | Screen, drawing helpers, saving |
| `web/game.js` | All rules and difficulty. No drawing, so it also runs in Node |
| `web/sound.js` | Music and effects, all made in code |
| `web/universes.js` | How every universe, danger and the dot look |
| `web/pals.js` | How the eight characters look. Every one is the same white circle with two or three exact flat parts. Never a drawn mascot |
| `web/demo.js` | The live demos on the orb and character pages. They run the real rules with a scripted finger |
| `web/screens.js` | Every menu, pause, game over, scores, orbs, characters, settings, the dotted guide in a run, the words of the practice |
| `web/main.js` | Joins them: game loop, finger, scores, events |
| `web/build.py` | Joins all into `app/src/main/assets/index.html` |
| `web/fingers.js` | A model of a real finger, to measure the tricks |
| `web/bots.js`, `touch.py`, `play.py`, `lesson.py` | Tests |
| `app/src/main/java/com/jigar/drift/` | The small Android shell: full screen, vibration, share, back button |

All `web/*.js` files are joined into ONE scope, so top-level names must not clash.

## Every time you change something
1. Edit in `web/`, then `python build.py`.
2. `node bots.js` if you touched rules, `node fingers.js` if you touched a trick. `python touch.py`, `python play.py` and `python lesson.py` if you touched screens or looks. Open the pictures and look at them.
3. Raise `versionCode` in `app/build.gradle.kts`, build, install, and check it on the phone.
4. Update these documents if they are no longer true. Add what the owner said to `docs/HISTORY.md`.

## State now
**Works, checked by tests:** all screens and buttons, 15 universes, three modes, top 10 per mode, saving, damaged saves, small and large screens, back button, pausing when the app is hidden, five simulated minutes per mode without errors.

**Not checked by a person yet:** how the music and effects sound; vibration; smoothness on a real phone; the share button; whether people find Medium fair. Also not checked by a person: the practice, the coin prices and the characters and their tricks, the demos, the goals; the new logo, home page, Slow and Ice worlds and the five new orbs of 1.2 on a real phone. New in 1.4 and also not checked by a person: the characters and end screen in the hand, the sound and vibration of each trick.

## What could come next
Wait for the owner's opinion of 1.4 first. Then, most useful first:
1. Fix what they feel on the phone. Watch Zip (is the swipe speed right?), Tank (is a still finger read as still?) and Kit (do people understand the curl?). Tests cannot judge these. Wisp and Lull are the most passive.
1. Ideas kept for later: a daily run from the date without any streak, more goals, a tenth character. Only if 1.4 is liked.
2. Watch the Reverse hunt: a good test bot catches only about 5 per use, so it may feel too slow.
3. The logo was only compared with known brands from memory. Do a proper search before a store release.
3. Weaker players take about 2 orbs a run, so their unlocks come slowly. If that bores them, lower the `need` numbers in `ORBS`.
4. A Play Store release: own signing key, icon, store pictures, privacy text (see `docs/WORKFLOW.md`).
5. World top scores. This needs an online server and accounts or names, so ask first. Scores are only on the phone today.
