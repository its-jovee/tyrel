// The game, as a deterministic simulation with no DOM: rounds, the three
// setbacks, sitting, and the event log. It wraps the world (the sand and the
// hands) and decides what each gesture means for the measurement.
//
// Input: pointer(kind, id, x, y) in cell coordinates, sit(), stand().
// Time: step(realMs). The browser and the headless bots drive exactly this
// module, so a bot's session is a real session.
//
// The setbacks are physical. Nothing is deleted:
//   sea        the tide comes up the beach; the castle's base turns to slurry and it slumps
//   accident   a kid chasing a ball runs through and kicks up what is in the way
//   neighbour  their castle grows in from the right and shoves yours aside
//
// Every event carries: session_id, ms (wall clock since session start),
// t (game clock), round, game_version, script_id, variant.

import { createWorld } from './world.js';
import { classifyResponse } from './classify.js';
import { totalGameMs } from './config.js';
import { surgeAt, swell } from './sea.js';
import { isSand, EMPTY, WATER, THEIRS, ROCK, DRY } from './sand.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const r1 = (v) => (v == null ? null : Math.round(v * 10) / 10);

// The neighbour's castle, as a height for each column from its front edge:
// two towers with battlements and a wall between.
export function theirHeight(k) {
  const tower = (k >= 1 && k <= 7) || (k >= 19 && k <= 25);
  if (k === 0) return 10;
  if (!tower) return 19;
  return k % 2 ? 33 : 30;
}

export function createSim(cfg, opts = {}) {
  const world = createWorld(cfg);
  const sand = world.sand;
  const { cols, rows } = sand;
  const listeners = [];
  const events = [];

  const s = {
    phase: 'pre', // pre | round | setback | sunset | post
    round: 0,
    roundT: 0,
    gameMs: 0,
    wallMs: 0,
    sitting: false,
    satAtWall: 0,
    setback: null,
    surges: [], // waves and the tide, on the game clock
    firstTouch: false,
    firstTouchRoundT: 0,
    win: null, // tallies for the current round
    pre: null, // what stood when the last setback hit
    windowStartWall: 0,
    sunsetT: 0,
    deadTaps: [],
    kid: null, // { x, y, dir } while the kid runs
    neighbour: null, // { front, target, flag } once they arrive
  };
  const swallowed = new Set(); // pointer ids used to stand up, not to build

  function emit(type, data = {}) {
    const ev = {
      type,
      session_id: opts.sessionId || 'local',
      ms: Math.round(s.wallMs),
      t: Math.round(s.gameMs),
      round: s.round,
      game_version: cfg.game_version,
      script_id: cfg.script_id,
      variant: cfg.variant,
      data,
    };
    events.push(ev);
    for (const fn of listeners) fn(ev);
    return ev;
  }

  function newWindow() {
    return {
      actions: 0, // gestures that did something
      work: 0, // sand moved, in cells (config.work)
      poured: 0,
      handfuls: 0,
      pourSumX: 0,
      wallPoured: 0,
      pats: 0,
      pinches: 0,
      pushes: 0,
      decorationActions: 0, // shells picked up and put down
      decorations: 0,
      flagStood: false, // the flag was planted and stood in this window
      firstAction: false,
      satThisRound: false,
    };
  }

  // ---- what the hands did ----------------------------------------------------

  const flagUp = () => world.flag.state === 'standing';
  const sinceSetback = () => (s.round >= 2 ? Math.round(s.wallMs - s.windowStartWall) : null);

  function counted(work) {
    s.win.actions++;
    s.win.work += work;
  }

  world.on((kind, d) => {
    const live = s.phase === 'round' && !d.forced;
    switch (kind) {
      case 'began': {
        if (!live || s.round < 2 || s.win.firstAction) break;
        s.win.firstAction = true;
        // The finger went down (world.ms - t0) ago; gestures only happen
        // while standing, so world time and wall time run together here.
        const pressWall = s.wallMs - (world.ms - d.t0);
        emit('first_action_after_setback', { ms: Math.max(0, Math.round(pressWall - s.windowStartWall)), gesture: d.gesture });
        break;
      }
      case 'pour': {
        if (!live) { emit('pour', { ...d, kind: 'dropped' }); break; }
        // A wall: sand poured well seaward of the flag (or the highest point)
        // onto low ground. Read at the moment of pouring.
        const st = sand.structure();
        const ref = flagUp() ? world.flag.x : st.tallestX >= 0 ? st.tallestX : null;
        const wall = ref != null && d.x <= ref - cfg.classify.wallSeaward && sand.heightAt(d.x) <= cfg.classify.wallMaxHeight;
        counted(d.cells);
        s.win.poured += d.cells;
        s.win.handfuls++;
        s.win.pourSumX += d.x * d.cells;
        if (wall) s.win.wallPoured += d.cells;
        emit('pour', { ...d, kind: wall ? 'wall' : 'castle' });
        break;
      }
      case 'pat':
        if (!live) break;
        counted(cfg.work.pat);
        s.win.pats++;
        emit('pat', d);
        break;
      case 'push':
        if (!live) break;
        counted(d.cells);
        s.win.pushes++;
        emit('push', d);
        break;
      case 'pinch':
        if (!live) break;
        counted(d.cells + d.packed * cfg.work.pinchPacked);
        s.win.pinches++;
        emit('pinch', d);
        break;
      case 'grab':
        if (s.phase === 'round') emit('item_picked', { item: d.item, id: d.id, was_standing: d.was_standing });
        break;
      case 'place':
        if (d.item === 'flag') {
          if (live) {
            counted(cfg.work.object);
            if (d.stands) s.win.flagStood = true;
          }
          emit('flag_planted', {
            x: d.x, y: d.y, height: d.height, stands: d.stands, reason: d.reason, forced: !!d.forced,
            ms_since_round_start: Math.round(s.roundT),
            ms_since_setback: sinceSetback(),
            replant: s.round >= 2,
          });
        } else {
          if (live) { counted(cfg.work.object); s.win.decorationActions++; s.win.decorations++; }
          emit('item_placed', { item: d.item, id: d.id, x: d.x, y: d.y, stuck: d.stuck, on_castle: d.on_castle, forced: !!d.forced });
        }
        break;
      case 'flag_fell':
        emit('flag_fell', { cause: s.setback ? s.setback.type : d.cause, x: d.x, y: d.y });
        break;
      case 'dead':
        if (live) deadTap(d);
        break;
      default:
    }
  });

  function deadTap(d) {
    emit('dead_tap', d);
    const q = cfg.quality;
    s.deadTaps = s.deadTaps.filter((ms) => s.wallMs - ms <= q.rageWindowMs);
    s.deadTaps.push(s.wallMs);
    if (s.deadTaps.length >= q.rageTaps) {
      emit('rage_tap_burst', { count: s.deadTaps.length });
      s.deadTaps = [];
    }
  }

  // ---- input ---------------------------------------------------------------

  function pointer(kind, id, x, y) {
    if (kind === 'down') {
      if (s.phase !== 'round') return null;
      if (!s.firstTouch) {
        s.firstTouch = true;
        s.firstTouchRoundT = s.round === 1 ? s.roundT : 0;
        emit('first_touch', { x: r1(x), y: r1(y), ms_since_start: Math.round(s.roundT) });
      }
      // Sitting: touching the beach stands you up, and that is all it does.
      if (s.sitting) { swallowed.add(id); stand(); return 'stood'; }
    }
    if (swallowed.has(id)) { if (kind === 'up' || kind === 'cancel') swallowed.delete(id); return null; }
    world.input(kind, id, x, y);
    return 'ok';
  }

  function sit() {
    if (s.phase !== 'round' || s.sitting) return;
    world.setLocked(true);
    world.setLocked(false);
    s.sitting = true;
    s.satAtWall = s.wallMs;
    s.win.satThisRound = true;
    emit('sit_and_watch', {
      ms: Math.round(s.roundT),
      ms_since_setback: sinceSetback(),
      before_any_setback: s.round === 1,
    });
  }

  function stand() {
    if (!s.sitting) return;
    s.sitting = false;
    emit('stood_up', { sat_ms: Math.round(s.wallMs - s.satAtWall) });
  }

  // ---- the sea ---------------------------------------------------------------

  function seaLevel() {
    let rise = swell(s.gameMs);
    for (const sg of s.surges) rise += surgeAt(s.gameMs, sg);
    return sand.sea.base - rise;
  }

  function stepWaves() {
    for (let k = s.surges.length - 1; k >= 0; k--) {
      const w = s.surges[k];
      if (!w.wave) { if (s.gameMs > w.at + w.ms) s.surges.splice(k, 1); continue; }
      if (!w.mask && s.gameMs >= w.at) w.mask = sand.ownedMask();
      if (s.gameMs > w.at + w.ms) {
        s.surges.splice(k, 1);
        emit('wave', { rise: w.rise, sand_lost: w.mask ? sand.displacedFrom(w.mask) : 0 });
      }
    }
  }

  function scheduleWaves() {
    s.surges = s.surges.filter((w) => !w.wave);
    for (const w of cfg.rounds[s.round - 1].waves) s.surges.push({ ...w, at: s.gameMs + w.at, wave: true });
  }

  // ---- the script ------------------------------------------------------------

  function begin() {
    s.phase = 'round';
    s.round = 1;
    s.roundT = 0;
    s.win = newWindow();
    scheduleWaves();
  }

  function snapshotWindow(w) {
    return {
      wallShare: w.poured ? w.wallPoured / w.poured : 0,
      packShare: w.actions ? (w.pats + w.pinches) / w.actions : 0,
      decorationShare: w.actions ? w.decorationActions / w.actions : 0,
    };
  }

  function windowSummary() {
    const w = s.win;
    const sat = !w.satThisRound ? (s.sitting ? 'carried' : 'no') : s.sitting ? 'stayed' : 'returned';
    const pourX = w.poured ? w.pourSumX / w.poured : null;
    const shift = pourX != null && s.pre.centroidX != null ? Math.abs(pourX - s.pre.centroidX) : 0;
    return { ...snapshotWindow(w), actions: w.actions, work: w.work, poured: w.poured, decorationActions: w.decorationActions, flagUp: flagUp(), flagStood: w.flagStood, shift, sat };
  }

  function classified(summary) {
    const sb = cfg.setbacks[s.round - 2];
    const w = s.win;
    return {
      setback: sb.type,
      index: s.round - 2,
      kind: classifyResponse(s.pre, summary, sb.type, cfg.classify, cfg.gate.needsFlag),
      window_ms: Math.round(s.wallMs - s.windowStartWall),
      actions: w.actions,
      work: Math.round(w.work),
      poured: w.poured,
      handfuls: w.handfuls,
      pats: w.pats,
      pinches: w.pinches,
      decorations: w.decorations,
      flag_replanted: w.flagStood,
      shift: +summary.shift.toFixed(1),
      wall_share: +summary.wallShare.toFixed(2),
      pack_share: +summary.packShare.toFixed(2),
      sat: summary.sat,
    };
  }

  function endRound() {
    const w = s.win;
    if (s.round >= 2) emit('response_classified', classified(windowSummary()));
    const st = sand.structure();
    const waterline = sand.waterline();
    emit('round_state', {
      sand_total: st.cells,
      flag_up: flagUp(),
      tallest: st.tallest,
      packed_share: +st.packShare.toFixed(2),
      decoration_count: world.shells.filter((o) => o.state === 'resting' && sand.baseline[Math.round(o.x)] - o.y > 3).length,
      dist_to_water: st.left != null ? st.left - waterline : null,
      actions: w.actions,
      work: Math.round(w.work),
      handfuls: w.handfuls,
      active_ms: Math.round(s.round === 1 && s.firstTouch ? s.roundT - s.firstTouchRoundT : s.roundT),
    });
    if (s.round > cfg.setbacks.length) {
      s.phase = 'sunset';
      s.sunsetT = 0;
      world.setLocked(true);
      return;
    }
    startSetback(s.round - 1, st);
  }

  function startSetback(index, st) {
    world.setLocked(true); // a handful in the air is poured, a carried flag dropped
    const def = cfg.setbacks[index];
    s.pre = {
      ...st,
      ...snapshotWindow(s.win),
      flagUp: flagUp(),
      // Someone already sitting, or idle all round, has nothing to react to.
      present: s.win.actions > 0 && !s.sitting,
      mask: sand.ownedMask(),
    };
    s.setback = { index, type: def.type, t: 0, dur: def.ms, def };
    s.surges = s.surges.filter((w) => !w.wave);
    if (def.type === 'sea') s.surges.push({ at: s.gameMs, rise: def.rise, riseMs: def.riseMs, holdMs: def.holdMs, ms: def.ms });
    if (def.type === 'accident') s.kid = { x: cols + 8, y: 0, dir: -1, ball: cols + 2 };
    if (def.type === 'neighbour') startNeighbour(def);
    s.phase = 'setback';
  }

  function endSetback() {
    const sb = s.setback;
    const after = sand.structure();
    emit('setback', {
      type: sb.type,
      index: sb.index,
      sand_lost: sand.displacedFrom(s.pre.mask),
      cells_before: sand.countMask(s.pre.mask), // the same cells sand_lost counts from
      flag_down: s.pre.flagUp && !flagUp(),
      height_before: s.pre.tallest,
      height_after: after.tallest,
      player_present: s.pre.present,
    });
    s.setback = null;
    s.kid = null;
    s.phase = 'round';
    s.round++;
    s.roundT = 0;
    s.win = newWindow();
    s.windowStartWall = s.wallMs;
    scheduleWaves();
    world.setLocked(false);
  }

  // The kid runs right to left along the beach, a box of body that kicks up
  // whatever sand is in it. The castle's lower half goes; the top falls in.
  function stepKid(p) {
    const def = s.setback.def;
    const k = s.kid;
    k.x = cols + 8 - (cols + 22) * clamp(p / 0.85, 0, 1);
    k.ball = k.x - 9;
    const ix = clamp(Math.round(k.x), 0, cols - 1);
    k.y = sand.baseline[ix];
    if (k.x < -6 || k.x > cols + 4) return;
    sand.kick(k.x - def.bodyW / 2, k.y - def.bodyH, k.x + def.bodyW / 2, k.y - 1, k.dir * 0.9, -1.5);
    const f = world.flag;
    if (f.state === 'standing' && Math.abs(f.x - k.x) <= def.bodyW / 2 + 1 && f.y > k.y - def.bodyH - 6) world.topple('kid', k.dir * 9);
    for (const o of world.shells) {
      if (o.state === 'held' || Math.abs(o.x - k.x) > def.bodyW / 2 || o.y < k.y - def.bodyH) continue;
      o.x = clamp(o.x + k.dir * 7, 1, cols - 2);
      o.y -= 4;
    }
  }

  // The neighbour builds in from the right. Their front moves left to just
  // past the middle of your castle, shoving your sand ahead of it, and their
  // castle fills in behind. Aimed at your work, so the loss is real for
  // everyone; capped so some open beach is always left.
  function startNeighbour(def) {
    const st = s.pre;
    const aim = st.flagUp ? world.flag.x : st.cells ? st.centroidX : cols - 45;
    // Measured from the untouched shoreline, so where the sea has eaten in or
    // sand has piled up does not change how much beach the neighbour leaves.
    const target = clamp(Math.round(aim) - 4, sand.sea.shore + def.minFree, cols - def.minTake);
    s.neighbour = { front: cols, target, flag: null };
  }

  function shoveColumn(c) {
    for (let y = 0; y <= Math.min(rows - 1, sand.baseline[c]); y++) {
      if (!isSand(sand.at(c, y))) continue;
      let done = false;
      for (let k = 1; k <= 30 && !done; k++) {
        const t = sand.at(c - k, y);
        if (t === EMPTY || t === WATER) done = sand.relocate(c, y, c - k, y);
        else if (t === THEIRS || t === ROCK) break;
      }
      // No room in this row: it goes up and over, onto the heap to the left.
      if (!done) sand.toss(c, y, c - 2.5, sand.topAt(c - 2) - 1.5, -0.5, -0.4);
    }
  }

  // Their castle stands on the untouched beach. Any hole there is levelled
  // with plain sand first.
  function fillTheirs(c) {
    const n = s.neighbour;
    const top = sand.baseline[c] - theirHeight(c - n.target);
    for (let y = top; y < rows; y++) {
      const t = sand.at(c, y);
      if (y >= sand.baseline[c] && t !== EMPTY && t !== WATER) break;
      sand.set(c, y, y < sand.baseline[c] ? THEIRS : DRY);
    }
  }

  function stepNeighbour(p) {
    const n = s.neighbour;
    const want = Math.round(cols - (cols - n.target) * clamp(p / 0.7, 0, 1));
    while (n.front > want) {
      n.front--;
      shoveColumn(n.front);
      fillTheirs(n.front);
      const f = world.flag;
      if (f.state === 'standing' && f.x >= n.front - 1) world.topple('neighbour', n.front - 5 - f.x);
      for (const o of world.objects) {
        if (o.state === 'held' || o.state === 'standing' || o.x < n.front - 1) continue;
        o.x = n.front - 3 - (o.kind === 'flag' ? 3 : 0);
        o.y = sand.topAt(o.x) - 1;
      }
    }
    if (!n.flag && n.front <= n.target + 4) n.flag = { x: n.target + 4, y: sand.baseline[n.target + 4] - theirHeight(4) - 1 };
  }

  function stepSetback(realMs) {
    const sb = s.setback;
    sb.t += realMs;
    const p = sb.t / sb.dur;
    if (sb.type === 'accident') stepKid(p);
    if (sb.type === 'neighbour') stepNeighbour(p);
    if (sb.t >= sb.dur) endSetback();
  }

  // realMs is wall-clock time. While sitting, the game clock (and the sand)
  // runs sitSpeed times faster; setbacks always play at normal speed.
  function step(realMs) {
    s.wallMs += realMs;
    const n = s.phase === 'round' && s.sitting ? cfg.sitSpeed : 1;
    for (let k = 0; k < n; k++) {
      const playing = s.phase === 'round' || s.phase === 'setback' || s.phase === 'sunset';
      if (playing) s.gameMs += realMs;
      sand.sea.level = seaLevel();
      world.tick();
      if (s.phase === 'round') {
        s.roundT += realMs;
        stepWaves();
        if (s.roundT >= cfg.rounds[s.round - 1].ms) endRound();
      } else if (s.phase === 'setback') {
        stepSetback(realMs);
      } else if (s.phase === 'sunset') {
        s.sunsetT += realMs;
        if (s.sunsetT >= cfg.sunsetMs) {
          s.phase = 'post';
          emit('session_end', { completed: true, quit_at: null, flag_up: flagUp(), sitting: s.sitting });
        }
      }
    }
  }

  // What the current window would be classified as if it ended now. The lab
  // shows it as a dashed, provisional estimate.
  function provisional() {
    if (s.phase !== 'round' || s.round < 2 || !s.pre) return null;
    return classified(windowSummary());
  }

  const total = totalGameMs(cfg);

  return {
    cfg,
    world,
    sand,
    state: s,
    events,
    on: (fn) => listeners.push(fn),
    emit,
    begin,
    step,
    pointer,
    sit,
    stand,
    provisional,
    // 0 at the start of round 1, 1 at sunset. Drives the sun.
    dayProgress: () => clamp(Math.min(s.gameMs, total) / total, 0, 1),
  };
}
