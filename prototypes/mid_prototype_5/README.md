# Hold the wave: mid prototype 5

The levels direction ([levels_direction.md](../../levels_direction.md)), built. Five small beaches, a teddy on each, 8 blocks of sand and a wave on its way. Try again or skip, always free. Beach 4 can't be held by anyone. The 3D Tynel head hosts it, teaching by doing in a gamified first-time flow. A castle kit decorates the teddy's spot. Beside the game, a lab shows the Bayesian network reading persistence after a failed attempt. It updates live with every tap, and when the day ends it shows the outcome of the test.

## Run

No build step, nothing to install. Node 22 or later. three.js r170 is vendored in `vendor/`, so it runs offline, apart from the web fonts.

```sh
cd prototypes/mid_prototype_5
npm run serve        # http://localhost:5177
npm test             # the beaches proved, the rules, the bots and the network, headless, about 1 s
npm run check        # plays it in headless Chrome with the server running, about 2 minutes (--quick skips the bots)
```

| URL | What it is |
| --- | --- |
| `/` | Landing page |
| `/play/` | Thomas's offer, the head, five beaches, Thomas's second guess, and the lab |
| `/play/?lab=0` | The player's view only |
| `/play/?bot=keep&speed=4` | A bot plays, and the network reads it. Also `steady`, `let_go`, `skip_all`, `solver` |
| `/play/?skipintro=1` | Straight to the head |

On a phone, the lab is behind the Lab button at the top right. To try it on a phone on the same Wi-Fi: `http://<your-computer's-ip>:5177/play/?lab=0`.

## What's where

| File | What it does |
| --- | --- |
| `shared/water.js` | The wave as a puzzle: water fills the grid from the sea, one cell per step, for a fixed number of steps. Blocks, rocks and dunes stop it. Deterministic, no DOM |
| `shared/solver.js` | The smallest wall that holds, and every wall with no spare block, by branching on the water's shortest way in |
| `shared/levels.js` | The five beaches, the budget (8), the hourglass (45 s), the castle kit |
| `shared/game.js` | The game as a state machine on a clock it is given: beaches, attempts, hourglass, retry, skip, decorating, every event |
| `shared/evidence.js` | Events to observations, live: retry decisions, beach 4, pace, ability, activity |
| `shared/bayes.js` | The network: nodes, conditional probability tables with their reasons, exact inference |
| `shared/reading.js` | The reading, how sure, the card's sentences, said against did, the built-in agreement check |
| `shared/bots.js` | Five bots that play through the same engine, headless or in the page |
| `shared/view3d.js` | The beach in 3D: voxels in the 29's colours, the wave, the teddy, the hourglass, the castle |
| `shared/head.js` | The Tynel head from `Tynel face/`: the GLB, its emote variants, the bow tie that wiggles while it talks |
| `shared/lab.js` | The live network, the claim over time, the evidence, the events, the outcome |
| `shared/app.js` | The glue: the first-time beats, input, the tray, the postcards, the chat, the card |
| `shared/copy.js` | Every string the player reads |

## The beaches

The wave is not physics. Water starts in the sea and spreads one cell per step to the four neighbours, for the beach's reach. The teddy is dry if the water can't reach it in time. A wall can work by closing the way in, or by making the way round longer than the reach. The second kind is the shape that isn't obvious.

The teddy sits on a 3 × 3 spot you can't build on. That is where decorations go, and it is also what makes the levels work: a ring around the spot always costs 9 blocks, one more than the bucket holds.

| Beach | What it is | Reach | Smallest wall | What the solver says |
| --- | --- | --- | --- | --- |
| 1 · The cove | The lesson. A dotted line across the cove's mouth | 14 | 4 | The dotted line holds |
| 2 · The slant | The wave comes in at an angle | 9 | 5 | 10 walls of 5 hold, hundreds of 6: easy |
| 3 · The split | A rock splits the wave | 12 | 7 | Only 2 walls of 7. Straight rows and the ring all fail. The answers use the rock, or turn the water with an arrowhead |
| 4 · The open beach | Can't be held. Nine columns, eight blocks | 13 | **9** | No wall of 8 holds. The search checks them all |
| 5 · The rock | The same wave as beach 4, with a rock | 13 | 8 | Solvable, but only with a hook round the rock |

Beaches 4 and 5 have the same wave on purpose. On 5 the rock is what makes 8 blocks enough, so a player who learned on 4 that a straight wall falls short can find it.

How I found them: [`smallestWall`](shared/solver.js) on candidate layouts, sweeping the reach and the rocks, keeping the ones where the natural first walls (a straight row of 8, a ring missing one block) fail and the smallest wall is what the beach needs. `npm test` re-proves all of it on every run.

## The first time, hosted by the head

The 3D head sits in the top corner and talks in one-line bubbles, typed out with a blip. Its emotes are the GLB's own material variants. Its bow tie wiggles while it talks. It never plays and never hints at a solution. Its reactions are scripted and the same for everyone. A failed wave gets `thinking`, a skip gets `neutral`, a held wave gets `happy`, and the wave itself gets `surprised` while it runs.

| Beat | The head | What the player does | Event |
| --- | --- | --- | --- |
| Switch on | The screen flickers off to `happy`. "Hi! Five little beaches. Keep the teddy dry." | Taps to start | `ftue_step {boot}` |
| First block | "Tap the sand to put down a block." A hand points at the dotted line | Places a block. The bucket shows 7 | `ftue_step {place}` |
| Taking back | "Tap a block to pick it up again." Only if they haven't after 3 blocks | Optional | `ftue_step {remove}` |
| The line | "Fill the dotted line." | Fills it | |
| The wave | "Ready? Send the wave." The button pulses | Sends it. Beach 1 holds | `ftue_step {send}` |
| Held | "Dry teddy." The teddy waves, sparks fly, the wall grows crenellations | | `ftue_step {held}` |
| Decorating | "Castle kit unlocked", and "Want to make it nice? Build the teddy a castle." The tray slides up, a hand points at the spot | Builds, or taps Next beach | `ftue_step {decor}` |
| The hourglass | Beach 2 slides in, its hourglass turns over. "Each beach has until the sand runs out." | | `ftue_step {timer}` |
| First failure | "The water got through there. Try again, or skip to the next beach. Both are fine." Both buttons glow, equally | Either | `ftue_step {choice}` |
| After that | Silent, apart from the emotes, and "The tide's turning. Next beach." when an hourglass runs out | | |
| The end | "That's the day. Let me show you what I saw." | | |

What makes it a game and not a tutorial:

- **The lesson is a quest:** put down a block, fill the dotted line, send the wave, keep the teddy dry, decorate. Each ticks off with a chime. It's shown on beach 1 only.
- **The castle kit unlocks** when beach 1 holds.
- **Five postcards** fill the rail at the top as each beach ends. Every beach gives one, held or not, so the collection rewards no strategy.
- **The held wave celebrates:** the teddy waves, sparks fly, the blocks grow crenellations.

Nothing counts up and nothing scores. The quest and the postcards reward taking part, not retrying or skipping.

## Decorating: the castle kit

| Piece | What it does |
| --- | --- |
| Tower | Stacks up to three high |
| Turret | Caps a tower |
| Flag | Goes on top of a tower or turret, or in the sand. Lime, Tynel's colour |
| Shell, starfish, umbrella | One per cell |
| Towel | On the spot only |

Same gesture as the sand: if the piece can go on top of what's there it does, otherwise the tap picks the top piece up. The rules from the direction hold:

- Decorations go only on the teddy's spot and the dune behind it. Those are never cells a wall can use; a test checks every beach.
- They never block the water. When a wave gets through they go soggy (they slump) and dry on the next try.
- Retrying keeps them. Taste is never scored: the network only learns that they decorated, under Activity, never what.

## The hourglass

A small 3D hourglass on the dune beside the teddy. It turns over as the beach arrives and its sand runs down over 45 s. There are no digits, no ticking, no red. When it runs out the tide rises over the beach, the postcard is taken and the next beach slides in. A failure with less than 6 s left is logged but not counted as a decision. Idle time at the end is logged as `idle_ms` and reads as missing, not persistence.

## The network

One node is the claim. Three more hidden nodes are context or the gate. Every observation hangs off one or two of them. Inference is exact: 3 × 3 × 3 × 3 = 81 joint states, enumerated on every observation. The numbers are first guesses set by reasoning, not fitted. Each carries its reason in [`bayes.js`](shared/bayes.js).

| Node | States | Prior | Role |
| --- | --- | --- | --- |
| Persistence after a failed attempt | let go · steady · keep going | .30 · .40 · .30 | The claim |
| Pace | quick · typical · slow | .25 · .50 · .25 | Context: changes what attempts and pauses mean |
| Ability | low · mid · high | .25 · .50 · .25 | Context, not subtracted |
| Engagement | absent · busy · playing | .10 · .30 · .60 | The gate: busy is not absent |

| Evidence | Parents | What it says |
| --- | --- | --- |
| Retry decisions | persistence | One per failed wave on beaches 2, 3, 5. P(retry) = .30 · .62 · .88 |
| How soon | persistence, pace | At once, a pause, a long pause. Weighted lightly (likelihood to the power .35) |
| Beach 4 | persistence, pace | 1 wall or none · 2 or 3 · 4 or more · until the tide. A slow player fits fewer walls, so for them 2 or 3 says more |
| Pace on beach 1 | pace | Median seconds per block on the lesson, as soft evidence |
| First wave held? | ability | Beaches 2, 3, 5. Never moves the claim |
| Activity | engagement | A block on beach 1, waves sent, decorating, idle stretches. Never moves the claim |
| Said in the chat | none | The one said item. Compared with the claim, never combined |
| Tracking, later | persistence | Not observed: the network's prediction that they act again within 3 days of a real setback. What the reading is for |

What the lab shows as you play:

- **The network.** Each observation lights its evidence node and pulses up its edges, then the parents' bars move. A chip on the claim says how far it moved on the axis. The claim also shows where it sits between let go and keep going, with its spread.
- **The claim over time.** The posterior after each observation, as stacked bands with a line at each beach. Hover to read the values.
- **Evidence.** Every observation, what it says about each level of the claim, and how far it moved it.
- **Events.** Every event with its heartbeat, and a download of the whole session as JSON.

Colours: let go is orange, steady a neutral grey, keep going blue. It's a diverging scale, because neither end is better. Checked with the dataviz validator: the two poles pass colour-vision and normal-vision separation. The grey midpoint fails the chroma floor on purpose, so it reads as "nothing". Every value is also printed as text.

## The outcome of the test

When the day ends, Thomas's second guess slides in, in Tynel's card grammar: five postcards, "What I saw on the beaches · only you confirm", the guess, one moment per beach (beach 4 with the head's wink: "couldn't be held. Not by anyone, I checked"), how sure, the said and did gap as a question, something to try, and That's it · Not quite · Leave it aside.

The lab shows the same outcome for the team:

| Part | What it is |
| --- | --- |
| Reading | The level, the sentence, the posterior, how sure, the position on the axis, the Tracking prediction |
| The gate | No reading if they never placed a block on beach 1, or sent no wave on beaches 2 to 5 |
| The solver | Beach 4 has no wall of 8, and each beach's smallest wall |
| Built-in agreement | Retry rate on beaches 2, 3, 5 against how long they kept at beach 4: do they point the same way |
| Said and did | The said item against the reading |
| Enough evidence | Observations of the claim, against the aim of 10 to 15 |
| Not counted | Late failures and idle stretches |
| What moved it most | The four observations that shifted the claim furthest |

The reading feeds Thomas's coaching only. It never reaches roles or companies.

## Events

Every event carries the heartbeat: version, time, level, attempt, blocks on the beach, decorations, time left in the hourglass.

`session_start {source_slot, version, device}`, `said {answer}`, `ftue_step {step}`, `level_start {name, role, reach, hourglass_ms}`, `block_placed {cell, ms}`, `block_removed {cell, ms}`, `decor_placed {item, cell, height, phase}`, `decor_removed {item, cell, phase}`, `wave_sent {blocks_used, wall, ms_since_last_result, cells_changed}`, `wave_result {held, breach_cell, path, steps, late}`, `retry {how, ms_after_result}`, `skipped {attempts, ms_on_level, ms_after_last_result, unseen}`, `timer_out {attempts, idle_ms, held}`, `idle {ms, after}`, `level_solved {attempts, ms}`, `level_end {how, attempts, ms_free}`, `session_end {ms}`, `result_shown {reading, confidence, p}`, `moments_expanded {level}`, `result_reaction {reaction}`.

## Where I departed from the direction

| The direction | Here | Why |
| --- | --- | --- |
| After a failed wave, your sand resets | The failed wall stands beside the breach until they try again. Then the sea takes it, the bucket refills, and its footprints stay | You see your wall and where the water got through together. The postcard of a beach you left shows your wall. Footprints make "the same wall again" easy, and "a new one" easy to compare |
| `retry {cells_changed}` | `cells_changed` is on `wave_sent` | At the first block nobody knows yet what the new wall will be |
| "Ready? Send the wave" | On beach 1, Send waits until the dotted line is full, and "Fill the dotted line." is an extra line | Beach 1's target is that everyone holds it first try |
| A decorating tray | A castle kit: towers that stack, turrets that cap, a flag on top | Asked for: decorate like a sandcastle, plant a flag, shape it |
| The said item in Thomas's five questions | Asked in the offer, with a Skip | The prototype has no five questions |
| Beach 4 skipped before any wave | Counts as "1 wall or none" | It's a decision made with the beach on screen. The `unseen` flag on `skipped` keeps it separable |

## What the checks showed

`npm test`: 31 tests in about a second.

- The solver's numbers for every beach: beach 4 holds with no wall of 8, and does with 9.
- The rules: the dotted line, the bucket, the wall standing until a retry, footprints, decorations never touching the puzzle, the hourglass, idle stretches, late failures, the heartbeat.
- Each bot reads as itself.
- The network: posteriors sum to one; ability, decorating and idling never move the claim; pace changes what beach 4 means.

| Bot | Reading | Persistence posterior (let go · steady · keep going) |
| --- | --- | --- |
| keep | keep going, a fair guess | .00 · .04 · .96 |
| steady | steady, a fair guess | .10 · .81 · .10 |
| let_go | let go, a fair guess, said and did differ | .94 · .05 · .00 |
| skip_all | no reading: the gate | |
| solver | a first guess: no failures to respond to | .30 · .54 · .16 |

`npm run check`: 26 checks in headless Chrome.

- A person's run with real mouse clicks: the head switches on, each first-time beat appears, a tap takes a block back, beach 1 holds, the castle kit opens, and two towers, a turret and a flag stack on one cell.
- The first failure shows the "both are fine" line with `thinking`, and both buttons light up.
- Try again logs a retry and leaves footprints.
- The card has five postcards, the lab shows the outcome, and a reaction is logged.
- Every bot in the page reads exactly as it does headless.
- On a phone: the offer, the said answer, and the lab with the network scrolling sideways.
- No console errors.

One thing the check found: at 10× in a slow browser, a frame jumped about 2 s of game time, so bots played too slowly and read differently. The page now steps the game in 50 ms slices whatever the frame rate.

## What still looks bad

- **Nobody has played it.** The reaches, the 45 s, the layouts and every number in the network are guesses the solver can check but only playtests can tune. Is beach 3 failed first try by 70%? Does beach 4 look solvable for 2 waves or more?
- **Not tested on a real phone.** Headless Chrome with software WebGL only. Two WebGL contexts (the beach and the head) on a low-end phone may be slow.
- **The wave's reach is invisible.** The wet band shows it on beaches 1 and 2. On 3 to 5 the whole beach is in reach, so the only way to learn it is to watch a wave. That may be the point, or it may read as arbitrary.
- **The decorations are small** on a phone. The camera is fixed, and the spot is about 100 px across.
- **The network's numbers are not fitted.** Retry .30/.62/.88 and the beach 4 table drive most of the reading. Skipping beach 4 without a wave moves the claim a long way (−0.68 on the axis in one check run). That may be too much for one tap.
- **The lab's edges cross** where pace feeds beach 4 across the panel.

## Open questions

The direction's own, still open: whether the head is Tynel or Thomas, five beaches or four, the grid on a phone, whether Skip appears only after the first wave, whether 45 s is right, whether decorating should wait for the wave, whether postcards can leave Tynel, and whether an impossible beach is fair to someone who didn't ask to play.

New ones from building it:

- Should a beach 4 skip with no wave count as "1 wall or none", or as missing?
- Should the failed wall stand until a retry, as here, or go at once, as the direction says?
- Does the lesson quest make beach 1 feel like a tutorial to get through, or a game?
