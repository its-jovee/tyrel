# Critique of mid prototype 3

Mid prototype 3 built step 1 of [the critique of mid prototype 2](mid_prototype_2_critique.md). It has the isometric view at Jovi's angle, a 24 × 24 patch fitted to a phone with a fixed camera, and one bucket: hold to fill it, press to turn it over. It is described in [README.md](mid_prototype_3/README.md). Jovi played it. This file records the four problems, a research round on Roblox games that do something similar, and what to build next. The points are Jovi's. The proposals under each are a first answer and are open to change.

Jovi made four calls:
- **It has to be 3D, with a camera you turn by hand.** Holding the phone, you rotate the beach and see it from other angles.
- **One button, one tap is not the play.** It feels bad. The mechanic needs rethinking, starting from games that do simple building well.
- **More beach, and room to move around it.** The patch is too short to work on.
- **The goal has to be on the beach.** Without the teddies there is no reason to play.

After a first draft, Jovi made one more call, folded in below:
- **No figure, and a free camera. Your finger does everything.** Touch the sand to grab a handful, see it in your finger as you drag, and let go to drop it. This replaces the figure the first draft recommended. The mechanic is worked out, against the game research and our measurement research, in [game_directions.md](../game_directions.md).

Order of work: look at the research, then sketch the 3D view, the camera and the core mechanic, with the teddies on the beach from the first build. Then time, the setbacks, the measurement and the lab.

## What still holds

These come from the build, not from Jovi's points. Nothing in this round's points goes against them.

- **The engine.** The voxel sand, its rules, the water and the sea are seeded and deterministic. They run headless and work at any size. A minute of idle beach steps in well under a second.
- **The two plans.** The scoop (which sand a dig takes) and the tower (where a bucketful stands) read the beach and change nothing. The ghosts draw the same plans that the presses carry out. They can become the verbs of whatever tool comes next.
- **The checks.** 24 headless tests, and a browser check with real mouse and touch events whose naive player knows nothing about the rules.
- **The four tones.** Jovi liked them in round 2. This round made them calmer: no terrace lines, a flat backdrop, surf lines instead of a checker.

## 1. One tap is not the play

### The problem

The functionality is way off. Pressing one spot with one tool is the whole game, and it feels bad. Mechanically, this is not what the game needs.

### Why, from the build

- **Two gestures on one object are the whole game.** Hold to fill, press to turn over. Walls and moats are just repeats of the same two.
- **There is no body.** The bucket floats over the pointer. Nothing on the beach is you. A tower appears where you tap: you get the result without doing the act.
- **A press decides little.** It decides where. The shape is fixed (a 3 × 3 tower), and so is the amount, nearly. There is little room to make something that is yours.
- **There is nothing to build for** (problem 4), so the taps have no reason.

Round 2 cut the spade and the hand because three tools were too many to read. That was right about the tool bar. But cutting to one object with one press left too little to play.

### What we want

Play that feels physical, with more than one thing to do. It should still be learnable in seconds by someone who did not ask to play.

### Proposal

See the research round below. In short: the games that do this well put you on the beach, with a tool in hand. Each act is a stroke you see and hear. Jovi's call: no figure and no tools. Your finger is the hand. You grab a handful, see it in your finger as you carry it, and drop it where you let go. [game_directions.md](../game_directions.md) works it out.

## 2. It has to be 3D, with a camera you can turn

### The problem

Holding the phone, Jovi wants to rotate the beach and see it from different angles. That is not there at all.

### Why, from the build

- **The camera is fixed on purpose.** Round 2's critique recommended it for two reasons. Setbacks then always happen on screen. And a camera to manage is a second skill.
- **Isometric doesn't fit a tall phone.** A square patch in isometric is a diamond twice as wide as it is tall. At a size you can aim at, it fills the width of a phone and about a quarter of its height. The rest is backdrop.
- **Round 2's 3D view never had a camera in your hand.** It turned in eighth turns with keys and buttons. Turning it by hand was never tried.

### What we want

3D that you turn with your fingers, as in any 3D game on a phone.

### Proposal: the 3D view comes back, with a touch camera

Round 2's pixelated 3D view (`mid_prototype_2/shared/pixel3d.js`) comes back as the game's view. It is three.js rendered small, reduced to the four tones, with outlines from depth. A perspective camera looking along the beach fills a tall phone with beach, not backdrop.

The camera follows the conventions people already know from phones:

| Gesture | What it does |
| --- | --- |
| One finger | The hand: grab, carry, drop (problem 1). Never the camera |
| Two fingers, twist | Turns the camera around the beach |
| Pinch | Zooms, between close up and the whole beach |
| Two fingers, drag | Moves across the beach |

Roblox turns its camera with a one-finger drag. Here one finger is the hand, so the camera takes two fingers, as maps do. Small turn buttons at the screen's edge cover anyone who never tries two fingers.

- **Limits keep it readable.** The camera never goes under the sand or straight overhead. It stays above the beach and within a zoom range.
- **Setbacks are framed for you.** Input is already locked while a setback plays. The camera turns to show it, and then you get control back. That answers round 2's worry about losses off screen.
- **Camera moves are logged, not scored.** Whether someone looks at the loss or turns away may say something. Watch it in replays first.

### Risks to watch

- **A second skill.** Round 2's point still stands. Jovi's call is that the 3D is worth it. The naive-player test has to cover it: on a phone, someone who has never played a 3D game turns the beach and builds something within 15 seconds.
- **Dither shimmer.** Round 1 named it: screen-space patterns crawl when the camera turns. The sand's patterns should belong to the sand, as they do in the isometric view.
- **Cost on a phone.** A bigger beach means more blocks to draw. Each chunk becomes one mesh, rebuilt only when its sand changes. The 3D view has only run in headless Chrome, with software WebGL.

## 3. Too little beach, and no way to move around it

### The problem

The patch you work on is short. There is not enough there.

### Why, from the build

The patch shrank to fit a phone with a fixed camera, as round 2's critique proposed: 24 × 24, down from 64 × 96. At 28 and 32 the corners fall off the screen. With a fixed camera, the beach can only be as big as the screen.

### What we want

A beach with room in it, and a way to move around it: to reach the water for wet sand, to go back to a teddy, to build somewhere else.

### Proposal: a bigger beach, and a camera that moves with you

- **A beach of about 48 × 64.** The engine runs at any size and sleeps when settled, so the cost is in drawing, not in the sand.
- **The camera is yours.** It moves over the beach and is no longer fixed on a patch. Carrying a handful to the screen's edge moves the camera with it.
- **What the room is for:** the three teddies at three heights, far enough apart that going from one to another is a choice. Also the kid's run, the neighbour's plot, and somewhere to build away from the teddies.

### What it changes in the measurement

- **"Elsewhere" becomes a real choice.** On a 24 × 24 patch, everywhere was near everything.
- **Coming back to a teddy** is a handful dropped near a moved teddy at its new spot, and how soon after the setback it comes.
- **Carrying is not work.** Effort stays as sand moved per 10 s. Time spent carrying from the water is part of what building costs, and the pace band, measured against the player's own round 1, absorbs it.

## 4. No teddies, so no goal

### The problem

Jovi didn't see the teddy bear, so they didn't see the goal of the game.

### Why, from the build

Round 2's build order put the teddies at step 3, behind the gate after step 1. So step 1 asked Jovi to judge a toy with no reason to play it. That order was a mistake. The goal is part of the mechanic, and the play can't be judged without it.

### Proposal

- **The teddies are on the beach from the first sketch:** three of them, at three heights, the same for everyone. They can't be picked up or buried, and they slump when wet.
- **The rest of round 2's teddy section stands:** what a teddy wants, the postures, the kid tipping them out, setbacks that move them somewhere new, and the sea taking them all at sunset. The kid's arrival can wait for a later step.
- **The goal lines stay:** A, "Keep the teddies dry until sunset." B, "It's your beach until sunset."

## Research round: Roblox games that do something similar

Jovi's suggestion: Roblox games have very simple mechanics and still hold people. What do they do that this game doesn't?

This research comes from guides, store pages and Roblox's documentation, not from playing the games. Playing two or three of them on a phone for ten minutes each is worth doing before step 2's sketch is fixed.

| Game | The loop | What to take |
| --- | --- | --- |
| [Build to Survive the Disasters](https://sportskeeda.com/roblox-news/build-to-survive-the-disasters-guide) (2013) | Build a shelter on your plot in a set time. A disaster hits. Build again | The shape of our game: build, the world tests it, build again. Our setbacks are its disasters |
| [Build a Boat for Treasure](https://www.bluestacks.com/blog/game-guides/roblox/beginners-guide-build-a-boat-for-treasure-roblox-en.html) | Build a boat from blocks, sit in it, sail down a river of obstacles, and collect gold at the end. Each run shows which part needs reinforcing | The loss is the content, not a failure screen. You see what broke, and the next build answers it |
| [Natural Disaster Survival](https://perfectionrobloxgames.miraheze.org/wiki/Natural_Disaster_Survival) (2008) | Short rounds on an island. Each round, a named disaster | Short rounds, one named event each, the same for everyone in the round |
| [Dig](https://beebom.com/roblox-dig-gameplay-guide) (2025) and [Dig the Backyard](https://www.sportskeeda.com/roblox-news/dig-backyard-a-beginner-s-guide) | Walk up to the ground with a shovel in hand and click to dig. In Dig, a short minigame with a progress bar follows. Then sell, upgrade, repeat | Each dig is an act with a body and feedback: a swing, a bar, a sound. Not the timing minigame: skill at timing would leak into the reading |
| Roblox's own [mobile controls](https://create.roblox.com/docs/input/mobile) | A thumbstick that appears where the left thumb lands. Drag anywhere else to turn the camera, pinch to zoom, tools used with a tap | Use the convention instead of inventing one. Roblox also offers tap to move instead of the thumbstick |
| Outside Roblox: [Sandcastle](https://store.steampowered.com/app/3216520) (Bubblebird Studio, demo 2026) | Gather wet sand, raise walls, carve battlements, dig moats that hold back or turn aside the waves. Sand and water physics. [Defensive walls](https://80.lv/articles/building-defensive-sand-walls-in-relaxing-sandbox-game/) are the point | The closest game to ours. The sea is the opponent, a moat can steer water, and a few tools each do one clear thing |

What they have in common:

- **You are on the beach.** A character with a tool in hand: the act happens in the world, and you see it happen. Here, the sand in your finger plays that part.
- **The camera is yours.** Drag to turn, pinch to zoom.
- **The loop is short and repeats:** build, the world tests it, see what failed, build again.
- **Loss is part of play,** not a screen that ends it.
- **What we don't take:** progression, currencies, upgrades, pets, multiplayer. Our game lasts two minutes and measures one thing. Getting stronger over time would change what the setbacks cost.

One caution. Our players are adults after a coaching chat, and many have never played Roblox. A thumbstick plus a dragged camera is a learned skill. Whatever we take has to pass the naive-player test on someone who has never played it.

## The two directions that were weighed

Jovi chose B, with the finger as a hand that grabs, carries and drops sand. A is not built. The comparison is kept as the record of what was weighed.

| | A. A character on the beach | B. No character, a free camera |
| --- | --- | --- |
| You are | A small figure with a spade and a bucket | A pointer, as now |
| Moving | A thumbstick that appears under your left thumb, or tap the sand to walk there (a switch, to compare) | None: the camera moves, not you |
| Acting | Tap a tool (spade, bucket) to use it where you stand: the figure digs, carries, turns the bucket over | Tap and hold on the sand: dig, turn over |
| Camera | Follows you. Drag to turn, pinch to zoom | Drag to turn, pinch to zoom, two fingers to move across the beach |
| From | Roblox's defaults, Dig | Sandcastle, round 2's 3D view |
| Learn in seconds | Roblox players, yes. Others, to be tested | Yes, if one finger acts and drags never act |
| The kid and the neighbour | Figures like you, on the same beach | Figures you watch |
| Coming back to a teddy | Walking back to it | Building near it |
| Cost to build | The most: a figure, walking, a little animation, collision with sand and teddies | The least: round 2's 3D view, a touch camera, the bucket as now |

The first draft recommended A. Jovi's call goes the other way: no figure, and the finger is the hand. B's "tap and hold" becomes grab, carry and drop, with no tools at all. [game_directions.md](../game_directions.md) works it out.

### What it changes in the measurement

- **The bots play through the same input:** a touch on the grid, a path, a release. The handful lives in the deterministic simulation, stepped in the same fixed ticks. The camera stays in the view and never touches the simulation.
- **The pause before the first action after a setback** is measured to the first grab.
- **Coming back to a teddy:** a handful dropped near a moved teddy at its new spot.
- **Same, different, elsewhere, stopped** are read against the teddies, as round 2's critique set out.
- **The thresholds reset again:** effort bins, pace bands, cost thresholds. Bump the weights version.

## Build order for the next round

Build it as mid prototype 4, in `mid_prototype_4/`, copying what it keeps from `mid_prototype_3/` and round 2's 3D view from `mid_prototype_2/`.

1. **Play the research.** Jovi plays two or three of the games above on a phone, and this file is updated with what they found.
2. **The sketch.** The 3D view with a touch camera, the bigger beach, the three teddies sitting at their three heights, and the hand: grab, carry, drop. No time, no setbacks. The gate: Jovi plays it on a phone. The naive-player tests: plain taps build something within 5 seconds, and the beach is turned within 15.
3. **Time:** the sun, the shadows, the light going down, the rounds, the sea at sunset. Round 2's critique, section 4.
4. **The teddies in full:** the kid tips them out, wet and dry, the postures.
5. **The three setbacks,** aimed at the teddies and the castle, with the camera framing each one.
6. **Events, scoring and bots,** connected back up, with the last round's "knowing the sea wins" logged and not scored.
7. **The simpler lab.**

## What happens to mid prototype 3

- **Kept:** the engine at any size and its tests, the scoop and tower plans, the badge's rule (a note never outlives the state that caused it), the browser check and its naive player, the four tones, the no-cache server.
- **Stopped:** the isometric view as the game's view, the fixed camera, the 24 × 24 patch, and the bucket. They stay in the folder. The tower plan may come back as how a wet handful lands.
- **Back from mid prototype 2:** the 3D view.

## Open questions, to settle by playing

- How big is a handful, and how fast does it grow while you hold still?
- How big a beach, and how far can you go from the teddies?
- Two fingers for the camera, or grab the land to move it? Does anyone find either without being told?
- Free orbit, or turning in steps? How far does the zoom go?
- Does framing each setback make a movable camera safe for the measurement?
- Can someone who has never played a 3D game turn the beach and build within 15 seconds?
- Do the four tones shimmer when the camera turns, and does a bigger 3D beach run on a mid-range phone?
- Does a teddy on the beach from the first second give the taps a reason, before any setback?
