# One character, made top notch

You paint ONE character of the Android game Drift, in code (canvas 2D), in four forms. The owner said the present ones are "low poly art", "not up to the mark", above all Max. He wants the richness of painted game creatures: material that looks real, strong light, a Max form that is a true FINAL FORM.

## Read first
- `kit.js`: the paint box `B` and the stage `Stage` (contract for `ART.key`). Do not edit it.
- `chars/fire.js`: the worked example of how the kit is used. Look at its picture: `out/ref_fire.png`. Match that richness, or beat it.
- How your character looks today: `/home/claude/drift/shots/now.png` (rows, left column: dot, water, stone, wood, happy, angry, sad, mercury; right column: fire, ice, slime, gilt, iron, steam, scared, diamond).

## What makes it good (from the pictures the owner loves; learn the qualities, copy no picture and no known character)
1. A dark contour in a deep tint of the character's own colour, heavier below right (`B.ink`). Never plain black.
2. Hard-edged planes of light and shade ON TOP of a gradient, then one bright rim to the light (upper left) and a second, coloured bounce rim from below right. This is what kills the plastic look.
3. Real material: bark, char, facets, bubbles, brushed metal. Large, medium and small shapes; few of each. Never even noise, never evenly spaced or mirrored details.
4. Strong value contrast: Max has a dark shell and a light that comes from INSIDE it, seen in cracks, eyes, core. Eyes of form 2 and 3 are shapes full of light, not cartoon eyes with pupils.
5. Overlapping depth: things behind, body, things in front, small loose bits floating.
6. Curves are S-shaped and end in sharp tips. No stubby sausages, no straight cones, no paper-crown zigzags.

## The four forms
- 0: the cute baby. Simple, big dark shiny eyes, instantly lovable, same contour and shading quality.
- 1: grown, more attitude, one new feature.
- 2: awakening: the material changes, the eyes begin to glow.
- 3 MAX: the final form: a different being, clearly the same soul. Awe, not clutter: one big idea, seen at a glance.
All four have the SAME body size (about a circle of radius 0.75 to 1 round 0,0.1; feet or bottom at y = 1). Do NOT make Max bigger: growth is richness. Everything stays inside x -1.5..1.5, y -1.85..1.1. The middle of the being must stay near 0,0.1 (that is where it is hit).

## Rules of the owner
- Made of ONE material. No clothes, no capes, no belts, no weapons, no costumes. Only Gold has a crown. What it wears must grow out of itself.
- Never an animal and nothing that reads as one: no ears, paws, tails, horns, antlers, beaks. Floating hands or stubby feet of its own material are allowed in forms 2 and 3 if they help; they must read as fists or lumps of the material.
- Not a flower, not a plain ball, no neon glow all over, no emoji look, no text.
- It must read at the size of the game: check `small`.
- It keeps its colour identity and stands out on its ground colour `bg`.

## It must be ALIVE
Layers move by themselves: `bend` for soft things (hair of fire, water, cloth of ghost, leaves), `move` for floating pieces, breathing light, orbiting, drips, sparks that are born and die. Different speeds, never in step. Hard materials do not bend: their pieces shift, their light breathes. `s.act` (0..1, power running) should lift it: brighter, pieces open or rise. Moods for `face.paint(c, mood)`: calm, blink, happy, fierce, wide, scared; all six must differ clearly.

## Limits (it runs on a phone)
- At most 22 layers in Max, 9 in form 0. Prefer moving one painted layer to `frames`; if you need `frames`, at most 8 and a small box. Keep every `box` tight round what it holds, but never cut anything off.
- No shadowBlur, no c.filter, no images, no network, no Math.random (use `rng(seed)`), so it is the same every time.
- Wrap your file in one block `{ ... ART.key = {...}; }`. Every name inside it. Write only your own file `chars/KEY.js`, and your pictures as `out/KEY_*.png`. Edit no other file.
- A `//` comment is not allowed, only `/* */`.

## How to work
`python3 view.py KEY MODE out/KEY_MODE.png` with MODE forms, max, life, moods, small. Then LOOK at the picture with the Read tool. The machine has 2 cores shared with 15 others: render only what you will look at.
Build a first version, look, and be your own hardest critic: what looks cheap, stiff, plastic, muddled, cut off, evenly spaced? Fix the worst thing first. At least 4 rounds of looking at `max`, and at least one of `forms`, `life`, `moods` and `small` at the end. Stop when you would be proud to put it on a store page.
Answer in at most 5 lines: the idea of Max, what moves, what is still weak. No code in the answer.
