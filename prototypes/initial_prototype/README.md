# Beach prototypes

Two versions of the beach minigame from `initial_prototype_design.md`. Both try to learn one thing from what a person does: how they respond after a setback, on an axis from "let go" through "steady" to "keep going". Neither end is the better one.

My opinion of the spec is in [REVIEW.md](REVIEW.md). This file covers how to run the prototypes, what each one tests, what the bots showed and what I would still change.

## Run

There is no build step and nothing to install. You need Python 3 for the static server and Node 20 or later for the tests.

```sh
cd prototypes/initial_prototype
npm run serve        # http://localhost:5173
npm test             # 33 tests, headless
npm run bots         # prints each bot's reading in A and B; add -- -v for the evidence
```

| URL | What it is |
| --- | --- |
| `/` | Landing page with links to everything below |
| `/a/` | Prototype A |
| `/b/` | Prototype B |
| `?debug=1` | Live event stream, evidence and reading over the game, with a JSON export button |
| `?bot=keep` | A bot plays instead of you. Also `steady`, `letgo`, `redirect`, `confused` |
| `?speed=4` | Runs the clock four times faster, for use with a bot |

To try it on a phone, put the phone on the same Wi-Fi and open `http://<your-computer's-ip>:5173/a/`.

A session is about three minutes: roughly 20 seconds of chat, 111 seconds on the beach (four rounds of 28, 24, 24 and 22 seconds, three setbacks, and the sunset) and under a minute on the result.

## Deploy

The folder is a static site. Serve `prototypes/initial_prototype/` as the site root on any static host, with no build command and the output directory set to `.`. Paths are relative, so it also works from a subpath. The pages carry `noindex`.

Nothing has been deployed. It has only run on localhost.

## What each prototype tests

**A is the spec as written, plus the changes from the review.** The intro says "Keep your flag standing until sunset."

**B changes one thing.** The intro says "It's your beach until sunset." Everything else is the same: the same script, the same setbacks in the same order, and the same scoring weights.

The reason for B is the review's second point. If the game tells you to keep the flag up, then replanting it may measure whether you follow instructions, not whether you persist. B removes the instruction, so the two can be compared. Two things follow from the removed line and are part of the same variable:

- The entry gate in A needs sand and a flag placement. In B it needs sand only, because nobody told the player the flag matters.
- A response is classed as "went elsewhere" in A when the flag is still down at the end of the window. B cannot use the flag that way, so it uses what the player was doing before the setback.

The question to ask of real sessions is whether the spread of readings differs between A and B, and which one players say "sounds like me" to more often. The result screen logs that answer as `result_reaction`.

## What the bots showed

Each bot plays the same deterministic script through the same engine the browser uses. Figures are the chances of let go, steady and keep going.

| Bot | What it does | Reading in A | Reading in B |
| --- | --- | --- | --- |
| `keep` | Rebuilds the same thing at once, every time | keep going, .01 / .17 / .83 | same |
| `steady` | Pauses, then rebuilds somewhere else | steady, .04 / .79 / .17 | same |
| `letgo` | Does less after the tide, then sits down | let go, .52 / .39 / .09 | let go, .52 / .38 / .11 |
| `redirect` | Stays busy but turns to shells and seaweed | steady, .12 / .65 / .23 | steady, .08 / .53 / .39 |
| `confused` | Taps the sea and the sky, never builds | no reading (gate) | no reading (gate) |
| `slowKeep` | `keep` at a third of the tapping speed | keep going, .01 / .17 / .83 | same |
| `fastLetgo` | Fast tapper who stops after the first setback | let go, .49 / .35 / .15, "a faint lean" | same |
| `sitsOut` | Sits down before anything happens | no reading (sat out) | same |

What I take from this:

- **Every bot gets the reading it should, in both versions.** The tests assert it.
- **Redirecting does not read as letting go.** The chance of "let go" for `redirect` stays under .2.
- **The confused bot trips the gate** and gets "I could not read anything from that", with the blame placed on the game.
- **Tapping speed does not leak into the reading.** `slowKeep` and `keep` get the same result because effort is judged against the player's own pace from round one.
- **"Let go" never gets past "leaning".** A player who stops gives no evidence for later setbacks, so those are treated as missing and the reading stays wide. I think that is correct, but it means the game is more confident about people who keep going than about people who stop.
- **B reads `redirect` closer to "keep going" than A does** (.39 against .23). Without a named goal, going back to shells looks like carrying on with what you were doing. This is the instruction effect the two versions are meant to expose, shown here on a bot.

The bots prove the scoring is consistent with its own assumptions. They say nothing about whether real people behave like any of them.

## Where I disagreed with the spec, and what I did

| Review point | What the prototypes do |
| --- | --- |
| Three setbacks is thin evidence | The result says "today, on this beach". The axis always shows an uncertainty band with a minimum width, and the words stop at "fairly clear" |
| The goal line may measure obedience | Prototype B removes that one line |
| The response classes are not points on one axis | The classifier asks "did the flag go back up?" first. How the player rebuilt is described in words and never moves the dot by itself |
| Observations within one setback are counted twice | The response class decides which other observations count. Evidence inside a setback is discounted to .6, and again to .6 across the session |
| Setback type is tangled with order | Order is fixed, so I cannot separate them. The neighbour, which comes last, has the lowest weight (.8), and the result says so |
| Raw tapping speed is a nuisance | Round one sets a coarse pace band (slow, medium, fast), and effort after a setback is judged within that band |

Smaller changes from the spec, each for a stated reason:

- **Rounds are 28, 24, 24 and 22 seconds**, so the whole session fits in three minutes.
- **Sitting is reversible.** Tapping the sand stands you back up. A one-way exit would make "let go" a single irreversible tap.
- **Sitting and idling are scored differently.** Choosing to sit is stronger evidence of letting go than simply not tapping, which could be a phone call.
- **The invitation can be declined**, and "Not now" still offers the beach later.
- **The kid says sorry.** A setback with no one at fault is a different event from one with a culprit.
- **The result admits the events were planned** and happen to everyone in the same order.
- **A setback that cost nothing is not scored.** If the tide reaches an empty beach there was nothing to persist at.

## What still looks bad

- **Not tested on a real phone.** I checked it in headless Chrome at 390×844. Touch feel, audio unlock and safe-area insets on mobile Safari are unverified.
- **No human has played it.** Every threshold and weight in `shared/weights.js` is a reasoned guess. The comments give the reasons, but none has met data.
- **Piles have a height ceiling of five.** A fast player can fill every reachable cell, and their effort then looks low. I hit this with the `keep` bot and fixed the bot, not the game.
- **The snapshot crop is fixed.** If the player built off to one side, the picture on the result screen mostly shows the neighbour's castle.
- **The moment text can sound mechanical.** "First tap after 0.8 s. Flag back up after 1.1 s." is honest but reads like a log line.
- **The follow-up from Thomas is a stub** with one canned use of the reading per level.
- **The sand is stacked discs.** It is pleasant enough, but the tap feedback is a puff and a short hiss, which is some way from "satisfying".
- **The neighbour's setback is hard to read at a glance.** Grey piles appear on your spot, and the speech bubble carries most of the meaning.

## What I would cut

- **The numbers under "How I read this".** I would keep the plain-language lines and move the likelihood triples to debug only. Most players will not open them, and those who do may read more precision into them than exists.
- **Seaweed.** Shells are enough to offer a second activity.
- **The sound toggle**, if testing shows nobody uses it. The phone's mute switch does the same job.
- **The self-report question's link to the game**, if it is ever proposed. The answer is logged for comparison and deliberately does not change the reading. A test asserts this.

## Layout

```
a/, b/              one page and one variant file each
shared/config.js    the script: rounds, setbacks, timings, versions
shared/sim.js       the beach, with no DOM; emits every event
shared/classify.js  turns the window after a setback into a response class
shared/weights.js   every scoring weight, each with its reason
shared/scoring.js   evidence extraction and the reading
shared/bots.js      the bot players
shared/app.js       screens and input
shared/render.js    canvas drawing
shared/copy.js      every string the player reads
test/, tools/       bot tests and the bot table printer
```

Every event carries `session_id`, `ms`, `round`, `game_version` and `script_id`. The last session is also saved in the browser under `tynel-beach-last-session`.
