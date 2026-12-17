// Each bot reads as itself, the gate stops the one that skips everything,
// and the network behaves: context never moves the claim.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runBot } from '../shared/bots.js';
import { createEvidence } from '../shared/evidence.js';
import { makeReading } from '../shared/reading.js';
import { infer, NODES, OBSERVABLES } from '../shared/bayes.js';

function read(name) {
  const g = runBot(name);
  const ev = createEvidence();
  for (const e of g.events) ev.push(e);
  return { g, ev, r: makeReading({ observations: ev.all, gate: ev.gate(), levels: g.state.past, said: ev.said }) };
}

test('the keep bot reads keep going, and stayed until the tide on beach 4', () => {
  const { r, ev } = read('keep');
  assert.equal(r.key, 'keep_going');
  assert.ok(r.P[2] > 0.8);
  assert.equal(ev.all.find((o) => o.node === 'b4').value, 'tide');
  assert.ok(r.agreement.agree);
});

test('the steady bot reads steady', () => {
  const { r } = read('steady');
  assert.equal(r.key, 'steady');
  assert.ok(r.P[1] > 0.6);
});

test('the let-go bot reads let go, and its said and did differ', () => {
  const { r } = read('let_go');
  assert.equal(r.key, 'let_go');
  assert.ok(r.P[0] > 0.8);
  assert.ok(r.gap, 'it said keep going');
});

test('the skip-everything bot hits the gate', () => {
  const { r } = read('skip_all');
  assert.equal(r.open, false);
  assert.match(r.guess, /don't have a guess/);
});

test('the solver bot gets only a first guess: few failures is missing evidence', () => {
  const { r } = read('solver');
  assert.equal(r.confidence.band, 0);
  assert.equal(r.decisions, 0);
});

test('bots play a whole session fast, under four minutes of game time', () => {
  for (const name of ['keep', 'steady', 'let_go', 'skip_all', 'solver']) {
    const { g } = read(name);
    assert.equal(g.phase, 'end');
    assert.ok(g.events.at(-1).t < 4 * 60 * 1000, `${name}: ${g.events.at(-1).t}`);
  }
});

test('posteriors sum to one, and the prior is the prior', () => {
  const p = infer([]);
  for (const n of ['persistence', 'pace', 'ability', 'engagement']) {
    assert.ok(Math.abs(p[n].reduce((a, b) => a + b, 0) - 1) < 1e-9);
    p[n].forEach((x, i) => assert.ok(Math.abs(x - NODES[n].prior[i]) < 1e-9));
  }
});

test('ability, decorating and idling never move the claim', () => {
  const base = infer([]).persistence;
  const ctx = infer([
    { node: 'first', value: 'held', level: 2 }, { node: 'first', value: 'failed', level: 3 },
    { node: 'engagement', kind: 'decor', value: 'yes' }, { node: 'engagement', kind: 'idle', value: 'idle' },
  ]).persistence;
  ctx.forEach((x, i) => assert.ok(Math.abs(x - base[i]) < 1e-9));
});

test('a retry moves the claim towards keep going, a move-on towards let go', () => {
  const up = infer([{ node: 'retry', value: 'retry' }]).persistence;
  const down = infer([{ node: 'retry', value: 'moved on' }]).persistence;
  assert.ok(up[2] > 0.3 && down[0] > 0.3);
  assert.ok(OBSERVABLES.retry.p('retry', [2]) > OBSERVABLES.retry.p('retry', [0]));
});

test('pace changes what beach 4 means: 2 or 3 walls says more for a slow player', () => {
  const quick = infer([{ node: 'pace', value: 450 }, { node: 'b4', value: 'couple' }]).persistence;
  const slow = infer([{ node: 'pace', value: 2400 }, { node: 'b4', value: 'couple' }]).persistence;
  assert.ok(slow[0] < quick[0]);
});
