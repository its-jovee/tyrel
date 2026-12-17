Kóbor, Kardos, Takács, Éltető, Janacsek, Tóth-Fáber, Csépe & Nemeth (2021), "Adaptation to recent outcomes attenuates the lasting effect of initial experience on risky decisions", Scientific Reports 11, 10132. https://doi.org/10.1038/s41598-021-89456-1
pdf: papers/kobor-2021-initial-experience-risky-decisions.pdf

- substitution note: this replaces Thaler & Johnson (1990), "Gambling with the house money and trying to break even". Its only legal free copy is on SSRN, which blocks scripted downloads. This one fits Tynel well anyway: a sequential task (the BART again) where the loss comes from the game itself, measuring what people do in the rounds AFTER bad luck.

- the question: if your first experiences in a risky task are bad (or good) luck and then the odds quietly change, do you keep acting on the first impression (primacy) or adjust to recent outcomes (recency)? Does a LONGER early run lock it in more? So, concretely: the intern whose first pitches got shot down. Do they keep playing small after the culture changes, and does 2 bad meetings vs 10 matter?

- the task, a modified BART (details worth copying):
-- two keys: pump or collect. Points per pump grow (1, then 2, then 3, so the balloon holds 1, 3, 6, 10…), so later pumps are more tempting.
-- the twist: each balloon has a hidden "tolerance". The pop chance is zero up to it and certain on the next pump. Tolerances are a FIXED script, the same for everyone, so everyone gets exactly the same luck.
-- on screen: current balloon points, total, last balloon's score. A pop loses the balloon's points, never the bank. Nobody was told about the structure or the change. Unpaid volunteers in Budapest.

- experiment 1: 80 people, 20 per condition, each person in one condition only. 30 balloons.
-- "lucky" start: the first 5 or 10 balloons could take 12–15 pumps. "Unlucky" start: the first 5 or 10 could only take 4–5 pumps before popping. After that, every condition got the same medium-ish balloons (tolerances randomly between 3 and 15).
-- result: after the rigged phase, unlucky starters pumped less on the remaining balloons than lucky starters. The model's luck effect was β = −4.29 after the long version and β = −3.52 after the short one, both p < .001.
-- but they adjusted. About five balloons after the change, unlucky starters' pumps rose, lucky starters' fell, and the gap shrank, then stopped shrinking. It never closed: unlucky starters stayed more cautious to the end.
-- length didn't reliably matter: 5 vs 10 unlucky balloons gave similar adjustment.
-- whole-task average adjusted pumps: lucky long 8.7, lucky short 9.3, unlucky long 5.7, unlucky short 6.5.

- experiment 2: 90 people, 30 per condition. A separate 10-balloon "initial phase" (lucky, unlucky, or a random baseline), a short pause, then an identical 30-balloon phase for everyone.
-- unlucky starters pumped less than baseline in the second phase (β = −1.48, p = .008). Lucky starters were NOT different from baseline (p = .889). Bad luck mattered more than good luck, which they say matches earlier BART work.
-- everyone pumped more as the phase went on, starting after about ten balloons. Unlucky starters climbed fastest, and by the second half all three groups were about the same.

- bonus finding (supplement, n = 156, nothing rigged): people who happened to get more successful pumps before pops in their first five balloons pumped more for the rest of the task. In a normal BART, early random luck leaks into everyone's score.

- caveats (they're upfront):
-- the later balloons weren't stable. In experiment 2 the middle bins had bigger tolerances, so pumping more simply became the right move, which may explain the general rise.
-- in experiment 2 the lucky phase wasn't significantly luckier than baseline, so "good luck doesn't matter" is weak.
-- exploratory: hypotheses written after data collection, and strategy interviews not analysed.
-- censoring: when a balloon pops you never learn how far the person would have gone, so popped balloons are dropped. And it isn't the original BART, so compare with care.

- for tynel:
-- script the luck. With random tide or pop points, two identical people get different readings, and with about 15 rounds the first few outcomes dominate. Use one fixed sequence for everyone, like they did.
-- to read "risk after a mistake", plant the mistake: a forced early loss at the same moment for everyone (a wave that wipes the castle at a low height). Measure (a) the drop: height on the next round vs before the wave, and (b) the recovery: rounds until they're back to pre-loss level. Adjustment showed up about 5 balloons after the change in experiment 1 and about 10 in experiment 2, so leave at least 5–10 rounds after the planted loss. That's most of a 3-minute game.
-- events to log per round: height reached, cash out vs wiped, time to first action, and rounds since the planted loss. Per person: pre-loss mean, post-loss mean, the difference, and the recovery slope.
-- censoring fix to consider: players commit to a target height before the tide reveals, so a wipe still shows intent. Trade-off: they note a study using that "automatic" style (Yau et al.) found no change in risk after the odds changed, possibly because it lacks the live inflate-and-hesitate experience.
-- validating after launch: run two scripted luck orders (loss early vs loss late) on random halves of players. If a person's "risk" reading mostly follows which script they got, we're measuring the script and not the person. Also check the group pattern repeats: a drop after the loss, then partial recovery.
