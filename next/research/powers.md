# Powers and upgrades: what they do now, what others do, what to change

29 December 2026. 18 web calls. Web pages were read through a summarising tool, so wording from them is paraphrased.
Marks: **[source]** a page says it, **[code]** read or calculated from `web/game.js`, **[inference]** my own judgement.

Note: the working copy `/home/claude/drift` is the 4.6 code (the last line of HISTORY.md says the owner rolled back from 4.11.1). The CLAUDE.md I was given still describes 4.11.1. In 4.6 every character has its own three bars, and that is what is judged here.

## 1. The honest answer to the owner

**"What is Water at its highest actually providing?"** [code]

| | New Water | Water with all bars full |
|---|---|---|
| Waves for one double tap | 2 | 7 |
| How wide | 120 to each side of you | 290 to each side (whole phone from the middle) |
| How long you are safe | 0.9 s | 3.4 s |
| Ring fills by itself in | 12 s | 6 s |

So full Water is strong: seven waves in a row, about the whole screen. Nothing in the menu says so. The word "Lasts" hides the best part, that each step adds one more wave.

**"What do Power, Lasts and Ready do?"** Reach, seconds, and how soon the ring is full. But the same word means something different for each character, and sometimes nothing: [code]

- **Sad: the Power bar does nothing.** Its reach is 20 at every step, and slow time never uses reach. All five steps cost 1,380 coins. This is a bug or an oversight; fix it whatever else is decided.
- **Dot, Stone, Angry: Lasts does not make the blast last longer.** The blast happens once. Lasts only adds safe time (Dot 0.5 to 1.25 s).
- **Fire, Iron, Mercury: a Power step is 4 points of reach.** Hard to notice one at a time.
- **Steam: Power only grows the puff at the end.**
- **Water: from the middle of a 360-wide phone, two Power steps already cover the width.** The other three only help when you stand near an edge.

One character full costs 4,140 coins, about 14 average runs at the 300 coins a run in GAME_DESIGN.md. All sixteen: 66,240 coins, about 220 runs, with 240 separate steps. [code, arithmetic]

**Balance risk already there** [code]: share of time the power is on if only the clock fills the ring. Close calls and crashes push it higher.

| | New | Full |
|---|---|---|
| Dot | 4 % | 17 % |
| Angry | 5 % | 18 % |
| Stone | 6 % | 27 % |
| Happy | 9 % | 29 % |
| Water | 7 % | 36 % |
| Ice, Scared | 12 % | 34 % |
| Slime | 12 % | 37 % |
| Steam | 14 % | 40 % |
| Diamond | 15 % | 41 % |
| Gold | 17 % | 42 % |
| Fire | 18 % | 43 % |
| Wood | 17 % | 44 % |
| Iron | 18 % | 45 % |
| Mercury | 19 % | 47 % |
| Sad | 21 % | 49 % |

GAME_DESIGN.md says nothing can hurt you while a power works. So "longer" plus "sooner" makes full characters safe for almost half the run, which eats into the pure dodging the owner wants protected. [inference]

## 2. What successful games do

**Clash Royale: evolutions are new behaviour.** Supercell presents them as new powers for cards you own. Skeletons make more skeletons when they hit; Royal Giant's shot pushes back what is near. Drops above the card fill up as you play it, and evolved cards look different and carry a purple mark. [source: https://supercell.com/en/games/clashroyale/blog/release-notes/card-evolution-2/]

**Brawl Stars: the last big upgrade changes the Super.** Hypercharge comes at Power Level 11. It gives speed, damage and shield for a short time, changes the Super, and wraps the character in purple flame. Bo drops 5 mines instead of 3; Gene's one hand becomes three. [source: https://mobilematters.gg/brawl-stars/all-brawler-hypercharges-brawl-stars]
- The changes can be counted or seen at a glance. That is why they fit in a few words. [inference]

**Brawl Stars: one idea for each character.** One of the designer's five pillars is iconic simplicity: choose one thing and stay with it. This is about character design in general, not powers only. [source: https://www.pocketgamer.biz/5-creative-pillars-for-designing-brawlers-in-supercells-brawl-stars]

**Vampire Survivors: many small steps, then a transformation.** Most evolutions need a weapon at level 8 plus a certain item. The knife becomes an endless stream; the axe goes out in all directions. [source: https://www.androidpolice.com/vampire-survivors-weapon-evolution-guide/]
- One analyst finds the ordinary weapon upgrades unexciting, and says players do not notice the permanent stat growth and credit their own skill. The same writer credits the steady small gains for the smooth pace. [source, one person's opinion: https://jboger.substack.com/p/the-secret-sauce-of-vampire-survivors]

**Subway Surfers: one upgrade, one meaning.** Upgrades only make a pick-up last longer: 5 more seconds a step, for 500, 1,000, 3,000, 10,000 and 60,000 coins. [source, a fan wiki that is unclear on whether there are 5 or 6 levels: https://subwaysurf.fandom.com/wiki/Power-Ups]
- It is clear because seconds are the only thing that changes. It works for a pick-up; it is a weak "wow" for a character. [inference]

**Jetpack Joyride: gadgets mostly do one new thing.** You wear two. One lets you bounce off the floor, another pulls coins to you. [source: https://www.halfbrick.com/blog/in-depth-jetpack-joyride-gadgets]

**Big steps beat small ones.** Larian's head of production, on Baldur's Gate 3: a robe with 4.5 % more fire damage is not exciting, so they use 50 or 100 %. [source: https://gamedeveloper.com/design/baldur-s-gate-3-s-item-balancing-went-big-because-small-stat-changes-are-not-cool-]

**Do not mix strong and weak upgrades in one shop.** Josh Bycer calls that a false choice, and warns of upgrades that turn out to be traps. He praises Ghostbusters (2009), where every upgrade is a plain gain and you get them all in the end. [source: https://gamedeveloper.com/design/how-to-power-up-players-with-upgrades]
- Drift has exactly this problem: Sad's Power bar is a pure trap. [inference]

## 3. The questions, answered

| Question | Answer | Basis |
|---|---|---|
| Numbers or new behaviour? | Both, but the memorable steps must be new behaviour | Clash Royale, Brawl Stars, Vampire Survivors |
| How many levels? | Five. Games range from 1 evolution to 8 or 11 levels, so no number is proven. Five gives near goals and few enough to name each one | inference |
| One track or three bars? | One. Three bars ask "which?" when the player does not know what any of them does | inference, supported by Bycer |
| How to show it? | Play it: the power as it is, then with the next step. One sentence. The live demo already uses the bought steps | code, inference; I found no source on previews |
| How to make Max special? | Change what the power does and how you look, with one colour or shape kept for Max | Hypercharge, Evolutions |
| Readable on a phone? | One shape and one motion per power; the edge you see is the edge that hits; nothing black; danger drawn on top | inference and Drift's own rules; no source found |
| Balance of sixteen? | Give each a different job, keep the ring the same for all, and cap the time a power is on. Measure with `bots.js` | inference |

**Pitfalls**
- Steps nobody can see (4 points of reach).
- The same word with sixteen meanings.
- Max that is only bigger. HISTORY 4.1: he complained that Max forms only get bigger. 3.0: spikes alone look cheap.
- Sixteen complicated tricks. HISTORY 1.4: polishing eight tricks "made more to learn, not more fun". So each new trick must grow out of the same verb.
- Everybody's Max clearing the whole screen: then all sixteen feel the same.
- Safe time that replaces dodging.

## 4. Recommendation

**One bar for each character, five steps. Every step says in one short sentence what you get. Step 3 adds a new trick, step 5 is Max.** Power, Lasts and Ready disappear as words.

| Step | Same for everyone | What the button says (Water) |
|---|---|---|
| Start | The power | "A wave washes all away" |
| 1 | Bigger | "Wider waves" |
| 2 | Ready sooner | "Ready faster" |
| 3 | **New trick**, new look | "NEW: the wave comes back" |
| 4 | More of it | "More waves" |
| 5 | **MAX**, full look | "MAX: waves wash the whole screen, up and back" |

A 10-year-old learns one rule: *fill the bar, your power gets better; the third step is a new trick, the last one is the best.*

### The screen
1. The character, its name, one line: "Double tap: a wave washes all away".
2. One bar with five round steps. The third and fifth are larger and show a small picture of the look you get.
3. Under it only the next step: "Next: wider waves", and one button with the price. Never a list of all five.
4. The live demo plays **now**, then **next**, with one word in the corner. A tap on step 3 or 5 plays that one, even before you own it.
5. After buying, the new power goes off at once on the page.

No percent signs and no seconds. In a run nothing is explained and nothing stops.

### Sixteen new tricks (drafts to try, not tested) [inference]

| Character | Start | Step 3: new trick | Step 5: Max |
|---|---|---|---|
| Dot | A burst | What you pop, pops too | Pops run on from shadow to shadow |
| Fire | You burn all you touch | Your fire trail stays longer | A wide road of fire behind you |
| Water | A wave washes all away | The wave comes back | Waves wash the whole screen, up and back |
| Ice | All near you freezes | Ice breaks and the splinters hit others | Everything you see freezes |
| Stone | You smash the ground | The ground shakes twice | Cracks run out and swallow shadows |
| Slime | They stick, then fly off | You throw them where you are going | Twice as many stick, one giant throw |
| Wood | A ring of branches grows | The ring grows outward | A second ring round the first |
| Gold | Danger turns to coins | The coins fly to you | Two coins for each |
| Happy | You laugh them away | They bump into each other and crash | Your laugh gets louder each time |
| Iron | Danger bounces off | What bounces off flies at another shadow | It bounces on to three more |
| Angry | The closer, the bigger | A second, angrier blast | Each shadow you hit makes it bigger |
| Steam | You go through danger | What you go through gets lost in fog | A long cloud behind you hides you |
| Sad | Everything slows down | Slow shadows cry and shrink | Tears fall and wash them away |
| Scared | You jump to safety | Your ghost goes BOO | You can jump twice |
| Mercury | You split into two | Your two halves are joined by a line that cuts | You split into three |
| Diamond | Rays of light turn round you | Rays jump on from what they hit | More rays, all colours |

Risks to check: Gold's coins (cap them for each use), Scared's second jump (must not confuse with double tap; let it happen by itself), Mercury's third body (readability).

### Numbers to start from [inference]
- Reach: the present full value by step 4, split between steps 1 and 4 so each jump is easy to see.
- Ring: 12 s at the start, 9 s at step 2, 7 s at Max (now 6).
- Time: raise it less than now. Aim for the power to be on at most about a third of the time from the clock alone. Let bots confirm or change this.
- Prices: 240, 480, 780, 1,120, 1,520. Together 4,140, the same as today.
- Looks: small change at step 1, second at 3, full at 5. That uses the four forms that exist.
- Old saves: steps bought divided by three, rounded up, so nobody loses a level. Steps of Sad's Power bar are paid back in coins.
- Coins only. No random boxes, nothing sold for money.

### Order of work
1. Today: fix or refund Sad's Power bar.
2. Build Dot, Water and Sad only, with the new page. Put it on his phone. Ask one question: "what does the next step give you?" If he cannot answer in two seconds, the page is still wrong.
3. Only then the other thirteen, with `node bots.js` for each.

### One thing to ask the owner first
In 4.9 he said "Like Subway: we upgrade the tools, not the characters", then rolled everything back without a reason. This plan upgrades characters. If he still means that sentence, keep characters at one level and use the same five-step bar on the boosts.

## 5. Not verified
- No usable source was opened for Archero, Survivor.io or Hades; nothing above rests on them.
- No source found on power telegraphs on phones, on before/after previews, or on balancing sixteen characters.
- The RoyaleAPI page on evolutions did not open.
- The Clash Royale and Brawl Stars examples may have been rebalanced since.
- The sixteen tricks and the numbers in section 4 have not been played or run through the bots.
