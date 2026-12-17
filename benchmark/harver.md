# Harver — pymetrics / "Harver Game-Based Assessments"
> Harver is a hiring platform built for employers who recruit at high volume. Its game-based product is the former pymetrics: about 12 short neuroscience-lab tasks, such as pumping a balloon, splitting money with a partner and stacking a tower. The games turn how a candidate plays into a soft-skill trait profile, and that profile is scored against a model built from the employer's own staff in the role.

![Harver's December 2026 launch image showing 11 phone screens, one per core game](assets/harver/mobile-games-2026-harver.png)
*Launch image for "Harver Game-Based Assessments, powered by pymetrics" (8 Dec 2026). Left to right the screens appear to be: Faces, Money Exchange 1, Digits, Lengths, Money Exchange 2, Arrows, Keypress, Easy-or-Hard, Stop, Balloon and Tower. Source: harver.com [2].*

| | |
|---|---|
| Website | https://harver.com/gamified-assessments/ (legacy: pymetrics.ai, which now redirects) |
| HQ / founded | Harver was founded in Amsterdam in 2015 [3][9]. Its legal entity is Harver B.V. and recent press releases carry a New York dateline [3][4]. Outmatch, the company that bought Harver in 2021, was based in Dallas [8][9]. pymetrics was founded in 2013 by neuroscientists, including Frida Polli [1][11][15]. |
| Ownership / funding | Private. In May 2021 Outmatch, backed by **Rubicon Technology Partners** and Camden Partners, acquired Harver, then rebranded itself as Harver in Nov 2021 [8][9]. Harver acquired pymetrics in Aug 2022 [6] and **Symphony Talent** in Sep 2026 [5]. Harver also appears in the ETS (Educational Testing Service) investments portfolio; the size of that stake is not public [10]. Before the acquisition, pymetrics raised a **$40M Series B in 2018** led by General Atlantic, with Salesforce Ventures and Workday Ventures among the investors, for roughly $57–58M in total [11]. Deal terms are not public. |
| Size (employees) | Not disclosed. Reported as about 250 when Outmatch rebranded to Harver in 2021 [8]; third-party directories now say 110 to 350. |
| Category | Game-based behavioural assessment, sold as one module of a wider volume-hiring and assessment platform (Harver also sells cognitive, personality, situational-judgement, video interview and reference-check products) |
| Primary buyer | Enterprise talent-acquisition teams for high-volume hourly hiring and early-careers/campus hiring [2]. Also sold for internal mobility [1]. |
| Pricing model | Not public. Sales go through a demo request. |
| Languages / Brazil presence | The legacy pymetrics games ran in about 30 languages, **including "Portuguese – Brazil"** [6][19c]. The 2026 launch post does not list languages [2]. We found no Brazilian office, Brazilian case study or Brazil-specific norm group. |

---

## What they do
Harver sells pre-hire screening for employers that recruit large numbers of people. Its products are volume-hiring workflow, Harver Assess (cognitive, personality, situational-judgement and language tests), video interview, Checkster reference checks, and **pymetrics**, its game-based soft-skills assessment [3][20]. Harver claims it has served "over 100 million candidates" and "more than 1,300 customers" [4][6].

The pymetrics games are short tasks adapted from experimental psychology and neuroscience. pymetrics positions them as a "true blind audition": there are no right answers, and it says the traits measured are "evenly distributed across gender, race and socioeconomic status" [16][18]. On the current product page, Harver claims:
- **25 minutes** to complete
- a **98% completion rate**
- a **59% reduction in time to hire**
- "thousands of data points" per assessment
- matching data from **100M+ assessments**
- **900+ pre-built job profiles**

It also claims that "every job seeker receives immediate results and feedback" [1].

**Dec 2026:** the games were rebuilt "native to the Harver platform" as **Harver Game-Based Assessments**. There are now **15 games**: 11 core social/emotional games plus 4 cognitive games covering numerical and logical reasoning. Together they measure **16 factors**. The new version is a fully responsive web experience on desktop, tablet and mobile, with no app to download [2]. The pitch has shifted toward resisting AI coaching: "measure what candidates do, not what they say, so there is nothing to rehearse" [2].

![Harver product page hero](assets/harver/hero-desktop.png)
*Hero of harver.com/gamified-assessments: "pymetrics for Game-Based Assessments… hire based on potential, not pedigree." Screenshot, Dec 2026 [1].*

## How it works

**Recruiter / employer flow**
1. **Job analysis.** In the legacy model described in the audit paper, a pymetrics job analyst surveys the client about the role and how it measures performance [12].
2. **Success model from incumbents.** Current employees in the role play the games, and the client shares their performance data [12].
   - Legacy model (audited 2020): an **"in group" of 50–100 high-performing incumbents** is compared with an **"out group"** sampled from pymetrics' database of about 2M players to approximate the applicant pool. A proprietary **Support Vector Machine** is trained on **64 gameplay features** [12].
   - 2026 model: Harver People Science builds "custom profiles from about **250 of your incumbents across the performance range**", using criterion validation tied to funnel progression, attrition and on-the-job performance [2].
   - Ready-made option: profiles can also be bought off the shelf. Harver claims 900+ pre-built job profiles [1][20], and the archived pymetrics site showed "Capabilities / Pre-built / Custom" profile tiers [17].
3. **Fairness gate.** Before release, each candidate model is run on a held-out "bias group" of more than 10k players who reported their demographics. It must pass the US UGESP **four-fifths rule** (impact ratio ≥ 0.8) at both the 50th and 70th score percentiles. If it fails, features are removed and the model is rebuilt [12].
4. **Deploy and screen.** Applicants play the games. The model scores how closely their behaviour resembles high performers, and recruiters see one of three bands [12]:
   - **Highly Recommended:** 70th percentile and above by default
   - **Recommended:** 50th to 70th percentile
   - **Not Recommended:** below the 50th percentile

   Third-party guides say the recruiter report also lists "matching traits" and "traits to probe", with suggested interview questions [24].
5. **Ongoing monitoring.** pymetrics back-tests adverse impact on real applicants and studies how hired candidates perform [12].
6. **Reuse across roles.** A candidate's gameplay is valid for **330 days**. When they apply elsewhere, the same data is "re-assessed against the new role profile" [19e]. Harver says this lets it match people "not just to the role they applied for, but to any job where they'd thrive" [1].

![Recruiter dashboard and funnel copy](assets/harver/section-recruiter-dashboard.png)
*Recruiter-side dashboard with attributes, "Clusters" and filters, beside Harver's "100M assessments… match candidates… to any job where they'd thrive" copy [1].*

![Success profile types: Capabilities, Pre-built, Custom](assets/harver/success-profile-types-pymetrics-archive.png)
*Archived pymetrics.ai graphic (2022) showing the profile options, from "Breadth & Speed" (capabilities, pre-built) to "Precision" (custom) [17].*

**Candidate flow**
1. The candidate gets an invitation from the employer. Nobody can sign up on their own initiative [16].
2. Legacy setup: the candidate registers and picks optional accommodations (ADHD, dyslexia, colour-blindness) in a "Game Configuration" pop-up [19g]. In 2026 these accommodations are on by default [2].
3. The candidate plays the games in sequence. Each game takes 1–3 minutes and can't be paused, but the set doesn't need to be done in one sitting. The full legacy battery took about **25 minutes**, or **35 minutes** with the cognitive add-on [19a][19b]. Candidates can't preview the games [19b].
4. An optional demographic survey follows. Over 75% of players answer it, and pymetrics uses it for bias testing [12].
5. The candidate gets a personal trait report. The employer gets the fit band. Candidates generally do **not** see their fit result [24][28].

**Where it sits in the funnel:** at the very top, after the application and before interviews, as an early filter that often replaces CV screening [12][30]. BCG, for example, sent pymetrics "after you submit your application and before your first round interviews" [28]. Workday has a certified integration with Harver [5]; other ATS connections are listed on harver.com/integrations.

**Devices:**
- **Legacy:** web browser (Chrome, Firefox, Safari or Edge) or native iOS/Android app. Tablets were explicitly **not** supported, and results "may be adversely affected" on them [19c]. The App Store app says "not compatible with the iPad" [31]. The audit notes that pymetrics had to rescale data because "some games elicit different behaviors given the affordances of web and mobile app-based platforms" [12].
- **2026:** fully responsive web on any device, with no app [2].

## The games

There were 12 legacy core games and 4 cognitive add-ons. Harver's 2026 version lists **11 core and 4 cognitive** but does not name them. The 11 phone screens in its launch image match the legacy games **minus Cards**, so Cards may have been dropped; that is our inference and Harver has not confirmed it [2].

The descriptions below combine official material with prep sites. JobTestPrep and other prep sites run practice recreations, so exact parameters may differ from the live product. The "lab paradigm" column is our reading of each mechanic, not a pymetrics statement. pymetrics only says the games are "derived from peer-reviewed psychological studies… not meant to be won or lost" [12].

![JobTestPrep collage of six pymetrics game screens](assets/harver/games-collage-jobtestprep.png)
*Practice-site collage of the legacy desktop UI: fixation cross (Arrows/Stop), Easy-or-Hard, Tower, Cards, Balloon and Faces. Source: JobTestPrep [24].*

| # | Game | Mechanic (plain words) | Trait(s) claimed | Lab paradigm it resembles |
|---|---|---|---|---|
| 1 | **Balloon** | Pump a balloon to earn money per pump, or "Collect" to bank it. If the balloon pops, that balloon's money is lost. 39 balloons in 3 colours, each colour with a different hidden pop risk. | Risk tolerance, decision making, learning [24][25][27] | Balloon Analogue Risk Task (BART) [34] |
| 2 | **Money Exchange 1** | You get $10 and choose how much to send to a partner. The amount sent is tripled, the partner sends some back, and you rate how fair they were. | Trust, risk tolerance, fairness [24][27] | Trust game |
| 3 | **Money Exchange 2** | You and a partner each start with $5 and one of you gets an extra $5. You decide whether to share, or to take money, then rate fairness. Two rounds, with different partners. | Generosity/altruism, fairness [24][27] | Dictator/ultimatum game |
| 4 | **Easy or Hard** | Each round you choose an easy task for a small reward or a hard task for a bigger reward, at a stated chance of winning (e.g. 50%). You have 5 seconds to choose. In the 2026 mobile version, "Press the button repeatedly to complete" fills a bar. | Effort, motivation, decision making [24][27] | Effort-for-reward task (EEfRT-style) |
| 5 | **Tower** | Move discs between three pegs to match a target arrangement in the fewest moves. The game records time to first move and number of moves. | Planning / decision making [24][27] | Tower of London/Hanoi |
| 6 | **Arrows** | Report the direction of the middle arrow, or of the flanking arrows when the arrows are red. The rule switches between rounds. About 135 rounds in about 3 minutes. | Learning, attention, adaptability [24] | Flanker / task switching |
| 7 | **Stop** | Press when a red circle appears; do nothing on green. The circles flash quickly. | Attention, focus, impulse control [24][27] | Go/No-Go |
| 8 | **Keypress** | Press the spacebar (or "repeatedly tap the button" on mobile) as fast as possible after GO, and stop on cue. Pressing early counts as impulsive. | Attention, impulsivity, processing speed [24][27] | Finger-tapping |
| 9 | **Lengths** | A face appears and you judge whether its mouth is short or long; the difference is about 10%. Some correct answers are rewarded, on a random schedule. | Learning, attention, effort [24][27] | Probabilistic reward task |
| 10 | **Digits** | Remember a string of digits, then type it back. The string gets longer or shorter depending on your performance. | Memory / attention [24][27] | Digit span |
| 11 | **Faces** | Pick the emotion shown on a face. Some faces come with a short, sometimes misleading, story. | Emotion recognition [24][27] | Emotion recognition |
| 12 | **Cards** (legacy) | Draw from four decks. Each deck wins or loses money, with a hidden pattern. | Risk, learning, pattern recognition [24][27] | Iowa Gambling Task |
| +4 | **Cognitive add-on** | Numerical and logical reasoning tasks, for example "Which side has the larger proportion of YELLOW dots?" 4 games, 7–10 minutes. | Numerical agility, quantitative reasoning [17] | Approximate-number / reasoning |

### Deep dive: the Balloon game (most relevant to Tynel)

![Official Harver/pymetrics balloon game screenshot](assets/harver/balloon-game-official.png)
*Official image from Harver's product page [1]. Read top to bottom: **$0.75** banked so far on the current balloon, **PREV $0.00**, **$1.65** total, balloon **15/39**, and the **Pump** and **Collect** buttons. At the $0.05 per pump that prep sites report, $0.75 is 15 pumps. PREV $0.00 most likely means the previous balloon popped, so the image is frozen on exactly the "what do you do after a loss" moment.*

- **Mechanic:**
  - 39 balloons, with a counter showing "15/39" [1][25].
  - Each pump adds money; prep sites say $0.05 [25].
  - "Collect" banks the current balloon's money and moves to the next balloon.
  - A pop wipes that balloon's money.
  - There are 3 colours with different, learnable pop risks; for example, one colour pops early and another late [25][28].
  - No time limit. Prep sites report it takes about **4 minutes** on average, based on more than 500 test-takers [25].
- **What gets logged:** pymetrics does not publish its feature list; the audited code had 64 features across all 12 games [12]. Standard BART analysis uses:
  - average pumps on balloons that did not pop ("adjusted pumps")
  - number of pops
  - total earned
  - change in pumping after a pop compared with after a collect

  A prep site says the game tracks whether you become "more cautious or more reckless" after a pop [29]. The multiple colours let the game separate **risk appetite** from **learning** (adapting to each colour's risk) [25][27].
- **Typical profiles (prep-site data):**
  - "Max money" players: about 18–19 balloons collected, $20–23 earned
  - Cautious players: about 30–31 balloons collected, $17–18 earned
  - Average player: 24–25 balloons collected, about $18 earned [25]

  The payoff difference between profiles is small, so there is no obvious "winning" strategy. That is deliberate.
- **Device:** large Pump and Collect buttons. The 2026 phone UI (second screen from the right in the hero image) keeps the same layout [2].

![JobTestPrep balloon practice recreation](assets/harver/balloon-game-practice-jobtestprep.png)
*Practice recreation of the legacy desktop balloon game: a yellow balloon, purple Pump/Collect buttons and a 1/39 counter. Source: JobTestPrep [24].*

### Other game screens

![Money Exchange 1 – trust game](assets/harver/money-exchange-jobtestprep.png)
*Money Exchange 1: "How much of the $10 you earned… would you like to transfer to fd1557?" Partners are shown only as anonymous IDs and avatars. Source: JobTestPrep [24].*

![Easy or Hard task](assets/harver/hard-or-easy-jobtestprep.png)
*Easy-or-Hard: "Probability of winning Med (50%)", Easy $1.00 or Hard $2.77, with "If you don't choose a task in 5 seconds, it will be randomly selected". Source: JobTestPrep [24].*

![Cards game](assets/harver/cards-game-jobtestprep.png)
*Cards (Iowa-Gambling-style): four decks, "You Won $50", and Gain/Losses bars. Source: JobTestPrep [24].*

![pymetrics numerical add-on game](assets/harver/numerical-game-pymetrics-archive.png)
*Cognitive add-on, "Which side has the larger proportion of YELLOW dots?" Official pymetrics marketing image, archived 2022 [17].*

A JobTestPrep "Complete Guide [2026]" walkthrough video with gameplay footage is at [32].

## Science and validity
- **Constructs:** cognitive, social and emotional traits measured through behaviour, not self-report. Harver's current page groups them into **nine families: Effort, Risk Tolerance, Decision Making, Attention, Focus, Learning, Fairness, Generosity, Emotion** [1][17]. The 2026 version reports **16 factors** [2]. There is no Big Five mapping; pymetrics frames the tasks as "cognitive science" rather than I/O personality theory [18].
- **Fit, not "good" scores:** there is no global pass mark. Each trait is scored as fit against a role model, so "high risk tolerance" can help for one job and hurt for another [29][16].
- **Validity:** pymetrics/Harver claim compliance with UGESP (job analysis, concurrent and predictive validation, reliability) [18], and Harver says the 2026 profiles use criterion validation on the client's own outcome data [2]. **Validity studies are not public.** The independent auditors saw only a confidential presentation and urged pymetrics "at a minimum… to make these results public". They also wrote that "drawing a direct line from laboratory experiments to real-world job performance is challenging" [12].
- **Fairness audit:** Northeastern University audited pymetrics in 2020 (Wilson et al., FAccT 2021). The audit concluded that "pymetrics passed the audit" on the four-fifths rule [12]. Limits of that audit:
  - pymetrics paid **$104,465** through a grant [13].
  - The audit covered adverse impact only. It did **not** check whether the games measure what they claim, whether they predict performance, or bias against intersectional groups [12][13].
  - Brookings called the audit more thorough than HireVue's but noted it "did not disclose specific bias statistics of finalized models" [14].
  - pymetrics open-sourced its bias-testing tool, Audit-AI [12][14].
- **Criticism:**
  - Manish Raghavan (Cornell): "The research literature is not comprehensive enough to tell us that every game is going to work in every situation" [15].
  - Truffle, a competing vendor (so not neutral): "Lab constructs aren't job skills"; models trained on incumbents can absorb irrelevant traits; candidates "can't… contest a result they never see" [30].
  - Harver's own cognitive-test page admits cognitive tests show racial differences "3 to 5 times larger" than other predictors. This matters now that 4 cognitive games are bundled in [21].
- **Norm base:** the legacy database held gameplay from more than 2M users [12]. Harver now claims more than 100M assessments, though this appears to cover all Harver products [1].

![The nine trait families](assets/harver/trait-grid.png)
*The nine behavioural trait families on Harver's page [1].*

## What the candidate gets back
- **A personal trait report, immediately.** This is pymetrics' signature promise and its strongest differentiator in candidate experience. On the archived pymetrics site:
  - "100% receive personal feedback", contrasted with an "industry standard" where "45% of candidates never hear back"
  - "I was not left with nothing. I got to know more about myself."
  - the profile "reveals your most unique cognitive, social, and emotional attributes, and how these behaviors translate at work" [16]

  Harver today: "every job seeker receives immediate results and feedback" [1].
- **Report format** (seen in Harver's product image): each trait is a **two-pole scale where neither end is "bad"**. One example is **Attention: "Biased towards action ↔ Methodical"**. Each trait then has:
  - **Definition:** "Approach to managing incoming information and distractions"
  - **Your Results:** "you are biased towards action. You are not flustered by mistakes, are quick to react…"
  - **Strengths**
  - **How to Maximize Your Strengths:** reflective bullet points [1]

  A prep site describes each trait as having a definition, an explanation of how the candidate's play relates to it, its relevance at work, and suggestions [27].
- **What they don't get:**
  - their fit band or whether they advanced; the report "cannot tell you whether BCG will advance your application" [28][24]
  - how they compare with others
  - any explanation of what each game measured; in 2026 the trait is revealed only after each game [2]
- **Portability:** results can be reused for other employers on the platform for 330 days [19e].

![Development report showing a bipolar Attention trait](assets/harver/development-report-attention.png)
*Report UI in Harver's internal-mobility section: "Detailed behavioral attributes → Attention: Biased towards action ▢▢■▢▢ Methodical", followed by Definition, Your Results, Strengths and How to Maximize Your Strengths [1].*

## Clients and case studies
- **Named in Harver's or pymetrics' own materials:**
  - **Sage:** Sarah Jackson, VP Global Talent Acquisition, uses it for early-careers programmes worldwide [1].
  - **Chalhoub Group:** Damian Brown, VP Talent [1].
  - **AB InBev:** uses both Harver and pymetrics [6].
  - **Booking.com, Peloton, Valvoline, McDonald's:** named as Harver customers in the 2022 acquisition release; product use not specified [6].
- **Press-reported:** Unilever, Accenture and McDonald's used pymetrics. Fortune, citing pymetrics' website, reported that Unilever assessed "more than 280,000 applications in 68 countries" and cut hiring time by 75% [15]. These are vendor-sourced figures.
- **Prep-site lists (unverified):** BCG, used in selected offices before first-round interviews [28]; JP Morgan, PwC, Accenture, Bain, Unilever, Kraft Heinz, Colgate-Palmolive and others [27].
- **Harver case studies,** where the product used is mostly not named and none is pymetrics-specific [23]:
  - Paramount Advertising: "+254% workforce ethnic diversity, −56% attrition"
  - Albert Heijn: "40% faster" hiring
  - ADT: "triple recruiter output"
  - an unnamed BPO: "+585% recruiter efficiency"
  - GardaWorld and HEMA

## Look, feel and tone
- **Games:** minimal, clinical and lab-like. They use white screens, flat buttons (purple in the legacy UI, Harver teal in the 2026 UI), dollar amounts as the only stakes, anonymous partners shown as IDs ("fd1557", "tu7643"), fixation crosses and progress counters ("15/39", "1/4"). There is no narrative, no characters, no art direction and no sound in what we saw. It feels like a cognitive-psychology experiment with a clean skin, not a game. The 2026 version adds customer branding (logo, colours, buttons) and a mobile layout [2].
- **Marketing copy:** corporate and science-forward: "neuroscience-based", "potential, not pedigree", "fairness-first", "blind audition", and now "resists AI coaching" [1][2][16]. The site uses serif headlines, stock photos of diverse office workers and teal CTAs.
- **Candidate tone:** reassuring and low-stakes: "There's no right or wrong way… The more you are your authentic self, the better we can match you" [16].
- **Candidate sentiment:**
  - Vendor claims: 95% "report a great experience" [16]; Harver claims a 4.32/5 average candidate rating across its platform [22].
  - The archived pymetrics testimonials were attributed to placeholder names ("John Doe 1–7, Marketing at Agency"), which weakens them [16].
  - Independent signals are weaker. The pymetrics iOS app has **1.7/5 from 19 ratings**, with reviews titled "App doesn't work", "Scam" and "Fake app" that mention tech failures and privacy suspicion [31].
  - Prep sites and competitors stress that candidates "have no idea how you did" [30].
- **How "gamey" it feels:** lightly. The appeal is novelty and the absence of right answers, not fun. A large prep industry has grown around it, with recreations, strategy guides and YouTube walkthroughs [24][25][32], which shows candidates experience it as a test to be gamed.

![Harver product page on mobile](assets/harver/hero-mobile.png)
*Mobile view of the product page (iPhone 13 viewport) [1].*

## Takeaways for Tynel
- **Steal the balloon, but cut it to one construct and about 90 seconds.** pymetrics needs 39 balloons, 3 colours and about 4 minutes because it measures risk *and* learning at once [25]. For "risk after a mistake", Tynel can use one colour and 12–15 balloons with a **scripted early pop**, then measure pumps on the next balloons against the pre-loss baseline. That within-person change needs no norm group to interpret. Harver's own hero image freezes exactly that moment (PREV $0.00 on balloon 15) [1].
- **Copy the report pattern of two neutral poles.** Harver's "Biased towards action ↔ Methodical", followed by Definition, Your result, Strengths and How to use them, is the best part of the product. Every result reads as a strength, which disarms a sceptical user. Tynel should go further than Harver's static PDF: Thomas should explain the result in the user's own career context and tie it back to the first chat.
- **Don't inherit their stakes model.** The 98% completion rate comes from applicants whose job depends on finishing [1]. A doubtful Tynel user has no such stake. The payoff has to be promised up front and delivered within 3 minutes, not after 25. Also hide the construct during play and reveal it afterwards, as Harver now does [2]: it keeps behaviour honest and creates a reveal moment.
- **Design for touch from day one.** Harver only became fully responsive in Dec 2026 [2]. The legacy product excluded tablets and had to rescale data because web and app play produced different behaviour [12][19c]. Tynel should log the device and tap latency and avoid fast-reaction mechanics that depend on hardware. Pump/Collect taps and "tap repeatedly to fill" effort bars, which Harver's mobile Easy-or-Hard uses, translate well.
- **Choose stakes that fit Brazil and careers.** pymetrics uses abstract US dollars. Tynel could use R$ or a "growth" currency that maps to the safety-vs-growth trade-off the user just discussed with Thomas. That makes the reading feel relevant ("you banked early after the first pop, the same pattern you described about your last job change").
- **Be more transparent than Harver.** Validity data is confidential, the audit covered only adverse impact, the auditor was paid by pymetrics, and App Store reviewers call it a "scam" [12][13][31]. For a doubtful user, say in one line what is being observed and why, get LGPD-grade consent, and avoid overclaiming "neuroscience".
- **The gap they leave open is that the person owns the result.** pymetrics/Harver is built for employers: the candidate is screened, never sees their fit, and gets a generic trait sheet. A candidate-owned, coach-interpreted behavioural signal that feeds career advice is the part nobody in this category serves. Brazilian Portuguese existed in the legacy product, but we found no Brazilian norms or clients [19c].

## Sources
1. Harver: pymetrics for Game-Based Assessments: https://harver.com/gamified-assessments/
2. Harver: "Introducing Harver Game-Based Assessments, powered by pymetrics" (product update, 8 Dec 2026): https://harver.com/resources/product-updates/game-based-assessments/
3. Harver: About us: https://harver.com/about-us/
4. Harver press release: new CEO Sean Barry (15 Jul 2025): https://harver.com/press/harver-appoints-new-ceo-strengthens-executive-team-to-help-customers-shape-the-future-of-hiring/
5. Harver press releases (Symphony Talent acquisition 17 Sep 2026; Workday certified integration 7 Nov 2024): https://harver.com/newsroom/press-releases/ and https://harver.com/press/harver-acquires-symphony-talent/
6. PR Newswire: "Harver Acquires pymetrics…" (11 Aug 2022): https://prnewswire.com/news-releases/harver-acquires-pymetrics-further-enhancing-talent-decision-capabilities-across-the-employee-lifecycle-301603823.html (also https://harver.com/blog/harver-acquires-pymetrics-ceo-blog/)
7. Harver CEO blog on the pymetrics acquisition: https://harver.com/blog/harver-acquires-pymetrics-ceo-blog/
8. Dallas Innovates: "Dallas Digital Hiring Provider Outmatch Rebrands as Harver" (Nov 2021): https://dallasinnovates.com/dallas-digital-hiring-provider-outmatch-rebrands-as-harver/
9. PrivSource / Camden Partners: Outmatch acquires Harver (May 2021): https://www.privsource.com/acquisitions/deal/outmatch-acquires-amsterdam-based-harver-to-create-high-volume-hiring-leader-ane_WNSY9n and https://camdenpartners.com/news/outmatch-and-harver-join-forces-to-create-the-worlds-leading-high-volume-hiring-solution
10. ETS Investments: Harver portfolio page: https://www.ets.org/harver.html
11. General Atlantic: pymetrics $40M Series B (Sep 2018): https://generalatlantic.com/?p=3293 (also https://venturebeat.com/ai/pymetrics-raises-40-million-for-ai-powered-job-recruitment/)
12. Wilson, Ghosh, Jiang, Mislove, Baker, Szary, Trindel, Polli: "Building and Auditing Fair Algorithms: A Case Study in Candidate Screening", ACM FAccT 2021: https://www.ccs.neu.edu/home/amislove/publications/Pymetrics-FAccT.pdf (DOI https://doi.org/10.1145/3442188.3445928)
13. MIT Technology Review: "Auditors are testing hiring algorithms for bias, but big questions remain" (Feb 2021): https://www.technologyreview.com/2021/02/11/1017955/auditors-testing-ai-hiring-algorithms-bias-big-questions-remain/
14. Brookings: "Auditing employment algorithms for discrimination": https://brookings.edu/articles/auditing-employment-algorithms-for-discrimination/
15. Fortune: "AI bias, hiring, recruitment tools replace resumes" (Dec 2019): https://www.fortune.com/2019/12/27/ai-bias-hiring-recruitment-tools-replace-resumes
16. pymetrics.ai, Candidates page (archived 2022): https://web.archive.org/web/2022/https://www.pymetrics.ai/candidates
17. pymetrics.ai, Assessments page (archived Dec 2022): https://web.archive.org/web/20221205003645/https://www.pymetrics.ai/assessments
18. pymetrics.ai, Science page (archived 2022): https://web.archive.org/web/2022/https://www.pymetrics.ai/science
19. pymetrics candidate help centre (archived Nov 2022), category: https://web.archive.org/web/2022/https://pymetrics.zendesk.com/hc/en-us/categories/201301286-Assessment-Candidates
    - a. Duration: https://web.archive.org/web/20221129234056/https://pymetrics.zendesk.com/hc/en-us/articles/209468786-How-long-does-the-full-set-of-required-games-take-
    - b. Preparing and preview: https://web.archive.org/web/20221129234056/https://pymetrics.zendesk.com/hc/en-us/articles/209468866-How-can-I-prepare-to-take-the-games-Can-I-preview-the-games-
    - c. Devices and languages: https://web.archive.org/web/20221129234056/https://pymetrics.zendesk.com/hc/en-us/articles/210744846-What-devices-browsers-are-the-games-available-on- and https://web.archive.org/web/20221129234056/https://pymetrics.zendesk.com/hc/en-us/articles/211083363-What-languages-are-the-games-available-in-
    - d. Pausing: https://web.archive.org/web/20221129234056/https://pymetrics.zendesk.com/hc/en-us/articles/211083423-Can-I-pause-a-game-while-playing-
    - e. Replay / 330 days: https://web.archive.org/web/20221129234056/https://pymetrics.zendesk.com/hc/en-us/articles/360020596011-I-ve-previously-completed-the-games-can-I-play-again-
    - g. Accommodations: https://web.archive.org/web/20221129234056/https://pymetrics.zendesk.com/hc/en-us/articles/360028437591-What-gameplay-accommodations-do-you-provide-
20. Harver: Assessments overview: https://harver.com/assessments/
21. Harver: Cognitive ability testing: https://harver.com/assessments/cognitive-ability-testing/
22. Harver: Candidate experience: https://harver.com/why-harver/candidate-experience/
23. Harver: Resources / case studies: https://harver.com/resources/
24. JobTestPrep: Free pymetrics games practice and guide (game mechanics and practice screenshots): https://www.jobtestprep.com/free-pymetrics-games
25. JobTestPrep: The pymetrics Balloon Game, strategy and guide: https://jobtestprep.com/pymetrics-balloon-game
26. JobTestPrep UK: pymetrics games (Harver) guide: https://www.jobtestprep.co.uk/pymetrics-games
27. Psychometric Success: The pymetrics Game Assessment: https://psychometric-success.com/aptitude-tests/test-types/pymetrics
28. CaseBasix: BCG pymetrics test guide: https://www.casebasix.com/pages/bcg-pymetrics-test-ultimate-guide
29. Intervyo: What is a good pymetrics score?: https://www.intervyo.co.uk/answers/pymetrics/what-is-a-good-pymetrics-score
30. Truffle (competitor) blog: pymetrics test: https://hiretruffle.com/blog/pymetrics-test
31. Apple App Store: pymetrics app: https://apps.apple.com/ae/app/pymetrics/id1002728475
32. YouTube (JobTestPrep): "Pymetrics Games Assessment – Complete Guide [2026]": https://www.youtube.com/watch?v=GpLYe662PfY
33. JobTestPrep: Harver assessment guide (non-pymetrics Harver modules): https://www.jobtestprep.com/harver-assessment
34. Lejuez et al. (2002), "Evaluation of a behavioral measure of risk taking: the Balloon Analogue Risk Task (BART)", *J. Exp. Psychol.: Applied* 8(2): https://doi.org/10.1037/1076-898X.8.2.75
