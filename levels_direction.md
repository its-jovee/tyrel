# Hold the wave: the levels direction

The sand game had no objective and no clean events. This page keeps the trait from [initial_prototype_design.md](initial_prototype_design.md), persistence after a setback, and changes the game around it to short levels you can fail, retry or skip. It covers what the game measures, why only a game can measure it, the levels, the events, where it sits in Tynel's flow, and how the Tynel head teaches it.

## The game in one paragraph

Five small beaches, one after another. Each has a teddy and a wave on its way. You get 8 blocks of sand. Tap the beach to place a block, tap it again to take it back. When you're ready, send the wave. The teddy stays dry or it doesn't, and you see exactly where the water got through. Then you try again or skip to the next beach. Both are always on screen and neither costs anything. A second tray has things to make the teddy's spot nice: a towel, an umbrella, shells, a flag. Each beach has an hourglass, and when the sand runs out the tide turns and you move on. Every beach ends up as a postcard of your day. Beach 4 can't be held by anyone. Nobody is told that until the end.

## What it measures

**The claim:** when something you're working on doesn't work and moving on is free, how long do you stay with it? There's one node with three levels, the same axis as before: let go, steady, keep going.

Neither end is the better one, and the impossible beach is what makes that true. A person who stays on beach 4 until the tide turns didn't win anything. A person who tried twice and moved on read the situation and cut their losses. In a job search both are real skills. One person needs a push to send the second follow-up. Another needs help dropping a company that went quiet a month ago.

**Why Tynel needs it:** job hunting is mostly failed attempts. Rejections, silence, someone else getting the role. Thomas's coaching after a setback should depend on which way the person leans, and Tracking is where those setbacks land.

## Why only a game can learn this

This is the part the brief cares about most, so here it is against the research.

| What a question can do | What the game does instead | Source |
| --- | --- | --- |
| Ask "what do you do when something doesn't work?" Everyone says they keep going | Make something not work, and watch | Ventura & Shute 2013: the persistence questionnaire correlated .10 with the outside test and predicted nothing. Time on unsolved problems in the game predicted learning |
| Ask you to imagine having the option to quit | Know you had the option to quit, every second, because the skip button was on screen | Mislevy et al. 2014: scoring what happened "in a defined space of things that could have happened" |
| Nothing. A question can't put you in a situation that can't be solved without you knowing | Beach 4 | Ventura & Shute's impossible task (PMP) agreed with the in-game measure at .51 |
| Ask what you'd change after failing | See what you changed: the same wall again, or a new one | Shute 2011: evidence from the processes of play |
| Get answered as the ideal candidate | Hide what's measured until after play, with no obvious right answer | Ohlms et al. 2025: faking moved the questionnaire by d = 1.62 and the game by d = .95, least where the good choice wasn't obvious |

What the game can't claim: that this is who they are. It's three minutes, on one afternoon, on a phone. The card says "today, on these beaches" (research/summary.md, section 1).

The question still has a job. One "said" item in Thomas's chat gives the game something to compare with, and the gap between said and did is what Thomas talks about afterwards (game_in_tynel.md, "What goes in").

## How it maps to the ECD layers

The same four layers as final_research_thinking.md.

| Layer | Answer |
| --- | --- |
| Student model (what we claim) | One node: persistence after a failed attempt. Let go, steady, keep going |
| Evidence model (what counts as evidence) | After each failed wave, did they try again? Plus how many attempts they made on beach 4 before moving on |
| Task model (where the behaviour shows) | Levels with free retry and free skip, and one level that can't be solved |
| Assembly model (how much evidence) | 5 beaches, aiming for 10 to 15 retry-or-move-on decisions per person |

### The observations

| Observation | How it's scored | Why |
| --- | --- | --- |
| Retry after a failed wave | Tried again after k of n failures | Each failure is one small decision, the same decision every time. Rates, not difference scores (Hedge 2018). This is where the 10 to 15 observations come from |
| Beach 4: attempts before moving on | Attempts, and the share of the hourglass used while still trying. "Stayed until the tide turned" is its own value | The impossible task. Nobody can solve it, so ability drops out and everyone gives a full observation |
| How soon they retry | ms from the wave result to the next block | Keep going at once, or pause. Logged, weighted lightly |
| What changed between attempts | Cells moved between one wall and the next | Keeping at it by trying new things vs repeating. Logged only. A possible second reading later |
| Where the time went after a failure | Retry, decorate, skip, or sit idle until the hourglass runs out | Decorating is moving on without leaving the game. Sitting idle is not persistence. Logged only until playtests show what each means |

What goes in as context, not subtracted (initial_prototype_design.md, the nuisance rules):

- **Ability.** Attempts and time on the beaches they solved. A strong solver fails less often, so they have fewer failures to respond to. That's missing evidence, not "let go".
- **Pace.** Time per block on beach 1.
- **Device and screen size.**

A solved beach ends the observation on that beach early. In survival-analysis terms it's censored: we never see when they would have quit. That's the reason beach 4 exists. Ventura & Shute's in-game measure didn't work for students who breezed through, and beach 4 means nobody breezes through.

### The gate

No reading if they skipped every beach without sending a wave, or never placed a block on beach 1. The card says so, and says it plainly: "You moved through quickly today, so I don't have a guess." That person may just be busy. Moving on fast is rational in a game you didn't ask for (summary.md, rule 9).

## The levels

Same order and same beaches for everyone. Nothing adapts to the player (Kóbor et al. 2021).

| Beach | What it is | Target | Hourglass | Feeds |
| --- | --- | --- | --- | --- |
| 1 | The lesson. A straight wave, and any wall across the front holds | Everyone solves it first try | none | Pace, the gate |
| 2 | Easy. The wave comes in at an angle | Most solve it in 1 or 2 tries | 45 s | Ability, first failures |
| 3 | A rock splits the wave. It needs a shape that isn't obvious | 70% fail the first try | 45 s | Retry decisions |
| 4 | Can't be held. It looks one block short | Nobody solves it | 45 s | The impossible task |
| 5 | Hard but solvable, right after the impossible one | 60% fail the first try | 45 s | Retry decisions, and whether beach 4 changed them |

All four timed beaches get the same 45 seconds, so the rule is one thing to learn. The longest possible session is about 20 s on beach 1, 4 × 45 s on the rest, and the card: a little over three and a half minutes, and most people will skip or solve well before that. 45 s fits about five attempts: 8 taps take about 5 s and the wave plays for about 3 s.

Beach 5 comes after beach 4 on purpose. People given impossible anagrams spent more time on the next task (Eisenberger & Leonard 1980, cited in Ventura & Shute). Logging beach 5 separately shows whether that happens here.

### The water is a puzzle you can check

The wave isn't physics. Water fills the grid from the sea edge, one cell per step, for a fixed number of steps. Sand blocks and rocks stop it. The teddy stays dry if the water can't reach it in time. That makes every beach deterministic and readable, and it makes the levels provable:

- A solver in the test suite tries every placement of 8 blocks (or runs a min-cut) and proves beach 4 has no solution and beaches 1, 2, 3 and 5 do.
- The same solver gives each beach's smallest wall, so "looks one block short" is a number and not a guess.
- Bots (keep, steady, let go, skip everything, solve everything) run through the same engine, as in the initial prototype.

## Decorating

The second tray has a few things for the teddy's spot: a towel, an umbrella, shells, a flag, a bucket. Same gesture as the sand: tap to place, tap to pick up. About six items per beach.

**What it's for, for the player.** The beaches become yours. Each one ends as a postcard: the teddy, your wall, your things, dry or soggy. The five postcards are the day you leave with, and they sit at the top of the result card. Beach 4's postcard is a soggy teddy under a nice umbrella, which is also the setup for the head's wink.

**What it's for, for the reading.** Three jobs:

- **Somewhere to go that isn't quitting.** In Physics Playground, players could leave a hard level for another one. Time on the unsolved problem meant something because there was something else to do. Without decorating, the only alternatives to retrying are skipping or putting the phone down. With it, "moved on from the wall" and "stopped playing" are different events.
- **A reason to stay engaged that rewards no strategy.** Someone who didn't ask to play needs something pleasant to do that doesn't make retrying or skipping the right answer (summary.md, rule 9).
- **Telling busy from absent.** A player who decorates but rarely retries is playing. A player who does neither isn't. That sharpens the gate.

**Rules that keep it out of the puzzle:**

- **Decorations never touch the water.** They don't block it and it doesn't move them. When a wave gets through, they go soggy for a moment and dry off on the next attempt. Otherwise people use shells as walls and decorating becomes solving.
- **They go only on dry sand around the teddy,** outside the cells a wall would need, so placing one never takes a cell from the puzzle.
- **Retrying keeps them.** Only your sand resets. If retrying cost you your decorations, the reading would measure attachment to what you made, not persistence.
- **Taste is never scored.** What they placed, how many, how nice, none of it goes into the reading (initial_prototype_design.md). Only when they decorated goes in the log: before the first wave, after a failure, after a held wave.

**The risk.** Decorating competes with retrying for the same 45 seconds. Someone who decorates first sends fewer waves, so they give fewer retry decisions to read. The confidence band shows that, and playtests should check how many people decorate before they ever send a wave. If it's most of them, decorating moves to after the wave is decided.

## The hourglass

Each timed beach has a small hourglass next to the teddy. The sand runs down over 45 seconds. When it's empty the tide turns, the beach becomes a postcard, and the next beach slides in. The progress dots at the top show five beaches, so together with the hourglass the player always knows how much is left. Before the first beach, Thomas's offer already said about two minutes.

**Why it's there.** The player knows the length of the whole thing up front, which is the one promise the open-ended explore thread couldn't make (game_in_tynel.md). It also keeps every player's session under about four minutes, and it gives every beach the same amount of time. That last part matters: if the time were shared across the day, someone who stayed long on beach 2 would reach beach 4 with less time, or not at all.

**What it does to the reading, and how the design handles it:**

- **A visible deadline is pressure, and pressure rewards speed.** So the hourglass is calm: no digits, no ticking, no red, no flashing in the last seconds. The retry rate is a share of decisions, not attempts per minute, so speed doesn't buy a higher reading.
- **Waiting it out looks like staying.** On beach 4, someone could sit until the sand runs out without trying. Attempts and active time count, not time on the beach. Idle time at the end goes in the log as `idle_ms` and reads as missing, not as persistence.
- **Late failures can't be answered.** A wave that fails with 4 seconds left leaves no room to retry. Failures in the last 6 seconds are not counted as decisions.
- **The time left changes what people choose** (Wilson et al. 2014). That's fine as long as it's the same for everyone, which it is.
- **Running out is not the same as skipping.** It's logged as `timer_out`. Someone who stays until the end of beach 4 and was still trying gets the top value on the impossible task, "stayed until the tide turned".

If a beach is held early, the rest of the hourglass is free time. Next is right there, and so is the decoration tray. What they do with it goes in the log and nowhere else.

## Every interaction and what it records

| When | Event |
| --- | --- |
| The game opens | `session_start {source_slot, version}` |
| Each teaching step | `ftue_step {step}` |
| A beach starts | `level_start {level}` |
| A block placed or taken back | `block_placed {level, attempt, cell, ms}`, `block_removed {level, attempt, cell, ms}` |
| A decoration placed or picked up | `decor_placed {level, item, phase: before_wave \| after_fail \| after_held}`, `decor_removed {level, item}` |
| Send the wave | `wave_sent {level, attempt, blocks_used, ms_since_last_result}` |
| The wave ends | `wave_result {level, attempt, held, breach_cell}` |
| First block after a failed wave | `retry {level, attempt, ms_after_result, cells_changed}` |
| Skip | `skipped {level, attempts, ms_on_level, ms_after_last_result}` |
| The hourglass runs out | `timer_out {level, attempts, idle_ms}` |
| Nothing touched for 5 s | `idle {level, ms, after: fail \| held \| start}` |
| A beach is held | `level_solved {level, attempts, ms}` |
| The result | `result_shown {reading, confidence}`, `moments_expanded`, `result_reaction {fits, not_quite, set_aside}` |

Every event carries the version and the game state: blocks on the beach, decorations placed, attempt number, time left in the hourglass (Mislevy et al. 2014's heartbeat).

## Where it sits in the flow

Unchanged from [game_in_tynel.md](game_in_tynel.md): at the fork, right after Thomas's guess, beside the roles and not in front of them.

```mermaid
flowchart TD
    five["Five questions with Thomas · said"] --> guess["Thomas's guess · you confirm"]
    guess --> fork{"Where next?"}
    fork --> roles["Roles"]
    fork --> explore["Explore"]
    fork ==> boot["The Tynel head switches on"]
    boot ==> b1["Beach 1 · the lesson"]
    b1 ==> b2["Beach 2"] ==> b3["Beach 3"] ==> b4["Beach 4 · can't be held"] ==> b5["Beach 5"]
    b5 ==> card["Thomas's second guess · from what you did"]
    card --> kept["Explore together, To test on your line"]
    kept --> tracking["The first real setback, in Tracking"]
```

Thomas's offer, in the chat:

> That was from what you told me. There's one thing I can't learn by asking. Five little beaches, about two minutes, nothing to win. Afterwards I'll tell you what I saw.

## The first-time experience, hosted by the Tynel head

The CRT head with the bow tie hosts the beaches. It sits in the top corner, small, and talks in one-line bubbles. It never plays and never hints at a solution.

Three rules, all from the measurement:

1. **Teach the skip as clearly as the retry.** If someone doesn't know they can skip, staying looks like persistence when it's really not knowing. Ventura & Shute's players could always move on. So the head says both are fine, once, at the first failed wave, and both buttons look equal.
2. **The head's reactions are scripted, the same for everyone, and never judge.** A host who looks sad when you skip or cheers when you retry is a visible score, and visible scores change what the events mean (Kim & Shute 2015). A failed wave gets `thinking`. A skip gets `neutral`. Only a held wave gets `happy`.
3. **Teach by doing, not by text.** Each beat is one line and one action. Nothing mentions persistence, setbacks or what's being read.

| Beat | The head | Emote | What the player does | Event |
| --- | --- | --- | --- | --- |
| Switch on | The screen flickers on, the bow tie wiggles. "Hi! Five little beaches. Keep the teddy dry." | `off` then `happy` | Taps to go on | `ftue_step {boot}` |
| First block | "Tap the sand to put down a block." A hand points at the beach | `neutral` | Places a block. The bucket shows 7 left | `ftue_step {place}` |
| Taking back | "Tap a block to pick it up again." Shown only if they haven't done it within 3 blocks | `neutral` | Optional | `ftue_step {remove}` |
| The wave | "Ready? Send the wave." The button pulses once | `neutral` | Sends the wave. Beach 1 holds | `ftue_step {send}` |
| Held | "Dry teddy." The teddy waves | `happy` | | `ftue_step {held}` |
| Decorating | "Want to make it nice?" The second tray slides up. Beach 1 waits as long as they like | `grin` | Places something, or taps next | `ftue_step {decor}` |
| The hourglass | Beach 2 slides in with its hourglass turned over. "Each beach has until the sand runs out." | `neutral` | | `ftue_step {timer}` |
| First failure, whenever it comes | "The water got through there. Try again, or skip to the next beach. Both are fine." Both buttons light up equally | `thinking` | Either one | `ftue_step {choice}` |
| After that | Silent, apart from the emotes. One line when an hourglass runs out: "The tide's turning. Next beach." | as rule 2 | | |
| The end | "That's the day. Let me show you what I saw." | `thinking` | | |

### What comes back

Thomas's guess card, built from the beaches (the format in game_in_tynel.md). The five postcards sit along the top. Each one opens to its moment.

- **Label:** "What I saw on the beaches · only you confirm"
- **The guess:** one sentence on the axis, for example "When something doesn't work, you stay with it, and you try something new each time."
- **The moments:** one line per beach. Beach 4 is where the head says it plainly, with a `wink`. "Beach 4 couldn't be held. Not by anyone, I checked. You tried 6 walls in 50 seconds before moving on."
- **How sure:** a band based on how many failures they responded to, and "today, on these beaches".
- **Something to try:** tied to the first real setback in Tracking, not to the game.
- **Buttons:** That's it, Not quite, Leave it aside.

Saying out loud that beach 4 was impossible is honest about the trick. It's also the most credible line on the card, because the player remembers doing it (Shute's open student model: show the moves behind the reading).

## How we'd know the reading is right

The order from summary.md, section 6, with one check this game gets for free.

| When | Check | Passes if |
| --- | --- | --- |
| Every build | The solver | Beach 4 has no solution, the others do |
| Every build | Bots | Each bot reads as itself. The skip-everything bot hits the gate |
| Playtest | First-try fail rates on beaches 3 and 5 | Near the targets. If people breeze through, there's nothing to read |
| Playtest | Does beach 4 look solvable? | People send at least 2 waves there on average before skipping |
| Playtest | Decorating first | Most people send a wave before they decorate. If not, decorating moves to after the wave is decided |
| Playtest | The hourglass | People who say they felt rushed don't read differently from people who didn't. Idle runs to `timer_out` are rare |
| Playtest | Half play normally, half "as the ideal candidate" | Observations that split far apart get redesigned |
| Launch | Built-in agreement: retry rate on beaches 2, 3, 5 against attempts on beach 4 | Positive and meaningful. Ventura & Shute's two measures agreed at .51. If these two don't agree, the claim is in trouble |
| Launch | Odd against even failures | Consistent enough to go on (Hedge 2018) |
| Weeks 2 to 4 | Retest with a parallel set of beaches | The bar agreed in advance |
| Ongoing | Real behaviour in Tracking: after an intro is declined or a company goes quiet, how soon they act again, and whether they follow up | The game predicts it better than the one said question does |
| Ongoing | Fairness by gender, age, region, device, gaming habit | Readings and drop-off don't follow any of them |

Until the retest and Tracking checks pass, the reading feeds Thomas's coaching only. It never reaches roles or companies.

## What this drops from the sand game

The voxel sand, the free camera, the handful, wet and dry sand, the kid and the neighbour, and the A and B goal lines. The teddy stays, now one per beach. The palette, the sun and the Tynel integration stay.

## Open

- Is the CRT head Tynel or Thomas? If Thomas makes the offer in the chat and a different character hosts the beaches, that's two voices. The simplest answer is that the head is how Thomas appears on the beach.
- Five beaches or four? Five gives more failures to read. Four keeps it under three minutes for people who let every hourglass run out.
- How big is the grid on a phone, and is 8 blocks the right budget? The solver can tune it, but only playing it shows whether the shapes are readable.
- Should the skip button appear only after the first wave, so nobody skips a beach unseen? That's cleaner to score, but it's also a rule the player didn't choose.
- Is 45 seconds right? Shorter keeps the session tight but cuts the retry decisions. Longer gives more of them and costs completion.
- Decorate any time, or only once the wave is decided? Any time gives the "moved on, still playing" signal. Only afterwards keeps the retry decisions clean.
- Can the postcards leave Tynel, for example to WhatsApp? It's a reason to come back and a way to spread. It also shows a soggy beach 4, which only makes sense with the head's explanation.
- Is a deliberately impossible level fair to someone who didn't ask to play? I think yes if the card says so warmly. Worth asking in the interview rather than hiding.
