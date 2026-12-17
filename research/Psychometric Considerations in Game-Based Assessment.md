Mislevy, Oranje, Bauer, von Davier, Hao, Corrigan, Hoffman, DiCerbo & John (2014), "Psychometric Considerations in Game-Based Assessment", GlassLab Research / Institute of Play (white paper). https://web.archive.org/web/20160320151604/http://www.instituteofplay.org/wp-content/uploads/2014/02/GlassLab_GBA1_WhitePaperFull.pdf
pdf: papers/mislevy-2014-psychometric-considerations-gba.pdf

- a 160-page manual from GlassLab (Institute of Play, EA, ETS, Pearson) for teams where game designers and psychometricians work together. The running example is SimCityEDU's Jackson City mission: cut pollution without killing jobs. It's a trade-off where you can't have both. First-timers bulldoze the coal plants, the city gets brownouts, and jobs collapse. Better players build clean power first, then shut down coal, then rezone. The paper is mostly conceptual, and its numbers come from play-tests.

- central message: you can't build the fun game and then "throw it over the wall" to psychometricians to "figure out how to score it". In their words, it's "bound to disappoint."
-- "evoking the thinking is not the same as evoking evidence about the thinking."
-- the two validity questions to ask of any game: "Can a student win a GBA game without learning anything…? Can she learn but not win?"

- **the strongest answer I found to "what can only a game provide?": contingent work products and "the dog that didn't bark"**
-- the game watches its own state, and when a known evidence-bearing situation comes up through play, it records and classifies the player's next moves. In Hydrive (an aircraft-hydraulics troubleshooting simulator), the situation is a moment where one test could rule out a large part of the problem. The next moves get labelled space-splitting, serial elimination, remove-and-replace, redundant, or irrelevant. No question was asked. The situation came out of what the person did.
-- because the game knows an opportunity existed, it can score what you did against what you could have done, including doing nothing. 6 good moves out of 7 chances suggests more skill than 12 out of 20, even though 12 is more. They call this moving from "things that happened" to "things that happened in a defined space of things that could have happened."
-- so concretely: a questionnaire sees what you say, and a raw click log sees what you did. A game that tracks its own state sees what you did given what you could have done. That denominator is the game-only thing.

- the same action can mean opposite things. Bulldozing a coal plant is good when pollution is high and other power exists, and counterproductive when it isn't. So they added a "heartbeat": every 30 seconds of game time the log records pollution, power and other key levels. That makes variables like "bulldoze in low pollution scenario" vs "bulldoze in high pollution scenario" possible.
-- order matters too. Bulldozing coal before building clean power suggests the player is thinking only "coal → pollution". Counting how often that happens becomes a new observable.

- the event format they propose fits any game: PlayerID, ActionName, ActionTime, ActionBy (player or system), ActionTo, ActionResult. Example: `GL_Unit_Bulldoze`, by player, to Coal Plant. Logging everything pays back less and less. Log what you think is evidence, then film play-tests and check that what you see on video also shows up in the log.

- the evidence rules from Jackson City:
-- the system diagram: from all the clicks, keep only links between factors (A → B, positive or negative). Rules turn them into MultivariateThinking 0–4, where 4 = "indirect and/or negative relationships". They admit the diagram is a "weak connection" to play, because it interrupts the game.
-- the end state, scored on final pollution and jobs. Level 5 = pollution under 10 mil and jobs over 5.5k. Level 3 covers both "pollution fixed, jobs lost" and "jobs kept, pollution over 50 mil", i.e. one-sided thinking in either direction.
-- a reality check: an early scatterplot showed many players got high job numbers with little or no zoning. The game was winnable without the target skill, which led to "extensive redesign."

- reliability: two observables from one challenge are "much lower" in reliability than "a 60-question multiple-choice assessment." But a narrow behaviour that repeats (removing and replacing objects) can be highly reliable "since a player must perform many" of them. How much evidence you need depends on the stakes: low stakes and easy to correct needs less.

- generalizability: the scores are "interpretive summaries of these particular performances, in this context". Whether they mean anything beyond the game "is an empirical question." 1980s performance-assessment studies were "sobering": format, context, content and occasion "matter, a lot."

- fairness: "the very factors that can make games engaging (narrative lines, competition, time pressure) can also work against some students." That's serious when the game is required and high stakes.

- repeated attempts: "almost all players do get better on repeated attempts", so they score the best attempt, or fold attempts into one observable (success on try 1, try 2–3, after more than 3, never, plus "giving up quickly").

- process: playable proof that skill and fun are integrated is a gate. Scoring rules get written after a small "mini-tryout" and are still treated as theories.

- for tynel:
-- score rates of opportunities, not counts. Put 4–6 tide moments in the game where the safety/growth choice exists, log each as `opportunity_presented` together with the choice (including doing nothing), and read "chose growth in k of n."
-- give every event a state snapshot: {player, action, t, by, target, result} plus a heartbeat (castle health, damage taken, time left). "Expanded while damaged" and "expanded while safe" are different events.
-- read one narrow behaviour that repeats many times rather than one end state.
-- play-test the two validity questions (win without the trait? have the trait and lose?) and scatterplot the logs early to spot exploits.
-- match confidence to stakes. A coaching hook can run on thin evidence. Role matching shouldn't rest on 3 minutes alone, so let Thomas probe the reading afterwards.
