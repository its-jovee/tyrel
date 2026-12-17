MacLean, Pincus, Smyth, Geier & Wilson (2018), "Extending the Balloon Analogue Risk Task to Assess Naturalistic Risk Taking via a Mobile Platform", Journal of Psychopathology and Behavioral Assessment 40(1), 107–116. https://doi.org/10.1007/s10862-017-9628-4 (OA author manuscript: https://pmc.ncbi.nlm.nih.gov/articles/PMC6261382/)
pdf: papers/maclean-2018-mobile-bart.pmc.xml (full text pulled from the PMC API; PMC blocks scripted PDF downloads, so open the PDF from the PMC link in a browser)

- substitution note: this replaces Lejuez et al. (2002), the original BART paper, which is paywalled (APA) and has no legal open-access copy. This one uses the same standard BART as Lejuez 2002 and moves it onto a phone in short sessions, which is the Tynel situation.

- the BART: each pump of an on-screen balloon adds money to a temporary pot. "Collect $$$" moves the pot to your permanent bank. If the balloon pops first, that pot is gone. Every pump earns more and risks more.
-- standard settings: 30 balloons, 5 cents per pump, each balloon pops somewhere between 1 and 128 pumps, 64 on average. The player isn't told the pop points.
-- main score is "adjusted average pumps": the average number of pumps on balloons that did NOT pop. So, concretely: if you cashed out at 20, 30 and 40 and popped two others, your score is 30. The popped balloons are left out because they were cut short, so they can't show how far you meant to go.
-- other scores: money earned, number of pops, and CV (spread of your pumps divided by your average; high CV = sometimes 5 pumps, sometimes 60).

- why they did it: higher adjusted pumps have been linked to drug and alcohol use, risky sex, unsafe driving, impulsivity and sensation seeking, but inconsistently. A meta-analysis they cite found only modest links to the traits. Their argument is that risk taking depends on the situation (they cite within-person variation being 7 times larger than between-person), so one lab session may not capture a person.

- study 1: does the phone version match the desktop version?
-- 78 undergrads analysed (of 83; four dropped for several zero-pump balloons, i.e. not trying). Everyone played both: desktop with the space bar, and an Android phone, in counterbalanced order.
-- the mobile mechanic: you HOLD a "pump up the balloon" button (3 pumps per second), let go to stop, hold again to resume, then tap collect. They chose it to make the task faster.
-- incentive: course credit, and the top 3 earners got their winnings paid.
-- results: average scores didn't differ significantly between devices (p = .08). Agreement (ICC, 0 to 1) was moderate: pops .74, adjusted pumps .61, CV .57. Adjusted pumps correlated .57 across devices; CV's correlation was .16, not significant.

- study 2: 7 days in real life.
-- 51 young adults (18–25) who smoke on some days. 4 random prompts a day plus a survey after each cigarette, each followed by a 15-balloon mBART (half the standard 30, to keep it short).
-- incentive trick: they paid the AVERAGE earned across all sessions. That stops people banking tiny amounts just to finish fast.
-- numbers: 1,333 sessions, 74% compliance on prompted surveys. One 15-balloon session took 2.18 minutes on average (SD 0.53). Mean adjusted pumps 39.7 (SD 10.6), about 4.7 pops per session.
-- adjusted pumps, pops and money were almost the same signal (adjusted pumps vs money r = .94, vs pops r = .96).
-- who pumps more: men pumped more than women (about 6 pumps higher, p = .03). None of the impulsivity traits (UPPS-P questionnaire) predicted adjusted pumps, sensation seeking included. CV was lower with higher sensation seeking (p = .03) and higher with positive urgency (acting rashly when feeling good, p = .04).
-- when people pump more: pumps rose over the days of the study (p = .05) and were higher when alone than with other people (p = .02). Weekend, mood, and whether they'd just smoked didn't matter.

- caveats: it's opportunity cost, not real loss (you only lose money you might have won). Specific population, only 7 days, and 15 balloons instead of 30 may change strategy. More pops oddly went with MORE money. BART scores may partly track general intelligence, which they didn't measure.

- for tynel:
-- hold-to-inflate is a ready-made phone mechanic: one thumb, a continuous "how far do I push" decision, roughly equivalent to the classic version. 15 balloons fit in about 2 minutes, leaving room for an intro and a result screen.
-- events to log per round: hold start/release timestamps (number of holds, pauses before resuming), pumps reached, collect vs pop, the hidden pop point, time to act after a pop. Compute adjusted pumps (main), pops, CV. Flag zero-pump rounds or a run of near-zero cash-outs as "not playing", since they excluded those people.
-- the incentive problem is ours too. Someone who didn't ask for the game will bank early to get it over with, and that looks exactly like caution. They fixed it by rewarding the average across sessions. We need an in-game reason to care, like the castle that remains being what Thomas talks about, or the reading will measure impatience.
-- one play is a snapshot of a state. Pumps moved with the day and with being alone or with others. Right after a first coaching chat is a specific state. Say "today you..." rather than "you are...", and get a second reading if we can, like a replay a week later.
-- validating after launch: (1) re-invite a sample a few days later and check scores line up (test–retest). (2) Check against something career-real inside Tynel, since questionnaire traits barely related to pumps here. (3) Check that sex or device differences aren't driving the score.
