// Versioned game config. Everything that shapes what a player experiences
// lives here, so two sessions with the same game_version + script_id saw the
// same beach. Scoring weights are separate, in weights.js.
//
// Units: the beach is a grid of cells seen from the side. x is the column
// (0 at the sea), y is the row (0 at the top). Times are milliseconds.

export const GAME_VERSION = '0.2.0';

// The falling-sand grid. 120 columns on a 390px phone is 3.25px a cell:
// big enough to see grains, small enough that a handful is a heap.
export const SAND = {
  cols: 120,
  rows: 256, // deep ground below the screen edge, so the beach can sit higher on it
  seed: 20261217,
  substeps: 2, // sand steps per game tick: falling speed is 2 cells a tick

  // The untouched beach, as (x, surface row) points. The seabed drops to the
  // left; the beach rises gently to the right.
  terrain: {
    points: [[0, 184], [30, 153], [119, 140]],
    rock: 6, // bottom rows that never move
    wetBelow: 155, // the water table: sand below this row starts wet
    wetShore: 8, // columns past the waterline whose sand starts wet
  },

  // The sea is held at a level in the leftmost columns and flows from there.
  sea: { zone: 10, level: 154 },

  // Probabilities per sand step. These are the feel of the sand; the sandbox
  // has sliders for the ones worth arguing about.
  rules: {
    sink: 0.55, // a grain falls through water this often
    wetSlip: 0.0015, // a wet grain on an edge slips off it (walls slump slowly)
    soak: 0.08, // dry sand touching water turns wet
    drink: 0.35, // ...and swallows the water cell
    loosen: 0.012, // wet sand touching water turns loose: water gets into it
    packedLoosen: 0.004, // packed sand touching water turns wet
    dissolve: 0.07, // built sand under the risen sea turns loose, from the outside in
    packedResist: 0.5, // packed sand dissolves at this fraction of the rate
    settle: 0.02, // loose sand out of the water settles back to wet
    drift: 0.5, // how much the current pushes loose sand around
    spread: 4, // cells water can run sideways in one step
    evaporate: 0.003, // a one-cell film of water on wet sand dries up
    gravity: 0.22, // particles (pours, kicked sand), cells per step squared
    maxFall: 3,
  },
};

// The hand: what each gesture does. In cells and milliseconds.
export const HAND = {
  holdMs: 130, // press this long without moving and the hand starts to scoop
  moveTol: 2.5, // move further than this first and it is a push, not a scoop
  carryTol: 4, // once scooping, move further than this and you are carrying
  scoopRadius: 9,
  handful: 260, // grains a full hand holds
  fillPerSec: 420, // how fast the hand fills while holding
  pourPerTick: 12, // how fast a released handful pours out
  patRadius: 5,
  pushRadius: 5,
  pinchRadius: 5,
  // A flag stands only on a mound at least this many cells above the
  // untouched beach. It gives the goal something physical to mean.
  flagMound: 12,
  flagHeight: 15, // drawn size, and the grab area
};

// One fixed script for everyone (Kóbor 2021: random luck leaks into the score).
const SCRIPT_TIDE_KID_NEIGHBOUR = {
  script_id: 'beach-02-tide-kid-neighbour',
  // Round 1 is the baseline (pace, comprehension). Rounds 2-4 are the response
  // windows for setbacks 1-3. Waves are small surges that wet the shore and
  // nibble anything built at the waterline. `rise` is in rows.
  rounds: [
    { ms: 28000, waves: [{ at: 6000, rise: 4, ms: 2600 }, { at: 15000, rise: 6, ms: 2800 }, { at: 23000, rise: 4, ms: 2600 }] },
    { ms: 24000, waves: [{ at: 7000, rise: 6, ms: 2800 }, { at: 16000, rise: 4, ms: 2600 }] },
    { ms: 24000, waves: [{ at: 5000, rise: 4, ms: 2600 }, { at: 14000, rise: 6, ms: 2800 }] },
    // The last stretch is calm: anyone still building gets a flag at sunset.
    { ms: 22000, waves: [{ at: 9000, rise: 3, ms: 2600 }] },
  ],
  // One setback between each pair of rounds. Input is locked while it plays,
  // so the pause before the next action is measured from the same moment.
  setbacks: [
    // The tide comes all the way up the beach, sits, and goes back out. The
    // castle is not deleted: its base turns to slurry and it slumps.
    { type: 'sea', ms: 6000, rise: 30, riseMs: 1500, holdMs: 2300 },
    // A kid chasing a ball runs through the beach and kicks up what is in the way.
    { type: 'accident', ms: 4000, bodyW: 6, bodyH: 17 },
    // The neighbour's castle grows in from the right and shoves yours aside.
    { type: 'neighbour', ms: 4500, minFree: 34, minTake: 30 },
  ],
  sunsetMs: 3500,
};

export const BASE_CONFIG = {
  game_version: GAME_VERSION,
  ...SCRIPT_TIDE_KID_NEIGHBOUR,

  tickMs: 1000 / 60, // fixed logic step; one frame on most phones
  sand: SAND,
  hand: HAND,

  // Shells lie on the beach from the first second. No prompt, no reward.
  // Seaweed was cut (initial README): shells are enough to offer a second
  // activity. Three, not five: on a beach you scoop from, every shell is a
  // spot where a press picks something up instead. Columns; they settle.
  shells: [46, 80, 112],
  flagStart: 92,

  // While sitting, time passes faster: a rest you can come back from, not a
  // trapdoor out of the game. Setbacks still play at normal speed.
  sitSpeed: 4,

  // Work: how much effort an action is worth, in cells of sand moved. Pouring
  // and pushing move real cells. A pat moves none but is deliberate work; so
  // is carrying the flag or a shell. Effort = work per 10 s (weights.js).
  work: { pat: 30, object: 40, pinchPacked: 0.5 },

  // Engine-side classification (Kim et al. 2016: label in the engine, log the
  // label). Rules of thumb, to be replaced by watching replays.
  classify: {
    // Fewer actions than this in a whole response window is "stopped".
    minActions: 3,
    // A handful counts toward the gate only if it is this big.
    minHandful: 40,
    // Sand poured this many columns seaward of the flag (or of the highest
    // point) and landing low counts as a wall against the sea.
    wallSeaward: 14,
    wallMaxHeight: 10,
    // Without the flag, this share of shell moves means "elsewhere".
    decorationShare: 0.5,
    // Shift of the poured sand's centre (columns) beyond which the rebuild is
    // somewhere new. The neighbour takes the old spot, so "same" there means
    // "right next to it".
    samePlace: { sea: 16, accident: 16, neighbour: 26 },
    // Change in the share of pours that are walls, or of actions that pack
    // (pats and pinches), that counts as building a different way.
    wallShareDelta: 0.35,
    packShareDelta: 0.35,
  },

  // Data-quality signals. Not traits.
  quality: {
    rageTaps: 4, // this many actions that do nothing...
    rageWindowMs: 1500, // ...inside this window is a rage burst
  },

  // Variant fields, overridden in a/variant.js and b/variant.js.
  variant: 'a',
  goalLine: 'Keep your flag standing until sunset.',
  // The comprehension gate: no reading unless round 1 shows real play.
  gate: { minHandfuls: 3, needsFlag: true },
};

export function makeConfig(variant = {}) {
  const cfg = { ...BASE_CONFIG, ...variant };
  cfg.gate = { ...BASE_CONFIG.gate, ...(variant.gate || {}) };
  return cfg;
}

export function totalGameMs(cfg) {
  return cfg.rounds.reduce((a, r) => a + r.ms, 0) + cfg.setbacks.reduce((a, s) => a + s.ms, 0);
}
