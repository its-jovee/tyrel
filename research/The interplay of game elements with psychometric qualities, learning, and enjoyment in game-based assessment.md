Kim & Shute (2015), "The interplay of game elements with psychometric qualities, learning, and enjoyment in game-based assessment", Computers & Education 87, 340–356. https://doi.org/10.1016/j.compedu.2015.07.009 (OA: https://myweb.fsu.edu/vshute/pdf/kim_shute_2015.pdf)
pdf: papers/kim-2015-game-elements-psychometrics.pdf

- the question: change ONE game design element. what happens to the measurement (validity, reliability, fairness), to learning, and to enjoyment? they frame it as A/B testing for GBA design, because nobody had empirically tested how specific design choices change what a game measures.

- the game: Physics Playground (formerly Newton's Playground). you draw objects with the mouse, they become physical, and you have to get a green ball to a red balloon using four "agents" (ramp, lever, pendulum, springboard).
-- gold badge = "elegant" solution, usually fewer than three objects. silver = solved, but with more objects.
-- a stealth-assessment engine reads the logs. in an earlier study (167 middle schoolers), gold badges correlated with a physics test, so "gold = understands physics" was the established evidence rule.

- the element they changed: linearity of the level sequence.
-- Linear: 5 small playgrounds in fixed order, and you must solve e.g. 4 of 6 levels to unlock the next.
-- Nonlinear: all 28 levels in one big playground, play anything in any order.
-- same levels, same default order, replays allowed in both.

- what they expected: linear = better measurement, because everyone takes roughly the "same test" (in a nonlinear game "different paths essentially become different assessments"). nonlinear = more fun, because freedom drives enjoyment.

- setup: 102 undergrads (47 M, 55 F), randomly split 52/50, 2.5 hours of play after a 10-minute tutorial. told the goal was the highest score (gold = 2 points, silver = 1). physics pre/post test with two forms (alphas .71 and .50, forms correlate .76). Game Play Questionnaire for enjoyment, autonomy, competence and controls (alpha .88).

- validity, the headline: the SAME observable meant different things in the two versions. correlations with the physics posttest, controlling for pretest:
-- Linear: completion .37, silver badges .29, gold badges .20 (not significant).
-- Nonlinear: completion .39, silver −.11, gold .42.
-- why: in Linear, the goal players actually pursued became "unlock the next level", so just solving (silver) carried the evidence. in Nonlinear the goal stayed "high score", so people hunted gold by picking levels they could solve elegantly.
-- so, concretely: the scoring rule "gold badge = understands physics", validated in one version, stops working when you change the level map. only the silver-badge difference was statistically significant (z = 1.94, p = .05), but the pattern is the lesson.
-- completion rate (did you solve it at all) held up the same in both. the simplest observable was the most robust.

- reliability: alpha from 8 badge counts was .63 (linear) vs .50 (nonlinear). a model-based reliability (omega) gave .96 vs .92. a smaller gap than expected, because nonlinear players mostly followed the default order anyway. sequence "entropy" was .92 vs .93, and they only jumped around once levels got hard. their line: players "would not use those features unless it served a specific purpose."

- fairness:
-- gaming background: self-reported play frequency correlated with gold badges (controlling for physics knowledge) at .36 in linear and .52 in nonlinear. it did NOT correlate with silver badges in either. so the "skill flourish" measure picked up gaming experience, while "did you solve it" didn't.
-- gender: men earned more golds in both versions. in Linear, women earned more silvers, a "gender divide" they link to different goal orientations (men chasing the scoreboard). conclusion: "males who are also gamers may have an unfair advantage" on gold badges.

- learning: the whole group gained from pre to post (d = .60), but only the nonlinear group's gain was significant on its own (d = .84). the two groups didn't differ on the posttest (d = .16). women seemed to benefit more from nonlinear.

- enjoyment: no difference at all (enjoyment, autonomy, competence, controls; MANOVA p = .30). freedom didn't buy fun here. their guesses: everyone was forced to play 2.5 h, and nonlinear players didn't really use the freedom.

- caveats: about 50 people per arm, a lab setting, forced play time, only one kind of linearity tested, and a weak physics test (form B alpha .50). the authors call the results "somewhat mixed" and admit it was hard to explain what happened during play.

- for tynel:
-- an event's meaning depends on what the player thinks the goal is. if the sandcastle game shows a score or a "survive the tide" counter, players will optimise that, and "tall vs wide" becomes score strategy, not trait. fix the visible goal BEFORE writing evidence rules, and re-validate the rules whenever the goal, UI or progression changes.
-- playtest the evidence rule, not just the fun. small A/B variants (score shown vs hidden, timer vs none), checking whether the key event still tracks the external measure. ~50 per arm, as here, is a realistic pilot.
-- freedom nobody needs won't get used. if we want "what they do first when nobody says where to start", the open choice has to matter, or everyone just follows the obvious default (entropy .92 vs .93).
-- gaming experience is a real confound (r = .36–.52 with the skill-type observable). prefer choice-type events over dexterity/skill-type events, and check that the reading doesn't correlate with a one-line "how often do you play games" item.
-- don't give up a fixed, shared sequence for an open sandbox just hoping it'll be more fun. here freedom bought no enjoyment, and it made the evidence harder to interpret.
