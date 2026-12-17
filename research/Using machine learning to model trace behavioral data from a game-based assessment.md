Auer, Mersy, Marin, Blaik & Landers (2022), "Using machine learning to model trace behavioral data from a game-based assessment", International Journal of Selection and Assessment 30(1), 82–102. https://doi.org/10.1111/ijsa.12363 (OA author manuscript: https://osf.io/8n43h)
pdf: papers/auer-2022-ml-trace-data-gba.pdf
(note: the pdf is the authors' revised submission, "V2.2 clean", rendered from the .docx on OSF. numbers could differ slightly from the published version.)

- the question: Cognify (the cognitive-ability game from Landers et al. 2021) already has a theory-driven score: count correct answers per minigame and average them. but the game also logs EVERYTHING: every click, drag, rotation, tutorial replay, mouse position. can machine learning on that "trace data" (a) score cognitive ability as well as or better than the simple count, and (b) pick up a trait the game was never designed for, conscientiousness?

- trace data = timestamp + action + game state. so, concretely, one log row reads: GridLock, 21:22:26, CreateObject, InstructionPopupButton "Replay Tutorial". normally developers use logs like this to find bugs, not to measure people.

- data: the same undergrad sample, 621 with usable logs (12 lost to technical problems), with over 14,800 logged behaviours per person. mouse position was sampled every 0.4 seconds, about a million samples in total.

- feature engineering (turning raw logs into variables a model can use): 327 candidate predictors.
-- 99 game-event features: counts (correct and incorrect bubble pops, pieces rotated, invalid moves, rounds reset or skipped), time per round and its spread, time spent in tutorials, number of tutorials taken. subject-matter experts picked the construct-relevant behaviours first, then the list was widened exploratorily.
-- 228 mouse features (from the mousetrap R package): how far the path strays from a straight line, reversals, idle time, time before the first movement, speed, acceleration, movement "entropy".
-- the theory behind the personality attempt: e.g. "the number of times participants completed each minigame tutorial" might signal conscientiousness.

- modeling: four algorithms (elastic net, random forest, gradient boosted trees, support vector machine). train on 75% of people with 10-fold cross-validation, then test on the held-out 25%. the "source of truth" each model learns to copy: for cognitive ability, the traditional 5-test battery; for conscientiousness, a 4-item self-report scale (Mini-IPIP, e.g. "I get chores done right away", alpha .69).

- cognitive ability: a tie.
-- best held-out R² = .43 (elastic net) vs .43 for just regressing on the simple theory-driven composite. so 327 features plus ML ≈ counting correct answers.
-- GPA: the ML scores correlated .17–.20 with GPA vs .16 for the simple composite. 3 of the 4 ML models added 1–2% explained variance in GPA over the theory score (ΔR² .011–.017). the theory score added nothing over the ML scores.
-- the authors' own warning: the holdout came from the same sample, so "these gains might disappear or even reverse" on genuinely new people.

- conscientiousness: basically a fail. held-out R² ranged .01 to .07 (best: SVM, 7%). the predicted scores didn't relate to GPA, though self-reported conscientiousness didn't either in this sample (r = .05). their conclusion, the line worth remembering: "trace data modeling cannot make up for scenarios in which in-game behaviors do not reflect the targeted construct."
-- my own read of their Table 5 (not a point they make): correlations computed on the FULL sample, which includes the people the models trained on, look amazing. random forest's predicted conscientiousness correlates .85 with actual self-report, but its honest held-out R² is .03. that gap is what overfitting looks like. always judge on people the model never saw.
-- side detail: self-reported conscientiousness correlated NEGATIVELY with game performance (−.21) and with the cognitive tests (−.24) here.

- practical points they raise:
-- upside: trace-based scoring might make faking harder, since players don't know which behaviours count.
-- downside: ML scores are opaque, harder to explain, and harder to defend legally, whereas a theory-driven score has a stated reason for every metric.
-- cost: storing and processing high-frequency mouse data for every person, plus data-science skills most assessment teams don't have.
-- there are endless choices of features, models and tuning settings, so results depend on analyst decisions. reliability standards for this kind of scoring aren't worked out yet, and internal consistency is already hard to apply to GBAs.

- caveats: one game, one student sample, cognitive ability as the designed target. no out-of-sample replication. they explicitly refuse to generalise to "GBA trace data are useful", the same way you wouldn't say "questionnaires are useful".

- for tynel:
-- design the trait INTO the mechanic first. "log everything and let ML find the trait" is exactly the case that failed here (conscientiousness from 327 features: R² ≈ .03).
-- start theory-driven: a handful of named events, each with a written reason (ECD evidence rules). here the simple count matched 327-feature ML. it's also explainable, which matters because Tynel shows the reading back to the person.
-- still log raw events with timestamp + state (event type, object, round, time since last action), because you can't log retroactively, and trace modeling later gave a small extra gain. touch equivalents of their features: delay before the first tap, idle time, undo/reset counts, tutorial replays, time per round.
-- whatever we train a model on becomes its "truth". training on a self-report scale caps the game at reproducing self-report, which is the thing the brief says is unreliable. prefer behavioural criteria we observe later in Tynel.
-- only ever report held-out numbers. a 3-minute game produces far fewer events than their 20 minutes, and a pilot will be small, so a flexible model will overfit (.85 in-sample vs .03 held out).
