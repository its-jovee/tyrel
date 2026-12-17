// The game as a state machine, with no DOM: five beaches, attempts, the
// hourglass, retry and skip, decorating, and every event the levels
// direction lists. The page, the bots and the tests all drive it the same
// way: inputs with a time, and tick(now). Nothing here reads a clock, so a
// bot can play a whole session in a few milliseconds.
//
// Each beach goes: intro (it slides in) -> build <-> wave -> fail | held ->
// tide (the postcard) -> the next beach, and after the fifth, end.

import { parseBeach, flood, buildable, decorable, SPOT, TEDDY, ROCK, DUNE, SEA, HIGH } from './water.js';
import { LEVELS, BUDGET, HOURGLASS_MS, LATE_MS, DECOR } from './levels.js';

export const VERSION = 'mp5.1';
export const INTRO_MS = 900; // the beach slides in, the hourglass turns over
export const IDLE_MS = 5000; // nothing touched this long is an idle stretch
export const TIDE_MS = 1700; // the tide turns and the postcard is taken
export const WAVE = { crest: 550, step: 115, hold: 750 }; // the wave's timing
export const waveMs = (steps) => WAVE.crest + steps * WAVE.step + WAVE.hold;

const ITEMS = Object.fromEntries(DECOR.map((d) => [d.id, d]));

export function createGame({ levels = LEVELS, now = 0, source = 'after_guess', device = 'unknown' } = {}) {
  const listeners = new Set();
  const events = [];
  const S = {
    t0: now, now, index: -1, phase: 'boot', lv: null, past: [], said: null,
  };

  // ---- events ----------------------------------------------------------------

  // Every event carries the version and the game state: blocks on the
  // beach, decorations placed, attempt number, time left (the heartbeat).
  function emit(type, payload = {}) {
    const lv = S.lv;
    const e = {
      type, t: Math.round(S.now - S.t0), v: VERSION,
      level: lv ? lv.def.id : null,
      attempt: lv ? lv.attempt : null,
      blocks: lv ? lv.blocks.length : null,
      decor: lv ? decorCount(lv) : null,
      left: lv ? timeLeft(lv) : null,
      ...payload,
    };
    events.push(e);
    for (const fn of listeners) fn(e, api);
    return e;
  }

  const decorCount = (lv) => [...lv.decor.values()].reduce((n, s) => n + s.length, 0);
  const timeLeft = (lv) => (lv.timed && lv.endAt != null ? Math.max(0, Math.round(lv.endAt - S.now)) : null);

  // ---- beaches ----------------------------------------------------------------

  function startLevel(index) {
    const def = levels[index];
    const beach = parseBeach(def.rows);
    S.index = index;
    S.lv = {
      index, def, beach, reach: def.reach, timed: !!def.hourglass,
      lesson: def.role === 'lesson',
      openedAt: S.now, startAt: S.now + INTRO_MS, endAt: null,
      attempt: 0, blocks: [], footprints: [], lastWall: null,
      decor: new Map(), soggy: new Set(),
      results: [], wave: null, lastResultAt: null, awaitingRetry: false,
      lastInputAt: S.now + INTRO_MS, idleFlagged: false, idleSince: S.now + INTRO_MS,
      solved: false, exit: null, blockTimes: [], decorPhases: [], changes: [],
      empty: flood(beach, [], def.reach),
    };
    S.phase = 'intro';
    emit('level_start', { name: def.name, role: def.role, reach: def.reach, hourglass_ms: def.hourglass ? HOURGLASS_MS : null });
  }

  function endLevel(exit, extra = {}) {
    const lv = S.lv;
    lv.exit = exit;
    lv.endedAt = S.now;
    S.phase = 'tide';
    S.tideAt = S.now;
    S.past.push(lv);
    if (exit === 'skipped') {
      emit('skipped', {
        attempts: lv.attempt, ms_on_level: Math.round(S.now - lv.startAt),
        ms_after_last_result: lv.lastResultAt == null ? null : Math.round(S.now - lv.lastResultAt),
        unseen: lv.attempt === 0,
      });
    } else if (exit === 'timer_out') {
      emit('timer_out', { attempts: lv.attempt, idle_ms: Math.round(S.now - lv.lastInputAt), held: lv.solved, ...extra });
    } else if (exit === 'held_next') {
      emit('level_end', { how: 'next_after_held', attempts: lv.attempt, ms_free: lv.timed ? timeLeft(lv) : null });
    }
  }

  // ---- inputs -------------------------------------------------------------------

  // Any touch ends an idle stretch.
  function touched() {
    const lv = S.lv;
    lv.lastInputAt = S.now;
    lv.idleFlagged = false;
  }

  // After a failed wave, the first block (or Try again) is the retry.
  // The failed wall stays standing beside the breach until then; trying
  // again is when the sea takes it, the bucket refills and its footprints
  // stay, so the same wall is easy to build again and a new one easy to
  // compare.
  function maybeRetry(how) {
    const lv = S.lv;
    if (S.phase !== 'fail') return;
    S.phase = 'build';
    lv.awaitingRetry = false;
    lv.blocks = [];
    lv.soggy.clear();
    emit('retry', { how, ms_after_result: Math.round(S.now - lv.lastResultAt) });
  }

  // Tap the beach: place a block, or take one back.
  function tapCell(i) {
    const lv = S.lv;
    if (!lv || !['build', 'fail'].includes(S.phase)) return { ok: false, why: S.phase === 'held' ? 'held' : 'busy' };
    const k = lv.beach.kind[i];
    if (!buildable(lv.beach, i)) {
      const why = k === SPOT || k === TEDDY ? 'spot' : k === ROCK ? 'rock' : k === SEA ? 'sea' : k === DUNE || k === HIGH ? 'dune' : 'no';
      return { ok: false, why };
    }
    maybeRetry('block');
    const has = lv.blocks.indexOf(i);
    if (has === -1 && lv.blocks.length >= BUDGET) { touched(); return { ok: false, why: 'empty' }; }
    touched();
    if (has !== -1) {
      lv.blocks.splice(has, 1);
      emit('block_removed', { cell: i, ms: Math.round(S.now - lv.startAt) });
      return { ok: true, did: 'removed' };
    }
    lv.blocks.push(i);
    lv.blockTimes.push(S.now);
    emit('block_placed', { cell: i, ms: Math.round(S.now - lv.startAt) });
    return { ok: true, did: 'placed' };
  }

  // Decorate the teddy's spot. If the piece can go on top of what is there,
  // it does; otherwise the tap picks the top piece up. Never touches the
  // puzzle: only spot and dune cells, never a block.
  function decorate(i, item) {
    const lv = S.lv;
    if (!lv || !['build', 'fail', 'held'].includes(S.phase)) return { ok: false, why: 'busy' };
    const def = ITEMS[item];
    if (!def || !decorable(lv.beach, i) || lv.beach.kind[i] === TEDDY) return { ok: false, why: 'not_here' };
    if (def.spotOnly && lv.beach.kind[i] !== SPOT) return { ok: false, why: 'towel' };
    touched();
    const stack = lv.decor.get(i) || [];
    const top = stack[stack.length - 1];
    let fits;
    if (!top) fits = true;
    else if (top.item === 'flag') fits = false;
    else if (def.top) fits = ['tower', 'turret'].includes(top.item);
    else if (def.cap) fits = top.item === 'tower';
    else if (def.stacks) fits = top.item === 'tower' && stack.length < def.max;
    else fits = false;
    const phase = S.phase === 'held' ? 'after_held' : (lv.results.length && !lv.results.at(-1).held) ? 'after_fail' : 'before_wave';
    if (fits) {
      stack.push({ item, at: S.now });
      lv.decor.set(i, stack);
      lv.decorPhases.push(phase);
      emit('decor_placed', { item, cell: i, height: stack.length, phase });
      return { ok: true, did: 'placed', height: stack.length };
    }
    const gone = stack.pop();
    if (!stack.length) lv.decor.delete(i);
    emit('decor_removed', { item: gone.item, cell: i, phase });
    return { ok: true, did: 'removed', item: gone.item };
  }

  // Send the wave. The result is fixed now; it is shown, and logged, when the
  // wave has played.
  function send() {
    const lv = S.lv;
    if (!lv || S.phase !== 'build') return { ok: false, why: 'busy' };
    if (!lv.blocks.length) return { ok: false, why: 'no_blocks' };
    if (lv.lesson && lv.beach.guide.some((g) => !lv.blocks.includes(g))) return { ok: false, why: 'guide' };
    touched();
    lv.attempt++;
    const wall = lv.blocks.slice();
    const result = flood(lv.beach, wall, lv.reach);
    const changed = lv.lastWall ? symDiff(wall, lv.lastWall) : null;
    if (changed != null) lv.changes.push(changed);
    lv.wave = { startAt: S.now, endAt: S.now + waveMs(result.steps), result, wall };
    S.phase = 'wave';
    emit('wave_sent', {
      blocks_used: wall.length, wall,
      ms_since_last_result: lv.lastResultAt == null ? null : Math.round(S.now - lv.lastResultAt),
      cells_changed: changed,
    });
    return { ok: true, result };
  }

  function waveEnds() {
    const lv = S.lv;
    const { result, wall } = lv.wave;
    lv.lastWall = wall;
    lv.lastResultAt = S.now;
    lv.results.push({ attempt: lv.attempt, held: result.held, breach: result.breach, path: result.path, at: S.now, left: timeLeft(lv), wall });
    lv.wave = null;
    touched();
    emit('wave_result', { held: result.held, breach_cell: result.breach, path: result.path, steps: result.steps, late: lv.timed && timeLeft(lv) < LATE_MS });
    if (result.held) {
      lv.solved = true;
      S.phase = 'held';
      emit('level_solved', { attempts: lv.attempt, ms: Math.round(S.now - lv.startAt) });
    } else {
      // Decorations the water reached go soggy until the next try.
      lv.footprints = wall;
      lv.soggy = new Set([...lv.decor.keys()].filter((c) => flood(lv.beach, wall, lv.reach).dist[c] >= 0 || nearTeddy(lv, c)));
      lv.awaitingRetry = true;
      S.phase = 'fail';
    }
  }

  const nearTeddy = (lv, c) => {
    const { w } = lv.beach;
    return Math.abs((c % w) - (lv.beach.teddy % w)) <= 1 && Math.abs(Math.floor(c / w) - Math.floor(lv.beach.teddy / w)) <= 1;
  };

  function tryAgain() {
    if (S.phase !== 'fail') return { ok: false };
    touched();
    maybeRetry('button');
    return { ok: true };
  }

  // Skip (before it's decided) or Next (after it's held). Always free.
  function next() {
    const lv = S.lv;
    if (!lv || !['build', 'fail', 'held'].includes(S.phase)) return { ok: false };
    touched();
    endLevel(S.phase === 'held' ? 'held_next' : 'skipped');
    return { ok: true };
  }

  // ---- time ------------------------------------------------------------------------

  function tick(now) {
    S.now = now;
    const lv = S.lv;
    if (!lv) return;
    if (S.phase === 'intro' && now >= lv.startAt) {
      S.phase = 'build';
      if (lv.timed) lv.endAt = lv.startAt + HOURGLASS_MS;
    }
    if (S.phase === 'wave' && now >= lv.wave.endAt) waveEnds();
    if (['build', 'fail', 'held'].includes(S.phase)) {
      if (!lv.idleFlagged && now - lv.lastInputAt >= IDLE_MS) {
        lv.idleFlagged = true;
        const last = lv.results.at(-1);
        emit('idle', { ms: IDLE_MS, after: !last ? 'start' : last.held ? 'held' : 'fail' });
      }
      if (lv.timed && lv.endAt != null && now >= lv.endAt) endLevel('timer_out');
    }
    if (S.phase === 'tide' && now - S.tideAt >= TIDE_MS) {
      if (S.index + 1 < levels.length) startLevel(S.index + 1);
      else { S.phase = 'end'; S.lv = null; emit('session_end', { ms: Math.round(now - S.t0) }); }
    }
  }

  // ---- the session ------------------------------------------------------------------

  function start(now) {
    S.now = now;
    emit('session_start', { source_slot: source, version: VERSION, device });
  }

  const api = {
    start, tick, tapCell, decorate, send, tryAgain, next,
    begin: (now) => { S.now = now; startLevel(0); },
    say: (answer) => { S.said = answer; emit('said', { answer }); },
    ftue: (step, extra = {}) => emit('ftue_step', { step, ...extra }),
    log: (type, payload) => emit(type, payload),
    on: (fn) => { listeners.add(fn); return () => listeners.delete(fn); },
    get state() { return S; },
    get level() { return S.lv; },
    get phase() { return S.phase; },
    get events() { return events; },
    get levels() { return levels; },
    timeLeft: () => (S.lv ? timeLeft(S.lv) : null),
    canSend: () => {
      const lv = S.lv;
      return !!lv && S.phase === 'build' && lv.blocks.length > 0 && !(lv.lesson && lv.beach.guide.some((g) => !lv.blocks.includes(g)));
    },
  };
  return api;
}

function symDiff(a, b) {
  const A = new Set(a), B = new Set(b);
  let n = 0;
  for (const x of A) if (!B.has(x)) n++;
  for (const x of B) if (!A.has(x)) n++;
  return n;
}
