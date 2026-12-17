// The voxel sand and the bucket, on their own. These check what the
// measurement will lean on: sand is never made or lost by moving it, the same
// presses give the same beach, the bucket does what it says, and a press with
// no knowledge of the rules builds something.
//   npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { makeConfig } from '../shared/config.js';
import { createWorld } from '../shared/world.js';
import { isSand, DRY, WET, PACKED, LOOSE } from '../shared/sand.js';

const fresh = (over) => createWorld(makeConfig(over));
const run = (w, n) => { for (let i = 0; i < n; i++) w.tick(); };
// Every grain: on the beach, in the air, in the bucket, or taken by the sea.
const grains = (w) => w.sand.grains() + w.held();

// A hit on top of the column at (x, z), as a pointer would make it.
const hitAt = (w, x, z) => {
  const s = w.sand, c = z * s.W + x;
  return { x, z, y: s.top[c] - 1, water: s.water[c] > s.rules.wetMin, depth: s.water[c] };
};
let ids = 1;
// A press held for `ticks` (a tick is 1/60 s), then let go.
function press(w, x, z, ticks = 5) {
  const id = ids++;
  w.input({ kind: 'down', id, hit: hitAt(w, x, z) });
  run(w, ticks);
  w.input({ kind: 'up', id });
  w.tick();
}
function drag(w, from, to, steps = 30) {
  const id = ids++;
  w.input({ kind: 'down', id, hit: hitAt(w, from[0], from[1]) });
  w.tick();
  for (let k = 1; k <= steps; k++) {
    const x = Math.round(from[0] + ((to[0] - from[0]) * k) / steps), z = Math.round(from[1] + ((to[1] - from[1]) * k) / steps);
    w.input({ kind: 'move', id, hit: hitAt(w, x, z) });
    w.tick();
  }
  w.input({ kind: 'up', id });
  w.tick();
}
const settle = (w) => run(w, 30); // a turn lands, the sand settles a little
const typeAt = (w, x, y, z) => w.sand.type[(z * w.sand.W + x) * w.sand.H + y];

test('a naive player: plain clicks on the same spot build something within 5 seconds', () => {
  const w = fresh();
  // Five clicks a second apart on the middle of the beach, the first thing anyone tries.
  for (let k = 0; k < 5; k++) { press(w, 12, 14, 5); run(w, 54); }
  const st = w.sand.structure();
  assert.ok(w.ms <= 5000.01, `${w.ms} ms`);
  assert.ok(st.cells >= 40, `${st.cells} grains built`);
  assert.ok(st.tallest >= 4, `${st.tallest} tall`);
});

test('the bucket decides what a press does: full turns it over, empty digs', () => {
  const w = fresh();
  const seen = [];
  w.on((k) => { if (k === 'turn' || k === 'scoop') seen.push(k); });
  press(w, 12, 14, 40); // a long press with a full bucket still just turns it over
  settle(w);
  assert.equal(w.held(), 0);
  press(w, 6, 18, 2); // a short press with an empty one digs
  assert.ok(w.held() > 0);
  assert.deepEqual(seen, ['turn', 'scoop']);
});

test('holding fills the bucket: the longer you hold, the more it takes, up to a bucketful', () => {
  const amount = (ticks) => {
    const w = fresh({ bucket: { start: { wet: 0, dry: 0 } } });
    press(w, 12, 16, ticks);
    return w.held();
  };
  const tap = amount(1), half = amount(24), long = amount(90);
  const w = fresh();
  assert.equal(tap, w.T.digMin, 'a tap takes the least');
  assert.ok(half > tap && half < w.T.capacity, `half a second: ${half}`);
  assert.equal(long, w.T.capacity, 'a long hold fills it and stops');
});

test('a full wet bucket stands as a packed tower in the bucket\'s shape', () => {
  const w = fresh();
  const base = w.sand.topAt(12, 14);
  press(w, 12, 14);
  settle(w);
  run(w, 300);
  const s = w.sand;
  // Four layers of 3 x 3 and a cross on top: five tall in the middle, four at the corners.
  assert.equal(s.heightAt(12, 14), 5);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) assert.equal(s.heightAt(12 + dx, 14 + dz), 5);
  for (const [dx, dz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) assert.equal(s.heightAt(12 + dx, 14 + dz), 4);
  assert.equal(s.heightAt(14, 14), 0, 'nothing spills past the bucket\'s edge');
  assert.equal(typeAt(w, 12, base + 2, 14), PACKED);
  assert.equal(s.structure().packed, w.T.capacity);
});

test('a dry bucket slumps into a heap: lower and wider than the tower', () => {
  const w = fresh({ bucket: { start: { wet: 0, dry: 41 } } });
  press(w, 12, 14);
  run(w, 300);
  const st = w.sand.structure();
  let wide = 0;
  for (let x = 4; x <= 20; x++) if (w.sand.heightAt(x, 14) > 0) wide++;
  assert.ok(st.tallest <= 3, `${st.tallest} tall`);
  assert.ok(wide >= 5, `${wide} columns across`);
  assert.equal(st.packed, 0);
});

test('poured instead of turned over, even wet sand makes a heap', () => {
  const w = fresh({ bucket: { empty: 'pour' } });
  press(w, 12, 14);
  run(w, 300);
  const st = w.sand.structure();
  assert.ok(st.cells >= 38, `${st.cells}`);
  assert.ok(st.tallest <= 4, `${st.tallest} tall`);
  assert.equal(st.packed, 0);
});

test('a hold digs a bowl, not a well, about where and how deep the ghost showed', () => {
  const w = fresh({ bucket: { start: { wet: 0, dry: 0 } } });
  const ghost = w.preview(hitAt(w, 12, 16)).cells;
  assert.equal(ghost.length, w.T.capacity);
  const ghostDepth = new Map();
  for (const [x, , z] of ghost) ghostDepth.set(`${x},${z}`, (ghostDepth.get(`${x},${z}`) || 0) + 1);
  press(w, 12, 16, 90);
  run(w, 120);
  // Dry walls slide into the hole as it is dug, so the real bowl comes out a
  // little wider and shallower than the ghost, but over the same ground.
  let dug = 0, deepest = 0, cols = 0;
  for (const k of ghostDepth.keys()) { const [x, z] = k.split(',').map(Number); if (w.sand.heightAt(x, z) < 0) dug++; }
  for (let z = 8; z <= 24 && z < 24; z++) for (let x = 4; x <= 20; x++) { const h = w.sand.heightAt(x, z); if (h < 0) cols++; deepest = Math.min(deepest, h); }
  assert.ok(dug >= ghostDepth.size * 0.9, `${dug} of the ghost's ${ghostDepth.size} columns dug`);
  assert.ok(Math.abs(-deepest - Math.max(...ghostDepth.values())) <= 1, `${-deepest} deep, the ghost said ${Math.max(...ghostDepth.values())}`);
  assert.ok(cols >= 12 && cols <= ghostDepth.size + 16, `${cols} columns dug`);
});

test('the tower ghost is exactly where the tower stands', () => {
  const w = fresh();
  run(w, 20);
  const pv = w.preview(hitAt(w, 9, 15));
  assert.equal(pv.kind, 'add');
  assert.equal(pv.cells.length, 41);
  press(w, 9, 15);
  settle(w);
  for (const [x, y, z] of pv.cells) assert.equal(typeAt(w, x, y, z), PACKED, `${x},${y},${z}`);
});

test('digging beside a tower leaves the tower', () => {
  const w = fresh();
  press(w, 12, 14);
  settle(w);
  const before = w.sand.structure().cells;
  press(w, 12, 17, 90); // just below it on the beach
  run(w, 60);
  const mask = w.sand.ownedMask();
  assert.equal(w.sand.countMask(mask), before, 'none of the tower went into the bucket');
});

test('a drag with an empty bucket digs along the way: a moat', () => {
  const w = fresh({ bucket: { start: { wet: 0, dry: 0 }, capacity: 120 } });
  drag(w, [4, 16], [20, 16], 60);
  let dug = 0;
  for (let x = 4; x <= 20; x++) if (w.sand.heightAt(x, 16) < 0) dug++;
  assert.ok(dug >= 12, `${dug} columns dug along the drag`);
});

test('sand is never made or lost: only moved, held in the bucket, or carried off by the sea', () => {
  const w = fresh();
  run(w, 60);
  const before = grains(w);
  press(w, 12, 14);
  press(w, 6, 18, 90);
  press(w, 18, 10);
  drag(w, [4, 20], [16, 20]);
  press(w, 3, 5);
  for (let t = 0; t < 360; t++) { w.sand.sea.level = w.sand.sea.base + 2.5 * Math.min(1, t / 90); w.tick(); }
  for (let t = 0; t < 120; t++) { w.sand.sea.level = w.sand.sea.base + 2.5 * (1 - t / 120); w.tick(); }
  run(w, 200);
  assert.equal(grains(w), before);
  assert.ok(w.sand.sea.took > 0, 'the sea took some');
});

test('the same presses give the same beach, grain for grain', () => {
  const play = () => {
    const w = fresh();
    run(w, 20);
    press(w, 12, 14);
    press(w, 6, 18, 50);
    drag(w, [4, 20], [16, 12]);
    press(w, 16, 8);
    run(w, 200);
    return w.sand;
  };
  const a = play(), b = play();
  assert.deepEqual(a.type, b.type);
  assert.deepEqual(a.meta, b.meta);
  assert.deepEqual(a.water, b.water);
});

test('a preview never changes the beach or its random numbers', () => {
  const a = fresh(), b = fresh();
  run(a, 30); run(b, 30);
  for (let x = 1; x < 23; x += 3) a.preview(hitAt(a, x, 12));
  press(a, 12, 14); press(b, 12, 14);
  for (let x = 1; x < 23; x += 3) a.preview(hitAt(a, x, 16));
  press(a, 6, 18, 30); press(b, 6, 18, 30);
  run(a, 100); run(b, 100);
  assert.deepEqual(a.sand.type, b.sand.type);
  assert.equal(a.sand.rng.u32(), b.sand.rng.u32());
});

test('a press while the bucket is going over does nothing, and a second finger does nothing', () => {
  const w = fresh();
  const id = ids++;
  w.input({ kind: 'down', id, hit: hitAt(w, 12, 14) });
  w.input({ kind: 'down', id: ids++, hit: hitAt(w, 6, 6) });
  run(w, 40);
  w.input({ kind: 'up', id });
  run(w, 20);
  assert.equal(w.sand.structure().cells, 41);
  assert.equal(w.held(), 0);
});

test('off the patch, the press says so', () => {
  const w = fresh();
  const dead = [];
  w.on((k, d) => { if (k === 'dead') dead.push(d.reason); });
  w.input({ kind: 'down', id: ids++, hit: null });
  run(w, 3);
  assert.deepEqual(dead, ['outside']);
  assert.equal(w.held(), 41);
});

test('a tower turned over at the edge stays inside the patch', () => {
  const w = fresh();
  press(w, 0, 23);
  settle(w);
  assert.equal(w.sand.structure().cells, 41);
  assert.equal(w.sand.heightAt(1, 22), 5);
});

test('digging at the waterline gives wet sand, digging the dry beach gives dry', () => {
  const w = fresh({ bucket: { start: { wet: 0, dry: 0 } } });
  press(w, 12, w.sand.sea.shore, 30);
  assert.ok(w.bucket.wet > w.bucket.dry, JSON.stringify(w.bucket));
  const v = fresh({ bucket: { start: { wet: 0, dry: 0 } } });
  press(v, 12, 18, 30);
  assert.ok(v.bucket.dry > v.bucket.wet, JSON.stringify(v.bucket));
});

test('the beach starts wet at the shore and below the water table, dry on top', () => {
  const w = fresh();
  const s = w.sand;
  assert.equal(typeAt(w, 12, s.top[18 * s.W + 12] - 1, 18), DRY);
  assert.equal(typeAt(w, 12, 2, 18), WET);
  assert.equal(typeAt(w, 12, s.top[(s.sea.shore + 1) * s.W + 12] - 1, s.sea.shore + 1), WET);
  // The sea is on the patch: its front rows are under water.
  assert.ok(s.water[1 * s.W + 12] > 1);
});

test('the tide wears a tower down from its base, and the water soaks the beach', () => {
  const w = fresh();
  const z = w.sand.sea.shore + 3;
  press(w, 12, z);
  settle(w);
  const mask = w.sand.ownedMask();
  const before = w.sand.structure();
  for (let t = 0; t < 360; t++) { w.sand.sea.level = w.sand.sea.base + 2.5 * Math.min(1, t / 90); w.tick(); }
  for (let t = 0; t < 120; t++) { w.sand.sea.level = w.sand.sea.base + 2.5 * (1 - t / 120); w.tick(); }
  run(w, 200);
  const lost = w.sand.displacedFrom(mask);
  assert.ok(lost > before.cells * 0.3, `lost ${lost} of ${before.cells}`);
  assert.ok(w.sand.structure().tallest < before.tallest);
});

test('loose sand is what water makes of built sand', () => {
  const w = fresh();
  const s = w.sand;
  press(w, 12, s.sea.shore + 2);
  settle(w);
  for (let t = 0; t < 200; t++) { s.sea.level = s.sea.base + 2; w.tick(); }
  let loose = 0;
  for (let i = 0; i < s.type.length; i++) if (s.type[i] === LOOSE) loose++;
  assert.ok(loose > 0);
  assert.ok(isSand(LOOSE));
});

test('a ray straight down finds the top of the sand, and the water over the shallows', () => {
  const w = fresh();
  const s = w.sand;
  const hit = s.raycast(12.5, 30, 18.5, 0, -1, 0);
  assert.equal(hit.y, s.top[18 * s.W + 12] - 1);
  const wet = s.raycast(12.5, 30, 1.5, 0, -1, 0);
  assert.equal(wet.water, true);
});

test('the sea carries off sand washed into it, and counts what it takes', () => {
  const w = fresh();
  const s = w.sand;
  for (let k = 0; k < 40; k++) { s.spawn(12.5, 14, 0.5, WET, 1); w.tick(); }
  run(w, 60);
  assert.equal(s.sea.took, 40);
});

test('the patch size is one number: 24, 28 and 32 all build, settle and sleep', () => {
  for (const size of [24, 28, 32]) {
    const w = fresh({ size });
    assert.equal(w.sand.W, size);
    const before = grains(w);
    press(w, size - 3, size - 3); // the far corner, in the last, part-empty chunk
    press(w, size - 6, size - 4, 60);
    run(w, 240);
    assert.equal(grains(w), before, `size ${size}`);
    assert.equal(w.sand.heightAt(size - 3, size - 3), 5, `size ${size}: the tower in the last chunk stands`);
    assert.equal(w.sand.activeChunks(), 0, `size ${size}: asleep`);
  }
});

test('a settled beach sleeps, so a long session costs little', () => {
  const w = fresh({ size: 32 });
  run(w, 240);
  assert.equal(w.sand.activeChunks(), 0);
  const t0 = performance.now();
  run(w, 3600); // a minute of game time, idle
  const ms = performance.now() - t0;
  assert.ok(ms < 1000, `${ms.toFixed(0)} ms for a minute`);
});
