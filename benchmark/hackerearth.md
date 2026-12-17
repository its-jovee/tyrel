# HackerEarth — Assessments, FaceCode, OnScreen, Hackathons
> HackerEarth is an India/US technical-hiring platform. It sells proctored coding tests, live and AI-led interviews, and fully managed hackathons to employers. It also runs a free developer community with practice problems, Elo-rated contests, badges and leaderboards. In 2026 it rebranded as "the evaluation layer for humans and AI" [1].

![HackerEarth homepage on an iPhone 13 viewport, December 2026: "The evaluation layer for humans and AI"](assets/hackerearth/home-mobile.png)

| | |
|---|---|
| Website | https://www.hackerearth.com |
| HQ / founded | Founded Nov 2012 as MyCareerStack by IIT Roorkee alumni Sachin Gupta and Vivek Prakash [28]. Wikipedia lists HQ as San Francisco, with Bangalore as a base [28]. The 2026 site footer says "Sunnyvale · Bengaluru · Remote worldwide" [1]. |
| Ownership / funding | Private and VC-backed. Reported rounds: about $0.5M seed (Prime, 2014); $4.5M Series A led by DHI Group (2017) [29]; $6.5M Series B led by Jo Hirao's family office (Dec 2018 per Wikipedia) [28]. Total is about $11.5M across three rounds, and no later rounds were found [28][31]. CEO since July 2024 is Vikas Aditya; co-founder Sachin Gupta became Executive Chairman. About a year before that, roughly 8% of staff were laid off [30]. A third party reports FY23 revenue of ₹69.5 crore and profit of ₹8.2 crore, but names no filing as its source [31]. |
| Size (employees) | Not public. Third-party estimates run from about 290 to 504 [32][33]. |
| Category | Technical skills assessment and developer engagement. It is expanding into AI interviews, psychometrics, workforce "skills intelligence" and AI-model evaluation [1]. |
| Primary buyer | Tech recruiters, engineering hiring managers and campus/university hiring teams. DevRel and marketing buy hackathons, and L&D buys upskilling [1][6]. |
| Pricing model | Self-serve SaaS, charged only for attempted tests [7]. Growth is $99/mo (10 credits, Assessments + FaceCode, 5K+ questions). Scale is $399/mo (25 credits, 20K+ questions, ATS integrations). Enterprise is custom (25K+ questions, global benchmarking, API, SSO) [7]. OnScreen AI interviews start at $129/mo for 10 interviews [4]. Hackathons are scoped per project: "under five thousand dollars" for internal events, "six figures" for large external ones [6]. |
| Languages / Brazil presence | The interface and content are in English. The "40+ languages" figure refers to programming languages [2]. No Portuguese UI or Brazilian content was found. The only Brazil touchpoint is a case study on the **Collegiate Cup Brazil**, a university contest co-run with URI Online Judge; its year is not stated [26]. |

---

## What they do

HackerEarth has two sides on one data platform:

1. **Employer side ("Recruit")** [1][2]:
   - **Technical Assessments**: take-home coding and real-work tests.
   - **FaceCode**: live panel coding interviews.
   - **OnScreen**: an asynchronous AI-avatar interviewer, launched April 2026 [34].
   - **Psychometric assessments**: cognitive, personality, integrity and situational-judgement tests.
   - **Hackathons and hiring challenges**: run as a managed service.
   - **SkillsGraph / BootCamp**: workforce skills and L&D products.
   - **VibeCode Arena**: also pitched to AI labs as model evaluation.
2. **Developer side ("community")** [9][10][11]:
   - Practice problems and Codemonk tracks.
   - Mock assessments and AI mock interviews.
   - Compete: hackathons and rated contests.
   - Jobs, a resume builder, and a global leaderboard.
   - HackerEarth claims **10M+ developers**, **150M+ solutions evaluated**, **1,000+ skills** and **500+ enterprise customers** [1].

![Homepage stat block on mobile: 1000+ skills covered, 10M+ developers, 500+ enterprise customers (vendor claims), in mono-caps labels on black](assets/hackerearth/home-mobile-2.png)

The 2026 pitch says every product shares one rubric-based "evaluation layer". The company claims this makes a score mean the same thing everywhere: "'Top 10%' means top 10% against the industry" [1].

![HackerEarth's "Evaluation Layer" diagram: assessments, OnScreen, FaceCode and AI-skill sessions feed one multi-dimensional score (Correctness, Quality, AI-Likeness, Integrity → 75), which drives hiring, benchmarking ("Top 8% vs 10M+ devs") and upskilling](assets/hackerearth/eval-layer-diagram.png)

*Marketing visual from the homepage [1]. Note that **"AI-Likeness"** is one of the four headline score dimensions.*

## How it works

**Recruiter flow (assessments)** [2][7][18]
1. Build a test from 200+ role templates, filter the library by skill and seniority, or write your own questions. "Health scores" flag questions that have leaked or decayed.
2. Choose the integrity mode per test. **Closed-book** uses lockdown, blocks AI and detects AI-written code. **AI-augmented** verifies identity and lets candidates use Copilot, Claude or GPT while the platform scores how they use them.
3. Invite candidates in bulk. Reminders go out automatically.
4. Read the report: a multi-dimensional score benchmarked against "10M+ developers", plus integrity flags. Results sync to Workday, Greenhouse, Lever, Ashby, iCIMS, SmartRecruiters and others.
5. Shortlist, then move candidates to a live **FaceCode** panel or an **OnScreen** AI interview.

![Recruiter funnel mockup: 212 invited → 81 attempted (62% drop) → 52 shortlisted, with each candidate shown as score + integrity badge + "Move to Round-2 / Schedule OnScreen / Reject"](assets/hackerearth/recruiter-candidate-funnel.png)

*Product mockup from /recruit/assessments [2]. Even in HackerEarth's own demo, 62% of invited candidates never start the test.*

**Candidate flow (assessment)** [2][16][20][21]
- The candidate gets a link by email and runs a system check (browser, webcam, screen over 768px, cookies). The Smart Browser app is optional and runs only on Windows/macOS.
- A practice run is available, then the timed test: a full VS Code environment with terminal and multi-file projects for real-work tasks, or a classic code editor for algorithms.
- Proctoring runs throughout: random webcam snapshots, tab-switch warnings with logout after a set number (default 5), and optional audio recording. Any results the candidate sees depend on recruiter settings (see "What the candidate gets back").

**Live and AI interviews**
- **FaceCode** [5]: a shared IDE with panels of up to 5 interviewers and a private interviewer chat the candidate can't see. It has a diagram board for system design, a full replay of how the code was typed, and an AI summary "ready before the panel logs off".
- **OnScreen** [4][34]: a "lifelike avatar" runs a voice and video interview at any hour.
  1. KYC identity check first: government ID (DigiLocker in India), face match and liveness.
  2. Adaptive follow-up questions within a "deterministic framework".
  3. For technical roles, the candidate codes in a live IDE during the conversation.
  4. The output is a report with competency scores, a transcript with the key exchanges highlighted, the code, and integrity signals.

![FaceCode live panel: question on the left, shared C editor in the middle, candidate + three interviewers on video on the right, with Notes/Score/Chats controls](assets/hackerearth/facecode-panel-interview.png)

![OnScreen AI interview: transcript of the AI interviewer ("let's see that in code") beside the candidate's live Python editor, with AI avatar and candidate video tiles](assets/hackerearth/onscreen-ai-interview.png)

**Where it sits in the funnel.** Hackathons and hiring challenges sit at the top: sourcing and employer brand. Assessments and OnScreen handle screening, and FaceCode is the final technical round [1][6]. SkillsGraph and BootCamp extend the platform to existing employees [1].

## The challenges and gamification

The game-like parts live on the **developer side and in hackathons**. The employer-side assessment itself is a timed, proctored exam with no game mechanics.

**1. Hackathons and hiring challenges: a sourcing game** [6][8][24][25]
- HackerEarth claims **6,000+ hackathons** run, with participants from 133 countries and 450+ universities [6]. They are sold in three "plays": developer adoption (DevRel), hiring challenges, and internal innovation [6].
- The live Compete page (Dec 2026) leads with sponsor-branded events and prize pools, for example "contextcon" by meko/YugabyteDB with a **$10,000 total prize pool** [8].
- **Hiring challenges** turn a contest into a ranked shortlist. "Every submission is scored automatically, so you finish with a ranked list of people who can actually do the work" [6].
- In "The Big Code" campus case study, a three-week funnel went from open registration → 15,000 → 1,500 → 50 hackathon finalists → 15 live presenters. Ties were broken on **completion time and plagiarism percentage** [24].
- **Developer-adoption hackathons**: Microsoft's Azure hackathon drew 9,620 participants from 36 countries over two months and produced 773 ideas and 75 prototypes [25].
- Afterwards, the company reviews shortlisted code and résumés and contacts the people it picks [22].

![Compete page on mobile (Dec 2026): "Compete. Sharpen your skills with coding events from top companies", featured event with a $10,000 prize pool](assets/hackerearth/challenges-mobile.png)

![Compete page (marketing render): sponsor-branded hackathons from GSMA/Nokia, Tesco Media & dunnhumby, Stride Ventures, StudyIn and HackerEarth, plus a "Host your own hackathon" upsell](assets/hackerearth/compete-page-desktop.png)

**2. Community progression system** [9][10][14][15]
- **Points**: 20, 30 or 50 base points for Easy, Medium or Hard problems, and 1.5× in contests and public hiring challenges. Viewing the editorial or someone else's solution earns no points [15].
- **Level badges** run from *Novice* (40 points) to *Demigod* (25,000). Topic and language badges have up to six levels and show on public profiles [15].
- **Elo ratings** start at 1500 and split into Div 1 (1800+) and Div 2. Three rated contests run monthly: a 3-hour *Easy* on the 1st, a 24-hour *Clash* on the second Saturday, and a one-week *Circuits* on the third Friday. Ratings don't currently decay with inactivity [14].
- The **leaderboard** has tabs for Rated Contests, Basic Programming, Algorithms, Data Structures and Mathematics, and filters by **school, company and country** [9].
- Each **practice problem** shows its attempt count, acceptance rate, points and difficulty [10]. There are also Codemonk learning tracks and mock assessments [10][11].

![Global leaderboard on mobile: tabs by domain, filters by School / Company / Country; the rating column is cut off at phone width](assets/hackerearth/leaderboard-mobile.png)

**3. VibeCode Arena: "Beat the AI"** [13]
- A newer format (Oct 27 – Nov 16, 2025) with the line "AI can code. But can you code better than AI?"
- It had three stages:
  - **Evaluate**: upvote the best AI solution and explain why (up to 2,000 pts).
  - **Challenge**: improve AI-generated code, with bonus points for beating the AI's score (up to 4,000).
  - **Create**: write new challenge prompts (up to 4,000).
- Humans and AI models share one leaderboard. Scoring covers functionality, performance, maintainability, security and **elegance**.
- Prizes totalled ₹50,000, and the top 50 received an "AI-Ready Developer" certificate. There is a "Challenge Friends" referral link.

![VibeCode Arena challenge page on mobile: "Take AI-generated code and make it better… Earn points for improvements, and even more if you outperform the AI" (Submit improved code = 100 pts; Beat the AI's score = bonus)](assets/hackerearth/vibecode-arena-points-mobile.png)

**4. AI mock interviews for developers** [12]. A free catalogue of AI-run practice interviews (e.g., "Junior Python Dev · 30m · Easy", "Backend Dev – Django · 40m · Medium"). This is the candidate-side mirror of OnScreen.

![AI Interviews page on mobile: "Practice with AI-powered mock interviews", cards per role with duration and difficulty](assets/hackerearth/ai-mock-interviews-mobile.png)

**Compared with HackerRank.** HackerRank claims a bigger community: 26M+ developers on its site [38], and 30M+ developers with 3,000+ business customers per TechCrunch, Oct 2026 [39]. HackerEarth claims 10M+ developers and 500+ enterprises [1]. HackerRank's candidate draw is a **portable certification**, which HackerEarth's own comparison post admits it lacks [27]. HackerEarth's draw is **managed, sponsor-funded hackathons with cash prizes**. Both shipped AI interviewers in 2026 [34][39].

## Behavioral and process signals

HackerEarth logs a lot beyond correctness. Its marketing says so directly: "**Process, not just output.** How a candidate gets to the answer tells you more than the answer itself" [2]. Almost all of this data goes into **integrity checks and recruiter decisions**, not into feedback for the candidate.

| Signal | Where | What it's used for |
|---|---|---|
| **Keystroke-level code playback** ("records every keystroke as a video") | Assessments, FaceCode [5][23] | Replaying "where they got stuck, how they debugged, what they changed" [5]. A paste shows up as one large insertion. "Long blocks inserted at once" with no exploration or corrections is treated as a sign of AI-written code [23]. |
| **Attempts per question**, runtime, memory, time/space complexity | Assessment report [17] | Shown next to the best submission (e.g., "Correct · Python 3 · 3 attempts") [2] |
| **Code quality** (maintainability, reliability, security, cyclomatic complexity) | Assessment report [2] | "Two candidates pass the same tests, and only one writes code your team would merge" [2] |
| **Test time analysis**: invite, start and end times, duration used, pacing | Report [17] | The mockup reads: "94 of 120 min used. Steady pace, no end-of-test rush — consistent with authentic problem-solving" [2]. **Pacing is read as an authenticity signal.** |
| **Tab switches / leaving full screen** (default 5 warnings, then logout); Smart Browser gives 10 seconds to return | Proctoring [16][21] | Integrity index |
| **Random webcam snapshots** (e.g., "3 of 881 snapshots flagged"), leaving the webcam frame, multiple faces | Proctoring [2][16][23] | Integrity index, reviewable frame by frame |
| **Audio recording** with flagged segments | Report (optional) [17] | Review by test admins |
| **Copy-paste events**, **internet and cross-candidate plagiarism**, **AI-likeness** of code and language | Assessments, OnScreen [1][2][4] | Integrity flags. "AI-Likeness" is a headline score dimension [1]. |
| **IP changes, virtual machines, multiple monitors, remote desktop** | Smart Browser [21][23] | Block or flag |
| **ID verification**: document, face match, liveness, re-checked during the session | OnScreen, high-stakes tests [4] | Prevent proxy candidates and deepfakes |
| **Phone usage** seen on camera | OnScreen proctoring [4] | Flagged as an issue (see screenshot below) |
| **How the candidate uses AI**: prompt quality, checking AI output, "the moments they overrule the machine" | AI-augmented assessments [2] | Scored as "AI fluency" |
| **Interview behavior**: "communication clarity, collaboration style, problem approach" | FaceCode AI summary [5] | Recruiter-only summary |
| **Completion as intent**: "only serious applicants tend to complete the process — which itself is a useful signal" | OnScreen [4] | Funnel filter |
| **Question health**: solve rate, score distribution, discrimination index, leak status | Question analytics [2] | Recalibrating and rotating questions |
| **Community behavior**: viewing the editorial (forfeits points), contest results (Elo), acceptance rates | Developer side [10][14][15] | Gamification and public ranking |

![Report mockup: Total score 118/125, "Top 5% of 51,655 candidates" global benchmark, plus six integrity cards: Integrity index, Proctoring (tabs switched 0/5), Candidate snapshots (3 of 881 flagged), Internet plagiarism, Cross-candidate plagiarism, Test time analysis ("steady pace, no end-of-test rush")](assets/hackerearth/report-integrity-signals.png)

![Per-question report: Correct · Python 3 · 3 attempts; code quality 8/10 split into Maintainability, Reliability, Security, Cyclomatic complexity; time/space complexity, memory, runtime](assets/hackerearth/report-code-quality.png)

![OnScreen proctoring settings: AI Likeness Detection; Enforcement Candidate Video ("flag issues like missing or multiple candidates, and mobile phone usage"); Smart Browser; ID Verification](assets/hackerearth/onscreen-proctoring-settings.png)

**One notable restraint.** OnScreen explicitly refuses to score faces, body language, tone or sentiment. HackerEarth calls doing so "automating the oldest bias in hiring" and cites NYC Local Law 144, Illinois' AI Video Interview Act and the EU AI Act [4]. FaceCode's AI summary does still capture soft "behavioral signals" such as communication clarity and collaboration style [5].

## Science and validity

**What HackerEarth claims** [1][2][3]:
- Rubrics are "evaluated by I/O psychologists".
- Questions are calibrated on "hundreds of thousands of attempts", with discrimination indices tracked.
- Scores are benchmarked against 10M+ developers.
- It runs periodic adverse-impact studies.
- Tests are WCAG 2.1 AA and "designed to support" EEOC, OFCCP, ADA, the Uniform Guidelines and APA standards.
- The homepage also claims ISO 42001 (AI management system).

**Psychometrics.** The product is pitched as "Skills get people hired. Behavior decides if they stay." It covers cognitive ability, personality, integrity, situational judgement, office skills and interests [3]. HackerEarth claims 3M+ soft-skill assessments administered, an "87% reduction in turnover", "60% faster time to hire" and a "99% candidate completion rate", with no method stated [3]. The page does not say who built the item bank.

**Independent evidence.** None found. There is no published technical manual and no peer-reviewed validity study. Validation and fairness documentation is "available on request" or sold as a professional service [3].

**Inconsistencies in the public material**
- SOC 2 Type II is "audited" on the homepage [1] but "in progress" on the assessments page [2].
- The psychometric FAQ answers the pricing question with OnScreen interview pricing, at different numbers ($99 vs $129) [3][4].
- A 2026 comparison post went live with internal notes still in the text: "pending Brand Guardian review", "pending RevOps confirmation" [27].

![Psychometric report mockup: 71st percentile overall; bipolar trait sliders (Skeptical↔Trusting 86, Careless↔Dutiful 86, Extraversion 98, Worrier↔Confident 25 shown in red "Caution", Narrow↔Open-minded 58)](assets/hackerearth/psychometric-personality-report.png)

*From /recruit/psychometric-assessments [3]. Traits are colour-coded Caution / Moderate / High, so being a "worrier" shows up red as a risk.*

## What the candidate gets back

Very little, unless the employer opts in.

- **Assessments.** Reports are built for recruiters. The help centre says the report "is generated for recruiters to share with candidates" [17], and that in Email & Report settings "you can also choose to send the assessment report to the candidate" [18]. Sending it is the recruiter's choice; no default was found. Reviewers on G2 (as syndicated on AWS Marketplace) ask for test cases to understand "the reason for failure" and for "more detailed explanations" afterwards [35].
- **FaceCode.** The AI summary is explicitly hidden: "Candidates do not see the summary" [5].
- **OnScreen.** The candidate gets scheduling freedom ("interview whenever they're ready") and optional practice runs [4]. No candidate-facing report is described [4].
- **Psychometrics.** Reports go to hiring managers: suitability, comparisons, predicted behaviors, an interview guide [3]. A candidate copy isn't described. For current employees, the pitch is that results "highlight strengths, work styles, and growth areas" [3].
- **Hiring challenges.** Shortlisted participants get an email, then wait for the company to review their code and CV. The help centre has an FAQ titled "I received an email that I was shortlisted but I haven't received a call yet" [22].
- **The community is where candidates actually get rewarded**: points, badges, an Elo rating, leaderboard rank, cash prizes, certificates (e.g., VibeCode Arena's "AI-Ready Developer" for the top 50), free AI mock interviews, a resume builder and job listings [9][12][13][14][15]. Developer testimonials stress "problem-solving", "confidence" and "national grand finales" [11].

**Sentiment, limited evidence.**
- G2 rates HackerEarth Assessments about 4.5/5 from roughly 600 reviews, mostly from recruiters. Recurring complaints are strict time limits, limited IDE features, and the interface feeling "cluttered or overwhelming" under time pressure [35][36].
- Reddit could not be accessed for this profile.
- A 2022 Codeforces thread describes a problem setter's fee arriving only after repeated emails [37].

## Clients and case studies

- **Homepage logos** [1]: Google, Microsoft, Amazon, Barclays, Swiggy, Siemens, Brillio, Broadridge.
- **FaceCode** [5]: a quote from May Mobility (Jeff Sterniak, Senior Autonomy Engineering Manager). The page also names "Google, Microsoft, Elastic" as platform customers.
- **OnScreen** [4][34]: Discover Dollar (Pawan Kuldip, Head of HR). He says roles now close "within three to four weeks". HackerEarth also says one unnamed enterprise interviewed **2,000+ candidates in one weekend**.
- **Hackathons**:
  - **Microsoft Azure**: 9,620 participants, 773 ideas, 75 prototypes [25].
  - **"The Big Code"**: an unnamed national campus challenge in India, with 15,000 qualifiers down to 15 finalists in three weeks [24].
  - Live and past sponsors on Compete include **GSMA/Nokia, Tesco Media & dunnhumby, Stride Ventures, StudyIn and meko/YugabyteDB** [8].
- **Brazil**: Collegiate Cup Brazil with URI Online Judge. The best 100 university teams reached the finals, and the named winner was from ITA. The year is not stated [26].
- **Upskilling**: an unnamed "Fortune 1000 firm" paired a 47-course programme with HackerEarth assessments [1].

## Look, feel and tone

- **2026 marketing site** [1][2][4]:
  - Warm off-white background, near-black type and one **orange accent**.
  - Fonts: *Bricolage Grotesque* headlines, *Geist* body, and *JetBrains Mono* for uppercase spaced-out labels (loaded from Google Fonts in the page source).
  - A crosshair/target icon recurs, and big "10M+ / 150M+" stat blocks.
  - Product mockups use dark navy with lime-green highlights ("118/125 · Top 5%").
  - The responsive layout holds up on a phone (see hero).
- **Voice: buyer-first, defensive and legalistic.** Examples: "Interview every candidate. **Defend every decision.**"; "Integrity that holds up"; "Nothing you'd have to explain to a regulator or a rejected candidate's lawyer" [4]. Candidates show up as integrity badges and **Reject** buttons [2]. The proctoring copy treats the candidate as a likely cheater.
- **Developer community** [8][9][10][12]:
  - An older, plainer app with a sidebar (Dashboard, Learn, Practice, AI Interviews, Compete, Jobs, VibeCode Arena, Resume Builder, Leaderboard) and a theme toggle.
  - Hackathon art is neon sci-fi: robots, glowing visors, "TOTAL PRIZE POOL" badges.
  - Tables don't fit at phone width; the leaderboard rating column is clipped.
- **Mobile**:
  - The help centre says: "HackerEarth is a **desktop-first** platform so all pages may not be mobile optimized" [19].
  - Tests need a screen over 768px [20]. Smart Browser supports only Windows and macOS [21].
  - OnScreen proctoring treats a **phone on camera as a cheating flag** [4].
  - Only the psychometric product claims "any device" [3].
- **AI-search marketing**: every product page ends with an "Ask an AI" block of pre-written prompts that open ChatGPT, Claude, Perplexity, Google AI or Grok with the HackerEarth URL [1][2].

## Takeaways for Tynel

- **The most relevant insight: process traces really do tell people apart, but HackerEarth uses them against the person and never shows them to the person.** Its richest data is *how* someone got to an answer, not the answer itself: keystroke replay, attempts, pacing ("no end-of-test rush"), when someone overrules the AI, what they do after a failed run [2][5][23]. They admit that two people with the same result can differ completely. All of it feeds recruiter-only integrity checks and hidden summaries [5][17]. Tynel can log the same kind of micro-behavior (first move, hesitation, revisits, what happens after a loss) and **turn it into a mirror that shows the user their own trace in the moment**. That is the "meaningful thing back" HackerEarth never delivers.
- **Borrow OnScreen's clear refusal.** "We score what you *do*, never how you look or sound" [4] is a credible trust line for a user who didn't ask for a game. Tynel should say plainly what it reads (choices and order) and what it ignores (face, voice, typing speed). It should never frame its data as policing.
- **Avoid the surveillance tone entirely.** Integrity indices, "881 snapshots", phones flagged as cheating, and red "Caution" on *Worrier* [2][3][4] are built for an employer's audit. In a 3-minute game after a coaching chat, even a hint of that look would confirm the user's doubts.
- **Hackathon sourcing works on extrinsic stakes Tynel doesn't have.** HackerEarth's game layer runs on prize pools ($10k), job shortlists and public Elo ranks against 10M developers, over contests lasting 3 hours to 3 weeks [8][13][14]. Tynel has 3 minutes and no prize. The hook has to be **curiosity about yourself and an instant payoff**, not rank. Comparing users with each other would create anxiety. Compare the user with themselves, or with Thomas's expectation.
- **Steal the "Beat the AI" frame, aimed at Thomas.** VibeCode Arena's pull is a human against a model's guess [13]. For Tynel: Thomas privately predicts, from the chat, what the user will do, and the game reveals where the user surprised him. That gap is a personal, non-judgmental insight, and it ties the game to the first conversation.
- **Use bipolar spectra, not percentiles or traffic lights.** The Skeptical↔Trusting slider is a readable output format [3]. Keep both ends valued (e.g., *Protect ↔ Expand*), drop the red/amber/green, and skip "Top 5% of 51,655", which suits recruiters, not someone being coached.
- **Phone-first is open ground.** HackerEarth says it is desktop-first, needs screens over 768px, and treats phones as a risk [4][19][20]. No major tech-assessment player shows a native, thumb-friendly behavioral format here. Tynel's portrait, one-hand, 3-minute flow is a real gap, and so is Portuguese: none was found [26].
- **The drop-off warning comes from their own mockup.** 62% of invited candidates never start the test [2]. People with no stake don't start long, formal evaluations. Tynel's game must feel optional, last seconds per step, and reward the first tap right away.

## Sources

1. HackerEarth homepage — https://www.hackerearth.com/
2. Technical Assessments — https://www.hackerearth.com/recruit/assessments
3. Psychometric Assessments — https://www.hackerearth.com/recruit/psychometric-assessments
4. OnScreen AI Interviews — https://www.hackerearth.com/ai/onscreen/
5. FaceCode — https://www.hackerearth.com/recruit/facecode/
6. Hackathons — https://www.hackerearth.com/recruit/hackathons/
7. Pricing — https://www.hackerearth.com/recruit/pricing/
8. Compete (challenges) — https://www.hackerearth.com/challenges/
9. Leaderboard — https://www.hackerearth.com/leaderboard/
10. Practice — https://www.hackerearth.com/community/practice/
11. For developers — https://www.hackerearth.com/for-developers
12. AI mock interviews (developers) — https://www.hackerearth.com/community/ai-interviews/
13. VibeCode Arena – Beat the AI Challenge — https://www.hackerearth.com/vibecode-arena-beat-the-ai-challenge
14. HackerEarth Ratings (developer wiki) — https://www.hackerearth.com/docs/wiki/developers/hackerearth-ratings
15. Points and Badges on HackerEarth (developer wiki; content as indexed by search, page body is JS-rendered) — https://www.hackerearth.com/docs/wiki/developers/points-and-badges-on-hackerearth/
16. Help: Making the right proctoring settings — https://help.hackerearth.com/hc/en-us/articles/360003452853-making-the-right-proctoring-settings
17. Help: General components of a candidate assessment report — https://help.hackerearth.com/hc/en-us/articles/360004080654-general-components-of-a-candidate-assessment-report
18. Help: Test settings — https://help.hackerearth.com/hc/en-us/articles/360002887413-test-settings
19. Help: Is the HackerEarth platform mobile friendly? — https://help.hackerearth.com/hc/en-us/articles/360002655234-is-the-hackerearth-platform-mobile-friendly-
20. Help: Minimum requirements — https://help.hackerearth.com/hc/en-us/articles/360007253113-minimum-requirements
21. Help: Smart Browser — https://help.hackerearth.com/smart-browser
22. Help: "I was shortlisted but haven't received a call yet" — https://help.hackerearth.com/hc/en-us/articles/360002677633-I-received-an-email-that-I-was-shortlisted-but-I-haven-t-received-a-call-yet-
23. HackerEarth blog: Top 11 strategies to prevent cheating (code playback, tab switches, etc.) — https://www.hackerearth.com/blog/fixes-on-how-candidates-cheat-online-assessments
24. Case study: Campus hiring at national scale ("The Big Code") — https://www.hackerearth.com/recruit/customers/campus-hiring-at-national-scale-run-on-one-assessment-platform
25. Case study: Microsoft Azure hackathon — https://www.hackerearth.com/recruit/customers/microsoft-azure-hackathon
26. Case study: Collegiate Cup Brazil — https://webflow.hackerearth.com/recruit/customers/collegiate-cup-brazil
27. HackerEarth blog: HackerEarth vs HackerRank (2026, vendor content) — https://www.hackerearth.com/blog/best-hackerrank-alternative-hackerearth-vs-hackerrank-for-technical-hiring-2026
28. Wikipedia: HackerEarth — https://en.wikipedia.org/wiki/HackerEarth
29. TechCrunch (2017): HackerEarth Series A — https://techcrunch.com/2017/04/12/hackerearth-series-a/
30. Inc42 (Jul 2024): Leadership reshuffle, Vikas Aditya CEO — https://inc42.com/buzz/hackerearth-reshuffle-sachin-gupta-moves-to-chairman-role-vikas-aditya-roped-in-as-ceo
31. Indian Startup Times: HackerEarth deep dive (FY23 financials, funding) — https://www.indianstartuptimes.com/?p=26274
32. LeadIQ: HackerEarth headcount estimate — https://leadiq.com/c/hackerearth/5a1d9728230000520085bc44
33. Built In: HackerEarth — https://builtin.com/company/hackerearth
34. IT Brief Australia (16 Apr 2026): HackerEarth launches OnScreen — https://itbrief.com.au/story/hackerearth-launches-ai-interview-tool-for-technical-hiring
35. AWS Marketplace (G2-syndicated reviews of HackerEarth Assessments) — https://aws.amazon.com/marketplace/reviews/reviews-list/prodview-44oenomzgblle?page=1
36. G2: HackerEarth Assessments reviews — https://www.g2.com/products/hackerearth-assessments/reviews
37. Codeforces: "My experience as a problem setter at HackerEarth" (2022) — https://mirror.codeforces.com/topic/105202/en3
38. HackerRank homepage (community claim) — https://www.hackerrank.com/
39. TechCrunch (5 Oct 2026): HackerRank's AI interviewer — https://techcrunch.com/2026/10/05/hackerranks-ai-interviewer-offers-a-glimpse-into-what-job-interviews-could-become/
