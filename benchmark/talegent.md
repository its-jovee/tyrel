# Talegent — Gamify Suite
> Talegent is a small, founder-led assessment vendor in Australia and New Zealand. Gamify is its branded, game-skinned set of four cognitive tests (Immersify, Logify, Verbify, Numerify), sold to employers as a high-completion first screen, mostly for graduate hiring.

![Gamify Suite product page hero, with Immersify shown on a phone](assets/talegent/01-gamify-hero.png)
*talegent.com/gamify-suite, desktop, captured Dec 2026 [1]*

| | |
|---|---|
| Website | https://talegent.com (product page: /gamify-suite) [1] |
| HQ / founded | Founded 2011 [19][20]. The contact page lists **Auckland, NZ as "Corporate Headquarters"** and also says the company is headquartered in Sydney and Auckland. LinkedIn lists Sydney [14][19]. Other offices: Brisbane (via partner Davidson HR), Manila, Kuala Lumpur, Jakarta and Ho Chi Minh City [3][14] |
| Ownership / funding | Private and founder-led. John Austin is listed as Founder & CEO and Jamie McEwan as Chief Science Officer [13]. I found no acquisition, merger or outside funding in public sources. The portfolio says it was "founded by long-time industry veterans" [3] |
| Size (employees) | LinkedIn says 11–50, with about 28 linked profiles [19]. The team page names 13 people [13] |
| Category | Pre-hire psychometric assessment platform ("PATH": personality, cognitive, values, skills, SJT, psychomotor, video interview). Gamify is its gamified cognitive module [1][3] |
| Primary buyer | Corporate HR and talent acquisition, mainly **high-volume graduate programmes**, especially in professional services. The wider platform also covers contact centres, rail and safety roles [3][12] |
| Pricing model | Not public. Sold through demo requests and quotes. Gamify claims "no upfront build fees" [3]. Some reports come only "under some pricing packages" [3]. No list price on SourceForge or the PageUp marketplace [20][21] |
| Languages / Brazil presence | Claims "25 countries in 15 languages" [3]. Its listed presence is AU, NZ, ID, MY, PH, PL, LK, UK and VN, with **no Brazil or Latin America presence** [3]. The Gamify demo is English only. Portuguese (BR) appears only as a *language skills test* in the catalogue [3] |

## What they do
Talegent sells a library of 300+ assessments under one platform called PATH. It claims integrations with 20+ ATS vendors [3]. **Gamify Suite** is its game-based layer. Its own pitch is: "excite, engage and hire candidates – understanding their quality whilst driving high completion rates… whilst measuring highly predictive cognitive capability" [1].

The suite measures four abilities, all cognitive [1][3]:
- **Immersify:** learning agility
- **Logify:** logical reasoning
- **Verbify:** verbal reasoning
- **Numerify:** numerical reasoning

Nothing in Gamify measures personality, motivation or risk style. Talegent's own blog says gamified tests don't cover social or emotional skills and should be paired with personality and values tools [11].

The product started as a custom build for **Deloitte Australia's 2016 graduate intake**, billed as "the first business in Australia to introduce a fully customised, interactive assessment" [22][23]. It was later productised as Immersify plus three more games. The demo video dates from Oct 2020 [2]. The product-page assets sit in a "Talegent_August2023" folder, and the copy was unchanged in the 2026 portfolio [1][3].

## How it works
**Where it sits in the funnel.** Gamify is the "Engage" step of Talegent's 4-in-1 Graduate Solution [12]:
1. **Attract:** branding video
2. **Engage:** Gamify
3. **Screen:** video interview
4. **Select:** digital assessment centre

In the Deloitte case, every applicant took it as the first screen [10][22]. The whitepaper describes the client's aim as "a meaningful initial screen of job candidates" that also supports the employer brand [6].

**Recruiter flow**
1. Talegent configures the games with the employer's brand (logo, colours, background photos). It can also build custom scenarios "directly relevant to your business", such as a "virtual day-on-the-job" for a professional services firm [3].
2. An ATS orders the assessment. In the PageUp integration [21]:
   - PageUp sends an order with the candidate's email to Talegent.
   - Talegent returns a unique assessment URL.
   - PageUp emails that link to the candidate.
   - When the candidate finishes, Talegent records the results and sends them back to PageUp.
3. Talegent also lists Workday, SAP SuccessFactors, SmartRecruiters, Greenhouse, JobAdder, Teamtailor, Livehire, Scout Talent, BigRedSky, Springboard, PeopleScout, CVMail and Expr3ss [16].
4. Recruiters view results in the Talegent results portal (results.talegent.com) [1]. PATH offers "Cognitive & Competency" and "Hiring Manager" reports that compare up to 10 candidates [3]. Talegent does not say how Gamify scores show up in these reports.

**Candidate flow (from the official demo video [2])**
1. The candidate opens the branded link. A header shows "Path Assessment" and the candidate's name, with a progress bar.
2. A **zig-zag level map** follows, with PLAY nodes that light up green as they are completed.
3. Before each game, a welcome or tutorial modal shows the time limit and item type. In Verbify, "the first four questions are for practice only".
4. The candidate plays timed levels and gets instant feedback after each one ("Nailed it!", "Well done!").
5. Optional **Secret Stash** pop-ups carry employer content and say "This is optional and does not affect your score".
6. A colour-blind toggle and a helpdesk phone number sit in the footer throughout.

![Talegent product page on an iPhone 13 viewport. The marketing site is responsive, but the game mockup is a landscape phone render](assets/talegent/03-gamify-mobile.png)
*talegent.com/gamify-suite, iPhone 13 viewport, Dec 2026 [1]*

## The games

### Immersify: learning agility (the flagship and the only one built around behaviour)
**Story wrapper.** The candidate gets an email from the "CEO":

> "Hi Jerry! Thanks for coming in to work on a couple of projects… (But if you don't have the next 30-45 minutes clear, you'll want to come back when you do.) You have been chosen to head up the internal team putting together a new report for the Board of Directors. We need you to understand what contribution each team member can make, and consequently organise the team." [2]

Then a chat message arrives from the "Head of Technology". A dock offers email, chat, video, phone and replay icons, which simulates workplace channels. Deloitte's version opened with an intro video from a real graduate employee, followed by emails and instant messages from Deloitte "co-workers" [10][22].

![Immersify opens with a briefing email from the "CEO"](assets/talegent/06-immersify-briefing-email.jpg)
*Frame from Talegent's "Gamify Suite" demo video, about 0:21 [2]*

**Mechanic in plain words.** I inferred this from the demo and the whitepaper. Talegent doesn't publish a rules sheet.
- Each colleague (avatar) is a hidden **"operator"** that changes a quarterly report in one specific way.
- The top lane works as a sandbox. You drop a colleague between two report states and see what they do.
- The bottom lane is a chain from a starting report to a **target report**, with empty slots. You fill the slots with the right colleagues in the right order.
- More avatars unlock as you go (the locked circles in the top bar).
- Each puzzle has a short countdown (0:55 down to 0:32 in the demo) and counters for experiments and attempts.
- The whitepaper describes it as "a dynamic logical reasoning game which required candidates to manipulate graphic elements to produce a defined desired outcome… candidates [can] experiment in applying certain operators to observe the outcome produced, to learn how to apply them" [6].

![Immersify board: colleagues on top, sandbox lane, then the chain to fill, with countdown and counters](assets/talegent/07-immersify-board.jpg)
*Frame from the demo video, about 0:31 [2]*

**What is logged and how it becomes a trait** [3][6]:
- Each operator placement, and whether the candidate **experimented with that operator before placing it**.
- The number of trials per operator, correctness across attempts, and time.
- Learning agility is the *speed* at which a candidate's chance of placing an operator correctly rises with experience. Talegent fits a "Dynamic IRT" model that adds a learning term γ = τ·e^(−λη):
  - τ is how uncertain the operator starts out.
  - η is the number of trials the candidate has had.
  - **λ is the candidate's learning rate, reported as learning agility.**
- Logical-reasoning ability (θ) is estimated alongside it.

![Talegent's whitepaper: learning curves differ by candidate, modelled with a decay term (λ = learning agility)](assets/talegent/14-whitepaper-learning-agility-dynamic-irt.png)
*Talegent Gamify whitepaper "Assessment is No Game… Or Can It Be?", p.5 [6]*

**Anti-faking check.** The system "look[s] at any operators that are placed without any experimentation" and works out the chance of placing them correctly at random. For example, placing an operator correctly "when they have 6 choices, without experimentation" gets flagged, but placing the last remaining one does not. Flags are combined across scenarios to spot candidates who came in with prior knowledge [3].

![Product portfolio page: Immersify screens, the learning agility definition and the "consistency check"](assets/talegent/13-portfolio-immersify-consistency-check.png)
*Talegent Product Portfolio 2026, p.47 [3]*

**What the candidate sees after each puzzle:** a "Nailed it!" card with four numbers: **Time, Experimentation, Attempts remaining, Correct placements** [2]. This is the only per-candidate feedback shown anywhere in Gamify.

![The "Nailed it!" card shows the candidate their own experimentation count](assets/talegent/08-immersify-feedback-nailed-it.jpg)
*Frame from the demo video, about 0:37 [2]*

The marketing mockup also overlays **Likert personality statements** ("I often look for ways to introduce variety into my life", "Rules make work better", "I can usually handle stress in my life without a problem"). This suggests the immersive wrapper can host PATH questionnaire items between puzzles. Talegent doesn't document this [1].

![Immersify marketing mockup: chat-based onboarding, report chain and interleaved Likert items](assets/talegent/04-immersify-ui-mockup.png)
*Product image from talegent.com/gamify-suite [1]*

- **Duration:**
  - The whitepaper calls the Deloitte-type game "a short 10-minute reasoning assessment" [6].
  - The in-game email asks for 30–45 minutes, probably for the whole session [2].
  - No official per-game duration is published.
- **Device:** The product image shows Immersify on an iPhone in **landscape**, with 8 avatars and 7 report cards on screen [1]. The suite claims "Multi-device Capability – phones, tablets, laptops" [1]. The demo is recorded on desktop [2].

![Immersify rendered on a phone (landscape)](assets/talegent/05-immersify-on-phone.png)
*Product image from talegent.com/gamify-suite [1]*

### Logify: logical reasoning
- **Mechanic:** a grid puzzle. You drag **arrow tiles** and "effect" tiles from an inventory onto a board so that a line runs from the start node to the exit, then press **GO!** The tiles are shapes: square, circle, leaf, triangle, bar, plus, star and checker. In-game tips say "[dragging an arrow onto the] board will change the direction of the line" and "To solve the level, you must make sure the line passes through all the waypoints" [2]. A prep site advises planning the route before moving tiles [25].
- **Measures:** logic and problem solving, "working with strategic ideas and intangible concepts" [1].
- **Telemetry:** not documented beyond success, time and the "computer adaptive testing" claim for the suite [1].
- **Duration:** in the demo, each level counts down from about 5:00 ("TIME REMAINING: 4:45") [2].

![Logify: route a line through waypoints with arrow and effect tiles](assets/talegent/09-logify-ui.png)
*Product image from talegent.com/gamify-suite [1]*

![Logify section of the product page](assets/talegent/02-gamify-logify-section.png)
*talegent.com/gamify-suite, desktop, Dec 2026 [1]*

### Verbify: verbal reasoning
- **Mechanic:** standard verbal items with drag-and-drop interactions, set in a workplace context. Examples:
  - "Designing our phones": read a brief about phone add-ons, then drag the right option onto a phone.
  - Analogies answered by **dragging a connector** ("Car is to road as train is to ___").
  - A conference timetable.
  - "Your pack of dogs → drag the correct item onto the bottom square (Most Food)".

  A prep site also lists passage reading and sentence gaps [25].
- **Rules shown:** "questions may be in sets of four or standalone… the first four questions are for practice only… Make sure you are in a quiet room… Pen and paper can also be used." The demo timer starts at 60:00 [2].
- **Measures:** understanding written arguments and making accurate decisions from them [1].

![Verbify: drag-to-answer verbal items in work contexts](assets/talegent/10-verbify-ui.png)
*Product image from talegent.com/gamify-suite [1]*

### Numerify: numerical reasoning
- **Mechanic:** interactive charts and tables. Candidates:
  - click pie slices ("Your answer should have TWO sections selected"),
  - drag bars to correct a budget graph,
  - re-order quarters by sales,
  - drag values into table cells,
  - use a **slider** to estimate a value from a scatter trend.

  In the demo, the tutorial card reads "Time Limit: 60 mins" [1][2].
- **Measures:** decisions from tables, figures and graphs [1].

![Numerify: manipulate charts instead of picking A–D](assets/talegent/11-numerify-ui.png)
*Product image from talegent.com/gamify-suite [1]*

### Features across the suite
The suite lists these features [1][3]:
- Full employer branding: colour skins, logo and photo backgrounds.
- Candidate "Pro-tips".
- Colour-blind mode.
- Computer adaptive testing.
- "Machine-Learning to identify cheating".
- **Secret Stash**: optional employer messages hidden along the map, only in Verbify, Logify and Numerify, and only on "configured platforms".

![Level map with a Secret Stash pop-up ("optional and does not affect your score") and the colour-blind toggle at bottom right](assets/talegent/12-game-map-secret-stash.jpg)
*Frame from the demo video, about 1:47 [2]*

## Science and validity
All the evidence comes from Talegent or its clients. **I found no independent or peer-reviewed study of Gamify.**

- **Gamify whitepaper** [6]. The footer says "Graduate Employer's Whitepaper 2018"; the portfolio cites it as "Gamify Whitepaper 2016". It covers one logical-reasoning game run by "a world-leading Australian professional services firm":
  - **12,558 completions.**
  - Talegent claims **dropout of 1.18% vs 13.92%** in a "matched" traditional graduate campaign that shared 31.17% of its candidates.
  - 61 people who had dropped out of the traditional test were sent the game, and 98.4% finished it.
  - **Convergent correlations:** 0.42 with numeric and 0.41 with logical reasoning, but only 0.11 with verbal. The sample size for these correlations isn't given.
  - **Reliability 0.78**, estimated from IRT standard errors, for a "short 10-minute" test.
  - **No link to job performance:** it "was administered too recently to be able to relate test scores to eventual on-the-job performance."
- **Learning agility claims.**
  - Talegent calls Immersify "the only available assessment that directly measures Learning Agility" [3]. That is a marketing claim.
  - Deloitte said learning agility emerged by accident ("We designed the test to assess certain logic-based cognitive competencies. But it actually assesses more than that") and that it was "in the process of validating learning agility's predictive accuracy" [10]. I found no published follow-up.
- **Things that weaken the whitepaper.**
  - Its "aggregate" learning curve (p.4) is identical to the "High" learner curve (p.5), so the charts look illustrative rather than raw data.
  - The IRT formulas as printed contain errors.
  - The dropout comparison is between different campaigns, not a controlled test [6].
- **Portfolio validation stats** for "two of the world's largest… professional service companies" (10k+ graduates each). Graduates who passed were "4x as likely to have exceptional Learning Agility and Problem Solving", and high Critical Reasoning scorers were "2.5x more likely to have exceptional critical thinking ability". No sample sizes or method are given [3].
- **Older graduate validation (Feb 2014, PATH, not Gamify):** Spearman correlations on samples of **n ≈ 13–26** [8]. This shows the scale of Talegent's criterion studies.
- **E-book claims:** "90% found the experience fun" and "90% found it easy to use". No sample size is given [7].
- **Candidate pushback**, as reported by Deloitte: a "relative few students… criticized it for being a memory test, which it is not, or too hard a test, which it could be for some" [10].

## What the candidate gets back
- **During play:** per-puzzle result cards ("Nailed it!", showing time, *experimentation count*, attempts left and correct placements) and "Well done!" modals [2].
- **Employer content:** brand storytelling through the intro video, the job-preview narrative and Secret Stash messages [1][12][22]. Deloitte said the assessment "offers insights for them into what it [is like to work at Deloitte]" [22].
- **After the assessment:** nothing documented for Gamify.
  - Results go to the employer and its ATS [21].
  - Talegent has a PATH **Candidate Feedback Report** ("constructive feedback… whether they get the job or not") and a "Delivering Feedback" script for HR. Both list *PATH Personality and/or PATH Cognitive* as requirements, and it isn't stated whether Gamify scores feed them [3].
  - An optional end-of-assessment candidate survey exists, but it collects data *for the employer* [3].

**Net: the candidate learns their score on a puzzle, not anything about themselves.**

## Clients and case studies
- **Deloitte Australia (2016), the reference case.**
  - Co-built with Talegent in **3 months**, with design work by Sydney multimedia studio One Fat Sheep [10][22].
  - All applicants to the graduate programme took it (opened 17 Feb 2016) [23].
  - Deloitte reported dropout of "only a percentage point or two", that it "went viral" among students, and award nominations [10].
  - Quoted: Tanyth Lloyd (National Talent Acquisition & Mobility Director) and Gemma Hudson (National Graduate Talent Acquisition Manager) [10][22].
  - A Deloitte quote still appears on the 2026 Gamify page: "Talegent has really brought this idea to life… identifying the job-relevant competencies that are tested via a gamified experience" [3].
- **Graduate Solution testimonials** (Gamify not named specifically): Grant Thornton and Baker Tilly International [3].
- **Talegent-wide logos on the homepage** (not Gamify-specific): Accenture, Air New Zealand, Coca-Cola, Deloitte, Department of Corrections NZ, Expedia Group, Fonterra, Heineken, Summerset, WSP [17].
- **Third-party prep site claims** (unverified): Deloitte, Accenture, Expedia Group, Grant Thornton, GrainCorp, Air New Zealand, Coca-Cola, Union Bank and Commonwealth Bank use Talegent assessments. It doesn't say which products [25].
- **Hint check:** I found no Australian retailer, bank or other public case that ties a named bank to Gamify. The other case studies in the portfolio (an Australasian insurer's contact centre, rail) use PATH, not Gamify [3].

## Look, feel and tone
- **Marketing layer:**
  - Loud **yellow, navy and mint green**, with game-controller and "cartridge" icons for each game.
  - The slogan "Excite, Engage & Hire".
  - Arcade cues such as "PLAY" buttons and map pins [1][2].
- **In-product:**
  - Deep navy panels over **blurred office or crowd photos**.
  - Flat corporate avatar illustrations and mint-green success states.
  - A "Path Assessment" header, progress bar and zig-zag level map.
  - Copy such as "Nailed it!", "Well done!" and "GO!" [2].
  - Branding swaps the palette, for example a green "ABC Technology" skin, and colour-blind mode switches to greyscale [2].
- **Tone:** an exam wearing a game costume. Countdown timers sit on every screen (60:00 for a section, ~5:00 per Logify level, ~1:00 per Immersify puzzle). The language is "Time remaining" and "Attempts remaining", and the rules say "quiet room… pen and paper" [2]. The UI is dense and desktop-first, and the phone render is landscape with small targets [1].
- **Age:** the visual style and assets date from 2016–2020 and haven't visibly changed since [1][2][3].

## Takeaways for Tynel
- **Borrow the core idea: score *how* someone learns, not whether they got it right.** Immersify's real innovation is logging each micro-decision with its context: did they probe before committing, how many trials did it take to master each element, and how fast did uncertainty shrink (λ)? That maps directly onto Tynel constructs such as "what they do first when nobody says where to start" or "how much risk after a mistake". Use one simple scenario with many small, logged choices, and get the trait from the *pattern*, not from a final score.
- **Hidden-rules elements are a cheap engine for behaviour.** Colleagues who each do one unknown thing force a choice: test or commit, explore wide or go deep. That is exactly the explore-vs-exploit behaviour Tynel wants to see. Talegent only uses it to measure learning speed. Tynel could read *style* instead (prober vs committer, breadth vs depth, recovery after a wrong placement), where there's no obviously "correct" way to play.
- **Avoid their "right answer" framing, or the doubtful user will game it.** Talegent's anti-cheat flags correct moves made *without* experimenting, which only works because the game has right answers. For a style construct, make the outcomes equally fine so the user has no reason to fake. Say so up front ("there's no good or bad way to play").
- **Their result screen is the gap to exploit.** Showing "Experimentation: 18" is a good instinct (reflecting behaviour back), but it's a raw stat with no meaning, and the real result goes to the employer's ATS. Tynel's user *is* the customer. End with one plain-language sentence about them, evidence from their own moves ("you tested 3 options before your first bet"), and a hook into Thomas's next chat.
- **Cut everything that makes it feel like an exam.** That means 30–45 minutes, four games, visible countdowns, "attempts remaining", "quiet room, pen and paper". For a user who didn't ask for a game, aim for about 3 minutes, one scene, no visible timer (or a soft one), and no failure state.
- **The narrative frame is worth copying, with local details.** A "first day at work, here's your team" email turned an abstract reasoning puzzle into something relatable at almost no cost. Tynel can use a Brazilian work scene in PT-BR: a new role, a kickoff with no instructions, or a choice between a safe project and a growth stretch. Talegent has no presence or localisation there.
- **Design portrait-first; their mobile story is weak.** Immersify on a phone is landscape, with about 15 tappable objects, plus drag-and-drop and dense charts. Tynel should keep 3–5 large, thumb-reachable objects in portrait and use taps rather than precise drags.
- **Don't import their engagement numbers as a benchmark.** The "1% vs 14% dropout" comes from graduates who *had* to finish to get a job, compared across non-equivalent campaigns. Tynel's optional, sceptical users are a different baseline. Track completion, and whether the reading feels "true" to the user, from day one.

## Sources
1. Talegent — Gamify Suite product page: https://talegent.com/gamify-suite
2. Talegent — "Gamify Suite" demo video (YouTube, 12 Oct 2020, 2:36): https://www.youtube.com/watch?v=g9XZ0CYqx-0
3. Talegent — Product Portfolio 2026 (PDF; Gamify pp.45–48, PATH reports pp.20–32, graduate pp.81–83, offices p.116): https://www.talegent.com/hubfs/Product%20Portfolio%202026%20Interactive.pdf
4. Talegent — International Product Portfolio 2024 (PDF; same Gamify pages): https://www.talegent.com/hubfs/International%20Product%20Portfolio%202024.pdf
5. Talegent — Product Portfolio flipbook (May 2023), Gamify page: https://talegent.com/hubfs/flipbook/inc/html/46.html
6. Talegent — Gamify whitepaper "Assessment is No Game… Or Can It Be? Evaluating Gamified Assessment for Measuring Cognitive Ability": https://3855571.fs1.hubspotusercontent-na1.net/hubfs/3855571/Talegent_August2023/pdf/Learning-Agility_Whitepaper.pdf
7. Talegent — Gamified Assessments e-book: https://3855571.fs1.hubspotusercontent-na1.net/hubfs/3855571/Talegent_August2023/pdf/Gamify-E-book-6.pdf
8. Talegent — Graduate Solution Validation Study (Feb 2014): https://3855571.fs1.hubspotusercontent-na1.net/hubfs/3855571/Talegent_August2023/pdf/Grad-Validation-Whitepaper.pdf
9. Talegent — Whitepapers & e-Books index: https://talegent.com/whitepapers
10. Talegent blog — "Innovating Game-Based Assessment at Deloitte" (interview with Gemma Hudson): https://talegent.com/blog/innovating-game-based-assessment
11. Talegent blog — "Gamified Assessments: What You Need to Know" (7 Jul 2020): https://talegent.com/blog/gamified-assessments-what-you-need-to-know
12. Talegent — Graduate Solution: https://talegent.com/graduate
13. Talegent — Team: https://talegent.com/team
14. Talegent — Contact / offices: https://talegent.com/contact
15. Talegent — About us: https://talegent.com/about-us
16. Talegent — Integration partners: https://talegent.com/integration-partners
17. Talegent — Homepage (client logos): https://talegent.com/
18. Talegent — Videos page: https://talegent.com/videos
19. LinkedIn — Talegent company page: https://www.linkedin.com/company/talegent
20. SourceForge — Talegent listing: https://www.sourceforge.net/software/product/Talegent
21. PageUp Marketplace — Talegent integration: https://pageuppeople.com/marketplace/talegent
22. Scoop NZ — "Deloitte investing in the future of recruitment" (Mar 2016): https://www.scoop.co.nz/stories/BU1603/S00189/deloitte-investing-in-the-future-of-recruitment.htm
23. Accountants Daily — "Deloitte reinvents graduate recruitment process" (1 Mar 2016): https://www.accountantsdaily.com.au/business/8935-deloitte-reinvents-graduate-recruitment-process
24. Public Accountant — "Deloitte reinvents graduate recruitment process" (2 Mar 2016): https://publicaccountant.com.au/news/deloitte-reinvents-graduate-recruitment-process/
25. GraduatesFirst — Talegent assessments (third-party prep site): https://graduatesfirst.com/talegent-assessments
26. Talegent — Results page (no case studies listed): https://talegent.com/results
