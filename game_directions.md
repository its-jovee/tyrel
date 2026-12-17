# Game directions

Where the beach game goes next, after four rounds of prototypes. It joins two bodies of research:

- **The game research:** the Roblox round in [the critique of mid prototype 3](prototypes/mid_prototype_3_critique.md), plus Sandcastle and a few older games.
- **Our measurement research:** [research/summary.md](research/summary.md) and [final_research_thinking.md](final_research_thinking.md). What a two-minute game can claim about a person, and what makes that claim hold.

Each mechanic below says where it comes from in games, what it gives the reading, and what the research warns about it. The calls are Jovi's. The rest are directions to build and test, not decisions.

## What is decided

| | Decision | From |
| --- | --- | --- |
| The view | 3D, pixelated, in the four tones | Jovi, round 4 |
| The camera | Free: you turn it, zoom it and move it yourself | Jovi, round 4 |
| You | No figure on the beach. Your finger does everything | Jovi, round 4 |
| The play | Touch the sand to grab a handful, see it in your finger as you drag, let go to drop it | Jovi, round 4 |
| The goal | Three teddies on the beach from the first second. They want to stay dry | Jovi, rounds 3 and 4 |
| The day | About two minutes: four rounds, three scripted setbacks, the sea takes everything at sunset | Rounds 1 to 3 |
| The reading | One axis: after a setback, let go, steady or keep going. Neither end is better | The brief, round 1 |
| The goal lines | A: "Keep the teddies dry until sunset." B: "It's your beach until sunset." | Round 3 |

## The loop

Every game in the Roblox round runs the same loop, and it is ours:

1. **Build.** Move sand to look after the teddies, or to make whatever you like.
2. **The world tests it.** A setback hits: the tide, the kid, the neighbour.
3. **See what broke.** A teddy is moved, wet or knocked over. Part of what you built is gone.
4. **Decide.** Go back to it, build it differently, build somewhere else, or sit and watch the sea.

Then it repeats, three times, and at sunset the sea wins.

**From the games.** Build to Survive the Disasters is build, disaster, build again. In Build a Boat for Treasure, every run shows which part of the boat broke, and the next build answers it. The loss is part of the play, not a screen that ends it.

**From our research.** Step 4 is the only thing the game reads. It is what a game can see and a questionnaire can't: what someone does right after something goes wrong (Shute 2011; Kóbor 2021). Each setback is a defined opportunity. The game knows what stood, what was lost and where the teddy went, so it reads what the player did given what they could have done (Mislevy et al. 2014).

## 1. The hand: grab, carry, drop

The one mechanic. Everything you do on the beach is this.

| You do | What happens | What you see |
| --- | --- | --- |
| Touch sand | A handful lifts out of the beach into your finger, leaving a dip | A clump of sand at your fingertip, drawn just above the finger so the finger doesn't hide it |
| Keep touching without moving | The handful grows, up to a full hand | The clump swells; the dip under it deepens |
| Drag | You carry it | The clump follows the finger. A shadow on the beach shows where it will land |
| Let go | It drops where the shadow is | Wet sand lands as a lump that holds its shape. Dry sand pours into a cone |
| Touch a teddy | Nothing is grabbed | The teddy looks up at you |
| Touch the water | A little wet sand from the bottom, or nothing in deep water | A splash |

Rules that keep it learnable:

- **No timing decides what a touch does.** A touch on sand always grabs. Letting go always drops. Round 1 hid its gestures behind a 130 ms threshold, and nobody could find them. Holding still changes only how much you grab, and you can see it change.
- **A plain tap builds something.** The handful comes from a ring around your finger and drops in the middle, so a tap lifts a little mound with a dip around it. The first thing anyone tries does something visible. That is the naive-player test, kept from every round.
- **Wet and dry still matter.** Sand from the shore, or from deep in a hole, is wet and holds a wall. Sand from the top of the dry beach pours. Good building sand costs a trip to the water.
- **Holes are where sand came from.** Grab along a line and you have dug a moat. Near the shore it fills with water.

**From the games.** Sandcastle's first tool is gathering wet sand, and its moats steer the waves. Black & White (2001) did everything with one hand on the land: grab, carry, drop, and move around. Round 1's first critique asked for exactly this gesture: hold to grab, release to drop.

**From our research.**
- **Work stays physical:** grains moved per 10 s, now counted in handfuls. Every handful has a start (where it was grabbed), a path and an end (where it landed), so each drop can be labelled by the engine as it happens. Is it a wall seaward of a teddy? A mound beside one? Somewhere else? That is the engine-side labelling Physics Playground did for ramps and levers (Kim et al. 2016), and final_research_thinking.md asked for it.
- **Many small decisions, not a few big ones.** Reliability comes from repeating one narrow choice (Mislevy et al. 2014; Dang et al. 2020). A setback window holds a dozen or more handfuls, and each one is a small "where does this go now?"
- **The risk is skill.** If where the sand lands depends on a steady finger, the reading tracks dexterity and gaming habit. Skill badges correlated .36 to .52 with gaming frequency (Kim & Shute 2015). So the drop must be predictable: the shadow shows exactly where it lands, grabs snap to the grid, and nothing rewards precision. The reading is about where and how much, never how neat.

## 2. The camera: free, and never needed

| You do | What happens |
| --- | --- |
| One finger | The hand (section 1). Never the camera |
| Two fingers, twist | Turns the beach around |
| Two fingers, pinch | Zooms in and out |
| Two fingers, drag | Moves across the beach |
| Carry a handful to the screen's edge | The camera follows, so you can take sand anywhere |
| Mouse | Left is the hand. Right-drag turns, the wheel zooms |

Rules:

- **The first view shows everything that matters:** all three teddies, the shore and room to build. You can play the whole game without moving the camera. Turning is for looking, not a skill you need.
- **Small turn buttons sit at the screen's edge,** for one-handed play and for anyone who never tries two fingers. Round 1 showed that a gesture nobody can see is a gesture nobody uses.
- **The camera has limits.** It never goes under the sand or straight overhead, and it stays over the beach.
- **Setbacks are framed for you.** Input is already locked while a setback plays. The camera eases round to show it, then hands control back where it was.
- **The camera is not in the simulation.** It never touches the sand, the random numbers or the bots.

**From the games.** Roblox's phone camera turns with a one-finger drag. We can't: one finger is the hand. Two fingers to twist and pinch is the maps convention, which most phone users know. Black & White moved the camera by grabbing the land itself, and that is worth trying as an alternative.

**From our research.**
- **Spatial skill is a fairness risk.** Visual-spatial minigames widened the gender gap in a cognitive game (d = .48 against .31 on paper; Landers et al. 2021). A camera you must manage would put that into the reading. That is why the first view is enough and the camera is optional.
- **Log it, don't score it.** Whether someone turns to look at the loss, or away from it, may mean something. But it is a different behaviour from the one we claim, and logged traces can't stand in for a mechanic designed to show a trait (Auer et al. 2022). So it goes in the log and the replays first.

## 3. The teddies: a reason that rewards no strategy

| Teddy | Where | What reaches it before sunset |
| --- | --- | --- |
| One | Near the water | Any wave |
| Two | Mid-beach | The tide |
| Three | High up | Only the sunset sea |

- **They can't be grabbed, buried or dug out from under.** You look after them by building around them.
- **They show how they are by posture:** sitting up, droopy when wet, on their side, bobbing. There is no counter and no score.
- **A setback moves a teddy somewhere new,** the same place for everyone. That is where "coming back" is read.
- **At sunset they float off together.** It is the end of the day, not a failure.

**From the games.** Every Roblox loop has something the world threatens: a shelter, a boat, yourself. The teddies are ours. Unlike a boat, you can't move them, so the only way to look after one is to build.

**From our research.**
- **A reason to care that doesn't reward one strategy.** Someone who didn't ask to play may rush to finish, and that looks like letting go. The game needs an in-game reason to engage that doesn't make one choice right (summary, rule 9).
- **No visible score.** A visible goal or prize changes what every event means (Kim & Shute 2015; Kim et al. 2016). Postures, not a "2 of 3 safe" counter.
- **The goal line is fixed before the evidence rules,** and A against B tests exactly how much the goal changes behaviour (Kim & Shute 2015).
- **Caring is not persisting.** Rushing back to a cute teddy may show attachment, not persistence. Compare how people rebuild near a teddy with how they rebuild sand that had none near it.
- **Protecting the teddies looks virtuous in A.** Transparent "good" choices get faked most (Ohlms et al. 2025: d = 1.05 for the obvious choice, .37 to .44 for buried ones). The reading must not be "did they protect the teddies". It is what they did after the loss: how soon, how much against their own pace, and where.

## 4. The setbacks: the world tests what you built

| Setback | What it does | Aimed at |
| --- | --- | --- |
| The tide | Comes up the beach, sits, goes back out. Built sand turns loose and slumps | Teddy one, and anything near the water |
| The kid | Runs through and kicks up what is in the way | The castle, and teddy two |
| The neighbour | Builds over part of your beach and sets a teddy aside | Wherever you built most |

- **Each is aimed from the untouched beach and the teddies' spots,** so everyone who built something really loses some of it. That was learned the hard way in round 1.
- **Each moves a teddy to a scripted spot.** Before sunset, a teddy is never lost.

**From the games.** Natural Disaster Survival names its disaster each round, and everyone sees it coming. Build a Boat for Treasure makes the damage legible: you see which part broke.

**From our research.**
- **Script the luck.** The same setbacks at the same moments for everyone. Random early luck shaped people's choices for the rest of a task (Kóbor et al. 2021).
- **Log the state at each setback:** what stood, what was lost, where each teddy is. The same action means different things in different states (Mislevy et al. 2014's heartbeat).
- **Three setbacks is few.** One loss per window is one observation. This is the reading's weakest point, and the next section is one answer to it.

### A direction to test: small waves between the setbacks

Small scripted waves, every ten seconds or so, lap at the shore. They wet teddy one and nibble anything built at the waterline. Each is a small loss, the same for everyone, and each is one more chance to see whether the player goes back.

- **For it:** reliability comes from repetition (Hedge 2018; Mislevy et al. 2014). Ten small losses say more than three big ones. The plan in final_research_thinking.md had waves for exactly this reason.
- **Against it:** round 2's critique kept the sea quiet between setbacks so a steady pressure wouldn't blur them. Small waves near only one teddy also make building high up the safe answer.
- **Test:** play both, and in the logs check that people spread out on what they do after a small wave (Hedge 2018: a choice everyone makes the same way can't tell people apart).

## 5. Time: a day you can see

- **A sun crosses an arc in the top bar,** from noon to sunset. It is the clock, read without thinking.
- **Shadows lengthen and swing.** The light goes down toward the darker tones, the sea first.
- **The sea creeps up only in the last round,** and at sunset it covers everything.

**From the games.** Roblox rounds are short and named, and you always know how long is left.

**From our research.**
- **The time left is the horizon.** In Wilson et al. 2014, how many turns are left changed what people chose. A visible day makes the horizon the same for everyone.
- **Knowing the sea wins is a different question:** what someone does before a loss they can see coming and can't stop. Round 2's critique, section 5: log the last round and the last ten seconds, show them in the lab, and score nothing until we know what they say.

## 6. What the game reads

The variable map, in the style of final_research_thinking.md, rebuilt for the hand.

| What the player does | Event | Could mean | Also caused by |
| --- | --- | --- | --- |
| First grab after a setback, and how soon | `first_grab_after_setback {ms}` | Keep going (soon) or let go (late, or never) | Still looking at the damage; not sure the setback is over |
| Handfuls per 10 s, against their own round 1 | `drop {grains, wet}`, rolled up per window | Effort: steady, more, or less than their pace | Finger fatigue; a long carry to the water |
| Where the sand lands after a setback | `drop {near_teddy, seaward_of_teddy, distance_to_old_build}` | Same, different, elsewhere | What happened to be in view; the camera's angle |
| Going back to a moved teddy at its new spot | `returned_to_teddy {teddy, ms}` | Coming back to what was lost | Liking teddies (compare with sand that had no teddy near it) |
| How many teddies they go back for | `teddies_tended {count}` per window | All, some, none | Which teddies are on screen |
| Stops: sits and watches the sea | `sit`, `idle_ms` | Let go | An interruption; done with the game |
| The last round, and the last ten seconds | `last_round {work, where}` | Knowing the sea wins | Logged only |
| Turning to look at the loss | `camera {turn, zoom}` | Looking or looking away | Logged only |
| Where they grab from: shore, hole, own build | `grab {from}` | Care over material, or impatience | Logged only |

Rules for the reading, from summary.md:

- **One claim, three levels, with how sure we are.** Each observation updates one node (the Bayes net is the bookkeeping, not the signal; Kim et al. 2016).
- **Rates, not difference scores.** "Back within two seconds in k of n setbacks", not "after minus before" (Hedge 2018). Effort is read against the player's own pace band, not as a raw difference.
- **Missing is missing.** If a setback didn't touch anything they built, that window is missing evidence, not "let go".
- **The gate:** a few handfuls in round 1, and in A, some building near a teddy. Without that, there is no reading, and the result screen says so.

## 7. What we don't take from the games

| From | Not taken | Why |
| --- | --- | --- |
| Roblox simulators | Upgrades, currencies, getting stronger | The setbacks would cost less as the game went on, so later losses wouldn't compare with earlier ones |
| Dig | Its timing minigame | A skill at timing would leak into the reading (Kim & Shute 2015) |
| Every Roblox game | A figure, a thumbstick | Jovi's call. Also a learned skill that many of our players don't have |
| Build a Boat for Treasure | Treasure at the end | A prize made players get through "using any means possible" (Kim et al. 2016) |
| Natural Disaster Survival | Random disasters | Luck leaks into the reading (Kóbor 2021) |
| All of them | Multiplayer, chat, other players' builds | Other people's choices would change the situation person by person |

## 8. Checks, before anyone relies on the reading

From summary.md, section 6, applied to this game:

| When | Check | Passes if |
| --- | --- | --- |
| Every build | Naive player, mouse: plain clicks on the beach | Something is built within 5 s |
| Every build | Naive player, phone: plain taps and drags | Something is built within 5 s. The beach is turned within 15 s, with buttons or two fingers |
| Every build | Bots in A and B: keep, steady, let go, redirect, confused, slow keep, fast let go, sits out | Each reads as itself, and the keep bot loses a lot at every setback |
| Playtest | Can you read "keep going" without keeping going? | No exploit, such as dropping one grain near a teddy over and over |
| Playtest | Spread on each observation | No observation where nearly everyone does the same |
| Playtest | Half play normally, half "as the ideal candidate" | Observations where the two halves split far apart get redesigned (Ohlms 2025) |
| Playtest | Gaming habit, phone size, age, gender | Readings don't follow any of them (Landers 2021). Check the camera and the drag first |
| Launch | Odd against even setbacks and waves in one session | Consistent enough to go on (Hedge 2018) |

## 9. Open questions, to settle by playing

- How big is a handful, and how fast does it grow while you hold still?
- Does the handful come from a ring around the finger (so a tap builds a mound), or from right under it (so a tap digs)?
- Is wet against dry clear enough in four tones on a phone, and is the trip to the water worth it?
- Two fingers for the camera, or grab the land like Black & White? Do people find either without being told?
- Can the first view hold three teddies, the shore and room to build, at a size a finger can aim at?
- Small waves between the setbacks: more evidence, or a pressure that blurs the setbacks?
- Does a teddy on the beach from the first second give people a reason to build, before any setback?
- Does B still mean anything with teddies on the beach?

## Sources

Game research, from guides and store pages, not from play:
- [Build to Survive the Disasters guide](https://sportskeeda.com/roblox-news/build-to-survive-the-disasters-guide)
- [Build a Boat for Treasure beginner's guide](https://www.bluestacks.com/blog/game-guides/roblox/beginners-guide-build-a-boat-for-treasure-roblox-en.html)
- [Natural Disaster Survival](https://perfectionrobloxgames.miraheze.org/wiki/Natural_Disaster_Survival)
- [Dig gameplay guide](https://beebom.com/roblox-dig-gameplay-guide)
- [Roblox mobile input](https://create.roblox.com/docs/input/mobile)
- [Sandcastle on Steam](https://store.steampowered.com/app/3216520) and [its defensive walls](https://80.lv/articles/building-defensive-sand-walls-in-relaxing-sandbox-game/)
- Black & White (Lionhead, 2001) is from general knowledge, not from this round's search.

Measurement research: the papers and notes in [research/](research/), summarised in [research/summary.md](research/summary.md).
