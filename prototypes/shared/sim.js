// The beach, as a deterministic simulation with no DOM.
// Input is tap(x, y), sit(), stand(); time moves with step(ms). The browser
// and the headless bots drive exactly this module, so a bot's session is a
// real session.
//
// Every event carries: session_id, ms (wall clock since session start),
// t (game clock), round, game_version, script_id, variant.

import { classifyResponse } from './classify.js';
import { totalGameMs } from './config.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const clamp01 = (v) => clamp(v, 0, 1);

// Shared by the simulation and the renderer, so what you see is what was scored.
export const seaFrontRow = (p, rows) => rows * clamp01((p - 0.2) / 0.4);
export const kidCol = (p, cols) => -1.5 + (cols + 3) * clamp01((p - 0.12) / 0.6);
export const kidRowAt = (sb, col) => sb.target.row - 0.35 * (col - sb.target.col);
export const neighbourFrontCol = (p, cols) => cols - 1 - cols * clamp01((p - 0.15) / 0.6);

export function createSim(cfg, opts = {}) {
  const { cols, rows, maxHeight } = cfg.grid;
  const { seaTop, beachTop, beachBottom } = cfg.scene;
  const idx = (c, r) => r * cols + c;
  const listeners = [];
  const events = [];

  const s = {
    phase: 'pre', // pre | round | setback | sunset | post
    round: 0,
    roundT: 0,
    gameMs: 0,
    wallMs: 0,
    heights: new Uint8Array(cols * rows), // the player's sand
    neighbour: new Uint8Array(cols * rows), // the neighbour's castle, 0 = not theirs
    flag: { state: 'lying', col: cfg.flagStart.col, row: cfg.flagStart.row },
    items: cfg.items.map((it) => ({ ...it, state: 'lying' })),
    held: null, // 'flag' or an item id
    sitting: false,
    satAtWall: 0,
    wave: null, // small wave in progress
    setback: null, // setback in progress
    firstTouch: false,
    firstTouchRoundT: 0,
    win: null, // tallies for the current round
    pre: null, // what stood when the last setback hit
    windowStartWall: 0,
    sunsetT: 0,
    deadTaps: [],
  };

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

  // ---- helpers -----------------------------------------------------------

  const cellCenter = (col, row) => ({
    x: (col + 0.5) / cols,
    y: beachTop + ((row + 0.5) / rows) * (beachBottom - beachTop),
  });

  function newWindow() {
    return {
      taps: 0, // taps that did something
      sand: 0,
      wall: 0,
      decorationTaps: 0, // picking up or putting down a shell or seaweed
      decorations: 0,
      sumCol: 0,
      sumRow: 0,
      flagPlanted: false,
      firstTap: false,
      satThisRound: false,
    };
  }

  function tallestCell() {
    let best = null;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const h = s.heights[idx(c, r)];
        if (h > 0 && (!best || h > best.h)) best = { col: c, row: r, h };
      }
    return best;
  }

  function profile() {
    let total = 0, footprint = 0, sumC = 0, sumR = 0, tallest = 0, nearest = null;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const h = s.heights[idx(c, r)];
        if (!h) continue;
        total += h; footprint++; sumC += c * h; sumR += r * h;
        if (h > tallest) tallest = h;
        if (nearest === null) nearest = r;
      }
    return {
      sandTotal: total,
      footprint,
      tallest,
      centroid: total ? { col: sumC / total, row: sumR / total } : null,
      distToWater: nearest,
    };
  }

  const itemAt = (c, r, state) => s.items.find((it) => it.state === state && it.col === c && it.row === r);

  function nearestFree(col, row) {
    let best = null;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        if (s.neighbour[idx(c, r)]) continue;
        if (s.items.some((it) => it.state !== 'held' && it.col === c && it.row === r)) continue;
        if (s.flag.state !== 'held' && s.flag.col === c && s.flag.row === r) continue;
        const d = (c - col) ** 2 + (r - row) ** 2;
        if (!best || d < best.d) best = { col: c, row: r, d };
      }
    return best || { col, row };
  }

  // ---- input -------------------------------------------------------------

  function effectiveTap() {
    s.win.taps++;
    if (s.round >= 2 && !s.win.firstTap) {
      s.win.firstTap = true;
      emit('first_tap_after_setback', { ms: Math.round(s.wallMs - s.windowStartWall) });
    }
  }

  function deadTap(x, y, target) {
    emit('dead_tap', { x, y, target });
    const q = cfg.quality;
    s.deadTaps = s.deadTaps.filter((ms) => s.wallMs - ms <= q.rageWindowMs);
    s.deadTaps.push(s.wallMs);
    if (s.deadTaps.length >= q.rageTaps) {
      emit('rage_tap_burst', { count: s.deadTaps.length });
      s.deadTaps = [];
    }
    return 'dead';
  }

  function sandKind(col, row, heightAfter) {
    const ref = s.flag.state === 'planted' ? s.flag : tallestCell();
    const k = cfg.classify;
    if (ref && row <= ref.row - k.wallRowsSeaward && heightAfter <= k.wallMaxHeight) return 'wall';
    return 'castle';
  }

  // x and y are fractions of the play area, so logs compare across phones.
  function tap(x, y) {
    if (s.phase !== 'round') return null;
    if (y > beachBottom) return null;
    x = +x.toFixed(3); y = +y.toFixed(3);

    if (!s.firstTouch) {
      s.firstTouch = true;
      s.firstTouchRoundT = s.round === 1 ? s.roundT : 0;
      emit('first_touch', { x, y, ms_since_start: Math.round(s.roundT) });
    }
    if (s.sitting) {
      if (y >= beachTop) stand();
      return 'stood';
    }
    if (y < beachTop) return deadTap(x, y, y < seaTop ? 'sky' : 'sea');

    const col = clamp(Math.floor(x * cols), 0, cols - 1);
    const row = clamp(Math.floor(((y - beachTop) / (beachBottom - beachTop)) * rows), 0, rows - 1);
    const i = idx(col, row);
    if (s.neighbour[i]) return deadTap(x, y, 'neighbour');

    if (s.held === 'flag') {
      s.flag = { state: 'planted', col, row };
      s.held = null;
      s.win.flagPlanted = true;
      effectiveTap();
      emit('flag_planted', {
        x, y, col, row,
        ms_since_round_start: Math.round(s.roundT),
        ms_since_setback: s.round >= 2 ? Math.round(s.wallMs - s.windowStartWall) : null,
        replant: s.round >= 2,
      });
      return 'flag';
    }
    if (s.held) {
      const it = s.items.find((o) => o.id === s.held);
      Object.assign(it, { state: 'placed', col, row });
      s.held = null;
      s.win.decorations++;
      s.win.decorationTaps++;
      effectiveTap();
      emit('sand_placed', { x, y, col, row, kind: 'decoration', item: it.kind, height_after: s.heights[i] });
      return 'decoration';
    }
    if (s.flag.state === 'lying' && s.flag.col === col && s.flag.row === row) {
      s.flag.state = 'held';
      s.held = 'flag';
      effectiveTap();
      emit('item_picked', { item: 'flag' });
      return 'pick';
    }
    const lying = itemAt(col, row, 'lying');
    if (lying) {
      lying.state = 'held';
      s.held = lying.id;
      s.win.decorationTaps++;
      effectiveTap();
      emit('item_picked', { item: lying.kind });
      return 'pick';
    }
    if (s.heights[i] >= maxHeight) return deadTap(x, y, 'max_height');

    const h = ++s.heights[i];
    const kind = sandKind(col, row, h);
    s.win.sand++;
    if (kind === 'wall') s.win.wall++;
    s.win.sumCol += col;
    s.win.sumRow += row;
    effectiveTap();
    emit('sand_placed', { x, y, col, row, kind, height_after: h });
    return 'sand';
  }

  function sit() {
    if (s.phase !== 'round' || s.sitting) return;
    s.sitting = true;
    s.satAtWall = s.wallMs;
    s.win.satThisRound = true;
    emit('sit_and_watch', {
      ms: Math.round(s.roundT),
      ms_since_setback: s.round >= 2 ? Math.round(s.wallMs - s.windowStartWall) : null,
      before_any_setback: s.round === 1,
    });
  }

  function stand() {
    if (!s.sitting) return;
    s.sitting = false;
    emit('stood_up', { sat_ms: Math.round(s.wallMs - s.satAtWall) });
  }

  // ---- the script --------------------------------------------------------

  function begin() {
    s.phase = 'round';
    s.round = 1;
    s.roundT = 0;
    s.win = newWindow();
    s.waveIndex = 0;
  }

  function dropHeld() {
    if (!s.held) return;
    if (s.held === 'flag') s.flag.state = 'lying';
    else s.items.find((o) => o.id === s.held).state = 'lying';
    s.held = null;
  }

  function endRound() {
    const w = s.win;
    if (s.round >= 2) {
      const sb = cfg.setbacks[s.round - 2];
      const sat = !w.satThisRound ? (s.sitting ? 'carried' : 'no') : s.sitting ? 'stayed' : 'returned';
      const centroid = w.sand ? { col: w.sumCol / w.sand, row: w.sumRow / w.sand } : null;
      const shift = centroid && s.pre.centroid
        ? Math.hypot(centroid.col - s.pre.centroid.col, centroid.row - s.pre.centroid.row)
        : 0;
      const summary = {
        taps: w.taps,
        sand: w.sand,
        decorationTaps: w.decorationTaps,
        flagUp: s.flag.state === 'planted',
        wallShare: w.sand ? w.wall / w.sand : 0,
        shift,
        sat,
      };
      emit('response_classified', {
        setback: sb.type,
        index: s.round - 2,
        kind: classifyResponse(s.pre, summary, sb.type, cfg.classify, cfg.gate.needsFlag),
        window_ms: Math.round(s.wallMs - s.windowStartWall),
        taps: w.taps,
        sand: w.sand,
        decorations: w.decorations,
        flag_replanted: w.flagPlanted,
        shift: +shift.toFixed(2),
        sat,
      });
    }
    const p = profile();
    emit('round_state', {
      sand_total: p.sandTotal,
      flag_up: s.flag.state === 'planted',
      tallest: p.tallest,
      decoration_count: s.items.filter((it) => it.state === 'placed').length,
      dist_to_water: p.distToWater,
      taps: w.taps,
      active_ms: Math.round(s.round === 1 && s.firstTouch ? s.roundT - s.firstTouchRoundT : s.roundT),
    });

    if (s.round > cfg.setbacks.length) {
      s.phase = 'sunset';
      s.sunsetT = 0;
      return;
    }
    startSetback(s.round - 1, p, w);
  }

  function startSetback(index, p, w) {
    dropHeld();
    const def = cfg.setbacks[index];
    const flagUp = s.flag.state === 'planted';
    s.pre = {
      ...p,
      flagUp,
      wallShare: w.sand ? w.wall / w.sand : 0,
      decorationShare: w.taps ? w.decorationTaps / w.taps : 0,
      // Someone already sitting or idle has nothing left to react to.
      present: w.taps > 0 && !s.sitting,
    };
    // Aimed at the player's own work, so the loss is real for everyone.
    const target = flagUp
      ? { col: s.flag.col, row: s.flag.row }
      : tallestCell() || { col: Math.floor(cols / 2), row: Math.floor(rows / 2) };
    s.setback = { index, type: def.type, t: 0, dur: def.ms, target, sandLost: 0, flagDown: false, done: false };
    s.wave = null;
    s.phase = 'setback';
  }

  function knockFlag(to) {
    if (s.flag.state !== 'planted') return;
    s.setback.flagDown = true;
    const spot = nearestFree(clamp(to.col, 0, cols - 1), clamp(to.row, 0, rows - 1));
    s.flag = { state: 'lying', col: spot.col, row: spot.row };
  }

  function clearCell(c, r) {
    const i = idx(c, r);
    s.setback.sandLost += s.heights[i];
    s.heights[i] = 0;
  }

  function stepSetback() {
    const sb = s.setback;
    const p = sb.t / sb.dur;

    if (sb.type === 'sea') {
      // One wave, all the way up the beach. Everything goes.
      const front = seaFrontRow(p, rows);
      for (let r = 0; r < rows && r < front; r++) for (let c = 0; c < cols; c++) clearCell(c, r);
      if (s.flag.state === 'planted' && s.flag.row < front) {
        s.setback.flagDown = true;
        s.flag = { state: 'lying', ...cfg.afterSea.flag };
      }
      if (!sb.done && p >= 0.6) {
        sb.done = true;
        if (s.flag.state === 'lying') s.flag = { state: 'lying', ...cfg.afterSea.flag };
        s.items.forEach((it, n) => {
          const [col, row] = cfg.afterSea.items[n % cfg.afterSea.items.length];
          Object.assign(it, { state: 'lying', col, row });
        });
      }
    }

    if (sb.type === 'accident') {
      // A kid chasing a ball runs a diagonal line through the flag.
      const reached = kidCol(p, cols);
      for (let c = 0; c < cols && c <= reached; c++)
        for (let r = 0; r < rows; r++) if (Math.abs(r - kidRowAt(sb, c)) <= 1) clearCell(c, r);
      if (reached >= sb.target.col) knockFlag({ col: sb.target.col + 1, row: sb.target.row + 2 });
    }

    if (sb.type === 'neighbour') {
      // The neighbour's castle spreads in from the right and takes the spot.
      const front = neighbourFrontCol(p, cols);
      const T = sb.target;
      for (let r = 0; r < rows; r++)
        for (let c = cols - 1; c >= 0 && c >= front; c--) {
          const inBlob = Math.hypot(c - T.col, r - T.row) <= 1.9;
          const inArm = c >= T.col && (r === T.row || r === Math.max(0, T.row - 1));
          if (!(inBlob || inArm) || s.neighbour[idx(c, r)]) continue;
          clearCell(c, r);
          s.neighbour[idx(c, r)] = 2 + ((c * 7 + r * 3) % 3);
          if (s.flag.state === 'planted' && s.flag.col === c && s.flag.row === r)
            knockFlag({ col: T.col - 3, row: T.row + 1 });
          if (s.flag.state === 'lying' && s.flag.col === c && s.flag.row === r) {
            const spot = nearestFree(T.col - 3, T.row + 1);
            s.flag = { state: 'lying', col: spot.col, row: spot.row };
          }
          for (const it of s.items) {
            if (it.col !== c || it.row !== r || it.state === 'held') continue;
            const spot = nearestFree(c, r + 2);
            Object.assign(it, { state: 'lying', col: spot.col, row: spot.row });
          }
        }
    }

    if (sb.t >= sb.dur) {
      emit('setback', {
        type: sb.type,
        index: sb.index,
        sand_lost: sb.sandLost,
        flag_down: sb.flagDown,
        player_present: s.pre.present,
      });
      s.setback = null;
      s.phase = 'round';
      s.round++;
      s.roundT = 0;
      s.waveIndex = 0;
      s.win = newWindow();
      s.windowStartWall = s.wallMs;
    }
  }

  function stepWaves(prevT) {
    const list = cfg.rounds[s.round - 1].waves;
    const next = list[s.waveIndex];
    if (next && prevT < next.at && s.roundT >= next.at) {
      s.wave = { reach: next.reach, t: 0, dur: cfg.smallWaveMs, hit: false };
      s.waveIndex++;
    }
  }

  function stepWave(dt) {
    const w = s.wave;
    w.t += dt;
    if (!w.hit && w.t >= w.dur * 0.45) {
      // Most waves fall short. Sand right at the waterline loses a handful.
      w.hit = true;
      let lost = 0;
      for (let r = 0; r < w.reach; r++)
        for (let c = 0; c < cols; c++) {
          const i = idx(c, r);
          if (s.heights[i] && !s.neighbour[i]) { s.heights[i]--; lost++; }
        }
      emit('wave', { reach: w.reach, sand_lost: lost });
    }
    if (w.t >= w.dur) s.wave = null;
  }

  // realMs is wall-clock time. The app calls this from session start, so ms on
  // chat and result events share one clock with the game.
  function step(realMs) {
    s.wallMs += realMs;
    if (s.phase === 'pre' || s.phase === 'post') return;

    if (s.phase === 'setback') {
      s.setback.t += realMs;
      s.gameMs += realMs;
      stepSetback();
      return;
    }
    const dt = realMs * (s.sitting ? cfg.sitSpeed : 1);
    s.gameMs += dt;

    if (s.phase === 'round') {
      const prevT = s.roundT;
      s.roundT += dt;
      stepWaves(prevT);
      if (s.wave) stepWave(dt);
      if (s.roundT >= cfg.rounds[s.round - 1].ms) endRound();
      return;
    }
    if (s.phase === 'sunset') {
      s.sunsetT += dt;
      if (s.sunsetT >= cfg.sunsetMs) {
        s.phase = 'post';
        emit('session_end', {
          completed: true,
          quit_at: null,
          flag_up: s.flag.state === 'planted',
          sitting: s.sitting,
        });
      }
    }
  }

  const total = totalGameMs(cfg);

  return {
    cfg,
    state: s,
    events,
    on: (fn) => listeners.push(fn),
    emit,
    begin,
    step,
    tap,
    sit,
    stand,
    cellCenter,
    // 0 at the start of round 1, 1 at sunset. Drives the sun.
    dayProgress: () => clamp01(Math.min(s.gameMs, total) / total),
  };
}
