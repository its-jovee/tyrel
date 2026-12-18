# A home for the crabs · Prototype 8

Thomas invites the player to make a home for three hermit crabs before sunset. A short film brings them back to the chat. Thomas replays a specific moment, describes what happened and asks what the player was thinking. Even an untouched beach gives him two distinct moments to ask about.

## Public demo

[Play A home for the crabs](https://tynel-crabs.depinejovi.chatgpt.site/) · [Debrief with Thomas](https://tynel-crabs.depinejovi.chatgpt.site/?session=example-crossroads.json) · [Moment scoring](https://tynel-crabs.depinejovi.chatgpt.site/?moments=1) · [Live lab](https://tynel-crabs.depinejovi.chatgpt.site/?lab=1&observe=1)

[Watch a simulated player](https://tynel-crabs.depinejovi.chatgpt.site/?lab=1&observe=1&bot=burrows) · [Player hypotheses](https://tynel-crabs.depinejovi.chatgpt.site/?network=1) · [Build network](https://tynel-crabs.depinejovi.chatgpt.site/?model=1) · [Three explanations](https://tynel-crabs.depinejovi.chatgpt.site/?coach=1) · [Pilot review](https://tynel-crabs.depinejovi.chatgpt.site/?review=1)

The hosted game uses the scripted examples embedded in the standalone file. Run `node tools/hosted.cjs` from this folder to create the public entry point at `output/hosted/index.html` from `latest.html`.

## Local demo

Open [latest.html](latest.html) directly for the self-contained demo. It includes the career conversation, the network, 27 scripted recordings, the game, the 3D guide and the lab. The file works offline. For a live development server, use Node 22 or newer. No install or build step is needed.

```sh
cd prototypes/mid_prototype_8
npm run serve
```

| Open | Use |
| --- | --- |
| [Three decisions in one round](http://localhost:5189/network.html?moments=1) | Pick a question, jump to each piece of evidence or replay the whole choice. **Answer Thomas** opens the player’s view. |
| [Start in the debrief](http://localhost:5189/?session=example-crossroads.json) | Try “The countdown” and compare it with “I only saw one” in a fresh tab. |
| [Invitation](http://localhost:5189/?demo=1) | Seed 7, presenter controls hidden, about 90 seconds including the film |
| [Live player hypotheses](http://localhost:5189/?lab=1&observe=1) | Play with Thomas floating at the bottom. Watch the network update from gameplay. Pause or restart in the lab. |
| [Food and the live network](http://localhost:5189/?lab=1&observe=1&lens=food) | Start with the Food topic pinned. Use Pour to drag a berry, or Dig to open a path and watch Yellow use it. |
| [Watch a change of approach](http://localhost:5189/network.html?session=example-switch.json&lens=food&t=1&play=1) | One player helps in two different ways before the second wave. |
| [Drag Yellow ashore](http://localhost:5189/network.html?session=example-rescue.json&lens=timing&t=18&play=1) | Watch the Timing graph change on the first successful rescue. |
| [Catch Yellow with sand](http://localhost:5189/network.html?session=example-catch.json&lens=timing&t=18&play=1) | Compare a new bank across the outgoing current with [leaving the beach untouched](http://localhost:5189/network.html?session=example-idle.json&lens=timing&t=18&play=1). |
| [Watch a simulated player](http://localhost:5189/?lab=1&observe=1&bot=burrows) | The three-room player starts immediately. The debrief waits until you open it. |
| [Replay the first three carries](http://localhost:5189/network.html?lens=ownership&t=0&play=1) | The player graph starts with equal weights. Rewind, switch topics or open an exported JSON recording. |
| [Three rooms, three explanations](http://localhost:5189/network.html?coach=1) | Change the example answer to see how the same actions lead to different work questions. |
| [Talk to Thomas](http://localhost:5189/?session=example-burrows.json&moment=layout) | Answer the room question yourself. Start with a recorded simulation and an empty chat. |
| [Build network](http://localhost:5189/network.html?model=1) | Compare recordings, scrub to any second and toggle the evidence behind each hypothesis. Open a local export with **Open JSON**. |
| [Watch the fixer](http://localhost:5189/?bot=fixer) | Automatic play through the debrief |
| [Presenter lab](http://localhost:5189/?lab=1&seed=7) | Play, inspect the timeline, seek, tune sand, compare candidates and save JSON. Restart to change player or seed. |
| [Saved debrief](http://localhost:5189/?session=example-fixer.json) | Instant fallback from a complete scripted session |
| [Pilot](http://localhost:5189/?pilot=1) | Save only with consent. See [five first plays](pilot.md) and [review](http://localhost:5189/study.html). |

For a recording of your own, play at 1× in the lab. Choose **Save JSON** and put the download in `sessions/` as `hero.json`. Open [the saved debrief](http://localhost:5189/?session=hero.json). The longer form `?session=sessions/hero.json` also works. Both replay the inputs and go straight to the conversation. Keep the original download.

On a phone, use the host’s LAN address in place of localhost on the same network. Keep the local server running. Fonts, models, sprites and effects work offline. Reloading clears unsaved replies. The server makes this folder accessible to devices that can reach it. Remove private exports after the demo.

## Playing

Give each crab a dry place to rest. The illustrated example before **Start building** runs on its own disposable beach. It shows one wall meeting a wave. Your recording starts with a clean beach.

- Hold to pour and drag to build a bank. A pale crest marks cells a crab cannot climb. Moving farther in a tick releases more grains up to a cap. A second pass makes the wall higher. Switch to **Dig** and cut through the bank to open a channel.
- In **Pour**, tap a crab for a heart. Drag a crab to carry it, then release to set it down. The pickup radius is 5.8 cells. A quick tap lasts up to 0.32 seconds.
- Yellow fetches berries from the shore. Orange dots lead to the berry and green dots lead to the friend waiting for it. Yellow prefers the friend who has eaten less, with Teal first in a tie. A raised bank can block either leg of a trip.
- Dig a doorway, carry Yellow, or drag a loose berry straight to Coral or Teal in **Pour** mode. Tap either friend while Yellow holds the berry to call it over. A heart and crumbs mark a delivery. You can still feed friends if Yellow is swept away.
- Teal hates enclosure, paces and calls for air. Dig an exit and watch Teal run toward it. Coral seeks a quiet spot close to the sea. A dry, sheltered nook within rows 30–54 with no roommates or neighbours within 15 cells lets Coral settle. Company or incoming water can wake it. Pour just behind any crab to steer it.
- Tap the floating Thomas portrait for hints or answer his questions as you play. Open **Our chat on the beach** after a reply to revisit the exchange. The dialogue uses local scripted choices. Free text is available in the debrief.
- A tall bank can divert water. Water can also get around its ends, overtop it or pool inside a room. A crab trapped in deep water for five seconds drowns. Lift it out or dig an opening before then.
- After pouring, tap **Test wave** during a lull. Stripes show where the next crest could reach on a copy of the current beach. Look for a gap and reinforce it. The clock keeps running. The preview clears after 2.4 seconds or when you start working again.
- Watch the outgoing water. Pour across a moving crab’s path to catch it, or drag it up to dry sand. Bubbles under each shell show how long you have to grab it. In a split current, one shell has less time. If it drifts away, it’s gone for the rest of the round.

### Timing and simulation

The playtest revisions change the original [brief](BRIEF.md). Five four-second waves start at 9, 18, 32, 49 and 68 seconds. Building and carrying continue during waves. At 40–42 seconds a runner crosses the sand’s centre of mass and removes at least 40%. At 59 seconds the best-sheltered remaining crab from second 58 heads for the sea. Teal wins ties. Carry it back and it retries four seconds later, up to three attempts. Sunset at 78 seconds leads into an 8× film and a final wash. Skip to chat at any time during the film.

The overhead cove uses Canvas 2D and a 105 × 161 grid at 24 ticks per second. Local grain transfers settle steep slopes. Wet sand holds a steeper bank. Four pressure updates per tick route water through gaps and around ridges. Moving water erodes and redeposits sand. From the second wave onward, a seeded channel cuts deeper into exposed banks. This is a stylized height and pressure simulation. The offshore fish, glints and last wash are visual effects.

The wave at 18 seconds can pull one exposed crab offshore. The waves at 49 and 68 seconds can pull two if both are in sufficiently deep channels at least 20 cells apart. The first split requires all three still on the beach. A single rescue window lasts five seconds. A split gives the deeper shell 3.5 seconds and the other five. Other exposed crabs may slide closer to the sea. With no input on seed 7, Yellow disappears at 27 seconds, Coral at 58 and Teal at 77. In the straight-wall test at row 47, a single pass protects all three through the first wave and fails on the second. Four passes protect all three through both waves.

The same 7B CRT model moves between the thread and speech balloons. Local portraits cover browsers without WebGL 2. The tilted agent icon comes from 7B and the bow tie wordmark comes from the Tynel mock. The film, 3× clips and timeline share a compact display cache. If a clip fails, two still frames and the question remain available. Analysis always uses full simulation precision.

## Picking a question from a difficult choice

In [one recorded round](http://localhost:5189/network.html?moments=1&session=example-crossroads.json), Yellow turns away from Teal with a berry after the player taps Coral. Coral asks for a sea view and the player carries Coral inland. At the final surge Teal and Yellow are both offshore. Teal has less time. The player grabs Teal and Yellow drifts out of reach. Thomas starts with “What made you reach for Teal first?” and keeps the other two episodes for the player to choose.

[The event reader](decisions.js) needs competing needs, a player action and an observed outcome. In the live lab it sees only the log up to the displayed time. In the recording viewer the Moments tab shows the completed shortlist, including each step’s timestamp. The Player hypotheses tab still updates as the timeline moves. Neither chat, bot identity nor Bayesian work hypotheses enter the picker.

| What adds interest to a question | Points |
| --- | ---: |
| Two competing needs or alternative responses were present | 25 |
| The log identifies an action the player took | 20 |
| A result can be shown on the beach | 15 |
| A wave, rescue window or departing crab put time pressure on the action | 15 |
| The approach changed, as when the player cut open a wall they had just closed | 15 |
| A second consequence is visible, such as a second shell saved or lost | 10 |

The first three conditions are required. These are hand-set priorities for conversation. They do not estimate a trait, a chance of success at work or the quality of a decision. Rescuing both shells and losing one have the same weight. An unassisted delivery, a missed request, idle play and a loss without a relevant action earn no decision points on their own. The player sees the event, question and options, with no numbers.

The highest eligible topic leads, provided there is another independent clip. The second slot still favours a qualifying repeated pattern when it fits. Remaining slots favour other decisions and then the ordinary observation library. The picker rejects overlaps and repeated decision titles. Every new decision exports its point breakdown and a timeline of the evidence. Run `node tools/decisions.js` to reconstruct the simulated questions from recorded gestures alone.

| Compare these recordings | What changed |
| --- | --- |
| [Save Yellow first](http://localhost:5189/?session=example-priority.json) and [save both](http://localhost:5189/?session=example-both.json) | Which shell was reached while both clocks were running, then where each shell ended up. |
| [Dig Teal a door](http://localhost:5189/?session=example-exit.json) and [add sand](http://localhost:5189/?session=example-reinforce.json) | Teal uses the new exit and gets wet, or a fresh stroke after the request keeps Teal dry in the same closed room. |
| [Move Coral closer](http://localhost:5189/?session=example-shore.json) and [move Coral inland](http://localhost:5189/?session=example-inland.json) | The same request leads to two different moves and different contact with the next wave. |
| [Feed Teal twice](http://localhost:5189/?session=example-seconds.json), [split the berries](http://localhost:5189/?session=example-delivery.json) and [redirect a delivery](http://localhost:5189/?session=example-redirect.json) | Both friends ask for one berry. Thomas checks who actually received it and whether the player intervened. |

[Review consented exports](http://localhost:5189/study.html) to compare opening questions about decisions with those about ordinary observations. The review counts replies, follow-ups, corrections and skips in manual, untuned 8.6 sessions that opened the lead without a cold start. Use one final export per play. Read the second replies for concrete experiences. The comparison is descriptive and cannot establish that a different question caused someone to stay.

## Comparing Thomas’s questions

These seed 7 examples are simulations with recorded gestures. Each link opens the relevant clip and question.

| Recording | Evidence to check |
| --- | --- |
| [Wide outline](http://localhost:5189/?session=example-outline.json) | The first corner is far away, but the completed outline surrounds all three crabs before the first wave. |
| [Rescue from the surf](http://localhost:5189/?session=example-rescue.json) | The player saves Yellow early on. Later, Coral and Yellow are both drifting and the player grabs Coral first. |
| [Catch with a bank](http://localhost:5189/?session=example-catch.json) | New sand stops Yellow on its way out. Thomas asks what made the player pour there. |
| [Guided inside](http://localhost:5189/?session=example-guide.json) | Teal moves away from a nearby pour before the opening closes. Thomas asks about the gap without assuming intent. |
| [Drain the room](http://localhost:5189/?session=example-dig.json) | Digging opens a channel and the water drains. |
| [Lift the crab](http://localhost:5189/?session=example-carry.json) | The same flood ends with a pickup. |
| [Leave it closed](http://localhost:5189/?session=example-stay.json) | The same flood lasts five seconds and teal goes under. |
| [Repair](http://localhost:5189/?session=example-fixer.json) | Every pour in the 15 seconds after the runner lands in the damaged area while coral crosses sand elsewhere. |

Choose a suggested answer or **Something else** for free text. **That’s not quite right** records a correction and drops the follow-up about work. **Leave it aside** skips the question. The other clips are available below. No trait estimate or hiring recommendation is produced.

## What can Thomas learn?

A player moved each crab farther from the others on average and left each in its own enclosure. The replay establishes a sequence of choices in this game. It leaves their reasons open.

| Example explanation | What Thomas asks about | Possible use after confirmation |
| --- | --- | --- |
| Some privacy | An occasion when time alone helped the player work | Ask a teammate how much uninterrupted time they had last week. |
| Their different needs | What changed when colleagues needed different ways to contribute | Ask how someone’s written feedback changed a team decision. |
| Trying out walls | The experiment ends on the beach | No career preference enters Explore. |

The examples in the presenter view are illustrative. Uploaded recordings show only the player’s own replies. In the debrief, the player gives a work example, picks something worth checking and confirms the wording before Thomas brings it to Explore. They can decline, change the topic or remove the item. The choices and interview questions are scripted. No model infers a work preference from the text. Kept items stay in the current session and its explicit JSON export. They do not update an external profile or job ranking.

A useful pilot outcome is a new, player-confirmed question that changes how they would compare two jobs. Count explicit confirmations separately from taps on example answers. Ask later whether they actually used the question and what they learned from the answer.

## Live Bayesian network

Select **Player hypotheses** on the recording page or open the live observer above. **Follow play** switches to the topic of the latest decision. Choosing a topic pins it. Uncheck a choice to calculate the result without it. Turn off **Assume a link to work** to keep the beach strategy and return all work hypotheses to their priors.

The observer skips the invitation, automatic chat questions and autoplay film. Thomas still reacts to events and gives hints when tapped. At sunset it stops on the beach with all moments available through **Open debrief**. The normal game and saved debrief keep their usual flow. The presenter sees this model. The player in the regular demo never sees the weights.

| Hypothesis to investigate | Evidence available during play | Competing explanation |
| --- | --- | --- |
| [Distinct ownership or shared responsibility](http://localhost:5189/network.html?lens=ownership&t=15) | A carry changes mean spacing by at least six cells. An occupied layout can count instead after three calm snapshots if a pour closed a room and no crab was picked up in that phase. | Separate walls might limit flooding. |
| [Direct contact or changing conditions](http://localhost:5189/network.html?session=example-carer.json&lens=priority&t=54) | Opening move, first fresh gesture after each wave, lifting a flooded crab or digging a drain. | Taps can be curiosity. The tutorial demonstrates pouring. |
| [Restoration or a change of plan](http://localhost:5189/network.html?session=example-fixer.json&lens=recovery&t=43) | Compare the first second of fresh sand after damage with recent pours in that same zone before the hit. | The player might already have been working in the gap. |
| [Early safeguards or intervention during a crisis](http://localhost:5189/network.html?session=example-rescue.json&lens=timing&t=75) | A new bank protects an exposed crab, fresh sand stops a rip, or a player brings a crab in the current to dry land. | A player may still be learning the controls. A room can double as a barrier. |
| [Removing obstacles or helping directly](http://localhost:5189/network.html?session=example-switch.json&lens=food&t=18) | A completed delivery after a verified crossing, berry relocation, lift or direct handoff. | Doing it directly might be faster or keep a bank intact before a wave. |
| [Revising a plan or holding to it](http://localhost:5189/network.html?session=example-fixer.json&lens=feedback&t=72) | A carry on a departure attempt, opening Teal’s room after an exit request or adding more wall near Teal. | Moving a crab inland might be about the next wave. |

[The event reader](player-model.js) processes events in tick order. The same code runs on a growing log and on a replay truncated to the visible time. It never reads bot identity, replies, moment selection, future frames or an exported posterior. The chart uses one point per included decision. Repeated samples of the same room add no weight. The model stays at the prior when there is no qualifying action.

**Timing** counts the first verified intervention per wave. An early bank requires at least half a second of pouring around its creation since the last wave, and evidence that the bank kept an exposed crab dry. The other direction requires an actual catch or a deliberate drop on dry land. A preview alone, a wall left over from a previous wave, a forced drop or losing a crab contributes nothing. The rescue recording starts at equal weights and reaches 52.5% for intervening as a problem unfolds after three rescues. The idle recording stays at equal weights even after three losses.

Each topic has a three-state work hypothesis H and a three-state round strategy S, including a neutral alternative. Given the opportunity types, the model is `P(H) P(S|H) ∏ᵢ P(choiceᵢ|S, opportunityᵢ)`. All choices in a topic share the same S. The work posterior sums over S. The model also predicts a direction for the next qualifying choice in the game. The six topics remain separate, so a gesture relevant to two topics is never combined into a single score.

All conditional tables are hand-set and inspectable. In the three-room recording the individual ownership hypothesis moves from 33.3% to 41.8%, 49.0% and 54.5%. The strategy of increasing spacing reaches 71.8%. Even conclusive evidence for that strategy would cap the first work hypothesis at 68% under the assumed table. These are illustrative model weights. The work link has no validation in humans. Nothing inferred here is saved to Explore or used to rank jobs.

### Bringing food home

Run `node tools/food.js` for four policies across eight seeds. Each starts with the same bank. The table shows the number of runs that produced at least one qualifying Food choice and the work hypothesis weights for the seed 7 replay. The columns give the weight on removing an obstacle, helping directly, and no consistent preference. The weights are illustrative. They cannot establish a career preference.

| Replay | Runs with evidence | Clear a path | Help directly | No preference | Ask Thomas |
| --- | ---: | ---: | ---: | ---: | --- |
| [Dig a doorway](http://localhost:5189/network.html?session=example-doorway.json&lens=food&t=5) | 7/8 | 40.3% | 26.4% | 33.3% | [What were you hoping Yellow would do next?](http://localhost:5189/?session=example-doorway.json) |
| [Hand out berries](http://localhost:5189/network.html?session=example-delivery.json&lens=food&t=18) | 8/8 | 21.0% | 46.6% | 32.4% | [How did you decide who got the next berry?](http://localhost:5189/?session=example-delivery.json) |
| [Change approach](http://localhost:5189/network.html?session=example-switch.json&lens=food&t=18) | 8/8 | 32.8% | 32.8% | 34.4% | [What changed between those two trips?](http://localhost:5189/?session=example-switch.json) |
| [Leave the bank closed](http://localhost:5189/network.html?session=example-blocked.json&lens=food&t=8) | 0/8 | 33.3% | 33.3% | 33.3% | [Seeing where Yellow got stuck, what would you do with that bank next?](http://localhost:5189/?session=example-blocked.json&moment=food) |

The graph updates once the berry reaches a friend, with at most one choice per trip. A route needs an earlier blockage and a crossing through a cell opened by digging, or a berry moved from a blocked spot into reach. A direct handoff needs at least six cells of travel, a release within ten cells of a friend and Yellow available at pickup and release. A lift must land Yellow within reach of the berry or recipient on the release tick. A tap alone, an automatic delivery, a forced drop or a lost berry leaves Food unchanged. Other topics can still update, for example when a new bank keeps a crab dry.

In the mixed example, watch seconds 4–5 and 17–18. The first delivery favours clearing a path. The second restores a tie between the two directions. Try **The tide was coming** in the conversation to discuss deadlines or **Just experimenting** to leave it on the beach.

### Forecast check

Run `node tools/player-signals.js` to replay seven policies across eight seeds. For each topic, use only earlier choices to predict the next qualifying decision. The first observation cannot be tested. A tied forecast earns no hit. The comparison repeats the most recent direction on the same topic.

| Next choice | Forecasts | Correct | Correct by repeating last | Brier loss |
| --- | ---: | ---: | ---: | ---: |
| Carry spacing | 52 | 38 | 38 | 0.218 |
| First response after a wave | 118 | 88 | 88 | 0.211 |
| Shift after damage | 16 | 3 | 3 | 0.299 |
| Timing of intervention | 30 | 25 | 23 | 0.209 |
| Food assistance | 2 | 2 | 2 | 0.209 |
| Direction on departure | 16 | 16 | 16 | 0.163 |

Equal odds give a Brier loss of 0.250. Lower is better. One spacing forecast was tied. Timing beat repeating the last choice by two hits. The seven standard bots supplied only two repeat Food choices, too few to assess forecasting. The separate food simulations exercise the mechanics with scripted choices. Predictions after damage performed worse than equal odds. Treat that topic as exploratory. The repeated scripts make some sequences very predictable. The simulation checks mechanics only. For a human pilot, keep the network hidden, evaluate later choices on fresh players, and compare any proposed link to work with a separate work decision collected before showing the player a reading.

## Reading the build network

Use [one shared room](http://localhost:5189/network.html?model=1&session=example-fortress.json), [three rooms](http://localhost:5189/network.html?model=1&session=example-burrows.json), [joining two walls](http://localhost:5189/network.html?model=1&session=example-join.json), [building inland](http://localhost:5189/network.html?model=1&session=example-elsewhere.json) or [idle](http://localhost:5189/network.html?model=1&session=example-idle.json). These are scripted input recordings. The presenter lab also shows the graph for the current session after play. **See this second on the beach** links the evidence to the replay.

The graph separates measured facts from hypotheses about a build. The left side shows what was on the sand. The arrows describe an assumed generative model. Toggle a node to see how much the comparison depends on that observation. Open **Prior, conditional tables and calculation** to inspect the weights. All probabilities are hand-set and illustrative. The graph has no access to the bot name, answers or chat. Thomas only cites logged events and geometry. Only the player can say whether a wall was about privacy, safety, convenience or something else.

| View | What counts | Why it matters |
| --- | --- | --- |
| Room use | Full-grid four-way escape paths, occupants per space, all three pair distances and the last carry | An enclosure can be roomy. Crabs can gather in an open space. The model conditions spacing on occupancy. |
| Wall connections | Eight-connected crests at height 0.6, share in the largest bank, closed pockets and observed joins | One continuous wall can surround several rooms. A join requires surviving parts of at least six cells each from two earlier banks, plus fresh crest cells from a pour in the merged bank. |
| Shore distance | Centre of the footprint by mass, nearest crest, each crab’s position and last carry direction | The resting shoreline is always zero. Measure up to 160 cells inland, even during a wave. The shore, middle and back bands split at 54 and 107 cells. |

The first complete arrangement that holds across three consecutive calm snapshots sets the default frame. Otherwise use the last calm second with three crabs before departure. The join example opens at the first connection. Observations update by second. A frame is a single observation window. Adjacent frames are never multiplied as independent trials. A sustained half-second pour gates construction evidence. A carry needs six cells of movement, excludes forced releases and holds both neighbours fixed at their original positions when measuring the change in average gap.

Each view in [network.js](network.js) uses the factorisation `P(H) P(A|H) P(B|A,H) P(D|H)`. H has three equally weighted building hypotheses. A describes construction, B an associated outcome and D an action. B blends the hypothesis table at 35% and the context table at 65%. The calculation sums over missing observations and normalises the result. Removing all observations restores equal weights. Time selection, game physics and assumed likelihoods all affect these estimates. They have no demonstrated predictive validity for human motives.

## Export and evidence

`crabs-8.6` records the seed, configuration, initial and final settings, tuning changes, tick-stamped input, events, snapshots, computed metrics, every candidate, selected moments, in-game dialogue and debrief transcript. The `metrics.habitat` field includes one-second observations and default model results. The `metrics.currents` field tracks pulls, stops, offshore drifts, drops and losses. The recorded test gesture produces a `wave_test` event and replays the preview on a separate grid. The `metrics.food` log and lab table record berries, pickups, blockages, crossings, changes of recipient, deliveries and successful help. Replay rebuilds those events from the seed and gestures. Version 8.5 keeps its original single rip, berry routine and moment ranking. Version 8.4 keeps the pre-foraging movement and currents. Version 8.3 keeps its original water behaviour on replay. Earlier exports use [v81](v81) or [v82](v82). Session URLs accept local JSON names only.

Pours record position, amount, stroke start and nearest crab. Digs record removed mass. Carries record picks, moves and drops with duration and signed displacement. Other events include taps, reactions, trampling, blocking, room changes, rescues, drowning, departures and retries. Wave records include exposure per crab, lost sand, new deposits and affected cells. One-second snapshots include structures, footprint area and each crab’s position, state, shelter and enclosure. The transcript associates opens, replays, answers, corrections, skips, replies and Explore with moment IDs.

## Metrics and moment library

See [config.js](config.js) for thresholds. Lower z means closer to the sea.

| Measure | Interpretation |
| --- | --- |
| Home | Four-connected cells above 0.08. Mass share within 16 cells of a crab. Sixteen nine-cell rays test 0.35 sand. A 41-cell square tests local enclosure at 0.6. |
| Profiles | At 17.9, 39.9 and 77.9 seconds record Walls, Together, Apart, Tall, Low and wide, Decorated, Elsewhere and Sketch where supported. A separate footprint just before second 9 checks the opening outline. |
| Baseline | From first pour to first profile, mass per active second, active fraction and concentration on seven-cell tiles. Missing denominators stay null. |
| Sea | Second wave restart time, ten-second pace versus baseline, footprint overlap, inland shift of at least eight cells and Jaccard similarity of home labels. |
| Protection | For every wave compare peak reach with contact at the crab’s cell. A shielded crab must have been in range without a hit or a lift. |
| Current | At 1.83 seconds into the wave, depth of at least 0.17 can start a slide. On a strong wave the most exposed eligible crab at depth 0.26 or more can enter a rip. Sand at height 0.35 can stop it. A dry rescue requires a drop at least seven cells inland outside pooled water and below water level 32. |
| Rooms | Full-grid four-way escape paths. A pour must seal a room for at least one second. Guidance also requires movement away from a recent pour. A closed pool at depth 78 or more starts the five-second rescue window. |
| Kid | Pour share over 15 seconds in the damage zone expanded by three cells, concentration versus baseline, trampling elsewhere and exits from shelter. Repair starts at 0.6. Building on ends at 0.2. |
| Trampling | Group same-crab dents fewer than 12 ticks apart with mass of at least 0.4. Compare six-second responses outside events. A pattern needs four complete episodes and 55% agreement. |
| Departure | First nearby action, carries of at least six cells in either direction, three blocks by new sand or enclosure at sunset, reaching the sea and trampling during attention. |
| Start and finish | First gesture or five-second wait, eight-second breaks, final 15 seconds idle, and a last ten-second pour rate at least twice baseline. |

| Theme | Moments |
| --- | --- |
| Start | First move, surrounding outline, last push |
| Meaning | First home, shared or separate rooms, joining walls, building farther inland |
| Loss | After the sea, after the kid, flooding and rescue, pauses, contrast between restarts or paces |
| Care | Helping with a delivery, blocked food routes, sand holding back water, catching a crab in the current, carrying it ashore, closing a room, repeated responses to trampling, departing crab |

Rarity and contrast each contribute 35%, magnitude 20% and event peak 10%. Confidence discounts sparse action, threshold proximity and tuned windows. Eligibility starts at 0.5. Sea and departure have a 0.6 confidence floor. A recorded flood with a known outcome gets full confidence in an untuned window. For ordinary observations, rank is `0.45 × (base score + loss bonus)`. The bonus is 0.1 for a loss and zero otherwise. A verified decision uses its topic points divided by 100 instead. The lab shows each component and reason.

### Patterns the player repeats

[notice.js](notice.js) looks for things a player does several times without deciding to. All but the door need at least three instances in the log. [A scripted carer](http://localhost:5189/?session=sessions/example-carer.json) shows three of them. Counts are written as words and rebuilt from the replay in the checks.

| Pattern | What Thomas says | Needs |
| --- | --- | --- |
| First touch after a wave | “After four of the five waves, the first thing you touched was a crab. The sand came second.” | Same first move after 3 of at least 4 waves |
| Where sand returns | “The sea took sand from your build four times. Three times, your next sand went straight back to the stretch it had taken.” | 3 waves, compared with where the sand went before each wave |
| Attention between crabs | “Nearly all your sand and carrying went to the coral and teal crabs. Almost none of it reached the yellow one.” | 10 seconds of sand, carrying or taps beside crabs |
| Who gets an answer | “When the teal crab spoke up, your next sand or touch was beside it twice. The coral one spoke up three times, and your sand stayed where it was.” | 3 unprompted lines from a crab while the player was busy elsewhere |
| The door | “You closed a wall around the teal crab and it asked ‘Where’s the door?’ A few seconds later, you dug one.” | Teal’s line after a room the player closed |
| Taps | “You tapped the crabs eight times. Every tap came as a wave was going out.” | 3 taps |

After the lead, the picker shows a repeated pattern when one fits. Different replies can lead to different work questions. A reply such as “I only saw one” can end the topic on the beach. The thresholds and rates are design assumptions. Idle and random flicks produce none of these patterns.

## Checks

```sh
npm test
node tools/moments.js
node tools/decisions.js
node tools/food.js
node tools/player-signals.js
node tools/example.js
node tools/example-carer.js
```

The last two commands regenerate the 27 scripted examples. [moments.json](moments.json) holds individual seed results. All 63 tests passed. Fixer, fortress, burrows, elsewhere and idle matched the intended lead on 8 of 8 seeds. Stopper matched on 7 of 8. On seed 2 the player repeatedly blocked the departing crab and that question won. All 56 sessions had at least two moments. All 40 active leads reached 0.5. Idle and scribble had no strong leads. Replay checks compare sand, crabs, events, metrics, candidates and chosen questions. Copy checks reconstruct numbers from the event log.

The random control uses short flicks every seven seconds. A denser random walk can generate enough real trampling to register a repeated response. Neither a bot match nor a hand-set base rate establishes what a player meant. The five-person pilot remains open.

With local Chrome and Playwright installed, set `PLAYWRIGHT_PATH` to the package location if needed. Browser checks write local captures to `output/playwright/`.

```sh
node tools/check.cjs
REALTIME=1 WEBGL=1 node tools/check.cjs
node tools/session-check.cjs
node tools/mobile.cjs
node tools/network-check.cjs
node tools/career-check.cjs
node tools/player-check.cjs
node tools/tide-check.cjs
node tools/food-check.cjs
node tools/decision-check.cjs
```

The first two cover the invitation and fixer through film, debrief, replies and Explore at 390 × 844 and 1366 × 882. The first uses an accelerated clock with WebGL disabled. The second runs the 3D portrait in real time. The session check covers seeking, both URL formats, corrections, export, pilot review, clip fallback and replay between browser and Node. The mobile check uses Chrome touch emulation at 3× pixel density and checks compact layout at 320 × 640. The network check exercises evidence toggles, example changes, the local file picker, graph seeking and the tutorial on both viewport sizes. Physical phone speed and Safari remain unverified.

The decision check covers the ranking, jump links, saved clip, follow-up opt-out, timeline rewind and pilot counts. The food check verifies Thomas in the live lab, phone and desktop handoffs, changing hypotheses, the saved question and its work follow-up. The tide check exercises touch and mouse rescues, the rescue debrief, both example graphs and the Test wave preview. The player check compares live updates with replay on both screen sizes. It also covers the offline file, excluded choices, disabling the work link, manual input and observer review. The career check opens the direct file and HTTP builds, compares the three explanations, verifies 3D rendering and tests confirmation, removal and saved answers. To rebuild the portable copy after editing the source, run `node tools/portable.cjs` with esbuild 0.28.2 available, setting `ESBUILD_PATH` to its package directory if necessary. Only the named scripted inputs are embedded.
