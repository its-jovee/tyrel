# Research summary: can a 3-minute game read something true about a person?

This summary pulls together 18 papers on how game-based assessments (GBAs) are designed and evaluated. It is aimed at Option 2 of the brief: a short phone minigame, played right after the first chat with Thomas, that learns one thing from what people do. The person playing it did not ask for it.

Reading list and sources are at the bottom. Numbers are quoted from the papers. Anything that is a design recommendation rather than a finding is marked as such.

---

## The short version

1. **A short behavioural task is a weak trait meter by default.** Classic lab tasks with 600–720 trials averaged .45 test-retest reliability, meaning only about half the ranking of people held up three weeks later. Nine money-backed risk tasks barely agreed with each other (r = .08). They also didn't agree with what people do in real life (r = .03). The defensible claim from a 3-minute game is "in this kind of trade-off, today, you did X". That is a hypothesis for Thomas to test, not a label.
2. **What only a game provides** is not a truer answer. It is three things a questionnaire can't do:
   - it can score what you did against what you could have done;
   - it can watch what you do after something goes wrong;
   - it is harder to fake, though not impossible.
3. **The trait has to be built into the mechanic.** Machine learning on 327 logged features could not find a trait the game wasn't designed to show. A simple count of designed events did as well as the ML for the trait the game *was* designed for.
4. **Reliability comes from repetition.** Read one narrow choice the player makes many times (10–15+ in 3 minutes), not one big decision or one final state.
5. **Each choice must be a real trade-off with no virtuous-looking option, and the game must show no score that rewards a strategy.** Obvious "good" choices get faked, and visible goals change what the logged events mean.
6. **Of the brief's four example traits, "safety vs growth" fits the research best.** "Risk after a mistake" works as a second reading inside the same game. "What they do first" gives one data point per session. "Deep vs many" needs more trials than 3 minutes allows.
7. **"Is the reading right?" is a sequence of checks, not one test.**
   - Before launch: playtests for exploits and faking.
   - After launch: consistency within a session, a retest, prediction of real behaviour inside Tynel beyond what one question predicts, and fairness by group.
   - Until retest and prediction pass, the reading feeds coaching, not role matching.

---

## 1. What a short game can and cannot claim

Many studies say the same thing: behaviour in a short structured task is a noisy, situation-bound signal.

- **Hedge et al. 2018:** Seven classic cognitive tasks, each about 20 minutes and 600–720 trials, had test-retest reliability from 0 to .82, averaging .45. The same students scored .7–.9 on a questionnaire.
  - The cause wasn't noise. Tasks built to produce an effect everyone shows leave little spread between people, and spread is what reliability needs.
- **Frey et al. 2017:** 1,507 adults did 39 risk measures.
  - Behavioural tasks correlated with questionnaires at .06, with each other at .08, and with real-life risky behaviour at .03.
  - Questionnaires lined up with real-life behaviour (.13). A general risk trait exists and is stable (.85 over 6 months), but it shows up in what people say and do in life, not in the lab tasks.
- **Dang et al. 2020:** across self-control, empathy, risk and creativity, self-report and behavioural measures correlate at 0 to .20. There are two reasons:
  - Tasks are unreliable.
  - They measure different things. A task captures a specific situation, what you *can* do and what you *did*. A questionnaire captures your general self-image and what you *usually* do.
- **MacLean et al. 2018:** a phone balloon-pumping task varied with the situation.
  - Over 7 days people pumped more as the days went on, and more when alone than with others.
  - No impulsivity trait predicted it.
- **The other side: repetition can make a task stable.** White et al. 2008 found the lab balloon task (60 balloons) correlated .77 across two weeks. Ventura & Shute 2013 found that time spent on hard unsolved game problems predicted learning, while a persistence questionnaire predicted nothing. Their caveat: this only held for players who were actually being challenged.

**Conclusion.** Frame the game as *different* evidence, not *truer* evidence.
- If the game disagrees with what the person told Thomas, that is not proof the game sees through them. It may just be noise (Dang's point about the implicit bias test).
- The useful product is the gap between what someone said and what they did. Thomas can raise it as a question, not hand it down as a verdict.

## 2. The answer to "what is the magic sauce that only a game can provide?"

This was the open question after the ECD paper. The papers give three answers. None of them is "it's a test in a nicer outfit".

1. **Scoring against opportunity.** The game knows its own state. When a situation that matters comes up through play, it can record what the player did in that situation, including doing nothing.
   - GlassLab's example: 6 good moves out of 7 chances is stronger evidence than 12 out of 20.
   - They call this moving from "things that happened" to "things that happened in a defined space of things that could have happened" (Mislevy et al. 2014).
   - A questionnaire only sees what you say, and a click log only sees what you did. A game that tracks its own state sees what you did *given what you could have done*.
2. **Process and consequence, not just the product.** Evidence comes from "the processes of play" (Shute 2011): what you tried first, what you abandoned, and what you did right after it went wrong.
   - Kóbor et al. 2021 show this directly. After a run of scripted bad luck, people took less risk for the rest of the task. They partly recovered after about 5–10 rounds, and never fully.
3. **Harder to fake, not fake-proof.** Ohlms et al. 2025 ran a pre-registered experiment where one group was told to play as an applicant.
   - Faking shifted the questionnaire by d = 1.62 standard deviations and the game by d = 0.95.
   - The leaky part was the most transparent mechanic: choosing a basic car over a luxury one (d = 1.05). Trade-offs where the "good" answer was buried leaked much less (d = .44 and .37).

**This only works if the game is designed for the trait.**
- Auer et al. 2022 tried 327 features from about 14,800 logged actions per person, for a trait the game wasn't built for. On people the model hadn't seen, it explained 1–7% of conscientiousness.
- Their line: "trace data modeling cannot make up for scenarios in which in-game behaviors do not reflect the targeted construct."
- For the trait the game *was* built for (cognitive ability), the simple designed score matched the ML: 43% of variance explained both ways.

## 3. Design rules the evidence supports

These are design recommendations drawn from the findings. Each lists the evidence behind it.

1. **One claim, few levels, designed backwards.** Start from the claim, then the behaviour, then the task (ECD).
   - Physics Playground's model got *simpler* during development. Experts wanted distinctions the game couldn't separate: "Domain experts will often identify more subtle distinctions… than the assessment can meaningfully separate" (Kim et al. 2016).
2. **Many small comparable decisions.**
   - A narrow behaviour repeated many times can be highly reliable. Two observations from one challenge cannot (Mislevy et al. 2014).
   - More trials plus a model that pools across them is the one proven fix for unreliable tasks (Dang et al. 2020).
   - Budget: a 15-balloon phone round took 2.18 minutes (MacLean 2018), and a horizon-style game yields roughly one clean choice per round (Wilson et al. 2014). So 3 minutes is about 10–16 usable decisions.
3. **Every choice is a real trade-off with no virtuous label and roughly balanced payoffs.**
   - Obvious "good" options get faked (Ohlms 2025).
   - A choice nearly everyone makes the same way can't tell people apart (Hedge 2018).
   - If one strategy wins, players switch to "do your best" mode and you measure skill, not disposition (Dang 2020).
   - Recommendation: in playtests, check the spread of answers on every choice.
4. **No visible score or prize that rewards one strategy, and fix the goal before writing evidence rules.**
   - Changing only the level map flipped which badge tracked physics knowledge: gold r = .20 with fixed levels vs .42 with free choice (Kim & Shute 2015).
   - A $25 prize made players get through levels "using any means possible" (Kim et al. 2016; the same prize as Ventura & Shute 2013).
5. **Script the luck.**
   - With random outcomes, early luck leaks into everyone's score. In 156 people with nothing rigged, those who happened to get lucky early pumped more for the rest of the task (Kóbor 2021).
   - Recommendation: use one fixed outcome sequence for everyone.
6. **Avoid difference scores.**
   - "After minus before" was the least reliable kind of score: the flanker cost had .40 reliability while its two parts had .74 and .66 (Hedge 2018).
   - Recommendation: score rates across opportunities ("expanded after damage in k of n chances") or fit a model to the whole sequence.
7. **Choices, not dexterity.**
   - Gaming frequency correlated .36–.52 with the "elegant solution" badges but not with plain completion (Kim & Shute 2015).
   - In a cognitive game, visual-spatial minigames widened the gender gap (d = .48 vs .31 on paper tests; Landers et al. 2021).
   - On phones, thumb speed and gaming habit can do the same.
8. **Log the state with every event, and log opportunities and missing data explicitly.**
   - The same action can mean opposite things depending on the game state. GlassLab recorded a "heartbeat" of key levels every 30 seconds.
   - Their event format: player, action, time, by (player or system), target, result (Mislevy et al. 2014).
   - If the situation never came up, the observation is *missing*, not "played it safe" (Kim et al. 2016).
9. **Detect "not playing".**
   - Someone who didn't ask for the game may cash out early to finish fast, which looks exactly like caution. MacLean excluded people who had zero-pump balloons, and paid the average across sessions so banking early didn't pay.
   - Recommendation: flag that pattern, and give the player an in-game reason to care that doesn't reward one strategy.

## 4. Which of the brief's example traits the evidence favours

My synthesis of the papers above, not a finding from any one of them:

| Trait from the brief | Closest tested design | Clean observations in 3 min | Main risks | Fit |
|---|---|---|---|---|
| **Trading safety for growth** when you can't have both | Balloon task (push for more vs bank it); GlassLab's pollution vs jobs | ~15 rounds (MacLean: 15 balloons in 2.18 min) | State-dependent; lab risk tasks don't agree with each other (Frey); virtue-labelled options leak (Ohlms) | **Best.** Many repeated trials. Can be framed as career trade-offs. Has an outcome to check against inside Tynel: stretch vs safe roles. |
| **Risk after a mistake** | Kóbor's scripted bad-luck run | Needs 5–10 rounds after one planted loss | Naturally a difference score (least reliable); one loss per session | **Good as a second reading** inside the safety/growth game: plant the loss at the same moment for everyone, and read the drop and the recovery. |
| **What they do first** when nobody says where to start | None in this set | 1 per session | One observation can't be reliable; players follow defaults when freedom isn't needed (Kim & Shute: sequence entropy .92 vs .93) | **Weak as the main reading.** Worth logging as an event. |
| **Going deep vs opening many** | Horizon task (explore vs exploit) | ~10–16 first choices vs 320 games in the study | Only meaningful as a short vs long horizon contrast; no reliability data; very data-hungry | **Interesting but expensive.** Likely too thin for 3 minutes. |

How the sandcastle idea maps onto this (design suggestion):
- Each wave is a repeated choice between building higher (growth) and reinforcing (safety). That is the balloon task's push vs bank.
- One scripted early wave that wipes a low castle is the planted mistake.
- The number of waves before high tide, visible from the start, is the horizon.
- The tide schedule is the same for everyone.
- There's no score. What's left standing at the end is what Thomas talks about.

## 5. What the person gets back

- **A story buys enjoyment, not credibility.**
  - A story-wrapped test raised satisfaction (3.52 vs 3.11 out of 5) and how attractive the company seemed (4.07 vs 3.47). It did not raise whether people thought it predicted them (3.10 vs 3.00).
  - Fairness rose only *through* enjoyment, so "fair" was partly mood (Georgiou & Nikolaou 2020).
  - In Landers 2021, the game raised intrinsic motivation a lot (d = 1.00), but "the results would reflect my performance" barely moved (d = .28).
  - Recommendation: the result screen has to earn credibility on its own.
- **Show the reading with the moves behind it, after play.**
  - Shute's "open student model" is a skill bar the player can click into to see what produced it.
  - Recommendation: show it at the end, not during play, so it doesn't become a score to chase. Something like: "the tide took your wall 3 times and you rebuilt higher each time".
- **Pair it with one question in the Thomas chat.**
  - A single general self-report risk item correlated .57 with the general risk trait (Frey 2017).
  - Recommendation: one cheap question gives a "said" to compare with the game's "did". The gap between the two is the coaching material.
- **Finishing is the real risk.** The story version drew fewer completions than the plain test (47% vs 57%; Georgiou 2020). The authors didn't analyse this, so it's a hint, not a finding.
  - Recommendation: say how long it takes, make skipping fine, and treat start → finish as a primary metric.

## 6. How you would know, after launch, that the reading is right

The brief asks this directly. These are the checks the papers support, in order. Each step is a gate for the next.

| When | Check | What passes | Source |
|---|---|---|---|
| Playtest | "Can someone win without the trait? Have the trait and lose?" Scatterplot the logs and watch replays where a player's reading jumps suddenly | No exploit that produces a high reading without the behaviour (cf. "stacking" in Physics Playground, jobs without zoning in SimCityEDU) | Mislevy 2014; Kim 2016 |
| Playtest | Spread on each choice | No choice where nearly everyone picks the same option | Hedge 2018 |
| Playtest | Faking check: half play normally, half "as the ideal candidate" | Mechanics where the two halves pull far apart get cut or redesigned | Ohlms 2025 |
| Playtest | Two scripted outcome orders (loss early vs loss late) | A person's reading doesn't mostly follow which script they got | Kóbor 2021 |
| Launch | Consistency within a session: odd vs even opportunities | If this is low, stop. A retest will be worse | Hedge 2018 |
| Weeks 2–4 | Retest: a subsample replays a parallel version | Bar agreed in advance. Hedge cites .6 as "good", and .7 minimum (.9 optimal) for tasks used in treatment. Reference points: lab balloon task r = .77 over 2 weeks; phone vs desktop ICC .61 | Hedge 2018; White 2008; MacLean 2018 |
| Ongoing | Agreement with the one self-report question | Expect .3–.4 at best (game vs questionnaire .33–.43) and possibly 0–.20. Low agreement is not proof either way | Ohlms 2025; Dang 2020 |
| Ongoing | **Prediction of real behaviour inside Tynel** (e.g. applying to stretch vs safe roles, taking up Thomas's riskier suggestions), beyond what the self-report question predicts | The game adds prediction. If the single question predicts better, accept it | Frey 2017 (real-life frequency as the criterion) |
| Ongoing | Sample size and honest evaluation | A true r of .3 measured with two .6-reliable measures needs ~239 people, not 84. Report only results on people the model never saw: .85 in-sample vs 3% explained held-out in Auer | Hedge 2018; Auer 2022; Landers 2021 (N = 49 gave a 95% CI of .00–.53) |
| Ongoing | Tune the scoring weights on data | Expert-set weights correlated ~.1 with the outside measure; ~.36 after tuning | Kim 2016 |
| Ongoing | Fairness | Score gaps checked per mechanic and per group: gender, race/colour, region, age, device, gaming habit. Drop-off checked by group. Rule written before launch. Fairness ≠ validity | Landers 2021; Wilson et al. 2021 |

Two process rules come with this:
- **Freeze the framing and log the game version on every event before collecting validation data.** Small changes to presentation shift the reading (Frey 2017; Kim & Shute 2015).
- **Never treat Thomas's chat as the yardstick.** It's the thing the brief says is unreliable, and the papers show game and self-report only agree moderately by design.

## 7. Where the game sits, and what the reading is allowed to do

- **The stakes set how much evidence you need.** A low-stakes use that is easy to correct, like a coaching hook Thomas follows up on, can run on thin evidence (Mislevy 2014).
  - Recommendation: role matching shouldn't rest on 3 minutes until the retest and prediction checks above have passed.
- **Stakes also drive faking.** If the screen says "this decides which jobs you see", it rebuilds the lab's "act like an applicant, win €50" condition (Ohlms 2025).
  - Recommendation: frame the game as coaching, let the person see and push back on the reading, and keep its weight in matching small at first.
- **Treat the reading as a state, not a fixed trait.** MacLean's phone data moved with the day and with company.
  - Recommendation: "today you…" wording, and a replay later (after a rejection, before a negotiation) gives Thomas within-person change. Dang et al. note that this can be useful even when one-shot reliability is low.

## 8. Gaps in this research

- No study here tests a 3-minute, phone-first, unrequested game played right after a chat. The closest are MacLean's 2-minute phone balloon task and Georgiou's completion rates.
- Samples are mostly university students in the US and Europe. Nothing here is from Brazil, and the fairness categories used are US ones.
- GBAs for cognitive ability are well validated. GBAs for dispositions with no right answer, which is what this brief needs, are not. Landers et al. call cognitive ability "the easy case".
- Two classic papers were swapped for open-access substitutes: Lejuez et al. 2002 (the original balloon task) and Thaler & Johnson 1990 (prior outcomes and risk).
- Auer et al. 2022 was read from the authors' revised manuscript, so its numbers may differ slightly from the published version.
- No PDF was downloaded for Landers & Sanchez 2022. Wiley blocks automated downloads.

---

## Reading list

Each paper has a note in this folder named after its full title. Files are in `papers/`: PDFs, plus full-text XML from PubMed Central where marked. (own) marks the three notes written before this pass.

**Foundations: how to design an assessment**
- Mislevy, Almond & Lukas (2003), *A Brief Introduction to Evidence-Centered Design*. `mislevy-2003-ecd-intro.pdf` (own)
- Landers & Sanchez (2022), *Game-based, gamified, and gamefully designed assessments for employee selection*. No PDF. (own)
- Ventura & Shute (2013), *The validity of a game-based assessment of persistence*. `ventura-2013-persistence-gba.pdf` (own)

**Turning play into evidence**
- Shute (2011), *Stealth Assessment in Computer-Based Games to Support Learning*. `shute-2011-stealth-assessment.pdf`
- Mislevy et al. (2014), *Psychometric Considerations in Game-Based Assessment*. `mislevy-2014-psychometric-considerations-gba.pdf`
- Kim, Almond & Shute (2016), *Applying Evidence-Centered Design for the Development of Game-Based Assessments in Physics Playground*. `kim-2016-ecd-physics-playground.pdf`

**Does short-task behaviour measure a stable trait?**
- Hedge, Powell & Sumner (2018), *The reliability paradox*. `hedge-2018-reliability-paradox.pdf`
- Dang, King & Inzlicht (2020), *Why Are Self-Report and Behavioral Measures Weakly Correlated?* `dang-2020-self-report-behavioral-weakly-correlated.pdf`
- Frey et al. (2017), *Risk preference shares the psychometric structure of major psychological traits*. `frey-2017-risk-preference-psychometric-structure.pdf`

**Tested designs for risk and exploration**
- MacLean et al. (2018), *Extending the Balloon Analogue Risk Task to assess naturalistic risk taking via a mobile platform*. `maclean-2018-mobile-bart.pmc.xml`
- Kóbor et al. (2021), *Adaptation to recent outcomes attenuates the lasting effect of initial experience on risky decisions*. `kobor-2021-initial-experience-risky-decisions.pdf`
- Wilson et al. (2014), *Humans use directed and random exploration to solve the explore-exploit dilemma*. `wilson-2014-horizon-task.pmc.xml`
- White, Lejuez & de Wit (2008), *Test–retest characteristics of the Balloon Analogue Risk Task*. Read for the retest figure only, no note. `white-2008-bart-test-retest.pmc.xml`

**Real GBAs, validated**
- Landers et al. (2021), *Theory-driven game-based assessment of general cognitive ability*. `landers-2021-theory-driven-gba.pdf`
- Auer et al. (2022), *Using machine learning to model trace behavioral data from a game-based assessment*. `auer-2022-ml-trace-data-gba.pdf`
- Kim & Shute (2015), *The interplay of game elements with psychometric qualities, learning, and enjoyment in game-based assessment*. `kim-2015-game-elements-psychometrics.pdf`

**The person's side: reactions, faking, fairness**
- Georgiou & Nikolaou (2020), *Are applicants in favor of traditional or gamified assessment methods?* `georgiou-2020-gamified-sjt-applicant-reactions.pdf`
- Ohlms et al. (2025), *Game on, Faking off?* `ohlms-2025-game-on-faking-off.pdf`
- Wilson et al. (2021), *Building and Auditing Fair Algorithms: A Case Study in Candidate Screening* (the pymetrics audit). `wilson-2021-pymetrics-audit.pdf`

The 15 notes not marked (own) were drafted with Claude from the full texts in `papers/`. The figures quoted in this summary were spot-checked against those texts.
