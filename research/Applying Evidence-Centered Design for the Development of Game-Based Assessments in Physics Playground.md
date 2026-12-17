Kim, Almond & Shute (2016), "Applying Evidence-Centered Design for the Development of Game-Based Assessments in Physics Playground", International Journal of Testing. https://doi.org/10.1080/15305058.2015.1108322 (OA copy: https://myweb.fsu.edu/vshute/pdf/IJT.pdf)
pdf: papers/kim-2016-ecd-physics-playground.pdf

- the build log of Physics Playground, the renamed Newton's Playground from the Ventura & Shute persistence paper. It's a 10-step recipe for going from ECD on paper to working Bayes-net scoring, plus honest debugging stories. It's a process paper, not a new validity study.

- the game: you draw objects that "come to life" under physics to move a ball to a balloon. Four kinds of "agents of motion" count: ramp, lever, pendulum, springboard. Gold trophy = elegant solution (usually fewer than three objects), silver = solved with more. An earlier study (167 students, grades 8–9) found gold trophies per agent correlated with an external physics test: ramp r = .27, lever .22, pendulum .31, springboard .40.

- the 10 steps: (1) identify key variables, (2) draw the network, (3) define observables, (4) choose how the probabilities are modelled, (5) get prior values from experts, (6) build proxy variables (optional), (7) compute observables from logs, (8) update the probability tables with data, (9–10) debug levels and players that look odd. In practice it loops back constantly.
-- step 1 tool, the "augmented Q-matrix": one row per level, with columns for which skill each observable informs plus level details. They used it to check there was enough evidence for every variable.

- **the model got simpler, not richer.** The physics expert wanted a middle layer (linear vs angular momentum). It was cut because nothing observable attached to it, and there weren't enough levels to separate the two. "Domain experts will often identify more subtle distinctions of knowledge than the assessment can meaningfully separate."

- the evidence rules, concretely:
-- the raw log has every drawn object (time to draw, size, shape, location), plus per-level data (trophy, time, restarts).
-- that's too low-level, so the engine classifies each drawing as ramp, lever, pendulum, springboard or other (an "agent identification system" built on the game's physics engine), and the label goes into the log.
-- for each level a script outputs `{RampTrophy: None, LeverTrophy: None, SpringboardTrophy: Silver, PendulumTrophy: None}`.
-- **observed vs missing:** if the player solved the level, only the agent they used counts. Solving with a springboard says little about ramps. If they didn't solve it, only the agents the designer judged applicable are scored "None", and the rest are missing.
-- they prefer high-level summary indicators because they're easier to read and keep the network simpler.

- designer-set priors: 74 levels × 4 observables, each with a difficulty (−5 to 5) and a discrimination value (0 to 2, how sharply it separates people) for silver and for gold. Which split carried evidence depended on the level. Where people could "stumble on a solution by randomly drawing things", gold vs silver was informative. On very hard levels, silver vs none was.

- **headline numbers.** Scored with the experts' numbers, the estimate correlated only "around 0.1" with the posttest. After tuning the probabilities on pilot data it reached "around 0.36", "closer to the correlation of the number of gold trophies with the posttest score." They warn the tuning method (stand-in skill scores from the pre/post tests) probably inflates that number.
-- so concretely: the experts' guesses about how strongly each behaviour signals the skill were close to useless until tuned on real players. And the full machinery ended up about as good as counting golds.

- debugging found real bugs:
-- odd parameters exposed an observable that had been accidentally reverse coded.
-- "evidence balance sheets" chart each player's skill probability level by level. A sudden jump means you go watch that replay.
-- replays exposed **"stacking"**: draw a thin line under the ball and it hops on top, so players could carry it around and solve hard levels "without applying much knowledge of qualitative physics." They fixed the mechanic (a cap on objects) and the evidence rule (stacks don't count as machines).

- **framing contaminates evidence.** In play-tests, players earned credit from peers for creative solutions. In the field study, a $25 gift card for the most trophies "encouraged the players to treat PP as a game, getting through the levels using any means possible." The authors suggest framing like showing off your best solution to the class instead. (It's the same $25 noted in the Ventura & Shute paper.)

- on "what only a game provides": the paper names authentic tasks, "constant interaction" yielding "copious data", and less test anxiety. But "Bayes nets are not a panacea… they do not help if the game does not provide adequate evidence," especially if the mechanics don't line up with the skill or other skills are needed to win.

- caveats: it measures physics knowledge, a skill with right answers, not a disposition. It's one game, the correlations are modest, and they say high-stakes use would need tighter definitions.

- for tynel:
-- one trait, 2–3 levels. No sub-facets unless each has its own observable that shows up several times in 3 minutes.
-- make a mini Q-matrix: one row per interaction moment, with columns for which observable it produces, which trait level it informs, and when it counts as observed vs missing.
-- classify raw taps in the engine into named events (`reinforced_wall`, `built_tower_while_damaged`) and log the label, not just coordinates.
-- write missing-data rules: if the tide never reached the player, the risk observable is missing, not "played it safe."
-- expect the hand-set weights to be wrong. Plan a calibration pilot against an outside signal (later behaviour with Thomas, a short follow-up), and use per-player balance sheets to catch exploits.
-- never attach a score or prize that rewards one strategy, or you'll end up measuring score-chasing.
