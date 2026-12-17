Frey, Pedroni, Mata, Rieskamp & Hertwig (2017), "Risk preference shares the psychometric structure of major psychological traits", Science Advances 3(10), e1701381. https://doi.org/10.1126/sciadv.1701381
pdf: papers/frey-2017-risk-preference-psychometric-structure.pdf

- the question: is there a general "risk appetite" in people, the way there's g for intelligence (people who do well on one kind of puzzle tend to do well on others)? and is it stable over time, a trait, or does it shift around like a state?

- there are three traditions of measuring risk that rarely talk to each other:
-- propensity (stated): questionnaires. "are you generally a risk-taking person?" or "how likely would you be to go white-water rafting at high water in the spring?"
-- behavioural (revealed): tasks with real money, such as lotteries, card games, the balloon-pumping task and a traffic video test. this camp says "talk is cheap" and only consequential behaviour shows your true preference.
-- frequency: how often you actually do risky things like smoking, drinking, drugs, gambling, risky sex, aggression, or risky behaviour at work.

- how they tested it: 1,507 healthy young adults (roughly 20–35) in Basel and Berlin did a full-day lab session (about 8 hours) with 39 measures: 22 propensity (sub)scales, 9 behavioural measures from 8 tasks, and 8 frequency measures. seven of the tasks paid real money, and players could double or lose a 15 CHF / 10 EUR bonus. 109 Berlin participants came back 6 months later for a retest. the analysis was correlations, rank-order checks and a bifactor model: one general factor R touching every measure, plus independent domain factors.

- what they found:
-- the gap between stated and revealed is huge. behavioural tasks correlated with questionnaires at about .06 on average. worse, the behavioural tasks barely correlated with EACH OTHER (.08), while questionnaires correlated with each other at .20 and frequency measures at .18. real-life risky activities lined up with the questionnaires (.13) but not with the behavioural tasks (.03).
-- so, concretely: rank all 1,507 people by their average across the behavioural tasks and the ranking looks almost identical to a random one. the tasks don't agree on who the risk-takers are.
-- a general factor R does exist. of the variance the model explains (31%), R accounts for 61%. but R sits on the questionnaires and real-life behaviour and explains "little to no variance" in the behavioural tasks. in a stricter 13-measure model, every behavioural task drops out.
-- beside R there are specific factors: health (drinking and smoking, tied to disinhibition), financial, recreational (thrill seeking), impulsivity, traffic, risk taking at work, and one behavioural cluster (choices between described lotteries).
-- stability over 6 months: questionnaires averaged .68, frequency .65, behavioural .46. R itself was .85, the second most stable thing they measured. the domain factors were much less stable, so they may be more state-like.
-- the questionnaires weren't stable just because everyone gave the same answer. their spread across people (coefficient of variation .32) was about the same as the behavioural tasks' (.30). correcting for unreliability didn't close the gap either.
-- R was weakly related to personality measured about 2 years earlier: higher with openness and extraversion, lower with conscientiousness and agreeableness. it was not related to socioeconomic factors or cognitive ability.
-- one self-report item makes a cheap proxy. the German SOEP general risk item correlated .57 with R, and the health-risk subscale .79.

- why the behavioural tasks fail here (their interpretation):
-- people construct preferences on the spot in response to the specific setup (format, framing, instructions), so each task triggers its own "preference". the task setup can override the trait.
-- the tasks may capture states, other cognitive processes and different strategies rather than the general trait.
-- maybe the money was too small to matter. they flag this, but the questionnaires reached consistency with no money at all.
-- self-report has a "kernel of truth". they cite impulsivity work where self-reports matched what people who know you report at ~.5, while behavioural tasks matched them at ~.1.

- caveats: young healthy adults only, no extreme risk-takers, fixed task order, and only 109 people in the retest. the tasks were classic lab gambles, not games.

- for tynel:
-- this is the most direct warning for any risk-style game. nine well-established, money-backed risk tasks didn't agree with each other or with real-life risk behaviour, and a 3-minute sandcastle game is one more "specific choice setup". the claim has to be "how you handle risk in THIS kind of situation", never "you are a risk-taker".
-- make the situation look like the domain we care about. risk is partly domain-specific (there's a separate work-risk factor). if the reading feeds career coaching, the trade-offs should feel like career trade-offs (steady pay vs a growth bet, a known role vs an unknown one), not abstract gambles.
-- pair the game with one good question. a single general risk item correlated .57 with R, and it's cheap to ask in the Thomas chat. the game then adds "what you did" next to "what you said", and the gap is the interesting part, not a contradiction to resolve.
-- validate against real behaviour, not against a questionnaire. Frey's frequency measures are the model. after launch, track career actions inside Tynel (applying to stretch roles vs safe matches, accepting or declining risky suggestions) and check whether the game predicts them beyond the self-report item. if the single question predicts better, that's an honest result to accept.
-- test stability with replays before using the reading for matching (Frey waited 6 months), and expect domain-specific readings to be less stable than a general one.
-- lock the framing. since the task setup can override the trait, small UI changes (how losses are shown, defaults, timers) can shift scores. freeze the presentation before collecting validation data, and log the game version with every event.
