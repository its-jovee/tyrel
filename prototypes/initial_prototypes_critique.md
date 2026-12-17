# Critique of the initial prototypes

The first prototypes (A and B, described in [README.md](initial_prototype/README.md)) are not what was wanted. This file records the two problems and proposes what to build next. The two problems are Jovi's. The proposals under each are a first answer and are open to change.

Order of work: the interaction first, then the live metrics view.

## 1. The game is not fun to play

### The problem

Building is a tap that puts a disc on a 9 by 11 grid. There is no physics, so there is nothing to feel. Sand does not pour, pile, slump or wash away. The setbacks delete discs; they do not knock anything over.

This matters for more than polish. The game measures what someone does after losing something they built. If building is not satisfying, the loss means nothing and the reading means nothing.

### What we want

A physics simulation of sand, and an interaction designed around what the finger is doing. The gestures to think through:

- **Tap and hold to grab** a handful of sand, then **release to drop** it.
- **Pinch** to push sand together into a mound or a wall.
- Possibly **drag** to carry or to dig, and **pat** to pack loose sand so it holds.

The player should be shaping a structure they have in mind, and the sand should behave well enough that the structure is theirs.

### Proposal: a falling-sand simulation in 2D

Two directions were named: physics like Noita's, or three.js.

**Recommended: Noita-style falling sand.** The beach becomes a side-on grid of small cells. Each cell is empty, dry sand, wet sand or water, and moves by simple local rules every tick.

- **It gives the right feel.** Dry sand pours and settles at its natural slope. Wet sand holds a steep wall. Water flows, soaks sand and erodes it.
- **The setbacks become physical.** The tide is water rising through the grid, so the castle slumps from the base. The kid is a body moving through cells and scattering them. The neighbour is sand pushed in from one side.
- **It stays deterministic.** The rules are integer rules on a grid with a seeded random number generator, so bots and tests keep working and the same inputs give the same beach.
- **It is cheap.** Roughly 200 by 300 cells on a canvas runs well on a phone and needs no library.

**Not recommended: three.js.** It is a renderer, not a physics engine, so the sand simulation would still have to be written or brought in. A 3D beach also makes touch harder, because a finger on glass is 2D and depth has to be guessed. It costs more on a phone and is harder to keep deterministic.

The cost of the recommendation is the view. The current beach is seen from above and behind. A falling-sand beach is seen from the side, as a cross-section, with the sea coming in from one edge. The flag, the shells and "Sit and watch the sea" all carry over.

### Gestures in the falling-sand version

| Gesture | What it does | Why |
| --- | --- | --- |
| Hold on sand | Scoops cells under the finger into the hand, more the longer the hold, up to a handful | Gathering takes time, so effort becomes real |
| Drag while holding | Carries the handful | Lets the player choose where to build |
| Release | Pours the handful from that point | The satisfying moment |
| Pinch | Pushes cells between the two fingers together and packs them | Makes walls and towers that hold |
| Tap on a pile | Pats it: turns loose sand to packed sand | A cheap, repeatable action for careful builders |
| Hold at the waterline | Scoops wet sand, which holds its shape better | Rewards going closer to the risk |

Open questions to settle by playing, not by arguing:

- Is pinch reliable enough on mobile Safari, or does it fight the browser's zoom? A one-finger fallback may be needed.
- How big is a handful, and how fast does the hand fill?
- Does the player need to see their hand, or is a ring under the finger enough?
- Sound and haptics for scoop, pour and pack.

### What this changes in the measurement

The scoring was built on taps. It has to be rebuilt on sand.

- **Effort** becomes the amount of sand moved per unit of time, judged against the player's own pace in round one.
- **Sand lost** becomes a real count of cells displaced by the setback.
- **Same, different, elsewhere** is read from where the sand goes after the setback and what shape it makes, compared with before.
- **The flag** needs a rule for when it stands. It could need a minimum height of packed sand under it, which gives the goal line something physical to mean.
- **The bots** have to act through gestures, so they need rewriting.

The Bayesian model, the weights file and the rules for missing evidence can stay. What feeds them changes.

### Build order for the interaction

1. A sand sandbox with no game: grid, sand, water, scoop and pour. Decide if it is fun before anything else.
2. Pinch and pack, wet and dry sand.
3. The three setbacks as physical events.
4. The flag, the rounds and the sunset on top.
5. The event log and scoring connected back up.

Step 1 is the test. If scooping and pouring is not satisfying by itself, nothing built after it will rescue the game.

## 2. The metrics are invisible

### The problem

There is a long write-up on what is measured and why. None of it can be seen while the game is played. The current debug view is a text panel laid over the game. It covers the beach, and it shows numbers where it should show a model.

### What we want

Two phones side by side on one screen.

- **Left phone:** the game, played as a player would play it.
- **Right phone:** the Bayesian network, updating in real time as the player makes decisions.

Someone watching should be able to see a choice on the left and its effect on the right, with no explanation.

### Proposal: a lab page

A page at `/lab/` with two phone frames.

The right phone draws the network as a picture:

- **One node at the top** for the thing being measured, shown as three bars: let go, steady, keep going. It starts at the prior and animates on each update.
- **Three groups below it**, one for each setback: tide, kid, neighbour. A group is greyed out until its setback happens.
- **Inside each group, the observations:** the response class, the pause before the first action, the flag going back up, and the effort.
- **When an observation arrives**, its node lights up with its value, its link to the top node pulses, and the bars move. The link's thickness shows how much that observation counts.
- **Missing evidence is shown as missing**, with the reason, such as "already stopped".
- **Pace** sits to one side as the thing that adjusts the effort thresholds.
- **A short log line** under the picture says what just changed in plain words, such as "Replanted the flag in 1.1 s: leans keep going."

Details that make it useful:

- **Provisional updates.** During the window after a setback, the network shows a live, dashed estimate that firms up when the window closes. Otherwise nothing moves for many seconds at a time.
- **A scrubber** to replay a finished session and watch the network rebuild step by step.
- **Bots on the left phone**, so the keep, steady, let go, redirect and confused players can each be watched with the network beside them.
- **A and B switchable** from the same page.

Both phones would read the same event stream in one page, and the right phone would call the same scoring function as the result screen. The text debug panel can then be removed.

A later option is to run the network view on a second real device while someone plays on their own phone. That needs a connection between devices and is not needed for the first version.

## What happens to the current prototypes

- **Kept:** the event log format, the scoring model and weights, the Thomas chat before and after, the result screen, the A and B split, and the review.
- **Replaced:** the beach simulation, the renderer, the input handling, the response classifier and the bots.
- **Removed:** the text debug overlay, once the lab page exists.
