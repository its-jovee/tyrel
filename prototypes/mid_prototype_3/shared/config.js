// Versioned config. Everything that shapes what a player experiences lives
// here, so two sessions with the same game_version saw the same beach.
//
// Units: the beach is a grid of voxels. x runs across the beach, z from the
// sea (z = 0, the front edge at Jovi's angle) up the beach, y up (0 is the
// rock floor). Water is a depth per column, in voxels. Times are milliseconds.

export const GAME_VERSION = '0.4.0';

// The patch is square and small, so it fits a phone at about 16 CSS pixels a
// block. Its size is this one number; ?size= in the URL overrides it.
export const PATCH = 24;

export const SAND = {
  W: PATCH, // across
  D: PATCH, // from the sea up the beach
  H: 32, // layers
  seed: 20261217,
  substeps: 2, // sand and water steps per game tick: grains fall 2 voxels a tick

  // The untouched beach: height by distance from the sea, as (z, height)
  // points near the water, then a gentle rise to `back` at the far edge.
  // The wobble shapes the shoreline; the ripple keeps the rise's few steps
  // from being ruler lines across the screen.
  terrain: {
    front: [[0, 3], [3, 6], [7, 7]],
    back: 9,
    wobble: 0.6,
    ripple: 0.3,
    wetBelow: 5, // the water table: sand below this layer starts wet
    wetShore: 5, // rows past the waterline whose sand starts wet
  },

  // The sea is held at its level in the front rows and flows up the beach
  // from there. `level` is the height of the water's surface.
  sea: { zone: 2, level: 6.35 },

  // Probabilities per step, and the water's flow. The feel of the sand.
  rules: {
    soak: 0.08, // dry sand touching water turns wet
    drink: 0.05, // ...and takes this much water with it
    dissolve: 0.05, // built sand touching water turns loose, from the outside in
    packedResist: 0.5, // packed sand dissolves at this fraction of the rate
    packedLoosen: 0.004, // packed sand touching water turns wet
    settle: 0.02, // loose sand out of the water settles back to wet
    drift: 0.8, // how readily the current carries loose sand along
    flow: 0.2, // water: share of a height difference that starts to flow each step
    damp: 0.985, // water: how much of its flow it keeps from step to step (waves run on)
    drain: 0.0015, // water standing on the beach above the sea sinks into the sand
    wetMin: 0.04, // less water than this is a damp patch, not water
    gravity: 0.06, // falling grains, voxels per step squared
    maxFall: 1.2,
    roll: 12, // how far a landing grain may roll down the heap
  },
};

// The one tool. The bucket holds sand or it doesn't, and that alone decides
// what a press does:
//   empty     a press digs into the bucket for as long as you hold, until it is full
//   not empty a press turns it over where you press: wet sand stands as a
//             packed tower in the bucket's shape, dry sand slumps into a heap
// How long you hold decides how much you dig, never what the press does.
export const BUCKET = {
  capacity: 41, // a full bucket: four layers of 3 x 3 and a cross on top
  start: { wet: 41, dry: 0 }, // you arrive with a full bucket of wet sand
  digPerSec: 50, // how fast a hold fills the bucket
  digMin: 6, // a tap, however short, takes at least this much
  scoopRadius: 2.3, // the bowl a hold digs, in blocks from the middle
  scoopFalloff: 0.55, // how much shallower the bowl is per block out
  turnTicks: 12, // turning the bucket over takes this long (ticks of 1/60 s)
  empty: 'turn', // 'turn': over, like a real bucket; 'pour': always a heap
};

export const BASE_CONFIG = {
  game_version: GAME_VERSION,
  tickMs: 1000 / 60, // fixed logic step; one frame on most phones
  sand: SAND,
  bucket: BUCKET,
};

export function makeConfig(over = {}) {
  const size = over.size || PATCH;
  return {
    ...BASE_CONFIG,
    ...over,
    sand: {
      ...SAND, W: size, D: size, ...(over.sand || {}),
      rules: { ...SAND.rules, ...(over.sand?.rules || {}) },
    },
    bucket: { ...BUCKET, ...(over.bucket || {}), start: { ...BUCKET.start, ...(over.bucket?.start || {}) } },
  };
}
