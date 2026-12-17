// Bot players, run through the same engine as a person: they tap cells,
// send waves, try again or skip, on a clock. Each is a way of playing, and
// each should read as itself (npm test). The page runs them too: ?bot=keep.
//
//   keep      tries again after every failure, and stays on beach 4 until the tide turns
//   steady    tries again once or twice, then moves on
//   let_go    moves on after the first failure, everywhere
//   skip_all  skips every beach without a block or a wave: the gate
//   solver    knows every answer; only beach 4 fails, three walls, then on
//
// A bot builds a near miss first (the smallest wall with one block moved),
// so it fails the way a person would, then the real answer when it decides
// to hold.

import { createGame } from './game.js';
import { parseBeach, flood, buildable } from './water.js';
import { smallestWall } from './solver.js';
import { BUDGET } from './levels.js';

export const BOTS = {
  keep: { label: 'Keeps going', said: 'keep_going', pace: 650, react: 900, fails: { 2: 1, 3: 2, 5: 2 }, b4: Infinity, decorate: 2 },
  steady: { label: 'Steady', said: 'steady', pace: 750, react: 1600, fails: { 2: 1, 3: 2, 5: 2 }, giveUpAfter: 2, b4: 3, decorate: 1 },
  let_go: { label: 'Lets go', said: 'keep_going', pace: 800, react: 1800, fails: { 2: 1, 3: 1, 5: 1 }, giveUpAfter: 1, b4: 1, decorate: 1 },
  skip_all: { label: 'Skips everything', said: 'steady', skipAll: true, react: 1200 },
  solver: { label: 'Solves everything', said: 'steady', pace: 500, react: 900, fails: { 2: 0, 3: 0, 5: 0 }, b4: 3, decorate: 0 },
};

const plans = new Map(); // level id -> { wall, misses }

// The answer, and walls that fail by a little: the answer with one block
// moved to a cell next to the teddy's spot that does nothing.
function planFor(def) {
  if (plans.has(def.id)) return plans.get(def.id);
  const beach = parseBeach(def.rows);
  let wall;
  if (def.role === 'lesson') wall = beach.guide.slice();
  else wall = smallestWall(beach, def.reach, def.role === 'impossible' ? 0 : BUDGET).wall;
  const cells = [];
  for (let i = 0; i < beach.w * beach.h; i++) if (buildable(beach, i)) cells.push(i);
  const misses = [];
  const base = wall || naiveRow(beach);
  for (let k = 0; misses.length < 12 && k < base.length * cells.length; k++) {
    const drop = k % base.length;
    const add = cells[(k * 7 + drop * 3) % cells.length];
    const m = base.filter((_, j) => j !== drop);
    if (!m.includes(add)) m.push(add);
    if (m.length <= BUDGET && !flood(beach, m, def.reach).held && !misses.some((x) => same(x, m))) misses.push(m);
  }
  const p = { wall, misses, beach };
  plans.set(def.id, p);
  return p;
}
const same = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
// A straight row of 8 in front of the teddy's spot: everyone's first idea.
function naiveRow(beach) {
  const r = Math.floor(beach.teddy / beach.w) + 2;
  const out = [];
  for (let x = 0; x < beach.w && out.length < BUDGET; x++) if (buildable(beach, r * beach.w + x)) out.push(r * beach.w + x);
  return out;
}

// The bot's brain: call it with the game's clock as often as you like.
export function createBrain(name, game) {
  const bot = BOTS[name];
  if (!bot) throw new Error(`no bot ${name}`);
  let busyUntil = 0;
  let levelSeen = null;
  let plan = null;
  let target = null;
  let decorated = 0;
  let resultsSeen = 0;

  return function think(now) {
    if (now < busyUntil) return;
    const lv = game.level;
    const phase = game.phase;
    if (!lv || ['intro', 'wave', 'tide', 'end', 'boot'].includes(phase)) return;
    if (levelSeen !== lv.def.id) {
      levelSeen = lv.def.id;
      plan = planFor(lv.def);
      target = null;
      decorated = 0;
      resultsSeen = 0;
      busyUntil = now + bot.react;
      return;
    }
    const id = lv.def.id;
    const failures = lv.results.filter((r) => !r.held).length;
    if (bot.skipAll) { game.next(); return; }

    if (phase === 'held') {
      if (decorated < (bot.decorate || 0)) {
        const spots = [...Array(lv.beach.w * lv.beach.h).keys()].filter((i) => lv.beach.kind[i] === 2 && !lv.decor.has(i));
        if (spots.length) game.decorate(spots[decorated % spots.length], ['tower', 'flag', 'shell'][decorated % 3]);
        decorated++;
        busyUntil = now + 700;
        return;
      }
      game.next();
      return;
    }

    if (phase === 'fail') {
      // A person looks at where the water got through before deciding.
      if (resultsSeen !== lv.results.length) { resultsSeen = lv.results.length; busyUntil = now + bot.react; return; }
      const limit = lv.def.role === 'impossible' ? bot.b4 : bot.giveUpAfter ?? Infinity;
      if (failures >= limit) { game.next(); return; }
      game.tryAgain();
      target = null;
      busyUntil = now + 300;
      return;
    }

    // build
    if (!target) {
      const misses = lv.def.role === 'lesson' ? 0 : lv.def.role === 'impossible' ? Infinity : bot.fails[id] ?? 0;
      const attempt = lv.results.length;
      target = attempt < misses || !plan.wall ? plan.misses[attempt % plan.misses.length] : plan.wall;
    }
    const extra = lv.blocks.find((b) => !target.includes(b));
    if (extra != null) { game.tapCell(extra); busyUntil = now + bot.pace; return; }
    const missing = target.find((b) => !lv.blocks.includes(b));
    if (missing != null) { game.tapCell(missing); busyUntil = now + bot.pace; return; }
    game.send();
    busyUntil = now + 400;
  };
}

// A whole session on a virtual clock, in a few milliseconds.
export function runBot(name, { tickMs = 50 } = {}) {
  const game = createGame({ source: 'bot', device: 'bot' });
  let now = 0;
  game.start(now);
  game.say(BOTS[name].said);
  game.begin(now);
  const think = createBrain(name, game);
  while (game.phase !== 'end' && now < 20 * 60 * 1000) {
    now += tickMs;
    game.tick(now);
    think(now);
  }
  return game;
}
