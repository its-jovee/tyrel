Wilson, Ghosh, Jiang, Mislove, Baker, Szary, Trindel & Polli (2021), "Building and Auditing Fair Algorithms: A Case Study in Candidate Screening", FAccT '21 (ACM Conference on Fairness, Accountability, and Transparency). https://doi.org/10.1145/3442188.3445928
pdf: papers/wilson-2021-pymetrics-audit.pdf

- what it is: not a psych experiment. Computer scientists at Northeastern got inside access to pymetrics (game-based hiring) to check one claim: that every model pymetrics deploys passes the US "four-fifths rule" for bias. They call it a "cooperative audit": outsiders with insider access. Four authors are pymetrics staff, but per the paper they "did not materially author nor alter any audit methods or results".

- how pymetrics works, as described in the paper:
-- 12 games built from published psych experiments. "The games are not meant to be won or lost, but rather to surface information based on how people play." They produce 64 features per player, run in the browser or a mobile app, and the database holds 2M+ players.
-- the client's high-performing employees in a role play the games (the "in group", usually 50–100 people). These get compared with an "out group" sampled from the pymetrics database to look like the applicant pool, and a model (an SVM) learns what separates them. So, concretely: the model isn't looking for "good" scores, it's looking for "plays like your best people".
-- applicants play, the model scores them, and they're sorted into tiers. Usually the 70th percentile and up is "Highly Recommended", the 50th–70th is "Recommended" and below the 50th is "Not Recommended".
-- after the games comes an optional demographic survey (gender, race/ethnicity in US EEOC categories), and pymetrics says over 75% answer it. Those answers build a separate "bias group" (usually 10k+ players, balanced across groups) that is used ONLY to test models, never to train them.

- the fairness rule, explained: take the pass rate of the group that passes least and divide it by the pass rate of the group that passes most. The result must be above 0.8. So, concretely (made-up numbers): if 50% of men pass and 38% of women pass, the ratio is 0.76 and the model fails. pymetrics checks this at both the 50th and 70th percentile cut-offs, and if no model passes, nothing gets deployed.

- findings (they checked the code, tried to break it, and re-ran the numbers):
-- the rule was implemented correctly for the 7 groups (male, female, White, Black, Hispanic, Asian, two or more).
-- no demographics or obvious proxies (e.g. no zip codes) were in the training data.
-- they tried to poison it on purpose (e.g. one employee playing 50 times with made-up performance data) and couldn't get a biased model through, because every code path ends at the bias test.
-- nothing in the code stops a data scientist from skipping the test. The safeguard is human: a checklist of 100+ questions plus review by a second data scientist. The auditors judged that reasonable.
-- missing data is the interesting one. Players who skip or abandon games get their blanks filled with the median player's value. But who leaves blanks wasn't random: missing games and features differed by demographic group, and so did gameplay (depending on the statistical test, 30–47% of the 64 features differed between men and women, and 17–33% of race/ethnicity pairwise comparisons did). So filling in "the average person" could hit groups unequally. Re-run with other fill-in methods, the model still passed up to an acceptance threshold of 80. No practical harm this time, but it's the kind of thing that breaks quietly.
-- data may also be rescaled to correct for platform, because "some games elicit different behaviors given the affordances of web and mobile".
-- they couldn't fully verify that the bias group is representative, since it's built only from people who opted into the survey. A pymetrics internal study (~40,000 people) found the willingness to disclose was consistent across groups.
-- verdict: "pymetrics passed the audit", within the stated limits.

- what the audit explicitly did NOT check (the big caveat):
-- whether the games measure what they claim, or whether that predicts job performance ("beyond our capabilities" as computer scientists). pymetrics showed them a confidential validation deck, and the auditors ask pymetrics to make it public.
-- whether the four-fifths rule is the right definition of fair. They agreed up front not to question it. The authors note it can put regulatory compliance ahead of other kinds of fairness, like "differential validity" (does the score predict equally well for every group?). Intersectional groups (e.g. Black women) weren't tested either.
-- post-deployment monitoring, privacy and security. Also: pymetrics paid for the audit (as a grant to the university, paid before the findings were delivered).

- so the honest reading is that this is a solid audit of the plumbing, not of the measurement. Equal pass rates say nothing about whether the game reads anyone correctly.

- for tynel:
-- write the fairness rule down before launch. The authors credit the audit's success "in no small part" to pymetrics having documented practices that "could be objectively evaluated". For Tynel that means deciding which groups (this paper uses US categories; Brazil needs its own, e.g. gender, race/colour, region, age), which metric, at which cut-off, and what happens on a fail (e.g. the reading stays out of role matching).
-- keep demographics out of the reading and use them only to check it: optional, asked after the game, stored separately.
-- treat abandonment as data, and don't assume it's random. Someone who quits at second 90 isn't an average player. Don't fill them in with the median; log where people drop and break it down by group.
-- phone ≠ browser. pymetrics had to correct for platform effects. Tynel is mostly phones, so norms should be built from phone play, and device or connection quality could end up acting as a hidden demographic signal.
-- fairness ≠ validity. Passing a bias check doesn't show the reading is true. The "how would we know it's right" section needs its own evidence.
