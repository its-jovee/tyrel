// The shell around the beach: Thomas before, the game, the result, Thomas
// after. Everything measured lives in sim.js and scoring.js; this file only
// shows it.
//
// start(variant, options) mounts one game into a root element. The A and B
// pages mount it into the body; the lab mounts it into its left phone and
// listens to the same sim.
//
// URL options (A and B pages):
//   ?bot=keep|steady|letgo|redirect|confused|...   a scripted player takes over
//   ?speed=4            fast-forward (bots)
//   ?src=whatsapp       recorded as the session's source

import { makeConfig } from './config.js';
import { createSim } from './sim.js';
import { createRenderer } from './render.js';
import { drawCharacters } from './characters.js';
import { attachInput } from './input.js';
import { createAudio } from './audio.js';
import { BOTS, createBot } from './bots.js';
import { extractEvidence, score } from './scoring.js';
import { WEIGHTS } from './weights.js';
import {
  CHAT, HUD, INTRO, LEVEL_NAMES, RESULT,
  followUp, headline, howLine, leanWords, momentSentence, observationLabel,
} from './copy.js';

const TEMPLATE = `
  <canvas class="beach" aria-label="A beach seen from the side. Hold the sand to scoop it, drag, and let go to pour."></canvas>
  <div class="toast" role="status"></div>
  <div class="bar">
    <button class="sit" type="button"></button>
    <button class="sound" type="button" aria-label="Sound on or off">♪</button>
    <button class="help" type="button" aria-label="Help">?</button>
  </div>
  <section class="screen-intro"><div class="card">
    <h1 class="goal"></h1><div class="how"></div><button class="primary start" type="button"></button>
  </div></section>
  <section class="help-sheet" hidden><div class="card">
    <h2 class="goal"></h2><ul></ul><button class="primary help-close" type="button"></button>
  </div></section>
  <section class="screen-chat">
    <header><span class="avatar">T</span><div><b></b><small></small></div></header>
    <div class="log"></div>
    <div class="choices"></div>
  </section>
  <section class="screen-result"></section>`;

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
};

export function sessionExport(sim) {
  return {
    session_id: sim.events[0]?.session_id,
    game_version: sim.cfg.game_version,
    script_id: sim.cfg.script_id,
    variant: sim.cfg.variant,
    exported_at: new Date().toISOString(),
    reading: score(extractEvidence(sim.events, WEIGHTS, sim.cfg.gate)),
    events: sim.events,
  };
}

export function download(name, obj) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function start(variant, options = {}) {
  const params = new URLSearchParams(location.search);
  const cfg = makeConfig(variant);
  const botParam = options.bot ?? params.get('bot');
  const botName = BOTS[botParam] ? botParam : null;
  const speed = Math.max(1, Math.min(20, Number(options.speed ?? params.get('speed')) || 1));
  const skipChat = options.skipChat ?? !!botName;
  const sessionId = botName
    ? `bot-${botName}`
    : (crypto.randomUUID ? crypto.randomUUID() : `s-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  const phone = options.root || (() => {
    const m = document.createElement('main');
    m.id = 'phone';
    document.body.prepend(m);
    return m;
  })();
  phone.classList.add('phone');
  phone.innerHTML = TEMPLATE;
  const $ = (q) => phone.querySelector(q);
  const show = (screen) => { phone.dataset.screen = screen; };

  const sim = createSim(cfg, { sessionId });
  const s = sim.state;
  const world = sim.world;
  const renderer = createRenderer($('.beach'), world, {
    over: (ctx, api, now) => drawCharacters(ctx, api, sim, now),
    flagPulse: () => world.flag.state === 'lying' && s.phase === 'round',
  });
  const audio = createAudio();
  const bot = botName ? createBot(botName) : null;

  let said = null;
  let reaction = null;
  let ended = false;
  let snapshot = null;
  let stopped = false;

  // ---- the loop -------------------------------------------------------------

  let last = performance.now();
  let acc = 0;
  let seen = { setback: null, phase: 'pre' };
  let wasFilling = false;

  function frame(now) {
    if (stopped) return;
    acc += Math.min(now - last, 250) * speed;
    last = now;
    while (acc >= cfg.tickMs) {
      if (bot) bot.act(sim);
      sim.step(cfg.tickMs);
      acc -= cfg.tickMs;
      moments();
    }
    const filling = s.phase === 'round' && [...world.pointers.values()].some((p) => p.mode === 'scoop') && world.held() < world.H.handful;
    if (filling !== wasFilling) { audio.scoop(filling, world.hand.wet > world.hand.dry); wasFilling = filling; }
    const dusk = s.phase === 'sunset' ? Math.min(1, s.sunsetT / cfg.sunsetMs) : s.phase === 'post' ? 1 : 0;
    renderer.draw(now, { day: sim.dayProgress(), dusk, sitting: s.sitting });
    hud();
    if (options.onFrame) options.onFrame(now);
    requestAnimationFrame(frame);
  }

  // Sounds and captions for what the script does.
  function moments() {
    if (s.setback && s.setback !== seen.setback) {
      const type = s.setback.type;
      toast(HUD.setback[type], cfg.setbacks[s.setback.index].ms - 600, type === 'sea' ? 300 : 1300);
      if (type === 'sea') audio.wave(true);
      else setTimeout(() => audio.thump(), 1300 / speed);
      if (navigator.vibrate) setTimeout(() => navigator.vibrate(type === 'sea' ? [30, 60, 30] : 40), 1300 / speed);
    }
    if (s.phase === 'sunset' && seen.phase !== 'sunset') { toast(HUD.sunset, cfg.sunsetMs); audio.sunset(); }
    seen = { setback: s.setback, phase: s.phase };
  }

  let toastTimers = [];
  function toast(text, ms, delay = 0) {
    toastTimers.forEach(clearTimeout);
    const t = $('.toast');
    toastTimers = [
      setTimeout(() => { t.textContent = text; t.classList.add('on'); }, delay / speed),
      setTimeout(() => t.classList.remove('on'), (delay + ms) / speed),
    ];
  }

  function hud() {
    const playing = s.phase === 'round';
    $('.bar').classList.toggle('locked', !playing);
    const sit = $('.sit');
    const label = s.sitting ? HUD.sitting : HUD.sit;
    if (sit.textContent !== label) sit.textContent = label;
    sit.classList.toggle('sitting', s.sitting);
  }

  // ---- feedback for each gesture ------------------------------------------------

  let flagHints = 0;
  sim.on((ev) => {
    const d = ev.data;
    switch (ev.type) {
      case 'pour':
        if (d.kind !== 'dropped') audio.pour((d.cells / world.H.pourPerTick) * cfg.tickMs, d.wet > d.cells / 2);
        break;
      case 'pat':
        audio.pat(); renderer.ripple(d.x, d.y, 'rgba(255,248,230,0.9)', 0.8);
        if (navigator.vibrate) navigator.vibrate(12);
        break;
      case 'pinch':
        audio.squeeze(); renderer.ripple(d.x, d.y, 'rgba(255,248,230,0.9)', 1.3);
        if (navigator.vibrate) navigator.vibrate(25);
        break;
      case 'push': audio.push(); break;
      case 'item_picked': audio.pick(); break;
      case 'item_placed': if (!d.forced) audio.place(); break;
      case 'flag_planted':
        if (d.forced) break;
        if (d.stands) { audio.flag(); if (navigator.vibrate) navigator.vibrate(18); break; }
        audio.flagFall();
        // Say why, the first few times: the rule is physical but not obvious.
        if (flagHints < 3 && s.phase === 'round') {
          flagHints++;
          toast(d.reason === 'theirs' ? HUD.flagTheirs : d.reason === 'water' ? HUD.flagWater : HUD.flagTooLow, 2200);
        }
        break;
      case 'flag_fell': if (!s.setback) audio.flagFall(); break;
      case 'dead_tap': audio.dead(); renderer.ripple(d.x, d.y, 'rgba(255,255,255,0.6)', 0.6); break;
      default:
    }
  });

  // ---- input ----------------------------------------------------------------

  attachInput($('.beach'), renderer, (kind, id, x, y) => {
    if (phone.dataset.screen !== 'play' || bot) return;
    audio.unlock();
    sim.pointer(kind, id, x, y);
  });

  $('.sit').onclick = () => (s.sitting ? sim.stand() : sim.sit());
  $('.sound').onclick = (e) => e.currentTarget.classList.toggle('off', !audio.toggle());
  $('.help').onclick = () => { sim.emit('help_opened', {}); $('.help-sheet').hidden = false; };
  $('.help-close').onclick = () => { $('.help-sheet').hidden = true; };

  // ---- Thomas, before -------------------------------------------------------------

  const log = $('.log');
  const choicesBox = $('.choices');
  $('.screen-chat header b').textContent = CHAT.header;
  $('.screen-chat header small').textContent = CHAT.sub;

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
  function choose(opts) {
    return new Promise((resolve) => {
      choicesBox.replaceChildren(...opts.map((o) => {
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

  // ---- the beach ------------------------------------------------------------------

  function intro() {
    phone.querySelectorAll('.goal').forEach((n) => { n.textContent = cfg.goalLine; });
    $('.screen-intro .how').replaceChildren(...INTRO.how.map((t) => { const p = el('p'); p.innerHTML = t; return p; }));
    $('.start').textContent = INTRO.start;
    $('.help-sheet ul').replaceChildren(...HUD.help.map((t) => el('li', null, t)));
    $('.help-close').textContent = HUD.helpClose;
    show('intro');
    renderer.resize();
    sim.emit('intro_shown', { goal_line: cfg.goalLine });
    const begin = () => { audio.unlock(); sim.begin(); show('play'); };
    $('.start').onclick = begin;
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

  // ---- the result -------------------------------------------------------------------

  function result() {
    const reading = score(extractEvidence(sim.events, WEIGHTS, cfg.gate));
    const ok = reading.status === 'ok';
    sim.emit('result_shown', { level: ok ? reading.level : 'not_enough', confidence: ok ? reading.confidence : null });

    const root = $('.screen-result');
    root.replaceChildren();
    const add = (node) => { root.append(node); return node; };

    const fig = add(el('figure', 'snapshot'));
    fig.append(Object.assign(el('img'), { src: snapshot, alt: '' }));
    fig.append(el('figcaption', null, world.flag.state === 'standing' ? RESULT.snapshotFlagUp : RESULT.snapshotFlagDown));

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

  // The numbers behind each line are in the lab now, not here (initial
  // README, "what I would cut"): the result keeps the plain-language lines.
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
      list.append(li);
    }
    d.append(list);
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

  // ---- Thomas, after ------------------------------------------------------------------

  async function after(reading) {
    sim.emit('thomas_followup_opened', {});
    show('chat');
    choicesBox.replaceChildren();
    for (const line of followUp(reading, said, reaction)) await thomas(line, 900);
    save();
    for (;;) {
      const pick = await choose(['Play again', 'Save my session']);
      if (pick === 'Play again') { location.reload(); return; }
      download(`beach-${cfg.variant}-${sessionId}.json`, sessionExport(sim));
    }
  }

  // ---- go ---------------------------------------------------------------------------

  renderer.resize();
  sim.emit('session_start', {
    source: params.get('src') || (botName ? `bot:${botName}` : options.source || 'direct'),
    device: { w: innerWidth, h: innerHeight, dpr: devicePixelRatio || 1, touch: 'ontouchstart' in window },
  });
  requestAnimationFrame(frame);
  if (skipChat) intro();
  else chat();

  window.__beach = { sim, cfg };
  return {
    sim, cfg, renderer,
    stop: () => { stopped = true; audio.scoop(false); },
  };
}
