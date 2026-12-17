// Versioned config. Everything that shapes what a player experiences lives
// here, so two sessions with the same game_version saw the same beach.
//
// Units: the beach is a grid of voxels. x runs across the beach, z from the
// sea (z = 0) up the beach, y up (0 is the rock floor). Water is a depth per
// column, in voxels. Times are milliseconds.

export const GAME_VERSION = '0.5.0';

// The beach's size. Any size works; ?w= and ?d= in the URL override it.
export const BEACH = { W: 48, D: 64 };

export const SAND = {
  W: BEACH.W, // across
  D: BEACH.D, // from the sea up the beach
  H: 32, // layers
  seed: 20261217,
  substeps: 2, // sand and water steps per game tick: grains fall 2 voxels a tick

  // The untouched beach: height by distance from the sea, as (z, height)
  // points near the water, then a gentle rise to `back` at the far edge.
  // The wobble shapes the shoreline; the ripple keeps the rise's steps from
  // being ruler lines across the screen. Pads (flat ground under the
  // teddies) are added by makeConfig.
  terrain: {
    front: [[0, 3], [4, 6], [9, 7]],
    back: 13,
    wobble: 0.6,
    ripple: 0.3,
    wetBelow: 6, // the water table: sand below this layer starts wet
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

// The hand. A touch on sand always grabs, and letting go always drops. How
// long you hold still decides only how much, never what the touch does.
//   touch      a handful lifts out at once from a ring around the finger
//   hold still it grows, up to a full hand
//   drag       you carry it; growing stops for good
//   let go     it drops where the shadow is: wet sand as a packed lump,
//              dry sand poured into a cone
// So a plain tap lifts sand from the ring and drops it in the middle: a
// small mound with a dip around it.
export const HAND = {
  full: 30, // a full hand, in grains
  first: 15, // what a touch lifts at once
  growPerSec: 40, // how fast holding still adds to it
  ringOut: 3.5, // the ring the sand comes from: no further than this from the finger, in blocks...
  ringIn: 2.5, // ...and further than this. Below 0, a bowl right under the finger instead
  falloff: 0.1, // how much the ring prefers its inner columns
  slack: 1, // a grab takes from columns up to this much above where you touched
  stillCols: 1, // the finger may wander this many columns and still be holding still
  deepWater: 1.2, // water deeper than this: nothing to grab, a splash
  dropTicks: 5, // a handful takes this long to fall (ticks of 1/60 s)
  lumpTall: 1.6, // a wet lump's layers per block out from its middle
};

// The three teddies, the same for everyone. Each sits on a 4 x 4 pad of
// untouched beach, at a fraction of the beach's width and depth: near the
// water, mid-beach, high up. They face the sea.
export const TEDDIES = [
  { id: 'near', colour: 'brown', fx: 0.4, fz: 0.17 },
  { id: 'mid', colour: 'pink', fx: 0.67, fz: 0.45 },
  { id: 'high', colour: 'honey', fx: 0.36, fz: 0.73 },
];
export const TEDDY_SIZE = 4; // columns across and deep

export const BASE_CONFIG = {
  game_version: GAME_VERSION,
  tickMs: 1000 / 60, // fixed logic step; one frame on most phones
  sand: SAND,
  hand: HAND,
};

// Where each teddy's pad is on a beach of this size.
export function teddySpots(W, D) {
  return TEDDIES.map((t) => {
    const x0 = Math.max(1, Math.min(W - TEDDY_SIZE - 1, Math.round(t.fx * W - TEDDY_SIZE / 2)));
    const z0 = Math.max(1, Math.min(D - TEDDY_SIZE - 1, Math.round(t.fz * D - TEDDY_SIZE / 2)));
    return { ...t, x0, z0, x1: x0 + TEDDY_SIZE, z1: z0 + TEDDY_SIZE };
  });
}

export function makeConfig(over = {}) {
  const W = over.W || BEACH.W, D = over.D || BEACH.D;
  const teddies = over.teddies === false ? [] : teddySpots(W, D);
  const terrain = { ...SAND.terrain, ...(over.sand?.terrain || {}) };
  terrain.pads = teddies.map(({ x0, z0, x1, z1 }) => ({ x0, z0, x1, z1 }));
  return {
    ...BASE_CONFIG,
    ...over,
    teddies,
    sand: {
      ...SAND, W, D, ...(over.sand || {}), terrain,
      rules: { ...SAND.rules, ...(over.sand?.rules || {}) },
    },
    hand: { ...HAND, ...(over.hand || {}) },
  };
}
