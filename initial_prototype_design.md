initial prototype design

- this replaces the first version of this doc. v1 was a sandcastle that read "how someone trades safety for growth": limited sand per wave, wet sand near the water builds taller, flags count at sunset. it was fine, but it broke in two places. writing down how we got here, because the path is half the argument.

## how we got off safety vs growth

- first it felt like the sand thing was a little off from what they're asking. what about those mobile games where you're a king on horseback with coins, hiring archers, building towers and palisades to protect yourself? or splatoon, painting the floor and conquering flags, spreading yourself thin to get more ground. or War, the board game. strategy, defending yourself. that felt closer to "safety vs growth".
- checked it against the research and a war/strategy theme doesn't hold up:
-- an opponent turns it into a skill contest. anyone who plays strategy games knows the rush vs turtle playbook and plays that, not themselves. in Kim & Shute 2015 the skill-type badges tracked gaming habit at .36–.52, and in Landers 2021 visual-spatial minigames widened the gender gap.
-- the enemy has to be scripted so everyone gets the same game (Kóbor 2021, Ohlms 2025). a scripted army is just the tide wearing armour, with more to explain.
-- in a Kingdom-style game most of the time is walking the horse around. 3 minutes = a handful of decisions, and we need ~10.
-- a "win" goal means whatever wins is the right answer, and everyone converges on it.
-- it's war, right after a coaching chat. and War is huge in Brazil, which makes it legible, but also means a lot of people already know the strategies.
- the king idea did point at something real though. growth in a career isn't gambling for more flags, it's investing now in something that pays later (archers, farms) vs protecting what you already have.

- then the bigger thing. the exact wording from the brief:
-- "What the game learns. One thing only. It has to matter for the person's career, for matching them to roles or for Thomas's coaching, and it has to be hard to learn by asking. To calibrate, not to pick from: how someone trades safety for growth when they cannot have both; what they do first when nobody says where to start; how much risk they take after a mistake; whether they go deep on one thing or open many."
-- to calibrate, NOT to pick from. we picked straight off the list. they wrote that example, they'd notice.

## back to first principles: what can't a questionnaire get?

- a questionnaire gets who you think you are, averaged over imagined situations, with nothing at stake (Dang 2020). it breaks in three ways:
-- you say what you should. faking moved a questionnaire by 1.62 SDs vs 0.95 for a game (Ohlms 2025).
-- you can't report what you never notice about yourself. how fast you give up. what a loss does to your next move.
-- nothing happens. a questionnaire can't watch you react, because there's nothing to react to.
- the flip side hurt our old pick. for a stable preference like risk, asking beat watching. Frey 2017 gave 1,507 adults 39 risk measures:
-- real-life risky behaviour (smoking, gambling, risky driving…) lined up with questionnaires at .13, with behavioural tasks at .03
-- questionnaires agreed with each other at .20, tasks at .08
-- questionnaires were more stable over 6 months, .68 vs .46
-- one single question correlated .57 with the general risk trait
- why asking wins there:
-- a question makes you average years of your own life. a task samples 5 minutes of one weird gamble.
-- people make up their preference on the spot to fit the setup (framing, format, how losses are shown), so each task mostly measures its own little situation. that's why nine tasks barely agreed with each other (Frey 2017, Dang 2020).
-- self-report has a kernel of truth. self-rated impulsivity matched what people who know you say at ~.5, tasks at ~.1 (cited in Frey).
- but it's narrower than "asking wins":
-- Frey is general risk, mostly health and leisure. not career safety vs growth. there's a separate work-risk factor, and nobody in our folder tested career trade-offs.
-- their people had no reason to fake. in tynel, "I go for growth" might be the flattering answer, and Ohlms found the more obvious the good option, the more people fake it.
-- .13 is still small. asking wins a weak contest.
- so the honest version: for a stable preference, there's no evidence a short game beats one good question, and decent evidence it doesn't. safety vs growth is still worth asking in the chat, it's just not the game's job.
- where a game wins: making something happen and watching what changes. time on unsolved problems in a physics game predicted learning, the persistence questionnaire predicted nothing (Ventura & Shute 2013). scripted bad luck changed people's risk-taking for the rest of the game (Kóbor 2021).

- so the filter for "what the game learns". it has to be something where:
-- self-report fails
-- it only shows up when something happens
-- it repeats a few times in 3 minutes
-- it matters for matching or coaching
-- tynel can check it later, in real life
- running the candidates through it:
-- safety vs growth: asking works better. out.
-- what you do first: happens once. out.
-- deep vs wide: too thin for 3 minutes.
-- persisting when stuck: yes, but quitting a game you didn't ask for is rational, so it needs care.
-- what a setback does to your next moves: passes all five.

## why persistence: the research picked it

- saying this plainly because it's the main argument. we're not picking persistence because it's a cute fit for a sandcastle. we're picking it because it's the ONE trait in everything we read where a game measurably beat a questionnaire. the rest of the folder then tells us how to build it.

- the head-to-head, Ventura & Shute 2013:
-- 154 students played Newton's Playground, a physics puzzle game, for ~4 hours.
-- persistence in the game (GAP) = time spent on problems they hadn't solved yet.
-- checked against an outside test (PMP): impossible anagrams and picture comparisons mixed in with easy ones, with a skip button, scored as time spent on the impossible ones before giving up.
-- for the 70 players who were struggling: GAP and PMP correlated .51, and both predicted how much physics they learned, even after controlling for gaming experience, pretest and enjoyment (r = .26 and .27).
-- the persistence questionnaire: .10 with PMP, −.01 with GAP, predicted nothing. their explanation: performance measures are less open to social desirability, and time spent on hard problems is much closer to what persistence actually is than rating yourself on it.
-- careful with the first number though. "doesn't match the questionnaire" alone proves nothing, it could just be noise (Dang 2020). what matters is that the game predicted learning and the questionnaire didn't.
-- for the 84 who breezed through, the game score didn't work. you can only see persistence when someone is actually being challenged.

- put that next to Frey. same kind of comparison, opposite result:
-- risk: the questionnaire beat the tasks (.13 vs .03 with real life).
-- persistence: the game beat the questionnaire (.51 vs .10 with the impossible-task test, and only the game predicted learning).
-- that's the whole decision. a game should measure the thing where watching beats asking.

- why persistence flips it: it's about what you do when it gets hard, a reaction to something happening. a questionnaire can only ask you to imagine it, and "I never give up" is exactly what you think you should say (Dang 2020, Ohlms 2025). a game makes the hard moment actually happen.

- and the rest of the reading turns into design rules:
-- **it only shows under challenge** (Ventura & Shute: struggling vs breezing) → scripted setbacks put EVERYONE in the struggling condition. the setbacks are the point.
-- **setbacks change what comes after them.** early bad luck kept people more cautious for the rest of the task (Kóbor 2021), and people given impossible anagrams spent MORE time on the next task (Eisenberger & Leonard 1980, cited in Ventura & Shute) → the same script and the same order for everyone.
-- **one observation is never enough**, and before-minus-after scores are the least reliable kind (Hedge 2018) → three setbacks, and pace goes in as a covariate, not subtracted.
-- **obvious good options get faked** (Ohlms 2025) → the reveal comes after play, and the reading comes from what you do, not a labelled choice.
-- **design the trait in, don't hope to find it later.** ML on 327 logged features couldn't find a trait the game wasn't built for (Auer 2022) → persistence is built into the mechanic: you build, it's undone, what now.
-- **a Bayes net doesn't create signal** (Kim et al. 2016) → one target, a few observables, weights tuned on real players.
-- **validate against real behaviour, not a questionnaire** (Frey 2017) → tynel sees real rejections. that's our outside test.

- the honest gap: Ventura & Shute was 4 hours, students, physics, $25. we're 3 minutes, on a phone, with someone who didn't ask. and there persistence was time on puzzles, here it's rebuilding after setbacks. that jump is ours, not theirs, which is why the validation plan matters.

## what the game learns

- persistence after a setback. when something you worked on gets undone, do you keep going, change how you're doing it, do something else, or let it go?
- it's an axis, not a grade. let go ↔ keep going, steady in the middle. letting go can be knowing when to cut your losses. keeping going can be grit, or stubbornness. neither end is better.
- why tynel needs it: job hunting is mostly setbacks. rejections, silence, someone else getting the role.
-- coaching: thomas can say "when something falls apart you tend to step back for a while, let's plan for that before you start applying."
-- matching: roles hand out very different amounts of failure. sales and startups vs stable roles.
-- and it's the only candidate with a check built in. tynel sees real rejections. after one, does the person apply again, and how soon?
- why it's hard to ask: everyone says they bounce back.
- it's the nearest neighbour of the brief's "how much risk they take after a mistake", and I'm ok with that. we got here from first principles, it covers the whole response and not just risk, and it gets checked against tynel's own rejection data.

## the game

- you're on a beach. you tap and a handful of sand drops where you tapped. you build. the sea is coming.
- one tap = one handful, exactly where you chose. no wobbly physics. height has to be a choice, not thumb skill (Kim & Shute 2015).
- the goal, one line: **"keep your flag standing until sunset."**
-- it was missing a goal. without one, stopping is the rational move, and stopping looks like low persistence.
-- the sun is visible and going down, so you can always see the time left (Wilson 2014).
-- every setback knocks the flag over, so rebuilding means something.
-- the last stretch is calm. if you're still building, you get a flag at sunset. persistence pays off, and you leave with something.
- most waves fall short. only three things actually land. same trick as PMP: the impossible items hidden among easy ones.
- you can always quit, with dignity: **"sit and watch the sea."** PMP had a skip button, and its score was how long you lasted before pressing it. without one, giving up looks like idling (which looks like being confused), or closing the app (which loses the data).
- shells and seaweed on the beach from the first second. no reward, no prompt. just showing that art is possible.

## the three setbacks

- they map onto a job hunt, which I love:
-- 1. **the sea** washes everything away. impersonal, and you were warned. the market.
-- 2. **a freak accident.** a kid chasing a ball runs straight through your castle. arbitrary, nobody's fault. something unfair happening to you.
-- 3. **the neighbour.** someone starts building next to you, faster and bigger, and their castle spreads into your space and pushes your flag over. comparison, someone getting ahead of you.
- the neighbour has to actually threaten the flag. if nothing of yours gets destroyed, working harder could just mean competitive, not persistent. spreading into your space makes it a real setback (and borrows the splatoon territory idea a bit).
- the kid and the neighbour are obviously game characters. never pretend it's another tynel user.
- same order for everyone (Kóbor 2021, and the Eisenberger point above).
- three different situations, one of each, so careful. nine risk tasks barely agreed with each other (.08, Frey 2017). all three feed ONE persistence reading, with the setback type as context. the pattern goes to the person as a description ("the sea didn't stop you, the neighbour did"), not as a finding. one observation per type can't carry that.

## the flow (~3 minutes)

- intro, ~10s: the beach, the line, the sun.
- round 1, ~30s: build. small waves fall short. this is the baseline: how fast you build when nothing's wrong, where you start, whether you decorate.
- setback 1: the sea.
- round 2, ~30s.
- setback 2: the kid.
- round 3, ~30s.
- setback 3: the neighbour.
- round 4, ~30s: the tide calms down, the sun's low.
- sunset: is the flag standing? then the reveal and the reading.
- needs testing on a real phone. if it doesn't fit, shorten the rounds, not the setbacks.

## after each setback, four things can happen

- rebuild the same way (same spot, same shape)
- rebuild differently (walls, further up the beach, smaller)
- do something else (decorate, build somewhere else)
- stop (sit and watch, or just idle)
- plus how long until the first tap after it hits. the pause is data too.
- decorating after a setback isn't quitting, it's redirecting. that's why art needs its own category, even though we never score taste. taste isn't the one thing, nothing validates it, and it's cultural.

## the bayes net

- "one thing only" doesn't make the net harder, it makes it smaller. one target, a few things feeding it. it's basically board 04.
- **target:** persistence after a setback. let go / steady / keep going.
- **nuisance:** pace. how much you build when nothing's wrong, from round 1. so fast tappers, younger people and gamers don't just read as "persistent". it goes in as a covariate, NOT subtracted, because before-minus-after scores are the least reliable kind (Hedge 2018).
- **moderator:** how much each setback actually cost you. built nothing, lost nothing → that observation is missing, not "persistent" (Kim et al. 2016). same idea as struggling vs breezing in Ventura & Shute.
- **context:** which setback it was (sea / accident / neighbour).
- **observables, per setback (x3):**
-- pause before the first tap
-- flag replanted? how fast?
-- how much got rebuilt
-- which of the four responses
-- "sit and watch" pressed? when?
- **later evidence into the same node:** one question in the thomas chat ("when something you worked on falls apart, what do you usually do?"), and what they do after real rejections in tynel.
- weights start as guesses and get tuned after a pilot. in Physics Playground the experts' guesses correlated ~.1 with the outside test, ~.36 after tuning on real players (Kim et al. 2016).
- honestly, with 3 setbacks it's thin. the result shows that as uncertainty, not fake confidence.

## do they even understand?

- kept from v1. lots of signal: a long wait before the first tap, taps on stuff that does nothing, a round with no sand placed, help opened, rage taps after a hit, quitting early.
- it's a gate, not a trait. confusion is caused as much by the UI, reading speed, age and phone habits as by the person.
- gate: no reading unless round 1 shows they placed sand and planted the flag. otherwise the result says "not enough to go on".
- extra important here because of the note on board 04: a long time on something can mean persistent OR lost. round 1 and the gate are how we tell them apart.
- check the gate rate by age and device. a gate that only filters out older people is a bias.

## events

- every event carries: session_id, ms, round, game_version, script_id.
- session: `session_start {source: after_thomas_chat, device}`, `intro_shown`, `session_end {completed, quit_at}`
- play:
-- `first_touch {x, y, ms_since_start}`
-- `sand_placed {x, y, kind: castle|wall|decoration, height_after}`
-- `flag_planted {ms_since_round_start}`
-- `setback {type: sea|accident|neighbour, sand_lost, flag_down}`
-- `first_tap_after_setback {ms}`
-- `response_classified {setback, kind: same|different|elsewhere|stopped}` (computed at the end of each round)
-- `sit_and_watch {ms}`
-- `round_state` (heartbeat at the end of each round) `{sand_total, flag_up, tallest, decoration_count, dist_to_water}`
- quality: `dead_tap`, `help_opened`, `rage_tap_burst`
- result: `result_shown {level, confidence}`, `moments_expanded`, `result_reaction {sounds_like_me: yes|partly|no}`, `thomas_followup_opened`

## the ending

- this is where the philosophical bit goes. you do work, it gets washed away. again. again. at sunset the game tells the truth: **"the sea always wins. what we watched was what you did each time it did."**
- then the three moments, each with what you did. something like "the sea took everything and you were building again in 2 seconds. the kid ran through it and you moved up the beach. when the neighbour took your spot, you sat down and watched."
- the axis with a soft band for how sure we are. neither end is better.
- your castle at sunset, with whatever art you made. something to keep.
- "sounds like you?" then thomas picks it up in the chat: the gap between what you told him and what you did.
- the reveal comes after play, never before. if you know it's measuring persistence, you just keep tapping.

## how we'd know it's right

- the full plan is in research/summary.md, section 6. the prototype just has to make it possible:
-- game_version + script_id on everything.
-- the same thomas question before the game, for said vs did.
-- result_reaction as a quick gut check.
-- a session id that joins to what they do after real rejections in tynel. that's the real test.
-- retest: some people replay a version with different setbacks a few weeks later.

## risks

- frustration. three knocks in 3 minutes for someone who didn't ask is a lot. track dropout at each setback. if it spikes at the kid, the kid is too much.
- tapping speed read as persistence. pace nuisance + check by age and device.
- faking. if you know what's being measured you just keep tapping. reveal after, not before.
- rational quitting. Ventura & Shute paid their players $25, we have nothing like that. the flag at sunset has to feel worth it.

## still open

- does "keep your flag standing until sunset" land without explaining anything else?
- 30s rounds, or shorter? test on a phone.
- does the kid read as funny or as mean?
- does anyone press "sit and watch the sea", or do people just close the app?
- what does the castle at sunset become inside tynel? profile, thomas's next message, nothing?
