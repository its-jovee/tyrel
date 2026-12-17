// Every number the reading depends on, with the reason it has that value.
// None of these are fitted: there is no data yet. They are stated beliefs,
// written down so they can be argued with and later replaced (Kim et al. 2016
// started near .1 per observable and reached .36 only after tuning on players).
//
// Likelihood rows are P(observation | level) in the order of LEVELS. Only the
// ratio between columns matters, so rows do not need to sum to anything.

export const WEIGHTS_VERSION = 'w-0.2.0';

export const LEVELS = ['let_go', 'steady', 'keep_going'];

export const WEIGHTS = {
  // Slightly more weight in the middle: most people are not at an end, and a
  // flat prior would let one observation name someone.
  prior: [0.3, 0.4, 0.3],

  observables: {
    // Time from control returning to the first gesture that does something
    // (the moment the finger went down). Weak on purpose: a pause can be
    // thinking, or a notification.
    pause: {
      binsMs: { quick: 2000, slow: 6000 }, // < quick, quick..slow, > slow
      quick: [0.22, 0.33, 0.45],
      medium: [0.3, 0.4, 0.3], // nearly flat: 2-6 s says very little
      slow: [0.48, 0.34, 0.18],
    },

    // Was the flag put back up so that it stands, and how soon. The strongest
    // single observable. It now needs a mound under it (config.hand.flagMound),
    // so "fast" is a few handfuls and a carry: still roughly the same work for
    // everyone, so it depends little on how fast someone moves sand.
    // Only counted when the flag actually went down and the player came back
    // to the goal (otherwise the response class already says it).
    replant: {
      fastMs: 10000, // was 8 s for two taps; a mound first takes a little longer
      fast: [0.12, 0.33, 0.55],
      late: [0.22, 0.48, 0.3], // came back to it after doing something else first
      none: [0.55, 0.33, 0.12], // variant B only: built on without the flag
    },

    // Work per 10 s of the response window: sand moved, in cells, plus a fixed
    // amount for a pat or for carrying the flag or a shell (config.work). Any
    // kind of work counts, so decorating is effort, not absence. Thresholds
    // depend on the player's own round-1 pace band, see `pace`.
    effort: {
      little: [0.58, 0.3, 0.12],
      some: [0.25, 0.45, 0.3],
      lots: [0.14, 0.33, 0.53],
    },

    // The engine's label for the round after a setback (classify.js).
    response: {
      same: [0.12, 0.3, 0.58], // straight back at the same thing
      // Came back to the goal another way. Between steady and keep going; kept
      // close to flat between those two because "how" is not "how much".
      different: [0.15, 0.45, 0.4],
      // Stayed on the beach, left the goal lying. This is redirecting, not
      // quitting: steady gets the most, and let go must stay below it.
      elsewhere: [0.3, 0.52, 0.18],
      // Did almost nothing. Weaker than sitting: it may be a notification.
      stopped_idle: [0.55, 0.32, 0.13],
      // Chose "Sit and watch the sea" and stayed. The clearest let-go signal
      // the game has, because it is a deliberate, labelled choice.
      stopped_sat: [0.7, 0.22, 0.08],
    },

    // Sat down for a while, then got back up and carried on.
    sat_returned: [0.4, 0.45, 0.15],
  },

  // Round-1 pace picks which effort thresholds apply. A coarse band instead of
  // dividing by baseline: a ratio would pass round-1 noise 1:1 into the score
  // (Hedge 2018), and round 1 includes learning the controls.
  //
  // Units are cells of work per 10 s. A handful is about 260 cells. A steady
  // builder pours one every two seconds or so (~1300); someone finding their
  // way, one every five (~500). Set from the bots and a few minutes of play;
  // no human data yet.
  pace: {
    // Work per 10 s in round 1, from first touch to round end.
    bands: { slow: 650, fast: 1700 }, // < slow, slow..fast, > fast
    // Effort bins per band: below `little` is little, above `lots` is lots.
    // As in the first prototype, "lots" sits near the bottom of each band:
    // keeping up your own round-1 pace after a loss counts as lots.
    effort: {
      slow: { little: 150, lots: 380 },
      medium: { little: 280, lots: 650 },
      fast: { little: 600, lots: 1300 },
    },
  },

  // Exponents that shrink evidence. 1 = count in full, 0 = ignore.
  dependence: {
    // Pause, replant, effort and class within one setback are one stretch of
    // behaviour seen four ways, not four independent observations.
    withinSetback: 0.6,
    // The three setbacks are not independent either: the first loss colours
    // what follows (Kobor 2021), and three is far below the 10-15 the
    // research summary asks for.
    acrossSession: 0.6,
  },

  // Context: what kind of setback it was. Fully confounded with order, so
  // these only say how much to trust each one, never "which kind stops you".
  type: {
    sea: 0.9, // first, total, impersonal; also the first surprise of the game
    accident: 1.0, // cleanest: partial, nobody's fault, mid-session
    neighbour: 0.8, // mixes in social comparison and end-of-session fatigue
  },

  // Moderator: what the setback cost this player (Mislevy 2014: score against
  // the opportunity, not the event).
  // Sand lost is now a count of the player's own cells the setback moved.
  cost: {
    minSandLost: 60, // below this, with the flag still up, nothing happened: missing
    largeSandLost: 300, // a bit more than a handful
    large: 1.0, // flag down or a real chunk of work gone
    small: 0.6, // something was lost, but not much
  },

  // Display only. Three setbacks cannot justify a narrow band, whatever the
  // posterior says (Hedge 2018: ~.45 retest for much longer tasks).
  bandFloor: 0.28,
  // max posterior -> wording on the result screen
  confidenceWords: { faint: 0.5, clear: 0.7 },
};
