# Review of the persistence design, before building

Read against `initial_prototype_design.md` (the spec), `research/summary.md` and the per-paper notes. Verdict first: **build it, with six changes.** The construct is the best available choice, but the spec oversells its evidence and has three places where the scoring would have read the wrong thing.

## Where I agree

- **Persistence over safety-vs-growth.** The filter in the spec is right: read a reaction, not a preference. Frey's tasks agreed with real life at .03, and the brief says the examples are "to calibrate, not to pick from". Tynel's own rejection data is the strongest argument, because it is an outside criterion that isn't a questionnaire.
- **Scripted, same order, one-tap sand, reveal after play, a gate that is not a trait, cost as a moderator.** Each follows directly from Kóbor, Kim & Shute, Ohlms and Kim et al.
- **A dignified quit.** PMP's skip button is the right model. Without it, quitting is invisible.

## Where I disagree

1. **The evidence is thinner than "the research picked it".** Ventura & Shute is one study, the .51 is in a subgroup of 70, and it is agreement between two *time-on-task* measures, which share a method. The learning correlation is .26. And their measure was time on unsolved puzzles over 4 hours, not what someone does in the 25 seconds after a wipe. The spec admits the jump; the result screen has to carry it too. **Fix:** the copy says "today, on this beach" and the band stays wide (Hedge: ~.45 retest for 20-minute tasks).

2. **The goal line turns the reading into a compliance check. This is my main disagreement.** "Keep your flag standing until sunset" tells everyone what to do after a setback, so replanting is following instructions. Visible goals change what events mean (Kim & Shute: r = .20 vs .42 from the level map alone), an obvious good option gets faked (Ohlms), and a response nearly everyone gives can't separate people (Hedge). The calm ending also rewards one end of an axis we say has no better end. The spec's counter-argument is real too: with no goal, stopping is rational. Neither side can be settled by reading. **Fix:** A keeps the goal line as written; **B removes only that line** ("It's your beach until sunset"). The test is the spread of response classes and the gate rate in each.

3. **Four response classes don't sit on one axis.** "Different" and "elsewhere" both include moving up the beach in the spec, and neither is a point between "let go" and "keep going". **Fix:** the axis reads re-engagement with the thing that was undone. "Different" vs "elsewhere" is decided by one question: did the flag go with you? The *how* is given back as description, not as position.

4. **The observables double count, and that makes redirecting read as letting go.** Someone who decorates after a wipe has, by definition, not replanted and not rebuilt. Scoring "no replant" and "little rebuilt" on top of "elsewhere" counts one decision three times. Same for sitting through two later setbacks: one decision, three "stopped" readings. Board 04's context variable is exactly this warning. **Fix:** the response class screens off the observables it implies; a setback that hits someone who had already stopped is *missing* (no opportunity, Mislevy 2014); evidence within one setback and across the session is discounted for dependence (Kóbor: the first loss colours everything after it).

5. **Three kinds of setback, one of each, in a fixed order, cannot say anything about kind.** Type is fully confounded with order, fatigue and time left. "The sea didn't stop you, the neighbour did" may just mean "the third knock did". The spec half-says this; the copy must hold to it. The neighbour also mixes in social comparison, so it gets the lowest weight. Three observations is far under the 10–15 the summary asks for (rule 2). I accept it for a first prototype and show it as uncertainty. The next thing I would try is partial washes: many small losses instead of three big ones.

6. **Pace as a "covariate" needs a population we don't have.** With one player there is nothing to regress on, and rebuilt ÷ baseline is a difference score in disguise (Hedge). Round 1 also includes learning the controls, so slow starters would look *more* persistent later. **Fix:** pace is a coarse band (slow / medium / fast) that picks which thresholds apply, so baseline noise doesn't pass 1:1 into the score. Replanting the flag costs two taps for everyone, so the strongest observable doesn't depend on speed at all. Bots check both directions (slow-but-persistent, fast-but-lets-go).

## Smaller points

- **Timing.** 4 × 30 s + setbacks + chat + result is over three minutes. Rounds are 28 / 24 / 24 / 22 s; setbacks keep their full length, as the spec asks.
- **The Thomas question primes the construct** if it's the last thing before the game. It stays before play (a clean "said"), but Thomas changes the subject before inviting, and the answer is shown beside the reading, never fed into it (summary §6: the chat is not the yardstick).
- **"Sit and watch" as a trapdoor.** If sitting ends the game, it is the fastest exit and busy people read as "let go" (MacLean's cash-out problem). **Fix:** sitting is reversible and time passes faster, so it's a rest, not an exit. A sit before any setback is an opt-out, not evidence.
- **Frustration and consent.** Three wipes for someone who didn't ask is the real dropout risk (Georgiou: 47% vs 57% completion). The invite says it's a way to get to know them and can be declined; the kid apologises; setbacks 2 and 3 are partial so something always survives; the reveal admits the three events were planned and the same for everyone. An "honest reveal" that hides the rigging is half honest.
- **Idle is weaker evidence than sitting.** It may be a notification.
