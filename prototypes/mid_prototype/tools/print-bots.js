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
    const t0 = performance.now();
    const sim = runBot(name, cfg);
    const r = readSession(sim.events, WEIGHTS, cfg.gate);
    const sb = r.evidence.setbacks.map((s) => (s.status === 'observed' ? s.response : `(${s.why})`)).join(', ');
    const reading = r.status === 'ok'
      ? `${r.level} ${r.posterior.map((p) => p.toFixed(2)).join('/')} ${r.confidence_words}`
      : `not_enough (${r.reason})`;
    const ok = (r.status === 'ok' ? r.level : 'not_enough') === BOTS[name].expect ? 'ok ' : 'BAD';
    const ms = Math.round(performance.now() - t0);
    console.log(`  ${ok} ${name.padEnd(10)} ${reading.padEnd(48)} pace ${r.evidence.pace.band.padEnd(6)} ${String(r.evidence.pace.rate).padStart(5)} | ${sb}${verbose ? `  [${ms} ms]` : ''}`);
    if (!verbose) continue;
    console.log(`        gate ${JSON.stringify(r.evidence.gate)}`);
    for (const s of r.evidence.setbacks) {
      const head = `        ${s.type.padEnd(9)} lost ${String(s.sand_lost).padStart(4)} flag_down ${String(s.flag_down).padEnd(5)}`;
      if (s.status !== 'observed') { console.log(`${head} missing: ${s.why}`); continue; }
      const obs = s.observations.map((o) => `${o.name}=${o.bin}${o.raw != null && o.name !== 'response' ? `(${o.raw})` : ''}`);
      console.log(`${head} x${s.exponent}  ${obs.join('  ')}`);
    }
  }
}
