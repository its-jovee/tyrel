# Critique of mid prototype 2

Mid prototype 2 built step 1 of [the mid prototypes' critique](mid_prototype_critique.md): one voxel sand engine, drawn two ways, as sandboxes with tools and no game. It is described in [README.md](mid_prototype_2/README.md). Jovi played both views. This file records the choice they made, what worked, the five problems, and what to build next. The points are Jovi's. The proposals under each are a first answer and are open to change.

Jovi made three calls after a first draft, and they are folded in below:
- **The bucket is the only tool.** It is full or empty, nothing more.
- **The teddies can't be picked up.** Players build around them.
- **No teddy survives the tide at sunset.** A teddy washed away earlier washes up somewhere else.

Order of work: the view and the bucket first, then time, then the teddies, then the setbacks and the measurement, then the lab.

## The choice: isometric, at this angle

Jovi picked the isometric view, turned once with E, so the sea lies in front at the lower right and the beach rises away from you. Of the angles tried, this one was the best.

- **The 3D view stops here.** Its code stays in `mid_prototype_2/` for reference, but it is not developed further.
- **This angle becomes the default.** Turning can stay, but the game starts here.
- **It has a side effect to fix.** Turned this way, the untouched beach rises away from you, so its two terrace steps face you and draw long dark lines across the whole screen, through the patch and the backdrop. The steps on the beach should be flattened, or the untouched beach's step faces drawn a tone lighter.

## What worked

**The four-tone look.** Jovi likes it and thinks it is the right direction: it is simple to understand. Keep it, and keep the four tones as tokens in one place.

**Building something takes no instructions.** In the browser check, five plain clicks with the tool the page starts with built a pile in about 4 seconds, with a mouse and with a finger. The controls problem from the mid prototype is gone. No person has run that test yet.

## 1. Too zoomed out, and the camera can't be moved

### The problem

The view is too far away, and there is no way to move it, so it is hard to see what you are doing.

### Why, from the build

- **The patch doesn't fit a phone.** It is 64 blocks across and 96 deep. In isometric that is a diamond wider than a phone, so to fit most of it on screen a block is only 9 pixels wide. A 100-grain pile is about 8 blocks across, some 70 pixels.
- **The camera only turns.** There is no zoom and no pan. Turning changes the side you see, not how close you are.

### What we want

To see what you are doing: blocks big enough to aim at and to see change, without losing sight of the beach.

### Proposal: fit the patch to the screen, not the screen to the patch

Two ways to get there:

| | A smaller patch, fixed camera | Zoom and pan |
| --- | --- | --- |
| How | The patch shrinks until it fills the phone at about twice today's block size | Wheel or pinch to zoom, right-drag or two fingers to pan, a button to see the whole beach |
| Block size | About 16 px | Whatever you choose |
| What you learn | Nothing new: point and click | A second skill, on top of the bucket |
| Setbacks | Always on screen | Can happen off screen, so the player may not see the loss |
| Room to build | Less: roughly 24 × 24 to 32 × 32 blocks | All of it |

**Recommended: a smaller patch with a fixed camera.** Two reasons:

- **Setbacks happen on screen.** The measurement depends on the player seeing the loss. With pan, the kid could run through the part of the beach you are not looking at.
- **One skill, not two.** The game lasts about three minutes, for people who did not ask to play. A camera to manage is a second skill.

The fallback, if a patch that fits feels too cramped, is one zoom step (whole beach, close up) and pan, with the camera pulling back to show each setback.

A square patch in isometric is a diamond as wide as its side times the block size. At 16 px a 24 × 24 patch fills a 390 px phone. At 32 × 32 the far left and right corners fall off the sides, as they do now. The engine's size is one number in `config.js`. The pace bands, effort thresholds and cost thresholds were going to be reset for 3D anyway.

## 2. Three tools, and one of them seems to do nothing

### The problem

Jovi could not tell what the hand does. Their answer is to cut down to one tool: the bucket, full or empty.

### Why, from the build

- **The hand pats sand firm, and nothing on screen shows it.** Packed sand never slides and dissolves at half the speed. But all you see is the speckle going and a thin outline appearing, and the payoff only shows when you dig beside it or the tide comes in.
- **The bucket counts grains.** Each click pours part of it, the number in the corner goes down, and you switch to the spade to fill it back up.
- **Three tools mean keys, a tool bar and a badge explaining which one is in hand.** It is a lot for a game this short.

### Proposal: one bucket, full or empty

- **Empty, a click fills it** from the sand you click on and leaves a hole. That is digging, and moats are dug this way.
- **Full, a click empties it** where you click.
- **Nothing in between.** A bucketful is a fixed amount of sand. The bucket on the pointer is full or empty, and that is the only state to read.
- **How it empties: turned over, like a real bucket.** Wet sand keeps the bucket's shape: a small packed tower. Dry sand slumps into a heap. That keeps wet against dry worth something, and it puts packing back without a hand. The alternative is a plain pour into a heap.
- **The teddies can't be picked up.** A click on a teddy works on the sand beside it.
- **Sand can't bury a teddy.** It lands around it. A teddy's own column can't be dug out from under it.
- **What goes:** the spade, the hand, patting, the keys 1 to 3, the tool bar, and the switching events the first critique wanted to watch.

### What it changes in the measurement

- **Work is still grains per 10 s,** counted in bucketfuls of a fixed size. A bucketful takes two clicks, so a response window holds fewer, bigger actions. The effort bins need resetting, and the data is coarser.
- **The gate becomes a few bucketfuls emptied in round 1,** plus, in A, building near a teddy.

### Risks to watch

- **Effort as a chore.** Every bucketful is two clicks. That keeps effort real, as the first critique asked, but it may feel like work. The ghost should show both halves: where the hole will be, and where the tower will stand.
- **Building whole walls by drag is gone.** A wall becomes a row of towers. That may be a better toy, or a slower one.

## 3. There is no goal

### The problem

You can stack sand, which is nice, but what do we expect players to do? A goal is missing.

### Why, from the build

Step 1 was a sandbox on purpose. The toy was step 3. But playing it shows the sand on its own gives no reason to build. The measurement needs one too. The first critique's point still holds: a setback means something only if it undoes something the player cared about.

### What we want

Something simple to want, that the sand serves, that a setback can undo, that the player can come back to or leave, and with no right answer.

### Proposal: teddies you build around

- **The kid tips out a bag of teddies at the start.** They land at scripted spots, the same for everyone. It is also a first look at the kid, who comes back later as a setback.
- **There are three, at three heights up the beach.** One sits near the water, where any wave can reach it. One is mid-beach, where the tide reaches. One is high up, where only the sunset tide reaches. So each setback threatens a different teddy, and every one is gone by the end.
- **What a teddy wants:** to be dry and above the water. You can't move it, so you build around it: walls, a moat, towers between it and the sea.
- **Building works until sunset.** Before then, a good wall keeps a teddy dry. At sunset the tide comes in for good, and nothing survives it. That is the end of the day, not a failure.
- **The setbacks move teddies, and a moved teddy lands somewhere new.** The tide washes a teddy off and it washes up elsewhere on the shore. The kid kicks one over and somewhere else. The neighbour builds over its spot and sets it aside. Where each one lands is scripted. A teddy is never lost before sunset.
- **They show how they are by posture:** sitting up when safe, droopy when wet, on their side when knocked over, bobbing when floating. At sunset they float off together, which is gentle, not upsetting.
- **The goal lines.** A: "Keep the teddies dry until sunset." B: "It's your beach until sunset."
- **No counter on screen.** The teddies' postures say how they are. A number ("2 of 3 safe") would turn the game into a score.

"Get them all" as a collecting task was considered and not taken. Collecting needs no sand, so building would stop mattering. Teddies you can't move keep the sand at the centre: the only way to look after one is to build.

### What it changes in the measurement

- **Coming back to a teddy replaces replanting the flag:** how soon after a setback the player empties a bucket near a teddy that was moved, at the spot where it washed up.
- **How many they come back for** is evidence too. Building around all of them, some, or none are different answers.
- **"Where the sand went" is measured against the teddies,** no longer against the old castle:

| Class | Read from sand and teddies |
| --- | --- |
| Same | Straight back to protecting the teddies, the way they did before |
| Different | Back to the teddies another way: a moat instead of towers, or a wall further out |
| Elsewhere | Still building, but away from the teddies |
| Stopped | Sat down, or did next to nothing |

### Risks to watch

- **Caring is not persisting.** Teddies are cuter than a flag. Someone who protects them may be showing that they like teddies, not that they persist. Compare it with how they rebuild sand that had no teddy near it, and keep the response class weighted above the coming back.
- **B may lose its point.** Teddies near the water ask to be protected even when nobody says so. Keep B: it is the test of exactly this.
- **Tone.** Wet, droopy and knocked over is the worst a teddy gets before sunset. Funny or a little sad, never upsetting.

## 4. Time doesn't pass

### The problem

Nothing shows time passing. Jovi wants to see it, to test whether time pressure is enough to drive the core loop: fill the bucket, build around the teddies, lose some of it, decide what to do.

### Why, from the build

The sandbox has no rounds and no sunset. The mid prototype's day was a sun in a sky, and the isometric view has no sky.

### What we want

A day you can see go by in about two minutes, so there is a reason to act now, without a countdown that makes it feel like a test.

### Proposal: the sun, the shadows, the light, and the sea at the end

- **A small sun in the top bar** that crosses an arc from noon to sunset. It is the clock, and you read it without thinking.
- **Shadows on the beach** that lengthen and swing as the sun moves, dithered in the darkest tone. In isometric they are cheap: a shadow per column, from the sun's direction.
- **The light goes down.** Toward sunset more of the picture moves to the darker tones, sea first. The four tones stay the same four. What changes is which one each thing uses.
- **The sea comes in at sunset.** In the last round it creeps up the beach, the same for everyone, and at sunset it covers everything.
- **The rounds come back now, not at step 5.** The mid prototype's four rounds and sunset (about two minutes) give the day its length.

The creeping sea is limited to the last round on purpose. Before that, the three setbacks are what the reading is built on, and a constant pressure on everyone near the water would blur them.

The test: does a visible day make people hurry? And is that enough of a loop to keep someone going for two minutes?

## 5. Knowing the sea wins

### The question

Jovi's: when players know the teddies will be washed away, what do they do? There may be a signal about persistence in that.

It is a different question from the one the game has asked so far. The reading so far is about what someone does after a loss. This one is about what they do before a loss they can see coming, and can't stop. It is the old question behind every sandcastle.

### What we could read

- **The last round, with the sea coming in.** Work per 10 s against the player's own pace. Do they reinforce, keep building somewhere else, or stop?
- **The last ten seconds.** Do they keep emptying buckets in front of the teddies as the water arrives, build elsewhere, or sit and watch the sea?
- **Across the day.** Does effort hold, drop, or rise as sunset nears?

On the same axis: reinforcing to the last moment leans keep going, carrying on at your own pace leans steady, and stopping to watch leans let go. Neither end is better. Accepting that the sea wins is not giving up.

### How the player knows

| | Shown | Told |
| --- | --- | --- |
| How | The sun sinking and the sea creeping up in the last round | The intro adds "At sunset the sea comes in" |
| From when | The last round | The start |
| Same for everyone | Yes | Yes |
| What it changes | Nothing about A and B | The goal lines A and B compare |

**Recommended: show it, in both A and B, and try telling as a separate variant later.** Telling changes the goal line, and the goal line is what A and B are there to compare.

### Risks to watch

- **It reads a different thing.** Anticipating a loss is not responding to one. Don't add it to the setback reading. Log it, watch it in replays and in the lab, and score it only once we know what it says.
- **Knowing from the start can stop people building at all.** "What's the point?" is a real answer to Jovi's question, but it shrinks the setback evidence. The gate catches players who never build.
- **Stopping can be the sensible thing.** When the loss is certain, the reading must not treat stopping as failing.
- **One window, one observation.** The last round is about 20 seconds once per session. On its own it can't carry much.

## Smaller things in the screenshot

- **Dry heaps read as bubbles.** Every step on built sand is outlined, so a dry heap becomes a cluster of little rings. At bigger blocks, outline only real drops and leave 1-block steps to the shading, or draw step outlines a tone lighter than silhouettes. Bucket towers will help too: they have clean sides.
- **The terrace lines** described under the choice above.

## Build order for the next round

Build it as mid prototype 3, in `mid_prototype_3/`, copying what it keeps from `mid_prototype_2/`, so the step-1 sandboxes stay as they were.

1. **Isometric only, at Jovi's angle, fitted to the phone, with the bucket as the only tool.** A smaller patch at about 16 px blocks, a fixed camera, a bucket that is full or empty and turns over into towers. Fix the terrace lines and the bubbly heaps. The checks: someone can see what they are doing, and the naive-player test still builds something within 5 seconds.
2. **Time.** The sun in the top bar, the shadows, the light going down, the rounds, and the sea coming in at sunset. Still no setbacks.
3. **The teddies.** The kid tips them out. They sit at three heights, can't be picked up, and show wet, dry, upright and knocked over. Try A's and B's lines here, by playing: with no instruction, do people build around them?
4. **The three setbacks,** aimed at the teddies and the castle, each moving a teddy somewhere new.
5. **Events, scoring and bots,** connected back up:
   - Coming back to a teddy replaces replanting.
   - The bots play with the bucket, and the tests assert each bot's reading in A and B.
   - The last round's "knowing" behaviour is logged, not scored.
6. **The simpler lab,** with the last round shown on its own.

## What happens to mid prototype 2

- **Kept:** the voxel engine and its tests, the bucket, the preview ghost and the badge, the four-tone look, the isometric view, the browser check with its naive player.
- **Changed:**
  - the patch's size and the block size;
  - the default angle;
  - the bucket, now full or empty and turned over to empty it.
- **Cut:** the spade, the hand and patting.
- **Stopped:** the 3D view. It stays in the folder, not developed further.

## Open questions, to settle by playing

- How small can the patch be and still hold the towers, three teddies, the kid's run and the neighbour?
- A fixed camera, or zoom and pan?
- How big is a bucketful? Does turning it over into a tower feel better than pouring a heap?
- Is two clicks per bucketful real effort, or a chore?
- What exactly does a teddy want: dry? above the water? inside walls?
- Does a visible day make people hurry, and is that enough to drive the loop?
- Knowing the sea wins: should it be shown, or told? And what does knowing do to what people build?
- Does B still mean anything with teddies on the beach?
