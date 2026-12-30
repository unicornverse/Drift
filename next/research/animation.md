# Drift: characters that look premium and feel alive
Research and production recipe, 29 December 2026.

**How to read the labels**
- **[S]** = a source says it, link beside it.
- **[C]** = read or calculated from Drift's own code or pictures.
- **[I]** = my inference, taste or general craft knowledge. No source was read for it. Test it.

**Limits.** 18 of 18 web calls used. Nothing was measured on a phone. All page text came through a summarising fetcher, not the full papers. I found or opened no usable developer source for Kirby, Slime Rancher, World of Goo, Om Nom, Ori, Dadish or Alto; anything about them is [I]. The Brawl Stars source says nothing about rendering. MDN's WebGL page and the Wikipedia page on the twelve principles could not be opened, so performance and squash-and-stretch craft are [I].
**Version note.** `docs/HISTORY.md` ends with a rollback to 4.6, while `CLAUDE.md` says 4.11.1 and `web/` still holds the later `art/`, `dots/` and `live/` code. Settle which one is the base first.

## 1. The answer
1. Keep the round dots of `web/dots`. Do not raymarch and do not start a new art style. The dots are already analytic spheres in a shader. What is missing is **shape in depth and motion with weight**, not more texture.
2. Character page: the live shader. In a run: the same shader baked once to a 24-frame picture strip, bent by a normal canvas transform, with the face as its own layer.
3. Fix five things for all sixteen before touching any material (section 2).
4. A power is five beats in about 900 ms, with a freeze of 50 ms at the hit. The finger is never frozen.

## 2. Why the present dots read as "2D, developer art"
Looked at `web/dots/all-looks.png` and `web/dots/stage.js`.

| Found | Effect [I] | Fix |
|---|---|---|
| [C] The face is laid flat on the body; the gaze only slides it by .075 / .055 units | The strongest "sticker" sign: a ball whose face does not turn is a disc | Put the face on the sphere (section 4) |
| [C] Same dark outline and same window highlight on nearly all | Sixteen skins of one icon | Drop the uniform outline: darken the edge by material. Highlight shape per material |
| [C] Squash is x = 1 - 0.6s, y = 1 + s. At s = -0.32 the area is 0.81 of normal, at +0.32 it is 1.07 | It shrinks and grows like a scaled picture, not like a mass | Keep the area: `sx = 1/sy` |
| [C] Stretch is only up and down, whatever way it moves | Wrong when dragged sideways, which is most of the game | Stretch along the speed direction |
| [C] The wobble of the softest ones (soft = 1: water, slime) is a spring of 2.6 Hz with damping .10: 73 % overshoot, about 1.8 s until calm | Still shaking from the last move when the next begins. Likely part of "felt off, not smooth" | The springs of section 5; nothing below .22 damping |

Also [I]: no contact shadow or bounce light from the ground, so they float like icons; and most bodies fill a perfect circle, so at 16-20 pt only colour tells them apart.

## 3. What makes simple characters work
**One idea each.** Brawl Stars' designer names "iconic simplicity", one core idea instead of many props, among five pillars. [S] https://www.pocketgamer.biz/5-creative-pillars-for-designing-brawlers-in-supercells-brawl-stars
For Drift [I]: one behaviour per material, not one decoration. Slime sags, iron clanks, diamond throws light.

**Simple shape can be a strength.** LocoRoco tried a clay look with fabric textures, then chose plain flat shapes that needed none and could be drawn at any size. [S] https://gamedeveloper.com/design/the-thoughtful-design-of-locoroco-tsutomu-kouno-speaks
Its maker does not explain the faces or the soft body there. That motion carries such a character is [I].

**Eyes are the cheapest life.** In a test with 12 people, a face with modelled eye movement was picked as most natural by 10; the others had no preference. Compared with still eyes it scored higher as lively and as friendly. Random eye movement did not beat still eyes overall. [S] https://www.cis.upenn.edu/~badler/papers/EyesAlive.pdf
So gaze needs a reason: the finger, a coin, a near shadow.

**Eyes jump, they do not float.** The same paper models a jump as 25 ms + 2.4 ms per degree, so 15 degrees is about 61 ms, and about 90 % are under 15 degrees. Reaction time is 180-220 ms. [S] same link
It treats head and eyes as moving together. "Eyes first, body after" is an animator's convention here [I], not a finding of that paper. It gives no blink numbers either.

**Craft rules used below [I]:** constant volume; a short opposite move before a big one; soft parts arrive late; the face changes before the body; one main motion at a time; held poses between motions.

## 4. Render technique
| Way | Looks | Cost on a phone [I] | Verdict |
|---|---|---|---|
| Raymarched SDF, metaballs | Best merging blobs | Many steps per pixel | No |
| **Analytic sphere** (`z = sqrt(1-r^2)`, normal in one line) + 2D `smin` for drips | Real volume, one pass | Low | **Yes, character page** |
| Matcap (a painted ball of light looked up by the normal) | Very rich metal, wax, clay | One texture read | **Yes**, painted in code at load, 128 px |
| Mesh with 2D springs (`art/rig.js`) | Good motion on painted art | Low | Keep only for painted ones |
| Verlet ring outline (12-16 points) | Real jelly edge | Low on CPU, filling a new path each frame | Only slime and water, only on the page |
| **Baked strip + transform** | Same picture as the shader | One or two `drawImage` | **Yes, in a run** |

**Layers of one body, back to front**
1. Contact shadow: flat ellipse in a dark tint of the ground (never black), shrinks 30 % when it hops.
2. Body colour from the matcap by the normal.
3. Fake light through it: `pow(max(0, dot(-L, V + n*.35)), 3) * thin * tint`, thin = 1 - z. For slime, water, happy, sad, scared, wood leaf.
4. Inside, with parallax: sample at `p + n.xy * depth`, depth .15-.45. For water, ice, diamond.
5. Edge light: `pow(1-z, 3)`, strongest at the lower right, in the colour of the ground, so it sits in the world.
6. One highlight, shape by material: soft wide (stone, wood), hard small (ice, diamond), long band (iron, gold, mercury), two dots (water, slime).
7. Face, on the sphere.

**Light never turns.** Pattern coordinates may roll with the body; light, highlight and edge light stay at upper left. This difference is what the eye reads as 3D [I].

**Face on the sphere:** give the face a yaw and pitch, each at most 0.38 rad. Each eye is at `a = side*.40 + yaw`, drawn at `x = sin(a)*cos(pitch)*R`, its width times `cos(a)`. The far eye gets narrower and nearer to the edge. Pattern and face turn together. Keep the pale rim behind the face on dark bodies: "I cannot even see its face" was a refusal.

**Materials: one behaviour and one look each [I]**
| Who | Look to add | Behaviour |
|---|---|---|
| Dot | Porcelain matcap, soft bounce of the ground colour | The reference: cleanest squash |
| Fire | Hot core, noise pulled upwards, 3 tongues; no outline | Tongues trail, lower when still |
| Water | Inside parallax, bright pool opposite the light | A wave runs round after a stop |
| Ice | Bubbles at two depths, frosted edge | Stiff, slides and tips |
| Stone | Matte, wide shade, no shine | Heavy: late start, one small bounce |
| Slime | Light through it, bubbles, one drip | Sags at rest, longest stretch |
| Wood | Rings that roll round it | Leaf lags behind |
| Gold | Long warm band, light runs over it when it turns | Heavy and proud, slow blink |
| Happy | Inner warmth pulses with the breath | Bounces on every coin |
| Iron | Cold dark band, brushed edge | No squash: rocks and clanks |
| Angry | Heat from below, redder with speed | Short shakes, then holds |
| Steam | Soft edge, three puffs | Swells and thins |
| Sad | Wet shine, one drop | Slow, sinks after a stop |
| Scared | Half clear, light edge | Trembles only when danger is near |
| Mercury | Mirror matcap, sharp horizon | Splits a bead off, takes it back |
| Diamond | Cut faces, one glint every 3-5 s | Rigid: flashes when it turns |

**The run strip**
- Body without face: 24 frames at 12 a second = a loop of 2 s. In the baking version every time term must be a whole number of turns in 2 s, or the loop jumps. Do not cross-fade: flames ghost.
- Cell 160 x 160 px. 24 cells = 2.5 MB as RGBA. Bake one cell per idle frame after the choice, never in a run. Until ready, use the old sprite.
- Face: 6 pictures (calm, blink half, blink shut, happy, fear, fierce) in 5 yaw steps, 96 px = 1.1 MB.
- Draw: `translate, rotate(dir), scale(sx, sy), rotate(-dir)`, strip cell, then the face without the stretch, scaled by at most a third of it, so it can be read.
- Known cost [C]: the present page draws the shader on a hidden canvas and copies it with `drawImage` each frame. For one body at 160 px that is about 1 % of the pixels of a 412 x 892 screen at 2.5x. The pixels are cheap; the copy between the two canvases is unknown. **Measure both on the phone.** If live costs under 1 ms more, use live for the player and keep strips for shelves and Crowd.

## 5. Motion spec
Springs as in `Spring(x, f, z)`: f in Hz, z damping. `k = (2*pi*f)^2`, `c = 2*z*2*pi*f`, mass 1. Overshoot and time until within 5 % were simulated [C]; the choice of values is [I].

| Class | f | z | k | c | Overshoot | Calm after | Most stretch |
|---|---|---|---|---|---|---|---|
| Hard: iron, stone, diamond, ice, gold | 4.5 | .62 | 799 | 35 | 8 % | 180 ms | 4 % |
| Firm: dot, wood, angry | 3.6 | .42 | 512 | 19 | 23 % | 320 ms | 14 % |
| Bouncy: happy, scared, sad | 3.0 | .28 | 355 | 11 | 40 % | 560 ms | 20 % |
| Liquid: water, slime, mercury, fire, steam | 2.4 | .22 | 227 | 7 | 49 % | 890 ms | 26 % |
| Trailing parts (tongues, leaf, puffs) | 1.6 | .45 | 101 | 9 | 20 % | 520 ms | - |
| Face turning | 5.0 | .60 | 987 | 38 | 9 % | 160 ms | - |

- **The hit body stays exactly under the finger.** Only the picture stretches. No spring on position.
- Stretch: `s = clamp(speed / 900 pt a second, 0, 1) * most`, along the smoothed direction (time constant 60 ms), `sy = 1+s, sx = 1/sy`. Below 40 pt a second, no direction.
- A sudden stop kicks the spring to -0.6 of the last stretch. That is the squash.
- Breath: 3.2 s, 1.5 % in y with x kept to volume; heavy ones 4.5 s and .8 %. Off while moving.
- Blink: shut 70 ms, hold 30 ms, open 120 ms. Every 2.5-5.5 s at random, 15 % double. Never during a hit or a power. In a run every 5-8 s.
- Gaze: jump in 60 ms, hold .8-2.5 s; the face turn starts 60 ms later. Order of interest: shadow within 90 pt, boost, coin, way of travel, the player.
- Faces: change in 80-120 ms, hold at least 350 ms, so it can be read.
- Page idle: every 6-9 s one small moment of its own (400-900 ms), then stillness. Never two at once.
- Touch on the page: squash 12 % in 70 ms, spring back, look at the finger.
- Step the springs in fixed parts of 1/240 s; clamp dt to 33 ms, so a slow frame never makes a kick.

## 6. Powers
**What is known**
- Players' comments on 44 action games: nearly all top-ranked ones freeze at a hit. Two low-ranked ones without it were called dull. Guilty Gear Xrd uses 7 frames for light and about 10 for heavy hits (117 and 167 ms at 60 fps). This is correlation, with no safe or best duration given. [S] https://arxiv.org/pdf/2208.06155
- The same paper reports, from Kao's study, that no juice and extreme juice both made the experience worse. I could not open Kao's paper, so no exact amounts. [S] same link. A short notice says the same in general. [S] https://improbable.com/tag/rpg/
- Directed, eased camera motion is reported there to tell more than random shake. [S] same arXiv link
- Smash Bros.: longer freeze for more damage, with a cap; the shake starts large and dies away by the end of the freeze; on the ground sideways, in the air up and down. [S] https://sourcegaming.info/2015/11/11/thoughts-on-hitstop-sakurais-famitsu-column-vol-490-1/
- One practitioner's list uses 60 ms freeze at 5 % speed, a 120 ms flash, and shake by trauma squared. These are defaults in a forum post, not research. [S] https://forum.godotengine.org/t/game-feel-checklist-for-godot-4-hit-stop-trauma-shake-coyote-time-and-more/145340.md

**Timeline [I], built inside those limits.** 0 = the second tap.
| Beat | Time (ms) | Frames | What |
|---|---|---|---|
| Answer | 0-16 | 1 | Eyes snap, light vibration, sound starts. Safe from this moment |
| Gather | 16-130 | 7 | Body to 82 % height, 122 % width; bits of its material pulled in; ring closes in. Ease in |
| Smear | 130-165 | 2 | Stretch to 135 % along the way it bursts, 74 % across; one flat streak of its own colour |
| Hit | 165-215 | 3 | World at 5 % speed. Flash on the BODY only. Strong vibration. Shake begins |
| Release | 215-515 | 18 | Shape of its own opens (ease out), shock ring to its full size in 240 ms, 80 % of the size in the first 90. Shadows are thrown outwards |
| Settle | 515-900 | 23 | Body returns on its spring, one overshoot; proud face 350 ms; bits fall and fade |

- A power that works for seconds keeps only a small loop after 900 ms, and shows its end with two soft pulses in the last 600 ms.
- **Freeze:** crash of two 0 ms, three or more 33 ms, power 50 ms, king 67 ms. At most one in 400 ms. The dot still follows the finger one to one while the world stands.
- **Shake:** `offset = most * trauma^2`, most = 6 pt for a power, 3 pt for a crash, 9 pt for king and the blow. Trauma falls 2.5 a second. Push first along the hit direction, then noise at 18 Hz. No turning. Move the world, not the dot or the score. Switch in settings.
- **Zoom:** at most 3 %, out in 90 ms, back in 300 ms.
- **Ring:** one, 10 pt thick thinning to 0, in the character's colour. Second ring only for the king.
- **Bits:** at most 24, 500-700 ms, from a kept picture, 3 sizes, shapes of the material (chips, drops, sparks).
- **Flash:** never the full screen white; the ground may shift 12 % towards the colour for 120 ms. Never more than 3 a second.
- **Danger:** shadows are always drawn above all of it.

One shape each, so they are not sixteen explosions: fire = rising tongues, water = one round wave, ice = spreading star, stone = ground ripple, slime = splat with drips, wood = growing ring, gold = one turning band of light, diamond = 6 straight rays, mercury = beads out and back, iron = one bell ring, steam = soft puff.

## 7. Speed budget
At 60 fps a frame is 16.7 ms. Targets [I], on a mid-range phone, p95 over a 60 s run:

| Part | Run | Character page |
|---|---|---|
| All script and drawing calls | 8 ms | 8 ms |
| The character | 0.6 ms | 3 ms |
| Power effects | 1.5 ms, first 900 ms only | - |
| Live shader bodies | 0 (or 1, if measured fine) | 1 |
| Shader picture | - | at most 560 px, down to 300 |
| Kept pictures per character | 4 MB | - |
| Bake | 1 cell a frame, under 4 ms, none in a run | - |

- One WebGL canvas in all. Compile the shader of the next character while the page rests, never on the tap.
- `highp` for position and noise, `mediump` for colour; at most 2 noise octaves; no loop above 6.
- Neighbours, shelf and grid stay still pictures (this fixed 4.11.1). No whole world ever turns.
- Too slow: fewer pixels, then no inside layer, then half the bits. Never fewer frames, never a lower spring rate.
- Check with `perf.py` against the old build, then on the phone, for 5 minutes, because phones slow down when warm.

## 8. Pass or fail
A character ships only if every line is yes. Test by pictures and by film at quarter speed.
1. **Squint:** at 18 pt radius, blurred, in one flat colour, told apart from the other fifteen by outline or motion.
2. **Face:** both eyes and mood read at 18 pt on every ground, in every look.
3. **Turn:** on a 0.38 rad turn the far eye narrows, the pattern rolls, the light stays.
4. **No name needed:** 4 of 5 people name the material from a still picture without a label.
5. **No sticker:** no even outline, own highlight, own edge light, contact shadow.
6. **Volume:** area stays within 3 % in every stretch.
7. **Weight:** after a hard stop it is calm within its class time (+15 %).
8. **One to one:** the hit middle and the finger differ by 0 pt in every frame.
9. **Stillness:** over 10 s of rest at least half the time only breath and eyes move.
10. **Loop:** no jump visible in three rounds of the strip; page and run show the same being.
11. **Power:** hit clear in one still; its shape names the character; every shadow visible in every frame.
12. **Speed:** p95 frame under 16.7 ms on the phone, no baking in a run.
13. **Refused before, so an instant fail:** plain ball with a texture; cracked or dangerous-looking Dot; Gold with petals; costume; sly half-shut eyes; face lost on a dark body; animal; neon glow.

## 9. Order of work
1. In `dots/stage.js`: volume, direction, springs, face on the sphere. All sixteen gain at once.
2. Do only Dot, Water, Stone and Gold (one per hard kind of material) in the new light. Film, 5 s each, beside the present ones, at page size and at run size. **Show the owner; wait for yes.** Shader characters were refused once, so this gate matters.
3. Strip and live versions of Water on his phone; measure; choose.
4. One power (Water) to the timeline above; owner plays it.
5. Only then the other twelve.
