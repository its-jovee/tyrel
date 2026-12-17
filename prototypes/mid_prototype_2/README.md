# Beach mid prototype 2

The third round of the beach minigame, built from [the critique of the mid prototypes](../mid_prototype_critique.md). This is step 1 of its build order: one 3D sand engine and two views of it, as sandboxes with tools, mouse first. There is no game yet: no toy, no setbacks, no rounds, no scoring.

The point of step 1 is a choice. Which view to carry forward is Jovi's call, made by playing both. Steps 3 to 6 wait for it.

## Run

There is no build step and nothing to install. You need Node 20 or later. The 3D view loads three.js from a CDN, so it needs a network.

```sh
cd prototypes/mid_prototype_2
npm run serve        # http://localhost:5175
npm test             # the sand and the tools, headless, a few seconds
npm run check        # both views in headless Chrome, with the server running
```

`npm run serve` tells the browser never to cache, so a reload always runs the code on disk.

| URL | What it is |
| --- | --- |
| `/` | Landing page |
| `/iso/` | The isometric sandbox |
| `/3d/` | The pixelated 3D sandbox |
| `/3d/?elev=40&dist=88&fov=44&pixel=2.5` | The 3D camera and pixel size, for trying other framings |

To try it on a phone, put the phone on the same Wi-Fi and open `http://<your-computer's-ip>:5175/`.

## The tools

One pointer, three tools. What a press does depends only on the tool in hand, never on how long or how still the press is. Mouse and touch go through the same calls.

| Tool | Key | Click | Drag |
| --- | --- | --- | --- |
| Spade | 1 | Takes a bite of 16 grains into the bucket | Cuts a trench, 5 grains per block of drag |
| Bucket | 2 | Pours at least 20 grains, however short the click | Pours as long as you hold, 120 grains a second, following the pointer: a wall |
| Hand | 3 | Pats the sand under it firm | Pats along the way |

- **You start with a full bucket** of dry sand (120 grains) and the bucket in hand, so the first click builds something.
- **The ghost under the pointer** shows what a click will do: the sand the spade will take, the pile the bucket will make, the sand the hand will pack. It is checkered in the darkest tone.
- **The badge beside the pointer** shows the tool. When a click can't work, it says why: "Empty. Press 1 to dig", "Full. Press 2 to pour", "Off your patch". On touch it sits above the finger.
- **The bucket button** shows how full the bucket is, and the spade button blinks when the bucket is empty.
- **Q and E turn the view.** W sends a wave, T the tide.
- **Feel** has sliders for the bucket's size, the bite, the pour speed, the smallest pour, and the tide. It also has the critique's fallback: endless sand.

## The sand

One voxel engine, 64 blocks across, 96 from the sea toward you, 32 high. The sea lies along the far edge. Both views read the same engine and send input through the same tools, so the comparison is fair.

| Material | Rule | Looks like |
| --- | --- | --- |
| Dry | Slides off a 1-block drop: settles at 45 degrees | Lightest tone, sparse speckle |
| Wet | Slides only off a 2-block drop: holds a steep wall | Light tone, dense speckle |
| Loose | Built sand that water got into: slides like dry, drifts with the current | A checker of light and dark |
| Packed | Never slides. Falls if undermined. Dissolves at half the rate | Flat lightest, with a dark outline |
| Water | A depth per column that flows to lower neighbours | Dark tones with drifting dashes; a thin film is dithered so the sand shows through |

- **Water soaks dry sand and dissolves built sand.** Built means above the untouched beach. The tide slumps a castle from its base, and the current carries the loose sand off.
- **Sand from the waterline or from deep down is wet.** The water table is 5 blocks up, and the first 6 rows past the shoreline are wet.
- **Poured grains fall, land and roll down the heap**, so a stream makes a cone, not a needle.
- **The sea counts what it takes.** The tests check that every grain is on the beach, in the air, in the bucket, or counted by the sea.
- **It is seeded and deterministic.** It runs headless, input is applied at tick boundaries, and the same presses give the same beach grain for grain.
- **Settled sand sleeps in 8 × 8 × 8 chunks.** A minute of idle beach steps in well under a second headless, and the tests assert it.
- **The beach past the patch is backdrop.** It is drawn a tone down and never changes. Waves, the tide and the tools happen on your patch only.

## The two views

| | Isometric | 3D, pixelated |
| --- | --- | --- |
| Drawing | Blocks into a small 4-tone pixel buffer, depth-tested, scaled up without smoothing | three.js renders blocks into a small target; a second pass maps tones to the palette and draws outlines from depth |
| A block on screen | 9 CSS pixels wide, everywhere | 13 near you, 9 mid-beach, 7 at the water |
| Turning | Quarter turns | Eighth turns, eased |
| Under the pointer | The iso ray through that pixel, walked through the grid | A ray from the camera, walked through the same grid |
| On a tall phone | The patch is a diamond wider than the phone. Its far left and right corners fall off the sides. It fills about a third of the height; the sea and backdrop fill the rest | The beach fills the screen from the water to the tool bar. The patch's near corners are off the sides |
| Frame cost here | 2.4 ms | 1.7 ms (software WebGL in headless Chrome) |

Both draw in the four tones only, from [the Kenney reference](../references/palette-kenney-pirate.png). The tones are set once, in `shared/palette.css`, and both views read them from there. The outlines follow the same rule in both: every step on built sand is outlined, but on the untouched beach only drops of 2 blocks or more, so the gentle slope isn't striped with contour lines.

## What the checks showed

`npm run check` plays both views in headless Chrome with real mouse events, then real touch events on a 390 × 844 phone. The first check knows nothing about the rules: five plain clicks on the middle of the beach, a second apart, with the tool the page starts with.

| Check | Isometric | 3D |
| --- | --- | --- |
| Plain clicks build a pile within 5 s | 104 grains, 3 tall, 4.1 s | 100 grains, 4 tall, 4.0 s |
| Plain taps on a phone build a pile within 5 s | 100 grains, 4 tall | 100 grains, 4 tall |
| The spade fills the bucket (key 1, clicks) | full, 120 | full, 120 |
| A drag with the bucket pours a wall | 120 grains | 120 grains |
| The hand pats sand firm | yes | yes |
| Tapping the spade button, then the sand, digs | yes | yes |
| Errors in the console | none | none |

`npm test` runs 19 headless tests: the naive player, conservation, determinism, each tool, wet against dry, the tide slumping a castle, previews that change nothing, and sleeping.

## What still looks bad

- **Nobody has played it.** The bucket's size, the bite, the dollop and the pour speed are guesses. A 100-grain pile is small: about 4 blocks tall.
- **Not tested on a real phone.** It has only run in headless Chrome, with emulated touch and software WebGL.
- **Iso is small on a phone.** The diamond doesn't fit a tall screen. At a size you can aim at, a third of the screen is your patch and the corners are cut. There is no zoom or pan.
- **3D shows no sky.** At this camera height the sea runs off the top of the screen. A lower camera shows the horizon but squashes the far beach. That matters later for the sunset.
- **The backdrop is still.** The tide stops at the patch's edge, and at the far edge the risen sea stands above the backdrop's sea for a few seconds.
- **Digging beside a castle undermines it.** The ghost shows what the spade takes, not the dry sand that slides into the hole afterwards.
- **Text is not strictly four tones.** The browser smooths the pixel font's edges.
- **Wet sand never dries.**

## Open questions, to settle by playing

- Isometric or 3D? Or does each win at something?
- Does the bucket keep effort real, or is it a chore? Endless sand is in Feel.
- Can wet, dry and packed sand be told apart at a glance, on a phone?
- Turning in steps: right as it is, or a free orbit for 3D?

## Layout

```
iso/, 3d/            one sandbox page each; the only difference is the view
shared/config.js     the engine's size, the materials' rules, the tools' numbers
shared/sand.js       the voxel engine, the water, the raycast; no DOM
shared/world.js      the tools, the bucket, the input queue, the preview; no DOM
shared/sea.js        the sea's level over time (from the mid prototype)
shared/iso.js        the isometric view
shared/pixel3d.js    the 3D view
shared/sandbox.js    the page: pointer, tool bar, keys, badge, hint, Feel, loop
shared/palette.css   the four tones; palette.js reads them
shared/icons.js      the pixel icons
shared/audio.js      synthesised sounds (from the mid prototype)
test/                engine and tool tests
tools/               the dev server, the browser check
```

The game modules (sim, scoring, weights, classify, bots, Thomas, the result screen) are not copied yet. They come in with step 5.
