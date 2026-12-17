// The network, drawn. The right phone in the lab.
//
// One node at the top for the thing being measured: three bars, let go,
// steady, keep going. Below it, one group per setback (tide, kid, neighbour),
// each holding its observations: what the player did, the pause before the
// first move, the flag, and the effort. Each observation is wired into its
// group's line, and each line into the top node. A wire's thickness is how
// much that observation counts: its likelihood ratio times the discount the
// model applies to it (weights.js, dependence, type and cost).
//
// It reads nothing but the event log, through the same extractEvidence() and
// score() the result screen calls, so what it shows is what the player gets.
// During the window after a setback it also shows a dashed estimate: what the
// reading would be if the window closed now.

import { extractEvidence, score } from './scoring.js';
import { WEIGHTS, LEVELS } from './weights.js';

const NS = 'http://www.w3.org/2000/svg';
export const LEVEL_COLOR = { let_go: '#86A0E8', steady: '#58C2AC', keep_going: '#F29A5C' };
const LEVEL_LABEL = { let_go: 'let go', steady: 'steady', keep_going: 'keep going' };
const ROWS = ['response', 'pause', 'replant', 'effort'];
const ROW_LABEL = { response: 'WHAT YOU DID', pause: 'FIRST MOVE', replant: 'THE FLAG', effort: 'EFFORT' };
const GROUPS = [
  { type: 'sea', name: 'The tide' },
  { type: 'accident', name: 'The kid' },
  { type: 'neighbour', name: 'The neighbour' },
];
const RESPONSE_WORDS = {
  same: 'Same again', different: 'Another way', elsewhere: 'Something else',
  stopped_sat: 'Sat down', stopped_idle: 'Left it',
};

// Geometry, in the 390 x 844 space of a phone screen.
const COL_X = [8, 134, 260];
const BUS_DX = 5;
const CHIP_DX = 12;
const CHIP_W = 108;
const TOP = { x: 12, y: 70, w: 366, h: 196 };
const BAR = { y0: 222, max: 92, w: 70, xs: [84, 195, 306] };
const HEAD_Y = 288; // top of the group header
const ROW_Y = [338, 410, 482, 554];
const CHIP_H = 64;
const PACE_Y = 630;
const LOG_Y = 674;

const secs = (ms) => `${(ms / 1000).toFixed(ms < 10000 ? 1 : 0)} s`;
const fmt = (n) => Math.round(n).toLocaleString('en-US');

function node(tag, attrs = {}, parent) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (parent) parent.append(n);
  return n;
}
function text(parent, x, y, str, attrs = {}) {
  const t = node('text', { x, y, ...attrs }, parent);
  t.textContent = str;
  return t;
}

// How much one observation can move the reading: the log of its strongest
// ratio, times the exponent its setback is counted at.
const strength = (o, exponent) => exponent * Math.log(Math.max(...o.likelihood) / Math.min(...o.likelihood));
const leanOf = (lik) => {
  const max = Math.max(...lik);
  if (max / Math.min(...lik) < 1.6) return null;
  return LEVELS[lik.indexOf(max)];
};

export function createNetView(container) {
  container.innerHTML = '';
  const svg = node('svg', { viewBox: '0 0 390 844', class: 'net', role: 'img', 'aria-label': 'The model: the reading and the evidence behind it' }, container);

  // ---- static frame ----------------------------------------------------------
  node('rect', { x: 0, y: 0, width: 390, height: 844, class: 'net-bg' }, svg);
  text(svg, 20, 34, 'What the game is reading', { class: 'net-title' });
  const status = text(svg, 20, 56, '', { class: 'net-status' });

  const wires = node('g', { class: 'net-wires' }, svg);
  const top = node('g', {}, svg);
  node('rect', { x: TOP.x, y: TOP.y, width: TOP.w, height: TOP.h, rx: 18, class: 'net-card' }, top);
  text(top, TOP.x + 16, TOP.y + 26, 'After a setback, this player…', { class: 'net-sub' });
  const verdict = text(top, TOP.x + TOP.w - 16, TOP.y + 26, '', { class: 'net-verdict', 'text-anchor': 'end' });
  const gateLine = text(top, TOP.x + 16, TOP.y + TOP.h - 10, '', { class: 'net-gate' });
  const bars = LEVELS.map((lv, i) => {
    const x = BAR.xs[i] - BAR.w / 2;
    node('rect', { x, y: BAR.y0 - BAR.max, width: BAR.w, height: BAR.max, rx: 8, class: 'net-bar-track' }, top);
    const fill = node('rect', { x, y: BAR.y0, width: BAR.w, height: 0, rx: 8, fill: LEVEL_COLOR[lv] }, top);
    const ghost = node('rect', { x: x + 1, y: BAR.y0, width: BAR.w - 2, height: 0, rx: 7, class: 'net-ghost', stroke: LEVEL_COLOR[lv], fill: LEVEL_COLOR[lv] }, top);
    const prior = node('line', { x1: x - 4, x2: x + BAR.w + 4, y1: 0, y2: 0, class: 'net-prior' }, top);
    const pct = text(top, BAR.xs[i], BAR.y0 - 6, '', { class: 'net-pct', 'text-anchor': 'middle' });
    text(top, BAR.xs[i], BAR.y0 + 17, LEVEL_LABEL[lv], { class: 'net-barlabel', 'text-anchor': 'middle' });
    const y = BAR.y0 - WEIGHTS.prior[i] * BAR.max;
    prior.setAttribute('y1', y); prior.setAttribute('y2', y);
    return { fill, ghost, pct, shown: WEIGHTS.prior[i], target: WEIGHTS.prior[i], ghostShown: 0, ghostTarget: 0 };
  });

  const groups = GROUPS.map((g, c) => {
    const x = COL_X[c];
    const gEl = node('g', { class: 'net-group' }, svg);
    const head = node('rect', { x: x + CHIP_DX, y: HEAD_Y, width: CHIP_W, height: 42, rx: 12, class: 'net-head' }, gEl);
    text(gEl, x + CHIP_DX + 10, HEAD_Y + 17, g.name, { class: 'net-gname' });
    const cost = text(gEl, x + CHIP_DX + 10, HEAD_Y + 33, '', { class: 'net-gcost' });
    const mult = text(svg, x + BUS_DX + 6, TOP.y + TOP.h + 15, '', { class: 'net-mult' });
    const port = node('circle', { cx: x + BUS_DX, cy: TOP.y + TOP.h, r: 4, class: 'net-port' }, svg);
    const bus = node('line', { x1: x + BUS_DX, x2: x + BUS_DX, y1: TOP.y + TOP.h, y2: HEAD_Y, class: 'net-bus' }, wires);
    // How much this whole setback counts: dependence, type and cost.
    node('title', {}, mult).textContent = 'Each observation here is counted at this fraction of full weight';
    const chips = ROWS.map((row, r) => {
      const y = ROW_Y[r];
      const cg = node('g', { class: 'net-chip' }, gEl);
      const box = node('rect', { x: x + CHIP_DX, y, width: CHIP_W, height: CHIP_H, rx: 12, class: 'net-chipbox' }, cg);
      text(cg, x + CHIP_DX + 9, y + 16, ROW_LABEL[row], { class: 'net-chiplabel' });
      const value = text(cg, x + CHIP_DX + 9, y + 35, '', { class: 'net-chipvalue' });
      const lean = text(cg, x + CHIP_DX + 9, y + 53, '', { class: 'net-chiplean' });
      // The likelihood row, as three tiny bars: let go, steady, keep going.
      const mini = LEVELS.map((lv, k) => node('rect', { x: x + CHIP_DX + CHIP_W - 28 + k * 7, y: y + 56, width: 5, height: 0, rx: 1.5, fill: LEVEL_COLOR[lv] }, cg));
      const stub = node('line', { x1: x + BUS_DX, x2: x + CHIP_DX, y1: y + CHIP_H / 2, y2: y + CHIP_H / 2, class: 'net-stub' }, wires);
      return { row, cg, box, value, lean, mini, stub, y, key: '' };
    });
    return { ...g, x, gEl, head, cost, mult, port, bus, chips, key: '' };
  });

  // Pace, to one side: it sets what counts as little or lots of effort.
  const pace = node('g', { class: 'net-pace' }, svg);
  node('rect', { x: 12, y: PACE_Y, width: 366, height: 32, rx: 16, class: 'net-pacebox' }, pace);
  const paceText = text(pace, 195, PACE_Y + 20, '', { class: 'net-pacetext', 'text-anchor': 'middle' });
  for (const g of groups) node('line', { x1: g.x + CHIP_DX + CHIP_W / 2, x2: g.x + CHIP_DX + CHIP_W / 2, y1: ROW_Y[3] + CHIP_H, y2: PACE_Y, class: 'net-pacelink' }, pace);

  // The log: what just changed, in plain words.
  node('rect', { x: 12, y: LOG_Y, width: 366, height: 156, rx: 16, class: 'net-logbox' }, svg);
  const logLines = [0, 1, 2, 3, 4, 5].map((k) => text(svg, 26, LOG_Y + 26 + k * 23, '', { class: k ? 'net-log' : 'net-log net-log-new' }));

  const pulses = node('g', {}, svg);
  const flights = [];

  // ---- drawing a state ----------------------------------------------------------

  function chipContent(ch, ob, why, provisional) {
    ch.cg.classList.toggle('provisional', !!provisional);
    ch.cg.classList.toggle('missing', !ob);
    if (!ob) {
      ch.value.textContent = why ? '—' : '';
      ch.lean.textContent = why || '';
      ch.lean.setAttribute('fill', '');
      ch.mini.forEach((m) => m.setAttribute('height', 0));
      ch.stub.setAttribute('stroke-width', 0);
      return;
    }
    const v = {
      response: () => RESPONSE_WORDS[ob.bin],
      pause: () => `${secs(ob.raw)} · ${ob.bin}`,
      replant: () => (ob.raw == null ? 'Left down' : `Up in ${secs(ob.raw)}`),
      effort: () => `${fmt(ob.raw)} · ${ob.bin}`,
    }[ch.row]();
    ch.value.textContent = v;
    const lv = leanOf(ob.likelihood);
    ch.lean.textContent = lv ? `→ ${LEVEL_LABEL[lv]}` : 'says little';
    ch.lean.setAttribute('fill', lv ? LEVEL_COLOR[lv] : '');
    const max = Math.max(...ob.likelihood);
    ch.mini.forEach((m, k) => {
      const h = 14 * (ob.likelihood[k] / max);
      m.setAttribute('height', h.toFixed(1));
      m.setAttribute('y', (ch.y + 57 - h).toFixed(1));
    });
    ch.stub.setAttribute('stroke', lv ? LEVEL_COLOR[lv] : '#6B7686');
  }

  // Why an observation is not there, in words.
  function absentWhy(row, sb) {
    if (row === 'replant') {
      if (!sb.flag_down) return 'never fell';
      if (sb.response === 'elsewhere') return 'in the response';
    }
    if (sb.response === 'stopped') return 'in the response';
    return 'did not happen';
  }

  function drawGroup(g, sb, prov, watching, now) {
    const live = sb && sb.status === 'observed' ? sb : prov && prov.status === 'observed' ? prov : null;
    const isProv = !(sb && sb.status === 'observed') && !!live;
    // A window that is still open has no response yet; that is not missing.
    const open = watching && sb && sb.why === 'session_ended';
    const missing = !!sb && sb.status === 'missing' && !isProv && !open;
    g.gEl.classList.toggle('waiting', !sb && !watching);
    g.gEl.classList.toggle('missing', missing);
    g.gEl.classList.toggle('watching', !!watching);

    if (!sb) g.cost.textContent = watching ? 'happening now' : 'not yet';
    else g.cost.textContent = `lost ${fmt(sb.sand_lost)}${sb.flag_down ? ' · flag down' : ''}`;

    if (missing) {
      const why = { already_stopped: 'had stopped', lost_nothing: 'cost nothing', session_ended: 'game ended' }[sb.why] || sb.why;
      g.chips.forEach((ch, r) => chipContent(ch, null, r === 0 ? `not counted: ${why}` : ''));
      g.mult.textContent = '';
      g.bus.setAttribute('stroke-width', 0);
      return;
    }
    if (!live) {
      g.chips.forEach((ch, r) => chipContent(ch, null, watching && r === 0 ? 'watching…' : ''));
      g.mult.textContent = '';
      g.bus.setAttribute('stroke-width', 0);
      return;
    }
    const byName = Object.fromEntries(live.observations.map((o) => [o.name, o]));
    let total = 0;
    g.chips.forEach((ch) => {
      const ob = byName[ch.row];
      chipContent(ch, ob, ob ? null : absentWhy(ch.row, live), isProv);
      if (ob) {
        const w = strength(ob, live.exponent);
        total += w;
        ch.stub.setAttribute('stroke-width', (1 + 7 * Math.min(1, w / 0.5)).toFixed(1));
      }
    });
    if (byName.sat_returned) g.chips[0].value.textContent += ', back up';
    const lastRow = Math.max(...g.chips.map((ch, r) => (byName[ch.row] ? r : -1)));
    g.bus.setAttribute('y2', ROW_Y[Math.max(0, lastRow)] + CHIP_H / 2);
    g.bus.setAttribute('y1', TOP.y + TOP.h);
    g.bus.setAttribute('stroke-width', (1.5 + 8 * Math.min(1, total / 1)).toFixed(1));
    g.bus.classList.toggle('provisional', isProv);
    g.mult.textContent = `×${live.exponent.toFixed(2)}`;

    // A pulse, once, when the window closes and the evidence is real.
    const key = sb && sb.status === 'observed' ? JSON.stringify(sb.observations.map((o) => o.bin)) : '';
    if (key && key !== g.key) {
      g.key = key;
      g.chips.forEach((ch) => { if (byName[ch.row]) fly(g, ch, now); });
      g.gEl.classList.add('flash');
      setTimeout(() => g.gEl.classList.remove('flash'), 1400);
    }
  }

  function fly(g, ch, now) {
    const dot = node('circle', { r: 5, class: 'net-pulse', fill: ch.stub.getAttribute('stroke') || '#fff' }, pulses);
    const pts = [[g.x + CHIP_DX, ch.y + CHIP_H / 2], [g.x + BUS_DX, ch.y + CHIP_H / 2], [g.x + BUS_DX, TOP.y + TOP.h]];
    flights.push({ dot, pts, t0: now + ROWS.indexOf(ch.row) * 90, ms: 900 });
  }

  let barsHoldUntil = 0;

  // state: { events, provisional, status, now, replay }
  function update({ events, gate, provisional, statusText, watchingIndex, now }) {
    const evidence = extractEvidence(events, WEIGHTS, gate);
    const reading = score(evidence, WEIGHTS);
    let provReading = null, provEvidence = null;
    if (provisional) {
      const round = provisional.index + 2;
      const synthetic = { type: 'response_classified', round, data: provisional, provisional: true };
      provEvidence = extractEvidence(events.concat([synthetic]), WEIGHTS, gate);
      provReading = score(provEvidence, WEIGHTS);
    }

    status.textContent = statusText || '';

    // Top node.
    const ok = reading.status === 'ok';
    const post = ok ? reading.posterior : WEIGHTS.prior;
    const newTargets = post.slice();
    // When new real evidence arrives, the bars move after the pulse lands.
    const changed = newTargets.some((p, i) => Math.abs(p - bars[i].target) > 1e-6);
    if (changed && evidence.setbacks.some((sb) => sb.status === 'observed')) barsHoldUntil = now + 900;
    bars.forEach((b, i) => {
      b.target = newTargets[i];
      b.ghostTarget = provReading && provReading.status === 'ok' ? provReading.posterior[i] : 0;
    });
    top.classList.toggle('no-reading', !ok && evidence.setbacks.some((sb) => sb.status === 'observed'));
    if (ok) {
      verdict.textContent = `${reading.confidence_words} ${LEVEL_LABEL[reading.level]}`;
      verdict.setAttribute('fill', LEVEL_COLOR[reading.level]);
    } else {
      verdict.textContent = evidence.setbacks.some((sb) => sb.status === 'observed') ? 'no reading' : 'the prior';
      verdict.setAttribute('fill', '');
    }
    const gt = evidence.gate;
    gateLine.textContent = gt.passed
      ? `Understood the beach: ${gt.handfuls} handfuls${gt.needsFlag ? ', flag stood' : ''} ✓`
      : `Round-1 check: ${Math.min(gt.handfuls, gate.minHandfuls)} of ${gate.minHandfuls} handfuls${gt.needsFlag ? `, flag ${gt.flag ? 'stood ✓' : 'not yet'}` : ''}`;

    // Groups.
    GROUPS.forEach((g, c) => {
      const sb = evidence.setbacks.find((s) => s.index === c);
      const prov = provEvidence ? provEvidence.setbacks.find((s) => s.index === c) : null;
      drawGroup(groups[c], sb, watchingIndex === c ? prov : null, watchingIndex === c, now);
    });

    // Pace.
    const p = evidence.pace;
    const t = WEIGHTS.pace.effort[p.band];
    paceText.textContent = p.rate
      ? `Your round-1 pace: ${p.band}, ${fmt(p.rate)} grains/10 s. Effort: little < ${t.little}, lots > ${t.lots}`
      : 'Your pace in round 1 will set what counts as little or lots of effort';

    return { reading, evidence };
  }

  function log(lines) {
    logLines.forEach((t, k) => {
      const l = lines[k] || '';
      t.textContent = l.length > 60 ? `${l.slice(0, 58)}…` : l;
    });
  }

  // Animation: bars ease toward their targets, pulses fly up the wires.
  function frame(now) {
    const hold = now < barsHoldUntil;
    for (const b of bars) {
      if (!hold) b.shown += (b.target - b.shown) * 0.12;
      b.ghostShown += (b.ghostTarget - b.ghostShown) * 0.15;
      const h = b.shown * BAR.max;
      b.fill.setAttribute('y', (BAR.y0 - h).toFixed(1));
      b.fill.setAttribute('height', Math.max(0, h).toFixed(1));
      b.pct.textContent = b.ghostTarget > 0 && Math.abs(b.ghostTarget - b.target) > 0.005
        ? `${Math.round(b.shown * 100)}% → ${Math.round(b.ghostShown * 100)}%`
        : `${Math.round(b.shown * 100)}%`;
      b.pct.setAttribute('y', (BAR.y0 - Math.max(h, b.ghostShown * BAR.max) - 6).toFixed(1));
      const gh = b.ghostShown * BAR.max;
      b.ghost.setAttribute('y', (BAR.y0 - gh).toFixed(1));
      b.ghost.setAttribute('height', Math.max(0, gh).toFixed(1));
      b.ghost.style.opacity = b.ghostTarget > 0 ? 1 : 0;
    }
    for (let k = flights.length - 1; k >= 0; k--) {
      const f = flights[k];
      const u = (now - f.t0) / f.ms;
      if (u < 0) { f.dot.style.opacity = 0; continue; }
      if (u >= 1) { f.dot.remove(); flights.splice(k, 1); continue; }
      // Along the stub, then up the line into the top node.
      const [p0, p1, p2] = f.pts;
      const s0 = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
      const s1 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
      const d = u * (s0 + s1);
      const [a, b2, q] = d < s0 ? [p0, p1, s0 ? d / s0 : 0] : [p1, p2, s1 ? (d - s0) / s1 : 0];
      f.dot.setAttribute('cx', (a[0] + (b2[0] - a[0]) * q).toFixed(1));
      f.dot.setAttribute('cy', (a[1] + (b2[1] - a[1]) * q).toFixed(1));
      f.dot.style.opacity = 1 - Math.max(0, u - 0.85) / 0.15;
    }
  }

  return { update, log, frame };
}
