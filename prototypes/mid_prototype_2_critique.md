# Critique of mid prototype 2

Mid prototype 2 built step 1 of [the mid prototypes' critique](mid_prototype_critique.md): one voxel sand engine, drawn two ways, as sandboxes with tools and no game. It is described in [README.md](mid_prototype_2/README.md). Jovi played both views. This file records the choice they made, what worked, the four problems, and what to build next. The points are Jovi's. The proposals under each are a first answer and are open to change.

Order of work: the view first, then time, then the teddies, then the setbacks and the measurement, then the lab.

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
| What you learn | Nothing new: point and click | A second skill, on top of the tools |
| Setbacks | Always on screen | Can happen off screen, so the player may not see the loss |
| Room to build | Less: roughly 24 × 24 to 32 × 32 blocks | All of it |

**Recommended: a smaller patch with a fixed camera.** Two reasons:

- **Setbacks happen on screen.** The measurement depends on the player seeing the loss. With pan, the kid could run through the part of the beach you are not looking at.
- **One skill, not two.** The game lasts about three minutes, for people who did not ask to play. A camera to manage is a second skill, and it competes with the tools.

The fallback, if a patch that fits feels too cramped, is one zoom step (whole beach, close up) and pan, with the camera pulling back to show each setback.

A square patch in isometric is a diamond as wide as its side times the block size. At 16 px a 24 × 24 patch fills a 390 px phone. At 32 × 32 the far left and right corners fall off the sides, as they do now. The engine's size is one number in `config.js`. The pace bands, effort thresholds and cost thresholds were going to be reset for 3D anyway.

## 2. There is no goal

### The problem

You can stack sand, which is nice, but what do we expect players to do? A goal is missing.

### Why, from the build

Step 1 was a sandbox on purpose. The toy was step 3. But playing it shows the sand on its own gives no reason to build. The measurement needs one too. The first critique's point still holds: a setback means something only if it undoes something the player cared about.

### What we want

Something simple to want, that the sand serves, that a setback can undo, that the player can come back to or leave, and with no right answer.

Jovi's idea: teddy bears thrown around the beach, and it is up to the player whether to protect them. Maybe a few, and you try to get them all.

### Proposal: a few teddies, and bringing them somewhere safe

- **They arrive at the start.** The kid tips out a bag of teddies, which land around the beach, some near the water. The spots are scripted, the same for everyone. It is also a first look at the kid, who comes back later as a setback.
- **Three teddies.** That is enough for "protect them or not" to be a real choice, and few enough to read at a glance.
- **What a teddy wants:** to be dry and above the water. A mound or a wall keeps it that way. They never wander, because movement they chose would be luck in the script.
- **The hand picks them up.** That gives the hand a real job (problem 4). A tight grab area, so a click meant for the sand still reaches the sand.
- **They show how they are by posture:** sitting up when safe, droopy when wet, on their side when knocked over, bobbing when floating. Never broken, never lost: the sea washes them back to the shore.
- **The setbacks undo it physically.** The tide soaks them and floats them off their mound. The kid kicks them over. The neighbour builds over their spot and sets them aside.
- **The goal line.** A: "Keep the teddies dry until sunset." B: "It's your beach until sunset."
- **No counter on screen.** The teddies' postures say how they are. A number ("2 of 3 safe") would turn the game into a score, and the reading is not about how many were saved.

"Get them all" as a collecting task was considered and not taken. Collecting needs no sand, so building would stop mattering and the setbacks would undo nothing the player built. "Bring them somewhere safe" keeps both: you gather them, and you build to keep them safe.

### What it changes in the measurement

- **Rescuing replaces replanting the flag:** how soon after a setback the player picks up a teddy that was knocked over or washed off.
- **Where they put it** adds to "same", "different" and "elsewhere": the same spot, higher up, behind a wall, further from the sea.
- **With three, how many they go back for** is evidence too. Leaving some lying is not the same as leaving all of them.

### Risks to watch

- **Caring is not persisting.** Teddies are cuter than a flag. Someone who rushes to them may be showing that they like teddies, not that they persist. Compare how fast people rescue teddies with how fast they rebuild sand, and keep the response class weighted above the rescue.
- **B may lose its point.** Teddies in the water ask to be saved even when nobody says so. Keep B: it is the test of exactly this.
- **Grab areas.** Three teddies are three spots where a click picks something up instead of digging. The mid prototype cut its shells from five to three for this reason.
- **Tone.** Wet, droopy and knocked over is the worst a teddy gets. Funny or a little sad, never upsetting.

## 3. Time doesn't pass

### The problem

Nothing shows time passing. Jovi wants to see it, to test whether time pressure is enough to drive the core loop: gather sand, build, look after the teddies, lose some of it, decide what to do.

### Why, from the build

The sandbox has no rounds and no sunset. The mid prototype's day was a sun in a sky, and the isometric view has no sky.

### What we want

A day you can see go by in about two minutes, so there is a reason to act now, without a countdown that makes it feel like a test.

### Proposal: the sun, the shadows and the light

- **A small sun in the top bar** that crosses an arc from noon to sunset. It is the clock, and you read it without thinking.
- **Shadows on the beach** that lengthen and swing as the sun moves, dithered in the darkest tone. In isometric they are cheap: a shadow per column, from the sun's direction.
- **The light goes down.** Toward sunset more of the picture moves to the darker tones, sea first. The four tones stay the same four. What changes is which one each thing uses.
- **The rounds come back now, not at step 5.** The mid prototype's four rounds and sunset (about two minutes) give the day its length.

Something to try: the sea rising slowly through the afternoon, the way a real tide does, with the scripted waves on top. It would be the strongest clock of all. The risk is that a constant pressure on everyone near the water confuses the reading after each setback, and that every low teddy is lost at the end whatever anyone does. Try it by playing; don't build the measurement on it.

The test: does a visible day make people hurry? And with the teddies, is that enough of a loop to keep someone going for two minutes?

## 4. The hand doesn't seem to do anything

### The problem

Jovi could not tell what the hand does.

### Why, from the build

It pats sand firm. Packed sand never slides and dissolves at half the speed. But the only change you see is that the speckle goes and a thin outline appears, and the payoff shows only when you dig beside it or the tide comes in. Its other job, picking up the toy, had no toy yet.

### Proposal

- **The hand picks up and carries teddies.** That is its main job now.
- **Patting stays, but you can see it.** The patted sand presses down a block with a short flash. Packed sand gets a pattern of its own, such as brick lines, instead of "flat with an outline".
- If people still don't pat, cut patting rather than explain it.

## Smaller things in the screenshot

- **Dry heaps read as bubbles.** Every step on built sand is outlined, so a dry heap becomes a cluster of little rings. At bigger blocks, outline only real drops and leave 1-block steps to the shading. Or draw step outlines a tone lighter than silhouettes.
- **The terrace lines** described under the choice above.

## Build order for the next round

Continue in `mid_prototype_2/`. It is still the same round, now with the view chosen.

1. **Isometric only, at Jovi's angle, fitted to the phone.** A smaller patch at about 16 px blocks and a fixed camera. Fix the terrace lines and the bubbly heaps. The check: someone can see what they are doing.
2. **Time.** The sun in the top bar, the shadows, the light going down, the rounds and the sunset. Still no setbacks.
3. **The teddies.** The kid throws them in. The hand picks them up. Wet, dry, upright, knocked over. Try A's and B's lines here, by playing: with no instruction, do people protect them?
4. **The three setbacks**, aimed at the teddies and the castle.
5. **Events, scoring and bots** connected back up. The bots move to tools and teddies, and the tests assert each bot's reading in A and B.
6. **The simpler lab.**

## What happens to mid prototype 2

- **Kept:** the voxel engine and its tests, the three tools, the preview ghost and the badge, the four-tone look, the isometric view, the browser check with its naive player.
- **Changed:** the patch's size and the block size, the default angle, the hand's job.
- **Stopped:** the 3D view. It stays in the folder, not developed further.

## Open questions, to settle by playing

- How small can the patch be and still hold a castle, three teddies, the kid's run and the neighbour?
- A fixed camera, or zoom and pan?
- One teddy or three?
- What exactly does a teddy want: dry? above the water? inside walls?
- Does a visible day make people hurry, and is that enough to drive the loop?
- A rising tide as the clock: yes or no?
- Does B still mean anything with teddies on the beach?
