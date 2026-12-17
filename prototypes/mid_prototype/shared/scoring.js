// The reading, start to finish, as a pure function of the event log.
//
//   events -> extractEvidence() -> evidence -> score() -> reading
//
// One target: what a person does after a setback, on three levels
// (let_go / steady / keep_going, neither end better). A small Bayes net worked
// by hand: prior x likelihood of each observation, each raised to an exponent
// that says how much that observation is trusted. All numbers are in weights.js.
//
// What is deliberately NOT in here: the answer to Thomas's question (shown next
// to the reading, never fed into it), how big the castle got, and anything from
// round 1 except pace and the comprehension gate.
//
// Unchanged from the initial prototype except for what feeds it: handfuls of
// sand instead of taps, work in cells instead of taps per 10 s, and a flag
// that only counts as replanted if it stands.

import { LEVELS, WEIGHTS, WEIGHTS_VERSION } from './weights.js';

const DEFAULT_GATE = { minHandfuls: 3, needsFlag: true };
const MIN_HANDFUL = 40; // cells; smaller pours do not count toward the gate

// ---- step 1: evidence ------------------------------------------------------

export function extractEvidence(events, weights = WEIGHTS, gateCfg = DEFAULT_GATE) {
  const inRound = (n, type) => events.filter((e) => e.round === n && e.type === type);
  const one = (n, type) => inRound(n, type)[0];

  // Comprehension gate: did round 1 show someone who understood the beach?
  // Failing it is "we couldn't tell", never a level.
  const handfuls1 = inRound(1, 'pour').filter((e) => e.data.kind !== 'dropped' && e.data.cells >= MIN_HANDFUL).length;
  const flag1 = inRound(1, 'flag_planted').some((e) => e.data.stands);
  const gate = {
    passed: handfuls1 >= gateCfg.minHandfuls && (!gateCfg.needsFlag || flag1),
    handfuls: handfuls1,
    flag: flag1,
    needsFlag: gateCfg.needsFlag,
  };

  // Nuisance: pace. Round 1 only, from first touch, as a coarse band.
  const state1 = one(1, 'round_state');
  const rate = state1 && state1.data.active_ms > 0 ? (state1.data.work / state1.data.active_ms) * 10000 : 0;
  const b = weights.pace.bands;
  const pace = { rate: Math.round(rate), band: rate < b.slow ? 'slow' : rate > b.fast ? 'fast' : 'medium' };

  const setbacks = events
    .filter((e) => e.type === 'setback')
    .map((sb) => setbackEvidence(sb, { inRound, one }, pace, weights));

  // Data quality, reported next to the reading, never scored.
  const quality = {
    dead_taps: events.filter((e) => e.type === 'dead_tap').length,
    rage_bursts: events.filter((e) => e.type === 'rage_tap_burst').length,
    help_opened: events.filter((e) => e.type === 'help_opened').length,
    sat_before_any_setback: inRound(1, 'sit_and_watch').length > 0,
  };

  return { gate, pace, setbacks, quality };
}

function setbackEvidence(sb, { inRound, one }, pace, weights) {
  const { index, type, sand_lost, flag_down, player_present } = sb.data;
  const round = index + 2; // the round after setback 0 is round 2
  const base = { index, type, sand_lost, flag_down, observations: [] };
  const missing = (why) => ({ ...base, status: 'missing', why });

  // Missing, not zero: no opportunity means no observation (Mislevy 2014).
  if (!player_present) return missing('already_stopped');
  const c = weights.cost;
  if (!flag_down && sand_lost < c.minSandLost) return missing('lost_nothing');
  const cls = one(round, 'response_classified');
  if (!cls) return missing('session_ended');

  const o = weights.observables;
  const obs = [];
  const add = (name, bin, raw, likelihood) => obs.push({ name, bin, raw, likelihood });

  // The response class comes first because it screens off what it implies:
  // someone who stopped has, by definition, a long pause, no replant and no
  // effort. Counting those again would count one decision four times.
  const kind = cls.data.kind;
  const stopped = kind === 'stopped';
  const responseBin = stopped ? (cls.data.sat === 'stayed' ? 'stopped_sat' : 'stopped_idle') : kind;
  add('response', responseBin, kind, o.response[responseBin]);

  if (!stopped) {
    const first = one(round, 'first_action_after_setback');
    if (first) {
      const ms = first.data.ms;
      const bin = ms < o.pause.binsMs.quick ? 'quick' : ms > o.pause.binsMs.slow ? 'slow' : 'medium';
      add('pause', bin, ms, o.pause[bin]);
    }

    // "elsewhere" already says the flag stayed down, so replant is only read
    // when the player came back to what was undone.
    if (flag_down && kind !== 'elsewhere') {
      const replant = inRound(round, 'flag_planted').find((e) => e.data.stands && !e.data.forced);
      if (!replant) add('replant', 'none', null, o.replant.none);
      else {
        const ms = replant.data.ms_since_setback;
        const bin = ms < o.replant.fastMs ? 'fast' : 'late';
        add('replant', bin, ms, o.replant[bin]);
      }
    }

    const per10s = cls.data.window_ms > 0 ? (cls.data.work / cls.data.window_ms) * 10000 : 0;
    const t = weights.pace.effort[pace.band];
    const bin = per10s < t.little ? 'little' : per10s > t.lots ? 'lots' : 'some';
    add('effort', bin, Math.round(per10s), o.effort[bin]);

    if (cls.data.sat === 'returned') add('sat_returned', 'yes', null, o.sat_returned);
  }

  // How much this setback's observations count.
  const d = weights.dependence;
  const costWeight = flag_down || sand_lost >= c.largeSandLost ? c.large : c.small;
  const exponent =
    (obs.length > 1 ? d.withinSetback : 1) * d.acrossSession * weights.type[type] * costWeight;

  return {
    ...base,
    status: 'observed',
    response: kind,
    exponent: +exponent.toFixed(3),
    cost: costWeight === c.large ? 'large' : 'small',
    detail: { actions: cls.data.actions, work: cls.data.work, handfuls: cls.data.handfuls, decorations: cls.data.decorations, window_ms: cls.data.window_ms },
    observations: obs,
  };
}

// ---- step 2: the reading ---------------------------------------------------

export function score(evidence, weights = WEIGHTS) {
  const observed = evidence.setbacks.filter((s) => s.status === 'observed');
  const base = { weights_version: WEIGHTS_VERSION, levels: LEVELS, evidence };

  if (!evidence.gate.passed) return { ...base, status: 'not_enough', reason: 'gate' };
  if (observed.length === 0) {
    const satOut = evidence.setbacks.some((s) => s.why === 'already_stopped');
    return { ...base, status: 'not_enough', reason: satOut ? 'sat_out' : 'no_setbacks' };
  }

  const log = weights.prior.map(Math.log);
  for (const sb of observed)
    for (const ob of sb.observations)
      ob.likelihood.forEach((p, i) => { log[i] += sb.exponent * Math.log(p); });

  const top = Math.max(...log);
  const un = log.map((v) => Math.exp(v - top));
  const sum = un.reduce((a, v) => a + v, 0);
  const posterior = un.map((v) => v / sum);

  // Position on the axis: -1 let go, 0 steady, +1 keep going.
  const position = posterior[2] - posterior[0];
  const variance = posterior[0] + posterior[2] - position * position;
  const band = Math.max(Math.sqrt(Math.max(variance, 0)), weights.bandFloor);
  const confidence = Math.max(...posterior);
  const w = weights.confidenceWords;

  return {
    ...base,
    status: 'ok',
    posterior: posterior.map((p) => +p.toFixed(3)),
    level: LEVELS[posterior.indexOf(confidence)],
    confidence: +confidence.toFixed(3),
    confidence_words: confidence < w.faint ? 'a faint lean' : confidence < w.clear ? 'leaning' : 'fairly clear',
    position: +position.toFixed(3),
    band: +band.toFixed(3),
    observed_setbacks: observed.length,
    // How, not how much: given back as description, never as position.
    how: observed.map((s) => s.response),
  };
}

export function readSession(events, weights = WEIGHTS, gateCfg = DEFAULT_GATE) {
  return score(extractEvidence(events, weights, gateCfg), weights);
}
