// The lab: the Bayesian network, updated live from what the player does,
// and the outcome of the test when the day ends. For the team, never the
// player: ?lab=0 hides it.
//
// Each observation lights its evidence node, flows up the edges to the
// nodes it informs, and the posterior bars move. The claim also shows where
// it sits on the axis, with its spread. Below: the claim over time, every
// piece of evidence with what it says and how far it moved the claim, the
// raw events, and at the end the reading and the checks behind it.

import { NODES, OBSERVABLES, PREDICTION, infer, axis, likelihood } from './bayes.js';

const CLAIM_COLOURS = ['var(--c-let)', 'var(--c-steady)', 'var(--c-keep)'];

// Positions in a 640-wide design space; tops in px.
const LAYOUT = {
  pace: { x: 6, y: 14, w: 150, kind: 'hidden', title: 'Pace', tag: 'context' },
  persistence: { x: 172, y: 0, w: 296, kind: 'claim', title: 'Persistence after a failed attempt', tag: 'the claim' },
  ability: { x: 484, y: 14, w: 150, kind: 'hidden', title: 'Ability', tag: 'context' },
  paceObs: { x: 6, y: 214, w: 100, kind: 'obs', title: 'Pace on beach 1', parents: ['pace'], obs: 'pace' },
  latency: { x: 114, y: 214, w: 104, kind: 'obs', title: 'How soon', parents: ['persistence', 'pace'], obs: 'latency', light: true },
  retry: { x: 226, y: 214, w: 188, kind: 'obs', title: 'Retry decisions', parents: ['persistence'], obs: 'retry' },
  b4: { x: 422, y: 214, w: 110, kind: 'obs', title: 'Beach 4', parents: ['persistence', 'pace'], obs: 'b4' },
  first: { x: 540, y: 214, w: 94, kind: 'obs', title: 'First wave', parents: ['ability'], obs: 'first' },
  engagement: { x: 6, y: 392, w: 150, kind: 'gate', title: 'Engagement', tag: 'the gate' },
  activity: { x: 172, y: 404, w: 150, kind: 'obs', title: 'Activity', parents: ['engagement'], obs: 'engagement', side: true },
  said: { x: 338, y: 404, w: 136, kind: 'said', title: 'Said in the chat', link: 'persistence' },
  prediction: { x: 484, y: 404, w: 150, kind: 'pred', title: 'Tracking, later', parents: ['persistence'] },
};
const OBS_TO_BOX = { pace: 'paceObs', latency: 'latency', retry: 'retry', b4: 'b4', first: 'first', engagement: 'activity', said: 'said' };
const H_NET = 512;

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const pct = (x) => `${Math.round(x * 100)}%`;
const secs = (ms) => `${(ms / 1000).toFixed(1)} s`;

export function createLab(root, { bots = [], onDownload } = {}) {
  root.innerHTML = '';
  root.classList.add('lab');

  // ---- header ---------------------------------------------------------------------
  const head = el('header', 'lab-head');
  const h = el('div', 'lab-title');
  h.append(el('b', null, 'Live reading'), el('span', 'lab-sub', 'The network updates with every tap. Neither end of the claim is better.'));
  const status = el('div', 'lab-status', 'Waiting for the player');
  head.append(h, status);
  const botRow = el('div', 'lab-bots');
  botRow.append(el('span', null, 'Watch a bot play:'));
  for (const b of bots) { const a = el('a', null, b.label); a.href = b.href; if (b.active) a.className = 'on'; botRow.append(a); }
  const you = el('a', null, 'Play it yourself'); you.href = bots.youHref || '?'; botRow.append(you);
  root.append(head, botRow);

  // ---- the network -------------------------------------------------------------------
  const netWrap = el('section', 'lab-card');
  netWrap.append(cardHead('The network', 'Hidden nodes on top, evidence below. Edges carry each observation up to what it informs.'));
  const net = el('div', 'net');
  net.style.height = `${H_NET}px`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.classList.add('edges');
  net.append(svg);
  // A fixed 640 px canvas: on a phone it scrolls sideways rather than crush.
  const netScroll = el('div', 'net-scroll');
  netScroll.append(net);
  netWrap.append(netScroll);
  root.append(netWrap);

  const boxes = {};
  for (const [key, L] of Object.entries(LAYOUT)) {
    const b = el('div', `node ${L.kind}${L.light ? ' light' : ''}`);
    b.style.left = `${(L.x / 640) * 100}%`;
    b.style.top = `${L.y}px`;
    b.style.width = `${(L.w / 640) * 100}%`;
    const nh = el('div', 'nh');
    nh.append(el('b', null, L.title));
    if (L.tag) nh.append(el('span', 'tag', L.tag));
    if (L.parents && L.kind === 'obs') nh.append(el('span', 'par', `← ${L.parents.map((p) => NODES[p].label.split(' ')[0].toLowerCase()).join(', ')}`));
    b.append(nh);
    const body = el('div', 'nb');
    b.append(body);
    const delta = el('div', 'delta');
    b.append(delta);
    net.append(b);
    boxes[key] = { el: b, body, delta, L };
  }

  // Hidden nodes: one bar per state.
  for (const key of ['pace', 'persistence', 'ability', 'engagement']) {
    const n = NODES[key];
    const B = boxes[key];
    B.bars = n.states.map((s, i) => {
      const row = el('div', 'bar');
      const track = el('span', 'track');
      const fill = el('i');
      if (key === 'persistence') fill.style.background = CLAIM_COLOURS[i];
      track.append(fill);
      const p = el('span', 'pct');
      row.append(el('span', 'lbl', s), track, p);
      B.body.append(row);
      return { fill, p };
    });
  }
  // The claim's axis: where it sits, with its spread.
  const ax = el('div', 'axis');
  const axLine = el('div', 'line');
  const axBand = el('i', 'band');
  const axDot = el('i', 'dot');
  axLine.append(axBand, axDot);
  ax.append(el('span', null, 'let go'), axLine, el('span', null, 'keep going'));
  boxes.persistence.body.append(ax);
  const gateLine = el('div', 'gate-line', 'Gate: waiting');
  boxes.engagement.body.append(gateLine);

  // Evidence nodes' bodies.
  const paceVal = el('div', 'big', '—');
  boxes.paceObs.body.append(paceVal, el('div', 'note', 'per block, median'));
  const latList = el('div', 'chips');
  boxes.latency.body.append(latList, el('div', 'note', 'weighted 0.35'));
  const retrySum = el('div', 'big', '0 of 0');
  const retryChips = el('div', 'chips');
  boxes.retry.body.append(retrySum, retryChips, el('div', 'note', 'one per failed wave, beaches 2, 3, 5'));
  const b4Rows = OBSERVABLES.b4.states.map((s) => { const r = el('div', 'state', s); boxes.b4.body.append(r); return r; });
  const b4Live = el('div', 'note', 'not yet');
  boxes.b4.body.append(b4Live);
  const firstRows = [2, 3, 5].map((lv) => { const r = el('div', 'state', `beach ${lv}: —`); boxes.first.body.append(r); return r; });
  const actList = el('div', 'chips');
  boxes.activity.body.append(actList, el('div', 'note', 'never feeds the claim'));
  const saidVal = el('div', 'said-val', 'Not asked');
  boxes.said.body.append(saidVal, el('div', 'note', 'compared, not combined'));
  const predVal = el('div', 'big', '—');
  boxes.prediction.body.append(el('div', 'note', 'acts again within 3 days of a real setback'), predVal, el('div', 'note', 'predicted, checked in Tracking'));

  // ---- edges ---------------------------------------------------------------------------
  const edges = [];
  const mkPath = (cls) => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('class', cls); svg.append(p); return p; };
  for (const [key, L] of Object.entries(LAYOUT)) {
    for (const parent of L.parents || []) edges.push({ from: parent, to: key, path: mkPath(`edge${L.kind === 'pred' ? ' dashed' : ''}${L.light ? ' light' : ''}`), flow: mkPath('flow') });
    if (L.link) edges.push({ from: L.link, to: key, path: mkPath('edge dashed said'), flow: mkPath('flow'), label: 'compared' });
  }
  function layoutEdges() {
    const W = net.clientWidth;
    svg.setAttribute('viewBox', `0 0 ${W} ${H_NET}`);
    svg.setAttribute('width', W);
    svg.setAttribute('height', H_NET);
    const rect = (k) => { const e = boxes[k].el; return { x: e.offsetLeft, y: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight }; };
    for (const E of edges) {
      const a = rect(E.from), b = rect(E.to);
      let d;
      if (LAYOUT[E.to].side) {
        const x1 = a.x + a.w, y1 = a.y + a.h / 2, x2 = b.x, y2 = b.y + 26;
        d = `M${x1},${y1} C${x1 + 20},${y1} ${x2 - 20},${y2} ${x2},${y2}`;
      } else {
        // Parents fan out along their bottom edge, so lines don't stack.
        const kids = edges.filter((x) => x.from === E.from && !LAYOUT[x.to].side);
        const k = kids.indexOf(E);
        const x1 = a.x + a.w * ((k + 1) / (kids.length + 1)), y1 = a.y + a.h;
        const x2 = b.x + b.w / 2, y2 = b.y;
        const my = (y1 + y2) / 2;
        d = `M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2 - 2}`;
      }
      E.path.setAttribute('d', d);
      E.flow.setAttribute('d', d);
    }
  }
  new ResizeObserver(layoutEdges).observe(net);
  requestAnimationFrame(layoutEdges);

  // ---- the claim over time ---------------------------------------------------------------
  const trendCard = el('section', 'lab-card');
  trendCard.append(cardHead('The claim over time', 'Persistence posterior after each observation. Lines mark each beach.'));
  const legend = el('div', 'legend');
  NODES.persistence.states.forEach((s, i) => { const k = el('span', 'key'); const sw = el('i'); sw.style.background = CLAIM_COLOURS[i]; k.append(sw, document.createTextNode(s)); legend.append(k); });
  const trend = el('div', 'trend');
  const tsvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const tip = el('div', 'tip');
  tip.hidden = true;
  trend.append(tsvg, tip);
  trendCard.append(legend, trend);
  root.append(trendCard);

  // ---- evidence and events ----------------------------------------------------------------
  const evCard = el('section', 'lab-card');
  evCard.append(cardHead('Evidence', 'What each observation says about the claim (likelihood of let go · steady · keep going), and how far it moved it.'));
  const evTable = el('div', 'evtable');
  evCard.append(evTable);
  root.append(evCard);

  const outCard = el('section', 'lab-card outcome');
  outCard.hidden = true;
  root.append(outCard);

  const logCard = el('section', 'lab-card');
  const logHead = cardHead('Events', 'Every event carries the version, the time, and the game state: blocks, decorations, attempt, time left.');
  const dl = el('button', 'lab-btn', 'Download the session (JSON)');
  dl.type = 'button';
  dl.onclick = () => onDownload && onDownload();
  logHead.append(dl);
  const log = el('pre', 'log');
  logCard.append(logHead, log);
  root.append(logCard);

  function cardHead(title, sub) {
    const d = el('div', 'card-head');
    d.append(el('h3', null, title), el('p', null, sub));
    return d;
  }

  // ---- state -----------------------------------------------------------------------------
  let shown = 0;
  let trail = [{ t: 0, P: NODES.persistence.prior.slice() }];
  let marks = [];
  let lastT = 0;
  let prev = infer([]);
  setPosterior(prev, null);

  function setPosterior(post, moved) {
    for (const key of ['pace', 'persistence', 'ability', 'engagement']) {
      post[key].forEach((p, i) => {
        boxes[key].bars[i].fill.style.width = pct(p);
        boxes[key].bars[i].p.textContent = pct(p);
      });
    }
    const a = axis(post.persistence);
    axDot.style.left = `${((a.mean + 1) / 2) * 100}%`;
    axBand.style.left = `${((Math.max(-1, a.mean - a.sd) + 1) / 2) * 100}%`;
    axBand.style.width = `${((Math.min(1, a.mean + a.sd) - Math.max(-1, a.mean - a.sd)) / 2) * 100}%`;
    predVal.textContent = pct(post.prediction);
  }

  function flash(key, cls = 'hit') {
    const e = boxes[key].el;
    e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls);
  }
  function flow(childKey) {
    for (const E of edges) if (E.to === childKey) { E.flow.classList.remove('go'); void E.flow.getBoundingClientRect(); E.flow.classList.add('go'); }
  }
  function showDelta(key, text, sign) {
    const d = boxes[key].delta;
    d.textContent = text;
    d.className = `delta on ${sign > 0 ? 'up' : sign < 0 ? 'down' : ''}`;
    clearTimeout(d._t);
    d._t = setTimeout(() => { d.className = 'delta'; }, 2600);
  }

  // New observations: light the node, flow up, then move the bars.
  function observe(all) {
    const fresh = all.slice(shown);
    shown = all.length;
    fresh.forEach((o, k) => {
      const delay = k * 420;
      setTimeout(() => {
        const box = OBS_TO_BOX[o.node];
        if (box) { flash(box); flow(box); }
        renderObsBody(o, all);
        const upTo = all.indexOf(o) + 1;
        const post = infer(all.slice(0, upTo));
        setTimeout(() => {
          const before = axis(prev.persistence).mean, after = axis(post.persistence).mean;
          const parents = box ? (LAYOUT[box].parents || []) : [];
          for (const p of parents) flash(p, 'updated');
          if (OBSERVABLES[o.node] && OBSERVABLES[o.node].parents.includes('persistence')) {
            const m = after - before;
            const best = post.persistence.indexOf(Math.max(...post.persistence));
            showDelta('persistence', `${m >= 0 ? '+' : '−'}${Math.abs(m).toFixed(2)} on the axis · ${NODES.persistence.states[best]} ${pct(post.persistence[best])}`, Math.sign(m));
          } else if (parents.length) {
            showDelta(parents[0], 'context: the claim does not move', 0);
          }
          setPosterior(post);
          prev = post;
          trail.push({ t: o.t / 1000, P: post.persistence.slice(), o });
          drawTrend();
          addEvidenceRow(o, all.slice(0, upTo), before, after);
        }, 360);
      }, delay);
    });
  }

  function renderObsBody(o, all) {
    if (o.node === 'pace') paceVal.textContent = secs(o.value);
    if (o.node === 'latency') {
      const c = el('span', `chip lat${OBSERVABLES.latency.bin(o.value)}`, secs(o.value));
      latList.append(c);
    }
    if (o.node === 'retry') {
      const rs = all.filter((x) => x.node === 'retry' && all.indexOf(x) <= all.indexOf(o));
      retrySum.textContent = `${rs.filter((x) => x.value === 'retry').length} of ${rs.length} retried`;
      const c = el('span', `chip ${o.value === 'retry' ? 'yes' : 'no'}`, `${o.value === 'retry' ? '↻' : '→'} b${o.level}`);
      c.title = o.text;
      retryChips.append(c);
    }
    if (o.node === 'b4') {
      const i = OBSERVABLES.b4.stateKeys.indexOf(o.value);
      b4Rows.forEach((r, j) => r.classList.toggle('seen', j === i));
      b4Live.textContent = `${o.waves} wall${o.waves === 1 ? '' : 's'}`;
    }
    if (o.node === 'first') {
      const r = firstRows[[2, 3, 5].indexOf(o.level)];
      if (r) { r.textContent = `beach ${o.level}: ${o.value}`; r.classList.add('seen'); }
    }
    if (o.node === 'engagement') {
      const label = { b1_block: o.value === 'yes' ? 'b1 ✓' : 'b1 ✗', waves: `b${o.level} ${o.value === 'yes' ? 'waves' : 'no wave'}`, decor: `b${o.level} decor`, idle: `b${o.level} idle` }[o.kind];
      actList.append(el('span', `chip ${o.kind === 'idle' || o.value === 'no' ? 'no' : 'yes'}`, label));
    }
    if (o.node === 'said') saidVal.textContent = `"${o.text.replace(/^Said in the chat: "|"$/g, '')}"`;
  }

  function addEvidenceRow(o, upTo, before, after) {
    const row = el('div', 'evrow');
    row.append(el('span', 'evt', `${(o.t / 1000).toFixed(1)}s`));
    row.append(el('span', 'evtext', o.text));
    const lk = likelihood(o, infer(upTo));
    const says = el('span', 'says');
    if (lk) {
      const s = lk.reduce((a, b) => a + b, 0);
      lk.forEach((x, i) => { const b = el('i'); b.style.height = `${Math.max(2, (x / s) * 22)}px`; b.style.background = CLAIM_COLOURS[i]; b.title = `${NODES.persistence.states[i]}: ${(x).toFixed(2)}`; says.append(b); });
    } else says.append(el('em', null, o.node === 'said' ? 'compared' : o.node ? 'context' : 'not counted'));
    row.append(says);
    const m = after - before;
    row.append(el('span', `moved ${Math.abs(m) < 0.005 ? '' : m > 0 ? 'up' : 'down'}`, Math.abs(m) < 0.005 ? '—' : `${m > 0 ? '+' : '−'}${Math.abs(m).toFixed(2)}`));
    evTable.prepend(row);
  }

  // ---- the trend chart ----------------------------------------------------------------------
  let hoverX = null;
  function drawTrend() {
    const W = Math.max(200, trend.clientWidth), H = 140, padL = 30, padR = 10, padT = 8, padB = 20;
    tsvg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    tsvg.setAttribute('width', W); tsvg.setAttribute('height', H);
    const tMax = Math.max(30, lastT, ...trail.map((p) => p.t)) * 1.02;
    const X = (t) => padL + (t / tMax) * (W - padL - padR);
    const Y = (v) => padT + (1 - v) * (H - padT - padB);
    // Step-after: the claim holds until the next observation.
    const pts = trail.concat([{ t: Math.max(lastT, trail.at(-1).t), P: trail.at(-1).P }]);
    const band = (lo, hi) => {
      let top = '', bot = [];
      pts.forEach((p, i) => {
        const x = X(p.t), next = pts[i + 1];
        const a = hi(p.P), b = lo(p.P);
        top += `${i ? 'L' : 'M'}${x},${Y(a)} `;
        if (next) top += `L${X(next.t)},${Y(a)} `;
        bot.unshift(next ? `L${X(next.t)},${Y(b)} L${x},${Y(b)}` : `L${x},${Y(b)}`);
      });
      return `${top}${bot.join(' ')} Z`;
    };
    const parts = [];
    parts.push(`<g class="grid">${[0, 0.5, 1].map((v) => `<line x1="${padL}" x2="${W - padR}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${padL - 4}" y="${Y(v) + 3}">${v * 100}%</text>`).join('')}</g>`);
    parts.push(`<path d="${band((P) => 0, (P) => P[0])}" fill="var(--c-let)" class="area"/>`);
    parts.push(`<path d="${band((P) => P[0], (P) => P[0] + P[1])}" fill="var(--c-steady)" class="area"/>`);
    parts.push(`<path d="${band((P) => P[0] + P[1], (P) => 1)}" fill="var(--c-keep)" class="area"/>`);
    for (const m of marks) parts.push(`<g class="mark"><line x1="${X(m.t)}" x2="${X(m.t)}" y1="${padT}" y2="${H - padB}"/><text x="${X(m.t) + 3}" y="${H - 6}">b${m.level}</text></g>`);
    if (hoverX != null) parts.push(`<line class="cross" x1="${hoverX}" x2="${hoverX}" y1="${padT}" y2="${H - padB}"/>`);
    tsvg.innerHTML = parts.join('');
    tsvg._X = X; tsvg._tMax = tMax; tsvg._pad = [padL, padR];
  }
  trend.addEventListener('pointermove', (ev) => {
    const r = trend.getBoundingClientRect();
    const x = ev.clientX - r.left;
    const [padL, padR] = tsvg._pad || [30, 10];
    const t = ((x - padL) / (r.width - padL - padR)) * (tsvg._tMax || 30);
    if (t < 0) { tip.hidden = true; hoverX = null; drawTrend(); return; }
    let p = trail[0];
    for (const q of trail) if (q.t <= t) p = q;
    hoverX = x;
    drawTrend();
    tip.hidden = false;
    tip.innerHTML = '';
    tip.append(el('div', 'tt', `${t.toFixed(1)} s${p.o ? ` · after: ${p.o.text}` : ' · the prior'}`));
    NODES.persistence.states.slice().reverse().forEach((s, k) => {
      const i = 2 - k;
      const row = el('div', 'tr');
      const sw = el('i'); sw.style.background = CLAIM_COLOURS[i];
      row.append(sw, el('b', null, pct(p.P[i])), el('span', null, s));
      tip.append(row);
    });
    tip.style.left = `${Math.min(r.width - 210, Math.max(0, x + 12))}px`;
  });
  trend.addEventListener('pointerleave', () => { tip.hidden = true; hoverX = null; drawTrend(); });
  new ResizeObserver(() => drawTrend()).observe(trend);

  // ---- events -------------------------------------------------------------------------------
  const lines = [];
  function event(e) {
    if (e.type === 'level_start') { marks.push({ t: e.t / 1000, level: e.level }); }
    const { type, t, v, level, attempt, blocks, decor, left, ...rest } = e;
    if (rest.path) rest.path = `[${rest.path.length} cells]`;
    if (rest.wall) rest.wall = `[${rest.wall.join(',')}]`;
    const payload = Object.entries(rest).map(([k, x]) => `${k}: ${x}`).join(', ');
    lines.push(`${(t / 1000).toFixed(1).padStart(6)}s  ${type.padEnd(14)} ${payload}${left != null ? `  · ${Math.ceil(left / 1000)}s left` : ''}`);
    if (lines.length > 160) lines.shift();
    log.textContent = lines.join('\n');
    log.scrollTop = log.scrollHeight;
    if (e.type === 'level_start' && e.level === 4) b4Live.textContent = 'on it now: 0 walls';
    if (e.type === 'wave_sent' && e.level === 4) b4Live.textContent = `on it now: ${e.attempt} wall${e.attempt === 1 ? '' : 's'}`;
  }

  function tick(text, t) {
    status.textContent = text;
    if (t != null) { lastT = t; }
  }
  setInterval(() => drawTrend(), 1000);

  function gate(g) {
    gateLine.textContent = g.open ? 'Gate: open' : `Gate: closed (${g.reasons.join('; ')})`;
    gateLine.className = `gate-line ${g.open ? 'open' : 'closed'}`;
  }

  // ---- the outcome --------------------------------------------------------------------------
  function outcome(r, extra) {
    outCard.hidden = false;
    outCard.innerHTML = '';
    outCard.append(cardHead('The outcome of the test', 'What the card says, how sure, and the checks behind it. This feeds Thomas\'s coaching only, never roles or companies.'));
    const top = el('div', 'out-top');
    const verdict = el('div', 'verdict');
    verdict.append(el('div', 'k', r.open ? 'Reading' : 'No reading'));
    verdict.append(el('div', 'v', r.open ? r.label : 'the gate is closed'));
    verdict.append(el('div', 'g', r.guess));
    top.append(verdict);
    const nums = el('div', 'nums');
    const stat = (k, v, s) => { const d = el('div', 'stat'); d.append(el('b', null, v), el('span', null, k)); if (s) d.append(el('em', null, s)); nums.append(d); };
    NODES.persistence.states.forEach((s, i) => stat(s, pct(r.P[i])));
    stat('how sure', r.confidence.label, `${r.confidence.decisions} retry decision${r.confidence.decisions === 1 ? '' : 's'}${r.confidence.b4 ? ' + beach 4' : ''}`);
    stat('position', `${r.axis.mean >= 0 ? '+' : '−'}${Math.abs(r.axis.mean).toFixed(2)}`, `± ${r.axis.sd.toFixed(2)} on −1 … +1`);
    stat('Tracking', pct(r.post.prediction), 'predicted: acts again within 3 days');
    top.append(nums);
    outCard.append(top);

    const checks = el('div', 'checks');
    const check = (ok, title, text) => { const c = el('div', `check ${ok === true ? 'ok' : ok === false ? 'bad' : 'na'}`); c.append(el('span', 'mk', ok === true ? '✓' : ok === false ? '!' : '·'), el('b', null, title), el('p', null, text)); checks.append(c); };
    check(r.open, 'The gate', r.open ? 'Placed a block on beach 1 and sent waves: there is something to read.' : `Closed: ${r.gateReasons.join('; ')}. The card says so plainly.`);
    check(true, 'The solver', `Beach 4 has no wall of 8 that holds. Smallest wall: ${extra.solver.map((s) => `b${s.id} ${s.min === Infinity ? '9' : s.min}`).join(' · ')}.`);
    check(r.agreement.enough ? r.agreement.agree : null, 'Built-in agreement', r.agreement.text);
    check(r.gap ? false : (extra.said ? true : null), 'Said and did', r.gap ? r.gap.line : extra.said ? 'What they said and what they did point the same way.' : 'Nothing said in the chat to compare with.');
    check(r.confidence.band > 0 ? true : null, 'Enough evidence', `${r.confidence.n} weighted observations of the claim (aim: 10 to 15). ${r.confidence.label}.`);
    const late = extra.observations.filter((o) => o.kind === 'late').length;
    const idle = extra.observations.filter((o) => o.kind === 'idle').length;
    check(null, 'Not counted', `${late} late failure${late === 1 ? '' : 's'} (under 6 s left), ${idle} idle stretch${idle === 1 ? '' : 'es'}: logged, never read as persistence.`);
    outCard.append(checks);

    const most = r.trail.filter((s) => Math.abs(s.moved) > 0.005).sort((a, b) => Math.abs(b.moved) - Math.abs(a.moved)).slice(0, 4);
    if (most.length) {
      const mv = el('div', 'movers');
      mv.append(el('h4', null, 'What moved it most'));
      for (const s of most) { const row = el('div', 'evrow'); row.append(el('span', `moved ${s.moved > 0 ? 'up' : 'down'}`, `${s.moved > 0 ? '+' : '−'}${Math.abs(s.moved).toFixed(2)}`), el('span', 'evtext', s.o.text)); mv.append(row); }
      outCard.append(mv);
    }
    outCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return { observe, event, tick, gate, outcome, said: (text) => { saidVal.textContent = text; } };
}
