# Beach mid prototype 3

The fourth round of the beach minigame, built from [the critique of mid prototype 2](../mid_prototype_2_critique.md). This is step 1 of its build order: the isometric view at Jovi's angle, fitted to a phone, with one bucket. There is no game yet: no sun, no rounds, no teddies, no setbacks, no scoring.

Step 1 ends at a gate. The patch's size, a bucketful's size, and tower against heap are Jovi's to settle by playing. Step 2 waits for that.

## Run

There is no build step and nothing to install. You need Node 22 or later.

```sh
cd prototypes/mid_prototype_3
npm run serve        # http://localhost:5176
npm test             # the sand and the bucket, headless, about a second
npm run check        # the sandbox in headless Chrome, with the server running
```

`npm run serve` tells the browser never to cache, so a reload always runs the code on disk.

| URL | What it is |
| --- | --- |
| `/` | Landing page |
| `/sandbox/?size=24` | The sandbox, a 24 × 24 patch |
| `/sandbox/?size=28`, `?size=32` | The same, bigger patches |
| `/sandbox/?size=24&empty=pour` | The bucket pours a heap instead of turning over |

To try it on a phone, put the phone on the same Wi-Fi and open `http://<your-computer's-ip>:5176/`.

## The bucket

One tool, one pointer. What a press does depends only on whether the bucket holds sand, never on how long or how still the press is. Mouse and touch go through the same calls.

| Bucket | Press | Hold | Drag |
| --- | --- | --- | --- |
| Empty | Digs at least 6 grains into the bucket | Keeps digging, 50 grains a second, until it holds 41 | Digs along the way: a moat |
| Holds any sand | Turns it over where you press | Same as a press | Same as a press |

- **Turned over, mostly wet sand stands as a packed tower** in the bucket's shape: four layers of 3 × 3 and a cross on top. Packed sand never slides.
- **Mostly dry sand is laid in the same shape and slumps** into a heap.
- **Sand from the shore or from deep down is wet.** Sand from the top of the dry beach is dry. So a tower takes a trip to the water.
- **You start with a full bucket of wet sand,** so the first press stands a tower.
- **A hold digs a bowl, not a well:** each grain comes from the column that stands highest, less a little for its distance from the middle. It never takes from a column above where you pressed, so digging beside a tower leaves the tower.
- **The ghost under the pointer** shows the hole a hold would dig, in the darkest tone, or the tower about to stand, see-through.
- **The bucket hangs in the beach over the pointer.** You look into it and see the sand rise as it fills, and grains fly up into it as you dig. It flips over, comes down, and lifts off the tower.
- **The badge says things only when there is something to say:** "Hold to fill" over an empty bucket, "Full" while you still hold a full one, "Off your patch". A note from a press that did nothing goes away as soon as the bucket goes from empty to full or back.
- **Feel** has sliders for a bucketful, how fast a hold digs, a tap's least dig, and the tide. It also has the alternative to compare: pour it out instead, always a heap.

### One change from the critique

The critique had a bucket that is full or empty, nothing in between: one click fills it. During this build, Jovi chose hold to fill instead: the longer you hold, the more it takes. So a bucket can hold part of a bucketful, and a short fill turns over into a short tower. A press still never depends on its length to decide what it does: any sand in the bucket means the next press turns it over.

## The view

| | Mid prototype 2 | Now |
| --- | --- | --- |
| Patch | 64 × 96 | 24 × 24, square (28 and 32 to compare) |
| A block on screen | 9 CSS px | 16 CSS px: 8 art pixels, each 2 CSS px |
| Angle | Four, turned with Q and E | Jovi's, fixed: the sea in front at the lower right, the beach rising away |
| Camera | Fixed | Fixed. No zoom, no pan, no turning |
| On a 390 px phone | A diamond wider than the phone; a third of the height | 24: the diamond fills the width, 384 px. 28 loses 29 px off each side corner, 32 loses 61 |
| Frame cost here | 2.4 ms | 1.5 ms |

What changed in the drawing:

| Problem from round 2 | Now |
| --- | --- |
| The untouched beach's steps faced you and drew long dark lines across the screen | The beach's own steps are drawn in the tone of its top. A step you dug or built is shaded as before |
| Every 1-block step on built sand was outlined, so dry heaps looked like bubbles | Packed towers are outlined at every step. Loose and dry sand only at drops of 2 blocks or more |
| The backdrop was speckled and striped | Flat: dry sand one tone, wet sand the next, the sea the darkest, all a tone down from your patch. Still, never live |
| Shallow water was a fine checker | Every other row where it is shallow, short dashes where it is a film: reads as surf |
| The risen sea's edge showed the sand under it, like a tank | The water's side is drawn where the patch's water stands above the still backdrop |
| A rope and posts marked the patch | Gone: the tone step to the backdrop marks it |

## The sand

The engine and its rules are mid prototype 2's, unchanged: dry slides off a 1-block drop, wet off 2, packed never; water soaks dry sand and dissolves built sand; the sea counts what it takes; seeded, deterministic, input applied at tick boundaries; settled sand sleeps in 8 × 8 × 8 chunks. What changed:

- **Any patch size.** The chunks at the far edges may be part empty. 24, 28 and 32 are tested.
- **The terrain fits the small patch.** The sea covers the front 4 rows, the shore wobbles, the beach rises from 7 to 9 blocks toward the back. A gentle ripple breaks up the rise's steps.
- **The spade and the hand are gone.** In their place, two plans that read the beach and change nothing: the scoop (which voxels a hold takes) and the tower (where a bucketful stands). The ghosts draw the same plans.

## What the checks showed

`npm run check` plays the sandbox in headless Chrome with real mouse events, then real touch events on a 390 × 844 phone at each patch size. The first check knows nothing about the rules: five plain clicks on the middle of the beach, a second apart, with the bucket the page starts with.

| Check | Result |
| --- | --- |
| Plain clicks build something within 5 s | 43 grains, 7 tall, 4.1 s |
| Plain taps on a phone, 24 / 28 / 32 | 44 grains 7 tall / 41, 7 / 41, 6 |
| Holding fills the bucket, more the longer you hold | 26 grains at 0.4 s, full (41) at 1.1 s |
| Holding a finger down fills it, at each size | 41 |
| A full bucket puts down a bucketful | 41 |
| Sand from the shore is wet and stands as a packed tower | 31 wet, 10 dry; 41 packed |
| Sand from the dry beach is dry and slumps | 41 dry; nothing packed |
| A drag with an empty bucket digs a moat | 10 of 12 columns along the drag |
| The badge: "Hold to fill", "Off your patch" | yes |
| Poured instead: a heap, nothing packed | 41 grains, 4 tall |
| Errors in the console | none |

`npm test` runs 24 headless tests in about a second: the naive player, the bucket's two states, holding, the tower's exact shape, the dry slump, the pour, the bowl against its ghost, the tower against its ghost, digging beside a tower, the moat, conservation through a tide, determinism, previews that change nothing, a second finger, the edges, wet and dry, the tide wearing a tower down, every patch size, and sleeping.

## What still looks bad

- **Nobody has played it.** A bucketful (41), the dig speed (50 a second) and a tap's least (6) are guesses.
- **Not tested on a real phone.** Only headless Chrome with emulated touch.
- **The patch fills the width, not the height.** A square patch in isometric is a 2:1 diamond, so at 24 it takes about a quarter of a tall phone. Above it is flat backdrop, below it the sea. Step 2's top bar takes some of the top.
- **Plain clicks on one spot stack towers on towers.** The naive player's pile is 7 tall and narrow.
- **The hole's ghost is a little deeper and narrower than the hole.** Dry walls slide in while you dig: the ghost says 4 deep, the bowl comes out 3 deep and a block wider.
- **The bucket is drawn over everything,** so while it hangs there it hides what stands behind it.
- **The grains flying into the bucket are one art pixel each.** Easy to miss on a phone.
- **Dry heaps step like a little pyramid,** with a darker band on each step's right side.
- **After a tide the patch is strewn with small wet lumps.** The setbacks are tuned in step 4.
- **When the tide is in, the patch's sea stands as a slab** above the still backdrop's sea. Keeping the backdrop still was the rule.
- **Text is not strictly four tones.** The browser smooths the pixel font's edges.
- **Wet sand never dries.**
- **The top bar is a sandbox's:** sizes, Wave, Tide, Reset, Feel. The game will have the sun there.

## Open questions, to settle by playing

- Which patch: 24, 28 or 32?
- How big is a bucketful? Is a 3 × 3 tower five tall the right size at 16 px a block?
- Turned over into towers, or poured into heaps?
- Hold to fill: is 0.8 s for a full bucket right? Is two moves per bucketful effort or a chore?
- Is the bucket big enough to read on a phone, and does seeing it fill help?

## Layout

```
sandbox/             the sandbox page
shared/config.js     the patch's size, the materials' rules, the bucket's numbers
shared/sand.js       the voxel engine, the water, the scoop and tower plans, the raycast; no DOM
shared/world.js      the bucket, the input queue, the preview; no DOM
shared/sea.js        the sea's level over time (from the mid prototype)
shared/iso.js        the isometric view, fixed at Jovi's angle
shared/pail.js       the bucket, drawn as a small solid in the same projection
shared/sandbox.js    the page: pointer, badge, hint, Feel, loop
shared/palette.css   the four tones; palette.js reads them
shared/audio.js      synthesised sounds: the dig, the swish, the thud
test/                engine and bucket tests
tools/               the dev server (port 5176), the browser check
```

The game modules (sim, scoring, weights, classify, bots, Thomas, the result screen) are not copied yet. They come back in step 5.
