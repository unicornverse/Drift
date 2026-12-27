# History: what was tried and what the owner said

Read this before suggesting ideas. Do not bring back something that was refused.

## Before Drift
Several other prototypes came first (space, music, runner, hold-hands and fish games). They were refused for looking generic, being confusing, being hard to understand, or being too much like games that already exist. Then five tiny toys were made. The owner loved Drift, Tower, Pins and Jar, and chose Drift because it felt the freshest.

## Drift
| Version | Idea | What the owner said | Lesson |
|---|---|---|---|
| 0.1 | Flat colour, one dot, darts, walls, blasts, stars | "It's good" | This is the core. Protect it. Code kept in `docs/first-version/` |
| 0.2 | Earn 12 dot shapes | Alright, but could be much better | Rewards beside the game are weaker than rewards inside it |
| 0.3 | Journey through landscapes with calm stops | It breaks the flow, nobody will know what it is | Never stop the run, never change things without a clear reason |
| 0.4 | Survive until sunrise | Did not like it | Do not add a story or an end to a run |
| Side test | Ribbon, Liquid, Slow and Beat as four whole games | Liquid was good, but people will not play this way | Keep the first version and add elements to it |
| 0.5 | Orbs that change the universe | Good, but wants it refined: too hard, all at once, needs real screens | The right direction |
| 1.0 | Waves with breaths, 10 full universes, three modes, all screens, new music | How to play should be interactive and guide a new player. Stars, and even gold, give nothing: collect something with value that unlocks something. More fun things | Collecting must lead somewhere |
| 1.1 | A practice you play, coins instead of stars, eight friends that help in the run | Wants a better minimal logo, a better bottom of the home page, more orbs and friends "but good, not anything", and Slow and Ice looked like AI slop | Few big shapes and a real idea per world, never many small weak ones |
| 1.2 | New logo, home with two big tiles, Slow (red ray) and Ice (iceberg) redrawn, 5 new orbs, 8 new friends | Good, but friends do not feel like they help: maybe characters instead? How does a player know what to do in Ribbon or Ice? Show it when an orb is tapped. Research how games keep people playing | Help that is not seen does not exist. Never explain with words what can be shown |
| 1.3 | Research, then: 16 passive friends became 8 playable characters with a visible trick, live demos for every orb and character, a dotted guide the first times, three near goals after a run, orbs unlock sooner | Characters and the end screen can be much better, and it must not look like an AI made it. Use Pinterest and ChatGPT pictures for ideas, make each thing the best | One strong idea for all: you are always the white dot. Exact flat shapes, never a drawn mascot |
| 1.4 | All characters redrawn from the white dot, each with its own eyes; the end screen is a poster of how you died; new icons and character pages; every trick tuned for a real finger, with its own sound and vibration | "This is the worst." Only the character being hit on the end screen is good; the text under it is "the worst", and the square blocks of the menus must never come back. Characters and orbs need a proper guide and proper game design; nobody knows what to do with a character. Think first: what are coins, what were stars? | Polishing eight separate tricks made more to learn, not more fun. Design first, build after |
| 2.0 | Three design helpers and a research report first. He refused "only stars, no coins" and asked for the Subway Surfers shape: coins in the run, a helper now and then, characters and places to unlock, something worth buying later. So: one coin, magnet and shield, 8 characters that START a run with something you already know, 5 places, 9 orbs of three kinds. Gone: multiplier, tricks, goals, orb levels, dotted guide, 6 orbs | Animals out, places out, home layout of 1.2/1.3 back, end picture stays. Wants dots made of elements and feelings, double tap powers, upgrades like a car, gifts, pieces, chances, always moving forward | A character must be the dot itself, not an animal |
| 3.0 | First test of `docs/PLAN.md`: always forward, five characters made of something (Dot, Fire, Water, Stone, Gold), a ring that fills and a double tap, upgrades in three bars, black shadows with eyes, the home of 1.2 / 1.3 back. Animals and places gone, their coins given back | Before building he said: start, but the characters must be designed well, not like the sketch; he sent five Pinterest pins (soft round beings with tiny faces) and wants good enemies too. After playing: "good first version, now make it better". Enemies should really chase. Disliked the Max forms. "Those orbs are shit, the ribbon and all." It lags and the sound breaks at Max. A crash needs impact and vibration. Fine art, micro interactions, "not just too loud". He made a Pinterest board (drift ui) | A sketch made of icons with eyes was not good enough. Material first, face tiny. An upgrade that only adds spikes looks cheap |
| 3.1 | Hunters, pouncers, packs and a great shadow that chase you, and crash when you trick them. Nine orbs with loud worlds became six clean boosts. All characters redrawn with soft shading, four ages each, a growing-up moment. New enemies, coins, sounds, haptics. Art painted once and stamped (about 20 times less drawing), sound five times lighter | "Its good, but Gold is looking like the sunflower man." Much harder than before: wants level design, easy first, to know when easy is done, to breathe, keep the chase but in a proper way. A big score broke into two lines. Finish all the characters we decided. Pinterest, Play Store, YouTube for reference | Chasing made it too hard at once. Silhouettes that become a thing with petals read as "a man" |
| 4.0 | Levels with rests, gentler hunters, a clear score, sixteen characters with powers, hit pictures and growth, music that grows with the levels. On the way he saw a sheet of plain balls and stopped it: "previous one was better, we want to do better, not degrade" | "It is good, you did good." Missing: proper eating and touching (Big should look like eating them), each character in its own way; more boosts to unlock; hidden things and mystery boxes; Easy too easy, levels must be more engaging and never boring | Show character sheets early |
| 4.1 | Every character eats in its own way. Six more boosts (Moons, Bombs, Hole, Wind, Crowd, Tiny). A goal in each level, a king every fourth level, gifts, 24 hidden treasures, one more chance. Easy is livelier. The test app opens all characters and boosts, as he asked for his phone | Waiting for an opinion | Mystery boxes are fine when earned, never empty and never sold |

## What the owner has asked for again and again
Minimal. Smooth. Relaxing and also tense. Addictive in an honest way. The best possible UI, sound, music, animation and interaction. No mistakes in the UI. Art that does not look like AI art. A complete game, like a real one from the store. No walls of square blocks, no rows of tiny facts.

## Problems found and fixed in 1.0
Worth knowing, so they do not come back:
- A finger put down during the 3-2-1 was ignored.
- The title was measured before the font had loaded and ran off the screen. `UI.go('home')` must come after the font.
- Going home from pause threw the run away.
- Danger was hidden under captions and orbs.
- Blast and Shield orbs were black, the colour of danger.
- "Play again" could fire before a new unlock had been shown.
- Changing the screen size could leave the dot outside the screen.
- A damaged save stopped the game.
- An error in one frame stopped the whole loop. The next frame is now asked for first.
