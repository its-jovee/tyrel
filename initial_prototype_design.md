# initial prototype design

The third thinking doc, after `initial_thinking` and `final_research_thinking.md`. That one settled on option A, a sandcastle game structured in time and reading one axis. This one designs it in enough detail to build a first playable. Evidence for each choice is in `research/summary.md`, cited by author and year.

The doc is split into what's proposed, what's an open question, and what playtesting has to decide.

---

## 0. what we're designing to

From the brief:
- a phone, three minutes, right after the first chat with Thomas;
- the player didn't ask for it and has some doubt;
- it learns ONE thing, from what they do rather than what they answer, and that thing matters for matching or coaching;
- every screen has two jobs: one for the person, one for what Tynel learns.

From the research:
- **many comparable decisions:** about 10, not one big moment;
- **real trade-offs with no dominant strategy and no virtuous-looking option:** Hedge 2018, Dang 2020, Ohlms 2025;
- **one fixed script for everyone:** Kóbor 2021;
- **choices rather than dexterity:** Kim & Shute 2015, Landers 2021;
- **every event logged with the game state:** Mislevy 2014;
- **the reading is a state with error bars, shown with the moves behind it:** Frey 2017, Shute 2011.

---

## 1. what the game learns

**One axis: how someone trades safety for growth when they can't have both.** It's two-ended and neither end is better. There are three levels (leans safety / balanced / leans growth), plus how sure we are.

- **why Tynel needs it:**
  - matching: should Tynel show this person stretch roles or steady ones?
  - coaching: Thomas can talk about a gap between "I want growth" and playing it safe, or the reverse.
- **why it's hard to ask:** "I want to grow" is the answer everyone thinks they should give. Ohlms 2025 found that the more obvious the "good" option, the more people shifted it when trying to look good.
- **how it shows up in the castle:** every wave, the player splits a limited bucket of sand between height and protection. They also choose how close to the water to build: near the water the sand builds higher, but the sea reaches it.

---

## 2. the goal: what we tell the player

This is the decision everything else depends on. The goal players *think* they have decides what their actions mean. In Physics Playground, changing only the level map flipped which badge tracked physics knowledge (Kim & Shute 2015).

What the goal has to do:
1. give height a reason;
2. give safety a reason;
3. let neither win outright, so players split;
4. make sense in one line with no tutorial;
5. use no career words. A "safe job vs dream job" label is a questionnaire with art (Ohlms 2025);
6. carry no stakes. "This decides your jobs" invites faking;
7. give someone who didn't ask a reason to care. Otherwise they rush, and rushing looks like caution (MacLean 2018).

### candidate goal lines

| goal line | what players will do | problem |
|---|---|---|
| none ("here's a beach") | whatever they feel like | no trade-off, so we read taste. Only the first move means anything. |
| "survive the tide" | walls, walls, walls | safety dominates, so there's no spread and no reading |
| "build the tallest castle" | one tower, ignore the sea | growth dominates, and the sea doesn't matter |
| "make something you're proud of" | art | lovely, but nothing to measure or validate |
| **"The tide comes in over 10 waves. At sunset, every flag still standing is yours."** | build up for flags, protect them from the sea | **the trade-off exists**, but it only works if it's tuned (below) |

**Proposed:** the last line.
- Each level of a tower carries a flag. Flags are the only value.
- A flag counts only if it's still standing at sunset.
- Height is how you earn, and the sea is how you lose. That's the balloon task's "pump for more vs cash out" in sand (MacLean 2018).

### the wet-sand rule: a trade-off people already know
- Near the waterline, sand is wet and holds a tall tower, up to 6 levels.
- Up the beach, sand is dry and crumbles above 3 levels.
- So growth means building closer to the danger. Anyone who has built a sandcastle knows this without being told.
- A beach is also a familiar setting for most of Tynel's users.

### the balancing rule
This is what keeps the reading a preference and not a skill score.
- Before building art, simulate strategies against the fixed tide script: all-height near the water, balanced, all-walls up the beach.
- Tune sand per wave, wave reach and wall strength until each strategy ends with roughly the **same average number of flags but a different spread**. Bold builds sometimes end big and sometimes end with nothing. Safe builds always end with a few.
- When the averages match, choosing between them reveals attitude to risk, not competence (Dang 2020). It also leaves no "correct" strategy for anyone who wants to look good.
- Then check in playtests that players actually split (Hedge 2018).

---

## 3. the mechanic

- **the screen (portrait):** sea at the top, beach below. A wet band of darker sand near the waterline. The wave counter is always visible ("wave 4 of 10"), so the player can see how much is left (Wilson 2014).
- **building:**
  - tap a spot and a handful of sand drops there, snapped to a column;
  - tapping the same column stacks it higher;
  - a row of taps on the sea side of a structure becomes a wall.
  - No physics wobble: one tap places one unit, exactly where the player chose. Height has to be a choice, not thumb skill (Kim & Shute 2015).
- **the bucket:** about 8 handfuls per wave, shown as a bucket emptying. Unused sand is lost when the wave comes, so placing nothing is visible as not playing.
- **the build phase:** it ends when the bucket is empty or after about 10 seconds, whichever comes first. There's also a "ready" button, which gives pace data. The timer keeps the whole thing within 3 minutes.
- **waves:**
  - each wave's reach is fixed by the script and unknown to the player until it arrives, like the hidden pop points in the balloon task;
  - a wave that reaches a structure loses strength against walls;
  - whatever strength is left knocks levels off the towers it hits, and their flags with them.
- **the engine labels every handful** as `height`, `wall` or `decoration`, based on where it lands relative to the structures and the sea. Raw coordinates alone can't be interpreted later (Kim 2016).

---

## 4. the script, wave by wave

Same for everyone. Ten waves at about 10–12 seconds each is roughly 2 minutes. With a ~15-second intro and a ~30-second result, it fits in 3 minutes. Playtesting has to confirm that; if it doesn't fit, cut to 8 waves.

| wave | what happens | why | scored? |
|---|---|---|---|
| 1 | tiny wave, reaches nothing | learn to tap, see the bucket, see the sea move | no: practice. Almost everyone improves on a second try (Mislevy 2014) |
| 2 | small wave licks the edge of the wet band | shows that the sea reaches the wet sand | no: still learning the rules (confound on board 08) |
| 3 | **the freak wave**: clearly bigger than anything before (a passing boat's wake?), and it flattens *everything*, walls included | the planted mistake. The same loss for everyone, framed as bad luck rather than a verdict on their strategy, so it doesn't teach "walls are useless" | it's the turning point, not a scored wave |
| 4 | normal wave | first rebuild: higher, the same, or retreat up the beach? | yes, plus the post-wipe reading |
| 5–9 | the tide slowly rises and waves vary on the script; the wet band (high value) moves up the beach | 5 more allocation choices, and the recovery window. Kóbor 2021 saw recovery starting about 5–10 rounds after bad luck | yes |
| 10 | last wave, then sunset; standing flags are counted | the end state, and what the person keeps | yes |

That gives 7 scored opportunities (waves 4–10) for the main axis, plus one post-loss reading. That's thin but honest. The doc says so and the result screen shows it as uncertainty.

---

## 5. the neighbour at wave 5

The idea: at wave 5, someone else starts building a castle next to yours. How do you react?

**What it could show:**
- building toward them or away;
- joining walls (cooperating);
- building taller than theirs (competing);
- copying them;
- ignoring them.

There's research behind social context mattering: in MacLean 2018, people pumped the balloon more when alone than when with others.

**Problems in v1:**
- **it overlaps the recovery window.** The wipe is at wave 3, and recovery shows over the next 5–10 waves. A neighbour at wave 5 lands in the middle. You couldn't tell whether a change at wave 6 came from bouncing back after the loss or from reacting to the neighbour. With only 10 waves there isn't room for both readings.
- **it adds a second construct.** Cooperating vs competing isn't safety vs growth, and the brief says one thing only.
- **it's one observation.** One reaction to one neighbour can't be reliable (Hedge 2018).
- **honesty:** the neighbour has to be clearly a game character, like a kid with a bucket, never presented as another real Tynel user. Ohlms 2025's game used computer characters whose behaviour was fixed, so everyone got the same game. Tynel can do that without pretending.

**Options:**
- **a. leave it out of v1. Proposed.**
  - Keep it as the first experiment after launch: half of players get the neighbour and half don't.
  - That answers "does a neighbour change how people trade safety for growth?" at the group level, without muddying anyone's individual reading. Kim & Shute 2015 ran this kind of A/B comparison.
- **b. fold it into the axis** if it has to be in v1:
  - the neighbour's castle is big and walled, and its lee (the sheltered side) is safe but in dry sand, so you can only build low there;
  - building in its shelter = safety, staying out on the wet sand = growth;
  - that's one more opportunity on the same axis instead of a new construct. It still overlaps the recovery window, so the post-wipe reading would have to be dropped.

---

## 6. do they even understand what to do?

Yes, there's a lot of signal here. But it's a **gate, not a trait.**
- Reading confusion as "how you handle ambiguity" is tempting.
- But confusion is equally caused by unclear UI, reading speed, phone habits, age and gaming experience. Those confounds would carry straight into the reading (Kim & Shute 2015; Landers 2021).

| signal | event | what it suggests |
|---|---|---|
| a long wait before the first tap | `first_touch.ms_since_start` | reading, hesitating, or lost |
| taps on things that do nothing | `dead_tap {x, y, target}` | doesn't know what's interactive |
| a whole wave with no sand placed | `build_phase_end.sand_unused = all` | not playing, or stuck |
| help opened, intro replayed | `help_opened`, `intro_replayed` | confused. Tutorial replays were a logged feature in Auer 2022 |
| fast repeated taps after a wave hits | `rage_tap_burst` | frustration with the game, not a choice |
| quitting before sunset | `session_end.completed = false, quit_at_wave` | dropout. Not random, so check it by group (Wilson 2021) |

**How it's used:**
- **the gate:** a reading is only produced if, during waves 1–2, the player placed sand in more than one spot and let at least one wave hit. They also need sand placed in at least 5 of the 7 scored waves. Otherwise the result says "not enough to go on" instead of guessing. This follows Kim 2016's observed-vs-missing rule and the people MacLean 2018 excluded for not playing.
- **the person's job:** the same signals are the UX metrics for the intro. If many people trip the gate, the intro is broken, not the people.
- **fairness:** check confusion rates by age and device, because a gate that only filters out older players is a bias.

---

## 7. event list (v1)

Format adapted from GlassLab: player, action, time, by (player or system), target, result (Mislevy 2014). Every event carries `session_id`, `ms`, `wave`, `game_version` and `script_id`.

**Session**
- `session_start {source: "after_thomas_chat", device, os, screen_w, screen_h}`
- `intro_shown`, `intro_skipped {ms}`, `intro_replayed`
- `session_end {completed, quit_at_wave, total_ms}`

**Play**
- `first_touch {x, y, zone: wet|dry, dist_to_water, ms_since_start}`
- `sand_placed {column, zone, kind: height|wall|decoration, height_after, sand_left, ms_since_wave_start}`
- `build_phase_end {sand_unused, ended_by: empty|timer|ready_button}`
- `wave_hit {by: system, reach, columns_hit, wall_absorbed, levels_lost, flags_lost}`
- `wave_state` (the heartbeat, after each wave) `{flags_standing, tallest, wall_strength, share_height, dist_main_to_water, structures_count}`

**Quality**
- `dead_tap {x, y, target}`, `help_opened`, `rage_tap_burst {count, ms}`

**Result**
- `result_shown {level, confidence}`, `moves_expanded` (tapped to see why)
- `result_reaction {sounds_like_me: yes|partly|no}`. This lets the person push back. It also tracks whether the result feels like them, which barely moved in Landers 2021.
- `thomas_followup_opened`

---

## 8. how the events become the reading

1. **Per scored wave (4–10):** `share_height` = sand spent on height in the wet band ÷ all sand placed. A wave "leans growth" when it's above 0.5.
2. **Main observable:** leaned growth in k of 7 waves. This is a rate across opportunities, not a difference score (Hedge 2018; Mislevy 2014).
3. **Secondary observable:** the response to the freak wave on wave 4 vs waves 1–3: rebuilt higher, the same, or retreated up the beach. It's reported as a description, not scored, because a single before/after difference is the least reliable kind of number (Hedge 2018).
4. **Combine:** a one-node Bayes net. Leans safety / balanced / leans growth, fed by the k-of-7 count and the average distance to the water. Weights start as guesses and get tuned once pilot data exists. Expert guesses started near useless in Kim 2016.
5. **Gate:** no reading if the comprehension or engagement gate in section 6 fails.

**What the person sees**, as an example and not final copy:
- their castle at sunset;
- a two-ended bar with a marker and a soft band for uncertainty;
- two or three sentences built from their moves. For example: *"You built down on the wet sand in 6 of 7 waves. After the freak wave you went back to the same spot and built higher. You lean toward growth, even when it costs you."*
- "Sounds like you?"
- Thomas follows up from there in the chat. The question is about the gap between what they said and what they did, never a verdict.

Neither end is framed as better. The safety side gets its own strength, for example *"you kept something standing every single wave."*

---

## 9. validation hooks built into v1

The brief asks how we'd know after launch that the reading is right (full plan in `research/summary.md`, section 6). v1 just has to make that possible:
- `game_version` and `script_id` on every event, so readings from different versions are never mixed (Frey 2017; Kim & Shute 2015);
- scored waves split odd vs even (5, 7, 9 vs 4, 6, 8, 10) for the consistency check within a session;
- one question in the Thomas chat before the game, for the "said vs did" comparison (Frey 2017: one general risk question correlated .57 with the overall risk trait);
- `result_reaction` as a quick check on whether the reading feels right to the person;
- a session ID that can later be joined with what the person does in Tynel (stretch vs safe roles applied to). That join is the real test.

---

## 10. open, and what playtesting decides

- **does the balance hold?** Equal average flags across strategies in the simulation, then real players actually splitting.
- **do people understand the wet-sand rule and the flags** without being told? If not, what's the smallest hint that doesn't tell them which strategy is right?
- **10 waves or 8?** Measure the real time on a phone.
- **what does "yours" mean** at sunset? Is a castle snapshot enough of a reason to care, or does it need to show up again in Tynel (on the profile, in Thomas's next message)?
- **the freak wave:** does it read as bad luck, or does it feel unfair and make people quit? Watch dropout around wave 3.
- **the neighbour:** v1 out (option a), v2 A/B, unless the build makes option b cheap.
- **the sea's position on a portrait screen:** top or bottom? The thumb zone is at the bottom.
