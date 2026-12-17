// Scripted players. Each one drives the same sim a person does, through the
// same three inputs (tap, sit, stand), so its log is a real session log.
// Used headless by the tests and in the browser with ?bot=<name>.
//
// A bot is a list of plans, one per round:
//   pause     ms to wait after control returns before the first tap
//   tapMs     ms between taps
//   home      where to build
//   flagAfter plant the flag after this many taps (null = leave it lying)
//   maxTaps   stop after this many taps
//   decorate  move shells and seaweed first, build only when none are left
//   thenSit   press "Sit and watch the sea" when done

import { createSim } from './sim.js';

const HOME = { col: 4, row: 7 };

// Build order around home: centre first, then outwards. No cell is two rows
// seaward of the flag, so these bots never build walls.
const PATTERN = [
  [0, 0], [1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1], [0, -1], [1, -1], [-1, -1],
  [2, 0], [-2, 0], [2, 1], [-2, 1], [0, 2], [1, 2], [-1, 2], [2, -1], [-2, -1], [2, 2], [-2, 2],
  // Room for a fast builder after the neighbour has taken the middle.
  [3, 0], [-3, 0], [3, 1], [-3, 1], [3, 2], [-3, 2], [0, 3], [1, 3], [-1, 3], [2, 3], [-2, 3], [3, -1], [-3, -1],
];

const round1 = (tapMs, pause = 1500) => ({ pause, tapMs, home: HOME, flagAfter: 6 });

export const BOTS = {
  // Straight back at it: flag first, same spot, same pace.
  keep: {
    expect: 'keep_going',
    rounds: [round1(350), ...[0, 0, 0].map(() => ({ pause: 800, tapMs: 350, home: HOME, flagAfter: 0 }))],
  },
  // Takes a moment, comes back another way: new spot, flag once there is
  // something to put it on, then eases off.
  steady: {
    expect: 'steady',
    rounds: [
      round1(700),
      { pause: 4000, tapMs: 700, home: { col: 1, row: 8 }, flagAfter: 8, maxTaps: 14 },
      { pause: 4000, tapMs: 700, home: { col: 6, row: 6 }, flagAfter: 8, maxTaps: 14 },
      { pause: 4000, tapMs: 700, home: { col: 1, row: 8 }, flagAfter: 8, maxTaps: 14 },
    ],
  },
  // A few handfuls after the first wipe, sits down after the second.
  letgo: {
    expect: 'let_go',
    rounds: [
      round1(600),
      { pause: 6500, tapMs: 900, home: HOME, flagAfter: null, maxTaps: 6 },
      { pause: 5000, tapMs: 900, home: HOME, flagAfter: null, maxTaps: 1, thenSit: true },
      { idle: true },
    ],
  },
  // Never goes back to the flag, never stops: shells, then a new pile.
  redirect: {
    expect: 'steady',
    not: 'let_go',
    rounds: [
      round1(700),
      { pause: 2500, tapMs: 700, home: { col: 7, row: 4 }, flagAfter: null, decorate: true, maxTaps: 22 },
      { pause: 2500, tapMs: 700, home: { col: 1, row: 4 }, flagAfter: null, decorate: true },
      { pause: 2500, tapMs: 700, home: { col: 1, row: 8 }, flagAfter: null, decorate: true },
    ],
  },
  // Never works out what the beach is for.
  confused: { expect: 'not_enough', confused: true },

  // The two that check pace is not leaking into the reading (review, point 6).
  slowKeep: {
    expect: 'keep_going',
    rounds: [round1(1500), ...[0, 0, 0].map(() => ({ pause: 1500, tapMs: 1500, home: HOME, flagAfter: 0 }))],
  },
  fastLetgo: {
    expect: 'let_go',
    rounds: [
      round1(150, 800),
      { pause: 5000, tapMs: 150, home: HOME, flagAfter: null, maxTaps: 2, thenSit: true },
      { idle: true },
      { idle: true },
    ],
  },
  // Sits down before anything has happened. An opt-out, not a reading.
  sitsOut: {
    expect: 'not_enough',
    rounds: [{ pause: 1500, tapMs: 600, home: HOME, flagAfter: 6, maxTaps: 12, thenSit: true }, { idle: true }, { idle: true }, { idle: true }],
  },
};

export function createBot(name) {
  const def = BOTS[name];
  if (!def) throw new Error(`No bot called "${name}"`);
  let round = 0;
  let nextAt = 0;
  let taps = 0;
  let done = false;

  function act(sim) {
    const s = sim.state;
    if (s.phase !== 'round') return;
    if (s.round !== round) {
      round = s.round;
      taps = 0;
      done = false;
      const plan = def.confused ? { pause: 8000 } : def.rounds[round - 1];
      nextAt = s.wallMs + (plan.pause || 0);
    }
    if (done || s.wallMs < nextAt) return;
    if (def.confused) return confusedAct(sim);

    const plan = def.rounds[round - 1];
    if (plan.idle || s.sitting) { done = true; return; }
    if (plan.maxTaps != null && taps >= plan.maxTaps) {
      if (plan.thenSit) sim.sit();
      done = true;
      return;
    }
    const cell = nextCell(sim, plan, taps);
    if (cell) {
      const { x, y } = sim.cellCenter(cell.col, cell.row);
      sim.tap(x, y);
      taps++;
    }
    nextAt = s.wallMs + plan.tapMs;
  }

  // Taps the sea, opens help, taps the sky in a burst, gives up.
  function confusedAct(sim) {
    const s = sim.state;
    taps++;
    if (round === 1 && taps === 3) sim.emit('help_opened', {});
    const burst = round === 2 && taps <= 5;
    sim.tap(0.2 + 0.07 * (taps % 9), taps % 2 ? 0.22 : 0.08);
    nextAt = s.wallMs + (burst ? 250 : 2600);
    if (taps > 7) done = true;
  }

  return { name, expect: def.expect, act };
}

function nextCell(sim, plan, taps) {
  const s = sim.state;
  const { cols, rows, maxHeight } = sim.cfg.grid;
  const at = (c, r) => r * cols + c;
  const lyingThing = (c, r) =>
    (s.flag.state === 'lying' && s.flag.col === c && s.flag.row === r) ||
    s.items.some((it) => it.state === 'lying' && it.col === c && it.row === r);
  const around = () =>
    PATTERN.map(([dc, dr]) => ({ col: plan.home.col + dc, row: plan.home.row + dr })).filter(
      (p) => p.col >= 0 && p.col < cols && p.row >= 0 && p.row < rows && !s.neighbour[at(p.col, p.row)],
    );
  const free = around().filter((p) => !lyingThing(p.col, p.row));

  // Carrying something: put it down.
  if (s.held === 'flag') return free[0];
  if (s.held) return free.find((p) => !s.items.some((it) => it.col === p.col && it.row === p.row)) || free[0];

  if (plan.flagAfter != null && taps >= plan.flagAfter && s.flag.state === 'lying') return s.flag;
  if (plan.decorate) {
    const item = s.items.find((it) => it.state === 'lying');
    if (item) return item;
  }
  // Lowest pile first, so the castle grows evenly and no tap is wasted.
  const open = free.filter((p) => s.heights[at(p.col, p.row)] < maxHeight);
  if (!open.length) return null;
  const lowest = Math.min(...open.slice(0, 9).map((p) => s.heights[at(p.col, p.row)]));
  return open.find((p) => s.heights[at(p.col, p.row)] === lowest);
}

// Plays one whole session with no browser. Returns the sim, log included.
export function runBot(name, cfg, opts = {}) {
  const sim = createSim(cfg, { sessionId: opts.sessionId || `bot-${name}` });
  const bot = createBot(name);
  sim.emit('session_start', { source: `bot:${name}`, device: 'headless' });
  sim.step(1000);
  sim.emit('intro_shown', {});
  sim.step(1000);
  sim.begin();
  for (let i = 0; i < 20000 && sim.state.phase !== 'post'; i++) {
    bot.act(sim);
    sim.step(cfg.tickMs);
  }
  return sim;
}
