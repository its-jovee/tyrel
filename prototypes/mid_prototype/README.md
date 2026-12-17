# Beach mid prototypes

The second round of the beach minigame, built from [the critique of the initial prototypes](../initial_prototypes_critique.md). It answers its two problems:

1. **The game was not fun to play.** The beach is now a falling-sand simulation seen from the side. You scoop sand with your hand, carry it and pour it. Wet sand from the waterline holds a steeper heap, and patting or squeezing sand packs it firm. The tide, the kid and the neighbour are physical events that knock the castle over, not deletions.
2. **The metrics were invisible.** A lab page puts two phones side by side: the game on the left, and on the right the Bayesian network updating as the player makes decisions.

What it measures has not changed: how someone responds after a setback, on an axis from "let go" through "steady" to "keep going". Neither end is the better one. The model, its prior and likelihood rows, the discounts for dependence, the rules for missing evidence, Thomas before and after, the result screen and the A/B split all carry over from [the initial prototypes](../initial_prototype/README.md). What feeds the model is new.

## Run

There is no build step and nothing to install. You need Node 20 or later.

```sh
cd prototypes/mid_prototype
npm run serve        # http://localhost:5174
npm test             # 46 tests, headless, about a minute
npm run bots         # each bot's reading in A and B; add -- -v for the evidence
```

`npm run serve` is a small static server that tells the browser never to cache. After changing a number in `shared/config.js`, a reload runs the new code.

| URL | What it is |
| --- | --- |
| `/` | Landing page with links to everything below |
| `/sandbox/` | Sand and water, no game. Step 1 of the critique's build order |
| `/a/` | Prototype A: "Keep your flag standing until sunset." |
| `/b/` | Prototype B: "It's your beach until sunset." The only change |
| `/lab/` | The game and the network side by side. Best on a laptop |
| `?bot=keep` | A bot plays instead of you. Also `steady`, `letgo`, `redirect`, `confused`, `slowKeep`, `fastLetgo`, `sitsOut` |
| `?speed=4` | Runs the clock faster, for use with a bot |
| `/lab/?v=b&bot=redirect` | The lab takes the variant, the player and the speed from its own controls too |

To try it on a phone, put the phone on the same Wi-Fi and open `http://<your-computer's-ip>:5174/sandbox/`.

## Start with the sandbox

The critique says step 1 is the test: if scooping and pouring is not satisfying on its own, nothing built after it will rescue the game. The sandbox is that test, and it has not been passed yet, because only a person on a phone can pass it. It has the sand, the sea, a flag, two shells, "Wave" and "Tide" buttons, and a ⚙ sheet with live sliders for the questions the critique says to settle by playing:

- How big is a handful? (260 grains)
- How fast does the hand fill? (420 grains a second, so a full hand in about 0.6 s)
- How long must you hold before it scoops? (130 ms)
- Also: pour speed, scoop size, the mound a flag needs, how fast wet walls slump, and how hard the tide dissolves.

The values in brackets are the defaults. They are the starting point the game uses, and they came from screenshots and bots, not from a hand on glass.

## The sand

The beach is a grid of 120 by 256 cells seen from the side, with the sea coming in from the left. Each cell is one material and moves by local rules every step.

| Material | How it behaves |
| --- | --- |
| Dry | Pours and settles at 45 degrees |
| Wet | Holds a slope of about 63 degrees. An edge grain slips now and then, so wet walls slump slowly |
| Loose | Wet sand that water has got into. Slides like dry sand, sinks in water, drifts with the current |
| Packed | Patted or squeezed. Stands vertical and resists water at half the rate |
| Water | Falls, spreads, soaks dry sand and loosens wet sand |
| Theirs | The neighbour's castle. Never moves and cannot be scooped |

The sea is held at its level in the leftmost columns and flows up the beach from there, so waves and the tide are water, not animations. Sand below the water table starts wet, so you get wet sand by digging deep or by scooping at the waterline. Sand washed or kicked into the sea is carried off, and the sea counts what it takes.

The rules are integer rules with a seeded random number generator, so the same inputs give the same beach, grain for grain. Settled sand sleeps in 16-by-16 chunks and costs nothing, so a whole session runs headless in about two seconds.

## Gestures

What a finger does in its first moments decides the gesture.

| Gesture | What it does |
| --- | --- |
| Hold still on sand | Scoops. A ring round the finger fills as the hand fills, and the hand follows its own hole down a little as it digs |
| Then drag | Carries the handful |
| Release | Pours it from where the finger is. The grains fall, land and roll down the heap |
| Quick tap | Pats: loose sand under the finger becomes packed |
| Drag straight away | Pushes sand ahead of the finger, for digging and scraping |
| Two fingers closing | Squeezes: sand under each finger is pushed to the middle and heaped up, then packed when you let go |
| Press the flag or a shell | Picks it up. Release puts it down. A shell pressed against a wall sticks to it |

A flag stands only on a mound at least 12 cells above the untouched beach. That gives the goal line in A something physical to mean. The pole is held by the sand round its foot, so a flag survives small slumps but falls when its mound is undermined.

## The setbacks, physically

| Setback | What happens |
| --- | --- |
| The tide | The sea rises 30 rows over 1.5 s, stays for 2.3 s and goes back out. Built sand under it dissolves from the outside in, so the castle slumps from its base, and the flag topples or floats off |
| The kid | A kid chasing a ball runs from right to left along the beach. Sand in the body's way is kicked into the air and lands ahead. The top of the castle falls into the gap, and the kid says sorry |
| The neighbour | Their castle grows in from the right to just past the middle of yours, shoving your sand aside and over. They stop short of a minimum of open beach, measured from the untouched shoreline |

Input is locked while a setback plays, so the pause before the next move is measured from the same moment for everyone. All three are aimed at the player's own work, so the loss is real for everyone who built something.

## What changed in the measurement

| Before (taps) | Now (sand) |
| --- | --- |
| Effort: taps per 10 s | Work per 10 s: grains poured, pushed or squeezed, plus 30 for a pat and 40 for carrying the flag or a shell. Judged against the player's own round-1 pace band, as before |
| Sand lost: piles deleted | The player's grains the setback moved: a mask of where their sand was, against where it is after |
| Same / different / elsewhere from cell taps | From where the poured sand went (the shift of its centre against the castle that was hit) and what shape it made (walls toward the sea, packing) |
| Flag back up: two taps | The flag counts as replanted only if it stands |
| A's "elsewhere": flag down at the end of the window | The flag never stood during the window. With real sand a replanted flag can fall again on its own, and that is still coming back to it |
| Gate: 3 taps of sand | 3 handfuls of at least 40 grains, and in A a flag that stood |

`shared/weights.js` is version `w-0.2.0`. The prior, the likelihood rows, the dependence discounts, the type weights and the band floor are unchanged. The pace bands, effort thresholds and cost thresholds are restated in grains, and the replant threshold moved from 8 s to 10 s because a mound comes first. The bots set these numbers; no person has.

## The lab

`/lab/` shows two phones.

- **Left:** the game, played by you or by a bot. It skips the chat with Thomas and starts at the intro.
- **Right:** the network. One node at the top shows three bars, let go, steady and keep going, starting at the prior (the dotted marks). Below it are three groups, one per setback, greyed until it happens. Each group holds its observations: what you did, the first move, the flag and the effort. Each shows its value, which way it leans, and its likelihood row as three tiny bars. Each is wired into its group's line, and each line into the top node. A wire's thickness is how much that observation can move the reading: its log likelihood ratio times the discount its setback is counted at (shown as ×0.32 and so on).
- **During a window**, the group shows a dashed, provisional estimate of what the reading would be if the window closed now, and the top bars show it as "40% → 52%". It firms up when the window closes. The chips then turn solid and a pulse runs up each wire before the bars move.
- **Missing evidence is shown as missing**, with the reason: "not counted: had stopped", "cost nothing". An observation the response already implies says "in the response".
- **Pace** sits under the groups, wired to the effort row, and states its thresholds.
- **The log** under the picture says what just changed, in plain words.
- **The scrubber** replays the session: the network rebuilds event by event, and the left phone shows the beach as it was (half-second snapshots). "▶ Replay" plays it back at 4×.
- **A and B, the player and the speed** are switchable from the top bar. "Export JSON" saves the session.

Both phones read the same event stream in one page. The right one calls the same `extractEvidence()` and `score()` as the result screen, so the final picture always matches what the player is told. The text debug overlay is gone.

## What the bots showed

Each bot plays through the same pointer gestures a finger makes: press, hold, drag, release, quick taps, and the sit button. Figures are the chances of let go, steady and keep going.

| Bot | What it does | Reading in A | Reading in B |
| --- | --- | --- | --- |
| `keep` | Rebuilds in the same spot at once, flag up as soon as there is a mound | keep going, .01 / .17 / .83 | same |
| `steady` | Pauses 4 s, rebuilds somewhere else, pats it, eases off | steady, .16 / .67 / .17 | steady, .14 / .66 / .20 |
| `letgo` | Three slow handfuls after the tide, sits down after the kid | let go, .52 / .39 / .09 | let go, .52 / .38 / .11 |
| `redirect` | Arranges the shells, then starts a new heap, never goes back to the flag | steady, .18 / .67 / .14 | steady, .14 / .60 / .25 |
| `confused` | Taps the sea and the sky, never scoops | no reading (gate) | same |
| `slowKeep` | `keep` at a quarter of the pace | keep going, .01 / .19 / .81 | same |
| `fastLetgo` | Very fast in round 1, sits down after the tide | let go, .49 / .35 / .15, "a faint lean" | same |
| `sitsOut` | Sits down before anything happens | no reading (sat out) | same |

What I take from this:

- **Every bot gets the reading it should, in both versions.** The tests assert it.
- **The readings are close to the first prototype's.** Rebuilding the inputs on sand did not move what the model says about the same behaviour.
- **Pace does not leak into the reading.** `slowKeep` moves 438 grains per 10 s and `keep` 1,869, and both read "keep going" at .81 and .83.
- **Redirecting does not read as letting go, but in A it is closer than it was.** The chance of "let go" for `redirect` is .18, against .12 in the first prototype, and the test's line is .2. The bot rebuilds in a new spot without the flag, so its window is long on "elsewhere".
- **B reads `redirect` closer to "keep going" than A does** (.25 against .14). This is the same instruction effect the first prototype showed.
- **"Let go" still never gets past "leaning".** Stopping removes the evidence for later setbacks.

The bots prove the scoring is consistent with its own assumptions on real sand. They say nothing about whether the sand is fun, or whether people behave like any of them.

## What building it turned up

- **Packing protects a castle from the tide.** That is the point of packing, but it means a careful builder loses less. The cost moderator handles it (a setback that cost little counts less), but how carefully someone builds now touches how much each setback counts. Watch for this in replays.
- **A flag on a fresh heap falls on its own.** Poured sand settles. The pole is now held by the sand round its foot, and A's "elsewhere" asks whether the flag stood at any point in the window, not whether it is up at the bell.
- **Digging next to your own castle undermines it.** That is physically right. The bots dig 30 or more columns away. People will either learn it or blame the game.
- **Every object on the beach is a spot where a press picks something up instead of scooping.** Five shells and a flag covered half the open beach. There are now three shells, the grab areas are tight, and a press into the sand under an object scoops.
- **The shoreline moves.** Digging, the tide and kicked sand change where the sea meets the beach. The neighbour aims from the untouched shoreline so that this does not change how much beach they leave.

## What still looks bad

- **Not tested on a real phone.** I checked it in headless Chrome at 390×844 with emulated touch, including a two-finger pinch. Touch feel, pinch on mobile Safari, audio unlock and frame rate on a mid-range Android are unverified. If pinch fights the browser, the one-finger fallbacks are patting and pushing.
- **No human has played it.** Every rule probability in `config.js` and every threshold in `weights.js` is set from bots and screenshots.
- **Bot castles are much bigger than a person's will be.** `keep` piles about 2,600 grains, 90 cells tall. The pace bands and cost thresholds are tuned to bots, and a person's numbers will look different.
- **The tide dissolves sand but does not carry it away.** What it leaves is a low wet heap where the castle was. That reads as a loss, but it is less dramatic than a wash.
- **Wet sand never dries.**
- **The replay's beach is snapshots,** not a re-simulation. It is fine for watching, but you cannot scrub the sand itself.
- **No haptics on iPhone.** `navigator.vibrate` is Android only.
- **The wire thickness has not met anyone who did not build it.** Log likelihood ratio times discount is an honest measure of influence, but whether a viewer reads it that way with no explanation is the critique's test, and it has not been run.

## Layout

```
sandbox/            the sand on its own, with the feel sliders
a/, b/              one page and one variant file each
lab/                the two-phone page and its styles
shared/config.js    the script, the sand's rules, the hand, the classifier's thresholds
shared/sand.js      the falling-sand grid; no DOM
shared/world.js     the hand, the gestures, the flag and the shells; no DOM
shared/sim.js       rounds, setbacks, sitting and the event log; no DOM
shared/sea.js       the sea's level over time: swell, waves, the tide
shared/classify.js  turns the window after a setback into a response class
shared/weights.js   every scoring weight, each with its reason
shared/scoring.js   evidence extraction and the reading
shared/bots.js      the bot players, by gesture
shared/render.js    the grid as pixels, the sky, the flag, the shells, the hand
shared/characters.js the kid, the neighbour, and you sitting down
shared/netview.js   the network, drawn
shared/lab.js       the lab: wiring, plain-language log, replay
shared/app.js       screens: Thomas, intro, play, result, follow-up
shared/input.js     pointer events to cell coordinates
shared/audio.js     synthesised sounds: scoop, pour, pat, squeeze
shared/copy.js      every string the player reads
test/, tools/       tests, the bot table, the dev server
```

Every event carries `session_id`, `ms`, `t`, `round`, `game_version`, `script_id` and `variant`, as before. The game version is `0.2.0` and the script is `beach-02-tide-kid-neighbour`. The last session is saved in the browser under `tynel-beach-last-session`.
