// The beach with hands on it: the sand, the flag and the shells, and the
// gestures that act on them. No DOM and no rules of the game. The sandbox
// drives this directly; the game (sim.js) wraps it and decides what to log.
//
// Input is pointer events in cell coordinates: input('down' | 'move' | 'up' |
// 'cancel', id, x, y). They are queued and applied at the start of the next
// tick, so the browser and the bots go through the same code at the same
// moments.
//
// What a finger does in its first moments decides the gesture:
//
//   hold still       scoop: the hand fills, more the longer you hold, up to a handful
//   ...then drag     carry the handful
//   release          pour it from where the finger is
//   quick tap        pat: sand under the finger becomes packed
//   drag straight    push: sand under the finger is shoved ahead (digging, scraping)
//   second finger    squeeze: sand under both is pushed together and packed
//   press the flag or a shell   pick it up; release puts it down
//
// Finished gestures are reported as acts through on(fn): pour, pat, push,
// pinch, grab, place, flag_fell, dead (did nothing), and began (the moment a
// gesture first changed something, with the time the finger went down).

import { createSand, isSand, EMPTY, WATER, THEIRS, ROCK } from './sand.js';

export function createWorld(cfg) {
  const sand = createSand(cfg.sand);
  const H = { ...cfg.hand }; // live-tunable from the sandbox
  const { cols, rows } = sand;
  const listeners = [];
  const queue = [];
  const pointers = new Map();
  const hand = { dry: 0, wet: 0, pid: null };
  const pours = [];
  const compactions = []; // squeezes waiting for their sand to settle
  let pinch = null;
  let ms = 0;
  let locked = false;

  const flag = { id: 'flag', kind: 'flag', x: cfg.flagStart ?? 90, y: 0, state: 'lying', sunk: 0 };
  const shells = (cfg.shells || []).map((x, n) => ({ id: `shell-${n + 1}`, kind: 'shell', x, y: 0, state: 'resting' }));
  const objects = [flag, ...shells];

  const emit = (kind, data) => { for (const fn of listeners) fn(kind, data); };
  const held = () => hand.dry + hand.wet;
  const clampX = (x) => Math.max(0, Math.min(cols - 1, Math.round(x)));
  const free = (t) => t === EMPTY || t === WATER;
  const r1 = (v) => Math.round(v * 10) / 10;

  function settleObjects() {
    for (const o of objects) { o.y = sand.topAt(o.x) - 1; o.state = o.kind === 'flag' ? 'lying' : 'resting'; }
  }
  settleObjects();

  // What a finger that did nothing was on, for the dead-tap log.
  function targetAt(x, y) {
    const t = sand.at(Math.round(x), Math.round(y));
    if (y < 0 || (t === EMPTY && y < sand.topAt(x) - 1)) return 'sky';
    if (t === WATER || (t === EMPTY && sand.at(Math.round(x), Math.round(y) + 1) === WATER)) return 'sea';
    if (t === THEIRS) return 'neighbour';
    if (t === ROCK) return 'rock';
    return 'air';
  }

  // ---- objects ----------------------------------------------------------------

  // Tight on purpose: a press near a shell should scoop the sand, and only a
  // press on the thing itself (not into the sand under it) picks it up.
  function hit(x, y) {
    let best = null, bd = Infinity;
    for (const o of objects) {
      if (o.state === 'held' || y > o.y + 2) continue;
      let d;
      if (o.kind === 'flag' && o.state === 'standing') {
        const top = o.y - H.flagHeight;
        const dy = y > o.y + 1 ? y - o.y - 1 : y < top ? top - y : 0;
        d = Math.hypot(x - o.x, dy);
      } else if (o.kind === 'flag') {
        d = Math.hypot(Math.max(0, Math.abs(x - o.x) - 5), (y - o.y) * 1.4);
      } else d = Math.hypot(x - o.x, y - o.y);
      if (d <= (o.kind === 'flag' ? 4.5 : 3.5) && d < bd) { bd = d; best = o; }
    }
    return best;
  }

  const holds = (t) => isSand(t) || t === THEIRS || t === ROCK;
  const supported = (x, y) => {
    for (let dy = 0; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (holds(sand.at(x + dx, y + dy))) return true;
    return false;
  };
  const sandNear = (x, y) => isSand(sand.at(x - 1, y)) || isSand(sand.at(x + 1, y)) || isSand(sand.at(x, y + 1)) || isSand(sand.at(x, y - 1));

  function placeObject(o, x, y, dropped) {
    const cx = clampX(x);
    let cy = Math.max(0, Math.min(rows - 1, Math.round(y)));
    while (cy > 0 && !free(sand.at(cx, cy))) cy--; // out of the sand
    o.x = cx;
    if (o.kind === 'flag') {
      while (cy + 1 < rows && free(sand.at(cx, cy + 1))) cy++; // down to the surface
      o.y = cy;
      const support = sand.at(cx, cy + 1);
      const height = sand.baseline[cx] - (cy + 1);
      const inWater = sand.at(cx, cy) === WATER;
      const reason = dropped ? 'dropped' : inWater ? 'water' : support === THEIRS ? 'theirs' : !isSand(support) ? 'no_sand' : height < H.flagMound ? 'too_low' : null;
      o.state = reason ? 'lying' : 'standing';
      o.sunk = 0;
      emit('place', { item: 'flag', id: o.id, x: cx, y: cy, height, stands: !reason, reason, forced: dropped });
    } else {
      // Pressed against a wall it sticks there; otherwise it drops to the sand.
      const stuck = sandNear(cx, cy);
      if (!stuck) while (cy + 1 < rows && free(sand.at(cx, cy + 1))) cy++;
      o.y = cy;
      o.state = 'resting';
      const height = sand.baseline[cx] - cy - 1;
      emit('place', { item: o.kind, id: o.id, x: cx, y: cy, stuck, on_castle: height >= 3, forced: dropped });
    }
  }

  function topple(cause, dx = 0) {
    if (flag.state !== 'standing') return;
    flag.state = 'lying';
    flag.x = Math.max(1, Math.min(cols - 2, flag.x + dx));
    emit('flag_fell', { cause, x: Math.round(flag.x), y: Math.round(flag.y) });
  }

  function stepObjects() {
    for (const o of objects) {
      if (o.state === 'held') continue;
      const x = clampX(o.x), y = Math.round(o.y);
      const here = sand.at(x, y);
      if (o.kind === 'flag' && o.state === 'standing') {
        if (here === WATER) { topple('washed'); continue; }
        // Sand poured round the pole buries its foot and holds it firmer. Only
        // when it is buried deep does the flag ride up, to stay in sight.
        if (holds(sand.at(x, y - 3))) { o.y -= 1; o.sunk = 0; continue; }
        // The pole is held by the sand round it, not by one grain: it sinks
        // only when nothing at its foot or under it holds it.
        if (!supported(x, y)) {
          o.y += 1; o.sunk++;
          if (o.sunk > 6 || sand.baseline[x] - (o.y + 1) < H.flagMound) topple('undermined');
        }
        continue;
      }
      if (!free(here)) { o.y -= 1; continue; } // buried: come back up
      if (here === WATER) {
        // The flag floats; shells sink. Both go where the current goes.
        if (o.kind === 'flag' && sand.at(x, y - 1) === WATER) o.y -= 0.5;
        else if (o.kind !== 'flag' && free(sand.at(x, y + 1))) o.y += 0.5;
        const c = sand.sea.current;
        if (c) {
          const nx = o.x + Math.sign(c) * Math.min(o.kind === 'flag' ? 0.5 : 0.2, Math.abs(c));
          if (free(sand.at(clampX(nx), y))) o.x = Math.max(sand.sea.zone, Math.min(cols - 2, nx));
        }
        continue;
      }
      if (o.kind === 'shell' && sandNear(x, y)) continue;
      if (free(sand.at(x, y + 1))) o.y += 1;
    }
  }

  // ---- gestures ---------------------------------------------------------------

  function down(id, x, y) {
    if (locked) return;
    const p = { id, x, y, x0: x, y0: y, px: x, py: y, t0: ms, mode: 'pending', did: false, moved: 0, fill: 0, obj: null, carryT0: null };
    const first = [...pointers.values()].find((q) => q.mode !== 'ignored');
    if (first) {
      if (!pinch && ['pending', 'scoop', 'push'].includes(first.mode) && held() === 0) {
        if (first.mode === 'push' && first.moved) emit('push', { x: r1(first.x), y: r1(first.y), cells: first.moved, t0: first.t0 });
        first.mode = 'pinch';
        p.mode = 'pinch';
        pinch = { a: first, b: p, t0: Math.min(first.t0, ms), moved: 0, packed: 0, did: false, gap0: Math.hypot(first.x - x, first.y - y) };
      } else p.mode = 'ignored';
    } else {
      const o = hit(x, y);
      if (o) {
        p.mode = 'grab'; p.obj = o; p.did = true;
        const wasStanding = o.state === 'standing';
        o.state = 'held';
        emit('began', { gesture: 'grab', t0: ms });
        emit('grab', { item: o.kind, id: o.id, x: r1(x), y: r1(y), was_standing: wasStanding });
      }
    }
    pointers.set(id, p);
  }

  function up(id, cancelled) {
    const p = pointers.get(id);
    if (!p) return;
    pointers.delete(id);
    const pos = { x: r1(p.x), y: r1(p.y) };
    switch (p.mode) {
      case 'pending': {
        if (cancelled) break;
        const res = sand.pat(p.x, p.y, H.patRadius);
        if (res.touched) {
          emit('began', { gesture: 'pat', t0: p.t0 });
          emit('pat', { ...pos, cells: res.packed, touched: res.touched });
        } else emit('dead', { ...pos, target: targetAt(p.x, p.y) });
        break;
      }
      case 'scoop':
      case 'carry': {
        const cells = held();
        hand.pid = null;
        if (!cells) { if (!cancelled) emit('dead', { ...pos, target: targetAt(p.x0, p.y0) }); break; }
        pours.push({ x: p.x, y: p.y, dry: hand.dry, wet: hand.wet, wetShare: hand.wet / cells, acc: 0 });
        emit('pour', {
          from_x: r1(p.x0), from_y: r1(p.y0), ...pos, cells, wet: hand.wet,
          hold_ms: Math.round((p.carryT0 ?? ms) - p.t0),
          carry_ms: p.carryT0 == null ? 0 : Math.round(ms - p.carryT0),
          forced: cancelled,
        });
        hand.dry = 0; hand.wet = 0;
        break;
      }
      case 'push':
        if (p.moved) emit('push', { ...pos, cells: p.moved, forced: cancelled });
        else if (!cancelled) emit('dead', { ...pos, target: targetAt(p.x0, p.y0) });
        break;
      case 'grab':
        placeObject(p.obj, p.x, p.y, cancelled);
        break;
      case 'pinch': {
        if (!pinch) break;
        const other = pinch.a === p ? pinch.b : pinch.a;
        other.mode = 'ignored';
        const { a, b } = pinch;
        const mid = { x: r1((a.x + b.x) / 2), y: r1((a.y + b.y) / 2) };
        // Only a real squeeze packs what is between the fingers, and only
        // once the shoved sand has settled.
        const closed = !cancelled && pinch.gap0 - Math.hypot(a.x - b.x, a.y - b.y) > 4;
        if (closed) compactions.push({ at: ms + 10 * cfg.tickMs, ax: a.x, ay: a.y, bx: b.x, by: b.y, ...mid, cells: pinch.moved, ms: Math.round(ms - pinch.t0) });
        else if (pinch.moved) emit('pinch', { ...mid, cells: pinch.moved, packed: 0, ms: Math.round(ms - pinch.t0), forced: cancelled });
        else if (!cancelled) emit('dead', { ...mid, target: targetAt(mid.x, mid.y) });
        pinch = null;
        break;
      }
      default:
    }
  }

  function update() {
    const dt = cfg.tickMs;
    for (const p of pointers.values()) {
      const away = Math.hypot(p.x - p.x0, p.y - p.y0);
      if (p.mode === 'pending') {
        if (away > H.moveTol) p.mode = 'push';
        else if (ms - p.t0 >= H.holdMs) { p.mode = 'scoop'; hand.pid = p.id; }
      }
      if (p.mode === 'scoop' && away > H.carryTol) {
        if (held()) { p.mode = 'carry'; p.carryT0 = ms; } else p.mode = 'push';
      }
      if (p.mode === 'scoop') {
        p.fill += (H.fillPerSec * dt) / 1000;
        const want = Math.min(H.handful - held(), Math.floor(p.fill));
        p.fill -= Math.max(0, want);
        if (want > 0) {
          // The finger presses in a little, and follows the bottom of its own
          // hole down as it digs, so holding longer keeps filling the hand.
          const dig = Math.max(p.y + 2, Math.min(sand.topAt(p.x) + 1, p.y + 8));
          const got = sand.scoop(p.x, dig, H.scoopRadius, want);
          hand.dry += got.dry; hand.wet += got.wet;
          if (got.dry + got.wet && !p.did) { p.did = true; emit('began', { gesture: 'scoop', t0: p.t0 }); }
        }
      } else if (p.mode === 'push') {
        const n = sand.push(p.x, p.y, H.pushRadius, p.x - p.px, p.y - p.py);
        p.moved += n;
        if (n && !p.did) { p.did = true; emit('began', { gesture: 'push', t0: p.t0 }); }
      } else if (p.mode === 'grab') {
        p.obj.x = Math.max(0, Math.min(cols - 1, p.x));
        p.obj.y = p.y;
      }
      p.px = p.x; p.py = p.y;
    }
    if (pinch) {
      const { a, b } = pinch;
      // Only while the fingers are closing: holding still squeezes nothing.
      const gap = Math.hypot(a.x - b.x, a.y - b.y);
      const closing = gap < (pinch.gap ?? pinch.gap0) - 0.2;
      pinch.gap = Math.min(gap, pinch.gap ?? gap);
      const moved = closing ? sand.squeeze(a.x, a.y, b.x, b.y, H.pinchRadius) : 0;
      pinch.moved += moved;
      if (moved && !pinch.did) { pinch.did = true; emit('began', { gesture: 'pinch', t0: pinch.t0 }); }
    }
  }

  function stepPours() {
    for (let k = pours.length - 1; k >= 0; k--) {
      const p = pours[k];
      let n = Math.min(H.pourPerTick, p.dry + p.wet);
      while (n-- > 0) {
        p.acc += p.wetShare;
        let wet = p.acc >= 1;
        if (wet) p.acc -= 1;
        if (wet && !p.wet) wet = false;
        if (!wet && !p.dry) wet = true;
        if (wet) p.wet--; else p.dry--;
        sand.pourGrain(p.x + (sand.rng.float() - 0.5) * 3.2, p.y + (sand.rng.float() - 0.5) * 1.2, wet);
      }
      if (!p.dry && !p.wet) pours.splice(k, 1);
    }
  }

  // ---- the tick -----------------------------------------------------------------

  function tick() {
    ms += cfg.tickMs;
    for (const e of queue) {
      if (e.kind === 'down') down(e.id, e.x, e.y);
      else if (e.kind === 'move') { const p = pointers.get(e.id); if (p) { p.x = e.x; p.y = e.y; } }
      else up(e.id, e.kind === 'cancel');
    }
    queue.length = 0;
    update();
    stepPours();
    for (let k = compactions.length - 1; k >= 0; k--) {
      const c = compactions[k];
      if (ms < c.at) continue;
      compactions.splice(k, 1);
      const packed = sand.compact(c.ax, c.ay, c.bx, c.by);
      emit('pinch', { x: c.x, y: c.y, cells: c.cells, packed, ms: c.ms, forced: false });
    }
    for (let s = 0; s < cfg.sand.substeps; s++) sand.step();
    stepObjects();
  }

  // Locking (during a setback) lets go of everything: a handful in the air is
  // poured where it is, a carried flag or shell is dropped.
  function setLocked(v) {
    if (v === locked) return;
    locked = v;
    if (!v) return;
    queue.length = 0;
    for (const id of [...pointers.keys()]) up(id, true);
  }

  return {
    sand, objects, flag, shells, hand, pointers, pours, H,
    get ms() { return ms; },
    get pinch() { return pinch; },
    get locked() { return locked; },
    held,
    input: (kind, id, x, y) => { if (!locked || kind !== 'down') queue.push({ kind, id, x, y }); },
    tick,
    setLocked,
    topple,
    targetAt,
    on: (fn) => listeners.push(fn),
    reset: () => { sand.reset(); pointers.clear(); pours.length = 0; compactions.length = 0; hand.dry = hand.wet = 0; pinch = null; settleObjects(); },
  };
}
