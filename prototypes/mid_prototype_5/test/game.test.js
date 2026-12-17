// The rules of the game, against the levels direction.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, INTRO_MS, IDLE_MS, TIDE_MS, waveMs } from '../shared/game.js';
import { createEvidence } from '../shared/evidence.js';
import { HOURGLASS_MS, BUDGET } from '../shared/levels.js';
import { smallestWall } from '../shared/solver.js';

// A game with a clock you move by hand.
function setup() {
  const g = createGame();
  let now = 0;
  g.start(now);
  g.begin(now);
  const at = (ms) => { now = ms; g.tick(now); };
  const wait = (ms) => { const end = now + ms; while (now < end) { now = Math.min(end, now + 50); g.tick(now); } };
  return { g, at, wait, now: () => now };
}
function finishLesson(t) {
  t.wait(INTRO_MS + 10);
  for (const c of t.g.level.beach.guide) { t.g.tapCell(c); t.wait(300); }
  assert.ok(t.g.send().ok);
  t.wait(5000);
  assert.equal(t.g.phase, 'held');
  t.g.next();
  t.wait(TIDE_MS + INTRO_MS + 10);
  assert.equal(t.g.level.def.id, 2);
}

test('beach 1: the wave waits for the dotted line', () => {
  const t = setup();
  t.wait(INTRO_MS + 10);
  const [a, b] = t.g.level.beach.guide;
  t.g.tapCell(a);
  assert.equal(t.g.send().why, 'guide');
  t.g.tapCell(b);
  assert.equal(t.g.canSend(), false);
});

test('tap places a block, tap again takes it back; the bucket holds 8', () => {
  const t = setup();
  finishLesson(t);
  const lv = t.g.level;
  const cells = [...Array(lv.beach.w * lv.beach.h).keys()].filter((i) => lv.beach.kind[i] === 1);
  for (const c of cells.slice(0, BUDGET)) assert.equal(t.g.tapCell(c).did, 'placed');
  assert.equal(t.g.tapCell(cells[BUDGET]).why, 'empty');
  assert.equal(t.g.tapCell(cells[0]).did, 'removed');
  assert.equal(lv.blocks.length, BUDGET - 1);
  assert.equal(t.g.tapCell(lv.beach.teddy).why, 'spot');
});

test('after a failed wave the wall stands; trying again takes the sand, leaves footprints, keeps the decorations', () => {
  const t = setup();
  finishLesson(t);
  const lv = t.g.level;
  const spot = [...Array(lv.beach.w * lv.beach.h).keys()].find((i) => lv.beach.kind[i] === 2);
  t.g.decorate(spot, 'tower');
  t.g.tapCell(5 * 9 + 4);
  t.g.send();
  t.wait(waveMs(13) + 100);
  assert.equal(t.g.phase, 'fail');
  assert.deepEqual(lv.blocks, [5 * 9 + 4], 'the wall stands beside the breach until they decide');
  assert.equal(t.g.tapCell(lv.beach.teddy).why, 'spot', 'a tap that does nothing is not a retry');
  assert.equal(t.g.phase, 'fail');
  t.g.tapCell(5 * 9 + 3);
  const retry = t.g.events.find((e) => e.type === 'retry');
  assert.ok(retry && retry.ms_after_result >= 0);
  assert.equal(t.g.phase, 'build');
  assert.deepEqual(lv.blocks, [5 * 9 + 3], 'the sea took the old wall; the bucket refilled');
  assert.deepEqual(lv.footprints, [5 * 9 + 4]);
  assert.equal(lv.decor.get(spot).length, 1);
});

test('decorations never touch the water: a tower stacks, a turret caps it, a flag tops it', () => {
  const t = setup();
  finishLesson(t);
  const lv = t.g.level;
  const spot = [...Array(lv.beach.w * lv.beach.h).keys()].find((i) => lv.beach.kind[i] === 2);
  assert.equal(t.g.decorate(spot, 'tower').height, 1);
  assert.equal(t.g.decorate(spot, 'tower').height, 2);
  assert.equal(t.g.decorate(spot, 'turret').height, 3);
  assert.equal(t.g.decorate(spot, 'flag').height, 4);
  assert.equal(t.g.decorate(spot, 'shell').did, 'removed', 'a full stack: the tap picks the top up');
  assert.equal(t.g.decorate(5 * 9 + 4, 'shell').why, 'not_here', 'not on sand a wall could use');
  // The same wall gives the same wave with or without decorations.
  const s = smallestWall(lv.beach, lv.reach, 8);
  for (const c of s.wall) t.g.tapCell(c);
  t.g.send();
  t.wait(5000);
  assert.equal(t.g.phase, 'held');
});

test('the hourglass: 45 s, then the tide turns and the next beach comes', () => {
  const t = setup();
  finishLesson(t);
  const start = t.now();
  t.wait(HOURGLASS_MS - 100);
  assert.notEqual(t.g.phase, 'tide');
  t.wait(200);
  assert.equal(t.g.phase, 'tide');
  const out = t.g.events.find((e) => e.type === 'timer_out');
  assert.ok(out && out.idle_ms > 40000, 'idle all the way: logged as idle, not persistence');
  assert.ok(t.now() - start < HOURGLASS_MS + 300);
  t.wait(TIDE_MS + 10);
  assert.equal(t.g.level.def.id, 3);
});

test('nothing touched for 5 s is an idle stretch, logged once', () => {
  const t = setup();
  finishLesson(t);
  t.wait(IDLE_MS + 2000);
  assert.equal(t.g.events.filter((e) => e.type === 'idle' && e.level === 2).length, 1);
});

test('a failure with less than 6 s left is not a decision', () => {
  const t = setup();
  const ev = createEvidence();
  t.g.on((e) => ev.push(e));
  finishLesson(t);
  t.wait(HOURGLASS_MS - 6500);
  t.g.tapCell(5 * 9 + 4);
  t.g.send();
  t.wait(8000);
  assert.equal(ev.all.filter((o) => o.node === 'retry').length, 0);
  assert.equal(ev.all.filter((o) => o.kind === 'late').length, 1);
});

test('skip is always there and costs nothing; every event carries the heartbeat', () => {
  const t = setup();
  t.wait(INTRO_MS + 10);
  assert.ok(t.g.next().ok);
  const e = t.g.events.find((x) => x.type === 'skipped');
  for (const k of ['v', 't', 'level', 'attempt', 'blocks', 'decor', 'left']) assert.ok(k in e, k);
  assert.equal(e.unseen, true);
});
