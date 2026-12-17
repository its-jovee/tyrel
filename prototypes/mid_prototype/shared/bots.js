// Scripted players. Each one drives the same sim a person does, through the
// same pointer gestures (press, hold, drag, release; quick taps; the sit
// button), so its log is a real session log and its sand really moves.
// Used headless by the tests and in the browser with ?bot=<name>.
//
// A bot is a list of plans, one per round:
//   pause      ms to wait after control returns before the first gesture
//   gap        ms between gestures
//   hold       ms to hold while scooping (how full the hand gets)
//   home       column to build at
//   flagAfter  carry the flag to the top after this many handfuls (null = leave it)
//   maxActions stop after this many gestures
//   decorate   move shells onto the castle first
//   patEvery   pat the top after every this-many handfuls
//   thenSit    press "Sit and watch the sea" when done

import { createSim } from './sim.js';
import { THEIRS, WATER, isSand } from './sand.js';

const HOME = 72;
const round1 = (gap, pause = 1500, hold = 650) => ({ pause, gap, hold, home: HOME, flagAfter: 1 });

export const BOTS = {
  // Straight back at it: same spot, flag up as soon as there is a mound.
  keep: {
    expect: 'keep_going',
    rounds: [round1(300), ...[0, 0, 0].map(() => ({ pause: 800, gap: 300, hold: 650, home: HOME, flagAfter: 1 }))],
  },
  // Takes a moment, comes back another way: a new spot, packs it, eases off.
  steady: {
    expect: 'steady',
    rounds: [
      round1(1500),
      { pause: 4000, gap: 1500, hold: 650, home: 48, flagAfter: 2, maxActions: 6, patEvery: 1 },
      { pause: 4000, gap: 1500, hold: 650, home: 98, flagAfter: 2, maxActions: 6, patEvery: 1 },
      { pause: 4000, gap: 1500, hold: 650, home: 48, flagAfter: 2, maxActions: 6, patEvery: 1 },
    ],
  },
  // A few handfuls after the tide, sits down after the kid.
  letgo: {
    expect: 'let_go',
    rounds: [
      round1(1200),
      { pause: 6500, gap: 2500, hold: 500, home: HOME, flagAfter: null, maxActions: 3 },
      { pause: 5000, gap: 2500, hold: 500, home: HOME, flagAfter: null, maxActions: 1, thenSit: true },
      { idle: true },
    ],
  },
  // Never goes back to the flag, never stops: arranges the shells (twice
  // over), then starts a new heap somewhere else.
  redirect: {
    expect: 'steady',
    not: 'let_go',
    rounds: [
      round1(1500),
      { pause: 2500, gap: 1200, hold: 600, home: 100, flagAfter: null, decorate: true, maxActions: 10 },
      { pause: 2500, gap: 1200, hold: 600, home: 46, flagAfter: null, decorate: true },
      { pause: 2500, gap: 1200, hold: 600, home: 50, flagAfter: null, decorate: true },
    ],
  },
  // Never works out what the beach is for.
  confused: { expect: 'not_enough', confused: true },

  // The two that check pace is not leaking into the reading (review, point 6).
  slowKeep: {
    expect: 'keep_going',
    rounds: [round1(3000, 1500, 900), ...[0, 0, 0].map(() => ({ pause: 1500, gap: 3000, hold: 900, home: HOME, flagAfter: 1 }))],
  },
  fastLetgo: {
    expect: 'let_go',
    rounds: [
      round1(80, 800, 550),
      { pause: 5000, gap: 100, hold: 550, home: HOME, flagAfter: null, maxActions: 1, thenSit: true },
      { idle: true },
      { idle: true },
    ],
  },
  // Sits down before anything has happened. An opt-out, not a reading.
  sitsOut: {
    expect: 'not_enough',
    rounds: [{ pause: 1500, gap: 1200, hold: 650, home: HOME, flagAfter: 1, maxActions: 5, thenSit: true }, { idle: true }, { idle: true }, { idle: true }],
  },
};

let nextId = 1000;

export function createBot(name) {
  const def = BOTS[name];
  if (!def) throw new Error(`No bot called "${name}"`);
  let round = 0;
  let nextAt = 0;
  let actions = 0;
  let handfuls = 0;
  let lastWasPat = false;
  let done = false;
  let ops = [];
  const moved = new Map(); // shell id -> times this bot moved it this round

  function act(sim) {
    const s = sim.state;
    while (ops.length && ops[0].at <= s.wallMs) {
      const op = ops.shift();
      sim.pointer(op.kind, op.id, op.x, op.y);
    }
    if (s.phase !== 'round') { ops = []; return; }
    if (s.round !== round) {
      round = s.round;
      actions = 0; handfuls = 0; lastWasPat = false; done = false; ops = []; moved.clear();
      const plan = def.confused ? { pause: 8000 } : def.rounds[round - 1];
      nextAt = s.wallMs + (plan.pause || 0);
    }
    if (done || ops.length || s.wallMs < nextAt) return;
    if (def.confused) return confusedAct(sim);

    const plan = def.rounds[round - 1];
    if (plan.idle || s.sitting) { done = true; return; }
    if (plan.maxActions != null && actions >= plan.maxActions) {
      if (plan.thenSit) sim.sit();
      done = true;
      return;
    }
    const end = gesture(sim, plan);
    actions++;
    nextAt = end + plan.gap;
  }

  // Queue one gesture's pointer events; return when it ends (wall ms).
  function gesture(sim, plan) {
    const { world, sand } = sim;
    const now = sim.state.wallMs;
    const H = world.H;
    const id = nextId++;
    const f = world.flag;
    // If the neighbour's castle stands on home now, build right beside it.
    const nb = sim.state.neighbour;
    const home = nb && plan.home >= nb.target - 4 ? nb.target - 12 : plan.home;
    plan = { ...plan, home };
    const peak = peakNear(sand, home);

    // The flag, once there is a mound for it, with a little to spare.
    if (plan.flagAfter != null && handfuls >= plan.flagAfter && f.state !== 'standing' && peak.h >= H.flagMound + 3) {
      lastWasPat = false;
      return drag(now, id, f.x, f.y, peak.x, sand.topAt(peak.x) - 6, 0, 300);
    }
    // A shell, onto the castle.
    if (plan.decorate) {
      const shell = world.shells.find((o) => o.state === 'resting' && (moved.get(o.id) || 0) < 2);
      if (shell) {
        moved.set(shell.id, (moved.get(shell.id) || 0) + 1);
        lastWasPat = false;
        const x = plan.home + ((actions % 3) - 1) * 3;
        return drag(now, id, shell.x, shell.y, x, sand.topAt(x) - 2, 0, 300);
      }
    }
    // Pat the top.
    if (plan.patEvery && handfuls > 0 && handfuls % plan.patEvery === 0 && !lastWasPat) {
      lastWasPat = true;
      const y = sand.topAt(peak.x);
      ops.push({ at: now, kind: 'down', id, x: peak.x, y }, { at: now + 50, kind: 'up', id, x: peak.x, y });
      return now + 50;
    }
    // A handful: scoop from open beach nearby, pour it on top of home.
    lastWasPat = false;
    const from = digSpot(sim, plan.home, handfuls);
    const to = plan.home + [0, -3, 3, -1, 2][handfuls % 5];
    handfuls++;
    return drag(now, id, from, sand.topAt(from) + 1, to, sand.topAt(to) - 10, plan.hold, 250);
  }

  // Press, hold, carry in five steps, release.
  function drag(now, id, x0, y0, x1, y1, hold, carry) {
    ops.push({ at: now, kind: 'down', id, x: x0, y: y0 });
    for (let k = 1; k <= 5; k++) {
      ops.push({ at: now + hold + (carry * k) / 5, kind: 'move', id, x: x0 + ((x1 - x0) * k) / 5, y: y0 + ((y1 - y0) * k) / 5 });
    }
    ops.push({ at: now + hold + carry + 17, kind: 'up', id, x: x1, y: y1 });
    return now + hold + carry + 17;
  }

  // Taps the sea, opens help, taps the sky in a burst, gives up.
  function confusedAct(sim) {
    const s = sim.state;
    actions++;
    if (round === 1 && actions === 3) sim.emit('help_opened', {});
    const burst = round === 2 && actions <= 5;
    const id = nextId++;
    const x = 4 + (actions % 5);
    const y = actions % 2 ? sim.sand.sea.base + 4 : 10;
    ops.push({ at: s.wallMs, kind: 'down', id, x, y }, { at: s.wallMs + 60, kind: 'up', id, x, y });
    nextAt = s.wallMs + (burst ? 250 : 2600);
    if (actions > 7) done = true;
  }

  return { name, expect: def.expect, act };
}

// The highest point of sand the player can plant on, within a few columns
// of home. The neighbour's castle does not count.
function peakNear(sand, home) {
  let best = { x: home, h: -Infinity };
  for (let x = home - 6; x <= home + 6; x++) {
    if (sand.at(x, sand.topAt(x)) === THEIRS) continue;
    const h = sand.heightAt(x);
    if (h > best.h) best = { x, h };
  }
  return best;
}

// Somewhere to scoop from: open beach 30-44 columns from home, on the side
// away from the neighbour's castle and out of the sea.
function digSpot(sim, home, n) {
  const { sand } = sim;
  const ok = (x) => {
    if (x < sand.waterline() + 3 || x > sand.cols - 3) return false;
    if (sim.world.objects.some((o) => Math.abs(o.x - x) < 7)) return false; // not on a shell or the flag
    const t = sand.at(x, sand.topAt(x));
    return isSand(t) && t !== THEIRS && sand.at(x, sand.topAt(x) - 1) !== WATER;
  };
  const offs = [32, 38, 44, 35, 41];
  for (const dir of [1, -1]) {
    const x = home + dir * offs[n % offs.length];
    if (ok(x)) return x;
  }
  for (let d = 12; d < sand.cols; d++) for (const x of [home + d, home - d]) if (ok(x)) return x;
  return home;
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
