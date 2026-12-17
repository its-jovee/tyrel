// The shell around the beach: Thomas before, the game, the result, Thomas after.
// Everything measured lives in sim.js and scoring.js; this file only shows it.
//
// URL options:
//   ?debug=1            live event stream and reading, JSON export
//   ?bot=keep|steady|letgo|redirect|confused   a scripted player takes over
//   ?speed=4            fast-forward (bots and debugging)
//   ?src=whatsapp       recorded as the session's source

import { makeConfig } from './config.js';
import { createSim } from './sim.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { BOTS, createBot } from './bots.js';
import { extractEvidence, score } from './scoring.js';
import { WEIGHTS } from './weights.js';
import { createDebug, download, sessionExport } from './debug.js';
import {
  CHAT, HUD, INTRO, LEVEL_NAMES, RESULT,
  followUp, headline, howLine, leanWords, momentSentence, observationLabel,
} from './copy.js';

const TEMPLATE = `
<main id="phone" data-screen="chat">
  <canvas id="beach" aria-label="A beach. Tap the sand to build."></canvas>
  <div id="toast" role="status"></div>
  <div id="carry"></div>
  <div id="bar">
    <button id="sit" type="button"></button>
    <button id="sound" type="button" aria-label="Sound on or off">♪</button>
    <button id="help" type="button" aria-label="Help">?</button>
  </div>
  <section id="intro"><div class="card">
    <h1 class="goal"></h1><div class="how"></div><button class="primary" id="start" type="button"></button>
  </div></section>
  <section id="helpSheet" hidden><div class="card">
    <h2 class="goal"></h2><ul></ul><button class="primary" id="helpClose" type="button"></button>
  </div></section>
  <section id="chat">
    <header><span class="avatar">T</span><div><b></b><small></small></div></header>
    <div class="log"></div>
    <div class="choices"></div>
  </section>
  <section id="result"></section>
  <aside id="debug" hidden></aside>
</main>`;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

export function start(variant) {
  const params = new URLSearchParams(location.search);
  const cfg = makeConfig(variant);
  const botName = BOTS[params.get('bot')] ? params.get('bot') : null;
  const debugOn = params.get('debug') === '1';
  const speed = Math.max(1, Math.min(20, Number(params.get('speed')) || 1));
  const sessionId = botName
    ? `bot-${botName}`
    : (crypto.randomUUID ? crypto.randomUUID() : `s-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  document.body.insertAdjacentHTML('afterbegin', TEMPLATE);
  const $ = (q) => document.querySelector(q);
  const phone = $('#phone');
  const show = (screen) => { phone.dataset.screen = screen; };

  const sim = createSim(cfg, { sessionId });
  const renderer = createRenderer($('#beach'), sim);
  const audio = createAudio();
  const bot = botName ? createBot(botName) : null;
  const debug = debugOn ? createDebug($('#debug'), sim) : null;
  if (debugOn) $('#debug').hidden = false;
  const s = sim.state;

  let said = null;
  let reaction = null;
  let ended = false;
  let snapshot = null;

  // ---- the loop -------------------------------------------------------------

  let last = performance.now();
  let acc = 0;
  let seen = { setback: null, wave: null, phase: 'pre' };

  function frame(now) {
    acc += Math.min(now - last, 250) * speed;
    last = now;
    while (acc >= cfg.tickMs) {
      if (bot) bot.act(sim);
      sim.step(cfg.tickMs);
      acc -= cfg.tickMs;
      moments();
    }
    renderer.draw(now);
    hud();
    if (debug) debug.update();
    requestAnimationFrame(frame);
  }

  // Sounds and captions for things the script does.
  function moments() {
    if (s.setback && s.setback !== seen.setback) {
      const type = s.setback.type;
      toast(HUD.setback[type], cfg.setbacks[s.setback.index].ms - 600, type === 'sea' ? 300 : 1300);
      if (type === 'sea') audio.wave(true);
      else setTimeout(() => audio.thump(), 1300 / speed);
      if (navigator.vibrate) setTimeout(() => navigator.vibrate(type === 'sea' ? [30, 60, 30] : 40), 1300 / speed);
    }
    if (s.wave && s.wave !== seen.wave) audio.wave(false);
    if (s.phase === 'sunset' && seen.phase !== 'sunset') { toast(HUD.sunset, cfg.sunsetMs); audio.sunset(); }
    seen = { setback: s.setback, wave: s.wave, phase: s.phase };
  }

  let toastTimers = [];
  function toast(text, ms, delay = 0) {
    toastTimers.forEach(clearTimeout);
    const t = $('#toast');
    toastTimers = [
      setTimeout(() => { t.textContent = text; t.classList.add('on'); }, delay / speed),
      setTimeout(() => t.classList.remove('on'), (delay + ms) / speed),
    ];
  }

  function hud() {
    const playing = s.phase === 'round';
    $('#bar').classList.toggle('locked', !playing);
    $('#sit').textContent = s.sitting ? HUD.sitting : HUD.sit;
    $('#sit').classList.toggle('sitting', s.sitting);
    const carry = $('#carry');
    const text = !s.held ? '' : s.held === 'flag' ? HUD.carryingFlag : HUD.carryingItem(s.items.find((it) => it.id === s.held).kind);
    if (carry.textContent !== text) carry.textContent = text;
    carry.classList.toggle('on', !!s.held && playing);
  }

  // ---- input ----------------------------------------------------------------

  $('#beach').addEventListener('pointerdown', (e) => {
    if (phone.dataset.screen !== 'play' || bot) return;
    e.preventDefault();
    audio.unlock();
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    feedback(sim.tap(x, y), x, y);
  });

  function feedback(result, x, y) {
    if (result === 'sand') {
      audio.sand(sim.events[sim.events.length - 1].data.height_after);
      renderer.puff(x, y);
      if (navigator.vibrate) navigator.vibrate(8);
    } else if (result === 'flag') { audio.flag(); renderer.puff(x, y); if (navigator.vibrate) navigator.vibrate(18); }
    else if (result === 'pick') audio.pick();
    else if (result === 'decoration') audio.place();
    else if (result === 'dead') { audio.dead(); renderer.ripple(x, y); }
  }

  $('#sit').onclick = () => (s.sitting ? sim.stand() : sim.sit());
  $('#sound').onclick = (e) => e.currentTarget.classList.toggle('off', !audio.toggle());
  $('#help').onclick = () => { sim.emit('help_opened', {}); $('#helpSheet').hidden = false; };
  $('#helpClose').onclick = () => { $('#helpSheet').hidden = true; };

  // ---- Thomas, before ---------------------------------------------------------

  const log = $('#chat .log');
  const choicesBox = $('#chat .choices');
  $('#chat header b').textContent = CHAT.header;
  $('#chat header small').textContent = CHAT.sub;

  function bubble(who, text) {
    const b = el('div', `bubble ${who}`, text);
    log.append(b);
    log.scrollTop = log.scrollHeight;
    return b;
  }
  async function thomas(text, ms = 800) {
    const b = bubble('thomas typing', '···');
    await wait(ms / speed);
    b.className = 'bubble thomas';
    b.textContent = text;
    log.scrollTop = log.scrollHeight;
    await wait(250 / speed);
  }
  function choose(options) {
    return new Promise((resolve) => {
      choicesBox.replaceChildren(...options.map((o) => {
        const btn = el('button', 'chip', o);
        btn.type = 'button';
        btn.onclick = () => { choicesBox.replaceChildren(); bubble('me', o); resolve(o); };
        return btn;
      }));
      log.scrollTop = log.scrollHeight;
    });
  }

  async function chat() {
    show('chat');
    log.append(el('div', 'stamp', CHAT.earlier));
    bubble('me', CHAT.userRecap);
    await thomas(CHAT.thanks, 700);
    await thomas(CHAT.question, 1000);
    said = await choose(CHAT.answers);
    sim.emit('self_report', { answer: said });
    await thomas(CHAT.noted, 900);
    await thomas(CHAT.invite, 1200);
    if ((await choose([CHAT.accept, CHAT.decline])) === CHAT.decline) {
      sim.emit('session_end', { completed: false, quit_at: 'invite' });
      await thomas(CHAT.declined, 700);
      await choose([CHAT.changedMind]);
      location.reload();
      return;
    }
    intro();
  }

  // ---- the beach --------------------------------------------------------------

  function intro() {
    document.querySelectorAll('.goal').forEach((n) => { n.textContent = cfg.goalLine; });
    $('#intro .how').replaceChildren(...INTRO.how.map((t) => el('p', null, t)));
    $('#start').textContent = INTRO.start;
    $('#helpSheet ul').replaceChildren(...HUD.help.map((t) => el('li', null, t)));
    $('#helpClose').textContent = HUD.helpClose;
    show('intro');
    renderer.resize();
    sim.emit('intro_shown', { goal_line: cfg.goalLine });
    const begin = () => { audio.unlock(); sim.begin(); show('play'); };
    $('#start').onclick = begin;
    if (bot) setTimeout(begin, 900 / speed);
  }

  sim.on((ev) => {
    if (ev.type !== 'session_end') return;
    ended = true;
    save();
    if (!ev.data.completed) return;
    requestAnimationFrame(() => {
      snapshot = renderer.snapshot();
      setTimeout(result, 900 / speed);
    });
  });

  function save() {
    try { localStorage.setItem('tynel-beach-last-session', JSON.stringify(sessionExport(sim))); } catch { /* private mode */ }
  }
  window.addEventListener('pagehide', () => {
    if (!ended && s.phase !== 'post') {
      sim.emit('session_end', { completed: false, quit_at: s.phase === 'pre' ? phone.dataset.screen : `round_${s.round}` });
    }
    save();
  });
  window.addEventListener('resize', () => renderer.resize());

  // ---- the result ---------------------------------------------------------------

  function result() {
    const reading = score(extractEvidence(sim.events, WEIGHTS, cfg.gate));
    const ok = reading.status === 'ok';
    sim.emit('result_shown', { level: ok ? reading.level : 'not_enough', confidence: ok ? reading.confidence : null });

    const root = $('#result');
    root.replaceChildren();
    const add = (node) => { root.append(node); return node; };

    const fig = add(el('figure', 'snapshot'));
    fig.append(Object.assign(el('img'), { src: snapshot, alt: '' }));
    fig.append(el('figcaption', null, s.flag.state === 'planted' ? RESULT.snapshotFlagUp : RESULT.snapshotFlagDown));

    add(el('p', 'reveal', RESULT.reveal));
    add(el('p', 'admission', RESULT.admission));

    if (!ok) {
      const c = RESULT.notEnough[reading.reason];
      add(el('h2', null, c.title));
      add(el('p', null, c.body));
    } else {
      add(el('h2', null, RESULT.momentsTitle));
      reading.evidence.setbacks.forEach((sb, i) => add(momentCard(sb, i)));
      add(axis(reading));
      add(reactions());
    }

    const back = add(el('button', 'primary', RESULT.back));
    back.type = 'button';
    back.onclick = () => after(reading);
    show('result');
    root.scrollTop = 0;
    save();
  }

  function momentCard(sb, i) {
    const card = el('article', `moment ${sb.status}`);
    card.append(el('h3', null, RESULT.momentTitles[sb.type]));
    card.append(el('p', null, momentSentence(sb)));
    if (sb.status !== 'observed') return card;
    const d = el('details');
    d.append(el('summary', null, RESULT.showWork));
    const list = el('ul');
    for (const o of sb.observations) {
      const li = el('li');
      li.append(el('span', null, observationLabel(o)), el('em', null, leanWords(o.likelihood)));
      li.append(el('code', null, o.likelihood.map((p) => p.toFixed(2)).join(' · ')));
      list.append(li);
    }
    d.append(list);
    const why = {
      sea: 'It was the first surprise of the game, so it counts a little less.',
      accident: 'The cleanest of the three moments.',
      neighbour: 'It came last and involves someone else, so it counts least.',
    }[sb.type];
    d.append(el('p', 'small', `Numbers are let go · steady · keep going. Counted at ×${sb.exponent} of full weight: what I see in one moment overlaps, and three moments are not independent. ${why}${sb.cost === 'small' ? ' It took little from you, so it counts less again.' : ''}`));
    d.addEventListener('toggle', () => { if (d.open) sim.emit('moments_expanded', { index: i, type: sb.type }); });
    card.append(d);
    return card;
  }

  function axis(reading) {
    const box = el('section', 'axis');
    box.append(el('h2', null, RESULT.axisTitle));
    box.append(el('p', 'headline', headline(reading)));
    box.append(el('p', 'how', howLine(reading)));
    const pct = (v) => 50 + Math.max(-1, Math.min(1, v)) * 44;
    const track = el('div', 'track');
    const band = el('div', 'band');
    band.style.left = `${pct(reading.position - reading.band)}%`;
    band.style.width = `${pct(reading.position + reading.band) - pct(reading.position - reading.band)}%`;
    const dot = el('div', 'dot');
    dot.style.left = `${pct(reading.position)}%`;
    track.append(band, dot);
    const ends = el('div', 'ends');
    ends.append(el('span', null, RESULT.axisLeft), el('span', null, RESULT.axisRight));
    box.append(track, ends, el('p', 'small', RESULT.axisNote));
    const d = el('details');
    d.append(el('summary', null, 'The numbers'));
    d.append(el('p', 'small', `Started at ${WEIGHTS.prior.map((p) => `${Math.round(p * 100)}%`).join(' · ')}. After ${reading.observed_setbacks} of 3 moments: ${reading.levels.map((l, i) => `${LEVEL_NAMES[l]} ${Math.round(reading.posterior[i] * 100)}%`).join(' · ')}.`));
    box.append(d);
    return box;
  }

  function reactions() {
    const box = el('section', 'reaction');
    box.append(el('h2', null, RESULT.reactionTitle));
    const row = el('div', 'row');
    for (const [value, label] of RESULT.reactions) {
      const b = el('button', 'chip', label);
      b.type = 'button';
      b.onclick = () => {
        if (reaction) return;
        reaction = value;
        sim.emit('result_reaction', { sounds_like_me: value });
        b.classList.add('chosen');
        row.classList.add('done');
        save();
      };
      row.append(b);
    }
    box.append(row);
    return box;
  }

  // ---- Thomas, after ------------------------------------------------------------

  async function after(reading) {
    sim.emit('thomas_followup_opened', {});
    show('chat');
    choicesBox.replaceChildren();
    for (const line of followUp(reading, said, reaction)) await thomas(line, 900);
    save();
    const options = ['Play again'].concat(debugOn ? ['Export session'] : []);
    for (;;) {
      const pick = await choose(options);
      if (pick === 'Play again') { location.reload(); return; }
      download(`beach-${cfg.variant}-${sessionId}.json`, sessionExport(sim));
    }
  }

  // ---- go ---------------------------------------------------------------------

  renderer.resize();
  sim.emit('session_start', {
    source: params.get('src') || (botName ? `bot:${botName}` : 'direct'),
    device: { w: innerWidth, h: innerHeight, dpr: devicePixelRatio || 1, touch: 'ontouchstart' in window },
  });
  requestAnimationFrame(frame);
  if (bot) intro();
  else chat();

  if (debugOn) window.__beach = { sim, cfg };
}
