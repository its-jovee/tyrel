// The voxel sand, the hand and the teddies, on their own. These check what
// the measurement will lean on: sand is never made or lost by moving it, the
// same touches give the same beach, the hand does what it says, the teddies
// can't be touched, and a touch with no knowledge of the rules builds
// something. Every touch goes through the same input a person's finger does.
//   npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { makeConfig } from '../shared/config.js';
import { createWorld } from '../shared/world.js';
import { DRY, WET, PACKED, LOOSE, isSand } from '../shared/sand.js';

const fresh = (over) => createWorld(makeConfig(over));
const run = (w, n) => { for (let i = 0; i < n; i++) w.tick(); };
const settle = (w) => run(w, 30);

// A hit on top of the column at (x, z), as a finger would make it.
const hitAt = (w, x, z) => {
  const s = w.sand, c = z * s.W + x;
  return { x, z, y: s.top[c] - 1, water: s.water[c] > s.rules.wetMin, depth: s.water[c] };
};
let ids = 1;
// A touch held for `ticks` (a tick is 1/60 s), then let go where it was.
function tap(w, x, z, ticks = 5) {
  const id = ids++;
  w.input({ kind: 'down', id, hit: hitAt(w, x, z) });
  run(w, ticks);
  w.input({ kind: 'up', id, hit: hitAt(w, x, z) });
  run(w, w.T.dropTicks + 1);
}
// Touch at `from`, hold `hold` ticks, drag to `to` and let go there.
function drag(w, from, to, hold = 2, steps = 20) {
  const id = ids++;
  w.input({ kind: 'down', id, hit: hitAt(w, from[0], from[1]) });
  run(w, hold);
  for (let k = 1; k <= steps; k++) {
    const x = Math.round(from[0] + ((to[0] - from[0]) * k) / steps), z = Math.round(from[1] + ((to[1] - from[1]) * k) / steps);
    w.input({ kind: 'move', id, hit: hitAt(w, x, z) });
    w.tick();
  }
  w.input({ kind: 'up', id, hit: hitAt(w, to[0], to[1]) });
  run(w, w.T.dropTicks + 1);
}
const typeAt = (w, x, y, z) => w.sand.type[(z * w.sand.W + x) * w.sand.H + y];
// Somewhere on the dry beach, away from the teddies.
const DRY_SPOT = [8, 36];

test('a naive tap builds a small mound with a dip around it', () => {
  const w = fresh();
  const [x, z] = DRY_SPOT;
  const base = w.sand.topAt(x, z);
  tap(w, x, z);
  settle(w);
  const s = w.sand;
  assert.ok(s.heightAt(x, z) >= 1, `the middle rose ${s.heightAt(x, z)}`);
  let dips = 0;
  for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, -2], [2, -2], [-2, 2], [3, 1], [-3, -1], [1, 3], [-1, -3]]) if (s.heightAt(x + dx, z + dz) < 0) dips++;
  assert.ok(dips >= 4, `${dips} of the ring's columns dipped`);
  assert.ok(s.topAt(x, z) > base);
});

test('a naive player: plain taps on the same spot build something within 5 seconds', () => {
  const w = fresh();
  for (let k = 0; k < 5; k++) { tap(w, 24, 36, 5); run(w, 48); }
  const st = w.sand.structure();
  assert.ok(w.ms <= 5000.01, `${w.ms} ms`);
  // Dry sand: a cone can only stand as high as the slope down to the dip
  // it came from, so taps on one spot make a small mound, not a tower.
  assert.ok(st.cells >= 10, `${st.cells} grains built`);
  assert.ok(st.tallest >= 2, `${st.tallest} tall`);
});

test('a longer hold grabs more, up to a full hand', () => {
  const amount = (ticks) => {
    const w = fresh();
    const id = ids++;
    w.input({ kind: 'down', id, hit: hitAt(w, ...DRY_SPOT) });
    run(w, ticks);
    return w.held();
  };
  const T = fresh().T;
  const touch = amount(1), half = amount(18), long = amount(120);
  assert.equal(touch, T.first, 'a touch lifts a handful at once');
  assert.ok(half > touch && half < T.full, `a third of a second: ${half}`);
  assert.equal(long, T.full, 'a long hold fills the hand and stops');
});

test('holding still is about the grid: wandering a column still grows, leaving the spot carries', () => {
  const w = fresh();
  const id = ids++;
  const [x, z] = DRY_SPOT;
  w.input({ kind: 'down', id, hit: hitAt(w, x, z) });
  w.tick();
  w.input({ kind: 'move', id, hit: hitAt(w, x + 1, z) });
  run(w, 6);
  assert.equal(w.hand.state, 'growing');
  const a = w.held();
  w.input({ kind: 'move', id, hit: hitAt(w, x + 3, z) });
  run(w, 20);
  assert.equal(w.hand.state, 'carrying');
  assert.equal(w.held(), a, 'stops growing once carried');
});

test('a drag carries the handful and drops it where the finger lets go', () => {
  const w = fresh();
  const to = [30, 40];
  const before = w.sand.topAt(...to);
  drag(w, DRY_SPOT, to, 30);
  settle(w);
  assert.ok(w.sand.topAt(...to) >= before + 2, `${w.sand.topAt(...to) - before} higher where it was dropped`);
  assert.equal(w.held(), 0);
  assert.ok(w.sand.heightAt(...DRY_SPOT) <= 0, 'nothing was left on the spot it came from');
});

test('the shadow is exactly where the handful lands', () => {
  for (const spot of [DRY_SPOT, [24, 8]]) {
    const w = fresh();
    run(w, 30);
    const id = ids++;
    w.input({ kind: 'down', id, hit: hitAt(w, ...spot) });
    run(w, 40);
    const to = [spot[0] + 8, spot[1] + 3];
    w.input({ kind: 'move', id, hit: hitAt(w, ...to) });
    w.tick();
    const pv = w.preview(hitAt(w, ...to));
    assert.equal(pv.kind, 'drop');
    w.input({ kind: 'up', id, hit: hitAt(w, ...to) });
    run(w, w.T.dropTicks + 1);
    for (const [x, y, z] of pv.cells) assert.ok(isSand(typeAt(w, x, y, z)), `${x},${y},${z} at ${spot}`);
    assert.equal(pv.cells.length, w.T.full);
  }
});

test('wet sand from the shore lands as a packed lump that holds; dry sand pours into a cone', () => {
  const shape = (from) => {
    const w = fresh();
    const to = [10, 44];
    drag(w, from, to, 60);
    run(w, 300);
    const s = w.sand;
    let wide = 0, packed = 0;
    for (let x = to[0] - 5; x <= to[0] + 5; x++) if (s.heightAt(x, to[1]) > 0) wide++;
    for (let i = 0; i < s.type.length; i++) if (s.type[i] === PACKED) packed++;
    return { tall: s.heightAt(...to), wide, packed };
  };
  const wet = shape([24, 6]); // the shore
  const dry = shape(DRY_SPOT); // the top of the dry beach
  assert.ok(wet.packed >= 25, `wet: ${wet.packed} packed`);
  assert.equal(dry.packed, 0, 'dry: nothing packed');
  assert.ok(wet.tall > dry.tall, `the lump is taller (${wet.tall}) than the cone (${dry.tall})`);
  assert.ok(wet.wide < dry.wide, `and narrower (${wet.wide} against ${dry.wide})`);
});

test('a hole dug deep enough gives wet sand', () => {
  const w = fresh();
  const [x, z] = [8, 16]; // the lower beach: two dry layers over the water table
  // Dig the same spot over and over, carrying each handful well away.
  const got = [];
  for (let k = 0; k < 12; k++) {
    const id = ids++;
    w.input({ kind: 'down', id, hit: hitAt(w, x, z) });
    run(w, 60);
    got.push({ dry: w.hand.dry, wet: w.hand.wet });
    w.input({ kind: 'move', id, hit: hitAt(w, x + 16, z) });
    w.input({ kind: 'up', id, hit: hitAt(w, x + 16, z) });
    run(w, 40);
  }
  assert.ok(got[0].dry > got[0].wet, `the first handful: ${JSON.stringify(got[0])}`);
  assert.ok(got.some((g) => g.wet > g.dry * 2), `deeper down: ${got.map((g) => g.wet).join(' ')} wet of 30`);
});

test('touching a teddy grabs nothing, and the teddy looks up', () => {
  const w = fresh();
  const seen = [];
  w.on((k, d) => { if (k === 'teddy' || k === 'dead') seen.push(k === 'dead' ? d.reason : k); });
  const t = w.teddies[1];
  const before = w.grains();
  w.input({ kind: 'down', id: ids++, hit: hitAt(w, t.x0 + 1, t.z0 + 2) });
  run(w, 30);
  assert.equal(w.held(), 0);
  assert.deepEqual(seen, ['teddy', 'teddy']);
  assert.ok(t.lookAt > 0);
  assert.equal(w.grains(), before);
});

test('teddies can\'t be dug out from under, buried or undermined', () => {
  const w = fresh();
  const t = w.teddies[1];
  const cols = t.cols.map((c) => Array.from(w.sand.type.subarray(c * w.sand.H, (c + 1) * w.sand.H)));
  // Dig all round it, right up against its pad, deep.
  for (let k = 0; k < 6; k++)
    for (const [x, z] of [[t.x0 - 2, t.z0 + 1], [t.x1 + 1, t.z0 + 2], [t.x0 + 2, t.z0 - 2], [t.x0 + 1, t.z1 + 1]]) drag(w, [x, z], [x + (x < t.cx ? -9 : 9), z], 60);
  // Drop handfuls right on it, wet and dry.
  drag(w, [24, 6], [t.x0 + 2, t.z0 + 2], 60);
  drag(w, [6, 40], [t.x0 + 1, t.z0 + 1], 60);
  tap(w, t.x0 + 2, t.z0 + 2, 30);
  run(w, 400);
  t.cols.forEach((c, k) => assert.deepEqual(Array.from(w.sand.type.subarray(c * w.sand.H, (c + 1) * w.sand.H)), cols[k], `column ${c}`));
  assert.equal(w.sand.top[t.cols[0]], t.y, 'the pad stands at its height');
  let dug = 0;
  for (let x = t.x0 - 1; x <= t.x1; x++) if (w.sand.heightAt(x, t.z0 - 1) < 0) dug++;
  assert.ok(dug >= 2, `${dug} columns beside it dug`);
});

test('deep water: nothing, a splash', () => {
  const w = fresh();
  const seen = [];
  w.on((k, d) => { if (k === 'splash' || k === 'dead') seen.push(k === 'dead' ? d.reason : k); });
  w.input({ kind: 'down', id: ids++, hit: hitAt(w, 24, 0) });
  run(w, 10);
  assert.deepEqual(seen, ['splash', 'deep']);
  assert.equal(w.held(), 0);
});

test('a second finger before the first has moved puts the grab back exactly', () => {
  for (const ticks of [1, 4, 40]) {
    const w = fresh();
    run(w, 30);
    const type0 = w.sand.type.slice(), meta0 = w.sand.meta.slice(), grains0 = w.grains();
    const id = ids++;
    w.input({ kind: 'down', id, hit: hitAt(w, ...DRY_SPOT) });
    run(w, ticks);
    assert.ok(w.held() > 0);
    w.input({ kind: 'cancel', id });
    w.tick();
    assert.equal(w.held(), 0);
    assert.deepEqual(w.sand.type, type0, `after ${ticks} ticks`);
    assert.deepEqual(w.sand.meta, meta0, `after ${ticks} ticks`);
    assert.equal(w.grains(), grains0);
  }
});

test('a second finger while carrying keeps the handful; a finger left after carries it on', () => {
  const w = fresh();
  const id = ids++;
  w.input({ kind: 'down', id, hit: hitAt(w, ...DRY_SPOT) });
  run(w, 30);
  w.input({ kind: 'move', id, hit: hitAt(w, 14, 36) });
  w.tick();
  const n = w.held();
  w.input({ kind: 'cancel', id });
  run(w, 20);
  assert.equal(w.hand.state, 'orphan');
  assert.equal(w.held(), n, 'still in the hand');
  // The second finger lifts first; the first carries on and lets go.
  const id2 = ids++;
  w.input({ kind: 'adopt', id: id2, hit: hitAt(w, 20, 44) });
  w.input({ kind: 'up', id: id2, hit: hitAt(w, 20, 44) });
  run(w, w.T.dropTicks + 30);
  assert.equal(w.held(), 0);
  assert.ok(w.sand.heightAt(20, 44) > 0);
  // Both fingers up at once: it drops where its shadow was.
  const id3 = ids++;
  w.input({ kind: 'down', id: id3, hit: hitAt(w, 30, 50) });
  run(w, 20);
  w.input({ kind: 'move', id: id3, hit: hitAt(w, 34, 50) });
  w.tick();
  w.input({ kind: 'cancel', id: id3 });
  w.input({ kind: 'release' });
  run(w, w.T.dropTicks + 30);
  assert.equal(w.held(), 0);
  assert.ok(w.sand.heightAt(34, 50) > 0);
});

test('the tide wets the teddy near the water, not the one high up', () => {
  const w = fresh();
  for (let t = 0; t < 360; t++) { w.sand.sea.level = w.sand.sea.base + 3 * Math.min(1, t / 90); w.tick(); }
  for (let t = 0; t < 120; t++) { w.sand.sea.level = w.sand.sea.base + 3 * (1 - t / 120); w.tick(); }
  assert.equal(w.teddies[0].wet, true, 'near');
  assert.equal(w.teddies[2].wet, false, 'high');
});

test('sand is never made or lost: on the beach, in the air, in the hand, or taken by the sea', () => {
  const w = fresh();
  run(w, 60);
  const before = w.grains();
  tap(w, 24, 36);
  drag(w, [24, 6], [20, 16], 40);
  drag(w, DRY_SPOT, [26, 4], 60); // into the sea
  const id = ids++;
  w.input({ kind: 'down', id, hit: hitAt(w, 30, 30) });
  run(w, 20);
  assert.equal(w.grains(), before, 'with a handful in the hand');
  w.input({ kind: 'up', id, hit: hitAt(w, 30, 30) });
  w.tick();
  assert.equal(w.grains(), before, 'with a handful in the air');
  for (let t = 0; t < 360; t++) { w.sand.sea.level = w.sand.sea.base + 3 * Math.min(1, t / 90); w.tick(); }
  for (let t = 0; t < 120; t++) { w.sand.sea.level = w.sand.sea.base + 3 * (1 - t / 120); w.tick(); }
  run(w, 200);
  assert.equal(w.grains(), before);
  assert.ok(w.sand.sea.took > 0, 'the sea took some');
});

test('the same touches give the same beach, grain for grain', () => {
  const play = () => {
    const w = fresh();
    run(w, 20);
    tap(w, 24, 36);
    drag(w, [24, 6], [20, 16], 40);
    drag(w, DRY_SPOT, [30, 44], 10);
    tap(w, 12, 20, 50);
    for (let t = 0; t < 200; t++) { w.sand.sea.level = w.sand.sea.base + 1.5 * Math.sin(t / 30); w.tick(); }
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
  const look = (w) => { for (let x = 2; x < 46; x += 5) for (let z = 2; z < 62; z += 7) w.preview(hitAt(w, x, z)); };
  look(a);
  tap(a, 24, 36); tap(b, 24, 36);
  const id = 999999;
  for (const w of [a, b]) { w.input({ kind: 'down', id, hit: hitAt(w, 10, 20) }); run(w, 10); }
  look(a);
  for (const w of [a, b]) { w.input({ kind: 'up', id, hit: hitAt(w, 10, 20) }); run(w, 100); }
  assert.deepEqual(a.sand.type, b.sand.type);
  assert.equal(a.sand.rng.u32(), b.sand.rng.u32());
});

test('off the beach, a touch says so and does nothing', () => {
  const w = fresh();
  const dead = [];
  w.on((k, d) => { if (k === 'dead') dead.push(d.reason); });
  w.input({ kind: 'down', id: ids++, hit: null });
  run(w, 3);
  assert.deepEqual(dead, ['outside']);
  assert.equal(w.held(), 0);
});

test('the beach starts wet at the shore and below the water table, dry on top', () => {
  const w = fresh();
  const s = w.sand;
  assert.equal(typeAt(w, 24, s.top[36 * s.W + 24] - 1, 36), DRY);
  assert.equal(typeAt(w, 24, 2, 36), WET);
  assert.equal(typeAt(w, 24, s.top[(s.sea.shore + 1) * s.W + 24] - 1, s.sea.shore + 1), WET);
  assert.ok(s.water[1 * s.W + 24] > 1, 'the sea is on the beach');
  // Three heights: near the water, mid-beach, high up.
  const [n, m, h] = w.teddies;
  assert.ok(n.y < m.y && m.y < h.y, `${n.y} ${m.y} ${h.y}`);
});

test('loose sand is what water makes of built sand', () => {
  const w = fresh();
  const s = w.sand;
  drag(w, [24, 6], [24, s.sea.shore + 2], 60);
  settle(w);
  for (let t = 0; t < 200; t++) { s.sea.level = s.sea.base + 2; w.tick(); }
  let loose = 0;
  for (let i = 0; i < s.type.length; i++) if (s.type[i] === LOOSE) loose++;
  assert.ok(loose > 0);
});

test('any beach size: grab, carry, drop, conserve, settle and sleep', () => {
  for (const [W, D] of [[24, 24], [41, 53], [48, 64], [56, 72]]) {
    const w = fresh({ W, D });
    assert.equal(w.sand.W, W);
    const before = w.grains();
    drag(w, [W - 3, D - 3], [W - 6, D - 2], 40); // the far corner, in the last, part-empty chunk
    tap(w, 3, D - 4, 30);
    drag(w, [W >> 1, 6], [W >> 1, D >> 1], 30);
    run(w, 300);
    assert.equal(w.grains(), before, `${W} x ${D}`);
    assert.ok(w.sand.heightAt(W - 6, D - 2) > 0, `${W} x ${D}: dropped in the last chunk`);
    assert.equal(w.sand.activeChunks(), 0, `${W} x ${D}: asleep`);
  }
});

test('a settled beach sleeps, so a long session costs little', () => {
  const w = fresh();
  run(w, 240);
  assert.equal(w.sand.activeChunks(), 0);
  const t0 = performance.now();
  run(w, 3600); // a minute of game time, idle
  const ms = performance.now() - t0;
  assert.ok(ms < 1500, `${ms.toFixed(0)} ms for a minute`);
});

test('a whole session runs headless in a second or two', () => {
  const t0 = performance.now();
  const w = fresh();
  for (let k = 0; k < 40; k++) {
    const x = 4 + ((k * 7) % 40), z = 4 + ((k * 11) % 56);
    if (w.teddyAt(x, z)) continue;
    drag(w, [x, z], [(x + 9) % 44 + 2, (z + 13) % 58 + 3], 20 + (k % 3) * 20);
    run(w, 60);
  }
  for (let t = 0; t < 600; t++) { w.sand.sea.level = w.sand.sea.base + 3 * Math.sin((Math.PI * t) / 600); w.tick(); }
  while (w.ms < 120000) w.tick(); // two minutes of game time in all
  const ms = performance.now() - t0;
  assert.ok(ms < 3000, `${ms.toFixed(0)} ms for a session`);
});
