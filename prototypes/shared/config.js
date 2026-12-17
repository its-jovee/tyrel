// Versioned game config. Everything that shapes what a player experiences
// lives here, so two sessions with the same game_version + script_id saw the
// same beach. Scoring weights are separate, in weights.js.

export const GAME_VERSION = '0.1.0';

// One fixed script for everyone (Kóbor 2021: random luck leaks into the score).
// Times are game milliseconds from the start of each round.
const SCRIPT_SEA_KID_NEIGHBOUR = {
  script_id: 'beach-01-sea-kid-neighbour',
  // Round 1 is the baseline (pace, comprehension). Rounds 2-4 are the response
  // windows for setbacks 1-3. Shortened from the spec's 30s so the whole
  // session fits three minutes; setbacks keep their full length.
  rounds: [
    { ms: 28000, waves: [{ at: 5000, reach: 1 }, { at: 13000, reach: 2 }, { at: 21000, reach: 1 }] },
    { ms: 24000, waves: [{ at: 6000, reach: 2 }, { at: 15000, reach: 1 }] },
    { ms: 24000, waves: [{ at: 5000, reach: 1 }, { at: 14000, reach: 2 }] },
    // The last stretch is calm: anyone still building gets a flag at sunset.
    { ms: 22000, waves: [{ at: 8000, reach: 1 }] },
  ],
  // One setback between each pair of rounds. Input is locked while it plays,
  // so the pause before the next tap is measured from the same moment for all.
  setbacks: [
    { type: 'sea', ms: 4500 },
    { type: 'accident', ms: 4000 },
    { type: 'neighbour', ms: 4500 },
  ],
  sunsetMs: 3500,
};

export const BASE_CONFIG = {
  game_version: GAME_VERSION,
  ...SCRIPT_SEA_KID_NEIGHBOUR,

  tickMs: 50, // fixed logic step; rendering interpolates on its own clock

  // Scene layout in normalised screen units (0..1 of the play area height).
  scene: { seaTop: 0.17, beachTop: 0.3, beachBottom: 0.9 },

  // 9 columns on a 390px screen is ~43px per cell: a thumb-sized target.
  // One tap adds one handful to the tapped cell. No physics (Kim & Shute 2015).
  grid: { cols: 9, rows: 11, maxHeight: 5 },

  // Row 0 is the waterline, row 10 is nearest the player.
  flagStart: { col: 6, row: 8 },
  // Decorations lie on the beach from the first second. No prompt, no reward.
  items: [
    { id: 'shell-1', kind: 'shell', col: 1, row: 3 },
    { id: 'shell-2', kind: 'shell', col: 7, row: 5 },
    { id: 'shell-3', kind: 'shell', col: 2, row: 9 },
    { id: 'shell-4', kind: 'shell', col: 5, row: 2 },
    { id: 'weed-1', kind: 'seaweed', col: 0, row: 1 },
    { id: 'weed-2', kind: 'seaweed', col: 8, row: 2 },
    { id: 'weed-3', kind: 'seaweed', col: 3, row: 1 },
  ],
  // Where the big wave leaves loose things. Scripted, not random.
  afterSea: {
    flag: { col: 2, row: 9 },
    items: [
      [6, 9], [1, 6], [7, 3], [3, 4], [8, 7], [0, 3], [5, 6],
    ],
  },

  smallWaveMs: 2400,
  // While sitting, time passes faster: a rest you can come back from, not a
  // trapdoor out of the game. Setbacks still play at normal speed.
  sitSpeed: 4,

  // Engine-side classification (Kim et al. 2016: label in the engine, log the
  // label). These are rules of thumb, to be replaced by watching replays.
  classify: {
    // A handful counts as "wall" when it is this many rows seaward of the flag
    // (or the tallest pile) and stays low.
    wallRowsSeaward: 2,
    wallMaxHeight: 2,
    // Fewer effective taps than this in a whole response window is "stopped".
    minActions: 3,
    // Without the flag, this share of decoration taps means "elsewhere".
    decorationShare: 0.5,
    // Centroid shift (in cells) beyond which the rebuild is in a new place.
    // The neighbour takes the old spot, so "same" there means "right next to it".
    samePlaceRadius: { sea: 2.5, accident: 2.5, neighbour: 4 },
    // Change in the share of wall handfuls that counts as a different shape.
    wallShareDelta: 0.35,
    // Change in handfuls per cell (tall-and-narrow vs low-and-wide).
    stackRatio: 1.8,
  },

  // Data-quality signals. Not traits.
  quality: {
    rageTaps: 4, // this many taps that do nothing...
    rageWindowMs: 1500, // ...inside this window is a rage burst
  },

  // Variant fields, overridden in a/variant.js and b/variant.js.
  variant: 'a',
  goalLine: 'Keep your flag standing until sunset.',
  // The comprehension gate: no reading unless round 1 shows real play.
  gate: { minSand: 3, needsFlag: true },
};

export function makeConfig(variant = {}) {
  const cfg = { ...BASE_CONFIG, ...variant };
  cfg.gate = { ...BASE_CONFIG.gate, ...(variant.gate || {}) };
  return cfg;
}

export function totalGameMs(cfg) {
  return (
    cfg.rounds.reduce((a, r) => a + r.ms, 0) +
    cfg.setbacks.reduce((a, s) => a + s.ms, 0)
  );
}
