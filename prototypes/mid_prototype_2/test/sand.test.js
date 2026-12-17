// The voxel sand and the tools, on their own. These check what the
// measurement will lean on: sand is never made or lost by moving it, the same
// inputs give the same beach, each tool does what it says, and a press with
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
function click(w, x, z, ticks = 6) {
  const id = ids++;
  w.input({ kind: 'down', id, hit: hitAt(w, x, z) });
  run(w, ticks);
  w.input({ kind: 'up', id });
  w.tick();
}
function drag(w, from, to, steps = 12) {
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
const tool = (w, name) => { w.input({ kind: 'tool', tool: name }); w.tick(); };

test('a naive player: plain clicks with the tool you start with build a pile within 5 seconds', () => {
  const w = fresh();
  // Five clicks a second apart on the same spot, the first thing anyone tries.
  for (let k = 0; k < 5; k++) { click(w, 32, 62); run(w, 53); }
  const st = w.sand.structure();
  assert.ok(w.ms <= 5000.01, `${w.ms} ms`);
  assert.ok(st.cells >= 80, `${st.cells} grains built`);
  assert.ok(st.tallest >= 3, `${st.tallest} tall`);
});

test('a naive drag with the tool you start with pours a ridge, not a dot', () => {
  const w = fresh();
  run(w, 30);
  const id = ids++;
  w.input({ kind: 'down', id, hit: hitAt(w, 20, 60) });
  for (let k = 0; k <= 40; k++) { w.input({ kind: 'move', id, hit: hitAt(w, 20 + Math.round(k * 0.6), 60) }); w.tick(); }
  w.input({ kind: 'up', id });
  run(w, 120);
  let raised = 0;
  for (let x = 18; x <= 46; x++) if (w.sand.heightAt(x, 60) > 0) raised++;
  assert.ok(raised >= 18, `${raised} columns raised along the drag`);
});

test('sand is never made or lost: only moved, held in the bucket, or carried off by the sea', () => {
  const w = fresh();
  run(w, 60);
  const before = grains(w);
  click(w, 30, 60, 30);
  tool(w, 'spade');
  for (let k = 0; k < 6; k++) click(w, 44, 70);
  drag(w, [10, 50], [10, 80]);
  tool(w, 'bucket');
  drag(w, [20, 40], [40, 40]);
  tool(w, 'hand');
  click(w, 30, 60);
  run(w, 300);
  assert.equal(grains(w), before);
});

test('the same presses give the same beach, grain for grain', () => {
  const play = () => {
    const w = fresh();
    run(w, 20);
    click(w, 30, 60, 30);
    tool(w, 'spade');
    drag(w, [40, 40], [50, 70]);
    tool(w, 'bucket');
    drag(w, [20, 50], [30, 50]);
    run(w, 200);
    return w.sand;
  };
  const a = play(), b = play();
  assert.deepEqual(a.type, b.type);
  assert.deepEqual(a.meta, b.meta);
  assert.deepEqual(a.water, b.water);
});

test('the spade fills the bucket, and says so when it is full', () => {
  const w = fresh({ tools: { startWith: 0 } });
  const dead = [];
  w.on((k, d) => { if (k === 'dead') dead.push(d.reason); });
  tool(w, 'spade');
  click(w, 40, 70);
  assert.equal(w.held(), w.T.bite);
  for (let k = 0; k < 12; k++) click(w, 40 + (k % 3) * 4, 70);
  assert.equal(w.held(), w.T.capacity);
  assert.ok(dead.includes('full'));
});

test('the bucket pours what it holds and says so when it is empty', () => {
  const w = fresh();
  const dead = [];
  w.on((k, d) => { if (k === 'dead') dead.push(d.reason); });
  click(w, 32, 60, 200);
  assert.equal(w.held(), 0);
  click(w, 32, 60);
  assert.ok(dead.includes('empty'));
});

test('a click pours at least a dollop, however short the press', () => {
  const w = fresh();
  click(w, 32, 60, 1);
  run(w, 60);
  assert.equal(w.held(), w.T.startWith - w.T.dollop);
});

test('a drag with the spade cuts a trench', () => {
  const w = fresh({ tools: { startWith: 0 } });
  tool(w, 'spade');
  drag(w, [20, 70], [44, 70], 24);
  run(w, 60);
  let dug = 0;
  for (let x = 22; x <= 42; x++) if (w.sand.heightAt(x, 70) < 0) dug++;
  assert.ok(dug >= 16, `${dug} columns dug`);
});

test('the hand pats sand firm', () => {
  const w = fresh();
  click(w, 32, 60, 20);
  run(w, 120);
  tool(w, 'hand');
  click(w, 32, 60);
  const c = 60 * w.sand.W + 32;
  assert.equal(w.sand.type[c * w.sand.H + w.sand.top[c] - 1], PACKED);
});

test('wet sand stands steeper than dry sand', () => {
  const slope = (wet) => {
    const w = fresh();
    for (let k = 0; k < 200; k++) { w.sand.pourGrain(32.5, 62.5, wet, 1, 5); if (k % 3 === 0) w.tick(); }
    run(w, 400);
    const st = w.sand.structure();
    let wide = 0;
    for (let x = 0; x < 64; x++) if (w.sand.heightAt(x, 62) > 0) wide++;
    return st.tallest / wide;
  };
  const wet = slope(true), dry = slope(false);
  assert.ok(wet > dry * 1.4, `wet ${wet.toFixed(2)} vs dry ${dry.toFixed(2)}`);
});

test('digging at the waterline gives wet sand, digging the dry beach gives dry', () => {
  const w = fresh({ tools: { startWith: 0 } });
  tool(w, 'spade');
  click(w, 30, w.sand.sea.shore - 2);
  assert.ok(w.bucket.wet > w.bucket.dry, JSON.stringify(w.bucket));
  const v = fresh({ tools: { startWith: 0 } });
  tool(v, 'spade');
  click(v, 30, 80);
  assert.ok(v.bucket.dry > v.bucket.wet, JSON.stringify(v.bucket));
});

test('the materials start where the rules say: wet below the water table and at the shore, dry on top', () => {
  const w = fresh();
  const s = w.sand;
  const c = 80 * s.W + 30;
  assert.equal(s.type[c * s.H + s.top[c] - 1], DRY);
  assert.equal(s.type[c * s.H + 2], WET);
  const d = (s.sea.shore + 1) * s.W + 30;
  assert.equal(s.type[d * s.H + s.top[d] - 1], WET);
});

test('the tide slumps a castle from its base and the water soaks the beach', () => {
  const w = fresh({ tools: { capacity: 400, startWith: 400 } });
  const z = w.sand.sea.shore + 4;
  click(w, 32, z, 200);
  run(w, 200);
  const mask = w.sand.ownedMask();
  const before = w.sand.structure();
  assert.ok(before.tallest >= 6, `castle ${before.tallest} tall`);
  for (let t = 0; t < 360; t++) { w.sand.sea.level = w.sand.sea.base + 3 * Math.min(1, t / 90); w.tick(); }
  for (let t = 0; t < 120; t++) { w.sand.sea.level = w.sand.sea.base + 3 * (1 - t / 120); w.tick(); }
  run(w, 200);
  const lost = w.sand.displacedFrom(mask);
  assert.ok(lost > before.cells * 0.3, `lost ${lost} of ${before.cells}`);
  assert.ok(w.sand.structure().tallest < before.tallest);
});

test('a preview never changes the beach or its random numbers', () => {
  const a = fresh(), b = fresh();
  run(a, 30); run(b, 30);
  for (const t of ['bucket', 'spade', 'hand']) for (let x = 10; x < 60; x += 7) a.preview(hitAt(a, x, 60), t);
  click(a, 30, 60); click(b, 30, 60);
  run(a, 100); run(b, 100);
  assert.deepEqual(a.sand.type, b.sand.type);
});

test('the bucket preview shows about the pile a click makes', () => {
  const w = fresh();
  run(w, 30);
  const ghost = w.preview(hitAt(w, 32, 60), 'bucket').cells;
  assert.equal(ghost.length, w.T.dollop);
  click(w, 32, 60, 1);
  run(w, 120);
  let near = 0;
  for (const [x, y, z] of ghost) if (Math.abs(w.sand.top[z * w.sand.W + x] - 1 - y) <= 1) near++;
  assert.ok(near >= ghost.length * 0.6, `${near} of ${ghost.length} ghost grains where the sand went`);
});

test('a ray straight down finds the top of the sand, and the water over the shallows', () => {
  const w = fresh();
  const s = w.sand;
  const hit = s.raycast(20.5, 40, 70.5, 0, -1, 0);
  assert.equal(hit.y, s.top[70 * s.W + 20] - 1);
  const wet = s.raycast(20.5, 40, 5.5, 0, -1, 0);
  assert.equal(wet.water, true);
});

test('a settled beach sleeps, so a long session costs little', () => {
  const w = fresh();
  run(w, 120);
  assert.equal(w.sand.activeChunks(), 0);
  const t0 = performance.now();
  run(w, 3600); // a minute of game time, idle
  const ms = performance.now() - t0;
  assert.ok(ms < 1000, `${ms.toFixed(0)} ms for a minute`);
});

test('the sea carries off sand washed into it, and counts what it takes', () => {
  const w = fresh();
  const s = w.sand;
  for (let k = 0; k < 40; k++) { s.spawn(20.5, 12, 1.5, WET, 1); w.tick(); }
  run(w, 60);
  assert.equal(s.sea.took, 40);
});

test('loose sand is what water makes of built sand', () => {
  const w = fresh();
  const s = w.sand;
  click(w, 32, s.sea.shore + 3, 60);
  run(w, 120);
  for (let t = 0; t < 120; t++) { s.sea.level = s.sea.base + 2; w.tick(); }
  let loose = 0;
  for (let i = 0; i < s.type.length; i++) if (s.type[i] === LOOSE) loose++;
  assert.ok(loose > 0);
  assert.ok(isSand(LOOSE));
});
