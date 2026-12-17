// The sand engine and the hand, on their own. These check the physics the
// measurement leans on: sand is never created or lost by moving it, the same
// inputs give the same beach, and each gesture does what it says.
//   npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { makeConfig } from '../shared/config.js';
import { createWorld } from '../shared/world.js';
import { isSand, PACKED, WET, DRY } from '../shared/sand.js';

const quiet = () => createWorld(makeConfig({ shells: [], flagStart: 118 }));
const run = (w, n) => { for (let i = 0; i < n; i++) w.tick(); };
// Every grain: on the beach, in the hand, in the air, waiting to be poured,
// or carried off by the sea.
const grains = (w) => {
  let n = w.sand.particles.length + w.held() + w.sand.sea.took + w.pours.reduce((a, p) => a + p.dry + p.wet, 0);
  for (const t of w.sand.type) if (isSand(t)) n++;
  return n;
};

function handful(w, from, to, id = 1, hold = 45) {
  const y0 = w.sand.topAt(from);
  w.input('down', id, from, y0);
  run(w, hold);
  for (let k = 1; k <= 6; k++) { w.input('move', id, from + ((to - from) * k) / 6, y0 - 4 * k); w.tick(); }
  w.input('up', id);
  run(w, 60);
}

test('sand is never made or lost: only moved, or carried off by the sea', () => {
  const w = quiet();
  run(w, 60);
  const before = grains(w);
  for (let k = 0; k < 4; k++) handful(w, 100, 70, k + 1);
  run(w, 120);
  assert.equal(grains(w), before);
  assert.ok(w.sand.structure().cells > 400, 'a heap stands where the sand was poured');
});

test('the hand fills while held, up to a handful and no more', () => {
  const w = quiet();
  w.input('down', 1, 100, w.sand.topAt(100));
  run(w, 20);
  const early = w.held();
  run(w, 200);
  assert.ok(early > 0 && early < w.H.handful);
  assert.equal(w.held(), w.H.handful);
});

test('the same gestures give the same beach, grain for grain', () => {
  const a = quiet(), b = quiet();
  for (const w of [a, b]) { handful(w, 100, 70); handful(w, 40, 72, 2); run(w, 100); }
  assert.deepEqual(a.sand.type, b.sand.type);
});

test('a quick tap pats loose sand into packed sand', () => {
  const w = quiet();
  handful(w, 100, 70);
  const acts = [];
  w.on((k, d) => acts.push([k, d]));
  const top = w.sand.topAt(70);
  w.input('down', 9, 70, top); w.tick(); w.input('up', 9); w.tick();
  const pat = acts.find(([k]) => k === 'pat');
  assert.ok(pat && pat[1].cells > 0);
  assert.equal(w.sand.at(70, top), PACKED);
});

test('wet sand stands steeper than dry sand', () => {
  const slope = (wet) => {
    const w = quiet();
    // Pour the same number of grains straight down on one column.
    for (let k = 0; k < 400; k++) { w.sand.pourGrain(70 + (k % 3) - 1, 40, wet); if (k % 10 === 0) w.tick(); }
    run(w, 400);
    const st = w.sand.structure();
    return st.tallest / (st.right - st.left + 1);
  };
  assert.ok(slope(true) > slope(false) * 1.3, `wet ${slope(true).toFixed(2)} vs dry ${slope(false).toFixed(2)}`);
});

test('a two-finger squeeze pushes sand together and packs it', () => {
  const w = quiet();
  for (let k = 0; k < 3; k++) handful(w, 100, 66, k + 1);
  const st = w.sand.structure();
  const y = w.sand.topAt(66) + 12;
  const acts = [];
  w.on((k, d) => acts.push([k, d]));
  w.input('down', 1, st.left, y); w.tick();
  w.input('down', 2, st.right, y); w.tick();
  for (let k = 1; k <= 16; k++) { w.input('move', 1, st.left + ((63 - st.left) * k) / 16, y); w.input('move', 2, st.right - ((st.right - 69) * k) / 16, y); w.tick(); }
  w.input('up', 1); w.input('up', 2);
  run(w, 30);
  const pinch = acts.find(([k]) => k === 'pinch');
  assert.ok(pinch, 'a pinch was recognised');
  assert.ok(pinch[1].cells > 0 && pinch[1].packed > 0, JSON.stringify(pinch[1]));
});

test('a flag stands on a mound and falls over on flat sand', () => {
  const w = quiet();
  const acts = [];
  w.on((k, d) => acts.push([k, d]));
  const carry = (x) => { w.input('down', 7, w.flag.x, w.flag.y); w.tick(); w.input('move', 7, x, w.sand.topAt(x) - 6); w.tick(); w.input('up', 7); run(w, 20); };
  carry(60);
  assert.equal(w.flag.state, 'lying');
  handful(w, 100, 70); handful(w, 104, 70, 2);
  carry(w.sand.structure().tallestX);
  assert.equal(w.flag.state, 'standing');
  const places = acts.filter(([k, d]) => k === 'place' && d.item === 'flag').map(([, d]) => d.reason);
  assert.deepEqual(places, ['too_low', null]);
});

test('scooping at the waterline gives wet sand', () => {
  const w = quiet();
  const x = w.sand.sea.shore + 2;
  w.input('down', 1, x, w.sand.topAt(x) + 2);
  run(w, 60);
  assert.ok(w.hand.wet > w.hand.dry, JSON.stringify(w.hand));
});

test('the tide slumps a castle from its base', () => {
  const w = quiet();
  for (let k = 0; k < 4; k++) handful(w, 100 + (k % 2) * 6, 70, k + 1);
  const mask = w.sand.ownedMask();
  const before = w.sand.structure();
  const def = makeConfig().setbacks[0];
  for (let t = 0; t < def.ms; t += 1000 / 60) {
    const u = t < def.riseMs ? t / def.riseMs : t < def.riseMs + def.holdMs ? 1 : 1 - (t - def.riseMs - def.holdMs) / (def.ms - def.riseMs - def.holdMs);
    w.sand.sea.level = w.sand.sea.base - def.rise * u;
    w.tick();
  }
  run(w, 60);
  const lost = w.sand.displacedFrom(mask);
  assert.ok(lost > before.cells * 0.4, `lost ${lost} of ${before.cells}`);
  assert.ok(w.sand.structure().tallest < before.tallest);
});

test('the materials are what the rules say: wet below the water table, dry on top', () => {
  const w = quiet();
  const x = 100;
  assert.equal(w.sand.at(x, w.sand.topAt(x)), DRY);
  assert.equal(w.sand.at(x, makeConfig().sand.terrain.wetBelow + 2), WET);
});
