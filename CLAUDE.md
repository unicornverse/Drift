# Drift: everything the next agent needs

Drift is a finished, playable one-finger Android game (version 4.6.1, rolled back on 29 December 2026). Your job is to make it better without turning it into another game.

Read this file, then `docs/HISTORY.md` before you suggest any idea. Read `docs/GAME_DESIGN.md` before you change a rule and `docs/ARCHITECTURE.md` before you change code.

## The game in five lines
1. You are a dot made of something. You always race forward. Drag anywhere: the dot moves one to one with your finger. Black kills you in one hit.
2. A run is a row of chapters with names (never called levels on the screen), in a new order each time: three waves of black shadows that hunt you, then a real rest with coins. Each chapter has one danger of its own and one small goal; every fourth ends with the king. The score stands at the top, one line. Trick two into each other and they crash: coins, points, and your ring fills.
3. A ring round you fills by itself. Full: double tap and your power breaks loose. Sixteen characters, each with its own.
4. In the breath two boosts appear. Take one of twelve, for 4 to 9 seconds: Rush, Bubbles, Giant, Scare, Bolt, Decoy, Yo-yo, Bombs, Hole, Wind, Crowd, Beam. (The code still calls them orbs, and Giant and Yo-yo are still `big` and `swing` there, so old saves stay right.)
5. Coins buy characters (one form each, three looks to buy and wear) and upgrade the tools: Power, Lasts, Ready count for every character, and every boost has five steps that make it last longer. Now and then a magnet or a shield. Gifts and hidden treasures are found on the way; six treasures or some gems open a place (Sea, Storm, Lava, Space), each with one danger of its own and more coins. Then "one more go".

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

**The rule for Max (30 December 2026, the owner: "for Max we have to think, not just big")**
- Max is a new IDEA, never more of the same. Refused again and again: bigger, longer, more folds, more colours, more glow, added parts, crowns, things that circle it.
- Say the Max in one sentence without the words bigger, more, longer, brighter. If you cannot, it is not a Max yet.
- It must change what the character means and how its power plays, and still be the same being at the same size. Taking something away can be stronger than adding.
- It must be known in one second at run size, next to the first form.
- Think first and tell him the idea in words. Then one picture. Build only after his yes.

**Honest and original**
- Original art, characters, music and code only. Do not copy any existing game or any picture. Pinterest and other games are for learning only.
- If you browse Pinterest on the owner's account: never save, follow or post.
- He wants to earn money later, in a way that helps the player: watch to continue, double coins, no ads for a price (see the end of `docs/GAME_DESIGN.md`). Nothing of it is built. Never random boxes, fake timers or pay to win.
- Gifts are earned by playing, never empty, never sold (he asked for mystery boxes for 4.1). No streaks, no guilt; the one countdown is the "Continue?" he asked for. The pull comes from choice, surprise, near goals and a fast restart.

## Where things are
| Path | What |
|---|---|
| `next/` | The new characters, not in the app yet. Start with `next/README.md` |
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

## START HERE (30 December 2026): new characters, half way
The owner continues from another computer and another Claude account. That Claude knows nothing of the old chat; everything it needs is in this file, `next/README.md` and `docs/HISTORY.md`.

**What we are doing:** he wants new characters and new powers. They are drawn and moving, but NOT in the app. Everything is in the folder `next/`:
1. Read `next/README.md` (what he likes, what he refused, how to build).
2. Look at `next/look/evolution.png` and `next/look/film.mp4`. Play `next/play.html`.
3. Ask him which ones are not right yet. He was asked on 30 December and has not answered.
4. When he says good: put the characters into `web/`, build the new Max powers, make it lighter, then the shadows in the same style. The steps are at the end of `next/README.md`.

**Decided by him:** only elements, 12 characters (Happy, Angry, Sad and Scared go out). Four clearly different forms that grow into each other. Good and minimal, alive, smooth, no objects with eyes. Look at Pinterest yourself before drawing. Where the older "Look" rules in this file say something else about the characters, this wins.

**Not decided:** one upgrade bar with five steps instead of Power, Lasts and Ready (our idea).

**The app itself** is 4.6.1 (versionCode 31), built on his PC "msi", installed file sent to him on 29 December. Nobody told us how it feels on the phone.

**Another computer:** its debug key is different, so Android can refuse to install over the app on his phone. NEVER tell him to uninstall: that erases his scores. Use `tools/build-test.bat` instead (a separate app "Drift test"), or copy the key file from the home PC by hand to `tools/debug.keystore` (never into git).

## Rolled back to 4.6 (29 December 2026)
The owner asked to go back to draft 4.6. The game (`web/*.js`, `web/build.py`, `index.html`) is that of commit `9f8fbe5` (versionName 4.6.1). versionCode is 31, so it installs over 4.11.1; the signing and the build scripts are the newer ones. Everything below about 4.7 to 4.11.1 describes commit `2c1902e`, not the game now. `web/art`, `web/dots`, `web/live`, `web/new_boosts.js` and `web/new_worlds.js` are left over from it and not built in.

## Old notes, 4.1 to 4.11.1
Only what is written about 4.6 and older is true for the game now.

**4.11.1** (speed): never rotate a whole world or a big picture each frame (it made the places page 3x slower); small icons on shelves stay one still picture. Measure with `python perf.py old=OLD.html,new=NEW.html home,orbs,finds,swipe-finds,run 1` before you send a build.

**What is new in 4.11** (29 Dec): new boost icons (`web/new_boosts.js`, `NB.draw`, used by `thing()` in universes.js), timer chips under the score (`chips()`, drawn under the shadows), the upgrade row with seconds now -> next, new worlds (`web/new_worlds.js`; `window.__worldStyle='A'` / `__runStyle='A'` show the old ones), and micro-interactions on boosts, the boosts page and the places page. Tapping an open world makes it react; the Play here button starts the run. Not checked on a phone: smoothness, vibration and sounds.

**What is new in 4.10**: one form only (`formOf` gives 0), Power/Lasts/Ready shared by all characters (each kept the best any of them had), `S.lv[boost]` 0..5 with `LVCOST`, `LVK` (+12 % a step, in `take`), `S.lk` (bits of owned looks) and `S.looks` (worn look) with `LOOKCOST`; `looks()` on the character page, `lasts()` on the boosts page.

**What is new in 4.9** (29 December, he chose one by one): Dot is the painted one (its Max picture, `PAINTED` in `web/art/adapter.js`), the other fifteen are the round dots of `web/dots/chars/*.js` (three looks each, `skin`; `S.looks[k]` will hold the chosen look, not built yet). They are painted live by `Dots` (web/dots/stage.js, wrapped by build.py). Not decided by him: the Max look during the power (taken as no). Planned next, he agreed: one form only, upgrades move from characters to the boosts, looks to unlock.

**What is new in 4.8** (29 December, he chose it from a sheet of all 16 Max forms): new painted art for all 16 characters in 4 forms, made with one agent each (`web/art/chars/*.js`, the brief is `web/art/BRIEF.md`, the kit `web/art/kit.js`). It moves on the graphics chip (`web/art/rig.js`): every layer is painted once into a texture and drawn as a soft mesh that bends, trails behind the finger, squashes and stretches on springs, blinks and fades between faces. `web/art/adapter.js` takes over `Pal.draw` for every screen; without WebGL the old drawing stays. Refused on the way: code-drawn shader characters (`web/live`, "still not good"). Not checked on a phone yet: speed, the size in a run, and whether the power and blow still read well.

**What is new since 4.1**
- Start screen, characters grid, page of one character (arrows and swipe only there), places page.
- Eating: the shadow is pulled out like taffy and swallowed. Equipment at 10 and 15 upgrade steps.
- Boosts Swing and Beam instead of Moons and Tiny. Levels made of written figures (`FORMS`), clearly harder.
- Four places (`PLACES`, `WORLD`). Six treasures open one. The test app has all of them open.
- The game over is a real blow, equipment falls off, Go on plays it backwards.
- Drawing made much lighter: see "Speed (after 4.2)" in `docs/ARCHITECTURE.md`.

**What is new in 4.4** (he asked for each of these, see the last row of `docs/HISTORY.md`)
- Mixed chapters with names, a faster start, hot streak, Bubbles, a real Hole, gifts one by one, the grid of three with the empty place, a new start screen, places as little worlds.

**What is new in 4.7** (he chose it on 28 December): characters are alive (stretch with the drag, faces react to crashes, coins and near misses, materials move); new four forms after a research brief (/docs: no costumes, one piece grown from its own material, only Gold keeps a crown; `NEWF` in pals.js, `window.__forms='old'` shows the old ones); Max powers in three beats (gather 0.15 s, hit in its own colour, one shape of its own); boosts from his notebook: Giant (was Big), Yo-yo (was Swing), new Rush icon, Hole that sucks, Crowd is your team, Beam with two hands and a charge. Weak spots he may mention: Iron's Max, Steam's and Mercury's Max power.

**What is new in 4.6** (28 December, night). His words: the empty place of the chosen one confuses, show something with a shadow; planets on the places page are too big; the boosts page more useful; the gift is not proper at the end; ask "continue" in the middle with a timer like other games; as smooth as possible; livelier characters; better places.
- The chosen one leaves a pale picture with shadow and tick (`hollow`). `facts()` on the boosts page. Worlds drawn whole and new. Characters with springs, moments, growing (`Pal.fx`, `now`, `poke`).
- After the blow: `question()` asks "Continue?" with a ring of 5 seconds (one heart, or two gems). Only then the score. The gift is one large button under the score (`giftSpot`). He asked for the timer himself, so the old rule "no countdowns" does not hold here.
- Speed: see docs/ARCHITECTURE.md.

**What is new in 4.5:** gems open places, Big is bowling (eating is refused), the flag turns over, stronger vibration, clearer places, gift and end buttons.

**Settled, do not touch without being asked**
- On the start screen: the big title, the round play, the Easy / Medium / Hard bar with the gear, the hill with boosts, characters and places. Nothing is shown while there is no score. Refused: a gold cup block, a winding road of levels, a big score above the modes, best and coins as a line under the title, coins anywhere on it (they are shown where you earn or spend them). The best score is on the flag a shadow drags.
- No arrows and no dots on the page with all characters. The chosen character leaves a pale picture of itself with a tick (an empty place confused him).
- Gifts never open by themselves.
- Numbers have a comma, never a gap.

**Not checked by a person yet:** all of 4.6 on a real phone: is it smooth now, are five seconds for "Continue?" right, are the places fun; is the vibration strong enough now or too strong, do gems come often enough, is Big fun;: is the start exciting and not too hard, is "Double!" clear, Bubbles, Hole, the sounds. Too hard: lower the second `heat` number in `MODES`, or the 0.16 in `heat`.

The debug app opens all characters and boosts and gives 99 999 coins and 5 gems, the places are closed since 4.5 (`Native.all`), because he asked for it on his phone. A release build does not.

## How he likes to work
- Rough, fast English. If a message is unclear, take the simplest reading.
- For looks: make a real picture from the game, show it, wait for his yes, then build. Three start screens were built first and refused.
- Change only what he names. What he calls good stays exactly as it is.
- Installing: see `docs/WORKFLOW.md`. The PC builds when `tools/install.flag` appears. "No connected devices" means Wireless debugging is off on his phone; then send him `app/build/outputs/apk/debug/app-debug.apk`. Never tell him to uninstall: that erases his scores.

## What could come next
0. The new characters and powers (see START HERE). This comes first.
1. Fix what he feels in 4.6.
2. The first way to earn money: watch to continue (see the end of `docs/GAME_DESIGN.md`).
3. A Play Store release: own signing key, store pictures, privacy text (`docs/WORKFLOW.md`). Search properly whether the logo is free.
4. World top scores need a server, so ask first.
