# Competitive benchmark

Eleven companies that use games, game-like tasks or AI to judge people for hiring, read against our brief: a ~3-minute, phone-first game inside Tynel that learns **one** true thing about a Brazilian professional from what they **do**, and gives them something back.

Each company has its own file with how it works, its games, the science behind it, clients, look and tone, Tynel takeaways and numbered sources. This page compares them and pulls out what matters for us.

Research done in December 2026 from public sources only (no accounts, demos or forms). 153 images in [assets/](assets/). Vendor claims are labelled as such inside each file.

## My take

To me, Harver has the coolest games. The balloon game is cool, and so is the one where you exchange money with someone else. But they're buried among some very boring cognitive and reflex-based games.

Harver's set, split that way ([details](harver.md#the-games)):

- **Choice games — the good ones.** *Balloon*: pump for more money or bank it before it pops. *Money Exchange 1*: send money to a partner, it triples, and you see what comes back (trust). *Money Exchange 2*: share or take from a partner (fairness). *Easy or Hard*: a small sure reward or a bigger, riskier one. *Cards*: four decks with hidden odds (dropped in 2026).
- **Reflex, attention and memory tasks — the boring ones.** Arrows, Stop, Keypress, Lengths, Digits, Faces, the Tower puzzle, plus an optional 4-game reasoning pack.

The good ones are all decisions with something at stake and no right answer — which is what our brief asks for.

![Harver's balloon game](assets/harver/balloon-game-official.png)
![Money Exchange: sending money to an anonymous partner (JobTestPrep practice version)](assets/harver/money-exchange-jobtestprep.png)

## The short version

- **Nobody gives the player the reading.** Every product here is paid for by an employer, and the person who plays gets a "submitted" screen, a pass/fail, or a generic trait sheet. The rich interpretation goes to the recruiter. A game whose main output is the player's own reading, owned by them, is a gap no one in this set fills.
- **The closest mechanics exist, but they're buried inside long tests.** The balloon task (Harver), "probe or commit" hidden rules (Talegent), token budgets (McKinsey), skip/reset and three-strike rules (Criteria) all expose the behaviors in our brief. Each is one 2–4 minute piece of a 15–95 minute battery.
- **Most measure ability, not style.** If a game has a right answer, a doubtful user will try to find it. The products that read *style* (Harver, Equalture's Bird Spotting and Ferry) use two-ended scales where both ends are fine. That's the model for us.
- **Process data is collected everywhere and shown to no one.** McKinsey, HackerRank, HackerEarth and MeritTrac all log the path, not just the answer (clicks, order, timing, retries). They use it to score or police the person. Nobody hands it back as a mirror.
- **Phone + Portuguese + 3 minutes is open ground.** Only McKinsey Solve runs in Latin-American Portuguese (desktop only, 65–95 min). Harver had pt-BR in its old product. No one here has Brazilian clients for a game product, and none built a portrait-phone game that short.

## At a glance

| Company | What it is | What the game watches | Length | Phone | What the player gets back | Brazil / PT |
|---|---|---|---|---|---|---|
| [Harver](harver.md) (ex-pymetrics) | Behavioral games for volume hiring | Choices in ~11 lab tasks (balloon risk, trust, effort…) → 16 factors | ~25 min battery; balloon ≈4 min | Responsive since Dec 2026 | Two-ended trait report; never sees their fit | Old product had pt-BR; no BR clients |
| [Equalture](equalture.md) | Neuropsych lab tasks in cute mobile skins | One task → one two-ended trait (flexibility, planning, speed vs accuracy) | 2–3 min per game; 15–45 min battery | Yes, portrait | "Career tips" + an article link | "Portuguese" listed; no BR presence |
| [McKinsey Solve](mckinsey-solve.md) | In-house problem-solving simulation | Outcome **and** process (clicks, order, exploration, time) | 65–95 min | No (PC/Mac) | Pass/fail; percentile on request | Latin-American Portuguese; used in Brazil since 2019 |
| [Talegent](talegent.md) (Gamify) | Cognitive tests with a game skin | Immersify: probe-before-commit, learning rate per hidden rule | 30–45 min session | Landscape only | Per-puzzle stats card ("Experimentation: 18") | None |
| [Criteria](criteria.md) | Timed ability games (cognitive, emotional intelligence) | Correct taps, errors, response time → percentile | GAME 5–6 min; Cognify 10–15; Emotify 20 | GAME yes; others weak | "Sent to the employer" | English/Turkish only |
| [The Talent Games](the-talent-games.md) | Gamified mass screening for graduate programs | Correct/incorrect + time per item | ~2 min per mini-game | Portrait art, but tells people to use desktop | Mostly nothing | None (Pakistan-based, not Brazilian) |
| [Ranj](ranj.md) | Custom narrative serious-games studio | ~150 data points + a psychologist (Kumara) | Up to ~3 hours | No | Report to candidate **first**, shared only with consent | None |
| [HackerRank](hackerrank.md) | Coding tests, AI interviewer, dev community | Keystroke replay, AI-chat transcript, tab/webcam proctoring | 30–90 min | No | Employer decides; community gets badges, certificates | No PT UI; Nubank is a client |
| [HackerEarth](hackerearth.md) | Coding tests, hackathons, AI interviews | Keystroke replay, pacing, tab switches, "AI-likeness" | Tests 1–2 h; hackathons days–weeks | Desktop-first (>768px) | Report only if recruiter enables it | No PT |
| [MeritTrac](merittrac.md) | Indian proctored exam delivery | Proctoring events → "credibility score" | Exam length | Laptop only in practice | "Successfully submitted" | None |
| [Juicebox](juicebox.md) | AI sourcing / people search (no games) | Nothing behavioral — public profiles + who the company hired before | — | — | An AI cold email | English only; no LGPD mention; Nubank logo |

## How they cluster

- **Behavioral "style" games (closest to us):** Harver, Equalture. One lab task per game, read as a trait with two good ends.
- **Process-scored simulations:** McKinsey Solve, Talegent Immersify. The path to the answer matters more than the answer.
- **Ability tests with a game skin:** Criteria, The Talent Games, the rest of Talegent. Right answers, timers, percentiles.
- **Narrative custom builds:** Ranj. High fidelity, months to build, a human in the loop.
- **Technical assessment + surveillance-grade process logging:** HackerRank, HackerEarth, MeritTrac.
- **The recruiter-side mirror of Tynel:** Juicebox. AI agents that judge people from their public footprint alone. It shows what companies currently *can't* see: first-hand evidence of how someone decides.

## Mechanics worth borrowing, by construct

The brief's four example constructs, and the best reference for each.

| Construct | Reference mechanic | Where | What to change for Tynel |
|---|---|---|---|
| **Risk after a mistake** | Balloon pumping (BART): pump for more money or bank it; balloons pop at random | [Harver](harver.md#the-games) | One colour, 12–15 balloons, a **scripted early pop**, then compare pumping after the pop to the person's own earlier pumping. ~90 s, no comparison group needed |
| | Three-strike rule; bubbles that shake before bursting | [Criteria](criteria.md#the-games) | Make "what you do after strike one" the reading, not the score |
| **What you do first when nobody says where to start** | "First morning as CEO": running clock, tasks and messages arriving from people with different agendas | [Ranj](ranj.md#the-games) (Kumara) | One phone screen of 4–5 WhatsApp-style notifications; log which is opened first, delay before the first tap, what's left unopened |
| | Open field with no instructions (HackerRank's AI interviewer does the opposite — it forces a plan first) | [HackerRank](hackerrank.md#takeaways-for-tynel) | Leave the start truly open and log the first action |
| **Go deep vs. open many** | Colleagues who each follow one hidden rule; test them or commit | [Talegent](talegent.md#the-games) (Immersify) | Read probe-vs-commit as a style with no correct way to play |
| | Scarce budgets: pick 3 microbes; 3/3/2 "Explore" tokens | [McKinsey Solve](mckinsey-solve.md#the-games) | A small token budget on one screen forces the trade-off in seconds |
| **Safety vs. growth** | Easy task vs. hard task at a stated chance of winning | [Harver](harver.md#the-games) | Use R$ or a "growth" currency tied to what the person told Thomas |

![Talegent Immersify feedback card showing time, experimentation and attempts](assets/talegent/08-immersify-feedback-nailed-it.jpg)
*Talegent Immersify logs whether people test before committing, then shows a raw number with no meaning attached.*

![McKinsey Solve Sea Wolf: choose 3 microbes to treat a site](assets/mckinsey-solve/sea-wolf-treatment.jpg)
*McKinsey Sea Wolf (via MConsultingPrep): a hard cap of 3 choices makes the strategy visible.*

## Result screens worth borrowing

What the person sees at the end is where everyone is weakest, so it's where we can be best.

- **Two ends, both fine.** Harver's "Biased towards action ↔ Methodical", followed by definition, your result, strengths and how to use them. HackerEarth's "Skeptical ↔ Trusting" slider (minus their red "Caution" colouring).
- **Verdict → one reason → the moment that proves it.** HackerRank's AI-fluency card ("Vague prompt, no technical context · transcript +0:42") and Juicebox's "Why we matched" panel (criterion → verdict → one line of evidence). For us: "at 0:41 you lost a round and went bigger."
- **Show the arithmetic.** MeritTrac turns logged events into one number and shows exactly which events moved it. Same transparency, opposite purpose: "you opened 4 of 6 before committing → explorer."
- **Talk to your feedback.** HackerRank's mock interview ends with a chat about the feedback. Thomas already exists — the game should hand straight back to him.
- **One question per trait.** Equalture gives recruiters an interview question per trait. Turn that into Thomas's next question ("you stayed in the old lane after it slowed — what happened the last time your job changed under you?").
- **Yours first.** Ranj's Kumara report goes to the candidate first and to the employer only with permission. Say it up front.
- **Thomas's guess vs. what you did.** From HackerEarth's "Beat the AI": Thomas privately predicts from the chat what the user will do, and the game reveals where they surprised him.

![Harver development report: a two-ended scale with definition and strengths](assets/harver/development-report-attention.png)
*Harver's candidate report: neither end of the scale is "bad".*

![HackerRank AI fluency card: grade, reason, timestamped evidence](assets/hackerrank/ai-fluency-card-C.png)
*HackerRank's evidence-linked card — the right shape, pointed at the wrong reader.*

## What to avoid

- **Exam cues.** Visible countdowns, strike counters, "Be careful!", webcam checks, lock screens. They tell a doubtful user they're being judged.
- **Right answers.** Every ability game invites gaming. Talegent even flags correct moves made without exploring as possible cheating — which only works because there's a right answer.
- **Ranking against a cohort.** Percentiles and "Top 5% of 51,655" suit a recruiter leaderboard. For one person in their first session, compare them to themselves (before vs. after a setback, first move vs. later moves).
- **"Your responses have been sent to the employer."** The default ending across the category.
- **Situational-judgement questions dressed as games.** "Pick the most effective response" is still self-report (The Talent Games, Emotify).
- **Borrowing their completion rates.** The 98% (Harver) and 1% dropout (Talegent) come from people whose job depended on finishing. Our user has no such stake.
- **Overclaiming science.** Validity studies are confidential or missing almost everywhere. Ranj uses AI-generated product mockups. A game that shows its working earns more trust than one that claims "neuroscience".

## Numbers worth remembering

All vendor-reported unless noted.

- Only **26%** of candidates strongly prefer games over traditional tests; **16%** among people 55+ (Criteria's own survey — contradicting its "80% prefer games" headline).
- **62%** of invited candidates never start the test (HackerEarth's own product mockup).
- **65%** of Equalture candidates play on desktop overall, but **75%+** on mobile in frontline hiring and **91%** at Rituals.
- Imbellus (McKinsey) built 81 behavioral features and kept **26** once tested against an outcome. Their weakest construct, decision-making, correlated **0.43** with the old paper test (2018 paper, independent of marketing).
- McKinsey Solve: ~**300,000** candidates a year.
- Harver's 2021 success models were built from **50–100** top performers per role and **64** gameplay features (independent audit, fairness only).

## Corrections to our assumptions

- **The Talent Games is not Brazilian.** It's registered in Singapore/Canada and run from Karachi; no Brazilian clients or Portuguese version.
- **No direct Brazilian competitor is in this list.** The local equivalents are probably assessment features inside Brazilian hiring platforms (e.g. Gupy) — not researched here.
- **Equalture pivoted.** It moved from team-fit for startups (€225–480/month in 2021) to enterprise volume hiring sold by quote.
- **MeritTrac has no public game.** "Gamified assessments" is a line on its timeline with nothing behind it.
- **Juicebox isn't a game company.** It's the recruiter-side counterpart to Tynel, and useful as a picture of what a game signal could add for companies.

## Method and gaps

- One research pass per company, using company sites, help centers, archived pages, press, academic papers, prep sites, YouTube and reviews. No accounts, trials or demo forms.
- **Desktop screenshots were blocked** by bot protection on HackerRank, HackerEarth, MeritTrac and mckinsey.com. Those files use phone-sized captures, official product images, video frames and credited prep-site screenshots instead. We didn't try to get around the blocks.
- Some in-game images come from test-prep sites (JobTestPrep, MConsultingPrep, MyConsultingCoach) and may be replicas; captions say so.
- Candidate sentiment is thin for Harver, Criteria and McKinsey: Reddit was unreachable and search quota ran out partway through.

## Files

| File | Images |
|---|---|
| [harver.md](harver.md) | 14 |
| [equalture.md](equalture.md) | 14 |
| [mckinsey-solve.md](mckinsey-solve.md) | 14 |
| [talegent.md](talegent.md) | 14 |
| [criteria.md](criteria.md) | 14 |
| [the-talent-games.md](the-talent-games.md) | 14 |
| [ranj.md](ranj.md) | 13 |
| [hackerrank.md](hackerrank.md) | 14 |
| [hackerearth.md](hackerearth.md) | 15 |
| [merittrac.md](merittrac.md) | 12 |
| [juicebox.md](juicebox.md) | 15 |
