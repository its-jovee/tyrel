# Beach mid prototype 4

The fifth round of the beach minigame, built from [the critique of mid prototype 3](../mid_prototype_3_critique.md) and [game_directions.md](../../game_directions.md). This is step 2 of the critique's build order: the beach in 3D, a free camera, your finger as the hand, and the three teddies from the first second. It comes in two palettes, so Jovi can see whether the new one makes the game better. There is no game yet: no sun, no rounds, no setbacks, no scoring.

Step 2 ends at a gate. The handful's size, the camera gestures and the palette are Jovi's to settle by playing it on a phone. Step 3 (time) waits for that.

## Run

There is no build step and nothing to install. You need Node 22 or later. The view loads three.js 0.170.0 from a CDN, so it needs a network.

```sh
cd prototypes/mid_prototype_4
npm run serve        # http://localhost:5177
npm test             # the sand, the hand and the teddies, headless, about 3 seconds
npm run check        # the sandbox in headless Chrome, with the server running
```

`npm run serve` tells the browser never to cache, so a reload always runs the code on disk.

| URL | What it is |
| --- | --- |
| `/` | Landing page, with both palettes |
| `/sandbox/?palette=29` | The sandbox in the 29 |
| `/sandbox/?palette=kenney` | The same, in Kenney's four tones |
| `/sandbox/?w=40&d=56` | Another beach size |
| `/sandbox/?pixel=3`, `?elev=45`, `?yaw=0` | A rendered pixel's size in CSS pixels, the camera's first tilt and turn |

To try it on a phone, put the phone on the same Wi-Fi and open `http://<your-computer's-ip>:5177/`.

## The hand

No figure, no tools, no tool bar, no bucket. One finger does everything. A touch on sand always grabs, and letting go always drops. No timing and no distance decides what a touch does. Holding still only decides how much.

| You do | What happens | What you see |
| --- | --- | --- |
| Touch sand | 15 grains lift at once from a ring 2.5 to 3.5 blocks around the finger | A clump of sand above your finger. A ring-shaped dip in the beach |
| Hold still | The handful grows, 40 grains a second, up to a full hand of 30 | Grains fly up into the clump; the dip deepens. "Full hand" when it is full |
| Drag | You carry it. It stops growing for good | The clump follows the finger. A shadow on the beach shows where it will land |
| Let go | It falls where the shadow is | Wet sand lands as a packed lump that holds. Dry sand pours into a cone |
| Tap | A grab and a drop on the same spot | A small mound with a dip around it |
| Touch a teddy | Nothing is grabbed | The teddy looks up at you. "Teddies stay put" |
| Touch deep water | Nothing | A splash. "Too deep" |
| Touch off the beach | Nothing | "Off the beach" |

- **Holding still is counted in columns, not pixels.** The finger may wander one column and still be holding still. Two columns away, the handful is being carried.
- **The shadow is exact.** It is the landing plan itself: the columns the sand will stand on, drawn a step or two darker in the sand's own colours. A test checks that every cell lands where the shadow said.
- **Wet or dry is the handful's majority.** Sand from the shore, or from deep in a hole, is wet. Sand from the top of the dry beach is dry. A wet handful lands as a packed dome that is taller than it is wide. A dry one pours into a cone at 45 degrees.
- **The ring takes evenly.** Each grain comes from whichever column in the ring stands highest above the untouched beach, so the ring goes down evenly, on a slope too. It never takes from a column more than a block above where you touched, so a grab beside your own lump leaves the lump.
- **Feel** has a switch to grab from right under the finger instead (a bowl, so a tap digs). That is one of the open questions in game_directions.md.

### A second finger: what I chose

A second finger turns the touch into a camera gesture. The grab has already happened by then, because a grab is immediate.

| When the second finger lands | What happens to the handful |
| --- | --- |
| The first finger is still on the spot it grabbed | It goes back exactly: every grain to its cell, and whatever slid into the dip since. The beach is the same, grain for grain |
| The first finger is already carrying | It stays in the hand, and its shadow stays where it was |
| The gesture ends and one finger is still down | That finger carries it on. The shadow moves to under it, and lifting drops it there |
| Every finger lifts at once | It drops where its shadow is |

The exact put-back keeps a copy of the grab's neighbourhood from the moment the finger landed. It writes that back only if the same amount of sand is there, in the hand and on the ground. If the sea took some meanwhile, it puts back each grain the hand holds instead. Sand is never made or lost either way.

### The badge

It says why a touch did nothing: off the beach, too deep, a teddy, no sand. It also says "Full hand" while holding still can't add more. For a mouse it says it before you press, when the pointer is over somewhere a press would do nothing. A note never outlives what caused it. It goes as soon as the hand grabs something, or the mouse moves off what caused it, or the mouse leaves the beach.

## The camera

Free, and never needed. It lives in the view only. It never touches the simulation or its random numbers.

| You do | What happens |
| --- | --- |
| One finger | The hand. Never the camera |
| Two fingers, twist | Turns the beach |
| Two fingers, pinch | Zooms |
| Two fingers, drag | Moves across the beach. The beach under your fingers follows them |
| The arrows at the bottom corners | Turn an eighth of a turn, eased |
| Carry a handful to the screen's edge | The camera moves along, faster nearer the edge |
| Mouse | Left is the hand. Right-drag turns and tilts. The wheel zooms. Middle-drag, or shift and right-drag, moves across the beach |

- **The first view is fitted, not fixed.** It finds the closest camera that shows the three teddies with a few blocks of room round each, and the shore below the nearest one, below the top bar. It looks up the beach from the sea, turned 15 degrees, tilted 38 degrees.
- **Limits:** tilted between 24 and 66 degrees, never straight overhead. The point it turns about stays over the beach. It tips up if it would go below the ground under it.
- **No setback framing yet.** That comes with the setbacks.

## The teddies

| Teddy | Colour | Pad (columns) | Height | Reached by |
| --- | --- | --- | --- | --- |
| Near the water | Brown | x 17 to 20, z 9 to 12 | 7 | A wave, the tide |
| Mid-beach | Pink | x 30 to 33, z 27 to 30 | 9 | The tide (3 blocks) |
| High up | Honey | x 15 to 18, z 45 to 48 | 11 | Nothing yet |

- **Each sits on a 4 × 4 pad of untouched beach,** levelled when the beach is made. The spots are fractions of the beach's size, so any size has them.
- **The pad's columns are pinned in the engine.** Nothing is taken from them, nothing lands on them, nothing slides into or out of them. `setSkip` alone only reached the plans, and grains rolling off a cone or sliding off a dug wall would still bury or undermine a teddy. The neighbours are ordinary beach: dig all round a teddy and it stands on a pillar.
- **A small voxel model,** in half-block voxels: 4 blocks wide, 6 tall with its ears. Head, body, arms, legs and ears turn about their own pivots.
- **Postures:** sitting up when dry. Droopy when wet: the head and ears drop, and its fur goes a step darker. Touched: it looks up and lifts its arms for a second. No counter, no score.
- **Wet** means water stands on its pad, or comes up beside it above its feet. It stays wet: nothing dries yet.

## The two palettes

Both are tokens in `shared/palette.css`. Each material is a short ramp, light to dark. The first pass writes each pixel's material and its step in that ramp. The second pass looks the colour up in a small table built from the tokens. Nothing is lit and then snapped to the nearest colour. In Kenney's palette every ramp is built from the four tones, so one piece of code draws both. The palette button switches live, on the same beach.

How the light picks a step:

- **Tops** are the first step. **Sides** facing the sun are one step down, the others two. A face a block tall is too small to dither, so these are whole steps.
- **Dry sand** skips a step on its sides. In the 29 its first two colours (F2F0E5, E5CEB4) are nearly the same lightness, so a dry heap or a dug wall would not show. The skipped step is its grain.
- **Dither** is kept for corners where blocks meet, for the shadow, and for water by depth. Every pattern is fixed to the beach, not the screen, so nothing crawls when the camera moves.
- **Grain** (a step darker here and there) is its own token per palette: 12% on dry sand in the 29, 7% in Kenney, where 20% looked like noise.
- **The untouched beach's own steps** take the colour of its top, as in round 3. Only steps someone dug or built are shaded.

What to compare, by playing on a phone. The answers below are from headless screenshots, not from a phone.

| Question | The 29 | Kenney |
| --- | --- | --- |
| Dry against wet | Near-white against tan. Clear at a glance | Lightest against light, with darker grain. The wet band shows, but close |
| Packed | Wet-sand tans, outlined at every step: a lump of wet sand | The lightest tone, outlined: a white block |
| Water | Four blues by depth, white foam at the edge | The sea is the darkest tone, the same as the outlines |
| The teddies | Brown, pink, honey: three different toys, and their faces read | All lavender. They show by their outlines. The brown one nearly vanishes against the wet sand |
| Past the beach | Green dunes and grey rocks, clearly not the beach | The same tones a step darker |
| A wet teddy | Droops, and goes a step darker | Droops, and goes a step darker |

The 29's starting ramps are kept, with two changes after looking. Packed sand uses the wet ramp (D3A068 A77B5B 80493A); a darker ramp read as rock. The open sea stays at 4B80CA; the darkest blues made the near sea look deeper than the far sea. Every canvas pixel is in the active palette: the browser check copies the WebGL canvas into a 2D one and counts. It finds 18 of the 29 in use on the first view, and all 4 of Kenney's.

## The view

| | Mid prototype 2's 3D view | Now |
| --- | --- | --- |
| Beach | 64 × 96 | 48 × 64, any size |
| Camera | Fixed height, eighth turns by keys | Free: twist, pinch, drag, buttons, mouse |
| Colour | Four tones, lit then snapped | Material and step, looked up in a ramp table |
| Meshes | 16 × 16 columns, whole height | 8 × 8 × 8 chunks, rebuilt only when their columns change |
| Water | A flat quad per column | One connected sheet. Flat quads at slightly different heights showed the sand through the gaps as a dotted line |
| Ghost | A checker of dark cubes | A shadow: the landing columns drawn darker in their own colours |
| Past the beach | More beach and the sea | More beach, dunes with grass behind, rocks at both ends, the open sea |
| A rendered pixel | 2.5 CSS px | 2 CSS px |

Other details:

- **The handful** is a ball of little cubes, wet and dry mixed as it holds them. It is drawn in front of everything, 78 px above a finger or 30 px above a mouse pointer. Its size is kept at about 40 CSS px across when the camera is far out.
- **Picking:** a touch-down hits a teddy before the sand behind it. While carrying, the teddies are looked through, because they can't take sand and the shadow shows where it lands behind them.
- **The beach's water at its edges:** where it stands above the still backdrop (a tide), its side is drawn in the water's own colour. A darker side read as a dark band across the sea.

## The sand

The engine is mid prototype 3's, and its rules are unchanged: dry slides off a 1-block drop, wet off 2, packed never; water soaks dry sand and dissolves built sand; the sea counts what it takes; seeded and deterministic; input applied at tick boundaries; settled sand sleeps in 8 × 8 × 8 chunks. What changed:

- **The terrain fits 48 × 64.** The sea covers the front rows. The beach rises from 7 at the shore to 13 at the back. The water table is at layer 6, so a hole on the lower beach finds wet sand after about six grabs, and mid-beach after about twelve.
- **Pinned columns and pads** for the teddies.
- **The plans:** the scoop takes a ring as well as a bowl. A new lump plan stacks a dome. The pour avoids pinned columns. All read the beach and never touch its random numbers.
- **Restore and rewind** for putting a grab back exactly.
- **Faster:** grains walled in on all four sides skip the dice, and rows with no water near them skip the water step. A two-minute session with 40 drags and a tide runs headless in 1.6 s, down from 3.9 s.

## What the checks showed

`npm run check` plays the sandbox in headless Chrome with real mouse events, then real touch events on a 390 × 844 phone. The first check knows nothing about the rules: five plain clicks on the middle of the screen, about a second apart.

| Check | Result |
| --- | --- |
| Plain clicks build something within 5 s | 13 grains above the beach, 2 tall, 3.9 s |
| Plain taps on a phone | 14 grains, 2 tall |
| A press lifts a handful at once; holding grows it to a full hand | 19 at 0.1 s, 27 at 0.3 s, 30 at 1 s |
| A drag carries it and drops it where it lets go | +30 grains there |
| Sand from the shore lands as a packed lump | 30 packed, 4 tall |
| Sand from the dry beach pours into a cone | 0 packed, 3 tall |
| A teddy: nothing grabbed, it looks up, the badge says why, the note goes when the pointer leaves | yes |
| Deep water and off the beach say why | "Too deep", "Off the beach" |
| Right-drag turns, the wheel zooms, the arrows turn an eighth | yes |
| Every canvas pixel in the active palette | 29: 18 colours used, 0 outside. Kenney: 4 used, 0 outside. On the phone too |
| The first view shows all three teddies on a phone | at (268, 534), (78, 413), (187, 277) of 390 × 844 |
| The tide wets the teddy near the water, not the one high up | yes |
| A second finger puts the first finger's grab back exactly | 0 voxels differ |
| Two fingers: twist turns, pinch zooms, drag moves | 0.9 rad, 111 to 50 blocks away, 8.6 blocks across |
| Carrying a handful to the edge moves the camera | 22 blocks |
| Errors in the console | none |
| Frame time here | 0.8 ms. Software WebGL in headless Chrome: this says nothing about a phone |

`npm test` runs 23 headless tests in about 3 seconds: a naive tap builds a mound with a dip round it; plain taps within 5 s; a longer hold grabs more, up to a full hand; holding still in columns; a drag drops where it lets go; the shadow is exactly where it lands; wet holds a lump and dry pours a cone; a deep hole gives wet sand; a teddy can't be grabbed, buried or undermined; deep water splashes; a second finger puts the grab back exactly, after 1, 4 and 40 ticks; a carried handful survives a gesture; the tide wets the near teddy only; sand is conserved (on the beach, in the air, in the hand, or taken by the sea); determinism; previews change nothing; off the beach; wet and dry at the start; loose sand; any beach size (24 × 24, 41 × 53, 48 × 64, 56 × 72); a settled beach sleeps; a whole session in a second or two.

## What still looks bad

- **Nobody has played it.** The handful (15 at once, 30 full, 40 a second), the ring (2.5 to 3.5 blocks) and the first view are guesses.
- **Not tested on a real phone.** Only headless Chrome, with emulated touch and software WebGL. The frame rate on a phone is unknown.
- **Taps on dry sand stop growing.** Each tap makes a mound about 2 tall with a dip round it, and the next tap only reshuffles it: a dry cone can stand only as high as the slope down to the dip it came from. Wet lumps stack. That may be the right lesson (good sand costs a trip to the water), or a naive player may feel stuck.
- **The ring can't dig a hole's bottom.** It takes from round the finger, never under it, so holes come out wide and shallow. The switch in Feel grabs from under the finger instead.
- **Dry heaps and dug rings look terraced:** bands of tan on white, not soft mounds.
- **In the 29, the dry beach is a big near-white field.** At a glance it can read as paper or snow.
- **The first view is far out.** The camera sits near its farthest zoom. Near the high teddy a block is about 5 CSS px, so placing a handful exactly there is fiddly. The pink teddy sits 78 px from a phone's left edge.
- **While holding still, the shadow lies on the dip you are digging,** so it reads as a tan blotch.
- **The teddies look a little like pups from some angles,** because of the muzzle.
- **A wet teddy never dries,** and the droop is the only wet posture. On its side and bobbing come with step 4.
- **When the second finger lifts first, the handful jumps** to under the finger left down.
- **The sky barely shows** in the first view: the dunes fill the top. It matters for the sunset later.
- **When the tide is up, the beach's water stands above the still backdrop** at its side edges, like a tank, even drawn in the water's colour.
- **Text is not strictly in the palette.** The browser smooths the pixel font's edges.
- **The top bar is a sandbox's:** Wave, Tide, Reset, the palette, Feel. The game will have the sun there.

## Open questions, to settle by playing

- The 29 or the four tones? Can you tell dry, wet and packed sand, the water and the teddies apart at a glance? Do the colours make the teddies something to look after?
- How big is a handful, how fast does it grow, and how wide is the ring? Or should it come from right under the finger?
- Do people find two fingers without being told, or only the arrows?
- Is the first view close enough to aim near the high teddy?
- Is turning by 15 degrees right, or straight up the beach?
- Does a teddy on the beach from the first second give people a reason to build?

## Layout

```
index.html           landing page, both palettes
sandbox/             the sandbox page
shared/config.js     the beach's size, the terrain, the rules, the hand's numbers, the teddies' spots
shared/sand.js       the voxel engine, the water, the plans (scoop, lump, pour), pinned columns, the raycast; no DOM
shared/world.js      the hand, the teddies, the input queue, the preview; no DOM
shared/teddy.js      the teddy as voxels, and its postures; no DOM
shared/view3d.js     the 3D view: chunks, backdrop, water, teddies, the handful, the shadow, the camera, picking
shared/palette.css   both palettes as tokens, as ramps; palette.js reads them
shared/sandbox.js    the page: fingers and mouse, the badge, the hints, Feel, the loop
shared/sea.js        the sea's level over time (from the mid prototype)
shared/audio.js      synthesised sounds: the grab, the grow, the landing, a splash, a teddy
shared/style.css     the page, in palette colours only
test/                engine, hand and teddy tests
tools/               the dev server (port 5177), the browser check
```

The game modules (sim, scoring, weights, classify, bots, Thomas, the lab) are not copied yet. They come back from `mid_prototype/` in step 6.
