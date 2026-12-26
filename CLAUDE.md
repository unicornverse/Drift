# Drift: everything the next agent needs

Drift is a finished, playable one-finger Android game (version 2.0.0, 25 December 2026). Your job is to make it better without turning it into another game.

Read this file, then `docs/HISTORY.md` before you suggest any idea. Read `docs/GAME_DESIGN.md` before you change a rule and `docs/ARCHITECTURE.md` before you change code.

## The game in five lines
1. Drag anywhere: the white dot moves one to one with your finger. Black kills you in one hit.
2. Danger comes in waves of one kind, then a short breath, then the next wave.
3. In the breath two orbs appear. Take one: the universe changes its look, its music and its rule for 6 to 8 seconds.
4. You pick up coins, and now and then a magnet or a shield. Coins buy characters and places. A character starts every run with one thing you already know. Places only change the look.
5. Orbs are of three kinds: yellow you eat, blue it calms, pink you fight. You always choose between two kinds. Orbs you take unlock new ones, 9 in all. Then "one more go".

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
- Flat bold colour, huge type, few words. Black is danger. You are the white dot, or a colourful character with a white outline.
- Danger is always drawn on top of words and orbs. A thing that helps you is never black in the normal world.
- Never edge-to-edge square blocks, black slabs or grids of tiles in the menus (refused in 1.4). Open colour, one big hero, round shapes, one clear button. Never rows of tiny text under the end picture.
- No clutter, no gradients or glow in the normal world, nothing that looks like generic AI art. No emoji.

**Honest and original**
- Original art, characters, music and code only. Do not copy any existing game or any picture. Pinterest and other games are for learning only.
- If you browse Pinterest on the owner's account: never save, follow or post.
- He wants to earn money later, in a way that helps the player: watch to continue, double coins, no ads for a price (see the end of `docs/GAME_DESIGN.md`). Nothing of it is built. Never random boxes, fake timers or pay to win.
- No chests, streaks or guilt. The pull comes from choice, surprise, near goals and a fast restart.

## Where things are
| Path | What |
|---|---|
| `web/logo.js` | The logo as a small drawing function. Icon files: `app/src/main/res/`, `docs/logo.svg`, `docs/icon-512.png` |
| `web/core.js` | Screen, drawing helpers, saving |
| `web/game.js` | All rules and difficulty. No drawing, so it also runs in Node |
| `web/sound.js` | Music and effects, all made in code |
| `web/universes.js` | How every universe, danger and the dot look |
| `web/pals.js` | How the eight characters look. Each has its own bright colours, a white outline and a shape that says what it starts with. Few exact flat shapes, no clip-art detail |
| `web/demo.js` | The live demos on the orb and character pages. They run the real rules with a scripted finger |
| `web/screens.js` | Every menu, pause, game over, scores, orbs, characters, settings, the words of the practice |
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
**Works, checked by tests:** all screens and buttons, 9 orbs, 5 places, 8 characters, three modes, top 10 per mode, saving, damaged saves, small and large screens, back button, pausing when the app is hidden, five simulated minutes per mode without errors.

**Not checked by a person yet:** all of 2.0 on a real phone: whether Medium is fair, the sounds of coins and helpers, vibration, smoothness, the share button, whether people see at once what a character is for, whether magnet and shield come often enough, the coin prices.

## What could come next
**The owner has judged 2.0: read `docs/PLAN.md` first.** Animals and places go, elements come. Nothing of it is built. Build step 1 of the plan once he agrees. Older ideas:
1. Fix what they feel on the phone. The biggest risk: "starts with" may be too little for a character. The next idea then is every third thing you collect sets off its power (one simple rule for all), not a new finger trick.
2. Goals (three simple ones that pay coins), only if 2.0 is liked. They were cut to keep the start simple.
3. The first way to earn money: watch to continue. `revive()` is ready in the rules.
4. A Play Store release: own signing key, icon, store pictures, privacy text (see `docs/WORKFLOW.md`). Search properly whether the logo is free.
5. World top scores need a server, so ask first.
