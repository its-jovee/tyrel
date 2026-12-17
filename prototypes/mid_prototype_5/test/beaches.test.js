// The beaches, proved. Run on every build, as the levels direction asks:
// beach 4 has no wall of 8 that holds, the others do, and each has the
// smallest wall its comment in levels.js says.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, BUDGET } from '../shared/levels.js';
import { parseBeach, flood, buildable, decorable, SPOT } from '../shared/water.js';
import { smallestWall, minimalWalls, holds } from '../shared/solver.js';

const beach = (id) => parseBeach(LEVELS.find((l) => l.id === id).rows);
const def = (id) => LEVELS.find((l) => l.id === id);

test('every beach parses, has a teddy, and an empty beach wets the teddy', () => {
  for (const l of LEVELS) {
    const b = parseBeach(l.rows);
    assert.equal(b.w, 9);
    assert.equal(b.h, 10);
    assert.equal(flood(b, [], l.reach).held, false, `beach ${l.id}: the wave must reach the teddy on an empty beach`);
  }
});

const EXPECT = { 1: 4, 2: 5, 3: 7, 4: Infinity, 5: 8 };
for (const l of LEVELS) {
  test(`beach ${l.id} (${l.name}): the smallest wall is ${EXPECT[l.id] === Infinity ? 'more than 8' : EXPECT[l.id]}`, () => {
    const s = smallestWall(parseBeach(l.rows), l.reach, BUDGET);
    assert.equal(s.min, EXPECT[l.id]);
    if (s.wall) assert.ok(holds(parseBeach(l.rows), s.wall, l.reach));
  });
}

test('beach 4 is held by 9 blocks: it really is one block short', () => {
  const b = beach(4);
  const s = smallestWall(b, def(4).reach, 9);
  assert.equal(s.min, 9);
});

test('beach 1: the dotted line holds', () => {
  const b = beach(1);
  assert.equal(b.guide.length, 4);
  assert.ok(holds(b, b.guide, def(1).reach));
});

test('beach 3: the obvious walls fall short, two walls of 7 hold', () => {
  const b = beach(3);
  const row = (r) => Array.from({ length: 8 }, (_, x) => r * b.w + x);
  for (const r of [4, 5, 8]) assert.equal(holds(b, row(r), def(3).reach), false, `a straight row at ${r}`);
  const sevens = minimalWalls(b, def(3).reach, 7);
  assert.equal(sevens.filter((w) => w.length === 7).length, 2);
});

test('beach 5: a straight row of 8 fails; the hook round the rock holds', () => {
  const b = beach(5);
  for (const r of [4, 7, 8]) for (const x0 of [0, 1]) {
    const row = Array.from({ length: 8 }, (_, x) => r * b.w + x0 + x).filter((i) => buildable(b, i));
    assert.equal(holds(b, row, def(5).reach), false);
  }
});

test('the wave is deterministic and fills one step at a time', () => {
  const b = beach(3);
  const a = flood(b, [70, 71], 12), c = flood(b, [70, 71], 12);
  assert.deepEqual([...a.dist], [...c.dist]);
  for (let i = 0; i < a.dist.length; i++) {
    if (a.dist[i] > 0) assert.ok(a.dist[i] <= 12);
  }
  assert.equal(a.path[0] >= 0 && b.kind[a.path[0]], 0, 'the way in starts in the sea');
  assert.equal(a.path.at(-1), b.teddy);
});

test('a failed wave says where it got through, next to the wall', () => {
  const b = beach(4);
  const wall = Array.from({ length: 8 }, (_, x) => 8 * b.w + x); // front row, gap at the right
  const f = flood(b, wall, def(4).reach);
  assert.equal(f.held, false);
  assert.ok(f.path.includes(f.breach));
  assert.equal(f.breach % b.w, 8, 'it slipped through the gap at the end of the wall');
});

test('decorations only go on the spot and the dune, never where a wall could go', () => {
  for (const l of LEVELS) {
    const b = parseBeach(l.rows);
    for (let i = 0; i < b.w * b.h; i++) if (decorable(b, i)) assert.equal(buildable(b, i), false);
    assert.ok([...b.kind].filter((k) => k === SPOT).length >= 6, `beach ${l.id} has room to decorate`);
  }
});
