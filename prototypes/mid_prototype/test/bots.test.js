// Bots play the real script through the real sim, by gesture; the real
// scoring reads them.
//   npm test

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { makeConfig } from '../shared/config.js';
import { BOTS, runBot } from '../shared/bots.js';
import { extractEvidence, readSession, score } from '../shared/scoring.js';
import { WEIGHTS } from '../shared/weights.js';
import variantA from '../a/variant.js';
import variantB from '../b/variant.js';

// Each session takes a second or two of sand, so play each one once.
const cache = new Map();
const play = (name, variant) => {
  const key = `${name}-${variant.variant}`;
  if (!cache.has(key)) {
    const cfg = makeConfig(variant);
    const sim = runBot(name, cfg);
    cache.set(key, { cfg, sim, reading: readSession(sim.events, WEIGHTS, cfg.gate) });
  }
  return cache.get(key);
};
const levelOf = (r) => (r.status === 'ok' ? r.level : 'not_enough');

for (const [label, variant] of [['A', variantA], ['B', variantB]]) {
  for (const [name, def] of Object.entries(BOTS)) {
    test(`${label}: ${name} bot reads as ${def.expect}`, () => {
      assert.equal(levelOf(play(name, variant).reading), def.expect);
    });
  }

  test(`${label}: the confused bot trips the gate and gets no level`, () => {
    const { reading } = play('confused', variant);
    assert.equal(reading.status, 'not_enough');
    assert.equal(reading.reason, 'gate');
    assert.equal(reading.level, undefined);
    assert.ok(reading.evidence.quality.rage_bursts >= 1);
  });

  test(`${label}: redirecting does not read as letting go`, () => {
    const { reading } = play('redirect', variant);
    assert.notEqual(reading.level, 'let_go');
    assert.ok(reading.posterior[0] < 0.2, `P(let_go) = ${reading.posterior[0]}`);
    assert.ok(reading.evidence.setbacks.some((s) => s.response === 'elsewhere'));
  });

  test(`${label}: a setback that hits someone already sitting is missing, not "stopped" again`, () => {
    const { reading } = play('letgo', variant);
    assert.deepEqual(reading.evidence.setbacks.map((s) => s.status), ['observed', 'observed', 'missing']);
    assert.equal(reading.evidence.setbacks[2].why, 'already_stopped');
  });

  test(`${label}: sitting down before any setback is an opt-out, not a reading`, () => {
    assert.equal(play('sitsOut', variant).reading.reason, 'sat_out');
  });

  test(`${label}: pace sets the band, not the level`, () => {
    assert.equal(play('slowKeep', variant).reading.evidence.pace.band, 'slow');
    assert.equal(play('fastLetgo', variant).reading.evidence.pace.band, 'fast');
    assert.equal(play('slowKeep', variant).reading.level, play('keep', variant).reading.level);
  });

  test(`${label}: every setback really costs the keep bot sand`, () => {
    for (const sb of play('keep', variant).reading.evidence.setbacks) {
      assert.equal(sb.status, 'observed');
      assert.equal(sb.cost, 'large', `${sb.type} lost ${sb.sand_lost}`);
    }
  });
}

test('the same bot on the same script produces the same log, event for event', () => {
  const cfg = makeConfig(variantA);
  const a = JSON.stringify(runBot('steady', cfg).events);
  const b = JSON.stringify(runBot('steady', cfg).events);
  assert.equal(a, b);
});

test('every event carries session, clock, round, version and script', () => {
  const { sim, cfg } = play('redirect', variantA);
  for (const e of sim.events) {
    assert.equal(typeof e.session_id, 'string');
    assert.equal(typeof e.ms, 'number');
    assert.equal(typeof e.round, 'number');
    assert.equal(e.game_version, cfg.game_version);
    assert.equal(e.script_id, cfg.script_id);
  }
});

test('the scripted events all appear in a full session', () => {
  const types = new Set(play('steady', variantA).sim.events.map((e) => e.type));
  for (const t of [
    'session_start', 'intro_shown', 'first_touch', 'pour', 'pat', 'flag_planted', 'flag_fell', 'setback',
    'first_action_after_setback', 'response_classified', 'round_state', 'wave', 'session_end',
  ]) assert.ok(types.has(t), `missing ${t}`);
  assert.ok(play('redirect', variantA).sim.events.some((e) => e.type === 'item_placed'));
  assert.ok(play('letgo', variantA).sim.events.some((e) => e.type === 'sit_and_watch'));
  assert.ok(play('confused', variantA).sim.events.some((e) => e.type === 'dead_tap'));
});

test('everyone meets the same three setbacks in the same order', () => {
  for (const name of Object.keys(BOTS)) {
    const types = play(name, variantA).sim.events.filter((e) => e.type === 'setback').map((e) => e.data.type);
    assert.deepEqual(types, ['sea', 'accident', 'neighbour']);
  }
});

test('a setback that cost nothing is missing, not evidence of anything', () => {
  const { sim, cfg } = play('keep', variantA);
  const events = sim.events.map((e) =>
    e.type === 'setback' && e.data.index === 1 ? { ...e, data: { ...e.data, sand_lost: 0, flag_down: false } } : e,
  );
  const evidence = extractEvidence(events, WEIGHTS, cfg.gate);
  assert.equal(evidence.setbacks[1].status, 'missing');
  assert.equal(evidence.setbacks[1].why, 'lost_nothing');
  assert.equal(score(evidence).observed_setbacks, 2);
});

test('what the player told Thomas never changes the reading', () => {
  const { sim, cfg } = play('letgo', variantA);
  const before = readSession(sim.events, WEIGHTS, cfg.gate).posterior;
  const events = [...sim.events, { ...sim.events.at(-1), type: 'self_report', data: { answer: 'Start again right away' } }];
  assert.deepEqual(readSession(events, WEIGHTS, cfg.gate).posterior, before);
});

test('three setbacks never produce a narrow band', () => {
  for (const name of ['keep', 'steady', 'letgo', 'redirect']) {
    assert.ok(play(name, variantA).reading.band >= WEIGHTS.bandFloor);
  }
});

test('a flag only counts as replanted if it stands', () => {
  const { sim, cfg } = play('slowKeep', variantA);
  const events = sim.events.map((e) => (e.type === 'flag_planted' && e.round >= 2 ? { ...e, data: { ...e.data, stands: false } } : e));
  const evidence = extractEvidence(events, WEIGHTS, cfg.gate);
  for (const sb of evidence.setbacks.filter((s) => s.status === 'observed')) {
    const replant = sb.observations.find((o) => o.name === 'replant');
    if (replant) assert.equal(replant.bin, 'none');
  }
});
