# The Talent Games — C-Factor (gamified assessment platform) + C-Factor AI

> A small Singapore/Canada-registered HR-tech company with its operations in Pakistan. It sells branded, gamified pre-screening "campaigns" (cognitive mini-games, situational-judgement scenarios, job simulations) for high-volume graduate, intern and management-trainee hiring, mostly in South and Southeast Asia, Africa and the Middle East. **It is not Brazilian.** I found no Brazilian clients, no Portuguese version and no Brazilian press coverage.

![The Talent Games homepage hero: "Unleash Future Fit Talent with Gamified Talent Solutions", with a yellow blob of diverse cartoon avatars](assets/the-talent-games/home-hero.png)

| | |
|---|---|
| Website | https://thetalentgames.com/ (product brand: **C-Factor**; practice site: championyourself.thetalent.games) |
| HQ / founded | Sources disagree. LinkedIn lists HQ as Singapore, with a second office in Karachi, Pakistan [26]. The company's own timeline and a 2021 video say it "moved our headquarters to Canada" [2][31]. Dealroom and CB Insights list Fredericton, New Brunswick [36]. Directories say it was founded in 2016 [34][26]. CEO Paul Keijzer says he founded it in 2017 with co-founder Shail Niazi, and that the first game went live about two months after the idea [17]. |
| Ownership / funding | Private. I found no disclosed funding rounds or investors (PitchBook and CB Insights pages are blocked). Keijzer is also CEO of Engage Consulting (Pakistan/UAE), an HR consultancy, and spent 18 years at Unilever before that [38][39]. |
| Size (employees) | Small. LinkedIn says 11–50 employees, with 31 profiles linked [26]. PitchBook's snippet says about 37 [37]. |
| Category | Gamified assessment (cognitive mini-games + gamified SJTs + custom job simulations). It now adds AI interview agents ("C-Factor AI"). |
| Primary buyer | HR and talent-acquisition teams at large employers running **early-career mass hiring** (interns, graduates, management trainees, cash officers, event volunteers) |
| Pricing model | Campaign or subscription. A partner listing shows an annual subscription "starting from USD 15,000 for 3-month campaign for C-Factor Standard Game" and USD 30,000 for a fully customised game [16]. The company says it launched a "pay-as-you-go model" in 2022–23 [2]. A YouTube ad (125K views) promises "create and launch your gamified tests in just 15 minutes, start your free trial" [30]. |
| Languages / Brazil presence | English. The partner listing says English and Spanish, with "adaptation to other languages" on request [16]. The HBL game was "bilingual" (languages not named) [19]. **No Brazil presence found:** no PT site, no Brazilian clients, no Brazilian press, no Reclame Aqui or Glassdoor BR mentions. Portuguese-language searches return only generic Brazilian articles on gamified hiring. |

---

## What they do

The Talent Games ("TTG") sells pre-screening as a branded game. An employer runs a recruitment campaign (for example "Shell Powering Future Leaders", "HBL Cash Officer Programme" or "PTCL Climb The Summit"). TTG often runs the social-media employer-branding push that drives applications [16][21]. Every applicant then plays a series of short games and scenario modules on the **C-Factor** engine. Recruiters get a leaderboard with competency and cognitive scores, percentiles and demographic filters, and use it to shortlist for interviews [28].

Two delivery modes, per its partner listing [16]:
- **C-Factor (standard):** "a ready-to-play gamified assessment platform." The employer picks competencies from a library. TTG claims deployment in "72 hours."
- **Fully customised games:** the client's branding, storyline and competency framework, built in a few weeks. PTCL's "Climb The Summit" is an example [23].

Since 2025–26 TTG has been rebranding toward **C-Factor AI**. Recruiters paste a job description and an "AI assessment builder" combines items from "60-plus gamified assessments… covering behavioral, cognitive, and aptitude competencies" with a team of named AI interview agents [29]:
- **Ali:** a WhatsApp pre-screening survey, then a phone interview.
- **Noor:** an AI avatar that runs 20–30 minute video interviews "in your candidate's language."
- **Riya:** asynchronous video interviews.
- **Kai:** an interview co-pilot for line managers.
- **Hana** (assessment setup) and **Sami** (analytics) are separate videos on the channel [27].

The company describes itself as "the world's leading gamified talent solutions company" [1]. Its scale claims are inconsistent and keep growing:

| Claim | Where |
|---|---|
| 750k assessments | ~2022 video [27] |
| 1M assessments | 2022–23 timeline [2] |
| 2M assessments, "85+ clients" | LinkedIn [26], ~2024 video [33] |
| 3M+ assessments, 120+ countries, 150+ clients | Homepage counters, Dec 2026 [1] |
| "0.1M+" | Some page templates [1][3] |

## How it works

**Recruiter flow** (from the CEO's product tour [28], case studies [18–24] and the partner listing [16]):
1. **Set up the campaign.** Pick competencies or modules from the library (standard), or commission a custom game in the client's branding. TTG can also run Facebook and Instagram employer-branding campaigns. For PTCL this produced "over 1.3 million Facebook page likes" [23].
2. **Invite or attract candidates.** Candidates are usually invited by the employer, or apply via a campaign link [5]. Registration collects name, email, optional age, gender, country and university. Options include LinkedIn login, phone OTP and résumé upload. All of this appears in the public client code of the practice game [15].
3. **Candidates play** (see below). Optional anti-cheating controls, all visible as config switches in the practice build [15]:
   - lock the game after 3 tab switches;
   - webcam face check every 10 s, with up to 3 warnings ("Your face is not visible or you have multiple people infront of webcam");
   - a cap on the number of sessions (4);
   - link expiry.

   The partner listing also cites "facial recognition", "game auto-lock" and ISO 27001 / GDPR [16].
4. **Review results in the reporting portal.** Tabs are *Overview, Leaderboard, List, Feedback, Invite*. Keijzer: "compare his competency score, his cognitive ability score, see how he compares to others in terms of percentiles and all kinds of other demographic information… apply as many custom filters as you need" [28].
5. **Integrations:** "can be integrated with most of the applicant tracking systems" [16]. There is an SAP partner listing ("The Talent Games Inc." on the SAP HCM partner catalogue) [40]. The same partner listing, though, names "ATS Integration" as an area to improve [16].

**Candidate flow** (C-Factor, reconstructed from the public practice game "Champion Yourself" [15] and the product tour [28]):
1. Land on a branded animated screen (cartoon professionals in front of an office tower). Read the instructions and the "reasonable accommodation" note. Tick two consent boxes.
2. Short narrated intro scenes. For example: "Our gamified assessments give you a much better and detailed perspective about your personality, cognitive ability and behavior, all while you play the game."
3. Arrive at the **"C-Factor Tower"**, a hub with "a list of game modules that you would need to complete, and each module will turn green once you complete it." Floors include an aptitude floor, a mini-game floor and an SJT floor.
4. For each module: an optional tutorial ("Play Tutorial / Skip Tutorial"), then a timed game. The candidate can stop and resume "exactly where you had left."
5. An end screen with a SurveyMonkey feedback survey. In the practice version, "Your detailed assessment report will be emailed to you after the completion of the survey."

**Where it sits in the funnel:** at the very top, right after application. It replaces CV screening and written tests for programmes with tens of thousands of applicants. Interviews and assessment centres come afterwards; TTG also sells "virtual assessment centers" [1].

![Assessment page composite: recruiter report with quartiles, top strengths and development areas; a visual-novel SJT scene; the "game center" module picker](assets/the-talent-games/product-composite.jpg)

## The games

C-Factor has three families: **cognitive mini-games** (called "neuroscience-based games" in the case studies [22][24]), **gamified SJTs** (behavioural competencies, plus "culture & future fit") and **job simulations / custom games**. Item-level detail is not documented anywhere public. The mini-game mechanics and telemetry below come from inspecting the public, no-signup static files of TTG's practice game (`championyourself.thetalent.games`: `Config.json`, `DummyData.json` and each `minigames/<name>/assets/data.json` and `app.bundle.js`) [15]. That build is dated 2019–2021, so current games may differ.

All mini-games are built in **Phaser (HTML5)**. They have **portrait 1080×1920 art and swipe/tap controls**, so they were designed for phones. Each one is **timed at about 90–120 s** after a skippable tutorial. Every one reports the same shape of data back to the C-Factor shell:

`GAME_COMPLETED(normalizedScore, accuracy, analyticalData{ items:[{QID, Score 0/1, Dur}], totalCorrect, totalIncorrect, per-level counts, totalDuration })`

### Flip Flop (task switching)
- **Mechanic:** Planes fly across the screen. A button says either **MOVING** or **POINTING**. When it says MOVING, swipe in the direction the blue planes are travelling. When it says POINTING, swipe in the direction their noses point. The rule switches unpredictably.
- **Measures:** cognitive flexibility and inhibition (a task-switching or Stroop-like paradigm). The internal label in the 2019 dummy data is the generic "Sustained Attention/Updating."
- **Telemetry and scoring:** per-trial right/wrong and response time. Raw score = **10 × correct − 5 × incorrect**, clamped to [−200, 1225] and normalised to 0–1. Accuracy is reported separately.
- **Duration / device:** a 2:00 timer. Swipe on phone, arrow keys on desktop.

![Flip Flop tutorial screen (portrait): "In which direction the blue planes are moving?" with a swipe hint, a 02:00 timer and a MOVING/POINTING switch](assets/the-talent-games/flipflop-tutorial.jpg)

### Make Way (planning)
- **Mechanic:** "Navigate your spaceship through a path that leads it directly to the treasure without getting caught by space pirates." Tap grey tiles to draw a path, then press **GO**. Pirates move once you commit, and **UNDO** clears the path. There are 8 levels of increasing difficulty.
- **Measures:** planning and anticipation (a look-ahead problem).
- **Telemetry:** per-level success or failure and time taken. Normalised score out of 360.

![Make Way splash screen: arcade-style title with "Navigate the route of your ship carefully to collect the treasure without running into the pirates"](assets/the-talent-games/makeway-splash.png)

### Box Sort (divided attention)
- **Mechanic:** Coloured boxes come off a conveyor network. Tap switches on the belt to route each box to the terminal of its colour. The number of boxes keeps increasing: "you must divide your attention simultaneously."
- **Telemetry:** correct and incorrect deliveries per colour, total boxes reached, level reached. Normalised score out of 300.

![Box Sort tutorial: "The Pink box needs to go to the pink terminal" on a top-down conveyor map](assets/the-talent-games/boxsort-tutorial.png)

### Money Count (dual-task: cashier)
- **Mechanic:** "You will be performing the job of a retail store representative." Tap banknotes (50/100/500/1000) to count them. Meanwhile a customer chats ("I am planning to go to Europe for holidays next month"). You must memorise what the customer says, then answer recall questions and enter your count.
- **Measures:** divided attention and working memory under a job-like distraction.
- **Telemetry:** the true amount vs the amount the candidate entered, accuracy points, and which recall questions they got right.

### Hand 'em Right (working memory)
- **Mechanic:** Customers sit down and leave colour-coded files. You must hand each file back to the right seat ("Lets see if you can identify where they were seated!"). Rounds get bigger as you go (the code tracks levels 3–6), and "you have to identify the correct placement within 5 seconds."
- **Telemetry:** per-round correct and incorrect counts, the sequence of file attempts, the correct sequence, and time.

### Binder (attention to detail)
- **Mechanic:** Application forms flash up one by one. Swipe right to accept a correctly filled form and left to reject one that breaks a rule. Example rules: "blue ink only", "photo on blue background", "G.P.A should be above 2.8", "dates in DDMMYY".
- **Telemetry:** per-form right/wrong and response time, forms reached within 120 s. Normalised score.

![Binder instructions panel listing the form rules and "Swipe right to accept the correct form and swipe left to discard the incorrect form"](assets/the-talent-games/binder-instructions.png)

### Situational-judgement "story" modules (behavioural competencies)
- **Mechanic:** A visual-novel scene with named cartoon colleagues ("Sarah", "Shaniya") and a dialogue box. After the situation is set up, the candidate rates the response options as **most and least effective** (thumbs up / thumbs down) against a visible countdown clock [28].
- **Measures:** the practice build lists 14 competencies: Effective Communication, Agility, Character, Collaboration, Customer Focus, Develop Others, Drive for Results, Entrepreneurship, Imagination, Innovation, Investing in Itself, Perseverance, Strategic Thinking, Valuing Diversity [15]. Marketing pages add "Culture & Future Fit", "Emotional Intelligence", "Change Readiness" and "Leadership" [1].
- **What is logged:** the choice per item. The CEO frames it as "no right and wrong answers; we'll test for how the candidate analyzes the situation" [28]. But options are scored into competency percentiles, so there is in effect a keyed answer.
- This is a **self-report choice dressed as a scene**, not observed behaviour.

![SJT module: "Select the MOST Effective Answer" with five reply options to a colleague asking for help, a countdown clock, and a tablet view of a character, Sarah, introducing the day](assets/the-talent-games/sjt-game.jpg)

### Aptitude modules
- Verbal and logical items in a cartoon office: "Complete the statement", with drag-in phrases.
- A game titled **"Lights Out"** appears on the tablet mockup. Its mechanic is not public.

![Aptitude module: "Complete the statement" verbal item in a cartoon office, and a "LIGHTS OUT" game title on a tablet](assets/the-talent-games/aptitude-game.jpg)

### Job-specific simulations and custom games
- Branded, story-driven simulations of a client's role. Examples:
  - **HBL "Cash Officer Programme"** (bilingual) [19];
  - **PTCL "Climb The Summit"** [23];
  - a fully customised game for K-Electric "aligned with its values and culture" [21].
- The Money Count cashier game shows the pattern: put the target job's real micro-task under pressure.

![Job-specific simulation for HBL: "CASH OFFICER PROGRAMME" intro scene and a boardroom scene with cartoon colleagues](assets/the-talent-games/job-sim-hbl-cash-officer.jpg)

**Total duration:** not public. Each cognitive game is about 2 min. A full campaign chains several mini-games plus SJT and aptitude modules. The engine allows multiple sessions with resume (default cap of 4), so a full campaign is clearly much longer than ~3 minutes [15].

**Mobile:** the art and controls are mobile-first, and the instructions say "This game can be played on both mobile and desktop". But they also say: "for a better experience and a good ability to read and answer questions, we recommend that you play on your desktop or any bigger screen" [15]. Candidate Arena repeats the desktop recommendation [4]. The partner listing names "Device Compatibility" as an area to improve [16].

## Science and validity

- **Constructs:** a generic list of seven: "Behavioral, Cognitive, Aptitude, Leadership, Team Work, Logical Reasoning, Communication" [3]. Graduate-hiring pages add Innovative Thinking, Tech Savviness, Adaptability, Resilience and Continuous Learning [8]. The report sample shows competency-level percentile bars, for example "Drive for Results: an individual's ability to be optimistic, tenacious and persistent…", plus "Focused Attention", "Working Memory" and "Sustained Attention" [8].
- **Validation:** the Science page only claims tests are "research-validated" and that "rigorous studies underscore our commitment." It gives **no technical manual, reliability or validity coefficients, norm-group description or adverse-impact data** [3]. Marketing calls the cognitive games "neuroscience-based" [22][24], with no further detail.
- **Scoring model** (from the code): classic **accuracy-and-speed performance scoring** [15]. For each game, a raw score is bounded, normalised to 0–1, then shown as quartiles and percentiles against the campaign cohort ("Top quartile", "median", "75th percentile") [8][28]. Behavioural competencies come from SJT option choices.
- **Bias claims:** "Unbiased Algorithms", "reduced bias in hiring process" [1][12][16]. These are unsupported by published data. Recruiters can still filter by demographic fields [28].
- **Independent evidence:** thin. One IBA Karachi undergraduate thesis (2025, n=100 students and graduates who took C-Factor) found "engaging game elements played a key role in boosting candidates' motivation and involvement," while "stress levels appeared to be less influenced by the game's design" [25]. It is restricted access and unpublished.

## What the candidate gets back

It's mixed, and mostly not much:
- **Official FAQ:** "The platform does not provide results directly to candidates. The hiring company is responsible for sharing feedback." Candidate Arena: "Seeing your scores is completely the employer's discretion" [4][5].
- **Vendor marketing says otherwise.** The FAQ also promises "detailed feedback" [5]. Keijzer says each player gets a scorecard showing "how they did," how they compare and next steps [17]. Case studies list "instant candidate feedback" for Jazz and K-Electric [12][21].
- **The practice game promised a "detailed customized report"** by email "reflect[ing] your game scores as well as the description against each of the game components… areas you are good at and the areas that need improvement" [15]. **That practice game now shows "The Game is Closed!"** Its config ended on 31 Dec 2021, yet Candidate Arena and the FAQ still send candidates there [4][5].
- A 2024 video announces **"exclusive badges for top performing candidates"** [32]. That is recognition for the top slice only.
- **What the candidate actually experiences:** a fun-ish game, a feedback survey, then waiting for the employer. The insight goes to the recruiter's leaderboard, not to the person.

![Champion Yourself practice game on mobile today: "The Game is Closed!" over the C-Factor cartoon-professionals art](assets/the-talent-games/practice-game-closed-mobile.png)

![Sample report: candidate avatar, Top Strengths / Development Areas chips, quartile legend, competency bars and a "Total Assessment Score 93" gauge](assets/the-talent-games/report-screen.png)

## Clients and case studies

All results below are **vendor-published** (TTG site and its CaseStudies.com profile, 16 case studies [18]).

| Client (country) | Programme | Reported numbers |
|---|---|---|
| PTCL (Pakistan telecom) | Management Trainees; custom game "Climb The Summit" | 70,000+ applications, 26,000+ played, 100 MTs hired, 1.3M+ Facebook page likes [22][23] |
| K-Electric (Pakistan utility) | Emerging Talent / MT | Applications 9,445 → 20,719 (2020→2021), 17,388 assessed, 34 MTs hired in 2021 [20][21] |
| Novartis Pakistan | MT programme on C-Factor | 8,388 applications, 7,091 played [24] |
| HBL (Pakistan bank) | Cash Officer, bilingual job sim; also virtual assessment centre | 30,000+ assessed since 2021 [19] |
| Bank Alfalah (Pakistan) | High-volume hiring | "19,000+ candidates since 2021" [18] |
| Shell Pakistan | MT and internships, partner since 2019 | "150+ management trainees and interns" [9][13] |
| Jazz (Pakistan telecom) | Summer interns | "80 interns" (clients page) vs "hundreds" (case page) [9][12] |
| Masan Group (Vietnam) | Young Leaders MT on C-Factor | 3,000+ candidates [14] |
| Unnamed "global sports governing body" | Event volunteers | 20,000+ volunteers. Keijzer says about 300,000 expected players [17][18] |

Other names on the site include Nestlé (testimonial on hiring "across Asia, Oceania and Africa", and Nestlé ESAR graduate trainees), BUPA Hong Kong, Jubilee Life Insurance and Grameenphone. The homepage logo wall also shows Coca-Cola, foodpanda, Syngenta, Brambles, GTCO, Banglalink, City Bank and Pfizer [1][7][8][9]. The customer base is clearly **South Asia first** (Pakistan especially), then SE Asia, Africa and the Gulf. There is **nothing in Latin America**.

![Homepage "Client Endorsements" band: logos (City Bank, Brambles, Banglalink, GTCO, Syngenta, HBL, Coca-Cola, foodpanda, Shell, Nestlé, Jazz, Bupa, Masan) around a Jubilee Life Insurance testimonial](assets/the-talent-games/home-client-logos.png)

## Look, feel and tone

- **Brand:** loud yellow and teal, flat vector illustration and rounded UI. Diverse cartoon avatars (hijab, turban, keffiyeh) are aimed squarely at South Asian, Middle Eastern and African markets. The copy is corporate-celebratory: "Unleash Future Fit Talent", "World's No.1 Gamified Talent Solutions Company" [1][2].
- **The games have two personalities:**
  1. The **cognitive mini-games** look like casual mobile arcade games: big title splashes ("MAKE WAY", "FLIP FLOP", "BOX SORT"), space pirates, planes, conveyor belts, score and timer bars, and "Seems like you are ready to fly. Let's Play!"
  2. The **SJT and job modules** look like an e-learning compliance course: cartoon office workers, dialogue boxes, multiple-choice panels, a countdown clock.
- **Tone conflict:** the playful copy sits next to surveillance copy from the proctoring layer: "Your game is LOCKED!", "Please not change tab or click outside the window", "I think you are not the same user" [15]. Candidates know it is a high-stakes test.
- **Candidate sentiment:** very little independent signal. There are no Reddit threads, no Glassdoor BR or Reclame Aqui entries, and the candidate-reviews page is images only [10]. One small thesis reports higher motivation and engagement [25]. A G2 listing snippet shows about 4.3/5 from a few buyer reviews, including a complaint about the lack of printable reports [35]. I could not fetch the G2 page to verify it.
- **Recruiter side:** a standard SaaS dashboard (leaderboards, filters, quartile bars). The product tour is fronted by the CEO himself [28].

![Product tour thumbnail: CEO Paul Keijzer in front of the recruiter portal's Leaderboard tab](assets/the-talent-games/yt-product-tour-thumb.jpg)

![C-Factor AI platform-tour thumbnail: a lineup of AI interviewer avatars](assets/the-talent-games/yt-cfactor-ai-thumb.jpg)

## Takeaways for Tynel

- **Not a Brazilian or direct B2C competitor.** TTG is an employer-paid, South-Asia-centred, mass early-career screening vendor with no PT/BR footprint. It shows what the "gamified assessment" category looks like from the recruiter's chair. Its real Brazilian analogues would be the ATS and assessment suites (Gupy, Pandapé and similar), not Tynel.
- **Borrow the atomic unit.** One rule, one gesture (swipe or tap), portrait, a skippable ~15-second tutorial, a visible ~2-minute timer. Flip Flop and Binder are close to the length and interaction budget of Tynel's ~3-minute phone game. TTG's art proves this format works on phones even though it tells people to use a desktop.
- **Their telemetry measures ability, not style. That is the gap Tynel should own.** Every TTG game logs `{correct?, duration}` and rolls it into "10×correct − 5×incorrect". There is no "right" way to trade safety for growth, or to pick where to start. Tynel needs a mechanic with **no correct move**, where the trait lives in the *pattern* of choices. Examples: stake size after a loss, first tile chosen with no instruction, depth vs breadth of exploration. Log choice sequences and changes after events, not accuracy.
- **Don't let "behavioural" collapse back into answering.** TTG's behavioural side is an SJT, i.e. "pick the most effective option". That is a self-report a doubtful professional can game ("what would a good employee say?"). That is exactly what Tynel's brief says to avoid. If a scene is used, the choice must cost or earn something in the game, not be rated.
- **The give-back is TTG's weakest point. Make it Tynel's strongest.** TTG candidates mostly get nothing ("employer's discretion"). The promised emailed report lives on a practice game that has been closed since 2021, and only top performers get badges. Tynel should show the reading instantly, on the same screen, in plain Portuguese and concrete terms ("when the first path failed, you went back and tried a safer route twice"). Thomas can then pick it up in the next chat turn.
- **Avoid norm-group framing for a single user.** TTG's output is quartiles and percentiles against the applicant cohort, which suits a recruiter leaderboard. For a first-session user with no cohort, use **within-person contrasts** (before vs after a setback, first move vs later moves) and describe behaviour, not a rank. Never show a "score."
- **Low stakes, no surveillance.** TTG's proctoring layer (tab locks, webcam checks, "Your game is LOCKED!") signals high stakes. Tynel's user didn't ask for a game and is sceptical. Say up front that there is no right answer and that nobody else sees the result, skip countdown pressure unless the construct needs it, and let them quit without penalty.
- **Use a job-like metaphor lightly.** TTG's best idea is a familiar micro-task under realistic pressure, like the cashier counting notes while a customer chats. It makes the construct legible and feels fair. A career-flavoured micro-scenario (a project, an offer, a first day) can do the same for Tynel. Prefer clean, abstract, premium visuals over corporate cartoon avatars: TTG's SJT art reads as HR training, not something a mid-career professional would choose to play.

## Sources

1. The Talent Games homepage: https://thetalentgames.com/
2. Company page (timeline, HQ move, awards): https://thetalentgames.com/company/
3. Science page: https://thetalentgames.com/science/
4. Candidate Arena: https://thetalentgames.com/candidate-arena/
5. FAQs: https://thetalentgames.com/faqs/
6. Assessments overview: https://thetalentgames.com/assessments/
7. Culture & Future Fit assessment: https://thetalentgames.com/assessments/culture-future-fit/
8. Graduate hiring solution (report sample, competencies): https://thetalentgames.com/solutions/graduate-hiring/
9. Clients page: https://thetalentgames.com/clients/
10. Candidate reviews page: https://thetalentgames.com/candidate-reviews/
11. Press & news: https://thetalentgames.com/press-news/
12. Jazz case study: https://thetalentgames.com/case-studies/jazz/
13. Shell case study: https://thetalentgames.com/case-studies/shell/
14. Masan case study: https://thetalentgames.com/case-studies/masan/
15. "Champion Yourself" practice game (C-Factor engine), public no-signup static files inspected: https://championyourself.thetalent.games/ (plus `/Config.json`, `/DummyData.json`, `/assets/instructions_page.json`, `/assets/jsons/scene0.json`, `/assets/jsons/intro01.json`, `/minigames/{makeway,flipflop,moneycount,binder,handemright,boxsort}/assets/data.json` and `app.bundle.js`)
16. DecodeHR partner listing (pricing, deployment, languages, strengths/weaknesses): https://decodehr.squarespace.com/tech-brands/the-talent-games
17. DecodeHR interview with Paul Keijzer: https://decodehr.squarespace.com/news-and-insights/when-two-hr-thought-leaders-connect-over-recruitment
18. CaseStudies.com: The Talent Games profile (16 case studies): https://www.casestudies.com/company/the-talent-games
19. HBL Cash Officer case: https://www.casestudies.com/company/the-talent-games/case-study/hbl-assesses-30000-candidates-with-the-talent-games
20. K-Electric MT case: https://www.casestudies.com/company/the-talent-games/case-study/k-electric-hires-hundreds-of-management-trainees-with-the-talent-games
21. K-Electric candidate-experience case: https://www.casestudies.com/company/the-talent-games/case-study/k-electric-customer-case-study
22. PTCL MT case: https://www.casestudies.com/company/the-talent-games/case-study/ptcl-hires-100-management-trainees-with-the-talent-games
23. PTCL 70,000+ candidates case: https://www.casestudies.com/company/the-talent-games/case-study/ptcl-customer-case-study
24. Novartis case: https://www.casestudies.com/company/the-talent-games/case-study/novartis-customer-case-study
25. Rabiya Noor (2025), "The Recruitment Game: Candidate Reactions and Perceptions of C-factor Assessments", IBA Karachi: https://ir.iba.edu.pk/sslace/356
26. LinkedIn company page: https://www.linkedin.com/company/thetalentgames/
27. The Talent Games YouTube channel: https://www.youtube.com/channel/UCTjzlMHDYCqi2XubmFvb0Jw
28. "Gamified Assessment 2026: (Complete Product Tour)", CEO walkthrough (auto-captions used): https://www.youtube.com/watch?v=eASLAPPDkP0
29. "C-Factor AI | AI Interview & Assessment Platform" (auto-captions used): https://www.youtube.com/watch?v=1h9saYZus4Y
30. "Struggling to hire top talent?" ad (free trial, 15 minutes): https://www.youtube.com/watch?v=H4spuyc-hsU
31. "The Talent Games has moved its Headquarter from Singapore to Canada": https://www.youtube.com/watch?v=rqKsUitaB4U
32. "Launching the Top Performer Badges": https://www.youtube.com/watch?v=if5f9CCzulo
33. "Celebrating 2 Million Candidate Assessments!": https://www.youtube.com/watch?v=4Tvei6esh1g
34. SourceForge listing (founded 2016, Singapore; devices): https://sourceforge.net/software/product/The-Talent-Games
35. G2 reviews page (rating seen only via search snippet; page blocked): https://www.g2.com/products/the-talent-games/reviews
36. Dealroom / CB Insights profiles (Fredericton, Canada; via search snippets): https://app.dealroom.co/companies/the_talent_games/team and https://www.cbinsights.com/company/the-talent-games
37. PitchBook profile (≈37 employees; via search snippet): https://pitchbook.com/profiles/company/267888-34
38. Paul Keijzer, Thinkers360 profile: https://www.thinkers360.com/tl/profiles/view/11744
39. Paul Keijzer, RBL Group associate profile: https://cdn-www.rbl.net/about-us/consulting-associates/paul-keijzer
40. SAP HCM partner listing, "The Talent Games Inc." (page blocked; URL as indexed): https://www.sap.com/italy/products/hcm/partners/the-talent-games-inc-the-talent-games-gamified-assessments.html
