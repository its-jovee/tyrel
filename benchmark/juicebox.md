# Juicebox — PeopleGPT search + Juicebox Agents
> A US AI recruiting platform. Recruiters describe who they want in plain language, and Juicebox searches 800M+ public profiles, ranks people against criteria the AI writes, and runs AI "Agents" that keep sourcing and emailing candidates around the clock. The candidate is never asked anything.

![Juicebox homepage hero: "Agents that source for you", with logo strips for Forbes AI 50, public enterprises and staffing agencies](assets/juicebox/01-home-hero.png)

| | |
|---|---|
| Website | [juicebox.ai](https://juicebox.ai/). The app is at app.juicebox.ai, and the older domain juicebox.work still appears in support emails [1] |
| HQ / founded | San Francisco. Founded 2022 and went through Y Combinator (S22). Founders are David Paffenholz (CEO, ex-Snap growth, Harvard) and Ishan Gupta (left Dartmouth) [27][30] |
| Ownership / funding | Private and VC-backed. About **$116M raised**: $6M seed, then a **$30M Series A led by Sequoia** (Sep 2025), then an **$80M Series B led by DST Global at an $850M valuation** (10 Mar 2026). Other investors include Sequoia, Coatue, NFDG, YC, Verified Capital and Committed Capital, with Lux and BOND per Sacra [7][27][28][31] |
| Size (employees) | Sources disagree. TechCrunch said 4 people at 2,000 customers, plus 8 hires since (≈12, Sep 2025). Juicebox's own docs screenshot of its "Company memory" shows **62 employees** (dated 23 Jul 2026). The YC directory lists 130 [27][14][30] |
| Category | AI sourcing / people search, plus recruiting CRM and multichannel outreach, plus autonomous sourcing agents ("outbound recruiting") |
| Primary buyer | In-house talent acquisition (TA) teams at startups and scale-ups (many AI companies), staffing agencies and enterprises. Sales are self-serve and product-led, and the company grew with no sales team [27][31] |
| Pricing model | Per-seat SaaS with credits. **Free** $0 (trial: 3 Agent leads, 5 contact reveals). **Starter** $99/seat/mo billed annually ($119 monthly). **Growth** $179/seat/mo annually ($199 monthly), up to 5 seats. **Business** is custom. Agents are priced per Agent (≈$199–200/mo per Agent slot) [4][29][32] |
| Languages / Brazil presence | UI and docs are English only. The profile database is sold as "global". The privacy policy cites GDPR and California law but **does not mention LGPD**. None of the ~100 listed ATS integrations is Brazilian (no Gupy, for example). **Nubank's logo** appears in the "100+ public enterprises" carousel, but there is no case study [1][9][24] |

---

## What they do

Juicebox started as **PeopleGPT**, an LLM search engine over professional profiles that was ready in late 2023 [27]. It is now a full **outbound recruiting** suite:

- **Search:** natural-language search over "800M+ profiles from 30+ data sources"
- **CRM:** projects, shortlists, contacts and notes
- **Outreach:** AI-personalized email/LinkedIn/call sequences
- **Agents:** always-on AI sourcers that map the market, surface daily batches of leads and send outreach

These are vendor claims [1][2].

The pitch has shifted from "search" to "agents". The 2026 homepage leads with **"Agents that source for you"**, and the product page with **"The #1 AI Recruiting Tool"** [1][2].

Their strategic thesis matters for Tynel. Juicebox argues that **inbound hiring is breaking** because AI lets candidates mass-apply ("The average job opening now receives nearly 250 applications, most of them low-quality"). Its answer is for companies to stop reading applications and go find people themselves [7][28].

Vendor traction claims:
- 5,000+ customers (the Agents page also says "Trusted by 25,000 teams", which is inconsistent)
- "66% of the Forbes AI 50"
- "5x recruiter efficiency", "3x more replies", "75% reduction in time-to-fill"
- ARR of $10M at the Series A, reportedly tripled since

None of these are independently verified [1][3][27][28].

## How it works

Recruiter flow, step by step, from the help center [10][11][13][19]:

1. **Intake.** Intake records and transcribes the kickoff call with the hiring manager. It shows live talent-pool numbers while they talk ("if they ask for a PhD… you will see that during the call").
2. **Describe the person.** Over 80% of searches start from a prompt (e.g. "Senior Scientist in Australia, Biotech, 10+ years"). Other options are a job description, "Find similar" (paste up to 5 LinkedIn URLs), Boolean, or manual filters.
3. **AI writes filters and criteria.** **Filters** are hard yes/no requirements: location, title, company, years of experience, school, funding stage. **Criteria** are natural-language "soft" requirements that rank results, ordered by importance, up to 1,500 characters each.
4. **AI evaluates every profile against each criterion.** Results are labelled **Good Match / Potential Fit / Not a Match**, plus a % match. It evaluates 500 profiles per batch, up to 5,000.
5. **Review.** The recruiter opens "**Why we matched this profile**", which cites where in the profile each criterion is met. They then shortlist, sequence, or skip.
6. **Engage.** Contact data is revealed for credits (Juicebox claims ~80% coverage, including personal emails and phones). The person is enrolled in a multi-step sequence: email steps send automatically, while LinkedIn and call steps become tasks.
7. **Automate with Agents.** The same steps run continuously. The Agent researches context, maps the market, asks the recruiter to calibrate on a few profiles, then delivers daily batches, with manual or automatic approval.
8. **Hand-off.** Candidates are exported to the ATS (Greenhouse, Lever, Ashby, Workday, SAP SuccessFactors, iCIMS and ~90 more listed). On the Business plan, Agents can read ATS data back (see "How they judge fit").

**Where it sits in the funnel:** the very top, *before* anyone applies. It covers sourcing and first contact, then hands people off to the ATS and interviews. It also ships an MCP server, so Claude, ChatGPT or Cursor can drive Agents and sequences, plus a Chrome extension and a Slack app [9].

## Product modules

### 1. Precision Search (PeopleGPT)
![Homepage section "Search for top talent in natural language": a results table with match % and thumbs icons](assets/juicebox/05-precision-search-section.png)

You type who you want, and Juicebox "builds you a ranked candidate pool… with all the hiring signals you need" [1]. Smart fields accept descriptions ("energy companies in New York") as well as specific entities.

Advanced filters include:
- company funding stage at the time the person worked there ("were early at certain companies")
- investors and revenue
- up to 4 combined company-history groups
- university "nested" degrees
- Developer Data from GitHub (languages, repos, open-source activity)
- Research Signals: papers, citations, H-index, venues, patents
- a beta Healthcare Data set (licences) [13][20]

### 2. Criteria and match evaluation ("Why we matched this profile")
![Review Profiles screen: "Why we matched this profile" with three Good Match criteria and evidence lines, profile tags like "Startup + Big Tech", "Top 10 US Uni", tenure stats and an estimated pay range](assets/juicebox/11-why-we-matched.png)
*Screenshot from Juicebox's public help center. The names are Juicebox's own examples.*

This is the core judging screen. Each criterion gets a verdict and a one-line justification drawn from the profile, e.g. "Languages listed include both French and Spanish" [11].

Profile tags summarize pedigree, for example "Early + Growth", "Startup + Big Tech", "Top Investment Bank", "Multilingual", "Top 10 US Uni", "Promoted Twice", "Fast Career Growth" and "High Average Tenure" [17].

Each role also shows tenure stats, and the screenshot shows an **estimated compensation range**. The docs mention "compensation data" as an enrichment [22].

### 3. Juicebox Agents
![Homepage AI Agents section: "Profiles Ready for Review (35)" plus three cards: Learning & context intelligence, Conversational calibration, Automated outreach](assets/juicebox/07-agents-section.png)

Juicebox's own descriptions:
- Marketing: "**Your 24/7 sourcing partner**… built to think like a world-class sourcing partner" [3]
- May 2026 relaunch blog: Agents "operate on a long time horizon, continuing to surface candidates over weeks" and "can now clarify with the user instead of guessing" [8]

![In-app Agent chat while calibrating: "Let me put a few of the strongest profiles in front of you to calibrate on what 'great' looks like here", with a Plan checklist (Build search → Map market → Calibrate against your taste → Start sourcing), Connectors, Filters, Criteria tags and "Qualified leads 5k–9.5k"](assets/juicebox/08-agent-calibration-chat.png)

How an Agent works, from the docs [10]:

- **Context intelligence.** Before searching, the Agent reads connected tools: Google Drive, Notion, Granola and Metaview call notes, the ATS, past Juicebox searches and past hires. It also uses the org's "Knowledge Vault" memory.
- **Market mapping.** It analyzes the whole pool (common employers, titles, seniority, years of experience) and tests several versions of the search. It then shows a **qualified-leads estimate**.

  ![Agent "Worked for 22s" trace mapping the AE talent market by current employer, plus a "Sourcing target: how many profiles should I source per day?" picker (5/15/25/50/75)](assets/juicebox/09-agent-market-mapping.png)
- **Calibration "to your exact taste".** The Agent shows 3 profiles at a time. The recruiter clicks **Looks Good** or **Give Feedback** with a reason (e.g. "average tenure should be at least three years"). The docs recommend continuing "until you can approve 3 candidates in a row".
- **Autonomy.** **Manual** means approving each lead. **Automatic** means the Agent approves matches and sends outreach itself. Multiple Agents can run in parallel (one customer, MaintainX, runs 16). An Agent pauses after 4 idle days.
- **Ongoing chat.** You can ask "How is my pipeline doing?", bulk approve or reject up to 500 leads, or have it write a talent map into Notion. Reasoning is visible ("Worked for 6s"), and the Agent "generates learnings from each reviewed batch".

  ![Agent chat beside "Daily leads: Leads waiting approval (25)" table; the agent explains its approve/reject decisions "teach me what to prioritize in tomorrow's batch"](assets/juicebox/10-agent-daily-leads.png)
- **Blends.** One-click prompt recipes such as "Pipeline health" or market mapping at kickoff [23].

The homepage demo box shows Agents framed as conversational and context-hungry. Its prompt reads "Tell me who you're looking for and I'll map the market, calibrate, and source leads for you…", beside a Search/Agent toggle and the line "Agents learn from your connected apps".

![Homepage prompt box with Search/Agent toggle and "Agents learn from your connected apps"](assets/juicebox/04-agent-prompt-box.png)

### 4. Outreach / Sequences
![Homepage "Reach out across channels with the right message": an email composer with "Smart AI Command" and First Name / Current Company variables](assets/juicebox/06-outreach-section.png)

- Multi-step email, LinkedIn and call sequences with AI personalization per send ("Smart AI Command" variables)
- Reply tracking and analytics
- Warm-intro snippets drawn from **Network Sourcing**, i.e. employees' overlapping jobs or schools [9][1]
- Agents can draft sequences "in your voice", and the recruiter "sign[s] off on copy to every message" [1]

### 5. Talent Insights and Intake
![Talent Insights: a map of top locations plus AI-curated "Key Takeaways" on experience skew, big-tech concentration and education depth](assets/juicebox/15-talent-insights.png)

Pool-level analytics with a shareable PDF export [18]:
- locations, years of experience, **average tenure**
- employers, titles, seniority
- **gender distribution**
- funding stages, universities, degrees, languages

Intake brings these numbers live into the hiring-manager call [19].

### 6. Memory (Knowledge Vault) and ATS Intelligence
![Company memory screen: org stats (62 employees, 1.0 yr avg tenure, +129.6% growth, $80M Series B) plus the team's locations, universities and prior companies](assets/juicebox/14-company-memory.png)

Juicebox builds two kinds of memory [14]:
- **Company memory:** "Hiring pattern: who you actually hired in the last 12 months. *This is the strongest signal for who to find next*." It also stores feeder companies and target schools.
- **User memory:** each recruiter's preferences, learned from what they shortlist, hide and give feedback on.

Criteria suggested by memory are labelled "criteria added by memory".

**ATS Intelligence** (Business plan, Ashby and Greenhouse) lets the Agent read stage history, **interview scorecards, written feedback and rejection reasons**. The recruiter can then ask "Find more candidates like the ones who made it past the onsite" [15].

### 7. Signals and filters
![Power Filters: Diversity (Gender Diversity, Black or African American, Hispanic or Latinx), Career Growth, Experiences (D1 Athlete, Military Veteran, Hackathon…) and Sales Experiences](assets/juicebox/13-power-filters.png)

![Likely to Switch indicators: Average Tenure, Recent Layoffs, Company Funding, Vesting, Leadership Changes, Career Stage](assets/juicebox/12-likely-to-switch-filter.png)

- **Power Filters** cover five categories: Diversity, Career Growth, Experiences, Sales Experiences and Security Clearance. The Diversity filters include **Gender Diversity, Black or African American, and Hispanic or Latinx**. The public docs don't say how these are inferred [13].
- **Likely to Switch** has seven indicators: Average Tenure, Recent Layoffs, Company Funding, **Vesting**, Leadership Changes, Career Stage and No Current Job [13].
- **Fraud Detection** audits profiles with five checks: URL verification, plausible career history, account activity, duplicates and outside evidence. It flags "Sparse professional network" and "Recently created profile". Juicebox says thin profiles alone don't trigger a flag [16].

### 8. Everything else
- Shortlists, Profile Status, **Smart Report** (an AI report from a shortlist for hiring managers), **Smart Notes** (a daily AI prep brief for interviews)
- Hiring-manager seats and review requests
- Analytics, do-not-contact lists (by company or country)
- SSO/SCIM, SOC 2 Type II [9]

## How they judge fit

**In short, everything is inferred from a person's public footprint and from the company's own history, and nothing comes from the person.**

| Signal type | What Juicebox uses | Source |
|---|---|---|
| Profile data (self-reported) | Name, location, titles, employers, dates, education, skills, languages, summary text. Drawn from "30+ sources" (LinkedIn-style profiles, personal sites, GitHub, Stack Overflow, Google Scholar, Medium, forums), supplied by data partners | [21][24][29] |
| Derived pedigree tags | Startup vs Big Tech, top-VC-backed, Top-N university, promoted twice, fast career growth, founder, President's Club, D1 athlete… | [13][17] |
| Derived "behavioral" proxies | **Average tenure**, current tenure, career velocity, and "Likely to Switch" (vesting, layoffs, funding, leadership changes). The privacy policy says Juicebox infers "seniority, industry expertise, or **likelihood of interest in new opportunities**" | [13][24] |
| Public work artifacts | GitHub repos and languages, publications, citations, H-index, patents, licences | [13][20] |
| Inferred demographics | Gender distribution in Insights, and Diversity power filters (gender, Black, Hispanic/Latinx). Method undisclosed | [13][18] |
| Inferred compensation | Pay-range estimates on roles ("compensation data" enrichment) | [11][22] |
| LLM criteria judgments | Each natural-language criterion becomes Good Match / Potential Fit / Not a Match, "either through explicit mention on the candidate's profile or through AI inference". **"Not a match" = "no evidence that the criteria are met based on the information available."** Even soft skills ("clear, high-signal async communicator") are judged from profile text | [11][12] |
| Recruiter taste | Looks Good / Give Feedback calibration, shortlists and hides, user memory | [10][14] |
| Company history | Hiring patterns (people hired in the last 12 months), feeder companies, target schools. From the ATS: who passed interviews, scorecards, rejection reasons. These are used to "find more like" past successes | [14][15] |

**Behavioral or assessment data about the candidate:** none. Juicebox has no test, game, questionnaire or interaction with the person before outreach. The only "behavior" it sees is indirect:
- career moves (tenure, promotions)
- public artifacts (commits, papers)
- interview feedback about *other* past applicants at the customer

**Bias and fairness claims:**
- The trust center lists an "AI bias audit (NYC Local Law 144 compliance)" and a "Fundamental Rights and AI Risk Assessment" (available on request) [26].
- The CEO told SiliconANGLE that independent third-party bias audits run monthly on ~30,000 profiles and "we've never failed any of those audits" [29]. I could not find the audit numbers (e.g. impact ratios) publicly.
- The docs warn: "AI features may have errors or inaccuracies. Confirm key information." [11]
- The model subprocessors listed are Anthropic and Baseten [26]. The privacy policy also names OpenAI and says providers may not train on the data [24].

**Implications:**
- The design loops back on pedigree. "Who you hired is the strongest signal" plus feeder companies plus target schools means more people like the last hires.
- People with thin, non-English or non-LinkedIn footprints are at a disadvantage, which describes much of Brazil's workforce outside tech. They either get "no evidence" labels or a fraud flag such as "sparse network" or "recently created".

## What the candidate gets back

**Nothing, by design.** The candidate is the *object* of the product: found, scored, tagged with pay and "likely to switch", then emailed by an AI-written sequence.

- They don't know a profile exists unless contacted.
- They can't see their match explanation or correct an inference.
- The only rights are privacy-law ones: a Privacy Center form to access, correct, delete or "Remove your information from our database / opt out of sale to customers" [24][25].
- Juicebox's 2025 disclosure under California's Delete Act reports 37 deletion requests [24]. Few people even know to ask.
- Independent commentary flagged this early: "there is very little information around data privacy and security" (SmartCompany, 2023) [35].

In Juicebox's world, the "agent" works for the recruiter, and the person's only voice is their old public profile.

## Clients and case studies

**Named case studies** (vendor-reported metrics) [5][6]:
- ElevenLabs: 20+ hires, "63% hit rate" on Agent leads, 15–20 min to calibrate an Agent
- Lovable: 8k+ searches
- ezCater: −50% sourcing time, 3× sourced hires
- Anyscale: 45% of hires from outbound
- Render: −70% sourcing time
- Omnea: 25+ hrs/week saved per recruiter
- Heidi Health: 7 exec hires in 8 months
- Others: Phaidon International, Valitana, Impiricus, GiveCampus, TalentReach, MaintainX (16 Agents), CircleCI (42% response rate), SweetRush, april, Fleetio, Platinum Dental

**Logos and testimonials:**
- Cursor, Harvey, ElevenLabs, Cognition, SpaceX, **Nubank**, Reddit, Ramp, Samsara, Carvana, TriNet, EPAM, Kelly, Cynet Health, Manpower, Amergis [1]
- Quotes from CoinTracker, Starbridge, Cognition, Monte Carlo, Codecrafters and others [2][5]
- Press also names Perplexity [27]

**Independent evidence (mixed, thin):**
- G2 shows ~4.8/5, with the review count varying by listing (17–62). A competitor (Pin) claims that, as of July 2026, 11 of 12 G2 reviews were incentivized [32][33].
- Product Hunt: 3.5/5 from 2 reviews [34].
- Complaints quoted second-hand by Pin, a competitor:
  - "a ton of bounces" and "the data it's based on is out of date" (Reddit)
  - "doesn't work as well for nontechnical roles" and "Agents are not enough calibrate" (G2)
  - "The sales demo does not accurately reflect what you get with the standard subscription" (Product Hunt)
  - Growth seat price up ~81% since 2024 [32]
- Reddit could not be accessed directly for this profile.

## Look, feel and tone

![Mobile homepage: same hero, JuiceCon banner, big black "TRY FOR FREE" buttons](assets/juicebox/03-home-mobile.png)

- **Visual language:** off-white "blueprint" canvas with dashed grid borders and a folded-page corner motif. Deep aubergine and violet sections with **dithered/halftone pixel gradients**. Grainy coloured panels (purple, teal, blue) with diamond line patterns behind floating, simplified UI cards. Uppercase **monospace labels** (DM Mono) and numbered sections like "[01] FEATURES" and "[02] AI AGENTS". A large grotesk headline font.
- **Product UI:** dense, desktop-first SaaS. White tables, LinkedIn/GitHub icons, green/yellow/red thumbs, purple primary buttons, keyboard shortcuts everywhere. The Agent appears as a **small purple creature avatar** next to "Agent" in breadcrumbs. Its chat is upbeat and collegial ("Your first batch is in — review the leads below, and your feedback will sharpen tomorrow's"). It shows plan checklists, "Worked for 22s" traces and estimate ranges. The marketing site works on a phone; the product itself is clearly built for desktop.
- **Tone:** competitive and martial ("**Win the talent war**", "Landing the right hire is harder than ever"), focused on speed, numbers and the recruiter's "taste". There is a playful sub-brand (JuiceCon, with a juice-box mascot), but people appear as rows, scores and leads.

![Product page hero: "The #1 AI Recruiting Tool", Trusted by 5,000+ modern teams](assets/juicebox/02-recruiting-hero.png)

## Takeaways for Tynel

- **The gap is first-party behavioral evidence.** Juicebox's fit engine sees self-reported titles, employers, schools, tenure, and LLM guesses about soft skills from profile text. Its own definition of "Not a match" is "no evidence… based on the information available". A 3-minute game produces evidence that doesn't exist in any of their 30+ sources: what this person *does* when nobody says where to start, or how they trade safety for growth. That is Tynel's unique data asset. It is not another profile field, but a field that cannot be scraped.
- **Ship the signal in the shape recruiters already trust.** Juicebox has trained buyers to read "criterion → verdict → one-line evidence" ("Why we matched this profile"). The game's output to companies should look the same, e.g. "*Goes deep before going wide*: in an open task, committed to one path and iterated 4 times before exploring". Use a three-level confidence like Good / Potential / No evidence. Sending it through ATS notes or an MCP-style API fits the workflow Juicebox has normalized.
- **Juicebox *guesses* motivation from vesting cliffs and layoffs; Tynel can *observe* it.** "Likely to Switch" and inferred "likelihood of interest in new opportunities" are proxies for exactly what the game targets: risk appetite and safety-vs-growth. A game moment where the player chooses between a sure small gain and a risky bigger one, especially right after a setback, gives companies a real answer to "would this person take this leap?" Juicebox can only infer it from tenure.
- **Pedigree replication is the opening, especially in Brazil.** Juicebox's memory treats "who you hired last year" as "the strongest signal", plus feeder companies and target schools. Its fraud checks also flag sparse networks and new profiles. Brazilian professionals with thin or Portuguese-only LinkedIn profiles, non-target universities or non-tech employers rank low or never appear. A behavioral signal that ignores pedigree is the counterweight, and Tynel should say so to companies. Even US-built outbound tools already show Brazilian buyers like Nubank, with no Portuguese, LGPD or Gupy support.
- **Treat the AI agent as a visible, accountable colleague.** Juicebox's best UX ideas carry over: a plan checklist, "worked for Xs" reasoning traces, "here's what I learned from your feedback", and asking before guessing. Tynel's Thomas should apply this transparency *to the person*. After the game, show "what I noticed, why, and how I'll describe you to companies", with the right to correct it. Juicebox calibrates its agent to the recruiter's taste; Tynel calibrates its agent to the person's truth.
- **Give the person something back; that is Tynel's moral and product moat.** In Juicebox the candidate gets no insight, no explanation and no control, only an AI cold email and a deletion form. Tynel's end-of-game reveal should be the inverse: a personal, shareable insight the person owns *before* anything goes to a company. That flips "being sourced" into "being represented".
- **Make the game hard for an AI to fake.** Juicebox's whole Series B story is that AI-generated applications have made inbound worthless noise. A signal built from timed choices, ordering, retries and risk after failure, rather than written answers, is resistant to ChatGPT. That makes Tynel-referred candidates a credible *high-signal inbound* channel, the thing Juicebox says no longer exists.
- **Tone: the opposite of "talent war".** Juicebox is dense, desktop-first and combative, and people are rows. Tynel's game should be phone-first, warm and in Portuguese, with the person as the subject, not a "lead". Borrow Juicebox's clarity, such as a plain-language summary with evidence, but not its framing.

## Sources

1. Juicebox homepage. https://juicebox.ai/
2. Juicebox, "The #1 AI Recruiting Tool" product page. https://juicebox.ai/search/recruiting
3. Juicebox Agents page. https://juicebox.ai/agents
4. Juicebox pricing. https://juicebox.ai/pricing
5. Juicebox customers index. https://juicebox.ai/customers
6. ElevenLabs customer story. https://juicebox.ai/customers/elevenlabs
7. Juicebox blog, "Juicebox raises $80M Series B at an $850M valuation" (Mar 2026). https://juicebox.ai/blog/series-b
8. Juicebox blog, "Introducing the next generation of Juicebox agents" (20 May 2026). https://juicebox.ai/blog/introducing-the-next-generation-of-juicebox-agents
9. Juicebox Help Center index (llms.txt: modules, MCP, integrations list). https://docs.juicebox.ai/llms.txt
10. Help Center, Agents. https://docs.juicebox.ai/juicebox-agents
11. Help Center, Criteria (match labels, evaluation, review). https://docs.juicebox.ai/criteria
12. Help Center, Filters vs Criteria. https://docs.juicebox.ai/filters-vs-criteria
13. Help Center, Filters (Power Filters, Likely to Switch, Developer Data). https://docs.juicebox.ai/filters
14. Help Center, Knowledge Vault (company/user memory). https://docs.juicebox.ai/knowledge-vault
15. Help Center, ATS Intelligence. https://docs.juicebox.ai/ats-intelligence
16. Help Center, Fraud Detection. https://docs.juicebox.ai/fraud-detection
17. Help Center, Profile View (profile tags). https://docs.juicebox.ai/profile-view
18. Help Center, Insights. https://docs.juicebox.ai/insights
19. Help Center, Intake. https://docs.juicebox.ai/intake
20. Help Center, Research Signals. https://docs.juicebox.ai/research-signals
21. Help Center, Data Sources (contact data on ~80% of profiles). https://docs.juicebox.ai/data-sources
22. Help Center, Search Tips & Tricks (profile refresh; compensation data enrichment). https://docs.juicebox.ai/tips-and-tricks
23. Help Center, Blends. https://docs.juicebox.ai/blends
24. Juicebox Privacy Policy (candidate data, inferences, rights, Delete Act metrics). https://juicebox.ai/privacy-policy
25. Juicebox Privacy Center. https://juicebox.ai/privacy-center
26. Juicebox Trust Center (NYC LL144 bias audit, subprocessors). https://trust.juicebox.ai/
27. TechCrunch, "Juicebox raises $30M from Sequoia to revolutionize hiring with LLM-powered search" (25 Sep 2025). https://techcrunch.com/2025/09/25/juicebox-raises-30m-from-sequoia-to-revolutionize-hiring-with-llm-powered-search
28. Dealroom news, "Juicebox raises $80M to help employers find candidates before they ever apply" (10 Mar 2026). https://dealroom.co/news/126710-juicebox-raises-80m-to-help-employers-find-candidates-before-they-ever-a/
29. SiliconANGLE, "Exclusive: Juicebox autonomous recruiting agents help source candidates proactively" (20 May 2026). https://siliconangle.com/?p=758996
30. Y Combinator company page, Juicebox. https://www.ycombinator.com/companies/juicebox
31. Sacra, Juicebox company profile. https://sacra.com/c/juicebox
32. Pin (competitor), "Juicebox AI Reviews 2026: What Recruiters Complain About" (Aug/Nov 2026). https://www.pin.com/blog/juicebox-reviews/
33. G2, Juicebox (PeopleGPT) reviews (page blocked to automated fetch; rating as shown in search results). https://www.g2.com/products/juicebox-peoplegpt/reviews
34. Product Hunt, PeopleGPT by Juicebox reviews. https://www.producthunt.com/products/peoplegpt-by-juicebox/reviews
35. SmartCompany, Charlotte Hall, "PeopleGPT deploys AI in recruitment, but not without downsides" (19 Jun 2023). https://www.smartcompany.com.au/opinion/peoplegpt-ai-recruitment-downsides/
