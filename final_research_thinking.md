# final research thinking

Where the research phase leaves the minigame. It is the follow-up to `initial_thinking`: one hypothesis and three options, each checked against the papers in `research/`. The evidence and numbers are in `research/summary.md` and the per-paper notes. This page is the argument.

---

## the hypothesis: one test won't read a person, so hold the reading as a Bayes net

- the idea: a single standard test won't give a trustworthy signal about someone. So collect several signals and connect them in a Bayesian network (a Bayes net), where each variable raises or lowers belief in the others (Mislevy et al. 2003; boards 03 and 04 in `research/diagrams/`).

- **what the research agrees with:**
  - a 3-minute reading will be noisy:
    - long lab tasks averaged .45 test-retest reliability (Hedge 2018);
    - nine risk tasks agreed with each other at .08 and with real-life risk at .03 (Frey 2017).
  - so the reading should be a belief with error bars that keeps updating, not a verdict. Updating a belief one observation at a time is exactly what a Bayes net does. It's what ECD and stealth assessment use (Shute 2011).
  - the net helps Tynel most when it combines evidence across sources and time. These all update the same node:
    - what the person told Thomas;
    - what they did in the game;
    - what they do later in Tynel, like applying to stretch roles or safe ones.

- **where it needs correcting:**
  - **a Bayes net doesn't create signal.** "Bayes nets are not a panacea… they do not help if the game does not provide adequate evidence" (Kim et al. 2016).
    - In Physics Playground, the net with expert-set weights correlated about .1 with the outside test. After tuning on real players it reached about .36, roughly the same as just counting gold trophies.
    - Elsewhere, a simple count of designed events matched machine learning on 327 features (Auer 2022).
    - So the net does the bookkeeping. The signal has to come from many repeated decisions the game was designed to elicit.
  - **keep the net tiny.** "Variables that influence each other" can grow into a web of personality nodes with no evidence under most of them.
    - Physics Playground's model got *simpler* during development: "Domain experts will often identify more subtle distinctions… than the assessment can meaningfully separate" (Kim 2016).
    - For 3 minutes that means one trait node, three levels, and 2–3 observables feeding it.

- **verdict: keep it, as the way to hold and grow the reading.** Start with simple per-observable rates ("chose growth in k of n waves"). Combine them in a one-node net with guessed weights, then tune the weights after a pilot.

---

## the reframe: the three options answer different questions

Through the ECD lens, A, B and C aren't competing ideas. Each one answers a different ECD question:

| option | ECD question it answers | model |
|---|---|---|
| A: sandcastle | where and how do we watch the behaviour? | task + presentation model |
| B: borrow a model of people | what exactly are we claiming about them? | student model |
| C: Mario Party | how many tasks, how much evidence? | assembly model |
| the Bayes net | how does evidence update the claim? | evidence + measurement model |

So the decision is one answer per layer, not A vs B vs C. Each option is checked below as an answer to its own layer.

---

## option A: the sandcastle

- the idea:
  - the player taps and sand falls, so they can pile sand up;
  - the ocean is coming;
  - the goal is open-ended ("survive", "enjoy yourself", or no goal at all).
- the question is what they do with that: build one very high castle, build something the ocean can't take, or make something beautiful that gets washed away.

### the variable map

| what the player does | event to log | could mean | also caused by | brief axis |
|---|---|---|---|---|
| first tap: where and what | `first_touch {x, y, dist_to_water, ms_since_start}` | where they start when nobody says | thumb reach, tapping the centre by default, reading speed | what they do first |
| piles up on one spot | `sand_placed {x, y, height_after, wave_n}` → tallest height per wave | going for growth | dexterity if sand slides; not understanding the goal | safety vs growth |
| builds walls or a moat between castle and sea | sand placed seaward of the main structure, tagged `protection` by the engine | buying safety | habit or looks; anything the intro happened to show | safety vs growth |
| how far from the water they build | main structure's distance to the waterline, each wave | safety margin | where sand happens to land; screen layout | safety vs growth |
| several small piles vs one big one | count of separate structures, sand per structure | going wide vs going deep | taste; not realising piles merge | deep vs many |
| after a wave wipes them out: rebuild higher, rebuild the same, move inland, or stop | `post_loss_action`, height on the next wave vs before | risk after a mistake; persistence | still learning the rules; frustration with the controls; wanting to be done | risk after a mistake |
| decoration and detail | sand that adds no height and no protection | craft, play, expression | killing time; curiosity about the interface | none: log only |
| idle, skips a wave, quits early | `idle_ms`, `wave_skipped`, `quit_at` | the "not playing" flag | an interruption, a notification | data-quality flag |

Raw taps need classifying into named events (`protection`, `height`, `decoration`) inside the game engine, the way Physics Playground's engine labelled drawings as ramps or levers (Kim 2016). Coordinates alone can't be read later.

### what the research says about it

- **what's good:**
  - one sandbox can host all four of the brief's axes.
  - each wave is a natural repeating *opportunity*. The game knows the state (how tall, how protected, how close to the water), so it can score what the player did against what they could have done (Mislevy et al. 2014).
  - a planted wave is the scripted bad luck from Kóbor 2021.
  - the waves left are the horizon from Wilson 2014.
  - there's no right answer.
- **problem 1: a fully open goal makes the events mean different things for different people.**
  - Changing only the level map flipped which badge tracked physics knowledge (gold r = .20 vs .42), because players' perceived goal changed (Kim & Shute 2015).
  - "Built high" could be ambition, a misread goal, or just play. One behaviour with several possible causes measures none of them well (Landers 2021).
- **problem 2: with no trade-off, there's no reading.**
  - If height costs nothing and walls earn nothing, choices show taste, not how someone trades safety for growth.
  - It needs a budget (limited sand per wave) and payoffs where neither strategy dominates. A dominant strategy kills the spread between people (Hedge 2018) and turns play into "do your best" (Dang 2020). An option that looks virtuous gets faked (Ohlms 2025).
- **problem 3: sand physics turns height into thumb skill.**
  - The skill-type badges tracked gaming habit at .36–.52 (Kim & Shute 2015).
  - Visual-spatial minigames widened the gender gap (Landers 2021).
  - Fix: sand should behave predictably. One tap places one unit where the player chose.
- **problem 4: random waves leak luck into the reading.** Early luck shaped risk-taking for the rest of the task (Kóbor 2021). Fix: one fixed tide script for everyone.
- **"artful but washed away"** is the most interesting idea and the least measurable. No paper here has a paradigm for it, it has no clear career meaning, and there's nothing to validate it against. Log it, and maybe let Thomas mention it, but don't claim it.

- **verdict: the strongest vehicle, with structure added.**
  - Keep the canvas open: what to build and where.
  - Add structure in time: waves on a fixed script, a visible wave counter, limited sand per wave, and one planted wipe.
  - Claim one axis and log the rest.

---

## option B: borrow a model of people

- the idea: anchor the reading to an established personality model, either the Big Five (conscientiousness, extraversion and so on) or 16 Personalities (INFP, ENFP). The appeal is the axes. Moving toward one end means moving away from the other, and neither end is better.

- **the axis instinct is right, and the research shares it.**
  - Big Five traits are continuous scales, not boxes.
  - The brief's own four examples are already axes with no good end: safety ↔ growth, plan ↔ dive in, careful ↔ bold after a loss, deep ↔ wide.
  - Harver (ex-pymetrics) in the benchmark reports two-ended traits for the same reason.
- **a whole personality model as the claim works against the evidence:**
  - the brief asks for *one thing* that's *hard to learn by asking*. The Big Five is what questionnaires measure well: the questionnaire in Hedge's sample held .7–.9 test-retest reliability. A game would be a worse copy of a 2-minute quiz.
  - games track questionnaire traits weakly, even when built for them:
    - game vs questionnaire .33–.43 in a game designed for one trait (Ohlms 2025);
    - conscientiousness predicted from 327 game features explained 1–7% on held-out people (Auer 2022);
    - behavioural risk tasks loaded "little to no" on the general risk trait (Frey 2017).
  - it creates a validation trap. If the claim is a questionnaire trait, the yardstick becomes the questionnaire, which is the self-report the brief says not to trust.
  - personality is the hard case for game assessment: there's no correct answer, and one action can come from several traits (Landers 2021).
- **16 Personalities specifically** (general psychology knowledge, not from this folder):
  - MBTI-style types cut continuous scores into either/or boxes, and psychology research widely criticises them for it.
  - People near the middle land in a different type when retested.
  - On top of a noisy 3-minute reading, boxes would flip even more often. So keep the axes and drop the boxes.
- **what to borrow instead:** a model of *one behaviour* that has research behind it.
  - risk propensity, which has a separate work-risk factor (Frey 2017);
  - balloon-task risk-taking (MacLean 2018);
  - explore vs exploit (Wilson 2014).
  - The Big Five can stay as context. The general risk trait runs slightly higher with openness and extraversion and lower with conscientiousness and agreeableness (Frey 2017).
- **archetype names** (the Disco Elysium sage and knight from `initial_thinking`) can work as tone, naming the two ends of the one axis.
  - The result still has to show the moves behind it. A story raises enjoyment but not credibility (Georgiou 2020).
  - "This reflects me" barely moved even when the game was much more motivating (d = .28 vs 1.00; Landers 2021).
  - A flattering label with no evidence behind it reads like a horoscope.

- **verdict: take the axis, not the typology.** The claim is one axis, how someone trades safety for growth, at three levels with uncertainty, and neither end is better.

---

## option C: Mario Party (several minigames, one trait)

- the idea: a run of minigames, each testing a different angle of the same thing (a persistence one, a balloon one…). The worry is that it feels like busy work.

- **the case for it:** Cognify's seven minigames, averaged, matched a traditional intelligence battery almost perfectly once measurement noise was removed (r = .97, Landers 2021). Separate games are separate measurements.
- **the case against it, which is stronger here:**
  - that worked for cognitive ability, "the easy case", where any hard puzzle taps the same ability. For dispositions, different tasks don't agree: Frey's nine risk tasks correlated .08 with each other. Averaging angles that don't agree is averaging noise.
  - Cognify took about 20 minutes. In 3 minutes, three games is about a minute each, each with its own tutorial. That leaves maybe 3–5 decisions per game, too few for any one game to be reliable.
  - the busy-work worry is backed up:
    - Landers & Sanchez's "mandatory fun";
    - fewer people completed the story version than the plain test (47% vs 57%; Georgiou 2020);
    - this player didn't ask for any of it.
  - the industrial version already exists in the benchmark: Harver/pymetrics. It's about 12 games over roughly 25 minutes, scored against a model of the employer's own staff in the role. That is neither one trait nor 3 minutes.
- **the part worth keeping is variation.**
  - Get the "angles" by changing one thing between rounds of the *same* mechanic.
  - Wilson's horizon task does exactly this: same game, only the turns left changes.
  - That means no new tutorial, and every decision stays comparable.

- **verdict: no to separate minigames; yes to rounds of one mechanic with one factor varied.**

---

## where this lands

One design, one answer per layer:

- **claim (student model):** one axis, how you trade safety for growth when you can't have both. Three levels (leans safety / balanced / leans growth) plus how sure we are. Neither end is better.
- **situation (task model):** the sandcastle.
  - The canvas is open.
  - Time is structured:
    - about 10–12 waves on one fixed script, with a visible wave counter;
    - limited sand per wave;
    - tall builds are worth more if they survive, and walls protect but count for nothing themselves;
    - one planted wipe around wave 3–4, the same for everyone, which leaves the 5–10 waves after a loss that Kóbor needed to see recovery.
- **amount (assembly):** one mechanic in rounds. Two phases that vary one thing (calm waves then rough ones, or few waves left vs many) instead of separate games.
- **evidence rules:**
  - per wave: share of sand spent on height vs protection, and distance from the waterline;
  - after the planted wipe: rebuild higher, the same, or retreat;
  - flags: no sand placed, idle waves, quitting early.
- **measurement:** k-of-n rates per observable, combined in a one-node Bayes net.
  - Weights start as guesses and get tuned after a pilot.
  - Later the same node takes Thomas's chat answer and what the person does in Tynel.
- **logged, not claimed:** first touch, number of separate structures, decoration, pace. These are free data for later questions.
- **what the person gets back:**
  - where they sit on the axis, with the moves that put them there;
  - Thomas then asks about any gap between what they said and what they did.

### still open (for playtesting, not more reading)

- what makes height worth something without a score that pushes everyone into one strategy, and whether the payoffs can be balanced so players actually split;
- whether people understand the trade-off without being told;
- whether 10–12 waves, an intro and a result screen fit in 3 minutes on a phone;
- the goal line: an open goal muddies what the events mean, and a goal like "survive" makes walls dominant. Something in between ("the sea comes in 10 waves; what's standing at the end is what Thomas sees") needs testing.
