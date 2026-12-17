Shute (2011), "Stealth Assessment in Computer-Based Games to Support Learning", in S. Tobias & J. D. Fletcher (Eds.), Computer Games and Instruction (pp. 503–523), Information Age Publishing. https://myweb.fsu.edu/vshute/pdf/shute%20pres_h.pdf
pdf: papers/shute-2011-stealth-assessment.pdf

- the chapter that named "stealth assessment". It's a short position piece with two worked examples. There are no real players in it: every number is an expert estimate or comes from a made-up learner.

- definition: assessment "seamlessly woven directly into the fabric" of the game. Data is collected all the time during play, and what it says about the player is stored in a learner model that keeps updating. The goals are to keep players in flow, and to remove (or seriously reduce) test anxiety "while not sacrificing validity and reliability."

- **her answer to "what can only a game provide?"**: process, not product. In a game the evidence comes from "the processes of play", while school assessment normally looks at the products of an activity. Players "naturally produce rich sequences of actions while performing complex tasks, drawing on the very skills… we want to assess."
-- so concretely: a test sees your answer. A game sees the path: what you tried first, what you gave up on, what you did after it went wrong. And because nothing stops to ask a question (normal assessment "is likely to disrupt flow"), you're watching people act, not perform for an examiner.

- she admits this breaks normal test math: test answers are independent data points, but game actions depend on each other ("what one does in a combat game at one point in time affects subsequent actions"). Tests also run on "one question = one fact", while a game gives you a stream of small evidence about a cluster of skills. Her fix is ECD plus Bayes nets.
-- for games she renames ECD's task model the "action model": it "defines the sequence of actions and each action's indicators of success." The evidence model then has three parts: scoring rules that pull observables out of log files, the observables themselves, and measurement rules that add them into the student model.

- example 1, Taiga Park, a role-playing game for middle schoolers about dying fish. Bottom nodes of a systems-thinking model are fed by quest indicators. For example, "gather information" gets the accuracy and efficiency with which the player collects water samples and photographs along the river. The player's causal-loop diagram is compared automatically with an expert's map. The result updates the Bayes net and produces feedback: "Nice job, Clara, but you forgot to include the fact that sediment increases water temperature…"

- example 2, Oblivion, a commercial game with "no pretense of being educational." Creative problem solving is split into problem solving and creativity, fed by two observables: efficiency and novelty. The task is to cross a river full of dangerous fish. Table 20.1, scored as novelty / efficiency:
-- swim 0.12 / 0.22. levitate 0.33 / 0.70. freeze the river and slide 0.76 / 0.80. find a bridge 0.66 / 0.24. dig a tunnel 0.78 / 0.20.
-- two experts set these values (and largely agreed). She notes novelty could instead be learned from how often an action is used "across all players": swimming is common, so it scores low on novelty.
-- after a player digs the tunnel, the net reads Novelty High 0.98 and Creativity High 0.89, but Efficiency Low 0.86. The top node still sits at **0.60 Low / 0.40 High**, because of "the way the CM was set up": efficiency was weighted above novelty.
-- so concretely: the weights are a value judgment. One very creative move didn't earn "creative problem solver" because someone decided efficiency counts more. Every scoring network carries an opinion about what "good" means.

- what the player gets back: "open student models", meaning skill bars like health bars ("creative problem solving") that the player can click to see the sub-skills underneath. She cites research showing they support "knowledge awareness, reflection, and learning."

- her caveats:
-- grain size: too coarse and the evidence gets vague, too fine and it gets expensive.
-- in group play it's hard to tell whose action was whose.
-- essays and reflections stay subjective to score.
-- structure vs exploration: scripted sequences "can facilitate more reliable data collection" but "might limit the students' ability to explore", so designers need "the ideal balance between student exploration and structured data collection."

- my caveat: there's no validity data in the chapter. It also doesn't discuss what happens to the "stealth" once players can see the bar and start playing to raise it.

- for tynel:
-- write the action table first. For each decision moment, list every possible action and give it a value on the indicator, like Table 20.1. Expert guesses are fine for v1. Later, replace "how unusual is this move" with real frequencies across Tynel players.
-- write the weighting rule down. If the game reads safety vs growth, decide in the design doc what a growth move right after a loss is worth compared with one made while safe. Otherwise that opinion ends up hidden inside the numbers.
-- log the path, not the final castle: first build, what got abandoned, what happened right after the tide hit. That's the part a self-report can't reach.
-- stay stealthy during play and open the model only at the end: one reading together with the moves behind it ("the tide took your wall 3 times and you rebuilt in the same spot each time").
-- give the sandbox one constrained moment that repeats (the tide) so every player faces the same choice. That's Shute's exploration vs structure balance in practice.
