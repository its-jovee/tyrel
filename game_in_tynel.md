# Where the game sits in Tynel

On 17 December 2026 Jovi went through Tynel's first session as a new user and recorded it: 17.5 minutes, in a laptop browser, in Portuguese. The recording isn't in the repo. This page strips away the screens to see the flow underneath: what each step does for the person, and what Tynel takes from it. Then it places the beach game in that flow: where it's offered, what it hands back, and where the reading goes afterwards.

Times are from the recording. Tynel's own labels are given in Portuguese the first time they appear.

## The flow, without the screens

| Time | Step | For the person | What Tynel gets | Kind |
| --- | --- | --- | --- | --- |
| 0:00 | Landing | Two agents: Thomas for professionals, Tina for companies | Which side they are on | |
| 0:05 | Sign in with LinkedIn or email | Getting in | Who they are | |
| 1:36 | The LinkedIn profile is read | Seeing that Tynel already has the CV | Jobs, courses, skills, languages | On paper |
| 1:48 | WhatsApp number and a code, or "Do later" | Nothing yet | A way to bring them back | |
| 2:11 | Thomas sets out the deal | "I work for you, never for a company." Five questions, about five minutes, then roles. You leave with your line, what I notice in you, and a list of roles | Agreement to talk | |
| 2:24 | Five questions | Each answer appears on their line as they give it | What they do today, where they want to get, what's in the way, what absorbs them | Said |
| 6:34 | Thomas's guess | One sentence about them, plus something to try in the next two weeks | Whether it fits: That's it, Not quite, or Leave it aside | Inferred from what they said, then confirmed |
| 6:55 | Where next? | Explore what came up, see roles, call Thomas, or stay on the line | What they want next | |
| 7:05 | Explore (Jovi's pick) | An open thread, question after question | More of what they say | Said |
| 16:24 | What stays from today | A next step to mark on the map | Whether they will try it | |
| 16:36 | Train, Companies, Roles | Practice drills. One company. Two practical questions, then one role "I picked for you", with an intro that doesn't give your name | Work model, which roles they open | |

```mermaid
flowchart TD
    ad["Ad or post"] --> signin["Sign in"]
    signin --> read["Profile read · on paper"]
    read --> wa["WhatsApp · a way back"]
    wa --> five["Five questions · said"]
    five --> guess["Thomas's guess · inferred, you confirm"]
    guess --> fork{"Where next?"}
    fork --> explore["Explore"]
    fork --> roles["Roles · two questions, then the search"]
    fork --> call["Call Thomas"]
    fork --> stay["Stay on my line"]
    fork ==> beach[["The beach · did"]]
    roles -. "while the search runs" .-> beach
    beach ==> second["A second guess · from what you did, you confirm"]
    second --> kept["Explore together, and On the way"]
    kept --> tracking["The first real setback, in Tracking"]
```

## Tynel's grammar

Under the screens, Tynel works with a handful of moves, and they repeat on every page.

- **The import.** What's on paper comes in from LinkedIn and becomes the past on your line (*Sua linha*).
- **The question.** What you say goes on your line, in your words, at a place: Today (*Hoje*), On the way (*No caminho*), Where you want to get (*Onde você quer chegar*).
- **The guess.** What Thomas thinks of you is labelled "my guess · only you confirm" (*Palpite meu · só você confirma*). It stays only if you tap That's it (*É isso*). It comes with something to try in the next two weeks, which goes on your line as To test (*Para testar*). A confirmed guess is kept in Explore together (*Explorar juntos*).
- **The fork with an exit.** Every step offers what comes next and a way to stop: "Talk without this", "Do later", "I'll stay on my line for now", "Close for today".
- **The return.** A WhatsApp reminder, a search that runs again tomorrow at about 2 pm, and a first-week list ("2 of 5 done").
- **Your side.** The line says "No company sees" (*Nenhuma empresa vê*). Thomas can talk to partner companies about you "without saying who you are".

## What the recording says about the game

- **Everything Tynel knows is on paper or said.** Even Thomas's guess is built from words. Nothing in the first session comes from what the person does. The game is the only source of that, which is the brief's point.
- **The guess already exists, and it is the game's result.** Thomas's guess is one sentence about you, with three buttons. Our result is the same thing built from what you did. It doesn't need a new kind of screen or a new place in Tynel. It is Thomas's second guess.
- **Confirming is cheap.** Jovi confirmed Thomas's guess with one tap. A flattering sentence gets a yes. So the button is a gut check. The card needs the moments as evidence, and the real test is later setbacks (research/summary.md, section 6).
- **The promise is "five questions, then roles".** Anything between the conversation and the roles breaks it. The game can sit beside the roles, not in front of them.
- **The person arrives having already spent time.** The fork came at 6:55, after 90 seconds of LinkedIn device checks and five typed answers on a laptop. On a phone it will come later. Two minutes on a beach have to feel worth more than the roles they were promised.
- **The other paths have no end.** The explore thread ran for 9.5 minutes and about fifteen questions, with no count, until Thomas proposed a next step. The beach is two minutes, with a day you can see. A known length is something the game can promise and explore can't.
- **Tynel already has the places a persistence reading is for.** Tracking (*Acompanhando*) is where real setbacks will land: an intro declined, no reply, a rejection. Train (*Treinar*) has a drill called "After a hard interview".
- **Jovi's own answers show the said-against-did gap.** Asked what gets in the way, Jovi said: "space! somewhere that needs it." The neighbour setback takes exactly that, part of your beach. What someone does then, next to what they said, is the conversation Thomas can have after the game.

## Where it sits

### Recommended: at the fork, right after Thomas's guess

Thomas has just closed the first conversation and made a guess from what was said. The beach is offered as the other half:

> That was from what you told me. There's one thing I can't learn by asking. Two minutes on a beach, nothing to win. Afterwards I'll tell you what I saw.

It sits in "Where next?" (*Por onde você quer seguir?*), next to the roles, explore, the call and staying on the line.

- **It is the moment the brief names:** right after the first conversation with Thomas.
- **It keeps the promise.** The conversation is over, and the roles are one tap away and open either way. The game sits beside them, not in front of them.
- **The person has just learned what a guess is.** They have seen one and answered it. So the result reads as Thomas's second guess, not as a test score.
- **It doesn't say what it measures.** "Something I can't learn by asking" is true, and it says nothing about setbacks. The reveal stays after play (initial_prototype_design.md, the ending).

### A second chance: while the first search runs

If they pick roles, they answer two practical questions and get one role straight away while the search keeps going. In the recording it was still searching when the video ended, half a minute later. The beach can be offered once there: "Still searching. About two minutes. Meanwhile…"

- **It costs them nothing they wanted.** They already have a role in hand.
- **But it is a different moment.** They are waiting, and roles are on their mind. Log the slot, and keep readings from the two slots apart until they are shown to read alike.

### Later, as a different reading

For people who said not now, the beach can be one item on the first-week list or a WhatsApp nudge. The context is different again, so it is logged as its own source. This is also where the retest goes: a replay with a different script a few weeks later.

### Not here

| Where | Why not |
| --- | --- |
| Before the five questions or among them | It breaks "five questions, then roles", and comes before Thomas has earned any trust |
| In front of the roles, as a step to reach them | A game between someone and jobs is a test, and tests get faked. The obvious choice was faked most (d = 1.05; Ohlms et al. 2025) |
| In Train | Train is practice. A game there reads as a skill to get better at, so people play to do well |
| On the landing page, before sign-in | There is no Thomas yet and no conversation, so nothing to compare what they did against |

## What goes in

- **Nothing about the person changes the game.** The beach, the setbacks and their timing are the same for everyone (Kóbor et al. 2021).
- **One question beforehand, so said can be compared with did.** None of the five questions asks what someone does when their work is undone. The nearest is "What's getting in the way?", which lands in On the way. There are two options:
  - Thomas follows that question up with: "And when something you worked on gets undone, what do you usually do?" It comes early in the conversation, so it primes the beach less. But it changes Thomas's five questions.
  - Use the "in the way" answer as it is. This is looser, and changes nothing in Tynel.
- **Thomas's first guess, and what they tapped.** This doesn't change the reading. It shows whether people who tap That's it on everything also tap it on the beach.

## What comes out

The result is Thomas's guess card, built from the beach.

| Part | What it says | Event |
| --- | --- | --- |
| Label | "What I saw on the beach · only you confirm" | `result_shown {level, confidence}` |
| The guess | One sentence on the axis, for example "When something you made falls apart, you go straight back to it." Neither end is better | |
| The moments | The three setbacks, each with what they did and how soon | `moments_expanded` |
| How sure | The band, and "today, on this beach" | |
| Something to try | The two-week suggestion, as Thomas's first guess has. Tied to the first real setback, not to the beach | Becomes To test on the line |
| The buttons | That's it, Not quite, Leave it aside | `result_reaction {fits, not_quite, set_aside}` |

Use Tynel's three buttons instead of our yes, partly and no. "Leave it aside" is not "no". It means don't keep it, so Thomas doesn't use the reading.

If what they said and what they did point different ways, Thomas names it as an open question, not a verdict: "You told me X. On the beach, Y. Which is closer?" That goes into Explore together as "an open question", which the fork already promises.

## Where the reading goes afterwards

| Place in Tynel | What happens there |
| --- | --- |
| Explore together | The reading is kept as something Thomas noticed, marked "from the beach" with how sure Thomas is. Only if they confirmed it |
| Your line, On the way | The To test item sits here, next to what they said gets in their way |
| Tracking | When the first real setback comes (an intro declined, no reply, a rejection), the reading shapes Thomas's next message. This is also where the reading gets checked: how soon they ask for the next intro, apply again, or go quiet |
| Train, "After a hard interview" | Where Thomas sends them after a real setback, worded for where they sit on the axis |
| Roles | At most a reason shown to them, such as "a long process with a lot of silence". Never a filter |
| Companies | Nothing, at least until Tracking shows the reading holds |

Why the reading stays away from companies:

- **The line already promises it:** "No company sees."
- **Stakes bring faking.** If the beach could reach an employer, people would play as the ideal candidate (Ohlms et al. 2025). The reading works only while nothing rides on it.
- **It is thin.** Three setbacks on one afternoon is a guess. Thomas can represent someone on that once it has been checked against what they do, not before.

## Events at the seam

These are new events around the ones the game already logs (game_directions.md, section 6).

| When | Event |
| --- | --- |
| The conversation closes | `first_conversation_closed {questions_answered, guess_reaction}` |
| The beach is offered | `game_offered {slot: after_guess \| during_search \| first_week \| whatsapp, position}` |
| They choose | `fork_choice {beach \| roles \| explore \| call \| stay}` |
| The game starts | `session_start {source: slot}` |
| The result | `result_reaction {fits \| not_quite \| set_aside}` |
| It's kept | `reading_kept {in: explore_together}` |
| The first real setback | `real_setback {kind: intro_declined \| no_reply \| rejected}` |
| What they do next | `after_real_setback {ms_to_next_action, kind: new_intro \| apply \| train \| quiet}` |

`after_real_setback` is the outside test the plan has been waiting for (research/summary.md, section 6). It updates the same node, with what they do when a real company says no.

## Where people drop off

| Point | What to measure |
| --- | --- |
| The offer | The share who pick the beach, by slot and by position in the fork |
| Each setback | Quits at the tide, the kid and the neighbour |
| The result | The share who tap a button, and which one |
| Afterwards | The share of first real setbacks that have a confirmed reading to use |

## Open

- Does "something I can't learn by asking" get people to play, or does it sound like a test?
- In the fork, does the beach go above the roles or below them? The order changes who plays. Test both, and log the position.
- Should the said question go into Thomas's five, which changes Tynel's conversation, or stay out?
- Does a reading from the search slot read like one from the fork?
- When someone taps "Leave it aside", are the raw events kept for checking the game, or deleted with the reading?
