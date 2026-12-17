# HackerRank — Screen, Interview, Chakra (AI interviewer) + HackerRank Community

> A technical hiring platform: companies use it for coding assessments, live coding interviews and (since 2026) an agentic AI interviewer called Chakra. Alongside it runs a free community of 30M+ developers who practice, earn badges and certificates, and do AI mock interviews.

| Homepage (iPhone) | Chakra landing (iPhone) |
|---|---|
| ![hero: homepage on iPhone, "Hire for the Agentic Era" with the "See why we're sorry" banner](assets/hackerrank/hero-mobile.png) | ![Chakra landing: "An agentic interviewer that spins up a canvas with a real-world problem"](assets/hackerrank/chakra-mobile.png) |

*Note: hackerrank.com's bot protection blocks headless desktop browsers, so page captures here are iPhone-viewport shots. The product UI images come from HackerRank's own help center and site assets.*

| | |
|---|---|
| Website | https://www.hackerrank.com (employers) · https://www.hackerrank.com/dashboard (developer community) |
| HQ / founded | Mountain View, CA. Founded 2012, formerly Interview Street, by Vivek Ravisankar (CEO) and Hari Karunanidhi. It was the first Indian company in Y Combinator [36]. Built In lists offices in Mountain View, Bengaluru, Indianapolis and London [37]. |
| Ownership / funding | Private and VC-backed. About $115M raised in total. Last disclosed round: $60M Series D (Mar 2022) led by Susquehanna Growth Equity, with JMI, Khosla Ventures, Randstad Innovation Fund and Recruit Holdings. The CEO put the valuation at about $500M [35]. No newer round found. |
| Size (employees) | Not officially disclosed. Built In lists 1,053 [37]. HackerRank reports 3,000+ business customers and a community of 30M+ developers [4]. |
| Category | Technical hiring and developer-skills assessment: coding tests, live coding interviews, AI interviewer, proctoring/integrity, plus a developer practice community |
| Primary buyer | Talent acquisition and engineering hiring managers. The pricing page pitches it to everyone "from two founders in a garage to Fortune 500" [7]. Developers use it free (paid mock-interview credits). |
| Pricing model | Annual subscription metered by candidate attempts [7]. **Starter:** $79/mo billed annually ($948/yr): 60 attempts/yr, unlimited users, includes Chakra, Screen, Interview and "advanced proctoring". **Pro:** $419/mo billed annually ($5,028/yr): 360 attempts/yr, ATS integrations, 4,000+ questions. **Enterprise:** custom, adds certified assessments, API/MCP access, leakage protection and 7,500+ questions. AI add-on (Proctor Mode, Advanced Evaluation) pricing is not public. Third-party price trackers show different historical figures. |
| Languages / Brazil presence | English-first product and community. Test admins can set a candidate-facing language (the help center documents Canadian French) [44]. **No evidence of a Portuguese interface.** Brazilian customer: Nubank (case study) [33]. Brazilian developers meet it mainly as an employer's online test, and there is local criticism of the format on TabNews [40]. No Brazil office found. |

## What they do

HackerRank has two sides.

1. **B2B hiring suite ("HackerRank for Work"):**
   - **Screen** is take-home and online assessments, including certified role-based tests, tests generated from a job description, and real-repo "project" questions [5].
   - **Interview** is live pair programming in a real code repository with an AI assistant [6].
   - **Chakra** is an "agentic interviewer that spins up a canvas with a real-world problem, observes how candidates work and evaluates judgment, critical thinking & AI fluency" [3].
   - The **AI Add-on** adds Proctor Mode, Advanced Evaluation (code quality, optimality, AI fluency, code-review scoring) and a desktop lockdown app [9][10][13].
2. **Free developer community (HackerRank Community):** practice challenges, skill badges, contests and hackathons, free skill and role certifications, AI mock interviews, a resume builder and job matching [21].

The company is in the middle of a public pivot. The homepage reads "Hire for the Agentic Era… LeetCode-style puzzles aren't going to help you find them" [1]. Its top banner links to a CEO letter, **"Why we're sorry,"** apologizing for helping normalize "grind leetcode" interviews. The letter announces three shifts [2]:
- from algorithm questions to real work in repositories
- from code correctness to AI fluency and judgment
- from a standard IDE to an agentic development environment

Chakra went generally available in Oct 2026 after about six months in beta and 500k+ interviews. The CEO says "Chakra is going to be the headline" [4].

## How it works

**Recruiter flow (Screen → Interview):**
1. **Build a test.** Pick a certified role assessment, generate one from a JD, or use the library (2,000 to 7,500+ questions depending on plan) [5][7]. HackerRank says the roles directory covers "65+ jobs" [27].
2. **Choose an integrity mode** [10]:
   - **Secure Mode:** full-screen, copy/paste blocked, single monitor, tab-switch alerts.
   - **Proctor Mode (AI add-on):** adds webcam and screenshot AI analysis plus session replay.
   - **Desktop App Mode:** OS-level lockdown.
   
   Also decide whether the AI assistant is allowed. The Spring '26 release added an "unguarded" AI assistant and per-interview AI on/off switches [14].
3. **Invite candidates**, often automatically from an ATS. There are 22+ ATS integrations (Greenhouse, Lever, Workday, Ashby, iCIMS, SmartRecruiters, SAP SuccessFactors…) plus scheduling and SSO tools [34].
4. **Review results.** Submissions are auto-scored on test cases. Advanced Evaluation adds AI-graded code quality, optimality, AI fluency and code-review scoring [13].
   - The **Summary report** shows score, benchmark and integrity issues.
   - The **Detailed report** shows each question's test cases, keystroke code playback, suspicious activity, an AI-assistant transcript and comments [11][12].
   - The recruiter marks the candidate Passed / Failed / To evaluate.
5. **Interview round.** A live session in a real repo with an AI assistant [6]:
   - Interviewers watch the candidate's AI chat in real time.
   - "Scorecard Assist" auto-fills the rubric from the transcript, code and tests.
   - "Screen-to-Interview Identity Match" uses facial recognition to check it is the same person who took the screening test.

**Chakra flow (replaces several rounds):** TechCrunch reports it collapses recruiter screen + take-home + engineer follow-up into one session [4].
1. The candidate gets a canvas with a repo, README, tickets and a **PLAN.md they must write before coding**.
2. They talk to Chakra by voice or chat and work with an AI coding assistant. The demo shows a 30-minute timer [3].
3. Chakra asks follow-ups such as "Why did you choose that approach?" and "How did you validate the AI-generated code?" [2].
4. The employer gets per-competency scores on a 5-point scale. Each score comes with a written "why", transcript references and timestamped audio playback [3][14]. Chakra integrates with Greenhouse and Ashby [14].

![Interview: live pair-programming on a real repo ("Shipway Admin Activity Feed") with video tiles and an AI assistant prompt bar](assets/hackerrank/interview-live.png)

**Candidate flow (employer test):**
1. Email invite.
2. System checks and rules. In Proctor Mode the candidate must grant webcam, screen sharing and full-screen, and use a single monitor, or "the test does not begin" [9].
3. Optional photo ID [10].
4. Timed test.
5. Submit. The candidate usually hears nothing from HackerRank. The employer decides whether to share results [39].

**Funnel position:** top-to-middle of funnel. It is the first technical filter after an application, then the live interview. HackerRank also markets campus and early-career hiring [14][32].

## The challenges and gamification

**Employer side: work simulation, not a game.**
- Question types: Coding, Database/SQL, MCQ, Subjective, Whiteboard and Projects [9].
  - Projects are front-end, back-end or full-stack tasks inside real repos. HackerRank cites "26 code repos with 268 tasks" [15].
- Code review tasks and AI-knowledge questions (prompt engineering, RAG, vector DBs) [5].
- Data science now runs in VS Code [14].
- Chakra templates: AI Engineer, Forward Deployed Engineer, Customer Experience Engineer, AI Product Manager. Draft roles include Lead Product Designer and GTM Engineer [3].

Nothing here is gamified. The framing is "mirror your hiring process to real work" [3].

**Community side: openly gamified.** Wikipedia describes the consumer site as "a form of gamification" [36].

- **Practice tracks.** Each challenge shows difficulty, max score and success rate (e.g., "Solve Me First… Max Score: 1, Success Rate: 97.56%") [25].
  - Scoring is the share of test cases passed. A beta "dynamic scoring" mode raises a challenge's max points when fewer people solve it [17].
  - Code golf and two-player bot games are also scored [17].
- **Badges with stars.** There are badges per skill: Problem Solving, Python, Java, C++, C, Ruby, SQL and React. 1–2★ is Bronze, 3–4★ Silver, 5★+ Gold.
  - Example: Problem Solving needs 30 points for 1★ and 2,200 for 6★.
  - Tutorial badges (30 Days of Code, Days of JS, Days of Statistics) count challenges solved, e.g. 2 → 30 for Days of Code [16].
  - Badges are "visible for other users" on the profile [16].
- **Medals and rating.** The top 25% of each rated contest get medals: gold 4%, silver 8%, bronze 13%. An ELO-like rating starts at 1500. Each domain has a leaderboard ranked by total points [16][17].
- **Contests and hackathons.** At capture time a live "RL Gym Hackathon" offered "up to $50k cash prize" [24]. HackerRank also runs "Orchestrate," a 24-hour hackathon to build an AI agent [1].
- **Certifications** [22][23]:
  - Free skill certificates (e.g., Problem Solving, SQL, Python, React) and role certificates (Software Engineer, Frontend Developer (React), Software Engineer Intern).
  - Tests last 60–90 minutes. Failed candidates can retake after 30 days, but some tests allow only one attempt.
  - A passed certificate appears on the profile, and the application "gets automatically highlighted to companies" when applying to relevant jobs.
- **AI mock interviews (paid credits)**, found in the Prepare tab [18][19][20][43]:
  - Types: Technical Screen (30 min), Coding (60), System Design (60), AI Fluency (30), Behavioral (30), Frontend React (60), Backend Node (60).
  - One free Coding and one free Technical Screen mock. The rest need credits; prices are not public.
  - HackerRank claims "20,000+ developers already practicing."

| Prepare tab: AI mock interviews (iPhone) | Practice challenges with score and success rate |
|---|---|
| ![Community "Prepare" page on iPhone: AI-powered Mock Interviews carousel, Technical Screen 30 mins](assets/hackerrank/community-prepare-mobile.png) | ![Algorithms practice list on iPhone: Solve Me First, Simple Array Sum, each with difficulty, max score, success rate and a "Solve Challenge" button](assets/hackerrank/challenges-list-mobile.png) |
| **Get Certified (free skill and role certificates)** | **Contests: live hackathon with cash prize and countdown** |
| ![Certification landing on iPhone: "Stand out from the crowd… Enrich your profile"](assets/hackerrank/certify-mobile.png) | ![Contests page on iPhone: "RL Gym Hackathon — up to $50k cash prize, ends in 1d 10h" progress bar](assets/hackerrank/contests-mobile.png) |

## Behavioral and process signals

HackerRank logs far more than right or wrong answers. Its telemetry serves two jobs:
- **policing integrity**, which is most of it
- **grading process**, which is newer and is now the center of its marketing

| Signal | What is captured | Where the reviewer sees it | Default or add-on |
|---|---|---|---|
| **Keystroke code playback** | The code's evolution over time, replayed as video. "Skip Inactivity" is on by default and speed is adjustable. Coding questions only [11]. | Detailed report | Built in |
| **Time** | Overall and per-question time; runtime and memory per test case [11][39] | Summary and detailed reports | Built in |
| **Copy/paste tracking** | Every copy or paste in Coding, Subjective and Sentence Completion questions, including the pasted content [10] | Report timeline; "Copy-Paste Frequency" CSV column | Built in |
| **Tab proctoring** | "How often and for how long a candidate leaves the test window" [10] | Summary report; CSV "Number of Window Exits" and "Out of Window Duration" | Built in, but a HackerRank guide says it is "disabled by default" and must be switched on per test [46] |
| **"Coding Patterns" plagiarism model** | ML over "candidate behavior, code evolution, and submission similarities" [10]. It can flag "patterns related to their coding behavior that cannot be visualized in the code player." HackerRank claims "93% accurate" with no published method [8]. | Suspicious Activity tab, with match % and diff | Built in, plus an AI version |
| **Conversation detection** | "Analyzes typed-and-deleted text in the code editor to catch external communication" [15], including regional languages typed in English [9] | Integrity summary | AI add-on |
| **Screenshots** | Every 15 s, dropping to every 5 s after suspicious activity. A model labels each one suspicious or not and gives its reasoning [9]. | Integrity summary; session replay | Proctor Mode |
| **Webcam** | Images every 5 s; flags no face, multiple faces, and phones or tablets in frame [9][14] | Webcam image viewer on the timeline | Proctor Mode |
| **Environment** | Exits from full-screen, extra monitors, screen mirroring; OS-level monitoring in the desktop app [9][10][14] | Integrity summary; rated High / Medium | Proctor / Desktop App |
| **Session replay** | Video of the *full browser screen* with a searchable event timeline ("Viewed question 1", "Submitted answer…") [9][14] | Session Replay tab | Proctor Mode |
| **Identity** | Photo ID before the test; face match between Screen and Interview [6][10] | Report | Optional setting |
| **AI fluency** | The full candidate–AI assistant conversation plus IDE activity. Graded A / B / C / NA on **context quality, critical thinking and collaboration**, with "Ref" excerpts as evidence. Projects questions only; requires Advanced Evaluation + Proctor Mode [12]. | Candidate Evaluation tab; separate "AI Assistant Transcript" tab | AI add-on |
| **Chakra conversation** | Voice/chat transcript by section, audio, and the work itself; follow-up "why" probes; flags tools like Cluely and outside help [3][14] | Per-competency 5-point scorecard with evidence | Chakra |

How the process data is used:

- **As evidence for a human reviewer, not an automatic verdict.**
  - The help center says AI Fluency should "complement" other metrics [12].
  - Reviewers can override plagiarism flags ("Was plagiarism detected correctly?").
- **To grade how someone works, not just what they produce.**
  - The CEO says: "The previous modality of evaluation was evaluating the output… Now, because of AI, anybody can produce an artifact" [4].
  - The sample Chakra report criticizes a candidate for "passive vibe-coding" and not being able to defend their choices [3].
- **Gaps relevant to us:**
  - No explicit "time-to-first-action" or "exploration order" metric was found. A reviewer can only see these by scrubbing the playback.
  - Chakra *requires* a PLAN.md before coding. "What do you do first" is prescribed, not observed.

| Keystroke code playback (detailed report) | Session replay with event timeline (Proctor Mode) |
|---|---|
| ![Keystroke code playback: scrubber with activity ticks, "Active", 8x speed, Skip Inactivity toggle, score 40/50](assets/hackerrank/code-playback.png) | ![Session Replay: full-browser recording of a React project task with Event Timeline (Viewed question 1, Submitted answer…) and playback speeds 1x–8x](assets/hackerrank/session-replay.png) |
| **Integrity summary (Proctor Mode)** | **Suspicious Activity: "Coding Patterns" and code similarity** |
| ![Integrity Summary for demo candidate "Jane": score 94.6%, Integrity Issues High; ChatGPT, Slack, Notion detected in screenshots; no face 45 s; tab-switched for 31 min](assets/hackerrank/integrity-summary.png) | ![Suspicious Activity tab: "Coding Patterns — flagged due to patterns related to their coding behavior that cannot be visualized in the code player" and "Code Similarity"](assets/hackerrank/suspicious-activity.png) |

| AI fluency scorecard: grade, one-line reason, timestamped evidence | AI fluency in the detailed report (note the "AI Assistant Transcript" tab) |
|---|---|
| ![Homepage sample report: Score 200/575, Benchmark 72nd percentile, AI Fluency C; "Vague prompt, no technical context — transcript +0:42"; "No evaluation of AI-generated outputs"; "No follow-up prompts after AI response"](assets/hackerrank/ai-fluency-card-C.png) | ![Detailed report: AI Fluency A with Context Quality, Critical Thinking, Collaboration explanations and [Ref] links; tabs Suspicious Activity / Candidate Evaluation / AI Assistant Transcript / Comments](assets/hackerrank/ai-fluency-report.png) |

## Science and validity

- **I/O psychology on staff, validity by request.**
  - HackerRank says its Professional Services team is "staffed with Industrial and Organizational (I/O) Psychologists" who run *local* validation studies. It also offers adverse-impact analyses (4/5ths rule, Z-test, Fisher's exact test) [27].
  - It states that no one can guarantee legal defensibility [27].
  - **No public validity or reliability figures were found** for its assessments.
- **Bias audits for NYC Local Law 144.** BABL AI audited HackerRank's image-analysis system (as of July 2024) and its plagiarism-detection system (updated Dec 2024) [28][29].
  - Independent researchers (FAccT 2025) reviewed 116 public LL144 audits and found them incomplete evaluations of algorithmic bias [30].
- **Chakra.** HackerRank claims scores are checked against human experts, that human–AI agreement is measured before models ship, and that third-party bias analyses are run [3].
  - TechCrunch notes that consistent criteria don't guarantee an unbiased system, and that the anti-cheating figures are not independently verified [4].
- **Vendor-only numbers** (treat as claims):
  - Plagiarism model "93% accurate" [8]
  - Chakra "4.8/5" candidate rating and 500k+ interviews [3]
  - "70% to 80% lower" suspicious-activity flags in Chakra than in traditional assessments [4]
- **AI fluency grading** uses LLMs plus standard rubrics [12]. HackerRank asks reviewers to use it alongside other metrics.
- **Their own survey backs "real work" over puzzles.** HackerRank's 2025 Developer Skills Report surveyed 13,732 respondents in 102 countries. HackerRank reports [31]:
  - 78% of developers say assessments don't match real-world tasks
  - 66% prefer to be evaluated on real-world skills
  - 62% feel forced to over-prepare
  - 76% say AI makes gaming the system easier

## What the candidate gets back

**In an employer's test: very little.**
- "HackerRank does not send test reports directly to candidates; the hiring company decides whether to share results" (third-party explainer, Aug 2026) [39].
- G2 reviewers list as a weakness that there is no way to send feedback to candidates automatically on submission [38].
- Chakra's page describes only employer-facing scorecards. Nothing says the candidate receives a report [3].
- All the rich process data (playback, replay, AI-fluency excerpts) flows one way, to the recruiter.

**In the developer community: a lot.**
- Badges and stars, contest medals, a rating and leaderboard rank, all on a public profile [16].
- Certificates on the profile [23].
- Failed certifications are "not shared with any company" [22].
- **AI mock-interview feedback** is the richest candidate-facing artifact [20]:
  - An overall rating ("Your overall rating is 3/5") and 1–5 star scores on four dimensions: code quality, problem solving, language proficiency, technical communication.
  - Each dimension has a paragraph of narrative feedback, and a copy is emailed.
  - Then there is a **15-minute chat with the AI to ask about the feedback**, with suggested prompts like "What should I focus on to improve overall?"
  - Past attempts are kept with dates and scores.
- **Data stance (2022):** practice results are not shared "unless a developer wants them to… We are not selling your data, you share when you want to share" (CEO) [35].

![Mock interview feedback: overall rating 3/5; Code Quality 3/5, Problem Solving 3/5, Language Proficiency 3/5, Technical Communication 2/5 with narrative paragraphs; left pane offers a follow-up chat ("What should I focus on to improve overall?")](assets/hackerrank/mock-interview-feedback.png)

**How candidates feel about it (independent, anecdotal):**
- **G2** (about 4.5/5 across about 550 reviews, mostly from buyers) [38]:
  - Praise: ease of use, CodePair.
  - Complaints: rigid, few real-world contexts, false negatives for senior engineers, unclear problem statements, candidate login trouble.
- **TabNews (Brazilian dev forum, about 2022)** [40]:
  - "a restrição de tempo rígida… pode ser um problema" (rigid time limit)
  - "O teste é realizado via web, o que é muito ruim" (being web-based is bad)
  - The tests "não condizem com a realidade diária" (don't match daily work)
- **Certificates:** a third-party review (Oct 2026) found *no evidence* that HackerRank certificates improve recruiter response [41]. Developer forums commonly call badges and points "internet points" (anecdotal).

## Clients and case studies

- **Logos on the site:**
  - Homepage and Chakra page: Google, Replit, DoorDash, Atlassian, Clay, Cerebras, Sarvam, Wayfair [1][3].
  - Screen and Interview pages: Airbnb, Stripe, LinkedIn, IBM, Snap, Adobe, PayPal, Goldman Sachs, Canva [5][6].
  - Testimonials from DeepL ("We insist on it": DeepL makes candidates use AI in its new interview round), HPE, Adobe and Cerebras ("1,000+ hired") [1].
- **Press:** 3,000+ business customers, including Amazon and Nvidia. Chakra's early testers were Snowflake, Snorkel and Capgemini [4]. In 2022: about 2,800 customers, including 25% of the Fortune 100 [35].
- **Case studies** [32]: Nubank (Brazil, measuring hiring-strategy effectiveness with skills data and interview analytics [33]), IBM, Atlassian, DoorDash (remote university hiring), Prudential ("0 to 100 hires"), SoFi, Vanguard, Juniper, Sprout Social, UKG, Verisk, Daugherty.

## Look, feel and tone

- **Marketing site (2026 redesign).**
  - Visuals: pale lime-to-white gradients, black type, the green-square logo and lime-green CTAs. Serif display type ("Agentic Era") is mixed with a geometric sans.
  - Crisp product UI floats over **painterly, oil-style landscape backgrounds**, which feel calm and premium rather than "hacker."
  - Copy is confessional and provocative: "See why we're sorry", "LeetCode-style puzzles aren't going to help you find them" [1][2].
- **Chakra sub-brand.** Cyan and blue glows, an arc "signal" mark, dotted concentric rings and a voice waveform ("Listening…"). The tagline is "Your hiring superpower" (YouTube demo [45]). It reads as conversational and futuristic.
- **Employer product UI.** Neutral white and gray enterprise UI with dense reports. Integrity states are color-coded ("Integrity Issues: **High**" in red, "No Issues Detected" in green). The tone is forensic and evaluative.
- **Community UI.** Older and utilitarian: dark header, "Solve Challenge" buttons, success-rate percentages, and a Prepare / Certify / Compete nav with dark mode. The AI mock interviewer is warmer ("Hey there, nice to meet you! Interviews can be intimidating…") [20].
- **Mobile: weak.**
  - Marketing and community listing pages are responsive (the screenshots above), but opening a challenge on a phone hits a sign-up wall.
  - The help center lists supported environments only for Windows and macOS browsers [26].
  - Proctor Mode needs webcam, screen sharing, full-screen and a single monitor [9]. Sessions run 30–90 minutes [18][22].
  - No current native candidate app was found. Users anecdotally call the mobile site glitchy [42].

## Takeaways for Tynel

- **Borrow the "replay," but flip who sees it.**
  - HackerRank's core shift is from *output* to *process*: keystroke playback, paste and tab events, the AI-chat transcript, and Chakra's "why did you…?" probes.
  - All of that evidence goes to the recruiter. Tynel can log the same kind of micro-behavior in 3 minutes: time to first tap, order of choices, reversals, risk taken right after a loss.
  - Hand it back to the person as *their* replay. That is the "something meaningful back."
- **Copy the shape of the AI-fluency card.**
  - It goes: grade → one-sentence reason → a concrete moment with a timestamp ("Vague prompt, no technical context · transcript +0:42").
  - Tynel's result screen should be one trait, one sentence, and 1–2 moments from their own play as proof ("at 0:41 you lost a round and then went bigger").
  - Evidence from what they did is what makes a behavioral read feel earned rather than horoscope-like. That matters for a user who doubted the game.
- **Leave the start open where HackerRank structures it.**
  - Chakra forces a PLAN.md before any coding, so it never sees what someone does unprompted.
  - For "what do you do first when nobody says where to start," give an open field with no instruction. Log the first action and the delay before it. HackerRank leaves this open.
- **Drop the surveillance frame entirely.**
  - Most of HackerRank's telemetry exists to catch cheating: webcam every 5 s, screenshots every 15 s, phone detection, "Integrity Issues: High" in red.
  - Their own (vendor) data says flags drop 70–80% once AI use is allowed. When there's nothing to game, people stop gaming.
  - Tynel's game has no right answer. Say so up front, and never ask for camera or screen permissions.
- **No points, stars or leaderboards.**
  - The community's gamification (star badges, ELO rating, top-25% medals, cash-prize hackathons) is extrinsic and comparative, built for months of grinding.
  - The CEO has now publicly apologized for "grind leetcode."
  - For a skeptical professional, a score or rank signals "test," not "insight." Use game feel (stakes, choices, immediate consequences) without a scoreboard.
- **Steal "talk to your feedback," since Thomas is already there.**
  - The mock interview ends with per-dimension ratings and then a 15-minute chat to ask the AI about the feedback.
  - Tynel should hand the result straight back to Thomas ("want to talk about why you played it safe after the loss?"). The game then becomes coaching context instead of a dead end.
- **Phone-first, 3 minutes, pt-BR is open ground.**
  - Everything HackerRank does is 30–90 minutes, desktop-only, English-first and monitored.
  - A short Portuguese phone game is a different category, not a smaller version of this.
- **Make "your result is yours" an explicit promise.**
  - HackerRank's community kept developer trust by not sharing practice results or failed certificates unless the developer chooses.
  - Tynel should state that the game result belongs to the user and is used only by Thomas to coach them. The same company's employer product is a monitoring tool, and users know that pattern.

## Sources

1. HackerRank homepage — https://www.hackerrank.com/
2. "Why we're sorry" (CEO letter) — https://www.hackerrank.com/writing/why-were-sorry
3. Chakra product page — https://www.hackerrank.com/chakra
4. TechCrunch, "HackerRank's AI interviewer offers a glimpse into what job interviews could become" (Oct 5, 2026) — https://techcrunch.com/2026/10/05/hackerranks-ai-interviewer-offers-a-glimpse-into-what-job-interviews-could-become/
5. Screen product page — https://www.hackerrank.com/products/screen
6. Interview product page — https://www.hackerrank.com/products/interview
7. Pricing page (rendered on mobile, Dec 2026) — https://www.hackerrank.com/pricing
8. Plagiarism detection feature page — https://www.hackerrank.com/features/plagiarism-detection
9. Help center: Proctor Mode — https://hackerrank-knowledge-base.help.usepylon.com/articles/5663779659-proctor-mode
10. Help center: HackerRank Test Integrity — https://hackerrank-knowledge-base.help.usepylon.com/articles/1079706165
11. Help center: Viewing a candidate's detailed test report — https://hackerrank-knowledge-base.help.usepylon.com/articles/8263794320-viewing-a-candidate%27s-detailed-test-report
12. Help center: AI Fluency Evaluation — https://hackerrank-knowledge-base.help.usepylon.com/articles/1773201418
13. Help center: Advanced Evaluation — https://hackerrank-knowledge-base.help.usepylon.com/articles/7098008997
14. Spring '26 release notes — https://www.hackerrank.com/release/apr-2026
15. "How to evaluate candidates in the agentic era" — https://www.hackerrank.com/writing/how-to-evaluate-candidates-in-the-agentic-era
16. Scoring docs: badges and medals — https://www.hackerrank.com/scoring/badges-and-medals
17. Scoring docs (leaderboards, rating, dynamic scoring) — https://www.hackerrank.com/scoring
18. AI mock interviews page — https://www.hackerrank.com/mock-interviews
19. Community help center: Introduction to Mock Interview — https://hackerrank-community-knowledge-base.help.usepylon.com/articles/8988753946
20. Community help center: Coding Mock Interview (incl. feedback report screenshot) — https://hackerrank-community-knowledge-base.help.usepylon.com/articles/6795045456
21. Community help center: Introduction to HackerRank Community — https://hackerrank-community-knowledge-base.help.usepylon.com/articles/1995877061-introduction-to-hackerrank-community
22. Skills certification page and FAQ — https://www.hackerrank.com/skills-verification · https://www.hackerrank.com/skills-verification/faq
23. Community help center: Certifications FAQs — https://hackerrank-community-knowledge-base.help.usepylon.com/articles/8941367927-certifications-faqs
24. Contests page (screenshot) — https://www.hackerrank.com/contests
25. Algorithms practice track (screenshot) — https://www.hackerrank.com/domains/algorithms
26. Help center: Browser recommendations — https://hackerrank-knowledge-base.help.usepylon.com/articles/5897755717-browser-recommendations
27. Certified Assessments feature page — https://www.hackerrank.com/features/certified-assessments
28. Bias audit summary: image analysis system (LL144) — https://hackerrank-knowledge-base.help.usepylon.com/articles/8514725302-summary-of-bias-audit-results-%28hackerrank%27s-image-analysis-system%29
29. Bias audit summary: plagiarism detection system (LL144) — https://hackerrank-knowledge-base.help.usepylon.com/articles/9355824728-summary-of-bias-audit-results-of-the-hackerrank%27s-plagiarism-detection-system-for-new-york-city%27s-local-law-144
30. FAccT 2025 paper on NYC LL144 audits — https://facctconference.org/static/docs/facct2025-206archivalpdfs/facct2025-final14-acmpaginated.pdf
31. 2025 Developer Skills Report — https://www.hackerrank.com/reports/developer-skills-report-2025
32. Customers page — https://www.hackerrank.com/customers
33. Nubank Q&A / case study — https://www.hackerrank.com/blog/how-nubank-measures-effectiveness-of-hiring-strategies/
34. Integrations page — https://www.hackerrank.com/integrations
35. TechCrunch, Series D (Mar 29, 2022) — https://techcrunch.com/2022/03/29/hackerrank-a-platform-for-recruiters-to-test-coders-and-coders-to-hone-their-skills-raises-60m-at-a-500m-valuation/
36. Wikipedia: HackerRank — https://en.wikipedia.org/wiki/HackerRank
37. Built In company profile — https://builtin.com/company/hackerrank
38. G2: HackerRank Developer Skills Platform reviews — https://www.g2.com/products/hackerrank-developer-skills-platform
39. PracHub, "HackerRank Candidate Report Explained" (third party, Aug 2026) — https://prachub.com/resources/hackerrank-candidate-report-explained-score-code-playback-plagiarism-and-recruiter-review
40. TabNews (BR), "Crítica e comentário sobre validação técnica" — https://www.tabnews.com.br/ozono/critica-e-comentario-sobre-validacao-tecnica
41. PracHub, "Are HackerRank Certifications Worth Adding to a Software Engineer Resume?" (Oct 2026) — https://prachub.com/resources/are-hackerrank-certifications-worth-adding-to-a-software-engineer-resume
42. Levels.fyi community thread on mobile practice apps (anecdotal) — https://www.levels.fyi/community/thread/3toeTo/is-there-an-iphone-app-that-is-essentially-like-hackerrank-or-best-ways-to-study-for-someone-who-is-the-worst-at-this
43. Mobile dashboard / Prepare page (screenshot) — https://www.hackerrank.com/dashboard
44. Help center: Assess candidates in Canadian French — https://hackerrank-knowledge-base.help.usepylon.com/articles/6201558176-assess-candidates-in-canadian-french-language
45. Chakra demo video (YouTube) — https://www.youtube.com/watch?v=96pc5eEltTU
46. "Blocking ChatGPT in Real Time: Configuring Tab-Proctoring and Secure-Mode Workflows" (HackerRank guide) — https://www.hackerrank.com/writing/blocking-chatgpt-hackerrank-proctoring-secure-mode-guide
