// The lab: two phones on one screen. The left one is the game, played as a
// player would play it (or by a bot). The right one is the network, updating
// as the player makes decisions. Both read the same event stream in one page,
// and the right one calls the same scoring the result screen does.
//
// URL options: ?v=a|b, ?bot=<name>, ?speed=1|2|4
//
// After (or during) a session the scrubber replays it: the network rebuilds
// event by event, and the left phone shows the beach as it was at that moment.

import { start, download, sessionExport } from './app.js';
import { createNetView } from './netview.js';
import { BOTS } from './bots.js';
import variantA from '../a/variant.js';
import variantB from '../b/variant.js';

const params = new URLSearchParams(location.search);
const v = params.get('v') === 'b' ? 'b' : 'a';
const botName = BOTS[params.get('bot')] ? params.get('bot') : '';
const speed = [1, 2, 4].includes(Number(params.get('speed'))) ? Number(params.get('speed')) : botName ? 2 : 1;
const $ = (q) => document.querySelector(q);

// ---- controls -------------------------------------------------------------------

const go = (changes) => {
  const p = new URLSearchParams({ v, ...(botName ? { bot: botName } : {}), ...(speed !== 1 ? { speed } : {}) });
  for (const [k, val] of Object.entries(changes)) (val ? p.set(k, val) : p.delete(k));
  location.search = p.toString();
};
for (const b of document.querySelectorAll('[data-v]')) {
  b.classList.toggle('on', b.dataset.v === v);
  b.onclick = () => go({ v: b.dataset.v });
}
const who = $('#who');
who.append(new Option('You', ''));
for (const [name, def] of Object.entries(BOTS)) who.append(new Option(`Bot: ${name}${def.expect ? ` (${def.expect.replace('_', ' ')})` : ''}`, name));
who.value = botName;
who.onchange = () => go({ bot: who.value, speed: who.value ? speed : '' });
const sp = $('#speed');
sp.value = String(speed);
sp.disabled = !botName;
sp.onchange = () => go({ speed: sp.value === '1' ? '' : sp.value });
$('#restart').onclick = () => location.reload();
$('#goal').textContent = (v === 'a' ? variantA : variantB).goalLine;

// ---- the two phones ----------------------------------------------------------------

const net = createNetView($('#net'));
const gameRoot = $('#game');
const game = start(v === 'a' ? variantA : variantB, {
  root: gameRoot,
  bot: botName || null,
  speed,
  skipChat: true,
  source: 'lab',
  onFrame: (now) => tick(now),
});
const { sim, cfg } = game;
const s = sim.state;
$('#export').onclick = () => download(`beach-lab-${cfg.variant}-${sim.events[0]?.session_id}.json`, sessionExport(sim));

// ---- plain words for the log ---------------------------------------------------------

const NAME = { sea: 'the tide', accident: 'the kid', neighbour: 'the neighbour' };
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const secs = (ms) => `${(ms / 1000).toFixed(1)} s`;
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const LEAN = { let_go: 'let go', steady: 'steady', keep_going: 'keep going' };
const WORD = { same: 'the same again', different: 'came back another way', elsewhere: 'did something else', stopped: 'stopped' };
const leanWord = (lik) => {
  const max = Math.max(...lik);
  return max / Math.min(...lik) < 1.6 ? 'says little' : `leans ${LEAN[['let_go', 'steady', 'keep_going'][lik.indexOf(max)]]}`;
};
const after = (round) => NAME[cfg.setbacks[round - 2]?.type] || 'the setback';

function describe(ev, evidence) {
  const d = ev.data;
  switch (ev.type) {
    case 'setback': return `${cap(NAME[d.type])} took ${fmt(d.sand_lost)} of your grains${d.flag_down ? ' and the flag' : ''}.`;
    case 'first_action_after_setback': return `First move ${secs(d.ms)} after ${after(ev.round)}.`;
    case 'flag_planted':
      if (d.forced) return null;
      if (d.stands && d.replant && d.ms_since_setback != null) return `Flag back up ${secs(d.ms_since_setback)} after ${after(ev.round)}.`;
      if (d.stands) return 'Flag planted on a mound.';
      return d.reason === 'too_low' ? 'Flag fell over: the mound was too low.' : null;
    case 'response_classified': {
      const sb = evidence.setbacks.find((x) => x.index === d.index);
      const ob = sb && sb.observations?.find((o) => o.name === 'response');
      return `After ${NAME[d.setback]}: ${WORD[d.kind]}${ob ? `, ${leanWord(ob.likelihood)}` : ''}.`;
    }
    case 'sit_and_watch': return 'Sat down to watch the sea.';
    case 'stood_up': return `Got back up after ${secs(d.sat_ms)}.`;
    case 'round_state': return ev.round === 1 ? `Round 1 done: ${d.handfuls} handfuls, ${fmt((d.work / Math.max(1, d.active_ms)) * 10000)} grains per 10 s.` : null;
    case 'session_end': return d.completed ? 'Sunset. The reading is final.' : null;
    default: return null;
  }
}

// ---- live and replay ---------------------------------------------------------------

let replayAt = null; // null = live; otherwise how many events to show
let playing = null; // { t0, ms0 } while the replay plays itself
let lastKey = '';

function statusText() {
  if (replayAt != null) {
    const ev = sim.events[Math.max(0, replayAt - 1)];
    return `Replay · ${ev ? `${(ev.ms / 1000).toFixed(1)} s · ${ev.type.replace(/_/g, ' ')}` : 'start'}`;
  }
  const left = (ms) => `${Math.max(0, Math.ceil(ms / 1000))} s left`;
  if (s.phase === 'pre') return 'Waiting for the first round';
  if (s.phase === 'setback') return `${cap(NAME[s.setback.type])} is happening`;
  if (s.phase === 'round' && s.round === 1) return `Round 1 · learning how you build · ${left(cfg.rounds[0].ms - s.roundT)}`;
  if (s.phase === 'round') return `After ${after(s.round)} · watching · ${left(cfg.rounds[s.round - 1].ms - s.roundT)}`;
  return 'Sunset · the reading is final';
}

function rebuildLines(events, evidence) {
  const out = [];
  for (const ev of events) {
    const line = describe(ev, evidence);
    if (line) out.push(line);
  }
  return out.reverse();
}

// Snapshots of the beach for the replay: one every half second of play.
const shots = [];
const thumb = document.createElement('canvas');
let nextShot = 0;
function capture() {
  if (s.phase === 'pre' || s.phase === 'post' || s.wallMs < nextShot) return;
  nextShot = s.wallMs + 500;
  const src = gameRoot.querySelector('canvas.beach');
  if (!src || !src.width) return;
  thumb.width = Math.round(src.width / 2); thumb.height = Math.round(src.height / 2);
  thumb.getContext('2d').drawImage(src, 0, 0, thumb.width, thumb.height);
  shots.push({ ms: s.wallMs, url: thumb.toDataURL('image/jpeg', 0.72) });
}

const scrub = $('#scrub');
const replayImg = $('#replay');
scrub.oninput = () => {
  playing = null;
  replayAt = Number(scrub.value) >= sim.events.length ? null : Number(scrub.value);
  lastKey = '';
};
$('#live').onclick = () => { playing = null; replayAt = null; lastKey = ''; };
$('#play').onclick = () => {
  replayAt = 0;
  playing = { t0: performance.now(), ms0: sim.events[0]?.ms || 0 };
  lastKey = '';
};

let lastProv = 0;
function tick(now) {
  capture();
  if (playing) {
    // Play the session back at four times speed.
    const t = playing.ms0 + (now - playing.t0) * 4;
    let k = 0;
    while (k < sim.events.length && sim.events[k].ms <= t) k++;
    replayAt = k;
    if (k >= sim.events.length) { playing = null; replayAt = null; }
  }
  const live = replayAt == null;
  const events = live ? sim.events : sim.events.slice(0, replayAt);
  scrub.max = String(sim.events.length);
  scrub.value = String(live ? sim.events.length : replayAt);
  document.body.classList.toggle('replaying', !live);
  $('#scrublabel').textContent = live ? `Live · ${sim.events.length} events` : `${replayAt} of ${sim.events.length} events`;

  // The left phone, in replay: the beach as it was.
  if (!live) {
    const ms = events.length ? events[events.length - 1].ms : 0;
    let shot = null;
    for (const sh of shots) { if (sh.ms <= ms) shot = sh; else break; }
    if (shot && replayImg.getAttribute('src') !== shot.url) replayImg.src = shot.url;
  }

  // Which setback's window is open: live, from the game; in replay, the last
  // setback whose window has not closed by this point in the log.
  let watching = live && s.phase === 'round' && s.round >= 2 ? s.round - 2 : null;
  if (!live) {
    const hit = events.filter((e) => e.type === 'setback').map((e) => e.data.index);
    const closed = new Set(events.filter((e) => e.type === 'response_classified').map((e) => e.data.index));
    const open = hit.filter((i) => !closed.has(i));
    watching = open.length ? open[open.length - 1] : null;
  }
  const provDue = watching != null && now - lastProv > 250;
  const key = `${events.length}|${live}|${s.phase}|${s.round}|${Math.floor(s.roundT / 1000)}`;
  if (key !== lastKey || provDue) {
    lastKey = key;
    if (provDue) lastProv = now;
    const { reading, evidence } = net.update({
      events,
      gate: cfg.gate,
      provisional: live && watching != null ? sim.provisional() : null,
      statusText: statusText(),
      watchingIndex: watching,
      now,
    });
    const lines = rebuildLines(events, evidence);
    if (reading.status === 'ok') lines.unshift(`Reading: ${reading.confidence_words} ${LEAN[reading.level]} (${Math.round(reading.confidence * 100)}%).`);
    net.log(lines);
  }
  net.frame(now);
}

window.__lab = { sim, net, shots };
