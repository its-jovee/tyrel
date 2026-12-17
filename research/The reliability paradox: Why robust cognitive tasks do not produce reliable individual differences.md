Hedge, Powell & Sumner (2018), "The reliability paradox: Why robust cognitive tasks do not produce reliable individual differences", Behavior Research Methods 50(3), 1166–1186. https://doi.org/10.3758/s13428-017-0935-1
pdf: papers/hedge-2018-reliability-paradox.pdf

- the paper argues that the tasks psychology trusts most are often the worst at telling people apart, because "reliable" means two opposite things depending on who's asking:
-- for an experimenter, a reliable effect is one almost everyone shows, every time. the Stroop effect (you're slower to name the ink colour when the word GREEN is printed in red) replicated in 100% of labs in the Many Labs 3 project.
-- for someone measuring individuals (us), reliable means the measure ranks people in the same order if you test them twice.

- the paradox is basically one formula. reliability (ICC) = variance between people / (variance between people + error + drift between sessions). experimenters want people to behave alike, because low between-person variance makes the effect clean. but that same between-person variance is the top of the reliability fraction, so shrinking it kills reliability.
-- so, concretely: if nearly everyone slows down by about the same amount on a hard trial, the effect is rock solid, and it tells you nothing about who is who. take two measures with identical noise: the one where people are more alike is the less reliable one.

- how they tested it: three studies with 50, 62 and 42 undergrads (mostly women), each doing the same tasks in two 90-minute sessions 3 weeks apart. seven classic tasks: flanker, Stroop, go/no-go, stop-signal, Posner cueing, Navon, SNARC. these were NOT short. in studies 1–2 each task was five blocks of about 4 minutes, 600–720 trials per task. they also gave a 59-item impulsivity questionnaire (UPPS-P) as a benchmark.

- what they found:
-- test-retest reliability ranged from 0 to .82, and the behavioural measures averaged about .45. nothing in studies 1–2 reached .8 ("excellent").
-- the questionnaire, filled in by the same students, scored .7–.9. so the problem is the tasks, not the sample.
-- the headline scores, which are difference scores (incongruent minus congruent RT), were worse than their raw parts. flanker RT cost: .40, while plain congruent and incongruent RTs were .74 and .66. some effects were basically zero: Navon global RT cost 0, SNARC effect in errors .03, SNARC in RT .22.
-- the more reliable scores were mostly counts of errors, not RT gaps. go/no-go commission errors were .76 in both studies, Navon local error cost .82 (.74 without one outlier).
-- noise wasn't the main problem. the flanker cost had a small measurement error (15ms), so people did the task about the same way both times. they just didn't differ enough from each other for the ranking to hold. their words: "individuals do not differ enough from one another to reliably overcome measurement fluctuations."
-- people changing over 3 weeks doesn't explain it either. splitting one session in halves (or odd vs even trials) gave similarly poor reliability for the key measures.

- why it matters: reliability caps any correlation you can ever observe (observed r = true r × √(reliability A × reliability B)). tasks assumed to measure the same "response control" trait barely correlated: most rhos sat between -.14 and .29, and only stop-signal vs go/no-go errors reached .52. once you correct for reliability, several conclusions flip.
-- so, concretely, from their Table 5: if the true relationship is r = .5 and both measures have "good" reliability (.6), you'll only see r = .3 and need 84 people instead of 29 to detect it. if the true r is .3, you need 239 people instead of 84.

- caveats:
-- these are lab reaction-time tasks with students and modest samples (they cite ~250 as what's needed for a stable correlation estimate). they say the tasks are still valid for experiments. they just don't separate individuals well.
-- fixes they float but don't prove: combining RT and accuracy, model-based parameters, residualized scores, latent-variable models, IRT. their blunt line: "one should not expect to create inter-subject variability from a task that is designed to produce homogenous performance."

- for tynel:
-- if 20-minute, 700-trial lab tasks average ~.45 retest, a 3-minute game will not give us a stable trait reading by default. the claim we can defend is "in this situation, today, you did X". Thomas treats that as a hypothesis to test, not a label that drives role matching on its own.
-- design for people disagreeing, not for a clean effect. every key choice needs a real spread between players. if nearly everyone picks the same option in playtests, that choice can't tell people apart. no "obviously correct" move, only trade-offs reasonable people split on.
-- don't score the trait as a difference ("how much more cautious after the tide wrecked your castle" = after minus before). difference scores were the least reliable thing in the paper. prefer direct counts or proportions across many comparable decisions, or a model that uses the whole sequence of choices.
-- squeeze in many small comparable decisions instead of a few big ones, since each repeated trade-off is a "trial". log every decision with its context (what was at stake, which options were shown, time taken, what happened right before) so trial-level models are possible later.
-- after launch: check split-half first (odd vs even decisions within one session). if that's low, stop, because retest will be worse. then have a subsample replay with new surface content a few weeks later (they used 3) and compute the ICC. agree on a bar before the reading touches matching: .6 is "good" by common rules, and they cite .7 minimum / .9 optimal for tasks used in treatment development.
-- report the spread between people alongside reliability. a stable score where everyone looks the same is useless.
