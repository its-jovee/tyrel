// Prints what each bot did and how it was read, for both variants.
//   npm run bots            summary table
//   npm run bots -- -v      plus every observation behind each reading

import { makeConfig } from '../shared/config.js';
import { BOTS, runBot } from '../shared/bots.js';
import { readSession } from '../shared/scoring.js';
import { WEIGHTS } from '../shared/weights.js';
import variantA from '../a/variant.js';
import variantB from '../b/variant.js';

const verbose = process.argv.includes('-v');

for (const variant of [variantA, variantB]) {
  const cfg = makeConfig(variant);
  console.log(`\nVariant ${cfg.variant.toUpperCase()}: "${cfg.goalLine}"`);
  for (const name of Object.keys(BOTS)) {
    const sim = runBot(name, cfg);
    const r = readSession(sim.events, WEIGHTS, cfg.gate);
    const sb = r.evidence.setbacks.map((s) => (s.status === 'observed' ? s.response : `(${s.why})`)).join(', ');
    const reading = r.status === 'ok'
      ? `${r.level} ${r.posterior.map((p) => p.toFixed(2)).join('/')} ${r.confidence_words}`
      : `not_enough (${r.reason})`;
    const ok = (r.status === 'ok' ? r.level : 'not_enough') === BOTS[name].expect ? 'ok ' : 'BAD';
    console.log(`  ${ok} ${name.padEnd(10)} ${reading.padEnd(48)} pace ${r.evidence.pace.band.padEnd(6)} | ${sb}`);
    if (!verbose) continue;
    for (const s of r.evidence.setbacks) {
      if (s.status !== 'observed') continue;
      const obs = s.observations.map((o) => `${o.name}=${o.bin}${o.raw != null && o.name !== 'response' ? `(${o.raw})` : ''}`);
      console.log(`        ${s.type.padEnd(9)} lost ${String(s.sand_lost).padStart(2)} flag_down ${String(s.flag_down).padEnd(5)} x${s.exponent}  ${obs.join('  ')}`);
    }
  }
}
