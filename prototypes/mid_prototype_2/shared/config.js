// Versioned config. Everything that shapes what a player experiences lives
// here, so two sessions with the same game_version saw the same beach.
//
// Units: the beach is a grid of voxels. x runs across the beach, z from the
// sea (z = 0, the far edge) toward the viewer, y up (0 is the rock floor).
// Water is a depth per column, in voxels. Times are milliseconds.

export const GAME_VERSION = '0.3.0';

export const SAND = {
  W: 64, // across
  D: 96, // from the sea toward the viewer
  H: 32, // layers
  seed: 20261217,
  substeps: 2, // sand and water steps per game tick: grains fall 2 voxels a tick

  // The untouched beach: height by distance from the far edge, as (z, height)
  // points, plus a gentle wobble along x so the shoreline is not a ruler line.
  terrain: {
    points: [[0, 1], [22, 5], [30, 7], [95, 9]],
    wobble: 0.6,
    wetBelow: 5, // the water table: sand below this layer starts wet
    wetShore: 6, // rows past the waterline whose sand starts wet
  },

  // The sea is held at its level in the far rows and flows up the beach from
  // there. `level` is the height of the water's surface.
  sea: { zone: 3, level: 6.35 },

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

// The three tools. One pointer, no timing thresholds: what the press does is
// decided by the tool in hand, never by how long or how still the press is.
export const TOOLS = {
  start: 'bucket', // the first thing anyone tries should build something
  capacity: 120, // grains the bucket holds
  startWith: 120, // you arrive with a full bucket of dry sand
  endless: false, // the critique's fallback: pouring never empties the bucket

  // Spade: a press takes a bite into the bucket; a drag cuts a trench.
  bite: 16,
  biteRadius: 1.8,
  trench: 5, // grains per voxel of drag
  trenchRadius: 1.3,

  // Bucket: sand pours as long as the press lasts and follows the pointer. A
  // press, however short, pours at least a dollop.
  dollop: 20,
  pourPerTick: 2, // 120 grains a second
  spread: 0.9, // the stream's width, in voxels from the pointer
  dropHeight: 5, // grains fall from this far above the sand

  // Hand: a press pats the sand under it firm; a drag pats along the way.
  patRadius: 1.6,
  patDepth: 2,
  patWaterMax: 0.6, // deeper water than this is out of reach
};

export const BASE_CONFIG = {
  game_version: GAME_VERSION,
  tickMs: 1000 / 60, // fixed logic step; one frame on most phones
  sand: SAND,
  tools: TOOLS,
};

export function makeConfig(over = {}) {
  return {
    ...BASE_CONFIG,
    ...over,
    sand: { ...SAND, ...(over.sand || {}), rules: { ...SAND.rules, ...(over.sand?.rules || {}) } },
    tools: { ...TOOLS, ...(over.tools || {}) },
  };
}
