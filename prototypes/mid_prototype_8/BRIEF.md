# Prototype 8 · A home for the crabs

Build brief. It is written for a coding agent starting from prototype 7B with no other context. Read it all before you start. Section 12 orders the work for a demo the next day.

## 1. Why this exists

Tynel is an AI career agent. Thomas is its coach. People meet Thomas in a chat on their phone. The [design brief](../../Design%20challenge%20Product%20Design%20Engineer%20%E2%80%93%20Brief.pdf), Option 2, asks for a short minigame that learns something from what people do, not what they say.

Eight prototypes taught us two things.

- **Three minutes of play cannot support a conclusion about a person.** Short behavioural tasks are unreliable and barely agree with each other or with real life ([research/summary.md](../../research/summary.md), §1). We stop trying to score a trait.
- **A moment from play can open a conversation that would be hard to start otherwise.** “How do you handle setbacks?” gets a rehearsed answer. “After the kid ran through, you spent 15 seconds rebuilding that one corner while the crabs walked over the rest. What was it about that corner?” gets a real one. The game does not replace Thomas’s question. It makes an unanswerable question answerable. The summary already points here: show the moves behind any reading, pair it with one question, and treat the gap between did and said as the material (§1, §5, §7). Showing someone a replay of their own actions and asking about it is an established interview method called stimulated recall.

**The bar for this build:** can Thomas use something that happened in these two minutes to start a conversation that would have been difficult to start otherwise? Every session must end with at least two real, specific moments Thomas can ask about. That includes a player who barely plays.

**The theme, the one thing:** what you do when what you are building, for someone else, does not go your way. We observe it through moments. We never score it.

## 2. Start from 7B

Copy `prototypes/mid_prototype_7b` into this folder, keeping this file. Do not edit 7B. Serve on port 5189 (`tools/serve.js` reads `PORT`; change its default).

**Keep and adapt:**
- `beach.js`: the free-play sand engine (pour and draw, `settle`, `plan()` for the kid’s path, `replay`).
- `view.js`, `ocean.js` and `actors.js`: the 3D beach, the sea and the kid. Also check `mobile.js`, which is a 2D canvas view. Render crabs in every view the app uses.
- `guide.js`: Thomas’s CRT head and its moods.
- `surf.js`: sound.
- `conversation.js`: the Thomas → beach → Thomas thread, the debrief with clip, question, answer chips, free text and follow-up.
- `tape.js`: the phone replay cache.
- `study.html`: pilot review, adapted to the new JSON.
- `tools/serve.js`, the vendor files and the assets.

**Remove from the copy:** protect mode and starfish, `tide.js` pressures, `trouble.js`, `runup.js`, `drift.js`, the bucket and gauge, lanes, `model.js`, `evidence.js`, `reading.js`, `reading-lab.js`, `personas.js`, `profiles.js` plans, the bucket experiment JSONs, `validity.js` and the old lab sections. They stay in 7B as the record.

## 3. The game

**Goal line from Thomas:** “These three need a home before the sun goes down.”
**Hint:** “Hold to pour sand. Drag a crab to move it.”

There is no score, no counter, no wet/dry or safe/at-risk markers, and no grading during play. Consequences are visible on the beach, not announced.

**Gestures:**
- Touch sand and hold to pour; drag to draw. Same as 7B free play.
- Touch within 4 cells of a crab to pick it up. It follows the finger and you release to drop it. A quick tap without movement makes the crab look up. Log that as a tap.
- One finger. Inputs are blocked during the three event animations, as in 7B.

**Three crabs:** hermit crabs with coral, teal and sand-yellow shells. Thomas refers to them by shell colour. They live on the sand and keep walking over what you build. That friction is the point.

**Timeline, all times in seconds of play (keep them in one `CONFIG`):**

| t | What happens | Why |
| --- | --- | --- |
| 0 | Crabs placed by seed in the middle band of the beach, spaced at least 20 cells apart | The same start for a given seed |
| 0–30 | Build. Crabs wander | First move, first home |
| 30–34 | **The sea washes everything away.** All player sand is removed, seaward first. Crabs tumble up the beach, then scurry back | A total loss, impersonal. Everyone gets it |
| 34–60 | Build | Response to total loss |
| 60–63 | **A kid runs through the home.** Use 7B’s `plan(a,'kid')`, aimed at the player’s mass centroid. Remove what is in the path, at least 40% of player mass, with path width scaled until that share is reached. Crabs scatter from the path | A partial loss, unfair. What is left against what is lost |
| 63–90 | Build | Repair or build on |
| 90 | **One crab leaves for the sea.** Rule: the crab with the highest shelter score at t = 89, with ties going to teal. It walks toward the water | Someone you built for does not want what you built |
| 90–110 | Build. The leaver retries after being brought back, up to 3 attempts, resuming 4 s after each drop. If it reaches the water it swims off, gently | Repeated choice: bring it back, wall it in, carry it to the water, let it go |
| 110 | Sunset. Thomas: “That’s sunset.” | End of play |
| 110+ | 7B’s 8× time-lapse of the session, then the final wash, then the debrief | The sandcastle ending |

Thomas speaks sparingly during play and never evaluates:
- at about 27 s: “Sea’s coming.”
- at 60 s: “Oh no—”
- at 91 s: “Looks like that one has other plans.”
- at 105 s: “Sun’s almost down.”

**Crab behaviour.** It must be deterministic, using a seeded RNG keyed by seed, crab and tick. Never use `Math.random`.
- **States:** `wander`, `rest`, `scurry`, `leave`, `carried`, `gone`.
- **Wander:** a random walk with heading persistence, at 2.5 cells/s. Every 0.5 s, turn by a seeded normal angle (σ = 0.6 rad). Stay inside the beach. Avoid z below 30, the wet band.
- **Rest:** if the shelter score is 0.6 or more, settle for 6–12 s with a tucked-in animation, then wander. Use per-crab personality: coral is a homebody (rest probability 0.8), teal a wanderer (0.4), yellow a follower that biases its heading toward the nearest crab.
- **Sand:**
  - **Trample:** walking on cells above `H_TRAMPLE` (0.12) removes up to 0.015 height per tick within a 1.5-cell radius. Log it.
  - **Blocked:** sand at or above `H_CLIMB` (0.6) blocks the crab. It turns away and logs `crab_blocked`.
  - An enclosed crab stays enclosed. Low walls get walked over and dented. This is what makes “home” mean something mechanically without a right answer.
- **Leave:** head to the sea at 1.6 cells/s. If blocked, follow the wall to look for a gap. If fully enclosed, stay put and play a tapping-at-the-wall animation.

**Determinism and replay.** Carries are inputs. Record them in the same input stream as pours (`{x,z,down}` for sand, `{crab,phase:'pick'|'move'|'drop',x,z}` for carries) so `replay()` reproduces sand, crabs, events and moments exactly. Test this.

## 4. What to log

Log every event with the tick and the state it happened in. The format is player, action, time, by, target and result, from Mislevy et al. 2014 in the summary.

| Event | Fields |
| --- | --- |
| `pour` | tick, x, z, amount, down, nearest crab and its distance |
| `crab_pick` / `crab_drop` | tick, crab, x, z, ticks held, displacement, displacement toward the sea (Δz, negative is seaward) |
| `crab_tap` | tick, crab |
| `crab_trample` | tick, crab, x, z, mass removed |
| `crab_blocked` | tick, crab, x, z |
| `crab_settle` / `crab_wander` | tick, crab, shelter score |
| `crab_leave` / `crab_retry` / `crab_gone` | tick, crab, attempt |
| `event_start` / `event_end` | kind (`sea`, `kid`, `leave`), player mass before, mass removed, affected cells |
| `snapshot` | Every second: total mass, footprint area, structures, per crab position, state, shelter score and enclosure region. The GlassLab “heartbeat” |
| `tune` | Lab setting changed. Flags the session |

Export JSON version `crabs-8.1`: seed, config, settings, inputs, events, snapshots, metrics, every moment candidate with its salience breakdown, the chosen moments, and the answer plus follow-up.

## 5. Derived metrics

All constants live in `CONFIG`, with these starting values. Tune them by printing values from a few real sessions, not by guessing. The grid is 105 × 161, with the sea at z = 0 and land toward z = 160.

### 5.1 Structure and home

- **Footprint:** cells with height above `H0` = 0.08. **Structures** are 4-connected components of the footprint, each with mass, area, centroid, max height and bounding box.
- **Home zone:** cells within `R_HOME` = 16 of any crab, using positions from the latest snapshot. **Mass for them** is the share of player mass inside the home zone.
- **Shelter score per crab:** cast 16 rays of 9 cells. A ray is a hit if any cell on it has sand at or above `H_SHELTER` = 0.35. Score = hits / 16.
- **Enclosure per crab:** flood fill from the crab’s cell over cells below `H_CLIMB` inside a 41 × 41 window. The crab is enclosed if the fill never reaches the window edge. Crabs in the same fill region share a home.
- **Home profile:** computed at 29.9 s (before the sea), 59.9 s (before the kid) and 109.9 s (sunset). Profiles carry several labels:

| Label | Rule | Base rate (hand-set, for rarity) |
| --- | --- | --- |
| Walls | Mean shelter at least 0.5, or two or more crabs enclosed | 0.35 |
| Together | All present crabs in one region, or mean pairwise distance at most 12 | 0.25 |
| Apart | Each sheltered crab in its own region, minimum pairwise distance at least 20 | 0.15 |
| Tall | Max height at least 1.4 | 0.15 |
| Low and wide | Max height below 0.7 and footprint at least 900 cells | 0.15 |
| Decorated | Six or more structures under 25 cells inside the home zone | 0.10 |
| Elsewhere | Mass for them below 0.35 | 0.08 |
| Sketch | Total mass below `MIN_MASS` = 40 | 0.10 |

### 5.2 Their own baseline

Everything after a loss is compared with the same person before the first loss, not with other players. Differences between scores are unreliable, so use ratios and categories (Hedge 2018).

- **Baseline rate:** mass poured from the first pour to 29.9 s, divided by active seconds (seconds with any pour or carry).
- **Baseline activity:** active seconds over seconds available in that span.
- **Baseline concentration:** HHI of pour mass over 7 × 7-cell tiles in that span.

### 5.3 After the sea (total loss)

- **Restart:** seconds from `event_end` to the next pour, or null.
- **Pace ratio:** rate in the 10 s after the sea divided by the baseline rate. Below 0.2 is stopped, 0.2–0.7 slowed, 0.7–1.3 steady, above 1.3 sped up.
- **Same place:** IoU of the footprint at 59.9 s against 29.9 s. At least 0.45 is the same place, 0.15–0.45 nearby, below that elsewhere.
- **Retreat:** home centroid Δz of 8 or more toward land counts as moving away from the sea.
- **Same kind of home:** compare the label sets at 29.9 s and 59.9 s with Jaccard. At least 0.6 is the same kind, below 0.3 something new.

### 5.4 After the kid (partial loss)

- **Damage zone:** kid-affected cells dilated by 3.
- **Window:** 15 s after `event_end`.
- **Repair share:** pour mass in the damage zone divided by all pour mass in the window. At least 0.6 is repair-first, 0.2 or less is built on, anything between is mixed.
- **Fixation ratio:** pour HHI in the window divided by baseline concentration.
- **Neglect:** trample mass on structures outside the damage zone during the window, plus the number of crabs that left shelter.
- **Restart** and **pace ratio** as in 5.3.

### 5.5 Crabs walking over your work (repeated micro-setbacks)

- **Trample episode:** consecutive `crab_trample` events from the same crab with gaps under 12 ticks, totalling at least 0.4 mass removed. Expect 6–20 a session. These are the repeated opportunities the research asks for.
- **Response** in the 6 s after the episode ends, skipping any window that overlaps an event:
  - **Moved it:** a carry of that crab.
  - **Repaired:** at least 50% of pour mass within 3 cells of the trampled cells.
  - **Walled it:** new sand at or above `H_CLIMB` placed within 5 cells ahead of the crab’s heading.
  - **Let it be:** none of these.
- **Style:** the dominant response, if there are at least 4 episodes and it covers at least 55% of them. Report it as k of n. Never turn it into a percentage score shown to the player.

### 5.6 The crab that leaves

- **First response:** seconds from `crab_leave` to the first carry of it or pour within 6 cells of it.
- **Outcome by sunset**, where several can apply:
  - **Brought back:** count of carries that moved it at least 6 cells toward land.
  - **Carried to the water:** a carry that moved it at least 6 cells toward the sea.
  - **Walled in:** enclosed at sunset, or `crab_blocked` three or more times by sand poured after t = 90.
  - **Let go:** no action toward it, and it reached the water.
- **Cost:** trample mass on the rest of the home while you dealt with the leaver.

### 5.7 First move, stopping and the end

- **First move:** the first action and its type: carry, pour within `R_HOME` of a crab, pour elsewhere, tap, or nothing for more than 5 s. Record time to it and distance to the nearest crab and to the sea.
- **Stopped:** the longest span with no pour or carry, excluding event animations and the first 3 s. A moment fires at 8 s or more. **Put it down** fires if nothing happens in the last 15 s or more before sunset.
- **Last push:** mass poured in the last 10 s is at least twice the baseline rate.
- **Sunset context:** crabs present, crabs sheltered and home mass. Used in the narrative only, never as a result.

## 6. Moments

`moments.js` turns metrics into candidates. Each candidate is
`{kind, variant, from, to, facts, rarity, contrast, magnitude, peak, salience, confidence, score, line, question, chips, followUps, theme}`.

### 6.1 Library

| Kind | Fires when | Variants | Theme |
| --- | --- | --- | --- |
| `first_move` | Always | carried first · built by them · built elsewhere · waited | start |
| `home` | Always, using the 29.9 s profile | the rarest label | meaning |
| `after_sea` | Always. Null restart means it never rebuilt | paused (restart at least 4 s) · same again (same place and same kind) · moved back from the sea · made something new · didn’t rebuild | loss |
| `after_kid` | Kid removed mass at least `MIN_MASS` | repair-first with neglect (**the fixation pattern**) · repair-first · built on · mixed | loss |
| `crab_style` | At least 4 episodes and a dominant response | moved them · repaired after them · walled them · let them be | care |
| `leaver` | Always | brought back ×n · walled in · carried to the water · let go · didn’t notice (no response within 10 s and no outcome) | care |
| `stopped` | Longest idle span at least 8 s, or put it down | mid-game · after an event · before sunset | loss |
| `last_push` | Rule in 5.7 | — | start |
| `contrast` | Restart or pace ratio after the sea and the kid differ by 2× or more | slower after the kid · slower after the sea | loss |
| `elsewhere` | Elsewhere label at 59.9 s or sunset | — | meaning |

### 6.2 Salience

```
salience = 0.35·rarity + 0.35·contrast + 0.20·magnitude + 0.10·peak
rarity    = 1 − base rate of the variant (hand-set table; replace with pilot frequencies later)
contrast  = how far this is from the player’s own baseline, 0..1
            (e.g. |log(pace ratio)| / log 4, the fixation ratio scaled, a long pause against their usual gap)
magnitude = size of the behaviour, 0..1 (seconds / 10, share, count / 3)
peak      = 1 for the three scripted events, 0.5 for crab style, 0.3 for start and meaning
score     = salience · confidence
```

**Confidence** is between 0 and 1. It is evidence sufficiency: at least 3 s of action in the window, a margin from the nearest threshold, and no lab slider changes in the window. A candidate is eligible when confidence is at least 0.5.

### 6.3 Selection

1. **Lead:** the eligible candidate with the highest score. Loss-themed candidates get +0.1.
2. **Two more**, from themes other than the lead’s where possible.
3. **Guarantee:** `after_sea` and `leaver` are always eligible, and their confidence floor is 0.6 because their facts are fully determined by the script. Every session therefore has at least two moments. A player who does nothing still gets true ones: “After the sea took it, you didn’t start again.” “One of them walked off to the sea.”
4. Never select two candidates that describe the same seconds.

### 6.4 Copy rules (test these)

- **`line`** is one factual sentence in Thomas’s voice, with numbers from the log and crabs named by shell colour. For example: “After the kid ran through, 80% of your next sand went back into that path. Meanwhile the teal one walked over the other side twice.”
- **`question`** is open and allows at least two respectable answers. It never uses trait words, scores, “you are”, “good” or “bad”.
- **`chips`:** 3–4 short answers plus “Something else” (opens free text). Always offer “Leave it aside”.
- **`followUps`:** one per chip. A short reflective line, then one bridge to work that the person can decline. For example: chip “It bugged me” → “That happens. When something you’ve made breaks at work, does it pull you in the same way?”
- No numbers that cannot be recomputed from replay.

### 6.5 Starting copy, to refine

| Moment | Line | Question | Chips |
| --- | --- | --- | --- |
| after_kid · fixation | “After the kid ran through, {share}% of your next sand went into that path. Meanwhile the {colour} one walked over the other side.” | “What was it about getting that part back?” | Getting it back to how it was · It bugged me · Just what I was doing · Something else |
| after_sea · same again | “The sea took everything. {restart}s later you were building the same home in the same place.” | “What made you go for the same one again?” | I liked it · It was the plan · Didn’t think about it · Something else |
| after_sea · paused | “After the sea took everything, you waited {restart}s before starting again.” | “What were those seconds like?” | Deciding what to do · Annoyed · Taking it in · Something else |
| leaver · brought back ×n | “The {colour} one tried to leave {n} times. You brought it back every time.” | “Why did you want it to stay?” | It belonged there · I built it for them · I didn’t want to lose one · Something else |
| leaver · let go | “The {colour} one walked off to the sea and you let it.” | “What made you let it go?” | It wanted to go · Busy with the others · Didn’t notice · Something else |
| leaver · walled in | “When the {colour} one tried to leave, you built a wall in its way.” | “What was the wall for?” | Keeping it safe · Keeping it home · Just seeing what happens · Something else |
| crab_style · moved them | “When a crab walked over your walls, you picked it up and moved it {k} of {n} times.” | “Do you tend to move what’s in the way, or fix what it breaks?” | Move it · Fix it · Depends · Something else |
| home · apart | “You gave each of them their own place.” | “Why separate homes?” | They need space · Easier to protect · It just happened · Something else |
| stopped · after an event | “After the {event}, you stopped for {s}s.” | “What happened in that pause?” | Thinking · Didn’t see the point · Waiting to see · Something else |
| first_move · carried first | “Before building anything, you moved the crabs.” | “What were you picturing?” | Where they should live · Getting them together · Out of the way · Something else |

## 7. Debrief: Thomas always ends with moments

This adapts `conversation.js`.

1. Thomas: “Can I show you something I noticed?”
2. **Lead moment:** a replay clip of the moment’s seconds at 3×, highlighting the relevant cells (damage zone, trampled cells, the leaver’s path). Then the line, then the question, then the chips and free text.
3. **After an answer:** the follow-up line, then the work bridge, with “Reply” or “Leave it aside”.
4. **Other things I noticed:** the two other moments as rows (“Ask me about this”), each opening its own clip and question.
5. **Close:** “Want to pick this up in Explore?” → back to the thread. Log everything: moment ids, which were opened, chip, free text, follow-up reply, skips.

The player never sees salience, scores, labels or the lab.

## 8. Lab (presenter view)

Replace the old network panels with:
- **Timeline:** events, idle spans, trample episodes and carries as marks on the session bar. Tap to seek, using the existing review.
- **Home profiles:** the labels at 29.9, 59.9 and 109.9 s with the numbers behind them.
- **After the sea / after the kid / the leaver / crab style:** the metrics in section 5, as raw numbers.
- **Moment candidates:** every candidate with rarity, contrast, magnitude, peak, confidence, score, eligibility and why it was or wasn’t chosen. This is what tells the room the insight comes from real behaviour.
- **Save JSON.**

## 9. Demo safety (presentation tomorrow)

- **`?demo=1`:** seed 7, lab hidden, the existing Thomas entrance. Works offline.
- **`?session=sessions/<file>.json`:** load a saved export, replay it deterministically and go straight to the debrief. Ship a `sessions/` folder. Jovi will record a real session tonight (the fixation pattern) as the hero example.
- **Scripted players for the lab and tests** (`bots.js`), each producing a different lead moment on most seeds:
  - `fixer`: a ring around the crabs, the same home again after the sea, everything into the kid’s path while crabs trample the rest, brings the leaver back three times.
  - `fortress`: tall enclosing walls, walls the leaver in.
  - `burrows`: separate small shelters, moves crabs apart, carries the leaver to the water.
  - `elsewhere`: a sandcastle far from the crabs, ignores them.
  - `stopper`: builds, stops for 15 s after the sea, resumes late.
  - `idle`: does nothing.
- **Fallbacks:** if WebGL or the clip fails, the debrief still shows the frames captured by `tape.js` and the text.
- **Phone:** test at 390 × 844. Three crabs with cheap meshes. Keep 60 fps on a recent iPhone.

## 10. How we know it works

### 10.1 Before people (`tools/moments.js` writes `moments.json` and prints a table)

| Check | Pass |
| --- | --- |
| Coverage | 100% of sessions, every bot and seed 0–7, have at least 2 eligible moments. At least 90% of active-bot sessions have a lead score of 0.5 or more |
| Different players, different moments | Each bot’s lead kind and variant matches its intended pattern on at least 6 of 8 seeds |
| Not noise | `idle` and a random-scribble bot never produce fixation, crab style or brought-back moments |
| True to the log | Every number in every line recomputes from a replayed session |
| Determinism | Replay produces identical metrics and moments |

### 10.2 With people (`pilot.md`: five first-time players on their own phones, consent before saving)

| Measure | How |
| --- | --- |
| Recognition | “Is that what happened?” yes / partly / no. Target 80% or more yes or partly |
| Correction | Share who correct Thomas. Some correction is healthy, because the question is open |
| Novelty | Does the answer contain something not said in the first chat? Code it 0/1 |
| Depth against a cold question | A/B: half get the anchored question, half get “How do you deal with setbacks?” first. Score specificity (a concrete situation), self-disclosure (0–3) and length beyond boilerplate |
| Continuation | Reply to the work bridge, and tap “pick this up in Explore” |
| Comfort | “Did that feel too personal?” (1–5). Also count drop-off at the debrief |

**After launch:** the same, plus whether Thomas’s next session uses the moment, and, much later, what people do after a real rejection inside Tynel. No trait, matching or hiring use.

## 11. Engineering rules

- **Determinism first.** Seeded RNG everywhere. The crab sim depends only on seed, tick, state and inputs. Carries are recorded inputs.
- **Module layout:**
  - `crabs.js`: sim and sand interaction.
  - `home.js`: structures, shelter, enclosure, profiles.
  - `metrics.js`: everything in section 5.
  - `moments.js`: section 6.
  - `bots.js`: the scripted players.
  - Keep `beach.js` as the engine and add the timeline.
- **Tests (`node --test`):**
  - crab determinism and replay;
  - trample removes sand and a tall wall blocks;
  - shelter and enclosure on hand-made grids;
  - each metric on hand-made sessions;
  - the guarantee of two or more moments for `idle`;
  - copy has no banned words (“you are”, score, good, bad, trait names);
  - every line’s numbers recompute.
- **House style:** compact JavaScript with one-space indent and few comments that explain why. Docs in short plain sentences with tables and named caveats. English UI.
- **Docs:** a `README.md` for prototype 8 (how to run, what it logs, the metrics table, the moment library, the checks and their results), and a row in the root `README.md` table.
- **Coordination:** other sessions may be editing nearby files. Re-read before editing.
- **Commits:** only when asked. If you commit, commit directly on main.

## 12. Order of work for tomorrow

**P0, needed for the demo:**
1. Copy, strip and serve on 5189.
2. Crabs with carry, trample and block, deterministic and replayable.
3. The timeline: sea wipe, kid, the leaver, sunset, time-lapse, wash.
4. The log and snapshots.
5. Metrics 5.1–5.7.
6. Moments: `after_sea`, `after_kid`, `leaver`, `crab_style`, `first_move`, `home`.
7. Debrief: lead plus two others, chips, follow-up.
8. `?demo=1` and `?session=`.
9. The `fixer` and `idle` bots with tests.

**P1:**
- the remaining moments;
- the full lab candidates table;
- the other bots;
- `tools/moments.js`;
- the README.

**P2:**
- the pilot page;
- sound polish;
- copy variants.

If time runs short, cut P2, then the lab polish. Never cut the guarantee in 6.3, replay determinism, or the `?session=` fallback.
