// ?debug=1: the event stream and the reading, live, over the game.
// The reading shown here is the same function the result screen calls.

import { extractEvidence, score } from './scoring.js';
import { WEIGHTS } from './weights.js';
import { LEVEL_NAMES } from './copy.js';

export function sessionExport(sim) {
  const evidence = extractEvidence(sim.events, WEIGHTS, sim.cfg.gate);
  return {
    session_id: sim.events[0]?.session_id,
    game_version: sim.cfg.game_version,
    script_id: sim.cfg.script_id,
    variant: sim.cfg.variant,
    exported_at: new Date().toISOString(),
    reading: score(evidence),
    events: sim.events,
  };
}

export function download(name, obj) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function createDebug(root, sim) {
  root.innerHTML = `
    <button class="dbg-toggle" type="button">debug</button>
    <div class="dbg-panel">
      <div class="dbg-head"><span class="dbg-status"></span><button class="dbg-export" type="button">Export JSON</button></div>
      <div class="dbg-reading"></div>
      <div class="dbg-evidence"></div>
      <div class="dbg-events"></div>
    </div>`;
  const $ = (c) => root.querySelector(c);
  $('.dbg-toggle').onclick = () => root.classList.toggle('closed');
  $('.dbg-export').onclick = () => download(`beach-${sim.cfg.variant}-${sim.events[0]?.session_id || 'session'}.json`, sessionExport(sim));

  const fmt = (v) => (typeof v === 'number' ? v : JSON.stringify(v));
  let dirty = true;
  sim.on(() => { dirty = true; });

  function renderReading() {
    const evidence = extractEvidence(sim.events, WEIGHTS, sim.cfg.gate);
    const r = score(evidence);
    const bars = r.status === 'ok'
      ? r.levels.map((l, i) => `<div class="dbg-bar"><span>${LEVEL_NAMES[l]}</span><i style="width:${Math.round(r.posterior[i] * 100)}%"></i><b>${r.posterior[i].toFixed(2)}</b></div>`).join('')
        + `<div class="dbg-line">level <b>${r.level}</b> · ${r.confidence_words} · position ${r.position} ± ${r.band}</div>`
      : `<div class="dbg-line">reading: <b>not_enough</b> (${r.reason}) so far</div>`;
    $('.dbg-reading').innerHTML =
      `<div class="dbg-line">gate ${evidence.gate.passed ? 'passed' : 'not passed'} (sand ${evidence.gate.sand}, flag ${evidence.gate.flag}) · pace ${evidence.pace.band} (${evidence.pace.rate}/10s)</div>` + bars;
    $('.dbg-evidence').innerHTML = evidence.setbacks.map((sb) => {
      if (sb.status === 'missing') return `<div class="dbg-sb"><b>${sb.type}</b> missing: ${sb.why}</div>`;
      const obs = sb.observations.map((o) => `${o.name}=${o.bin}${o.raw != null && o.name !== 'response' ? ` (${o.raw})` : ''} [${o.likelihood.join(' / ')}]`).join('<br>');
      return `<div class="dbg-sb"><b>${sb.type}</b> lost ${sb.sand_lost}, flag_down ${sb.flag_down}, exponent ×${sb.exponent}<br>${obs}</div>`;
    }).join('');
  }

  function update() {
    const s = sim.state;
    $('.dbg-status').textContent = `${sim.cfg.variant.toUpperCase()} · ${s.phase} · round ${s.round} · ${(s.roundT / 1000).toFixed(1)}s · wall ${(s.wallMs / 1000).toFixed(0)}s · ${sim.events.length} events`;
    if (!dirty) return;
    dirty = false;
    renderReading();
    $('.dbg-events').innerHTML = sim.events.slice(-12).reverse().map((e) =>
      `<div><span>${(e.ms / 1000).toFixed(1)}</span> r${e.round} <b>${e.type}</b> ${Object.entries(e.data).map(([k, v]) => `${k}=${fmt(v)}`).join(' ')}</div>`).join('');
  }

  return { update };
}
