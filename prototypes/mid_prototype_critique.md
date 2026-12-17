# Critique of the mid prototypes

The mid prototypes (the sandbox, A and B, and the lab, described in [README.md](mid_prototype/README.md)) moved in the right direction but are not there yet. This file records what worked, the four problems, and what to build next as mid prototype 2. The points are Jovi's. The proposals under each are a first answer and are open to change.

Order of work: the view and the controls first, then the toy, then the setbacks and the measurement, then the lab.

## What worked

**Sand made the game easier to measure.** The first prototypes counted taps. The mid prototypes measure physical quantities: how many grains a player moved per 10 seconds, how many of their grains a setback displaced, and where the poured sand went compared with the castle that was hit. These are continuous, they come from what the player did with their hands, and they mean the same thing for a slow player and a fast one. The bots read the same way they did in the first prototypes, so rebuilding on sand did not break the model.

Keep this. Mid prototype 2 changes how the beach looks and how you touch it, not how it is measured.

## 1. The controls are hard to work out, especially with a mouse

### The problem

With only a mouse, Jovi could not do anything. The gestures are hidden, and the game does not show what a click will do before or after it happens.

### Why, from the build

The gesture is decided by timing in the first 130 ms of a press, and nothing on screen says so.

- **A click is a pat.** A press shorter than 130 ms turns the sand under it to packed sand. The only feedback is a slightly different shade and a small ripple, so most clicks look like they do nothing.
- **A drag is a push.** Moving the mouse straight after pressing shoves sand aside. Dragging is the first thing a mouse user tries, and it digs instead of carrying.
- **Carrying needs a sequence nobody would guess:** press, hold still, keep holding while the hand fills, then drag, then let go. The ring that shows the hand filling only appears once you have already found the hold.
- **Pinch cannot be done with a mouse.**
- **Nothing shows before you press.** There is no hover and no preview of where the sand will land. In the side view you also have to let go above the pile, which is a guess.

The bots passed every test because they know the timing rules. A person has to discover them.

### What we want

Controls anyone can work out in seconds, with a mouse or a finger. The first thing someone tries should do something visible and satisfying.

### Proposal: one pointer, explicit tools, a preview

- **No timing thresholds decide the gesture.** Mouse and touch do the same thing.
- **A small tool bar**, drawn in the same palette as the beach: a **spade** that digs (click or drag to take sand into the bucket), a **bucket** that pours (click or drag to put it down), and a **hand** that pats sand firm and picks up the toy. On a desktop, keys 1, 2 and 3 switch tools. The toy can be picked up with any tool.
- **The bucket shows how full it is.** Digging fills it and pouring empties it. When it is empty, the cursor says so. This keeps what the first critique asked for: gathering takes time, so effort is real and is still counted in grains.
- **A preview under the pointer**: a dithered ghost of where the sand will go, or of what the spade will take.
- **Dragging is expressive:** drag the spade to cut a moat, drag the bucket to pour a wall.
- **Pinch and push are no longer needed.** Pinch can stay as a touch extra if it earns its place.

The test: someone with a mouse and no instructions has built a pile within 5 seconds and a wall within 30.

The fallback, if gathering turns out to be a chore: no bucket. Clicking adds sand from an endless supply, and the spade only removes it. Effort is then measured from what the player put down.

Switching tools becomes an event too. Which tool someone reaches for first after a setback (the toy, or the bucket) is something to watch.

## 2. The side view wastes the screen and limits what you can build

### The problem

The phone is tall, and the beach is a thin strip along the bottom of it, with most of the screen sky. In a side view a castle is one outline. You cannot build a wall around something, a moat, a courtyard or a second tower behind the first. That limits what a player can express.

### What we want

Go 3D, in one colour like an old game, tried two ways:

- **Isometric:** the beach seen from above at an angle, built of blocks.
- **3D:** sand stacked as 3D blocks, with water, rendered as pixelated 3D.

Then look at both and decide.

### Proposal: one sand engine in 3D, two views on it

The physics is the same problem in both views, so write it once and draw it twice. The two views are then a fair comparison, in the way A and B compare the goal line.

**The engine.** The mid prototype's rules move from a side-on grid to a 3D grid of columns. Roughly 64 columns across, 96 from the sea toward the viewer, and 32 layers high.

- A grain falls straight down. Dry sand slides to a lower neighbour when the drop is one block, and wet sand only when it is two. Packed sand stays.
- Water is a depth per column that flows to lower neighbours, with the sea held at its level along the far edge, as now. It soaks dry sand and dissolves built sand under it.
- It keeps the mid prototype's properties: seeded and deterministic, headless, sleeping chunks so settled sand costs nothing, and the same events. Bots and tests keep working.

**The sea at the far edge, the beach running toward you.** In portrait this fills the tall screen with beach instead of sky.

**The two views:**

| | Isometric | 3D, pixelated |
| --- | --- | --- |
| Drawing | 2D canvas, block by block, back to front | three.js, rendered small, scaled up without smoothing and reduced to the four tones in a shader |
| Camera | Fixed, turns in 90° steps | Perspective at a fixed height, turns in steps (free orbit only if steps feel wrong) |
| What is under the pointer | The tile, worked out from the screen position | A ray cast against the grid |
| Towers hiding what is behind them | Yes: needs turning or a cut-away | Yes, a little less |
| Cost on a phone | Low | Medium |
| Fit with the palette | Natural: it is pixel art | Needs the four-tone pass to stay crisp |
| Main risk | Depth is hard to read in two colours | Dither shimmer when the camera moves, and a library to load |

The first critique did not recommend three.js, for three reasons. Each has an answer now:

- **It is a renderer, not a physics engine.** The physics is ours either way. three.js only draws the grid.
- **Determinism.** Determinism lives in the engine, and the renderer cannot affect it.
- **Touch in 3D.** A fixed camera keeps picking predictable.

three.js would load from a CDN at a pinned version through an import map, so the prototypes still need no build step.

### One colour, four tones

The reference is Kenney's pirate pack ([references/palette-kenney-pirate.png](references/palette-kenney-pirate.png), CC0). It is one hue, lavender-violet, in four tones, like a Game Boy screen:

| Tone | Hex |
| --- | --- |
| Lightest | `#B5B0DD` |
| Light | `#8E8BB7` |
| Dark | `#666389` |
| Darkest | `#44415D` |

Everything is drawn in these four and nothing else: the sand, the sea, the sky, the toy, the tool bar, the text. They are kept as four tokens, so the palette can change in one place. The pack's style is also the target: chunky pixel art, dark outlines, small dither patterns, and textures made of a few marks.

Four tones are easier than strict 1-bit, because materials can differ by tone and by pattern:

- **Dry sand:** the lightest tone with a sparse speckle.
- **Wet sand:** a darker tone with a denser speckle.
- **Packed sand:** flat, with a dark outline.
- **Water:** the dark tones, with moving lines.
- **The toy:** a clear silhouette with a dark outline.

In the 3D view, light and shade map onto the four tones, with a dither between them.

To check on a phone: can a player tell wet, dry and packed apart at a glance? If not, the material that matters most (wet sand from the waterline) gets the strongest pattern.

### What this changes in the measurement

- **Where the sand went** becomes a point on the beach's floor plan instead of a position along one line. "Same place" and "somewhere else" read more naturally.
- **Shape** can say more. Did the player build a wall between the sea and the toy? An enclosure? Something taller or wider than before? Walls against the sea, which the side view could barely show, become easy to see and to measure.
- Work in grains, sand lost as grains displaced, the pace band and the scoring model stay as they are. The thresholds will need resetting, because a 3D handful is a different number of grains.

## 3. A toy to look after instead of a flag

### The problem

The flag is abstract. It stands or it does not. Planting it is a rule to follow, not something anyone cares about, and the measurement depends on the loss meaning something.

### What we want

A little toy that has to be cared for, like a little person or some other small figure. Which one is open.

### Proposal

- **What it wants:** to be somewhere dry, upright and above the water. Building a mound or a wall around it keeps it safe.
- **It shows how it is by its posture:** standing, sitting, knocked over, wet. It does not wander on its own, because movement it chooses would be luck in the script.
- **It is never broken or lost.** The tide washes it off its mound and leaves it wet on the shore. The kid knocks it over. The neighbour's castle covers its spot and the neighbour sets it aside. It is always within reach.
- **The goal line in A** becomes something like "Keep [the toy] safe until sunset". B keeps "It's your beach until sunset."
- **Replanting the flag becomes rescuing the toy:** how soon the player picks it up and puts it somewhere safe. That costs the same for everyone, as the flag did. Where they put it (the same spot, higher up, behind a wall, further from the sea) adds to "same", "different" or "elsewhere".

### Risks to watch

- **Caring is not persisting.** Someone who rushes to the toy may be showing attachment to a cute thing, not persistence after a loss. That is variance the reading is not meant to carry. Compare how fast people rescue the toy with how fast they rebuild sand.
- **B may lose its point.** A toy that obviously needs looking after is a goal even when nobody names it, so the contrast between A and B gets weaker. Keep B anyway, because it is the test of exactly this.
- **Tone.** A small figure in distress, three times, right after a coaching chat, for someone who did not ask to play. Its worst state should be funny or sad, never upsetting.
- **Size.** In four tones on a phone the toy has to be big and simple enough to read at a glance.

## 4. The metrics are still hard to read

### The problem

The measurement works, but the lab does not make it clear. Jovi could not easily follow what the right phone was saying.

### Likely reasons

To be confirmed with Jovi:

- **Too much at once.** Twelve observation chips, three wires, discount factors (×0.32), likelihood bars and pace thresholds all compete. It explains the model instead of showing the effect of a choice.
- **Two pictures of one reading.** The lab shows three bars. The result screen shows a dot on an axis.
- **Words that need the model to understand:** "in the response", "says little", "×0.36", and the dashed estimate with no label.

### Proposal

- **Lead with one dot on the same axis as the result screen**, with its uncertainty band, moving as evidence arrives.
- **Show the moment happening now, large and in words**, for example "Back at it in 0.9 s → toward keep going". The other two moments are one line each.
- **Mark the cause on the game side:** a flash on the toy or the sand at the moment an observation is taken.
- **Put the wiring, discounts and likelihoods behind "Show the maths"** for whoever wants them.
- **Name the dashed estimate:** "If the window closed now".

The test is the first critique's test, run on someone who has not seen it: they watch a choice on the left and say what changed on the right, with no explanation.

## Build order for mid prototype 2

1. **The 3D sand engine and both views, as sandboxes:** no game, mouse first, with the tool bar and the preview. This is the gate again: run the 5-second mouse test on both. Pick one view, or keep both, by playing.
2. **The four-tone look**, from the reference.
3. **The toy:** placing it, what it wants, how it shows it.
4. **The three setbacks in 3D:** the tide rising from the far edge, the kid running across the beach, the neighbour building in from one side.
5. **The rounds, sunset, events, scoring and bots** connected back up. The bots move to tools.
6. **The simpler lab.**

## What happens to the mid prototypes

- **Kept:** the measurement on sand, the materials and their rules, the deterministic engine and its tests, bots that play through the same input as a person, the scoring model and weights, Thomas, the result screen, the A/B split, and the lab's idea (one event stream, two phones, a live estimate, a replay).
- **Replaced:** the side view and its renderer (by isometric and 3D, both in the four-tone palette), the timing-based gestures (by tools and a preview), the flag (by the toy), and the lab's network picture (by a simpler one).
- **Removed:** pinch and push as things the game depends on.

## Open questions, to settle by playing

- Isometric or 3D? Or does each win at something different?
- Does the bucket keep effort real without becoming a chore, or should sand be endless?
- Can wet, dry and packed sand be told apart in four tones on a phone?
- What exactly does the toy want, and does wanting it make the reading about care instead of persistence?
- Does B still mean anything with a toy on the beach?
- Camera turning in steps, or a free orbit?
