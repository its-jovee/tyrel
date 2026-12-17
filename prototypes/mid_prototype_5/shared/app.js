// The page: Thomas's offer in the chat, the head switching on, five
// beaches, Thomas's second guess, and the lab beside it all. Glue only: the
// rules are in game.js, the reading in evidence.js, bayes.js and reading.js.
//
// URL options:
//   ?bot=keep|steady|let_go|skip_all|solver   a bot plays (speed 3 unless ?speed=)
//   ?lab=0                                    the player's view only
//   ?skipintro=1                              straight to the head
//   ?pixel=2                                  CSS pixels per rendered pixel

import { createGame, INTRO_MS } from './game.js';
import { createEvidence } from './evidence.js';
import { makeReading } from './reading.js';
import { createView } from './view3d.js';
import { createHead } from './head.js';
import { createLab } from './lab.js';
import { createAudio } from './audio.js';
import { BOTS, createBrain } from './bots.js';
import { DECOR, LEVELS, BUDGET, HOURGLASS_MS } from './levels.js';
import { HEAD, QUEST, WHY, OFFER, SAID_Q, SAID_OPTIONS, CARD } from './copy.js';
import { smallestWall } from './solver.js';
import { parseBeach, flood } from './water.js';
import { ICONS } from './icons.js';

const $ = (s) => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function startApp() {
  const q = new URLSearchParams(location.search);
  const botName = BOTS[q.get('bot')] ? q.get('bot') : null;
  const speed = Number(q.get('speed')) || (botName ? 3 : 1);
  const labOn = q.get('lab') !== '0';
  const pixel = Number(q.get('pixel')) || 2;
  document.body.classList.toggle('no-lab', !labOn);

  const audio = createAudio();
  const view = createView($('#beach'), { pixel });
  const game = createGame({ source: q.get('source') || 'after_guess', device: matchMedia('(pointer: coarse)').matches ? 'phone' : 'desktop' });
  const evidence = createEvidence();
  const solver = LEVELS.map((l) => ({ id: l.id, min: smallestWall(parseBeach(l.rows), l.reach, 8).min }));

  // ---- the clock: game time runs at the bot's speed ---------------------------------
  let gameNow = 0, lastReal = performance.now();
  const clock = () => { const r = performance.now(); gameNow += (r - lastReal) * speed; lastReal = r; return gameNow; };

  // ---- the lab -----------------------------------------------------------------------
  const here = (extra) => { const u = new URL(location.href); u.search = ''; for (const [k, v] of Object.entries(extra)) u.searchParams.set(k, v); return u.toString(); };
  const botLinks = Object.entries(BOTS).map(([k, b]) => ({ label: b.label, href: here({ bot: k, speed: 4 }), active: k === botName }));
  botLinks.youHref = here({});
  const lab = labOn ? createLab($('#lab'), { bots: botLinks, onDownload: download }) : null;

  // ---- the head ----------------------------------------------------------------------
  let head = null;
  try { head = await createHead($('#head'), '../assets/tynel-head.glb'); } catch (err) { console.warn('head', err); }
  const bubble = $('#bubble');
  let typing = null;
  let bubbleKey = null;
  function say(key, { onTap } = {}) {
    const line = typeof key === 'string' ? HEAD[key] : key;
    bubbleKey = typeof key === 'string' ? key : null;
    if (head) { head.setEmote(line.emote); head.react(performance.now()); }
    bubble.hidden = false;
    bubble.classList.remove('in'); void bubble.offsetWidth; bubble.classList.add('in');
    const txt = bubble.querySelector('.txt');
    const cta = bubble.querySelector('.cta');
    cta.hidden = !line.cta;
    cta.textContent = line.cta || '';
    cta.onclick = onTap || null;
    clearInterval(typing);
    let n = 0;
    txt.textContent = '';
    const full = line.text;
    bubble.dataset.line = full;
    if (head) head.talk(performance.now(), full.length * 32 + 200);
    typing = setInterval(() => {
      n += 1;
      txt.textContent = full.slice(0, n);
      if (n % 2 === 0 && full[n] !== ' ') audio.blip();
      if (n >= full.length) clearInterval(typing);
    }, 30);
    clearTimeout(bubble._hide);
    if (!line.wait && !line.cta) bubble._hide = setTimeout(() => hush(), 3800 + full.length * 25);
  }
  function hush(key) {
    if (key && bubbleKey !== key) return;
    bubble.hidden = true;
    bubbleKey = null;
  }
  const emote = (name) => { if (head) { head.setEmote(name); head.react(performance.now()); } };

  // ---- the hand that points ----------------------------------------------------------
  const hand = $('#hand');
  let handAt = null; // { cell } or { el }
  const point = (target) => { handAt = target; hand.hidden = !target; };

  // ---- HUD pieces --------------------------------------------------------------------
  const rail = $('#rail');
  const slots = LEVELS.map((l) => { const s = el('div', 'slot'); s.append(el('span', 'n', String(l.id))); rail.append(s); return s; });
  const questEl = $('#quest');
  const questItems = QUEST.map((qi) => { const d = el('div', 'qi'); d.append(el('i'), el('span', null, qi.text)); questEl.querySelector('.items').append(d); return { ...qi, el: d, done: false }; });
  const questLine = questEl.querySelector('.count');
  function questDone(key) {
    const it = questItems.find((x) => x.key === key);
    if (!it || it.done) return;
    it.done = true;
    it.el.classList.add('done');
    audio.check();
    questLine.textContent = `${questItems.filter((x) => x.done).length}/${questItems.length}`;
    if (questItems.every((x) => x.done)) setTimeout(() => questEl.classList.add('finished'), 900);
  }
  questLine.textContent = `0/${questItems.length}`;

  const bucket = $('#bucket');
  for (let k = 0; k < BUDGET; k++) bucket.querySelector('.pips').append(el('i'));
  const btn = { send: $('#send'), skip: $('#skip'), retry: $('#retry'), next: $('#next'), deco: $('#deco') };
  const tray = $('#tray');
  let trayOpen = false, selected = 'tower', kit = false;
  for (const d of DECOR) {
    const b = el('button', 'item');
    b.type = 'button';
    b.dataset.item = d.id;
    b.innerHTML = ICONS[d.id] || '';
    b.append(el('span', null, d.label));
    b.onclick = () => { selected = d.id; syncTray(); audio.decor(); };
    tray.querySelector('.items').append(b);
  }
  const syncTray = () => {
    tray.classList.toggle('open', trayOpen);
    btn.deco.classList.toggle('on', trayOpen);
    for (const b of tray.querySelectorAll('.item')) b.classList.toggle('sel', b.dataset.item === selected);
  };
  tray.querySelector('.close').onclick = () => { trayOpen = false; syncTray(); };
  btn.deco.onclick = () => { trayOpen = !trayOpen; syncTray(); };

  const badge = $('#badge');
  function why(text, x, y) {
    badge.textContent = text;
    badge.style.left = `${x}px`; badge.style.top = `${y}px`;
    badge.hidden = false;
    clearTimeout(badge._t);
    badge._t = setTimeout(() => { badge.hidden = true; }, 1500);
  }
  const toast = $('#toast');
  function shout(text) {
    toast.textContent = text;
    toast.hidden = false;
    toast.classList.remove('in'); void toast.offsetWidth; toast.classList.add('in');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { toast.hidden = true; }, 2200);
  }

  // ---- the first time: beats ------------------------------------------------------------
  const F = { removeShown: false, removed: false, sendShown: false, choiceShown: false, timerShown: false, decorShown: false };

  function lessonBeat() {
    const lv = game.level;
    if (!lv || !lv.lesson || game.phase !== 'build') return;
    const guide = lv.beach.guide;
    const missing = guide.filter((g) => !lv.blocks.includes(g));
    if (!lv.blocks.length && !lv.footprints.length) { if (bubbleKey !== 'place') say('place'); point({ cell: missing[0] }); return; }
    if (!missing.length) {
      questDone('line');
      if (!F.sendShown) { F.sendShown = true; say('send'); }
      point({ el: btn.send });
      return;
    }
    if (lv.blocks.length >= 3 && !F.removed && !F.removeShown) {
      F.removeShown = true;
      say('remove');
      point({ cell: lv.blocks[lv.blocks.length - 1] });
      return;
    }
    if (bubbleKey === 'remove' && !F.removed) { point({ cell: lv.blocks[lv.blocks.length - 1] }); return; }
    if (bubbleKey !== 'line') say('line');
    point({ cell: missing[0] });
  }

  // ---- reacting to the game ---------------------------------------------------------------
  game.on((e) => {
    const fresh = evidence.push(e);
    if (lab) { lab.event(e); if (fresh.length) lab.observe(evidence.all); lab.gate(evidence.gate()); }
    const real = performance.now();
    switch (e.type) {
      case 'level_start':
        slots.forEach((s, i) => s.classList.toggle('now', i === e.level - 1));
        point(null);
        if (e.level === 1) {
          questEl.hidden = false;
          setTimeout(() => lessonBeat(), INTRO_MS / speed + 50);
        } else {
          questEl.hidden = true;
          if (!F.timerShown) { F.timerShown = true; setTimeout(() => say('timer'), 400 / speed); game.ftue('timer'); } else emote('neutral');
        }
        break;
      case 'block_placed':
        audio.place();
        if (e.level === 1) { if (!questItems[0].done) { questDone('place'); game.ftue('place'); } lessonBeat(); }
        break;
      case 'block_removed':
        audio.remove();
        if (e.level === 1) { if (!F.removed) { F.removed = true; game.ftue('remove'); } hush('remove'); lessonBeat(); }
        break;
      case 'wave_sent': {
        audio.send(); audio.wave(2.6 / speed);
        emote('surprised');
        point(null);
        if (e.level === 1) { questDone('send'); game.ftue('send'); hush(); }
        if (bubbleKey === 'choice') hush();
        break;
      }
      case 'wave_result':
        if (e.held) {
          audio.held();
          emote('happy');
          if (e.level === 1) {
            questDone('held');
            game.ftue('held');
            say('held');
            setTimeout(() => {
              if (game.level?.def.id !== 1) return;
              kit = true; trayOpen = true; syncTray();
              audio.unlockKit();
              shout('Castle kit unlocked');
              say('decor');
              game.ftue('decor');
              const spot = game.level.beach.teddy - 1;
              point({ cell: spot });
            }, 1300 / speed);
          }
        } else {
          audio.failed();
          if (!F.choiceShown) { F.choiceShown = true; say('choice'); game.ftue('choice'); document.body.classList.add('choice'); } else emote('thinking');
        }
        break;
      case 'retry':
        hush('choice');
        document.body.classList.remove('choice');
        emote('neutral');
        break;
      case 'decor_placed':
        if (e.item === 'flag') audio.flag(); else audio.decor();
        if (e.level === 1) { questDone('decor'); hush('decor'); point(null); }
        break;
      case 'decor_removed':
        audio.remove();
        break;
      case 'skipped':
      case 'timer_out':
      case 'level_end': {
        document.body.classList.remove('choice');
        hush();
        point(null);
        trayOpen = false; syncTray();
        if (e.type === 'skipped') { audio.skip(); emote('neutral'); }
        if (e.type === 'timer_out') { audio.tide(); say('tide'); }
        if (e.type === 'level_end') audio.tide();
        // The postcard: the beach as they leave it.
        view.frame(game, gameNow, real, ui());
        const lv = game.state.past.at(-1);
        lv.postcard = view.postcard();
        const s = slots[e.level - 1];
        s.style.backgroundImage = `url(${lv.postcard})`;
        s.classList.add('done', lv.solved ? 'dry' : lv.results.length ? 'soggy' : 'seen');
        s.classList.remove('now');
        break;
      }
      case 'session_end':
        say('end');
        setTimeout(() => showResult(), 2400 / Math.min(speed, 2));
        break;
      default:
    }
  });

  // ---- input -----------------------------------------------------------------------------
  const canvas = $('#beach');
  let hover = null, touch = false;
  const ui = () => ({ tray: trayOpen, hover, touch });
  canvas.addEventListener('pointermove', (ev) => {
    touch = ev.pointerType !== 'mouse';
    if (botName) return;
    hover = view.pick(ev.clientX, ev.clientY);
  });
  canvas.addEventListener('pointerleave', () => { hover = null; });
  canvas.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    audio.unlock();
    touch = ev.pointerType !== 'mouse';
    if (botName) return;
    const now = clock();
    game.tick(now);
    const cell = view.pick(ev.clientX, ev.clientY);
    if (cell < 0) return;
    const lv = game.level;
    if (!lv) return;
    const r = canvas.getBoundingClientRect();
    const x = ev.clientX - r.left, y = ev.clientY - r.top;
    if (cell === lv.beach.teddy) { view.look(now); audio.teddy(); return; }
    let res;
    if (trayOpen) res = game.decorate(cell, selected);
    else res = game.tapCell(cell);
    if (!res.ok && WHY[res.why]) { why(WHY[res.why], x, y); audio.nope(); }
  });

  btn.send.onclick = () => {
    audio.unlock();
    game.tick(clock());
    const r = game.send();
    if (!r.ok && WHY[r.why]) { const b = btn.send.getBoundingClientRect(), p = canvas.getBoundingClientRect(); why(WHY[r.why], b.left - p.left, b.top - p.top - 34); }
  };
  btn.skip.onclick = () => { audio.unlock(); game.tick(clock()); game.next(); };
  btn.next.onclick = () => { audio.unlock(); game.tick(clock()); game.next(); };
  btn.retry.onclick = () => { audio.unlock(); game.tick(clock()); game.tryAgain(); };
  $('#sound').onclick = () => { const on = audio.toggle(); $('#sound').classList.toggle('off', !on); };

  // ---- the intro: Thomas's offer, and the one said item ----------------------------------------
  const intro = $('#intro');
  async function runIntro() {
    const chat = intro.querySelector('.chat');
    const thomas = async (text, ms = 700) => {
      const typingEl = el('div', 'msg t typing'); typingEl.append(el('i'), el('i'), el('i'));
      chat.append(typingEl);
      await sleep(ms);
      typingEl.remove();
      chat.append(el('div', 'msg t', text));
    };
    for (const line of OFFER) await thomas(line, 650);
    await thomas(SAID_Q, 800);
    const chips = el('div', 'chips');
    const said = await new Promise((resolve) => {
      for (const o of SAID_OPTIONS) { const c = el('button', 'chip', o.text); c.type = 'button'; c.onclick = () => resolve(o); chips.append(c); }
      const skip = el('button', 'chip ghost', 'Skip this'); skip.type = 'button'; skip.onclick = () => resolve(null); chips.append(skip);
      chat.append(chips);
    });
    chips.remove();
    if (said) chat.append(el('div', 'msg u', said.text));
    await thomas('Thanks. Over to the beach.', 500);
    const go = el('button', 'go', 'Go to the beach');
    go.type = 'button';
    chat.append(go);
    await new Promise((r) => { go.onclick = r; });
    audio.unlock();
    return said ? said.key : null;
  }

  async function boot(said) {
    intro.hidden = true;
    document.body.classList.add('playing');
    const now = clock();
    game.start(now);
    if (said) game.say(said);
    if (head) head.boot(performance.now(), 'happy');
    await sleep(700 / Math.min(speed, 2));
    await new Promise((resolve) => {
      say('boot', { onTap: resolve });
      $('#headbox').onclick = resolve;
      if (botName) setTimeout(resolve, 900);
    });
    $('#headbox').onclick = null;
    hush();
    game.ftue('boot');
    game.begin(clock());
  }

  // ---- the result: Thomas's second guess ------------------------------------------------------
  let reading = null;
  function showResult() {
    const levels = game.state.past;
    reading = makeReading({ observations: evidence.all, gate: evidence.gate(), levels, said: evidence.said });
    game.log('result_shown', { reading: reading.open ? reading.key : null, confidence: reading.confidence.label, p: reading.P.map((x) => +x.toFixed(3)) });
    const card = $('#result');
    card.innerHTML = '';
    card.hidden = false;
    const inner = el('div', 'res');
    const top = el('div', 'res-top');
    top.append(el('div', 'avatar', 'T'), el('div', 'who', 'Thomas'));
    inner.append(top);
    const pcs = el('div', 'postcards');
    const detail = el('div', 'moment');
    detail.hidden = true;
    reading.moments.forEach((m, i) => {
      const p = el('button', `pc ${m.held ? 'dry' : m.waves ? 'soggy' : 'seen'}`);
      p.type = 'button';
      if (levels[i]?.postcard) p.style.backgroundImage = `url(${levels[i].postcard})`;
      p.append(el('span', null, String(m.level)));
      p.onclick = () => {
        detail.hidden = false;
        detail.textContent = '';
        if (m.wink) { const w = el('img', 'wink'); w.src = '../assets/emotes/wink.png'; w.alt = ''; detail.append(w); }
        const line = el('span');
        line.append(el('b', null, `Beach ${m.level} · ${m.name}. `), document.createTextNode(m.text));
        detail.append(line);
        game.log('moments_expanded', { level: m.level });
      };
      pcs.append(p);
    });
    inner.append(pcs, detail);
    const gc = el('div', 'gc');
    gc.append(el('div', 'lbl', CARD.label));
    gc.append(el('h4', null, reading.guess));
    if (reading.open) {
      const ml = el('ul', 'moments');
      for (const m of reading.moments) {
        const li = el('li', m.wink ? 'wink-row' : null);
        if (m.wink) { const w = el('img', 'wink'); w.src = '../assets/emotes/wink.png'; w.alt = 'The head winks'; li.append(w); }
        const line = el('span');
        line.append(el('b', null, `Beach ${m.level}. `), document.createTextNode(m.text));
        li.append(line);
        ml.append(li);
      }
      gc.append(ml);
      gc.append(el('p', 'sure', `${reading.confidence.label}. ${CARD.sure} ${reading.confidence.decisions} moment${reading.confidence.decisions === 1 ? '' : 's'} after a wave got through${reading.confidence.b4 ? ', and beach 4' : ''}: a guess, not a verdict. Neither end is better.`));
      if (reading.gap) gc.append(el('p', 'gap', reading.gap.line));
      const tt = el('div', 'try');
      tt.append(el('b', null, 'Something to try'), el('p', null, reading.tryThis));
      gc.append(tt);
    } else {
      gc.append(el('p', 'sure', 'That\'s fine. Moving on fast is a fair choice in a game you didn\'t ask for.'));
    }
    const buttons = el('div', 'reacts');
    const after = el('p', 'after');
    after.hidden = true;
    for (const b of CARD.buttons) {
      const x = el('button', 'react', b.text);
      x.type = 'button';
      x.onclick = () => {
        game.log('result_reaction', { reaction: b.key });
        buttons.querySelectorAll('button').forEach((y) => { y.disabled = true; y.classList.toggle('picked', y === x); });
        after.hidden = false;
        after.textContent = CARD.after[b.key];
      };
      buttons.append(x);
    }
    gc.append(buttons, after);
    inner.append(gc);
    const again = el('a', 'again', 'Play again');
    again.href = here({});
    inner.append(again);
    card.append(inner);
    if (lab) lab.outcome(reading, { solver, said: evidence.said, observations: evidence.all });
  }

  function download() {
    const blob = new Blob([JSON.stringify({ version: game.events[0]?.v, bot: botName, events: game.events, observations: evidence.all, reading }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `beach-session-${botName || 'player'}-${Date.now()}.json`;
    a.click();
  }

  // For the browser check and for poking at it in the console.
  window.__beach = { game, evidence, view, get head() { return head; }, get reading() { return reading; } };

  // ---- each frame ----------------------------------------------------------------------------
  const brain = botName ? createBrain(botName, game) : null;
  function syncBar() {
    const p = game.phase;
    const lv = game.level;
    const playing = ['build', 'fail', 'held', 'wave'].includes(p);
    $('#bar').classList.toggle('off', !playing);
    btn.send.hidden = !(p === 'build' || p === 'wave' || p === 'intro');
    btn.skip.hidden = !(p === 'build' || p === 'wave' || p === 'intro');
    btn.retry.hidden = p !== 'fail';
    btn.next.hidden = !(p === 'fail' || p === 'held');
    btn.next.textContent = p === 'held' ? (lv && lv.def.id === LEVELS.length ? 'Finish the day' : 'Next beach') : 'Next beach';
    btn.next.classList.toggle('primary', p === 'held');
    btn.send.disabled = !game.canSend();
    btn.send.classList.toggle('ready', game.canSend() && !!lv && lv.lesson);
    btn.skip.disabled = p !== 'build';
    btn.deco.hidden = !kit || !['build', 'fail', 'held'].includes(p);
    if (lv) {
      const left = BUDGET - lv.blocks.length;
      bucket.querySelectorAll('.pips i').forEach((pip, i) => pip.classList.toggle('full', i < (p === 'fail' ? BUDGET : left)));
      bucket.querySelector('.n').textContent = p === 'fail' ? BUDGET : left;
    }
  }
  function syncHand() {
    if (!handAt) return;
    let x, y;
    if (handAt.cell != null) { const s = view.screenOf(handAt.cell, 0.2); x = s.x; y = s.y; }
    else { const b = handAt.el.getBoundingClientRect(), p = $('#phone').getBoundingClientRect(); x = b.left - p.left + b.width / 2; y = b.top - p.top + 6; }
    hand.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  }
  function status() {
    const lv = game.level;
    if (!lv) return game.phase === 'end' ? 'The day is over' : 'Before the beaches';
    const left = game.timeLeft();
    return `Beach ${lv.def.id} of 5 · ${lv.def.name} · ${game.phase}${lv.attempt ? ` · wave ${lv.attempt}` : ''}${left != null ? ` · ${Math.ceil(left / 1000)} s left` : ''}${botName ? ` · bot: ${BOTS[botName].label} ×${speed}` : ''}`;
  }

  // Before the first beach starts, beach 1 waits, still, behind the head.
  const first = parseBeach(LEVELS[0].rows);
  const preview = {
    level: { def: LEVELS[0], beach: first, reach: LEVELS[0].reach, timed: false, lesson: true, empty: flood(first, [], LEVELS[0].reach), blocks: [], footprints: [], decor: new Map(), soggy: new Set(), results: [], wave: null },
    phase: 'preview', state: game.state,
  };

  // The game and the bot step in slices of 50 ms of game time, whatever
  // the frame rate: a bot at 10x on a slow machine plays the same session
  // as it does in the tests.
  let simNow = 0;
  function frame() {
    const real = performance.now();
    const now = clock();
    simNow = Math.max(simNow, game.state.now);
    while (simNow < now) {
      simNow = Math.min(now, simNow + 50);
      game.tick(simNow);
      if (brain) brain(simNow);
    }
    view.frame(game.level || game.phase === 'end' ? game : preview, now, real, ui());
    if (head) head.frame(real);
    syncBar();
    syncHand();
    if (lab) lab.tick(status(), now / 1000);
    requestAnimationFrame(frame);
  }

  // Layout: the beach fits between the head and the bar.
  function layout() {
    const phone = $('#phone').getBoundingClientRect();
    view.setInsets({ top: Math.min(190, phone.height * 0.2), bottom: Math.min(210, phone.height * 0.22) });
    view.resize();
    if (head) head.resize();
  }
  new ResizeObserver(layout).observe($('#phone'));
  layout();
  requestAnimationFrame(frame);

  $('#labtoggle').onclick = () => document.body.classList.toggle('lab-open');

  // Go.
  if (botName || q.get('skipintro')) {
    intro.hidden = true;
    await boot(botName ? BOTS[botName].said : null);
  } else {
    const said = await runIntro();
    await boot(said);
  }
}
